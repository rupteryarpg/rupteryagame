// O cajado pega fogo azul: um anel de chi abre a partir da haste, seis línguas saltam ao longo dela e as fagulhas sobem. Efeito nosso, no contrato da biblioteca.
import {fit,rand,TAU} from '../../core/index.js'
export const meta={name:'Chi aceso',desc:'Anel de energia e línguas azuis no instante em que o cajado se acende.',tags:['chi','cast','weapon'],size:[120,104],origin:[60,62],duration:.9,loop:false,fps:30,bg:'ground',
 options:{palette:['#06143c','#0b3596','#176ae4','#2ca6ff','#74e0ff','#ccf9ff','#ffffff'],length:74,tilt:-.31,seed:4}}
export function draw(p,t,o){
 const C=fit(o.palette,7),v=t/meta.duration,ax=Math.cos(o.tilt),ay=Math.sin(o.tilt),e=1-(1-Math.min(1,v/.55))**3
 // Anel achatado que abre e se quebra em pedaços.
 if(v>.07&&v<.62){const R=26+e*27,g=Math.max(.7,3.4*(1-v/.62)),n=Math.ceil(R*TAU*1.2);for(let i=0;i<n;i++){const a=i/n*TAU;if(v>.26&&rand(Math.floor(a*5),o.seed)<(v-.26)*2.4)continue;for(let k=0;k<g;k++)p.px(Math.cos(a)*(R-k),Math.sin(a)*(R-k)*.5+2,C[k<1?(v<.2?6:5):k<2?4:3])}}
 // Clarão que corre a haste do meio para as pontas.
 if(v<.4){const L=o.length/2*Math.min(1,v/.16);for(let i=-L;i<=L;i++){const w=2.6*(1-v/.4)*(1-Math.abs(i)/(L+4)*.5);for(let k=-Math.ceil(w);k<=Math.ceil(w);k++)if(Math.abs(k)<=w)p.px(ax*i-ay*k,ay*i+ax*k,C[Math.abs(k)<w*.5?6:5])}}
 // Línguas que saltam da haste, das do meio para as das pontas.
 for(let n=0;n<6;n++){const pos=(n-2.5)/2.5*o.length*.44,q=(v-.06-Math.abs(n-2.5)*.035)/.62;if(q<0||q>1)continue
  const x0=ax*pos,y0=ay*pos-q*q*13,h=(15+rand(n,o.seed)*10)*Math.min(1,q/.25)*(1-Math.max(0,q-.45)*1.3),W=3.1*(1-q*.7),s=n%2?1:-1
  for(let j=0;j<h;j++){const u=j/h,w=W*(1-u)**.6,x=x0+s*Math.sin(u*3.2-q*5)*3.4*u;for(let k=-Math.ceil(w);k<=Math.ceil(w);k++){const d=Math.abs(k)/Math.max(.55,w)*.6+u*.58+q*.26;if(d<1.12)p.px(x+k,y0-j,C[d<.32?6:d<.54?5:d<.76?4:d<.95?3:2])}}}
 for(let i=0;i<16;i++){const q=(v-.08-rand(i,2)*.25)/.6;if(q<0||q>1)continue;const pos=(rand(i,5)-.5)*o.length;p.px(ax*pos+(rand(i,9)-.5)*14*q,ay*pos-q*(18+rand(i,3)*20),C[q<.4?6:q<.75?4:3],q>.8?.6:1)}
 p.glow(0,-4,40*(.5+e*.5),C[3],.5*Math.max(0,1-v*1.5))
}
