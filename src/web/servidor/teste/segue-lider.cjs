// A party segue o líder, no servidor, sem navegador: o que o status da party conta de cada lugar, a entrada atrás do líder em dungeon, quest, ruptura de
// verdade e ruptura de teste, cada recusa (que não pode mudar nada) e o script de volta. As duas telas: segue-lider-tela.cjs.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),G=require('../../rupturas.json'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{const b=await criar({trancar:true}),{sql}=b,caso=t=>console.log('ok · '+t);let contas=0
 const muda=(u,o)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,u.h,JSON.stringify(o)])
 const novo=async(h,level=60)=>{const u=await b.usuario();u.h=h;u.nick='Segue '+(100+ ++contas);await u.jogo('join',{class_id:h,nick:u.nick});await muda(u,{level});await u.jogo('join',{class_id:h,nick:u.nick});u.x=1040;u.y=784;u.lv=level
  u.sync=(e={})=>u.jogo('sync',{class_id:u.h,x:u.x,y:u.y,dir:3,level:u.lv,...e});u.seguir=()=>u.jogo('seguir');u.st=()=>u.rpc('rp_pixel_party',{op:'status',payload:{}});await u.sync();return u}
 const poe=async(u,x,y)=>{u.x=x;u.y=y;await sql(`update ${P}players set x=$2,y=$3,updated_at=clock_timestamp() where user_id=$1`,[u.id,x,y])},casa=u=>poe(u,1040,784),sobe=async(u,lv)=>{await muda(u,{level:lv});u.lv=lv;await u.jogo('join',{class_id:u.h,nick:u.nick});await casa(u);await sql(`update ${P}players set level=$2 where user_id=$1`,[u.id,lv]);await u.sync()}
 const party=async(...l)=>{const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[l[0].id]);for(const u of l)await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,u.id]);return g.id}
 const onde=async u=>{const [r]=await sql(`select x,y,hunt_pvp,team from ${P}players where user_id=$1`,[u.id]);u.x=r.x;u.y=r.y;return r},andar=async u=>Math.floor((await onde(u)).y/2048)
 const foto=async()=>JSON.stringify([await sql(`select vaga,corrida,party,fecha,evento from ${P}dungeons order by vaga`),await sql(`select user_id,heroi,mapa,corrida from ${P}dungeon_visitas order by 1,2,3,janela`),await sql(`select user_id,x,y,hunt_pvp,team from ${P}players order by 1`)])
 const recusa=async(u,erro)=>{const antes=await foto(),r=await u.seguir();assert.equal(r.erro,erro,JSON.stringify(r));assert.equal(await foto(),antes,'a recusa '+erro+' mudou alguma coisa');return r}
 const janela=s=>sql(`create or replace function ${P}ruptura_janela(t timestamptz) returns timestamptz language sql stable set search_path='' as $f$ select ${s==null?'null::timestamptz':`to_timestamp(${Math.round(Date.now()/1000+s)})`} $f$`)
 const dono=(...l)=>sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as $f$ select conta::text=any(array[${l.map(u=>`'${u.id}'`).join(',')}]::text[]) $f$`)
 const limpa=()=>sql(`update ${P}dungeons set fecha=now()-interval '1 second'`)
 await sql(`update ${P}cat_config set valor=valor||'{"chance":100,"abertaMin":30}' where chave='dungeons'`)

 {// o status: cada lugar tem um nome só para quem está junto; o líder não recebe nada; quem está fora do ar não tem lugar
  const a=await novo('glad'),c=await novo('mage'),f=await novo('arch');assert.equal((await f.st()).lugar,undefined);await party(a,c);assert.equal((await a.st()).lugar,undefined,'o líder não segue ninguém')
  let s=await c.st();assert.deepEqual([s.lugar.k,s.eu.k,s.lugar.caiu],['cidade','cidade',false]);await poe(a,112,12*2048-2048*0+144);s=await c.st();assert.deepEqual([s.lugar.t,s.lugar.k,s.lugar.z,s.lugar.pvp,s.eu.k],['hunt','hunt/12',12,false,'cidade'])
  await sql(`update ${P}players set hunt_pvp=true where user_id=$1`,[a.id]);assert.equal((await c.st()).lugar.k,'hunt/12/pvp');await sql(`update ${P}players set hunt_pvp=false where user_id=$1`,[a.id])
  await casa(a);await sql(`update ${P}combate set estado=estado||jsonb_build_object('morte',jsonb_build_object('em',extract(epoch from now()))) where user_id=$1`,[a.id]);assert.equal((await c.st()).lugar.caiu,true)
  await sql(`update ${P}players set updated_at=now()-interval '1 minute' where user_id=$1`,[a.id]);assert.equal((await c.st()).lugar,null);assert.equal((await c.seguir()).erro,'mudou');assert.equal((await f.seguir()).erro,'party');await a.sync();assert.equal((await a.seguir()).erro,'lider');assert.equal((await c.seguir()).erro,'mudou','cidade não se segue por aqui');caso('o status da party diz onde o líder está')}

 {// sala de chefe: com a party ou sozinho
  const a=await novo('glad'),c=await novo('viking');await party(a,c);const [{id:boss}]=await sql(`select id from ${P}cat_criaturas where id='w_gryphon'`);await sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
  const r=await a.jogo('sala',{op:'enter',boss,party:true,v:2});assert(r.run,JSON.stringify(r));let s=await c.st();assert.deepEqual([s.lugar.t,s.lugar.boss,s.lugar.grupo,s.lugar.teste],['sala',boss,true,false]);const q=await c.jogo('sala',{op:'enter',boss,party:true,v:2});assert.equal(q.run,r.run);s=await c.st();assert.equal(s.lugar.k,s.eu.k)
  await a.jogo('sala',{op:'leave',run:r.run});await c.jogo('sala',{op:'leave',run:r.run});await sql(`delete from ${P}boss_rooms`);await a.jogo('sala',{op:'enter',boss,party:false,v:2});assert.equal((await c.st()).lugar.grupo,false);await sql(`delete from ${P}boss_members`);await sql(`delete from ${P}boss_rooms`);caso('sala de chefe: qual, e se é da party')}

 {// dungeon: de longe, no nível de cada um, com a porta aberta, uma vez por herói
  const a=await novo('glad',60),c=await novo('mage',40),n=await novo('monk',20),z=await novo('sam',50),g=await party(a,c,n),[e]=await sql(`select * from ${P}dungeon_entrada(12,now())`),porta=u=>poe(u,e.coluna*32+16,(12*64+(e.faixa===1?8:32))*32+16)
  await porta(a);let r=await a.jogo('dungeon',{acao:'entrar'});assert(r.ok,JSON.stringify(r));const v=r.dungeon.v;assert.equal((await c.st()).lugar.t,'dungeon');await recusa(n,'nivel')
  await sql(`update ${P}players set hunt_pvp=true,team='red',last_hit=now() where user_id=$1`,[c.id]);await poe(c,112,14*2048+144);await recusa(c,'batalha');await sql(`update ${P}players set last_hit=now()-interval '1 minute' where user_id=$1`,[c.id])
  r=await c.seguir();assert(r.ok,JSON.stringify(r));assert.deepEqual([r.tipo,r.dungeon.v,r.dungeon.nv],['dungeon',v,60]);assert.equal(await andar(c),21+v);assert.equal((await onde(c)).hunt_pvp,false,'veio de outro mapa: sai no mapa normal');await c.sync();const s=await c.st();assert.equal(s.lugar.k,s.eu.k)
  assert.equal(await sql(`select count(*)::int n from ${P}dungeons where fecha>now()`).then(l=>l[0].n),1,'nenhuma dungeon a mais')
  // quem não é da party não entra; quem entra na party depois, sim
  assert.equal((await z.seguir()).erro,'party');await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g,z.id]);await sql(`update ${P}dungeons set party=null where vaga=$1`,[v]);r=await z.seguir();assert.equal(r.dungeon?.v,v,JSON.stringify(r));assert.equal((await sql(`select party from ${P}dungeons where vaga=$1`,[v]))[0].party,g)
  // o Premier caiu: ninguém chega só para o baú
  await sql(`delete from ${P}party_members where user_id=$1`,[n.id]);await sobe(n,45);await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g,n.id])
  await sql(`update ${P}olimpo_spawns set wakes=now()+interval '1 day' where i=$1`,[20075+v*100]);await a.sync();await recusa(n,'acabou');await sql(`update ${P}olimpo_spawns set wakes=null where i=$1`,[20075+v*100])
  // já foi com este herói nesta entrada: a regra é a da porta
  await sql(`insert into ${P}dungeon_visitas(user_id,heroi,mapa,janela,corrida) select $1,$2,12,janela,gen_random_uuid() from ${P}dungeons where vaga=$3`,[n.id,n.h,v]);await recusa(n,'ja_foi')
  await limpa();caso('dungeon: nível 30, PvP, party, depois do Premier e quem chega depois')}

 {// ruptura de teste: o caso dele. As duas contas são de teste e cada uma abre a sua
  await janela(null);const a=await novo('dwarf',15),c=await novo('clerig',18),m=await novo('arch',5);await party(a,c,m);await dono(a,c)
  let ra=await a.jogo('ruptura',{acao:'testar',mundo:'gosma',direto:true}),rc=await c.jogo('ruptura',{acao:'testar',mundo:'gosma',direto:true});assert.notEqual(ra.dungeon.v,rc.dungeon.v,'cada um na sua: é o defeito que ele viu');for(const u of [a,c]){await onde(u);await u.sync()}
  let s=await c.st();assert.deepEqual([s.lugar.t,s.lugar.teste,s.eu.teste],['ruptura',true,true]);assert.notEqual(s.lugar.k,s.eu.k);let r=await c.seguir();assert(r.ok,JSON.stringify(r));assert.equal(r.dungeon.v,ra.dungeon.v);assert.equal(r.tipo,'ruptura');await onde(c);await c.sync();s=await c.st();assert.equal(s.lugar.k,s.eu.k)
  // o terceiro não é conta de teste, está numa caçada longe e é nível 5
  await poe(m,112,14*2048+144);r=await m.seguir();assert.equal(r.dungeon?.v,ra.dungeon.v,JSON.stringify(r))
  // o líder abre outra, e o amigo tinha aberto uma mais nova: vale a do líder
  rc=await c.jogo('ruptura',{acao:'testar',mundo:'mar',direto:true});ra=await a.jogo('ruptura',{acao:'testar',mundo:'luas',direto:true});rc=await c.jogo('ruptura',{acao:'testar',mundo:'sol',direto:true});for(const u of [a,c]){await onde(u);await u.sync()}
  r=await m.seguir();assert.equal(r.dungeon?.v,ra.dungeon.v,JSON.stringify(r));assert.equal(r.dungeon.mapa,G.mundos.luas.mapa);assert.equal((await sql(`select count(*)::int n from ${P}dungeons where evento ? 'teste' and fecha>now() and dono=$1`,[c.id]))[0].n,1,'a do amigo continua aberta e com a hora certa')
  const [h]=await sql(`select extract(epoch from fecha-now())/60 m from ${P}dungeons where vaga=$1`,[rc.dungeon.v]);assert(h.m>20&&h.m<=25,'hora da outra: '+h.m);await limpa();caso('ruptura de teste: quem abriu a sua vai para a do líder, e quem não é conta de teste também')}

 {// ruptura de verdade: nível, uma por conta, lotação, começo, espera depois de cair, e sempre a do líder
  await janela(5*60);const a=await novo('glad'),c=await novo('mage'),n=await novo('arch',29);await party(a,c,n);let r=await a.jogo('ruptura',{acao:'entrar'});assert(r.ok,JSON.stringify(r));const v=r.dungeon.v;await onde(a);await a.sync();await recusa(n,'nivel');await poe(c,112,14*2048+144);r=await c.seguir();assert.equal(r.dungeon?.v,v,JSON.stringify(r))
  // caiu: 20 s de espera, e volta
  await casa(c);await sql(`update ${P}combate set estado=estado||jsonb_build_object('morte',jsonb_build_object('em',extract(epoch from now()))) where user_id=$1`,[c.id]);const e=await recusa(c,'espere');assert(e.seg>15);await sql(`update ${P}combate set estado=estado-'morte' where user_id=$1`,[c.id]);assert.equal((await c.seguir()).dungeon?.v,v)
  // cheia: 10 no andar do líder. E um grupo mais cheio não rouba a vez do líder
  const l=[];for(let k=0;k<8;k++){const u=await novo('viking');const q=await u.jogo('ruptura',{acao:'entrar'});assert.equal(q.dungeon.v,v);l.push(u)}for(const u of [a,c,...l]){await onde(u);await u.sync()}
  await sobe(n,40);await recusa(n,'cheia');await l[0].jogo('dungeon',{acao:'sair'});r=await n.seguir();assert.equal(r.dungeon?.v,v,JSON.stringify(r))
  // já tem lugar em outra sala desta abertura
  const x=await novo('sam');const q=await x.jogo('ruptura',{acao:'entrar'});assert.notEqual(q.dungeon.v,v);const [g]=await sql(`select party_id from ${P}party_members where user_id=$1`,[a.id]);await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.party_id,x.id]);await onde(x);await x.sync();await recusa(x,'outra_sala')
  // depois do começo, só quem já estava
  await l[1].jogo('dungeon',{acao:'sair'});await limpa();await janela(-6*60);await sql(`update ${P}dungeons set fecha=now()+interval '10 minutes',janela=floor(extract(epoch from ${P}ruptura_janela(now()))) where vaga=$1`,[v]);const y=await novo('dwarf');await sql(`delete from ${P}party_members where user_id=$1`,[x.id]);await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.party_id,y.id]);await a.sync();await recusa(y,'comecou')
  await limpa();await janela(null);caso('ruptura de verdade: nível, espera, lotação, outra sala e começo valem como na praça')}

 {// quest: entra para ajudar, mesmo com a própria aberta
  const quests=(await sql(`select valor v from ${P}cat_config where chave='quests'`))[0].v,[mapa,m]=Object.entries(quests.mapas).find(([k,x])=>quests.lista[x.quest].pronta),id=m.quest,k=quests.lista[id].passos.findIndex(s=>s.t==='ruptura');const a=await novo('glad'),c=await novo('mage');await party(a,c)
  for(const u of [a,c])await sql(`insert into ${P}quests(user_id,heroi,quest,passo) values($1,$2,$3,$4)`,[u.id,u.h,id,k]);let r=await a.jogo('quest',{acao:'entrar',quest:id});assert(r.ok,JSON.stringify(r));const v=r.dungeon.v;await onde(a);await a.sync()
  let s=await c.st();assert.deepEqual([s.lugar.t,String(s.lugar.mapa)],['quest',mapa]);await poe(c,112,14*2048+144);r=await c.seguir();assert.equal(r.dungeon?.v,v,JSON.stringify(r));assert.equal(r.tipo,'quest');assert(r.quests)
  await limpa();const d=await novo('sam'),f=await novo('monk');await party(d,f);for(const u of [d,f])await sql(`insert into ${P}quests(user_id,heroi,quest,passo) values($1,$2,$3,$4)`,[u.id,u.h,id,k]);const q=await f.jogo('quest',{acao:'entrar',quest:id});await sql(`update ${P}dungeons set party=null where vaga=$1`,[q.dungeon.v]);await casa(f)
  r=await d.jogo('quest',{acao:'entrar',quest:id});assert.notEqual(r.dungeon.v,q.dungeon.v);await onde(d);await d.sync();const z=await f.seguir();assert.equal(z.dungeon?.v,r.dungeon.v,JSON.stringify(z));await limpa();caso('quest: vai com o líder, de qualquer lugar, e larga a que tinha aberto sozinho')}

 {// a volta deixa as funções como eram; aplicar de novo não muda nada
  for(const f of ['pets-trinta','farm-offline','filtro-de-itens'])await b.db.exec(arq('desfazer-'+f+'.sql'));await b.db.exec(arq('desfazer-defesas.sql'));await b.db.exec(arq('desfazer-xp-do-55.sql'));await b.db.exec(arq('desfazer-hunts-60-a-100.sql'));await b.db.exec(arq('desfazer-runas.sql'));await b.db.exec(arq('desfazer-hunts-party.sql'));await b.db.exec(arq('desfazer-caderno.sql'));await b.db.exec(arq('desfazer-sem-host.sql'));await b.db.exec(arq('desfazer-bau-premier.sql'));await b.db.exec(arq('desfazer-dungeon-raridade.sql'));await b.db.exec(arq('desfazer-chat.sql'));await b.db.exec(arq('desfazer-menos-peso.sql'));await b.db.exec(arq('desfazer-dev-dungeon.sql')) // veio depois e se apoia nesta
  const defs=async()=>JSON.stringify(await sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)) m from pg_proc p where p.pronamespace in('rp_pixel_private'::regnamespace,'public'::regnamespace) and p.prokind='f' order by 1`)),d1=await defs();await b.db.exec(arq('segue-lider.sql'));assert.equal(await defs(),d1);await b.db.exec(arq('desfazer-segue-lider.sql'));const d0=await defs();assert(!d0.includes('lugar_de')&&!d0.includes('seguir_lider'))
  const {criar:cria,ULTIMOS}=require('./banco.cjs'),o=await cria({trancar:true,ordem:ULTIMOS.filter(x=>!['pets-trinta','farm-offline','filtro-de-itens'].includes(x)&&x!=='segue-lider'&&x!=='caderno'&&x!=='runas'&&x!=='hunts-60-a-100'&&x!=='hunts-party'&&x!=='sem-host'&&x!=='dev-dungeon'&&x!=='dungeon-raridade'&&x!=='bau-premier'&&x!=='menos-peso'&&x!=='chat')}),dz=JSON.stringify(await o.sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)) m from pg_proc p where p.pronamespace in('rp_pixel_private'::regnamespace,'public'::regnamespace) and p.prokind='f' and p.proname not in('ruptura_janela','conta_dev') order by 1`));await o.fechar()
  assert.equal(JSON.stringify(JSON.parse(d0).filter(x=>!/ruptura_janela|conta_dev/.test(x.n))),dz,'a volta não deixou o banco como antes');await b.db.exec(arq('desfazer-segue-lider.sql'));await b.db.exec(arq('segue-lider.sql'));assert.equal(await defs(),d1);caso('aplicar de novo não muda nada, e a volta deixa tudo como estava')}
 await b.fechar();process.exit(0)
})().catch(e=>{console.error(e.message,e.where||'',e.stack);process.exit(1)})
