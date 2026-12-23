// Mordida de fera: duas fileiras de presas fecham no alvo, batem num clarão e somem em respingos. Efeito nosso, no contrato da biblioteca.
import {Particles,Bits,Lights,P,B,Rng,fit,sparkle,ease,clamp} from '../../core/index.js'
export const meta={name:'Mordida',desc:'Duas fileiras de presas fecham no alvo, batem num clarão e deixam respingos.',tags:['bite','beast','impact'],size:[124,116],origin:[62,66],duration:.7,loop:false,fps:30,bg:'ground',
 options:{palette:['#2c1d1a','#6b4a3c','#a88a6c','#d8c49e','#f4e8ca','#fffbe9','#ffffff'],sparks:['#ffe2c0','#ff8a5a','#cf2c2c','#6a1218'],width:20,seed:5}}
export function create(o){
 const C=fit(o.palette,7),S=fit(o.sparks,4),R=new Rng(o.seed),chao=()=>22,ps=new Particles({rng:R,ground:chao,sparks:o.sparks}),bits=new Bits({ground:chao}),lights=new Lights(),W=o.width,FECHA=.09
 // Presas compridas dos lados, dentes menores no meio e nas pontas. A de baixo entra nos vãos da de cima.
 const fila=desvio=>Array.from({length:7-(desvio?1:0)},(_,i)=>{const u=(i+(desvio?.5:0))/6*2-1,a=Math.abs(u);return {x:u*W,l:(a>.38&&a<.75?15:a>.8?7:9)+R.range(-1,1),w:4.4-(a>.8?1:0),arco:(1-u*u)*6}})
 const cima=fila(0),baixo=fila(1);let t=0,bateu=false
 return {update(dt){t+=dt
   if(!bateu&&t>=FECHA){bateu=true;lights.add(0,0,46,S[1],.6,.22);lights.add(0,0,18,C[5],.45,.12)
    for(let i=0;i<16;i++){const a=R.range(0,6.283),v=R.range(110,270);ps.spawn(P.SPARK,Math.cos(a)*8,Math.sin(a)*5,Math.cos(a)*v,Math.sin(a)*v*.8-30,R.range(.14,.34))}
    for(let i=0;i<7;i++)bits.add({kind:B.DRIP,x:R.range(-W*.8,W*.8),y:R.range(-5,6),vx:R.range(-55,55),vy:R.range(-90,-15),g:.6,life:R.range(.35,.6),c:S[2]})}
   ps.update(dt);bits.update(dt);lights.update(dt)},
  draw(p){
   const k=t<FECHA?ease.inQuad(t/FECHA):1,vao=(1-k)*26,abre=ease.outQuad(clamp((t-.26)/.34))*7,some=1-clamp((t-.24)/.34)
   if(some>0)for(const [lista,s] of [[cima,-1],[baixo,1]]){
    let ant=null
    for(const d of lista){const base=s*(vao+d.l*.72+d.arco*.45+abre),L=Math.round(d.l)
     for(let j=0;j<=L;j++){const w=d.w*(1-j/(L+1))**.75,y=Math.round(base-s*j),x0=Math.round(d.x-w/2),x1=Math.round(d.x+w/2);for(let x=x0;x<=x1;x++)p.dot(x,y,j>L-2?C[6]:x===x1&&x1>x0?C[2]:x===x0?C[5]:C[4],some)}
     p.dot(Math.round(d.x),Math.round(base-s*(L+1)),C[6],some)
     if(k<1)for(let j=2;j<16;j+=2)p.dot(Math.round(d.x),Math.round(base+s*j),C[j<8?4:2],.75*(1-j/17))
     // A gengiva é um fio de luz que liga as presas.
     if(ant)p.line(ant[0],ant[1],d.x,base+s,C[3],some*.9);ant=[d.x,base+s]}
    p.glow(0,s*(vao+12+abre),24,C[3],.13*some)
   }
   if(bateu&&t<FECHA+.07){const u=1-(t-FECHA)/.07;sparkle(p,0,0,24*u+4,C[6],C[4]);p.line(-W-6,0,W+6,0,C[6],u);p.line(-W,1,W,1,S[1],u*.8)}
   bits.draw(p);ps.draw(p);lights.draw(p)}}
}
