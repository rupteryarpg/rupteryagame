// Compra pela tela do Ferreiro e da Alquimista, no jogo de verdade contra o servidor local: o iniciante acha e compra o básico, no computador e no celular.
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
 try{
  await j.entrar(p,'glad')
  const conta=(await sql(`select user_id from ${P}world_accounts where active='glad' order by saved_at desc nulls last limit 1`))[0].user_id
  for(const [tela,w,h] of [['computador',1366,768],['celular',390,844]]){
   await p.setViewportSize({width:w,height:h})
   await sql(`update ${P}world_accounts set data=jsonb_set(jsonb_set(data,'{characters,glad,bag}','[]'),'{characters,glad,gold}','500000'),rev=rev+1 where user_id=$1`,[conta])
   await p.evaluate(()=>document.querySelector('#rp-logout')?.click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'glad')
   // Uma peça de cada espaço, uma bolsa e o Ferro Ritual.
   const quer=await p.evaluate(()=>{const v=new Map();for(const i of Armory.entries.filter(Armory.fontes.vende)){const k=i.slot||i.id;if(!v.has(k)&&(!i.slot||i.classes?.includes('glad')||!i.classes?.length))v.set(k,i.id)}return [...v.values()]})
   assert(quer.length>=8&&quer.includes('ferro-ritual'),'loja curta: '+quer)
   await falar('w_blacksmith');await p.locator('#vt .vt-row',{hasText:'Equipamentos'}).locator('button').first().click();await p.waitForSelector('#kt-rows .kt-row')
   for(const id of quer){
    const antes=await ficha(conta),nome=await p.evaluate(id=>Armory.at?.(id)?.name||Armory.entries.find(i=>i.id===id).name,id)
    const b=p.locator(`#kt-rows .kt-row:has([data-id="${id}"]) button, #kt-rows .kt-row[data-id="${id}"] button`).filter({hasText:/ouro|Comprar/}).first()
    await b.scrollIntoViewIfNeeded();await b.click()
    let f;for(const fim=Date.now()+12000;Date.now()<fim;){f=await ficha(conta);if(f.bag.length>antes.bag.length)break;await p.waitForTimeout(100)}
    assert.equal(f.bag.length,antes.bag.length+1,tela+': '+nome+' não chegou à mochila');assert(Number(f.gold)<Number(antes.gold),'ouro não desceu')
    await p.waitForTimeout(150)
   }
   console.log('ok',tela,'·',quer.length,'compras no Ferreiro')
   await p.evaluate(()=>{for(const b of document.querySelectorAll('#kt .rw-window:not([hidden]) .rw-x'))b.click()})
   await falar('w_alchemist');const antes=await ficha(conta);await p.locator('#vt .vt-row',{hasText:'Poção de Vida Pequena'}).locator('button').first().click()
   let f;for(const fim=Date.now()+12000;Date.now()<fim;){f=await ficha(conta);if(Number(f.gold)<Number(antes.gold))break;await p.waitForTimeout(100)}
   assert(Number(f.gold)<Number(antes.gold),tela+': poção não comprada');console.log('ok',tela,'· poção na Alquimista')
   await p.evaluate(()=>document.querySelector('#vt-close')?.click())
  }
  assert.deepEqual(j.erros,[]);console.log('Compra pela tela OK')
 }catch(e){console.error(e);await p.screenshot({path:'/tmp/compra-falha.png',timeout:60000}).catch(()=>{});process.exitCode=1}finally{await j.fechar()}
})()
