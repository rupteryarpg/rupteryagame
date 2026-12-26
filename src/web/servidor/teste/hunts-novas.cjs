// hunts-novas.sql e xp-55-a-100.sql: as três hunts do 55 ao 67, as passagens, a afinidade no golpe, a curva de XP e a volta de tudo. Num banco local.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),G=require('../gerar-hunts.cjs'),{montar}=G,MONSTROS=require('../../hunts.json').monstros,IDS=Object.keys(MONSTROS),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
// As chegadas e as passagens saem do próprio texto que entra em world_command.
const CHEGADAS=[...G.CHEGADAS.matchAll(/\((\d+),(\d+)\)/g)].map(m=>[+m[1],+m[2]]),PASSAGENS=[...G.PASSAGENS.matchAll(/\((\d+),(\d+),(\d+),(\d+)\)/g)].map(m=>m.slice(1).map(Number))
;(async()=>{
 const sql=ler('hunts-novas.sql'),volta=ler('desfazer-hunts-novas.sql'),m=montar();assert.equal(m.ida,sql,'rode node servidor/gerar-hunts.cjs');assert.equal(m.volta,volta,'rode node servidor/gerar-hunts.cjs')
 const b=await criar(),um=async(q,v)=>(await b.sql(q,v))[0]
 const foto=async()=>Object.fromEntries((await b.sql(`select 'função '||proname k,pg_get_functiondef(oid) v from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in('world_command','chegada_hunt','xp_do_nivel','casa_xp_total','level_xp')
  union all select 'criatura '||id,c::text from ${P}cat_criaturas c union all select 'espólio '||criatura||' '||item,chance::text from ${P}cat_espolio union all select 'área '||id,a::text from ${P}cat_areas a
  union all select 'vaga '||i,kind||' '||hx||' '||hy||' '||maxhp from ${P}olimpo_spawns where i<100000 union all select 'config '||chave,valor::text from ${P}cat_config`)).map(r=>[r.k,r.v]))
 const muda=(a,c)=>[...new Set([...Object.keys(a),...Object.keys(c)])].filter(k=>a[k]!==c[k])
 const nova=await foto();await b.db.exec(sql);assert.deepEqual(muda(nova,await foto()),[],'rodar de novo não muda')
 // Todo monstro das vagas existe no catálogo, com a vida dele; e o que ele larga é um item do jogo.
 assert.equal((await um(`select count(*)::int n from ${P}olimpo_spawns where hy/64 in(9,10,13)`)).n,108)
 assert.deepEqual(await b.sql(`select s.i from ${P}olimpo_spawns s left join ${P}cat_criaturas c on c.id=s.kind where s.hy/64 in(9,10,13) and (c.id is null or c.unidades<>s.maxhp)`),[])
 assert.deepEqual(await b.sql(`select e.criatura,e.item from ${P}cat_espolio e left join ${P}cat_itens i on i.id=e.item where e.criatura=any($1) and i.id is null and not exists(select from ${P}cat_config c where c.valor::text like '%"'||e.item||'"%')`,[IDS]).then(l=>l.filter(q=>!ler('catalogo.sql').includes("'"+q.item+"'"))),[])
 // Andar: cada passagem leva ao lugar certo, e o servidor desfaz quem tenta pular um pedaço.
 const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Hunt 1'})
 const poe=async(x,y)=>b.sql(`update ${P}players set x=$2,y=$3,updated_at=now()-interval '1 second' where user_id=$1`,[u.id,x,y]),vai=async(x,y)=>{await u.jogo('sync',{class_id:'glad',x,y,dir:3});const r=await um(`select x,y from ${P}players where user_id=$1`,[u.id]);return Math.abs(r.x-x)<40&&Math.abs(r.y-y)<40}
 for(const [fx,fy,tx,ty] of PASSAGENS){await poe(fx,fy);assert(await vai(tx,ty),'passagem '+[fx,fy,tx,ty]);await poe(1040,fy);assert(!await vai(tx,ty),'do meio não passa '+[tx,ty])}
 for(const [x,y] of CHEGADAS){await poe(1040,784);assert(await vai(x,y),'chegada pela Casa de Caça '+[x,y])}
 // A afinidade no golpe do servidor é a da tabela do dono: 150, 100, 60 e 0% (com a mesma defesa).
 const golpe=async(id,tipo)=>Number((await um(`select sum(v*100/(100+case when k in('slash','pierce','blunt','physical') then c.def else c.mdef end)*(1-greatest(-100,least(100,coalesce((c.resist->>k)::numeric,0)))/100)) d from ${P}cat_criaturas c,(values($2::text,1000::numeric)) q(k,v) where c.id=$1`,[id,tipo])).d)
 const FIS=['slash','pierce','blunt'],MAG=['magic','fire','ice','holy','dark','nature','poison'],c0=async id=>um(`select def,mdef from ${P}cat_criaturas where id=$1`,[id])
 for(const [id,q] of Object.entries(MONSTROS)){const d=await c0(id),tem=(l,k)=>l.includes(k)||l.includes('fisico')&&FIS.includes(k)||l.includes('magia')&&MAG.includes(k)
  for(const k of [...FIS,...MAG]){const vale=tem(q.imune,k)?0:tem(q.fraco,k)?1.5:tem(q.resiste,k)?.6:1,base=100000/(100+Number(FIS.includes(k)?d.def:d.mdef));assert(Math.abs(await golpe(id,k)-base*vale)<1,id+' '+k+' '+vale)}}
 for(const id of ['pd_pera','pd_flor','pd_tronco'])assert(MONSTROS[id].fraco.includes('fire'),'planta carnívora fraca a fogo: '+id)
 // A volta: tudo como era, sem mexer em conta, e aplicar outra vez dá o mesmo.
 await poe(500,CHEGADAS[0][1]);await b.db.exec(volta);const antiga=await foto();assert(muda(antiga,nova).length>120);await b.db.exec(volta);assert.deepEqual(muda(antiga,await foto()),[],'desfazer de novo não muda')
 assert.deepEqual(await um(`select x,y from ${P}players where user_id=$1`,[u.id]),{x:1040,y:784},'quem estava lá volta para a praça')
 assert.equal((await um(`select count(*)::int n from ${P}olimpo_spawns where hy/64 in(9,10,13)`)).n,0);assert.equal((await um(`select count(*)::int n from ${P}cat_criaturas where id=any($1)`,[IDS])).n,0)
 await b.db.exec(sql);assert.deepEqual(muda(nova,await foto()),[],'aplicar outra vez')
 console.log('Hunts do 55 ao 67: '+PASSAGENS.length+' passagens, '+CHEGADAS.length+' chegadas, '+IDS.length+' monstros, afinidade, volta e reaplicação certas');await b.fechar()
})().catch(e=>{console.error(String(e.stack||e).slice(0,1500));process.exit(1)})
