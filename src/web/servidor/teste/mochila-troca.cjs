// Troca de mochila seguida de venda e depósito. O servidor conhece um item a mais do que a aba aberta.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
async function testar(){
 const j=await iniciar(),t=j.pagina,sql=j.banco.sql,heroi=()=>j.personagem(0,'glad')
 t.setDefaultTimeout(10000)
 try{
  await j.entrar(t,'glad','Grimaldo')
  const ficha=o=>sql("update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1",[j.contas[0].id,JSON.stringify(o)])
  const nova='bolsa-carmesim',antiga='mochila-de-couro',pet='pet-burrico',arma='maca-da-aurora',bota='botas-de-trilha'
  const marca=n=>n.toString(16).padStart(24,'0')
  await ficha({level:60,gold:1000,equipment:{bag:antiga},bag:[nova],starKeys:{equipment:{bag:marca(1)},bag:{0:marca(2)}}})
  await t.waitForFunction(()=>rupteryaRPG.bag()[0]?.startsWith('bolsa-carmesim'))
  assert.equal(await t.evaluate(async item=>(await RPWorld.doing('equipar',{posicao:0,item})).erro,nova),undefined)
  const c=await heroi()
  assert.equal(c.equipment.bag,nova);assert.deepEqual(c.bag,[antiga])
  // Conteúdo de uma mochila quase cheia. Duas botas iguais têm marcas diferentes.
  const materiais=(await sql("select id from rp_pixel_private.cat_itens where id like 'joia-%' and slot is null order by id limit 17")).flatMap(x=>Array(30).fill(x.id))
  const saque=[...Array(32).fill('cranio-de-nerethis'),...Array(9).fill('osso-de-nerethis'),...Array(9).fill('barra-de-prata'),...Array(13).fill('seda-da-penumbra')]
  const bag=[pet,antiga,bota,bota,'garras-de-latao',arma,arma,...Array(22).fill(bota),...saque,...materiais]
  c.starKeys.bag={1:marca(1)}
  for(let n=2;n<29;n++)c.starKeys.bag[n]=marca(n+1)
  assert(await t.evaluate(id=>Armory.book.delete(id),pet))
  await ficha({bag,starKeys:c.starKeys})
  await t.waitForFunction(()=>rupteryaRPG.bag().length===601)
  assert.deepEqual(await t.evaluate(()=>[Armory.used(rupteryaRPG.bag()),rupteryaRPG.stats().capacity]),[49,50])
  await t.evaluate(()=>RPVender.abrir())
  const macas=t.locator('.of-vender .al-grade .of-peca[aria-label^="Maça da Aurora"]')
  await t.locator('.of-vender .al-grade .of-peca[aria-label^="Garras de Latão"]').click()
  await macas.first().click();await macas.last().click()
  await t.locator('.lt-atalho',{hasText:'Tudo'}).click()
  const venda=t.locator('.lt-vende')
  assert.match(await venda.innerText(),/66 itens/)
  const ganho=Number((await t.locator('.lt-total b').innerText()).replace(/\D/g,''))
  assert.equal(ganho,4215)
  await venda.click();await t.locator('.rp-cadeado-win .gd-ok').click()
  await t.waitForFunction(()=>document.querySelector('.of-vender .of-st').innerText.match(/vendidos|mudou/))
  const resposta=await t.locator('.of-vender .of-st').innerText()
  console.log('Ferreiro:',resposta)
  await t.locator('.of-vender .of-x').click()
  await t.evaluate(()=>RPDepot.abrir())
  await t.waitForFunction(()=>!!RPDepot.dados())
  const guardar=async id=>{
   const nome=await t.evaluate(k=>Armory.book.get(k).name,id)
   await t.locator('.dp-lado[data-lado=mochila] button.of-peca[aria-label*="'+nome+'"]').first().click()
  }
  await guardar(bota)
  await t.waitForFunction(()=>RPDepot.dados().itens.length||document.querySelector('.of-depot').innerText.includes('mudou'))
  const itens=await t.evaluate(()=>RPDepot.dados().itens)
  console.log('Depósito:',itens.length?'item guardado':await t.locator('.of-depot .of-st').innerText())
  assert.match(resposta,/66 itens vendidos/)
  assert.deepEqual(itens[0].slice(0,3),[bota,marca(3),1])
  const fim=await heroi()
  assert.equal(Number(fim.gold),1000+ganho)
  assert.deepEqual(fim.bag,[pet,antiga,...Array(23).fill(bota),...materiais])
  assert.equal(fim.starKeys.bag[2],marca(4));assert.equal(fim.equipment.bag,nova)
  // O depósito deve usar a nova posição também para pilhas, depois das remoções.
  await guardar(materiais[0])
  await t.locator('.dp-quanto input').fill('12');await t.locator('.dp-vai').click()
  await t.waitForFunction(()=>RPDepot.dados().itens.length===2)
  assert.equal((await heroi()).bag.filter(x=>x===materiais[0]).length,18)
  assert.equal(await t.evaluate(()=>RPDepot.dados().itens[1][2]),12)
  // O servidor ainda deve recusar uma peça que não está na posição enviada, sem venda parcial.
  const antes=await heroi()
  const erro=await t.evaluate(async ([a,b])=>(await RPWorld.doing('vender_lote',{pecas:[[0,a,1],[1,b,1]]})).erro,[antiga,arma])
  assert.equal(erro,'mudou')
  const depois=await heroi()
  assert.deepEqual(depois.bag,antes.bag);assert.equal(depois.gold,antes.gold)
  console.log('Pilha dividida entre mochila e depósito, lote inválido recusado por inteiro.')
  // A mochila antiga é o primeiro item visível. Antes dela só está o pet desconhecido.
  assert.equal(await t.evaluate(()=>rupteryaRPG.bag()[0].split('@')[0]),antiga)
  await guardar(antiga)
  await t.waitForFunction(()=>RPDepot.dados().itens.length===3)
  const salvo=await heroi()
  assert.equal(salvo.bag[0],pet);assert(!salvo.bag.includes(antiga))
  assert.deepEqual(await t.evaluate(()=>RPDepot.dados().itens[2].slice(0,3)),[antiga,marca(1),1])
  const osso='osso-de-nerethis'
  await ficha({bag:[...salvo.bag,osso]})
  await t.waitForFunction(id=>rupteryaRPG.bag().includes(id),osso)
  await guardar(osso)
  await t.waitForFunction(()=>RPDepot.dados().itens.length===4)
  assert.deepEqual((await heroi()).bag,salvo.bag)
  assert.deepEqual(await t.evaluate(()=>RPDepot.dados().itens[3].slice(0,3)),[osso,null,1])
  console.log('Primeiro item visível e espólio avulso guardados, pet preservado.')
  assert.deepEqual(j.erros,[])
 }finally{await j.fechar()}
}
testar().catch(e=>{console.error(e);process.exitCode=1})
