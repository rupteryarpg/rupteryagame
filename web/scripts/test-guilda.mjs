import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/guilda/regras.js';

const MAPAS = {cemiterio:{nivel:1, nivelMax:10}, floresta:{nivel:10, nivelMax:24}, catacumba:{nivel:25, nivelMax:50}};

test('save antigo ganha guilda completa e bag save do rank', () => {
  const g = R.completarGuilda(undefined);
  assert.equal(g.pontos, 0); assert.equal(g.bagSave.length, 2); assert.deepEqual(g.contratos, []);
  const v = R.completarGuilda({v:1, pontos:600, bagSave:[{id:'osso', n:2}]});
  assert.equal(R.rankDe(v.pontos).id, 'ouro'); assert.equal(v.bagSave.length, 4); assert.deepEqual(v.bagSave[0], {id:'osso', n:2});
});

test('ranks seguem os pontos', () => {
  assert.equal(R.rankDe(0).nome, 'Cobre'); assert.equal(R.rankDe(149).nome, 'Cobre'); assert.equal(R.rankDe(150).nome, 'Prata');
  assert.equal(R.proximoRank(1200), null); assert.equal(R.proximoRank(10).nome, 'Prata');
});

test('mural respeita rank e nível', () => {
  const g = R.completarGuilda(null);
  const of = R.gerarOfertas(g, {nivel:1, mapas:MAPAS, sorte:() => 0});
  assert.equal(of.length, 3, 'mesmo só com esqueletos o mural tem três ofertas');
  assert.ok(of.every(o => o.mapa === 'cemiterio'), 'nível 1 só recebe o cemitério');
  const g2 = R.completarGuilda({v:1, pontos:0});
  assert.ok(R.gerarOfertas(g2, {nivel:30, mapas:MAPAS, sorte:() => .5}).every(o => o.mapa !== 'catacumba'), 'Cobre não pega as Catacumbas');
});

test('contrato: aceitar, progresso pelos abates, entregar paga e sobe de rank', () => {
  const g = R.completarGuilda({v:1, pontos:140});
  g.ofertas = [R.contrato(g, 'cemiterio', 'Esqueleto', 20)];
  const abates = {Esqueleto:7};
  const a = R.aceitar(g, g.ofertas[0].id, abates); assert.ok(a.ok);
  const c = g.contratos[0];
  assert.equal(R.progresso(c, abates), 0);
  assert.equal(R.entregar(g, c.id, {Esqueleto:20}).ok, false);
  const r = R.entregar(g, c.id, {Esqueleto:27});
  assert.ok(r.ok); assert.equal(r.ouro, c.ouro); assert.equal(g.pontos, 140 + c.pontos);
  assert.equal(r.subiu?.id, 'prata'); assert.equal(g.bagSave.length, 3); assert.equal(g.contratos.length, 0);
});

test('no máximo três contratos', () => {
  const g = R.completarGuilda(null);
  g.ofertas = ['Esqueleto', 'Goblin', 'GoblinFacas', 'GoblinBruto'].map(t => R.contrato(g, 'floresta', t, 20));
  for (let i = 0; i < 3; i++) assert.ok(R.aceitar(g, g.ofertas[0].id, {}).ok);
  assert.equal(R.aceitar(g, g.ofertas[0].id, {}).ok, false);
});

test('morte: some só o saque desta caçada; o que estava antes e a bag save ficam', () => {
  const g = R.completarGuilda(null);
  const mochila = [{id:'pocao_vida', n:5}, {id:'osso', n:12}, {id:'espada', n:1}, null];
  g.saque = {osso:10, pocao_vida:2, espada:1};
  // guarda a espada na bag save: deixa de estar em risco
  assert.ok(R.guardarNaBagSave(g, mochila, 2).ok);
  assert.equal(g.saque.espada, undefined);
  const perdido = R.perderSaque(mochila, g.saque);
  assert.deepEqual(perdido, {osso:10, pocao_vida:2});
  assert.deepEqual(mochila[0], {id:'pocao_vida', n:3}); assert.deepEqual(mochila[1], {id:'osso', n:2});
  assert.deepEqual(g.bagSave[0], {id:'espada', n:1});
});

test('bag save tem limite pelo rank e devolve para a mochila', () => {
  const g = R.completarGuilda(null);
  const mo = [{id:'a', n:1}, {id:'b', n:1}, {id:'c', n:1}, null];
  assert.ok(R.guardarNaBagSave(g, mo, 0).ok); assert.ok(R.guardarNaBagSave(g, mo, 1).ok);
  assert.equal(R.guardarNaBagSave(g, mo, 2).ok, false);
  assert.ok(R.tirarDaBagSave(g, mo, 0).ok); assert.ok(mo.some(s => s && s.id === 'a'));
});

test('durabilidade cai na morte sem passar de zero', () => {
  const d = {elmo:5, peito:100};
  R.perderDurabilidade(d, ['elmo', 'peito', 'botas']);
  assert.deepEqual(d, {elmo:0, peito:90, botas:90});
});

test('analisador calcula por hora e lucro', () => {
  const s = R.novaSessao('cemiterio', 0);
  for (const [k, v] of [['tempo', 1800], ['xp', 900], ['ouro', 300], ['vendas', 100], ['custoPocoes', 40], ['abates', 50], ['poVida', 3]]) R.somarSessao(s, k, v);
  R.somarSessao(s, 'mapa', 5); R.somarSessao(s, 'xp', -10);
  const r = R.resumoSessao(s);
  assert.equal(r.xpHora, 1800); assert.equal(r.lucro, 360); assert.equal(r.lucroHora, 720); assert.equal(r.ouro, 400);
  assert.equal(R.fmtTempo(65), '1:05'); assert.equal(R.fmtTempo(3725), '1:02:05');
});

test('patch da guilda liga os ganchos no jogo', () => {
  const p = readFileSync(new URL('../patch-guilda.cjs', import.meta.url), 'utf8');
  for (const g of ['rpGuilda?.protegido()', 'rpGuilda?.atacado()', 'rpGuilda?.morreu()', 'rpGuilda?.aposReviver()', 'rpGuilda?.med(', 'rpGuilda?.pegou(', "kits:['GuildaKit']", 'rpGuilda.atualizar()'])
    assert.ok(p.includes(g), g);
  const lojas = readFileSync(new URL('../src/lojas.js', import.meta.url), 'utf8');
  assert.ok(lojas.includes('SM_Guild_Alchemy_01') && lojas.includes('SM_Guild_Forge_01'));
  const mapa = JSON.parse(readFileSync(new URL('../src/dados/mapa_cidade.json', import.meta.url), 'utf8'));
  assert.equal(mapa.portais.length, 0, 'o salão não tem portais');
  assert.ok(mapa.balcao && mapa.itens.some(i => i.p === 'SM_Guild_Counter_01'));
  for (const p of ['SM_Guild_Alchemy_01', 'SM_Guild_Forge_01']) assert.ok(mapa.itens.some(i => i.p === p), p);
});
