'use strict'
// Confere o site dividido: casca pequena, nada embutido, todo endereço existe e cada arquivo bate com o hash do nome.
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const html = fs.readFileSync('dist/index.html', 'utf8')
assert(Buffer.byteLength(html) < 120000, 'A casca HTML cresceu demais')
assert(!/script-src[^;]*unsafe-inline/.test(html), 'O site não deve permitir código embutido')
assert(!/<[^>]+\son[a-z]+=/i.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), 'Use addEventListener no lugar de atributos on…')
assert.equal(JSON.parse(fs.readFileSync('dist/versao.json')).id, /rupterya-versao" content="([^"]+)/.exec(html)[1])
const files = fs.readdirSync('dist/a')
const known = new Set(files)
let links = 0
for (const file of files) {
  const bytes = fs.readFileSync(path.join('dist/a', file))
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12), file.split('.').at(-2), file)
  if (!/\.(js|css|html)$/.test(file)) continue
  const text = bytes.toString()
  const pattern = file.endsWith('.css') ? /url\(["']?([a-z0-9-]*\.?[a-f0-9]{12}\.[a-z0-9]+)["']?\)/g : /["'(]a\/([a-z0-9.-]+\.[a-z0-9]+)/g
  for (const [, name] of text.matchAll(pattern)) { assert(known.has(name), file + ' → ' + name); links++ }
  assert(!/base64,[A-Za-z0-9+/=]{2000}/.test(text), 'Imagem ou som embutido em ' + file)
}
const start = files.filter(f => /\.(js|css)$/.test(f)).reduce((n, f) => n + fs.statSync(path.join('dist/a', f)).size, 0)
// 2,80 MB com os Ofícios da casa e os oito mapas que voltaram (vagas, cenas, cartões da Casa de Caça). Dá para cair muito: mapas.js (1,08 MB) ainda traz os mapas vistos
// de cima, que o jogador não abre mais.
// 2,74 MB com as dungeons (regras, painel e janela), a ficha do item com ícones e o motor de vida dos cenários (água, vento, névoa). Comprimido,
// o acréscimo é de uns 25 KB. A arte dos cenários, das dungeons e os sons ficam em arquivos à parte, baixados só quando são usados.
// Antes, 2,66 MB com os dez cenários de lado.
assert(start < 2.8e6, 'O código inicial passou de 2,80 MB')
const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))
assert(config.headers.some(h => h.source === '/a/(.*)' && h.headers[0].value.includes('immutable')))
// Nenhum outro site pode exibir o jogo dentro dele
const gerais = Object.fromEntries(config.headers.find(h => h.source === '/(.*)').headers.map(h => [h.key, h.value]))
assert.equal(gerais['X-Frame-Options'], 'SAMEORIGIN')
assert.equal(gerais['Content-Security-Policy'], "frame-ancestors 'self'")
console.log('Site dividido OK ·', files.length, 'arquivos ·', links, 'endereços conferidos · código', (start / 1e6).toFixed(2), 'MB')
