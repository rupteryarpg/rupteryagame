// Pedidos realmente simultâneos, num PostgreSQL com várias conexões.
// Uso: RP_PG_URL=postgres://postgres@127.0.0.1:5544/postgres node servidor/teste/concorrencia.cjs [jogadores] [segundos]
'use strict'
const assert=require('node:assert/strict'),{criar}=require('./banco.cjs')
const [,,JOG='24',SEG='10']=process.argv,P='rp_pixel_private.'
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL})
 const erros=[],mudar=(u,h,o)=>b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,JSON.stringify(o)])
 const ficha=async(u,h)=>(await b.sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,h]))[0].c
 let contas=0;async function novo(h,o){const u=await b.usuario();u.h=h;u.n=0;u.nick='Teste '+(1000+ ++contas);await u.jogo('join',{class_id:h,nick:u.nick});await mudar(u,h,o);await u.jogo('join',{class_id:h,nick:u.nick})
  u.sync=e=>u.jogo('sync',{class_id:h,x:u.x??1040,y:u.y??784,dir:3,...e});await u.sync();return u}
 // 1. Quarenta pedidos iguais no mesmo instante, com saldo ou item para um só.
 const juntos=(n,fn)=>Promise.all(Array.from({length:n},()=>fn().catch(e=>({falha:e.message}))))
 for(let volta=0;volta<5;volta++){
  const u=await novo('glad',{gold:30,bag:['eco-demon-trofeu','ferro-ritual'],pots:1,equipment:{weapon:'espada-da-vigilia'}})
  let r=await juntos(40,()=>u.jogo('comprar',{item:'espada-da-vigilia'}));assert.equal(r.filter(x=>x.ok).length,1,'compra dupla')
  r=await juntos(40,()=>u.jogo('vender',{posicao:0,item:'eco-demon-trofeu'}));assert.equal(r.filter(x=>x.ok).length,1,'venda dupla')
  await b.sql(`delete from ${P}ritmo`)
  r=await juntos(40,()=>u.jogo('pocao'));assert.equal(r.filter(x=>x.ok).length,1,'poção dupla')
  r=await juntos(40,()=>u.jogo('forjar',{slot:'weapon'}));assert.equal(r.filter(x=>x.ok).length,1,'forja dupla')
  const c=await ficha(u,'glad');assert.deepEqual([c.gold,c.pots,c.equipment.weapon],[10+100000-20,0,'espada-da-vigilia~1'])
  const l=await b.sql(`select antes,depois from ${P}livro_razao where user_id=$1 order by id`,[u.id]);for(let i=2;i<l.length;i++)assert.equal(l[i].antes,l[i-1].depois,'livro fora de ordem')
 }
 console.log('Pedidos iguais simultâneos: compra, venda, poção e forja passam uma vez só')
 // 2. Muitos jogadores na mesma hunt, batendo nas mesmas criaturas, cada um com dois pedidos ao mesmo tempo e os lances da luta (luta-junta.sql).
 const campo=b.criaturas.filter(c=>Math.floor(c[3]/64)===14),us=[]
 for(let i=0;i<+JOG;i++){const u=await novo(['arch','mage','glad','viking'][i%4],{level:140,bag:[]});const c=campo[i%6];u.x=c[2]*32+16;u.y=c[3]*32+16;await b.sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,u.x,u.y]);us.push(u)}
 const g0=Number((await b.sql(`select sum(generation) g from ${P}olimpo_spawns`))[0].g),tempos=[],fim=Date.now()+SEG*1000;let chegou=0
 await Promise.all(us.map(async u=>{
  let vistas=[]
  while(Date.now()<fim){
   const t0=performance.now(),proximas=vistas.filter(m=>!m[3]).slice(0,8)
   const pacote={batch:++u.n,usos:[['a',0],['q',0],['r',0]],hits:proximas.map(m=>[m[0],m[1],3]),poses:proximas.map(m=>[m[0],u.x,u.y,null,false]),ouvi:u.ouvi||0,vp:100,
    lances:proximas.slice(0,3).map((m,i)=>[u.n*10+i,20,'m',m[0],m[1],0,0,u.x>>5,u.y>>5,(u.x>>5)+1,u.y>>5,400,150,0,u.id])}
   const pedido=()=>u.sync(pacote).catch(e=>{erros.push(e.message);return null})
   const r=await Promise.all([pedido(),Math.random()<.2?pedido():null,Math.random()<.1?u.jogo('pocao').catch(e=>erros.push(e.message)):null,
    u.jogo('luta',{ouvi:u.ouvi||0,vp:100,lances:[[u.n*10+9,5,'h','a',null,u.x,u.y,u.x+64,u.y,1,0]]}).catch(e=>erros.push(e.message))])
   tempos.push(performance.now()-t0);if(r[0]){vistas=r[0].mobs;u.ouvi=r[0].agora;for(const x of r[0].luta||[])chegou+=x[2].length}await new Promise(ok=>setTimeout(ok,Math.max(0,200-(performance.now()-t0))))
  }
 }))
 await Promise.all(us.map(u=>u.sync()))
 const g1=Number((await b.sql(`select sum(generation) g from ${P}olimpo_spawns`))[0].g),abates=Number((await b.sql(`select sum((data->'characters'->active->>'kills')::int) k from ${P}world_accounts where user_id=any($1)`,[us.map(u=>u.id)]))[0].k)
 tempos.sort((a,b)=>a-b)
 console.log(JOG+' jogadores por '+SEG+' s: '+tempos.length+' ciclos, '+(g1-g0)+' mortes no mapa, '+abates+' abates pagos, resposta típica '+tempos[tempos.length>>1].toFixed(0)+' ms, pior 5% '+tempos[Math.floor(tempos.length*.95)].toFixed(0)+' ms, '+chegou+' lances repassados')
 console.log('Erros:',Object.entries(erros.reduce((o,e)=>(o[e]=(o[e]||0)+1,o),{})))
 assert.equal(abates,g1-g0,'cada morte paga uma vez');assert(chegou>0,'nenhum lance chegou');assert.equal(erros.filter(e=>!/rapido_demais/.test(e)).length,0)
 // 3. Fila por andar (fila-por-andar.sql): party, solo e quem troca de andar no meio da luta, cada andar com a sua fila. Nenhuma morte
 //    paga duas vezes nem esquecida, nenhum pedido preso esperando outro, e quem chega a outro andar vê o que já aconteceu lá.
 const andares=[14,15,16].map(k=>b.criaturas.filter(c=>Math.floor(c[3]/64)===k)).filter(l=>l.length),vs=[],falhas=[]
 for(let i=0;i<+JOG;i++){const u=await novo(['arch','mage','glad','viking'][i%4],{level:140,bag:[]});u.andar=i%andares.length;vs.push(u)}
 const pousa=async(u,k)=>{const c=andares[k][(u.pos=(u.pos||0)+1)%4];u.andar=k;u.x=c[2]*32+16;u.y=c[3]*32+16;await b.sql(`update ${P}players set updated_at=now()-interval '1 minute' where user_id=$1`,[u.id])}
 for(const u of vs)await pousa(u,u.andar)
 for(let i=0;i+1<vs.length;i+=6){const [{id}]=await b.sql(`insert into ${P}parties(leader_id) values($1) returning id`,[vs[i].id]);await b.sql(`insert into ${P}party_members(user_id,party_id) values($1,$3),($2,$3)`,[vs[i].id,vs[i+1].id,id])}
 const soma=async()=>[Number((await b.sql(`select sum(generation) g from ${P}olimpo_spawns`))[0].g),Number((await b.sql(`select sum((select sum((h.value->>'kills')::int) from jsonb_each(data->'characters') h)) k from ${P}world_accounts where user_id=any($1)`,[vs.map(u=>u.id)]))[0].k)]
 const antes=await soma(),termina=Date.now()+SEG*1000;let trocas=0,partes=0
 await Promise.all(vs.map(async u=>{let vistas=[]
  while(Date.now()<termina){
   if(Math.random()<.04){await pousa(u,(u.andar+1)%andares.length);vistas=[];trocas++}
   const perto=vistas.filter(m=>!m[3]).slice(0,8),pacote={batch:++u.n,usos:[['a',0],['q',0],['r',0]],hits:perto.map(m=>[m[0],m[1],4]),poses:perto.map(m=>[m[0],u.x|0,u.y|0,null,false])}
   const r=await Promise.all([u.sync(pacote).catch(e=>{falhas.push(e.message)}),Math.random()<.15?u.sync(pacote).catch(e=>{falhas.push(e.message)}):null])
   for(const x of r)for(const q of x?.premios||[])if(q.i!=='eco')partes++
   if(r[0])vistas=r[0].mobs;await new Promise(ok=>setTimeout(ok,60))
  }}))
 const depois=await soma(),pend=Number((await b.sql(`select count(*) n from ${P}olimpo_shares`))[0].n)
 console.log(JOG+' jogadores em '+andares.length+' andares por '+SEG+' s: '+(depois[0]-antes[0])+' mortes, '+(depois[1]-antes[1])+' abates pagos, '+trocas+' trocas de andar, sobras '+pend,'· erros',Object.entries(falhas.reduce((o,e)=>(o[e]=(o[e]||0)+1,o),{})))
 const naParty=Number((await b.sql(`select count(*) n from ${P}party_members`))[0].n)
 assert(depois[0]>antes[0],'ninguém morreu');assert(depois[1]-antes[1]+pend>=depois[0]-antes[0],'morte sem pagamento');assert(naParty>0)
 assert.equal(falhas.filter(e=>!/rapido_demais/.test(e)).length,0)
 await b.fechar()
})().catch(e=>{console.error(e);process.exit(1)})
