// Notas da flauta do sátiro: três notas voam em onda sobre um pentagrama de luz. Voa para a direita, com a primeira nota na origem. Efeito nosso, no contrato da biblioteca.
import {fit,sparkle,rand,TAU} from '../../core/index.js'
export const meta={name:'Notas encantadas',desc:'Três notas musicais voam em onda sobre um pentagrama de luz.',tags:['music','projectile','magic'],size:[120,60],origin:[92,30],duration:.8,loop:true,fps:30,bg:'ground',
 options:{palette:['#4a2a0a','#8a5210','#d08a1c','#ffc43c','#ffe588','#fff7cc','#ffffff'],seed:2}}
const COLCHEIA=['..##...','..###..','..#.##.','..#..#.','..#..#.','..#....','.##....','####...','###....'],DUPLA=['..######','..######','..#....#','..#....#','..#....#','.##...##','###..###','##...##.']
export function draw(p,t,o){
 const C=fit(o.palette,7),f=t/meta.duration*TAU,onda=x=>Math.sin(f+x*.09)*3.2*Math.min(1,(18-x)/34)
 // O pentagrama: três fios que ondulam, claros na frente e pontilhados na cauda.
 for(const l of [-1,0,1])for(let x=-5;x>-84;x--){const u=(-5-x)/80,k=(1-u)**1.4;p.dot(x,onda(x)+l*4,C[u<.2?5:u<.5?4:3],k*(l?.6:.85));if(x%6===0)p.light(x,onda(x)+l*4,C[3],.2*k)}
 const nota=(x,forma,c,a)=>{const w=forma[0].length,h=forma.length,y=onda(x)-h+3+Math.sin(f*2+x)*1.4;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(forma[j][i]==='#'){const X=Math.round(x-w/2+i),Y=Math.round(y+j);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(forma[j+dy]?.[i+dx]!=='#')p.dot(X+dx,Y+dy,C[0],a*.85)}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(forma[j][i]==='#')p.dot(Math.round(x-w/2+i),Math.round(y+j),j<2?C[6]:i<w/2?C[c]:C[c-1],a);p.glow(x,y+h/2,13,C[3],.42*a)}
 nota(-48,COLCHEIA,4,.7);nota(-25,DUPLA,5,.9);nota(0,COLCHEIA,6,1)
 for(let i=0;i<9;i++){const u=(t/meta.duration+i/9)%1,x=-8-u*66,y=onda(x)+(rand(i+o.seed)-.5)*22*u;if(i%3)p.px(x,y,C[u<.5?6:4]);else sparkle(p,x,y,3.4*Math.sin(Math.PI*u),C[6],C[3])}
}
