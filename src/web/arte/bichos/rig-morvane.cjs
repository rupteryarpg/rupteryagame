'use strict'
// Rig lateral em pixels do mapa. +x aponta para o focinho, y=0 é o piso.
// As peças só arredondam na pintura. Nunca arredondar de novo a cada osso.
const {cos,sin,PI,hypot,sqrt,min,max}=Math
const soma=([x,y],a,b)=>[x+a,y+b]
const perfis=[
 {coxa:6.5,canela:6.3,braco:4.7,antebraco:4.5,cauda:3.15},
 {coxa:6.9,canela:6.7,braco:5.4,antebraco:5.1,cauda:3.6}
]
// Interseção de dois círculos. O polo mantém joelho à frente e cotovelo atrás.
// Uma pose impossível falha na exportação em vez de esticar o membro.
function dobra([x,y],[tx,ty],a,b,polo){
 const dx=tx-x,dy=ty-y,d=hypot(dx,dy)
 if(!(d>Math.abs(a-b)&&d<=a+b))throw Error('Alvo fora do alcance '+[x,y,tx,ty,d,a+b])
 const l=(d*d+a*a-b*b)/(2*d),raio=sqrt(max(0,a*a-l*l))
 // A perna de trás dobra um pouco para fora do plano da tela.
 // Assim o joelho não passa por baixo do tornozelo na fase de balanço.
 const plano=polo<0&&dx<0?min(raio,max(0,(dy*(d-l)-1.4*d)/-dx)):raio
 const h=polo*plano
 return [x+(dx*l-dy*h)/d,y+(dy*l+dx*h)/d,polo*sqrt(max(0,raio*raio-plano*plano))]
}
function resolver(grande,p={}){
 const g=+!!grande,med=perfis[g]
 const {x=0,y=0,olho=false,boca=0,flash=false,ar=0,caido=false,balanco=0,onda=0,
   fase=0,dx=0,dy=0,flexao=0,pe=[[-6,0],[6,0]],recolhe=0}=p
 const bacia=caido?[x-3,-5]:[x,y-10-g],peito=caido?soma(bacia,5,-3):soma(bacia,flexao,-6-2*g)
 const pescoco=caido?soma(peito,4,0):soma(peito,3,-2),cabeca=caido?soma(pescoco,4,1):soma(pescoco,dx,dy-3)
 const nariz=soma(cabeca,13,0),maxilar=soma(cabeca,4,3)
 const queixo=soma(maxilar,4-.25*boca,1+boca)
 // No chão o corpo repousa de lado. As pernas dobram sob o casaco.
 const pernas=[],bracos=[]
 for(let i=0;i<2;i++){
   const quadril=soma(bacia,i?1:-1,0)
   const sola=caido?[x-12+i*3,0]:pe[i]
   const tornozelo=soma(sola,0,-3)
   const joelho=dobra(quadril,tornozelo,med.coxa,med.canela,-1)
   pernas.push({quadril,joelho,tornozelo,sola})
   const ombro=soma(peito,i?4:-4-g,0)
   const punho=caido?soma(ombro,5,1):
    i?soma(ombro,5+g-balanco*.65-recolhe,5+g-.3*Math.abs(balanco)):
      soma(ombro,1+balanco-recolhe,6+g-.35*Math.abs(balanco)-min(2,max(0,y-1)))
   const cotovelo=dobra(ombro,punho,med.braco,med.antebraco,1)
   const ponta=soma(punho,i?4:2,i?2:g?5:4)
   bracos.push({ombro,cotovelo,punho,ponta})
 }
 // Oito elos de comprimento constante. A onda se propaga da base à ponta.
 const cauda=[soma(bacia,-5-g,0)]
 for(let i=0;i<8;i++){
   const base=[.45,.24,-.06,-.44,-.64,-.54,-.14,.3][i]
   const ang=PI+base+onda*sin(fase-i*.52)+.07*cos(fase*2-i*.44)
   const [a,b]=cauda[i],l=med.cauda
   const v=max(-l,min(l,-3-b,sin(ang)*l))
   cauda.push([a-sqrt(max(0,l*l-v*v)),b+v])
 }
 return {g,bacia,peito,pescoco,cabeca,nariz,maxilar,queixo,cauda,pernas,bracos,olho,flash,boca,ar,caido}
}
// Uma volta por casa de 32 px. Durante o apoio, o pé recua 2 px a cada avanço de 2 px.
const volta=16
function passada(i,grande){
 const n=(i+8)%volta
 if(n<=8)return [8-2*n,0]
 const t=(n-8)/8
 return [-8*cos(PI*t),-(grande?3:4)*sin(PI*t)]
}
function poses(grande){
 const F=p=>resolver(grande,p),g=+!!grande
 const ciclo=(n,fn)=>Array.from({length:n},(_,i)=>F(fn(i,2*PI*i/n)))
 const idle=ciclo(12,(i,a)=>({fase:a,onda:.24,ar:sin(a-.5),dy:i>=4&&i<=6?1:0,
   balanco:1.8*sin(a-.4),olho:i===10}))
 const walk=ciclo(volta,(i,a)=>({
   fase:a,onda:g?.15:.21,ar:1.25*sin(a-.65),balanco:-(g?3.6:4.4)*cos(a-.25),
   y:[0,1,1,0,0,-1,-1,0][i%8],flexao:g?0:1,
   pe:[passada(i,g),passada(i+8,g)]
 }))
 // O jogo aplica o dano no quadro 2 (terceira pose). Só o pé de ataque avança.
 const attack=[
   F({x:-1,y:1,recolhe:1,ar:1,onda:.14}),
   F({x:-2,y:2,flexao:1,dx:1,dy:-1,boca:2,recolhe:2,ar:1,onda:.22,fase:.8,pe:[[-6,0],[7,-1]]}),
   F({x:4,y:1,flexao:3,dx:3,dy:2,boca:3,balanco:-2,ar:-1,onda:.19,fase:2,pe:[[-6,0],[11,0]]}),
   F({x:4,y:2,flexao:3,dx:2,dy:2,balanco:-1,ar:-1,onda:.17,fase:3,pe:[[-6,0],[11,0]]}),
   F({x:2,y:1,flexao:1,dx:1,ar:1,onda:.15,fase:4,pe:[[-6,0],[9,-2]]}),
   F({ar:1,onda:.1,fase:5})
 ]
 const hurt=[F({x:-1,flash:true}),F({x:-2,flexao:-1,dy:-1,balanco:2,olho:true,onda:.24}),F({x:-1,olho:true,ar:1})]
 const death=[hurt[1],F({x:-2,y:2,ar:1,olho:true}),F({y:3,flexao:1,dx:2,dy:1,olho:true,onda:.22}),
   F({y:5,flexao:2,dx:2,dy:3,olho:true,balanco:2}),F({caido:true,x:1,olho:true,onda:.18}),
   F({caido:true,olho:true,onda:.08,fase:2})]
 return {idle,walk,attack,hurt,death}
}
module.exports={resolver,poses,perfis,volta}
