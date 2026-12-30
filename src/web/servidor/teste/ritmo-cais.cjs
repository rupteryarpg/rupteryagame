// Ensaio local de combate. A conta é temporária, sem credenciais nem dados de jogador.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.',H=require('../../hunts.json')
const ler=k=>fs.readFileSync(path.join(__dirname,'..',k+'.sql'),'utf8')
const cais=['cs_cao','cs_viuva','cs_guarda']
const ficha={kind:'holy',atk:201,poder:1.03,magico:11,habilidade:3,crit:5,critdano:16.5,verdadeiro:6,
 elementos:{ice:12,fire:2},bonus:{ice:31,nature:8},cad:{cs_cao:1,cs_viuva:1,cs_guarda:1},
 runas:[{k:'fogo',v:45,el:'fire',volta:10}]}
async function testar(){
 const b=await criar({trancar:true}),sql=b.sql,um=async(q,v)=>(await sql(q,v))[0]
 try{
  const muda=async nome=>b.db.exec(ler(nome)),ida=()=>muda('ritmo-cais'),volta=()=>muda('desfazer-ritmo-cais')
  const foto=()=>sql(`select id,resist,vida,unidades,xp,ouro,def,mdef from ${P}cat_criaturas order by id`)
  const comparar=async perc=>{
   const L=await foto(),map=new Map(L.map(x=>[x.id,x]))
   for(const [id,m] of Object.entries(H.monstros))for(const k of m.fraco)assert.equal(map.get(id).resist[k],-perc,id+' '+k)
   return L
  }
  const fonte=async()=>(await um("select pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure) src")).src
  // O banco básico de testes termina em pets-trinta. Inclui a recompra para conferir
  // que a mudança no combate preserva a função já usada por essa versão do jogo.
  await muda('recompra-vip')
  const original=await fonte()
  await ida();const aplicada=await fonte();assert.notEqual(aplicada,original)
  const nova=await comparar(15)
  await volta();assert.equal(await fonte(),original);const antiga=await comparar(50);await volta();assert.deepEqual(await foto(),antiga)
  const guarda=await um(`select i,maxhp from ${P}olimpo_spawns where kind='cs_guarda' order by i limit 1`)
  assert.equal(guarda.maxhp,1549)
  await sql(`update ${P}olimpo_spawns set hp=round(maxhp*.5) where i=$1`,[guarda.i])
  await ida();await ida();assert.equal(await fonte(),aplicada);assert.deepEqual(await comparar(15),nova)
  const baixou=await um(`select hp,maxhp from ${P}olimpo_spawns where i=$1`,[guarda.i])
  assert.equal(baixou.maxhp,859);assert(Math.abs(baixou.hp/baixou.maxhp-.5)<.002)
  for(let i=0;i<nova.length;i++){
   const a=antiga[i],n=nova[i],h=H.monstros[n.id]
   const esperado=structuredClone(a)
   if(h)for(const k of h.fraco)esperado.resist[k]=-15
   if(a.id==='cs_guarda')Object.assign(esperado,{vida:1074,unidades:859})
   assert.deepEqual(n,esperado,n.id)
  }
  const u=await b.usuario(),ch='clerig',entrar=()=>u.jogo('join',{class_id:ch,nick:'Teste Luz'})
  await entrar()
  const nivel=async n=>{
   await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,clerig}',(data->'characters'->'clerig')||$2::jsonb),rev=rev+1 where user_id=$1`,
    [u.id,JSON.stringify({level:n,graus:{q:10,e:10,r:10,f:10},equipment:{}})])
   await entrar()
  }
  await nivel(56)
  let batch=0,x=1040,y=784
  const sync=extra=>u.jogo('sync',{class_id:ch,x,y,dir:3,vida:1659,...extra})
  await sync()
  const golpe=async (id,teclas,crit,pronta=false,ferido=false,seguir=false)=>{
   const c=b.criaturas.find(v=>v[1]===id)
   x=c[2]*32+48;y=c[3]*32+16
   await sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,x,y]);await sync()
   const linha=c[0]+100000*(await um(`select copia from ${P}players where user_id=$1`,[u.id])).copia
   const f={...ficha,crit:crit?100:0,runas:pronta?ficha.runas:[],mp:1623,hp:1659}
   await b.passar(u,35)
   await sql(`update ${P}combate set ficha=(ficha-'golpes'-'sangra'-'pet'-'pen'-'penetra')||$2::jsonb,ficha_ate=now()+interval '1 hour',estado=(estado-'run'-'sangra'-'cd'-'soma'-'alvos'-'hist'-'piso')||'{"mp":1623}' where user_id=$1`,[u.id,JSON.stringify(f)])
   const g=seguir?await um(`select hp,generation,maxhp from ${P}olimpo_spawns where i=$1`,[linha]):await um(`update ${P}olimpo_spawns set hp=case when $3 then maxhp/2 else maxhp end,wakes=null,x=null,y=null,generation=(select n from generate_series(generation,generation+99) n where ${P}elite_grade($2,n)=0 limit 1) where i=$1 returning generation,maxhp,hp`,[linha,c[0],ferido])
   const forca=teclas.reduce((s,k)=>s+(k==='a'?1:(k==='q'?1.85:2.2)*1.54*1.03),0)
   const r=await sync({batch:++batch,usos:teclas.map(k=>[k,0]),hits:[[c[0],g.generation,forca]]})
   assert(!r.erro,r.erro);assert.equal(!!r.criticos?.length,crit,id+' crítico '+teclas)
   if(pronta)assert(r.runas?.length,id+' runa')
   const d=await um(`select hp,generation from ${P}olimpo_spawns where i=$1`,[linha])
   const restante=d.generation===g.generation?(d.hp||0):0
   assert(restante<g.hp,id+' sem dano')
   return {restante,fracao:restante/g.maxhp}
  }
  for(const id of cais){
   let n=0,restante
   do{
    restante=(await golpe(id,['a'],false,false,false,n>0)).restante
    n++
   }while(restante>0&&n<6)
   assert(n>=3&&n<=5,id+' precisa de '+n+' básicos')
   const q=await golpe(id,['q'],false),forte=await golpe(id,['f'],false,true)
   assert(q.restante>0&&forte.restante>0,id+' golpe sem crítico')
   for(const teclas of [['q'],['f'],['a','q']]){
    const alto=await golpe(id,teclas,true,true)
    assert(alto.fracao>=.1&&alto.fracao<.102,id+' crítico com runa '+teclas+' '+alto.fracao)
   }
   assert.equal((await golpe(id,['f'],true,true,true)).restante,0,'alvo já ferido')
   console.log(id,n,'básicos. Vida restante após Q sem runa e F com runa',Math.round(100*q.fracao),Math.round(100*forte.fracao))
  }
  // Uma segunda referência usa o conjunto completo do próprio nível da hunt,
  // com os afixos médios do catálogo em três graus de forja.
  const pecas=await sql(`select slot,base from ${P}cat_itens where base=id and base like '%-novica-de-kadesh-ael' and nivel=56`)
  assert.equal(pecas.length,9)
  for(const grau of [0,5,10]){
   const equipment=Object.fromEntries(pecas.map(i=>[i.slot,i.base+(grau?'~'+grau:'')]))
   equipment.ring2=equipment.ring
   const {f}=await um(`select ${P}fazer_ficha(gen_random_uuid(),'clerig',$1::jsonb) f`,[JSON.stringify({level:56,equipment,bag:[]})])
   const danos=await sql(`select id,vida,${P}forca($1::jsonb,c)*${P}nivel_golpe((select valor from ${P}cat_config where chave='calibragem'),56,nivel) dano from ${P}cat_criaturas c where id=any($2::text[])`,[JSON.stringify(f),cais])
   assert.equal(danos.length,3)
   for(const m of danos){
    const n=Math.ceil(m.vida/Math.round(m.dano))
    assert(n>=3&&n<=5,m.id+' conjunto +'+grau+' precisa de '+n+' básicos')
   }
   console.log('Conjunto da Noviça +'+grau,danos.map(m=>m.id+' '+Math.ceil(m.vida/Math.round(m.dano))).join(', '))
  }
  await nivel(62)
  assert((await golpe('cs_cao',['f'],true,true)).restante>0,'último nível da hunt')
  await nivel(63)
  assert.equal((await golpe('cs_cao',['f'],true,true)).restante,0,'acima da hunt')
  console.log('Afinidades, vida proporcional, reaplicação, volta e combate de nível 56 OK')
 }finally{await b.fechar()}
}
testar().catch(e=>{console.error(String(e.stack||e).slice(0,700));process.exitCode=1})
