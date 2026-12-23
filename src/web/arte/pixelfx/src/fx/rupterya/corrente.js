// Corrente presa numa arma: arcos curtos pulam em volta da lâmina e soltam faísca. Pequena, para a mão e para o machado no ar. Efeito nosso, no contrato da biblioteca.
import {fit,bolt,rng,rand,sparkle,TAU} from '../../core/index.js'
export const meta={name:'Corrente na arma',desc:'Arcos curtos de eletricidade pulam em volta da lâmina.',tags:['electric','weapon','status'],size:[56,56],origin:[28,28],duration:.96,loop:true,fps:30,bg:'ground',
 options:{palette:['#172a78','#2550d0','#3f8cff','#7cc8ff','#c8f0ff','#ffffff','#ffffff'],radius:11,seed:4}}
export function draw(p,t,o){
 const C=fit(o.palette,7),k=Math.floor(t/.08),u=(t%.08)/.08,r=o.radius
 p.glow(0,0,r+7,C[2],.42+.16*rand(k,o.seed));p.glow(0,0,r*.6,C[4],.3+.2*rand(k,9))
 for(let i=0;i<4;i++){
  if(rand(k,i,3)<.22)continue;const g=rng(k,i,o.seed),a=rand(k>>1,i,7)*TAU,b=a+(1.1+rand(k,i,8)*1.6)*(i%2?1:-1),r0=r*(.55+.5*rand(k,i,5)),r1=r*(.7+.55*rand(k,i,6))
  const pts=bolt(g,Math.cos(a)*r0,Math.sin(a)*r0,Math.cos(b)*r1,Math.sin(b)*r1,{jag:.34,depth:3});for(const [x,y] of pts){p.dot(x+1,y,C[3],.9-u*.3);p.dot(x,y+1,C[2],.8-u*.3)}p.polyline(pts,C[i%2?5:4],1-u*.25);for(const [x,y] of pts)p.light(x,y,C[3],.5)
  const [x,y]=pts[pts.length-1];if(i<2)sparkle(p,x,y,3.4*(1-u)+1,C[6],C[4])
 }
 for(let i=0;i<7;i++){const v=(t/.96*2+i/7)%1,a=rand(i,Math.floor(t/.48),o.seed)*TAU,d=r*.7+v*12;p.px(Math.cos(a)*d,Math.sin(a)*d+v*v*5,C[v<.5?5:3])}
}
