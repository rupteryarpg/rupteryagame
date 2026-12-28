// Itens por classe no servidor: os donos e as peças novas iguais ao jogo; o recomeço tira só equipamento, com cópia, e volta. A passiva é conferida em
// passiva-do-set.cjs.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const {D,E}=require('../../ferramentas/confere-donos.cjs')
;(async()=>{
 const b=await criar({trancar:true,ordem:ULTIMOS.filter(x=>x!=='monge-chi')}),sql=(q,v)=>b.sql(q,v),caso=t=>console.log('ok · '+t);let contas=0
 const muda=(u,h,o)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,JSON.stringify(o)]),eu=async(u,h)=>(await sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,h]))[0].c
 const novo=async(h,o)=>{const u=await b.usuario();u.h=h;u.nick='Classe '+(100+ ++contas);await u.jogo('join',{class_id:h,nick:u.nick});if(o){await muda(u,h,o);u.r=await u.jogo('join',{class_id:h,nick:u.nick})}return u}
 const cat=new Map((await sql(`select * from ${P}cat_itens where id=base`)).map(i=>[i.id,i])),TODOS=Object.keys(D.role).length

 {let novas=0;for(const i of E){const c=cat.get(i.id);assert(c,i.id);assert.deepEqual(c.classes?[...c.classes].sort():null,[...i.allowed].sort(),i.id);assert.equal(c.raridade,i.rank,i.id);if(D.RPClasses.nova(i.id)){novas++;assert.equal(c.fonte,null);assert.equal(c.loja,null,i.id);assert.equal(c.classes.length,1)}}
  assert.equal(novas,93);assert.equal((await sql(`select count(*)::int n from ${P}cat_itens where split_part(id,'~',1)=any($1)`,[E.filter(i=>D.RPClasses.nova(i.id)).map(i=>i.id)]))[0].n,93*11)
  const rank=new Map(E.map(i=>[i.id,i.level]));for(const i of E)if(D.RPClasses.geral(i)&&i.source!=='quest')assert(cat.get(i.id).nivel<=55,i.id+' '+cat.get(i.id).nivel);caso('dono e raridade de cada peça iguais ao jogo; 93 peças novas de classe com dez graus de forja, fora da loja')}
 {// o kit inicial continua servindo em quem o recebe
  for(const {id,inicio} of await sql(`select id,inicio from ${P}cat_herois`))for(const k of inicio){const c=cat.get(k);assert(!c.classes||c.classes.includes(id),k+' não serve em '+id)}caso('o equipamento inicial serve em cada classe')}

 {// recomeço: só equipamento sai, com cópia; e a volta devolve
  const M=x=>x.repeat(24)
  const u=await novo('mage',{level:120,gold:777,equipment:{weapon:'cetro-da-nevasca~2',bag:'mochila-de-couro',ring:'aro-de-cobre',helmet:'capuz-da-cidade-de-pedra'},bag:['ferro-ritual','talho-de-brasa','luvas-da-cidade-de-pedra','pocao-de-mana','mochila-de-couro','luvas-arquimago-de-arka'],starKeys:{equipment:{weapon:M('a'),helmet:M('c'),bag:M('d')},bag:{1:M('b'),2:M('e')}},joias:{[M('a')]:{s:1,p:[]},[M('b')]:{s:0,p:[],a:{hp:9}},[M('c')]:{s:1,p:['joia-fogo-1'],a:{hp:31,mp:23}},[M('d')]:{s:0,p:[]},[M('e')]:{s:0,p:[],a:{haste:2}}},locks:{[M('a')]:true,[M('e')]:true,'#ferro-ritual':true}}),antes=await eu(u,'mage')
  await sql(`insert into ${P}star_wallets(owner_id,hero,dust,marks,active_tag) values($1,'mage',5,$2,$3) on conflict(owner_id,hero) do update set dust=5,marks=excluded.marks,active_tag=excluded.active_tag`,[u.id,JSON.stringify({[M('a')]:{piece:'x'},[M('c')]:{piece:'y'}}),M('a')]);const po=async()=>(await sql(`select dust::int d,marks m,active_tag t from ${P}star_wallets where owner_id=$1 and hero='mage'`,[u.id]))[0],po0=await po()
  await sql(`insert into ${P}deposito(user_id,itens) values($1,'[["talho-de-brasa",null,1,null],["ferro-ritual",null,40,null]]') on conflict(user_id) do update set itens=excluded.itens`,[u.id]);await sql(`insert into ${P}mercado(vendedor,nome,item,preco) values($1,'x','talho-de-brasa',10),($1,'x','ferro-ritual',10)`,[u.id])
  const outros=async()=>(await sql(`select (select count(*)::int from ${P}mercado) m,(select itens from ${P}deposito where user_id=$1) d`,[u.id]))[0],o0=await outros()
  await b.db.exec(arq('recomeco-itens.sql'));const c=await eu(u,'mage');assert.deepEqual(c.equipment,{weapon:'ramo-das-fontes',chest:'colete-de-peles',boots:'botas-de-trilha',ring:'aro-de-cobre',bag:'mochila-de-couro'});assert.deepEqual(c.bag,['ferro-ritual','luvas-da-cidade-de-pedra','pocao-de-mana','mochila-de-couro','capuz-da-cidade-de-pedra']);assert.deepEqual([c.level,c.gold],[120,777])
  // o que é das peças que ficam vai com elas, na posição nova: linhas, jóia, trava e Inscrição
  assert.deepEqual(c.starKeys,{equipment:{bag:M('d')},bag:{1:M('e'),4:M('c')}});assert.deepEqual(Object.keys(c.joias).sort(),[M('c'),M('d'),M('e')]);assert.deepEqual(c.joias[M('c')],antes.joias[M('c')]);assert.deepEqual(c.locks,{[M('e')]:true,'#ferro-ritual':true});assert.deepEqual(await po(),{d:5,m:{[M('c')]:{piece:'y'}},t:null})
  const o1=await outros();assert.equal(o1.m,1);assert.deepEqual(o1.d,[['ferro-ritual',null,40,null]]);const r=await u.jogo('join',{class_id:'mage',nick:u.nick});assert(r.ficha.atk>0);const e=await eu(u,'mage');assert.deepEqual([e.bag,e.starKeys,e.joias],[c.bag,c.starKeys,c.joias]) // entrar no jogo não mexe em nada
  await assert.rejects(b.db.exec(arq('recomeco-itens.sql')),/já foi feito/)
  await muda(u,'mage',{gold:900});await b.db.exec(arq('desfazer-recomeco-itens.sql'));const d=await eu(u,'mage');assert.deepEqual({...d,gold:777,hp:0,mp:0},{...antes,hp:0,mp:0});assert.equal(d.gold,900);assert.deepEqual(await po(),po0);assert.deepEqual(await outros(),o0);caso('recomeço: arma, armadura e jóia vestida saem do corpo, mochila, depósito e mercado; material, poção, ouro, nível e peça de quest ficam; e a volta devolve tudo')}

 {// aplicar de novo não muda nada; a volta tira a passiva e devolve as peças; e dá para aplicar outra vez
  const foto=async()=>JSON.stringify(await sql(`select (select md5(string_agg(t::text,'|' order by id)) from ${P}cat_itens t) i,(select md5(string_agg(prosrc,'|' order by oid)) from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in('poder','registrar_usos','jogo_command','fazer_ficha','afixos_mapa')) f,(select valor from ${P}cat_config where chave='passivas') c`)),antes=await foto()
  const poe=async()=>{await b.db.exec(arq('classes-itens.sql'));await b.db.exec(arq('passiva-do-set.sql'));await b.db.exec(arq('set-completo.sql'));await b.db.exec(arq('caderno.sql'));await b.db.exec(arq('hunts-party.sql'));await b.db.exec(arq('runas.sql'))}
  await poe();assert.equal(await foto(),antes,'aplicar de novo mudou algo');await b.db.exec(arq('desfazer-hunts-60-a-100.sql'));await b.db.exec(arq('desfazer-runas.sql'));await b.db.exec(arq('desfazer-hunts-party.sql'));await b.db.exec(arq('desfazer-caderno.sql'));await b.db.exec(arq('desfazer-set-completo.sql'));await b.db.exec(arq('desfazer-passiva-do-set.sql'));await b.db.exec(arq('desfazer-classes-itens.sql'))
  assert.equal((await sql(`select count(*)::int n from pg_proc where pronamespace='rp_pixel_private'::regnamespace and prosrc like '%-- classes-itens%'`))[0].n,0);assert.deepEqual((await sql(`select ${P}fazer_ficha(gen_random_uuid(),'arch','{"level":80,"equipment":{"weapon":"arco-das-neves"}}') f`))[0].f.passivas,undefined)
  assert((await sql(`select 'arch'=any(classes) s from ${P}cat_itens where id='talho-de-brasa'`)).length);await poe();assert.equal(await foto(),antes);caso('aplicar de novo não muda nada, e a volta tira a passiva e devolve as peças de antes')}
 await b.fechar();console.log('OK classes-itens: donos, 93 peças, recomeço e volta');process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
