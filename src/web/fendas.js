// Requisitos finais também nas cópias da forja, criadas logo após este bloco.
for(const i of entries)if(i.rank===5||i.rank===6){
 const piso=i.rank===6||i.setId?150:125;
 i.level=i.minLevel=Math.max(piso,i.level||1)
}
for(const s of sets){const i=entries.find(v=>v.setId===s.id&&v.rank===5);if(i)s.minLevel=i.level}
const atlasFendas=/* @json fendas-atlas.json */null;
{
 const cfg=/* @json fendas.json */null;
 for(const {id,name,hero,level,items} of cfg.sets){
  const classes=[hero];
  sets.push({id,name,classes,minLevel:level,rarity:4,pieces:items.map(i=>i.id)});
  for(const p of items){
   const ref=entries.find(i=>i.id===p.ref),stats=p.stats,values={};
   for(const [k,v] of Object.entries({atk:'attack',def:'protection',mdef:'resist',hp:'health',mp:'mana',crit:'crit'}))if(stats[k])values[v]=stats[k];
   if(stats.bonus)values.elemental=Object.values(stats.bonus)[0];
   entries.push({id:p.id,name:p.name,group:ref.group,subtype:p.name.split(' ')[0],slot:ref.slot,hands:ref.hands,classes,allowed:classes,
    level,minLevel:level,rarity:'Lendário',rank:4,stats,values,weight:ref.weight,stackLimit:1,enchantSlots:ref.enchantSlots,
    sellGold:level===85?6000:7500,price:level===85?12000:15000,autoSell:false,premium:false,setId:id,kit:true,
    fenda:p.pos,source:'fenda:'+p.boss,boss:cfg.bosses[p.boss],chance:level===85?.005:.0005})
  }
 }
}
