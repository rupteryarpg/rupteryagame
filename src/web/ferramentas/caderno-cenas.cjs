// O lugar de cada monstro para a página do Caderno de Caça (caderno.js), tirado das cenas de verdade (lateral-vida.js + lateral-cenas.js), com o pixel do jogo.
// Uso, em src/web: CHROMIUM_PATH=... node ferramentas/caderno-cenas.cjs [prova.png]   grava caderno-cenas.js. Rode de novo quando entrar uma caçada,
// dungeon, ruptura ou sala de chefe, ou quando o cenário mudar. As caçadas e o trecho de cada uma vêm da lista de miniaturas-hunts.cjs.
'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{chromium}=require('playwright')
const web=path.join(__dirname,'..'),le=f=>fs.readFileSync(path.join(web,f),'utf8'),W=200,H=76
const HUNTS=vm.runInNewContext(/const LISTA=(\[\[.*?\]\])[;,\n]/s.exec(le('ferramentas/miniaturas-hunts.cjs'))[1])
// Meio do trecho (px), onde o padrão (1000) não fica bom.
const MEIO=JSON.parse('{}')
const LISTA=[...HUNTS]
for(const d of Object.values(JSON.parse(le('dungeon.json')).mapas))if(!LISTA.some(l=>l[0]==='d_'+d.tema))LISTA.push(['d_'+d.tema,d.cenas[0],MEIO['d_'+d.tema]||1000])
{const Q=JSON.parse(le('quests.json')).mapas;for(const [k,m] of Object.entries(JSON.parse(le('rupturas.json')).mundos))LISTA.push(['r_'+k,(m.cenas||Q[m.mapaQuest].cenas)[0],MEIO['r_'+k]||1000])}
// As salas de chefe, na ordem de Salas.chefes (salas.js).
vm.runInNewContext(/const cenas=(\[.*?\])/.exec(le('salas.js'))[1]).forEach((c,n)=>LISTA.push(['s_'+n,c,MEIO['s_'+n]||1000]))
;(async()=>{
 const nav=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}),pg=await nav.newPage();await pg.setContent('<body></body>')
 let js='';const cen=le('lateral-cenas.js');for(const [,m] of cen.matchAll(/([a-z_]+):LATERAL_[A-Z_]+/g))js+=le(m==='casa'?'lateral-arte.js':'lateral-arte-'+m.replace('_','-')+'.js')
 await pg.addScriptTag({content:js+le('lateral-vida.js')+cen+';window.LateralCenas=LateralCenas'})
 const r=await pg.evaluate(async([L,W,H])=>{const o=[],falta=[],prova=document.createElement('canvas');prova.width=W*5;prova.height=H*Math.ceil(L.length/5);const pg=prova.getContext('2d')
  for(const [n,[lugar,cena,meio]] of L.entries()){if(!LateralCenas.CENAS[cena]){falta.push(cena);continue}await LateralCenas.carrega(cena)
   const c=document.createElement('canvas'),YH=1000,cx=Math.round(meio-W/2),cy=YH+17-(H-9);c.width=W;c.height=H;const q=c.getContext('2d');q.imageSmoothingEnabled=false
   for(let k=0;k<16;k++){q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,W,H);q.translate(-cx,-cy);LateralCenas.fundo(q,cena,0,YH,cx,cy,W,H,3+k*.09)}
   o.push([lugar,c.toDataURL('image/webp',.92),c.toDataURL('image/png')]);pg.drawImage(c,n%5*W,Math.floor(n/5)*H)}
  return {o,falta,prova:prova.toDataURL('image/png')}},[LISTA,W,H])
 await nav.close()
 let webp=r.o.map(([k,w,p])=>[k,w.startsWith('data:image/webp')?w:p])
 fs.writeFileSync(path.join(web,'caderno-cenas.js'),'// Gerado por ferramentas/caderno-cenas.cjs. Não editar à mão. O lugar de cada monstro no Caderno de Caça, '+W+' × '+H+' px.\nconst CADERNO_CENAS='+JSON.stringify({w:W,h:H,lugares:Object.fromEntries(webp)})+';\n')
 if(process.argv[2])fs.writeFileSync(process.argv[2],Buffer.from(r.prova.split(',')[1],'base64'))
 console.log(r.o.length,'lugares ·',Math.round(webp.reduce((a,l)=>a+l[1].length,0)*.75/1024)+' KB',r.falta.length?'· sem arte: '+r.falta:'',LISTA.map((l,n)=>n+':'+l[0]).join(' '))
})().catch(e=>{console.error(e.message);process.exitCode=1})
