// Baú do Premier em quatro raridades (../bau-premier.sql), no sorteio de verdade do servidor: a tabela do dono (o item de 0,25% passa a 0,50%, 1% e
// 1,5%), as chances de cada coisa, a ordem Raro, Épico, Lendário e Mítico em todo baú, peça de qualquer classe, nada repetido, baú nunca vazio, o ouro, o
// Ferro Ritual, e o script de volta.
// Uso: node servidor/teste/bau-premier.cjs   ·   VEZES=2000 baús por herói e raridade   ·   TABELA=1 mostra a conta
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),md5=t=>require('node:crypto').createHash('md5').update(t).digest('hex'),{criar}=require('./banco.cjs'),P='rp_pixel_private.'
const G=JSON.parse(fs.readFileSync(path.join(__dirname,'../../bau-premier.json'),'utf8')),N=+process.env.VEZES||300,ler=x=>fs.readFileSync(path.join(__dirname,'..',x),'utf8')
const PEDIDO=[.25,.5,1,1.5],FAIXA=G.peca.map(x=>x/100) // o item de 0,25% em cada baú, palavras do dono; e a raridade da peça num sorteio
// Quantas coisas diferentes de um grupo de n saem em v sorteios, cada um com chance q de cair nele.
const grupo=(q,n,v)=>{let s=0,c=1;for(let k=0;k<=v;k++){s+=c*q**k*(1-q)**(v-k)*Math.min(k,n);c=c*(v-k)/(k+1)}return s}
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL}),{sql}=b
 const roda=async x=>{await b.db.exec(ler(x))},def=async()=>Object.fromEntries((await sql(`select proname n,pg_get_functiondef(oid) f from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in('dungeon_bau','dungeon_command','jogo_command')`)).map(r=>[r.n,r.f]))
 assert.deepEqual((await sql(`select valor from ${P}cat_config where chave='bau'`))[0].valor,G,'bau-premier.json e bau-premier.sql diferentes')
 assert.deepEqual(G.graus.map(g=>g.sorteios*.25),PEDIDO);assert.deepEqual(G.peca,[0,16,52.88,1,.1,.02]);assert(Math.abs([...G.peca,...G.outros.map(o=>o.chance)].reduce((a,x)=>a+x,0)-100)<1e-9)
 const itens=new Map((await sql(`select id,base,raridade r,nivel n,slot,fonte,classes,kit,premium from ${P}cat_itens`)).map(i=>[i.id,i])),[{m}]=await sql(`select id m from ${P}cat_areas where chave='bosque'`)
 // Mochila sem lugar nenhum: tudo sai em `perdidos`, o que poupa o sorteio dos atributos de cada peça.
 const abre=(ch,lv,g,n,mais={},espacos=-99)=>sql(`select q.premio p,(q.c->>'gold')::int-x ganho from generate_series(1,$1::int) x cross join lateral (select c,premio from ${P}dungeon_bau(jsonb_build_object('level',$2::int,'gold',x,'bag','[]'::jsonb),$3,$4::jsonb,$2::int+2,$5)) q`,[n,lv,ch,JSON.stringify({espacos,dungeon:{raridade:g+1,...mais}}),m])
 const fora=(await sql(`select valor->'fora' f from ${P}cat_config where chave='saque'`))[0].f,soma=G.graus.map(()=>[0,0,0,0,0,0,0,0]),mitico=G.graus.map(()=>[0,0]),casos=[['viking',30],['viking',60],['mage',75],['glad',120],['arch',45]],classes=new Set()
 for(let g=0;g<4;g++){const v=G.graus[g].sorteios
  for(const [ch,lv] of casos){
   const onde='Baú '+G.graus[g].nome+', '+ch+' '+lv,teto=lv+3,r=[0,0,0,0,0,0],base=(60+(lv+2)*14)*G.graus[g].ouro,meu=[...itens.values()].filter(i=>i.kit&&!i.premium&&i.base===i.id&&!i.fonte&&i.slot&&!fora.includes(i.slot)&&i.n<=teto),mats={}
   for(const {p,ganho} of await abre(ch,lv,g,N)){
    const l=p.perdidos,pecas=l.filter(i=>itens.get(i)?.slot),joias=l.filter(i=>i.startsWith('joia-')),resto=l.filter(i=>!pecas.includes(i)&&!joias.includes(i)&&i!=='ferro-ritual')
    for(const i of resto)mats[i]=(mats[i]||0)+1/N;assert(l.length>=1,onde+': baú vazio');assert.equal(p.grauBau,g);assert.equal(p.modo,'bau');assert.equal(new Set([...pecas,...joias]).size,pecas.length+joias.length,onde+': veio repetido '+l);assert(pecas.length+new Set(resto).size<=v&&joias.length<=v,onde+': '+l)
    for(const id of pecas){const i=itens.get(id);assert(meu.includes(i)&&i.r>=1,onde+': '+id);r[i.r]++;for(const c of i.classes||[])classes.add(c)}
    assert(p.ouro>=Math.floor(base*.85)&&p.ouro<=Math.ceil(base*1.15)&&ganho===p.ouro,onde+': ouro '+p.ouro+', esperado perto de '+base);assert.equal(l.filter(i=>i==='ferro-ritual').length,lv<33?3:0,onde+': ferro');assert.equal(joias.length>0,lv>=33,onde+': joia');soma[g][6]+=joias.length/N/casos.length;soma[g][7]+=p.ouro/N/casos.length
   }
   // O esperado, raridade por raridade: a que o herói ainda não alcança desce para a de baixo; de preferência, até 30 níveis do limite.
   const tem=FAIXA.map((_,x)=>{const t=meu.filter(i=>i.r===x),c=t.filter(i=>i.n>=teto-30);return (c.length?c:t).length}),q=[0,0,0,0,0,0];FAIXA.forEach((x,cap)=>{let y=cap;while(y>0&&!tem[y])y--;q[y]+=x})
   for(let x=1;x<6;x++){const quer=q[x]?grupo(q[x],tem[x],v):0,n=r[x]/N;soma[g][x]+=n/casos.length;assert(Math.abs(n-quer)<=5*Math.sqrt((quer+.003)/N),onde+', raridade '+x+': esperado '+quer.toFixed(3)+' por baú, veio '+n.toFixed(3));
    if(x>2&&q[x])assert(grupo(q[x],tem[x],v)<grupo(q[x-1],tem[x-1],v),onde+': a raridade '+x+' não é mais rara que a de baixo')}
   for(const o of G.outros){const id=o.item[Math.min(g,o.item.length-1)],quer=v*o.chance/100,veio=(mats[id]||0)/o.quantos;assert(Math.abs(veio-quer)<=5*Math.sqrt(quer/N),onde+', '+id+': esperado '+quer.toFixed(3)+' vezes por baú, veio '+veio.toFixed(3));soma[g][8]=(soma[g][8]||0)+veio/casos.length;delete mats[id]}
   assert.deepEqual(Object.keys(mats),[],onde+': caiu o que não está na mesa')
   if(q[5]&&tem[5]>=v){mitico[g][0]+=r[5]/N;mitico[g][1]+=q[5]}
  }
  const x=mitico[g][0]/mitico[g][1],quer=PEDIDO[g]/.25,erro=5/Math.sqrt(N*mitico[g][1]*quer);assert(Math.abs(x/quer-1)<erro,'Baú '+G.graus[g].nome+': a peça Mítica vale '+x.toFixed(2)+' vezes a de antes, e a tabela pede '+quer)
  if(g)assert(FAIXA[5]<FAIXA[4]&&FAIXA[4]<FAIXA[3],'ordem das raridades no Baú '+G.graus[g].nome)
 }
 assert(classes.size>=8,'peça só de '+[...classes])
 // Sem raridade (banco sem dungeon-raridade.sql), Comum. O ouro da party: em três, 1,2 vez. E, com lugar na mochila, tudo entra nela.
 {const [{p}]=await sql(`select premio p from ${P}dungeon_bau('{"level":60,"gold":0,"bag":[]}','mage','{"espacos":90,"dungeon":{"raridade":null,"ouro":1}}',62,$1)`,[m]);assert.equal(p.grauBau,0)
  const media=l=>l.reduce((a,x)=>a+x.p.ouro,0)/l.length,[um,tres]=[await abre('mage',60,0,200),await abre('mage',60,0,200,{ouro:1.2})].map(media);assert(Math.abs(tres/um-1.2)<.03,'ouro em três: '+(tres/um).toFixed(3))
  for(const {p} of await abre('mage',60,3,20,{},200))assert(p.perdidos.length===0&&p.depot.length===0&&p.itens.length>=1,JSON.stringify(p))}
 // Rodar de novo não muda nada; a volta deixa as três funções como eram, e de lá o script entra outra vez.
 await roda('desfazer-dg-tentativa.sql');await roda('desfazer-saque-unificado.sql');await roda('desfazer-bau-cores.sql');await roda('desfazer-xp-do-55.sql') // vieram depois e mexem em dungeon_bau: saem antes
 const novo=await def();await roda('bau-premier.sql');assert.deepEqual(await def(),novo)
 await roda('desfazer-bau-premier.sql');const velho=await def();assert.equal(md5(velho.dungeon_bau),'9897b51881654ad73c4925348aa66efc','a volta não deixou dungeon_bau como estava');for(const k in velho)assert(!/bau-premier|bau_ouro/.test(velho[k]),k)
 assert.equal((await sql(`select count(*)::int n from ${P}cat_config where chave='bau'`))[0].n,0);await roda('bau-premier.sql');assert.deepEqual(await def(),novo)
 // Se outra mudança tiver mexido na função, o script para antes de apagá-la.
 await b.db.exec(velho.dungeon_bau.replace('declare lv int','declare outra int:=1; lv int'));await assert.rejects(()=>roda('bau-premier.sql'),/dungeon_bau mudou/)
 if(process.env.TABELA)G.graus.forEach((x,g)=>console.log(('Baú '+x.nome).padEnd(12),['','Incomum','Raro','Épico','Lendário','Mítico','joias'].map((n,r)=>n&&n+' '+soma[g][r].toFixed(3)).filter(Boolean).join(' · '),'· materiais',soma[g][8].toFixed(3),'· ouro',Math.round(soma[g][7])))
 console.log('Baú do Premier OK ·',casos.length*4*N,'baús');await b.fechar();process.exit(0)
})().catch(e=>{console.error((e.stack||e.message).slice(0,1200));process.exit(1)})
