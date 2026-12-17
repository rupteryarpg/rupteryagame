// Janela Interface: teclas de atalho, Battle Log dentro do Analisador e botões visíveis do painel de ações.
// Completa a janela de ajuste da HUD (armory.js), que já cuida da escala, de mover e de redimensionar.
(()=>{
'use strict';
const SAVE='rp-interface-v1',$=id=>document.getElementById(id),body=document.body;
let cfg={bl:true,ocultos:[]};
try{cfg={...cfg,...JSON.parse(localStorage.getItem(SAVE)||'{}')}}catch{}
const salva=()=>{try{localStorage.setItem(SAVE,JSON.stringify(cfg))}catch{}};
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
const desk=()=>body.classList.contains('rp-moba')&&!body.classList.contains('rp-touch');

// Battle Log dentro do Analisador: a lista de monstros muda de lugar enquanto o Analisador está aberto.
let secao=null;
function battle(){
 const hunt=$('rp-hunt'),box=$('battle-log'),list=$('bl-list'),corpo=$('rp-hunt-body');
 if(!hunt||!box||!list||!corpo)return;
 if(!secao){
  secao=el('div');secao.id='rp-hunt-bl';
  const h=el('h4');const t=el('span','','Battle Log');const prox=el('button','','Tab ›');prox.type='button';prox.title='Próximo alvo';
  prox.onclick=()=>$('bl-next')?.click();h.append(t,prox);secao.append(h);
  new MutationObserver(battle).observe(box,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(battle).observe(hunt,{attributes:true,attributeFilter:['hidden']});
 }
 if(secao.parentElement!==corpo||corpo.firstElementChild!==secao)corpo.prepend(secao);
 const dentro=cfg.bl&&desk()&&!hunt.hidden;
 if(dentro&&list.parentElement!==secao)secao.append(list);
 else if(!dentro&&list.parentElement!==box)box.append(list);
 body.classList.toggle('rp-bl-dentro',dentro);
 secao.hidden=!dentro;
 secao.classList.toggle('rp-bl-vazio',box.hidden);
}

// Botões do painel de ações (Gold, Abates, Equipar, Auto farm...) que o jogador quer ver.
const chave=n=>n.id||n.querySelector('strong[id]')?.id||(n.textContent||'').split(/[:(]/)[0].replace(/[\d.,]/g,'').trim();
const rotulo=n=>(n.textContent||'').split(/[:(]/)[0].replace(/[\d.,]+/g,'').replace(/^[^\p{L}]+/u,'').trim();
function botoes(){
 const c=document.querySelector('.coins');if(!c)return[];
 const a=[...c.children].filter(n=>!n.classList.contains('rw-grip'));
 for(const n of a)n.classList.toggle('rp-oculto',cfg.ocultos.includes(chave(n)));
 return a;
}

// Monta as seções novas dentro da janela de ajuste da HUD.
let montado=false,lista=null,listaBotoes=null;
function teclas(){
 if(!lista||!window.RPTeclas)return;
 lista.replaceChildren(...RPTeclas.acoes().map(a=>{
  const linha=el('div','rp-if-tecla');const b=el('button','',RPTeclas.nome(a.tecla));b.type='button';
  b.title='Trocar a tecla de '+a.nome;b.setAttribute('aria-label',a.nome+': '+RPTeclas.nome(a.tecla)+'. Clique para trocar.');
  b.onclick=()=>{
   for(const x of lista.querySelectorAll('button.ouvindo'))x.classList.remove('ouvindo');
   b.classList.add('ouvindo');b.textContent='Aperte…';
   RPTeclas.escutar(k=>{b.classList.remove('ouvindo');const r=RPTeclas.definir(a.id,k);teclas();if(typeof r==='string')aviso(a.nome+' em '+RPTeclas.nome(k)+'; '+r+' ficou com a tecla antiga.');else if(!r)aviso('Essa tecla não pode ser usada.')});
  };
  linha.append(el('span','',a.nome),b);return linha;
 }));
}
let avisoEl=null;
function aviso(t){if(avisoEl){avisoEl.textContent=t;clearTimeout(aviso.t);aviso.t=setTimeout(()=>avisoEl.textContent='',4000)}}
function pintaBotoes(){
 if(!listaBotoes)return;
 listaBotoes.replaceChildren(...botoes().map(n=>{
  const k=chave(n),l=el('label','rp-if-check'),c=el('input');c.type='checkbox';c.checked=!cfg.ocultos.includes(k);
  c.onchange=()=>{cfg.ocultos=cfg.ocultos.filter(x=>x!==k);if(!c.checked)cfg.ocultos.push(k);salva();botoes()};
  l.append(c,el('span','',rotulo(n)||k));return l;
 }));
}
function monta(){
 const janela=$('kt-hud'),corpo=janela?.querySelector('.rw-content');
 if(!corpo)return false;
 if(montado)return true;montado=true;
 const t=janela.querySelector('.rw-bar strong');if(t)t.textContent='Interface';
 const bt=$('kt-hud-toggle');if(bt){bt.textContent='Interface';bt.title='Tamanho, posição, teclas e botões da interface'}
 const arr=$('kt-arrange');if(arr)arr.textContent='Mover e mudar o tamanho das partes';
 const s1=el('section','rp-if');s1.append(el('h5','','Analisador'));
 const l=el('label','rp-if-check'),c=el('input');c.type='checkbox';c.checked=cfg.bl;
 c.onchange=()=>{cfg.bl=c.checked;salva();battle()};l.append(c,el('span','','Mostrar o Battle Log dentro do Analisador'));
 s1.append(l,el('small','','Puxe o canto dourado do Analisador para baixo para ver tudo.'));
 const s2=el('section','rp-if');s2.append(el('h5','','Botões do painel de ações'));listaBotoes=el('div','rp-if-botoes');s2.append(listaBotoes);
 const s3=el('section','rp-if');s3.append(el('h5','','Teclas de atalho'));lista=el('div','rp-if-teclas');
 avisoEl=el('small','rp-if-aviso');avisoEl.setAttribute('role','status');
 const rest=el('button','','Restaurar teclas');rest.type='button';rest.onclick=()=>{RPTeclas?.restaurar();teclas();aviso('Teclas originais de volta.')};
 s3.append(lista,avisoEl,rest,el('small','','W, A, S e D só servem de atalho no movimento por clique; nos outros modos elas andam.'));
 corpo.append(s1,s2,s3);
 teclas();pintaBotoes();
 new MutationObserver(()=>{if(!janela.hidden){pintaBotoes();teclas()}else RPTeclas?.parar()}).observe(janela,{attributes:true,attributeFilter:['hidden']});
 return true;
}
window.addEventListener('rp-teclas',()=>teclas());
let olhando=false;
const espera=setInterval(()=>{
 battle();botoes();
 const c=document.querySelector('.coins');
 if(c&&!olhando){olhando=true;new MutationObserver(()=>{botoes();pintaBotoes()}).observe(c,{childList:true})}
 if(monta()&&secao&&olhando)clearInterval(espera);
},700);
new MutationObserver(()=>battle()).observe(body,{attributes:true,attributeFilter:['class']});
})();
