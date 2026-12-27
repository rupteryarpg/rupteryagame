(()=>{
'use strict';
const {custom,book}=RPCombat,by=id=>document.getElementById(id);
const hue={glad:'#ffc15a',cent:'#a4ddff',arch:'#8df294',sam:'#98e7ff',dwarf:'#ff995b',mage:'#c49fff',pyro:'#ff7040',viking:'#ffd56c',clerig:'#ffe27a',monk:'#8fe3ff'};
const names={glad:'Espada',cent:'Espada e escudo',arch:'Disparo',viking:'Machado',dwarf:'Machado duplo',sam:'Katana',mage:'Míssil arcano',pyro:'Brasa',clerig:'Centelha sagrada',monk:'Golpe de cajado'};
function entry(c,k){
 if(k==='space'&&c.id==='dwarf')return {name:'Machado duplo',text:'O fio largo acerta o alvo e os inimigos nas duas casas adjacentes à frente.',bonus:'100% no alvo · 60% nas laterais · 1 SQM',cd:0,cost:0};
 if(k==='space')return {name:names[c.id]||'Ataque básico',text:'Ataque básico. Selecione um alvo para persegui-lo e atacar automaticamente.',bonus:'Alcance de '+rangeSQM(c)+' SQM · '+(1/c.rate).toFixed(2).replace('.',',')+' ataques/s',cost:0,cd:0};
 if(k==='h')return {name:'Poção de vida',text:'Bebe uma poção de vida. Compre com o Alquimista, na cidade.',bonus:RPPocao.texto('pocoes')+'.',cost:0,cd:0};
 return book[c.id]?.[k]
}
function keycap(k){return k==='space'?'ATK':k.toUpperCase()}
function info(s,k,id){
 const type=id==='monk'&&k==='e'?'Passiva':k==='f'?(id==='viking'?'Passiva':'Ultimate'):k==='space'?'Espaço':k==='h'?'Consumível':'Habilidade';
 const gasto=s.cost&&k!=='space'&&k!=='h'&&typeof p!=='undefined'&&p?.id===id&&window.custoMana?custoMana(k,s.cost):s.cost;
 return [type,gasto?gasto+' mana':'',s.cd?s.cd.toLocaleString('pt-BR')+' s de recarga':''].filter(Boolean).join('   ·   ')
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
 const arte=window.RPArte?.tecla(id,k)||window.RPArte?.icone(type);if(arte){arte.className='rp-glyph';return arte}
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
// Lê o resumo da habilidade ("195% de dano físico · 1 SQM") e devolve cartões com números de verdade, calculados com o
// ataque e a vida do herói: o seu herói em uso (nível, itens e grau) ou, no Lobby, a classe no nível 1.
function fichas(s,k,c){
 const meu=typeof p!=='undefined'&&p?.id===c.id;
 const bruto=meu&&typeof baseDamage==='function'?baseDamage():c.dmg,atk=Math.max(1,paraCima(bruto)),vida=meu?p.maxhp:c.hp;
 const n=x=>Number(String(x).replace(',','.')),f=x=>Number(x).toLocaleString('pt-BR',{maximumFractionDigits:1});
 const dano=pct=>Math.max(1,paraCima(bruto*n(pct)/100)),vz=pct=>pct+'% do seu ataque';
 const sqm=v=>f(n(v))+(n(v)===1?' SQM':' SQMs'),out=[],add=(tipo,rotulo,valor,nota='')=>out.push({tipo,rotulo,valor:String(valor),nota});
 if(k==='space'&&c.id!=='dwarf')add('dano','Dano',atk,'por golpe');
 for(const seg of String(s.bonus||'').split(/\s+·\s+/).map(x=>x.trim().replace(/\.$/,'')).filter(Boolean)){
  let m;
  if(m=seg.match(/^(\d+) × (\d+)% de dano( crítico)?$/i)){const d=dano(m[2]);add('dano','Dano',m[1]+' × '+d,(m[3]?'crítico · ':'')+d*n(m[1])+' no total')}
  else if(m=seg.match(/^(\d+)% (?:de dano(?: físico)?|do poder mágico|do dano base)(?: (?:em|no) (.+))?$/i))add('dano','Dano',dano(m[1]),vz(m[1])+(m[2]?' · '+(m[2]==='alvo'?'no alvo':m[2]):''))
  else if(m=seg.match(/^(\d+)% de dano por segundo$/))add('dano','Dano por segundo',dano(m[1]),vz(m[1]))
  else if(m=seg.match(/^(\d+)% (?:de dano )?a cada ([\d,]+) s (?:no|em) (.+)$/))add('dano',m[3]==='chão'?'Dano no chão':'Dano no rastro',dano(m[1]),'a cada '+m[2]+' s')
  else if(m=seg.match(/^(\d+)% em até (\d+) vizinhos?$/))add('dano','Salta em '+m[2]+' vizinhos',dano(m[1]),'em cada um')
  else if(m=seg.match(/^flecha extra de (\d+)% no marcado$/))add('dano','Flecha extra',dano(m[1]),'no alvo marcado')
  else if(m=seg.match(/^queima (\d+)% por (\d+) vezes$/))add('dano','Queimadura',m[2]+' × '+dano(m[1]),dano(m[1])*n(m[2])+' no total')
  else if(m=seg.match(/^(\d+)% no alvo$/))add('dano','Dano no alvo',dano(m[1]),vz(m[1]))
  else if(m=seg.match(/^(\d+)% nas laterais$/))add('dano','Nas laterais',dano(m[1]),vz(m[1]))
  else if(m=seg.match(/^\+(\d+)% de dano nos ataques básicos$/))add('buff','Ataque básico','+'+m[1]+'%','de dano')
  else if(m=seg.match(/^\+(\d+)% de velocidade de ataque$/))add('buff','Vel. de ataque','+'+m[1]+'%')
  else if(m=seg.match(/^(\d+)% de roubo de vida$/))add('cura','Roubo de vida',m[1]+'%','do dano volta como vida')
  else if(m=seg.match(/^[Cc]ura (\d+)% da vida( máxima)?( por segundo)?(?: até (\d+) SQMs?)?$/)){const v=Math.max(1,paraCima(vida*n(m[1])/100));add('cura',m[3]?'Cura por segundo':'Cura',v+' de vida',m[1]+'% da sua vida'+(m[4]?' · aliados até '+m[4]+' SQMs':''))}
  else if(m=seg.match(/^Recupera até (\d+) de vida$/))add('cura','Cura',m[1]+' de vida')
  else if(m=seg.match(/^Recupera (\d+) de vida em (\d+) s$/))add('cura','Cura',m[1]+' de vida','em '+m[2]+' s')
  else if(m=seg.match(/^(?:até|alcance de) (\d+) SQMs?$/i))add('alcance','Alcance','até '+sqm(m[1]))
  else if(m=seg.match(/^(\d+) SQMs?$/))add('alcance','Alcance',sqm(m[1]),n(m[1])===1?'corpo a corpo':'')
  else if(m=seg.match(/^(?:salta até|salto de) (\d+) SQMs?$/))add('alcance','Salto',sqm(m[1]))
  else if(m=seg.match(/^raio de (\d+) SQMs?$/))add('area','Área',sqm(m[1]),'de raio')
  else if(m=seg.match(/^linha de (\d+) SQMs?$/))add('area','Área',sqm(m[1]),'em linha')
  else if(m=seg.match(/^leque de (\d+) SQMs?$/))add('area','Área',sqm(m[1]),'em leque')
  else if(/^SQMs adjacentes$/.test(seg))add('area','Área','casas em volta')
  else if(m=seg.match(/^atordoa por ([\d,]+) s$/i))add('controle','Atordoa',m[1]+' s','o monstro não anda nem ataca')
  else if(m=seg.match(/^lentidão por ([\d,]+) s$/i))add('controle','Lentidão',m[1]+' s')
  else if(m=seg.match(/^provoca(?:ção)? por ([\d,]+) s$/i))add('controle','Provoca',m[1]+' s','os monstros vêm em você')
  else if(m=seg.match(/^Puxa em até (\d+) SQMs por ([\d,]+) s$/))add('controle','Puxa','de até '+sqm(m[1]),'por '+m[2]+' s')
  else if(m=seg.match(/^[−-](\d+)% de dano(?: recebido)? por ([\d,]+) s$/))add('defesa','Defesa','−'+m[1]+'%','de dano recebido por '+m[2]+' s')
  else if(m=seg.match(/^proteção de (\d+)% por ([\d,]+) s$/))add('defesa','Defesa','−'+m[1]+'%','de dano recebido por '+m[2]+' s')
  else if(m=seg.match(/^dura ([\d,]+) s$/))add('tempo','Duração',m[1]+' s')
  else if(m=seg.match(/^([\d,]+) ataques\/s$/))add('buff','Velocidade',m[1]+' por s','ataques')
  else if(seg==='+15 p.p. de crítico')add('buff','Chance de crítico','+15 p.p.')
  else add('outro','',seg)
 }
 if(k!=='space'&&k!=='h'){
  const gasto=s.cost&&typeof p!=='undefined'&&p?.id===c.id&&window.custoMana?custoMana(k,s.cost):s.cost;
  if(gasto)add('custo','Mana',gasto);if(s.cd)add('recarga','Recarga',f(s.cd)+' s')
 }
 return out
}
function describe(out,c,k){
 const s=entry(c,k);if(!s)return;
 out.replaceChildren();out.style.setProperty('--art',hue[c.id]);
 const titulo=document.createElement('b');titulo.textContent=keycap(k)+'  ·  '+s.name;
 const texto=document.createElement('p');texto.textContent=s.text;
 const grade=document.createElement('div');grade.className='rp-fx-grade';
 for(const x of fichas(s,k,c)){
  const el=document.createElement('div');el.className='rp-fx rp-fx-'+x.tipo;
  for(const [cls,txt] of [['rp-fx-r',x.rotulo],['rp-fx-v',x.valor],['rp-fx-n',x.nota]])if(txt){const e=document.createElement('span');e.className=cls;e.textContent=txt;el.append(e)}
  grade.append(el)
 }
 // Tipo da habilidade e o nível em que ela libera.
 const G=window.RPGrau,nivel=G?.libera?.[k],tipo=document.createElement('small');
 tipo.textContent=[c.id==='monk'&&k==='e'?'Passiva':k==='f'?(c.id==='viking'?'Passiva':'Ultimate'):k==='space'?'Ataque básico':k==='h'?'Consumível':'Habilidade',nivel>1?'libera no nível '+nivel:''].filter(Boolean).join('  ·  ');
 out.append(titulo,texto,grade);
 if(k!=='q'||nivel>1||out.id!=='rp-skill-detail')out.append(tipo);
 // Grau da habilidade (pontos de habilidade): só no jogo, para o herói em uso.
 if(G&&G.libera[k]&&typeof p!=='undefined'&&p?.id===c.id){
  const g=G.grau(k),pt=G.pontos(),n=document.createElement('em');n.className='rp-grau-info';
  n.textContent='Grau '+g+'/10'+(g>1?' · +'+(g-1)*6+'% de '+G.efeito(c.id,k):'')+' · cada grau: +6% de '+G.efeito(c.id,k)+
   (p.level<G.libera[k]?' · liberada no nível '+G.libera[k]:pt>0&&g<10?' · '+pt+(pt>1?' pontos livres':' ponto livre')+': toque no + ou Ctrl+'+k.toUpperCase():'');
  out.append(n)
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
hud.addEventListener('pointerover',e=>{const b=btn(e);if(b&&e.pointerType!=='touch'&&!document.body.classList.contains('rp-touch')&&active!==b)show(b)});
hud.addEventListener('pointerout',e=>{if(active&&!active.contains(e.relatedTarget)&&!timer)hide()});
// No toque, a explicação só aparece ao segurar o botão (0,45 s); um toque normal só usa a habilidade.
hud.addEventListener('click',e=>{const b=btn(e);if(b&&!document.body.classList.contains('rp-touch'))show(b,true)},true);
let segura;hud.addEventListener('pointerdown',e=>{const b=btn(e);if(!b||e.pointerType!=='touch')return;clearTimeout(segura);segura=setTimeout(()=>show(b,true),450)});
for(const t of ['pointerup','pointercancel','pointerleave'])hud.addEventListener(t,()=>clearTimeout(segura));
hud.addEventListener('focusin',e=>{const b=btn(e);if(b&&b.matches(':focus-visible')&&!document.body.classList.contains('rp-touch'))show(b)});
hud.addEventListener('focusout',hide);
document.addEventListener('pointerdown',e=>{if(!btn(e))hide()},true);
window.addEventListener('resize',hide);
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')hide();
 if(e.key?.toLowerCase()!=='f'||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]')||!p||!custom(p.id)||!ready||paused||mapOpen)return;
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
   if(custom(p.id)&&(s.cost||p.id==='monk'&&k==='e')){
    const old=b.querySelector('.rp-glyph,.sam-icon,.symbol');
    if(old)old.replaceWith(glyph(p.id,k));else b.prepend(glyph(p.id,k));
    const nm=b.querySelector('.nm');if(nm)nm.textContent=s.name;
    if(!b.querySelector('.rp-mana-cost')){const mana=document.createElement('span');mana.className='rp-mana-cost';b.append(mana)}
   }
  }
  if(custom(p.id)&&(s.cost||p.id==='monk'&&k==='e')){
   const remain=Math.max(0,(p.cd[k]||0)-worldTime),gasto=s.cost?custoMana(k,s.cost):0,mana=b.querySelector('.rp-mana-cost');
   const passiva=p.id==='monk'&&k==='e',mostra=passiva?(p.level<5?'':p.duplaAte>worldTime?'×2':((window.RPWorld?.alvoPvp?.()?p.mongePvp:p.sequencia)||0)+'/3'):String(gasto)
   if(mana&&mana.textContent!==mostra)mana.textContent=mostra;
   b.style.setProperty('--rp-cool',s.cd?Math.min(1,remain/s.cd):0);b.classList.toggle('rp-no-mana',p.mp<gasto);b.classList.toggle('rp-cooling',remain>0);
   b.setAttribute('aria-disabled',String(passiva||p.dead||remain>0||p.mp<gasto));
   b.querySelector('.cool').textContent=remain>0?Math.ceil(remain):''
   // Grau e botão de subir (pontos de habilidade). O "+" não dispara a habilidade: para o clique antes do botão.
   const G=window.RPGrau;
   if(G&&G.libera[k]){
    const g=G.grau(k);let gb=b.querySelector('.rp-grau');if(!gb){gb=document.createElement('span');gb.className='rp-grau';b.append(gb)}
    const t=g>1?String(g):'';if(gb.textContent!==t)gb.textContent=t;
    let mais=b.querySelector('.rp-mais');const pode=G.pode(k);
    if(pode&&!mais){
     mais=document.createElement('span');mais.className='rp-mais';mais.textContent='+';mais.setAttribute('role','button');mais.setAttribute('aria-label','Subir o grau de '+s.name);mais.title='Subir o grau (Ctrl+'+k.toUpperCase()+')';
     for(const ev of ['pointerdown','mousedown','touchstart'])mais.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
     mais.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();G.aprender(k)});b.append(mais)
    }else if(!pode&&mais)mais.remove()
   }
  }
 }
}
const build=createSkills,ui=updateUI;
createSkills=function(){hide();build();sync()};
updateUI=function(){ui();sync()};
function lobby(c,k){
 const out=by('rp-skill-detail'),bar=by('rp-lobby-abilities');
 if(!out||!bar||!book[c.id])return;
 // A lista com os nomes das habilidades (moba.js → #rp-lobby-kit) acompanha a habilidade mostrada.
 for(const li of document.querySelectorAll('#rp-lobby-kit li')){
  li.classList.toggle('active',li.dataset.skill===k);
  li.firstElementChild.setAttribute('aria-pressed',String(li.dataset.skill===k));
 }
 let f=bar.querySelector('[data-skill="f"]');if(!f){
  f=document.createElement('button');f.className='rp-lobby-ability';f.type='button';f.dataset.skill='f';
  const cap=document.createElement('span');cap.textContent=c.id==='viking'?'Passiva':'F';f.append(glyph(c.id,'f'),cap);bar.insertBefore(f,bar.querySelector('[data-skill="h"]'))
 }
 for(const b of bar.children){
  const key=b.dataset.skill;
  if(!b.dataset.arts){
   b.dataset.arts='1';b.removeAttribute('title');
   b.setAttribute('aria-label',keycap(key)+' · '+entry(c,key).name);
   if(custom(c.id)&&book[c.id][key])b.querySelector('canvas')?.replaceWith(glyph(c.id,key));
   b.onpointerenter=e=>{if(e.pointerType!=='touch')lobby(c,key)};
   b.onclick=()=>lobby(c,key)
  }
  b.classList.toggle('active',key===k);b.setAttribute('aria-pressed',String(key===k))
 }
 describe(out,c,k)
}
RPCombat.glyph=glyph;RPCombat.lobby=lobby;RPCombat.sync=sync;
const oldCast=window.RPClassFX?.cast;
if(oldCast)window.RPClassFX.cast=function(k,o,...rest){if(o&&o!==p&&custom(o.id))return RPCombat.remote(k,o,rest[0]);return oldCast.call(this,k,o,...rest)};
// Ctrl+Q/E/R/F: sobe o grau da habilidade (como no LoL), sem usar a habilidade.
addEventListener('keydown',e=>{const k=e.key?.toLowerCase();if(!e.ctrlKey||e.altKey||e.metaKey||!['q','e','r','f'].includes(k)||!window.RPGrau||typeof p==='undefined'||!p)return;
 const alvo=e.target;if(alvo&&(alvo.tagName==='INPUT'||alvo.tagName==='TEXTAREA'||alvo.isContentEditable))return;
 e.preventDefault();e.stopImmediatePropagation();RPGrau.aprender(k)},true);
if(p&&ready)sync()
})();

// @include hud-rpg.js
// @include males.js
// @include interface-ui.js
// @include niveis.js
// @include parar.js
