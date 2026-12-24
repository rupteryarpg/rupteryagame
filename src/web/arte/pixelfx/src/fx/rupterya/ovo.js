// Ovo do Grifo Real no ninho: casca de marfim salpicada, palha e gravetos em volta. Balança, racha e acende por dentro conforme o estágio.
// Efeito nosso, no contrato da biblioteca. A luz que vaza das rachas e os três balanços seguem a ideia de spawn/egg-hatch.
import {Rng,fit,clamp,rand,TAU,WHITE,hex,mix,cycle} from '../../core/index.js'
export const meta={name:'Ovo do Grifo',desc:'Ovo de marfim salpicado num ninho de gravetos; racha e acende por dentro a cada estágio.',tags:['egg','nest','loop'],size:[96,80],origin:[48,64],duration:1.6,loop:true,fps:25,bg:'ground',
 options:{palette:['#2a1f26','#6a5348','#a88f74','#d8c4a0','#f2e6c6','#fffbea'],glow:['#1ab8e6','#7ff3ff','#e8fdff'],palha:['#1c1416','#3a2820','#5e4230','#8a6644','#b8925e','#e2c28a'],estagio:0,seed:5}}
export const EW=24,EH=31
export function casca(o){
 const C=fit(o.palette,6),L=[-.62,.55,.56],px=[],at=new Map()
 for(let y=0;y<EH;y++)for(let x=-EW/2;x<EW/2;x++){const v=(y+.5)/EH,u=(x+.5)/(EW/2),half=Math.sqrt(Math.max(0,1-(2*v-1)**2))*(1.09-.24*v);if(Math.abs(u)<=half){const e={x,y,u,v,half};px.push(e);at.set(x+','+y,e)}}
 const tem=(x,y)=>at.has(x+','+y),SPK=hex('#9c6a3c')
 for(const e of px){const nx=clamp(e.u/Math.max(.05,e.half),-1,1),ny=(2*e.v-1)*.9,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)),d=nx*L[0]+ny*L[1]+nz*L[2],b=!tem(e.x-1,e.y)||!tem(e.x+1,e.y)||!tem(e.x,e.y-1)||!tem(e.x,e.y+1)
  let c=d>.95?WHITE:d>.74?C[5]:d>.46?C[4]:d>.14?C[3]:d>-.2?C[2]:C[1];const m=rand(e.x>>1,e.y>>1,o.seed)<.13||rand(e.x,e.y,o.seed+4)<.05;if(b)c=nx>.2?C[1]:C[2];else if(m&&e.v>.08)c=d>.3?SPK:mix(SPK,C[1],.55);e.c=c;e.b=b}
 // Rachas em três estágios: linhas quebradas que descem do alto e dão a volta.
 const R=new Rng(o.seed+20),racha=new Map(),anda=(x,y,a,n,s)=>{for(let i=0;i<n;i++){a+=R.range(-.5,.5);const z=(i%2?1:-1)*.8;for(let k=0;k<3;k++){x+=Math.cos(a+z*.5)*.7;y+=Math.sin(a+z*.5)*.7;const q=Math.round(x)+','+Math.round(y);if(at.has(q)&&!racha.has(q))racha.set(q,s)}}}
 anda(2,EH-6,-1.9,4,1);anda(2,EH-6,-.4,3,1);anda(-2,EH-11,3.4,4,2);anda(1,EH-13,-1.2,5,2);anda(-3,EH-15,-2.2,4,2);anda(5,EH-14,-1.7,5,2)
 return {px,at,racha,C}
}
// Ninho: gravetos cruzados num anel; frente e fundo separados para o ovo ficar dentro.
export function ninho(p,o,frente){
 const W=fit(o.palha,6),R=new Rng(o.seed+77)
 for(let i=0;i<46;i++){const a=i/46*TAU+R.range(-.1,.1),f=Math.sin(a)>-.05,r=R.range(17,23),x=Math.cos(a)*r,y=Math.sin(a)*5.5-2-R.range(0,4),l=R.range(7,14),q=R.range(-.45,.45)+(Math.cos(a)>0?.35:-.35)*(R.range(0,1)>.5?1:-1),t=1+Math.floor(R.range(0,4))
  if(f!==frente)continue;const dx=Math.cos(q)*l/2,dy=Math.sin(q)*l/2;p.line(x-dx,y-dy+1,x+dx,y+dy+1,W[0]);p.line(x-dx,y-dy,x+dx,y+dy,W[frente?Math.min(5,t+1):Math.max(1,t-1)]);if(frente&&i%4===0)p.px(x+dx,y+dy,W[5])}
}
const VEZ=[[.15,1],[.62,-1],[1.05,1]]
export function draw(p,t,o){
 const {px,racha}=o._c||={...casca(o)},G=fit(o.glow,3),s=o.estagio;let a=0
 for(let i=0;i<=s&&i<3;i++){const u=t-VEZ[i][0];if(u>0&&u<.42)a+=VEZ[i][1]*(.07+.05*s)*Math.sin(u*24)*Math.exp(-u*5)}
 p.disc(0,-1,25,'#0a0810',d=>.34*(1-d));if(o.camada!=='frente')ninho(p,o,false)
 const co=Math.cos(a),si=Math.sin(a),pulsa=.75+.25*Math.sin(t/meta.duration*TAU*(s>1?3:1));if(s)p.glow(0,-18,26+s*6,G[0],.28*s*pulsa)
 for(let y=-EH-6;y<2;y++)for(let x=-EW/2-7;x<EW/2+7;x++){const X=x+.5,Y=-(y+.5),ex=Math.floor(X*co-Y*si),ey=Math.floor(X*si+Y*co),e=o._c.at.get(ex+','+ey);if(!e)continue
  const r=racha.get(ex+','+ey);let c=e.c;if(r&&r<=s)c=pulsa>.8?G[2]:G[1];else if(s>1&&(racha.get(ex+1+','+ey)<=s||racha.get(ex-1+','+ey)<=s||racha.get(ex+','+(ey-1))<=s))c=mix(e.c,G[1],.45);p.px(x,y-4,c);if(r&&r<=s&&(ex+ey)%3===0)p.light(x,y-4,G[0],.5)}
 ninho(p,o,true)
 if(s)cycle(t,meta.duration,4+s*3,o.seed,.9,(v,L,r,i)=>{const u=v/L,x=r.range(-9,9);p.dot(x+Math.sin(u*6+i)*2,-20-u*24,G[u<.5?2:1],(1-u)*.9)})
}
