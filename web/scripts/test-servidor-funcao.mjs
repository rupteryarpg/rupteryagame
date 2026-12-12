// Edge Function rp-jogo (supabase/functions/rp-jogo/index.ts) no node: Deno falso, Auth e banco imitados em memória.
// Confere login, slots de teste separados, importação única, revisão e o casamento de relatos chegando ao banco.
// Precisa de: node com --experimental-strip-types (22.6+) e do motor empacotado (servidor/empacotar.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const UID = '11111111-1111-4111-8111-111111111111';
const banco = {linhas:new Map(), importacao:new Map(), gravacoes:0, relatos:[]};
const usuarios = {'tok.a.b':{id:UID, app_metadata:{}}, 'dev.a.b':{id:UID, app_metadata:{rupterya_dev:true}}};
let handler = null;
globalThis.Deno = {env:{get:k => ({SUPABASE_URL:'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY:'eyJservico', SUPABASE_ANON_KEY:'eyJanon'})[k]}, serve:h => { handler = h; }};
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url), json = (s, b) => new Response(JSON.stringify(b), {status:s});
  if (u.pathname === '/auth/v1/user') { const t = (op.headers.Authorization || '').replace('Bearer ', ''); return usuarios[t] ? json(200, usuarios[t]) : json(401, {}); }
  assert.equal(op.headers.apikey, 'eyJservico', 'o banco só é chamado com a chave de serviço');
  const a = JSON.parse(op.body || '{}'), k = a.p_uid + ':' + a.p_slot;
  if (u.pathname.endsWith('/rp_srv_ler')) { const l = banco.linhas.get(k); return json(200, l ? {rev:l.rev, estado:l.estado, caixa:[]} : null); }
  if (u.pathname.endsWith('/rp_srv_importar')) { const ik = a.p_uid + ':' + a.p_amb + ':' + a.p_slot, v = banco.importacao.get(ik) ?? null; banco.importacao.delete(ik); return json(200, v); }
  if (u.pathname.endsWith('/rp_srv_apagar')) { banco.linhas.delete(k); return new Response('', {status:200}); }
  if (u.pathname.endsWith('/rp_srv_gravar')) {
    const l = banco.linhas.get(k); banco.gravacoes++;
    if (banco.conflitos > 0) { banco.conflitos--; return json(200, {conflito:true}); }
    if ((l ? l.rev : 0) !== a.p_rev) return json(200, {conflito:true});
    banco.linhas.set(k, {rev:a.p_rev + 1, estado:a.p_estado}); banco.relatos.push(...a.p_relatos);
    return json(200, {rev:a.p_rev + 1, eventos:[]});
  }
  return json(404, {});
};
await import(pathToFileURL(new URL('../supabase/functions/rp-jogo/index.ts', import.meta.url).pathname).href);
const pedir = async (corpo, token = 'tok.a.b', metodo = 'POST') => {
  const r = await handler(new Request('https://f/rp-jogo', {method:metodo, headers:{authorization:'Bearer ' + token, 'content-type':'application/json', 'x-forwarded-for':'1.2.3.4'}, body:metodo === 'POST' ? JSON.stringify(corpo) : undefined}));
  return {status:r.status, corpo:await r.json().catch(() => null)};
};

test('sem login não entra; método e personagem conferidos', async () => {
  assert.equal((await pedir({op:'carregar', slot:0}, 'falso.x.y')).status, 401);
  assert.equal((await pedir({op:'carregar', slot:0}, 'semponto')).status, 401);
  assert.equal((await pedir({op:'carregar', slot:7})).status, 400);
  assert.equal((await pedir({op:'nada', slot:0})).status, 400);
  assert.equal((await pedir({op:'acoes', slot:1, acoes:[]})).status, 409, 'ações sem personagem criado');
});

test('carregar importa a foto do save antigo uma vez só, no slot certo do ambiente', async () => {
  banco.importacao.set(UID + ':teste:0', {v:1, ouro:777, mochila:[{id:'osso', n:3}], nivel:{Mago:{lv:4, xp:0}}});
  const r = await pedir({op:'carregar', slot:0, amb:'teste', heroi:'Mago', nome:'Ana'});
  assert.equal(r.status, 200); assert.equal(r.corpo.importado, true); assert.equal(r.corpo.estado.ouro, 777); assert.equal(r.corpo.estado._s, undefined);
  assert.ok(banco.linhas.has(UID + ':10'), 'personagem de teste mora no slot 10');
  await pedir({op:'apagar', slot:0, amb:'teste'});
  const de_novo = await pedir({op:'carregar', slot:0, amb:'teste', heroi:'Mago', nome:'Ana'});
  assert.equal(de_novo.corpo.estado.ouro, 0, 'apagar e criar de novo não importa outra vez');
});

test('ações passam pelo motor; conflito de revisão tenta de novo; lote repetido não duplica', async () => {
  await pedir({op:'carregar', slot:1, heroi:'Mago', nome:'Bia', novo:true});
  const k = UID + ':1'; banco.linhas.get(k).estado.mochila[0] = {id:'osso', n:4};
  banco.conflitos = 2;
  const a = await pedir({op:'acoes', slot:1, lote:'L-1', acoes:[{t:'vender', id:'osso', n:1}, {t:'dev_ouro'}]});
  assert.equal(a.status, 200); assert.equal(a.corpo.r[0].ok, true); assert.equal(a.corpo.r[1].ok, false, 'sem app_metadata de dev');
  const ouro = a.corpo.estado.ouro;
  const b = await pedir({op:'acoes', slot:1, lote:'L-1', acoes:[{t:'vender', id:'osso', n:1}]});
  assert.equal(b.corpo.repetido, true); assert.equal(b.corpo.estado.ouro, ouro);
  const d = await pedir({op:'acoes', slot:1, lote:'L-2', acoes:[{t:'dev_ouro'}]}, 'dev.a.b');
  assert.equal(d.corpo.r[0].ok, true); assert.equal(d.corpo.dev, true);
});

test('relato de PvP sai do motor e chega ao banco', async () => {
  const k = UID + ':2';
  await pedir({op:'carregar', slot:2, heroi:'Mago', nome:'Caio', novo:true});
  await pedir({op:'acoes', slot:2, lote:'P-1', acoes:[{t:'viajar', mapa:'cemiterio', perigosa:true, inst:'SALA9'}]});
  const e = banco.linhas.get(k).estado; e._s.desde -= 10000; e.mochila[0] = {id:'osso', n:2}; e.guilda.saque = {osso:2};
  const r = await pedir({op:'acoes', slot:2, lote:'P-2', acoes:[{t:'morte', h:'Mago', pvp:{k:'22222222-2222-4222-8222-222222222222', tipo:'pk'}}]});
  assert.equal(r.corpo.r[0].ok, true);
  const rel = banco.relatos.at(-1); assert.equal(rel.lado, 'v'); assert.equal(rel.inst, 'SALA9'); assert.deepEqual(rel.itens, {osso:2}, 'pedido sem o lugar da morte (jogo antigo): o saque vai no relato; com o lugar, vira bolsa (test-bolsa-pvp.mjs)'); assert.equal(rel.vitima, UID);
  assert.equal((await pedir({}, 'tok.a.b', 'GET')).status, 405);
});
