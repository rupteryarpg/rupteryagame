// Dungeon contra o servidor local, como o jogador faz: acha a entrada, entra, limpa, desce, vence o Premier, abre o baú e volta.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs')
const G=JSON.parse(fs.readFileSync(path.join(__dirname,'../../dungeon.json'),'utf8')),FOTO=process.env.FOTOS
;(async()=>{
 const j=await iniciar({trancar:true}),p=j.pagina;p.setDefaultTimeout(15000)
 const sql=(q,v)=>j.banco.sql(q,v),eu=()=>j.contas[0].id,ate=(f,a,ms=20000)=>p.waitForFunction(f,a,{timeout:ms,polling:100})
 const onde=()=>p.evaluate(()=>{const z=Frontier.huntAt(p);return [z.key,p.gx,p.gy-z.base]}),jogador=async()=>(await sql('select x,y from rp_pixel_private.players where user_id=$1',[eu()]))[0]
 const foto=n=>FOTO?p.screenshot({path:FOTO+'-'+n+'.png',scale:'css'}):null
 const heroi=async()=>(await sql("select data->'characters'->'monk' c from rp_pixel_private.world_accounts where user_id=$1",[eu()]))[0].c
 try{
  // o que está no banco é o que o jogo usa
  assert.deepEqual((await sql("select valor from rp_pixel_private.cat_config where chave='dungeons'"))[0].valor,G,'dungeon.json e dungeon.sql diferentes: rode npm run catalogo e atualize dungeon.sql')
  // sempre aberta, só neste banco
  // sem a visita dos mundos das rupturas: ela depende da hora em que o teste roda, e aqui se anda na dungeon própria do mapa
  await sql(`update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{visita,chance}','0')||'{"chance":100,"abertaMin":30,"raridades":[0,0,0,100]}' where chave='dungeons'`) // sempre Épica
  await j.entrar(p,'monk','Mineiro')
  await sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,monk}',(data->'characters'->'monk')||'{"level":60}'),rev=rev+1 where user_id=$1`,[eu()])
  await ate(()=>p.level===60);await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'monk');await ate(()=>p.level===60)
  await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},40)})
  // chega na hunt: o servidor avisa onde está a entrada
  await p.evaluate(()=>Frontier.go(12));await ate(()=>RPDungeon.estado().entrada)
  const e=await p.evaluate(()=>{const e=RPDungeon.estado().entrada;return {f:e.f,x:e.x,mapa:e.mapa,foi:e.foi}});assert.equal(e.mapa,12);assert(G.mapas[12].vaos[e.f-1].includes(e.x));assert.equal(e.foi,false)
  // de longe o servidor recusa
  assert.equal((await p.evaluate(()=>RPWorld.doing('dungeon',{acao:'entrar'}))).erro,'longe')
  // posto perto da entrada nos dois lados
  const linha=(e.f===1?8:32)+2,poe=async(x,y,base)=>{await p.evaluate(()=>{auto=false;target=null;window.RHUNT?.farm().on&&RHUNT.desligar()});await j.por(p,x,base+y)}
  await poe(e.x-1,linha,768);await ate(()=>!document.querySelector('#rp-dg').hidden);await foto('entrada')
  await p.click('#rp-dg');await p.waitForSelector('#rp-dg-janela[open]');await p.waitForTimeout(250);await foto('janela')
  {const r=await p.evaluate(()=>RPDungeon.estado().entrada.rar),t=await p.textContent('#rp-dg-janela'),A=['','Elite Branco','Elite Azul','Elite Vermelho','Premier'][r];assert.match(t,new RegExp(['','Dungeon Comum','Dungeon Incomum','Dungeon Rara','Dungeon Épica'][r]+'.*A Praga de Nox.*Andar 1 · '+A+'.*Andar 3 · '+A+'.*Fundo · Chefe','s'))}
  await p.click('#rp-dg-janela .dg-vai');await ate(()=>RPDungeon.zona(Frontier.huntAt(p).id));await p.waitForTimeout(1500)
  let o=await onde();assert.match(o[0],/^dg\d+$/);assert(Math.abs(o[1]-3)<3&&o[2]===3,'chegada '+o);const v=+o[0].slice(2),base=(21+v)*64,vaga=20000+v*100
  let s=await jogador();assert(Math.abs(s.x-112)<64&&Math.abs(s.y-(base*32+112))<64,'servidor '+JSON.stringify(s))
  // entrar na dungeon não dá imunidade, nem no servidor nem no jogo
  const imune=async()=>(await sql('select imune_ate>clock_timestamp() i from rp_pixel_private.players where user_id=$1',[j.contas[0].id]))[0].i||false
  assert.equal(await imune(),false);assert.equal(await p.evaluate(()=>worldTime<(p.immune||0)),false)
  // todos no grau da raridade, e no fundo o chefe: é chefe de verdade e não leva o grau de elites.js
  await ate(()=>monsters.length===28&&monsters.every(m=>m.cfg.elite>0||m.cfg.boss))
  assert(await p.evaluate(()=>monsters.every(m=>m.index%100===75||m.cfg.elite===RPDungeon.estado().corrida.rar)),'todos no grau da raridade')
  assert.deepEqual(await p.evaluate(()=>monsters.filter(m=>m.cfg.boss).map(m=>[m.index%100,m.cfg.id])),[[75,'nx_baltor']]);assert.equal(await p.textContent('#rp-dg-info b'),'Andar 1');await foto('andar1')
  // com elites vivos a descida não abre: nem no jogo, nem no servidor
  await poe(62,3,base);await p.evaluate(b=>{walkGoal=center(63,b+3);path=pathfind(p,walkGoal,0,true)},base);await p.waitForTimeout(1500);assert.equal((await onde())[2],3)
  await j.contas[0].jogo; // a posição seguinte vai direto ao servidor, como faria um programa de fora
  const bloqueio=await sql(`select exists(select from rp_pixel_private.olimpo_spawns where i between $1 and $1+24 and wakes is null) vivo`,[vaga]);assert(bloqueio[0].vivo)
  // um elite morre de verdade, com golpes: o servidor paga e ele não renasce
  const antes=await heroi();await sql(`update rp_pixel_private.olimpo_spawns set maxhp=20000,hp=1 where i between $1 and $1+99`,[vaga])
  await poe(12,3,base);await p.evaluate(()=>{for(const m of monsters)m.speed=0;target=monsters.find(m=>m.index%100===0);auto=true});await ate(()=>monsters.find(m=>m.index%100===0).dead,null,30000).catch(async e=>{throw Error('não caiu '+JSON.stringify(await p.evaluate(()=>{const m=monsters.find(m=>m.index%100===0);return {alvo:target?.index,auto,eu:[p.gx,p.gy,p.hp,p.dead,p.presoAte>worldTime,p.samLock>worldTime],m:[m.gx,m.gy,m.hp,m.dead],zona:Frontier.huntAt(p)?.key,passo:!!p.step,caminho:path.length,rota:!!walkGoal}})))})
  await p.waitForTimeout(800);const depois=await heroi();assert(depois.kills>antes.kills&&depois.gold>antes.gold,'pagou')
  const w=(await sql('select extract(epoch from wakes-now()) s from rp_pixel_private.olimpo_spawns where i=$1',[vaga]))[0].s;assert(w>80000,'não renasce: '+w)
  // no mundo inteiro a ponta direita avança e a esquerda volta: cidade, caçadas, dungeons e rupturas
  assert.deepEqual(await p.evaluate(()=>Object.entries(Lateral.zonas).flatMap(([k,Z])=>(Z.passagens||[]).filter(q=>{const de=Z.faixas.findIndex(f=>f.y0===q.y0),para=Z.faixas.findIndex(f=>q.para[1]>=f.y0&&q.para[1]<f.y0+Lateral.linhas);// passagem para outro mapa (q.zona): só o lado conta, e a ida existe junto com a volta
   if(q.zona)return !(Lateral.zonas[q.zona].passagens.some(v=>v.zona===k)&&(q.x===63?q.para[0]<12:q.x===0&&q.para[0]>50));return !(q.x===63?para===de+1&&q.para[0]<12:q.x===0&&para===de-1&&q.para[0]>50)}).map(q=>[k,q.x,...q.para]))),[],'passagem para o lado errado')
  // desce os três andares com cada um limpo
  const limpa=n=>sql(`update rp_pixel_private.olimpo_spawns set hp=null,wakes=now()+interval '1 day',generation=generation+1 where i between $1 and $1+24 and (wakes is null or wakes<now())`,[vaga+n*25])
  for(const [n,x,y,ex,ey] of [[0,63,3,3,16],[1,63,16,3,29],[2,63,29,3,42]]){
   await limpa(n);await ate(n=>RPDungeon.vivos(n)===0,n);await poe(x?60:3,y,base)
   for(let k=0;k<40&&Math.abs((await onde())[2]-ey)>3;k++){await p.evaluate(([x,y,b])=>{if(p.step)return;target=null;auto=false;walkGoal=center(x,b+y);path=pathfind(p,walkGoal,0,true)},[x,y,base]);await p.waitForTimeout(250)}
   await p.waitForTimeout(1200);o=await onde();s=await jogador();assert(Math.abs(o[1]-ex)<5&&Math.abs(o[2]-ey)<4&&Math.abs(s.y/32-base-o[2])<3,'descida '+(n+1)+': '+o+' '+JSON.stringify(s));await foto('andar'+(n+2))
   if(n)continue
   // sai do jogo no meio da corrida: volta em casa e, pela mesma entrada, cai na mesma dungeon com os elites que restavam
   await p.evaluate(()=>{p.batalhaEm=null;document.querySelector('#rp-logout').click()});await p.waitForSelector('body[data-cover]');await j.entrar(p,'monk');assert.equal((await onde())[0],'inicial')
   await p.evaluate(()=>Frontier.go(12));await ate(()=>RPDungeon.estado().entrada?.foi===false);await poe(e.x-1,linha,768);await ate(()=>!document.querySelector('#rp-dg').hidden);await p.click('#rp-dg');await p.click('#rp-dg-janela .dg-vai')
   await ate(()=>RPDungeon.estado().corrida&&monsters.length===28);assert.equal((await onde())[0],'dg'+v)
   await ate(()=>RPDungeon.vivos(0)===0&&RPDungeon.vivos(1)===8);assert.equal(await p.evaluate(()=>Lateral.faixa(Frontier.huntAt(p),p).cena),'dg_nox1')
  }
  // o baú não abre de longe nem enquanto o Premier vive
  assert.equal((await p.evaluate(()=>RPWorld.doing('dungeon',{acao:'bau'}))).erro,'longe_bau')
  await poe(52,42,base);assert.equal((await p.evaluate(()=>RPWorld.doing('dungeon',{acao:'bau'}))).erro,'premier')
  await limpa(3);await ate(()=>RPDungeon.estado().corrida.premier===false);await poe(52,42,base);await ate(()=>document.querySelector('#rp-dg').textContent==='ABRIR O BAÚ');await foto('bau')
  // a raridade da dungeon é a do baú: numa Épica, o triplo do ouro e seis sorteios
  assert.equal(await p.evaluate(()=>RPDungeon.estado().corrida.rar),4)
  const h0=await heroi();await p.click('#rp-dg');await ate(()=>RPDungeon.estado().corrida?.abre!=null);const h1=await heroi()
  assert(h1.gold-h0.gold>(60+60*14)*3*.84&&h1.gold-h0.gold<(60+60*14)*3*1.16,'ouro do baú Épico: '+(h1.gold-h0.gold));const novos=h1.bag.slice(h0.bag.length).map(i=>typeof i==='string'?i:i[0]);assert(novos.length>=2,'itens do baú '+JSON.stringify(novos))
  assert.equal((await sql("select detalhe->>'grauBau' g from rp_pixel_private.livro_razao where tipo='dungeon_bau' order by id desc limit 1"))[0].g,'3')
  const conhece=(await sql('select count(*)::int n from rp_pixel_private.cat_itens where id=any($1)',[novos.map(i=>String(i).split('~')[0])]))[0].n;assert(conhece>0,'item do baú que não existe')
  await ate(()=>/^Baú Épico: /.test(document.querySelector('#notice').textContent)||[...document.querySelectorAll('*')].some(e=>!e.children.length&&/^Baú Épico: /.test(e.textContent)))
  assert.equal((await p.evaluate(()=>RPWorld.doing('dungeon',{acao:'bau'}))).erro,'vazio')
  // volta ao mapa, na porta por onde entrou, e a mesma entrada não serve de novo depois que a corrida acaba
  await ate(()=>document.querySelector('#rp-dg').textContent==='VOLTAR AO MAPA');
  // subir para a hunt com o PvP ligado dá os 5 s, se a última foi há mais de 1 min 30 s
  await sql(`update rp_pixel_private.players set hunt_pvp=true,team='red',imune_ganho=null where user_id=$1`,[j.contas[0].id])
  await p.evaluate(()=>{p.batalhaEm=null});await p.click('#rp-dg');await ate(()=>Frontier.huntAt(p).key==='bosque');await ate(()=>p.level<50||p.immune>worldTime,null,4000);assert.equal(await imune(),await p.evaluate(()=>p.level>=50));await p.waitForTimeout(900)
  o=await onde();assert(Math.abs(o[1]-e.x)<4,'volta '+o);await sql(`update rp_pixel_private.dungeons set fecha=now()-interval '1 second'`);await ate(()=>RPDungeon.estado().entrada?.foi===true);await foto('explorada')
  assert.equal((await p.evaluate(()=>RPWorld.doing('dungeon',{acao:'entrar'}))).erro,'ja_foi')
  assert.deepEqual(j.erros,[]);console.log('dungeon: ok · baú Épico',novos.join(', '))
 }catch(e){await foto('erro');throw e}finally{await j.fechar()}
})().catch(e=>{console.error(e);process.exit(1)})
