// Escudo que voa: o disco de bronze com o sol gravado gira deitado, com um rastro de luz. Voa para a direita. Efeito nosso, no contrato da biblioteca.
import {fit,clamp} from '../../core/index.js'
export const meta={name:'Escudo que voa',desc:'Um escudo redondo gira deitado e deixa um rastro.',tags:['shield','projectile','metal'],size:[130,60],origin:[92,30],duration:.32,loop:true,fps:50,bg:'ground',
 options:{palette:['#2a1206','#5a2c0c','#965418','#c88430','#ecb850','#ffe08c','#fff8cc'],sol:['#6a1a14','#c8402a','#ff8a4a'],raio:17}}
export function draw(p,t,o){
 const C=fit(o.palette,7),S=o.sol,r=o.raio,a0=t/meta.duration*Math.PI/4*2
 for(let i=0;i<58;i++){const u=i/58,w=(1-u)*r*.44;for(const s of [-1,1])p.dot(-r*.6-i,s*w+Math.sin(i*.5+t*40)*.6,C[u<.3?5:u<.6?4:3],(1-u)*.75);if(i%3===0)p.dot(-r*.5-i,(i%7-3)*.9,C[6],(1-u)*.6);if(i%6===0)p.light(-r*.5-i,0,C[3],.3*(1-u))}
 const SY=.5;for(let y=-r*SY-2;y<=r*SY+4;y++)for(let x=-r;x<=r;x++){const Y=y/SY,d=Math.hypot(x,Y),lado=y>0&&Math.hypot(x,(y-3)/SY)<=r&&d>r;if(lado){p.dot(x,y,C[x<-r*.4?1:x<r*.4?2:1]);continue}if(d>r)continue
  const a=Math.atan2(Y,x)+a0,raio=Math.cos(a*8),c=d>r-1.4?C[0]:d>r-4?C[x+Y<-r*.3?6:x+Y>r*.5?3:5]:d<r*.3?S[x+Y<0?2:1]:d<r*.64&&raio>.25?S[d<r*.45?1:0]:C[x+Y<-r*.25?5:x+Y>r*.45?2:4];p.dot(x,y,c)}
 p.glow(0,0,r*1.4,C[3],.35)
}
