// A pedra que o Anão arremessa: gira no ar, solta lasca e poeira. Voa para a direita, com o centro na origem. Efeito nosso, no contrato da biblioteca.
import {fit,hex,TAU,cycle,rand} from '../../core/index.js'
export const meta={name:'Pedra arremessada',desc:'Uma pedra lascada gira no ar e deixa poeira.',tags:['rock','projectile'],size:[84,52],origin:[60,26],duration:.8,loop:true,fps:30,bg:'ground',
 options:{palette:['#1a141c','#332a36','#514550','#75666c','#9c8a88','#c4b4a8','#e8dccb'],dust:'#8e7a62',radius:10,seed:3}}
export function draw(p,t,o){
 const C=fit(o.palette,7),r=o.radius,a0=t/meta.duration*TAU,D=hex(o.dust),V=[1,.86,1.08,.8,1.04,.9,1.1,.82]
 for(let i=0;i<9;i++){const u=(t/meta.duration+i/9)%1,x=-r*.7-u*42,y=(rand(i+o.seed)-.5)*12+u*u*5,s=1.6+3.4*Math.sin(Math.PI*Math.min(1,u*1.2));p.disc(x,y,s,D,.42*(1-u))}
 p.light(-r*.5,-r*.6,hex('#ffd9a0'),.5);p.glow(-r*.3,-r*.5,r*1.1,hex('#ffcf90'),.34);p.glow(0,0,r+7,D,.22)
 for(let i=0;i<5;i++){const u=(t/meta.duration+i/5+.1)%1,x=-r-u*34,y=(rand(i*3+o.seed)-.5)*16+u*u*14;p.px(x,y,C[u<.5?4:2]);if(i&1)p.px(x-1,y,C[u<.5?5:3])}
 // Corpo facetado: a luz vem de cima e da esquerda e as faces trocam de tom enquanto ele roda.
 const q=[];for(let i=0;i<8;i++){const a=a0+i/8*TAU;q.push([Math.cos(a)*r*V[i],Math.sin(a)*r*V[i]])}
 for(let y=-r-2;y<=r+2;y++)for(let x=-r-2;x<=r+2;x++){let d=1e9,f=0;for(let i=0;i<8;i++){const [ax,ay]=q[i],[bx,by]=q[(i+1)%8],l=Math.hypot(bx-ax,by-ay),s=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/l;if(s<d){d=s;f=i}}
  if(d<-.4)continue;if(d<.8){p.px(x,y,C[x+y<-r*.7?3:0]);continue}
  const [ax,ay]=q[f],[bx,by]=q[(f+1)%8],nx=(ax+bx)/2,ny=(ay+by)/2,k=(-nx*.55-ny*.83)/r,m=d>r*.52?.2:0;p.px(x,y,C[Math.max(1,Math.min(6,Math.round(3+k*2.6+m+((x+y&1)&&d<2?-.5:0))))])}
}
