// Uma bolsa por monstro (src/itens/bolsa-saque.js e patch-bolsa-saque.cjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { bolsaJunto, guardar, proximo, itensNaBolsa, JUNTO_TEMPO, PAUSA_ITEM } from '../src/itens/bolsa-saque.js';

const bolsa = (x, z, t0, extra = {}) => ({id:'osso', srv:1, t0, aberta:0, origem:{x, z}, resto:[], ...extra});

test('o que cai do mesmo monstro (mesmo lugar e instante) vai na mesma bolsa', () => {
  const a = bolsa(2, 3, 10), drops = [a];
  assert.equal(bolsaJunto(drops, {x:2, z:3}, 10), a);
  assert.equal(bolsaJunto(drops, {x:2.05, z:3}, 10 + JUNTO_TEMPO - .01), a);
  assert.equal(bolsaJunto(drops, {x:4, z:3}, 10), null, 'outro monstro, outro lugar: outra bolsa');
  assert.equal(bolsaJunto(drops, {x:2, z:3}, 10 + JUNTO_TEMPO + .1), null, 'outro monstro morto depois no mesmo lugar: outra bolsa');
  assert.equal(bolsaJunto([bolsa(2, 3, 10, {aberta:11})], {x:2, z:3}, 10.1), null, 'bolsa já aberta não recebe mais nada');
  assert.equal(bolsaJunto([{id:'x', t0:10, aberta:0}], {x:0, z:0}, 10), null, 'bolsa sem origem (outras) fica de fora');
});

test('pegar: um item depois do outro; a bolsa só abre quando esvazia', () => {
  const d = bolsa(0, 0, 10);
  guardar(d, 'vela', 2); guardar(d, 'espada_nv5', 3);
  assert.equal(itensNaBolsa(d), 3);
  assert.equal(proximo(d, 11), true); assert.deepEqual([d.id, d.srv, d.esperaAte], ['vela', 2, 11 + PAUSA_ITEM]);
  assert.equal(proximo(d, 12), true); assert.deepEqual([d.id, d.srv], ['espada_nv5', 3]);
  assert.equal(itensNaBolsa(d), 1);
  assert.equal(proximo(d, 13), false, 'acabou: agora abre');
});

test('patch: criarDrop junta, abrirBolsa passa para o próximo e a pausa vale sem servidor', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(s, /rpBolsaSaque\.bolsaJunto\(drops, p, T\)/);
  assert.match(s, /if \(rpBolsaSaque\.proximo\(d, T\)\)/);
  assert.match(s, /origem:\{x:p\.x, z:p\.z\}, resto:\[\]/);
  assert.match(s, /if \(T < \(d\.esperaAte \|\| 0\)\) continue;\n {6}if \(SRV\) \{ rpPegarServidor\(d\); continue; \}/);
});

test('bolsa nova do Meshy: arquivo leve no build e carregada no lugar da do kit', () => {
  const tam = statSync(new URL('../src/modelos/bolsa_saque.glb', import.meta.url)).size;
  assert.ok(tam > 5000 && tam < 120_000, 'bolsa_saque.glb: ' + tam + ' bytes');
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(s, /ITKIT\.BolsaSaqueMeshy = \{partes, box\}/);
  assert.match(s, /if \(ITKIT\.BolsaSaqueMeshy\) \{/);
  assert.match(s, /MAT_KIT\.add\(mat\)/, 'o material da bolsa não é descartado quando uma bolsa some');
});
