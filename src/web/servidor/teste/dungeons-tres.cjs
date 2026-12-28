// As três dungeons do dono no servidor: o arquivo é o que sai do gerador, o banco recebe os 12 monstros, cada andar se povoa com os certos, todo espólio
// existe no catálogo e o script de volta deixa o banco como estava.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),gerar=require('../gerar-dungeons-tres.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),D=JSON.parse(arq('../dungeon.json'))
;(async()=>{
 const semDef=t=>t.replace(/^( *\('\w+',\d+,\d+,\d+,(?:true|false),\d+,\d+),\d+,\d+,/gm,'$1,') // a defesa de cada bicho é de defesas.sql, que entra depois (servidor/teste/defesas.cjs)
 assert.equal(semDef(gerar.montar()),semDef(arq('dungeons-tres.sql')),'dungeon.json, quests.json ou catalogo.sql mudou: rode node servidor/gerar-dungeons-tres.cjs')
 const b=await criar(),sql=(q,v)=>b.sql(q,v),caso=t=>console.log('ok · '+t)
 const retrato=async()=>JSON.stringify([await sql(`select pg_get_functiondef('${P}quest_contar(uuid,text,jsonb)'::regprocedure) f`),await sql(`select chave,valor from ${P}cat_config where chave in('dungeons','quests') order by 1`),await sql(`select * from ${P}cat_criaturas order by id`),await sql(`select * from ${P}cat_espolio order by criatura,item`)])
 assert.deepEqual((await sql(`select valor v from ${P}cat_config where chave='dungeons'`))[0].v,D);caso('dungeon.json igual no banco')
 const novos=await sql(`select id,chefe,eco,resist from ${P}cat_criaturas where id=any($1)`,[gerar.IDS]);assert.equal(novos.length,12);assert(novos.every(c=>!c.chefe&&!c.eco&&Object.values(c.resist).every(v=>Math.abs(v)<=80)));caso('os 12 monstros no catálogo')
 const sem=await sql(`select e.criatura,e.item from ${P}cat_espolio e where e.criatura=any($1) and not exists(select from ${P}cat_espolio o where o.item=e.item and o.criatura<>all($1))`,[gerar.IDS]);assert.deepEqual(sem,[],'item que só existe nos monstros novos');caso('o espólio é o que já caía em outros monstros: nenhum item novo')
 for(const [m,M] of Object.entries(D.mapas)){
  assert.equal(M.cenas.length,4);assert.equal(M.faixas.length,4);assert.equal(M.especies.length,4)
  await sql(`insert into ${P}dungeons(vaga,corrida,mapa,janela,dono,saida_x,saida_y,aberta,fecha) values(0,gen_random_uuid(),$1,0,gen_random_uuid(),0,0,now(),now()+interval '30 minutes') on conflict(vaga) do update set mapa=excluded.mapa`,[m])
  await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{visita,chance}','0') where chave='dungeons'`);await sql(`select ${P}dungeon_povoar(0,$1::int,now())`,[m])
  const l=await sql(`select i,kind from ${P}olimpo_spawns where i between 20000 and 20099 order by i`);assert.equal(l.length,D.lugares.length,m)
  for(const {i,kind} of l){const v=i-20000,n=Math.floor(v/25);if(v===75)assert.equal(kind,M.premier);else assert(M.especies[n].includes(kind),m+' vaga '+v+' '+kind)}
  for(let n=0;n<4;n++)assert.deepEqual(new Set(l.filter(q=>q.i-20000!==75&&Math.floor((q.i-20000)/25)===n).map(q=>q.kind)),new Set(M.especies[n]),m+' andar '+n)
 }
 caso('cada andar das cinco entradas se povoa com os monstros dele, e o Premier no fundo')
 await sql(`update ${P}cat_config set valor=$1 where chave='dungeons'`,[JSON.stringify(D)])
 // A quest do 30 pede o Campanário, que abre em Altheon (2) e em Morvane (11): vale nos dois, e não vale na Enseada (4).
 {const u=await b.usuario(),me=u.id;await u.jogo('join',{class_id:'glad',nick:'Prova 30'});await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3})
  await sql(`insert into ${P}quests(user_id,heroi,quest,passo) values($1,'glad','q030',1)`,[me]);assert((await sql(`update ${P}players set x=700,y=$2 where user_id=$1 returning x`,[me,21*2048+300])).length)
  const vence=async(m,chefe)=>{await sql(`update ${P}quests set passo=1,conta='{}' where user_id=$1`,[me]);await sql(`update ${P}dungeons set mapa=$1,fecha=now()+interval '30 minutes' where vaga=0`,[m])
   await sql(`update ${P}olimpo_spawns set kind=$1,wakes=now()+interval '1 day' where i=20075`,[chefe]);return (await sql(`select ${P}quest_contar($1,'glad',$2::jsonb) r`,[me,JSON.stringify([{criatura:chefe,modo:'caca',i:'20075'}])]))[0].r}
  assert(await vence(2,'cp_sineiro'),'Altheon');assert(await vence(11,'cp_sineiro'),'Morvane');assert.equal(await vence(4,'ea_mordran'),null,'a Enseada não é a dungeon dela');caso('a quest do 30 conta nas duas entradas do Campanário, e só nelas')}
 const depois=await retrato();await b.db.exec(arq('dungeons-tres.sql'));await b.db.exec(arq('defesas.sql'))/* sempre por último */;assert.equal(await retrato(),depois,'rodar de novo mudou algo');caso('rodar de novo não muda nada')
 assert(arq('desfazer-dungeons-tres.sql').includes(gerar.volta()),'a volta de quest_contar mudou');await b.db.exec(arq('desfazer-dungeons-tres.sql'));assert.equal((await sql(`select count(*)::int n from ${P}dungeons where mapa<100 and fecha>clock_timestamp()`))[0].n,0);const v=(await sql(`select valor v from ${P}cat_config where chave='dungeons'`))[0].v;assert.equal(v.mapas[2].premier,'w_asterio');assert.deepEqual(v.visita,D.visita)
 assert.equal((await sql(`select count(*)::int n from ${P}cat_criaturas where id=any($1)`,[gerar.IDS]))[0].n,0)
 const usados=[...new Set(Object.values(v.mapas).flatMap(m=>[...m.especies.flat(),m.premier]))];assert.equal((await sql(`select count(*)::int n from ${P}cat_criaturas where id=any($1)`,[usados]))[0].n,usados.length)
 for(const [id,n] of gerar.passos)assert.equal((await sql(`select valor#>>array['lista',$1,'passos',$2,'premier'] v from ${P}cat_config where chave='quests'`,[id,String(n)]))[0].v,v.mapas[id==='q030'?2:4].premier)
 await b.db.exec(arq('dungeons-tres.sql'));await b.db.exec(arq('defesas.sql'))/* sempre por último */;assert.equal(await retrato(),depois);caso('o script de volta traz as cinco antigas, e aplicar outra vez deixa igual')
 await b.fechar()
})().catch(e=>{console.error(e);process.exit(1)})
