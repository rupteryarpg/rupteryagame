// Flecha cravada: a ponta entra no chão, a haste treme, levanta um punhado de poeira e some. Efeito nosso, no contrato da biblioteca.
import {Particles,Lights,P,Rng,fit,clamp,sparkle} from '../../core/index.js'
export const meta={name:'Flecha cravada',desc:'A flecha entra no chão, treme, levanta poeira e some.',tags:['arrow','impact','ground'],size:[72,60],origin:[42,48],duration:1.1,loop:false,fps:30,bg:'ground',
 options:{palette:['#1c120c','#5a3a22','#8e5f36','#c89a62','#7cc048','#c8f088','#ffffff'],lean:1.18,seed:3}}
export function create(o){
 const C=fit(o.palette,7),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>2}),lights=new Lights();lights.add(0,-3,17,C[5],.7,.16)
 for(let i=0;i<6;i++)ps.spawn(P.SPARK,0,-2,R.range(-80,80),R.range(-120,-30),R.range(.14,.3),C[R.chance(.5)?6:5]);for(let i=0;i<4;i++)ps.spawn(P.DUST,R.range(-3,3),0,R.range(-22,22),R.range(-12,-3),R.range(.35,.6),'#a08a68',R.range(1.6,2.8))
 let t=0
 return {update(dt){t+=dt;ps.update(dt);lights.update(dt)},
  draw(p){const k=1-clamp((t-.65)/.4),a=o.lean+(t<.26?Math.sin(t*105)*.12*(1-t/.26):0),co=-Math.cos(a),si=-Math.sin(a),L=19
   if(k>0){for(let j=0;j<=L;j++){const x=co*j,y=si*j;p.dot(x,y,j<2?C[0]:C[j%6===0?2:3],k);p.dot(x+1,y,C[1],k)}for(let j=L-6;j<=L;j++)for(const s of [-1,1]){const w=(j-L+7)*.42*s;p.dot(co*j-si*w,si*j+co*w,C[s<0?5:4],k)}}
   if(t<.09)sparkle(p,0,-2,9*(1-t/.1)+1,C[6],C[5]);ps.draw(p);lights.draw(p)}}
}
