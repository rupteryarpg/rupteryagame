// Venda por quantidade e cadeados, no banco local com as funções de verdade.
'use strict'
const assert=require('node:assert/strict')
const {criar}=require('./banco.cjs')
const P='rp_pixel_private.'
let b,u,loot,veste,venda
const bag=async()=>(await b.sql(`select data->'characters'->'glad'->'bag' v from ${P}world_accounts where user_id=$1`,[u.id]))[0].v
const conta=id=>bag().then(l=>l.filter(x=>x===id).length)
const ouro=async()=>Number((await b.sql(`select (data->'characters'->'glad'->>'gold')::bigint v from ${P}world_accounts where user_id=$1`,[u.id]))[0].v)
const locks=async()=>(await b.sql(`select data->'characters'->'glad'->'locks' v from ${P}world_accounts where user_id=$1`,[u.id]))[0].v||{}
async function porMochila(itens,gold=0){
 await b.sql(`update ${P}world_accounts set data=jsonb_set(jsonb_set(data,'{characters,glad,bag}',$2::jsonb),'{characters,glad,gold}',$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify(itens),JSON.stringify(gold)])
 await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,level:1000,batch:++u.n})
}
const pos=async id=>(await bag()).findIndex(x=>x===id)

;(async()=>{
 b=await criar({autoridade:true})
 try{
  // Um item empilhável de espólio (não vestível, não consumível, com venda) e uma peça vestível, direto do catálogo.
  loot=(await b.sql(`select id,venda from ${P}cat_itens where slot is null and grupo is distinct from 'Consumíveis' and venda>0 and id<>'ferro-ritual' and id not like 'joia-%' and id not in('aco-estelar','selo-arcano','nucleo-de-ruptura') order by venda limit 1`))[0]
  venda=Number(loot.venda); loot=loot.id
  veste=(await b.sql(`select id from ${P}cat_itens where slot='weapon' and venda>0 and 'glad'=any(classes) order by venda limit 1`))[0].id
  u=await b.usuario(); u.n=0
  await u.jogo('join',{class_id:'glad',nick:'Ferreiro Teste'})

  // 1. Vender quantidade: 5 de espólio, vende 3.
  await porMochila([loot,loot,loot,loot,loot],1000)
  let r=await u.jogo('vender',{posicao:0,item:loot,quantas:3})
  assert.equal(r.detalhe.quantas,3,'vendeu 3'); assert.equal(r.detalhe.ganho,venda*3)
  assert.equal(await conta(loot),2,'sobraram 2'); assert.equal(await ouro(),1000+venda*3)
  console.log('ok vender 3 de', loot, '→ +'+venda*3+' ouro, sobraram 2')

  // 2. Trancar o tipo empilhável: não vende, não joga fora, e o espólio em lote pula.
  r=await u.jogo('trancar',{posicao:0,item:loot})
  assert.equal(r.detalhe.trancado,true); assert.ok((await locks())['#'+loot],'lock #id gravado')
  assert.equal((await u.jogo('vender',{posicao:0,item:loot,quantas:1})).erro,'trancado','venda recusada')
  assert.equal((await u.jogo('descartar',{posicao:0,item:loot,quantas:1})).erro,'trancado','jogar fora recusado')
  const antes=await ouro(); r=await u.jogo('vender_espolio',{})
  assert.ok(r.erro==='sem_espolio'||await conta(loot)===2,'espólio pulou o tipo trancado')
  assert.equal(await ouro(),antes,'espólio não vendeu o trancado'); assert.equal(await conta(loot),2)
  console.log('ok tipo trancado: venda, jogar fora e espólio não tiram', await conta(loot), 'unidades')

  // Destrancar e vender tudo.
  await u.jogo('destrancar',{posicao:0,item:loot}); assert.ok(!(await locks())['#'+loot],'lock removido')
  r=await u.jogo('vender',{posicao:0,item:loot,quantas:100}); assert.equal(r.detalhe.quantas,2); assert.equal(await conta(loot),0)
  console.log('ok destrancar e vender o resto')

  // 3. Peça vestível: trancar cria marca, venda recusada, destrancar libera.
  await porMochila([veste,veste],500)
  r=await u.jogo('trancar',{posicao:0,item:veste})
  const marca=Object.keys(await locks()).find(k=>k[0]!=='#'); assert.ok(/^[0-9a-f]{24}$/.test(marca),'marca de 24 criada: '+marca)
  const star=(await b.sql(`select data->'characters'->'glad'->'starKeys'->'bag' v from ${P}world_accounts where user_id=$1`,[u.id]))[0].v||{}
  assert.ok(Object.values(star).includes(marca),'marca entrou em starKeys.bag')
  assert.equal((await u.jogo('vender',{posicao:0,item:veste})).erro,'trancado','peça trancada não vende')
  // A outra cópia (posição 1), sem marca, vende normal.
  r=await u.jogo('vender',{posicao:1,item:veste}); assert.equal(r.detalhe.ganho>0,true)
  console.log('ok peça vestível trancada não vende; a destrancada sim')

  // 4. Anunciar no Mercado um item trancado é recusado (na vila).
  await b.sql(`update ${P}players set y=784 where user_id=$1`,[u.id]); await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,level:1000,batch:++u.n})
  assert.equal((await u.jogo('mercado_anunciar',{posicao:await pos(veste),item:veste,preco:999})).erro,'trancado','anúncio recusado')
  console.log('ok item trancado não é anunciado no Mercado')

  console.log('\nVenda e cadeados: tudo certo')
 } finally { await b.fechar() }
})().catch(e=>{console.error('FALHOU:',e.message);process.exit(1)})
