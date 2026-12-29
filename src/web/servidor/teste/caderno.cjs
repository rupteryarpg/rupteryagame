// Caderno de Caça (servidor/caderno.sql, caderno.js, caderno.json): o servidor conta o abate que ele mesmo pagou, abre os graus e dá o bônus; o jogo mostra a mesma
// conta; todo monstro que se caça tem página e cenário. Precisa do navegador de teste.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs'),{criar,ULTIMOS}=require('./banco.cjs')
const P='rp_pixel_private.',J=JSON.stringify,arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),C=JSON.parse(arq('../caderno.json')),caso=t=>console.log('ok · '+t)
// Só existem na primeira quest, ou já não vivem em lugar nenhum: sem página.
const FORA=/^(w_rat_fenda|w_eye_fenda|q_olho|w_mimic|w_eye|.*_cripta)$/
;(async()=>{
 const j=await iniciar({trancar:true}),b=j.banco,sql=(q,v)=>b.sql(q,v),p=j.pagina
 try{
  {// os números e os tipos são os mesmos dos dois lados, e ninguém fica sem página nem sem cenário
   assert.deepEqual((await sql(`select valor from ${P}cat_config where chave='caderno'`))[0].valor,C,'caderno.json e cat_config')
   for(const k of ['comum','dungeon','chefe']){assert.equal(C.degraus[k].length,4);assert(C.degraus[k].every((n,i,l)=>!i||n>l[i-1])&&C.degraus[k][0]===1)}
   assert.equal(C.bonus.length,4);assert(Math.max(...C.bonus)<=5,'o bônus é pequeno')
   const tela=await p.evaluate(()=>{const K=RPCaderno;return {ids:Object.fromEntries(K.todos().map(id=>[id,K.tipo(id)])),sem:K.todos().filter(id=>!K.cenario(id)),mobs:[...Armory.fontes.mundo().onde.keys()],secoes:Object.fromEntries(Object.entries(K.secoes()).map(([k,l])=>[k,l.map(s=>s.nome)]))}})
   const banco=Object.fromEntries((await sql(`select id,tipo from ${P}caderno_tipos()`)).map(r=>[r.id,r.tipo]))
   for(const [id,t] of Object.entries(tela.ids))assert.equal(banco[id],t,'tipo de '+id)
   assert.deepEqual(tela.sem,[],'sem cenário: rode ferramentas/caderno-cenas.cjs');assert.deepEqual(tela.mobs.filter(id=>!tela.ids[id]&&!FORA.test(id)),[],'monstro que vive em algum lugar e não tem página')
   const nasce=(await sql(`select distinct kind k from ${P}olimpo_spawns where i between 0 and 19999`)).map(r=>r.k);assert.deepEqual(nasce.filter(id=>!tela.ids[id]),[],'monstro de caçada sem página')
   caso(Object.keys(tela.ids).length+' páginas · '+Object.entries(tela.secoes).map(([k,l])=>l.length+' em '+k).join(', '))}
  let conta=0;const novo=async(h='glad')=>{const u=await b.usuario();u.h=h;u.r=await u.jogo('join',{class_id:h,nick:'Caderno '+(++conta)});return u}
  const paginas=async(u,h=u.h)=>Object.fromEntries((await sql(`select criatura,n from ${P}caderno where user_id=$1 and heroi=$2`,[u.id,h])).map(r=>[r.criatura,r.n]))
  // Um abate já resolvido, à espera do pedido que paga: o herói fica ao lado de uma vaga daquele bicho.
  let ger=100;const vaga=async kind=>(await sql(`select i,hx,hy from ${P}olimpo_spawns where kind=$1 and i<20000 order by i limit 1`,[kind]))[0]
  const mata=async(u,kind,vezes=1,mais={})=>{const s=await vaga(kind);await sql(`update ${P}players set x=$2,y=$3,updated_at=now()-interval '1 second' where user_id=$1`,[u.id,s.hx*32+16,s.hy*32+16])
   for(let k=0;k<vezes;k++)await sql(`insert into ${P}olimpo_shares(owner_id,hero,spawn,generation,fraction,ts,risk) values($1,$2,$3,$4,1,clock_timestamp(),false)`,[u.id,u.h,s.i,++ger])
   return u.jogo('sync',{class_id:u.h,x:s.hx*32+16,y:s.hy*32+16,dir:3,rev:0,batch:++ger,usos:[],hits:[],...mais})}
  const ficha=async u=>(await sql(`select ficha from ${P}combate where user_id=$1`,[u.id]))[0].ficha
  {// conta no pedido que paga; a página I abre com um; o grau II muda a ficha na hora
   const u=await novo();assert.deepEqual(u.r.caderno,{tudo:{}});let r=await mata(u,'w_rat');assert.equal(r.premios.length,1,J(r));assert.deepEqual(r.caderno,{n:{w_rat:1},g:{w_rat:1}});assert.deepEqual(await paginas(u),{w_rat:1});assert.equal((await ficha(u)).cad,undefined)
   r=await mata(u,'w_rat',2);assert.deepEqual(r.caderno,{n:{w_rat:3}});await sql(`update ${P}caderno set n=99 where user_id=$1`,[u.id]);r=await mata(u,'w_rat');assert.deepEqual(r.caderno,{n:{w_rat:100},g:{w_rat:2}});assert.deepEqual((await ficha(u)).cad,{w_rat:C.bonus[1]});assert.equal(r.ficha.cad,undefined)
   // sem abate, a resposta não traz nada, e o que o jogo disser não conta
   const s=await vaga('w_rat');r=await u.jogo('sync',{class_id:'glad',x:s.hx*32+16,y:s.hy*32+16,dir:3,rev:0,batch:++ger,usos:[],hits:[],caderno:{n:{w_rat:9999}},premios:[{criatura:'w_rat'}]});assert.equal(r.caderno,undefined);assert.deepEqual(await paginas(u),{w_rat:100})
   // dois degraus de uma vez: vale o mais alto. Outro herói da conta tem o caderno dele.
   await sql(`update ${P}caderno set n=${C.degraus.comum[3]-1} where user_id=$1`,[u.id]);r=await mata(u,'w_rat',2);assert.deepEqual(r.caderno,{n:{w_rat:C.degraus.comum[3]+1},g:{w_rat:4}});assert.deepEqual((await ficha(u)).cad,{w_rat:C.bonus[3]})
   u.h='mage';r=await u.jogo('join',{class_id:'mage',nick:'Caderno 1'});assert.deepEqual(r.caderno,{tudo:{}});assert.equal((await ficha(u)).cad,undefined);r=await u.jogo('join',{class_id:'glad',nick:'Caderno 1'});assert.deepEqual(r.caderno,{tudo:{w_rat:C.degraus.comum[3]+1}});u.h='glad';assert.deepEqual((await ficha(u)).cad,{w_rat:C.bonus[3]})
   caso('conta só o que o servidor pagou, abre os graus e refaz a ficha na hora')
   // reset e exclusão começam outro caderno
   await sql(`update ${P}players set last_hit=now()-interval '1 minute',last_hurt=now()-interval '1 minute',x=1040,y=784 where user_id=$1`,[u.id]);r=await u.jogo('recomecar',{confirma:'RESETAR'});assert(!r.erro,J(r));assert.deepEqual(await paginas(u),{});assert.equal((await ficha(u)).cad,undefined)
   await sql(`insert into ${P}caderno values($1,'mage','w_rat',5),($1,'glad','w_rat',7)`,[u.id]);await u.jogo('excluir',{class_id:'mage'});assert.deepEqual(await paginas(u,'mage'),{});assert.deepEqual(await paginas(u,'glad'),{w_rat:7});caso('reset e exclusão apagam só o caderno daquele herói')}
  {// quem ajudou também conta: cada um da party recebe o abate dele
   const a=await novo(),c=await novo('arch');for(const u of [a,c]){const r=await mata(u,'w_wolf');assert.equal(r.caderno.n.w_wolf,1)}
   // chefe de sala que ficou sem prêmio: paga e conta na entrada
   await sql(`insert into ${P}boss_wins(player,hero,boss,won_at,run,pago) values($1,'glad','w_dragon',now(),gen_random_uuid(),false)`,[a.id])
   const r=await a.jogo('join',{class_id:'glad',nick:'Caderno 2'});assert.equal(r.premios.length,1);assert.deepEqual(r.caderno,{tudo:{w_wolf:1,w_dragon:1}});caso('party e chefe de sala contam')
   // as quatro portas que pagam abate chamam a conta
   const src=(await sql(`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`))[0].d;assert.equal(src.split('caderno_contar(').length-1,4);assert.equal(src.split('quest_contar(').length-1,4,'uma porta nova paga abate: ela precisa contar no caderno também')}
  {// o bônus: multiplica o golpe naquele bicho, e em mais nenhum; imune continua levando zero
   const f=(cad,mais={})=>J({partes:{slash:100},pen:0,...mais,...(cad?{cad}:{})}),forca=async(f,id)=>+(await sql(`select ${P}forca($1::jsonb,m) v from ${P}cat_criaturas m where id=$2`,[f,id]))[0].v
   const u=await novo(),real=await ficha(u),com=x=>J({...real,cad:x});for(const id of ['w_rat','w_skeleton','w_dragon']){const s=await forca(J(real),id),d=await forca(com({[id]:5}),id);assert(s>0);assert(Math.abs(d/s-1.05)<1e-6,id+' '+d/s);assert.equal(await forca(com({outro:5}),id),s)}
   // herói que só bate com o elemento a que o bicho é imune
   const imune=await sql(`select id,key k from ${P}cat_criaturas,jsonb_each_text(resist) where value::numeric>=100 and key not in('slash','pierce','blunt') order by 1 limit 6`);let zeros=0;assert(imune.length)
   for(const {id,k} of imune){const so={...real,kind:k,elements:{},bonus:{},elementos:{},verdadeiro:0,joias:{}};for(const c of [undefined,{[id]:5}])assert.equal(await forca(J({...so,...(c?{cad:c}:{})}),id),0,id+' é imune a '+k);zeros++}
   caso('+'+C.bonus[3]+'% exatos, só naquele monstro'+(zeros?' · '+zeros+' imunes continuam no zero':''))
   // o jogo mostra a mesma conta
   const t=await p.evaluate(D=>{RPCaderno.receber({tudo:{w_rat:D.comum[3],w_skeleton:D.comum[2]-1,w_dragon:D.chefe[1],cp_sino:D.dungeon[2],d_rex:D.chefe[3]}});const r=['w_rat','w_skeleton','w_dragon','cp_sino','d_rex','w_wolf'].map(id=>[RPCaderno.grau(id),RPCaderno.bonus(id)]);RPCaderno.receber({tudo:{}});return r},C.degraus);assert.deepEqual(t,[[4,C.bonus[3]],[2,C.bonus[1]],[2,C.bonus[1]],[3,C.bonus[2]],[4,C.bonus[3]],[0,0]]);caso('a janela dá os mesmos graus e bônus')}
  {// a janela abre em todas as páginas, abertas e fechadas, sem erro
   const n=await p.evaluate(()=>{const K=RPCaderno,T=K.todos();let n=0;for(const x of [0,1,1e6]){K.receber({tudo:Object.fromEntries(T.map(id=>[id,x]).filter(e=>e[1]))});for(const id of T){K.abrir(id);if(!document.querySelector('#rp-caderno .cd-pagina .cd-nome b').textContent)throw Error(id);n++}}document.querySelector('#rp-caderno').close();K.receber({tudo:{}});return n});assert.deepEqual(j.erros||[],[]);caso(n+' páginas desenhadas')}
  for(const papel of ['anon','authenticated'])assert.deepEqual((await sql(`select has_table_privilege($1,'${P}caderno','select') a,has_table_privilege($1,'${P}caderno','insert') b,has_table_privilege($1,'${P}caderno_paginas','select') c,has_function_privilege($1,'${P}caderno_contar(uuid,text,jsonb)','execute') d`,[papel]))[0],{a:false,b:false,c:false,d:false},papel)
  caso('ninguém de fora lê nem escreve')
 }finally{await j.fechar()}
 {// rodar de novo não muda nada; a volta deixa o banco como era; a cópia diária guarda as páginas e devolve
  const F=q=>q(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)||coalesce(p.proacl::text,'')) m from pg_proc p where p.pronamespace in('rp_pixel_private'::regnamespace,'public'::regnamespace) and p.prokind='f' order by 1`)
  const z=await criar({ordem:ULTIMOS.filter(f=>!['caderno','runas'].includes(f))});await z.db.exec(arq('copia-diaria.sql'));const antes=await F(z.sql);await z.db.exec(arq('caderno.sql'));const com=await F(z.sql);await z.db.exec(arq('caderno.sql'));assert.deepEqual(await F(z.sql),com)
  const u=await z.usuario();await u.jogo('join',{class_id:'glad',nick:'Copia'});await z.sql(`insert into ${P}caderno values($1,'glad','w_rat',120),($1,'glad','w_wolf',3)`,[u.id]);await z.sql(`select ${P}copiar_dia(true)`);const hoje=(await z.sql(`select max(dia)::text d from ${P}copia_diaria`))[0].d
  assert.deepEqual((await z.sql(`select linha->'paginas' p from ${P}copia_diaria where tabela='caderno_paginas'`))[0].p,{w_rat:120,w_wolf:3});await z.sql(`update ${P}caderno set n=9 where user_id=$1`,[u.id]);await z.sql(`insert into ${P}caderno values($1,'arch','w_orc',1)`,[u.id]);await z.sql(`update ${P}players set updated_at=now()-interval '1 hour' where user_id=$1`,[u.id])
  const r=(await z.sql(`select ${P}devolver_conta($1::date,$2) r`,[hoje,u.id]))[0].r;assert(r.ok,J(r));assert.deepEqual((await z.sql(`select heroi,criatura,n from ${P}caderno where user_id=$1 order by 2`,[u.id])),[{heroi:'glad',criatura:'w_rat',n:120},{heroi:'glad',criatura:'w_wolf',n:3}])
  await z.db.exec(arq('desfazer-caderno.sql'));assert.deepEqual(await F(z.sql),antes);await z.db.exec(arq('caderno.sql'));assert.deepEqual(await F(z.sql),com);assert.equal((await z.sql(`select count(*)::int n from ${P}caderno`))[0].n,2);await z.fechar();caso('cópia diária, repetição e volta')}
 console.log('Caderno de Caça OK');process.exit(0)
})().catch(e=>{console.log('FALHOU',String(e.stack||e).slice(0,1800));process.exit(1)})
