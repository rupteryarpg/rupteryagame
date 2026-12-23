// Lascas de rocha: três pontas de pedra furam o chão, brilham na base, seguram um instante e desmoronam. Ocupa uma casa. Efeito nosso, no contrato da biblioteca.
import {Particles,Bits,Lights,P,B,Rng,fit,ease,clamp,sparkle} from '../../core/index.js'
export const meta={name:'Lascas de rocha',desc:'Três pontas de pedra furam o chão, brilham na base e desmoronam.',tags:['rock','spike','ground'],size:[104,120],origin:[52,100],duration:1.5,loop:false,fps:30,bg:'ground',
 options:{palette:['#1c1414','#3a2a22','#5e4634','#8a6a4c','#b8946a','#e4c89c','#fff2d6'],glow:['#5a1614','#d8421a','#ff8a2a','#ffdc62'],height:38,seed:4}}
const SOBE=.12
export function create(o){
 const C=fit(o.palette,7),G=fit(o.glow,4),R=new Rng(o.seed),chao=()=>3,ps=new Particles({rng:R,ground:chao}),bits=new Bits({ground:chao}),lights=new Lights()
 const pontas=[[-10,.62,-.3,6.5],[11,.7,.26,7],[0,1,.03,9]].map(([x,h,l,w])=>({x:x+R.range(-1.5,1.5),h:o.height*h*R.range(.94,1.06),l,w,t0:R.range(0,.05)}));let t=0,foi=false,cai=false
 return {update(dt){t+=dt
   if(!foi&&t>=SOBE*.5){foi=true;lights.add(0,-6,40,G[2],.8,.3);for(let i=0;i<9;i++)bits.add({kind:B.CHUNK,x:R.range(-9,9),y:-2,vx:R.range(-75,75),vy:R.range(-190,-70),g:.75,life:R.range(.45,.8),c:C[R.int(2,4)]});for(let i=0;i<8;i++){const s=i%2?1:-1;ps.spawn(P.DUST,s*R.range(4,12),0,s*R.range(16,48),R.range(-16,-3),R.range(.4,.8),o.palette[4],R.range(2,3.8))}for(let i=0;i<8;i++)ps.spawn(P.SPARK,R.range(-6,6),-3,R.range(-90,90),R.range(-170,-60),R.range(.2,.45),G[3])}
   if(!cai&&t>=.82){cai=true;for(const q of pontas)for(let i=0;i<5;i++)bits.add({kind:B.CHUNK,x:q.x+R.range(-4,4),y:-q.h*R.range(.1,.75),vx:R.range(-34,34),vy:R.range(-40,10),g:.7,life:R.range(.35,.6),c:C[R.int(1,4)]})}
   ps.update(dt);bits.update(dt);lights.update(dt)},
  draw(p){
   const quente=1-clamp((t-.1)/.6),fim=clamp((t-.82)/.26)
   p.glow(0,-3,26,G[1],.6*quente);for(let x=-15;x<=15;x++)p.dot(x,1+(x%3===0?1:0),quente>.2?G[Math.abs(x)<7?2:1]:C[0],1-fim)
   for(const q of pontas){const s=clamp((t-q.t0)/SOBE),h=q.h*(ease.outBack(s)-fim*.9);if(h<=1)continue
    for(let j=0;j<h;j++){const u=j/h,w=q.w*(1-u)**.8,cx=q.x+q.l*j,x0=Math.round(cx-w*.55),x1=Math.round(cx+w*.45);for(let x=x0;x<=x1;x++){const v=(x-x0)/Math.max(1,x1-x0),b=x===x0||x===x1||j>h-1.6?0:v<.38?5-(u<.25?1:0):v<.6?4:v<.82?3:2;p.dot(x,-j,j<5&&quente>.35&&b?G[Math.min(3,3-Math.floor(j/2))]:C[b],1-fim*1.1)}if(j%7===3&&w>2)p.dot(cx,-j,C[1],1-fim)}
    if(s>=1&&t<.34)sparkle(p,q.x+q.l*h,-h,6*(1-(t-.12)/.22),C[6],G[3])}
   bits.draw(p);ps.draw(p);lights.draw(p)}}
}
