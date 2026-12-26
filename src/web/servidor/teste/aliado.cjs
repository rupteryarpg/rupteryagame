// Salas de chefe em party: toda habilidade e todo golpe do chefe contra um jogador aparece na tela do outro, com o mesmo aviso no chão e o mesmo dano.
'use strict'
const assert=require('node:assert/strict'),{duo}=require('./duo.cjs'),P='rp_pixel_private.'
const TODOS=['w_gryphon','w_rider','w_minotaur','w_medusa','w_dragon','w_demon','w_rainha'],quais=process.argv[2]?process.argv[2].split(','):TODOS
;(async()=>{
 const j=await duo({hunt:0,niveis:150,rede:{meia:30,falha:0,trava:0}}),{v,o}=j
 await j.banco.sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
 // Quem abriu a sala move o chefe do começo ao fim: a troca por lentidão (sem-host.cjs) atrapalharia a comparação.
 for(const g of [o,v])await g.evaluate(()=>{RPWorld.fraco=()=>0})
 // Só os golpes: a mecânica (chefes.cjs) interrompe a habilidade no meio.
 await j.banco.sql(`insert into ${P}cat_config(chave,valor) values('chefes','{"ligado":false}') on conflict(chave) do update set valor=excluded.valor`)
 // O dano real: a vida volta sozinha a cada 50 ms, sem imunidade.
 for(const chefe of quais){
  for(const g of [o,v]){await g.evaluate(c=>Salas.open(c),chefe);await g.waitForSelector('#sl-party:enabled',{timeout:15000});await g.click('#sl-party');await g.waitForFunction(()=>Salas.active(),null,{timeout:15000});await g.evaluate(()=>{Object.assign(Salas.boss().cfg,{dmg:30,piso:0})})}// golpe fraco: herói sem peça cairia antes de ver todos
  await v.waitForFunction(()=>RPWorld.mirror(Salas.boss())&&RPWorld.peerActors().length>0,null,{timeout:15000})
  // Abaixo de metade da vida entram também os golpes de fúria.
  await j.banco.sql(`update ${P}boss_rooms set health=round(maxhp*.4) where boss=$1`,[chefe]);await o.waitForFunction(()=>Salas.boss().hp<Salas.boss().maxhp*.5)
  const skills=await o.evaluate(()=>Salas.boss().cfg.skills.map(s=>s.type))
  // O aliado encosta no chefe; as habilidades vêm uma atrás da outra.
  await o.evaluate(()=>{const m=Salas.boss();globalThis.__s&&clearInterval(__s);globalThis.__s=setInterval(()=>{const b=Salas.boss();if(!b)return;b.aggro=true;if(tileDistance(p,b)>1&&!p.step&&!path.length)path=pathfind(p,b,1);if((b.seq||0)%3===2)b.nextSkill=0},60)})
  for(const g of [v,o])await g.evaluate(()=>{for(const k of ['bichos','dano'])__L[k].length=0;p.immune=0})
  await o.waitForFunction(n=>new Set(__L.bichos.filter(b=>b[2].startsWith('hab-')).map(b=>b[2])).size>=n&&__L.bichos.some(b=>!b[2].startsWith('hab-')),new Set(skills).size,{timeout:30000}).catch(()=>{})
  await v.waitForTimeout(1500);const [O,V]=await Promise.all([o,v].map(g=>g.evaluate(()=>__L)))
  if(process.env.FOTO)await v.screenshot({path:process.env.FOTO+chefe+'.png'})
  const conta=l=>{const c={};for(const b of l)c[b[2]]=(c[b[2]]||0)+1;return c},co=conta(O.bichos.slice(0,-1)),cv=conta(V.bichos)
  console.log(chefe,'dele',JSON.stringify(co),'na minha tela',JSON.stringify(cv),'dano',O.dano.length,V.dano.length)
  for(const s of new Set(skills))assert(cv['hab-'+s]>0,chefe+': '+s+' não apareceu')
  for(const [k,n] of Object.entries(co))assert((cv[k]||0)>=n-1,chefe+': '+k+' '+(cv[k]||0)+' de '+n)
  assert(V.dano.length>=O.dano.length-2,'dano no aliado')
  for(const g of [o,v]){await g.evaluate(()=>{clearInterval(globalThis.__s);Salas.exit()});await g.waitForFunction(()=>!Salas.active()&&!Frontier.huntAt(p)?.room,null,{timeout:15000})}
  await v.waitForTimeout(600)
 }
 assert.deepEqual(j.erros,[]);console.log('Aliado: '+quais.length+' chefes conferidos nas duas telas');await j.fechar();process.exit()
})().catch(e=>{console.error(e.message.slice(0,1200));process.exit(1)})
