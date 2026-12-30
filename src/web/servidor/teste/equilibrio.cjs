// Equipamento sintético em PGlite e pulsos reais do Solo Sagrado no Chromium.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {iniciar}=require('./jogo.cjs'),P='rp_pixel_private.'
;(async()=>{
 const j=await iniciar({trancar:true}),q=j.pagina,{db,sql}=j.banco
 try{
  const migra=()=>db.exec(fs.readFileSync(path.join(__dirname,'../equilibrio-imbuimentos.sql'),'utf8'))
  await migra();await migra()
  await j.entrar(q,'clerig','Luz Teste')
  const u=j.contas[0],gear={},tags={},marks={}
  for(const [slot,id] of Object.entries({neck:'colar-novica-de-kadesh-ael',ring:'anel-da-estrela-de-asterio',
   ring2:'anel-dos-chifres-de-asterio',weapon:'arma-novica-de-kadesh-ael',hands:'luvas-da-nevasca'})){
   const k=(Object.keys(gear).length+1).toString().padStart(24,'a')
   gear[slot]=id;tags[slot]=k
   marks[k]={slot:slot==='ring2'?'ring':slot,piece:id,choice:['weapon','hands'].includes(slot)?'power':'mana',resta:43200}
  }
  const heroi={level:60,equipment:gear,starKeys:{equipment:tags,bag:{}},bag:[]}
  const inserir=async()=>sql(`insert into ${P}star_wallets(owner_id,hero,dust,marks,revision) values($1,'clerig',300,$2::jsonb,1)
    on conflict(owner_id,hero) do update set marks=excluded.marks,revision=excluded.revision`,[u.id,JSON.stringify(marks)])
  for(let n=0;n<=3;n++){
   for(const [i,t] of Object.values(tags).entries())marks[t].resta=(i<3?i<n:i-3<n)?43200:0
   await inserir()
   const [r]=await sql(`select ${P}fazer_ficha($1,'clerig',$2::jsonb) f`,[u.id,JSON.stringify(heroi)])
   assert.equal(r.f.regen,[3.4,7.4,9.4,10.4][n])
   assert.equal(r.f.poder,[1,1.03,1.06,1.06][n])
  }
  const resultados=await q.evaluate(({gear,tags,marks})=>{
   const out=[],wallet=p.stardust
   p.stardust={...p.stardust,marks}
   try{
    const pecas=Object.fromEntries(Object.entries(gear).map(([slot,id])=>[slot,Armory.book.get(Armory.stars.tagged(id,tags[slot]))]))
    for(const n of [3,2,1,0]){
     for(const [i,t] of Object.values(tags).entries())marks[t].resta=(i<3?i<n:i-3<n)?43200:0
     const s={move:0,crit:0};Armory.stars.apply(s,pecas,true);out.push([s.star.mana,s.star.power])
    }
   }finally{p.stardust=wallet}
   // A diferença entre o controle e cada sequência isola apenas o bônus de equipamento.
   const tempo=worldTime,original=p.rpg.cura,hp=p.hp,max=p.maxhp,x=p.x
   const zona=(cura,aliado=false,fora=false)=>{
    RPClerig.clear();RPClerig.tick();p.hp=1;p.maxhp=5000;p.rpg.cura=cura
    if(aliado)RPClerig.receive({id:'par',class_id:'clerig',x:p.x,y:p.y,gesture:{k:'r'}},true)
    else RPClerig.cast('r')
    const pulsos=[]
    for(let i=0;i<5;i++){
     const antes=p.hp;p.x=x+(fora&&i===2?192:0);worldTime+=1;RPClerig.tick();pulsos.push(p.hp-antes)
    }
    return pulsos
   }
   try{return {out,base:zona(0),solo:zona(232),aliado:zona(232,true),fora:zona(232,true,true),um:zona(1)}}
   finally{RPClerig.clear();p.hp=hp;p.maxhp=max;p.rpg.cura=original;p.x=x;worldTime=tempo}
  },{gear,tags,marks})
  const {out,base,solo,aliado,fora,um}=resultados
  assert.deepEqual(out,[[7,1.06],[6,1.06],[4,1.03],[0,1]])
  const bonus=a=>a.reduce((s,x,i)=>s+x-base[i],0)
  assert(base.every(v=>v>0));assert.equal(bonus(solo),232);assert.equal(bonus(um),1)
  assert.deepEqual(solo,aliado);assert.deepEqual(fora,solo.map((v,i)=>i===2?0:v))
  assert.deepEqual(j.erros,[])
  console.log('Equilíbrio OK · Impacto, Fonte arcana, expiração, Solo Sagrado próprio e de aliado, saída e retorno.')
 }finally{await j.fechar()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,900));process.exit(1)})
