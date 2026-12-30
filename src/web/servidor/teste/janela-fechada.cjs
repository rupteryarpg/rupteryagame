// Janela do jogo no celular (pedido de 29/12/2026: "problema para corrigir para quem quer jogar com a tela em pé"): fechada, nenhuma continua desenhada nem
// faz a página rolar; aberta, nada do jogo fica por cima dela, nem se o navegador a tirar da camada de cima. Uso: node servidor/teste/janela-fechada.cjs   ·   FOTOS=<pasta>
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',FOTOS=process.env.FOTOS
;(async()=>{
 const j=await iniciar({tela:{width:384,height:653,celular:true,escala:FOTOS?2:1,lingua:'pt-BR'}}),p=j.pagina,sql=(q,v)=>j.banco.sql(q,v),M='a'.repeat(24)
 await j.entrar(p,'pyro','Pyromaniac')
 const [{id}]=await sql(`select id from ${P}cat_itens where base=id and kit and not eco and slot='chest' and nivel<=39 and raridade=3 and 'pyro'=any(classes) limit 1`)
 await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,pyro}',(data->'characters'->'pyro')||$2::jsonb),rev=rev+1 where user_id=$1`,[j.contas[0].id,JSON.stringify({level:39,gold:6644,equipment:{chest:id},bag:['joia-gelo-1','joia-prisma-1','joia-prisma-2'],starKeys:{equipment:{chest:M},bag:{}},joias:{[M]:{s:2,p:[]}}})])
 await p.waitForFunction(()=>p.gold===6644);await p.waitForTimeout(1200)
 // O que está no ponto do meio de cada botão, texto e barra do jogo que a janela cobre: tem de ser a janela.
 const porCima=()=>p.evaluate(()=>{const d=document.querySelector('dialog[open]'),q=d.getBoundingClientRect(),r=[];for(const e of document.querySelectorAll('.shell button,.shell canvas,.shell .rp-globo,.shell .skill,.rp-player')){const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;if(!b.width||x<=q.left||x>=q.right||y<=q.top||y>=q.bottom)continue;const n=document.elementFromPoint(x,y);if(n&&!d.contains(n))r.push(n.id||n.className||n.tagName)}return [...new Set(r)]})
 const sobrou=()=>p.evaluate(()=>[[...document.querySelectorAll('dialog')].filter(d=>!d.open&&d.getBoundingClientRect().height>0).map(d=>d.id+' .'+d.className),document.documentElement.scrollHeight-innerHeight])
 const abre={joias:()=>RPOficios.abrir('joias'),forja:()=>RPOficios.abrir('forja'),depot:()=>RPDepot.abrir(),trancada:()=>RPTrancada.abrir(),loja:()=>RPLoja.abrir('w_blacksmith')}
 for(const [w,h] of [[384,653],[360,640],[844,390],[1280,720]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(300)
  for(const [k,f] of Object.entries(abre)){
   await p.evaluate(f);await p.waitForFunction(()=>document.querySelector('#kt-encanto')?.open);await p.waitForTimeout(150)
   if(k==='joias'){await p.locator('#kt-encanto button',{hasText:/^Jóias$/}).first().click();await p.waitForSelector('#kt-joi-l button')}
   const onde=k+' '+w+'×'+h;assert.deepEqual(await porCima(),[],onde+': coisa do jogo por cima da janela');assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#kt-encanto')).zIndex),'2147482000',onde+': prioridade da janela')
   await p.evaluate(()=>document.body.prepend(document.querySelector('#kt-encanto')));assert.equal(await p.evaluate(()=>document.querySelector('#kt-encanto').matches(':modal')),false)
   assert.deepEqual(await porCima(),[],onde+': fora da camada de cima, o jogo cobriu a janela');if(FOTOS)await p.screenshot({path:FOTOS+'/'+k+'-'+w+'.png'})
   await p.evaluate(()=>document.querySelector('#kt-encanto').close());await p.waitForTimeout(60);assert.deepEqual(await sobrou(),[[],0],onde+': a janela fechada ficou na tela')
  }}
 assert.deepEqual(j.erros,[]);console.log('Janelas: fechada some, aberta fica na frente OK ·',4*Object.keys(abre).length,'casos');await j.fechar();process.exit()
})().catch(e=>{console.error((e.stack||e.message).slice(0,900));process.exit(1)})
