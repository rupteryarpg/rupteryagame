// Exercita a simulação sem entrada na rede, relógio de vídeo ou contas.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm')
const source=fs.readFileSync(path.join(__dirname,'src/combate.js'),'utf8')
const suite=()=>{
 const jobs=Object.keys(classes),wins=new Set(),parties=new Set()
 let top=0
 const seen=new Set()
 for(let n=0;n<32;n++){
  memory={}
  const profile={job:jobs[n%jobs.length],name:'Keldor',guild:'Corvos'}
  game=create(n*1469+175,profile)
  const [ours,b,c]=game.teams,hero=ours.heroes[0]
  assert.equal(hero.job,profile.job)
  assert.equal(hero.name,profile.name)
  const actors=game.teams.flatMap(t=>t.heroes)
  assert.equal(actors.length,30);assert.equal(new Set(actors.map(a=>a.name)).size,30)
  for(const team of game.teams){
   assert.equal(team.heroes.length,10)
   assert.equal(new Set(team.heroes.map(a=>a.job)).size,8)
   assert(team.heroes.every(p=>p.gear===PROFILE&&p.gear.level===100))
   assert.equal(ours.heroes.map(a=>a.job).sort().join(','),team.heroes.map(a=>a.job).sort().join(','))
  }
  parties.add(ours.heroes.map(p=>p.job).join(','))
  let last='',played=0
  while(game.mode!=='result'){
   tick();assert(++played<6100)
   if(game.mode!=='play')continue
   seen.add(game.skill)
   assert(game.fx.every(f=>f.id===0))
   assert.equal(BOSS_HP-game.hp,game.teams.reduce((v,t)=>v+t.damage,0))
   const k=game.skill
   // Metade das execuções usa comandos de um jogador que acompanha os avisos.
   if(n%2===0){
    if(k!==last&&!(game.seq===6&&k==='rest')){
     hero.target=safeSlot(ours,hero)
     if(dangerous(ours,hero))dash()
    }
    if(hero.hp<750)potion()
    if(k!=='anchor'&&k!=='wave')power(ours,hero)
   }
   last=k
  }
  assert.equal(game.hp,0)
  assert(!game.timeout)
  assert.equal(Math.max(...game.teams.map(t=>t.damage)),game.winner.damage)
  wins.add(game.winner.name)
  if(game.winner===ours)top++
  assert(bonusUntil(game.winner.name)>Date.now()+BUFF_MS-5000)
 }
 for(const k of ['salvo','breath','echo','wave','anchor','open'])assert(seen.has(k))
 assert(parties.size>20);assert.equal(wins.size,3);assert(top>0)
 console.log('32 partidas. Oito classes, 3 × 10 vagas, ranking, fases, bônus e isolamento OK. Vitórias da equipe local',top)
}
vm.runInNewContext(source+'\n('+suite.toString()+')()',{console,assert,localStorage:{getItem:()=>null,setItem:()=>{}},motion:()=>({})})
