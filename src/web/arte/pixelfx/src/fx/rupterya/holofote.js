// Holofote: um cone de luz desce sobre o chão, com poeira dançando dentro e a roda clara no piso. Fica aceso enquanto durar. Efeito nosso, no contrato da biblioteca.
import {fit,sparkle,rand,clamp} from '../../core/index.js'
export const meta={name:'Holofote',desc:'Um cone de luz do teto até uma roda clara no chão, com poeira dentro.',tags:['light','stage','safe'],size:[150,210],origin:[75,184],duration:1.6,loop:true,fps:15,bg:'ground',
 options:{palette:['#4a3a10','#8a6a1c','#d0a438','#ffdc78','#fff0b8','#fffbe6','#ffffff'],raio:46,altura:172,seed:4}}
export function drawBack(p,t,o){const C=fit(o.palette,7),r=o.raio
 for(let y=-Math.round(r*.4);y<=r*.4;y++)for(let x=-r;x<=r;x++){const d=Math.hypot(x/r,y/(r*.4));if(d>1)continue;const b=d>.93;p.dot(x,y,C[b?5:d>.7?4:3],b?.9:.2+.16*(1-d)+.04*Math.sin(t*7.85+x*.2));}
 p.light(0,0,C[3],.5)}
export function draw(p,t,o){const C=fit(o.palette,7),r=o.raio,h=o.altura
 // O cone: duas beiradas claras e um véu fino, em listras que tremem.
 for(let j=4;j<h;j++){const u=j/h,l=r*(1-u*.82),k=(1-u)*.5+.1;for(const s of [-1,1]){p.dot(s*l,-j,C[4],k);if(j%2)p.dot(s*(l-1),-j,C[3],k*.6)}for(let x=-l+3;x<l-2;x+=1){const v=Math.sin(x*.42/(1-u*.7)+Math.sin(t*3.93)*.7);if(v>.35&&(Math.round(x)+j)%2===0)p.dot(x,-j,C[3],.17*(1-u*.4)*v)}}
 for(let i=0;i<16;i++){const q=(t/meta.duration+rand(i,o.seed))%1,y=-h*.86*(1-q)-4,l=r*(1+y/h*.82),x=(rand(i,9)*2-1)*l*.8+Math.sin(q*6.283+i)*4;i%4?p.px(x,y,C[5]):sparkle(p,x,y,3*Math.sin(Math.PI*clamp(q)),C[6],C[3])}
}
