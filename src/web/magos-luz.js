// Arcanista e Pyromancer · os desenhos, todos em partículas (luz-fx.js). As regras ficam em magos-fx.js.
// O fogo é corpo: labareda, brasa e fumaça. O arcano é linha: fio, brilho e véu. Sem círculo no chão.
window.RPMagosLuz=(()=>{
'use strict';
const {P,R,lim,css,efeito,clarao,faiscas,cinzas,explosao}=RPLuz,TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const folha=(c,x,y,ang,comp,larg)=>{const a=Math.cos(ang),b=Math.sin(ang);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+a*comp*.35-b*larg,y+b*comp*.35+a*larg,x+a*comp,y+b*comp);c.quadraticCurveTo(x+a*comp*.35+b*larg,y+b*comp*.35-a*larg,x,y);c.fill()};
const fuso=(c,x,y,ang,tras,frente,larg)=>{const a=Math.cos(ang),b=Math.sin(ang);c.beginPath();c.moveTo(x+a*frente,y+b*frente);c.quadraticCurveTo(x-b*larg,y+a*larg,x-a*tras,y-b*tras);c.quadraticCurveTo(x+b*larg,y-a*larg,x+a*frente,y+b*frente);c.fill()};

// ───────────── fogo ─────────────
const lingua=(x,y,s,o={})=>P({tipo:'chama',x,y,vz:R(16,40),vx:R(-5,5),arr:.4,vida:R(.3,.55),s0:s,s1:s*.55,rot:R(-.16,.16),soma:Math.random()<.3,...o});
function maoFogo(x,y,forte){
 clarao(x,y,forte?11:7,'fogo',.14);for(let i=0;i<(forte?7:4);i++)lingua(x+R(-3,3),y-3+R(-2,2),forte?R(7,11):R(5,7),{espera:R(0,.1)});faiscas(x,y,forte?6:3,{v:[40,120],s:[1,1.8],estica:5})
}
// Cabeça e cauda do projétil: chamado a cada quadro, já na posição do mundo.
function bolaFogo(x,y,ang,k,dt){
 const a=Math.cos(ang),b=Math.sin(ang);
 P({x,y,s0:17*k,s1:17*k,u0:.45,u1:.45,a:.55,vez:1});P({x,y,s0:8*k,s1:8*k,u0:.05,u1:.05,vez:1});
 const n=Math.max(1,Math.round(dt*(110+50*k)));
 for(let i=0;i<n;i++){const v=i/n,q=340*dt*v;
  P({tipo:'fogo',x:x-a*q+R(-1.5,1.5)*k,y:y-b*q+R(-1.5,1.5)*k,vx:a*70+R(-16,16),vy:b*70+R(-16,16),vz:R(0,16),vida:R(.14,.34)*(.7+k*.4),s0:R(6,8.5)*k,s1:2,soma:i%2,giro:R(-3,3),q0:1})}
 if(Math.random()<dt*46*k)P({tipo:'fio',x,y,vx:-a*R(20,90)+R(-50,50),vy:-b*R(20,90)+R(-40,40),vz:R(0,50),g:170,arr:1.5,vida:R(.25,.5),s0:R(1,2)*k,s1:.7,estica:5,u0:.1,u1:.8});
 if(k>1.2&&Math.random()<dt*30)P({tipo:'fumo',pal:'fumaca',x:x-a*14,y:y-b*14,vz:16,vida:.6,s0:5,s1:12,a:.38});
 if(k>1.2)P({x,y:y+21,s0:20,s1:20,u0:.55,u1:.55,a:.26,vez:1,chato:.5,camada:'chao'})
}
function impactoFogo(x,y,forte,espera=0,ang=null){
 const fn=()=>{if(forte)explosao(x,y,34,{faisca:20,cinza:14,dir:ang});else{explosao(x,y,13,{faisca:7,cinza:3,fumaca:false,dir:ang})}};
 espera?efeito({espera,dur:.01,tick(){if(!this.foi){this.foi=1;fn()}},fim(){if(!this.foi)fn()}}):fn()
}
// Chama de chão: brota, vive e morre. Sem base redonda; só línguas, brasa e um clarão baixo.
function fogueira(x,y,espera,vida,k=1){
 const pés=Array.from({length:k>.8?3:2},(_,i)=>[R(-11,11)*k,R(-5,5)*k,R(.7,1.1)]);
 efeito({espera,dur:vida,n:0,tick(u,dt){
  const f=Math.min(1,u*9,(1-u)*3.2)*k;this.n+=dt*(15+9*k);
  while(this.n>1){this.n--;const [a,b,c]=pés[Math.random()*pés.length|0],s=R(8,13)*c*(.4+f*.75);lingua(x+a+R(-2,2),y+b-s*.7,s,{vida:R(.26,.46)*(.6+f*.4)});if(Math.random()<.14)cinzas(x+a,y+b-8,1,6)}
  if(!this.l||Math.random()<.3)this.l=R(.75,1);P({x,y:y-2,s0:26*f,s1:26*f,u0:.5,u1:.5,a:.3*this.l,vez:1,chato:.55,camada:'chao'})
 }})
}
function jato(x,y,k,alvo=null){
 clarao(x,y-12,12*k,'fogo',.12);
 for(let i=0;i<14*k;i++){const a=i/14*TAU+R(-.2,.2);P({tipo:'fogo',x:x+Math.cos(a)*8*k,y:y+Math.sin(a)*4*k,vx:-Math.sin(a)*64*k,vy:Math.cos(a)*30*k,vz:R(50,130),arr:1.6,vida:R(.3,.56),s0:R(7,11)*k,s1:3,soma:i%3===0,giro:R(-3,3),segue:alvo})}
 faiscas(x,y-8,9*k|0,{v:[50,150],sobe:[80,200]});cinzas(x,y-8,7,10)
}
function arde(m,vida,k=1){
 efeito({dur:vida,segue:m,n:0,tick(u,dt){this.n+=dt*15;while(this.n>1){this.n--;lingua(R(-10,10)*k,R(-24,-2)*k,R(5,9)*k*(1-u*.35),{segue:m,vida:R(.24,.42)});if(Math.random()<.2)cinzas(0,-14*k,1,9*k,{segue:m})}}})
}
// Sopro: nasce fino e branco na mão, abre, avermelha e morre em fumaça.
function sopro(x,y,d,espera=0){
 const ang=Math.atan2(d.dy,d.dx),ox=x+d.dx*13,oy=y-18+d.dy*9;
 efeito({espera,dur:.52,n:0,tick(u,dt){
  const f=Math.min(1,u*7,(1-u)*3.4);this.n+=dt*210*f;
  P({x:ox,y:oy,s0:15*f,s1:15*f,u0:.15,u1:.15,a:.8,vez:1});P({x:ox+d.dx*46,y:oy+d.dy*46+14,s0:74*f,s1:74*f,u0:.5,u1:.5,a:.24,vez:1,chato:.6,camada:'chao'});
  while(this.n>1){this.n--;const t=R(-1,1),a=ang+t*.5,v=R(300,470)*(1-Math.abs(t)*.2),g=R(.36,.6);
   P({tipo:'fogo',x:ox+R(-2,2),y:oy+R(-2,2),vx:Math.cos(a)*v,vy:Math.sin(a)*v*.92,vz:R(-8,26),arr:1.7,vida:g,s0:R(2.5,4),s1:R(17,25),soma:Math.random()<.4,giro:R(-3,3)});
   if(Math.random()<.22)P({tipo:'fio',x:ox,y:oy,vx:Math.cos(a)*v*1.3,vy:Math.sin(a)*v*1.2,vz:R(-10,60),g:90,arr:1.6,vida:R(.28,.52),s0:R(1,2),s1:.7,estica:8,u0:0,u1:.7})}
 }});
 efeito({espera:espera+.34,dur:.4,n:0,tick(u,dt){this.n+=dt*28;while(this.n>1){this.n--;const a=ang+R(-.45,.45),q=R(50,150);P({tipo:'fumo',pal:'fumaca',x:ox+Math.cos(a)*q,y:oy+Math.sin(a)*q+8,vx:Math.cos(a)*24,vz:R(18,40),vida:R(.5,.9),s0:8,s1:R(15,23),a:.62,giro:R(-.6,.6)});cinzas(ox+Math.cos(a)*q,oy+Math.sin(a)*q+8,1,10)}}})
}
// A fênix vista de cima, como a águia: asa larga de penas em leque, dedos na ponta, pescoço e cauda de três plumas.
function ave(b,l,x,y,ang,k,bate,a=1){
 const co=Math.cos(ang),se=Math.sin(ang),px=(u,v)=>[x+(co*u-se*v)*k,y+(se*u+co*v)*k],abre=.74+.26*bate;
 for(const [c,cor,fl,fc,al] of [[b,'#7d160f',1.22,1.07,.96],[b,'#dd3d18',1,.97,1],[b,'#ff8a22',.74,.84,1],[b,'#ffc548',.46,.66,1],[l,'#fff0a8',.2,.46,.7]]){
  c.globalAlpha=a*al;c.fillStyle=cor;
  for(const s of [-1,1]){
   // Da raiz à ponta: penas curtas junto ao corpo, longas e abertas no fim.
   for(let i=0;i<11;i++){const t=i/10,v=(5+t*37)*abre,u=8+Math.sin(t*2.5)*8-t*5+bate*2*t,[fx,fy]=px(u,s*v),an=ang+s*mix(2.95,1.72+.2*(1-bate),t**1.7);folha(c,fx,fy,an,mix(17,30,Math.sin(t*1.9))*fc*k,mix(4.6,3,t)*fl*k)}
   c.beginPath();const pts=[[14,0],[17,14],[15,28],[6,43],[8,30],[4,14],[0,0]].map(([u,v])=>px(6+(u-6)*fl+bate*v*.05,s*v*abre*Math.min(1.03,fc+.1)));c.moveTo(...pts[0]);c.quadraticCurveTo(...pts[1],...pts[2]);c.lineTo(...pts[3]);c.lineTo(...pts[4]);c.quadraticCurveTo(...pts[5],...pts[6]);c.fill()
  }
  for(const s of [0,-1,1]){const [fx,fy]=px(-6,s*1.5);folha(c,fx,fy,ang+Math.PI+s*(.2+.05*bate),(s?38:56)*fc*k,(s?3.6:4.6)*fl*k)}
  fuso(c,...px(6,0),ang,18*k*fc,24*k*fc,9*fl*k);c.beginPath();c.arc(...px(25,0),4.4*fl*k,0,TAU);c.fill();folha(c,...px(27,0),ang,10*fc*k,1.8*fl*k);
  if(c===b&&fl<1.1)for(const s of [-1,0,1])folha(c,...px(24,0),ang+Math.PI+s*.42,12*fc*k,1.2*fl*k)
 }
 l.globalAlpha=a*.42;l.drawImage(RPLuz.halo('fogo',.5),x-66*k,y-66*k,132*k,132*k);l.globalAlpha=1
}
function fenix(o,d,n,solta,porCasa){
 const ang=Math.atan2(d.dy,d.dx),x=o.x,y=o.y,voo=porCasa*(n+1.2),fx=x+d.dx*32*(n+1.2),fy=y+d.dy*32*(n+1.2)-16;
 // Nasce do mago num rolo de chamas, sobe e mergulha.
 jato(x,y+4,1.25);
 const subida=t=>{const u=lim(t/(solta+.02));return {x:x-d.dx*10*u,y:y-20-46*Math.sin(u*Math.PI*.62),a:-Math.PI/2+u*u*((ang+Math.PI/2+Math.PI*3)%TAU-Math.PI),k:.25+.6*u}};
 const lugar=t=>{if(t<solta)return subida(t);const u=lim((t-solta)/voo),s=subida(solta);return {x:mix(s.x,fx,u),y:mix(s.y,fy,Math.min(1,u*2.2)*.75+u*.25),a:ang,k:mix(.85,1.08,u)}};
 efeito({dur:solta+voo,n:0,pinta(b,l,u,t,marca){const q=lugar(t);marca(q.x,q.y,74*q.k);ave(b,l,q.x,q.y,q.a,q.k,Math.sin(t*25),Math.min(1,t*9))},
  tick(u,dt,t){
   const q=lugar(t),a=Math.cos(q.a),b=Math.sin(q.a);this.n+=dt*150;
   while(this.n>1){this.n--;const s=R(-1,1),w=s*44*q.k,r=-Math.abs(s)*14-R(0,14);
    P({tipo:'fogo',x:q.x-b*w+a*r,y:q.y+a*w+b*r,vx:a*60+R(-12,12),vy:b*60+R(-12,12),vz:R(0,16),vida:R(.22,.46),s0:R(5,9)*q.k,s1:2,soma:Math.random()<.5,giro:R(-3,3),q0:1});
    if(Math.random()<.3)P({tipo:'fio',x:q.x-b*w,y:q.y+a*w,vx:-a*R(10,80)+R(-30,30),vy:-b*R(10,80)+R(-30,30),vz:R(0,50),g:120,arr:1,vida:R(.3,.6),s0:R(1,2),s1:.7,estica:5,u0:.05,u1:.8})}
   if(t>solta)P({x:q.x,y:q.y+18,s0:70,s1:70,u0:.5,u1:.5,a:.3,vez:1,chato:.6,camada:'chao'})
  },fim(){explosao(fx-d.dx*22,fy-d.dy*22,40,{faisca:26,cinza:18,dir:ang})}})
}

// ───────────── arcano ─────────────
const ponto=(x,y,o={})=>P({tipo:'px',pal:'arcano',x,y,s0:R(1,2.3),s1:1,u0:.05,u1:.7,vida:R(.35,.8),pisca:.15,...o});
const brilho=(x,y,s,o={})=>P({tipo:'astro',pal:'arcano',x,y,s0:s,s1:s*.2,u0:0,u1:.45,vida:R(.16,.34),rot:0,...o});
function maoArcano(x,y,forte){
 const n=forte?12:6;
 for(let i=0;i<n;i++){const a=i/n*TAU,r=R(18,30);P({tipo:'fio',pal:i%3?'arcano':'astral',x:x+Math.cos(a)*r,y:y+Math.sin(a)*r*.8,vx:-Math.cos(a)*r*6,vy:-Math.sin(a)*r*4.8,vida:.15,s0:1.2,s1:1,estica:9,u0:.5,u1:0,espera:R(0,.06)})}
 brilho(x,y,forte?17:10,{espera:.1});P({pal:'arcano',x,y,s0:forte?15:9,s1:4,u0:.2,u1:.5,vida:.22,some:1.5,espera:.08})
}
// Dois fios que se trançam em volta de uma ponta fina. `k` maior é a lança.
function setaArcana(x,y,ang,k,dt,fase){
 const a=Math.cos(ang),b=Math.sin(ang),lanca=k>1.2;
 efeito({vez:1,pinta(c,l,u,t,marca){marca(x,y,90);
  if(lanca)for(const [cor,g,la] of [['arcano',.62,5.2],['arcano',.36,3],['arcano',0,1.5]]){l.fillStyle=css(cor,g,g>.5?.75:1);fuso(l,x,y,ang,62-la*2,17,la)}
  else{l.fillStyle=css('arcano',.45,.9);fuso(l,x,y,ang,25,10,3.2);l.fillStyle='#fff';fuso(l,x,y,ang,13,8,1.4)}
 }});
 P({pal:'arcano',x,y,s0:lanca?21:12,s1:lanca?21:12,u0:.4,u1:.4,a:.6,vez:1});
 const n=Math.max(1,Math.ceil(340*dt/2.4));
 for(let i=0;i<n;i++){const q=340*dt*i/n,f=fase-q*.13;
  for(const s of [0,Math.PI]){const w=Math.sin(f+s)*(lanca?8:4.6),cz=Math.cos(f+s);P({tipo:'px',pal:s?'astral':'arcano',x:x-a*(q+9)-b*w,y:y-b*(q+9)+a*w,vx:-b*w*1.2,vy:a*w*1.2,vida:lanca?.3:.2,s0:lanca?2.3+cz*.7:1.6,s1:.8,u0:cz>0?.08:.4,u1:.85})}}
 if(Math.random()<dt*(lanca?60:24))brilho(x-a*R(6,40)+R(-5,5),y-b*R(6,40)+R(-5,5),R(3,6))
}
function impactoArcano(x,y,forte,espera=0,ang=null){
 const r=forte?26:12;
 P({tipo:'astro',pal:'arcano',x,y,s0:r*1.9,s1:r*.3,u0:0,u1:.4,vida:forte?.24:.17,rot:ang??0,fino:.07,espera});P({pal:'arcano',x,y,s0:r*1.5,s1:r*.9,u0:.1,u1:.55,vida:.2,some:1.4,espera});
 const n=forte?16:7;
 for(let i=0;i<n;i++){const a=(ang??0)+(i/n-.5)*(ang===null?TAU:3.4)+R(-.12,.12),v=R(130,330)*(forte?1:.65);P({tipo:'fio',pal:i%3?'arcano':'astral',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,arr:5.5,vida:R(.18,.36),s0:R(1,2),s1:.7,estica:R(8,13),u0:0,u1:.7,espera})}
 for(let i=0;i<(forte?7:3);i++){const a=R(0,TAU);P({tipo:'veu',pal:'arcano',x,y,vx:Math.cos(a)*R(20,70),vy:Math.sin(a)*R(14,50),arr:4,vida:R(.3,.55),s0:r*.35,s1:r*R(.6,.9),cresce:1,soma:1,giro:R(-2,2),espera})}
 for(let i=0;i<(forte?14:5);i++){const a=R(0,TAU),v=R(20,90);ponto(x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7,vz:R(0,26),arr:3,espera})}
}
// Raio fino entre dois pontos, que pisca e se parte em pixels.
function fioArcano(a,b,dur=.2){
 const m=Array.from({length:7},(_,i)=>i&&i<6?R(-5,5):0),dx=b.x-a.x,dy=b.y-a.y,q=Math.hypot(dx,dy)||1;
 efeito({dur,pinta(c,l,u,t,marca){marca((a.x+b.x)/2,(a.y+b.y)/2,q/2+12);
  for(const [la,g,al] of [[4,.6,.5],[2,.3,.9],[1,0,1]]){l.globalAlpha=al*(1-u);l.strokeStyle=css('arcano',g);l.lineWidth=la;l.beginPath();m.forEach((w,i)=>{const s=i/6,k=w*(1-u*.5);l.lineTo(a.x+dx*s-dy/q*k,a.y+dy*s+dx/q*k)});l.stroke()}l.globalAlpha=1}});
 for(let i=0;i<q/9;i++){const s=R(0,1);ponto(a.x+dx*s,a.y+dy*s,{espera:R(.02,.12),vz:R(4,20),vida:R(.2,.45)})}
}
// Passo astral: o corpo vira pixels de luz que correm até o destino.
const molde=document.createElement('canvas');molde.width=128;molde.height=128;const mx=molde.getContext('2d',{willReadFrequently:true});
function silhueta(o){
 mx.clearRect(0,0,128,128);try{sprite(mx,{...o,x:64,y:100,moving:false,ghost:true},worldTime);const d=mx.getImageData(0,0,128,128).data,l=[];for(let y=2;y<128;y+=3)for(let x=2;x<128;x+=3)if(d[(y*128+x)*4+3]>120)l.push([x-64,y-100]);return l}catch(e){return []}
}
function passoAstral(de,o){
 let l=silhueta(o);if(!l.length)l=Array.from({length:90},()=>[R(-9,9),R(-44,0)]);
 const dx=o.x-de.x,dy=o.y-de.y,passo=Math.max(1,Math.ceil(l.length/170));
 for(let i=0;i<l.length;i+=passo){const [a,b]=l[i],e=.004*(b+50)+R(0,.05),v=R(.26,.4);
  P({tipo:'px',pal:i%4?'arcano':'astral',x:de.x+a,y:de.y+b,vx:dx/v*R(.75,1.05)+R(-14,14),vy:dy/v*R(.75,1.05)+R(-14,14),vz:R(-4,26),vida:v,s0:R(1.6,2.8),s1:1,u0:R(0,.25),u1:.7,espera:e})}
 for(let i=0;i<9;i++)P({tipo:'fio',pal:i%2?'arcano':'astral',x:de.x+R(-9,9),y:de.y-R(4,44),vx:dx*R(3,5),vy:dy*R(3,5),vida:R(.14,.26),s0:1.4,s1:.8,estica:R(14,26),u0:0,u1:.6,espera:R(0,.12)});
 brilho(de.x,de.y-24,15);brilho(0,-24,24,{segue:o,espera:.2,vida:.26});
 P({pal:'arcano',x:0,y:-22,segue:o,s0:30,s1:14,u0:.2,u1:.6,vida:.3,some:1.4,espera:.18});
 for(let i=0;i<8;i++)P({tipo:'veu',pal:'arcano',x:R(-8,8),y:R(-34,-4),segue:o,vz:R(8,26),vida:R(.3,.5),s0:6,s1:R(10,15),cresce:1,soma:1,espera:.16+R(0,.08)});
 // Guarda: três luzes correm em volta, com cauda. Passam por trás e pela frente.
 efeito({espera:.24,dur:RPMagos.rules.mage.e.guarda-.15,segue:o,tick(u,dt,t){const f=Math.min(1,(1-u)*5);for(let i=0;i<3;i++)for(let j=0;j<2;j++){const a=(t-j*dt/2)*7.5+i*TAU/3,s=Math.sin(a);P({tipo:'px',pal:i===1?'astral':'arcano',x:Math.cos(a)*19,y:-21+s*7+Math.cos(a+i*2.1)*9,segue:o,camada:s<0?'chao':'ar',vida:.26,s0:2.6*f,s1:.8,u0:0,u1:.85,a:s<0?.55:1});if(!j&&Math.random()<.22)brilho(Math.cos(a)*19,-21+s*7+Math.cos(a+i*2.1)*9,R(4,7)*f,{segue:o,camada:s<0?'chao':'ar'})}}})
}
// Chuva de estrelas: riscos finos que caem inclinados. O primeiro é o do alvo.
function estrelaCai(x,y,espera,k=1){
 const t=.15,vx=170,alto=190;
 efeito({espera,dur:t,tick(u,dt){const n=Math.ceil(dt*260);for(let i=0;i<n;i++){const q=lim(u-i/n*dt/t);ponto(x-vx*t*(1-q)+R(-1.5,1.5),y-alto*(1-q),{vida:R(.16,.4),s0:R(1,2.2)*k,vz:R(-10,8)})}},
  pinta(c,l,u,s,marca){const hx=x-vx*t*(1-u),hy=y-alto*(1-u),an=Math.atan2(alto,vx*t);marca(hx,hy,90*k);for(const [g,la,tr] of [[.62,3.6,74],[.32,2,58],[0,1.1,42]]){l.fillStyle=css('arcano',g,g>.5?.7:1);fuso(l,hx,hy,an,tr*k,7*k,la*k)}},
  fim(){
   P({tipo:'astro',pal:'arcano',x,y,s0:25*k,s1:4,u0:0,u1:.4,vida:.2,rot:0,fino:.07});P({pal:'arcano',x,y,s0:22*k,s1:10,u0:.15,u1:.6,vida:.24,some:1.3});P({pal:'arcano',x,y:y+2,s0:30*k,s1:36*k,u0:.45,u1:.7,vida:.34,some:1,a:.4,chato:.5,camada:'chao'});
   for(let i=0;i<8;i++){const a=-Math.PI/2+R(-1.35,1.35),v=R(90,230)*k;P({tipo:'fio',pal:i%3?'arcano':'astral',x,y,vx:Math.cos(a)*v+30,vy:0,vz:-Math.sin(a)*v*.8,g:420,arr:2.4,vida:R(.2,.42),s0:R(1,1.9),s1:.7,estica:7,u0:0,u1:.7})}
   for(let i=0;i<3;i++)P({tipo:'veu',pal:'arcano',x:x+R(-5,5),y:y-R(0,5),vz:R(10,30),vida:R(.3,.5),s0:5*k,s1:R(10,15)*k,cresce:1,soma:1,giro:R(-2,2)})
  }})
}
function chuvaEstelar(lugares,espera){lugares.forEach((c,i)=>estrelaCai(c.x+(i?R(-8,8):0),c.y+(i?R(-6,6):2),espera-.15+(i?.04+i*.034+R(0,.03):0),i?R(.62,.9):1.2))}
function preso(m,seg,alto){
 efeito({dur:seg,segue:m,n:0,tick(u,dt,t){this.n+=dt*26;while(this.n>1){this.n--;const a=t*5+(this.n>.5?Math.PI:0),s=Math.sin(a);ponto(Math.cos(a)*15,-alto*.38+s*5+Math.sin(t*3)*8,{segue:m,camada:s<0?'chao':'ar',vida:.34,s0:2,vz:0})}if(Math.random()<dt*5)brilho(R(-10,10),-R(6,alto),R(4,6),{segue:m})}})
}
// Rasgo: uma fenda fina no ar, com céu por dentro. Puxa fios de luz até fechar num estalo.
function rasgo(x,y,vida){
 const H=46,dentes=Array.from({length:13},()=>[R(.55,1.25),R(.55,1.25)]),astros=Array.from({length:34},()=>[R(-1,1),R(-1,1),R(.3,1),R(0,9)]),cy=y-30;
 const largura=(t)=>{const u=t/vida,abre=lim(t/.16),fecha=lim((vida-t)/.12);return (1-(1-abre)**3)*fecha*(11+3.5*u+Math.sin(t*21)*1)};
 const contorno=(c,w,h,e)=>{c.beginPath();for(let i=0;i<=12;i++){const s=i/12*2-1;c.lineTo(x+(1-s*s)*(w*dentes[i][0]+e)+s*5,cy+s*(h+e))}for(let i=12;i>=0;i--){const s=i/12*2-1;c.lineTo(x-(1-s*s)*(w*dentes[i][1]+e)+s*5,cy+s*(h+e))}c.closePath()};
 efeito({dur:vida,n:0,pinta(c,l,u,t,marca){
   const w=largura(t),h=H*Math.min(1,t/.1)*(.94+.06*Math.sin(t*13));marca(x,cy,H+30);
   l.globalAlpha=.55;l.drawImage(RPLuz.halo('arcano',.6),x-48,cy-64,96,128);
   l.globalAlpha=.5;l.fillStyle=css('arcano',.62);contorno(l,w,h,4.5);l.fill();
   l.globalAlpha=1;l.fillStyle=css('arcano',.28);contorno(l,w,h,2);l.fill();
   // O miolo apaga o brilho e vira céu.
   l.globalCompositeOperation='destination-out';contorno(l,w,h,0);l.fill();l.globalCompositeOperation='source-over';
   const g=c.createLinearGradient(x-w,0,x+w,0);g.addColorStop(0,'#3a1a86');g.addColorStop(.35,'#120a36');g.addColorStop(.65,'#070418');g.addColorStop(1,'#281464');c.fillStyle=g;contorno(c,w,h,.5);c.fill();
   c.save();contorno(c,w,h,0);c.clip();for(const [a,b,z,f] of astros){const yy=((b+t*z*.9+f)%2+2)%2-1,br=.5+.5*Math.sin(t*9+f*4);c.fillStyle=css(z>.6?'arcano':'astral',.1+.5*(1-br));const q=z>.82?2:1;c.fillRect(Math.round(x+a*13),Math.round(cy+yy*h),q,q)}c.restore();
   l.strokeStyle='#fff';l.lineWidth=1.1;contorno(l,w,h,.6);l.stroke()
  },tick(u,dt,t){
   const w=largura(t);this.n+=dt*(54+60*u);
   while(this.n>1){this.n--;const a=R(0,TAU),r=R(54,112);P({tipo:'fio',pal:Math.random()<.3?'astral':'arcano',x:x+Math.cos(a)*r,y:cy+12+Math.sin(a)*r*.62,vx:-Math.sin(a)*95,vy:Math.cos(a)*60,alvo:{x,y:cy},puxa:R(700,1100),gira:.25,arr:1.4,vida:R(.4,.7),s0:R(1,1.9),s1:1,estica:R(7,12),u0:.62,u1:0});
    if(Math.random()<.45){const s=R(-1,1);ponto(x+s*5+(1-s*s)*w*(Math.random()<.5?-1:1),cy+s*H,{vx:R(-30,30),vz:R(-10,34),vida:R(.25,.6)})}}
   if(Math.random()<dt*9){const s=R(-.8,.8),q={x:x+s*5,y:cy+s*H};fioArcano(q,{x:q.x+R(16,34)*(Math.random()<.5?-1:1),y:q.y+R(-14,14)},.1)}
   if(t>.05&&!this.ini){this.ini=1;P({tipo:'astro',pal:'arcano',x,y:cy,s0:58,s1:10,u0:0,u1:.4,vida:.22,rot:Math.PI/2,fino:.05})}
  },fim(){
   P({tipo:'astro',pal:'arcano',x,y:cy,s0:96,s1:8,u0:0,u1:.4,vida:.3,rot:0,fino:.05});P({pal:'arcano',x,y:cy,s0:62,s1:26,u0:0,u1:.5,vida:.22,some:1.3});P({pal:'arcano',x,y:y+4,s0:60,s1:80,u0:.4,u1:.7,vida:.4,some:1,a:.5,chato:.55,camada:'chao'});
   for(let i=0;i<30;i++){const a=i/30*TAU+R(-.1,.1),v=R(190,440);P({tipo:'fio',pal:i%3?'arcano':'astral',x,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.66,arr:4.6,vida:R(.24,.5),s0:R(1.2,2.3),s1:.7,estica:R(9,16),u0:0,u1:.7})}
   for(let i=0;i<12;i++){const a=R(0,TAU);P({tipo:'veu',pal:'arcano',x,y:cy,vx:Math.cos(a)*R(50,150),vy:Math.sin(a)*R(30,90),arr:4.4,vida:R(.35,.65),s0:9,s1:R(18,27),cresce:1,soma:1,giro:R(-2,2)})}
   for(let i=0;i<26;i++){const a=R(0,TAU),v=R(30,150);ponto(x,cy,{vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7,arr:2.4,vz:R(0,30),vida:R(.5,1.1)})}
  }})
}
return {maoFogo,bolaFogo,impactoFogo,fogueira,jato,arde,sopro,fenix,maoArcano,setaArcana,impactoArcano,fioArcano,passoAstral,chuvaEstelar,preso,rasgo,ave}
})();
