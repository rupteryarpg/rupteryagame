// Os conjuntos da mochila, a Pedra da Guarda no Ferreiro e as armaduras na wiki, no jogo de verdade e com toques de verdade.
// FOTOS=<prefixo> grava as telas no computador (1366 × 768) e no celular (844 × 390). node servidor/teste/defesas-ui.cjs
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),FOTO=process.env.FOTOS
;(async()=>{
 const j=await iniciar({trancar:true,tela:{width:1366,height:768}}),q=j.pagina;q.setDefaultTimeout(15000);const sql=j.banco.sql,P='rp_pixel_private.'
 const ate=(f,a,ms=15000)=>q.waitForFunction(f,a,{timeout:ms,polling:100});let tela='pc';const foto=async n=>{if(FOTO){await q.waitForTimeout(250);await q.screenshot({path:FOTO+'-'+tela+'-'+n+'.png'})}}
 const k=c=>c.repeat(24),heroi=async()=>(await sql(`select data->'characters'->'clerig' c from ${P}world_accounts where user_id=$1`,[j.contas[0].id]))[0].c
 try{
  await j.entrar(q,'clerig','Defesa');const L=await q.evaluate(()=>{const s=Armory.entries.filter(i=>i.kit&&i.allowed?.includes('clerig')&&i.level<=55&&i.level>=30&&(i.stats.def||i.stats.mdef)&&!i.premium);return Object.fromEntries(['chest','helmet','legs','boots','hands'].map(k=>[k,s.filter(i=>i.slot===k).sort((a,b)=>b.level-a.level)[0].id]))}),ids=Object.values(L)
  const bolsa=['pedra-da-guarda','pedra-da-guarda','pedra-da-guarda',...ids],eq={},se={},sb={},jo={};Object.entries(L).forEach(([s,id],n)=>{eq[s]=id;se[s]=k('abcde'[n]);jo[se[s]]={s:0,p:[]};sb[3+n]=k('f0123'[n]);jo[sb[3+n]]={s:0,p:[]}})
  const mag=Object.fromEntries(ids.map((id,n)=>[k('f0123'[n]),{s:0,p:[],d:n===1?'a':'f'}]))
  await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,clerig}',(data->'characters'->'clerig')||$1::jsonb),rev=rev+1 where user_id=$2`,[JSON.stringify({level:60,xp:0,gold:200000,equipment:{...eq,weapon:(await heroi()).equipment.weapon},starKeys:{equipment:se,bag:sb},joias:{...Object.fromEntries(Object.values(se).map(x=>[x,{s:0,p:[]}])),...mag},bag:bolsa}),j.contas[0].id])
  await q.evaluate(()=>document.querySelector('#rp-logout').click());await q.waitForSelector('body[data-cover]');await j.entrar(q,'clerig');await ate(()=>p.level===60&&rupteryaRPG.bag().length===8)
  for(tela of ['pc','celular']){
   if(tela==='celular'){await q.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();if(document.querySelector('#kt-presets')?.offsetParent)document.querySelector('#rp-inv-toggle').click()});await q.setViewportSize({width:844,height:390});await q.waitForTimeout(500)}
   await q.evaluate(()=>{if(!document.querySelector('#kt-presets')?.offsetParent)document.querySelector('#rp-inv-toggle').click()});await q.waitForSelector('#kt-presets .rp-pre-novo',{state:'visible'})
   if(tela==='pc'){
    await foto('1-vazio');await q.click('#kt-presets .rp-pre-novo');await q.fill('#kt-presets input','Físico');await foto('2-nome');await q.click('#kt-presets button[type=submit]');await ate(()=>p.presets?.length===1);await q.waitForSelector('#kt-presets .rp-pre-on')
    // Veste as da mochila pela operação do jogo, uma a uma, e salva o segundo.
    for(let n=0;n<5;n++){const r=await q.evaluate(([posicao,item])=>RPWorld.doing('equipar',{posicao,item}),[3+n,ids[n]]);assert.equal(r.erro,undefined)}
    await q.waitForSelector('#kt-presets .rp-pre:not(.rp-pre-on)');await q.click('#kt-presets .rp-pre-novo');await q.fill('#kt-presets input','Holy');await q.keyboard.press('Enter');await ate(()=>p.presets?.length===2);await foto('3-dois')
   }
   // Alterna com um toque.
   for(const [n,m] of [[0,'a'],[1,'f']]){await q.locator('#kt-presets .rp-pre-b').nth(n).click();await ate(n=>document.querySelectorAll('#kt-presets .rp-pre')[n]?.classList.contains('rp-pre-on'),n);assert.equal((await heroi()).starKeys.equipment.chest,k(m))}
   await foto('4-vestido');await q.locator('#kt-presets .rp-pre-m').first().click();await foto('5-opcoes');await q.click('#kt-presets [aria-label=Voltar]')
   const fora=await q.evaluate(()=>{const b=document.querySelector('#kt-presets'),r=b.getBoundingClientRect();return [...b.querySelectorAll('button')].filter(x=>{const c=x.getBoundingClientRect();return c.right>r.right+1||c.left<r.left-1||c.height<(innerHeight<500?26:20)}).map(x=>x.textContent)});assert.deepEqual(fora,[],'botões cabem na janela')
   // Ficha da peça que caiu com as duas defesas e da Pedra da Guarda.
   const cap=q.locator('#kt [data-slot=helmet]').first();if(await cap.count())await cap.click();await foto('6-ficha')
   // Ferreiro.
   await q.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();if(document.querySelector('#kt-presets')?.offsetParent)document.querySelector('#rp-inv-toggle').click();Armory.oficios.abrir('forja')});await q.waitForSelector('#kt-encanto.of-forja .of-palco')
   await q.locator('#kt-encanto .of-peca, #kt-encanto [data-chave]').nth(1).click().catch(()=>{});await foto('7-ferreiro')
   if(await q.locator('#kt-encanto .of-guarda').count()){const antes=(await heroi()).bag.filter(x=>x==='pedra-da-guarda').length;await q.locator('#kt-encanto .of-guarda .of-acao').click();await ate(n=>rupteryaRPG.bag().filter(i=>i==='pedra-da-guarda').length===n,antes-1);await q.waitForTimeout(1500);await foto('8-gravada');await q.waitForTimeout(2500)}
   await q.evaluate(()=>document.getElementById('kt-encanto').close());await q.waitForTimeout(tela==='pc'?900:300)
   // Wiki: a lista com as armaduras, o filtro e a página do monstro.
   await q.evaluate(()=>RPWiki.abrir({aba:'monstros'}));await foto('9-wiki');const n=async()=>q.locator('#rp-wiki .wk-bicho, .wk-bicho').count(),todos=await n();await q.locator('.wk-armadura button').nth(1).click();const f=await n();await q.locator('.wk-armadura button').nth(2).click();const m=await n();assert(f>40&&m>40&&f+m===todos,'filtro: '+[todos,f,m]);await foto('10-wiki-magica');await q.locator('.wk-armadura button').nth(0).click()
   await q.evaluate(()=>RPWiki.abrir({mob:'lance'}));await foto('11-wiki-bicho');await q.evaluate(()=>RPWiki.abrir({item:'pedra-da-guarda'}));await foto('12-wiki-pedra')
   await q.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()})
  }
  assert.deepEqual(j.erros,[],'erros na tela');console.log('Defesas na tela OK · conjuntos, Ferreiro e wiki no computador e no celular')
 }catch(e){console.log('FALHOU',String(e.message).slice(0,700),(e.stack||'').split('\n').find(l=>/defesas-ui/.test(l)));if(FOTO)await q.screenshot({path:FOTO+'-falha.png'}).catch(()=>{});process.exitCode=1}finally{await j.fechar();process.exit()}
})()
