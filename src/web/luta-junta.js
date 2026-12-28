// Luta junta (pedido do dono, 23/12/2026): o golpe do monstro, a habilidade do chefe e a do aliado acontecem na tela de todos os jogadores por
// perto, com o mesmo desenho, quase na mesma hora, e cada um leva o próprio dano.
// Cada monstro é movido pela tela de um jogador só (o servidor escolhe: olimpo_spawns.owner_id na caçada e na dungeon, boss_rooms.driver na sala
// de chefe). Quem move escolhe o alvo entre todos e avisa cada golpe. Nas outras telas o monstro é uma cópia: anda pelas mesmas casas e repete
// o golpe inteiro, já descontado o tempo que o aviso levou para chegar.
// Lance: [número, instante, tipo, ...]. O servidor confere e repassa (servidor/luta-junta.sql). Em party ele vai também pelo canal ao vivo
// (ao-vivo.js), que chega antes: o golpe já aparece, e o dano espera o servidor confirmar que veio de quem controla o monstro (fere).
//   h: tecla, monstro mirado, de onde saiu (x, y), lugar mirado (x, y), direção (dx, dy) e, na cura da Clériga, o aliado que ela escolheu
//   m: monstro, geração, forma (0 golpe, 1 habilidade), sequência ou índice da habilidade, casa de origem, casa mirada, ms até sair, ms de voo, marcas, quem levou a mira,
//      e, no golpe de chefe que mira mais de um, as outras casas miradas ("x,y;x,y")
//   s: monstro, geração, estado (t atordoa, l prende, p provoca, s sangra), ms
//   d: passos dos meus monstros de teste (menu Dev), que o servidor não conhece: número, casa, até cinco por lance. Só para a party.
// Número do monstro: o da vaga na caçada; -1 na sala de chefe; harpia que nasceu na sala, -10 menos o número dela (chefes-mecanicas.js); monstro de teste, 500000 + o dele (ou 700000 + o dele, na cópia do aliado).
const RPLuta=window.RPLuta=(()=>{
'use strict';
const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),ms=s=>Math.round(s*1000),M=()=>window.RPWorld,vivo=()=>!!M()?.live?.();
const pares=()=>vivo()&&M().pares?.()||[],junto=()=>pares().length>0;
// Sala de chefe e arena da GvG ficam num andar que cada tela cria: as casas viajam contadas do começo dele.
const base=()=>{const z=p&&Frontier.huntAt(p);return z&&(z.key==='boss_room'||z.gvg)?z.base:0};

// ───── Os outros jogadores, como alvo de monstro ─────
let quadro=-1,lista=[];
// x, y: onde ele aparece na tela. gx, gy: a última casa que o servidor mandou, que é a mais nova.
function vizinhos(){
 if(quadro===worldTime)return lista;
 quadro=worldTime;lista=[];
 for(const v of pares()){
  if(!novo(v))continue;// quem ainda está no jogo antigo não vê o golpe: monstro daqui não o escolhe
  const c=cell(v.x,v.y),a=v.corpo||={par:v,tracked:v,kind:'par'};
  a.id=v.class_id;a.x=v.rx;a.y=v.ry;a.gx=c.gx;a.gy=c.gy;a.flip=v.flip;a.dead=v.hp<=0||v.vp===0;
  if(!a.dead)lista.push(a)
 }
 return lista
}
const noMapaDele=(m,o)=>!m.cfg.front||Frontier.locate(o)?.id===m.cfg.zone;
const daqui=v=>M().daParty(v.id);// monstro de teste só existe na tela da party
const todos=m=>(p.dead?vizinhos():[p,...vizinhos()]).filter(o=>noMapaDele(m,o)&&(!m.cfg.dev||o===p||daqui(o.par)));
const soMeu=m=>m.cfg.echo&&!m.cfg.dev||m.passive;// Eco da caçada é pessoal
// Quem o monstro está enfrentando. Fica no mesmo alvo; troca se ele caiu ou saiu, se outro está bem mais perto, se foi provocado e, de vez em
// quando, para outro que também está ao alcance. Sozinho, é sempre o herói desta tela.
function alvo(m){
 if(!vizinhos().length||soMeu(m)){m.foe=null;return p}
 if(m.foeEm===worldTime)return m.foe||p;m.foeEm=worldTime;
 const l=todos(m);if(!l.length){m.foe=null;return p}
 let a=m.foe||p;const d=o=>tileDistance(m,o),alcance=m.cfg.range||1;
 if(worldTime<(m.tauntUntil||0)&&l.includes(m.taunter)){a=m.taunter;if(m.cfg.room)m.viraEm=Math.max(m.viraEm||0,m.tauntUntil+.5)}
 else if(m.cfg.room)a=daVez(m,l,a,alcance);
 else{
  let perto=l[0];for(const o of l)if(d(o)<d(perto))perto=o;
  if(!l.includes(a)||d(a)>d(perto)+(d(a)<=alcance?3:1))a=perto;
  else if(worldTime>=(m.viraEm||0)){
   m.viraEm=worldTime+4+Math.random()*4;const outros=l.filter(o=>o!==a&&d(o)<=Math.max(2,alcance));
   if(outros.length&&Math.random()<.45)a=outros[Math.floor(Math.random()*outros.length)]
  }
 }
 m.foe=a===p?null:a;return a
}
// Chefe de sala: enfrenta todos, não só quem abriu a sala ou está encostado (pedido do dono, 23/12/2026). A vez vai para quem está há mais tempo
// sem ser o alvo; quem acabou de entrar é o primeiro da fila. A vez de quem está longe só começa a contar quando o chefe chega nele: antes ele
// passava a luta correndo de um para o outro e batia três vezes mais em quem estava do lado dele. Quem foge o tempo todo prende o chefe por 7 s.
// Até onde o chefe enxerga na sala, que tem 40 casas de ponta a ponta: quem foi empurrado para longe (Vendaval) continua na fila.
const LONGE=24;
function daVez(m,l,a,alcance){
 const chegou=o=>tileDistance(m,o)<=Math.max(2,alcance);
 if(l.includes(a)&&worldTime<(m.viraEm||0)){if(m.correndo&&chegou(a)){m.correndo=false;m.viraEm=worldTime+3+Math.random()*1.5}return a}
 const perto=l.filter(o=>tileDistance(m,o)<=LONGE&&Frontier.sight(m,o)),q=(perto.length?perto:l).reduce((x,o)=>(o.mirado??-1)<(x.mirado??-1)?o:x);
 q.mirado=worldTime;m.correndo=!chegou(q);m.viraEm=worldTime+(m.correndo?7:4+Math.random()*2);return q
}
// Chefe: cada habilidade mira um jogador diferente, na vez de cada um. Na sala, a primeira vai para quem não está levando o golpe comum.
function alvoMagia(m){
 const q=alvo(m);if(!vizinhos().length||soMeu(m))return q;
 if(worldTime<(m.tauntUntil||0))return q;
 const l=todos(m).filter(o=>tileDistance(m,o)<=(m.cfg.room?LONGE:8)&&Frontier.sight(m,o));if(l.length<2)return l[0]||q;
 if(m.cfg.room){const f=l.sort((x,y)=>(x.magiado??-1)-(y.magiado??-1)||(x===q)-(y===q))[0];f.magiado=worldTime;return m.foeMagia=f}
 return m.foeMagia=l[(l.indexOf(m.foeMagia)+1)%l.length]
}

// ───── Saída ─────
let num=Math.floor(Date.now()/10)%1e10,saida=[],enviado=0,ouvi=0,calor=-1e9;
const ligado=()=>pares().some(novo);// o servidor já troca lances com alguém por perto (sem isso, tudo segue como no jogo antigo)
const quente=()=>performance.now()-calor<3000&&ligado();// alguém bateu há pouco: os pedidos vão mais juntos
function manda(tipo,...d){
 calor=performance.now();
 saida.push([++num,performance.now(),tipo,...d]);if(saida.length>60)saida.shift();
 M().canal?.(num,tipo,...d);M().adianta?.()
}
// Vai junto com o pedido. Fica guardado até a resposta chegar (entregue); depois de 2,6 s não interessa mais a ninguém.
function pacote(){
 const t=performance.now();saida=saida.filter(e=>t-e[1]<2600);const l=saida.slice(0,40);enviado=l.length?l[l.length-1][0]:0;
 return {ouvi,vp:p?p.dead?0:Math.max(1,Math.ceil(100*p.hp/p.maxhp)):100,...(l.length?{lances:l.map(([n,a,...r])=>[n,Math.round(t-a),...r])}:{})}
}
function entregue(){if(enviado)saida=saida.filter(e=>e[0]>enviado);enviado=0}
const numero=m=>m.cfg?.peca?m.cfg.peca==='harpia'?-10-m.num:null:m.cfg?.room?-1:m.cfg?.dev?m.devDono?700000-m.devU:500000-m.index:m.cfg?.echo||!Number.isInteger(m.index)||m.index<0||m.index>=500000?null:m.index;
const acha=(v,i)=>i===-1?Salas.boss():i<=-10?RPMecanicas.bicho(-10-i):i>=500000?M().monstroDe(v,i):M().monstro(i);
const velho=(m,i,ger)=>i>=0&&i<500000&&ger!==(m.wGeneration||0);
// Golpe ou habilidade que um monstro meu acabou de começar.
function anuncia(m,forma,seq,o,at,vento,voo,marcas,quem,outros){
 if(!junto()||m.cfg.dev&&!pares().some(daqui))return;const i=numero(m);if(i==null)return;const b=base();
 manda('m',i,m.wGeneration||0,forma,seq,o.gx,o.gy-b,at.gx,at.gy-b,ms(vento),ms(voo),marcas,quem?.par?quem.par.id:M().eu(),...(outros?.length?[outros.map(q=>q.gx+','+(q.gy-b)).join(';')]:[]))
}
// Ataque ou habilidade do meu herói. Quem conjura deixa em p.mira o lugar exato (arts.js, game.js e viking-fx.js).
function heroi(k,monstro){
 if(!junto())return;
 const g=p.mira?.k===k&&worldTime-p.mira.t<.6?p.mira:null,u=p.alvoGolpe,m=u&&u.ate>worldTime?u.m:target&&!target.dead?target:null,y0=base()*32;
 const o=g?.o||p,at=g?g.at:m?{x:m.x,y:m.y}:null,d=g?.d||(m?dir8(m.x-p.x,m.y-p.y):p.facing)||{dx:p.flip?-1:1,dy:0},c=v=>Math.round(v*100)/100;
 manda('h',k,monstro??null,Math.round(o.x),Math.round(o.y-y0),at?Math.round(at.x):null,at?Math.round(at.y-y0):null,c(d.dx||0),c(d.dy||0),...(p.id==='clerig'&&p.cura?.k===k&&worldTime-p.cura.t<.6?[p.cura.id]:[]))
}
// Atordoar (t), prender (l) e provocar (p) valem para quem controla o monstro e aparecem para todos.
function estado(m,k,seg){if(!junto()||!m)return;const i=numero(m);if(i!=null&&seg>0)manda('s',i,m.wGeneration||0,k,ms(seg))}

// ───── Chegada ─────
// Por jogador: número do lance → registro. canal: chegou só pelo canal da party, o servidor ainda não confirmou.
const vistos=new Map();
function recebe(r){
 if(!r||!Array.isArray(r.luta))return;
 for(const [id,vp,lances] of r.luta){
  const v=M().par(id);if(!v)continue;
  v.vp=vp;v.lutaEm=performance.now();
  for(const [,n,t0,tipo,...d] of lances||[])entra(v,n,t0,tipo,d,false)
 }
 if(r.agora>ouvi)ouvi=r.agora;
 confere()
}
// Lances que chegaram pelo canal e esperam o servidor: o pedido que os confirma precisa voltar antes de o golpe cair (M().cobra).
let espera=[];
function confere(){
 if(!espera.length)return;const t=performance.now();espera=espera.filter(e=>e.r.canal&&t<e.cai+1500);
 if(espera.length)M().cobra?.(Math.max(60,Math.min(...espera.map(e=>e.cai))-130-t))
}
// Do canal ao vivo da party (ao-vivo.js).
function canal(v,t0,n,tipo,d){v.lutaEm=performance.now();entra(v,n,t0,tipo,d,true)}
function entra(v,n,t0,tipo,d,pelo){
 let ja=vistos.get(v.id);if(!ja)vistos.set(v.id,ja=new Map());
 const antes=ja.get(n);
 if(antes){
  // Segunda via. Se a primeira veio pelo canal, agora o servidor confirmou: o dano que esperava sai, e a cura da Clériga vale.
  if(!pelo&&antes.canal){antes.canal=false;for(const e of antes.espera||[])if(worldTime<e.ate&&onde()===e.onde)e.fn();antes.espera=null;if(tipo==='h')cura(v,d)}
  return
 }
 const r={canal:pelo,espera:null};ja.set(n,r);if(ja.size>400)ja.delete(ja.keys().next().value);calor=performance.now();
 const idade=lim((M().relogio()-t0)/1000,0,9);
 // Golpe de monstro: cai daqui a vento + voo. Cura da Clériga: só vale confirmada, então quanto antes.
 if(pelo&&(tipo==='m'||tipo==='h'&&v.class_id==='clerig'&&'erf'.includes(d[0]))){espera.push({r,cai:performance.now()+(tipo==='m'?lim((+d[8]||0)+(+d[9]||0),0,4000)-idade*1000:200)});confere()}
 // Com o jogo parado numa janela (mapa, loja) o relógio daqui não anda: o golpe de agora não pode ficar guardado para depois.
 try{if(tipo==='h'){if(idade<1.3)dele(v,t0,n,d);if(!pelo)cura(v,d)}else if(paused)return;else if(tipo==='m')repete(v,idade,d,r);else if(tipo==='s')recebeEstado(v,idade,d);else if(tipo==='d')passosDeTeste(v,d)}catch(x){if(erros++<3)console.warn('Lance ignorado',x)}
}
// Dano de um golpe repetido. Pelo canal, só depois da confirmação do servidor, que chega logo atrás; sem ela, não vale. Com a internet
// travando ela demora: o dano espera enquanto o servidor ainda guarda o lance (2,5 s), em vez de se perder.
const onde=()=>p&&Frontier.huntAt(p)?.key;
function fere(h,fn){const r=h.prova;if(!r?.canal)return fn();(r.espera||=[]).push({fn,ate:worldTime+2.4,onde:onde()})}
let erros=0;
const novo=v=>performance.now()-(v.lutaEm??-1e9)<6000;// este jogador já manda os lances: o gesto antigo dele não toca de novo
// Golpe do aliado: entra na fila dele, que toca na hora em que ele aparece fazendo (world-online.js → glide).
function dele(v,t0,n,[k,monstro,ox,oy,tx,ty,dx,dy,aliado]){
 if(!['a','q','e','r','f'].includes(k))return;const y0=base()*32,num=x=>Number.isFinite(x);
 const g={id:'l'+n,k,...(Number.isInteger(monstro)?{alvo:monstro}:{}),...(num(dx)&&num(dy)?{dx:lim(dx,-1,1),dy:lim(dy,-1,1)}:{}),
  ...(typeof aliado==='string'?{cura:aliado}:{}),...(num(ox)&&num(oy)?{de:{x:ox,y:oy+y0}}:{}),...(num(tx)&&num(ty)?{mira:{x:tx,y:ty+y0}}:{})};
 v.cues.push({t:t0,gesture:g});v.cues.sort((a,b)=>a.t-b.t);if(v.cues.length>80)v.cues.shift();
 if(v.class_id==='mage'&&k==='f'&&g.mira)fendas.push({...cell(g.mira.x,g.mira.y),x:g.mira.x,y:g.mira.y,next:worldTime+.2,end:worldTime+(window.RPMagos?.rules.mage.f.vida||2)})
}
const cura=(v,[k,,,,,,,,alvo])=>{if(['e','r','f'].includes(k))window.RPClerig?.receive({...v,x:v.rx,y:v.ry,gesture:{k,alvo}},M().daParty(v.id))};
// A fenda do Mago de outro jogador puxa os monstros que esta tela controla. adiados: golpes de cópia esperando a vez.
let fendas=[],adiados=[];
function repete(v,idade,d,prova,chegou){
 const [i,ger,forma,seq,ox,oy,tx,ty,vento,voo,marcas,quem,mais]=d;
 const m=acha(v,i);if(!m||m.dead||m.cfg.room&&RPMecanicas.ocupado(m)||!M().mirror(m)||velho(m,i,ger))return;
 const total=(vento+voo)/1000;if(!(total>=.05&&total<=4)||idade>total+1.3||![ox,oy,tx,ty].every(Number.isInteger))return;
 // Uma cópia não bate mais rápido do que o monstro de verdade bate. Dois avisos que chegaram juntos (a internet travou) saem um depois do outro.
 if(worldTime<(m.repeteEm||0)){
  const falta=m.repeteEm-worldTime+.01;if(adiados.filter(x=>x.m===m).length<2)adiados.push({m,em:worldTime+falta,fn:()=>repete(v,idade+falta,d,prova)});return
 }
 m.repeteEm=worldTime+Math.min(.5,total*.6);
 const b=base(),o=center(ox,oy+b),at=center(tx,ty+b);
 if(!walkable(o.gx,o.gy)||tileDistance(o,at)>14)return;
 // O monstro bate parado. A cópia que ainda está a caminho anda até a casa de onde o golpe saiu, só um pouco mais depressa que o passo dela, e
 // levanta a arma ao chegar; o começo do golpe encolhe para compensar.
 const falta=Math.hypot(o.x-m.x,o.y-m.y);
 if(forma!==1&&falta>3&&falta<=190&&!chegou){
  const w=lim(falta/(Math.max(60,m.cfg.speed?ligeiro(m):90)*1.45),.03,.4);
  m.fila=[];m.gx=o.gx;m.gy=o.gy;m.step={fx:m.x,fy:m.y,fgx:o.gx,fgy:o.gy,tx:o.x,ty:o.y,elapsed:0,duration:w};m.moving=true;m.vaiBater=worldTime+w+.05;m.golpeVisto=worldTime;m.aggro=true;
  if(!m.bite&&!m.wind)face(m,o.x-m.x,o.y-m.y);
  adiados.push({m,em:worldTime+w,fn:()=>{m.repeteEm=0;repete(v,idade+w,d,prova,true)}});return
 }
 // Habilidade de chefe: a área já aparece no chão, então a cópia corre para o lugar dela.
 if(tileDistance(m,o)>1){
  const d=falta;m.fila=[];
  if(d>190)place(m,o.gx,o.gy);else{m.gx=o.gx;m.gy=o.gy;m.step={fx:m.x,fy:m.y,fgx:o.gx,fgy:o.gy,tx:o.x,ty:o.y,elapsed:0,duration:lim(d/440,.04,.14)};m.moving=true}
 }
 // O golpe acaba junto nas duas telas. Só quando o aviso demorou demais ele acaba um pouco depois aqui, para dar para ver e desviar.
 const dur=Math.max(total-idade,total*.68),corta=total-dur,a=quem===M().eu()?p:M().par(quem)?.corpo;
 m.golpeVisto=worldTime;m.aggro=true;
 const outros=typeof mais==='string'?mais.split(';').map(q=>q.split(',').map(Number)).filter(q=>q.every(Number.isInteger)).slice(0,4).map(([x,y])=>center(x,y+b)):[];
 if(forma===1&&Frontier.repeteMagia(m,seq,o,at,dur,corta,marcas&1,outros))m.wind.prova=prova;
 else if(forma!==1)RPCombat.repeteGolpe(m,{prova,seq,o,at,vento:vento/1000,voo:voo/1000,corta,big:!!(marcas&1),laser:!!(marcas&2),quem:a||p,longe:!a})
}
function recebeEstado(v,idade,[i,ger,k,dur]){
 const m=acha(v,i);if(!m||m.dead||velho(m,i,ger))return;
 const resta=lim(dur/1000,0,6)-idade;if(!(resta>.04))return;const meu=!M().mirror(m);
 if(k==='t'){m.stun=Math.max(m.stun||0,worldTime+resta);m.bite=m.wind=null;m.pendingHit=0;if(meu){m.actionEnd=worldTime;m.route=[];m.nextPath=m.stun}}
 else if(k==='s')window.RPArte?.viking?.sangra(m,resta);
 else if(k==='l')m.lentoAte=Math.max(m.lentoAte||0,worldTime+resta);
 else if(k==='p'&&v.corpo){
  m.taunter=v.corpo;m.tauntUntil=worldTime+resta;RPArte.alerta(m,0);
  if(meu){m.aggro=true;m.nextPath=0;m.route=[];m.wind=m.bite=null;m.pendingHit=0;m.actionEnd=worldTime}
 }
}

// ───── A cópia de um monstro que outra tela controla ─────
// Anda pelas mesmas casas, na velocidade dele. Se ficou para trás, apressa; se está longe demais, aparece no lugar.
function segue(m,x,y){
 if(m.viajaAte>worldTime||m.cfg.room&&RPMecanicas.ocupado(m))return;// no meio de uma corrida do golpe, ou da mecânica, o lugar já é o mesmo em toda tela
 const c=cell(x,y),f=m.fila||=[],fim=f.length?f[f.length-1]:m;
 if(fim.gx===c.gx&&fim.gy===c.gy)return;
 if(m.bite&&m.gx===c.gx&&m.gy===c.gy){f.length=0;return}
 if(Math.hypot(m.x-x,m.y-y)>190){place(m,c.gx,c.gy);f.length=0;return}
 const gap=lim(worldTime-(m.mudou??worldTime-.3),.08,.8);m.mudou=worldTime;
 // Batendo, ou andando até o lugar do golpe: guarda só o último lugar, para depois. Um aviso atrasado não puxa a cópia para trás.
 if(m.bite||m.vaiBater>worldTime){f.length=0;if(m.gx!==c.gx||m.gy!==c.gy)f.push({gx:c.gx,gy:c.gy,gap});return}
 f.push({gx:c.gx,gy:c.gy,gap});if(f.length>3)f.splice(0,f.length-3);if(!m.step)anda(m)
}
function anda(m){
 const q=m.fila.shift(),a=center(q.gx,q.gy),dx=a.x-m.x,dy=a.y-m.y,d=Math.hypot(dx,dy);if(d<1)return;
 const nat=d/Math.max(40,m.cfg.speed?ligeiro(m):90);if(!m.bite&&!m.wind)face(m,dx,dy);
 m.gx=q.gx;m.gy=q.gy;m.moving=true;
 m.step={fx:m.x,fy:m.y,fgx:q.gx,fgy:q.gy,tx:a.x,ty:a.y,elapsed:0,duration:lim(Math.min(Math.max(nat,q.gap*.92),nat*2.4)/(1+.3*m.fila.length),.07,.8)};
 if(m.bateu>worldTime-1&&!m.bite&&!m.wind&&m.actionEnd>worldTime&&/^attack/.test(m.action||''))m.actionEnd=worldTime
}
// Deixou de ser meu: o golpe que os outros já viram começar termina; o que só eu vi some.
function vira(m){
 for(const k of ['bite','wind'])if(m[k]&&!m[k].copia){if(m[k].dito)m[k].copia=true;else m[k]=null}
 m.pendingHit=0;m.returning=false;m.aggro=worldTime-(m.golpeVisto??-9)<4
}
// Por quadro, no lugar do pensamento do monstro (game.js → update).
function copia(m){
 if(m.dead)return;
 if(!m.step&&m.fila?.length&&!m.bite&&!(m.bateu>worldTime-.16))anda(m);
 if(m.cfg.room&&RPMecanicas.segura(m))return;
 if(m.stun>worldTime){m.bite=m.wind=null;return}
 if(m.aggro)RPBestiary.awaken(m);
 if(m.bite&&worldTime>=m.bite.end)RPCombat.resolve(m);
 if(m.wind)worldTime>=m.wind.end?Frontier.resolve(m):Frontier.anda(m)
}
// Passos dos monstros de teste.
let testeEm=0;
function andouTeste(){
 if(worldTime<testeEm)return;testeEm=worldTime+.09;
 const l=(window.RPDev?.meus?.()||[]).filter(m=>!m.dead&&(m.foiX!==m.gx||m.foiY!==m.gy));if(!l.length||!pares().some(daqui))return;
 for(let i=0;i<l.length;i+=5)manda('d',...l.slice(i,i+5).flatMap(m=>{m.foiX=m.gx;m.foiY=m.gy;return [-m.index,m.gx,m.gy]}))
}
function passosDeTeste(v,d){for(let i=0;i+2<d.length;i+=3){const m=M().monstroDe(v,500000+d[i]);if(m&&m.devDono===v.id&&walkable(d[i+1],d[i+2]))segue(m,d[i+1]*32+16,d[i+2]*32+16)}}
const up=update;update=function(dt){
 up(dt);if(vivo()&&p)andouTeste();
 if(adiados.length){const l=adiados.filter(x=>worldTime>=x.em);if(l.length){adiados=adiados.filter(x=>worldTime<x.em);for(const x of l)if(monsters.includes(x.m))x.fn()}}
 if(!fendas.length||!p)return;
 for(const z of fendas){
  for(const m of monsters)if(!m.dead&&!m.passive&&tileDistance(z,m)<=1)m.lentoAte=Math.max(m.lentoAte||0,worldTime+.12);
  if(worldTime>=z.next&&z.next<z.end-.15){z.next+=.4;window.RPMagos?.puxar(z)}
 }
 fendas=fendas.filter(z=>worldTime<z.end)
};
function zera(){saida=[];fendas=[];adiados=[];espera=[];enviado=0;ouvi=0;quadro=-1}
window.addEventListener('rp-hunt-travel',zera);
return {vizinhos,junto,alvo,alvos:todos,alvoMagia,anuncia,heroi,estado,pacote,entregue,recebe,canal,fere,novo,segue,vira,copia,zera,quente,ligado,fila:()=>saida.length}
})();
