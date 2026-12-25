// Envenenado: bolhas verdes sobem pelo corpo, incham e estouram, e o veneno pinga no chão. Não pinta a silhueta de quem está envenenado. Efeito nosso, no contrato da biblioteca.
import {fit,rand} from '../../core/index.js'
export const meta={name:'Veneno',desc:'Bolhas sobem do corpo e estouram; o veneno pinga.',tags:['poison','status','body'],size:[60,72],origin:[30,60],duration:1.6,loop:true,fps:30,bg:'ground',actor:2,
 options:{palette:['#0e1d14','#1f4a18','#3f8a24','#6cc42e','#a8e63a','#f2ffc4'],seed:4}}
export function draw(p,t,o){
 const C=fit(o.palette,6),H=o.actor?.h||40,D=meta.duration
 for(let i=0;i<8;i++){const a=(t/D+i/8+rand(i,o.seed)*.05)%1,s=i%2?1:-1,x=s*(H*.1+rand(i,o.seed+1)*H*.16)+Math.sin(a*9+i)*1.6,y=-H*(.12+rand(i,7)*.2)-a*H*.62,r=.9+1.8*Math.min(1,a*1.5)*(.6+rand(i,2)*.5)
  if(a<.84){const R=Math.round(r);for(let j=-R;j<=R;j++)for(let k=-R;k<=R;k++){const d=Math.hypot(j,k);if(d>r+.3)continue;p.dot(x+j,y+k,d>r-.8?C[k>0?2:3]:C[4],d>r-.8?1:.55)}p.px(x-Math.max(0,R-1),y-Math.max(0,R-1),C[5]);p.light(x,y,C[3],.3)}
  else{const v=(a-.84)/.16;for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,-1.4]])p.px(x+dx*(r+v*4),y+dy*(r+v*4),C[v<.5?5:3])}}
 p.glow(0,-H*.42,17,C[3],.34+.08*Math.sin(t/D*12.566))
 for(let i=0;i<4;i++){const a=(t/D*1+i/4)%1,s=i%2?1:-1,x0=s*(H*.08+rand(i,11)*H*.13),y0=-H*(.2+rand(i,12)*.2),q=a*D,T=Math.sqrt(2*(-y0)/300)
  if(q<T){const y=y0+150*q*q,l=Math.min(4,1+q*8);for(let j=0;j<l;j++)p.px(x0,y-j,C[j?2:4])}
  else{const v=(q-T)/(D-T),r=2+2.4*Math.min(1,v*4);for(let k=-r;k<=r;k++)p.dot(x0+k,1,C[Math.abs(k)>r-1?1:3],1-Math.max(0,(v-.5)/.5))}}
}
