// Vigia da vida (servidor/vigia.sql): anota quem vence sem perder vida e não muda o jogo. node vigia.cjs (RP_PG_URL usa um PostgreSQL local)
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL});await b.db.exec(ler('vigia.sql'));await b.db.exec(ler('vigia.sql')) // duas vezes: não muda nada
 let contas=0
 async function entrar(h='glad'){const u=await b.usuario();u.nick='Vigia '+(1000+ ++contas);u.h=h;await u.jogo('join',{class_id:h,nick:u.nick});u.n=0
  u.sync=(o={})=>u.jogo('sync',{class_id:h,x:1040,y:784,dir:3,...o});await u.sync({vida:150});return u}
 const max=async u=>+(await b.sql(`select ficha->>'hp' v from ${P}combate where user_id=$1`,[u.id]))[0].v
 const linhas=u=>b.sql(`select * from ${P}vigia where user_id=$1 order by id`,[u.id])
 const resumo=async u=>(await b.sql(`select * from ${P}vigia_resumo(1) where nick=$1`,[u.nick]))
 // Soma abates como somar_ganho faz; a vida entra pelo pedido de verdade.
 const mata=(u,n)=>b.sql(`update ${P}combate set estado=${P}somar_ganho(estado,'{"gold":0,"kills":0}',jsonb_build_object('gold',10,'kills',$2::int)) where user_id=$1`,[u.id,n])
 const fecha=async u=>{await b.sql(`update ${P}players set y=2048*14+800,x=1040 where user_id=$1`,[u.id]);await u.jogo('leave')}
 const vida=(u,v)=>u.sync({vida:v})

 const honesto=await entrar(),m=await max(honesto)
 for(let i=0;i<5;i++){await vida(honesto,m);await vida(honesto,Math.round(m*.4));await mata(honesto,10)}
 await fecha(honesto);let l=await linhas(honesto)
 assert.equal(l.length,1);assert.equal(l[0].abates,50);assert(Math.abs(l[0].perda-3)<.05,'perda '+l[0].perda);assert.equal(l[0].menor,40);assert.equal(l[0].area,14);assert.equal(l[0].em_party,false)
 assert.equal((await resumo(honesto))[0].suspeito,false)

 const cheio=await entrar();for(let i=0;i<5;i++){await vida(cheio,m);await vida(cheio,m);await mata(cheio,10)}
 await fecha(cheio);l=await linhas(cheio);assert.equal(l[0].abates,50);assert.equal(+l[0].perda,0);assert.equal(l[0].menor,100);assert.equal((await resumo(cheio))[0].suspeito,true)

 const pouco=await entrar();await vida(pouco,m);await mata(pouco,3);await fecha(pouco);assert.equal((await linhas(pouco)).length,0,'caçada curta não entra')

 const troca=await entrar();await vida(troca,m);await mata(troca,30);await troca.jogo('join',{class_id:'mage',nick:troca.nick})
 assert.equal((await b.sql(`select estado ? 'vigia' v from ${P}combate where user_id=$1`,[troca.id]))[0].v,false,'a conta não passa de um herói para outro')

 // Sala de chefe, sozinho: apanhou e não apanhou.
 await b.sql(`update ${P}cat_config set valor=valor||'{"horarios":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],"duracao_min":60}' where chave='salas'`)
 for(const [vidas,menor,perda,suspeito] of [[[100,70,90,55],55,.65,false],[[100,100,100],100,0,true]]){
  const u=await entrar(),e=await u.jogo('sala',{op:'enter',boss:'w_gryphon'});assert(e.run,'sala fechada '+JSON.stringify(e).slice(0,200));let s=0
  const luta=o=>u.jogo('sala',{op:'fight',run:e.run,x:1000,y:800,seq:++s,...o})
  for(const v of vidas)await luta({life:v})
  await b.sql(`update ${P}boss_rooms set health=1 where run=$1`,[e.run]);await b.passar(u,30)
  const r=await luta({life:vidas.at(-1),usos:[['a',0]],golpe:1});assert.equal(r.won,true,'não venceu')
  l=await linhas(u);assert.equal(l.length,1);assert.deepEqual([l[0].chefe,l[0].menor,+l[0].perda],['w_gryphon',menor,perda]);assert.equal((await resumo(u))[0].suspeito,suspeito)
 }
 // O navegador não lê nem escreve a vigia.
 await assert.rejects(b.db.transaction(async t=>{await t.exec('set local role authenticated');await t.query('select * from '+P+'vigia')}),/permission denied/)
 await assert.rejects(b.db.transaction(async t=>{await t.exec('set local role authenticated');await t.query('select * from '+P+'vigia_resumo(1)')}),/permission denied/)

 await b.db.exec(ler('desfazer-vigia.sql'));const fim=await entrar();await vida(fim,m);await vida(fim,20);await mata(fim,20);await fecha(fim)
 assert.equal((await b.sql("select to_regclass('rp_pixel_private.vigia') r"))[0].r,null)
 console.log('Vigia da vida: ok');await b.fechar();process.exit()
})().catch(e=>{console.log('FALHOU',e.stack);process.exit(1)})
