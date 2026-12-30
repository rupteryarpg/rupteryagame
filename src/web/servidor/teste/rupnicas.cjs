'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const P='rp_pixel_private.',lista=require('../../rupnicas.json'),tag='b'.repeat(24),arma='arma-novica-de-kadesh-ael~12'
;(async()=>{
 const b=await require('./banco.cjs').criar({trancar:true}),sql=b.sql,one=async(q,a)=>(await sql(q,a))[0]
 try{
  assert.equal(new Set(lista.map(l=>l[0])).size,40)
  await b.db.exec(fs.readFileSync(path.join(__dirname,'../rupnicas.sql'),'utf8'))
  const hero=n=>({level:58,equipment:{weapon:arma},starKeys:{equipment:{weapon:tag}},joias:{[tag]:{s:2,p:[],r12:n}}})
  const ficha={hp:2400,mp:1000,def:130,mdef:140,roubo:4,crit:10}
  const hit=(n,{st={mp:500},v=10,boss=false,t=8,id='A',peso=1,c=hero(n)}={})=>one(
   `select estado,valor::float8 valor from ${P}rupnica_hit($1,100,$2,$3,$4,$5,$6,$7,false,$8,$9)`,[JSON.stringify(st),JSON.stringify(c),JSON.stringify(ficha),id,v,50*v,boss,peso,t])
  await sql("select setseed(.42)")
  for(let n=1;n<=40;n++){
   const c=hero();c.starKeys.equipment.weapon=(n-1).toString(16).padStart(24,'0')
   assert.equal((await one(`select ${P}rupnica_id($1) id`,[JSON.stringify(c)])).id,n)
   let st={mp:500},ativou=false
   for(let i=0;i<60;i++){
    const args={st,t:8+i,v:[100,52,10,20,50,80,9,99][i%8],peso:i%2+1,id:i%8===7?'B':'A'}
    const x=await hit(n,args),y=await hit(n,{...args,boss:true})
    assert(y.valor>=100&&y.valor<=115,n+' chefe '+y.valor)
    if(x.valor>100){
     assert.equal(x.estado.r12ate,args.t+60,n+' início')
     assert.equal((await hit(n,{...args,st:x.estado,t:args.t+59.999})).valor,100,n+' recarga')
    }
    st=x.estado;ativou||=x.valor>100
    if(ativou&&i>=8)break
   }
   assert(ativou,lista[n-1][0])
  }
  assert.equal((await hit(1)).valor,500)
  assert.equal((await hit(1,{v:10.01})).valor,100)
  assert.equal((await hit(1,{boss:true})).valor,115)
  const c=hero(1);c.equipment.weapon=arma.replace('~12','~11')
  assert.equal((await hit(1,{c})).valor,100)
  const mp=await hit(32);assert.equal(mp.estado.mp,560)
  assert.equal((await hit(32,{st:mp.estado,t:11})).estado.mp,560)
  assert.equal((await hit(32,{st:mp.estado,t:67.99})).estado.mp,560)
  assert.equal((await hit(32,{st:mp.estado,t:68})).estado.mp,620)
  assert.equal((await hit(1,{st:mp.estado,t:67.99})).valor,100)
  const u=await b.usuario(),ch='clerig',entrar=()=>u.jogo('join',{class_id:ch,nick:'Luz Antiga'})
  await entrar()
  await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,clerig}',(data->'characters'->'clerig')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify({...hero(1),runas:{tem:{vida:1},usa:["vida"]}})])
  await entrar()
  const m=b.criaturas.find(v=>v[1]==='cs_guarda'),x=m[2]*32+48,y=m[3]*32+16
  const sync=extra=>u.jogo('sync',{class_id:ch,x,y,dir:3,vida:50,...extra})
  await sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,x,y]);await sync()
  const i=m[0]+100000*(await one(`select copia from ${P}players where user_id=$1`,[u.id])).copia
  await b.passar(u,35)
  await sql(`update ${P}combate set ficha=ficha||'{"atk":5,"crit":0,"bonus":{}}',ficha_ate=now()+interval '1 hour' where user_id=$1`,[u.id])
  const g=await one(`update ${P}olimpo_spawns set hp=maxhp/10,wakes=null,x=null,y=null where i=$1 returning generation`,[i])
  const res=await sync({batch:1,usos:[['a',0]],hits:[[m[0],g.generation,1]]})
  assert(!res.erro,res.erro)
  const fim=await one(`select generation from ${P}olimpo_spawns where i=$1`,[i]);assert.equal(fim.generation,g.generation+1)
  await b.db.exec(fs.readFileSync(path.join(__dirname,'../progressao-armas.sql'),'utf8'))
  assert.equal(res.relogio.id,1)
  assert(Math.abs(res.relogio.p-res.relogio.t-60)<0.05)
  assert.equal(res.curaRuna,true)
  assert.equal(+res.relogio.r.vida,res.relogio.t+60)
  const relogio=(await entrar()).relogio
  assert.equal(+relogio.r.vida,+res.relogio.r.vida)
  assert.equal(relogio.p,res.relogio.p)
  const volta=await one(`select ${P}troca_recargas(${P}troca_recargas('{"run":{"vida":70},"r12ate":75,"mp":15}','clerig','glad'),'glad','clerig') st`)
  assert.equal(volta.st.run.vida,70);assert.equal(volta.st.r12ate,75);assert(!volta.st.mp)
  const ferreiro=await b.usuario()
  await ferreiro.jogo('join',{class_id:ch,nick:'Forja Nova'})
  await ferreiro.jogo('sync',{class_id:ch,x:1040,y:784,dir:3,vida:600})
  const base=arma.split('~')[0]
  const {c:nova}=await one(`select ${P}guardar('{"bag":[]}', $1) c`,[base])
  const chave=nova.starKeys.bag[0]
  let j=nova.joias[chave]
  assert.deepEqual(j.a,{});assert.deepEqual(j.forjaNova,[])
  for(let grau=1;grau<=12;grau++){
   const item=base+(grau>1?'~'+(grau-1):'')
   const h={level:58,gold:1000000,bag:['ferro-ritual','ferro-ritual','ferro-ritual','aco-estelar','nucleo-de-ruptura'],equipment:{weapon:item},starKeys:{equipment:{weapon:chave},bag:{}},joias:{[chave]:{...j,e:100}}}
   await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,clerig}',(data->'characters'->'clerig')||$2::jsonb),rev=rev+1 where user_id=$1`,[ferreiro.id,JSON.stringify(h)])
   const r=await ferreiro.jogo('forjar',{slot:'weapon'})
   assert(!r.erro,r.erro)
   const anterior=j.forjaNova
   j=r.heroi.joias[chave]
   assert.deepEqual(j.forjaNova.slice(0,anterior.length),anterior)
   assert.equal(j.forjaNova.length,Math.min(4,Math.floor(grau/2)))
   assert.equal(Object.keys(j.a).length,j.forjaNova.length)
   for(const [idx,l] of j.forjaNova.entries()){
    assert.equal(l.g,2*idx+2);assert.equal(j.a[l.k],l.v);assert(l.r>=0&&l.r<=4)
   }
   assert.equal(!!j.r12,grau===12)
  }
  assert.equal((await ferreiro.jogo('reencantar',{slot:'weapon',item:arma})).erro,'nao_encanta')
  console.log('Forja de +0 até +12, permanência, cura e reconexão OK')
  console.log('40 passivas, marcas antigas, limite de chefes, recarga e execução no Cais OK')
 }finally{await b.fechar()}
})().catch(e=>{console.error(e);process.exitCode=1})
