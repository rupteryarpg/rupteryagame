// Descida a Hades (pacote v4): Estige, Muralhas Vivas e Hades com a arte nova do usuário.
// Arte em 16 px por casa (piso de 1024 × 768, rio transparente), desenhada em dobro no mapa de 32 px.
// Dados: submundo-dados.json, por andar { z, solidos (casas bloqueadas, 64 × 48), fx }
//  solidos vem em bits (base64) e vira a lista de casas na carga · fx em pixels da arte: lights [x,y,r,cor] · flames [x,y,r] · eyes [x,y,r,tipo] · falls [x,y,l,a]
//  smoke [x,y,r] · sparks [x,y,r,altura] · gates [x,y,tipo] (subida e descida, na ordem de up/down)
// O rio anda a 10 quadros por segundo por baixo do piso; chamas, olhos, faíscas e portais por cima.
const SM=(()=>{
 const D=/* @json submundo-dados.json */null
 // Casas bloqueadas: 3072 bits em base64 (um por casa, 64 × 48).
 for(const k in D)if(typeof D[k]?.solidos==='string'){const b=atob(D[k].solidos),l=[];for(let i=0;i<3072;i++)if(b.charCodeAt(i>>3)>>(i&7)&1)l.push(i);D[k].solidos=l}
 const {abs,round,min,max,floor,ceil,cos,sin,sqrt,PI}=Math,T=PI*2,AW=1024,AH=768
 const api={ok:false,tem:id=>!!D[id],solidos:id=>D[id]?.solidos||[]}
 let img={},ctx=null,cena=null,fixo=null,fixoId='',z=0,halo=[],ultimo=''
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
 const ramp=['#8b1120','#dd2410','#ff4a0c','#ff7811','#ffa10b','#ffca24','#fff18c','#fffddb'],blue=['#243058','#264e8d','#2578b7','#52bddb','#6decf2','#80fff9','#acfff6','#effff7']
 function flame(x,y,r,phase){
  const colors=z?ramp:blue
  for(let i=0;i<4;i++){
   const w=round(r*(7-i*1.5)),h=round(r*(17-3*i+sin(phase*3+i+x)*3))
   for(let j=0;j<h;j++){
    const q=j/h,u=x+(sin(phase*2-q*5+x)+sin(q*7+phase))*q*3*r,v=round(w*(1-q)*(.85+.15*sin(q*8+phase)))
    rect(u-v,y-j,2*v+1,1,colors[i*2+(q<.8?1:0)])
   }
  }
 }
 function eye(x,y,r,type,p){
  const op=min(1,abs(sin(p*.5+y+x))*14),gaze=round(r*.23*sin(p+2*y))
  for(let i=-r;i<=r;i++){
   const u=i/r,h=round(.61*r*(1-u*u)*op)
   rect(x+i,y-h,1,h*2+1,abs(u)>.72?'#d96038':type===2?'#ffb248':'#f8ddaf')
   const t=(i-gaze)/r
   if(abs(t)<.52){
    const w=min(h,round(r*sqrt(.27-t*t)))
    rect(x+i,y-w,1,2*w+1,type===2?'#f7440c':'#5e241e')
    if(abs(t)<.31)rect(x+i,y-w+1,1,max(1,2*w-1),type===2?'#ff9210':'#82b161')
    if(abs(t)<.13)rect(x+i,y-w,1,2*w+1,'#1a0b1d')
   }
   if(h<1)rect(x+i,y,1,1,'#4b1424')
  }
  if(op>.5)rect(x+gaze-1,y-round(r*.28),r>8?2:1,1,'#fffccc')
 }
 function cascade(x,y,w,h,p){
  for(let i=0;i<w;i++){
   const s=i/(w-1),v=sin(i*12.5)*1.5+sin(i*14)*1.1+sin(i*.81+p*2),ht=h-abs(s-.5)*9
   for(let j=0;j<=ht;j+=2){
    const u=j/ht,k=round(3.35+v*.72+1.3*sin(j*.19+i*.38-p*4)+.74*sin(j*.4-p*6+i*.51)+u*1.1)
    rect(x+i-(w>>1)+(s-.5)*u*u*13,y+j,2,2,ramp[min(7,max(0,k))])
   }
  }
  for(let i=0;i<54;i++){
   const f=(p*2/T+.1233*i)%1,q=sin(i*47.5)
   rect(x+q*(19+11*f),y+h-3-7*q*q-abs(sin(f*PI))*(i%11),i%3+1,2,ramp[i%5+3])
  }
 }
 // Olhos da boca de Hades (portal para as Muralhas).
 function olhosPortal(x,y,p,perto){
  for(const s of [-1,1]){
   const u=x+s*51,v=y-10,a=perto?-s*.26:sin(p*2+s*.22)*.23,b=min(1,abs(sin(p+s*.29+1))*10)
   for(let j=-9;j<=9;j++){
    const ang=j/9,h=round(b*6*(1-ang*ang))
    rect(u+j,v-h,1,h*2+1,abs(ang)>.7?'#d97b69':'#f3c595')
    const t=ang-a,rad=round(5*sqrt(max(0,1-t*t*2.75)))
    if(rad>0){
     const r=min(h,rad)
     rect(u+j,v-r,1,2*r+1,abs(t)<.47?'#f17c20':'#73243d')
     if(abs(t)<.32)rect(u+j,v-r,1,2*r+1,'#ffdc52')
     if(abs(t)<.165)rect(u+j,v-r,1,2*r+1,'#180a16')
    }
    rect(u+j,v-h-1,1,2,h?'#932238':'#320817')
    if(h>1)rect(u+j,v+h,1,1,'#701529')
   }
   if(b>.66)rect(u+round(9*a)-2,v-3,2,2,'#fffedb')
   ctx.globalCompositeOperation='lighter';glow(u,v,19,6,.12+.06*cos(p*6));ctx.globalCompositeOperation='source-over'
  }
 }
 // Gárgulas da descida ao fosso: fogo nas mandíbulas.
 function fogoPortal(x,y,t,p){
  for(const s of [-1,1]){
   const u=x+s*25,fase=p*3+s*.19,peso=.6+.38*sin(fase)
   flame(u,y+18,.73,p*4)
   for(let j=0;j<23;j++){
    const a=j/22,bx=x+s*(36-j),by=y-14+a*15+sin(7*a-p*9)*a*1.3
    const h=round((.5+3.4*a)*(.88+peso*.46)+sin(13*a-p*15)*.71),q=sin(14*a-p*18+s*.37)
    if(a>.98+.05*sin(p*9))continue
    rect(bx,by-h,1,1+h*2,ramp[1+round(peso)])
    if(h>0)rect(bx,by-h+1,1,h*2-1,ramp[4+round(q)])
    if(q>-.74)rect(bx,by,1,1,ramp[6])
   }
   for(let j=0;j<3;j++){const a=sin(p*6+j*3.1+s)*2;flame(x+s*(4+j*5),y-20+j*2,.43+.10*cos(fase+j),p*4+j+a*.34)}
   ctx.globalCompositeOperation='lighter'
   glow(x+s*48,y-23,10,1,.35+.12*cos(fase));glow(x+s*26,y-7,15,2,.22+peso*.21);glow(u,y+14,18,1,.36+.11*sin(3*fase))
   for(let j=0;j<11;j++){
    const a=((t%7.2)/1.8+j*.317+s*.14+1)%1
    ctx.globalAlpha=sin(PI*a)*.86
    rect(x+s*(13+(j%4)*3+sin(8*a+j)*4),y+17-a*47,1,1+j%2,j%3?'#ff8d2a':'#ffe563')
   }
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
  }
 }
 function redemoinho(x,y,k,t,p,perto){
  const f=floor((t%7.2)*20+1e-6)%48
  ctx.drawImage(img.portais,32*(f%8),k*288+48*floor(f/8),32,48,x-16,y-24,32,48)
  ctx.globalCompositeOperation='lighter'
  const cor=[0,5,6,2][k],brilho=['#deffff','#bbffe1','#ff95a1','#ffd359'][k]
  glow(x,y,42,cor,(perto?.25:.16)+.04*sin(3*p));glow(x,y,18,cor,.12+.05*cos(6*p));glow(x,y+23,25,cor,.14)
  for(let i=0;i<18;i++){
   const a=(k?-1:1)*(p*3+i*2.39996),r=1.12+.22*sin(a*2+i),b=sin(p*5+i),u=x+cos(a)*14*r,v=y+sin(a)*20*r
   ctx.globalAlpha=.49+.45*b;rect(u,v,1,1,brilho)
   if(b>.87&&i%3===1){rect(u-1,v,3,1,brilho);rect(u,v-1,1,3,brilho)}
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
  if(k===3)fogoPortal(x,y,t,p)
  if(k===2)olhosPortal(x,y,p,perto)
 }
 // Um quadro do andar na região visível (em pixels da arte).
 function pintar(id,t,sx,sy,sw,sh,hx,hy){
  const fx=D[id].fx,p=T*((t%7.2)/7.2),f=floor(t*10+1e-7)%12,rio=img['rio'+z]
  const ve=(x,y,m)=>x>sx-m&&x<sx+sw+m&&y>sy-m&&y<sy+sh+m
  ctx.save();ctx.beginPath();ctx.rect(sx,sy,sw,sh);ctx.clip();ctx.clearRect(sx,sy,sw,sh)
  for(let y=floor(sy/128)*128;y<sy+sh;y+=128)for(let x=floor(sx/128)*128;x<sx+sw;x+=128)ctx.drawImage(rio,0,128*f,128,128,x,y,128,128)
  ctx.drawImage(img['piso'+z],sx,sy,sw,sh,sx,sy,sw,sh)
  for(const a of fx.falls)if(ve(a[0],a[1],a[3]+40))cascade(...a,p)
  for(const a of fx.eyes)if(ve(a[0],a[1],30))eye(...a,p)
  for(const [x,y,r] of fx.flames)if(ve(x,y,60))flame(x,y,r,p*3)
  ctx.globalCompositeOperation='lighter'
  for(const [x,y,r,k] of fx.lights)if(ve(x,y,r))glow(x,y,r,k,.15+.05*sin(p*5+x))
  for(const [x,y,r] of fx.flames)if(ve(x,y,60)){
   glow(x,y-8,round(44*r),z?1:0,.4+.08*cos(p*9+x));glow(x,y-6,round(17*r),z?2:0,.32)
   for(let j=0;j<3;j++){const s=((t%7.2)/2.4+x*.178+j/3)%1;rect(x+6*sin(p*5+j*3),y-r*(15+s*27),1,2,z?'#ffae45':'#baffff')}
  }
  for(const [x,y,r,h] of fx.sparks)if(ve(x,y,h+10)){
   const s=((t%7.2)/3.6+x*.711+y*.31)%1,u=x+sin(p*2+y)*r*.22,v=y-s*h
   ctx.globalAlpha=sin(s*PI)*.86;rect(u,v,x%3?1:2,2,z===2?'#ffbd42':z?'#ff6354':'#7ce7db')
   if(!(x%10))glow(u,v,7,z?1:0,.52*sin(s*PI))
  }
  ctx.globalAlpha=1
  for(const [x,y,r] of fx.smoke)if(ve(x,y,r+30))glow(x+sin(p+x)*24,y+sin(p+y)*6,r,0,.093)
  ctx.globalCompositeOperation='source-over'
  for(const [x,y,k] of fx.gates)if(ve(x,y,90))redemoinho(x,y,k,t,p,abs(hx-x)<40&&abs(hy-y)<44)
  ctx.restore()
 }
 async function abrir(){
  const carregar=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
  const nomes=Object.keys(SM_ARTE),lista=await Promise.all(nomes.map(n=>carregar(SM_ARTE[n])))
  nomes.forEach((n,i)=>img[n]=lista[i])
  ctx=tela(AW,AH);cena=ctx.canvas
  api.ok=true
 }
 // Chão fixo (minimapa e terreno): rio parado por baixo do piso, em dobro.
 function preparar(id){
  if(fixoId===id)return
  z=D[id].z;fixoId=id;ultimo=''
  fixo??=tela(AW*2,AH*2);fixo.clearRect(0,0,AW*2,AH*2)
  for(let y=0;y<AH;y+=128)for(let x=0;x<AW;x+=128)fixo.drawImage(img['rio'+z],0,0,128,128,x*2,y*2,256,256)
  fixo.drawImage(img['piso'+z],0,0,AW*2,AH*2)
 }
 api.tile=(g,x,y,id)=>{preparar(id);g.clearRect(x*32,y*32,32,32);g.drawImage(fixo.canvas,x*32,y*32,32,32,x*32,y*32,32,32)}
 // Quadro animado por cima do terreno, só na área visível; heroi em casas (para o brilho do portal).
 api.desenha=(g,ox,oy,w,h,agora,id,heroi)=>{
  preparar(id)
  const sx=max(0,floor(ox/2)),sy=max(0,floor(oy/2)),sw=min(AW-sx,ceil(w/2)+2),sh=min(AH-sy,ceil(h/2)+2)
  if(sw<=0||sh<=0)return
  const q=floor(agora*20),chave=[id,q,sx,sy,sw,sh].join()
  if(chave!==ultimo){ultimo=chave;pintar(id,q/20,sx,sy,sw,sh,heroi?heroi.x*16:-999,heroi?heroi.y*16:-999)}
  g.drawImage(cena,sx,sy,sw,sh,sx*2-ox,sy*2-oy,sw*2,sh*2)
 }
 api.pronto=abrir().catch(e=>console.error('Descida a Hades',e))
 return api
})()
