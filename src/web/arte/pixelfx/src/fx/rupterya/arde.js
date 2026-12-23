// Corpo em chamas: línguas presas no ombro, no braço, na perna e na cabeça de quem queima, com brasa e fumaça. Cresce com o corpo e não pinta a silhueta. Efeito nosso, no contrato da biblioteca.
import {fit,loopNoise,rand,TAU} from '../../core/index.js'
export const meta={name:'Corpo em chamas',desc:'Línguas de fogo presas no corpo de quem queima, com brasa e fumaça.',tags:['fire','status','body'],size:[76,84],origin:[38,74],duration:1.2,loop:true,fps:30,bg:'ground',actor:2,
 options:{palette:['#2a0d10','#5a1614','#9c2318','#d8421a','#f7751f','#ffae35','#ffdc62','#fff3a6','#ffffff'],smoke:'#5b5566',seed:3}}
export function draw(p,t,o){
 const C=fit(o.palette,9),H=o.actor?.h||40,z=Math.max(.75,Math.sqrt(H/40)),f=t/meta.duration
 const L=[[-.2,-.42,9,2.6],[.2,-.56,11,2.8],[-.1,-.84,9,2.4],[.13,-.14,8,2.6],[-.15,-.08,7,2.4],[.04,-1,12,3],[.02,-.34,8,2.4]]
 for(let i=0;i<7;i++){const v=(f+i/7)%1,x=(rand(i,o.seed)-.5)*H*.5+Math.sin(v*5+i)*3,y=-H*.75-v*H*.62;p.disc(x,y,(1.6+v*3)*z,o.smoke,.34*Math.sin(Math.PI*v))}
 L.forEach(([ux,uy,h0,w0],i)=>{const vida=.62+.38*Math.max(0,loopNoise(f,1.5,i*7+o.seed)+.35),h=h0*z*vida,x0=ux*H,y0=uy*H+2,pende=loopNoise(f,1.2,i+40)*3
  for(let j=0;j<h;j++){const u=j/h,w=w0*z*(1-u)**.6*(j<2?.75:1),x=x0+pende*u*u+Math.sin(u*5-f*TAU*2+i)*1.2*u;for(let k=-Math.ceil(w);k<=Math.ceil(w);k++){const d=Math.abs(k)/Math.max(.6,w)*.6+u*.66;if(d<1.05)p.px(x+k,y0-j,C[d<.28?8:d<.5?7:d<.7?6:d<.88?5:4])}}
  p.glow(x0,y0-h*.4,9*z,C[5],.42*vida)})
 for(let i=0;i<10;i++){const v=(f*2+i/10)%1,x=(rand(i,Math.floor(f*2+i/10),o.seed)-.5)*H*.62,y=-H*.2-rand(i,9)*H*.6-v*20;p.px(x+Math.sin(v*7+i)*2,y,C[v<.4?7:v<.7?5:3])}
 p.glow(0,-H*.5,H*.72,C[4],.2+.05*loopNoise(f,1.3,2))
}
