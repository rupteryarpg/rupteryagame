// Jorro de lava: o chão racha em brasa, cospe um leque de lava grossa e volta a escurecer. Ocupa uma casa, para sair em grupo sem virar parede de luz. Efeito nosso, no contrato da biblioteca.
import {Particles,Bits,Lights,P,B,Rng,fit,ease,clamp,noise,rand,sparkle} from '../../core/index.js'
export const meta={name:'Jorro de lava',desc:'O chão racha em brasa, cospe um leque de lava grossa e volta a escurecer.',tags:['lava','eruption','ground'],size:[116,112],origin:[58,92],duration:1.5,loop:false,fps:30,bg:'ground',
 options:{palette:['#1f0b10','#5a1614','#a8261a','#e2481c','#ff8a2a','#ffc23d','#ffe88a','#ffffff'],height:34,seed:5}}
const SAI=.2
export function create(o){
 const C=fit(o.palette,8),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>4}),lights=new Lights()
 // Cada fio de lava é uma parábola própria: sobe, abre para os lados e pinga.
 const fios=Array.from({length:9},(_,i)=>{const s=(i-4)/4;return {vx:s*R.range(34,58),h:o.height*(1.05-Math.abs(s)*.5)*R.range(.85,1.12),t0:SAI+R.range(0,.12),w:R.range(1.9,3)-Math.abs(s)*.5}})
 const racha=Array.from({length:7},(_,i)=>{let x=0,y=0,a=i/7*6.283+R.range(-.3,.3);const l=[[0,0]];for(let k=0;k<4;k++){a+=R.range(-.6,.6);x+=Math.cos(a)*R.range(3,6);y+=Math.sin(a)*R.range(1,2);l.push([x,y])}return l});let t=0,foi=false
 return {update(dt){t+=dt;if(!foi&&t>=SAI){foi=true;lights.add(0,-8,48,C[4],.85,.34);for(let i=0;i<14;i++)ps.spawn(i%3?P.EMBER:P.SPARK,R.range(-4,4),-4,R.range(-70,70),R.range(-190,-60),R.range(.35,.8),C[R.int(4,6)]);for(let i=0;i<4;i++)ps.spawn(P.SMOKE,R.range(-6,6),-6,R.range(-10,10),R.range(-34,-14),R.range(.6,1),undefined,R.range(2.5,4.5))}ps.update(dt);lights.update(dt)},
  draw(p){
   const br=t<SAI?ease.outQuad(t/SAI):1-clamp((t-.55)/.8);racha.forEach((l,i)=>{for(let k=1;k<l.length;k++){const u=clamp(br*1.4-k*.12);if(u>0)p.line(l[k-1][0],l[k-1][1],l[k][0],l[k][1],C[u>.75?6:u>.45?4:2],clamp(u*1.5))}})
   p.glow(0,-1,24,C[3],.55*br)
   for(const f of fios){const q=t-f.t0;if(q<0)continue;const g=2*f.h/.09,v0=Math.sqrt(2*g*f.h),T=2*v0/g;for(let k=0;k<9;k++){const s=q-k*.016;if(s<0||s>T)continue;const x=f.vx*s,y=-v0*s+g*s*s/2-1,r=f.w*(1-k/11);p.disc(x,y,r,C[k<2?6:k<5?5:k<7?4:3],1);if(k===0)p.light(x,y,C[5],.8)}}
   // A poça que sobra no meio, com crosta que escurece.
   if(t>SAI){const k=1-clamp((t-.7)/.7),w=9*ease.outQuad(clamp((t-SAI)/.16));if(k>0)for(let y=-3;y<=3;y++)for(let x=-w;x<=w;x++){const d=(x/w)**2+(y/3.4)**2;if(d<1){const n=noise(x*.5+t*2,y+o.seed);p.dot(x,y,C[Math.max(1,Math.round((d<.35?6:d<.7?5:3)-(1-k)*3+(n>.35?1:0)))],clamp(k*1.6))}}}
   if(t>=SAI&&t<SAI+.06)sparkle(p,0,-5,16,C[7],C[5]);ps.draw(p);lights.draw(p)}}
}
