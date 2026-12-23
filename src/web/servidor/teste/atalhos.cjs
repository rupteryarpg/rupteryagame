// Atalhos de poção no jogo de verdade: a barra mostra sozinha a poção que o herói tem, aceita arrastar da mochila e segue a escolha do
// Farm manager; a tecla bebe e a contagem desce. Peça de roupa não entra. FOTOS=<prefixo> grava imagens.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),FOTO=process.env.FOTOS
;(async()=>{
 const j=await iniciar({trancar:true,tela:{width:1600,height:900}}),p=j.pagina;p.setDefaultTimeout(15000);const sql=j.banco.sql,ate=(f,a,ms=15000)=>p.waitForFunction(f,a,{timeout:ms,polling:100})
 const barra=()=>p.evaluate(()=>[...document.querySelectorAll('#rp-consumiveis .rp-cons')].map((b,n)=>[RPConsumiveis.agora()[n],+b.querySelector('.rp-cons-n').textContent]))
 const foto=n=>FOTO?p.screenshot({path:FOTO+'-'+n+'.png'}):null
 try{
  await j.entrar(p,'clerig','Cura')
  const bolsa=[...Array(10).fill('pocao-de-mana-grande'),...Array(4).fill('pocao-de-mana'),...Array(3).fill('pocao-de-vida-media'),'aro-de-cobre']
  await sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,clerig}',(data->'characters'->'clerig')||$1::jsonb),rev=rev+1 where user_id=$2`,[JSON.stringify({level:150,xp:0,pots:0,gold:5000,bag:bolsa}),j.contas[0].id])
  await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'clerig');await ate(()=>p.level===150&&rupteryaRPG.bag().length===18)
  await ate(()=>+document.querySelectorAll('.rp-cons-n')[1].textContent===10)
  assert.deepEqual(await barra(),[['pocao-de-vida-media',3],['pocao-de-mana-grande',10]],'sem mexer em nada, a barra mostra o que ele tem');await foto('entrou')
  // arrasta da mochila para o atalho 1
  if(await p.evaluate(()=>document.querySelector('#kt-gear')?.hidden!==false))await p.click('#rp-inv-toggle')
  const arrasta=async(id,n)=>{const a=await p.locator(`.rw-cell[data-id="${id}"]`).first().boundingBox(),b=await p.locator('#rp-consumiveis .rp-cons').nth(n).boundingBox()
   await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(a.x+a.width/2+30,a.y+30,{steps:3});await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});await foto('arrasta-'+id);await p.mouse.up();await p.waitForTimeout(250)}
  await p.locator('.rw-cell[data-id="pocao-de-mana"]').first().waitFor()
  await arrasta('pocao-de-mana',0);assert.deepEqual(await barra(),[['pocao-de-mana',4],['pocao-de-mana-grande',10]],'arrastar põe no atalho')
  await arrasta('aro-de-cobre',1);assert.deepEqual((await barra())[1],['pocao-de-mana-grande',10],'anel não entra no atalho')
  await arrasta('pocao-de-vida-media',0);assert.deepEqual(await barra(),[['pocao-de-vida-media',3],['pocao-de-mana-grande',10]])
  // escolher no Farm manager põe no atalho; o que está na barra é o que o bot bebe
  await p.click('#rp-inv-toggle').catch(()=>{});await p.evaluate(()=>document.querySelector('#rp-farm-estilo').click());await p.waitForSelector('#rp-estilo:not([hidden]) .pc-mana .tm button')
  await p.locator('#rp-estilo .pc-mana .tm button').nth(1).click();await p.waitForTimeout(200);assert.deepEqual((await barra())[1],['pocao-de-mana',4]);assert.equal(await p.evaluate(()=>RPFarm.pocao('mana')),'pocao-de-mana');await foto('bot')
  await p.locator('#rp-estilo .pc-mana .tm button').nth(0).click();await p.waitForTimeout(200);assert.deepEqual((await barra())[1],['pocao-de-mana-grande',10],'Auto mostra a maior')
  // a tecla bebe e a contagem desce
  await p.evaluate(()=>{document.querySelector('#rp-estilo header button').click();p.mp=1});await p.keyboard.press('2');await ate(()=>+document.querySelectorAll('.rp-cons-n')[1].textContent===9)
  // a escolha fica guardada
  await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'clerig');await ate(()=>+document.querySelectorAll('.rp-cons-n')[1].textContent===9)
  assert.deepEqual(j.erros,[]);console.log('OK atalhos: poção aparece sozinha, arrasta da mochila, segue o Farm manager, bebe pela tecla e fica guardada')
 }catch(e){await foto('erro');throw e}finally{await j.fechar()}
})().catch(e=>{console.error(e);process.exit(1)})
