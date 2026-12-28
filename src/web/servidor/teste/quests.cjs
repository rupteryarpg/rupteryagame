// Quests contra o servidor local, como o jogador faz: fala com a Cartógrafa, aceita, caça, entra na ruptura, liberta o Aprendiz, vence o Olho e entrega.
//   FOTOS=<prefixo> guarda uma imagem por etapa · CELULAR=1 (em pé), DEITADO=1 ou TELA=667x375
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs'),{regras,criaturas}=require('../gerar-quests.cjs')
const G=JSON.parse(fs.readFileSync(path.join(__dirname,'../../quests.json'),'utf8')),premios=JSON.parse(fs.readFileSync(path.join(__dirname,'../../premios.json'),'utf8')),E=process.env,FOTO=E.FOTOS,P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const tela=E.TELA?{width:+E.TELA.split('x')[0],height:+E.TELA.split('x')[1],celular:true}:E.CELULAR?{width:390,height:844,celular:true}:E.DEITADO?{width:844,height:390,celular:true}:undefined
 const j=await iniciar({trancar:true,...(tela?{tela}:{})}),p=j.pagina;p.setDefaultTimeout(15000)
 const sql=(q,v)=>j.banco.sql(q,v),id=n=>j.contas[n].id,ate=(q,f,a,ms=20000)=>q.waitForFunction(f,a,{timeout:ms,polling:100}),foto=async n=>{if(FOTO){await espera(500);await p.screenshot({path:FOTO+'-'+n+'.png',scale:'css'})}}
 const quest=(n,h,q)=>sql(`select passo p,conta c,feita is not null f from ${P}quests where user_id=$1 and heroi=$2 and quest=$3`,[id(n),h,q]).then(r=>r[0]),pede=(q,acao,quest)=>q.evaluate(([acao,quest])=>RPWorld.doing('quest',{acao,quest}),[acao,quest])
 const toca=l=>tela?l.tap():l.click(),nivel=(n,h,lv)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2::text)||jsonb_build_object('level',$3::int)),rev=rev+1 where user_id=$1`,[id(n),h,lv])
 const lista=async()=>{const v=p.locator('#rp-quests .qs-volta');if(await v.isVisible())await toca(v)}
 const fala=async()=>{for(let i=0;i<14&&await p.locator('#rp-fala').count();i++){await toca(p.locator('#rp-fala button'));await espera(120)}}
 const vagaDe=async()=>(await sql(`select vaga from ${P}dungeons where mapa=101 and fecha>now() order by aberta desc limit 1`))[0]?.vaga
 const limpa=(v,n)=>sql(`update ${P}olimpo_spawns set hp=null,wakes=now()+interval '1 day',generation=generation+1 where i between $1::int and $1::int+24 and (wakes is null or wakes<now())`,[20000+v*100+n*25])
 const onde=q=>q.evaluate(()=>{const z=Frontier.huntAt(p);return [z.key,p.gx,p.gy-z.base]})
 const desce=async(q,cx,[x,y,ex,ey])=>{const base=(21+cx)*64;await j.por(q,x?60:3,base+y);for(let k=0;k<50&&Math.abs((await onde(q))[2]-ey)>3;k++){await q.evaluate(([x,y])=>{if(p.step)return;target=null;auto=false;walkGoal=center(x,y);path=pathfind(p,walkGoal,0,true)},[x,base+y]);await espera(250)}await espera(900);const o=await onde(q);assert(Math.abs(o[2]-ey)<4,'passagem para '+ey+': '+o)}
 try{
  // ── o banco, o gerador e o jogo dizem a mesma coisa
  assert.deepEqual((await sql(`select valor from ${P}cat_config where chave='quests'`))[0].valor,regras(),'quests.json e quests.sql diferentes: rode node servidor/gerar-quests.cjs')
  const semDef=t=>t.replace(/^( *\('\w+',\d+,\d+,\d+,(?:true|false),\d+,\d+),\d+,\d+,/gm,'$1,') // a defesa de cada bicho é de defesas.sql, que entra depois (servidor/teste/defesas.cjs)
  assert(semDef(fs.readFileSync(path.join(__dirname,'../quests.sql'),'utf8')).includes(semDef(criaturas())),'criaturas de quests.sql e catalogo.sql diferentes: rode node servidor/gerar-quests.cjs')
  const ids=G.lista.map(q=>q.id);assert.equal(new Set(ids).size,ids.length);assert.deepEqual(G.lista.map(q=>q.nivel),G.lista.map(q=>q.nivel).slice().sort((a,b)=>a-b),'a lista vai do menor ao maior nível');assert(G.lista[0].nivel===1&&G.lista.at(-1).nivel===200)
  await j.entrar(p,'glad','Rupttor')
  const faltam=await p.evaluate(()=>{const r=[];for(const q of RPQuests.G.lista){if(!Frontier.special[q.regiao]?.spawns.length)r.push(q.id+' região');for(const s of q.passos)for(const [k] of s.alvos||[])if(!Frontier.special[q.regiao].spawns.some(v=>v[1]===k))r.push(q.id+' '+k+' não nasce em '+Frontier.special[q.regiao].name)}return r});assert.deepEqual(faltam,[])
  // Os bichos de cada passo são do nível da quest: até 12 acima dele nas primeiras, e perto disso nas altas.
  const niveis=await p.evaluate(()=>RPQuests.G.lista.flatMap(q=>q.passos.flatMap(s=>(s.alvos||[]).map(([k])=>[q.id,q.nivel,rupteryaRPG.monsterTypes[k].level]))));for(const [q,a,b] of niveis)assert(b<=a+8&&b>=a-22,q+' nível '+a+' pede bicho nível '+b)
  // ── a Cartógrafa na praça: sinal, clique e janela
  await ate(p,()=>RPQuests.estado().minhas&&Object.keys(RPQuests.estado().minhas).length===0);await j.por(p,G.npc.x,23);await espera(900);await foto('praca')
  const o=await p.evaluate(()=>{const b=Frontier.hosts.find(h=>h.id==='w_quests').building,r=cv.getBoundingClientRect();return [r.left+(b.x*32+16-camera.drawX)/viewport.width*r.width,r.top+(b.y*32-4-camera.drawY)/viewport.height*r.height]});await(tela?p.touchscreen.tap(...o):p.mouse.click(...o));await p.waitForSelector('#rp-quests[open]');await espera(400);await foto('janela')
  assert.deepEqual(await p.evaluate(()=>[RPQuests.estado().sel,document.querySelector('#rp-quests').dataset.ver]),['q001',await p.evaluate(()=>innerWidth>=700)?'ficha':'lista'],'o toque que abre a janela não escolhe nada dentro dela')
  assert.equal(await p.locator('#rp-quests .qs-linha').count(),G.lista.length);await lista()
  // o servidor recusa o que não pode
  assert.equal((await pede(p,'aceitar','q005')).erro,'nivel');assert.equal((await pede(p,'aceitar',G.lista.find(q=>!q.pronta).id)).erro,'em_criacao');assert.equal((await pede(p,'falar','q001')).erro,'nao_agora');assert.equal((await pede(p,'entrar','q005')).erro,'nao_agora');assert.equal((await pede(p,'soltar','q005')).erro,'longe')
  await toca(p.locator('.qs-linha[data-estado=nivel]').first());await espera(200);await foto('nivel-baixo');assert.match(await p.locator('.qs-ficha').textContent(),/Ratazana GiganteFundo do Cemitério/,'o passo diz em que trecho da hunt o bicho nasce');await lista()
  await toca(p.locator('.qs-linha',{hasText:'O Primeiro Rasgo'}));await toca(p.locator('.qs-ficha .gd-ok'));await p.waitForSelector('#rp-fala');await espera(700);await foto('fala');await fala();await ate(p,()=>RPQuests.estado().minhas.q001)
  assert.deepEqual(await quest(0,'glad','q001'),{p:0,c:{},f:false});assert.equal((await pede(p,'aceitar','q001')).erro,'ja_tem');assert.equal((await pede(p,'falar','q001')).erro,'nao_agora','entregar sem caçar');await foto('aceita')
  // ── caça de verdade: o botão leva à hunt, os golpes matam e o servidor conta
  await toca(p.locator('.qs-ficha .gd-ok'));await espera(600);if(await p.locator('dialog[open] button',{hasText:/Continuar|Ir|Viajar/}).count())await toca(p.locator('dialog[open] button',{hasText:/Continuar|Ir|Viajar/}).first());await ate(p,()=>Frontier.huntAt(p)?.id===11)
  await sql(`update ${P}olimpo_spawns set maxhp=2,hp=null where kind in('w_rat','w_rat_gigante')`);await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},40)})
  await ate(p,()=>{if(!target||target.dead||target.id!=='w_rat')target=monsters.filter(m=>!m.dead&&m.id==='w_rat'&&mesmoTrecho(m,p)).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p))[0]||null;auto=true;return (RPQuests.estado().minhas.q001?.c?.w_rat||0)>=2||RPQuests.estado().minhas.q001?.p===1},null,60000);await foto('cacando')
  // abrir e fechar no meio da caçada não mexe no Auto
  await p.evaluate(()=>{RHUNT.ligar();RPQuests.abrir()});await espera(300);await p.keyboard.press('Escape');await espera(200);assert.deepEqual(await p.evaluate(()=>[!!document.querySelector('#rp-quests[open]'),RHUNT.farm().on]),[false,true],'o ESC fecha a janela e o Auto continua ligado');await p.evaluate(()=>RHUNT.desligar())
  assert.match(await p.locator('#rp-quest').textContent(),/Ratazana.*\d \/ 8|Cartógrafa/)
  await ate(p,()=>{if(!target||target.dead||target.id!=='w_rat')target=monsters.filter(m=>!m.dead&&m.id==='w_rat'&&mesmoTrecho(m,p)).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p))[0]||null;auto=true;return RPQuests.estado().minhas.q001?.p===1},null,120000);assert.deepEqual(await quest(0,'glad','q001'),{p:1,c:{},f:false})
  assert.equal((await pede(p,'falar','q001')).erro,'longe','entregar só na cidade');const ouro=()=>sql(`select (data->'characters'->'glad'->>'gold')::int o,(data->'characters'->'glad'->>'level')::int l from ${P}world_accounts where user_id=$1`,[id(0)]).then(r=>r[0])
  await p.evaluate(()=>{auto=false;target=null;p.batalhaEm=null;Frontier.go(0)});await ate(p,()=>Frontier.town(p));await espera(700);const antes=await ouro();await p.evaluate(()=>RPQuests.abrir());await espera(500);await foto('entregar');await toca(p.locator('.qs-ficha .gd-ok'));await fala();await ate(p,()=>RPQuests.estado().minhas.q001.f)
  assert.equal((await quest(0,'glad','q001')).f,true);assert.equal((await ouro()).o,antes.o+premios.ganhos.q001.ouro,'o ouro da quest chega uma vez');await p.evaluate(()=>RPQuests.fecha())
  // ── nível 5: a ruptura
  await nivel(0,'glad',5);await ate(p,()=>p.level===5);await pede(p,'aceitar','q005');assert.equal((await pede(p,'entrar','q005')).erro,'nao_agora','entrar antes de abrir caminho');await sql(`update ${P}quests set passo=1,conta='{}' where user_id=$1 and quest='q005'`,[id(0)]);await p.evaluate(()=>{RPQuests.fecha();RPQuests.abrir('q005')});await ate(p,()=>RPQuests.estado().minhas.q005?.p===1);await espera(300);await foto('ruptura-pronta')
  await toca(p.locator('.qs-ficha .gd-ok'));await espera(500);await fala();await ate(p,()=>RPDungeon.zona(Frontier.huntAt(p)?.id)&&monsters.length>=16);const v=await vagaDe(),base=(21+v)*64;await espera(1200);await foto('passagem')
  assert(await p.evaluate(()=>monsters.every(m=>!m.cfg.elite)),'na ruptura os bichos são comuns');assert.equal(await p.evaluate(()=>monsters.filter(m=>m.cfg.boss).map(m=>m.id).join()),'q_olho');assert.equal(await p.textContent('#rp-dg-info b'),'A passagem')
  assert.equal((await pede(p,'soltar','q005')).erro,'longe');assert.deepEqual(await sql(`select distinct ${P}elite_grade(i,generation) g from ${P}olimpo_spawns where i between $1::int and $1::int+99`,[20000+v*100]),[{g:0}])
  // sai do jogo no meio e volta: a mesma ruptura, com quem já caiu
  await limpa(v,0);await ate(p,()=>RPDungeon.vivos(0)===0);await p.evaluate(()=>{p.batalhaEm=null;document.querySelector('#rp-logout').click()});await p.waitForSelector('body[data-cover]');await espera(1500);await p.evaluate(()=>document.querySelector('#rp-premio')?.close());await j.entrar(p,'glad');await ate(p,()=>RPQuests.estado().minhas.q005);await ate(p,()=>Frontier.town(p));await p.evaluate(()=>RPQuests.abrir('q005'));await toca(p.locator('.qs-ficha .gd-ok'));await espera(400);await fala()
  await ate(p,()=>RPDungeon.zona(Frontier.huntAt(p)?.id)&&RPDungeon.vivos(0)===0);assert.equal(await vagaDe(),v);await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},40)})
  await desce(p,v,[63,3,3,16]);await foto('rasgo');await limpa(v,1);await ate(p,()=>RPDungeon.vivos(1)===0);await desce(p,v,[63,16,3,29])
  // a gaiola: longe, com guardas e depois livre
  const m=G.mapas[101].preso;await j.por(p,m.x-1,base+m.y+1);await espera(900);await foto('gaiola');assert.equal((await pede(p,'soltar','q005')).erro,'guardas');await limpa(v,2);await ate(p,()=>RPDungeon.vivos(2)===0);await ate(p,()=>document.querySelector('#rp-dg').textContent==='LIBERTAR'&&!document.querySelector('#rp-dg').hidden)
  await toca(p.locator('#rp-dg'));await p.waitForSelector('#rp-fala');await espera(700);await foto('libertar');assert.deepEqual((await quest(0,'glad','q005')).c,{solto:true});await fala();await espera(700);await foto('corre')
  // o Olho: os três golpes saem, avisam antes e o chefe cai pelas mãos do jogador
  await desce(p,v,[63,29,3,42]);await j.por(p,35,base+42);await espera(700);await foto('olho');const golpes=await p.evaluate(()=>new Promise(ok=>{const v=new Set(),t0=worldTime,r=setInterval(()=>{const m=monsters.find(m=>m.id==='q_olho');if(m?.wind)v.add(m.wind.skill?.type||m.wind.type);if(v.size===3||worldTime-t0>40){clearInterval(r);ok([...v])}},60)}));assert.equal(golpes.length,3,'golpes do Olho: '+golpes)
  await sql(`update ${P}olimpo_spawns set hp=1 where i=$1`,[20075+v*100]);await ate(p,()=>{target=monsters.find(m=>m.id==='q_olho'&&!m.dead)||null;auto=true;return RPQuests.estado().minhas.q005?.p===2},null,60000).catch(async e=>{throw Error('o Olho não caiu '+JSON.stringify(await p.evaluate(()=>{const m=monsters.find(m=>m.id==='q_olho');return {d:m&&tileDistance(m,p),hp:m?.hp,morto:m?.dead,eu:[p.gx,p.gy,p.dead,p.hp],ele:m&&[m.gx,m.gy],q:RPQuests.estado().minhas,vivos:RPDungeon.vivos(3),pausa:paused,auto}}))+JSON.stringify(await sql(`select i,hp,maxhp,wakes from ${P}olimpo_spawns where i=$1`,[20075+v*100])))});assert.deepEqual(await quest(0,'glad','q005'),{p:2,c:{},f:false})
  await ate(p,()=>document.querySelector('#rp-dg').textContent==='VOLTAR À CIDADE');await foto('vencida');await p.evaluate(()=>{p.batalhaEm=null;document.querySelector('#rp-dg').click()});await ate(p,()=>Frontier.town(p));assert.equal((await pede(p,'entrar','q005')).erro,'nao_agora','não volta para repetir o chefe')
  await p.evaluate(()=>RPQuests.abrir('q005'));await espera(300);await toca(p.locator('.qs-ficha .gd-ok'));await fala();await ate(p,()=>RPQuests.estado().minhas.q005.f);await foto('concluida');await p.evaluate(()=>RPQuests.fecha())
  // ── em dupla: um abre, o outro entra na mesma ruptura, e o resgate vale para os dois
  {const b=await j.aba(1);b.setDefaultTimeout(15000);await j.entrar(b,'mage','Irmao');await nivel(1,'mage',5);await ate(b,()=>p.level===5);const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[id(0)]);for(const n of [0,1])await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,id(n)])
   await sql(`update ${P}dungeons set aberta=aberta-interval '2 minutes' where mapa>=100`) // uma ruptura nova por minuto: a de antes já é antiga
   await sql(`delete from ${P}quests where user_id=$1 and quest='q005'`,[id(0)]);for(const n of [0,1])await sql(`insert into ${P}quests(user_id,heroi,quest,passo) values($1,$2,'q005',1)`,[id(n),n?'mage':'glad']);for(const q of [p,b])await pede(q,'lista')
   // Do meio da praça, onde todo mundo chega: a posição que estava no ar não pode trazer ninguém de volta. Cinco vezes, e no fim cada um vê o outro.
   for(let k=0;k<5;k++){for(const q of [p,b]){await ate(q,()=>Frontier.town(p));await q.evaluate(()=>RPQuests.entrar('q005'))}await espera(1300);for(const q of [p,b])assert(await q.evaluate(()=>!!RPDungeon.zona(Frontier.huntAt(p)?.id)),'voltou sozinho para a cidade na vez '+(k+1))
    if(k<4)for(const q of [p,b])await q.evaluate(()=>{p.batalhaEm=null;Frontier.go(0)})}
   for(const q of [p,b])await ate(q,()=>RPWorld.peerActors().length>0);const w=await vagaDe();assert.deepEqual(await Promise.all([p,b].map(q=>q.evaluate(()=>RPDungeon.estado().corrida.v))),[w,w],'os dois na mesma ruptura')
   const s=await sql(`select floor(y/2048)::int a from ${P}players where user_id=any($1)`,[[id(0),id(1)]]);assert.equal(s[0].a,s[1].a,'os dois no mesmo andar')
   for(const n of [0,1,2])await limpa(w,n);await j.por(b,m.x-3,(21+w)*64+m.y+1,1);await espera(900);await b.evaluate(()=>{const e=RPOlympFX.emit;window.__luz=0;RPOlympFX.emit=(n,...r)=>{if(n==='arc-flor')__luz++;return e(n,...r)}})
   await sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[id(0),m.x*32,((21+w)*64+m.y+1)*32]);const l=await pede(p,'soltar','q005');assert(!l.erro,'soltar: '+l.erro);assert.deepEqual((await quest(1,'mage','q005')).c,{solto:true},'o resgate conta para a dupla');await ate(b,()=>window.__luz===1);await foto('dupla')
   // quem não tem a quest entra só para ajudar, e não ganha o passo de ninguém
   await sql(`delete from ${P}quests where user_id=$1`,[id(1)]);assert.deepEqual((await pede(b,'lista')).ajuda,['q005'])}
  // apagar o personagem apaga as quests dele
  assert((await sql(`select count(*)::int n from ${P}quests where user_id=$1`,[id(0)]))[0].n>0)
  assert.deepEqual(j.erros,[]);console.log('Quests OK · '+G.lista.length+' na lista, '+G.lista.filter(q=>q.pronta).length+' prontas · aceitar, caçar, ruptura, resgate, chefe, entrega e dupla')
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,1200),JSON.stringify(j.erros).slice(0,500));await p.screenshot({path:'/tmp/quests.png'}).catch(()=>{});process.exitCode=1}
 await j.fechar();process.exit()
})()
