// Campos dos Céus (pacote do usuário): Jardins do Éter, o andar "ceu" (antes Caelgard).
// Piso em 32 px por casa (2048 × 1536, céu transparente), ilhas e nuvens do atlas do pacote.
// Dados: ceus-dados.json → atlas e, por andar, { z, solidos (64 × 48), fx }
//  fx: cloud [k,x,y,escala,camada] em pixels de 16 · gates [x,y,tipo] em pixels de 16
//      falls [x,y] · wave [x,y,s] · decor [k,x,y,escala] em pixels de 32
// O céu, as nuvens e as rochas ficam por baixo; ondas, cachoeiras, plantas e portais por cima.
const CE=(()=>{
 const D=/* @json ceus-dados.json */null,atlas=D.atlas
 // Casas bloqueadas: 3072 bits em base64 (um por casa, 64 × 48).
 for(const k in D)if(k!=='atlas')if(typeof D[k]?.solidos==='string'){const b=atob(D[k].solidos),l=[];for(let i=0;i<3072;i++)if(b.charCodeAt(i>>3)>>(i&7)&1)l.push(i);D[k].solidos=l}
 const {abs,round,min,max,floor,ceil,cos,sin,PI}=Math,T=PI*2,W=1024,H=768
 const api={ok:false,tem:id=>!!D[id]&&id!=='atlas',solidos:id=>api.tem(id)?D[id].solidos:[]}
 let img={},ctx=null,cena=null,fixo=null,fixoId='',z=0,halo=[],ultimo='',ceus=[]
 const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return g}
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(round(x),round(y),w,h)}
 const hues=['90,211,255','255,62,15','255,112,17','172,97,255','255,196,60','42,255,168','255,17,68']
 function glow(x,y,r,k,a){
  if(!halo[k]){
   const l=document.createElement('canvas');l.width=l.height=96;const c=l.getContext('2d'),q=c.createRadialGradient(48,48,0,48,48,48)
   for(const [d,o] of [[0,1],[.31,.61],[.66,.17],[1,0]])q.addColorStop(d,'rgba('+hues[k]+','+o+')')
   c.fillStyle=q;c.fillRect(0,0,96,96);halo[k]=l
  }
  ctx.globalAlpha=max(0,min(1,a));ctx.drawImage(halo[k],round(x-r),round(y-r),2*r,2*r);ctx.globalAlpha=1
 }
 function piece(k,x,y,scale=.5){
  const [a,b,w,h]=atlas[k]
  ctx.drawImage(img.ilhas,a,b,w,h,round(x*2)/2,round(y*2)/2,round(w*scale*2)/2,round(h*scale*2)/2)
 }
 function redemoinho(x,y,k,t,p,perto){
  const f=floor((t%7.2)*20+1e-6)%48
  ctx.drawImage(img.portais,32*(f%8),k*288+48*floor(f/8),32,48,x-16,y-24,32,48)
  ctx.globalCompositeOperation='lighter'
  const cor=[0,5,4,3,6,4][k],brilho=['#deffff','#bbffe1','#fff0b4','#efceff','#ffdfbb','#ffffce'][k]
  glow(x,y,42,cor,(perto?.25:.16)+.04*sin(3*p));glow(x,y,18,cor,.12+.05*cos(6*p));glow(x,y+23,25,cor,.14)
  for(let i=0;i<18;i++){
   const a=(k?-1:1)*(p*3+i*2.39996),r=1.12+.22*sin(a*2+i),b=sin(p*5+i),u=x+cos(a)*14*r,v=y+sin(a)*20*r
   ctx.globalAlpha=.49+.45*b;rect(u,v,1,1,brilho)
   if(b>.87&&i%3===1){rect(u-1,v,3,1,brilho);rect(u,v-1,1,3,brilho)}
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
 }
 // Um quadro do andar na região visível (sx…sh em pixels de 16; a cena tem o dobro).
 function pintar(id,t,sx,sy,sw,sh,hx,hy){
  const fx=D[id].fx,p=T*((t%7.2)/7.2),f=floor(t/.15+1e-6)%6
  const ve=(x,y,m)=>x>sx-m&&x<sx+sw+m&&y>sy-m&&y<sy+sh+m
  ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false
  ctx.save();ctx.beginPath();ctx.rect(sx,sy,sw,sh);ctx.clip()
  if(!ceus[z]){const q=ctx.createLinearGradient(0,0,0,H);[['#477dbb','#74b4da','#c6e3ed'],['#358fae','#8ac9db','#ffedcf'],['#655998','#ba99cb','#ffc3a2']][z].forEach((c,i)=>q.addColorStop(i/2,c));ceus[z]=q}
  ctx.fillStyle=ceus[z];ctx.fillRect(sx,sy,sw,sh)
  for(const [k,x,y,r,j] of fx.cloud){
   const u=(x+round(t*(1+j*.5)))%1350-244,[,,w,h]=atlas[k]
   if(u>sx+sw||y>sy+sh||u+w*r<sx||y+h*r<sy)continue
   ctx.globalAlpha=[0,.62,.73,.81][j];piece(k,u,y,r)
  }
  ctx.globalAlpha=1
  for(const [k,x,y,s] of fx.decor)if(k==='olRock'&&ve(x/2,y/2,80))piece(k+(f||''),x/2-16,y/2-24+sin(x+p*2)*2,s/2)
  ctx.drawImage(img['piso'+z],sx*2,sy*2,sw*2,sh*2,sx,sy,sw,sh)
  for(const [x,y,s] of fx.wave)if(ve(x/2,y/2,16)){const [a,b]=atlas['wave'+s%2+'_'+(s+f)%6];ctx.drawImage(img.ilhas,a+448,b+128,48,32,x/2,y/2,9,6)}
  for(const [x,y] of fx.falls)if(ve(x/2,y/2+40,60)){
   const [a,b]=atlas.olFalls,ty=b+176*((f+x/32)%6)+6
   ctx.drawImage(img.ilhas,a+8,ty,32,8,x/2,y/2-5,16,4)
   ctx.drawImage(img.ilhas,a,ty+8,48,162,x/2-4,y/2-1,24,81)
  }
  for(const [k,x,y,s] of fx.decor)if(k!=='olRock'&&ve(x/2,y/2,90)){
   const n=(f+(x>>5))%6,key=k+(n||''),[a,b,w,h]=atlas[key]
   if(k==='olTree')ctx.drawImage(img.arvores,n*160,z*160,160,160,(x-80)/2,(y-160)/2,80,80)
   else piece(key,(x-s*w/2)/2,(y-s*h)/2,s/2)
  }
  for(let i=0;i<87;i++){
   const q=(i*2.178+t*.08333)%1,u=(i*135.2+q*85)%W,v=(i*537+q*47+3*cos(i+q*10))%H
   if(!ve(u,v,4))continue
   ctx.globalAlpha=sin(q*PI)*.87;rect(u,v,2,1,z===2?'#ffe6f4':'#fffcee')
   if(i%4===0)rect(u+1,v-1,1,3,'#fffdec')
  }
  ctx.globalAlpha=1
  for(const [x,y,k] of fx.gates)if(ve(x,y,90))redemoinho(x,y,k,t,p,abs(hx-x)<40&&abs(hy-y)<44)
  ctx.restore();ctx.setTransform(1,0,0,1,0,0)
 }
 async function abrir(){
  const carregar=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
  const nomes=Object.keys(CE_ARTE),lista=await Promise.all(nomes.map(n=>carregar(CE_ARTE[n])))
  nomes.forEach((n,i)=>img[n]=lista[i])
  ctx=tela(W*2,H*2);cena=ctx.canvas
  api.ok=true
 }
 // Chão fixo (minimapa e terreno): o primeiro quadro inteiro.
 function preparar(id){
  if(fixoId===id)return
  z=D[id].z;fixoId=id;ultimo=''
  pintar(id,0,0,0,W,H,-999,-999)
  fixo??=tela(W*2,H*2);fixo.clearRect(0,0,W*2,H*2);fixo.drawImage(cena,0,0)
 }
 api.tile=(g,x,y,id)=>{preparar(id);g.clearRect(x*32,y*32,32,32);g.drawImage(fixo.canvas,x*32,y*32,32,32,x*32,y*32,32,32)}
 api.desenha=(g,ox,oy,w,h,agora,id,heroi)=>{
  preparar(id)
  const sx=max(0,floor(ox/2)),sy=max(0,floor(oy/2)),sw=min(W-sx,ceil(w/2)+2),sh=min(H-sy,ceil(h/2)+2)
  if(sw<=0||sh<=0)return
  const q=floor(agora*20),chave=[id,q,sx,sy,sw,sh].join()
  if(chave!==ultimo){ultimo=chave;pintar(id,q/20,sx,sy,sw,sh,heroi?heroi.x*16:-999,heroi?heroi.y*16:-999)}
  g.drawImage(cena,sx*2,sy*2,sw*2,sh*2,sx*2-ox,sy*2-oy,sw*2,sh*2)
 }
 api.pronto=abrir().catch(e=>console.error('Campos dos Céus',e))
 return api
})()
