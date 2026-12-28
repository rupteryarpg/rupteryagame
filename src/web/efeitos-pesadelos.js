// ───────────── As cenas dos três assassinos ─────────────
// Folhas da pixelfx e do pacote de efeitos dos outros chefes do dono, nas cores de cada um; o que é só deles (rasgos, fios, névoa, risco da serra, cópias)
// é desenhado aqui em pontos de 2 px, como a onda de som do Sineiro. Este trecho entra em efeitos-chefes.js.
const SANGUE=['#ffd9cf','#e8443c','#9c1622','#4a0812'],SONHO=['#fff2ff','#f08ae0','#9d5cec','#3a1470'],FAISCA=['#fffbe0','#ffd046','#ff7a1e','#7a2408'],NEVOA=['#c9dcd9','#87a5a6','#4c696f','#26393f'],FUMACA=['#d6cdc4','#a0968f','#6b6360','#3a3437'];
Object.assign(TOM_CHEFE,{q_carrasco:'slash',q_tecelao:'dark',q_acougueiro:'slash'});
const pt=(c,x,y,t=2)=>c.fillRect(Math.round(x/2)*2,Math.round(y/2)*2,t,t);
// Rasgos lado a lado de a até b: a ponta corre, o meio engrossa e o risco apaga de trás para a frente. curva: quanto o corte arqueia.
function rasgos(a,b,cores,{n=3,vao=9,curva=16,t=.42,grosso=3,...o}={}){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d,L=Math.ceil(d/1.3);
 emit('rasgo',b.x,b.y,{life:t,...o,desenha(c,ev,now){const u=(now-ev.start)/t,ate=Math.min(1,u*3.2),de=Math.max(0,(u-.34)/.66);
  for(let k=0;k<n;k++){const f=(k-(n-1)/2)*vao;for(let i=0;i<=L;i++){const q=i/L;if(q<de||q>ate)continue;const m=Math.sin(Math.PI*q),x=a.x+dx*q+nx*(f+curva*m),y=a.y+dy*q+ny*(f+curva*m),g=Math.max(1,Math.round(grosso*m*(1-u*.6)));
   for(let j=-g;j<=g;j++){c.fillStyle=cores[Math.min(cores.length-1,Math.abs(j)+(u>.5?1:0))];pt(c,x+nx*j*2,y+ny*j*2)}}}}})}
// Bolas de névoa em pontilhado, que crescem, sobem e somem.
function nevoa(x,y,cores,{n=7,raio=15,t=1,alto=46,largo=26,sobe=14,...o}={}){const B=Array.from({length:n},(_,i)=>[Math.cos(i*2.4)*largo*((i*37%10)/10+.2),-((i*53%100)/100)*alto,raio*(.6+(i*29%10)/18),(i*17%10)/10*.25]);
 emit('nevoa',x,y,{life:t,...o,desenha(c,ev,now){const u=(now-ev.start)/t;for(const [bx,by,r0,at] of B){const v=(u-at)/(1-at);if(v<=0||v>=1)continue;const r=r0*(.55+.75*v),X=x+bx*(1+.35*v),Y=y+by-sobe*v,cheio=v<.25?v*4:1-(v-.25)/.75;
  for(let j=-r;j<=r;j+=2)for(let i=-r;i<=r;i+=2){const e=Math.hypot(i,j*1.25)/r;if(e>1)continue;const px=Math.round((X+i)/2),py=Math.round((Y+j)/2),b=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5][(py&3)*4+(px&3)]/16;if(b>cheio*(1.25-e))continue;c.fillStyle=cores[Math.min(cores.length-1,Math.floor((e*.8+(j+r)/(2*r)*.5)*cores.length*.8))];c.fillRect(px*2,py*2,2,2)}}}})}
// Fio do Tecelão: da garra até a marca, treme e estica; `t` até arrebentar.
function fio(m,ponto,q,t,o){emit('fio',q.x,q.y,{life:t,...o,desenha(c,ev,now){const u=(now-ev.start)/t,a=naMao(m,ponto),n=Math.ceil(Math.hypot(q.x-a.x,q.y-a.y)/2.4),ate=Math.min(1,u*3);c.globalAlpha=Math.min(1,(1-u)*8);for(let i=0;i<n*ate;i++){const k=i/n,x=a.x+(q.x-a.x)*k,y=a.y+(q.y-a.y)*k+Math.sin(k*Math.PI)*(18*(1-u))+Math.sin(now*24+i*.5)*2*(1-Math.abs(2*k-1));c.fillStyle=SONHO[(i+Math.floor(now*30))%19<3?0:i%5?1:2];pt(c,x,y)}c.globalAlpha=1}})}
// A marca do sono: um olho que vai fechando enquanto o tempo corre; quando fecha, quem está nele dorme.
function olhoQueFecha(q,t,o){emit('olho-sono',q.x,q.y,{life:t+.35,piso:true,...o,desenha(c,ev,now){const u=(now-ev.start)/t,abre=Math.max(0,1-Math.max(0,u-.15)/.85),R=34;c.globalAlpha=Math.min(1,u*6,(1.35*t-(now-ev.start))*6);
 for(let x=-R;x<=R;x+=2){const h=Math.sqrt(Math.max(0,1-(x/R)**2))*15,cima=-h*abre,X=q.x+x;c.fillStyle=SONHO[1];pt(c,X,q.y+4+cima);pt(c,X,q.y+4+h);c.fillStyle=SONHO[2];pt(c,X,q.y+2+cima);if(x%8===0){c.fillStyle=SONHO[1];for(let k=1;k<4;k++)pt(c,X+Math.sign(x)*k*.6,q.y+4+(abre>.3?-h*abre-k*2:h+k*2))}
  for(let y=cima+2;y<h;y+=2){const e=Math.hypot(x/9,(y)/9);if(e<1.15&&y>cima){c.fillStyle=e<.42?'#150822':e<.8?SONHO[1]:SONHO[0];pt(c,X,q.y+4+y)}}}c.globalAlpha=1}})}
// Letras do sono em cima de quem dormiu, até acordar.
function dormindo(o){const ate=()=>o.dormeAte>worldTime&&!o.dead,Z=[[0,0],[1,0],[2,0],[3,0],[2,1],[1,2],[0,3],[1,3],[2,3],[3,3]],fim=o.dormeAte-worldTime;emit('sono',o.x,o.y,{life:fim,se:ate,desenha(c,ev,now){const t=now-ev.start;for(let k=0;k<3;k++){const u=((t*.75+k/3)%1),g=u<.4?1:2,X=o.x+6+u*16+Math.sin(u*7)*3,Y=o.y-46-u*26;c.globalAlpha=Math.min(1,u*6,(1-u)*4);for(const p of [1,0])for(const [x,y] of Z){c.fillStyle=p?'#1c0a40':SONHO[k%2];const e=g*2;c.fillRect(Math.round(X)+x*e+p*2,Math.round(Y)+y*e+p*2,e,e)}}c.globalAlpha=1}})}
// O risco que a corrente deixa no chão: brasa que esfria.
function risco(a,b,t,o){const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4);emit('risco',b.x,b.y,{life:t+2,piso:true,...o,desenha(c,ev,now){const s=now-ev.start;for(let i=0;i<=n;i++){const k=i/n,idade=s-k*t;if(idade<0)continue;const v=Math.min(1,idade/2),j=(i*7%5)-2;c.globalAlpha=1-v*v;c.fillStyle=v<.12?FAISCA[0]:v<.3?FAISCA[1]:v<.55?FAISCA[2]:'#2a1512';const x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k+6;pt(c,x,y+j,i%3?2:4);if(i%4===0)pt(c,x+3,y+j+6)}c.globalAlpha=1}})}
// Faíscas presas na serra. Cada chamada é um jato curto.
const chispa=(m,o)=>{tocaEm('qx-forge-sparks',m,'lamina',{...o})};
// A mesma folha do Tecelão, toda em tom de sonho: a cópia não se confunde com ele.
const veu={};function vulto(anim){if(veu[anim])return veu[anim];const im=imgs.q_tecelao?.[anim];if(!(im?.naturalWidth||im?.width))return null;const c=document.createElement('canvas');c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=.46;g.fillStyle='#c79bff';g.fillRect(0,0,c.width,c.height);c.naturalWidth=c.width;return veu[anim]=c}
function copia({q,s},surge,bate,se,j){const A=RAW.q_tecelao.anims.attack3,qd=n=>A.q.reduce((k,v,i)=>Math.abs(v-n)<Math.abs(A.q[k]-n)?i:k,0),fim=bate+.5;
 emit('copia',q.x,q.y,{delay:surge,life:fim-surge,se,desenha(c,ev,now){const t=now-ev.start+surge,im=vulto('attack3');if(!im)return;const n=t<bate-.42?6*Math.min(1,(t-surge)/.4):t<bate?6+13*(1-(bate-t)/.42):19+9*Math.min(1,(t-bate)/.4),a=Math.min(1,(t-surge)*4,(fim-t)*3.4),x=q.x+Math.round(Math.sin(now*17+j)*1.4);
  c.globalAlpha=.3*a;c.fillStyle='#12041f';c.beginPath();c.ellipse(q.x,q.y+4,26,7,0,0,7);c.fill();c.globalAlpha=.25*a;RPFull.draw(c,'q_tecelao','attack3',qd(n),x-s*7,q.y+4,1,s<0,im);c.globalAlpha=.86*a;RPFull.draw(c,'q_tecelao','attack3',qd(n),x,q.y+4,1,s<0,im);c.globalAlpha=1}});
 nevoa(q.x,q.y+4,['#c9a4f4','#8a4cd8','#4c2090','#241046'],{delay:surge,t:.7,n:6,se});nevoa(q.x,q.y+4,['#c9a4f4','#8a4cd8','#4c2090','#241046'],{delay:bate+.12,t:.6,n:6,se})}
// A serra ligada solta fumaça e faísca enquanto ele anda (mob.vigia).
function serraLigada(m){if(m.fumacaEm>worldTime)return;m.fumacaEm=worldTime+.22;const q=naMao(m,'escape'),k=(m.fumaca=(m.fumaca||0)+1);nevoa(q.x-(m.flip?-1:1)*4,q.y-2,FUMACA,{n:3,raio:6,t:.7,alto:8,largo:6,sobe:26});if(k%2===0)respingo({x:naMao(m,'lamina').x,y:naMao(m,'lamina').y+12},FAISCA,4)}
Object.assign(CHEFES,{
 q_carrasco:{usa:['qx-ripple','qx-water-splash','qx-water-dive-splash','qx-shine','mi-racha','po','mb-talho','bt-sangue','qx-metal-clang','qx-landing-dust','ch-onda'],
  // Cada pisada racha o chão e espirra a água do lago que ele traz nas botas.
  marcha:{golpe({f,m,e}){pisada(f,m,e)}},marchaferida:{golpe({f,m,e}){pisada(f,m,e)}},
  execucao:{aviso({m,h,se}){const t=h.fases[0].t;tocaEm('qx-shine',m,'ponta',{delay:t-.55,se});tocaEm('qx-shine',m,'ponta',{delay:t-.3,se})},
   golpe({m,o,s,casas,e}){rasgos({x:o.x+s*4,y:o.y-104},{x:o.x+s*118,y:o.y+14},SANGUE,{n:1,curva:-s*34,grosso:7,t:.46});rasgos({x:o.x+s*30,y:o.y-88},{x:o.x+s*158,y:o.y+18},SANGUE,{n:2,vao:16,curva:-s*28,grosso:3,t:.5,delay:.03});
    const q=naMao(m,'ponta');e('mi-racha',o.x+s*96,o.y+6,{flip:s<0,piso:true});e('qx-metal-clang',o.x+s*92,o.y-2,{flip:s<0});for(const [x,y] of [[60,-26],[120,24],[150,-8]])e('po',o.x+s*x,o.y+y,{flip:s<0,delay:.04,piso:y<0});for(const a of heroisEm(casas)){e('bt-sangue',a.rx??a.x,(a.ry??a.y)-18);respingo({x:a.rx??a.x,y:a.ry??a.y},SANGUE,20)}}},
  // Some em névoa de um lado e sai da névoa do outro.
  presenca:{aviso({m,h,se}){h.fases.forEach((f,i)=>{const [de,ate]=h.some[i],q=f.centro;let x=null;nevoa(i?h.fases[i-1].centro.x:h.o.x,(i?h.fases[i-1].centro.y:h.o.y)+4,NEVOA,{delay:Math.max(0,de-.12),n:12,raio:18,t:1,alto:84,largo:24,se});nevoa(q.x,q.y+4,NEVOA,{delay:ate-.34,n:12,raio:18,t:1,alto:84,largo:24,se});tocaEm('qx-shine',m,'ponta',{delay:f.t-.26,se})})},
   golpe({f,m,casas,e}){const q=f.centro,s=f.rumo;rasgos({x:q.x+s*2,y:q.y-86},{x:q.x+s*104,y:q.y+2},SANGUE,{n:1,curva:-s*30,grosso:6});rasgos({x:q.x-s*6,y:q.y-30},{x:q.x+s*112,y:q.y-14},SANGUE,{n:1,curva:s*20,grosso:3,delay:.04});e('mi-racha',q.x+s*70,q.y+6,{flip:s<0,piso:true});nevoa(q.x+s*50,q.y+6,NEVOA,{n:5,raio:12,t:.8,alto:20,largo:50});for(const a of heroisEm(casas))respingo({x:a.rx??a.x,y:a.ry??a.y},SANGUE,14)}}},
 q_tecelao:{usa:['bt-sombra','ca-sombra','mb-arranha-sangue','qx-shadow-burst','qx-dash-dust','po','qx-landing-dust','ch-onda','pyro-arde','pyro-estouro'],
  // Três cortes de quatro dedos: de frente, na diagonal e de baixo para cima.
  garras:{aviso({m,h,se}){h.viaja.forEach(v=>tocaEm('qx-dash-dust',m,null,{delay:v.t,se,dy:4}));for(const f of h.fases)tocaEm('ca-sombra',m,'garra',{delay:Math.max(0,f.t-.4),ate:.34,se})},
   golpe({f,m,o,s,g,casas,e}){const R=(a,b,o)=>rasgos(a,b,SONHO,{n:4,vao:11,t:.46,...o});
    if(!f.corte)R({x:o.x+s*18,y:o.y-58},{x:o.x+s*124,y:o.y+8},{curva:-s*22});else if(f.corte===1){const q=g.at,k=f.k;R({x:q.x-150*k,y:q.y-150*.62},{x:q.x+150*k,y:q.y+150*.62},{curva:14});R({x:q.x-90*k,y:q.y-70},{x:q.x+96*k,y:q.y+58},{curva:-10,delay:.04})}
    else for(const q of f.colunas){const ys=casas.filter(c=>c.gx===q.gx).map(c=>c.y);if(!ys.length)continue;R({x:q.x-6,y:Math.max(...ys)+16},{x:q.x+6,y:Math.min(...ys)-40},{curva:s*16,vao:14});e('qx-shadow-burst',q.x,q.y-10,{delay:.04})}
    for(const a of heroisEm(casas)){e('bt-sombra',a.rx??a.x,(a.ry??a.y)-18);respingo({x:a.rx??a.x,y:a.ry??a.y},SONHO,10)}}},
  // Um fio de cada garra até a marca, e o olho no chão vai fechando.
  sono:{aviso({m,h,se}){const f=h.fases[0];f.marcas.forEach((q,j)=>{olhoQueFecha(q,f.t,{se});fio(m,j%2?'outra':'garra',{x:q.x,y:q.y+4},f.t-.45,{delay:.45,se})})},
   golpe({f,e}){f.marcas.forEach((q,j)=>{nevoa(q.x,q.y+8,['#f6e2ff','#c48af0','#7a3cc8','#341468'],{n:9,raio:13,t:1.1,alto:30,largo:34,sobe:22});e('bt-sombra',q.x,q.y-10,{flip:j%2>0});respingo(q,SONHO,14)})}},
  pesadelo:{aviso({m,h,se}){tocaEm('ca-sombra',m,'garra',{delay:.35,se});h.fases.forEach(f=>f.copias.forEach((v,j)=>copia(v,f.vez?.75:.5,f.t,se,j+f.vez*3)))},
   golpe({f,casas,e}){for(const {q,s} of f.copias){if(!f.vez)rasgos({x:q.x+s*8,y:q.y-44},{x:q.x+s*170,y:q.y+2},SONHO,{n:4,vao:12,curva:-s*16,t:.5});else{rasgos({x:q.x+s*10,y:q.y-92},{x:q.x+s*122,y:q.y+30},SONHO,{n:4,vao:12,curva:-s*30,t:.5});rasgos({x:q.x+s*14,y:q.y+40},{x:q.x+s*118,y:q.y-50},SONHO,{n:3,vao:12,curva:s*18,t:.46,delay:.05})}}for(const a of heroisEm(casas))e('bt-sombra',a.rx??a.x,(a.ry??a.y)-18)}}},
 q_acougueiro:{usa:['qx-forge-sparks','qx-clash-sparks','qx-skid-dust','qx-dash-dust','qx-shine','ch-onda','mi-racha','mi-estouro','qx-landing-dust','po','bt-sangue'],
  // Dois puxões na corda; no segundo a corrente pega e a fumaça toma o chão em volta.
  motor:{aviso({m,h,se}){for(const [t,n] of [[.4,3],[.95,5],[1.35,4],[1.7,6]])puxao(m,t,n,se);chispa(m,{delay:1.1,se});chispa(m,{delay:1.55,se})},
   golpe({m,o,f,e}){e('ch-onda',m.x,m.y+4,{cor:'ambar'});chispa(m,{});for(let i=0;i<8;i++){const a=i/8*Math.PI*2;for(let k=0;k<3;k++)nevoa(o.x+Math.cos(a)*(k%2?26:50),o.y+8+Math.sin(a)*(k%2?16:34),FUMACA,{delay:k*1.15+(i%3)*.12,n:4,raio:12,t:1.75,alto:12,largo:24,sobe:16})}}},
  serra:{aviso({m,h,se}){for(const t of [.35,.7,1.05,1.35])chispa(m,{delay:t,se});tocaEm('qx-dash-dust',m,null,{delay:h.viaja[0].t,se,dy:4})},
   golpe({m,o,s,f,g,casas,e}){const y=g.at.y,a={x:o.x+s*(f.contato*96+20),y},b={x:o.x+s*(f.contato*96+130),y:y+2};risco(a,b,.2);chispa(m,{});e('qx-skid-dust',a.x,y+8,{flip:s<0});if(f.contato===2){e('mi-racha',b.x,y+6,{flip:s<0,piso:true});e('qx-clash-sparks',b.x,y-10,{flip:s<0})}for(const q of heroisEm(casas)){e('bt-sangue',q.rx??q.x,(q.ry??q.y)-18);respingo({x:q.rx??q.x,y:q.ry??q.y},SANGUE,14)}}},
  zigue:{aviso({m,h,se}){for(const [t,n] of [[.3,4],[.8,4],[1.3,5],[1.75,6]])puxao(m,t,n,se);for(let t=.5;t<2;t+=.3)chispa(m,{delay:t,se})},golpe({f,m,casas,e,s}){corre(f,m,casas,e)}},
  zigue2:{aviso({m,se}){for(let t=0;t<.85;t+=.25)chispa(m,{delay:t,se})},golpe({f,m,casas,e}){corre(f,m,casas,e)}}}
});
function pisada(f,m,e){const q=f.centro;e('qx-ripple',q.x,q.y+8,{piso:true});e('mi-racha',q.x,q.y+6,{piso:true,flip:f.passo%2>0});for(const k of lados)e(f.passo%2?'qx-water-splash':'qx-water-dive-splash',q.x+k*30,q.y+8,{flip:k<0,delay:.02,piso:k<0});e('po',q.x,q.y+6,{flip:f.passo%2>0})}
function puxao(m,t,n,se){let q=null;emit('puxao',m.x,m.y,{delay:t,life:.05,se,desenha(){if(q)return;q=naMao(m,'escape');nevoa(q.x,q.y,FUMACA,{n,raio:8,t:.9,alto:10,largo:8,sobe:34})}})}
function corre(f,m,casas,e){const a=f.centro,b=f.fim;risco(a,b,.3);chispa(m,{});e('qx-skid-dust',a.x,a.y+8,{flip:b.x<a.x});e('po',(a.x+b.x)/2,(a.y+b.y)/2+6,{flip:b.x>a.x,delay:.1});for(const q of heroisEm(casas)){e('bt-sangue',q.rx??q.x,(q.ry??q.y)-18);respingo({x:q.rx??q.x,y:q.ry??q.y},SANGUE,16)}}
// A queda dos três, no tempo da folha de derrota (2,8 s).
Object.assign(QUEDA,{
 q_carrasco(m,s){toca('qx-landing-dust',m.x,m.y+6,{delay:.9});toca('qx-ripple',m.x,m.y+8,{delay:1.75,piso:true});toca('qx-water-splash',m.x+s*20,m.y+8,{delay:1.75});nevoa(m.x,m.y+4,NEVOA,{delay:2,n:12,raio:18,t:1.4,alto:40,largo:44})},
 q_tecelao(m){for(const t of [.9,1.3,1.7])nevoa(m.x,m.y+4-(t-.9)*50,['#d8c8d8','#94808e','#5c4c5c','#2c2430'],{delay:t,n:8,raio:10,t:1.1,alto:34,largo:24,sobe:30})},
 q_acougueiro(m,s){for(const t of [.45,.75,1.1])toca('qx-forge-sparks',m.x+s*52,m.y,{delay:t,flip:s<0});toca('qx-landing-dust',m.x,m.y+6,{delay:1.5});nevoa(m.x+s*40,m.y,FUMACA,{delay:.8,n:8,raio:12,t:1.8,alto:20,largo:20,sobe:40})}
});
