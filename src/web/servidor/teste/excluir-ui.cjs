// A pergunta antes de excluir um personagem (excluir-heroi.js), no jogo de verdade contra o servidor local: nada sai sem o botão vermelho, o aviso do
// navegador não aparece mais, e a janela cabe em oito telas e nas cinco línguas. CELULAR=1: o mesmo com o dedo.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',CEL=!!process.env.CELULAR
;(async()=>{
 const j=await iniciar({trancar:true,tela:CEL?{width:390,height:844,celular:true,escala:1}:{width:1280,height:720}}),p=j.pagina,sql=(q,v)=>j.banco.sql(q,v);p.setDefaultTimeout(15000)
 const avisos=[];p.on('dialog',d=>{avisos.push(d.message());d.dismiss()})
 const u=j.contas[0]=await j.banco.usuario(),herois={};for(const c of ['glad','dwarf','monk'])herois[c]={nick:'Dona Mochila',level:50,xp:10,gold:5000,kills:420,pots:9,outfit:c,equipment:{},bag:[]}
 await sql(`insert into ${P}world_accounts(user_id,active,data,saved_at) values($1,'monk',$2::jsonb,now())`,[u.id,JSON.stringify({last:'monk',nick:'Dona Mochila',characters:herois})])
 const ficha=async c=>(await sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,c]))[0].c,pedidos=()=>j.trafego.filter(t=>t.op==='excluir').length
 const aberta=()=>p.evaluate(()=>!!document.querySelector('#rp-excluir')?.open),some=()=>p.waitForSelector('#rp-excluir',{state:'detached'}),toca=s=>CEL?p.tap(s):p.click(s)
 const abre=async()=>{await toca('#rp-lobby-excluir');await p.waitForSelector('#rp-excluir[open]')}
 const escolhe=c=>p.evaluate(c=>document.querySelector('.rp-roster').children[classes.findIndex(v=>v.id===c)].click(),c)
 try{
  if(!await p.isVisible('#gate-access'))await p.click('.gate-login')
  if(await p.isVisible('#gate-jogar'))await p.click('#gate-jogar') // a tela inicial: jogar no navegador
  await p.fill('#rp-email','a@b.co');await p.fill('#rp-pass','verificar');await p.press('#rp-pass','Enter');await p.waitForSelector('#rp-lobby-excluir:not([hidden])');await escolhe('monk')
  // Quem é, o que sai e o que fica.
  await abre();const t=await p.locator('#rp-excluir').innerText();for(const x of ['Dona Mochila','Monge','Nv. 50','Nv. 1','Você perde','Continua com você','Pets','Ouro da conta','Não dá para desfazer.'])assert(t.includes(x),x)
  await p.waitForFunction(()=>{const c=document.querySelector('#rp-excluir canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let k=3;k<d.length;k+=4)n+=d[k]>200;return n>1500})
  // Cada saída fecha sem pedir nada ao servidor. O foco nasce no Cancelar: Enter sem querer não exclui.
  assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Cancelar');await p.waitForTimeout(600);await p.keyboard.press('Enter');await some()
  await abre();await p.keyboard.press('Escape');await some();assert.equal(await p.isVisible('#rp-lobby'),true,'o Esc fecha só a pergunta')
  await abre();await toca('#rp-excluir [data-fechar]');await some()
  await p.waitForTimeout(400);await abre();await toca('#rp-excluir .gd-acoes button:last-child');await some()
  await abre();await(CEL?p.touchscreen.tap(195,8):p.mouse.click(20,20));await some()
  // Toque repetido no mesmo lugar, e o Enter segurado no botão do Lobby.
  await p.evaluate(()=>{document.querySelector('#rp-lobby-excluir').click();document.querySelector('#rp-lobby-excluir').click()});assert.equal(await p.locator('#rp-excluir').count(),1)
  await p.evaluate(()=>document.querySelector('#rp-excluir .gd-mal').click());assert(await aberta(),'o segundo toque apressado não exclui');await p.keyboard.press('Escape');await some()
  await p.focus('#rp-lobby-excluir');for(let k=0;k<25;k++){await p.keyboard.down('Enter');await p.waitForTimeout(35)}await p.keyboard.up('Enter');if(await aberta())await p.keyboard.press('Escape')
  await p.waitForTimeout(300);assert.equal(pedidos(),0);assert.equal((await ficha('monk')).level,50);console.log('ok Enter, Esc, ×, Cancelar, toque fora, toque repetido: nada excluído')
  // Oito telas e cinco línguas: cabe inteira, os botões à vista, nada em português sobrando, o nome do jogador como é.
  if(!CEL)for(const [w,h] of [[1280,720],[1920,1080],[1366,641],[640,400],[700,520],[390,844],[360,640],[844,390]])for(const l of w===1280||w===360||h===390?['pt','en','es','ru','zh']:['ru']){
   await p.setViewportSize({width:w,height:h});await p.evaluate(l=>RPIdioma.trocar(l),l);await p.evaluate(()=>document.querySelector('#rp-lobby-excluir').click());await p.waitForSelector('#rp-excluir[open]');await p.waitForTimeout(60)
   const m=await p.evaluate(()=>{const d=document.querySelector('#rp-excluir'),q=d.getBoundingClientRect(),c=d.querySelector('.ex-corpo'),r=[];if(q.left<0||q.top<0||q.right>innerWidth||q.bottom>innerHeight)r.push('fora da tela');if(innerHeight!==520&&c.scrollHeight>c.clientHeight+1)r.push('rola');if(c.scrollWidth>c.clientWidth+1)r.push('rola de lado')
    for(const e of d.querySelectorAll('button,li,li span,h3,em,.ex-quem>*,.ex-aviso span')){const b=e.getBoundingClientRect();if(b.left<q.left+4||b.right>q.right-4)r.push('sai '+e.textContent)}for(const e of d.querySelectorAll('footer button')){const b=e.getBoundingClientRect();if(b.bottom>q.bottom-4||b.height<36)r.push('botão '+e.textContent)}
    if(d.querySelector('.ex-nome').firstChild.data!=='Dona Mochila')r.push('nome traduzido');const textos=new Set([...d.querySelectorAll('*')].map(e=>e.firstChild?.nodeType===3?e.firstChild.data:''));return [r,[...RPIdioma.falta].filter(t=>textos.has(t)&&t!=='Dona Mochila')]})
   assert.deepEqual(m,[[],[]],w+'x'+h+' '+l);await p.keyboard.press('Escape');await some()
  }
  await p.evaluate(()=>RPIdioma.trocar('pt'));if(!CEL){await p.setViewportSize({width:1280,height:720});console.log('ok oito telas e cinco línguas')}
  // Servidor recusa: a janela fecha e o motivo aparece no pé do Lobby.
  await sql(`insert into ${P}copia_antes_do_reset(tabela,linha) select 'personagem',jsonb_build_object('user_id',$1::text) from generate_series(1,3)`,[u.id]);await escolhe('dwarf');await abre();await p.waitForTimeout(600);await toca('#rp-excluir .gd-mal');await some();await p.waitForFunction(()=>/hoje|dia/.test(document.querySelector('#rp-lobby-status').textContent)&&!document.querySelector('#rp-lobby-excluir').disabled)
  assert.equal((await ficha('dwarf')).level,50);await sql(`delete from ${P}copia_antes_do_reset where linha->>'user_id'=$1`,[u.id]);const ouro=(await ficha('monk')).gold
  // O botão vermelho exclui só o herói mostrado.
  await escolhe('monk');await abre();await p.waitForTimeout(600);await toca('#rp-excluir .gd-mal');await some();await p.waitForFunction(()=>/Monge recomeçou do nível 1/.test(document.querySelector('#rp-lobby-status').textContent))
  const m=await ficha('monk');assert.deepEqual([m.level,m.nick,m.gold,m.kills],[1,'Dona Mochila',ouro,0]);assert.equal((await ficha('glad')).level,50);assert.equal(await p.isHidden('#rp-lobby-excluir'),true)
  assert.deepEqual(avisos,[],'aviso do navegador');assert.deepEqual(j.erros,[]);console.log('Excluir personagem na tela OK'+(CEL?' (celular)':''))
 }catch(e){console.error(String(e.stack||e).slice(0,1200),j.erros.slice(0,3),avisos);await p.screenshot({path:'/tmp/excluir-falha.png',timeout:60000}).catch(()=>{});process.exitCode=1}finally{await j.fechar()}
})()
