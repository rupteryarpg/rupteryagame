// Ecos das hunts a partir do nível 50 (servidor/eco-nivel.sql): no 49 não nasce e o botão recusa; no 50 nasce com metade da vida, que sobe até a inteira no 150;
// a peça Eco veste no 50 com os mesmos atributos; o número da configuração manda; a volta deixa o servidor como era.  node servidor/teste/eco-nivel.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',J=JSON.stringify,ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),caso=t=>console.log('ok · '+t)
const JOGO=`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`,CFG=`select valor from ${P}cat_config where chave='salas'`
const NIVEL=require('../../salas.json').eco.nivel
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL,trancar:true}),{sql}=b,um=async(q,v)=>(await sql(q,v))[0]
 assert.equal(NIVEL,50);assert.deepEqual((await um(CFG)).valor,require('../../salas.json'),'o banco e o site com os mesmos números')
 const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Eco Cedo'});await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:150})
 const c=b.criaturas.find(c=>c[1]==='w_rat_gigante'),x=c[2]*32+48,y=c[3]*32+16,area=Math.floor(y/2048),agora=()=>Date.now()/1000
 const nivel=(n,on)=>sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,J({level:n,...(on===undefined?{}:{ecos:{on}})})])
 const heroi=async()=>(await um(`select data->'characters'->'glad' c from ${P}world_accounts where user_id=$1`,[u.id])).c
 const estado=async()=>(await um(`select estado from ${P}combate where user_id=$1`,[u.id])).estado
 // Um minuto de caça: 60 s já somados e o sorteio com chance de 1%. Repete até nascer ou acabar as tentativas. Cada volta gasta o minuto, se o nível vale.
 async function caca(vezes){let sorteios=0
  for(let i=0;i<vezes;i++){
   await sql(`update ${P}combate set quando=now()-interval '1 second',ficha_ate=now()-interval '1 second',estado=(estado-'eco')||$2::jsonb where user_id=$1`,[u.id,J({eco_seg:59.99,eco_risco:0,caca_ate:agora()+50})]);await sql(`delete from ${P}ritmo`)
   await sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,x,y]);const r=await u.jogo('sync',{class_id:'glad',x,y,dir:3,vida:150});if((await estado()).eco_seg<59)sorteios++;if(r.eco)return {eco:r.eco,i,sorteios}
  }return {sorteios}}

 await nivel(49,true);let r=await caca(40);assert.equal(r.eco,undefined);assert.equal(r.sorteios,0,'no 49 nem sorteia');assert.equal((await u.jogo('ecos',{ligar:true})).erro,'nivel_baixo');caso('no 49 não há Eco, nem com a opção ligada à força, e o botão recusa')
 await nivel(50,false);r=await caca(20);assert.equal(r.sorteios,0,'desligado não sorteia');r=await u.jogo('ecos',{ligar:true});assert.equal(r.erro??undefined,undefined,r.erro);assert.equal((await heroi()).ecos.on,true);caso('no 50 começa desligado, e o botão liga')
 r=await caca(1500);assert(r.eco,'nenhum Eco em 1500 minutos no 50');assert.equal(r.eco.nivel,50);const m=await um(`select unidades from ${P}cat_criaturas where id=$1`,[r.eco.tipo]);assert.equal(Number(r.eco.max),Math.round((42*50+Number(m.unidades)*.6)*8*.5),'metade da vida no 50');assert.equal(r.eco.area,area);caso('no 50 nasce um Eco do nível 50, com metade da vida')
 assert.equal((await u.jogo('ecos',{ligar:false})).erro??undefined,undefined);assert.equal((await heroi()).ecos.on,false);r=await caca(20);assert.equal(r.sorteios,0);caso('desligar continua valendo')
 for(const [n,ok] of [[149,true],[150,true],[200,true]]){await nivel(n,true);r=await caca(3);assert(ok===r.sorteios>0||!!r.eco,'nível '+n)};caso('149, 150 e 200 seguem com Eco')

 // Força: a mesma conta de ecos.js, nível por nível. Do 150 em diante, a de sempre.
 const E=require('../../salas.json').eco,js=n=>Math.min(1,Math.max(E.comeca,E.comeca+(1-E.comeca)*(n-E.nivel)/(E.cheio-E.nivel)));for(const {n,f} of await sql(`select n,${P}eco_forca(n) f from generate_series(40,210) n`))assert(Math.abs(f-js(n))<1e-9,'nível '+n)
 for(const n of [100,150,200]){await nivel(n,true);r=await caca(1500);assert(r.eco);const m=await um(`select unidades from ${P}cat_criaturas where id=$1`,[r.eco.tipo]);assert.equal(Number(r.eco.max),Math.round((42*n+Number(m.unidades)*.6)*8*js(n)))}
 caso('a vida do Eco sobe do 50 ao 150 e dali em diante é a de sempre')

 // Peças: vestem no 50, no 49 não; os atributos são 70% dos da peça do chefe, como antes
 const peca='eco-minotaur-anel';for(const [n,erro] of [[49,'nivel_baixo'],[50,undefined]]){await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,J({level:n,bag:[peca],equipment:{},starKeys:{equipment:{},bag:{}}})]);await sql(`update ${P}combate set estado=estado-'luta' where user_id=$1`,[u.id]);const a=await u.jogo('equipar',{posicao:0,item:peca});assert.equal(a.erro??undefined,erro,'nível '+n)}
 assert.equal((await heroi()).equipment.ring,peca);assert.deepEqual(await sql(`select distinct nivel from ${P}cat_itens where eco`),[{nivel:50}]);caso('a peça Eco veste no 50')

 // O número da configuração manda, e rodar o script de novo não desfaz uma troca
 await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{eco,nivel}','80') where chave='salas'`);await nivel(79,true);assert.equal((await caca(5)).sorteios,0);assert.equal((await u.jogo('ecos',{ligar:true})).erro,'nivel_baixo');await nivel(80,true);r=await caca(3);assert(r.sorteios>0||r.eco)
 const com=(await um(JOGO)).d;await b.db.exec(ler('eco-nivel.sql'));assert.equal((await um(JOGO)).d,com);assert.equal((await um(CFG)).valor.eco.nivel,80);caso('o nível troca só na configuração')

 // Volta
 const z=await criar({url:process.env.RP_PG_URL,trancar:true,ordem:ULTIMOS.filter(f=>f!=='eco-nivel'&&f!=='pets-trinta')});await z.sql(`update ${P}cat_itens set nivel=68 where eco`);await z.db.exec(ler('defesas.sql'));await z.db.exec(ler('forja-12.sql'))/* defesas.sql refaz os graus na conta antiga */;if(ULTIMOS.includes('venda-na-caca'))await z.db.exec(ler('venda-na-caca.sql'))
 await b.db.exec(ler('desfazer-pets-trinta.sql'));await b.db.exec(ler('desfazer-filtro-de-itens.sql'))/* entra depois */;await b.db.exec(ler('desfazer-eco-nivel.sql'));await b.db.exec(ler('desfazer-eco-nivel.sql'));assert.equal((await um(JOGO)).d,(await z.sql(JOGO))[0].d,'a função volta palavra por palavra');assert.deepEqual(Object.keys((await um(CFG)).valor.eco).filter(k=>['nivel','comeca','cheio'].includes(k)),[]);const IT=`select md5(string_agg(to_jsonb(i)::text,'' order by id)) m from ${P}cat_itens i`;assert.equal((await um(IT)).m,(await z.sql(IT))[0].m,'os itens voltam iguais');assert.equal((await um(`select count(*)::int n from pg_proc where proname='eco_forca'`)).n,0)
 console.log('md5 sem a mudança:',(await z.sql(`select md5(prosrc) m,length(prosrc) n from pg_proc where oid='${P}jogo_command(text,jsonb)'::regprocedure`))[0]);await z.fechar()
 await nivel(149,true);assert.equal((await caca(5)).sorteios,0);await nivel(150,true);r=await caca(3);assert(r.sorteios>0||r.eco);caso('volta: de novo só no 150')
 await b.db.exec(ler('eco-nivel.sql'));console.log('md5 com a mudança:',await um(`select md5(prosrc) m,length(prosrc) n from pg_proc where oid='${P}jogo_command(text,jsonb)'::regprocedure`))
 await b.fechar();console.log('Ecos no nível 50, servidor: tudo certo')
})().catch(e=>{console.error(e);process.exit(1)})
