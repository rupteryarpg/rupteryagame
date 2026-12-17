(()=>{
'use strict';
const {custom,book}=RPCombat,by=id=>document.getElementById(id);
const hue={glad:'#ffc15a',cent:'#a4ddff',arch:'#8df294',sam:'#98e7ff',dwarf:'#ff995b',mage:'#c49fff',pyro:'#ff7040',viking:'#ffd56c',clerig:'#ffe27a'};
const names={glad:'Espada',cent:'Espada e escudo',arch:'Disparo',viking:'Machado',dwarf:'Machado duplo',sam:'Katana',mage:'Estilhaço arcano',pyro:'Brasa',clerig:'Centelha sagrada'};
function entry(c,k){
 if(k==='space'&&c.id==='dwarf')return {name:'Machado duplo',text:'O fio largo acerta o alvo e os inimigos nas duas casas adjacentes à frente.',bonus:'100% no alvo · 60% nas laterais · 1 SQM',cd:0,cost:0};
 if(k==='space')return {name:names[c.id]||'Ataque básico',text:'Ataque básico. Selecione um alvo para persegui-lo e atacar automaticamente.',bonus:'Alcance de '+rangeSQM(c)+' SQM · '+(1/c.rate).toFixed(2).replace('.',',')+' ataques/s',cost:0,cd:0};
 if(k==='h')return {name:'Poção',text:'Usa uma poção da mochila.',bonus:'Recupera até 65 de vida.',cost:0,cd:0};
 return book[c.id]?.[k]
}
function keycap(k){return k==='space'?'ATK':k.toUpperCase()}
function info(s,k,id){
 const type=k==='f'?(id==='viking'?'Passiva':'Ultimate'):k==='space'?'Espaço':k==='h'?'Consumível':'Habilidade';
 return [type,s.cost?s.cost+' mana':'',s.cd?s.cd.toLocaleString('pt-BR')+' s de recarga':''].filter(Boolean).join('   ·   ')
}
function glyph(id,k){
 const el=document.createElement('canvas'),s=book[id][k],type=s.icon;
 el.width=el.height=32;el.className='rp-glyph';
 const c=el.getContext('2d'),base=hue[id],hot='#fff7d9',mid=k==='f'?'#ffbb43':base;
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
 function line(x,y,a,b,col,w=1){let n=Math.max(1,Math.abs(a-x),Math.abs(b-y));for(let i=0;i<=n;i++)rect(x+(a-x)*i/n,y+(b-y)*i/n,w,w,col)}
 function arc(x,y,r,a,b,col,w=1){for(let i=a;i<=b;i+=.045)rect(x+r*Math.cos(i),y+r*Math.sin(i),w,w,col)}
 function arrow(x,y,z){line(x,y,x+z,y-z,hot,2);line(x+z,y-z,x+z-5,y-z,mid,2);line(x+z,y-z,x+z,y-z+5,mid,2);line(x+1,y-4,x+4,y-1,mid,2)}
 rect(0,0,32,32,'#101624');for(let i=14;i>1;i-=3)rect(16-i,16-i,i*2,i*2,base+'11');
 for(let i=0;i<13;i++)rect((i*13+5)%30,(i*7+9)%29,1,1,mid+'90');
 const holy=['ray','prayer','rose','dawn'].indexOf(type);
 if(holy>=0){const im=RPClerig.icons,ink=()=>{c.imageSmoothingEnabled=false;c.drawImage(im,holy*32,0,32,32,0,0,32,32)};if(im.complete&&im.naturalWidth)ink();else im.addEventListener('load',ink,{once:true});return el}
 const magia=window.RPMagos?.icone[type];
 if(magia){const im=RPMagos.icons,ink=()=>{el.width=el.height=48;c.imageSmoothingEnabled=false;c.drawImage(im,magia[0]*48,magia[1]*48,48,48,0,0,48,48)};if(im.complete&&im.naturalWidth)ink();else im.addEventListener('load',ink,{once:true});return el}
 if(type==='axe'){c.imageSmoothingEnabled=false;c.drawImage(imgs.dwarf.idle,70,24,25,29,3,1,26,30)}else if(type==='cry'){
  for(const d of [-1,1])for(let i=0;i<3;i++)for(let a=-.86;a<.87;a+=.06)rect(15+d*(5+4*i)*Math.cos(a),15+(5+4*i)*Math.sin(a),2,2,i?mid:hot);
  rect(14,6,3,12,hot);rect(14,21,3,3,hot)
 }else if(type==='shield'||type==='wall'){
  for(let i=0;i<20;i++){const x=10-Math.max(0,i-10);rect(16-x,5+i,2*x+1,1,mid);if(x>2)rect(18-x,7+i,2*x-3,1,'#254462')}
  rect(15,8,2,14,hot);rect(10,12,12,2,hot)
 }else if(['arrow','rain','fan'].includes(type)){
  if(type==='arrow')arrow(6,24,18);
  else if(type==='rain'){for(let i=0;i<3;i++){let x=3+8*i;line(x,6,x+5,21,hot,2);line(x+5,21,x,18,mid,2);line(x+5,21,x+7,16,mid,2)}}
  else{arrow(6,24,17);line(6,24,11,5,mid,2);line(6,24,26,19,mid,2)}
 }else if(type==='hammer'){line(6,25,20,10,mid,3);for(let i=0;i<9;i++)line(12+i,9-i,22+i,19-i,i<6?mid:hot,2)}
 else if(type==='quake'||type==='line'){for(let j=-1;j<=1;j++){line(14,24,15+j*7,14,mid,2);line(15+j*7,14,12+j*7,13,hot,2);line(12+j*7,13,17+j*9,5,hot,2)}}
 else if(type==='dash'){for(let x of [5,12,19]){line(x,8,x+6,15,mid,2);line(x+6,15,x,22,hot,2)}}
 else{arc(15,15,11,.4,5.4,mid,2);arc(16,14,9,1.4,4.6,hot,2);if(type==='spin'||type==='moon')arc(16,15,6,3.5,8.4,hot,2);line(7,23,25,6,hot,2)}
 return el
}
function describe(out,c,k){
 const s=entry(c,k);if(!s)return;
 out.replaceChildren();out.style.setProperty('--art',hue[c.id]);
 for(const [tag,value] of [['b',keycap(k)+'  ·  '+s.name],['p',s.text],['strong',s.bonus],['small',info(s,k,c.id)]]){
  const n=document.createElement(tag);n.textContent=value;out.append(n)
 }
}
const tip=document.createElement('aside');tip.id='rp-art-info';tip.hidden=true;tip.setAttribute('role','tooltip');document.body.append(tip);
let timer,active;
function hide(){clearTimeout(timer);tip.hidden=true;active=null}
function show(b,pin=false){
 if(!p||!b)return;
 const k=b.id.slice(3);if(!entry(p.c,k))return;
 clearTimeout(timer);timer=null;active=b;describe(tip,p.c,k);tip.hidden=false;
 const r=b.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
 const left=Math.max(7,Math.min(innerWidth-w-7,r.left+(r.width-w)/2));
 let top=r.top-h-12;
 if(top<6)top=r.bottom+10;
 tip.style.left=left+'px';tip.style.top=Math.max(5,Math.min(top,innerHeight-h-6))+'px';
 if(pin)timer=setTimeout(hide,3100)
}
const hud=by('skills'),btn=e=>e.target.closest?.('#skills button[id^="sk-"]');
hud.addEventListener('pointerover',e=>{const b=btn(e);if(b&&e.pointerType!=='touch'&&active!==b)show(b)});
hud.addEventListener('pointerout',e=>{if(active&&!active.contains(e.relatedTarget)&&!timer)hide()});
hud.addEventListener('click',e=>{const b=btn(e);if(b)show(b,true)},true);
hud.addEventListener('focusin',e=>{const b=btn(e);if(b&&b.matches(':focus-visible'))show(b)});
hud.addEventListener('focusout',hide);
document.addEventListener('pointerdown',e=>{if(!btn(e))hide()},true);
window.addEventListener('resize',hide);
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')hide();
 if(e.key.toLowerCase()!=='f'||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]')||!p||!custom(p.id)||!ready||paused||mapOpen)return;
 e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)skill('f')
},true);
function sync(){
 if(!p||!book[p.id])return;
 for(const k of ['space','q','e','r','f','h']){
  let b=by('sk-'+k);
  if(!b&&k==='f'&&custom(p.id)){
   b=document.createElement('button');b.className='skill';b.id='sk-f';b.type='button';b.dataset.kind='f';
   b.innerHTML='<span class="key">F</span><span class="nm"></span><span class="cool"></span>';
   b.onclick=()=>skill('f');hud.insertBefore(b,by('sk-h'))
  }
  if(!b)continue;
  const s=entry(p.c,k);
  if(b.dataset.guide!==p.id){
   b.dataset.guide=p.id;b.removeAttribute('title');b.setAttribute('aria-label',s.name+'. '+s.text+' '+s.bonus);b.setAttribute('aria-describedby',tip.id);
   if(custom(p.id)&&s.cost){
    const old=b.querySelector('.rp-glyph,.sam-icon,.symbol');
    if(old)old.replaceWith(glyph(p.id,k));else b.prepend(glyph(p.id,k));
    const nm=b.querySelector('.nm');if(nm)nm.textContent=s.name;
    let mana=b.querySelector('.rp-mana-cost');if(!mana){mana=document.createElement('span');mana.className='rp-mana-cost';b.append(mana)}mana.textContent=s.cost
   }
  }
  if(custom(p.id)&&s.cost){
   const remain=Math.max(0,(p.cd[k]||0)-worldTime);
   b.style.setProperty('--rp-cool',Math.min(1,remain/s.cd));b.classList.toggle('rp-no-mana',p.mp<s.cost);b.classList.toggle('rp-cooling',remain>0);
   b.setAttribute('aria-disabled',String(p.dead||remain>0||p.mp<s.cost));
   b.querySelector('.cool').textContent=remain>0?Math.ceil(remain):''
  }
 }
}
const build=createSkills,ui=updateUI;
createSkills=function(){hide();build();sync()};
updateUI=function(){ui();sync()};
function lobby(c,k){
 const out=by('rp-skill-detail'),bar=by('rp-lobby-abilities');
 if(!out||!bar||!book[c.id])return;
 let f=bar.querySelector('[data-skill="f"]');if(!f){
  f=document.createElement('button');f.className='rp-lobby-ability';f.type='button';f.dataset.skill='f';
  const cap=document.createElement('span');cap.textContent=c.id==='viking'?'Passiva':'F';f.append(glyph(c.id,'f'),cap);bar.insertBefore(f,bar.querySelector('[data-skill="h"]'))
 }
 for(const b of bar.children){
  const key=b.dataset.skill;
  if(!b.dataset.arts){
   b.dataset.arts='1';b.removeAttribute('title');
   if(custom(c.id)&&book[c.id][key])b.querySelector('canvas')?.replaceWith(glyph(c.id,key));
   b.onpointerenter=e=>{if(e.pointerType!=='touch')lobby(c,key)};
   b.onclick=()=>lobby(c,key)
  }
  b.classList.toggle('active',key===k)
 }
 describe(out,c,k)
}
RPCombat.glyph=glyph;RPCombat.lobby=lobby;RPCombat.sync=sync;
const oldCast=window.RPClassFX?.cast;
if(oldCast)window.RPClassFX.cast=function(k,o,...rest){if(o&&o!==p&&custom(o.id))return RPCombat.remote(k,o);return oldCast.call(this,k,o,...rest)};
if(p&&ready)sync()
})();
