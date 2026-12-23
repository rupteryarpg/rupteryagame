// @include sprites-compacteffects.js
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
const WORLD={cols:64,rows:448,start:[32,24],blocked:Array.from({length:448},()=>Array(64).fill(1)),props:[],foreground:[],portals:[],labels:[],spawns:[],contacts:[],ground:[]};
const W=WORLD.cols*32,H=WORLD.rows*32;
// A smaller native-pixel viewport gives a ~1.79x zoom without softening sprite art.
const camera={x:0,y:0,drawX:0,drawY:0};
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
const START=WORLD.start, worldImgs={}, animatedTiles=[];
let currentZone='',mapOpen=false;
function zoneName(){return "Elarion"}
function inView(x,y,w,h){return x+w>=camera.drawX&&x<=camera.drawX+viewport.width&&y+h>=camera.drawY&&y<=camera.drawY+viewport.height}
async function loadWorld(){await Promise.all([ruinLoad,OL.ready,rpLoaded]);Frontier.paint()}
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
function occupied(gx,gy,self){return [p,...monsters].some(o=>o&&o!==self&&!o.dead&&!(self===p&&o.id==='cat')&&((o.gx===gx&&o.gy===gy)||(o.step&&o.step.fgx===gx&&o.step.fgy===gy)))}
function canStep(o,gx,gy,dx,dy){return !!(dx||dy)&&!(o!==p&&portalAt(gx+dx,gy+dy))&&terrainStep(gx,gy,dx,dy)&&!occupied(gx+dx,gy+dy,o)}
function place(o,gx,gy){Object.assign(o,center(gx,gy));o.step=null;o.moving=false}
function settle(o){if(o.step)place(o,o.gx,o.gy)}
function nearestFree(o,wanted){let t=atCell(wanted),best=null,dist=Infinity;if(walkable(t.gx,t.gy)&&!occupied(t.gx,t.gy,o))return center(t.gx,t.gy);const hz=Frontier.huntAt(t);for(let y=hz?.base||0;y<(hz?hz.base+48:ROWS);y++)for(let x=0;x<(hz?64:COLS);x++)if(walkable(x,y)&&!occupied(x,y,o)){let d=(x-t.gx)**2+(y-t.gy)**2;if(d<dist){best=center(x,y);dist=d}}return best}
function face(o,dx,dy){if(Math.hypot(dx,dy)>1)o.facing=dir8(dx,dy);if(Math.abs(dx)>1)o.flip=dx<0;if(RAW[o.id].four&&Math.hypot(dx,dy)>1)o.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):(dy<0?3:0)}
function startStep(o,dx,dy,speed){dx=Math.sign(dx);dy=Math.sign(dy);if(o.step||o.dead||!canStep(o,o.gx,o.gy,dx,dy))return false;
 if(o===p)speed=Armory.stars.speed(speed);
 let from={x:o.x,y:o.y},fgx=o.gx,fgy=o.gy,to=center(o.gx+dx,o.gy+dy);face(o,dx*32,dy*32);o.gx=to.gx;o.gy=to.gy;
 o.step={fx:from.x,fy:from.y,fgx,fgy,tx:to.x,ty:to.y,elapsed:0,duration:TILE/speed*(dx&&dy?DIAGONAL_DELAY:1)};o.moving=true;return true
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
  if(o===p&&portalAt(t.gx+dx,t.gy+dy)&&(t.gx+dx!==dest.gx||t.gy+dy!==dest.gy))continue;let ni=idx(t.gx+dx,t.gy+dy);if(closed.has(ni))continue;let cost=score.get(cur)+(dx&&dy?DIAGONAL_DELAY:1);if(cost<(score.get(ni)??Infinity)){score.set(ni,cost);prev.set(ni,cur);if(!open.includes(ni))open.push(ni)}}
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
function action(o,state,dur){if(state==="death"){o.fullMotion=o.fullAttack=null;o.fullBless=0}o.action=state;o.actionStart=worldTime;o.actionEnd=worldTime+dur;o.actionDur=dur}
function log(txt,cls=''){let el=document.createElement('div');el.className=cls;el.textContent=txt;$('log').prepend(el);while($('log').children.length>25)$('log').lastChild.remove()}
function notify(t){$('notice').textContent=t;$('notice').classList.add('show');noticeT=worldTime+2.1}
function selectClass(i,announce=true){portalLock=0;clearSam();rings=[];selected=i;let c=classes[i];p={id:c.id,c,...center(...START),step:null,hp:c.hp,maxhp:c.hp,mp:c.mp,maxmp:c.mp,level:1,xp:0,gold:0,kills:0,pots:5,flip:false,dir:3,phase:0,cd:{q:0,e:0,r:0},nextAtk:0,guard:0,boost:0,dead:false,actionEnd:0,moving:false};updateCamera(0,true);target=null;auto=false;path=[];pendingDir=null;clickMark=null;monsters=[];shots=[];particles=[];floaters=[];spawnAll();$('death').classList.remove('show');document.querySelectorAll('.class').forEach((el,j)=>el.classList.toggle('active',j===i));$('role').textContent=c.role;$('className').textContent=c.name;$('classDesc').textContent=c.desc;$('statHp').textContent=c.hp;$('statDmg').textContent=c.dmg;$('statRange').textContent=rangeSQM(c)+' SQM';$('statSpeed').textContent=(c.speed/TILE).toFixed(1)+' SQM/s';$('log').innerHTML='';log('Chegou à Elarion como '+c.name+'.','good');if(announce)notify(c.name+' pronto para lutar');createSkills();updateUI()}

// Bichos iniciais (arte em arte/bichos, só ataque básico). bar = altura do nome sobre o sprite.
const MOB_TYPES={w_rat:{name:'Ratazana',level:2,hp:70,xp:40,gold:7,dmg:9,speed:80,range:1,bar:30},w_rat_gigante:{name:'Ratazana Gigante',level:7,hp:150,xp:99,gold:18,dmg:21,speed:84,range:1,bar:36},
 w_slime:{name:'Slime',level:12,hp:280,xp:160,gold:28,dmg:30,speed:56,range:1,bar:28},w_slime_azul:{name:'Slime Azul',level:20,hp:480,xp:250,gold:44,dmg:46,speed:60,range:1,bar:31},
 liz:{name:'Lizardman',hp:73,xp:44,gold:8,dmg:11,speed:66,range:1},kob:{name:'Kobold Warrior',hp:163,xp:110,gold:20,dmg:24,speed:72,range:1},// Os três demônios são a hunt do sul do Hades: Pequeno 150, Voador 165 e de Sangue 178.
 fly:{name:'Demônio Voador',hp:3594,xp:1837,gold:334,dmg:362,speed:96,range:3},tiny:{name:'Demônio Pequeno',hp:3264,xp:1672,gold:304,dmg:330,speed:100,range:1},blood:{name:'Monstro de Sangue',hp:3880,xp:1980,gold:360,dmg:390,speed:92,range:1},cat:{name:'Gato',hp:1,xp:0,gold:0,dmg:0,speed:54,range:0,passive:true},
 // Vorgath na visão lateral (pacote GandalfHardcore Hell): as mesmas faixas de força dos monstros antigos do andar (132 a 178).
 inf_condenado:{name:'Condenado',hp:2868,xp:1474,gold:268,dmg:291,speed:92,range:1,bar:52},inf_diabrete:{name:'Diabrete Rubro',hp:3154,xp:1617,gold:294,dmg:319,speed:106,range:5,bar:52},inf_cranio:{name:'Crânio Ardente',hp:3264,xp:1672,gold:304,dmg:330,speed:100,range:4,bar:60},
 inf_olho:{name:'Olho do Abismo',hp:3440,xp:1760,gold:320,dmg:347,speed:100,range:5,bar:52},inf_ardente:{name:'Condenado em Chamas',hp:3594,xp:1837,gold:334,dmg:362,speed:96,range:1,bar:54},inf_anciao:{name:'Ancião do Abismo',hp:3880,xp:1980,gold:360,dmg:390,speed:92,range:4,bar:62}};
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
}
// Força do golpe em andamento, em múltiplos do ataque. É o que segue para o servidor, que calcula o dano.
let golpeForca=0;
function damageMob(m,n){if(!m||m.dead||m.passive)return;if(p){p.immune=0;p.batalhaEm=worldTime}n=paraCima(n);if(window.RPWorld?.live())return window.RPWorld.registerHit(m,n,golpeForca);m.hp=Math.max(0,m.hp-n);if(n>0)window.RPSom?.combat?.impact(m,true);m.aggro=true;float(m.x,m.y-42,'-'+n,'#ffe3ae');burst(m.x,m.y-20,'#e8b276',6);if(m.hp<=0){settle(m);m.dead=true;m.moving=false;m.pendingHit=0;action(m,'death',.85);m.respawn=worldTime+respawnEm(m);p.kills++;Elites.coins(m,1,HuntRules.risk());window.RPSom?.coin();m.reward=window.RHUNT?.reward(m.rawReward)??m.rawReward;p.xp+=m.reward;float(m.x,m.y-47,'+'+m.reward+' XP',m.reward>m.cfg.xp?'#90fdd6':'#e8cd7e');log(m.cfg.name+' derrotado · +'+m.reward+' XP · +'+m.coins+' ouro','good');if(target===m){target=null;auto=false;path=[]}while(p.xp>=needXP()){p.xp-=needXP();p.level++;p.maxhp+=15;p.maxmp+=12;p.hp=p.maxhp;p.mp=p.maxmp;notify('NÍVEL '+p.level+'!');log('Nível '+p.level+' alcançado. Vida e mana restauradas.','good')}}else if(!m.pendingHit){action(m,'hurt',.24)}}
function damagePlayer(n,m){if(p.dead||Frontier.sheltered(p)||worldTime<(p.immune||0))return;p.batalhaEm=worldTime;let val=Math.max(1,paraCima(n*(p.guard>worldTime?.34:1)));p.hp=Math.max(0,p.hp-val);window.RPSom?.combat?.impact(m,false);float(p.x,p.y-42,'-'+val,'#ff9382');burst(p.x,p.y-17,'#c85d4e',5);if(p.hp<=0){settle(p);p.dead=true;p.moving=false;pendingDir=null;auto=false;path=[];action(p,'death',.8);$('death').classList.add('show');log('Você foi derrotado.','bad')}else if(!p.samDash&&worldTime>=(p.samLock||0)&&!p.pendingHit&&!(p.action==='attack'&&p.actionEnd>worldTime))action(p,'hurt',.24)}
// XP para passar do nível atual ao próximo: a curva do Tibia (50·n² − 150·n + 200). Igual a proximo_nivel no servidor.
function needXP(){const n=p.level;return 50*n*n-150*n+200}
function baseDamage(){return p.c.dmg+(p.level-1)*3}
function projectile(m,dmg,kind='arrow',spriteId=null){window.RPSom?.combat?.shot(arguments.length===2);const from=p.id==='clerig'&&window.RPClerig?.muzzle(m)||p.id==='arch'&&window.RPArte&&(face(p,m.x-p.x,m.y-p.y),RPArte.arch.boca(p))||(p.id==='mage'||p.id==='pyro')&&window.RPArte?.arma&&(face(p,m.x-p.x,m.y-p.y),RPArte.arma(p,m))||{x:p.x,y:p.y-21};shots.push({spriteId,x:from.x,y:from.y,tx:m.x,ty:m.y-22,m,dmg,kind,life:0})}
function attack(){if(p.fullMotion?.k==="throw"&&worldTime<p.fullMotion.start+RPFull.catchTime)return false;if(p.dead||p.samDash||worldTime<(p.samLock||0)||worldTime<p.nextAtk)return false;let m=target&&!target.dead?target:nearest(rangeSQM(p.c)*TILE);if(!m||tileDistance(p,m)>rangeSQM(p.c)||Frontier.sheltered(p)){if(target&&!target.dead)auto=true;return false}if(!RPCombat.clear(p,m)||m.passive)return false;RPCombat.basic(p,m);target=m;p.alvoGolpe={m,ate:worldTime+1};face(p,m.x-p.x,m.y-p.y);const ritmo=p.c.rate*(p.id==='monk'?RPCombat.monge.ritmo(m):1);p.nextAtk=worldTime+ritmo;action(p,p.id==='monk'&&RPCombat.monge.alterna()?'attack2':'attack',Math.min(.5,ritmo*.72));p.pendingHit={m,dir:{...p.facing},at:worldTime+RPFull.onBasic(p),melee:p.id==='mage'&&p.meleeAt!=null&&p.meleeAt===p.actionStart,damage:baseDamage()*(p.boost>worldTime?1.35:1),range:rangeSQM(p.c)};window.RPSom?.combat?.basic(p.pendingHit);if(p.id==='sam'){let o=samOrigin(),d=p.facing||samDirection();samSchedule(.035,()=>samVFX('basic',p,d,.405,{scale:.74,forward:12,vertical:-15,follow:true}));}return true}
function skill(key){if(p.id==='sam')return samCast(key);if(p.dead||!p.cd||worldTime<p.cd[key])return;let cost={q:15,e:22,r:40}[key],cool={q:3.8,e:7,r:13}[key];if(p.mp<cost){notify('Mana insuficiente');return}let c=p.c,m=target&&!target.dead?target:nearest(c.type==='ranged'?7*TILE:c.range+24), hit=(key!=='e');if(key==='q'&&!m&&c.type!=='aoe'){notify('Selecione um inimigo próximo');return}if(key==='q'&&m&&tileDistance(p,m)>(c.type==='ranged'?7:rangeSQM(c)+1)&&c.type!=='aoe'){notify('Alvo fora do alcance');return}if(key==='r'&&c.type==='ranged'&&c.id!=='pyro'&&(!m||tileDistance(p,m)>7)){notify('Selecione um inimigo próximo');return}p.mp-=cost;p.cd[key]=worldTime+cool;if(m)face(p,m.x-p.x,m.y-p.y);if(hit)action(p,'attack',.55);if(key==='q'){if(c.type==='ranged')projectile(m,Armory.spellDamage()*2.05);else if(c.type==='aoe'){for(let v of monsters)if(!v.dead&&tileDistance(p,v)<=2)damageMob(v,baseDamage()*1.85);ringFX(p.x,p.y,77,'#e6c08a')}else{damageMob(m,baseDamage()*1.95);ringFX(m.x,m.y,25,'#f5d9a2');if(c.type==='tank'&&!m.dead){m.stun=worldTime+1.3;m.pendingHit=0}}}else if(key==='e'){if(c.type==='tank'||c.id==='glad'){p.guard=worldTime+4;if(c.id==='pal'){p.hp=Math.min(p.maxhp,p.hp+45);float(p.x,p.y-44,'+45','#a5e29a')}ringFX(p.x,p.y,31,'#a9d7b1')}else if(c.id==='viking'){p.boost=worldTime+5;ringFX(p.x,p.y,40,'#e6b86e')}else{let dx=m?m.x-p.x:(p.flip?-1:1),dy=m?m.y-p.y:0;if(c.type==='ranged'){dx=-dx;dy=-dy}if(Math.abs(dx)<Math.abs(dy)*.4)dx=0;if(Math.abs(dy)<Math.abs(dx)*.4)dy=0;dash(p,dx,dy,2);p.guard=worldTime+1.2;ringFX(p.x,p.y,28,'#cce5d1')}}else{let center=c.type==='ranged'&&c.id!=='pyro'?m:p, radius=c.type==='ranged'&&c.id!=='pyro'?83:105;for(let v of monsters)if(!v.dead&&tileDistance(center,v)<=Math.round(radius/TILE))damageMob(v,Armory.spellDamage()*2.75);ringFX(center.x,center.y,radius,'#edc16d');if(c.type==='tank')p.guard=worldTime+3}log(c[key]+' utilizada.','good')}
// Samurai VFX runtime: frame-based source atlases (PVFX Foundry + palette-adapted Warrior).
// @include sprites-sam_atlas.js
const samImages={};
let samFX=[],samGhosts=[],samCracks=[],samRifts=[],samEvents=[],samShake=null;
const SAM_PALETTE={dark:'#28445d',blue:'#469aaf',cyan:'#8ce6e4',white:'#fff5d6',gold:'#d6aa6d',red:'#c55b46'};
const samDuration=(name,start=0,end=SAM_ATLAS[name].frames.length)=>SAM_ATLAS[name].frames.slice(start,end).reduce((a,f)=>a+f[4],0);
async function loadSamFX(){await Promise.all(Object.entries(SAM_ATLAS).map(([k,v])=>new Promise((resolve,reject)=>{let im=new Image();samImages[k]=im;im.onload=resolve;im.onerror=reject;im.src=v.src})))}
function clearSam(){samFX=[];samGhosts=[];samCracks=[];samRifts=[];samEvents=[];samShake=null;if(p){p.samDash=null;p.samLock=0;p.samFreeze=null}}
function dir8(dx,dy){if(!dx&&!dy)return {dx:1,dy:0};let a=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4;return {dx:Math.round(Math.cos(a)),dy:Math.round(Math.sin(a))}}
function samDirection(useTarget=true){let k=directionInput();if(k.dx||k.dy)return k;if(useTarget){let m=target&&!target.dead&&tileDistance(p,target)<=7?target:null;if(m)return dir8(m.gx-p.gx,m.gy-p.gy)}return p.facing||{dx:p.flip?-1:1,dy:0}}
function samOrigin(){return {...center(p.gx,p.gy)}}
function samSchedule(delay,fn){samEvents.push({at:worldTime+delay,owner:p,fn})}
function samUnit(d){let n=Math.hypot(d.dx,d.dy)||1;return {x:d.dx/n,y:d.dy/n}}
function samOffset(o,d,forward=0,vertical=0){let u=samUnit(d);return {x:o.x+u.x*forward,y:o.y+u.y*forward+vertical}}
function samVFX(type,o,d,life,extra={}){let a=SAM_ATLAS[type];if(!a)return;let start=extra.start||0,end=extra.end||a.frames.length;let duration=life||samDuration(type,start,end);let f={type,x:o.x,y:o.y,dx:d.dx,dy:d.dy,born:worldTime,life:duration,start,end,...extra};samFX.push(f);return f}
function samSample(f){let a=SAM_ATLAS[f.type],elapsed=clamp(worldTime-f.born,0,f.life),total=samDuration(f.type,f.start,f.end),time=elapsed/Math.max(.001,f.life)*total;for(let i=f.start;i<f.end;i++){if(time<a.frames[i][4])return i;time-=a.frames[i][4]}return f.end-1}
function samFrame(c,name,index,x,y,d={dx:1,dy:0},opts={}){let a=SAM_ATLAS[name],im=samImages[name];if(!a||!im?.complete)return;let f=a.frames[index];if(!f||!f[5])return;let pivot=opts.pivot||a.pivot,sx=opts.sx||opts.scale||1,sy=opts.sy||opts.scale||1;let [px,py]=pivot;c.save();c.globalAlpha*=opts.alpha??1;c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.rotate(Math.atan2(d.dy,d.dx));if(opts.mirror)c.scale(1,-1);c.drawImage(im,f[0],f[1],f[2],f[3],Math.round(-px*sx),Math.round(-py*sy),Math.round(f[2]*sx),Math.round(f[3]*sy));c.restore()}
function samDrawFx(c,f){let idx=samSample(f),pos={x:f.x,y:f.y},d=f;
 if(f.follow&&p&&!p.dead)pos={x:p.x,y:p.y};
 if(f.type==='beam'){
  let age=worldTime-f.born,dist=Math.hypot(f.dx,f.dy)*TILE,travel=Math.max(.10,(f.length-1)*.065),hold=travel+.045;let lead=Math.min(f.length*dist,dist*(1+age/.065));pos=samOffset(f,f,lead,-14);idx=age<hold?1+Math.min(2,Math.floor(age/hold*3)):4+Math.min(4,Math.floor((age-hold)/Math.max(.04,f.life-hold)*5));let bounds=SAM_ATLAS.beam.frames[idx][5];if(!bounds)return;
  // Anchor the actual bright edge to the currently affected SQM instead of the sheet's center.
  samFrame(c,f.type,idx,pos.x,pos.y,d,{sx:1.48,sy:1.8,pivot:[bounds[2]-5,32],alpha:1});return;
 }
 if(f.type==='lines'&&f.follow){pos=samOffset(pos,d,-15,-16)}else pos=samOffset(pos,d,f.forward||0,f.vertical||0);
 samFrame(c,f.type,idx,pos.x,pos.y,d,f);
}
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
function samImpact(m,d,heavy=false){if(!m)return;samVFX('spark',{x:m.x,y:m.y-17},d,heavy?.31:.23,{scale:heavy?.73:.51});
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
 samStopMove();p.facing=d;face(p,d.dx*32,d.dy*32);p.mp-=cost;p.cd[key]=worldTime+cool;
 if(key==='q'){
  p.samLock=worldTime+.53;p.nextAtk=Math.max(p.nextAtk,p.samLock);action(p,'attack',.27);
  samVFX('flash',o,d,.23,{scale:.56,forward:8,vertical:-20,end:5});
  // Warrior double-slash frames 2 and 6 are the two brightest cutting strokes.
  samSchedule(.03,()=>samVFX('dual',o,d,.45,{scale:.88,forward:31,vertical:-15}));
  samSchedule(.12,()=>samHitCells(area.cells,.95,new Set(),d));
  samSchedule(.24,()=>action(p,'attack',.25));
  samSchedule(.30,()=>samHitCells(area.cells,.95,new Set(),d));
 }else if(key==='e'){
  p.action=null;p.actionEnd=0;p.samDash={...d,remaining:3,nextGhost:worldTime,steps:0};p.guard=Math.max(p.guard,worldTime+.65);
  samVFX('flash',o,d,.20,{scale:.52,vertical:-14,end:5});
  samVFX('lines',o,d,.48,{scale:1.03,follow:true});samDashNext();
 }else{
  p.samLock=worldTime+.8;p.nextAtk=Math.max(p.nextAtk,p.samLock);action(p,'attack',.68);
  samVFX('charge',o,d,.24,{scale:.74,forward:8,vertical:-24,end:5});
  samSchedule(.03,()=>samVFX('heavy',o,d,.49,{scale:1.22,forward:8,vertical:-12,end:7}));
  samSchedule(.24,()=>{
   let duration=.065*(area.length-1),hit=new Set();
   samVFX('beam',o,d,.52,{start:1,end:9,length:area.length});
   samRifts.push({x:o.x,y:o.y,dx:d.dx,dy:d.dy,length:area.length,born:worldTime,life:7.0,travel:duration+.065});
   samShake={born:worldTime,life:.30,amp:3};
   for(let i=0;i<area.spine.length;i++)samSchedule(i*.065,()=>{
    let t=area.spine[i];samCracks.push({x:t.x,y:t.y,dx:d.dx,dy:d.dy,born:worldTime,life:7.0});
    samVFX('rocks',t,d,.47,{scale:.70,start:2,end:12});
    samHitCells(area.cells.filter(c=>Math.ceil(c.distance)===i+1),3.15,hit,d,true);
    if(i===area.spine.length-1)samVFX('burst',t,d,.53,{scale:.67,start:1,end:12});
   });
  });
 }
 log(p.c[key]+' utilizada.','good');updateUI();
}
function samDashNext(){let q=p.samDash;if(!q)return false;if(q.remaining<=0||!startStep(p,q.dx,q.dy,410)){
 samVFX('dust',p,q,.36,{scale:.70,mirror:false});p.samDash=null;p.samLock=worldTime+.06;p.nextAtk=Math.max(p.nextAtk,p.samLock);return false}
 q.remaining--;q.steps++;samVFX('dust',{x:p.step.fx,y:p.step.fy},q,.43,{scale:.75,forward:-4});return true
}
function updateSam(){
 samFX=samFX.filter(e=>worldTime-e.born<e.life);samGhosts=samGhosts.filter(e=>worldTime-e.born<e.life);samCracks=samCracks.filter(e=>worldTime-e.born<e.life);samRifts=samRifts.filter(e=>worldTime-e.born<e.life);
 let due=samEvents.filter(e=>e.at<=worldTime);samEvents=samEvents.filter(e=>e.at>worldTime);for(let e of due)if(e.owner===p&&!p.dead)e.fn();
 if(p.dead){p.samDash=null;return}
 if(p.samDash){let q=p.samDash;if(worldTime>=q.nextGhost){samGhosts.push({o:{id:'sam',x:p.x,y:p.y,flip:p.flip,moving:true,phase:0,ghost:true},born:worldTime,life:.25,stamp:worldTime});q.nextGhost=worldTime+.040}if(!p.step)samDashNext()}
}
function samGroundFX(c){
 for(let f of samRifts){let age=worldTime-f.born,u=samUnit(f),dist=Math.hypot(f.dx,f.dy)*TILE*f.length,offset=Math.hypot(f.dx,f.dy)*TILE*.50;
  if(!inView(f.x-dist-40,f.y-dist-40,dist*2+80,dist*2+80))continue;
  let idx=age<f.travel?Math.min(6,Math.floor(age/f.travel*7)):age<f.travel+.32?7+Math.min(5,Math.floor((age-f.travel)/.32*6)):12;
  let a=Math.min(1,(f.life-age)/1.1),pos=samOffset(f,f,offset,0);
  // Source fissure opens from the left; keep its dark frame as a temporary ground scar.
  samFrame(c,'rift',idx,pos.x,pos.y,f,{sx:dist/100,sy:1.45,alpha:a});
 }
 for(let f of samFX)if(f.type==='dust')samDrawFx(c,f);
}
const ghostCanvas=document.createElement('canvas');ghostCanvas.width=128;ghostCanvas.height=112;const ghostCtx=ghostCanvas.getContext('2d');ghostCtx.imageSmoothingEnabled=false;
function samDrawGhosts(c){for(let f of samGhosts){let a=(1-(worldTime-f.born)/f.life)*.66;ghostCtx.clearRect(0,0,128,112);sprite(ghostCtx,{...f.o,x:64,y:84},f.stamp);ghostCtx.save();ghostCtx.globalCompositeOperation='source-atop';ghostCtx.fillStyle='#6cc8f7';ghostCtx.globalAlpha=.72;ghostCtx.fillRect(0,0,128,112);ghostCtx.restore();c.save();c.globalAlpha=a;c.drawImage(ghostCanvas,Math.round(f.o.x-64),Math.round(f.o.y-84));c.restore()}}
function samAirFX(c){for(let f of samFX)if(f.type!=='dust')samDrawFx(c,f)}
function samIcon(key){let canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;canvas.className='sam-icon';let c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#182a38';c.fillRect(1,1,30,30);let name={space:'basic',q:'dual',e:'lines',r:'beam'}[key],idx={space:3,q:2,e:2,r:2}[key],f=SAM_ATLAS[name].frames[idx],b=f[5];if(b){let w=b[2]-b[0],h=b[3]-b[1],scale=Math.min(27/w,27/h);c.drawImage(samImages[name],f[0]+b[0],f[1]+b[1],w,h,Math.round(16-w*scale/2),Math.round(16-h*scale/2),Math.round(w*scale),Math.round(h*scale))}if(key==='r'){let a=SAM_ATLAS.rift.frames[12],b=a[5];c.drawImage(samImages.rift,a[0]+b[0],a[1]+b[1],b[2]-b[0],b[3]-b[1],2,24,28,7)}return canvas}
function samCameraOffset(){if(!samShake)return {x:0,y:0};let age=worldTime-samShake.born;if(age>=samShake.life){samShake=null;return {x:0,y:0}}let power=samShake.amp*(1-age/samShake.life);return{x:Math.round(Math.sin(age*94)*power),y:Math.round(Math.cos(age*81)*power*.7)}}

let rings=[];function ringFX(x,y,r,color){rings.push({x,y,r,color,life:.48});burst(x,y-5,color,20)}
// Poções em três tamanhos, com nível mínimo e 1 s entre doses do mesmo tipo. A pequena de vida é o contador `pots`;
// as outras ficam na mochila e passam por rupteryaRPG.change('use'), que confere nível e espera. H e o auto farm usam a escolha do Farm manager (hunt.js).
const POCOES={vida:['pocoes','pocao-de-vida-media','pocao-de-vida-grande'],mana:['pocao-de-mana','pocao-de-mana-media','pocao-de-mana-grande']};
const fichaPocao=id=>Armory.book.get(id==='pocoes'?'pocao-de-vida':id);
function temPocao(id){return id==='pocoes'?p.pots>0:(window.rupteryaRPG?.bag?.()||[]).includes(id)}
function podePocao(id){return id==='pocoes'||(fichaPocao(id)?.level||1)<=p.level}
// A preferida, se houver; senão a maior que o nível deixa usar.
function escolhePocao(tipo,pref){const l=POCOES[tipo].filter(id=>temPocao(id)&&podePocao(id));return pref&&l.includes(pref)?pref:l.at(-1)||null}
function potion(id){
 if(typeof id!=='string')id=null;if(!p||p.dead)return;if(p.hp>=p.maxhp)return;
 id||=escolhePocao('vida',window.RPFarm?.pocao('vida'));
 if(!id){log('Sem poção de vida. Compre no Alquimista da praça.','bad');return}
 if(id!=='pocoes')return bolsaPocao(id);
 if(p.pots<=0||worldTime<(p.pocaoAte?.vida||0))return;
 p.pocaoAte??={};p.pocaoAte.vida=worldTime+1;
 p.pots--;RPFull.play(p,"h");const n=ganha(p,'hp',65+(p.rpg?.cura||0));float(p.x,p.y-42,'+'+n,'#a5e29a');ringFX(p.x,p.y,25,'#a5e29a');log('Poção de vida pequena utilizada.','good');if(window.RPWorld?.live())window.RPWorld.doing('pocao').catch(()=>{})
}
// Poção da mochila (vida ou mana). Online, o servidor tira o item e devolve a mana; a vida é a do próprio jogo.
let pocaoBusy=false;
function bolsaPocao(id){
 if(!p||p.dead||pocaoBusy)return;
 const n=(window.rupteryaRPG?.bag?.()||[]).indexOf(id),i=fichaPocao(id);if(n<0||!i)return;
 const hero=p,hp=p.hp,mp=p.mp;pocaoBusy=true;
 Promise.resolve(window.rupteryaRPG.change('use',n)).then(msg=>{
  if(hero!==p)return;
  if(p.hp>hp){RPFull.play(p,'h');float(p.x,p.y-42,'+'+paraCima(p.hp-hp),'#a5e29a');ringFX(p.x,p.y,25,'#a5e29a');log(i.name+' utilizada.','good')}
  else if(p.mp>mp){RPFull.play(p,'h');float(p.x,p.y-42,'+'+paraCima(p.mp-mp),'#7ac8ff');ringFX(p.x,p.y,25,'#5ab4ff');log(i.name+' utilizada.','good')}
  else if(msg&&!/Aguarde a poção/.test(msg))log(msg,'bad');updateUI()
 }).finally(()=>{pocaoBusy=false})
}
function manaPotion(id){
 if(typeof id!=='string')id=null;if(!p||p.dead)return;if(p.mp>=p.maxmp)return;
 id||=escolhePocao('mana',window.RPFarm?.pocao('mana'));
 if(!id){log('Sem poção de mana. Compre no Alquimista da praça.','bad');return}
 bolsaPocao(id)
}
function createSkills(){let s=$('skills');s.innerHTML='';let rows=[['space','⚔','Ataque',attack,'Ataque básico'],['q','✦',p.c.q,()=>skill('q'),'15 mana · 3,8 s'],['e','◈',p.c.e,()=>skill('e'),'22 mana · 7 s'],['r','✺',p.c.r,()=>skill('r'),'40 mana · 13 s'],['h','✚','Poção',potion,'Cura até 65 de vida']];for(let [k,sym,n,fn,desc] of rows){let b=document.createElement('button');b.className='skill';b.id='sk-'+k;b.title=n+' — '+desc;b.innerHTML='<span class="key">'+(k==='space'?'␣':k.toUpperCase())+'</span><span class="symbol">'+sym+'</span><span class="nm">'+n+'</span><span class="cool"></span>';if(p.id==='sam'&&k!=='h'){b.querySelector('.symbol').replaceWith(samIcon(k));b.title=n+' — '+({space:'Corte de katana · 1 SQM',q:'Dois cortes frontais, até 2 SQMs · 15 mana · 3,8 s',e:'Avança 3 SQMs na direção atual · 22 mana · 7 s',r:'Rasga até 5 SQMs à frente · 40 mana · 13 s'}[k])}b.onclick=fn;s.append(b)}}
function updateUI(){if(!p)return;for(let [id,v,max] of [['hp',p.hp,p.maxhp],['mp',p.mp,p.maxmp]]){$(id+'Fill').style.width=clamp(v/max*100,0,100)+'%';$(id+'Text').textContent=paraCima(v)+' / '+paraCima(max)}$('xpFill').style.width=p.xp/needXP()*100+'%';{const falta=Math.max(0,needXP()-p.xp),n=v=>Math.round(v).toLocaleString('pt-BR');$('xpText').textContent=n(p.xp)+' / '+n(needXP())+' · faltam '+n(falta)}$('playerName').textContent=p.nick||p.c.name;$('level').textContent='Nv. '+p.level;$('gold').textContent=p.gold;$('kills').textContent=p.kills;$('pots').textContent=p.pots;$('alive').textContent=zoneName()+' · '+monsters.filter(m=>!m.dead&&!m.passive&&tileDistance(m,p)<=9).length+' criaturas próximas';let z=zoneName();if(z!==currentZone){currentZone=z;$('zoneTag').textContent=z.toUpperCase();if(ready)notify(z)}$('mapCoords').textContent='SQM '+p.gx+', '+p.gy;updateMapMarker();$('target').hidden=!target||target.dead;if(target&&!target.dead){$('targetName').textContent=target.cfg.name+' · '+paraCima(target.hp)+'/'+paraCima(target.maxhp);$('targetHp').style.width=target.hp/target.maxhp*100+'%'}for(let k of ['q','e','r']){let t=p.cd[k]-worldTime;$('sk-'+k).querySelector('.cool').textContent=t>0?Math.ceil(t):''}$('sk-h').disabled=p.pots<=0||p.dead}
let emBriga=null;
function update(dt){worldTime+=dt;if(!p)return;if(RPCasa.ativo){RPCasa.passo(dt);return}Ecos.tick(dt);Salas.tick();Elites.warn();
 advance(p,dt);for(let m of monsters)advance(m,dt);updateSam();checkPortal();if(RPCasa.porta(p))return;
 if(!p.dead){
  ganha(p,'mp',dt*3.4);if(!monsters.some(m=>!m.dead&&m.aggro&&tileDistance(m,p)<4))ganha(p,'hp',dt*1.6);
  let dir=directionInput(),manual=dir.dx||dir.dy;if(manual){auto=false;path=[];walkGoal=null;clickMark=null}
  if(!p.step&&!p.samDash&&worldTime>=(p.samLock||0)){
   if(manual||pendingDir){let d=manual?dir:pendingDir;pendingDir=null;auto=false;path=[];clickMark=null;startStep(p,d.dx,d.dy,p.c.speed)}
   else if(auto&&target&&!target.dead){
    if(tileDistance(p,target)>rangeSQM(p.c)||(target.cfg.front&&(Frontier.locate(p)?.id!==target.cfg.zone||!Frontier.sight(p,target)))||Frontier.sheltered(p)){
     if(worldTime>=(p.nextChase||0)||!path.length){path=pathfind(p,target,Frontier.sheltered(p)?1:target.cfg.front&&(Frontier.locate(p)?.id!==target.cfg.zone||!Frontier.sight(p,target))?1:rangeSQM(p.c));p.nextChase=worldTime+.3}
     if(!follow(p,path,p.c.speed))p.nextChase=0;
    }else{path=[];attack()}
   }else if(path.length){if(!follow(p,path,p.c.speed)){path=walkGoal?pathfind(p,walkGoal,0,true):[];if(path.length)follow(p,path,p.c.speed)}}
  }
  // Bate andando, como no Tibia: quem já está lutando segue batendo no alvo enquanto ele estiver ao alcance.
  if(auto&&target)emBriga=target;else if(emBriga&&(emBriga!==target||emBriga.dead||tileDistance(p,emBriga)>10))emBriga=null;
  if(emBriga&&!emBriga.dead&&worldTime>=p.nextAtk&&tileDistance(p,emBriga)<=rangeSQM(p.c)&&!Frontier.sheltered(p))attack();
  if(keys[' '])attack();if(p.pendingHit&&worldTime>=p.pendingHit.at){let h=p.pendingHit;p.pendingHit=null;if(!h.m.dead&&tileDistance(p,h.m)<=h.range&&RPCombat.clear(p,h.m)){if(h.melee&&tileDistance(p,h.m)<=1){if(p.id==='glad'||p.id==='cent'||p.id==='viking')RPArte.bate(p.id,h.m,.8,{x:p.x,y:p.y,trovao:h.rune,furia:p.vkFury>worldTime});damageMob(h.m,h.damage)}else if(p.c.type==='ranged'){projectile(h.m,h.damage,'arrow',p.id==='mage'?costumes.mage:null);
   // Marca do caçador (arts.js): enquanto durar, o tiro básico do arqueiro também vai no marcado, com 60% do dano
   const mc=p.marca;if(p.id==='arch'&&mc){if(worldTime>mc.ate||mc.m.dead)p.marca=null;else if(mc.m!==h.m&&tileDistance(p,mc.m)<=7&&RPCombat.clear(p,mc.m))projectile(mc.m,h.damage*.6,'arrow',null)}}else{if(p.id==='dwarf')RPCombat.cleave(h);else{if(p.id==='glad'||p.id==='cent'||p.id==='viking')RPArte.bate(p.id,h.m,.8,{x:p.x,y:p.y,trovao:h.rune,furia:p.vkFury>worldTime});damageMob(h.m,h.damage)}if(p.id==='sam')samImpact(h.m,p.facing||{dx:1,dy:0})}}}
 }else p.pendingHit=null;
 for(let m of monsters){
  if(window.RPWorld?.mirror(m))continue;if(m.cfg.front){Frontier.think(m,dt);continue}if(m.dead){if(worldTime>=m.respawn)renasce(m);continue}if(m.passive){if(!m.step&&worldTime>=m.patrolAt){let dx=Math.floor(Math.random()*3)-1,dy=Math.floor(Math.random()*3)-1;if(tileDistance(m,m.home)>2){dx=Math.sign(m.home.gx-m.gx);dy=Math.sign(m.home.gy-m.gy)}startStep(m,dx,dy,m.cfg.speed);m.patrolAt=worldTime+2+Math.random()*4}continue}if(regionOf(m)!==regionOf(p)){m.aggro=false;m.pendingHit=0;continue}
  if(m.stun>worldTime){m.bite=null;continue}
  let d=tileDistance(m,p);if(d>18){if(m.aggro){m.aggro=false;m.pendingHit=0}continue}let homeD=tileDistance(m,m.home);if(!p.dead&&d<=3)m.aggro=true;if(d>9||p.dead){m.aggro=false;m.pendingHit=0;m.bite=null}if(!m.aggro&&homeD>2&&!m.step){if(worldTime>=m.nextPath||!m.route.length){m.route=pathfind(m,m.home,0,true);m.nextPath=worldTime+.8}follow(m,m.route,m.cfg.speed);continue}
  if(m.step)continue;
  if(m.aggro&&!p.dead){RPCombat.npc(m,dt)}else{if(worldTime>=m.patrolAt){let dx=Math.floor(Math.random()*3)-1,dy=Math.floor(Math.random()*3)-1;let t=center(m.home.gx+dx,m.home.gy+dy);m.route=pathfind(m,t,0,true);m.patrolAt=worldTime+3+Math.random()*4}
   if(m.route.length&&worldTime>=m.actionEnd&&!follow(m,m.route,48))m.route=[];
  }
 }
 for(let s of shots){s.life+=dt;if(s.m.dead){s.done=true;continue}s.tx=s.m.x;s.ty=s.m.y-22;let dx=s.tx-s.x,dy=s.ty-s.y,d=Math.hypot(dx,dy);if(d<9||d<340*dt){damageMob(s.m,s.dmg);s.done=true}else{s.x+=dx/d*340*dt;s.y+=dy/d*340*dt;s.angle=Math.atan2(dy,dx)}if(s.life>2)s.done=true}shots=shots.filter(s=>!s.done);
 for(let f of floaters){f.y-=dt*26;f.life-=dt}floaters=floaters.filter(f=>f.life>0);for(let v of particles){v.x+=v.vx*dt;v.y+=v.vy*dt;v.life-=dt}particles=particles.filter(v=>v.life>0);for(let r of rings)r.life-=dt;rings=rings.filter(r=>r.life>0);if(worldTime>noticeT)$('notice').classList.remove('show');if(clickMark){clickMark.life-=dt;if(clickMark.life<=0)clickMark=null}if(worldTime>uiClock){updateUI();uiClock=worldTime+.1}}
// Nomes dos monstros sem um por cima do outro. Uma vez por quadro, na ordem alvo, elite ou chefe e mais perto do herói, cada nome
// ocupa o seu lugar ou sobe uma linha; quem não acha espaço fica só com a barra de vida. Devolve quanto sobe, ou -1.
const nomes={t:-1,larg:new Map(),lugar:new Map()};
function lugarNome(o){
 if(nomes.t!==worldTime){
  nomes.t=worldTime;const f=RPCasa.foco(),caixas=[[f.x-24,f.y-61,f.x+24,f.y-46]],antes=nomes.lugar,peso=m=>m===target?-1e6:(m.cfg.elite||m.cfg.boss?-1e4:0)+Math.hypot(m.x-f.x,m.y-f.y);
  nomes.lugar=new Map();ctx.font='9px monospace';
  for(const m of monsters.filter(m=>!m.dead&&!m.passive&&m.cfg&&Math.abs(m.x-f.x)<viewport.width&&Math.abs(m.y-f.y)<viewport.height&&mesmoTrecho(m,p)).sort((a,b)=>peso(a)-peso(b))){
   const n=m.cfg.title||m.cfg.name;let w=nomes.larg.get(n);if(!w)nomes.larg.set(n,w=ctx.measureText(n).width/2+3);
   const y=m.y-(m.cfg.labelOffset||m.cfg.bar||45)-3,d=[Math.max(0,antes.get(m)??0),0,10].find(d=>!caixas.some(c=>m.x-w<c[2]&&m.x+w>c[0]&&y-d-9<c[3]&&y-d+1>c[1]));
   nomes.lugar.set(m,d??-1);if(d!==undefined)caixas.push([m.x-w,y-d-9,m.x+w,y-d+1])
  }
 }
 return nomes.lugar.get(o)??0
}
function render(){cameraTransform(1,0,0,1,0,0);ctx.clearRect(0,0,viewport.width,viewport.height);ctx.translate(-camera.drawX,-camera.drawY);drawWorld();if(!p)return;samGroundFX(ctx);Frontier.floorFX(ctx);if(clickMark){ctx.globalAlpha=clamp(clickMark.life,0,1);ctx.strokeStyle='#f5dd9a';ctx.lineWidth=1;ctx.strokeRect(clickMark.x-15.5,clickMark.y-15.5,31,31);ctx.globalAlpha=1}if(p.guard>worldTime&&!['mage','pyro'].includes(p.id))ellipse(ctx,p.x,p.y,18,10,'#92c4ac22','#a9d9b5',1);if(p.boost>worldTime)ellipse(ctx,p.x,p.y,18,10,'#d0a65a22','#d8b66c',1);for(let m of monsters){if(!m.dead&&!m.cfg.town&&mesmoTrecho(m,p)){ellipse(ctx,m.x,m.y,12,5,'#242b2260')}}if(!p.dead&&!RPCasa.ativo){ellipse(ctx,p.x,p.y,13,5,'#242b2266');let t=center(p.gx,p.gy);ctx.strokeStyle='#c7d8a988';ctx.lineWidth=1;ctx.strokeRect(t.x-15.5,t.y-15.5,31,31)}
 samDrawGhosts(ctx);const zc=Frontier.huntAt(p),copas=zc&&!zc.room&&!Lateral.de(zc)&&window.RPKit?.copas?window.RPKit.copas(zc.key,camera.drawX,camera.drawY-zc.base*32,viewport.width,viewport.height,[...monsters.filter(m=>!m.cfg?.town),...(window.RPWorld?.peerActors?.()||[]),p].map(o=>({x:o.x??o.v?.rx,y:o.y-zc.base*32,vivo:!o.dead})),p.x,p.y-zc.base*32).map(c=>({kind:'copa',y:c.y+zc.base*32,c,base:zc.base*32})):[];let sorted=[...copas,...(Frontier.town(p)?[...(Lateral.de(zc)?[]:[Object.assign(patrol(),{passive:true})]),rondaSacerdote()]:[]),...WORLD.props.filter(o=>inView(o.x-o.w/2,o.y-o.h,o.w,o.h)),...monsters.filter(m=>!m.cfg?.town&&inView(m.x-84,m.y-112,168,150)&&mesmoTrecho(m,p)),...WORLD.portals.map(o=>({...o,x:o.gx*32+16,y:o.gy*32+15,kind:'portal'})),...(window.RPWorld?.peerActors?.()||[]),p].sort((a,b)=>a.y-b.y);for(let o of sorted){if(o.kind==='copa'){o.c.desenhar(ctx,0,o.base);continue}if(o===guard){drawGuard();continue}if(o===sacerdote){drawSacerdote();continue}if(o.kind==='peer'){window.RPWorld.drawPeer(o);continue}if(o.kind==='prop'){drawProp(ctx,o,worldTime*1000);continue}if(o.kind==='portal'){drawPortal(ctx,o);continue}if(o.dead&&o!==p&&o.respawn-worldTime<.7)ctx.globalAlpha=clamp((o.respawn-worldTime)/.7,0,1);
  if(o!==p||!RPCasa.ativo)o!==p&&o.cfg?.elite?Elites.draw(ctx,o,worldTime):sprite(ctx,o,worldTime);
  ctx.globalAlpha=1;if(!o.dead&&!o.passive){const pos=o===p?RPCasa.foco():o;let enemy=o!==p,barW=o.cfg?.boss?55:enemy?32:36,x=Math.round(pos.x-barW/2),y=Math.round(pos.y-(o.cfg?.labelOffset||o.cfg?.bar|| (enemy?45:o.id==='mage'?47+Math.round(12*clamp(Math.min(p.guard-worldTime,worldTime-p.guard+1.2)/.085,0,1)):o.id==='dwarf'?47-Math.min(0,RPFull.state(o,worldTime).dy):47)));ctx.fillStyle='#18221ee8';ctx.fillRect(x-1,y-1,barW+2,5);ctx.fillStyle=enemy?'#b85645':window.RPWorld?.party?.()?'#3f9dff':'#76b977';ctx.fillRect(x,y,Math.max(0,Math.round(barW*o.hp/o.maxhp)),3);if(enemy){const sobe=lugarNome(o);if(sobe>=0){ctx.font='9px monospace';ctx.textAlign='center';ctx.lineWidth=2;ctx.strokeStyle='#232822';ctx.strokeText(o.cfg.title||o.cfg.name,Math.round(o.x),y-4-sobe);ctx.fillStyle=o.cfg.elite?Elites.tint(o):o.cfg.echo?window.RPEcosDados[o.id][7]:o.cfg.boss?'#ffe094':'#f4e6cb';ctx.fillText(o.cfg.title||o.cfg.name,Math.round(o.x),y-4-sobe)}}else{ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.strokeStyle='#1a211c';ctx.lineWidth=2;ctx.strokeText(p.nick||p.c.name,Math.round(pos.x),y-4);ctx.fillStyle=window.RPWorld?.party?.()?'#9fd2ff':'#cfe5b8';ctx.fillText(p.nick||p.c.name,Math.round(pos.x),y-4);const gd=window.RPGuilda?.estado()?.guilda;if(gd)window.rpTagGuilda?.(ctx,gd.nome,gd.cargo,Math.round(pos.x),y-15)}}}
 for(let o of WORLD.foreground)drawProp(ctx,o,worldTime*1000);if(Lateral.de(zc))Lateral.frente(ctx,zc,p,camera.drawX,camera.drawY,viewport.width,viewport.height);samAirFX(ctx);Frontier.effects(ctx);window.RPCombat?.draw(ctx);Frontier.labelsOnTop(ctx);for(let r of rings){ctx.globalAlpha=r.life/.48;let a=1-r.life/.48;ellipse(ctx,r.x,r.y,r.r*(.3+a*.7),r.r*(.18+a*.37),null,r.color,2);ctx.globalAlpha=1}for(let s of shots){ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle||0);
if(['mage','pyro','clerig'].includes(p.id)&&window.RPClassFX){window.RPClassFX.drawProjectile(ctx,s,p.id);ctx.restore();continue}if(p.id==='arch'&&window.RPArte){RPArte.arch.pinta(ctx);ctx.restore();continue}if(p.id==='mage'){ctx.drawImage(imgs.mage.orb,Math.floor(worldTime*14)%5*32,0,32,32,-16,-16,32,32);ctx.restore();continue}let im=imgs.arch.arrow;if(im)ctx.drawImage(im,-16,-16,32,32);else{ctx.strokeStyle='#e6d7a0';ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(7,0);ctx.stroke()}ctx.restore()}for(let v of particles){ctx.globalAlpha=clamp(v.life/v.max,0,1);ctx.fillStyle=v.color;ctx.fillRect(v.x|0,v.y|0,2,2)}ctx.globalAlpha=1;Brilho.draw(ctx);for(let f of floaters){ctx.globalAlpha=clamp(f.life*2,0,1);ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle=f.stroke||'#181c18';ctx.strokeText(f.text,Math.round(f.x),Math.round(f.y));ctx.fillStyle=f.color;ctx.fillText(f.text,Math.round(f.x),Math.round(f.y))}ctx.globalAlpha=1}
// O próximo quadro é agendado antes: um erro isolado não congela o jogo.
// Em monitores de 120/144 Hz, o teto evita simular e desenhar mais do que o necessário.
const FRAME=1000/75;
let loopErrors=0;
function loop(t){requestAnimationFrame(loop);if(t-last<FRAME-1.5)return;try{turn(t)}catch(e){if(loopErrors++<5){console.error('Quadro ignorado',e);if(typeof RPRelato!=='undefined')RPRelato.erro(e,'quadro')}}}
let ultimoBalcao=0
function turn(t){
 const dt=Math.min(.12,Math.max(0,(t-last)/1000));last=t;
 if(!ready||window.RPMaps?.editing||document.body.hasAttribute('data-cover'))return;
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
cv.addEventListener('pointerdown',e=>{if(!ready||p.dead||RPCasa.ativo||e.button!==0)return;if(noSacerdote(eventXY(e))){e.stopImmediatePropagation();e.preventDefault();abrirBencao()}},true);
cv.addEventListener('pointerdown',e=>{if(!ready||p.dead)return;let o=eventXY(e);if(RPCasa.ativo){RPCasa.clique(o);return}if(e.button===0){let po=WORLD.portals.find(q=>Math.abs(o.x-(q.gx*32+16))<34&&o.y>=q.gy*32-56&&o.y<=q.gy*32+22);if(po){auto=false;target=null;pendingDir=null;walkGoal=center(po.gx,po.gy);path=pathfind(p,walkGoal,0,false);clickMark={...walkGoal,life:2};return}}let m=mobAt(o);if(e.button===2||m){if(m)pick(m,e.button===2||e.pointerType==='touch'||e.button===0);else if(e.button===2){let n=nearest(240);if(n)pick(n)}return}if(e.button===0){if(window.rpMoveMode==='wasd'&&e.pointerType!=='touch'&&!document.body.classList.contains('rp-touch'))return;if(emBriga!==target)target=null;auto=false;pendingDir=null;walkGoal=o;path=pathfind(p,o,0,true);clickMark={...(path[path.length-1]||center(p.gx,p.gy)),life:2.0}}});
function updateMapMarker(){if(!p)return;const z=Frontier.huntAt(p);if(z){$('mapMarker').style.left=p.x/2048*100+'%';$('mapMarker').style.top=(p.y-z.base*32)/1536*100+'%';return}$('mapMarker').style.left=(p.x/W*100)+'%';$('mapMarker').style.top=(p.y/H*100)+'%'}
function toggleMap(open=!mapOpen){if(open)Frontier.atlasState(Frontier.huntAt(p));mapOpen=open;paused=open;$('mapOverlay').hidden=!open;keys={};pendingDir=null;updateMapMarker()}
$('worldMap').onclick=()=>toggleMap();$('closeMap').onclick=()=>toggleMap(false);$('atlasView').onclick=e=>{if(!ready||p.dead)return;let r=$('atlasView').getBoundingClientRect(),o={x:Math.min(W-1,Math.max(0,(e.clientX-r.left)/r.width*W)),y:Math.min(H-1,Math.max(0,(e.clientY-r.top)/r.height*H))};auto=false;target=null;if((o.x>=88*32)!==(p.gx>=88)){let po=WORLD.portals.find(q=>(q.gx>=88)===(p.gx>=88));o=center(po.gx,po.gy);notify('Caminhando até o portal')}walkGoal=o;path=pathfind(p,o,0,true);clickMark={...(path[path.length-1]||center(p.gx,p.gy)),life:2};toggleMap(false)};
const moveKeys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','numpad1','numpad2','numpad3','numpad4','numpad6','numpad7','numpad8','numpad9'];
function inputKey(e){return /^Numpad[1-9]$/.test(e.code)?e.code.toLowerCase():e.key.toLowerCase()}
window.addEventListener('keydown',e=>{let k=inputKey(e);if(k==='tab')return;if(RPCasa.tecla(k)){e.preventDefault();return}if(window.rpMoveMode==='click'&&!document.body.classList.contains('rp-touch')&&moveKeys.includes(k)){e.preventDefault();return;}if(k==='m'||(k==='escape'&&mapOpen)){e.preventDefault();if(!e.repeat)toggleMap();return}if(mapOpen)return;if([...moveKeys,' ','tab','q','e','r','h'].includes(k)){e.preventDefault();keys[k]=true;if(moveKeys.includes(k)){if(!e.repeat){let d=directionInput();if(d.dx||d.dy)pendingDir=d}return}if(e.repeat||!ready)return;if(k==='tab'){let alive=monsters.filter(m=>!m.dead&&!m.passive&&inView(m.x-16,m.y-45,32,50)).sort((a,b)=>tileDistance(p,a)-tileDistance(p,b));if(alive.length)pick(alive[(alive.indexOf(target)+1)%alive.length],false)}else if(['q','e','r'].includes(k))skill(k);else if(k==='h')potion();else if(k===' ')attack()}});
window.addEventListener('keyup',e=>{keys[inputKey(e)]=false});window.addEventListener('blur',()=>{keys={};pendingDir=null});
for(let b of document.querySelectorAll('[data-dir]')){let k=b.dataset.dir;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[k]=true;let d=directionInput();if(d.dx||d.dy)pendingDir=d};b.onpointerup=b.onpointercancel=()=>keys[k]=false}
$('mobileTarget').onclick=()=>{let m=nearest(9*TILE);if(m)pick(m,false)};$('mobileAttack').onclick=()=>{if(!target)target=nearest(9*TILE);if(target)auto=true;attack()};$('reset').onclick=()=>selectClass(selected);$('respawn').onclick=()=>{clearSam();p.dead=false;p.hp=p.maxhp;p.mp=p.maxmp;let h=nearestFree(p,center(...START));if(h)place(p,h.gx,h.gy);pendingDir=null;updateCamera(0,true);p.actionEnd=0;p.action=null;p.pendingHit=null;target=null;auto=false;path=[];window.RPClassFX?.clear();window.RPCombat?.reset();shots=[];walkGoal=clickMark=null;
 window.dispatchEvent(new CustomEvent('rp-hunt-travel',{detail:h}));$('death').classList.remove('show');log('Você renasceu.','good');updateUI()};$('full').onclick=async()=>{document.body.classList.toggle('fullscreen');try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){}$('full').textContent=document.body.classList.contains('fullscreen')?'⛶ Sair da tela cheia':'⛶ Tela cheia'};document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){document.body.classList.remove('fullscreen');$('full').textContent='⛶ Tela cheia'}});
window.gridDebug={tileMap,walkable,zone:()=>zoneName(),samurai:()=>({dash:!!p?.samDash,fx:samFX.map(e=>e.type),cracks:samCracks.map(e=>({x:e.x,y:e.y})),ghosts:samGhosts.length}),state:()=>({player:p?{gx:p.gx,gy:p.gy,x:p.x,y:p.y,step:p.step,dead:p.dead,kills:p.kills}:null,monsters:monsters.map(m=>({gx:m.gx,gy:m.gy,x:m.x,y:m.y,step:m.step,dead:m.dead})),path:path.map(t=>({gx:t.gx,gy:t.gy})),ready}),route:(gx,gy)=>pathfind(p,center(gx,gy),0,true)};

 classes.push({id:'mage',name:'Arcanista',role:'Dano mágico (mágico)',hp:100,mp:155,dmg:19,range:185,speed:108,rate:.83,q:'Dardo arcano',e:'Parada no tempo',r:'Chuva arcana',desc:'Canaliza energia em orbes, dardos e chuva arcana, para o tempo dos inimigos e puxa grupos de inimigos com um poço de gravidade.',type:'ranged'});
 classes.push(...[{"id":"pyro","name":"Pyromancer","role":"Dano mágico (fogo)","hp":105,"mp":145,"dmg":24,"range":160,"speed":104,"rate":0.92,"q":"Bola de fogo","e":"Passo de brasas","r":"Inferno","desc":"Mago especializado em chamas e explosões de fogo em área.","type":"ranged"},{"id":"dwarf","name":"Anão Guerreiro","role":"Tanque · Dano físico (corte)","hp":190,"mp":70,"dmg":26,"range":43,"speed":90,"rate":0.88,"q":"Fende-rocha","e":"Avanço da forja","r":"Ruptura da montanha","desc":"Abre fendas com o machado de duas lâminas. Provoca inimigos e interrompe ataques para proteger o grupo.","type":"melee"}]);
classes.push({id:'clerig',name:'Clériga',role:'Suporte · Cura (sagrado)',hp:120,mp:150,dmg:18,range:160,speed:102,rate:.9,q:'Lança de luz',e:'Prece de cura',r:'Solo sagrado',desc:'Healer de luz. Cura a party, abre solo sagrado sob os aliados e protege todos com as asas da aurora.',type:'ranged'});
Object.assign(RAW,RUINS.sprites);
// @include sprites-clerig.js
Object.assign(RAW,clerigKit);
// @include sprites-sacerdote.js
Object.assign(RAW,sacerdoteKit);
// Monge: lutador de cajado. Arte do pacote "Monk 2D Pixel Art" (arte/monge). A cadência base já é a mais rápida; sem acúmulos da passiva o golpe sai mais devagar (ver attack()).
classes.push({id:'monk',name:'Monge',role:'Dano físico · Controle (impacto)',hp:150,mp:110,dmg:20,range:43,speed:106,rate:.66,q:'Onda de Chi',e:'Passo do Vento',r:'Tremor do Templo',desc:'Mestre do cajado. Quanto mais golpeia o mesmo inimigo, mais rápido ataca. Derruba e atordoa quem estiver por perto.',type:'melee'});
// Todos os heróis andam na mesma velocidade (105 px/s ≈ 3,28 SQM/s). O bônus de movimento do equipamento continua somando.
const VELOCIDADE_HEROI=105;for(const c of classes)c.speed=VELOCIDADE_HEROI;
// @include sprites-monk.js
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
const ruinsArt={};
const ruinLoad=Promise.all(['tiles','props','altar'].map(async k=>{
 const im=ruinsArt[k]=new Image();im.src=RUINS[k];await im.decode();
}));
const guard={id:'huge',x:400,y:336,dir:0,phase:0,kind:'watchman'};
function patrol(){
 let t=worldTime%14;
 guard.flip=t>=7;
 guard.moving=t%7<4;
 guard.x=912+Math.round((t<7?Math.min(4,t):4-Math.min(4,t-7))*56);
 guard.y=880;
 return guard;
}
// Sacerdote da praça (pacote Craftpix "Priest"): dá a volta na fonte, parando em dois pontos. A posição vem do relógio
// (todos os jogadores o veem perto do mesmo lugar); enquanto conversa, ele para e o relógio dele espera.
// Um clique nele abre a bênção (`abencoar` no servidor): paga em ouro, a próxima morte não tira XP.
const sacerdote={id:'w_sacerdote',x:1040,y:780,flip:false,moving:false,phase:0,passive:true,kind:'sacerdote'};
// Rota em casas livres da praça: frente das lojas (linha 24), lados da fonte e o largo ao norte (linha 20).
// Na casa (visão lateral) a ronda passa entre os balcões e o tapete: linhas 23 e 25.
const SACERDOTE={rota:[[816,752],[1232,752],[1232,816],[1104,816],[1104,752],[944,752],[944,816],[816,816]],passo:24,pausa:{0:4,4:4},atraso:0,falando:0};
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
 ctx.save();ctx.textAlign='center';ctx.font='bold 11px sans-serif';ctx.strokeStyle='#1b1a17';ctx.lineWidth=3;
 ctx.strokeText('Sacerdote',sacerdote.x,sacerdote.y-54);ctx.fillStyle='#fff3c4';ctx.fillText('Sacerdote',sacerdote.x,sacerdote.y-54);ctx.restore();
}
// Clique no Sacerdote (só na cidade): fala com ele e abre a bênção.
function noSacerdote(o){return Frontier.town(p)&&Math.abs(o.x-sacerdote.x)<=18&&o.y>=sacerdote.y-50&&o.y<=sacerdote.y+6}
function abrirBencao(){
 const agora=Date.now()/1000;if(!(SACERDOTE.falando>agora)){SACERDOTE.falando=agora+3600;SACERDOTE.inicio=agora}
 sacerdote.flip=p.x<sacerdote.x;
 let d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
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
   p.bencao=true;b.textContent='Abençoado ✓';st.textContent='Bênção recebida: a próxima morte não tira XP.';log('Bênção do Sacerdote: a próxima morte não tira XP.','good');notify('Abençoado!');RPCombat.fx('seal',p,1,{tone:'gold',size:90})}
  catch{st.textContent='Sem resposta do servidor. Tente de novo.';b.disabled=false}
 };
 d.querySelector('#kt-enc-l').append(b);
 d.querySelector('#kt-enc-x').onclick=()=>d.close();
 d.onclose=()=>{const fim=Date.now()/1000;SACERDOTE.atraso+=fim-(SACERDOTE.inicio||fim);SACERDOTE.falando=0};
 if(!d.open)d.showModal()
}
function drawGuard(){
 sprite(ctx,guard,worldTime);
 ctx.save();ctx.textAlign='center';ctx.font='bold 11px sans-serif';
 ctx.strokeStyle='#1b1a17';ctx.lineWidth=3;
 ctx.strokeText('Guarda da Cidade',guard.x,guard.y-65);
 ctx.fillStyle='#ffe5a4';ctx.fillText('Guarda da Cidade',guard.x,guard.y-65);ctx.restore();
}

// @include lateral-arte.js
// @include lateral-arte-vorgath.js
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
// @include lateral-arte-muralhas.js
// @include lateral-arte-cume.js
// @include lateral-arte-ocaso.js
// @include lateral-arte-bronze.js
// @include lateral-arte-jardim.js
// @include lateral-arte-caldeira.js
// @include lateral-arte-fenda.js
// @include lateral-arte-gvg.js
// @include lateral-arte-dg-bosque.js
// @include lateral-arte-dg-cursed.js
// @include lateral-arte-dg-altheon.js
// @include lateral-arte-dg-nerethis.js
// @include lateral-arte-dg-vorgath.js
// @include lateral-arte-entradas.js
// @include lateral-vida.js
// @include lateral-cenas.js
// @include lateral.js
// @include dungeon.js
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
 ['gryphon','Grifo Real',50,2,57,'pierce','Rasante/line','Vendaval/ring','Chuva de penas/rain']]],
 ['Cemitério das Velas','Mortos-vivos','#a5cfda','Siga a alameda entre as lápides. Procure o cavaleiro junto ao mausoléu e desvie da carga.',[
 ['skeleton','Guerreiro Esqueleto',36,1,39,'slash','Corte de ossos/arc','Estocada fúnebre/line'],
 ['skull','Caveira Venenosa',44,3,33,'poison','Cuspe ácido/bolt','Névoa pútrida/pool'],
 ['watcher','Olho Sepulcral',52,4,41,'dark','Raio das almas/bolt','Sepultura/pool'],
 ['rider','Cavaleiro sem Cabeça',55,2,62,'dark','Ceifa espectral/arc','Cavalgada/line','Procissão das almas/rain']]],
 ['Galeria dos Vigias','Sentinelas arcanas','#91cccf','O caminho de pedra leva aos pedestais. Cuidado com os baús e o punho do Golem. Avance entre os disparos do olho.',[
 ['mimic','Mímico',23,1,32,'pierce','Mordida/arc','Língua de aço/line'],
 ['eye','Olho Voador',26,4,36,'dark','Pupila negra/bolt','Olhar fixo/line'],
 ['gargoyle','Gárgula',92,2,48,'blunt','Asas de pedra/fan','Queda de granito/slam']]],
 ['Vale dos Cascos','Míticos','#e8d394','Atravesse o pórtico de pedra. Use as ruínas como abrigo contra os arqueiros.',[
 ['satyr','Sátiro Arqueiro',24,5,40,'pierce','Flecha de teixo/bolt','Salva/fan'],
 ['centaur','Centauro',86,2,46,'pierce','Lança solar/line','Galope/slam'],
 ['minotaur','Minotauro',60,2,55,'blunt','Chifrada/line','Machado amplo/arc','Terra partida/ring']]],
 ['Templo das Serpentes','Titãs e górgonas','#b6d775','As colunas dividem o pátio dos ciclopes. As três Górgonas guardam a passagem para a Medusa.',[
 ['cyclops','Ciclope',124,2,54,'blunt','Esmagar/slam','Pedregulhos/rain'],
 ['medusa','Medusa',65,4,53,'poison','Olhar de pedra/fan','Poço de víboras/pool','Chicote da serpente/ring']]],
 ['Ninho de Cinzas','Dracônicos','#f2a264','Os filhotes guardam a subida. Aproxime-se pelos flancos para evitar o sopro do dragão.',[
 ['drake','Dragão Filhote',132,3,37,'fire','Brasa/bolt','Sopro curto/fan'],
 ['dragon','Dragão Ancião',70,3,63,'fire','Sopro de fogo/fan','Cauda de ferro/ring','Chuva de brasas/rain']]],
 ['Fenda do Enxofre','Infernais','#ff8061','Dois Cérberos vigiam os pilares de basalto. Encontre uma brecha entre as marcas do demônio.',[
 ['imp','Diabrete',145,3,32,'fire','Faísca/bolt','Fogo rasteiro/line'],
 ['demon','Senhor do Abismo',75,3,66,'dark','Fenda sombria/line','Coroa infernal/ring','Apocalipse/rain']]]
].map(([name,family,color,hint,rows],i)=>({
 id:i,name,family,color,hint, cx:17+30*Math.floor(i/2),sign:i%2?1:-1,
 list:rows.map(([key,name,level,range,height,kind,...powers])=>({
 id:'w_'+key,key,name,level,range,height,kind,boss:powers.length===3,
 skills:powers.map(str=>{const [name,type]=str.split('/');return {name,type}})
 }))
}));

const topY=64,special=OL.floors,byKey=Object.fromEntries(special.map(z=>[z.key,z]));
const specialById=id=>special[id];
function huntAt(o){if(!o)return null;const y=o.gy??Math.floor(o.y/32);return y%64<48?special[Math.floor(y/64)]:null}
const town=o=>huntAt(o)?.id===0;
const locate=o=>town(o)?null:huntAt(o);
const cells=tileMap,zones=[],doors=new Map();
function paint(first=true){
 if(first)syncMaps(window.RPKit.dataForPlay());
 doors.clear();
 for(const z of special){
  z.hunt=!!z.id;z.cx=32;z.areas=Array.from(new Set(z.spawns.map(s=>s[4])));z.list=z.kinds.map(id=>({...MOB_TYPES[id],id}));
  for(let y=0;y<48;y++){
   const r=z.base+y;
   tileMap[r]=Array.from({length:COLS},(_,x)=>z.solid[y*64+x]==='0'?'floor':'wall');
   zones[r]=Array(COLS).fill(z.id);
   WORLD.blocked[r]=tileMap[r].map(c=>+(c==='wall'))
  }
  for(const [gx,y,key,x2,y2] of z.links){
   const target=byKey[key],gy=y+z.base;if(Lateral.de(z)){doors.set(gy*64+gx,{gx,gy,dest:[x2,y2+target.base],label:Lateral.nome(target,{gy:y2+target.base}),passagem:true});continue}
   const label=key===z.key?(key==='ceu'?'Ninho da Aurora':key==='hades'?'Poço das Mil Pupilas':'Atalho'):target.name;
   doors.set(gy*64+gx,{gx,gy,dest:[x2,y2+target.base],label});
  }
 }
}
const gate=(x,y)=>doors.get(y*64+x);
// Só a casa é área segura. Imune por 5 s só quem chega a uma hunt com o PvP ligado, e a próxima só 1 min 30 s depois; bateu em
// qualquer coisa, acabou. Quem decide é o servidor (servidor/pvp-batalha.sql) e o jogo só mostra: world-online.js → apply (self.imune).
// nearGate guarda a regra antiga de posição, usada só para não criar Ecos e monstros de teste em cima das entradas.
function sheltered(o){const z=huntAt(o);return !z?.id}
function nearGate(o){const z=huntAt(o);return !z?.id||z.safe.some(([x,y])=>Math.max(Math.abs(x-o.gx),Math.abs(y+z.base-o.gy))<3)}
const pools=new Map();
let poolID=0;
function populateHunts(past){
 pools.clear();poolID=0;lastDoor=null;
 for(const z of special)bando(z,past);
 monsters=pools.get(0);syncButton()
}
// Dungeon: as vagas do andar mudam a cada corrida (dungeon.js). O mundo online refaz a busca por índice no evento.
function repovoar(z){bando(z);if(poolID===z.id)monsters=pools.get(z.id);window.dispatchEvent(new Event('rp-map-applied'))}
function bando(z,past){
  const pack=[];
  for(const [i,id,x,y,group,seconds] of (z.id?z.spawns:hosts.flatMap((h,j)=>h.building&&h.rua?[[-1-j,h.id,h.x,h.y,0]]:[]))){
   const cfg=Ecos.balance({...MOB_TYPES[id],zone:z.id});
   if(!walkable(x,y)||!cfg.hp)throw Error('Posição inválida '+id+' '+x+','+y);
   const home=center(x,y);
   const old=past?.get(z.key)?.find(m=>!m.cfg.echo&&m.id===id&&m.home.gx===x&&m.home.gy===y);
   if(old){
    const prior=old.cfg.elite;old.baseCreature=null;old.cfg=cfg;old.index=i;Elites.assign(old,prior);old.group=group;old.seconds=seconds;
    if(!walkable(old.gx,old.gy)||old.step&&!walkable(old.step.fgx,old.step.fgy))place(old,x,y);
    old.route=[];old.wind=old.bite=null;old.pendingHit=0;pack.push(old);continue
   }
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
 poolID=next;monsters=pools.get(next);target=null;auto=false;path=[];planned=null;
 syncButton()
}
function paintHunt(z){
 if(!z)return;
 if(Lateral.de(z)){Lateral.desenha(ctx,z,p,camera.drawX,camera.drawY,viewport.width,viewport.height,worldTime);if(z.gvg)RPGvg.draw(ctx,z);return}
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(camera.drawX,camera.drawY);
 const casa=z.id===0?RPCasa.proxima(OL.homes):null;
 window.RPKit.playScene(ctx,z.key,camera.drawX,camera.drawY-z.base*32,viewport.width,viewport.height,p.x,p.y-z.base*32,performance.now()/1000,false,casa);
 ctx.restore();if(casa)RPCasa.desenhar(ctx,casa)
}
function huntCamera(z,dt,snap){
 const foco=RPCasa.foco(),lado=Lateral.de(z)?Lateral.camera(z,foco,viewport.width,viewport.height):null;
 const aimX=lado?lado.x:clamp(foco.x-viewport.width/2,0,Math.max(0,2048-viewport.width));
 const aimY=lado?lado.y:z.base*32+clamp(foco.y-z.base*32-18-viewport.height/2,0,Math.max(0,1536-viewport.height));
 const k=snap?1:1-Math.exp(-dt*15),shake=samCameraOffset();
 camera.x+=(aimX-camera.x)*k;camera.y+=(aimY-camera.y)*k;
 camera.drawX=Math.round(camera.x)+shake.x;camera.drawY=Math.round(camera.y)+shake.y
}
regionOf=o=>town(o)?'village':'front-'+locate(o)?.id;
// Nos mapas de lado, os trechos (e os andares da dungeon) dividem a mesma área, mas não há caminho a pé entre eles.
mesmoTrecho=(a,b)=>{const z=locate(b);return !Lateral.de(z)||Lateral.faixa(z,a)===Lateral.faixa(z,b)};
zoneName=()=>{const z=huntAt(p);if(!z?.id)return 'Casa · Zona segura';const t=Lateral.de(z)?Lateral.nome(z,p):z.floor;return t===z.name?t:t+' · '+z.name};
updateCamera=function(dt=0,snap=false){
 const z=huntAt(p);if(!z)return;
 if(z.antiga&&ready&&!p.dead){travel(START,'Casa');return} // mapa fechado: volta para casa
 activateHunt(p);huntCamera(z,dt,snap)
};
const baseCan=canStep;
canStep=function(o,x,y,dx,dy){
 if(dx&&dy){
  const side=!walkable(x+dx,y),front=!walkable(x,y+dy);
  if(side&&front)return false;
  // A diagonal cannot enter the door across either wooden jamb.
  if(y<48&&(side||front)&&OL.homes.some(h=>Math.min(y,y+dy)>=h.y-5&&Math.min(y,y+dy)<=h.y&&
    Math.max(Math.abs(x-h.x),Math.abs(x+dx-h.x))<=3))return false
 }
 if(o!==p&&o.cfg){
  const z=special[o.cfg.zone];if(!z||zones[y+dy]?.[x+dx]!==z.id)return false;
  if(z.safe.some(([a,b])=>Math.max(Math.abs(a-x-dx),Math.abs(b+z.base-y-dy))<1))return false
 }
 return baseCan(o,x,y,dx,dy)
};
function atlasState(z){
 const atlas=$('atlasView'),title=document.querySelector('.world-head h2'),legend=document.querySelectorAll('.world-legend');
 atlas.classList.add('wf-special');
 title.textContent=z.name+' · '+z.floor;
 const mini=document.createElement('canvas');mini.width=1024;mini.height=768;
 const c=mini.getContext('2d');c.scale(.5,.5);if(Lateral.de(z)){Lateral.mini(c,z,p,worldTime);if(z.gvg)RPGvg.draw(c,z,true)}else window.RPKit.playScene(c,z.key,0,0,2048,1536,p.x,p.y-z.base*32,worldTime,true);
 if(z.id===1)tag(c,1040,30,'↑ Cidade','#ffdc8f',22);
 if(!z.id)houseSigns(c,true);
 for(const a of doors.values())if(!a.passagem&&huntAt(a)===z)tag(c,a.gx*32+16,a.gy*32+16-z.base*32,a.label,'#c2ffdf',18);
 const dg=window.RPDungeon?.marca(z);if(dg){const y=dg.y-z.base*32; // letreiro acima da faixa e um ponto roxo na porta
  c.fillStyle='#c77dff';c.strokeStyle='#1c0f26';c.lineWidth=6;c.beginPath();c.arc(dg.x,y-18,17,0,2*Math.PI);c.fill();c.stroke();tag(c,clamp(dg.x,330,1718),y-140,dg.nome,'#e2b8ff',46)}
 if(z.id)for(const m of monsters)if(!m.dead){
  c.fillStyle=m.cfg.boss?'#ffd765':'#fa785b';c.strokeStyle='#2b1823';c.lineWidth=3;c.beginPath();c.arc(m.x,m.y-z.base*32,m.cfg.boss?10:6,0,2*Math.PI);c.fill();c.stroke()
 }
 $('atlasImage').src=mini.toDataURL();$('atlasImage').alt=z.name;
 legend[0].textContent=z.area+' · Toque no terreno para caminhar.';
 if(legend[1])legend[1].textContent=z.id===1?'Volte pela estrada ao norte.':z.id?(z.room?'Dourado · Chefe da sala':'Vermelho · Monstros     Dourado · Ecos'):'Atravesse o portão ao sul e vá até o fim da estrada.'
}
function mapClick(e,z){
 const b=$('atlasView').getBoundingClientRect(),x=clamp(Math.floor((e.clientX-b.left)/b.width*64),0,63),y=clamp(Math.floor((e.clientY-b.top)/b.height*48),0,47)+z.base;
 toggleMap(false);
 if(!z.id&&interact(center(x,y)))return;
 if(!walkable(x,y)){notify('Ponto bloqueado');return}
 if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 planned=null;routeStep(center(x,y))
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
 ['w_rider_cripta','w_rider','Cavaleiro Sepulcral',16,'w_skeleton']
]){
 const old=MOB_TYPES[base];if(!old||!units[base])throw Error('Variante sem original '+id);
 units[id]=units[base];
 const entry={id,key:old.key,name,level:nivel,range:1,height:old.height,kind:old.kind,boss:false,skills:old.skills.slice(0,2).map(s=>({...s}))};
 register(entry,FRONTIERS[old.zone]);
 entry.speed=old.speed;entry.range=old.range;if(old.labelOffset)entry.labelOffset=old.labelOffset;
 VARIANTES[id]=base;ESPOLIO_DE[id]=espolio||base; // espólio: o do original ou o de um monstro de nível parecido
}
// +100 de vida (80 unidades; a vida na tela é 1,25 × unidades) em todo monstro comum das hunts. Chefes e moradores ficam como estão.
// Faixas das hunts do começo: Galerias do Esgoto 1–10, Bosque de Sylvaren 10–20 e Átrio do Sol 30–50 (o Sátiro do Átrio, 48, é variante acima).
// Vida, dano, ouro e XP seguem a mesma curva de register; as defesas, em installCombat (NIVEL_HUNT).
const NIVEL_HUNT={w_slime:10,liz:12,kob:18,lance:32,pal:38,hammer:44};
for(const [id,n] of Object.entries(NIVEL_HUNT))Object.assign(MOB_TYPES[id],{level:n,hp:Math.round(vidaBase(n)),dmg:Math.round(7+2.15*n),gold:4+2*n,xp:22+11*n});
for(const m of new Set(Object.values(MOB_TYPES)))if(m.hp&&!m.passive&&!m.boss)m.hp+=80;

const villagers=[['alchemist','Alquimista',12,68,46],['blacksmith','Ferreiro',16,72,39],['enchanter','Encantadora',22,68,45]];
for(const [k,name,x,y,h] of villagers){
 const id='w_'+k,u=units[id];u.scale=h/u.height;u.four=false;RAW[id]=u;
 MOB_TYPES[id]={front:true,passive:true,name,hp:1,range:0,xp:0,gold:0,dmg:0,speed:0,zone:-1,bar:h+6};
}
const lots=OL.homes.filter(h=>!h.shop).slice(0,8).map(({x,y},i)=>({id:i+1,x,y}));
const hosts=[
 {id:'w_blacksmith',name:'Ferreiro',x:25,y:19,bar:47},
 {id:'w_alchemist',name:'Alquimista',x:39,y:19,bar:54},
 {id:'w_enchanter',name:'Encantadora',x:25,y:32,bar:54},
 {id:'w_hunt',name:'Casa de Caça',x:39,y:32,bar:55}
];
units.w_hunt={...units.w_blacksmith};
RAW.w_hunt=units.w_hunt;
MOB_TYPES.w_hunt={front:true,passive:true,name:'Casa de Caça',hp:1,range:0,xp:0,gold:0,dmg:0,speed:0,zone:-1,bar:55};
for(const h of hosts)Object.assign(MOB_TYPES[h.id],{name:h.name,bar:h.bar,town:true});
let lastDoor=null;
function travel(point,name,walking=false){
 if(!ready||p.dead)return;
 if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 if(huntAt(center(...point))?.antiga){point=START;name='Casa'} // mapa fechado: vai para casa
 const origin=huntAt(p),destination=huntAt(center(...point)),held=keys;
 if(!destination||!destination.solid.includes('0')){notify('Sem piso livre no destino');return}
 if(['v2','legacy'].includes(destination.key)&&!['v2','legacy','ossuary'].includes(origin.key))previousRoad={key:origin.key,x:p.gx,y:p.gy-origin.base};
 clearEvents();window.RPCombat?.reset();window.RPClassFX?.clear();activateHunt(center(...point));
 const q=nearestFree(p,center(...point));if(!q)return;
 planned=null;clearSam();keys={};target=null;auto=false;path=[];walkGoal=clickMark=pendingDir=null;
 shots=[];rings=[];particles=[];floaters=[];p.pendingHit=null;p.slowUntil=0;place(p,q.gx,q.gy);
 lastDoor=gate(q.gx,q.gy);portalLock=worldTime+.35;
 if(walking){keys=held;q.walking=true}else window.RPClassFX?.teleport(q.x,q.y);
 window.dispatchEvent(new CustomEvent('rp-hunt-travel',{detail:q}));
 syncButton();updateCamera(0,true);updateUI();notify(name);log(name,'good')
}
function cross(){
 if(!p||p.dead||p.step||p.samDash)return;
 if(roadCross())return;
 const o=gate(p.gx,p.gy);if(!o){lastDoor=null;return}
 if(worldTime>=portalLock&&lastDoor!==o){if(window.RPDungeon?.barra(o)){lastDoor=o;return}travel(o.dest,o.label)}
}
// Letreiro em pixel art: miolo com o tijolo do tileset das ruínas, moldura de pedra areia com luz de cima,
// pregos dourados e uma gema na cor do destino. Fica guardado por texto, cor e tamanho.
const signCache=new Map();
function signArt(text,color,size,wood=false){
 // A placa é desenhada em 2x (o mundo já é ampliado 2x): moldura em blocos de 2 px e letra Jersey nítida em tamanho nativo.
 const px=10*Math.max(2,Math.round(size*1.8/10)),font=px+'px Jersey, monospace',fontOk=!document.fonts||document.fonts.check(font);
 if(!fontOk)document.fonts.load(font).catch(()=>{});
 const ready=!!ruinsArt.tiles?.complete&&ruinsArt.tiles.naturalWidth>0,key=text+'|'+color+'|'+size+'|'+ready+fontOk+wood;
 let hit=signCache.get(key);if(hit)return hit;
 const probe=document.createElement('canvas').getContext('2d');
 probe.font=font;const tw2=Math.ceil(probe.measureText(text).width),tw=Math.ceil(tw2/2),th=Math.ceil(px*.42);
 const gem=5,pad=6,w=tw+2*(pad+gem+4)+6,h=th+12,cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;
 const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.scale(2,2);
 const R=(x,y,a,b,f)=>{g.fillStyle=f;g.fillRect(x,y,a,b)};
 if(wood){
  // Placa de madeira das casas de Elarion: tábua com veios na paleta dos bancos da praça, cintas de ferro nas pontas e rebites.
  let s=0;for(const ch of text)s=s*31+ch.charCodeAt(0)>>>0;const rnd=()=>(s=s*1664525+1013904223>>>0)/4294967296;
  R(1,0,w-2,h,'#2a1513');R(0,1,w,h-2,'#2a1513');
  R(1,1,w-2,h-2,'#884f3b');R(1,1,w-2,(h-2)>>1,'#97593e');
  for(let n=0;n<w*h/11;n++){const y=2+Math.floor(rnd()*(h-4)),x=2+Math.floor(rnd()*(w-4)),len=3+Math.floor(rnd()*7),t=rnd();R(x,y,Math.min(len,w-2-x),1,t<.35&&y<h*.6?'#a97647':t<.8?'#6d423a':y<h*.4?'#b2854c':'#5c3434')}
  R(1,1,w-2,1,'#b2854c');R(1,h-2,w-2,1,'#5c3434');R(1,(h>>1),w-2,1,'#5c3434');
  // miolo um pouco mais escuro para a letra ler bem
  g.globalAlpha=.42;R(9,3,w-18,h-6,'#2a1513');g.globalAlpha=1;
  for(const x of [2,w-8]){R(x,1,6,h-2,'#4a4d5c');R(x,1,6,1,'#8a8e9c');R(x+1,2,4,h-4,'#6a6e7c');R(x+1,2,1,h-4,'#8a8e9c');R(x,h-2,6,1,'#2e303c');
   for(const y of [3,h-5]){R(x+2,y,2,2,'#f0cf72');R(x+3,y+1,1,1,'#9a7432')}}
 }else{
 // Contorno escuro da própria cor (sem preto puro), cantos chanfrados.
 R(1,0,w-2,h,'#2b2116');R(0,1,w,h-2,'#2b2116');
 // Moldura de pedra areia: topo claro, base escura.
 R(1,1,w-2,h-2,'#c9bb82');R(2,1,w-4,1,'#e9dfae');R(1,2,1,h-4,'#ddd29c');R(2,h-2,w-4,1,'#8f7f55');R(w-2,2,1,h-4,'#a8995f');
 // Miolo com o tijolo do jogo, escurecido para o texto ler bem.
 const ix=3,iy=3,iw=w-6,ih=h-6;R(ix-1,iy-1,iw+2,ih+2,'#4a3a2a');
 if(ready){g.save();g.beginPath();g.rect(ix,iy,iw,ih);g.clip();for(let y=iy-((iy)%12);y<iy+ih;y+=12)for(let x=ix-((y/12|0)%2)*64;x<ix+iw;x+=128)g.drawImage(ruinsArt.tiles,0,352,128,12,x,y,128,12);
  g.globalCompositeOperation='multiply';R(ix,iy,iw,ih,'#6c6052');g.restore()}
 else R(ix,iy,iw,ih,'#4c4237');
 R(ix,iy,iw,1,'#2e251b');R(ix,iy+ih-1,iw,1,'#6e604a');
 // Pregos dourados nos cantos.
 for(const [x,y] of [[ix+1,iy+1],[ix+iw-3,iy+1],[ix+1,iy+ih-3],[ix+iw-3,iy+ih-3]]){R(x,y,2,2,'#f0cf72');R(x+1,y+1,1,1,'#9a7432')}
 // Gemas na cor do destino, com brilho em cima e borda mais escura da mesma cor.
 const dark=shade(color,-.45),light=shade(color,.45),cy=(h>>1)-2;
 for(const gx of [ix+pad,w-ix-pad-gem]){for(let r=0;r<gem;r++){const half=r<3?r:4-r;R(gx+2-half,cy+r,half*2+1,1,color)}R(gx+2,cy,1,1,light);R(gx+1,cy+1,1,1,light);R(gx+2,cy+4,1,1,dark);R(gx+3,cy+3,1,1,dark)}
 }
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
function tag(c,x,y,text,color='#f4db9d',size=11,wood=false){
 const s=signArt(text,color,size,wood);
 c.save();c.imageSmoothingEnabled=false;c.drawImage(s.cv,Math.round(x-s.w/2),Math.round(y-s.h/2),s.w,s.h);c.restore()
}
function placa(h){
 const aberta=RPCasa.aberta(h)
 return {x:h.x*32+16+(aberta&&h.shop?55:aberta?78:108),y:h.y*32+(aberta?22:-18)}
}
function naPlaca(o,h){
 const q=placa(h),x=Math.abs(o.x-q.x),y=o.y-q.y
 return x<=43&&Math.abs(y)<=11||h.shop&&!RPCasa.aberta(h)&&x<=18&&y>=-50&&y<-11
}
function houseSign(c,h,atlas=false){
 const {x,y}=atlas?center(h.x,h.y):placa(h)
 const host=hosts.find(a=>a.building===h);
 const lot=lots.find(a=>a.x===h.x&&a.y===h.y);
 if(host)tag(c,x,atlas?y-69:y,host.name,host.id==='w_hunt'?'#ffdb77':'#f3dfb6',atlas?20:12,true);
 else if(lot&&!atlas){
  const owner=homes().find(a=>a.id===lot.id);
  if(owner||tileDistance(p,center(h.x,h.y))<5)tag(c,x,y,owner?.nick||'Casa '+lot.id,owner?.mine?'#a7ebba':'#efdeb4',10,true)
 }
}
function houseSigns(c,atlas=false){for(const h of OL.homes)if(atlas||inView(h.x*32,h.y*32-70,200,122))houseSign(c,h,atlas)}
function labelsOnTop(c){
 if(town(p)){
  houseSigns(c);
 }
 for(const a of doors.values())if(!a.passagem&&huntAt(a)===huntAt(p)){
  const x=a.gx*32+16,y=a.gy*32+16;
  if(inView(x-70,y-132,140,142))tag(c,x,y-116,a.label,'#7fe0b8')
 }
}
function prop(){}

let shop,shopWasPaused,shopFocus,currentLot=null,busyLot=false,revision=0;
let ledger=[],onlineKnown=false,onlineFailed=false;
const profileKey=Armory.dev?'rp-dev-home-v1':'rp-olimpo-house-v1';
const connected=()=>window.rpHomes?.connected()===true;
const hero=()=>String(p.nick||p.c.name).trim().replace(/[<>\x00-\x1f]/g,'').slice(0,18)||'Morador';
const homes=()=>{
 if(connected())return ledger;
 try{const v=JSON.parse(localStorage.getItem(profileKey));return v&&lots.some(a=>a.id===v.id)?[{id:v.id,nick:hero(),mine:true}]:[]}catch{return []}
};
function refreshHouses(){
 if(!connected()){ledger=[];onlineKnown=false;onlineFailed=false;revision++;return}
 if(!busyLot)houseRequest('list')
}
async function houseRequest(op,lot=currentLot){
 if(busyLot||!connected())return;
 busyLot=true;const seq=++revision;
 if(lot)houseView(lot);
 let status='';
 try{
  const r=await window.rpHomes.send(op,lot?.id||null,hero());
  if(seq!==revision||!connected())return;
  if(!Array.isArray(r?.homes))throw Error('Registro de casas incompleto')
  ledger=r.homes;onlineKnown=true;onlineFailed=false;
  status=({claimed:'Casa registrada na sua conta.',released:'A casa voltou a ficar livre.',occupied:'Outro jogador acabou de pegar esta casa.',already_owned:'Você já tem uma casa.',not_owner:'Você não é o dono.'})[r.result]||''
 }catch(e){if(seq===revision){onlineKnown=false;onlineFailed=true;status='Sem resposta do registro. Tente atualizar.'}}
 finally{busyLot=false;if(currentLot&&!shop.hidden&&connected())houseView(currentLot,status)}
}
// O balcão usa a mesma sala e a mesma sequência de repouso do NPC da praça.
// O registro de casas divide esta janela com o comércio e não tem vendedor.
function balcao(id){
 const cena=$('vt-scene')
 if(shop.dataset.merchant===id)return
 shop.dataset.merchant=id
 cena.hidden=!id
 if(!id)return
 const frame=RAW[id].anims.idle
 const sala={w_blacksmith:6,w_alchemist:7,w_enchanter:8}[id]
 const sprites=cena.firstElementChild
 cena.style.backgroundImage='url("'+CASAS_ARTE.salas+'")'
 cena.style.backgroundPosition=(-((sala%5)*336+121)*2)+'px -572px'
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
  planned=null;keys={};pendingDir=walkGoal=clickMark=null;path=[];auto=false;target=null;
  if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 }
 paused=true;shop.hidden=false;
 $('vt-title').textContent=title;$('vt-sub').textContent=subtitle;
 coinText($('vt-funds'),p.gold.toLocaleString('pt-BR')+' ouro');$('vt-rows').replaceChildren();$('vt-msg').textContent='';
 $('vt-close').focus({preventScroll:true})
}
function closeWindow(){
 if(shop.hidden)return;
 currentLot=null;shop.hidden=true;paused=shopWasPaused||mapOpen;keys={};pendingDir=null;shopFocus?.focus?.({preventScroll:true})
}
// Escreve um valor em ouro com a moeda desenhada; a palavra "ouro" fica no texto para leitores de tela.
function coinText(el,text){
 el.replaceChildren();
 String(text).split(/( (?:de )?ouro\b)/).forEach(t=>{
  if(/^ (?:de )?ouro$/.test(t)){const c=document.createElement('i');c.className='rk-moeda';c.setAttribute('aria-hidden','true');const s=document.createElement('span');s.className='rk-sr';s.textContent=t;el.append(c,s)}
  else if(t)el.append(t)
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
function houseView(lot,status='',confirm=false){
 currentLot=lot;
 const online=connected(),all=homes(),own=all.find(a=>a.mine),live=all.find(a=>a.id===lot.id);
 openWindow('Casa '+String(lot.id).padStart(2,'0'),online?'Registro da vila · Online':'Registro local · Neste navegador');
 $('vt-funds').textContent=lot.y<=10?'Alameda Norte':lot.y<=21?'Praça':'Alameda Sul';
 function act(op){
  if(online!==connected())return closeWindow();
  if(online)return houseRequest(op,lot);
  try{
    if(op==='claim'&&!homes().length)localStorage.setItem(profileKey,JSON.stringify({id:lot.id}));
    if(op==='release'&&homes().some(h=>h.id===lot.id))localStorage.removeItem(profileKey);
    houseView(lot,op==='claim'?'Esta casa é sua.':'A casa está livre.')
  }catch{houseView(lot,'Não foi possível gravar neste navegador.')}
 }
 if(online&&(!onlineKnown||busyLot)){
   row(busyLot?'Consultando o registro…':'Registro indisponível','A posse precisa ser confirmada no servidor.',busyLot?'':'Atualizar',refreshHouses)
 }else if(live?.mine){
   if(confirm)row('Devolver a casa?','Outro jogador poderá pegá-la.','Confirmar',()=>act('release'));
   else{
    row('Sua casa','Descanse para recuperar vida e mana.','Descansar',()=>{
     if(!homes().some(h=>h.id===lot.id&&h.mine)||online!==connected())return;
     travel([lot.x,lot.y+1],'Casa '+lot.id);p.hp=p.maxhp;p.mp=p.maxmp;updateUI();closeWindow();notify('Vida e mana restauradas');if(window.RPWorld?.live())window.RPWorld.doing('descansar').catch(()=>{})
    });
    row('Devolver a casa','Libera o lote sem custo.','Devolver',()=>houseView(lot,'',true))
   }
 }else if(live)row('Casa ocupada','Morador · '+live.nick,'Atualizar',refreshHouses);
 else if(own)row('Você já tem a casa '+own.id,'Devolva a sua antes de escolher outra.','Minha casa',()=>houseView(lots[own.id-1]));
 else row('Casa livre',online?'Gratuita · Uma por conta.':'Gratuita · Uma por perfil local.','Pegar casa',()=>act('claim'));
 if(!online&&!Armory.dev&&!window.RP_LOCAL)row('Jogar com outras contas','Entre para ver as casas compartilhadas.','Online',()=>{closeWindow();if($('rp-online').hidden)$('rp-online-btn').click()});
 $('vt-msg').textContent=status||(!busyLot&&live?.mine?'Morador · '+live.nick:'')
}
// Quantidades diferentes na mesma linha. Cada botão mantém sua ação original.
function mostrarPrecos(linha,lote,qt){
 const unidade=linha.querySelector('button'),par=document.createElement('div')
 par.className='rk-par'
 for(const [b,n] of [[unidade,1],[lote,qt]]){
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
function trade(id,status=''){
 const r=window.rupteryaRPG,bag=r.bag(),gear=r.equipment(),cap=r.stats().capacity,owner=p;
 const at=i=>Armory.book.get(i)||r.items.find(a=>a.id===i);
 const market={w_alchemist:['Poções','Alquimista'],w_enchanter:['Amuletos','Encantadora'],w_blacksmith:['Vender itens','Ferreiro']};
 openWindow(market[id][0],market[id][1]+' · Casa',id);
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
   // Pequena de vida: contador `pots` (1 ou 5). As outras vão para a mochila, 1 ou 10 de uma vez; média e grande pedem nível.
   const pequena=(n,cost)=>()=>commit(cost,null,n+(n===1?' poção comprada':' poções compradas')+' · −'+cost+' ouro',n,'comprar_pocao',{quantas:n})
   row('Poção de Vida Pequena','Recupera até 65 de vida · Tecla H','5 ouro',pequena(1,5),p.gold<5,{rk:'pocao-vida'})
   const cinco=document.createElement('button')
   cinco.type='button';cinco.className='rk-compra';cinco.disabled=p.gold<22
   coinText(cinco,'22 ouro');cinco.onclick=pequena(5,22)
   mostrarPrecos($('vt-rows').lastElementChild,cinco,5)
   const conta=id=>bag.filter(i=>i===id).length;
   for(const id of ['pocao-de-vida-media','pocao-de-vida-grande','pocao-de-mana','pocao-de-mana-media','pocao-de-mana-grande']){
    const i=at(id);if(!i)continue;
    const efeito=i.values.heal?'Recupera '+i.values.heal+' de vida':'Recupera '+i.values.refill+' de mana',baixo=p.level<(i.level||1);
    const nota=(baixo?'Nível '+i.level+' · ':i.level>1?'Nv. '+i.level+' · ':'')+efeito+' · você tem '+conta(id);
    const compra=q=>()=>commit(i.price*q,bag.concat(Array(q).fill(id)),q+' × '+i.name+' na mochila · −'+(i.price*q).toLocaleString('pt-BR')+' ouro',0,'comprar',{item:id,quantas:q});
    row(i.name,nota,i.price+' ouro',compra(1),baixo||p.gold<i.price||Armory.full(bag,id,cap),i);
    const linha=$('vt-rows').lastElementChild,dez=document.createElement('button');dez.type='button';dez.className='rk-compra';
    coinText(dez,(i.price*10).toLocaleString('pt-BR')+' ouro');dez.disabled=baixo||p.gold<i.price*10||Armory.used(bag.concat(Array(10).fill(id)))>cap;dez.onclick=compra(10);
    mostrarPrecos(linha,dez,10)
    if(baixo)linha.classList.add('vt-locked')
   }
   status||='Poções de vida pequenas · '+p.pots+' em estoque'
 }else if(id==='w_enchanter'){
   for(const item of r.items.filter(a=>!a.kit&&a.slot==='neck')){
    const cost=price(item),name=item.name.replace('Colar','Amuleto');
    row(name,'Nv. '+item.level+' · +'+item.stats.mp+' mana · +'+item.stats.mdef+' defesa mágica',cost+' ouro',()=>commit(cost,bag.concat(item.id),name+' na mochila · −'+cost+' ouro',0,'comprar',{item:item.id}),p.gold<cost||bag.length>=cap||p.level<item.level,item)
   }
   status||=Armory.used(bag)>=cap?'Mochila cheia.':'Equipe o amuleto no espaço de colar do inventário (I).'
 }else{
   for(const key of new Set(bag)){
    const i=at(key),n=bag.filter(k=>k===key).length,cost=i.kit?i.sellGold:Math.min(35,5+3*i.level);
    const next=bag.slice();next.splice(next.indexOf(key),1);
    row(i.name+(n>1?' ×'+n:''),'Nv. '+i.level+' · Vender uma unidade','+'+cost+' ouro',()=>commit(-cost,next,'Venda de '+i.name+' · +'+cost+' ouro',0,'vender',{posicao:bag.indexOf(key),item:i.starBase||i.id}),false,i)
   }
   if(!bag.length)row('Mochila vazia','Volte com itens das caçadas.');
   status||='Itens equipados ficam com você.'
 }
 // Ofícios da casa (oficios.js): cada morador com o seu serviço.
 const oficio=(nome,nota,o,icone)=>row(nome,nota,'Abrir',()=>{closeWindow();Armory.oficios.abrir(o)},false,icone);
 if(id==='w_blacksmith'){
  oficio('Forja','Do +1 ao +10. Aço Estelar no +5, Núcleo de Ruptura no +8 e um encaixe novo no +3, +6 e +9.','forja',{rk:'bigorna'});
  oficio('Jóias','Encaixe, retire e funda jóias. A cor vira dano na arma e resistência nas outras peças.','joias',at('joia-prisma-3'));
 }else if(id==='w_enchanter')oficio('Encantamento','Reencante os afixos, sele as linhas boas e infunda o elemento da arma.','encanto',at('selo-arcano'));
 else if(id==='w_alchemist')oficio('Poeira Estelar','Passivas das peças Eco e o despertar.','poeira',at('nucleo-de-ruptura'));
 row(id==='w_blacksmith'?'Equipamentos':'Catálogo','Compre peças por classe.','Catálogo',()=>{closeWindow();Armory.open('shop',id==='w_enchanter'?'neck':'')},false,{rk:'bigorna'});
 $('vt-rows').lastElementChild.classList.add('vt-catalogo')
 $('vt-msg').textContent=status
}
function approach(o){
 const zone=huntAt(p);
 if(zone?.id<2){
  const column=Math.floor(o.x/32),row=Math.floor(o.y/32)-zone.base;
  if(Math.abs(column-32)<=1&&row===(zone.id?3:44))return {road:true,column}
 }
 if(window.RPDungeon?.alvo(o))return {dungeon:true};
 for(const a of doors.values())if(!a.passagem&&huntAt(a)===huntAt(p)&&Math.abs(o.x-a.gx*32-16)<39&&o.y>=a.gy*32-62&&o.y<=a.gy*32+30)return {gate:a};
 if(!town(p))return;
 const morador=Lateral.alvo(o,zone,hosts);if(morador)return morador;
 const perto=h=>{
  if(!h)return false
  if(naPlaca(o,h))return true
  return !RPCasa.aberta(h)&&Math.abs(o.x-h.x*32-16)<85&&o.y>=h.y*32-125&&o.y<=h.y*32+32
 }
 return hosts.find(a=>perto(a.building))||lots.find(a=>!a.hidden&&perto(a))||RPCasa.alvo(o)
}
function interactive(o){return !!approach(o)}
function interact(o){
 const h=approach(o);if(!h)return false;
 if(h.dungeon){RPDungeon.clique();return true}
 if(h.road){roadWalk(h.column);return true}
 if(h.gate){
  if(window.RHUNT?.farm().on)window.RHUNT.desligar();
  if(same(p,h.gate))travel(h.gate.dest,h.gate.label);
  else routeStep(center(h.gate.gx,h.gate.gy))
 }else if(h.salas){
  const point=center(h.x,h.y);planned={point,alvo:o};routeStep(point)
 }else if(h.id==='w_hunt')showGuide();
 else if(typeof h.id==='string')trade(h.id);
 else {houseView(h);if(connected())refreshHouses()}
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
 window.addEventListener('rp-home-state',()=>{if(currentLot)closeWindow();refreshHouses()});
 window.addEventListener('storage',e=>{if(e.key===profileKey&&currentLot&&!connected())houseView(currentLot)});
 if(connected())refreshHouses();
 setInterval(()=>{if(connected()&&town(p)&&!document.hidden&&!currentLot)refreshHouses()},25000);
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
   c.font='bold 9px monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1d2823';c.fillStyle='#fff0b5';
   c.strokeText(m.cfg.name,0,-m.cfg.bar);c.fillText(m.cfg.name,0,-m.cfg.bar)
 }
 if(m.dead)c.globalAlpha*=clamp((1.22-age)/.45,0,1);
 if(!!m.flip!==!!a.mirror)c.scale(-1,1);
 const y=m.dead?0:a.lift||0;
 c.drawImage(sheet,frame*a.w,0,a.w,an.h,-Math.round(a.ax*z),-Math.round(a.foot*z)-y,Math.round(a.w*z),Math.round(an.h*z));c.restore()
};
const fxPng={};
for(const k of ['flame','burst','swirl']){const im=new Image();im.src=compactEffects[k];fxPng[k]=im}
const palette={poison:['#afe961',65],dark:['#d69dfe',252],fire:['#ff9941',0],blunt:['#ffcc78',17],pierce:['#87dff3',165],slash:['#ffd991',22]};
const patterns={contact:['Corpo a corpo',.63,1.12],
 arc:['Corte frontal',.63,1.12],line:['Faixa em linha reta',.85,1.35],
 bolt:['Disparo no alvo marcado',.72,1],pool:['Zona de dano persistente',1.12,.65],
 fan:['Cone à frente',1.04,1.25],slam:['Impacto ao redor',.94,1.38],
 ring:['Anel com o centro livre',1.14,1.55],rain:['Explosão na área marcada',1.29,1.42]
};
let hazards=[];
const clearEvents=()=>{hazards=[];for(const m of monsters)if(m.cfg.front){m.wind=null;m.aggro=false;m.returning=false;m.nextSkill=0}};
function sight(a,b){
 const dx=b.gx-a.gx,dy=b.gy-a.gy,n=Math.max(Math.abs(dx),Math.abs(dy));
 for(let step=1;step<=n;step++)if(!walkable(a.gx+Math.round(dx*step/n),a.gy+Math.round(dy*step/n)))return false;
 return true
}
function area(m,t,type){
 const dx=t.gx-m.gx,dy=t.gy-m.gy,len=Math.max(.001,Math.hypot(dx,dy));
 const tiles=[],r=type==='bolt'||type==='pool'||type==='rain'?10:6;
 for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
  const q=center(m.gx+x,m.gy+y);
  if(!walkable(q.gx,q.gy)||zones[q.gy]?.[q.gx]!==m.cfg.zone)continue;
  const a=(dx*x+dy*y)/len,b=Math.abs((dx*y-dy*x)/len),d=Math.hypot(x,y),s=Math.hypot(x-dx,y-dy);
  let yes=false;
  switch(type){
   case 'bolt':yes=!s;break;
   case 'arc':yes=d<=2.3&&a>=.1;break;
   case 'line':yes=a>=.35&&a<=5.6&&b<=.7;break;
   case 'fan':yes=a>=.3&&d<=5.6&&b<a*.72+.35;break;
   case 'slam':yes=d<=2.5;break;
   case 'pool':yes=s<=1.42;break;
   case 'ring':yes=d>=1.9&&d<=4.2;break;
   case 'rain':yes=s<=1.01||Math.hypot(x-dx+2,y-dy-2)<=1||Math.hypot(x-dx-2,y-dy+2)<=1;
  }
  if(yes&&sight(m,q))tiles.push(q)
 }
 return tiles
}
function castAt(m,t,skill){
 const [desc,dur,factor]=patterns[skill.type],cells=area(m,t,skill.type);
 if(!cells.length)return false;
 face(m,t.x-m.x,t.y-m.y);
 const animation=RAW[m.id].anims.attack2&&(m.seq||0)%2?'attack2':'attack';
 const span=dur+(dur>.95?.42:.33);action(m,animation,span);
 m.wind={skill,cells,from:worldTime,end:worldTime+dur,dur,factor,at:center(t.gx,t.gy),o:center(m.gx,m.gy)};
 RPArte.mob.aviso(m,m.wind);
 m.nextAtk=worldTime+dur+(m.cfg.boss?.91:1.22);
 m.nextSkill=worldTime+dur+(m.cfg.boss?2.35:m.cfg.level<8?4.4:3.2);
 m.seq=(m.seq||0)+1;return true
}
function hitTiles(m,h,force=1){
 if(!p.dead&&!m.dead&&locate(p)?.id===m.cfg.zone&&h.cells.some(c=>same(c,p))){
   damagePlayer(m.cfg.dmg*h.factor*force,m)
   if(h.skill.type==='pool'&&!(p.cleanUntil>worldTime))p.slowUntil=worldTime+2
 }
}
function impact(m,h){
 hitTiles(m,h);
 const k=h.skill.type;
 if(k==='pool')hazards.push({m,h,next:worldTime+.72,until:worldTime+2.25});
 // Uma casa a cada tantas, no máximo nove: o desenho cobre a área sem virar parede de efeito (pvfx-fx.js).
 RPArte.mob.estoura(m,h,k==='bolt'?[h.at]:h.cells.filter((_,i)=>i%Math.max(1,Math.ceil(h.cells.length/9))===0))
}
// Online quem decide a vida do monstro é o servidor: o jogo não enche a vida sozinho quando o monstro volta para casa.
// (Se enchesse, cada atualização do servidor mostraria de novo o mesmo número de dano em cima do monstro.)
const curaEmCasa=m=>{if(!window.RPWorld?.live())m.hp=m.maxhp};
function think(m,dt){
 if(m.passive)return;
 if(m.dead){if(!m.cfg.echo&&!m.cfg.room&&worldTime>=m.respawn)renasce(m);return}
 const home=tileDistance(m,m.home),d=tileDistance(m,p),sameZone=locate(p)?.id===m.cfg.zone;
 // Fugindo com pouca vida e o herói perto: não volta para casa nem recupera a vida (encurralado no limite, fica ali).
 const foge=!m.cfg.room&&m.aggro&&m.hp>0&&m.hp<m.maxhp*(Tatica.FOGE[m.id]||0)&&d<=10;
 if(!sameZone||p.dead||(!m.cfg.room&&((home>Tatica.CASA&&!foge)||d>10))){
  m.wind=null;m.aggro=false;m.bite=null;
  if(home>0)m.returning=true;
  if(!home&&!m.step){m.returning=false;curaEmCasa(m);return}
 }
 if(m.returning){
  if(m.step)return;
  if(home===0){m.returning=false;curaEmCasa(m);m.aggro=false;m.route=[];return}
  if(worldTime>=m.nextPath){
   m.route=pathfind(m,m.home,0,true);m.nextPath=worldTime+.62;
   if(!m.route.length&&home<=1){m.returning=false;m.aggro=false;curaEmCasa(m);return}
  }
  if(m.route.length)follow(m,m.route,m.cfg.speed);return
 }
 if(!sameZone||p.dead)return;
 if(m.stun>worldTime){m.wind=m.bite=null;return}
 if(m.cfg.boss){
   if(m.wind){
     if(worldTime>=m.wind.end){impact(m,m.wind);m.wind=null}
     return
   }
   if(!m.bite&&!m.step&&m.aggro&&d<=8&&worldTime>=m.nextSkill&&(m.action==='hurt'||worldTime>=m.actionEnd)&&sight(m,p)){
     const skill=m.cfg.skills[m.rotation||0]
     m.rotation=((m.rotation||0)+1)%m.cfg.skills.length
     if(skill&&castAt(m,p,skill))return
     m.nextSkill=worldTime+.6
   }
 }
 RPCombat.npc(m,dt)
}
// Aviso das habilidades de chefes e Ecos: a forma da área (círculo, anel, cone, faixa) no chão, na cor do elemento,
// enchendo de quem ataca até o impacto. O dano continua sendo pelas casas de `area()`; o desenho só mostra o formato.
const AVISO_COR={fire:'#ff7a2e',poison:'#a6e25a',dark:'#c58cff',blunt:'#ffc46b',pierce:'#86def2',slash:'#ff6f61'};
function avisoForma(c,h){
 const T=TILE,k=h.skill.type,o=h.o,a=h.at,ang=Math.atan2(a.y-o.y,a.x-o.x),m=.45;
 const circulo=(x,y,r)=>{c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)};
 c.beginPath();
 if(k==='slam')circulo(o.x,o.y,(2.5+m)*T);
 else if(k==='ring'){circulo(o.x,o.y,(4.2+m)*T);c.moveTo(o.x+(1.9-m)*T,o.y);c.arc(o.x,o.y,(1.9-m)*T,0,Math.PI*2,true)}
 else if(k==='pool')circulo(a.x,a.y,(1.42+m)*T);
 else if(k==='bolt')circulo(a.x,a.y,.62*T);
 else if(k==='rain'){circulo(a.x,a.y,(1+m)*T);circulo(a.x-2*T,a.y+2*T,(1+m)*T);circulo(a.x+2*T,a.y-2*T,(1+m)*T)}
 else{
  const pontos=k==='line'?[[.35-m,-(.7+m)],[5.6+m,-(.7+m)],[5.6+m,.7+m],[.35-m,.7+m]]
   :k==='fan'?[[.3-m,-(.57+m)],[5.6+m,-(4.4+m)],[5.6+m,4.4+m],[.3-m,.57+m]]
   :null;
  const cs=Math.cos(ang),sn=Math.sin(ang),pt=(x,y)=>[o.x+(x*cs-y*sn)*T,o.y+(x*sn+y*cs)*T];
  if(pontos){pontos.forEach(([x,y],i)=>{const [X,Y]=pt(x,y);i?c.lineTo(X,Y):c.moveTo(X,Y)});c.closePath()}
  else{c.moveTo(o.x,o.y);c.arc(o.x,o.y,(2.3+m)*T,ang-Math.PI/2,ang+Math.PI/2);c.closePath()} // arc: meia-lua à frente
 }
}
function floorFX(c){
 for(const m of monsters)if(m.wind&&!m.dead&&m.wind.o){
   const h=m.wind,cor=AVISO_COR[m.cfg.kind]||'#ff7a2e',t=clamp((worldTime-h.from)/h.dur,0,1),k=h.skill.type;
   const fonte=['pool','bolt','rain'].includes(k)?h.at:h.o,alcance=(k==='ring'?4.7:k==='slam'?3:k==='pool'?1.9:k==='rain'?4.5:k==='bolt'?.7:6.2)*TILE;
   c.save();
   avisoForma(c,h);
   // fundo leve e a carga crescendo de quem ataca (ou do alvo, nas magias que caem do céu)
   c.globalAlpha=.16;c.fillStyle=cor;c.fill();
   c.save();c.clip();c.globalAlpha=.24+(t>.82?.18*Math.sin(worldTime*40)**2:0);
   c.beginPath();c.arc(fonte.x,fonte.y,Math.max(1,alcance*t),0,Math.PI*2);c.fill();c.restore();
   avisoForma(c,h);
   // contorno tracejado que corre, em duas camadas para ler em qualquer chão
   c.globalAlpha=.9;c.lineWidth=4;c.strokeStyle='#160f14';c.setLineDash([7,5]);c.lineDashOffset=-worldTime*26;c.stroke();
   c.lineWidth=2;c.strokeStyle=cor;c.stroke();
   c.restore()
 }
 // Each portal has its own art now (portais-art.js), so no summon effect is drawn on top of it.
}
function flash(c,k,col,age,a,size){
 const im=fxPng[k];if(!im?.naturalWidth||age<0||age>=1)return;
 c.save();c.imageSmoothingEnabled=false;if(col!=='fire')c.filter='hue-rotate('+palette[col][1]+'deg)';
 c.drawImage(im,32*Math.floor(age*(k==='flame'?6:8)),0,32,32,Math.round(a.x-size/2),Math.round(a.y-size/2)-7,size,size);c.restore()
}
function effects(c){
 if(p.gy<topY)return;
 c.save();c.imageSmoothingEnabled=false;
 for(const m of monsters)if(m.wind&&!m.dead){
  const h=m.wind,t=clamp((worldTime-h.from)/h.dur,0,.999),color=palette[m.cfg.kind][0];
  c.font='bold 9px monospace';c.strokeStyle='#191720';c.lineWidth=3;c.textAlign='center';c.fillStyle=color;
  c.strokeText(h.skill.name,m.x,m.y-m.cfg.bar-16);c.fillText(h.skill.name,m.x,m.y-m.cfg.bar-16);
  if(h.skill.type==='bolt'){
   const an=RAW[m.id].anims.projectile,im=imgs[m.id].projectile;
   const k=Math.max(0,(t-.28)/.72),x=Math.round(m.x+(h.at.x-m.x)*k),y=Math.round(m.y-23+(h.at.y-m.y+9)*k);
   if(an&&im?.naturalWidth){
     c.save();c.translate(x,y);c.rotate(Math.atan2(h.at.y-m.y,h.at.x-m.x)+(m.id==='w_drake'||m.id==='w_witch'?Math.PI:0));
     c.drawImage(im,Math.floor(k*an.n)*an.w,0,an.w,an.h,-an.w/2,-an.h/2,an.w,an.h);c.restore()
   }else flash(c,'burst',m.cfg.kind,.32,{x,y},22);
  }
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
  ['w_drake',{fire:100},{fire:60,ice:-30}],['w_imp',{fire:60,dark:40},{fire:40,dark:30,holy:-30,ice:-20}],['w_cerberus',{pierce:50,fire:50},{fire:40,dark:25,holy:-25,ice:-25}],
  ['tiny',{blunt:60,fire:40}],['fly',{fire:100}],['blood',{slash:30,dark:70}],
  ['inf_condenado',{blunt:70,dark:30}],['inf_diabrete',{fire:60,dark:40}],['inf_cranio',{fire:100}],['inf_olho',{dark:100}],['inf_ardente',{blunt:40,fire:60}],['inf_anciao',{dark:70,fire:30}]]){
  const t=window.rupteryaRPG.monsterTypes[id];if(!t)throw Error('Elementos: monstro sem ficha '+id);t.ataque=ataque;if(resist)t.resist=resist
 }
 for(const [id,base] of Object.entries(window.RP_VARIANTES)){
  const t=window.rupteryaRPG.monsterTypes,v=t[id],b=t[base];if(!v||!b)throw Error('Elementos: variante sem ficha '+id)
  if(b.ataque)v.ataque=b.ataque;if(b.resist)v.resist=b.resist;Armory.espolio[id]??=Armory.espolio[ESPOLIO_DE[id]]
 }
 const damage=damageMob,step=update,choose=selectClass;
 damageMob=function(m,n){
  if(Frontier.sheltered(p))return;if(!m?.cfg?.front)return damage(m,n);
  if(m.passive||m.dead||m.returning||locate(p)?.id!==m.cfg.zone||!sight(p,m))return;
  const active=m.wind||m.bite,pre=[m.action,m.actionStart,m.actionEnd,m.actionDur];
  damage(m,n);
  if(m.dead){m.wind=m.bite=null;m.respawn=worldTime+respawnEm(m)}
  else if(active)[m.action,m.actionStart,m.actionEnd,m.actionDur]=pre;
 };
 selectClass=function(...args){clearEvents();planned=null;return choose(...args)};
 update=function(dt){
   step(dt);if(!p)return;
   hazards=hazards.filter(a=>!a.m.dead&&a.until>worldTime&&locate(p)?.id===a.m.cfg.zone);
   for(const h of hazards)if(worldTime>=h.next){hitTiles(h.m,h.h,.62);h.next=worldTime+.72}
   progressRoute()
 }
}

let planned=null,modal,previousPause=false,focusZone=1,lastFocus;
// Caio, o mestre de caça da casa, leva às hunts na visão lateral, da mais fraca para a mais forte. As listas antigas voltam
// conforme os mapas forem refeitos (e valem nos testes de regras, com window.RP_MAPAS_ANTIGOS).
const guides=window.RP_MAPAS_ANTIGOS?[
 {n:'Aldren',role:'Batedor',floors:[14,12,17]}, // só mapas com a arte nova: Campos de Vigilmar, Ossyr e Catacumbas saíram
 {n:'Borin',role:'Montanhista',floors:[3,15,16]}, // Altheon saiu: os Céus começam nos Jardins do Éter
 {n:'Íris',role:'Barqueira',floors:[18,19,20,4]},
 {n:'Caio',role:'Sentinela',floors:[5,6]}
]:[{n:'Caio',role:'Mestre de caça',floors:[11,14,12,19,2,17,4,3,15,5,16,6]}];
const PRIMEIRA_HUNT=guides[0].floors[0];
function routeStep(q){
 target=null;auto=false;pendingDir=null;keys={};walkGoal=q;path=pathfind(p,q,0,true);clickMark={...q,life:2};
 if(!path.length&&!same(p,q)){notify('Caminho bloqueado');planned=null}
}
function go(i){
 if(!ready||p.dead)return;
 if(i>0&&special[i]?.antiga)return;
 if(RPCasa.ativo)RPCasa.sair(); // escolheu a hunt dentro da Casa de Caça: sai da sala e vai direto
 if(huntAt(p)?.room&&i>=0)return;
 hideGuide();if(mapOpen)toggleMap(false);
 if(huntAt(p)?.id===1||i===1&&town(p)){roadWalk();return}
 if(i===1)return;
 if(i<1){travel(START,'Casa');return}
 const dest=specialById(i);
 if(dest)travel(dest.point,dest.floor+' · '+dest.name)
}
function progressRoute(){
 if(!planned)return;
 const d=directionInput();
 if(d.dx||d.dy||target||auto||p.dead||!town(p)){planned=null;return}
 if(!p.step&&same(p,planned.point)){const {id,alvo}=planned;planned=null;if(alvo)RPCasa.clique(alvo,true);else openGuide(id)}
 else if(!p.step&&!path.length)planned=null
}
function hideGuide(){
 if(!modal||modal.hidden)return;
 modal.hidden=true;paused=previousPause;keys={};pendingDir=null;lastFocus?.focus?.({preventScroll:true})
}
function showGuide(i=PRIMEIRA_HUNT){
 if(huntAt(p)?.room){notify('Use Sair da sala para voltar à praça.');return}
 if(!ready||p.dead)return;
 if(!special[i]||special[i].antiga||!guides.some(g=>g.floors.includes(i)))i=PRIMEIRA_HUNT;
 if(mapOpen)toggleMap(false);
 if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 if(huntAt(p)?.id===1){roadWalk();return}
 if(!town(p)){irParaCasa();return} // mesma regra do botão: 20 s sem receber ataque
 const building=OL.homes.find(h=>h.id==='ctHouse9');if(!building||RPCasa.ativo){openGuide(i);return}
 const point=center(building.x,building.y);planned={id:i,point};routeStep(point);
 if(planned)notify('A caminho da Casa de Caça')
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
 $('ol-words').textContent=z.hint;HuntRules.guide(z,fresh);
 $('ol-dest').replaceChildren();
 for(const k of who.floors){
  // Cartão da caçada: miniatura do cenário (miniaturas.css), nome e faixa de nível, na cor do que ela é para este herói.
  const f=special[k],b=document.createElement('button'),[de,ate]=f.level.split('–').map(Number);b.dataset.floor=f.key;b.className='ol-carta';b.setAttribute('aria-pressed',String(k===i));
  b.dataset.nivel=p.level<de?'acima':p.level>ate?'abaixo':'certo';b.title=f.name+' · Nv. '+f.level+' · '+HuntRules.profile(f).label+(p.level<de?' · acima do seu nível':p.level>ate?' · abaixo do seu nível':' · boa para o seu nível');
  b.innerHTML='<i></i><strong>'+f.name+'</strong><small>Nv. '+f.level+'</small>';
  b.onclick=()=>openGuide(k);$('ol-dest').append(b)
 }
 $('ol-mobs').replaceChildren();window.RPVendaEspolio?.();
 for(const m of z.list){
  const li=document.createElement('li'),v=document.createElement('canvas');v.width=v.height=40;
  const a=RAW[m.id],u=a.anims.idle,im=imgs[m.id].idle,c=v.getContext('2d');
  const sc=Math.min(1.4,34/(a.height||43),39/(a.width||43));
  c.imageSmoothingEnabled=false;
  c.drawImage(im,0,0,u.w,u.h,Math.round(20-(a.ax??u.w/2)*sc),Math.round(38-(a.foot||u.h)*sc),Math.round(u.w*sc),Math.round(u.h*sc));
  li.append(v,document.createTextNode(m.name));if(m.boss)li.className='ol-elite';
  // com o que o monstro bate e a que é fraco: é o que decide a armadura e a arma da caçada
  const t=rupteryaRPG.monsterTypes[m.id],L=rupteryaRPG.labels,bate=Object.keys(t?.ataque||{}).filter(k=>!['slash','pierce','blunt'].includes(k)).map(k=>L[k]),fraco=Object.entries(t?.resist||{}).filter(([,x])=>x<0).sort((a,b)=>a[1]-b[1]).slice(0,2).map(([k])=>L[k]),imune=Object.entries(t?.resist||{}).filter(([,x])=>x>=100).map(([k])=>L[k]);
  const nota=document.createElement('small');nota.style.cssText='display:block;opacity:.8;font-size:11px;line-height:1.25';const esp=(Armory.espolio[m.id]||[]).map(([id,ch])=>[Armory.book.get(id),ch]),raro=esp.filter(([,ch])=>ch<.01).map(([i])=>i.name+' ('+i.sellGold.toLocaleString('pt-BR')+' de ouro)');
  // tipos de dano na cor de cada um (físico branco, mágico roxo, fogo laranja…)
  {const C=window.RPCombate,tk=k=>C?C.tinta(L[k]||k,k):document.createTextNode(L[k]||k),lista=(ks,sep)=>ks.flatMap((k,i)=>i?[sep,tk(k)]:[tk(k)]),grupos=[];
   const bateK=Object.keys(t?.ataque||{[t?.kind||'physical']:100}).map(k=>['slash','pierce','blunt'].includes(k)?'physical':k).filter((k,i,a)=>a.indexOf(k)===i),fracoK=Object.entries(t?.resist||{}).filter(([,x])=>x<0).sort((a,b)=>a[1]-b[1]).slice(0,2).map(([k])=>k),imuneK=Object.entries(t?.resist||{}).filter(([,x])=>x>=100).map(([k])=>k);
   grupos.push(['Bate: ',...lista(bateK,' + ')]);if(fracoK.length)grupos.push(['Fraco: ',...lista(fracoK,', ')]);if(imuneK.length)grupos.push(['Imune: ',...lista(imuneK,', ')]);
   if(esp.length)grupos.push(['Espólio: '+esp.filter(([,ch])=>ch>=.01).map(([i])=>i.name).join(', ')]);if(raro.length)grupos.push(['Raro: '+raro.join(', ')]);
   grupos.forEach((g,i)=>{if(i)nota.append(' · ');nota.append(...g)})}li.append(nota);
  $('ol-mobs').append(li)
 }
 $('ol-region').textContent=z.name+' · Nv. '+z.level+' · '+z.spawns.length+' criaturas de '+new Set(z.spawns.map(a=>a[1])).size+' tipos';
 $('ol-travel').textContent=i===1?'Caminhar até o portão sul  ›':'Viajar para '+z.name+'  ›';
 $('ol-travel').dataset.travel=z.key;
 $('ol-mobs').scrollTop=0;
 const carta=$('ol-dest').querySelector('[aria-pressed=true]');(guides.length<2?carta:$('ol-guides').children[index]).focus({preventScroll:true});carta.scrollIntoView({block:'nearest'})
}
function install(){
 installCombat();installTown();
 const b=document.createElement('button');b.id='wf-open';b.className='small';b.textContent='Hunt';b.title='Ir à Casa de Caça (B)';b.onclick=()=>showGuide();
 $('worldMap').after(b);Salas.install(b);
 const back=document.createElement('button');back.id='wf-hunt-exit';back.className='small';back.hidden=true;back.textContent='Voltar para casa';back.onclick=()=>roadWalk();b.after(back);
 modal=document.createElement('div');modal.id='ol-guide';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Casa de Caça');
 modal.innerHTML='<section><header><h2>Casa de Caça</h2><button id="ol-close" aria-label="Fechar">×</button></header><nav id="ol-guides"></nav><div class="ol-chat"><img id="ol-face" alt=""><div><b id="ol-name"></b><p id="ol-words"></p></div></div><div id="ol-dest"></div><div id="ol-rules"><div><button type="button" id="ol-pve">PvE</button><button type="button" id="ol-pvp">PvP · 50+</button><label><input type="checkbox" id="ol-guard"> Se proteger</label></div><b id="ol-odds"></b><small id="ol-caution"></small></div><div class="ol-lista"><h3 id="ol-region"></h3><ul id="ol-mobs"></ul></div><footer><button id="ol-boss">Chefes</button><button id="ol-sell" title="A Casa de Caça compra todo o espólio da mochila">Vender espólio</button><button id="ol-graus" title="Devolve todos os pontos de habilidade para distribuir de novo. A primeira vez é grátis; depois, 100 de ouro por nível."></button><button id="ol-market" title="Compre e venda itens com outros jogadores">Mercado</button><button id="ol-travel"></button></footer></section>';
 document.body.append(modal);
 $('ol-boss').onclick=()=>{hideGuide();Salas.open()};
 // A Casa de Caça compra o espólio: tudo o que não se veste, não é consumível nem Ferro Ritual, pelo preço de venda.
 const espolioNaMochila=()=>rupteryaRPG.bag().map(id=>Armory.book.get(id)).filter(i=>i&&!i.slot&&i.group!=='Consumíveis'&&i.id!=='ferro-ritual'&&!i.joia);
 const pintaVenda=()=>{const l=espolioNaMochila(),v=l.reduce((a,i)=>a+i.sellGold,0);$('ol-sell').textContent=l.length?'Vender espólio · +'+v.toLocaleString('pt-BR'):'Sem espólio';$('ol-sell').disabled=!l.length};
 // A bênção saiu daqui: agora é com o Sacerdote, que anda pela praça (abrirBencao).
 // Refazer os pontos de habilidade (graus.sql): a primeira vez é grátis, depois 100 de ouro por nível.
 const pintaGraus=()=>{const g=window.RPGrau?.gastos()||0,custo=p.refez?100*p.level:0;$('ol-graus').textContent=g?'Refazer pontos · '+(custo?custo.toLocaleString('pt-BR'):'grátis'):'Pontos: '+(window.RPGrau?.pontos()||0)+' livres';$('ol-graus').disabled=!g||p.gold<custo};
 $('ol-graus').onclick=()=>{if(!window.RPWorld?.live()){p.graus={};pintaGraus();updateUI();return}
  $('ol-graus').disabled=true;RPWorld.doing('refazer_graus',{}).then(a=>{if(a.erro)notify(Armory.problem(a.erro));else{const m='Pontos de habilidade devolvidos: '+RPGrau.pontos()+' para distribuir.';log(m,'good');notify(m);updateUI()}pintaGraus()},()=>{notify('Sem resposta do servidor. Tente de novo.');pintaGraus()})};
 window.RPVendaEspolio=()=>{pintaVenda();pintaGraus()};
 // Mercado entre jogadores: anúncios de venda. Anunciar custa 2% do preço; quem vende recebe o ouro em "Receber".
 const Mercado=(()=>{
  let d,aba='comprar',dados={ofertas:[],receber:0},busca='',aviso='';
  const fmt=n=>Number(n).toLocaleString('pt-BR'),it=id=>Armory.book.get(id);
  const pede=async(op,corpo={})=>{if(!window.RPWorld?.live()){aviso='Entre no mundo online para usar o mercado.';pinta();return}
   try{const a=await RPWorld.doing(op,corpo);if(a.erro)aviso=PROB[a.erro]||Armory.problem(a.erro);else{dados=a.detalhe;aviso=a.detalhe.comprou?it(a.detalhe.comprou).name+' comprado por '+fmt(a.detalhe.preco)+'.':a.detalhe.anunciou?'Anunciado por '+fmt(a.detalhe.preco)+' · taxa de '+fmt(a.detalhe.taxa)+'.':a.detalhe.cancelou?'Anúncio cancelado: o item voltou para a mochila.':a.detalhe.recebeu?'Você recebeu '+fmt(a.detalhe.recebeu)+' de ouro das vendas.':''}}catch{aviso='Sem resposta do servidor. Tente de novo.'}pinta()};
  const PROB={oferta_acabou:'Esse anúncio não está mais disponível.',oferta_propria:'Esse anúncio é seu.',nao_negociavel:'Este item não pode ser negociado.',preco_invalido:'Preço inválido.',limite_de_anuncios:'Limite de 20 anúncios ativos.',nada_a_receber:'Nada a receber.',cheia:'Mochila cheia.',longe_da_vila:'O mercado só funciona em Elarion.'};
  const linha=(i,texto,botao,fn,off)=>{const r=document.createElement('div');r.className='mk-row';const casa=document.createElement('span');casa.className='rk-casa';casa.append(Armory.icon(i));
   const t=document.createElement('div');t.className='mk-txt';const nome=document.createElement('b'),sub=document.createElement('small');nome.textContent=i.name;coinText(sub,texto);t.append(nome,sub);
   r.append(casa,t);if(botao){const b=document.createElement('button');b.type='button';b.textContent=botao;b.className=botao==='Comprar'?'rk-compra':'';b.disabled=!!off;b.onclick=fn;r.append(b)}return r};
  function pinta(){if(!d)return;const L=d.querySelector('#mk-l');L.replaceChildren();
   for(const b of d.querySelectorAll('[data-aba]'))b.setAttribute('aria-pressed',String(b.dataset.aba===aba));
   d.querySelector('#mk-q').hidden=aba!=='comprar';d.querySelector('#mk-s').textContent=aviso;coinText(d.querySelector('#mk-o'),fmt(p.gold)+' ouro');
   const rec=d.querySelector('#mk-r');rec.hidden=!(dados.receber>0);coinText(rec,'Receber '+fmt(dados.receber)+' ouro das vendas');
   if(aba==='comprar'){const q=busca.trim().toLowerCase(),l=dados.ofertas.filter(o=>!o[4]&&it(o[1])&&(!q||it(o[1]).name.toLowerCase().includes(q)));
    if(!l.length)L.textContent=dados.ofertas.some(o=>!o[4])?'Nenhum anúncio com esse nome.':'Ninguém anunciou nada ainda.';
    for(const o of l)L.append(linha(it(o[1]),fmt(o[2])+' de ouro · '+o[3]+(o[5]?' · ✦ com marca de Poeira':'')+(o[6]?.s>0?' · '+RPJoias.resumo(o[6]):''),'Comprar',()=>pede('mercado_comprar',{id:o[0]}),p.gold<o[2]))}
   else if(aba==='vender'){const bolsa=rupteryaRPG.bag();if(!bolsa.length)L.textContent='Mochila vazia.';
    bolsa.forEach((id,n)=>{const i=it(id);if(!i)return;const r=linha(i,'Venda na loja: '+fmt(i.sellGold||0)+(RPJoias.texto(i)?' · '+RPJoias.texto(i):''),null),e=document.createElement('input');e.type='number';e.min=1;e.placeholder='Preço';e.setAttribute('aria-label','Preço em ouro');e.value=Math.max(1,(i.sellGold||1)*2);
     const b=document.createElement('button');b.type='button';b.textContent='Anunciar';b.className='rk-compra';b.onclick=()=>{const v=Math.floor(+e.value);if(!(v>=1)){aviso='Digite um preço.';pinta();return}pede('mercado_anunciar',{posicao:n,item:i.starBase||id,preco:v})};r.append(e,b);L.append(r)})}
   else{const l=dados.ofertas.filter(o=>o[4]&&it(o[1]));if(!l.length)L.textContent='Você não tem anúncios ativos.';for(const o of l)L.append(linha(it(o[1]),fmt(o[2])+' de ouro'+(o[6]?.s>0?' · '+RPJoias.resumo(o[6]):''),'Cancelar',()=>pede('mercado_cancelar',{id:o[0]})))}}
  function abre(){if(!town(p)){notify('O mercado só funciona em casa.');return}
   if(!d){d=document.createElement('dialog');d.id='rp-mercado';d.setAttribute('aria-labelledby','mk-t');
    d.innerHTML='<header><div><small>Sua casa · entre jogadores</small><h2 id="mk-t">Mercado</h2></div><b id="mk-o"></b><button id="mk-x" aria-label="Fechar">×</button></header><nav><button data-aba="comprar">Comprar</button><button data-aba="vender">Vender</button><button data-aba="meus">Meus anúncios</button></nav><input id="mk-q" type="search" placeholder="Buscar item" aria-label="Buscar item"><div id="mk-l"></div><p id="mk-s" role="status"></p><button id="mk-r" class="rk-compra" hidden></button><footer>Anunciar custa 2% do preço, pago na hora. Até 20 anúncios por conta.</footer>';
    document.body.append(d);d.querySelector('#mk-x').onclick=()=>d.close();d.querySelector('#mk-q').oninput=e=>{busca=e.target.value;pinta()};d.querySelector('#mk-r').onclick=()=>pede('mercado_receber');
    for(const b of d.querySelectorAll('[data-aba]'))b.onclick=()=>{aba=b.dataset.aba;aviso='';pinta()}}
   aviso='';hideGuide();d.showModal();pinta();pede('mercado_listar')}
  return {abre}})();
 $('ol-market').onclick=()=>Mercado.abre();window.RPMercado=Mercado;
 $('ol-sell').onclick=()=>{const l=espolioNaMochila(),v=l.reduce((a,i)=>a+i.sellGold,0);if(!l.length)return;
  if(!window.RPWorld?.live()){notify('Entre no mundo online para vender o espólio.');return}
  $('ol-sell').disabled=true;RPWorld.doing('vender_espolio',{}).then(a=>{if(a.erro)notify(Armory.problem(a.erro));else{const msg=l.length+(l.length>1?' itens vendidos':' item vendido')+' · +'+v.toLocaleString('pt-BR')+' de ouro';log(msg,'good');notify(msg)}pintaVenda()},()=>{notify('Sem resposta do servidor. Tente de novo.');pintaVenda()})};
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
  if(e.key.toLowerCase()==='b'&&!e.repeat&&!paused){e.preventDefault();e.stopImmediatePropagation();showGuide()}
 },true);
 cv.addEventListener('pointerdown',e=>{
  if(!ready||p.dead||paused)return;planned=null;const o=eventXY(e);
  if(RPCasa.ativo&&!OL.homes.some(h=>RPCasa.aberta(h)&&naPlaca(o,h)))return;
  if(interact(o)){e.stopImmediatePropagation();e.preventDefault()}
 },true);
 $('atlasView').onclick=e=>mapClick(e,huntAt(p))
}
// Os andares originais conservam seus índices de combate e grupos de caça.
const catalog=special.map(z=>({...z,spawns:z.spawns.map(a=>a.slice()),kinds:z.kinds.slice()}));
const spawnCatalog=new Map(catalog.flatMap(z=>z.spawns.map(row=>[z.key+'/'+row[2]+'/'+(row[3]-z.base),row])));
const lotBook=lots, houseRef=OL.homes.slice();
const grass=new Set([0,7,14,19,23,25,36,38]),earth=new Set([1,2,6,8,9,13,15,17,18,20,22,34,35,37]);
const rules={gorgon1:'w_gorgon1',gorgon2:'w_gorgon2',gorgon3:'w_gorgon3',maskedOrc:'w_orc',lizard:'liz',wolfman:'w_wolf',youngDragon:'w_drake',demonLord:'w_demon',horseman:'w_rider'};
const stepSound=v=>grass.has(v)?'g':earth.has(v)?'t':'p';
function freeSpot(z,x,y,except,range=90){
 let score=Infinity,pick=null;
 const test=(i,j)=>{
  if(i<0||j<0||i>63||j>47||z.solid[j*64+i]!=='0'||except?.has(j*64+i))return;
  let d=(i-x)**2+(j-y)**2;if(d<score){score=d;pick=[i,j]}
 }
 test(x,y);if(pick)return pick;
 for(let j=Math.max(0,y-range);j<=Math.min(47,y+range);j++)
 for(let i=Math.max(0,x-range);i<=Math.min(63,x+range);i++)test(i,j);
 return pick
}
// Hunts montadas em mapas livres. O nível mostrado aqui também vai para o servidor (cat_areas).
const HUNTS_LIVRES={
 bosque:{name:'Bosque de Sylvaren',area:'Clareira de Sylvaren',level:'10–20',floor:'Bosque',hint:'Lagartos na clareira, kobolds entre as raízes antigas. Siga para a direita: a mata fecha e eles ficam mais fortes.'},
 legacy:{name:'Morvane',area:'Alameda das Velas',level:'1–10',floor:'Cursed',hint:'Ratazanas na alameda, ratazanas gigantes no fundo do cemitério. Só mordem: boa caçada para começar.'},
 esgotos:{name:'Galerias do Esgoto',area:'Galerias do Esgoto',level:'5–20',floor:'Esgoto',hint:'Ratazanas gigantes e slimes verdes nas galerias; no Poço da Roda, os slimes azuis. Eles resistem a corte e perfuração e odeiam fogo: o verde é imune a veneno, o azul a gelo.'},
 templo:{name:'Ruínas de Cnossos',area:'Pátio das Estátuas',level:'15–35',floor:'Cnossos',hint:'Três trechos, do mais fraco ao mais forte: os jovens no Pátio das Estátuas, os do Templo Partido com os sátiros esmeralda e os de bronze no Labirinto, onde Astério espera no fim.'},
 atrio:{name:'Átrio do Sol',area:'Arcos do Átrio',level:'30–50',floor:'Átrio',hint:'Lanceiros e amazonas treinam sob os arcos. Na fonte, berserkers de perto e sátiros arqueiros de longe: não fique parado.'},
 ceu:{name:'Jardins do Éter',area:'Jardins do Éter',level:'60–90',floor:'Éter',hint:'Golens de pedra e sátiros do eclipse nos jardins. Na Ponte do Eclipse, os sátiros dividem o caminho com os centauros.'},
 harpias:{name:'Campos das Harpias',area:'Campos das Harpias',level:'90–110',floor:'Céus',hint:'Harpias da tempestade e sátiros dos ventos nos campos. No Ninhal, centauros celestes e grifos das nuvens.'},
 muralhas:{name:'Muralhas de Kharveth',area:'Muralhas Vivas',level:'90–130',floor:'Kharveth',hint:'Gárgulas e górgonas da selva guardam as Muralhas Vivas. Nos Olhos de Kharveth, as górgonas do breu e do marfim e os ciclopes.'},
 coroa:{name:'Coroa da Aurora',area:'Escadaria da Aurora',level:'110–130',floor:'Céus',hint:'Harpias douradas e gárgulas solares na escadaria. No Trono Solar, os grifos da aurora e o Grifo Solar.'},
 hades:{name:'Vorgath',area:'Portões de Vorgath',level:'130–180',floor:'Inferno',hint:'Condenados, diabretes e crânios ardentes nos Portões. Nos Campos de Lava, olhos do abismo, condenados em chamas e anciões. No fim, o Trono de Hades: dragões filhotes, cérberos e demônios.'},
 estatuas:{name:'Pátio das Estátuas',area:'Ruínas de Cnossos · andar II',level:'15–22',hint:'Minotauros e ciclopes jovens no caminho das estátuas.'},
 labirinto:{name:'Labirinto de Astério',area:'Ruínas de Cnossos · andar IV',level:'29–35',hint:'Centauros, ciclopes e minotauros de bronze nas alas. Astério guarda o sol de bronze no centro da arena, ao norte.'},
 olympus:{name:'Ossyr, o Reino Dissolvido',area:'Ossyr, o Reino Dissolvido',level:'10–25',hint:'Slimes resistem a corte e perfuração e odeiam fogo. O verde é imune a veneno, o azul é imune a gelo.'}};
// Mapas com a arte antiga saíram do jogo: ninguém chega neles (guia, portais, estrada) e quem estiver lá volta a Elarion.
// Os dados continuam (o editor F2 e os índices dos andares no servidor dependem deles).
// Visão lateral (dez/2026): os mapas vistos de cima fecham até serem refeitos. Abertos: a casa e as hunts de lateral.js.
// window.RP_MAPAS_ANTIGOS reabre as hunts antigas para os testes de regras, que ainda rodam nelas (servidor/teste).
const FECHADAS=['estatuas','labirinto']; // os andares II e IV de Cnossos viraram trechos de `templo`
const ANTIGAS=new Set(['arredores','olympus','v2','ossuary','camp','plain',...(window.RP_MAPAS_ANTIGOS?[]:FECHADAS)]);
function syncMaps(levels){
 levels=Lateral.niveis(levels); // andares da visão lateral: faixa, portas e vagas saem de lateral.js
 const all=new Map(levels.map(m=>[m.key,m]));
 const order=[...catalog.map(z=>z.key),...levels.map(m=>m.key).filter(k=>!catalog.some(z=>z.key===k))];
 special.length=0;doors.clear();
 for(const k of Object.keys(byKey))delete byKey[k]
 for(let r=0;r<tileMap.length;r++){tileMap[r].fill('wall');WORLD.blocked[r].fill(1);zones[r]=null}
 let index=10000
 for(const [id,key] of order.entries()){
  const ref=catalog[id],m=all.get(key),base=id*64;
  // O Bosque Mágico é a primeira hunt: lagartos e kobolds.
  let z={...(ref||{name:m.name,area:m.name,floor:'Z '+m.floor,level:key==='bosque'?'1–15':'Livre',hint:key==='bosque'?'Lagartos e kobolds acampam nas clareiras. É a primeira caçada.':''}),...(HUNTS_LIVRES[key]||{}),id,key,base,antiga:ANTIGAS.has(key),solid:m.mask.join(''),links:m.doors,safe:[],spawns:[],ground:m.ground,footsteps:m.ground.map(stepSound),fires:m.fires,kinds:[]}
  const pt=ref&&!Lateral.zonas[key]?[ref.point[0],ref.point[1]-base]:m.point
  let pos=freeSpot(z,...pt)
  z.point=[pos?.[0]??32,base+(pos?.[1]??24)]
  if(pos)z.safe.push(pos);
  if(id===2&&!Lateral.zonas[key])z.hint='Os sátiros dominam as ilhas. Observe a passagem entre as pontes.'
  if(id===3&&!Lateral.zonas[key])z.hint='Há sátiros entre os grupos do sul. Cuidado com os golens.'
  if(id===6&&!Lateral.zonas[key])z.hint='Os filhotes vigiam os flancos. Procure os cérberos ao sul.'
  special.push(z);byKey[key]=z
 }
 for(const z of special){
  z.links=z.links.flatMap(([x,y,key,u,v])=>{
   const dst=byKey[key],p=dst&&freeSpot(dst,u,v);if(!p)return []
   z.safe.push([x,y]);dst.safe.push(p);return [[x,y,key,...p]]
  })
 }
 let city=special[0],outer=special[1]
 city.safe.push([32,43]);outer.safe.push([32,1],[32,4]);
 START.splice(0,2,...city.point)
 const houses=all.get('inicial').homes
 OL.homes.splice(0,OL.homes.length,...houses)
 // Os comerciantes continuam associados à sua loja quando ela muda de posição.
 for(const [i,h] of hosts.entries()){
  const def=houseRef[i],b=houses.find(v=>v.id===def.id)
  // Na cidade nova o comerciante fica atrás do balcão, dentro da sala da casa (casas.js), e não na rua.
  // A casa continua ligada a ele: placa com o nome e clique na fachada abrem a loja.
  h.shopKey=def.id;h.back=4;h.offset=0;h.building=b||null;h.rua=false
  if(b){h.x=b.x;h.y=b.y}
 }
 Lateral.moradores(hosts);
 for(let l of lotBook){
   let def=houseRef.filter(h=>!h.shop)[l.id-1],h=houses.find(h=>!h.shop&&h.x===def.x&&h.y===def.y);
   l.hidden=!h
 }
 for(const z of special){
   if(!z.id)continue;
   if(Lateral.de(z))index=Lateral.zonas[z.key].vaga0;else if(z.id>6)index=12000+(z.id-7)*200;// cada mapa livre tem a sua faixa de vagas: mexer em um não renumera os outros
   const taken=new Set(z.links.map(([x,y])=>y*64+x))
   for(const [x,y]of z.safe)taken.add(y*64+x)
   for(const s of all.get(z.key).spawns){
    const id=s.k.startsWith('rpg_')?s.k.slice(4):rules[s.k];
    if(!id||!MOB_TYPES[id]?.hp||MOB_TYPES[id].passive||MOB_TYPES[id].boss||!RAW[id])continue;
    const slot=spawnCatalog.get(z.key+'/'+s.x+'/'+s.y)
    let options=[[s.x,s.y]],seen=new Set();
    if(z.solid[s.y*64+s.x]!=='0')options=[]
    else seen.add(s.y*64+s.x)
    for(const [u,v] of options){
      if(options.length>=s.count+10)break;
      for(const [dx,dy]of DIRS.slice(0,4)){
       let x=u+dx,y=v+dy,i=y*64+x;
       if(x<0||y<0||x>=64||y>=48||Math.max(Math.abs(x-s.x),Math.abs(y-s.y))>s.radius||seen.has(i)||z.solid[i]!=='0')continue
       seen.add(i);options.push([x,y])
      }
    }
    let n=0
    for(const [x,y] of options){
     if(n>=s.count)break
     if(taken.has(y*64+x))continue
     taken.add(y*64+x)
     const i=slot&&!n&&!Lateral.de(z)?slot[0]:index++,group=slot?.[4]??((x>=32?1:0)+(y>=24?2:0));
     z.spawns.push([i,id,x,y+z.base,group,s.seconds])
     n++
    }
   }
   let source=catalog[z.id]?.kinds||[]
   z.kinds=[...new Set([...source.filter(k=>z.spawns.some(a=>a[1]===k)),...z.spawns.map(a=>a[1])])]
 }
 WORLD.rows=order.length*64;tileMap.length=WORLD.blocked.length=zones.length=WORLD.rows
 for(let i=0;i<WORLD.rows;i++)if(!tileMap[i]){tileMap[i]=Array(64).fill('wall');WORLD.blocked[i]=Array(64).fill(1)}
}
function syncButton(){
 const key=huntAt(p)?.key,btn=$('wf-hunt-exit')
 if(!btn)return;
 btn.hidden=!!byKey.arredores?.antiga&&key!=='boss_room'; // para casa: botão na tela (irParaCasa); // a estrada para Vigilmar saiu do jogo
 $('wf-open').hidden=key==='arredores'||key==='boss_room'
 btn.textContent=key==='boss_room'?'Sair da sala':key==='inicial'?'Vigilmar ↓':key==='arredores'?'↑ Cidade':'Voltar para casa'
 btn.title=key==='inicial'?'Caminhar até a saída sul':key==='arredores'?'Caminhar até a saída norte':'Retornar à cidade'
}
// Botão IR PARA CASA: fora de batalha. Quem bate ou apanha, de monstro ou de jogador, fica em batalha por 20 s (p.batalhaEm: damageMob,
// damagePlayer e, no PvP, world-online.js → apply e command). Para sair, vá para um lugar sem monstros. No PvP o servidor confere
// (servidor/pvp-batalha.sql). O botão "Hunt" (B) segue a mesma regra.
const CASA_ESPERA=20;
const casaFalta=()=>p?.batalhaEm==null?0:Math.max(0,Math.ceil(p.batalhaEm+CASA_ESPERA-worldTime));
function irParaCasa(){
 if(!ready||paused||!p||p.dead||town(p)||huntAt(p)?.room)return false;
 const s=casaFalta();if(s){notify('Em batalha: vá para um lugar sem monstros e espere '+s+' s');return false}
 if(mapOpen)toggleMap(false);go(-1);return true
}
const casaBtn=document.createElement('button');casaBtn.id='rp-casa';casaBtn.type='button';casaBtn.hidden=true;casaBtn.onclick=()=>irParaCasa();
document.querySelector('.arena-panel').append(casaBtn);
setInterval(()=>{
 const z=ready&&p&&huntAt(p),off=!z||!z.id||!!z.room||!!p.dead;if(casaBtn.hidden!==off)casaBtn.hidden=off;if(off)return;
 const s=casaFalta(),t=s?'IR PARA CASA · '+s+' s':'IR PARA CASA';
 if(casaBtn.textContent!==t){casaBtn.textContent=t;casaBtn.classList.toggle('espera',!!s);casaBtn.setAttribute('aria-disabled',String(!!s));casaBtn.title=s?'Em batalha: libera 20 s depois do último golpe dado ou recebido':'Voltar para casa'}
},200);
function roadWalk(column=32){
 if(!ready||paused||p.dead)return
 const key=huntAt(p)?.key
 if(!['inicial','arredores'].includes(key)){go(-1);return}
 if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 const row=key==='inicial'?47:64;
 const dest=[column,32,31,33].map(x=>center(x,row)).find(q=>walkable(q.gx,q.gy)&&pathfind(p,q,0).length)
 if(!dest){notify('Estrada bloqueada');return}
 planned=null;routeStep(dest)
 notify(key==='inicial'?'Siga pela estrada ao sul':'Siga pela estrada ao norte')
}
let previousRoad=null
function roadCross(){
 const z=huntAt(p);if(!z||Math.abs(p.gx-32)>1)return false
 if(z.key==='inicial'&&p.gy===47&&!byKey.arredores?.antiga||z.key==='arredores'&&p.gy===64){
   const entering=z.key==='inicial'
   travel([p.gx,entering?68:42],entering?'Campos de Vigilmar':'Elarion',true);
   return true
 }
 if(['v2','legacy'].includes(z.key)&&p.gy-z.base===47){
   const old=previousRoad&&byKey[previousRoad.key]
   if(old&&old!==z)travel([previousRoad.x,previousRoad.y+old.base],old.name,true)
   else travel(START,'Casa',true)
   return true
 }
 return false
}
function refreshMaps(levels,dest){
 if(huntAt(p)?.room)return;
 const prev=huntAt(p),restore=dest||{key:prev.key,x:p.gx,y:p.gy-prev.base}
 if(dest&&['v2','legacy'].includes(restore.key)&&!['v2','legacy','ossuary'].includes(prev.key))previousRoad={key:prev.key,x:p.gx,y:p.gy-prev.base}
 const past=new Map([...pools.entries()].map(([i,mob])=>[special[i].key,mob]))
 syncMaps(levels);paint(false);
 const z=byKey[restore.key]||special[0]
 const where=freeSpot(z,restore.x,restore.y)||z.point.map((q,i)=>i?q-z.base:q)
 clearEvents();clearSam();window.RPCombat?.reset();window.RPClassFX?.clear();
 planned=null;keys={};auto=false;target=null;path=[];walkGoal=clickMark=pendingDir=null;
 shots=[];rings=[];particles=[];floaters=[];p.pendingHit=null
 populateHunts(past)
 poolID=z.id;monsters=pools.get(z.id);syncButton()
 const q=nearestFree(p,center(where[0],where[1]+z.base))||center(...z.point)
 place(p,q.gx,q.gy);lastDoor=gate(p.gx,p.gy);portalLock=worldTime+.35
 if(prev.key!==z.key)window.dispatchEvent(new CustomEvent('rp-hunt-travel',{detail:{...q,walking:true}}))
 updateCamera(0,true);updateUI()
}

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
return {enterRoom,dropRoom,repovoar,travel,routeStep,refreshMaps,sheltered,nearGate,special,activateHunt,huntAt,huntCamera,paintHunt,atlasState,populateHunts,everyMob,paint,prop,labelsOnTop,town,lots,hosts,interactive,sight,think,floorFX,effects,regions:special,types:cells,locate,showGuide,trade,go,install,castAt,gate,cross};
})();

// The supplied sheets share a fixed pivot per rig. No frame cropping or warping.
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
  else if(active(motion,t)){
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
  if(key==='buffsword'&&f>6&&f<10)f=10;// o clarão da folha dá lugar ao brado de pvfx-fx.js
  return {id:actor,k:key,f:clamp(f,0,n-1)}
 }
 function draw(c,id,key,f,x,y,z,flip=false){
  const u=kits[id],v=u?.anims[key],im=imgs[id]?.[key];if(!v||!im?.naturalWidth)return;
  const part=key==='axe'||key==='dust';
  c.save();c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);c.imageSmoothingEnabled=false;
  const w=Math.round(v.w*z),h=Math.round(v.h*z);
  c.drawImage(im,v.w*f,0,v.w,v.h,-Math.round((part?v.w/2:u.ax)*w/v.w),-Math.round((part?v.h/2:u.foot)*h/v.h),w,h);c.restore()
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
  if(z&&o.cfg&&!o.cfg.town){c.font='bold 10px sans-serif';c.strokeText(o.cfg.name,0,-17);c.fillText(o.cfg.name,0,-17)}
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
  draw(c,v.id,v.k,v.f,o.x+(dash?dash.dx*lag:0),o.y+(dash?dash.dy*lag:0)-arc,u.scale,o.flip);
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
 const api={enabled,state,draw,render,play,onBasic,monster,axe,release,catchTime,throwTime,remote,notePeer,kits,clips};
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
  w_imp:[[.52,5]],w_demon:[[.71,3]],
  w_harpy:[[.49,5]],w_centaur:[[.74,4]],w_skeleton:[[.46,2],[.54,2]],
  w_gargoyle:[[.69,6],[.61,4]],w_watcher:[[.51,4]],w_eye:[[.51,4]],w_cerberus:[[.84,10]],w_golem:[[1.16,10]],
  w_gorgon1:[[.93,6],[.56,4],[.68,6]],w_gorgon2:[[.95,6],[.56,4],[.69,6]],w_gorgon3:[[.93,6],[.68,6],[.56,4]]
 };
 const wake={w_wolf:['transformation',.6],w_mimic:['appear',.72],w_demon:['transition',.28]};
 const snake=id=>id.startsWith('w_gorgon');
 const moves={
  w_centaur:['Corte em arco'],w_cerberus:['Mordida tripla'],w_golem:['Ruptura de pedra'],
  w_gargoyle:['Garra descendente','Corte rasante'],w_harpy:['Garras cortantes'],
  w_skeleton:['Corte ascendente','Corte descendente'],
  w_gorgon1:['Bote da selva','Chicote de cauda','Investida'],
  w_gorgon2:['Bote do breu','Chicote de cauda','Investida'],
  w_gorgon3:['Bote de marfim','Investida','Chicote de cauda']
 };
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
 Object.assign(RAW,packs);Object.assign(RPFull.kits,packs);
 const base={enabled:RPFull.enabled,render:RPFull.render,state:RPFull.state,play:RPFull.play,basic:RPFull.onBasic,remote:RPFull.remote,note:RPFull.notePeer};
 RPFull.enabled=id=>['dwarf','mage','pyro','clerig','arch','monk'].includes(id)||base.enabled(id);
 Object.assign(RPFull.kits,{mage:RAW.mage,skel:RAW.skel,pyro:RAW.pyro,clerig:RAW.clerig,arch:RAW.arch,monk:RAW.monk});
 const clean=o=>{rest.delete(o);events.delete(o)};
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
  const key=j?'attack'+(j+1):'attack',[duration,index]=cycle[j],frames=packs[o.id].anims[key].n;
  const clip=pose(key,t,duration);
  clip.contact=(index+.23)*duration/frames;
  events.set(o,clip);
  return clip
 }
 function finish(o){const q=events.get(o);if(q)q.resolved=true}
 function dwarf(key,start,t=worldTime){
  const a={q:['attack',.52],e:['rush',.39],r:['idle',.43],f:['mountain',.84],space:['attack',.48]}[key];
  if(a)events.set(start,pose(a[0],t,a[1]))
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
  if(o.dead){clip=pose('death',o.actionStart??t,.88)}
  else if(!actor&&valid(intro,t)&&!o.returning&&!o.bite&&o.aggro)clip=intro;
  else if(valid(event,t)&&(actor||((o.bite||event.resolved)&&!(o.stun>t)&&!o.returning)))clip=event;
  else if(hot&&o.action==='hurt')clip=pose('hurt',o.actionStart??t,o.actionDur||.24);
  else if(hot&&o.action.startsWith('attack')&&!valid(event,t)&&!(o.stun>t))clip=pose(a[o.action]?o.action:'attack',o.actionStart??t,o.actionDur||.48);
  else if(walk){
   k=snake(id)&&!o.aggro?'walk':a.run?'run':a.flying?'flying':a.move?'move':a.walk?'walk':'idle';
   fps=k==='run'?12:k==='flying'?9:id==='huge'?7:10;
  }else if(snake(id)&&o.aggro)k='idle2';
  else if(!actor&&normal&&idle[id]){k=idle[id];freeze=id==='w_mimic'}
  if(clip){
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
   f=Math.floor(u0*a[k].n)
  }else{
   if(!a[k])k='idle';
   f=freeze?0:Math.floor((t+(o.phase||0))*fps)%a[k].n
  }
  return {id,k,f,dx,dy,flip:!!o.flip!==!!u.mirror}
 }
 function render(c,o,t){
  
  if(o.id==='mage'||o.id==='pyro'||o.id==='clerig'||o.id==='arch'||o.id==='monk'){
   const look=o===p?costumes[o.id]:o.appearance;
   const id=o.id==='mage'&&look==='skel'?'skel':o.id;
   const u=RAW[id],a=u.anims,live=o.action&&t<o.actionEnd;
   const k=o.dead?'death':live&&o.action==='hurt'?'hurt':live&&o.action==='heal'&&a.heal?'heal':live&&(o.action==='alto'||o.action==='salto'||o.id==='monk'&&o.action!=='attack')&&a[o.action]?o.action:live&&o.action.startsWith('attack')?(a.melee&&o.meleeAt!=null&&o.meleeAt===o.actionStart?'melee':'attack'):o.moving||o.step?'walk':'idle';
   const n=a[k].n,m=a[k].marcos;
   // `fps` (ritmo do idle e do andar) e `marcos` (fim de cada quadro de uma ação, em fração) vêm da folha quando o pacote traz durações próprias.
   const x=clamp((t-(o.actionStart??t))/(k==='death'?.85:o.actionDur||.45),0,.9999);
   const f=k==='idle'||k==='walk'?Math.floor((t+(o.phase||0))*(u.fps?.[k]||(k==='idle'?7:11)))%n:m?Math.max(0,m.findIndex(v=>x<v)):Math.floor(x*n);
   // No salto o corpo sobe e desce num arco; a posição no chão é a do passo longo.
   const q=o.step,arco=q?.salto?Math.round(Math.sin(Math.PI*clamp(q.elapsed/q.duration,0,1))*13):0;
   if(arco){c.save();c.fillStyle='#10171e58';c.beginPath();c.ellipse(Math.round(o.x),Math.round(o.y),9,3,0,0,2*Math.PI);c.fill();c.restore()}
   RPFull.draw(c,id,k,f,o.x,o.y-arco,u.scale,!!o.flip!==!!u.mirror);
   return
  }
  if(!extra(o.id))return base.render(c,o,t);

  const u=packs[o.id],v=state(o,t),z=u.scale,age=t-(o.actionStart??t);
  if(o.dead&&o.cfg?.front&&age>1.22)return;
  c.save();c.imageSmoothingEnabled=false;
  if(o.dead&&o.cfg?.front)c.globalAlpha*=clamp((1.22-age)/.4,0,1);
  const x=o.x+v.dx,y=o.y+v.dy;
  if(!o.dead&&!o.silhueta){
   c.fillStyle='#10171e58';c.beginPath();c.ellipse(Math.round(x),Math.round(v.id==="dwarf"&&v.dy<0&&!v.dx?o.y:y),Math.min(25,Math.round(u.width*z*.34)),4,0,0,2*Math.PI);c.fill()
  }
  if(v.id==='w_watcher')c.filter='hue-rotate(72deg)';
  RPFull.draw(c,v.id,v.k,v.f,x,y-(o.dead?0:u.lift),z,v.flip);window.RPSom?.combat?.wing(o,v.k,v.f);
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
 return {extra,names,packs,rhythms,moves,awaken,start,finish,clean,dash,projectile,state,render}
})();

// @include regras-hunt.js
// @include ecos.js
// @include elites.js
// @include eco-painel.js
// @include salas.js
// @include casas-arte.js
// @include casas.js
// @include dev-menu.js
// Primeiro o que aparece ao entrar: heróis e moradores da cidade. O bestiário chega em segundo plano, um por vez.
// @include variantes-cor.js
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
 function load(id){
  const a=queue.get(id);if(!a)return Promise.resolve();
  queue.delete(id);
  return Promise.all(Object.entries(a.anims).map(([name,v])=>one(imgs[id][name],v.src).then(()=>{imgs[id][name]=RPCor.tinge(id,imgs[id][name])})))
 }
 async function rest(){
  for(const id of [...queue.keys()]){
   try{await load(id)}catch(e){console.warn(id,e)}
  }
 }
 async function first(){
  list();
  const town=(Frontier.special?.[0]?.kinds||[]),ids=new Set([...classes.flatMap(c=>skinList(c).map(v=>v[0])),...classes.map(c=>c.id),...town,'huge','w_sacerdote']);
  await Promise.all([...ids].filter(id=>queue.has(id)).map(load));
 }
 return {first,rest,load,pending:()=>queue.size}
})();
// Ao entrar numa hunt, as criaturas dela passam na frente da fila.
window.addEventListener('rp-hunt-travel',()=>{
 const z=ready&&p&&Frontier.huntAt(p);
 for(const id of new Set(z?.kinds||[]))Sprites.load(id).catch(e=>console.warn(id,e))
});
async function init(){await Promise.all([loadWorld(),loadSamFX()]);await Sprites.first();for(let [i,c] of classes.entries()){let b=document.createElement('button');b.className='class';let v=document.createElement('canvas');v.width=78;v.height=59;let cx=v.getContext('2d');cx.imageSmoothingEnabled=false;let a=RAW[c.id],an=a.anims.idle;let scl=1.15;cx.drawImage(imgs[c.id].idle,0,0,a.w,an.h,Math.round(39-a.w*scl/2),Math.round(52-a.foot*scl),Math.round(a.w*scl),Math.round(an.h*scl));b.append(v);let n=document.createElement('b');n.textContent=c.name;b.append(n);let r=document.createElement('small');r.textContent=c.role;b.append(r);b.onclick=()=>{if(i!==selected)selectClass(i)};$('classes').append(b)}if(document.readyState==='loading')await new Promise(done=>document.addEventListener('DOMContentLoaded',done,{once:true}));Frontier.install();ready=true;selectClass(0,false);requestAnimationFrame(loop);Sprites.rest()}init().catch(e=>{$('alive').textContent='Erro ao carregar sprites';console.error(e)});
