// Venda por quantidade e cadeado pela tela do Ferreiro, no jogo de verdade contra o servidor local.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
const P='rp_pixel_private.'
let j,p
const sql=(q,v)=>j.banco.sql(q,v)
const ate=async(fn,arg,ms=12000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await p.evaluate(fn,arg))return;await p.waitForTimeout(120)}throw Error('esperou demais: '+fn)}
const ouro=async conta=>Number((await sql(`select (data->'characters'->'glad'->>'gold')::bigint v from ${P}world_accounts where user_id=$1`,[conta]))[0].v)
const bagConta=async conta=>(await sql(`select data->'characters'->'glad'->'bag' v from ${P}world_accounts where user_id=$1`,[conta]))[0].v
async function porMochila(conta,itens,gold){
 await sql(`update ${P}world_accounts set data=jsonb_set(jsonb_set(data,'{characters,glad,bag}',$2::jsonb),'{characters,glad,gold}',$3::jsonb),rev=rev+1 where user_id=$1`,[conta,JSON.stringify(itens),JSON.stringify(gold)])
 // Recarrega a ficha do servidor: sai e entra de novo (como a volta ao jogo).
 await p.evaluate(()=>document.querySelector('#rp-logout')?.click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'glad')
}
const abrirFerreiro=async()=>{
 for(let k=0;k<3;k++){
  const o=await p.evaluate(()=>{const b=Frontier.hosts.find(h=>h.id==='w_blacksmith').building;place(p,b.x,b.y+2);updateCamera(0,true);const r=cv.getBoundingClientRect();return {x:r.left+(b.x*32+16-camera.drawX)/viewport.width*r.width,y:r.top+(b.y*32-20-camera.drawY)/viewport.height*r.height}})
  await p.mouse.click(o.x,o.y)
  if(await p.waitForSelector('#vt:not([hidden])',{timeout:3500}).then(()=>true,()=>false))return
 }
 throw Error('Ferreiro não abriu')
}
const linhaLoot=()=>p.locator('#vt .vt-row').filter({has:p.locator('button.rk-cadeado-btn')}).first()

;(async()=>{
 j=await iniciar({}); p=j.pagina; p.setDefaultTimeout(9000)
 try{
  await j.entrar(p,'glad')
  const conta=(await sql(`select user_id from ${P}world_accounts where active='glad' order by saved_at desc nulls last limit 1`))[0].user_id
  const loot=(await sql(`select id,venda from ${P}cat_itens where slot is null and grupo is distinct from 'Consumíveis' and venda>0 and id<>'ferro-ritual' and id not like 'joia-%' and id not in('aco-estelar','selo-arcano','nucleo-de-ruptura') order by venda limit 1`))[0]
  const venda=Number(loot.venda)

  // 1. Vender 3 de 5 pela barra.
  await porMochila(conta,[loot.id,loot.id,loot.id,loot.id,loot.id],1000)
  await ate(id=>rupteryaRPG.bag().filter(x=>x===id).length===5,loot.id)
  await abrirFerreiro()
  await linhaLoot().locator('button.rk-vende').click()
  await p.locator('.rp-cadeado-win input[type=range]').waitFor({timeout:4000})
  await p.locator('.rp-cadeado-win input[type=range]').fill('3')
  await p.locator('.rp-cadeado-win .gd-ok').click()
  await p.waitForTimeout(800)
  assert.equal(await ouro(conta),1000+venda*3,'vendeu 3 pela barra')
  assert.equal((await bagConta(conta)).filter(x=>x===loot.id).length,2,'sobraram 2')
  console.log('ok barra vendeu 3 →',venda*3,'ouro, sobraram 2')

  // 2. Trancar pelo botão; o servidor guarda o cadeado e a venda fica desabilitada.
  await linhaLoot().locator('button.rk-cadeado-btn').click()
  await p.waitForTimeout(800)
  const travado=await sql(`select coalesce((data->'characters'->'glad'->'locks'->>('#'||$2))::boolean,false) v from ${P}world_accounts where user_id=$1`,[conta,loot.id])
  assert.equal(travado[0].v,true,'o servidor trancou o tipo')
  assert.equal(await linhaLoot().locator('button.rk-vende').isDisabled(),true,'venda desabilitada no item trancado')
  console.log('ok cadeado grava no servidor e desabilita a venda')

  // 3. Destrancar: a venda volta.
  await linhaLoot().locator('button.rk-cadeado-btn').click()
  await p.waitForTimeout(800)
  assert.equal(await linhaLoot().locator('button.rk-vende').isDisabled(),false,'destrancou e a venda voltou')
  console.log('ok destrancar libera a venda')

  console.log('\nVenda pela tela do Ferreiro: tudo certo')
 }catch(e){await p.screenshot({path:'/home/claude/work/venda-ui-falha.png'}).catch(()=>{});throw e}
 finally{await j.fechar()}
})().catch(e=>{console.error('FALHOU:',e.message.split('\n')[0]);process.exit(1)})
