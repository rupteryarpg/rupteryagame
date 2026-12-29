// Monstros repetidos (servidor/monstros-repetidos.sql): a lista só vai de novo quando muda, e quem não manda a marca recebe tudo.
// node repetidos.cjs (RP_PG_URL usa um PostgreSQL local)
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL}),def=async()=>(await b.sql("select pg_get_functiondef('public.rp_jogo(text,jsonb)'::regprocedure) d"))[0].d
 const com=await def();await b.db.exec(ler('monstros-repetidos.sql'));assert.equal(await def(),com,'rodar de novo não muda nada')
 const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Repetido 1'})
 const facil=new Set((await b.sql(`select id from ${P}cat_criaturas where nivel<10`)).map(c=>c.id)),c=JSON.parse(ler('teste/criaturas.json')).find(c=>facil.has(c[1])),v={x:c[2]*32+48,y:c[3]*32+16}
 await b.sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,v.x,v.y])
 const sync=(o={})=>u.jogo('sync',{class_id:'glad',x:v.x,y:v.y,dir:3,vida:150,...o})
 await sync();const velho=await sync();assert(velho.mobs.length>1,'há monstros por perto');assert(!('mk' in velho),'jogo antigo: resposta como antes')
 const um=await sync({mk:''});assert.equal(um.mk.length,8+5*um.mobs.length);assert.match(um.mk,/^[0-9a-f]+$/);assert.deepEqual(um.mobs,velho.mobs);assert(!um.so)
 const dois=await sync({mk:um.mk});assert.equal(dois.so,1);assert(!('mobs' in dois)&&!('mk' in dois));for(const c of ['self','agora','players','premios'])assert(c in dois,'o resto da resposta continua: '+c)
 assert.equal((await sync({mk:'abc'})).mobs.length,um.mobs.length,'marca errada: lista inteira')
 // Um só monstro muda: vai só ele, com a marca nova.
 const i=um.mobs[1][0],torta=um.mk.slice(0,13)+'zzzzz'+um.mk.slice(18),so=await sync({mk:torta});assert.deepEqual(so.mobs.map(m=>m[0]),[i]);assert.equal(so.so,1);assert.equal(so.mk,um.mk)
 // Todos perdem vida, todos caem, o tempo corre, todos renascem.
 await b.sql(`update ${P}olimpo_spawns set hp=1`);const tres=await sync({mk:um.mk});assert.equal(tres.mobs.length,um.mobs.length);assert(tres.mk!==um.mk,'vida mudou');assert(!(await sync({mk:tres.mk})).mobs)
 await b.sql(`update ${P}olimpo_spawns set generation=generation+1,wakes=now()+interval '20 seconds'`);const caiu=await sync({mk:tres.mk});assert(caiu.mobs.some(m=>m[3]>0),'monstro caído')
 await new Promise(r=>setTimeout(r,60));assert(!(await sync({mk:caiu.mk})).mobs,'o tempo de renascer sozinho não manda nada')
 await b.sql(`update ${P}olimpo_spawns set wakes=now()-interval '1 second'`);const volta=await sync({mk:caiu.mk});assert(volta.mobs?.some(m=>!m[3]),'renasceu')
 // A volta escreve rp_jogo inteiro: o que veio depois (casa-do-jogador.sql) entra de novo.
 console.log('Monstros repetidos: ok');await b.db.exec(ler('desfazer-monstros-repetidos.sql'))
 assert((await sync({mk:um.mk})).mobs.length,'jogo novo com o servidor antigo: lista inteira');await b.db.exec(ler('monstros-repetidos.sql'));await b.db.exec(ler('casa-do-jogador.sql'));await b.db.exec(ler('menos-peso.sql'));await b.db.exec(ler('chat.sql'));assert.equal((await def()).replace(/\s+/g,' '),com.replace(/\s+/g,' '))
 console.log('Volta: ok');await b.fechar?.();process.exit()
})().catch(e=>{console.log('FALHOU',e.stack);process.exit(1)})
