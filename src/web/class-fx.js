(function runtime(){
'use strict';
// Anão Guerreiro: compact frames from the user-provided Effect and FX Pixel / RPG Effect packs (unchanged).
const sheets={};for(const [name,n] of Object.entries({swirl:8,burst:8,flame:6})){const im=new Image();im.src=compactEffects[name];sheets[name]={im,n}}
const FPS=12,isCaster=id=>id==='mage'||id==='pyro'||id==='clerig',available=id=>isCaster(id)||id==='dwarf';
let effects=[],fx=[];
const live=new Map();
const clock=()=>worldTime;
function add(kind,id,x,y,size,duration,delay=0,extra={}){if(effects.length>=100)effects.shift();effects.push({kind,id,x,y,size,duration,start:worldTime+delay,...extra})}

function aim(actor,m){const d=actor.facing||{dx:actor.flip?-1:1,dy:0};return m&&!m.dead?{x:m.x,y:m.y-17}:{x:actor.x+d.dx*64,y:actor.y+d.dy*64-17}}
function legacyFrame(c,kind,id,f,x,y,size){const a=sheets[kind];if(!a?.im.complete||!a.im.naturalWidth)return;c.save();c.imageSmoothingEnabled=false;if(id==='dwarf')c.filter='saturate(.45)';c.drawImage(a.im,Math.min(a.n-1,Math.max(0,f))*32,0,32,32,Math.round(x-size/2),Math.round(y-size/2),size,size);c.restore()}
// PVFX Foundry 1.4. All frames are read through the original pivots and frame indices.
function spriteFx(c,name,f,x,y,scale,angle=0,flip=false){
 const a=OL.magic[name],im=OL.art[name],xy=a.xy[f];if(!xy||!im?.naturalWidth)return;
 c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));if(angle)c.rotate(angle);if(flip)c.scale(-1,1);
 c.drawImage(im,xy[0],xy[1],a.w,a.h,-Math.round(a.ax*scale),-Math.round(a.ay*scale),Math.round(a.w*scale),Math.round(a.h*scale));c.restore()
}
function emit(sheet,x,y,scale=1,options={}){
 const a=OL.magic[sheet],duration=options.duration||a.n*a.ms/1000,start=clock()+(options.delay||0);
 if(fx.length>=120)fx.shift();
 fx.push({sheet,x,y,scale,duration,start,until:start+(options.life||duration),layer:options.floor?'floor':'air',...options})
}
// corte [x,y,ângulo]: só desenha à frente desse ponto. A flecha sai do arco sem atravessar quem atirou.
function drawPx(c,e,now){
 if(!e.corte)return pintaPx(c,e,now);
 const [x,y,a]=e.corte;c.save();c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.rect(0,-900,3000,1800);c.restore();c.clip();pintaPx(c,e,now);c.restore()
}
function pintaPx(c,e,now){
 // se: condição do efeito (o golpe do monstro foi interrompido? some na hora).
 if(now<e.start||now>=e.until||e.follow?.dead||(e.local&&e.follow!==p)||e.se&&!e.se())return;
 if(e.desenha){c.save();if(e.alfa)c.globalAlpha*=e.alfa;e.desenha(c,e,now);c.restore();return}
 const t=(now-e.start)/e.duration,n=OL.magic[e.sheet].n,f=(e.ritmo?Math.floor((now-e.start)*1000/e.ritmo)+(e.fase||0):Math.floor(t*n))%n;
 const follow=e.follow?.tracked||e.follow;
 if(follow?.hp<=0||(e.follow&&'tracked' in e.follow&&!e.follow.tracked))return;
 if(e.frenzy&&e.local&&!(p.vkFrenzy>now))return;
 const lugar=e.onde?.();if(e.onde&&!lugar)return;
 const x=lugar?lugar[0]:follow?(follow.rx??follow.x)+e.x:e.to?e.x+(e.to.x-e.x)*t:e.x;
 const y=lugar?lugar[1]:follow?(follow.ry??follow.y)+e.y:e.to?e.y+(e.to.y-e.y)*t:e.y;
 if(e.shield){
  // Back shell and a narrow lip in front of the boots, both using the same pivot.
  c.save();
  const a=Math.min(1,(now-e.start)/.07,(e.until-now)/.16);
  c.globalAlpha*=a*(e.floor?.85:1);
  const line=Math.round(y)-3;
  c.beginPath();c.rect(Math.round(x)-60,e.floor?line-64:line,120,e.floor?64:18);c.clip();
  spriteFx(c,e.sheet,f,x,y,e.scale);c.restore()
 }else if(e.frenzy){
  c.save();c.globalAlpha*=Math.min(1,(now-e.start)/.065,(e.until-now)/.2);
  spriteFx(c,e.sheet,f,x,y,e.scale);c.restore()
 }else if(e.alfa||e.some){
  c.save();c.globalAlpha*=(e.alfa||1)*(e.some?Math.min(1,(e.until-now)/e.some):1);spriteFx(c,e.sheet,f,x,y,e.scale,e.angle,e.flip);c.restore()
 }else spriteFx(c,e.sheet,f,x,y,e.scale,e.angle,e.flip)
}
const TIRO={clerig:['luz-orbe','luz-orbe',1.5,.9],pyro:['pyro-bola','pyro-bola',1.1,.6],mage:['arc-orbe','arc-orbe',1,1]};
function drawProjectile(c,s,id){
 const t=TIRO[id],name=t[s.rpQ?0:1],a=OL.magic[name];if(Math.abs(s.angle||0)>1.58)c.scale(1,-1);// para a esquerda, não fica de cabeça para baixo
 // Nasce pequeno na mão e cresce: a cauda não cobre quem lançou.
 s.nasceu??=worldTime;spriteFx(c,name,Math.floor(s.life*1000/a.ms)%a.n,0,0,t[s.rpQ?2:3]*Math.min(1,.4+(worldTime-s.nasceu)*5))
}
function impact(id,x,y,big,ang=0){
 if(id==='clerig')return RPArte.clerig.impacto(x,y,big,Math.cos(ang)<-.01?-1:1);
 if(id==='arch')return RPArte.arch.toque(x,y,1,Math.cos(ang)<-.01?-1:1);
 RPMagos.impacto(id,x,y,big,0,ang)
}

window.RPOlympFX={emit,sprite:spriteFx};

function cast(key,actor,m,options={}){
 if(!actor||!available(actor.id)||!['a','q','e','r','f'].includes(key))return false;
 const id=actor.id, x=options.origin?.x??actor.x,y=options.origin?.y??actor.y,t=aim(actor,m);
 if(isCaster(id))return true;// a própria classe desenha: clerig-fx.js e magos-fx.js
 if(key==='e'){add('swirl',id,x,y-12,52,.4);add('burst',id,actor.x,actor.y-14,45,.35,.1)}
 else if(key==='r'){add('swirl',id,x,y-5,190,.7);for(let j=0;j<6;j++){const a=j*Math.PI/3;add('burst',id,x+Math.cos(a)*64,y+Math.sin(a)*64-10,46,.42,.1+j*.03)}}
 else add('burst',id,t.x,t.y,key==='q'?48:28,.32);
 return true
}
// ---- hooks
function trackShots(){
 if(!p||!isCaster(p.id)&&p.id!=='arch'){live.clear();return}
 const now=new Set(shots);
 for(const s of shots)if(!live.has(s))live.set(s,p.id);
 for(const [s,id] of live)if(!now.has(s)){live.delete(s);impact(id,s.tx,s.ty,!!s.rpQ,s.angle||0)}
}
const air=samAirFX;samAirFX=function(c){air(c);trackShots();const now=clock();effects=effects.filter(a=>worldTime<a.start+a.duration);for(const a of effects){const t=(worldTime-a.start)/a.duration;if(t<0||t>=1)continue;const x=a.projectile?a.x+(a.to.x-a.x)*t:a.x,y=a.projectile?a.y+(a.to.y-a.y)*t:a.y;legacyFrame(c,a.kind,a.id,a.projectile?3:Math.floor(t*sheets[a.kind].n),x,y,a.size)}fx=fx.filter(e=>now<e.until);for(const e of fx)if(e.layer==='air')drawPx(c,e,now)};
if(typeof samGroundFX==='function'){const ground=samGroundFX;samGroundFX=function(c){ground(c);window.RPCombat?.draw(c,true);const now=clock();for(const e of fx)if(e.layer==='floor')drawPx(c,e,now)}}
if(!window.rpAlphaTick){
 const a=attack;attack=function(){const ok=a();if(ok&&p&&(p.id==='mage'||p.id==='pyro'))RPMagos.mao(p,false);return ok};
}
// @include pvfx-art.js
// @include icones-art.js
// @include pvfx-fx.js
// @include clerig-fx.js
// @include magos-fx.js
const oldSelect=selectClass;selectClass=function(i,announce){effects=[];fx=[];live.clear();return oldSelect(i,announce)};
window.RPClassFX={clear(){effects=[];fx=[];live.clear()},teleport(x,y){emit('teleport-in',x,y,1.12,{duration:.62})},cast,drawProjectile,available,ready:()=>Object.values(sheets).every(x=>x.im.complete&&x.im.naturalWidth>0),count:()=>effects.length+fx.length};
})();
