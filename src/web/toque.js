// O toque que fecha uma janela no celular (incluído em Armory antes de janela.js).
// O navegador só faz o clique do toque de um dedo sozinho e quase parado. Com o polegar no analógico, ou com o dedo escorregando um pouco, o × não
// recebia nada; e o toque que caía ao lado dele, no título, arrastava ou minimizava a janela. Aqui quem fecha é o próprio dedo, ao sair da tela:
//  - vale com outro dedo na tela, e com o dedo saindo até FOLGA px para fora do botão;
//  - o toque no título, a até VIZINHO px do ×, conta como × (perto(e) diz ao arrasto da janela para não começar);
//  - o clique do navegador não vem depois (preventDefault), e o segundo toque apressado no mesmo lugar não aperta o que estava embaixo da janela.
// Os botões da luta (LUTA: habilidades, ataque, poções, alvo e PvP) têm o mesmo problema e vêm pelo mesmo caminho: com o polegar no analógico, o golpe
// sai quando o outro dedo solta o botão. Segurar SEGURA ms continua só mostrando a explicação (ability-ui.js) ou, na poção, a lista (contextmenu).
// O mouse não passa por aqui.
const RPToque=(()=>{
 const FECHA='.rw-x,.of-x,[data-fechar],#vt-close,#ol-close,#mk-x,#sl-close,#closeMap,#rp-hunt-close,#rp-estilo>header button,#rp-online-close,#kt-enc-x,#ra-x,#rp-poses header [data-back]',ABRE='#rp-inv-toggle,.rp-avatar,#rp-chat-btn,.ct-aba,.ct-mudos,.ct-envia,.ct-quem button,.ct-mudo button,#rp-venda button',CABECALHO='header,#rp-hunt-head,.world-head',LUTA='#skills button,.mobile-pad>button:not([data-dir])',DENTRO='.rp-mais,.rp-cons-troca';
 const SEGURA=450,VIZINHO=12,FOLGA=24,APRESSADO=350,dedos=new Map();let ultimo=null,comDedo=false;
 const dentro=(b,t,m)=>{const r=b.getBoundingClientRect();return r.width>0&&t.clientX>=r.left-m&&t.clientX<=r.right+m&&t.clientY>=r.top-m&&t.clientY<=r.bottom+m};
 // O botão deste toque: ele mesmo ou, no título e fora de outro botão, o × que está logo ao lado.
 function botao(t){
  const e=t.target;if(!e?.closest)return null;
  const d=e.closest(DENTRO);if(d)return d; // o + do grau e o ▾ da poção ficam dentro do botão e têm a sua própria ação
  const b=e.closest('button,input,select,textarea,a');if(b)return b.matches(FECHA)||b.matches(ABRE)||b.matches(LUTA)?b:null;
  const x=e.closest(CABECALHO)?.querySelector(FECHA);return x&&dentro(x,t,VIZINHO)?x:null
 }
 addEventListener('pointerdown',e=>{comDedo=e.pointerType!=='mouse'},true);
 addEventListener('touchstart',e=>{for(const t of e.changedTouches){const b=botao(t);if(b&&!b.disabled)dedos.set(t.identifier,{b,em:performance.now()})}},{capture:true,passive:true});
 addEventListener('touchcancel',e=>{for(const t of e.changedTouches)dedos.delete(t.identifier)},true);
 addEventListener('contextmenu',e=>{for(const [id,{b}] of dedos)if(b.matches('.rp-cons')&&b.contains(e.target))dedos.delete(id)},true);
 addEventListener('touchend',e=>{
  for(const t of e.changedTouches){
   const {b,em}=dedos.get(t.identifier)||{};dedos.delete(t.identifier);
   if(!b||!b.isConnected||b.disabled||!dentro(b,t,FOLGA))continue;
   if(e.cancelable)e.preventDefault();
   if(b.id?.startsWith('sk-')&&performance.now()-em>=SEGURA)continue;
   ultimo={x:t.clientX,y:t.clientY,t:performance.now()};b.click()
  }
 },{capture:true,passive:false});
 addEventListener('click',e=>{
  if(!e.isTrusted||!ultimo||performance.now()-ultimo.t>APRESSADO||Math.hypot(e.clientX-ultimo.x,e.clientY-ultimo.y)>FOLGA+VIZINHO)return;
  e.stopImmediatePropagation();e.preventDefault()
 },true);
 return {FECHA,perto:e=>e.pointerType!=='mouse'&&!!botao(e),dedo:()=>comDedo}
})();
