// Verificação offline. Não exige servidor, contas, pacote de arte ou biblioteca de imagens.
// Na pasta src/web, rode node ferramentas/confere-nightmare.cjs
'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')
const rules=JSON.parse(read('rupturas.json')),txt=read('sprites-pesadelos.js')
const RAW=JSON.parse(txt.slice(txt.indexOf('{'),txt.lastIndexOf('}')+1))
const src=read('game.js')
const unit=[
 ['lago',908,'q_carrasco','O Algoz do Lago',18,['marcha','execucao','presenca','marchaferida']],
 ['tear',909,'q_tecelao','O Pesadelo',21,['garras','sono','pesadelo']],
 ['serra',910,'q_acougueiro','O Açougueiro',18,['motor','serra','zigue','zigue2']]
]
const C={RAW,walkable:(x,y)=>x>0&&x<50&&y>=6&&y<=10,
 zones:Array.from({length:22},()=>Array(60).fill(1)),clamp:(x,l,h)=>Math.max(l,Math.min(h,x)),
 center:(gx,gy)=>({gx,gy,x:gx*32+16,y:gy*32+16})}
// Usa o montador de golpes e o cálculo de gestos que entram no cliente, em uma sala de teste.
const engine=read('chefes-golpes.js').replace('// @include golpes-pesadelos.js',()=>read('golpes-pesadelos.js'))
const end=engine.indexOf('const posa=')
assert(end>0)
vm.runInNewContext(engine.slice(0,end)+'\nthis.monta=monta;this.gesto=gesto',C)
// Milissegundo do pacote em que cada parte do golpe tem de estar: é o contato que o dono desenhou. Na marcha, só o último passo bate com a arma.
const CONTATO={marcha:[1659],marchaferida:[1659],execucao:[1620],presenca:[1439,1934,1439],garras:[922,1413,1912],sono:[1786],pesadelo:[1735,2277],motor:[2110],serra:[1722,1932,2142]}
let frames=0,casos=0
for(const [mundo,mapa,id,nome,hit,magias] of unit){
 const u=RAW[id],m=rules.mundos[mundo]
 assert.equal(m.mapa,mapa);assert.equal(m.chefe,id)
 assert(src.includes("'"+id+"','"+nome+"'"))
 assert.deepEqual(u.ritmo,[[.82,hit]])
 assert.equal(new Set(u.anims.walk.seq).size,8)
 const idle=u.anims.idle
 assert.equal(idle.cols,1,'Retrato da ruptura não deve pegar a pose seguinte')
 assert.equal(idle.w,84+2*m.cabeca[0])
 assert(idle.h>=62+m.cabeca[1])
 for(const key of ['idle','walk','attack','hurt','death','attack2','attack3','attack4',...(id==='q_acougueiro'?['tonto']:[])]){
  const a=u.anims[key],v=Buffer.from(a.src.split(',')[1],'base64')
  assert.equal(v.toString('ascii',8,16),'WEBPVP8L')
  const wh=v.readUInt32LE(21),w=(wh&16383)+1,h=((wh>>>14)&16383)+1
  assert.equal(a.n,a.seq.length);assert.equal(key.startsWith('attack')?a.n:undefined,a.q?.length)
  const count=Math.max(...a.seq)+1
  assert.equal(w,a.w*a.cols);assert.equal(h,a.h*Math.ceil(count/a.cols))
  assert(a.seq.every(i=>Number.isInteger(i)&&i>=0&&i<count))
  if(key.startsWith('attack')){
   const pts=Object.values(u.pontos[key]);assert.equal(pts.length,2)
   for(const p of pts)assert(p.length===2*count&&p.every(Number.isFinite))
  }
  frames+=a.n
 }
 for(const type of magias)for(const s of [1,-1])for(const seq of [0,1])for(const n of [1,2,3])for(const x of s===1?[18,46,2]:[18,4,48]){
  const o={id,seq,cfg:{zone:1}}
  const h=C.monta(o,{type},{gx:x,gy:8},{gx:x+s*3,gy:8},[{gx:x,gy:7},{gx:x-s,gy:9}].slice(0,n-1))
  const N=C.gesto(o,h)
  assert(N.length&&h.fases.length)
  for(const [i,[t,f,k]] of N.entries()){
   assert(i===0?t===0:t>N[i-1][0]);assert(Number.isInteger(f)&&f>=0&&f<u.anims[k].n)
  }
  // No instante do dano o corpo está no quadro do contato, com a arma acima do chão.
  const quando=/^marcha/.test(type)?[h.fases.at(-1)]:h.fases
  if(CONTATO[type])quando.forEach((q,i)=>{
   const k=N.findLastIndex(v=>v[0]<=q.t+1e-9),a=u.anims[N[k][2]],ms=a.q[N[k][1]]
   assert(Math.abs(N[k][0]-q.t)<1e-9,type+' sem quadro no instante do dano')
   assert.equal(ms,CONTATO[type][type==='serra'?q.contato:i],type+' fora do contato')
   for(const p of Object.values(u.pontos[N[k][2]]))assert(p[2*a.seq[N[k][1]]+1]>=0,type+' com a arma embaixo do chão')
  })
  casos++
 }
}
console.log('Nightmare OK · '+unit.length+' chefes · '+frames+' quadros · '+casos+' cenários')
