// A Loja da conta pela tela (vitrine.js), no jogo de verdade contra o servidor local: abre pelo botão com um pedido só, resgata o VIP com um pedido só, mostra
// até quando vale, aguenta servidor sem resposta e resposta perdida, mostra a loja fechada e as vantagens que o banco mandar, o cadeado do filtro leva até ela,
// e cabe em todas as telas nas cinco línguas. Computador; com CELULAR=1, celular em pé e deitado.  node servidor/teste/vitrine-ui.cjs
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',cel=!!process.env.CELULAR,onde=cel?'celular':'computador'
const TELAS=cel?[[390,844],[360,640],[844,390],[667,375]]:[[1366,768],[1920,1080],[1280,720],[1024,600]]
;(async()=>{
 const j=await iniciar({trancar:true,tela:{width:TELAS[0][0],height:TELAS[0][1],...(cel?{celular:true,escala:2}:{})}}),p=j.pagina,sql=(q,v)=>j.banco.sql(q,v),um=async(q,v)=>(await sql(q,v))[0];p.setDefaultTimeout(30000)
 const caso=t=>console.log('ok',onde,'·',t),D='#rp-vitrine',botao=p.locator(D+' .lv-botao'),toca=l=>cel?l.tap():l.click(),conta=()=>j.contas[0].id,mexe=x=>sql(`update ${P}cat_config set valor=valor||$1::jsonb where chave='loja'`,[JSON.stringify(x)])
 const pedidos=op=>j.trafego.filter(t=>t.fn==='rp_loja'&&(!op||t.op===op)).length,texto=(s=D)=>p.locator(s).innerText(),fecha=async()=>{await toca(p.locator(D+' [data-fechar]'));await p.waitForSelector(D,{state:'hidden'})}
 const abre=async()=>{if(cel){await toca(p.locator('#rp-menu-btn'));await p.waitForTimeout(250)}await toca(p.locator('#lj-open'));await p.waitForSelector(D+'[open] .lv-carta')},pronta=()=>p.waitForFunction(()=>/Resgatar|VIP ativo|acabou/.test(document.querySelector('#rp-vitrine').textContent))
 const ouvintes=()=>um(`select (select ate from ${P}vip where user_id=$1) ate,${P}eh_vip($1) e,(select count(*)::int from ${P}loja_resgates where user_id=$1) n`,[conta()])
 const cabe=async q=>{const m=await p.evaluate(()=>{const d=document.querySelector('#rp-vitrine'),R=d.getBoundingClientRect(),v=e=>e.checkVisibility()&&e.getBoundingClientRect().width,rola=d.querySelector('.lv-rola');
   const saem=[...d.querySelectorAll('*')].filter(e=>v(e)&&!e.closest('.lv-rua')).filter(e=>{const r=e.getBoundingClientRect();return r.left<R.left-1||r.right>R.right+1||!rola.contains(e)&&(r.bottom>R.bottom+1||r.top<R.top-1)}).map(e=>e.className||e.tagName);
   const corta=[...d.querySelectorAll('b,small,span,p,h2,em,strong,button')].filter(v).filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>(e.className||e.tagName)+':'+e.textContent);
   const toques=[...d.querySelectorAll('button')].filter(v).map(e=>e.getBoundingClientRect().height);
   return {fora:R.left<-1||R.top<-1||R.right>innerWidth+1||R.bottom>innerHeight+1,saem,corta,menor:Math.min(...toques),rola:rola.clientHeight,linha:d.querySelector('.lv-da li').offsetHeight}})
  if(m.fora||m.saem.length||m.corta.length||m.menor<32||m.rola<Math.min(56,m.linha))ruins.push(q+': '+JSON.stringify(m))},ruins=[] // junta todas, para ver de uma vez
 try{
  await j.entrar(p,'glad','Rupttor');await p.waitForTimeout(600)
  // ── O botão: um ponto de novidade até abrir, e um pedido só ao abrir
  assert.equal(await p.evaluate(()=>document.querySelector('#lj-open').classList.contains('lv-nova')),true);assert.equal(pedidos(),0,'nada antes de abrir')
  if(!cel)for(const [w,h] of TELAS){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);const b=await p.evaluate(()=>{const b=document.querySelector('#lj-open'),r=b.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [r.left>=0&&r.right<=innerWidth&&r.top>=0,!!t&&b.contains(t)]});assert.deepEqual(b,[true,true],'botão em '+w+'x'+h)}
  if(!cel)await p.setViewportSize({width:TELAS[0][0],height:TELAS[0][1]})
  await abre();await pronta();assert.equal(pedidos(),1);assert.equal(await p.evaluate(()=>document.querySelector('#lj-open').classList.contains('lv-nova')),false);let t=await texto();for(const x of [/Tudo grátis nos testes/,/Resgatar grátis/,/30 dias para todos os heróis/,/12 horas de farm offline/,/Filtro item por item/])assert.match(t,x);assert.doesNotMatch(t,/R\$|\$|preço|undefined|NaN/i)
  // "Em breve" só onde a vantagem ainda não está no jogo
  assert.match(t,/Depot com 60 espaços/);assert.match(t,/Bolsa trancada de graça/);assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#rp-vitrine .lv-da li')].map(l=>!!l.querySelector('em'))),await p.evaluate(()=>[!window.RPOffline,!window.RPFiltro,false,false]));caso('abre pelo botão, com um pedido')
  // ── As telas e as línguas, antes do resgate
  const nos=()=>p.evaluate(()=>{const o=[],w=document.createTreeWalker(document.querySelector('#rp-vitrine'),4);for(let n=w.nextNode();n;n=w.nextNode())if(/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(n.data)&&n.parentElement.checkVisibility())o.push(n.data);return o})
  const voltas=async q=>{const pt=await nos();for(const l of ['pt','en','es','ru','zh']){await p.evaluate(l=>RPIdioma.trocar(l),l);await p.waitForTimeout(120);if(l!=='pt'){const s=(await nos()).filter(x=>pt.includes(x)&&!/^VIP$/.test(x)&&!(l==='es'&&/^Gratis$/.test(x)));assert.deepEqual(s,[],q+' em português na língua '+l)}for(const [w,h] of TELAS){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(80);await cabe([q,l,w+'x'+h].join(' '))}}await p.evaluate(()=>RPIdioma.trocar('pt'));await p.setViewportSize({width:TELAS[0][0],height:TELAS[0][1]});await p.waitForTimeout(150);assert.deepEqual(ruins,[])}
  await voltas('antes');await fecha();caso('cabe em '+TELAS.length+' telas nas cinco línguas')
  // ── Servidor sem resposta ao abrir: avisa e deixa tentar de novo
  j.rede.some=c=>c.op==='abrir';await abre();await p.waitForFunction(()=>/Tentar de novo/.test(document.querySelector('#rp-vitrine').textContent));assert.match(await texto(),/Sem resposta do servidor/);await cabe('sem resposta');j.rede.some=null;await toca(botao);await pronta();assert.match(await texto(),/Resgatar grátis/);await fecha();caso('sem resposta: avisa e tenta de novo')
  // ── O cadeado do filtro traz até aqui
  await p.evaluate(()=>RPFiltro.abrir());await toca(p.locator('#kt-encanto .fc-loja'));await p.waitForSelector(D+'[open]');assert.equal(await p.evaluate(()=>document.querySelector('#kt-encanto').open),false);await pronta();caso('do cadeado do filtro até a loja')
  // ── Resgata: dois toques seguidos, um pedido só
  await p.evaluate(()=>{const b=document.querySelector('#rp-vitrine .lv-botao');b.click();document.querySelector('#rp-vitrine .lv-botao').click()});await p.waitForSelector(D+'.lv-vip');t=await texto();assert.match(t,/VIP resgatado!/);assert.match(t,/Faltam 30 dias/);assert.equal(pedidos('resgatar'),1);assert.equal(await botao.count(),0)
  const s=await ouvintes();assert.deepEqual([s.e,s.n],[true,1]);assert(Math.abs(await p.evaluate(()=>RPVip.ativo()&&RPVip.ate())-s.ate)<=1);assert(Math.abs(+s.ate-Date.now()-30*864e5)<12e4);await voltas('depois');assert.equal(await p.evaluate(()=>RPFiltro.vip?.()),true);await fecha();caso('resgata uma vez, com a data do servidor, e o filtro abre na hora')
  // ── Quem já é VIP: em outro aparelho também
  await p.evaluate(()=>localStorage.clear());await p.reload({timeout:60000});await j.entrar(p,'glad');await p.waitForFunction(()=>RPVip.ativo());await abre();await pronta();t=await texto();assert.match(t,/VIP ativo/);assert.doesNotMatch(t,/Resgatar/);await fecha();caso('em outro aparelho o VIP já está lá')
  // ── A resposta do resgate se perdeu: o servidor deu, a tela não soube. Tocar de novo mostra o VIP, sem dar outro.
  await sql(`select ${P}vip_tirar($1)`,[conta()]);await p.evaluate(()=>RPVip.receber(null));await abre();await pronta();j.rede.some=c=>c.op==='resgatar';await toca(botao);await p.waitForFunction(()=>/Sem resposta/.test(document.querySelector('#rp-vitrine .lv-st').textContent));j.rede.some=null;await toca(botao);await p.waitForSelector(D+'.lv-vip');assert.match(await texto(),/Sua conta já é VIP/);assert.equal((await ouvintes()).n,2);await fecha();caso('resposta perdida: o VIP aparece, e não vem em dobro')
  // ── Acabou com a loja aberta; o grátis desligado no banco; as vantagens que o banco mandar
  await sql(`select ${P}vip_tirar($1)`,[conta()]);await mexe({vip:['offline','filtro']});await abre();await pronta();await p.evaluate(()=>RPVip.receber(null));assert.equal(await p.locator(D+' .lv-da li').count(),2);assert.doesNotMatch(await texto(),/Depot/);await voltas('duas vantagens');await fecha()
  await mexe({gratis:false});await abre();await pronta();t=await texto();assert.match(t,/O resgate grátis dos testes acabou/);assert.doesNotMatch(t,/Tudo grátis/);assert(await botao.isDisabled());assert.equal((await ouvintes()).e,false);await voltas('fechada');await fecha();caso('só as vantagens que o banco mandar, e a loja fechada')
  const n=pedidos();await p.waitForTimeout(3000);assert.equal(pedidos(),n,'parada, não pede nada');assert.deepEqual(j.erros,[]);console.log('Loja na tela OK ·',onde)
 }catch(e){console.error(String(e.stack||e).slice(0,2500));await p.screenshot({path:`/tmp/vitrine-ui-${onde}.png`,timeout:60000}).catch(()=>{});process.exitCode=1}finally{await j.fechar()}
})()
