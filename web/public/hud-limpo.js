/* Rupterya · HUD limpa (computador). Junta os painéis soltos em grupos fixos, para nada ficar por cima de nada:
   - direita, em cima: placa do mapa, Mochila, Montar, Bestiário e Dev menu, numa coluna da mesma largura;
   - esquerda, abaixo dos Controles: o Analisador, que estica em largura e altura (alça no canto) e guarda o tamanho;
   - a ficha do monstro (alvo) sai da tela e mora dentro do Analisador; a vida do monstro fica em cima dele, no mapa;
   - esquerda, embaixo: Teclas e o botão Ajustar HUD, lado a lado (o Teclas abre para cima);
   - o Automático sai do painel Controles e vira um botão de ligar e desligar na barra de habilidades.
   Os elementos são os originais do jogo (só mudam de lugar), então cliques, teclas e o Ajustar HUD continuam iguais.
   No toque (celular) tudo volta para o lugar de antes. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const DOCAS={
  rpDockDir:['campo','bolsaBtn','montarBtn','rpBestQuick','rpGearQuick'],
  rpDockEsq:['teclas','rpHudBtn'],
};
const ESPADAS='<svg class="rp-auto-ic" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">'
 +'<path d="M9 7l21 21M7 9l21 21M7 7l4 1 19 19-3 3L8 11z" stroke="currentColor" stroke-width="2.2" fill="currentColor" fill-opacity=".18"/>'
 +'<path d="M39 7L18 28M41 9L20 30M41 7l-4 1-19 19 3 3 19-19z" stroke="currentColor" stroke-width="2.2" fill="currentColor" fill-opacity=".18"/>'
 +'<path d="M26 31l-4 4M33 38l-3-3M22 31l4 4M15 38l3-3" stroke="currentColor" stroke-width="2.6"/>'
 +'<circle cx="11" cy="40" r="3" stroke="currentColor" stroke-width="2.2"/><circle cx="37" cy="40" r="3" stroke="currentColor" stroke-width="2.2"/></g></svg>';
const toque=()=>document.body.classList.contains('toque');
let autoOriginal=null,lobbyOriginal=null,autoKbd=null;

function doca(id){
  let d=$(id);
  if(!d){d=document.createElement('div');d.id=id;d.className='rp-doca';document.body.append(d);}
  return d;
}
function encaixar(){
  for(const [id,lista] of Object.entries(DOCAS)){
    const d=doca(id);let i=0;
    for(const el of lista.map($)){
      if(!el)continue;
      if(d.children[i]!==el)d.insertBefore(el,d.children[i]||null);
      i++;
    }
  }
}
function soltar(){
  for(const id of Object.keys(DOCAS)){const d=$(id);if(!d)continue;for(const el of [...d.children])document.body.append(el);}
}

// ---------------------------------------------------------------- Automático na barra de habilidades
function autoNaBarra(){
  const b=$('autoBtn'),hud=$('rpCombatHud');if(!b||!hud)return;
  if(autoOriginal===null){autoOriginal=b.innerHTML;}
  if(b.parentElement!==hud){
    b.innerHTML=ESPADAS+'<span class="rp-auto-nome">Auto</span><span class="rp-auto-estado"></span><kbd></kbd>';
    autoKbd=b.querySelector('kbd');
    b.title='Ataque automático: clique para ligar (o herói caça sozinho) e clique de novo para parar';
  }
  if(hud.lastElementChild!==b)hud.append(b);   // sempre na ponta direita da barra
  const t=typeof window.rpTeclaNome==='function'?window.rpTeclaNome('auto'):'T';
  if(autoKbd&&autoKbd.textContent!==t){autoKbd.textContent=t;autoKbd.hidden=!t;}
}
function autoDeVolta(){
  const b=$('autoBtn'),modos=$('modos');if(!b||!modos||autoOriginal===null||b.parentElement===modos)return;
  b.innerHTML=autoOriginal;b.title='O herói caça sozinho: anda, ataca e se afasta dos mortos (T)';
  modos.prepend(b);autoKbd=null;
}
// "Voltar ao menu principal" ficava sozinho numa linha inteira; agora divide a linha com Grupo
function menuCurto(curto){
  const b=$('abrirLobbyBtn');if(!b)return;
  if(lobbyOriginal===null)lobbyOriginal=b.textContent;
  const txt=curto?'Menu principal':lobbyOriginal;if(b.textContent!==txt)b.textContent=txt;
}


// ---------------------------------------------------------------- ficha do alvo dentro do Analisador
function alvoNoAnalisador(){
  const a=$('alvoBox'),slot=$('rpGAnAlvo');
  if(a&&slot&&a.parentElement!==slot)slot.append(a);
}
// o Analisador sai de qualquer grupo antigo e fica solto (o lugar é do CSS); a alça no canto muda largura e altura
const CHAVE_TAM='rupterya-analisador-tam';
function analisadorSolto(){
  const an=$('rpGAnalisador');if(!an)return;
  if(an.parentElement&&an.parentElement.classList.contains('rp-doca'))document.body.append(an);
  if(!an.querySelector(':scope>.rp-an-alca')){
    const h=document.createElement('div');h.className='rp-an-alca';h.title='Arraste para mudar o tamanho';h.setAttribute('aria-hidden','true');
    an.append(h);alca(an,h);
    try{const t=JSON.parse(localStorage.getItem(CHAVE_TAM)||'null');if(t)tamanho(an,t.w,t.h);}catch{}
  }
  const card=$('card');
  if(card){const fim=Math.round(card.getBoundingClientRect().bottom);if(fim>0&&an.style.getPropertyValue('--rp-an-topo')!==fim+12+'px')an.style.setProperty('--rp-an-topo',fim+12+'px');}
}
function tamanho(an,w,h){
  const maxW=innerWidth-24,maxH=innerHeight-120;
  if(Number.isFinite(w))an.style.setProperty('--rp-an-w',Math.round(Math.max(240,Math.min(maxW,w)))+'px');
  if(Number.isFinite(h))an.style.setProperty('--rp-an-h',Math.round(Math.max(120,Math.min(maxH,h)))+'px');
}
function alca(an,h){
  h.addEventListener('pointerdown',ev=>{
    if(toque())return;
    ev.preventDefault();ev.stopPropagation();h.setPointerCapture(ev.pointerId);
    const r=an.getBoundingClientRect(),x0=ev.clientX,y0=ev.clientY;
    const mover=e=>tamanho(an,r.width+e.clientX-x0,r.height+e.clientY-y0);
    const soltarAlca=()=>{h.removeEventListener('pointermove',mover);
      const w=parseFloat(an.style.getPropertyValue('--rp-an-w')),hh=parseFloat(an.style.getPropertyValue('--rp-an-h'));
      try{localStorage.setItem(CHAVE_TAM,JSON.stringify({w,h:hh}));}catch{}};
    h.addEventListener('pointermove',mover);h.addEventListener('pointerup',soltarAlca,{once:true});h.addEventListener('pointercancel',soltarAlca,{once:true});
  });
  h.addEventListener('dblclick',()=>{an.style.removeProperty('--rp-an-w');an.style.removeProperty('--rp-an-h');try{localStorage.removeItem(CHAVE_TAM);}catch{}});
}

// ---------------------------------------------------------------- dica ao passar o mouse nos ícones (elemento, fraco ou resiste)
function dicas(){
  const caixa=document.createElement('div');caixa.id='rpDica';caixa.hidden=true;caixa.setAttribute('role','tooltip');document.body.append(caixa);
  const SEL='.rp-aff-chip,.rp-aff-stat,.rp-aff-label.fraco,.rp-aff-label.resiste,.rp-livro-marca';
  let atual=null;
  document.addEventListener('pointerover',e=>{
    const el=e.target instanceof Element?e.target.closest(SEL):null;
    if(el===atual)return;atual=el;
    if(!el){caixa.hidden=true;return;}
    if(el.title){el.dataset.dica=el.title;el.removeAttribute('title');}
    const txt=el.dataset.dica||el.getAttribute('aria-label')||'';if(!txt){caixa.hidden=true;return;}
    const svg=el.querySelector('svg');
    caixa.replaceChildren();
    if(svg){const i=svg.cloneNode(true);const cor=getComputedStyle(el.matches('.rp-aff-chip')?el:svg).color;i.style.color=cor;caixa.append(i);}
    const [nome,...resto]=txt.split(':');const b=document.createElement('b');b.textContent=nome.trim();caixa.append(b);
    if(resto.length){const sp=document.createElement('span');sp.textContent=resto.join(':').trim();caixa.append(sp);}
    caixa.classList.toggle('fraco',el.classList.contains('fraco'));caixa.classList.toggle('resiste',el.classList.contains('resiste'));
    caixa.hidden=false;
    const r=el.getBoundingClientRect(),c=caixa.getBoundingClientRect();
    let x=r.left+r.width/2-c.width/2,y=r.top-c.height-8;if(y<6)y=r.bottom+8;
    x=Math.max(6,Math.min(innerWidth-c.width-6,x));
    caixa.style.left=x+'px';caixa.style.top=y+'px';
  });
  document.addEventListener('pointerdown',()=>{caixa.hidden=true;atual=null;},true);
}

function arrumar(){
  const cl=document.body.classList;   // só mexe na classe quando muda (senão o observador se chamaria sem parar)
  alvoNoAnalisador();
  if(toque()){if(cl.contains('rp-hud-limpa'))cl.remove('rp-hud-limpa');soltar();autoDeVolta();menuCurto(false);return;}
  if(!cl.contains('rp-hud-limpa'))cl.add('rp-hud-limpa');
  encaixar();autoNaBarra();menuCurto(true);analisadorSolto();
}
function iniciar(){
  dicas();
  arrumar();
  // painéis criados depois (Bestiário, Dev menu, Analisador, Ajustar HUD, barra de combate) entram no lugar certo
  let pendente=false;
  new MutationObserver(()=>{if(pendente)return;pendente=true;requestAnimationFrame(()=>{pendente=false;arrumar();});})
    .observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});
  setInterval(arrumar,1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar,{once:true});else iniciar();
})();
