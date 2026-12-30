'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const P='rp_pixel_private.',cfg=require('../../pets.json')
;(async()=>{
 const b=await require('./banco.cjs').criar({faixas:false}),{sql,db}=b
 try{
 const aplicar=f=>db.exec(fs.readFileSync(path.join(__dirname,'../'+f+'.sql'),'utf8'))
 const mig=()=>aplicar('pets-hunts-chefes')
 const one=async(q,p)=>(await sql(q,p))[0]
 const estado=()=>sql("select proname,md5(prosrc) from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in ('jogo_command','premiar','pet_sorteio','offline_pagar','dungeon_bau') order by 1")
 await aplicar('pets-ecos-faixas')
 const antes=await estado();await mig();assert.deepEqual(await estado(),antes)
 const agora=await estado();await mig();assert.deepEqual(await estado(),agora)
 const tabela=async()=>(await one("select valor from rp_pixel_private.cat_config where chave='pets'")).valor
 const anterior=await tabela(),proposta=structuredClone(anterior)
 let total=0
 for(const pet of Object.values(proposta.pets))if(pet.rank===3){
  for(const q of pet.quedas)if(q[1]===200000){q[1]=2500000;total++}
 }
 assert.equal(total,8)
 for(const volta of [false,true,false]){
  for(let i=0;i<2;i++){
   await aplicar((volta?'desfazer-':'')+'pets-epicos-hunts')
   assert.deepEqual(await tabela(),volta?anterior:proposta)
  }
 }
 assert.deepEqual(await estado(),antes)
 const comBonus=structuredClone(proposta)
 const alvo=comBonus.pets.fenix.quedas.find(q=>q[0]==='bau')
 assert.equal(alvo[1],40000)
 alvo[1]=32000
 assert.deepEqual(comBonus,cfg)
 for(const volta of [false,true,false]){
  for(let i=0;i<2;i++){
   await aplicar((volta?'desfazer-':'')+'fenix-bau-dg')
   assert.deepEqual(await tabela(),volta?proposta:cfg)
  }
 }
 assert.deepEqual(await estado(),antes)
 const por={}
 for(const [id,v] of Object.entries(cfg.pets))for(const [zona,n] of v.quedas)(por[zona]??=[]).push({id,n,r:v.rank})
 const rolar=async(z,m,u)=>(await one(`select ${P}pet_escolher(valor,$1,$2,$3) a from ${P}cat_config where chave='pets'`,[z,m,u])).a
 for(const [z,itens] of Object.entries(por)){
  itens.sort((a,b)=>b.r-a.r||a.id.localeCompare(b.id))
  let x=0
  for(const i of itens){
   const esperado=({bau:1/32000,eco:1/1500})[z]??(/^(w_|d_)/.test(z)?[0,0,.005,.001,.00025]:[.0005,.00015,.00005,1/2500000,.0000002])[i.r]
   assert(Math.abs(1/i.n-esperado)<1e-16,i.id+' '+z)
   assert.deepEqual(await rolar(z,1,x+.01/i.n),['pet-'+i.id])
   x+=1/i.n
   assert.deepEqual(await rolar(z,1,x-.01/i.n),['pet-'+i.id])
  }
  assert.deepEqual(await rolar(z,1,x+1e-10),[])
 }
 for(const k of [1,2,4,6,9]){
  const limite=1/32000
  assert.deepEqual(await rolar('bau',k,limite-1e-12),['pet-fenix'])
  assert.deepEqual(await rolar('bau',k,limite+1e-12),[])
 }
 for(let i=0;i<12;i++)assert.deepEqual(await rolar('dg'+i,5,0),[])
 const e=await sql(`select fonte,count(*)::int n,sum(chance)::float8 p from ${P}cat_itens where eco and slot is not null and slot not in('back','ear','wrist','waist','extra','loot') and base=id group by 1`)
 assert.equal(e.length,6);for(const v of e)assert(v.p>=.0152&&v.p<=.0224)
 const {n}=await one(`select max(pecas)::int n from (select g,count(i.id) pecas from generate_series(1,400) g cross join lateral ${P}premiar(jsonb_build_object('level',80,'kills',g,'bag','[]'::jsonb,'gold',0,'xp',0),'{}','clerig','{"mp":100,"espacos":80,"pet":{"drop":5000}}','w_medusa',2,0,1,false,'eco',80) p cross join lateral jsonb_array_elements_text(p.premio->'itens') x(id) join ${P}cat_itens i on i.id=x.id and i.eco and i.slot is not null group by 1)s`)
 assert.equal(n,1)
 const {max}=await one(`select max(n)::int max from (select i,sum(quantos) n from generate_series(1,100) i cross join lateral ${P}pet_lote($1,'coroa',5000000,i) group by 1 having sum(quantos)>i)x`,[JSON.stringify(cfg)])
 assert.equal(max,null)
 const {ok}=await one(`select prosrc like '%random()<.025+.0125*least(1,perigo/60)%' ok from pg_proc where proname='jogo_command' and pronamespace='rp_pixel_private'::regnamespace`);assert(ok)
 console.log('OK',Object.keys(por).length,'origens de pet, baús, DG, lote offline, pesos de Eco, limite de uma peça, repetição',e)
 }finally{await b.fechar()}
})().catch(e=>{console.error(e.message,e.stack?.slice(0,400));process.exitCode=1})
