'use strict'
// Poses do cliente além dos ciclos do visualizador. Coordenadas relativas aos pés.
const {round:R,cos,sin,PI}=Math
const mix=(a,b,t)=>R(a+(b-a)*t)
const lerp=(a,b,t)=>a.map((x,j)=>mix(x,b[j],t))
function giro([x,y],ang){
 return [R(x*cos(ang)-y*sin(ang)),R(x*sin(ang)+y*cos(ang))]
}
function ponto([x,y],d,ang){
 const [a,b]=giro(d,ang)
 return [x+a,y+b]
}
function desloca(q,x,y){
 for(const k of ['neck','head','hand','free','nearShoulder','farShoulder','nearElbow','farElbow','top','end','string']){
  if(q[k])q[k]=ponto(q[k],[x,y],0)
 }
 q.x+=x;q.y+=y
}
// Interpola as juntas do corpo durante a recuperação. A mão é sempre o pivô da arma.
function transicao(a,b,t){
 const q={...b}
 for(const k of ['x','y','lift'])q[k]=mix(a[k],b[k],t)
 for(const k of ['neck','head','hips','hand','free','nearShoulder','farShoulder','nearElbow','farElbow','top','end','string']){
  if(a[k])q[k]=lerp(a[k],b[k],t)
 }
 q.legs=b.legs.map((leg,j)=>{
  let p={...leg}
  for(const k of ['hip','knee','ankle','sole'])p[k]=lerp(a.legs[j][k],leg[k],t)
  return p
 })
 q.angulo=(a.angulo||0)*(1-t)+(b.angulo||0)*t
 return q
}
function pose(rig,arch,state,i){
 const get=(s,j)=>pose(rig,arch,s,j)
 if(state==='start')return transicao(rig('idle',0),rig('walk',i),(i+1)/4)
 if(state==='stop'||state==='stop2'){
  if(arch)return transicao(rig('walk',state==='stop'?8:0),rig('idle',0),(i+1)/4)
  // Quatro quadros de retorno para cada fase da passada. A mão não
  // atravessa o corpo de uma vez se o jogador parar no extremo do arco.
  const faseFinal=(state==='stop2'?8:0)+Math.floor(i/4)
  const andando=rig('walk',faseFinal),t=[.12,.42,.77,1][i%4]
  const q=transicao(andando,rig('idle',0),t)
  q.faseFinal=faseFinal
  return q
 }
 if(state.startsWith('out_')){
  const k=state.slice(4),j=arch?18:7
  const p=transicao(get(k,j),rig('walk',i),(i+1)/4)
  p.legs=rig('walk',i).legs
  return p
 }
 if(state==='hurt'||state==='death'){
  const q=rig('idle',0),dead=state==='death'
  const dt=i
  const x=dead?[0,-2,-3,-3,-2,-1,0,0,0,0,0][dt]:[0,-2,-3,-2,-1,0,0][dt]
  const y=dead?[0,0,1,2,4,5,5,5,5,5,5][dt]:[0,1,1,2,1,0,0][dt]
  desloca(q,x,y)
  q.close=dead||i===1||i===2
  q.t=i*.7
  if(dead){
   q.dying=i
   q.free=[-7+x,-12+y]
   for(const [j,l] of q.legs.entries()){
    l.knee[0]+=j?1:-1
    l.knee[1]+=y
   }
   if(!arch)q.angulo=i*.16
  }
  return q
 }
 if(state==='salto'){
  const q=rig('walk',(i+1)%16)
  const up=[0,1,2,3,3,2,1,0][i]
  for(const leg of q.legs){
    leg.sole[1]-=up;leg.ankle[1]-=up;leg.knee[1]-=R(up*.65)
  }
  return q
 }
 if(state==='idle'||state==='walk')return rig(state,i)
 const q=rig('action',i)
 if(arch){
  if(state==='alto'){
   const t=q.lift/8,angle=-PI/4*t
   const grip=lerp(q.hand,[13,-33],t)
   const transform=p=>ponto(grip,[p[0]-q.hand[0],p[1]-q.hand[1]],angle)
   q.top=transform(q.top);q.end=transform(q.end);q.string=transform(q.string)
   if(i>=10&&i<=16)q.free=q.string
   q.hand=grip
   q.farElbow=lerp(q.farElbow,[9,-28],t)
   q.angulo=angle
  }
  return q
 }
 if(state==='heal')return q
 const t=q.lift/8
 if(state==='miracle'){
  q.free=lerp(q.free,[-11,-28],t);q.nearElbow=lerp(q.nearElbow,[-9,-22],t)
  q.hand=lerp(q.hand,[13,-30],t);q.farElbow=lerp(q.farElbow,[10,-25],t)
 }else if(state==='ground'){
  const hit=[0,0,0,0,0,0,.25,.7,1,1,1,.85,.6,.3,0,0][i]
  desloca(q,R(hit),R(hit*4))
  q.hand=lerp(q.hand,[13,-14],hit);q.farElbow=lerp(q.farElbow,[10,-16],hit)
  q.free=lerp(q.free,[-9,-8],hit);q.nearElbow=lerp(q.nearElbow,[-8,-13],hit)
 }else{
  const forte=state==='lance'
  const push=[0,0,0,0,0,.12,.45,.8,1,1,.86,.72,.52,.26,.07,0][i]
  desloca(q,R((forte?3:1)*push),R(push))
  q.farElbow=lerp(q.farElbow,forte?[14,-21]:[11,-18],push)
  q.hand=lerp(q.hand,forte?[20,-20]:[16,-17],push)
  q.angulo=forte?PI/2*push:0
  q.free=lerp(q.free,[-9,-16],t);q.nearElbow=lerp(q.nearElbow,[-6,-20],t)
 }
 return q
}
module.exports={pose,ponto,giro}
