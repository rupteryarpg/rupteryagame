// Sangramento: gotas saem do corte, caem e estouram no chão numa poça que seca. Não pinta a silhueta de quem sangra. Efeito nosso, no contrato da biblioteca.
import {fit,rand} from '../../core/index.js'
export const meta={name:'Sangramento',desc:'Gotas saem do corte, caem e estouram no chão.',tags:['blood','status','body'],size:[60,68],origin:[30,58],duration:1.6,loop:true,fps:30,bg:'ground',actor:2,
 options:{palette:['#2a060c','#5e0f18','#a01824','#d42a30','#ff5a50','#ffb0a0'],seed:2}}
export function draw(p,t,o){
 const C=fit(o.palette,6),H=o.actor?.h||40,D=meta.duration
 for(let i=0;i<7;i++){const a=(t/D+i/7)%1,s=i%2?1:-1,x0=s*(H*.06+rand(i,o.seed)*H*.12),y0=-H*(.38+rand(i,3)*.24),q=a*D,vx=s*(6+rand(i,5)*16),T=Math.sqrt(2*(-y0)/420)
  if(q<T){const x=x0+vx*q,y=y0+210*q*q,l=Math.min(4,1+q*9);for(let j=0;j<l;j++)p.px(x,y-j,C[j?j<l-1?3:2:4]);if(l>2)p.px(x,y-1,C[5]);p.light(x,y,C[3],.35)}
  else{const v=(q-T)/(D-T),x=x0+vx*T;if(v<.22)for(const [dx,dy] of [[-1,-1],[1,-1],[-2,0],[2,0]])p.px(x+dx*(1+v*9),dy*(1+v*10),C[4]);const r=2.2+3*Math.min(1,v*4);for(let k=-r;k<=r;k++){p.dot(x+k,1,C[Math.abs(k)>r-1?1:k<0?3:2],1-Math.max(0,(v-.55)/.45));if(Math.abs(k)<r-1.5)p.dot(x+k,2,C[1],.9*(1-Math.max(0,(v-.55)/.45)))}if(v<.4)p.px(x-1,1,C[5])}}
 // O corte: um risco curto e vivo no meio do corpo.
 const pulsa=.6+.4*Math.sin(t/D*6.283*2);for(let j=-3;j<=3;j++)p.dot(j,-H*.5+j*.6,C[Math.abs(j)<2?5:3],.75+.25*pulsa);p.glow(0,-H*.5,9,C[3],.35*pulsa)
}
