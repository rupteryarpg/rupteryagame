// Migração 005 (bolsas de PvP) num Postgres de verdade, dentro do node (PGlite). Roda as migrações do repositório em
// ordem e confere criar, listar e pegar: cada item sai da bolsa para um jogador só, e chega pela caixa de recados.
// O PGlite não é dependência do jogo: sem ele o teste é pulado. Para rodar:
//   npm i --no-save @electric-sql/pglite && node --test scripts/test-bolsa-pvp-sql.mjs
//   (ou RP_PGLITE=/caminho/para/node_modules/@electric-sql/pglite/dist/index.js node --test ...)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

let PGlite = null;
try { ({ PGlite } = await import(process.env.RP_PGLITE ? pathToFileURL(process.env.RP_PGLITE).href : '@electric-sql/pglite')); } catch (e) { /* sem PGlite */ }
const pular = PGlite ? false : 'PGlite não instalado (veja o comentário no começo do arquivo)';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', C = '33333333-3333-4333-8333-333333333333';
let db;
const um = async (sql, args) => (await db.query(sql, args)).rows[0];
const rpc = async (nome, ...args) => Object.values(await um(`select public.${nome}(${args.map((_, i) => '$' + (i + 1)).join(', ')}) as v`, args))[0];

test('migrações 001 a 005 aplicam num banco vazio', {skip:pular}, async () => {
  db = new PGlite();
  // o que o Supabase já traz: papéis, auth.users e auth.uid()
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create function auth.role() returns text language sql stable as $$ select 'service_role'::text $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;`);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    try { await db.exec(readFileSync(new URL(f, dir), 'utf8')); }
    catch (e) { if (f >= '005') throw new Error(f + ': ' + e.message); await db.exec('rollback').catch(() => {}); console.log('  (migração antiga pulada no PGlite: ' + f + ': ' + String(e.message).slice(0, 90) + ')'); }
  }
  for (const id of [A, B, C]) await db.query('insert into auth.users (id) values ($1)', [id]);
  const t = await um(`select count(*)::int as n from information_schema.tables where table_schema = 'rp_srv' and table_name in ('pvp_bolsas', 'caixa')`);
  assert.equal(t.n, 2, 'tabelas rp_srv.pvp_bolsas e rp_srv.caixa');
});

test('criar e listar: a bolsa aparece só na própria caçada, com o tempo que resta', {skip:pular}, async () => {
  const id = await rpc('rp_srv_bolsa_criar', A, 'principal:ABC123', 'cemiterio', 'Ana', JSON.stringify({osso:3, vela:1, anel_osso:1}), 4.5, -2.25, 180);
  assert.ok(Number(id) > 0);
  assert.equal(await rpc('rp_srv_bolsa_criar', A, 'principal:ABC123', 'cemiterio', 'Ana', '{}', 0, 0, 180), null, 'bolsa vazia não é criada');
  const l = await rpc('rp_srv_bolsas', 'principal:ABC123');
  assert.equal(l.length, 1); assert.equal(Number(l[0].id), Number(id)); assert.equal(l[0].nome, 'Ana'); assert.equal(l[0].mapa, 'cemiterio');
  assert.deepEqual(l[0].itens, {osso:3, vela:1, anel_osso:1}); assert.equal(l[0].x, 4.5); assert.equal(l[0].z, -2.25);
  assert.ok(l[0].resta > 170 && l[0].resta <= 180);
  assert.deepEqual(await rpc('rp_srv_bolsas', 'principal:OUTRA'), [], 'outra caçada não vê');
  assert.deepEqual(await rpc('rp_srv_bolsas', 'teste:ABC123'), [], 'o ambiente de testes não vê a bolsa do principal');
});

test('pegar: tira da bolsa e entrega pela caixa; o que um levou o outro não leva', {skip:pular}, async () => {
  const [b] = await rpc('rp_srv_bolsas', 'principal:ABC123'), id = Number(b.id);
  let r = await rpc('rp_srv_bolsa_pegar', B, 0, 'principal:ABC123', JSON.stringify([{b:id, id:'osso', n:2}, {b:id, id:'anel_osso', n:1}]));
  assert.equal(r.itens, 3);
  r = await rpc('rp_srv_bolsa_pegar', C, 1, 'principal:ABC123', JSON.stringify([{b:id, id:'anel_osso', n:1}, {b:id, id:'osso', n:5}, {b:id, id:'nada', n:1}]));
  assert.equal(r.itens, 1, 'o anel já foi; do osso só restava 1');
  const caixa = (await db.query(`select user_id, slot, item from rp_srv.caixa where item->>'t' = 'pvp_saque' order by id`)).rows;
  assert.deepEqual(caixa.map(x => [x.user_id, x.slot, x.item.itens]), [[B, 0, {osso:2}], [B, 0, {anel_osso:1}], [C, 1, {osso:1}]]);
  assert.equal(caixa[0].item.nome, 'Ana'); assert.equal(Number(caixa[0].item.b), id);
  assert.deepEqual((await rpc('rp_srv_bolsas', 'principal:ABC123'))[0].itens, {vela:1});
  // o personagem lê os recados junto com o estado (rp_srv_ler), como a Edge Function faz
  await db.query(`insert into rp_srv.personagens (user_id, slot, estado) values ($1, 0, '{"v":1}')`, [B]);
  const lido = await rpc('rp_srv_ler', B, 0);
  assert.equal(lido.caixa.length, 2); assert.equal(lido.caixa[0].item.t, 'pvp_saque');
});

test('pegar: caçada errada, pedido torto, bolsa vencida e slot inválido não levam nada', {skip:pular}, async () => {
  const [b] = await rpc('rp_srv_bolsas', 'principal:ABC123'), id = Number(b.id);
  for (const [inst, pedidos] of [['principal:OUTRA', [{b:id, id:'vela', n:1}]], ['teste:ABC123', [{b:id, id:'vela', n:1}]], ['principal:ABC123', [{b:id, id:'vela', n:-1}]],
    ['principal:ABC123', [{b:'x', id:'vela', n:1}]], ['principal:ABC123', [{b:id, id:'vela', n:0}]], ['principal:ABC123', [{b:id, n:1}]], ['principal:ABC123', ['lixo', 5, null]], ['principal:ABC123', {b:id}]])
    assert.equal((await rpc('rp_srv_bolsa_pegar', C, 1, inst, JSON.stringify(pedidos))).itens, 0, inst + ' ' + JSON.stringify(pedidos));
  await assert.rejects(rpc('rp_srv_bolsa_pegar', C, 7, 'principal:ABC123', JSON.stringify([{b:id, id:'vela', n:1}])), /slot/);
  await db.query(`update rp_srv.pvp_bolsas set expira = now() - interval '1 second' where id = $1`, [id]);
  assert.equal((await rpc('rp_srv_bolsa_pegar', C, 1, 'principal:ABC123', JSON.stringify([{b:id, id:'vela', n:1}]))).itens, 0, 'bolsa vencida');
  assert.deepEqual(await rpc('rp_srv_bolsas', 'principal:ABC123'), [], 'bolsa vencida some da lista');
  // bolsa esvaziada some da lista
  const id2 = await rpc('rp_srv_bolsa_criar', A, 'principal:ABC123', 'cemiterio', 'Ana', JSON.stringify({osso:1}), 0, 0, 180);
  assert.equal((await rpc('rp_srv_bolsa_pegar', C, 1, 'principal:ABC123', JSON.stringify([{b:Number(id2), id:'osso', n:9}]))).itens, 1);
  assert.deepEqual(await rpc('rp_srv_bolsas', 'principal:ABC123'), []);
});

test('só o servidor chama: anon e authenticated não executam nem leem a tabela', {skip:pular}, async () => {
  for (const papel of ['anon', 'authenticated']) {
    await db.exec(`set role ${papel}`);
    try {
      await assert.rejects(db.query(`select public.rp_srv_bolsas('principal:ABC123')`), /permission denied/);
      await assert.rejects(db.query(`select public.rp_srv_bolsa_pegar($1, 0, 'principal:ABC123', '[]'::jsonb)`, [B]), /permission denied/);
      await assert.rejects(db.query(`select * from rp_srv.pvp_bolsas`), /permission denied/);
    } finally { await db.exec('reset role'); }
  }
  await db.exec('set role service_role');
  try { assert.deepEqual(Object.values((await db.query(`select public.rp_srv_bolsas('principal:ABC123') as v`)).rows[0])[0], []); } finally { await db.exec('reset role'); }
});
