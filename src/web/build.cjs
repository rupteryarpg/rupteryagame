'use strict'

const fs = require('node:fs')
const vm = require('node:vm')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')

process.chdir(__dirname)
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const json = file => JSON.parse(read(file))
function script(file) {
  const source = read(file).replace(/^\/\/ @include ([a-z0-9_-]+\.js)\n/gm, (_, path) => read(path))
  return source.replace(/\/\* @json ([a-z0-9-]+\.json) \*\/null/g, (_, path) => JSON.stringify(json(path)))
}

// Keep the bank order stable, even where tracks and ambience alternate.
function soundBank(publish) {
  const order = json('audio-order.json')
  const samples = new Map()
  for (const file of fs.readdirSync('.').filter(f => /^audio-(?!order)[a-z]+\.json$/.test(f))) {
    const group = file.slice(6, -5)
    for (const [key, value] of Object.entries(json(file))) {
      assert(key.startsWith(group + '/') && /\.(wav|mp3)$/.test(key), file + ': ' + key)
      assert(!samples.has(key), 'Áudio duplicado: ' + key)
      const bytes = Buffer.from(value, 'base64')
      assert(bytes.length > 44 && bytes.toString('base64') === value, 'Áudio inválido: ' + key)
      samples.set(key, publish ? publish(key.split('.').pop(), bytes) : value)
    }
  }
  assert.equal(new Set(order).size, order.length, 'Duplicata em audio-order.json')
  for (const key of order) assert(samples.has(key), 'Falta o áudio ' + key)
  assert.equal(samples.size, order.length, 'Atualize audio-order.json')
  return JSON.stringify(Object.fromEntries(order.map(key => [key, samples.get(key)])))
}

function editor() {
  const source = script('editor.js')
  new vm.Script(source, { filename: 'editor.js' })
  const markers = '@@BEGIN_ENGINE@@\n@@END_ENGINE@@'
  const frame = read('editor.html')
  assert.equal(frame.split(markers).length, 2, 'Revise os marcadores do editor')
  return frame.replace(markers, () => '@@BEGIN_ENGINE@@\n' + source + '@@END_ENGINE@@')
}

// Uma regra por folha para o navegador só pedir as que os itens exibidos usam.
function folhasVivas(){
  const { idx, joias, rows } = json('itens-vivos.json')
  assert(Math.max(...idx)<joias && joias%rows===0)
  const n = Math.ceil((joias+64)/rows)
  return Array.from({length:n},(_,p)=>{
    const src = fs.readFileSync('arte/itens/vivos-'+String.fromCharCode(97+p)+'.webp')
    return '.kt-icon[data-vivo="'+p+'"]::after{background-image:url(data:image/webp;base64,'+src.toString('base64')+')}'
  }).join('\n')
}

// The editor needs the unfilled template in rp-source to export a playable game.
const jersey = fs.readFileSync('jersey-10.ttf').toString('base64')
const jacquard = fs.readFileSync('jacquard-12.woff2').toString('base64')
const template = read('index.html').replace('<!-- ENTRADA -->', () => read('entrada.html') + '\n<!--' + read('OFL-Jersey10.txt') + '\n' + read('OFL-Jacquard12.txt') + '-->').replace(
  /<style data-src="([a-z0-9-]+\.css)"><\/style>/g,
  (_, name) => '<style data-src="' + name + '">\n' + read(name).replace('JERSEY_DATA', () => jersey).replace('JACQUARD_DATA', () => jacquard)
    .replace('/* @folhas-vivas */', folhasVivas)
    .replace(/url\((arte\/entrada\/[a-z-]+\.webp)\)/g, (_, file) => 'url(data:image/webp;base64,' + fs.readFileSync(file).toString('base64') + ')') + '\n</style>'
)
const custom = new Map([
  [0, () => script('entrada.js') + '\n;\n' + script('armory.js') + '\n'],
  [3, () => script('game.js')],
  [16, () => read('context-guard.js')],
  [18, () => read('viking-init.js')],
  [21, () => '\nwindow.RP_BANK=' + soundBank() + ';\n' + read('audio.js') + '\n'],
  [22, () => JSON.stringify(json('seed.json'))],
  [23, editor],
  [24, () => read('editor-mount.js')],
  [25, () => JSON.stringify(template).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e')]
])
const parts = []
for (const [, attributes, id] of template.matchAll(/<script ([^>]+)>__RUPTERYA_BLOCK_(\d+)__<\/script>/g)) {
  const n = Number(id)
  assert.equal(n, parts.length, 'Confira a ordem dos blocos em index.html')
  assert(attributes.includes('data-rp-part="' + id + '"'))
  const file = /data-src="([a-z0-9-]+\.js)"/.exec(attributes)?.[1]
  const content = custom.has(n) ? custom.get(n)() : '\n' + script(file) + '\n'
  assert(!/<\/script\s*>/i.test(content), 'Fechamento de script no bloco ' + id)
  if (!attributes.includes('type=')) new vm.Script(content, { filename: file || 'parte-' + id })
  parts.push(content)
}
assert.equal(parts.length, 26)
const html = template.replace(/__RUPTERYA_BLOCK_(\d+)__/g, (_, n) => parts[Number(n)])
assert(html.includes('window.RP_LOCAL=false;') && !html.includes('window.RP_LOCAL=true;'))
assert(html.includes('rpc/rp_jogo') && html.includes('rp-map-applied'))
assert(!html.includes('sb_secret_') && !html.includes('service_role'))
fs.rmSync('dist', { recursive: true, force: true })
fs.mkdirSync('dist', { recursive: true })
// HTML único. Serve à exportação do editor e aos testes sem servidor.
fs.writeFileSync('dist/completo.html', html)
require('./build-site.cjs')({ template, parts, soundBank, read, editorFrame: () => read('editor.html'), editorEngine: () => script('editor.js') })
console.log('Olimpo Online', Buffer.byteLength(html), 'bytes, SHA-256', crypto.createHash('sha256').update(html).digest('hex'))
