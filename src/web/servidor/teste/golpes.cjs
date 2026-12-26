// golpes-que-contam.sql: o servidor acompanha o salto, os golpes guardados numa demora contam, e ninguém entra com a vida de PvP zerada.
// node servidor/teste/golpes.cjs (RP_PG_URL usa um PostgreSQL local)
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL}),fs_=async()=>Object.fromEntries((await b.sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)) d from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in('rp_pixel_private','public') and p.prokind='f'`)).map(r=>[r.n,r.d]))
 const com=await fs_();await b.db.exec(arq('golpes-que-contam.sql'));assert.deepEqual(await fs_(),com,'rodar de novo não muda nada')
 const medir=async novo=>{
  const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Golpe '+(novo?'Novo':'Velho')})
  const v={x:1040,y:29008},onde=async()=>(await b.sql(`select x,y,hp from ${P}players where user_id=$1`,[u.id]))[0],poe=(x,y,seg=20)=>b.sql(`update ${P}players set x=$2,y=$3,updated_at=now()-make_interval(secs=>$4::float8) where user_id=$1`,[u.id,x,y,seg]),sync=(x,y,o={})=>u.jogo('sync',{class_id:'glad',x,y,dir:3,vida:150,...o})
  await sync(v.x,v.y).catch(()=>{});await poe(v.x,v.y,0)
  // 1. três casas na diagonal, quatro em linha: o servidor chega lá; vinte casas, não.
  const alcanca=async(dx,dy)=>{await poe(v.x,v.y,0);let n=0;for(;n<6;n++){await espera(125);await sync(v.x+dx,v.y+dy);const o=await onde();if(Math.hypot(o.x-v.x-dx,o.y-v.y-dy)<1)return n+1}return null}
  const r={diagonal:await alcanca(96,96),linha:await alcanca(128,0),duas:await alcanca(64,0),longe:await alcanca(640,0)};r.parado=(await onde()).x===v.x
  // 2. dez golpes básicos guardados durante uma demora de 10 s: quantos o servidor aceita.
  const [ficha]=await b.sql(`select ficha->>'ritmo' r from ${P}combate where user_id=$1`,[u.id]),ritmo=+ficha.r*1000+20,q=Math.floor(10000/ritmo)
  await b.passar(u,60);let s=await sync(v.x,v.y,{batch:1,hits:[],usos:Array.from({length:q},(_,i)=>['a',Math.round((q-1-i)*ritmo)])});r.guardados=q;r.recusados=s.recusas.length
  // Quem mente a idade não bate mais depressa: o dobro de golpes no mesmo tempo continua recusado.
  await b.passar(u,60);s=await sync(v.x,v.y,{batch:2,hits:[],usos:Array.from({length:q*2},(_,i)=>['a',Math.round((q*2-1-i)*ritmo/2)])});r.dobro=s.recusas.length
  // 3. o golpe dado no caminho: o herói andou 500 px numa demora de 4 s e bateu num monstro ao lado de onde está agora. Em 0,2 s, não dava para estar lá.
  const [m]=await b.sql(`select i,hx,hy,generation g from ${P}olimpo_spawns where hy/64=14 and i<20000 and hx between 20 and 40 order by i limit 1`),mx=m.hx*32+16,my=m.hy*32+16;let lote=2
  const bate=async seg=>{await b.sql(`delete from ${P}party_members where user_id=$1`,[u.id]);await b.passar(u,60);const {copia}=(await b.sql(`select copia from ${P}players where user_id=$1`,[u.id]))[0],i=copia*100000+m.i,vida=async()=>{const [z]=await b.sql(`select coalesce(hp,maxhp) v,generation g from ${P}olimpo_spawns where i=$1`,[i]);return z}
   await poe(mx-532,my,seg);const a=await vida();for(let k=0;k<4;k++){await b.passar(u,60);if(k)await poe(mx-532,my,seg);await sync(mx-32,my,{batch:++lote,hits:[[m.i,a.g,1]],usos:[['a',50]]})}const d=await vida();return d.g!==a.g||d.v<a.v}
  await poe(mx-532,my,20);await sync(mx-532,my);r.noCaminho=await bate(4);r.semTempo=await bate(.2)
  // 4. caiu no PvP e fechou o jogo.
  await b.sql(`update ${P}players set hp=0,last_hurt=now()-interval '20 seconds' where user_id=$1`,[u.id]);await u.jogo('join',{class_id:'glad',nick:'Golpe '+(novo?'Novo':'Velho')});r.volta=(await onde()).hp
  await b.sql(`update ${P}players set hp=0,last_hurt=now()-interval '3 seconds' where user_id=$1`,[u.id]);await u.jogo('join',{class_id:'glad',nick:'Golpe '+(novo?'Novo':'Velho')});r.cedo=(await onde()).hp;return r}
 const n=await medir(true);console.log('agora ',JSON.stringify(n))
 assert(n.diagonal&&n.diagonal<=3&&n.linha&&n.linha<=3&&n.duas===1,'o servidor acompanha o salto');assert(!n.longe&&n.parado,'longe demais continua recusado')
 assert(n.guardados>=6&&n.recusados===0,'todos os golpes guardados contam');assert(n.dobro>=n.guardados-3,'bater em dobro continua recusado');assert(n.noCaminho&&!n.semTempo,'golpe dado no caminho conta, no limite de sempre');assert.equal(n.volta,100);assert.equal(n.cedo,0)
 await b.db.exec(arq('desfazer-golpes-que-contam.sql'));const sem=await fs_();assert.deepEqual(Object.keys(com).filter(k=>com[k]!==sem[k]).sort(),['rp_pixel_private.jogo_command(text,jsonb)',Object.keys(com).find(k=>k.includes('longe_do_golpe')),'rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)','rp_pixel_private.world_command(text,jsonb)'],'só estas mudam')
 await b.db.exec(arq('desfazer-golpes-que-contam.sql'));assert.deepEqual(await fs_(),sem);const a=await medir(false);console.log('antes ',JSON.stringify(a));assert(!a.diagonal&&!a.linha&&a.recusados>0&&!a.noCaminho&&a.volta===0,'o defeito existia')
 await b.db.exec(arq('golpes-que-contam.sql'));assert.deepEqual(await fs_(),com,'ida e volta: tudo igual');console.log('Golpes que contam: ok');process.exit()
})().catch(e=>{console.log('FALHOU',e.stack);process.exit(1)})
