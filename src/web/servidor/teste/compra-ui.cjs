// Compra pela tela do Ferreiro (loja.js) e da Alquimista, no jogo de verdade contra o servidor local: o iniciante acha e compra o básico, no computador e
// no celular. Prateleiras só do herói ou de todos, Ferro Ritual em quantidade, sem ouro, mochila cheia, o atalho da wiki e a janela em seis telas.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
const P='rp_pixel_private.'
let j,p
const sql=(q,v)=>j.banco.sql(q,v)
const ficha=async conta=>(await sql(`select data->'characters'->'glad' v from ${P}world_accounts where user_id=$1`,[conta]))[0].v
const falar=async id=>{
 for(let k=0;k<4;k++){
  const o=await p.evaluate(id=>{const b=Frontier.hosts.find(h=>h.id===id).building;place(p,b.x,b.y+2);updateCamera(0,true);const r=cv.getBoundingClientRect();return {x:r.left+(b.x*32+16-camera.drawX)/viewport.width*r.width,y:r.top+(b.y*32-20-camera.drawY)/viewport.height*r.height}},id)
  await p.mouse.click(o.x,o.y);if(await p.waitForSelector('#vt:not([hidden])',{timeout:3500}).then(()=>true,()=>false))return
 }
 throw Error(id+' não abriu')
}
;(async()=>{
 j=await iniciar({});p=j.pagina;p.setDefaultTimeout(15000)
 const ate=async(fn,arg,ms=12000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await p.evaluate(fn,arg))return;await p.waitForTimeout(80)}throw Error('esperou demais: '+fn+' '+JSON.stringify(arg??null))}
 try{
  await j.entrar(p,'glad')
  const conta=(await sql(`select user_id from ${P}world_accounts where active='glad' order by saved_at desc nulls last limit 1`))[0].user_id
  const por=async o=>{await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[conta,JSON.stringify(o)]);if(o.gold!==undefined)await ate(g=>p.gold===g,o.gold);if(o.bag)await ate(n=>rupteryaRPG.bag().length===n,o.bag.length)}
  for(const [tela,w,h] of [['computador',1366,768],['celular',390,844]]){
   await p.setViewportSize({width:w,height:h});await por({bag:[],gold:500000,equipment:{},level:1})
   // Uma peça de cada espaço, uma bolsa e o Ferro Ritual.
   const quer=await p.evaluate(()=>{const v=new Map();for(const i of Armory.entries.filter(i=>Armory.fontes.vende(i)&&!Armory.retired.has(i.slot))){const k=i.slot||i.id;if(!v.has(k)&&(!i.slot||i.classes?.includes('glad')||!i.classes?.length))v.set(k,i.id)}return [...v.values()]})
   assert(quer.length>=8&&quer.includes('ferro-ritual'),'loja curta: '+quer)
   await falar('w_blacksmith');await p.locator('.vt-porta[data-porta=loja]').click();await p.waitForSelector('#kt-encanto.of-loja[open] .lj-casa')
   assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.of-loja h4')].map(x=>x.textContent)),['Armas','Mão secundária','Armaduras','Colares e anéis','Bolsas','Materiais']);assert(await p.locator('.lj-compra').isEnabled(),'já abre com uma peça que dá para comprar')
   const nome=id=>p.evaluate(id=>Armory.book.get(id).name,id),casa=async id=>p.locator('.lj-casa[aria-label^="'+(await nome(id))+' ·"]')
   for(const id of quer){
    const antes=await ficha(conta),c=await casa(id);assert.equal(await c.count(),1,tela+': '+await nome(id)+' fora da prateleira');await c.scrollIntoViewIfNeeded();await c.click();await p.locator('.lj-compra').click()
    let f;for(const fim=Date.now()+12000;Date.now()<fim;){f=await ficha(conta);if(f.bag.length>antes.bag.length)break;await p.waitForTimeout(100)}
    assert.equal(f.bag.length,antes.bag.length+1,tela+': '+await nome(id)+' não chegou à mochila');assert(Number(f.gold)<Number(antes.gold),'ouro não desceu');await ate(t=>document.querySelector('.of-loja .of-st').textContent.includes(t),await nome(id))
   }
   console.log('ok',tela,'·',quer.length,'compras no Ferreiro')
   // O que acabou de comprar se veste daqui mesmo; vestido, o botão some.
   for(const slot of ['weapon','bag']){
    const id=await p.evaluate(([l,k])=>l.find(id=>Armory.book.get(id).slot===k),[quer,slot]);await (await casa(id)).click();await p.locator('.lj-veste').click();await ate(t=>document.querySelector('.of-loja .of-st').textContent==='Equipado · '+t,await nome(id)).catch(async e=>{throw Error(slot+' '+id+': '+await p.locator('.of-loja .of-st').innerText()+JSON.stringify(await ficha(conta)).slice(0,300))})
    const f=await ficha(conta);assert.equal(f.equipment[slot],id);assert(!f.bag.includes(id));assert.equal(await p.locator('.lj-veste').count(),0)
   }
   // Ferro Ritual: a barra escolhe quantos, até onde o ouro e a mochila deixam.
   const preco=await p.evaluate(()=>Armory.book.get('ferro-ritual').price);await por({bag:[],gold:preco*60});await (await casa('ferro-ritual')).click();const barra=p.locator('.lj-peca input[type=range]');assert.equal(await barra.getAttribute('max'),'60');await barra.fill('45');assert.match(await p.locator('.lj-compra').innerText(),new RegExp(String((preco*45).toLocaleString('pt-BR')).replace('.','\\.')))
   await p.locator('.lj-compra').click();await ate(()=>rupteryaRPG.bag().length===45);assert.equal(Number((await ficha(conta)).gold),preco*15)
   // Sem ouro e com a mochila cheia: o botão apaga e diz por quê.
   const cara=await p.evaluate(()=>RPLoja.lista().sort((a,b)=>b.price-a.price)[0].id);await por({gold:1});await (await casa(cara)).click();assert.equal(await p.locator('.lj-compra').isDisabled(),true);assert.match(await p.locator('.lj-peca .tr-nota').innerText(),/^Faltam/)
   const cabe=await p.evaluate(()=>Armory.capacity(rupteryaRPG.equipment()));await por({gold:500000,bag:Array(cabe).fill('colete-de-peles')});await ate(()=>/Mochila cheia/.test(document.querySelector('.lj-peca .tr-nota').textContent));assert.equal(await p.locator('.lj-compra').isDisabled(),true)
   // Só do meu herói, ou tudo.
   const meus=await p.locator('.lj-casa').count();await p.locator('.lj-meu').click();const todos=await p.locator('.lj-casa').count();assert(todos>meus,meus+' → '+todos);await p.locator('.lj-meu').click();assert.equal(await p.locator('.lj-casa').count(),meus)
   await p.locator('.of-loja .of-volta').click();await p.waitForSelector('#vt:not([hidden]) .vt-porta');await p.click('#vt-close')
   // Pela wiki a loja abre na peça, mesmo de outra classe.
   await p.evaluate(()=>RPLoja.abrir('','ramo-das-fontes'));assert.equal(await p.locator('.lj-casa[aria-pressed=true]').getAttribute('aria-label').then(t=>t.split(' · ')[0]),await nome('ramo-das-fontes'));assert.equal(await p.locator('.lj-meu').getAttribute('aria-pressed'),'false');await p.locator('.of-loja .of-x').click()
   console.log('ok',tela,'· quantidade, sem ouro, mochila cheia, filtro e atalho da wiki')
   await por({bag:[],gold:5000});await falar('w_alchemist');const antes=await ficha(conta);await p.locator('#vt .vt-row',{hasText:'Poção de Vida Pequena'}).locator('button').first().click()
   let f;for(const fim=Date.now()+12000;Date.now()<fim;){f=await ficha(conta);if(Number(f.gold)<Number(antes.gold))break;await p.waitForTimeout(100)}
   assert(Number(f.gold)<Number(antes.gold),tela+': poção não comprada');console.log('ok',tela,'· poção na Alquimista')
   await p.evaluate(()=>document.querySelector('#vt-close')?.click())
  }
  await por({level:30,gold:70000})
  for(const [w,h] of [[1280,720],[1366,768],[390,844],[360,640],[844,390],[667,375]]){
   await p.setViewportSize({width:w,height:h});await p.evaluate(()=>RPLoja.abrir('w_blacksmith','ferro-ritual'));await p.waitForSelector('.lj-peca input[type=range]')
   const m=await p.evaluate(()=>{const d=document.querySelector('#kt-encanto'),q=d.getBoundingClientRect(),dentro=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=q.left&&r.right<=q.right&&r.top>=q.top&&r.bottom<=q.bottom},g=d.querySelector('.lt-rola'),f=d.querySelector('.tr-ficha'),a=d.querySelector('.lt-mochila').getBoundingClientRect(),b=d.querySelector('.lt-balcao').getBoundingClientRect();
    return {janela:q.left>=-1&&q.right<=innerWidth+1&&q.top>=-1&&q.bottom<=innerHeight+1,partes:['header','.lt-mochila','.lt-balcao','.tr-ficha','.lj-compra','.lj-peca input','.lj-meu'].filter(s=>!dentro(d.querySelector(s))),lado:g.scrollWidth<=g.clientWidth+1&&f.scrollWidth<=f.clientWidth+1,altura:g.clientHeight>=90&&f.clientHeight>=80,junto:a.bottom<=b.top+1||a.right<=b.left+1}})
   assert.deepEqual(m,{janela:true,partes:[],lado:true,altura:true,junto:true},w+'x'+h)
   // A ficha de cada peça cabe na largura do balcão.
   assert.deepEqual(await p.evaluate(()=>{const r=[];for(const c of document.querySelectorAll('.lj-casa')){c.click();const f=document.querySelector('.tr-ficha'),q=f.getBoundingClientRect();if([...f.querySelectorAll('*')].some(e=>e.getBoundingClientRect().right>q.right+1||e.scrollWidth>e.clientWidth+1&&e.clientWidth>0&&getComputedStyle(e).display!=='inline'))r.push(c.getAttribute('aria-label'))}return r}),[],w+'x'+h);await p.locator('.of-loja .of-x').click()
  }
  console.log('ok loja inteira em seis tamanhos de tela')
  assert.deepEqual(j.erros,[]);console.log('Compra pela tela OK')
 }catch(e){console.error(String(e.stack||e).slice(0,1200));await p.screenshot({path:'/tmp/compra-falha.png',timeout:60000}).catch(()=>{});process.exitCode=1}finally{await j.fechar()}
})()
