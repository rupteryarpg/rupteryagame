// De onde cai o quê, no sorteio de verdade do servidor (premiar e dungeon_bau): cada hunt, chefe de sala, Eco e dungeon, milhares de vezes, e
// nenhuma peça fora da regra do dono (24/12/2026): hunt até Épico; Lendário e Mítico só de chefe de sala, Eco, chefe da dungeon e o baú dele; a
// peça de um chefe só dele e do Eco dele; dungeon no nível do mais alto da party, com a chance de cada andar igual à de antes de todos virarem Premier.
// Uso: node servidor/teste/saque.cjs   ·   VEZES=2000 sorteios por monstro   ·   TABELA=1 mostra a conta de cada lugar
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),P='rp_pixel_private.'
const ler=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'../..',f),'utf8')),R=ler('saque.json'),G=ler('dungeon.json'),N=+process.env.VEZES||400
const NOMES=['Comum','Incomum','Raro','Épico','Lendário','Mítico']
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL}),{sql}=b
 // A regra e o nível mínimo no banco são os do jogo.
 const cfg=Object.fromEntries((await sql(`select chave,valor from ${P}cat_config where chave in('saque','dungeons')`)).map(r=>[r.chave,r.valor]));assert.deepEqual(cfg.saque,R);assert.deepEqual(cfg.dungeons,G)
 const itens=new Map((await sql(`select id,raridade r,nivel n,slot,fonte,kit from ${P}cat_itens`)).map(i=>[i.id,i]))
 const total={},LIMITE=8
 // Sorteia N abates e devolve [peça de equipamento, vezes]. Mochila e saldo zerados a cada um: o que cai sempre cabe.
 const abates=(quem,area,grau,modo,hl,nivel,queda)=>sql(`select x.v item,count(*)::int n from generate_series(1,$1::int) g cross join lateral (select premio from ${P}premiar(jsonb_build_object('level',$2::int,'xp',0,'gold',0,'kills',g*5+1,'pots',0,'bag','[]'::jsonb),'{}'::jsonb,'viking','{"espacos":90,"mp":100}'::jsonb||$8::jsonb,$3,$4,$5,1,false,$6,$7)) q cross join lateral jsonb_array_elements_text(q.premio->'itens') x(v) group by 1`,[N,hl,quem,area,grau,modo,nivel,JSON.stringify(queda?{queda}:{})]),nivelDe=(hl,n)=>Math.round(hl*G.niveis[n]/100)
 const baus=(classe,hl,nivel,mapa)=>sql(`select x.v item,count(*)::int n from generate_series(1,$1::int) g cross join lateral (select premio from ${P}dungeon_bau(jsonb_build_object('level',$2::int,'gold',g,'bag','[]'::jsonb),$3,jsonb_build_object('espacos',90,'dungeon',jsonb_build_object('raridade',1+g%4)),$4,$5)) q cross join lateral jsonb_array_elements_text(q.premio->'itens') x(v) group by 1`,[N,hl,classe,nivel,mapa])
 const casos=[]
 const caso=(grupo,onde,puxa,ok)=>casos.push(async()=>{
  const l=(await puxa()).map(x=>({...itens.get(x.item.split('~')[0]),id:x.item,vezes:x.n})).filter(i=>i.slot),t=total[grupo]??={sorteios:0,r:[0,0,0,0,0,0],proprias:0,niveis:[]}
  t.sorteios+=N;for(const i of l){assert(!R.fora.includes(i.slot),onde+': caiu peça de espaço aposentado, '+i.id);const e=ok(i);assert(!e,onde+': '+e+' · '+i.id+' ('+NOMES[i.r]+' nível '+i.n+(i.fonte?', de '+i.fonte:'')+')');if(i.fonte)t.proprias+=i.vezes;else{t.r[i.r]+=i.vezes;t.niveis.push(i.n)}}
 })
 const daHunt=hl=>i=>i.fonte?'peça de chefe':i.r>R.tetoHunt?'acima de Épico':i.n>hl+3?'acima do nível do herói':''
 // 1. Hunts: cada monstro de cada mapa, no nível dele e com um herói 100, comum e Elite.
 const vagas=await sql(`select distinct s.kind,s.hy/64 area,a.chave,c.nivel from ${P}olimpo_spawns s join ${P}cat_areas a on a.id=s.hy/64 join ${P}cat_criaturas c on c.id=s.kind where s.i<20000 and s.hy/64<21 order by 2,4`)
 for(const v of vagas)for(const [hl,grau] of [[Math.max(1,v.nivel),0],[100,0],[100,1+vagas.indexOf(v)%4]])caso(grau?'Hunt, Elite':'Hunt','hunt '+v.chave+' · '+v.kind,()=>abates(v.kind,v.area,grau,'caca',hl,null),daHunt(hl))
 // 2. Chefes de sala e Ecos: a peça com dono só sai do dono.
 for(const {id} of await sql(`select id from ${P}cat_criaturas where chefe order by id`))for(const hl of [50,75,120]){
  caso('Chefe de sala','sala · '+id,()=>abates(id,-1,0,'sala',hl,null),i=>i.fonte&&i.fonte!==id?'peça de outro chefe':i.n>hl&&!i.fonte?'acima do nível do herói':'')
  caso('Eco','eco · '+id,()=>abates(id,2,0,'eco',hl,hl),i=>i.fonte!=='eco-'+id.slice(2)?'peça que não é deste Eco':'')
 }
 // 3. Dungeons, com heróis de vários níveis: elites, Premier e baú. 4. Ruptura de quest: os monstros dela seguem a regra das hunts.
 for(const [mapa,M] of Object.entries(G.mapas))for(const hl of [30,60,100,180]){
  M.especies.forEach((l,andar)=>{for(const id of new Set(l))caso('Dungeon, Elite','dungeon '+mapa+' andar '+(andar+1)+' · '+id,()=>abates(id,21,4,'caca',hl,nivelDe(hl,andar),Math.min(3,andar+1)),daHunt(hl))})
  caso('Dungeon, Premier','dungeon '+mapa+' · Premier',()=>abates(M.premier,21,4,'caca',hl,hl,4),i=>i.fonte?'peça de chefe de sala':i.n>hl+3?'acima do nível do herói':'')
  for(const classe of ['viking','mage'])caso('Dungeon, baú','dungeon '+mapa+' · baú nível '+hl,()=>baus(classe,hl,hl,+mapa),i=>i.fonte?'peça de chefe de sala':i.r<1?'abaixo de Incomum':i.n>hl+3?'acima do nível do herói':'')
 }
 for(const [mapa,M] of Object.entries(ler('quests.json').mapas))for(const id of new Set(M.monstros.map(q=>q[1])))caso('Ruptura de quest','ruptura '+mapa+' · '+id,()=>abates(id,21,0,'caca',20,null),daHunt(20))
 for(let i=0;i<casos.length;i+=LIMITE)await Promise.all(casos.slice(i,i+LIMITE).map(f=>f()))
 // As raridades de cima continuam caindo de onde devem, na mesma chance de antes.
 const pc=(g,...rs)=>rs.reduce((a,r)=>a+total[g].r[r],0)/total[g].sorteios,perto=(nome,veio,quer,n)=>assert(Math.abs(veio-quer)<=5*Math.sqrt(quer*(1-quer)/n)+1e-9,nome+': esperado '+(quer*100).toFixed(2)+'%, veio '+(veio*100).toFixed(2)+'%')
 for(const g of ['Chefe de sala','Dungeon, Premier','Dungeon, baú'])assert(total[g].r[4]>0&&total[g].r[5]>0||N<1000,g+': Lendário e Mítico não caíram')
 perto('hunt solta equipamento',pc('Hunt',0,1,2,3),.08,total.Hunt.sorteios);perto('chefe de sala solta equipamento',pc('Chefe de sala',0,1,2,3,4,5),.2,total['Chefe de sala'].sorteios);perto('Premier solta equipamento',pc('Dungeon, Premier',0,1,2,3,4,5),.36,total['Dungeon, Premier'].sorteios)
 if(process.env.TABELA)for(const [g,t] of Object.entries(total))console.log(g.padEnd(18),String(t.sorteios).padStart(7),'sorteios ·',NOMES.map((n,r)=>n+' '+(100*t.r[r]/t.sorteios).toFixed(2)+'%').join(' · '),'· do próprio chefe '+(100*t.proprias/t.sorteios).toFixed(1)+'%'+(t.niveis.length?' · nível '+Math.min(...t.niveis)+' a '+Math.max(...t.niveis):''))
 console.log('Quedas OK ·',casos.length,'lugares ·',Object.values(total).reduce((a,t)=>a+t.sorteios,0),'sorteios · nenhuma peça fora da regra');await b.fechar();process.exit(0)
})().catch(e=>{console.error(e.message.slice(0,900));process.exit(1)})
