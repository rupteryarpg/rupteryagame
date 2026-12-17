'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const read = name => fs.readFileSync(name,'utf8')
const P = vm.runInNewContext(read('progressao.js')+'\nProgressao')
const noite = 8*3600*1000

// O excedente da última unidade de XP atravessa a faixa sem multiplicar o lote todo.
assert.equal(Array.from({length:14},(_,i)=>P.custo(i+1)).reduce((a,b)=>a+b),37800)
assert.deepEqual([1,350,351,400,401,450,451,1001].map(P.taxa),[35,35,25,25,17,17,13,13])
for(const n of [1,350,400,450,1000,12000]){
  const h={level:n,xp:P.custo(n)-P.taxa(n)}
  P.avancar(h,2)
  assert.deepEqual(h,{level:n+1,xp:P.taxa(n+1)})
}
const lote={level:349,xp:2000},unitario={...lote}
P.avancar(lote,50000000)
for(let i=0;i<5000;i++)P.avancar(unitario,10000)
assert.deepEqual(lote,unitario)
assert.equal(P.saldo({xp:325},11),P.custo(11)/2)
assert.equal(P.saldo({xp:325,jornada:{v:1}},11),325)

for(const [id,magia,distancia] of [['arch',5,10],['mage',4,10],['pyro',4,10],['glad',3,3]]){
  const j=P.ler(null,{},id)
  assert.equal(P.ritmo(id,'distance'),distancia)
  j.treino=true;j.foco='magic'
  assert.equal(P.treinar(j,id,1999),0)
  assert.equal(P.treinar(j,id,1),1)
  assert.equal(P.treinar(j,id,noite),99)
  assert.equal(j.skills.magic,400*magia)
  assert.equal(j.estoque.distance,100)
  assert.equal(j.treino,false)
  assert.equal(P.treinar(j,id,noite),0)
}
const j=P.ler(null,{},'mage')
const item={requiresSkills:{magic:1,armor:1}}
assert.match(P.requisito(item,j),/Magic Level 1/)
P.praticar(j,'mage','magic',250)
assert.match(P.requisito(item,j),/Armor 1/)
P.praticar(j,'mage','armor',250)
assert.equal(P.requisito(item,j),'')
assert.equal(P.bonus('mage',P.niveis(j)).spell,2)
assert.equal(P.bonus('glad',P.niveis(j)).def,1)
assert.equal(P.distancia('arch'),5)
assert.equal(P.distancia('mage'),3)
assert.equal(P.distancia('glad'),1)
const mobs={liz:{level:1,gold:5,xp:8},chefe:{boss:true},guarda:{passive:true}}
P.registrar(j,'liz',249)
assert.equal(P.pontos(j,mobs),0)
P.registrar(j,'liz')
assert.equal(P.pontos(j,mobs),5)
P.registrar(j,'liz',1000)
assert.equal(P.pontos(j,mobs),5)
const rota={duracao:60000,amostras:Array(5).fill(['liz',2]),pratica:{magic:6,armor:1}}
for(const t of [noite,3*noite]){
  const h=P.projetar(rota,t,mobs)
  assert.equal(h.q,t/12000)
  assert.equal(h.xp,4*h.q)
  assert.equal(h.ouro,2*h.q)
  assert.equal(h.abates.liz,h.q)
  assert.equal(h.pratica.magic,6*t/60000)
}
for(const id of ['chefe','guarda','erro'])assert(!P.projetar({...rota,amostras:Array(5).fill([id,1])},noite,mobs))
assert(!P.projetar({...rota,duracao:59999},noite,mobs))
assert(!P.projetar({...rota,amostras:rota.amostras.slice(1)},noite,mobs))
assert(!P.projetar(rota,-1,mobs))

// Reutiliza a lista real de classes de criaturas e a herança das variantes.
const game=read('game.js')
const areas=vm.runInNewContext(game.slice(game.indexOf('const FRONTIERS ='),game.indexOf('const topY='))+'\nFRONTIERS')
const tipos=Object.fromEntries(areas.flatMap(z=>z.list.map(m=>[m.id,m])))
const variantes=game.split('for(const [key,name,slot,depths,height,kind] of ')[1].split('){')[0]
for(const [key,,slot] of vm.runInNewContext(variantes))tipos['w_'+key]=tipos['w_'+slot]
const alteracoes=file=>Array.from(read('servidor/'+file+'.sql').matchAll(/\('([a-z_0-9]+)',(\d+),(\d+)\)/g),([,k,a,b])=>[k,+a,+b])
const todos=alteracoes('progressao')
assert.equal(new Set(todos.map(([id])=>id)).size,41)
assert.deepEqual(alteracoes('reverter-progressao'),todos.map(([id,a,b])=>[id,b,a]))
for(const [id,,hp] of todos){
  const m=tipos[id]
  const ficha=P.criatura(id,m?.level,m?.boss)
  assert.equal(ficha.hp,hp,id)
  assert(ficha.dmg>0 && ficha.xp>0)
}
console.log('Progressão, taxas, skills, requisitos, treino, bestiário, 8 h e 24 h idle e 41 espécies verificadas.')

// Predefinições e ajustes separados por personagem, inclusive em perfis antigos.
for(const id of Object.keys(P.curvas)){
  const antigo=P.ler({jornada:{v:1}},mobs,id)
  const [base,seguro,intenso]=P.modelos(id)
  assert.deepEqual(antigo.bot,base.bot)
  assert.equal(antigo.bonecos,1)
  assert(seguro.bot.hp>base.bot.hp&&base.bot.hp>intenso.bot.hp)
  assert(seguro.bot.evitarChefes)
  if(P.distancia(id)===1){
    assert.equal(base.bot.modo,'box')
    assert(seguro.bot.grupo<base.bot.grupo&&base.bot.grupo<intenso.bot.grupo)
  }else{
    assert.equal(base.bot.modo,'kite')
    assert.equal(seguro.bot.encostados,0)
    assert(intenso.bot.encostados>0)
  }
  const config=P.regras(id,{...base.bot,hp:77,reserva:3})
  const restaurado=P.ler({jornada:{...antigo,perfil:3,perfis:[{nome:'  Caça  da noite   ',bot:config}],bot:config}},mobs,id)
  assert.equal(restaurado.perfil,3)
  assert.equal(restaurado.perfis[0].nome,'Caça da noite')
  restaurado.bot.hp=90
  assert.equal(restaurado.perfis[0].bot.hp,77)
  assert.notEqual(P.modelos(id)[0].bot.hp,90)
}
const b=P.regras('mage',{modo:'kite',grupo:18,distancia:7,encostados:-4,vida:'auto',reserva:2})
assert.equal(b.grupo,8)
assert.equal(b.distancia,3)
assert.equal(b.encostados,0)
const vitais={hp:b.hp,mp:b.mp,maxhp:100,maxmp:100}
assert.equal(P.dose(b,vitais,{cinto:3,bolsa:3,mana:3}),'cinto')
assert.equal(P.dose(b,vitais,{cinto:2,bolsa:3,mana:3}),'bolsa')
assert.equal(P.dose(b,vitais,{cinto:2,bolsa:2,mana:3}),'mana')
assert.equal(P.dose(b,vitais,{cinto:2,bolsa:2,mana:2}),null)
assert.equal(P.dose(b,{...vitais,hp:b.hp+1,mp:b.mp+1},{cinto:99,mana:99}),null)
assert.equal(P.dose({...b,vida:'off',mana:false},vitais,{cinto:99,mana:99}),null)
const gastos=P.projetar({...rota,doses:{cinto:2,mana:1}},120000,mobs)
assert.equal(gastos.doses.mana,2)
assert.equal(gastos.doses.cinto,4)
// Uma amostra anterior ao ajuste podia registrar 60 ocorrências por minuto.
const densa={...rota,pratica:{magic:60,armor:60}}
const longa=P.projetar(densa,noite,mobs)
assert.equal(longa.pratica.armor,19200)
assert.equal(longa.pratica.magic,28800)
assert.equal(P.projetar(rota,noite,mobs).pratica.armor,480)
for(const [id,ritmo] of Object.entries({glad:8,cent:8,dwarf:8,viking:8,sam:5,arch:5,mage:4,pyro:4})){
  assert.equal(P.ritmo(id,'armor'),ritmo)
  const ficha=P.ler(null,{},id)
  P.praticar(ficha,id,'armor',longa.pratica.armor)
  assert.equal(ficha.skills.armor,19200*ritmo)
  ficha.foco='armor';ficha.treino=true;ficha.bonecos=8
  P.treinar(ficha,id,2000)
  assert.equal(ficha.skills.armor,(19200+32)*ritmo)
}
for(let n=0;n<=1000;n++){
  const bonus=P.protecao(n)
  assert(bonus.def<=30&&bonus.mdef<=15)
  assert(bonus.def>=P.protecao(Math.max(0,n-1)).def)
  if(n<=10)assert.equal(bonus.def,n)
  assert.equal(bonus.mdef,Math.floor(bonus.def/2))
}
const veterano=P.ler(null,{},'glad')
for(let i=0;i<100;i++)veterano.skills.armor+=Math.ceil(1000*1.12**i)
const salvo=P.ler({jornada:veterano},{},'glad')
assert.equal(P.niveis(salvo).armor,100)
assert.equal(P.bonus('glad',P.niveis(salvo)).def,26)
assert.equal(P.bonus('glad',P.niveis(salvo)).mdef,13)
assert.equal(P.requisito({requiresSkills:{armor:100}},salvo),'')
assert.match(P.requisito({requiresSkills:{armor:101}},salvo),/atual 100/)
for(let bonecos=1;bonecos<=8;bonecos++){
  const j=P.ler(null,mobs,'glad')
  j.foco='armor';j.bonecos=bonecos;j.treino=true
  const offline=structuredClone(j)
  const primeiro=Math.ceil(2000/bonecos)
  P.treinar(j,'glad',primeiro-1)
  assert.equal(j.bloqueios,0)
  P.treinar(j,'glad',1)
  assert.equal(j.bloqueios,1)
  const retomado=P.ler({jornada:j},mobs,'glad')
  for(let i=0;i<600;i++)P.treinar(retomado,'glad',371)
  P.treinar(offline,'glad',noite)
  assert.equal(retomado.bloqueios,100*bonecos)
  assert.equal(retomado.skills.armor,3200*bonecos)
  assert.equal(retomado.skills.armor,offline.skills.armor)
  assert.equal(retomado.estoque.armor,0)
  assert.equal(retomado.treino,false)
}
console.log('24 predefinições, doses, reserva e treino de escudo com 1 a 8 bonecos verificados.')
