// Modo de movimento: o jogador escolhe, no painel Teclas, andar pelo mouse (como era: clique direito, Q W E R) ou por
// W A S D (as habilidades vão para 1 2 3 4, Espaço ataca o monstro mais perto e o clique esquerdo num monstro ataca).
// Regras em src/ui/movimento-regras.js; o painel em src/ui/movimento.js. Roda por último, depois do patch-interface.
const fs = require('node:fs');
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`WASD (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  fn(troca, () => s, v => { s = v; });
  fs.writeFileSync(f, s);
}

arquivo('src/main.js', (troca, ler, por) => {
  if (ler().includes("from './ui/movimento.js'")) throw Error('WASD já instalado');
  // criado antes de tudo: a ajuda e a barra de habilidades leem o modo já na primeira tela
  por("import { criarMovimento as rpCriarMovimento, direcaoTeclas as rpMovDirecao } from './ui/movimento.js';\n"
    + "const rpMovGancho = {f: null}; // o jogo roda dentro de uma função: rpMovAplicar se registra aqui quando ela começa\n"
    + "const rpMov = rpCriarMovimento({aoMudar: m => rpMovGancho.f?.(m)});\n" + ler());

  // ---- ajuda do painel Teclas conforme o modo
  troca("}).map(([n, h]) => [n, `<div><b>Clique direito</b> anda e ataca · <b>A</b> ataca no cursor (kitar) · <b>S</b> para</div>`\n"
    + "  + `<div><b>Q</b> ${h[0]} · <b>W</b> ${h[1]} · <b>E</b> ${h[2]} · <b>R</b> ${h[3]}</div><div>Segure a tecla para ver a mira; solte para lançar</div>`\n  + `",
    "}).map(([n, h]) => [n, () => rpMov.ajuda(h)\n  + `");
  troca("  $('#help').innerHTML = AJUDA[n];\n",
    "  rpMov.montarPainel(); for (const [i, h] of HAB[n].entries()) h.tecla = rpMov.rotulo(i);\n  $('#help').innerHTML = AJUDA[n]();\n");
  troca("function hudHeroi() {\n",
    "// troca de modo no meio do jogo: rótulos das habilidades (barra, dicas, painéis) e a ajuda, sem refazer a barra\n"
    + "function rpMovAplicar() {\n"
    + "  for (const lista of Object.values(HAB)) lista.forEach((h, i) => { h.tecla = rpMov.rotulo(i); });\n"
    + "  for (const el of document.querySelectorAll('#habs .hab[data-i] .k')) el.textContent = rpMov.rotulo(+el.closest('.hab').dataset.i);\n"
    + "  if (heroi) $('#help').innerHTML = AJUDA[heroi.nome]();\n"
    + "  mensagem(rpMov.wasd() ? 'Andar com W A S D · habilidades em 1 2 3 4 · Espaço ataca' : 'Andar com o mouse (clique direito) · habilidades em Q W E R', 3);\n"
    + "}\n"
    + "rpMovGancho.f = rpMovAplicar;\n"
    + "function hudHeroi() {\n");

  // ---- teclado: habilidades pelo mapa do modo; no WASD, A e S andam e o Espaço ataca
  troca("  if (e.code in TECLA_HAB) abrirMira(TECLA_HAB[e.code], e.code);\n"
    + "  else if (e.code === 'KeyA') {",
    "  const rpMapa = rpMov.mapa();\n"
    + "  if (e.code in rpMapa) abrirMira(rpMapa[e.code], e.code);\n"
    + "  else if (e.code === 'Space' && rpMov.wasd()) { if (H.vivo) { TQ.ataque = true; botaoAtaque(); } } // segurar continua caçando\n"
    + "  else if (e.code === 'KeyA' && !rpMov.wasd()) {");
  troca("  else if (e.code === 'KeyS') pararTudo();\n", "  else if (e.code === 'KeyS' && !rpMov.wasd()) pararTudo();\n");
  troca("addEventListener('keyup', e => { teclas.delete(e.code); if (MIRA.tecla === e.code) lancarMira(); });",
    "addEventListener('keyup', e => { teclas.delete(e.code); if (MIRA.tecla === e.code) lancarMira(); if (e.code === 'Space' && rpMov.wasd()) TQ.ataque = false; });");
  troca("addEventListener('blur', () => { teclas.clear(); CURSOR.dir = false; fecharMira(); });",
    "addEventListener('blur', () => { teclas.clear(); CURSOR.dir = false; fecharMira(); if (rpMov.wasd()) TQ.ataque = false; });");

  // ---- mouse: no WASD o clique esquerdo num monstro também ataca (o direito segue andando e atacando nos dois modos)
  troca("    if (MIRA.i >= 0) { lancarMira(); return; }\n    if (p) fixarAlvo(p);\n",
    "    if (MIRA.i >= 0) { lancarMira(); return; }\n    if (p) fixarAlvo(p);\n"
    + "    if (rpMov.wasd() && H.vivo) { const alvo = inimigoSob(e.clientX, e.clientY); if (podeAtacar(alvo)) ordemAtacar(alvo); }\n");

  // ---- movimento a cada quadro: setas sempre; W A S D no modo WASD
  troca("  let ix = teclas.has('ArrowRight') - teclas.has('ArrowLeft') + joy.x;\n  let iz = teclas.has('ArrowDown') - teclas.has('ArrowUp') + joy.y;\n",
    "  const rpDir = rpMovDirecao(teclas, rpMov.modo()); // setas sempre; W A S D no modo WASD\n  let ix = rpDir[0] + joy.x;\n  let iz = rpDir[1] + joy.y;\n");
});

// escolha de personagem: as teclas das habilidades conforme o modo
arquivo('src/lobby/lobby-selecao.js', (troca, ler, por) => {
  por("import { rotuloHab as rpRotuloHab } from '../ui/movimento-regras.js';\n" + ler());
  troca("<b>${'QWER'[i]}</b>", "<b>${rpRotuloHab(i)}</b>");
});
// ações pendentes da guilda: andar com W e D também cancela (como A e S)
arquivo('src/guilda/guilda.js', troca => troca("st.pendente && ['Escape', 'KeyS', 'KeyA', 'KeyT',", "st.pendente && ['Escape', 'KeyS', 'KeyA', 'KeyW', 'KeyD', 'KeyT',"));
// ação pendente da loja: andar com o D também cancela (como W A S)
arquivo('src/lojas.js', troca => troca("['Escape','KeyS','KeyA','KeyT','KeyW',", "['Escape','KeyS','KeyA','KeyD','KeyT','KeyW',"));
