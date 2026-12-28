// Miniaturas das caçadas para os cartões da Casa de Caça, tiradas das cenas de verdade (lateral-vida.js + lateral-cenas.js).
// Uso, em src/web: CHROMIUM_PATH=... node ferramentas/miniaturas-hunts.cjs [prova.png]   grava miniaturas.css
// e balcao-arte.js (fundo da janela do Ferreiro, do Alquimista e da Encantadora, recortado da cena da casa).
// Cada linha: mapa, cena e o ponto do trecho (px) que fica no meio. Rode de novo quando o cenário mudar.
'use strict'
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const LISTA=[['legacy','cursed1',1240],['esgotos','esgoto2',700],['bosque','bosque2',690],['templo','cnossos2',1000],['olimpo','altheon1',1330],['atrio','atrio2',700],['estige','nerethis1',655],['ceu','eter2',1420],['harpias','harpias1',1750],['muralhas','muralhas2',620],['coroa','coroa2',900],['hades','vorgath2',1370],['plague','plague1',980],['hades2','fundo3',1000],['cais','cais1',1240],['fundicao','fundicao1',420],['pomar','pomar1',420],['salinas','salinas1',1012],['mosteiro','mosteiro2',1006],['caravana','caravana1',599],['geleira','geleira2',1023],['piche','piche2',1024],['teatro','teatro1',1024],['jardimossos','jardimossos1',1022],['estacao','estacao1',1000],['barragem','barragem2',1026],['enxame','enxame1',1018],['mangueolhos','mangueolhos2',1029],['arquivo','arquivo1',1028],['recife','recife2',1021],['invertida','invertida1',1029],['poco','poco2',1030],['ossario','ossario2',1026],['bazar','bazar1',1017]]
// Canto de cada morador na cena `casa`: esquerda e alto do recorte, em px, contados da coluna 24 e do pé da parede.
const CANTOS=[[-42,-56],[176,-86],[284,-92]],BW=90,BH=50
const W=172,H=58,Z=2,web=path.join(__dirname,'..'),le=f=>fs.readFileSync(path.join(web,f),'utf8')
;(async()=>{
 const nav=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}),pg=await nav.newPage();await pg.setContent('<body></body>')
 let js='';const cen=le('lateral-cenas.js');for(const [,m] of cen.matchAll(/([a-z_]+):LATERAL_[A-Z_]+/g))js+=le(m==='casa'?'lateral-arte.js':'lateral-arte-'+m.replace('_','-')+'.js')
 await pg.addScriptTag({content:js+le('lateral-vida.js')+cen+';window.LateralCenas=LateralCenas'})
 const r=await pg.evaluate(async([L,W,H,Z,CANTOS,BW,BH])=>{const o=document.createElement('canvas');o.width=W;o.height=H*L.length;const g=o.getContext('2d');g.imageSmoothingQuality='high';const falta=[]
  for(const [n,[mapa,cena,meio]] of L.entries()){if(!LateralCenas.CENAS[cena]){falta.push(cena);continue}await LateralCenas.carrega(cena)
   const c=document.createElement('canvas'),vw=W*Z,vh=H*Z,YH=1000,cx=Math.round(meio-vw/2),cy=YH-Math.round(vh*.74);c.width=vw;c.height=vh;const q=c.getContext('2d');q.imageSmoothingEnabled=false
   for(let k=0;k<16;k++){q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,vw,vh);q.translate(-cx,-cy);LateralCenas.fundo(q,cena,0,YH,cx,cy,vw,vh,3+k*.09)}
   g.drawImage(c,0,n*H,W,H)}
  // Aqui o pixel fica inteiro: o CSS mostra em dobro.
  const b=document.createElement('canvas');b.width=BW*CANTOS.length;b.height=BH;const q=b.getContext('2d');await LateralCenas.carrega('casa')
  for(const [n,[x,y]] of CANTOS.entries())for(let k=0;k<16;k++){const c=document.createElement('canvas');c.width=516;c.height=290;const d=c.getContext('2d'),cx=x-200,cy=1000-116;d.translate(-cx,-cy);LateralCenas.fundo(d,'casa',0,1000,cx,cy,516,290,3+k*.09);if(k===15)q.drawImage(c,200,1000+y-cy,BW,BH,n*BW,0,BW,BH)}
  return {falta,webp:o.toDataURL('image/webp',.9),png:o.toDataURL('image/png'),balcao:b.toDataURL('image/webp',1),balcaoPng:b.toDataURL('image/png')}},[LISTA,W,H,Z,CANTOS,BW,BH])
 await nav.close()
 fs.writeFileSync(path.join(web,'miniaturas.css'),'/* Gerado por ferramentas/miniaturas-hunts.cjs. Não editar à mão. */\nhtml body :is(#ol-guide,#rp-wiki) .ol-carta>i{background-image:url('+r.webp+')}\n'+LISTA.map(([m],n)=>'html body :is(#ol-guide,#rp-wiki) .ol-carta[data-floor='+m+']>i{background-position:50% -'+n*H+'px}').join('\n')+'\n')
 fs.writeFileSync(path.join(web,'balcao-arte.js'),"// Gerado por ferramentas/miniaturas-hunts.cjs. Não editar à mão. Fundo da janela dos moradores: o canto do Ferreiro, do Alquimista e da Encantadora na casa, 90 × 50 px cada.\nconst BALCAO_ARTE='"+r.balcao+"';\n")
 if(process.argv[2]){fs.writeFileSync(process.argv[2],Buffer.from(r.png.split(',')[1],'base64'));fs.writeFileSync(process.argv[2].replace('.png','-balcao.png'),Buffer.from(r.balcaoPng.split(',')[1],'base64'))}
 console.log(LISTA.length-r.falta.length,'miniaturas ·',Math.round(r.webp.length*.75/1024)+' KB',r.falta.length?'· sem arte: '+r.falta:'')
})().catch(e=>{console.error(e.message);process.exitCode=1})
