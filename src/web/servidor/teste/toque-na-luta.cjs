// O jogo inteiro numa tela de toque: com um dedo no analógico, o outro usa habilidade, ataque, alvo e poção (toque.js). E a janela do Sacerdote e a das
// jóias não herdam a da venda (o mesmo diálogo, #kt-encanto). Os dedos são eventos de toque criados na página: prova o caminho do jogo, não o navegador.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const j=await iniciar({trancar:true,tela:{width:384,height:637,celular:true}}),p=j.pagina,erros=[];p.setDefaultTimeout(15000)
 p.on('console',m=>{if(m.type()==='error'&&/Quadro ignorado|Cannot read/.test(m.text()))erros.push(m.text().split('\n').slice(0,3).join(' | '))});p.on('pageerror',e=>erros.push(String(e.stack||e).split('\n').slice(0,3).join(' | ')))
 const ficha=(c,o)=>j.banco.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2::text)||$3::jsonb),rev=rev+1 where user_id=$1`,[j.contas[0].id,c,JSON.stringify(o)]),ok=t=>console.log('ok · '+t)
 // Um dedo: começa e termina no meio do botão. O polegar do analógico é outro dedo, que fica.
 const dedo=(tipo,id,sel)=>p.evaluate(([tipo,id,sel])=>{const e=document.querySelector(sel),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,ev=new Event(tipo,{bubbles:true,cancelable:true}),q=new MouseEvent({touchstart:'pointerdown',touchend:'pointerup'}[tipo],{bubbles:true,cancelable:true,clientX:x,clientY:y})
   Object.defineProperties(q,{pointerId:{value:id},pointerType:{value:'touch'}});e.setPointerCapture=()=>{};e.dispatchEvent(q);Object.defineProperty(ev,'changedTouches',{value:[{identifier:id,target:e,clientX:x,clientY:y}]});e.dispatchEvent(ev);return ev.defaultPrevented},[tipo,id,sel])
 const toca=async(id,sel,ms=40)=>{await dedo('touchstart',id,sel);await espera(ms);return dedo('touchend',id,sel)}
 try{
  await j.entrar(p,'pyro','Dedos');await ficha('pyro',{level:60,pots:9});await p.waitForFunction(()=>p.level===60&&p.pots===9)
  await p.evaluate(()=>Frontier.go(12));await p.waitForFunction(()=>Frontier.huntAt(p).id===12);await espera(900);await j.por(p,30,await p.evaluate(()=>p.gy))
  await p.evaluate(()=>{for(const m of monsters)m.cfg={...m.cfg,dmg:0};window.__pol=setInterval(()=>{if(p&&!p.dead)p.mp=p.maxmp},30)})
  assert(await p.evaluate(()=>document.body.classList.contains('rp-touch')),'tela de toque')
  // O polegar desce no analógico e fica.
  await dedo('touchstart',1,'.rp-stick-zona')
  for(const k of ['q','e','r','f']){
   await p.evaluate(k=>{p.cd[k]=0;p.actionEnd=0;golpePedido=null;const m=monsters.filter(m=>!m.dead&&!m.passive&&m.cfg.front).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p))[0];place(m,p.gx+2,p.gy);target=m},k)
   const barrou=await toca(2,'#sk-'+k);assert.equal(barrou,true,k+': o clique do navegador não vem depois')
   await p.waitForFunction(k=>p.cd[k]>worldTime,k,{timeout:2500}).catch(()=>{throw Error('a habilidade '+k+' não saiu com o polegar no analógico')})
  }
  ok('Q, E, R e F saem com o polegar no analógico')
  // Segurar só explica; o golpe não sai.
  await p.evaluate(()=>{p.cd.q=0});await toca(2,'#sk-q',620);await espera(700);assert.equal(await p.evaluate(()=>p.cd.q>worldTime),false,'segurar não solta o golpe');assert.equal(await p.evaluate(()=>document.querySelector('#rp-art-info').hidden),false,'segurar explica');ok('segurar o botão só mostra a explicação')
  await p.evaluate(()=>{target=null;auto=false});await toca(2,'#mobileTarget');assert.equal(await p.evaluate(()=>!!target),true,'alvo');await p.evaluate(()=>{auto=false;p.nextAtk=0});await toca(2,'#sk-space');assert.equal(await p.evaluate(()=>auto),true,'ataque');ok('alvo e ataque')
  await p.evaluate(()=>{p.hp=Math.round(p.maxhp/2);updateUI()});const antes=await p.evaluate(()=>p.pots),sel='#rp-consumiveis .rp-cons[data-slot="0"]';await toca(2,sel);await p.waitForFunction(n=>p.pots<n,antes,{timeout:4000}).catch(()=>{throw Error('a poção não foi bebida')});ok('poção de vida')
  await dedo('touchend',1,'.rp-stick-zona');await p.evaluate(()=>{clearInterval(window.__pol);auto=false;target=null;p.batalhaEm=null;Frontier.go(0)});await p.waitForFunction(()=>Frontier.town(p));await espera(800)
  // ── Vender, fechar, e abrir o Sacerdote ou as jóias com a mochila já diferente
  const peca=(await j.banco.sql(`select id from ${P}cat_itens where base=id and kit and slot='boots' and raridade=2 and nivel<=40 order by nivel,id limit 1`))[0].id,marca='a'.repeat(24)
  for(const [nome,abre] of [['Sacerdote',()=>{place(p,sacerdote.gx??Math.floor(sacerdote.x/32),Math.floor(sacerdote.y/32));abrirBencao()}],['jóias',()=>{RPJoias.abrir({...Armory.book.get(__peca),starTag:'a'.repeat(24)},{},{book:Armory.book,icon:i=>Armory.icon(i),inTown:()=>true,problem:String,say(){},refresh(){}})}]]){
   await ficha('pyro',{bag:[peca,'ferro-ritual'],starKeys:{equipment:{},bag:{0:marca}},joias:{[marca]:{s:1,p:[]}}});await espera(900)
   await p.evaluate(id=>{window.__peca=id;const b=Frontier.hosts.find(h=>h.id==='w_blacksmith').building;place(p,b.x,b.y+2);RPVender.abrir()},peca);assert.equal(await p.evaluate(()=>RPVender.aberto()),true,'venda');await p.evaluate(()=>document.querySelector('#kt-encanto .of-x').click())
   await p.evaluate(abre);const c=await p.evaluate(()=>({aberto:document.querySelector('#kt-encanto').open||document.querySelector('#kt-encanto').hasAttribute('open'),venda:RPVender.aberto(),classe:document.querySelector('#kt-encanto').className,titulo:document.querySelector('#kt-encanto h2')?.textContent}));
   await ficha('pyro',{bag:['ferro-ritual'],starKeys:{equipment:{},bag:{}}});await espera(1300)
   assert.deepEqual([c.aberto,c.venda,c.classe],[true,false,''],nome+': a janela não pode herdar a da venda '+JSON.stringify(c));await p.evaluate(()=>document.querySelector('#kt-encanto').close())
  }
  ok('Sacerdote e jóias abrem limpos depois da venda');assert.deepEqual(erros,[],'erro na página')
 }finally{await j.fechar()}
 process.exit(0)
})().catch(e=>{console.error(e.message);process.exit(1)})
