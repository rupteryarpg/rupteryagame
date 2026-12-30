'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),{criar}=require('./banco.cjs'),P='rp_pixel_private.'
;(async()=>{
 const b=await criar(),um=async(q,v)=>(await b.sql(q,v))[0],mig=()=>b.db.exec(fs.readFileSync(__dirname+'/../evolucao-pets.sql','utf8'))
 try{
 const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Dono de Pet'})
 const heroi=async()=>(await um(`select data->'characters'->'glad' c from ${P}world_accounts where user_id=$1`,[u.id])).c
 const poe=async o=>{await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify(o)]);return u.jogo('join',{class_id:'glad',nick:'Dono de Pet'})}
 await poe({level:1,bag:['pet-lobo','pet-fenix','pet-lobo'],gold:5000,equipment:{},starKeys:{},joias:{}})
 await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,level:1})
 await u.jogo('pet_adotar',{posicao:0,item:'pet-lobo'})
 const antigo=await heroi();await mig();await mig()
 const depois=await heroi();assert.deepEqual(depois,{...antigo,petXP:{lobo:540}})
 let r=await poe({});assert.equal(r.ficha.pet.nv,10)
 r=await u.jogo('pet_adotar',{posicao:0,item:'pet-fenix'});assert(r.ok)
 r=await u.jogo('pet_chamar',{pet:'fenix'});assert.equal(r.ficha.pet.nv,1)
 await b.sql("update rp_pixel_private.combate set estado=estado||jsonb_build_object('petCombate',extract(epoch from now())+4,'petSeg',jsonb_build_object('fenix',59.95)),quando=now()-interval '1 second' where user_id=$1",[u.id])
 r=await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,petXP:{fenix:2280}})
 assert.deepEqual((await heroi()).petXP,{fenix:1,lobo:540})
 for(const pet of ['lobo',null,'fenix','lobo']){r=await u.jogo('pet_chamar',{pet});assert(r.ok);assert.deepEqual(r.heroi.petXP,{fenix:1,lobo:540})}
 r=await u.jogo('pet_guardar',{pet:'fenix'});assert(r.ok)
 r=await u.jogo('pet_adotar',{posicao:r.heroi.bag.indexOf('pet-fenix'),item:'pet-fenix'});assert(r.ok)
 await poe({});await mig();assert.deepEqual((await heroi()).petXP,{fenix:1,lobo:540})
 console.log('OK migração repetida, troca, readoção e reconexão')
 const {trilhas}=require('../../evolucao-pets.json'),pets=require('../../pets.json').pets
 const rows=await b.sql("select k,l,rp_pixel_private.pet_escalar(v->'ef',k,6*l*(l-1)) e from rp_pixel_private.cat_config cross join lateral jsonb_each(valor->'pets') p(k,v) cross join generate_series(1,20) l where chave='pets'")
 assert.equal(rows.length,1120)
 for(const {k,l,e} of rows){assert.equal(e.nv,l);for(const [key,max] of Object.entries(trilhas[k])){
 const [a,b,c]=Array.isArray(max)?max:[max/2,max*.75,max]
 const x=l<=10?a+(b-a)*(l-1)/9:b+(c-b)*(l-10)/10
 assert(Math.abs(e[key]-x)<= (['espacos','cofre'].includes(key)?.5:.000501),k+' '+l+' '+key)
 }}
 console.log('OK 1120 níveis')
 for(const id of ['dragao','grifo','trex']){
 const f={pet:{id,nv:20},atk:100,poder:1}
 const hit=st=>um("select * from rp_pixel_private.pet_hit($1,$2,100,true,true,true,true)",[st,f])
 const x=await hit({petMagia:101});assert.equal(x.st.pet20.id,id);assert.equal(+x.extra,id==='dragao'?60:0);assert.equal(+(await hit(x.st)).extra,0)
 }
 const uso=async id=>(await um("select st from rp_pixel_private.registrar_usos('{\"mp\":210}','glad',$1,'[[\"q\",0]]',0)",[{mp:1000,regen:1,ritmo:1,nivel:60,pet:{nv:20,id}}])).st
 const pe=await uso('pegaso');assert.equal(pe.pet20.id,'pegaso');assert(pe.mp>300)
 assert((await uso('dragao')).petMagia>0)
 const q=await um("select st from rp_pixel_private.premiar($1,'{}','glad',$2,'w_medusa',2,0,1,false,'eco',80)",[{level:80,kills:1,bag:[],gold:0,xp:0},{espacos:80,mp:100,pet:{id:'quimera',nv:20,ouro:15,xp:8,drop:12}}])
 assert.equal(q.st.pet20.id,'quimera')
 for(const pet of ['fenix','cerbero','touro','leao']){
 const t=await um("select rp_pixel_private.pet_disparo('{}',$1,0) s",[pet]);assert(t.s.pet20.cd>=60)
 }
 console.log('OK dano, mana, banquete e recargas')
 }finally{await b.fechar()}
})().catch(e=>{console.error(e.message,e.stack?.slice(0,550),e.where?.slice(0,300));process.exitCode=1})
