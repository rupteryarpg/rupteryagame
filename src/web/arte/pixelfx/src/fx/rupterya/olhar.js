// Raio do olho: miolo branco, dois fios que se cruzam e uma bola de choque na ponta. O jogo estica o raio repetindo o meio, que tem período de 48 px:
// boca de 0 a 24, meio de 24 a 72, ponta de 72 em diante (centro da bola em 96). Efeito nosso, no contrato da biblioteca.
import {fit,sparkle,rand,TAU} from '../../core/index.js'
export const meta={name:'Raio do olho',desc:'Um raio contínuo sai do olho: miolo branco, fios cruzados e uma bola de choque na ponta.',tags:['beam','eye','magic'],size:[152,56],origin:[16,28],duration:.48,loop:true,fps:30,bg:'ground',
 options:{palette:['#1c0f33','#3a1a66','#5f2da0','#8a46d8','#b678f4','#dcb4ff','#f6e8ff','#ffffff'],seed:3}}
export function draw(p,t,o){
 const C=fit(o.palette,8),f=t/meta.duration*TAU,w=TAU/48,PONTA=96,pulsa=1+.18*Math.sin(f*2)
 for(let x=-3;x<=PONTA;x++){
  const y=Math.sin(x*w-f)*.8,abre=Math.min(1,(x+5)/16),m=(1.5+.5*Math.sin(x*w*2-f*2))*abre*pulsa
  for(let j=-6;j<=6;j++){const d=Math.abs(j-y);if(d<=m)p.px(x,Math.round(j),C[7]);else if(d<=m+1)p.px(x,Math.round(j),C[5]);else if(d<=m+2)p.dot(x,Math.round(j),C[3],.8);else if(d<=m+3.2)p.dot(x,Math.round(j),C[2],.4)}
  for(const s of [0,1]){const a=x*w-f*2+s*Math.PI,yy=Math.sin(a)*7*abre;p.dot(x,yy,Math.cos(a)>0?C[6]:C[3],Math.cos(a)>0?.95:.55)}
  if(x%4===0)p.light(x,0,C[4],.3)
 }
 p.glowLine(0,0,PONTA,0,15,C[3],.42)
 // Boca: um anel achatado de onde o raio sai.
 p.glow(0,0,14,C[4],.7);sparkle(p,0,0,7+2*Math.sin(f*2),C[7],C[4]);p.ring?.(0,0,5,C[6],.8)
 // Ponta: bola de choque com raios curtos que trocam de lugar.
 const r=6.5*pulsa;p.glow(PONTA,0,26,C[4],.85);p.disc(PONTA,0,r+2.5,C[4],.75);p.disc(PONTA,0,r,C[7],1)
 const k=Math.floor(t/meta.duration*6);for(let i=0;i<11;i++){const a=rand(i,k,o.seed)*TAU,l0=r+2,l1=l0+4+rand(i,k,7)*13;p.line(PONTA+Math.cos(a)*l0,Math.sin(a)*l0,PONTA+Math.cos(a)*l1,Math.sin(a)*l1,u=>C[u<.35?7:u<.7?5:3])}
 for(let i=0;i<10;i++){const u=(t/meta.duration*2+i/10)%1,a=rand(i,o.seed)*TAU,d=9+u*20;p.px(PONTA+Math.cos(a)*d,Math.sin(a)*d*.8,C[u<.5?6:4])}
}
