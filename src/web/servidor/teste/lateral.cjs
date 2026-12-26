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
  // andar vago (mapa que saiu do jogo): a viagem não acontece
  for(const i of [1,18,20])await p.evaluate(i=>Frontier.go(i),i);assert.equal((await onde())[0],'inicial')
  // cada hunt nova: o servidor aceita a chegada, os monstros nascem e o servidor conhece todos
  const mapas=await p.evaluate(()=>Frontier.special.filter(z=>z.id&&z.id<21&&Lateral.de(z)).map(z=>{const Z=Lateral.zonas[z.key];return [z.id,z.key,z.base,Z.chegada[1],Z.passagens.map(q=>[q.x,q.y0,...q.para,q.zona?Frontier.special.find(z=>z.key===q.zona).base:z.base]),Z.vagas.length,Z.faixas.map(f=>f.y0)]}))
  assert.equal(mapas.length,17,'mapas de lado '+mapas.map(m=>m[1]));assert.deepEqual(await p.evaluate(()=>Frontier.guides?.[0]?.floors.slice().sort((a,b)=>a-b)??null)??mapas.map(m=>m[0]),mapas.map(m=>m[0]))
  // trechos a 12 linhas ou mais um do outro: a tela em pé não alcança o vizinho
  for(const [,chave,,,,,l] of mapas){const o=l.slice().sort((a,b)=>a-b);assert(o.every((y,i)=>y+5<=48&&(!i||y-o[i-1]>=12)),'linhas de '+chave)}
  const so=process.env.MAPAS?.split(',')
  for(const [id,chave,base,cy,passagens,vagas] of mapas){
   if(so&&!so.includes(chave))continue
   await p.evaluate(i=>Frontier.go(i),id);await p.waitForTimeout(1500);assert.deepEqual(await onde(),[chave,3,base+cy])
   let s=await servidor();for(let k=0;k<12&&Math.abs(s.y-((base+cy)*32+16))>=48;k++){await p.waitForTimeout(500);s=await servidor()} // com a máquina ocupada o pedido demora
   assert.deepEqual(await onde(),[chave,3,base+cy]);assert(Math.abs(s.x-112)<48&&Math.abs(s.y-((base+cy)*32+16))<48,chave+' recusado '+JSON.stringify(s))
   const ids=await p.evaluate(()=>monsters.map(m=>[m.index,m.id])),b=new Map((await j.banco.sql('select i,kind from rp_pixel_private.olimpo_spawns')).map(v=>[v.i,v.kind]))
   assert(ids.length===vagas&&vagas>=35&&ids.every(([i,k])=>b.get(i)===k),'vagas de '+chave+' '+ids.length+' '+JSON.stringify(ids.filter(([i,k])=>b.get(i)!==k).slice(0,4)))
   // perto do fim (posto lá nos dois lados), anda até a ponta e o servidor aceita o trecho 2; volta pela outra ponta
   for(const [x,y0,dx,dy,la] of passagens){const y=base+y0+2,ex=dx,ey=la+dy // la: a passagem pode levar a outro mapa
    if(Math.abs((await onde())[2]-y)>2||Math.abs((await onde())[1]-x)>6)await j.por(p,x?60:3,y)
    for(let k=0;k<40&&Math.abs((await onde())[2]-ey)>3;k++){await p.evaluate(([x,y])=>{if(Math.abs(p.gy-y)>5||p.step)return;p.hp=p.maxhp;target=null;auto=false;walkGoal=center(x,y);path=pathfind(p,walkGoal,0,true)},[x,y]);await p.waitForTimeout(300)}
    await p.waitForTimeout(1300);const o=await onde(),v=await servidor();assert(Math.abs(o[2]-ey)<4&&Math.abs(o[1]-ex)<5&&Math.abs(v.x/32-o[1])<3&&Math.abs(v.y/32-o[2])<3,'passagem de '+chave+' '+[x,y0]+' '+o+' servidor '+JSON.stringify(v))
   }
   await p.evaluate(()=>{p.immune=worldTime+9;p.batalhaEm=null;document.querySelector('#rp-casa').click()});await p.waitForTimeout(1200);assert.equal((await onde())[0],'inicial')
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
  // andar até o fim da faixa (qualquer linha) passa para os Campos de Lava, e o mesmo na volta
  const atravessa=async(x,y,destino)=>{for(let k=0;k<120;k++){const [z,gx,gy]=await onde();if(Math.abs(gy-destino[2])<3&&Math.abs(gx-destino[1])<3)break
    await p.evaluate(([x,y])=>{if(Math.abs(p.gy-y)>5)return;target=null;auto=false;if(!path.length&&!p.step){walkGoal=center(x,y);path=pathfind(p,walkGoal,0,true)}},[x,y]);await p.waitForTimeout(500)}
   await p.waitForTimeout(1500);const o=await onde(),s=await servidor();assert(Math.abs(o[1]-destino[1])<3&&Math.abs(o[2]-destino[2])<3,'passagem '+o);assert(Math.abs(s.x/32-o[1])<2.5&&Math.abs(s.y/32-o[2])<2.5,'servidor recusou a passagem '+JSON.stringify(s))}
  await atravessa(63,396,['hades',2,418]);await atravessa(0,416,['hades',61,394])
  // chegar, passar de trecho e lutar em PvE nunca dão imunidade
  assert.equal(await p.evaluate(()=>worldTime<(p.immune||0)),false)
  // IR PARA A CIDADE: 3 s depois do último golpe levado (o botão Hunt também); bater não prende; luta com jogador prende 20 s
  await p.evaluate(()=>{const m=monsters.find(m=>!m.dead);p.batalhaEm=null;damageMob(m,3);if(rpEmBatalha())throw Error('bater em monstro prendeu');p.batalhaPvp=worldTime;if(rpEmBatalha()!==20)throw Error('PvP não prendeu 20 s');p.batalhaPvp=null;damagePlayer(5,m);if(rpEmBatalha()!==3)throw Error('golpe levado: '+rpEmBatalha())})
  await p.waitForFunction(()=>/IR PARA A CIDADE · [1-3] s/.test(document.querySelector('#rp-casa').textContent))
  await p.evaluate(()=>document.querySelector('#rp-casa').click());await p.evaluate(()=>Frontier.showGuide());assert.equal((await onde())[0],'hades')
  // nenhum monstro acerta enquanto o tempo acaba: um golpe agora recomeçaria os 3 s
  await p.evaluate(()=>{window.damagePlayer=damagePlayer=()=>{};window.damageMob=damageMob=()=>{};p.batalhaEm=worldTime-1.5;document.querySelector('#rp-casa').click()});assert.equal((await onde())[0],'hades')
  await p.waitForFunction(()=>document.querySelector('#rp-casa').textContent==='IR PARA A CIDADE')
  await p.evaluate(()=>document.querySelector('#rp-casa').click());await p.waitForTimeout(2000);assert.equal((await onde())[0],'inicial');assert.equal(await p.textContent('#rp-casa'),'MINHA CASA')
  // na cidade o segundo botão leva de volta à caçada
  await p.waitForFunction(()=>/^VOLTAR · /.test(document.querySelector('#rp-voltar:not([hidden])')?.textContent||''))
  // da praça para a casa e de volta, sem espera, e a pé até a rua do mercado: o servidor aceita cada chegada
  const la=async(x,y,oque)=>{await p.waitForTimeout(1800);const o=await onde(),s=await servidor();assert(Math.abs(o[1]-x)<4&&Math.abs(o[2]-y)<4&&Math.abs(s.x/32-o[1])<3&&Math.abs(s.y/32-o[2])<3,oque+' '+o+' servidor '+JSON.stringify(s))}
  await p.evaluate(()=>document.querySelector('#rp-casa').click());await la(32,11,'minha casa');await p.waitForFunction(()=>document.querySelector('#rp-casa').textContent==='IR PARA A CIDADE')
  await p.evaluate(()=>document.querySelector('#rp-casa').click());await la(32,24,'volta para a praça')
  await j.por(p,60,23);await atravessa(63,23,['inicial',9,35]);await atravessa(0,35,['inicial',56,22])
  s=await servidor();assert(s.y<1536,'servidor em casa')
  assert.deepEqual(j.erros,[]);console.log('OK visão lateral: casa, dezessete caçadas com todas as passagens, Vorgath, caça automática, passagem entre os trechos e IR PARA A CIDADE com 3 s')
 }finally{await j.fechar()}
})().catch(e=>{console.error('FALHOU lateral:',String(e.message).slice(0,600));process.exitCode=1})
