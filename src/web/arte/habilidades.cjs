// Arte de habilidades do Rupterya. Gerador offline em pixels inteiros, sem filtros.
// Uso: node arte/habilidades.cjs [icones-art.js de base] (Node + sharp).
// Referências visuais: Mage e Warrior, de Batareya. Não precisa dos pacotes para gerar.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), sharp = require('sharp')
const N=34, K='090813', white='fff9e7'
const ramp = s=>s.split(' ')
const steel=ramp('141327 363552 626584 99b3c0 cef1ed fffff8')
const gold=ramp('310f17 6d291e b2632a ec9f39 ffd86b fff7c4')
const wood=ramp('1e0e16 4d1f1c 964422 cd7531 f6ab4f ffe0a0')
const fire=ramp('200918 65101e b01e12 f04a0b ff9e18 ffe555 fff9de')
const red=ramp('1d0716 460923 8e0d26 ce1826 ff5734 ffa450 fffad4')
const ice=ramp('090d24 131c4a 0c3f82 1169b6 25b4ea 89f8ff efffff')
const jade=ramp('07121c 0e3031 185740 278457 68c447 ccf560 feffd5')
const sun=ramp('1e0b19 4b231e 7c3b12 be680e f3b92c ffea90 fffff6')
const arc=ramp('120b27 290e4e 521991 862ee5 b968ff e59fff fdf9ff')
const sea=ramp('051022 0d253e 063f57 017a90 16c9b6 90ffee eafffe')
const plum=ramp('170c21 340f30 602152 ab327b f06498 ffa7be fffce3')
const hue={fire,red,ice,jade,sun,arc,sea,plum}
const {sin,cos,hypot,round,abs,PI,floor,atan2}=Math
let pixels, seed, C
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function dot(x,y,c){
  x=round(x); y=round(y)
  if(x>=0&&x<N&&y>=0&&y<N) pixels.writeUInt32BE(parseInt(c+'ff',16),4*(y*N+x))
}
function disk(x,y,r,c,ry=r){
  for(let j=Math.ceil(y-ry);j<=y+ry;j++)for(let i=Math.ceil(x-r);i<=x+r;i++)
    if(((i-x)/r)**2+((j-y)/ry)**2<=1.01)dot(i,j,c)
}
function line(a,b,x,y,c,w=1){
  const n=Math.max(1,Math.ceil(hypot(x-a,y-b)*1.5))
  for(let i=0;i<=n;i++){
    const u=a+(x-a)*i/n,v=b+(y-b)*i/n
    if(w===1) dot(u,v,c)
    else disk(u,v,w/2,c)
  }
}
function stroke(c,w,...p){for(let i=2;i<p.length;i+=2)line(p[i-2],p[i-1],p[i],p[i+1],c,w)}
function poly(c,...p){
  for(let y=0;y<N;y++){
    const xs=[]
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      if((p[i+1]>y)!==(p[j+1]>y)) xs.push(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1]))
    }
    xs.sort((a,b)=>a-b)
    for(let i=0;i<xs.length;i+=2)for(let x=Math.ceil(xs[i]);x<=xs[i+1];x++)dot(x,y,c)
  }
  stroke(c,1,...p,p[0],p[1])
}
function spark(x,y,r=2,p=C){
  line(x-r,y,x+r,y,p[4]);line(x,y-r-1,x,y+r+1,p[5]);dot(x,y,white)
  if(r>2)disk(x,y,1.3,white)
}
function ring(x,y,r,p=C,start=0,len=PI*2,sy=1,thick=1){
  for(let i=0;i<=120;i++){
    let t=i/120,a=start+t*len,u=cos(a),v=sin(a)*sy
    const w=thick*(abs(len)>=6.28?1:Math.pow(sin(t*PI),.6))
    if(w<.15)continue
    for(let j=-Math.ceil(w*2);j<=Math.ceil(w*1.7);j++){
      const d=Math.abs(j/w),n=d<.46?6:d<1?5:d<1.4?4:3
      dot(x+u*(r+j),y+v*(r+j),p[n])
    }
  }
}
// Feixes de luz e reflexos curtos nas bordas.
function ground(tone,index,x=16,y=16){
  pixels=Buffer.alloc(4*N*N);seed=1723+index*73;C=hue[tone]
  const rays=Array.from({length:75},()=>rand()**3)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    let a=atan2(j-y,i-x),d=hypot(i-x,j-y)
    const l=rays[floor(11.8*(a+PI))]*1.7 + .7*rand() + 4.18 - d*.29 + .23*sin(d*2+a*5)
    dot(i,j,l<-.8?K:C[Math.max(0,Math.min(4,floor(l)))])
  }
  for(let k=0;k<26;k++){
    const a=rand()*PI*2,d=9+rand()*9,m=d+rand()*3
    line(x+d*cos(a),y+d*sin(a),x+m*cos(a),y+m*sin(a),C[1+floor(rand()*4)])
  }
}
function finish(){
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const a=Math.min(x,33-x),b=Math.min(y,33-y)
    if(!a||!b||a+b<4)dot(x,y,K)
    else if(a===1||b===1||a+b===4)dot(x,y,x+y<32?'756559':'43303a')
  }
  return pixels
}
// A arma segue do cabo à ponta. As faces e sombras usam coordenadas locais.
function tool(x,y,angle,s=1){
  const a=cos(angle)*s,b=sin(angle)*s
  function map(p){const points=[];for(let i=0;i<p.length;i+=2)points.push(round(x+a*p[i]-b*p[i+1]),round(y+b*p[i]+a*p[i+1]));return points}
  return {P:(c,...p)=>poly(c,...map(p)),L:(c,w,...p)=>stroke(c,Math.max(1,round(w*s)),...map(p))}
}
function rod(x,y,a,len,s=1,p=wood){
  const {L}=tool(x,y,a,s)
  L(K,6,0,0,len,0);L(p[1],4,0,0,len,0);L(p[3],2,0,-.5,len,-.5);L(p[5],1,0,-1,len,-1)
  for(const i of [1,3,len-4,len-2]){L(K,1,i,-2,i,2);L(gold[4],1,i+1,-2,i+1,1)}
}
function sword(x,y,a,s=1,p=steel,kat=false){
  const {L,P}=tool(x,y,a,s)
  L(K,5,-8,0,3,0);L(wood[2],3,-8,0,2,0);L(gold[4],1,-8,-1,0,-1)
  for(let i=-6;i<0;i+=3)L(K,1,i,1,i+1,-1)
  L(K,5,-9,0,-8,0);L(gold[4],3,-9,0,-8,0)
  if(kat){
    L(K,6,0,0,13,0,19,-1,25,-3);L(p[2],4,0,0,13,0,19,-1,25,-3)
    L(p[5],2,1,1,13,1,19,0,26,-3);L(p[4],1,3,-1,14,-1,22,-3)
  }else{
    P(K,0,-4,5,-5,17,-4,25,0,17,4,5,5,0,4)
    P(p[2],0,-3,5,-4,17,-3,23,0,17,3,5,4,0,3)
    P(p[4],2,-3,5,-4,17,-3,23,0,2,0)
    L(p[5],1,4,-4,17,-3,23,0);L(p[1],1,2,0,18,0)
    L(p[3],1,5,4,17,3,22,1);L(white,1,9,-1,12,-3)
  }
  const h=kat?4:7
  L(K,5,2,-h,0,-h+2,0,h-2,2,h)
  L(gold[2],3,2,-h,0,-h+2,0,h-2,2,h);L(gold[5],1,2,-h,0,-h+2,0,h-2,2,h)
  L(gold[0],4,0,0,1,0);L(C[4],2,0,0,1,0)
}
function shield(x,y,a,s,p=steel,q=gold){
  const {P,L}=tool(x,y,a,s)
  P(K,0,-13,12,-9,11,3,7,10,0,15,-8,10,-11,4,-12,-9)
  P(q[3],0,-11,10,-8,9,3,6,9,0,13,-7,9,-10,3,-10,-8)
  P(q[1],0,-11,10,-8,9,3,6,9,0,13)
  L(q[5],1,-9,3,-10,-8,0,-11,9,-8)
  P(K,0,-9,8,-6,7,3,0,11,-7,3,-8,-6)
  P(p[1],0,-8,7,-5,6,2,0,10,-6,3,-7,-5)
  P(p[3],0,-8,-6,-5,-5,3,0,9)
  L(p[4],1,-5,0,-5,-4,0,-7,5,-5)
  L(q[3],2,0,-8,0,10);L(q[5],1,-1,-7,-1,7)
  L(q[3],2,-7,-3,0,-1,7,-3);L(q[4],1,-7,-4,0,-2,7,-4)
  P(K,0,-5,4,-1,0,4,-4,-1);P(q[3],0,-4,3,-1,0,3,-3,-1)
  L(q[5],1,-2,-1,0,-3,2,-1)
}
function axe(x,y,a,s=1,double=false){
  rod(x,y,a,20,s)
  const {L,P}=tool(x,y,a,s)
  for(const d of double?[-1,1]:[1]){
    P(K,16,0,23,0,24,d*5,29,d*10,21,d*12,14,d*11,9,d*7,14,d*6)
    P(steel[2],17,0,22,1*d,23,6*d,27,9*d,20,10*d,14,9*d,11,7*d,16,7*d)
    P(steel[3],17,0,20,d,18,8*d,12,7*d,16,6*d)
    L(steel[0],1,13,d*7,19,d*8,25,d*8)
    L(steel[4],2,12,d*7,17,d*10,22,d*10,27,d*9);L(white,1,13,d*8,17,d*10,20,d*10)
    L(steel[4],1,18,d*2,17,d*6,15,d*7);L(steel[1],1,21,d*3,20,d*6,22,d*7)
  }
  if(!double){L(K,7,19,-1,19,-6);L(steel[3],4,19,-1,19,-6);L(steel[5],1,17,-5,21,-5)}
  L(K,8,18,0,22,0);L(gold[2],5,18,0,22,0);L(gold[4],2,17,-1,22,-1);L(gold[5],1,18,-2,18,1)
}
function arrow(x,y,a,s=1,p=steel,len=23){
  const {P,L}=tool(x,y,a,s)
  L(K,4,-len,0,-4,0);L(wood[3],2,-len,0,-4,0);L(p[4],1,-len,-1,-4,-1)
  P(K,1,0,-12,-6,-9,0,-12,6)
  P(p[2],0,0,-10,-4,-8,0,-10,4)
  P(p[4],0,0,-10,-4,-8,0)
  L(p[5],1,-9,-4,-1,0);L(p[1],1,-8,0,-3,0);L(gold[4],1,-11,-1,-11,1)
  L(C[4],2,-len+4,0,-len,-3);L(C[3],2,-len+4,0,-len,3)
}
function streaks(x,y,d=-.68){
  const {L}=tool(x,y,d)
  for(let i=0;i<21;i++){
    let lane=round(rand()*22-11)
    L(C[2+floor(rand()*4)],1+round(rand()),-25,lane,round(rand()*16-8),lane)
  }
}
function flash(x,y,p=C){
  for(let k=0;k<11;k++){
    const a=k*.571,l=6+rand()*9
    line(x,y,x+cos(a)*l,y+sin(a)*l,p[k%2+4],1)
  }
  disk(x,y,4,p[5]);spark(x,y,5,p);disk(x,y,2,white)
}
function face(p,horns=false){
  // Máscara de ferro, viseira e abertura do grito
  disk(16,15,11,K,12);disk(16,15,9.5,p[2],11);disk(16,15,8,p[1],10)
  for(let d of [-1,1]){
    const {L,P}=tool(16,16,0)
    if(horns){
      P(K,d*5,-6,d*12,-8,d*13,-14,d*15,-9,d*14,-4,d*8,0)
      L(gold[3],3,d*7,-4,d*12,-6,d*13,-10);L(gold[5],1,d*7,-5,d*12,-7,d*13,-12)
    }
    P(p[3],0,-10,6*d,-8,9*d,-4,9*d,5,5*d,9,6*d,-2,0,-1)
    P(K,0,1,d*9,-4,d*6,1,d*3,3)
    L(fire[4],2,d*3,0,d*7,-2);L(white,1,d*3,0,d*5,-1)
    L(p[4],1,1*d,-9,d*6,-7,d*8,-5);L(p[4],1,3*d,-3,7*d,-5)
    L(p[4],1,8*d,1,d*7,5,d*5,7)
  }
  poly(K,11,22,14,20,18,20,21,22,20,28,12,28)
  poly('9c2325',13,26,16,24,19,26,18,28,14,28)
  stroke(gold[4],1,12,22,15,21,18,21,20,22)
  poly(p[3],16,4,19,9,17,18,16,20,15,18,13,9)
  line(15,7,16,18,p[5])
  if(!horns) for(const d of [-1,1])for(const k of [-1,0,1])line(16+9*d,20+k*3,16+14*d,20+k*7,C[5],1)
}
function rock(x,y,s=1){
  const {P,L}=tool(x,y,0,s)
  P(K,-11,-1,-6,-10,3,-11,10,-6,11,4,6,10,-4,11,-10,6)
  P('483039',-9,-1,-5,-9,3,-10,8,-6,9,3,4,8,-4,9,-8,4)
  P('805447',-9,-1,-4,-8,3,-9,7,-6,3,1,-6,4)
  P('ba8770',-8,-1,-4,-8,3,-9,1,-5,-4,-3)
  L('efd4a3',1,-8,-2,-4,-7,2,-9)
  L(K,1,-4,-7,-1,-4,-2,0,1,3,-2,7)
  L(gold[2],1,-3,0,0,3,-3,7);L(K,1,1,3,6,2,8,-2);L(gold[4],1,0,2,4,1)
}
function fireball(x,y,a,s=1,p=C){
  const {P,L}=tool(x,y,a,s)
  P(p[2],3,-5,-6,-8,-4,-5,-14,-8,-11,-5,-22,-4,-16,0,-24,3,-10,5,-12,8,0,6)
  P(p[3],4,0,1,-6,-7,-4,-15,-6,-10,-2,-19,-2,-9,3,-13,6,-4,4,0,6)
  P(p[4],3,-4,-3,-5,-2,-3,-14,-3,-8,0,-12,2,-2,5,4,3)
  L(p[5],2,-12,0,1,-2,3,2,-3,2)
  disk(x,y,4*s,p[5]);disk(x,y,2.65*s,p[6])
}
function vortex(x,y,rad,p=C,black=true){
  for(let m=0;m<3;m++){
    for(let j=0;j<85;j++){
      const d=j/85, a=m*2.094+d*3.88, r=rad*(1-.77*d)
      disk(x+cos(a)*r,y+sin(a)*r,1.1+1.6*d,p[2+(m%2)])
    }
    for(let j=0;j<85;j++){
      const d=j/85,a=m*2.094+d*3.88,r=rad*(1-.77*d)
      dot(x+cos(a)*r,y+sin(a)*r,p[d<.22?4:5])
      if(d>.4)dot(x+cos(a)*(r-1),y+sin(a)*(r-1),p[6])
    }
  }
  if(black){disk(x,y,5,K);ring(x,y,5,p,-1,4,1,.7)}
}
function clock(){
  disk(16,16,14,K);disk(16,16,13,gold[3]);disk(16,16,12,gold[1]);disk(16,16,11,C[1])
  for(let i=0;i<12;i++){
    const a=i*PI/6,d=i%3===0?7:9
    line(16+10*cos(a),16+10*sin(a),16+d*cos(a),16+d*sin(a),gold[5],i%3===0?2:1)
  }
  ring(16,16,12,sun,PI,2.2,1,.6)
  stroke(K,4,12,11,16,16,21,8);stroke(ice[5],2,12,11,16,16,21,8)
  disk(16,16,2.5,gold[3]);spark(16,16)
  stroke(arc[4],1,12,29,13,24,17,22,17,19,20,19,26,14);spark(26,14)
}
function boot(){
  const {P,L}=tool(0,0,0)
  P(K,2,7,14,4,17,7,15,13,18,18,26,19,30,23,28,26,10,27,8,22,9,17)
  P(wood[2],4,8,14,6,12,14,17,20,25,20,28,23,12,24,10,22,10,15)
  P(wood[1],7,11,13,9,12,16,18,21,25,22,12,23,11,18)
  L(gold[3],3,5,10,15,7);L(gold[5],1,5,9,15,6);L(gold[4],1,14,11,14,15,18,19,25,20,28,23)
  L(gold[3],1,11,25,28,24);L(wood[4],1,11,18,15,16);L(wood[4],1,13,20,17,18)
  for(let i=0;i<3;i++)L(C[i+3],1,2,15+i*4,6+i,18+i*4,12+i*4,20+i*3)
}
function quake(){
  for(let i=0;i<9;i++){
    const a=i*.7,m=cos(a)*15,n=sin(a)*10
    stroke(K,4,16,21,16+m*.46,21+n*.65,18+m*.7,21+n*.6,16+m,21+n)
    stroke(C[4],1,16,21,16+m*.46,21+n*.65,18+m*.7,21+n*.6,16+m,21+n)
  }
  for(const [x,y] of [[6,14],[11,9],[23,13],[28,9],[4,25],[26,26]])rock(x,y,.21)
  flash(16,21)
}
function cross(x,y,s=1){
  const {L}=tool(x,y,0,s)
  for(const [c,w] of [[K,8],[gold[3],5],[gold[5],3],[white,1]]){
    L(c,w,0,-10,0,10);L(c,w,-7,-3,7,-3)
  }
  spark(x,y-3*s,3,sun)
}
function wings(x,y,p){
  for(const d of [-1,1]){
    for(let i=3;i>=0;i--){
      const a=x+d*(14-i*2),b=y-10+i*5
      stroke(K,5,x+d*2,y+i,a-3*d,b+4,a,b)
      stroke(p[4],3,x+d*2,y+i,a-3*d,b+4,a,b)
      stroke(white,1,x+d*2,y+i-1,a-3*d,b+3,a,b-1)
    }
  }
}
function dragon(){
  // Cabeça em perfil. Os chifres, o olho e a presa ficam dentro do recorte redondo.
  poly(K,2,3,13,7,18,7,23,12,29,13,30,17,26,20,22,18,14,18,17,22,23,24,24,27,16,27,10,23,7,21,5,26,3,14,7,15,3,10,8,11)
  poly(red[2],5,7,13,9,18,8,22,13,28,14,29,16,26,18,19,16,13,17,13,21,21,25,16,25,9,20,6,22,8,18,6,16,10,17)
  poly('71212b',9,14,13,11,17,10,23,14,27,14,27,16,19,15,12,16,10,19,8,18)
  stroke('efa040',2,5,5,12,9,17,8,21,12,28,14)
  stroke(gold[5],1,4,4,11,8,15,8);stroke(fire[4],1,4,11,11,14,7,14,11,16)
  poly(K,10,9,16,11,19,13,14,14);line(13,11,16,13,sun[5],2);dot(14,12,white)
  line(25,15,27,15,K);line(12,19,10,22,red[4]);line(14,22,20,25,gold[3])
  for(const x of [16,20,25])line(x,17,x+1,x===20?20:18,gold[5])
  poly(fire[3],15,19,22,20,28,22,32,28,24,26,20,22)
  poly(fire[5],16,20,25,22,29,26,22,23)
  line(19,21,25,23,white,1)
}
function arrowRain(p){
  for(const [x,y] of [[9,18],[25,23],[14,30]]){
    const a=2.03
    line(x,y,x+10,y-20,p[3],4);line(x,y,x+10,y-20,p[5],2)
    if(p===arc){const {P,L}=tool(x,y,a);P(K,1,0,-7,-4,-14,0,-7,4);P(arc[3],0,0,-7,-3,-13,0,-7,3);P(arc[5],0,0,-7,-3,-13,0);L(white,1,0,0,-7,-2);L(ice[4],1,-7,2,-11,0)}else arrow(x,y,a,.72,p)
  }
}
function bow(){
  stroke('a78a65',1,4,6,7,26,28,29)
  for(const [c,w] of [[K,6],[wood[2],4],[gold[4],2]])stroke(c,w,4,5,7,8,13,9,22,13,25,20,26,25,29,28)
  stroke(gold[5],1,5,5,8,7,13,8,23,12,26,19,27,24)
  arrow(28,5,-.78,.8,steel,36)
}
function eye(){
  poly(K,2,16,10,10,17,8,23,10,30,15,24,22,16,25,9,22)
  poly(steel[3],5,16,12,12,19,11,27,15,21,21,13,22)
  disk(16,16,7,K);disk(16,16,5.8,C[3]);disk(16,16,4.3,C[5]);disk(16,16,2.6,K)
  for(const d of [-1,1]){
    line(16+d*8,16,16+d*14,16,red[4],2);line(16,16+d*8,16,16+d*14,red[4],2)
  }
  ring(16,16,11,red,-2.9,1.6,1,.7);ring(16,16,11,red,.3,1.6,1,.7);spark(14,13,1)
}
// Um desenho por habilidade. O tom muda conforme o elemento ou o tipo de golpe.
const icons={}
function paint(id,tone,draw,x,y){
  ground(tone,Object.keys(icons).length,x,y);draw();icons[id]=finish()
}
paint('k-atk','ice',()=>{sword(10,23,-.8);spark(18,9)})
paint('k-corte','red',()=>{sword(11,20,-.3,.82);ring(14,22,14,fire,3.24,3.36,1,1.6);spark(26,15,2,fire)})
paint('k-brado','sun',()=>face(steel))
paint('k-carga','ice',()=>{streaks(20,14,-.3);shield(19,15,-.32,.81,ice,steel);spark(26,8,3)})
paint('k-giro','sea',()=>{vortex(16,16,14,ice,false);sword(13,21,-.75,.55);ring(16,16,13,sea,0,2.4,.75,1.45)})
paint('c-atk','red',()=>{shield(15,17,0,.82,red);sword(23,23,-2.35,.84)})
paint('c-golpe','sun',()=>{shield(14,18,-.55,.87,red);flash(23,11)})
paint('c-brado','fire',()=>face(gold))
paint('c-muralha','sun',()=>{for(const i of [-1,1])shield(16+i*10,17,0,.61,steel);shield(16,16,0,.87,red);spark(12,8)})
paint('c-legiao','red',()=>{for(let i=0;i<3;i++)arrow(14+i*7,5+i*4,-1.11,.79,gold,30)})
paint('q-atk','jade',bow)
paint('q-lamina','sea',()=>{streaks(21,12);arrow(27,5,-.77,1.12,steel,25);spark(23,8)})
paint('q-salto','jade',eye)
paint('q-leque','jade',()=>{for(const a of [-1.29,-.78,-.27])arrow(6+24*cos(a),27+24*sin(a),a,.68,gold,33)})
paint('q-chuva','ice',()=>arrowRain(steel))
paint('v-atk','ice',()=>{axe(6,27,-.81,1.1);spark(22,19)})
paint('v-runa','ice',()=>{
  rock(16,17,1.02)
  for(const [w,c] of [[5,K],[3,ice[3]],[1,ice[6]]])stroke(c,w,22,4,11,17,20,15,12,29)
  spark(13,15)
})
paint('v-impeto','red',()=>{
  for(const x of [8,16,24]){
    poly(K,x+7,3,x+2,15,x-6,30,x-3,14)
    poly(fire[3],x+6,4,x,16,x-6,30,x-2,14);line(x+5,6,x-1,15,fire[5],2);line(x-1,15,x-5,27,white)
  }
})
paint('v-machado','sun',()=>{ring(16,16,12,fire,1.2,3.7,1,1.25);axe(23,26,-1.96,.81);spark(9,9)})
paint('v-furia','red',()=>face(wood,true))
paint('d-atk','fire',()=>{axe(9,27,-.95,.86,true);spark(14,7)})
paint('d-martelo','sun',()=>{
  rod(7,28,-.92,21);const {P,L}=tool(19,13,-.92)
  P(K,-6,-11,6,-11,6,10,-6,10);P(steel[2],-4,-10,4,-10,4,9,-4,9)
  L(steel[4],2,3,-9,3,8);L(steel[1],1,-3,-9,-3,8)
  for(const d of [-1,1]){L(K,5,-5,8*d,5,8*d);L(gold[3],3,-5,8*d,5,8*d);L(gold[5],1,-5,9*d,5,9*d)}
  spark(23,19)
})
paint('d-pedra','sun',()=>{streaks(19,14);rock(18,14);stroke(gold[4],1,20,7,24,10);rock(7,23,.34);rock(15,26,.23)})
paint('d-forja','fire',()=>{
  for(let i=0;i<4;i++)fireball(8+i*5,13,PI/2,.53+rand()*.28)
  poly(K,3,13,28,13,28,19,22,20,20,25,24,28,9,28,13,25,12,21,7,19)
  poly(steel[1],5,15,26,15,26,18,20,19,18,25,22,27,11,27,15,25,14,20)
  stroke(steel[3],2,5,15,26,15);line(5,14,26,14,white);line(13,20,18,20,steel[2])
})
paint('d-erupcao','fire',()=>{quake();for(const a of [-2.34,-1.57,-.8])fireball(16,21,a+PI,.77);flash(16,22)})
paint('a-atk','arc',()=>{
  disk(16,16,11,K);disk(16,16,9.7,arc[3]);disk(18,18,7.8,arc[1]);disk(16,17,5,arc[2])
  stroke(arc[4],1,21,10,18,15,20,16,17,19,15,18,14,21);spark(17,16,2,arc);ring(16,16,10,arc,2.7,2.7,1,.8);ring(16,16,12,ice,-.35,3.5,.45,.85);spark(12,10,3)
})
paint('a-raio','arc',()=>{streaks(22,11);
  poly(K,3,30,13,16,9,15,28,5,20,23,18,19)
  poly(arc[4],5,28,15,16,12,15,27,6,19,21,18,17)
  poly(ice[5],5,28,15,16,12,15,26,7)
  poly(arc[2],26,7,18,16,19,20)
  line(7,26,26,7,white);spark(21,9,2,ice);spark(9,21,1)})
paint('a-passo','arc',clock)
paint('a-cristal','arc',()=>arrowRain(arc))
paint('a-vortice','arc',()=>{vortex(16,16,14);spark(8,13,1);spark(23,20,1,ice)})
paint('p-atk','red',()=>{
  poly(fire[2],19,2,20,10,24,14,25,10,28,20,25,26,19,29,11,28,6,23,6,15,11,19,10,13)
  poly(fire[3],18,4,17,10,22,15,23,19,25,15,25,23,21,27,13,28,8,23,7,18,12,21,12,14)
  poly(fire[4],16,10,17,15,21,18,20,23,24,20,21,26,15,28,10,25,14,22,13,17)
  poly(fire[5],16,15,17,18,20,22,19,26,16,28,12,25,16,22)
  disk(16,25,2,white);line(22,5,23,8,fire[4]);line(8,10,7,13,fire[3])})
paint('p-cometa','fire',()=>{streaks(21,12);fireball(21,12,-.76,1.24);spark(22,12,2)})
paint('p-passo','fire',()=>{fireball(10,21,.97,.79);boot();ring(16,23,13,fire,.2,2.8,.4,1.2)})
paint('p-sopro','red',dragon)
paint('p-meteoro','red',()=>{for(const [x,y,s] of [[8,17,.61],[23,21,.74],[12,26,.79]])fireball(x,y,2.07,s,fire)})
paint('s-atk','sun',()=>{rod(5,28,-.83,22,.92,gold);disk(21,11,7,K);disk(21,11,5,gold[3]);disk(21,11,4,sea[2]);spark(20,10,3,sea)})
paint('s-lanca','sun',()=>{streaks(19,14);arrow(28,5,-.78,1.15,sun,26);spark(18,14,3)})
paint('s-prece','jade',()=>{wings(16,18,sea);cross(16,17,.83)})
paint('s-solo','sun',()=>{
  ring(16,22,12,sun,0,2*PI,.49,.83)
  for(const x of [8,24]){line(x,9,x,23,sun[4],2);spark(x,20,1)}
  cross(16,14,.63)
})
paint('s-milagre','sea',()=>{wings(16,18,sun);ring(16,9,7,sun,0,2*PI,.44,.8);flash(16,18,sun);spark(16,26,2,sun)})
paint('g-atk','sun',()=>{rod(6,27,-.75,29);spark(24,9,1)})
paint('g-chi','ice',()=>{ring(12,19,14,ice,-1.83,2.14,1,1.2);rod(4,28,-.73,22,.9);flash(20,13)})
paint('g-vento','sea',()=>{streaks(14,17,-.12);boot();stroke(ice[5],2,11,15,18,12,23,7,20,13,15,17,20,15,26,12);ring(14,20,13,sea,-.5,3.2,.4,.84)})
paint('g-tremor','sun',()=>{quake();rod(16,4,PI/2,16);spark(16,21,3)})
paint('g-mil','fire',()=>{streaks(16,16,-.32);for(const i of [0,1,2]){rod(4,14+i*7,-.36,26,.8);spark(24,7+i*7,2)}})
paint('m-atk','plum',()=>{sword(10,23,-.71,1,steel,true);spark(21,13,1)})
paint('m-dois','red',()=>{for(let i=0;i<2;i++){ring(8+7*i,22,16,plum,-2.2,2.86,1,1.2);sword(8+i*7,24,-.85,.76,steel,true)}})
paint('m-corrida','arc',()=>{streaks(21,13,-.3);sword(11,19,-.19,.82,steel,true);line(5,24,28,17,arc[5])})
paint('m-ruptura','red',()=>{quake();sword(22,9,2.12,.64,steel,true);spark(15,21)})
paint('m-lua','plum',()=>{disk(16,16,12,steel[4]);disk(21,13,10,C[0]);for(const d of [-1,1]){line(16-10*d,25,16+10*d,7,C[3],4);line(16-10*d,25,16+10*d,7,white)}spark(16,16)})
async function build(){
  const file=path.join(__dirname,'../icones-art.js')
  const {src,n,pos,teclas,geral,itens}=vm.runInNewContext(fs.readFileSync(process.argv[2]||file,'utf8')+';ICONES')
  const {data,info}=await sharp(Buffer.from(src.split(',')[1],'base64')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  if(n!==N || info.width!==8*N || info.height!==7*N)throw new Error('Formato inesperado do atlas')
  pos['c-atk']=[4*N,6*N];pos['c-brado']=[5*N,6*N]
  teclas.cent.space='c-atk';teclas.cent.e='c-brado'
  const grid=Object.values(teclas).flatMap(keys=>Object.values(keys))
  if(new Set(grid).size!==50||grid.some(id=>!icons[id]||!pos[id]))throw new Error('Confira as teclas')
  for(const id of grid){
    const [x,y]=pos[id]
    for(let j=0;j<N;j++)icons[id].copy(data,4*(info.width*(y+j)+x),j*N*4,(j+1)*N*4)
  }
  const atlas=await sharp(data,{raw:info}).webp({lossless:true,effort:6}).toBuffer()
  const meta={src:'data:image/webp;base64,'+atlas.toString('base64'),n,pos,teclas,geral,itens}
  fs.writeFileSync(file,'// Gerado por arte/habilidades.cjs com as poções de arte/icones.py.\nconst ICONES='+JSON.stringify(meta)+';\n')
  console.log(grid.length,'ícones de combate, atlas com',atlas.length,'bytes.')
}
build().catch(e=>{console.error(e);process.exitCode=1})
