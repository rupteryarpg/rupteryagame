// Um jogador que sabe o que cada mecânica de chefe pede. Roda dentro da página: pagina.evaluate(robo,[lugar dele no grupo, tamanho do grupo]).
'use strict'
/* global p,path:writable,auto:writable,walkGoal:writable,target,worldTime,pathfind,pick,center,tileDistance,Salas,RPMecanicas,RPWorld */
const robo=([i,n])=>{const vai=(x,y)=>{const gx=Math.floor(x/32),gy=Math.floor(y/32);if((p.gx!==gx||p.gy!==gy)&&/* no meio de um passo também: a alma anda, e ele tem de virar */!(p.samLock>worldTime)){auto=false;walkGoal=center(gx,gy);if(!path.length||worldTime>(window.__rota||0)){window.__rota=worldTime+.45;path=pathfind(p,walkGoal,0,true)}}else if(p.gx===gx&&p.gy===gy){path=[];walkGoal=null}}
    window.__ia=setInterval(()=>{const {M,ovos}=RPMecanicas.estado(),b=Salas.boss();if(!M?.k||p.dead||!b)return;const y0=b.home.gy*32-24*32,l=M.o||[]
     if(M.k==='ovos'){const v=[...ovos.values()].filter(m=>!m.dead).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p));const m=v[i%Math.max(1,v.length)]||v[0];if(m&&(target!==m||!auto))pick(m,true)}
     else if(M.k==='almas'){const a=l.filter(e=>e.a===undefined&&!RPMecanicas.estado().toques.has(e.i)).map(e=>[e,e.x-e.s*Math.max(0,RPWorld.relogio()-e.t)*RPMecanicas.CFG.w_rider.passo/1000]).sort((u,v)=>u[0].t-v[0].t);const lado=n>1?a.filter(([e])=>(e.s>0)===(i%2===0)):[],q=lado.length?lado:a,e=q[(i>>1)%Math.max(1,q.length)];/* cada um cuida de um lado da sala */if(e)vai(e[1],e[0].y+y0)}
     else if(M.k==='touro'){const c=l.filter(e=>!e.a).sort((u,v)=>Math.abs(u.x-p.x)-Math.abs(v.x-p.x))[0];if(M.alvo===RPWorld.eu()&&c&&!M.pausa){const s=Math.sign(c.x-M.b[0])||1;vai(c.x+s*64,c.y+y0)}else if(!M.pausa)vai(M.b[0]+(i%2?40:-40),(i%2?22:26)*32+16+y0)}
     else if(M.k==='gorgona'){if(l[i])vai(l[i].x,l[i].y+y0);else if(M.fim-RPWorld.relogio()<1500&&!RPMecanicas.deCostas()){auto=false;p.flip=b.x>p.x}}
     else if(M.k==='coroa'){const c=(M.marca||[]).indexOf(RPWorld.eu()),v=l.filter(e=>!e.c);if(c>=0&&v.length){const e=v[c%v.length];vai(e.x,e.y+y0)}}
     else if(M.k==='meteoro')vai(l[0].x+[0,32,-32,0,32][i],l[0].y+y0+[0,0,0,32,-32][i])
     else if(l[i])vai(l[i].x,l[i].y+y0)},120)}
module.exports={robo}
