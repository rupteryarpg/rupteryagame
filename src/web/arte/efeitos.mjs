// Gera o que o jogo usa dos efeitos da lista (efeitos-lista.mjs), desenhados com a biblioteca pixelfx (arte/pixelfx, licença MIT):
//   efeitos-forno.js  a biblioteca e os efeitos usados, num arquivo só, que o Worker do jogo roda para montar as folhas no aparelho
//   efeitos-meta.js   o tempo de cada quadro, para o jogo saber a duração antes de a folha ficar pronta
// Uso, em src/web: node arte/efeitos.mjs            (precisa do esbuild: npm i --no-save esbuild, ou NODE_PATH com ele)
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {LISTA} from './efeitos-lista.mjs'
import {tempos,quadros} from './efeitos-assa.mjs'
const AQUI=dirname(fileURLToPath(import.meta.url)),WEB=join(AQUI,'..'),FX=join(AQUI,'pixelfx/src/fx')
const mods={},meta={};let ruins=0
for(const [n,e] of Object.entries(LISTA)){
 const arq=join(FX,e.fx+'.js');if(!existsSync(arq)){console.error(n,': não existe',e.fx);ruins++;continue}
 const mod=mods[e.fx]??=await import(pathToFileURL(arq).href),m={duration:1,...mod.meta},T=tempos(e,m),laco=e.laco??!!m.loop
 // O efeito que termina vazio acaba no último quadro com desenho.
 const Q=[...quadros(e,mod)],cheio=Q.map(q=>!!(q.frente||q.tras)),fim=cheio.lastIndexOf(true);if(fim<0){console.error(n,': sai vazio');ruins++;continue}
 const V=laco?T:T.slice(0,fim+1),q=[0];for(const [,r] of V)q.push(q.at(-1)+r)
 meta[n]={q,...(laco?{l:1}:{}),...(Q.some(x=>x.tras)?{t:1}:{}),...(e.pico!==undefined?{p:+(q[Math.max(0,V.findIndex(([t])=>t>=e.pico-1e-6))]*.02).toFixed(3)}:{}),...(e.pivo?{c:-e.pivo[1]}:{}),...(m.actor?{a:1}:{})}
}
if(ruins)process.exit(1)
const usados=Object.keys(mods).sort(),entrada=join(AQUI,'.forno.mjs')
writeFileSync(entrada,`import {assa,variante} from './efeitos-assa.mjs'\nimport {LISTA,TINTAS} from './efeitos-lista.mjs'\n${usados.map((u,i)=>`import * as m${i} from './pixelfx/src/fx/${u}.js'`).join('\n')}\nconst M={${usados.map((u,i)=>`'${u}':m${i}`).join(',')}}
const forno=self.RPForno=n=>{const e=variante(LISTA,n,TINTAS);return assa(e,M[e.fx])}
// O Worker devolve a imagem pronta para desenhar; onde não há ImageBitmap, vão os pixels.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=async({data:n})=>{let r;try{r=forno(n)}catch(e){return self.postMessage({n,erro:String(e).slice(0,200)})}
 try{const im=await createImageBitmap(new ImageData(r.buf,r.w,r.h));self.postMessage({n,w:r.w,h:r.h,f:r.f,t:r.t,im},[im])}catch{self.postMessage({n,...r},[r.buf.buffer])}}\n`)
const esbuild=createRequire(import.meta.url)(process.env.ESBUILD||'esbuild')
const r=await esbuild.build({entryPoints:[entrada],bundle:true,minify:true,format:'iife',target:'es2020',write:false,legalComments:'none',charset:'utf8'});rmSync(entrada)
const lic=readFileSync(join(AQUI,'pixelfx/LICENSE'),'utf8').trim(),nota=readFileSync(join(AQUI,'pixelfx/NOTICE.md'),'utf8').split('\n\n').slice(1,3).join('\n\n').replace(/[*`]/g,'').trim()
writeFileSync(join(WEB,'efeitos-forno.js'),`/*! Efeitos do Rupterya, desenhados com pixelfx (https://github.com/patch-gg/pixelfx). Gerado por arte/efeitos.mjs; não editar à mão.\n\n${lic}\n\n${nota}\n*/\n`+r.outputFiles[0].text)
writeFileSync(join(WEB,'efeitos-meta.js'),'// Gerado por arte/efeitos.mjs. Não editar à mão. q: tique (20 ms) em que cada quadro começa · l: laço · t: tem parte atrás do personagem · p: segundo do impacto · c: apoio no peito, a tantos px do pé · a: veste o corpo de quem recebe.\nconst EFEITOS='+JSON.stringify(meta)+';\n')
const kb=f=>(readFileSync(join(WEB,f)).length/1024).toFixed(0)+' KB'
console.log(Object.keys(meta).length,'efeitos do jogo,',usados.length,'da biblioteca · efeitos-forno.js',kb('efeitos-forno.js'),'· efeitos-meta.js',kb('efeitos-meta.js'))
