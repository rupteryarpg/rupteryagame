// Gosma: uma bolha estoura no alvo, abre em lóbulos de borda clara, espirra gotas e escorre. Efeito nosso, no contrato da biblioteca.
import {Particles,Bits,Lights,P,B,Rng,fit,ease,clamp,noise,sparkle} from '../../core/index.js'
export const meta={name:'Gosma',desc:'Uma bolha de gosma estoura no alvo, espirra em gotas e escorre.',tags:['slime','splat','impact'],size:[156,112],origin:[78,68],duration:.95,loop:false,fps:30,bg:'ground',
 options:{palette:['#0f2410','#1f4a18','#3a7a1e','#5fb024','#96dc3a','#ccf872','#f2ffc4','#ffffff'],size:12,seed:6}}
export function create(o){
 const C=fit(o.palette,8),R=new Rng(o.seed),chao=()=>20,ps=new Particles({rng:R,ground:chao}),bits=new Bits({ground:chao}),lights=new Lights(),N=9
 const lob=Array.from({length:N},(_,i)=>({a:i/N*6.283+R.range(-.22,.22),l:i%2?R.range(.75,1.5):R.range(.1,.4),w:R.range(9,16)})),pingo=Array.from({length:5},()=>({x:R.range(-o.size*.9,o.size*.9),v:R.range(9,26),d:R.range(.12,.3)}))
 lights.add(0,0,40,C[4],.75,.3)
 for(let i=0;i<18;i++){const a=R.range(0,6.283),v=R.range(60,210);bits.add({kind:B.DRIP,x:Math.cos(a)*5,y:Math.sin(a)*4,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8-50,g:.7,life:R.range(.4,.85),c:C[R.chance(.4)?5:4]})}
 for(let i=0;i<10;i++){const a=R.range(0,6.283),v=R.range(40,120);ps.spawn(P.MOTE,Math.cos(a)*9,Math.sin(a)*7,Math.cos(a)*v,Math.sin(a)*v-20,R.range(.25,.6),C[6],.6)}
 let t=0
 return {update(dt){t+=dt;ps.update(dt);bits.update(dt);lights.update(dt)},
  draw(p){
   const k=ease.outBack(clamp(t/.14)),some=1-clamp((t-.3)/.4),r0=o.size*k,desce=Math.max(0,t-.18)*14,raio=a=>{let s=0;for(const q of lob){let d=Math.abs(a-q.a);d=Math.min(d,6.283-d);s+=q.l*Math.exp(-d*d*q.w)}return r0*(.66+.62*s+.05*noise(a*3+t*6,o.seed))}
   if(some>0){const M=Math.ceil(o.size*2.6)
    p.shade(-M,-M,M,M,(x,y,out)=>{const yy=(y-desce*.35)*1.08,d=Math.hypot(x,yy),r=raio((Math.atan2(yy,x)+6.283)%6.283),b=r-d;if(b<0)return 0
     // Borda clara de 1 px, corpo translúcido, brilho em cima à esquerda e fundo escuro embaixo.
     const luz=-(x*.6+yy*.8)/Math.max(1,r);out.a=some;return b<1.15?C[luz>.1?6:4]:b<2.4?C[luz>.25?5:2]:C[luz>.5&&b>3?5:luz>-.2?3:2]})
    for(const q of pingo){const l=Math.max(0,t-q.d)*q.v*2.2;if(l>1){const y0=o.size*.55;p.line(q.x,y0,q.x,y0+l,C[4],some*.9);p.dot(q.x,y0+l+1,C[6],some)}}
    p.glow(0,0,o.size*2.2,C[4],.22*some)}
   if(t<.07){p.disc(0,0,r0*.9+4,C[7],.9*(1-t/.09));sparkle(p,0,0,20*(1-t/.07)+3,C[7],C[5])}
   bits.draw(p);ps.draw(p);lights.draw(p)}}
}
