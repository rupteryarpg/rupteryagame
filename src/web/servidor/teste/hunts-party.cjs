// hunts-party.sql: a hunt endurece com a party e com a diferença de nível, cada um recebe a sua parte, quem está parado, longe ou morto não conta nem recebe,
// a tela faz a mesma conta do servidor e a volta deixa tudo como era. Num banco local: node servidor/teste/hunts-party.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),{leia,...C}=JSON.parse(ler('../calibragem.json'))
;(async()=>{
 const b=await criar(),um=async(q,v)=>(await b.sql(q,v))[0],cal=async()=>(await um(`select valor v from ${P}cat_config where chave='calibragem'`)).v
 const poeCal=(k,o)=>b.sql(`update ${P}cat_config set valor=jsonb_set(valor,array[$1],(valor->$1)||$2::jsonb) where chave='calibragem'`,[k,JSON.stringify(o)])
 assert.deepEqual(await cal(),C,'os números do SQL são os de calibragem.json')
 // A curva da tela é a do servidor, em todos os níveis.
 const w={};vm.runInNewContext(ler('../calibragem.js'),{window:w,p:null,MOB_TYPES:{},log(){},document:{}});w.RPCalibragem.receber(C)
 const curva=await b.sql(`select h,m,${P}nivel_golpe($1,h,m)::float8 v from unnest(array[1,8,20,35,60,99,130,200]) h,generate_series(1,220,3) m`,[JSON.stringify(C)])
 for(const {h,m,v} of curva){assert(Math.abs(w.RPCalibragem.golpe(h,m)-v)<1e-9,h+' contra '+m);if(m<=h+C.nivel.folga)assert.equal(v,1);assert(v>0&&v<=1)}
 for(const h of [1,20,60,130])for(let m=h,a=1;m<h+80;m++){const v=w.RPCalibragem.golpe(h,m);assert(v<=a+1e-12,'mais longe, nunca vale mais');a=v}
 // ---------- heróis e monstros ----------
 let conta=0
 async function entra(h,nivel){const u=await b.usuario();u.h=h;u.n=0;u.nick='Hunt '+(++conta);await u.jogo('join',{class_id:h,nick:u.nick})
  await b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,JSON.stringify({level:nivel,equipment:{}})]);const r=await u.jogo('join',{class_id:h,nick:u.nick});assert.deepEqual(r.calibragem,await cal())
  u.x=1040;u.y=784;u.sync=(x={})=>u.jogo('sync',{class_id:h,x:u.x,y:u.y,dir:3,vida:300,...x});await u.sync()
  // sem crítico nem sangramento: o golpe é sempre o mesmo
  return u}
 const reto=u=>b.sql(`update ${P}combate set ficha=ficha||'{"crit":0,"sangra":0}',ficha_ate=now()+interval '1 day' where user_id=$1`,[u.id])
 const vaga=k=>b.criaturas.find(c=>c[1]===k),nomeDe=async n=>(await um(`select c.id from ${P}cat_criaturas c join ${P}olimpo_spawns s on s.kind=c.id where s.hy/64=17 and s.i<20000 and c.nivel=$1 limit 1`,[n])).id
 const perto=async(u,c,dx=32)=>{u.x=c[2]*32+16+dx;u.y=c[3]*32+16;await b.sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,u.x,u.y]);await u.sync()}
 const linha=async(u,i)=>i+100000*(await um(`select copia from ${P}players where user_id=$1`,[u.id])).copia
 const MIL=1e7,novo=async(u,i,hp=MIL)=>{const l=await linha(u,i);return (await um(`update ${P}olimpo_spawns set maxhp=$3,hp=$4,wakes=null,x=null,y=null,generation=(select g from generate_series(generation,generation+99) g where ${P}elite_grade($2,g)=0 limit 1) where i=$1 returning generation g`,[l,i,MIL,hp])).g}
 // Quanto da vida do monstro um golpe básico tira, em partes de dez milhões.
 async function tira(u,i){await reto(u);await b.passar(u,30);const g=await novo(u,i);const r=await u.sync({batch:++u.n,usos:[['a',0]],hits:[[i,g,1]]});return {v:MIL-(await um(`select hp from ${P}olimpo_spawns where i=$1`,[await linha(u,i)])).hp,cal:r.cal}}
 async function mata(u,i){await reto(u);await b.passar(u,30);const g=await novo(u,i,1);return u.sync({batch:++u.n,usos:[['a',0]],hits:[[i,g,1]]})}
 const luta=u=>b.sql(`update ${P}combate set estado=estado||jsonb_build_object('luta',extract(epoch from clock_timestamp())) where user_id=$1`,[u.id]),igual=(a,q,m)=>assert(Math.abs(a/q-1)<.004||a>1e4&&Math.abs(a-q)<4000,m+': '+a+' e '+q) // o servidor arredonda o dano: até meio ponto em 1.375 de vida
 const junta=async(...us)=>{const g=(await um(`insert into ${P}parties(leader_id) values($1) returning id`,[us[0].id])).id;for(const u of us)await b.sql(`insert into ${P}party_members(user_id,party_id) values($1,$2)`,[u.id,g]);for(const u of us)await u.sync();return g}
 const k48=await nomeDe(48),k32=await nomeDe(32),alto=vaga(k48),baixo=vaga(k32)
 // Sozinho: nível certo não sente nada; nível 20 contra um 48 sente a curva, só na vida que tira.
 const A=await entra('glad',45),B=await entra('monk',45),D=await entra('arch',45),N=await entra('glad',20)
 await perto(A,alto);const solo=await tira(A,alto[0]);assert.equal(solo.cal,undefined)
 await poeCal('nivel',{ligado:false});igual((await tira(A,alto[0])).v,solo.v,'no nível certo a regra não pesa')
 await perto(N,alto);const cru=(await tira(N,alto[0])).v;await poeCal('nivel',{ligado:true});igual((await tira(N,alto[0])).v,cru*w.RPCalibragem.golpe(20,48),'20 contra 48')
 const pago=(await mata(A,alto[0])).premios[0];assert.equal(pago.partes,1);assert.equal(pago.juntos,undefined)
 // Dupla e trio: a mesma pancada tira menos, na conta de calibragem.json, para os dois lados.
 await junta(A,B);for(const u of [A,B]){await perto(u,alto);await luta(u)}
 let r=await tira(A,alto[0]);assert.equal(r.cal,2);igual(r.v,solo.v*100/C.party.vida[1],'dupla')
 // Cada um recebe a XP da sua faixa, uma vez só, e as chances de queda não entram na conta.
 await luta(B);r=await mata(A,alto[0]);assert.equal(r.premios.length,1);assert.equal(r.premios[0].juntos,2);const serie=p=>p.xp/(1+Math.min(20,(p.serie-1)*4)/100);igual(serie(r.premios[0]),serie(pago)*C.party.xp[1]/100,'XP de quem matou')
 const rb=(await B.sync()).premios;assert.equal(rb.length,1);assert.equal(rb[0].juntos,2);igual(serie(rb[0]),serie(pago)*C.party.xp[1]/100,'XP do parceiro');assert.equal((await B.sync()).premios.length,0)
 // Quem para de lutar, vai para longe ou morre: o monstro volta a ser o de um só, e ele não recebe.
 for(const [nome,faz] of [['parado',()=>b.passar(B,C.party.luta+5)],['longe',async()=>{await perto(B,alto,alto[2]>32?-700:700);await luta(B)}],['morto',async()=>{await perto(B,alto);await luta(B);await b.sql(`update ${P}combate set estado=estado||jsonb_build_object('morte',jsonb_build_object('em',extract(epoch from clock_timestamp())),'vivo_em',0) where user_id=$1`,[B.id])}]]){
  await faz();r=await tira(A,alto[0]);assert.equal(r.cal,undefined,nome);igual(r.v,solo.v,nome);r=await mata(A,alto[0]);assert.equal(r.premios[0].juntos,undefined);assert.equal((await um(`select count(*)::int n from ${P}olimpo_shares where owner_id=$1`,[B.id])).n,0,nome+' não recebe')}
 await b.sql(`update ${P}combate set estado=estado-'morte' where user_id=$1`,[B.id])
 await b.sql(`insert into ${P}party_members(user_id,party_id) select $1,party_id from ${P}party_members where user_id=$2`,[D.id,A.id]);for(const u of [A,B,D]){await u.sync();await perto(u,alto);await luta(u)}
 r=await tira(A,alto[0]);assert.equal(r.cal,3);igual(r.v,solo.v*100/C.party.vida[2],'trio');for(const u of [B,D])await luta(u);await mata(A,alto[0]);for(const u of [B,D]){const q=(await u.sync()).premios;assert.equal(q.length,1);igual(serie(q[0]),serie(pago)*C.party.xp[2]/100,'XP no trio')}
 // Mapa PvP: o monstro é o mesmo para todos. Quem é de fora da party bate com a conta de quem está sozinho.
 const F=await entra('glad',60),G=await entra('glad',60),H=await entra('glad',60);await junta(G,H);for(const u of [F,G,H])await b.sql(`update ${P}players set copia=0,hunt_pvp=true,x=$2,y=$3 where user_id=$1`,[u.id,u.x=alto[2]*32+48,u.y=alto[3]*32+16])
 for(const u of [F,G,H]){await u.sync();await luta(u)}const pf=await tira(F,alto[0]);await luta(H);const pg=await tira(G,alto[0]);assert.equal((await um(`select copia c from ${P}players where user_id=$1`,[F.id])).c,0);assert.equal(pf.cal,undefined);assert.equal(pg.cal,2);igual(pg.v,pf.v*100/C.party.vida[1],'mapa PvP')
 // Dungeon, ruptura e quest (vagas 20000 em diante) ficam de fora.
 assert.deepEqual((await um(`select ${P}caca_paga($1,20010,3) r`,[JSON.stringify(C)])).r,{});assert.deepEqual((await um(`select ${P}caca_paga($1,10,3) r`,[JSON.stringify(C)])).r,{xpparty:C.party.xp[2]/100,ouroparty:C.party.ouro[2]/100,equip_pt:.7,mat_pt:.75})
 // Desligar a party em cat_config volta à regra de antes, sem publicar: mesma vida, recompensa dividida, e o parado também recebe a parte dele.
 await poeCal('party',{ligado:false});await b.passar(D,60);r=await tira(A,alto[0]);assert.equal(r.cal,undefined);igual(r.v,solo.v,'desligado');r=await mata(A,alto[0]);assert.equal(r.premios[0].partes,3);igual(serie(r.premios[0]),serie(pago)/3,'dividido');assert.equal((await D.sync()).premios[0].partes,3);await poeCal('party',{ligado:true})
 // Ninguém de fora chama as funções; rodar de novo não muda nada nem apaga os números calibrados; a volta deixa tudo como era.
 for(const papel of ['anon','authenticated'])for(const f of ['nivel_golpe(jsonb,int,int)','caca_junto('+P+'players,jsonb,timestamptz)','caca_paga(jsonb,int,int)'])assert.equal((await um(`select has_function_privilege($1,$2,'execute') v`,[papel,P+f])).v,false)
 await b.fechar()
 // Reversões antigas devem usar o esquema da época, antes de saque-unificado alterar premiar.
 {
 const b=await criar({ordem:require('./banco.cjs').ULTIMOS}),um=async(q,v)=>(await b.sql(q,v))[0]
 const cal=async()=>(await um(`select valor v from ${P}cat_config where chave='calibragem'`)).v
 const C=await cal(),poeCal=(k,o)=>b.sql(`update ${P}cat_config set valor=jsonb_set(valor,array[$1],(valor->$1)||$2::jsonb) where chave='calibragem'`,[k,JSON.stringify(o)])
 const A=await b.usuario();A.nick='Historico';A.sync=()=>A.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:300})
 await A.jogo('join',{class_id:'glad',nick:A.nick})
 const f=async()=>JSON.stringify(await b.sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)) d from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f' order by 1`)),com=await f();await b.db.exec(ler('desfazer-pets-trinta.sql'))/* entra por último */;const semPets=await f();await poeCal('party',{vida:[100,170,240]});await b.db.exec(ler('hunts-party.sql'));await b.db.exec(ler('defesas.sql'));assert.equal(await f(),semPets);assert.deepEqual((await cal()).party.vida,[100,170,240])
 await b.db.exec(ler('desfazer-defesas.sql'));await b.db.exec(ler('desfazer-xp-do-55.sql'));await b.db.exec(ler('desfazer-hunts-60-a-100.sql'));await b.db.exec(ler('desfazer-runas.sql'));await b.db.exec(ler('desfazer-hunts-party.sql'));const sem=await f();await b.db.exec(ler('desfazer-hunts-party.sql'));assert.equal(await f(),sem);assert.equal((await um(`select count(*)::int n from ${P}cat_config where chave='calibragem'`)).n,0);assert(!/hunts-party|caca_junto/.test((await um(`select prosrc s from pg_proc where oid='${P}jogo_command(text,jsonb)'::regprocedure`)).s))
 assert.equal((await A.jogo('join',{class_id:'glad',nick:A.nick})).calibragem,undefined);await A.sync();await b.db.exec(ler('hunts-party.sql'));await b.db.exec(ler('runas.sql'));await b.db.exec(ler('hunts-60-a-100.sql'));await b.db.exec(ler('xp-do-55.sql'));await b.db.exec(ler('defesas.sql'));assert.equal(await f(),semPets);await b.db.exec(ler('pets-trinta.sql'));assert.equal(await f(),com);assert.deepEqual(await cal(),C)
 await b.fechar()
 }
 console.log('Hunts em party: curva igual na tela e no servidor, dupla e trio, quem conta e quem recebe, mapa PvP, desligar, volta e reaplicação certas');process.exit(0)
})().catch(e=>{console.log('FALHOU',String(e.stack||e).slice(0,1500));process.exit(1)})
