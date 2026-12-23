// Marca do caçador: quatro cantos e quatro setas giram e apertam em volta do alvo. Cresce com o corpo marcado. Efeito nosso, no contrato da biblioteca.
import {fit,sparkle,TAU} from '../../core/index.js'
export const meta={name:'Marca do caçador',desc:'Quatro cantos e quatro setas giram e apertam em volta do alvo.',tags:['target','mark','status'],size:[92,92],origin:[46,66],duration:1.6,loop:true,fps:30,bg:'ground',actor:2,
 options:{palette:['#10301c','#225224','#357530','#4f9a3a','#7cc048','#b4e070','#f4ffd8','#ffffff'],seed:1}}
export function draw(p,t,o){
 const C=fit(o.palette,8),h=o.actor?.h||40,cy=-h*.52,f=t/meta.duration,aperta=Math.max(0,Math.sin(f*TAU*2)),R=h*.5+7-aperta*3,g=f*TAU/4
 // Anel pontilhado que gira e o de dentro, ao contrário.
 const n=Math.round(R*6);for(let i=0;i<n;i++){const a=i/n*TAU,k=Math.floor((a+g)/TAU*32)%2;if(!k)p.dot(Math.cos(a)*R,cy+Math.sin(a)*R,C[aperta>.6?6:5],.95)}
 const r2=R-5;for(let i=0;i<20;i++){const a=i/20*TAU-g*2;p.dot(Math.cos(a)*r2,cy+Math.sin(a)*r2,C[4],.7)}
 // Setas apontando para dentro.
 for(let q=0;q<4;q++){const a=g+q*TAU/4+TAU/8,co=Math.cos(a),si=Math.sin(a),r=R+7-aperta*4;for(let j=0;j<6;j++)for(const s of [-1,1]){const w=j*.75*s,rr=r+j-3;p.px(co*rr-si*w,cy+si*rr+co*w,C[j<2?7:j<4?6:4])}p.light(co*r,cy+si*r,C[5],.5)}
 // Mira no peito.
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])for(let j=3;j<7;j++)p.dot(dx*j,cy+dy*j,C[j<5?7:5],.9);
 p.glowRing(0,cy,R,C[4],.34+.2*aperta);for(let i=0;i<8;i++){const a=i/8*TAU+g;p.light(Math.cos(a)*R,cy+Math.sin(a)*R,C[3],.4)}if(aperta>.8)sparkle(p,0,cy,4,C[7],C[5])
}
