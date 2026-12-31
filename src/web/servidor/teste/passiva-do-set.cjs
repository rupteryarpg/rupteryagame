// Passiva dos itens (servidor/passiva-do-set.sql): toda peça Lendária ou Mítica que se veste tem uma; começa em 5% e cresce a cada peça até o conjunto
// inteiro; o jogo e o servidor dão a mesma conta, golpe a golpe, com o mesmo teto; a volta deixa o banco como era.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),J=JSON.stringify
const C=JSON.parse(arq('../passivas.json')),{D,E}=require('../../ferramentas/confere-donos.cjs'),CLASSES=['glad','viking','dwarf','monk','arch','mage','pyro','clerig']
// passivas.js no Node, com um relógio de mentira e sem desenho.
const ctx={hora:0},RP=new Function('window','ctx','const float=()=>{},ganha=(p,k,n)=>{p[k]+=n},p={hp:0,maxhp:1e6,x:0,y:0};with(ctx){'+arq('../passivas.js').replace('/* @json passivas.json */null',()=>J(C)).replace("typeof worldTime==='number'?worldTime:0",'ctx.hora')+';return RPPassivas}')({},ctx)
;(async()=>{
 const daPeca={};for(const [k,g] of Object.entries(C.sets))for(const id of [...E.filter(i=>i.slot&&g.ids.includes(i.setId)).map(i=>i.id),...g.pecas||[]]){assert(!daPeca[id],id);daPeca[id]=k}
 const b=await criar({trancar:true}),sql=(q,v)=>b.sql(q,v),caso=t=>console.log('ok · '+t);let contas=0
 const muda=(u,h,o)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,J(o)])
 const novo=async(h,o)=>{const u=await b.usuario();u.h=h;u.nick='Passiva '+(100+ ++contas);await u.jogo('join',{class_id:h,nick:u.nick});if(o){await muda(u,h,o);u.r=await u.jogo('join',{class_id:h,nick:u.nick})}return u}
 const ficha=async eq=>(await sql(`select ${P}passiva_ficha('{}'::jsonb,$1::jsonb) f`,[J({equipment:eq})]))[0].f
 const FORTES=E.filter(i=>i.slot&&i.slot!=='bag'&&i.rank>=C.rank),porQual={};for(const i of E){const k=i.slot&&RP.qual(i);if(k)(porQual[k]=porQual[k]||[]).push(i)}

 {// nenhuma peça Lendária ou Mítica de vestir fica sem passiva, dos dois lados, e uma só já vale 5% (a cura do Demônio, 2%)
  for(const i of FORTES){const k=RP.qual(i);assert(k,i.id+' sem passiva');const v=k==='demon'?2:/^rex/.test(k)?15:5;for(const id of [i.id,...(i.kit&&!i.echo&&i.source!=='d_rex'?[i.id+'~3']:[])]){const f=await ficha({a:id});if(id.includes('~')&&!f.passivas)continue;assert.deepEqual(f.passivas,{[k]:v},id);if(k==='rexmago')assert.deepEqual([f.golpes,f.pen],[[],15],id);else if(k!=='demon')assert.equal(f.golpes[0].v,v)}}
  assert.deepEqual(Object.keys(porQual).sort(),Object.keys(RP.G).sort());caso(FORTES.length+' peças Lendárias, Míticas e Rúpnicas de vestir, todas com passiva: 5% com uma peça, e as Rúpnicas já no máximo')}
 assert.deepEqual((await sql(`select valor from ${P}cat_config where chave='passivas_pecas'`))[0].valor,daPeca)
 {// cresce peça por peça, com as peças que a classe pode vestir ao mesmo tempo; Lendário e Mítico contam juntos
  for(const h of CLASSES){const g=C.sets[h],max=g.v.length;assert(g.v.every((v,j)=>!j||v>g.v[j-1])&&g.v[0]===5&&g.v[max-1]===C.teto,h)
   for(const [a,c] of [[0,0],[1,1],[0,1]]){const vai=[];const l=s=>E.filter(i=>i.setId===g.ids[s]&&i.allowed.includes(h));l(a).forEach((i,j)=>vai.push(j%2?l(c).find(x=>x.slot===i.slot):i));assert.equal(vai.length,max,h);assert.equal(new Set(vai.map(i=>i.slot)).size,max)
    for(let n=1;n<=max;n++){const l=vai.slice(0,n),f=await ficha(Object.fromEntries(l.map(i=>[i.slot,i.id])));assert.deepEqual(f.passivas,{[h]:g.v[n-1]});const c=RP.conta(l);assert.deepEqual(c,{[h]:[n,g.v[n-1]]});assert.equal(f.passiva,Math.round(RP.media(c,RP.completo(l))*100)/100)}}}
  caso('nas oito classes cada peça aumenta: 5% com uma, '+C.teto+'% com o conjunto inteiro (9 peças, 8 no Anão)')}
 {// chefe: peça mais fraca não acende, mas conta; o Eco conta
  for(const k of Object.keys(C.chefes)){const l=porQual[k],forte=l.filter(i=>i.rank>=C.rank),fraca=l.filter(i=>i.rank<C.rank);for(let n=1;n<=5;n++){const vai=[forte[0],...fraca,...forte.slice(1)].slice(0,n);if(vai.length<n)break;const f=await ficha(Object.fromEntries(vai.map((i,j)=>['e'+j,i.id]))),c=RP.conta(vai);assert.deepEqual(f.passivas,{[k]:C.chefes[k].v[Math.min(C.chefes[k].v.length,n)-1]});assert.equal(c[k][1],f.passivas[k]);assert.equal(f.passiva,Math.round(RP.media(c)*100)/100)}
   if(fraca.length)assert.deepEqual(await ficha({a:fraca[0].id}),{})}
  assert.deepEqual(await ficha({a:'espada-da-vigilia'}),{});assert.deepEqual(await ficha({}),{});caso('chefe: de 5% a 10%, com a peça fraca e o Eco contando')}
 {// golpe a golpe, a mesma conta dos dois lados: todas as passivas, de duas em duas e todas juntas (teto)
  const ks=Object.keys(RP.G),grupos=[...ks.map((k,j)=>[k,ks[(j+5)%ks.length]]),ks];let vezes=0,golpes=0,topo=0,somou=0
  for(const G of grupos){const eq={};G.forEach(k=>porQual[k].filter(i=>i.rank>=C.rank).slice(0,3).forEach((i,j)=>eq[k+j]=i.id));const f=await ficha(eq),s={passivas:RP.conta(Object.values(eq).map(id=>E.find(i=>i.id===id)))};let st={},alvo={maxhp:1000,hp:1000,cfg:{}},quem=1,m={...alvo};RP.zera()
   for(let i=0;i<90;i++){ctx.hora=Math.round((ctx.hora+.13+((i*37)%17)/10)*100)/100;if(i%4===1){const t='qerf'[(i>>2)%4];RP.uso(t,s);st=(await sql(`select ${P}passiva_uso($1::jsonb,$2::jsonb,$3,$4::numeric) s`,[J(st),J(f),t,ctx.hora]))[0].s}
    if(i%23===9){m={...alvo};quem++}if(i%19===6){m.sangraAte=ctx.hora+4;st={...st,sangra:{sala:[String(quem),1,m.sangraAte,ctx.hora]}}}
    m.hp=Math.max(20,m.hp-60);const c=RP.golpe(m,s),[r]=await sql(`select r.st,r.mult::float8 mult from ${P}passiva_golpe($1::jsonb,$2::jsonb,'sala',$3,$4::numeric,$5::numeric) r`,[J(st),J(f),String(quem),100*m.hp/m.maxhp,ctx.hora]);st=r.st;assert(Math.abs(c-r.mult)<1e-9,`${G} golpe ${i}: jogo ${c}, servidor ${r.mult}`);golpes++;if(c>1)vezes++;topo=Math.max(topo,c);assert(G.includes('rex')||c<=1+C.teto/100+1e-9);if(G===ks&&c===1+C.teto/100)somou++}}
  assert(vezes>golpes*.5);assert.equal(topo,1+(C.teto+15)/100);assert(somou>0);const [z]=await sql(`select r.mult::float8 m,r.st from ${P}passiva_golpe('{"a":1}','{}','eco','x',90,5) r`);assert.deepEqual([z.m,z.st],[1,{a:1}])
  // Guerreiro: só o E e o R acendem
  RP.zera();for(const [t,vale] of [['q',0],['f',0],['e',1],['r',1]]){const f=await ficha({a:'elmo-campeao-de-eldravya'}),[x]=await sql(`select ${P}passiva_uso('{}',$1::jsonb,$2,5) s`,[J(f),t]);assert.equal(!!x.s.pas,!!vale,t)}
  caso(golpes+' golpes seguidos: jogo e servidor na mesma conta, e a soma nunca passa de '+C.teto+'%, fora os 15% da Rúpnica')}
 {// na conta de verdade: a ficha traz a passiva, o Poder sobe, e o golpe na caçada bate mais
  const g=C.sets.arch,eq=Object.fromEntries(E.filter(i=>i.setId===g.ids[1]).map(i=>[i.slot,i.id])),u=await novo('arch',{level:150,equipment:eq,bag:[]}),f=u.r.ficha;assert.deepEqual(f.passivas,{arch:C.teto})
  const [p]=await sql(`select ${P}poder($1::jsonb) com,${P}poder($1::jsonb-'passiva') sem`,[J(f)]);assert(p.com>p.sem);const [x]=await sql(`select prosrc s from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname='registrar_usos'`);assert.equal(x.s.split('passiva_uso(st,f,k,agora)').length-1,1);assert(!x.s.includes('passiva_uso(st,f,agora)'))
  const vidas=new Map((await sql(`select id,vida from ${P}cat_criaturas where not chefe`)).map(c=>[c.id,+c.vida])),alvo=b.criaturas.filter(c=>c[0]<20000&&vidas.has(c[1])).sort((x,y)=>vidas.get(y[1])-vidas.get(x[1]))[0],tira=async pas=>{let maior=0;for(let k=0;k<6;k++){ // o maior de seis: com a máquina cheia um golpe pode se perder
    await sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,alvo[2]*32+48,alvo[3]*32+16]);const cop=(await sql(`select copia from ${P}players where user_id=$1`,[u.id]))[0].copia
    await sql(`update ${P}olimpo_spawns set hp=null,wakes=null,maxhp=1000000 where i=$1`,[alvo[0]+100000*cop]);const g=(await sql(`select generation g from ${P}olimpo_spawns where i=$1`,[alvo[0]+100000*cop]))[0].g
    await sql(`update ${P}combate set ficha=(ficha-'golpes')||$2::jsonb||'{"crit":0,"sangra":0,"atk":600}',ficha_ate=now()+interval '1 hour',estado='{}',quando=now()-interval '5 seconds' where user_id=$1`,[u.id,J(pas)])
    await u.jogo('sync',{class_id:'arch',x:alvo[2]*32+48,y:alvo[3]*32+16,dir:3,level:150,batch:++u.n,usos:[['a',0]],hits:[[alvo[0],g,1]]});const h=(await sql(`select hp from ${P}olimpo_spawns where i=$1`,[alvo[0]+100000*cop]))[0].hp;maior=Math.max(maior,h===null?0:1000000-h)}return maior}
  u.n=0;await u.jogo('sync',{class_id:'arch',x:1040,y:784,dir:3,level:150});const sem=await tira({}),com=await tira({golpes:f.golpes,teto:f.teto});assert(sem>0,'o golpe não chegou');const q=com/sem;assert(Math.abs(q-1-C.teto/100)<.03,'razão '+q);caso('caçada: com o conjunto inteiro do Arqueiro o golpe em alvo cheio tira '+((q-1)*100).toFixed(1)+'% a mais; Poder '+p.sem+' → '+p.com)}
 {// rodar de novo não muda nada, e a volta deixa as funções e a tabela como eram antes dela
  const FUNCOES=`select p.proname||'('||pg_get_function_identity_arguments(p.oid)||')' n,md5(pg_get_functiondef(p.oid)) h from pg_proc p where p.pronamespace in('rp_pixel_private'::regnamespace,'public'::regnamespace) and p.prokind='f' order by 1`,TAB=`select chave,valor from ${P}cat_config order by 1`
  await b.db.exec(arq('desfazer-pets-trinta.sql'));await b.db.exec(arq('desfazer-filtro-de-itens.sql'));await b.db.exec(arq('desfazer-defesas.sql'))/* entra por último */;await b.db.exec(arq('desfazer-set-completo.sql'));const f=await sql(FUNCOES),t=await sql(TAB);await b.db.exec(arq('passiva-do-set.sql'));assert.deepEqual(await sql(FUNCOES),f);assert.deepEqual(await sql(TAB),t);await b.db.exec(arq('desfazer-passiva-do-set.sql'))
  const z=await criar({trancar:true,ordem:ULTIMOS.filter(x=>x!=='passiva-do-set'&&x!=='set-completo'&&x!=='pets-trinta')});assert.deepEqual(await b.sql(FUNCOES),await z.sql(FUNCOES));assert.deepEqual(await b.sql(TAB),await z.sql(TAB))
  // o custo por golpe, antes e depois, com três passivas acesas
  const tempo=async(q,f)=>{const [r]=await q(`explain (analyze,format json) select r.mult from generate_series(1,20000) g,lateral ${P}passiva_golpe('{}',$F$${J(f)}$F$::jsonb,'5','7',90-g%80,g) r`);return r['QUERY PLAN'][0]['Execution Time']/20000*1000}
  const eq={weapon:'eco-gryphon-arco-das-neves',helmet:'elmo-luar-de-sylvaren',ring:'eco-medusa-olho-da-penumbra',neck:'eco-minotaur-amuleto'},fa=(await z.sql(`select ${P}passiva_ficha('{}',$1::jsonb) f`,[J({equipment:eq})]))[0].f,antes=await tempo((q)=>z.sql(q),fa);await z.fechar()
  await b.db.exec(arq('passiva-do-set.sql'));assert.deepEqual(await sql(FUNCOES),f);const depois=await tempo((q)=>sql(q),await ficha(eq));caso('rodar de novo não muda nada e a volta devolve tudo; custo por golpe '+antes.toFixed(0)+' µs antes, '+depois.toFixed(0)+' µs agora')}
 await b.fechar();console.log('OK passiva-do-set');process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
