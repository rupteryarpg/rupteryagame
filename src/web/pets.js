// ───── Pets ─────
// Companheiros do herói: a Fênix voa, a Cria do Cérbero corre no chão. Desenhos em arte/pets (sprites-pets.js).
// O pet nunca atrapalha a luta: não ocupa casa, não é alvo, não tem nome nem barra e é desenhado atrás de heróis e monstros.
// A passiva mexe só na vida do próprio dono, que já é conta deste jogo (o servidor não guarda vida). Contra jogadores não vale.
// Por enquanto só existe na prévia e no computador (RPBanco.producao falso), com escolha livre: como o jogador ganha o pet ainda vai ser decidido.
// @include sprites-pets.js
const RPPets=window.RPPets=(()=>{
 const LISTA={
  fenix:{nome:'Fênix',passiva:'Pena de Brasa',texto:'Quando você derrota um monstro, ela solta uma pena que cura 3% da sua vida. Uma pena a cada 6 s.',cura:.03,espera:6},
  cerbero:{nome:'Cria do Cérbero',passiva:'Latido de Guarda',texto:'A cada 8 s, ela late e o próximo golpe de monstro em você sai 40% mais fraco.',corta:.4,espera:8}};
 const {sin,cos,abs,max,min,round,floor,hypot,sign}=Math,IM={};
 function folha(id,an){const k=id+an;let i=IM[k];if(!i){i=IM[k]=new Image();i.src=petsKit[id].anims[an].src}return i.complete&&i.width?i:null}
 const livre=()=>!window.RPBanco?.producao;
 let meu=null,dono=null;const outros=new Map();// pets dos aliados da party, pelo canal ao vivo
 const guarda=()=>'rp-pet-previa:'+p.id;
 function escolhido(){if(!p||!livre())return null;try{const v=localStorage.getItem(guarda());return v===null?'fenix':Object.hasOwn(LISTA,v)?v:null}catch{return 'fenix'}}
 function novo(id,o){for(const an in petsKit[id].anims)folha(id,an);return {id,o,x:o.x-24,y:o.y,alt:34,vx:0,vy:0,f:0,t:0,flip:!!o.flip,anim:null,quieto:0,pronto:0,lado:o.flip?1:-1}}
 function escolhe(id){try{localStorage.setItem(guarda(),id||'')}catch{}dono=null;conta(true)}
 let ultimoAviso=-1e9;
 function conta(ja){if(!ja&&performance.now()-ultimoAviso<8000)return;ultimoAviso=performance.now();window.RPWorld?.canalPet?.(escolhido()||'')}
 // ── Movimento: segue com mola e atraso, nunca preso ao herói ──
 const lento=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
 function toca(q,anim,fps){q.anim=anim;q.t0=worldTime;q.fps=fps}
 function anda(q,dt){
  const o=q.o,andando=o.moving,dir=o.flip?-1:1;
  // Mudou de trecho, viajou ou ficou longe demais: aparece ao lado, sem atravessar o mapa.
  if(hypot(o.x-q.x,o.y-q.y)>230){q.x=o.x-dir*30;q.y=o.y;q.vx=q.vy=0}
  if(q.id==='fenix'){
   if(andando)q.lado=-dir;
   const w=worldTime+(q.fase||0),ax=o.x+q.lado*(andando?16:38)+sin(w*.9)*4,ay=o.y,al=36+sin(w*1.7)*3+(q.anim==='susto'?9:0);
   const k=5.5,c=2*k*.8;q.vx+=((ax-q.x)*k*k-q.vx*c)*dt;q.vy+=((ay-q.y)*k*k-q.vy*c)*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.alt=lento(q.alt,al,4,dt);
   const v=abs(q.vx);if(v>24)q.flip=q.vx<0;else if(!andando&&v<9)q.flip=!!o.flip;
   // Asa: desce depressa e sobe devagar. Embalada, plana um instante com a asa aberta de vez em quando.
   const desce=q.f>=0&&q.f<4,plana=v>70&&q.f>2.3&&q.f<2.9&&floor(w/2.4)%2===0;
   q.f=(q.f+dt*(q.anim==='pena'||q.anim==='susto'?17:plana?1.6:v>40?12:desce?11.5:7.6))%8;
   if(q.anim&&worldTime-q.t0>.62)q.anim=null
  }else{
   if(andando)q.lado=-dir;
   const alvo=o.x+q.lado*(andando?28:40),dx=alvo-q.x,longe=andando||abs(o.x-q.x)>54||abs(o.x-q.x)<28,firme=q.anim==='late'||q.anim==='susto'&&!andando;
   const quer=firme?0:longe?max(-210,min(210,dx*5)):0;q.vx=lento(q.vx,abs(quer)<7?0:quer,longe?9:7,dt);q.x+=q.vx*dt;
   const dy=o.y-q.y;q.y+=max(-105*dt,min(105*dt,dy*min(1,dt*7)));
   const v=hypot(q.vx,dy*3);q.v=v;if(abs(q.vx)>12)q.flip=q.vx<0;else if(v<12&&!firme)q.flip=!!o.flip;
   q.quieto=v<12?q.quieto+dt:0;q.f+=v>=12?dt*max(9,v/(v>62?5.6:4.2)):dt*7;
   if(q.anim&&worldTime-q.t0>petsKit.cerbero.anims[q.anim].n/q.fps)q.anim=null
  }
 }
 function pinta(c,q){
  const K=petsKit[q.id],o=q.o,z=K.scale;let an,f,alt=0;
  if(q.id==='fenix'){an=(worldTime+(q.fase||0))%3.7<.13?'voo_pisca':'voo';f=floor(q.f*2)%16;alt=q.alt}
  else if(q.anim){an=q.anim;f=min(K.anims[an].n-1,floor((worldTime-q.t0)*q.fps))}
  else{an=q.v>62?'corre':q.v>=12?'trote':q.quieto>4?'senta':'parado';f=floor(q.f)%K.anims[an].n}
  const im=folha(q.id,an);if(!im)return;const a=K.anims[an];
  // Anda preso ao pixel do herói, como a câmera: os dois viram o pixel juntos e o pet não treme.
  const x=round(o.x)+round(q.x-o.x),y=round(o.y)+round(q.y-o.y)-1;
  ellipse(c,x,y+1,q.id==='fenix'?8:12,q.id==='fenix'?3:4,q.id==='fenix'?'#242b2240':'#242b2260');
  c.save();c.translate(x,y-round(alt));if(q.flip)c.scale(-1,1);
  c.drawImage(im,f*a.w,0,a.w,a.h,round(-K.ax*z),round(-K.foot*z),round(a.w*z),round(a.h*z));c.restore()
 }
 // ── Penas: saem da ponta da asa e caem balançando até o dono ──
 let penas=[];
 function solta(q,vale){toca(q,'pena',16);q.f=6;penas.push({q,o:q.o,x:q.x+(q.flip?14:-14),y:q.y-q.alt-14,em:worldTime+.2,dura:.95,vale,fase:Math.random()*2})}
 function chega(n){if(n.vale&&p===n.o&&!p.dead){const v=min(p.maxhp-p.hp,Math.ceil(p.maxhp*LISTA.fenix.cura));if(v>0){p.hp+=v;float(p.x,p.y-45,'+'+v,'#a5f28f')}}
  burst(n.o.x,n.o.y-20,'#ffc825',7)}
 const onde=(n,u)=>{const e=u*u*(3-2*u),s=sin(u*Math.PI*3+n.fase)*(1-u);return [n.x+(n.o.x-n.x)*e+s*11,n.y+(n.o.y-22-n.y)*e-sin(u*Math.PI)*8,s]};
 function pintaPenas(c){const im=penas.length&&folha('fenix','pena');if(im)for(const n of penas){const u=(worldTime-n.em)/n.dura;if(u<0||u>=1)continue;const [x,y]=onde(n,u),f=floor(u*12+n.fase)%8;
  c.drawImage(im,f*16,0,16,16,round(x-10),round(y-10),21,21)}}
 // ── Passivas ──
 function abateu(m){
  if(!meu||meu.id!=='fenix'||p.dead||m.cfg?.dev||p.hp>=p.maxhp||worldTime<meu.pronto||tileDistance(m,p)>10)return;
  meu.pronto=worldTime+LISTA.fenix.espera;solta(meu,true);window.RPWorld?.canalPet?.('fenix',1)
 }
 // Recebe o golpe já descontado de defesa; devolve quanto passa.
 function protege(n,m){
  if(!meu||meu.id!=='cerbero'||!m?.cfg||worldTime<meu.pronto)return n;
  meu.pronto=worldTime+LISTA.cerbero.espera;meu.flip=m.x<meu.x;toca(meu,'late',15);meu.t0-=.2;// já firme no chão: o latido sai na hora do golpe
  window.RPArte?.toca?.('aco-escudo',p.x,p.y,{flip:m.x<p.x,ate:.3,alfa:.8});window.RPWorld?.canalPet?.('cerbero',1);
  return max(1,n*(1-LISTA.cerbero.corta))
 }
 // ── Aliados da party ──
 function avisoDeAliado(v,id,agiu){
  let q=outros.get(v.id);if(!Object.hasOwn(LISTA,id)){outros.delete(v.id);return}
  if(!q||q.id!==id){q=novo(id,{x:v.rx,y:v.ry,flip:v.flip});q.v0=v;q.fase=1+outros.size*1.3;outros.set(v.id,q)}
  q.visto=performance.now();if(agiu){if(id==='fenix')solta(q,false);else toca(q,'late',15)}
 }
 const velho=update;update=function(dt){const vida=p?.hp;velho(dt);if(!p)return;
  if(dono!==p||!meu!==!escolhido()){dono=p;const id=escolhido();meu=id?novo(id,p):null}
  conta();
  if(meu){if(p.hp<vida&&!meu.anim&&worldTime>(meu.sustoAte||0)&&!p.dead){meu.sustoAte=worldTime+2.5;toca(meu,'susto',13)}anda(meu,dt)}
  if(outros.size){const perto=new Map((window.RPWorld?.pares?.()||[]).map(v=>[v.id,v]));
   for(const [k,q] of outros){const v=perto.get(k);if(!v||performance.now()-q.visto>25000){outros.delete(k);continue}Object.assign(q.o,{x:v.rx,y:v.ry,flip:v.flip,moving:v.walking});anda(q,dt)}}
  if(penas.length)penas=penas.filter(n=>{if(worldTime<n.em+n.dura)return true;chega(n);return false})
 };
 // Atrás de todo mundo que luta. As penas, que são recado para o dono, passam na frente.
 function desenha(c){if(meu&&!p.dead)pinta(c,meu);for(const q of outros.values())if(inView(q.x-40,q.y-90,80,100))pinta(c,q)}
 // ── Janela de escolha (prévia) ──
 function abre(){
  let d=$('rp-pets');if(!d){d=document.createElement('dialog');d.id='rp-pets';d.className='gd-win';document.body.append(d);d.addEventListener('keydown',e=>e.stopPropagation())}
  const E=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e},B=(x,f,c)=>{const b=E('button',x,c);b.type='button';b.onclick=f;return b};
  const topo=E('header'),x=B('×',()=>d.close());x.dataset.fechar='';x.setAttribute('aria-label','Fechar');topo.append(E('b','Pets'),x);
  const corpo=E('div',null,'gd-corpo'),s=E('section');corpo.append(s);
  for(const [id,L] of Object.entries(LISTA)){
   const l=E('div',null,'gd-linha rp-pet-linha'),cv=retrato(id),t=E('span'),on=escolhido()===id;t.append(E('b',L.nome),E('small',L.passiva+' · '+L.texto));
   const b=B(on?'Com você':'Chamar',()=>{escolhe(id);abre();Armory.refresh?.()},on?'':'gd-ok');b.disabled=on;l.append(cv,t,b);s.append(l)}
  const f=B('Ficar sem pet',()=>{escolhe('');abre();Armory.refresh?.()});f.disabled=!escolhido();s.append(f,E('p','Escolha livre só nesta prévia.'));
  d.replaceChildren(topo,corpo);if(!d.open)d.showModal()
 }
 const vivos=new Set();
 function retrato(id){const c=document.createElement('canvas');c.width=48;c.height=48;c.className='rp-pet-foto';c.dataset.pet=id;vivos.add(c);return c}
 setInterval(()=>{for(const c of vivos){if(!c.isConnected){if(c.visto)vivos.delete(c);continue}c.visto=1;if(document.hidden)continue;const id=c.dataset.pet,t=performance.now()/1000,an=id==='fenix'?'voo':'parado',K=petsKit[id].anims[an],im=folha(id,an);if(!im)continue;
  const g=c.getContext('2d'),f=id==='fenix'?floor(t*18)%16:floor(t*7)%24;if(c.f===f)continue;c.f=f;g.clearRect(0,0,48,48);g.drawImage(im,f*K.w,0,K.w,K.h,0,id==='fenix'?-1:6,K.w,K.h)}},55);
 // Botão do inventário, embaixo do Poder (armory.js → drawPaper).
 function botao(){if(!livre())return null;const id=escolhido(),b=document.createElement('button');b.type='button';b.id='kt-pet';b.className='kt-cell';b.title=id?LISTA[id].nome+' · '+LISTA[id].passiva+': '+LISTA[id].texto:'Escolher um pet';
  if(id)b.append(retrato(id));b.append(Object.assign(document.createElement('span'),{textContent:id?LISTA[id].nome:'Sem pet'}));b.onclick=abre;return b}
 // Com #pets no endereço da prévia, a janela abre já na tela de entrada, sem entrar na conta.
 if(location.hash==='#pets')setTimeout(()=>{if(p&&livre())abre()},2500);
 return {LISTA,desenha,pintaPenas,abateu,protege,avisoDeAliado,botao,abre,escolhe,estado:()=>({meu,outros,penas})}
})();
// Abate confirmado pelo servidor (rpClaim) ou, fora do online, contado aqui.
{const pago=rpClaim;rpClaim=function(m,r){pago(m,r);RPPets.abateu(m)};
 const bate=damageMob;damageMob=function(m,n){const vivo=m&&!m.dead;bate(m,n);if(vivo&&m.dead&&!window.RPWorld?.live())RPPets.abateu(m)};
 const apanha=damagePlayer;damagePlayer=function(n,m){if(p.dead||Frontier.sheltered(p)||worldTime<(p.immune||0))return;apanha(RPPets.protege(n,m),m)}}
