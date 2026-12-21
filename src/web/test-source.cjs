'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const read = f => fs.readFileSync(f, 'utf8')
const json = f => JSON.parse(read(f))
const point = ({ x, y }) => Number.isInteger(x) && x >= 0 && x < 64 &&
  Number.isInteger(y) && y >= 0 && y < 48
const files = fs.readdirSync('.').filter(file => /^map-.*\.json$/.test(file))
const names = new Set(['v2', 'ossuary', 'plain', ...files.map(f => f.slice(4, -5))])
const floors = json('world-data.json').floors
const ids = new Set()
let links = 0
for (const [index, floor] of floors.entries()) {
  assert.equal(floor.id, index, floor.key)
  assert.equal(floor.base, index * 64, floor.key)
  assert(names.has(floor.key), floor.key)
  for (const [id] of floor.spawns) {
    assert(!ids.has(id), 'Índice de spawn repetido ' + id)
    ids.add(id)
  }
}
for (const file of files) {
  const map = json(file)
  // Mapas dos pacotes podem vir sem o chão: o editor preenche um piso único (chaoUnico em editor.js).
  if (map.ground) {
    assert.equal(map.ground.length, 64 * 48, file)
    assert(map.ground.every(id => Number.isInteger(id) && id >= 0), file)
  } else assert(read('editor.js').includes('chaoUnico(/* @json ' + file + ' */null'), file + ' sem chão')
  for (const o of [...map.objects, ...(map.spawns || [])]) {
    assert(point(o) && o.k, file + ' ' + o.k)
    if (o.link) {
      assert(names.has(o.link.id) && point(o.link), file + ' -> ' + JSON.stringify(o.link))
      links++
    }
  }
  for (const s of map.spawns || []) {
    assert(s.count > 0 && s.seconds > 0 && s.radius >= 0, file + ' ' + s.k)
  }
}
const html = read('dist/completo.html')
const parts = [...html.matchAll(/<script data-rp-part="(\d+)"[^>]*>([\s\S]*?)<\/script>/g)]
assert.equal(parts.length, 26)
const template = JSON.parse(parts[25][2])
assert(template.includes('<body data-cover>') && template.includes('id="gate-access"'))
assert(!template.includes('JERSEY_DATA') && !template.includes('<!-- ENTRADA -->'))
for (const id of ['rp-login', 'rp-email', 'rp-pass', 'rp-register']) {
  assert.equal(html.split('id="' + id + '"').length, 2, 'O formulário de entrada precisa de um único ' + id)
}
assert(template.includes('<dialog id="gate-access" open') && template.includes('id="gate-guide" hidden'), 'O primeiro quadro deve mostrar a caverna')
assert(!template.includes('id="gate-world"') && !parts[0][2].includes('function makeSky('), 'A abertura anterior voltou ao cliente')
const restored = template.replace(/__RUPTERYA_BLOCK_(\d+)__/g, (_, i) => parts[i][2])
assert(restored === html, 'O modelo usado pelo editor não reconstrói o jogo')
const guide = read('MAPA-DO-PROJETO.md')
for (const [, target] of guide.matchAll(/\]\(([^)]+)\)/g)) {
  const file = decodeURIComponent(target.split('#')[0])
  if (file && !file.startsWith('https://')) assert(fs.existsSync(path.resolve(file)), file)
}
console.log(files.length, 'mapas JSON,', ids.size, 'IDs de referência,', links, 'links explícitos. Exportação e links do guia verificados.')
