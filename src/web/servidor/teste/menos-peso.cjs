// Menos peso por pedido (servidor/menos-peso.sql): tudo tem de sair igual ao banco sem ele, e a volta deixa as funções como eram.
'use strict'
const assert=require('assert'),fs=require('fs'),path=require('path'),{criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),caso=t=>console.log('ok ·',t)
const FUNCOES=`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)||coalesce(p.proacl::text,'')) m from pg_proc p where p.pronamespace in('rp_pixel_private'::regnamespace,'public'::regnamespace) and p.prokind='f' order by 1`
;(async()=>{
 const b=await criar({trancar:true}),{sql}=b,z=await criar({trancar:true,ordem:ULTIMOS.filter(x=>x!=='menos-peso'&&x!=='chat'&&x!=='pets-trinta')})
 const u=await b.usuario(),v=await b.usuario();let k=0
 for(const [q,h] of [[u,'glad'],[v,'mage']]){await q.jogo('join',{class_id:h,nick:'Peso '+'AB'[k++]});q.h=h;q.x=1000;q.y=784;q.sync=(e={})=>q.jogo('sync',{class_id:h,x:q.x,y:q.y,dir:3,...e});await q.sync()}
 const poe=async(q,x,y)=>{q.x=x;q.y=y;await sql(`update ${P}players set x=$2,y=$3,updated_at=clock_timestamp() where user_id=$1`,[q.id,x,y])}

 {// o grau que vai na lista é o de elite_grade, em muitas gerações; na primeira volta, gerações escolhidas para aparecerem os cinco graus
  let n=0;const graus=new Set(),pares=new Set()
  for(const area of [2,4,8,14,20]){await poe(u,1000,area*2048+784);for(let g=1;g<6;g++){await sql(g>1?`update ${P}olimpo_spawns set generation=1+floor(random()*1e8)::bigint where i%100000<20000`:`update ${P}olimpo_spawns s set generation=q.g from (select i,(select g from generate_series(1,4000) g where (hashtextextended((i%100000)::text||'/'||g::text,74297)&2147483647)%10000<(array[20,100,300,800,10000])[i%5+1] limit 1) g from ${P}olimpo_spawns where i%100000<20000 and hy/64=$1) q where q.i=s.i and q.g is not null`,g>1?[]:[area]);const r=await u.sync();for(const m of r.mobs){const [e]=await sql(`select ${P}elite_grade($1,$2) g`,[m[0],m[1]]);assert.equal(m.at(-1),e.g,JSON.stringify(m));graus.add(e.g);pares.add(m[0]+'/'+m[1]);n++}}}
  for(const mapa of [2,900]){// dungeon comum (no grau da raridade, e o chefe em 4: dungeon-raridade.sql) e de quest (lá o grau é sempre 0)
   await sql(`delete from ${P}dungeons`);await sql(`insert into ${P}dungeons(vaga,corrida,mapa,janela,dono,saida_x,saida_y,aberta,fecha) values(0,gen_random_uuid(),$1,1,$2,1000,4880,now(),now()+interval '30 minutes')`,[mapa,u.id]);await sql(`select ${P}dungeon_povoar(0,2,now())`)
   await sql(`insert into ${P}dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel) select $1,$2,mapa,janela,corrida,100 from ${P}dungeons`,[u.id,u.h]);const vistos=new Set()
   for(const [x,y] of [[300,528],[1000,528],[1000,1200],[1700,1500]]){await poe(u,x,21*2048+y);const r=await u.sync();for(const m of r.mobs){const [e]=await sql(`select ${P}elite_grade($1,$2) g`,[m[0],m[1]]);assert.equal(m.at(-1),e.g,JSON.stringify([mapa,m]));vistos.add(e.g);n++}}
   {const [{r}]=await sql(`select raridade r from ${P}dungeons`);assert.deepEqual([...vistos].sort(),mapa===900?[0]:[...new Set([r,4])],JSON.stringify([mapa,r,[...vistos]]))}}
  assert(graus.size===5,'viu '+[...graus]);assert(pares.size>300,'gerações demais repetidas: '+pares.size);await sql(`delete from ${P}dungeons`);await sql(`delete from ${P}dungeon_visitas`);caso('grau de elite igual em '+n+' monstros vistos, '+pares.size+' pares de monstro e geração no mapa aberto')}

 {// as consultas que viraram plpgsql respondem o mesmo que as de antes, lado a lado
  const NOMES=['dungeon_mundo','dungeon_visita','dungeon_teste_porta','ruptura_resumo','quest_solto'],defs=await z.sql(`select proname n,pg_get_functiondef(oid) d from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname=any($1)`,[NOMES]);assert.equal(defs.length,NOMES.length)
  for(const {d,n} of defs)await sql(d.replace(P+n+'(',P+'antes_'+n+'('))
  await sql(`insert into ${P}dungeons(vaga,corrida,mapa,janela,dono,saida_x,saida_y,aberta,fecha,evento) select v,gen_random_uuid(),case when v%4=3 then 900+v else 1+v end,case when v%3=0 then -(v+2) else v end,$1,1000,4880,now(),now()+interval '30 minutes',case v%4 when 1 then '{"h":2,"n":4,"em":12.5,"nt":0}' when 2 then '{"h":6,"n":1,"em":3,"nt":0,"fim":1,"teste":true}' end::jsonb from generate_series(0,11) v`,[u.id])
  await sql(`insert into ${P}olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) select 20075+v*100,coalesce((select x.m->>'premier' from ${P}cat_config c,jsonb_array_elements(c.valor->'visita'->'mundos') with ordinality x(m,o) where c.chave='dungeons' and x.o=v+1),(select kind from ${P}olimpo_spawns limit 1)),1,1,1,86400 from generate_series(0,11) v on conflict(i) do update set kind=excluded.kind,wakes=null`)
  await sql(`insert into ${P}dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel,venceu,bau) select $1,$2,mapa,janela,corrida,100,vaga%2=0,vaga%5=0 from ${P}dungeons`,[u.id,u.h])
  const quests=(await sql(`select valor v from ${P}cat_config where chave='quests'`))[0].v;for(const [q,x] of Object.entries(quests.lista))for(const h of ['glad','mage'])await sql(`insert into ${P}quests(user_id,heroi,quest,passo) values($1,$2,$3,$4) on conflict do nothing`,[u.id,h,q,h==='glad'?Math.max(0,x.passos.findIndex(s=>s.t==='ruptura')):9])
  const igual=async(q,p)=>{const r=await sql(`select count(*)::int n,count(*) filter(where a is distinct from b)::int d,count(a)::int cheios from (${q}) q`,p);assert.equal(r[0].d,0,q);assert(r[0].n>5&&r[0].cheios>0,JSON.stringify(r[0]));return r[0].n};let n=0
  n+=await igual(`select ${P}dungeon_mundo(m,j) b,${P}antes_dungeon_mundo(m,j) a from generate_series(1,20) m,(select generate_series(-1200,1200) j union all select null) j`)
  n+=await igual(`select ${P}dungeon_visita(v) b,${P}antes_dungeon_visita(v) a from generate_series(0,14) v`)
  n+=await igual(`select ${P}dungeon_teste_porta(q,m,now()+t) b,${P}antes_dungeon_teste_porta(q,m,now()+t) a from generate_series(0,5) m,unnest(array[$1,$2]::uuid[]) q,unnest(array['0','1 hour']::interval[]) t`,[u.id,v.id])
  n+=await igual(`select ${P}ruptura_resumo(d,w) b,${P}antes_ruptura_resumo(d,w) a from ${P}dungeons d left join ${P}dungeon_visitas w using(corrida)`)
  n+=await igual(`select ${P}quest_solto(q,h,m,s) b,${P}antes_quest_solto(q,h,m,s) a from unnest(array[$1,$2]::uuid[]) q,unnest(array['glad','mage','pyro']) h,(select k::int m from ${P}cat_config c,jsonb_object_keys(c.valor->'mapas') k where c.chave='quests' union select 5) m,unnest(array[true,false,null]) s`,[u.id,v.id])
  for(const {n:x} of defs){const [{o}]=await sql(`select oid::regprocedure::text o from pg_proc where proname=$1`,['antes_'+x]);await sql(`drop function ${o}`)};await sql(`delete from ${P}dungeons`);await sql(`delete from ${P}quests`);caso('dungeon, ruptura e quest: '+n+' respostas iguais')}

 {// o status da party de carona é o mesmo de rp_pixel_party, e quem não pede não recebe
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[u.id]);for(const q of [u,v])await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,q.id])
  await poe(u,1000,4880);await poe(v,1040,4880);await v.sync();assert.equal((await u.sync()).pt,undefined)
  const pede={alvo:77,dev:[[1,2,3]],golpes:[]},r=await u.sync({pt:pede}),s=await u.rpc('rp_pixel_party',{op:'status',payload:pede});assert(r.pt.members.length===2);assert.deepEqual(r.pt,s);assert(r.mobs||r.so);assert.equal((await v.rpc('rp_pixel_party',{op:'status',payload:{}})).members.find(m=>m.id===u.id).alvo,77)
  const ruim=await u.sync({pt:{alvo:'x'.repeat(50),dev:'nada',golpes:7}});assert(ruim.self,'carona torta não derruba o pedido');assert((await u.sync({pt:3})).self);caso('a party de carona responde o mesmo')}

 {// a ficha guardada muda quando a roupa muda
  const ficha=async()=>(await sql(`select md5(ficha::text) f,ficha_ate a from ${P}combate where user_id=$1`,[u.id]))[0];await u.sync();const a=await ficha()
  const [{e}]=await sql(`select id e from ${P}cat_itens where slot='weapon' and nivel between 20 and 60 and (classes is null or cardinality(classes)=0 or 'glad'=any(classes)) order by nivel desc limit 1`);await sql(`update ${P}world_accounts set data=jsonb_set(jsonb_set(data,'{characters,glad,equipment,weapon}',to_jsonb($2::text)),'{characters,glad,level}','60') where user_id=$1`,[u.id,e]);await sql(`update ${P}combate set ficha_ate=now()-interval '1 second' where user_id=$1`,[u.id]);await u.sync();const d=await ficha();assert.notEqual(d.f,a.f,'trocou de arma, a ficha acompanha');assert.equal((await sql(`select ficha->>'ate'=ficha_ate::text or (ficha->>'ate')::timestamptz is not distinct from ficha_ate i from ${P}combate where user_id=$1`,[u.id]))[0].i,true);caso('ficha do combate')}

 {// a volta deixa tudo palavra por palavra como estava, e aplicar de novo devolve
  await b.db.exec(arq('desfazer-pets-trinta.sql'));await b.db.exec(arq('desfazer-filtro-de-itens.sql'));await b.db.exec(arq('desfazer-chat.sql'));await b.db.exec(arq('desfazer-defesas.sql'))/* entram por último */;const com=await sql(FUNCOES);await b.db.exec(arq('menos-peso.sql'));assert.deepEqual(await sql(FUNCOES),com,'rodar de novo não muda nada');await b.db.exec(arq('desfazer-menos-peso.sql'));assert.deepEqual(await sql(FUNCOES),await z.sql(FUNCOES),'a volta');await b.db.exec(arq('desfazer-menos-peso.sql'));assert.equal((await u.sync({pt:{}})).pt,undefined);await b.db.exec(arq('menos-peso.sql'));assert.deepEqual(await sql(FUNCOES),com)
  caso('rodar de novo e a volta')}
 console.log('Menos peso OK');await b.fechar();await z.fechar();process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
