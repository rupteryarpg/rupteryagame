// As regras da luta contra o Varkhun, iguais às do servidor (servidor/varkhun.sql): relógio do ciclo, casas de perigo, ilhas e fases. Sem tela e sem rede:
// o jogo, os bots de carga e os testes usam o mesmo arquivo. Os números ficam em varkhun.json.
(raiz=>{
'use strict'
const TIPOS=['salva','sopro','eco','onda']
function cria(G){
 const C=G.ciclo,COL=G.colunas,LIN=G.linhas
 const cai=TIPOS.map(k=>C[k][1])
 // A casa leva o golpe? tipo 0 salva, 1 sopro, 2 eco, 3 onda. A mesma conta de varkhun_perigo.
 const ilha=(x,y)=>y<G.ilhaLinhas[0]||y>G.ilhaLinhas[1]?-1:G.ilhas.findIndex(([a,b])=>x>=a&&x<=b)
 const perigo=(tipo,ciclo,x,y,marcas)=>tipo===0?(marcas||[]).some(m=>Math.abs(x-m[0])+Math.abs(y-m[1])<=2):tipo===1?(x+2+ciclo*2)%5<3:tipo===2?(x+2+ciclo*2)%5>=3:ilha(x,y)<0
 const quando=k=>Math.floor(k/4)*C.total+cai[k%4]
 // O eco só vem na segunda fase, se ela começou pelo menos 1,5 s antes de ele cair.
 const temEco=(ciclo,fase2)=>fase2!=null&&fase2<=ciclo*C.total+C.eco[1]-1500
 const vale=(k,fase2)=>k%4!==2||temEco(Math.floor(k/4),fase2)
 // Onde a luta está: ciclo, tempo no ciclo, golpe em aviso (com quanto falta) e o próximo impacto.
 function momento(ms,fase2){
  if(ms<0)return {ciclo:-1,fase:0,passo:'espera',falta:-ms}
  const ciclo=Math.floor(ms/C.total),f=ms%C.total
  for(let i=0;i<4;i++){const [a,b]=C[TIPOS[i]];if(f>=a&&f<b&&(i!==2||temEco(ciclo,fase2)))return {ciclo,fase:f,passo:TIPOS[i],tipo:i,k:ciclo*4+i,falta:b-f,dura:b-a}}
  if(f>=C.selos[0]&&f<C.selos[1])return {ciclo,fase:f,passo:'selos',falta:C.selos[1]-f,dura:C.selos[1]-C.selos[0]}
  if(f>=C.aberto[0])return {ciclo,fase:f,passo:'aberto',falta:C.total-f,dura:C.total-C.aberto[0]}
  return {ciclo,fase:f,passo:'livre',falta:(f<C.salva[0]?C.salva[0]:f<C.sopro[0]?C.sopro[0]:C.selos[0])-f}
 }
 // A casa segura mais perto, para o Salto e para os bots. `ocupada` evita empilhar.
 function segura(tipo,ciclo,x,y,marcas,ocupada,linhaBoa=0){
  let melhor=null,d0=Infinity
  for(let j=0;j<LIN;j++)for(let i=0;i<COL;i++){
   if(perigo(tipo,ciclo,i,j,marcas))continue
   const a=Math.abs(i-x),b=Math.abs(j-y),d=Math.max(a,b)+.5*Math.min(a,b)+(ocupada?.(i,j)?2:0)+.12*Math.abs(j-linhaBoa)
   if(d<d0){d0=d;melhor=[i,j]}
  }
  return melhor
 }
 return {G,TIPOS,COL,LIN,perigo,ilha,quando,temEco,vale,momento,segura}
}
raiz.RPVarkhunRegras={cria}
if(typeof module!=='undefined'&&module.exports)module.exports={cria}
})(typeof globalThis!=='undefined'?globalThis:this);
