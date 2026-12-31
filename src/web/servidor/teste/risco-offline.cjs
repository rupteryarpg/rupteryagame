'use strict'
// Banco descartável local. Opcional: arquivo externo de fichas anonimizadas e destino dos resultados.
const fs=require('node:fs'),assert=require('node:assert/strict'),J=JSON.stringify
;(async()=>{
 const b=await require('./banco.cjs').criar({trancar:true}),{sql}=b,um=async(...a)=>(await sql(...a))[0]
 const src=fs.readFileSync(__dirname+'/../risco-offline.sql','utf8')
 await b.db.exec(src);await b.db.exec(src)
 const cais=['cs_cao','cs_guarda','cs_viuva'],baz=['bz_bolsa','bz_balanca','bz_tapete']
 function medida(ids,lento=false){return {s:900,p:{pots:lento?5:10},n:Object.fromEntries(ids.map((k,i)=>[k,ids.length===1?250:lento?[42,42,41][i]:[84,83,83][i]]))}}
 await sql('select setseed(0.42)')
 if(process.argv[2]){
 const rows=[]
 for(const {h,v,f} of JSON.parse(fs.readFileSync(process.argv[2])))for(const imb of [0,4]){
 const ficha={...f,poder:f.poder+(imb?.06:0)}
 for(const [mapa,ids,lento] of h==='clerig'?[['Cais dos Afogados',cais],['Cais · ritmo reduzido',cais,true],['Pomar de Dentes',['pd_pera','pd_flor','pd_tronco']],['Harpia da Fenda',['w_harpy_fenda']]]:[['Bazar do Fim do Mundo',baz],['Bazar · ritmo reduzido',baz,true],['Cais dos Afogados',cais]]){
 const {rate}=await um('select rp_pixel_private.offline_perigo($1::jsonb,$2,$3::jsonb,.5,$4::jsonb) rate',[J(ficha),h==='clerig'?58:150,J(medida(ids,lento)),J(imb?{physical:2,element:1,vitality:2,power:2}:{})])
 assert(rate>0)
 const {m,s}=await um("select count(*) filter(where v ? 'em')::int m,count(*) filter(where (v->>'salvou')::int>0)::int s from (select rp_pixel_private.offline_destino($1::float8,21600,$2::jsonb) v from generate_series(1,10000)) t",[rate,J(f.pet)])
 const r={h,v:v+imb,mapa,hp:f.hp,atk:f.atk,rate,m,s};rows.push(r)
 if(!lento&&[0,7].includes(r.v))console.log(h,r.v,mapa,rate,m,s)
 }}
 fs.writeFileSync(process.argv[3],J(rows))
 }
 assert.deepEqual((await um("select rp_pixel_private.offline_destino(0,100,'{}') v")).v,{})
 assert.equal((await um(`select rp_pixel_private.offline_destino(1000000,100,'{"ressuscita":30}') v`)).v.salvou,1)
 // Impose o segundo da morte só neste banco, para testar o pagamento de ponta a ponta.
 await b.db.exec(`create or replace function rp_pixel_private.offline_destino(taxa double precision,limite numeric,pet jsonb) returns jsonb language sql as $$select case when taxa>0 and limite>120 then '{"em":120}'::jsonb else '{}'::jsonb end$$`)
 for(const [bencao,anterior] of [[false,true],[false,false],[true,false]]){
 if(!anterior)await sql("update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{desde}','0') where chave='risco_offline'")
 const u=await b.usuario(),args={class_id:'clerig',nick:anterior?'Antes':bencao?'Guarda':'Teste'}
 await u.jogo('join',args)
 await sql("update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,clerig}',(data#>'{characters,clerig}')||$2::jsonb),rev=rev+1 where user_id=$1",[u.id,J({level:58,xp:79522,pots:200,bencao})])
 await u.jogo('join',args);await u.jogo('sync',{class_id:'clerig',x:1040,y:784,dir:3,vida:300})
 await sql(`update rp_pixel_private.combate set quando=now()-interval '6 hours',estado=estado||jsonb_build_object('off',$2::jsonb||jsonb_build_object('a',9,'em',extract(epoch from now())-21600)) where user_id=$1`,[u.id,J(medida(cais))])
 const pagar=async()=> (await um('select rp_pixel_private.offline_pagar($1,clock_timestamp()) r',[u.id])).r
 const r=await pagar();console.log(J(r)?.slice(0,550))
 if(anterior){assert(!r.morte);assert(r.cacou>120);continue}
 assert.equal(r.fim,'morte');assert.equal(r.cacou,120)
 assert(Object.values(r.mortes).reduce((a,b)=>a+b,0)<=19)
 assert.equal(r.morte.perdeu>0,!bencao)
 assert(!(await pagar())?.morte)
 const {c}=await um("select data#>'{characters,clerig}' c from rp_pixel_private.world_accounts where user_id=$1",[u.id])
 assert(!c.bencao);assert(Math.abs(c.xp-(79522+r.xp-r.morte.perdeu))<=1)
 }
 await b.fechar();console.log('ok')
})().catch(e=>{console.error(e.message,e.where,e.stack?.slice(0,400));process.exit(1)})
