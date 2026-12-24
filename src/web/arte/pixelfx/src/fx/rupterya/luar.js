// Luar: a lua cheia ou a minguante aparece no alto, junta luz e derrama um feixe largo que queima o chão. Efeito nosso, no contrato da biblioteca.
import {Particles,Lights,P,Rng,fit,ease,clamp,sparkle,rand} from '../../core/index.js'
export const meta={name:'Luar',desc:'Uma lua se acende no alto e derrama um feixe que bate no chão.',tags:['moon','beam','sky'],size:[150,230],origin:[75,204],duration:1.7,loop:false,fps:30,bg:'ground',
 options:{palette:['#141a3a','#28407a','#3f78c0','#74b8ee','#b4e4ff','#e8faff','#ffffff'],largura:26,minguante:false,seed:5}}
const PICO=.5,TOPO=-168
export function create(o){
 const C=fit(o.palette,7),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>2}),lights=new Lights();let t=0,foi=false
 return {update(dt){t+=dt;if(!foi&&t>=PICO){foi=true;lights.add(0,-6,70,C[3],1,.5);for(let i=0;i<26;i++)ps.spawn(i%2?P.SPARK:P.MOTE,R.range(-o.largura,o.largura),R.range(-5,2),R.range(-70,70),R.range(-130,-30),R.range(.3,.75),C[R.int(4,6)],.8)}
   if(t>PICO&&t<PICO+.5&&R.chance(.7))ps.spawn(P.MOTE,R.range(-o.largura*.8,o.largura*.8),R.range(-120,-10),R.range(-8,8),R.range(-60,-20),.5,C[5],.6);ps.update(dt);lights.update(dt)},
  drawBack(p){const e=t-PICO,k=e<0?0:e<.45?1:1-clamp((e-.45)/.5);if(k<=0)return;const r=o.largura*1.7*ease.outCubic(clamp(e/.18));for(let y=-r*.32;y<=r*.32;y++)for(let x=-r;x<=r;x++){const d=Math.hypot(x/r,y/(r*.32));if(d<=1)p.dot(x,y,C[d<.45?5:d<.75?4:d<.92?3:2],k*(d>.75?.55:.8)*((Math.round(x)+Math.round(y))%2||d<.6?1:.4))}},
  draw(p){
   const nasce=clamp(t/.24),some=1-clamp((t-1.05)/.45),r=15*ease.outBack(nasce);
   // A lua, com crateras e a borda clara do lado da luz
   for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const d=Math.hypot(x,y);if(d>r)continue;if(o.minguante&&Math.hypot(x-r*.52,y+r*.18)<r*.86)continue;const cr=[[-5,-4,3.4],[4,5,2.8],[-3,7,2],[7,-3,1.8]].some(([a,b,q])=>Math.hypot(x-a,y-b)<q);p.dot(x,TOPO+y,C[d>r-1.2?4:cr?3:x+y<-r*.4?6:x+y>r*.7?4:5],some)}
   p.glow(0,TOPO,34,C[2],.6*some*nasce)
   const e=t-PICO,k=e<-.12?0:e<0?.25:e<.45?1:1-clamp((e-.45)/.4);if(k>0){const l=o.largura*(e<0?.12:ease.outCubic(clamp(e/.14))),h=-TOPO-12;for(let j=0;j<h;j++){const w=l*(1-.42*j/h);for(let x=-w;x<=w;x++){const u=Math.abs(x)/Math.max(1,w),v=.5+.5*Math.sin(x*.8+Math.floor(j/9)*1.7-t*30);const c=u<.3?6:u<.58?5:u<.82?4:3;if(u>.82&&(Math.round(x)+j)%2)continue;p.dot(x,-j,C[c],k*(u<.3?.9:u<.58?.62:.42)*(.72+.28*v))}}p.light(0,-20,C[3],.8*k)
    for(let i=0;i<5;i++)if(e>0)sparkle(p,(rand(i,2)*2-1)*l,-8-rand(i,6)*90,5*k*(1-clamp(e/.7)),C[6],C[3])}
   ps.draw(p);lights.draw(p)}}
}
