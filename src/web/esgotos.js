// Galerias do Esgoto: paredes, canais, pontes e tochas em 16 px, desenhados em dobro.
// Recorte de 64 × 48 casas da prévia "Galerias do Esgoto" (73 × 51): colunas 4 a 67 e linhas 2 a 49.
// Dados: esgotos-dados.json (em pixels da arte, já no recorte)
//  celulas 0 parede, 1 chão, 2 água, 3 ponte · luzes [x,y,escala] · quedas [x,y,l,a] · gotas [x,y,altura]
//  nevoa [x,y] · roda [x,y] · valvulas [[x,y]] · cofre [x,y] · comporta [x,y]
// A água fica por baixo das galerias (transparentes nos canais) e anda a 10 quadros por segundo.
const ES=(()=>{
 const D=/* @json esgotos-dados.json */null
 const {abs,round,min,max,floor,ceil,cos,sin,PI,sqrt}=Math,TAU=PI*2,AW=1024,AH=768
 const api={ok:false,solidos:[]}
 D.celulas.forEach((v,i)=>{if(v===0||v===2)api.solidos.push(i)})
 let img={},ctx=null,cena=null,quadro=-1,estatico=null,time=0
 const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return g}
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(round(x),round(y),w,h)}
 function line(x,y,a,b,c,size=1){const n=max(1,abs(a-x),abs(b-y));ctx.fillStyle=c;for(let i=0;i<=n;i++)ctx.fillRect(round(x+(a-x)*i/n),round(y+(b-y)*i/n),size,size)}
 function oval(x,y,a,b,c){for(let j=-b;j<=b;j++){const u=round(a*sqrt(1-j*j/(b*b)));rect(x-u,y+j,u*2+1,1,c)}}
 function anel(x,y,r,w,c,ry=r){for(let i=-ry;i<=ry;i++){const t=sqrt(1-i*i/(ry*ry)),a=round(r*t),z=max(0,round(r*sqrt(max(0,(1-w/r)**2-i*i/(ry*ry)))));rect(x-a,y+i,a-z+1,1,c);rect(x+z,y+i,a-z+1,1,c)}}
 const sombras={}
 function luz(x,y,r,t,kind=0){
  let a=sombras[kind]
  if(!a){a=sombras[kind]=document.createElement('canvas');a.width=a.height=128
   const g=a.getContext('2d'),co=kind===0?'255,133,30':kind===1?'66,238,179':'255,226,93'
   for(let i=32;i>=1;i--){g.fillStyle='rgba('+co+','+((1-i/33)*.12)+')';g.beginPath();g.arc(64,64,2*i,0,TAU);g.fill()}}
  ctx.save();ctx.globalAlpha=t;ctx.globalCompositeOperation='lighter';ctx.drawImage(a,x-r,y-r,r*2,r*2);ctx.restore()
 }
 function chama(x,y,k){
  const f=floor((time%1.2)*10+.0001),v=TAU*f/12+x
  luz(x,y-5,round(56*k),.28+.034*cos(v*3)+.032*sin(v*5))
  for(let j=-4;j<=4;j++){const h=round(4+(5-abs(j))*1.3+2*cos(v+j*.6)+1.6*sin(v*4+j))
   rect(x+j,y-h,1,h,'#d44913');rect(x+j,y-h*.71,1,round(.71*h),'#ff8e18');if(abs(j)<3)rect(x+j,y-h*.55,1,round(h*.55),'#ffe15a')}
  rect(x-1,y-4,3,4,'#fff7bc')
  for(let j=0;j<3;j++){const u=(time/.6+j/3+x*.14)%1;rect(x+sin(v+j)*3,y-5-u*12,1,1,u<.65?'#ffbd37':'#c85921')}
 }
 function rodar(x,y,r,n,theta,p){
  const xy=(v,k)=>[round(x+v*cos(k)),round(y+v*sin(k))]
  for(let i=0;i<n;i++){const t=i*TAU/n+theta,[u,v]=xy(r,t)
   line(x-2,y-2,u-2,v-2,p[0],5);line(x-1,y-1,u-1,v-1,p[1],3);line(x-1,y-1,u-1,v-1,p[2])
   if(r>17){const dx=round(4*sin(t)),dy=round(4*cos(t))
    line(u-dx-2,v+dy-2,u+dx-2,v-dy-2,p[0],5);line(u-dx-1,v+dy-1,u+dx-1,v-dy-1,p[1],3);line(u-dx-1,v+dy-1,u+dx-1,v-dy-1,p[2])}}
  anel(x,y,r-2,r>17?6:4,p[0]);anel(x,y,r-3,r>17?3:1,p[1]);anel(x,y-1,r-3,.7,p[2])
  if(r>17)anel(x,y,15,2,p[1])
  const q=r>17?9:5
  oval(x,y,q,q,p[0]);oval(x,y,q-1,q-1,p[1]);oval(x,y,q-2,q-2,p[2]);oval(x,y,q-3,q-3,'#452922');rect(x-1,y-2,3,4,'#ffc670')
 }
 // Um quadro inteiro da galeria, em pixels da arte.
 function pintar(){
  const f=floor((time+.000001)*10)%6
  for(let y=0;y<AH;y+=128)for(let x=0;x<AW;x+=128)ctx.drawImage(img.agua,0,f*128,128,128,x,y,128,128)
  ctx.drawImage(img.galerias,0,0)
  for(const [x,y,w,h] of D.quedas){
   ctx.drawImage(img.queda,0,96*f,64,96,x-(w>>1),y,w,h)
   luz(x,y+h-2,round(w*1.65),.13+.015*sin(floor(10*time)*TAU/6),1)
   for(let i=0;i<19;i++){const t=(f/6+i*.197)%1,dx=(i%2?1:-1)*(.17+((i*i)%11)*.035+t*.35)*w;rect(x+dx,y+h-1-8*sin(PI*t)+i%5,1,1,t<.56?'#e2f5db':'#88b9ad')}
   for(let j=0;j<4;j++){const u=(f/6+j*.28)%1;ctx.globalAlpha=(1-u)*.72;rect(x+sin(j*7)*u*w*.7-w*.24,y+h+u*8,ceil(w*.48),1,'#81cbb1')}
   ctx.globalAlpha=1
  }
  for(const [x,y,l] of D.gotas){const q=(time/1.2+x*.23)%1
   if(q<.52)rect(x,y+q*q*l*3.7,1,3,'#76c4ad')
   else if(q<.93){const r=round((q-.52)*16)+1;ctx.globalAlpha=1-q;anel(x,y+l,r,1,'#9ceab1',max(1,r>>1));ctx.globalAlpha=1}}
  for(const [x,y] of D.nevoa)for(let i=0;i<5;i++){const q=(time/1.8+.21*i+x*.04)%1;ctx.globalAlpha=.14*sin(q*PI);rect(x+4*sin(q*7+y)+5*cos(i),y-2-q*17,2+floor(6*q),2,'#abc49a')}
  ctx.globalAlpha=1
  rodar(...D.roda,36,12,floor((time+.0001)*20)%12*TAU/144,['#130f13','#875535','#ce9d61'])
  // Registros abertos (verdes) e comporta aberta: a galeria inteira fica livre para a caçada.
  for(const [x,y] of D.valvulas){rodar(x,y,15,6,0,['#0c1919','#2a9781','#88ebad']);luz(x,y,34,.17,1)}
  const [gx,gy]=D.comporta
  for(let i=0;i<2;i++){const y=gy-25+i*53;oval(gx,y,4,4,'#26191b');oval(gx,y,2,2,'#5bffc0');luz(gx,y,16,.25,1)}
  const [x,y]=D.cofre
  rect(x-13,y-7,27,17,'#210f13');rect(x-12,y-6,25,14,'#7d3620');rect(x-11,y-6,23,5,'#130f11');rect(x-11,y,23,2,'#47221c')
  rect(x-13,y-10,27,9,'#160f12');rect(x-12,y-9,25,7,'#95401c');rect(x-12,y-9,25,2,'#da8724')
  for(const b of [-10,9]){rect(x+b,y-10,3,9,'#f4b334');rect(x+b,y,3,8,'#b66d2c')}
  rect(x-3,y-2,7,6,'#fab334');rect(x-1,y,3,3,'#3b1e12')
  for(const [x,y,k] of D.luzes)chama(x,y,k)
 }
 async function abrir(){
  const carregar=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
  const nomes=Object.keys(ES_ARTE),lista=await Promise.all(nomes.map(n=>carregar(ES_ARTE[n])))
  nomes.forEach((n,i)=>img[n]=lista[i])
  ctx=tela(AW,AH);cena=ctx.canvas
  time=0;pintar();estatico=tela(AW*2,AH*2);estatico.drawImage(cena,0,0,AW*2,AH*2)
  api.ok=true
 }
 // Chão fixo (minimapa e terreno do editor).
 api.tile=(g,x,y)=>g.drawImage(estatico.canvas,x*32,y*32,32,32,x*32,y*32,32,32)
 // Quadro animado por cima do terreno, só na área visível.
 api.desenha=(g,ox,oy,w,h,agora)=>{
  const q=floor(agora*10);if(q!==quadro){quadro=q;time=agora;pintar()}
  const sx=max(0,floor(ox/2)),sy=max(0,floor(oy/2)),sw=min(AW-sx,ceil(w/2)+1),sh=min(AH-sy,ceil(h/2)+1)
  if(sw>0&&sh>0)g.drawImage(cena,sx,sy,sw,sh,sx*2-ox,sy*2-oy,sw*2,sh*2)
 }
 api.pronto=abrir().catch(e=>console.error('Galerias do Esgoto',e))
 return api
})()
