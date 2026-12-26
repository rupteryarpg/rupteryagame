// Efeito do conjunto completo (passivas.json → `cheios`): os 16 conjuntos de classe têm um, cada um diferente do outro da mesma classe; acende só com o
// conjunto inteiro do mesmo nome; a mana (fonte e custo menor) dá a mesma conta no jogo e no servidor e não vale no PvP; vida, escudo e esquiva fazem o que
// a frase promete; a volta deixa o banco como era.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),J=JSON.stringify
const C=JSON.parse(arq('../passivas.json')),{D,E}=require('../../ferramentas/confere-donos.cjs'),CLASSES=['glad','viking','dwarf','monk','arch','mage','pyro','clerig']
// passivas.js no Node, com relógio, herói e mundo de mentira.
const ctx={worldTime:100,PVP:false,log:()=>{},RPMales:{cura:n=>n},guarda:{}},janela={RPMales:ctx.RPMales,RPWorld:{pvp:()=>ctx.PVP}}
const heroi=(cheio,o={})=>ctx.p={id:'x',x:0,y:0,hp:1000,maxhp:1000,mp:0,maxmp:2000,rpg:{cheio},...o}
Object.assign(ctx,{float:(x,y,t)=>ctx.fala.push(String(t)),fala:[],tileDistance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/32,Frontier:{town:()=>ctx.CIDADE},CIDADE:false,ganha:(p,k,n)=>{p[k]=Math.min(p['max'+k],p[k]+n)},localStorage:{getItem:k=>ctx.guarda[k]??null,setItem:(k,v)=>{ctx.guarda[k]=String(v)}}})
const RP=new Function('window','ctx','with(ctx){'+arq('../passivas.js').replace('/* @json passivas.json */null',()=>J(C))+';return RPPassivas}')(janela,ctx)
const pecas=id=>E.filter(i=>i.setId===id&&i.slot),veste=id=>Object.fromEntries(pecas(id).map(i=>[i.slot,i.id])),anda=(s,passo=.1)=>{for(let i=0;i<Math.round(s/passo);i++){ctx.worldTime+=passo;RP.tick(passo)}}
;(async()=>{
 const r=require('../gerar-passivas.cjs').gera();assert.equal(arq('set-completo.sql'),r.cheia,'rode node servidor/gerar-passivas.cjs');assert.equal(arq('desfazer-set-completo.sql'),r.cheiaVolta)
 const caso=t=>console.log('ok · '+t)
 {// tabela: dezesseis, dois por classe, nomes e frases sem repetir dentro da classe, Mítico com mais peso, nenhum é dano
  const ids=CLASSES.flatMap(h=>C.sets[h].ids);assert.deepEqual(Object.keys(C.cheios).sort(),[...ids].sort());assert.equal(new Set(Object.values(C.cheios).map(g=>g.nome)).size,16)
  for(const h of CLASSES){const [l,m]=C.sets[h].ids.map(i=>C.cheios[i]);assert.notEqual(RP.textoCheio(C.sets[h].ids[0]),RP.textoCheio(C.sets[h].ids[1]));assert(m.media>l.media,h)}
  for(const id of ids){const t=RP.textoCheio(id);assert(!/[{}]|undefined/.test(t),t);assert(!/mais dano|\+\d+% de dano/.test(t),t)}caso('16 conjuntos de classe, cada um com o seu efeito, e nenhum é dano')}
 const b=await criar({trancar:true}),sql=(q,v)=>b.sql(q,v),ficha=async(eq,f={mp:2000})=>(await sql(`select ${P}passiva_ficha($2::jsonb,$1::jsonb) f`,[J({equipment:eq}),J(f)]))[0].f
 {// acende só inteiro, com o nome certo, dos dois lados; faltar uma peça, misturar os dois da classe ou repetir o anel não acende
  for(const h of CLASSES)for(const [s,id] of C.sets[h].ids.entries()){const eq=veste(id),l=pecas(id),n=RP.inteiro(id);assert.equal(l.length,n);assert.equal(n,h==='dwarf'?8:9)
   const f=await ficha(eq);assert.equal(f.cheio.k,id.slice(4));assert.equal(RP.completo(l),id);assert.equal(f.passiva,Math.round(RP.media(RP.conta(l),id)*100)/100);assert(f.passiva>Math.round(RP.media(RP.conta(l))*100)/100)
   for(const x of l){const m=l.filter(i=>i!==x),e={...eq};delete e[x.slot];assert.equal((await ficha(e)).cheio,undefined);assert.equal(RP.completo(m),null)}
   const outro=pecas(C.sets[h].ids[1-s]).find(i=>i.slot==='helmet');assert.equal((await ficha({...eq,helmet:outro.id})).cheio,undefined);assert.equal(RP.completo([...l.filter(i=>i.slot!=='helmet'),outro]),null)
   const e={...eq,ring2:eq.ring};delete e.neck;assert.equal((await ficha(e)).cheio,undefined);assert.equal(RP.completo([...l.filter(i=>i.slot!=='neck'),l.find(i=>i.slot==='ring')]),null)}
  for(const k of ['kharveth','vorgath','morvane'])for(const id of C.sets[k].ids)assert.equal((await ficha(veste(id))).cheio,undefined)
  caso('acende só com o conjunto inteiro do mesmo nome; com uma a menos, misturado ou com dois anéis iguais, não')}
 {// mana: a do servidor, pelo pedido de verdade, igual à do jogo; no PvP volta ao normal
  const novo=async(h,id)=>{const u=await b.usuario();u.h=h;await u.jogo('join',{class_id:h,nick:'Cheio '+(CLASSES.indexOf(h)+100)});await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,J({level:80,equipment:veste(id),bag:[]})]);u.r=await u.jogo('join',{class_id:h,nick:'Cheio '+(CLASSES.indexOf(h)+100)});return u}
  const usa=async(u,f,usos,passou,st={})=>(await b.como(u,`select r.st,r.recusas from ${P}registrar_usos($1::jsonb,$2,$3::jsonb,$4::jsonb,$5::numeric) r`,[J(st),u.h,J({...f,nivel:80}),J(usos),passou]))[0]
  const mago=await novo('mage','set-magistrado-de-arka'),f=mago.r.ficha,max=+f.mp;assert.equal(f.cheio.k,'magistrado-de-arka');assert(Math.abs(+f.cheio.fonte-max*.005)<.001)
  const com=await usa(mago,f,[],10,{mp:100}),sem=await usa(mago,{...f,cheio:undefined},[],10,{mp:100});assert(Math.abs(com.st.mp-sem.st.mp-max*.05)<.02,'10 s: '+com.st.mp+' contra '+sem.st.mp)
  heroi('set-magistrado-de-arka',{maxmp:max,mp:100});anda(10);assert(Math.abs(ctx.p.mp-100-(com.st.mp-sem.st.mp))<max*.001,'jogo '+(ctx.p.mp-100))
  const pyro=await novo('pyro','set-incendiario-de-arka'),g=pyro.r.ficha,mp=+g.mp,[q]=await sql(`select custo from ${P}cat_habilidades where heroi='pyro' and tecla='q'`),cheioCusto=+q.custo+Math.round(mp*.02);assert.equal(+g.cheio.poupa,20)
  const a=await usa(pyro,g,[['q',0]],0,{mp}),z=await usa(pyro,{...g,cheio:undefined},[['q',0]],0,{mp});assert.deepEqual(a.recusas,[]);assert.equal(mp-z.st.mp,cheioCusto);heroi('set-incendiario-de-arka');assert.equal(mp-a.st.mp,Math.round(cheioCusto*RP.poupa()));assert.equal(RP.poupa(),.8)
  for(const u of [mago,pyro]){await u.jogo('sync',{class_id:u.h,x:1040,y:784,dir:3,level:80});assert.equal((await sql(`update ${P}players set hunt_pvp=true where user_id=$1 returning 1`,[u.id])).length,1)}
  assert.equal((await usa(mago,f,[],10,{mp:100})).st.mp,sem.st.mp);assert.equal((await usa(pyro,g,[['q',0]],0,{mp})).st.mp,z.st.mp);ctx.PVP=true;assert.equal(RP.poupa(),1);heroi('set-magistrado-de-arka',{mp:0});anda(4);assert.equal(ctx.p.mp,0);ctx.PVP=false
  caso('mana: Fonte de Arka devolve '+(com.st.mp-sem.st.mp).toFixed(0)+' em 10 s e o Q do Incendiário cai de '+cheioCusto+' para '+(mp-a.st.mp)+', igual nos dois lados; no PvP não vale')}
 {// o que age no jogo: cada frase, com os números dela
  const G=id=>C.cheios['set-'+id],novo=(id,o)=>{RP.zera();ctx.fala.length=0;return heroi('set-'+id,o)}
  novo('guarda-real-de-eldravya');assert.equal(RP.firme(),.92);novo('trovao-de-skaldheim');assert.equal(RP.firme(),1);ctx.p.hp=499;assert.equal(RP.firme(),.8)
  novo('mestre-de-ryukuzan');assert.equal(RP.esquiva(),8);novo('crepusculo-de-sylvaren');assert.equal(RP.esquiva(),15)
  for(const [id,cap,volta] of [['mestre-ferreiro-de-thrundar',80,12],['arquimago-de-arka',150,10]]){novo(id);RP.tick(.1);assert.equal(RP.escudo(),cap);assert.equal(RP.recebe(50),0);assert.equal(RP.escudo(),cap-50);assert.equal(RP.recebe(cap),50);assert.equal(RP.recebe(30),30);anda(volta-1);assert.equal(RP.escudo(),0);anda(1.2);assert.equal(RP.escudo(),cap);ctx.CIDADE=true;RP.tick(.1);assert.equal(RP.escudo(),0);ctx.CIDADE=false}
  novo('campeao-de-eldravya',{hp:500});assert.equal(RP.recebe(100),100);assert.equal(RP.recebe(200),0);assert.equal(RP.escudo(),50);anda(10.2);assert.equal(RP.escudo(),0);assert.equal(RP.recebe(200),200);anda(20);assert.equal(RP.recebe(200),0)
  novo('jarl-de-skaldheim',{hp:500});RP.abateu({x:64,y:0,cfg:{}});assert.equal(ctx.p.hp,530);RP.abateu({x:9999,y:0,cfg:{}});RP.abateu({x:64,y:0,cfg:{dev:true}});assert.equal(ctx.p.hp,530)
  novo('dragao-de-ryukuzan',{hp:500});for(const k of ['a','q','r'])RP.uso(k,{});assert.equal(ctx.p.hp,580)
  novo('forja-viva-de-thrundar',{hp:500});anda(5);assert.equal(ctx.p.hp,500);ctx.p.batalhaEm=ctx.worldTime;anda(4.5);assert(Math.abs(ctx.p.hp-545)<2,ctx.p.hp);anda(5);assert(ctx.p.hp<=551)
  novo('luar-de-sylvaren',{hp:500});ctx.p.batalhaEm=ctx.worldTime;anda(3.8);assert.equal(ctx.p.hp,500);anda(5.2);assert(Math.abs(ctx.p.hp-600)<3,ctx.p.hp)
  novo('senhor-das-cinzas',{hp:0});ctx.guarda={};assert.equal(RP.salva(),true);assert.equal(ctx.p.hp,300);assert.equal(ctx.p.immune,ctx.worldTime+2);ctx.p.hp=0;assert.equal(RP.salva(),false);ctx.guarda={'rp-set-renasce:x':String(Date.now()-1)};assert.equal(RP.salva(),true)
  novo('sacerdotisa-de-kadesh-ael');assert.equal(RP.curaMais(),25);novo('anjo-hazael');RP.sobrou(120);assert.equal(RP.escudo(),120);RP.sobrou(500);assert.equal(RP.escudo(),200);assert.equal(RP.recebe(150),0);anda(10.2);assert.equal(RP.escudo(),0)
  // no PvP e sem conjunto, nada age; quem está caído também não
  for(const id of Object.keys(C.cheios)){RP.zera();heroi(id,{hp:100});ctx.PVP=true;RP.tick(.1);assert.equal(RP.recebe(80),80);assert.deepEqual([RP.firme(),RP.esquiva(),RP.curaMais(),RP.poupa(),RP.salva()],[1,0,0,1,false]);RP.sobrou(50);assert.equal(RP.escudo(),0);ctx.PVP=false;ctx.p.dead=true;assert.equal(RP.salva(),false)}
  heroi(null);RP.tick(.1);assert.equal(RP.recebe(80),80);void G;caso('os 14 efeitos de vida, escudo, cura e esquiva fazem o que a frase diz, e nada age no PvP, na cidade ou sem o conjunto')}
 {// rodar de novo não muda nada; a volta deixa tudo como era
  const FUNCOES=`select p.proname||'('||pg_get_function_identity_arguments(p.oid)||')' n,md5(pg_get_functiondef(p.oid)) h from pg_proc p where p.pronamespace in('rp_pixel_private'::regnamespace,'public'::regnamespace) and p.prokind='f' order by 1`,TAB=`select chave,valor from ${P}cat_config order by 1`
  const f=await sql(FUNCOES),t=await sql(TAB);await b.db.exec(arq('set-completo.sql'));assert.deepEqual(await sql(FUNCOES),f);assert.deepEqual(await sql(TAB),t);await b.db.exec(arq('desfazer-set-completo.sql'))
  const z=await criar({trancar:true,ordem:ULTIMOS.filter(x=>x!=='set-completo')});assert.deepEqual(await sql(FUNCOES),await z.sql(FUNCOES));assert.deepEqual(await sql(TAB),await z.sql(TAB));await z.fechar();await b.db.exec(arq('desfazer-set-completo.sql'));await b.db.exec(arq('set-completo.sql'));assert.deepEqual(await sql(FUNCOES),f);caso('rodar de novo não muda nada e a volta devolve tudo')}
 await b.fechar();console.log('OK set-completo');process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
