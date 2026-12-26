// PGlite isolado. Não acessa contas ou serviços externos.
const {criar}=require('./banco.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await criar()
 try{
  await b.db.exec(require('fs').readFileSync(__dirname+'/../monge-chi.sql','utf8'))
  const sim=async(usos,nivel=20,graus={})=>(await b.sql("select * from rp_pixel_private.registrar_usos('{}'::jsonb,'monk',$1::jsonb,$2::jsonb,1)",[{mp:200,regen:1,ritmo:.66,nivel,graus},JSON.stringify(usos)]))[0]
  const a=[['a',1800],['a',950],['a',150]]
  assert.equal((await sim(a,4)).st.soma,3.06)
  assert.equal((await sim(a,5)).st.soma,5.06)
  assert.equal((await sim(a,5,{e:2})).st.soma,5.18)
  const e=await sim([['e',0]])
  assert.deepEqual(e.recusas,['e']);assert.equal(e.st.soma,0);assert.equal(e.st.mp,200)
  const r=await sim([['r',300],['a',200],['r',100]])
  assert.deepEqual(r.recusas,['r']);assert.equal(r.st.mp,162);assert.equal(r.st.soma,1.02)
  assert(Math.abs(r.st.chiAte-r.st.chiInicio-8)<.01)
  assert(Math.abs(r.st.cd.a-r.st.chiInicio-.1-.66*.95/1.25)<.01)
  assert.deepEqual((await sim([['r',0]],14)).recusas,['r'])
  const rep=await sim(Array(8).fill(['a',0]))
  assert(rep.recusas.length>0);assert.equal(rep.st.monge3,(8-rep.recusas.length)%3)
  const fontes=()=>b.sql("select proname, md5(prosrc) as versao from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in ('registrar_usos','jogo_command','world_command') order by 1")
  const atuais=await fontes()
  const rodar=nome=>b.db.exec(require('fs').readFileSync(__dirname+'/../'+nome+'.sql','utf8'))
  await rodar('desfazer-monge-chi')
  assert.equal((await sim(a,5)).st.soma,3.06)
  await rodar('monge-chi')
  assert.deepEqual(await fontes(),atuais)
  console.log('Monge OK · combo, mana, nível, grau, tempo, recarga e recusas')
 }finally{await b.fechar()}
})().catch(e=>{console.error(e.message,e.stack?.slice(0,350));process.exitCode=1})
