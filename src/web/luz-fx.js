// Luz · motor de efeitos em partículas. É o PolyFX do jogo 3D trazido para o Canvas 2D:
// miolo branco, brilho que soma, labareda que se desfaz, faísca fina e fumaça. Nada é folha pronta: cada golpe sai diferente.
// Tudo é desenhado numa tela de um ponto por pixel do mundo e só então ampliado, para o brilho manter o grão do pixel art.
window.RPLuz=(()=>{
'use strict';
const PAL={
 fogo:['#ffffff','#fff0a0','#ffc23a','#ff7a1a','#d8341a','#7a1c12','#3a1410'],
 brasa:['#fff0a0','#ffb13a','#ff5a1a','#b02410','#4a120c'],
 arcano:['#ffffff','#f4c8ff','#c27aff','#7a3ad8','#4a22a0','#30146a'],
 astral:['#ffffff','#d8f0ff','#8fb8ff','#5a62e8','#2c2490'],
 aco:['#ffffff','#e4f0ff','#a9c8f4','#5f80c4','#2b3a70'],
 ouro:['#ffffff','#fff2b8','#ffd24a','#ee8f1e','#8a4a12'],
 bronze:['#ffffff','#ffe6b0','#ffb25a','#cf6a24','#6a3014'],
 escudo:['#ffffff','#d6ecff','#7fb4ff','#3a6ad8','#1a2e70'],
 raiva:['#ffffff','#ffd8b0','#ff7a3a','#e0281c','#5a0c10'],
 raio:['#ffffff','#d4fbff','#5fd8ff','#2a7af0','#1c2f9a'],
 poeira:['#e2cfa8','#bda57e','#8f7a5c','#655543'],
 pedra:['#b9b2aa','#8b847e','#5d5753','#37332f'],
 terra:['#b08a5c','#83623f','#57402a','#33261b'],
 fumaca:['#8d8178','#6a5f59','#4a423f','#332d2d'],
 nevoa:['#8f6ad0','#5c3aa0','#38216e','#20123f']
};
const PASSOS=24,TAM=48,VARS=4,QUADROS=12,TETO=900;
const R=(a,b)=>a+Math.random()*(b-a),lim=(v,a=0,b=1)=>v<a?a:v>b?b:v;
const rampa={};
for(const [k,l] of Object.entries(PAL)){
 const c=l.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
 rampa[k]=Array.from({length:PASSOS},(_,i)=>{const t=i/(PASSOS-1)*(c.length-1),a=Math.min(c.length-2,t|0),f=t-a;return c[a].map((v,j)=>Math.round(v+(c[a+1][j]-v)*f))})
}
const rgb=(pal,u)=>rampa[pal][Math.round(lim(u)*(PASSOS-1))],css=(pal,u,a=1)=>{const c=rgb(pal,u);return `rgba(${c[0]},${c[1]},${c[2]},${a})`};
const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};

// ───────────── texturas, feitas uma vez ─────────────
const semente=(()=>{let s=7;return()=>(s=s*16807%2147483647)/2147483647})(),GRADE=Array.from({length:4096},semente);
const no=(x,y)=>GRADE[(y&63)*64+(x&63)];
function ruido(x,y){const a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b,u=f*f*(3-2*f),v=g*g*(3-2*g);return (no(a,b)*(1-u)+no(a+1,b)*u)*(1-v)+(no(a,b+1)*(1-u)+no(a+1,b+1)*u)*v}
const nuvem=(x,y)=>ruido(x,y)*.55+ruido(x*2.1+9,y*2.1+4)*.3+ruido(x*4.3+3,y*4.3+17)*.15;
const texturas={};
// Corpo que nasce cheio e claro e vai sendo comido pelas beiradas. `fio` troca a chama cheia por véu arcano.
function corpo(tipo,pal){
 const chave=tipo+pal;if(texturas[chave])return texturas[chave];
 const c=tela(TAM*QUADROS,TAM*VARS),x=c.getContext('2d'),d=x.createImageData(c.width,c.height);
 for(let v=0;v<VARS;v++)for(let q=0;q<QUADROS;q++){
  const u=q/(QUADROS-1);
  for(let j=0;j<TAM;j++)for(let i=0;i<TAM;i++){
   const a=(i+.5)/TAM*2-1,b=(j+.5)/TAM*2-1,r=Math.hypot(a,b);if(r>=1&&tipo!=='chama')continue;
   let n=nuvem(a*2.4+v*11+3,b*2.4+v*7+u*1.3),calor,alfa,tom;
   if(tipo==='fumo'){calor=(1-r)*1.5+(n-.5)*1.3-u*.95;if(calor<=0)continue;alfa=Math.min(1,calor*3.2)*(1-u*.55);tom=.55+(a+b)*.34-(n-.5)*.7}
   else if(tipo==='veu'){n=1-Math.abs(n*2-1)*2.1;calor=(1-r)*1.15+(n-.45)*1.05-u*1.05-.1;if(calor<=0)continue;alfa=Math.min(1,calor*2.6);tom=u*.55+(1-Math.min(1,calor))*.62}
   else if(tipo==='chama'){// língua em pé: barriga embaixo, ponta que dança em cima
    const h=(1-b)/2,larg=h<.28?.81*Math.sqrt(Math.max(0,1-((.28-h)/.27)**2)):.81*(1-((h-.28)/.72)**1.25),ond=(ruido(v*9+h*2.6-u*2.4,v*5+.5)-.5)*h*.95;const q=Math.abs(a-ond)/Math.max(.02,larg*.92);if(q>=1.25)continue;
    n=nuvem(a*2.2+v*11,b*1.9+u*3+v*3);calor=(1-q)*1.5+(n-.5)*.9-h*.35+.2-u*1.35;if(calor<=0)continue;alfa=Math.min(1,calor*6);tom=.1+u*.34+h*.22+(1-Math.min(1,calor*.8))*.5}
   else{calor=(1-r)*1.45+(n-.5)*1.5-u*1.2;if(calor<=0)continue;alfa=Math.min(1,calor*6);tom=u*.5+(1-Math.min(1,calor*.95))*.62}
   const p=((v*TAM+j)*c.width+q*TAM+i)*4,k=rgb(pal,tom);d.data[p]=k[0];d.data[p+1]=k[1];d.data[p+2]=k[2];d.data[p+3]=alfa*255
  }
 }
 x.putImageData(d,0,0);return texturas[chave]=c
}
function halo(pal,u){
 const k=Math.round(lim(u)*(PASSOS-1)),chave='halo'+pal+k;if(texturas[chave])return texturas[chave];
 const c=tela(64,64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 // Do miolo para a borda a cor esquenta: branco, depois o tom, depois o tom fechado.
 for(const [t,a,d] of [[0,1,0],[.12,.84,.05],[.3,.46,.2],[.55,.17,.36],[.8,.04,.5],[1,0,.6]])g.addColorStop(t,css(pal,u+d,a));
 x.fillStyle=g;x.fillRect(0,0,64,64);return texturas[chave]=c
}

// Lascas de pedra facetadas, com luz de cima.
function lasca(pal){
 const chave='lasca'+pal;if(texturas[chave])return texturas[chave];
 const c=tela(16*VARS,16),x=c.getContext('2d');
 for(let v=0;v<VARS;v++){
  const n=6,l=Array.from({length:n},(_,i)=>{const a=i/n*6.283+semente()*.6,r=4.6+semente()*2.8;return [v*16+8+Math.cos(a)*r,8+Math.sin(a)*r*.86]}),mx=v*16+7+semente()*2,my=6.4+semente()*1.6;
  x.fillStyle=css(pal,1);x.beginPath();l.forEach(q=>x.lineTo(q[0]+(q[0]-v*16-8)*.16,q[1]+(q[1]-8)*.16));x.fill();
  for(let i=0;i<n;i++){const a=l[i],b=l[(i+1)%n],luz=((a[1]+b[1])/2-8)/7*.5+((a[0]+b[0])/2-v*16-8)/7*.16;x.fillStyle=css(pal,lim(.36+luz*.9));x.beginPath();x.moveTo(mx,my);x.lineTo(...a);x.lineTo(...b);x.fill()}
 }
 return texturas[chave]=c
}

// ───────────── telas de trabalho: corpo e brilho, no chão e no ar ─────────────
const camadas={};
for(const k of ['chao','ar'])camadas[k]=['corpo','brilho'].map(()=>{const c=tela(8,8);return{c,x:c.getContext('2d'),q:null}});
let grãos=[],efeitos=[],ultimo=0,ox=0,oy=0,larg=8,alt=8;
let relogio=null;const clock=()=>relogio??worldTime;
function marca(t,x,y,r){const q=t.q;if(!q)t.q=[x-r,y-r,x+r,y+r];else{if(x-r<q[0])q[0]=x-r;if(y-r<q[1])q[1]=y-r;if(x+r>q[2])q[2]=x+r;if(y+r>q[3])q[3]=y+r}}

// Um grão. tipo: fogo, chama, veu, fumo (corpo) · luz, fio, astro (brilho) · px (pixel).
function P(o){
 if(grãos.length>=TETO)return;
 const g=Object.assign({tipo:'luz',pal:'fogo',x:0,y:0,z:0,vx:0,vy:0,vz:0,g:0,arr:0,vida:.4,t:0,s0:8,s1:0,u0:0,u1:1,a:1,rot:R(0,6.28),giro:0,estica:1,v:Math.random()*VARS|0,camada:'ar'},o);
 g.soma??=g.tipo==='luz'||g.tipo==='fio'||g.tipo==='astro'||g.tipo==='px';g.t=-(o.espera||0);grãos.push(g);return g
}
function estrela(c,x,y,r,rot,fino=.13){c.beginPath();for(let i=0;i<8;i++){const a=rot+i*Math.PI/4,q=i%2?r*fino:i%4?r*.62:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.fill()}
function pinta(g){
 const u=g.t/g.vida,base=g.segue?.tracked||g.segue,x=g.x+(base?base.rx??base.x:0)-ox,y=g.y+(base?base.ry??base.y:0)-g.z-oy;
 const s=g.cresce?g.s0+(g.s1-g.s0)*(1-(1-u)**2.4):g.s0+(g.s1-g.s0)*u,cor=g.u0+(g.u1-g.u0)*u;
 const raio=Math.max(s*Math.max(1,g.estica),2);if(x<-raio||y<-raio||x>larg+raio||y>alt+raio||s<=.2)return;
 const t=camadas[g.camada][g.soma?1:0],c=t.x;let a=g.a*(g.some?Math.min(1,(1-u)*g.some):1);if(g.pisca&&Math.random()<g.pisca)a*=.25;if(a<=.01)return;
 marca(t,x,y,raio+2);c.globalAlpha=a;
 if(g.tipo==='px'){const q=Math.max(1,Math.round(s));c.fillStyle=css(g.pal,cor);c.fillRect(Math.round(x-q/2),Math.round(y-q/2),q,q)}
 else if(g.tipo==='luz')c.drawImage(halo(g.pal,cor),x-s,y-s*(g.chato||1),s*2,s*2*(g.chato||1));
 else if(g.tipo==='astro'){c.globalAlpha=a*.55;c.fillStyle=css(g.pal,cor+.45);estrela(c,x,y,s*1.06,g.rot,(g.fino||.13)*1.9);c.globalAlpha=a;c.fillStyle=css(g.pal,cor);estrela(c,x,y,s,g.rot,g.fino)}
 else if(g.tipo==='pedra'){c.save();c.translate(Math.round(x),Math.round(y));c.rotate(Math.round(g.rot*2.5)/2.5);c.drawImage(lasca(g.pal),g.v*16,0,16,16,-s,-s,s*2,s*2);c.restore()}
 else if(g.tipo==='fio'){
  const v=Math.hypot(g.vx,g.vy-g.vz)||1,n=s*g.estica,dx=g.vx/v*n,dy=(g.vy-g.vz)/v*n;marca(t,x-dx,y-dy,2);
  c.lineCap='butt';c.strokeStyle=css(g.pal,cor+.25);c.lineWidth=Math.max(1,s*.5);c.beginPath();c.moveTo(x-dx,y-dy);c.lineTo(x,y);c.stroke();
  c.strokeStyle=css(g.pal,cor);c.lineWidth=Math.max(1,s);c.beginPath();c.moveTo(x-dx*.42,y-dy*.42);c.lineTo(x,y);c.stroke()
 }else{
  const q=Math.min(QUADROS-1,(g.q0||0)+u*(QUADROS-(g.q0||0))|0);c.save();c.translate(x,y);c.rotate(g.rot);if(g.estica!==1)c.scale(g.estica,1/Math.sqrt(g.estica));
  c.drawImage(corpo(g.tipo,g.pal),q*TAM,g.v*TAM,TAM,TAM,-s,-s,s*2,s*2);c.restore()
 }
}
const sumiu=o=>o&&(o.dead||'tracked' in o&&!o.tracked||(o.tracked||o).hp<=0);
// `vez` marca o que vale por um quadro só: cabeça de projétil e luz que acompanha. Efeito contínuo: tick emite, pinta desenha à mão. `c` já vem na escala do mundo.
function efeito(o){const e=Object.assign({at:clock()+(o.espera||0),dur:.5,camada:'ar'},o);efeitos.push(e);return e}
function passo(){
 const now=clock();let dt=now-ultimo;ultimo=now;if(dt<=0||dt>1){if(dt>1){grãos=[];efeitos=efeitos.filter(e=>e.at+e.dur>now)}return}
 dt=Math.min(dt,.05);
 for(const e of [...efeitos])if(now>=e.at&&now<e.at+e.dur&&!sumiu(e.segue))e.tick?.((now-e.at)/e.dur,dt,now-e.at);
 efeitos=efeitos.filter(e=>{if(e.vez?!e.visto:now<e.at+e.dur&&!sumiu(e.segue))return true;e.fim?.();return false});
 let n=0;
 for(const g of grãos){
  if(g.vez){if(!g.visto)grãos[n++]=g;continue}
  g.t+=dt;if(g.t>=g.vida||sumiu(g.segue))continue;grãos[n++]=g;if(g.t<0)continue;
  const f=g.arr?Math.exp(-g.arr*dt):1;g.vx*=f;g.vy*=f;g.vz=g.vz*f-g.g*dt;
  if(g.alvo){const dx=g.alvo.x-g.x,dy=g.alvo.y-g.y,d=Math.hypot(dx,dy)||1;g.vx+=(dx/d-dy/d*(g.gira||0))*g.puxa*dt;g.vy+=(dy/d+dx/d*(g.gira||0))*g.puxa*dt;if(d<7)g.t=g.vida}
  g.x+=g.vx*dt;g.y+=g.vy*dt;g.z+=g.vz*dt;g.rot+=g.giro*dt;if(g.chao&&g.z<0){g.z=0;g.vz*=-.35;g.vx*=.5;g.vy*=.5}
 }
 grãos.length=n
}
function desenha(c,camada,quadro){
 if(camada==='chao'){
  passo();[ox,oy,larg,alt]=quadro||[Math.floor(camera.drawX)-2,Math.floor(camera.drawY)-2,Math.ceil(viewport.width)+4,Math.ceil(viewport.height)+4];
  for(const l of Object.values(camadas))for(const t of l)if(t.c.width<larg||t.c.height<alt){t.c.width=larg;t.c.height=alt;t.q=null}
 }
 const l=camadas[camada],now=clock();
 for(const g of grãos)if(g.camada===camada&&g.t>=0){pinta(g);g.visto=true}
 for(const e of efeitos)if(e.pinta&&e.camada===camada&&now>=e.at){e.visto=true;
  for(const t of l){t.x.save();t.x.globalAlpha=1;t.x.translate(-ox,-oy)}
  e.pinta(l[0].x,l[1].x,(now-e.at)/e.dur,now-e.at,(x,y,r)=>{for(const t of l)marca(t,x-ox,y-oy,r)});
  for(const t of l)t.x.restore()
 }
 c.save();c.imageSmoothingEnabled=false;
 l.forEach((t,i)=>{
  if(!t.q)return;const x=Math.max(0,Math.floor(t.q[0])),y=Math.max(0,Math.floor(t.q[1])),w=Math.min(larg,Math.ceil(t.q[2]))-x,h=Math.min(alt,Math.ceil(t.q[3]))-y;t.q=null;if(w<=0||h<=0)return;
  // O brilho entra primeiro como tinta e cor, e só depois como soma: assim ele aparece também no piso claro do Olimpo.
  if(i){c.globalCompositeOperation='multiply';c.drawImage(t.c,x,y,w,h,ox+x,oy+y,w,h);c.globalCompositeOperation='source-over'}c.globalAlpha=i?.6:1;c.drawImage(t.c,x,y,w,h,ox+x,oy+y,w,h);if(i){c.globalAlpha=.75;c.globalCompositeOperation='lighter';c.drawImage(t.c,x,y,w,h,ox+x,oy+y,w,h);c.globalCompositeOperation='source-over'}
  t.x.globalAlpha=1;t.x.clearRect(x,y,w,h)
 });
 c.restore()
}

// ───────────── peças prontas ─────────────
function clarao(x,y,r,pal,dur=.14,astro=1){
 P({x,y,pal,s0:r*1.5,s1:r*.8,u0:0,u1:.45,vida:dur,some:1.6});P({x,y,pal,s0:r*.6,s1:r*.2,u0:0,u1:.1,vida:dur*.8});
 if(astro)P({tipo:'astro',x,y,pal,s0:r*1.7*astro,s1:r*.3,u0:0,u1:.3,vida:dur*1.25,rot:R(-.2,.2)})
}
// Faíscas finas. dir/abre fecham o leque; sem dir, saem para todo lado.
function faiscas(x,y,n,o={}){
 const {dir=null,abre=.5,v=[110,270],pal='fogo',s=[1.2,2.4],vida=[.2,.48],g=240,estica=7,sobe=[20,110],arr=3.2,espera=0}=o;
 for(let i=0;i<n;i++){const a=dir===null?(i+R(0,.9))/n*6.283:dir+R(-abre,abre),q=R(...v);
  P({tipo:'fio',pal,x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q*.72,vz:R(...sobe),g,arr,vida:R(...vida),s0:R(...s),s1:.7,estica:R(.6,1.2)*estica,u0:0,u1:.72,espera})}
}
// Pixels soltos que sobem piscando.
function cinzas(x,y,n,raio,o={}){for(let i=0;i<n;i++)P({tipo:'px',pal:'brasa',x:x+R(-raio,raio),y:y+R(-raio,raio)*.55,vx:R(-12,12),vy:R(-4,4),vz:R(14,52),arr:.8,vida:R(.5,1.15),s0:R(1,2.4),s1:1,u0:0,u1:.85,pisca:.18,espera:R(0,.12),...o})}
function explosao(x,y,r,o={}){
 const {pal='fogo',corpo:tipo='fogo',fumaca=true,faisca=14,cinza=9,dir=null}=o,k=r/30;
 clarao(x,y,r*1.05,pal,.15);
 P({x,y:y+r*.3,pal,s0:r*1.7,s1:r*2.3,u0:.3,u1:.75,vida:.42,some:1,a:.5,chato:.6,camada:'chao'});
 P({x,y,pal,s0:r*1.5,s1:r*1.1,u0:.3,u1:.8,vida:.4,some:1,a:.65});
 const n=Math.round(9+k*2);
 for(let i=0;i<n;i++){const a=(i+R(0,.8))/n*6.283,q=R(40,130)*k,dx=dir===null?0:Math.cos(dir)*60*k,dy=dir===null?0:Math.sin(dir)*60*k;
  P({tipo,pal,x:x+Math.cos(a)*r*.12,y:y+Math.sin(a)*r*.1,vx:Math.cos(a)*q+dx,vy:Math.sin(a)*q*.7+dy,vz:R(6,48)*k,arr:5.5,vida:R(.3,.62),s0:r*R(.3,.42),s1:r*R(.52,.8),cresce:1,giro:R(-1.6,1.6),espera:R(0,.045),soma:i%3===0})}
 faiscas(x,y,faisca,{pal,v:[120*k+50,300*k+60]});
 if(cinza)cinzas(x,y,cinza,r*.7,pal==='fogo'?{}:{pal});
 if(fumaca)for(let i=0;i<5;i++)P({tipo:'fumo',pal:'fumaca',x:x+R(-.5,.5)*r,y:y+R(-.35,.2)*r,vx:R(-14,14),vz:R(16,34),arr:.6,vida:R(.7,1.25),s0:r*.3,s1:r*R(.65,.95),cresce:1,a:.72,giro:R(-.7,.7),espera:R(.12,.22)})
}
// Poeira de chão em rolos que se abrem. Com dir, sai em leque.
function poeira(x,y,n,raio,o={}){
 const {dir=null,abre=1.1,forca=1,pal='poeira',sobe=[4,26],a=.8,s=[5,12]}=o;
 for(let i=0;i<n;i++){const q=dir===null?(i+R(0,.9))/n*6.283:dir+R(-abre,abre),v=R(36,120)*forca;
  P({tipo:'fumo',pal,x:x+Math.cos(q)*raio,y:y+Math.sin(q)*raio*.55,vx:Math.cos(q)*v,vy:Math.sin(q)*v*.55,vz:R(...sobe),arr:4.2,vida:R(.42,.85),s0:s[0]*R(.7,1.1),s1:s[1]*R(.8,1.35),cresce:1,a,giro:R(-1.2,1.2),camada:Math.sin(q)<-.2?'chao':'ar',espera:R(0,.05)})}
}
// Lascas que voam, quicam e param.
function pedras(x,y,n,o={}){
 const {dir=null,abre=.8,v=[40,150],sobe=[90,230],pal='pedra',s=[1.8,4.2],vida=[.6,1.1],raio=3}=o;
 for(let i=0;i<n;i++){const q=dir===null?R(0,6.283):dir+R(-abre,abre),f=R(...v);
  P({tipo:'pedra',pal,x:x+Math.cos(q)*raio,y:y+Math.sin(q)*raio*.55,vx:Math.cos(q)*f,vy:Math.sin(q)*f*.55,vz:R(...sobe),g:620,chao:1,vida:R(...vida),s0:R(...s),s1:1.4,giro:R(-14,14),some:5})}
}
// Corte em meia-lua: lâmina fina que varre, afina na cauda e se desfaz em pontos.
function corte(o){
 const e=Object.assign({x:0,y:0,ang:0,raio:34,abre:1.25,dentro:.36,pal:'aco',fio:'aco',dur:.24,sentido:1,chato:.74,gira:0,rola:0,pontos:1},o);
 return efeito({espera:o.espera||0,dur:e.dur,segue:o.segue,camada:e.camada||'ar',solto:0,
  pinta(b,l,u,t,marca){
   const base=e.segue,x=e.x+(base?base.rx??base.x:0),y=e.y+(base?base.ry??base.y:0),vai=1-(1-Math.min(1,u*1.75))**2.6,vem=lim((u-.3)/.7)**1.5,r=e.raio*(.93+.09*u);marca(x,y,r+10);
   const a0=-e.abre,a1=e.abre,ini=a0+(a1-a0)*vem*.92,fim=a0+(a1-a0)*vai;if(fim-ini<.04)return;
   const cx=Math.cos(e.ang),sx=Math.sin(e.ang),pt=(a,q)=>{const s=a*e.sentido+e.gira+e.rola*u,i=Math.cos(s)*q,j=Math.sin(s)*q;return [x+cx*i-sx*j,y+(sx*i+cx*j)*e.chato]};
   const lua=(c,gr,cor,al,de=0)=>{const n=20;c.globalAlpha=al;c.fillStyle=cor;c.beginPath();for(let i=0;i<=n;i++)c.lineTo(...pt(ini+(fim-ini)*(de+(1-de)*i/n),r));for(let i=n;i>=0;i--){const f=de+(1-de)*i/n;c.lineTo(...pt(ini+(fim-ini)*f,r*(1-gr*Math.sin(Math.PI*Math.min(1,f**1.5*1.02))*(1-u*.55))))}c.closePath();c.fill()};
   const some=1-u*u;
   lua(b,e.dentro,css(e.pal,.78),.62*some);lua(l,e.dentro*.82,css(e.pal,.52),.8*some,.06);lua(l,e.dentro*.46,css(e.pal,.3),.95*some,.16);lua(l,e.dentro*.2,css(e.fio,0),1,.3);l.globalAlpha=b.globalAlpha=1;
   if(u<.62){const [hx,hy]=pt(fim,r*.96);l.globalAlpha=.9*(1-u);l.drawImage(halo(e.pal,.3),hx-11,hy-11,22,22);l.globalAlpha=1}
  },
  tick(u,dt){
   if(!e.pontos)return;const base=e.segue,x=e.x+(base?base.rx??base.x:0),y=e.y+(base?base.ry??base.y:0);this.solto+=dt*95*e.pontos;
   while(this.solto>1){this.solto--;const vai=1-(1-Math.min(1,u*1.75))**2.6,a=(-e.abre+2*e.abre*vai*R(.35,1))*e.sentido+e.gira+e.rola*u,q=e.raio*R(.8,1.03),i=Math.cos(a),j=Math.sin(a),cx=Math.cos(e.ang),sx=Math.sin(e.ang),px=cx*i-sx*j,py=sx*i+cx*j,g=R(24,90)*e.sentido;
    P({tipo:'px',pal:e.pal,x:x+px*q,y:y+py*q*e.chato,vx:-py*g+px*26,vy:(px*g+py*26)*e.chato,arr:3,vida:R(.16,.42),s0:R(1,2.3),s1:1,u0:0,u1:.75,camada:e.camada||'ar'})}
  }
 })
}
// O baque: clarão, risco atravessado na direção do golpe, faísca em leque e pontos.
function impacto(x,y,o={}){
 const {pal='aco',k=1,ang=0,faisca=9,risco=1,espera=0}=o,t=ang+R(-.5,.5);
 P({pal,x,y,s0:18*k,s1:10*k,u0:.16,u1:.6,vida:.13,some:1.5,a:.85,espera});P({pal,x,y,s0:6*k,s1:3,u0:0,u1:.2,vida:.09,espera});
 if(risco){P({tipo:'astro',pal,x,y,s0:29*k,s1:6*k,u0:.04,u1:.5,vida:.14,rot:t,fino:.045,espera});if(k>1)P({tipo:'astro',pal,x,y,s0:20*k,s1:4*k,u0:.12,u1:.55,vida:.18,rot:t+R(.6,.95),fino:.045,espera:espera+.025})}
 for(let i=0;i<Math.round(faisca*k);i++){const a=ang+R(-1,1)*(i%4?.75:2.6),v=R(120,320)*(.7+k*.3);P({tipo:'fio',pal:i%3?pal:'ouro',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.75,vz:R(0,90),g:420,arr:3,vida:R(.16,.4),s0:R(1,2.1),s1:.7,estica:R(6,11),u0:0,u1:.7,espera})}
 for(let i=0;i<4*k;i++){const a=ang+R(-1.4,1.4),v=R(30,120);P({tipo:'px',pal,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7,vz:R(30,110),g:360,arr:1,vida:R(.3,.6),s0:R(1.4,2.6),s1:1,u0:.05,u1:.8,espera})}
}
// Raio: quebrado, com galhos, e refeito a cada piscada.
function raio(a,b,o={}){
 const {pal='raio',dur=.2,k=1,galhos=3,solto=.16,camada='ar',espera=0}=o,q=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/q,ny=(b.x-a.x)/q;let traço,ult=-1;
 const quebra=(p0,p1,n,w)=>{const l=[p0];for(let i=1;i<n;i++){const s=i/n,d=R(-1,1)*w;l.push([p0[0]+(p1[0]-p0[0])*s+nx*d,p0[1]+(p1[1]-p0[1])*s+ny*d])}l.push(p1);return l};
 return efeito({espera,dur,camada,pinta(c,l,u,t,marca){
  marca((a.x+b.x)/2,(a.y+b.y)/2,q*.75+14);const passo=t/.045|0;
  if(passo!==ult){ult=passo;const tronco=quebra([a.x,a.y],[b.x,b.y],Math.max(4,Math.round(q/15)),q*solto*.5);traço=[[tronco,1]];for(let i=0;i<galhos;i++){const p=tronco[1+Math.random()*(tronco.length-2)|0],s=R(.16,.36)*q,an=Math.atan2(b.y-a.y,b.x-a.x)+R(.4,1)*(Math.random()<.5?-1:1);traço.push([quebra(p,[p[0]+Math.cos(an)*s,p[1]+Math.sin(an)*s],4,s*.22),.5])}}
  const f=(1-u)**.7;l.lineJoin='miter';
  for(const [la,g,al] of [[7,.72,.3],[3.4,.45,.75],[1.4,0,1]])for(const [tr,z] of traço){l.globalAlpha=al*f*(z<1?.8:1);l.strokeStyle=css(pal,g);l.lineWidth=Math.max(1,la*k*z);l.beginPath();for(const p of tr)l.lineTo(p[0],p[1]);l.stroke()}
  l.globalAlpha=1
 }})
}
// Rachadura no chão: nasce acesa e esfria.
function rachadura(x,y,ang,comp,o={}){
 const {pal='brasa',dur=1.5,k=1,espera=0}=o,n=Math.max(4,Math.round(comp/9)),l=[[x,y]],gal=[];
 for(let i=1;i<=n;i++){const s=i/n*comp,d=i===n?0:R(-1,1)*4.6*k;l.push([x+Math.cos(ang)*s-Math.sin(ang)*d,y+(Math.sin(ang)*s+Math.cos(ang)*d)]);if(i<n&&Math.random()<.45){const a=ang+R(.5,1.1)*(Math.random()<.5?-1:1),c=R(6,15)*k;gal.push([l[i],[l[i][0]+Math.cos(a)*c,l[i][1]+Math.sin(a)*c*.8]])}}
 return efeito({espera,dur,camada:'chao',pinta(c,b,u,t,marca){
  marca(x+Math.cos(ang)*comp/2,y+Math.sin(ang)*comp/2,comp*.7+10);const vai=Math.min(1,t/.1),m=Math.max(2,Math.ceil(vai*l.length)),some=lim((1-u)*3.2),quente=lim(1-t/(dur*.62));
  const risca=(c,la)=>{for(let i=1;i<m;i++){c.lineWidth=Math.max(1,la*(1-i/l.length*.65));c.beginPath();c.moveTo(...l[i-1]);c.lineTo(...l[i]);c.stroke()}if(vai>=1){c.lineWidth=Math.max(1,la*.45);for(const [p,q] of gal){c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()}}};
  c.globalAlpha=.8*some;c.strokeStyle='#14100f';risca(c,4.6*k);c.globalAlpha=1;
  if(quente>0){b.globalAlpha=.4*quente;b.strokeStyle=css(pal,.55);risca(b,6*k);b.globalAlpha=quente;b.strokeStyle=css(pal,.1+.55*(1-quente));risca(b,1.9*k);b.globalAlpha=1}
 }})
}
function limpa(){grãos=[];efeitos=[]}
// Roda uma cena à parte, até o instante t, e devolve a figura: é assim que nascem os ícones das habilidades.
function retrato(w,h,t,cena){
 const guarda=[grãos,efeitos,ultimo],c=tela(w,h),x=c.getContext('2d');grãos=[];efeitos=[];ultimo=relogio=1;
 try{const cada=cena(x);while(relogio<1+t){relogio+=1/60;cada?.(relogio-1,1/60);if(relogio<1+t)passo()}for(const k of ['chao','ar'])desenha(x,k,[0,0,w,h])}finally{relogio=null;[grãos,efeitos,ultimo]=guarda}
 return c
}
return {P,R,lim,css,rgb,efeito,desenha,clarao,faiscas,cinzas,explosao,poeira,pedras,corte,impacto,raio,rachadura,estrela,corpo,halo,limpa,retrato,conta:()=>grãos.length+efeitos.length,PAL}
})();
