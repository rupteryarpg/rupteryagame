// Cliente compilado e Clériga temporária. Intercepta o envio sem alterar os monstros do mapa.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
;(async()=>{
 const j=await iniciar({}),q=j.pagina
 try{
  await j.entrar(q,'clerig','Luz do Cais')
  const testes=await q.evaluate(()=>{
   const antigo=RPWorld.registerHit,nivel=p.level,abrigo=Frontier.sheltered,saida=[]
   try{
    Frontier.sheltered=()=>false
    let dano
    RPWorld.registerHit=(_m,n)=>{dano=n}
    const ataque=(id,lv,hp=1000,elite=0,forca=1e6)=>{
     p.level=lv;dano=0
     const cfg={...MOB_TYPES[id],hp:1000,front:false,elite}
     damageMob({id,cfg,x:p.x+20,y:p.y,hp,maxhp:1000,uid:'teste',dead:false},forca)
     return dano
    }
    for(const id of ['cs_cao','cs_viuva','cs_guarda']){
     saida.push([id,ataque(id,56),ataque(id,62),ataque(id,63),ataque(id,56,999),ataque(id,56,1000,1),ataque(id,56,1000,0,100)])
    }
    return saida
   }finally{RPWorld.registerHit=antigo;Frontier.sheltered=abrigo;p.level=nivel;rupteryaRPG.stats()}
  })
  for(const [id,n56,n62,n63,ferido,elite,leve] of testes){
   assert.deepEqual([n56,n62],[900,900],id)
   assert(n63>1000&&ferido>1000&&elite>1000,id+' sem proteção')
   assert(leve>0&&leve<900,id+' básico')
  }
  console.log('Cliente do Cais OK, com vida cheia, ferido, elite e níveis 56, 62 e 63.')
  await j.fim?.();process.exit()
 }catch(e){console.error(String(e.stack||e).slice(0,650));process.exit(1)}
})()
