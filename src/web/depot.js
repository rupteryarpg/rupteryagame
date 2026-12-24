// Depot do salão (incluído em Armory): o baú da conta, pedido do dono em 23/12/2026. De um lado o que está guardado, do outro a mochila de quem
// está em jogo. Um toque leva o item para o outro lado, e com o mouse também dá para arrastar; o que empilha pergunta quantos (Shift leva tudo).
// Quem guarda, tira e confere é o servidor (servidor/depot.sql), e todos os personagens da conta usam o mesmo baú. O baú desenhado no salão fica
// em lateral.js e abre junto com a janela.
//  itens: [item, marca ou null, quantas, {j: jóias e linhas, m: Inscrição, t: trancada} ou null], na ordem em que foram guardados
const RPDepot=window.RPDepot=(()=>{
 const LADOS={depot:['Baú da conta','depot_tirar','Tirar'],mochila:['Mochila','depot_guardar','Guardar']};
 const online=()=>!!window.RPWorld?.live();
 let d=null,dados=null,ocupado=false,quanto=null,visto='';
 const aberto=()=>!!d?.open;
 Object.assign(problems,{depot_cheio:'O depot está cheio.'});
 // Item guardado, como a ficha conhece. As jóias, a Inscrição e o cadeado dele estão no depot, não no herói: entram só enquanto se desenha.
 const itemDe=e=>book.get(stars.tagged(e[0],e[1]));
 function com(e,fn){
  const x=e?.[3],k=e?.[1];if(!x||!k||!p)return fn();
  const {joias,locks}=p,s=p.stardust,marks=s?.marks;
  try{if(x.j)p.joias={...joias,[k]:x.j};if(x.t)p.locks={...locks,[k]:true};if(x.m&&s)s.marks={...marks,[k]:x.m};return fn()}
  finally{p.joias=joias;p.locks=locks;if(s)s.marks=marks}
 }
 // As casas de cada lado: {i, qtd (nesta casa), max (dele todo), e (entrada do depot) ou n (posição na mochila)}.
 function casasDoDepot(){
  const out=[];
  for(const e of dados?.itens||[]){const i=itemDe(e);if(!i)continue;const passo=empilha(e[0])?LOTE:1;for(let n=e[2];n>0;n-=passo)out.push({i,e,qtd:Math.min(n,passo),max:e[2]})}
  return out
 }
 const casasDaMochila=()=>{const bag=raw()?.bag||[];return lotes(bag.map((id,n)=>({id,n}))).map(({t,qtd})=>({i:book.get(t.id),n:t.n,qtd,max:bag.filter(id=>id===t.id).length})).filter(c=>c.i)};

 async function leva(lado,c,n){
  if(ocupado||!d)return;ocupado=true;quanto=null;d.classList.add('dp-espera');
  const [,op]=LADOS[lado],st=d.querySelector('.of-st');
  try{
   const a=await RPWorld.doing(op,lado==='mochila'?{posicao:c.n,item:c.i.starBase||c.i.id,quantas:n}:{item:c.e[0],...(c.e[1]?{marca:c.e[1]}:{}),quantas:n});
   if(a.erro){st.textContent=problem(a.erro);if(a.erro==='mudou')await busca()}
   else{
    // A Inscrição vai com a peça. O servidor manda a carteira inteira na próxima caçada; aqui ela já aparece certa.
    const m=lado==='mochila'?p.stardust?.marks:null,k=a.detalhe.marca;if(k&&p.stardust){if(m)delete m[k];else if(c.e[3]?.m)p.stardust.marks={...p.stardust.marks,[k]:c.e[3].m}}
    dados=a.detalhe;const q=a.detalhe.quantas||1,nome=(q>1?q+' × ':'')+c.i.name;
    st.textContent=nome+(lado==='mochila'?' no depot.':' na mochila.')+(q<n?' Não coube mais.':'');window.RPSom?.fx?.('mochila',.6);refresh(true)
   }
  }catch{st.textContent='Sem resposta do servidor. Tente de novo.'}
  finally{ocupado=false;d.classList.remove('dp-espera');pinta()}
 }
 async function busca(){
  try{const a=await RPWorld.doing('depot_abrir');if(a.erro){d.querySelector('.of-st').textContent=problem(a.erro);return}dados=a.detalhe}
  catch{d.querySelector('.of-st').textContent='Sem resposta do servidor. Tente de novo.'}
 }
 function toca(lado,c,tudo){
  if(ocupado)return;
  if(c.max<2||tudo)return leva(lado,c,c.max);
  quanto={lado,c};barra()
 }
 // Quantos levar: barra, − e +, e o botão com o número. Fica no pé da janela, sem abrir outra.
 function barra(){
  const box=d.querySelector('.dp-quanto');box.replaceChildren();box.hidden=!quanto;d.querySelector('.dp-pe').hidden=!!quanto;if(!quanto)return;
  const {lado,c}=quanto,max=c.max,f=document.createElement('input'),vai=button('',()=>leva(lado,c,f.valueAsNumber),'rk-compra dp-vai');
  f.type='range';f.min=1;f.max=max;f.value=max;f.setAttribute('aria-label','Quantidade');
  const pinta1=()=>{vai.textContent=LADOS[lado][2]+' '+f.value},anda=v=>{f.value=f.valueAsNumber+v;pinta1()};f.oninput=pinta1;pinta1();
  const menos=button('−',()=>anda(-1),'dp-um'),mais=button('+',()=>anda(1),'dp-um');menos.setAttribute('aria-label','Menos um');mais.setAttribute('aria-label','Mais um');
  const nome=el('b','dp-nome',c.i.name);nome.style.color=rarities[rankOf(c.i)]?.color||'';
  box.append(frame(c.i),nome,menos,f,mais,vai,button('Cancelar',()=>{quanto=null;barra()},'dp-nao'));vai.focus({preventScroll:true})
 }
 // Materiais dos ofícios, selos e jóias da mochila: vão todos de uma vez, um pedido por tipo. O que está trancado também pode ir.
 const material=i=>i&&!i.slot&&(!!i.joia||/^(ferro-ritual|aco-estelar|nucleo-de-ruptura|selo-.+)$/.test(i.id));
 async function guardaMateriais(){
  if(ocupado||!d)return;const tipos=[...new Set((raw()?.bag||[]).filter(id=>material(book.get(id))))];if(!tipos.length)return;
  ocupado=true;quanto=null;d.classList.add('dp-espera');const st=d.querySelector('.of-st');let n=0,q=0,erro='';
  try{for(const id of tipos){const a=await RPWorld.doing('depot_guardar',{posicao:raw().bag.indexOf(id),item:id,quantas:100000});if(a.erro){erro=problem(a.erro);break}dados=a.detalhe;n++;q+=a.detalhe.quantas||0;refresh(true)}}catch{erro='Sem resposta do servidor. Tente de novo.'}
  finally{ocupado=false;d.classList.remove('dp-espera');st.textContent=[n?q+' materiais no depot.':'',erro].join(' ').trim();if(n)window.RPSom?.fx?.('mochila',.6);pinta()}
 }
 // Dica do item na própria janela, com o mouse. No toque o item vai direto, e outro toque devolve.
 function dica(b,c,lado){
  const tira=()=>d.querySelector('.al-dica')?.remove();
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse'||d.querySelector('.of-fantasma'))return;tira();
   const t=el('div','rw-tip fi-caixa al-dica');t.append(com(c.e,()=>fichaDica(c.i,{hint:LADOS[lado][2]+(c.max>1?' · Shift leva tudo':'')})));d.append(t);
   const r=b.getBoundingClientRect(),j=d.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight,x=r.left-j.left-d.clientLeft;
   t.style.left=(x>w+10?x-w-8:Math.min(d.clientWidth-w-6,x+r.width+8))+'px';t.style.top=Math.max(4,Math.min(j.height-h-8,r.top-j.top-20))+d.scrollTop+'px'});
  for(const ev of ['pointerleave','pointerdown'])b.addEventListener(ev,tira)
 }
 // Arrastar com o mouse: solta em qualquer ponto do outro lado. No toque, o dedo rola a lista.
 function arrasta(b,c,lado){
  const outro=()=>d.querySelector('.dp-lado[data-lado='+(lado==='depot'?'mochila':'depot')+']');
  b.addEventListener('pointerdown',e=>{
   if(e.button>0||e.pointerType==='touch'||ocupado)return;e.preventDefault();const x0=e.clientX,y0=e.clientY;let f=null;
   const mexe=v=>{if(!f&&Math.hypot(v.clientX-x0,v.clientY-y0)<6)return;
    if(!f){f=com(c.e,()=>frame(c.i));f.classList.add('of-fantasma');d.append(f);outro().classList.add('dp-alvo')}
    const j=d.getBoundingClientRect();f.style.left=v.clientX-j.left-21+'px';f.style.top=v.clientY-j.top-21+d.scrollTop+'px'};
   const larga=v=>{removeEventListener('pointermove',mexe);removeEventListener('pointerup',larga);removeEventListener('pointercancel',larga);
    if(!f)return;f.remove();const l=outro();l.classList.remove('dp-alvo');b.dataset.arrastou='1';setTimeout(()=>delete b.dataset.arrastou,0);
    const r=l.getBoundingClientRect();if(v.type==='pointerup'&&v.clientX>=r.left&&v.clientX<=r.right&&v.clientY>=r.top&&v.clientY<=r.bottom)toca(lado,c,v.shiftKey)};
   addEventListener('pointermove',mexe);addEventListener('pointerup',larga);addEventListener('pointercancel',larga)
  });
  b.onclick=e=>{if(!b.dataset.arrastou)toca(lado,c,e.shiftKey)}
 }
 function casa(c,lado){
  const b=el('button','of-peca');b.type='button';
  com(c.e,()=>{b.append(frame(c.i));window.RPCadeado?.selo(b,c.i)});b.style.setProperty('--rc',rarities[rankOf(c.i)]?.color||'#c2c7d1');
  if(c.qtd>1)b.append(el('b','of-qtd',String(c.qtd)));
  b.setAttribute('aria-label',LADOS[lado][2]+' '+c.i.name+(c.qtd>1?' · '+c.qtd+' unidades':''));arrasta(b,c,lado);dica(b,c,lado);return b
 }
 function lado(k,casas,espacos,ocupa){
  const s=d.querySelector('.dp-lado[data-lado='+k+']'),g=s.querySelector('.al-grade'),y=g.scrollTop;g.replaceChildren(...casas.map(c=>casa(c,k)));
  for(let n=Math.max(0,espacos-ocupa);n>0;n--)g.append(el('span','of-peca dp-vazia'));
  s.querySelector('small').textContent=ocupa+'/'+espacos;s.classList.toggle('dp-cheio',ocupa>=espacos);g.scrollTop=y
 }
 function pinta(){
  if(!d?.isConnected||!d.classList.contains('of-depot'))return;d.querySelector('.al-dica')?.remove();
  d.querySelector('.of-bolsa').lastChild.textContent=fmt(p.gold||0);
  const s=raw();visto=JSON.stringify([s?.bag,p.joias,p.locks]);
  lado('depot',casasDoDepot(),dados?.espacos||30,dados?.ocupa||0);lado('mochila',casasDaMochila(),capacity(s?.equipment),used(s?.bag));barra();const m=d.querySelector('.dp-tudo');if(m)m.disabled=ocupado||!(s?.bag||[]).some(id=>material(book.get(id)))
 }
 function abrir(){
  if(!inTown()){notify('O depot fica dentro da sua casa.');return}
  if(!online()){notify('Entre no mundo online para usar o depot.');return}
  d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela of-banca of-depot';quanto=null;ocupado=false;
  const cab=el('header'),ouro=el('b','of-bolsa');ouro.append(icAtrib('ouro'),fmt(p.gold||0));ouro.title='Ouro da conta: o mesmo para todos os seus personagens';
  const x=button('×',()=>d.close(),'of-x');x.setAttribute('aria-label','Fechar');x.autofocus=true;const arte=el('i','dp-bau');arte.style.backgroundImage='url('+DEPOT_ARTE.src+')';cab.append(arte,el('h2','','Depot'),RPTrancada.botao(()=>abrir()),ouro,x);
  const corpo=el('div','dp-corpo');
  for(const [k,[nome]] of Object.entries(LADOS)){const s=el('section','dp-lado'),h=el('h3','',nome);s.dataset.lado=k;h.prepend(icAtrib(k==='depot'?'estrela':'capacity'));if(k==='mochila'){const t=button('Guardar materiais',guardaMateriais,'dp-tudo');t.title='Ferro, Aço, Núcleos, selos e jóias vão todos para o depot';h.append(t)}h.append(el('small'));s.append(h,el('div','al-grade'));corpo.append(s)}
  const pe=el('div','dp-pe'),st=el('p','of-st');st.setAttribute('role','status');pe.append(st,el('p','dp-nota','O depot é da conta: todos os seus personagens guardam e tiram daqui.'));
  const q=el('div','dp-quanto');q.hidden=true;d.append(cab,corpo,pe,q);
  d.onclose=()=>{window.RPSom?.fx?.('mochila',.5)};if(!d.open)d.showModal();window.RPSom?.fx?.('mochila',.9);
  pinta();busca().then(()=>pinta())
 }
 // A mochila mudou por fora (poção usada, item recebido): redesenha. Saiu do salão: fecha.
 setInterval(()=>{if(!aberto()||!d.classList.contains('of-depot'))return;if(!p||p.dead||!inTown())return d.close();const s=raw();if(!ocupado&&!quanto&&!d.querySelector('.of-fantasma')&&JSON.stringify([s?.bag,p.joias,p.locks])!==visto)pinta()},300);
 window.addEventListener('rp-hunt-travel',()=>{if(aberto()&&d.classList.contains('of-depot'))d.close()});
 return {abrir,aberto:()=>aberto()&&d.classList.contains('of-depot'),dados:()=>dados,com,itemDe}
})();
