// Galerias do Esgoto (pacote Rupterya-Esgotos do Guthierre), andar `esgotos` embaixo da Cidade.
// O mapa original tem 73 × 51 casas; o andar do jogo usa o recorte de 64 × 48 (x 4–67, y 2–49 do original).
// A arte é de 16 px desenhada em dobro. Água, cascatas, pingos, névoa, roda d'água e tochas animam como no estudo;
// as muretas com tochas e a comporta saíram; os registros e o cofre ficaram só como cenário.
// Dados: esgotos-dados.json (gerado por cidade-esgotos/esgotos/gerar.py). Monstros: spawns de map-esgotos.json.
const EG=(()=>{
 const D=/* @json esgotos-dados.json */null
 const {abs,round,min,max,floor,ceil,cos,sin,PI,sqrt}=Math,TAU=PI*2
 const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return g}
 const api={ok:false,solidos:D.solidos}
 let img={},t=0,ultimo=null,fundo=null,borda=null,grades=null
 async function abrir(){
  const carregar=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
  for(const [k,v] of Object.entries(EG_ARTE))img[k]=await carregar(v)
  // Bordas do recorte somem no escuro, como se a galeria seguisse além do mapa.
  borda=tela(1024,768);const gr=(x0,x1)=>{const g=borda.createLinearGradient(x0,0,x1,0);g.addColorStop(0,'rgba(13,10,16,1)');g.addColorStop(1,'rgba(13,10,16,0)');return g}
  borda.fillStyle=gr(0,22);borda.fillRect(0,0,22,768);borda.fillStyle=gr(1024,1008);borda.fillRect(1008,0,16,768)
  grades=tela(2048,1536);grades.drawImage(img.guarda,0,0,2048,1536)
  api.ok=true
 }
 api.passo=agora=>{if(ultimo===null||agora<ultimo)ultimo=agora;t+=min(.25,max(0,agora-ultimo));ultimo=agora}
 // ---- pincéis do estudo (em pixels da arte; g já está em escala 2) ----
 let g=null
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),w,h)}
 function line(x,y,a,b,c,size=1){const n=max(1,abs(a-x),abs(b-y));g.fillStyle=c;for(let i=0;i<=n;i++)g.fillRect(round(x+(a-x)*i/n),round(y+(b-y)*i/n),size,size)}
 function oval(x,y,a,b,c){for(let j=-b;j<=b;j++){let u=round(a*sqrt(1-j*j/(b*b)));rect(x-u,y+j,u*2+1,1,c)}}
 function anel(x,y,r,w,c,ry=r){for(let i=-ry;i<=ry;i++){const q=sqrt(1-i*i/(ry*ry)),a=round(r*q),z=max(0,round(r*sqrt(max(0,(1-w/r)**2-i*i/(ry*ry)))));rect(x-a,y+i,a-z+1,1,c);rect(x+z,y+i,a-z+1,1,c)}}
 const sombras={}
 function luz(x,y,r,a,kind=0){
  let s=sombras[kind]
  if(!s){s=sombras[kind]=document.createElement('canvas');s.width=s.height=128
   const q=s.getContext('2d'),co=kind===0?'255,133,30':kind===1?'66,238,179':kind===3?'255,236,190':'255,226,93'
   for(let i=32;i>=1;i--){q.fillStyle='rgba('+co+','+((1-i/33)*.12)+')';q.beginPath();q.arc(64,64,2*i,0,TAU);q.fill()}}
  g.save();g.globalAlpha=a;g.globalCompositeOperation='lighter';g.drawImage(s,x-r,y-r,r*2,r*2);g.restore()
 }
 function chama(x,y,k){
  let f=floor((t%1.2)*10+.0001),v=TAU*f/12+x
  luz(x,y-5,round(56*k),.28+.034*cos(v*3)+.032*sin(v*5))
  for(let j=-4;j<=4;j++){let h=round(4+(5-abs(j))*1.3+2*cos(v+j*.6)+1.6*sin(v*4+j))
   rect(x+j,y-h,1,h,'#d44913');rect(x+j,y-h*.71,1,round(.71*h),'#ff8e18');if(abs(j)<3)rect(x+j,y-h*.55,1,round(h*.55),'#ffe15a')}
  rect(x-1,y-4,3,4,'#fff7bc')
  for(let j=0;j<3;j++){let u=(t/.6+j/3+x*.14)%1;rect(x+sin(v+j)*3,y-5-u*12,1,1,u<.65?'#ffbd37':'#c85921')}
 }
 function rodar(x,y,r,n,theta,p){
  const xy=(v,k)=>[round(x+v*cos(k)),round(y+v*sin(k))]
  for(let i=0;i<n;i++){const q=i*TAU/n+theta,[u,v]=xy(r,q)
   line(x-2,y-2,u-2,v-2,p[0],5);line(x-1,y-1,u-1,v-1,p[1],3);line(x-1,y-1,u-1,v-1,p[2])
   if(r>17){let dx=round(4*sin(q)),dy=round(4*cos(q))
    line(u-dx-2,v+dy-2,u+dx-2,v-dy-2,p[0],5);line(u-dx-1,v+dy-1,u+dx-1,v-dy-1,p[1],3);line(u-dx-1,v+dy-1,u+dx-1,v-dy-1,p[2])}}
  anel(x,y,r-2,r>17?6:4,p[0]);anel(x,y,r-3,r>17?3:1,p[1]);anel(x,y-1,r-3,.7,p[2])
  if(r>17)anel(x,y,15,2,p[1])
  let q=r>17?9:5
  oval(x,y,q,q,p[0]);oval(x,y,q-1,q-1,p[1]);oval(x,y,q-2,q-2,p[2]);oval(x,y,q-3,q-3,'#452922');rect(x-1,y-2,3,4,'#ffc670')
 }
 // Escada de corda pendurada na boca do bueiro: a saída para a Cidade, com a luz do dia caindo pela tampa aberta.
 function escada(x,y){
  g.save();g.globalAlpha=.045+.01*sin(t*1.3);g.globalCompositeOperation='lighter'
  for(let i=0;i<5;i++){g.fillStyle='rgb(255,226,170)';g.fillRect(x-10+2*i,y-64,20-4*i,64)}
  g.restore();luz(x,y-2,24,.2,3)
  const s=round(sin(t*1.6)*1)
  for(const u of [-6,6]){line(x+u,y-58,x+u+s,y-2,'#2a1a14',2);line(x+u,y-58,x+u+s,y-3,'#8a6a45')}
  for(let k=y-52;k<y;k+=7){rect(x-7+s,k,15,3,'#2a1a14');rect(x-6+s,k,13,2,'#9a6b3a');rect(x-6+s,k,13,1,'#c9955a')}
 }
 function agua(){
  const f=floor((t+.000001)*10)%6
  for(let y=0;y<768;y+=128)for(let x=0;x<1024;x+=128)g.drawImage(img.agua,0,f*128,128,128,x,y,128,128)
  g.drawImage(img.galerias,0,0)
  for(let [x,y,w,h] of D.falls){
   g.drawImage(img.queda,0,96*f,64,96,x-(w>>1),y,w,h)
   luz(x,y+h-2,round(w*1.65),.13+.015*sin(floor(10*t)*TAU/6),1)
   for(let i=0;i<19;i++){let q=(f/6+i*.197)%1,dx=(i%2?1:-1)*(.17+((i*i)%11)*.035+q*.35)*w;rect(x+dx,y+h-1-8*sin(PI*q)+i%5,1,1,q<.56?'#e2f5db':'#88b9ad')}
   for(let j=0;j<4;j++){let u=(f/6+j*.28)%1;g.globalAlpha=(1-u)*.72;rect(x+sin(j*7)*u*w*.7-w*.24,y+h+u*8,ceil(w*.48),1,'#81cbb1')}
   g.globalAlpha=1}
  for(let [x,y,l] of D.drips){let q=(t/1.2+x*.23)%1
   if(q<.52)rect(x,y+q*q*l*3.7,1,3,'#76c4ad')
   else if(q<.93){let r=round((q-.52)*16)+1;g.globalAlpha=1-q;anel(x,y+l,r,1,'#9ceab1',max(1,r>>1));g.globalAlpha=1}}
  for(let [x,y] of D.mist)for(let i=0;i<5;i++){let q=(t/1.8+.21*i+x*.04)%1;g.globalAlpha=.14*sin(q*PI);rect(x+4*sin(q*7+y)+5*cos(i),y-2-q*17,2+floor(6*q),2,'#abc49a')}
  g.globalAlpha=1
  rodar(...D.wheel,36,12,floor((t+.0001)*20)%12*TAU/144,['#130f13','#875535','#ce9d61'])
  for(const [x,y] of D.registros){rodar(x,y,15,6,0,['#240e14','#c74922','#ffab51']);luz(x,y,34,.17,0)}
  const [cx,cy]=D.cofre
  rect(cx-13,cy-7,27,17,'#210f13');rect(cx-12,cy-6,25,14,'#7d3620');rect(cx-11,cy-6,23,5,'#130f11');rect(cx-11,cy,23,2,'#47221c')
  rect(cx-13,cy-10,27,9,'#160f12');rect(cx-12,cy-9,25,7,'#95401c');rect(cx-12,cy-9,25,2,'#da8724')
  for(let b of [-10,9]){rect(cx+b,cy-10,3,9,'#f4b334');rect(cx+b,cy,3,8,'#b66d2c')}
  rect(cx-3,cy-2,7,6,'#fab334');rect(cx-1,cy,3,3,'#3b1e12')
  for(let [x,y,k] of D.lamps)chama(x,y,k)
  const [ex,ey]=D.escada;escada(ex*16+8,ey*16+12)
  g.drawImage(borda.canvas,0,0)
 }
 // O andar inteiro é pintado aqui (água por baixo da galeria); o terreno do editor fica escuro.
 api.tile=(q,x,y)=>{q.fillStyle='#0d0a10';q.fillRect(x*32,y*32,32,32)}
 api.agua=(q,ox,oy,w,h)=>{
  fundo??=tela(1024,768)
  g=fundo;agua()
  const sx=floor(ox/2),sy=floor(oy/2),sw=ceil(w/2)+1,sh=ceil(h/2)+1
  q.drawImage(fundo.canvas,sx,sy,sw,sh,sx*2-ox,sy*2-oy,sw*2,sh*2)
 }
 // Grades e parapeitos ficam por cima de quem passa (como no estudo).
 api.copas=(ox,oy,w,h)=>grades?[{y:1e9,desenhar:(q,dx,dy)=>{const x=max(0,floor(ox)),y=max(0,floor(oy)),a=min(2048,ceil(ox+w))-x,b=min(1536,ceil(oy+h))-y;if(a>0&&b>0)q.drawImage(grades.canvas,x,y,a,b,x+dx,y+dy,a,b)}}]:[]
 api.pronto=abrir().catch(e=>console.error('Esgotos',e))
 return api
})()
