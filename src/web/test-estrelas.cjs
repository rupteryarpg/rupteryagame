'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8')
const armory=read('armory.js').split('\n')[1]
const {entries,rarities,role}=JSON.parse(armory.slice(armory.indexOf('=')+1).replace(/;$/,''))
const rpg=read('rpg-system.js')
const drop=rpg.slice(rpg.indexOf(' function drop(m)'),rpg.indexOf(' const oldDamageMob'))
assert.ok(drop.length>200)
const noop=()=>{}
const math=Object.create(Math)
let seed=47651,clock=0,dust=0
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const p={id:'glad',level:150,kills:0,gold:0}
const ctx=vm.createContext({
 Frontier:{special:JSON.parse(read('mundo.json')).map((z,id)=>({...z,id:z.andar||id}))},entries,rarities,role,p,sheet:{},book:new Map(),dev:false,classes:[{id:p.id,speed:100}],
 window:{addEventListener:noop},performance:{now:()=>clock},worldTime:3,matchMedia:()=>({matches:false}),
 Math:math,Armory:{entries,saque:JSON.parse(read('saque.json')),espolio:{},used:b=>b.length,full:(b,id,cap)=>b.length>=cap,stars:{localDust:n=>{dust+=n}}},s:{capacity:10000},bag:[],
 data:{items:entries,mobs:{test:{level:5}}},drawBag:noop,float:noop,log:noop,notify:noop,Brilho:{show:noop}
})
vm.runInContext(read('game.js').match(/function ganha\([\s\S]*?\n}\n/)[0]+read('eco-itens.js')+'\n'+read('forca-itens.js').replace('/* @json eco.json */null',read('eco.json'))+'\nRPForca.aplicar(entries)\n'+read('estrelas.js')+'\n'+read('regras-hunt.js')+'\n'+read('elites.js')+'\n'+drop+
 '\nthis.rules=HuntRules;this.star=stars;this.elite=Elites;this.byId=Object.fromEntries(entries.map(i=>[i.id,i]));',ctx)
const {star,elite,book}=ctx
for(const i of entries)book.set(i.id,i)
star.load({})
const echo=entries.find(i=>i.echoOf&&i.slot==='weapon')
assert.ok(echo)
const tag='ab'.repeat(12),key=star.tagged(echo.id,tag),piece=book.get(key)
// Imbuimento (servidor/bigorna.sql): só vale com tempo de caça sobrando em `resta`; sem ele, a peça volta ao normal.
p.stardust={revision:1,dust:2,marks:{[tag]:{choice:'leech',piece:echo.id,slot:echo.slot}},start:5000,now:5000,received:0,tag}
assert.equal(star.passive(piece),undefined)
p.stardust.marks[tag].resta=43200
assert.equal(star.passive(echo),undefined)
assert.equal(star.passive(piece),'leech')
assert.equal(star.resta(piece),43200)
assert.equal(star.relogio(43200),'12h00')
assert.equal(star.relogio(1500),'25 min')
assert.equal(star.config().poeira,100)
assert.equal(star.config().ouro,5000)
assert.equal(star.config().ouroNivel,0)
assert.equal(star.effective(piece).stats,echo.desperto)
assert.equal(star.effective(echo).stats,echo.stats)
const save=star.pack({equipment:{weapon:key},bag:[echo.id]})
assert.equal(save.equipment.weapon,echo.id)
save.starKeys.bag[0]=tag
assert.equal(star.unpack(save).equipment.weapon,key)
assert.equal(star.unpack(save).bag[0],echo.id)
clock=3*3600000-1
assert.ok(star.awake(piece))
clock++
assert.equal(star.effective(piece).stats,echo.stats)
assert.equal(star.wait(),12*3600000)
clock=15*3600000
assert.equal(star.wait(),0)
p.rpg={move:0,crit:0}
star.apply(p.rpg,{weapon:piece})
p.hp=3;p.maxhp=20
star.drain(100)
assert.equal(p.hp,6)
p.slowUntil=4
assert.equal(star.speed(100),75)
p.rpg.star.freedom=.35
assert.equal(star.speed(100),83.75)
const res={star:{death:.08,physical:.06,element:.12}}
for(const [k,n] of [['dark',92],['death',92],['slash',94],['blunt',94],['fire',88],['poison',88]])assert.equal(star.reduce(100,k,res),n)

const monster=level=>({id:'test',hp:100,maxhp:100,cfg:{level,zone:1,hp:100,dmg:100,xp:100,gold:4+2*level,name:'Alvo'}})
for(const extra of [{zone:0},{room:true},{echo:true},{boss:true}]){
 const m=monster(12);Object.assign(m.cfg,extra);elite.assign(m,4);assert.equal(m.cfg.elite,undefined)
}
// Abaixo do nível 10 o monstro não vira elite.
{const fraco=monster(9);elite.assign(fraco,4);assert.equal(fraco.cfg.elite,undefined)}
const mob=monster(12)
for(const [rank,hp,dmg,xp,n] of [[1,160,120,140,1],[2,220,145,190,3],[3,340,185,270,6],[4,550,260,400,12],[0,100,100,100,0]]){
 elite.assign(mob,rank);assert.deepEqual([mob.hp,mob.maxhp,mob.cfg.dmg,mob.cfg.xp],[hp,hp,dmg,xp])
 dust=0;ctx.drop(mob);assert.equal(dust,n)
}
assert.equal(elite.lootLimit(mob,5),8)
// Perseguição e ataque, inclusive quando a espécie usa o intervalo padrão.
const especies=Object.values(JSON.parse(read('hunts.json')).monstros)
for(const {nivel,vel,cadencia} of especies){
 const m=monster(nivel);Object.assign(m.cfg,{speed:vel,cadencia})
 for(const grau of [0,1,2,3,4,4,2,0]){
  elite.assign(m,grau)
  assert(Math.abs(m.cfg.speed/vel-[1,1.05,1.10,1.15,1.20][grau])<1e-9)
  assert(Math.abs((cadencia||1.72)/(m.cfg.cadencia||1.72)-[1,1.04,1.08,1.12,1.16][grau])<1e-9)
  if(!grau)assert.equal(m.cfg.cadencia,cadencia)
 }
}
for(const tipo of ['boss','echo','room','passive']){
 const m=monster(55);Object.assign(m.cfg,{speed:80,cadencia:2})
 if(tipo==='passive')m.passive=true;else m.cfg[tipo]=true
 elite.assign(m,4);assert.equal(m.cfg.speed,80);assert.equal(m.cfg.cadencia,2)
}
{
 const m=monster(55);m.cfg.speed=100
 ctx.window.RPCalibragem={noMonstro:()=>({n:2,vida:1.2,dano:1.1})}
 elite.assign(m,4);delete ctx.window.RPCalibragem;elite.assign(m,4)
 assert.equal(m.cfg.speed,120);assert.equal(m.cfg.cadencia,1.72/1.16)
}
console.log('OK · ritmo de Elite em '+especies.length+' espécies, grupos, exclusões e retorno ao normal')
const rolled=[0,0,0,0,0]
// Projeção solo de dez minutos. Considera espaço ilimitado e venda integral, sem custos.
const roll=read('elites.js').match(/const localRoll=(.*)/)[1]
const rank=vm.runInContext('('+roll+')',ctx)
for(let j=0;j<10000;++j){math.random=()=>(j+.5)/10000;rolled[rank()]++}
assert.deepEqual(rolled,[9200,500,200,80,20])
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)

ctx.window.RPWorld={live:()=>true,pvp:()=>true,risk:()=>true}
// PvP a partir do nível 50 (nível máximo 200)
p.level=49;assert.equal(ctx.rules.pvp(),false)
p.level=50;assert.equal(ctx.rules.pvp(),true);p.level=151
const sample=monster(30)
sample.cfg.zone=2
elite.coins(sample,1,true)
assert.equal(sample.rawReward,188)
assert.equal(sample.regionalXP,125)
assert.equal(elite.equipmentRate(sample),.12)
elite.coins(sample,1,false)
assert.equal(sample.rawReward,125)
assert.equal(elite.equipmentRate(sample),.08)
sample.cfg.room=true;sample.cfg.boss=true;elite.coins(sample,1,true)
assert.equal(sample.rawReward,100)
assert.equal(sample.pvpBonus,false)
assert.equal(ctx.rules.profile(ctx.Frontier.special[4]).gold,1.3)
for(const [hero,level,kills,zone,pvp] of [[5,5,100,1,false],[30,30,300,2,false],[30,30,300,3,false],[30,22,300,4,false],[151,30,300,2,false],[151,30,300,2,true],[151,30,300,3,true],[151,30,300,5,true],[151,58,300,6,false],[151,58,300,6,true],[400,58,1000,6,true]]){
 seed=47651

 const runs=[],m=monster(level)
 m.cfg.zone=zone;p.level=hero;ctx.data.mobs.test.level=level
 for(let j=0;j<100;++j){
   p.gold=0;p.kills=0;ctx.bag.length=0
   for(let n=0;n<kills;++n){
     elite.assign(m,rank());elite.coins(m,1,pvp);p.kills++;ctx.drop(m)
   }
   const sale=ctx.bag.reduce((v,i)=>{
     assert.ok(!i.echo&&!i.source&&i.level<=level+15)
     return v+i.sellGold
   },0)
   runs.push({gold:p.gold,total:p.gold+sale})
 }
 runs.sort((a,b)=>a.total-b.total)
 const avgGold=Math.round(runs.reduce((v,r)=>v+r.gold,0)/runs.length)
 const avgTotal=Math.round(runs.reduce((v,r)=>v+r.total,0)/runs.length)
 console.log(ctx.Frontier.special[zone].name,pvp?'PvP':'PvE',hero,level,kills,avgGold,avgTotal,runs[94].total,runs[99].total)
 assert.ok(runs[99].total<1000000)
}
console.log('OK · Elites, loot, passivas, exemplar, recarga e economia')
