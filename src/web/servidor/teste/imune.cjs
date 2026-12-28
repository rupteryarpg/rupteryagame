// "Onde tem imunidade é imune e acabou" (dono, 27/12/2026): o golpe de um tipo a que o monstro é imune tira zero no servidor, com crítico, sangramento, passiva
// e penetração; no golpe misto só conta a parte do outro tipo. Num banco local: node servidor/teste/imune.cjs   A tela: servidor/teste/imune-tela.cjs
'use strict'
const assert=require('node:assert/strict'),{criar}=require('./banco.cjs'),P='rp_pixel_private.'
;(async()=>{const b=await criar({}),um=async(q,v)=>(await b.sql(q,v))[0],MIL=1e7
 try{
  await b.db.exec(require('node:fs').readFileSync(require('node:path').join(__dirname,'../ajuste-sets-e-hunts.sql'),'utf8'))
  // 1. A conta: cada monstro do jogo contra cada tipo a que é imune, com tudo o que aumenta o golpe.
  const f={atk:5000,poder:3,fisico:80,magico:80,crit:100,critdano:200,penetra:60,pen:90,elite:50,elementos:{},bonus:{},pet:{}}
  const L=await b.sql(`select c.id,k.key k,${P}forca($1::jsonb||jsonb_build_object('kind',k.key,'elementos',jsonb_build_object(k.key,30),'bonus',jsonb_build_object(k.key,400)),c)::float8 v from ${P}cat_criaturas c,jsonb_each_text(c.resist) k where k.value::numeric>=100`,[JSON.stringify(f)])
  assert(L.length>40,'poucos pares: '+L.length);for(const x of L)assert.equal(x.v,0,x.id+' imune a '+x.k)
  // 2. O golpe de verdade pelo servidor.
  const u=await b.usuario();u.n=0;await u.jogo('join',{class_id:'viking',nick:'Imune'})
  await b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters','viking'],(data->'characters'->'viking')||'{"level":60,"equipment":{}}'),rev=rev+1 where user_id=$1`,[u.id]);await u.jogo('join',{class_id:'viking',nick:'Imune'})
  const c=b.criaturas.find(c=>c[1]==='cs_guarda');assert(c,'sem Guarda do Cais');const sync=(x={})=>u.jogo('sync',{class_id:'viking',x:u.x,y:u.y,dir:3,vida:300,...x})
  u.x=1040;u.y=784;await sync();u.x=c[2]*32+48;u.y=c[3]*32+16;await b.sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,u.x,u.y]);await sync()
  const linha=c[0]+100000*(await um(`select copia from ${P}players where user_id=$1`,[u.id])).copia
  async function golpe(mais){await b.sql(`update ${P}combate set ficha=(ficha-'elementos'-'bonus'-'pet'-'verdadeiro')||'{"elementos":{},"bonus":{}}'||$2::jsonb,ficha_ate=now()+interval '1 day',estado=estado-'sangra' where user_id=$1`,[u.id,JSON.stringify(mais)]);await b.passar(u,30)
   const g=(await um(`update ${P}olimpo_spawns set maxhp=$3,hp=$3,wakes=null,x=null,y=null,generation=(select g from generate_series(generation,generation+99) g where ${P}elite_grade($2,g)=0 limit 1) where i=$1 returning generation g`,[linha,c[0],MIL])).g
   const r=await sync({batch:++u.n,usos:[['a',0]],hits:[[c[0],g,1]]});await b.passar(u,3);const d=await sync({batch:++u.n});return {v:MIL-(await um(`select hp from ${P}olimpo_spawns where i=$1`,[linha])).hp,crit:(r.criticos||[]).length,sangra:[...(r.sangrias||[]),...(d.sangrias||[])].length}}
  for(const [nome,x] of [['seco',{crit:0,sangra:0}],['crítico',{crit:100,sangra:0}],['sangramento',{crit:0,sangra:100}],['tudo',{crit:100,sangra:100,penetra:60}]])assert.deepEqual(await golpe({kind:'slash',...x}),{v:0,crit:0,sangra:0},nome)
  // misto: 20% de fogo no golpe de corte vale o mesmo que só o fogo; o corte não soma nada
  const misto=(await golpe({kind:'slash',crit:0,sangra:0,elementos:{fire:20}})).v,esp=await um(`select (${P}forca(ficha||'{"kind":"slash","elementos":{"fire":20}}',m)/ (${P}forca(ficha||'{"kind":"fire","elementos":{},"magico":0}',m)*.2))::float8 v from ${P}combate,${P}cat_criaturas m where user_id=$1 and m.id='cs_guarda'`,[u.id])
  assert(misto>0);assert(Math.abs(esp.v-1)<1e-9,'a parte de corte entrou: '+esp.v)
  await b.fechar();console.log('Imune leva zero no servidor: '+L.length+' pares de monstro e tipo, com crítico, sangramento, passiva e penetração; no golpe misto só conta o outro tipo');process.exit()
 }catch(e){console.log('FALHOU',e.stack||e);process.exit(1)}
})()
