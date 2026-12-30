'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.'
;(async()=>{
 const b=await criar({camadas:false}),{sql,db}=b
 try{
 const mig=()=>db.exec(fs.readFileSync(path.join(__dirname,'../saque-camadas.sql'),'utf8'))
 const resumo=()=>sql("select proname,md5(prosrc) hash from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in ('premiar','offline_pagar','dungeon_bau','pet_sorteio','offline_sorte') order by 1")
 const antes=await resumo();console.log(antes)
 await mig();const depois=await resumo();await mig();assert.deepEqual(await resumo(),depois)
 assert.deepEqual(antes.filter((v,i)=>v.hash!==depois[i].hash).map(v=>v.proname),['offline_pagar','premiar'])
 const [c]=await sql(`select ${P}camadas_config() cfg,to_jsonb(${P}camadas_pesos(.00125)) pesos`)
 assert.deepEqual(c.cfg,require('../../camadas.json'));assert.deepEqual(c.pesos,[.4,.32,.27875,.00125])
 const linhas=await sql(`select ${P}camadas_raridade(i::numeric/100000,${P}camadas_pesos(.00125)) r,count(*)::int n from generate_series(0,99999) i group by 1 order by 1`)
 assert.deepEqual(linhas.map(x=>x.n),[40000,32000,27875,125])
 await sql('select setseed(.389)')
 const [amostra]=await sql(`select sum(${P}camadas_lote(1,.08))::int n,sum(${P}camadas_lote(1,.5))::int m,sum(${P}camadas_lote(10,.00125))::int e from generate_series(1,100000)`)
 assert(Math.abs(amostra.n-8000)<420&&Math.abs(amostra.m-50000)<850&&Math.abs(amostra.e-1250)<210)
 console.log('100 mil faixas e amostra offline',linhas,amostra)
 const [{src}]=await sql("select pg_get_functiondef(oid) src from pg_proc where proname='premiar' and pronamespace='rp_pixel_private'::regnamespace")
 assert(src.includes('camadas_chance')&&src.includes('camadas_raridade'))
 await db.exec(src.replace('if random()<(case when m.chefe',"if (f->>'testeP')::numeric<(case when m.chefe").replace('sorte:=random(); /* saque-camadas */',"sorte:=(f->>'testeR')::numeric;"))
 const caso=async(area,g,pr,rar,risco=false,pet=0,lv=100)=>{
 const ficha={mp:100,espacos:100,testeP:pr,testeR:rar,pet:{drop:pet},...(area===21?{queda:g}:{})}
 const [x]=await sql(`select (select max(t.raridade) from jsonb_array_elements_text(x.premio->'itens') it join ${P}cat_itens t on t.id=it where t.kit and t.slot is not null and t.fonte is null) r from ${P}premiar($1,'{}','clerig',$2,$3,$4,$5,1,$6,'caca',$7) x`,[JSON.stringify({level:lv,xp:0,gold:0,kills:1,pots:0,bag:[]}),JSON.stringify(ficha),area===21?(g===4?'cp_sineiro':'cp_pavio'):'hammer',area,g,risco,area===21?80:null])
 return x.r
 }
 for(const a of [17,21])for(const [g,p] of [.08,.084,.088,.092,.1].entries()){
 assert.equal(await caso(a,g,p,0),null)
 for(const [u,r] of [[0,3],[.0012499,3],[.00125,2],[.27999,2],[.28,1],[.599999,1],[.6,0],[.99999,0]])assert.equal(await caso(a,g,p-.000001,u),r,[a,g,u].join('/'))
 }
 assert.equal(await caso(17,0,.1199,0,true),3);assert.equal(await caso(17,0,.12,0,true),null)
 assert.equal(await caso(17,0,.0879,0,false,10),3);assert.equal(await caso(17,0,.088,0,false,10),null)
 assert.equal(await caso(17,0,.01,0,false,0,1),0)
 console.log('OK · hunt e DG, todos os graus, limites exatos, nível, risco, pet, repetição e isolamento')
 }finally{await b.fechar()}
})().catch(e=>{console.error(e.message,e.stack?.slice(0,380));process.exitCode=1})
