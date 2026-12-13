// Edge Function rp-ranking: o Ranking de Poder e de Nível do jogo (Geral ou por classe). Só leitura para o jogador:
// confere o login, recalcula quem mudou desde a última vez (o poder sai do estado do servidor, com a mesma soma da
// ficha do jogo: ranking.js, gerado de servidor/ranking.js) e devolve a lista pronta, sem nenhum id de conta.
// Separada da rp-jogo de propósito: nada aqui grava no personagem, e um erro aqui não atrapalha o jogo.
import * as R from './ranking.js';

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
  if (!r.ok) throw new Error(`rpc ${nome} ${r.status} ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// login: o Auth confirma o token (cache de 1 min por token)
const cache = new Map<string, {id:string, ate:number}>();
async function usuario(req: Request): Promise<string | null> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token || token.split('.').length !== 3) return null;
  const c = cache.get(token); if (c && c.ate > Date.now()) return c.id;
  const r = await fetch(`${URL_SB}/auth/v1/user`, {headers:{apikey:ANON, Authorization:'Bearer ' + token}});
  if (!r.ok) return null;
  const u = await r.json();
  if (!u?.id || !/^[0-9a-f-]{36}$/.test(u.id)) return null;
  if (cache.size > 2000) cache.clear();
  cache.set(token, {id:u.id, ate:Date.now() + 60_000});
  return u.id;
}

// recalcula os personagens que mudaram (no máximo a cada 10 s por ambiente; até 4 lotes de 200 por vez)
const LOTE = 200, INTERVALO = 10_000;
const ultima: Record<string, number> = {};
async function atualizar(amb: string) {
  if (Date.now() - (ultima[amb] || 0) < INTERVALO) return;
  ultima[amb] = Date.now();
  for (let volta = 0; volta < 4; volta++) {
    const pend: {user_id:string, slot:number, fonte:string, estado:any}[] = (await rpc('rp_srv_ranking_pendentes', {p_amb:amb, p_limite:LOTE})) || [];
    if (!pend.length) return;
    const itens = pend.map(p => {
      let l: {nome:string, linhas:unknown[]};
      try { l = R.linhasDoEstado(p.estado); } catch (e) { console.error('ranking: personagem ilegível', String(e)); l = {nome:'Aventureiro', linhas:[]}; }
      return {user_id:p.user_id, slot:p.slot, fonte:p.fonte, nome:l.nome, linhas:l.linhas};
    });
    await rpc('rp_srv_ranking_gravar', {p_itens:itens});
    if (pend.length < LOTE) return;
  }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers:CORS});
  if (req.method !== 'POST') return resp(405, {erro:'Use POST.'});
  if (+(req.headers.get('content-length') || 0) > 4096) return resp(413, {erro:'Pedido grande demais.'});
  let uid: string | null;
  try { uid = await usuario(req); } catch { return resp(503, {erro:'Login indisponível.'}); }
  if (!uid) return resp(401, {erro:'Entre na sua conta.'});
  let b: any;
  try { b = await req.json(); } catch { return resp(400, {erro:'Pedido inválido.'}); }
  const pedido = R.pedido(b);
  if (!pedido) return resp(400, {erro:'Pedido inválido.'});
  const teste = b?.amb === 'teste', amb = teste ? 'teste' : 'principal';
  const slot = Number.isInteger(b?.slot) && b.slot >= 0 && b.slot <= 2 ? b.slot + (teste ? 10 : 0) : -1;
  try { await atualizar(amb); } catch (e) { console.error('ranking: atualizar', String(e)); }   // sem conta nova, vale a última
  try {
    const r = await rpc('rp_srv_ranking_top', {p_amb:amb, p_tipo:pedido.tipo, p_herois:pedido.herois, p_limite:pedido.limite, p_uid:uid, p_slot:slot});
    return resp(200, {ok:true, tipo:pedido.tipo, total:r?.total || 0, lista:r?.lista || [], eu:r?.eu || null});
  } catch (e) {
    console.error('ranking: lista', String(e));
    return resp(503, {erro:'Ranking indisponível agora.'});
  }
});
