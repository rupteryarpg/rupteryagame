// Magias liberadas por nível: Q no 1, E no 5, R no 15 e F no 20. O ataque básico vale sempre.
// O servidor recusa o uso antes do nível (servidor/niveis.sql). Aqui a tecla nem dispara, a HUD mostra
// o nível que falta em cima do botão e o jogador é avisado quando uma magia libera.
(()=>{
'use strict';
const NIVEL={q:1,e:5,r:15,f:20};
const precisa=k=>NIVEL[k]||1;
const trancada=k=>{try{return !!p&&p.level<precisa(k)}catch{return false}};
window.RPNivel={NIVEL,precisa,trancada};
let aviso=0;
const lancar=skill;
skill=function(k){
 if(trancada(k)){if(performance.now()>aviso){aviso=performance.now()+1500;log('Essa habilidade libera no nível '+precisa(k)+'.','bad')}return false}
 return lancar.apply(this,arguments)
};
const css=document.createElement('style');
css.textContent='.skill .rp-cadeado{position:absolute;inset:0;z-index:6;display:grid;place-items:center;border-radius:inherit;background:#0a0e0cd9;color:#ffd98a;font:700 10px/1.05 system-ui;font-style:normal;text-align:center;text-shadow:0 1px 0 #000;pointer-events:none}';
document.head.append(css);
let visto={heroi:null,nivel:0};
function marca(){
 if(typeof p==='undefined'||!p)return;
 for(const k in NIVEL){
  const b=document.getElementById('sk-'+k);if(!b)continue;
  const t=trancada(k);let c=b.querySelector('.rp-cadeado');
  if(t){if(!c){c=document.createElement('em');c.className='rp-cadeado';b.append(c)}const txt='Nv. '+precisa(k);if(c.textContent!==txt)c.textContent=txt}
  else if(c)c.remove();
  b.classList.toggle('rp-trancada',t)
 }
 if(visto.heroi===p&&p.level>visto.nivel)for(const k in NIVEL)if(visto.nivel<NIVEL[k]&&p.level>=NIVEL[k]){
  log('Nova habilidade liberada: '+k.toUpperCase()+' · '+(p.c?.[k]||''),'good');try{float(p.x,p.y-60,'Nova magia: '+k.toUpperCase(),'#ffd98a')}catch{}
 }
 visto={heroi:p,nivel:p.level}
}
const ui=updateUI;updateUI=function(){ui.apply(this,arguments);marca()};
})();
