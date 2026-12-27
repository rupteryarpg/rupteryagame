// Poção de vida que cura aos poucos (pocao-vida.js, números em cat_config 'calibragem' → pocao): o total e o tempo certos, uma cura por vez sem gastar dose
// à toa, veneno, queda, bônus de cura, o ícone, os textos, o auto farm bebendo antes do limite, o servidor tirando a poção sem pedido a mais, e desligada
// volta a curar na hora. node servidor/teste/pocao-vida.cjs
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),C=require('../../calibragem.json').pocao,P='rp_pixel_private.'
;(async()=>{const j=await iniciar({}),sql=j.banco.sql,q=j.pagina,ate=(f,a,ms=20000)=>q.waitForFunction(f,a,{timeout:ms,polling:100}),h='glad',uid=()=>j.contas[0].id
 const poe=d=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[uid(),h,JSON.stringify(d)])
 const volta=async()=>{await q.evaluate(()=>document.querySelector('#rp-logout').click());await q.waitForSelector('body[data-cover]');await j.entrar(q,h)}
 const heroi=async()=>(await sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[uid(),h]))[0].c,total=(b,k)=>Math.round(b*C.ganho[k]/100)
 try{
  await j.entrar(q,h,'Pocao');await poe({level:45,pots:20,bag:[...Array(6).fill('pocao-de-vida-media'),...Array(6).fill('pocao-de-vida-grande')]});await volta();await ate(()=>p.level===45&&p.pots===20)
  assert.deepEqual(await q.evaluate(()=>RPPocao.config()),C,'os números do servidor chegam ao entrar')
  // A regra, sem esperar o relógio: `passa` adianta a cura k segundos.
  const R=await q.evaluate(()=>{const o={},n0=p.pots;p.maxhp=1e5;window.passa=(k=1)=>{for(;k--&&p.curaAos;){p.curaAos.prox=worldTime;p.curaAos.ate-=1;RPPocao.tick()}};window.zera=()=>{p.curaAos=null;p.hp=1000;p.sobra={};p.pocaoAte={};p.venenoAte=0}
   zera();potion('pocoes');o.naHora=p.hp-1000;passa();o.um=p.hp-1000;passa(99);o.total=p.hp-1000;o.acabou=!p.curaAos;o.gastou=n0-p.pots
   zera();potion('pocoes');p.pocaoAte={};passa(3);const n1=p.pots;potion('pocoes');o.denovo=n1-p.pots;o.porque=RPPocao.espera('pocoes');passa(10);p.pocaoAte={};potion('pocoes');o.noFim=n1-p.pots;o.restaNoFim=Math.round(RPPocao.resta())
   zera();p.venenoAte=worldTime+99;potion('pocoes');passa(99);o.veneno=p.hp-1000
   zera();const c0=p.rpg.cura;p.rpg.cura=20;potion('pocoes');passa(99);o.bonus=p.hp-1000;p.rpg.cura=c0
   zera();potion('pocoes');passa(4);p.dead=true;RPPocao.tick();o.caiu=p.curaAos;p.dead=false;o.parou=p.hp-1000
   zera();potion('pocoes');passa(2);p.hp=p.maxhp;passa(5);o.cheia=p.hp===p.maxhp;p.hp=1000;passa(1);o.depois=p.hp-1000;zera();return o})
  const T=total(65,0);assert.deepEqual([R.naHora,R.um,R.total,R.acabou,R.gastou],[0,Math.round(T/C.segundos),T,true,1])
  assert.equal(R.denovo,0,'a igual não entra no meio, e não gasta');assert(R.porque);assert.equal(R.noFim,1);assert.equal(R.restaNoFim,C.segundos)
  assert(Math.abs(R.veneno-T/2)<=1,'veneno corta: '+R.veneno);assert.equal(R.bonus,total(85,0));assert.equal(R.caiu,null);assert.equal(R.parou,Math.round(T*4/C.segundos));assert(R.cheia);assert(R.depois>0&&R.depois<=T/C.segundos+1,'cura guardada não sai de uma vez')
  // As da mochila: o servidor tira a poção; a maior entra no lugar da menor na hora, a menor espera a maior acabar.
  const usa=id=>q.evaluate(async id=>{p.pocaoAte={};p.hp=10;bolsaPocao(id);await new Promise(r=>setTimeout(r,900));return {seg:p.curaAos&&Math.round(p.curaAos.total),n:rupteryaRPG.bag().filter(i=>i===id).length}},id),nivel=await q.evaluate(()=>['pocao-de-vida-media','pocao-de-vida-grande'].map(id=>[Armory.book.get(id).level,Armory.book.get(id).values.heal]));assert(nivel.every(([n])=>n<=45),JSON.stringify(nivel))
  let u=await usa('pocao-de-vida-media');assert.deepEqual(u,{seg:total(nivel[0][1],1),n:5});u=await usa('pocao-de-vida-media');assert.equal(u.n,5,'média com média curando não gasta');u=await usa('pocao-de-vida-grande');assert.deepEqual(u,{seg:total(nivel[1][1],2),n:5});u=await usa('pocao-de-vida-media');assert.deepEqual(u,{seg:total(nivel[1][1],2),n:5})
  assert.deepEqual(await q.evaluate(()=>{const n=p.pots;p.hp=10;p.pocaoAte={};potion('pocoes');return n-p.pots}),0,'a pequena não estica a grande')
  let c=await heroi();assert.deepEqual([c.pots,c.bag.filter(i=>i==='pocao-de-vida-media').length,c.bag.filter(i=>i==='pocao-de-vida-grande').length],[await q.evaluate(()=>p.pots),5,5],'o servidor tirou as mesmas')
  // No relógio de verdade: a cura inteira em C.segundos, com o ícone e a contagem, e um pedido só ao servidor.
  await q.evaluate(()=>{p.maxhp=1e5;zera();window.__t=worldTime;potion('pocoes');window.__c=p.curaAos});const ops=()=>j.trafego.filter(t=>!['sync'].includes(t.op)).length,o0=ops();await q.waitForTimeout(400)
  const ic=()=>q.evaluate(()=>{const e=document.querySelector('#rp-males [data-mal=cura]');return e&&{n:+e.querySelector('b').textContent,bom:e.classList.contains('bom'),fala:e.getAttribute('aria-label'),arte:!!e.querySelector('canvas,img')}})
  const i=await ic();assert(i&&i.bom&&i.arte&&i.n>=C.segundos-2&&/Curando.*por segundo/.test(i.fala),JSON.stringify(i));await ate(()=>!p.curaAos,null,(C.segundos+8)*1000);const f=await q.evaluate(()=>({t:worldTime-__t,g:__c.deu,h:p.hp-1000}));assert(Math.abs(f.t-C.segundos)<.6,'levou '+f.t);assert.equal(f.g,T);assert(f.h>=T,'entrou tudo na vida');{const novos=j.trafego.filter(t=>t.op!=='sync').slice(o0).map(t=>t.op);assert(novos.filter(o=>['pocao','usar'].includes(o)).length<=1&&novos.length<=3,'pedidos a mais: '+novos)}await q.waitForTimeout(300);assert.equal(await ic(),null)
  // Os textos dizem o total e o tempo.
  const t=await q.evaluate(async()=>{RPConsumiveis.por('pocao-de-vida-grande',0);await new Promise(r=>setTimeout(r,300));return [document.querySelector('.rp-cons').title,RPPocao.texto('pocoes')]});assert(t[0].includes('Recupera '+total(nivel[1][1],2)+' de vida em '+C.segundos+' s.'),t[0]);assert.equal(t[1],'Recupera '+T+' de vida em '+C.segundos+' s')
  // Desligada em cat_config: cura na hora, como antes, com os textos de antes.
  await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{pocao,ligado}','false') where chave='calibragem'`);await volta();await ate(()=>p.level===45&&!RPPocao.config());const d=await q.evaluate(()=>{p.maxhp=1e5;p.hp=1000;p.sobra={};p.pocaoAte={};const a=p.rpg?.cura||0;potion('pocoes');return {g:p.hp-1000-a,c:!!p.curaAos,t:RPPocao.texto('pocoes'),u:RPPocao.texto('pocao-de-vida-media')}});assert.deepEqual(d,{g:65,c:false,t:'Recupera até 65 de vida',u:'Recupera '+nivel[0][1]+' de vida'})
  assert.deepEqual(j.erros||[],[]);console.log('Poção de vida: '+C.segundos+' s, '+C.ganho.join('/')+'% do que curava, uma cura por vez, sem dose perdida, veneno, queda, ícone, textos, servidor e volta certos');await j.fechar();process.exit(0)
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,1500),JSON.stringify(j.erros||[]).slice(0,300));await j.fechar().catch(()=>{});process.exit(1)}})()
