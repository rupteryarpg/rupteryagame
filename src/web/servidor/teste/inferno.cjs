// inferno-e-praga.sql: os dois mapas novos, as passagens entre eles e a volta de tudo. Num banco local.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),{montar,NOVOS}=require('../gerar-inferno.cjs'),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{
 const sql=ler('inferno-e-praga.sql');assert.equal(montar(sql),sql,'rode node servidor/gerar-inferno.cjs')
 const b=await criar(),um=async(q,v)=>(await b.sql(q,v))[0]
 // O retrato do servidor: as funções, os números e os lugares.
 const foto=async()=>Object.fromEntries((await b.sql(`select 'função '||proname k,pg_get_functiondef(oid) v from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in('chefe_regras','chefe_mec','world_command','chegada_hunt')
  union all select 'criatura '||id,c::text from ${P}cat_criaturas c union all select 'espólio '||criatura||' '||item,chance::text from ${P}cat_espolio union all select 'área '||id,a::text from ${P}cat_areas a
  union all select 'vaga '||i,kind||' '||hx||' '||hy||' '||maxhp from ${P}olimpo_spawns where i<100000 union all select 'config '||chave,valor::text from ${P}cat_config`)).map(r=>[r.k,r.v]))
 const muda=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k])
 await b.db.exec(ler('desfazer-chefes-justos.sql')) // veio depois e troca um dos números daqui (forca.ajuste.w_rainha): sai antes
 const nova=await foto();await b.db.exec(sql);assert.deepEqual(muda(nova,await foto()),[],'rodar de novo não muda')
 // Todo monstro das vagas existe no catálogo, com a vida dele; e o que ele larga é um item do jogo.
 assert.deepEqual(await b.sql(`select s.i from ${P}olimpo_spawns s left join ${P}cat_criaturas c on c.id=s.kind where s.hy/64 in(7,8) and (c.id is null or c.unidades<>s.maxhp)`),[])
 assert.deepEqual(await b.sql(`select e.item from ${P}cat_espolio e left join ${P}cat_itens i on i.id=e.item where e.criatura=any($1) and i.id is null and e.item not in(select jsonb_array_elements_text('[]'))`,[NOVOS]).then(async l=>{const M=new Set(Object.keys((await um(`select valor v from ${P}cat_config where chave='oficios'`))?.v?.materiais||{}));return l.filter(e=>M.size&&!M.has(e.item))}),[])
 // Andar pelos mapas: cada passagem leva ao lugar certo, e o servidor desfaz quem tenta pular um pedaço.
 const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Inferno 1'})
 const poe=async(x,y)=>b.sql(`update ${P}players set x=$2,y=$3,updated_at=now()-interval '1 second' where user_id=$1`,[u.id,x,y]),vai=async(x,y)=>{await u.jogo('sync',{class_id:'glad',x,y,dir:3});const r=await um(`select x,y from ${P}players where user_id=$1`,[u.id]);return Math.hypot(r.x-x,r.y-y)<2}
 const passagens=[[2032,14672,80,15440],[16,15440,1968,14672],[2032,13008,80,16720],[16,16720,1968,13008],[2032,16720,80,17104],[16,17104,1968,16720],[2032,17104,80,17488],[16,17488,1968,17104]]
 for(const [fx,fy,tx,ty] of passagens){await poe(fx,fy);assert(await vai(tx,ty),'passagem '+[fx,fy,tx,ty]);if(ty===16720&&tx===80)continue/* a 32 px da chegada pela Casa de Caça, que vale de qualquer lugar */;await poe(1040,fy);assert(!await vai(tx,ty),'do meio do mapa não passa '+[fx,fy,tx,ty])}
 for(const [x,y] of [[112,14672],[112,16720]]){await poe(1040,784);assert(await vai(x,y),'chegada pela Casa de Caça '+[x,y])}
 // A volta: tudo como era, sem mexer em conta, e aplicar outra vez dá o mesmo.
 await poe(500,16720);const volta=ler('desfazer-inferno-e-praga.sql');await b.db.exec(volta);const antiga=await foto();assert(muda(antiga,nova).length>100);await b.db.exec(volta);assert.deepEqual(muda(antiga,await foto()),[],'desfazer de novo não muda')
 assert.deepEqual(await um(`select x,y from ${P}players where user_id=$1`,[u.id]),{x:1040,y:784},'quem estava lá volta para a praça')
 assert.equal((await um(`select count(*)::int n from ${P}olimpo_spawns where hy/64 in(7,8)`)).n,0);assert.equal((await um(`select count(*)::int n from ${P}cat_criaturas where id=any($1)`,[NOVOS])).n,0)
 await b.db.exec(sql);assert.deepEqual(muda(nova,await foto()),[],'aplicar outra vez')
 console.log('Plague e Profundezas: '+passagens.length+' passagens, 2 chegadas, volta e reaplicação certas');await b.fechar()
})().catch(e=>{console.error(String(e.stack||e).slice(0,1500));process.exit(1)})
