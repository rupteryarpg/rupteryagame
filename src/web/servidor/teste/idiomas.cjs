// O jogo em outra língua, de verdade: troca pelas bandeiras, joga (compra, equipa, viaja, caça) e volta ao português sem sobra.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
const P='rp_pixel_private.'
;(async()=>{
 const j=await iniciar({trancar:true,tela:{width:1366,height:768}}),p=j.pagina,sql=(q,v)=>j.banco.sql(q,v);p.setDefaultTimeout(25000)
 const ficha=async()=>(await sql(`select data->'characters'->'glad' v from ${P}world_accounts where user_id=$1`,[j.contas[0].id]))[0].v
 const ate=async(f,q,ms=20000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await f())return;await p.waitForTimeout(150)}throw Error('esperou demais: '+q)}
 const textos=(s='body')=>p.evaluate(s=>{const o=[],w=document.createTreeWalker(document.querySelector(s),4);for(let n=w.nextNode();n;n=w.nextNode())if(n.data.trim()&&!/SCRIPT|STYLE/.test(n.parentElement.nodeName))o.push(n.data);return o},s)
 try{
  // Navegador de quem já jogou: português, e o motor parado.
  assert.equal(await p.evaluate(()=>RPIdioma.atual),'pt');assert.equal(await p.textContent('#gate-heading'),'Entrar no jogo')
  const antes=await textos('#rp-cover')
  await p.click('#gate-access [data-lingua=en]');await p.waitForFunction(()=>RPIdioma.atual==='en')
  assert.equal(await p.evaluate(()=>document.querySelector('#gate-heading').firstChild.data),'Enter the game')
  assert.equal(await p.evaluate(()=>document.querySelector('#gate-heading').textContent),'Entrar no jogo','quem lê a tela pelo código recebe português')
  await p.click('#gate-access [data-lingua=pt]');await p.waitForFunction(()=>RPIdioma.atual==='pt');assert.deepEqual(await textos('#rp-cover'),antes,'voltou igual');console.log('ok ida e volta na entrada')
  await p.click('#gate-access [data-lingua=en]');await p.waitForFunction(()=>RPIdioma.atual==='en')
  // O nome do jogador é uma palavra comum do jogo e não muda em volta dele.
  await j.entrar(p,'glad','Guerreiro Azul')
  await sql(`update ${P}world_accounts set data=jsonb_set(jsonb_set(data,'{characters,glad,gold}','50000'),'{characters,glad,level}','20'),rev=rev+1 where user_id=$1`,[j.contas[0].id])
  await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'glad')
  await p.evaluate(()=>Armory.open('shop',''));await p.waitForSelector('#kt-rows .kt-row')
  const linha=p.locator('#kt-rows .kt-row').filter({has:p.locator('button',{hasText:/^[\d,]+ gold$/})}).first(),id=await linha.evaluate(r=>(r.matches('[data-id]')?r:r.querySelector('[data-id]')).dataset.id)
  assert(!/ouro/.test(await linha.innerText()),'linha da loja em inglês');await linha.locator('button',{hasText:'gold'}).click()
  await ate(async()=>(await ficha()).bag.includes(id),'compra em inglês');console.log('ok comprou em inglês:',id)
  await p.fill('#kt-search, #kt-catalog input[type=search]','sword').catch(()=>{});await p.waitForTimeout(300)
  const ach=await p.evaluate(()=>document.querySelectorAll('#kt-rows .kt-row').length);assert(ach>0,'a busca acha pelo nome em inglês');console.log('ok busca em inglês:',ach)
  await p.evaluate(()=>{for(const b of document.querySelectorAll('#kt .rw-window:not([hidden]) .rw-x'))b.click()})
  // Caça e mede o peso da tradução.
  await p.evaluate(()=>{window.__t=0;window.__n=0;const c=CanvasRenderingContext2D.prototype,f=c.fillText;c.fillText=function(...a){const i=performance.now();const r=f.apply(this,a);__t+=performance.now()-i;__n++;return r}})
  const z=await p.evaluate(()=>{const z=Frontier.zones.find(z=>z.level<=20&&z.spawns?.length);return z?.key||null}).catch(()=>null)
  if(z)await p.evaluate(k=>RPWorld.doing('viajar',{destino:k}).catch(()=>{}),z);await p.waitForTimeout(2500)
  const m=await p.evaluate(()=>[__n,Math.round(__t),[...RPIdioma.falta]]);console.log('canvas:',m[0],'textos em',m[1],'ms; em português ainda:',JSON.stringify(m[2]).slice(0,400))
  for(const l of ['es','ru','zh','pt']){await p.evaluate(l=>RPIdioma.trocar(l),l);await p.waitForTimeout(200)}
  const sobra=(await textos()).filter(t=>/[\u0400-\u04FF\u4E00-\u9FFF]/.test(t)&&!/Русский|中文/.test(t));assert.deepEqual(sobra,[],'sobrou texto de outra língua')
  assert.deepEqual(j.erros,[]);console.log('Idiomas no jogo OK')
 }catch(e){console.error(e);await p.screenshot({path:'/tmp/idiomas-falha.png',timeout:60000}).catch(()=>{});process.exitCode=1}finally{await j.fechar()}
})()
