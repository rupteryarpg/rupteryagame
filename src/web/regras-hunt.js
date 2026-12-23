// As faixas vêm dos mapas. A vocação da hunt altera as recompensas de cada criatura.
const HuntRules=(()=>{
 const profiles={
   balanced:{label:'Equilibrada',xp:1,gold:1},
   xp:{label:'Foco em XP',xp:1.25,gold:.85},
   gold:{label:'Foco em ouro',xp:.85,gold:1.3},
   dungeon:{label:'Dungeon',xp:1,gold:1.6} // saque e XP ×1,5 à parte, em servidor/dungeon.sql → premiar
 }
 const types={arredores:'balanced',olimpo:'xp',estige:'gold',ceu:'balanced',muralhas:'xp',hades:'gold'}
 const profile=z=>profiles[types[z?.key]||(/^dg\d+$/.test(z?.key)?'dungeon':'balanced')]
 const gate=50
 const eligible=()=>p?.level>=gate&&!!window.RPWorld?.live()
 const pvp=()=>eligible()&&!!window.RPWorld?.pvp?.()
 const risk=()=>pvp()&&!!window.RPWorld?.risk?.()
 const br=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:3})
 const mult=(n,k)=>br(n*k)
 function description(z,on){
   const a=profile(z)
   return a.label+' · XP ×'+mult(a.xp,on?1.5:1)+' · Ouro ×'+mult(a.gold,on?1.2:1)+' · Drop ×'+br(on?1.5:1)
 }
 function base(z,level){
   const min=parseInt(z?.level,10)||1
   return 2+Math.max(1,level)*.44+(min-1)*.23
 }
 function pay(m,exposed){
   const c=m.cfg,z=Frontier.special[c.zone]
   const normal=!!z?.id&&!z.room&&!c.boss&&!c.echo&&!c.room
   const area=normal?profile(z):profiles.balanced
   m.pvpBonus=!!exposed&&(normal||!!c.echo)&&!c.room
   m.regionalXP=Math.max(1,Math.round(c.xp*area.xp))
   m.rawReward=Math.max(1,Math.round(c.xp*area.xp*(m.pvpBonus?1.5:1)))
   const lvl=c.level||window.rupteryaRPG?.monsterTypes?.[m.id]?.level||Math.round((c.gold-4)/2)
   const value=c.boss||c.echo?c.gold+Math.floor(Math.random()*7):
      base(z,lvl)*(.8+Math.random()*.4)*Elites.rows[c.elite||0].gold
   return Math.round(value*area.gold*(m.pvpBonus?1.2:1))
 }
 const rate=(m,n)=>Math.min(1,n*(m.pvpBonus?1.5:1))
 let mode=false,defend=false,pending=false
 function guide(z,fresh){
   if(fresh){mode=pvp();defend=!!p.guardHunt}
   if(!eligible())mode=false
   const pve=$('ol-pve'),battle=$('ol-pvp'),check=$('ol-guard')
   pve.disabled=pending;battle.disabled=pending||!eligible()
   pve.setAttribute('aria-pressed',String(!mode));battle.setAttribute('aria-pressed',String(mode))
   check.disabled=pending||!mode;check.checked=mode&&defend
   $('ol-odds').textContent=description(z,mode)
   $('ol-caution').textContent=mode?
     'Fora da proteção, +20% de ouro, XP e drops ×1,5. Ecos até 1,5% por minuto. PvP livre, exceto party. AFK é arriscado. Derrota sem perda de itens.':
     'PvE protege contra jogadores. Elites podem aparecer mesmo com Ecos desligados.'+(p.level<gate?' PvP a partir do nível 50.':'')
   pve.onclick=()=>{mode=false;guide(z)}
   battle.onclick=()=>{if(eligible()){mode=true;guide(z)}}
   check.onchange=()=>{defend=check.checked}
 }
 async function confirm(z,travel){
   if(pending||!p||p.dead)return
   const owner=p
   if(mode&&!eligible()){guide(z);return}
   if(mode!==pvp()){
     pending=true;guide(z);$('ol-travel').disabled=true
     let ok
     try{ok=await window.RPWorld?.setMode?.(mode)}
     finally{pending=false;$('ol-travel').disabled=false}
     if(owner!==p||$('ol-guide').hidden)return
     if(!ok||mode!==pvp()){
       guide(z);$('ol-caution').textContent='O modo não foi confirmado. Aguarde a recarga de combate e tente novamente.';return
     }
     if($('ol-travel').dataset.travel!==z.key)return
   }
   if(owner!==p||p.dead)return
   p.guardHunt=mode&&defend
   window.RPWorld?.updateMode?.()
   travel()
 }
 return {profile,eligible,pvp,risk,description,pay,rate,guide,confirm,base}
})()