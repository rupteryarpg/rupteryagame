// Flecha do elfo no ar: haste fina, ponta de luz verde, folhas que giram na esteira e dois fios de vento. Voa para a direita, com a ponta na origem. Efeito nosso, no contrato da biblioteca.
import {fit,hex,rand,sparkle,TAU} from '../../core/index.js'
export const meta={name:'Flecha do elfo',desc:'Flecha com ponta de luz e folhas girando na esteira.',tags:['arrow','projectile','leaf'],size:[112,44],origin:[96,22],duration:.48,loop:true,fps:30,bg:'ground',
 options:{palette:['#163418','#2c6a30','#4f9a3a','#8ad054','#c4f07c','#f0ffc4','#ffffff'],shaft:'#d8b078',power:.5,seed:3}}
export function draw(p,t,o){
 const C=fit(o.palette,7),HASTE=hex(o.shaft),f=t/meta.duration,F=o.power,cauda=30+F*44
 // Esteira: miolo claro que afina, com borda verde.
 for(let x=-6;x>-cauda;x--){const u=(-6-x)/(cauda-6),w=(1-u)*(1+F*2.2);for(let j=-Math.ceil(w);j<=Math.ceil(w);j++){const d=Math.abs(j)/Math.max(.5,w);if(d<=1.1)p.dot(x,j,C[u<.25&&d<.5?6:u<.5?(d<.6?5:4):d<.6?4:3],(1-u)**1.2*(d<.6?1:.75))}if(x%5===0)p.light(x,0,C[3],.35*(1-u)*(.5+F))}
 for(const s of [-1,1])for(let x=-4;x>-cauda*.85;x--){const u=(-4-x)/(cauda*.85),y=Math.sin(x*.16+f*TAU*2+(s>0?Math.PI:0))*(2+F*4)*Math.min(1,u*3);p.dot(x,y,C[4],(1-u)*(.35+F*.5))}
 // Folhas.
 for(let i=0;i<3+F*5;i++){const v=(f+i/(3+F*5))%1,x=-12-v*(cauda+4),y=Math.sin(v*7+i*2.1)*(4+F*7)*(.4+v),g=(f*2+i*.37)*TAU,k=1-v;for(let j=-2;j<=2;j++)p.dot(x+Math.cos(g)*j,y+Math.sin(g)*j*.8,C[Math.abs(j)<2?4:2],k*1.2)}
 // Haste, penas e ponta.
 for(let x=-23;x<=-3;x++){p.px(x,0,HASTE);if(x<-17)for(const s of [-1,1])p.px(x-1,s*(1+(-17-x)*.3),C[5])}
 for(let j=0;j<6;j++)for(let k=-Math.floor(j*.62);k<=Math.floor(j*.62);k++)p.px(-j,k,C[j<2?6:Math.abs(k)<1?6:5]);p.glow(-3,0,8+F*9,C[4],.55+F*.35);if(F>.7)sparkle(p,0,0,6+2.5*Math.sin(f*TAU*2),C[6],C[4])
}
