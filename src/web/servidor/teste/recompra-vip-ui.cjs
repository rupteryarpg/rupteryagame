// Jogo montado contra o banco de teste em memória. CELULAR=1 para testar pelo toque.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs')
const cel=!!process.env.CELULAR,onde=cel?'celular':'computador',foto=process.env.FOTOS
async function testar(){
 const j=await iniciar({tela:cel?{width:390,height:844,celular:true,escala:2}:{width:1280,height:720}}),t=j.pagina,sql=j.banco.sql
 t.setDefaultTimeout(9000)
 try{
  await j.banco.db.exec(fs.readFileSync(path.join(__dirname,'../recompra-vip.sql'),'utf8'))
  await j.entrar(t,'glad','Cacador')
  const uid=j.contas[0].id,heroi=()=>j.personagem(0,'glad')
  const ficha=o=>sql("update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1",[uid,JSON.stringify(o)])
  const compra=()=>j.trafego.filter(x=>x.op==='repor_vip'),toca=l=>cel?l.tap():l.click()
  const tipo=x=>t.locator('#rp-recompra button[data-tipo='+x+']'),vida=tipo('vida'),mana=tipo('mana')
  const fotoPainel=async nome=>{
   await t.evaluate(()=>document.querySelector('#rp-recompra').scrollIntoView({block:'end'}))
   if(foto)await t.locator('#rp-estilo').screenshot({path:foto+'-'+onde+'-'+nome+'.png'})
  }
  await ficha({gold:50000,pots:1,level:70,bag:['pocao-de-mana-media'],equipment:{}})
  await t.waitForFunction(()=>p.level===70)
  await t.evaluate(()=>document.querySelector('#rp-farm-estilo').click())
  await vida.waitFor({state:'visible'});assert(await vida.isDisabled());assert(await mana.isDisabled())
  await sql("select rp_pixel_private.vip_dar($1,1,'teste')",[uid])
  const [v]=await sql('select rp_pixel_private.vip_ver($1) ate',[uid])
  await t.evaluate(ate=>RPVip.receber(+ate),v.ate)
  await t.waitForFunction(()=>!document.querySelector('#rp-recompra button').disabled)
  for(const x of [vida,mana])assert.equal(await x.getAttribute('aria-pressed'),'false')
  await toca(t.locator('.pc-vida .tm button').nth(1));await toca(t.locator('.pc-mana .tm button').nth(2))
  await toca(mana);assert.equal(await vida.getAttribute('aria-pressed'),'false')
  await toca(vida);await fotoPainel('ligado')
  assert.equal(await t.evaluate(()=>{const b=document.querySelector('#rp-recompra');return b.scrollWidth<=b.clientWidth+1}),true)
  assert.match(await mana.innerText(),/5\.000/)
  assert.match(await vida.innerText(),/440/)
  await t.evaluate(()=>{RHUNT.escolher({vidaPct:0,manaPct:0});document.querySelector('#rp-farm-estilo').click();Frontier.go(33)})
  await t.waitForFunction(()=>Frontier.huntAt(p)?.id===33)
  await t.evaluate(()=>RHUNT.ligar())
  assert(await t.evaluate(()=>RHUNT.farm().on))
  await t.waitForTimeout(3100);assert.equal(compra().length,0,'ainda há um frasco de cada')
  await ficha({bag:[]})
  await t.waitForFunction(()=>rupteryaRPG.bag().filter(x=>x==='pocao-de-mana-media').length===100)
  assert.equal((await heroi()).pots,1);assert.equal(compra().length,1)
  assert.equal(compra()[0].json.detalhe.custo,5000)
  await ficha({pots:0})
  await t.waitForFunction(()=>p.pots===100)
  assert.equal(compra().length,2);assert.equal(compra()[1].json.detalhe.custo,440)
  await t.evaluate(()=>{RHUNT.desligar();document.querySelector('#rp-farm-estilo').click()})
  await fotoPainel('reposto')
  await toca(vida);assert.equal(await vida.getAttribute('aria-pressed'),'false')
  await ficha({pots:0,bag:[]})
  await t.waitForTimeout(1800);assert.equal(compra().length,2,'farm parado')
  await t.evaluate(()=>RPVip.receber(null))
  await t.waitForFunction(()=>document.querySelector('#rp-recompra button').disabled)
  assert.deepEqual(j.erros,[])
  console.log(onde,'· VIP, opções independentes, última unidade, preço e Auto farm OK')
 }catch(e){
  console.log('Telas:',await t.evaluate(()=>[document.querySelector('#rp-recompra')?.outerHTML.slice(0,650),window.RHUNT?.farm(),window.RPVip?.ativo()]).catch(()=>null))
  console.log('Erros:',j.erros.slice(0,2),'Pedidos:',j.trafego.filter(x=>x.op==='repor_vip').slice(-2).map(x=>[x.corpo?.item,x.json?.erro,x.erro]))
  throw e
 }finally{await j.fechar()}
}
testar().catch(e=>{console.error(String(e.stack||e).slice(0,680));process.exitCode=1})
