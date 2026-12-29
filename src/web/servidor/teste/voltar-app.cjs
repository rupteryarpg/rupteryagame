// O botão voltar do aplicativo do Android dentro do jogo (voltar.js): cada toque fecha uma janela, a de cima, e só devolve false (sair) quando não sobra nada.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
;(async()=>{
 const j=await iniciar({tela:{width:844,height:390},toque:true}),p=j.pagina
 try{
  await j.entrar(p,'monk','Volta');await p.waitForTimeout(800)
  const volta=()=>p.evaluate(()=>RPApp.voltar()),limpa=async()=>{for(let k=0;k<8&&await volta();k++)await p.waitForTimeout(150);assert.equal(await volta(),false,'sobrou alguma coisa aberta')}
  await limpa()
  // [nome, como abre, o que tem de estar à vista]
  for(const [nome,abre,ve] of [
   ['mochila',()=>document.getElementById('rp-inv-toggle').click(),()=>[...document.querySelectorAll('.rw-window')].some(w=>w.offsetWidth&&getComputedStyle(w).visibility!=='hidden')],
   ['menu do celular',()=>document.getElementById('rp-menu-btn').click(),()=>document.body.classList.contains('rp-menu-aberto')],
   ['mapa',()=>document.getElementById('worldMap').click(),()=>!document.getElementById('mapOverlay').hidden&&document.getElementById('mapOverlay').offsetWidth>0],
   ['lobby',()=>document.getElementById('rp-classes').click(),()=>!document.getElementById('rp-lobby').hidden]
  ]){
   await p.evaluate(abre);await p.waitForTimeout(500);assert.equal(await p.evaluate(ve),true,nome+' não abriu')
   assert.equal(await volta(),true,nome+': o voltar não achou o que fechar');await p.waitForTimeout(400);assert.equal(await p.evaluate(ve),false,nome+' continuou aberta')
   assert.equal(await p.evaluate(()=>RPWorld.live()),true,nome+': saiu do jogo');await limpa()
  }
  console.log('ok · o voltar do aplicativo fecha uma janela por vez e só depois sai')
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,900));process.exitCode=1}finally{await j.fechar();process.exit()}
})()
