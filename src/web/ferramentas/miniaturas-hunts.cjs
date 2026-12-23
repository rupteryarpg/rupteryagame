// Miniaturas das caçadas para os cartões da Casa de Caça, tiradas das cenas de verdade (lateral-vida.js + lateral-cenas.js).
// Uso, em src/web: CHROMIUM_PATH=... node ferramentas/miniaturas-hunts.cjs [prova.png]   grava miniaturas.css
// Cada linha: mapa, cena e o ponto do trecho (px) que fica no meio. Rode de novo quando o cenário mudar.
'use strict'
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const LISTA=[['legacy','cursed1',1180],['esgotos','esgoto2',700],['bosque','bosque2',420],['templo','cnossos2',1000],['olimpo','altheon1',1150],['atrio','atrio2',700],['estige','nerethis2',900],['ceu','eter2',1420],['harpias','harpias1',1750],['muralhas','muralhas2',620],['coroa','coroa2',900],['hades','vorgath2',900]]
const W=172,H=58,Z=2,web=path.join(__dirname,'..'),le=f=>fs.readFileSync(path.join(web,f),'utf8')
;(async()=>{
 const nav=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}),pg=await nav.newPage();await pg.setContent('<body></body>')
 let js='';const cen=le('lateral-cenas.js');for(const [,m] of cen.matchAll(/([a-z_]+):LATERAL_[A-Z_]+/g))if(fs.existsSync(path.join(web,'lateral-arte-'+m.replace('_','-')+'.js')))js+=le('lateral-arte-'+m.replace('_','-')+'.js')
 await pg.addScriptTag({content:js+le('lateral-vida.js')+cen+';window.LateralCenas=LateralCenas'})
 const r=await pg.evaluate(async([L,W,H,Z])=>{const o=document.createElement('canvas');o.width=W;o.height=H*L.length;const g=o.getContext('2d');g.imageSmoothingQuality='high';const falta=[]
  for(const [n,[mapa,cena,meio]] of L.entries()){if(!LateralCenas.CENAS[cena]){falta.push(cena);continue}await LateralCenas.carrega(cena)
   const c=document.createElement('canvas'),vw=W*Z,vh=H*Z,YH=1000,cx=Math.round(meio-vw/2),cy=YH-Math.round(vh*.74);c.width=vw;c.height=vh;const q=c.getContext('2d');q.imageSmoothingEnabled=false
   for(let k=0;k<16;k++){q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,vw,vh);q.translate(-cx,-cy);LateralCenas.fundo(q,cena,0,YH,cx,cy,vw,vh,3+k*.09)}
   g.drawImage(c,0,n*H,W,H)}
  return {falta,webp:o.toDataURL('image/webp',.9),png:o.toDataURL('image/png')}},[LISTA,W,H,Z])
 await nav.close()
 fs.writeFileSync(path.join(web,'miniaturas.css'),'/* Gerado por ferramentas/miniaturas-hunts.cjs. Não editar à mão. */\nhtml body #ol-guide .ol-carta>i{background-image:url('+r.webp+')}\n'+LISTA.map(([m],n)=>'html body #ol-guide .ol-carta[data-floor='+m+']>i{background-position:50% -'+n*H+'px}').join('\n')+'\n')
 if(process.argv[2])fs.writeFileSync(process.argv[2],Buffer.from(r.png.split(',')[1],'base64'))
 console.log(LISTA.length-r.falta.length,'miniaturas ·',Math.round(r.webp.length*.75/1024)+' KB',r.falta.length?'· sem arte: '+r.falta:'')
})().catch(e=>{console.error(e.message);process.exitCode=1})
