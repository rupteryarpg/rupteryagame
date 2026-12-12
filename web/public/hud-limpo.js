/* Rupterya · HUD limpa (computador). Junta os painéis soltos em grupos fixos, para nada ficar por cima de nada:
   - direita, em cima: placa do mapa, Mochila, Montar, Bestiário, Dev menu e o Analisador, numa coluna da mesma largura;
   - esquerda, embaixo: Teclas e o botão Ajustar HUD, lado a lado (o Teclas abre para cima);
   - o Automático sai do painel Controles e vira um botão de ligar e desligar na barra de habilidades.
   Os elementos são os originais do jogo (só mudam de lugar), então cliques, teclas e o Ajustar HUD continuam iguais.
   No toque (celular) tudo volta para o lugar de antes. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const DOCAS={
  rpDockDir:['campo','bolsaBtn','montarBtn','rpBestQuick','rpGearQuick','rpGAnalisador'],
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

function arrumar(){
  const cl=document.body.classList;   // só mexe na classe quando muda (senão o observador se chamaria sem parar)
  if(toque()){if(cl.contains('rp-hud-limpa'))cl.remove('rp-hud-limpa');soltar();autoDeVolta();menuCurto(false);return;}
  if(!cl.contains('rp-hud-limpa'))cl.add('rp-hud-limpa');
  encaixar();autoNaBarra();menuCurto(true);
}
function iniciar(){
  arrumar();
  // painéis criados depois (Bestiário, Dev menu, Analisador, Ajustar HUD, barra de combate) entram no lugar certo
  let pendente=false;
  new MutationObserver(()=>{if(pendente)return;pendente=true;requestAnimationFrame(()=>{pendente=false;arrumar();});})
    .observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});
  setInterval(arrumar,1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar,{once:true});else iniciar();
})();
