// O brado do Knight: três ondas de som saem do peito, dobram o ar e levantam poeira nos pés. Efeito nosso, no contrato da biblioteca.
import {Particles,Lights,P,Rng,fit,sparkle,ease,clamp,smooth} from '../../core/index.js'
export const meta={name:'Brado',desc:'Ondas de um grito de guerra que saem do peito e correm pelo chão.',tags:['shout','taunt','wave'],size:[240,132],origin:[120,104],duration:1.1,loop:false,fps:30,bg:'ground',
 options:{palette:['#3a1a10','#7a3414','#c8641c','#f2a032','#ffd46a','#fff0b4','#ffffff'],dust:'#b89f78',reach:96,seed:4}}
export function create(o){
 const C=fit(o.palette,7),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>0}),lights=new Lights(),Y=-26
 lights.add(0,Y,46,C[4],.8,.45)
 for(let i=0;i<26;i++){const s=i%2?1:-1,x=s*R.range(6,26);ps.spawn(P.DUST,x,-1,s*R.range(50,130),R.range(-26,-4),R.range(.4,.8),o.dust,R.range(2,4),R.range(0,.25))}
 for(let i=0;i<22;i++){const a=R.range(-Math.PI,Math.PI),v=R.range(120,240);ps.spawn(P.SPARK,Math.cos(a)*8,Y+Math.sin(a)*6,Math.cos(a)*v,Math.sin(a)*v*.6-30,R.range(.2,.5),undefined,1,R.range(0,.2))}
 let t=0
 const onda=(p,t0,frente)=>{const u=(t-t0)/.62;if(u<=0||u>=1)return;const r=8+(o.reach-8)*ease.outQuart(u),k=(1-u)**1.3,c=C[u<.2?6:u<.45?5:u<.7?4:3],n=Math.ceil(r*3)
  // No ar: gomos do som, abertos para os dois lados. No chão: anel chato, a metade de trás atrás do herói.
  if(frente)for(let i=0;i<n;i++){const a=-.95+1.9*i/n,q=Math.sin(a*9+t0*20)*.9;for(const s of [-1,1]){const x=s*Math.cos(a)*(r*.82+q),y=Y+Math.sin(a)*r*.5;if(k>.12)p.dot(x,y,c,k*1.2);if(u<.55)p.dot(x-s,y,C[Math.max(1,(u<.2?4:3))],k)}}
  for(let i=0;i<n*2;i++){const a=Math.PI*i/n,x=Math.cos(a)*r,y=Math.sin(a)*r*.2*(frente?1:-1);p.dot(x,y,c,k)}
  p.glowRing(0,frente?0:-1,r,C[3],.16*k)
 }
 return {update(dt){t+=dt;ps.update(dt);lights.update(dt)},
  drawBack(p){for(const q of [0,.13,.26])onda(p,q,false)},
  draw(p){for(const q of [0,.13,.26])onda(p,q,true);if(t<.14)sparkle(p,3,Y,11*(1-t/.14),C[6],C[4]);ps.draw(p);lights.draw(p)}}
}
