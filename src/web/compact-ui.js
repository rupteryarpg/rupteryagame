(()=>{
'use strict';
const $=id=>document.getElementById(id);
const modes=['both','wasd','click'],names={both:'Ambos',wasd:'WASD',click:'Clique'};
let saved='both';try{saved=localStorage.getItem('rp-move-mode')||'both'}catch{}
window.rpMoveMode=modes.includes(saved)?saved:'both';
const top=document.querySelector('.topright');
const movement=document.createElement('button');movement.type='button';movement.id='rp-move-settings';movement.setAttribute('aria-label','Alternar estilo de movimentação');top?.append(movement);
function drawMovement(){movement.textContent='Mov: '+names[window.rpMoveMode];movement.title='Modo '+names[window.rpMoveMode]+' — clique para alternar: Ambos, WASD, Clique. Q/E/R continuam ativos.';movement.setAttribute('aria-label',movement.title)}
movement.onclick=()=>{window.rpMoveMode=modes[(modes.indexOf(window.rpMoveMode)+1)%modes.length];try{localStorage.setItem('rp-move-mode',window.rpMoveMode)}catch{}for(const key of moveKeys)keys[key]=false;pendingDir=null;path=[];walkGoal=null;clickMark=null;drawMovement();};
drawMovement();
const inv=$('rp-inv'),bag=$('rp-bag'),art=$('rp-inv-art'),stats=$('rp-rpg-summary'),hint=$('rp-inv-hint');
if(inv&&bag&&art){
 const tabs=document.createElement('nav');tabs.id='rp-inv-tabs';tabs.setAttribute('aria-label','Abas do inventário');
 const defs=[['equip','Set'],['bag','Mochila'],['both','Ambos'],['stats','Atrib.']];
 const btns={};
 const close=document.createElement('button');close.id='rp-panel-close';close.type='button';close.textContent='×';close.title='Fechar inventário';close.setAttribute('aria-label','Fechar inventário');close.onclick=()=>{if(!inv.hidden)$('rp-inv-toggle')?.click()};
 for(const [key,label] of defs){if(key==='stats'&&!stats)continue;const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.pane=key;b.onclick=()=>setPane(key);tabs.append(b);btns[key]=b}
 tabs.append(close);inv.prepend(tabs);
 const layout=document.createElement('div');layout.id='rp-inv-layout';inv.insertBefore(layout,art);layout.append(art);if(stats)layout.append(stats);layout.append(bag);if(hint)inv.append(hint);
 let pane='equip';
 function setPane(next){if(next==='stats'&&!stats)next='equip';pane=next;inv.dataset.pane=next;inv.classList.remove('collapsed');const open=next==='bag'||next==='both';if(bag.hidden===open)bag.hidden=!open;if(stats&&next==='stats')stats.open=true;for(const [k,b] of Object.entries(btns)){b.classList.toggle('active',k===next);b.setAttribute('aria-pressed',String(k===next))}if(hint)hint.hidden=true;}
 const compact=()=>document.body.classList.contains('rp-touch')&&innerWidth<480;
 new MutationObserver(()=>{if(!inv.hidden)setPane(compact()?'equip':'both')}).observe(inv,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(()=>{if(inv.hidden)return;const shouldOpen=pane==='bag'||pane==='both';if(bag.hidden&&shouldOpen)setPane('equip');else if(!bag.hidden&&!shouldOpen)setPane(compact()?'bag':'both')}).observe(bag,{attributes:true,attributeFilter:['hidden']});
 setPane('equip');
 const grid=$('rp-bag-grid'),head=$('rp-bag-head');
 if(grid&&head){const count=document.createElement('small');count.id='rp-bag-count';head.insertBefore(count,head.querySelector('button'));
 const refresh=()=>{const used=window.rupteryaRPG?.bag()?.length||0;const cap=Math.max(0,grid.children.length-1);const value=used+'/'+cap;if(count.textContent!==value)count.textContent=value};new MutationObserver(refresh).observe(grid,{childList:true});refresh();}
}
const hunt=$('rp-hunt'),body=$('rp-hunt-body');
if(hunt&&body){
 const header=$('rp-hunt-head');const label=header?.querySelector('b');if(label)label.textContent='HUNT';
 const detail=document.createElement('details');detail.id='rp-hunt-details';const summary=document.createElement('summary');summary.textContent='Mais detalhes';detail.append(summary);
 const keep=new Set(['tempo','xp','xph','raw','rawh','goldh','abates']);
 const nodes=[...body.children];const main=document.createElement('div');main.id='rp-hunt-quick';body.prepend(main);
 for(const el of nodes){const field=el.querySelector('[data-k]');if(field&&keep.has(field.dataset.k))main.append(el);else detail.append(el);}
 body.append(detail);
 const labels={tempo:'Tempo',xp:'XP ganha',xph:'XP/h',raw:'XP RAW',rawh:'RAW/h',goldh:'Gold/h',abates:'Abates'};
 for(const el of main.querySelectorAll('.rw')){const k=el.querySelector('[data-k]')?.dataset.k;if(labels[k])el.querySelector('span').textContent=labels[k]}
 new MutationObserver(()=>{if(hunt.hidden)detail.open=false;}).observe(hunt,{attributes:true,attributeFilter:['hidden']});
}
})();