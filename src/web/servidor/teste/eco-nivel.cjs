// Ecos das hunts a partir do nível 50 (servidor/eco-nivel.sql): no 49 não nasce e o botão recusa; no 50 nasce, desliga e liga; o número da configuração manda;
// a volta deixa o servidor como era.  node servidor/teste/eco-nivel.cjs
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
 r=await caca(1500);assert(r.eco,'nenhum Eco em 1500 minutos no 50');assert.equal(r.eco.nivel,50);const m=await um(`select unidades from ${P}cat_criaturas where id=$1`,[r.eco.tipo]);assert.equal(Number(r.eco.max),Math.round((42*50+Number(m.unidades)*.6)*8),'a força não mudou');assert.equal(r.eco.area,area);caso('no 50 nasce um Eco do nível 50, com a mesma conta de vida de antes')
 assert.equal((await u.jogo('ecos',{ligar:false})).erro??undefined,undefined);assert.equal((await heroi()).ecos.on,false);r=await caca(20);assert.equal(r.sorteios,0);caso('desligar continua valendo')
 for(const [n,ok] of [[149,true],[150,true],[200,true]]){await nivel(n,true);r=await caca(3);assert(ok===r.sorteios>0||!!r.eco,'nível '+n)};caso('149, 150 e 200 seguem com Eco')

 // O número da configuração manda, e rodar o script de novo não desfaz uma troca
 await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{eco,nivel}','80') where chave='salas'`);await nivel(79,true);assert.equal((await caca(5)).sorteios,0);assert.equal((await u.jogo('ecos',{ligar:true})).erro,'nivel_baixo');await nivel(80,true);r=await caca(3);assert(r.sorteios>0||r.eco)
 const com=(await um(JOGO)).d;await b.db.exec(ler('eco-nivel.sql'));assert.equal((await um(JOGO)).d,com);assert.equal((await um(CFG)).valor.eco.nivel,80);caso('o nível troca só na configuração')

 // Volta
 const z=await criar({url:process.env.RP_PG_URL,trancar:true,ordem:ULTIMOS.filter(f=>f!=='eco-nivel')});await z.db.exec(ler('defesas.sql'));if(ULTIMOS.includes('venda-na-caca'))await z.db.exec(ler('venda-na-caca.sql'))
 await b.db.exec(ler('desfazer-eco-nivel.sql'));await b.db.exec(ler('desfazer-eco-nivel.sql'));assert.equal((await um(JOGO)).d,(await z.sql(JOGO))[0].d,'a função volta palavra por palavra');assert.equal((await um(CFG)).valor.eco.nivel,undefined)
 console.log('md5 sem a mudança:',(await z.sql(`select md5(prosrc) m,length(prosrc) n from pg_proc where oid='${P}jogo_command(text,jsonb)'::regprocedure`))[0]);await z.fechar()
 await nivel(149,true);assert.equal((await caca(5)).sorteios,0);await nivel(150,true);r=await caca(3);assert(r.sorteios>0||r.eco);caso('volta: de novo só no 150')
 await b.db.exec(ler('eco-nivel.sql'));console.log('md5 com a mudança:',await um(`select md5(prosrc) m,length(prosrc) n from pg_proc where oid='${P}jogo_command(text,jsonb)'::regprocedure`))
 await b.fechar();console.log('Ecos no nível 50, servidor: tudo certo')
})().catch(e=>{console.error(e);process.exit(1)})
