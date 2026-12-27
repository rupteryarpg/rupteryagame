// Fundo da carta do herói (carta.js): cada classe tem o seu lugar, recortado das cenas de verdade do jogo (lateral-vida.js + lateral-cenas.js), sem
// repintar nada, e reduzido à metade: a carta desenha a cena em dobro, com o pixel perto do pixel do herói (2,6), como no jogo. Junta também a moldura e as medalhas de arte/ui/carta.py e as raridades da mochila.
// Uso, em src/web, depois de python3 arte/ui/carta.py: node ferramentas/cenas-da-carta.cjs [prova.png]   grava carta-arte.js. Precisa do Playwright.
// Cada linha: classe, cena e o ponto do trecho (px) que fica no meio. Rode de novo quando o cenário mudar.
'use strict'
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright')
const LISTA=[['glad','vorgath1',735],['arch','bosque1',610],['viking','cume1',968],['mage','eter2',1455],['pyro','vorgath2',890],['clerig','coroa2',1235],['dwarf','bronze1',1240],['monk','altheon2',655],['cent','cnossos2',1050],['sam','ocaso1',1150]]
const W=248,H=222,PE=197,LINHA=46,web=path.join(__dirname,'..'),le=f=>fs.readFileSync(path.join(web,f),'utf8'),dado=f=>'data:image/webp;base64,'+fs.readFileSync(path.join(web,f)).toString('base64')
;(async()=>{
 let js='';const cen=le('lateral-cenas.js');for(const m of new Set([...cen.matchAll(/LATERAL_([A-Z_]+)/g)].map(x=>x[1].toLowerCase().replace(/_/g,'-')))){const f=m==='casa'?'lateral-arte.js':'lateral-arte-'+m+'.js';if(fs.existsSync(path.join(web,f)))js+=le(f)+';\n'}
 const casa=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end('<body></body>')}).listen(0,'127.0.0.1');await new Promise(r=>casa.on('listening',r))
 const nav=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}),pg=await nav.newPage();await pg.addInitScript(js+le('lateral-vida.js')+cen+';window.LateralCenas=LateralCenas');await pg.goto('http://127.0.0.1:'+casa.address().port+'/')
 const cenas={},prova=[]
 for(const [classe,cena,meio] of LISTA){
  const r=await pg.evaluate(async([cena,meio,W,H,PE,LINHA])=>{await LateralCenas.carrega(cena);const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.imageSmoothingEnabled=false
   const YH=1000,cx=Math.round(meio-W/2),cy=YH+LINHA-PE;for(let k=0;k<16;k++){q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,W,H);q.translate(-cx,-cy);LateralCenas.fundo(q,cena,0,YH,cx,cy,W,H,3+k*.09)}
   return c.toDataURL('image/png')},[cena,meio,W,H,PE,LINHA])
  const png=path.join(require('node:os').tmpdir(),'carta-'+classe+'.png');fs.writeFileSync(png,Buffer.from(r.split(',')[1],'base64'));prova.push(png.replace('.png','.webp'))
  require('node:child_process').execFileSync('python3',['-c',"import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').resize((124,111),Image.LANCZOS).quantize(200,method=Image.MEDIANCUT,dither=0).convert('RGB').save(sys.argv[2],lossless=True,quality=100,method=6)",png,png.replace('.png','.webp')])
  cenas[classe]='data:image/webp;base64,'+fs.readFileSync(png.replace('.png','.webp')).toString('base64')
 }
 await nav.close();casa.close()
 fs.writeFileSync(path.join(web,'carta-arte.js'),'// Gerado por ferramentas/cenas-da-carta.cjs. Não editar à mão. Moldura e medalhas: arte/ui/carta.py. O navegador só baixa quando uma carta abre.\nconst CARTA_ARTE='+JSON.stringify({moldura:dado('arte/carta/moldura.webp'),medalhas:dado('arte/entrada/ranking-medalhas.webp'),raridades:dado('arte/entrada/raridades.webp'),cenas})+'\n')
 if(process.argv[2])require('node:child_process').execFileSync('python3',['-c',"import sys;from PIL import Image\nL=[Image.open(f) for f in sys.argv[2:]];w,h=L[0].size;o=Image.new('RGB',(5*(w*4+6),2*(h*4+6)))\nfor i,m in enumerate(L):o.paste(m.convert('RGB').resize((w*4,h*4),0),(i%5*(w*4+6),i//5*(h*4+6)))\no.save(sys.argv[1])",process.argv[2],...prova])
 console.log(LISTA.length,'cenas ·',Math.round(fs.statSync(path.join(web,'carta-arte.js')).size/1024)+' KB');process.exit()
})().catch(e=>{console.error(e.message);process.exit(1)})
