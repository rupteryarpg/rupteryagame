'use strict'
// Site publicado. O HTML é só a casca: código, estilos, imagens e sons viram arquivos com o hash do conteúdo no nome.
// Um arquivo que não mudou mantém o nome e continua no cache do jogador depois de uma atualização.

const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')

const FOLDER = 'a'
const INLINE_LIMIT = 320 // mantenha só imagens pequenas embutidas no código inicial
const TYPES = { 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'font/ttf': 'ttf', 'font/woff2': 'woff2', 'font/woff': 'woff', 'application/font-woff2': 'woff2', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' }

// Os comentários de linha inteira ficam no repositório; o jogador não precisa baixar. Anda pelo código para não mexer em texto entre crases.
function semComentarios(js) {
  const fora = [], crases = [] // crases: profundidade das chaves de cada ${ } aberto
  let i = 0, chaves = 0, antes = ''
  const pulaTexto = () => { // depois da crase, até fechar ou abrir ${
    for (; i < js.length; i++) {
      if (js[i] === '\\') i++
      else if (js[i] === '`') { i++; antes = '`'; return }
      else if (js[i] === '$' && js[i + 1] === '{') { i += 2; crases.push(chaves); antes = '{'; return }
    }
  }
  while (i < js.length) {
    const c = js[i]
    if (c === '\n' && (js[i+1]===' '||js[i+1]==='\t')) {
      let fim=i+1
      while(js[fim]===' '||js[fim]==='\t')fim++
      if(!js.startsWith('//',fim))fora.push([i+1,fim])
      i=fim
    } else if (c === '/' && js[i + 1] === '/') {
      let fim = js.indexOf('\n', i); if (fim < 0) fim = js.length
      let ini = i; while (ini > 0 && (js[ini - 1] === ' ' || js[ini - 1] === '\t')) ini--
      if ((ini === 0 || js[ini - 1] === '\n') && !/licen[sc]|copyright|@/i.test(js.slice(i, fim))) fora.push([ini, Math.min(js.length, fim + 1)])
      // Também tira notas no fim de instruções, preservando a quebra de linha e as licenças.
      else if (ini>0 && js[ini-1]!== '\n' && !/licen[sc]|copyright|@|sourceURL|sourceMappingURL/i.test(js.slice(i,fim))) fora.push([ini,fim])
      i = fim
    } else if (c === '/' && js[i + 1] === '*') i = js.indexOf('*/', i + 2) + 2
    else if (c === '"' || c === "'") { for (i++; js[i] !== c; i++) if (js[i] === '\\') i++; i++; antes = c }
    else if (c === '`') { i++; pulaTexto() }
    else if (c === '{') { chaves++; i++; antes = c }
    else if (c === '}') { if (crases.length && crases.at(-1) === chaves) { crases.pop(); i++; pulaTexto() } else { chaves--; i++; antes = c } }
    else if (c === '/' && (!antes || /[(,=:[!&|?{};+\-*%<>~^\n]/.test(antes) || /\b(?:return|typeof|case|in|of|else|do|void|delete|throw|new)\s*$/.test(js.slice(Math.max(0, i - 12), i)))) {
      for (let classe = false, n = ++i; ; n++) { if (js[n] === '\\') n++; else if (js[n] === '[') classe = true; else if (js[n] === ']') classe = false; else if (js[n] === '/' && !classe) { i = n + 1; break } }
      antes = '/'
    } else { if (!/\s/.test(c)) antes = c; i++ }
  }
  let out = '', pos = 0
  for (const [a, b] of fora) { out += js.slice(pos, a); pos = b }
  return out + js.slice(pos)
}

module.exports = ({ template, parts, soundBank, read, inclui, idioma }) => {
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
  // Os desenhos dos efeitos saem de um Worker (Folhas, em class-fx.js); aqui ele ganha o nome com o hash.
  const forno = publish('js', read('efeitos-forno.js'), 'efeitos-forno')
  const code = (name, text) => {
    // Compacta só a tabela de equipamento. Mantém a ordem das chaves e distingue campo ausente de null.
    const compacto=text.replace(/^(const \{entries,starting,slots,role,sets,rarities,attrs\}=)(.+);$/m,(_,prefixo,raw)=>{
      const {entries,...resto}=JSON.parse(raw),cols=[...new Set(entries.flatMap(Object.keys))]
      const rows=entries.map(o=>Object.entries(o).flatMap(([k,v])=>[cols.indexOf(k),v]))
      return prefixo+'{entries:((c,r)=>r.map(a=>{const o={};for(let i=0;i<a.length;i+=2)o[c[a[i]]]=a[i+1];return o}))('+JSON.stringify(cols)+','+JSON.stringify(rows)+'),'+JSON.stringify(resto).slice(1)+';'
    })
    const result = semComentarios(split(compacto)).replace("'efeitos-forno.js'", () => "'" + forno + "'").trim() + '\n'
    new vm.Script(result, { filename: name })
    return publish('js', result, name)
  }

  // Estilos vizinhos viram um arquivo só, sem mudar a ordem da cascata
  let html = template.replace(/(?:<style[^>]*>[\s\S]*?<\/style>\s*)+/g, block => {
    const css = [...block.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1].trim()).join('\n')
    // Só na versão web. Mantém avisos de licença e o que está dentro de texto ou de url(). O comentário só sai onde não separa nada: depois de espaço, chave, vírgula ou ponto e vírgula.
    const webCSS = css.replace(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|url\([^)]*\))|(^|[\s{};,])\/\*(?![!*])[\s\S]*?\*\//g, (tudo, texto, antes) => texto || /licen[sc]|copyright/i.test(tudo) ? tudo : antes).replace(/^[ \t]+/gm, '').replace(/\n{2,}/g, '\n').replace(/([{};])[ \t]*\n/g, '$1')
    return '<link rel="stylesheet" href="' + publish('css', split(webCSS, true), 'estilo') + '">'
  })
  html = html.replace(/<script ([^>]*)>__RUPTERYA_BLOCK_(\d+)__<\/script>/g, (_, attributes, id) => {
    const n = Number(id)
    const text = n === 21 ? '\nwindow.RP_BANK=' + soundBank(publish) + ';\n' + inclui('audio.js') + '\n' : parts[n]
    const name = (/data-src="([a-z0-9-]+)\.js"/.exec(attributes)?.[1] || ({ 3: 'jogo', 16: 'protecao', 18: 'viking' })[n]).replace(/^$/, 'parte')
    return '<script defer src="' + code(name, text) + '"></script>'
  })
  html = html.replace('<!-- IDIOMA -->', () => '<script src="' + code('idioma', idioma(l => JSON.stringify(publish('json', JSON.stringify(JSON.parse(read('idiomas/' + l + '.json'))), 'idioma-' + l)))) + '"></script>')
  html = split(html).replace(/<img ([^>]*src="a\/)/g, '<img loading="lazy" decoding="async" $1')
  // Os dois bancos (banco.json): o jogo escolhe pelo endereço em world-online.js.
  const bancos = Object.values(JSON.parse(read('banco.json'))).map(b => b.url).join(' ')
  const csp = `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' ${bancos} ${bancos.replace(/https:/g, 'wss:')}; font-src 'self' data:; frame-src 'none'; base-uri 'self'; form-action 'self'`
  html = html.replace(/(<meta http-equiv="Content-Security-Policy" content=")[^"]*(">)/, (_, a, b) => a + csp + b)

  const version = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12)
  const update = code('atualizacao', read('atualizacao.js'))
  html = html.replace('</title>', () => '</title>' +
    '<meta name="rupterya-versao" content="' + version + '">')
    .replace('</body>', () => '<script defer src="' + update + '"></script></body>')
  assert(!/<script(?![^>]*\bsrc=)(?![^>]*type="(?:application\/json|text\/plain)")/.test(html), 'A casca não pode ter código embutido')
  for (const [, file] of html.matchAll(/"(a\/[a-z0-9.-]+)"/g)) assert(fs.existsSync(path.join('dist', file)), file)
  fs.writeFileSync('dist/index.html', html)
  fs.writeFileSync('dist/versao.json', JSON.stringify({ id: version }))
  // Relógio de fundo: mantém o jogo andando com a aba escondida (ver Fundo em game.js).
  fs.writeFileSync('dist/tique.js', 'setInterval(function(){postMessage(0)},50)\n')
  // Os arquivos de baixar (tela inicial): o aplicativo do Android, montado por src/android/monta.sh. O instalador do PC fica no GitHub, em Releases.
  fs.cpSync('baixar', 'dist/baixar', { recursive: true })
  const mb = n => (n / 1e6).toFixed(2) + ' MB'
  console.log('Site', version, '· casca', Buffer.byteLength(html), 'bytes ·', fs.readdirSync(out).length, 'arquivos ·', Object.entries(stats).map(([k, n]) => k + ' ' + mb(n)).join(', '))
}
module.exports.semComentarios = semComentarios
