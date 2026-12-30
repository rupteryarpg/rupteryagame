// Os valores da curva também são conferidos contra forja-12.sql nos testes.
const FORJA=(()=>{
 const C=/* @json forja.json */null
 const graus=C.chance.length-1
 const custo=(nivel,rar,j)=>Math.round((10+10*nivel)*j*j*(1+.5*rar))
 const ferro=j=>j<=3?1:j<=6?2:3
 const chance=j=>C.chance[j]/100
 const defesa=k=>['hp','def','mdef'].includes(k)
 const taxa=(k,g)=>(defesa(k)?C.vigor:k==='resist'?C.resistencia:C.afixos)[g]||0
 const ganho=(v,g,min,k)=>Math.max(min*g,Math.round(v*(defesa(k)?C.protecao:C.principal)[g]/100))
 // Usa sempre o afixo de origem. O objeto guardado na marca nunca é regravado.
 function reforcar(a,g){
  if(!a||!C.afixos[g])return a
  const escala=(k,n)=>{
   if(n<=0)return n
   const pc=taxa(k,g),d=['hp','mp','cura','bonus'].includes(k)?1:10
   return Math.round(n*(100+pc)*d/100)/d
  }
  return Object.fromEntries(Object.entries(a).map(([k,v])=>[k,typeof v==='number'?escala(k,v):
   Object.fromEntries(Object.entries(v).map(([e,n])=>[e,escala(k,n)]))]))
 }
 return {C,graus,custo,ferro,chance,ganho,taxa,reforcar}
})()
