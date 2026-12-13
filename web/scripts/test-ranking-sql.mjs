// Migração 007 (ranking) num Postgres de verdade, dentro do node (PGlite): pendentes, gravar e a lista (melhor herói por
// personagem, filtro por classe, ambientes separados, posição de quem pediu). O PGlite não é dependência do jogo: sem
// ele o teste é pulado. Para rodar:
//   npm i --no-save @electric-sql/pglite && node --test scripts/test-ranking-sql.mjs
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
const top = async (amb, tipo, herois, uid, slot, limite = 100) =>
  (await um('select public.rp_srv_ranking_top($1, $2, $3::text[], $4, $5::uuid, $6) as v', [amb, tipo, herois, limite, uid, slot])).v;
const gravar = itens => um('select public.rp_srv_ranking_gravar($1::jsonb) as v', [JSON.stringify(itens)]).then(r => r.v);
const pendentes = async amb => (await db.query('select * from public.rp_srv_ranking_pendentes($1, 50)', [amb])).rows;
const personagem = (uid, slot, quando, heroi = 'Mago') => db.query(
  `insert into rp_srv.personagens (user_id, slot, rev, estado, atualizado) values ($1, $2, 1, $3::jsonb, $4)
   on conflict (user_id, slot) do update set estado = excluded.estado, atualizado = excluded.atualizado`,
  [uid, slot, JSON.stringify({heroi, nivel:{}, equip:{}, _s:{nome:'x'}, ouro:999}), quando]);

test('migrações aplicam num banco vazio (007 inclusa)', {skip:pular}, async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create function auth.role() returns text language sql stable as $$ select 'service_role'::text $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;`);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    try { await db.exec(readFileSync(new URL(f, dir), 'utf8')); }
    catch (e) { if (f >= '007') throw new Error(f + ': ' + e.message); await db.exec('rollback').catch(() => {}); }   // as antigas que o PGlite não roda (006 usa funções de fora do repositório) não importam aqui
  }
  for (const id of [A, B, C]) await db.query('insert into auth.users (id) values ($1)', [id]);
  const t = await um(`select count(*)::int as n from information_schema.tables where table_schema = 'rp_srv' and table_name in ('ranking', 'ranking_fonte')`);
  assert.equal(t.n, 2);
});

test('pendentes: só o ambiente pedido, só os campos do poder, e some depois de gravado', {skip:pular}, async () => {
  await personagem(A, 10, '2026-12-13T10:00:00Z', 'Cowboy');
  await personagem(B, 11, '2026-12-13T10:00:00Z', 'Monge');
  await personagem(C, 0, '2026-12-13T10:00:00Z', 'Mago');
  const p = await pendentes('teste');
  assert.deepEqual(p.map(x => x.slot).sort(), [10, 11]);
  assert.equal(p[0].estado.ouro, undefined, 'só o que o poder usa sai do banco');
  assert.ok('equip' in p[0].estado && '_s' in p[0].estado);
  assert.equal((await pendentes('principal')).length, 1);
  const n = await gravar([
    {user_id:A, slot:10, fonte:'2026-12-13T10:00:00Z', nome:'Ana', linhas:[{heroi:'Cowboy', nivel:30, xp:5, poder:1500, atual:true}, {heroi:'Monge', nivel:12, xp:0, poder:600}]},
    {user_id:B, slot:11, fonte:'2026-12-13T10:00:00Z', nome:'Bia', linhas:[{heroi:'Monge', nivel:20, xp:0, poder:1900, atual:true}]},
    {user_id:C, slot:0, fonte:'2026-12-13T10:00:00Z', nome:'Caio', linhas:[{heroi:'Mago', nivel:50, xp:0, poder:2600, atual:true}]},
  ]);
  assert.equal(n, 3);
  assert.equal((await pendentes('teste')).length, 0);
});

test('lista: melhor herói por personagem, ordem do ranking, posição de quem pediu', {skip:pular}, async () => {
  const p = await top('teste', 'poder', null, A, 10);
  assert.deepEqual(p.lista.map(l => [l.pos, l.nome, l.heroi, l.poder]), [[1, 'Bia', 'Monge', 1900], [2, 'Ana', 'Cowboy', 1500]]);
  assert.deepEqual([p.eu.pos, p.eu.nome], [2, 'Ana']);
  assert.equal(p.total, 2);
  assert.ok(!JSON.stringify(p).includes(A), 'sem id de conta');
  const n = await top('teste', 'nivel', null, B, 11);
  assert.deepEqual(n.lista.map(l => l.nome), ['Ana', 'Bia'], 'por nível a Ana (30) passa a Bia (20)');
  const lut = await top('teste', 'poder', ['Monge'], A, 10);
  assert.deepEqual(lut.lista.map(l => [l.nome, l.heroi, l.poder]), [['Bia', 'Monge', 1900], ['Ana', 'Monge', 600]], 'Lutador: só Monges');
  assert.equal((await top('teste', 'poder', ['Druida'], A, 10)).lista.length, 0);
  assert.equal((await top('teste', 'poder', ['Druida'], A, 10)).eu, null);
  const pr = await top('principal', 'poder', null, A, 0);
  assert.deepEqual(pr.lista.map(l => l.nome), ['Caio'], 'principal separado do teste');
  assert.equal(pr.eu, null);
  assert.equal((await top('teste', 'poder', null, A, 10, 1)).lista.length, 1, 'limite');
});

test('gravar: conta velha não passa por cima da nova; apagado sai do ranking', {skip:pular}, async () => {
  await personagem(B, 11, '2026-12-13T11:00:00Z', 'Monge');
  assert.equal((await pendentes('teste')).length, 1, 'a Bia mudou');
  await gravar([{user_id:B, slot:11, fonte:'2026-12-13T11:00:00Z', nome:'Bia', linhas:[{heroi:'Monge', nivel:21, xp:0, poder:1950}]}]);
  const velho = await gravar([{user_id:B, slot:11, fonte:'2026-12-13T10:00:00Z', nome:'Bia', linhas:[{heroi:'Monge', nivel:1, xp:0, poder:30}]}]);
  assert.equal(velho, 0, 'conta mais velha ignorada');
  assert.equal((await top('teste', 'poder', null, B, 11)).lista[0].poder, 1950);
  await db.query('delete from rp_srv.personagens where user_id = $1 and slot = 11', [B]);
  assert.deepEqual((await top('teste', 'poder', null, A, 10)).lista.map(l => l.nome), ['Ana'], 'apagado some da lista na hora');
  await gravar([]);
  assert.equal((await um('select count(*)::int as n from rp_srv.ranking where user_id = $1 and slot = 11', [B])).n, 0, 'e da tabela no próximo gravar');
});

test('permissões: o navegador (anon/authenticated) não chama as funções nem lê as tabelas', {skip:pular}, async () => {
  for (const f of ['rp_srv_ranking_pendentes(text, integer)', 'rp_srv_ranking_gravar(jsonb)', 'rp_srv_ranking_top(text, text, text[], integer, uuid, integer)']) {
    for (const papel of ['anon', 'authenticated']) {
      const r = await um(`select has_function_privilege($1, 'public.${f}', 'execute') as ok`, [papel]);
      assert.equal(r.ok, false, `${papel} não executa ${f}`);
    }
    assert.equal((await um(`select has_function_privilege('service_role', 'public.${f}', 'execute') as ok`)).ok, true);
  }
  for (const t of ['rp_srv.ranking', 'rp_srv.ranking_fonte']) assert.equal((await um(`select has_table_privilege('authenticated', '${t}', 'select') as ok`)).ok, false);
});
