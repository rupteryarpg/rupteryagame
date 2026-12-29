'use strict'
// A barra ‹ 2/3 › do celular (passa.js) e o dedo em cima de um item da mochila (armory.js → cellEvents), com uma página de mentira: cada nó tem altura, e quem rola tem uma janela.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm')
const BARRA = 49
class No {
  constructor(tag = 'div', o = {}) { this.tag = tag; this.children = []; this.parentNode = null; this.style = {}; this.hidden = false; this.disabled = false; this.at = {}; this.ouve = {}; this.textContent = ''; this.classes = new Set(); this.h = 0; this.col = 1; this.pos = 'static'; this.scrollTop_ = 0; Object.assign(this, o) }
  get className() { return [...this.classes].join(' ') } set className(v) { this.classes = new Set(v.split(' ').filter(Boolean)) }
  get classList() { const c = this.classes; return { add: x => c.add(x), remove: x => c.delete(x), contains: x => c.has(x), toggle: (x, on) => { on ? c.add(x) : c.delete(x) } } }
  setAttribute(k, v) { this.at[k] = v } addEventListener(t, f, o) { (this.ouve[t] ??= []).push([f, o]) } dispara(t, e = {}) { for (const [f] of this.ouve[t] || []) f(e) }
  append(...n) { for (const x of n) { x.remove(); x.parentNode = this; this.children.push(x) } this.mudou?.() } remove() { const p = this.parentNode; if (p) { p.children.splice(p.children.indexOf(this), 1); this.parentNode = null; p.mudou?.() } }
  after(n) { n.remove(); const p = this.parentNode; n.parentNode = p; p.children.splice(p.children.indexOf(this) + 1, 0, n) } replaceChildren(...n) { for (const c of this.children) c.parentNode = null; this.children = []; this.prende(); this.append(...n) }
  get firstElementChild() { return this.children[0] || null } get lastElementChild() { return this.children.at(-1) || null } get childElementCount() { return this.children.length }
  get nextElementSibling() { return this.vizinho(1) } get previousElementSibling() { return this.vizinho(-1) } vizinho(d) { const p = this.parentNode; return p?.children[p.children.indexOf(this) + d] || null }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return !!n.raiz }
  // Colunas iguais: a fileira tem a altura do maior; `vao` entre fileiras. A barra escondida não ocupa nada.
  arruma() { const v = this.children.filter(c => !(c.classes.has('rp-passa') && c.hidden)); let y = 0; for (let i = 0; i < v.length; i += this.col) { const l = v.slice(i, i + this.col), a = Math.max(...l.map(c => c.alto())); for (const c of l) c.y = y; y += a + (this.vao || 0) } return Math.max(0, y - (v.length ? this.vao || 0 : 0)) }
  alto() { if (this.classes.has('rp-passa')) return this.hidden ? 0 : BARRA; return this.janela ? this.clientHeight : this.children.length ? this.arruma() : this.h }
  get offsetHeight() { return this.alto() } get scrollHeight() { return Math.max(this.clientHeight, this.arruma()) }
  get clientHeight() { const b = this.nextElementSibling; return this.janela - (this.divide && b?.classes.has('rp-passa') && !b.hidden ? BARRA : 0) } get clientWidth() { return 150 } get clientTop() { return 0 }
  prende() { if (this.janela) this.scrollTop_ = Math.max(0, Math.min(this.scrollTop_, this.scrollHeight - this.clientHeight)) }
  get scrollTop() { this.prende(); return this.scrollTop_ } set scrollTop(v) { this.scrollTop_ = v; this.prende() }
  getBoundingClientRect() { let top = 0; for (let n = this; n.parentNode; n = n.parentNode) { n.parentNode.arruma(); top += (n.y || 0) - (n.parentNode.janela ? n.parentNode.scrollTop : 0) } const height = this.alto() * (this.zoom || 1); return { top, height, left: 0, width: 150 } }
}
const corpo = new No('body', { raiz: true }); corpo.className = 'rp-touch'
const vigias = new Map()
const cx = vm.createContext({ window: {}, WeakMap, Set, Math, document: { body: corpo, createElement: t => new No(t) }, requestAnimationFrame: f => f(),
  ResizeObserver: class { observe() {} }, MutationObserver: class { constructor(f) { this.f = f } observe(e) { vigias.set(e, this.f) } takeRecords() {} },
  getComputedStyle: n => ({ position: n.classes.has('pa-dentro') ? 'sticky' : n.pos, overflowY: n.solto ? 'visible' : 'auto', paddingRight: '0px', paddingBottom: '0px', paddingLeft: '0px' }) })
vm.runInContext(fs.readFileSync('passa.js', 'utf8'), cx)
const P = cx.window.RPPassa, avisa = e => vigias.get(e)?.(), nos = (n, h) => Array.from({ length: n }, () => new No('button', { h }))
function monta(e, itens, o) { corpo.append(e); P.liga(e, o); e.append(...itens); avisa(e); const b = o?.dentro ? e.children.find(c => c.classes.has('rp-passa')) : e.nextElementSibling; return { e, b, volta: b?.children[0], onde: b?.children[1], vai: b?.children[2], toca(x) { if (!x.disabled) x.onclick({ stopPropagation() {} }) } } }
const inteiras = (e, l, pe = 0) => l.filter(n => { const y = n.getBoundingClientRect().top; const h = n.alto(); const t = e.getBoundingClientRect().top; return y >= t - 1 && y + h <= t + e.clientHeight - pe + 4 })
function percorre(t, l, pe) { // do começo ao fim: todo item aparece inteiro em alguma página, e o ‹ traz de volta
  const vistos = new Set(), paginas = []; for (let n = 0; n < 200; n++) { inteiras(t.e, l, pe).forEach(x => vistos.add(x)); paginas.push(t.onde.textContent); if (t.vai.disabled) break; t.toca(t.vai) }
  assert.equal(vistos.size, l.length, 'Algum item nunca aparece inteiro'); assert.equal(new Set(paginas).size, paginas.length); const [a, b] = paginas.at(-1).split('/'); assert.equal(a, b)
  for (let n = 0; n < 200 && !t.volta.disabled; n++) t.toca(t.volta); assert.equal(t.e.scrollTop, 0); assert.equal(t.onde.textContent, '1/' + b); return paginas.length
}
// Mochila: 5 por fileira, quatro fileiras à vista. De 60 a 120 casas; com 20 ou menos não há barra.
for (const [casas, quer] of [[60, 3], [80, 4], [120, 6]]) { const l = nos(casas, 26), t = monta(new No('div', { janela: 112, col: 5, vao: 2 }), l); assert.equal(percorre(t, l), quer, casas + ' casas') }
{ const t = monta(new No('div', { janela: 112, col: 5, vao: 2 }), nos(20, 26)); assert(t.b?.classes.has('rp-passa') !== true || t.b.hidden, 'Tudo cabe: sem barra') }
// Quem divide a altura com a barra: cabe sem ela, então ela não aparece, nem quando a lista é medida de novo.
{ const e = new No('div', { janela: 300, divide: true }), t = monta(e, nos(6, 50)); for (let n = 0; n < 5; n++) { avisa(e); assert(!e.classes.has('rp-passando')) } e.append(...nos(1, 50)); avisa(e); assert(e.classes.has('rp-passando')); assert.equal(e.clientHeight, 300 - BARRA); for (let n = 0; n < 5; n++) { avisa(e); assert(e.classes.has('rp-passando')) } e.children[0].remove(); avisa(e); assert(!e.classes.has('rp-passando')); void t }
// O item que chega ou sai muda a conta das páginas sem tirar a pessoa do lugar.
{ const e = new No('div', { janela: 112, col: 5, vao: 2 }), t = monta(e, nos(60, 26)); t.toca(t.vai); const y = e.scrollTop; assert(y > 0); assert.equal(t.onde.textContent, '2/3'); e.append(...nos(20, 26)); avisa(e); assert.equal(e.scrollTop, y); assert.equal(t.onde.textContent, '2/4') }
// O dedo que rola também muda o número, e o › segue da fileira onde ele parou.
{ const e = new No('div', { janela: 112, col: 5, vao: 2 }), t = monta(e, nos(60, 26)); e.scrollTop = 9999; e.dispara('scroll'); assert.equal(t.onde.textContent, '3/3'); assert(t.vai.disabled && !t.volta.disabled) }
// Grupos com título grudado (venda, loja, filtro): a primeira fileira da página não fica embaixo do título.
{ const grupos = [], l = []; for (let g = 0; g < 3; g++) { const s = new No('section'), k = new No('div', { col: 6, vao: 5 }), c = nos(40, 46); l.push(...c); k.append(...c); s.append(new No('h4', { h: 32, pos: 'sticky' }), k); grupos.push(s) }
  const e = new No('div', { janela: 330 }), t = monta(e, grupos); percorre(t, l); t.toca(t.vai); const topo = Math.min(...inteiras(e, l).map(n => n.getBoundingClientRect().top)); assert(topo >= e.getBoundingClientRect().top + 32, 'Fileira embaixo do título') }
// Barra grudada dentro: a janela que se redesenha leva a barra junto, e no fim da lista a pessoa continua no fim.
{ const e = new No('aside', { janela: 260, col: 1 }), k = new No('div', { col: 5, vao: 5 }), l = nos(60, 46); k.append(...l); const t = monta(e, [k], { dentro: true }); percorre(t, l, BARRA); while (!t.vai.disabled) t.toca(t.vai); const y = e.scrollTop
  const k2 = new No('div', { col: 5, vao: 5 }); k2.append(...nos(60, 46)); const guarda = e.scrollTop; e.replaceChildren(k2); e.scrollTop = guarda; avisa(e); assert.equal(e.lastElementChild, t.b); assert.equal(e.scrollTop, y); assert.equal(e.children.filter(c => c.classes.has('rp-passa')).length, 1) }
// Fora do celular, na outra tela da mesma janela e no que não rola: nada.
{ const e = new No('div', { janela: 112, col: 5 }), t = monta(e, nos(60, 26)); corpo.classes.delete('rp-touch'); avisa(e); assert(t.b.hidden && !e.classes.has('rp-passando')); corpo.classes.add('rp-touch'); avisa(e); assert(!t.b.hidden) }
{ let sim = false; const e = new No('div', { janela: 112, col: 5 }); monta(e, nos(60, 26), { dentro: true, se: () => sim }); assert(!e.classes.has('rp-passando')); sim = true; avisa(e); assert(e.classes.has('rp-passando')) }
{ const e = new No('div', { janela: 112, col: 5, solto: true }); monta(e, nos(60, 26)); assert(!e.classes.has('rp-passando')) }

// O dedo no item: para baixo rola, de lado ou depois de segurar o item vem junto; toque simples continua sendo o clique. O mouse e as peças vestidas não mudam.
const fonte = fs.readFileSync('armory.js', 'utf8'), ini = fonte.indexOf('let segurando=false;'), fim = fonte.indexOf('const rankOf=i=>'); assert(ini > 0 && fim > ini)
function dedo(tipo, payload = { uid: 7, item: { id: 'x' } }) {
  let hora = 0; const tempos = new Map(), camada = new No(), engole = { n: 0 }
  const c = vm.createContext({ Math, Number, setTimeout: (f, ms) => { tempos.set(++hora, f); return hora }, clearTimeout: n => tempos.delete(n), RPPassa: { liga: e => e }, pending: false, dragging: false, main: 'base', bins: [], layer: camada, tip: {}, frame: () => new No('span'),
    document: { elementFromPoint: () => null }, suppressClick: () => { engole.n++ }, raw: () => null })
  vm.runInContext(fonte.slice(ini, fim) + ';this.faz={cellEvents,rolaMochila}', c)
  const b = new No('button'), grade = new No(); b.setPointerCapture = () => {}; c.faz.rolaMochila(grade); c.faz.cellEvents(b, payload); const [[move, op]] = grade.ouve.touchmove; assert.equal(op.passive, false)
  b.onpointerdown({ isPrimary: true, button: 0, pointerType: tipo, pointerId: 1, clientX: 50, clientY: 50 })
  return { segura: () => { for (const f of tempos.values()) f(); tempos.clear() }, vai: (x, y) => b.onpointermove?.({ clientX: x, clientY: y }), solta: () => b.onpointerup?.({ preventDefault() {} }), cancela: () => b.onlostpointercapture?.(), pegou: () => camada.children.length === 1, engole, barrou: () => { let n = 0; move({ cancelable: true, preventDefault: () => n++ }); return n === 1 }, b }
}
{ const t = dedo('touch'); t.vai(52, 80); assert(!t.pegou(), 'Para baixo não pega o item'); assert(!t.barrou(), 'E a lista rola'); t.cancela(); assert.equal(t.engole.n, 0) }
{ const t = dedo('touch'); t.vai(80, 52); assert(t.pegou(), 'De lado pega o item'); assert(t.barrou()); t.solta(); assert(!t.pegou()); assert(!t.barrou()); assert.equal(t.engole.n, 1) }
{ const t = dedo('touch'); t.segura(); assert(t.b.classes.has('rw-pego')); assert(t.barrou(), 'Segurando, a lista fica parada'); t.vai(51, 90); assert(t.pegou(), 'Segurou e desceu: pega'); t.solta(); assert(!t.b.classes.has('rw-pego')) }
{ const t = dedo('touch'); t.vai(52, 53); t.solta(); assert.equal(t.engole.n, 0, 'Toque simples: o clique passa') }
{ const t = dedo('touch'); t.segura(); t.solta(); assert.equal(t.engole.n, 0, 'Segurou sem mexer: o clique passa'); assert(!t.barrou()) }
{ const t = dedo('mouse'); t.vai(50, 80); assert(t.pegou(), 'O mouse pega em qualquer direção') }
{ const t = dedo('touch', { slot: 'helmet', item: { id: 'x' } }); t.vai(50, 80); assert(t.pegou(), 'Peça vestida: como antes') }
// Quem ganhou a barra, para nenhuma tela perder em silêncio.
const usa = Object.entries({ 'armory.js': 2, 'depot.js': 1, 'vender.js': 1, 'loja.js': 1, 'trancada.js': 1, 'filtro-caca.js': 1, 'cadeados.js': 1, 'casa.js': 1, 'oficios.js': 2, 'encantadora.js': 1, 'joias.js': 1, 'game.js': 3, 'pets.js': 1, 'caderno.js': 1, 'wiki.js': 1, 'ranking.js': 1, 'salas.js': 1 })
for (const [f, n] of usa) assert.equal(fs.readFileSync(f, 'utf8').match(/RPPassa\??\.liga\(/g)?.length, n, f)
console.log('Passa OK · barra ‹ › em ' + usa.length + ' arquivos de tela, páginas por fileira inteira, dedo na mochila')
