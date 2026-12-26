// Armadura quebrada: um clarão no peito, a rachadura corre e as lascas de placa voam, caem, quicam e somem. Efeito nosso, no contrato da biblioteca.
import {fit,rand} from '../../core/index.js'
export const meta={name:'Armadura quebrada',desc:'Rachadura no peito e lascas de placa que voam e caem.',tags:['armor','break','debuff','impact'],size:[96,80],origin:[48,64],duration:1.1,loop:false,fps:30,bg:'ground',actor:2,
 options:{palette:['#141826','#3a4660','#64789a','#9fb4d2','#dfeaf8','#ffffff'],brasa:['#ff8a18','#ffe08a'],seed:3}}
const FORMA=[[[0,0],[1,0],[2,0],[0,1],[1,1],[0,2]],[[0,0],[1,0],[2,0],[3,0],[1,1],[2,1]],[[0,0],[0,1],[1,1],[0,2],[1,2],[1,3]],[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2]]]
export function draw(p,t,o){
 const C=fit(o.palette,6),H=o.actor?.h||40,py=-H*.58
 if(t<.16){const v=t/.16;p.glow(0,py,20*(1-v*.5),C[4],.9*(1-v));for(let i=0;i<8;i++){const a=i/8*6.283+.3,r0=3+v*10,r1=r0+7*(1-v);for(let r=r0;r<r1;r++)p.px(Math.cos(a)*r,py+Math.sin(a)*r,C[5])}}
 // a rachadura desce em zigue-zague do ombro à cintura
 const n=Math.min(1,t/.1),some=1-Math.max(0,(t-.45)/.3);if(some>0){let x=-3;for(let j=0;j<H*.36*n;j++){x+=[1,1,-1,1,-1,-1,1,0][(j+o.seed)%8]*(j%2);p.dot(x,py-H*.12+j,C[5],some);p.dot(x+1,py-H*.12+j,C[0],some*.9)}}
 for(let i=0;i<9;i++){const a=-Math.PI/2+(i/8-.5)*2.7+(rand(i,o.seed)-.5)*.3,V=62+rand(i,5)*62,vx=Math.cos(a)*V,vy=Math.sin(a)*V,g=460,y0=py+(rand(i,6)-.5)*H*.24,x0=(rand(i,8)-.5)*10
  // sobe e cai; no chão quica uma vez, baixo
  const T=(-vy+Math.sqrt(vy*vy+2*g*(-y0)))/g;let x,y;if(t<T){x=x0+vx*t;y=y0+vy*t+g*t*t/2}else{const q=t-T,w=70,B=2*w/g;x=x0+vx*T+vx*.25*Math.min(q,B);y=q<B?-w*q+g*q*q/2:0}
  const f=FORMA[i%4],gira=Math.floor(t*14+i)%4,al=1-Math.max(0,(t-.75)/.3);if(al<=0)continue
  for(const [a0,b0] of f){const [u,v]=gira===0?[a0,b0]:gira===1?[-b0,a0]:gira===2?[-a0,-b0]:[b0,-a0];for(let k=0;k<4;k++){const dx=k&1,dy=k>>1,l=u*2+v*2+dx+dy;p.dot(x+u*2+dx,y+v*2+dy-(t>T?2:0),C[l<1?5:l<3?4:l<5?3:2],al)}}
  if(t<.3)p.light(x,y,C[3],.3)}
 for(let i=0;i<7;i++){const a=rand(i,21)*6.283,V=60+rand(i,22)*90,q=t-.02;if(q<0||q>.32)continue;const x=Math.cos(a)*V*q,y=py+Math.sin(a)*V*q+180*q*q;p.px(x,y,o.brasa[q<.14?1:0]);p.px(x-Math.cos(a),y-Math.sin(a),o.brasa[0])}
}
