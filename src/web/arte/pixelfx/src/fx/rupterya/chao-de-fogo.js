// Chão em chamas: duas fileiras de línguas baixas sobre uma mancha queimada, com brasas que sobem. Baixo, para não esconder quem luta em cima. Efeito nosso, no contrato da biblioteca.
import {Particles,P,Rng,fit,loopNoise,noise,rand,TAU} from '../../core/index.js'
export const meta={name:'Chão em chamas',desc:'Línguas baixas de fogo sobre uma mancha queimada, com brasas que sobem.',tags:['fire','ground','hazard'],size:[84,64],origin:[42,46],duration:1.2,loop:true,fps:30,bg:'ground',
 options:{palette:['#2a0d10','#5a1614','#9c2318','#d8421a','#f7751f','#ffae35','#ffdc62','#fff3a6','#ffffff'],width:21,height:15,seed:5}}
export function draw(p,t,o){
 const C=fit(o.palette,9),W=o.width,f=t/meta.duration
 // Mancha: elipse escura com brasas que respiram.
 for(let y=-5;y<=5;y++)for(let x=-W-3;x<=W+3;x++){const d=(x/(W+3))**2+(y/5.5)**2;if(d>1)continue;const n=noise(x*.42+o.seed,y*.9);p.dot(x,y,C[0],d>.72?.5:.85);if(n>.34&&d<.8)p.dot(x,y,C[2+Math.floor(1.99*(.5+.5*Math.sin(f*TAU+x*.7+y)))],.9)}
 const lingua=(x0,y0,h0,w0,k,s)=>{const h=h0*(1+.42*loopNoise(f,1.6,s)),pende=loopNoise(f,1.2,s+50)*3;for(let j=0;j<h;j++){const u=j/h,w=w0*(1-u)**.62*(1-.18*Math.sin(u*Math.PI)),x=x0+pende*u*u+Math.sin(u*5-f*TAU*2+s)*1.3*u;for(let i=-Math.ceil(w);i<=Math.ceil(w);i++){const d=Math.abs(i)/Math.max(.6,w)*.62+u*.62;if(d>1.08)continue;p.px(x+i,y0-j,C[Math.max(2,(d<.3?8:d<.5?7:d<.7?6:d<.86?5:4)-k)])}}}
 for(let i=0;i<5;i++)lingua((i-2)*W*.42+(i%2?1:-1),-2,o.height*.95*(1-Math.abs(i-2)*.16),3.4,2,i+o.seed)
 for(let i=0;i<4;i++)lingua((i-1.5)*W*.5+(i%2?-1:1),3,o.height*.72*(1-Math.abs(i-1.5)*.14),3,0,i*3+o.seed+20)
 for(let i=0;i<8;i++){const v=(f+i/8)%1,x=(rand(i,o.seed)-.5)*W*1.7+Math.sin(v*6+i)*2.5,y=-4-v*34;p.px(x,y,C[v<.35?7:v<.65?5:3]);if(v<.5)p.light(x,y,C[5],.5)}
 p.glow(0,-6,W*1.25,C[4],.4+.07*loopNoise(f,1.4,3));p.glow(0,-3,W*.6,C[6],.22)
}
