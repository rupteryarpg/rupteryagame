// Poeira Estelar pelo menu DEV (servidor/dev-poeira.sql): só a conta DEV, só o herói em uso, só quantidade inteira de 1 a 100.000; o saldo soma, vai na
// resposta e paga o imbuimento; nada mais do herói muda; e a volta deixa jogo_command como era.  node servidor/teste/dev-poeira.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f+'.sql'),'utf8'),caso=t=>console.log('ok · '+t)
const JOGO=`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL,trancar:true}),{sql}=b,um=async(q,v)=>(await sql(q,v))[0]
 const nunca=(await um(JOGO)).d;await b.db.exec(ler('dev-poeira'));const com=(await um(JOGO)).d;assert.notEqual(com,nunca)
 const u=await b.usuario(),z=await b.usuario(),carteiras=async()=>JSON.stringify(await sql(`select owner_id,hero,dust::int,marks,revision::int from ${P}star_wallets order by 1,2`)),saldo=async(c,h)=>(await um(`select dust::int n from ${P}star_wallets where owner_id=$1 and hero=$2`,[c.id,h]))?.n
 const entra=async(c,classe='glad')=>{await c.jogo('join',{class_id:classe,nick:'Po '+c.id.slice(0,6)+classe.slice(0,2)});await sql(`update ${P}players set last_hurt=now()-interval '1 day'`)/* o PostgreSQL 16 não subtrai -infinity */;return c.jogo('sync',{class_id:classe,x:1040,y:784,dir:3,vida:100,stellar:true})}
 const resto=async()=>JSON.stringify([await sql(`select user_id,data,rev,active from ${P}world_accounts order by 1`),await sql(`select user_id,ficha-'ate' f from ${P}combate order by 1`)])
 await entra(u);await entra(z)
 // Conta comum: recusa mesmo chamando direto, com qualquer coisa no pedido.
 const antes=await carteiras();for(const x of [{quantas:100},{quantas:100,owner_id:z.id,user_id:z.id,hero:'glad'},{}])assert.equal((await u.jogo('dev_poeira',x)).erro,'sem_permissao')
 assert.equal(await carteiras(),antes);await assert.rejects(()=>u.rpc('jogo_command',{op:'dev_poeira',payload:{quantas:1}}));caso('conta comum recebe sem_permissao e o saldo não muda')
 // Só neste banco descartável: a conta z vira DEV.
 await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as $f$ select conta='${z.id}' $f$`)
 for(const quantas of [0,-1,-100,1.5,100001,1e12,1e300,'100','','abc',true,null,[100],{n:1}])assert.equal((await z.jogo('dev_poeira',{quantas})).erro,'quantidade_invalida',JSON.stringify(quantas))
 assert.equal((await z.jogo('dev_poeira')).erro,'quantidade_invalida');assert.equal(await carteiras(),antes);assert.equal((await u.jogo('dev_poeira',{quantas:5})).erro,'sem_permissao');caso('zero, negativo, quebrado, texto e número grande demais são recusados')
 // Soma no herói em uso; ouro, XP, itens e revisão da conta ficam como estavam.
 const parado=await resto();let r=await z.jogo('dev_poeira',{quantas:100});assert(!r.erro,r.erro);assert.deepEqual(r.detalhe,{quantas:100,saldo:100});assert.equal(r.stellar.dust,100);assert.equal(r.stellar.earned,100);assert(r.stellar.imbuimento.poeira>0)
 r=await z.jogo('dev_poeira',{quantas:1});assert.equal(r.stellar.dust,101);r=await z.jogo('dev_poeira',{quantas:100000,hero:'mage',class_id:'mage',owner_id:u.id});assert.equal(r.stellar.dust,100101);assert.equal(r.stellar.revision,3)
 assert.equal(await saldo(z,'glad'),100101);assert.equal(await saldo(z,'mage'),undefined);assert.equal(await saldo(u,'glad'),undefined);assert.equal(await resto(),parado);assert.equal((await entra(z)).stellar.dust,100101);caso('soma no herói em uso, e só a Poeira muda')
 assert.equal((await entra(z,'mage')).stellar.dust,0);assert.equal((await z.jogo('dev_poeira',{quantas:7})).stellar.dust,7);assert.equal((await entra(z)).stellar.dust,100101);assert.equal(await saldo(z,'mage'),7);caso('cada herói da conta tem o seu saldo')
 // A Poeira colocada paga o imbuimento, e pôr mais não mexe na inscrição.
 const custo=r.stellar.imbuimento;await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||'{"gold":100000,"level":20,"equipment":{"weapon":"espada-da-vigilia"}}'),rev=rev+1 where user_id=$1`,[z.id])
 r=await z.jogo('inscrever',{slot:'weapon',item:'espada-da-vigilia',escolha:custo.escolhas.weapon[0]});assert(!r.erro,r.erro);assert.equal(r.stellar.dust,100101-custo.poeira);const marcas=JSON.stringify(r.stellar.marks);assert.notEqual(marcas,'{}')
 r=await z.jogo('dev_poeira',{quantas:20});assert.equal(r.stellar.dust,100121-custo.poeira);assert.equal(JSON.stringify(r.stellar.marks),marcas);assert('contado' in r.stellar);caso('paga o imbuimento, e as inscrições ficam')
 const n0=await saldo(z,'glad');await Promise.all(Array.from({length:12},()=>z.jogo('dev_poeira',{quantas:10})));assert.equal(await saldo(z,'glad'),n0+120);caso('doze pedidos juntos somam doze vezes')
 // Rodar de novo, conviver com o que entra depois, e a volta.
 await b.db.exec(ler('dev-poeira'));assert.equal((await um(JOGO)).d,com);const fim=await carteiras();await b.db.exec(ler('desfazer-dev-poeira'));await b.db.exec(ler('desfazer-dev-poeira'));assert.equal((await um(JOGO)).d,nunca,'jogo_command palavra por palavra')
 await assert.rejects(()=>z.jogo('dev_poeira',{quantas:1}),/invalid_operation/);assert.equal(await carteiras(),fim,'a volta não tira a Poeira de ninguém')
 await b.db.exec(ler('recompra-vip'));const rec=(await um(JOGO)).d;await b.db.exec(ler('dev-poeira'));assert.equal((await z.jogo('dev_poeira',{quantas:1})).detalhe.saldo,n0+121);await b.db.exec(ler('desfazer-dev-poeira'));assert.equal((await um(JOGO)).d,rec)
 await b.db.exec(ler('dev-poeira'));await b.db.exec(ler('desfazer-recompra-vip'));assert.equal((await um(JOGO)).d,com,'a recompra do VIP sai sem mexer aqui');caso('rodar de novo, junto com a recompra do VIP, e voltar')
 await b.fechar()
})().catch(e=>{console.error(String(e.stack||e).slice(0,1500));process.exit(1)})
