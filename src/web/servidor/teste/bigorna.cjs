// Bigorna, Encantadora e mesa da Alquimista no jogo de verdade (servidor/bigorna.sql e oficios.js): arrastar a peça do corpo e da
// mochila para o encaixe, materiais "tenho/preciso", forjar, encantar com selo (chances, roleta, novo ou antigo), imbuir com Poeira
// e ouro, renovar e o aviso do fim. FOTOS=<prefixo> grava as telas
// de cada estado no computador (1440 × 900) e no celular (390 × 844).
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),FOTO=process.env.FOTOS
;(async()=>{
 const j=await iniciar({trancar:true,tela:{width:1440,height:900}}),p=j.pagina;p.setDefaultTimeout(15000);const sql=j.banco.sql
 const ate=(f,a,ms=15000)=>p.waitForFunction(f,a,{timeout:ms,polling:100})
 let tela='pc';const foto=async n=>{if(FOTO)await p.screenshot({path:FOTO+'-'+tela+'-'+n+'.png'})}
 const heroi=async()=>(await sql("select data->'characters'->'viking' c from rp_pixel_private.world_accounts where user_id=$1",[j.contas[0].id]))[0].c
 const carteira=async()=>(await sql("select dust,marks from rp_pixel_private.star_wallets where owner_id=$1 and hero='viking'",[j.contas[0].id]))[0]
 const arrasta=async(de,para)=>{const a=await de.boundingBox(),b=await p.locator(para).boundingBox()
  await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(a.x+a.width/2+20,a.y,{steps:3})
  await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8});await p.mouse.up();await p.waitForTimeout(150)}
 const abre=async o=>{await p.evaluate(o=>{document.getElementById('kt-encanto')?.close();Armory.oficios.abrir(o)},o);await p.waitForSelector('#kt-encanto.of-'+o+' .of-palco')}
 try{
  await j.entrar(p,'viking','Forja')
  // Machado +4 vestido (a forja do +5 pede 2 Ferro e 1 Aço) e botas +7 na mochila (o +8 pede Núcleo, que falta).
  const bolsa=['ferro-ritual','botas-de-trilha~7','ferro-ritual','ferro-ritual','aco-estelar','selo-raro','selo-raro','selo-lendario','selo-comum']
  await sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,viking}',(data->'characters'->'viking')||$1::jsonb),rev=rev+1 where user_id=$2`,
   [JSON.stringify({level:60,xp:0,gold:200000,equipment:{weapon:'machado-de-freixo~4'},starKeys:{equipment:{weapon:'f'.repeat(24)},bag:{}},bag:bolsa}),j.contas[0].id])
  await sql(`insert into rp_pixel_private.star_wallets(owner_id,hero,dust) values($1,'viking',220) on conflict(owner_id,hero) do update set dust=220`,[j.contas[0].id])
  const volta=async()=>{await p.evaluate(()=>{document.getElementById('kt-encanto')?.close();document.querySelector('#rp-logout').click()});await p.waitForSelector('body[data-cover]');await j.entrar(p,'viking')};await volta()
  await ate(()=>p.level===60&&rupteryaRPG.bag().length===9)

  for(tela of ['pc','celular']){
   if(tela==='celular'){await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300)}
   // ── janela da Encantadora: só a explicação e os selos
   for(let k=0;k<3&&!await p.isVisible('#vt .vt-selo');k++){
    const o=await p.evaluate(()=>{const b=Frontier.hosts.find(h=>h.id==='w_enchanter').building;place(p,b.x,b.y+2);updateCamera(0,true);const r=cv.getBoundingClientRect();return {x:r.left+(b.x*32+16-camera.drawX)/viewport.width*r.width,y:r.top+(b.y*32-20-camera.drawY)/viewport.height*r.height}})
    await p.mouse.click(o.x,o.y);await p.waitForSelector('#vt .vt-selo',{timeout:3500}).catch(()=>{})
   }
   assert.equal(await p.locator('#vt .vt-selo').count(),5,'os cinco selos');assert.equal(await p.locator('#vt .vt-row',{hasText:'Amuleto'}).count(),0)
   await foto('encantadora-npc');await p.click('#vt-close')
   // ── bigorna vazia, com a peça pronta e com material faltando
   await abre('forja');await foto('bigorna-vazia')
   assert.equal(await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').isDisabled(),true,'sem peça, o botão fica apagado')
   if(tela==='pc'){
    await arrasta(p.locator('#kt-encanto .of-peca').first(),'#kt-encanto .of-encaixe')
    assert.equal(await p.locator('#kt-encanto .of-encaixe .kt-art').count(),1,'a peça arrastada vai para o encaixe')
   }else{await p.locator('#kt-encanto .of-peca').first().click()} // toque: com o encaixe vazio, a peça vai direto
   await p.waitForSelector('#kt-encanto .of-grau')
   if(tela==='pc'){assert.equal(await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').isDisabled(),false,'tudo no lugar acende o FORJAR');assert.equal(await p.locator('#kt-encanto .of-mat.of-tem').count(),2,'Ferro e Aço acesos')}
   await foto('bigorna-pronta')
   // toque na peça da mochila e depois no encaixe
   await p.locator('#kt-encanto .of-peca').nth(1).click();await p.locator('#kt-encanto .of-encaixe').click();await p.waitForTimeout(150)
   assert.ok(await p.locator('#kt-encanto .of-mat:not(.of-tem)').count()>=1,'o Núcleo que falta fica apagado')
   assert.equal(await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').isDisabled(),true);await foto('bigorna-falta')
   if(tela==='pc'){
    // forja de verdade: Energia do Ferreiro cheia garante o +5
    const h=await heroi(),marca=h.starKeys?.equipment?.weapon
    if(marca)await sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters','viking','joias',$2],'{"s":0,"p":[],"e":100}'::jsonb,true),rev=rev+1 where user_id=$1`,[j.contas[0].id,marca])
    await p.locator('#kt-encanto .of-peca').first().click();await p.locator('#kt-encanto .of-encaixe').click().catch(()=>{})
    await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').click();await p.waitForSelector('.of-brilho');await p.waitForTimeout(500);await foto('bigorna-sucesso')
    await ate(()=>String(rupteryaRPG.equipment().weapon).startsWith('machado-de-freixo~5'))
    assert.equal((await heroi()).equipment.weapon,'machado-de-freixo~5','o servidor forjou a peça vestida')
    await p.mouse.click(10,10);await p.waitForTimeout(700)
   }
   await p.evaluate(()=>RPOficios.efeito('falha',{titulo:'Botas do Andarilho das Rupturas continua +7',linha:'Energia do Ferreiro 40/100'}));await p.waitForTimeout(500);await foto('bigorna-falha')
   await p.mouse.click(10,10);await p.waitForTimeout(700)

   // ── Encantadora: o altar grande e o inventário ao lado; arrasta-se (ou toca-se) a peça; dois sorteios; a segunda vez pergunta novo ou antigo
   await abre('encanto');await foto('encanto-vazia');assert.equal(await p.locator('#kt-encanto .al-runa').count(),4,'quatro pedras de runa')
   assert.equal(await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').isDisabled(),true)
   if(tela==='pc'){await arrasta(p.locator('#kt-encanto .al-lado .of-peca').first(),'#kt-encanto .of-palco');assert.equal(await p.locator('#kt-encanto .al-peca .kt-art').count(),1,'a peça arrastada fica no altar')}
   else await p.locator('#kt-encanto .al-lado .of-peca').first().click()
   await p.waitForSelector('#kt-encanto .of-pool,#kt-encanto .of-duelo')
   if(tela==='pc')assert.deepEqual(await p.locator('#kt-encanto .of-rar b').allTextContents(),['55%','28%','12%','4%','1%'],'sem selo, as chances da tabela')
   if(tela==='pc'){await arrasta(p.locator('#kt-encanto .of-peca-selo[title="Selo Raro"]'),'#kt-encanto .of-palco')
    assert.deepEqual(await p.locator('#kt-encanto .of-rar b').allTextContents(),['43%','31%','15%','7%','4%'],'Selo Raro: +3% em cada raridade acima de Comum')}
   else{await p.locator('#kt-encanto .of-peca-selo[title="Selo Lendário"]').click();await p.waitForTimeout(150)}
   await foto('encanto-selo')
   if(tela==='pc'){
    await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').click();await p.waitForSelector('.of-brilho',{timeout:30000});await foto('encanto-primeiro');await p.mouse.click(10,10);await p.waitForTimeout(700)
    let h=await heroi(),jo=h.joias[h.starKeys.equipment.weapon];const quantos=[1,1,2,3,4];assert.equal(jo.en.l.length,quantos[jo.en.q],'o primeiro encantamento entra direto')
    assert.equal(await p.locator('#kt-encanto .al-acesa').count(),jo.en.l.length,'uma pedra acesa por bônus');assert.equal(await p.locator('#kt-encanto .al-carta .of-en').count(),jo.en.l.length)
    await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').click();await p.waitForSelector('#kt-encanto .of-duelo',{timeout:30000});await foto('encanto-escolha')
    h=await heroi();jo=h.joias[h.starKeys.equipment.weapon];assert.ok(jo.pe,'o segundo fica esperando a escolha');const novo=jo.pe
    await p.locator('#kt-encanto button.of-duas').nth(1).click();await p.waitForTimeout(900);await p.mouse.click(10,10);await p.waitForTimeout(500)
    h=await heroi();jo=h.joias[h.starKeys.equipment.weapon];assert.deepEqual(jo.en,novo,'ficar com o novo troca');assert.equal(jo.pe,undefined)
    assert.equal(h.bag.filter(x=>x==='selo-raro').length,0,'cada encantamento gasta um selo')
   }
   await p.evaluate(()=>document.getElementById('kt-encanto').close())

   // ── mesa da Alquimista
   const antesOuro=(await heroi()).gold
   await abre('poeira');await foto('mesa-vazia')
   await p.locator('#kt-encanto .of-peca').first().click();await p.waitForSelector('#kt-encanto .of-imb');await foto('mesa-peca')
   assert.match(await p.locator('#kt-encanto .of-custo').innerText(),/100\s*5\.000/)
   if(tela==='pc'){
    await p.locator('#kt-encanto .of-imb').nth(1).click();await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').click()
    await p.waitForSelector('.of-brilho');await p.waitForTimeout(400);await foto('mesa-imbuiu')
    const w=await carteira(),m=Object.values(w.marks).find(v=>v.choice);assert.equal(Number(w.dust),120,'gasta 100 de Poeira');assert.equal((await heroi()).gold,antesOuro-5000);assert.equal(m.choice,'critical');assert.equal(m.resta,43200,'12 h de caça')
    await p.mouse.click(10,10);await p.waitForTimeout(700)
    // renovar cobra de novo e volta para 12 h; nos últimos 30 minutos o relógio fica rubro
    await sql(`update rp_pixel_private.star_wallets set marks=(select jsonb_object_agg(key,value||'{"resta":1500}') from jsonb_each(marks)) where owner_id=$1 and hero='viking'`,[j.contas[0].id])
    await p.evaluate(()=>RPWorld.doing('estrelas'));await abre('poeira');await p.locator('#kt-encanto .of-peca').first().click();await p.waitForSelector('#kt-encanto .of-relogio.of-fim')
    await foto('mesa-acabando')
    assert.equal(await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').textContent(),'Renovar')
    await p.locator('#kt-encanto .of-acao:not(.of-guarda .of-acao)').click();await p.waitForSelector('.of-brilho');await p.mouse.click(10,10)
    const w2=await carteira();assert.equal(Number(w2.dust),20);assert.equal((await heroi()).gold,antesOuro-10000);assert.equal(Object.values(w2.marks).find(v=>v.choice).resta,43200,'renovar volta para 12 h')
   }else{
    await p.evaluate(()=>RPWorld.doing('estrelas'));await abre('poeira');await p.locator('#kt-encanto .of-peca').first().click();await p.waitForTimeout(200);await foto('mesa-acabando')
   }
   await p.evaluate(()=>document.getElementById('kt-encanto').close())
  }
  assert.deepEqual(j.erros,[]);console.log('OK bigorna: arrasta e toca a peça, materiais acesos e apagados, forja do corpo, imbuimento de 100 Poeiras e 5.000 de ouro por 12 h, renovação e aviso do fim')
 }catch(e){await foto('erro');throw e}finally{await j.fechar()}
})().catch(e=>{console.error(e);process.exit(1)})
