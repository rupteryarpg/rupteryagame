// Clériga · Q Lança de luz, E Prece de cura, R Solo sagrado, F Milagre da aurora.
// A ficha (custo, recarga e texto) fica em arts.js → book.clerig. Aqui está o que executa.
// Os desenhos vêm de efeitos.js → RPArte.clerig.
// Aliados: o gesto chega pelo servidor e cada cliente aplica a própria cura. Ninguém altera a vida de outro jogador.
// Quem recebe (pedido do dono, 28/12/2026): escolhido no painel da party ou no Farm manager. A Prece continua curando quem está a até 4 SQMs e chega
// ao escolhido a até 7. O auto farm (hunt.js → curarParty) decide a hora pela vida de quem foi escolhido, não mais só pela dela.
window.RPClerig=(()=>{
'use strict';
const RULES={
 q:{release:.222,mult:1.85,heal:.04},
 e:{delay:.34,heal:.18,reach:4,longe:7,cd:9},
 r:{delay:.3,heal:.03,mult:.45,life:5,step:1,radius:2,cd:14},
 f:{delay:.42,heal:.35,mult:2.2,radius:2,reach:7,guard:4,cd:28}
};
const POSES={q:'lance',e:'heal',r:'ground',f:'miracle'};
const MOTION={e:.95,r:.8,f:1.15};
// Centros da cruz relativos ao pé, na pose do disparo.
const ponta=(x,y,at)=>({x:Math.round(x*RP_ESCALA.clerig),y:Math.round(y*RP_ESCALA.clerig),at});
const LANCE=ponta(27.5,19.5,RULES.q.release),BASIC=ponta(16.5,23.5,.225);
// A cruz do cetro erguido na Prece e no Milagre, no quadro em que ela acende.
const ERGUE=ponta(15.5,33.5,.29);
// Com o alvo colado, a luz nasce antes dele para não voltar.
function muzzle(m,kind){
 const STAFF=kind==='holy'?LANCE:BASIC;
 const side=p.flip?-1:1,ahead=m?(m.x-p.x)*side:STAFF.x+8;
 return {x:p.x+side*(ahead>0?Math.min(STAFF.x,Math.max(10,ahead-6)):STAFF.x),y:p.y-STAFF.y}
}
let jobs=[],zones=[],lances=[],owner=null;
const heard=new Map(),remoteMotion=new Map();
const arte=()=>window.RPArte.clerig;
const later=(wait,fn)=>{const k=window.RPGrau?.atual();jobs.push({at:worldTime+wait,hero:p,fn:k?()=>RPGrau.com(k,fn):fn})};
// ───── Quem recebe a cura ─────
// 'menos': quem tem menos vida; 'eu'; ou o id de um membro da party. Se ele sai da party, a escolha fica guardada e volta a valer com ele.
const GUARDA='rp-cura-v1',AUTO={e:.7,f:.42,cercada:.6,aperto:.35};// partes da vida em que o auto farm cura; aperto: quase caindo, passa na frente do escolhido
let quem='menos';try{const g=localStorage.getItem(GUARDA);if(g&&g.length<60)quem=g}catch{}
const daParty=()=>window.RPWorld?.grupo?.()||[];
// A escolha que vale agora. Sem o escolhido na party, a de menos vida.
const escolha=()=>quem==='eu'||daParty().some(m=>m.id===quem)?quem:'menos';
// As opções na tela: [id, nome, é nick de jogador].
const opcoes=()=>[['menos','Menos vida'],['eu','Eu mesma'],...daParty().map(m=>[m.id,m.nick,true])];
function escolher(id){quem=id;try{localStorage.setItem(GUARDA,id)}catch{}window.RPGrupoUI?.pintar()}
// Eu e os aliados vivos a até 7 SQMs, com a parte da vida de cada um.
function aoAlcance(){
 const vivos=new Set((window.RPWorld?.allies?.()||[]).map(v=>v.id)),l=[{id:'eu',vida:p.hp/p.maxhp,x:p.x,y:p.y}];
 for(const m of daParty())if(m.perto&&vivos.has(m.id)&&m.vida!==0&&tileDistance(p,{x:m.x,y:m.y})<=RULES.e.longe)l.push({id:m.id,nick:m.nick,vida:(m.vida??100)/100,x:m.x,y:m.y});
 return l
}
// Quem recebe a próxima cura. O escolhido caído, longe ou fora da party dá a vez a quem tem menos vida, até voltar. `auto`: alguém quase caindo, com o escolhido
// ainda bem, passa na frente. Na mão vale sempre a escolha.
function foco(auto){
 const l=aoAlcance(),pior=l.reduce((a,b)=>b.vida<a.vida?b:a),e=escolha(),dele=e==='menos'?pior:l.find(o=>o.id===e)||pior;
 return auto&&dele.vida>=AUTO.e&&pior.vida<AUTO.aperto?pior:dele
}
// Para o auto farm: as curas que a vida do foco pede agora, a mais forte primeiro. cercada: ela mesma no meio de muitos monstros usa o Milagre antes.
function pede(cercada){const o=foco(true),k=[];if(o.vida<(cercada&&o.id==='eu'?AUTO.cercada:AUTO.f))k.push('f');if(o.vida<AUTO.e)k.push('e');return k}
const viagem=(a,b)=>Math.min(.3,Math.hypot(a.x-b.x,a.y-b.y)/620);// a luz vai do cetro até o escolhido
const cellOf=o=>center(Math.floor(o.x/32),Math.floor(o.y/32));
const inside=(o,v,r)=>Math.hypot(Math.floor(v.x/32)-o.gx,Math.floor(v.y/32)-o.gy)<=r+.25;
// Cada pulso do Solo recebe apenas a sua parte do bônus fixo. Arredonda a soma
// acumulada para conservar o total mesmo quando o bônus não é múltiplo de cinco.
function parcelaSolo(n){
 const total=p.rpg?.cura||0,q=Math.ceil(RULES.r.life/RULES.r.step);
 return Math.round(total*(n+1)/q)-Math.round(total*n/q)
}
function heal(part,fixa=p?.rpg?.cura||0){
 if(!p||p.dead)return 0;
 // Itens com Cura (colares e relicários) somam pontos fixos a cada cura recebida.
 // Papel de suporte da Clériga: +20% em toda cura dela.
 const S=window.RPPassivas,tudo=RPMales.cura(Math.round(p.maxhp*part*(window.RPGrau?.fator()||1)*(1+((window.RPCombate?.papel('clerig').curaPct||0)+(S?.curaMais()||0))/100))+fixa),n=Math.min(p.maxhp-p.hp,tudo);
 if(n>0){p.hp+=n;float(p.x,p.y-45,'+'+paraCima(n),'#a5f28f');}
 S?.sobrou(tudo-n); // conjunto Anjo Hazael: o que passa da vida cheia vira escudo
 return n
}
// Cura da Prece ou do Milagre: o número aparece também na tela dos aliados, para a Clériga ver que chegou.
function curaVista(part){const n=heal(part);if(n>0)window.RPWorld?.canalCura?.(paraCima(n));return n}
function smite(o,r,mult){
 for(const m of monsters)if(!m.dead&&!m.passive&&inside(o,m,r)&&RPCombat.clear(o,m)){
  damageMob(m,Armory.spellDamage()*mult);arte().toque(m.x,m.y-18,mult>1?1.2:.8,m.x<o.x?-1:1)
 }
}
// `espera` é quando a cura cai; a coluna começa antes para o clarão bater junto.
const blessed=(v,espera=0)=>arte().cura(v===p?{x:0,y:0}:v,v===p?p:null,espera);
const crown=(sec,delay=0)=>arte().redoma(p,sec,delay);
// Só o visual. Serve ao próprio jogador e aos que estão por perto.
// `m`: o monstro que a aliada atacou (vem no golpe). Com ele, a luz vai nele; sem ele, para a frente.
// `o.cura`: o id de quem ela escolheu curar (Prece e Milagre). A luz sai do cetro e vai até ele.
function luzAte(k,o){
 const v=o.cura===window.RPWorld?.eu?.()?p:o.cura&&window.RPWorld?.par?.(o.cura);if(!v)return;
 const a={x:v.rx??v.x,y:v.ry??v.y},s=o.flip?-1:1,de={x:o.x+s*ERGUE.x,y:o.y-ERGUE.y};
 arte().envia(de,{x:a.x,y:a.y-24},Math.max(.1,RULES[k].delay-ERGUE.at+viagem(o,a)),ERGUE.at)
}
function show(k,o,m){
 if(k==='e'||k==='f'){if(o.cura)luzAte(k,o)}else if(m&&!m.dead)o.flip=m.x<o.x;
 const side=o.flip?-1:1;
 if(k==='a'||k==='q'){
  const STAFF=k==='q'?LANCE:BASIC;
  const d=o.facing||{dx:side,dy:0},far=k==='q'?176:96,to=m&&!m.dead?RPCombat.segueAlvo(m,-21):o.mira?{x:o.mira.x,y:o.mira.y-21}:{x:o.x+d.dx*far,y:o.y+d.dy*far-21};
  const de={x:o.x+side*STAFF.x,y:o.y-STAFF.y},time=Math.max(.12,Math.hypot(to.x-de.x,to.y-de.y)/340);
  arte().lanca(de,to,time,k==='q',STAFF.at)
 }else if(k==='e')arte().cura(o,null,RULES.e.delay);
 else if(k==='r')arte().solo(o,RULES.r.delay,RULES.r.life);
 else if(k==='f')arte().milagre(o,RULES.f.delay)
}
function cast(k,m){
 const o=cellOf(p),r=RULES[k];
 if(k==='q'){
  action(p,'attack',.5);p.poseCleriga=POSES.q;
  later(r.release,()=>{
   if(!m||m.dead)return;
   projectile(m,Armory.spellDamage()*r.mult,'holy');
   const s=shots[shots.length-1];s.rpQ=true;lances.push(s)
  });
  return
 }
 // O escolhido vai no lance (luta-junta.js → heroi): a tela dele sabe que a cura é para ele, e as outras veem a luz ir até ele.
 const a=k==='r'?null:foco(false),alvo=a&&a.id!=='eu'?a:null;p.cura=alvo&&{k,id:alvo.id,t:worldTime};
 if(a)longeDele(a.id);
 if(alvo){face(p,alvo.x-p.x,0);if(p.mira)Object.assign(p.mira,{at:{x:alvo.x,y:alvo.y},d:dir8(alvo.x-p.x,alvo.y-p.y)})}
 action(p,'heal',MOTION[k]);p.poseCleriga=POSES[k];show(k,{x:p.x,y:p.y,flip:p.flip,cura:alvo?.id});
 if(k==='e'){
  for(const v of window.RPWorld?.allies?.()||[])if(v.id===alvo?.id)blessed(v,r.delay+viagem(p,v));else if(tileDistance(p,v)<=r.reach)blessed(v,r.delay);
  later(r.delay,()=>curaVista(r.heal));
 }else if(k==='r')zones.push({...o,mine:true,friend:true,pulso:0,next:worldTime+r.delay,end:worldTime+r.delay+r.life-.05});
 else{
  for(const v of window.RPWorld?.allies?.()||[])if(tileDistance(p,v)<=r.reach)blessed(v,r.delay);
  later(r.delay,()=>{
   curaVista(r.heal);p.guard=Math.max(p.guard||0,worldTime+r.guard);crown(r.guard,.1);
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)samShake={born:worldTime,life:.2,amp:2};
   smite(o,r.radius,r.mult)
  })
 }
}
// O escolhido não pôde receber: diz por quê, uma vez a cada poucos segundos.
let avisei=-99;
function longeDele(foi){
 const e=escolha(),m=foi!==e&&daParty().find(v=>v.id===e);if(!m||worldTime-avisei<6)return;
 avisei=worldTime;notify(m.nick+(m.perto&&m.vida===0?' caiu. A cura foi para quem tem menos vida.':' está longe demais. A cura foi para quem tem menos vida.'))
}
// Gesto de outra Clériga. Só vale da mesma party, dentro do alcance e respeitando a recarga dela. gesture.alvo: quem ela escolheu.
function receive(v,friend){
 const k=v.gesture?.k;if(v.class_id!=='clerig'||!p)return;
 if(MOTION[k])remoteMotion.set(v.id,{k,start:worldTime,dur:MOTION[k]});
 const r=RULES[k];
 if(!friend||!r?.cd||p.dead)return;
 const id=v.id+k,last=heard.get(id)??-99;
 if(worldTime-last<r.cd*.85)return;
 heard.set(id,worldTime);
 const o=cellOf(v);
 if(k==='r'){zones.push({...o,mine:false,friend:true,pulso:0,next:worldTime+r.delay,end:worldTime+r.delay+r.life-.05});return}
 const minha=!!v.gesture.alvo&&v.gesture.alvo===window.RPWorld?.eu?.();
 if(tileDistance(p,v)>(minha&&r.longe||r.reach))return;
 const cai=r.delay+(minha&&k==='e'?viagem(v,p):0);
 blessed(p,cai);
 later(cai,()=>{
  curaVista(r.heal);
  if(r.guard){p.guard=Math.max(p.guard||0,worldTime+r.guard);crown(r.guard,.1)}
 })
}
function pose(o,v){
 if(o.id!=='clerig')return;
 if(o.action==='attack'&&v.gesto==='q'&&v.animUntil>performance.now())o.poseCleriga=POSES.q;
 const a=remoteMotion.get(v.id);if(!a)return;
 if((o.moving&&worldTime-a.start>=.45)||o.poseCleriga){remoteMotion.delete(v.id);return}
 if(worldTime>a.start+a.dur){remoteMotion.delete(v.id);return}
 o.poseCleriga=POSES[a.k];o.action='heal';o.actionStart=a.start;o.actionDur=a.dur;o.actionEnd=a.start+a.dur
}
function clear(){jobs=[];zones=[];lances=[];heard.clear();remoteMotion.clear()}
function tick(){
 if(owner!==p){owner=p;clear();return}
 if(p.dead){jobs=[];zones=zones.filter(z=>!z.mine);lances=[]}
 for(const j of jobs.filter(j=>worldTime>=j.at)){jobs.splice(jobs.indexOf(j),1);if(j.hero===p&&!p.dead)j.fn()}
 for(const z of zones)while(worldTime>=z.next&&z.next<z.end){
  z.next+=RULES.r.step;
  const pulso=z.pulso++; // Quem sai e volta não recebe os pulsos perdidos.
  if(z.friend&&inside(z,p,RULES.r.radius))heal(RULES.r.heal,parcelaSolo(pulso));
  if(z.mine)smite(z,RULES.r.radius,RULES.r.mult)
 }
 zones=zones.filter(z=>worldTime<z.end);
 lances=lances.filter(s=>{
  if(!s.done)return true;
  if(Math.hypot(s.tx-s.x,s.ty-s.y)<24)heal(RULES.q.heal);
  return false
 })
}
const up=update;update=function(dt){up(dt);if(p)tick()};
window.addEventListener('rp-hunt-travel',clear);
return {muzzle,cast,show,receive,pose,tick,clear,rules:RULES,zones:()=>zones.length,escolha,escolher,opcoes,foco,pede,auto:AUTO}
})();
