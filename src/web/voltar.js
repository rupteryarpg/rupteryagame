// O botão voltar do celular, no aplicativo (src/android). Fecha uma coisa por vez, a que está por cima, como o × dela. Devolve false quando não há nada
// para fechar; aí o aplicativo pergunta se a pessoa quer sair. Incluído em Armory depois de toque.js, que tem a lista dos ×.
window.RPApp={voltar(){
 const por=id=>document.getElementById(id),aparece=e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;const em=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!em&&(em===e||e.contains(em))};
 if(!por('rp-cover').hidden)return window.RPWelcome.voltar();
 const abertos=[...document.querySelectorAll('dialog[open]')],d=document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('dialog[open]')||abertos.filter(d=>d.matches(':modal')).at(-1);
 if(d){if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true}
 if(document.body.classList.contains('rp-menu-aberto')){por('rp-menu-btn').click();return true}
 const x=[...document.querySelectorAll(RPToque.FECHA+',.ct-x')].filter(aparece).at(-1);if(x){x.click();return true}
 // Na escolha de herói, o voltar só serve para quem já estava jogando; sem jogo por baixo, ele sairia da conta.
 const l=por('rp-lobby');if(l&&!l.hidden&&window.RPWorld?.live()){por('rp-lobby-back').click();return true}
 return false
}};
