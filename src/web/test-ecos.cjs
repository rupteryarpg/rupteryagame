// Teste determinístico e sem rede. Execute em src/web com node test-ecos.cjs.
'use strict'
const {readFileSync}=require('node:fs')
const assert=require('node:assert/strict'),vm=require('node:vm')
const read=f=>readFileSync(f,'utf8')
const armory=read('armory.js')
const data=JSON.parse(armory.split('\n')[1].split('=').slice(1).join('=').replace(/;$/,''))
const area={id:3,spawns:[1]},hero={level:149,gx:10,gy:10}
const math=Object.create(Math),mobs=[]
const w={...data,Image:class{},compactEffects:{},window:{addEventListener(){}},sheet:{},Math:math,worldTime:1,sprite(){},matchMedia:()=>({matches:true}),
 monsters:mobs,uid:0,p:hero,MOB_TYPES:{},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),
 Frontier:{huntAt:()=>area,sheltered:()=>false,nearGate:()=>false},portalAt:()=>false,walkable:()=>true,occupied:()=>false,
 center:(gx,gy)=>({gx,gy}),tileDistance:(a,b)=>Math.max(Math.abs(a.gx-b.gx),Math.abs(a.gy-b.gy)),
 log(){},notify(){},target:null,Armory:{entries:data.entries,saque:JSON.parse(read('saque.json'))}}
const original=JSON.stringify(data.entries),count=data.entries.length
vm.createContext(w)
vm.runInContext(read('eco-itens.js'),w)
assert.equal(JSON.stringify(data.entries.slice(0,count)),original)
w.Armory.book=new Map(data.entries.map(i=>[i.id,i]))
assert.equal(w.Armory.book.size,data.entries.length)
vm.runInContext(read('regras-hunt.js')+'\n'+read('ecos.js').replace('/* @json salas.json */null',()=>read('salas.json'))+'\nthis.e=Ecos',w)
const ids=Object.keys(w.window.RPEcosDados)
assert.equal(ids.length,6)
function quarter(a,b){
 for(const k of Object.keys(a))if(typeof a[k]==='object')quarter(a[k],b[k])
 else assert.equal(b[k],typeof a[k]==='number'?a[k]/4:a[k])
}
for(const id of ids){
 w.MOB_TYPES[id]={boss:true,hp:1200,dmg:120,xp:200,gold:80,bar:80,hitW:30}
 const items=data.entries.filter(i=>i.source==='eco-'+id.slice(2))
 assert.equal(items.length,8)
 const gear=items.filter(i=>i.slot)
 assert.equal(gear.length,5)
 assert(gear.some(i=>i.slot==='neck')&&gear.some(i=>i.slot==='ring'))
 for(const i of gear){
  const base=w.Armory.book.get(i.echoOf)
  assert(i.echo&&i.rank>=3&&i.chance>0&&i.chance<=.02)
  quarter(base.stats,i.stats)
  if(!/-(anel|amuleto)$/.test(i.id))assert.deepEqual(i.allowed,base.allowed)
 }
 assert.equal(items.find(i=>i.id.endsWith('-trofeu')).sellGold,100000)
 assert.equal(items.find(i=>i.id.endsWith('-parte')).sellGold,25000)
}
const e=w.e,gearNivel=id=>data.entries.filter(i=>i.source==='eco-'+id.slice(2)&&i.slot).map(i=>i.level)
for(const level of [49,50,149,400,401]){
 hero.level=level;e.restore({});e.choose(false);assert.equal(e.status().on,level>400)
 e.choose(true);assert.equal(e.status().on,level>=50)
 assert.equal(e.status().optional,level>=50&&level<=400)
}
assert.equal(e.nivel,50);assert.deepEqual([49,50,75,100,125,149,150,200].map(n=>Math.round(e.forca(n)*1000)/1000),[.5,.5,.625,.75,.875,.995,1,1]);hero.level=50;e.choose(true)
const mob={cfg:{}}
e.contact(mob);math.random=()=>.01;e.tick(59);assert.equal(mobs.length,0)
e.restore({ecos:e.snapshot()});assert(e.status().on)
e.contact(mob);e.tick(1);assert.equal(mobs.length,0)
for(const [n,id] of ids.entries()){
 const rolls=[.009,0,(n+.5)/6]
 math.random=()=>rolls.shift()??0
 e.contact(mob);e.tick(60);assert.equal(mobs.length,1)
 const m=mobs[0];assert.equal(m.id,id)
 assert(m.cfg.echo&&m.cfg.boss)
 assert(gearNivel(id).every(n=>20+Math.round((n-20)*55/150)===50),'as peças pedem o nível em que o Eco abre')
 m.dead=true;e.contact(m)
 // As cinco peças do Eco e a parte dele. A de um espaço que saiu do jogo (brinco) não cai.
 assert.equal(m.echoLoot.length,1+data.entries.filter(i=>i.slot&&i.source==='eco-'+id.slice(2)&&!w.Armory.saque.fora.includes(i.slot)).length)
 assert(m.echoLoot.every(i=>i.echo&&i.source==='eco-'+id.slice(2)))
 e.choose(false);assert.equal(mobs.length,0);e.choose(true)
}
const c=e.balance({hp:100,dmg:100}),m={cfg:c,hp:125,maxhp:125}
assert.equal(c.hp,125);assert.equal(c.dmg,82)
assert.equal(e.toLife(m,100),125)
assert.equal(Array.from({length:125},()=>e.toUnits(m,1)).reduce((a,b)=>a+b),100)
console.log('OK · 6 Ecos, 30 equipamentos, espólios, níveis, preferência, sorteios, vida e dano')

// Online, o navegador não sorteia nem decide saque: só mostra o Eco que o servidor mandou.
const pedidos=[]
w.window.RPWorld={live:()=>true,pvp:()=>true,risk:()=>true,doing:async(op,d)=>{pedidos.push([op,d.ligar])}}
hero.level=151;e.choose(true);assert.deepEqual(pedidos.at(-1),['ecos',true])
math.random=()=>0;e.contact(mob);e.tick(60);e.tick(60);assert.equal(mobs.length,0)
const zona=area.id,eco={id:'um',tipo:Object.keys(w.window.RPEcosDados)[0],nivel:151,hp:700,max:7000,area:zona}
e.server({...eco,area:zona+1});assert.equal(mobs.length,0)
e.server(eco);assert.equal(mobs.length,1);assert.deepEqual([mobs[0].hp,mobs[0].maxhp,mobs[0].sid],[700,7000,'um'])
e.server({...eco,hp:400});assert.equal(mobs.length,1);assert.equal(mobs[0].hp,400)
mobs[0].dead=true;e.contact(mobs[0]);assert.equal(mobs[0].echoLoot,undefined)
e.paid();e.server(null);assert.equal(mobs.length,1);e.clear();assert.equal(mobs.length,0)
e.server({...eco,id:'dois'});e.server(null);assert.equal(mobs.length,0)
console.log('OK · Ecos online seguem o servidor')
