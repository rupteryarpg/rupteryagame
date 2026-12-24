// O fim do ovo do Grifo. nasce: a casca estoura em luz e penas, e a harpia sai; sem isso, o ovo é quebrado e a gema escorre. Efeito nosso, no contrato da biblioteca.
import {Particles,Bits,Lights,P,PF,B,Rng,fit,sparkle,flare,band,ease,clamp,hex} from '../../core/index.js'
import {casca,ninho,EW,EH,meta as M} from './ovo.js'
export const meta={name:'Fim do ovo',desc:'O ovo estoura em cacos: nasce a harpia, em luz e penas, ou a gema escorre no ninho.',tags:['egg','hatch','break'],size:[208,180],origin:[104,146],duration:2.2,loop:false,fps:25,bg:'ground',options:{...M.options,nasce:true}}
export function create(o){
 const {px,C}=casca(o),G=fit(o.nasce?o.glow:['#c8641e','#ffc23d','#fff0b4'],3),R=new Rng(o.seed+3),chao=()=>0,ps=new Particles({rng:R,ground:chao,sparks:[0xffffffff,G[2],G[1],G[0]].map((c,i)=>i?c:hex('#ffffff'))}),bits=new Bits({ground:chao}),lights=new Lights()
 lights.add(0,-18,o.nasce?62:34,G[1],o.nasce?1:.6,.5);lights.add(0,-18,22,G[2],1,.18)
 // Cacos da casca, com a cor de onde saíram.
 for(let i=0;i<22;i++){const e=px[Math.floor(R.range(0,px.length))],a=Math.atan2(e.y-13,e.x)+R.range(-.4,.4),v=R.range(70,o.nasce?230:150);bits.add({kind:B.SHARD,x:e.x,y:-e.y-4,vx:Math.cos(a)*v,vy:-Math.abs(Math.sin(a))*v-R.range(40,120),a:R.range(0,6),va:R.range(-12,12),s:R.range(2.4,5),c:C[4],ramp:[C[2],C[3],C[4],C[5]],life:R.range(1,1.7)})}
 for(let i=0;i<(o.nasce?40:16);i++){const a=R.range(-Math.PI,0),v=R.range(60,o.nasce?300:160);ps.spawn(P.SPARK,0,-16,Math.cos(a)*v,Math.sin(a)*v-30,R.range(.2,.6))}
 for(let i=0;i<10;i++)ps.spawn(P.DUST,R.range(-18,18),-2,R.range(-50,50),R.range(-20,-4),R.range(.5,.9),'#8a7a6a',R.range(3,5.5))
 if(o.nasce)for(let i=0;i<16;i++)ps.spawn(P.FLAKE,R.range(-8,8),-20,R.range(-80,80),R.range(-150,-50),R.range(.9,1.7),i%3?C[5]:G[1],R.range(1.5,2.6))
 else for(let i=0;i<14;i++)bits.add({kind:B.DRIP,x:R.range(-6,6),y:-12-R.range(0,10),vx:R.range(-70,70),vy:R.range(-120,-20),a:0,va:0,s:R.range(1.6,3),c:G[1],life:R.range(.7,1.3)})
 let t=0
 return {update(dt){t+=dt;ps.update(dt);bits.update(dt);lights.update(dt)},
  draw(p){const k=1-clamp((t-1.5)/.6);if(k>=1||k>.45&&Math.floor(t*50)%3){ninho(p,o,false);
    // O que sobra da casca, em pé no ninho.
    if(!o.nasce||t>.1)for(const e of px)if(e.y<9+((e.x*7+30)%5)-(o.nasce?2:0))p.px(e.x,-e.y-5,e.c)
    if(!o.nasce&&t<1.6){for(let x=-9;x<=9;x++){const h=Math.round(3+2*Math.sin(x*1.3+o.seed)+Math.min(4,t*7)*(x%3===0));for(let j=0;j<h;j++)p.px(x,-12+j,j===0?G[2]:j===h-1?G[0]:G[1])}}
    ninho(p,o,true)}
   if(t<.09){flare(p,0,-19,o.nasce?34:18,1-t/.12,[G[0],G[1],G[2]]);sparkle(p,0,-19,o.nasce?18:10,G[2],G[1])}
   if(o.nasce&&t<.5){const u=t/.5,r=8+56*ease.outQuart(u);band(p,0,-2,r,.24,3*(1-u),1-u,[G[0],G[1],G[2]])
    // Um jato de luz sobe por onde ela saiu.
    if(t<.34)for(let i=-3;i<=3;i++){const v=1-t/.34;p.line(i*1.5,-14,i*(5+t*40),-40-90*u-(3-Math.abs(i))*8,G[Math.abs(i)<2?2:1],q=>v*(1-q)*(1-Math.abs(i)*.2))}}
   bits.draw(p);ps.draw(p);lights.draw(p)}}
}
