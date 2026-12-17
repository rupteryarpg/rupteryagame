// Clériga · Q Lança de luz, E Prece de cura, R Solo sagrado, F Milagre da aurora.
// A ficha (custo, recarga e texto) fica em arts.js → book.clerig. Aqui está o que executa.
// Aliados: o gesto chega pelo servidor e cada cliente aplica a própria cura. Ninguém altera a vida de outro jogador.
window.RPClerig=(()=>{
'use strict';
for(const [key,a] of Object.entries(HOLY)){OL.magic[key]=a;const im=OL.art[key]=new Image();im.src=a.src}
const icons=new Image();icons.src=HOLY_ICONS;
const RULES={
 q:{release:.222,mult:1.85,heal:.04},
 e:{delay:.34,heal:.18,reach:4,cd:9},
 r:{delay:.3,heal:.03,mult:.45,life:5,step:1,radius:2,cd:14},
 f:{delay:.42,heal:.35,mult:2.2,radius:2,reach:7,guard:4,cd:28}
};
const MOTION={e:.95,r:.8,f:1.15};
// Joia do cajado no quadro do disparo, medida na folha de ataque: 30 px à frente e 19 acima do pé.
const STAFF={x:30,y:19,at:.222};
// Com o alvo colado, a luz nasce antes dele para não voltar.
function muzzle(m){
 const side=p.flip?-1:1,ahead=m?(m.x-p.x)*side:STAFF.x+8;
 return {x:p.x+side*(ahead>0?Math.min(STAFF.x,Math.max(10,ahead-6)):STAFF.x),y:p.y-STAFF.y}
}
let jobs=[],zones=[],lances=[],owner=null;
const heard=new Map(),remoteMotion=new Map();
const emit=(name,x,y,scale=1,opt={})=>window.RPOlympFX.emit(name,x,y,scale,opt);
const later=(wait,fn)=>jobs.push({at:worldTime+wait,hero:p,fn});
const cellOf=o=>center(Math.floor(o.x/32),Math.floor(o.y/32));
const inside=(o,v,r)=>Math.hypot(Math.floor(v.x/32)-o.gx,Math.floor(v.y/32)-o.gy)<=r+.25;
function heal(part){
 if(!p||p.dead)return 0;
 const n=Math.min(p.maxhp-p.hp,Math.round(p.maxhp*part));
 if(n>0){p.hp+=n;float(p.x,p.y-45,'+'+n,'#a5f28f');}
 return n
}
function smite(o,r,mult){
 for(const m of monsters)if(!m.dead&&!m.passive&&!m.returning&&inside(o,m,r)&&RPCombat.clear(o,m)){
  damageMob(m,Armory.spellDamage()*mult);emit('holy-hit',m.x,m.y-18,.5,{duration:.42})
 }
}
const blessed=(v,delay=0)=>{
 emit('holy-prayer',v===p?0:v.x,v===p?0:v.y,1,{delay,...(v===p?{follow:p}:{})})
};
const crown=(sec,delay=0)=>emit('holy-halo',0,-49,1,{follow:p,delay,life:sec,duration:1});
// Só o visual. Serve ao próprio jogador e aos que estão por perto.
function show(k,o){
 const side=o.flip?-1:1;
 if(k==='a'||k==='q'){
  const d=o.facing||{dx:side,dy:0},far=k==='q'?176:96,to={x:o.x+d.dx*far,y:o.y+d.dy*far-21};
  const time=far/340;
  emit('holy-lance',o.x+side*STAFF.x,o.y-STAFF.y,k==='q'?.9:.6,{delay:STAFF.at,to,duration:time,angle:Math.atan2(d.dy,d.dx)});
  emit('holy-hit',to.x,to.y,k==='q'?.95:.55,{delay:STAFF.at+time});
 }else if(k==='e')emit('holy-wave',o.x,o.y,.62,{floor:true,delay:RULES.e.delay-.08,duration:.7});
 else if(k==='r'){
  const at=RULES.r.delay,end=at+RULES.r.life;
  emit('holy-rose-in',o.x,o.y,1,{floor:true,delay:at-.1});
  emit('holy-rose',o.x,o.y,1,{floor:true,delay:at+.32,life:RULES.r.life-.32});
  emit('holy-motes',o.x,o.y,1,{delay:at+.3,life:RULES.r.life-.3});
  emit('holy-rose-out',o.x,o.y,1,{floor:true,delay:end});
 }else if(k==='f'){
  const at=RULES.f.delay;
  emit('holy-wings',o.x,o.y,1,{floor:true,delay:at-.12});
  emit('holy-wave',o.x,o.y,1,{floor:true,delay:at});
  emit('holy-pillar',o.x,o.y,1,{delay:at-.14});
 }
}
function cast(k,m){
 const o=cellOf(p),r=RULES[k];
 if(k==='q'){
  action(p,'attack',.5);
  later(r.release,()=>{
   if(!m||m.dead)return;
   projectile(m,Armory.spellDamage()*r.mult,'holy');
   const s=shots[shots.length-1];s.rpQ=true;lances.push(s)
  });
  return
 }
 action(p,'heal',MOTION[k]);show(k,{x:p.x,y:p.y,flip:p.flip});
 if(k==='e'){
  for(const v of window.RPWorld?.allies?.()||[])if(tileDistance(p,v)<=r.reach)blessed(v,r.delay);
  later(r.delay,()=>{heal(r.heal);blessed(p)});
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
 if(MOTION[k])remoteMotion.set(v.id,{start:worldTime,dur:MOTION[k]});
 const r=RULES[k];
 if(!friend||!r?.cd||p.dead)return;
 const id=v.id+k,last=heard.get(id)??-99;
 if(worldTime-last<r.cd*.85)return;
 heard.set(id,worldTime);
 const o=cellOf(v);
 if(k==='r'){zones.push({...o,mine:false,friend:true,next:worldTime+r.delay,end:worldTime+r.delay+r.life-.05});return}
 if(tileDistance(p,v)>r.reach)return;
 later(r.delay,()=>{
  heal(r.heal);blessed(p);
  if(r.guard){p.guard=Math.max(p.guard||0,worldTime+r.guard);crown(r.guard,.1)}
 })
}
function pose(o,v){
 const a=remoteMotion.get(v.id);if(!a)return;
 if(worldTime>a.start+a.dur){remoteMotion.delete(v.id);return}
 o.action='heal';o.actionStart=a.start;o.actionDur=a.dur;o.actionEnd=a.start+a.dur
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
return {muzzle,cast,show,receive,pose,tick,clear,icons,rules:RULES,zones:()=>zones.length}
})();
