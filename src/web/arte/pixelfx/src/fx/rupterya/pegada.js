// Pegada do Tirano: a pata de três dedos afunda na terra. A marca nasce com o pisão, a terra sobe em volta e o buraco fica um tempo antes de sumir.
// Olha para a direita; o calcanhar fica na origem. Efeito nosso, no contrato da biblioteca.
import {Particles,Lights,P,Rng,fit,ease,clamp,rand} from '../../core/index.js'
export const meta={name:'Pegada enorme',desc:'Uma pata de três dedos afunda no chão e levanta terra.',tags:['ground','stomp','earth'],size:[200,164],origin:[62,100],duration:1.9,loop:false,fps:30,bg:'ground',
 options:{palette:['#1a120e','#38281c','#5c4430','#86684a','#b49468','#dcc49a','#f6ead0'],seed:3}}
const PICO=.1,DEDOS=[[-.78,58],[0,76],[.78,58]]
export function create(o){
 const C=fit(o.palette,7),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>40}),lights=new Lights();let t=0,foi=false
 // Quanto falta para a beira da marca: abaixo de 1 é dentro.
 const marca=[];for(let y=-54;y<=54;y++)for(let x=-34;x<=98;x++){let d=Math.hypot(x/25,y/.86/25);for(const [a,l] of DEDOS){const ca=Math.cos(a),sa=Math.sin(a),Y=y/.86,u=clamp((x*ca+Y*sa)/l),q=Math.hypot(x-u*l*ca,Y-u*l*sa)/(13.5-3*u-8.5*clamp((u-.8)/.2));d=Math.min(d,q)}
  d+=(rand(Math.round(x/3)*7.1+Math.round(y/3)*13.7+o.seed)-.5)*.14;if(d<1.42)marca.push([x,y,d])}
 const dentro=new Set(marca.filter(q=>q[2]<1).map(q=>q[0]+','+q[1]))
 return {update(dt){t+=dt;if(!foi&&t>=PICO){foi=true;lights.add(30,-6,70,C[5],.5,.2)
    for(let i=0;i<46;i++){const [x,y]=marca[R.int(0,marca.length-1)],a=Math.atan2(y,x-30);ps.spawn(i%3?P.DUST:P.SHARD??P.SPARK,x,y,Math.cos(a)*R.range(20,90),Math.sin(a)*R.range(10,46)-R.range(14,90),R.range(.35,.9),C[R.int(3,5)],i%3?R.range(3,6):R.range(1,2.4))}}
   ps.update(dt);lights.update(dt)},
  draw(p){const e=t-PICO;if(e>=0){const some=1-clamp((t-1.35)/.5),nasce=clamp(e/.06)
    for(const [x,y,d] of marca){if(d>=1){const cima=dentro.has(x+','+(y+3)),baixo=dentro.has(x+','+(y-3))||dentro.has(x+','+(y-2));p.dot(x,y,baixo?C[5]:cima?C[4]:C[3],(baixo?.85:cima?.7:.42)*some*nasce);continue}
     const teto=!dentro.has(x+','+(y-3))||!dentro.has(x+','+(y-5)),fundo=.5+.5*Math.sin(x*.19+y*.33+o.seed);p.dot(x,y,teto?C[0]:d>.72?C[1]:fundo>.66?C[2]:C[1],.94*some*nasce)}
    if(e<.3){const u=e/.3,r=30+72*ease.outCubic(u);for(let i=0;i<90;i++){const a=i/90*6.283;p.dot(30+Math.cos(a)*r,Math.sin(a)*r*.6,C[u<.5?6:5],1-u)}}}
   ps.draw(p);lights.draw(p)}}
}
