'use strict'

const fs = require('node:fs')
const vm = require('node:vm')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')

process.chdir(__dirname)
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const json = file => JSON.parse(read(file))
// Um arquivo incluído pode incluir outros (class-fx.js → efeitos.js → efeitos-feras.js).
const inclui = file => read(file).replace(/^\/\/ @include ([a-z0-9_-]+\.js)\n/gm, (_, path) => inclui(path))
// Quest sem o selo do agente revisor em todas as peças sai fechada ("Em criação"): ferramentas/selo.cjs.
// QUESTS_SEM_SELO=1 abre todas só no computador de quem está fazendo, para o revisor poder ver; na Vercel não vale.
const questsAprovadas = process.env.QUESTS_SEM_SELO && !process.env.VERCEL ? read('quests.json').trim() : require('./ferramentas/selo.cjs').fecha(read('quests.json'))
// Cada ID viaja uma única vez. Os pares em base 36 apontam para o dicionário local deste build.
function listasDeSaque() {
  const {maps,pools}=json('saque-mapas.json')
  const ids=[...new Set(Object.values(pools).flat(2))]
  assert(ids.length<=36**2 && ids.every(x=>/^[a-z0-9_-]+$/.test(x)))
  const refs=Object.fromEntries(Object.entries(pools).map(([k,v])=>[k,v.flat().map(id=>ids.indexOf(id).toString(36).padStart(2,'0')).join('')]))
  return JSON.stringify({maps,ids:ids.join(' '),refs})
}
function script(file) {
  const source = inclui(file)
  return source.replace(/\/\* @json ([a-z0-9-]+\.json) \*\/null/g, (_, path) => path === 'saque-mapas.json' ? listasDeSaque() : path === 'quests.json' ? questsAprovadas : JSON.stringify(json(path), (k, v) => k === 'leia' ? undefined : v))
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

const jersey = fs.readFileSync('jersey-10.ttf').toString('base64')
const jacquard = fs.readFileSync('jacquard-12.woff2').toString('base64')
const cirilico = fs.readFileSync('jersey-cirilico.woff2').toString('base64'), chines = fs.readFileSync('unifont-chines.woff2').toString('base64')
// Ícone da aba e da Tela de Início do iPhone (src/android/icone.py), que abre o jogo em tela cheia, sem a barra do Safari.
const icones = () => [['icon', 'aba'], ['apple-touch-icon', 'toque']].map(([r, n]) => '<link rel="' + r + '" href="data:image/png;base64,' + fs.readFileSync('arte/app/' + n + '.png').toString('base64') + '">').join('') +
  '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Rupterya"><meta name="apple-mobile-web-app-status-bar-style" content="black">'
const template = read('index.html').replace('<!-- ICONES -->', icones).replace('<!-- ENTRADA -->', () => read('entrada.html') + '\n<!--' + read('OFL-Jersey10.txt') + '\n' + read('OFL-Jacquard12.txt') + '\n' + read('OFL-letras.txt') + '-->').replace(
  /<style data-src="([a-z0-9-]+\.css)"><\/style>/g,
  (_, name) => '<style data-src="' + name + '">\n' + read(name).replace('JERSEY_DATA', () => jersey).replace('JACQUARD_DATA', () => jacquard).replace(/CIRILICO_DATA/g, () => cirilico).replace(/CHINES_DATA/g, () => chines)
    .replace('/* @folhas-vivas */', folhasVivas)
    .replace(/url\((arte\/entrada\/[a-z-]+\.webp)\)/g, (_, file) => 'url(data:image/webp;base64,' + fs.readFileSync(file).toString('base64') + ')') + '\n</style>'
)
const custom = new Map([
  // As camadas da cena viva da entrada entram como dado embutido e build-site.cjs dá a cada uma o arquivo com hash.
  [0, () => script('entrada.js') + '\n;\n' + script('entrada-viva.js').replace(/'(arte\/entrada\/viva-[a-z-]+\.webp)'/g, (_, file) => '"data:image/webp;base64,' + fs.readFileSync(file).toString('base64') + '"') + '\n;\n' + script('armory.js') + '\n'],
  [3, () => script('game.js')],
  [16, () => read('context-guard.js')],
  [18, () => read('viking-init.js')],
  [21, () => '\nwindow.RP_BANK=' + soundBank() + ';\n' + inclui('audio.js') + '\n']
])
// Idiomas: o motor (idioma.js) vai sozinho no topo da página; cada dicionário é um arquivo que só baixa quem usa a língua.
const idioma = arquivo => read('porta.js') + read('idioma.js').replace('{/*IDIOMAS*/}', () => '{' + ['en', 'es', 'ru', 'zh'].map(l => l + ':' + arquivo(l)).join(',') + '}')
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
assert.equal(parts.length, 22)
const html = template.replace(/__RUPTERYA_BLOCK_(\d+)__/g, (_, n) => parts[Number(n)])
assert(html.includes('window.RP_LOCAL=false;') && !html.includes('window.RP_LOCAL=true;'))
assert(html.includes('rpc/rp_jogo'))
assert(!html.includes('sb_secret_') && !html.includes('service_role'))
fs.rmSync('dist', { recursive: true, force: true })
fs.mkdirSync('dist', { recursive: true })
// HTML único, só para os testes sem servidor. É o jogo inteiro num arquivo, então fica fora de dist/: tudo o que está em dist/ vai para o site.
// O forno dos efeitos vai dentro dele, como texto: sem servidor não há Worker, e o jogo monta as folhas na própria página.
if (!process.env.VERCEL) {
  fs.mkdirSync('dist-teste', { recursive: true })
  fs.writeFileSync('dist-teste/completo.html', html.replace('<!-- IDIOMA -->', () => '<script data-src="idioma.js">' + idioma(l => read('idiomas/' + l + '.json')) + '</script>').replace('</body>', () => '<script type="text/plain" id="rp-forno">' + read('efeitos-forno.js').replace(/<\/script/gi, '<\\/script') + '</script></body>'))
}
require('./build-site.cjs')({ template, parts, soundBank, read, inclui, idioma })
console.log('Olimpo Online', Buffer.byteLength(html), 'bytes, SHA-256', crypto.createHash('sha256').update(html).digest('hex'))
