// Runas do Caderno (servidor/runas.sql, runas.json): os pontos saem das páginas, a compra e a troca seguem os preços e as vagas, a runa bate no ritmo certo,
// com a fraqueza e a imunidade do monstro, e a volta deixa tudo como era. Num banco local: node servidor/teste/runas.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',J=JSON.stringify,ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),C=JSON.parse(ler('../runas.json')),D=JSON.parse(ler('../caderno.json')),caso=t=>console.log('ok · '+t)
;(async()=>{
 const b=await criar(),um=async(q,v)=>(await b.sql(q,v))[0]
 assert.deepEqual((await um(`select valor v from ${P}cat_config where chave='runas'`)).v,C,'runas.json e cat_config')
 for(const [k,r] of Object.entries(C.runas)){assert.equal(r.v.length,C.custo.length,k);assert(r.v.every((v,i)=>!i||v>r.v[i-1]),k+' cresce');assert(!!r.el!==!!r.ef,k)}
 assert(C.custo.every((v,i)=>!i||v>C.custo[i-1]));assert.equal(C.vagas[0],0)
 let conta=0;const novo=async(h='glad',nivel=60)=>{const u=await b.usuario();u.h=h;u.n=0;await u.jogo('join',{class_id:h,nick:'Runa '+(++conta)});await b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,J({level:nivel,equipment:{}})]);await u.jogo('join',{class_id:h,nick:'Runa '+conta});
  u.x=1040;u.y=784;u.sync=(x={})=>u.jogo('sync',{class_id:h,x:u.x,y:u.y,dir:3,vida:300,...x});await u.sync();return u}
 const pagina=(u,k,n,h=u.h)=>b.sql(`insert into ${P}caderno values($1,$2,$3,$4) on conflict(user_id,heroi,criatura) do update set n=excluded.n`,[u.id,h,k,n]),pontos=async(u,h=u.h)=>(await um(`select ${P}caderno_pontos($1,$2) n`,[u.id,h])).n
 const ficha=async u=>(await um(`select ficha f from ${P}combate where user_id=$1`,[u.id])).f,runa=(u,acao,k,mais={})=>u.jogo('runa',{acao,runa:k,...mais})
 const S=(g,p)=>C.pontos.slice(0,g).reduce((a,v)=>a+v,0)*p
 {// pontos: cada grau, por tipo e nível, e por herói
  const u=await novo();assert.equal(await pontos(u),0)
  const conta=[['w_rat',1,1,1],['w_rat',99,1,1],['w_rat',100,2,1],['w_rat',500,3,1],['w_rat',2000,4,1],['w_skeleton',100,2,2],['inf_condenado',2000,4,3],['d_raptor',15,2,2],['w_dragon',15,4,3],['d_rex',1,1,3]];
  for(const [k,n,g,p] of conta){await b.sql(`delete from ${P}caderno where user_id=$1`,[u.id]);await pagina(u,k,n);assert.equal(await pontos(u),S(g,p),k+' com '+n)}
  await pagina(u,'w_rat',100);assert.equal(await pontos(u),S(1,3)+S(2,1));assert.equal(await pontos(u,'mage'),0);caso('os pontos saem das páginas, por herói')}
 {// compra, melhora, troca e recusas
  const u=await novo();let r=await runa(u,'comprar','sagrada',{custo:C.custo[0]});assert.equal(r.erro,'sem_pontos');assert.equal(r.heroi.runas,undefined)
  await pagina(u,'w_skeleton',500);const tem=S(3,2);assert.equal(tem,42)
  r=await runa(u,'comprar','sagrada',{custo:1});assert.equal(r.erro,'mudou');r=await runa(u,'comprar','lua',{custo:20});assert.equal(r.erro,'mudou');r=await runa(u,'usar','sagrada');assert.equal(r.erro,'mudou')
  r=await runa(u,'comprar','sagrada',{custo:C.custo[0]});assert(r.ok,J(r));assert.deepEqual(r.heroi.runas,{tem:{sagrada:1},usa:['sagrada']});assert.deepEqual((await ficha(u)).runas,[{k:'sagrada',el:'holy',v:C.runas.sagrada.v[0],volta:C.volta}])
  // segunda runa: comprada, mas sem vaga; trocar é livre
  r=await runa(u,'comprar','fogo',{custo:C.custo[0]});assert(r.ok);assert.deepEqual(r.heroi.runas,{tem:{sagrada:1,fogo:1},usa:['sagrada']});r=await runa(u,'usar','fogo');assert.equal(r.erro,'runa_cheia');r=await runa(u,'usar','fogo',{sai:'sagrada'});assert.deepEqual(r.heroi.runas.usa,['fogo']);assert.equal((await ficha(u)).runas[0].k,'fogo')
  r=await runa(u,'comprar','gelo',{custo:C.custo[0]});assert.equal(r.erro,'sem_pontos','gastou '+2*C.custo[0]+' de '+tem);r=await runa(u,'tirar','fogo');assert.deepEqual(r.heroi.runas.usa,[]);assert.equal((await ficha(u)).runas,undefined)
  // mais pontos: melhora e abre vaga
  for(const k of ['inf_condenado','inf_diabrete','inf_cranio','inf_olho'])await pagina(u,k,2000);const total=tem+4*S(4,3);assert.equal(await pontos(u),total);r=await runa(u,'comprar','fogo',{custo:C.custo[1]});assert.equal(r.heroi.runas.tem.fogo,2);r=await runa(u,'comprar','fogo',{custo:C.custo[2]});assert.equal(total-2*C.custo[0]-C.custo[1]>=C.custo[2],!r.erro,J(r.erro))
  for(const k of ['fogo','sagrada'])await runa(u,'usar',k);r=await runa(u,'usar','fogo');assert.equal(r.heroi.runas.usa.length,2);assert.equal(C.vagas.filter(v=>v<=total).length,3);r=await runa(u,'comprar','mira',{custo:C.custo[0]});assert(r.heroi.runas.usa.length===3||r.erro==='sem_pontos')
  // o que o jogo mandar na conta não vale: só a operação mexe
  await u.sync({runas:{tem:{fogo:3},usa:['fogo']}});assert.equal((await um(`select data->'characters'->'glad'->'runas'->'tem'->>'fogo' n from ${P}world_accounts where user_id=$1`,[u.id])).n,String(r.heroi.runas.tem.fogo));
  // outro herói da conta tem as runas dele; reset leva tudo
  r=await u.jogo('join',{class_id:'mage',nick:'Runa 2'});assert.equal(r.heroi?.runas,undefined);u.h='mage';assert.equal((await ficha(u)).runas,undefined);await u.jogo('join',{class_id:'glad',nick:'Runa 2'});u.h='glad'
  await b.sql(`update ${P}players set last_hit=now()-interval '1 minute',last_hurt=now()-interval '1 minute',x=1040,y=784 where user_id=$1`,[u.id]);r=await u.jogo('recomecar',{confirma:'RESETAR'});assert(!r.erro,J(r));assert.equal(r.heroi.runas,undefined);assert.equal(await pontos(u),0);caso('compra, melhora, vagas, troca, recusas e reset')}
 {// ficha: crítico, mana, ouro e XP
  const u=await novo('mage'),f0=await ficha(u),poe=async(tem,usa)=>{await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,mage,runas}',$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,J({tem,usa})]);await u.jogo('join',{class_id:'mage',nick:'Runa 3'});return ficha(u)}
  let f=await poe({mira:3},['mira']);assert.equal(f.crit,f0.crit+C.runas.mira.v[2]);f=await poe({mana:2},['mana']);assert(Math.abs(f.regen-f0.regen-f0.mp*C.runas.mana.v[1]/1000)<.002,f.regen+' '+f0.regen);f=await poe({ouro:1,saber:3,vida:1},['ouro','saber','vida']);assert.equal(f.pet.ouro,C.runas.ouro.v[0]);assert.equal(f.pet.xp,C.runas.saber.v[2]);assert.equal(f.runas,undefined);assert.equal(f.crit,f0.crit)
  f=await poe({},['fogo','mira']);assert.equal(f.runas,undefined,'runa que ele não tem não vale');assert.equal(f.crit,f0.crit);f=await poe({fogo:3,gelo:3,sagrada:3,sombra:3},['fogo','gelo','sagrada','sombra']);assert.equal(f.runas.length,C.vagas.length,'nunca mais que as vagas');caso('crítico, mana, ouro e XP na ficha')}
 {// o golpe: um a cada volta, um por vez, com fraqueza, resistência e imunidade
  const m=async id=>(await um(`select to_jsonb(m) m from ${P}cat_criaturas m where id=$1`,[id])).m,F={atk:200,poder:1.2,pen:0,runas:[{k:'sagrada',el:'holy',v:60,volta:10}]}
  const bate=async(st,f,id,agora,vale=1)=>um(`select r.* from ${P}cat_criaturas m,${P}runa_golpe($1::jsonb,$2::jsonb,m,$4,$5) r where m.id=$3`,[J(st),J(f),id,vale,agora])
  const e=await m('w_skeleton'),conta=(q,pc,el)=>Math.round(200*1.2*pc/100*100/(100+q.mdef)*(1-(q.resist[el]||0)/100));let r=await bate({},F,'w_skeleton',100);assert.equal(+r.extra,conta(e,60,'holy'));assert.equal(r.qual,'sagrada');assert.equal(e.resist.holy,-50)
  assert.equal(+(await bate(r.st,F,'w_skeleton',109.9)).extra,0);assert.equal(+(await bate(r.st,F,'w_skeleton',110)).extra,+r.extra);assert.equal(+(await bate({},F,'w_skeleton',100,.5)).extra,Math.round(conta(e,60,'holy')/2))
  assert.equal(+(await bate({},F,'fs_golem',100)).extra,0,'imune');const imp={...F,runas:[...F.runas,{k:'impacto',el:'blunt',v:60,volta:10}]},g=await m('fs_golem');r=await bate({},imp,'fs_golem',100);assert.equal(r.qual,'impacto','a que não fere espera');assert.equal(+r.extra,Math.round(200*1.2*.6*100/(100+g.def)*1.5))
  r=await bate({},imp,'w_skeleton',100);assert.equal(r.qual,'impacto');const r2=await bate(r.st,imp,'w_skeleton',100.5);assert.equal(+r2.extra,0,'uma por vez');assert.equal((await bate(r.st,imp,'w_skeleton',101)).qual,'sagrada');caso('um golpe a cada '+C.volta+' s, com a fraqueza e a imunidade do monstro')}
 {// na caçada de verdade: a runa soma no golpe aceito, avisa a tela e respeita o ritmo
  const u=await novo('glad',60);await pagina(u,'w_skeleton',2000);await u.jogo('join',{class_id:'glad',nick:'Runa 4'});const vaga=b.criaturas.find(c=>c[1]==='w_skeleton');u.x=vaga[2]*32+48;u.y=vaga[3]*32+16;await b.sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,u.x,u.y]);await u.sync()
  const MIL=1e7,copia=(await um(`select copia from ${P}players where user_id=$1`,[u.id])).copia,l=copia*100000+vaga[0],vida=(await um(`select vida from ${P}cat_criaturas where id='w_skeleton'`)).vida
  const tira=async()=>{await b.sql(`update ${P}combate set ficha=ficha||'{"crit":0,"sangra":0}',ficha_ate=now()+interval '1 day' where user_id=$1`,[u.id]);await b.passar(u,5);const g=(await um(`update ${P}olimpo_spawns set maxhp=$2,hp=$2,wakes=null,x=null,y=null,generation=(select g from generate_series(generation,generation+99) g where ${P}elite_grade($3,g)=0 limit 1) where i=$1 returning generation g`,[l,MIL,vaga[0]])).g
   const r=await u.sync({batch:++u.n,usos:[['a',0]],hits:[[vaga[0],g,1]]});return {t:(MIL-(await um(`select hp from ${P}olimpo_spawns where i=$1`,[l])).hp)*vida/MIL,r}}
  const seco=await tira();assert.equal(seco.r.runas,undefined);let r=await runa(u,'comprar','sagrada',{custo:C.custo[0]});assert(r.ok,J(r));const f=await ficha(u),q=(await um(`select mdef,resist from ${P}cat_criaturas where id='w_skeleton'`)),espera=Math.round(f.atk*f.poder*C.runas.sagrada.v[0]/100*100/(100+q.mdef)*1.5)
  const com=await tira();assert.deepEqual(com.r.runas,[[vaga[0],'sagrada',espera,com.r.runas[0][3]]]);assert(Math.abs(com.t-seco.t-espera)<1.5,com.t+' '+seco.t+' '+espera);const depois=await tira();assert.equal(depois.r.runas,undefined);assert(Math.abs(depois.t-seco.t)<1.5)
  await b.sql(`update ${P}combate set estado=estado||jsonb_build_object('run',jsonb_build_object('sagrada',0,'u',0)) where user_id=$1`,[u.id]);assert.equal((await tira()).r.runas[0][2],espera);assert(espera/seco.t<1,'menor que um golpe');caso('na caçada: golpe '+seco.t.toFixed(0)+', runa '+espera+', no ritmo certo')
  // Eco e sala de chefe: a mesma conta, no pedido de verdade
  await b.sql(`update ${P}combate set ficha=ficha||'{"crit":0,"sangra":0}',ficha_ate=now()+interval '1 day',estado=estado-'run'-'sangra'||jsonb_build_object('eco',jsonb_build_object('id','abc','tipo','w_skeleton','hp',1e6,'max',1e6,'nivel',36,'area',floor($2::numeric/2048),'ate',extract(epoch from now())+600)) where user_id=$1`,[u.id,u.y]);await b.passar(u,5)
  r=await u.sync({batch:++u.n,usos:[['a',0]],eco:[['abc',1]]});assert.equal(r.eco?.id,'abc',J(r.eco));assert.deepEqual(r.runas,[['eco','sagrada',espera]]);assert(r.eco.hp<1e6-espera)
  await b.sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`);const s2=await novo('glad',80);await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad,runas}','{"tem":{"sagrada":3},"usa":["sagrada"]}'),rev=rev+1 where user_id=$1`,[s2.id]);await pagina(s2,'w_skeleton',1);await s2.jogo('join',{class_id:'glad',nick:'Runa 9'});await s2.sync();const e=await s2.jogo('sala',{op:'enter',boss:'w_gryphon',v:2});assert(e.run,J(e));let q2=e.seq
  const bate=()=>s2.jogo('sala',{op:'fight',run:e.run,seq:++q2,x:1040,y:784,moving:false,flip:false,life:100,pose:[1200,784,false,null],usos:[['a',0]],golpe:1});r=await bate();assert.equal(r.runas?.[0]?.[0],'sala',J(r).slice(0,400));assert.equal(r.runas[0][1],'sagrada');assert(r.runas[0][2]>0);caso('Eco e sala de chefe levam a runa do mesmo jeito')
  const src=(await um(`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`)).d;assert.equal(src.split('runa_golpe(').length-1,3);assert.equal(src.split("jsonb_build_object('runas',runou)").length-1,2)
  // entre jogadores a runa não existe
  for(const f of ['world_command','command'])assert(!(await um(`select prosrc s from pg_proc where proname=$1 and pronamespace='rp_pixel_private'::regnamespace limit 1`,[f])).s.includes('runa_'))}
 for(const papel of ['anon','authenticated'])for(const f of ['caderno_pontos(uuid,text)','runa_gasto(jsonb,jsonb)','runa_mexe(uuid,text,jsonb,jsonb)','runa_ficha(jsonb,jsonb)',`runa_golpe(jsonb,jsonb,${P}cat_criaturas,numeric,numeric)`])assert.equal((await um(`select has_function_privilege($1,$2,'execute') v`,[papel,P+f])).v,false,papel+' '+f)
 {// rodar de novo não muda nada; a volta deixa o banco como era
  const F=async()=>J(await b.sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)||coalesce(p.proacl::text,'')) m from pg_proc p where p.pronamespace in('rp_pixel_private'::regnamespace,'public'::regnamespace) and p.prokind='f' order by 1`)),com=await F();await b.db.exec(ler('runas.sql'));assert.equal(await F(),com)
  const z=await criar({ordem:ULTIMOS.filter(f=>f!=='runas')}),G=async()=>J(await z.sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)||coalesce(p.proacl::text,'')) m from pg_proc p where p.pronamespace in('rp_pixel_private'::regnamespace,'public'::regnamespace) and p.prokind='f' order by 1`)),antes=await G();await z.db.exec(ler('runas.sql'));assert.equal(await G(),com);await z.db.exec(ler('desfazer-runas.sql'));assert.equal(await G(),antes);assert.equal((await z.sql(`select count(*)::int n from ${P}cat_config where chave='runas'`))[0].n,0);caso('entra, sai e volta sem deixar rastro')}
 console.log('Runas do Caderno OK');process.exit(0)
})().catch(e=>{console.log('FALHOU',String(e.stack||e).slice(0,1500));process.exit(1)})
