// Edge Function rp-ranking (supabase/functions/rp-ranking/index.ts) no node: Deno falso, Auth e banco imitados em
// memória. Confere login, pedido, ambiente (principal 0-2, teste 10-12), recálculo só de quem mudou e a resposta sem
// id de conta. Precisa de: node com --experimental-strip-types (22.6+) e do motor empacotado (servidor/empacotar-ranking.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { ordenar } from '../src/ranking/regras.js';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const HEROIS = ['Mago', 'Monge', 'Ninja', 'Cowboy', 'Druida', 'Arqueira', 'Guerreiro'];
const nivel = o => Object.fromEntries(HEROIS.map(h => [h, {lv:o[h] || 1, xp:0}]));
const banco = {
  personagens:[   // como rp_srv.personagens: slot do banco e quando mudou
    {user_id:A, slot:10, atualizado:'2026-12-13T10:00:00Z', estado:{heroi:'Cowboy', nivel:nivel({Cowboy:30, Monge:12}), equip:{}, _s:{nome:'Ana'}}},
    {user_id:B, slot:11, atualizado:'2026-12-13T10:00:00Z', estado:{heroi:'Monge', nivel:nivel({Monge:20}), equip:{}, _s:{nome:'Bia'}}},
    {user_id:B, slot:0, atualizado:'2026-12-13T10:00:00Z', estado:{heroi:'Mago', nivel:nivel({Mago:50}), equip:{}, _s:{nome:'Principal'}}},
  ],
  fonte:new Map(), ranking:new Map(), pendentes:0, gravados:0, ultimoTop:null,
};
const doAmb = (amb, slot) => amb === 'teste' ? slot >= 10 && slot <= 12 : slot >= 0 && slot <= 2;
const usuarios = {'tok.a.b':{id:A}, 'tok.b.b':{id:B}};
let handler = null;
globalThis.Deno = {env:{get:k => ({SUPABASE_URL:'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY:'eyJservico', SUPABASE_ANON_KEY:'eyJanon'})[k]}, serve:h => { handler = h; }};
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url), json = (s, b) => new Response(JSON.stringify(b), {status:s});
  if (u.pathname === '/auth/v1/user') { const t = (op.headers.Authorization || '').replace('Bearer ', ''); return usuarios[t] ? json(200, usuarios[t]) : json(401, {}); }
  assert.equal(op.headers.apikey, 'eyJservico', 'o banco só é chamado com a chave de serviço');
  const a = JSON.parse(op.body || '{}');
  if (u.pathname.endsWith('/rp_srv_ranking_pendentes')) {
    banco.pendentes++;
    return json(200, banco.personagens.filter(p => doAmb(a.p_amb, p.slot) && !(banco.fonte.get(p.user_id + ':' + p.slot) >= p.atualizado))
      .slice(0, a.p_limite).map(p => ({user_id:p.user_id, slot:p.slot, fonte:p.atualizado, estado:p.estado})));
  }
  if (u.pathname.endsWith('/rp_srv_ranking_gravar')) {
    for (const it of a.p_itens) { const k = it.user_id + ':' + it.slot; banco.fonte.set(k, it.fonte); banco.ranking.set(k, {...it}); banco.gravados++; }
    return json(200, a.p_itens.length);
  }
  if (u.pathname.endsWith('/rp_srv_ranking_top')) {
    banco.ultimoTop = a;
    const ps = [...banco.ranking.values()].filter(r => doAmb(a.p_amb, r.slot)).map(r => ({id:r.user_id + ':' + r.slot, nome:r.nome, linhas:r.linhas}));
    const l = ordenar(ps, a.p_tipo, a.p_herois);
    const eu = l.find(x => x.id === a.p_uid + ':' + a.p_slot);
    const limpo = x => x && {pos:x.pos, nome:x.nome, heroi:x.heroi, nivel:x.nivel, poder:x.poder};
    return json(200, {total:l.length, lista:l.slice(0, a.p_limite).map(limpo), eu:limpo(eu) || null});
  }
  return json(404, {});
};
await import(pathToFileURL(new URL('../supabase/functions/rp-ranking/index.ts', import.meta.url).pathname).href);
const pedir = async (corpo, token = 'tok.a.b', metodo = 'POST') => {
  const r = await handler(new Request('https://f/rp-ranking', {method:metodo, headers:{authorization:'Bearer ' + token, 'content-type':'application/json'}, body:metodo === 'POST' ? JSON.stringify(corpo) : undefined}));
  return {status:r.status, corpo:await r.json().catch(() => null)};
};

test('sem login não entra; método e pedido conferidos', async () => {
  assert.equal((await pedir({tipo:'poder'}, 'falso.x.y')).status, 401);
  assert.equal((await pedir({tipo:'poder'}, 'semponto')).status, 401);
  assert.equal((await pedir({tipo:'poder'}, 'tok.a.b', 'GET')).status, 405);
  assert.equal((await pedir({tipo:'ouro'})).status, 400);
  assert.equal((await pedir({tipo:'poder', herois:['Zumbi']})).status, 400);
});

test('ranking de teste: só os slots 10 a 12, com a posição de quem pediu e sem id de conta', async () => {
  const r = await pedir({tipo:'nivel', amb:'teste', slot:0});
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo.lista.map(l => [l.pos, l.nome, l.heroi, l.nivel]), [[1, 'Ana', 'Cowboy', 30], [2, 'Bia', 'Monge', 20]]);
  assert.deepEqual(r.corpo.eu && [r.corpo.eu.pos, r.corpo.eu.nome], [1, 'Ana'], 'o slot 0 do teste é o 10 no banco');
  assert.equal(banco.ultimoTop.p_slot, 10);
  assert.ok(!JSON.stringify(r.corpo).includes(A) && !JSON.stringify(r.corpo).includes(B), 'nenhum id de conta sai');
  assert.equal(r.corpo.total, 2);
});

test('filtro de classe: Lutador mostra só Monges (a Ana entra com o Monge 12 dela)', async () => {
  const r = await pedir({tipo:'nivel', amb:'teste', herois:['Monge'], slot:1}, 'tok.b.b');
  assert.deepEqual(r.corpo.lista.map(l => [l.nome, l.heroi, l.nivel]), [['Bia', 'Monge', 20], ['Ana', 'Monge', 12]]);
  assert.deepEqual(r.corpo.eu && r.corpo.eu.nome, 'Bia');
});

test('principal separado do teste; recalcula só quem mudou', async () => {
  const p = await pedir({tipo:'poder', amb:'principal', slot:0}, 'tok.b.b');
  assert.deepEqual(p.corpo.lista.map(l => l.nome), ['Principal']);
  assert.equal(p.corpo.lista[0].poder, 50 * 30);
  const gravadosAntes = banco.gravados;
  banco.personagens[1].atualizado = '2026-12-13T11:00:00Z'; banco.personagens[1].estado.nivel.Monge.lv = 45;
  // até 10 s depois da última conta, a função não pede de novo ao banco
  const r1 = await pedir({tipo:'nivel', amb:'teste'});
  assert.equal(r1.corpo.lista[0].nome, 'Ana', 'ainda a conta antiga');
  assert.equal(banco.gravados, gravadosAntes);
  // passados 10 s, recalcula só a Bia (a única que mudou)
  const real = Date.now; Date.now = () => real() + 11_000;
  try {
    const r2 = await pedir({tipo:'nivel', amb:'teste'});
    assert.deepEqual(r2.corpo.lista.map(l => [l.nome, l.nivel]), [['Bia', 45], ['Ana', 30]]);
    assert.equal(banco.gravados, gravadosAntes + 1, 'só um personagem recalculado');
  } finally { Date.now = real; }
});
