import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {RAIO_ATIVACAO, posicaoOrigem, encontrarAtivador} from '../src/inimigos/ativacao.js';

const MAPA = 'cemiterio';
const origem = Object.freeze({x: 0, z: 0});
const heroi = (x, z, vivo = true) => ({pos: {x, z}, vivo});
const remoto = (id, x, z, extras = {}) => ({id, pos: {x, z}, vivo: true, obj: {}, mapa: MAPA, ...extras});
const lerMapa = nome => JSON.parse(readFileSync(new URL(`../src/dados/mapa_${nome}.json`, import.meta.url), 'utf8'));

test('origem usa a porta da tenda, aceita zero e só usa x/z como fallback nulo', () => {
  assert.equal(RAIO_ATIVACAO, 5);
  assert.deepEqual(posicaoOrigem({x: 9, z: 8, sx: 0, sz: 0}), {x: 0, z: 0});
  assert.deepEqual(posicaoOrigem({x: 9, z: 8, sx: null}), {x: 9, z: 8});
  assert.deepEqual(posicaoOrigem({x: 9, z: 8, sx: 2}), {x: 2, z: 8});
});

test('as duas covas da entrada real ficam dormentes mesmo após muito tempo', () => {
  const mapa = lerMapa('cemiterio');
  const local = heroi(mapa.inicio[0], mapa.inicio[1]);
  const covas = mapa.covas.filter(c => c.id === 12 || c.id === 13);
  assert.equal(covas.length, 2);
  for (const cova of covas) {
    const distancia = Math.hypot(cova.x - local.pos.x, cova.z - local.pos.z);
    assert.ok(distancia > 5.4 && distancia < 5.5, `distância da cova ${cova.id}: ${distancia}`);
  }
  const agora = Date.now;
  try {
    for (const tempo of [0, 60_000, 3_600_000, 86_400_000]) {
      Date.now = () => tempo;
      for (const cova of covas) assert.equal(encontrarAtivador(cova, local, [], MAPA), null);
    }
  } finally {
    Date.now = agora;
  }
});

test('cruzar o limite de 5 m ativa; o ponto exato da borda é incluído', () => {
  const local = heroi(5.001, 0);
  assert.equal(encontrarAtivador(origem, local, [], MAPA), null);
  local.pos.x = 5;
  assert.deepEqual(encontrarAtivador(origem, local, [], MAPA), {pos: local.pos, id: null, distancia: 5});
  local.pos.x = 4.999;
  assert.equal(encontrarAtivador(origem, local, [], MAPA).pos, local.pos);
  const diagonal = heroi(3, 4);
  assert.equal(encontrarAtivador(origem, diagonal, [], MAPA).distancia, 5);
});

test('herói local morto não ativa nem chama a linha de visão', () => {
  const local = heroi(0, 0, false);
  const visao = () => assert.fail('morto não deve ser candidato à linha de visão');
  assert.equal(encontrarAtivador(origem, local, [], MAPA, visao), null);
});

test('remoto vivo do mesmo mapa ativa quando o anfitrião está longe ou morto', () => {
  const parceiro = remoto('parceiro', 0, 3);
  const remotos = new Map([[parceiro.id, parceiro]]);
  for (const local of [heroi(20, 20), heroi(0, 0, false)]) {
    const resultado = encontrarAtivador(origem, local, remotos.values(), MAPA);
    assert.deepEqual(resultado, {pos: parceiro.pos, id: parceiro.id, distancia: 3});
    assert.equal(resultado.pos, parceiro.pos);
  }
});

test('remotos de outro mapa, sem objeto carregado ou mortos são ignorados', () => {
  const remotos = [remoto('outro-mapa', 0, 1, {mapa: 'floresta'}),
    remoto('sem-modelo', 0, 1, {obj: null}), remoto('morto', 0, 1, {vivo: false}),
    remoto('nome-parecido', 0, 1, {mapa: 'Cemiterio'})];
  const visao = () => assert.fail('remotos inelegíveis não devem chegar à linha de visão');
  assert.equal(encontrarAtivador(origem, heroi(30, 0), remotos, MAPA, visao), null);
});

test('uma parede bloqueia o herói próximo, mas outro herói visível ainda ativa', () => {
  const local = heroi(1, 0);
  const parceiro = remoto('visivel', 0, 4);
  const consultas = [];
  const visao = (centro, pos) => {
    consultas.push({centro, pos});
    return pos === parceiro.pos;
  };
  assert.equal(encontrarAtivador(origem, local, [parceiro], MAPA, visao).id, parceiro.id);
  assert.deepEqual(consultas.map(c => c.centro), [{x: 0, z: 0}, {x: 0, z: 0}]);
  assert.deepEqual(consultas.map(c => c.pos), [local.pos, parceiro.pos]);
  assert.equal(encontrarAtivador(origem, local, [parceiro], MAPA, () => false), null);
});

test('seleciona o elegível mais próximo e consulta visão de todos dentro do raio', () => {
  const local = heroi(3, 0);
  const longe = remoto('longe', 0, 4), perto = remoto('perto', 0, 2), fora = remoto('fora', 0, 6);
  const consultas = [];
  const resultado = encontrarAtivador(origem, local, [longe, perto, fora], MAPA, (centro, pos) => {
    consultas.push(pos);
    return true;
  });
  assert.deepEqual(resultado, {pos: perto.pos, id: perto.id, distancia: 2});
  assert.deepEqual(consultas, [local.pos, longe.pos, perto.pos]);
});

test('empate de distância mantém o local; a consulta não altera os dados de entrada', () => {
  const pos = Object.freeze({x: 0, z: 2});
  const local = Object.freeze({pos, vivo: true});
  const parceiro = Object.freeze(remoto('mesma-distancia', 2, 0));
  assert.deepEqual(encontrarAtivador(origem, local, [parceiro], MAPA), {pos, id: null, distancia: 2});
  assert.deepEqual(local, {pos: {x: 0, z: 2}, vivo: true});
});

test('coordenadas ausentes ou não finitas são ignoradas sem esconder um parceiro válido', () => {
  const invalidas = [null, {}, {x: 0}, {x: NaN, z: 0}, {x: Infinity, z: 0},
    {x: 0, z: -Infinity}, {x: '0', z: 0}];
  const parceiro = remoto('valido', 0, 2);
  const remotos = invalidas.map((pos, i) => remoto(`invalido-${i}`, 0, 0, {pos}));
  remotos.push(parceiro);
  for (const pos of invalidas) {
    const consultas = [];
    const resultado = encontrarAtivador(origem, {pos, vivo: true}, remotos, MAPA, (centro, alvo) => {
      consultas.push(alvo);
      return true;
    });
    assert.equal(resultado.id, parceiro.id);
    assert.deepEqual(consultas, [parceiro.pos]);
  }
  for (const invalida of [...invalidas, {x: 0, z: 0, sx: NaN}]) {
    assert.equal(encontrarAtivador(invalida, heroi(0, 0), [parceiro], MAPA), null);
  }
});

test('tenda real mede a distância e a linha de visão pela porta sx/sz', () => {
  const tenda = lerMapa('floresta').tendas[0];
  const dx = tenda.sx - tenda.x, dz = tenda.sz - tenda.z;
  const comprimento = Math.hypot(dx, dz);
  const local = heroi(tenda.sx + dx / comprimento * 4.9, tenda.sz + dz / comprimento * 4.9);
  assert.ok(Math.hypot(local.pos.x - tenda.x, local.pos.z - tenda.z) > RAIO_ATIVACAO);
  let centroConsultado;
  const resultado = encontrarAtivador(tenda, local, [], 'floresta', (centro, pos) => {
    centroConsultado = centro;
    assert.equal(pos, local.pos);
    return true;
  });
  assert.deepEqual(centroConsultado, {x: tenda.sx, z: tenda.sz});
  assert.ok(Math.abs(resultado.distancia - 4.9) < 1e-10);
  const atras = heroi(tenda.x - dx / comprimento * 4.5, tenda.z - dz / comprimento * 4.5);
  assert.equal(encontrarAtivador(tenda, atras, [], 'floresta'), null);
});

test('raio customizado é inclusivo e raio zero só aceita a própria origem', () => {
  assert.equal(encontrarAtivador(origem, heroi(2, 0), [], MAPA, undefined, 2).distancia, 2);
  assert.equal(encontrarAtivador(origem, heroi(2.001, 0), [], MAPA, undefined, 2), null);
  assert.equal(encontrarAtivador(origem, heroi(0, 0), [], MAPA, undefined, 0).distancia, 0);
  assert.equal(encontrarAtivador(origem, heroi(0.001, 0), [], MAPA, undefined, 0), null);
  for (const raio of [-1, NaN, Infinity]) {
    assert.equal(encontrarAtivador(origem, heroi(0, 0), [], MAPA, undefined, raio), null);
  }
});
