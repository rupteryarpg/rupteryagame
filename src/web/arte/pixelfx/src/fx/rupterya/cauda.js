// Cauda da Medusa: a cauda de escamas estala rente ao chão até a ponta da linha, prende e volta puxando. Efeito nosso, no contrato da biblioteca.
import {Particles,Lights,P,Rng,fit,sparkle,ease,clamp,hex,mix} from '../../core/index.js'
export const meta={name:'Cauda da serpente',desc:'Uma cauda de escamas corre rente ao chão, estala na ponta e volta.',tags:['snake','whip','line'],size:[336,96],origin:[30,68],duration:1,loop:false,fps:50,bg:'ground',
 options:{palette:['#0c1c18','#1c4034','#2f6e4a','#58a85a','#a6d86a','#e6f8b0','#ffffff'],ventre:['#5a4416','#b08a34','#f0d878'],reach:256,seed:3}}
const IDA=.16,FICA=.36
export function create(o){
 const C=fit(o.palette,7),V=fit(o.ventre,3),R=new Rng(o.seed),ps=new Particles({rng:R,ground:()=>2,sparks:['#ffffff','#e6f8b0','#a6d86a','#2f6e4a'].map(hex)}),lights=new Lights();let t=0,foi=false,po=0
 return {update(dt){t+=dt;const c=comp();if(t<IDA&&(po+=dt)>.012){po=0;ps.spawn(P.DUST,c,0,R.range(-30,40),R.range(-26,-6),R.range(.35,.6),'#7a7466',R.range(2.5,4.5))}
   if(!foi&&t>=IDA){foi=true;lights.add(o.reach,-8,46,C[4],1,.35);for(let i=0;i<30;i++){const a=R.range(-Math.PI*.9,.35),v=R.range(70,260);ps.spawn(P.SPARK,o.reach,-8,Math.cos(a)*v,Math.sin(a)*v,R.range(.15,.4))}for(let i=0;i<8;i++)ps.spawn(P.DUST,o.reach+R.range(-12,8),0,R.range(-50,50),R.range(-30,-8),R.range(.4,.8),'#7a7466',R.range(3,6))}
   ps.update(dt);lights.update(dt)},
  draw(p){const L=comp();if(L>4){
    // Espinha da cauda: onda que morre quando ela estica; mais grossa no corpo, fina na ponta.
    const solta=t<IDA?1-t/IDA*.8:t<FICA?.2:.35,N=Math.ceil(L),meio=x=>-7-Math.sin(x*.045-t*34)*7*solta*Math.sin(Math.PI*Math.min(1,x/L))-(x<30?(30-x)*.25:0),raio=x=>Math.max(1.1,7.4*(1-(x/L)**1.3)+.6)
    for(let x=0;x<=N;x++){const y=meio(x),r=raio(x);p.blend(x,3,'#050806',.32);p.blend(x,4,'#050806',.2);for(let j=-Math.ceil(r);j<=Math.ceil(r);j++){if(Math.abs(j)>r)continue;const u=j/r,esc=(Math.floor(x/4)+Math.floor((j+20)/3))%2,b=Math.abs(j)>r-1;let c=u>.42?V[u>.75?0:esc?1:2]:C[u<-.55?5:u<-.1?4:3];if(u<=.42&&esc)c=C[u<-.55?4:u<-.1?3:2];if(b)c=u<0?C[1]:C[0];p.px(x,Math.round(y+j),c)}if(x%22===7)p.light(x,y-r*.5,C[3],.4)}
    p.glow(L,meio(L),14,C[4],.55);if(t<IDA)for(let i=0;i<3;i++)p.line(L-50-i*18,-15+i*7,L-6,-9+i*2,C[5],u=>u*.8)}
   if(t>=IDA&&t<IDA+.07){sparkle(p,o.reach,-9,17,C[6],C[4]);p.disc(o.reach,-9,8,C[6],.9)}
   if(t>=IDA&&t<IDA+.3){const u=(t-IDA)/.3,r=6+26*ease.outQuart(u);for(let i=0;i<60;i++){const a=i/60*6.283;p.dot(o.reach+Math.cos(a)*r,-7+Math.sin(a)*r*.5,C[u<.4?6:4],1-u)}}
   ps.draw(p);lights.draw(p)}}
 function comp(){return t<IDA?o.reach*ease.outQuart(t/IDA):t<FICA?o.reach:o.reach*(1-clamp((t-FICA)/.42)**1.6)}
}
