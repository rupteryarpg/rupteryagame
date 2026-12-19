// HUD de RPG numa peça só (computador): retrato com nível, vida, mana, XP, habilidades e dois espaços de consumível,
// no jeito do League of Legends. O 1º espaço usa D quando o movimento é por clique (no WASD o D anda, então vale o 1);
// o 2º usa F. A habilidade que ficava no F passou para o G. O H continua bebendo a poção de cura.
(()=>{
'use strict';
const by=id=>document.getElementById(id),body=document.body;
const P=()=>{try{return p}catch{return null}},pronto=()=>{try{return !!ready}catch{return false}};
const SAVE='rp-consumiveis-v1';
const OPCOES=['pocoes','pocao-de-vida-media','pocao-de-vida-grande','pocao-de-mana','pocao-de-mana-media','pocao-de-mana-grande','antidoto-verde'];
let slots=['pocoes','pocao-de-mana'];
try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(Array.isArray(s)&&s.length===2&&s.every(v=>OPCOES.includes(v)))slots=s}catch{}
const arm=()=>{try{return Armory}catch{return null}};
const item=id=>arm()?.book?.get(id==='pocoes'?'pocao-de-vida':id);
const nome=id=>id==='pocoes'?'Poção de vida pequena':item(id)?.name||id;
const texto=id=>{if(id==='pocoes')return 'Cura até 65 de vida.';const v=item(id)?.values||{},lv=item(id)?.level>1?' Nível '+item(id).level+'.':'';return v.refill?'Recupera '+v.refill+' de mana.'+lv:v.heal?'Recupera '+v.heal+' de vida.'+lv:'Protege contra veneno por 12 s.'};
const quantos=id=>{if(!P())return 0;if(id==='pocoes')return p.pots||0;const bag=window.rupteryaRPG?.bag?.()||[];return bag.filter(v=>v===id).length};
function desenho(id){
 if(arm()?.icon&&item(id)){const i=arm().icon(item(id));i.classList.add('rp-cons-icon');return i}
 let c=null;try{c=RPCombat.glyph(P()?.id,'h')}catch{}if(c){c.classList.add('rp-cons-icon');return c}
 const s=document.createElement('span');s.className='rp-cons-icon';s.textContent='✚';return s
}

// Espaços de consumível.
const box=document.createElement('div');box.id='rp-consumiveis';box.setAttribute('aria-label','Consumíveis');
const botoes=[0,1].map(n=>{
 const b=document.createElement('button');b.type='button';b.className='skill rp-cons';b.dataset.slot=n;
 b.innerHTML='<span class="key"></span><span class="rp-cons-art"></span><b class="rp-cons-n"></b><span class="rp-cons-troca" title="Trocar item" aria-label="Trocar item">▾</span>';
 b.onclick=e=>{if(e.target.closest('.rp-cons-troca'))return menu(n,b);usar(n)};
 b.oncontextmenu=e=>{e.preventDefault();menu(n,b)};
 box.append(b);return b
});
const lista=document.createElement('div');lista.id='rp-cons-menu';lista.hidden=true;lista.setAttribute('role','menu');document.body.append(lista);
function menu(n,ancora){
 if(!lista.hidden&&lista.dataset.slot===String(n)){lista.hidden=true;return}
 lista.dataset.slot=n;lista.replaceChildren();
 const t=document.createElement('small');t.textContent='Espaço '+rot(n)+' · escolha o consumível';lista.append(t);
 for(const id of OPCOES){
  if(!item(id))continue;
  const o=document.createElement('button');o.type='button';o.setAttribute('role','menuitem');o.className=slots[n]===id?'on':'';
  const a=document.createElement('span');a.className='rp-cons-art';a.append(desenho(id));
  const nm=document.createElement('b');nm.textContent=nome(id);const ds=document.createElement('em');ds.textContent=texto(id)+' · '+quantos(id)+' na mochila';
  const w=document.createElement('span');w.append(nm,ds);o.append(a,w);
  o.onclick=()=>{slots[n]=id;if(slots[1-n]===id)slots[1-n]=OPCOES.find(v=>v!==id&&item(v))||'pocoes';try{localStorage.setItem(SAVE,JSON.stringify(slots))}catch{}lista.hidden=true;desenhado='';tick()};
  lista.append(o)
 }
 lista.hidden=false;const r=ancora.getBoundingClientRect();
 lista.style.left=Math.max(8,Math.min(innerWidth-lista.offsetWidth-8,r.left+r.width/2-lista.offsetWidth/2))+'px';lista.style.top=Math.max(8,r.top-lista.offsetHeight-10)+'px'
}
document.addEventListener('pointerdown',e=>{if(!lista.hidden&&!e.target.closest('#rp-cons-menu,.rp-cons-troca'))lista.hidden=true},true);

let ocupado=false;
function aviso(t,c='#d9cfb4'){if(P()&&typeof float==='function')float(p.x,p.y-48,t,c)}
async function usar(n){
 if(!P()||!pronto()||p.dead||ocupado)return;const id=slots[n];
 if(id==='pocoes'){if(p.pots<=0)return aviso('Sem poções');if(p.hp>=p.maxhp)return aviso('Vida cheia');potion('pocoes');updateUI();return}
 const bag=window.rupteryaRPG?.bag?.()||[],k=bag.indexOf(id);if(k<0)return aviso('Sem '+nome(id));
 const v=item(id)?.values||{};
 if(v.heal||v.refill){
  if(v.heal&&p.hp>=p.maxhp)return aviso('Vida cheia');if(v.refill&&p.mp>=p.maxmp)return aviso('Mana cheia');
  if((item(id).level||1)>p.level)return aviso('Nível '+item(id).level);
  bolsaPocao(id);return
 }
 ocupado=true;try{let m=window.rupteryaRPG.change('use',k);if(m?.then)m=await m;if(m&&!/usada/.test(m))aviso(m.replace(/\.$/,''));}finally{ocupado=false;updateUI()}
}
const rot=n=>window.RPTeclas?RPTeclas.rotulo(n?'cons2':'cons1'):(n?'2':'1');
const livre=e=>!(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]'));
window.addEventListener('keydown',e=>{
 if(!livre(e)||!P()||!pronto())return;
 let flag=false;try{flag=paused||mapOpen}catch{}if(flag)return;
 const k=e.key.toLowerCase();let n=-1;
 // As teclas escolhidas pelo jogador chegam aqui como 1 e 2 (teclas.js faz a troca).
 if(k==='1')n=0;else if(k==='2')n=1;
 if(n<0)return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)usar(n)
},true);

// Peça única: o painel do jogador recebe a fileira de habilidades e os consumíveis.
const acts=document.createElement('div');acts.className='rp-hud-acoes';
function layout(){
 const player=document.querySelector('.rp-player'),skills=by('skills'),hud=document.querySelector('.hud');if(!player||!skills||!hud)return;
 const desk=body.classList.contains('rp-moba')&&!body.classList.contains('rp-touch');
 body.classList.toggle('rp-hud-uma',desk);
 if(desk&&skills.parentElement!==acts){acts.append(skills,box);const line=player.querySelector('.player-line');line?line.after(acts):player.append(acts)}
 else if(!desk&&skills.parentElement===acts){hud.insertBefore(skills,hud.querySelector('.coins'));acts.remove()}
 // No celular os dois espaços de poção ficam junto dos botões de habilidade (moba.css posiciona).
 if(!desk&&box.parentElement!==skills)skills.append(box)
 if(!player.querySelector('.rp-lvl')){const a=player.querySelector('.rp-avatar');if(a){const l=document.createElement('b');l.className='rp-lvl';a.append(l)}}
}
let desenhado='';
function tick(){
 layout();if(!P())return;
 const lv=player=>player?.querySelector('.rp-lvl');const l=lv(document.querySelector('.rp-player'));if(l)l.textContent=p.level;
 const marca=slots.join('|')+'|'+p.id;
 if(marca!==desenhado){desenhado=marca;botoes.forEach((b,n)=>{const id=slots[n];b.querySelector('.rp-cons-art').replaceChildren(desenho(id));b.setAttribute('aria-label',nome(id)+'. '+texto(id)+' Botão direito ou ▾ troca o item.');b.title=nome(id)+' — '+texto(id)})}
 botoes.forEach((b,n)=>{
  const id=slots[n],q=quantos(id);b.querySelector('.rp-cons-n').textContent=q;
  b.querySelector('.key').textContent=rot(n);
  b.classList.toggle('rp-vazio',q<=0);b.setAttribute('aria-disabled',String(q<=0||p.dead))
 });
 // Rótulos das habilidades seguem as teclas escolhidas.
 if(window.RPTeclas)for(const [sk,id] of [['sk-q','q'],['sk-e','e'],['sk-r','r'],['sk-f','f'],['sk-h','h'],['sk-space','atk']]){
  const k=by(sk)?.querySelector('.key');if(!k)continue;
  const t=id==='atk'&&RPTeclas.tecla('atk')===' '?'ATK':RPTeclas.rotulo(id);
  if(k.textContent!==t)k.textContent=t;
 }
}
window.addEventListener('rp-teclas',()=>{desenhado='';tick()});
const build=createSkills,ui=updateUI;
createSkills=function(){build();desenhado='';tick()};
updateUI=function(){ui();tick()};
new MutationObserver(()=>layout()).observe(body,{attributes:true,attributeFilter:['class']});
if(P()&&pronto())tick();else layout();
// Faixa de tijolo do jogo para a borda de cima da HUD (mesmo tijolo das placas), escurecida e com uma linha de luz.
function tijolo(){
 let t=null;try{t=ruinsArt.tiles}catch{}
 if(!t?.complete||!t.naturalWidth)return setTimeout(tijolo,500);
 const c=document.createElement('canvas');c.width=128;c.height=12;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 g.drawImage(t,0,352,128,12,0,0,128,12);g.globalCompositeOperation='multiply';g.fillStyle='#8a7a64';g.fillRect(0,0,128,12);
 g.globalCompositeOperation='source-over';g.fillStyle='#e9dfae55';g.fillRect(0,0,128,1);
 body.style.setProperty('--rp-tijolo','url('+c.toDataURL()+')')
}
tijolo();
window.RPConsumiveis={slots:()=>slots.slice(),usar};
})();
