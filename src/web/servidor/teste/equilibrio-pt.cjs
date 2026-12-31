// node servidor/teste/equilibrio-pt.cjs — só banco descartável, inclusive nas alterações de nível.
const assert=require('node:assert/strict'),fs=require('node:fs'),P='rp_pixel_private.'
;(async()=>{
 const b=await require('./banco.cjs').criar({trancar:true}),{sql}=b
 await b.db.exec(fs.readFileSync(__dirname+'/../equilibrio-pt.sql','utf8'))
 const [A,B,C]=await Promise.all([b.usuario(),b.usuario(),b.usuario()])
 const nivel=async(u,n)=>{
  await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad,level}',to_jsonb($2::int)) where user_id=$1`,[u.id,n])
  await sql(`update ${P}players set level=$2 where user_id=$1`,[u.id,n])
 }
 for(const [k,u] of [A,B,C].entries()){
  await u.jogo('join',{class_id:'glad',nick:'Equipe '+(k+1)})
  await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:150})
  await nivel(u,[58,60,54][k])
 }
 const pt=async(u,op,target)=>{await sql(`update ${P}players set updated_at=now()`);return u.rpc('rp_pixel_party',{op,payload:target?{target:target.id}:{}})}
 await pt(A,'invite',B);assert.equal((await pt(B,'accept')).members.length,2)
 await assert.rejects(pt(A,'invite',C),/party_level_gap/) // 54 até 58 caberia, mas há um 60
 await nivel(C,64);await assert.rejects(pt(A,'invite',C),/party_level_gap/) // candidato é o mais alto
 await nivel(C,55);await pt(A,'invite',C);await nivel(B,61)
 await assert.rejects(pt(C,'accept'),/party_level_gap/)
 await nivel(B,60);assert.equal((await pt(C,'accept')).members.length,3)
 const copia=async u=>(await sql(`select ${P}copia_de($1) v`,[u.id]))[0].v
 const junto=async u=>(await sql(`select ${P}caca_junto(p,c.valor,now()) a from ${P}players p,${P}cat_config c where p.user_id=$1 and c.chave='calibragem'`,[u.id]))[0].a||[]
 await sql(`update ${P}combate set estado=estado||jsonb_build_object('luta',extract(epoch from now()))`)
 assert.equal(await copia(A),await copia(C));assert.equal((await junto(A)).length,2)
 await nivel(B,61);assert.notEqual(await copia(A),await copia(C));assert.deepEqual(await junto(A),[B.id]);assert.deepEqual(await junto(C),[])
 await nivel(C,56);assert.equal(await copia(A),await copia(C));assert.equal((await junto(A)).length,2)
 for(const [n,xp,ouro,material] of [[1,1,1,1],[2,1.1,.8,.85],[3,1.15,.7,.75]]){
 const [r]=await sql(`select ${P}caca_paga(valor,16300,$1) h,${P}caca_paga(valor,20000,$1) d from ${P}cat_config where chave='calibragem'`,[n])
 assert.deepEqual(r.d,{});assert.deepEqual(r.h,{xpparty:xp,ouroparty:ouro,equip_pt:ouro,mat_pt:material})
 }
 // Mesma ficha a cada abate, sem sequência, pet ou elite. Compara a média individual.
 await sql('select setseed(.432)')
 const amostra=await sql(`with base as (
   select (data#>'{characters,glad}')||'{"level":58,"xp":0,"bag":[]}'::jsonb c
   from rp_pixel_private.world_accounts where user_id=$1
 ), rolou as materialized (
   select n,(rp_pixel_private.premiar(c,'{}','glad','{"espacos":50}'::jsonb||
    rp_pixel_private.caca_paga(valor,16300,n),'cs_cao',9,0,1,false,'caca',null)).premio p
   from base,rp_pixel_private.cat_config,generate_series(1,3) n,generate_series(1,1000) i,
    lateral generate_series(1,n) j where chave='calibragem'
 )
 select n,avg((p->>'xp')::int)::float xp,avg((p->>'ouro')::int)::float ouro,
  avg((select count(*) from jsonb_array_elements_text(p->'itens') e
   join rp_pixel_private.cat_itens t on t.id=e.value where t.slot is not null))::float equips,
  avg((p->'itens' ? 'osso-de-nerethis')::int)::float osso from rolou group by n order by n`,[A.id])
 console.table(amostra)
 assert.deepEqual(amostra.map(x=>x.xp),[627,690,721])
 for(const [i,x] of amostra.entries()){
  const taxa=[1,.8,.7][i]
  assert(Math.abs(x.ouro/amostra[0].ouro-taxa)<.04)
  assert(Math.abs(x.equips-.08*taxa)<.035)
  assert(Math.abs(x.osso-.30*[1,.85,.75][i])<.055)
 }
 await b.fechar();console.log('OK · 5 e 6 níveis, líder intermediário, novo maior, aceite, subida e retorno, solo/dupla/trio, DG')
})().catch(e=>{console.error(e.message,e.where?.slice(0,200),e.stack?.slice(0,320));process.exit(1)})
