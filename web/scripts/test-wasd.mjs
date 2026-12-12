import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../src/ui/movimento-regras.js';

const ler = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const memoria = (v = null) => { const m = new Map(v ? [[M.CHAVE_MOVIMENTO, v]] : []); return {getItem:k => m.get(k) ?? null, setItem:(k, x) => m.set(k, x)}; };

test('modo de movimento: mouse por padrão, WASD quando escolhido, guardado no aparelho', () => {
  assert.equal(M.lerModo(memoria()), 'mouse');
  assert.equal(M.lerModo(memoria('wasd')), 'wasd');
  assert.equal(M.lerModo(memoria('outra coisa')), 'mouse');
  assert.equal(M.lerModo({getItem() { throw Error('sem armazenamento'); }}), 'mouse');
  assert.equal(M.lerModo(null), 'mouse');
});

test('teclas das habilidades: Q W E R no mouse; 1 2 3 4 no WASD (o W anda); 1 a 4 valem nos dois', () => {
  assert.deepEqual(M.ROTULOS.mouse, ['Q', 'W', 'E', 'R']);
  assert.deepEqual(M.ROTULOS.wasd, ['1', '2', '3', '4']);
  for (const m of M.MODOS) for (let i = 0; i < 4; i++) assert.equal(M.TECLAS_HAB[m]['Digit' + (i + 1)], i);
  assert.equal(M.TECLAS_HAB.mouse.KeyW, 1);
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'Space']) assert.ok(!(k in M.TECLAS_HAB.wasd), k + ' não é habilidade no WASD');
  assert.equal(M.rotuloHab(2, 'wasd'), '3'); assert.equal(M.rotuloHab(2, 'mouse'), 'E');
});

test('direção: setas nos dois modos; W A S D só no WASD; teclas opostas se anulam', () => {
  const d = (k, m) => M.direcaoTeclas(new Set(k), m);
  assert.deepEqual(d(['KeyW'], 'mouse'), [0, 0], 'no modo mouse o W é habilidade, não anda');
  assert.deepEqual(d(['KeyW'], 'wasd'), [0, -1]);
  assert.deepEqual(d(['KeyS', 'KeyD'], 'wasd'), [1, 1]);
  assert.deepEqual(d(['KeyA'], 'wasd'), [-1, 0]);
  assert.deepEqual(d(['KeyA', 'KeyD'], 'wasd'), [0, 0]);
  assert.deepEqual(d(['ArrowUp'], 'mouse'), [0, -1]);
  assert.deepEqual(d(['ArrowUp', 'KeyW'], 'wasd'), [0, -1], 'seta e tecla juntas não andam mais rápido');
});

test('ajuda do painel Teclas conforme o modo', () => {
  const nomes = ['bola de fogo', 'gelo', 'orbes', 'meteoros'];
  const w = M.ajudaControles('wasd', nomes), m = M.ajudaControles('mouse', nomes);
  assert.ok(w.includes('<b>W A S D</b> andam') && w.includes('<b>Espaço</b>') && w.includes('<b>1</b> bola de fogo') && w.includes('<b>4</b> meteoros'));
  assert.ok(m.includes('<b>Clique direito</b>') && m.includes('<b>Q</b> bola de fogo') && m.includes('<b>R</b> meteoros') && !m.includes('W A S D'));
});

test('patch do WASD: ligado no jogo, na escolha de personagem e na montagem', () => {
  const p = ler('patch-wasd.cjs');
  for (const g of ['rpMovDirecao(teclas, rpMov.modo())', 'rpMov.mapa()', "e.code === 'KeyA' && !rpMov.wasd()", "e.code === 'KeyS' && !rpMov.wasd()",
    'TQ.ataque = true; botaoAtaque()', 'rpMov.montarPainel()', 'AJUDA[n]()', 'rpRotuloHab(i)', 'podeAtacar(alvo)) ordemAtacar(alvo)'])
    assert.ok(p.includes(g), 'falta no patch: ' + g);
  assert.ok(ler('build-lobby-aura.sh').includes('node patch-wasd.cjs'));
  const ui = ler('src/ui/movimento.js');
  assert.ok(ui.includes("id = 'rpMovimento'") && ui.includes('b.blur()'), 'escolha no painel Teclas, devolvendo o teclado ao jogo');
});
