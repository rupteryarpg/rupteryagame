(()=>{
'use strict';
const names={mage:'Arcanista',pyro:'Pyromancer',clerig:'Clériga',glad:'Knight',viking:'Viking',dwarf:'Anão Guerreiro',kob:'Kobold Warrior',...RPBestiary.names};
const titles={idle:'Repouso',idle2:'Em guarda',special:'Ameaça',hiteffect:'Impacto',walk:'Caminhada',move:'Deslocamento',run:'Corrida',attack:'Ataque',attack1:'Ataque I',attack2:'Ataque II',attack3:'Ataque III',attack4:'Bote em corrida',melee:'Corpo a corpo',thrustattack:'Estocada',buffsword:'Provocação',block:'Bloqueio',throw:'Arremesso',strongattack:'Golpe forte',dash:'Arrancada',heal:'Cura',roll:'Rolamento',slideground:'Deslize',jump:'Salto',jumpstart:'Início do salto',jumptransition:'Transição',jumpfall:'Queda',wallslide:'Deslize na parede',hurt:'Dano recebido',death:'Morte',axe:'Machado',dust:'Poeira',appear:'Revelação',idlehuman:'Forma humana',transformation:'Transformação',transition:'Decolagem',flying:'Voo',arrow:'Flecha',projectile:'Projétil',projectilediagonal:'Disparo diagonal'};
const cards={mage:{attack:'Conjuração arcana',melee:'Golpe de cajado · 1 SQM',projectile:'Disparo básico'},pyro:{attack:'Conjuração de fogo'},clerig:{attack:'Q · Lança de luz',heal:'E, R e F · Prece'},glad:{buffsword:'E · Grito de desafio',attack3:'Q · Corte em arco',thrustattack:'R · Carga de escudo',heal:'H · Poção',block:'Defesa'},viking:{throw:'R · Machado arremessado',dash:'E · Frenesi',block:'Q · Runa do Trovão',dust:'E · Frenesi',axe:'R · Projétil'},kob:{strongattack:'Quarto golpe da sequência',dash:'Aproximação do alvo'},dwarf:{attack:'Q · Fende-rocha',run:'E · Avanço da forja'},w_wolf:{transformation:'Ao detectar o alvo'},w_mimic:{appear:'Ao sair do disfarce'},w_cyclops:{attack2:'Raio ocular'},w_dragon:{attack2:'Sopro de fogo'},w_demon:{transition:'Ao iniciar o combate'},w_satyr:{attack:'Disparo de flecha'}};
for(const [id,labels] of Object.entries(RPBestiary.moves)){
 const d=cards[id]??={};
 labels.forEach((label,i)=>d[i?'attack'+(i+1):'attack']=label+' · 1 SQM');
 if(id.startsWith('w_gorgon'))d.special='Ao perceber o alvo'
}
cards.w_eye={idle:'Voo',attack:'Raio ocular · 6 SQMs',hiteffect:'Ao atingir o alvo',projectile:'Raio ocular'};
const startKeys={glad:'buffsword',viking:'throw',kob:'strongattack',w_wolf:'transformation',w_mimic:'appear',w_demon:'transition',w_dragon:'attack2',w_cyclops:'attack2'};
const versions={mage:{mage:'Wizard',skel:'Skeleton Mage',mage_bare:'Wizard · sem contorno',skel_bare:'Skeleton Mage · sem contorno'},glad:{glad:'Espada normal',bright:'Encantada',glow:'Com brilho'},viking:{viking:'Original'},kob:{kob:'Com contorno',bare:'Sem contorno'}};
const sets=RPFull.kits,featured=["w_wolf_black","w_wolf_red","w_wolf_white","w_satyr1","w_satyr2","w_satyr3","w_alchemist","w_blacksmith","w_enchanter","mage"],order=[...new Set([...featured,...Object.keys(names)])];
for(const id of featured){
 if(id.startsWith('w_wolf_'))cards[id].jump='Ao perceber o alvo';
 if(id.startsWith('w_satyr'))cards[id]={attack:MOB_TYPES[id].skills[0].name,projectile:'Disparo e dissipação'};
}
for(const [id,text] of Object.entries({w_alchemist:'Poções',w_blacksmith:'Venda de itens',w_enchanter:'Amuletos'}))cards[id]={idle:'Vila das Ruínas · '+text};

const dialog=document.createElement('dialog');dialog.id='rp-poses';dialog.setAttribute('aria-labelledby','poses-title');
dialog.innerHTML=`<header><div><small>RUPTERYA</small><h2 id="poses-title">Galeria de animações</h2></div><button type="button" aria-label="Fechar" data-back>×</button></header>
<div class="poses-grid">
<nav aria-label="Personagens"></nav>
<section>
<div class="poses-select"><select aria-label="Personagem" data-who></select><select aria-label="Variação" data-variant></select></div>
<div class="poses-view"><canvas width="416" height="192"></canvas>
<div class="poses-viewbar"><button type="button" data-step aria-label="Pausar">Ⅱ</button><button type="button" data-prev aria-label="Quadro anterior">‹</button><span></span><button type="button" data-next aria-label="Próximo quadro">›</button><button type="button" data-speed>1×</button></div>
<div class="poses-progress"><i></i></div></div>
<footer><b></b><span></span></footer><div class="poses-list" aria-label="Movimentos"></div></section></div>`;
document.body.append(dialog);
const get=q=>dialog.querySelector(q),stage=get('canvas'),g=stage.getContext('2d'),list=get('.poses-list'),v=get('[data-variant]'),who=get('[data-who]'),nav=get('nav');
const button=(el,k,text,cb)=>{const b=document.createElement('button');b.type='button';b.dataset.pose=k;b.textContent=text;b.onclick=cb;el.append(b);return b};
let actor,id,key,age=0,prev=0,req,playing=true,rate=1,current=0,step=null;
function active(el,k){for(const b of el.children)if(b.matches('button'))b.setAttribute('aria-pressed',String(b.dataset.pose===k))}
function choose(k){
 key=k;age=0;step=null;current=0;window.RPSom?.combat?.restart();active(list,k);
 get('footer b').textContent=titles[k]||k;
 get('footer span').textContent=cards[actor]?.[k]||(/jump|wall|roll|slide/.test(k)?'Animação de demonstração':k.startsWith('attack')&&RPFull.enabled(actor)?'Ataque básico':'');
}
function showMoves(preferred){
 const anims=sets[id].anims;
 list.replaceChildren();
 for(const k of Object.keys(titles))if(anims[k])button(list,k,titles[k],()=>choose(k));
 choose(anims[preferred]?preferred:anims.attack?'attack':'idle');
 list.scrollTop=0
}
function select(a){
 if(!names[a])a='glad';
 actor=id=who.value=a;v.replaceChildren();active(nav,a);
 const opts=versions[a]||(sets[a+'_bare']?{[a]:'Com contorno',[a+'_bare']:'Sem contorno'}:{[a]:'Original'});
 for(const [u,label] of Object.entries(opts))v.add(new Option(label,u));
 v.disabled=v.options.length===1;
 showMoves(startKeys[a]||'attack');
 const entry=nav.querySelector('[data-pose="'+a+'"]');
 if(dialog.open)entry.scrollIntoView({block:'nearest',inline:'nearest'});
 list.scrollTop=0
}
function thumbs(){
 for(const a of order){
  const el=nav.querySelector('[data-pose="'+a+'"]'),u=sets[a],c=el.querySelector('canvas').getContext('2d');
  c.clearRect(0,0,50,48);RPFull.draw(c,a,'idle',0,25,44,Math.min(37/u.height,46/(u.width||42)),!!u.mirror);
 }
}
for(const a of order){
 const b=button(nav,a,names[a],()=>select(a));
 const cv=document.createElement('canvas');cv.width=50;cv.height=48;b.prepend(cv);b.title=names[a];
 who.add(new Option(names[a],a))
}
who.onchange=()=>select(who.value);
v.onchange=()=>{id=v.value;showMoves(key)};
function run(next){
 if(next&&step!==null){age=step/sets[id].anims[key].n*duration();step=null}
 playing=next;get('[data-step]').textContent=playing?'Ⅱ':'▶';get('[data-step]').setAttribute('aria-label',playing?'Pausar':'Reproduzir')
}
function frameOffset(d){run(false);const n=sets[id].anims[key].n;step=(n+(step??current)+d)%n}
get('[data-step]').onclick=()=>run(!playing);
get('[data-prev]').onclick=()=>frameOffset(-1);get('[data-next]').onclick=()=>frameOffset(1);
get('[data-speed]').onclick=()=>{rate=rate===1?.5:1;get('[data-speed]').textContent=rate===1?'1×':'0,5×'};
get('[data-back]').onclick=()=>dialog.close();
dialog.onclose=()=>cancelAnimationFrame(req);
dialog.addEventListener('keydown',e=>e.stopPropagation());
function duration(){
 if(actor.startsWith('w_wolf_')&&key==='jump')return .62;
 const hit=RPBestiary.rhythms[actor]?.[['attack','attack2','attack3','attack4'].indexOf(key)]?.[0];
 return hit||({throw:RPFull.throwTime,special:.38,hiteffect:.22,strongattack:.89,transformation:.6,appear:.72,transition:.28})[key]||sets[id].anims[key].n/({idle:7,idlehuman:7,walk:10,buffsword:18,run:12,attack:16}[key]||13)
}
function paint(t){
 if(!dialog.open)return;
 if(playing)age+=Math.max(0,Math.min(.08,(t-prev)/1000))*rate;prev=t;
 const u=sets[id],a=u.anims[key],dur=duration(),t0=age%(dur+(['idle','idle2','idlehuman','walk','run','move','flying','axe','projectile','projectilediagonal'].includes(key)?0:.42));
 const f=current=step??(key==='throw'&&t0<dur?RPFull.state({id:'viking',fullMotion:{k:'throw',start:0,dur}},t0).f:Math.min(a.n-1,Math.floor(t0/dur*a.n)));window.RPSom?.combat?.pose(actor,key,f,a.n,playing,Math.round((age-t0)/(dur+(['idle','idle2','idlehuman','walk','run','move','flying','axe','projectile','projectilediagonal'].includes(key)?0:.42))));
 const part=['dust','axe','hiteffect','arrow','projectile','projectilediagonal'].includes(key);
 const eye=(actor==='w_eye'||actor==='w_watcher')&&key==='attack';
 const x=key==='throw'?110:eye?120:208;
 g.clearRect(0,0,416,192);g.imageSmoothingEnabled=false;
 g.fillStyle='#07121ac7';g.beginPath();g.ellipse(x,159,part?35:55,8,0,0,Math.PI*2);g.fill();
 if(part){
  const z=key==='arrow'?3:Math.min(4,360/a.w,172/a.h);
  g.drawImage(imgs[id][key],a.w*f,0,a.w,a.h,Math.round(x-a.w*z/2),Math.round(95-a.h*z/2),a.w*z,a.h*z)
 }else{
  const zoom=actor.startsWith('w_wolf_')?1.56:actor==='w_cerberus'?1.48:Math.min(113/u.height,153/u.foot,207/Math.max(u.ax,u.w-u.ax),31/Math.max(1,a.h-u.foot));
  if(actor==='w_watcher')g.filter='hue-rotate(72deg)';RPFull.draw(g,id,key,f,x,159,zoom,!!u.mirror);g.filter='none'
 }
 if(key==='throw'&&f>=4&&f<10){
  const flight=step===null?t0-RPFull.release:(f-3.5)*.74/6,r=flight<.42?flight/.42:1-(flight-.42)/.32;
  RPFull.axe(g,x+46+187*r,110-12*Math.sin(r*Math.PI),1,flight,2.4)
 }
 if(eye&&f>=4){
  const elapsed=(step===null?t0:(f+.5)*dur/a.n)-4.23*dur/a.n;
  const shot={spriteId:actor,x:x+25,y:134,to:{x:340,y:126}},r=elapsed/.32;
  if(r>=0&&r<1)RPBestiary.projectile(g,{...shot,key:'orb'},shot.x+(340-shot.x)*r,134-8*r,0,r);
  if(elapsed>=.32&&elapsed<.54)RPBestiary.projectile(g,{...shot,key:'impact'},340,126,0,(elapsed-.32)/.22)
 }
 get('.poses-viewbar span').textContent='Quadro '+(f+1)+' / '+a.n;
 get('.poses-progress i').style.width=(f+1)/a.n*100+'%';
 req=requestAnimationFrame(paint)
}
if(location.hash==='#novos'||new URLSearchParams(location.search).get('galeria')==='novos'){
 const showNew=()=>{if(ready&&window.RPPoses)window.RPPoses.open(featured[0]);else requestAnimationFrame(showNew)};
 requestAnimationFrame(showNew)
}
window.RPPoses={open(a,look){
 if(dialog.open)return;
 thumbs();dialog.showModal();select(a);if(a==='mage'&&look==='skel'){v.value=look;v.onchange()}run(true);rate=1;get('[data-speed]').textContent='1×';prev=performance.now();paint(prev)
}};
})();
