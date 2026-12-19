// Layout de celular (tela de toque, body.rp-moba.rp-touch), no padrão dos RPGs de celular:
// - joystick flutuante: toque em qualquer ponto da metade esquerda de baixo e ele nasce sob o dedo (moba.js);
//   nessa área não fica nenhum botão, então o polegar não aperta nada sem querer;
// - minimapa no alto, fora da área do polegar;
// - os botões do topo (Hunt, Chefes, Guilda, Som...) ficam num menu ☰ com botões grandes;
// - painel da direita compacto: ouro e poções numa linha, Mochila / Auto farm / Estilo / Análise em grade 2×2;
// - sem as letras de atalho do teclado nos botões, e a explicação da habilidade só ao segurar (ability-ui.js).
(()=>{
'use strict';
const body=document.body,by=id=>document.getElementById(id);
const css=document.createElement('style');css.textContent=`
body.rp-moba.rp-touch:not(.rp-menu-aberto) .topright>*:not(#rp-menu-btn):not(#rp-online-btn){display:none!important}
body.rp-moba:not(.rp-touch) #rp-menu-btn{display:none!important}
#rp-menu-btn{font:700 15px system-ui;min-width:44px;min-height:32px}
body.rp-moba.rp-touch.rp-menu-aberto .topright{position:fixed!important;z-index:95;top:max(42px,env(safe-area-inset-top));right:max(6px,env(safe-area-inset-right));left:auto;
 display:grid!important;grid-template-columns:repeat(3,minmax(92px,1fr));gap:6px;padding:10px;max-height:calc(100dvh - 54px);overflow:auto;
 background:#171f22f5;border:1px solid #a98b56;border-radius:6px;box-shadow:0 10px 40px #000c}
body.rp-moba.rp-touch.rp-menu-aberto .topright>*:not(.status):not(kbd){display:flex!important;order:0!important;margin:0!important;width:auto!important;align-items:center;justify-content:center;min-height:44px;font-size:14px!important;padding:6px 8px!important;white-space:normal;text-align:center}
body.rp-moba.rp-touch.rp-menu-aberto .topright>.status,body.rp-moba.rp-touch.rp-menu-aberto .topright kbd{display:none!important}
body.rp-moba.rp-touch.rp-menu-aberto #rp-menu-btn{grid-column:1/-1;order:-1!important;background:#403a2a}
body.rp-moba.rp-touch .rp-stick-zona{position:absolute;left:0;bottom:0;width:46%;height:52%;z-index:3;touch-action:none}
body.rp-moba.rp-touch .rp-stick{z-index:4;opacity:.55;transition:opacity .15s}
body.rp-moba.rp-touch .rp-stick.rp-stick-solto{opacity:1;transition:none}
body.rp-moba.rp-touch #rp-minimapa{top:6px!important;bottom:auto!important;left:50%!important;right:auto!important;transform:translateX(-50%)}
body.rp-moba.rp-touch #rp-minimapa canvas{width:112px!important;height:84px!important}
body.rp-moba.rp-touch #rp-minimapa button{width:26px;height:22px}
body.rp-moba.rp-touch #ra-button{display:none!important}
body.rp-moba.rp-touch .hud .coins{display:grid!important;grid-template-columns:1fr 1fr;gap:4px!important;max-width:none!important;max-height:none!important;height:auto!important;overflow:visible!important;font-size:11px!important;width:min(186px,46vw)!important;padding:5px!important;align-items:stretch}
body.rp-moba.rp-touch .hud .coins>span{font-size:12px;white-space:nowrap;justify-content:center}
body.rp-moba.rp-touch .hud .coins>span:nth-of-type(2){display:none!important}
body.rp-moba.rp-touch .hud .coins>button{position:static!important;width:auto!important;min-height:34px;margin:0!important;padding:3px 4px!important;font-size:11px!important;line-height:1.15;white-space:normal;transform:none!important}
@media(orientation:portrait){
 body.rp-moba.rp-touch .rp-stick-zona{width:47%;height:38%}
 body.rp-moba.rp-touch #rp-minimapa{top:auto!important;bottom:auto!important;left:auto!important;right:6px!important;transform:none;top:calc(var(--rp-coins-fim,150px) + 6px)!important}
}
`;document.head.append(css);

// Menu ☰ com os botões do topo.
function menu(){
 const top=document.querySelector('.topright');if(!top){setTimeout(menu,400);return}
 if(by('rp-menu-btn'))return;
 const b=document.createElement('button');b.id='rp-menu-btn';b.className='small';b.type='button';b.textContent='☰ Menu';b.setAttribute('aria-expanded','false');
 b.onclick=e=>{e.stopPropagation();const on=body.classList.toggle('rp-menu-aberto');b.setAttribute('aria-expanded',String(on));b.textContent=on?'✕ Fechar':'☰ Menu'};
 top.prepend(b);
 const fechar=()=>{body.classList.remove('rp-menu-aberto');b.setAttribute('aria-expanded','false');b.textContent='☰ Menu'};
 top.addEventListener('click',e=>{if(e.target!==b&&e.target.closest('button'))setTimeout(fechar,0)});
 document.addEventListener('pointerdown',e=>{if(body.classList.contains('rp-menu-aberto')&&!top.contains(e.target))fechar()},true);
}
menu();

// Sem as letras de atalho do teclado nos botões ("Auto farm: OFF (T)" → "Auto farm: OFF").
const tirar=/\s*\((?:[A-Z]|Espaço)\)\s*$/;
function limpa(){
 if(!body.classList.contains('rp-touch'))return;
 for(const b of document.querySelectorAll('.coins>button')){const t=b.firstChild;if(t&&t.nodeType===3&&tirar.test(t.data))t.data=t.data.replace(tirar,'')}
 const inv=by('rp-inv-toggle');if(inv&&inv.firstChild?.nodeType===3&&/^Equipar/.test(inv.firstChild.data))inv.firstChild.data='Mochila';
 // No retrato, o minimapa fica logo abaixo do painel da direita.
 const c=document.querySelector('.coins'),a=document.querySelector('.arena-panel');
 if(c&&a){const fim=c.getBoundingClientRect().bottom-a.getBoundingClientRect().top;if(fim>0)a.style.setProperty('--rp-coins-fim',Math.round(fim)+'px')}
}
new MutationObserver(limpa).observe(document.querySelector('.coins')||body,{subtree:true,childList:true,characterData:true});
addEventListener('resize',()=>setTimeout(limpa,50));
setTimeout(limpa,500);
})();
