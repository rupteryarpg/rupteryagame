// Meteorito: uma brasa do tamanho de um punho risca o céu, bate e abre numa flor de fogo baixa. O irmão menor de fire/meteor, para cair em grupo. Efeito nosso, no contrato da biblioteca.
import {Particles,Bits,Lights,P,PF,B,Rng,fit,sparkle,ease,clamp,noise} from '../../core/index.js'
export const meta={name:'Meteorito',desc:'Uma brasa risca o céu, bate e abre numa flor de fogo baixa.',tags:['meteor','fire','impact'],size:[188,184],origin:[112,160],duration:1.7,loop:false,fps:30,bg:'ground',
 options:{palette:['#4a1712','#8a1f17','#c9281f','#f2561d','#ff8a2a','#ffc23d','#ffe26b','#fff3a6','#ffffff'],stone:'#4a3f69',seed:4}}
const BATE=.4,VX=-92,VY=-138
export function create(o){
 const C=fit(o.palette,9),R=new Rng(o.seed),chao=()=>0,ps=new Particles({rng:R,ground:chao}),bits=new Bits({ground:chao}),lights=new Lights()
 const linguas=Array.from({length:7},(_,i)=>({x:(i-3)*5+R.range(-1.5,1.5),h:R.range(12,25)*(1-Math.abs(i-3)*.17),n:R.range(0,9)}));let t=0,solta=0,bateu=false
 const em=q=>{const u=1-ease.inQuad(clamp(q/BATE));return [VX*u,VY*u-3]}
 return {update(dt){t+=dt
   if(t<BATE){solta+=dt;while(solta>.008){solta-=.008;const [x,y]=em(t);ps.spawn(P.FIRE,x+R.range(-3,3),y+R.range(-3,3),R.range(-12,12),R.range(-24,6),R.range(.12,.3),undefined,R.range(2,3.6));if(R.chance(.35))ps.spawn(P.SMOKE,x,y,R.range(-6,6),R.range(-10,2),R.range(.4,.7),undefined,R.range(2,3))}}
   else if(!bateu){bateu=true;lights.add(0,-6,70,C[5],1,.35);lights.add(0,-4,26,C[8],1,.14)
    for(let i=0;i<22;i++){const a=R.range(-Math.PI,0),v=R.range(80,250);ps.spawn(P.SPARK,Math.cos(a)*5,-3,Math.cos(a)*v,Math.sin(a)*v,R.range(.25,.6))}
    for(let i=0;i<14;i++){const s=i%2?1:-1;ps.spawn(P.FIRE,s*R.range(2,14),-R.range(1,8),s*R.range(10,46),R.range(-70,-20),R.range(.25,.5),undefined,R.range(3,5.5))}
    for(let i=0;i<8;i++){const s=i%2?1:-1;ps.spawn(P.DUST,s*R.range(4,12),-1,s*R.range(30,85),R.range(-20,-4),R.range(.4,.8),o.stone,R.range(2.5,4.5))}
    for(let i=0;i<7;i++)bits.add({kind:B.CHUNK,x:R.range(-4,4),y:-4,vx:R.range(-90,90),vy:R.range(-170,-70),g:.7,life:R.range(.6,1),c:C[i%3?1:3]})}
   ps.update(dt);bits.update(dt);lights.update(dt)},
  draw(p){
   if(t<BATE){const [x,y]=em(t),k=t/BATE,[xa,ya]=em(Math.max(0,t-.09));p.beam(xa,ya,x,y,2.6,C[5],.85);p.line(xa,ya,x,y,C[8]);p.disc(x,y,5.2,C[4],.8);p.disc(x,y,3.6,C[7],1);p.glow(x,y,24,C[5],.8);p.glow(0,0,26*k,C[4],.35*k)}
   else{const q=t-BATE,u=clamp(q/.4)
    // Anel no chão, chato, e a flor de línguas que sobe e murcha.
    if(u<1){const r=8+44*ease.outQuart(u),n=Math.ceil(r*5);for(let i=0;i<n;i++){const a=i/n*6.283;p.dot(Math.cos(a)*r,Math.sin(a)*r*.24,C[u<.3?8:u<.6?6:4],(1-u)*1.2)}}
    const v=q<.1?ease.outQuad(q/.1):1-clamp((q-.1)/.5);if(v>0)for(const l of linguas){const h=l.h*v*(1+.18*noise(t*11+l.n,o.seed));for(let j=0;j<h;j++){const w=(1-j/h)**.7*4.2,x=l.x*(1+j*.012)+Math.sin(j*.28-t*16+l.n)*1.5*j/h;for(let i=-Math.ceil(w);i<=w;i++){const d=Math.abs(i)/w+j/h*.75;p.px(x+i,-j,C[d<.4?8:d<.65?7:d<.9?6:d<1.15?4:3])}}}
    if(q<.05){p.disc(0,-5,13,C[8],.95);sparkle(p,0,-5,30*(1-q/.06),C[8],C[6])}
    p.glow(0,-4,34,C[4],.6*(1-clamp(q/.7)));for(let i=0;i<9;i++){const x=(i-4)*4.2,k=1-clamp((q-.15)/1);if(k>0)p.dot(x,(i*7%3)-1,C[noise(t*7+i*3,2)>0?5:3],k)}}
   bits.draw(p);ps.draw(p);lights.draw(p)}}
}
