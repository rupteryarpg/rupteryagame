// Interface de combate: sinais de efeito, retrato quadrado com bordas, títulos, barra de vida dos outros jogadores no
// estilo do LoL e recarga das poções.
//   - #rpBuffs (src/ui/buffs.js): uma fileira de ícones em cima da barra de habilidades (no toque, em cima dos botões
//     de habilidade) com todos os efeitos do herói: habilidade, elixires, maldição, atordoamento, sangramento,
//     infecção e a proteção de chegada do PvP. Passar o mouse (ou tocar) mostra o que cada um faz;
//   - o retrato do herói fica quadrado, com a borda em uso por cima e o nível numa plaquinha no canto;
//   - bordas (src/ui/bordas.js): 6 de nível e 2 de chefe, escolhidas na aba Perfil; a escolha fica em SAVE.borda;
//   - títulos (src/ui/titulos.js): só enfeite, em cima do nome; escolhidos na aba Perfil (SAVE.titulo) e mandados
//     aos outros jogadores só como o id (campo tt da posição; o nível vai no campo lv);
//   - nome e vida dos outros jogadores: nível, nome e barra com marcas de vida (verde = aliado, vermelha = inimigo
//     na caçada Perigosa), sem mana. O nome e a barra antigos ficavam um em cima do outro;
//   - poções e elixires dividem uma recarga de 5 s (relógio nos espaços 5 e 6 da barra);
//   - ponto de melhoria: um "+" em cima de cada habilidade que pode subir (como no LoL), com a explicação do próximo
//     nível ao passar o mouse; não abre mais a aba Habilidades.
// Roda depois do patch-lucro (usa a função rpEfeitosHud que ele cria).
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[interface] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
let s = fs.readFileSync('src/main.js', 'utf8');

s = depois(s, "import * as rpAlquimia from './itens/alquimia.js';", "\nimport * as rpBordas from './ui/bordas.js';\nimport { sinais as rpSinais, criarFileira as rpCriarFileira } from './ui/buffs.js';\nimport * as rpTitulos from './ui/titulos.js';\nimport './ui/bordas.css';\nimport './ui/tags.css';", 'imports');

// ------------------------------------------------------------------ sinais de efeito perto da barra de habilidades
// a barrinha e o aviso antigos (#buffBox e #maldicao, no painel Controles) e a lista de elixires do patch-lucro saem;
// tudo vira sinal na fileira (src/ui/buffs.js)
s = trocar(s, `  let el = document.getElementById('rpEfeitos');
  if (!el) { el = document.createElement('div'); el.id = 'rpEfeitos'; el.hidden = true; }
  const casa = document.getElementById('rpCombatHud') || document.getElementById('card');   // em cima da barra de vida
  if (casa && el.parentElement !== casa) casa.append(el);
`, '', 'elixires: sem lista própria');
{ const re = /\n  el\.hidden = !ids\.length;\n  el\.innerHTML = ids\.map\(id => `<span title=[^\n]*\n/; if (!re.test(s)) throw Error('[interface] elixires: desenho antigo não encontrado'); s = s.replace(re, '\n'); total++; }
s = trocar(s, "  if ($('#buffBox').hidden === !!bf) $('#buffBox').hidden = !bf;", "  rpBuffHeroi = bf;\n  if ($('#buffBox').hidden === !!bf) $('#buffBox').hidden = !bf;", 'efeito da habilidade para a fileira');
s = trocar(s, "// efeitos dos elixires no painel do herói; quando um acaba, os atributos voltam", `// sinais de efeito: todos os efeitos do herói numa fileira de ícones, perto das habilidades (src/ui/buffs.js). Fica
// solta na tela e acompanha a barra de habilidades (que pode ser movida no Ajustar HUD); no toque, fica em cima dos
// botões de habilidade.
let rpBuffHeroi = null, rpFileira = null, rpTituloEmUso = '';
function rpBuffsPos() {
  rpTituloEmUso = heroi && PERFIL_ATUAL !== null ? rpTitulos.tituloAtivo(SAVE.titulo, rpTitulos.contexto(SAVE, heroi.nome)) : '';
  rpFileira ||= rpCriarFileira({icItem:ic});
  const el = rpFileira.el, toque = document.body.classList.contains('toque'), card = document.getElementById('card'), mais = rpMelMais();   // há "+" em cima das habilidades: a fileira sobe
  let pos = null;
  if (heroi && PERFIL_ATUAL !== null && card && card.getClientRects().length) {
    if (toque) {   // no toque: na beirada de baixo, encostada à esquerda dos botões de habilidade
      let x = null;
      for (const b of document.querySelectorAll('#touch .tb')) { const q = b.getBoundingClientRect(); if (q.width && q.top >= 0 && q.left >= 0 && q.bottom <= innerHeight + 1 && q.right <= innerWidth + 1 && (x === null || q.left < x)) x = q.left; }
      if (x !== null) pos = {bottom:10, left:'auto', right:Math.round(innerWidth - x + 10) + 'px', largura:Math.max(110, Math.round(x - 190))};
    } else {
      const hud = document.getElementById('rpCombatHud'), hb = document.getElementById('habs');
      const a = hud && !hud.hidden ? hud.getBoundingClientRect() : null, b = hb ? hb.getBoundingClientRect() : null;
      if (b && b.width) {
        let topo = a && a.width ? a.top - a.height * .17 : b.top - 8;   // por cima do enfeite do painel
        if (mais) topo = Math.min(topo, b.top - 34);
        pos = {bottom:Math.round(innerHeight - topo), left:Math.max(4, Math.round(b.left)) + 'px', right:'auto', largura:Math.max(150, Math.round(b.width))};
      }
    }
  }
  const lista = !pos ? [] : rpSinais({T, agora:Date.now(), vivo:H.vivo, buffHeroi:rpBuffHeroi, semResist:H.semResist || 0, atordoadoAte:H.rpAtordoadoAte || 0, feridas:H.rpFeridas,
    protegidoAte:rpPvP?.estado().protegidoAte || 0, efeitos:SAVE.efeitos, itens:ITENS, fmtSt, nomeHab:(h, i) => HAB[h]?.[i]?.nome});
  rpFileira.desenhar(lista);
  el.hidden = !lista.length; if (!lista.length) return;
  el.classList.toggle('toque', toque);
  el.style.bottom = pos.bottom + 'px'; el.style.left = pos.left; el.style.right = pos.right; el.style.maxWidth = pos.largura + 'px';
}
setInterval(rpBuffsPos, 250); addEventListener('resize', rpBuffsPos);
// elixires: quando um acaba, os atributos voltam`, 'fileira de sinais');

// ------------------------------------------------------------------ retrato quadrado e bordas
s = trocar(s, "function hudNivel() {", `// retrato quadrado com a borda em uso (a escolhida na aba Perfil ou a melhor de nível)
function rpBordaCtx() { return {nivel:SAVE.nivel?.[heroi?.nome]?.lv || 1, chefes:SAVE.andares?.chefes || {}}; }
function rpBordaHud() {
  const r = document.getElementById('retrato'); if (!r || !heroi) return;
  r.classList.add('rp-quadrado');
  let b = document.getElementById('rpBorda');
  if (!b) { b = document.createElement('i'); b.id = 'rpBorda'; r.append(b); }
  const id = rpBordas.bordaAtiva(SAVE.borda, rpBordaCtx());
  if (b.dataset.borda !== id) { b.dataset.borda = id; b.className = 'rp-borda rp-borda-' + id; b.style.backgroundImage = rpBordas.urlBorda(id); }
  const nv = document.getElementById('nivel'); if (nv) nv.dataset.nv = SAVE.nivel[heroi.nome].lv;
}
function rpBordasPerfil() {
  const ctx = rpBordaCtx(), ativa = rpBordas.bordaAtiva(SAVE.borda, ctx), n = heroi.nome;
  return \`<div class="rp-bordas"><h3>Bordas do retrato</h3><p>As de metal abrem com o nível do herói; as de troféu, derrotando o chefe.</p><div class="rp-bordas-lista">\${rpBordas.BORDAS.map(b => { const ok = rpBordas.liberada(b.id, ctx);
    return \`<button type="button" class="rp-borda-op\${b.id === ativa ? ' on' : ''}\${ok ? '' : ' fechada'}" data-borda="\${b.id}" \${ok ? '' : 'disabled'} title="\${b.nome} · \${b.req}"><span class="ret">\${ic('Retrato_' + n)}\${rpBordas.htmlBorda(b.id)}</span><b>\${b.nome}</b><small>\${b.id === ativa ? 'Em uso' : ok ? 'Usar' : b.req}</small></button>\`; }).join('')}</div></div>\`;
}
function hudNivel() {
  rpBordaHud();`, 'borda no painel');
s = trocar(s, "return `<div class=\"perfil-topo\"><div class=\"ret\">${ic('Retrato_' + n)}</div>", "return `<div class=\"perfil-topo\"><div class=\"ret rp-quadrado\">${ic('Retrato_' + n)}${rpBordas.htmlBorda(rpBordas.bordaAtiva(SAVE.borda, rpBordaCtx()))}</div>", 'perfil: retrato');
s = trocar(s, "\n    <div class=\"stats\"><div>Vida máxima <b>", "\n    ${rpBordasPerfil()}<div class=\"stats\"><div>Vida máxima <b>", 'perfil: escolha das bordas');
s = depois(s, "$('#invCorpo').addEventListener('pointerdown', () => { toqueInv = performance.now(); });", `
$('#invCorpo').addEventListener('click', e => {   // aba Perfil: escolher a borda do retrato
  const b = e.target.closest('[data-borda]'); if (!b || b.disabled || !rpBordas.liberada(b.dataset.borda, rpBordaCtx())) return;
  SAVE.borda = b.dataset.borda; salvar(true); rpBordaHud(); renderInv();
});`, 'perfil: clique');

// ------------------------------------------------------------------ títulos
s = trocar(s, "\n    ${rpBordasPerfil()}<div class=\"stats\">", "\n    ${rpBordasPerfil()}${rpTitulosPerfil()}<div class=\"stats\">", 'perfil: escolha do título');
s = trocar(s, "function rpBordasPerfil() {", `function rpTitulosPerfil() {
  const ctx = rpTitulos.contexto(SAVE, heroi.nome), ativo = rpTitulos.tituloAtivo(SAVE.titulo, ctx);
  return \`<div class="rp-bordas rp-titulos"><h3>Títulos</h3><p>Só enfeite: aparece em cima do seu nome, para você e para os outros jogadores.</p><div class="rp-titulos-lista">
    <button type="button" class="rp-titulo-op\${ativo ? '' : ' on'}" data-titulo=""><b>Sem título</b><small>\${ativo ? 'Usar' : 'Em uso'}</small></button>\${rpTitulos.TITULOS.map(t => { const ok = rpTitulos.liberado(t.id, ctx);
    return \`<button type="button" class="rp-titulo-op\${t.id === ativo ? ' on' : ''}\${ok ? '' : ' fechada'}" data-titulo="\${t.id}" \${ok ? '' : 'disabled'}><b>\${t.nome}</b><small>\${t.id === ativo ? 'Em uso' : ok ? 'Usar' : t.req}</small></button>\`; }).join('')}</div></div>\`;
}
function rpBordasPerfil() {`, 'perfil: lista de títulos');
s = trocar(s, "  SAVE.borda = b.dataset.borda; salvar(true); rpBordaHud(); renderInv();\n});", `  SAVE.borda = b.dataset.borda; salvar(true); rpBordaHud(); renderInv();
});
$('#invCorpo').addEventListener('click', e => {   // aba Perfil: escolher o título
  const b = e.target.closest('[data-titulo]'); if (!b || b.disabled) return;
  const id = b.dataset.titulo; if (id && !rpTitulos.liberado(id, rpTitulos.contexto(SAVE, heroi.nome))) return;
  SAVE.titulo = id; rpTituloEmUso = id; salvar(true); renderInv();
});`, 'perfil: clique no título');
s = trocar(s, "<h2 style=\"margin:0\">${n}</h2>", "<h2 style=\"margin:0\">${n}</h2>${rpTituloEmUso ? `<div class=\"rp-titulo-perfil\">${rpTitulos.nomeTitulo(rpTituloEmUso)}</div>` : ''}", 'perfil: título no topo');
// em cima do próprio nome
s = depois(s, "document.body.appendChild(NOME_LOCAL);", "\nconst RP_TITULO_LOCAL = document.createElement('em'); NOME_LOCAL.insertBefore(RP_TITULO_LOCAL, NOME_LOCAL.lastChild);", 'título no nome: elemento');
s = depois(s, "      if(NOME_LOCAL.lastChild.textContent!==subtitulo)NOME_LOCAL.lastChild.textContent=subtitulo;", "\n      { const tt = rpTitulos.nomeTitulo(rpTituloEmUso); if (RP_TITULO_LOCAL.textContent !== tt) RP_TITULO_LOCAL.textContent = tt; }", 'título no nome: texto');
// para os outros jogadores: nível e id do título junto com a posição
s = trocar(s, "i:EU.id, nm:EU.nome, n:heroi.nome,", "i:EU.id, nm:EU.nome, lv:SAVE.nivel[heroi.nome].lv, ...(rpTituloEmUso ? {tt:rpTituloEmUso} : {}), n:heroi.nome,", 'rede: nível e título');
s = trocar(s, "r.pv = m.pv || null; r.salao =", "r.pv = m.pv || null; r.nivel = Number.isInteger(m.lv) && m.lv > 0 && m.lv < 100 ? m.lv : (Number.isInteger(m.pv?.nv) ? m.pv.nv : 0); r.titulo = rpTitulos.titulo(m.tt) ? m.tt : ''; r.salao =", 'rede: leitura');

// ------------------------------------------------------------------ nome e vida dos outros jogadores (estilo LoL)
s = trocar(s, "const tag = document.createElement('b'); tag.className = 'nomeTag'; tag.innerHTML = '<span></span><i><u></u></i>'; popEl.appendChild(tag);",
  "const tag = rpTagJogador(); popEl.appendChild(tag);", 'tag do jogador: criação');
s = trocar(s, `    if (r.tag.firstChild.textContent !== r.nome) r.tag.firstChild.textContent = r.nome;
    r.tag.lastChild.firstChild.style.width = Math.max(0, r.vida / r.vidaMax * 100) + '%';`, "    rpTagJogadorAtualizar(r);", 'tag do jogador: quadro');
s = trocar(s, "// ---- heróis de quem está na dupla\nfunction heroiRemoto(m) {", `// nome e vida de outro jogador: título, nome e uma barra só de vida (sem mana) com o nível na ponta e uma marca a cada
// tanto de vida, como no LoL. Verde = aliado; vermelha = quem pode atacar você na caçada Perigosa (classe "inimigo",
// posta pelo PvP). O pedaço claro que some devagar mostra o golpe que acabou de entrar.
function rpTagJogador() {
  const t = document.createElement('div'); t.className = 'nomeTag rp-tagj';
  t.innerHTML = '<div class="tt"></div><div class="nm"></div><div class="hp"><div class="lv"></div><div class="tr"><div class="gh"></div><div class="fi"></div><div class="tk"></div></div></div>';
  return t;
}
function rpTagJogadorAtualizar(r) {
  const t = r.tag, e = t.rpEl ||= {tt:t.children[0], nm:t.children[1], lv:t.querySelector('.lv'), gh:t.querySelector('.gh'), fi:t.querySelector('.fi'), tk:t.querySelector('.tk')};
  if (e.nm.textContent !== r.nome) e.nm.textContent = r.nome;
  const tt = rpTitulos.nomeTitulo(r.titulo); if (e.tt.textContent !== tt) e.tt.textContent = tt;
  const lv = r.nivel ? String(r.nivel) : ''; if (e.lv.textContent !== lv) e.lv.textContent = lv;
  const max = Math.max(1, r.vidaMax || 1), p = (Math.max(0, Math.min(1, r.vida / max)) * 100).toFixed(1) + '%';
  if (t.rpP !== p) { t.rpP = p; e.fi.style.width = p; e.gh.style.width = p; }
  if (t.rpMax !== max) { t.rpMax = max; const passo = max < 400 ? 50 : max < 1500 ? 100 : max < 4000 ? 250 : 500; e.tk.style.setProperty('--seg', (passo / max * 100).toFixed(3) + '%'); }
  if (t.rpVivo !== r.vivo) { t.rpVivo = r.vivo; t.classList.toggle('morto', !r.vivo); }
}
// ---- heróis de quem está na dupla
function heroiRemoto(m) {`, 'tag do jogador: funções');

// ------------------------------------------------------------------ recarga das poções (5 s, uma só para poções e elixires)
s = trocar(s, "let rpBuffHeroi = null, rpFileira = null, rpTituloEmUso = '';", "let rpBuffHeroi = null, rpFileira = null, rpTituloEmUso = '';\nconst RP_POCAO_CD = 5; let rpPocaoAte = 0;   // relógio do jogo (T) em que dá para beber de novo", 'poções: variáveis');
s = trocar(s, "  if (!H.vivo) { avisoInv('Reviva antes.'); return false; }\n  const u = it.usar;", "  if (!H.vivo) { avisoInv('Reviva antes.'); return false; }\n  if (T < rpPocaoAte && !semRecarga) { avisoInv(`Poção em recarga: ${Math.ceil(rpPocaoAte - T)} s`); return false; }\n  const u = it.usar;", 'poções: bloqueio');
s = trocar(s, "  rpOtim({t:'usar', id:s.id, i});", "  rpPocaoAte = T + RP_POCAO_CD;\n  rpOtim({t:'usar', id:s.id, i});", 'poções: início da recarga');
s = trocar(s, "  if (!H.vivo || T < AUTO.proxPocao) return;", "  if (!H.vivo || T < AUTO.proxPocao || T < rpPocaoAte) return;", 'poções: automático espera');
s = trocar(s, "<span class=\"q\" id=\"q_${id}\">0</span><span class=\"k\">${5 + j}</span></button>", "<span class=\"q\" id=\"q_${id}\">0</span><span class=\"k\">${5 + j}</span><span class=\"cd\"></span><span class=\"s\"></span></button>", 'poções: relógio no espaço');
s = depois(s, "  for (const id of ['pocao_vida', 'pocao_mana']) { const q = document.getElementById('q_' + id), c = String(contar(id)); if (q && q.textContent !== c) q.textContent = c; }", `
  { const resto = semRecarga ? 0 : Math.max(0, rpPocaoAte - T), p = (resto / RP_POCAO_CD).toFixed(3), seg = resto > 0 ? Math.ceil(resto) + '' : '';
    for (const el of document.querySelectorAll('#habs .hab.pocao')) { el.style.setProperty('--p', p); const sEl = el.querySelector('.s'); if (sEl && sEl.textContent !== seg) sEl.textContent = seg; } }`, 'poções: relógio no quadro');

// ------------------------------------------------------------------ "+" em cima das habilidades (ponto de melhoria)
{ const a = s.indexOf('// aviso na tela quando há ponto para gastar: abre a mochila na aba Habilidades\nfunction melHud() {'), b = s.indexOf('\n}\n', a);
  if (a < 0 || b < 0 || !s.slice(a, b).includes("abrirInv('habilidades')")) throw Error('[interface] melHud: função antiga não encontrada');
  s = s.slice(0, a) + `// ponto de melhoria para gastar: um "+" em cima de cada habilidade que pode subir, como no LoL. Passar o mouse mostra o
// que o próximo nível faz; clicar gasta o ponto. No toque, o primeiro toque mostra e o segundo confirma. Devolve se há
// algum "+" na tela (a fileira de sinais sobe para não ficar por cima).
function melHud() { if (typeof document !== 'undefined') rpMelMais(); }
function rpMelMais() {
  const st = rpMelMais.st ||= {camada:null, dica:null, aberta:-1, toque:false, confirmar:-1};
  if (!st.camada) {
    st.camada = document.createElement('div'); st.camada.id = 'rpMelMais'; st.camada.hidden = true;
    st.camada.innerHTML = [0, 1, 2, 3].map(i => '<button type="button" data-i="' + i + '" hidden>+</button>').join('');
    st.dica = document.createElement('div'); st.dica.id = 'rpMelDica'; st.dica.hidden = true; st.dica.setAttribute('role', 'tooltip');
    document.body.append(st.camada, st.dica);
    const fechar = () => { st.aberta = -1; st.confirmar = -1; st.dica.hidden = true; };
    const abrir = i => {
      const n = heroi.nome, nv = mel(i, n), liv = rpMelRegras.livres(SAVE.melhorias, n, SAVE.nivel[n].lv), b = st.camada.children[i];
      st.aberta = i;
      st.dica.innerHTML = '<b></b><span></span><i></i>';
      st.dica.children[0].textContent = HAB[n][i].nome + ' · nível ' + (nv + 2);
      st.dica.children[1].textContent = rpMelRegras.MELHORIAS[n][i][nv + 1] || '';
      st.dica.children[2].textContent = (st.toque ? 'Toque de novo no + para melhorar' : 'Clique no + para melhorar') + ' · você tem ' + liv + (liv === 1 ? ' ponto' : ' pontos');
      st.dica.hidden = false;
      const r = b.getBoundingClientRect(), w = st.dica.offsetWidth;
      st.dica.style.left = Math.max(6, Math.min(document.documentElement.clientWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
      st.dica.style.top = Math.max(6, r.top - st.dica.offsetHeight - 8) + 'px';
    };
    st.abrir = abrir; st.fechar = fechar;
    st.camada.addEventListener('pointerdown', e => { st.toque = e.pointerType === 'touch'; });
    st.camada.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && e.pointerType !== 'touch') { st.toque = false; abrir(+b.dataset.i); } });
    st.camada.addEventListener('pointerout', e => { if (e.pointerType !== 'touch') fechar(); });
    st.camada.addEventListener('focusin', e => { const b = e.target.closest('button'); if (b && !st.toque && st.aberta !== +b.dataset.i) abrir(+b.dataset.i); });
    st.camada.addEventListener('focusout', () => { if (!st.toque) fechar(); });
    st.camada.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i;
      if (st.toque && st.confirmar !== i) { abrir(i); st.confirmar = i; return; }   // toque: primeiro mostra o que o nível faz
      melComprar(i); rpMelMais();
      if (!b.hidden && !st.toque) abrir(i); else fechar();
      canvas.focus();
    });
    document.addEventListener('pointerdown', e => { if (st.aberta >= 0 && !e.target.closest?.('#rpMelMais')) fechar(); }, true);
  }
  const n = heroi?.nome, card = document.getElementById('card'), toque = document.body.classList.contains('toque');
  const visivel = !!n && PERFIL_ATUAL !== null && !!card && card.getClientRects().length > 0, lv = visivel ? SAVE.nivel[n].lv : 1;
  let algum = false;
  for (let i = 0; i < 4; i++) {
    const b = st.camada.children[i], pode = visivel && rpMelRegras.podeMelhorar(SAVE.melhorias, n, i, lv);
    const alvo = !pode ? null : toque ? document.getElementById('t' + (i + 1)) : document.querySelector('#habs .hab[data-i="' + i + '"]'), r = alvo ? alvo.getBoundingClientRect() : null;
    const ver = !!r && r.width > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1;   // só em cima de botão que está na tela
    if (b.hidden === ver) b.hidden = !ver;
    if (!ver) continue;
    algum = true;
    b.style.left = Math.round(r.left + r.width / 2) + 'px'; b.style.top = Math.round(r.top) + 'px';
    const rot = 'Melhorar ' + HAB[n][i].nome + ' para o nível ' + (mel(i, n) + 2); if (b.getAttribute('aria-label') !== rot) b.setAttribute('aria-label', rot);
  }
  if (st.camada.hidden === algum) st.camada.hidden = !algum;
  if (st.aberta >= 0 && st.camada.children[st.aberta].hidden) st.fechar();
  return algum;
}` + s.slice(b + 2); total++; }
fs.writeFileSync('src/main.js', s);
console.log('[interface] ' + total + ' trocas em src/main.js OK');
