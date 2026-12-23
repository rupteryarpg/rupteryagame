// Chuva de penas: penas duras como lâminas caem em diagonal, cravam no chão e se desfazem em luz. Efeito nosso, no contrato da biblioteca.
import {Particles,Lights,P,Rng,fit,ease,clamp,sparkle} from '../../core/index.js'
export const meta={name:'Chuva de penas',desc:'Penas duras como lâminas caem em diagonal, cravam no chão e se desfazem em luz.',tags:['feather','rain','impact'],size:[208,196],origin:[112,164],duration:2.2,loop:false,fps:30,bg:'ground',
 options:{palette:['#143048','#2a6484','#4fa4c4','#93d8ec','#d4f4fb','#f6feff','#ffffff'],reach:46,count:13,seed:7}}
const DX=.42 // inclinação da queda: vem da esquerda e de cima
export function create(o){
 const C=fit(o.palette,7),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>12}),lights=new Lights()
 const L=Array.from({length:o.count},(_,i)=>{const a=i*2.4,r=o.reach*Math.sqrt((i+.5)/o.count);return {x:Math.cos(a)*r,y:Math.sin(a)*r*.34,t:.42+R.range(0,.24),l:R.range(17,23),g:R.range(-.16,.16),foi:false}}).sort((a,b)=>a.y-b.y)
 let t=0
 // Pena com a ponta em (x,y), virada para o ângulo a; k apaga.
 const pena=(p,x,y,a,l,k)=>{const co=Math.cos(a),si=Math.sin(a);for(let j=0;j<=l;j++){const u=j/l,w=u<.16?0:2.9*Math.sin(Math.PI*((u-.16)/.84)**.72),X=x-co*j,Y=y-si*j;for(let i=-Math.round(w);i<=Math.round(w);i++){if(Math.abs(i)>=w-.6&&(j%5===3)&&u>.3)continue;p.dot(X-si*i,Y+co*i,i<0?C[5]:i===0?C[6]:C[Math.abs(i)>=w-.7?2:3],k)}if(!w)p.dot(X,Y,C[6],k)}}
 return {update(dt){t+=dt;for(const q of L)if(!q.foi&&t>=q.t){q.foi=true;lights.add(q.x,q.y-3,22,C[3],.7,.22);for(let i=0;i<5;i++)ps.spawn(P.SPARK,q.x,q.y-2,R.range(-90,90),R.range(-120,-30),R.range(.15,.35));ps.spawn(P.DUST,q.x,q.y,R.range(-20,20),-6,.5,'#8a9aa8',R.range(2,3.4))}ps.update(dt);lights.update(dt)},
  draw(p){
   for(const q of L){const a=Math.atan2(1,DX)+q.g*.4
    if(t<q.t){const u=(q.t-t)/.3;if(u>1)continue;const d=u*150,x=q.x-Math.cos(a)*d,y=q.y-Math.sin(a)*d;p.line(x-Math.cos(a)*(q.l+26),y-Math.sin(a)*(q.l+26),x-Math.cos(a)*q.l,y-Math.sin(a)*q.l,C[3],v=>v*.7);pena(p,x,y,a,q.l,1);p.glow(x-Math.cos(a)*8,y-Math.sin(a)*8,13,C[3],.35)}
    else{const v=t-q.t,treme=v<.18?Math.sin(v*95)*.14*(1-v/.18):0,k=1-clamp((v-.7-q.x*.002)/.55);if(k<=0)continue;pena(p,q.x,q.y+2,a+q.g+treme,q.l*.94,k);if(v<.06)sparkle(p,q.x,q.y-2,9*(1-v/.07),C[6],C[4]);if(k<1&&k>.15)for(let j=0;j<3;j++)p.px(q.x-Math.cos(a)*(4+j*6)+j*3-3,q.y-(1-k)*20-j*6,C[5])}
   }
   if(t>.36&&t<.95){const u=(t-.36)/.59,r=12+(o.reach+4)*ease.outQuart(u),n=Math.ceil(r*4);for(let i=0;i<n;i++){const a=i/n*6.283;p.dot(Math.cos(a)*r,Math.sin(a)*r*.34,C[4],(1-u))}}
   ps.draw(p);lights.draw(p)}}
}
