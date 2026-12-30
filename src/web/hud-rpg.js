// No computador o retrato tem sua própria posição. XP, habilidades e consumíveis
// formam uma barra móvel. No toque os mesmos controles voltam ao desenho radial.
(()=>{
'use strict';
const by=id=>document.getElementById(id),body=document.body;
const P=()=>{try{return p}catch{return null}},pronto=()=>{try{return !!ready}catch{return false}};
const SAVE='rp-consumiveis-v1';
const OPCOES=['pocoes','pocao-de-vida-media','pocao-de-vida-grande','pocao-de-mana','pocao-de-mana-media','pocao-de-mana-grande','antidoto-verde'];
// 'auto-vida' e 'auto-mana' mostram e bebem a melhor poção que o herói tem e pode usar, a mesma do auto farm em "Auto".
const AUTO=['auto-vida','auto-mana'];
let slots=AUTO.slice();
try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(Array.isArray(s)&&s.length===2&&s.every(v=>OPCOES.includes(v)||AUTO.includes(v)))slots=s}catch{}
const tipoDe=id=>AUTO.includes(id)?id.slice(5):POCOES.vida.includes(id)?'vida':POCOES.mana.includes(id)?'mana':null;
const arm=()=>{try{return Armory}catch{return null}};
const item=id=>arm()?.book?.get(id==='pocoes'?'pocao-de-vida':id);
const nome=id=>id==='pocoes'?'Poção de vida pequena':item(id)?.name||id;
const texto=id=>{if(id==='pocoes')return RPPocao.texto(id)+'.';const v=item(id)?.values||{},lv=item(id)?.level>1?' Nível '+item(id).level+'.':'';return v.refill?'Recupera '+v.refill+' de mana.'+lv:v.heal?RPPocao.texto(id)+'.'+lv:'Protege contra veneno por 12 s.'};
const quantos=id=>{if(!P())return 0;if(id==='pocoes')return p.pots||0;const bag=window.rupteryaRPG?.bag?.()||[];return bag.filter(v=>v===id).length};
// O que está no espaço agora: a poção escolhida ou, se ela acabou, outra do mesmo tipo que o herói tenha.
function atual(n){const id=slots[n],t=tipoDe(id);if(!t||!AUTO.includes(id)&&quantos(id)>0)return id;return P()&&escolhePocao(t)||(AUTO.includes(id)?POCOES[t][0]:id)}
const doTipo=t=>{const n=slots.findIndex(v=>tipoDe(v)===t);return n<0?(t==='mana'?1:0):n};
// Põe a poção no espaço n (ou, sem n, no espaço do tipo dela) e devolve o aviso para a tela.
function por(id,n){
 if(id==='pocao-de-vida')id='pocoes';if(!OPCOES.includes(id)&&!AUTO.includes(id))return 'Este espaço é só para poções.';
 const lv=AUTO.includes(id)?1:id==='pocoes'?1:item(id)?.level||1;if(P()&&lv>p.level)return nome(id)+' só a partir do nível '+lv+'.';
 n??=tipoDe(id)?doTipo(tipoDe(id)):1;if(slots[1-n]===id)slots[1-n]=slots[n];slots[n]=id;
 try{localStorage.setItem(SAVE,JSON.stringify(slots))}catch{}
 lista.hidden=true;desenhado='';tick();return nome(atual(n))+' na tecla '+rot(n)+' · '+quantos(atual(n))+' na mochila'
}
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
  const o=document.createElement('button');o.type='button';o.setAttribute('role','menuitem');o.className=atual(n)===id?'on':'';
  const a=document.createElement('span');a.className='rp-cons-art';a.append(desenho(id));
  const nm=document.createElement('b');nm.textContent=nome(id);const ds=document.createElement('em');ds.textContent=texto(id)+' · '+quantos(id)+' na mochila';
  const w=document.createElement('span');w.append(nm,ds);o.append(a,w);
  if(P()&&id!=='pocoes'&&(item(id).level||1)>p.level){o.disabled=true;ds.textContent='Nível '+item(id).level}
  o.onclick=()=>por(id,n);
  lista.append(o)
 }
 lista.hidden=false;const r=ancora.getBoundingClientRect();
 lista.style.left=Math.max(8,Math.min(innerWidth-lista.offsetWidth-8,r.left+r.width/2-lista.offsetWidth/2))+'px';lista.style.top=Math.max(8,r.top-lista.offsetHeight-10)+'px'
}
document.addEventListener('pointerdown',e=>{if(!lista.hidden&&!e.target.closest('#rp-cons-menu,.rp-cons-troca'))lista.hidden=true},true);

let ocupado=false;
function aviso(t,c='#d9cfb4'){if(P()&&typeof float==='function')float(p.x,p.y-48,t,c)}
const curando=id=>{const m=RPPocao.espera(id);if(m)aviso(m.replace(/\.$/,''));return !!m};
async function usar(n){
 if(!P()||!pronto()||p.dead||ocupado)return;if(window.RPVarkhun?.active())return aviso('Sem poção aqui');const id=atual(n);
 if(id==='pocoes'){if(p.pots<=0)return aviso('Sem poções');if(p.hp>=p.maxhp)return aviso('Vida cheia');if(curando(id))return;potion('pocoes');updateUI();return}
 const bag=window.rupteryaRPG?.bag?.()||[],k=bag.indexOf(id);if(k<0)return aviso('Sem '+nome(id));
 const v=item(id)?.values||{};
 if(v.heal||v.refill){
  if(v.heal&&p.hp>=p.maxhp)return aviso('Vida cheia');if(v.heal&&curando(id))return;if(v.refill&&p.mp>=p.maxmp)return aviso('Mana cheia');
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
 const k=e.key?.toLowerCase();let n=-1;
 // As teclas escolhidas pelo jogador chegam aqui como 1 e 2 (teclas.js faz a troca).
 if(k==='1')n=0;else if(k==='2')n=1;
 if(n<0)return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)usar(n)
},true);

const acts=document.createElement('div');acts.className='rp-hud-acoes';
function layout(){
 const player=document.querySelector('.rp-player'),skills=by('skills');if(!player||!skills)return;
 const desk=body.classList.contains('rp-moba')&&!body.classList.contains('rp-touch');
 body.classList.toggle('rp-hud-pc',desk);
 if(desk&&skills.parentElement!==acts){
  skills.style.zoom=skills.style.translate='';
  acts.append(player.querySelector('.xp'),player.querySelector('.xp-label'),skills,box);
  player.after(acts)
 }else if(!desk&&skills.parentElement===acts){
  player.append(acts.querySelector('.xp'),acts.querySelector('.xp-label'));
  acts.replaceWith(skills);lista.hidden=true
 }
 if(!desk&&box.parentElement!==skills)skills.append(box)
 if(!player.querySelector('.rp-lvl')){const a=player.querySelector('.rp-avatar');if(a){const l=document.createElement('b');l.className='rp-lvl';a.append(l)}}
}
// Poção acabando: avisa quando sobram 5 e quando acabam, para ninguém descobrir na hora do aperto. Em casa (venda, depot) não.
const restava={};let confereEm=0;
function acabando(){
 const agora=performance.now();if(agora<confereEm||!pronto()||typeof Frontier==='undefined')return;confereEm=agora+700;
 for(const t of ['vida','mana']){
  const n=POCOES[t].reduce((s,id)=>s+(podePocao(id)?quantos(id):0),0),k=p.id+t,a=restava[k];restava[k]=n;
  if(a===undefined||n>=a||p.dead||Frontier.town(p)||n&&(a<=5||n>5))continue;
  const m=n?'Poções de '+t+' acabando: restam '+n:'Acabaram as poções de '+t;notify(m);log(m+'.','bad')
 }
}
let desenhado='';
function tick(){
 layout();if(!P())return;acabando();
 const lv=player=>player?.querySelector('.rp-lvl');const l=lv(document.querySelector('.rp-player'));if(l)l.textContent=p.level;
 const agora=[atual(0),atual(1)],marca=agora.join('|')+'|'+p.id+'|'+RPPocao.texto('pocoes');
 if(marca!==desenhado){desenhado=marca;botoes.forEach((b,n)=>{const id=agora[n];b.querySelector('.rp-cons-art').replaceChildren(desenho(id));b.setAttribute('aria-label',nome(id)+'. '+texto(id)+' Arraste uma poção para cá, ou use o botão direito ou ▾ para trocar.');b.title=nome(id)+' — '+texto(id)})}
 botoes.forEach((b,n)=>{
  const id=agora[n],q=quantos(id);b.querySelector('.rp-cons-n').textContent=q;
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
// O auto farm põe na barra a poção que ele bebe: a do tamanho escolhido no Farm manager ou, em "Auto", a melhor que houver.
const doBot=t=>por(window.RPFarm?.pocao(t)||'auto-'+t);
window.RPConsumiveis={slots:()=>slots.slice(),agora:()=>[atual(0),atual(1)],usar,por,doBot,cabe:id=>OPCOES.includes(id)||id==='pocao-de-vida'};
})();
