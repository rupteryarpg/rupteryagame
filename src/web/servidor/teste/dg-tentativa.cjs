// Entradas de hunt. Banco PGlite isolado, sem relógio ou sessão do servidor público.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.'
;(async()=>{
 const b=await criar({trancar:true}),{sql,db}=b
 try{
  const aplicar=(volta=false)=>db.exec(fs.readFileSync(path.join(__dirname,'..',(volta?'desfazer-':'')+'dg-tentativa.sql'),'utf8'))
  const funcoes=()=>sql("select proname,prosrc from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname in ('dungeon_command','dungeon_estado') order by 1")
  const novas=await funcoes()
  await aplicar();assert.deepEqual(await funcoes(),novas)
  await aplicar(true);const antigas=await funcoes();assert.notDeepEqual(antigas,novas)
  await aplicar(true);assert.deepEqual(await funcoes(),antigas)
  await aplicar();assert.deepEqual(await funcoes(),novas)
  await sql(`update ${P}cat_config set valor=valor||'{"chance":100,"abertaMin":30}' where chave='dungeons'`)
  const criarHeroi=async(h,nick)=>{
   const u=await b.usuario(),join=()=>u.jogo('join',{class_id:h,nick})
   await join()
   await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'level'],'60'),rev=rev+1 where user_id=$1`,[u.id,h])
   await join()
   u.dg=acao=>u.jogo('dungeon',{acao})
   u.local=async(x,y)=>{u.x=x;u.y=y;await sql(`update ${P}players set x=$2,y=$3,updated_at=clock_timestamp() where user_id=$1`,[u.id,x,y])}
   u.porta=async mapa=>{
    const [e]=await sql(`select * from ${P}dungeon_entrada($1,clock_timestamp())`,[mapa])
    await u.local(e.coluna*32+16,(mapa*64+(e.faixa===1?8:32)+1)*32+16)
   }
   u.sync=(mais={})=>u.jogo('sync',{class_id:h,x:u.x,y:u.y,dir:3,level:60,...mais})
   await u.local(1040,784);await u.sync()
   return u
  }
  const a=await criarHeroi('glad','Entrada A'),c=await criarHeroi('mage','Entrada B')
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[a.id])
  for(const u of [a,c])await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,u.id])
  const bloqueada=async(u,mapa)=>{
   await u.porta(mapa);assert.equal((await u.sync()).dg,undefined,'a porta continuou visível')
   assert.equal((await u.dg('entrar')).erro,'ja_foi')
  }
  await a.local(50,12*2048+44);await a.sync();assert.equal((await a.dg('entrar')).erro,'longe')
  await a.porta(12);assert((await a.sync()).dg)
  const r=await a.dg('entrar');assert(r.ok,JSON.stringify(r))
  await c.porta(12);assert((await c.sync()).dg)
  const s=await c.dg('entrar');assert.equal(s.dungeon?.v,r.dungeon.v)
  assert((await c.dg('sair')).ok)
  await bloqueada(c,12);await bloqueada(c,2)
  const seguir=await c.jogo('seguir');assert.equal(seguir.erro,'ja_foi',JSON.stringify(seguir))
  await a.local(r.dungeon.x,r.dungeon.y);await a.sync({morto:true});assert((await a.jogo('renascer')).heroi)
  await bloqueada(a,12)
  // O tempo avança uma janela em relação às duas visitas já usadas.
  await sql(`update ${P}dungeon_visitas set janela=janela-1 where user_id=$1`,[a.id])
  await sql(`update ${P}dungeons set janela=janela-1 where vaga=$1`,[r.dungeon.v])
  await a.porta(12);assert((await a.sync()).dg)
  const proxima=await a.dg('entrar');assert(proxima.ok,JSON.stringify(proxima))
  console.log('OK · uma tentativa, party, saída, troca de mapa, morte, nova janela e reversão')
 }finally{await b.fechar()}
})().catch(e=>{console.error(e.message.slice(0,450),e.stack?.slice(-390));process.exit(1)})
