// Máscara de teatro: a risonha e a que chora saem voando, giram de lado e mordem no fim, num estalo de luz. Fica no ponto de apoio. Efeito nosso, no contrato da biblioteca.
import {Particles,Lights,P,Rng,fit,ease,clamp,sparkle} from '../../core/index.js'
export const meta={name:'Máscara de teatro',desc:'Uma máscara desce, vira de lado e estala em luz no ponto marcado.',tags:['mask','theater','magic'],size:[96,120],origin:[48,96],duration:1.3,loop:false,fps:30,bg:'ground',
 options:{palette:['#1a1030','#3a2a60','#6a5a90','#a89cc4','#ddd4ea','#f6f0fa','#ffffff'],glow:['#3a1466','#7a34c8','#b478f4','#eed4ff'],chora:false,seed:3}}
const RI=['..#######..','.#########.','###########','##.oo#oo.##','##oooooo.##','###########','#####.#####','#o#######o#','#oo#####oo#','##ooooooo##','.##ooooo##.','..#######..','...#####...'],
 CHORA=['..#######..','.#########.','###########','#o..###..o#','##ooo#ooo##','##oo###oo##','##o##.##o##','##o#####o##','##o#ooo#o##','###ooooo###','.##o###o##.','..#######..','...#####...']
const PICO=.42
export function create(o){
 const C=fit(o.palette,7),G=fit(o.glow,4),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>2}),lights=new Lights(),M=o.chora?CHORA:RI;let t=0,foi=false
 return {update(dt){t+=dt;if(!foi&&t>=PICO){foi=true;lights.add(0,-14,46,G[2],.9,.35);for(let i=0;i<16;i++){const a=R.range(0,6.283);ps.spawn(i%3?P.SPARK:P.MOTE,Math.cos(a)*7,-14+Math.sin(a)*7,Math.cos(a)*R.range(50,130),Math.sin(a)*R.range(40,110)-20,R.range(.25,.6),G[R.int(2,3)],.8)}
    for(let i=0;i<10;i++)ps.spawn(P.SHARD??P.SPARK,R.range(-6,6),-14+R.range(-7,7),R.range(-70,70),R.range(-120,-20),R.range(.3,.7),C[R.int(3,5)],1)}
   if(t<PICO&&R.chance(.6))ps.spawn(P.MOTE,R.range(-6,6),-60+44*ease.inCubic(clamp(t/PICO)),R.range(-12,12),R.range(-30,-6),.35,G[2],.6);ps.update(dt);lights.update(dt)},
  draw(p){
   if(t<PICO+.1){const u=clamp(t/PICO),y=-62+48*ease.inCubic(u),vira=Math.cos(u*9.4),larg=Math.max(.16,Math.abs(vira)),k=t<.08?t/.08:t>PICO?1-(t-PICO)/.1:1,W=11,H=13,Z=1.75
    p.glow(0,y,24,G[1],.55*k)
    const meio=W*Z*larg/2;for(let j=0;j<H*Z;j++)for(let x=-Math.ceil(meio);x<=meio;x++){const i=Math.floor((x+meio)/(Z*larg)),q=M[Math.floor(j/Z)]?.[vira<0?W-1-i:i];if(!q||q==='.')continue;const X=Math.round(x),Y=Math.round(y-H*Z/2+j)
     const borda=!M[Math.floor(j/Z)]?.[i-1]||!M[Math.floor(j/Z)]?.[i+1]||M[Math.floor(j/Z)]?.[i-1]==='.'||M[Math.floor(j/Z)]?.[i+1]==='.'
     p.dot(X,Y,q==='o'?(t>PICO*.6?G[2]:C[0]):borda?C[2]:C[j<H*Z*.3?6:x*vira<-meio*.2?5:j>H*Z*.75?3:4],k)}}
   const e=t-PICO;if(e>0&&e<.34){const u=e/.34,r=8+26*ease.outCubic(u);for(let i=0;i<60;i++){const a=i/60*6.283;p.dot(Math.cos(a)*r,-14+Math.sin(a)*r*.62,G[u<.4?3:2],1-u)}sparkle(p,0,-14,24*(1-u)+3,'#ffffff',G[2]);p.glow(0,-14,34,G[2],.7*(1-u))}
   ps.draw(p);lights.draw(p)}}
}
