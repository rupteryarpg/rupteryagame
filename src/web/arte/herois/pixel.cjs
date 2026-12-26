'use strict'
const {round:R,abs,max}=Math
const W=112,H=96,ax=56,foot=84
function tela(P,state,i){
 const out=Array.from({length:H},()=>Array(W).fill('.'))
 function p(x,y,c){
  if(c==='.'||c===' ')return
  if(!P[c]||x+ax<=0||x+ax>=W-1||y+foot<=0||y+foot>=H-1)throw Error('Pixel inválido '+[state,i,x,y,c])
  out[foot+y][ax+x]=c
 }
 function tile(x,y,rows,map={}){
  rows.forEach((row,v)=>[...row].forEach((c,u)=>p(x+u,y+v,map[c]||c)))
 }
 function line([x,y],[a,b],colors){
  let dx=a-x,dy=b-y,n=max(1,abs(dx),abs(dy))
  for(let i=0;i<=n;i++){
   let f=i/n,s=typeof colors==='function'?colors(f):colors
   for(let k=0;k<s.length;k++){
    let off=k-Math.floor(s.length/2)
    p(x+R(f*dx)+(abs(dy)>=abs(dx)?off:0),y+R(f*dy)+(abs(dy)<abs(dx)?off:0),s[k])
   }
  }
 }
 // Um único contorno de um pixel na silhueta, só as cores locais nas emendas.
 function borda(){
  const dots=[]
  out.forEach((row,y)=>row.forEach((c,x)=>{
   if(c==='.')return
   const ink='YygoOhH'.includes(c)?(c==='y'||c==='g'?'&':'#'):'abcdrl'.includes(c)?'%':'wisq'.includes(c)?'!':'@'
   for(const [u,v] of [[0,-1],[0,1],[1,0],[-1,0]])if(out[y+v][x+u]==='.')dots.push([x+u,y+v,ink])
  }))
  for(let [x,y,c] of dots)out[y][x]=c
 }

 return {out,p,tile,line,borda}
}
module.exports={tela,W,H,ax,foot}
