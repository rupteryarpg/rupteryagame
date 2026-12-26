// Ponta do cajado aceso: um núcleo claro que pulsa, com quatro raios curtos que abrem e fecham. Laço. Efeito nosso, no contrato da biblioteca.
import {fit,loopNoise,TAU} from '../../core/index.js'
export const meta={name:'Ponta de chi',desc:'Clarão azul que pulsa na ponta do cajado.',tags:['chi','status','weapon'],size:[28,28],origin:[14,14],duration:.96,loop:true,fps:20,bg:'ground',
 options:{palette:['#06143c','#0b3596','#176ae4','#2ca6ff','#74e0ff','#ccf9ff','#ffffff'],seed:5}}
export function draw(p,t,o){
 const C=fit(o.palette,7),f=t/meta.duration,b=.5+.5*Math.sin(f*TAU),R=2.1+b*.9
 for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.hypot(x,y)/R+loopNoise(f,1.4,x*3+y*7+o.seed)*.12;if(d<1.18)p.px(x,y,C[d<.42?6:d<.72?5:d<.98?4:3])}
 for(const [dx,dy,g] of [[1,0,1],[-1,0,1],[0,1,.7],[0,-1,1.25]])for(let i=3;i<3+(2+b*4)*g;i++)p.px(dx*i,dy*i,C[i<5?5:i<7?4:3])
 p.glow(0,0,9+b*3,C[3],.4+.16*b)
}
