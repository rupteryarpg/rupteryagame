// Cura de poção: sinais de + sobem dos lados do corpo e somem. Nada cobre quem bebeu. Efeito nosso, no contrato da biblioteca.
import {fit} from '../../core/index.js'
export const meta={name:'Mais',desc:'Sinais de + sobem dos lados do corpo.',tags:['heal','potion','status'],size:[64,72],origin:[32,60],duration:1,loop:false,fps:30,bg:'ground',actor:2,
 options:{palette:['#0b2412','#2f9a3c','#6fe06a','#eaffd8']}}
const SINAIS=[[-17,-14,0,1],[16,-20,.1,1],[-13,-32,.2,0],[19,-36,.3,0],[-19,-26,.36,0]]
export function draw(p,t,o){
 const C=fit(o.palette,4)
 for(const [x,y0,em,g] of SINAIS){const q=(t-em)/.6;if(q<0||q>1)continue
  const y=Math.round(y0-16*(1-(1-q)*(1-q))),a=q>.7?1-(q-.7)/.3:1,n=g?3:2,cheio=(X,Y,c)=>p.dot(x+X,y+Y,c,a)
  for(let i=-n-1;i<=n+1;i++)for(let j=-n-1;j<=n+1;j++){const d=Math.min(Math.abs(i),Math.abs(j)),l=Math.max(Math.abs(i),Math.abs(j)),dentro=d===0&&l<=n,borda=d<=1&&l<=n+1;if(dentro)cheio(i,j,q<.18?C[3]:j<0||i<0?C[2]:C[1]);else if(borda)cheio(i,j,C[0])}
  if(q<.7)p.px(x,y,C[3])}
}
