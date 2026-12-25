// O que as janelas da oficina têm em comum (incluído em Armory antes de oficios.js). O desenho está em oficina.css.
//  rola(e): seta no pé do que rola, enquanto houver mais embaixo · faixa(max, valor, nome): a barra de quantidade do kit (depois de mudar o valor
//  por fora, enche(f)) · aoLado(d, ficha, casa): a ficha do item ao lado da casa, inteira dentro da moldura · a classe of-toca-fora no diálogo: um
//  toque fora dele fecha. A venda tira a classe enquanto há algo no balcão, para um toque errado não perder o que foi escolhido.
const RPJanela=(()=>{
 const mais=e=>e.toggleAttribute('data-mais',e.scrollHeight-e.clientHeight-e.scrollTop>6),olho=new ResizeObserver(l=>{for(const {target} of l)mais(target)});
 function rola(e){
  e.classList.add('of-rola');e.addEventListener('scroll',()=>mais(e),{passive:true});olho.observe(e);new MutationObserver(()=>mais(e)).observe(e,{childList:true,subtree:true});return e
 }
 const enche=f=>f.style.setProperty('--v',f.max>f.min?(f.value-f.min)/(f.max-f.min):1);
 function faixa(max,valor,nome){
  const f=document.createElement('input');f.type='range';f.className='of-faixa';f.min=1;f.max=max;f.value=valor;f.setAttribute('aria-label',nome);f.addEventListener('input',()=>enche(f));enche(f);return f
 }
 function aoLado(d,t,b){
  t.style.maxHeight=d.clientHeight-10+'px';
  const r=b.getBoundingClientRect(),j=d.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight,x=r.left-j.left-d.clientLeft,y=r.top-j.top-d.clientTop;
  t.style.left=Math.max(4,x>w+10?x-w-8:Math.min(d.clientWidth-w-6,x+r.width+8))+'px';t.style.top=d.scrollTop+Math.max(4,Math.min(d.clientHeight-h-6,y-20))+'px'
 }
 // Só conta o toque que começa e termina fora: arrastar a barra ou um item para além da moldura não fecha nada.
 const fora=(d,e)=>{const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};
 let baixo=null;
 addEventListener('pointerdown',e=>{const d=e.target;baixo=d instanceof HTMLDialogElement&&d.classList.contains('of-toca-fora')&&fora(d,e)?d:null},true);
 addEventListener('click',e=>{const d=baixo;baixo=null;if(d&&e.target===d&&d.open&&d.classList.contains('of-toca-fora')&&fora(d,e))d.close()},true);
 return {rola,mais,faixa,enche,aoLado}
})();
