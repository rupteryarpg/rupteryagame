// No celular, o que rola ganha no pé a barra ‹ 2/3 ›: um toque no › mostra a página de baixo e no ‹ volta, sem arrastar o dedo (pedido do dono, 29/12/2026).
// No computador nada aparece. Uso: RPPassa.liga(e) em quem rola, uma vez; a barra nasce logo depois dele, some quando tudo cabe e acompanha o que mudar.
//  dentro: a barra fica grudada no pé de dentro, para quem divide a linha de uma grade ou é a janela inteira.
//  se: só vale enquanto a função disser sim (a janela #kt-encanto é a mesma para várias telas).
// A página começa sempre numa fileira inteira; o título e o rodapé grudados (position: sticky) são descontados. Desenho em passa.css.
const RPPassa=(()=>{
 const LIGADOS=new WeakMap(),FOLGA=14,CORTE=4,espera=new Set();
 const toque=()=>document.body.classList.contains('rp-touch'),grudado=n=>!!n&&getComputedStyle(n).position==='sticky';
 // Mudança de tamanho (girar o celular, abrir a janela): mede no quadro seguinte.
 const olho=new ResizeObserver(l=>{if(!espera.size)requestAnimationFrame(()=>{const v=[...espera];espera.clear();v.forEach(mede)});for(const {target} of l)espera.add(target)});
 function botao(classe,nome,d,e){
  const b=document.createElement('button'),i=document.createElement('i');b.type='button';b.className=classe;b.title=nome;b.setAttribute('aria-label',nome);i.setAttribute('aria-hidden','true');b.append(i);
  b.onclick=ev=>{ev.stopPropagation();anda(e,d)};return b
 }
 function liga(e,{dentro=false,se=null}={}){
  if(LIGADOS.has(e))return e;
  const barra=document.createElement('div'),onde=document.createElement('span');barra.className='rp-passa'+(dentro?' pa-dentro':'');barra.hidden=true;
  const s={barra,onde,dentro,se,paradas:[0],y:0,chave:'',volta:botao('pa-volta','Voltar',-1,e),vai:botao('pa-vai','Ver mais',1,e)};
  barra.append(s.volta,onde,s.vai);LIGADOS.set(e,s);
  e.addEventListener('scroll',()=>{s.y=e.scrollTop;pinta(e,s)},{passive:true});
  s.muda=new MutationObserver(()=>mede(e));s.muda.observe(e,{childList:true,subtree:true});olho.observe(e);return e
 }
 const chave=e=>[e.scrollHeight,e.clientHeight,e.clientWidth,e.childElementCount].join();
 // Primeiro mede sem a barra: se tudo cabe, ela não aparece. Assim ela nunca fica piscando entre caber e não caber.
 function mede(e){
  const s=LIGADOS.get(e);if(!s||!e.isConnected)return;
  if(!toque()||s.se&&!s.se()||!/auto|scroll/.test(getComputedStyle(e).overflowY)){if(s.chave!=='fora'){mostra(e,s,false);s.chave='fora'}return}
  if(!e.clientHeight){s.chave='';return}
  const posta=s.dentro?s.barra.parentNode===e:e.nextElementSibling===s.barra;
  if(posta&&chave(e)===s.chave)return pinta(e,s);
  // A janela que se redesenha tira a barra de dentro junto e perde a altura dela: no fim da lista, volta para onde estava.
  const fim=e.scrollHeight-e.clientHeight-e.scrollTop<2,perdeu=s.y-e.scrollTop,y=s.dentro&&fim&&perdeu>0&&perdeu<64?s.y:e.scrollTop;
  mostra(e,s,false);const on=e.scrollHeight-e.clientHeight>FOLGA;
  if(on){mostra(e,s,true);if(e.scrollTop!==y)e.scrollTop=y;s.paradas=paradas(e)}
  s.y=e.scrollTop;s.chave=chave(e);pinta(e,s);s.muda.takeRecords()
 }
 function mostra(e,s,on){
  const b=s.barra;if(!on&&b.hidden)return;
  if(on){
   if(s.dentro){const c=getComputedStyle(e);b.style.margin='6px -'+c.paddingRight+' -'+c.paddingBottom+' -'+c.paddingLeft;b.style.bottom='-'+c.paddingBottom;if(e.lastElementChild!==b)e.append(b)}
   else if(e.nextElementSibling!==b)e.after(b)
  }
  b.hidden=!on;e.classList.toggle('rp-passando',on)
 }
 // As fileiras do conteúdo, em px de rolagem: [topo, fim, altura do título grudado em cima delas]. Grupo alto se abre nas fileiras de dentro.
 function fileiras(e,alto){
  const R=e.getBoundingClientRect(),z=R.height/e.offsetHeight||1,zero=R.top+e.clientTop*z-e.scrollTop*z,l=[];
  (function abre(n,preso){
   const t=n.firstElementChild,colado=grudado(t)?t.getBoundingClientRect().height/z:0;
   for(const c of n.children){
    if(c===t&&colado||c.classList.contains('rp-passa'))continue;const r=c.getBoundingClientRect(),h=r.height/z;if(!h)continue;
    if(h>alto*.6&&c.children.length)abre(c,preso+colado);else{const topo=(r.top-zero)/z;l.push([topo,topo+h,preso+colado])}
   }
  })(e,0);return l
 }
 function paradas(e){
  let pe=0;for(let n=e.lastElementChild;n&&grudado(n);n=n.previousElementSibling)pe+=n.offsetHeight;
  const alto=e.clientHeight-pe,max=e.scrollHeight-e.clientHeight,l=fileiras(e,alto),P=[0];
  while(P.length<500){
   const y=P[P.length-1],f=l.find(f=>f[1]>y+alto+CORTE);if(!f)break;
   let a=f[0]-f[2]-2;if(a<=y+8)a=y+alto*.85;a=Math.min(Math.round(a),max);if(a<=y)break;P.push(a);if(a>=max-1)break
  }
  if(P.length<2)P.push(max);return P
 }
 function pinta(e,s){
  if(s.barra.hidden)return;const y=e.scrollTop,P=s.paradas,fim=y>=e.scrollHeight-e.clientHeight-2;let n=P.length-1;if(!fim)while(n&&P[n]>y+8)n--;
  const t=n+1+'/'+P.length;if(s.onde.textContent!==t)s.onde.textContent=t;
  s.volta.disabled=y<=2;s.vai.disabled=fim||n===P.length-1
 }
 function anda(e,d){
  const s=LIGADOS.get(e),y=e.scrollTop,P=s.paradas,a=d>0?P.find(v=>v>y+8):[...P].reverse().find(v=>v<y-8);if(a===undefined)return;
  e.scrollTop=a;s.y=e.scrollTop;pinta(e,s)
 }
 return {liga,mede}
})();
window.RPPassa=RPPassa;
