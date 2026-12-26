'use strict'
// Execute node arte/bichos/confere-rig.cjs. A exportação também valida as duas folhas.
const assert=require('node:assert/strict')
const {perfis,volta,poses,resolver}=require('./rig-morvane.cjs')
const dist=([x,y,z=0],[a,b,c=0])=>Math.hypot(x-a,y-b,z-c)
function silhueta(tela,nome){
 const largura=tela[0].length
 const pixels=new Set([...tela.join('')].flatMap((v,i)=>v==='.'?[]:[i]))
 assert(pixels.size>0,nome+' vazio')
 const fila=[pixels.values().next().value]
 pixels.delete(fila[0])
 while(fila.length){
   const i=fila.pop()
   for(const j of [i-1,i+1,i-largura,i+largura])if(pixels.delete(j))fila.push(j)
 }
 assert.equal(pixels.size,0,nome+' peça solta')
}
function conferir(grande,lista,folhas){
 const m=perfis[+grande]
 for(const [acao,quadros] of Object.entries(lista)){
   assert.equal(quadros.length,folhas[acao].length)
   quadros.forEach((r,i)=>{
     const nome=(grande?'Gigante ':'Comum ')+acao+' '+i
     const mede=(a,b,n,parte)=>assert(Math.abs(dist(a,b)-n)<.0001,nome+' '+parte)
     const tela=folhas[acao][i]
     assert(tela.every((linha,y)=>linha.length===112&&(y<=84||/^\.+$/.test(linha))),nome+' chão')
     silhueta(tela,nome)
     assert(r.pernas.some(p=>p.sola[1]===0),nome+' sem apoio')
     for(const p of r.pernas){
       mede(p.quadril,p.joelho,m.coxa,'coxa')
       mede(p.joelho,p.tornozelo,m.canela,'canela')
       mede(p.tornozelo,p.sola,3,'bota')
       assert(p.joelho[1]<p.tornozelo[1]&&p.sola[1]<=0,nome+' joelho')
       if(!r.caido&&p.sola[1]===0)assert(tela[84][56+Math.round(p.sola[0])]!=='.',nome+' sola')
     }
     for(const b of r.bracos){
       mede(b.ombro,b.cotovelo,m.braco,'braço')
       mede(b.cotovelo,b.punho,m.antebraco,'antebraço')
       if(!r.caido)for(const [x,y] of [b.ombro,b.cotovelo,b.punho]){
         assert(tela[84+Math.round(y)][56+Math.round(x)]!=='.',nome+' braço solto')
       }
     }
     for(let j=1;j<r.cauda.length;j++)mede(r.cauda[j-1],r.cauda[j],m.cauda,'cauda')
     if(acao==='walk'||acao==='idle'){
       const s=quadros[(i+1)%quadros.length]
       assert(dist(r.cabeca,s.cabeca)<=1,nome+' salto da cabeça')
       for(const k of [0,1]){
         assert(dist(r.bracos[k].punho,s.bracos[k].punho)<3.5,nome+' salto do punho')
         const [x,y]=r.pernas[k].sola,[u,v]=s.pernas[k].sola
         if(y===0&&v===0)assert.equal(x-u,acao==='walk'?32/volta:0,nome+' pé deslizando')
       }
     }
   })
 }
 assert.equal(lista.walk.length,volta)
 assert.equal(lista.attack.length,6)
 assert.equal(lista.attack[2].nariz[0],Math.max(...lista.attack.map(r=>r.nariz[0])))
 assert(lista.attack[2].boca>lista.attack[3].boca)
}
module.exports=conferir
if(require.main===module){
 const {pintar}=require('./morvane.cjs')
 for(const g of [0,1]){
   const a=poses(g)
   conferir(g,a,Object.fromEntries(Object.entries(a).map(([k,fs])=>[k,fs.map(pintar)])))
   assert.throws(()=>resolver(g,{pe:[[60,0],[0,0]]}),/alcance/)
   console.log(g?'Gigante':'Comum',Object.values(a).flat().length,'poses verificadas')
 }
}
