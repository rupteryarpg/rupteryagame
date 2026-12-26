// Itens Primitivos no servidor: só o T-Rex Rubro da Ruptura Ativa solta as oito peças e o espólio dele, na chance de primitivos.json; a peça cai com
// três encaixes, tem afixo, forja, cabe no herói certo e vale o que diz; mochila cheia não perde nada; e o script de volta.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),gerar=require('../gerar-primitivos.cjs'),G=gerar.G,P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{
 assert.equal(gerar.montar(arq('primitivos.sql')),arq('primitivos.sql'),'primitivos.json e primitivos.sql diferentes: rode node servidor/gerar-primitivos.cjs')
 const b=await criar({trancar:true}),sql=(q,v)=>b.sql(q,v),caso=t=>console.log('ok · '+t),IDS=Object.keys(G.itens),SAQUE=Object.keys(G.espolio),NOVOS=[...IDS,...SAQUE];let contas=0
 const base=x=>(Array.isArray(x)?x[0]:x)
 // n vitórias sobre `criatura`; devolve quantas vezes cada item novo saiu, e a soma do ouro trocado
 const vence=async(criatura,n,{modo='sala',area=-1,grau=0,nivel=75,nivelEco=75,ficha={espacos:99,mp:10},bag=[]}={})=>{
  const r=await sql(`select i.v id,count(*)::int n from generate_series(1,${n}) g cross join lateral (select premio from ${P}premiar(jsonb_build_object('level',${nivel},'xp',0,'gold',0,'kills',g*5+1,'pots',0,'bag',$1::jsonb,'equipment','{}'::jsonb),'{}'::jsonb,'glad',$2::jsonb,'${criatura}',${area},${grau},1,false,'${modo}',${nivelEco})) x
   cross join lateral jsonb_array_elements_text((x.premio->'itens')||(x.premio->'perdidos')||(x.premio->'depot')) i(v) where i.v=any($3) group by 1`,[JSON.stringify(bag),JSON.stringify(ficha),NOVOS]);return Object.fromEntries(r.map(x=>[x.id,x.n]))}
 const cat=new Map((await sql(`select * from ${P}cat_itens where id=any($1)`,[NOVOS])).map(i=>[i.id,i]))

 {for(const [id,i] of Object.entries(G.itens)){const c=cat.get(id);assert.deepEqual([c.slot,c.classes,c.raridade,c.nivel,c.fonte,+c.chance,+c.venda,c.loja],[i.slot,i.classes,G.raridade,75,'d_rex',G.chance,G.venda,null],id)}
  for(const [id,e] of Object.entries(G.espolio)){const c=cat.get(id);assert.deepEqual([c.slot,c.fonte,+c.venda],[null,null,e.venda],id)}
  assert.deepEqual(new Set(IDS.flatMap(id=>G.itens[id].classes)),new Set(['glad','arch','viking','dwarf','monk','mage','pyro','clerig']));caso('uma peça para cada um dos oito heróis, fora da loja')}

 {const N=6000,c=await vence('d_rex',N);for(const [id,e] of Object.entries(G.espolio)){const q=(c[id]||0)/N,d=4*Math.sqrt(e.chance*(1-e.chance)/N);assert(Math.abs(q-e.chance)<d,id+' '+q)}
  const pecas=IDS.reduce((a,id)=>a+(c[id]||0),0),esp=N*G.chance*IDS.length;assert(Math.abs(pecas-esp)<4*Math.sqrt(esp),'peças '+pecas+' de '+esp)
  const comum=[...SAQUE].sort((a,b)=>(c[b]||0)-(c[a]||0))[0];assert.equal(comum,'dente-de-t-rex');assert.equal(G.espolio[comum].venda,10000);caso(`T-Rex: Dente ${(c['dente-de-t-rex']/N*100).toFixed(1)}%, Couraça ${(c['couraca-de-t-rex']/N*100).toFixed(1)}%, Troféu ${(c['trofeu-do-t-rex']/N*100).toFixed(1)}%, ${pecas} Primitivos em ${N} vitórias`)}

 {// ninguém mais solta: com a chance no máximo, os outros chefes da ruptura, os de sala, os Ecos, a dungeon e a caçada seguem sem Primitivo
  await sql(`update ${P}cat_itens set chance=1 where id=any($1)`,[IDS]);assert.equal(Object.keys(await vence('d_rex',2)).filter(id=>IDS.includes(id)).length,8)
  const criaturas=(await sql(`select id,chefe,eco from ${P}cat_criaturas where id<>'d_rex'`));let n=0
  for(const {id,chefe,eco} of criaturas){for(const [o,q] of [[{modo:'caca',area:0,grau:4},25],...(chefe?[[{modo:'sala'},60],[{modo:'caca',area:21,grau:4},40]]:[]),...(eco?[[{modo:'eco'},40]]:[])]){const r=await vence(id,q,{...o,nivel:200,nivelEco:200});assert.deepEqual(r,{},id+' '+JSON.stringify(o));n++}}
  await sql(`update ${P}cat_itens set chance=$2 where id=any($1)`,[IDS,G.chance])
  assert.equal((await sql(`select count(*)::int n from ${P}cat_espolio where item=any($1) and criatura<>'d_rex'`,[NOVOS]))[0].n,0);caso(`só o T-Rex: ${criaturas.length} outras criaturas em ${n} situações, nenhuma soltou`)}

 {// o exemplar: três encaixes sempre, e o afixo dele
  const r=await sql(`select ${P}joia_slots(6) n from generate_series(1,400)`);assert(r.every(x=>x.n===3));const m=await sql(`select avg(${P}joia_slots(5))::float n from generate_series(1,4000)`);assert(m[0].n>1.25&&m[0].n<1.6,'Mítico '+m[0].n)
  const c=(await sql(`select ${P}guardar('{"bag":[],"starKeys":{},"joias":{}}','garra-do-rex-rubro') c`))[0].c;assert.equal(base(c.bag[0]),'garra-do-rex-rubro');const j=Object.values(c.joias)[0];assert.equal((j.s??j.slots??j.g)?.length??j.n??j.s,3,JSON.stringify(j))
  const mapa=(await sql(`select ${P}afixos_mapa() m`))[0].m;for(const [id,a] of Object.entries(gerar.afixos()))assert.deepEqual(mapa[id],a,id);caso('cai sempre com três encaixes e com os afixos dele; Mítico não mudou')}

 {// mochila cheia: o espólio vira ouro e a peça vai para o depot (bolsa trancada), sem se perder
  await sql(`update ${P}cat_itens set chance=1 where id='garra-do-rex-rubro'`);await sql(`update ${P}cat_espolio set chance=1 where criatura='d_rex'`)
  const u=await b.usuario();await u.jogo('join',{class_id:'viking',nick:'Primitivo 1'})
  const lixo=(await sql(`select id from ${P}cat_itens where slot='chest' and fonte is null and kit and id=base limit 1`))[0].id
  const [r]=await b.como(u,`select premio p,c from ${P}premiar($1::jsonb,'{}','viking','{"espacos":20,"mp":10}','d_rex',-1,0,1,false,'sala',75)`,[JSON.stringify({level:75,xp:0,gold:0,kills:1,pots:0,bag:Array(23).fill(lixo),equipment:{}})])
  assert(r.p.depot.includes('garra-do-rex-rubro'),JSON.stringify(r.p));for(const id of SAQUE)assert(r.p.perdidos.includes(id));assert.equal(r.p.troca,135000);assert.equal(+r.c.gold,135000+r.p.ouro)
  await sql(`update ${P}cat_itens set chance=$1 where id='garra-do-rex-rubro'`,[G.chance]);for(const [id,e] of Object.entries(G.espolio))await sql(`update ${P}cat_espolio set chance=$2 where criatura='d_rex' and item=$1`,[id,e.chance]);caso('mochila cheia: peça no depot, Dente, Couraça e Troféu viram 135.000 de ouro')}

 {// veste, só no herói certo e a partir do 75; forja e vende
  const muda=(u,h,o)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,JSON.stringify(o)]),eu=async(u,h)=>(await sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,h]))[0].c
  for(const [id,i] of Object.entries(G.itens)){const h=i.classes[0],outro=h==='glad'?'viking':'glad'
   for(const [heroi,nivel,vale] of [[h,75,true],[h,74,false],[outro,200,false]]){const u=await b.usuario(),nick='Primi '+(100+ ++contas);await u.jogo('join',{class_id:heroi,nick});await muda(u,heroi,{level:nivel,bag:[id],equipment:{},starKeys:{},joias:{}});await u.jogo('join',{class_id:heroi,nick})
    await sql(`update ${P}combate set estado=estado||'{"luta":0}' where user_id=$1`,[u.id]);const r=await u.jogo('equipar',{posicao:0,item:id,slot:i.slot}).catch(e=>({erro:e.message}));const e=(await eu(u,heroi)).equipment?.[i.slot]
    assert.equal(base(e||'')===id,vale,`${id} em ${heroi} ${nivel}: ${JSON.stringify(r).slice(0,200)}`)
    if(vale&&id==='garra-do-rex-rubro'){await muda(u,heroi,{bag:[id,...SAQUE],gold:0,equipment:{},starKeys:{},joias:{}});await u.jogo('sync',{class_id:heroi,x:1040,y:784,dir:3});const v=await u.jogo('vender_lote',{pecas:[id,...SAQUE].map((x,n)=>[n,x])});assert(v.ok,JSON.stringify(v).slice(0,200));assert.equal(+(await eu(u,heroi)).gold,G.venda+135000)}}}
  const f=await sql(`select id,forja,forja_custo from ${P}cat_itens where base='garra-do-rex-rubro' order by length(id),id`);assert.equal(f.length,11);assert.equal(f[0].forja,'garra-do-rex-rubro~1');assert.equal(+f[0].forja_custo,(10+750)*4);assert.equal(f[10].forja,null);caso('cada peça só entra no herói dela e a partir do 75; forja até +10 e vende pelo preço')}

 {// o troféu é um item: da mochila para a parede da casa, e de volta. Um por casa
  const T='trofeu-do-t-rex',u=await b.usuario();await u.jogo('join',{class_id:'viking',nick:'Trofeu 1'})
  const poe=bag=>sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,viking}',(data->'characters'->'viking')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify({bag,gold:0})])
  const casa=(acao,o={})=>u.jogo('casa',{acao,...o}),eu=async()=>(await sql(`select data->'characters'->'viking' c from ${P}world_accounts where user_id=$1`,[u.id]))[0].c
  await poe([]);assert.equal((await casa('montar',{item:T})).erro,'sem_trofeu');assert.equal((await casa('tirar',{item:T})).erro,'trofeu_falta')
  await assert.rejects(()=>casa('montar',{item:'dente-de-t-rex'}),/invalid_operation/);await assert.rejects(()=>casa('montar',{}),/invalid_operation/);await assert.rejects(()=>casa('tirar',{item:'w_dragon'}),/invalid_operation/)
  await poe([T,'dente-de-t-rex',T]);let r=await casa('montar',{item:T});assert(r.ok,JSON.stringify(r));assert(r.casa.trofeus.d_rex);assert.deepEqual(r.casa.parede,['d_rex',null,null]);assert.deepEqual((await eu()).bag.sort(),['dente-de-t-rex',T])
  assert.equal((await casa('montar',{item:T})).erro,'trofeu_feito');assert.equal((await eu()).bag.length,2)
  r=await casa('trofeu',{posicao:2,chefe:'d_rex'});assert.deepEqual(r.casa.parede,[null,null,'d_rex']);r=await casa('trofeu',{posicao:2});assert.deepEqual(r.casa.parede,[null,null,null]);assert(r.casa.trofeus.d_rex)
  await casa('trofeu',{posicao:1,chefe:'d_rex'});r=await casa('tirar',{item:T});assert(r.ok,JSON.stringify(r));assert.deepEqual(r.casa.parede,[null,null,null]);assert(!r.casa.trofeus.d_rex);assert.equal((await eu()).bag.filter(x=>x===T).length,2);assert.equal((await casa('tirar',{item:T})).erro,'trofeu_falta')
  // parede cheia: entra guardado. Mochila cheia: não sai
  await sql(`update ${P}casas set trofeus='{"w_gryphon":1,"w_dragon":1,"w_demon":1}',parede='["w_gryphon","w_dragon","w_demon"]' where user_id=$1`,[u.id])
  r=await casa('montar',{item:T});assert(r.ok);assert.deepEqual(r.casa.parede,['w_gryphon','w_dragon','w_demon']);assert.equal(Object.keys(r.casa.trofeus).length,4)
  const lixo=(await sql(`select id from ${P}cat_itens where slot='chest' and fonte is null and kit and id=base limit 1`))[0].id;await poe(Array(60).fill(lixo));assert.equal((await casa('tirar',{item:T})).erro,'cheia');assert((await casa('estado')).casa.trofeus.d_rex)
  // a obra e os móveis continuam gravando igual, sem mexer no troféu
  r=await casa('por',{lugar:'tapete'});assert(r.ok&&r.casa.trofeus.d_rex);assert.equal((r=await casa('obra')).erro,'sem_material')
  caso('troféu: vai da mochila para a parede da casa e volta, um por casa, sem se perder')}

 {// aplicar de novo não muda nada; a volta tira a queda e deixa as peças de quem ganhou
  const foto=async()=>JSON.stringify(await sql(`select (select md5(string_agg(t::text,'|' order by id)) from ${P}cat_itens t) i,(select md5(prosrc) from pg_proc where oid='rp_pixel_private.casa_command(jsonb)'::regprocedure) cc,(select valor from ${P}cat_config where chave='casa') cv,(select md5(string_agg(t::text,'|' order by criatura,item)) from ${P}cat_espolio t) e,(select md5(string_agg(t::text,'|' order by chave)) from ${P}cat_config t) c,md5(pg_get_functiondef('${P}joia_slots(int)'::regprocedure)) j,md5(${P}afixos_mapa()::text) a`)),antes=await foto()
  await b.db.exec(arq('primitivos.sql'));assert.equal(await foto(),antes)
  await b.db.exec(arq('desfazer-primitivos.sql'));assert.deepEqual(await vence('d_rex',300),{});assert.equal((await sql(`select count(*)::int n from ${P}cat_itens where id=any($1)`,[NOVOS]))[0].n,11)
  await b.db.exec(arq('primitivos.sql'));assert.equal(await foto(),antes);caso('aplicar de novo não muda nada, e a volta só tira a queda')}
 await b.fechar();console.log('OK primitivos: exclusivos do T-Rex, na chance certa, com encaixe, afixo, forja e volta')
 process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
