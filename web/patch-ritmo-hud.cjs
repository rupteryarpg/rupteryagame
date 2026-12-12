// Ritmo do combate e HUD ajustável (roda por último, sobre o jogo já montado pelos outros patches).
// - Ataque básico mais rápido para todos; atiradores (Cowboy e Arqueira) mais rápidos que o corpo a corpo
//   (Ninja, Monge e Guerreiro). Tetos de 2 ataques/s e de 4 m/s que valem para tudo (src/combate/ritmo.js).
// - Velocidade de ataque em mais itens, de todas as classes e raridades.
// - Bola de fogo (Q do Mago) com mais alcance.
// - Automático dos atiradores e magos: recua do monstro que encosta enquanto o próximo tiro não está pronto (kite).
// - Corpos sólidos sem prisão: escorrega na lateral do monstro e, cercado, se espreme para sair (src/combate/anti-trap.js).
// - Categoria Atirador na escolha de personagem (Cowboy e Arqueira).
// - HUD ajustável: mover, mudar o tamanho e travar os painéis (src/ui/hud-ajuste.js).
const fs = require('node:fs');
function editar(p, fn) { const t = fs.readFileSync(p, 'utf8'), n = fn(t); if (n === t) throw Error('Sem alteração em ' + p); fs.writeFileSync(p, n); }
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error(rotulo + ': âncora não única: ' + a.slice(0, 120));
  console.log('[ritmo] ' + rotulo + ' OK'); return s.replace(a, () => b);
}

// ---------------------------------------------------------------- atributos: cadência nova e tetos
editar('src/combate/atributos.js', s => {
  s = "import { RITMO_BASICO, LIMITES_RITMO, ataquesPorSegundo as rpAtaquesPorSegundo, limitarBonusAtaque as rpLimitarBonusAtaque } from './ritmo.js';\n" + s;
  s = trocar(s, '\n};\n\nexport const NIVEL_MESTRIA_MAGIAS',
    '\n};\nfor (const [classe, ritmo] of Object.entries(RITMO_BASICO)) if (BASE_HEROI[classe]) Object.assign(BASE_HEROI[classe], ritmo);\n\nexport const NIVEL_MESTRIA_MAGIAS', 'cadência por classe');
  s = trocar(s, '  const velAtq = Math.min(100, t.velAtq);\n  const ataquesPorSegundo = base.ataquesBase * (1 + velAtq / 100);',
    '  const velAtq = rpLimitarBonusAtaque(t.velAtq);\n  const ataquesPorSegundo = rpAtaquesPorSegundo(base.ataquesBase, velAtq);', 'teto de ataques');
  s = trocar(s, '    ataquesBase:base.ataquesBase, ataquesPorSegundo,',
    '    ataquesBase:base.ataquesBase, ataquesPorSegundo, ataquesMax:LIMITES_RITMO.ataquesPorSegundoMax, velAtqMax:LIMITES_RITMO.velAtqBonusMax,', 'tetos nos atributos');
  return s;
});
editar('src/combate/balanceamento.js', s => s.replace(/export const AJUSTES_BASICOS=Object\.freeze\(\{[^}]*\}\);/,
  "export const AJUSTES_BASICOS=Object.freeze({Mago:.45,Cowboy:.41,Monge:.71,Guerreiro:.73,Arqueira:.43,Druida:.44,Ninja:.61});"));

// ---------------------------------------------------------------- movimento: teto de 4 m/s para herói e monstro
editar('src/combate/movimento.js', s => {
  s = "import { limitarMovimento as rpLimitarMovimento } from './ritmo.js';\n" + s;
  s = trocar(s, '  return PERSEGUICAO[tipo] ?? 2.35;', '  return rpLimitarMovimento(PERSEGUICAO[tipo] ?? 2.35);', 'teto da perseguição');
  s = trocar(s, '  return combate ? Math.min(MOVIMENTO.combateMax, velocidade * MOVIMENTO.combateMultiplicador) : velocidade;',
    '  return rpLimitarMovimento(combate ? Math.min(MOVIMENTO.combateMax, velocidade * MOVIMENTO.combateMultiplicador) : velocidade);', 'teto do herói');
  return s;
});

// ---------------------------------------------------------------- categoria Atirador
editar('src/lobby/personagens.js', s => {
  s = trocar(s, "  {nome:'Lutador', desc:'Combate versátil, artes marciais e ataques a distância.'},",
    "  {nome:'Lutador', desc:'Artes marciais e combate corpo a corpo.'},\n  {nome:'Atirador', desc:'Arco e revólver: atacam de longe e mais vezes por segundo.'},", 'função Atirador');
  s = trocar(s, "{nome:'Arqueira', funcao:'Lutador',", "{nome:'Arqueira', funcao:'Atirador',", 'Arqueira atiradora');
  s = trocar(s, "{nome:'Cowboy', funcao:'Lutador',", "{nome:'Cowboy', funcao:'Atirador',", 'Cowboy atirador');
  return s;
});

// contador de estilos na criação de personagem (agora são 6: Suporte, Lutador, Atirador, Assassino, Mago e Guerreiro)
for (const p of ['src/lobby/lobby.js', 'src/lobby/lobby-brisa.js']) {
  if (!fs.existsSync(p)) continue;
  const t = fs.readFileSync(p, 'utf8'); if (t.includes('<span>5 ESTILOS</span>')) fs.writeFileSync(p, t.split('<span>5 ESTILOS</span>').join('<span>6 ESTILOS</span>'));
}

// ---------------------------------------------------------------- jogo
editar('src/main.js', s => {
  s = "import { LIMITES_RITMO as rpLIMITES_RITMO } from './combate/ritmo.js';\nimport { deslizarEntreCorpos as rpDeslizarEntreCorpos, criarAntiTrap as rpCriarAntiTrap } from './combate/anti-trap.js';\n"
    + "import { criarHudAjuste as rpCriarHudAjuste } from './ui/hud-ajuste.js';\n" + s;

  // Q do Mago: 5,5 m → 8,5 m
  s = trocar(s, "  Mago:{basico:BASE_HEROI.Mago.alcanceBasico, habilidades:[5.5, 3, 0, 9]},", "  Mago:{basico:BASE_HEROI.Mago.alcanceBasico, habilidades:[8.5, 3, 0, 9]},", 'alcance do Q do Mago');
  s = trocar(s, "  Mago:['projétil até 5,5 m',", "  Mago:['projétil até 8,5 m',", 'descrição do alcance do Q');

  // velocidade de ataque em mais itens (o teto continua +100% no total)
  const VEL_ATQ = {
    cajado_brasa:5, cajado_ossuario:8, vigilia_arma:5,
    revolver:6, peacemaker:10, laco:4, bandoleira:8,
    faixas:6, manoplas_jade:8, sapatos_pano:3,
    espada_longa:4, lamina_juramento:6, montante_carrasco:5, bastiao_arma:4,
    arco_longo:6, arco_bosque:10, aljava_simples:4, aljava_penas:8, botas_andarilho:4,
    cajado_galho:5, cajado_cristal:6,
    adagas_gemeas:6, presas_vibora:10, adagas_lua_rubra:8, lua_arma:6, shuriken:5, tabi:4,
    anel_rubi:4, capa_andarilho:3,
  };
  for (const [id, v] of Object.entries(VEL_ATQ)) {
    const re = new RegExp(`(\\n  ${id}:\\{[^\\n]*?st:\\{)([^}]*)\\}`);
    const m = s.match(re); if (!m) throw Error('item sem st: ' + id);
    if (/velAtq/.test(m[2])) throw Error('item já tem velAtq: ' + id);
    s = s.replace(re, (_, a, b) => `${a}${b}, velAtq:${v}}`);
  }
  console.log('[ritmo] velocidade de ataque em ' + Object.keys(VEL_ATQ).length + ' itens OK');

  // automático do Mago: com o alcance novo, abre com a bola de fogo de longe (até 8,5 m), antes do monstro chegar
  s = trocar(s, "    if (d < ALCANCE.Mago.basico) ataqueAutoPadrao(alvo);\n  } else if (n === 'Cowboy') {",
    "    if (d < ALCANCE.Mago.basico) ataqueAutoPadrao(alvo);\n    else if (d < ALCANCE.Mago.habilidades[0] && cfg[0].on && AA.fase !== 'preparo' && prontaAuto(0)) { mirar(p); usar(0); }\n  } else if (n === 'Cowboy') {", 'bola de fogo de longe no automático');

  // perfil: mostra os tetos
  s = trocar(s, "<div>Cadência atual <b>${fmtNumero(e.ataquesPorSegundo, 2)} ataques/s</b></div>",
    "<div>Cadência atual <b>${fmtNumero(e.ataquesPorSegundo, 2)} ataques/s</b></div><div>Teto do jogo <b>${fmtNumero(rpLIMITES_RITMO.ataquesPorSegundoMax, 2)} ataques/s · +${rpLIMITES_RITMO.velAtqBonusMax}% de itens · ${fmtNumero(rpLIMITES_RITMO.movimentoMax, 1)} m/s</b></div>", 'tetos no perfil');

  // automático: atirador e mago recuam (kite) do monstro que encosta enquanto o próximo tiro não está pronto
  s = trocar(s, `    else {
      const alcance = ALCANCE[heroi.nome].basico;
      const distanciaConforto = heroi.nome === 'Guerreiro' || heroi.nome === 'Monge' || heroi.nome === 'Ninja' ? perf.longe : alcance - .35;
      if (d > distanciaConforto) { desejo = rumoAuto(alvo.g.position); peso = .35; }
    }`, `    else {
      const alcance = ALCANCE[heroi.nome].basico, rpCorpo = heroi.nome === 'Guerreiro' || heroi.nome === 'Monge' || heroi.nome === 'Ninja';
      const distanciaConforto = rpCorpo ? perf.longe : alcance - .35;
      const rpKite = rpCorpo ? null : rpKiteAuto(vivos, alcance);
      if (rpKite) { desejo = rpKite; peso = 1.15; }
      else if (d > distanciaConforto) { desejo = rumoAuto(alvo.g.position); peso = .35; }
    }`, 'kite do automático');
  s = trocar(s, '// devolve a direção de andar desta rodada ({x, z}) ou null para ficar parado (atacando)\nfunction pensarAuto() {',
    `// Kite: com o tiro ainda recarregando, se afasta dos monstros que chegaram perto (os mais perto pesam mais).
// Com o tiro pronto não recua: fica e atira. Assim o atirador bate e anda, em vez de ficar parado apanhando.
function rpKiteAuto(vivos, alcance) {
  if (AA.fase === 'preparo' || ocupadoBasico() || T >= AA.prox - .08) return null;
  const raio = Math.min(3.4, alcance * .55);
  let sx = 0, sz = 0, n = 0;
  for (const e of vivos) {
    if (e.boneco || e.morto) continue;
    const dx = H.pos.x - e.g.position.x, dz = H.pos.z - e.g.position.z, dd = Math.hypot(dx, dz);
    if (dd >= raio || dd < 1e-3) continue;
    const w = (raio - dd) / raio; sx += dx / dd * w; sz += dz / dd * w; n++;
  }
  if (!n) return null;
  const L = Math.hypot(sx, sz) || 1; return AUTO.quer.set(sx / L, 0, sz / L);
}
// devolve a direção de andar desta rodada ({x, z}) ou null para ficar parado (atacando)
function pensarAuto() {`, 'função de kite');

  // corpos sólidos sem prisão: escorrega na lateral e, cercado, se espreme para sair
  s = trocar(s, `  if (houveCaminhada && bloquearPassagemPorCorpos(ANTES_PASSO_SOLIDO, H.pos, esqs, .38)) {
    if (Math.hypot(H.pos.x - ANTES_PASSO_SOLIDO.x, H.pos.z - ANTES_PASSO_SOLIDO.z) < .012 && AA.fase !== 'preparo') heroi.anim.setLoco('Idle');
  }`, `  if (houveCaminhada) {
    const rpQuer = Math.hypot(H.pos.x - ANTES_PASSO_SOLIDO.x, H.pos.z - ANTES_PASSO_SOLIDO.z);
    if (!rpAntiTrap.livre(T) && rpDeslizarEntreCorpos(ANTES_PASSO_SOLIDO, H.pos, esqs, .38)) {
      resolver(H.pos, .36);
      if (Math.hypot(H.pos.x - ANTES_PASSO_SOLIDO.x, H.pos.z - ANTES_PASSO_SOLIDO.z) < .012 && AA.fase !== 'preparo') heroi.anim.setLoco('Idle');
    }
    rpAntiTrap.passo(T, dt, rpQuer, Math.hypot(H.pos.x - ANTES_PASSO_SOLIDO.x, H.pos.z - ANTES_PASSO_SOLIDO.z), rpCercado);
  }`, 'anti-trap na caminhada');
  s = trocar(s, 'const ANTES_PASSO_SOLIDO = new THREE.Vector3();', `const ANTES_PASSO_SOLIDO = new THREE.Vector3();
const rpAntiTrap = rpCriarAntiTrap(), rpSonda = new THREE.Vector3();
// cercado: nenhuma das 8 direções deixa dar um passo de 40 cm (cenário e corpos contam)
function rpCercado() {
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2; rpSonda.set(H.pos.x + Math.sin(a) * .4, 0, H.pos.z + Math.cos(a) * .4);
    resolver(rpSonda, .36);
    if (Math.hypot(rpSonda.x - H.pos.x, rpSonda.z - H.pos.z) < .2) continue;
    bloquearPassagemPorCorpos(H.pos, rpSonda, esqs, .38);
    if (Math.hypot(rpSonda.x - H.pos.x, rpSonda.z - H.pos.z) >= .2) return false;
  }
  return true;
}`, 'relógio do cerco');

  // ajuda das teclas
  s = trocar(s, '<div><b>H</b> troca de herói · <b>T</b> automático · <b>5 6</b> poções</div>',
    '<div><b>H</b> troca de herói · <b>T</b> automático · <b>5 6</b> poções · <b>F7</b> ajustar HUD</div>', 'F7 na ajuda');

  // HUD ajustável: liga no fim do módulo, depois que o cartão já tem todos os botões
  s += '\nconst rpHudAjuste = rpCriarHudAjuste();\nrpHudAjuste.iniciar();\nwindow.rpHudAjuste = rpHudAjuste;\n';
  return s;
});
console.log('RITMO E HUD: cadência nova, tetos de ataque e movimento, itens com velocidade de ataque, Q do Mago 8,5 m, kite no automático, anti-trap, Atirador, HUD ajustável.');
