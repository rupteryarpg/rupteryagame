// Passar de um trecho para o outro tocando nas setas do chão, como o jogador faz no celular (pedido do dono, 28/12/2026: um jogador limpou o primeiro trecho
// do Mundo de Gosma e não passou), e andando: pisou na seta, passou (pedido do dono, 29/12/2026). A missão inteira da Cartógrafa (q010), uma caçada, uma
// dungeon, a Ruptura Ativa, o Auto e a luta perto das setas, e a rede lenta.
//   CELULAR=1 (em pé), DEITADO=1 ou TELA=1280x720 (padrão: em pé) · CASOS=missao,caca,auto,rede,dungeon,ruptura · FOTOS=<prefixo> guarda imagens
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),E=process.env,P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const pc=!!E.TELA,tela=pc?{width:+E.TELA.split('x')[0],height:+E.TELA.split('x')[1]}:E.DEITADO?{width:844,height:360,celular:true}:{width:384,height:637,celular:true},casos=(E.CASOS||'missao,caca,auto,rede,dungeon,ruptura').split(',')
 const j=await iniciar({trancar:true,tela,...(E.BANCO?{url:E.BANCO}:{})}),p=j.pagina;p.setDefaultTimeout(15000)
 const sql=(q,v)=>j.banco.sql(q,v),eu=()=>j.contas[0].id,ate=(f,a,ms=20000)=>p.waitForFunction(f,a,{timeout:ms,polling:100}),foto=n=>E.FOTOS?p.screenshot({path:E.FOTOS+'-'+n+'.png',scale:'css'}):null
 const toca=l=>pc?l.click():l.tap(),nivel=n=>sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,pyro}',(data->'characters'->'pyro')||jsonb_build_object('level',$2::int)),rev=rev+1 where user_id=$1`,[eu(),n]).then(()=>ate(n=>p.level===n,n))
 const onde=()=>p.evaluate(()=>{const z=Frontier.huntAt(p),Z=Lateral.zonas[z.key];return {z:z.key,x:p.gx,f:Z.faixas.indexOf(Lateral.faixa(z,p)),base:z.base}}),limpa=(v,n)=>sql(`update ${P}olimpo_spawns set hp=null,wakes=now()+interval '1 day',generation=generation+1 where i between $1::int and $1::int+24 and (wakes is null or wakes<now())`,[20000+v*100+n*25]).then(()=>ate(n=>RPDungeon.vivos(n)===0,n))
 // Toca num ponto do mundo pela tela, como o dedo ou o mouse. O ponto tem de estar no cenário, sem botão por cima.
 const naTela=(x,y)=>p.evaluate(([x,y])=>{const r=cv.getBoundingClientRect(),X=r.left+(x-camera.drawX)/viewport.width*r.width,Y=r.top+(y-camera.drawY)/viewport.height*r.height,e=document.elementFromPoint(X,Y);return [X,Y,e?.id||e?.className]},[x,y])
 const ponto=async(x,y)=>{const [X,Y,e]=await naTela(x,y);assert.equal(e,'game','o ponto '+[x,y]+' cai em '+e);await(pc?p.mouse.click(X,Y):p.touchscreen.tap(X,Y))}
 // Um dedo no joystick, puxado para o lado, até soltar.
 const dedo=async(X,Y,d,sobe)=>{const c=await p.context().newCDPSession(p),t=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]});await t('touchStart',X,Y);await t('touchMove',X+d*40,Y-(sobe?32:0));return ()=>t('touchEnd')}
 // Onde as setas estão desenhadas: a do meio, e o nome do trecho por cima delas. d=1 avança, d=-1 volta.
 const seta=(d,nome)=>p.evaluate(([d,nome])=>{const z=Frontier.huntAt(p),f=Lateral.faixa(z,p),fora=viewport.width>viewport.height&&document.body.classList.contains('rp-touch')?(d>0?112:78):46;return [(d>0?2048-fora:fora)-(nome?d*18:0),(z.base+f.y0)*32+(nome?63:88)]},[d,nome])
 const trecho=([z,f])=>{const y=Frontier.huntAt(p);return y.key!==z||Lateral.zonas[y.key].faixas.indexOf(Lateral.faixa(y,p))!==f}
 // A primeira casa das setas de cada ponta: a que tem o meio em cima do desenho delas.
 const primeira=d=>d>0?(E.DEITADO?60:62):(E.DEITADO?2:1)
 // Perto da ponta, toca (seta ou nome) ou anda, e espera o trecho vizinho; o servidor tem de aceitar, e ninguém volta sozinho.
 async function passa(d,como='toque'){
  const a=await onde(),torto=como==='torto',anda=torto||como==='anda',nome=como==='nome';await j.por(p,d>0?(anda?56:59):(anda?7:4),a.base+await p.evaluate(()=>Lateral.faixa(Frontier.huntAt(p),p).y0)+(torto?0:2));await espera(400)
  // Toque em cima de um monstro é ataque, não caminho: os que estiverem na ponta vão para o meio.
  await p.evaluate(d=>{for(const m of monsters)if(!m.dead&&(d>0?m.gx>52:m.gx<11))place(m,d>0?46:18,m.gy);window.__de=null;addEventListener('rp-hunt-travel',e=>{window.__de=e.detail.de?.x},{once:true})},d)
  // No celular deitado as setas da volta ficam na área do joystick: ali quem leva é ele.
  const s0=await seta(d,nome),[X,Y,e]=await naTela(...s0);let solta=null
  if(pc&&anda){const k=d>0?'d':'a';await p.keyboard.down(k);if(torto)await p.keyboard.down('w');solta=async()=>{await p.keyboard.up(k);await p.keyboard.up('w')}}else if(anda||e==='rp-stick-zona')solta=await puxa(d,torto);else await ponto(...s0)
  await ate(trecho,[a.z,a.f],anda?9000:6000).catch(async()=>{throw Error('o jeito "'+como+'" não atravessou '+JSON.stringify([a,await onde()]))})
  const de=await p.evaluate(()=>(__de-16)/32);assert.equal(de,primeira(d),'atravessou na casa '+de)
  await espera(1400);const b=await onde(),[s]=await sql(`select x,y from ${P}players where user_id=$1`,[eu()]);assert.equal(b.f,a.f+d,'trecho '+JSON.stringify([a,b]));assert(Math.abs(s.x/32-b.x)<4&&Math.abs(s.y/32-await p.evaluate(()=>p.gy))<3,'o servidor recusou a passagem '+JSON.stringify([b,s]))
  if(solta){await solta();if(anda){const v=await(pc?(await p.keyboard.down(d>0?'d':'a'),()=>p.keyboard.up(d>0?'d':'a')):puxa(d));await espera(900);await v();const c=await onde();assert.equal(c.f,b.f,'voltou sozinho');assert((c.x-b.x)*d>=0,'andou para trás '+JSON.stringify([b,c]))}}
  return b
 }
 // O joystick puxado para um lado, com o dedo no meio dele. `sobe`: o dedão que vai torto, para a ponta e para cima.
 const puxa=async(d,sobe)=>{const [x,y]=await p.evaluate(()=>{const r=document.querySelector('.rp-stick').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});return dedo(x,y,d,sobe)}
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
   await passa(-1);await passa(1,'nome');await limpa(v,1);await foto('3-jardins');await passa(-1,'anda');await passa(1,'anda');await passa(1,'anda');await limpa(v,2);ok('tocando nas setas e no nome, e andando por cima delas, para a frente e para trás')
   await j.por(p,m.preso.x-1,base+m.preso.y+1);await ate(()=>document.querySelector('#rp-dg').textContent==='LIBERTAR'&&!document.querySelector('#rp-dg').hidden);await toca(p.locator('#rp-dg'));await p.waitForSelector('#rp-fala');await fala();await espera(500)
   await passa(1,'anda');await foto('4-chefe');await j.por(p,36,base+42);await sql(`update ${P}olimpo_spawns set hp=1 where i=$1`,[20075+v*100]);await ate(()=>{target=monsters.find(m=>m.id==='q_gosma'&&!m.dead)||null;auto=true;return RPDungeon.estado().corrida?.premier===false},null,60000)
   await ate(()=>document.querySelector('#rp-dg').textContent==='VOLTAR À CIDADE');await p.evaluate(()=>{auto=false;target=null;p.batalhaEm=null;document.querySelector('#rp-dg').click()});await ate(()=>Frontier.town(p));await p.evaluate(()=>RPQuests.abrir('q010'));await espera(400);await toca(p.locator('.qs-ficha .gd-ok'));await fala();await ate(()=>RPQuests.estado().minhas.q010?.f);await foto('5-entregue');await p.evaluate(()=>{RPQuests.fecha();document.querySelector('#rp-premio')?.close()});ok('resgate, Rei Gosma e entrega à Cartógrafa')
  }
  if(casos.includes('caca')){await nivel(60);await p.evaluate(()=>Frontier.go(11));await ate(()=>Frontier.huntAt(p).id===11);await p.evaluate(()=>{monsters.forEach(m=>{m.cfg={...m.cfg,range:0,speed:0,dmg:0}})});await espera(900);await passa(1);await passa(-1);await passa(1,'nome');await passa(-1,'anda');await passa(1,'torto');await passa(-1,'torto');await passa(1,'anda')
   // o resto do chão continua andando até onde se toca
   const a=await onde(),y=await p.evaluate(()=>p.gy);await j.por(p,30,y);await ponto(32*32+16,y*32+16);await espera(1500);const b=await onde();assert.deepEqual([b.x,b.f],[32,a.f],'toque no chão');ok('caçada, ida e volta');await p.evaluate(()=>{p.batalhaEm=null;Frontier.go(0)});await ate(()=>Frontier.town(p));await espera(1200)}
  if(casos.includes('auto')){await nivel(60);await p.evaluate(()=>Frontier.go(12));await ate(()=>Frontier.huntAt(p).id===12);await espera(1200)
   // chegou em cima das setas (o celular deitado desenha mais para dentro): parado, para cima ou para dentro, fica; um passo para a ponta, passa
   const c=await onde(),casa=async(x,y=2)=>{y+=c.base+await p.evaluate(()=>Lateral.zonas[Frontier.huntAt(p).key].faixas[0].y0);await j.por(p,57,y);await p.evaluate(([x,y])=>{path=[];place(p,x,y);Frontier.chegou()},[x,y])}
   await p.evaluate(()=>{for(const m of monsters)if(m.gx>50)place(m,40,m.gy)});await casa(62);await espera(900);assert.equal((await onde()).f,0,'parado em cima das setas');await p.evaluate(()=>{path=[];startStep(p,0,1,p.c.speed)});await espera(700);assert.equal((await onde()).f,0,'para o lado');await p.evaluate(()=>startStep(p,1,0,p.c.speed));await ate(trecho,[c.z,0],4000);await espera(1200)
   // Auto e luta na ponta, em cada jeito de caçar: monstros em cima das setas e, depois, encurralando o herói contra elas; ninguém troca de trecho
   await passa(-1);await sql(`update ${P}olimpo_spawns set maxhp=200000,hp=null where hy/64=12`);await p.evaluate(()=>{for(const m of monsters){m.maxhp=m.hp=1e6;m.cfg={...m.cfg,dmg:0}}})
   for(const estilo of await p.evaluate(()=>Object.keys(RHUNT.estilo().opcoes)))for(const col of [61,56]){await casa(59);await p.evaluate(([e,col])=>{const y=p.gy,l=monsters.filter(m=>!m.dead&&mesmoTrecho(m,p)).slice(0,4);l.forEach((m,i)=>{place(m,col,y-2+i+(i>1?1:0));m.home={...m.home,gx:col};m.aggro=true});RHUNT.escolher({tipo:e});RHUNT.ligar()},[estilo,col]);const t=Date.now();while(Date.now()-t<4000){await espera(250);assert.equal((await onde()).f,0,'o Auto ('+estilo+', monstros na '+col+') trocou de trecho')}assert.equal(await p.evaluate(()=>RHUNT.farm().on),true);await p.evaluate(()=>RHUNT.desligar())}
   // um golpe do Auto que cai em cima das setas não troca de trecho; o joystick, com o Auto ligado, troca
   await casa(59);await p.evaluate(()=>{RHUNT.ligar();place(p,62,p.gy)});await espera(600);assert.equal((await onde()).f,0,'golpe do Auto trocou de trecho');await p.evaluate(()=>{for(const m of monsters)if(m.gx>50)place(m,30,m.gy)});const solta=await(pc?(await p.keyboard.down('d'),()=>p.keyboard.up('d')):puxa(1));await ate(trecho,[c.z,0],5000);await solta();await passa(-1)
   // o alvo escolhido no toque também não leva o herói para cima das setas
   await casa(58);await p.evaluate(()=>{const m=monsters.find(m=>!m.dead&&mesmoTrecho(m,p));place(m,62,p.gy);p.c={...p.c};target=m;auto=true});await espera(2500);assert.equal((await onde()).f,0,'perseguir o alvo trocou de trecho');await p.evaluate(()=>{auto=false;target=null});ok('Auto, luta e chegada em cima das setas não trocam de trecho')
   await p.evaluate(()=>{p.batalhaEm=null;Frontier.go(0)});await ate(()=>Frontier.town(p));await espera(1200)}
  if(casos.includes('rede')){await nivel(60);await p.evaluate(()=>Frontier.go(11));await ate(()=>Frontier.huntAt(p).id===11);await espera(900);await p.evaluate(()=>{monsters.forEach(m=>{m.cfg={...m.cfg,range:0,speed:0,dmg:0}})})
   for(const d of [1,-1]){j.rede.atraso=0;await espera(1800);const a=await onde();await j.por(p,d>0?50:13,await p.evaluate(()=>p.gy));await p.evaluate(d=>{for(const m of monsters)if(!m.dead&&(d>0?m.gx>46:m.gx<18))place(m,30,m.gy)},d);j.rede.atraso=1600;await espera(2500)
    const solta=await(pc?(await p.keyboard.down(d>0?'d':'a'),()=>p.keyboard.up(d>0?'d':'a')):puxa(d));await ate(trecho,[a.z,a.f],9000).catch(async()=>{throw Error('com a rede lenta não atravessou '+JSON.stringify([a,await onde()]))});await solta();await espera(6500);const b=await onde(),[s]=await sql(`select x,y from ${P}players where user_id=$1`,[eu()]);assert.equal(b.f,a.f+d,'com a rede lenta o servidor devolveu o herói '+JSON.stringify([a,b,s]));assert(Math.abs(s.y/32-await p.evaluate(()=>p.gy))<3,'servidor '+JSON.stringify([b,s]))}
   j.rede.atraso=0;await espera(1500);ok('rede com 1,6 s de ida e volta');await p.evaluate(()=>{p.batalhaEm=null;Frontier.go(0)});await ate(()=>Frontier.town(p));await espera(1200)}
  if(casos.includes('dungeon')){await nivel(60);await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`)
   await p.evaluate(()=>RPDungeon.testar(RPDungeon.testes()[0]));await ate(()=>RPDungeon.estado().entrada?.teste);await p.evaluate(()=>RPDungeon.entrar());await ate(()=>RPDungeon.zona(Frontier.huntAt(p)?.id)&&monsters.length>20);await espera(1200);const v=await p.evaluate(()=>RPDungeon.estado().corrida.v)
   for(const n of [0,1,2]){await limpa(v,n);await passa(1,n===1?'nome':'anda')}ok('dungeon, os quatro andares');await p.evaluate(()=>{p.batalhaEm=null;return RPDungeon.sair()});await espera(1200)}
  if(casos.includes('ruptura')){await nivel(60);if(!await p.evaluate(()=>Frontier.town(p)))await p.evaluate(()=>{p.batalhaEm=null;Frontier.go(0)});await ate(()=>Frontier.town(p));await espera(900);const abre=s=>sql(`create or replace function ${P}ruptura_janela(t timestamptz) returns timestamptz language sql stable set search_path='' as $f$ select to_timestamp(${Math.round(Date.now()/1000+s)}) $f$`)
   await abre(240);await j.por(p,await p.evaluate(()=>RPRuptura.G.porta[0]),await p.evaluate(()=>RPRuptura.G.porta[1]));const r=await p.evaluate(()=>RPWorld.passa('ruptura',{acao:'entrar'},r=>RPDungeon.abre(r.dungeon)));assert(!r.erro,'ruptura: '+r.erro);await ate(()=>RPDungeon.zona(Frontier.huntAt(p)?.id));const {v,base}=await p.evaluate(()=>({v:RPDungeon.estado().corrida.v,base:Frontier.huntAt(p).base}));await espera(1200)
   await j.por(p,59,base+3);await espera(400);await ponto(...await seta(1));await ate(()=>p.gx===63&&!p.step,null,6000);await espera(900);assert.equal((await onde()).f,0,'antes da hora não passa')
   await sql(`update ${P}dungeons set evento=evento||jsonb_build_object('h',1,'em',extract(epoch from now())-1) where vaga=$1`,[v]);await ate(b=>p.gy-b>=14&&p.gy-b<19,base,8000).catch(()=>{throw Error('a Ruptura Ativa abriu e o herói ficou parado na ponta')});ok('Ruptura Ativa: espera no acampamento e atravessa na hora')}
  assert.deepEqual(j.erros,[]);console.log('Passagem no toque OK · '+tela.width+'×'+tela.height+' · '+casos.join(', '))
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,1200),JSON.stringify(j.erros).slice(0,500));await p.screenshot({path:(E.FOTOS||'/tmp/passagem')+'-falhou.png'}).catch(()=>{});process.exitCode=1}
 await j.fechar();process.exit()
})()
