// O fundo da Loja (vitrine.js): a loja da rua do mercado, tirada da cena de verdade da cidade (lateral-vida.js + lateral-cenas.js), 1 px = 1 px do jogo.
// Uso, em src/web: CHROMIUM_PATH=... node ferramentas/vitrine-cena.cjs [prova.png]   grava arte/entrada/vitrine-cena.webp
// Rode de novo quando a arte da rua do mercado mudar. RECORTE: ponto da rua (px) que fica no meio, largura, altura e quanto de chão aparece.
'use strict'
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const RECORTE=(process.env.RECORTE||'1000,232,112,38').split(',').map(Number),web=path.join(__dirname,'..'),le=f=>fs.readFileSync(path.join(web,f),'utf8')
;(async()=>{
 const nav=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}),pg=await nav.newPage();await pg.setContent('<body></body>')
 let js='';const cen=le('lateral-cenas.js');for(const [,m] of cen.matchAll(/([a-z_]+):LATERAL_[A-Z_]+/g))js+=le(m==='casa'?'lateral-arte.js':'lateral-arte-'+m.replace('_','-')+'.js')
 await pg.addScriptTag({content:js+le('lateral-vida.js')+cen+';window.LateralCenas=LateralCenas'})
 const r=await pg.evaluate(async([meio,W,H,chao])=>{
  await LateralCenas.carrega('cidade2');const VW=640,VH=400,cx=meio-VW/2,cy=1000-300,c=document.createElement('canvas');c.width=VW;c.height=VH;const q=c.getContext('2d');q.imageSmoothingEnabled=false
  for(let k=0;k<16;k++){q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,VW,VH);q.translate(-cx,-cy);LateralCenas.fundo(q,'cidade2',0,1000,cx,cy,VW,VH,3+k*.09)}
  const o=document.createElement('canvas');o.width=W;o.height=H;o.getContext('2d').drawImage(c,(VW-W)/2,300+chao-H,W,H,0,0,W,H);return {webp:o.toDataURL('image/webp',1),png:o.toDataURL('image/png')}},RECORTE)
 await nav.close();const grava=(f,u)=>fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'))
 if(process.argv[2])grava(process.argv[2],r.png);if(!process.env.RECORTE)grava(path.join(web,'arte/entrada/vitrine-cena.webp'),r.webp)
 console.log('vitrine-cena',Math.round(r.webp.length*.75/1024)+' KB')
})().catch(e=>{console.error(e.message);process.exitCode=1})
