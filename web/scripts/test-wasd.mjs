import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../src/ui/movimento-regras.js';
import * as K from '../src/ui/teclas-regras.js';

const ler = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const memoria = (dados = {}) => { const m = new Map(Object.entries(dados)); return {getItem:k => m.get(k) ?? null, setItem:(k, x) => m.set(k, x)}; };
const mouse = () => K.teclasDoModo('mouse', null), wasd = () => K.teclasDoModo('wasd', null);

test('modo de movimento: mouse por padrão, WASD quando escolhido, guardado no aparelho', () => {
  assert.equal(M.lerModo(memoria()), 'mouse');
  assert.equal(M.lerModo(memoria({[M.CHAVE_MOVIMENTO]:'wasd'})), 'wasd');
  assert.equal(M.lerModo(memoria({[M.CHAVE_MOVIMENTO]:'outra coisa'})), 'mouse');
  assert.equal(M.lerModo({getItem() { throw Error('sem armazenamento'); }}), 'mouse');
  assert.equal(M.lerModo(null), 'mouse');
});

test('teclas de fábrica: Q W E R e 1 a 4 no mouse; 1 2 3 4 e W A S D andando no WASD', () => {
  assert.deepEqual([0, 1, 2, 3].map(i => M.rotuloHab(i, mouse())), ['Q', 'W', 'E', 'R']);
  assert.deepEqual([0, 1, 2, 3].map(i => M.rotuloHab(i, wasd())), ['1', '2', '3', '4']);
  assert.deepEqual(K.acoesDaTecla(mouse(), 'Digit1'), ['hab1'], 'no mouse o 1 também lança');
  assert.deepEqual(K.acoesDaTecla(mouse(), 'KeyW'), ['hab2']);
  assert.deepEqual(K.acoesDaTecla(wasd(), 'KeyW'), ['cima'], 'no WASD o W anda');
  assert.deepEqual(K.acoesDaTecla(wasd(), 'Space'), ['atacar']);
  assert.deepEqual(K.acoesDaTecla(wasd(), 'KeyQ'), [], 'no WASD o Q fica livre');
  assert.deepEqual(K.acoesDaTecla(mouse(), 'KeyF'), ['bolsa']);
  for (const m of ['mouse', 'wasd']) {   // nenhuma tecla de fábrica faz duas coisas
    const t = K.teclasDoModo(m, null), vistas = new Set();
    for (const id of K.IDS) for (const c of t[id]) if (c) { assert.ok(!vistas.has(c), `${m}: ${c} repetida`); vistas.add(c); }
  }
});

test('trocar uma tecla: a habilidade 1 no Q no lugar do 1 (o exemplo do jogador)', () => {
  let r = K.definirTecla(null, 'wasd', 'hab1', 0, 'KeyQ');
  assert.ok(r.ok);
  const t = K.teclasDoModo('wasd', r.custom);
  assert.equal(M.rotuloHab(0, t), 'Q');
  assert.deepEqual(K.acoesDaTecla(t, 'KeyQ'), ['hab1']);
  assert.deepEqual(K.acoesDaTecla(t, 'Digit1'), [], 'o 1 ficou livre');
  assert.deepEqual(K.teclasDoModo('mouse', r.custom), mouse(), 'o outro modo não muda');
  // dar uma tecla que já era de outra ação tira ela da anterior
  r = K.definirTecla(r.custom, 'wasd', 'hab2', 0, 'KeyW');
  const t2 = K.teclasDoModo('wasd', r.custom);
  assert.deepEqual(r.saiu, ['cima']); assert.deepEqual(K.acoesDaTecla(t2, 'KeyW'), ['hab2']); assert.equal(t2.cima[0], '');
  // sem tecla e de volta à de fábrica
  r = K.definirTecla(r.custom, 'wasd', 'hab2', 0, '');
  assert.equal(K.teclasDoModo('wasd', r.custom).hab2[0], '');
  assert.equal(M.rotuloHab(1, K.teclasDoModo('wasd', r.custom)), '—');
  const volta = K.restaurarModo(r.custom, 'wasd');
  assert.deepEqual(K.teclasDoModo('wasd', volta), wasd()); assert.ok(!K.trocado(volta, 'wasd'));
});

test('teclas que ficam com o jogo e guardado estranho', () => {
  for (const c of ['Escape', 'Tab', 'ArrowUp', 'ShiftLeft', 'F7', 'F9', 'F12']) {
    const r = K.definirTecla(null, 'mouse', 'hab1', 0, c);
    assert.ok(!r.ok && r.reservada, c + ' não pode');
  }
  assert.ok(K.definirTecla(null, 'mouse', 'hab1', 0, 'F2').ok, 'F2 pode');
  assert.ok(!K.definirTecla(null, 'mouse', 'nada', 0, 'KeyQ').ok);
  const n = K.normalizarTeclas({mouse:{hab1:['KeyZ', 'Escape'], hab2:['KeyZ', ''], lixo:['KeyX']}, wasd:'oi'});
  assert.deepEqual(n.mouse.hab1, ['KeyZ', ''], 'reservada some');
  assert.deepEqual(K.teclasDoModo('mouse', n).hab2, ['', ''], 'a mesma tecla em duas ações: fica na primeira');
  assert.ok(!('lixo' in n.mouse)); assert.deepEqual(n.wasd, {});
  assert.deepEqual(M.lerTeclas(memoria({[K.CHAVE_TECLAS]:'{quebrado'})), {mouse:{}, wasd:{}});
});

test('direção: setas sempre; as teclas de andar escolhidas; opostas se anulam', () => {
  const d = (k, t) => M.direcaoTeclas(new Set(k), t);
  assert.deepEqual(d(['KeyW'], mouse()), [0, 0], 'no mouse o W é habilidade, não anda');
  assert.deepEqual(d(['KeyW'], wasd()), [0, -1]);
  assert.deepEqual(d(['KeyS', 'KeyD'], wasd()), [1, 1]);
  assert.deepEqual(d(['KeyA', 'KeyD'], wasd()), [0, 0]);
  assert.deepEqual(d(['ArrowUp'], mouse()), [0, -1]);
  assert.deepEqual(d(['ArrowUp', 'KeyW'], wasd()), [0, -1], 'seta e tecla juntas não andam mais rápido');
  const esdf = K.teclasDoModo('wasd', K.definirTecla(K.definirTecla(K.definirTecla(K.definirTecla(null, 'wasd', 'cima', 0, 'KeyE').custom,
    'wasd', 'esquerda', 0, 'KeyS').custom, 'wasd', 'baixo', 0, 'KeyD').custom, 'wasd', 'direita', 0, 'KeyF').custom);
  assert.deepEqual(d(['KeyE'], esdf), [0, -1]); assert.deepEqual(d(['KeyF'], esdf), [1, 0]); assert.deepEqual(d(['KeyW'], esdf), [0, 0]);
  assert.ok(M.ehMovimento(esdf, 'KeyF') && !M.ehMovimento(esdf, 'KeyW'));
});

test('nomes das teclas e ajuda conforme as teclas', () => {
  assert.equal(K.nomeTecla('KeyQ'), 'Q'); assert.equal(K.nomeTecla('Digit3'), '3'); assert.equal(K.nomeTecla('Space'), 'Espaço');
  assert.equal(K.nomeTecla('Numpad2'), 'Num 2'); assert.equal(K.nomeTecla('F2'), 'F2');
  assert.equal(K.nomeTecla('Semicolon', new Map([['Semicolon', 'ç']])), 'Ç', 'usa o teclado do jogador quando o navegador diz');
  const nomes = ['bola de fogo', 'gelo', 'orbes', 'meteoros'];
  const w = M.ajudaControles('wasd', nomes, wasd()), m = M.ajudaControles('mouse', nomes, mouse());
  assert.ok(w.includes('<b>W A S D</b> andam') && w.includes('<b>Espaço</b> ataca') && w.includes('<b>1</b> bola de fogo') && w.includes('clique esquerdo'));
  assert.ok(m.includes('<b>A</b> ataca no cursor') && m.includes('<b>Q</b> bola de fogo') && m.includes('<b>R</b> meteoros') && !m.includes('andam'));
  const q = M.ajudaControles('wasd', nomes, K.teclasDoModo('wasd', K.definirTecla(null, 'wasd', 'hab1', 0, 'KeyQ').custom));
  assert.ok(q.includes('<b>Q</b> bola de fogo'));
});

test('patch das teclas: ligado no jogo, na escolha de personagem, na bolsa e na montagem', () => {
  const p = ler('patch-wasd.cjs');
  for (const g of ['rpMov.direcao(teclas)', 'const ac = rpMov.acoes(e.code)', "ac.includes('mochila')", "ac.includes('pocaoVida')", "ac.find(a => a.startsWith('hab'))",
    "ac.includes('atacar')) { if (H.vivo) { TQ.ataque = true; botaoAtaque(); }", 'rpMov.montarPainel()', 'AJUDA[n]()', 'rpRotuloHab(i)',
    "window.rpTeclaAcao(e.code, 'bolsa')", 'window.rpTeclaDeMovimento?.(e.code)', 'podeAtacar(alvo)) ordemAtacar(alvo)'])
    assert.ok(p.includes(g), 'falta no patch: ' + g);
  assert.ok(ler('build-lobby-aura.sh').includes('node patch-wasd.cjs'));
  const ui = ler('src/ui/movimento.js');
  assert.ok(ui.includes("id = 'rpMovimento'") && ui.includes("janela.id = 'rpTeclasCfg'") && ui.includes('e.stopImmediatePropagation()'),
    'escolha e janela no painel Teclas; com a janela aberta o jogo não recebe as teclas');
});
