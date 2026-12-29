// Teclas de atalho escolhidas pelo jogador.
// Entra no começo do primeiro bloco (armory.js) para ser o primeiro a ouvir o teclado:
// a tecla que o jogador escolheu vira, para o resto do jogo, a tecla original da ação.
(()=>{
'use strict';
const SAVE='rp-teclas-v1';
// id, nome, tecla que o jogo entende, tecla padrão
const ACOES=[
 ['atk','Ataque básico',' ',' '],
 ['q','Habilidade Q','q','q'],
 ['e','Habilidade E','e','e'],
 ['r','Habilidade R','r','r'],
 ['f','Habilidade especial','f','f'],
 ['cons1','Consumível 1','1','1'],
 ['cons2','Consumível 2','2','2'],
 ['h','Poção rápida','h','h'],
 ['tab','Próximo alvo','tab','tab'],
 ['j','Analisador','j','j'],
 ['i','Equipamentos','i','i'],
 ['m','Mapa','m','m'],
 ['t','Auto farm','t','t'],
 ['y','Estilo de hunt','y','y']
].map(([id,nome,base,padrao])=>({id,nome,base,padrao}));
const ANDAR=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
const PROIBIDAS=new Set(['escape','enter','shift','control','alt','meta','capslock','contextmenu','f5','f11','f12']);
let escolhas={};
try{escolhas=JSON.parse(localStorage.getItem(SAVE)||'{}')||{}}catch{escolhas={}}
const tecla=id=>{const a=ACOES.find(x=>x.id===id);return a?(escolhas[id]??a.padrao):''};
let porTecla=new Map(),porBase=new Map();
function monta(){
 porTecla=new Map();porBase=new Map();
 for(const a of ACOES){porTecla.set(tecla(a.id),a);porBase.set(a.base,a)}
}
monta();
const clique=()=>window.rpMoveMode==='click'||document.body?.classList.contains('rp-touch');
const anda=k=>ANDAR.has(k)&&!clique();
function nome(k){
 if(k===' ')return'Espaço';
 if(k==='tab')return'Tab';
 if(k.startsWith('arrow'))return{arrowup:'↑',arrowdown:'↓',arrowleft:'←',arrowright:'→'}[k];
 if(/^f\d+$/.test(k))return k.toUpperCase();
 return k.length===1?k.toUpperCase():k[0].toUpperCase()+k.slice(1);
}
function norm(e){
 if(/^Numpad\d$/.test(e.code||''))return null;
 const k=e.key;
 if(!k||k==='Unidentified'||k==='Dead')return null;
 if(k===' '||k==='Spacebar')return' ';
 return k.toLowerCase();
}
let passando=false,escutando=null;
function manda(e,base){
 const key=base===' '?' ':base==='tab'?'Tab':base;
 const code=base===' '?'Space':base==='tab'?'Tab':/^\d$/.test(base)?'Digit'+base:'Key'+base.toUpperCase();
 const ev=new KeyboardEvent(e.type,{key,code,repeat:e.repeat,shiftKey:e.shiftKey,bubbles:true,cancelable:true});
 passando=true;
 try{(e.target||window).dispatchEvent(ev)}finally{passando=false}
}
function trata(e){
 if(passando)return;
 if(escutando){
  if(e.type!=='keydown')return;
  e.preventDefault();e.stopImmediatePropagation();
  const k=norm(e);if(!k)return;
  const f=escutando;escutando=null;f(k);return;
 }
 if(window.RPChat?.tecla(e))return; // escrevendo no chat (chat.js): a tecla não chega ao jogo
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
 const k=norm(e);if(!k)return;
 const a=porTecla.get(k);
 if(a&&!anda(k)){
  if(a.base===k)return;
  e.preventDefault();e.stopImmediatePropagation();manda(e,a.base);return;
 }
 if(a)return; // tecla de andar fora do modo Clique: continua andando
 const b=porBase.get(k);
 if(b&&b.id!=='cons1'&&b.id!=='cons2'){e.preventDefault();e.stopImmediatePropagation()}
}
window.addEventListener('keydown',trata,true);
window.addEventListener('keyup',trata,true);
const avisa=()=>{monta();try{window.dispatchEvent(new CustomEvent('rp-teclas'))}catch{}};
const salva=()=>{try{localStorage.setItem(SAVE,JSON.stringify(escolhas))}catch{}};
window.RPTeclas={
 acoes:()=>ACOES.map(a=>({id:a.id,nome:a.nome,tecla:tecla(a.id),padrao:a.padrao})),
 tecla,nome,
 // Rótulo que aparece no botão: tecla de andar fora do modo Clique mostra a tecla de reserva (1 ou 2).
 rotulo(id){const k=tecla(id);if(anda(k)&&(id==='cons1'||id==='cons2'))return id==='cons1'?'1':'2';return nome(k)},
 definir(id,k){
  if(!ACOES.some(a=>a.id===id))return false;
  k=String(k).toLowerCase();
  if(PROIBIDAS.has(k))return false;
  const outro=ACOES.find(a=>a.id!==id&&tecla(a.id)===k);
  if(outro)escolhas[outro.id]=tecla(id);
  escolhas[id]=k;
  for(const a of ACOES)if(escolhas[a.id]===a.padrao)delete escolhas[a.id];
  salva();avisa();return outro?outro.nome:true;
 },
 restaurar(){escolhas={};salva();avisa()},
 escutar(f){escutando=f},
 parar(){escutando=null}
};
})();
