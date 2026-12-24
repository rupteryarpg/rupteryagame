// Nada pode passar sem que o revisor aprove (pedido do dono, 24/12/2026): quest marcada como pronta precisa do selo em dia em cada peça.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
process.chdir(__dirname)
const selo=require('./ferramentas/selo.cjs'),G=JSON.parse(fs.readFileSync('quests.json','utf8')),L=JSON.parse(fs.readFileSync(selo.LISTA,'utf8')),S=JSON.parse(fs.readFileSync(selo.SELOS,'utf8')).selos
// 1. A lista está inteira: cada item tem o que conferir e como; cada peça tem tipo e fonte que existem; todo selo é de peça conhecida.
for(const [tipo,l] of Object.entries(L))if(Array.isArray(l)){assert.equal(new Set(l.map(i=>i[0])).size,l.length,tipo+': item repetido');for(const i of l)assert(i.length===3&&i.every(t=>t.length>2),tipo+': '+i)}
for(const p of Object.keys(L.pecas)){assert(selo.itens(p).length>=5,p+': lista curta');assert.match(selo.impressao(p),/^[0-9a-f]{24}$/)}
for(const [q,usa] of Object.entries(L.usa)){assert(G.lista.some(x=>x.id===q),'quest desconhecida em usa: '+q);for(const p of usa)assert(L.pecas[p],q+' usa peça sem lista: '+p)}
for(const p of Object.keys(S))assert(L.pecas[p],'selo de peça desconhecida: '+p)
// 2. O selo recusa laudo incompleto, sem prova ou com reprovação, e não escreve nada.
const antes=fs.readFileSync(selo.SELOS,'utf8'),tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'selo-')),'laudo.json'),p=Object.keys(L.pecas)[0],fala=console.log,cheio=()=>Object.fromEntries(selo.itens(p).map(([id])=>[id,{r:'passou',prova:'imagem vista e medida nesta revisão'}]))
console.log=()=>{}
try{for(const estraga of [q=>delete q.pixel,q=>q.pixel={r:'não passou',prova:'imagem vista e medida nesta revisão'},q=>q.pixel={r:'não deu para conferir',prova:'faltou a imagem do celular'},q=>q.pixel={r:'passou',prova:'ok'},q=>q.pixel={r:'passou com motivo',prova:'imagem vista e medida nesta revisão'}]){
 const q=cheio();estraga(q);fs.writeFileSync(tmp,JSON.stringify({itens:q}));assert.equal(selo.aprova(p,tmp),1);assert.equal(fs.readFileSync(selo.SELOS,'utf8'),antes)}}finally{console.log=fala}
// 3. Quest pronta sem selo em dia não passa; no jogo montado ela sai fechada de qualquer jeito.
const f=selo.faltas(G),abertas=Object.keys(f),ruins=abertas.filter(q=>f[q].length)
assert(!ruins.length,'Quest pronta sem o selo do revisor:\n  '+ruins.map(q=>q+': '+f[q].join(', ')).join('\n  ')+'\n  Passe a peça pelo agente revisor-do-padrao (node ferramentas/selo.cjs lista <peça>).')
console.log('Aprovação OK · '+abertas.length+' quests abertas, '+Object.keys(L.pecas).length+' peças com selo em dia')
