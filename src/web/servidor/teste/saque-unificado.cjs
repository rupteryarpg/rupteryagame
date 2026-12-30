// node servidor/teste/saque-unificado.cjs
// Somente PGlite descartável. Injeta limites nos dois sorteios para testar até probabilidades de 1 em 10.000 sem flutuação.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.'
;(async()=>{
 const b=await criar({camadas:false}),{db,sql}=b
 const aplicar=async(nome='saque-unificado')=>db.exec(fs.readFileSync(path.join(__dirname,'..',nome+'.sql'),'utf8'))
 const funcoes=async()=>Object.fromEntries((await sql("select proname,pg_get_functiondef(oid) txt from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in ('premiar','offline_pagar','dungeon_bau')")).map(x=>[x.proname,x.txt]))
 const regras=async()=>Object.fromEntries((await sql("select chave,valor from rp_pixel_private.cat_config where chave in ('pets','saque','bau')")).map(x=>[x.chave,x.valor]))
 const f=await funcoes(),c=await regras()
 assert.deepEqual(c,{pets:require('./pets-antes-faixas.json'),saque:require('../../saque.json'),bau:require('../../bau-premier.json')})
 await aplicar();assert.deepEqual(await funcoes(),f)
 for(let i=0;i<2;i++)await aplicar('desfazer-saque-unificado')
 const antes=await regras()
 assert.equal(antes.saque.epicoHunt,.4167)
 assert.deepEqual(antes.pets.elite,[1,2,3,5,10])
 assert.deepEqual(antes.bau.peca,[0,16,30,15,6,3])
 const antigo=await funcoes()
 await aplicar();assert.deepEqual(await funcoes(),f);assert.deepEqual(await regras(),c)
 assert.equal(f.dungeon_bau,antigo.dungeon_bau)
 assert.deepEqual(c.pets.elite,[1,1.05,1.10,1.15,1.25])
 assert.equal(.08*c.saque.epicoHunt/100,1/10000)
 assert.match(f.offline_pagar,/offline_sorte\(q,least\(1,\.08\*fator_elite\*taxa\)\)/)
 assert.match(f.offline_pagar,/select 'pet-'\|\|w.key,fator_elite\//)
 assert.match(f.offline_pagar,/least\(1\.25,coalesce\(\(pets->'elite'/)
 const alterar=(s,de,para)=>{assert.equal(s.split(de).length,2,de);return s.replace(de,para)}
 let func=alterar(f.premiar,'if random()<(case when m.chefe',"if (f->>'peca_teste')::numeric<(case when m.chefe")
 func=alterar(func,'sorte:=random(); -- raridade sem bônus de DG',"sorte:=(f->>'rar_teste')::numeric;")
 // Observa o multiplicador passado de fato à rotina do pet.
 await db.exec(alterar(func,"premio:=jsonb_build_object('criatura'","premio:=jsonb_build_object('fatorTeste',taxa*fator_elite,'criatura'"))
 const caso=async(area,grau,gq,peca,rar,risco=false)=>{
  const ficha=JSON.stringify({mp:100,espacos:100,peca_teste:peca,rar_teste:rar,...(area===21?{queda:gq}:{})})
  const x=await sql(`select x.premio->>'fatorTeste' as fator,
   (select max(t.raridade) from jsonb_array_elements_text(x.premio->'itens') it join ${P}cat_itens t on t.id=it where t.kit and t.slot is not null and t.fonte is null) r
   from ${P}premiar('{"level":100,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[]}','{}','clerig',$1,$2,$3,$4,1,$5,'caca',$6) x`,[ficha,area===21?(gq===4?'cp_sineiro':'cp_pavio'):'hammer',area,grau,risco,area===21?100:null])
  return {fator:+x[0].fator,r:x[0].r}
 }
 for(const [gq,grau,area] of [[0,0,17],[1,1,17],[2,2,17],[3,3,17],[4,4,17],[0,0,34],[1,4,21],[2,1,21],[3,4,21],[4,4,21]]){
  const fator=c.pets.elite[gq],p=Number((.08*fator).toFixed(4))
  assert.deepEqual(await caso(area,grau,gq,p-.0000001,.00124999),{fator,r:3})
  assert.deepEqual(await caso(area,grau,gq,p,0),{fator,r:null})
  assert.deepEqual(await caso(area,grau,gq,.01,.00125),{fator,r:2})
  assert.deepEqual(await caso(area,grau,gq,.01,.0000001),{fator,r:3})
 }
 assert.deepEqual(await caso(17,0,0,.119,.0012,true),{fator:1.5,r:3})
 await sql("update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{elite,4}','10') where chave='pets'")
 assert.deepEqual(await caso(21,4,4,.1,0),{fator:1.25,r:null})
 console.log('OK · limite 1 em 10.000 · elite até 1,25× · Premier · farm offline · aplicação e volta')
 await b.fechar();process.exit(0)
})().catch(e=>{console.error(e.message,e.stack?.slice(0,400));process.exit(1)})
