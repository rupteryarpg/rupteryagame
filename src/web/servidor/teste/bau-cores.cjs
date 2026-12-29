// As cores das jóias do baú do Premier (../bau-cores.sql): o Campanário tem as cores da região dele, o baú não repete a cor do último, tudo mais fica igual,
// e o script de volta. Uso: node servidor/teste/bau-cores.cjs   ·   VEZES=2000 baús por dungeon
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),P='rp_pixel_private.',N=+process.env.VEZES||800
const ler=x=>fs.readFileSync(path.join(__dirname,'..',x),'utf8'),J=JSON.parse(fs.readFileSync(path.join(__dirname,'../../joias.json'),'utf8')),D=JSON.parse(fs.readFileSync(path.join(__dirname,'../../dungeon.json'),'utf8'))
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL}),{sql}=b,roda=x=>b.db.exec(ler(x)),def=async()=>(await sql(`select pg_get_functiondef('${P}dungeon_bau(jsonb,text,jsonb,int,int)'::regprocedure) f`))[0].f
 assert.deepEqual((await sql(`select valor from ${P}cat_config where chave='joias'`))[0].valor,J,'joias.json e o banco diferentes')
 const areas=new Map((await sql(`select id,chave from ${P}cat_areas`)).map(a=>[a.id,a.chave])),cor=i=>i.split('-')[1]
 const abre=(c,mapa,g)=>sql(`select c,premio p from ${P}dungeon_bau($1::jsonb,'clerig',$2::jsonb,60,$3)`,[JSON.stringify({level:60,gold:0,bag:[],...c}),JSON.stringify({espacos:90,dungeon:{raridade:g+1,ouro:1}}),mapa]).then(r=>r[0])
 // Toda dungeon tem região, e todas as cores dela saem, em partes iguais, num baú atrás do outro. Nunca a do último.
 for(const m of Object.keys(D.mapas).map(Number)){
  const chave=areas.get(m),regiao=J.regioes[J.areas[chave]||J.bau[chave]];assert(regiao?.length>=3,'dungeon do mapa '+m+' ('+chave+') sem cores')
  const pode=[...regiao,...J.universal],conta={},tam=[0,0,0,0];let ultima=[]
  for(let k=0;k<N;k++){const {c,p}=await abre({bauJoias:ultima},m,0),j=p.itens.filter(i=>i.startsWith('joia-'));assert.equal(j.length,1,chave+': '+j.length+' joias no Baú Comum')
   const x=cor(j[0]);assert(pode.includes(x),chave+': '+j);assert(!ultima.includes(x),chave+': repetiu '+x);assert.deepEqual(c.bauJoias,[x]);ultima=[x];conta[x]=(conta[x]||0)+1;tam[+j[0].slice(-1)]++}
  for(const x of pode)assert(Math.abs(conta[x]/N-1/pode.length)<.06,chave+': '+JSON.stringify(conta));assert(tam[3]>0&&tam[1]>tam[2]&&tam[2]>tam[3],chave+': tamanhos '+tam)
  console.log(chave.padEnd(9),D.mapas[m].nome,'OK ·',JSON.stringify(conta),'· Pequena, Média, Grande',tam.slice(1).join(' '))
 }
 // Baú melhor: as cores novas primeiro; se todas vieram no último, valem todas de novo. Nenhuma jóia repetida, nunca menos do que antes.
 {let ultima=[],n=0;for(let k=0;k<200;k++){const g=k%4,{c,p}=await abre({bauJoias:ultima},4,g),j=p.itens.filter(i=>i.startsWith('joia-')),V=[1,2,4,6][g];assert(j.length>=1&&j.length<=V&&new Set(j).size===j.length);n+=j.length
   if(g===1&&ultima.length<=2)assert(j.every(i=>!ultima.includes(cor(i))),'Incomum repetiu '+j+' depois de '+ultima);assert.deepEqual([...c.bauJoias].sort(),[...new Set(j.map(cor))].sort());ultima=c.bauJoias}
  const cheia=J.regioes.descida.concat('prisma');for(let k=0;k<30;k++)assert.equal((await abre({bauJoias:cheia},4,0)).p.itens.filter(i=>i.startsWith('joia-')).length,1)}
 // Dado estranho no lugar das cores não derruba o baú. Abaixo do 35 não há jóia, e a lembrança fica como estava.
 for(const x of [null,'sombrio',{},7])assert.equal((await abre({bauJoias:x},4,0)).p.itens.filter(i=>i.startsWith('joia-')).length,1)
 {const [{c}]=await sql(`select c from ${P}dungeon_bau('{"level":30,"gold":0,"bag":[],"bauJoias":["gelo"]}','clerig','{"espacos":90}',30,4)`);assert.deepEqual(c.bauJoias,['gelo'])}
 const novo=await def();await roda('bau-cores.sql');assert.equal(await def(),novo)
 await roda('desfazer-bau-cores.sql');const velho=await def();assert(!/bau-cores|bauJoias/.test(velho));await roda('desfazer-bau-cores.sql');assert.equal(await def(),velho)
 for(let k=0;k<20;k++)for(const i of (await abre({},2,0)).p.itens)if(i.startsWith('joia-'))assert.equal(cor(i),'prisma')
 await roda('bau-cores.sql');assert.equal(await def(),novo)
 console.log('Cores do baú OK');await b.fechar();process.exit(0)
})().catch(e=>{console.error((e.stack||e.message).slice(0,1200));process.exit(1)})
