// Itens por classe e passiva de chefe no servidor: os donos e as peças novas iguais ao jogo; a passiva acende do Lendário para cima e cresce com as peças
// do mesmo chefe (o Eco conta); passiva_golpe dá a mesma conta de passivas.js, golpe a golpe; o Poder da ficha sobe; caça, Eco e sala usam a passiva; o
// recomeço tira só equipamento, com cópia, e volta.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const C=JSON.parse(arq('../passivas.json')),{D,E}=require('../../ferramentas/confere-donos.cjs')
// passivas.js no Node, com um relógio de mentira e sem desenho.
const ctx={hora:0},RP=new Function('window','ctx','const float=()=>{},ganha=(p,k,n)=>{p[k]+=n},p={hp:0,maxhp:1e6,x:0,y:0};with(ctx){'+arq('../passivas.js').replace('/* @json passivas.json */null',()=>JSON.stringify(C)).replace("typeof worldTime==='number'?worldTime:0",'ctx.hora')+';return RPPassivas}')({},ctx)
;(async()=>{
 const b=await criar({trancar:true}),sql=(q,v)=>b.sql(q,v),caso=t=>console.log('ok · '+t);let contas=0
 const muda=(u,h,o)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,JSON.stringify(o)]),eu=async(u,h)=>(await sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,h]))[0].c
 const novo=async(h,o)=>{const u=await b.usuario();u.h=h;u.nick='Classe '+(100+ ++contas);await u.jogo('join',{class_id:h,nick:u.nick});if(o){await muda(u,h,o);u.r=await u.jogo('join',{class_id:h,nick:u.nick})}return u}
 const cat=new Map((await sql(`select * from ${P}cat_itens where id=base`)).map(i=>[i.id,i])),TODOS=Object.keys(D.role).length

 {let novas=0;for(const i of E){const c=cat.get(i.id);assert(c,i.id);assert.deepEqual(c.classes?[...c.classes].sort():null,[...i.allowed].sort(),i.id);assert.equal(c.raridade,i.rank,i.id);if(D.RPClasses.nova(i.id)){novas++;assert.equal(c.fonte,null);assert.equal(c.loja,null,i.id);assert.equal(c.classes.length,1)}}
  assert.equal(novas,93);assert.equal((await sql(`select count(*)::int n from ${P}cat_itens where split_part(id,'~',1)=any($1)`,[E.filter(i=>D.RPClasses.nova(i.id)).map(i=>i.id)]))[0].n,93*11)
  const rank=new Map(E.map(i=>[i.id,i.level]));for(const i of E)if(D.RPClasses.geral(i)&&i.source!=='quest')assert(cat.get(i.id).nivel<=55,i.id+' '+cat.get(i.id).nivel);caso('dono e raridade de cada peça iguais ao jogo; 93 peças novas de classe com dez graus de forja, fora da loja')}
 {// o kit inicial continua servindo em quem o recebe
  for(const {id,inicio} of await sql(`select id,inicio from ${P}cat_herois`))for(const k of inicio){const c=cat.get(k);assert(!c.classes||c.classes.includes(id),k+' não serve em '+id)}caso('o equipamento inicial serve em cada classe')}

 const ficha=async(eq,h='arch')=>(await sql(`select ${P}passiva_ficha('{}'::jsonb,$1::jsonb) f`,[JSON.stringify({equipment:eq})]))[0].f
 const porChefe={};for(const i of E){const k=RP.chefe(i);if(k)(porChefe[k]=porChefe[k]||[]).push(i)}
 {for(const [k,l] of Object.entries(porChefe)){const forte=l.filter(i=>i.rank>=C.rank),fraca=l.filter(i=>i.rank<C.rank);assert(forte.length,k+' sem Lendário')
   for(let n=1;n<=5;n++){const vai=[forte[0],...[...fraca,...forte.slice(1)]].slice(0,n);if(vai.length<n)break;const eq=Object.fromEntries(vai.map((i,j)=>['e'+j,i.id+(j%2&&cat.has(i.id)&&!i.echo&&i.kit?'~3':'')])),f=await ficha(eq),c=RP.conta(vai);assert.deepEqual(f.passivas,{[k]:C.chefes[k].v[Math.min(4,n)-1]},k+' '+n);assert.equal(c[k][1],f.passivas[k]);assert.equal(+f.passiva,Math.round(RP.media(c)*100)/100)}
   if(fraca.length)assert.deepEqual(await ficha({a:fraca[0].id}),{})}
  assert.deepEqual(await ficha({a:'espada-da-vigilia'}),{});assert.deepEqual(Object.keys(porChefe).sort(),Object.keys(C.chefes).sort());caso('acende do Lendário para cima e cresce de 1 a 4 peças, com o Eco, nos '+Object.keys(porChefe).length+' chefes: '+Object.keys(porChefe).join(', '))}

 {// golpe a golpe, a mesma conta dos dois lados
  let st={},alvo={maxhp:1000,hp:1000,cfg:{}},vezes=0;const pas=Object.fromEntries(Object.entries(C.chefes).map(([k,c])=>[k,c.v[2]])),s={passivas:Object.fromEntries(Object.entries(pas).map(([k,v])=>[k,[3,v]]))};let quem=1,m={...alvo};RP.zera()
  for(let i=0;i<160;i++){ctx.hora+=.15+((i*37)%17)/10;if(i%11===4){RP.uso('q',s);st=(await sql(`select ${P}passiva_uso($1::jsonb,$2::jsonb,$3::numeric) s`,[JSON.stringify(st),JSON.stringify({passivas:pas}),ctx.hora]))[0].s}
   if(i%23===9){m={...alvo};quem++}if(i%19===6){m.sangraAte=ctx.hora+4;st={...st,sangra:{sala:[String(quem),1,m.sangraAte,ctx.hora]}}}
   m.hp=Math.max(20,m.hp-60);const c=RP.golpe(m,s),[r]=await sql(`select r.st,r.mult::float8 mult from ${P}passiva_golpe($1::jsonb,$2::jsonb,'sala',$3,$4::numeric,$5::numeric) r`,[JSON.stringify(st),JSON.stringify({passivas:pas}),String(quem),100*m.hp/m.maxhp,ctx.hora]);st=r.st;assert(Math.abs(c-r.mult)<1e-9,`golpe ${i}: jogo ${c}, servidor ${r.mult}`);if(c>1)vezes++}
  assert(vezes>100);const [z]=await sql(`select r.mult::float8 m,r.st from ${P}passiva_golpe('{"a":1}','{}','eco','x',90,5) r`);assert.deepEqual([z.m,z.st],[1,{a:1}]);caso('160 golpes seguidos: jogo e servidor na mesma conta')}

 {// na conta de verdade: a ficha do servidor traz a passiva, o Poder sobe, e o golpe na caçada bate mais
  const eq={weapon:'arco-das-neves',boots:'passos-alados'},u=await novo('arch',{level:80,equipment:eq,bag:[]});assert.deepEqual(u.r.ficha.passivas,{gryphon:C.chefes.gryphon.v[1]})
  const f=u.r.ficha,[p]=await sql(`select ${P}poder($1::jsonb) com,${P}poder($1::jsonb-'passiva') sem`,[JSON.stringify(f)]);assert(p.com>p.sem);
  for(const [nome,n] of [['jogo_command',4],['registrar_usos',1]]){const [x]=await sql(`select prosrc s from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname=$1`,[nome]);assert.equal(x.s.split('-- classes-itens').length-1,n,nome)}
  // caçada: o mesmo golpe num alvo cheio de vida, com e sem as peças do Grifo (ataque alto para o arredondamento não pesar)
  const vidas=new Map((await sql(`select id,vida from ${P}cat_criaturas where not chefe`)).map(c=>[c.id,+c.vida])),alvo=b.criaturas.filter(c=>c[0]<20000&&vidas.has(c[1])).sort((x,y)=>vidas.get(y[1])-vidas.get(x[1]))[0],tira=async pas=>{let soma=0;for(let k=0;k<14;k++){
    await sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,alvo[2]*32+48,alvo[3]*32+16]);const cop=(await sql(`select copia from ${P}players where user_id=$1`,[u.id]))[0].copia;
    await sql(`update ${P}olimpo_spawns set hp=null,wakes=null,maxhp=1000000 where i=$1`,[alvo[0]+100000*cop]);const g=(await sql(`select generation g from ${P}olimpo_spawns where i=$1`,[alvo[0]+100000*cop]))[0].g
    await sql(`update ${P}combate set ficha=(ficha-'passivas')||$2::jsonb||'{"crit":0,"sangra":0,"atk":600}',ficha_ate=now()+interval '1 hour',estado='{}',quando=now()-interval '5 seconds' where user_id=$1`,[u.id,JSON.stringify(pas)])
    await u.jogo('sync',{class_id:'arch',x:alvo[2]*32+48,y:alvo[3]*32+16,dir:3,level:80,batch:++u.n,usos:[['a',0]],hits:[[alvo[0],g,1]]});const h=(await sql(`select hp from ${P}olimpo_spawns where i=$1`,[alvo[0]+100000*cop]))[0].hp;soma+=h===null?0:1000000-h}return soma/14}
  u.n=0;await u.jogo('sync',{class_id:'arch',x:1040,y:784,dir:3,level:80});const sem=await tira({}),com=await tira({passivas:f.passivas});assert(sem>0,'o golpe não chegou');const q=com/sem;assert(Math.abs(q-1-C.chefes.gryphon.v[1]/100)<.02,'razão '+q);caso('caçada: com duas peças do Grifo o golpe em alvo cheio tira '+((q-1)*100).toFixed(1)+'% a mais')}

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
  await b.db.exec(arq('desfazer-monge-chi.sql'))/* veio depois e troca trechos que classes-itens.sql confere */;const foto=async()=>JSON.stringify(await sql(`select (select md5(string_agg(t::text,'|' order by id)) from ${P}cat_itens t) i,(select md5(string_agg(prosrc,'|' order by oid)) from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in('poder','registrar_usos','jogo_command','fazer_ficha','afixos_mapa')) f,(select valor from ${P}cat_config where chave='passivas') c`)),antes=await foto()
  await b.db.exec(arq('classes-itens.sql'));assert.equal(await foto(),antes,'aplicar de novo mudou algo');await b.db.exec(arq('desfazer-classes-itens.sql'))
  assert.equal((await sql(`select count(*)::int n from pg_proc where pronamespace='rp_pixel_private'::regnamespace and prosrc like '%-- classes-itens%'`))[0].n,0);assert.deepEqual((await sql(`select ${P}fazer_ficha(gen_random_uuid(),'arch','{"level":80,"equipment":{"weapon":"arco-das-neves"}}') f`))[0].f.passivas,undefined)
  assert((await sql(`select 'arch'=any(classes) s from ${P}cat_itens where id='talho-de-brasa'`)).length);await b.db.exec(arq('classes-itens.sql'));assert.equal(await foto(),antes);caso('aplicar de novo não muda nada, e a volta tira a passiva e devolve as peças de antes')}
 await b.fechar();console.log('OK classes-itens: donos, 93 peças, passiva igual dos dois lados, recomeço e volta');process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
