// Encontro isolado de gravação. Um relógio fixo sincroniza os golpes e a pose do Varkhun.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const classes={
 monk:['Monge','Onda de chi','#6fffe3'],dwarf:['Anão','Martelo','#ffc459'],
 mage:['Mago','Dardo arcano','#a0adff'],clerig:['Clériga','Luz sagrada','#fff8ad'],
 arch:['Arqueiro','Flecha','#98fa8d'],pyro:['Piromante','Cometa','#ff7753'],
 glad:['Knight','Corte','#a6e5ff'],viking:['Viking','Trovão','#8da9ff']
}
const guildNames=['Corvos','Aurora','Brasas']
const names='Borin Kael Liora Thyra Bronn Hilda Ayla Uther Ragnar Nara Milo Orion Sylas Freya Íris Ymir Zora Juno Rurik Luna Ivar Mira Otto Torin Elara Soren Nox Ares Nívea Doran Lyra Calen Maelis Skadi Arlen'.split(' ')
const colors=['#66ecff','#efadff','#ffa35f']
const LEVEL=100, DT=1/60, BUFF_MS=48*3600000, BONUS=.10, LIMIT=85
const KEY='rupterya.gvg.varkhun.camara.v2'
// Ficha competitiva equalizada. Nenhuma peça ou recompensa entra na conta online.
const PROFILE=Object.freeze({level:LEVEL,max:1220,atk:167,crit:.06,defense:180})
const BOSS_HP=306000
const SEGMENTS=[[0,'front'],[3,'salvo'],[5.25,'rest'],[6.7,'breath'],[8.75,'echo'],[10.25,'wave'],[12.35,'rest'],[13.7,'anchor'],[19.6,'open']]
let game,anim=0,keys=new Set(),memory={},storageOK=true
try{memory=JSON.parse(localStorage.getItem(KEY))||{}}catch{storageOK=false}
function bonusUntil(name){return Number(memory['g/'+name])||0}
function award(team){
 if(!team)return
 memory['g/'+team.name]=Date.now()+BUFF_MS
 try{localStorage.setItem(KEY,JSON.stringify(memory))}catch{storageOK=false}
}
function shuffle(r,a){
 a=[...a]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function rng(seed){
 let s=seed>>>0
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
const point=(x,y)=>({x,y})
const home=i=>point([5.95,3.42,8.55,1.05,10.95][i%5],i<5?.96:2.35)
const pad=i=>point(i<5?2.7:9.3,3.72)
const onPad=(p,j)=>Math.hypot((p.x-pad(j*5).x)*.83,p.y-3.72)<1.54
function padSlot(i){
 let [x,y]=[[0,.76],[-1.49,.36],[1.49,.36],[-.82,-.84],[.82,-.84]][i%5]
 return point(pad(i).x+x,3.72+y)
}
const firstSeal=()=>game.teams.filter(a=>a.locked).sort((a,b)=>a.unsealed-b.unsealed)[0]||game.teams[0]
const living=t=>t.heroes.filter(p=>!p.down)
const counts=t=>[0,1].map(j=>living(t).filter(p=>onPad(p,j)).length)
const rank=()=>[...game.teams].sort((a,b)=>b.damage-a.damage||b.seals-a.seals||a.falls-b.falls||a.reached-b.reached||a.draw-b.draw)
function create(seed,player){
 const random=rng(seed),all=Object.keys(classes),group=shuffle(random,names.filter(n=>n!==player.name))
 const list=[player.guild,...guildNames.filter(n=>n.toLowerCase()!==player.guild.toLowerCase())].slice(0,3)
 // Cada instância recebe a mesma composição sorteada para manter a disputa equilibrada.
 const roster=all.concat(shuffle(random,all).slice(0,2))
 const teams=list.map((name,id)=>{
  const pool=roster.slice()
  if(!id)pool.splice(pool.indexOf(player.job),1)
  const jobs=shuffle(random,pool)
  if(!id)jobs.unshift(player.job)
  const heroes=jobs.map((job,i)=>({
    ...home(i),target:home(i),i,job,range:['mage','pyro','arch','clerig'].includes(job),
    skin:!id&&!i&&player.skin==='skel'&&job==='mage'?'skel':job,
    name:!id&&!i?player.name:group.pop(),gear:PROFILE,hp:PROFILE.max,face:home(i).x>6?-1:1,
    mp:100,ability:i||id?random()*4.5:0,drink:0,cast:0,swing:random()*.85,attack:0,hurt:0,down:0,dash:0,walking:false,delay:0
  }))
  return {id,name,heroes,color:colors[id],damage:0,draw:random(),reached:0,seals:0,falls:0,kills:0,locked:false,hold:0,until:bonusUntil(name),creeps:[]}
 })
 return {seed,random,teams,t:0,frame:0,hp:BOSS_HP,seq:0,skill:'front',tick:0,mode:'count',cycle:-1,
  death:0,dying:false,fx:[],eclipse:false,echoFired:false,count:3,entry:null,changed:-10}
}
function effect(kind,id,p,duration=.52,extra={}){
 if(id!==0)return
 game.fx.push({kind,id,x:p.x,y:p.y,duration,age:0,...extra})
}
function hurt(t,p,raw){
 if(p.down||p.immune>game.t)return
 const def=p.gear.defense*(t.until>Date.now()?1+BONUS:1)
 p.hp=Math.max(0,p.hp-Math.round(raw*260/(260+def)))
 p.hurt=.34;p.attack=0
 if(!p.hp){
  p.down=4;p.walking=false;p.pending=false;t.falls++;effect('soul',t.id,p,.85,{size:.9})
 }
}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
function dangerous(t,p,skill=game.skill){
 if(skill==='salvo')return t.marks.some(m=>dist(p,m)<1.66)
 if(skill==='breath'||skill==='echo')return (Math.floor(p.x/2)%2===t.band)!==(skill==='echo')
 if(skill==='wave')return ![0,1].some(j=>onPad(p,j))
 return false
}
function safeSlot(t,p){
 if(game.skill==='anchor'||game.skill==='wave')return padSlot(p.i)
 const h=home(p.i)
 if(!dangerous(t,h))return h
 let best=null,cost=Infinity
 for(let y=.7;y<5;y+=1.24)for(let x=.6;x<12;x+=1.2){
  let q=point(x,y)
  if(dangerous(t,q))continue
  let v=dist(q,h)+t.heroes.reduce((n,o)=>n+((o!==p&&dist(o.target,q)<.98)?2:0),0)
  if(v<cost){cost=v;best=q}
 }
 return best||h
}
function plan(t,p){
 const s=game.skill,r=game.random
 if(s==='anchor'||s==='wave')p.target=padSlot(p.i)
 else if(s==='rest'&&game.seq===6)p.target=padSlot(p.i)
 else p.target=safeSlot(t,p)
 p.delay=.05+r()*(s==='anchor'?1.4:.62)
 if(['salvo','breath','echo','wave'].includes(s)&&r()<.145)p.delay+=1.9
 if(s==='open'||s==='front'){p.delay*=.5;p.target=home(p.i)}
}
function dash(){
 if(game.mode!=='play')return
 const t=game.teams[0],p=t.heroes[0]
 if(p.down||p.dash)return
 effect('ripple',t.id,p,.5)
 const q=safeSlot(t,p)
 p.target=q;p.x=q.x;p.y=q.y;p.dash=3.5;p.immune=game.t+.42;p.delay=0
 effect('cyan',t.id,p,.36,{size:.57})
}
function spawn(t,cycle){
 for(let j=0;j<3;j++){
  const m={x:1.4+4.38*j,y:4.86,hp:740,max:740,kind:['pinca','sal','cofre'][(cycle+j)%3],
   victim:Math.floor(game.random()*10),swing:1.25+game.random(),attack:0,hurt:0}
  t.creeps.push(m);effect('gloom',t.id,m,.66)
 }
}
function strike(t,s){
 for(const p of living(t))if(dangerous(t,p,s))hurt(t,p,s==='wave'?1140:790)
 if(s==='salvo')for(const m of t.marks)effect('rock-shatter',t.id,m,.66,{size:1.05})
 else if(s==='wave')for(let x=1;x<12;x+=2)effect('shadow-spikes',t.id,point(x,2.6),.65,{size:.81})
 else for(let x=1;x<12;x+=2)if(dangerous(t,{x},s))effect('nova',t.id,point(x,3.9),.58,{size:1.15})
}
function transition(cycle,seq){
 const r=game.random,prev=game.skill
 game.cycle=cycle;game.seq=seq
 if(seq===0)game.echoFired=false
 if(seq===4)game.echoFired=game.eclipse
 game.skill=seq===4&&!game.echoFired?'rest':SEGMENTS[seq][1]
 for(const t of game.teams){
  if(seq===0){
   t.hold=0;t.locked=false;t.unsealed=null;t.band=Math.floor(r()*2)
   t.marks=[point(1.6+r()*1.85,.7+r()*2),point(5+r()*1.92,.7+r()*2),point(8.76+r()*1.69,.7+r()*2)]
  }
  if(['salvo','breath','echo','wave'].includes(prev))strike(t,prev)
  if(seq===8&&t.locked)for(const p of living(t))effect('seal',t.id,p,.68,{size:.65})
  if(seq===1||seq===7)spawn(t,cycle+seq)
  for(const p of t.heroes)if(p.i||t.id!==0)plan(t,p)
 }
}
function move(p,q,speed){
 const d=dist(p,q)
 if(d<.015)return false
 let f=Math.min(1,DT*speed/d)
 if(Math.abs(q.x-p.x)>.05)p.face=q.x>p.x?1:-1
 p.x+=(q.x-p.x)*f;p.y+=(q.y-p.y)*f
 return true
}
const dec=x=>Math.max(0,x-DT)
function creepAI(t,m){
 m.attack=dec(m.attack);m.hurt=dec(m.hurt);m.swing=dec(m.swing)
 let p=t.heroes[m.victim]
 if(p.down)p=living(t)[0]
 if(!p)return
 m.face=m.x<p.x?1:-1
 m.walking=dist(m,p)>1.09&&move(m,p,2.1)
 if(!m.walking&&!m.swing){m.swing=1.6;m.attack=.43;m.target=p}
 if(m.target&&m.attack<.22){if(dist(m,m.target)<1.89)hurt(t,m.target,208);m.target=null}
}
function impact(t,p){
 const d=Math.round(p.gear.atk*(.95+.1*game.random())*(game.random()<p.gear.crit?1.65:1)*(t.until>Date.now()?1+BONUS:1))
 const m=p.enemy
 if(m){
  if(m.hp>0&&dist(m,p)<2.56){
   m.hp-=d*1.7;m.hurt=.16
   effect('hit-spark',t.id,m,.24,{size:.6})
   if(m.hp<=0){t.kills++;effect('gloom',t.id,m,.42,{size:.61})}
  }
 }else{
  const v=Math.min(game.hp,d*(t.locked&&game.skill==='open'?2:1))
  if(!v)return
  t.damage+=v;game.hp-=v;t.reached=game.t
  effect('bolt',t.id,p,.36,{index:p.i,job:p.job})
 }
}
function heroAI(t,p){
 const manual=p.i===0&&t.id===0
 p.dash=dec(p.dash);p.hurt=dec(p.hurt)
 p.mp=Math.min(100,p.mp+DT*7);p.ability=dec(p.ability);p.cast=dec(p.cast);p.drink=dec(p.drink)
 if(p.down){
  p.down=dec(p.down)
  if(!p.down){
   p.hp=p.gear.max;Object.assign(p,home(p.i));p.immune=game.t+.55
   if(!manual)plan(t,p);else p.target=point(p.x,p.y)
   effect('seal',t.id,p)
  }
  return
 }
 if(p.hurt||p.walking)p.pending=false
 p.swing=dec(p.swing);p.attack=dec(p.attack);p.delay=dec(p.delay)
 if(manual){
  const axis=(k,c)=>Number(keys.has(k)||keys.has(c))
  let x=axis('d','arrowright')-axis('a','arrowleft'),y=axis('s','arrowdown')-axis('w','arrowup')
  if(x||y)p.target=point(clamp(p.x+x,.46,11.54),clamp(p.y+y,.78,4.76))
 }
 const ox=p.x,oy=p.y
 p.walking=!p.delay&&move(p,p.target,manual?6.8:5.56)
 if(p.walking)p.steps=(p.steps||0)+Math.hypot(p.x-ox,p.y-oy)
 if(p.walking){p.pending=false;p.attack=0;return}
 if(p.hurt)return
 if(p.pending&&p.attack<.255){p.pending=false;impact(t,p)}
 const m=t.creeps.filter(a=>a.hp>0&&dist(a,p)<2.19).sort((a,b)=>dist(a,p)-dist(b,p))[0]
 if(!manual&&game.skill!=='anchor'&&game.skill!=='wave'&&!p.ability&&!p.attack&&p.mp>=30)power(t,p)
 if(p.swing||(!m&&!p.range&&p.y>2.93)||p.cast)return
 p.enemy=m;p.attack=.46;p.swing=.98+game.random()*.15;p.pending=true
 p.face=m?(m.x>p.x?1:-1):(p.x>6?-1:1)
}
function power(t,p){
 if(game.mode!=='play'||p.down||p.ability||p.mp<30)return
 p.ability=5.6;p.mp-=30;p.cast=.45;p.pending=false;p.attack=0
 if(p.job==='clerig'){
  for(const ally of living(t)){
   ally.hp=Math.min(ally.gear.max,ally.hp+160)
   if(ally.hp<ally.gear.max||ally===p)effect('heal',t.id,ally,.6)
  }
 }
 const v=Math.min(game.hp,Math.round(p.gear.atk*(p.job==='clerig'?1.3:2.1)*(t.locked&&game.skill==='open'?2:1)*(t.until>Date.now()?1+BONUS:1)))
 if(!v)return
 t.damage+=v;game.hp-=v;t.reached=game.t
 effect('bolt',t.id,p,.58,{index:p.i,job:p.job,power:true})
}
function potion(){
 const p=game.teams[0].heroes[0]
 if(game.mode!=='play'||p.down||p.drink||p.hp>=p.gear.max)return
 p.drink=12;p.hp=Math.min(p.gear.max,p.hp+460)
 effect('seal',0,p,.6,{size:1.2})
}
function tick(){
 if(game.mode==='count'){
  game.count-=DT
  if(game.count<=0){game.mode='play';game.entry=anim%6.7}
  return
 }
 game.fx=game.fx.filter(e=>(e.age+=DT)<e.duration)
 if(game.mode==='ending'){
  game.death+=DT
  if(game.death>=3.64)game.mode='result'
  return
 }
 if(game.mode!=='play')return
 game.t=++game.frame/60
 const cycle=Math.floor(game.t/25),u=game.t%25
 const seq=SEGMENTS.findLastIndex(a=>u+1e-7>=a[0])
 if(seq!==game.seq||cycle!==game.cycle)transition(cycle,seq)
 for(const t of game.teams){
  for(const m of t.creeps)creepAI(t,m)
  for(const p of t.heroes)heroAI(t,p)
  t.creeps=t.creeps.filter(m=>m.hp>0)
  if(game.skill==='anchor'&&!t.locked){
   t.hold=counts(t).every(c=>c===5)?t.hold+DT:0
   if(t.hold>=.6){
    t.locked=true;t.unsealed=u;t.seals++
    for(const p of living(t)){p.hp=Math.min(p.hp+365,p.gear.max)}
    for(let j=0;j<2;j++)effect('seal',t.id,pad(j*5),.76,{size:1.45})
   }
  }
 }
 if(game.hp<=BOSS_HP/2&&!game.eclipse){game.eclipse=true;game.changed=game.t}
 if(game.hp<=0||game.t>=LIMIT){
  game.timeout=game.hp>0
  game.lastPose=motion();game.hp=Math.max(0,game.hp);game.mode=game.timeout?'result':'ending'
  game.dying=!game.timeout;game.winner=rank()[0];award(game.winner)
 }
}
