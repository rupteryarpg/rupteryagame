// Edge Function rp-jogo: a porta única do jogo para tudo que tem valor. O navegador manda pedidos ({op, slot, acoes});
// aqui o login é conferido no Auth do Supabase, o estado do personagem é lido do banco (rp_srv.personagens, que o
// navegador não alcança), o motor (motor.js, gerado de servidor/motor.js) confere e aplica cada ação, e o resultado é
// gravado com controle de revisão. A chave de serviço só existe aqui (variável do Supabase), nunca no navegador.
import * as M from './motor.js';

const URL_SB = Deno.env.get('SUPABASE_URL')!;
const CHAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY') || CHAVE;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resp = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), {status, headers:{...CORS, 'content-type':'application/json'}});
const servico = () => ({apikey:CHAVE, ...(CHAVE.startsWith('eyJ') ? {Authorization:'Bearer ' + CHAVE} : {}), 'content-type':'application/json'});

async function rpc(nome: string, args: Record<string, unknown>) {
  const r = await fetch(`${URL_SB}/rest/v1/rpc/${nome}`, {method:'POST', headers:servico(), body:JSON.stringify(args)});
  if (!r.ok) throw new Error(`rpc ${nome} ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// login: o Auth confirma o token e devolve o usuário (com app_metadata, que só o servidor muda)
type Usuario = {id:string, app_metadata?:Record<string, unknown>};
const cache = new Map<string, {u:Usuario, ate:number}>();
async function usuario(req: Request): Promise<Usuario | null> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token || token.split('.').length !== 3) return null;
  const c = cache.get(token); if (c && c.ate > Date.now()) return c.u;
  const r = await fetch(`${URL_SB}/auth/v1/user`, {headers:{apikey:ANON, Authorization:'Bearer ' + token}});
  if (!r.ok) return null;
  const u = await r.json();
  if (!u?.id || !/^[0-9a-f-]{36}$/.test(u.id)) return null;
  if (cache.size > 2000) cache.clear();
  cache.set(token, {u, ate:Date.now() + 60_000});
  return u;
}
async function ipHash(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || '').split(',')[0].trim();
  if (!ip) return null;
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rupterya-pvp|' + ip));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}
// progresso de antes do servidor: a foto dos saves tirada quando o servidor entrou (rp_srv.importacao), uma vez por
// personagem. Nunca vem do navegador: o save antigo da conta continua gravável por ele.
async function saveAntigo(uid: string, slot: number, teste: boolean) {
  try { return await rpc('rp_srv_importar', {p_uid:uid, p_amb:teste ? 'teste' : 'principal', p_slot:slot}); } catch { return null; }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers:CORS});
  if (req.method !== 'POST') return resp(405, {erro:'Use POST.'});
  if (+(req.headers.get('content-length') || 0) > 65536) return resp(413, {erro:'Pedido grande demais.'});
  let u: Usuario | null;
  try { u = await usuario(req); } catch { return resp(503, {erro:'Login indisponível.'}); }
  if (!u) return resp(401, {erro:'Entre na sua conta.'});
  let b: any;
  try { b = await req.json(); } catch { return resp(400, {erro:'Pedido inválido.'}); }
  const teste = b?.amb === 'teste', slot = Number.isInteger(b?.slot) && b.slot >= 0 && b.slot <= 2 ? b.slot : -1;
  if (slot < 0) return resp(400, {erro:'Personagem inválido.'});
  const dbSlot = slot + (teste ? 10 : 0);
  const am = u.app_metadata || {};
  const dev = am.rupterya_dev === true || (teste && am.rupterya_moderator === true);
  try {
    if (b.op === 'apagar') { await rpc('rp_srv_apagar', {p_uid:u.id, p_slot:dbSlot}); return resp(200, {ok:true}); }
    // bolsas de PvP: o ambiente vai na frente do código da caçada, para o de testes nunca se misturar com o principal
    const instBanco = (i: string) => (teste ? 'teste:' : 'principal:') + i;
    if (b.op === 'bolsas') {   // só leitura: as bolsas no chão da caçada Perigosa em que o personagem está
      const linha = await rpc('rp_srv_ler', {p_uid:u.id, p_slot:dbSlot});
      const inst = linha ? M.instanciaPerigosa(linha.estado) : null;
      return resp(200, {ok:true, bolsas:inst ? (await rpc('rp_srv_bolsas', {p_inst:instBanco(inst)})) || [] : []});
    }
    if (b.op !== 'carregar' && b.op !== 'acoes') return resp(400, {erro:'Operação inválida.'});
    const ip = await ipHash(req);
    for (let tentativa = 0; tentativa < 4; tentativa++) {
      const linha = await rpc('rp_srv_ler', {p_uid:u.id, p_slot:dbSlot});
      let estado, rev = 0, caixa: {id:number, item:unknown}[] = [], importado = false;
      if (!linha || (b.op === 'carregar' && b.novo === true)) {
        if (b.op !== 'carregar') return resp(409, {erro:'Personagem não encontrado no servidor.', recarregar:true});
        const antigo = b.novo === true ? null : await saveAntigo(u.id, slot, teste);
        estado = antigo ? M.importar(antigo, b.heroi, b.nome) : M.novoEstado(b.heroi, b.nome);
        importado = !!antigo;
        if (linha) { rev = linha.rev; caixa = linha.caixa || []; }
      } else { estado = linha.estado; rev = linha.rev; caixa = linha.caixa || []; }
      const acoes = b.op === 'acoes' ? b.acoes : (b.nome ? [{t:'nome', nome:b.nome}] : []);
      const res = M.processar(estado, {acoes, lote:b.op === 'acoes' ? b.lote : null, caixa:b.novo === true ? [] : caixa.map(x => x.item)},
        {agora:Date.now(), uid:u.id, slot:dbSlot, dev});
      if (res.repetido) return resp(200, {ok:true, rev, estado:M.publico(res.estado), r:res.r, ev:[], repetido:true, dev});
      const g = await rpc('rp_srv_gravar', {p_uid:u.id, p_slot:dbSlot, p_rev:rev, p_estado:res.estado, p_caixa:caixa.map(x => x.id),
        p_relatos:res.relatos, p_ip:ip});
      if (g?.conflito) continue;
      let final = res.estado, revFinal = g.rev, bolsas: unknown = undefined;
      const ev: unknown[] = [...res.eventos, ...(g.eventos || [])];
      // bolsas de PvP: depois que o estado foi gravado (quem morreu já perdeu os itens; quem pega já tem lugar na mochila)
      if (res.bolsas?.length || res.pegar?.length) {
        try {
          for (const x of res.bolsas || []) {
            const id = await rpc('rp_srv_bolsa_criar', {p_uid:u.id, p_inst:instBanco(x.inst), p_mapa:x.mapa, p_nome:x.nome, p_itens:x.itens, p_x:x.x, p_z:x.z, p_dura:M.BOLSA_DURA});
            if (id) ev.push({t:'pvp_bolsa', id, mapa:x.mapa, x:x.x, z:x.z});
          }
          if (res.pegar?.length) {
            const inst = instBanco(res.pegar[0].inst);
            const p = await rpc('rp_srv_bolsa_pegar', {p_uid:u.id, p_slot:dbSlot, p_inst:inst, p_pedidos:res.pegar.map((x: {b:number, id:string, n:number}) => ({b:x.b, id:x.id, n:x.n}))});
            if (p?.itens > 0) {   // os itens estão na caixa: aplica agora, para a resposta já trazer a mochila nova
              const l2 = await rpc('rp_srv_ler', {p_uid:u.id, p_slot:dbSlot});
              if (l2 && l2.rev === g.rev && l2.caixa?.length) {
                const r2 = M.processar(l2.estado, {acoes:[], lote:null, caixa:l2.caixa.map((x: {item:unknown}) => x.item)}, {agora:Date.now(), uid:u.id, slot:dbSlot, dev});
                const g2 = await rpc('rp_srv_gravar', {p_uid:u.id, p_slot:dbSlot, p_rev:l2.rev, p_estado:r2.estado, p_caixa:l2.caixa.map((x: {id:number}) => x.id), p_relatos:[], p_ip:ip});
                if (g2 && !g2.conflito) { final = r2.estado; revFinal = g2.rev; ev.push(...r2.eventos, ...(g2.eventos || [])); }
              }
            }
            bolsas = (await rpc('rp_srv_bolsas', {p_inst:inst})) || [];
          }
        } catch (e) {   // a migração 005 não foi aplicada, ou o banco falhou: o jogo segue (o item fica na bolsa ou na caixa)
          console.error('rp-jogo bolsa', e instanceof Error ? e.message : e);
        }
      }
      return resp(200, {ok:true, rev:revFinal, estado:M.publico(final), r:res.r, ev, dev, importado, ...(bolsas ? {bolsas} : {})});
    }
    return resp(409, {erro:'Outro aparelho está jogando com este personagem agora.'});
  } catch (e) {
    console.error('rp-jogo', e instanceof Error ? e.message : e);
    return resp(500, {erro:'Erro no servidor do jogo.'});
  }
});
