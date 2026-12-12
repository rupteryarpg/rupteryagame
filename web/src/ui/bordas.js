// Bordas do retrato: a moldura quadrada em volta do rosto do herói (painel de combate e aba Perfil). Cada borda é um
// desenho em SVG feito aqui mesmo (sem imagem para baixar). As de metal abrem com o nível do herói em jogo; as duas
// de troféu abrem derrotando o chefe. A escolha fica no save (SAVE.borda); sem escolha, vale a melhor de nível.
export const BORDAS = Object.freeze([
  {id:'ferro', nome:'Ferro', req:'Nível 1', nivel:1},
  {id:'bronze', nome:'Bronze', req:'Nível 10', nivel:10},
  {id:'prata', nome:'Prata', req:'Nível 20', nivel:20},
  {id:'ouro', nome:'Ouro', req:'Nível 30', nivel:30},
  {id:'rubi', nome:'Rubi', req:'Nível 40', nivel:40},
  {id:'lenda', nome:'Lenda', req:'Nível 50', nivel:50},
  {id:'vampiro', nome:'Caça-Vampiros', req:'Derrote o Conde Vampiro (4º andar)', chefe:4},
  {id:'lich', nome:'Coroa do Lich', req:'Derrote o Lich (8º andar)', chefe:8},
].map(b => Object.freeze(b)));
const POR_ID = Object.fromEntries(BORDAS.map(b => [b.id, b]));
export const borda = id => POR_ID[id] || null;
// ctx = {nivel do herói em jogo, chefes:{andar: vezes derrotado}}
export function liberada(id, ctx) {
  const b = POR_ID[id]; if (!b) return false;
  return b.chefe ? ((ctx?.chefes?.[b.chefe] || 0) > 0) : (Number(ctx?.nivel) || 1) >= b.nivel;
}
// a borda em uso: a escolhida, se está liberada; senão a melhor borda de nível
export function bordaAtiva(escolha, ctx) {
  if (escolha && liberada(escolha, ctx)) return escolha;
  let melhor = 'ferro';
  for (const b of BORDAS) if (!b.chefe && liberada(b.id, ctx)) melhor = b.id;
  return melhor;
}

// ------------------------------------------------------------------ desenho
// Caixa 120 × 120: o retrato ocupa de 10 a 110 (a borda passa 10% para fora de cada lado). A faixa vai de 4 a 116 por
// fora e de 13 a 107 por dentro; os enfeites podem usar a caixa toda.
const FAIXA = 'M17 4h86a13 13 0 0 1 13 13v86a13 13 0 0 1-13 13H17a13 13 0 0 1-13-13V17a13 13 0 0 1 13-13zM21 13h78a8 8 0 0 1 8 8v78a8 8 0 0 1-8 8H21a8 8 0 0 1-8-8V21a8 8 0 0 1 8-8z';
const cantos = desenho => [0, 1, 2, 3].map(k => `<g transform="rotate(${k * 90} 60 60)">${desenho}</g>`).join('');
const lados = desenho => cantos(desenho);   // o mesmo giro serve para o meio de cada lado
function moldura({a, b, c, luz, sombra, dentro = sombra, extra = '', defs = ''}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>${defs}</defs>`
    + `<path fill="url(#g)" fill-rule="evenodd" d="${FAIXA}"/>`
    + `<rect x="4" y="4" width="112" height="112" rx="13" fill="none" stroke="${sombra}" stroke-width="1.6"/>`
    + `<rect x="13" y="13" width="94" height="94" rx="8" fill="none" stroke="${dentro}" stroke-width="1.6"/>`
    + `<rect x="7.4" y="7.4" width="105.2" height="105.2" rx="10.6" fill="none" stroke="${luz}" stroke-width="1" opacity=".75"/>`
    + extra + '</svg>';
}
const gema = (id, clara, cor, escura) => `<radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${clara}"/><stop offset=".45" stop-color="${cor}"/><stop offset="1" stop-color="${escura}"/></radialGradient>`;
const losango = (x, y, r, fill, stroke, w = 1.3) => `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
const DESENHOS = {
  ferro:() => moldura({a:'#9aa1ad', b:'#5b616c', c:'#2c3037', luz:'#c9d0da', sombra:'#14171b',
    extra:cantos('<circle cx="10.5" cy="10.5" r="2.7" fill="#aab1bc" stroke="#16191d" stroke-width="1"/><circle cx="9.8" cy="9.8" r=".9" fill="#e6ebf2"/>')
      + lados('<circle cx="60" cy="8.5" r="1.9" fill="#8d949f" stroke="#16191d" stroke-width=".9"/>')}),
  bronze:() => moldura({a:'#f0c08a', b:'#b0753f', c:'#5c391c', luz:'#ffe0b4', sombra:'#2a1608',
    extra:cantos('<path d="M2.6 30V16A13.4 13.4 0 0 1 16 2.6H30L23.5 10.5H18.5A8 8 0 0 0 10.5 18.5V23.5Z" fill="#8a5628" stroke="#2a1608" stroke-width="1.2" stroke-linejoin="round"/>'
      + '<path d="M5 26V16.5A11.5 11.5 0 0 1 16.5 5H26" fill="none" stroke="#f5cf9c" stroke-width=".9" opacity=".8"/><circle cx="10.6" cy="10.6" r="2.4" fill="#f0c08a" stroke="#2a1608" stroke-width="1"/>')}),
  prata:() => moldura({a:'#ffffff', b:'#b7c0ce', c:'#667080', luz:'#ffffff', sombra:'#2c333e', defs:gema('p', '#ffffff', '#cfe0ff', '#6f86b8'),
    extra:cantos(losango(11, 11, 8.5, 'url(#p)', '#2c333e') + '<path d="M11 5.2L16.8 11L11 16.8" fill="none" stroke="#ffffff" stroke-width=".8" opacity=".7"/>')
      + lados(losango(60, 8.5, 4, '#eef3fb', '#2c333e', 1) + '<path d="M46 8.5H54M66 8.5H74" stroke="#4a5361" stroke-width="1" stroke-linecap="round"/>')}),
  ouro:() => moldura({a:'#fff2b8', b:'#e2b34c', c:'#86591a', luz:'#fffadf', sombra:'#3a2408',
    extra:cantos('<path d="M1.5 1.5L27 6.5Q17 9.5 14.5 14.5Q9.5 17 6.5 27Z" fill="#f6d36e" stroke="#3a2408" stroke-width="1.2" stroke-linejoin="round"/>'
      + '<path d="M4.5 4.5L20 8.2M4.5 4.5L8.2 20" stroke="#fff6cf" stroke-width=".9" stroke-linecap="round" opacity=".85"/><circle cx="12.2" cy="12.2" r="2.6" fill="#fff6cf" stroke="#3a2408" stroke-width="1"/>')
      + lados('<path d="M52 8.5L60 4.2L68 8.5L60 12.8Z" fill="#ffe89a" stroke="#3a2408" stroke-width="1" stroke-linejoin="round"/><circle cx="60" cy="8.5" r="1.5" fill="#fffbe6"/>')}),
  rubi:() => moldura({a:'#ffe9a0', b:'#d9a13a', c:'#7a4c12', luz:'#fff6cf', sombra:'#34200a', dentro:'#7a0c1c', defs:gema('r', '#ffd0d0', '#e0182f', '#5c0010'),
    extra:'<rect x="14.6" y="14.6" width="90.8" height="90.8" rx="6.8" fill="none" stroke="#ff4a5c" stroke-width="1.2" opacity=".55"/>'
      + cantos(losango(11, 11, 9.5, 'url(#r)', '#ffe9a0', 1.5) + '<path d="M11 4.5L7 11L11 17.5" fill="none" stroke="#ffffff" stroke-width=".8" opacity=".55"/>')
      + '<path d="M50 9L54 2.5H66L70 9L66 15.5H54Z" fill="#f2cf70" stroke="#34200a" stroke-width="1.2" stroke-linejoin="round"/><path d="M53.5 9L56 5H64L66.5 9L64 13H56Z" fill="url(#r)" stroke="#5c0010" stroke-width=".8"/>'
      + [1, 2, 3].map(k => `<g transform="rotate(${k * 90} 60 60)">${losango(60, 8.5, 3.6, 'url(#r)', '#ffe9a0', 1)}</g>`).join('')}),
  lenda:() => moldura({a:'#fff3bd', b:'#e6b550', c:'#7d5218', luz:'#fffbe2', sombra:'#2e1c08', dentro:'#4a1c7a', defs:gema('a', '#f3dcff', '#a44bff', '#3c0f78'),
    extra:'<rect x="14.6" y="14.6" width="90.8" height="90.8" rx="6.8" fill="none" stroke="#c98bff" stroke-width="1.3" opacity=".7"/>'
      + cantos(losango(11, 11, 9, 'url(#a)', '#fff3bd', 1.5)).replace(/^<g transform="rotate\(0 60 60\)">.*?<\/g>/, '').replace(/<g transform="rotate\(90 60 60\)">.*?<\/g>/, '')
      + '<path d="M2 24L6 7L1.5 1.5L16 9L24 2L22 12.5Q13 13 12.5 22Z" fill="#f6d36e" stroke="#2e1c08" stroke-width="1.2" stroke-linejoin="round"/>'
      + '<g transform="matrix(-1 0 0 1 120 0)"><path d="M2 24L6 7L1.5 1.5L16 9L24 2L22 12.5Q13 13 12.5 22Z" fill="#f6d36e" stroke="#2e1c08" stroke-width="1.2" stroke-linejoin="round"/></g>'
      + '<path d="M43 14.5L40.5 2.5L50 8L60 .8L70 8L79.5 2.5L77 14.5Z" fill="#ffe07a" stroke="#2e1c08" stroke-width="1.3" stroke-linejoin="round"/><path d="M45.5 12.2H74.5" stroke="#fffbe2" stroke-width=".9" opacity=".8"/>'
      + losango(60, 8.2, 3.6, 'url(#a)', '#2e1c08', .9) + '<circle cx="48.5" cy="9.6" r="1.5" fill="#f3dcff" stroke="#2e1c08" stroke-width=".7"/><circle cx="71.5" cy="9.6" r="1.5" fill="#f3dcff" stroke="#2e1c08" stroke-width=".7"/>'
      + [1, 2, 3].map(k => `<g transform="rotate(${k * 90} 60 60)">${losango(60, 8.5, 3.4, 'url(#a)', '#fff3bd', 1)}</g>`).join('')}),
  vampiro:() => moldura({a:'#f4f6fb', b:'#9aa4b4', c:'#454d5b', luz:'#ffffff', sombra:'#191d24', dentro:'#6a0a18', defs:gema('s', '#ff9aa4', '#b3122a', '#44040c'),
    extra:'<rect x="14.6" y="14.6" width="90.8" height="90.8" rx="6.8" fill="none" stroke="#e0283c" stroke-width="1.2" opacity=".6"/>'
      + ['', 'matrix(-1 0 0 1 120 0)'].map(t => `<g transform="${t}"><path d="M1.5 1.5L30 5.5Q23.5 8 22.5 13Q17 11.5 15.5 16.5Q10.5 15.5 9.5 21.5Q6 22 4 30Z" fill="#8e1020" stroke="#30040a" stroke-width="1.2" stroke-linejoin="round"/>`
        + '<path d="M4 4L22.5 13M4 4L15.5 16.5M4 4L9.5 21.5" stroke="#d2475a" stroke-width=".8" opacity=".8"/></g>').join('')
      + ['', 'matrix(-1 0 0 1 120 0)'].map(t => `<g transform="${t}">${losango(11, 109, 7.5, 'url(#s)', '#f4f6fb', 1.4)}</g>`).join('')
      + '<path d="M49.5 12.5L53.2 26L57 12.5ZM63 12.5L66.8 26L70.5 12.5Z" fill="#fbf6e6" stroke="#30040a" stroke-width="1" stroke-linejoin="round"/><circle cx="66.8" cy="28.2" r="1.7" fill="#d21a30"/>'
      + losango(60, 8.3, 4.2, 'url(#s)', '#f4f6fb', 1.1)}),
  lich:() => moldura({a:'#f4eed8', b:'#b3a882', c:'#4f4934', luz:'#fffdf0', sombra:'#1b1a12', dentro:'#0f4a2a', defs:gema('v', '#eafff0', '#3fe28a', '#0a5a2e'),
    extra:'<rect x="14.6" y="14.6" width="90.8" height="90.8" rx="6.8" fill="none" stroke="#5dff9a" stroke-width="1.3" opacity=".65"/>'
      + cantos(losango(11, 11, 8.5, 'url(#v)', '#f4eed8', 1.4)).replace(/^<g transform="rotate\(0 60 60\)">.*?<\/g>/, '').replace(/<g transform="rotate\(90 60 60\)">.*?<\/g>/, '')
      + ['', 'matrix(-1 0 0 1 120 0)'].map(t => `<g transform="${t}"><path d="M3 9A4 4 0 0 1 9 3L22 14.5A3.2 3.2 0 0 1 14.5 22Z" fill="#efe6c8" stroke="#1b1a12" stroke-width="1.2" stroke-linejoin="round"/><circle cx="4.6" cy="9.4" r="3" fill="#efe6c8" stroke="#1b1a12" stroke-width="1"/><circle cx="9.4" cy="4.6" r="3" fill="#efe6c8" stroke="#1b1a12" stroke-width="1"/></g>`).join('')
      + '<path d="M50.5 9.2A9.5 8.6 0 0 1 69.5 9.2Q69.5 13 66.2 14.4V18.6H53.8V14.4Q50.5 13 50.5 9.2Z" fill="#f4eed8" stroke="#1b1a12" stroke-width="1.3" stroke-linejoin="round"/>'
      + '<circle cx="56.3" cy="9.4" r="2.5" fill="#0c2a18"/><circle cx="63.7" cy="9.4" r="2.5" fill="#0c2a18"/><circle cx="56.3" cy="9.4" r="1.3" fill="#5dff9a"/><circle cx="63.7" cy="9.4" r="1.3" fill="#5dff9a"/>'
      + '<path d="M60 11.8L58.8 14H61.2ZM57 15.2V18.4M60 15.2V18.4M63 15.2V18.4" stroke="#1b1a12" stroke-width=".9" fill="#1b1a12"/>'
      + [1, 2, 3].map(k => `<g transform="rotate(${k * 90} 60 60)">${losango(60, 8.5, 3.4, 'url(#v)', '#f4eed8', 1)}</g>`).join('')}),
};
const SVG = {}, URL_ = {};
export function svgBorda(id) { const k = DESENHOS[id] ? id : 'ferro'; return SVG[k] ||= DESENHOS[k](); }
export function urlBorda(id) { const k = DESENHOS[id] ? id : 'ferro'; return URL_[k] ||= `url("data:image/svg+xml,${encodeURIComponent(svgBorda(k))}")`; }
// a moldura por cima de um retrato quadrado (o elemento pai precisa de position:relative)
export function htmlBorda(id) { const k = DESENHOS[id] ? id : 'ferro'; return `<i class="rp-borda rp-borda-${k}" style='background-image:${urlBorda(k)}'></i>`; }
