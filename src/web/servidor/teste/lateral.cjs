// Visão lateral, pacote 1, contra o servidor local: da casa a Vorgath e de volta, como o jogador faz.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
;(async()=>{
 const j=await iniciar({trancar:true}),p=j.pagina;p.setDefaultTimeout(15000)
 const onde=()=>p.evaluate(()=>[Frontier.huntAt(p).key,p.gx,p.gy]),ate=(f,a,ms=30000)=>p.waitForFunction(f,a,{timeout:ms})
 // posição guardada no servidor: a viagem só vale se ele aceitar
 const servidor=async()=>(await j.banco.sql('select x,y from rp_pixel_private.players where user_id=$1',[j.contas[0].id]))[0]
 try{
  await j.entrar(p,'mage','Lateral')
  await j.banco.sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,mage}',(data->'characters'->'mage')||'{"level":180}'::jsonb),rev=rev+1 where user_id=$1`,[j.contas[0].id])
  await ate(()=>p.level===180)
  // sai e volta: o servidor refaz a ficha de combate, que ainda era a do nível 1
  await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'mage');await ate(()=>p.level===180)
  // o herói do teste está sem equipamento: monstros com pouca vida, só neste banco local
  await j.banco.sql(`update rp_pixel_private.olimpo_spawns set maxhp=maxhp/50,hp=null where kind like 'inf%'`)
  assert.equal((await onde())[0],'inicial')
  // mapas antigos fechados: nem pelo guia nem por viagem direta
  await p.evaluate(()=>Frontier.go(14));assert.equal((await onde())[0],'inicial')
  // cada hunt nova: o servidor aceita a chegada, os monstros nascem e o servidor conhece todos
  for(const [id,chave,base] of [[11,'legacy',704],[12,'bosque',768],[2,'olimpo',128],[4,'estige',256]]){
   await p.evaluate(i=>Frontier.go(i),id);await p.waitForTimeout(1800);assert.deepEqual(await onde(),[chave,3,base+10])
   const s=await servidor();assert(Math.abs(s.x-112)<48&&Math.abs(s.y-((base+10)*32+16))<48,chave+' recusado '+JSON.stringify(s))
   const ids=await p.evaluate(()=>monsters.map(m=>[m.index,m.id])),b=new Map((await j.banco.sql('select i,kind from rp_pixel_private.olimpo_spawns')).map(v=>[v.i,v.kind]))
   assert(ids.length>=35&&ids.every(([i,k])=>b.get(i)===k),'vagas de '+chave)
   // perto do fim (posto lá nos dois lados), anda até a ponta e o servidor aceita o trecho 2; volta pela outra ponta
   await j.banco.sql(`update rp_pixel_private.players set x=1936,y=$2,updated_at=now()-interval '1 minute' where user_id=$1`,[j.contas[0].id,(base+10)*32+16]);await p.evaluate(y=>place(p,60,y),base+10);await p.waitForTimeout(600)
   for(const [x,y,ex,ey] of [[63,base+10,2,base+34],[0,base+34,61,base+10]]){
    for(let k=0;k<40&&Math.abs((await onde())[2]-ey)>3;k++){await p.evaluate(([x,y])=>{if(Math.abs(p.gy-y)>5||p.step)return;p.hp=p.maxhp;target=null;auto=false;walkGoal=center(x,y);path=pathfind(p,walkGoal,0,true)},[x,y]);await p.waitForTimeout(300)}
    await p.waitForTimeout(1500);const o=await onde(),v=await servidor();assert(Math.abs(o[2]-ey)<4&&Math.abs(o[1]-ex)<5&&Math.abs(v.x/32-o[1])<3&&Math.abs(v.y/32-o[2])<3,'passagem de '+chave+' '+o+' servidor '+JSON.stringify(v))
   }
   await p.evaluate(()=>{p.immune=worldTime+9;p.atacadoEm=null;document.querySelector('#rp-casa').click()});await p.waitForTimeout(1200);assert.equal((await onde())[0],'inicial')
  }
  await p.evaluate(()=>Frontier.go(6));await p.waitForTimeout(2500)
  assert.deepEqual(await onde(),['hades',3,394]);let s=await servidor();assert(Math.abs(s.x-112)<48&&Math.abs(s.y-12624)<48,'servidor '+JSON.stringify(s))
  // caça automática anda, mata e o servidor paga
  await p.evaluate(()=>{setInterval(()=>{p.hp=p.maxhp},50);RHUNT.ligar()});const xp=await p.evaluate(()=>p.gold)
  // caminhada: quem anda para a esquerda vira para a esquerda; nenhum monstro com pernas anda usando a arte de parado
  const passo=await p.evaluate(async()=>{const r={certo:0,errado:0},ant=new Map();for(let i=0;i<120;i++){await new Promise(o=>setTimeout(o,100))
    for(const m of monsters){const x=ant.get(m);if(x!=null&&!m.dead&&(!m.action||worldTime>=m.actionEnd)&&Math.abs(m.x-x)>3)(m.x<x)===!!m.flip?r.certo++:r.errado++;ant.set(m,m.x)}}
   return {...r,semPasso:['inf_condenado','inf_ardente','inf_diabrete','inf_anciao'].filter(k=>RAW[k].anims.walk.src===RAW[k].anims.idle.src)}})
  assert(passo.certo>5&&passo.errado<=passo.certo*.1,'caminhada '+JSON.stringify(passo));assert.deepEqual(passo.semPasso,[])
  await ate(()=>p.kills>=2,null,120000);await p.evaluate(()=>RHUNT.desligar());await p.waitForTimeout(1500)
  assert(await p.evaluate(g=>p.gold>g,xp),'ouro do servidor')
  const heroi=await j.personagem(0,'mage');assert(heroi.kills>=2,'abates no servidor '+heroi.kills)
  // todas as casas livres alcançam o portal (nada de herói ou monstro preso)
  assert.equal(await p.evaluate(()=>{let n=0;for(let y=392;y<397;y++)for(let x=0;x<64;x++)if(!walkable(x,y))n++;for(let y=416;y<421;y++)for(let x=0;x<64;x++)if(!walkable(x,y))n++;return n}),0)
  // sem portal nem placa: andar até o fim da faixa (qualquer linha) passa para os Campos de Lava, e o mesmo na volta
  assert.equal(await p.evaluate(()=>WORLD.portals.length),0)
  const atravessa=async(x,y,destino)=>{for(let k=0;k<120;k++){const [z,gx,gy]=await onde();if(Math.abs(gy-destino[2])<3&&Math.abs(gx-destino[1])<3)break
    await p.evaluate(([x,y])=>{if(Math.abs(p.gy-y)>5)return;target=null;auto=false;if(!path.length&&!p.step){walkGoal=center(x,y);path=pathfind(p,walkGoal,0,true)}},[x,y]);await p.waitForTimeout(500)}
   await p.waitForTimeout(1500);const o=await onde(),s=await servidor();assert(Math.abs(o[1]-destino[1])<3&&Math.abs(o[2]-destino[2])<3,'passagem '+o);assert(Math.abs(s.x/32-o[1])<2.5&&Math.abs(s.y/32-o[2])<2.5,'servidor recusou a passagem '+JSON.stringify(s))}
  await atravessa(63,396,['hades',2,418]);await atravessa(0,416,['hades',61,394])
  // IR PARA CASA: preso por 20 s depois de um ataque (o botão Hunt também), liberado depois
  await p.evaluate(()=>{p.immune=0;const m=monsters.find(m=>!m.dead);damagePlayer(5,m)})
  await p.waitForFunction(()=>/IR PARA CASA · (20|19) s/.test(document.querySelector('#rp-casa').textContent))
  await p.evaluate(()=>document.querySelector('#rp-casa').click());await p.evaluate(()=>Frontier.showGuide());assert.equal((await onde())[0],'hades')
  await p.evaluate(()=>{p.atacadoEm=worldTime-18.5});await p.evaluate(()=>document.querySelector('#rp-casa').click());assert.equal((await onde())[0],'hades')
  await p.evaluate(()=>{window.damagePlayer=damagePlayer=()=>{}}) // nenhum monstro acerta enquanto o tempo acaba
  await p.waitForFunction(()=>document.querySelector('#rp-casa').textContent==='IR PARA CASA')
  await p.evaluate(()=>document.querySelector('#rp-casa').click());await p.waitForTimeout(2000);assert.equal((await onde())[0],'inicial');assert.equal(await p.isVisible('#rp-casa'),false)
  s=await servidor();assert(s.y<1536,'servidor em casa')
  assert.deepEqual(j.erros,[]);console.log('OK visão lateral: casa, Vorgath, caça automática, passagem entre os trechos e IR PARA CASA com 20 s')
 }finally{await j.fechar()}
})().catch(e=>{console.error('FALHOU lateral:',String(e.message).slice(0,600));process.exitCode=1})
