// ───────────── As cenas dos três assassinos ─────────────
// Folhas da pixelfx e do pacote de efeitos dos outros chefes do dono, nas cores de cada um; o que é só deles (giro do taco, tesoura do sonho, fios, névoa,
// risco da serra, cópias) é desenhado aqui em pontos de 2 px, como a onda de som do Sineiro. Este trecho entra em efeitos-chefes.js.
const SANGUE=['#ffd9cf','#e8443c','#9c1622','#4a0812'],SONHO=['#fff2ff','#f08ae0','#9d5cec','#3a1470'],FAISCA=['#fffbe0','#ffd046','#ff7a1e','#7a2408'],NEVOA=['#c9dcd9','#87a5a6','#4c696f','#26393f'],FUMACA=['#d6cdc4','#a0968f','#6b6360','#3a3437'],PANCADA=['#fffbe0','#ffd66b','#ff913e','#a8431f'],LAGO=['#ecfffc','#9cfff5','#40ccdc','#295084'],LINHA=['#fff8d6','#ffdf96','#e4a952','#7a4a2c'],AZUL=['#f4ffff','#a8e0ff','#5a9cf0','#16305c'];
Object.assign(TOM_CHEFE,{q_carrasco:'slash',q_tecelao:'dark',q_acougueiro:'slash'});
const pt=(c,x,y,t=2)=>c.fillRect(Math.round(x/2)*2,Math.round(y/2)*2,t,t);
// O giro do taco: uma meia-lua numa elipse em volta de (x, y), de um ângulo ao outro. 0 é a frente dele, −90 é em cima, 90 é embaixo; além disso, atrás.
function varre(x,y,s,rx,ry,de,ate,cores,{grosso=7,t=.34,...o}={}){const G=Math.PI/180,L=Math.ceil(Math.abs(ate-de)*G*Math.max(rx,ry)/1.5);
 emit('giro',x,y,{life:t,...o,desenha(c,ev,now){const u=(now-ev.start)/t,frente=Math.min(1,u*4),cauda=Math.max(0,(u-.25)/.75)*.98,vao=Math.max(.02,frente-cauda);
  for(let i=0;i<=L;i++){const q=i/L;if(q<cauda||q>frente)continue;const a=(de+(ate-de)*q)*G,X=Math.cos(a)*s,Y=Math.sin(a),v=(q-cauda)/vao,w=Math.max(1,Math.round(grosso*Math.sin(Math.PI*v**.8)*(1-u*.5)));
   for(let j=0;j<w;j++){const k=1-j*2/Math.max(rx,ry);c.fillStyle=cores[j===0?0:j<w*.4?1:j<w*.8?2:3];pt(c,x+X*rx*k,y+Y*ry*k)}}}})}
// A onda da pancada: corre pelo chão dentro do leque do golpe, com a crista clara e a terra atrás. abre: radianos para cada lado.
function onda(x,y,s,raio,abre,cores,{t=.4,...o}={}){emit('onda-taco',x,y,{life:t,piso:true,...o,desenha(c,ev,now){const u=(now-ev.start)/t,r0=raio*(1-(1-u)**2);c.globalAlpha=Math.min(1,(1-u)*2.4);
 for(const [atras,cor,g] of [[0,cores[0],2],[5,cores[1],3],[11,cores[2],2],[20,cores[3],1]]){const r=r0-atras;if(r<14)continue;const n=Math.ceil(r*abre*2/2.2);c.fillStyle=cor;for(let i=0;i<=n;i++){if((i*7+atras)%11<atras/5)continue;const a=-abre+2*abre*i/n;for(let j=0;j<g;j++)pt(c,x+s*Math.cos(a)*(r-j*2),y+Math.sin(a)*(r-j*2))}}c.globalAlpha=1}})}
// A tesoura do sonho: duas lâminas que nascem abertas no eixo, fecham na hora do golpe (`antes` segundos depois de nascer) e deixam o risco do corte.
// eixo: ponto fixo, ou função que o segue até fechar. ang: para onde ela aponta. abre: graus de cada lâmina.
function tesourada(eixo,ang,L,cores,{abre=22,antes=.3,grosso=8,some=.24,cabo=true,...o}={}){let q=null;const fixo=typeof eixo!=='function',t=antes+some;
 const lamina=(c,x,y,a,k,w)=>{const C=Math.cos(a),S=Math.sin(a),deitada=Math.abs(C)>=Math.abs(S),n=Math.floor(L*Math.abs(deitada?C:S)/2),dx=deitada?Math.sign(C)*2:C/Math.abs(S)*2,dy=deitada?S/Math.abs(C)*2:Math.sign(S)*2,fora=deitada?Math.sign(C)*k:-Math.sign(S)*k;
  for(let i=2;i<=n;i++){const v=i/n,e=Math.max(1,Math.round(w*(v<.1?.55+v*4.5:(1-v)/.9)**.8)),X=Math.round((x+dx*i)/2)*2,Y=Math.round((y+dy*i)/2)*2,faixa=(cor,de,ate)=>{c.fillStyle=cor;const a0=Math.min(de*fora,ate*fora)*2,m=Math.abs(ate-de)*2;deitada?c.fillRect(X,Y+a0,2,m):c.fillRect(X+a0,Y,m,2)};
   faixa(cores[3],-1,e+1);faixa(cores[2],0,e);faixa(cores[1],0,Math.max(1,Math.round(e*.62)));faixa(cores[0],0,Math.max(1,Math.round(e*.3)))}};
 emit('tesoura',fixo?eixo.x:0,fixo?eixo.y:0,{life:t,...o,desenha(c,ev,now){const T=now-ev.start;if(T<antes||!q)q=fixo?eixo:eixo();const {x,y}=q,C=Math.cos(ang),S=Math.sin(ang);
  if(T<antes+.12){const nasce=Math.min(1,T/.12),fecha=Math.min(1,Math.max(0,(T-antes+.09)/.09)),g=abre*(.55+.45*nasce)*(1-fecha**2)*Math.PI/180;c.globalAlpha=Math.min(.94,nasce)*Math.min(1,(antes+.12-T)*9);
   for(const k of lados)lamina(c,x,y,ang+k*g,k,grosso);
   if(cabo)for(const [r,cor] of [[10,LINHA[3]],[8,LINHA[2]],[6.4,LINHA[1]]])for(const k of lados)for(let i=0;i<26;i++){const a=i/26*Math.PI*2;c.fillStyle=cor;pt(c,x-C*15-S*k*(10+g*9)+Math.cos(a)*r,y-S*15+C*k*(10+g*9)+Math.sin(a)*r)}
   c.fillStyle=LINHA[3];c.fillRect(Math.round(x)-4,Math.round(y)-4,8,8);c.fillStyle=LINHA[0];c.fillRect(Math.round(x)-2,Math.round(y)-2,4,4)}
  if(T>=antes){const u=(T-antes)/some,g=Math.ceil(4*(1-u)),n=Math.ceil(L*1.06/2);c.globalAlpha=Math.min(1,(1-u)*2.2);for(let i=0;i<=n;i++){const v=i/n;if(v<u*.8-.1)continue;const w=Math.round(g*Math.sin(Math.PI*Math.min(1,v+.08)));for(let j=-w;j<=w;j++){c.fillStyle=cores[Math.min(2,Math.abs(j))];pt(c,x+C*i*2-S*j*2,y+S*i*2+C*j*2)}}}
  c.globalAlpha=1}})}
// Bolas de névoa em pontilhado, que crescem, sobem e somem.
function nevoa(x,y,cores,{n=7,raio=15,t=1,alto=46,largo=26,sobe=14,...o}={}){const B=Array.from({length:n},(_,i)=>[Math.cos(i*2.4)*largo*((i*37%10)/10+.2),-((i*53%100)/100)*alto,raio*(.6+(i*29%10)/18),(i*17%10)/10*.25]);
 emit('nevoa',x,y,{life:t,...o,desenha(c,ev,now){const u=(now-ev.start)/t;for(const [bx,by,r0,at] of B){const v=(u-at)/(1-at);if(v<=0||v>=1)continue;const r=r0*(.55+.75*v),X=x+bx*(1+.35*v),Y=y+by-sobe*v,cheio=v<.25?v*4:1-(v-.25)/.75;
  for(let j=-r;j<=r;j+=2)for(let i=-r;i<=r;i+=2){const e=Math.hypot(i,j*1.25)/r;if(e>1)continue;const px=Math.round((X+i)/2),py=Math.round((Y+j)/2),b=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5][(py&3)*4+(px&3)]/16;if(b>cheio*(1.25-e))continue;c.fillStyle=cores[Math.min(cores.length-1,Math.floor((e*.8+(j+r)/(2*r)*.5)*cores.length*.8))];c.fillRect(px*2,py*2,2,2)}}}})}
// A linha dourada que ele tece: do eixo da tesoura até a marca, treme e estica; `t` até ele cortar.
function fio(m,ponto,q,t,o){emit('fio',q.x,q.y,{life:t,...o,desenha(c,ev,now){const u=(now-ev.start)/t,a=naMao(m,ponto),n=Math.ceil(Math.hypot(q.x-a.x,q.y-a.y)/2.4),ate=Math.min(1,u*3);c.globalAlpha=Math.min(1,(1-u)*8);for(let i=0;i<n*ate;i++){const k=i/n,x=a.x+(q.x-a.x)*k,y=a.y+(q.y-a.y)*k+Math.sin(k*Math.PI)*(18*(1-u))+Math.sin(now*24+i*.5)*2*(1-Math.abs(2*k-1));c.fillStyle=LINHA[(i+Math.floor(now*30))%19<3?0:i%5?1:2];pt(c,x,y)}c.globalAlpha=1}})}
// Cortada, a linha arrebenta no meio: cada metade recolhe para o seu lado e cai.
function linhaCortada(a,q){const n=Math.ceil(Math.hypot(q.x-a.x,q.y-a.y)/5);emit('linha-cortada',q.x,q.y,{life:.5,desenha(c,ev,now){const u=(now-ev.start)/.5;c.globalAlpha=Math.min(1,(1-u)*2);for(let i=0;i<=n;i++){const k=i/n,lado=k<.5?-1:1,p=.5+lado*(Math.abs(k-.5)*(1-u*.55)+u*.27),x=a.x+(q.x-a.x)*p+Math.sin(i*2.1+u*9)*5*u,y=a.y+(q.y-a.y)*p+Math.sin(k*Math.PI)*46*u*u;c.fillStyle=LINHA[i%4===0?0:i%3?1:2];pt(c,x,y)}c.globalAlpha=1}})}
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
// A mesma folha do Pesadelo, toda em tom de sonho: a cópia não se confunde com ele. A primeira a atacar é violeta e a segunda, azul.
const veu={};function vulto(anim,cor){const k=anim+cor;if(veu[k])return veu[k];const im=imgs.q_tecelao?.[anim];if(!(im?.naturalWidth||im?.width))return null;const c=document.createElement('canvas');c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=.56;g.fillStyle=cor;g.fillRect(0,0,c.width,c.height);c.naturalWidth=c.width;return veu[k]=c}
// Ela dá a tesourada do ataque comum dele: 895 ms do pacote é o instante em que as lâminas fecham.
function copia({q,s},surge,bate,se,j,vez){const A=RAW.q_tecelao.anims.attack,qd=n=>A.q.reduce((k,v,i)=>Math.abs(v-n)<Math.abs(A.q[k]-n)?i:k,0),fim=bate+.5,cor=vez?'#6fb4ff':'#c07bff',bruma=vez?['#c4e2ff','#5a9cf0','#2c58a8','#142a56']:['#c9a4f4','#8a4cd8','#4c2090','#241046'];
 emit('copia',q.x,q.y,{delay:surge,life:fim-surge,se,desenha(c,ev,now){const t=now-ev.start+surge,im=vulto('attack',cor);if(!im)return;const n=qd(895+(t-bate)*1000),a=Math.min(1,(t-surge)*4,(fim-t)*3.4),x=q.x+Math.round(Math.sin(now*17+j)*1.4);
  c.globalAlpha=.3*a;c.fillStyle='#12041f';c.beginPath();c.ellipse(q.x,q.y+4,26,7,0,0,7);c.fill();c.globalAlpha=.25*a;RPFull.draw(c,'q_tecelao','attack',n,x-s*7,q.y+4,1,s<0,im);c.globalAlpha=.88*a;RPFull.draw(c,'q_tecelao','attack',n,x,q.y+4,1,s<0,im);c.globalAlpha=1}});
 nevoa(q.x,q.y+4,bruma,{delay:surge,t:.7,n:6,se});nevoa(q.x,q.y+4,bruma,{delay:bate+.12,t:.6,n:6,se})}
// A serra ligada solta fumaça e faísca enquanto ele anda (mob.vigia).
function serraLigada(m){if(m.fumacaEm>worldTime)return;m.fumacaEm=worldTime+.22;const q=naMao(m,'escape'),k=(m.fumaca=(m.fumaca||0)+1);nevoa(q.x-(m.flip?-1:1)*4,q.y-2,FUMACA,{n:3,raio:6,t:.7,alto:8,largo:6,sobe:26});if(k%2===0)respingo({x:naMao(m,'lamina').x,y:naMao(m,'lamina').y+12},FAISCA,4)}
Object.assign(CHEFES,{
 q_carrasco:{usa:['qx-ripple','qx-water-splash','qx-water-dive-splash','qx-shine','mi-racha','mi-estouro','po','mb-pancada','bt-sangue','qx-hit-spark','qx-landing-dust','ch-onda'],
  // Cada pisada racha o chão e espirra a água do lago que ele traz nas botas. Na última o taco sobe de baixo para cima.
  marcha:{golpe({f,m,s,h,casas,e}){pisada(f,m,s,h,casas,e)}},marchaferida:{golpe({f,m,s,h,casas,e}){pisada(f,m,s,h,casas,e)}},
  // O taco passa por cima da cabeça, bate no chão na frente dele e a onda corre pelo leque.
  execucao:{aviso({m,h,se}){const t=h.fases[0].t;tocaEm('qx-shine',m,'ponta',{delay:t-.6,se});tocaEm('qx-shine',m,'ponta',{delay:t-.3,se})},
   golpe({m,o,s,casas,e}){varre(o.x+s*4,o.y-22,s,40,58,-170,28,PANCADA,{grosso:8,t:.3});const q=naMao(m,'ponta');e('mi-racha',q.x+s*6,o.y+5,{flip:s<0,piso:true});onda(o.x+s*20,o.y+4,s,152,.5,PANCADA);
    for(const [x,y,n] of [[74,-16,'po'],[82,22,'mi-estouro'],[118,-34,'po'],[136,30,'po'],[150,-4,'mi-estouro']])e(n,o.x+s*x,o.y+y+6,{flip:s<0,delay:Math.hypot(x,y)*.0014,piso:y<0});for(const a of heroisEm(casas)){e('mb-pancada',a.rx??a.x,(a.ry??a.y)-19);e('bt-sangue',a.rx??a.x,(a.ry??a.y)-18);respingo({x:a.rx??a.x,y:a.ry??a.y},SANGUE,18)}}},
  // Some em névoa de um lado e sai da névoa do outro: a primeira pancada é de lado, a outra vem de baixo.
  presenca:{aviso({m,h,se}){h.fases.forEach((f,i)=>{const [de,ate]=h.some[i],q=f.centro;nevoa(i?h.fases[i-1].centro.x:h.o.x,(i?h.fases[i-1].centro.y:h.o.y)+4,NEVOA,{delay:Math.max(0,de-.12),n:12,raio:18,t:1,alto:84,largo:24,se});nevoa(q.x,q.y+4,NEVOA,{delay:ate-.34,n:12,raio:18,t:1,alto:84,largo:24,se});tocaEm('qx-shine',m,'ponta',{delay:f.t-.26,se})})},
   golpe({f,i,m,casas,e}){const q=f.centro,s=f.rumo;if(i%2)varre(q.x+s*6,q.y-34,s,92,46,128,-62,LAGO,{grosso:8});else varre(q.x,q.y-30,s,104,30,-150,74,LAGO,{grosso:8});
    e('qx-water-splash',q.x+s*62,q.y+10,{flip:s<0});e('qx-ripple',q.x+s*56,q.y+8,{piso:true});nevoa(q.x+s*50,q.y+6,NEVOA,{n:5,raio:12,t:.8,alto:20,largo:50});for(const a of heroisEm(casas)){e('mb-pancada',a.rx??a.x,(a.ry??a.y)-19);respingo({x:a.rx??a.x,y:a.ry??a.y},LAGO,14)}}}},
 q_tecelao:{usa:['bt-sombra','ca-sombra','mb-talho-sombra','qx-shadow-burst','qx-shine','qx-dash-dust','po','qx-landing-dust','ch-onda','pyro-arde','pyro-estouro'],
  // Três tesouradas: de frente, na diagonal e de baixo para cima. A tesoura do sonho nasce aberta e fecha no instante do dano.
  garras:{aviso({m,g,h,s,se}){h.viaja.forEach(v=>tocaEm('qx-dash-dust',m,null,{delay:v.t,se,dy:4}));for(const f of h.fases){tocaEm('qx-shine',m,'ponta',{delay:Math.max(0,f.t-.42),se});const o={delay:f.t-.32,antes:.32,se};
     if(!f.corte)tesourada(()=>naMao(m,'eixo'),s>0?.1:Math.PI-.1,104,SONHO,{...o,abre:28,grosso:9,cabo:false});
     else if(f.corte===1)tesourada({x:g.at.x-f.k*122,y:g.at.y-122},Math.atan2(1,f.k),344,SONHO,{...o,abre:13,grosso:13});
     else for(const q of f.colunas){const ys=f.casas.filter(c=>c.gx===q.gx).map(c=>c.y);if(ys.length)tesourada({x:q.x,y:Math.max(...ys)+18},-Math.PI/2,Math.max(...ys)-Math.min(...ys)+58,SONHO,{...o,abre:13,grosso:10})}}},
   golpe({f,casas,e}){if(f.corte===2)for(const q of f.colunas)e('qx-shadow-burst',q.x,q.y-10,{delay:.03});for(const a of heroisEm(casas)){e('bt-sombra',a.rx??a.x,(a.ry??a.y)-18);respingo({x:a.rx??a.x,y:a.ry??a.y},SONHO,10)}}},
  // Uma linha dourada da tesoura até cada marca, e o olho no chão vai fechando. Quando ele corta as linhas, quem está na marca dorme.
  sono:{aviso({m,h,se}){const f=h.fases[0];f.marcas.forEach(q=>{olhoQueFecha(q,f.t,{se});fio(m,'eixo',{x:q.x,y:q.y+4},f.t-.8,{delay:.8,se})});tocaEm('qx-shine',m,'ponta',{delay:.8,se});tocaEm('qx-shine',m,'ponta',{delay:f.t-.16,se})},
   golpe({m,f,e}){const a=naMao(m,'eixo');f.marcas.forEach((q,j)=>{linhaCortada(a,{x:q.x,y:q.y+4});nevoa(q.x,q.y+8,['#f6e2ff','#c48af0','#7a3cc8','#341468'],{n:9,raio:13,t:1.1,alto:30,largo:34,sobe:22});e('bt-sombra',q.x,q.y-10,{flip:j%2>0});respingo(q,SONHO,14)});respingo(a,LINHA,10)}},
  pesadelo:{aviso({m,h,se}){tocaEm('ca-sombra',m,'ponta',{delay:.5,se});h.fases.forEach(f=>f.copias.forEach((v,j)=>{const {q,s}=v,o={delay:f.t-.3,antes:.3,se},de={x:q.x+s*28,y:q.y-30};copia(v,f.vez?.75:.5,f.t,se,j+f.vez*3,f.vez);
     f.vez?tesourada(de,s>0?.12:Math.PI-.12,104,AZUL,{...o,abre:32,grosso:9,cabo:false}):tesourada(de,s>0?.12:Math.PI-.12,164,SONHO,{...o,abre:12,grosso:9,cabo:false})}))},
   golpe({f,casas,e}){for(const a of heroisEm(casas)){e('bt-sombra',a.rx??a.x,(a.ry??a.y)-18);respingo({x:a.rx??a.x,y:a.ry??a.y},f.vez?AZUL:SONHO,10)}}}},
 q_acougueiro:{usa:['qx-forge-sparks','qx-clash-sparks','qx-skid-dust','qx-dash-dust','qx-shine','ch-onda','mi-racha','mi-estouro','qx-landing-dust','po','bt-sangue'],
  // Dois puxões na corda; no segundo a corrente pega e a fumaça toma o chão em volta.
  motor:{aviso({m,h,se}){for(const [t,n] of [[.46,3],[1.11,5],[1.45,4],[1.75,6]])puxao(m,t,n,se);chispa(m,{delay:1.2,se});chispa(m,{delay:1.6,se})},
   golpe({m,o,f,e}){e('ch-onda',m.x,m.y+4,{cor:'ambar'});chispa(m,{});for(let i=0;i<8;i++){const a=i/8*Math.PI*2;for(let k=0;k<3;k++)nevoa(o.x+Math.cos(a)*(k%2?26:50),o.y+8+Math.sin(a)*(k%2?16:34),FUMACA,{delay:k*1.15+(i%3)*.12,n:4,raio:12,t:1.75,alto:12,largo:24,sobe:16})}}},
  serra:{aviso({m,h,se}){for(const t of [.35,.7,1.05,1.35])chispa(m,{delay:t,se});tocaEm('qx-dash-dust',m,null,{delay:h.viaja[0].t,se,dy:4})},
   golpe({m,o,s,f,g,casas,e}){const y=g.at.y,a={x:o.x+s*(f.contato*96+20),y},b={x:o.x+s*(f.contato*96+130),y:y+2};risco(a,b,.2);chispa(m,{});e('qx-skid-dust',a.x,y+8,{flip:s<0});if(f.contato===2){e('mi-racha',b.x,y+6,{flip:s<0,piso:true});e('qx-clash-sparks',b.x,y-10,{flip:s<0})}for(const q of heroisEm(casas)){e('bt-sangue',q.rx??q.x,(q.ry??q.y)-18);respingo({x:q.rx??q.x,y:q.ry??q.y},SANGUE,14)}}},
  zigue:{aviso({m,h,se}){for(const [t,n] of [[.51,4],[1.21,5],[1.5,5],[1.78,6]])puxao(m,t,n,se);for(let t=1.25;t<2;t+=.25)chispa(m,{delay:t,se})},golpe({f,m,casas,e,s}){corre(f,m,casas,e)}},
  zigue2:{aviso({m,se}){for(let t=0;t<.85;t+=.25)chispa(m,{delay:t,se})},golpe({f,m,casas,e}){corre(f,m,casas,e)}}}
});
function pisada(f,m,s,h,casas,e){const q=f.centro,fim=f===h.fases.at(-1);e('qx-ripple',q.x,q.y+8,{piso:true});e('mi-racha',q.x,q.y+6,{piso:true,flip:f.passo%2>0});for(const k of lados)e(f.passo%2?'qx-water-splash':'qx-water-dive-splash',q.x+k*30,q.y+8,{flip:k<0,delay:.02,piso:k<0});e('po',q.x,q.y+6,{flip:f.passo%2>0});
 if(!fim)return;const r=m.flip?-1:1;varre(q.x+r*6,q.y-32,r,64,50,140,-70,PANCADA,{grosso:8});for(const a of heroisEm(casas))e('mb-pancada',a.rx??a.x,(a.ry??a.y)-19)}
function puxao(m,t,n,se){let q=null;emit('puxao',m.x,m.y,{delay:t,life:.05,se,desenha(){if(q)return;q=naMao(m,'escape');nevoa(q.x,q.y,FUMACA,{n,raio:8,t:.9,alto:10,largo:8,sobe:34})}})}
function corre(f,m,casas,e){const a=f.centro,b=f.fim;risco(a,b,.3);chispa(m,{});e('qx-skid-dust',a.x,a.y+8,{flip:b.x<a.x});e('po',(a.x+b.x)/2,(a.y+b.y)/2+6,{flip:b.x>a.x,delay:.1});for(const q of heroisEm(casas)){e('bt-sangue',q.rx??q.x,(q.ry??q.y)-18);respingo({x:q.rx??q.x,y:q.ry??q.y},SANGUE,16)}}
// A queda dos três, no tempo da folha de derrota de cada um (`morre`, em sprites-pesadelos.js).
Object.assign(QUEDA,{
 // Ajoelha em 0,33, solta o taco em 0,73, o corpo bate em 0,97 e o taco para em 1,05.
 q_carrasco(m,s){toca('po',m.x+s*6,m.y+6,{delay:.33});toca('qx-landing-dust',m.x-s*18,m.y+6,{delay:.97});toca('qx-ripple',m.x-s*18,m.y+8,{delay:1,piso:true});toca('qx-water-splash',m.x-s*30,m.y+8,{delay:1});toca('po',m.x+s*34,m.y+4,{delay:1.03,flip:s<0});nevoa(m.x-s*14,m.y+4,NEVOA,{delay:1.5,n:12,raio:18,t:1.3,alto:40,largo:48})},
 // Ajoelha em 0,43, a tesoura fecha sozinha em 0,94, ele tomba em 1,1 e vira cinza de 1,67 a 2,6.
 q_tecelao(m,s){toca('po',m.x,m.y+6,{delay:.43});toca('qx-shine',m.x+s*30,m.y-6,{delay:.94,flip:s<0});toca('qx-landing-dust',m.x+s*8,m.y+6,{delay:1.35});for(const t of [1.8,2.1])nevoa(m.x+s*8,m.y-4,['#d8c8d8','#94808e','#5c4c5c','#2c2430'],{delay:t,n:6,raio:9,t:1,alto:22,largo:30,sobe:34})},
 // A serra quica em 0,51 e 0,81, junto com o corpo, e o motor morre aos poucos.
 q_acougueiro(m,s){for(const [t,x] of [[.51,46],[.81,58]])toca('qx-forge-sparks',m.x+s*x,m.y+2,{delay:t,flip:s<0});toca('qx-landing-dust',m.x-s*14,m.y+6,{delay:.82});for(const t of [.3,.9,1.4])nevoa(m.x+s*44,m.y-4,FUMACA,{delay:t,n:5,raio:9,t:1.3,alto:14,largo:12,sobe:36})}
});
