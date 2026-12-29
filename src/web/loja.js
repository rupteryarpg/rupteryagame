// Loja do Ferreiro (incluído em Armory, depois de vender.js). Pedido do dono em 24/12/2026: "faça uma loja mais bonita". De um lado as prateleiras,
// com o preço embaixo de cada peça; do outro a escolhida, com a ficha comparada à que o herói usa. Começa só com o que serve ao herói em jogo.
// O que ele vende é fontes.js → vende, e quem cobra é o servidor (op `comprar`). O que não se veste sai em quantidade (servidor/venda-de-tudo.sql).
const RPLoja=window.RPLoja=(()=>{
 const ARMADURA=['helmet','chest','hands','legs','boots'],PRATELEIRAS=[['Armas',i=>i.slot==='weapon'],['Mão secundária',i=>i.slot==='offhand'],['Armaduras',i=>ARMADURA.includes(i.slot)],['Colares e anéis',i=>i.slot==='neck'||i.slot==='ring'],['Bolsas',i=>i.slot==='bag'],['Materiais',i=>!i.slot]];
 let d=null,foco='',meu=true,ocupado=false,visto='',quantos=1;
 const aberto=()=>!!d?.open&&d.classList.contains('of-loja'),moeda=(e,t)=>(window.rkCoin||((e,t)=>e.replaceChildren(t)))(e,t);
 const foto=()=>JSON.stringify([raw()?.bag?.length,raw()?.equipment,p.gold,p.level]);
 const serve=i=>!i.slot||isBag(i)||permissions(i).includes(p.id);
 const lista=()=>entries.filter(i=>RPFontes.vende(i)&&!retired.has(i.slot)&&(!meu||serve(i))).sort((a,b)=>(a.level||1)-(b.level||1)||a.price-b.price);
 // Onde a peça entraria: o anel vai no lugar vazio ou no que rende mais.
 const lugar=(i,s)=>i.slot!=='ring'||!ring2Live||!s.equipment.ring?i.slot:!s.equipment.ring2||melhora(s,'ring2',i.id)>melhora(s,'ring',i.id)?'ring2':'ring';
 const fala=t=>{const e=d?.querySelector('.of-st');if(e)moeda(e,t||'')};
 async function compra(i){
  if(ocupado)return;ocupado=true;d.classList.add('dp-espera');let aviso='';const q=i.slot?1:quantos;
  try{
   const a=await RPWorld.doing('comprar',{item:i.id,quantas:q});
   if(a.erro)aviso=problem(a.erro);
   else{const n=a.detalhe.quantas||1;aviso=(n>1?n+' × ':'')+i.name+' na mochila. −'+fmt(a.detalhe.custo)+' ouro';log('Ferreiro · '+aviso,'good');window.RPSom?.coin?.();refresh(true)}
  }catch{aviso='Sem resposta do servidor. Tente de novo.'}
  finally{ocupado=false;d?.classList.remove('dp-espera');if(aberto()){pinta();fala(aviso)}}
 }
 // A peça que ele acabou de comprar, ou já tinha na mochila, se veste daqui mesmo.
 async function equipa(i,n,k){
  if(ocupado)return;ocupado=true;d.classList.add('dp-espera');let aviso='';
  try{const a=await RPWorld.doing('equipar',{item:i.id,posicao:n,...(k==='ring2'?{slot:k}:{})});if(a.erro)aviso=problem(a.erro);else{aviso='Equipado · '+i.name;refresh(true)}}
  catch{aviso='Sem resposta do servidor. Tente de novo.'}
  finally{ocupado=false;d?.classList.remove('dp-espera');if(aberto()){pinta();fala(aviso)}}
 }
 function peca(){
  const c=d.querySelector('.lj-peca'),i=book.get(foco),s=raw();c.replaceChildren();if(!i||!s)return;
  const veste=i.slot&&!isBag(i)&&!reason(i,p.id,p.level,s.equipment),f=RPJanela.rola(el('div','tr-ficha'));f.append(fichaDica(i,veste?{troca:lugar(i,s)}:{}));c.append(f);
  const cabe=capacity(s.equipment)-used(s.bag),tem=s.bag.filter(id=>id===i.id).length,max=i.slot?1:Math.max(1,Math.min(100,Math.floor((p.gold||0)/i.price),(cabe+Math.ceil(tem/LOTE))*LOTE-tem));
  quantos=Math.max(1,Math.min(quantos,max));const b=button('',()=>compra(i),'rk-compra lj-compra'),nota=el('p','tr-nota');
  const pe=()=>{const custo=i.price*(i.slot?1:quantos),falta=custo-(p.gold||0),cheia=i.slot?cabe<1:cabe<1&&tem%LOTE===0;moeda(b,'Comprar · '+fmt(custo)+' ouro');b.disabled=ocupado||falta>0||cheia;moeda(nota,cheia?'Mochila cheia.':falta>0?'Faltam '+fmt(falta)+' ouro':'');nota.hidden=!nota.textContent};
  if(!i.slot){const r=RPJanela.faixa(max,quantos,'Quantos comprar: '+i.name),n=el('b','lt-q'),l=el('div','lt-barra'),conta=()=>{n.textContent=fmt(quantos)};conta();r.addEventListener('input',()=>{quantos=r.valueAsNumber;conta();pe()});l.append(r,n);if(max>1)c.append(l)}
  pe();const acoes=el('div','tr-acoes'),n=i.slot?s.bag.indexOf(i.id):-1,k=n<0?'':lugar(i,s);acoes.append(b);
  if(n>=0&&s.equipment[k]!==i.id&&!reason(i,p.id,p.level,s.equipment)){b.classList.remove('rk-compra');acoes.append(button('Equipar',()=>equipa(i,n,k),'rk-compra lj-veste'))} // já é dele: o ouro passa para Equipar
  
  c.append(nota,acoes)
 }
 function casa(i,s){
  const b=el('button','lj-casa'),nao=i.slot&&reason(i,p.id,p.level,{}),caro=(p.gold||0)<i.price,arte=el('span','of-peca');b.type='button';b.style.setProperty('--rc',rarities[rankOf(i)]?.color||'#c2c7d1');arte.append(frame(i));if(!nao&&RPVender.ganho(i,s)>0)arte.append(el('i','lt-melhor','▲'));
  const v=el('span','lj-preco'+(caro?' lj-caro':''));v.append(icAtrib('ouro'),fmt(i.price));b.append(arte,v);b.classList.toggle('lj-nao',!!nao);b.setAttribute('aria-pressed',String(foco===i.id));b.setAttribute('aria-label',i.name+' · '+fmt(i.price)+' ouro'+(nao?' · '+nao:''));
  b.onclick=()=>{if(ocupado)return;foco=i.id;quantos=1;fala('');for(const x of d.querySelectorAll('.lj-casa[aria-pressed=true]'))x.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');peca()};return b
 }
 function pinta(){
  if(!aberto())return;const s=raw();if(!s)return;visto=foto();const l=lista(),g=d.querySelector('.lt-rola'),y=g.scrollTop;
  if(!l.some(i=>i.id===foco))foco=(l.filter(i=>i.price<=(p.gold||0)&&!reason(i,p.id,p.level,s.equipment)).sort((a,b)=>RPVender.ganho(b,s)-RPVender.ganho(a,s))[0]||l[0])?.id||'';
  d.querySelector('.of-bolsa').lastChild.textContent=fmt(p.gold||0);d.querySelector('.lt-mochila>h3 small').textContent=String(l.length);d.querySelector('.lj-meu').setAttribute('aria-pressed',String(meu));
  g.replaceChildren(...PRATELEIRAS.map(([nome,cabe])=>{const q=l.filter(cabe);if(!q.length)return'';const x=el('section','lt-grupo'),c=el('div','lj-grade');c.append(...q.map(i=>casa(i,s)));x.append(el('h4','',nome),c);return x}).filter(Boolean));g.scrollTop=y;peca()
 }
 // de: morador de onde veio (põe o ‹) · alvo: id de um item ou nome de um espaço, para abrir já nele
 function abrir(de='',alvo=''){
  if(!inTown()){notify('O Ferreiro atende na praça da cidade.');return}
  if(!window.RPWorld?.live()){notify('Entre no mundo online para comprar.');return}
  d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela of-banca of-vender of-loja of-toca-fora';ocupado=false;meu=true;quantos=1;foco='';
  const i=alvo&&(book.get(alvo)||lista().find(i=>i.slot===alvo));if(i&&RPFontes.vende(i)){foco=i.id;meu=serve(i)}
  const cab=el('header'),ouro=el('b','of-bolsa');ouro.append(icAtrib('ouro'),fmt(p.gold||0));const x=button('×',()=>d.close(),'of-x');x.setAttribute('aria-label','Fechar');x.autofocus=true;cab.append(el('h2','','Loja'),ouro,x);RPOficios.deVolta(cab,de);
  const m=el('section','dp-lado lt-mochila'),h=el('h3','','À venda'),b=button('Só do meu herói',()=>{if(ocupado)return;meu=!meu;d.querySelector('.lt-rola').scrollTop=0;pinta()},'lj-meu');h.prepend(icAtrib('ouro'));h.append(el('small'),b);m.append(h,RPPassa.liga(RPJanela.rola(el('div','lt-rola'))));
  const l=el('section','dp-lado lt-balcao'),cena=el('div','lt-cena');Frontier.cena?.(cena,'w_blacksmith');l.append(cena,el('div','lj-peca'));
  const corpo=el('div','lt-corpo'),fim=el('div','lt-fim'),st=el('p','of-st');corpo.append(m,l);st.setAttribute('role','status');fim.append(st);
  d.append(cab,corpo,fim);d.onclose=null;if(!d.open)d.showModal();pinta();if(i)d.querySelector('.lj-casa[aria-pressed=true]')?.scrollIntoView({block:'center'})
 }
 setInterval(()=>{if(!aberto())return;if(!p||p.dead||!inTown())return d.close();if(!ocupado&&foto()!==visto)pinta()},300);
 return {abrir,aberto,lista}
})();
