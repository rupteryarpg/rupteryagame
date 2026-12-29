'use strict'
// O × das janelas no celular (toque.js): com outro dedo na tela, ao lado do botão, com o dedo escorregando e no segundo toque apressado.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm')
const fonte = fs.readFileSync('toque.js', 'utf8')

function tela() {
  const ouve = {}, alvo = (nome, pai, caixa, serve) => ({ nome, pai, cliques: 0, isConnected: true, disabled: false,
    matches: s => serve.some(c => s.split(',').includes(c)),
    closest(s) { for (let e = this; e; e = e.pai) if (e.matches(s)) return e; return null },
    querySelector(s) { return this.filhos?.find(f => f.matches(s)) || null },
    getBoundingClientRect: () => ({ left: caixa[0], top: caixa[1], right: caixa[2], bottom: caixa[3], width: caixa[2] - caixa[0] }),
    click() { this.cliques++ } })
  const cab = alvo('título', null, [0, 0, 300, 50], ['header']), x = alvo('×', cab, [250, 5, 290, 45], ['button', '.rw-x']), menos = alvo('−', cab, [210, 10, 240, 40], ['button']), mapa = alvo('mapa', null, [0, 60, 300, 600], ['canvas'])
  cab.filhos = [menos, x]
  let agora = 1000
  const cx = { addEventListener: (t, f) => (ouve[t] ??= []).push(f), performance: { now: () => agora }, Math, Map }
  vm.runInNewContext(fonte + ';this.RPToque=RPToque', cx)
  const manda = (t, e) => { e.preventDefault = () => { e.barrado = true }; e.stopImmediatePropagation = () => { e.engolido = true }; for (const f of ouve[t] || []) f(e); return e }
  const dedo = (t, id, target, X, Y) => manda(t, { cancelable: true, changedTouches: [{ identifier: id, target, clientX: X, clientY: Y }] })
  return { cab, x, menos, mapa, manda, dedo, RPToque: cx.RPToque, passa: ms => { agora += ms }, toca(target, X, Y, dx = 0) { dedo('touchstart', 7, target, X, Y); return dedo('touchend', 7, target, X + dx, Y) } }
}
let t = tela()
let fim = t.toca(t.x, 270, 25)
assert.equal(t.x.cliques, 1, 'O toque no × fecha'); assert(fim.barrado, 'O clique do navegador não vem depois do toque')
t = tela(); t.dedo('touchstart', 1, t.mapa, 50, 500); t.toca(t.x, 270, 25)
assert.equal(t.x.cliques, 1, 'Com o polegar no analógico, o × fecha')
t.dedo('touchend', 1, t.mapa, 50, 500); assert.equal(t.x.cliques, 1, 'O outro dedo não fecha nada')
t = tela(); t.toca(t.x, 285, 25, 25); assert.equal(t.x.cliques, 1, 'O dedo pode sair um pouco do ×')
t = tela(); t.toca(t.x, 270, 25, 90); assert.equal(t.x.cliques, 0, 'Arrastar o dedo para longe desiste')
t = tela(); t.toca(t.cab, 245, 25); assert.equal(t.x.cliques, 1, 'No título, ao lado do ×, fecha')
t = tela(); assert(!t.toca(t.cab, 120, 25).barrado); assert.equal(t.x.cliques, 0, 'No meio do título não fecha')
t = tela(); assert(!t.toca(t.menos, 239, 25).barrado); assert.equal(t.x.cliques, 0, 'O − continua sendo o −')
t = tela(); t.dedo('touchstart', 7, t.x, 270, 25); t.dedo('touchcancel', 7, t.x, 270, 25); t.dedo('touchend', 7, t.x, 270, 25); assert.equal(t.x.cliques, 0, 'Toque cancelado não fecha')
t = tela(); t.x.disabled = true; t.toca(t.x, 270, 25); assert.equal(t.x.cliques, 0)
// O arrasto da janela não começa ao lado do ×, e o mouse arrasta como sempre.
t = tela(); assert(t.RPToque.perto({ pointerType: 'touch', target: t.cab, clientX: 245, clientY: 25 })); assert(!t.RPToque.perto({ pointerType: 'touch', target: t.cab, clientX: 120, clientY: 25 })); assert(!t.RPToque.perto({ pointerType: 'mouse', target: t.cab, clientX: 245, clientY: 25 }))
t.manda('pointerdown', { pointerType: 'touch' }); assert.equal(t.RPToque.dedo(), true); t.manda('pointerdown', { pointerType: 'mouse' }); assert.equal(t.RPToque.dedo(), false)
// Segundo toque apressado: o que estava embaixo da janela não é apertado; longe dali, ou depois, é.
t = tela(); t.toca(t.x, 270, 25); const clique = (X, Y) => !!t.manda('click', { isTrusted: true, clientX: X, clientY: Y }).engolido
t.passa(150); assert(clique(272, 28)); assert(!clique(80, 400)); t.passa(400); assert(!clique(272, 28))

// Todo × do jogo tem de estar na lista de toque.js: janela nova com outro nome de botão volta a falhar com o dedo no analógico.
const lista = fonte.match(/FECHA='([^']+)'/)[1]
for (const f of fs.readdirSync('.').filter(f => /\.js$/.test(f) && !/^(sprites|lateral-arte|idioma|audio)/.test(f))) for (const [tag] of fs.readFileSync(f, 'utf8').matchAll(/<button[^>]*aria-label="Fechar[^>]*>/g)) {
  const id = tag.match(/ id="([^"]+)"/)?.[1]
  assert(/data-fechar|data-back/.test(tag) || id && lista.includes('#' + id) || f === 'hunt.js' || f === 'inventory.js', f + ': ponha o botão de fechar em FECHA (toque.js): ' + tag)
}
const armory = fs.readFileSync('armory.js', 'utf8')
assert(armory.indexOf('// @include toque.js') > 0 && armory.includes('RPToque.perto(e)'), 'A janela consulta toque.js antes de arrastar')
console.log('Toque: × das janelas no celular ok')
