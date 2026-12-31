'use strict'
const assert=require('node:assert/strict'),{criar}=require('./banco.cjs'),{E}=require('../../ferramentas/confere-donos.cjs'),C=require('../../fendas.json'),P='rp_pixel_private.'
;(async()=>{
 const b=await criar({trancar:true}),q=b.sql
 try{
 const ids=E.filter(i=>i.fenda!=null)
 const [invalid]=await q("select count(*)::int n from rp_pixel_private.cat_itens where (raridade=5 and nivel<125) or (raridade=6 and nivel<150)");assert.equal(invalid.n,0)
 assert.equal(new Set(ids.map(i=>i.fenda)).size,176)
 for(const [boss] of Object.entries(C.bosses)){
  const rows=ids.filter(i=>i.source==='fenda:'+boss).sort((a,b)=>a.level-b.level||(a.id<b.id?-1:1))
  assert.equal(rows.length,16)
  const expected={};let n=0
  for(const i of rows){
   const count=i.level===85?50:5
   expected[n]=expected[n+count-1]=i.id;n+=count
  }
  assert.equal(n,440);expected[440]=expected[9999]=null
  for(const r of await q('select x,'+P+'fenda_sortear($1,x) id from unnest($2::int[]) x',[boss,Object.keys(expected).map(Number)]))assert.equal(r.id,expected[r.x])
 }
 for(const s of C.sets){
  const items=ids.filter(i=>i.setId===s.id)
  const equipment=Object.fromEntries(items.map(i=>[i.slot,i.id+'~12']))
  const [r]=await q("select "+P+"passiva_ficha('{}'::jsonb,$1::jsonb) f",[JSON.stringify({equipment})])
  assert.equal(r.f.cheio.k,s.id.slice(4));assert.equal(r.f.passivas[s.hero],15)
 }
 const bag=Array(150).fill('espada-da-vigilia'),uid='abcdef0123456789abcdef01'
 for(const lv of [100,150]){
  const [r]=await q("select "+P+"abrir_bolsa($1::jsonb,'clerig',$2) o",[JSON.stringify({equipment:{weapon:'arma-anjo-hazael~12'},bag,starKeys:{equipment:{weapon:uid}}}),lv])
  assert.equal(r.o.bolsa.length,lv===100?151:150);assert.deepEqual(lv===100?r.o.bolsa.at(-1):r.o.eq.weapon,['arma-anjo-hazael~12',uid])
 }
 console.log('11 chefes, fronteiras de 176 peças, 20 conjuntos +12, mochila cheia e chave preservada')
 // No banco isolado, fixe o bilhete para provar a entrega real sem depender de sorte.
 await b.db.exec("alter function "+P+"fenda_sortear(text,int) rename to fenda_original;create function "+P+"fenda_sortear(text,int) returns text language sql stable as $$select "+P+"fenda_original($1,400)$$;")
 for(const boss of Object.keys(C.bosses)){
  const [r]=await q("select premio from "+P+"premiar($1::jsonb,'{}'::jsonb,'arch','{\"espacos\":90,\"mp\":100}'::jsonb,$2,-1,0,1,false,'sala',100)",[JSON.stringify({level:100,xp:0,gold:0,kills:1,pots:0,bag:[]}),boss])
  assert.equal(r.premio.itens.filter(id=>ids.some(i=>i.id===id&&i.source==='fenda:'+boss&&i.level===100)).length,1,boss)
 }
 console.log('Prêmio real nos 11 chefes')
 }finally{await b.fechar()}
})().catch(e=>{console.error(e.message,e.where||'',e.stack.slice(0,410));process.exitCode=1})
