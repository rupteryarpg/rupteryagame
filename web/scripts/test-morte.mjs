import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESPERA_REVIVER, faltaReviver, textoBotao, textoTempo } from '../src/combate/morte.js';

test('espera para reviver: começa em 5 s e conta até zero', () => {
  assert.equal(ESPERA_REVIVER, 5);
  assert.equal(faltaReviver(100, 100), 5);
  assert.equal(faltaReviver(100, 102.5), 2.5);
  assert.equal(faltaReviver(100, 105), 0);
  assert.equal(faltaReviver(100, 200), 0);
  assert.equal(faltaReviver(100, 101, 30), 29, 'a espera muda num lugar só');
  assert.equal(faltaReviver(undefined, 100), 0, 'sem hora da morte não trava');
});
test('botão: "Reviver em N" arredondado para cima e "Reviver" no fim', () => {
  assert.equal(textoBotao(5), 'Reviver em 5');
  assert.equal(textoBotao(4.01), 'Reviver em 5');
  assert.equal(textoBotao(0.2), 'Reviver em 1');
  assert.equal(textoBotao(0), 'Reviver');
  assert.equal(textoTempo(5), 'Volta em 5 s');
  assert.equal(textoTempo(0.3), 'Volta em 1 s');
});
test('jogo: a hora da morte é guardada e o reviver espera', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const t of ["H.rpMorreuEm = performance.now() / 1000", "if (!H.vivo && rpMorteFalta() > 0) return;", 'window.rpMorte = ', "t.id = 'mortoTempo'", "from './combate/morte.js'"])
    assert.ok(s.includes(t), 'falta no main.js: ' + t);
});
