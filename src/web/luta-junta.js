// Luta junta (pedido do dono, 23/12/2026): o golpe do monstro, a habilidade do chefe e a do aliado acontecem na tela de todos os jogadores por
// perto, com o mesmo desenho, quase na mesma hora, e cada um leva o próprio dano.
// Cada monstro é movido pela tela de um jogador só (o servidor escolhe: olimpo_spawns.owner_id na caçada e na dungeon, boss_rooms.driver na sala
// de chefe). Quem move escolhe o alvo entre todos e avisa cada golpe. Nas outras telas o monstro é uma cópia: anda pelas mesmas casas e repete
// o golpe inteiro, já descontado o tempo que o aviso levou para chegar.
// Lance: [número, instante, tipo, ...]. O servidor confere e repassa (servidor/luta-junta.sql).
//   h: tecla, monstro mirado, de onde saiu (x, y), lugar mirado (x, y), direção (dx, dy)
//   m: monstro, geração, forma (0 golpe, 1 habilidade), sequência ou índice da habilidade, casa de origem, casa mirada, ms até sair, ms de voo, marcas, quem levou a mira
//   s: monstro, geração, estado (t atordoa, l prende, p provoca), ms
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
const todos=m=>(p.dead?vizinhos():[p,...vizinhos()]).filter(o=>noMapaDele(m,o));
// Quem o monstro está enfrentando. Fica no mesmo alvo; troca se ele caiu ou saiu, se outro está bem mais perto, se foi provocado e, de vez em
// quando, para outro que também está ao alcance. Sozinho, é sempre o herói desta tela.
function alvo(m){
 if(!vizinhos().length||m.cfg.echo||m.cfg.dev||m.passive){m.foe=null;return p}
 if(m.foeEm===worldTime)return m.foe||p;m.foeEm=worldTime;
 const l=todos(m);if(!l.length){m.foe=null;return p}
 let a=m.foe||p;const d=o=>tileDistance(m,o),alcance=m.cfg.range||1;
 if(worldTime<(m.tauntUntil||0)&&l.includes(m.taunter))a=m.taunter;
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
// Chefe: cada habilidade mira um jogador diferente, na vez de cada um.
function alvoMagia(m){
 const q=alvo(m);if(!vizinhos().length||m.cfg.echo||m.cfg.dev)return q;
 if(worldTime<(m.tauntUntil||0))return q;
 const l=todos(m).filter(o=>tileDistance(m,o)<=8&&Frontier.sight(m,o));if(l.length<2)return l[0]||q;
 return m.foeMagia=l[(l.indexOf(m.foeMagia)+1)%l.length]
}

// ───── Saída ─────
let num=Math.floor(Date.now()/10)%1e10,saida=[],enviado=0,ouvi=0,calor=-1e9;
const ligado=()=>pares().some(novo);// o servidor já troca lances com alguém por perto (sem isso, tudo segue como no jogo antigo)
const quente=()=>performance.now()-calor<3000&&ligado();// alguém bateu há pouco: os pedidos vão mais juntos
function manda(tipo,...d){
 calor=performance.now();
 saida.push([++num,performance.now(),tipo,...d]);if(saida.length>60)saida.shift();
 M().adianta?.()
}
// Vai junto com o pedido. Fica guardado até a resposta chegar (entregue); depois de 1,5 s não interessa mais a ninguém.
function pacote(){
 const t=performance.now();saida=saida.filter(e=>t-e[1]<1500);const l=saida.slice(0,40);enviado=l.length?l[l.length-1][0]:0;
 return {ouvi,vp:p?p.dead?0:Math.max(1,Math.ceil(100*p.hp/p.maxhp)):100,...(l.length?{lances:l.map(([n,a,...r])=>[n,Math.round(t-a),...r])}:{})}
}
function entregue(){if(enviado)saida=saida.filter(e=>e[0]>enviado);enviado=0}
const numero=m=>m.cfg?.room?-1:m.cfg?.echo||m.cfg?.dev||!Number.isInteger(m.index)||m.index<0||m.index>=500000?null:m.index;
const acha=i=>i===-1?Salas.boss():M().monstro(i);
// Golpe ou habilidade que um monstro meu acabou de começar.
function anuncia(m,forma,seq,o,at,vento,voo,marcas,quem){
 if(!junto())return;const i=numero(m);if(i==null)return;const b=base();
 manda('m',i,m.wGeneration||0,forma,seq,o.gx,o.gy-b,at.gx,at.gy-b,ms(vento),ms(voo),marcas,quem?.par?quem.par.id:M().eu())
}
// Ataque ou habilidade do meu herói. Quem conjura deixa em p.mira o lugar exato (arts.js, game.js e viking-fx.js).
function heroi(k,monstro){
 if(!junto())return;
 const g=p.mira?.k===k&&worldTime-p.mira.t<.6?p.mira:null,u=p.alvoGolpe,m=u&&u.ate>worldTime?u.m:target&&!target.dead?target:null,y0=base()*32;
 const o=g?.o||p,at=g?g.at:m?{x:m.x,y:m.y}:null,d=g?.d||(m?dir8(m.x-p.x,m.y-p.y):p.facing)||{dx:p.flip?-1:1,dy:0},c=v=>Math.round(v*100)/100;
 manda('h',k,monstro??null,Math.round(o.x),Math.round(o.y-y0),at?Math.round(at.x):null,at?Math.round(at.y-y0):null,c(d.dx||0),c(d.dy||0))
}
// Atordoar (t), prender (l) e provocar (p) valem para quem controla o monstro e aparecem para todos.
function estado(m,k,seg){if(!junto()||!m)return;const i=numero(m);if(i!=null&&seg>0)manda('s',i,m.wGeneration||0,k,ms(seg))}

// ───── Chegada ─────
const vistos=new Map();
function recebe(r){
 if(!r||!Array.isArray(r.luta))return;
 for(const [id,vp,lances] of r.luta){
  const v=M().par(id);if(!v)continue;
  v.vp=vp;v.lutaEm=performance.now();
  let ja=vistos.get(id);if(!ja)vistos.set(id,ja=new Set());
  for(const e of lances||[]){
   const [g,n,t0,tipo,...d]=e;if(ja.has(n))continue;ja.add(n);calor=performance.now();if(ja.size>400)ja.delete(ja.values().next().value);
   const idade=lim((M().relogio()-t0)/1000,0,9);
   // Com o jogo parado numa janela (mapa, loja) o relógio daqui não anda: o golpe de agora não pode ficar guardado para depois.
   try{if(tipo==='h'){if(idade<1.3)dele(v,t0,n,d)}else if(paused)continue;else if(tipo==='m')repete(v,idade,d);else if(tipo==='s')recebeEstado(v,idade,d)}catch(x){if(erros++<3)console.warn('Lance ignorado',x)}
  }
 }
 if(r.agora>ouvi)ouvi=r.agora
}
let erros=0;
const novo=v=>performance.now()-(v.lutaEm??-1e9)<6000;// este jogador já manda os lances: o gesto antigo dele não toca de novo
// Golpe do aliado: entra na fila dele, que toca na hora em que ele aparece fazendo (world-online.js → glide).
function dele(v,t0,n,[k,monstro,ox,oy,tx,ty,dx,dy]){
 if(!['a','q','e','r','f'].includes(k))return;const y0=base()*32,num=x=>Number.isFinite(x);
 const g={id:'l'+n,k,...(Number.isInteger(monstro)?{alvo:monstro}:{}),...(num(dx)&&num(dy)?{dx:lim(dx,-1,1),dy:lim(dy,-1,1)}:{}),
  ...(num(ox)&&num(oy)?{de:{x:ox,y:oy+y0}}:{}),...(num(tx)&&num(ty)?{mira:{x:tx,y:ty+y0}}:{})};
 v.cues.push({t:t0,gesture:g});v.cues.sort((a,b)=>a.t-b.t);if(v.cues.length>12)v.cues.shift();
 window.RPClerig?.receive({...v,x:v.rx,y:v.ry,gesture:g},M().daParty(v.id));
 if(v.class_id==='mage'&&k==='f'&&g.mira)fendas.push({...cell(g.mira.x,g.mira.y),x:g.mira.x,y:g.mira.y,next:worldTime+.2,end:worldTime+(window.RPMagos?.rules.mage.f.vida||2)})
}
// A fenda do Mago de outro jogador puxa os monstros que esta tela controla.
let fendas=[];
function repete(v,idade,[i,ger,forma,seq,ox,oy,tx,ty,vento,voo,marcas,quem]){
 const m=acha(i);if(!m||m.dead||!M().mirror(m)||i>=0&&ger!==(m.wGeneration||0))return;
 const total=(vento+voo)/1000;if(!(total>=.05&&total<=4)||idade>total+.6||![ox,oy,tx,ty].every(Number.isInteger))return;
 // Uma cópia não bate mais rápido do que o monstro de verdade bate.
 if(worldTime<(m.repeteEm||0))return;m.repeteEm=worldTime+Math.min(.5,total*.6);
 const b=base(),o=center(ox,oy+b),at=center(tx,ty+b);
 if(!walkable(o.gx,o.gy)||tileDistance(o,at)>14)return;
 // A cópia ficou longe da casa de onde o golpe saiu: corre para lá. A uma casa de distância ela já está no caminho certo.
 if(tileDistance(m,o)>1){
  const d=Math.hypot(o.x-m.x,o.y-m.y);m.fila=[];
  if(d>190)place(m,o.gx,o.gy);else{m.gx=o.gx;m.gy=o.gy;m.step={fx:m.x,fy:m.y,fgx:o.gx,fgy:o.gy,tx:o.x,ty:o.y,elapsed:0,duration:lim(d/440,.04,.14)};m.moving=true}
 }
 // O golpe acaba junto nas duas telas. Só quando o aviso demorou demais ele acaba um pouco depois aqui, para dar para ver e desviar.
 const dur=Math.max(total-idade,total*.68),corta=total-dur,a=quem===M().eu()?p:M().par(quem)?.corpo;
 m.golpeVisto=worldTime;m.aggro=true;
 if(forma===1)Frontier.repeteMagia(m,seq,o,at,dur,corta,marcas&1);
 else RPCombat.repeteGolpe(m,{seq,o,at,vento:vento/1000,voo:voo/1000,corta,big:!!(marcas&1),laser:!!(marcas&2),quem:a||p,longe:!a})
}
function recebeEstado(v,idade,[i,ger,k,dur]){
 const m=acha(i);if(!m||m.dead||i>=0&&ger!==(m.wGeneration||0))return;
 const resta=lim(dur/1000,0,6)-idade;if(!(resta>.04))return;const meu=!M().mirror(m);
 if(k==='t'){m.stun=Math.max(m.stun||0,worldTime+resta);m.bite=m.wind=null;m.pendingHit=0;if(meu){m.actionEnd=worldTime;m.route=[];m.nextPath=m.stun}}
 else if(k==='l')m.lentoAte=Math.max(m.lentoAte||0,worldTime+resta);
 else if(k==='p'&&v.corpo){
  m.taunter=v.corpo;m.tauntUntil=worldTime+resta;RPArte.alerta(m,0);
  if(meu){m.aggro=true;m.nextPath=0;m.route=[];m.wind=m.bite=null;m.pendingHit=0;m.actionEnd=worldTime}
 }
}

// ───── A cópia de um monstro que outra tela controla ─────
// Anda pelas mesmas casas, na velocidade dele. Se ficou para trás, apressa; se está longe demais, aparece no lugar.
function segue(m,x,y){
 const c=cell(x,y),f=m.fila||=[],fim=f.length?f[f.length-1]:m;
 if(fim.gx===c.gx&&fim.gy===c.gy)return;
 if(Math.hypot(m.x-x,m.y-y)>190){place(m,c.gx,c.gy);f.length=0;return}
 const gap=lim(worldTime-(m.mudou??worldTime-.3),.08,.8);m.mudou=worldTime;
 f.push({gx:c.gx,gy:c.gy,gap});if(f.length>3)f.splice(0,f.length-3);if(!m.step)anda(m)
}
function anda(m){
 const q=m.fila.shift(),a=center(q.gx,q.gy),dx=a.x-m.x,dy=a.y-m.y,d=Math.hypot(dx,dy);if(d<1)return;
 const nat=d/Math.max(40,m.cfg.speed||90);if(!m.bite&&!m.wind)face(m,dx,dy);
 m.gx=q.gx;m.gy=q.gy;m.moving=true;
 m.step={fx:m.x,fy:m.y,fgx:q.gx,fgy:q.gy,tx:a.x,ty:a.y,elapsed:0,duration:lim(Math.min(Math.max(nat,q.gap*.92),nat*2.4)/(1+.45*m.fila.length),.07,.8)}
}
// Deixou de ser meu: o golpe que os outros já viram começar termina; o que só eu vi some.
function vira(m){
 for(const k of ['bite','wind'])if(m[k]&&!m[k].copia){if(m[k].dito)m[k].copia=true;else m[k]=null}
 m.pendingHit=0;m.returning=false;m.aggro=worldTime-(m.golpeVisto??-9)<4
}
// Por quadro, no lugar do pensamento do monstro (game.js → update).
function copia(m){
 if(m.dead)return;
 if(!m.step&&m.fila?.length)anda(m);
 if(m.stun>worldTime){m.bite=m.wind=null;return}
 if(m.aggro)RPBestiary.awaken(m);
 if(m.bite&&worldTime>=m.bite.end)RPCombat.resolve(m);
 if(m.wind&&worldTime>=m.wind.end)Frontier.resolve(m)
}
const up=update;update=function(dt){
 up(dt);if(vivo())M().vigia?.();if(!fendas.length||!p)return;
 for(const z of fendas){
  for(const m of monsters)if(!m.dead&&!m.passive&&tileDistance(z,m)<=1)m.lentoAte=Math.max(m.lentoAte||0,worldTime+.12);
  if(worldTime>=z.next&&z.next<z.end-.15){z.next+=.4;window.RPMagos?.puxar(z)}
 }
 fendas=fendas.filter(z=>worldTime<z.end)
};
function zera(){saida=[];fendas=[];enviado=0;ouvi=0;quadro=-1}
window.addEventListener('rp-hunt-travel',zera);
return {vizinhos,junto,alvo,alvoMagia,anuncia,heroi,estado,pacote,entregue,recebe,novo,segue,vira,copia,zera,quente,ligado,fila:()=>saida.length}
})();
