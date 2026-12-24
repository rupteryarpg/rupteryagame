// Máscara de teatro: a risonha e a que chora saem voando, giram de lado e mordem no fim, num estalo de luz. Fica no ponto de apoio. Efeito nosso, no contrato da biblioteca.
import {Particles,Lights,P,Rng,fit,ease,clamp,sparkle} from '../../core/index.js'
export const meta={name:'Máscara de teatro',desc:'Uma máscara desce, vira de lado e estala em luz no ponto marcado.',tags:['mask','theater','magic'],size:[96,120],origin:[48,96],duration:1.3,loop:false,fps:30,bg:'ground',
 options:{palette:['#1a1030','#3a2a60','#6a5a90','#a89cc4','#ddd4ea','#f6f0fa','#ffffff'],glow:['#3a1466','#7a34c8','#b478f4','#eed4ff'],chora:false,seed:3}}
const PICO=.42
export function create(o){
 const C=fit(o.palette,7),G=fit(o.glow,4),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>2}),lights=new Lights(),triste=o.chora;let t=0,foi=false
 return {update(dt){t+=dt;if(!foi&&t>=PICO){foi=true;lights.add(0,-14,46,G[2],.9,.35);for(let i=0;i<16;i++){const a=R.range(0,6.283);ps.spawn(i%3?P.SPARK:P.MOTE,Math.cos(a)*7,-14+Math.sin(a)*7,Math.cos(a)*R.range(50,130),Math.sin(a)*R.range(40,110)-20,R.range(.25,.6),G[R.int(2,3)],.8)}
    for(let i=0;i<10;i++)ps.spawn(P.SHARD??P.SPARK,R.range(-6,6),-14+R.range(-7,7),R.range(-70,70),R.range(-120,-20),R.range(.3,.7),C[R.int(3,5)],1)}
   if(t<PICO&&R.chance(.6))ps.spawn(P.MOTE,R.range(-6,6),-60+44*ease.inCubic(clamp(t/PICO)),R.range(-12,12),R.range(-30,-6),.35,G[2],.6);ps.update(dt);lights.update(dt)},
  draw(p){
   if(t<PICO+.1){const u=clamp(t/PICO),y=-62+48*ease.inCubic(u),vira=Math.cos((1-u)**1.4*6.283),larg=Math.max(.14,Math.abs(vira)),k=t<.08?t/.08:t>PICO?1-(t-PICO)/.1:1,A=13,B=16
    p.glow(0,y,30,G[1],.22*k)
    // Rosto de porcelana: oval de queixo fino, luz de cima e da esquerda, olho e boca furados. As mesmas máscaras que voam em volta do Maestro.
    for(let j=-B;j<=B;j++){const v=j/B,meia=A*larg*Math.sqrt(Math.max(0,1-v*v))*(v>.25?1-.34*(v-.25)/.75:1);if(meia<.6)continue
     for(let x=-Math.round(meia);x<=Math.round(meia);x++){const n=x/(A*larg)*(vira<0?-1:1),b=Math.abs(x)>=Math.round(meia)||Math.abs(j)===B,l=.62-.42*x/meia-.34*v+(Math.abs(Math.abs(n)-.5)<.24&&v>.02&&v<.32?.16:0)
      const ex=Math.abs(n)-.42,ey=v+.2+(triste?-1:1)*ex*.42,olho=(ex/.25)**2+(ey/.13)**2<1,nariz=Math.abs(n)<.09&&v>.02&&v<.2,by=v-(triste?.66:.42)-(triste?1:-1)*(n*n*1.15-.02)*(triste?.62:1)*(triste?1:1),boca=Math.abs(n)<.56&&Math.abs(by)<(triste?.085:.115)*(1-Math.abs(n)*.8)
      p.dot(x,Math.round(y+j),b?C[1]:olho||boca?C[0]:nariz?C[l>.7?4:3]:C[l>.86?6:l>.6?5:l>.36?4:3],k)}}}
   const e=t-PICO;if(e>0&&e<.34){const u=e/.34,r=8+26*ease.outCubic(u);for(let i=0;i<60;i++){const a=i/60*6.283;p.dot(Math.cos(a)*r,-14+Math.sin(a)*r*.62,G[u<.4?3:2],1-u)}sparkle(p,0,-14,24*(1-u)+3,'#ffffff',G[2]);p.glow(0,-14,34,G[2],.7*(1-u))}
   ps.draw(p);lights.draw(p)}}
}
