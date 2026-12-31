// @include sprites-base.js
const $=s=>document.getElementById(s),cv=$('game'),ctx=cv.getContext('2d');
// Keep all game and input coordinates in world pixels. The backing store has
// two samples per axis so small facial features survive downscaling.
const gameSurface=$('game');
// Gráficos: "alta" usa 2 amostras por eixo (rostos nítidos); "leve" usa 1 (4 vezes menos pixels por quadro e o
// cenário repintado com metade da frequência). No celular o padrão é leve. Escolha em Interface → Gráficos.
let RP_Q=(()=>{try{const v=localStorage.getItem('rp-graficos');if(v==='alta')return 2;if(v==='leve')return 1}catch{}return matchMedia('(pointer:coarse)').matches?1:2})();
const viewport={
 get width(){return gameSurface.width/RP_Q},set width(w){gameSurface.width=RP_Q*w},
 get height(){return gameSurface.height/RP_Q},set height(h){gameSurface.height=RP_Q*h}
};
viewport.width=gameSurface.width;
viewport.height=gameSurface.height;
function rpQualidade(){gameSurface.style.setProperty('image-rendering',RP_Q===1?'pixelated':'auto','important');window.rpCenaIntervalo=RP_Q===1?.13:.065}
rpQualidade();
window.rpGraficos=v=>{const w=viewport.width,h=viewport.height;RP_Q=v==='leve'?1:2;try{localStorage.setItem('rp-graficos',v)}catch{}viewport.width=w;viewport.height=h;ctx.imageSmoothingEnabled=false;rpQualidade()};
window.rpGraficosAtual=()=>RP_Q===1?'leve':'alta';
function cameraTransform(a,b,c,d,e,f){ctx.setTransform(RP_Q*a,RP_Q*b,RP_Q*c,RP_Q*d,RP_Q*e,RP_Q*f)}
// Tracked landmarks in the original sheets. Anchor the sampling grid to
// the head while retaining the artist's vertical and horizontal movement.
const headTracks={"knight":{"walk":[[60,57],[60,58],[60,56],[60,56],[60,57],[60,58],[60,56],[60,56]],"idle":[[58,57],[58,57],[58,58],[58,59],[58,60],[58,60],[58,60],[58,60],[58,60],[58,59],[58,58],[58,57],[58,57],[58,57]]},"mage":{"walk":[[61,32],[61,33],[61,32],[61,33]],"idle":[[61,32],[61,33],[61,34],[61,34],[61,34],[61,33]]},"pyro":{"walk":[[31,25],[31,26],[31,27],[31,26],[31,25],[31,26],[31,27],[31,26]],"idle":[[32,27],[32,26],[32,25],[32,24],[32,24],[32,24],[32,24],[32,25],[32,26],[32,27],[32,27],[32,27]]},"skel":{"walk":[[66,58],[66,59],[66,60],[66,58],[66,59],[66,60]],"idle":[[65,60],[65,61],[65,61],[65,62],[65,62],[65,61]]},"viking":{"walk":[[55,34],[55,33],[56,31],[56,32],[55,34],[55,33],[56,31],[56,32]],"idle":[[53,34],[53,34],[53,34],[53,34],[53,35],[53,36],[53,37],[53,37],[53,37],[53,37],[53,36],[53,35],[53,34]]},"dwarf":{"walk":[[57,43],[57,42],[57,41],[57,42],[57,43],[57,42],[57,41],[57,42]],"idle":[[59,44],[59,44],[59,44],[59,43],[59,42],[59,42],[59,42],[59,43],[59,44],[59,45]]},"huge":{"walk":[[139,93],[140,94],[140,93],[140,94],[140,94],[139,94],[139,93],[139,93]],"idle":[[138,88],[138,88],[138,89],[138,89],[138,89],[138,89],[138,89],[138,88]]}};
function paintActor(c,im,a,id,state,frame){
 const an=a.anims[state], [hx,hy]=headTracks[id][state][frame];
 const z=Math.round(a.scale*128)/128;
 const x=Math.round((hx-a.w/2)*z*2)/2;
 const y=Math.round((hy-a.foot)*z*2)/2;
 c.drawImage(im,frame*a.w,0,a.w,an.h,x-hx*z,y-hy*z,a.w*z,an.h*z);
}

ctx.imageSmoothingEnabled=false;
const WORLD={cols:64,rows:448,start:[32,24],blocked:Array.from({length:448},()=>Array(64).fill(1))};
const W=WORLD.cols*32,H=WORLD.rows*32;
// A smaller native-pixel viewport gives a ~1.79x zoom without softening sprite art.
const camera={x:0,y:0,drawX:0,drawY:0};
// Escala de cada herói para todos ficarem do tamanho do Monge (1.3, o mesmo pixel dele, em quem vem da Mattz Art), e a altura da barra
// de vida de quem usa chapéu, chifres ou auréola. Medidas em docs/PADRAO-RUPTERYA.md.
const RP_ESCALA={glad:1.3,glow:1.3,bright:1.3,viking:1.3,mage:1,skel:.7,pyro:1,clerig:1.3};
const barraHeroi=(id,look)=>id==='mage'?look==='skel'?54:58:id==='viking'?53:id==='clerig'?59:47;
function updateCamera(){}
const TILE=32,COLS=W/TILE,ROWS=H/TILE,DIAGONAL_DELAY=1.5;
const DIRS=[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]];
const cell=(x,y)=>({gx:Math.floor(x/TILE),gy:Math.floor(y/TILE)});
const center=(gx,gy)=>({gx,gy,x:gx*TILE+TILE/2,y:gy*TILE+TILE/2});
const atCell=o=>Number.isInteger(o.gx)?{gx:o.gx,gy:o.gy}:cell(o.x,o.y);
const same=(a,b)=>a.gx===b.gx&&a.gy===b.gy;
const tileMap=WORLD.blocked.map(row=>row.map(v=>v?'wall':'floor'));
const tileAt=(gx,gy)=>tileMap[gy]?.[gx]||'void';
const walkable=(gx,gy)=>tileAt(gx,gy)==='floor';
const terrainStep=(gx,gy,dx,dy)=>walkable(gx+dx,gy+dy);
const START=WORLD.start;
let currentZone='',mapOpen=false;
function zoneName(){return 'Praça Central'}
function inView(x,y,w,h){return x+w>=camera.drawX&&x<=camera.drawX+viewport.width&&y+h>=camera.drawY&&y<=camera.drawY+viewport.height}
async function loadWorld(){await Promise.all([placaPronta,OL.ready]);Frontier.paint()}
const classes=[
{id:'glad',name:'Knight',role:'Tanque · Dano físico (corte)',hp:150,mp:75,dmg:22,range:43,speed:105,rate:.72,q:'Corte feroz',e:'Guarda',r:'Fúria',desc:'Espada e escudo. Equilíbrio entre resistência e dano.',type:'melee'},
{id:'cent',name:'Centurião',role:'Tanque · Dano físico (impacto)',hp:205,mp:70,dmg:18,range:43,speed:90,rate:.82,q:'Golpe de escudo',e:'Muralha',r:'Legião',desc:'Defesa elevada, golpes de controle e proteção.',type:'tank'},
{id:'arch',name:'Arqueiro',role:'Dano físico à distância (perfuração)',hp:108,mp:105,dmg:17,range:185,speed:118,rate:.7,q:'Flecha caçadora',e:'Marca do caçador',r:'Tiro em arco',desc:'Combate à distância. Use a mobilidade para evitar cercos.',type:'ranged'},
{id:'viking',name:'Viking',role:'Dano físico em área (impacto)',hp:170,mp:65,dmg:30,range:49,speed:94,rate:1.02,q:'Impacto',e:'Ímpeto',r:'Terremoto',desc:'Guerreiro do norte. Usa o machado para atingir vários inimigos de uma vez.',type:'aoe'},


{id:'sam',name:'Samurai',role:'Dano físico · Assassino (corte)',hp:120,mp:85,dmg:25,range:46,speed:132,rate:.61,q:'Iaijutsu duplo',e:'Corrida veloz',r:'Ruptura da terra',desc:'Dois cortes rápidos, corrida de três SQMs e uma lâmina que rasga o chão.',type:'melee'}];
let imgs={},ready=false,p,monsters=[],particles=[],shots=[],floaters=[],keys={},target=null,auto=false,path=[],clickMark=null,uid=0,last=0,worldTime=0,noticeT=0,selected=0,paused=false,uiClock=0;const bg=document.createElement('canvas');bg.width=2048;bg.height=1536;const g=bg.getContext('2d');g.imageSmoothingEnabled=false;
function rand(seed){return function(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}const rr=rand(1701);
function ellipse(c,x,y,rx,ry,fill,stroke,sw=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=sw;c.strokeStyle=stroke;c.stroke()}}
function poly(c,pts,fill,stroke){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}}
function ring(c,x,y,rx,ry,th,cols,n=72,off=0){for(let i=0;i<n;i++){let a=(i/n)*Math.PI*2+off,b=((i+1)/n)*Math.PI*2+off,pt=(R,S,t)=>[x+Math.cos(t)*R,y+Math.sin(t)*S];poly(c,[pt(rx,ry,a),pt(rx,ry,b),pt(rx-th,ry-th*.67,b),pt(rx-th,ry-th*.67,a)],cols[i%cols.length],'#272d2a')}}
function stone(c,x,y,w,h,col='#72776b'){c.fillStyle='#373e36';c.fillRect(x,y,w,h);c.fillStyle=col;c.fillRect(x+1,y+1,w-2,h-2);c.fillStyle='#a1a294';c.fillRect(x+2,y+1,w-4,1);c.fillStyle='#4b5149';c.fillRect(x+1,y+h-3,w-2,2)}
function drawWorld(){if(p)Frontier.paintHunt(Frontier.huntAt(p))}
function valid(x,y){let t=cell(x,y);return walkable(t.gx,t.gy)}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function tileDistance(a,b){let u=atCell(a),v=atCell(b);return Math.max(Math.abs(u.gx-v.gx),Math.abs(u.gy-v.gy))}
function rangeSQM(c){return ['arch','mage','pyro','clerig'].includes(c.id)?3:1}
// Monstro também não pisa na casa dos outros jogadores (luta-junta.js). Herói passa pelo outro, como sempre.
function occupied(gx,gy,self){if(window.RPVarkhun?.barra(gy,self))return true;const em=o=>o&&o!==self&&!o.dead&&!(self===p&&o.id==='cat')&&!o.cfg?.bichoVk&&((o.gx===gx&&o.gy===gy)||(o.step&&o.step.fgx===gx&&o.step.fgy===gy));return !!em(p)||monsters.some(em)||self!==p&&!!window.RPLuta?.vizinhos().some(em)}
// `sobe`: quantas linhas acima de onde nasce o bicho pode ir. É do chefe alto que, na linha do fundo, ficaria com o rosto atrás da barra de vida.
function canStep(o,gx,gy,dx,dy){return !!(dx||dy)&&!(o!==p&&Frontier.porta(gx+dx,gy+dy))&&terrainStep(gx,gy,dx,dy)&&!(o.cfg?.sobe!=null&&o.home&&gy+dy<o.home.gy-o.cfg.sobe)&&!occupied(gx+dx,gy+dy,o)}
function place(o,gx,gy){Object.assign(o,center(gx,gy));o.step=null;o.moving=false}
function settle(o){if(o.step)place(o,o.gx,o.gy)}
function nearestFree(o,wanted){let t=atCell(wanted),best=null,dist=Infinity;if(walkable(t.gx,t.gy)&&!occupied(t.gx,t.gy,o))return center(t.gx,t.gy);const hz=Frontier.huntAt(t);for(let y=hz?.base||0;y<(hz?hz.base+48:ROWS);y++)for(let x=0;x<(hz?64:COLS);x++)if(walkable(x,y)&&!occupied(x,y,o)){let d=(x-t.gx)**2+(y-t.gy)**2;if(d<dist){best=center(x,y);dist=d}}return best}
function face(o,dx,dy){if(Math.hypot(dx,dy)>1)o.facing=dir8(dx,dy);if(Math.abs(dx)>1)o.flip=dx<0;if(RAW[o.id].four&&Math.hypot(dx,dy)>1)o.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):(dy<0?3:0)}
// O passo do chefe que acelera: o Algoz, conforme a vida dele cai (`acelera`), e o Açougueiro, com a serra ligada (`motorAte`).
const ligeiro=m=>m.cfg.speed*(m.cfg.acelera?1+m.cfg.acelera*(1-clamp(m.hp/m.maxhp,0,1)):1)*(m.motorAte>worldTime?1.6:1);
function startStep(o,dx,dy,speed){dx=Math.sign(dx);dy=Math.sign(dy);if(o.step||o.dead||!canStep(o,o.gx,o.gy,dx,dy))return false;
 if(o===p)speed=Armory.stars.speed(speed);
 let from={x:o.x,y:o.y},fgx=o.gx,fgy=o.gy,to=center(o.gx+dx,o.gy+dy);face(o,dx*32,dy*32);o.gx=to.gx;o.gy=to.gy;
 o.step={fx:from.x,fy:from.y,fgx,fgy,tx:to.x,ty:to.y,elapsed:0,duration:TILE/speed*(dx&&dy?DIAGONAL_DELAY:1)};o.moving=true;if(o===p)soltaPose(o);
 // Monstro que já bateu recolhe a arma ao sair do lugar: ninguém anda com a pose do golpe.
 else if(o.bateu>worldTime-1&&!o.bite&&!o.wind&&o.actionEnd>worldTime&&/^attack/.test(o.action||''))o.actionEnd=worldTime;
 return true
}
function advance(o,dt){if(!o||o.dead||!o.step){if(o)o.moving=false;return}let q=o.step;q.elapsed+=dt;let t=clamp(q.elapsed/q.duration,0,1);o.x=q.fx+(q.tx-q.fx)*t;o.y=q.fy+(q.ty-q.fy)*t;o.moving=true;if(t>=1){if(o===p)window.RPSom?.step(o);else window.RPSom?.combat?.stepMob(o);place(o,o.gx,o.gy)}}
// Grid A*: every edge is an adjacent SQM; no pixel-space shortcuts.
function pathfind(o,b,range=0,closest=false){const dest=atCell(b),start=atCell(o),idx=(x,y)=>y*COLS+x,xy=i=>center(i%COLS,Math.floor(i/COLS)),goal=i=>tileDistance(xy(i),dest)<=range;
 let si=idx(start.gx,start.gy),open=[si],score=new Map([[si,0]]),prev=new Map(),closed=new Set(),best=si,bestH=Infinity;
 const heuristic=i=>{let t=xy(i),dx=Math.max(0,Math.abs(t.gx-dest.gx)-range),dy=Math.max(0,Math.abs(t.gy-dest.gy)-range);return Math.max(dx,dy)+(DIAGONAL_DELAY-1)*Math.min(dx,dy)};
 function result(i){let out=[];while(i!==si){out.unshift(xy(i));i=prev.get(i)}return out}
 while(open.length){if(o!==p&&closed.size>420)break;let bi=0;for(let k=1;k<open.length;k++)if(score.get(open[k])+heuristic(open[k])<score.get(open[bi])+heuristic(open[bi]))bi=k;let cur=open.splice(bi,1)[0],t=xy(cur),h=heuristic(cur);
  if(h<bestH||(h===bestH&&score.get(cur)<score.get(best))){bestH=h;best=cur}
  if(goal(cur))return result(cur);closed.add(cur);
  for(let [dx,dy] of DIRS){if(!canStep(o,t.gx,t.gy,dx,dy))continue;
  if(o===p&&Frontier.desvia(t.gx+dx,t.gy+dy,start,range?null:dest))continue;let ni=idx(t.gx+dx,t.gy+dy);if(closed.has(ni))continue;let cost=score.get(cur)+(dx&&dy?DIAGONAL_DELAY:1);if(cost<(score.get(ni)??Infinity)){score.set(ni,cost);prev.set(ni,cur);if(!open.includes(ni))open.push(ni)}}
 }return closest?result(best):[]
}
function follow(o,pts,speed){if(o.step)return true;while(pts.length&&same(o,pts[0]))pts.shift();if(!pts.length)return false;let t=pts[0],dx=t.gx-o.gx,dy=t.gy-o.gy;if(Math.abs(dx)>1||Math.abs(dy)>1||!startStep(o,dx,dy,speed))return false;pts.shift();return true}
let pendingDir=null,walkGoal=null;
function directionInput(){let dx=(keys.d||keys.arrowright||keys.numpad6?1:0)-(keys.a||keys.arrowleft||keys.numpad4?1:0),dy=(keys.s||keys.arrowdown||keys.numpad2?1:0)-(keys.w||keys.arrowup||keys.numpad8?1:0);if(keys.numpad7){dx=-1;dy=-1}if(keys.numpad9){dx=1;dy=-1}if(keys.numpad1){dx=-1;dy=1}if(keys.numpad3){dx=1;dy=1}return {dx,dy}}
function dash(o,dx,dy,steps){settle(o);dx=Math.sign(dx);dy=Math.sign(dy);for(let i=0;i<steps;i++){if(!canStep(o,o.gx,o.gy,dx,dy))break;place(o,o.gx+dx,o.gy+dy)}path=[];auto=false;pendingDir=null}
// Salto: até `steps` casas em linha, por cima de quem estiver no caminho (o terreno precisa deixar passar), caindo na casa livre mais distante.
// O herói não troca de lugar de uma vez: é um passo longo e rápido, então câmera, nome, barra e contorno acompanham o voo.
function salto(o,dx,dy,steps,dur){settle(o);dx=Math.sign(dx);dy=Math.sign(dy);let gx=o.gx,gy=o.gy,fim=null;
 for(let i=0;i<steps&&(dx||dy);i++){if(!terrainStep(gx,gy,dx,dy))break;gx+=dx;gy+=dy;if(!occupied(gx,gy,o))fim=center(gx,gy)}
 path=[];auto=false;pendingDir=null;if(!fim)return false;
 o.step={fx:o.x,fy:o.y,fgx:o.gx,fgy:o.gy,tx:fim.x,ty:fim.y,elapsed:0,duration:dur,salto:true};o.gx=fim.gx;o.gy=fim.gy;o.moving=true;return true
}

function sprite(c,o,now){if(o.samFreeze&&worldTime<o.samFreeze.until)now=o.samFreeze.at;let a=RAW[o.id],state=o.dead?'death':o.action&&now<o.actionEnd?o.action:o.moving?(o.id==='sam'&&(o.samDash||o.ghost)?'run':'walk'):'idle';let an=a.anims[state]||a.anims.idle,im=imgs[o.id][state]||imgs[o.id].idle,action=state==='attack'||state==='attack2'||state==='hurt'||state==='death'||state==='jump',dur=state==='death'?.85:state==='hurt'?.24:state==='jump'?.4:o.actionDur||.46, t=action?(now-(o.actionStart??now)):now+(o.phase||0),frame=action?clamp(Math.floor(t/dur*an.n),0,an.n-1):Math.floor(t*(state==='run'?22:state==='walk'?11:6))%an.n;window.RPSom?.combat?.wing(o,state,frame);let scale=a.scale??(o.id==='liz'?2/3:1),sw=a.w*scale,sh=an.h*scale;let row=a.four?(o.dir??0):0,flip=!a.four&&o.flip;c.save();c.translate(Math.round(o.x),Math.round(o.y));if(flip)c.scale(-1,1);if(o.dead&&!a.anims.death)c.globalAlpha=.35;if(headTracks[o.id]?.[state]?.[frame])paintActor(c,im,a,o.id,state,frame);else c.drawImage(im,frame*a.w,row*an.h,a.w,an.h,Math.round(-sw/2),Math.round(-a.foot*scale),Math.round(sw),Math.round(sh));c.restore()}
function action(o,state,dur){if(state==="death"){o.corAte=0;o.sequencia=0;o.fullMotion=o.fullAttack=null;o.fullBless=0}o.poseCleriga=null;o.action=state;o.actionStart=worldTime;o.actionEnd=worldTime+dur;o.actionDur=dur}
function log(txt,cls=''){let el=document.createElement('div');el.className=cls;el.textContent=txt;$('log').prepend(el);while($('log').children.length>25)$('log').lastChild.remove()}
function notify(t){$('notice').textContent=t;$('notice').classList.add('show');noticeT=worldTime+2.1}
function selectClass(i,announce=true){portalLock=0;clearSam();selected=i;let c=classes[i];p={id:c.id,c,...center(...START),step:null,hp:c.hp,maxhp:c.hp,mp:c.mp,maxmp:c.mp,level:1,xp:0,gold:0,kills:0,pots:5,flip:false,dir:3,phase:0,cd:{q:0,e:0,r:0},nextAtk:0,guard:0,boost:0,dead:false,actionEnd:0,moving:false};updateCamera(0,true);target=null;auto=false;path=[];pendingDir=null;clickMark=null;monsters=[];shots=[];particles=[];floaters=[];spawnAll();$('death').classList.remove('show');document.querySelectorAll('.class').forEach((el,j)=>el.classList.toggle('active',j===i));$('role').textContent=c.role;$('className').textContent=c.name;$('classDesc').textContent=c.desc;$('statHp').textContent=c.hp;$('statDmg').textContent=c.dmg;$('statRange').textContent=rangeSQM(c)+' SQM';$('statSpeed').textContent=(c.speed/TILE).toFixed(1)+' SQM/s';$('log').innerHTML='';log('Chegou na cidade como '+c.name+'.','good');if(announce)notify(c.name+' pronto para lutar');createSkills();updateUI()}

// Bichos iniciais (arte em arte/bichos, só ataque básico). bar = altura do nome sobre o sprite.
const MOB_TYPES={w_rat:{name:'Ratazana',level:2,hp:70,xp:40,gold:7,dmg:9,speed:80,range:1,bar:30},w_rat_gigante:{name:'Ratazana Gigante',level:7,hp:150,xp:99,gold:18,dmg:21,speed:84,range:1,bar:36},
 w_slime:{name:'Slime',level:12,hp:280,xp:160,gold:28,dmg:30,speed:56,range:1,bar:28},w_slime_azul:{name:'Slime Azul',level:20,hp:480,xp:250,gold:44,dmg:46,speed:60,range:1,bar:31},
 liz:{name:'Lizardman',hp:73,xp:44,gold:8,dmg:11,speed:66,range:1},kob:{name:'Kobold Warrior',hp:163,xp:110,gold:20,dmg:24,speed:72,range:1},// Os três demônios são a hunt do sul do Hades: Pequeno 150, Voador 165 e de Sangue 178.
 fly:{name:'Demônio Voador',hp:3594,xp:1837,gold:334,dmg:362,speed:96,range:3},tiny:{name:'Demônio Pequeno',hp:3264,xp:1672,gold:304,dmg:330,speed:100,range:1},blood:{name:'Monstro de Sangue',hp:3880,xp:1980,gold:360,dmg:390,speed:92,range:1},cat:{name:'Gato',hp:1,xp:0,gold:0,dmg:0,speed:54,range:0,passive:true},
 // Vorgath na visão lateral (pacote GandalfHardcore Hell): as mesmas faixas de força dos monstros antigos do andar (132 a 178).
 inf_condenado:{name:'Condenado',hp:2868,xp:1474,gold:268,dmg:291,speed:92,range:1,bar:52},inf_diabrete:{name:'Diabrete Rubro',hp:3154,xp:1617,gold:294,dmg:319,speed:106,range:5,bar:52},inf_cranio:{name:'Crânio Ardente',hp:3264,xp:1672,gold:304,dmg:330,speed:100,range:4,bar:60},
 inf_olho:{name:'Olho do Abismo',hp:3440,xp:1760,gold:320,dmg:347,speed:100,range:5,bar:52},inf_ardente:{name:'Condenado em Chamas',hp:3594,xp:1837,gold:334,dmg:362,speed:96,range:1,bar:54},inf_anciao:{name:'Ancião do Abismo',hp:3880,xp:1980,gold:360,dmg:390,speed:92,range:4,bar:62},
 // Profundezas de Vorgath (182 a 220) e Plague (120 a 148), pedido do dono de 25/12/2026. Tudo o que é do inferno bate com fogo; a Praga, com
 // veneno. estoura: o que acontece quando ele morre (efeitos-feras.js → morre): seg até estourar, raio em casas e quanto do golpe dele tira.
 pg_mosca:{name:'Moscas da Praga',hp:2604,xp:1342,gold:244,dmg:265,speed:112,range:1,bar:52},
 pg_inchado:{name:'Zumbi Inchado',hp:2780,xp:1430,gold:260,dmg:282,speed:70,range:3,bar:50,estoura:{seg:.95,raio:1.45,dano:.8,tom:'poison',fx:'cai-acido'}},
 pg_varejeira:{name:'Varejeira Gigante',hp:3000,xp:1540,gold:280,dmg:304,speed:106,range:1,bar:61},
 pg_putrido:{name:'Zumbi Pútrido',hp:3220,xp:1650,gold:300,dmg:325,speed:74,range:3,bar:50,estoura:{seg:.95,raio:1.45,dano:.95,tom:'poison',fx:'cai-acido'}},
 inf_cabeca:{name:'Cabeça Alada',hp:3968,xp:2024,gold:368,dmg:398,speed:104,range:4,bar:56},
 inf_retorcido:{name:'Retorcido',hp:4056,xp:2068,gold:376,dmg:407,speed:96,range:1,bar:51},
 inf_vela:{name:'Crânio de Vela',hp:4144,xp:2112,gold:384,dmg:416,speed:92,range:5,bar:76},
 inf_azul:{name:'Condenado da Chama Azul',hp:4232,xp:2156,gold:392,dmg:424,speed:102,range:1,bar:54},
 inf_cranio_azul:{name:'Crânio de Chama Azul',hp:4320,xp:2200,gold:400,dmg:433,speed:106,range:4,bar:60},
 inf_arvore:{name:'Árvore dos Condenados',hp:4430,xp:2255,gold:410,dmg:443,speed:58,range:5,bar:63},
 inf_mina:{name:'Mina de Crânios',hp:4518,xp:2299,gold:418,dmg:452,speed:88,range:1,bar:53,estoura:{seg:.9,raio:2.05,dano:1,tom:'fire',fx:'de-explosao'}},
 inf_krampus:{name:'Krampus',hp:4650,xp:2365,gold:430,dmg:465,speed:94,range:4,bar:74},
 inf_caldeirao:{name:'Diabo do Caldeirão',hp:4804,xp:2442,gold:444,dmg:480,speed:66,range:5,bar:114}};
const portalImg=new Image(); portalImg.src="data:image/webp;base64,UklGRowLAABXRUJQVlA4TIALAAAvn8IfEF+gKJKk5nLgmwxQeEAK3pHAFzGKIklqLmde4AMtmEePokZSGKqAagBB+P8eSuY/AEjdtdAY4uawf9Zeb93w/Ki6++E8oChI24Bp/QvfURARE0BTK4BgXHJDciw3ANs2YPQC0uOvNOiwbNHoVV9GAkGbaRgj+i/BbSRHkmJ3zxsCVZmdVWse4EcC3jyWbdtqQ7rDBDIyjfQARv3M6YkITnuunw6MwYDWj5c1gzSyFdOcXSgzpyGDvaOorLk+rgZE9B+CJMltm3HOLYOCQDg8oHn9ApjpxZzw0Qsc7gbDFy9+6DeXwb540VwJNtC7pQnYQW8Kts/bH4Ct825cHxkYE8Z5sXm/koBx7V+3zQtCDgE+/HUdgGnerUzAuIBFmXDNq8C89GN55+0JGEsFl2neocFLBcs2rwKrYHM98wI7A1mY65kXp4rUkzOEuJ55N1OBsUJwuJ55RRmJJ2ds9bdtXgleMWf1XfP2B5NIaPW+efNJBNzqnfMqMHcmavUicMw7kOQ8RSnMdcuLrkY7dYgTQXPLi/krarQLT85bBM0t72EOBkMd4kTQbPEWHD30IU4EzRZvxdFDHuJEcLnmnYiZySCybPEWHj1OP1iILFu8wFOP0w8WIsszrwT/cCGyTPNK8I8WIss37+cIfr0Q6QT45g2H49cLkZ07jPMecBxEXnGd8x5wOoicfjXPO5ANIiea5m3TvHWa16d57f99PDbu9ULk1I6h2lvbLG+us7zRZ3nVZnlv8r968SDjw8+H8L3YW2qb5LXf6iSvRp/kFbVJ3nbTF97H4DzD0b3d5HA+Uuz1Um9zvGalzvGSWpnjbSI2ydtIX3ifg5OMR3dPf6fzyESp11KpNMUrIZc6xXujGFe49zgcNsVb2w0xHg0cxXXfO9F5BFel18zKRjO8JNqb4W030g+f4m1N1GZ4S23tZ8R4NFDUcuShX8/iX6vSq3FogpeIYvZtgrftZZ/grVsv2gSvl9IaxRfe1+DIjZbz0BlRSr3CMe7hva0Xcn7gvdtezAXvrXXbehnvNffSbmQQb8cOc980mo1tSqmXiLRXCe5tPVH7rcK9dczw3rLWuudwr2XP3q5iGO/gh+X3Pe2t2+eI9R7SXK6C9Q49b71yhXtr7UnMFe4tZa072OHeaMn9cV1QbfC+XxgLlr0K1vuiVK4K9Y61Xi4E9b6IY77CvV582+5iBe6N0dzrdcmodjP65yHtXcWQ3mMSrYf0HqMhpPdVZBnvze6l1sUqfjyi5dJzVOL9hyJd3Mtw760NXRTubeN04QL3lvpoVXpwr+fedckr3Ksacq40ITrkE8bj2XP+mJNlj/hKfVQ2x5d65X3JlwmpfaxkkAAd2rsseG9rrYM/Md67tXbtXQzuda/1SvkTwb1mnotbxntFVaMvmH5M5OF4OYQy7zBdWFgc7t1qu5JlNbg3+1pW+jgvcK9Z8nyJKnCvSC8tmPE4Bw0ZjpY0LuMSBa3M29pdlnCOF7i3lsf1EoKc4d6cvbhEMrjXYkgfpBrhXhLWGCQKwksnt5gTUTQTtl/PiLKuQu+j0qIaCe8tdb0oywRv9rx7De9VDZGUJ3iJNKqwQrx7GNngw37ijZYQRMfzuVJvT1R4wXvL6kGJJngt5TOznPFeVQ2kYnhvIxFVihAvvQeR6+eP05UWZZF83P+u89YeCxne+1tKosQTvDEYC+uC9wpHJdYz3tvuJMwE8xJ4575VEiWWF/vtdd61XohYDO/NdiYVneBVDarCE7xEovtLeO+jMhELzEvg/tL3t/ouQhT9eDzUedN6ViLNeG8MzKwywSusxCKG917fRXoL3lvXHjGhvOJdsm8lkZDEy+9hP9R5LQUhUcd7oyoTa8F7RZiINOO910/UE8N7i/eEFpRXvEv2zY2JVOlwPBR6w+CNjveqCpPEiveSEpGo471VeQcb3uuO9Yor8DcLw/jLr7QfKr08eOWC9xILkX5UvHfd01zwXo9MxDHjvfZpLxreG3mYn8b1SO16DF4VvPcitHcdvPjiR8V7PTCRWsF7jZlIYsZ7lYjocDtfGxm8rHjvJx28hPf+ojxcn/DepL2YJ3iNaJhHEV4k+/vwkPHeT4NXFe9NQyKQy/nXxr/ivYGpV2Z4hxxSQ9J/hUhjKnhv2L0aIt6bhpsJ1QmXk/foOuf7Qx/3De+VwbsWSB2QPxlWr17x3rB7zQzv/TRcnaLivWciIRaa4NXde294r+zeb7VC2jTEnAITs9cN7+XujcnzBK+QxGAR71VhEVbBe4W7l+g2YzyY6f7cQDF45yYVYSq1wb2fuHuzrwXuDcwk2VLGe4VZomqEeykQayQWuHdRUSbaIOPP1cTnt7dPrKJ0fxHKvMNJvNdaJ3iJybM73EtCvFiIBvcuZ1I1VT160eNxJYh3EnjcTwzKGun+3CNunVdY+VK3De4VEWb36nDv5Sz8nj9lg3sTi+7jr/jvq6qafCNCeHsEn8abXTWhZzscD3XecyA9U93wXgpRz6U8CtybOPK7J89w7ydWThYsgr1D0SIzQbyDwIf9RCEzJWrj/nelN1A8032b4D1bPNftUfFetp67471RP9ws2AzvYqZKGO/nucGH/cQgyZTpNux/l3rPiwW6t4b3ajbaw3sXO9/L6o73fsT395zM8N4UUwpBBeQFgTv3j1P42HsxP6HOy9mCPFvDe8XPfN0eG96betu6FrzXjVZPySZczrOnGFRB3rHBh/3Es7+KPgC4zPvhFrSH9757YGozvG50b3WteG+ye3VPNsFL724hKso7EO8TuezxEH8aVZX3fgjvfU87d4Z3Nb63R614bwr3rbhnvNdoXXOwiPKGLfC9V1OKyjJG4BLvGD+fN7x3taC3Htp77FHx3qT3rbo73mtU/+tmhvPSPDLk6bjO7gFc4D1ERAT2Do0v4L2/GD9be1Sw99jqjvcG2h6ezIDew/nbt71waKDQ27lBenjvmnUI702BqbfhvfvVaVurY72H1pKS4b33oXCIquyqyaOnPbx3TXvPhvcmHZrhlec+3Re8V/sLq6eM8CLJs67JLJxOFKqy596/EtME72qqRM8J3qT7C22C95M+W611glepPdwd4m1I42b7+uTkaKq8j2KmjPa+eDWhvD+K+qMZ3sDPttUZXu4VB3k70uRxWgJCUOJ9rGYR582D8/64KV6lZ5vj5X16gnnzb47/D2GCM1HhfbgZ0Jtmjjcp0xyvUmtzvNzaA+cdEDn1Tq/+AwriKaTA+/A0ydub5O1N8gZ6TvJSa0jvQMiJ/9w673AAxFPeAb/2PqtP8tbVJnlX00leU5rkPXPDeelL5YeVfpM/h7npxfsB/Peu195vdZa3rrO8yWZ5g87yKuO8mH3Ie/qXQz8hNsJ6731M89Zp3jTNG6Z5FefFPBH33y/+19E47sFwGeXFFPnn99e95q4deOY9deNf4p5MmOTthxjzcqrfH3PoVodmEpO8dPUtEsCQ/9ISZQaHvAhXNJyOtNWDuStWli/ebBbBZnEGst6Uci9fvMksEnaAvE+cojfdxA2bYVnkxclp+vo+8fhAwptXnyDLIG8P4D6y+0TVm+5YTMCR++MNlRTqCAhRvemOxcRcg7wEPgmdnqN60x2L6Tpcf7wIvb4PAeZTSOhNspiuzfXFm4Jp2QNgdymqIN2buNWj+eJ9AEYAh6vE2N1v5sZicsb7bgfEBefeRJXFxeSL9xG4izlPLXg216H54n0GjmPJBogFT+c6h7zP7mICYJ2ErcBcd7wvehSd5+J9IlSrd8n7eM4T94mIrd4XbwWYonoTt3qXvC/mvJX2Jme8VTtgZWOyS95Xc95KxmSXvO/mvNDquTe55H05582fakx2x1vTo5JW74u3GKxavS/ecnBs9b54fwOYW70v3t8Bpt7ki/e3gA/XF+/vAW+uld4GNF+8Vr80";
let portalLock=0;
function portalAt(x,y){return Frontier.gate(x,y)}
function checkPortal(){Frontier.cross()}
function regionOf(o){return o.gx>=88?'cursed':'jianghu'}let mesmoTrecho=()=>true;
function mobLOS(m,o){if(m.cfg.range<=1)return true;const dx=o.gx-m.gx,dy=o.gy-m.gy,n=Math.max(Math.abs(dx),Math.abs(dy));for(let i=1;i<=n;i++)if(!walkable(m.gx+Math.round(dx*i/n),m.gy+Math.round(dy*i/n)))return false;return true}

Object.assign(MOB_TYPES,{"lance":{"name":"Lanceiro","hp":115,"xp":77,"gold":14,"dmg":18,"speed":72,"range":2},"hammer":{"name":"Berserker","hp":273,"xp":176,"gold":32,"dmg":37,"speed":69,"range":1},"pal":{"name":"Amazon","hp":197,"xp":132,"gold":24,"dmg":29,"speed":76,"range":1}});
function spawnAll(){Frontier.populateHunts()}
// Respawn: 30 s para todo monstro de hunt (o servidor usa o mesmo tempo em servidor/respawn-30.sql).
const RESPAWN=30;function respawnEm(m){return RESPAWN}
// Acabou o tempo, o monstro nasce, mesmo com gente perto (ciclo do Tibia).
function renasce(m){resetMob(m)}
function resetMob(m){m.warned=false;Elites.local(m);RPBestiary.clean(m);m.fullAttack=m.fullMotion=null;m.fullDash=0;m.taunter=null;m.tauntUntil=0;m.bite=null;m.stun=0;let h=nearestFree(m,m.home);if(!h){m.respawn=worldTime+1;return}place(m,h.gx,h.gy);m.hp=m.maxhp;m.dead=false;m.aggro=false;m.action=null;m.actionEnd=0;m.nextAtk=worldTime+1;m.nextPath=0;m.route=[];m.patrolAt=worldTime+1.5;m.moving=false;m.pendingHit=0;m.stun=0}
function nearest(range=Infinity){let a=monsters.filter(m=>!m.dead&&!m.passive&&regionOf(m)===regionOf(p)&&mesmoTrecho(m,p)&&tileDistance(p,m)*TILE<=range).sort((a,b)=>tileDistance(p,a)-tileDistance(p,b));return a[0]||null}
function pick(m,on=true){target=m;auto=on;path=[];p.nextChase=0;clickMark=null}
// Dano, vida e mana na tela: sempre número inteiro, arredondado para cima (pedido do dono, 23/12/2026). Por dentro a conta segue com a fração.
const paraCima=n=>Math.ceil(n-1e-6)||0
// Chance e porcentagem: no máximo uma casa, com vírgula (3,5 · 12). É o único número de combate que pode ter decimal.
const porCento=v=>String(Math.round(v*10)/10||0).replace('.',',')
// Vida, mana, dano e cura são pontos inteiros também por dentro. O que chega aos pedaços (regeneração, roubo de vida)
// fica guardado em `sobra` até fechar um ponto; daí entra o ponto inteiro. Devolve quantos pontos entraram.
function ganha(o,k,q){
 const max=o['max'+k],antes=o[k],s=o.sobra||(o.sobra={});
 if(!(q>0)||antes>=max){if(antes>=max)s[k]=0;return 0}
 if(o===p&&k==='hp'&&window.RPMales)q*=RPMales.corte(); // veneno corta a cura (males.js)
 const t=(s[k]||0)+q,n=Math.floor(t+1e-9);s[k]=Math.max(0,t-n);
 o[k]=Math.min(max,Math.round(antes)+n);return o[k]-antes
}
function float(x,y,t,color){floaters.push({x,y,text:String(t).replace(/(\d+\.\d+(?:e-\d+)?)(%?)/g,(_,v,s)=>s?porCento(+v)+s:paraCima(+v)),color,life:1.05})}
function burst(x,y,color,n=9){for(let i=0;i<n;i++){let a=Math.random()*6.28,s=15+Math.random()*48;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.28+Math.random()*.38,max:.66,color})}}
// Abate confirmado pelo servidor. Só apresenta: XP, ouro e nível chegam prontos em `r`.
function rpClaim(m,r){
 settle(m);m.dead=true;m.moving=false;m.pendingHit=0;m.bite=m.wind=null;action(m,'death',.85);m.respawn=worldTime+respawnEm(m);
 m.reward=r.xp;m.coins=r.ouro;window.RPSom?.coin();
 if(m.cfg.elite)float(m.x,m.y-63,'+'+r.ouro+' ouro','#ffe398');
 float(m.x,m.y-47,'+'+r.xp+' XP',r.xp>r.raw?'#90fdd6':'#e8cd7e');log(m.cfg.name+' derrotado · +'+r.xp+' XP · +'+r.ouro+' ouro','good');
 if(target===m){target=null;auto=false;path=[]}
 window.RPPassivas?.abateu(m);window.RPRunas?.abateu(m)
}
// Força do golpe em andamento, em múltiplos do ataque. É o que segue para o servidor, que calcula o dano.
let golpeForca=0;
function damageMob(m,n){if(!m||m.dead||m.passive)return;if(p)p.immune=0;n=paraCima(n);if(window.RPWorld?.live())return window.RPWorld.registerHit(m,n,golpeForca);m.hp=Math.max(0,m.hp-n);if(n>0)window.RPSom?.combat?.impact(m,true);m.aggro=true;float(m.x,m.y-42,'-'+n,'#ffe3ae');burst(m.x,m.y-20,'#e8b276',6);if(m.hp<=0){settle(m);m.dead=true;m.moving=false;m.pendingHit=0;action(m,'death',.85);m.respawn=worldTime+respawnEm(m);p.kills++;window.RPPassivas?.abateu(m);Elites.coins(m,1,HuntRules.risk());window.RPSom?.coin();m.reward=window.RHUNT?.reward(m.rawReward)??m.rawReward;p.xp+=m.reward;float(m.x,m.y-47,'+'+m.reward+' XP',m.reward>m.cfg.xp?'#90fdd6':'#e8cd7e');log(m.cfg.name+' derrotado · +'+m.reward+' XP · +'+m.coins+' ouro','good');if(target===m){target=null;auto=false;path=[]}while(p.xp>=needXP()){p.xp-=needXP();p.level++;p.maxhp+=15;p.maxmp+=12;p.hp=p.maxhp;p.mp=p.maxmp;notify('NÍVEL '+p.level+'!');log('Nível '+p.level+' alcançado. Vida e mana restauradas.','good')}}else if(!m.pendingHit){action(m,'hurt',.24)}}
function damagePlayer(n,m){if(p.dead||Frontier.sheltered(p)||worldTime<(p.immune||0))return;p.batalhaEm=worldTime;let val=Math.max(1,paraCima(n*(p.guard>worldTime?.34:1)));if(window.RPPets&&!(val=RPPets.recebe(val,m))||window.RPPassivas&&!(val=RPPassivas.recebe(val)))return;p.hp=Math.max(0,p.hp-val);window.RPSom?.combat?.impact(m,false);float(p.x,p.y-42,'-'+val,'#ff9382');burst(p.x,p.y-17,'#c85d4e',5);if(p.hp<=0&&(window.RPPets?.salva(m)||window.RPPassivas?.salva()))return;if(p.hp<=0){settle(p);p.dead=true;p.moving=false;pendingDir=null;auto=false;path=[];action(p,'death',.8);$('death').classList.add('show');log('Você foi derrotado.','bad')}else if(!p.samDash&&worldTime>=(p.samLock||0)&&!p.pendingHit&&!(p.action==='attack'&&p.actionEnd>worldTime))action(p,'hurt',.24)}
// Dano que é parte da vida do herói (mecânica de chefe): sem defesa nem resistência no meio, que rpg-system.js acrescenta depois.
const danoDireto=damagePlayer;
// XP para o próximo nível: a conta do Tibia (50·n² − 150·n + 200). Do 55 ao 100 pede de 5% a 25% a mais; do 101 ao 111 fica no custo do 100, até a conta
// normal alcançar. E do 55 em diante tudo isso vezes o número que o servidor manda (calibragem.json → xp.vezes; sem ele, uma vez).
// Igual a proximo_nivel no servidor (servidor/xp-do-55.sql).
function xpDoNivel(n){const b=50*n*n-150*n+200;return (n>=55&&n<=100?Math.floor((b*(945+4*(n-55))+450)/900):n>100&&n<112?606500:b)*(n>=55?window.RPCalibragem?.vezes()||1:1)}
function needXP(){return xpDoNivel(p.level)}
function baseDamage(){return p.c.dmg+(p.level-1)*3}
function projectile(m,dmg,kind='arrow',spriteId=null){window.RPSom?.combat?.shot(arguments.length===2);const from=p.id==='clerig'&&window.RPClerig?.muzzle(m,kind)||p.id==='arch'&&window.RPArte&&(face(p,m.x-p.x,m.y-p.y),RPArte.arch.boca(p))||(p.id==='mage'||p.id==='pyro')&&window.RPArte?.arma&&(face(p,m.x-p.x,m.y-p.y),RPArte.arma(p,m))||{x:p.x,y:p.y-21};shots.push({spriteId,x:from.x,y:from.y,tx:m.x,ty:m.y-22,m,dmg,kind,life:0})}
// ───────── Parar para bater (pedido do dono, 23/12/2026) ─────────
// Golpe e habilidade só saem com o herói parado, na mão, no toque e no Auto farm. Quem pede no meio de um passo não perde o golpe: o passo termina
// na velocidade de sempre, sem correria (26/12/2026: "parece que ele tá correndo"), e o golpe sai em seguida (pedeGolpe). O herói volta a andar
// quando o golpe já saiu (p.firme), e a pose é cortada aí.
let golpePedido=null;
const podeAndar=()=>!p.step&&!p.samDash&&worldTime>=(p.samLock||0)&&worldTime>=(p.firme||0);
const firma=seg=>{p.firme=Math.max(p.firme||0,worldTime+seg)};
const pedeGolpe=k=>{const s=p.step;golpePedido={k,ate:worldTime+.3+(s?Math.max(.3,s.duration-s.elapsed):.3)}};// na diagonal o passo dura mais
function alvoAoAlcance(){const m=target&&!target.dead?target:nearest(rangeSQM(p.c)*TILE);return !!m&&!m.passive&&tileDistance(p,m)<=rangeSQM(p.c)&&!Frontier.sheltered(p)&&RPCombat.clear(p,m)}
function soltaPose(o){
 // O passo começa já. Só a parte de cima do corpo termina de recolher a arma.
 if(o.id==='clerig'||o.id==='arch'){
  if(o.inicioPassada==null||o.ultimoPasso<worldTime-.06||o.actionEnd>worldTime){
   o.inicioPassada=worldTime;o.saidaGesto=null;o.passosRig=0
  }else o.passosRig=(o.passosRig||0)+1
  o.step.apoioRig=o.passosRig
  o.ultimoPasso=worldTime+o.step.duration;
  if(o.actionEnd>worldTime){
   const k=o.poseCleriga||o.action;
   if(RAW[o.id].anims['out_'+k]&&worldTime-o.actionStart<o.actionDur*(k==='lance'?.89:.8)){
    o.saidaGesto='out_'+k
   }
  }
 }
 if(o.action&&!['hurt','death'].includes(o.action)&&o.actionEnd>worldTime)o.actionEnd=worldTime;
 o.fullAttack=null;if(o.fullMotion&&!['throw','arrival'].includes(o.fullMotion.k))o.fullMotion=null;window.RPFull?.solta?.(o)
}
// Depois de uma habilidade: fica no lugar enquanto a pose dela conta o golpe. Quem saltou ou avançou já se moveu com ela.
function firmaHabilidade(k){
 if(p.step||p.samDash)return;
 const m=p.fullMotion,pose=Math.max(p.actionStart===worldTime?p.actionEnd:0,m?.start===worldTime?m.start+m.dur:0);
 firma(p.id==='glad'&&k==='f'?.9:clamp(pose-worldTime-.1,.25,.45))
}
function attack(){if(p.fullMotion?.k==="throw"&&worldTime<p.fullMotion.start+RPFull.catchTime)return false;if(p.dead||p.samDash||worldTime<(p.samLock||0)||worldTime<p.nextAtk)return false;let m=target&&!target.dead?target:nearest(rangeSQM(p.c)*TILE);if(!m||tileDistance(p,m)>rangeSQM(p.c)||Frontier.sheltered(p)){if(target&&!target.dead)auto=true;return false}if(p.step||!RPCombat.clear(p,m)||m.passive)return false;target=m;p.alvoGolpe={m,ate:worldTime+1};face(p,m.x-p.x,m.y-p.y);const ritmo=Math.max(.45,p.c.rate/(window.RPPets?.ritmo20()||1))*(p.id==='monk'?RPCombat.monge.ritmo(m):1);p.nextAtk=worldTime+ritmo;action(p,p.id==='monk'&&RPCombat.monge.alterna()?'attack2':'attack',Math.min(.5,ritmo*.72));p.pendingHit={m,dir:{...p.facing},at:worldTime+RPFull.onBasic(p),melee:p.id==='mage'&&p.meleeAt!=null&&p.meleeAt===p.actionStart,damage:baseDamage()*(p.boost>worldTime?1.35:1),range:rangeSQM(p.c)};firma(clamp(p.pendingHit.at-worldTime+.12,.24,.5));window.RPSom?.combat?.basic(p.pendingHit);if(p.id==='sam'){const d=p.facing||samDirection();samSchedule(.035,()=>RPArte.sam.basico(p,d))}return true}
// Q, E e R do Samurai. As das outras classes ficam em arts.js e viking-fx.js, que embrulham esta função.
function skill(key){if(p.id==='sam')return samCast(key)}
// ───────── Samurai: Q, E e R. Os desenhos ficam em efeitos.js → RPArte.sam. ─────────
let samGhosts=[],samEvents=[],samShake=null;
function clearSam(){samGhosts=[];samEvents=[];samShake=null;if(p){p.samDash=null;p.samLock=0;p.samFreeze=null}}
function dir8(dx,dy){if(!dx&&!dy)return {dx:1,dy:0};let a=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4;return {dx:Math.round(Math.cos(a)),dy:Math.round(Math.sin(a))}}
function samDirection(useTarget=true){let k=directionInput();if(k.dx||k.dy)return k;if(useTarget){let m=target&&!target.dead&&tileDistance(p,target)<=7?target:null;if(m)return dir8(m.gx-p.gx,m.gy-p.gy)}return p.facing||{dx:p.flip?-1:1,dy:0}}
function samOrigin(){return {...center(p.gx,p.gy)}}
function samSchedule(delay,fn){samEvents.push({at:worldTime+delay,owner:p,fn})}
function samCells(o,d,length,width=0){
 const cells=[],den=d.dx*d.dx+d.dy*d.dy;let end=0;
 for(let n=1;n<=length;n++){if(!walkable(o.gx+d.dx*n,o.gy+d.dy*n))break;end=n}
 if(!end)return {cells,spine:[],length:0};
 const spine=Array.from({length:end},(_,i)=>center(o.gx+d.dx*(i+1),o.gy+d.dy*(i+1)));
 for(let y=o.gy-end-2;y<=o.gy+end+2;y++)for(let x=o.gx-end-2;x<=o.gx+end+2;x++){
  let rx=x-o.gx,ry=y-o.gy,f=(rx*d.dx+ry*d.dy)/den,side=Math.abs(rx*d.dy-ry*d.dx)/Math.sqrt(den);
  if(f<=0||f>end+.01||side>width+.01||!walkable(x,y))continue;
  let clear=true,n=Math.max(Math.abs(rx),Math.abs(ry));for(let i=1;i<=n;i++){if(!walkable(o.gx+Math.round(rx*i/n),o.gy+Math.round(ry*i/n))){clear=false;break}}
  if(clear)cells.push({...center(x,y),distance:f});
 }return {cells,spine,length:end};
}
function samImpact(m,d,heavy=false){if(!m)return;RPArte.sam.toque(m.x,m.y-17,1,d.dx<0?-1:1);
 if(!m.dead)m.samFreeze={at:worldTime,until:worldTime+(heavy?.065:.037)};if(p&&!p.dead)p.samFreeze={at:worldTime,until:worldTime+(heavy?.065:.037)};
}
function samHitCells(cells,mult,hit=new Set(),d=p.facing||{dx:1,dy:0},heavy=false){let count=0;for(let m of monsters){if(m.dead||hit.has(m.uid)||!cells.some(t=>same(t,m)))continue;hit.add(m.uid);damageMob(m,baseDamage()*mult);samImpact(m,d,heavy);count++}return count}
function samStopMove(){settle(p);auto=false;path=[];pendingDir=null;walkGoal=null;clickMark=null;p.pendingHit=null}
function samCast(key){
 if(!['q','e','r'].includes(key)||p.dead||p.samDash||worldTime<(p.samLock||0)||worldTime<p.cd[key])return;
 const cost={q:15,e:22,r:40}[key],cool={q:3.8,e:7,r:13}[key];if(p.mp<cost){notify('Mana insuficiente');return}
 let d=samDirection(key!=='e'),o=samOrigin(),area;
 if(key==='e'){if(!canStep(p,p.gx,p.gy,d.dx,d.dy)){notify('Caminho bloqueado');return}}
 else{area=samCells(o,d,key==='q'?2:5,key==='q'?1:1.15);if(!area.length){notify('Caminho bloqueado');return}}
 samStopMove();p.facing=d;face(p,d.dx*32,d.dy*32);p.mp-=cost;p.cd[key]=worldTime+cool;p.mira={k:key,t:worldTime,o:{x:p.x,y:p.y},at:null,d};
 if(key==='q'){
  p.samLock=worldTime+.53;p.nextAtk=Math.max(p.nextAtk,p.samLock);action(p,'attack',.27);
  RPArte.sam.q(o,d);
  samSchedule(.12,()=>samHitCells(area.cells,.95,new Set(),d));
  samSchedule(.24,()=>action(p,'attack',.25));
  samSchedule(.30,()=>samHitCells(area.cells,.95,new Set(),d));
 }else if(key==='e'){
  p.action=null;p.actionEnd=0;p.samDash={...d,remaining:3,nextGhost:worldTime,steps:0};p.guard=Math.max(p.guard,worldTime+.65);
  RPArte.sam.e(p,d);samDashNext();
 }else{
  p.samLock=worldTime+.8;p.nextAtk=Math.max(p.nextAtk,p.samLock);action(p,'attack',.68);
  // O corte pesado bate em .24 s; a lâmina corre o chão a .065 s por casa e cada casa racha quando ela passa.
  RPArte.sam.r(o,d,area.spine,.065);
  samSchedule(.24,()=>{
   const hit=new Set();
   samShake={born:worldTime,life:.30,amp:3};
   for(let i=0;i<area.spine.length;i++)samSchedule(i*.065,()=>{
    samHitCells(area.cells.filter(c=>Math.ceil(c.distance)===i+1),3.15,hit,d,true);
   });
  });
 }
 log(p.c[key]+' utilizada.','good');updateUI();
}
function samDashNext(){let q=p.samDash;if(!q)return false;if(q.remaining<=0||!startStep(p,q.dx,q.dy,410)){
 p.samDash=null;p.samLock=worldTime+.06;p.nextAtk=Math.max(p.nextAtk,p.samLock);return false}
 q.remaining--;q.steps++;return true
}
function updateSam(){
 samGhosts=samGhosts.filter(e=>worldTime-e.born<e.life);
 let due=samEvents.filter(e=>e.at<=worldTime);samEvents=samEvents.filter(e=>e.at>worldTime);for(let e of due)if(e.owner===p&&!p.dead)e.fn();
 if(p.dead){p.samDash=null;return}
 if(p.samDash){let q=p.samDash;if(worldTime>=q.nextGhost){samGhosts.push({o:{id:'sam',x:p.x,y:p.y,flip:p.flip,moving:true,phase:0,ghost:true},born:worldTime,life:.25,stamp:worldTime});q.nextGhost=worldTime+.040}if(!p.step)samDashNext()}
}
// Camadas dos efeitos: class-fx.js e viking-fx.js desenham nelas, embaixo e em cima dos personagens.
function samGroundFX(c){}
function samAirFX(c){}
const ghostCanvas=document.createElement('canvas');ghostCanvas.width=128;ghostCanvas.height=112;const ghostCtx=ghostCanvas.getContext('2d');ghostCtx.imageSmoothingEnabled=false;
function samDrawGhosts(c){for(let f of samGhosts){let a=(1-(worldTime-f.born)/f.life)*.66;ghostCtx.clearRect(0,0,128,112);sprite(ghostCtx,{...f.o,x:64,y:84},f.stamp);ghostCtx.save();ghostCtx.globalCompositeOperation='source-atop';ghostCtx.fillStyle='#6cc8f7';ghostCtx.globalAlpha=.72;ghostCtx.fillRect(0,0,128,112);ghostCtx.restore();c.save();c.globalAlpha=a;c.drawImage(ghostCanvas,Math.round(f.o.x-64),Math.round(f.o.y-84));c.restore()}}
function samCameraOffset(){if(!samShake)return {x:0,y:0};let age=worldTime-samShake.born;if(age>=samShake.life){samShake=null;return {x:0,y:0}}let power=samShake.amp*(1-age/samShake.life);return{x:Math.round(Math.sin(age*94)*power),y:Math.round(Math.cos(age*81)*power*.7)}}

// Poções em três tamanhos, com nível mínimo e 1 s entre doses do mesmo tipo. A de vida cura aos poucos (pocao-vida.js). A pequena de vida é o contador `pots`;
// as outras ficam na mochila e passam por rupteryaRPG.change('use'), que confere nível e espera. H e o auto farm usam a escolha do Farm manager (hunt.js).
const POCOES={vida:['pocoes','pocao-de-vida-media','pocao-de-vida-grande'],mana:['pocao-de-mana','pocao-de-mana-media','pocao-de-mana-grande']};
const precoVidaPequena=n=>Math.floor(n/5)*22+n%5*5;
const fichaPocao=id=>Armory.book.get(id==='pocoes'?'pocao-de-vida':id);
function temPocao(id){return id==='pocoes'?p.pots>0:(window.rupteryaRPG?.bag?.()||[]).includes(id)}
function podePocao(id){return id==='pocoes'||(fichaPocao(id)?.level||1)<=p.level}
// A preferida, se houver; senão a maior que o nível deixa usar.
function escolhePocao(tipo,pref){const l=POCOES[tipo].filter(id=>temPocao(id)&&podePocao(id));return pref&&l.includes(pref)?pref:l.at(-1)||null}
function potion(id){
 if(typeof id!=='string')id=null;if(!p||p.dead)return;if(window.RPVarkhun?.active()){notify('Contra o Varkhun ninguém usa poção.');return}if(p.hp>=p.maxhp)return;
 id||=escolhePocao('vida',window.RPFarm?.pocao('vida'));
 if(!id){log('Sem poção de vida. Compre com o Alquimista, na cidade.','bad');return}
 if(id!=='pocoes')return bolsaPocao(id);
 if(p.pots<=0||worldTime<(p.pocaoAte?.vida||0)||RPPocao.espera('pocoes'))return;
 p.pocaoAte??={};p.pocaoAte.vida=worldTime+1;
 p.pots--;RPFull.play(p,"h");const n=RPPocao.bebe('pocoes');if(n>0)float(p.x,p.y-42,'+'+n,'#a5e29a');RPArte.pocao(p,'vida');log('Poção de vida pequena utilizada.','good');if(window.RPWorld?.live())window.RPWorld.doing('pocao').catch(()=>{})
}
// Poção da mochila (vida ou mana). Online, o servidor tira o item e devolve a mana; a vida é a do próprio jogo.
let pocaoBusy=false;
function bolsaPocao(id){
 if(!p||p.dead||pocaoBusy)return;
 const n=(window.rupteryaRPG?.bag?.()||[]).indexOf(id),i=fichaPocao(id);if(n<0||!i)return;
 const hero=p,hp=p.hp,mp=p.mp,cura=p.curaAos;pocaoBusy=true;
 Promise.resolve(window.rupteryaRPG.change('use',n)).then(msg=>{
  if(hero!==p)return;
  if(p.curaAos&&p.curaAos!==cura){RPFull.play(p,'h');RPArte.pocao(p,'vida');log(i.name+' utilizada.','good')}
  else if(i.values.heal&&p.hp>hp){RPFull.play(p,'h');float(p.x,p.y-42,'+'+paraCima(p.hp-hp),'#a5e29a');RPArte.pocao(p,'vida');log(i.name+' utilizada.','good')}
  else if(p.mp>mp){RPFull.play(p,'h');float(p.x,p.y-42,'+'+paraCima(p.mp-mp),'#7ac8ff');RPArte.pocao(p,'mana');log(i.name+' utilizada.','good')}
  else if(msg&&!/Aguarde a poção|ainda está curando/.test(msg))log(msg,'bad');updateUI()
 }).finally(()=>{pocaoBusy=false})
}
function manaPotion(id){
 if(typeof id!=='string')id=null;if(!p||p.dead)return;if(p.mp>=p.maxmp)return;
 id||=escolhePocao('mana',window.RPFarm?.pocao('mana'));
 if(!id){log('Sem poção de mana. Compre com o Alquimista, na cidade.','bad');return}
 bolsaPocao(id)
}
function createSkills(){let s=$('skills');s.innerHTML='';let rows=[['space','⚔','Ataque',attack,'Ataque básico'],['q','✦',p.c.q,()=>skill('q'),'15 mana · 3,8 s'],['e','◈',p.c.e,()=>skill('e'),'22 mana · 7 s'],['r','✺',p.c.r,()=>skill('r'),'40 mana · 13 s'],['h','✚','Poção',potion,RPPocao.texto('pocoes')]];for(let [k,sym,n,fn,desc] of rows){let b=document.createElement('button');b.className='skill';b.id='sk-'+k;b.title=n+' — '+desc;b.innerHTML='<span class="key">'+(k==='space'?'␣':k.toUpperCase())+'</span><span class="symbol">'+sym+'</span><span class="nm">'+n+'</span><span class="cool"></span>';if(p.id==='sam'&&k!=='h'){b.title=n+' — '+({space:'Corte de katana · 1 SQM',q:'Dois cortes frontais, até 2 SQMs · 15 mana · 3,8 s',e:'Avança 3 SQMs na direção atual · 22 mana · 7 s',r:'Rasga até 5 SQMs à frente · 40 mana · 13 s'}[k])}b.onclick=fn;s.append(b)}}
function updateUI(){if(!p)return;for(let [id,v,max] of [['hp',p.hp,p.maxhp],['mp',p.mp,p.maxmp]]){$(id+'Fill').style.width=clamp(v/max*100,0,100)+'%';$(id+'Text').textContent=paraCima(v)+' / '+paraCima(max)}$('xpFill').style.width=p.xp/needXP()*100+'%';{const falta=Math.max(0,needXP()-p.xp),n=v=>Math.round(v).toLocaleString('pt-BR');$('xpText').textContent=n(p.xp)+' / '+n(needXP())+' · faltam '+n(falta)}$('playerName').translate=!p.nick;$('playerName').textContent=p.nick||p.c.name;$('level').textContent='Nv. '+p.level;$('gold').textContent=p.gold.toLocaleString('pt-BR');$('kills').textContent=p.kills;$('pots').textContent=p.pots;$('alive').textContent=zoneName()+' · '+monsters.filter(m=>!m.dead&&!m.passive&&tileDistance(m,p)<=9).length+' criaturas próximas';let z=zoneName();if(z!==currentZone){currentZone=z;$('zoneTag').textContent=z.toUpperCase();if(ready)notify(z)}$('mapCoords').textContent='SQM '+p.gx+', '+p.gy;updateMapMarker();$('target').hidden=!target||target.dead;if(target&&!target.dead){$('targetName').textContent=target.cfg.name+' · '+paraCima(target.hp)+'/'+paraCima(target.maxhp);$('targetHp').style.width=target.hp/target.maxhp*100+'%'}for(let k of ['q','e','r']){let t=p.cd[k]-worldTime;$('sk-'+k).querySelector('.cool').textContent=t>0?Math.ceil(t):''}$('sk-h').disabled=p.pots<=0||p.dead}
let emBriga=null;
function update(dt){worldTime+=dt;if(!p)return;Ecos.tick(dt);Salas.tick();Elites.warn();
 advance(p,dt);for(let m of monsters)advance(m,dt);updateSam();checkPortal();
 if(!p.dead){
  ganha(p,'mp',dt*3.4);if(!monsters.some(m=>!m.dead&&m.aggro&&tileDistance(m,p)<4))ganha(p,'hp',dt*1.6);
  let dir=directionInput(),manual=dir.dx||dir.dy;if(manual){auto=false;path=[];walkGoal=null;clickMark=null}
  // O que foi pedido sai antes do próximo passo. Pedido que não vira golpe também segura o herói: apertar a tecla não serve para correr.
  if(golpePedido){const {k,ate}=golpePedido;if(worldTime>=ate||p.samDash)golpePedido=null;else if(!p.step){golpePedido=null;if(k==='a')attack();else skill(k);firma(.2)}}
  if(keys[' ']&&!p.step)attack();
  if(podeAndar()){
   if(manual||pendingDir){let d=manual?dir:pendingDir;pendingDir=null;auto=false;path=[];clickMark=null;
    // Torto contra a beira do chão, segue por ela em vez de travar.
    if(!startStep(p,d.dx,d.dy,p.c.speed)&&d.dx&&d.dy&&!terrainStep(p.gx,p.gy,d.dx,d.dy))startStep(p,d.dx,0,p.c.speed)}
   else if(auto&&target&&!target.dead){
    if(tileDistance(p,target)>rangeSQM(p.c)||(target.cfg.front&&(Frontier.locate(p)?.id!==target.cfg.zone||!Frontier.sight(p,target)))||Frontier.sheltered(p)){
     if(worldTime>=(p.nextChase||0)||!path.length){path=pathfind(p,target,Frontier.sheltered(p)?1:target.cfg.front&&(Frontier.locate(p)?.id!==target.cfg.zone||!Frontier.sight(p,target))?1:rangeSQM(p.c));p.nextChase=worldTime+.3}
     if(!follow(p,path,p.c.speed))p.nextChase=0;
    }else{path=[];attack()}
   }else if(path.length){if(!follow(p,path,p.c.speed)){path=walkGoal?pathfind(p,walkGoal,0,true):[];if(path.length)follow(p,path,p.c.speed)}}
  }
  // Quem já está lutando segue batendo no alvo ao alcance, parado: enquanto anda, não bate; parou, bate.
  if(auto&&target)emBriga=target;else if(emBriga&&(emBriga!==target||emBriga.dead||tileDistance(p,emBriga)>10))emBriga=null;
  if(emBriga&&!emBriga.dead&&!p.step&&worldTime>=p.nextAtk&&tileDistance(p,emBriga)<=rangeSQM(p.c)&&!Frontier.sheltered(p))attack();
  if(p.pendingHit&&worldTime>=p.pendingHit.at){let h=p.pendingHit;p.pendingHit=null;if(!h.m.dead&&tileDistance(p,h.m)<=h.range&&RPCombat.clear(p,h.m)){if(h.melee&&tileDistance(p,h.m)<=1){if(p.id==='glad'||p.id==='cent'||p.id==='viking')RPArte.bate(p.id,h.m,.8,{x:p.x,y:p.y,trovao:h.rune,furia:p.vkFury>worldTime});damageMob(h.m,h.damage)}else if(p.c.type==='ranged'){projectile(h.m,h.damage,'arrow',p.id==='mage'?costumes.mage:null);
   // Marca do caçador (arts.js): enquanto durar, o tiro básico do arqueiro também vai no marcado, com 60% do dano
   const mc=p.marca;if(p.id==='arch'&&mc){if(worldTime>mc.ate||mc.m.dead)p.marca=null;else if(mc.m!==h.m&&tileDistance(p,mc.m)<=7&&RPCombat.clear(p,mc.m))projectile(mc.m,h.damage*.6,'arrow',null)}}else{if(p.id==='dwarf')RPCombat.cleave(h);else if(p.id==='monk')RPCombat.monge.basico(h);else{if(p.id==='glad'||p.id==='cent'||p.id==='viking')RPArte.bate(p.id,h.m,.8,{x:p.x,y:p.y,trovao:h.rune,furia:p.vkFury>worldTime});damageMob(h.m,h.damage)}if(p.id==='sam')samImpact(h.m,p.facing||{dx:1,dy:0})}}}
 }else p.pendingHit=null;
 for(let m of monsters){
  if(m.cfg.varkhun!=null)continue; // o Varkhun e os bichos dele: varkhun.js
  // Quem outra tela controla só anda e repete os golpes (luta-junta.js). q: quem o monstro enfrenta, este herói ou o de um aliado.
  if(window.RPWorld?.mirror(m)){RPLuta.copia(m);continue}const q=RPLuta.alvo(m);if(m.cfg.front){Frontier.think(m,dt,q);continue}if(m.dead){if(worldTime>=m.respawn)renasce(m);continue}if(m.passive){if(!m.step&&worldTime>=m.patrolAt){let dx=Math.floor(Math.random()*3)-1,dy=Math.floor(Math.random()*3)-1;if(tileDistance(m,m.home)>2){dx=Math.sign(m.home.gx-m.gx);dy=Math.sign(m.home.gy-m.gy)}startStep(m,dx,dy,m.cfg.speed);m.patrolAt=worldTime+2+Math.random()*4}continue}if(regionOf(m)!==regionOf(q)){m.aggro=false;m.pendingHit=0;continue}
  if(m.stun>worldTime){m.bite=null;continue}
  let d=tileDistance(m,q);if(d>18){if(m.aggro){m.aggro=false;m.pendingHit=0}continue}let homeD=tileDistance(m,m.home);if(!q.dead&&d<=3)m.aggro=true;if(d>9||q.dead){m.aggro=false;m.pendingHit=0;m.bite=null}if(!m.aggro&&homeD>2&&!m.step){if(worldTime>=m.nextPath||!m.route.length){m.route=pathfind(m,m.home,0,true);m.nextPath=worldTime+.8}follow(m,m.route,m.cfg.speed);continue}
  if(m.step)continue;
  if(m.aggro&&!q.dead){RPCombat.npc(m,dt,q)}else{if(worldTime>=m.patrolAt){let dx=Math.floor(Math.random()*3)-1,dy=Math.floor(Math.random()*3)-1;let t=center(m.home.gx+dx,m.home.gy+dy);m.route=pathfind(m,t,0,true);m.patrolAt=worldTime+3+Math.random()*4}
   if(m.route.length&&worldTime>=m.actionEnd&&!follow(m,m.route,48))m.route=[];
  }
 }
 for(let s of shots){s.life+=dt;if(s.m.dead){s.done=true;continue}s.tx=s.m.x;s.ty=s.m.y-22;let dx=s.tx-s.x,dy=s.ty-s.y,d=Math.hypot(dx,dy);if(d<9||d<340*dt){damageMob(s.m,s.dmg);s.done=true}else{s.x+=dx/d*340*dt;s.y+=dy/d*340*dt;s.angle=Math.atan2(dy,dx)}if(s.life>2)s.done=true}shots=shots.filter(s=>!s.done);
 for(let f of floaters){f.y-=dt*26;f.life-=dt}floaters=floaters.filter(f=>f.life>0);for(let v of particles){v.x+=v.vx*dt;v.y+=v.vy*dt;v.life-=dt}particles=particles.filter(v=>v.life>0);if(worldTime>noticeT&&$('notice').classList.contains('show'))$('notice').classList.remove('show');if(clickMark){clickMark.life-=dt;if(clickMark.life<=0)clickMark=null}if(worldTime>uiClock){updateUI();uiClock=worldTime+.1}}
// Nomes dos monstros sem um por cima do outro. Uma vez por quadro, na ordem alvo, elite ou chefe e mais perto do herói, cada nome
// ocupa o seu lugar ou sobe uma linha; quem não acha espaço fica só com a barra de vida. Devolve quanto sobe, ou -1.
const nomes={t:-1,larg:new Map(),lugar:new Map()};
function lugarNome(o){
 if(nomes.t!==worldTime){
  nomes.t=worldTime;const f=p,caixas=[[f.x-24,f.y-61,f.x+24,f.y-46]],antes=nomes.lugar,peso=m=>m===target?-1e6:(m.cfg.elite||m.cfg.boss?-1e4:0)+Math.hypot(m.x-f.x,m.y-f.y);
  nomes.lugar=new Map();ctx.font='12px Jersey,monospace';
  for(const m of monsters.filter(m=>!m.dead&&!m.passive&&m.cfg&&Math.abs(m.x-f.x)<viewport.width&&Math.abs(m.y-f.y)<viewport.height&&mesmoTrecho(m,p)).sort((a,b)=>peso(a)-peso(b))){
   const n=m.cfg.title||m.cfg.name;let w=nomes.larg.get(n);if(!w)nomes.larg.set(n,w=ctx.measureText(n).width/2+3);
   const y=m.y-(m.cfg.labelOffset||m.cfg.bar||45)-3,d=[Math.max(0,antes.get(m)??0),0,10].find(d=>!caixas.some(c=>m.x-w<c[2]&&m.x+w>c[0]&&y-d-9<c[3]&&y-d+1>c[1]));
   nomes.lugar.set(m,d??-1);if(d!==undefined)caixas.push([m.x-w,y-d-9,m.x+w,y-d+1])
  }
 }
 return nomes.lugar.get(o)??0
}
function render(){cameraTransform(1,0,0,1,0,0);ctx.clearRect(0,0,viewport.width,viewport.height);ctx.translate(-camera.drawX,-camera.drawY);drawWorld();if(!p)return;RPMecanicas.chao(ctx);RPRupMec.chao(ctx);samGroundFX(ctx);if(clickMark){ctx.globalAlpha=clamp(clickMark.life,0,1);ctx.strokeStyle='#f5dd9a';ctx.lineWidth=1;ctx.strokeRect(clickMark.x-15.5,clickMark.y-15.5,31,31);ctx.globalAlpha=1}for(let m of monsters){if(!m.dead&&!m.pinta&&!m.cfg.town&&mesmoTrecho(m,p)){ellipse(ctx,m.x,m.y,12,5,'#242b2260')}}if(!p.dead){ellipse(ctx,p.x,p.y,13,5,'#242b2266');let t=center(p.gx,p.gy);ctx.strokeStyle='#c7d8a988';ctx.lineWidth=1;ctx.strokeRect(t.x-15.5,t.y-15.5,31,31)}
 samDrawGhosts(ctx);RPPets.desenha(ctx);const zc=Frontier.huntAt(p);let sorted=[...(Frontier.town(p)?[...(mesmoTrecho(sacerdote,p)?[rondaSacerdote()]:[]),...LateralGente.lista(p)]:[]),...monsters.filter(m=>!m.cfg?.town&&inView(m.x-84,m.y-112,168,150)&&mesmoTrecho(m,p)),...(window.RPWorld?.peerActors?.()||[]),...RPMecanicas.objetos(),...RPRupMec.objetos(),p].sort((a,b)=>a.y-b.y);for(let o of sorted){if(o===sacerdote){drawSacerdote();continue}if(o.kind==='gente'){LateralGente.desenha(ctx,o,worldTime);continue}if(o.kind==='peer'){window.RPWorld.drawPeer(o);continue}if(o.pinta){o.pinta(ctx);continue}if(o.dead&&o!==p&&o.respawn-worldTime<.7)ctx.globalAlpha=clamp((o.respawn-worldTime)/.7,0,1);
  o!==p&&o.cfg?.elite?Elites.draw(ctx,o,worldTime):sprite(ctx,o,worldTime);
  ctx.globalAlpha=1;if(!o.dead&&!o.passive){const pos=o;let enemy=o!==p,barW=o.cfg?.boss?55:enemy?32:36,x=Math.round(pos.x-barW/2),y=Math.round(pos.y-(o.cfg?.labelOffset||o.cfg?.bar|| (enemy?45:o.id==='mage'?barraHeroi('mage',costumes.mage)+Math.round(12*clamp(Math.min(p.guard-worldTime,worldTime-p.guard+1.2)/.085,0,1)):o.id==='dwarf'?47-Math.min(0,RPFull.state(o,worldTime).dy):barraHeroi(o.id))));if(o===RPInterface.chefe())continue;RPInterface.barra(ctx,x,y,barW,o.hp/o.maxhp,enemy?o.cfg?.boss||o.cfg?.echo?'chefe':o.cfg?.elite?'elite':'monstro':window.RPWorld?.party?.()?'party':'eu');if(o===p)window.RPPassivas?.barra(ctx,x,y,barW);if(enemy){const sobe=lugarNome(o);if(sobe>=0){ctx.font='12px Jersey,monospace';ctx.textAlign='center';ctx.lineWidth=2;ctx.strokeStyle='#232822';ctx.strokeText(o.cfg.title||o.cfg.name,Math.round(o.x),y-4-sobe);ctx.fillStyle=o.cfg.elite?Elites.tint(o):o.cfg.echo?window.RPEcosDados[o.id][7]:o.cfg.boss?'#ffe094':'#f4e6cb';ctx.fillText(o.cfg.title||o.cfg.name,Math.round(o.x),y-4-sobe)}}else{ctx.font='13px Jersey,monospace';ctx.textAlign='center';ctx.strokeStyle='#1a211c';ctx.lineWidth=2;ctx.cru=!!p.nick;ctx.strokeText(p.nick||p.c.name,Math.round(pos.x),y-4);ctx.fillStyle=window.RPWorld?.party?.()?'#9fd2ff':'#cfe5b8';ctx.fillText(p.nick||p.c.name,Math.round(pos.x),y-4);ctx.cru=false;const gd=window.RPGuilda?.estado()?.guilda;if(gd)window.rpTagGuilda?.(ctx,gd.nome,gd.cargo,Math.round(pos.x),y-15);window.RPRecargas?.desenhar(ctx,Math.round(pos.x),y-(gd?30:17),camera.drawX,camera.drawY,viewport.width)}}}
 Lateral.frente(ctx,zc,p,camera.drawX,camera.drawY,viewport.width,viewport.height);samAirFX(ctx);Frontier.effects(ctx);RPMecanicas.guia(ctx);RPRupMec.guia(ctx);for(let s of shots){ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle||0);
if(['mage','pyro','clerig'].includes(p.id)&&window.RPClassFX){window.RPClassFX.drawProjectile(ctx,s,p.id);ctx.restore();continue}if(p.id==='arch'&&window.RPArte){RPArte.arch.pinta(ctx);ctx.restore();continue}if(p.id==='mage'){ctx.drawImage(imgs.mage.orb,Math.floor(worldTime*14)%5*32,0,32,32,-16,-16,32,32);ctx.restore();continue}let im=imgs.arch.arrow;if(im)ctx.drawImage(im,-16,-16,32,32);else{ctx.strokeStyle='#e6d7a0';ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(7,0);ctx.stroke()}ctx.restore()}for(let v of particles){ctx.globalAlpha=clamp(v.life/v.max,0,1);ctx.fillStyle=v.color;ctx.fillRect(v.x|0,v.y|0,2,2)}ctx.globalAlpha=1;Brilho.draw(ctx);RPPets.pintaPenas(ctx);for(let f of floaters){ctx.globalAlpha=clamp(f.life*2,0,1);ctx.font='16px Jersey,monospace';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle=f.stroke||'#181c18';ctx.strokeText(f.text,Math.round(f.x),Math.round(f.y));ctx.fillStyle=f.color;ctx.fillText(f.text,Math.round(f.x),Math.round(f.y))}ctx.globalAlpha=1}
// O próximo quadro é agendado antes: um erro isolado não congela o jogo.
// Em monitores de 120/144 Hz, o teto evita simular e desenhar mais do que o necessário.
const FRAME=1000/75;
let loopErrors=0;
function loop(t){requestAnimationFrame(loop);if(t-last<FRAME-1.5)return;try{turn(t)}catch(e){if(loopErrors++<5){console.error('Quadro ignorado',e);if(typeof RPRelato!=='undefined')RPRelato.erro(e,'quadro')}}}
let ultimoBalcao=0
function turn(t){
 const dt=Math.min(.12,Math.max(0,(t-last)/1000));last=t;
 if(!ready||document.body.hasAttribute('data-cover'))return;
 if(paused){
  // Mantenha só o cenário em movimento atrás da loja. Nenhum passo de simulação.
  if(!document.hidden&&!mapOpen&&t-ultimoBalcao>=95&&$('vt')?.hidden===false&&$('vt').dataset.merchant&&document.documentElement.dataset.rpAnimar!=='nao'){
   ultimoBalcao=t;render()
  }
  return
 }
 const steps=Math.max(1,Math.ceil(dt/.04));
 for(let i=0;i<steps;i++)update(dt/steps);
 window.RPSom?.combat?.tick();updateCamera(dt);if(!document.hidden)render()
}
// Jogo em segundo plano. Com a aba escondida o navegador para o requestAnimationFrame e segura os temporizadores da página,
// e o auto farm ficava parado. Um Worker (tique.js, um arquivo do site) continua marcando o tempo a cada 50 ms e o jogo segue simulando,
// sem desenhar. Onde o Worker não existe (HTML único da exportação), um temporizador comum repõe o tempo perdido em passos de 50 ms.
const Fundo=window.rpFundo=(()=>{
 let w=null,fila=[];
 function passo(){
  if(!document.hidden)return;
  const agora=performance.now(),n=Math.min(40,Math.floor((agora-last)/50));
  for(let i=0;i<n;i++){try{turn(last+50)}catch(e){if(loopErrors++<5){console.error('Quadro ignorado',e);if(typeof RPRelato!=='undefined')RPRelato.erro(e,'quadro')}}}
  if(n>=40)last=agora;
  if(fila.length){const due=fila.filter(e=>agora>=e.t);fila=fila.filter(e=>agora<e.t);for(const e of due)try{e.fn()}catch(err){console.error(err)}}
 }
 try{w=new Worker('tique.js');w.onmessage=passo;w.onerror=e=>{e.preventDefault?.();w=null}}catch{w=null}
 setInterval(passo,1000);
 document.addEventListener('visibilitychange',()=>{last=performance.now();if(!document.hidden&&fila.length){const f=fila;fila=[];for(const e of f)setTimeout(e.fn,0)}});
 // Agenda fn para daqui a ms enquanto a aba está escondida (os temporizadores da página ficam lentos demais).
 return {depois:(fn,ms)=>{fila.push({t:performance.now()+ms,fn})},get ativo(){return !!w}}
})();
function eventXY(e){let b=cv.getBoundingClientRect();return{x:camera.drawX+(e.clientX-b.left)/b.width*viewport.width,y:camera.drawY+(e.clientY-b.top)/b.height*viewport.height}}
function mobAt(o){return monsters.filter(m=>!m.dead&&!m.passive&&Math.abs(o.x-m.x)<(m.cfg.hitW||24)&&o.y<m.y+8&&o.y>m.y-(m.cfg.bar||43)).sort((a,b)=>distance(o,a)-distance(o,b))[0]}
cv.addEventListener('contextmenu',e=>e.preventDefault());
// O Sacerdote vem antes de tudo (andar, mirar, menu de outro jogador).
cv.addEventListener('pointerdown',e=>{if(!ready||p.dead||e.button!==0)return;if(noSacerdote(eventXY(e))){e.stopImmediatePropagation();e.preventDefault();abrirBencao()}},true);
cv.addEventListener('pointerdown',e=>{if(!ready||p.dead)return;let o=eventXY(e);let m=mobAt(o);if(e.button===2||m){if(m)pick(m,e.button===2||e.pointerType==='touch'||e.button===0);else if(e.button===2){let n=nearest(240);if(n)pick(n)}return}if(e.button===0){if(window.rpMoveMode==='wasd'&&e.pointerType!=='touch'&&!document.body.classList.contains('rp-touch'))return;if(emBriga!==target)target=null;auto=false;pendingDir=null;const g=Lateral.naPassagem(Frontier.huntAt(p),p,o,viewport.width,viewport.height);walkGoal=g?center(g.gx,g.gy):o;path=pathfind(p,walkGoal,0,true);clickMark={...(path[path.length-1]||center(p.gx,p.gy)),life:2.0}}});
function updateMapMarker(){if(!p)return;const z=Frontier.huntAt(p);if(z){const [a,b]=Lateral.noQuadro(z,p),m=$('mapMarker').style;m.left=a*100+'%';m.top=b*100+'%'}}
function toggleMap(open=!mapOpen){if(open)Frontier.atlasState(Frontier.huntAt(p));mapOpen=open;paused=open;$('mapOverlay').hidden=!open;keys={};pendingDir=null;updateMapMarker()}
$('worldMap').onclick=()=>toggleMap();$('closeMap').onclick=()=>toggleMap(false);
const moveKeys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','numpad1','numpad2','numpad3','numpad4','numpad6','numpad7','numpad8','numpad9'];
// O preenchimento automático de senha do navegador dispara keydown sem `key`: vira tecla nenhuma.
function inputKey(e){return /^Numpad[1-9]$/.test(e.code)?e.code.toLowerCase():(e.key||'').toLowerCase()}
window.addEventListener('keydown',e=>{let k=inputKey(e);if(k==='tab')return;if(window.rpMoveMode==='click'&&!document.body.classList.contains('rp-touch')&&moveKeys.includes(k)){e.preventDefault();return;}if(k==='m'||(k==='escape'&&mapOpen)){e.preventDefault();if(!e.repeat)toggleMap();return}if(mapOpen)return;if([...moveKeys,' ','tab','q','e','r','h'].includes(k)){e.preventDefault();keys[k]=true;if(moveKeys.includes(k)){if(!e.repeat){let d=directionInput();if(d.dx||d.dy)pendingDir=d}return}if(e.repeat||!ready)return;if(k==='tab'){let alive=monsters.filter(m=>!m.dead&&!m.passive&&inView(m.x-16,m.y-45,32,50)).sort((a,b)=>tileDistance(p,a)-tileDistance(p,b));if(alive.length)pick(alive[(alive.indexOf(target)+1)%alive.length],false)}else if(['q','e','r'].includes(k))skill(k);else if(k==='h')potion();else if(k===' '){if(p.step&&worldTime>=p.nextAtk&&alvoAoAlcance())pedeGolpe('a');else attack()}}});
window.addEventListener('keyup',e=>{keys[inputKey(e)]=false});window.addEventListener('blur',()=>{keys={};pendingDir=null});
for(let b of document.querySelectorAll('[data-dir]')){let k=b.dataset.dir;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[k]=true;let d=directionInput();if(d.dx||d.dy)pendingDir=d};b.onpointerup=b.onpointercancel=()=>keys[k]=false}
$('mobileTarget').onclick=()=>{let m=nearest(9*TILE);if(m)pick(m,false)};$('mobileAttack').onclick=()=>{if(!target)target=nearest(9*TILE);if(target)auto=true;if(p.step&&worldTime>=p.nextAtk&&alvoAoAlcance())pedeGolpe('a');else attack()};$('reset').onclick=()=>selectClass(selected);$('respawn').onclick=()=>{clearSam();p.dead=false;p.hp=p.maxhp;p.mp=p.maxmp;let h=nearestFree(p,center(...START));if(h)place(p,h.gx,h.gy);pendingDir=null;updateCamera(0,true);p.actionEnd=0;p.action=null;p.pendingHit=null;target=null;auto=false;path=[];window.RPClassFX?.clear();window.RPCombat?.reset();shots=[];walkGoal=clickMark=null;
 window.dispatchEvent(new CustomEvent('rp-hunt-travel',{detail:h}));$('death').classList.remove('show');log('Você renasceu.','good');updateUI()};$('full').onclick=async()=>{document.body.classList.toggle('fullscreen');try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){}$('full').textContent=document.body.classList.contains('fullscreen')?'⛶ Sair da tela cheia':'⛶ Tela cheia'};document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){document.body.classList.remove('fullscreen');$('full').textContent='⛶ Tela cheia'}});
window.gridDebug={tileMap,walkable,zone:()=>zoneName(),samurai:()=>({dash:!!p?.samDash,ghosts:samGhosts.length}),state:()=>({player:p?{gx:p.gx,gy:p.gy,x:p.x,y:p.y,step:p.step,dead:p.dead,kills:p.kills}:null,monsters:monsters.map(m=>({gx:m.gx,gy:m.gy,x:m.x,y:m.y,step:m.step,dead:m.dead})),path:path.map(t=>({gx:t.gx,gy:t.gy})),ready}),route:(gx,gy)=>pathfind(p,center(gx,gy),0,true)};

 classes.push({id:'mage',name:'Arcanista',role:'Dano mágico (mágico)',hp:100,mp:155,dmg:19,range:185,speed:108,rate:.83,q:'Dardo arcano',e:'Parada no tempo',r:'Chuva arcana',desc:'Canaliza energia em orbes, dardos e chuva arcana, para o tempo dos inimigos e puxa grupos de inimigos com um poço de gravidade.',type:'ranged'});
 classes.push(...[{"id":"pyro","name":"Pyromancer","role":"Dano mágico (fogo)","hp":105,"mp":145,"dmg":24,"range":160,"speed":104,"rate":0.92,"q":"Bola de fogo","e":"Furacão de fogo","r":"Inferno","desc":"Mago especializado em chamas e explosões de fogo em área.","type":"ranged"},{"id":"dwarf","name":"Anão Guerreiro","role":"Tanque · Dano físico (corte)","hp":190,"mp":70,"dmg":26,"range":43,"speed":90,"rate":0.88,"q":"Fende-rocha","e":"Avanço da forja","r":"Ruptura da montanha","desc":"Abre fendas com o machado de duas lâminas. Provoca inimigos e interrompe ataques para proteger o grupo.","type":"melee"}]);
classes.push({id:'clerig',name:'Clériga',role:'Suporte · Cura (sagrado)',hp:120,mp:150,dmg:18,range:160,speed:102,rate:.9,q:'Lança de luz',e:'Prece de cura',r:'Solo sagrado',desc:'Healer de luz. Cura a party, abre solo sagrado sob os aliados e protege todos com as asas da aurora.',type:'ranged'});
Object.assign(RAW,RUINS.sprites);
// @include sprites-clerig.js
Object.assign(RAW,clerigKit);
// @include sprites-sacerdote.js
Object.assign(RAW,sacerdoteKit);
// Monge: lutador de cajado. Arte do pacote "Monk 2D Pixel Art" (arte/monge). A cadência base já é a mais rápida; sem acúmulos da passiva o golpe sai mais devagar (ver attack()).
classes.push({id:'monk',name:'Monge',role:'Dano físico · Ataques rápidos',hp:150,mp:110,dmg:20,range:43,speed:106,rate:.66,q:'Onda de Chi',e:'Golpe Duplo',r:'Cajado Celeste',desc:'Mestre do cajado. Quanto mais golpeia o mesmo inimigo, mais rápido ataca. A cada três ataques, desfere dois golpes rápidos. O chi azul acelera o cajado e aumenta a chance de crítico.',type:'melee'});
// Todos os heróis andam na mesma velocidade (105 px/s ≈ 3,28 SQM/s). O bônus de movimento do equipamento continua somando.
const VELOCIDADE_HEROI=105;for(const c of classes)c.speed=VELOCIDADE_HEROI;
// @include sprites-monk.js
// @include cores-combate.js
Object.assign(RAW,monkKit);
// Arqueiro aprovado (pacote "Rupterya · Arqueiro", arte/arqueiro/acoes.py; quadros de 112×96, pé em (56, 84), escala 1 = 44 px de altura).
// @include sprites-arch.js
Object.assign(RAW,archKit);
const skinSets={mage:[['mage','Wizard'],['skel','Skeleton Mage']],pyro:[['pyro','Pyromancer']],glad:[['knight','Knight']],viking:[['viking','Viking']]};
const skinList=c=>skinSets[c.id]||[[c.id,c.name]];
const costumes={};
for(const c of classes){
 const options=skinList(c);
 let saved;try{saved=localStorage.getItem('rp-costume-v1:'+c.id)}catch{}
 costumes[c.id]=(options.find(x=>x[0]===saved)||options[0])[0];
}
function wearSkin(c,id){
 if(!skinList(c).some(pair=>pair[0]===id))id=skinList(c)[0][0];
 costumes[c.id]=id;
 try{localStorage.setItem('rp-costume-v1:'+c.id,id)}catch{}
}
// Logical flip always means facing left. Compensate for native art only at draw time.
const drawnFacingLeft=new Set(['mage','pyro','dwarf']);
const oldSprite=sprite;
sprite=function(c,o,t){
 const look=o===p?costumes[o.id]:o.appearance;
 const id=look&&imgs[look]?look:o.id;
 const flip=drawnFacingLeft.has(id)?!o.flip:o.flip;
 if(id!==o.id||flip!==o.flip)return oldSprite(c,{...o,id,flip},t);
 return oldSprite(c,o,t);
};
// Tijolo do fundo das placas (signArt).
const placaTijolo=new Image();placaTijolo.src=RUINS.tijolo;const placaPronta=placaTijolo.decode();
// Sacerdote da casa (pacote Craftpix "Priest"): anda pelo salão, parando em dois pontos. A posição vem do relógio
// (todos os jogadores o veem perto do mesmo lugar); enquanto conversa, ele para e o relógio dele espera.
// Um clique nele abre a bênção (`abencoar` no servidor): paga em ouro, a próxima morte não tira XP.
const sacerdote={id:'w_sacerdote',x:176,y:780,flip:false,moving:false,phase:0,passive:true,kind:'sacerdote'};
// A ronda é na frente da igreja, na ponta esquerda da praça: linhas 23 e 25.
const SACERDOTE={rota:[[80,752],[400,752],[400,816],[304,816],[304,752],[176,752],[176,816],[80,816]],passo:24,pausa:{0:4,4:4},atraso:0,falando:0};
function rondaSacerdote(){
 const r=SACERDOTE.rota,agora=Date.now()/1000;
 if(SACERDOTE.falando>agora){sacerdote.moving=false;sacerdote.action='talk';sacerdote.actionStart=worldTime;sacerdote.actionEnd=worldTime+1;return sacerdote}
 sacerdote.action=null;
 const trechos=r.map((a,i)=>{const b=r[(i+1)%r.length];return {a,b,d:Math.hypot(b[0]-a[0],b[1]-a[1]),pausa:SACERDOTE.pausa[i]||0}});
 const volta=trechos.reduce((s,t)=>s+t.pausa+t.d/SACERDOTE.passo,0);let t=((agora-SACERDOTE.atraso)%volta+volta)%volta;
 for(const q of trechos){
  if(t<q.pausa){sacerdote.x=q.a[0];sacerdote.y=q.a[1];sacerdote.moving=false;return sacerdote}
  t-=q.pausa;const dur=q.d/SACERDOTE.passo;
  if(t<dur){const k=t/dur;sacerdote.x=Math.round(q.a[0]+(q.b[0]-q.a[0])*k);sacerdote.y=Math.round(q.a[1]+(q.b[1]-q.a[1])*k);sacerdote.moving=true;if(q.b[0]!==q.a[0])sacerdote.flip=q.b[0]<q.a[0];return sacerdote}
  t-=dur
 }
 return sacerdote
}
function drawSacerdote(){
 // Desenho direto da folha (o sprite() geral só conhece heróis e bichos do bestiário).
 const a=RAW.w_sacerdote,k=sacerdote.action==='talk'?'talk':sacerdote.moving?'walk':'idle',an=a.anims[k],im=imgs.w_sacerdote?.[k],e=a.scale;
 if(im?.naturalWidth){
  const f=Math.floor(worldTime*(k==='walk'?11:k==='talk'?8:6))%an.n;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.fillStyle='#10171e40';ctx.beginPath();ctx.ellipse(Math.round(sacerdote.x),Math.round(sacerdote.y),10,3,0,0,2*Math.PI);ctx.fill();
  ctx.translate(Math.round(sacerdote.x),Math.round(sacerdote.y));if(sacerdote.flip)ctx.scale(-1,1);
  ctx.drawImage(im,f*a.w,0,a.w,an.h,Math.round(-a.w*e/2),Math.round(-a.foot*e),Math.round(a.w*e),Math.round(an.h*e));ctx.restore()
 }
 ctx.save();ctx.textAlign='center';ctx.font='14px Jersey,monospace';ctx.strokeStyle='#1b1a17';ctx.lineWidth=3;
 ctx.strokeText('Sacerdote',sacerdote.x,sacerdote.y-54);ctx.fillStyle='#fff3c4';ctx.fillText('Sacerdote',sacerdote.x,sacerdote.y-54);ctx.restore();
}
// Clique no Sacerdote (só na praça): fala com ele e abre a bênção.
function noSacerdote(o){return Frontier.town(p)&&mesmoTrecho(sacerdote,p)&&Math.abs(o.x-sacerdote.x)<=18&&o.y>=sacerdote.y-50&&o.y<=sacerdote.y+6}
function abrirBencao(){
 const agora=Date.now()/1000;if(!(SACERDOTE.falando>agora)){SACERDOTE.falando=agora+3600;SACERDOTE.inicio=agora}
 sacerdote.flip=p.x<sacerdote.x;
 let d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
 d.className=''; // o diálogo é o mesmo do Ferreiro: sem isto, ele fica com a moldura e o relógio da última janela aberta (a da venda)
 const custo=20*p.level,fmt=n=>Number(n).toLocaleString('pt-BR');
 d.innerHTML='<header><h2>Sacerdote</h2></header><p></p><div id="kt-enc-l"></div><p id="kt-enc-s" role="status"></p><button id="kt-enc-x">Fechar</button>';
 d.querySelector('p').textContent=p.bencao?'A luz já está com você. A sua próxima morte não vai tirar XP.':'Que a luz te guarde. Por '+fmt(custo)+' de ouro, a sua próxima morte não tira XP. A bênção acaba quando você morre.';
 const b=document.createElement('button');b.type='button';b.className='rk-compra';b.textContent=p.bencao?'Abençoado ✓':'Receber a bênção · '+fmt(custo)+' ouro';
 b.disabled=!!p.bencao||p.gold<custo;if(!p.bencao&&p.gold<custo)b.title='Ouro insuficiente';
 const st=d.querySelector('#kt-enc-s');
 b.onclick=async()=>{
  if(!window.RPWorld?.live()){st.textContent='Entre no mundo online para receber a bênção.';return}
  b.disabled=true;st.textContent='O Sacerdote ergue o báculo…';
  try{const a=await RPWorld.doing('abencoar',{});if(a.erro){st.textContent=Armory.problem(a.erro);b.disabled=false;return}
   p.bencao=true;b.textContent='Abençoado ✓';st.textContent='Bênção recebida: a próxima morte não tira XP.';log('Bênção do Sacerdote: a próxima morte não tira XP.','good');notify('Abençoado!');RPArte.selo(p,1.6);RPArte.clerig.cura(p,p,.35)}
  catch{st.textContent='Sem resposta do servidor. Tente de novo.';b.disabled=false}
 };
 d.querySelector('#kt-enc-l').append(b);
 d.querySelector('#kt-enc-x').onclick=()=>d.close();
 d.onclose=()=>{const fim=Date.now()/1000;SACERDOTE.atraso+=fim-(SACERDOTE.inicio||fim);SACERDOTE.falando=0};
 if(!d.open)d.showModal()
}
// @include balcao-arte.js
// @include ferreiro-arte.js
// @include lateral-arte.js
// @include depot-arte.js
// @include lateral-arte-moveis.js
// @include lateral-arte-vorgath.js
// @include lateral-arte-fundo.js
// @include lateral-arte-plague.js
// @include lateral-arte-rainha.js
// @include lateral-arte-cursed.js
// @include lateral-arte-altheon.js
// @include lateral-arte-nerethis.js
// @include lateral-arte-bosque.js
// @include lateral-arte-cnossos.js
// @include lateral-arte-atrio.js
// @include lateral-arte-esgoto.js
// @include lateral-arte-eter.js
// @include lateral-arte-harpias.js
// @include lateral-arte-coroa.js
// @include lateral-arte-cais.js
// @include lateral-arte-fundicao.js
// @include lateral-arte-pomar.js
// @include lateral-arte-salinas.js
// @include lateral-arte-mosteiro.js
// @include lateral-arte-caravana.js
// @include lateral-arte-geleira.js
// @include lateral-arte-piche.js
// @include lateral-arte-teatro.js
// @include lateral-arte-jardimossos.js
// @include lateral-arte-estacao.js
// @include lateral-arte-barragem.js
// @include lateral-arte-enxame.js
// @include lateral-arte-mangueolhos.js
// @include lateral-arte-arquivo.js
// @include lateral-arte-recife.js
// @include lateral-arte-invertida.js
// @include lateral-arte-poco.js
// @include lateral-arte-ossario.js
// @include lateral-arte-bazar.js
// @include lateral-arte-muralhas.js
// @include lateral-arte-cume.js
// @include lateral-arte-ocaso.js
// @include lateral-arte-bronze.js
// @include lateral-arte-jardim.js
// @include lateral-arte-caldeira.js
// @include lateral-arte-fenda.js
// @include lateral-arte-ruptura.js
// @include lateral-arte-rx-gosma.js
// @include lateral-arte-rx-ambar.js
// @include lateral-arte-rx-pedra.js
// @include lateral-arte-rx-opera.js
// @include lateral-arte-rx-sol.js
// @include lateral-arte-rx-mar.js
// @include lateral-arte-rx-luas.js
// @include lateral-arte-rx-lago.js
// @include lateral-arte-rx-tear.js
// @include lateral-arte-rx-serra.js
// @include lateral-arte-dino.js
// @include lateral-arte-gvg.js
// @include lateral-arte-cidade.js
// @include lateral-arte-dg-campanario.js
// @include lateral-arte-dg-enseada.js
// @include lateral-arte-dg-nox.js
// @include lateral-arte-varkhun.js
// @include lateral-arte-entradas.js
// @include lateral-vida.js
// @include lateral-cenas.js
// @include lateral.js
// @include sprites-gente.js
// @include sprites-moradores.js
// @include lateral-gente.js
// @include rupturas-arte.js
// @include bau-premier.js
// @include dungeon.js
// @include quests-arte.js
// @include quests.js
// @include rupturas.js
// @include mecanicas-pesadelos.js
const Frontier=(()=>{
const units={"w_drake":{"w":158,"foot":116,"ax":83,"height":66,"width":54,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_centaur":{"w":148,"foot":83,"ax":80,"height":59,"width":71,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_cyclops":{"w":245,"foot":115,"ax":119,"height":70,"width":68,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_demon":{"w":162,"foot":146,"ax":71,"height":85,"width":102,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_dragon":{"w":144,"foot":82,"ax":89,"height":65,"width":92,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_eye":{"w":150,"foot":117,"ax":75,"height":76,"width":66,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_gargoyle":{"w":144,"foot":94,"ax":75,"height":74,"width":78,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_goblin":{"w":116,"foot":71,"ax":62,"height":43,"width":39,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_gryphon":{"w":112,"foot":86,"ax":50,"height":61,"width":59,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_harpy":{"w":96,"foot":78,"ax":46,"height":48,"width":40,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_rider":{"w":150,"foot":137,"ax":72,"height":102,"width":74,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_imp":{"w":128,"foot":45,"ax":66,"height":34,"width":39,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_orc":{"w":150,"foot":68,"ax":82,"height":50,"width":36,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_medusa":{"w":150,"foot":109,"ax":82,"height":55,"width":60,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_mimic":{"w":96,"foot":81,"ax":54,"height":50,"width":56,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_minotaur":{"w":128,"foot":116,"ax":58,"height":78,"width":73,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_skull":{"w":160,"foot":72,"ax":80,"height":43,"width":51,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_satyr":{"w":96,"foot":81,"ax":52,"height":55,"width":50,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_watcher":{"w":128,"foot":112,"ax":59,"height":72,"width":66,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_skeleton":{"w":89,"foot":77,"ax":46,"height":65,"width":44,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_wolf":{"w":158,"foot":113,"ax":78,"height":67,"width":75,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_witch":{"w":125,"foot":117,"ax":66,"height":67,"width":39,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_alchemist":{"w":96,"foot":80,"ax":48,"height":66,"width":75,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_blacksmith":{"w":96,"foot":79,"ax":42,"height":54,"width":67,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true},"w_enchanter":{"w":128,"foot":80,"ax":64,"height":70,"width":121,"anims":{"idle":{"w":1,"h":1,"n":1,"src":"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}},"fullPending":true}};
/* Os centros das áreas usam SQMs. O eixo d cresce da estrada para o fundo da área. */
const FRONTIERS = [
 ['Posto do Carvalho','Humanoides','#efba65','O posto protege o desvio a oeste. Quebre a linha de visão da bruxa atrás das colunas.',[
 ['orc','Orc Xamã',48,1,40,'blunt','Quebra-guarda/line'],
 ['witch','Bruxa',58,4,39,'poison','Feitiço do brejo/bolt','Caldeirão tóxico/pool']]],
 ['Bosque da Lua','Feras','#9ed795','A trilha corta duas clareiras. Saia da frente do grifo quando ele abrir as asas.',[
 ['wolf','Lobisomem',8,1,43,'slash','Garra lunar/arc','Bote selvagem/line'],
 ['harpy','Harpia',16,3,36,'pierce','Pluma cortante/bolt','Rajada de vento/fan'],
 ['gryphon','Grifo Real',50,2,57,'pierce','Rasante/rasante','Vendaval/vendaval','Chuva de penas/penas']]],
 ['Cemitério das Velas','Mortos-vivos','#a5cfda','Siga a alameda entre as lápides. Procure o cavaleiro junto ao mausoléu e desvie da carga.',[
 ['skeleton','Guerreiro Esqueleto',36,1,39,'slash','Corte de ossos/arc','Estocada fúnebre/line'],
 ['skull','Caveira Venenosa',44,3,33,'poison','Cuspe ácido/bolt','Névoa pútrida/pool'],
 ['watcher','Olho Sepulcral',52,4,41,'dark','Raio das almas/bolt','Sepultura/pool'],
 ['rider','Cavaleiro sem Cabeça',55,2,62,'dark','Ceifa espectral/ceifa','Cavalgada/cavalgada','Cabeça errante/cabeca']]],
 ['Galeria dos Vigias','Sentinelas arcanas','#91cccf','O caminho de pedra leva aos pedestais. Cuidado com os baús e o punho do Golem. Avance entre os disparos do olho.',[
 ['mimic','Mímico',23,1,32,'pierce','Mordida/arc','Língua de aço/line'],
 ['eye','Olho Voador',26,4,36,'dark','Pupila negra/bolt','Olhar fixo/line'],
 ['gargoyle','Gárgula',92,2,48,'blunt','Asas de pedra/fan','Queda de granito/slam']]],
 ['Vale dos Cascos','Míticos','#e8d394','Atravesse o pórtico de pedra. Use as ruínas como abrigo contra os arqueiros.',[
 ['satyr','Sátiro Arqueiro',24,5,40,'pierce','Flecha de teixo/bolt','Salva/fan'],
 ['centaur','Centauro',86,2,46,'pierce','Lança solar/line','Galope/slam'],
 ['minotaur','Minotauro',60,2,55,'blunt','Corrente do labirinto/corrente','Terra partida/terra','Machado amplo/machado']]],
 ['Templo das Serpentes','Titãs e górgonas','#b6d775','As colunas dividem o pátio dos ciclopes. As três Górgonas guardam a passagem para a Medusa.',[
 ['cyclops','Ciclope',124,2,54,'blunt','Esmagar/slam','Pedregulhos/rain'],
 ['medusa','Medusa',65,4,53,'poison','Chicote da serpente/chicote','Poço de víboras/viboras','Olhar de pedra/olhar']]],
 ['Ninho de Cinzas','Dracônicos','#f2a264','Os filhotes guardam a subida. Aproxime-se pelos flancos para evitar o sopro do dragão.',[
 ['drake','Dragão Filhote',132,3,37,'fire','Brasa/bolt','Sopro curto/fan'],
 ['dragon','Dragão Ancião',70,3,63,'fire','Sopro de fogo/sopro','Cauda de ferro/cauda','Chuva de brasas/brasas','Voo de fogo/voo']]],
 ['Fenda do Enxofre','Infernais','#ff8061','Dois Cérberos vigiam os pilares de basalto. Encontre uma brecha entre as marcas do demônio.',[
 ['imp','Diabrete',145,3,32,'fire','Faísca/bolt','Fogo rasteiro/line'],
 ['demon','Senhor do Abismo',75,3,66,'fire','Fenda de brasa/fenda','Boca do inferno/buraco','Coroa infernal/coroa','Apocalipse/apocalipse']]]
].map(([name,family,color,hint,rows],i)=>({
 id:i,name,family,color,hint, cx:17+30*Math.floor(i/2),sign:i%2?1:-1,
 list:rows.map(([key,name,level,range,height,kind,...powers])=>({
 id:'w_'+key,key,name,level,range,height,kind,boss:powers.length>=3,
 skills:powers.map(str=>{const [name,type]=str.split('/');return {name,type}})
 }))
}));

const topY=64,special=[],byKey={}; // andares do mundo: montados por montaMundo() a partir de mundo.json e lateral.js
const specialById=id=>special[id];
function huntAt(o){if(!o)return null;const y=o.gy??Math.floor(o.y/32);return y%64<48?special[Math.floor(y/64)]:null}
const town=o=>huntAt(o)?.id===0;
const locate=o=>town(o)?null:huntAt(o);
const cells=tileMap,zones=[],doors=new Map();
function paint(){
 montaMundo();
 for(const z of special){
  z.hunt=!!z.id;z.cx=32;z.areas=Array.from(new Set(z.spawns.map(s=>s[4])));z.list=z.kinds.map(id=>({...MOB_TYPES[id],id}));
  for(let y=0;y<48;y++){
   const r=z.base+y;
   tileMap[r]=Array.from({length:COLS},(_,x)=>z.solid[y*64+x]==='0'?'floor':'wall');
   zones[r]=Array(COLS).fill(z.id);
   WORLD.blocked[r]=tileMap[r].map(c=>+(c==='wall'))
  }
  // Passagem de um trecho para o vizinho: as cinco casas da ponta da faixa.
  for(const [gx,y,key,x2,y2] of z.links){
   const alvo=byKey[key],gy=y+z.base;doors.set(gy*64+gx,{gx,gy,dest:[x2,y2+alvo.base],label:Lateral.nome(alvo,{gy:y2+alvo.base})})
  }
 }
}
// Passagens (MAPA, "Pisou na seta, passou"). `porta`: a última coluna. `gate`: também as casas das setas, para o herói.
const porta=(x,y)=>doors.get(y*64+x);
function gate(x,y){const o=porta(x,y);if(o||x>7&&x<56)return o;const d=x>31?1:-1,n=d>0?63-x:x;return n<Lateral.casasDaSeta(d,viewport.width,viewport.height)?porta(d>0?63:0,y):undefined}
const mesma=(a,b)=>!!a&&!!b&&a.gx===b.gx&&Math.abs(a.gy-b.gy)<Lateral.linhas;
// Caminho, Auto e empurrão não pisam nas setas, a não ser que o destino (`ate`) seja elas; quem já está nelas (`de`) só não chega mais perto da ponta.
function desvia(x,y,de,ate){const g=gate(x,y);return !!g&&!(ate&&mesma(g,gate(ate.gx,ate.gy)))&&!(mesma(g,gate(de.gx,de.gy))&&Math.abs(x-g.gx)>=Math.abs(de.gx-g.gx))}
// Só a casa é área segura. Imune por 5 s só quem chega a uma hunt com o PvP ligado, e a próxima só 1 min 30 s depois; bateu em
// qualquer coisa, acabou. Quem decide é o servidor (servidor/pvp-batalha.sql) e o jogo só mostra: world-online.js → apply (self.imune).
// nearGate guarda a regra antiga de posição, usada só para não criar Ecos e monstros de teste em cima das entradas.
function sheltered(o){const z=huntAt(o);return !z?.id}
function nearGate(o){const z=huntAt(o);return !z?.id||z.safe.some(([x,y])=>Math.max(Math.abs(x-o.gx),Math.abs(y+z.base-o.gy))<3)}
const pools=new Map();
let poolID=0;
function populateHunts(){
 pools.clear();poolID=0;chegada=null;
 for(const z of special)bando(z);
 monsters=pools.get(0);syncButton()
}
// Dungeon: as vagas do andar mudam a cada corrida (dungeon.js). O mundo online refaz a busca por índice no evento.
function repovoar(z){bando(z);if(poolID===z.id)monsters=pools.get(z.id);window.dispatchEvent(new Event('rp-map-applied'))}
// Ficha de um monstro neste mapa. No banco a vida continua nas unidades da criatura original.
function ficha(z,id,i){const cfg=Ecos.balance({...(z.noNivel?z.noNivel(id,i):MOB_TYPES[id]),zone:z.id});if(z.noNivel)cfg.units=MOB_TYPES[id].hp;return cfg}
// O nível do andar mudou com gente dentro (dungeon.js → sobe): ficha nova, no mesmo lugar e com a mesma fração de vida.
function renivelar(z){for(const m of pools.get(z.id)||[]){const f=m.hp/m.maxhp;m.cfg=ficha(z,m.id,m.index);m.baseCreature=undefined;m.maxhp=m.cfg.hp;m.hp=m.dead?0:Math.max(1,Math.round(m.maxhp*f))}}
function bando(z){
  const pack=[];
  for(const [i,id,x,y,group,seconds] of z.spawns){
   const cfg=ficha(z,id,i);
   if(!walkable(x,y)||!cfg.hp)throw Error('Posição inválida '+id+' '+x+','+y);
   const home=center(x,y);
   pack.push({uid:++uid,id,cfg,passive:!!cfg.passive,...home,home,step:null,hp:cfg.hp,maxhp:cfg.hp,flip:i%2===1,phase:i*.31,dead:false,moving:false,nextAtk:0,actionEnd:0,nextPath:0,patrolAt:Infinity,route:[],aggro:false,index:i,group,seconds});Elites.local(pack.at(-1))
  }
  pools.set(z.id,pack)
}
function everyMob(){return [...pools.values()].flat()}
function activateHunt(o){
 const next=huntAt(o)?.id??0;
 if(next===poolID||!pools.has(next))return;
 for(const m of monsters)if(!m.passive){
  m.wind=m.bite=null;m.route=[];m.pendingHit=0;m.aggro=false;m.returning=false;
  if(!m.dead)place(m,m.home.gx,m.home.gy)
 }
 poolID=next;monsters=pools.get(next);target=null;auto=false;path=[];
 syncButton()
}
function paintHunt(z){
 if(!Lateral.de(z))return;
 Lateral.desenha(ctx,z,p,camera.drawX,camera.drawY,viewport.width,viewport.height,worldTime);if(z.gvg)RPGvg.draw(ctx,z)
}
function huntCamera(z,dt,snap){
 const {x:aimX,y:aimY}=Lateral.camera(z,p,viewport.width,viewport.height);
 const k=snap?1:1-Math.exp(-dt*15),shake=samCameraOffset();
 const cx=camera.x,cy=camera.y;
 camera.x+=(aimX-camera.x)*k;camera.y+=(aimY-camera.y)*k;
 camera.drawX=juntoDoHeroi('x',cx,p.x,snap)+shake.x;camera.drawY=juntoDoHeroi('y',cy,p.y,snap)+shake.y
}
// A câmera e o herói são desenhados em pixels inteiros. Arredondados cada um por si, eles viravam o pixel em quadros diferentes e
// o herói tremia 1 px para lá e para cá enquanto andava. Quando a câmera acompanha o passo, a distância entre os dois fica
// presa num número inteiro e só muda se a câmera se afastar mais que a folga. Parado ou na ponta do mapa, vale o arredondamento comum.
const passoVisto={};
function juntoDoHeroi(e,antes,h,snap){
 const c=camera[e],v=passoVisto[e]||={h,d:null,folga:0},junto=!snap&&(c-antes)*(h-v.h)>.01,passo=Math.abs(h-v.h);v.h=h;
 if(!junto){v.d=null;v.folga=1.2;return Math.round(c)}
 v.folga=clamp(passo*.7,v.folga,2.4);// a 30 quadros por segundo cada passo é maior
 const r=Math.round(h);if(v.d===null||Math.abs(c-r-v.d)>v.folga)v.d=Math.round(c-r);
 return r+v.d
}
regionOf=o=>town(o)?'village':'front-'+locate(o)?.id;
// Os trechos (e os andares da dungeon) dividem a mesma área, mas não há caminho a pé entre eles.
mesmoTrecho=(a,b)=>{const z=huntAt(b);return !Lateral.de(z)||Lateral.faixa(z,a)===Lateral.faixa(z,b)};
zoneName=()=>{const z=huntAt(p);if(!z?.id)return Lateral.nome(z||special[0],p)+' · Zona segura';const t=Lateral.nome(z,p);return t===z.name?t:t+' · '+z.name};
updateCamera=function(dt=0,snap=false){
 const z=huntAt(p);if(!z)return;
 if(!Lateral.de(z)){if(ready&&!p.dead)travel(START,'Praça Central');return} // andar vago (mapa que saiu do jogo): volta para a cidade
 activateHunt(p);huntCamera(z,dt,snap)
};
const baseCan=canStep;
canStep=function(o,x,y,dx,dy){
 if(dx&&dy){
  if(!walkable(x+dx,y)&&!walkable(x,y+dy))return false;
 }
 if(o!==p&&o.cfg){
  const z=special[o.cfg.zone];if(!z||zones[y+dy]?.[x+dx]!==z.id)return false;
  if(z.safe.some(([a,b])=>Math.max(Math.abs(a-x-dx),Math.abs(b+z.base-y-dy))<1))return false
 }
 return baseCan(o,x,y,dx,dy)
};
function atlasState(z){
 const title=document.querySelector('.world-head h2'),legend=document.querySelectorAll('.world-legend');
 title.textContent=z.name===z.floor?z.name:z.name+' · '+z.floor;
 const q=Lateral.quadro(z,p),e=q.w>1000?.5:1,mini=document.createElement('canvas');mini.width=q.w*e;mini.height=q.h*e;$('mapOverlay').style.setProperty('--mapa',q.w/q.h);
 const c=mini.getContext('2d'),em=o=>{const [a,b]=Lateral.noQuadro(z,o);return [a*q.w,b*q.h]};c.scale(e,e);
 // Falta arte de algum trecho: pinta o que há e tenta de novo, com o mapa aberto.
 if(!Lateral.mini(c,z,p))setTimeout(()=>{if(mapOpen&&huntAt(p)===z)atlasState(z)},400);
 if(z.gvg){c.save();c.translate(...em({x:0,y:z.base*32}));RPGvg.draw(c,z,true);c.restore()}
 const dg=window.RPDungeon?.marca(z);if(dg){const [x,y]=em(dg); // letreiro no céu do trecho e um ponto roxo na porta
  c.fillStyle='#c77dff';c.strokeStyle='#1c0f26';c.lineWidth=6;c.beginPath();c.arc(x,y-18,17,0,2*Math.PI);c.fill();c.stroke();tag(c,clamp(x,330,1718),y-80,dg.nome,'#e2b8ff',46)}
 if(z.id)for(const m of monsters)if(!m.dead){
  c.fillStyle=m.cfg.boss?'#ffd765':'#fa785b';c.strokeStyle='#2b1823';c.lineWidth=3;c.beginPath();c.arc(...em(m),m.cfg.boss?10:6,0,2*Math.PI);c.fill();c.stroke()
 }
 $('atlasImage').src=mini.toDataURL();$('atlasImage').alt=z.name;
 legend[0].textContent=z.area+' · Toque no terreno para caminhar.';
 if(legend[1])legend[1].textContent=!z.id?'Fale com o mestre da Casa de Caça para viajar.':z.gvg?'':z.room?'Dourado: chefe da sala':'Vermelho: monstros · Dourado: Ecos'
}
function mapClick(e,z){
 const b=$('atlasImage').getBoundingClientRect(),[x,y]=Lateral.doQuadro(z,(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height,p);
 toggleMap(false);
 if(!z.id&&interact(center(x,y)))return;
 if(!walkable(x,y)){notify('Ponto bloqueado');return}
 if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 routeStep(center(x,y))
}

const biases=['drake','cyclops','demon','dragon','gargoyle','goblin','harpy','rider','orc','medusa','skull','skeleton','witch'];
const air=['watcher','drake','eye','harpy','imp','witch'];
const definitions=Object.create(null);
// Vida de um monstro comum por nível. Até o 20 vale a curva antiga; depois sobe 22 por nível, para a luta durar de 4 s (nível 35) a 10 s (nível 180).
const vidaBase=n=>n<=20?48+n*12+n*n*.29:404+22*(n-20);
function register(a,z){
 let u=units[a.id],n=a.level,f=a.boss?1:0;
 if(a.range>=3)a.range=Math.min(7,a.range+2);
 u.scale=Math.round(a.height/u.height*128)/128;u.four=false;u.lift=air.includes(a.key)?6:0;
 u.mirror=biases.includes(a.key);RAW[a.id]=u;
 const hp=Math.round(vidaBase(n)*(f?25:1)),dmg=Math.round((7+2.15*n)*(f?1.18:1));
 MOB_TYPES[a.id]=Object.assign(a,{front:true,zone:z.id,hp,dmg,gold:4+2*n+f*5*n,xp:22+11*n+f*(90+24*n),speed:Math.min(106,63+n*.68+(a.key==='wolf'?20:0)),bar:a.height+u.lift+7,hitW:Math.max(18,Math.round(u.width*u.scale*.46)),title:(f?'★ ':'')+a.name+' · '+n});
 definitions[a.id]={family:z.family,level:n,kind:a.kind,def:5+Math.round(n*.9)+f*5,mdef:4+Math.round(n*.7)+f*4,reflete:z.id===2?{dark:300}:undefined,resist:[{slash:-10,pierce:8},{fire:-15,ice:12},{holy:-50,dark:100,poison:50,blunt:-12},{blunt:-16,pierce:14},{ice:-12,nature:15},{poison:25,fire:-15},{fire:35,ice:-28},{dark:26,holy:-27,fire:18}][z.id]};
}
units.w_watcher={...units.w_eye};
for(const z of FRONTIERS)for(const a of z.list)register(a,z);
// Keep each camp's map coordinates and online spawn index. New residents use
// the level and reward curve of the ordinary creature in that slot.
const residents=new Map(),newUnits={"w_cerberus":{"w":128,"ax":63,"foot":97,"height":71,"width":80},"w_golem":{"w":220,"ax":109,"foot":84,"height":70,"width":67},"w_gorgon1":{"w":128,"ax":51,"foot":128,"height":77,"width":65},"w_gorgon2":{"w":128,"ax":64,"foot":128,"height":77,"width":65},"w_gorgon3":{"w":128,"ax":55,"foot":128,"height":77,"width":65}};
Object.assign(newUnits,{"w_wolf_black":{"w":158,"ax":78,"foot":113,"width":75,"height":67},"w_wolf_red":{"w":158,"ax":78,"foot":113,"width":75,"height":67},"w_wolf_white":{"w":158,"ax":78,"foot":113,"width":75,"height":67},"w_satyr1":{"w":128,"ax":61,"foot":128,"width":31,"height":75},"w_satyr2":{"w":128,"ax":56,"foot":128,"width":50,"height":89},"w_satyr3":{"w":128,"ax":63,"foot":128,"width":36,"height":76}});
// O último número, quando existe, é o nível próprio do monstro. Sem ele, vale o nível do monstro da vaga.
for(const [key,name,slot,depths,height,kind,nivel] of [
 ["satyr1","Sátiro Esmeralda","satyr",[11],40,"pierce"],
 ["satyr2","Sátiro do Eclipse","satyr",[12],44,"pierce",74],
 ["satyr3","Sátiro Flautista","satyr",[16],40,"pierce",32],
 ['golem','Golem de Pedra','gargoyle',[24],55,'blunt',62],
 ['cerberus','Cérbero','imp',[18,20],46,'pierce',158],
 ['gorgon1','Górgona da Selva','cyclops',[11],43,'poison',108],
 ['gorgon2','Górgona do Breu','cyclops',[13],43,'dark'],
 ['gorgon3','Górgona de Marfim','cyclops',[20],43,'slash']
]){
 const id='w_'+key,old=MOB_TYPES['w_'+slot];
 if(!old||old.boss||!newUnits[id])throw Error('Invalid camp '+key);
 const z=FRONTIERS[old.zone];
 units[id]=newUnits[id];
 const entry={id,key,name,level:nivel||old.level,range:1,height,kind,boss:false,skills:[]};
 register(entry,z);
 entry.speed=old.speed;entry.range=old.range;
 (z.residents??=[]).push(entry);
 for(const depth of depths)residents.set(old.id+':'+depth,id)
}
function resident(id,depth){return residents.get(id+':'+depth)||id}
// Clearance above the highest wing, tail or weapon frame. The click area is unchanged.
for(const [id,top] of Object.entries({
 w_rat:39,w_rat_gigante:47,
 w_centaur:64,w_cerberus:53,w_eye:60,w_watcher:61,w_gargoyle:70,w_harpy:59,w_skeleton:53,
 ...{"w_satyr1":48,"w_satyr2":52,"w_satyr3":48},w_golem:66,w_gorgon1:58,w_gorgon2:58,w_gorgon3:58
}))MOB_TYPES[id].labelOffset=top;
// Campos das Harpias, Coroa da Aurora e Ruínas de Cnossos: os nossos monstros em outros níveis.
// Mesma arte, sons, golpes e espólio do original (RP_VARIANTES aponta para ele); nível, vida, dano, XP e ouro seguem o nível novo.
const VARIANTES=window.RP_VARIANTES={},ESPOLIO_DE={};
for(const [id,base,name,nivel,espolio] of [
 ['w_harpy_tempestade','w_harpy','Harpia da Tempestade',96],
 ['w_satyr_ventos','w_satyr2','Sátiro dos Ventos',100],
 ['w_centaur_celeste','w_centaur','Centauro Celeste',104],
 ['w_gryphon_nuvens','w_gryphon','Grifo das Nuvens',108,'w_harpy'],
 ['w_harpy_dourada','w_harpy','Harpia Dourada',112],
 ['w_gargoyle_solar','w_gargoyle','Gárgula Solar',118],
 ['w_gryphon_aurora','w_gryphon','Grifo da Aurora',124,'w_harpy'],
 ['w_gryphon_solar','w_gryphon','Grifo Solar',130,'w_harpy'],
 ['w_satyr_atrio','w_satyr','Sátiro Arqueiro',48],
 ['w_centaur_patio','w_centaur','Centauro Jovem',16,'w_satyr'],
 ['w_cyclops_patio','w_cyclops','Ciclope Jovem',19,'w_satyr'],
 ['w_minotaur_patio','w_minotaur','Minotauro Jovem',21,'w_satyr'],
 ['w_centaur_templo','w_centaur','Centauro do Templo',23,'w_satyr3'],
 ['w_cyclops_templo','w_cyclops','Ciclope do Templo',26,'w_satyr3'],
 ['w_minotaur_templo','w_minotaur','Minotauro do Templo',28,'w_satyr3'],
 ['w_centaur_labirinto','w_centaur','Centauro de Bronze',29,'w_satyr3'],
 ['w_cyclops_labirinto','w_cyclops','Ciclope de Bronze',31,'w_satyr3'],
 ['w_minotaur_labirinto','w_minotaur','Minotauro do Labirinto',33,'w_satyr3'],
 ['w_asterio','w_minotaur','Astério',35,'w_satyr3'],
 ['w_skeleton_cripta','w_skeleton','Esqueleto da Cripta',10], // dungeon Catacumbas de Morvane (dungeon.json)
 ['w_skull_cripta','w_skull','Caveira da Cripta',12],
 ['w_rider_cripta','w_rider','Cavaleiro Sepulcral',16,'w_skeleton'],
 // [selo vigia-da-ruptura]
 ['w_eye_fenda','w_eye','Vigia da Ruptura',6,' '] // rupturas das quests (quests.json); sem espólio próprio até o dono definir a recompensa
 // [/selo vigia-da-ruptura]
 // [selo bichos-10-ao-50]
 ,['w_satyr_fenda','w_satyr','Sátiro de Pedra',20,' '],['w_cyclops_fenda','w_cyclops','Ciclope de Pedra',21,' '],
 ['w_satyr3_fenda','w_satyr3','Flautista do Teatro',25,' '],['w_mimic_fenda','w_mimic','Baú de Cena',26,' '],
 ['w_orc_fenda','w_orc','Lutador Mascarado',35,' '],['w_centaur_fenda','w_centaur','Centauro da Arena',36,' '],
 ['w_skeleton_fenda','w_skeleton','Marujo Afogado',40,' '],['w_gorgon1_fenda','w_gorgon1','Naga Pálida',41,' '],
 ['w_wolf_fenda','w_wolf','Lobisomem das Duas Luas',45,' '],['w_harpy_fenda','w_harpy','Harpia da Lua',46,' ']
 // [/selo bichos-10-ao-50]
]){
 const old=MOB_TYPES[base];if(!old||!units[base])throw Error('Variante sem original '+id);
 units[id]=units[base];
 const entry={id,key:old.key,name,level:nivel,range:1,height:old.height,kind:old.kind,boss:false,skills:old.skills.slice(0,2).map(s=>({...s}))};
 register(entry,FRONTIERS[old.zone]);
 entry.speed=old.speed;entry.range=old.range;if(old.labelOffset)entry.labelOffset=old.labelOffset;
 VARIANTES[id]=base;ESPOLIO_DE[id]=espolio||base; // espólio: o do original ou o de um monstro de nível parecido
}
// Rainha de Vorgath, a chefe do inferno (pedido do dono, 25/12/2026: "a Mulher Large Skull, será a Boss Hell"). Sala no mesmo lugar das outras
// seis (salas.js), a mais forte delas. Não tem Eco. Arte em sprites-chefes.js (arte/bichos/inferno.py e arte/chefes.py).
units.w_rainha={...units.w_eye};register({id:'w_rainha',key:'rainha',name:'Rainha de Vorgath',level:95,range:3,height:166,kind:'fire',boss:true,semEco:true,skills:[{name:'Sopro do crânio',type:'labareda'},{name:'Manto em brasa',type:'manto'},{name:'Cortejo de crânios',type:'cortejo'},{name:'Coroação',type:'coroacao'}]},FRONTIERS[5]);
definitions.w_rainha.resist={fire:75,dark:30,holy:-25,ice:-25};
const DINO_RESIST={};
// Chefes das quests: arte em sprites-quests.js, golpes em chefes-golpes.js. `quest` diz ao servidor que não são de sala (sem selo nem núcleo garantidos).
// [selo chefe-olho]
{units.q_olho={...units.w_eye};register({id:'q_olho',key:'olho',name:'Olho da Ruptura',level:6,range:2,height:36,kind:'dark',boss:true,quest:true,skills:[{name:'Encarar',type:'encarar'},{name:'Volta dos mundos',type:'ponteiro'},{name:'Chão partido',type:'placas'}]},FRONTIERS[3]);
 // A habilidade é o perigo, não a mordida: tira o quádruplo dela e demora a voltar, como nas salas (pedido do dono, 23/12/2026).
 // Vida e mordida cabem a um herói do nível da quest, sozinho e com peça comum: ferramentas/luta-quest.cjs mede.
 Object.assign(MOB_TYPES.q_olho,{hp:1800,dmg:16,magiaX:3.5,espera:[6,4.5],sobe:1});
 VARIANTES.q_olho='w_eye';ESPOLIO_DE.q_olho='';
 // [/selo chefe-olho]
 // [selo ratazana-da-ruptura]
 // A ratazana vem de outra folha (sprites-bichos.js): entra com números entre os das duas de Morvane.
 MOB_TYPES.w_rat_fenda={...MOB_TYPES.w_rat_gigante,name:'Ratazana da Ruptura',level:5,hp:118,xp:77,gold:14,dmg:16};definitions.w_rat_fenda={level:5,family:'Fera',def:9,mdef:5,kind:'pierce',resist:{fire:-15,blunt:-10,poison:30}};
 VARIANTES.w_rat_fenda='w_rat_gigante';ESPOLIO_DE.w_rat_fenda='w_rat_gigante'}
// [/selo ratazana-da-ruptura]
// [selo chefes-10-ao-50]
// Um chefe para cada ruptura do 10 ao 50, com arte, golpes e cena só dele. Vida e mordida saem de ferramentas/luta-quest.cjs: um herói do nível, sozinho.
for(const [id,key,name,level,range,kind,nomes,golpes,forca] of [
 ['q_gosma','gosma','Rei Gosma',11,2,'poison',['Cuspe cáustico','Coroa de lodo','Enchente'],['cuspe','salto','enchente'],{hp:3400,dmg:24,espera:[6,4.5]}],
 ['q_colosso','colosso','Colosso Partido',21,2,'blunt',['Martelo da forja','Núcleo partido','Tremor'],['martelo','nucleo','tremor'],{hp:4600,dmg:32,espera:[6,4.5]}],
 ['q_maestro','maestro','Maestro sem Rosto',26,4,'dark',['Dissonância','Último compasso','Holofote'],['pauta','compasso','holofote'],{hp:8400,dmg:50,espera:[5.8,4.3]}],
 ['q_campeao','campeao','Campeão Esquecido',36,2,'slash',['Talho espectral','Juízo do sol','Duelo'],['trinca','juizo','duelo'],{hp:10800,dmg:67,espera:[5.6,4.2]}],
 ['q_leviata','leviata','Leviatã Pálido',41,2,'pierce',['Maré de presas','Abismo voraz','Anéis de água'],['mare','abismo','aneis'],{hp:13500,dmg:76,espera:[5.6,4.2]}],
 ['q_fera','fera','Fera das Duas Luas',46,2,'slash',['Garras gêmeas','Eclipse duplo','Rasgo'],['cacada','eclipse','rasgo'],{hp:15300,dmg:85,espera:[5.4,4]}]
]){units[id]={...units.w_eye};register({id,key,name,level,range,height:36,kind,boss:true,quest:true,skills:nomes.map((name,i)=>({name,type:golpes[i]}))},FRONTIERS[3]);
 Object.assign(MOB_TYPES[id],{magiaX:3.5,sobe:1},forca);VARIANTES[id]='w_eye';ESPOLIO_DE[id]=''}
// A ratazana engolida e a gosma vêm da folha dos bichos (sprites-bichos.js), como as de Morvane e do esgoto.
MOB_TYPES.w_ratazana_fenda={...MOB_TYPES.w_rat_gigante,name:'Ratazana Engolida',level:10,hp:197,xp:132,gold:24,dmg:28};definitions.w_ratazana_fenda={level:10,family:'Fera',def:14,mdef:11,kind:'poison',resist:{fire:-25,poison:60,slash:10}};
VARIANTES.w_ratazana_fenda='w_rat_gigante';ESPOLIO_DE.w_ratazana_fenda=' ';
MOB_TYPES.w_slime_fenda={...MOB_TYPES.w_slime,name:'Gosma da Ruptura',level:10,hp:197,xp:132,gold:24,dmg:28};definitions.w_slime_fenda={level:10,family:'Gosma',def:14,mdef:11,kind:'poison',resist:{poison:60,pierce:20,fire:-25,ice:-15}};
VARIANTES.w_slime_fenda='w_slime';ESPOLIO_DE.w_slime_fenda=' ';
// [/selo chefes-10-ao-50]
// [selo chefe-15]
// Vale dos Dinossauros (15): o Tirano e os dois bichos de lá, com a arte do pacote do dono (sprites-dinos.js) em outra cor. Som: do lagarto e da caveira.
for(const [id,name,level,range,height,kind,base,resist,skills] of [
 ['w_raptor_fenda','Raptor Jovem',15,1,50,'slash','liz',{ice:-18,nature:10},[{name:'Bote',type:'slash'},{name:'Garra em foice',type:'slash'}]],
 ['w_dilo_fenda','Dilofossauro Jovem',16,4,54,'poison','w_skull',{poison:40,ice:-18,blunt:-8},[{name:'Cuspe ácido',type:'poison'}]]
]){units[id]={...units.w_eye};register({id,key:'dino',name,level,range,height,kind,boss:false,skills},FRONTIERS[1]);units[id].lift=0;MOB_TYPES[id].range=range;VARIANTES[id]=base;ESPOLIO_DE[id]=' ';DINO_RESIST[id]=resist}
units.q_tirano={...units.w_eye};register({id:'q_tirano',key:'tirano',name:'Tirano do Vale',level:16,range:2,height:36,kind:'pierce',boss:true,quest:true,skills:[{name:'Direto de ferro',type:'direto'},{name:'Fratura do vale',type:'fratura'},{name:'Debandada',type:'debandada'}]},FRONTIERS[3]);
Object.assign(MOB_TYPES.q_tirano,{magiaX:3.5,sobe:1,hp:4300,dmg:28,espera:[6,4.5]});VARIANTES.q_tirano='w_eye';ESPOLIO_DE.q_tirano='';
// [/selo chefe-15]
// Bichos da ruptura dos dinossauros (evento, rupturas.json): arte em sprites-dinos.js (arte/dinos/dinos.py), golpes do T-Rex em chefes-golpes.js.
// O nível aqui é só o da ficha do catálogo: dentro do evento cada herói enfrenta todos no próprio nível (RPRuptura.noNivel).
// Cada linha: id, nome, alcance, altura, dano, de quem vêm o som e o espólio, elementos, golpes.
const DINOS={};
// Poses de golpe que só alguns chefes têm, além de attack e attack2.
const RP_POSES=window.RP_POSES={d_rex:['rugido','investida']};
for(const [id,name,range,height,kind,base,resist,skills] of [
 ['d_raptor','Raptor do Vale',1,44,'slash','liz',{ice:-18,nature:10},[{name:'Bote',type:'slash'},{name:'Garra em foice',type:'slash'}]],
 ['d_dilo','Dilofossauro',4,48,'poison','w_skull',{poison:40,ice:-18,blunt:-8},[{name:'Cuspe ácido',type:'poison'}]],
 ['d_trik','Tricerátops',1,56,'blunt','w_minotaur',{pierce:14,slash:8,magic:-15,ice:-10},[{name:'Chifrada',type:'blunt'},{name:'Pisada',type:'blunt'}]],
 ['d_rex','T-Rex Rubro',2,118,'pierce','w_dragon',{fire:20,ice:-20,blunt:-8},[{name:'Bote do Rubro',type:'bote'},{name:'Pisão',type:'pisao'},{name:'Rugido da caldeira',type:'rugido'},{name:'Investida',type:'investida'},{name:'Fúria do Rubro',type:'estouro'}]]
]){
 units[id]={...units.w_eye};register({id,key:'dino',name,level:30,range,height,kind,boss:id==='d_rex',skills},FRONTIERS[1]);
 units[id].lift=0;MOB_TYPES[id].range=range;if(id==='d_trik')MOB_TYPES[id].speed=66;DINOS[id]=resist; // o passo do tricerátops é curto: a 66 px por segundo o pé não escorrega
 VARIANTES[id]=base;ESPOLIO_DE[id]={liz:'liz',w_skull:'liz',w_minotaur:'lance'}[base]||'';
}
// [selo dungeons-tres]
// Os 12 monstros das três dungeons (dungeon.json), desenhados pelo dono (arte em sprites-dungeons.js, arte/bichos/dungeons.py). O nível daqui é só o da
// ficha do catálogo: na dungeon todos vêm no nível do mais alto da party (noNivel). O som é o de um bicho parecido e o espólio é o que já caía ali.
// Cada linha: id, nome, alcance, altura, dano, velocidade, de quem vem o som, de quem vem o espólio, do que é feito o golpe, do que se defende, golpes.
const DGS={};
for(const [id,name,range,height,kind,speed,som,espolio,ataque,resist,skills] of [
 ['cp_sino','Sino Voraz',1,37,'pierce',70,'w_mimic','w_skull',{pierce:70,dark:30},{blunt:-20,holy:-25,pierce:20,dark:30},[{name:'Mordida de bronze',type:'pierce'}]],
 ['cp_pavio','Pavio Fúnebre',4,39,'fire',64,'inf_vela','w_skull',{fire:75,dark:25},{ice:-30,holy:-20,fire:55,dark:20},[{name:'Fogo fúnebre',type:'fire'}]],
 ['cp_gargula','Gárgula do Coro',1,44,'blunt',66,'w_golem','w_gargoyle',{blunt:70,poison:30},{poison:40,fire:-20,pierce:15,blunt:-15},[{name:'Punho do coro',type:'blunt'}]],
 ['cp_sineiro','O Último Sineiro',2,66,'blunt',70,'w_minotaur','w_skeleton',{blunt:70,dark:30},{holy:-25,blunt:-15,pierce:30,dark:40},[{name:'Dobre dos Mortos',type:'dobre'},{name:'Sinos do alto',type:'sinos'},{name:'Pêndulo',type:'pendulo'}]],
 ['ea_pinca','Pinça Rubra',1,39,'slash',80,'liz','w_skeleton',{slash:70,blunt:30},{blunt:-25,ice:-15,slash:30},[{name:'Tesoura rubra',type:'slash'}]],
 ['ea_draco','Draco de Sal',4,38,'ice',60,'w_slime_azul','w_skull',{ice:65,pierce:35},{fire:-30,pierce:-15,ice:50},[{name:'Jato de sal',type:'ice'}]],
 ['ea_cofre','Cofre Náufrago',1,34,'pierce',78,'w_mimic','w_golem',{pierce:65,dark:35},{holy:-20,fire:-25,dark:25},[{name:'Mordida do cofre',type:'pierce'}]],
 ['ea_mordran','Mordran, Rei da Maré',2,63,'blunt',72,'w_cyclops','w_golem',{blunt:60,ice:40},{fire:-20,slash:-15,ice:40,blunt:15},[{name:'Dilúvio do Rei',type:'diluvio'},{name:'Âncora arrastada',type:'arrasto'},{name:'Ressaca',type:'ressaca'}]],
 ['nx_errante','Errante',1,42,'slash',56,'pg_putrido','w_orc',{slash:100},{holy:-30,fire:-20,dark:30,poison:45},[{name:'Unhas podres',type:'slash'}]],
 ['nx_veloz','Rasga-carne',1,41,'slash',110,'inf_retorcido','w_orc',{slash:65,pierce:35},{holy:-25,fire:-20,dark:25,poison:35},[{name:'Rasgo',type:'slash'}]],
 ['nx_cuspidor','Cuspidor',4,42,'poison',60,'pg_inchado','w_witch',{poison:100},{holy:-20,fire:-30,poison:60},[{name:'Cuspe de praga',type:'poison'}]],
 ['nx_baltor','Baltor, o Voraz',2,62,'poison',66,'w_golem','w_orc',{poison:70,blunt:30},{holy:-25,fire:-15,poison:65,dark:30},[{name:'Vômito corrosivo',type:'regurgito'},{name:'Bolhas da praga',type:'bolhas'},{name:'Fome',type:'fome'}]]
]){const boss=skills.length>2;
 units[id]={...units.w_eye};register({id,key:'dungeon',name,level:30,range,height,kind,boss,...(boss?{quest:true}:{}),skills},FRONTIERS[3]); // quest: vida de chefe e saque de Premier de dungeon, como os sete das rupturas
 units[id].lift=0;Object.assign(MOB_TYPES[id],{range,speed},boss?{magiaX:2,sobe:1,espera:[6,4.5]}:{});VARIANTES[id]=som;ESPOLIO_DE[id]=espolio;DGS[id]={ataque,resist};
}
// [/selo dungeons-tres]
// [selo hunts-novas]
// Hunts de dados (hunts.json): nível, vida, dano, passo, golpe, fraquezas e espólio de cada monstro vêm de lá; o desenho, de sprites-hunts.js
// (arte/bichos/hunts.py). Todos têm só o ataque básico (basico: quem atira não solta o golpe de área).
const HUNTS=window.RP_HUNTS=/* @json hunts.json */null;
// Fraqueza, resistência e imunidade viram a tabela de sempre. "fisico" e "magia" valem pelo grupo inteiro (RP_TIPOS, também na tela).
const TIPOS=window.RP_TIPOS={fisico:['slash','pierce','blunt','physical'],magia:['magic','fire','ice','holy','dark','nature','poison']};
const HUNT_FICHA={};
for(const [id,m] of Object.entries(HUNTS.monstros)){
 const resist={};for(const [lista,v] of [[m.resiste,HUNTS.regra.resistencia],[m.fraco,HUNTS.regra.fraqueza],[m.imune,HUNTS.regra.imunidade]])for(const k of lista)for(const t of TIPOS[k]||[k])resist[t]=v;
 units[id]={...units.w_eye};register({id,key:'hunt',name:m.nome,level:m.nivel,range:1,height:40,kind:m.tipo,boss:false,skills:[{name:m.golpe,type:m.alcance>1?'bolt':'contact'}]},FRONTIERS[4]);
 const c=MOB_TYPES[id];units[id].lift=0;
 Object.assign(c,{basico:true,golpe:m.golpe,range:m.alcance,speed:m.vel,cadencia:m.cadencia,mantem:m.mantem,hp:Math.round((vidaBase(m.nivel)+80)*m.vida)-80,xp:Math.round(c.xp*m.xp),dmg:Math.round(c.dmg*m.dano)});
 VARIANTES[id]=m.som;ESPOLIO_DE[id]=' ';HUNT_FICHA[id]={ataque:m.ataque,resist,family:HUNTS.hunts[m.hunt].familia};
}
// Imunidade de um grupo inteiro (Cais: físico; Fundição: magia): o servidor diz se vale 100 ou menos (calibragem.json → imunidade), sem publicar o site.
window.RP_IMUNIDADE=v=>{if(!Number.isFinite(v))v=HUNTS.regra.imunidade;for(const [id,m] of Object.entries(HUNTS.monstros)){const r=window.rupteryaRPG?.monsterTypes?.[id]?.resist;if(r)for(const g of m.imune)for(const t of TIPOS[g]||[])r[t]=v}};
// [/selo hunts-novas]
// Os três assassinos das rupturas de pesadelo (rupturas.json), desenhados pelo dono: arte em sprites-pesadelos.js, golpes em golpes-pesadelos.js, cenas em
// efeitos-pesadelos.js. O nível daqui é só o da ficha: na ruptura cada herói enfrenta o chefe no próprio nível. Só existem na ruptura, sem peça própria.
// Cada linha: id, nome, dano, velocidade, do que é feito o golpe, do que se defende, golpes. acelera: quanto a marcha cresce até a vida acabar.
const PESADELOS={};
for(const [id,name,kind,speed,ataque,resist,skills,mais] of [
 ['q_carrasco','O Algoz do Lago','blunt',62,{blunt:100},{ice:30,dark:15,fire:-20,holy:-15},[['Passos Implacáveis','marcha'],['Sentença','execucao'],['Água morta','presenca'],['Passos Implacáveis','marchaferida']],{acelera:.9}],
 ['q_tecelao','O Pesadelo','dark',72,{slash:50,dark:50},{dark:35,poison:10,holy:-25,fire:-10},[['Três Tesouradas','garras'],['Sono Profundo','sono'],['Pesadelo Compartilhado','pesadelo']],{}],
 ['q_acougueiro','O Açougueiro','slash',70,{slash:75,fire:25},{fire:25,blunt:10,ice:-20,pierce:-10},[['Motor Ligado','motor'],['Serra Descontrolada','serra'],['Caçada em zigue-zague','zigue'],['Caçada em zigue-zague','zigue2']],{}]
]){
 units[id]={...units.w_eye};register({id,key:'pesadelo',name,level:30,range:2,height:36,kind,boss:true,quest:true,skills:skills.map(([name,type])=>({name,type}))},FRONTIERS[3]);
 units[id].lift=0;Object.assign(MOB_TYPES[id],{speed,magiaX:2,sobe:1,espera:[6,4.5],...mais});VARIANTES[id]='w_eye';ESPOLIO_DE[id]='';PESADELOS[id]={ataque,resist};
}
Object.assign(RP_POSES,{q_carrasco:['walk']});
// +100 de vida (80 unidades; a vida na tela é 1,25 × unidades) em todo monstro comum das hunts. Chefes e moradores ficam como estão.
// Faixas das hunts do começo: Galerias do Esgoto 1–10, Bosque de Sylvaren 10–20 e Átrio do Sol 30–50 (o Sátiro do Átrio, 48, é variante acima).
// Vida, dano, ouro e XP seguem a mesma curva de register; as defesas, em installCombat (NIVEL_HUNT).
const NIVEL_HUNT={w_slime:10,liz:12,kob:18,w_wolf:20,lance:32,pal:38,hammer:44};
for(const [id,n] of Object.entries(NIVEL_HUNT))Object.assign(MOB_TYPES[id],MOB_TYPES[id].title&&{title:MOB_TYPES[id].title.replace(/\d+$/,n)},{level:n,hp:Math.round(vidaBase(n)),dmg:Math.round(7+2.15*n),gold:4+2*n,xp:22+11*n});
for(const m of new Set(Object.values(MOB_TYPES)))if(m.hp&&!m.passive&&!m.boss)m.hp+=80;
// O mesmo monstro em outro nível (dungeons, a partir do 20): vida, dano, ouro, XP e defesas da curva das hunts. Igual a bicho_no_nivel, em
// servidor/saque-e-dungeon.sql. A ficha no nível novo entra em monsterTypes como 'id@nível', com os elementos do original.
function noNivel(id,n){
 const T=window.rupteryaRPG.monsterTypes,a=MOB_TYPES[id],ficha=id+'@'+(n=Math.max(20,n)),d=k=>Math.floor((k*n+5)/10);
 T[ficha]??={...T[id],level:n,...RPDefesas.doMonstro(id,5+d(9),4+d(7),MOB_TYPES[id]?.boss)};
 return {...a,ficha,level:n,hp:484+22*(n-20),dmg:Math.round(7+2.15*n),gold:4+2*n,xp:22+11*n,title:a.name+' · '+n}
}

const villagers=[['alchemist','Alquimista',12,68,46],['blacksmith','Ferreiro',16,72,39],['enchanter','Encantadora',22,68,45]];
for(const [k,name,x,y,h] of villagers){
 const id='w_'+k,u=units[id];u.scale=h/u.height;u.four=false;RAW[id]=u;
 MOB_TYPES[id]={front:true,passive:true,name,hp:1,range:0,xp:0,gold:0,dmg:0,speed:0,zone:-1,bar:h+6};
}
// O lugar de cada morador na cidade vem de lateral.js (Lateral.moradores).
const hosts=[
 {id:'w_blacksmith',name:'Ferreiro',bar:47},
 {id:'w_alchemist',name:'Alquimista',bar:54},
 {id:'w_enchanter',name:'Encantadora',bar:54},
 {id:'w_hunt',name:'Casa de Caça',bar:55},
 {id:'w_quests',name:'Cartógrafa',bar:52}, // a Cartógrafa (quests.js); o desenho dela fica em lateral-gente.js
 {id:'w_depot',name:'Depot',bar:42} // o baú da conta (depot.js); o desenho dele fica em lateral.js
];
units.w_hunt={...units.w_blacksmith};
RAW.w_hunt=units.w_hunt;
MOB_TYPES.w_hunt={front:true,passive:true,name:'Casa de Caça',hp:1,range:0,xp:0,gold:0,dmg:0,speed:0,zone:-1,bar:55};
MOB_TYPES.w_depot={...MOB_TYPES.w_hunt};MOB_TYPES.w_quests={...MOB_TYPES.w_hunt};
for(const h of hosts)Object.assign(MOB_TYPES[h.id],{name:h.name,bar:h.bar,town:true});
// chegada: setas em que ele está sem ter andado até elas; só atravessa se for para a ponta. espera: passagem fechada em que ele está; abriu, atravessa.
let chegada=null,espera=null;
function chegou(){const o=gate(p.gx,p.gy);chegada=o?{o,gx:p.gx}:null;espera=null}
function travel(point,name,de){
 if(!ready||p.dead)return;
 if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 if(!Lateral.de(huntAt(center(...point)))){point=START;name='Praça Central'} // andar vago: vai para a cidade
 const destination=huntAt(center(...point));
 if(!destination||!destination.solid.includes('0')){notify('Sem piso livre no destino');return}
 if(window.RPDungeon?.zona(destination.id)&&RPDungeon.daQuest())name=Lateral.nome(destination,center(...point)); // na ruptura cada trecho tem nome
 clearEvents();window.RPCombat?.reset();window.RPClassFX?.clear();activateHunt(center(...point));
 const q=nearestFree(p,center(...point));if(!q)return;
 clearSam();keys={};target=null;auto=false;path=[];walkGoal=clickMark=pendingDir=null;
 shots=[];particles=[];floaters=[];p.pendingHit=null;p.slowUntil=0;place(p,q.gx,q.gy);
 chegou();portalLock=worldTime+.35;
 window.RPClassFX?.teleport(q.x,q.y);
 window.dispatchEvent(new CustomEvent('rp-hunt-travel',{detail:de?{...q,de}:q}));
 syncButton();updateCamera(0,true);updateUI();notify(name);log(name,'good')
}
function cross(){
 if(!p||p.dead||p.step||p.samDash)return;
 const o=gate(p.gx,p.gy);if(!o){chegada=espera=null;return}
 if(worldTime<portalLock||mesma(chegada?.o,o)&&Math.abs(p.gx-o.gx)>=Math.abs(chegada.gx-o.gx))return;
 if(window.RHUNT?.sozinho?.()){chegada={o,gx:p.gx};return}
 if(window.RPDungeon?.barra(o,mesma(espera,o))){espera=o;return}
 travel(o.dest,o.label,{x:p.x,y:p.y})
}
// Letreiro em pixel art: miolo com o tijolo do tileset das ruínas, moldura de pedra areia com luz de cima,
// pregos dourados e uma gema na cor do destino. Fica guardado por texto, cor e tamanho.
const signCache=new Map();
function signArt(text,color,size){
 // A placa é desenhada em 2x (o mundo já é ampliado 2x): moldura em blocos de 2 px e letra Jersey nítida em tamanho nativo.
 const px=10*Math.max(2,Math.round(size*1.8/10)),font=px+'px Jersey, monospace',fontOk=!document.fonts||document.fonts.check(font);
 if(!fontOk)document.fonts.load(font).catch(()=>{});
 const ready=placaTijolo.complete&&placaTijolo.naturalWidth>0,key=text+'|'+color+'|'+size+'|'+ready+fontOk+RPIdioma.atual;
 let hit=signCache.get(key);if(hit)return hit;
 const probe=document.createElement('canvas').getContext('2d');
 probe.font=font;const tw2=Math.ceil(probe.measureText(text).width),tw=Math.ceil(tw2/2),th=Math.ceil(px*.42);
 const gem=5,pad=6,w=tw+2*(pad+gem+4)+6,h=th+12,cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;
 const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.scale(2,2);
 const R=(x,y,a,b,f)=>{g.fillStyle=f;g.fillRect(x,y,a,b)};
 // Contorno escuro da própria cor (sem preto puro), cantos chanfrados.
 R(1,0,w-2,h,'#2b2116');R(0,1,w,h-2,'#2b2116');
 // Moldura de pedra areia: topo claro, base escura.
 R(1,1,w-2,h-2,'#c9bb82');R(2,1,w-4,1,'#e9dfae');R(1,2,1,h-4,'#ddd29c');R(2,h-2,w-4,1,'#8f7f55');R(w-2,2,1,h-4,'#a8995f');
 // Miolo com o tijolo do jogo, escurecido para o texto ler bem.
 const ix=3,iy=3,iw=w-6,ih=h-6;R(ix-1,iy-1,iw+2,ih+2,'#4a3a2a');
 if(ready){g.save();g.beginPath();g.rect(ix,iy,iw,ih);g.clip();for(let y=iy-((iy)%12);y<iy+ih;y+=12)for(let x=ix-((y/12|0)%2)*64;x<ix+iw;x+=128)g.drawImage(placaTijolo,x,y);
  g.globalCompositeOperation='multiply';R(ix,iy,iw,ih,'#6c6052');g.restore()}
 else R(ix,iy,iw,ih,'#4c4237');
 R(ix,iy,iw,1,'#2e251b');R(ix,iy+ih-1,iw,1,'#6e604a');
 // Pregos dourados nos cantos.
 for(const [x,y] of [[ix+1,iy+1],[ix+iw-3,iy+1],[ix+1,iy+ih-3],[ix+iw-3,iy+ih-3]]){R(x,y,2,2,'#f0cf72');R(x+1,y+1,1,1,'#9a7432')}
 // Gemas na cor do destino, com brilho em cima e borda mais escura da mesma cor.
 const dark=shade(color,-.45),light=shade(color,.45),cy=(h>>1)-2;
 for(const gx of [ix+pad,w-ix-pad-gem]){for(let r=0;r<gem;r++){const half=r<3?r:4-r;R(gx+2-half,cy+r,half*2+1,1,color)}R(gx+2,cy,1,1,light);R(gx+1,cy+1,1,1,light);R(gx+2,cy+4,1,1,dark);R(gx+3,cy+3,1,1,dark)}
 // Texto sem pixels semitransparentes: sombra de 1 px do mundo e letra creme.
 g.setTransform(1,0,0,1,0,0);
 const H=h*2,t=document.createElement('canvas');t.width=tw2+2;t.height=H;const k=t.getContext('2d');k.font=font;k.textBaseline='alphabetic';k.fillStyle='#fff';
 const base=Math.round(H/2+px*.3);k.fillText(text,1,base);
 const d=k.getImageData(0,0,t.width,t.height),on=(x,y)=>d.data[(y*t.width+x)*4+3]>=128,ox=(w*2-tw2>>1)-1,mid=base-Math.round(px*.3);
 const P=(x,y,f)=>{g.fillStyle=f;g.fillRect(x,y,1,1)};
 for(let y=0;y<H-2;y++)for(let x=0;x<t.width;x++)if(on(x,y))P(ox+x,y+2,'#1d150d');
 for(let y=0;y<H;y++)for(let x=0;x<t.width;x++)if(on(x,y))P(ox+x,y,y<mid?'#fbf0cf':'#ecd9a6');
 hit={cv,w,h};signCache.set(key,hit);if(signCache.size>160)signCache.delete(signCache.keys().next().value);return hit
}
function shade(hex,k){
 const n=parseInt(hex.slice(1,7),16),f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)));
 return '#'+[n>>16,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('')
}
function tag(c,x,y,text,color='#f4db9d',size=11){
 const s=signArt(text,color,size);
 c.save();c.imageSmoothingEnabled=false;c.drawImage(s.cv,Math.round(x-s.w/2),Math.round(y-s.h/2),s.w,s.h);c.restore()
}
let shop,shopWasPaused,shopFocus;
// O balcão mostra o canto do morador na casa e a mesma sequência de repouso dele.
function balcao(id){
 const cena=$('vt-scene')
 if(shop.dataset.merchant===id)return
 shop.dataset.merchant=id
 cena.hidden=!id
 if(id)pintaCena(cena,id)
}
// O canto do morador na casa, com ele respirando: no cabeçalho da loja e no balcão da venda (vender.js).
function pintaCena(cena,id){
 if(!cena.firstElementChild)cena.append(document.createElement('i'))
 const frame=RAW[id].anims.idle
 const canto={w_blacksmith:0,w_alchemist:1,w_enchanter:2}[id]
 const sprites=cena.firstElementChild
 cena.style.backgroundImage='url("'+BALCAO_ARTE+'")'
 cena.style.backgroundPosition=(-canto*180)+'px 0'
 sprites.style.backgroundImage='url("'+frame.src+'")'
 sprites.style.width=frame.w+'px'
 sprites.style.setProperty('--frames',frame.n)
 sprites.style.setProperty('--end',-frame.n*frame.w+'px')
 sprites.style.setProperty('--cycle',(frame.n/7)+'s')
}
function openWindow(title,subtitle,id=''){
 balcao(id)
 if(shop.hidden){
  shopWasPaused=paused;shopFocus=document.activeElement;
  keys={};pendingDir=walkGoal=clickMark=null;path=[];auto=false;target=null;
  if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 }
 paused=true;shop.hidden=false;
 $('vt-title').textContent=title;$('vt-sub').textContent=subtitle;
 coinText($('vt-funds'),p.gold.toLocaleString('pt-BR')+' ouro');$('vt-rows').replaceChildren();$('vt-msg').textContent='';
 $('vt-close').focus({preventScroll:true})
}
function closeWindow(){window.RPCadeado?.fecha();
 if(shop.hidden)return;
 shop.hidden=true;paused=shopWasPaused||mapOpen;keys={};pendingDir=null;shopFocus?.focus?.({preventScroll:true})
}
// Escreve um valor em ouro com a moeda desenhada; a palavra "ouro" fica no texto para leitores de tela. Em outra língua a frase é traduzida inteira
// antes do corte: aos pedaços, "Faltam 305 ouro para tirar." saía "305 to go".
const OURO={pt:/( (?:de )?ouro\b)/,en:/( gold\b)/,es:/( (?:de )?oro\b)/,ru:/( золота)/,zh:/(金币)/};
function coinText(el,text){
 const I=window.RPIdioma,l=I?.atual||'pt',pt=String(text).split(OURO.pt),fora=l==='pt'?[]:I.T(String(text)).split(OURO[l]),t=fora.length>1?fora:pt;
 el.replaceChildren();
 t.forEach((s,k)=>{
  if(!s)return;const n=document.createTextNode(s);if(t===fora)I.pronto(n,pt.length===t.length?pt[k]:k?'':String(text));
  if(k%2){const c=document.createElement('i'),sr=document.createElement('span');c.className='rk-moeda';c.setAttribute('aria-hidden','true');sr.className='rk-sr';sr.append(n);el.append(c,sr)}else el.append(n)
 })
}
window.rkCoin=coinText;
function row(name,note,label,fn,off=false,item=null){
 const line=document.createElement('div');line.className='vt-row';
 const copy=document.createElement('div'),title=document.createElement('b'),info=document.createElement('small');
 title.textContent=name;info.textContent=note;copy.append(title,info);
 if(item?.rk){const art=document.createElement('i');art.className='rk-arte rk-'+item.rk;line.append(art)}
 else if(item?.kit){const slot=document.createElement('span');slot.className='rk-casa';slot.append(Armory.icon(item));line.append(slot)}else if(item){
  const icon=document.createElement('i');icon.className='rp-item-icon';icon.style.backgroundPosition=(item.index%8/7*100)+'% '+(Math.floor(item.index/8)/3*100)+'%';line.append(icon)
 }
 line.append(copy);
 if(label){
  const button=document.createElement('button');button.type='button';coinText(button,label);button.disabled=!!off;
  if(/ ouro$/.test(label))button.className=label[0]==='+'?'rk-vende':'rk-compra';
  button.onclick=fn
  if(item&&/ ouro$/.test(label))button.setAttribute('aria-label',(label[0]==='+'?'Vender ':'Comprar ')+name+' por '+label.replace(/^\+/,''))
  line.append(button)
 }
 $('vt-rows').append(line)
}
// Quantidades diferentes na mesma linha. Cada botão mantém sua ação original.
// Os serviços de um morador em botões grandes: [desenho de ferreiro-arte.js, nome, o que tem lá dentro, abrir].
function portas(lista){
 const g=document.createElement('div');g.className='vt-portas';
 for(const [desenho,nome,nota,fn] of lista){
  const b=document.createElement('button'),i=document.createElement('i'),t=document.createElement('b'),s=document.createElement('small');b.type='button';b.className='vt-porta';b.dataset.porta=desenho;
  i.style.backgroundImage='url('+FERREIRO_ARTE.src+')';i.style.setProperty('--n',FERREIRO_ARTE.nomes.indexOf(desenho));t.textContent=nome;s.textContent=nota;b.append(i,t,s);b.onclick=()=>{closeWindow();fn()};g.append(b)
 }
 $('vt-rows').append(g)
}
function mostrarPrecos(linha,...lotes){
 const unidade=linha.querySelector('button'),par=document.createElement('div')
 par.className='rk-par'
 for(const [b,n] of [[unidade,1],...lotes]){
  const valor=b.textContent
  const tag=document.createElement('span')
  tag.className='vt-qty'
  tag.textContent='×'+n
  b.setAttribute('aria-label','Comprar '+n+' × '+linha.querySelector('b').textContent+' por '+valor)
  b.prepend(tag)
  par.append(b)
 }
 linha.append(par)
}
let lojaAberta='';
function trade(id,status=''){
 const r=window.rupteryaRPG,bag=r.bag(),gear=r.equipment(),cap=r.stats().capacity,owner=p;
 const at=i=>Armory.book.get(i)||r.items.find(a=>a.id===i);
 const market={w_alchemist:['Poções','Alquimista · Cidade'],w_enchanter:['Encantamento','Encantadora · Cidade'],w_blacksmith:['Ferreiro','Cidade']};
 // Vendeu ou trancou: a lista volta na mesma altura, para seguir vendendo dali.
 const topo=!shop.hidden&&lojaAberta===id?$('vt-rows').scrollTop:0;lojaAberta=id;requestAnimationFrame(()=>{if(topo&&lojaAberta===id&&!shop.hidden)$('vt-rows').scrollTop=topo});
 openWindow(...market[id],id);
 let busy=false;
 const refresh=msg=>{trade(id,msg);updateUI();window.rpSaveTown?.()};
 const price=i=>i.level===1?24:85;
 const commit=(cost,next,msg,qty,op,data)=>{
   if(p!==owner||p.dead||shop.hidden||!town(p))return closeWindow();
   if(window.RPWorld?.live()){
     if(busy)return;busy=true;
     return window.RPWorld.doing(op,data).then(a=>{busy=false;if(p!==owner||shop.hidden)return;if(!a.erro)log(msg,'good');refresh(a.erro?Armory.problem(a.erro):msg)},()=>{busy=false;if(p===owner&&!shop.hidden)refresh('Sem resposta do servidor. Tente de novo.')})
   }
   if(cost>p.gold)return refresh('Ouro insuficiente.');
   if(next&&Armory.used(next)>cap&&Armory.used(next)>=Armory.used(bag))return refresh('Mochila cheia.');
   if(bag.join('|')!==r.bag().join('|')||JSON.stringify(gear)!==JSON.stringify(r.equipment()))return refresh('A mochila mudou. Confira os itens.');
   if(next&&!r.restore({bag:next,equipment:gear}))return refresh('A troca não foi concluída.');
   p.gold-=cost;p.pots+=qty||0;log(msg,'good');refresh(msg)
 };
 if(id==='w_alchemist'){
   // Pequena de vida: contador `pots`, 22 a cada 5. As outras vão para a mochila; média e grande pedem nível. Até 100 por compra.
   const conta=x=>x==='pocoes'?p.pots:bag.filter(i=>i===x).length;
   const lote=(texto,fn,off)=>{const b=document.createElement('button');b.type='button';b.className='rk-compra';coinText(b,texto.toLocaleString('pt-BR')+' ouro');b.disabled=off;b.onclick=fn;return b};
   // Repor: completa até 100 as poções que estão na barra (teclas 1 e 2), numa compra só. Sem ouro para tudo, compra o que der, a de vida primeiro.
   const META=100,falta=[];let resta=p.gold,lugar=cap-Armory.used(bag);
   for(const x of new Set(window.RPConsumiveis?.agora()||[])){
    const i=at(x==='pocoes'?'pocao-de-vida':x),tem=conta(x),preco=x==='pocoes'?4.4:i?.price;if(!i||!preco||p.level<(i.level||1))continue;
    let n=Math.max(0,Math.min(META-tem,Math.floor(resta/preco)));while(n>0&&x==='pocoes'&&precoVidaPequena(n)>resta)n--;
    if(x!=='pocoes'&&!tem&&n&&lugar--<1)n=0;const custo=x==='pocoes'?precoVidaPequena(n):n*i.price;resta-=custo;falta.push({x,i,tem,n,custo})
   }
   if(window.RPWorld?.live()&&falta.length){
    const custo=falta.reduce((a,f)=>a+f.custo,0),cheias=falta.every(f=>f.tem>=META);
    const repor=async()=>{if(busy)return;busy=true;const dono=p,feito=[];let erro='';
     for(const f of falta.filter(f=>f.n)){try{const a=await RPWorld.doing(f.x==='pocoes'?'comprar_pocao':'comprar',f.x==='pocoes'?{quantas:f.n}:{item:f.x,quantas:f.n});if(a.erro){erro=Armory.problem(a.erro);break}feito.push(f.n+' × '+f.i.name)}catch{erro='Sem resposta do servidor. Tente de novo.';break}}
     busy=false;if(p!==dono||shop.hidden)return;const m=(feito.length?feito.join(' e ')+(erro?'. ':''):'')+erro;if(feito.length)log(feito.join(' e ')+' na mochila','good');refresh(m)};
    row('Repor a barra',cheias?'As poções das teclas 1 e 2 já estão com '+META+' cada.':falta.map(f=>f.i.name+' '+f.tem+(f.n?' → '+(f.tem+f.n):'')).join(' · '),custo?custo.toLocaleString('pt-BR')+' ouro':'Repor',repor,!custo,falta[0].x==='pocoes'?{rk:'pocao-vida'}:falta[0].i);
    $('vt-rows').lastElementChild.classList.add('vt-catalogo')
   }
   // Quantas o herói já tem, no canto do ícone, como na mochila.
   const temNoCanto=x=>{const c=$('vt-rows').lastElementChild.querySelector('.rk-casa,.rk-arte'),n=conta(x);if(c&&n){const b=document.createElement('span');b.className='vt-tem';b.textContent=n;b.title='Você tem '+n;c.append(b)}};
   const pequena=n=>()=>commit(precoVidaPequena(n),null,n+(n===1?' poção comprada':' poções compradas')+' · −'+precoVidaPequena(n)+' ouro',n,'comprar_pocao',{quantas:n});
   row('Poção de Vida Pequena',RPPocao.texto('pocoes'),'5 ouro',pequena(1),p.gold<5,{rk:'pocao-vida'});
   mostrarPrecos($('vt-rows').lastElementChild,[lote(22,pequena(5),p.gold<22),5],[lote(440,pequena(100),p.gold<440),100]);temNoCanto('pocoes');
   for(const id of ['pocao-de-vida-media','pocao-de-vida-grande','pocao-de-mana','pocao-de-mana-media','pocao-de-mana-grande']){
    const i=at(id);if(!i)continue;
    const efeito=i.values.heal?RPPocao.texto(id):'Recupera '+i.values.refill+' de mana',baixo=p.level<(i.level||1);
    const nota=(baixo?'Nível '+i.level+' · ':i.level>1?'Nv. '+i.level+' · ':'')+efeito;
    const compra=q=>()=>commit(i.price*q,bag.concat(Array(q).fill(id)),q+' × '+i.name+' na mochila · −'+(i.price*q).toLocaleString('pt-BR')+' ouro',0,'comprar',{item:id,quantas:q});
    const nao=q=>baixo||p.gold<i.price*q||Armory.used(bag.concat(Array(q).fill(id)))>cap;
    row(i.name,nota,i.price+' ouro',compra(1),nao(1),i);
    mostrarPrecos($('vt-rows').lastElementChild,[lote(i.price*10,compra(10),nao(10)),10],[lote(i.price*100,compra(100),nao(100)),100]);temNoCanto(id);
    if(baixo)$('vt-rows').lastElementChild.classList.add('vt-locked')
   }
   status||='Repor compra o que falta para 100 de cada poção da barra.'
 }else if(id==='w_enchanter'){
   // Só a explicação e os selos: os amuletos ficam na loja do Ferreiro.
   const abrir=()=>{closeWindow();Armory.oficios.abrir('encanto',null,id)};
   row('O que é o encantamento','São dois sorteios: quantos bônus a peça ganha (Raro 2, Épico 3, Lendário 4) e a raridade de cada um. Se a peça já tiver, você escolhe qual fica.','Encantar',abrir,false,at('selo-arcano'));
   for(const [sid,g] of [['selo-comum',1],['selo-incomum',2],['selo-raro',3],['selo-arcano',4],['selo-lendario',5]]){
    const s=at(sid),n=bag.filter(k=>k===sid).length;if(!s)continue;
    row(s.name,'+'+g+'% de chance por raridade, nos dois sorteios · você tem '+n,null,null,false,s);
    $('vt-rows').lastElementChild.classList.add('vt-selo')
   }
   status||='Selo melhor, mais bônus e mais fortes. Os selos caem de Elite, chefe e Eco.'
 }else{
   // Quatro portas (pedido do dono, 24/12/2026): nada da mochila aparece antes de tocar em Vender. De cada uma, o ‹ volta para cá.
   const n=Armory.vender.resumo();
   portas([['vender','Vender',n?n.toLocaleString('pt-BR')+(n>1?' itens na mochila':' item na mochila'):'Mochila vazia',()=>Armory.vender.abrir(id)],
    ['forja','Forja','Do +1 ao +10',()=>Armory.oficios.abrir('forja',null,id)],
    ['joias','Jóias','Encaixar e fundir',()=>Armory.oficios.abrir('joias',null,id)],
    ['loja','Loja','Peças e bolsas',()=>Armory.loja.abrir(id)]])
 }
 // Mesa da Alquimista (oficios.js)
 if(id==='w_alchemist')row('Imbuimento','Mesa da Alquimista: 12 h de bônus na peça, com Poeira Estelar.','Abrir',()=>{closeWindow();Armory.oficios.abrir('poeira',null,id)},false,at('nucleo-de-ruptura'));
 $('vt-msg').textContent=status
}
function approach(o){
 if(window.RPDungeon?.alvo(o))return {dungeon:true};
 if(town(p)&&mesmoTrecho(o,p))return Lateral.alvo(o,huntAt(p),hosts)
}
function interactive(o){return !!approach(o)}
function interact(o){
 const h=approach(o);if(!h)return false;
 if(h.dungeon)RPDungeon.clique();
 else if(h.id==='w_hunt')showGuide();
 else if(h.id==='w_quests')window.RPQuests?.abrir();
 else if(h.id==='w_depot')window.RPDepot?.abrir();
 else if(h.id==='w_casa')window.RPCasa?.abrir();
 else if(h.id==='minha_casa')minhaCasa();
 else trade(h.id);
 return true
}

function installTown(){
 shop=document.createElement('div');shop.id='vt';shop.hidden=true;shop.setAttribute('role','dialog');shop.setAttribute('aria-modal','true');shop.setAttribute('aria-labelledby','vt-title');
 shop.innerHTML='<section><header><span id="vt-scene" aria-hidden="true" hidden><i></i></span><div><small id="vt-sub"></small><h2 id="vt-title"></h2></div><b id="vt-funds"></b><button id="vt-close" aria-label="Fechar">×</button></header><div id="vt-rows"></div><footer id="vt-msg" role="status"></footer></section>';
 document.querySelector('.shell').append(shop);
 $('vt-close').onclick=closeWindow;shop.onclick=e=>{if(e.target===shop)closeWindow()};
 window.addEventListener('keydown',e=>{
  if(shop.hidden)return;
  e.stopImmediatePropagation();
  if(e.key==='Escape')closeWindow();
  if(e.key==='Tab'){
   const controls=[...shop.querySelectorAll('button:not(:disabled)')],i=controls.indexOf(document.activeElement);
   controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus()
  }
  if(!['Enter',' '].includes(e.key))e.preventDefault()
 },true);
 cv.addEventListener('pointermove',e=>{
   if(!ready||!p)return;
   cv.style.cursor=interactive(eventXY(e))?'pointer':''
 })
}

// The original RPG damage pipeline still awards XP, equipment, kills and gold.
const oldDraw=sprite;
sprite=function(c,m,t){
 const a=units[m.id];if(!a||!m.cfg?.front)return oldDraw(c,m,t);
 const state=m.dead?'death':m.action&&t<m.actionEnd?m.action:m.moving?'walk':'idle';
 const key=a.anims[state]?state:'idle',an=a.anims[key],sheet=imgs[m.id]?.[key];
 if(!sheet?.naturalWidth)return;
 const act=key!=='idle'&&key!=='walk',age=t-(m.actionStart??t);
 if(m.dead&&age>1.22)return;
 const frame=act?clamp(Math.floor(age/(m.dead?.86:m.actionDur||.46)*an.n),0,an.n-1):Math.floor((t+(m.phase||0))*(m.passive?7:key==='walk'?10:7))%an.n;
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(m.x),Math.round(m.y));const z=a.scale;
 if(!m.dead&&!m.silhueta){ellipse(c,0,0,Math.min(26,Math.round(a.width*z*.37)),4,'#17151e65')}
 if(m.passive&&!m.cfg.town){
   c.font='12px Jersey,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1d2823';c.fillStyle='#fff0b5';
   c.strokeText(m.cfg.name,0,-m.cfg.bar);c.fillText(m.cfg.name,0,-m.cfg.bar)
 }
 if(m.dead)c.globalAlpha*=clamp((1.22-age)/.45,0,1);
 if(!!m.flip!==!!a.mirror)c.scale(-1,1);
 const y=m.dead?0:a.lift||0;
 c.drawImage(sheet,frame*a.w,0,a.w,an.h,-Math.round(a.ax*z),-Math.round(a.foot*z)-y,Math.round(a.w*z),Math.round(an.h*z));c.restore()
};
// Cor do nome da habilidade, por elemento.
const palette={poison:'#afe961',dark:'#d69dfe',fire:'#ff9941',blunt:'#ffcc78',pierce:'#87dff3',slash:'#ffd991'};
// @include chefes-golpes.js
// Online quem decide a vida do monstro é o servidor: o jogo não enche a vida sozinho quando o monstro volta para casa.
// (Se enchesse, cada atualização do servidor mostraria de novo o mesmo número de dano em cima do monstro.)
const curaEmCasa=m=>{if(!window.RPWorld?.live())m.hp=m.maxhp};
function think(m,dt,q=p){
 if(m.passive)return;
 if(m.dead){if(!m.cfg.echo&&!m.cfg.room&&worldTime>=m.respawn)renasce(m);return}
 if(m.cfg.room&&RPMecanicas.segura(m))return;
 const home=tileDistance(m,m.home),d=tileDistance(m,q),sameZone=locate(q)?.id===m.cfg.zone;
 // Fugindo com pouca vida e o herói perto: não volta para casa nem recupera a vida (encurralado no limite, fica ali).
 const foge=!m.cfg.room&&m.aggro&&m.hp>0&&m.hp<m.maxhp*(Tatica.FOGE[m.id]||0)&&d<=10;
 // O T-Rex corre longe na investida: na arena dele só larga quem sai do andar ou fica a mais de 30 casas, e nunca no meio do golpe.
 const longe=m.cfg.arena?!m.wind&&(d>30||Math.abs(m.gy-q.gy)>8):!m.cfg.room&&((home>Tatica.CASA&&!foge)||d>10);
 if(!sameZone||q.dead||longe){
  m.wind=null;m.aggro=false;m.bite=null;
  if(home>0)m.returning=true;
  if(!home&&!m.step){m.returning=false;curaEmCasa(m);return}
 }
 // Voltando para casa ele continua valendo como alvo (pedido do dono, 23/12/2026). Quem apanha ou é provocado no caminho (aggro), ou vê o
 // herói de novo, larga a volta e luta. Só começa a voltar a mais de 10 casas e a visão é de 5 a 7: não fica trocando de ideia no meio.
 else if(m.returning&&(m.aggro||d<=(m.cfg.boss?7:Tatica.visao(m.cfg))&&sight(m,q))){m.returning=false;m.aggro=true;m.route=[];m.nextPath=0}
 if(m.returning){
  if(m.step||m.stun>worldTime)return;
  if(home===0){m.returning=false;curaEmCasa(m);m.aggro=false;m.route=[];return}
  if(worldTime>=m.nextPath){
   m.route=pathfind(m,m.home,0,true);m.nextPath=worldTime+.62;
   if(!m.route.length&&home<=1){m.returning=false;m.aggro=false;curaEmCasa(m);return}
  }
  if(m.route.length)follow(m,m.route,ligeiro(m));return
 }
 if(!sameZone||q.dead)return;
 if(m.stun>worldTime){m.wind=m.bite=null;return}
 if(m.cfg.boss){
   if(m.wind){
     if(worldTime>=m.wind.end)resolve(m);else anda(m)
     return
   }
   if(!m.bite&&!m.step&&m.aggro&&(d<=(m.alcanca||8)||m.emenda)&&worldTime>=m.nextSkill&&(m.action==='hurt'||worldTime>=m.actionEnd)&&sight(m,q)){
     const skill=daVez(m)
     if(skill&&castAt(m,RPLuta.alvoMagia(m),skill))return
     m.nextSkill=worldTime+.6
   }
 }
 RPCombat.npc(m,dt,q)
}
// Nome da habilidade em cima do chefe enquanto ela carrega. A área e os efeitos ficam em efeitos-feras.js e efeitos-chefes.js.
function effects(c){
 if(p.gy<topY)return;
 c.save();
 // O chefe que está na barra do alto da tela fala por lá.
 for(const m of monsters)if(m.wind&&!m.dead&&m!==RPInterface.chefe()){
  const y=m.y-(m.cfg.labelOffset||m.cfg.bar)-16;c.font='12px Jersey,monospace';c.strokeStyle='#191720';c.lineWidth=3;c.textAlign='center';c.fillStyle=palette[m.cfg.kind];
  c.strokeText(m.wind.skill.name,m.x,y);c.fillText(m.wind.skill.name,m.x,y)
 }
 c.restore()
}
const baseReset=resetMob;
resetMob=function(m){baseReset(m);if(m.cfg.front)Object.assign(m,{wind:null,bite:null,seq:0,nextSkill:0,returning:false})};
function installCombat(){
 Object.assign(window.rupteryaRPG.monsterTypes,definitions);
 for(const [id,n] of Object.entries(NIVEL_HUNT))Object.assign(window.rupteryaRPG.monsterTypes[id],{level:n,def:5+Math.round(n*.9),mdef:4+Math.round(n*.7)});
 // Elementos por hunt. ataque = de que é feito o golpe do monstro, em %; resist: positivo resiste, negativo é fraqueza, 100 é imune.
 // Cada hunt pede uma proteção: veneno (Ratazanas, Bosque, Slimes, Muralhas), gelo (Slime Azul, Céu), sagrado e arcano (Olimpo), sombrio (Estige, Hades), fogo (Hades).
 for(const [id,ataque,resist] of [
  ['w_rat',{pierce:100},{fire:-15,poison:20}],['w_rat_gigante',{pierce:70,poison:30},{fire:-20,blunt:-10,poison:40}],
  ['liz',{pierce:75,poison:25},{fire:-20,ice:-10,poison:40,pierce:10}],['kob',{slash:100},{fire:-15,ice:-15,poison:20}],
  ['lance',{pierce:100},{}],['pal',{slash:100},{}],['hammer',{blunt:100},{}],
  ['w_slime',{blunt:40,poison:60}],['w_slime_azul',{blunt:40,ice:60}],
  ['w_harpy',{pierce:60,magic:40},{dark:-20,holy:25,magic:15}],['w_satyr',{pierce:60,holy:40},{dark:-25,holy:30}],['w_satyr3',{magic:60,holy:40},{dark:-25,holy:35,magic:20}],
  ['w_skeleton',{slash:60,dark:40}],['w_skull',{poison:70,dark:30}],['w_watcher',{dark:100}],
  ['w_orc',{blunt:60,dark:40},{holy:-25,dark:30,slash:-10}],['w_witch',{poison:60,dark:40},{holy:-30,dark:40,poison:40,fire:-15}],
  ['w_golem',{blunt:75,ice:25},{ice:40,fire:-10,pierce:20,blunt:-20}],['w_satyr2',{pierce:50,ice:50},{ice:35,fire:-25}],['w_centaur',{pierce:65,ice:35},{ice:30,fire:-25}],
  ['w_gargoyle',{blunt:70,poison:30},{poison:40,fire:-20,pierce:15,blunt:-15}],['w_gorgon1',{poison:100},{poison:60,fire:-30}],['w_cyclops',{blunt:80,poison:20},{poison:30,fire:-25}],
  ['w_drake',{fire:100},{fire:60,ice:-30}],['w_imp',{fire:100},{fire:40,dark:30,holy:-30,ice:-20}],['w_cerberus',{pierce:50,fire:50},{fire:40,dark:25,holy:-25,ice:-25}],
  ['tiny',{blunt:60,fire:40}],['fly',{fire:100}],['blood',{slash:60,fire:40}],
  ['inf_condenado',{blunt:70,fire:30}],['inf_diabrete',{fire:100}],['inf_cranio',{fire:100}],['inf_olho',{fire:100}],['inf_ardente',{blunt:40,fire:60}],['inf_anciao',{fire:100}],['w_rainha',{fire:100}],
   ['pg_mosca',{pierce:60,poison:40}],['pg_inchado',{poison:100}],['pg_varejeira',{pierce:55,poison:45}],['pg_putrido',{poison:100}],
   ['inf_cabeca',{fire:100}],['inf_retorcido',{slash:55,fire:45}],['inf_vela',{fire:100}],['inf_azul',{slash:30,fire:70}],['inf_cranio_azul',{fire:100}],['inf_arvore',{fire:100}],['inf_mina',{blunt:30,fire:70}],['inf_krampus',{fire:100}],['inf_caldeirao',{fire:100}]]){
  const t=window.rupteryaRPG.monsterTypes[id];if(!t)throw Error('Elementos: monstro sem ficha '+id);t.ataque=ataque;if(resist)t.resist=resist
 }
 for(const [id,base] of Object.entries(window.RP_VARIANTES)){
  const t=window.rupteryaRPG.monsterTypes,v=t[id],b=t[base];if(!v||!b)throw Error('Elementos: variante sem ficha '+id)
  if(b.ataque)v.ataque=b.ataque;if(b.resist)v.resist=b.resist;Armory.espolio[id]??=Armory.espolio[ESPOLIO_DE[id]]||[]
 }
 // [selo elementos-10-ao-50] Chefes das quests: com o que batem e do que se defendem.
 for(const [id,ataque,resist] of [['q_gosma',{blunt:40,poison:60},{poison:60,slash:12,fire:-20}],['q_colosso',{blunt:100},{slash:10,pierce:4,blunt:-20}],['q_maestro',{magic:40,dark:60},{dark:30,holy:-25}],
  ['q_campeao',{slash:100},{slash:12,blunt:-12}],['q_leviata',{pierce:50,ice:50},{ice:35,poison:15,nature:-20}],['q_fera',{slash:50,fire:25,ice:25},{dark:20,ice:20,fire:-15}]])Object.assign(window.rupteryaRPG.monsterTypes[id],{ataque,resist});
 window.rupteryaRPG.monsterTypes.w_satyr3_fenda.ataque={blunt:65,magic:35}; // a flauta bate em parte com o corpo: só magia passava da faixa das hunts
 // [/selo elementos-10-ao-50]
 // [selo elementos-15]
 Object.assign(window.rupteryaRPG.monsterTypes.q_tirano,{ataque:{pierce:60,blunt:40},resist:{nature:20,slash:6,ice:-20}});
 for(const [id,resist] of Object.entries(DINO_RESIST))Object.assign(window.rupteryaRPG.monsterTypes[id],{resist,ataque:{[MOB_TYPES[id].kind]:100}});
 window.rupteryaRPG.monsterTypes.w_dilo_fenda.ataque={pierce:50,poison:50};
 // [/selo elementos-15]
 for(const [id,q] of Object.entries(DGS))Object.assign(window.rupteryaRPG.monsterTypes[id],q); // dungeons: ataque e resistências da ficha do dono
 for(const [id,q] of Object.entries(HUNT_FICHA)){Object.assign(window.rupteryaRPG.monsterTypes[id],q);Armory.espolio[id]=HUNTS.monstros[id].espolio} // hunts.json
 for(const [id,q] of Object.entries(PESADELOS))Object.assign(window.rupteryaRPG.monsterTypes[id],q);
 for(const [id,resist] of Object.entries(DINOS)){const t=window.rupteryaRPG.monsterTypes[id];t.resist=resist;t.ataque={[MOB_TYPES[id].kind]:100}}
 RPDefesas.monstros(window.rupteryaRPG.monsterTypes,MOB_TYPES); // armadura física ou mágica de cada monstro (defesas.json), por último: todas as fichas já existem
 const damage=damageMob,step=update,choose=selectClass;
 damageMob=function(m,n){
  if(Frontier.sheltered(p))return;if(!m?.cfg?.front)return damage(m,n);
  if(m.passive||m.dead||locate(p)?.id!==m.cfg.zone||!sight(p,m))return;
  const active=m.wind||m.bite,pre=[m.action,m.actionStart,m.actionEnd,m.actionDur];
  damage(m,n);
  if(m.dead){m.wind=m.bite=null;m.respawn=worldTime+respawnEm(m)}
  else if(active)[m.action,m.actionStart,m.actionEnd,m.actionDur]=pre;
 };
 selectClass=function(...args){clearEvents();return choose(...args)};
 update=function(dt){
   step(dt);if(!p)return;
   hazards=hazards.filter(a=>!a.m.dead&&a.until>worldTime&&locate(p)?.id===a.m.cfg.zone);
   // Chão que continua ferindo. Dois no mesmo lugar não somam.
   let ferido=false;for(const h of hazards)if(worldTime>=h.next){h.next=worldTime+.72;if(ferido||!pega(h.m,h.casas))continue;ferido=true;if(h.m.cfg.kind==='poison'&&p.cleanUntil>worldTime)continue;const vida=p.hp;damagePlayer(h.m.cfg.dmg*h.fator*(h.m.cfg.magiaX||1)*(window.RPPets?.chao()??1),h.m);if(p.hp<vida)p.chao={ate:worldTime+.95,kind:h.m.cfg.kind,dano:Math.ceil(vida-p.hp)}; // males.js mostra
   if(h.lento&&!(p.cleanUntil>worldTime))p.slowUntil=worldTime+1.2}
 }
}

let modal,previousPause=false,focusZone=1,lastFocus;
// Caio, o mestre de caça da casa, leva às caçadas, da mais fraca para a mais forte.
const guides=[{n:'Caio',role:'Mestre de caça',floors:[11,14,12,19,2,17,4,9,10,13,33,3,34,35,36,37,38,39,40,41,42,43,15,5,44,45,46,47,48,49,16,7,6,8]}];
const PRIMEIRA_HUNT=guides[0].floors[0];
// Última caçada de cada personagem (neste navegador). A Casa de Caça abre nela, e em casa o botão IR PARA CASA vira VOLTAR.
const guardaHunt='rp-ultima-caca-v1';
let ultimas={};try{ultimas=JSON.parse(localStorage.getItem(guardaHunt)||'{}')||{}}catch{ultimas={}}
const quemCaca=()=>(window.RPWorld?.user?.()||'')+'/'+(p?.id||'');
function lembraHunt(z){if(!z?.id||z.room||!guides.some(g=>g.floors.includes(z.id))||ultimas[quemCaca()]===z.key)return;ultimas[quemCaca()]=z.key;try{localStorage.setItem(guardaHunt,JSON.stringify(ultimas))}catch{}}
const ultimaHunt=()=>{const z=special.find(z=>z.key===ultimas[quemCaca()]);return z&&guides.some(g=>g.floors.includes(z.id))?z:null};
// Sem caçada lembrada: a mais forte em que o nível já entra.
function huntDoNivel(){const l=guides.flatMap(g=>g.floors).filter(k=>special[k]);return l.filter(k=>+special[k].level.split('–')[0]<=p.level&&!((RPAfinidade.hunt(special[k])?.media??1)<.5)).at(-1)??l[0]??PRIMEIRA_HUNT}
function routeStep(q){
 target=null;auto=false;pendingDir=null;keys={};walkGoal=q;path=pathfind(p,q,0,true);clickMark={...q,life:2};
 if(!path.length&&!same(p,q))notify('Caminho bloqueado')
}
function go(i){
 if(!ready||p.dead)return;
 if(i>0&&!Lateral.de(special[i]))return; // andar vago
 if(huntAt(p)?.room&&i>=0)return;
 hideGuide();if(mapOpen)toggleMap(false);
 if(i<1){travel(START,'Praça Central');return}
 const dest=specialById(i);
 if(dest)travel(dest.point,dest.floor+' · '+dest.name)
}
function hideGuide(){
 if(!modal||modal.hidden)return;
 modal.hidden=true;paused=previousPause;keys={};pendingDir=null;lastFocus?.focus?.({preventScroll:true})
}
function showGuide(i=ultimaHunt()?.id??huntDoNivel()){
 if(huntAt(p)?.room){notify('Use Sair da sala para voltar para a cidade.');return}
 if(!ready||p.dead)return;
 if(!guides.some(g=>g.floors.includes(i)))i=PRIMEIRA_HUNT;
 if(mapOpen)toggleMap(false);
 if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 if(!town(p)){irParaCidade();return} // mesma regra do botão: 3 s sem levar golpe
 openGuide(i)
}
function openGuide(i){
 const fresh=modal.hidden;
 if(fresh){
  previousPause=paused;lastFocus=document.activeElement;modal.hidden=false;paused=true;
  keys={};auto=false;target=null;path=[];walkGoal=clickMark=pendingDir=null
 }
 focusZone=i;
 const z=special[i],index=guides.findIndex(g=>g.floors.includes(i)),who=guides[index];
 const portrait=(j,state)=>OL.art['NPC_'+(j+1)+'-'+state].src;
 $('ol-guides').replaceChildren();$('ol-guides').hidden=guides.length<2;
 guides.forEach((g,j)=>{
  const b=document.createElement('button');b.type='button';b.dataset.guide=j;
  b.setAttribute('aria-pressed',String(index===j));
  b.innerHTML='<img alt=""><span><strong>'+g.n+'</strong><small>'+g.floors.map(v=>special[v].name).join(' · ')+'</small></span>';
  b.title=g.floors.map(v=>special[v].name).join(' · ');
  b.firstChild.src=portrait(j,j===index?'Smile':'Talk');b.firstChild.classList.toggle('ol-virado',j===0&&j===index); // o retrato sorrindo do Aldren foi desenhado olhando para o outro lado; aqui ele é espelhado para seguir os demais
  b.onclick=()=>openGuide(g.floors[0]);$('ol-guides').append(b)
 });
 $('ol-face').src=portrait(index,'Talk');
 $('ol-name').textContent=who.n+' · '+who.role;
 $('ol-words').textContent=z.hint;HuntRules.guide(z,fresh);const golpe=RPAfinidade.aviso(z,$('ol-afinidade'));RPCalibragem.aviso(z,$('ol-calibragem'));
 $('ol-dest').replaceChildren();
 for(const k of who.floors){
  // Cartão da caçada: miniatura do cenário (miniaturas.css), nome e faixa de nível, na cor do que ela é para este herói.
  const f=special[k],b=document.createElement('button'),[de,ate]=f.level.split('–').map(Number);b.dataset.floor=f.key;b.className='ol-carta';b.setAttribute('aria-pressed',String(k===i));
  b.dataset.nivel=p.level<de?'acima':p.level>ate?'abaixo':'certo';b.title=f.name+' · Nv. '+f.level+' · '+HuntRules.profile(f).label+(p.level<de?' · acima do seu nível':p.level>ate?' · abaixo do seu nível':' · boa para o seu nível');
  b.innerHTML='<i></i><strong>'+f.name+'</strong><small>Nv. '+f.level+'</small>';
  b.onclick=()=>openGuide(k);$('ol-dest').append(b)
 }
 if(fresh){const d=$('ol-dest'),b=d.querySelector('[aria-pressed=true]');if(b)d.scrollTop=b.offsetTop-d.offsetTop-(d.clientHeight-b.offsetHeight)/2}
 $('ol-mobs').replaceChildren();window.RPVendaEspolio?.();
 for(const m of z.list){
  const li=document.createElement('li'),v=document.createElement('canvas');v.width=v.height=40;
  const a=RAW[m.id],u=a.anims.idle,c=v.getContext('2d');
  const sc=Math.min(1.4,34/(a.height||43),39/(a.width||43));
  const retrata=()=>{const im=imgs[m.id].idle;c.imageSmoothingEnabled=false;c.drawImage(im,0,0,u.w,u.h,Math.round(20-(a.ax??u.w/2)*sc),Math.round(38-(a.foot||u.h)*sc),Math.round(u.w*sc),Math.round(u.h*sc))};
  if(imgs[m.id].idle?.width)retrata();else Sprites.load(m.id).then(()=>{if(v.isConnected)retrata()},()=>{}); // a folha de quem ainda não apareceu é baixada agora
  li.append(v,document.createTextNode(m.name));if(m.boss)li.className='ol-elite';
  // com o que o monstro bate e a que é fraco: é o que decide a armadura e a arma da caçada
  const t=rupteryaRPG.monsterTypes[m.id],L=rupteryaRPG.labels;
  const nota=document.createElement('small');nota.style.cssText='display:block;opacity:.8;font-size:11px;line-height:1.25';const esp=(Armory.espolio[m.id]||[]).map(([id,ch])=>[Armory.book.get(id),ch]),raro=esp.filter(([,ch])=>ch<.01).map(([i])=>i.name+' ('+i.sellGold.toLocaleString('pt-BR')+' de ouro)');
  // tipos de dano na cor de cada um (físico branco, mágico roxo, fogo laranja…)
  {const C=window.RPCombate,tk=k=>C?C.tinta(L[k]||k,k):document.createTextNode(L[k]||k),lista=(ks,sep)=>ks.flatMap((k,i)=>i?[sep,tk(k)]:[tk(k)]),grupos=[];
   const bateK=Object.keys(t?.ataque||{[t?.kind||'physical']:100}).map(k=>['slash','pierce','blunt'].includes(k)?'physical':k).filter((k,i,a)=>a.indexOf(k)===i),fracoK=Object.entries(t?.resist||{}).filter(([,x])=>x<0).sort((a,b)=>a[1]-b[1]).slice(0,2).map(([k])=>k),imuneK=RPAfinidade.resumo(t?.resist).imune,passa=RPAfinidade.passa(m.id)*RPCalibragem.especie(m.id);
   if(t?.armadura){const s=document.createElement('b');s.style.color=C.cor(t.armadura==='f'?'physical':'magic');s.textContent=RPDefesas.NOME[t.armadura];s.title=RPDefesas.DICA[t.armadura];grupos.push([s])}
   grupos.push(['Bate: ',...lista(bateK,' + ')]);if(fracoK.length)grupos.push(['Fraco: ',...lista(fracoK,', ')]);if(imuneK.length)grupos.push(['Imune: ',...imuneK.flatMap(([k,n],i)=>[...(i?[', ']:[]),C?C.tinta(n,k):n])]);
   if(!m.boss&&Math.abs(passa-1)>.04){const s=document.createElement('b');s.style.color=RPAfinidade.cor(passa);s.textContent=RPAfinidade.pc(passa);grupos.push(['Seu golpe: ',s])}
   {const e=RPMales.info(m.id);if(e){const s=document.createElement('span');s.style.color=e.cor;s.textContent=e.nome+(e.comum?'':' (só elites)');grupos.push(['Causa: ',s])}}
   if(esp.length)grupos.push(['Espólio: '+esp.filter(([,ch])=>ch>=.01).map(([i])=>i.name).join(', ')]);if(raro.length)grupos.push(['Raro: '+raro.join(', ')]);
   grupos.forEach((g,i)=>{if(i)nota.append(' · ');nota.append(...g)})}li.append(nota);
  $('ol-mobs').append(li)
 }
 $('ol-region').textContent=z.name+' · Nv. '+z.level+' · '+z.spawns.length+' criaturas de '+new Set(z.spawns.map(a=>a[1])).size+' tipos';
 $('ol-travel').textContent=golpe?.zero?'Viajar mesmo assim  ›':'Viajar para '+z.name+'  ›';
 $('ol-travel').dataset.travel=z.key;
 $('ol-mobs').scrollTop=0;
 const carta=$('ol-dest').querySelector('[aria-pressed=true]');(guides.length<2?carta:$('ol-guides').children[index]).focus({preventScroll:true});carta.scrollIntoView({block:'nearest'})
}
function install(){
 installCombat();installTown();
 const b=document.createElement('button');b.id='wf-open';b.className='small';b.textContent='Hunt';b.title='Ir à Casa de Caça (B)';b.onclick=()=>showGuide();
 $('worldMap').after(b);Salas.install(b);
 const livro=document.createElement('button');livro.id='wk-open';livro.className='small';livro.textContent='Wiki';livro.title='Wiki: itens, monstros e quem solta o quê';livro.onclick=()=>RPWiki.abrir();b.after(livro);
 const cad=document.createElement('button');cad.id='cd-open';cad.className='small';cad.textContent='Caderno';cad.title='Caderno de Caça: quanto você já caçou de cada monstro';cad.onclick=()=>RPCaderno.abrir();livro.after(cad);
 const lj=document.createElement('button');lj.id='lj-open';lj.className='small';lj.textContent='Loja';lj.title='Loja: resgate o VIP';lj.onclick=()=>RPVitrine.abrir();cad.after(lj);window.RPVitrine?.marca();
 const back=document.createElement('button');back.id='wf-hunt-exit';back.className='small';back.hidden=true;back.textContent='Sair da sala';back.onclick=()=>go(-1);b.after(back);
 modal=document.createElement('div');modal.id='ol-guide';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Casa de Caça');
 modal.innerHTML='<section><header><h2>Casa de Caça</h2><button type="button" id="ol-caderno">Caderno</button><button id="ol-close" aria-label="Fechar">×</button></header><nav id="ol-guides"></nav><div class="ol-chat"><img id="ol-face" alt=""><div><b id="ol-name"></b><p id="ol-words"></p></div></div><div id="ol-afinidade" role="status" hidden></div><div id="ol-dest"></div><div id="ol-rules"><div><button type="button" id="ol-pve">Mapa normal</button><button type="button" id="ol-pvp">Mapa PvP · 50+</button><label><input type="checkbox" id="ol-guard"> Se proteger</label></div><b id="ol-odds"></b><small id="ol-caution"></small><div id="ol-calibragem" role="status" hidden></div></div><div class="ol-lista"><h3 id="ol-region"></h3><ul id="ol-mobs"></ul></div><footer><button id="ol-boss">Chefes</button><button id="ol-sell" title="A Casa de Caça compra todo o espólio da mochila">Vender espólio</button><button id="ol-graus" title="Devolve todos os pontos de habilidade para distribuir de novo. A primeira vez é grátis; depois, 100 de ouro por nível."></button><button id="ol-market" title="Compre e venda itens com outros jogadores">Mercado</button><button id="ol-travel"></button></footer></section>';
 document.body.append(modal);window.RPPassa?.liga(modal.firstElementChild,{dentro:true});window.RPPassa?.liga($('ol-dest'),{dentro:true});
 $('ol-boss').onclick=()=>{hideGuide();Salas.open()};$('ol-caderno').onclick=()=>{hideGuide();RPCaderno.abrir()};
 // A Casa de Caça compra o espólio: tudo o que não se veste, não é consumível, jóia nem material da Forja, pelo preço de venda. Trancado fica.
 const MATERIAIS=['ferro-ritual','aco-estelar','pedra-da-guarda','selo-arcano','nucleo-de-ruptura','selo-comum','selo-incomum','selo-raro','selo-lendario'];
 const espolioNaMochila=()=>rupteryaRPG.bag().map(id=>Armory.book.get(id)).filter(i=>i&&!i.slot&&i.group!=='Consumíveis'&&!MATERIAIS.includes(i.id)&&!i.joia&&!i.pet&&!window.RPCadeado?.trancado(i));
 const pintaVenda=()=>{const l=espolioNaMochila(),v=l.reduce((a,i)=>a+i.sellGold,0);$('ol-sell').textContent=l.length?'Vender espólio · +'+v.toLocaleString('pt-BR'):'Sem espólio';$('ol-sell').disabled=!l.length};
 // A bênção é com o Sacerdote, que anda pela casa (abrirBencao).
 // Refazer os pontos de habilidade (graus.sql): a primeira vez é grátis, depois 100 de ouro por nível.
 const pintaGraus=()=>{const g=window.RPGrau?.gastos()||0,custo=p.refez?100*p.level:0;$('ol-graus').textContent=g?'Refazer pontos · '+(custo?custo.toLocaleString('pt-BR'):'grátis'):'Pontos: '+(window.RPGrau?.pontos()||0)+' livres';$('ol-graus').disabled=!g||p.gold<custo};
 $('ol-graus').onclick=()=>{if(!window.RPWorld?.live()){p.graus={};pintaGraus();updateUI();return}
  $('ol-graus').disabled=true;RPWorld.doing('refazer_graus',{}).then(a=>{if(a.erro)notify(Armory.problem(a.erro));else{const m='Pontos de habilidade devolvidos: '+RPGrau.pontos()+' para distribuir.';log(m,'good');notify(m);updateUI()}pintaGraus()},()=>{notify('Sem resposta do servidor. Tente de novo.');pintaGraus()})};
 window.RPVendaEspolio=()=>{pintaVenda();pintaGraus()};
 // Mercado entre jogadores: anúncios de venda. Anunciar custa 2% do preço; quem vende recebe o ouro em "Receber".
 const Mercado=(()=>{
  let d,aba='comprar',dados={ofertas:[],receber:0},busca='',aviso='';
  const fmt=n=>Number(n).toLocaleString('pt-BR'),it=id=>Armory.book.get(id),qtd=n=>n>1?n+' × ':'',cada=(v,n)=>n>1?' · '+(v/n).toLocaleString('pt-BR',{maximumFractionDigits:1})+' cada':'';
  const pede=async(op,corpo={})=>{if(!window.RPWorld?.live()){aviso='Entre no mundo online para usar o mercado.';pinta();return}
   try{const a=await RPWorld.doing(op,corpo);if(a.erro)aviso=PROB[a.erro]||Armory.problem(a.erro);else{dados=a.detalhe;aviso=a.detalhe.comprou?qtd(a.detalhe.quantas)+it(a.detalhe.comprou).name+' comprado por '+fmt(a.detalhe.preco)+'.':a.detalhe.anunciou?qtd(a.detalhe.quantas)+it(a.detalhe.anunciou).name+' anunciado por '+fmt(a.detalhe.preco)+' · taxa de '+fmt(a.detalhe.taxa)+'.':a.detalhe.cancelou?'Anúncio cancelado: o item voltou para a mochila.':a.detalhe.recebeu?'Você recebeu '+fmt(a.detalhe.recebeu)+' de ouro das vendas.':''}}catch{aviso='Sem resposta do servidor. Tente de novo.'}pinta()};
  const PROB={oferta_acabou:'Esse anúncio não está mais disponível.',oferta_propria:'Esse anúncio é seu.',nao_negociavel:'Este item não pode ser negociado.',preco_invalido:'Preço inválido.',limite_de_anuncios:'Limite de 20 anúncios ativos.',nada_a_receber:'Nada a receber.',cheia:'Mochila cheia.',longe_da_vila:'O mercado só funciona na cidade.'};
  const linha=(i,texto,botao,fn,off,n=1)=>{const r=document.createElement('div');r.className='mk-row';const casa=document.createElement('span');casa.className='rk-casa';casa.append(Armory.icon(i));
   const t=document.createElement('div');t.className='mk-txt';const nome=document.createElement('b'),sub=document.createElement('small');nome.textContent=qtd(n)+i.name;coinText(sub,texto);t.append(nome,sub);
   r.append(casa,t);if(botao){const b=document.createElement('button');b.type='button';b.textContent=botao;b.className=botao==='Comprar'?'rk-compra':'';b.disabled=!!off;b.onclick=fn;r.append(b)}return r};
  function pinta(){if(!d)return;const L=d.querySelector('#mk-l');L.replaceChildren();
   for(const b of d.querySelectorAll('[data-aba]'))b.setAttribute('aria-pressed',String(b.dataset.aba===aba));
   d.querySelector('#mk-q').hidden=aba!=='comprar';d.querySelector('#mk-s').textContent=aviso;coinText(d.querySelector('#mk-o'),fmt(p.gold)+' ouro');
   const rec=d.querySelector('#mk-r');rec.hidden=!(dados.receber>0);coinText(rec,'Receber '+fmt(dados.receber)+' ouro das vendas');
   if(aba==='comprar'){const q=busca.trim().toLowerCase(),l=dados.ofertas.filter(o=>!o[4]&&it(o[1])&&(!q||(RPIdioma.busca(it(o[1]).name)).toLowerCase().includes(q)));
    if(!l.length)L.textContent=dados.ofertas.some(o=>!o[4])?'Nenhum anúncio com esse nome.':'Ninguém anunciou nada ainda.';
    for(const o of l)L.append(linha(it(o[1]),fmt(o[2])+' de ouro'+cada(o[2],o[7])+' · '+o[3]+(o[5]?' · ✦ com marca de Poeira':'')+(o[6]?.s>0?' · '+RPJoias.resumo(o[6]):''),'Comprar',()=>pede('mercado_comprar',{id:o[0]}),p.gold<o[2],o[7]))}
   else if(aba==='vender'){const bolsa=rupteryaRPG.bag();if(!bolsa.length)L.textContent='Mochila vazia.';
    // O que empilha aparece uma vez só, com a quantidade a anunciar; o preço é o do lote inteiro.
    const visto=new Set();
    bolsa.forEach((id,n)=>{const i=it(id);if(!i)return;const max=i.slot?1:Math.min(1000,bolsa.filter(x=>x===id).length);if(!i.slot){if(visto.has(id))return;visto.add(id)}
     if(window.RPPetsDados?.LISTA[i.pet]?.missao){L.append(linha(i,'Pet de quest não pode ser vendido.','',null));return}
     if(window.RPCadeado?.trancado(i)){const r=linha(i,'Trancado · abra o cadeado no Ferreiro para anunciar','',null);L.append(r);return}
     const loja=i.kit?i.sellGold||0:Math.min(35,5+3*i.level),r=linha(i,'',null,null,false,1),sub=r.querySelector('small'),e=document.createElement('input');e.type='number';e.min=1;e.placeholder='Preço';e.setAttribute('aria-label','Preço em ouro'+(max>1?' pelo lote inteiro':''));e.value=Math.max(1,(loja||1)*2*max);
     let q=max,quanto=null,mexeu=false;const nota=()=>coinText(sub,max>1?'Você tem '+max+' · loja: '+fmt(loja*q)+(e.value>0?cada(+e.value,q):''):'Venda na loja: '+fmt(loja)+(RPJoias.texto(i)?' · '+RPJoias.texto(i):''));
     if(max>1){quanto=document.createElement('input');quanto.type='number';quanto.min=1;quanto.max=max;quanto.value=max;quanto.className='mk-quanto';quanto.title='Quantos anunciar';quanto.setAttribute('aria-label','Quantos anunciar');quanto.oninput=()=>{q=Math.max(1,Math.min(max,Math.floor(+quanto.value)||1));if(!mexeu)e.value=Math.max(1,(loja||1)*2*q);nota()}}
     e.oninput=()=>{mexeu=true;nota()};nota();
     const b=document.createElement('button');b.type='button';b.textContent='Anunciar';b.className='rk-compra';b.onclick=()=>{const v=Math.floor(+e.value);if(!(v>=1)){aviso='Digite um preço.';pinta();return}pede('mercado_anunciar',{posicao:n,item:i.starBase||id,preco:v,quantas:q})};if(quanto){r.classList.add('mk-lote');r.append(quanto)}r.append(e,b);L.append(r)})}
   else{const l=dados.ofertas.filter(o=>o[4]&&it(o[1]));if(!l.length)L.textContent='Você não tem anúncios ativos.';for(const o of l)L.append(linha(it(o[1]),fmt(o[2])+' de ouro'+cada(o[2],o[7])+(o[6]?.s>0?' · '+RPJoias.resumo(o[6]):''),'Cancelar',()=>pede('mercado_cancelar',{id:o[0]}),false,o[7]))}}
  function abre(){if(!town(p)){notify('O mercado só funciona na cidade.');return}
   if(!d){d=document.createElement('dialog');d.id='rp-mercado';d.setAttribute('aria-labelledby','mk-t');
    d.innerHTML='<header><div><small>Cidade · entre jogadores</small><h2 id="mk-t">Mercado</h2></div><b id="mk-o"></b><button id="mk-x" aria-label="Fechar">×</button></header><nav><button data-aba="comprar">Comprar</button><button data-aba="vender">Vender</button><button data-aba="meus">Meus anúncios</button></nav><input id="mk-q" type="search" placeholder="Buscar item" aria-label="Buscar item"><div id="mk-l"></div><p id="mk-s" role="status"></p><button id="mk-r" class="rk-compra" hidden></button><footer>Anunciar custa 2% do preço, pago na hora. Até 20 anúncios por conta.</footer>';
    document.body.append(d);window.RPPassa?.liga(d.querySelector('#mk-l'));d.querySelector('#mk-x').onclick=()=>d.close();d.querySelector('#mk-q').oninput=e=>{busca=e.target.value;pinta()};d.querySelector('#mk-r').onclick=()=>pede('mercado_receber');
    for(const b of d.querySelectorAll('[data-aba]'))b.onclick=()=>{aba=b.dataset.aba;aviso='';pinta()}}
   aviso='';hideGuide();d.showModal();pinta();pede('mercado_listar')}
  return {abre}})();
 $('ol-market').onclick=()=>Mercado.abre();window.RPMercado=Mercado;
 $('ol-sell').onclick=()=>{const l=espolioNaMochila(),v=l.reduce((a,i)=>a+i.sellGold,0);if(!l.length)return;
  if(!window.RPWorld?.live()){notify('Entre no mundo online para vender o espólio.');return}
  const vende=()=>{$('ol-sell').disabled=true;RPWorld.doing('vender_espolio',{}).then(a=>{if(a.erro)notify(Armory.problem(a.erro));else{const n=a.detalhe?.itens??l.length,msg=n+(n>1?' itens vendidos':' item vendido')+' · +'+Number(a.detalhe?.ganho??v).toLocaleString('pt-BR')+' de ouro';log(msg,'good');notify(msg)}pintaVenda()},()=>{notify('Sem resposta do servidor. Tente de novo.');pintaVenda()})};
  window.RPCadeado?RPCadeado.confirmarLote(l,v,vende):vende()};
 $('ol-close').onclick=hideGuide;$('ol-travel').onclick=()=>{const i=focusZone;HuntRules.confirm(special[i],()=>go(i))};
 modal.onclick=e=>{if(e.target===modal)hideGuide()};
 window.addEventListener('keydown',e=>{
  if(!ready||!shop.hidden||!$('rp-lobby')?.hidden||e.target.closest?.('input,textarea,[contenteditable]'))return;
  if(!modal.hidden){
   if(['Escape','b','B'].includes(e.key))hideGuide();
   if(e.key==='Tab'){
    const all=[...modal.querySelectorAll('button')],j=all.indexOf(document.activeElement);
    all[(j+all.length+(e.shiftKey?-1:1))%all.length].focus()
   }
   e.stopImmediatePropagation();if(!['Enter',' '].includes(e.key))e.preventDefault();return
  }
  if(e.key?.toLowerCase()==='b'&&!e.repeat&&!paused){e.preventDefault();e.stopImmediatePropagation();showGuide()}
 },true);
 // O dedo que abre a janela não escolhe nada dentro dela: o clique que nasce desse mesmo toque é engolido, uma vez.
 const engole=()=>{const f=e=>{e.stopImmediatePropagation();e.preventDefault()},tira=()=>removeEventListener('click',f,true),solta=()=>setTimeout(tira,60);
  addEventListener('click',f,true);setTimeout(()=>{addEventListener('pointerup',solta,{once:true,capture:true});addEventListener('pointercancel',solta,{once:true,capture:true});addEventListener('pointerdown',tira,{once:true,capture:true})});setTimeout(tira,1500)};
 cv.addEventListener('pointerdown',e=>{
  if(!ready||p.dead||paused)return;const o=eventXY(e);
  if(interact(o)){e.stopImmediatePropagation();e.preventDefault();engole()}else if(town(p))LateralGente.toca(o)
 },true);
 $('atlasView').onclick=e=>mapClick(e,huntAt(p))
}
// O mundo: um andar de 64 × 48 casas por linha de mundo.json, na ordem do servidor (o y do mundo é o índice × 64). Mapa que saiu do jogo deixa
// o andar vago, para os outros não mudarem de número. Chão, passagens e vagas de cada um vêm de lateral.js. Depois dos mapas vêm as
// dungeons (dungeon.json), vazias até alguém entrar.
const MUNDO=/* @json mundo.json */null;
const PASSO=['g','t','t','p','p']; // som do passo: grama, terra, pedra
function freeSpot(z,x,y){
 let score=Infinity,pick=null;
 for(let j=0;j<48;j++)for(let i=0;i<64;i++)if(z.solid[j*64+i]==='0'){const d=(i-x)**2+(j-y)**2;if(d<score){score=d;pick=[i,j]}}
 return pick
}
function montaMundo(){
 special.length=0;doors.clear();for(const k of Object.keys(byKey))delete byKey[k];
 for(const m of [...MUNDO.filter(m=>!m.andar),...RPDungeon.andares,...MUNDO.filter(m=>m.andar)]){
  const id=special.length,base=id*64,Z=Lateral.zonas[m.key];if(m.andar&&m.andar!==id)throw Error('Andar trocado: '+m.key);
  const z={...m,id,base,solid:Z?Lateral.solido(m.key):'1'.repeat(3072),links:(Z?.passagens||[]).flatMap(q=>Array.from({length:Lateral.linhas},(_,i)=>[q.x,q.y0+i,q.zona||m.key,...q.para])),
   safe:[],spawns:[],kinds:[],footsteps:Array(3072).fill(PASSO[Z?.passo??4])};
  const chegada=Z&&freeSpot(z,...Z.chegada);z.point=[chegada?.[0]??32,base+(chegada?.[1]??24)];if(chegada)z.safe.push(chegada);
  special.push(z);byKey[z.key]=z
 }
 for(const z of special)z.links=z.links.map(([x,y,key,u,v])=>{const dst=byKey[key],q=freeSpot(dst,u,v);z.safe.push([x,y]);dst.safe.push(q);return [x,y,key,...q]});
 START.splice(0,2,...special[0].point);Lateral.moradores(hosts);
 for(const z of special){
  const Z=Lateral.zonas[z.key];if(!Z)continue;
  // O índice da vaga é o do servidor (olimpo_spawns): começa em vaga0 e segue a ordem da lista.
  let index=Z.vaga0;const usadas=new Set([...z.links.map(([x,y])=>y*64+x),...z.safe.map(([x,y])=>y*64+x)]);
  for(const {k,x,y,seconds} of Z.vagas){
   const id=k.slice(4),i=y*64+x;if(!MOB_TYPES[id]?.hp||!RAW[id])throw Error('Vaga sem monstro '+id+' em '+z.key);
   if(z.solid[i]!=='0'||usadas.has(i))throw Error('Vaga em lugar ocupado '+z.key+' '+x+','+y);
   usadas.add(i);z.spawns.push([index++,id,x,y+z.base,(x>=32?1:0)+(y>=24?2:0),seconds])
  }
  z.kinds=[...new Set(z.spawns.map(a=>a[1]))]
 }
 WORLD.rows=special.length*64;tileMap.length=WORLD.blocked.length=zones.length=WORLD.rows;
 for(let i=0;i<WORLD.rows;i++)if(!tileMap[i]){tileMap[i]=Array(64).fill('wall');WORLD.blocked[i]=Array(64).fill(1)}
}
// Na sala de chefe, a barra troca "Hunt" por "Sair da sala".
function syncButton(){
 const sala=huntAt(p)?.key==='boss_room';if(!$('wf-hunt-exit'))return;
 $('wf-hunt-exit').hidden=!sala;$('wf-open').hidden=sala
}
// Botão da casa. Na caçada: IR PARA A CIDADE, 3 s depois do último golpe levado de monstro (p.batalhaEm, em damagePlayer). Bater não prende.
// Entre jogadores continuam 20 s para quem bate e para quem apanha (p.batalhaPvp: world-online.js → apply e command), e o servidor
// confere (servidor/pvp-batalha.sql). O botão "Hunt" (B) segue a mesma regra. Na cidade: MINHA CASA; em casa: IR PARA A CIDADE.
const CASA_ESPERA=3,CASA_PVP=20;
const casaFalta=window.rpEmBatalha=()=>Math.max(0,...[[p?.batalhaEm,window.RPPets?.volta(CASA_ESPERA)??CASA_ESPERA],[p?.batalhaPvp,CASA_PVP]].map(([em,s])=>em==null?0:Math.ceil(em+s-worldTime)));
function irParaCidade(){
 if(!ready||paused||!p||p.dead||town(p)||huntAt(p)?.room)return false;
 const s=casaFalta();if(s){notify('Em batalha: espere '+s+' s sem levar golpe para voltar');return false}
 if(mapOpen)toggleMap(false);go(-1);return true
}
// Entre a cidade e a casa não há espera: as duas são zona segura.
function minhaCasa(){
 const z=huntAt(p);if(!ready||paused||!p||p.dead||!town(p))return false;
 if(mapOpen)toggleMap(false);const dentro=Lateral.emCasa(z,p),q=dentro?START:Lateral.zonas.inicial.lar;
 travel(q,Lateral.nome(z,{gy:q[1]}));return true
}
// Na cidade e em casa há um segundo botão: volta à última caçada, no mapa normal (regras-hunt.js → confirm).
function voltaCacar(){const z=ultimaHunt();if(!ready||paused||!p||p.dead||!town(p)||!z)return false;HuntRules.confirm(z,()=>go(z.id));return true}
const casaBtn=document.createElement('button');casaBtn.id='rp-casa';casaBtn.type='button';casaBtn.hidden=true;casaBtn.onclick=()=>town(p)?minhaCasa():irParaCidade();
const voltaBtn=document.createElement('button');voltaBtn.id='rp-voltar';voltaBtn.type='button';voltaBtn.hidden=true;voltaBtn.onclick=voltaCacar;
const idas=document.createElement('div');idas.id='rp-idas';idas.append(casaBtn,voltaBtn);document.querySelector('.arena-panel').append(idas);
setInterval(()=>{
 const z=ready&&p&&huntAt(p),off=!z||!!z.room||!!p.dead,volta=!off&&!z.id?ultimaHunt():null;if(casaBtn.hidden!==off)casaBtn.hidden=off;if(voltaBtn.hidden!==!volta)voltaBtn.hidden=!volta;if(off)return;
 if(z.id)lembraHunt(z);
 if(volta){const t='VOLTAR · '+volta.name.toUpperCase();if(voltaBtn.textContent!==t){voltaBtn.textContent=t;voltaBtn.title='Voltar para a última caçada: '+volta.name}}
 const s=z.id?casaFalta():0,t=z.id||Lateral.emCasa(z,p)?s?'IR PARA A CIDADE · '+s+' s':'IR PARA A CIDADE':'MINHA CASA';
 if(casaBtn.textContent!==t){casaBtn.textContent=t;casaBtn.classList.toggle('espera',!!s);casaBtn.setAttribute('aria-disabled',String(!!s));casaBtn.title=s?'Em batalha: libera '+(window.RPPets?.volta(CASA_ESPERA)??CASA_ESPERA)+' s depois do último golpe levado, ou 20 s se foi luta com outro jogador':z.id||Lateral.emCasa(z,p)?'Voltar para a cidade':'Entrar na sua casa'}
},200);
function enterRoom(z,m){
 special.push(z);pools.set(z.id,m?[m]:[])
 for(let y=0;y<48;y++){
   const j=z.base+y
   tileMap[j]=Array.from({length:64},(_,x)=>z.solid[y*64+x]==='0'?'floor':'wall')
   zones[j]=Array(64).fill(z.id);WORLD.blocked[j]=tileMap[j].map(c=>+(c==='wall'))
 }
 WORLD.rows=z.base+48
 travel(z.point,z.name)
}
function dropRoom(z){
 if(special.at(-1)!==z)return
 special.pop();pools.delete(z.id)
 tileMap.length=zones.length=WORLD.blocked.length=WORLD.rows=z.base
}
return {limpaChao:m=>{hazards=hazards.filter(h=>h.m!==m)},enterRoom,dropRoom,noNivel,repovoar,renivelar,travel,cena:pintaCena,routeStep,sheltered,nearGate,special,activateHunt,huntAt,huntCamera,paintHunt,atlasState,populateHunts,everyMob,paint,town,hosts,interactive,sight,think,resolve,repeteMagia,anda,leva,vai,golpes:GOLPES,effects,regions:special,types:cells,locate,showGuide,trade,go,install,castAt,gate,porta,desvia,chegou,cross};
})();

// The supplied sheets share a fixed pivot per rig. No frame cropping or warping.
// @include forja-luz.js
const RPFull=window.RPFull=(()=>{
// @include sprites-kits.js
 const enabled=id=>id==='glad'||id==='viking';
 Object.assign(RAW,kits);
 RAW.knight=RAW.glad;
 const weapons=['attack1','attack2','attack3'];
 const sequence=['attack1','attack2','attack3','strongattack'];
 const strike=[.22,.155,.23,.62],length=[.5,.48,.56,.89];
 const box=(k,start,dur,variant)=>({k,start,dur,variant});
 const release=.24,catchTime=.98,throwTime=1.24;
 const clips={glad:{q:['attack3',.465],e:['buffsword',.94],r:['thrustattack',.44],f:['spin',.99],h:['heal',1.24]},viking:{q:['block',.47],e:['dash',.37],r:['throw',throwTime]}};
 function play(o,key,t=worldTime){
  const s=clips[o.id]?.[key];if(!s||o.dead)return;
  if(o.id==='glad'&&key==='e')o.fullBless=t+5;
  if(o.id==='glad'&&key==='r')o.fullRush=null;
  if(o.id==='viking'&&o.fullMotion?.k==='throw'&&t<o.fullMotion.start+throwTime)return;
  o.fullMotion=box(s[0],t,s[1]);
 }
 function onBasic(o){
  if(!enabled(o.id))return .17;
  if(o.fullMotion?.k==='arrival')o.fullMotion=null;
  let idx=worldTime-(o.fullLast??-99)>1.96?0:((o.fullChain||0)+1)%3;
  o.fullLast=worldTime;o.fullChain=idx;
  const dur=o.id==='glad'?.46:Math.min(.49,Math.max(.29,(o.nextAtk-worldTime)*.84));
  o.actionDur=dur;o.actionEnd=worldTime+dur;
  o.fullAttack=box(weapons[idx],worldTime,dur);
  const frame=o.id==='glad'?[3,4,4][idx]:[2,2,3][idx];
  return dur*(frame+.25)/kits[o.id].anims[weapons[idx]].n
 }
 function monster(o,idx){
  const i=idx%4;o.fullAttack=box(sequence[i],worldTime,length[i]);return strike[i]
 }
 function active(q,t){return q&&t>=q.start&&t<q.start+q.dur}
 function state(o,t){
  let id=o.id,actor=id==='glad'?(o.fullBless>t+2?'glow':o.fullBless>t?'bright':id):id;
  let key='idle',f=0,start=t,dur=0,age=0;
  const live=o.action&&t<o.actionEnd;
  const motion=o.fullMotion,atk=o.fullAttack;
  const phase=t+(o.phase||0);
  if(o.dead){key='death';start=o.actionStart??t;dur=.85}
  else if(active(motion,t)&&!(motion.k==='throw'&&(o.moving||o.step)&&t>motion.start+.4)){
   key=motion.k;start=motion.start;dur=motion.dur;
   if(key==='spin'){const j=Math.min(2,Math.floor((t-start)/.33));key=['attack1','attack2','attack3'][j];start+=j*.33;dur=.33;actor='glow'}
   if(key==='buffsword')actor='glow';
   if(key==='thrustattack'&&o.fullRush&&t-start<.16){key='slideground';dur=.16}
   if(key==='arrival'){
    if(id==='glad'){const part=Math.min(2,Math.floor((t-start)/.15));start+=.15*part;dur=.15;key=['jumpstart','jumptransition','jumpfall'][part]}
    else key='jump'
   }
  }else if(active(atk,t)&&(id!=='kob'||((o.bite||atk.committed)&&!(o.stun>t)))){
   key=atk.k;start=atk.start;dur=atk.dur
  }else if(live&&!(id==='kob'&&atk&&o.action.startsWith('attack'))){
   key=o.action==='attack'?'attack1':o.action;
   if(key==='hurt'&&(id==='glad'&&o.guard>t||id==='viking'&&o.vkRune?.until>t))key='block';
   start=o.actionStart??t;dur=o.actionDur||.46
  }else if(o.moving||o.step){
   key=id==='kob'?(o.fullDash>t?'dash':'run'):o===p&&(auto||path.length>1||o.fullStride>t)?'run':'walk';
   if(key==='dash'){start=o.fullDash-.32;dur=.32}
  }
  const u=kits[actor];if(!u)return null;
  if(!u.anims[key])key='idle';
  const n=u.anims[key].n;age=Math.max(0,t-start);
  if(key==='throw'){
   f=age<release?Math.floor(age/release*4):age<catchTime?4+Math.floor((age-release)/.74*6):10+Math.floor((age-catchTime)/.26*5)
  }else if(dur>0)f=Math.floor(age/dur*n);
  else f=Math.floor(phase*(key==='run'?13:key==='walk'?10:7))%n;
  if(key==='buffsword'&&f>6&&f<10)f=10;// o clarão da folha dá lugar ao brado de efeitos.js
  return {id:actor,k:key,f:clamp(f,0,n-1)}
 }
 // A folha pode vir em grade (cols), com eixo e pé só dela (ax, foot), com a ordem dos quadros (seq) e com o quanto cada quadro sobe do chão (sobe): sprites-quests.js.
 function draw(c,id,key,f,x,y,z,flip=false,folha=null,o=null){
  const u=kits[id],v=u?.anims[key],im=folha||imgs[id]?.[key];if(!v||!im?.naturalWidth)return;
  const part=key==='axe'||key==='dust';
  if(v.seq)f=v.seq[f%v.seq.length];if(v.sobe)y-=v.sobe[f]||0;const col=v.cols?f%v.cols:f,lin=v.cols?Math.floor(f/v.cols):0;
  c.save();c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);c.imageSmoothingEnabled=false;
  const w=Math.round(v.w*z),h=Math.round(v.h*z);
  const ax=part?v.w/2:v.ax??u.ax,pe=part?v.h/2:v.foot??u.foot,px=-Math.round(ax*w/v.w),py=-Math.round(pe*h/v.h)
  const luz=(o?.forja12||o?.dono?.forja12)&&!o.dead&&!o.silhueta&&RPFio.quadro(im,id,key,f,v.w,v.h,ax,pe,v.w*col,v.h*lin)
  if(luz){
   c.drawImage(luz.c,px,py,w,h)
   c.translate(px,py);c.scale(w/v.w,h/v.h);RPFio.reflexo(c,luz,worldTime)
  }else c.drawImage(im,v.w*col,v.h*lin,v.w,v.h,px,py,w,h)
  c.restore()
 }
 // Pose of the original axe head in source pixels. Frames without a held axe have no current.
 const sockets={
  idle:[[32,43],[32,43],[32,43],[32,43],[32,44],[32,45],[32,46],[32,46],[32,46],[32,46],[32,45],[32,44],[32,43]],
  walk:[[30,40],[30,38],[31,37],[31,39],[30,41],[30,38],[31,37],[31,39]],
  run:[[27,40],[25,40],[24,41],[25,42],[28,40],[26,40],[25,40],[26,41]],
  attack1:[[37,19],[36,17],[76,37],[77,40],[74,42],[71,43],[67,43],[64,43]],
  attack2:[[69,39],[70,37],[21,35],[24,39],[27,40],[29,41],[31,42]],
  attack3:[[37,18],[37,18],[37,18],[77,39],[75,43],[72,47],[69,48],[66,48],[64,48]],
  hurt:[[32,43],[27,40],[26,40],[27,41],[32,43],[32,43]],
  block:[[32,43],[32,43],[32,42],[32,42],[32,42],[32,42],[32,42],[32,43]],
  dash:[null,null,null,[68,40],[65,43],[32,43]],
  throw:[[32,43],[31,17],[30,17],[31,18],null,null,null,null,null,null,[34,43],[33,42],[32,42],[32,43],[32,43]]
 };
 function marker(c,o){
  if(o.dead)return;
  const z=o.passive||o.kind==='watchman',hero=!o.cfg&&!z;
  c.save();c.translate(Math.round(o.x),Math.round(o.y)-16);
  c.textAlign='center';c.lineWidth=4;c.font='bold 19px sans-serif';c.strokeStyle='#111720';c.fillStyle=z?'#ffd580':hero?'#9cdaff':'#ffad91';
  const glyph=z?'!':hero?'◆':'◇';c.strokeText(glyph,0,6);c.fillText(glyph,0,6);
  if(z&&o.cfg&&!o.cfg.town){c.font='13px Jersey,monospace';c.strokeText(o.cfg.name,0,-17);c.fillText(o.cfg.name,0,-17)}
  c.restore()
 }
 function render(c,o,t){
  if(!['glad','viking','kob'].includes(o.id))return marker(c,o);
  const v=state(o,t);if(!v)return;const u=kits[v.id];
  const dash=v.k==='slideground'&&o.fullRush;if(o.id==='kob')window.RPSom?.combat?.wing(o,v.k,v.f);
  const lag=dash?Math.max(0,1-(t-o.fullMotion.start)/.16)**2:0;
  const arc=o.fullMotion?.k==='arrival'&&active(o.fullMotion,t)?Math.sin(Math.PI*(t-o.fullMotion.start)/.45)*10:0;
  const pos=v.id==='viking'&&sockets[v.k]?.[v.f];
  if(pos)api.current?.(c,o,t,pos,'rear');
  draw(c,v.id,v.k,v.f,o.x+(dash?dash.dx*lag:0),o.y+(dash?dash.dy*lag:0)-arc,u.scale,o.flip,null,o);
  if(pos)api.current?.(c,o,t,pos,'front');
  if(v.id==='viking'&&v.k==='dash'&&v.f<5)draw(c,v.id,'dust',v.f,o.x+(o.flip?15:-15),o.y-5,1.25,o.flip)
 }
 function axe(c,x,y,direction,age,z=1){
  const step=Math.floor(Math.max(0,age)*24);
  c.save();c.translate(Math.round(x),Math.round(y));if(direction<0)c.scale(-1,1);
  c.rotate((step>>1)*Math.PI);draw(c,'viking','axe',step%2,0,0,z);c.restore()
 }
 const remotePoses=new Map();
 function notePeer(v){
  if(!enabled(v.class_id))return;
  const tmp=remotePoses.get(v.id)||{id:v.class_id};
  if(v.gesture.k==='q'&&v.class_id==='viking')tmp.fullStorm=worldTime+30;
  play(tmp,v.gesture.k);
  tmp.until=worldTime+31;remotePoses.set(v.id,tmp);
  for(const [id,x] of remotePoses)if(x.until<worldTime)remotePoses.delete(id)
 }
 window.addEventListener('rp-hunt-travel',e=>{
  remotePoses.clear();if(e.detail?.walking){if(p)p.fullMotion=null;return}
  if(p&&enabled(p.id)&&!p.dead){p.fullAttack=null;p.fullMotion=box('arrival',worldTime,.45)}
 });
 function remote(o,v){
  const fx=remotePoses.get(v.id);
  if(fx&&fx.id===o.id&&fx.until>worldTime){
   o.fullBless=fx.fullBless;o.fullMotion=fx.fullMotion;o.fullStorm=fx.fullStorm;
   
  }
 }
 const api={fioMachado:sockets,enabled,state,draw,render,play,onBasic,monster,axe,release,catchTime,throwTime,remote,notePeer,kits,clips};
 return api
})();
sprite=RPFull.render;

// Additional actors use the original game identities. Catch-up frames are sampled
// from world time, so frame rate and sprite changes never reschedule a damage roll.
const RPBestiary=window.RPBestiary=(()=>{
// @include sprites-packs.js
 packs.w_watcher={...packs.w_eye_bare,scale:.54};
 const names={w_watcher:'Olho Sepulcral',dwarf:'Anão Guerreiro',huge:'Guarda da Cidade',liz:'Lizardman',w_orc:'Orc Mascarado',w_witch:'Bruxa',w_wolf:'Lobisomem',w_gryphon:'Grifo Real',w_skull:'Caveira Venenosa',w_rider:'Cavaleiro sem Cabeça',w_mimic:'Mímico',w_satyr:'Sátiro Arqueiro',w_minotaur:'Minotauro',w_cyclops:'Ciclope',w_medusa:'Medusa',w_drake:'Dragão Filhote',w_dragon:'Dragão Ancião',w_imp:'Diabrete',w_demon:'Senhor do Abismo',
  w_harpy:'Harpia',w_centaur:'Centauro',w_skeleton:'Guerreiro Esqueleto',w_gargoyle:'Gárgula',w_eye:'Olho Voador',
  w_golem:'Golem de Pedra',w_cerberus:'Cérbero',w_gorgon1:'Górgona da Selva',w_gorgon2:'Górgona do Breu',w_gorgon3:'Górgona de Marfim'};
 // Animation duration, then zero-based contact or release frame.
 const rhythms={
  liz:[[.62,3],[.68,2]],w_orc:[[.66,2]],w_witch:[[.62,3]],w_wolf:[[.58,3],[.55,2]],
  w_gryphon:[[.64,4],[.52,2]],w_skull:[[.88,8]],w_rider:[[.71,4]],w_mimic:[[.78,8]],
  w_satyr:[[.76,6]],w_minotaur:[[.68,3],[.63,2]],w_cyclops:[[.96,10],[1.21,14]],
  w_medusa:[[.7,2],[.69,3]],w_drake:[[.55,2]],w_dragon:[[.77,7],[1.02,6]],
  w_imp:[[.52,5]],w_demon:[[.71,3]],w_rainha:[[1.1,6],[.85,4]],
  w_harpy:[[.49,5]],w_centaur:[[.74,4]],w_skeleton:[[.46,2],[.54,2]],
  w_gargoyle:[[.69,6],[.61,4]],w_watcher:[[.51,4]],w_eye:[[.51,4]],w_cerberus:[[.84,10]],w_golem:[[1.16,10]],
  w_gorgon1:[[.93,6],[.56,4],[.68,6]],w_gorgon2:[[.95,6],[.56,4],[.69,6]],w_gorgon3:[[.93,6],[.68,6],[.56,4]]
 };
 const wake={w_wolf:['transformation',.6],w_mimic:['appear',.72],w_demon:['transition',.28]};
 const snake=id=>id.startsWith('w_gorgon'),conta=v=>v.seq?v.seq.length:v.n;
 const moves={
  w_centaur:['Corte em arco'],w_cerberus:['Mordida tripla'],w_golem:['Ruptura de pedra'],
  w_gargoyle:['Garra descendente','Corte rasante'],w_harpy:['Garras cortantes'],
  w_skeleton:['Corte ascendente','Corte descendente'],
  w_gorgon1:['Bote da selva','Chicote de cauda','Investida'],
  w_gorgon2:['Bote do breu','Chicote de cauda','Investida'],
  w_gorgon3:['Bote de marfim','Investida','Chicote de cauda']
 };
 Object.assign(moves,{pg_mosca:['Enxame','Picadas'],pg_varejeira:['Ferroada','Rasante'],inf_retorcido:['Garra quebrada','Corte em brasa'],inf_azul:['Garra azul','Abraço de chama'],inf_mina:['Trombada','Espinhos em brasa'],inf_diabrete:['Bola de brasa'],inf_cranio:['Hálito em chamas'],inf_olho:['Olhar em chamas'],inf_anciao:['Cajado de brasa'],inf_cabeca:['Baforada'],
  inf_vela:['Cera fervente'],inf_cranio_azul:['Chama azul'],inf_arvore:['Fruto em brasa'],inf_krampus:['Tocha arremessada'],inf_caldeirao:['Concha de lava'],pg_inchado:['Cuspe de pus'],pg_putrido:['Bile podre']});
 for(const id of ['w_gorgon1','w_gorgon2','w_gorgon3'])wake[id]=['special',.38];

// @include sprites-additions.js
 for(const id of ['mage','skel']){
  const source=additions[id];
  Object.assign(RAW[id].anims,source.anims);
  additions[id+'_bare'].anims.projectile=source.anims.projectile;
  delete additions[id]
 }
 Object.assign(packs,additions);
 Object.assign(names,{"w_wolf_black":"Lobisomem Negro","w_wolf_red":"Lobisomem Rubro","w_wolf_white":"Lobisomem Branco","w_satyr1":"Sátiro Esmeralda","w_satyr2":"Sátiro do Eclipse","w_satyr3":"Sátiro Flautista","w_alchemist":"Alquimista","w_blacksmith":"Ferreiro","w_enchanter":"Encantadora"});
 // Os lobisomens Negro, Rubro e Branco usam o sprite do Lobisomem recolorido.
 for(const id of ["w_wolf_black","w_wolf_red","w_wolf_white"]){rhythms[id]=rhythms.w_wolf;wake[id]=wake.w_wolf}
 Object.assign(rhythms,{"w_satyr1":[[0.5,3]],"w_satyr2":[[0.76,6]],"w_satyr3":[[0.78,3]]});

 Object.assign(packs,OL.restored);
// @include sprites-bichos.js
 Object.assign(packs,bichosKit);
 for(const [id,u] of Object.entries(bichosKit)){names[id]=MOB_TYPES[id].name;rhythms[id]=[u.ritmo]}
// @include sprites-inferno.js
 Object.assign(packs,infernoKit);
 for(const [id,u] of Object.entries(infernoKit)){names[id]=MOB_TYPES[id].name;rhythms[id]=[u.ritmo]}
 // Monstros que saíram do jogo (Goblin, variações do Lobisomem) ainda têm arte no pacote, mas não têm ficha.
 for(const id of Object.keys(OL.restored))if(MOB_TYPES[id])names[id]=MOB_TYPES[id].name;else delete packs[id];
 // A arte destes dois olha para a esquerda: sem isto o Demônio Voador e o Crânio Ardente andavam e atacavam de costas.
 for(const id of ['fly','inf_cranio'])packs[id].mirror=true;
 const idle={w_wolf:'idlehuman',w_wolf_black:'idlehuman',w_wolf_red:'idlehuman',w_wolf_white:'idlehuman',w_mimic:'appear'};
 const rest=new WeakMap(),events=new WeakMap(),mirror=new Map();
 const pose=(k,start,dur)=>({k,start,dur});
 const valid=(a,t)=>a&&a.start<=t&&t<a.start+a.dur;
 const extra=id=>Object.hasOwn(names,id);
 // Save anchors in both the gameplay and bestiary view. Distinct variants
 // are for the viewer only and have no separate monster ids on the server.
 // Variantes dos Céus: a mesma arte e o mesmo ritmo de golpe do original.
 for(const [id,base] of Object.entries(window.RP_VARIANTES)){if(packs[base])packs[id]=packs[base];names[id]=MOB_TYPES[id].name;for(const t of [rhythms,moves,wake,idle])if(t[base])t[id]=t[base]}
 // Os seis chefes têm arte própria, de 3 a 4 vezes a altura do herói (arte/chefes.py). As variantes das hunts seguem com a do pacote.
// @include sprites-chefes.js
// @include sprites-quests.js
// @include sprites-dinos.js
// @include sprites-dungeons.js
// @include sprites-hunts.js
// @include sprites-hunts-60.js
 Object.assign(huntsKit,hunts60Kit);
 for(const id in huntsKit){huntsKit[id].sozinho=true;delete wake[id];delete idle[id];moves[id]=[MOB_TYPES[id].golpe]}
// @include sprites-pesadelos.js
 for(const id in dungeonsKit){delete wake[id];delete idle[id];if(!MOB_TYPES[id].boss)moves[id]=MOB_TYPES[id].skills.map(s=>s.name)}
window.RPDinos={pet:dinosPet,ovo:dinosOvo};
 Object.assign(moves,{d_raptor:['Bote','Garra em foice'],d_trik:['Chifrada','Pisada']});for(const id in dinosKit){delete wake[id];delete idle[id]}
 const valeKit={w_raptor_fenda:dinosKit.d_raptor,w_dilo_fenda:dinosKit.d_dilo};for(const id in valeKit){delete wake[id];delete idle[id]}moves.w_raptor_fenda=['Bote','Garra em foice'];
 for(const [id,u] of Object.entries({...chefesKit,...questsKit,...dinosKit,...valeKit,...dungeonsKit,...huntsKit,...pesadelosKit})){packs[id]=u;names[id]??=MOB_TYPES[id].name;if(u.ritmo)rhythms[id]=u.ritmo;Object.assign(MOB_TYPES[id],{height:u.height,bar:u.height+u.lift+8,labelOffset:u.alto+u.lift+5,hitW:Math.round(u.width*.46)})}
 for(const u of Object.values(questsKit))for(const v of Object.values(u.anims))if(v.de)v.src=u.anims[v.de].src;
 Object.assign(RAW,packs);Object.assign(RPFull.kits,packs);
 const base={enabled:RPFull.enabled,render:RPFull.render,state:RPFull.state,play:RPFull.play,basic:RPFull.onBasic,remote:RPFull.remote,note:RPFull.notePeer};
 RPFull.enabled=id=>['dwarf','mage','pyro','clerig','arch','monk'].includes(id)||base.enabled(id);
 Object.assign(RPFull.kits,{mage:RAW.mage,skel:RAW.skel,pyro:RAW.pyro,clerig:RAW.clerig,arch:RAW.arch,monk:RAW.monk});
 // Todos os heróis têm o tamanho do Monge: do chão ao topo da cabeça, sem contar chapéu, penacho e chifres. O Anão é baixo de propósito.
 // Mudou a escala aqui, mudam juntos o mapa, os outros jogadores, a boca das magias (RPArte), a escolha de personagem e o inventário.
 for(const [id,z] of Object.entries(RP_ESCALA))RPFull.kits[id].scale=RAW[id].scale=z;
 const clean=o=>{rest.delete(o);events.delete(o)};
 RPFull.solta=o=>{if(o.id==='dwarf')events.delete(o)};
 function awaken(o,t=worldTime){
  if(!wake[o.id]||!o.aggro||o.dead||o.returning)return false;
  if(!rest.has(o)){
   const [key,duration]=wake[o.id],clip=pose(key,t,duration);rest.set(o,clip);if(key==="transformation")window.RPSom?.awaken(o);
   events.delete(o)
  }
  return valid(rest.get(o),t)
 }
 function start(o,seq,d,t=worldTime){
  const cycle=rhythms[o.id];if(!cycle)return;
  let j=seq%cycle.length;
  if(o.id==='w_dragon')j=d>1||seq%3===2?1:0;
  const key=j?'attack'+(j+1):'attack',[duration,index]=cycle[j],frames=conta(packs[o.id].anims[key]);
  const clip=pose(key,t,duration);
  clip.contact=(index+.23)*duration/frames;
  events.set(o,clip);
  return clip
 }
 function finish(o){const q=events.get(o);if(q)q.resolved=true}
 function dwarf(key,start,t=worldTime){
  const a={q:['attack',.48],e:['idle',.39],f:['mountain',.84],space:['attack',.48]}[key];
  if(a)events.set(start,{...pose(a[0],t,a[1]),forja:key})
 }
 RPFull.onBasic=o=>{
  if(o.id==='mage'&&costumes.mage==='mage'&&target&&tileDistance(o,target)<=1){
   o.meleeAt=o.actionStart;return o.actionDur*4.23/RAW.mage.anims.melee.n
  }
  if(o.id==='clerig')return o.actionDur*.45;
  if(o.id==='monk')return o.actionDur*.42;// o cajado encosta no terceiro quadro
  if(o.id==='arch')return o.actionDur*archArco.attack.solta;// a flecha sai no quadro em que a corda solta
  if(o.id==='mage'||o.id==='pyro')return o.actionDur*(o.id==='pyro'?.39:costumes.mage==='skel'?.48:.41);
  if(o.id!=='dwarf')return base.basic(o);
  if(!valid(events.get(o),worldTime)||events.get(o).basic){
   dwarf('space',o);events.get(o).basic=true
  }
  o.actionDur=.48;o.actionEnd=worldTime+.48;return .196
 };
 RPFull.play=(o,k,t=worldTime)=>{if(o.id==='dwarf'){dwarf(k,o,t);return}return base.play(o,k,t)};
 function dash(o,from,to){
  const clip=events.get(o);
  if(o.id==='dwarf'&&clip?.k==='rush'){clip.x=from.x-to.x;clip.y=from.y-to.y}
 }
 RPFull.notePeer=v=>{
  if(v.class_id!=='dwarf')return base.note?.(v);
  const tmp={};dwarf(v.gesture?.k==='a'?'space':v.gesture?.k,tmp);
  if(events.has(tmp))mirror.set(v.id,events.get(tmp));
  for(const [uid,q] of mirror)if(!valid(q,worldTime))mirror.delete(uid)
 };
 RPFull.remote=(o,v)=>{if(o.id!=='dwarf')return base.remote(o,v);if(mirror.has(v.id))events.set(o,mirror.get(v.id))};
 function state(o,t){
  const id=o.id,u=packs[id];if(!u)return base.state(o,t);
  const a=u.anims,hot=o.action&&t<o.actionEnd,walk=o.moving||o.step;
  let k='idle',f=0,dx=0,dy=0,fps=7,clip,freeze=false;
  const actor=id==='dwarf'||id==='huge',normal=!o.dead&&!o.aggro&&!o.bite&&!o.returning&&!walk;
  if(!actor&&(o.dead||o.returning||normal&&!hot))clean(o);
  const event=events.get(o),intro=rest.get(o);
  if(o.dead){clip=pose('death',o.actionStart??t,u.morre||.88)}
  else if(!actor&&valid(intro,t)&&!o.returning&&!o.bite&&o.aggro)clip=intro;
  else if(valid(event,t)&&(actor||((o.bite||event.resolved)&&!(o.stun>t)&&!o.returning)))clip=event;
  // Atordoado, o Açougueiro mostra o tranco que o dono desenhou, uma vez, e fica no último quadro até passar.
  else if(a.tonto&&o.stun>t){if(o.tontoDe===undefined||o.tontoFim!==o.stun&&t>=(o.tontoFim||0)){o.tontoDe=t}o.tontoFim=o.stun;clip=pose('tonto',o.tontoDe,.8)}
  else if(hot&&o.action==='hurt')clip=pose('hurt',o.actionStart??t,o.actionDur||.24);
  else if(hot&&(o.action.startsWith('attack')||RP_POSES[id]?.includes(o.action))&&!valid(event,t)&&!(o.stun>t)){
   clip=pose(a[o.action]?o.action:'attack',o.actionStart??t,o.actionDur||.48);
   // O gesto do golpe (chefes-golpes.js): em que quadro o corpo está em cada instante, para o soco e o corte caírem junto com o dano.
   if(o.gesto?.em===o.actionStart)clip.nos=o.gesto.nos
  }
  else if(walk){
   k=snake(id)&&!o.aggro?'walk':a.run?'run':a.flying?'flying':a.move?'move':a.walk?'walk':'idle';
   fps=u.fps?.[k]||(k==='run'?12:k==='flying'?9:id==='huge'?7:10);
  }else if(snake(id)&&o.aggro)k='idle2';
  else if(!actor&&normal&&idle[id]){k=idle[id];freeze=id==='w_mimic'}
  if(k==='idle'&&u.fps?.idle)fps=u.fps.idle;
  if(clip?.nos){
   const age=t-clip.start,N=clip.nos;let i=0;while(i<N.length-2&&age>=N[i+1][0])i++;
   const [t0,f0,k0]=N[i],[t1,f1]=N[i+1];k=k0;f=clamp(Math.round(f0+(f1-f0)*clamp((age-t0)/Math.max(.001,t1-t0),0,1)),0,a[k].n-1)
  }else if(clip){
   k=clip.k;
   let u0=clamp((t-clip.start)/clip.dur,0,.9999999);
   if(k==='mountain'){
    // A short crouch, take-off, then a vertical drop into the low follow-through.
    // Skip both frames containing the horizontal sweep. Landing is at .336 s.
    const age=u0*clip.dur,air=clamp((age-.072)/.264,0,1);
    dy=-Math.round(4*22*air*(1-air));
    const pose=age<.072?7:age<.135?0:age<.197?1:age<.336?2:age<.415?5:age<.55?6:age<.705?7:0;
    k=age<.705?'attack':'idle';u0=(pose+.25)/a[k].n
   }
   if(k==='rush'){
    const p0=clamp(u0/.46,0,1);
    dx=(clip.x||0)*(1-p0);dy=(clip.y||0)*(1-p0);
    if(p0<1){k='run';u0=p0}
    else{k='attack';u0=.375+(.625*(u0-.46)/.54)}
   }
   if(!a[k])k='idle';
   f=Math.floor(u0*conta(a[k]))
  }else{
   if(!a[k])k='idle';
   // Morvane: uma passada completa a cada casa, mesmo quando muda a velocidade.
   // As variantes usam a mesma folha. Na vitrine não há deslocamento no mapa.
   if(k==='walk'&&o.step?.duration>0&&(u===packs.w_rat||u===packs.w_rat_gigante)){
    const n=conta(a[k])
    f=Math.round(clamp(o.step.elapsed/o.step.duration,0,1)*n)%n
   }
   // Os chefes de pesadelo andam pelo chão que cobrem: a perna acompanha a marcha que acelera.
   else if(k==='walk'&&u.ciclo&&o.step?.duration>0){if(o.passoVisto!==o.step){o.passoVisto=o.step;o.andou=(o.andou||0)+(o.passoAnda||0);o.passoAnda=Math.hypot(o.step.tx-o.step.fx,o.step.ty-o.step.fy)}f=Math.floor((o.andou+o.passoAnda*clamp(o.step.elapsed/o.step.duration,0,1))/u.ciclo*conta(a[k]))%conta(a[k])}
   else f=freeze?0:Math.floor((t+(o.phase||0))*fps)%conta(a[k])
  }
  return {id,k,f,dx,dy,flip:!!o.flip!==!!u.mirror}
 }
 function render(c,o,t){
  
  if(o.id==='mage'||o.id==='pyro'||o.id==='clerig'||o.id==='arch'||o.id==='monk'){
   const look=o===p?costumes[o.id]:o.appearance;
   const id=o.id==='mage'&&look==='skel'?'skel':o.id;
   const u=RAW[id],a=u.anims,live=o.action&&t<o.actionEnd;
   let k=o.dead?'death':live&&o.poseCleriga&&a[o.poseCleriga]?o.poseCleriga:live&&o.action==='hurt'?'hurt':live&&o.action==='heal'&&a.heal?'heal':live&&(o.action==='alto'||o.action==='salto'||o.id==='monk'&&o.action!=='attack')&&a[o.action]?o.action:live&&o.action.startsWith('attack')?(a.melee&&o.meleeAt!=null&&o.meleeAt===o.actionStart?'melee':'attack'):o.moving||o.step?'walk':'idle';
   // O Arqueiro alterna o apoio por casa. O vestido segue o relógio do Mago
   // com duas poses da Clériga para cada uma das quatro poses dele.
   const passo=k!=='walk'?null:id!=='clerig'&&o.step?.apoioRig!=null&&o.step.duration>0
     ?Math.round((o.step.apoioRig+clamp(o.step.elapsed/o.step.duration,0,1))*a.walk.n/2)
     :o.inicioPassada!=null?Math.max(0,Math.floor((t-o.inicioPassada)*u.fps.walk)):null;
   const entrada=o.saidaGesto||'start';
   if(passo!=null&&passo<a[entrada]?.n)k=entrada;
   const fim=k==='idle'&&a.stop&&o.ultimoPasso!=null&&o.ultimoPasso>=(o.actionStart??0)
     ?Math.floor(Math.max(0,t-o.ultimoPasso)*u.fps.walk):null;
   // Cada meia passada da Clériga contém oito saídas de quatro
   // quadros. Escolher a partir da última posição dos dois braços.
   let retorno=fim;
   if(fim!=null&&fim<(id==='clerig'?4:a.stop.n)){
    if(id==='clerig'){
     const fase=Math.max(0,Math.floor((o.ultimoPasso-o.inicioPassada)*u.fps.walk))%a.walk.n;
     k=fase>=a.walk.n/2?'stop2':'stop';
     retorno=(fase%(a.walk.n/2))*4+fim
    }else k=a.stop2&&o.passosRig%2?'stop2':'stop'
   }
   const n=a[k].n,m=a[k].marcos;
   // `fps` (ritmo do idle e do andar) e `marcos` (fim de cada quadro de uma ação, em fração) vêm da folha quando o pacote traz durações próprias.
   const x=clamp((t-(o.actionStart??t))/(k==='death'?.85:o.actionDur||.45),0,.9999);
   const f=k==='stop'||k==='stop2'?retorno:passo!=null?passo%n:k==='idle'||k==='walk'?Math.floor((t+(o.phase||0))*(u.fps?.[k]||(k==='idle'?7:11)))%n:m?Math.max(0,m.findIndex(v=>x<v)):Math.floor(x*n);
   // No salto o corpo sobe e desce num arco; a posição no chão é a do passo longo.
   const q=o.step,arco=q?.salto?Math.round(Math.sin(Math.PI*clamp(q.elapsed/q.duration,0,1))*13):0;
   const levita=k==='miracle'?Math.round(3*Math.sin(Math.PI*clamp((x-.22)/.68,0,1))):k==='out_miracle'?Math.max(0,2-f):0;
   if(arco){c.save();c.fillStyle='#10171e58';c.beginPath();c.ellipse(Math.round(o.x),Math.round(o.y),9,3,0,0,2*Math.PI);c.fill();c.restore()}
   RPFull.draw(c,id,k,f,o.x,o.y-arco-levita,u.scale,!!o.flip!==!!u.mirror,id==='monk'?RPCoresCombate.folha(o,k,t):null,o);
   // O cajado aceso do R solta chi, no herói e no aliado.
   if(id==='monk'&&!o.dead&&o.corAte>t&&c===ctx)RPArte.monk.chi(o,k,f,u.scale,!!o.flip!==!!u.mirror,arco,o.dono||o);
   return
  }
  if(!extra(o.id))return base.render(c,o,t);

  const u=packs[o.id],v=state(o,t),z=u.scale,age=t-(o.actionStart??t);
  const some=u.morre?u.morre+.6:1.22;if(o.dead&&o.cfg?.front&&age>some)return;
  c.save();c.imageSmoothingEnabled=false;
  if(o.dead&&o.cfg?.front)c.globalAlpha*=clamp((some-age)/.4,0,1);
  if(o.wind?.some&&!o.dead){const h=o.wind,k=t-h.from;for(const [de,ate] of h.some)c.globalAlpha*=1-clamp((k-de)/.22,0,1)*clamp((ate-k)/.22+1,0,1);if(c.globalAlpha<.02){c.restore();return}}
  const x=o.x+v.dx,y=o.y+v.dy;
  if(!o.dead&&!o.silhueta){
   c.fillStyle='#10171e58';c.beginPath();c.ellipse(Math.round(x),Math.round(v.id==="dwarf"&&v.dy<0&&!v.dx?o.y:y),Math.min(o.cfg?.boss?64:25,Math.round(u.width*z*(o.cfg?.boss?.42:.34))),o.cfg?.boss?9:4,0,0,2*Math.PI);c.fill()
  }
  if(v.id==='w_watcher')c.filter='hue-rotate(72deg)';
  // O Q usa exatamente os quadros do ataque normal, com a lâmina e o arco incandescentes.
  const gesto=o.id==='dwarf'&&!o.dead&&events.get(o);
  const forja=gesto&&valid(gesto,t)&&window.RPArte?.dwarf;
  const rubra=forja&&gesto.forja==='q'&&v.k==='attack'?forja.rubra():null;
  if(!forja||!forja.gesto(c,o,gesto.forja,t-gesto.start)){
   // O Leviatã Pálido desce na água onde caiu (`afunda`, em sprites-quests.js): o que passa da linha do chão não aparece.
   const F=o.dead&&u.afunda,desce=F?(q=>Math.round(q*q*(3-2*q)*F[2]))(clamp((age-F[0])/F[1],0,1)):0;
   if(desce){c.beginPath();c.rect(x-200,y-300,400,302);c.clip()}
   if(!F||desce<F[2])RPFull.draw(c,v.id,v.k,v.f,x,y+desce-(o.dead?0:u.lift),z,v.flip,v.id==='dwarf'&&RPCoresCombate.folha(o,rubra?'rubra':v.k,t)||rubra,o);
  }
  window.RPSom?.combat?.wing(o,v.k,v.f);
  c.restore()
 }
 function projectile(c,e,x,y,angle,t){
  const id=e.spriteId||e.source?.id;
  if(!id||!packs[id])return false;

  // The first two sheets include travel followed by an expanding hit.
  // Center on the actual energy bolt, not on the padded frame.
  if(/^w_satyr[123]$/.test(id)){
   if(e.key==='charge')return true;
   const hit=e.key==='impact',note=id==='w_satyr3';
   if(e.key!=='arrow'&&(!hit||note))return false;
   const im=imgs[id]?.projectile;if(!im?.naturalWidth)return false;
   const a=packs[id].anims.projectile,cut=note?a.n:id==='w_satyr1'?4:2;
   const f=hit?cut+clamp(Math.floor(t*(a.n-cut)),0,a.n-cut-1):Math.min(cut-1,Math.floor(t*cut));
   const cx=note?32:id==='w_satyr1'?96:74,cy=note?56-48*t:64;
   const z=(note?.75:hit?.62:.83)*(e.big?1.2:1);
   const lead=hit?0:Math.min(16,Math.hypot(e.to.x-e.x,e.to.y-e.y)*.35)*(1-t);
   c.save();c.imageSmoothingEnabled=false;
   c.translate(Math.round(x+Math.cos(angle)*lead),Math.round(y-18+(hit?0:-9*(1-t)+Math.sin(angle)*lead)));
   if(!hit&&!note)c.rotate(angle);
   c.drawImage(im,f*a.w,0,a.w,a.h,-Math.round(cx*z),-Math.round(cy*z),Math.round(a.w*z),Math.round(a.h*z));
   c.restore();return true
  }
  if(e.key==='charge'&&['w_drake','w_satyr','w_witch','w_eye','w_watcher'].includes(id))return true;
  if((id==='w_eye'||id==='w_watcher')&&(e.key==='orb'||e.key==='impact')){
   const hit=e.key==='impact',key=hit?'hiteffect':'projectile',image=imgs[id]?.[key];
   if(!image?.naturalWidth)return false;
   const q=packs[id].anims[key],f=clamp(Math.floor(t*q.n),0,q.n-1);
   const size=hit?(e.big?64:32):(e.big?28:18);
   // The sheet already draws the flash inside the iris. Hand off at its edge.
   const lead=hit?0:Math.min(19,Math.hypot(e.to.x-e.x,e.to.y-e.y)*.48)*(1-t);
   c.save();c.imageSmoothingEnabled=false;
   c.translate(Math.round(x+Math.cos(angle)*lead),Math.round(y-18+Math.sin(angle)*lead-(hit?0:12*(1-t))));
   if(!hit)c.rotate(angle);
   c.drawImage(image,q.w*f,0,q.w,q.h,-size/2,-size/2,size,size);c.restore();return true
  }
  let k='projectile',rotation=angle-Math.PI;
  if(e.key==='arrow'&&id==='w_satyr'){k='arrow';rotation=angle}
  else if(e.key==='orb'&&(id==='w_drake'||id==='w_witch')){
   if(id==='w_drake'&&Math.abs(Math.cos(angle)*Math.sin(angle))>.31){k='projectilediagonal';rotation=angle-3*Math.PI/4}
  }else return false;
  const clip=packs[id].anims[k],im=imgs[id]?.[k];
  if(!im?.naturalWidth)return false;
  const f=Math.floor(Math.max(0,worldTime-e.start)*19)%clip.n;
  const sz=k==='arrow'?32:e.big?32:26,h=Math.round(sz*clip.h/clip.w);
  c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y-18));c.rotate(rotation);
  c.drawImage(im,clip.w*f,0,clip.w,clip.h,-sz/2,-Math.round(h/2),sz,h);c.restore();
  return true
 }
 RPFull.render=sprite=render;RPFull.state=state;
 window.addEventListener('rp-hunt-travel',()=>{mirror.clear();if(p)clean(p);for(const o of monsters)clean(o)});
 // Onde está a mão, a boca ou a arma do chefe agora: [px à frente, px acima do pé]. Sem ponto medido, nada.
 function ponto(o,nome,t=worldTime){const v=state(o,t),u=packs[o.id],A=u?.anims[v.k],P=u?.pontos?.[A?.de||v.k]?.[nome],s=A?.seq,f=s?s[v.f%s.length]:v.f;return P?[P[f*2],P[f*2+1]]:null}
 return {extra,names,packs,rhythms,moves,awaken,start,finish,clean,dash,projectile,state,render,ponto}
})();

// @include afinidade.js
// @include regras-hunt.js
// @include ecos.js
// @include calibragem.js
// @include pocao-vida.js
// @include elites.js
// @include eco-painel.js
// @include salas.js
// @include chefes-mecanicas.js
// @include dev-menu.js
// Primeiro o que aparece ao entrar: heróis e moradores da cidade. O bestiário chega em segundo plano, um por vez.
// @include variantes-cor.js
// @include pets.js
const Sprites=(()=>{
 const queue=new Map();
 function list(){
  for(const [id,a] of Object.entries(RAW)){
   imgs[id]={};
   for(const name of Object.keys(a.anims))imgs[id][name]=new Image();
   queue.set(id,a)
  }
 }
 const one=(im,src)=>new Promise((done,fail)=>{im.onload=done;im.onerror=()=>fail(Error('Sprite indisponível'));im.src=src});
 // Variante de cor (variantes-cor.js): a folha recolorida é um canvas, e as 39 juntas pesavam 115 MB em quem nem tinha visto os bichos. Ela nasce no
 // primeiro uso e, na viagem seguinte, some se o mapa novo não tiver esse bicho (`solta`). A imagem como veio fica: refazer custa milésimos.
 const cores=new Map();
 function sobMedida(id){
  const F=cores.get(id)||{cruas:{},prontas:{}};cores.set(id,F);
  return (name,crua,de)=>{F.cruas[name]=crua;Object.defineProperty(imgs[id],name,{configurable:true,enumerable:true,get:()=>de?imgs[id][de]:F.prontas[name]??=RPCor.tinge(id,F.cruas[name])})}
 }
 function solta(ficam){for(const [id,F] of cores)if(!ficam.has(id))F.prontas={}}
 // Uma folha por vez, com folga entre elas, para a chegada não engasgar.
 async function pinta(id){const F=cores.get(id);for(const name of Object.keys(F?.cruas||{})){if(F.cruas[name]&&!F.prontas[name]){void imgs[id][name];await new Promise(ok=>setTimeout(ok,20))}}}
 function load(id){
  const a=queue.get(id);if(!a)return Promise.resolve();
  queue.delete(id);const cor=RPCor.tem(id)&&sobMedida(id);
  return Promise.all(Object.entries(a.anims).filter(([,v])=>!v.de).map(([name,v])=>{const im=imgs[id][name];return one(im,v.src).then(()=>cor&&cor(name,im))})).then(()=>{for(const [name,v] of Object.entries(a.anims))if(v.de)cor?cor(name,null,v.de):imgs[id][name]=imgs[id][v.de]})
 }
 async function rest(){
  for(const [id,a] of [...queue]){
   if(a.sozinho)continue;// chefe de quest e bicho de hunts.json: a folha só desce para quem entra lá (rp-hunt-travel) ou abre a ficha dele
   try{await load(id)}catch(e){console.warn(id,e)}
  }
 }
 async function first(){
  list();
  const town=(Frontier.special?.[0]?.kinds||[]),ids=new Set([...classes.flatMap(c=>skinList(c).map(v=>v[0])),...classes.map(c=>c.id),...town,'huge','w_sacerdote']);
  await Promise.all([...ids].filter(id=>queue.has(id)).map(load));
 }
 return {first,rest,load,pinta,solta,cores,pending:()=>queue.size}
})();
// Ao entrar numa hunt, as criaturas dela passam na frente da fila.
window.addEventListener('rp-hunt-travel',()=>{
 const z=ready&&p&&Frontier.huntAt(p);
 const daqui=new Set(z?.kinds||[]);Sprites.solta(daqui);
 for(const id of daqui)Sprites.load(id).then(()=>Sprites.pinta(id)).catch(e=>console.warn(id,e))
});
async function init(){await loadWorld();await Sprites.first();for(let [i,c] of classes.entries()){let b=document.createElement('button');b.className='class';let v=document.createElement('canvas');v.width=78;v.height=59;let cx=v.getContext('2d');cx.imageSmoothingEnabled=false;let a=RAW[c.id],an=a.anims.idle;let scl=1.15;cx.drawImage(imgs[c.id].idle,0,0,a.w,an.h,Math.round(39-a.w*scl/2),Math.round(52-a.foot*scl),Math.round(a.w*scl),Math.round(an.h*scl));b.append(v);let n=document.createElement('b');n.textContent=c.name;b.append(n);let r=document.createElement('small');r.textContent=c.role;b.append(r);b.onclick=()=>{if(i!==selected)selectClass(i)};$('classes').append(b)}if(document.readyState==='loading')await new Promise(done=>document.addEventListener('DOMContentLoaded',done,{once:true}));Frontier.install();ready=true;selectClass(0,false);requestAnimationFrame(loop);Sprites.rest()}init().catch(e=>{$('alive').textContent='Erro ao carregar sprites';console.error(e)});
