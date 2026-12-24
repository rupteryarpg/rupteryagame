'use strict'
// Idiomas sem navegador: os quatro dicionários têm os mesmos textos, guardam números e variáveis, e a letra chinesa tem todos os caracteres.
const fs=require('node:fs'),assert=require('node:assert/strict')
const L=['en','es','ru','zh'],D=Object.fromEntries(L.map(l=>[l,JSON.parse(fs.readFileSync('idiomas/'+l+'.json','utf8'))]))
const vars=t=>(t.match(/\{\d+\}/g)||[]).sort().join(),nums=t=>(t.match(/#/g)||[]).length
let erros=[]
const todos=new Set(L.flatMap(l=>Object.keys(D[l])))
for(const pt of todos)for(const l of L){
 const v=D[l][pt]
 if(v===undefined){erros.push(l+' sem: '+pt);continue}
 if(v===0)continue
 if(typeof v!=='string'||!v.trim())erros.push(l+' vazio: '+pt)
 else if(vars(v)!==vars(pt))erros.push(l+' variáveis: '+pt+' → '+v)
 else if(nums(v)!==nums(pt))erros.push(l+' números: '+pt+' → '+v)
 else if(/[—–]/.test(v)&&!/[—–]/.test(pt))erros.push(l+' travessão: '+v)
}
const tem=new Set(fs.readFileSync('idiomas/chines.txt','utf8')),falta=new Set()
for(const v of Object.values(D.zh))if(v)for(const c of v)if(c.codePointAt(0)>=0x2E80&&!tem.has(c))falta.add(c)
if(falta.size)erros.push('letra chinesa sem: '+[...falta].join('')+' (rode python3 arte/letras/chines.py)')
assert.equal(erros.length,0,erros.slice(0,40).join('\n'))
// O motor, com uma página de mentira: moldes, números de cada língua, maiúsculas e nome de jogador.
const vm=require('node:vm'),{webcrypto}=require('node:crypto')
const nada=()=>{},el={classList:{add:nada,remove:nada},dataset:{},style:{setProperty:nada,removeProperty:nada},append:nada,setAttribute:nada,children:[]}
class Element{}
class Node{get textContent(){return ''}set textContent(v){}}
const w={window:null,document:{documentElement:el,readyState:'complete',querySelector:()=>null,createTreeWalker:()=>({currentNode:null,nextNode:()=>null}),nodeType:9},navigator:{languages:['pt-BR']},localStorage:{length:0,getItem:()=>null,setItem:nada,key:nada},Node,Element,MutationObserver:class{observe(){}},CustomEvent:class{},addEventListener:nada,dispatchEvent:nada,setTimeout,clearTimeout,Promise,JSON,Map,Set,WeakMap,Object,String,RegExp,Error,console}
w.window=w;w.RP_IDIOMAS=D;vm.runInNewContext(fs.readFileSync('idioma.js','utf8'),w)
const R=w.RPIdioma,ig=(a,b)=>assert.equal(R.T(a),b,a)
;(async()=>{
 ig('Mochila','Mochila');assert(await R.trocar('en'))
 ig('1.500 ouro','1,500 gold');ig('2,5%','2.5%');ig('Nv. 53','Lv. 53');ig('MOCHILA','BACKPACK');ig('Uma frase que não existe xyz','Uma frase que não existe xyz')
 R.nomes.add('Zé da Chuva');ig('Zé da Chuva · Nv. 12','Zé da Chuva · Lv. 12')
 assert(await R.trocar('ru'));ig('171.200','171\u00A0200');assert(await R.trocar('zh'));ig('Mochila','背包');assert(await R.trocar('es'));ig('1.500','1.500');assert(await R.trocar('pt'));ig('Mochila','Mochila')
 // Navegador novo abre na língua dele e continua nela na segunda visita, quando o jogo já deixou coisas guardadas; quem já jogava fica em português.
 const abre=async(m,lg)=>{const g={get length(){return m.size},key:n=>[...m.keys()][n],getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))},x={...w,navigator:{languages:[lg]},localStorage:g};x.window=x;vm.runInNewContext(fs.readFileSync('idioma.js','utf8'),x);await new Promise(r=>setTimeout(r,20));return x.RPIdioma.atual}
 const novo=new Map();assert.equal(await abre(novo,'en-US'),'en');novo.set('rp-consumiveis-v1','[]');assert.equal(await abre(novo,'en-US'),'en','segunda visita');assert.equal(await abre(new Map([['rp-consumiveis-v1','[]']]),'en-US'),'pt');assert.equal(await abre(new Map(),'fr-FR'),'pt')
 console.log('Idiomas OK ·',todos.size,'textos ·',L.length+1,'línguas ·',tem.size-1,'caracteres chineses')
})().catch(e=>{console.error(e);process.exit(1)})
