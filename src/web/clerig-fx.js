// Clériga · Q Lança de luz, E Prece de cura, R Solo sagrado, F Milagre da aurora.
// A ficha (custo, recarga e texto) fica em arts.js → book.clerig. Aqui está o que executa.
// Os desenhos vêm de efeitos.js → RPArte.clerig.
// Aliados: o gesto chega pelo servidor e cada cliente aplica a própria cura. Ninguém altera a vida de outro jogador.
window.RPClerig=(()=>{
'use strict';
const RULES={
 q:{release:.222,mult:1.85,heal:.04},
 e:{delay:.34,heal:.18,reach:4,cd:9},
 r:{delay:.3,heal:.03,mult:.45,life:5,step:1,radius:2,cd:14},
 f:{delay:.42,heal:.35,mult:2.2,radius:2,reach:7,guard:4,cd:28}
};
const POSES={q:'lance',e:'heal',r:'ground',f:'miracle'};
const MOTION={e:.95,r:.8,f:1.15};
// Centros da cruz relativos ao pé, na pose do disparo.
const ponta=(x,y,at)=>({x:Math.round(x*RP_ESCALA.clerig),y:Math.round(y*RP_ESCALA.clerig),at});
const LANCE=ponta(27.5,19.5,RULES.q.release),BASIC=ponta(16.5,23.5,.225);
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
const cellOf=o=>center(Math.floor(o.x/32),Math.floor(o.y/32));
const inside=(o,v,r)=>Math.hypot(Math.floor(v.x/32)-o.gx,Math.floor(v.y/32)-o.gy)<=r+.25;
function heal(part){
 if(!p||p.dead)return 0;
 // Itens com Cura (colares e relicários) somam pontos fixos a cada cura recebida.
 // Papel de suporte da Clériga: +20% em toda cura dela.
 const S=window.RPPassivas,tudo=RPMales.cura(Math.round(p.maxhp*part*(window.RPGrau?.fator()||1)*(1+((window.RPCombate?.papel('clerig').curaPct||0)+(S?.curaMais()||0))/100))+(p.rpg?.cura||0)),n=Math.min(p.maxhp-p.hp,tudo);
 if(n>0){p.hp+=n;float(p.x,p.y-45,'+'+paraCima(n),'#a5f28f');}
 S?.sobrou(tudo-n); // conjunto Anjo Hazael: o que passa da vida cheia vira escudo
 return n
}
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
function show(k,o,m){
 if(m&&!m.dead)o.flip=m.x<o.x;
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
 action(p,'heal',MOTION[k]);p.poseCleriga=POSES[k];show(k,{x:p.x,y:p.y,flip:p.flip});
 if(k==='e'){
  for(const v of window.RPWorld?.allies?.()||[])if(tileDistance(p,v)<=r.reach)blessed(v,r.delay);
  later(r.delay,()=>heal(r.heal));
 }else if(k==='r')zones.push({...o,mine:true,friend:true,next:worldTime+r.delay,end:worldTime+r.delay+r.life-.05});
 else{
  for(const v of window.RPWorld?.allies?.()||[])if(tileDistance(p,v)<=r.reach)blessed(v,r.delay);
  later(r.delay,()=>{
   heal(r.heal);p.guard=Math.max(p.guard||0,worldTime+r.guard);crown(r.guard,.1);
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)samShake={born:worldTime,life:.2,amp:2};
   smite(o,r.radius,r.mult)
  })
 }
}
// Gesto de outra Clériga. Só vale da mesma party, dentro do alcance e respeitando a recarga dela.
function receive(v,friend){
 const k=v.gesture?.k;if(v.class_id!=='clerig'||!p)return;
 if(MOTION[k])remoteMotion.set(v.id,{k,start:worldTime,dur:MOTION[k]});
 const r=RULES[k];
 if(!friend||!r?.cd||p.dead)return;
 const id=v.id+k,last=heard.get(id)??-99;
 if(worldTime-last<r.cd*.85)return;
 heard.set(id,worldTime);
 const o=cellOf(v);
 if(k==='r'){zones.push({...o,mine:false,friend:true,next:worldTime+r.delay,end:worldTime+r.delay+r.life-.05});return}
 if(tileDistance(p,v)>r.reach)return;
 blessed(p,r.delay);
 later(r.delay,()=>{
  heal(r.heal);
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
  if(z.friend&&inside(z,p,RULES.r.radius))heal(RULES.r.heal);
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
return {muzzle,cast,show,receive,pose,tick,clear,rules:RULES,zones:()=>zones.length}
})();
