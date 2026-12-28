// A wiki (../../fontes.js) diz de onde cada item sai e com que chance. Aqui o servidor sorteia de verdade (premiar e dungeon_bau) e a conta
// da tela tem de bater. Uso: npm run test:servidor, ou node servidor/teste/fontes.cjs (precisa do navegador de teste).
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
;(async()=>{
 const j=await iniciar({trancar:true}),p=j.pagina,sql=j.banco.sql,N=+process.env.VEZES||6000
 try{
  // O que a wiki lista: as mesmas peças, com o mesmo nível e raridade do servidor.
  const tela=await p.evaluate(()=>{const F=Armory.fontes;return {geral:Armory.entries.filter(F.geral).map(i=>[i.id,i.level,i.rank]),vende:Armory.entries.filter(F.vende).map(i=>i.id),
   sem:Armory.entries.filter(i=>!i.premium&&!(i.slot&&Armory.retired.has(i.slot))&&!F.de(i,75,'viking').length).map(i=>i.id),mobs:[...F.mundo().onde.keys()],fora:Armory.entries.filter(i=>i.slot&&Armory.retired.has(i.slot)).map(i=>i.id)}})
  const banco=await sql("select id,nivel,raridade from rp_pixel_private.cat_itens where kit and base=id and fonte is null and slot is not null and not premium and slot<>all(array(select jsonb_array_elements_text(valor->'fora') from rp_pixel_private.cat_config where chave='saque')) order by id")
  // Toda peça comum do jogo aparece na wiki: a Lendária de nível baixo só cai de chefe, e só para herói perto do nível dela.
  {const g=new Set(tela.geral.map(e=>e[0])),faltam=tela.sem.filter(id=>g.has(id));assert.deepEqual(faltam,[],'peças que caem e a wiki não mostra: '+faltam.join(' '))}
  assert.deepEqual(tela.geral.sort((a,b)=>a[0]<b[0]?-1:1),banco.map(r=>[r.id,r.nivel,r.raridade]).sort((a,b)=>a[0]<b[0]?-1:1),'peças comuns: tela e servidor')
  const loja=(await sql("select id from rp_pixel_private.cat_itens where loja='catalogo' and not id like 'pocao%' and id<>'antidoto-verde'")).map(r=>r.id).sort();assert.deepEqual(tela.vende.sort(),loja,'loja do Ferreiro: tela e servidor')
  const criaturas=new Set((await sql('select id from rp_pixel_private.cat_criaturas')).map(r=>r.id));for(const id of tela.mobs)assert(criaturas.has(id),'monstro sem ficha no servidor: '+id)
  console.log('catálogo OK ·',tela.geral.length,'peças ·',tela.vende.length,'na loja ·',tela.mobs.length,'monstros'+(tela.sem.length?' · sem fonte (fora da wiki): '+tela.sem.join(' '):''))
  // Sorteio de verdade: [monstro, mapa, nível do herói, modo, grau, nível do monstro (dungeon: a parte do andar no nível do herói), grau da queda (dungeon)]
  for(const [id,area,hl,modo,grau=0,nivel=null,queda] of [['w_centaur_templo','templo',45,'caca'],['w_skull','estige',40,'caca'],['w_dragon','',60,'sala'],['cp_pavio','dg0',30,'caca',4,29,3],['cp_pavio','dg0',100,'caca',4,97,3],['cp_sineiro','dg0',45,'caca',4,45,4],['cp_sineiro','dg0',100,'caca',4,100,4]]){
   const prev=await p.evaluate(([id,hl,sala])=>{const F=Armory.fontes,D=F.solta(id,hl,''),o={};for(const k of sala?['equip','espolio','chefe']:['equip','espolio'])for(const [i,q] of D[k])o[i.id]=[k,q,i.rank];return o},[id,hl,modo==='sala'])
   const r=await sql(`select x.v item,count(*)::int n from generate_series(1,${N}) g cross join lateral (select premio from rp_pixel_private.premiar(jsonb_build_object('level',${hl},'xp',0,'gold',0,'kills',g*5+1,'pots',0,'bag','[]'::jsonb),'{}'::jsonb,'viking','{"espacos":90,"mp":100}'::jsonb||$6::jsonb,$1,
     coalesce((select id from rp_pixel_private.cat_areas where chave=$2),1),$4,1,false,$3,$5)) q cross join lateral jsonb_array_elements_text(q.premio->'itens') x(v) group by 1`,[id,area,modo,grau,nivel,JSON.stringify(queda?{queda}:{})])
   const saiu=Object.fromEntries(r.map(x=>[x.item,x.n])),grupo={}
   for(const [i,[k,q,rank]] of Object.entries(prev)){const g=k==='equip'?'equip '+rank:i;grupo[g]??=[0,0];grupo[g][0]+=q*N;grupo[g][1]+=saiu[i]||0;if(k==='equip'&&q*N>14)assert(saiu[i]>0,id+': nunca caiu '+i)}
   for(const i in saiu)if(!prev[i])assert(/^(joia|pet)-|^(ferro-ritual|nucleo-de-ruptura|pedra-da-guarda|selo-lendario|aco-estelar|selo-comum|selo-incomum|selo-raro|selo-arcano)$/.test(i),id+': caiu e a wiki não diz: '+i)
   for(const [g,[quer,veio]] of Object.entries(grupo))assert(Math.abs(veio-quer)<=4.2*Math.sqrt(quer+1),id+' · '+g+': esperado '+quer.toFixed(1)+', veio '+veio)
   console.log(id,'Nv.',hl,grau?'grau '+grau:'','OK ·',Object.entries(grupo).map(([g,[a,b]])=>g+' '+a.toFixed(0)+'/'+b).join(' · '))
  }
  // Baú do Premier, no nível de quem abre
  // Baú Comum (0) e Épico (3): a chance em cada raridade de baú (`graus`) e quantos vêm juntos.
  for(const [hl,g] of [[30,0],[60,0],[60,3],[100,3]]){const N=1200,prev=await p.evaluate(([hl,g])=>{const F=Armory.fontes,o={};for(const i of Armory.entries)for(const f of F.de(i,hl,'viking'))if(f.t==='bau'&&f.d===RPDungeon.G.mapas[2])o[i.id]=f.graus?f.graus[g]:f.ch;return o},[hl,g])
   const [{m}]=await sql("select id m from rp_pixel_private.cat_areas where chave='olimpo'")
   const r=await sql(`select x.v item,count(distinct g)::int n from generate_series(1,$4::int) g cross join lateral (select premio from rp_pixel_private.dungeon_bau(jsonb_build_object('level',$1::int,'gold',g,'bag','[]'::jsonb),'viking',jsonb_build_object('espacos',90,'dungeon',jsonb_build_object('raridade',$3::int+1)),$1::int,$2)) q cross join lateral jsonb_array_elements_text(q.premio->'itens') x(v) group by 1`,[hl,m,g,N])
   const ruim=[],veio=Object.fromEntries(r.map(x=>[x.item,x.n]));for(const i of Object.keys(veio))assert(i.startsWith('pet-')||prev[i]>0,'baú nível '+hl+': caiu e a wiki não diz: '+i)
   for(const [i,q] of Object.entries(prev)){const n=veio[i]||0;if(Math.abs(n-q*N)>4.2*Math.sqrt(q*N+1))ruim.push(i+' '+(q*N).toFixed(1)+'/'+n)}assert.deepEqual(ruim,[],'baú '+g+' nível '+hl+': chance fora em '+ruim);console.log('baú',g,'nível',hl,'OK ·',r.length,'itens')}
  assert.deepEqual(j.erros,[]);console.log('Fontes da wiki OK')
 }finally{await j.fechar?.()}
 process.exit()
})().catch(e=>{console.error(e.message.slice(0,900));process.exit(1)})
