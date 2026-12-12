// Modo de movimento e teclas configuráveis. No painel Teclas o jogador escolhe andar pelo mouse (como era: clique direito,
// Q W E R) ou por W A S D (habilidades em 1 2 3 4, Espaço ataca o mais perto, clique esquerdo num monstro ataca), e em
// "Configurar teclas" troca a tecla de cada ação. O teclado do jogo passa a perguntar ao módulo qual ação cada tecla faz.
// Regras em src/ui/movimento-regras.js e src/ui/teclas-regras.js; painel e janela em src/ui/movimento.js.
// Roda por último, depois do patch-interface.
const fs = require('node:fs');
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`Teclas (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  fn(troca, () => s, v => { s = v; });
  fs.writeFileSync(f, s);
}

arquivo('src/main.js', (troca, ler, por) => {
  if (ler().includes("from './ui/movimento.js'")) throw Error('Teclas já instaladas');
  // criado antes de tudo: a ajuda e a barra leem as teclas já na primeira tela. O jogo roda dentro de uma função; o que
  // depende dele (troca de modo no meio do jogo, nomes das habilidades) se registra no gancho quando ela começa.
  por("import { criarMovimento as rpCriarMovimento } from './ui/movimento.js';\n"
    + "const rpMovGancho = {f:null, nomes:null};\n"
    + "const rpMov = rpCriarMovimento({aoMudar:(m, motivo) => rpMovGancho.f?.(m, motivo), nomesHab:() => rpMovGancho.nomes?.()});\n" + ler());

  // ---- ajuda do painel Teclas a partir das teclas configuradas
  troca("}).map(([n, h]) => [n, `<div><b>Clique direito</b> anda e ataca · <b>A</b> ataca no cursor (kitar) · <b>S</b> para</div>`\n"
    + "  + `<div><b>Q</b> ${h[0]} · <b>W</b> ${h[1]} · <b>E</b> ${h[2]} · <b>R</b> ${h[3]}</div><div>Segure a tecla para ver a mira; solte para lançar</div>`\n"
    + "  + `<div><b>H</b> troca de herói · <b>T</b> automático · <b>5 6</b> poções · <b>F7</b> ajustar HUD</div>`]));",
    "}).map(([n, h]) => [n, () => rpMov.ajuda(h)]));");
  troca("  $('#help').innerHTML = AJUDA[n];\n",
    "  rpMov.montarPainel(); for (const [i, h] of HAB[n].entries()) h.tecla = rpMov.rotulo(i);\n  $('#help').innerHTML = AJUDA[n]();\n");
  troca("function hudHeroi() {\n",
    "// troca de modo ou de tecla no meio do jogo: rótulos das habilidades (barra, dicas, painéis) e a ajuda, sem refazer a barra\n"
    + "function rpMovAplicar(m, motivo) {\n"
    + "  for (const lista of Object.values(HAB)) lista.forEach((h, i) => { h.tecla = rpMov.rotulo(i); });\n"
    + "  for (const el of document.querySelectorAll('#habs .hab[data-i] .k')) el.textContent = rpMov.rotulo(+el.closest('.hab').dataset.i);\n"
    + "  if (heroi) $('#help').innerHTML = AJUDA[heroi.nome]();\n"
    + "  if (motivo === 'modo') mensagem(rpMov.wasd() ? 'Andar com W A S D · Espaço ataca · clique esquerdo num monstro ataca' : 'Andar com o mouse (clique direito)', 3);\n"
    + "}\n"
    + "rpMovGancho.f = rpMovAplicar; rpMovGancho.nomes = () => heroi ? HAB[heroi.nome].map(h => h.nome) : null;\n"
    + "function hudHeroi() {\n");

  // ---- teclado: cada tecla faz a ação que o jogador escolheu
  troca("addEventListener('keydown', e => {\n"
    + "  if (e.target.closest?.('input, textarea')) { if (e.code === 'Escape') e.target.blur(); return; }\n"
    + "  if (grupoAberto()) { if (e.code === 'Escape' || (e.code === 'KeyG' && !e.repeat)) fecharGrupo(); return; }\n"
    + "  if (e.target.closest?.('button, summary') && (e.code === 'Space' || e.code === 'Enter')) return;\n"
    + "  if (e.code === 'KeyI' || e.code === 'KeyB') { if (!e.repeat) invAberto() ? fecharInv() : abrirInv(); return; }\n"
    + "  if (invAberto()) { if (e.code === 'Escape') fecharInv(); return; }\n"
    + "  if (!e.repeat && e.code === 'KeyM') montar();\n"
    + "  if (!e.repeat && e.code === 'Digit5') usarPocao('pocao_vida');\n"
    + "  if (!e.repeat && e.code === 'Digit6') usarPocao('pocao_mana');\n"
    + "  teclas.add(e.code); esconderDica();\n"
    + "  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();\n"
    + "  if (e.repeat) return;\n"
    + "  if (e.code in TECLA_HAB) abrirMira(TECLA_HAB[e.code], e.code);\n"
    + "  else if (e.code === 'KeyA') { if (H.vivo) ordemAtacarMover(CURSOR.ok ? CURSOR.p : H.pos.clone().addScaledVector(frente(H.rot), 3)); }\n"
    + "  else if (e.code === 'KeyS') pararTudo();\n"
    + "  else if (e.code === 'Escape') fecharMira();\n"
    + "  if (e.code === 'KeyH') trocar(HEROIS[(HEROIS.indexOf(heroi.nome) + 1) % HEROIS.length]);\n"
    + "  if (e.code === 'Enter') reviver();\n"
    + "  if (e.code === 'KeyT') alternarAuto();\n"
    + "  if (e.code === 'KeyG') abrirGrupo();\n"
    + "});\n"
    + "addEventListener('keyup', e => { teclas.delete(e.code); if (MIRA.tecla === e.code) lancarMira(); });\n"
    + "addEventListener('blur', () => { teclas.clear(); CURSOR.dir = false; fecharMira(); });",
    "addEventListener('keydown', e => {\n"
    + "  if (e.target.closest?.('input, textarea')) { if (e.code === 'Escape') e.target.blur(); return; }\n"
    + "  const ac = rpMov.acoes(e.code); // as ações desta tecla (teclas configuráveis no painel Teclas)\n"
    + "  if (grupoAberto()) { if (e.code === 'Escape' || (ac.includes('grupo') && !e.repeat)) fecharGrupo(); return; }\n"
    + "  if (e.target.closest?.('button, summary') && (e.code === 'Space' || e.code === 'Enter')) return;\n"
    + "  if (ac.includes('mochila')) { if (!e.repeat) invAberto() ? fecharInv() : abrirInv(); return; }\n"
    + "  if (invAberto()) { if (e.code === 'Escape') fecharInv(); return; }\n"
    + "  if (!e.repeat && ac.includes('montar')) montar();\n"
    + "  if (!e.repeat && ac.includes('pocaoVida')) usarPocao('pocao_vida');\n"
    + "  if (!e.repeat && ac.includes('pocaoMana')) usarPocao('pocao_mana');\n"
    + "  teclas.add(e.code); esconderDica();\n"
    + "  if (e.code === 'Space' || e.code.startsWith('Arrow') || ac.length) e.preventDefault();\n"
    + "  if (e.repeat) return;\n"
    + "  const hab = ac.find(a => a.startsWith('hab'));\n"
    + "  if (hab) abrirMira(+hab.slice(3) - 1, e.code);\n"
    + "  else if (ac.includes('atacar')) { if (H.vivo) { TQ.ataque = true; botaoAtaque(); } } // segurar continua caçando\n"
    + "  else if (ac.includes('atacarCursor')) { if (H.vivo) ordemAtacarMover(CURSOR.ok ? CURSOR.p : H.pos.clone().addScaledVector(frente(H.rot), 3)); }\n"
    + "  else if (ac.includes('parar')) pararTudo();\n"
    + "  else if (e.code === 'Escape') fecharMira();\n"
    + "  if (ac.includes('trocarHeroi')) trocar(HEROIS[(HEROIS.indexOf(heroi.nome) + 1) % HEROIS.length]);\n"
    + "  if (ac.includes('reviver')) reviver();\n"
    + "  if (ac.includes('auto')) alternarAuto();\n"
    + "  if (ac.includes('grupo')) abrirGrupo();\n"
    + "});\n"
    + "addEventListener('keyup', e => { teclas.delete(e.code); if (MIRA.tecla === e.code) lancarMira(); if (rpMov.acoes(e.code).includes('atacar')) TQ.ataque = false; });\n"
    + "addEventListener('blur', () => { teclas.clear(); CURSOR.dir = false; fecharMira(); TQ.ataque = false; });");

  // ---- mouse: no WASD o clique esquerdo num monstro também ataca (o direito segue andando e atacando nos dois modos)
  troca("    if (MIRA.i >= 0) { lancarMira(); return; }\n    if (p) fixarAlvo(p);\n",
    "    if (MIRA.i >= 0) { lancarMira(); return; }\n    if (p) fixarAlvo(p);\n"
    + "    if (rpMov.wasd() && H.vivo) { const alvo = inimigoSob(e.clientX, e.clientY); if (podeAtacar(alvo)) ordemAtacar(alvo); }\n");

  // ---- movimento a cada quadro: as setas e as teclas de andar escolhidas
  troca("  let ix = teclas.has('ArrowRight') - teclas.has('ArrowLeft') + joy.x;\n  let iz = teclas.has('ArrowDown') - teclas.has('ArrowUp') + joy.y;\n",
    "  const rpDir = rpMov.direcao(teclas); // setas sempre; as teclas de andar do painel Teclas\n  let ix = rpDir[0] + joy.x;\n  let iz = rpDir[1] + joy.y;\n");
});

// escolha de personagem: as teclas das habilidades conforme o modo e a configuração
arquivo('src/lobby/lobby-selecao.js', (troca, ler, por) => {
  por("import { rotuloHab as rpRotuloHab } from '../ui/movimento-regras.js';\n" + ler());
  troca("<b>${'QWER'[i]}</b>", "<b>${rpRotuloHab(i)}</b>");
});
// bolsa da caçada Perigosa: a tecla de saquear também é configurável
arquivo('src/pvp/bolsas.js', troca => troca("else if (e.code === 'KeyF' && ativo) {",
  "else if ((window.rpTeclaAcao ? window.rpTeclaAcao(e.code, 'bolsa') : e.code === 'KeyF') && ativo) {"));
// ações pendentes da guilda e da loja: andar com as teclas escolhidas também cancela
arquivo('src/guilda/guilda.js', troca => troca("if (st.pendente && ['Escape', 'KeyS', 'KeyA', 'KeyT', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) st.pendente = null;",
  "if (st.pendente && (['Escape', 'KeyS', 'KeyA', 'KeyT', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || window.rpTeclaDeMovimento?.(e.code))) st.pendente = null;"));
arquivo('src/lojas.js', troca => troca("if(pending&&['Escape','KeyS','KeyA','KeyT','KeyW','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))cancel();",
  "if(pending&&(['Escape','KeyS','KeyA','KeyT','KeyW','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)||window.rpTeclaDeMovimento?.(e.code)))cancel();"));
