// Onda no chão: um anel chato de luz corre do centro até o alcance, com um segundo anel atrás, faíscas na crista e brilhos que ficam. Efeito nosso, no contrato da biblioteca.
import {Particles,Lights,P,Rng,fit,sparkle,ease,clamp,rand,TAU} from '../../core/index.js'
export const meta={name:'Onda no chão',desc:'Um anel chato de luz corre pelo chão até o alcance, com faíscas na crista.',tags:['wave','ring','ground'],size:[320,132],origin:[160,92],duration:1.3,loop:false,fps:30,bg:'ground',
 options:{palette:['#140a26','#2b1252','#6b2cc0','#9a48ec','#c684ff','#ecc8ff','#ffffff'],reach:120,seed:6}}
const SY=.26
export function create(o){
 const C=fit(o.palette,7),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>30}),lights=new Lights(),raio=q=>10+(o.reach-10)*ease.outCubic(clamp(q/.55))
 lights.add(0,-4,44,C[4],1,.3);let t=0,conta=0
 return {update(dt){t+=dt;conta+=dt;while(conta>.012&&t<.5){conta-=.012;const a=R.range(0,TAU),r=raio(t);ps.spawn(R.chance(.5)?P.SPARK:P.MOTE,Math.cos(a)*r,Math.sin(a)*r*SY,Math.cos(a)*R.range(30,90),R.range(-70,-18),R.range(.2,.55),C[R.int(4,6)],.7)}ps.update(dt);lights.update(dt)},
  anel(p,frente){
   for(const [atras,forca] of [[0,1],[.09,.6],[.2,.32]]){const q=t-atras;if(q<=0)continue;const r=raio(q),k=forca*(1-clamp((q-.28)/.42));if(k<=0)continue;const n=Math.ceil(r*3.4),g=forca===1?Math.max(1,Math.round(3.4*(1-q/.55))):1
    for(let i=0;i<n;i++){const a=(frente?0:Math.PI)+Math.PI*i/n,x=Math.cos(a)*r,y=Math.sin(a)*r*SY,v=.75+.25*Math.sin(a*7+t*22);for(let j=0;j<g;j++)p.dot(x*(1-j/r),y*(1-j/r)+(frente?-j*.3:j*.3),C[j===0?(q<.3?6:5):j===1?5:3],k*v);if(forca===1&&i%5===0)p.light(x,y,C[4],.5*k)}}
  },
  drawBack(p){this.anel(p,false)},
  draw(p){this.anel(p,true);if(t<.12){const k=1-t/.12,r=17*k+2;// O clarão: miolo branco, coroa colorida que se abre e raios no chão, sem massa de uma cor só.
    for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const d=Math.hypot(x,y*1.25)/r;if(d<=1)p.dot(x,y-3,C[d<.34?6:d<.58?5:d<.8?4:3],d<.58?1:1-(d-.58)*1.1)}
    for(let i=0;i<14;i++){const a=(i+rand(i,o.seed)*.6)/14*TAU,l=(16+26*rand(i,7))*(1.15-k*.5);for(let j=r*.8;j<l;j++)p.dot(Math.cos(a)*j,-3+Math.sin(a)*j*.42,C[j<l*.5?6:j<l*.75?4:3],1-j/l*.7)}
    sparkle(p,0,-4,24*k+4,C[6],C[4])}
   for(let i=0;i<14;i++){const a=rand(i,o.seed)*TAU,r=o.reach*(.25+.7*rand(i,4)),q=t-.1-r/o.reach*.36;if(q>0&&q<.6)sparkle(p,Math.cos(a)*r,Math.sin(a)*r*SY-q*16,3.6*Math.sin(Math.PI*q/.6),C[6],C[4])}
   ps.draw(p);lights.draw(p)}}
}
