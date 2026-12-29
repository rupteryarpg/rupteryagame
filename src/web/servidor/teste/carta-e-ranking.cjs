// Ranking de nível e de Poder e carta do herói (carta-e-ranking.sql), no banco local: a ordem e o Poder batem com a conta antiga, a lista fica guardada,
// só mede quem mudou, a carta não leva nada da conta, conta DEV liga e desliga, e a volta devolve o ranking de antes.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar,ULTIMOS}=require('./banco.cjs')
const P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const espera=async(p,e)=>{await assert.rejects(p,x=>{assert.match(x.message,new RegExp(e));return true})}
;(async()=>{
 const b=await criar({ordem:ULTIMOS.filter(f=>f!=='carta-e-ranking')}),sql=b.sql
 try{
  // Peças de verdade, uma por espaço, para cada classe.
  const herois=['glad','arch','viking','mage','pyro','clerig','dwarf','monk'],contas=[]
  const pecas=await sql(`select id,slot,nivel from ${P}cat_itens where slot in('helmet','chest','weapon','ring','neck') order by nivel,id`).catch(()=>null)
  for(let k=0;k<70;k++){
   const u=await b.usuario(),c=herois[k%8],nivel=1+(k*37)%200,eq={}
   for(const s of ['helmet','chest','weapon','ring','neck']){const l=(pecas||[]).filter(i=>i.slot===s&&(i.nivel||1)<=nivel);if(l.length)eq[s]=l[(k*7)%l.length].id}
   const h={nick:'Heroi '+k,level:nivel,xp:k*10,gold:987654,kills:3,pots:5,bag:['segredo-da-mochila'],equipment:eq,starKeys:{equipment:{weapon:'marca-'+k}},joias:{['marca-'+k]:{s:2,p:[null,null]},'marca-solta':{s:1,p:[]}},pets:{tem:['fenix'],ativo:k%2?'fenix':'dragao'},...(c==='mage'?{outfit:'skel'}:{})}
   await sql(`insert into ${P}world_accounts(user_id,active,data,saved_at) values($1,$2,$3::jsonb,now())`,[u.id,c,JSON.stringify({nick:'Conta '+k,email:'segredo@exemplo.com',characters:{[c]:h,...(k%5===0?{sam:null,glad:h}:{})}})]);contas.push({...u,c})
  }
  const eu=contas[3],rank=(tipo,classe='',u=eu)=>u.rpc('rp_guilda',{op:'ranking',payload:{tipo,classe}}),limpa=l=>l.map(({nick,classe,nivel,poder,eu,guilda})=>({nick,classe,nivel,poder,eu,guilda}))
  const antes={};for(const c of ['','mage','glad'])for(const t of ['nivel','poder'])antes[t+c]=(await rank(t,c)).ranking
  await b.db.exec(ler('carta-e-ranking.sql'));await b.db.exec(ler('carta-e-ranking.sql'))
  for(const c of ['','mage','glad']){
   const n=await rank('nivel',c),p=await rank('poder',c)
   assert.deepEqual(limpa(n.ranking).map(x=>x.nick+x.nivel),antes['nivel'+c].map(x=>x.nick+x.nivel),'ordem por nível '+c)
   assert.deepEqual(limpa(p.ranking).map(x=>x.poder),antes['poder'+c].map(x=>x.poder),'Poder igual ao de antes '+c)
   assert(p.ranking.every(x=>/^[0-9a-f-]{36}$/.test(x.codigo)))
  }
  console.log('ok ordem e Poder iguais aos de antes, com e sem filtro')
  // O Supabase recusa update e delete sem where vindos do jogo (safeupdate no authenticator), e o banco local não tem essa trava. Foi assim que a lista parou em 27/12/2026.
  for(const {nome,src} of await sql(`select proname nome,prosrc src from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in('ranking_medir','ranking_atualizar','ranking_lista','ranking_posicao','carta_do_heroi')`))
   for(const [q] of src.replace(/--.*/g,'').matchAll(/\b(?:update\s+rp_pixel_private|delete\s+from)\b[^;]*;/gi))assert(/\bwhere\b/i.test(q),nome+' grava sem where: '+q)
  console.log('ok nenhuma gravação sem where')
  // Posição de quem pede, também fora dos 50.
  for(const u of contas){for(const t of ['nivel','poder']){const r=await rank(t,'',u),i=r.ranking.findIndex(x=>x.codigo===r.minha.codigo);if(i>=0)assert.equal(r.minha.pos,i+1,t);else assert(r.minha.pos>50)}}
  assert.equal((await rank('nivel','mage')).minha?.pos,(await rank('nivel','mage')).ranking.findIndex(x=>x.eu)+1);assert.equal((await rank('nivel','viking')).minha.pos,null)
  console.log('ok posição de cada um')
  // Guardada: não mede de novo antes da hora e, na hora, mede só quem mudou.
  const medidos=()=>sql(`select user_id,classe,medido,poder from ${P}ranking_herois order by user_id,classe`)
  const a=await medidos(),outro=contas[20];await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',active,'level'],'200'),saved_at=clock_timestamp() where user_id=$1`,[outro.id]);await rank('nivel','',contas[8])
  let d=await medidos();assert.equal(d.find(x=>x.user_id===outro.id&&x.classe===outro.c).medido.getTime?.()??0,a.find(x=>x.user_id===outro.id&&x.classe===outro.c).medido.getTime?.()??0,'mediu antes da hora')
  await sql(`update ${P}ranking_vez set feito=now()-interval '6 minutes'`);const r2=await rank('nivel','',contas[8]);assert(r2.ha<5);d=await medidos()
  const mudou=d.filter((x,i)=>String(x.medido)!==String(a[i].medido)||+x.medido!==+a[i].medido).map(x=>x.user_id);assert.deepEqual([...new Set(mudou)].filter(x=>x!==contas[8].id),[outro.id]);assert(r2.ranking.slice(0,3).some(x=>x.nick==='Heroi 20'))
  console.log('ok lista guardada por 5 minutos e só mede quem mudou')
  // A carta.
  const l=(await rank('poder')).ranking,alvo=l.find(x=>!x.eu&&x.classe==='mage'),{carta}=await eu.rpc('rp_guilda',{op:'carta',payload:{codigo:alvo.codigo}})
  assert.equal(carta.nick,alvo.nick);assert.equal(carta.poder,alvo.poder);assert.equal(carta.visual,'skel');assert.equal(carta.pos.poder,l.indexOf(alvo)+1);assert.equal(carta.eu,false)
  const texto=JSON.stringify(carta),ids=new Set(contas.map(c=>c.id));for(const x of ['segredo','987654','Conta','marca-','email','gold','bag','user_id','xp'])assert(!texto.includes(x),'a carta leva '+x)
  assert(!(texto+JSON.stringify(l)).match(/[0-9a-f-]{36}/g).some(x=>ids.has(x)),'id de conta na resposta')
  assert.deepEqual(Object.keys(carta.joias),['weapon'])
  const minha=(await eu.rpc('rp_guilda',{op:'carta',payload:{}})).carta;assert.equal(minha.eu,true);assert.equal(minha.classe,eu.c);assert.equal(minha.pet,'fenix');assert.equal((await contas[4].rpc('rp_guilda',{op:'carta',payload:{}})).carta.pet,null,'pet que não é dele')
  await espera(eu.rpc('rp_guilda',{op:'carta',payload:{codigo:'x'}}),'carta_sumiu');await espera(eu.rpc('rp_guilda',{op:'carta',payload:{codigo:'00000000-0000-4000-8000-000000000000'}}),'carta_sumiu')
  await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',active,'level'],'199'),saved_at=clock_timestamp() where user_id=$1`,[eu.id]);assert.equal((await eu.rpc('rp_guilda',{op:'carta',payload:{}})).carta.nivel,199,'a minha é sempre a de agora')
  console.log('ok carta só com o que é do personagem')
  // Herói apagado some; conta DEV liga e desliga.
  await sql(`update ${P}world_accounts set data=data#-array['characters',active],saved_at=clock_timestamp() where user_id=$1`,[contas[9].id]);await sql(`update ${P}ranking_vez set feito='-infinity'`);await rank('nivel');assert.equal((await sql(`select count(*)::int n from ${P}ranking_herois where user_id=$1`,[contas[9].id]))[0].n,0)
  await sql(`update ${P}ranking_herois set dev=true where user_id=$1`,[eu.id]);assert((await rank('nivel')).minha);await sql(`update ${P}ranking_vez set com_dev=false`);await sql(`update ${P}ranking_herois set medido=clock_timestamp() where user_id=$1`,[eu.id])
  const sem=await rank('nivel');assert.equal(sem.minha,null);assert(!sem.ranking.some(x=>x.eu));await sql(`update ${P}ranking_vez set com_dev=true`)
  console.log('ok herói apagado e contas DEV')
  // Fora da porta: ninguém lê a tabela nem chama as funções direto.
  for(const q of [`select * from ${P}ranking_herois`,`select ${P}ranking_atualizar(true)`,`select ${P}carta_do_heroi('${eu.id}','{}')`])await espera(b.db.transaction(async tx=>{await tx.exec('set local role authenticated');await tx.query(q)}),'permission denied')
  await assert.rejects(rank('outro'));assert.deepEqual((await rank('gvg_herois')).ranking,[])
  // Tempo com a lista cheia.
  const t0=Date.now();for(let k=0;k<20;k++)await rank('poder','',contas[30+k]);const guardada=(Date.now()-t0)/20
  await b.db.exec(ler('desfazer-carta-e-ranking.sql'));await b.db.exec(ler('desfazer-carta-e-ranking.sql'));const t1=Date.now();for(let k=0;k<10;k++)await rank('poder','',contas[50+k]);const antiga=(Date.now()-t1)/10
  const novo=contas[65];assert(!(await rank('nivel','',novo)).ranking[0].codigo);await assert.rejects(novo.rpc('rp_guilda',{op:'carta',payload:{}}));assert.equal((await sql(`select to_regclass('${P}ranking_herois') r`))[0].r,null)
  await b.db.exec(ler('carta-e-ranking.sql'));assert((await rank('nivel','',novo)).ranking[0].codigo)
  console.log('ok a volta devolve o ranking de antes, e dá para aplicar de novo · abrir por Poder: '+antiga.toFixed(1)+' ms antes, '+guardada.toFixed(1)+' ms agora')
  console.log('Carta e ranking OK')
 }catch(e){console.error(e);process.exitCode=1}finally{await b.fechar()}
})()
