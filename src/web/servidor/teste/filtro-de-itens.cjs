// Filtro item por item na caçada, só VIP (servidor/filtro-de-itens.sql), no servidor de verdade: quem não é VIP não grava nem deixa nada; o VIP deixa só o que
// marcou, sem mudar o sorteio; Lendário, Mítico, pet, chefe, Eco e baú nunca ficam; quest de juntar conta o deixado; a volta deixa o servidor como era.
//   node servidor/teste/filtro-de-itens.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',J=JSON.stringify,ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),caso=t=>console.log('ok · '+t)
const FUNCOES=['premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)','jogo_command(text,jsonb)','quest_contar(uuid,text,jsonb)','excluir_personagem(uuid,text)']
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL,trancar:true}),{sql}=b,um=async(q,v)=>(await sql(q,v))[0]
 const nova=async nick=>{const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick});await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:150});return u}
 const u=await nova('Filtra Tudo'),v=await nova('Sem Vip')
 const vip=(quem,sim)=>sql(sim?`select ${P}vip_dar($1,1,'teste')`:`select ${P}vip_tirar($1)`,[quem.id])
 const ver=(x=u)=>x.jogo('filtro',{acao:'ver'}),grava=(deixa,x=u)=>x.jogo('filtro',{acao:'gravar',deixa}),guardado=async(x=u,h='glad')=>(await um(`select deixa from ${P}filtros where user_id=$1 and heroi=$2`,[x.id,h]))?.deixa
 const PODE=(await sql(`select id from ${P}cat_itens t where t.slot is null and t.id in(select item from ${P}cat_espolio) and raridade<=3 union select id from ${P}cat_itens where id in('ferro-ritual','aco-estelar','selo-comum','selo-incomum','selo-raro','selo-arcano','pedra-da-guarda') or id like 'joia-%-1' or id like 'joia-%-2' or id like 'joia-%-3' or slot is not null and kit and base=id and fonte is null and not premium and raridade<=3 and not eco order by 1`)).map(x=>x.id)

 // 1. Quem não é VIP
 let r=await ver();assert.deepEqual([r.vip,r.deixa],[false,[]]);r=await grava(['ferro-ritual']);assert.equal(r.erro,'so_vip');assert.equal(await guardado(),undefined);caso('sem VIP: vê a janela, não grava')

 // 2. O VIP grava; o que não pode ser deixado sai da lista, e pedido torto não apaga nada
 await vip(u,true);const sempre=(await sql(`select id from ${P}cat_itens where raridade>=4 or fonte is not null or eco or premium or eco_de is not null or id like 'pet-%' or grupo='Consumíveis' union select * from (select id from ${P}cat_itens where base<>id limit 200) q`)).map(x=>x.id).slice(0,1500);assert(sempre.length>200)
 r=await grava(['selo-comum','ferro-ritual','ferro-ritual','nao-existe',...sempre]);assert.deepEqual([r.ok,r.vip,r.deixa],[true,true,['ferro-ritual','selo-comum']]);assert.deepEqual(await guardado(),['ferro-ritual','selo-comum']);assert.deepEqual((await ver()).deixa,['ferro-ritual','selo-comum'])
 for(const torto of ['tudo',null,{},5,Array(2001).fill('a')])assert.equal((await grava(torto)).erro,'mudou',J(torto)?.slice(0,20));r=await grava([null,3,['x'],{a:1}]);assert.deepEqual(r.deixa,[]);r=await grava(PODE);assert.deepEqual([...r.deixa].sort(),[...PODE].sort(),'tudo o que cai na caçada até Épico pode ser marcado');assert.equal((await u.jogo('filtro',{})).erro,'mudou')
 assert.deepEqual((await ver(v)).deixa,[],'a lista de um não aparece no outro');caso(`VIP: grava a lista inteira (${PODE.length} itens possíveis), sem ${sempre.length} que sempre entram`)

 // 3. O sorteio é o mesmo: com a mesma semente, o que entra mais o que fica é o que cairia sem filtro. Ouro e XP não mudam.
 const base={level:70,xp:0,gold:0,pots:0,bag:[],equipment:{},starKeys:{equipment:{},bag:{}},joias:{}}
 const mata=async(quem,o)=>(await b.como(quem,`select q.premio p,jsonb_array_length(q.c->'bag') bag,(q.c->>'gold')::bigint ouro from generate_series(1,$1::int) g cross join lateral (select setseed((g%10000)/10000.0+$8::float8)) s cross join lateral ${P}premiar(($2::jsonb||jsonb_build_object('kills',g)),'{}'::jsonb,'glad',jsonb_build_object('espacos',$9::int,'mp',100)||$7::jsonb,$3,$4,$5,1,false,$6,$10) q`,[o.n||2000,J(base),o.bicho,o.area,o.grau||0,o.modo||'caca',J(o.f||{}),0,o.espacos??90,o.nivel??null]))
 const area=async k=>(await um(`select id from ${P}cat_areas where chave=$1`,[k])).id,conta=l=>l.reduce((a,x)=>a.set(x,(a.get(x)||0)+1),new Map()),igual=(a,b,t)=>assert.deepEqual([...conta(a)].sort(),[...conta(b)].sort(),t)
 const HUNTS=[['hammer','atrio',0],['hammer','atrio',2],['ar_atlas','arquivo',4]],peca=new Set((await sql(`select id from ${P}cat_itens where slot is not null`)).map(x=>x.id)),raro=new Set((await sql(`select id from ${P}cat_itens where raridade>=4 or id like 'pet-%'`)).map(x=>x.id))
 let caiu=0,ficou=0;const tipos=new Set()
 for(const [bicho,k,grau] of HUNTS){
  const o={bicho,area:await area(k),grau};await grava([]);const sem=await mata(u,o);await grava(PODE);const com=await mata(u,o)
  sem.forEach((s,n)=>{const c=com[n],antes=s.p.itens,fica=c.p.deixados||[];caiu+=antes.length;ficou+=fica.length;fica.forEach(x=>tipos.add(peca.has(x)?'peça':x.replace(/-.*/,'')))
   assert.equal(s.p.deixados,undefined,'sem lista, a resposta é a de sempre');assert.equal(c.bag,c.p.itens.length);assert(c.p.itens.every(x=>raro.has(x)),'só entra o que nunca fica: '+c.p.itens);assert.deepEqual([c.p.xp,c.p.ouro,c.ouro,c.p.troca],[s.p.xp,s.p.ouro,s.ouro,0],'ouro e XP iguais')
   // Guardar uma peça sorteia as linhas dela; o que é sorteado depois (jóia e pet) sai diferente. Até ela, é item por item.
   const corte=antes.findIndex(x=>peca.has(x));if(corte<0)igual([...c.p.itens,...fica],antes,bicho);else igual(fica.slice(0,corte+1),antes.slice(0,corte+1),bicho)})}
 assert(ficou>2500&&ficou<=caiu+200);for(const t of ['peça','joia','selo','ferro','aco'])assert(tipos.has(t),'nenhum '+t+' ficou no chão');caso(`${ficou} itens deixados no chão, com o mesmo sorteio, ouro e XP`)
 // Só um marcado: os outros entram.
 await grava(['ferro-ritual']);let q=await mata(u,{bicho:'hammer',area:await area('atrio')});assert(q.every(x=>!x.p.itens.includes('ferro-ritual')&&(x.p.deixados||[]).every(i=>i==='ferro-ritual')));assert.equal(q.filter(x=>x.p.deixados).length,400,'um ferro a cada 5 abates');assert(q.some(x=>x.p.itens.length));caso('um item marcado: só ele fica')
 // Mochila cheia: o deixado não vira ouro, não vai ao depot e não aparece como perdido.
 await grava(PODE);q=await mata(u,{bicho:'hammer',area:await area('atrio'),espacos:0});assert(q.every(x=>x.p.troca===0&&!x.p.depot.some(i=>!raro.has(i))&&!x.p.perdidos.length));assert.equal(Number((await um(`select count(*) n from ${P}deposito where user_id=$1 and itens<>'[]'`,[u.id])).n),0);caso('com a mochila cheia, o deixado não vira ouro nem vai para o depot')

 // 4. Dungeon vale; chefe, Eco e sala não
 q=await mata(u,{bicho:'cp_pavio',area:21,grau:4,f:{queda:3},nivel:60});assert(q.some(x=>x.p.deixados));assert(q.every(x=>x.p.itens.every(i=>raro.has(i))))
 q=await mata(u,{bicho:'cp_sineiro',area:21,grau:4,f:{queda:4},nivel:60});assert(q.some(x=>x.p.itens.some(i=>peca.has(i)&&raro.has(i))),'Lendário e Mítico do Premier entram')
 for(const [bicho,modo,nivel] of [['w_dragon','sala',null],['w_dragon','eco',70],['w_dragon','caca',null]]){q=await mata(u,{bicho,area:21,modo,nivel,n:800});assert(q.every(x=>!x.p.deixados),modo);assert(q.some(x=>x.p.itens.length))}
 const bau=async()=>(await b.como(u,`select q.premio p from generate_series(1,60) g cross join lateral ${P}dungeon_bau($1::jsonb||jsonb_build_object('kills',g),'glad','{"espacos":90,"mp":100}',60,1) q`,[J(base)]));assert((await bau()).every(x=>x.p.itens.length&&!x.p.deixados));caso('vale na dungeon; chefe, Eco, sala e baú dão tudo')

 // 5. Pelo caminho do jogo: abate pago no sync, com quest de juntar
 const s=await um(`select i,kind from ${P}olimpo_spawns s where hy/64=19 and i<20000 and exists(select from ${P}cat_espolio e where e.criatura=s.kind) order by i limit 1`),loot=(await um(`select item from ${P}cat_espolio where criatura=$1 order by chance desc limit 1`,[s.kind])).item
 await sql(`update ${P}cat_espolio set chance=1 where criatura=$1 and item=$2`,[s.kind,loot]);const Q=(await um(`select valor v from ${P}cat_config where chave='quests'`)).v,quest=Object.keys(Q.lista).find(k=>Q.lista[k].passos.some(x=>x.t==='juntar')),passo=Q.lista[quest].passos.findIndex(x=>x.t==='juntar')
 await sql(`update ${P}cat_config set valor=jsonb_set(jsonb_set(valor,array['lista',$1,'passos',$2::text,'item'],to_jsonb($3::text)),array['lista',$1,'passos',$2::text,'n'],'50') where chave='quests'`,[quest,passo,loot])
 let ger=50;const paga=async(x,n)=>{for(let k=0;k<n;k++)await sql(`insert into ${P}olimpo_shares(owner_id,hero,spawn,generation,fraction,ts,risk) values($1,'glad',$2,$3,1,clock_timestamp(),false)`,[x.id,s.i,++ger]);return (await x.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:150})).premios}
 for(const x of [u,v])await sql(`insert into ${P}quests(user_id,heroi,quest,passo,conta,aceita) values($1,'glad',$2,$3,'{}',now()) on conflict do nothing`,[x.id,quest,passo])
 const bolsa=async x=>(await um(`select data->'characters'->'glad'->'bag' g from ${P}world_accounts where user_id=$1`,[x.id])).g,juntou=async x=>Number((await um(`select conta->>'n' n from ${P}quests where user_id=$1 and quest=$2`,[x.id,quest])).n)
 await grava([loot]);const p=await paga(u,6),pv=await paga(v,6);assert.equal(p.length,6);assert(p.every(x=>x.deixados?.includes(loot)&&!x.itens.includes(loot)));assert(pv.every(x=>!x.deixados&&x.itens.includes(loot)));assert.equal((await bolsa(u)).filter(x=>x===loot).length,0);assert.equal((await bolsa(v)).filter(x=>x===loot).length,6)
 assert.equal(await juntou(u),6,'a quest conta o que caiu, mesmo deixado');assert.equal(await juntou(v),6);caso('no jogo: o deixado não chega à mochila, e a quest de juntar anda igual')

 // 6. O VIP acabou: pega tudo, a lista espera; voltou, vale de novo
 await vip(u,false);r=await ver();assert.deepEqual([r.vip,r.deixa],[false,[loot]]);assert((await paga(u,2)).every(x=>x.itens.includes(loot)));assert.equal((await grava([])).erro,'so_vip');assert.deepEqual(await guardado(),[loot]);await vip(u,true);assert((await paga(u,2)).every(x=>x.deixados.includes(loot)));caso('sem VIP volta a pegar tudo, e a lista fica guardada')

 // 7. Cada herói tem a sua; resetar e excluir limpam
 await sql(`insert into ${P}filtros(user_id,heroi,deixa) values($1,'mage','{carvao}')`,[u.id]);r=await u.jogo('recomecar',{confirma:'RESETAR'});assert(r.ok,J(r).slice(0,200));assert.equal(await guardado(),undefined);assert.deepEqual(await guardado(u,'mage'),['carvao'],'só a do herói resetado')
 await grava([loot]);await sql(`update ${P}players set last_hit=now()-interval '1 hour',last_hurt=now()-interval '1 hour' where user_id=$1`,[u.id]);await u.jogo('excluir',{class_id:'glad'});assert.equal(await guardado(),undefined);caso('resetar e excluir o herói limpam a lista dele')

 // 8. Ninguém chama por fora
 for(const f of [`filtro_mexe('${v.id}','glad','{}')`,`filtro_deixa('${v.id}','glad')`,`filtro_vip('${v.id}')`,`filtro_pode('{}')`])await assert.rejects(b.db.transaction(async t=>{await t.exec('set local role authenticated');await t.query(`select ${P}${f}`)}),/permission denied/)
 await assert.rejects(b.db.transaction(async t=>{await t.exec('set local role authenticated');await t.query(`select * from ${P}filtros`)}),/permission denied/);caso('a tabela e as funções só respondem ao jogo')

 // 9. Quanto custa: mil abates com a lista cheia contra mil sem lista
 const rel=async x=>{const t=process.hrtime.bigint();await mata(x,{bicho:'hammer',area:19,n:2000});return Number(process.hrtime.bigint()-t)/2e9};await vip(u,true);await sql(`insert into ${P}filtros(user_id,heroi,deixa) values($1,'glad',$2) on conflict(user_id,heroi) do update set deixa=excluded.deixa`,[u.id,PODE]);await rel(v);const semLista=await rel(v),cheia=await rel(u);console.log(`   um abate: ${semLista.toFixed(3)} ms sem lista, ${cheia.toFixed(3)} ms com ${PODE.length} itens na lista`)

 // 10. Ida e volta
 const defs=async x=>Object.fromEntries(await Promise.all(FUNCOES.map(async f=>[f,(await x.sql(`select pg_get_functiondef('${P}${f}'::regprocedure) d`))[0].d])))
 const z=await criar({url:process.env.RP_PG_URL,trancar:true,ordem:ULTIMOS.filter(x=>x!=='filtro-de-itens'&&x!=='pets-trinta')});for(const f of ULTIMOS.slice(ULTIMOS.indexOf('defesas')))if(f!=='filtro-de-itens'&&f!=='pets-trinta')await z.db.exec(ler(f+'.sql'));const nunca=await defs(z);await z.fechar()
 await b.db.exec(ler('desfazer-pets-trinta.sql'));/* entra por último */const com=await defs(b);await b.db.exec(ler('filtro-de-itens.sql'));assert.deepEqual(await defs(b),com);await b.db.exec(ler('desfazer-filtro-de-itens.sql'));await b.db.exec(ler('desfazer-filtro-de-itens.sql'));assert.deepEqual(await defs(b),nunca);await assert.rejects(ver(v),/invalid_operation/);assert((await paga(v,1))[0].itens.includes(loot),'o jogo segue pagando');await b.db.exec(ler('filtro-de-itens.sql'));assert.deepEqual(await defs(b),com);caso('volta: as quatro funções ficam palavra por palavra como antes')
 await b.fechar();console.log('Filtro de itens, servidor: tudo certo');process.exit(0)
})().catch(e=>{console.error('FALHOU:',(e.stack||e.message).slice(0,1500));process.exit(1)})
