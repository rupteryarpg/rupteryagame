// Só no PGlite local. Confere as chances acumuladas e os limites reais do sorteio sem depender de drops raros.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),config=require('./pets-antes-faixas.json'),P='rp_pixel_private.'
;(async()=>{
 const b=await criar({faixas:false}),{db,sql}=b
 try{
  const aplicar=(volta=false)=>db.exec(fs.readFileSync(path.join(__dirname,'..',(volta?'desfazer-':'')+'pets-hunt-cinco.sql'),'utf8'))
  const tabela=async()=>(await sql("select valor from rp_pixel_private.cat_config where chave='pets'"))[0].valor
  const anterior=structuredClone(config)
  const alvos=[['fenix','bau',2284,40000],['quimera','coroa',874650,3802190],['dragao','hades',874650,3802190],['dragao','hades2',699720,3041752]]
  for(const [id,origem,de,para] of alvos){
   const par=anterior.pets[id].quedas.find(q=>q[0]===origem)
   assert.equal(par[1],para)
   par[1]=de
  }
  assert.deepEqual(await tabela(),config)
  const sorteio=async()=>(await sql("select pg_get_functiondef('rp_pixel_private.pet_sorteio(text,numeric)'::regprocedure) src"))[0].src
  const src=await sorteio()
  for(let i=0;i<2;i++){await aplicar(true);assert.deepEqual(await tabela(),anterior);assert.match(await sorteio(),/where random\(\)\*q.um_em<vezes/)}
  for(let i=0;i<2;i++){await aplicar();assert.deepEqual(await tabela(),config);assert.equal(await sorteio(),src)}
  // A mesma operação não deve sobrescrever uma mudança concorrente em outra versão do catálogo.
  await sql("update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{pets,quimera,quedas,1,1}','404') where chave='pets'")
  const divergente=await tabela()
  await assert.rejects(aplicar(true),/Chance divergente/)
  assert.deepEqual(await tabela(),divergente)
  await sql("update rp_pixel_private.cat_config set valor=$1::jsonb where chave='pets'",[JSON.stringify(config)])
  assert.equal(await sorteio(),src)
  assert.equal(src.split('random()').length,2)
  await db.exec(src.replace('random()', "current_setting('teste.sorte')::numeric"))
  const caiu=async(id,origem,peso,r)=>{
   await sql("select set_config('teste.sorte',$1,false)",[String(r)])
   return (await sql("select $1=any("+P+"pet_sorteio($2,$3)) ok",['pet-'+id,origem,peso]))[0].ok
  }
  const pesos=require('../../bau-premier.json').graus.map(x=>x.sorteios)
  for(const [id,origem,,den] of [...alvos,['fenix','eco',0,250],['dragao','w_dragon',0,250],['quimera','w_demon',0,250]]){
   for(const peso of origem==='bau'?[...pesos,9]:[1,1.25]){
    const limite=(origem==='bau'?1:peso)/den
    assert(await caiu(id,origem,peso,limite-1e-11))
    assert(!await caiu(id,origem,peso,limite+1e-11))
   }
  }
  const taxa=(id,origem)=>1/config.pets[id].quedas.find(q=>q[0]===origem)[1]
  const elite=[.92,.05,.02,.008,.002].reduce((v,p,i)=>v+p*config.elite[i],0)
  const hunt=1-[[78500,'quimera','coroa'],[69200,'dragao','hades'],[36900,'dragao','hades2']].reduce((x,[n,id,k])=>x*(1-elite*taxa(id,k))**n,1)
  assert(Math.abs(hunt-.05)<1e-6)
  const dg=taxa('fenix','bau')
  assert.equal(dg,1/40000)
  assert.equal(((1-(1-dg)**1000)*100).toFixed(2),'2.47')
  assert.equal(((1-(1-dg)**300)*100).toFixed(2),'0.75')
  // Testa a entrega do baú real em cada grau, com e sem bônus de pet, nos dois lados do limite.
  for(let grau=1;grau<=pesos.length;grau++)for(const drop of [0,50])for(const ganha of [true,false]){
   await sql("select set_config('teste.sorte',$1,false)",[String(dg+(ganha?-1:1)*1e-11)])
   const ficha={espacos:99,dungeon:{raridade:grau},pet:{drop}}
   const [{r}]=await sql(`select x.premio r from ${P}dungeon_bau('{"level":60,"xp":0,"gold":0,"bag":[],"equipment":{}}','glad',$1::jsonb,40,2) x`,[JSON.stringify(ficha)])
   assert.equal(r.grauBau,grau-1)
   assert.equal(r.itens.filter(id=>id==='pet-fenix').length,ganha?1:0)
  }
  assert.equal(taxa('grifo','coroa'),1/30000)
  assert.equal(taxa('cerbero','hades2'),1/24000)
  console.log('OK · reversão, limites, hunt 5% em 300 h e Fênix 1 em 40.000 em todos os graus, com e sem bônus')
 }finally{await b.fechar()}
})().catch(e=>{console.error(e.message.slice(0,650),e.stack?.slice(-360));process.exit(1)})
