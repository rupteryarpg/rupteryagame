// Língua de chi: nasce na haste do cajado aceso, sobe ondulando, afina e se desfaz em fagulhas. Uma de cada vez, várias por segundo. Efeito nosso, no contrato da biblioteca.
import {fit,rand} from '../../core/index.js'
export const meta={name:'Língua de chi',desc:'Chama azul curta que sobe do cajado e se desfaz em fagulhas.',tags:['chi','status','weapon'],size:[40,56],origin:[20,44],duration:.76,loop:false,fps:30,bg:'ground',
 options:{palette:['#06143c','#0b3596','#176ae4','#2ca6ff','#74e0ff','#ccf9ff','#ffffff'],height:18,width:2.7,sway:1,seed:3}}
export function draw(p,t,o){
 const C=fit(o.palette,7),v=t/meta.duration,cresce=Math.min(1,v/.26),some=Math.min(1,Math.max(0,(v-.42)/.52)),base=-some*some*o.height*.95,h=o.height*cresce*(1-some**1.5),W=o.width*(1-some*.75)
 // A língua: cheia embaixo, em ponta em cima, curvando para um lado e voltando.
 for(let j=0;j<h;j++){const u=j/h,w=W*(1-u)**.65*(j<2?.7:1),x=o.sway*(Math.sin(u*3.4-v*5.2)*3.1*u+Math.sin(v*4)*1.2*u);if(some>.75&&(j%3===2))continue
  for(let k=-Math.ceil(w);k<=Math.ceil(w);k++){const d=Math.abs(k)/Math.max(.55,w)*.62+u*.58+some*.34;if(d<1.12)p.px(x+k,base-j,C[d<.3?6:d<.5?5:d<.72?4:d<.92?3:2])}}
 // Fagulhas soltas, de 1 px, que passam da ponta.
 for(let i=0;i<4;i++){const q=(v-.14-i*.08)/.58;if(q<0||q>1)continue;const s=rand(i,o.seed)-.5;p.px(s*9*(.4+q)+Math.sin(q*6+i)*1.4,-4-q*(o.height+10)-rand(i,7)*4,C[q<.4?6:q<.72?4:3],q>.8?.6:1)}
 p.glow(0,base-h*.4,8*(1-some*.6),C[3],.38*cresce*(1-some))
}
