// Cavaleiro, Anão, Viking e Centurião · golpes e impactos em partículas (luz-fx.js). Dano e alcance seguem em arts.js e viking-fx.js.
// Cada um tem a sua matéria: aço e vento, pedra e brasa, trovão e fúria, escudo. O Samurai mantém os efeitos próprios.
window.RPGuerreirosLuz=(()=>{
'use strict';
const L=RPLuz,{P,R,lim,efeito,corte,impacto,faiscas,poeira,pedras,raio,rachadura,clarao,cinzas}=L,TAU=Math.PI*2;
const TOM={glad:'aco',cent:'escudo',dwarf:'bronze',viking:'aco'};
const lado=o=>o.flip?-1:1,rumo=d=>Math.atan2(d.dy,d.dx);
const depois=(t,fn)=>efeito({espera:t,dur:.2,tick(){if(!this.foi){this.foi=1;fn()}},fim(){if(!this.foi)fn()}});
// Onde o golpe pega no corpo do monstro.
const peito=m=>[m.x,m.y-Math.min(30,(m.cfg?.bar||44)*.42)];

// O baque em quem apanhou, com a matéria de cada classe.
function bate(id,m,k=1,de=null){
 const [x,y]=peito(m),ang=de?Math.atan2(m.y-de.y,m.x-de.x):0,o={pal:TOM[id]||'aco',k,ang};
 if(id==='viking'&&de?.trovao){impacto(x,y,{...o,pal:'raio',k:k*1.15});raio({x:x+R(-14,14),y:y-58},{x,y:y+8},{dur:.17,k:.8,galhos:2});faiscas(x,y,5,{pal:'raio',g:200});return}
 if(id==='viking'&&de?.furia)o.pal='raiva';
 impacto(x,y,o);
 if(id==='dwarf'){pedras(x,y+14,Math.round(3*k),{dir:ang,abre:1.2,v:[30,110],sobe:[60,160],s:[1.5,3]});cinzas(x,y,Math.round(3*k),8)}
 if(k>=1)poeira(x,m.y+2,Math.round(3*k),4,{dir:ang,abre:.8,forca:.8,a:.6})
}

// ───────────── Cavaleiro ─────────────
const glad={
 q(o,d){// meia-lua larga de aço, com um segundo fio atrás e o vento que ela empurra
  const a=rumo(d),s=lado(o),x=o.x+d.dx*9,y=o.y-17+d.dy*7;
  corte({x,y,ang:a,raio:43,abre:1.5,dentro:.4,sentido:s,dur:.27,espera:.09,pontos:1.3});
  corte({x,y,ang:a,raio:33,abre:1.2,dentro:.22,sentido:s,dur:.22,espera:.14,pal:'ouro',fio:'ouro',pontos:.4});
  for(let i=0;i<9;i++){const q=a+(i/8-.5)*2.2;P({tipo:'fio',pal:'aco',x:x+Math.cos(q)*34,y:y+Math.sin(q)*26,vx:Math.cos(q)*R(90,190),vy:Math.sin(q)*R(70,150),arr:5,vida:R(.14,.26),s0:1.2,s1:.7,estica:R(8,16),u0:.1,u1:.7,espera:.15+i*.008})}
  depois(.16,()=>poeira(o.x+d.dx*22,o.y+d.dy*18+4,6,6,{dir:a,abre:1,forca:1}))
 },
 e(o){// brado: rajada que sai do elmo, sem anel
  depois(.34,()=>{const x=o.x+lado(o)*4,y=o.y-34;
   clarao(x,y,17,'ouro',.17);
   for(let i=0;i<30;i++){const a=i/30*TAU+R(-.08,.08),q=R(14,22),v=R(230,430);P({tipo:'fio',pal:i%4?'ouro':'aco',x:x+Math.cos(a)*q,y:y+12+Math.sin(a)*q*.7,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.66,arr:5,vida:R(.2,.42),s0:R(1,2),s1:.8,estica:R(11,20),u0:0,u1:.7,espera:(i%3)*.045})}
   poeira(o.x,o.y+3,14,12,{forca:1.5,a:.65});cinzas(o.x,o.y-20,8,16,{pal:'ouro'})})
 },
 alvo(m){// quem foi provocado
  const y=m.y-(m.cfg?.bar||44)-13;P({tipo:'astro',pal:'raiva',x:m.x,y,s0:17,s1:3,u0:0,u1:.5,vida:.24,rot:0});
  for(let i=0;i<6;i++){const a=-Math.PI/2+R(-1.2,1.2);P({tipo:'fio',pal:'raiva',x:m.x,y,vx:Math.cos(a)*R(50,130),vy:Math.sin(a)*R(50,130),arr:4,vida:R(.2,.36),s0:1.5,s1:.8,estica:6,u0:.1,u1:.7})}
 },
 r(de,o,d){// carga: rastro de vento e poeira, e o choque do escudo na frente
  const a=rumo(d),n=Math.max(1,Math.round(Math.hypot(o.x-de.x,o.y-de.y)/13));
  for(let i=0;i<=n;i++){const t=i/n,x=de.x+(o.x-de.x)*t,y=de.y+(o.y-de.y)*t;P({tipo:'fumo',pal:'poeira',x:x+R(-4,4),y:y+3+R(-2,2),vx:-d.dx*R(10,50),vz:R(4,22),arr:3,vida:R(.35,.7),s0:4,s1:R(9,15),cresce:1,a:.7,espera:t*.12})}
  for(let i=0;i<14;i++){const t=R(0,1),w=R(-15,15);P({tipo:'fio',pal:i%3?'aco':'escudo',x:de.x+(o.x-de.x)*t-d.dy*w*.6,y:de.y+(o.y-de.y)*t-20+(d.dx?w:0),vx:d.dx*R(180,360)+.1,vy:d.dy*R(180,360),arr:5,vida:R(.16,.3),s0:R(1,2),s1:.8,estica:R(16,30),u0:.05,u1:.75,espera:t*.13})}
  depois(.18,()=>{const x=o.x+d.dx*24,y=o.y-18+d.dy*18;
   corte({x:x-d.dx*14,y:y-d.dy*10,ang:a,raio:25,abre:1.35,dentro:.5,dur:.2,pal:'escudo',pontos:.6});
   impacto(x,y,{pal:'escudo',k:1.7,ang:a,faisca:13});poeira(x,o.y+d.dy*18+5,12,7,{dir:a,abre:1.3,forca:1.6});pedras(x,o.y+d.dy*18+4,6,{dir:a,abre:1.1,s:[1.5,3]})})
 },
 f(o,j){// um giro: duas lâminas opostas, cada volta em outro plano
  const s=j%2?-1:1,plano=[-.16,.2,-.05][j],ch=[.56,.64,.5][j],base=[.4,2.2,4][j];
  for(const k of [0,1])corte({x:0,y:-15,segue:o,ang:plano,raio:60-k*6,abre:.95,dentro:.4-k*.08,sentido:s,gira:base+k*Math.PI,rola:s*4.3,dur:.34,chato:ch,pal:k?'ouro':'aco',fio:'aco',pontos:1});
  efeito({dur:.27,segue:o,n:0,tick(u,dt){this.n+=dt*60;while(this.n>1){this.n--;const a=s*u*6+base+R(-.5,.5),q=R(34,64);P({tipo:'fio',pal:'aco',segue:o,x:Math.cos(a)*q,y:-12+Math.sin(a)*q*ch,vx:-Math.sin(a)*s*R(190,330),vy:Math.cos(a)*s*R(120,200),arr:3,vida:R(.12,.24),s0:1.2,s1:.8,estica:R(10,18),u0:.15,u1:.75});
   if(Math.random()<.5)P({tipo:'fumo',pal:'poeira',x:o.x+Math.cos(a)*q*.8,y:o.y+4+Math.sin(a)*q*.4,vx:-Math.sin(a)*s*60+Math.cos(a)*30,vy:Math.cos(a)*s*30,vz:R(4,20),arr:2.6,vida:R(.35,.65),s0:4,s1:R(8,13),cresce:1,a:.55,camada:Math.sin(a)<0?'chao':'ar'})}}})
  if(j===2)depois(.3,()=>{clarao(o.x,o.y-20,20,'aco',.16);poeira(o.x,o.y+3,14,18,{forca:1.6})})
 }
};

// ───────────── Anão ─────────────
const dwarf={
 golpe(o,d,grande,contato){// machado que desce: lua de bronze e brasa que cai do gume
  const s=d.dx||lado(o),a=s<0?Math.PI:0,x=o.x+s*4,y=o.y-20;
  if(grande){// a forja puxa a brasa para o machado antes do salto cair
   for(let i=0;i<22;i++){const q=R(0,TAU),r=R(24,46);P({tipo:'px',pal:'brasa',segue:o,x:-6*s+Math.cos(q)*r,y:-52+Math.sin(q)*r*.8,vx:-Math.cos(q)*r*4.4,vy:-Math.sin(q)*r*3.5,vida:.21,s0:R(1.4,2.6),s1:1,u0:.5,u1:0,espera:R(0,.1)})}
   P({tipo:'astro',pal:'ouro',segue:o,x:-6*s,y:-52,s0:4,s1:22,u0:.2,u1:0,vida:.13,rot:.4,espera:.19})}
  corte({x,y:y-(grande?8:0),ang:a,gira:-.25*s*(s<0?-1:1),raio:grande?52:42,abre:1.45,dentro:.46,sentido:s,dur:.24,espera:contato-.1,pal:'bronze',fio:'ouro',chato:.95,pontos:1.2});
 },
 chao(x,y,d,grande){// o chão estoura para a frente
  const a=rumo(d),k=grande?1.5:1;
  clarao(x,y-6,17*k,'ouro',.14);P({pal:'brasa',x,y,s0:42*k,s1:56*k,u0:.2,u1:.7,vida:.38,some:1,a:.6,chato:.55,camada:'chao'});
  for(let i=0;i<6*k;i++)P({tipo:'fogo',x:x+R(-6,6),y:y+R(-3,3),vx:d.dx*R(10,60)+R(-30,30),vy:d.dy*R(10,40),vz:R(30,90),arr:3,vida:R(.22,.42),s0:5*k,s1:R(8,12)*k,cresce:1,giro:R(-2,2)});
  pedras(x,y,Math.round(11*k),{dir:a,abre:1.25,v:[40,170*k],sobe:[90,230*k],s:[3,6*k],pal:'pedra'});pedras(x,y,Math.round(5*k),{pal:'terra',sobe:[80,180],s:[2.4,4.6]});
  poeira(x,y+2,Math.round(11*k),8,{dir:a,abre:1.5,forca:1.5*k,s:[6,14*k]});faiscas(x,y-4,Math.round(10*k),{pal:'brasa',sobe:[80,220],g:420,v:[60,190]})
 },
 racha(x,y,x1,y1,grande){const q=Math.hypot(x1-x,y1-y);if(q<8)return;rachadura(x,y,Math.atan2(y1-y,x1-x),q,{dur:grande?2.6:1.5,k:grande?1.25:.95})},
 onda(x,y,d,grande){// cada casa que levanta
  pedras(x,y,grande?6:3,{dir:rumo(d),abre:1.3,v:[15,70],sobe:[90,grande?240:170],s:[2.4,grande?6.4:4.6]});poeira(x,y+3,grande?5:3,5,{forca:.7,s:[4,grande?14:10]});cinzas(x,y-4,grande?4:2,9);
  P({pal:'brasa',x,y,s0:20,s1:26,u0:.35,u1:.8,vida:.4,some:1,a:.5,chato:.55,camada:'chao'})
 },
 e(de,o,d){// avanço: brasa e poeira no caminho, baque ao chegar
  const n=Math.max(2,Math.round(Math.hypot(o.x-de.x,o.y-de.y)/9));
  for(let i=0;i<=n;i++){const t=i/n,x=de.x+(o.x-de.x)*t,y=de.y+(o.y-de.y)*t;P({tipo:'fumo',pal:'poeira',x,y:y+3,vx:R(-12,12),vz:R(6,24),vida:R(.4,.75),s0:4,s1:R(10,15),cresce:1,a:.72,espera:t*.14});cinzas(x,y-6,2,6,{espera:t*.14});P({tipo:'chama',x:x+R(-4,4),y:y-4,vz:12,vida:R(.2,.36),s0:R(6,9),s1:3,rot:R(-.2,.2),espera:t*.14})}
  depois(.19,()=>{dwarf.chao(o.x,o.y+4,{dx:0,dy:0},false);impacto(o.x+d.dx*18,o.y-16+d.dy*14,{pal:'bronze',k:1.3,ang:rumo(d)});pedras(o.x,o.y+4,8,{v:[60,150]})})
 },
 r(o,seg=4){// a pedra sobe do chão e fecha no corpo; depois vai soltando lasca
  for(let i=0;i<26;i++){const a=i/26*TAU+R(-.1,.1),q=R(26,44),h=R(6,40);P({tipo:'pedra',pal:'pedra',segue:o,x:Math.cos(a)*q,y:Math.sin(a)*q*.5,z:0,vx:-Math.cos(a)*q*2.3,vy:-Math.sin(a)*q*1.15,vz:h*2.9,vida:.38,s0:R(3.6,6.4),s1:3.4,giro:R(-9,9),espera:R(0,.12),camada:Math.sin(a)<0?'chao':'ar'})}
  poeira(o.x,o.y+3,9,20,{forca:-.9,a:.6});
  depois(.42,()=>{clarao(o.x,o.y-20,18,'ouro',.15);impacto(o.x,o.y-20,{pal:'bronze',k:1.1,faisca:14,ang:-Math.PI/2});poeira(o.x,o.y+3,10,9,{forca:1.2})});
  efeito({espera:.55,dur:seg-.6,segue:o,n:0,tick(u,dt){this.n+=dt*9;while(this.n>1){this.n--;P({tipo:'pedra',pal:'pedra',segue:o,x:R(-11,11),y:R(-1,4),z:R(8,34),vx:R(-16,16),vz:R(-5,26),g:320,chao:1,vida:R(.4,.7),s0:R(1.6,3),s1:1.2,giro:R(-9,9),some:4});if(Math.random()<.5)cinzas(0,-18,1,10,{segue:o});if(Math.random()<.3)P({tipo:'fumo',pal:'poeira',segue:o,x:R(-9,9),y:2,vz:R(4,14),vida:.5,s0:3,s1:8,a:.4})}}})
 }
};

// ───────────── Viking ─────────────
const viking={
 q(o){// o trovão desce três vezes no machado e corre pelo chão
  const s=lado(o),x=o.x+s*5,y=o.y-40;
  for(const [t,k] of [[.02,.8],[.12,1.7],[.24,1]]){raio({x:x+R(-46,46),y:y-150},{x,y},{espera:t,dur:.15,k,galhos:5,solto:.2});
   depois(t,()=>{clarao(x,y,k*13,'raio',.12);P({pal:'raio',x:o.x,y:o.y+2,s0:56*k,s1:40*k,u0:.25,u1:.6,vida:.2,some:1.2,a:.5,chato:.5,camada:'chao'});faiscas(x,y,Math.round(8*k),{pal:'raio',v:[90,260],g:380})})}
  depois(.14,()=>{for(let i=0;i<7;i++){const a=i/7*TAU+R(-.3,.3),q=R(26,52);raio({x:o.x,y:o.y},{x:o.x+Math.cos(a)*q,y:o.y+Math.sin(a)*q*.5},{dur:R(.16,.34),k:.62,galhos:1,solto:.4,camada:'chao',espera:i*.02})}poeira(o.x,o.y+3,8,10,{forca:1.2,a:.5});pedras(o.x,o.y,5,{s:[1.3,2.6]})});
  efeito({espera:.3,dur:.9,segue:o,tick(u,dt){if(Math.random()<dt*16*(1-u)){const ox=o.x+s*R(4,16),oy=o.y-R(14,44);raio({x:ox,y:oy},{x:ox+R(-13,13),y:oy+R(-11,11)},{dur:.08,k:.5,galhos:0,solto:.5})}}})
 },
 e(o,seg=6){// frenesi: labareda curta que sobe pelo corpo e riscos que ficam para trás
  clarao(o.x,o.y-22,20,'raiva',.17);
  for(let i=0;i<24;i++){const a=i/24*TAU;P({tipo:'fio',pal:'raiva',segue:o,x:Math.cos(a)*R(8,20),y:2+Math.sin(a)*7,vx:Math.cos(a)*R(4,26),vz:R(120,300),arr:2.4,vida:R(.22,.46),s0:R(1.2,2.4),s1:.8,estica:R(9,17),u0:0,u1:.75,espera:R(0,.12),camada:Math.sin(a)<0?'chao':'ar'})}
  for(let i=0;i<12;i++)P({tipo:'chama',pal:'raiva',segue:o,x:R(-14,14),y:R(-8,2),vz:R(30,80),vida:R(.28,.5),s0:R(8,13),s1:5,rot:R(-.2,.2),espera:R(0,.16),soma:i%2});
  efeito({espera:.2,dur:seg-.2,segue:o,n:0,tick(u,dt){const f=Math.min(1,(1-u)*6);this.n+=dt*16*f;while(this.n>1){this.n--;const a=R(0,TAU);P({tipo:'fio',pal:'raiva',segue:o,x:Math.cos(a)*R(9,16),y:3+Math.sin(a)*5,vz:R(50,120),arr:.8,vida:R(.24,.44),s0:R(1,1.8),s1:.8,estica:R(5,9),u0:.1,u1:.8,camada:Math.sin(a)<0?'chao':'ar'});if(o.moving||o.step)P({tipo:'fio',pal:'raiva',x:o.x+R(-5,5),y:o.y-R(6,40),vx:(o.flip?1:-1)*R(30,80),arr:3,vida:R(.16,.3),s0:1.3,s1:.8,estica:R(8,15),u0:.1,u1:.8})}}})
 },
 giro(o,d,furia){corte({x:o.x+d.dx*8,y:o.y-18+d.dy*6,ang:rumo(d),raio:38,abre:1.35,dentro:.34,sentido:lado(o),dur:.2,pal:'raiva',fio:'ouro',pontos:furia?1.2:.7})},
 machado(x,y,dx,dy,dt,eletrico){// rastro do arremesso, um passo por quadro
  const pal=eletrico?'raio':'aco';
  P({pal,x,y,s0:24,s1:24,u0:.45,u1:.45,a:.45,vez:1});
  for(let i=0;i<Math.max(1,Math.round(dt*130));i++){const a=R(0,TAU),q=R(13,19);P({tipo:'fio',pal:i%3?pal:'aco',x:x+Math.cos(a)*q,y:y+Math.sin(a)*q,vx:-Math.sin(a)*R(90,170)-dx*70,vy:Math.cos(a)*R(90,170)-dy*70,arr:4,vida:R(.1,.24),s0:R(1,2),s1:.8,estica:R(7,12),u0:.05,u1:.75})}
  if(eletrico&&Math.random()<dt*22)raio({x,y},{x:x+R(-30,30),y:y+R(-24,30)},{dur:.08,k:.55,galhos:1,solto:.4});
  if(Math.random()<dt*26)P({tipo:'fumo',pal:'poeira',x:x-dx*10,y:y+20,vz:R(4,16),vida:R(.3,.5),s0:3,s1:R(7,11),a:.45})
 },
 pega(o){impacto(o.x+lado(o)*8,o.y-20,{pal:'aco',k:.8,faisca:7})},
 f(o){// a fúria estoura de dentro para fora
  clarao(o.x,o.y-24,30,'raiva',.22);
  for(let i=0;i<34;i++){const a=i/34*TAU+R(-.08,.08),v=R(170,380);P({tipo:'fio',pal:'raiva',x:o.x+Math.cos(a)*9,y:o.y-20+Math.sin(a)*7,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.66,arr:4.4,vida:R(.24,.5),s0:R(1.3,2.6),s1:.8,estica:R(9,17),u0:0,u1:.75})}
  for(let i=0;i<16;i++)P({tipo:'chama',pal:'raiva',segue:o,x:R(-17,17),y:R(-8,4),vz:R(40,120),vida:R(.4,.75),s0:R(10,17),s1:6,rot:R(-.25,.25),espera:R(0,.25),soma:i%2});
  poeira(o.x,o.y+3,14,12,{forca:1.8});pedras(o.x,o.y,8);for(let i=0;i<5;i++){const a=i/5*TAU+R(-.3,.3);rachadura(o.x,o.y+2,a,R(24,40),{pal:'raiva',dur:1.6,k:.9})}
 },
 furia(o,dt){// enquanto dura
  if(Math.random()<dt*14)P({tipo:'chama',pal:'raiva',segue:o,x:R(-12,12),y:R(-34,-2),vz:R(16,44),vida:R(.28,.5),s0:R(4,8),s1:3,rot:R(-.2,.2),soma:Math.random()<.5});
  if(Math.random()<dt*9)cinzas(0,-20,1,13,{segue:o,pal:'raiva'})
 }
};

// ───────────── Centurião ─────────────
const cent={
 q(o,d){const a=rumo(d);depois(.12,()=>{corte({x:o.x+d.dx*8,y:o.y-18+d.dy*6,ang:a,raio:30,abre:1.2,dentro:.5,dur:.2,pal:'escudo'});impacto(o.x+d.dx*27,o.y-18+d.dy*22,{pal:'escudo',k:1.4,ang:a});poeira(o.x+d.dx*24,o.y+d.dy*20+4,8,6,{dir:a,abre:1.2,forca:1.3})})},
 e:glad.e,
 r(o){clarao(o.x,o.y-20,20,'escudo',.2);poeira(o.x,o.y+3,10,14,{forca:1.1});faiscas(o.x,o.y-20,14,{pal:'escudo'})},
 f(casas,d){casas.forEach((c,i)=>depois(.05+.07*i,()=>{const a=rumo(d);for(const w of [-12,0,12])P({tipo:'fio',pal:'escudo',x:c.x-d.dy*w,y:c.y-16+d.dx*w,vx:d.dx*320+.1,vy:d.dy*320,arr:6,vida:.24,s0:2.6,s1:1,estica:16,u0:0,u1:.7});impacto(c.x,c.y-14,{pal:'escudo',k:1,ang:a});poeira(c.x,c.y+4,4,5,{dir:a,forca:1})}))}
};
return {bate,glad,dwarf,viking,cent}
})();
