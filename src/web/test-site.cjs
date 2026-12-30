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
// Tudo o que está em dist/ vai para o site: nada além da casca, da versão, do relógio, da pasta a/ e do aplicativo do Android.
assert.deepEqual(fs.readdirSync('dist').sort(), ['a', 'baixar', 'index.html', 'tique.js', 'versao.json'], 'Arquivo a mais no site publicado')
assert.deepEqual(fs.readdirSync('dist/baixar'), ['rupterya.apk'], 'Só o aplicativo do Android fica em baixar/')
const apk = fs.readFileSync('dist/baixar/rupterya.apk')
assert(apk.subarray(0, 2).toString() === 'PK' && apk.includes('APK Sig Block 42') && apk.length < 2e6, 'O aplicativo precisa ir assinado (src/android/monta.sh)')
for (const alvo of ['baixar/rupterya.apk', 'https://github.com/rupteryarpg/rupteryagame/releases/latest/download/Rupterya-Instalador.exe']) assert(html.includes('href="' + alvo + '"'), 'Falta o botão de ' + alvo)
const files = fs.readdirSync('dist/a')
const known = new Set(files)
let links = 0
for (const file of files) {
  const bytes = fs.readFileSync(path.join('dist/a', file))
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12), file.split('.').at(-2), file)
  if (!/\.(js|css|html)$/.test(file)) continue
  const text = bytes.toString()
  const pattern = file.endsWith('.css') ? /url\(["']?([a-z0-9-]*\.?[a-f0-9]{12}\.[a-z0-9]+)["']?\)/g : /["'(]a\/((?:[a-z0-9-]+\.)?[a-f0-9]{12}\.[a-z0-9]+)/g
  for (const [, name] of text.matchAll(pattern)) { assert(known.has(name), file + ' → ' + name); links++ }
  assert(!/base64,[A-Za-z0-9+/=]{2000}/.test(text), 'Imagem ou som embutido em ' + file)
  assert(!/^\s*\/\/ @include /m.test(text), 'Arquivo que devia entrar ficou de fora em ' + file) // 28/12/2026: o site saiu sem som-pesadelos.js e o jogo ficou mudo
}
// O forno dos efeitos (efeitos-forno) não conta: roda num Worker e é baixado depois que a página abre.
const start = files.filter(f => /\.(js|css)$/.test(f) && !f.startsWith('efeitos-forno')).reduce((n, f) => n + fs.statSync(path.join('dist/a', f)).size, 0)
// 1,63 MB desde que os mapas vistos de cima e o editor deles saíram (23/12/2026); eram 2,78 MB. A arte dos cenários, das salas de chefe e das
// dungeons e os sons ficam em arquivos à parte, baixados só quando são usados.
// 1,75 MB em 23/12/2026, com o jogo online ao vivo, a bigorna, a Encantadora nova e os pets. O alarme fica um pouco acima do tamanho de hoje.
// 24/12/2026: os comentários de linha inteira saem do código publicado (build-site.cjs), 0,1 MB a menos: 1,70 MB com a wiki, 1,75 MB com as mecânicas dos chefes.
// 1,86 MB com a cidade, o depot, a revisão geral, os chefes únicos e as quests (cerca de 0,6 MB depois de comprimido pela Vercel).
// 1,94 MB com a casa que evolui (22 KB; móveis e salas são imagens à parte), a entrada viva, as dungeons no nível de quem entra, o Ferreiro novo, a loja e a
// bolsa trancada, já sem os comentários dos estilos nem a janela antiga de mapas.
// 1,97 MB com os prêmios das quests (40 peças) e os três pets da missão.
// 2,00 MB com a Ruptura Ativa (32 KB; os dinossauros e o vale são imagens à parte).
// 2,02 MB com os efeitos negativos no herói (regra, oito ícones, três efeitos e textos: cerca de 20 KB) e o furacão de fogo.
// 2,15 MB com as quests do 10 ao 50 (golpes, cenas, falas e nomes de sete chefes e catorze monstros; os desenhos são baixados só na ruptura) e com Plague,
// as Profundezas de Vorgath e a Rainha (13 monstros, uma chefe e os textos deles nos cinco idiomas).
// 2,19 MB com os itens por classe: 93 peças novas nas cinco línguas, a tabela de donos e a passiva dos itens de chefe (cerca de 20 KB).
// 2,21 MB com as três dungeons do dono (12 monstros, nove golpes de chefe com as cenas e os textos; os desenhos são baixados só lá dentro) e a party que segue o líder (segue-lider.js, cerca de 12 KB com os textos) e o nível livre no menu Dev, mais o golpe dos chefes, o passo sem correria, o ritmo dos pedidos e a dungeon de teste do menu Dev (4 KB).
// 2,24 MB com o efeito de cada um dos 16 conjuntos completos, a Rúpnica coringa e o Baú do Premier (tabela, regras, escudo e textos: cerca de 9 KB).
// 2,25 MB com as três hunts do 55 ao 67 (nove monstros em hunts.json, as medidas dos desenhos e a afinidade na tela e no farm); os desenhos e os cenários são baixados só lá.
// 2,26 MB com os três assassinos das rupturas (36 KB: golpes e cenas próprios, o sono, a tabela de quadros e os textos nas cinco línguas; folhas e mapas são imagens à parte).
// 2,30 MB com os três trabalhos acima juntos (efeitos dos sets, hunts do 55 ao 67 e assassinos).
// 2,34 MB com o Caderno de Caça (caderno.js, os textos nas cinco línguas e os endereços dos cenários, que são imagens à parte e só baixam na página aberta: cerca de 32 KB).
// 2,37 MB com o ranking de nível e de Poder e a carta do herói (cerca de 22 KB; a moldura e o lugar de cada classe são imagens à parte, baixadas quando uma carta abre).
// 2,39 MB com os pontos e as runas do Caderno (runas.js, a aba, sete estouros e os textos nas cinco línguas: cerca de 25 KB; as pedras são imagens à parte).
// 2,48 MB com as 17 hunts do 60 ao 100 (51 monstros em hunts.json, 612 vagas, as medidas dos desenhos e os textos nas cinco línguas); desenhos e cenários são baixados só lá.
// 2,49 MB com o que enfraquece os três chefes de pesadelo (timão, tonel e guincho) e a voz deles (cerca de 30 KB com os textos nas cinco línguas); sons e músicas são baixados só nos mapas deles.
// 2,50 MB com a Clériga escolhendo quem curar (painel da party, Farm manager, a luz do cetro e os textos nas cinco línguas: cerca de 6 KB).
// 2,50 MB com as quests uma depois da outra e o XP, o ouro e as poções no prêmio (a tabela, o cadeado, a janela do prêmio e os textos: cerca de 5 KB).
// 2,52 MB com a defesa física ou mágica, a Pedra da Guarda e os presets (cerca de 25 KB com os textos nas cinco línguas); as notas `leia` dos .json deixaram de ir para a página.
// 2,53 MB com a passagem ao pisar nas setas (2 KB; a versão de antes já estava a 1 KB do limite) e folga para os consertos do celular que saem junto.
// 2,53 MB também com o × das janelas no celular (toque.js, cerca de 3 KB).
// 2,55 MB com o chat (chat.js, chat.css e os textos nas cinco línguas: cerca de 20 KB).
// 2,57 MB com a tela inicial (jogar no navegador, baixar para celular e para PC), o voltar do aplicativo e os textos nas cinco línguas (cerca de 9 KB).
// 2,58 MB com a pergunta de excluir personagem (excluir-heroi.js, cerca de 5 KB; a versão de antes já estava a menos de 1 KB do limite); a cena e os ícones são imagens do Lobby.
// 2,62 MB com o farm offline (a janela da volta, a seção do Farm manager e os textos nas cinco línguas: cerca de 14 KB) e a marca de VIP.
// 2,64 MB com o filtro de itens (filtro-caca.js e .css, cerca de 17 KB) e a Loja do VIP (vitrine.js e .css, cerca de 17 KB), com os textos.
// 2,66 MB com os 30 pets da lista de 29/12/2026 (a tabela, as medidas das folhas, as passivas e os textos nas cinco línguas: cerca de 18 KB); os desenhos são baixados só quando o pet aparece.
// 2,67 MB com a barra ‹ 2/3 › que passa os slots no celular (passa.js e passa.css, cerca de 9 KB).
// 2,75 MB com a batalha de guildas contra o Varkhun (varkhun*.js, cerca de 78 KB com os textos nas cinco línguas); a arena e o chefe (1 MB) só são baixados por quem entra.
assert(start < 2.75e6, 'O código inicial passou de 2,75 MB: '+start)
// WebP com menos de 30 bytes não abre no Safari/WebKit: uma imagem vazia dessas deixava a praça inteira sem cenário.
for (const f of fs.readdirSync('.').filter(f => f.endsWith('.js'))) for (const m of fs.readFileSync(f, 'utf8').matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]{4,60})(?![A-Za-z0-9+/=])/g))
  assert(Buffer.from(m[1], 'base64').length >= 30, f + ': WebP de menos de 30 bytes; use PNG')
const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))
assert(config.headers.some(h => h.source === '/a/(.*)' && h.headers[0].value.includes('immutable')))
// Nenhum outro site pode exibir o jogo dentro dele
const gerais = Object.fromEntries(config.headers.find(h => h.source === '/(.*)').headers.map(h => [h.key, h.value]))
assert.equal(gerais['X-Frame-Options'], 'SAMEORIGIN')
assert.equal(gerais['Content-Security-Policy'], "frame-ancestors 'self'")
console.log('Site dividido OK ·', files.length, 'arquivos ·', links, 'endereços conferidos · código', (start / 1e6).toFixed(2), 'MB')
// O canal ao vivo da party (ao-vivo.js) fala por WebSocket com os mesmos bancos: a página precisa permitir wss, senão ele nunca liga.
{const pagina=require('node:fs').readFileSync(require('node:path').join(__dirname,'dist/index.html'),'utf8');for(const b of Object.values(require('./banco.json')))assert(pagina.includes(b.url.replace('https:','wss:')),'connect-src sem '+b.url)}
