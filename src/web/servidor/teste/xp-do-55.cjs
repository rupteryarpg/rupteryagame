// xp-do-55.sql: do 55 em diante cada nível pede 5 vezes mais, igual no jogo e no servidor; ninguém muda de nível nem vê a barra andar; quem descansa em casa
// não ganha nada com a troca; dungeon e chefe pagam pelo nível do herói, com teto; e a volta. Num banco local: node servidor/teste/xp-do-55.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const {leia,...C}=JSON.parse(ler('../calibragem.json')),X=C.xp
// A tela: xpDoNivel (game.js) e os prêmios (calibragem.js), com os números que o servidor manda.
const w={},ctx={window:w,p:{level:1},MOB_TYPES:{},log(){},document:{}};vm.runInNewContext(ler('../calibragem.js')+'\n'+ler('../game.js').match(/function xpDoNivel\(n\)\{[^\n]+\}/)[0]+'\nwindow.xpDoNivel=xpDoNivel',ctx)
const tela=w.xpDoNivel,antiga=n=>{const b=50*n*n-150*n+200;return n>=55&&n<=100?Math.floor((b*(945+4*(n-55))+450)/900):n>100&&n<112?606500:b}
;(async()=>{
 const b=await criar({ordem:ULTIMOS.filter(s=>s!=='xp-do-55')}),um=async(q,v)=>(await b.sql(q,v))[0],sql=ler('xp-do-55.sql'),volta=ler('desfazer-xp-do-55.sql')
 const funcoes=async()=>JSON.stringify(await b.sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)) d from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f' order by 1`)),cal=async()=>(await um(`select valor v from ${P}cat_config where chave='calibragem'`)).v
 for(const n of [1,54,55,100,111,112,200])assert.equal(tela(n),antiga(n),'sem os números do servidor a tela usa a conta de antes')
 // Heróis de todo nível, e um com a conta aberta e outro herói descansando em casa.
 const NIVEIS=[1,30,54,55,56,60,99,100,101,111,112,150,199,200],PARTES=[0,.001,.37,.5,.9999],contas=[]
 for(const n of NIVEIS){const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Curva '+n});contas.push(u)
  await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters}',$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify(Object.fromEntries(['glad','arch','mage','monk','pyro'].map((c,i)=>[c,{level:n,xp:Math.floor(antiga(n)*PARTES[i]),gold:7}])))])}
 const casa=contas[NIVEIS.indexOf(60)];await b.sql(`insert into ${P}casas(user_id,descanso) values($1,'monk') on conflict(user_id) do update set descanso='monk'`,[casa.id]);await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad,xp}','90000'),lease=$2 where user_id=$1`,[casa.id,casa.lease])
 const herois=async()=>(await b.sql(`select w.user_id,w.data->'characters' c,w.rev from ${P}world_accounts w order by 1`))
 const f0=await funcoes(),c0=await cal(),antes=await herois();await b.db.exec(sql);const depois=await herois(),f1=await funcoes()
 const semNivel=({nivel,...r})=>r /* `nivel` é de defesas.sql, que entra depois */;assert.deepEqual(semNivel(await cal()),semNivel(C),'os números do SQL são os de calibragem.json');w.RPCalibragem.receber(C)
 let mexidas=0;for(const [i,a] of antes.entries()){const d=depois[i],n=a.c.glad.level;for(const c of Object.keys(a.c)){assert.equal(d.c[c].level,n,'ninguém muda de nível');assert.equal(d.c[c].gold,a.c[c].gold)
   assert.equal(d.c[c].xp,n<55?a.c[c].xp:a.c[c].xp*X.vezes,'a barra fica no lugar: '+n+' '+c);assert(d.c[c].xp<tela(n))}if(d.rev!==a.rev)mexidas++}
 assert.equal(mexidas,NIVEIS.filter(n=>n>=55).length,'só mexe em quem passou do 55')
 await b.db.exec(sql);assert.deepEqual(await herois(),depois,'rodar de novo não mexe em ninguém');assert.equal(await funcoes(),f1)
 // A curva: a do jogo é a do servidor; igual à de antes até o 54, 5 vezes do 55 em diante, e nunca desce.
 const curva=async v=>{const l=await b.sql(`select n,${P}proximo_nivel(n) x,${P}casa_xp_total(n,0) t from generate_series(1,400) n order by n`);let soma=0
  for(const {n,x,t} of l){assert.equal(x,antiga(n)*(n<55?1:v),'nível '+n);assert.equal(x,tela(n),'jogo e servidor no nível '+n);assert.equal(Number(t),soma,'total até o '+n);soma+=x;if(n>1)assert(x>=l[n-2].x,'nunca custa menos que o anterior: '+n)}}
 await curva(X.vezes)
 // Trocar o número num lugar só, e voltar: a barra de todo mundo acompanha.
 await b.sql(`select ${P}curva_xp(3)`);assert.equal((await cal()).xp.vezes,3);w.RPCalibragem.receber(await cal());await curva(3);for(const [i,a] of antes.entries())for(const c of Object.keys(a.c))assert.equal((await herois())[i].c[c].xp,a.c[c].xp*(a.c[c].level<55?1:3))
 await b.sql(`select ${P}curva_xp($1)`,[X.vezes]);w.RPCalibragem.receber(await cal());const denovo=await herois();for(const [i,d] of depois.entries())assert.deepEqual(denovo[i].c,d.c)
 for(const ruim of [0,21,null])await assert.rejects(()=>b.sql(`select ${P}curva_xp($1::int)`,[ruim]))
 // Subir de nível: a XP do nível antigo já não basta; a nova basta. Morrer tira a mesma XP de antes, em todo nível, com e sem bênção.
 const u=casa; // sem conta aberta daqui em diante: mexer na XP à mão não vale como caçada para quem descansa
 await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad,xp}',to_jsonb($2::int)),lease=null where user_id=$1`,[u.id,antiga(60)+1])
 assert.equal(X.morte,1);for(const n of [11,40,54,55,60,100,111,150,199]){const m=async mais=>(await um(`select r.heroi h,r.detalhe d from ${P}custo_morte($1) r`,[JSON.stringify({level:n,xp:tela(n)-1,...mais})])),r=await m({});assert.equal(r.d.perdeu,Math.ceil(antiga(n)*.1),'morte no '+n);assert.equal(r.h.level,n);assert.equal(r.h.xp,tela(n)-1-r.d.perdeu);const b2=await m({bencao:true});assert.equal(b2.d.perdeu,0);assert.equal(b2.h.xp,tela(n)-1)
  const z=await m({xp:0});assert.equal(z.h.level,n-1,'sem barra, cai um nível, como sempre');assert.equal(z.h.xp,tela(n-1)-r.d.perdeu)}
 await b.sql(`update ${P}cat_config set valor=jsonb_set(valor,'{xp,morte}','5') where chave='calibragem'`);assert.equal((await um(`select (r.detalhe->>'perdeu')::int p from ${P}custo_morte('{"level":60,"xp":500000}') r`)).p,Math.ceil(antiga(60)*5*.1));await b.sql(`update ${P}cat_config set valor=jsonb_set(valor,'{xp,morte}','1') where chave='calibragem'`)
 // Os prêmios: a tela promete o que o servidor paga, em todo nível; nunca mais que o teto; nunca dois níveis de uma vez.
 const M=n=>22+11*n;for(const [que,grau] of [...X.dungeon.map((_,g)=>['dungeon',g]),['sala',0],['ruptura',0],['eco',0]]){const l=await b.sql(`select n,${P}xp_do_feito($1,n,$2) x from generate_series(1,200) n`,[que,grau]),q=que==='dungeon'?X.dungeon[grau]:X[que]
  for(const {n,x} of l){ctx.p.level=n;assert.equal(x,w.RPCalibragem.feito(que,grau),que+' '+n);assert.equal(x,Math.floor(Math.min(q*M(n),tela(n)*X.teto/100)));assert(x<=tela(n)*X.teto/100&&x>0)}}
 // Dungeon: abrir o baú paga conforme a raridade, sobe de nível quando completa e deixa o resto na barra.
 const bau=async(lv,xp,g)=>(await um(`select q.c,q.premio p from ${P}dungeon_bau($1,'mage',$2,$3,12) q`,[JSON.stringify({level:lv,xp,gold:0,bag:[]}),JSON.stringify({espacos:90,dungeon:{raridade:g+1,ouro:1}}),lv]))
 for(const lv of [30,54,55,80,120,199])for(let g=0;g<4;g++){ctx.p.level=lv;const x=w.RPCalibragem.feito('dungeon',g),r=await bau(lv,0,g);assert.equal(r.p.xp,x);assert.equal(r.p.niveis,0);assert.equal(r.c.level,lv);assert.equal(r.c.xp,x)
  const s=await bau(lv,tela(lv)-1,g);assert.equal(s.p.niveis,1);assert.equal(s.c.level,lv+1);assert.equal(s.c.xp,lv===199?Math.min(x-1,tela(200)-1):x-1)}
 {const r=await bau(200,tela(200)-1,3);assert.equal(r.c.level,200);assert.equal(r.c.xp,tela(200)-1)}
 // Chefe de sala, de ruptura e Eco, pelo mesmo caminho que paga no jogo. Pet e PvP continuam somando por cima.
 const ficha={espacos:0,mp:100},paga=async(lv,quem,modo,eco,mais={},risco=false)=>(await um(`select p.premio p,p.c from ${P}premiar($1,'{}','glad',$2,$3,$4,0,1,$5,$6,$7) p`,[JSON.stringify({level:lv,xp:0,gold:0,kills:0,pots:0,bag:[]}),JSON.stringify({...ficha,...mais}),quem,modo==='eco'?8:-1,risco,modo,eco]))
 for(const lv of [40,60,95,150,199]){ctx.p.level=lv;for(const [quem,modo,eco,que] of [['w_minotaur','sala',null,'sala'],['w_rainha','sala',null,'sala'],['d_rex','sala',lv,'ruptura'],['q_carrasco','sala',lv,'ruptura'],['w_demon','eco',lv,'eco']]){
  const r=await paga(lv,quem,modo,eco);assert.equal(r.p.xp,w.RPCalibragem.feito(que),que+' '+quem+' '+lv);assert.equal(r.p.niveis,0);assert.equal(r.c.xp,r.p.xp)}}
 {ctx.p.level=150;const e=w.RPCalibragem.feito('eco');assert.equal((await paga(150,'w_demon','eco',150,{},true)).p.xp,Math.round(e*1.5),'Eco no mapa PvP');const pet=(await paga(150,'w_demon','sala',null,{pet:{xp:10}})).p.xp;assert(Math.abs(pet-w.RPCalibragem.feito('sala')*1.1)<=1)}
 // Bicho comum e chefe de quest ficam como estavam.
 {const c=await um(`select id,xp from ${P}cat_criaturas where nivel=60 and not chefe limit 1`);assert.equal((await um(`select p.premio p from ${P}premiar('{"level":60,"xp":0,"gold":0,"kills":0,"pots":0,"bag":[]}','{}','glad','{"espacos":0,"mp":100}',$1,33,0,1,false,'caca',null) p`,[c.id])).p.xp,c.xp)}
 for(const papel of ['anon','authenticated'])for(const f of ['nivel_base(int)','curva_xp(int)','xp_do_feito(text,int,int)'])assert.equal((await um(`select has_function_privilege($1,$2,'execute') v`,[papel,P+f])).v,false)
 // Um banco em que alguém trocou o trecho: para com aviso e nada entra. Depois a volta: funções, números, níveis e barras de antes.
 await b.sql(`update ${P}world_accounts w set data=jsonb_set(data,'{characters,glad,xp}',to_jsonb($2::int)) where user_id=$1`,[u.id,90000*X.vezes])
 await b.db.exec(volta);assert.equal(await funcoes(),f0,'funções palavra por palavra');assert.deepEqual(await cal(),c0);const fim=await herois();for(const [i,a] of antes.entries())assert.deepEqual(fim[i].c,a.c);await b.db.exec(volta);assert.equal(await funcoes(),f0)
 const orig=(await um(`select pg_get_functiondef('${P}dungeon_bau(jsonb,text,jsonb,int,int)'::regprocedure) d`)).d;await b.db.exec(orig.replace("'xp',0,'raw',0","'xp',1,'raw',0"));await assert.rejects(()=>b.db.exec(sql),/mudou/);assert.deepEqual(await cal(),c0);assert.deepEqual((await herois()).map(x=>x.c),fim.map(x=>x.c))
 console.log('XP do 55 em diante: '+X.vezes+'× igual no jogo e no servidor, '+NIVEIS.length*PARTES.length+' heróis com o nível e a barra no lugar, descanso intacto, dungeon e chefes pelo nível do herói com teto de '+X.teto+'%, troca do número, volta e reaplicação certas');await b.fechar()
})().catch(e=>{console.error(String(e.stack||e).slice(0,1800));process.exit(1)})
