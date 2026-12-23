'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const read = f => fs.readFileSync(f, 'utf8')
const json = f => JSON.parse(read(f))
// O mundo: a ordem de mundo.json é a dos andares no servidor. Cada mapa tem a sua zona em lateral.js, com vagas em chão livre e índices só dele.
const ids = new Set()
const mundo = json('mundo.json')
assert.equal(mundo.length, json('dungeon.json').area, 'As dungeons começam logo depois do último andar de mundo.json')
assert.equal(new Set(mundo.map(m => m.key)).size, mundo.length, 'Andar repetido')
const noNavegador = { LATERAL_ARTE: {}, document: {}, window: {}, Image: class {}, console }
require('node:vm').runInNewContext(read('lateral.js') + ';this.Lateral=Lateral', noNavegador)
const { zonas, solido, linhas } = noNavegador.Lateral
for (const [andar, m] of mundo.entries()) {
  if (m.key === 'vago' + andar) { assert(!zonas[m.key], 'Andar vago com mapa: ' + m.key); continue }
  const z = zonas[m.key], chao = solido(m.key)
  assert(z && m.name && m.floor, 'Andar sem mapa: ' + m.key)
  assert.equal(chao.length, 64 * 48)
  const livre = (x, y) => chao[y * 64 + x] === '0'
  assert(livre(...z.chegada), m.key + ': chegada na parede')
  for (const q of z.passagens || []) for (let i = 0; i < linhas; i++) assert(livre(q.x, q.y0 + i) && livre(...q.para), m.key + ': passagem na parede')
  for (const [n, v] of (z.vagas || []).entries()) {
    assert(livre(v.x, v.y) && v.k.startsWith('rpg_') && v.seconds > 0, m.key + ' ' + JSON.stringify(v))
    assert(!ids.has(z.vaga0 + n), 'Índice de vaga repetido ' + (z.vaga0 + n)); ids.add(z.vaga0 + n)
  }
}
for (const k of ['boss_room', 'gvg_arena']) { const [x, y] = zonas[k].chegada; assert.equal(solido(k)[y * 64 + x], '0', k) }
const html = read('dist/completo.html')
const parts = [...html.matchAll(/<script data-rp-part="(\d+)"[^>]*>([\s\S]*?)<\/script>/g)]
assert.equal(parts.length, 22)
const template = html.replace(/(<script data-rp-part="\d+"[^>]*>)[\s\S]*?(<\/script>)/g, '$1$2')
assert(template.includes('<body data-cover>') && template.includes('id="gate-access"'))
assert(!template.includes('JERSEY_DATA') && !template.includes('<!-- ENTRADA -->'))
for (const id of ['rp-login', 'rp-email', 'rp-pass', 'rp-register']) {
  assert.equal(html.split('id="' + id + '"').length, 2, 'O formulário de entrada precisa de um único ' + id)
}
assert(template.includes('<dialog id="gate-access" open') && template.includes('id="gate-guide" hidden'), 'O primeiro quadro deve mostrar a caverna')
assert(!template.includes('id="gate-world"') && !parts[0][2].includes('function makeSky('), 'A abertura anterior voltou ao cliente')
const guide = read('MAPA-DO-PROJETO.md')
for (const [, target] of guide.matchAll(/\]\(([^)]+)\)/g)) {
  const file = decodeURIComponent(target.split('#')[0])
  if (file && !file.startsWith('https://')) assert(fs.existsSync(path.resolve(file)), file)
}
console.log(mundo.filter(m => zonas[m.key]).length, 'mapas de lado,', ids.size, 'vagas. Página e links do guia verificados.')
