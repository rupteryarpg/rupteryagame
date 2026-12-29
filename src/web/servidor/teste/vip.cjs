// Marca de VIP na conta (servidor/vip.sql): a conta nasce sem VIP; dar soma tempo, tirar acaba na hora e vencer também; é da conta, não do herói; ninguém liga
// a própria pelo navegador, só as contas do menu DEV; e a volta deixa o jogo como era.  node servidor/teste/vip.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),caso=t=>console.log('ok · '+t)
const JOGO=`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`,DIA=864e5
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL,trancar:true}),{sql}=b,um=async(q,v)=>(await sql(q,v))[0]
 const u=await b.usuario(),z=await b.usuario(),eh=async(c=u)=>(await um(`select ${P}eh_vip($1) v`,[c.id])).v,entra=async(c=u,classe='glad')=>{await c.jogo('join',{class_id:classe,nick:'Vip '+c.id.slice(0,6)+classe.slice(0,2)});await sql(`update ${P}players set last_hurt=now()-interval '1 day'`)/* o PostgreSQL 16 não subtrai -infinity */;return c.jogo('sync',{class_id:classe,x:1040,y:784,dir:3,vida:100,stellar:true})},perto=(ms,dias)=>assert(Math.abs(ms-Date.now()-dias*DIA)<6e4,ms+' não é daqui a '+dias+' dias')
 let r=await entra();assert('vip' in r);assert.equal(r.vip,null);await entra(z);assert.equal(await eh(),false);assert(!('vip' in await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:100})),'os outros pedidos não levam a data');caso('a conta nasce sem VIP')
 await sql(`select ${P}vip_dar($1,30,'teste')`,[u.id]);assert.equal(await eh(),true);assert.equal(await eh(z),false,'só a conta que ganhou');perto((await entra()).vip,30)
 perto((await entra(u,'mage')).vip,30);await sql(`select ${P}vip_dar($1,.5,'resgate-teste')`,[u.id]);perto((await entra()).vip,30.5);assert.equal((await um(`select origem from ${P}vip`)).origem,'resgate-teste');caso('dar soma tempo, guarda a origem e vale para todos os heróis da conta')
 const {desde}=await um(`select desde from ${P}vip`);assert.equal((await um(`select ${P}eh_vip($1,$2::timestamptz-interval '1 second') v`,[u.id,desde])).v,false,'antes de ganhar não era')
 assert.equal((await um(`select ${P}vip_tirar($1) v`,[u.id])).v,true);assert.equal(await eh(),false);assert.equal((await entra()).vip,null);assert.equal((await um(`select ${P}vip_tirar($1) v`,[u.id])).v,false)
 assert.equal((await um(`select ${P}eh_vip($1,$2::timestamptz+interval '1 millisecond') v`,[u.id,desde])).v,true,'mas era VIP antes de perder');caso('tirar acaba na hora, sem apagar o que já foi')
 await sql(`select ${P}vip_dar($1,1)`,[u.id]);await sql(`update ${P}vip set desde=now()-interval '2 days',ate=now()-interval '1 second'`);assert.equal(await eh(),false);await sql(`select ${P}vip_dar($1,1)`,[u.id]);perto((await entra()).vip,1)
 assert((await um(`select desde>now()-interval '1 minute' v from ${P}vip`)).v,'VIP novo depois de vencer começa agora');for(const d of [0,-1,null,99999])await assert.rejects(()=>sql(`select ${P}vip_dar($1,$2::numeric)`,[u.id,d]));caso('vence sozinho, e o VIP novo começa na hora')
 // Ninguém liga pelo navegador
 await sql(`select ${P}vip_tirar($1)`,[u.id]);assert.equal((await u.jogo('dev_vip',{ligar:true})).erro,'sem_permissao');assert.equal(await eh(),false)
 for(const papel of ['anon','authenticated']){for(const f of ['eh_vip(uuid,timestamptz)','vip_ver(uuid)','vip_dar(uuid,numeric,text)','vip_tirar(uuid)'])assert.equal((await um(`select has_function_privilege($1,$2,'execute') v`,[papel,P+f])).v,false)
  assert.equal((await um(`select has_table_privilege($1,$2,'select,insert,update,delete') v`,[papel,P+'vip'])).v,false)}
 const dono=(await um(`select pg_get_functiondef('${P}conta_dev(uuid)'::regprocedure) d`)).d;await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as $f$ select conta='${z.id}' $f$`)
 r=await z.jogo('dev_vip',{ligar:true});assert(!r.erro,r.erro);perto(r.detalhe.vip,30);assert.equal(await eh(z),true);r=await z.jogo('dev_vip',{ligar:true});perto(r.detalhe.vip,30);assert.equal((await z.jogo('dev_vip',{ligar:'sim'})).erro,'mudou')
 r=await z.jogo('dev_vip',{ligar:false});assert.equal(r.detalhe.vip,null);assert.equal(await eh(z),false);assert.equal((await u.jogo('dev_vip',{ligar:true})).erro,'sem_permissao');await sql(dono);caso('no menu DEV, só a conta de quem é dev, e só a própria')
 // Rodar de novo, e a volta. farm-offline.sql e filtro-de-itens.sql entram depois e perguntam pela marca: saem antes.
 await b.db.exec(ler('desfazer-pets-trinta.sql'));await b.db.exec(ler('desfazer-farm-offline.sql'));await b.db.exec(ler('desfazer-filtro-de-itens.sql'));const com=(await um(JOGO)).d;await sql(`select ${P}vip_dar($1,3)`,[u.id]);await b.db.exec(ler('vip.sql'));assert.equal((await um(JOGO)).d,com);assert.equal(await eh(),true)
 const y=await criar({url:process.env.RP_PG_URL,trancar:true,ordem:ULTIMOS.slice(0,ULTIMOS.indexOf('vip'))});await y.db.exec(ler('defesas.sql'))/* criar() só a põe com a lista inteira */;const nunca=(await y.sql(JOGO))[0].d
 await b.db.exec(ler('desfazer-vip.sql'));await b.db.exec(ler('desfazer-vip.sql'));assert.equal((await um(JOGO)).d,nunca,'jogo_command palavra por palavra');assert.equal((await entra()).vip,undefined);await b.db.exec(ler('vip.sql'));assert.equal((await um(JOGO)).d,com);assert.equal(await eh(),true,'a volta não perde o tempo de ninguém');caso('rodar de novo e voltar')
 await y.fechar();await b.fechar()
})().catch(e=>{console.error(String(e.stack||e).slice(0,1500));process.exit(1)})
