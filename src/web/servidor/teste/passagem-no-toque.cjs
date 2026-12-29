// Passar de um trecho para o outro tocando nas setas do chão, como o jogador faz no celular (pedido do dono, 28/12/2026: um jogador limpou o primeiro trecho
// do Mundo de Gosma e não passou). A missão inteira da Cartógrafa (q010), uma caçada, uma dungeon e a Ruptura Ativa.
//   CELULAR=1 (em pé), DEITADO=1 ou TELA=1280x720 (padrão: em pé) · CASOS=missao,caca,dungeon,ruptura · FOTOS=<prefixo> guarda imagens
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),E=process.env,P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const pc=!!E.TELA,tela=pc?{width:+E.TELA.split('x')[0],height:+E.TELA.split('x')[1]}:E.DEITADO?{width:844,height:360,celular:true}:{width:384,height:637,celular:true},casos=(E.CASOS||'missao,caca,dungeon,ruptura').split(',')
 const j=await iniciar({trancar:true,tela,...(E.BANCO?{url:E.BANCO}:{})}),p=j.pagina;p.setDefaultTimeout(15000)
 const sql=(q,v)=>j.banco.sql(q,v),eu=()=>j.contas[0].id,ate=(f,a,ms=20000)=>p.waitForFunction(f,a,{timeout:ms,polling:100}),foto=n=>E.FOTOS?p.screenshot({path:E.FOTOS+'-'+n+'.png',scale:'css'}):null
 const toca=l=>pc?l.click():l.tap(),nivel=n=>sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,pyro}',(data->'characters'->'pyro')||jsonb_build_object('level',$2::int)),rev=rev+1 where user_id=$1`,[eu(),n]).then(()=>ate(n=>p.level===n,n))
 const onde=()=>p.evaluate(()=>{const z=Frontier.huntAt(p),Z=Lateral.zonas[z.key];return {z:z.key,x:p.gx,f:Z.faixas.indexOf(Lateral.faixa(z,p)),base:z.base}}),limpa=(v,n)=>sql(`update ${P}olimpo_spawns set hp=null,wakes=now()+interval '1 day',generation=generation+1 where i between $1::int and $1::int+24 and (wakes is null or wakes<now())`,[20000+v*100+n*25]).then(()=>ate(n=>RPDungeon.vivos(n)===0,n))
 // Toca num ponto do mundo pela tela, como o dedo ou o mouse. O ponto tem de estar no cenário, sem botão por cima.
 const naTela=(x,y)=>p.evaluate(([x,y])=>{const r=cv.getBoundingClientRect(),X=r.left+(x-camera.drawX)/viewport.width*r.width,Y=r.top+(y-camera.drawY)/viewport.height*r.height,e=document.elementFromPoint(X,Y);return [X,Y,e?.id||e?.className]},[x,y])
 const ponto=async(x,y)=>{const [X,Y,e]=await naTela(x,y);assert.equal(e,'game','o ponto '+[x,y]+' cai em '+e);await(pc?p.mouse.click(X,Y):p.touchscreen.tap(X,Y))}
 // Um dedo no joystick, puxado para o lado, até soltar.
 const dedo=async(X,Y,d)=>{const c=await p.context().newCDPSession(p),t=(type,x)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y:Y,id:1}]});await t('touchStart',X);await t('touchMove',X+d*40);return ()=>t('touchEnd')}
 // Onde as setas estão desenhadas: a do meio, e o nome do trecho por cima delas. d=1 avança, d=-1 volta.
 const seta=(d,nome)=>p.evaluate(([d,nome])=>{const z=Frontier.huntAt(p),f=Lateral.faixa(z,p),fora=viewport.width>viewport.height&&document.body.classList.contains('rp-touch')?(d>0?112:78):46;return [(d>0?2048-fora:fora)-(nome?d*18:0),(z.base+f.y0)*32+(nome?63:88)]},[d,nome])
 // Perto da ponta, toca e espera o trecho vizinho; o servidor tem de aceitar.
 async function passa(d,nome){
  const a=await onde();await j.por(p,d>0?59:4,a.base+await p.evaluate(()=>Lateral.faixa(Frontier.huntAt(p),p).y0+2));await espera(400)
  // Toque em cima de um monstro é ataque, não caminho: os que estiverem na ponta vão para o meio.
  await p.evaluate(d=>{for(const m of monsters)if(!m.dead&&(d>0?m.gx>52:m.gx<11))place(m,d>0?46:18,m.gy)},d)
  // No celular deitado as setas da volta ficam na área do joystick: ali quem leva é ele.
  const s0=await seta(d,nome),[X,Y,e]=await naTela(...s0),solta=e==='rp-stick-zona'?await dedo(X,Y,d):null;if(!solta)await ponto(...s0)
  await ate(([z,f])=>{const y=Frontier.huntAt(p);return y.key!==z||Lateral.zonas[y.key].faixas.indexOf(Lateral.faixa(y,p))!==f},[a.z,a.f],6000).catch(()=>{throw Error('o toque '+(nome?'no nome':'na seta')+' não atravessou '+JSON.stringify(a))});await solta?.()
  await espera(1200);const b=await onde(),[s]=await sql(`select x,y from ${P}players where user_id=$1`,[eu()]);assert.equal(b.f,a.f+d,'trecho '+JSON.stringify([a,b]));assert(Math.abs(s.x/32-b.x)<3&&Math.abs(s.y/32-await p.evaluate(()=>p.gy))<3,'o servidor recusou a passagem '+JSON.stringify([b,s]));return b
 }
 const ok=t=>console.log('ok · '+t)
 try{
  await j.entrar(p,'pyro','Passante');await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},40)})
  if(casos.includes('missao')){
   await nivel(12);for(const q of await p.evaluate(()=>RPQuests.G.lista.filter(q=>q.nivel<10).map(q=>q.id)))await sql(`insert into ${P}quests(user_id,heroi,quest,passo,feita,premio) values($1,'pyro',$2,0,now(),'{}')`,[eu(),q])
   const k=await p.evaluate(()=>RPQuests.G.lista.find(q=>q.id==='q010').passos.findIndex(s=>s.t==='ruptura'));await sql(`insert into ${P}quests(user_id,heroi,quest,passo) values($1,'pyro','q010',$2)`,[eu(),k]);await p.evaluate(()=>RPWorld.doing('quest',{acao:'lista'}))
   const fala=async()=>{for(let i=0;i<14&&await p.locator('#rp-fala').count();i++){await toca(p.locator('#rp-fala button'));await espera(120)}}
   await p.evaluate(()=>RPQuests.entrar('q010'));await espera(300);await fala();await ate(()=>RPDungeon.zona(Frontier.huntAt(p)?.id)&&monsters.length>=17)
   const v=await p.evaluate(()=>RPDungeon.estado().corrida.v),base=(21+v)*64,m=await p.evaluate(()=>RPQuests.G.mapas[102]);await espera(900)
   // com inimigo vivo, o toque na seta leva até a ponta e avisa quantos faltam; quando o último cai, quem está ali atravessa sem dar meia-volta
   await sql(`update ${P}olimpo_spawns set x=null,y=null,hx=40 where i between $1::int and $1::int+5`,[20000+v*100]);await p.evaluate(()=>{for(const m of monsters)m.cfg={...m.cfg,range:0,speed:0,dmg:0}})
   await j.por(p,59,base+3);await espera(400);await foto('1-seta');await ponto(...await seta(1));await ate(()=>p.gx===63&&!p.step,null,6000);await ate(()=>/Falta[m]? \d inimigo/.test(document.querySelector('#notice').textContent),null,3000);await espera(900);assert.equal((await onde()).f,0,'fechada não passa');await foto('2-fechada')
   await limpa(v,0);await ate(b=>p.gy-b>=14&&p.gy-b<19,base,4000).catch(()=>{throw Error('a passagem abriu e o herói ficou parado na ponta')});await espera(1200);assert.equal((await onde()).f,1);ok('Mundo de Gosma: espera na ponta e atravessa quando abre')
   await passa(-1);await passa(1,true);await limpa(v,1);await foto('3-jardins');await passa(1);await limpa(v,2);ok('setas e nome do trecho, para a frente e para trás')
   await j.por(p,m.preso.x-1,base+m.preso.y+1);await ate(()=>document.querySelector('#rp-dg').textContent==='LIBERTAR'&&!document.querySelector('#rp-dg').hidden);await toca(p.locator('#rp-dg'));await p.waitForSelector('#rp-fala');await fala();await espera(500)
   await passa(1);await foto('4-chefe');await j.por(p,36,base+42);await sql(`update ${P}olimpo_spawns set hp=1 where i=$1`,[20075+v*100]);await ate(()=>{target=monsters.find(m=>m.id==='q_gosma'&&!m.dead)||null;auto=true;return RPDungeon.estado().corrida?.premier===false},null,60000)
   await ate(()=>document.querySelector('#rp-dg').textContent==='VOLTAR À CIDADE');await p.evaluate(()=>{auto=false;target=null;p.batalhaEm=null;document.querySelector('#rp-dg').click()});await ate(()=>Frontier.town(p));await p.evaluate(()=>RPQuests.abrir('q010'));await espera(400);await toca(p.locator('.qs-ficha .gd-ok'));await fala();await ate(()=>RPQuests.estado().minhas.q010?.f);await foto('5-entregue');await p.evaluate(()=>{RPQuests.fecha();document.querySelector('#rp-premio')?.close()});ok('resgate, Rei Gosma e entrega à Cartógrafa')
  }
  if(casos.includes('caca')){await nivel(60);await p.evaluate(()=>Frontier.go(11));await ate(()=>Frontier.huntAt(p).id===11);await p.evaluate(()=>{monsters.forEach(m=>{m.cfg={...m.cfg,range:0,speed:0,dmg:0}})});await espera(900);await passa(1);await passa(-1);await passa(1,true)
   // o resto do chão continua andando até onde se toca
   const a=await onde(),y=await p.evaluate(()=>p.gy);await j.por(p,30,y);await ponto(32*32+16,y*32+16);await espera(1500);const b=await onde();assert.deepEqual([b.x,b.f],[32,a.f],'toque no chão');ok('caçada, ida e volta');await p.evaluate(()=>{p.batalhaEm=null;Frontier.go(0)});await ate(()=>Frontier.town(p));await espera(1200)}
  if(casos.includes('dungeon')){await nivel(60);await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`)
   await p.evaluate(()=>RPDungeon.testar(RPDungeon.testes()[0]));await ate(()=>RPDungeon.estado().entrada?.teste);await p.evaluate(()=>RPDungeon.entrar());await ate(()=>RPDungeon.zona(Frontier.huntAt(p)?.id)&&monsters.length>20);await espera(1200);const v=await p.evaluate(()=>RPDungeon.estado().corrida.v)
   for(const n of [0,1,2]){await limpa(v,n);await passa(1,n===1)}ok('dungeon, os quatro andares');await p.evaluate(()=>{p.batalhaEm=null;return RPDungeon.sair()});await espera(1200)}
  if(casos.includes('ruptura')){await nivel(60);if(!await p.evaluate(()=>Frontier.town(p)))await p.evaluate(()=>{p.batalhaEm=null;Frontier.go(0)});await ate(()=>Frontier.town(p));await espera(900);const abre=s=>sql(`create or replace function ${P}ruptura_janela(t timestamptz) returns timestamptz language sql stable set search_path='' as $f$ select to_timestamp(${Math.round(Date.now()/1000+s)}) $f$`)
   await abre(240);await j.por(p,await p.evaluate(()=>RPRuptura.G.porta[0]),await p.evaluate(()=>RPRuptura.G.porta[1]));const r=await p.evaluate(()=>RPWorld.passa('ruptura',{acao:'entrar'},r=>RPDungeon.abre(r.dungeon)));assert(!r.erro,'ruptura: '+r.erro);await ate(()=>RPDungeon.zona(Frontier.huntAt(p)?.id));const {v,base}=await p.evaluate(()=>({v:RPDungeon.estado().corrida.v,base:Frontier.huntAt(p).base}));await espera(1200)
   await j.por(p,59,base+3);await espera(400);await ponto(...await seta(1));await ate(()=>p.gx===63&&!p.step,null,6000);await espera(900);assert.equal((await onde()).f,0,'antes da hora não passa')
   await sql(`update ${P}dungeons set evento=evento||jsonb_build_object('h',1,'em',extract(epoch from now())-1) where vaga=$1`,[v]);await ate(b=>p.gy-b>=14&&p.gy-b<19,base,8000).catch(()=>{throw Error('a Ruptura Ativa abriu e o herói ficou parado na ponta')});ok('Ruptura Ativa: espera no acampamento e atravessa na hora')}
  assert.deepEqual(j.erros,[]);console.log('Passagem no toque OK · '+tela.width+'×'+tela.height+' · '+casos.join(', '))
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,1200),JSON.stringify(j.erros).slice(0,500));await p.screenshot({path:(E.FOTOS||'/tmp/passagem')+'-falhou.png'}).catch(()=>{});process.exitCode=1}
 await j.fechar();process.exit()
})()
