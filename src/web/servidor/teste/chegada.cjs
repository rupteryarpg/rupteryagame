// Chegada e batalha no jogo de verdade: no mapa normal ninguém fica imune ao chegar; no mapa PvP, 5 s; bater acaba com ela; quem luta espera
// 20 s para ir para casa; voltar antes de 1 min 30 s chega sem imunidade.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
;(async()=>{
 const j=await iniciar({trancar:true}),p=j.pagina;p.setDefaultTimeout(15000);const sql=j.banco.sql,ate=(f,a,ms=15000)=>p.waitForFunction(f,a,{timeout:ms,polling:60}),eu=()=>j.contas[0].id
 const imune=()=>p.evaluate(()=>Math.max(0,(p.immune||0)-worldTime)),vai=async(i,modo='pve')=>{await p.evaluate(([i,modo])=>RPWorld.viajaCom(modo,()=>Frontier.go(i)),[i,modo]);await ate(()=>!!Frontier.huntAt(p)?.id);await p.waitForTimeout(1200)}
 const casa=async()=>{await p.evaluate(()=>document.querySelector('#rp-casa').click());await ate(()=>!Frontier.huntAt(p)?.id,null,4000);await p.waitForTimeout(900)}
 try{
  await j.entrar(p,'glad','Chega');await sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||'{"level":60}'),rev=rev+1 where user_id=$1`,[eu()])
  await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'glad');await ate(()=>p.level===60)
  await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},40)})
  await vai(11);assert.equal(await imune(),0,'o mapa normal chega sem imunidade');await p.evaluate(()=>{p.batalhaEm=null});await casa()
  await vai(11,'pvp');assert.equal(await p.evaluate(()=>RPWorld.pvp()),true,'no mapa PvP o PvP já está ligado')
  await ate(()=>p.immune>worldTime,null,4000);const t=await imune();assert(t>2&&t<=5,'5 s ao chegar no mapa PvP: '+t)
  // imune não perde vida; bater acaba com a imunidade e começa a batalha
  assert.equal(await p.evaluate(()=>{const v=p.hp;damagePlayer(50,monsters[0]);return v-p.hp}),0)
  await p.evaluate(()=>damageMob(monsters.find(m=>!m.dead),1));assert.equal(await imune(),0,'bateu, perdeu')
  await ate(()=>/IR PARA A CIDADE · \d+ s/.test(document.querySelector('#rp-casa').textContent));await p.evaluate(()=>document.querySelector('#rp-casa').click());assert.equal(await p.evaluate(()=>Frontier.huntAt(p).key),'legacy','em batalha não sai')
  await p.evaluate(()=>{p.batalhaEm=null});await casa();await vai(11,'pvp');await p.waitForTimeout(1500);assert.equal(await imune(),0,'de volta antes de 1 min 30 s, sem imunidade')
  await p.evaluate(()=>{p.batalhaEm=null});await casa();await sql(`update rp_pixel_private.players set imune_ganho=imune_ganho-interval '95 seconds' where user_id=$1`,[eu()]);await vai(11,'pvp');await ate(()=>p.immune>worldTime,null,4000)
  assert.deepEqual(j.erros,[]);console.log('OK chegada: mapa normal sem imunidade, mapa PvP com 5 s uma vez a cada 1 min 30 s, bater acaba com ela e a batalha segura a volta')
 }finally{await j.fechar()}
})().catch(e=>{console.error(e);process.exit(1)})
