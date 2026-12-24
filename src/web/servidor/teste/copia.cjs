// Cópia diária (copia-diaria.sql): copia, não repete no mesmo dia, guarda 7 dias, devolve uma conta inteira, não duplica peça do Mercado e some sem deixar rastro.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{const b=await criar({}),sql=(q,v)=>b.sql(q,v),A='00000000-0000-4000-8000-00000000a001',B='00000000-0000-4000-8000-00000000b002'
 const roda=async f=>{await (b.db||b).exec(arq(f))},funcoes=async()=>JSON.stringify(await sql(`select p.proname n,md5(pg_get_functiondef(p.oid)) h from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f' order by 1,2`))
 for(const u of [A,B])await sql(`insert into auth.users(id) values($1) on conflict do nothing`,[u]).catch(()=>{})
 const ficha=(ouro,bolsa)=>({nick:'Teste',characters:{glad:{level:30,gold:ouro,bag:bolsa,equipment:{}}}})
 await sql(`insert into ${P}world_accounts(user_id,active,data,seq,rev) values($1,'glad',$2,0,1),($3,'glad',$4,0,1)`,[A,JSON.stringify(ficha(1000,['espada-do-legionario','pocao-de-vida'])),B,JSON.stringify(ficha(50,[]))])
 await sql(`insert into ${P}star_wallets(owner_id,hero,dust,marks) values($1,'glad',77,'{}')`,[A]);await sql(`insert into ${P}deposito(user_id,itens) values($1,'["selo-raro"]')`,[A]);await sql(`insert into ${P}quests(user_id,heroi,quest,passo) values($1,'glad','q001',1)`,[A])
 const antes=await funcoes();await roda('copia-diaria.sql');const n=async()=>(await sql(`select tabela,count(*)::int n from ${P}copia_diaria group by 1`)).reduce((o,l)=>({...o,[l.tabela]:l.n}),{})
 // a primeira cópia sai na hora, e só uma por dia
 assert.deepEqual(await n(),{world_accounts:2,star_wallets:1,deposito:1,quests:1});assert.equal((await sql(`select ${P}copiar_dia() r`))[0].r.ja_feita,true)
 const hoje=(await sql(`select to_char((now() at time zone 'America/Sao_Paulo')::date,'YYYY-MM-DD') d`))[0].d,conta=async u=>({w:(await sql(`select data,active from ${P}world_accounts where user_id=$1`,[u]))[0],s:await sql(`select hero,dust::int d from ${P}star_wallets where owner_id=$1`,[u]),d:await sql(`select itens from ${P}deposito where user_id=$1`,[u]),q:await sql(`select quest,passo from ${P}quests where user_id=$1`,[u])}),era=await conta(A),eraB=await conta(B)
 // estraga a conta: some personagem, ouro, Poeira, depot e quest; uma peça foi para o Mercado e outra já foi vendida
 await sql(`update ${P}world_accounts set data=$2 where user_id=$1`,[A,JSON.stringify(ficha(3,[]))]);await sql(`update ${P}star_wallets set dust=0 where owner_id=$1`,[A]);await sql(`delete from ${P}deposito where user_id=$1`,[A]);await sql(`delete from ${P}quests where user_id=$1`,[A])
 await sql(`insert into ${P}mercado(vendedor,nome,item,preco,criado,vendido,comprador) values($1,'Teste','espada-do-legionario',10,now()+interval '1 second',null,null),($1,'Teste','pocao-de-vida',5,now()+interval '1 second',now()+interval '2 seconds',$2)`,[A,B])
 // em jogo, não devolve
 await sql(`insert into ${P}players(user_id,nick,class_id,level,x,y,dir,moving,flip,updated_at) values($1,'Teste','glad',30,1040,784,3,false,false,now())`,[A]);assert.equal((await sql(`select ${P}devolver_conta($1,$2) r`,[hoje,A]))[0].r.erro,'em_jogo');await sql(`update ${P}players set updated_at=now()-interval '1 hour' where user_id=$1`,[A])
 assert.equal((await sql(`select ${P}devolver_conta('2020-01-01',$1) r`,[A]))[0].r.erro,'sem_copia')
 const vista=(await sql(`select ${P}copia_da_conta($1,$2) r`,[hoje,A]))[0].r;assert.deepEqual(Object.keys(vista).sort(),['deposito','quests','star_wallets','world_accounts']);assert.equal(vista.world_accounts[0].data.characters.glad.gold,1000)
 const r=(await sql(`select ${P}devolver_conta($1,$2) r`,[hoje,A]))[0].r;assert(r.ok&&r.mercado_retirado===1&&r.vendidas.length===1&&r.vendidas[0].item==='pocao-de-vida',JSON.stringify(r))
 assert.deepEqual(await conta(A),era);assert.deepEqual(await conta(B),eraB,'a outra conta fica como está');assert.equal((await sql(`select count(*)::int n from ${P}mercado where vendedor=$1 and vendido is null`,[A]))[0].n,0)
 const l=(await sql(`select tipo,valor::int v,antes::int a,depois::int d from ${P}livro_razao where user_id=$1 order by id desc limit 1`,[A]))[0];assert.deepEqual(l,{tipo:'copia_devolvida',v:997,a:3,d:1000})
 // guarda 7 dias
 await sql(`insert into ${P}copia_diaria(dia,tabela,chave,linha) select ($1::date-g),'world_accounts','x','{}' from generate_series(1,9) g`,[hoje]);await sql(`select ${P}copiar_dia(true)`);assert.deepEqual((await sql(`select count(distinct dia)::int n,to_char(min(dia),'YYYY-MM-DD')=to_char($1::date-6,'YYYY-MM-DD') m from ${P}copia_diaria`,[hoje]))[0],{n:7,m:true})
 // ninguém de fora lê nem chama
 for(const papel of ['anon','authenticated'])assert.deepEqual((await sql(`select has_table_privilege($1,'${P}copia_diaria','select') t,has_function_privilege($1,'${P}devolver_conta(date,uuid)','execute') f,has_function_privilege($1,'${P}copiar_dia(boolean)','execute') g`,[papel]))[0],{t:false,f:false,g:false},papel)
 // rodar de novo não muda nada; a volta não deixa rastro
 const c=await funcoes();await roda('copia-diaria.sql');assert.equal(await funcoes(),c);await roda('desfazer-copia-diaria.sql');assert.equal(await funcoes(),antes);assert.equal((await sql(`select to_regclass('${P}copia_diaria') t`))[0].t,null)
 console.log('Cópia diária OK · copia, guarda 7 dias, devolve uma conta e não duplica peça');process.exit(0)})().catch(e=>{console.log('FALHOU',String(e.stack||e).slice(0,1500));process.exit(1)})
