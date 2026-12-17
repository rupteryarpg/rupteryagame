// @include jornada.js
if(Armory.dev||window.RP_LOCAL){
(()=>{
'use strict';const KEY=Armory.dev?'rp-dev-characters-v1':'rp-jornada-previa-v1';let profile={nick:'',last:'glad',characters:{}},loaded=false,restoring=false;try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&v.characters)profile=v}catch{}
function save(){if(!loaded||restoring||!p||Jornada.suspensa())return;profile.last=p.id;profile.characters[p.id]={level:p.level,xp:p.xp,...Jornada.snapshot(),gold:p.gold,kills:p.kills,pots:p.pots,hp:Math.ceil(p.hp),mp:Math.ceil(p.mp),equipment:window.rupteryaRPG?.equipment()||{},bag:window.rupteryaRPG?.bag()||[]};try{localStorage.setItem(KEY,JSON.stringify(profile))}catch{}}
const n=(v,min,max,d)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.floor(Number(v)))):d;
window.rpSaveTown=save;function restore(){if(!p)return;p.nick=profile.nick||'';const v=profile.characters[p.id];if(!v)return;restoring=true;try{p.level=n(v.level,1,Number.MAX_SAFE_INTEGER,1);p.xp=Progressao.saldo(v,p.level);p.reverSkills=true;p.jornada=Progressao.ler(v,MOB_TYPES,p.id);p.gold=n(v.gold,0,1e9,0);p.kills=n(v.kills,0,1e9,0);p.pots=n(v.pots,0,1e6,5);window.rupteryaRPG?.stats();window.rupteryaRPG?.restore(v);p.hp=n(v.hp,1,p.maxhp,p.maxhp);p.mp=n(v.mp,0,p.maxmp,p.maxmp);Jornada.voltar(v,profile.last===p.id?Date.now()-v.relogio:0);updateUI()}finally{restoring=false}}
const old=selectClass;selectClass=function(i,a){if(loaded){Jornada.parar();window.RHUNT?.desligar();save()}else if(!a){const j=classes.findIndex(c=>c.id===profile.last);if(j>=0)i=j}Jornada.limpar();old(i,a);restore();loaded=true;save();document.body.classList.remove('rp-show-classes')};
window.rpCloudRestore=v=>{if(!v||!v.characters)return;profile=v;loaded=false;const i=classes.findIndex(c=>c.id===profile.last);selectClass(i<0?0:i,false)};
if(p&&ready){restore();loaded=true;save()}
const top=document.querySelector('.topright');for(const [id,label,fn] of [['rp-nick','Nick',()=>{const a=prompt('Nick (3 a 18 caracteres)',profile.nick||'');if(a===null)return;const v=a.trim().replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,18);if(v.length<3)return;profile.nick=v;if(p){p.nick=v;updateUI()}save()}],['rp-classes','Classes',()=>document.body.classList.toggle('rp-show-classes')]]){const b=document.createElement('button');b.id=id;b.className='small';b.textContent=label;b.onclick=fn;top.append(b)}
const close=document.createElement('button');close.id='rp-class-close';close.textContent='Fechar ×';close.onclick=()=>document.body.classList.remove('rp-show-classes');document.querySelector('.side').prepend(close);
document.getElementById('reset').textContent='Recarregar';setInterval(save,4000);window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden){save();Jornada.suspender()}else Jornada.retomar()});
const mq=matchMedia('(pointer:coarse), (max-width:670px)');function resize(){document.body.classList.toggle('rp-mobile',mq.matches);}mq.addEventListener('change',resize);new ResizeObserver(resize).observe(document.getElementById('view'));requestAnimationFrame(resize);
})();
}else{
(()=>{
'use strict';
if(Armory.dev)return;
let profile={nick:'',last:'glad',characters:{}},restoring=false;
function snapshot(){
 if(!p||restoring)return;
 const char={nick:p.nick||profile.nick,level:p.level,xp:p.xp,...Jornada.snapshot(),gold:p.gold,kills:p.kills,pots:p.pots,hp:Math.ceil(p.hp),mp:Math.ceil(p.mp),
 equipment:window.rupteryaRPG?.equipment()||{},bag:window.rupteryaRPG?.bag()||[],outfit:costumes[p.id]};
 profile.characters[p.id]=char;
 return char
}
window.rpSaveTown=function(){if(window.RPWorld?.live())window.RPWorld.dirty()};
const baseSelect=selectClass;
selectClass=function(i,a){if(window.RPWorld?.live()&&!restoring){$('rp-classes').click();return}baseSelect(i,a)};
const n=(v,min,max,d)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):d;
window.rpAccount={
 snapshot,load(v,skin,ausencia=0){
  restoring=true;
  try{
   profile=v;
   const i=classes.findIndex(c=>c.id===v.last);
   if(i<0)throw Error('Classe indisponível');
   Jornada.limpar();baseSelect(i,false);p.nick=profile.nick;
   const row=profile.characters[p.id]||{};
   wearSkin(classes[i],skin);
   p.level=n(row.level,1,Number.MAX_SAFE_INTEGER,1);p.xp=Progressao.saldo(row,p.level);p.reverSkills=true;p.jornada=Progressao.ler(row,MOB_TYPES,p.id);p.gold=n(row.gold,0,1e9,0);
   p.kills=n(row.kills,0,1e9,0);p.pots=n(row.pots,0,1e6,5);
   window.rupteryaRPG.stats();
   if(Array.isArray(row.bag))window.rupteryaRPG.restore(row);
   p.hp=n(row.hp,1,p.maxhp,p.maxhp);p.mp=n(row.mp,0,p.maxmp,p.maxmp);Jornada.voltar(row,ausencia);
   updateUI();
  }finally{restoring=false}
 }
};
const classesBtn=document.createElement('button');classesBtn.id='rp-classes';classesBtn.className='small';classesBtn.textContent='Lobby';document.querySelector('.topright').append(classesBtn);
$('reset').textContent='Personagens';$('reset').onclick=()=>classesBtn.click();
const mq=matchMedia('(pointer:coarse), (max-width:670px)');function resize(){document.body.classList.toggle('rp-mobile',mq.matches);}mq.addEventListener('change',resize);new ResizeObserver(resize).observe(document.getElementById('view'));requestAnimationFrame(resize);
})();
}