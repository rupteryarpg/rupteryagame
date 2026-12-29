'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const read = f => fs.readFileSync(f, 'utf8')
const json = f => JSON.parse(read(f))
// O mundo: a ordem de mundo.json é a dos andares no servidor. Cada mapa tem a sua zona em lateral.js, com vagas em chão livre e índices só dele.
const ids = new Set()
const mundo = json('mundo.json')
// Um mapa sem `andar` fica no andar da sua linha, antes das dungeons; com `andar`, depois delas, em sequência (montaMundo, em game.js).
const { area: dgDe, vagas: dgSao } = json('dungeon.json'), baixo = mundo.filter(m => !m.andar), cima = mundo.filter(m => m.andar)
assert.equal(baixo.length, dgDe, 'As dungeons começam logo depois do último andar sem `andar` de mundo.json')
assert.deepEqual(cima.map(m => m.andar), cima.map((_, n) => dgDe + dgSao + n), 'Os andares depois das dungeons têm de ser em sequência')
const porAndar = [...baixo.entries(), ...cima.map(m => [m.andar, m])]
assert.equal(new Set(mundo.map(m => m.key)).size, mundo.length, 'Andar repetido')
const noNavegador = { LateralCenas: { carrega() {} }, document: {}, window: {}, console }
require('node:vm').runInNewContext(read('lateral.js') + ';this.Lateral=Lateral', noNavegador)
const { zonas, solido, linhas } = noNavegador.Lateral
for (const [andar, m] of porAndar) {
  if (m.key === 'vago' + andar) { assert(!zonas[m.key], 'Andar vago com mapa: ' + m.key); continue }
  const z = zonas[m.key], chao = solido(m.key)
  assert(z && m.name && m.floor, 'Andar sem mapa: ' + m.key)
  assert.equal(chao.length, 64 * 48)
  // Mapa grande (M): cada casa do chão vai para o quadro e volta a mesma.
  const lugar = { key: m.key, base: andar * 64 }
  for (const f of z.faixas) for (let y = f.y0; y < f.y0 + linhas; y++) for (let x = f.x0; x <= f.x1; x++) {
    const [a, b] = noNavegador.Lateral.noQuadro(lugar, { x: x * 32 + 16, y: (lugar.base + y) * 32 + 16, gy: lugar.base + y })
    assert.equal(noNavegador.Lateral.doQuadro(lugar, a, b, { x: x * 32 + 16, y: (lugar.base + y) * 32 + 16, gy: lugar.base + y }).join(), [x, lugar.base + y].join(), 'Toque no mapa cai em outra casa: ' + m.key)
  }
  const livre = (x, y) => chao[y * 64 + x] === '0'
  assert(livre(...z.chegada), m.key + ': chegada na parede')
  for (const q of z.passagens || []) for (let i = 0; i < linhas; i++) assert(livre(q.x, q.y0 + i) && livre(...q.para), m.key + ': passagem na parede')
  for (const [n, v] of (z.vagas || []).entries()) {
    assert(livre(v.x, v.y) && v.k.startsWith('rpg_') && v.seconds > 0, m.key + ' ' + JSON.stringify(v))
    assert(!ids.has(z.vaga0 + n), 'Índice de vaga repetido ' + (z.vaga0 + n)); ids.add(z.vaga0 + n)
  }
}
// Mapa normal ou PvP vale só na chegada: o servidor (mapas-copias.sql, inferno-e-praga.sql, hunts-novas.sql e hunts-60-a-100.sql → chegada_hunt) conhece a chegada de cada caçada de mundo.json, e nenhuma a mais.
{
  const sql = read('servidor/mapas-copias.sql'), no = [...sql.match(/function rp_pixel_private\.chegada_hunt[\s\S]+?\(values ([^;]+?)\) h\(x,y\)/)[1].matchAll(/\((\d+),(\d+)\)/g)].map(m => m[1] + ',' + m[2]).concat(read('servidor/inferno-e-praga.sql').match(/'\(112,12624\),((?:\(\d+,\d+\),)+)'\)/)[1].match(/\d+,\d+/g), read('servidor/hunts-novas.sql').match(/'((?:\(\d+,\d+\),)+)\(112,14672\),\(112,16720\),'\)/)[1].match(/\d+,\d+/g), read('servidor/hunts-60-a-100.sql').match(/'\(112,14672\),\(112,16720\),((?:\(\d+,\d+\),)+)'\)/)[1].match(/\d+,\d+/g)).sort()
  const mapa = porAndar.filter(([a, m]) => a && zonas[m.key]).map(([a, m]) => zonas[m.key].chegada.map((v, i) => ((i ? a * 64 : 0) + v) * 32 + 16).join()).sort()
  assert.deepEqual(no, mapa, 'chegada_hunt (mapas-copias.sql) não bate com as chegadas de lateral.js')
}
// A cidade: a chegada, a casa e as passagens têm de ser casas que o servidor aceita no andar 0 (world_command), ou o herói é puxado de volta.
{
  const z = zonas.inicial, aceitas = new Set(['32,24', '32,11', '9,35', '56,22', '8,11', '56,11', '8,22'])
  for (const q of [z.chegada, z.lar, ...z.passagens.map(q => q.para)]) assert(aceitas.has(q.join()), 'O servidor não aceita chegar em ' + q)
  assert.equal(z.faixas.filter(f => f.cena === 'casa').length, 1)
  for (const m of [...z.moradores, ...z.lugares]) assert(z.faixas[m.f], 'Morador fora da cidade: ' + m.id)
  const y = z.faixas.map(f => f.y0).sort((a, b) => a - b); assert(y.every((v, i) => !i || v - y[i - 1] >= 12), 'Trechos da cidade perto demais')
}
for (const k of ['boss_room', 'gvg_arena']) { const [x, y] = zonas[k].chegada; assert.equal(solido(k)[y * 64 + x], '0', k) }
const html = read('dist-teste/completo.html')
const parts = [...html.matchAll(/<script data-rp-part="(\d+)"[^>]*>([\s\S]*?)<\/script>/g)]
assert.equal(parts.length, 22)
const template = html.replace(/(<script data-rp-part="\d+"[^>]*>)[\s\S]*?(<\/script>)/g, '$1$2')
assert(template.includes('<body data-cover>') && template.includes('id="gate-access"'))
assert(!template.includes('JERSEY_DATA') && !template.includes('<!-- ENTRADA -->'))
for (const id of ['rp-login', 'rp-email', 'rp-pass', 'rp-register']) {
  assert.equal(html.split('id="' + id + '"').length, 2, 'O formulário de entrada precisa de um único ' + id)
}
assert(template.includes('<dialog id="gate-access" open') && template.includes('id="gate-guide" hidden'), 'O primeiro quadro deve mostrar a caverna')
for (const id of ['gate-inicio', 'gate-jogar', 'gate-celular', 'gate-pc', 'gate-entrar']) assert.equal(template.split('id="' + id + '"').length, 2, id)
assert(!template.includes('id="gate-world"') && !parts[0][2].includes('function makeSky('), 'A abertura anterior voltou ao cliente')
const guide = read('MAPA-DO-PROJETO.md')
for (const [, target] of guide.matchAll(/\]\(([^)]+)\)/g)) {
  const file = decodeURIComponent(target.split('#')[0])
  if (file && !file.startsWith('https://')) assert(fs.existsSync(path.resolve(file)), file)
}
console.log(mundo.filter(m => zonas[m.key]).length, 'mapas de lado,', ids.size, 'vagas. Página e links do guia verificados.')
