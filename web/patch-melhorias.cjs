// Melhorias das habilidades (src/combate/melhorias.js): as quatro habilidades abrem nos níveis 2, 4, 7 e 10; do nível 12
// ao 45, a cada 3 níveis, o herói ganha 1 ponto para comprar as 3 melhorias de cada habilidade (em ordem). Este patch:
//   - troca os níveis de desbloqueio e guarda as melhorias no save (e no servidor, quando ele já conhece o campo);
//   - enfraquece a versão sem melhoria de cada habilidade e liga as 84 melhorias no código de combate;
//   - põe a lista de melhorias, o botão "+" e o "Redistribuir" na aba Habilidades da mochila.
const fs = require('node:fs');
function editar(p, fn) { const t = fs.readFileSync(p, 'utf8'), n = fn(t); if (n === t) throw Error('Sem alteração em ' + p); fs.writeFileSync(p, n); }
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error(rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 120));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, rotulo) => trocar(s, a, a + b, rotulo);
const antes = (s, a, b, rotulo) => trocar(s, a, b + a, rotulo);

editar('src/main.js', s => {
  // ------------------------------------------------------------------ base: regras, save, ajudantes
  s = depois(s, "import { LIMITES_RITMO as rpLIMITES_RITMO } from './combate/ritmo.js';", "\nimport * as rpMelRegras from './combate/melhorias.js';\nimport './ui/melhorias.css';", 'import');
  s = trocar(s, 'const DESBLOQUEIO = [5, 15, 25, 35];', 'const DESBLOQUEIO = [...rpMelRegras.NIVEL_HABILIDADE];', 'níveis de desbloqueio');
  s = depois(s, 'const liberada = (i, n = heroi.nome) => SAVE.nivel[n].lv >= DESBLOQUEIO[i];', `
// ---- melhorias das habilidades: mel(i) é o nível (0 a 3) da habilidade i do herói aberto
const mel = (i, n = heroi?.nome) => (n && SAVE.melhorias?.[n]?.[i]) || 0;
const melCaiu = e => !e || e.morto || e.quase || e.vida <= 0;
const melCritico = () => ({atributos:{...EST, critico:100}, origem:'habilidade'});
const melPrender = (e, seg) => e.chefe ? e.lentificar(seg + 1) : e.atordoar(seg); // chefe não congela: só fica lento
const melOuroMult = () => mel(3, 'Monge') >= 2 ? 2 : 1.6;
function melPuxar(e, forca) { const v = new THREE.Vector3(e.g.position.x - H.pos.x, 0, e.g.position.z - H.pos.z); if (v.lengthSq() < 1.4) return; e.empurrar(e.g.position.clone().add(v.normalize()), forca); }
// chão que fere por um tempo (fogo do mago, espinhos e raízes da druida) e a armadilha da arqueira
const rpZonasMel = [];
function melZona(p, raio, dur, dano, op = {}) {
  rpZonasMel.push({p:new THREE.Vector3(p.x, 0, p.z), raio, fim:T + dur, prox:T + (op.atraso ?? .5), passo:op.passo || .5, dano, tipo:op.tipo || 'Fire', cor:op.cor || '#ffb36a', lento:op.lento || 0, cura:op.cura || 0, armadilha:op.armadilha || 0, pal:op.pal || 'fogo'});
  if (!semTela) FX.circulo(p, raio, op.pal || 'fogo', dur, .3, .8);
}
function melEscudo(frac, seg) { H.melEscudo = {v:Math.round(H.vidaMax * frac), fim:T + seg}; if (!semTela) { pop('escudo +' + H.melEscudo.v, H.pos, '#ffe9a0', true); FX.circulo(H.pos, 1.1, 'ouro', seg, 1.2, .8); } }
function melAtualizar() {
  for (let i = rpZonasMel.length - 1; i >= 0; i--) {
    const z = rpZonasMel[i];
    if (T >= z.fim) { rpZonasMel.splice(i, 1); continue; }
    if (z.armadilha) { const e = esqs.find(q => !q.morto && q.estado !== 'subindo' && d2(q.g.position, z.p) < z.raio + q.T.raio);
      if (e) { e.atordoar(z.armadilha); rpZonasMel.splice(i, 1); if (!semTela) { raizesVisual(z.p, z.raio, 6, z.armadilha, .7); mensagem('Armadilha!', 1); } }
      continue; }
    if (T < z.prox) continue; z.prox = T + z.passo;
    let n = 0;
    for (const e of esqs) { if (e.morto || e.estado === 'subindo' || d2(e.g.position, z.p) > z.raio + e.T.raio) continue; n++; if (z.dano) rpAcerto(z.tipo, e, z.dano, false, false, z.cor, true); if (z.lento) e.lentificar(z.lento); }
    if (z.cura && n && H.vivo) curar(H.vidaMax * z.cura * n, 0, false);
    if (!semTela && z.pal === 'fogo') for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * z.raio; FX.subir(new THREE.Vector3(z.p.x + Math.cos(a) * r, 0, z.p.z + Math.sin(a) * r), 'brasa', 3, .4, 'dot', 1.2, .1); }
  }
  // Orbes de fogo, melhoria 3: os orbes queimam quem chega perto do mago
  if (heroi?.nome === 'Mago' && H.vivo && Mg.buff > T && mel(2) >= 3 && T >= (Mg.proxQueima || 0)) { Mg.proxQueima = T + .5; emVolta(H.pos, 1.6, e => rpAcerto('Fire', e, 10, false, false, '#ffb36a', true)); }
  if (H.melEscudo && (T > H.melEscudo.fim || !H.vivo)) H.melEscudo = null;
}
function melGuardar() { SAVE.melhorias = rpMelRegras.completarMelhorias(SAVE.melhorias, HEROIS); SAVE.respecs ||= {}; if (typeof DESC !== 'undefined') for (const n of HEROIS) for (let i = 0; i < 4; i++) DESC[n][i] = rpMelRegras.descricao(n, i, SAVE.melhorias[n][i]); }
function melComprar(i) {
  const n = heroi.nome, erro = rpMelRegras.motivoMelhorar(SAVE.melhorias, n, i, SAVE.nivel[n].lv);
  if (erro) { mensagem(erro, 1.8); return false; }
  SAVE.melhorias[n][i]++; if (SRV && rpSrvMel) rpOtim({t:'melhorar', i});
  melGuardar(); salvar(true); hudTrava(); hudBalas(); marcarInv();
  if (!semTela) { faiscasOuro(H.pos, 24, .7); FX.onda(H.pos, 2, 'ouro', .45); }
  mensagem(HAB[n][i].nome + ': melhoria ' + SAVE.melhorias[n][i] + ' de ' + rpMelRegras.MAX_MELHORIA, 1.8); return true;
}
function melRespec() {
  const n = heroi.nome, feitos = SAVE.respecs[n] || 0, custo = rpMelRegras.custoRespec(feitos);
  if (!rpMelRegras.gastos(SAVE.melhorias, n)) { mensagem('Nenhum ponto gasto para redistribuir', 1.6); return false; }
  if (MAPA_ID !== 'cidade') { mensagem('Os pontos são redistribuídos na cidade, no Salão da Guilda', 2.2); return false; }
  if (custo > 0 && SRV && !rpSrvMel) { mensagem('A redistribuição paga abre quando o servidor do jogo for atualizado', 2.6); return false; }
  if (custo > SAVE.ouro && !rpGoldInfinito) { mensagem('Faltam ' + (custo - SAVE.ouro) + ' de ouro para redistribuir', 1.8); return false; }
  SAVE.ouro = Math.max(0, SAVE.ouro - custo); SAVE.melhorias[n] = [0, 0, 0, 0]; SAVE.respecs[n] = feitos + 1; if (SRV && rpSrvMel) rpOtim({t:'respec'});
  $('#ouroN').textContent = rpGoldInfinito ? '∞' : SAVE.ouro; melGuardar(); salvar(true); hudTrava(); hudBalas(); marcarInv();
  mensagem('Pontos devolvidos: escolha as melhorias de novo', 2.2); return true;
}
function melCabecalho(n) {
  const lv = SAVE.nivel[n].lv, liv = rpMelRegras.livres(SAVE.melhorias, n, lv), gan = rpMelRegras.pontosGanhos(lv), prox = rpMelRegras.proximoPonto(lv), custo = rpMelRegras.custoRespec(SAVE.respecs?.[n] || 0);
  return '<div class="mel-topo' + (liv ? ' tem' : '') + '"><span><b>' + liv + '</b> ' + (liv === 1 ? 'ponto' : 'pontos') + ' de melhoria para gastar <small>' + (gan - liv) + ' de ' + gan + ' gastos' + (prox ? ' · próximo ponto no nível ' + prox : '') + '</small></span>'
    + '<button data-acao="respec"' + (rpMelRegras.gastos(SAVE.melhorias, n) ? '' : ' disabled') + ' title="Devolve os pontos deste herói. Só na cidade, no Salão da Guilda.">Redistribuir ' + (custo ? '(' + custo + ' de ouro)' : '(grátis)') + '</button></div>';
}
function melLinhas(n, i) {
  const nv = mel(i, n), motivo = rpMelRegras.motivoMelhorar(SAVE.melhorias, n, i, SAVE.nivel[n].lv), t = rpMelRegras.MELHORIAS[n][i];
  return '<ol class="mel-lista">' + [1, 2, 3].map(k => '<li class="' + (k <= nv ? 'tem' : k === nv + 1 ? 'prox' : '') + '"><i>' + (k <= nv ? '✓' : k) + '</i><span>' + t[k] + '</span>'
    + (k === nv + 1 ? '<button data-acao="melhorar" data-i="' + i + '"' + (motivo ? ' disabled title="' + motivo + '"' : ' title="Gastar 1 ponto"') + ' aria-label="Melhorar ' + HAB[n][i].nome + '">+</button>' : '') + '</li>').join('') + '</ol>';
}
// aviso na tela quando há ponto para gastar: abre a mochila na aba Habilidades
function melHud() {
  if (typeof document === 'undefined' || !heroi) return;
  let b = document.getElementById('melAviso');
  if (!b) { b = document.createElement('button'); b.id = 'melAviso'; b.type = 'button'; b.addEventListener('click', () => abrirInv('habilidades')); (document.getElementById('habs')?.parentElement || document.body).appendChild(b); }
  const liv = rpMelRegras.livres(SAVE.melhorias, heroi.nome, SAVE.nivel[heroi.nome].lv);
  b.hidden = !liv; b.textContent = '▲ ' + liv; b.title = liv + (liv === 1 ? ' ponto' : ' pontos') + ' de melhoria para gastar';
}`, 'ajudantes');
  s = trocar(s, "'guilda', 'andares', 'pvp'];", "'guilda', 'andares', 'pvp', 'melhorias', 'respecs'];\nlet rpSrvMel = false; // o servidor já guarda as melhorias? (Edge Function nova)", 'campos do servidor');
  s = depois(s, 'for (const k of RP_CAMPOS) if (e[k] !== undefined) SAVE[k] = structuredClone(e[k]);', '\n  rpSrvMel = e.melhorias !== undefined; melGuardar();', 'estado do servidor');
  { const a = 'SAVE.durabilidade ||= {};'; if (s.split(a).length !== 3) throw Error('save: esperava 2 pontos de carga'); s = s.split(a).join(a + ' melGuardar();'); total++; }
  s = trocar(s, 'atualizarDinamites(); atualizarChuva();', 'atualizarDinamites(); melAtualizar(); atualizarChuva();', 'laço');
  s = antes(s, 'MAPA = dados.default; MAPA_ID = id;', 'rpZonasMel.length = 0; ', 'troca de mapa');
  // escudo, postura e corpo dourado no dano recebido
  s = trocar(s, 'if (ouro) n = Math.max(1, Math.round(n * .3));', 'if (ouro) n = Math.max(1, Math.round(n * (mel(3) >= 2 ? .3 : .5)));', 'dourado: dano recebido');
  s = trocar(s, 'if (postura) n = Math.max(1, Math.round(n * POSTURA_DEF));',
    "if (postura) { n = Math.max(1, Math.round(n * (mel(1) >= 2 ? POSTURA_DEF : .75))); if (mel(1) >= 3 && de?.dano && !de.morto) de.dano(Math.max(1, Math.round(n * .2)), false, false, '#ffb08a', true, true, true); }\n"
    + "  if (H.melEscudo?.v > 0) { const a = Math.min(H.melEscudo.v, n); H.melEscudo.v -= a; n -= a; if (n <= 0) { pop('escudo', H.pos, '#ffe9a0'); return; } }", 'postura e escudo');
  s = depois(s, "if (!bruto) { n = calcularDano(n, atributos, ataque?.origem || 'habilidade'); ALVO.ultimo = this; ALVO.ultimoT = T; }", ' if (!bruto && this.rpVuln > T) n = Math.round(n * 1.25);', 'alvo marcado');
  s = depois(s, "rpMed('abates',1);", " if (heroi?.nome === 'Monge' && Mo.douradoOn && mel(3) >= 3 && (Mo.extra || 0) < 5) { Mo.extra = (Mo.extra || 0) + 1; Mo.dourado += 1; Mo.douradoDur += 1; }", 'abate no dourado');
  s = trocar(s, 'buff:monge && Mo.dourado > T ? 1.45 : 1})', 'buff:monge && Mo.dourado > T ? (mel(3) >= 2 ? 1.45 : 1.3) : nin && Nj.veneno > T && mel(2) >= 3 ? 1.2 : 1})', 'velocidade');
  s = trocar(s, 'const intervaloBasico = (n = heroi.nome) => (n === heroi?.nome ? EST : statsDe(n, false)).intervaloBasico;',
    "const intervaloBasico = (n = heroi.nome) => { const v = (n === heroi?.nome ? EST : statsDe(n, false)).intervaloBasico; return n === 'Ninja' && n === heroi?.nome && Nj.veneno > T && mel(2) >= 3 ? Math.max(1 / rpLIMITES_RITMO.ataquesPorSegundoMax, v / 1.2) : v; };", 'intervalo do ninja');

  // ------------------------------------------------------------------ Mago
  s = trocar(s, "const mult = Mg.buff > T ? 2 : 1, raio = meteoro ? 2.4 : 2.2, base = meteoro ? 70 : 42;\n  for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const d = Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z);\n    if (d < raio) { rpAcerto('Fire',e,Math.round((base - base * .45 * d / raio) * mult), false, mult > 1); if (meteoro) e.empurrar(p, 3); } }",
    `const mult = Mg.buff > T ? (mel(2) >= 2 ? 2 : 1.5) : 1, mq = mel(0), giga = meteoro === 'giga';
  const raio = giga ? 3.4 : meteoro ? 2.4 : 2.2, base = giga ? 210 : meteoro ? 70 : Math.round(42 * (mq >= 1 ? 1.25 : 1));
  if (!meteoro && mq < 2) { // sem a melhoria 2 a bola acerta um alvo só: o monstro mais perto do ponto de impacto
    let alvo = null, perto = 1.15; for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const d = Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z) - e.T.raio; if (d < perto) { perto = d; alvo = e; } }
    if (alvo) rpAcerto('Fire', alvo, Math.round(base * mult), false, mult > 1);
  } else for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const d = Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z);
    if (d < raio) { rpAcerto('Fire',e,Math.round((base - base * .45 * d / raio) * mult), false, mult > 1); if (meteoro) e.empurrar(p, 3); if (giga && d < 1.7) e.atordoar(1); } }
  if (!meteoro && mq >= 3) melZona(p, 1.9, 3, 8);`, 'Mago Q');
  s = trocar(s, "for (const e of esqs) if (!e.morto && e.estado !== 'subindo' && e.g.position.distanceTo(c) < 2.9) { rpAcerto('Ice',e,30); e.lentificar(2.5); }",
    "const mw = mel(1), rg = mw >= 2 ? 3.9 : 2.9; if (mw >= 2) { g.scale.setScalar(4 / 3); FX.onda(c, 4.3, 'gelo', .55, .3); }\n    for (const e of esqs) if (!e.morto && e.estado !== 'subindo' && e.g.position.distanceTo(c) < rg) { rpAcerto('Ice',e,mw >= 2 ? 36 : 30); if (mw >= 1) e.lentificar(2.5); if (mw >= 3) melPrender(e, 1.2); }", 'Mago W');
  s = trocar(s, 'Mg.buff = T + BUFF_DUR; Mg.buffT0 = T; Mg.buffOn = true;', 'Mg.buffDur = mel(2) >= 1 ? BUFF_DUR : BUFF_DUR / 2; Mg.buff = T + Mg.buffDur; Mg.buffT0 = T; Mg.buffOn = true;', 'Mago E duração');
  s = trocar(s, "mensagem('Fogo dobrado por 60 s!', 1.8);", "mensagem((mel(2) >= 2 ? 'Fogo dobrado por ' : 'Fogo +50% por ') + Math.round(Mg.buffDur) + ' s!', 1.8);", 'Mago E aviso');
  s = trocar(s, "{fim:Mg.buff, dur:BUFF_DUR, txt:'Fogo ×2', cls:''}", "{fim:Mg.buff, dur:Mg.buffDur || BUFF_DUR, txt:mel(2) >= 2 ? 'Fogo ×2' : 'Fogo +50%', cls:''}", 'Mago E barra');
  s = trocar(s, 'Mg.ult = {alvo, t0:T, canal:T + ev.channel_s[0], golpe:T + ev.impact_s, fim:T + ev.impact_s + 3.2};',
    'const mr = mel(3), raioR = mr >= 2 ? 7.15 : 5.5;\n  Mg.ult = {alvo, t0:T, canal:T + ev.channel_s[0], golpe:T + ev.impact_s, fim:T + ev.impact_s + 3.2 + (mr >= 3 ? .8 : 0), raio:raioR};', 'Mago R início');
  s = trocar(s, "FX.circulo(alvo, 5.6, 'fogo', ev.impact_s + 3.6, .3, 1.1);", "FX.circulo(alvo, raioR + .1, 'fogo', ev.impact_s + 3.6, .3, 1.1);", 'Mago R círculo');
  s = trocar(s, 'for (let k = 0; k < 18; k++) {', `const nm = mr >= 1 ? 18 : 12;
    if (mr >= 2) agendar(3.05, () => { if (H.vivo && heroi.nome === 'Mago') melZona(alvo, raioR, 3, 9); });
    if (mr >= 3) agendar(3.2, () => { if (!H.vivo || heroi.nome !== 'Mago') return; const pt = new THREE.Vector3(alvo.x, .4, alvo.z); bolas.push({a:pt.clone().add(new THREE.Vector3(-3.5, 13, -5)), b:pt, t0:T, t1:T + .6, forte:true, rocha:true, meteoro:'giga'}); alvoMeteoro(pt, .6); });
    for (let k = 0; k < nm; k++) {`, 'Mago R meteoros');
  s = trocar(s, 'const t0 = T + .15 + k * .15 + rr(0, .06);', 'const t0 = T + .15 + k * (2.7 / nm) + rr(0, .06);', 'Mago R ritmo');
  s = trocar(s, 'chuvas.push({t0, ponto:null, alvo});', 'chuvas.push({t0, ponto:null, alvo, raio:raioR});', 'Mago R raio');
  s = trocar(s, 'e.g.position.distanceTo(c.alvo) < 5.5);', 'e.g.position.distanceTo(c.alvo) < (c.raio || 5.5));', 'Mago R alvos');
  s = trocar(s, 'r = Math.sqrt(Math.random()) * 5.2; c.ponto', 'r = Math.sqrt(Math.random()) * ((c.raio || 5.5) - .3); c.ponto', 'Mago R espalha');
  s = trocar(s, 'runas.g.scale.setScalar(.9 + .1 * Math.sin(T * 6));', 'runas.g.scale.setScalar((.9 + .1 * Math.sin(T * 6)) * (u.raio || 5.5) / 5.5);', 'Mago R runas');

  // ------------------------------------------------------------------ Cowboy
  s = trocar(s, 'const cabeca = C.balas === 1, vel = VEL_HABILIDADE_Q.Cowboy;', 'const mq = mel(0), cabeca = !!C.proxCabeca || (mq >= 1 && C.balas === 1) || (mq >= 3 && C.balas === 4), vel = VEL_HABILIDADE_Q.Cowboy; C.proxCabeca = false;', 'Cowboy Q cabeça');
  s = depois(s, "if (cabeca) { mensagem('Na cabeça!', 1.0); FX.estrelas(fim, 'ouro', 3, .4, .6, .45); } }",
    "\n  if (alvo && mq >= 2) { const o2 = alvoNaLinha(o, dir, lim, alvo); if (o2.alvo) { const f2 = o.clone().addScaledVector(dir, o2.perto); f2.y = o.y * .85; tracer(fim, f2); o2.alvo.dano(Math.round((cabeca ? 90 : 26) * .5), false); FX.impacto(f2, 'tiro', .7, dir); } }", 'Cowboy Q atravessa');
  s = trocar(s, 'function alvoNaLinha(o, dir, alcance = ALCANCE.Cowboy.habilidades[0]) {', 'function alvoNaLinha(o, dir, alcance = ALCANCE.Cowboy.habilidades[0], fora = null) {', 'linha: assinatura');
  s = antes(s, 'const v = e.g.position.clone().sub(H.pos), proj = v.dot(dir);', 'if (e === fora) continue; ', 'linha: pula o primeiro');
  s = trocar(s, "${i === 0 && C.balas >= 1 ? ' cabeca' : ''}", "${C.balas >= 1 && ((i === 0 && mel(0, 'Cowboy') >= 1) || (i === 3 && C.balas >= 4 && mel(0, 'Cowboy') >= 3)) ? ' cabeca' : ''}", 'Cowboy balas');
  s = trocar(s, 'dist:alcanceLivre(H.pos, dir, ALCANCE.Cowboy.habilidades[1])}; H.iframes = dur; C.recarga = 0;',
    'dist:alcanceLivre(H.pos, dir, mel(1) >= 1 ? 5.5 : ALCANCE.Cowboy.habilidades[1])}; H.iframes = dur; C.recarga = 0;\n  if (mel(1) >= 3) { C.balas = 6; C.proxCabeca = true; hudBalas(); }', 'Cowboy W');
  s = trocar(s, "if (e.t >= e.dur) { C.esq = null; FX.poeira(H.pos, 5, .4, 'poeira', .8); }", "if (e.t >= e.dur) { C.esq = null; FX.poeira(H.pos, 5, .4, 'poeira', .8); melPousoCowboy(); }", 'Cowboy W pouso');
  s = antes(s, '// 3: dinamite — pega no cinto, arremessa em arco, quica e explode', `// Mortal, melhoria 2: ao pousar, um tiro em até 2 monstros a 4 m
function melPousoCowboy() {
  if (mel(1) < 2 || !H.vivo) return;
  const alvos = esqs.filter(e => !e.morto && e.estado !== 'subindo' && d2(e.g.position, H.pos) < 4 && linhaLivre(H.pos, e.g.position)).sort((a, b) => d2(a.g.position, H.pos) - d2(b.g.position, H.pos)).slice(0, 2);
  alvos.forEach((e, k) => agendar(.05 + k * .12, () => { if (e.morto || !H.vivo || heroi.nome !== 'Cowboy') return; H.rot = H.alvoRot = angulo(e.g.position); const o = muzzle(), fim = e.g.position.clone().setY(1.2); tracer(o, fim); flash(o); e.dano(26, false); FX.impacto(fim, 'tiro', .8); }));
}
`, 'Cowboy W tiros');
  s = trocar(s, 'bum:T + 1.15, faisca:g.children[g.children.length - 1]});', 'bum:T + 1.15, faisca:g.children[g.children.length - 1], m:mel(2)});', 'Cowboy E nível');
  s = trocar(s, "if (dd < 3.2) { rpAcerto('Fire',e,Math.round(100 - 40 * dd / 3.2), false, false, '#ffb36a'); e.empurrar(p, 4.5 * (1 - dd / 3.2)); } }",
    `if (dd < 3.2) { rpAcerto('Fire',e,Math.round((100 - 40 * dd / 3.2) * (d.m >= 1 ? 1.25 : 1)), false, false, '#ffb36a'); if (d.m >= 2) { e.empurrar(p, 4.5 * (1 - dd / 3.2)); e.atordoar(1); } } }
      if (d.m >= 3) for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + .5, q = new THREE.Vector3(p.x + Math.cos(a) * 2.3, .4, p.z + Math.sin(a) * 2.3);
        agendar(.3 + k * .1, () => { FX.explosao(q, {r:.7, terra:true, n:6, faiscas:6}); queimado(q, .8); tremor = Math.max(tremor, .25);
          for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const dq = Math.hypot(e.g.position.x - q.x, e.g.position.z - q.z); if (dq < 2) rpAcerto('Fire', e, Math.round(40 - 14 * dq / 2), false, false, '#ffb36a'); } }); }`, 'Cowboy E');
  s = trocar(s, 'a.g.position.distanceTo(H.pos) - b.g.position.distanceTo(H.pos)).slice(0, 6);', 'a.g.position.distanceTo(H.pos) - b.g.position.distanceTo(H.pos)).slice(0, [4, 6, 6, 8][mel(3)]);', 'Cowboy R alvos');
  s = trocar(s, 'ev.shots_s.forEach((ts, k) => agendar(ts, () => {', 'melTirosOlho(ev.shots_s, vivos.length).forEach((ts, k) => agendar(ts, () => {', 'Cowboy R tiros');
  s = antes(s, '// 4: olho morto — o tempo quase para, até seis mortos ficam marcados e levam um tiro cada',
    'function melTirosOlho(ts, alvos) { const max = [4, 6, 6, 8][mel(3)], n = Math.max(Math.min(max, ts.length), Math.min(max, alvos)), out = ts.slice(0, n); while (out.length < n) out.push(out[out.length - 1] + .09); return out; }\n', 'Cowboy R tempos');
  s = trocar(s, 'rpTiroVisual(o,fim,true); alvo.dano(160, true);', 'rpTiroVisual(o,fim,true); alvo.dano(160, true); if (melCaiu(alvo)) { if (mel(3) >= 2) pronto.Cowboy[3] -= 3; } else if (mel(3) >= 3) alvo.rpVuln = T + 5;', 'Cowboy R abate');

  // ------------------------------------------------------------------ Monge
  s = trocar(s, 'function golpeMonge(alcance, cone, dano, empurrao, mudo = false) {', 'function golpeMonge(alcance, cone, dano, empurrao, mudo = false, aoAcertar = null) {', 'Monge golpe: assinatura');
  s = trocar(s, "e.dano(dano * (ouro ? 2 : 1), false, ouro, ouro ? '#ffd36a' : '#ffe9b0', mudo); if (empurrao) e.empurrar(H.pos, empurrao); n++;",
    "e.dano(dano * (ouro ? melOuroMult() : 1), false, ouro, ouro ? '#ffd36a' : '#ffe9b0', mudo); if (empurrao) e.empurrar(H.pos, empurrao); if (aoAcertar) aoAcertar(e); n++;", 'Monge golpe');
  s = trocar(s, 'golpeMonge(ev.range_m, 45, 24, 1.2);', 'melCuraGolpe(golpeMonge(ev.range_m, 45, 24, 1.2));', 'Monge Q 1 e 2');
  s = trocar(s, 'golpeMonge(ev.range_m, 62, 38, 4); tremor = Math.max(tremor, .25);', 'melCuraGolpe(golpeMonge(ev.range_m, 62, 38, mel(0) >= 1 ? 4 : 1.2)); tremor = Math.max(tremor, .25); if (mel(0) >= 2) melOndaMonge(f, ev.range_m);', 'Monge Q 3');
  s = antes(s, '// 1: palmas — direita, esquerda e palma dupla; cliques seguidos emendam o combo', `function melCuraGolpe(n) { if (n && mel(0) >= 3 && heroi.nome === 'Monge') curar(H.vidaMax * .02, 0, false); return n; }
// Palmas, melhoria 2: o terceiro golpe solta uma onda em linha até 4 m (50% do dano)
function melOndaMonge(f, de) {
  const o = H.pos.clone(), dir = f.clone();
  agendar(.1, () => { if (!H.vivo || heroi.nome !== 'Monge') return; const ouro = ouroAtivo();
    ondaPoeiraEm(o.clone().addScaledVector(dir, 2.6), 2.4, .9, dir); FX.onda(o.clone().addScaledVector(dir, 3), 1.6, 'ouro', .4);
    for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const v = vTmp.copy(e.g.position).sub(o); v.y = 0; const d = v.length(); if (d <= de + e.T.raio || d > 4 + e.T.raio || v.normalize().dot(dir) < .9) continue; e.dano(19 * (ouro ? melOuroMult() : 1), false, ouro, '#ffe9b0'); } });
}
`, 'Monge Q ajudantes');
  s = antes(s, 'const f = frente(H.rot), lado = k % 2 ? 1 : -1, ouro = ouroAtivo();', 'if (mel(1) < 1 && k % 3 === 2 && k !== ev.hits_s.length - 1) return; ', 'Monge W palmas');
  s = trocar(s, 'golpeMonge(ev.range_m, 52, 9, .5, k % 4 !== 3);', 'golpeMonge(ev.range_m + (mel(1) >= 2 ? 1 : 0), mel(1) >= 2 ? 70 : 52, 9, .5, k % 4 !== 3, mel(1) >= 3 && k === ev.hits_s.length - 1 ? e => e.atordoar(1) : null);', 'Monge W golpe');
  s = trocar(s, "if (d < (ouro ? 3.3 : 2.8)) { e.dano((ouro ? 2 : 1) * Math.round(50 - 18 * d / 2.8), false, ouro, ouro ? '#ffd36a' : '#ffe9b0'); e.empurrar(p, 4.2); } }",
    "const me = mel(2), rs = (ouro ? 3.3 : 2.8) + (me >= 1 ? .6 : 0);\n      if (d < rs) { e.dano((ouro ? melOuroMult() : 1) * Math.round((50 - 18 * d / rs) * (me >= 1 ? 1.25 : 1)), false, ouro, ouro ? '#ffd36a' : '#ffe9b0'); e.empurrar(p, 4.2); if (me >= 2) e.lentificar(2); if (me >= 3 && d < 1.5) e.atordoar(1); } }\n    if (mel(2) >= 3) melEscudo(.15, 3);", 'Monge E');
  s = trocar(s, 'Mo.dourado = T + DOURADO_DUR; Mo.douradoOn = true; dourar(true);', 'Mo.douradoDur = mel(3) >= 1 ? DOURADO_DUR : 8; Mo.extra = 0; Mo.dourado = T + Mo.douradoDur; Mo.douradoOn = true; dourar(true);', 'Monge R duração');
  s = trocar(s, "if (d < 3.6) { e.dano(40, false, true, '#ffd36a'); e.empurrar(H.pos, 6); } }", "if (d < 3.6) { e.dano(40, false, true, '#ffd36a'); e.empurrar(H.pos, 6); if (mel(3) >= 3) e.atordoar(1); } }", 'Monge R onda');
  s = trocar(s, "{fim:Mo.dourado, dur:DOURADO_DUR, txt:'Corpo dourado', cls:'ouro'}", "{fim:Mo.dourado, dur:Mo.douradoDur || DOURADO_DUR, txt:'Corpo dourado', cls:'ouro'}", 'Monge R barra');

  // ------------------------------------------------------------------ Guerreiro
  s = trocar(s, 'function golpeCone(alcance, cone, dano, empurrao, cor) {', 'function golpeCone(alcance, cone, dano, empurrao, cor, aoAcertar = null) {', 'Guerreiro cone: assinatura');
  s = trocar(s, 'e.dano(dano, false, false, cor); if (empurrao) e.empurrar(H.pos, empurrao); n++;', 'e.dano(dano, false, false, cor); if (empurrao) e.empurrar(H.pos, empurrao); if (aoAcertar) aoAcertar(e); n++;', 'Guerreiro cone');
  s = trocar(s, 'golpeCone(ev.range_m, 40, 40, 2.6); tremor = Math.max(tremor, .25); }',
    'const mq = mel(0); golpeCone(ev.range_m, 40, mq >= 2 ? 50 : mq >= 1 ? 40 : 30, mq >= 1 ? 2.6 : .8, undefined, mq >= 2 ? e => e.lentificar(2) : null); tremor = Math.max(tremor, .25);\n      if (mq >= 3) melRachadura(frente(H.rot), ev.range_m); }', 'Guerreiro Q');
  s = antes(s, '// 1: golpe de espada — corte, revés e golpe de cima; cliques seguidos emendam o combo', `// Golpe de espada, melhoria 3: o golpe de cima racha o chão numa linha de 4 m (metade do dano)
function melRachadura(f, de) {
  const o = H.pos.clone();
  if (!semTela) for (let k = 1; k <= 4; k++) agendar(k * .05, () => { const q = o.clone().addScaledVector(f, de * .5 + k * .9); ondaChao(q, 1.1, .3, '#fff0c8'); FX.detritos(q, 4, 'terra', .9); poeiraEm(q, 6); });
  agendar(.12, () => { if (!H.vivo || heroi.nome !== 'Guerreiro') return;
    for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const v = vTmp.copy(e.g.position).sub(o); v.y = 0; const proj = v.dot(f); if (proj < de * .6 || proj > de + 4 + e.T.raio) continue;
      if (Math.abs(v.x * f.z - v.z * f.x) > .8 + e.T.raio) continue; e.dano(25, false, false, '#fff0c8'); e.empurrar(o, 1.5); } });
}
`, 'Guerreiro Q rachadura');
  s = trocar(s, 'Gu.postura = T + PROVOCA_DUR;', 'const mw = mel(1), pd = mw >= 1 ? PROVOCA_DUR : 4, pr = mw >= 1 ? ev.range_m : 6; Gu.posturaDur = pd; Gu.postura = T + pd;', 'Guerreiro W postura');
  s = trocar(s, 'const n = emVolta(H.pos, ev.range_m, e => e.provocar(null, PROVOCA_DUR));', 'const n = emVolta(H.pos, pr, e => e.provocar(null, pd)); if (mw >= 3 && n) curar(H.vidaMax * .02 * n, 0, false);', 'Guerreiro W provoca');
  s = trocar(s, "rugido(H.pos, ev.range_m);\n    mensagem(n ?", "rugido(H.pos, pr);\n    mensagem(n ?", 'Guerreiro W rugido');
  s = trocar(s, "{fim:Gu.postura, dur:PROVOCA_DUR, txt:'Provocação · 40% menos dano', cls:'provoca'}", "{fim:Gu.postura, dur:Gu.posturaDur || PROVOCA_DUR, txt:'Provocação · ' + (mel(1) >= 2 ? '40' : '25') + '% menos dano', cls:'provoca'}", 'Guerreiro W barra');
  s = trocar(s, 'const ev = META.Guerreiro.clips.Charge, alvo = ateParede(H.pos, noAlcance(H.mira, ev.max_m, 2.5));', 'const ev = META.Guerreiro.clips.Charge, alvo = ateParede(H.pos, noAlcance(H.mira, ev.max_m + (mel(2) >= 2 ? 2 : 0), 2.5));', 'Guerreiro E alcance');
  s = trocar(s, "s.ja.add(e); rpAcerto('Impact',e,35); e.atordoar(1.5);", "s.ja.add(e); rpAcerto('Impact',e,mel(2) >= 2 ? 44 : 35); if (mel(2) >= 1) e.atordoar(1.5);", 'Guerreiro E caminho');
  s = trocar(s, "emVolta(p, 1.5, e => { if (Gu.investida?.ja.has(e)) return; rpAcerto('Impact',e,20); e.empurrar(H.pos, 3); e.atordoar(1.2); });",
    "const me = mel(2); if (me >= 3) { ondaChao(p, 2.8, .4, '#ffe0a0'); FX.detritos(p, 8, 'terra', 1); }\n    emVolta(p, me >= 3 ? 2.5 : 1.5, e => { if (me < 3 && Gu.investida?.ja.has(e)) return; rpAcerto('Impact',e,me >= 3 ? 45 : 20); e.empurrar(H.pos, 3); if (me >= 1) e.atordoar(1.2); });", 'Guerreiro E pancada');
  s = trocar(s, 'ev.hits_s.forEach(ts => agendar(ts, () => {', 'ev.hits_s.forEach((ts, k) => agendar(ts, () => {', 'Guerreiro R laço');
  s = depois(s, "if (heroi.nome !== 'Guerreiro' || !H.vivo || !Gu.giro) return;", '\n    const mr = mel(3), fimR = k === ev.hits_s.length - 1; if (mr < 1 && k % 3 === 2) return;', 'Guerreiro R voltas');
  s = trocar(s, "emVolta(H.pos, ev.range_m, e => { e.dano(30, false, false, '#e8f0ff'); e.empurrar(H.pos, 1.4); });",
    "if (mr >= 2) emVolta(H.pos, 4.5, (e, d) => { if (d > ev.range_m * .7) melPuxar(e, 2.6); });\n    const nr = emVolta(H.pos, ev.range_m, e => { e.dano(30, false, false, '#e8f0ff'); if (mr >= 3 && fimR) { e.empurrar(H.pos, 6); e.atordoar(1); } else if (mr < 2) e.empurrar(H.pos, 1.4); });\n    if (mr >= 3 && nr) curar(H.vidaMax * .015, 0, false);", 'Guerreiro R golpe');
  s = trocar(s, '(guer && Gu.giro) ? .55', '(guer && Gu.giro) ? (mel(3) >= 2 ? 1 : .55)', 'Guerreiro R andar');

  // ------------------------------------------------------------------ Arqueira (e o voo da flecha, que o espinho da druida também usa)
  s = trocar(s, 'if (lat < e.T.raio + .28) { alvo = e; break; } }', 'if (lat < e.T.raio + .28 && !f.ja?.has(e)) { alvo = e; break; } }', 'flecha: já acertados');
  s = trocar(s, "rpAcerto(f.op.espinho?'Nature':'Pierce',alvo,f.dano, false, false, f.op.cor);", "rpAcerto(f.op.espinho?'Nature':'Pierce',alvo,f.dano, false, false, f.op.cor, false, false, false, f.op.crit ? melCritico() : null);", 'flecha: crítico');
  s = antes(s, 'if (alvo || f.resto <= 0) { scene.remove(f.g); flechas.splice(i, 1); }',
    'if (alvo && f.op.aoAcertar) f.op.aoAcertar(alvo, f);\n    if (alvo && f.fura > 0) { f.fura--; (f.ja ||= new Set()).add(alvo); f.dano = Math.round(f.dano * (f.op.furaFator ?? .6)); alvo = null; }\n    ', 'flecha: atravessa');
  s = trocar(s, 'dano:op.dano, op, visual:!!op.visual});', 'dano:op.dano, op, visual:!!op.visual, fura:op.fura || 0});', 'flecha: campo');
  s = trocar(s, "agendar(ev.release_s / vel, () => { if (heroi.nome !== 'Arqueira' || !H.vivo) return; const o = pontoArco(), d = rumoMira(o); dispararFlecha(o, d, {dano:38, alcance:ALCANCE.Arqueira.habilidades[0]}); FX.faiscas(o, 'luz', 3, .6, d); });",
    `const mq = mel(0), rapida = Ar.rapida > T; if (rapida) Ar.rapida = 0; Ar.qN = (Ar.qN || 0) + 1; const carga = mq >= 3 && Ar.qN % 3 === 0;
  agendar(rapida ? .02 : ev.release_s / vel, () => { if (heroi.nome !== 'Arqueira' || !H.vivo) return; const o = pontoArco(), d = rumoMira(o);
    dispararFlecha(o, d, {dano:Math.round(38 * (mq >= 1 ? 1.25 : 1) * (carga ? 2 : 1)), alcance:carga ? 9 : ALCANCE.Arqueira.habilidades[0], fura:mq >= 2 ? 2 : 0, forte:carga || rapida, crit:rapida, cor:carga || rapida ? '#ffe08a' : undefined});
    FX.faiscas(o, carga ? 'ouro' : 'luz', carga ? 8 : 3, carga ? 1.1 : .6, d); if (carga) flash(o); });`, 'Arqueira Q');
  s = trocar(s, "{dano:55, alcance:ALCANCE.Arqueira.habilidades[1], empurra:3.5, lento:2.5, forte:true, cor:'#ffe08a'}", "{dano:55, alcance:ALCANCE.Arqueira.habilidades[1], empurra:mel(1) >= 1 ? 3.5 : 0, lento:mel(1) >= 1 ? 2.5 : 0, forte:true, cor:'#ffe08a'}", 'Arqueira W flecha');
  s = trocar(s, "agendar(ev.air_s[0], () => { if (heroi.nome === 'Arqueira' && H.vivo) { FX.poeira(H.pos, 7, .4); FX.folhas(H.pos, 5, .3, .8); } });",
    "agendar(ev.air_s[0], () => { if (heroi.nome === 'Arqueira' && H.vivo) { FX.poeira(H.pos, 7, .4); FX.folhas(H.pos, 5, .3, .8); if (mel(1) >= 2) melZona(H.pos, .9, 8, 0, {armadilha:1.5, pal:'natureza'}); if (mel(1) >= 3) Ar.rapida = T + 3 + (ev.air_s[1] - ev.air_s[0]); } });", 'Arqueira W armadilha');
  s = trocar(s, 'for (let k = -2; k <= 2; k++) dispararFlecha(o.clone(), d.clone().applyAxisAngle(Y, k * ev.fan_deg / 4 * Math.PI / 180), {dano:30, alcance:ALCANCE.Arqueira.habilidades[2]});',
    'const me = mel(2), nk = me >= 2 ? 3 : me >= 1 ? 2 : 1, passoL = nk === 3 ? 70 / 6 : ev.fan_deg / 4;\n    for (let k = -nk; k <= nk; k++) dispararFlecha(o.clone(), d.clone().applyAxisAngle(Y, k * passoL * Math.PI / 180), {dano:30, alcance:ALCANCE.Arqueira.habilidades[2], fura:me >= 3 ? 2 : 0, furaFator:1, aoAcertar:me >= 3 ? e => e.envenenar(6, 4) : null});', 'Arqueira E');
  s = trocar(s, 'marcaChuva(alvo, ev.release_s + 4.2);\n  mensagem(\'Chuva de flechas!\', 1.4);', "const mr = mel(3), rc = mr >= 2 ? 6 : 4.5, opc = {raio:rc, lento:mr >= 1 ? 1.5 : 0};\n  marcaChuva(alvo, ev.release_s + 4.2 + (mr >= 3 ? 1.6 : 0), rc);\n  mensagem('Chuva de flechas!', 1.4);", 'Arqueira R marca');
  s = trocar(s, "function marcaChuva(p, dur) { FX.circulo(p, 4.6, 'luz', dur, .25, .85); FX.onda(p, 4.6, 'ouro', .6, .2); }", "function marcaChuva(p, dur, r = 4.5) { FX.circulo(p, r + .1, 'luz', dur, .25, .85); FX.onda(p, r + .1, 'ouro', .6, .2); }", 'Arqueira R círculo');
  s = trocar(s, 'agendar(ev.release_s + .75, () => { for (let k = 0; k < 36; k++) agendar(k * .085 + rr(0, .04), () => cairFlecha(alvo, false)); });',
    'agendar(ev.release_s + .75, () => { const nf = mr >= 1 ? 36 : 24; for (let k = 0; k < nf; k++) agendar(k * (3.06 / nf) + rr(0, .04), () => cairFlecha(alvo, false, opc));\n    if (mr >= 3) agendar(3.06 + 1.5, () => { for (let k = 0; k < 18; k++) agendar(k * .06 + rr(0, .04), () => cairFlecha(alvo, false, {raio:rc, dano:11, lento:0, raiz:1})); }); });', 'Arqueira R flechas');
  s = trocar(s, 'function cairFlecha(alvo, visual) {', 'function cairFlecha(alvo, visual, op = null) { const rc = op?.raio || 4.5;', 'Arqueira R cai: assinatura');
  s = trocar(s, "d2(e.g.position, alvo) < 4.5);\n  let p;", "d2(e.g.position, alvo) < rc);\n  let p;", 'Arqueira R cai: alvos');
  s = trocar(s, 'r = Math.sqrt(Math.random()) * 4.4; p = new THREE.Vector3(alvo.x', 'r = Math.sqrt(Math.random()) * (rc - .1); p = new THREE.Vector3(alvo.x', 'Arqueira R cai: espalha');
  s = trocar(s, "fx.push({g, t:0, dur:2.1, tipo:'cai', p, chao:.62, bateu:false, visual});", "fx.push({g, t:0, dur:2.1, tipo:'cai', p, chao:.62, bateu:false, visual, op});", 'Arqueira R cai: campo');
  s = trocar(s, "if (!e.visual) emVolta(e.p, .7, en => { en.dano(22, false, false, '#ffe08a', true); en.lentificar(1.5); });",
    "if (!e.visual) emVolta(e.p, .7, en => { en.dano(e.op?.dano || 22, false, false, '#ffe08a', true); const lt = e.op ? e.op.lento : 1.5; if (lt) en.lentificar(lt); if (e.op?.raiz && !(en.melRaizAte > T)) { en.melRaizAte = T + 3; en.atordoar(e.op.raiz); } });", 'Arqueira R impacto');

  // ------------------------------------------------------------------ Druida
  s = trocar(s, "dispararFlecha(o, d, {dano:34, vel:17, alcance:ALCANCE.Druida.habilidades[0], espinho:true, cor:'#b8ff9a'});",
    "const mq = mel(0); dispararFlecha(o, d, {dano:Math.round(34 * (mq >= 1 ? 1.25 : 1)), vel:17, alcance:ALCANCE.Druida.habilidades[0], espinho:true, cor:'#b8ff9a', aoAcertar:mq >= 2 ? (e, f) => { e.envenenar(8, 4); if (mq >= 3) melEstilhaco(e, f); } : null});", 'Druida Q');
  s = antes(s, '// raízes brotando: um anel de pontas que sobem do chão e descem', `// Espinho, melhoria 3: estilhaça em até 3 espinhos nos monstros perto (50% do dano cada)
function melEstilhaco(e, f) {
  const p = new THREE.Vector3(e.g.position.x, 1.1, e.g.position.z);
  const perto = esqs.filter(q => q !== e && !q.morto && q.estado !== 'subindo' && d2(q.g.position, p) < 4.5).sort((a, b) => d2(a.g.position, p) - d2(b.g.position, p)).slice(0, 3);
  for (const q of perto) { const d = new THREE.Vector3(q.g.position.x - p.x, 0, q.g.position.z - p.z); if (d.lengthSq() < .01) continue; d.normalize();
    dispararFlecha(p.clone().addScaledVector(d, e.T.raio + .35), d, {dano:Math.round(f.op.dano * .5), vel:17, alcance:5, espinho:true, cor:'#b8ff9a'}); }
}
`, 'Druida Q estilhaço');
  s = trocar(s, 'raizesVisual(alvo, 3, 16); tremor = Math.max(tremor, .2);\n    const n = emVolta(alvo, 3, e => { e.dano(20, false, false, \'#b8ff9a\'); e.atordoar(3); });',
    "const mw = mel(1), rz = mw >= 1 ? 3 : 2, tz = mw >= 2 ? 3 : 1.5; raizesVisual(alvo, rz, mw >= 1 ? 16 : 10, tz); tremor = Math.max(tremor, .2);\n    const n = emVolta(alvo, rz, e => { e.dano(20, false, false, '#b8ff9a'); e.atordoar(tz); });\n    if (mw >= 3) melZona(alvo, rz, tz, 4, {tipo:'Nature', cor:'#b8ff9a', cura:.005, pal:'natureza'});", 'Druida W');
  s = trocar(s, 'curar(H.vidaMax * .35, 5); curarDupla(.35, 5); });', 'const me = mel(2), fr = me >= 1 ? .35 : .2, rg = me >= 2 ? 5 : 0; curar(H.vidaMax * fr, rg); curarDupla(fr, rg); if (me >= 3) { H.rpFeridas = {}; melEscudo(.1, 5); } });', 'Druida E');
  s = trocar(s, 'curar(H.vidaMax * .25, 0, false); curarDupla(.25, 0); curaVisual(c, true);\n    [[2, 10], [3.75, 16], [5.5, 22]].forEach(([r, n], k) => agendar(k * .16, () => {',
    "const mr = mel(3), tr = mr >= 2 ? 2.5 : 1.5, aneis = mr >= 1 ? [[2, 10], [3.75, 16], [5.5, 22]] : [[2, 10], [3.75, 16]];\n    if (mr >= 2) { curar(H.vidaMax * .25, 0, false); curarDupla(.25, 0); curaVisual(c, true); }\n    if (mr >= 3) agendar(.5, () => melZona(c, aneis[aneis.length - 1][0] + .6, 4, 10, {tipo:'Nature', cor:'#b8ff9a', lento:1, pal:'natureza'}));\n    aneis.forEach(([r, n], k) => agendar(k * .16, () => {", 'Druida R anéis');
  s = trocar(s, "e.dano(70, false, false, '#b8ff9a'); e.atordoar(2.5); e.empurrar(c, 1.5); });", "e.dano(70, false, false, '#b8ff9a'); e.atordoar(tr); e.empurrar(c, 1.5); });", 'Druida R prende');

  // ------------------------------------------------------------------ Ninja
  s = trocar(s, "const envenenado = () => heroi.nome === 'Ninja' && Nj.veneno > T && EST.buildDano?.elemento==='Poison';", "const envenenado = () => heroi.nome === 'Ninja' && Nj.veneno > T && (mel(2) >= 2 || EST.buildDano?.elemento==='Poison');", 'Ninja E veneno');
  s = trocar(s, 'Nj.veneno>T&&!semTranco?1.15:1', 'Nj.veneno>T&&!semTranco?(mel(2)>=1?1.25:1.15):1', 'Ninja E dano');
  s = trocar(s, 'function golpeNinja(alcance, cone, dano, empurrao) {', 'function golpeNinja(alcance, cone, dano, empurrao, aoAcertar = null, critico = false) {', 'Ninja golpe: assinatura');
  s = trocar(s, "e.dano(dano, false, false, ven ? '#c8ff6a' : '#e8eef8'); if (empurrao) e.empurrar(H.pos, empurrao); if (ven) e.envenenar(VENENO.dps, VENENO.seg);",
    "e.dano(dano, false, false, ven ? '#c8ff6a' : '#e8eef8', false, false, false, critico ? melCritico() : null); if (empurrao) e.empurrar(H.pos, empurrao); if (ven) e.envenenar(VENENO.dps, VENENO.seg); if (aoAcertar) aoAcertar(e);", 'Ninja golpe');
  s = antes(s, 'cortesNinja(H.pos, H.rot, combo, pal);', 'const mq = mel(0), kq = mq >= 1 ? 1.25 : 1; if (combo === 2 && mq >= 3) melSurgirAtras(ev.range_m + 2.2);\n    ', 'Ninja Q surge');
  s = trocar(s, 'if (combo < 2) golpeNinja(ev.range_m, combo ? 45 : 60, 20, .4);', 'if (combo < 2) golpeNinja(ev.range_m, combo ? 45 : 60, Math.round(20 * kq), .4);', 'Ninja Q 1 e 2');
  s = trocar(s, 'else { golpeNinja(ev.range_m, 55, 34, 1.8); tremor = Math.max(tremor, .14); }', 'else { golpeNinja(ev.range_m, mq >= 3 ? 75 : 55, Math.round(34 * kq), 1.8, mq >= 2 ? e => e.envenenar(8, 4) : null, mq >= 3); tremor = Math.max(tremor, .14); }', 'Ninja Q 3');
  s = antes(s, '// 1: adagas — corte do tantō, kunai cravado de cima e corte em X com as duas; cliques seguidos emendam o combo', `// Adagas, melhoria 3: o terceiro golpe surge atrás do alvo (o monstro mais perto à frente, até o alcance dado)
function melSurgirAtras(alc) {
  const f = frente(H.rot); let alvo = null, perto = alc;
  for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const v = vTmp.copy(e.g.position).sub(H.pos); v.y = 0; const d = v.length(); if (d > perto + e.T.raio || (d > .35 && v.normalize().dot(f) < .5)) continue; perto = d; alvo = e; }
  if (!alvo) return;
  const dir = new THREE.Vector3(alvo.g.position.x - H.pos.x, 0, alvo.g.position.z - H.pos.z); if (dir.lengthSq() < .01) return; dir.normalize();
  const atras = alvo.g.position.clone().addScaledVector(dir, alvo.T.raio + .9); atras.y = 0;
  if (!linhaLivre(alvo.g.position, atras) || rochaEm(atras.x, atras.z)) return;
  if (!semTela) fumacaSombra(H.pos, 6, .7);
  H.pos.copy(atras); H.rot = H.alvoRot = Math.atan2(-dir.x, -dir.z);
  if (!semTela) fumacaSombra(H.pos, 6, .7);
}
// Passo relâmpago, melhoria 3: duas sombras repetem a corrida (40% do dano cada)
function melEcoDash(s) {
  if (!s || mel(1) < 3) return;
  const de = s.de.clone(), para = s.para.clone(), rot = H.rot, ven = envenenado();
  [.22, .44].forEach(t => agendar(t, () => { if (!H.vivo || heroi.nome !== 'Ninja') return;
    if (!semTela) { for (let j = 0; j <= 3; j++) fantasma(heroi, 'Dash', s.ta + (s.tb - s.ta) * j / 3, de.clone().lerp(para, j / 3), rot); FX.onda(para, 1.4, 'arcano', .3); }
    for (const e of esqs) { if (e.morto || e.estado === 'subindo' || distSeg(e.g.position, de, para) > .95 + e.T.raio) continue; e.dano(Math.round(DASH_DANO * .4), false, false, ven ? '#c8ff6a' : '#d9b8ff'); if (ven) e.envenenar(VENENO.dps, VENENO.seg); } }));
}
`, 'Ninja ajudantes');
  s = antes(s, "const f = frente(H.rot), pal = envenenado() ? 'veneno' : 'aco', ja = Nj.dash?.ja;", 'melEcoDash(Nj.dash); if (mel(1) < 1) return;\n    ', 'Ninja W corte');
  s = depois(s, "s.ja.add(e); e.dano(DASH_DANO, false, false, ven ? '#c8ff6a' : '#e8eef8'); if (ven) e.envenenar(VENENO.dps, VENENO.seg);", ' if (mel(1) >= 2 && melCaiu(e)) pronto.Ninja[1] = T;', 'Ninja W abate');
  s = trocar(s, 'function alvosEmboscada(de, f) {', 'function alvosEmboscada(de, f, max = SOMBRA_N) {', 'Ninja R alvos: assinatura');
  s = trocar(s, 'return (frente_.length ? frente_ : perto).slice(0, SOMBRA_N);', 'return (frente_.length ? frente_ : perto).slice(0, max);', 'Ninja R alvos');
  s = trocar(s, 'const f = rumoMira(H.pos), alvos = alvosEmboscada(H.pos, f);', 'const nS = mel(3) >= 1 ? SOMBRA_N : 3, f = rumoMira(H.pos), alvos = alvosEmboscada(H.pos, f, nS);', 'Ninja R quantos');
  s = trocar(s, 'passo = .13, t0 = sink[1] - .1, volta = t0 + (SOMBRA_N - 1) * passo + ck.Ambush.stab_s + .32;\n  H.rot', 'passo = .13, t0 = sink[1] - .1, volta = t0 + (nS - 1) * passo + ck.Ambush.stab_s + .32;\n  H.rot', 'Ninja R tempo');
  s = antes(s, "agendar(t0 + k * passo, () => { if (Nj.ult === u && heroi.nome === 'Ninja' && H.vivo) sombraAtaca(e, j, u.de, {veneno:ven}); });", 'if (k < nS) ', 'Ninja R sombras');
  s = trocar(s, "e.dano(SOMBRA_DANO, true, false, s.veneno ? '#c8ff6a' : '#d9b8ff'); if (s.veneno) e.envenenar(VENENO.dps, VENENO.seg); e.empurrar(p, 1.2); }",
    "e.dano(SOMBRA_DANO, true, false, s.veneno ? '#c8ff6a' : '#d9b8ff'); if (s.veneno) e.envenenar(VENENO.dps, VENENO.seg); e.empurrar(p, 1.2);\n        if (melCaiu(e)) { if (mel(3, 'Ninja') >= 3) pronto.Ninja[3] -= 3; } else if (mel(3, 'Ninja') >= 2) e.atordoar(1.5); }", 'Ninja R cravada');
  s = depois(s, "heroi.g.visible = true; heroi.anim.tocar('Emerge', .02); heroi.anim.cortar();", ' if (mel(3) >= 3) Nj.sumidoAte = T + 2;', 'Ninja R some');
  s = depois(s, 'veAlvo(alvo) {', '\n    if (Nj.sumidoAte > T && alvo && (alvo === H || alvo.pos === H.pos)) return false;', 'Ninja R fora de vista');

  // ------------------------------------------------------------------ tela: aba Habilidades, aviso de ponto e subida de nível
  s = trocar(s, '<h4>${h.sup ? \'Suprema · \' : \'\'}${h.nome}</h4><p>${DESC[n][i]}</p>', '<h4>${h.sup ? \'Suprema · \' : \'\'}${h.nome}</h4><p>${rpMelRegras.MELHORIAS[n][i][0]}</p>${ok ? melLinhas(n, i) : \'\'}', 'aba: melhorias');
  s = trocar(s, 'return `<h2>Habilidades ${DO(n)}</h2><div class="dica" style="margin-top:0">', 'return `<h2>Habilidades ${DO(n)}</h2>${melCabecalho(n)}<div class="dica" style="margin-top:0">', 'aba: pontos');
  s = depois(s, 'No nível ${NIVEL_MESTRIA_MAGIAS}, as magias recebem +10% de dano.', '\n      Do nível ${rpMelRegras.PRIMEIRO_PONTO} ao ${rpMelRegras.ULTIMO_PONTO}, a cada ${rpMelRegras.PASSO_PONTO} níveis, o herói ganha 1 ponto de melhoria; cada habilidade tem 3 melhorias, compradas em ordem. Para devolver os pontos, use Redistribuir na cidade.', 'aba: dica');
  s = antes(s, "else if (ac === 'zerar') {", "else if (ac === 'melhorar') { melComprar(Number(a.dataset.i)); renderInv(); return; }\n    else if (ac === 'respec') { melRespec(); renderInv(); return; }\n    ", 'aba: cliques');
  s = trocar(s, "$('#subiuTxt').innerHTML = novas.map(", "const melNovos = rpMelRegras.pontosGanhos(para) - rpMelRegras.pontosGanhos(de);\n  $('#subiuTxt').innerHTML = (melNovos > 0 ? '<span class=\"nova\">+' + melNovos + (melNovos > 1 ? ' pontos' : ' ponto') + ' de melhoria: mochila, aba Habilidades</span>' : '') + novas.map(", 'subiu: ponto');
  s = trocar(s, "el.classList.toggle('longo', novas.length > 0);", "el.classList.toggle('longo', novas.length > 0 || melNovos > 0);", 'subiu: tempo');
  s = trocar(s, 'function hudTrava() {', 'function hudTrava() {\n  melHud();', 'aviso de ponto');
  s = trocar(s, 'pronto, liberada, DESBLOQUEIO, tpl, META, FX,', 'pronto, liberada, DESBLOQUEIO, mel, melComprar, melRespec, rpZonasMel, tpl, META, FX,', 'API de teste');
  return s;
});
console.log('[melhorias] ' + total + ' trocas em src/main.js OK');

// ---------------------------------------------------------------------- servidor: guarda as melhorias e cobra a redistribuição
editar('servidor/motor.js', s => {
  const imp = s.match(/^import \* as P from [^\n]+\n/m);
  if (!imp) throw Error('servidor: import do PvP não encontrado');
  s = s.replace(imp[0], () => imp[0] + "import * as ML from '../src/combate/melhorias.js';\n");
  s = depois(s, "E.durabilidade ||= {}; E.cacadas ||= {}; E.stats.tipos ||= {}; E.stats.vendas ||= {n:0, ouro:0};", "\n  E.melhorias = ML.completarMelhorias(E.melhorias, HEROIS, E.nivel); E.respecs = Object.fromEntries(HEROIS.map(n => [n, Math.max(0, Math.floor(Number(E.respecs?.[n]) || 0))]));", 'servidor: estado');
  s = antes(s, 'AC.viajar = (E, a, c) => {', `// melhorias das habilidades: gasta um ponto (os pontos vêm do nível) ou devolve tudo (na Guilda; depois da primeira vez custa ouro)
AC.melhorar = (E, a) => {
  const h = heroiDe(E, a.h), i = Number(a.i), erro = ML.motivoMelhorar(E.melhorias, h, i, E.nivel[h].lv);
  if (erro) return nao(erro);
  E.melhorias[h][i]++; return {ok:true};
};
AC.respec = (E, a) => {
  const h = heroiDe(E, a.h), custo = ML.custoRespec(E.respecs[h]);
  if (E._s.mapa !== GUILDA) return nao('Os pontos são redistribuídos na cidade, no Salão da Guilda.');
  if (!ML.gastos(E.melhorias, h)) return nao('Nenhum ponto gasto para redistribuir.');
  if (E.ouro < custo) return nao('Ouro insuficiente para redistribuir.');
  E.ouro -= custo; E.melhorias[h] = [0, 0, 0, 0]; E.respecs[h]++; return {ok:true, custo};
};

`, 'servidor: ações');
  return s;
});
console.log('[melhorias] servidor/motor.js OK');
