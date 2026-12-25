// O Ferreiro pela tela, no jogo de verdade contra o servidor local: o menu de quatro portas e a venda (vender.js). Marcar vários, barra de
// quantidade, atalhos, cadeados, o total, a pergunta antes de vender equipamento e o ‹ de volta. Computador e celular; no fim, a janela nas cinco telas.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',M=n=>String(n).repeat(24).slice(0,24)
let j,p
const sql=(q,v)=>j.banco.sql(q,v),conta=()=>j.contas[0].id,heroi=async()=>(await sql(`select data->'characters'->'glad' c from ${P}world_accounts where user_id=$1`,[conta()]))[0].c
const ate=async(fn,arg,ms=12000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await p.evaluate(fn,arg))return;await p.waitForTimeout(80)}throw Error('esperou demais: '+fn+' '+JSON.stringify(arg??null))}
const ficha=async o=>{await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[conta(),JSON.stringify(o)]);if(o.bag)await ate(b=>JSON.stringify(rupteryaRPG.bag().map(x=>x.split('@')[0]).length)===String(b.length),o.bag);await p.waitForTimeout(150)}
const num=t=>+(t.match(/[\d.]+/)?.[0]||'0').replace(/\./g,'')
const abrirFerreiro=async()=>{
 for(let k=0;k<3;k++){
  const o=await p.evaluate(()=>{const b=Frontier.hosts.find(h=>h.id==='w_blacksmith').building;place(p,b.x,b.y+2);updateCamera(0,true);const r=cv.getBoundingClientRect();return {x:r.left+(b.x*32+16-camera.drawX)/viewport.width*r.width,y:r.top+(b.y*32-20-camera.drawY)/viewport.height*r.height}})
  await p.mouse.click(o.x,o.y)
  if(await p.waitForSelector('#vt:not([hidden])',{timeout:3500}).then(()=>true,()=>false))return
 }
 throw Error('Ferreiro não abriu')
}
async function rodada(celular){
 j=await iniciar(celular?{tela:{width:390,height:844,celular:true,escala:2}}:{});p=j.pagina;p.setDefaultTimeout(9000);const onde=celular?'celular':'computador',toca=l=>celular?l.tap():l.click()
 const casa=nome=>p.locator('.of-vender .al-grade .of-peca[aria-label^="'+nome+'"]').first(),total=async()=>num(await p.locator('.lt-total b').innerText()),marcadas=()=>p.locator('.of-vender .of-peca[aria-pressed=true]').count()
 try{
  await j.entrar(p,'glad','Rupttor')
  const nome=async id=>p.evaluate(id=>Armory.book.get(id).name,id),venda=async id=>Number((await sql(`select venda from ${P}cat_itens where id=$1`,[id]))[0].venda)
  const peca=async(r,n=0)=>(await sql(`select id from ${P}cat_itens where base=id and kit and not premium and not eco and fonte is null and slot='boots' and raridade=$1 and nivel<=40 order by nivel,id offset $2 limit 1`,[r,n]))[0].id
  const [comum,comum2,raro,epico]=[await peca(0),await peca(0,1),await peca(2),await peca(3)],loot=(await sql(`select id from ${P}cat_itens where slot is null and grupo is null and venda>0 and raridade<3 and id not like 'joia-%' and id not like 'selo-%' and id not in('ferro-ritual','aco-estelar','nucleo-de-ruptura') order by venda limit 1`))[0].id
  const forte=(await sql(`select id from ${P}cat_itens where slot='boots' and base=id and kit and 'glad'=any(classes) and nivel between 40 and 60 order by raridade desc,nivel desc limit 1`))[0].id
  await ficha({level:60,gold:1000,equipment:{boots:forte},bag:[comum,comum2,raro,epico,...Array(5).fill(loot),...Array(12).fill('ferro-ritual'),'pocao-de-mana'],starKeys:{equipment:{},bag:{0:M('a'),1:M('b'),2:M('c'),3:M('d')}},joias:{[M('a')]:{s:1,p:[]},[M('b')]:{s:1,p:['joia-fogo-1']},[M('c')]:{s:0,p:[]},[M('d')]:{s:0,p:[]}},locks:{}})
  // ── O menu: quatro portas, e nada da mochila antes de tocar em Vender
  await abrirFerreiro();assert.deepEqual(await p.locator('#vt .vt-porta b').allInnerTexts(),['Vender','Forja','Jóias','Loja']);assert.equal(await p.locator('#vt .vt-row').count(),0)
  assert.equal(num(await p.locator('.vt-porta[data-porta=vender] small').innerText()),22)
  // ‹ volta das outras portas para o menu
  for(const [porta,alvo] of [['forja','.of-forja'],['joias','.of-janela']]){await toca(p.locator('.vt-porta[data-porta='+porta+']'));await p.waitForSelector('#kt-encanto'+alvo+'[open]');await toca(p.locator('#kt-encanto .of-volta'));await p.waitForSelector('#vt:not([hidden]) .vt-porta')}
  await toca(p.locator('.vt-porta[data-porta=vender]'));await p.waitForSelector('#kt-encanto.of-vender[open]')
  assert.equal(await marcadas(),0,'nada vem marcado');assert.equal(await p.locator('.lt-vende').isDisabled(),true);assert.equal(await p.locator('.of-vender .al-grade .of-peca').count(),7)
  console.log('ok',onde,'· menu de quatro portas, ‹ volta, e a venda abre sem nada marcado')
  // ── Um toque marca o monte inteiro; a barra escolhe quantos
  await toca(casa(await nome(loot)));const v=await venda(loot);assert.equal(await total(),v*5);const barra=p.locator('.lt-linha input[type=range]');assert.deepEqual([await barra.getAttribute('min'),await barra.getAttribute('max'),await barra.inputValue()],['1','5','5'])
  await barra.fill('3');assert.equal(await total(),v*3);assert.match(await p.locator('.lt-q').innerText(),/3\/5/);assert.equal(await p.locator('.lt-vende').innerText().then(t=>t.trim()),'Vender 3 itens')
  await toca(p.locator('.lt-vende'));await ate(()=>/3 itens vendidos/.test(document.querySelector('.of-vender .of-st').textContent));let h=await heroi();assert.equal(Number(h.gold),1000+v*3);assert.equal(h.bag.filter(x=>x===loot).length,2);assert.equal(await marcadas(),0)
  console.log('ok',onde,'· a barra vendeu 3 de 5, sem pergunta')
  // ── Com jóia não entra; atalho pula o que não vai; tocar de novo tira
  await toca(casa(await nome(comum2)));assert.match(await p.locator('.of-vender .of-st').innerText(),/Tem jóia/);assert.equal(await marcadas(),0)
  await toca(p.locator('.lt-atalho',{hasText:'Comum'}));assert.equal(await marcadas(),1);assert.equal(await total(),await venda(comum));await toca(p.locator('.lt-atalho',{hasText:'Comum'}));assert.equal(await marcadas(),0)
  // ── Vários de uma vez, com equipamento no meio: pergunta antes, mostrando quais
  await toca(casa(await nome(comum)));await toca(casa(await nome(epico)));await toca(casa(await nome(loot)));const soma=await venda(comum)+await venda(epico)+v*2;assert.equal(await total(),soma);const ouro=Number((await heroi()).gold)
  await toca(p.locator('.lt-vende'));const w=p.locator('.rp-cadeado-win');await w.waitFor();assert.deepEqual(await w.locator('.gd-linha b').allInnerTexts(),[await nome(epico),await nome(comum)]);assert.match(await w.innerText(),/4 itens/)
  await toca(w.locator('.gd-acoes button',{hasText:'Manter'}));await p.waitForTimeout(250);assert.equal(Number((await heroi()).gold),ouro,'Manter não vende');assert.equal(await marcadas(),3)
  await toca(p.locator('.lt-vende'));await w.waitFor();await toca(w.locator('.gd-ok'));await ate(()=>/4 itens vendidos/.test(document.querySelector('.of-vender .of-st').textContent));h=await heroi();assert.equal(Number(h.gold),ouro+soma);assert(!h.bag.includes(comum)&&!h.bag.includes(epico)&&!h.bag.includes(loot));assert.equal(h.joias[M('a')],undefined,'a marca da peça vendida saiu')
  console.log('ok',onde,'· vendeu peça comum, épica e espólio juntos, depois da pergunta')
  // ── Cadeados: o toque tranca em vez de vender, o servidor guarda, e o trancado não entra no balcão
  await toca(p.locator('.lt-trava'));await toca(casa(await nome(raro)));await ate(()=>document.querySelectorAll('.of-vender .rw-trancado').length===1);assert.equal((await heroi()).locks[M('c')],true)
  await toca(p.locator('.lt-trava'));await toca(casa(await nome(raro)));assert.match(await p.locator('.of-vender .of-st').innerText(),/Trancado/);assert.equal(await marcadas(),0)
  await toca(p.locator('.lt-trava'));await toca(casa(await nome(raro)));await ate(()=>!document.querySelector('.of-vender .rw-trancado'));await toca(p.locator('.lt-trava'));assert.equal((await heroi()).locks?.[M('c')],undefined)
  console.log('ok',onde,'· cadeados: tranca, recusa a venda e abre')
  // ── A mochila mudou por fora com a janela aberta: o balcão acompanha
  await toca(casa(await nome('ferro-ritual')));assert.equal(await total(),12*await venda('ferro-ritual'));await ficha({bag:[raro,...Array(4).fill('ferro-ritual')],starKeys:{equipment:{},bag:{0:M('c')}}});await ate(()=>document.querySelector('.lt-q')?.textContent==='4/4');assert.equal(await total(),4*await venda('ferro-ritual'))
  await toca(p.locator('.lt-limpa'));assert.equal(await marcadas(),0)
  // ── ‹ leva ao menu e × fecha
  await toca(p.locator('.of-vender .of-volta'));await p.waitForSelector('#vt:not([hidden]) .vt-porta');await toca(p.locator('.vt-porta[data-porta=vender]'));await p.waitForSelector('#kt-encanto.of-vender[open]');await toca(p.locator('.of-vender .of-x'));await ate(()=>!RPVender.aberto()&&document.querySelector('#vt').hidden)
  // ── O botão Vender do inventário abre a mesma janela, sem ‹
  await p.evaluate(()=>Armory.open('gear'));await toca(p.locator('#kt-sell'));await p.waitForSelector('#kt-encanto.of-vender[open]');assert.equal(await p.locator('.of-vender .of-volta').count(),0);await toca(p.locator('.of-vender .of-x'))
  // ── Um toque fora fecha a janela. Com algo no balcão, não: perderia a escolha. Soltar a barra para lá da moldura também não fecha
  if(!celular){
   const fora=()=>p.mouse.click(20,360),aberta=()=>p.evaluate(()=>!!document.querySelector('#kt-encanto[open]'))
   if(await p.locator('#kt-gear').isVisible())await p.keyboard.press('i')
   await p.evaluate(()=>RPVender.abrir());await fora();assert.equal(await aberta(),false);await p.evaluate(()=>RPVender.abrir());await toca(casa(await nome('ferro-ritual')));await fora();assert.equal(await aberta(),true,'com algo no balcão, fica')
   const r=await p.locator('.lt-linha input').boundingBox();await p.mouse.move(r.x+r.width-9,r.y+r.height/2);await p.mouse.down();await p.mouse.move(r.x+30,r.y+4,{steps:4});await p.mouse.move(20,360,{steps:4});await p.mouse.up();assert.equal(await aberta(),true,'arrastar a barra não fecha');assert.equal(await p.locator('.lt-q').innerText(),'1/4')
   await toca(p.locator('.lt-limpa'));await fora();assert.equal(await aberta(),false)
   for(const f of [()=>RPLoja.abrir(),()=>RPTrancada.abrir(),()=>RPDepot.abrir()]){await p.evaluate(f);await p.waitForTimeout(200);assert.equal(await aberta(),true);await fora();assert.equal(await aberta(),false,String(f))}
   await p.evaluate(()=>RPOficios.abrir('forja'));await p.waitForSelector('#kt-encanto[open]');await fora();assert.equal(await aberta(),true,'a Bigorna não herda o toque fora');await p.evaluate(()=>document.querySelector('#kt-encanto').close())
   console.log('ok toque fora: fecha a venda vazia, a loja, a bolsa e o depot')
  }
  // ── Mochila grande nas cinco telas: tudo dentro da janela, e o botão de vender sempre à vista
  if(!celular){
   const it=(await sql(`select id from ${P}cat_itens where base=id and kit and slot is not null and slot<>'loot' and raridade<5 order by md5(id) limit 34`)).map(x=>x.id),ls=(await sql(`select id from ${P}cat_itens where slot is null and venda>0 order by md5(id) limit 20`)).map(x=>x.id)
   await ficha({bag:[...it,...ls.flatMap(x=>Array(9).fill(x))],starKeys:{equipment:{},bag:{}},joias:{}})
   for(const [w2,h2] of [[1280,720],[1366,768],[390,844],[360,640],[844,390],[667,375]]){
    await p.setViewportSize({width:w2,height:h2});await p.evaluate(()=>Frontier.trade('w_blacksmith'));const porta=await p.locator('.vt-porta').evaluateAll(l=>l.map(b=>{const r=b.getBoundingClientRect(),t=[...b.children].every(c=>c.scrollWidth<=c.clientWidth+1&&c.getBoundingClientRect().bottom<=r.bottom+1);return [r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,t]}))
    assert.deepEqual(porta,Array(4).fill([true,true]),'menu em '+w2+'x'+h2);await p.locator('.vt-porta').first().click();await p.waitForSelector('#kt-encanto.of-vender[open]');for(const a of await p.locator('.lt-atalho').all())await a.click()
    const m=await p.evaluate(()=>{const d=document.querySelector('#kt-encanto'),q=d.getBoundingClientRect(),dentro=e=>{const r=e.getBoundingClientRect();return r.left>=q.left&&r.right<=q.right&&r.top>=q.top&&r.bottom<=q.bottom},r=document.querySelector('.lt-rola'),i=document.querySelector('.lt-itens');
     return {janela:q.left>=-1&&q.right<=innerWidth+1&&q.top>=-1&&q.bottom<=innerHeight+1,partes:['header','.lt-mochila','.lt-balcao','.lt-vende','.lt-total','.lt-trava'].filter(s=>!dentro(d.querySelector(s))),lado:r.scrollWidth<=r.clientWidth+1&&i.scrollWidth<=i.clientWidth+1,rola:r.clientHeight>=90&&i.clientHeight>=60,junto:document.querySelector('.lt-mochila').getBoundingClientRect().bottom<=document.querySelector('.lt-balcao').getBoundingClientRect().top+1||document.querySelector('.lt-mochila').getBoundingClientRect().right<=document.querySelector('.lt-balcao').getBoundingClientRect().left+1}})
    assert.deepEqual(m,{janela:true,partes:[],lado:true,rola:true,junto:true},'venda em '+w2+'x'+h2);await p.locator('.of-vender .of-x').click()
   }
   console.log('ok menu e venda inteiros em seis tamanhos de tela')
  }
  assert.deepEqual(j.erros,[])
 }catch(e){await p.screenshot({path:'/tmp/venda-ui-falha.png'}).catch(()=>{});throw e}finally{await j.fechar()}
}
;(async()=>{await rodada(false);await rodada(true);console.log('Venda pela tela do Ferreiro: tudo certo')})().catch(e=>{console.error('FALHOU:',e.message.slice(0,900));process.exit(1)})
