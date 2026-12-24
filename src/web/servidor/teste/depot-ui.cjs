// Depot do salão e ouro da conta pela tela, no jogo de verdade contra o servidor local: clica no baú, guarda, escolhe quantos, arrasta, troca de
// personagem e tira com ele. Computador e celular.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',M='c'.repeat(24)
let j,p
const sql=(q,v)=>j.banco.sql(q,v),conta=()=>j.contas[0].id
const ate=async(fn,arg,ms=12000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await p.evaluate(fn,arg))return;await p.waitForTimeout(80)}throw Error('esperou demais: '+fn+' '+JSON.stringify(arg??null))}
const heroi=async h=>(await sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[conta(),h]))[0].c
const depot=async()=>(await sql(`select itens from ${P}deposito where user_id=$1`,[conta()]))[0]?.itens||[]
const casa=(lado,id)=>p.locator(`.dp-lado[data-lado=${lado}] button.of-peca`).filter({has:p.locator('.kt-art')}).and(p.locator(`[aria-label*="${id}"]`)).first()
// O baú é clicado no desenho dele, como o jogador faz.
async function abrir(toque){
 for(let k=0;k<3;k++){
  const o=await p.evaluate(()=>{const b=Frontier.hosts.find(h=>h.id==='w_depot').building;place(p,b.x+1,b.y+2);updateCamera(0,true);const r=cv.getBoundingClientRect();return {x:r.left+(b.x*32+16-camera.drawX)/viewport.width*r.width,y:r.top+(b.y*32+2-camera.drawY)/viewport.height*r.height}})
  toque?await p.touchscreen.tap(o.x,o.y):await p.mouse.click(o.x,o.y);if(await p.waitForSelector('#kt-encanto.of-depot[open]',{timeout:3000}).then(()=>true,()=>false)){await ate(()=>!!RPDepot.dados());return}
 }
 throw Error('o baú não abriu')
}
const ficha=async o=>{await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[conta(),JSON.stringify(o)])}
async function rodada(celular){
 j=await iniciar(celular?{tela:{width:390,height:844,celular:true,escala:2}}:{});p=j.pagina;p.setDefaultTimeout(9000)
 try{
  await j.entrar(p,'glad','Rupttor');const onde=celular?'celular: ':'computador: '
  await ficha({gold:1500,level:20,bag:['espada-da-vigilia',...Array(130).fill('ferro-ritual'),'pocao-de-mana'],starKeys:{equipment:{},bag:{'0':M}},joias:{[M]:{s:1,p:['joia-fogo-1']}},locks:{[M]:true}})
  await ate(()=>rupteryaRPG.bag().length===132)
  assert.equal(await p.evaluate(()=>RPDepot.aberto()),false);await abrir(celular);assert.equal(await p.evaluate(()=>RPDepot.aberto()),true)
  assert.match(await p.locator('.dp-lado[data-lado=depot] h3').innerText(),/0\/30/);assert.equal(await p.locator('.dp-lado[data-lado=depot] .dp-vazia').count(),30);assert.match(await p.locator('.of-depot .of-bolsa').innerText(),/1\.500/)
  // Item único vai com um toque, com o cadeado e as jóias dele.
  const tocar=l=>celular?l.tap():l.click();await tocar(casa('mochila','Lâmina de Vigilmar'));await ate(()=>RPDepot.dados().itens.length===1)
  assert.deepEqual(await depot(),[['espada-da-vigilia',M,1,{j:{s:1,p:['joia-fogo-1']},t:true}]]);assert.equal(await casa('depot','Lâmina de Vigilmar').locator('.rw-cadeado').count(),1);assert.equal(await p.locator('.dp-lado[data-lado=depot] .kt-cravada').count(),1,'a jóia da peça guardada aparece')
  assert.equal(await p.evaluate(()=>!!p.joias?.[Object.keys(p.joias||{})[0]]),false,'a jóia não ficou no herói')
  // O que empilha pergunta quantos.
  await tocar(casa('mochila','Ferro ritual'));await p.locator('.dp-quanto input').fill('120');assert.equal(await p.locator('.dp-vai').innerText(),'Guardar 120');await tocar(p.locator('.dp-vai'));await ate(()=>RPDepot.dados().ocupa===3)
  assert.equal((await depot())[1][2],120);assert.equal((await heroi('glad')).bag.filter(i=>i==='ferro-ritual').length,10);assert.match(await p.locator('.of-depot .of-st').innerText(),/120 × Ferro ritual no depot/)
  await tocar(casa('mochila','Ferro ritual'));await tocar(p.locator('.dp-nao'));assert.equal(await p.locator('.dp-quanto').isHidden(),true)
  if(!celular){
   // Com o mouse: arrastar para o outro lado, e Shift leva tudo sem perguntar.
   const a=await casa('mochila','Poção de Mana').boundingBox(),b=await p.locator('.dp-lado[data-lado=depot]').boundingBox();await p.mouse.move(a.x+20,a.y+20);await p.mouse.down();await p.mouse.move(a.x-60,a.y+60,{steps:4});await p.mouse.move(b.x+120,b.y+160,{steps:4});assert.equal(await p.locator('.of-fantasma').count(),1);await p.mouse.up()
   await ate(()=>RPDepot.dados().itens.some(e=>e[0]==='pocao-de-mana'));assert.equal(await p.locator('.of-fantasma').count(),0)
   await casa('mochila','Ferro ritual').click({modifiers:['Shift']});await ate(()=>RPDepot.dados().itens.find(e=>e[0]==='ferro-ritual')[2]===130);assert.deepEqual((await heroi('glad')).bag,[])
   // A ficha da peça guardada mostra a jóia dela.
   await casa('depot','Lâmina de Vigilmar').hover();assert.match(await p.locator('.of-depot .al-dica').innerText(),/Fogo/)
   // Mochila cheia: avisa e nada some.
   await ficha({bag:Array(19).fill('arco-de-teixo'),gold:1500});await ate(()=>rupteryaRPG.bag().length===19);await casa('depot','Poção de Mana').click();await ate(()=>/Sem espaço/.test(document.querySelector('.of-depot .of-st').textContent));assert.equal((await depot()).length,3)
  }
  await p.keyboard.press('Escape');await ate(()=>!RPDepot.aberto())
  // Outro personagem da conta: o mesmo ouro e o mesmo baú.
  await p.evaluate(()=>document.querySelector('#rp-logout')?.click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'mage','Rupttor');await ate(()=>p?.id==='mage'&&RPWorld.live());assert.equal(await p.evaluate(()=>p.gold),1500)
  await abrir(celular);await tocar(casa('depot','Lâmina de Vigilmar'));await ate(()=>!RPDepot.dados().itens.some(e=>e[0]==='espada-da-vigilia'))
  const m=await heroi('mage');assert(m.bag.includes('espada-da-vigilia'));assert.deepEqual([m.joias[M],m.locks[M]],[{s:1,p:['joia-fogo-1']},true])
  // Saiu do salão com a janela aberta: ela fecha, e longe de casa não abre.
  await p.evaluate(()=>Frontier.go(14));await ate(()=>!!Frontier.huntAt(p)?.id&&!RPDepot.aberto());await p.evaluate(()=>RPDepot.abrir());assert.equal(await p.evaluate(()=>RPDepot.aberto()),false)
  assert.deepEqual(j.erros,[]);console.log(onde+'baú, quantidade, '+(celular?'':'arrastar, ')+'ficha da peça e ouro da conta com dois personagens: OK')
 }catch(e){console.log('FALHOU '+(celular?'celular ':'computador ')+String(e.stack||e).slice(0,900),JSON.stringify(j.erros).slice(0,300));await p.screenshot({path:'/tmp/depot-ui.png'}).catch(()=>{});process.exitCode=1}
 await j.fechar()
}
;(async()=>{for(const c of [false,true])await rodada(c);console.log('Depot na tela '+(process.exitCode?'FALHOU':'OK'));process.exit(process.exitCode||0)})()
