// Prova de qualquer cena de lado fora do jogo, com o motor de verdade (lateral-vida.js e lateral-cenas.js) num canvas e heróis de medida.
// node ferramentas/prova-cena.cjs <cenas, com vírgula> [centros=-130,385,900,1415] [pc|cel|pe|tira|tirape] [segundos=3] [nome] [custo]
// Grava em $OUT (padrão: pasta temporária "provas-rupterya"). "custo" mede o tempo de desenho. É a entrada de leitura.py e de regua.py cena.
const fs=require('fs'),path=require('path'),W=path.join(__dirname,'..')+'/',OUT=(process.env.OUT||path.join(require('os').tmpdir(),'provas-rupterya'))+'/'
const {chromium}=require('playwright')
const [,,chaves,cxs='-130,385,900,1415',tela='pc',ts='3',nome,custo]=process.argv
const TELA={pc:[516,290],cel:[628,290],pe:[290,628],tira:[2308,290],tirape:[2308,628]}[tela]
;(async()=>{fs.mkdirSync(OUT,{recursive:true})
 const nav=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']}),pg=await nav.newPage();const erros=[];pg.on('pageerror',e=>erros.push(e.message+' '+(e.stack||'').slice(0,300)));pg.on('console',m=>m.type()==='error'&&erros.push(m.text()))
 const le=f=>fs.readFileSync(W+f,'utf8'),L=chaves.split(',')
 // Só a arte dos mapas pedidos entra de verdade; os outros ficam vazios. Vorgath acompanha a dungeon dele, que usa a mesma lava.
 const cen=le('lateral-cenas.js'),mapas=[...cen.matchAll(/([a-z_]+):(LATERAL_[A-Z_]+)/g)].map(q=>[q[1],q[2]]),quer=m=>L.some(k=>k.replace(/\de?$/,'')===m)||m==='vorgath'&&L.some(k=>k.startsWith('dg_vorgath'))
 let js='';for(const [m,c] of mapas)js+=quer(m)?le(m==='casa'?'lateral-arte.js':'lateral-arte-'+m.replace('_','-')+'.js'):`const ${c}={arte:{},cenas:{}};\n`
 if(process.env.ENT&&fs.existsSync(W+'lateral-arte-entradas.js'))js+=le('lateral-arte-entradas.js')+'window.ENTR=LATERAL_ENTRADAS;\n';js+=le('lateral-vida.js')+cen+';window.LateralCenas=LateralCenas;window.LateralVida=LateralVida;'
 const regua='data:image/png;base64,'+fs.readFileSync(W+'arte/lateral/herois.png').toString('base64')
 await pg.setContent('<body style="margin:0;background:#333"></body>');await pg.addScriptTag({content:js})
 const r=await pg.evaluate(async([L,cxs,ts,[vw,vh],regua,custo,ent])=>{
  const im=new Image();im.src=regua;await im.decode();const G=[[0,60],[62,56],[125,50],[190,40],[235,65],[300,70]]
  const YH=1000,out={};const EI={};if(window.ENTR)for(const k in ENTR){const i=new Image();i.src=ENTR[k].src;await i.decode();EI[k]=i};const c=document.createElement('canvas');c.width=vw;c.height=vh;const g=c.getContext('2d');g.imageSmoothingEnabled=false
  const esc=(k,cx,t,g,vw,vh)=>{const cy=YH-Math.round(vh*.4);g.save();g.translate(-cx,-cy);LateralCenas.fundo(g,k,0,YH,cx,cy,vw,vh,t)
   const EN=window.ENTR&&(ent[k]||[]).map(([m,x])=>{const e=ENTR[m],q=Math.floor(t*8)%e.n;g.drawImage(EI[m],q*e.w,0,e.w,e.h,x-(e.w>>1),YH+e.pe-e.h,e.w,e.h)})
   ;[[90,75,0],[300,40,3],[470,105,1],[700,140,5],[880,60,2],[1050,110,4],[1230,75,0],[1420,40,1],[1600,120,2],[1780,80,3],[1960,100,0]].forEach(([x,y,i])=>{const [a,w]=G[i];g.fillStyle='#0006';g.beginPath();g.ellipse(x,YH+y,13,5,0,0,7);g.fill();g.drawImage(im,a,0,w,64,x-(w>>1),YH+y-60,w,64)})
   LateralCenas.frente(g,k,0,YH,cx,cy,vw,vh,t);g.restore()}
  for(const k of L){await LateralCenas.carrega(k);const N=cxs.length*ts.length,col=vw>1000?1:vw<400?Math.min(N,6):2,lin=Math.ceil(N/col),o=document.createElement('canvas');o.width=col*(vw+6)-6;o.height=lin*(vh+6)-6;const h=o.getContext('2d');h.fillStyle='#fff';h.fillRect(0,0,o.width,o.height);let n=0
   for(const cx of cxs)for(const t of ts){for(let q=0;q<14;q++)esc(k,cx,t-1.2+q*.09,g,vw,vh);g.clearRect(0,0,vw,vh);esc(k,cx,t,g,vw,vh);h.drawImage(c,(n%col)*(vw+6),Math.floor(n/col)*(vh+6));n++}
   out[k]={png:o.toDataURL('image/png')}
   if(custo){const C=document.createElement('canvas');C.width=1280;C.height=720;const G2=C.getContext('2d'),s=720/290;G2.imageSmoothingEnabled=false;const v=[];for(const cx of cxs){let soma=0,m=0;const D=[];document.body.appendChild(C);for(let q=0;q<150;q++){await new Promise(requestAnimationFrame);const t0=performance.now();G2.save();G2.scale(s,s);const cy=YH-116;G2.translate(-cx-q*.6,-cy);LateralCenas.fundo(G2,k,0,YH,cx+q*.6,cy,516,290,20+q/60);LateralCenas.frente(G2,k,0,YH,cx+q*.6,cy,516,290,20+q/60);G2.restore();const d=performance.now()-t0;if(q>29){soma+=d;m=Math.max(m,d);D.push(d)}}G2.getImageData(0,0,1,1);D.sort((a,b)=>a-b);v.push([cx,+D[60].toFixed(2),+D[108].toFixed(2)])}out[k].custo=v;out[k].mem={poses_MB:+(LateralVida.gasto/1048576).toFixed(1)}}}
  return out},[L,cxs.split(',').map(Number),ts.split(',').map(Number),TELA,regua,custo,JSON.parse(process.env.ENT||'{}')])
 for(const k in r){const f=OUT+(nome||k+'-'+tela)+(Object.keys(r).length>1&&nome?'-'+k:'')+'.png';fs.writeFileSync(f,Buffer.from(r[k].png.split(',')[1],'base64'));console.log(f,r[k].custo?JSON.stringify(r[k].custo)+' '+JSON.stringify(r[k].mem):'')}
 if(erros.length)console.log('ERROS',erros.slice(0,5).join('\n'));await nav.close()})().catch(e=>{console.error(String(e).slice(0,900));process.exit(1)})
