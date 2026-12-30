// Jogo montado contra o banco de teste em memória. CELULAR=1 para testar pelo toque.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs')
const cel=!!process.env.CELULAR,onde=cel?'celular':'computador',foto=process.env.FOTOS
async function testar(){
 const j=await iniciar({tela:cel?{width:390,height:844,celular:true,escala:2}:{width:1280,height:720}}),t=j.pagina,sql=j.banco.sql
 t.setDefaultTimeout(9000)
 try{
  for(const f of ['recompra-vip','recompra-offline'])await j.banco.db.exec(fs.readFileSync(path.join(__dirname,'../'+f+'.sql'),'utf8'))
  // A mana já estava ligada: no computador, por outro aparelho (a cópia do servidor); no celular, só neste aparelho, de antes de o servidor guardar.
  const uid=(j.contas[0]=await j.banco.usuario()).id
  if(cel)await t.evaluate(k=>localStorage.setItem(k,'{"vida":false,"mana":true}'),'rp-recompra-v1/'+uid+'/glad')
  else await sql(`insert into rp_pixel_private.offline(user_id,repoe) values($1,'{"glad":["mana"]}')`,[uid])
  await j.entrar(t,'glad','Cacador')
  const heroi=()=>j.personagem(0,'glad')
  const ficha=o=>sql("update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1",[uid,JSON.stringify(o)])
  const compra=()=>j.trafego.filter(x=>x.op==='repor_vip'),toca=l=>cel?l.tap():l.click()
  const tipo=x=>t.locator('#rp-recompra button[data-tipo='+x+']'),vida=tipo('vida'),mana=tipo('mana')
  const fotoPainel=async nome=>{
   await t.evaluate(()=>document.querySelector('#rp-recompra').scrollIntoView({block:'end'}))
   if(foto)await t.locator('#rp-estilo').screenshot({path:foto+'-'+onde+'-'+nome+'.png'})
  }
  await ficha({gold:50000,pots:11,level:70,bag:Array(11).fill('pocao-de-mana-media'),equipment:{}})
  await t.waitForFunction(()=>p.level===70)
  await t.evaluate(()=>document.querySelector('#rp-farm-estilo').click())
  await vida.waitFor({state:'visible'});assert(await vida.isDisabled());assert(await mana.isDisabled())
  await sql("select rp_pixel_private.vip_dar($1,1,'teste')",[uid])
  const [v]=await sql('select rp_pixel_private.vip_ver($1) ate',[uid])
  await t.evaluate(ate=>RPVip.receber(+ate),v.ate)
  await t.waitForFunction(()=>!document.querySelector('#rp-recompra button').disabled)
  await t.waitForFunction(()=>document.querySelector('#rp-recompra button[data-tipo=mana]').getAttribute('aria-pressed')==='true')
  await toca(t.locator('.pc-vida .tm button').nth(1));await toca(t.locator('.pc-mana .tm button').nth(2))
  assert.equal(await vida.getAttribute('aria-pressed'),'false')
  await toca(vida);await fotoPainel('ligado')
  // A escolha vai para o servidor: é ele que compra com o jogo fechado.
  const repoe=async()=>(await sql("select repoe->'glad' r from rp_pixel_private.offline where user_id=$1",[uid]))[0]?.r,espera=async v=>{for(let k=0;k<60&&JSON.stringify(await repoe())!==v;k++)await t.waitForTimeout(150);assert.equal(JSON.stringify(await repoe()),v)}
  await espera('["vida","mana"]')
  assert.equal(await t.evaluate(()=>{const b=document.querySelector('#rp-recompra');return b.scrollWidth<=b.clientWidth+1}),true)
  assert.match(await mana.innerText(),/5\.000/)
  assert.match(await vida.innerText(),/440/)
  await t.evaluate(()=>{RHUNT.escolher({vidaPct:0,manaPct:0});document.querySelector('#rp-farm-estilo').click();Frontier.go(33)})
  await t.waitForFunction(()=>Frontier.huntAt(p)?.id===33)
  await t.evaluate(()=>RHUNT.ligar())
  assert(await t.evaluate(()=>RHUNT.farm().on))
  await t.waitForTimeout(3100);assert.equal(compra().length,0,'ainda há onze de cada')
  await ficha({bag:Array(10).fill('pocao-de-mana-media')}) // sobraram dez: completa cem antes de acabar
  await t.waitForFunction(()=>rupteryaRPG.bag().filter(x=>x==='pocao-de-mana-media').length===100)
  assert.equal((await heroi()).pots,11);assert.equal(compra().length,1)
  assert.equal(compra()[0].json.detalhe.custo,4500)
  await ficha({pots:0})
  await t.waitForFunction(()=>p.pots===100)
  assert.equal(compra().length,2);assert.equal(compra()[1].json.detalhe.custo,440)
  await t.evaluate(()=>{RHUNT.desligar();document.querySelector('#rp-farm-estilo').click()})
  await fotoPainel('reposto')
  await toca(vida);assert.equal(await vida.getAttribute('aria-pressed'),'false')
  await espera('["mana"]')
  await ficha({pots:0,bag:[]})
  for(let k=0;k<80&&compra().length<3;k++)await t.waitForTimeout(100)
  await t.waitForTimeout(1200);assert.equal(compra().length,3,'Auto farm parado: a mana ligada continua; a vida, desligada, não');assert.equal((await heroi()).pots,0)
  // Fora do jogo três horas: a caçada seguiu, e a janela da volta diz quanto comprou e gastou.
  await ficha({gold:90000,bag:Array(20).fill('pocao-de-mana-media')});await t.waitForFunction(()=>p.gold>=90000)
  const [{a,k}]=await sql("select s.hy/64 a,min(s.kind) k from rp_pixel_private.olimpo_spawns s where s.hy/64=33 and s.i<20000 group by 1")
  const mede=(atras=0)=>sql(`update rp_pixel_private.combate set quando=quando-make_interval(secs=>$4::float8),estado=estado||jsonb_build_object('off',jsonb_build_object('a',$2::int,'em',extract(epoch from case when $4::numeric=0 then clock_timestamp() else quando end)-$4::numeric,'s',1200,'n',jsonb_build_object($3::text,140),'p','{"pocao-de-mana-media":20}'::jsonb)) where user_id=$1`,[uid,a,k,atras])
  await mede();await t.evaluate(()=>RPOffline.confere());await t.waitForFunction(()=>/Recompra de mana, jogo fechado1\.500 ouro\/h/.test(document.querySelector('#rp-farm-offline').textContent.replace(/\s+(?=\d)/g,'')))
  await fotoPainel('gasto-por-hora')
  await sql("update rp_pixel_private.vip set desde=desde-interval '1 day' where user_id=$1",[uid]) // já era VIP quando saiu
  await mede(10800)
  await t.waitForSelector('#rp-offline[open]');const [{u}]=await sql('select ultimo u from rp_pixel_private.offline where user_id=$1',[uid]);assert.equal(u.fim,'volta');assert(Math.abs(u.cacou-10800)<30);assert(u.gastou>0)
  const texto=(await t.locator('#rp-offline').innerText()).replace(/\s+/g,' '),nm=n=>n.toLocaleString('pt-BR');assert(texto.includes('A recompra comprou '+nm(u.comprou['pocao-de-mana-media'])+' poções por '+nm(u.gastou)+' de ouro.'),texto);assert.equal(await t.evaluate(()=>p.gold),+(await heroi()).gold)
  if(foto)await t.screenshot({path:foto+'-'+onde+'-volta.png'});await toca(t.locator('.fo-ok'))
  await t.evaluate(()=>RPVip.receber(null))
  await t.waitForFunction(()=>document.querySelector('#rp-recompra button').disabled)
  assert.deepEqual(j.erros,[])
  console.log(onde,'· VIP, opções independentes, dez restantes, preço, jogo fechado e cópia no servidor OK')
 }catch(e){
  console.log('Telas:',await t.evaluate(()=>[document.querySelector('#rp-recompra')?.outerHTML.slice(0,650),window.RHUNT?.farm(),window.RPVip?.ativo()]).catch(()=>null))
  console.log('Erros:',j.erros.slice(0,2),'Pedidos:',j.trafego.filter(x=>x.op==='repor_vip').slice(-2).map(x=>[x.corpo?.item,x.json?.erro,x.erro]))
  throw e
 }finally{await j.fechar()}
}
testar().catch(e=>{console.error(String(e.stack||e).slice(0,680));process.exitCode=1})
