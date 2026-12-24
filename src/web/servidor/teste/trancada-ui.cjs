// Bolsa trancada pela tela (trancada.js), no jogo de verdade contra o servidor local: o número no inventário, tirar pagando, sem ouro, com a mochila
// cheia, de graça com Premium, jogar fora em dois toques, o caminho pelo depot, os avisos do saque e a janela em seis telas. Computador e celular.
// O que cai e para onde vai é do servidor: regras.cjs.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',M=n=>String(n).repeat(24).slice(0,24)
let j,p
const sql=(q,v)=>j.banco.sql(q,v),conta=()=>j.contas[0].id,heroi=async()=>(await sql(`select data->'characters'->'glad' c from ${P}world_accounts where user_id=$1`,[conta()]))[0].c
const ate=async(fn,arg,ms=12000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await p.evaluate(fn,arg))return;await p.waitForTimeout(80)}throw Error('esperou demais: '+fn+' '+JSON.stringify(arg??null))}
const ficha=async o=>{await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[conta(),JSON.stringify(o)]);if(o.bag)await ate(n=>rupteryaRPG.bag().length===n,o.bag.length);if(o.gold!==undefined)await ate(g=>p.gold===g,o.gold)}
const guarda=async(l,premium=false)=>sql(`insert into ${P}deposito(user_id,trancados,premium_ate) values($1,$2,$3) on conflict(user_id) do update set trancados=excluded.trancados,premium_ate=excluded.premium_ate`,[conta(),JSON.stringify(l),premium?'2099-01-01':null])
const na=async()=>(await sql(`select trancados from ${P}deposito where user_id=$1`,[conta()]))[0].trancados
async function rodada(celular){
 j=await iniciar(celular?{tela:{width:390,height:844,celular:true,escala:2}}:{});p=j.pagina;p.setDefaultTimeout(9000);const onde=celular?'celular':'computador',toca=l=>celular?l.tap():l.click()
 const st=()=>p.locator('.of-trancada .of-st').innerText(),abre=async()=>{await p.evaluate(()=>RPTrancada.abrir());await p.waitForSelector('#kt-encanto.of-trancada[open]')}
 try{
  await j.entrar(p,'glad','Rupttor')
  const it=(await sql(`select id from ${P}cat_itens where base=id and kit and not premium and not eco and fonte is null and slot in('chest','boots','helmet') and raridade>=3 and nivel<=60 order by id limit 60`)).map(x=>x.id),nomes=await p.evaluate(l=>l.map(id=>Armory.book.get(id).name),it)
  await ficha({level:60,gold:29999,bag:[],equipment:{}});await guarda([[it[0],M('a'),1,{j:{s:1,p:[]}}],[it[1],M('b'),1,{j:{s:0,p:[]}}],[it[2],null,1,null]])
  // ── O inventário diz quantas há e abre a janela
  await p.evaluate(()=>Armory.open('gear'));await ate(()=>document.querySelector('#kt-gear .tr-abre b').textContent==='3');await toca(p.locator('#kt-gear .tr-abre'));await p.waitForSelector('.of-trancada[open] .of-peca');assert.equal(await p.locator('.of-trancada .of-peca').count(),3);assert.equal(await p.locator('.of-trancada .of-volta').count(),0)
  // Falta 1 de ouro: não tira. O ouro chegou com a janela aberta: o botão acende sozinho.
  assert.equal(await p.locator('.tr-tira').isDisabled(),true);assert.match(await p.locator('.tr-nota').innerText(),/Faltam 1\b/);await ficha({gold:70000});await p.waitForSelector('.tr-tira:enabled');assert.match(await p.locator('.tr-tira').innerText(),/30\.000/)
  await toca(p.locator('.tr-tira'));await ate(()=>document.querySelectorAll('.of-trancada .of-peca').length===2);let h=await heroi();assert.equal(Number(h.gold),40000);assert.deepEqual(h.bag,[it[0]]);assert.deepEqual(h.joias[M('a')],{s:1,p:[]});assert.match(await st(),/na mochila/);assert((await st()).includes(nomes[0]))
  // A segunda peça vira a escolhida com um toque, e sai ela.
  await toca(p.locator('.of-trancada .of-peca').nth(1));await toca(p.locator('.tr-tira'));await ate(()=>document.querySelectorAll('.of-trancada .of-peca').length===1);h=await heroi();assert.deepEqual(h.bag.slice().sort(),[it[0],it[2]].sort());assert.equal(Number(h.gold),10000)
  console.log('ok',onde,'· número no inventário, tirar por 30.000, sem ouro não tira')
  // ── Mochila cheia não tira; Premium tira de graça
  await toca(p.locator('.of-trancada .of-x'));const cabe=await p.evaluate(()=>Armory.capacity(rupteryaRPG.equipment()));await ficha({bag:Array(cabe).fill('colete-de-peles'),gold:50000});await abre();await p.waitForSelector('.of-trancada .of-peca');assert.equal(await p.locator('.tr-tira').isDisabled(),true);assert.match(await p.locator('.tr-nota').innerText(),/espaço na mochila/)
  await toca(p.locator('.of-trancada .of-x'));await ficha({bag:[],gold:5});await guarda(await na(),true);await abre();await ate(()=>/de graça/.test(document.querySelector('.tr-tira')?.textContent||''));await toca(p.locator('.tr-tira'));await ate(()=>!document.querySelector('.of-trancada .of-peca'));h=await heroi();assert.equal(Number(h.gold),5);assert.deepEqual(h.bag,[it[1]]);assert.match(await p.locator('.of-trancada .lt-nada').innerText(),/Nenhuma peça/);await toca(p.locator('.of-trancada .of-x'))
  // ── Jogar fora: um toque só pergunta; o segundo joga, sem gastar ouro
  await guarda([[it[3],null,1,null],[it[4],null,1,null]]);await abre();await p.waitForSelector('.of-trancada .of-peca');await toca(p.locator('.tr-fora'));await p.waitForTimeout(250);assert.equal((await na()).length,2);assert.match(await p.locator('.tr-fora').innerText(),/Confirmar/);await toca(p.locator('.tr-fora'));await ate(()=>document.querySelectorAll('.of-trancada .of-peca').length===1);assert.deepEqual((await na()).map(x=>x[0]),[it[4]]);assert.equal(Number((await heroi()).gold),5);await toca(p.locator('.of-trancada .of-x'))
  console.log('ok',onde,'· mochila cheia, Premium de graça e jogar fora em dois toques')
  // ── Pelo depot: o ‹ volta para ele
  await p.evaluate(()=>{for(const b of document.querySelectorAll('#kt .rw-window:not([hidden]) .rw-x'))b.click();RPDepot.abrir()});await toca(p.locator('.of-depot .tr-abre'));await p.waitForSelector('.of-trancada[open]');await toca(p.locator('.of-trancada .of-volta'));await p.waitForSelector('.of-depot[open]');await toca(p.locator('.of-depot .of-x'))
  // ── O saque: a peça valiosa é avisada pela bolsa trancada, o resto pelo depot; sem lugar em nenhum, diz qual estava cheio
  await guarda([[it[4],null,1,null],[it[5],null,1,null]]);await p.evaluate(e=>rupteryaRPG.received({modo:'caca',itens:[],perdidos:[],depot:[e,'selo-raro'],troca:0},p),it[5]);await ate(()=>document.querySelector('#kt-gear .tr-abre b').textContent==='2')
  await p.evaluate(e=>rupteryaRPG.received({modo:'caca',itens:[],perdidos:[e],depot:[],troca:0},p),it[6]);const reg=await p.evaluate(()=>document.querySelector('#log')?.textContent||'');assert(reg.includes('na bolsa trancada: '+nomes[5]),reg.slice(-400));assert.match(reg,/no depot: Selo Raro/i);assert(!reg.includes('no depot: '+nomes[5]));assert(reg.includes('bolsa trancada cheias · perdido: '+nomes[6]))
  // ── Na caçada também dá para tirar
  await ficha({gold:31000});await p.evaluate(()=>Frontier.go(5));await ate(()=>!Frontier.town(p));await abre();await p.waitForSelector('.tr-tira:enabled');await toca(p.locator('.tr-tira'));await ate(()=>document.querySelectorAll('.of-trancada .of-peca').length===1);assert.equal((await heroi()).bag.length,2);await toca(p.locator('.of-trancada .of-x'))
  console.log('ok',onde,'· depot, avisos do saque e tirar no meio da caçada')
  if(!celular){
   await guarda(Array.from({length:60},(_,n)=>[it[n%it.length],null,1,null]))
   for(const [w,alt] of [[1280,720],[1366,768],[390,844],[360,640],[844,390],[667,375]]){
    await p.setViewportSize({width:w,height:alt});await abre();await ate(()=>document.querySelectorAll('.of-trancada .of-peca').length===60)
    const m=await p.evaluate(()=>{const d=document.querySelector('#kt-encanto'),q=d.getBoundingClientRect(),dentro=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=q.left&&r.right<=q.right&&r.top>=q.top&&r.bottom<=q.bottom},g=d.querySelector('.al-grade'),f=d.querySelector('.tr-ficha');return {janela:q.left>=-1&&q.right<=innerWidth+1&&q.top>=-1&&q.bottom<=innerHeight+1,partes:['header','.dp-lado','.tr-ficha','.tr-tira','.tr-fora'].filter(s=>!dentro(d.querySelector(s))),lado:g.scrollWidth<=g.clientWidth+1&&f.scrollWidth<=f.clientWidth+1,altura:g.clientHeight>=88&&f.clientHeight>=88}})
    assert.deepEqual(m,{janela:true,partes:[],lado:true,altura:true},w+'x'+alt);await p.locator('.of-trancada .of-x').click()
   }
   console.log('ok bolsa trancada inteira em seis tamanhos de tela')
  }
  assert.deepEqual(j.erros,[])
 }catch(e){await p.screenshot({path:'/tmp/trancada-ui-falha.png'}).catch(()=>{});throw e}finally{await j.fechar()}
}
;(async()=>{await rodada(false);await rodada(true);console.log('Bolsa trancada pela tela: tudo certo')})().catch(e=>{console.error('FALHOU:',String(e.stack||e).slice(0,1100));process.exit(1)})
