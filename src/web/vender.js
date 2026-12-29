// Vender no Ferreiro (incluído em Armory, depois de cadeados.js). Pedido do dono em 24/12/2026: a mochila só aparece depois de tocar em Vender, dá
// para marcar vários itens de uma vez, e o balcão mostra quanto vai dar. De um lado a mochila, do outro o que está no balcão, com a barra de
// quantidade no que empilha. Nada vem marcado. Os atalhos põem no balcão uma raridade inteira ou o espólio, e pulam o que o jogador cuidou
// (encantada, forjada, imbuída, de chefe, de Eco) e a peça melhor que a do corpo (▲): essas só entram com um toque nelas. Trancado ou com jóia não
// entra. Equipamento e item acima de Raro sempre perguntam antes. "Cadeados" muda o toque: em vez de vender, tranca ou abre.
// O servidor confere cada posição (vender_lote, servidor/venda-de-tudo.sql): se uma mudou de lugar, nada é vendido.
const RPVender=window.RPVender=(()=>{
 const GRUPOS={peca:'Peças',espolio:'Espólio',outro:'Materiais e poções'},ATE=2,MATERIAL=/^(ferro-ritual|aco-estelar|nucleo-de-ruptura|pedra-da-guarda|selo-.+)$/; // atalho até Raro
 let d=null,L=[],vai=new Map(),nos=new Map(),trava=false,ocupado=false,visto='';
 const aberto=()=>!!d?.open&&d.classList.contains('of-vender')&&!d.classList.contains('of-loja'); // a loja usa a mesma moldura
 const preco=i=>i.kit?i.sellGold:Math.min(35,5+3*i.level),foto=()=>JSON.stringify([raw()?.bag,p.joias,p.locks]);
 const moeda=(e,t)=>(window.rkCoin||((e,t)=>e.replaceChildren(t)))(e,t);
 const joia=i=>i.starTag&&p?.joias?.[i.starTag];
 // O que o servidor recusa.
 const naoVai=i=>RPCadeado.trancado(i)?'Trancado. Abra o cadeado para vender.':joia(i)?.p?.length?'Tem jóia. Retire em Jóias antes de vender.':preco(i)<1?'O Ferreiro não compra este item.':'';
 const cuidou=i=>rankOf(i)>ATE||i.source||i.echoOf||i.premium||joia(i)?.en||joia(i)?.pe||/~\d+$/.test(i.starBase||i.id)||stars.resta(i)>0;
 // Quanto a peça melhoraria o herói se fosse vestida agora: o Poder a mais ou, na bolsa, os espaços a mais. Zero para a que não serve.
 const cabem=id=>book.get(id)?.stats?.capacity||0;
 function ganho(i,s){
  if(!i.slot||retired.has(i.slot)||reason(i,p.id,p.level,s.equipment))return 0;
  if(i.slot==='bag')return Math.max(0,cabem(i.id)-cabem(s.equipment.bag));
  let top=0;for(const k of i.slot==='ring'&&ring2Live?['ring','ring2']:[i.slot])try{top=Math.max(top,melhora(s,k,i.id))}catch{}return top
 }
 // k: chave que não muda quando a posição muda · n: posição · max: quantas iguais · t: grupo · livre: entra nos atalhos
 function lista(){
  const s=raw(),l=[],pilha=new Map(),iguais={};
  (s?.bag||[]).forEach((id,n)=>{
   const i=book.get(id),tem=pilha.get(id);if(!i)return;if(tem){tem.max++;return}
   const g=ganho(i,s),nao=naoVai(i),o={k:i.slot?id+'#'+(iguais[id]=(iguais[id]||0)+1):id,i,n,max:1,r:rankOf(i),v:preco(i),g,nao,livre:!nao&&!g&&!cuidou(i),
    t:i.slot?'peca':i.group==='Consumíveis'||i.joia||i.pet||MATERIAL.test(i.id)?'outro':'espolio'};
   l.push(o);if(!i.slot)pilha.set(id,o)
  });
  return l.sort((a,b)=>a.t!==b.t?0:a.t==='peca'?a.r-b.r||b.v-a.v||a.n-b.n:a.t==='espolio'?b.v*b.max-a.v*a.max:a.n-b.n)
 }
 const total=()=>{let n=0,v=0;for(const o of L){const q=vai.get(o.k)||0;n+=q;v+=q*o.v}return {n,v}};
 const itensTxt=n=>fmt(n)+(n===1?' item':' itens');
 function fala(t){const e=d?.querySelector('.of-st');if(e)moeda(e,t||'')}
 // Um toque: põe no balcão (o monte inteiro) ou tira. Com "Cadeados" ligado, tranca ou abre.
 function toca(o){
  if(ocupado)return;
  if(trava)return tranca(o);
  if(o.nao)return fala(o.nao);
  vai.has(o.k)?vai.delete(o.k):(vai.delete(o.k),vai.set(o.k,o.max));fala('');muda([o])
 }
 async function tranca(o){
  ocupado=true;d.classList.add('dp-espera');
  try{const a=await RPWorld.doing(RPCadeado.trancado(o.i)?'destrancar':'trancar',{posicao:o.n,item:o.i.starBase||o.i.id});if(a.erro)fala(problem(a.erro));else refresh(true)}
  catch{fala('Sem resposta do servidor. Tente de novo.')}
  finally{ocupado=false;d?.classList.remove('dp-espera');monta()}
 }
 // Várias de uma vez: `pecas` é [[posição, item, quantas], …], na mochila como está agora.
 function vende(){
  if(ocupado)return;monta();const l=L.filter(o=>vai.has(o.k)).map(o=>({o,q:vai.get(o.k)})),{n,v}=total();if(!l.length)return;
  RPCadeado.confirmarLote(l.map(({o,q})=>[o.i,q,o.v*q]),v,()=>manda(l),{pergunta:RPCadeado.bom,titulo:'Confirmar venda'})
 }
 async function manda(l){
  if(ocupado||!aberto())return;ocupado=true;d.classList.add('dp-espera');let aviso='';
  try{
   const a=await RPWorld.doing('vender_lote',{pecas:l.map(({o,q})=>[o.n,o.i.starBase||o.i.id,q])});
   if(a.erro)aviso=problem(a.erro);
   else{vai.clear();aviso=(a.detalhe.itens===1?'1 item vendido':fmt(a.detalhe.itens)+' itens vendidos')+' · +'+fmt(a.detalhe.ganho)+' ouro';log('Ferreiro · '+aviso,'good');window.RPSom?.coin?.();refresh(true)}
  }catch{aviso='Sem resposta do servidor. Tente de novo.'}
  finally{ocupado=false;d?.classList.remove('dp-espera');if(aberto()){monta();fala(aviso)}}
 }
 // Ficha do item na própria janela: com o mouse em cima; no toque, tocando no desenho da linha do balcão. O toque seguinte só fecha a ficha: o
 // fundo por baixo dela segura o toque, para não mexer no que está atrás.
 let dedo=false;const some=()=>{for(const e of d?.querySelectorAll('.al-dica,.al-fundo')||[])e.remove()};
 function ficha(b,i,dica){
  some();const t=el('div','rw-tip fi-caixa al-dica'+(dedo?' al-toque':''));t.append(fichaDica(i,{hint:dica}));
  if(dedo){const f=el('div','al-fundo');f.onclick=t.onclick=some;d.append(f);RPJanela.rola(t)}
  d.append(t);RPJanela.aoLado(d,t,b)
 }
 function comDica(b,o,dica){
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')ficha(b,o.i,dica())});
  for(const ev of ['pointerleave','pointerdown'])b.addEventListener(ev,e=>{if(ev==='pointerdown'||e.pointerType==='mouse')some()})
 }
 function casa(o){
  const b=el('button','of-peca');b.type='button';b.style.setProperty('--rc',rarities[o.r]?.color||'#c2c7d1');b.append(frame(o.i));RPCadeado.selo(b,o.i);
  if(o.max>1)b.append(el('b','of-qtd',String(o.max)));if(o.g>0)b.append(el('i','lt-melhor','▲'));if(o.nao)b.classList.add('lt-nao');
  b.onclick=()=>toca(o);comDica(b,o,()=>trava?RPCadeado.trancado(o.i)?'Toque para abrir o cadeado':'Toque para trancar':o.nao||(vai.has(o.k)?'Toque para tirar do balcão':'Toque para vender'));
  nos.set(o.k,b);return b
 }
 // A linha do balcão. O que empilha tem a barra: arraste até quantos quer vender.
 function linha(o){
  const r=el('div','lt-linha'),q=vai.get(o.k),nome=el('div','lt-nome'),ver=button('',()=>ficha(r,o.i,''),'lt-ver'),v=el('b','lt-v'),x=button('×',()=>toca(o),'lt-tira');
  r.style.setProperty('--rc',rarities[o.r]?.color||'#c2c7d1');ver.append(frame(o.i));ver.setAttribute('aria-label','Ver a ficha: '+o.i.name);nome.append(ver,el('span','',o.i.name));x.setAttribute('aria-label','Tirar do balcão: '+o.i.name);comDica(ver,o,()=>'');
  const valor=()=>moeda(v,fmt((vai.get(o.k)||0)*o.v)+' ouro');valor();
  if(o.max>1){
   const f=RPJanela.faixa(o.max,q,'Quantos vender: '+o.i.name),n=el('b','lt-q'),conta=()=>{n.textContent=f.value+'/'+o.max};conta();
   f.addEventListener('input',()=>{vai.set(o.k,f.valueAsNumber);conta();valor();pe()});const b=el('div','lt-barra');b.append(f,n);r.classList.add('lt-monte');r.append(nome,x,b,v)
  }else r.append(nome,v,x);
  return r
 }
 const atalhos=t=>t==='peca'?[0,1,2].map(r=>[rarities[r].name,rarities[r].color,L.filter(o=>o.t===t&&o.r===r&&o.livre)]):t==='espolio'?[[L.some(o=>o.t===t&&!o.livre)?'Até Raro':'Tudo','',L.filter(o=>o.t===t&&o.livre)]]:[];
 const cheio=l=>l.length&&l.every(o=>vai.get(o.k)===o.max);
 function monta(){
  if(!aberto())return;some();visto=foto();L=lista();
  const tem=new Map(L.map(o=>[o.k,o]));for(const [k,q] of vai){const o=tem.get(k);if(!o||o.nao)vai.delete(k);else if(q>o.max)vai.set(k,o.max)}
  const g=d.querySelector('.lt-rola'),y=g.scrollTop;nos.clear();g.replaceChildren();
  for(const [t,nome] of Object.entries(GRUPOS)){
   const l=L.filter(o=>o.t===t);if(!l.length)continue;
   const s=el('section','lt-grupo'),h=el('h4','',nome),a=el('span','lt-atalhos');h.append(el('small','',fmt(l.reduce((n,o)=>n+o.max,0))));
   for(const [nome,cor,q] of atalhos(t)){if(!q.length)continue;const b=button(nome,()=>{if(ocupado||trava)return;const on=cheio(q);for(const o of q)on?vai.delete(o.k):vai.set(o.k,o.max);fala('');muda()},'lt-atalho');b.lista=q;if(cor)b.style.setProperty('--rc',cor);b.append(el('small','',fmt(q.reduce((n,o)=>n+o.max,0))));a.append(b)}
   h.append(a);const c=el('div','al-grade');c.append(...l.map(casa));s.append(h,c);g.append(s)
  }
  if(!L.length)g.append(el('p','lt-nada','Mochila vazia. Volte com itens das caçadas.'));g.scrollTop=y;
  d.querySelector('.of-bolsa').lastChild.textContent=fmt(p.gold||0);d.querySelector('.lt-mochila>h3 small').textContent=used(raw()?.bag)+'/'+capacity(raw()?.equipment);
  muda()
 }
 // Só o que muda com um toque: as casas marcadas, os atalhos, o balcão e o total.
 function muda(quais){
  for(const o of quais||L){const b=nos.get(o.k),on=vai.has(o.k);b?.classList.toggle('lt-vai',on);b?.setAttribute('aria-pressed',String(on));b?.setAttribute('aria-label',o.i.name+(o.max>1?' · '+o.max+' unidades':'')+' · '+fmt(o.v)+' ouro'+(o.g>0?' · melhor que a sua':'')+(o.nao?' · '+o.nao:''))}
  for(const b of d.querySelectorAll('.lt-atalho'))b.setAttribute('aria-pressed',String(!!cheio(b.lista)));
  const g=d.querySelector('.lt-itens'),y=g.scrollTop,mais=quais?.length===1&&vai.has(quais[0].k),por=new Map(L.map(o=>[o.k,o]));
  g.replaceChildren(...[...vai.keys()].map(k=>linha(por.get(k))));if(!vai.size)g.append(el('p','lt-nada',trava?'Toque nos itens que não quer vender. Trancado também não é jogado fora nem anunciado.':'Toque nos itens que quer vender.'));
  g.scrollTop=mais?g.scrollHeight:y;d.querySelector('.lt-limpa').hidden=!vai.size;pe()
 }
 function pe(){
  const {n,v}=total(),b=d.querySelector('.lt-vende');moeda(d.querySelector('.lt-total b'),fmt(v)+' ouro');b.textContent=n?'Vender '+itensTxt(n):'Vender';b.disabled=!n||ocupado;
  d.classList.toggle('lt-vazio',!n);d.classList.toggle('of-toca-fora',!n) // tocar fora fecha, menos com algo no balcão: um toque errado perderia a escolha
 }
 function abrir(de=''){
  if(!inTown()){notify('O Ferreiro atende na praça da cidade.');return}
  if(!window.RPWorld?.live()){notify('Entre no mundo online para vender.');return}
  d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela of-banca of-vender';ocupado=trava=false;vai.clear();
  const cab=el('header'),ouro=el('b','of-bolsa');ouro.append(icAtrib('ouro'),fmt(p.gold||0));const x=button('×',()=>d.close(),'of-x');x.setAttribute('aria-label','Fechar');x.autofocus=true;cab.append(el('h2','','Vender'),ouro,x);RPOficios.deVolta(cab,de);
  const m=el('section','dp-lado lt-mochila'),hm=el('h3','','Mochila'),t=button('Cadeados',()=>{trava=!trava;d.classList.toggle('lt-travando',trava);t.setAttribute('aria-pressed',String(trava));fala('');muda()},'rk-cadeado-btn lt-trava');
  hm.prepend(icAtrib('capacity'));t.prepend(el('i'));t.title='Escolha o que não quer vender';t.setAttribute('aria-pressed','false');hm.append(el('small'),t);m.append(hm,RPPassa.liga(RPJanela.rola(el('div','lt-rola'))));
  const b=el('section','dp-lado lt-balcao'),cena=el('div','lt-cena'),hb=el('h3','','No balcão');Frontier.cena?.(cena,'w_blacksmith');hb.prepend(icAtrib('ouro'));hb.append(button('Tirar tudo',()=>{if(ocupado)return;vai.clear();muda()},'lt-limpa'));b.append(cena,hb,RPJanela.rola(el('div','lt-itens')));
  const corpo=el('div','lt-corpo');corpo.append(m,b);
  const st=el('p','of-st');st.setAttribute('role','status');const soma=el('div','lt-total');soma.append(el('span','','Você recebe'),el('b'));const fim=el('div','lt-fim');fim.append(st,soma,button('Vender',vende,'rk-compra lt-vende'));
  d.append(cab,corpo,fim);d.onpointerdown=e=>{dedo=e.pointerType!=='mouse';if(!e.target.closest('.al-fundo,.al-toque'))some()};d.onclose=null;if(!d.open)d.showModal();monta()
 }
 // A mochila mudou por fora (poção usada, item recebido): redesenha. Saiu da cidade: fecha.
 setInterval(()=>{if(!aberto())return;if(!p||p.dead||!inTown())return d.close();if(!ocupado&&foto()!==visto)monta()},300);
 return {abrir,aberto,lista,ganho,resumo:()=>(raw()?.bag||[]).length}
})();
