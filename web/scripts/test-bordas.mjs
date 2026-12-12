// Interface de combate: bordas do retrato, sinais de efeito, títulos (src/ui/*.js) e os ganchos no jogo. Roda na cópia montada do
// build, depois do patch-interface.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../src/ui/bordas.js';
import * as S from '../src/ui/buffs.js';
import * as Ti from '../src/ui/titulos.js';

test('bordas: 6 de nível em ordem e 2 de chefe', () => {
  assert.equal(B.BORDAS.length, 8);
  const nivel = B.BORDAS.filter(b => !b.chefe);
  assert.deepEqual(nivel.map(b => b.nivel), [1, 10, 20, 30, 40, 50]);
  assert.deepEqual(B.BORDAS.filter(b => b.chefe).map(b => [b.id, b.chefe]), [['vampiro', 4], ['lich', 8]]);
  for (const b of B.BORDAS) { assert.ok(b.nome && b.req, b.id); assert.equal(B.borda(b.id), b); }
  assert.equal(B.borda('nada'), null);
});

test('bordas: o que abre e qual vale', () => {
  assert.equal(B.liberada('ferro', {}), true);
  assert.equal(B.liberada('ouro', {nivel:29}), false); assert.equal(B.liberada('ouro', {nivel:30}), true);
  assert.equal(B.liberada('vampiro', {nivel:50}), false); assert.equal(B.liberada('vampiro', {nivel:1, chefes:{4:2}}), true);
  assert.equal(B.liberada('lich', {nivel:50, chefes:{4:1}}), false); assert.equal(B.liberada('nada', {nivel:50}), false);
  // sem escolha: a melhor de nível (as de chefe só valem se forem escolhidas)
  assert.equal(B.bordaAtiva(null, {nivel:1}), 'ferro'); assert.equal(B.bordaAtiva(undefined, {nivel:34, chefes:{4:1, 8:1}}), 'ouro');
  assert.equal(B.bordaAtiva('', {nivel:50}), 'lenda');
  // escolha liberada vale, mesmo sendo menor; escolha fechada cai na melhor de nível
  assert.equal(B.bordaAtiva('bronze', {nivel:34}), 'bronze'); assert.equal(B.bordaAtiva('lich', {nivel:12, chefes:{8:1}}), 'lich');
  assert.equal(B.bordaAtiva('lenda', {nivel:12}), 'bronze'); assert.equal(B.bordaAtiva('vampiro', {nivel:22}), 'prata');
  assert.equal(B.bordaAtiva('<script>', {nivel:22}), 'prata');
});

test('bordas: cada desenho é um SVG fechado, com o meio vazado, e cabe num atributo style', () => {
  for (const b of B.BORDAS) {
    const s = B.svgBorda(b.id);
    assert.ok(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">') && s.endsWith('</svg>'), b.id);
    assert.equal((s.match(/<g[ >]/g) || []).length, (s.match(/<\/g>/g) || []).length, b.id + ': grupos abertos e fechados');
    assert.ok(s.includes('fill-rule="evenodd"'), b.id);
    assert.ok(!s.includes("'") && !/<script|href=|on\w+=/i.test(s), b.id);
    const u = B.urlBorda(b.id); assert.ok(u.startsWith('url("data:image/svg+xml,') && !u.includes("'"), b.id);
    assert.ok(B.htmlBorda(b.id).includes('rp-borda-' + b.id));
  }
  assert.equal(new Set(B.BORDAS.map(b => B.svgBorda(b.id))).size, 8, 'desenhos diferentes');
  assert.equal(B.svgBorda('nada'), B.svgBorda('ferro')); assert.ok(B.htmlBorda('"><x').includes('rp-borda-ferro'));
});

test('sinais: o que está ativo vira um sinal, com o que dizer ao passar o mouse', () => {
  const itens = {elixir_resistencia:{nome:'Poção de Resistência Mágica', ic:'IC', usar:{efeito:{resMagica:40}, dura:300}}, pocao_vida:{nome:'Vida', usar:{vida:60}}};
  const base = {T:100, agora:1e6, vivo:true, itens, fmtSt:(k, v) => '+' + v + ' ' + k, nomeHab:(h, i) => h + ':' + i};
  assert.deepEqual(S.sinais(base), []);
  const r = S.sinais({...base, buffHeroi:{fim:150, dur:60, txt:'Fogo +50%', cls:''}, semResist:140, atordoadoAte:101.5, protegidoAte:108,
    feridas:{bleed:{dano:7, restam:3, prox:100.4}, infection:{dano:4, restam:0, prox:100.2}}, efeitos:{elixir_resistencia:1e6 + 278000, pocao_vida:1e6 + 5000, velho:5}});
  assert.deepEqual(r.map(x => [x.id, x.tipo]), [['hab', 'bom'], ['protecao', 'bom'], ['el_elixir_resistencia', 'bom'], ['maldicao', 'ruim'], ['atordoado', 'ruim'], ['ferida_bleed', 'ruim']]);
  const [hab, , el, , , sangra] = r;
  assert.deepEqual(hab.icone, {k:'hab', h:'Mago', i:2}); assert.equal(hab.nome, 'Mago:2'); assert.deepEqual(hab.linhas, ['Fogo +50%']); assert.equal(hab.resta, 50); assert.equal(hab.dur, 60);
  assert.deepEqual(el.icone, {k:'item', ic:'IC'}); assert.deepEqual(el.linhas, ['+40 resMagica']); assert.equal(el.resta, 278); assert.equal(el.dur, 300);
  assert.ok(Math.abs(sangra.resta - 2.4) < 1e-9); assert.match(sangra.linhas[0], /7 de dano/);
  // cada efeito de habilidade aponta para a habilidade certa
  for (const [cls, h, i] of [['ouro', 'Monge', 3], ['provoca', 'Guerreiro', 1], ['cura', 'Druida', 2], ['veneno', 'Ninja', 2]])
    assert.deepEqual(S.sinais({...base, buffHeroi:{fim:120, dur:20, txt:'x', cls}})[0].icone, {k:'hab', h, i});
  assert.deepEqual(S.sinais({...base, vivo:false, semResist:140, buffHeroi:{fim:150, dur:60, txt:'x', cls:''}}), [], 'morto: sem sinais');
  assert.deepEqual(S.sinais({...base, buffHeroi:{fim:99, dur:60, txt:'x', cls:''}, semResist:100, atordoadoAte:50}), [], 'o que já acabou some');
});

test('sinais: tempo curto no ícone e por extenso na dica; ícones', () => {
  assert.equal(S.tempoCurto(278), '4m'); assert.equal(S.tempoCurto(60), '1m'); assert.equal(S.tempoCurto(59.2), '1m'); assert.equal(S.tempoCurto(58.2), '59'); assert.equal(S.tempoCurto(4.1), '5'); assert.equal(S.tempoCurto(-3), '0');
  assert.equal(S.tempoLongo(278), '4:38 min'); assert.equal(S.tempoLongo(41.3), '42 s');
  assert.match(S.htmlIcone({k:'hab', h:'Druida', i:2}), /background-position:66\.6667% 83\.3333%/);
  assert.match(S.htmlIcone({k:'hab', h:'Mago', i:0}), /background-position:0\.0000% 0\.0000%/);
  assert.equal(S.htmlIcone({k:'item', ic:'X'}, n => '<u>' + n + '</u>'), '<span class="rp-buff-ic item"><u>X</u></span>');
  for (const n of ['maldicao', 'atordoado', 'sangramento', 'infeccao', 'protecao']) { const h = S.htmlIcone({k:'svg', n}); assert.ok(h.includes('<svg viewBox="0 0 24 24"') && !h.includes('$'), n); }
});

test('títulos: abrem com o feito, só enfeite, e na rede vale só um id conhecido', () => {
  assert.equal(Ti.TITULOS.length, 14); assert.equal(new Set(Ti.TITULOS.map(t => t.id)).size, 14);
  for (const t of Ti.TITULOS) { assert.ok(t.nome && t.req && typeof t.ok === 'function', t.id); assert.match(t.id, /^[a-z_]+$/); }
  const novo = Ti.contexto({nivel:{Mago:{lv:1}}, stats:{abatidos:{Mago:0}, tipos:{}}, ouro:0}, 'Mago');
  assert.deepEqual(Ti.TITULOS.filter(t => Ti.liberado(t.id, novo)), [], 'personagem novo: nenhum');
  assert.deepEqual(Ti.contexto(null, 'Mago'), {nivel:1, tipos:{}, abatidos:0, chefes:{}, pk:0, ouro:0});
  const c = Ti.contexto({nivel:{Mago:{lv:31}, Ninja:{lv:50}}, stats:{abatidos:{Mago:1500, Ninja:600}, tipos:{Vampiro:120, Esqueleto:199}}, andares:{chefes:{1:2, 4:1}}, pvp:{pk:10}, ouro:9999}, 'Mago');
  assert.deepEqual(Ti.TITULOS.filter(t => Ti.liberado(t.id, c)).map(t => t.id), ['aventureiro', 'veterano', 'caca_vampiros', 'exterminador', 'regicida', 'algoz_conde', 'sanguinario']);
  assert.equal(Ti.liberado('conquistador', {...c, chefes:{1:1, 2:1, 3:1, 4:1, 5:1, 6:1, 7:1, 8:1}}), true);
  assert.equal(Ti.tituloAtivo('veterano', c), 'veterano'); assert.equal(Ti.tituloAtivo('lenda', c), '', 'fechado: fica sem título');
  assert.equal(Ti.tituloAtivo('', c), ''); assert.equal(Ti.tituloAtivo(undefined, c), '');
  // o que vem de outro jogador: só id conhecido vira texto
  assert.equal(Ti.nomeTitulo('caca_vampiros'), 'Caça-Vampiros');
  for (const x of ['<b>x</b>', '__proto__', 'constructor', 7, null, {}, 'Lenda de Rupterya']) { assert.equal(Ti.titulo(x), null); assert.equal(Ti.nomeTitulo(x), ''); }
});

test('jogo: ganchos no main.js', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const x of ['function rpBuffsPos()', 'rpBuffHeroi = bf;', 'setInterval(rpBuffsPos, 250)', 'rpFileira.desenhar(lista)', 'function rpBordaHud()', 'rpBordaHud();',
    '${rpBordasPerfil()}${rpTitulosPerfil()}<div class="stats">', '<div class="ret rp-quadrado">', "SAVE.borda = b.dataset.borda;",
    // títulos: escolha, próprio nome e rede (só o id)
    'function rpTitulosPerfil()', "SAVE.titulo = id;", 'RP_TITULO_LOCAL.textContent = tt', '...(rpTituloEmUso ? {tt:rpTituloEmUso} : {})', "r.titulo = rpTitulos.titulo(m.tt) ? m.tt : '';",
    // nome e vida dos outros jogadores
    'function rpTagJogador()', 'const tag = rpTagJogador(); popEl.appendChild(tag);', 'rpTagJogadorAtualizar(r);',
    // recarga das poções
    'const RP_POCAO_CD = 5;', 'if (T < rpPocaoAte && !semRecarga) {', 'rpPocaoAte = T + RP_POCAO_CD;', 'T < AUTO.proxPocao || T < rpPocaoAte', '<span class="cd"></span><span class="s"></span></button>`).join(\'\');',
    // "+" em cima das habilidades
    'function melHud() { if (typeof document !== \'undefined\') rpMelMais(); }', 'function rpMelMais()', 'melComprar(i); rpMelMais();'])
    assert.ok(s.includes(x), 'falta no main.js: ' + x);
  assert.ok(!s.includes("el.innerHTML = ids.map(id => `<span title=") && !s.includes("getElementById('rpEfeitos')"), 'a lista antiga de elixires saiu');
  assert.ok(s.includes('function rpEfeitosHud()') && s.includes('SAVE.efeitos = ef; recalcular();'), 'o fim do elixir ainda devolve os atributos');
  const css = readFileSync(new URL('../src/ui/bordas.css', import.meta.url), 'utf8');
  assert.ok(css.includes('#rpBuffs{position:fixed') && css.includes('#retrato.rp-quadrado') && css.includes('#rpBuffDica'));
  assert.ok(!s.includes("b.addEventListener('click', () => abrirInv('habilidades'))"), 'o aviso de ponto não abre mais a aba Habilidades');
  assert.ok(!s.includes("tag.innerHTML = '<span></span><i><u></u></i>'"), 'a tag antiga (nome em cima da barra) saiu');
  const tags = readFileSync(new URL('../src/ui/tags.css', import.meta.url), 'utf8');
  assert.ok(tags.includes('#pops .rp-tagj') && tags.includes('.rp-tagj.inimigo .fi') && tags.includes('#rpMelMais button') && tags.includes('#nomeLocal em'));
  assert.ok(readFileSync(new URL('../src/pvp/pvp.js', import.meta.url), 'utf8').includes("tg.classList.toggle('inimigo'"));
  // toque: a habilidade fechada continua no lugar (position:relative jogava o botão para fora da tela)
  assert.ok(!/\.tb\.bloq:has\(\.rp-mobile-lock\)\{[^}]*position:relative/.test(readFileSync(new URL('../public/mana-cadeados.css', import.meta.url), 'utf8')));
  // o ícone da poção na barra: tamanho explícito (com largura automática o Chrome novo encolhia até sumir)
  assert.match(readFileSync(new URL('../public/hud-full-icons.css', import.meta.url), 'utf8'), /\.hab\.pocao>\.ic\{[^}]*width:84%!important;height:84%!important/);
});
