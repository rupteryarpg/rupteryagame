'use strict'
// Site publicado. O HTML é só a casca: código, estilos, imagens e sons viram arquivos com o hash do conteúdo no nome.
// Um arquivo que não mudou mantém o nome e continua no cache do jogador depois de uma atualização.

const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')

const FOLDER = 'a'
const INLINE_LIMIT = 540 // mantenha só imagens pequenas embutidas no código inicial
const TYPES = { 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'font/ttf': 'ttf', 'font/woff2': 'woff2', 'font/woff': 'woff', 'application/font-woff2': 'woff2', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' }

module.exports = ({ template, parts, soundBank, read, editorFrame, editorEngine }) => {
  const out = path.join('dist', FOLDER)
  fs.mkdirSync(out, { recursive: true })
  const stats = {}
  function publish(ext, content, name = '') {
    const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content)
    const file = (name && name + '.') + crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12) + '.' + ext
    const target = path.join(out, file)
    if (!fs.existsSync(target)) {
      fs.writeFileSync(target, bytes)
      stats[ext] = (stats[ext] || 0) + bytes.length
    }
    return FOLDER + '/' + file
  }
  // Troca os dados embutidos por endereços. Nos estilos o endereço é relativo à própria pasta.
  function split(text, css = false) {
    const url = s => (css ? s.slice(FOLDER.length + 1) : s)
    return text
      .replace(/data:([a-z]+\/[a-z0-9.+-]+)(?:;charset=[^;,]+)?;base64,([A-Za-z0-9+/=]+)/g, (all, type, data) =>
        TYPES[type] && data.length > INLINE_LIMIT ? url(publish(TYPES[type], Buffer.from(data, 'base64'))) : all)
      .replace(/"((?:iVBORw0KGgo|UklGR)[A-Za-z0-9+/=]+)"/g, (all, data) =>
        '"' + url(publish(data.startsWith('UklG') ? 'webp' : 'png', Buffer.from(data, 'base64'))) + '"')
  }
  const code = (name, text) => {
    const result = split(text).trim() + '\n'
    new vm.Script(result, { filename: name })
    return publish('js', result, name)
  }

  // Motor de mapas, aberto dentro do quadro do editor
  const engine = code('mapas', editorEngine())
  const frame = publish('html', split(editorFrame().replace('@@BEGIN_ENGINE@@\n@@END_ENGINE@@', () => '<script src="' + engine + '"></script>')), 'editor')
  const atlas = /sheet\.src="(a\/[^"]+)"/.exec(read(path.join('dist', engine)))?.[1]
  assert(atlas, 'O atlas do mapa não foi separado')

  // Estilos vizinhos viram um arquivo só, sem mudar a ordem da cascata
  let html = template.replace(/(?:<style[^>]*>[\s\S]*?<\/style>\s*)+/g, block => {
    const css = [...block.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1].trim()).join('\n')
    // Só na versão web. Mantém avisos de licença e comentários entre seletores.
    const webCSS = css.replace(/^[ \t]*\/\*(?![!*]|[^\n]*license)[^*\n]*\*\/[ \t]*$/gim, '').replace(/^[ \t]+/gm, '').replace(/\n{2,}/g, '\n').replace(/([{};])[ \t]*\n/g, '$1')
    return '<link rel="stylesheet" href="' + publish('css', split(webCSS, true), 'estilo') + '">'
  })
  html = html.replace(/<script ([^>]*)>__RUPTERYA_BLOCK_(\d+)__<\/script>/g, (_, attributes, id) => {
    const n = Number(id)
    if (n === 22) return '<script type="application/json" id="rp-seed">' + parts[n].replaceAll('<', '\\u003c') + '</script>'
    if (n === 23) return '<script type="text/plain" id="rp-engine" data-src="' + frame + '"></script>'
    if (n === 25) return ''
    const text = n === 21 ? '\nwindow.RP_BANK=' + soundBank(publish) + ';\n' + read('audio.js') + '\n' : parts[n]
    const name = (/data-src="([a-z0-9-]+)\.js"/.exec(attributes)?.[1] || ({ 3: 'jogo', 16: 'protecao', 18: 'viking', 24: 'mundo' })[n]).replace(/^$/, 'parte')
    return '<script defer src="' + code(name, text) + '"></script>'
  })
  html = split(html).replace(/<img ([^>]*src="a\/)/g, '<img loading="lazy" decoding="async" $1')
  // Os dois bancos (banco.json): o jogo escolhe pelo endereço em world-online.js.
  const bancos = Object.values(JSON.parse(read('banco.json'))).map(b => b.url).join(' ')
  const csp = `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' ${bancos}; font-src 'self' data:; frame-src 'self' about:; base-uri 'self'; form-action 'self'`
  html = html.replace(/(<meta http-equiv="Content-Security-Policy" content=")[^"]*(">)/, (_, a, b) => a + csp + b)

  const version = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12)
  const update = code('atualizacao', read('atualizacao.js'))
  html = html.replace('</title>', () => '</title>' +
    '<meta name="rupterya-versao" content="' + version + '">' +
    '<meta name="rupterya-completo" content="completo.html">' +
    '<link rel="preload" as="fetch" crossorigin href="' + frame + '">' +
    '<link rel="preload" as="script" href="' + engine + '">' +
    '<link rel="preload" as="image" href="' + atlas + '">')
    .replace('</body>', () => '<script defer src="' + update + '"></script></body>')
  assert(!/<script(?![^>]*\bsrc=)(?![^>]*type="(?:application\/json|text\/plain)")/.test(html), 'A casca não pode ter código embutido')
  for (const [, file] of html.matchAll(/"(a\/[a-z0-9.-]+)"/g)) assert(fs.existsSync(path.join('dist', file)), file)
  fs.writeFileSync('dist/index.html', html)
  fs.writeFileSync('dist/versao.json', JSON.stringify({ id: version }))
  // Relógio de fundo: mantém o jogo andando com a aba escondida (ver Fundo em game.js).
  fs.writeFileSync('dist/tique.js', 'setInterval(function(){postMessage(0)},50)\n')
  const mb = n => (n / 1e6).toFixed(2) + ' MB'
  console.log('Site', version, '· casca', Buffer.byteLength(html), 'bytes ·', fs.readdirSync(out).length, 'arquivos ·', Object.entries(stats).map(([k, n]) => k + ' ' + mb(n)).join(', '))
}
