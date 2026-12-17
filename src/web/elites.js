// O servidor anexa o grau ao spawn. A versão local do editor usa a mesma distribuição.
const Elites=(()=>{
 const rows=[
  {hp:1,dmg:1,xp:1,gold:1,dust:0,rate:.08},
  {name:'Branco',color:'#f3fbff',hp:1.6,dmg:1.2,xp:1.4,gold:1.5,dust:1,rate:.12},
  {name:'Azul',color:'#56adff',hp:2.2,dmg:1.45,xp:1.9,gold:2,dust:3,rate:.16},
  {name:'Vermelho',color:'#ff636c',hp:3.4,dmg:1.85,xp:2.7,gold:3,dust:6,rate:.20},
  {name:'RGB',color:'#ffaab8',hp:5.5,dmg:2.6,xp:4,gold:5,dust:12,rate:.24}
 ]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const localRoll=()=>{const n=Math.random()*10000;return n<20?4:n<100?3:n<300?2:n<800?1:0}
 const valid=m=>m&&!m.passive&&!m.cfg.boss&&!m.cfg.echo&&!m.cfg.room&&!!m.cfg.zone
 function assign(m,grade=0){
   if(!valid(m))return
   const a=m.baseCreature??={...m.cfg}
   const rank=Number.isInteger(grade)&&rows[grade]?grade:0,e=rows[rank]
   if(m.cfg.elite===rank)return
   const hp=Math.round(a.hp*e.hp)
   const name=rank?'Elite '+e.name+' · '+a.name:a.name
   const title=rank?'◆ '+name:a.title
   m.cfg={...a,elite:rank,hp,name,title,dmg:Math.max(1,Math.round(a.dmg*e.dmg)),xp:Math.round(a.xp*e.xp)}
   m.hp=m.dead?0:Math.max(1,Math.round(hp*m.hp/m.maxhp));m.maxhp=hp;m.carry=0
   if(!m.dead)m.warned=false
 }
 function local(m){if(Armory.dev||window.RP_LOCAL)assign(m,localRoll())}
 function coins(m,count=1,risk=false){
   const c=m.cfg
   const base=HuntRules.pay(m,risk)
   const n=Math.max(1,Math.floor(base/count))
   p.gold+=n;m.coins=n
   if(c.elite)float(m.x,m.y-63,'+'+n+' ouro','#ffe398')
 }
 function lootLimit(m,lvl){
   return m.cfg.boss?p.level:Math.min(p.level+3,Math.max(1,lvl+3+3*(m.cfg.elite||0)))
 }
 function equipmentRate(m){return m.cfg.boss?.20:HuntRules.rate(m,rows[m.cfg.elite||0].rate)}
 function tint(m){
   if(m.cfg.elite!==4)return rows[m.cfg.elite]?.color||'#f4e6cb'
   return reduced.matches?'#eba9ff':Math.sin(worldTime*5)>0?'#ff546a':'#54b4ff'
 }
 function ring(c,m){
   if(!m.cfg.elite||m.dead)return
   const rank=m.cfg.elite,r=Math.min(31,Math.max(16,(m.cfg.hitW||18)+2)),color=tint(m)
   c.save();c.translate(Math.round(m.x),Math.round(m.y))
   const spin=reduced.matches?0:worldTime*1.9
   ellipse(c,0,0,r+1,(r+1)*.47,'#0f14233d','#111521',4)
   ellipse(c,0,0,r+1,(r+1)*.47,null,color,2)
   if(rank===4){
     c.strokeStyle=color==='#ff546a'?'#50afff':'#ff546a';c.lineWidth=2
     for(let j=0;j<2;j++){
       const s=spin+Math.PI*j
       c.beginPath();c.ellipse(0,0,r+5,(r+5)*.47,0,s,s+2.3);c.stroke()
     }
   }
   for(let i=0;i<rank+2;i++){
     const a=spin+i*Math.PI*2/(rank+2),x=Math.round(Math.cos(a)*(r+1)),y=Math.round(Math.sin(a)*r*.46)
     c.fillStyle=color;c.fillRect(x-1,y-4,3,7);c.fillStyle='#fff';c.fillRect(x-2,y-1,5,2)
   }
   c.restore()
 }
 let alert,until=0,next=0
 function warn(){
   if(!p||worldTime<next)return
   next=worldTime+.24
   if(alert&&(worldTime>=until||p.dead||Frontier.town(p)))alert.hidden=true
   if(p.dead||Frontier.town(p))return
   const near=monsters.filter(m=>m.cfg.elite&&!m.dead&&!m.warned&&tileDistance(m,p)<=10)
   if(!near.length)return
   near.sort((a,b)=>b.cfg.elite-a.cfg.elite)
   const m=near[0],tier=rows[m.cfg.elite]
   for(const q of near){q.warned=true;log('Atenção · '+q.cfg.name+' a '+tileDistance(q,p)+' SQMs','bad')}
   if(!alert){
     alert=document.createElement('aside');alert.id='elite-alert'
     alert.setAttribute('role','alert')
     alert.style.cssText='position:absolute;top:7%;left:50%;transform:translateX(-50%);pointer-events:none;z-index:26;max-width:72%;width:max-content;background:#151620f2;text-align:center;padding:6px 12px;border:1px solid currentColor;border-radius:3px;font:bold 12px/1.4 system-ui'
     $('view').append(alert)
   }
   alert.style.color=tier.color;alert.textContent='⚠ '+m.cfg.name+' · '+tileDistance(m,p)+' SQMs'+(near.length>1?' · +'+(near.length-1)+' elite(s)':'')
   const note=document.createElement('div');note.style.cssText='font:11px system-ui;color:#f1dfbc'
   note.textContent='Vida ×'+tier.hp.toLocaleString('pt-BR')+' · Dano ×'+tier.dmg.toLocaleString('pt-BR')+' · '+tier.dust+' de Poeira Estelar'
   alert.append(note);alert.hidden=false;until=worldTime+4
 }
 window.addEventListener('rp-hunt-travel',()=>{if(alert)alert.hidden=true;next=0})
 return {assign,local,coins,lootLimit,equipmentRate,tint,ring,warn,rows}
})()
