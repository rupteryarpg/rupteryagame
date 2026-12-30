// Teste isolado do catálogo, da instalação e da cobertura de todos os destinos.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),{pools,maps,doors}=require('../../saque-mapas.json')
const P='rp_pixel_private.'
;(async()=>{
 const b=await criar(),{db,sql}=b
 try{
  await db.exec(fs.readFileSync(path.join(__dirname,'../saque-mapas.sql'),'utf8'))
  const pecas=await sql(`select id,raridade,nivel from ${P}cat_itens where kit and base=id and fonte is null and not premium and slot not in (select jsonb_array_elements_text(valor->'fora') from ${P}cat_config where chave='saque')`)
  const it=new Map(pecas.map(x=>[x.id,x])),all=new Set(),hunt=new Set(),dg=new Set(),boss=new Set()
  const areas=await sql(`select chave,id from ${P}cat_areas where caca and id not between 21 and 32`)
  assert.equal(areas.length,34)
  async function igual(origem,z,m,porta=null){
   const [x]=await sql(`select ${P}saque_mapa($1,$2,$3) ids`,[z,m,porta])
   assert.deepEqual(x.ids,pools[origem].flat(),origem)
  }
  for(const [k,lista] of Object.entries(pools)){
   assert.equal(new Set(lista.flat()).size,lista.flat().length,k)
   lista.forEach((ids,r)=>ids.forEach(id=>{assert.equal(it.get(id)?.raridade,r,id);all.add(id)}))
   if(k.startsWith('w_')||k==='d_rex')await igual(k,null,k)
  }
  for(const {chave:k,id} of areas){
   await igual(k,k,'monstro')
   assert(pools[k][3].length<=8&&pools[k].slice(4).flat().length===0)
   const [x]=await sql(`select max(c.nivel)+3 teto from ${P}olimpo_spawns s join ${P}cat_criaturas c on s.kind=c.id where s.hy/64=$1 and s.i<20000`,[id])
   for(const item of pools[k].flat())assert(it.get(item).nivel<=x.teto,k+' '+item)
   for(const e of pools[k][3])hunt.add(e)
   assert(pools[k][0].some(i=>it.get(i).nivel===1)||id!==11)
  }
  for(const [m,k] of Object.entries(maps)){
   await igual(k,'dg0',m)
   assert.equal(pools[k][3].length,m===k?5:10)
   for(const e of pools[k][3]){dg.add(e);if(m===k)boss.add(e)}
  }
  for(const [id,k] of Object.entries(doors))await igual(k,null,null,+id)
  for(const e of boss)assert.equal(Object.values(pools).filter(x=>x[3].includes(e)).length,1,e)
  assert.deepEqual(all,new Set(it.keys()))
  assert.deepEqual([hunt.size,dg.size,boss.size,[...hunt].filter(i=>dg.has(i)).length],[79,45,15,11])
  const f=await sql(`select proname,prosrc from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in ('premiar','offline_pagar','dungeon_bau')`)
  assert.equal(f.length,3)
  for(const x of f)assert.equal(x.prosrc.split('/* saque-mapas */').length,2)
  console.log('OK',all.size,'peças, 34 hunts, 3 DG, 5 portas, 15 épicos de chefe. Online, offline e baú instalados uma vez.')
 }finally{await b.fechar()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
