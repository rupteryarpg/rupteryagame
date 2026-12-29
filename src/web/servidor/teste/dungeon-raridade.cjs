// Raridade da dungeon, no servidor, sem navegador: o sorteio (chances, sempre o mesmo para todos), a entrada que já diz qual é, a linha do banco, o grau dos
// monstros e a vida do chefe, o nível e o a mais de cada tamanho de party, o ouro e a XP que saem disso, a party de até 3 e a escolha do menu Dev.
'use strict'
const assert=require('node:assert/strict'),{criar}=require('./banco.cjs'),G=require('../../dungeon.json'),P='rp_pixel_private.',T=32
;(async()=>{const b=await criar({trancar:true}),{sql}=b,caso=t=>console.log('ok · '+t);let contas=0
 const novo=async(h,level)=>{const u=await b.usuario();u.h=h;const nick='Raro '+(100+ ++contas);await u.jogo('join',{class_id:h,nick});await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'level'],to_jsonb($3::int)),rev=rev+1 where user_id=$1`,[u.id,h,level]);await u.jogo('join',{class_id:h,nick})
  u.x=1040;u.y=784;u.sync=(e={})=>u.jogo('sync',{class_id:h,x:u.x,y:u.y,dir:3,level,...e});u.dg=(acao,mais)=>u.jogo('dungeon',{acao,...mais});await u.sync();return u}
 const poe=async(u,x,y)=>{u.x=x;u.y=y;await sql(`update ${P}players set x=$2,y=$3,updated_at=clock_timestamp() where user_id=$1`,[u.id,x,y])},um=async(q,v)=>(await sql(q,v))[0]
 const chances=c=>sql(`update ${P}cat_config set valor=jsonb_set(valor,'{raridades}',$1::jsonb) where chave='dungeons'`,[JSON.stringify(c)])

 {// o sorteio: perto das chances em 40 mil entradas, igual a cada pergunta, e mudar as chances muda o sorteio
  const n=40000,conta=async()=>{const r=await sql(`select ${P}dungeon_sorteio(m,j) r,count(*)::int n from generate_series(1,20) m,generate_series(1,${n/20}) j group by 1`);return [1,2,3,4].map(k=>100*(r.find(x=>x.r===k)?.n||0)/n)}
  const c=await conta();assert.equal(G.raridades.reduce((a,x)=>a+x),100);c.forEach((x,k)=>assert(Math.abs(x-G.raridades[k])<.9,JSON.stringify(c)));assert.deepEqual(await conta(),c)
  for(let k=0;k<4;k++){await chances([0,1,2,3].map(x=>x===k?100:0));const u=await conta();assert.equal(u[k],100)}await chances(G.raridades);caso('sorteio: '+c.map(x=>x.toFixed(1)+'%').join(', '))}

 const a=await novo('glad',60),c=await novo('mage',100),d=await novo('arch',40),e=await novo('clerig',50);await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{visita,chance}','0')||'{"chance":100,"abertaMin":30}' where chave='dungeons'`)
 {// convite: três cabem, o quarto não; entra até quem já tinha convite na mão
  const pede=(u,op,payload)=>u.rpc('rp_pixel_party',{op,payload});for(const u of [a,c,d,e])await u.sync()
  for(const u of [c,d,e])await pede(a,'invite',{target:u.id});const aceita=u=>pede(u,'accept',{})
  await aceita(c);await aceita(d);await assert.rejects(()=>aceita(e),/party_full/);assert.equal((await um(`select count(*)::int n from ${P}party_members`)).n,3);const f=await novo('monk',60);await f.sync();await assert.rejects(()=>pede(a,'invite',{target:f.id}),/party_full/);caso('party de até 3')}

 // `usada`: os 12 andares já serviram a uma ruptura, como no jogo de verdade. O `evento` dela fica na linha, e a dungeon que ocupa o andar depois tem de nascer com a raridade da porta
 for(const usada of [false,true])for(const R of [1,2,3,4]){// cada raridade: a entrada diz qual é antes de entrar, a corrida nasce com ela, e bichos, chefe e prêmio seguem
  await chances([0,1,2,3].map(x=>x===R-1?100:0));await sql(`delete from ${P}dungeons`);await sql(`delete from ${P}dungeon_visitas`)
  if(usada){await sql(`insert into ${P}dungeons(vaga,corrida,mapa,janela,dono,saida_x,saida_y,aberta,fecha,evento) select v,gen_random_uuid(),902,-9-v,$1,1040,784,now()-interval '20 minutes',now()-interval '10 minutes','{"h":3,"n":2,"teste":true}' from generate_series(0,11) v`,[a.id]);assert.equal((await um(`select count(*)::int n from ${P}dungeons where evento is not null and raridade is null`)).n,12)}
  const area=[2,4,6,11][R-1],[en]=await sql(`select * from ${P}dungeon_entrada($1,now())`,[area]),porta=[en.coluna*T+16,(area*64+(en.faixa===1?8:32)+1)*T+16];let v
  for(const [k,u] of [a,c,d].entries()){
   await poe(u,...porta);const s=await u.sync();assert.equal(s.dg.rar,R,'a entrada não diz a raridade');const r=await u.dg('entrar');assert(r.ok,JSON.stringify(r));assert.equal(r.dungeon.rar,R,(usada?'andar usado por uma ruptura':'andar novo')+': lá dentro a raridade não é a da porta');assert.equal(r.dungeon.np,k+1);v=r.dungeon.v;await poe(u,r.dungeon.x,r.dungeon.y)
   const linha=await um(`select raridade,evento,(select count(*)::int from ${P}dungeons) n from ${P}dungeons where vaga=$1`,[v]);assert.equal(linha.raridade,R,(usada?'andar usado por uma ruptura':'andar novo')+': a corrida nasceu sem a raridade da porta');assert.equal(linha.evento,null);assert.equal(linha.n,usada?12:1);const i=20000+v*100
   // o a mais por gente: XP e ouro; a vida não muda com a party, só o chefe da Épica tem mais
   const q=(await um(`select ${P}dungeon_queda($1,$2) q`,[i,R])).q;assert(Math.abs(q.xpparty-(1+G.party.xp[k]/100))<1e-9&&Math.abs(q.ouroparty-(1+G.party.ouro[k]/100))<1e-9,JSON.stringify(q))
   assert.deepEqual((await sql(`select ${P}dungeon_vida($1+x)::float v from unnest(array[0,25,50,76,75]) x`,[i])).map(x=>x.v),[1,1,1,1,R===4?G.chefeEpico.vida:1])
   const topo=k?100:60;assert.deepEqual((await sql(`select ${P}dungeon_nivel($1,$2,$3+x) n from unnest(array[0,25,50,76,75]) with ordinality t(x,o) order by o`,[u.id,u.h,i])).map(x=>x.n),G.niveis.map(p=>Math.round(topo*p/100)))}
  const m=(await a.sync()).mobs.filter(m=>m[0]>=20000);assert(m.length>0&&m.every(x=>x.at(-1)===R),'grau na lista do jogo');const g=await sql(`select s.i%100 i,${P}elite_grade(s.i,s.generation) g from ${P}olimpo_spawns s where s.i between $1 and $1+99`,[20000+v*100]);assert.equal(g.length,28);for(const x of g)assert.equal(x.g,x.i===75?4:R)
  assert.deepEqual((await sql(`select (${P}dungeon_queda($1+x,$2)->>'queda')::int q from unnest(array[0,25,50,76,75]) with ordinality t(x,o) order by o`,[20000+v*100,R])).map(x=>x.q),[1,2,3,3,4],'a chance de peça de cada andar é a de antes')}
 caso('Comum, Incomum, Rara e Épica, em andar novo e em andar que foi de uma ruptura: entrada, corrida, grau, chefe, nível e o a mais de 1, 2 e 3 pessoas')

 {// o ouro e a XP que caem, com a conta de verdade: 2 pessoas dividem um bolo 20% maior de XP e 13,2% maior de ouro
  const media=async(x,partes)=>{const r=await um(`select avg((x.premio->>'xp')::numeric)::float xp,avg((x.premio->>'ouro')::numeric)::float ouro from generate_series(1,3000) g,lateral ${P}premiar(jsonb_build_object('n',g)||'{"level":60,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[],"equipment":{}}','{}','glad','{"espacos":99,"mp":10}'::jsonb||$1::jsonb,'cp_pavio',21,4,$2,false,'caca',58) x`,[JSON.stringify(x),partes]);return r}
  const s=await media({queda:1},1);for(const n of [2,3]){const r=await media({queda:1,xpparty:1+G.party.xp[n-1]/100,ouroparty:1+G.party.ouro[n-1]/100},n);assert(Math.abs(r.xp*n/s.xp-1-G.party.xp[n-1]/100)<.02,'XP '+JSON.stringify([n,r,s]));assert(Math.abs(r.ouro*n/s.ouro-1-G.party.ouro[n-1]/100)<.03,'ouro '+JSON.stringify([n,r,s]))}caso('XP e ouro divididos com o a mais')}

 {// quest e ruptura na mesma tabela ficam sem raridade; a de teste vem com a que a pessoa escolheu, e outra coisa é recusada
  await sql(`delete from ${P}dungeons`);await sql(`insert into ${P}dungeons(vaga,corrida,mapa,janela,dono,saida_x,saida_y,aberta,fecha) values(3,gen_random_uuid(),900,1,$1,1000,4880,now(),now()+interval '30 minutes')`,[a.id]);assert.equal((await um(`select raridade r from ${P}dungeons where vaga=3`)).r,null)
  await sql(`update ${P}dungeons set corrida=gen_random_uuid(),mapa=2,janela=7 where vaga=3`);assert((await um(`select raridade r from ${P}dungeons where vaga=3`)).r>0);await sql(`update ${P}dungeons set corrida=gen_random_uuid(),mapa=900 where vaga=3`);assert.equal((await um(`select raridade r from ${P}dungeons where vaga=3`)).r,null)
  await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`);await poe(a,20*T+16,(3*64+34)*T+16)
  for(const raridade of [1,2,3,4]){const r=await a.dg('testar',{mapa:11,raridade});assert.equal(r.dg?.rar,raridade,JSON.stringify(r));assert.equal((await a.sync()).dg.rar,raridade)}
  for(const raridade of [0,5,'x'])await assert.rejects(()=>a.dg('testar',{mapa:11,raridade}));caso('quest sem raridade, e a de teste com a escolhida')}
 console.log('Raridade da dungeon OK');await b.fechar();process.exit()})().catch(e=>{console.error(e);process.exit(1)})
