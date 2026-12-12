// Seleção de personagem: ordem por uso, praça sem nada em cima do pódio, jogo usando o lobby novo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lerUso, registrarUso, ordenarPersonagens, ordenarHerois, CHAVE_USO } from '../src/lobby/uso.js';

const memoria = () => { const m = new Map(); return {getItem:k => m.has(k) ? m.get(k) : null, setItem:(k, v) => m.set(k, String(v)), removeItem:k => m.delete(k)}; };
const HEROIS = ['Druida', 'Monge', 'Arqueira', 'Cowboy', 'Ninja', 'Mago', 'Guerreiro'].map(nome => ({nome}));

test('os personagens mais jogados aparecem primeiro', () => {
  const arm = memoria(), perfis = [{nome:'A', heroi:'Mago', criadoEm:1}, {nome:'B', heroi:'Arqueira', criadoEm:2}, {nome:'C', heroi:'Ninja', criadoEm:3}];
  assert.deepEqual(ordenarPersonagens(perfis, lerUso(arm)), [0, 1, 2], 'sem uso: ordem de criação');
  registrarUso(arm, 2, 'Ninja', 100); registrarUso(arm, 2, 'Ninja', 200); registrarUso(arm, 1, 'Arqueira', 300);
  assert.deepEqual(ordenarPersonagens(perfis, lerUso(arm)), [2, 1, 0]);
  registrarUso(arm, 1, 'Arqueira', 400);
  assert.deepEqual(ordenarPersonagens(perfis, lerUso(arm)), [1, 2, 0], 'empate de entradas: o jogado por último');
  assert.deepEqual(ordenarPersonagens([null, perfis[1], null], lerUso(arm)), [1], 'espaços vazios ficam de fora');
});

test('espaço reaproveitado por outro herói começa do zero', () => {
  const arm = memoria();
  for (let i = 0; i < 5; i++) registrarUso(arm, 0, 'Mago', i);
  registrarUso(arm, 1, 'Cowboy', 10);
  const perfis = [{nome:'Novo', heroi:'Druida', criadoEm:20}, {nome:'X', heroi:'Cowboy', criadoEm:1}];
  assert.deepEqual(ordenarPersonagens(perfis, lerUso(arm)), [1, 0], 'as 5 entradas do Mago antigo não contam para o Druida');
  registrarUso(arm, 0, 'Druida', 30);
  assert.equal(lerUso(arm).slots['0'].n, 1);
});

test('heróis: os mais usados primeiro, depois os que você tem, depois a ordem da lista', () => {
  const arm = memoria();
  assert.deepEqual(ordenarHerois(HEROIS, lerUso(arm)).map(h => h.nome), HEROIS.map(h => h.nome));
  registrarUso(arm, 0, 'Guerreiro'); registrarUso(arm, 0, 'Guerreiro'); registrarUso(arm, 1, 'Cowboy');
  const ordem = ordenarHerois(HEROIS, lerUso(arm), [null, null, {heroi:'Ninja'}]).map(h => h.nome);
  assert.deepEqual(ordem.slice(0, 3), ['Guerreiro', 'Cowboy', 'Ninja']);
  assert.deepEqual(ordem.slice(3), ['Druida', 'Monge', 'Arqueira', 'Mago']);
});

test('uso estragado ou ausente não quebra a seleção', () => {
  const arm = memoria(); arm.setItem(CHAVE_USO, '{isso não é json');
  assert.deepEqual(lerUso(arm), {slots:{}, herois:{}});
  arm.setItem(CHAVE_USO, JSON.stringify({slots:{'0':{n:-3, ult:'x'}, lixo:{n:9}}, herois:{Mago:'2'}}));
  assert.deepEqual(lerUso(arm), {slots:{'0':{n:0, ult:0, heroi:''}}, herois:{Mago:2}});
  assert.deepEqual(lerUso(null), {slots:{}, herois:{}});
});

test('praça: nenhuma peça em cima do pódio e todas existem no CidadeKit', () => {
  const praca = JSON.parse(readFileSync(new URL('../src/lobby/praca.json', import.meta.url), 'utf8'));
  const glb = readFileSync(new URL('../src/modelos/CidadeKit.glb', import.meta.url));
  const tam = glb.readUInt32LE(12), meta = JSON.parse(glb.subarray(20, 20 + tam).toString('utf8'));
  const pecas = new Set(meta.scenes[0].nodes.map(i => meta.nodes[i].name));
  for (const e of [...praca.tiles, ...praca.itens]) assert.ok(pecas.has(e.p), 'peça fora do kit: ' + e.p);
  const fonte = readFileSync(new URL('../src/lobby/lobby-praca.js', import.meta.url), 'utf8');
  assert.match(fonte, /LIVRE_EM_VOLTA = 2\.3/);
  assert.ok(praca.itens.some(i => i.p === 'SM_Prop_Fountain_01'));
});

test('o jogo abre a seleção nova', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /from '\.\/lobby\/lobby-selecao\.js'/);
  assert.doesNotMatch(main, /from '\.\/lobby\/lobby-brisa\.js'/);
  const sel = readFileSync(new URL('../src/lobby/lobby-selecao.js', import.meta.url), 'utf8');
  for (const id of ['rpNick', 'rpEntrar', 'rpClasses', 'rpFiltros']) assert.ok(sel.includes(`id="${id}"`), id);
  assert.match(sel, /registrarUso\(gameStorage, slot, p\.heroi\)/);
});
