
(()=>{'use strict';
function init(){
 const card=document.getElementById('card');
 if(!card||document.getElementById('rpControlsToggle'))return;
 const btn=document.createElement('button');btn.type='button';btn.id='rpControlsToggle';
 const label=document.createElement('span');label.textContent='Controles';
 const arrow=document.createElement('span');arrow.className='rp-toggle-arrow';arrow.setAttribute('aria-hidden','true');
 btn.append(label,arrow);card.prepend(btn);
 let collapsed=false;
 function render(){
  card.classList.toggle('rp-controls-collapsed',collapsed);
  btn.setAttribute('aria-expanded',String(!collapsed));
  btn.setAttribute('aria-label',collapsed?'Expandir painel de controles':'Recolher painel de controles');
  btn.title=collapsed?'Expandir painel':'Recolher painel';
  arrow.textContent=collapsed?'\u25be':'\u25b4';
 }
 btn.addEventListener('click',e=>{e.stopPropagation();collapsed=!collapsed;render();});
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();