// ───── Pets ─────
// Companheiros do herói. Tabela em pets.json (nome, raridade, efeitos, onde caem), itens em pets-itens.js, desenhos em arte/pets (sprites-pets.js).
// O pet nunca atrapalha a luta: não ocupa casa, não é alvo, não tem nome nem barra e é desenhado atrás de heróis e monstros.
// Quem sorteia a queda, guarda a coleção e conta ouro, XP, drop, dano, crítico, mana e dano verdadeiro é o servidor (servidor/pets.sql).
// Aqui ficam o desenho e os efeitos de vida e movimento, que já são contas deste jogo. Contra jogadores nada disso vale.
// Fora do mundo online, só na prévia e no computador, a coleção inteira fica livre para experimentar.
// @include sprites-pets.js
Object.assign(petsKit,window.RPDinos?.pet); // o filhote de T-Rex vem com os bichos do vale (sprites-dinos.js)
const RPPets=window.RPPets=(()=>{
 const LISTA=RPPetsDados.LISTA,NIVEL=RPPetsDados.nivel,COR=['#c9cfdb','#8fe07a','#6cb8ff','#c792ff','#ffc04d'],NOME=['Comum','Incomum','Raro','Épico','Lendário'];
 const {sin,cos,abs,max,min,round,floor,hypot,sign}=Math,IM={};
 function folha(id,an){const k=id+an;let i=IM[k];if(!i){i=IM[k]=new Image();i.src=petsKit[id].anims[an].src}return i.complete&&i.width?i:null}
 const online=()=>!!window.RPWorld?.live?.(),livre=()=>!online()&&!window.RPBanco?.producao;
 let meu=null,dono=null;const outros=new Map();// pets dos aliados da party, pelo canal ao vivo
 const guarda=()=>'rp-pet-previa:'+p.id;
 const colecao=()=>livre()?Object.keys(LISTA):(Array.isArray(p?.pets?.tem)?p.pets.tem:[]).filter(id=>Object.hasOwn(LISTA,id)),tem=id=>!livre()&&colecao().includes(id);
 function escolhido(){
  if(!p)return null;
  if(!livre()){const id=p.pets?.ativo;return tem(id)&&p.level>=NIVEL(id)?id:null}
  try{const v=localStorage.getItem(guarda());return v===null?'fenix':Object.hasOwn(LISTA,v)?v:null}catch{return 'fenix'}
 }
 const {nv,limite,bonus,cfg}=RPPetsDados
 const xp=id=>p?.petXP?.[id]||0
 const ef=()=>{const id=escolhido();return id?bonus(id,xp(id)):null}
 const tempo=()=>performance.now()/1000
 let estado=null
 function atual(){
  if(!estado||estado.heroi!==p?.id)estado={heroi:p?.id,cd:0,fim:0,ultimo:0}
  return estado
 }
 function relogio(a){
  const s=atual(),v=a.pet20
  if(!v||v.cd<=s.ultimo)return
  s.ultimo=v.cd
  if(s.enviar===v.id)s.enviar=null
  s.cd=tempo()+Math.max(0,v.cd-a.t)
  if(!['cerbero','leao','touro','fenix'].includes(v.id)){
   s.id=v.id;s.fim=tempo()+v.fim-a.t;s.ritmo=a.petRitmo||0
   if(v.cd>a.t&&v.cd-a.t>cfg.especiais[v.id][2]-3)float(p.x,p.y-65,cfg.especiais[v.id][0],'#ffd782')
  }
 }
 function pronto20(id){
  return id&&meu?.id===id&&escolhido()===id&&cfg.especiais[id]&&nv(xp(id))===20&&!p.dead&&tempo()>=atual().cd
 }
 function ativar(id){
  const s=atual(),[nome,,cd,,,,dur]=cfg.especiais[id]
  Object.assign(s,{id,cd:tempo()+cd,fim:tempo()+dur,enviar:id,proxima:tempo()+1,curas:5})
  if(id==='cerbero'||id==='touro')s.escudo=Math.ceil(p.maxhp*(id==='cerbero'?.15:.10))
  float(p.x,p.y-65,nome,'#ffd782')
 }
 function impacto(antes,m){
  const id=meu?.id
  if(!m?.cfg||m.cfg.dev||p.dead||p.hp<=0||!pronto20(id))return
  const corte=id==='cerbero'?.35:id==='fenix'?.25:0
  if((antes>p.maxhp*corte&&p.hp<=p.maxhp*corte)||(id==='leao'&&antes-p.hp>=p.maxhp*.12))ativar(id)
 }
 function escudo20(val){
  const s=atual()
  if(s.id!==meu?.id||s.fim<=tempo()||!s.escudo||!['cerbero','touro'].includes(s.id))return val
  const gasto=Math.min(val,s.escudo);s.escudo-=gasto;return val-gasto
 }
 function cura20(){
  const s=atual()
  if(p.dead||meu?.id!=='fenix'){s.curas=0;return}
  if(s.id==='fenix'&&tempo()<s.fim+1)while(s.curas>0&&s.proxima<=tempo()){s.curas--;s.proxima++;cura(4)}
 }
 function ritmo20(){const s=atual();return s.id==='trex'&&meu?.id==='trex'&&s.fim>tempo()?1+s.ritmo/100:1}
 function aviso20(){
  const id=escolhido(),v=cfg.especiais[id]
  if(!v||nv(xp(id))!==20)return
  const t=Math.ceil(atual().cd-tempo())
  return [v[0],t>0?t+'s':'Pronta',t>0?'#d8acff':'#8fe3b9']
 }
 function pacote20(){const s=atual();return s.enviar&&s.cd>tempo()&&s.enviar===escolhido()?{petDef:s.enviar}:{}}

 // Efeitos que entram na ficha local (dano, crítico, mana, movimento). O servidor soma os mesmos em pet_ficha.
 function aplicar(s,base){
  const e=ef();if(!e||!s.star)return;
  if(e.crit)s.crit=min(100,s.crit+e.crit);if(e.dano)s.star.power*=1+e.dano/100;if(e.mana)s.star.mana=(s.star.mana||0)+e.mana;if(e.verdadeiro)s.verdadeiroPet=e.verdadeiro;
  // Vida por segundo entra na conta dos encantamentos. O dano que se adapta segue o golpe do herói, que é do papel dele (combate.js).
  if(e.vida)s.vidaseg=(s.vidaseg||0)+e.vida;if(e.adapta){const k=window.RPCombate.fisico(s.kind)?'fisico':'magico';s[k]=(s[k]||0)+e.adapta}
  if(e.move){s.move=min(30,s.move+e.move);s.speed=base.speed*(1+s.move/100)}
  // Os da lista de 29/12/2026: as mesmas somas de pet_ficha (servidor/pets-trinta.sql). Vida, defesa e resistência só existem aqui; no servidor, contam no Poder.
  for(const k of SOMA)if(e[k])s[k]=(s[k]||0)+e[k];
  if(e.roubo)s.rouboItens=(s.rouboItens||0)+e.roubo;if(e.espacos)s.capacity=(s.capacity||0)+e.espacos;
  if(e.hpmax)s.hp=round(s.hp*(1+e.hpmax/100));if(e.defesa)s.def=round(s.def*(1+e.defesa/100));
  if(e.fogo)s.elements.fire=(s.elements.fire||0)+e.fogo;if(e.resist)for(const k of ELEMENTOS)s.resist[k]=(s.resist[k]||0)+e.resist;
  if(e.ritmo)s.rate=max(.45,s.rate/(1+e.ritmo/100))
 }
 const SOMA=['penetra','elite','firmeza','habilidade','critdano'],ELEMENTOS=['magic','fire','ice','holy','dark','nature','poison'];
 // Só contra monstro: no mapa PvP nada disto vale.
 const luta=()=>{const e=meu&&p&&!p.dead&&!window.RPWorld?.pvp?.()?ef():null;return e||VAZIO},VAZIO={};
 let bateu=-99;
 // Golpe do herói: quanto cresce no monstro quase caído (servidor: passiva_golpe).
 function golpe(m){bateu=worldTime;const e=luta();return e.fraca&&!m.cfg?.peca&&m.maxhp>0&&100*m.hp/m.maxhp<e.abaixo?1+e.fraca/100:1}
 // O que outras contas do jogo perguntam: chão que fere (game.js), efeitos ruins (males.js), poção (pocao-vida.js), mana (arts.js), mochila (armory.js) e volta (game.js).
 const chao=()=>1-(luta().chao||0)/100,males=()=>1-(luta().males||0)/100,pocao=()=>1+(ef()?.pocao||0)/100,custo=()=>1-(ef()?.custo||0)/100,espacos=()=>ef()?.espacos||0,volta=s=>min(s,ef()?.voltar||s);
 // Vida por segundo: `regen` sempre; `calmo` depois de um tempo sem bater nem apanhar.
 function regenera(dt){const e=luta();if(!(e.regen||e.calmo)||p.hp>=p.maxhp||Frontier.town(p))return;
  if(e.regen||worldTime-max(bateu,p.batalhaEm??-99)>=e.espera_calmo)ganha(p,'hp',dt*p.maxhp*(e.regen||e.calmo)/100)}
 // Recarga: a habilidade acabou de ser usada, e o que falta encolhe uma vez só (servidor: registrar_usos).
 let cds={};
 function recarrega(){const c=p.cd;if(!c)return;if(cds.dono!==p)cds={dono:p,...c};const r=ef()?.recarga||0;
  for(const k of ['q','e','r','f'])if(c[k]!==cds[k]){if(r&&c[k]-worldTime>.3&&!((cds[k]||0)>worldTime))c[k]=worldTime+(c[k]-worldTime)*(1-r/100);cds[k]=c[k]}}
 window.addEventListener('rp-habilidade',ev=>{const e=luta();if(e.uso&&['q','e','r','f'].includes(ev.detail)&&p.hp<p.maxhp){cura(e.uso);if(livreEm('festa',7))pula(meu,'salto')}});
 // O Baú Mímico pagou: o servidor diz quanto (premio.cofre).
 function cofre(n){if(!(n>0)||!p)return;if(meu)pula(meu,'salto');float(p.x,p.y-66,'Baú: +'+n+' ouro','#ffd765');log(LISTA.mimico.nome+' abriu a barriga: +'+n+' de ouro.','good')}
 function novo(id,o){for(const an in petsKit[id].anims)folha(id,an);return {id,o,x:o.x+(o.flip?24:-24),y:o.y,alt:34,vx:0,vy:0,f:0,t:0,flip:!!o.flip,anim:null,quieto:0,lado:o.flip?1:-1}}
 const pronto={};// recarga de cada efeito: trocar de pet não zera
 const livreEm=(k,seg)=>{if(worldTime<(pronto[k]||0))return false;pronto[k]=worldTime+seg;return true};
 let ultimoAviso=-1e9;
 function conta(ja){if(!ja&&performance.now()-ultimoAviso<8000)return;ultimoAviso=performance.now();window.RPWorld?.canalPet?.(escolhido()||'')}
 // ── Movimento: segue com mola e atraso, nunca preso ao herói ──
 const lento=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
 // Ritmo da asa: o morcego bate depressa, os grandes devagar; a chama só tremula, sempre igual.
 const RITMO={morcego:1.4,corvo:1.05,coruja:.88,olho:.9,grifo:.86,pegaso:.82,dragao:.8,fogo:.75,mariposa:.95,arara:.95,pombo:1.08,urubu:.8,gargula:.95,livro:.9,fantasma:.5,axolote:.62,alien:.55,cavalomarinho:.6},SEMPRE=new Set(['fogo','olho','fantasma','abelha','cavalomarinho','axolote','alien']);
 function toca(q,anim,fps){q.anim=anim;q.t0=worldTime;q.fps=fps}
 // Distância do herói, em pixels: [parado, andando]. Um quadrado (32) a mais que no começo, para o herói não cobrir o pet (pedido do dono, 24/12/2026).
 const LONGE=id=>id==='fenix'?[70,48]:petsKit[id].voa?[74,59]:[72,60];
 // Quanto cabe até d para aquele lado, na linha do herói, sem entrar em parede nem sair do mapa.
 function cabe(o,lado,d,y=o.y){let k=0;while(k<d&&valid(o.x+lado*min(d,k+16),y))k+=16;return min(d,k)}
 // Encostado na parede: parado, passa para o lado que tem mais espaço; andando, só encurta. Num vão de porta, espera na linha de baixo.
 function lugar(q,andando){
  const o=q.o,d=LONGE(q.id)[andando?1:0];let k=cabe(o,q.lado,d);
  if(!andando&&k<d){const j=cabe(o,-q.lado,d);if(j>k){q.lado=-q.lado;k=j}}
  q.baixo=0;if(!andando&&k<44&&valid(o.x,o.y+32)){const a=cabe(o,q.lado,d,o.y+32),b=cabe(o,-q.lado,d,o.y+32);if(max(a,b)>k){if(b>a)q.lado=-q.lado;k=max(a,b);q.baixo=32}}
  return q.lado*k
 }
 function anda(q,dt){
  const o=q.o,andando=o.moving,dir=o.flip?-1:1;if(andando)q.lado=-dir;const fica=lugar(q,andando);
  // Mudou de trecho, viajou ou ficou longe demais: aparece ao lado, sem atravessar o mapa.
  if(hypot(o.x-q.x,o.y-q.y)>230){q.x=o.x+fica;q.y=o.y;q.vx=q.vy=0}
  if(petsKit[q.id].voa){
   const R=RITMO[q.id]||1;
   const w=worldTime+(q.fase||0),ax=o.x+fica+sin(w*.9)*4,ay=o.y+q.baixo,al=36+sin(w*1.7)*3+(q.anim==='susto'?9:0);
   const k=5.5,c=2*k*.8;q.vx+=((ax-q.x)*k*k-q.vx*c)*dt;q.vy+=((ay-q.y)*k*k-q.vy*c)*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.alt=lento(q.alt,al,4,dt);
   const v=abs(q.vx);if(v>24)q.flip=q.vx<0;else if(!andando&&v<9)q.flip=!!o.flip;
   // Asa: desce depressa e sobe devagar. Embalada, plana um instante com a asa aberta de vez em quando.
   const desce=q.f>=0&&q.f<4,plana=v>70&&q.f>2.3&&q.f<2.9&&floor(w/2.4)%2===0;
   q.f=(q.f+dt*R*(SEMPRE.has(q.id)?9:q.anim==='pena'||q.anim==='susto'?17:plana?1.6:v>40?12:desce?11.5:7.6))%8;
   if(q.anim&&worldTime-q.t0>.62)q.anim=null
  }else{
   const dx=o.x+fica-q.x,longe=andando||abs(dx)>14,firme=q.anim==='late'||!!q.anim&&!andando;
   const quer=firme?0:longe?max(-210,min(210,dx*5)):0;q.vx=lento(q.vx,abs(quer)<7?0:quer,longe?9:7,dt);q.x+=q.vx*dt;
   const dy=o.y+q.baixo-q.y;q.y+=max(-105*dt,min(105*dt,dy*min(1,dt*7)));
   const v=hypot(q.vx,dy*3);q.v=v;if(abs(q.vx)>12)q.flip=q.vx<0;else if(v<12&&!firme)q.flip=!!o.flip;
   q.quieto=v<12?q.quieto+dt:0;q.f+=v>=12?dt*max(9,v/(v>62?5.6:4.2)):dt*7;
   if(q.anim&&worldTime-q.t0>(petsKit[q.id].anims[q.anim]?.n||0)/q.fps)q.anim=null
  }
 }
 // Quem troca de cor com o dono tem as mesmas folhas com _m, para herói que bate com magia.
 const daMagia=classe=>!window.RPCombate.fisico(window.RPCombate.papel(classe).elemento||'physical'),cor=(K,an,classe)=>K.anims[an+'_m']&&daMagia(classe)?an+'_m':an;
 function pinta(c,q){
  const K=petsKit[q.id],o=q.o,z=K.scale;let an,f,alt=0;
  if(K.voa){an=(worldTime+(q.fase||0))%3.7<.13?'voo_pisca':'voo';f=floor(q.f*2)%16;alt=q.alt}
  else if(q.anim){an=q.anim;f=min(K.anims[an].n-1,floor((worldTime-q.t0)*q.fps))}
  else{an=q.v>62?'corre':q.v>=12?'trote':q.quieto>4&&K.anims.senta?'senta':'parado';f=floor(q.f)%K.anims[an].n}
  an=cor(K,an,q.v0?q.v0.class_id:p.id);const im=folha(q.id,an);if(!im)return;const a=K.anims[an];
  // Anda preso ao pixel do herói, como a câmera: os dois viram o pixel juntos e o pet não treme.
  const x=round(o.x)+round(q.x-o.x),y=round(o.y)+round(q.y-o.y)-1;
  ellipse(c,x,y+1,K.voa?8:12,K.voa?3:4,K.voa?'#242b2240':'#242b2260');
  c.save();c.translate(x,y-round(alt));if(q.flip)c.scale(-1,1);
  c.drawImage(im,f*a.w,0,a.w,a.h,round((a.dx-K.ax)*z),round((a.dy-K.foot)*z),round(a.w*z),round(a.h*z));c.restore()
 }
 // ── Penas: saem da ponta da asa e caem balançando até o dono ──
 let penas=[];
 function solta(q,vale){toca(q,'pena',16);q.f=6;penas.push({q,o:q.o,x:q.x+(q.flip?14:-14),y:q.y-q.alt-14,em:worldTime+.2,dura:.95,vale,fase:Math.random()*2})}
 function cura(pc,cor){const v=min(p.maxhp-p.hp,RPMales.cura(Math.ceil(p.maxhp*pc/100)));if(v>0){p.hp+=v;float(p.x,p.y-45,'+'+v,cor||'#a5f28f')}}
 function chega(n){if(n.vale&&p===n.o&&!p.dead)cura(n.vale);burst(n.o.x,n.o.y-20,'#ffc825',7)}
 const onde=(n,u)=>{const e=u*u*(3-2*u),s=sin(u*Math.PI*3+n.fase)*(1-u);return [n.x+(n.o.x-n.x)*e+s*11,n.y+(n.o.y-22-n.y)*e-sin(u*Math.PI)*8,s]};
 function pintaPenas(c){const im=penas.length&&folha('fenix','pena');if(im)for(const n of penas){const u=(worldTime-n.em)/n.dura;if(u<0||u>=1)continue;const [x,y]=onde(n,u),f=floor(u*12+n.fase)%8;
  c.drawImage(im,f*16,0,16,16,round(x-10),round(y-10),21,21)}}
 // ── Efeitos de vida: só contra monstros ──
 const pula=(q,an)=>toca(q,petsKit[q.id].voa?'susto':petsKit[q.id].anims[an]?an:'salto',an==='late'?15:14),avisa=()=>window.RPWorld?.canalPet?.(meu.id,1);
 function abateu(m){
  const e=meu&&ef();if(!e||p.dead||m.cfg?.dev||tileDistance(m,p)>10)return;
  if(e.cura){if(p.hp>=p.maxhp||!livreEm('cura',e.espera))return;if(meu.id==='fenix')solta(meu,e.cura);else{pula(meu,'salto');cura(e.cura)}avisa()}
  else if((e.ouro||e.drop||e.xp||e.espolio||e.manaabate||e.xpparty||e.elite)&&livreEm('festa',7))pula(meu,'salto');
  if(e.manaabate)ganha(p,'mp',p.maxmp*e.manaabate/100)
 }
 // Golpe que chega: nulo quando o pet faz o herói esquivar; senão, o que sobra depois da redução e do latido.
 function protege(n,m){
  const e=meu&&m?.cfg&&ef();if(!e)return n;
  if(e.esquiva&&Math.random()*100<e.esquiva){float(p.x,p.y-45,'Esquivou','#b9e87e');pula(meu,'salto');return null}
  if(atual().id==='leao'&&meu.id==='leao'&&atual().fim>tempo())n*=.8;
  if(e.reducao)n*=1-e.reducao/100;
  if(e.perto&&!(m.cfg.range>2)||e.longe&&m.cfg.range>2)n*=1-(e.perto||e.longe)/100;
  if(e.aperto&&100*p.hp/p.maxhp<e.aperto_em)n*=1-e.aperto/100;
  if(e.corta&&livreEm('corta',e.espera_corta)){
   meu.flip=m.x<meu.x;pula(meu,'late');meu.t0-=.2;// já firme no chão: o latido sai na hora do golpe
   window.RPArte?.toca?.('aco-escudo',p.x,p.y,{flip:m.x<p.x,ate:.3,alfa:.8});avisa();n*=1-e.corta/100
  }
  return n
 }
 // Escudo: tira do dano já calculado. Devolve quanto passa (0: nada).
 function recebe(val,m){
  if(meu&&m?.cfg&&!m.cfg.dev)val=escudo20(val)
  if(val<=0)return 0
  const e=meu&&m?.cfg&&ef();if(!e?.escudo||p.dead||!livreEm('escudo',e.espera_escudo))return val;
  const c=min(val,Math.ceil(p.maxhp*e.escudo/100));pula(meu,'salto');window.RPArte?.toca?.('aco-escudo',p.x,p.y,{flip:m.x<p.x,ate:.3,alfa:.8});float(p.x,p.y-52,'Escudo '+c,'#a9cdf2');avisa();if(val>=c&&!m.cfg.dev&&pronto20('touro'))ativar('touro');return val-c
 }
 // Ressuscitar: a hora da próxima vez fica guardada por herói, então recarregar a página não zera.
 const kRenasce=()=>'rp-pet-renasce:'+p.id;
 function renasceEm(){try{return max(0,(+localStorage.getItem(kRenasce())||0)-Date.now())/1000}catch{return 0}}
 function salva(m){
  const e=meu&&m?.cfg&&ef();if(!e?.ressuscita||p.dead||renasceEm()>0)return false;
  try{localStorage.setItem(kRenasce(),Date.now()+e.espera_ressuscita*1000)}catch{}
  p.hp=Math.ceil(p.maxhp*e.ressuscita/100);p.immune=worldTime+2;meu.x=p.x;meu.y=p.y;toca(meu,'pena',16);
  window.RPArte?.toca?.('pyro-estouro',p.x,p.y,{});for(const c of ['#ffc825','#ff5000','#ffeb57'])burst(p.x,p.y-22,c,12);
  float(p.x,p.y-60,'Renasceu!','#ffd765');notify(LISTA[meu.id].nome+' trouxe você de volta. Próxima vez em '+e.espera_ressuscita/60+' min.');log('A '+LISTA[meu.id].nome+' trouxe você de volta com '+p.hp+' de vida.','good');avisa();return true
 }
 // ── Aliados da party ──
 function avisoDeAliado(v,id,agiu){
  let q=outros.get(v.id);if(!Object.hasOwn(LISTA,id)){outros.delete(v.id);return}
  if(!q||q.id!==id){q=novo(id,{x:v.rx,y:v.ry,flip:v.flip});q.v0=v;q.fase=1+outros.size*1.3;outros.set(v.id,q)}
  q.visto=performance.now();if(agiu){if(id==='fenix')solta(q,0);else pula(q,id==='cerbero'?'late':'salto')}
 }
 const velho=update;update=function(dt){const vida=p?.hp;velho(dt);if(!p)return;recarrega();regenera(dt);cura20();
  const id=escolhido();if(dono!==p||(meu?.id||null)!==id){const velhoPet=meu;dono=p;meu=id?novo(id,p):null;if(velhoPet||meu){window.rupteryaRPG?.recalculate?.();conta(true)}}
  conta();
  if(meu){if(p.hp<vida&&!meu.anim&&worldTime>(meu.sustoAte||0)&&!p.dead){meu.sustoAte=worldTime+2.5;petsKit[meu.id].voa?toca(meu,'susto',13):toca(meu,'salto',14)}anda(meu,dt)}
  if(outros.size){const perto=new Map((window.RPWorld?.pares?.()||[]).map(v=>[v.id,v]));
   for(const [k,q] of outros){const v=perto.get(k);if(!v||performance.now()-q.visto>25000){outros.delete(k);continue}Object.assign(q.o,{x:v.rx,y:v.ry,flip:v.flip,moving:v.walking});anda(q,dt)}}
  if(penas.length)penas=penas.filter(n=>{if(worldTime<n.em+n.dura)return true;chega(n);return false})
 };
 // Atrás de todo mundo que luta. As penas, que são recado para o dono, passam na frente.
 function desenha(c){if(meu&&!p.dead)pinta(c,meu);for(const q of outros.values())if(inView(q.x-40,q.y-90,80,100))pinta(c,q)}
 // ── Coleção ──
 // Pedidos ao servidor; a coleção nova volta no herói (p.pets). Fora do mundo online, a escolha é só deste computador.
 let pedindo=false;
 async function pede(op,dados,bom){
  if(pedindo)return;pedindo=true;pinta1();
  try{const r=await window.RPWorld.doing(op,dados);const t=r.erro?Armory.problem(r.erro):bom;notify(t);if(!r.erro)log(t,'good')}
  catch(e){notify(e.message==='invalid_operation'?'Os pets ainda não chegaram a este servidor.':'Sem resposta do servidor. Tente de novo.')}
  finally{pedindo=false;pinta1();Armory.refresh?.(true)}
 }
 const adota=(posicao,item)=>pede('pet_adotar',{posicao,item},LISTA[item.slice(4)].nome+' agora é seu pet.');
 function escolhe(id){
  if(!livre())return pede('pet_chamar',{pet:id||null},id?LISTA[id].nome+' está com você.':'Pet descansando.');
  try{localStorage.setItem(guarda(),id||'')}catch{}pinta1();Armory.refresh?.(true)
 }
 const E=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e},B=(x,f,c)=>{const b=E('button',x,c);b.type='button';b.onclick=f;return b};
 let janela;const pinta1=()=>{if(janela?.open)abre()};
 function abre(){
  let d=janela;if(!d){d=janela=document.createElement('dialog');d.id='rp-pets';d.className='gd-win';d.setAttribute('aria-label','Pets');document.body.append(d);window.RPPassa?.liga(d,{dentro:true});d.addEventListener('keydown',e=>e.stopPropagation())}
  const rolagem=d.querySelector('.gd-corpo')?.scrollTop||0,topo=E('header'),x=B('×',()=>d.close());x.dataset.fechar='';x.setAttribute('aria-label','Fechar');
  const meus=colecao(),on=escolhido(),total=Object.keys(LISTA).filter(id=>!LISTA[id].missao||meus.includes(id)).length;topo.append(E('b','Pets · '+(livre()?total:meus.length+' de '+total)),x);
  const corpo=E('div',null,'gd-corpo'),s=E('section');corpo.append(s);
  s.append(E('p','O pet ativo recebe 1 XP por minuto de combate. O progresso fica com o personagem por espécie, mesmo ao guardar ou vender.'))
  if(livre())s.append(E('p','Aqui fora do mundo online, todos estão livres para experimentar.'));
  else if(!meus.length)s.append(E('p','Os pets caem de monstros, de chefes e do Baú do Premier. Quando um cair, toque nele na mochila e em Adotar.'));
  const ordem=Object.keys(LISTA).sort((a,b)=>(b===on)-(a===on)||meus.includes(b)-meus.includes(a)||LISTA[a].rank-LISTA[b].rank);
  for(const id of ordem){
   const L=LISTA[id],tenho=meus.includes(id),l=E('div',null,'gd-linha rp-pet-linha'+(tenho?'':' rp-pet-falta')),t=E('span'),n=E('b',L.nome);n.style.color=COR[L.rank];
   const pontos=xp(id),lv=nv(pontos),esp=cfg.especiais[id]
   n.textContent+=' · Nv. '+lv
   t.append(n)
   if(tenho){
    const cheio=lv===20,meta=cheio?limite(20):limite(lv+1)-limite(lv),feito=cheio?meta:Math.max(0,pontos-limite(lv))
    const xpPet=E('div',null,'rp-pet-xp'),texto=E('small'),barra=E('progress')
    const falta=cheio?'Nível máximo':(meta-feito===1?'Falta 1 XP':'Faltam '+(meta-feito)+' XP')+' até o nível '+(lv+1)
    texto.append(E('b',feito+' / '+meta+' XP'),E('span',falta,'rp-xp-falta'))
    barra.max=meta;barra.value=feito;barra.setAttribute('aria-label','Experiência de '+L.nome)
    barra.setAttribute('aria-valuetext',feito+' de '+meta+' XP. '+falta)
    xpPet.append(barra,texto);t.append(xpPet)
   }
   t.append(E('em',NOME[L.rank]+' · '+L.passiva));for(const [,v,x] of RPPetsDados.linhas(id)){const k=E('small');k.append(E('b',v),' '+x);t.append(k)}
   t.append(E('small',L.missao||L.loja?RPPetsDados.origem(id):(tenho&&!livre()?'Também cai em: ':'Cai em: ')+RPPetsDados.quedas(id).join(' ou '),'rp-pet-onde'));
   if(esp){const info=E('small',(lv===20?'Ativa':'Nv. 20')+' · '+esp[0]+' · '+esp[1]+' CD '+esp[2]+' s · PvE');info.style.color=lv===20?'#ffda85':'#baadd1';t.append(info)}
   const atos=E('div',null,'rp-pet-atos');
   if(tenho){const b=B(on===id?'Com você':'Chamar',()=>escolhe(id),on===id?'':'gd-ok');b.disabled=on===id||pedindo||p.level<NIVEL(id)&&!livre();atos.append(b);
    if(!livre()&&!L.missao){const g=B('Pôr na mochila',()=>pede('pet_guardar',{pet:id},L.nome+' voltou para a mochila.'));g.title='Na mochila, ele pode ser vendido no Mercado';g.disabled=pedindo;atos.append(g)}
    const falta=on===id&&L.ef.ressuscita&&renasceEm();if(falta>0)atos.append(E('small','Renasce de novo em '+Math.ceil(falta/60)+' min'))}
   l.append(retrato(id),t,atos);s.append(l)
  }
  const f=B('Ficar sem pet',()=>escolhe(''));f.disabled=!on||pedindo;s.append(f);
  d.replaceChildren(topo,corpo);if(!d.open)d.showModal();corpo.scrollTop=rolagem
 }
 // Retrato vivo: o pet inteiro, parado ou voando, no pixel da folha. `lado`: tamanho da tela em pixels do desenho.
 const vivos=new Set();
 function retrato(id,lado=56){const c=document.createElement('canvas');c.width=c.height=lado;c.className='rp-pet-foto';c.dataset.pet=id;vivos.add(c);desenhaRetrato(c,0);return c}
 function desenhaRetrato(c,t){
  const id=c.dataset.pet,K=petsKit[id],an=cor(K,K.voa?'voo':'parado',p?.id),a=K.anims[an],im=folha(id,an);if(!im)return;
  const f=floor(t*(K.voa?17*(RITMO[id]||1):7))%a.n;if(c.f===f)return;c.f=f;const g=c.getContext('2d'),L=c.width;g.clearRect(0,0,L,L);
  // Cabe inteiro: no meio. Não cabe (ícone da mochila): fica o lado da cabeça.
  g.drawImage(im,f*a.w,0,a.w,a.h,a.w>L?L-a.w:floor((L-a.w)/2),a.h>L?0:floor((L-a.h)/2),a.w,a.h)
 }
 setInterval(()=>{const t=performance.now()/1000;for(const c of vivos){if(!c.isConnected){if(c.visto||t-(c.nasceu??=t)>20)vivos.delete(c);continue}c.visto=1;if(!document.hidden)desenhaRetrato(c,t)}},55);
 // Ícone do item na mochila, no Mercado e no Catálogo.
 function icone(out,id){if(!petsKit[id])return null;out.style.backgroundImage='none';if(id==='trex'){const o=new Image(32,32);o.src=window.RPDinos.ovo;o.alt='';o.style.imageRendering='pixelated';out.append(o);return out}out.classList.add('rp-pet-icone');out.append(retrato(id,32));return out}
 // Botão do inventário, embaixo do Poder (armory.js → drawPaper).
 function botao(){const id=escolhido(),b=document.createElement('button');b.type='button';b.id='kt-pet';b.className='kt-cell';b.title=id?LISTA[id].nome+' · '+LISTA[id].passiva+': '+RPPetsDados.texto(id):'Ver os pets';
  if(id)b.append(retrato(id,36));b.append(Object.assign(document.createElement('span'),{textContent:id?LISTA[id].nome:'Pets'}));b.onclick=abre;return b}
 // Com #pets no endereço da prévia, a janela abre já na tela de entrada, sem entrar na conta.
 if(location.hash==='#pets')setTimeout(()=>{if(p&&livre())abre()},2500);
 return {LISTA,xp,impacto,relogio,aviso20,ritmo20,pacote20,atualizar:pinta1,desenha,pintaPenas,abateu,protege,recebe,salva,aplicar,golpe,chao,males,pocao,custo,espacos,volta,cofre,avisoDeAliado,botao,icone,abre,escolhe,adota,retrato,tem,colecao,estado:()=>({meu,outros,penas,pronto})}
})();
// Abate confirmado pelo servidor (rpClaim) ou, fora do online, contado aqui.
{const pago=rpClaim;rpClaim=function(m,r){pago(m,r);RPPets.abateu(m);if(r?.cofre)RPPets.cofre(r.cofre)};
 const bate=damageMob;damageMob=function(m,n){const vivo=m&&!m.dead;bate(m,n);if(vivo&&m.dead&&!window.RPWorld?.live())RPPets.abateu(m)};
 const apanha=damagePlayer;damagePlayer=function(n,m){if(p.dead||Frontier.sheltered(p)||worldTime<(p.immune||0))return;n=RPPets.protege(n,m);if(n!==null){const antes=p.hp;apanha(n,m);RPPets.impacto(antes,m)}}}
