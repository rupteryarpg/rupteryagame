// Alma penada da Procissão: capuz esfarrapado, dois olhos acesos e uma cauda de névoa que fica para trás. Anda para a direita. Efeito nosso, no contrato da biblioteca.
import {fit,clamp,TAU,cycle} from '../../core/index.js'
export const meta={name:'Alma penada',desc:'Alma encapuzada de olhos acesos que flutua e deixa uma cauda de névoa.',tags:['ghost','soul','loop'],size:[104,88],origin:[60,72],duration:1.6,loop:true,fps:25,bg:'ground',
 options:{palette:['#0c1a30','#1c3f6a','#2f74a8','#5cb4e0','#a8e4fa','#e4fbff','#ffffff'],hover:9,seed:2}}
export function draw(p,t,o){
 const C=fit(o.palette,7),w=t/meta.duration*TAU,y0=-o.hover-2.2*Math.sin(w),onda=(h,k=1)=>Math.sin(w*2-h*.22)*k
 p.disc(0,1,14,'#04060c',d=>.4*(1-d));p.glow(2,y0-20,34,C[2],.5);p.glow(3,y0-24,16,C[4],.45)
 // Corpo: largo nos ombros, some para trás e para baixo em tiras.
 const H=38,meia=h=>h>28?Math.sqrt(Math.max(0,1-((h-28)/10)**2))*8.2:h>20?8.2+(28-h)*.12:9.2*(u=>u*u*(3-2*u))(clamp((h+4)/24))+1.2,meio=h=>h>26?2:2-(26-h)**1.45*.17+onda(h,(26-h)*.09)
 for(let y=-H-2;y<6;y++)for(let x=-34;x<16;x++){
  const h=-y-1,m=meia(h),c=meio(h),u=(x+.5-c)/m;if(h<-4||h>H||Math.abs(u)>1)continue
  // Tiras: a barra é rasgada, e cada tira balança no seu tempo.
  const tira=Math.sin(x*.95+w*2+h*.12)+.6*Math.sin(x*.41-w);if(h<13&&tira>(h+5)/9)continue
  const borda=Math.abs(u)>1-1.25/m||h>H-1.4,luz=-u*.55+(h-10)/42,cara=h>21&&h<34&&Math.hypot((x-c-2.2)/4.6,(h-27.5)/6)<1
  let i=luz>.62?5:luz>.36?4:luz>.05?3:2,a=clamp((h+6)/17)*.92
  if(cara){i=0;a=1}else if(borda){i=h>12?u<0||h>30?6:4:4;a=Math.min(1,a+.2)}
  if(a>.86)p.px(x,y+y0+o.hover*0,C[i]);else p.blend(x,y+y0,C[i],a)
 }
 // Olhos e a luz que cai deles dentro do capuz.
 const pisca=(t%1.6)>1.46?0:1,ex=Math.round(meio(28));for(const [x,l] of [[2,2],[6,2]]){if(pisca)for(let j=0;j<2;j++)for(let k=0;k<l;k++)p.px(ex+x+k-1,Math.round(y0-29+j),C[6]);p.glow(ex+x,y0-28,6,C[4],.8*pisca)}
 // Braço estendido, como quem segue o chefe.
 for(let i=0;i<9;i++){const x=ex+7+i,y=Math.round(y0-19+onda(i*4,1)*.5+i*.18);p.px(x,y,C[i>6?6:5]);p.blend(x,y+1,C[3],.8);if(i<5)p.blend(x,y+2,C[2],.55)}
 cycle(t,meta.duration,12,o.seed,1.1,(v,L,r,i)=>{const u=v/L,x=r.range(-14,2)-u*24,y=y0-r.range(0,14)-u*8;p.dot(x,y+Math.sin(u*7+i)*2,C[u<.35?6:u<.7?4:3],(1-u)*.95)})
}
