
(()=>{'use strict';
const $=id=>document.getElementById(id);
function init(){
 const card=$('card'),topo=$('topo'),portrait=$('retrato'),info=$('info'),name=$('nome'),habs=$('habs');
 if(!card||!topo||!portrait||!info||!name||!habs||$('rpCombatHud'))return;
 const marker=document.createComment('rp-habs-original-position');habs.before(marker);
 const hud=document.createElement('section');hud.id='rpCombatHud';hud.setAttribute('aria-label','Interface de combate');hud.hidden=true;
 const face=document.createElement('div');face.className='rp-hud-portrait';hud.append(face);document.body.append(hud);
 let mounted=false;
 function mount(){
  if(mounted)return;face.append(portrait,name);hud.append(info);info.prepend(habs);mounted=true;
 }
 function restore(){
  if(!mounted)return;topo.append(portrait,info);info.prepend(name);marker.after(habs);mounted=false;
 }
 function titles(){for(const b of habs.querySelectorAll('button.hab')){if(!b.title){const n=b.getAttribute('aria-label')||b.querySelector('.n')?.textContent;if(n)b.title=n;}}}
 function sync(){
  if(document.body.classList.contains('toque')){restore();hud.hidden=true;return;}
  mount();const lobby=$('rpLobby');const inLobby=lobby&&!lobby.hidden&&getComputedStyle(lobby).display!=='none';
  hud.hidden=!!(inLobby||card.hidden||getComputedStyle(card).display==='none'||getComputedStyle(card).visibility==='hidden'||habs.hidden);titles();
 }
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(sync).observe(card,{attributes:true,attributeFilter:['hidden','class','style']});
 new MutationObserver(titles).observe(habs,{childList:true});
 let lobbyObserved=null;
 const watchLobby=()=>{const lobby=$('rpLobby');if(lobby&&lobby!==lobbyObserved){lobbyObserved=lobby;new MutationObserver(sync).observe(lobby,{attributes:true,attributeFilter:['hidden','style','class']});}sync();};
 new MutationObserver(watchLobby).observe(document.body,{childList:true});
 window.addEventListener('resize',sync,{passive:true});watchLobby();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();