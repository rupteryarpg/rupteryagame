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
      return resp(200, {ok:true, rev:g.rev, estado:M.publico(res.estado), r:res.r, ev:[...res.eventos, ...(g.eventos || [])], dev, importado});
    }
    return resp(409, {erro:'Outro aparelho está jogando com este personagem agora.'});
  } catch (e) {
    console.error('rp-jogo', e instanceof Error ? e.message : e);
    return resp(500, {erro:'Erro no servidor do jogo.'});
  }
});
