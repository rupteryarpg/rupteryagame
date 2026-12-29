// Bolsa trancada (incluído em Armory, depois de depot.js). Pedido do dono em 24/12/2026: com a mochila cheia, a peça Épica ou melhor que cai não se
// perde, vai para cá. Tirar custa ouro por peça (quem diz quanto é o servidor) e é de graça com Premium; dá para tirar em qualquer lugar. Jogar
// fora não custa e pede um segundo toque. É da conta, como o depot. Abre pelo inventário e pelo depot. Servidor: servidor/bolsa-trancada.sql.
//  trancados: [item, marca ou null, 1, {j: jóias e linhas} ou null], na ordem em que caíram
const RPTrancada=window.RPTrancada=(()=>{
 let d=null,dados=null,foco=0,ocupado=false,buscando=false,visto='';
 const aberto=()=>!!d?.open&&d.classList.contains('of-trancada'),online=()=>!!window.RPWorld?.live(),lista=()=>dados?.trancados||[];
 const vale=i=>!!i?.slot&&rankOf(i)>=3; // a mesma regra de cat_config 'trancada'
 const moeda=(e,t)=>(window.rkCoin||((e,t)=>e.replaceChildren(t)))(e,t),foto=()=>JSON.stringify([raw()?.bag?.length,p.gold]);
 // Quantas há, nos botões que abrem a janela.
 function conta(){for(const b of document.querySelectorAll('.tr-abre')){const n=lista().length,t=b.querySelector('b');t.textContent=n?String(n):'';b.classList.toggle('tr-tem',n>0)}}
 async function busca(){
  if(buscando||!online())return;buscando=true;
  try{const a=await RPWorld.doing('trancada_abrir');if(a.erro)fala(problem(a.erro));else dados=a.detalhe}catch{fala('Sem resposta do servidor. Tente de novo.')}finally{buscando=false}
  conta();pinta()
 }
 function fala(t){const e=aberto()&&d.querySelector('.of-st');if(e)moeda(e,t||'')}
 async function mexe(op){
  const e=lista()[foco];if(ocupado||!e)return;ocupado=true;d.classList.add('dp-espera');let aviso='';const nome=RPDepot.itemDe(e)?.name||'';
  try{
   const a=await RPWorld.doing(op,{posicao:foco,item:e[0],...(e[1]?{marca:e[1]}:{})});
   if(a.erro)aviso=problem(a.erro);
   else{dados=a.detalhe;foco=Math.min(foco,Math.max(0,lista().length-1));window.RPSom?.fx?.('mochila',.6);refresh(true);
    aviso=op==='trancada_tirar'?nome+' na mochila.'+(a.detalhe.custo?' −'+fmt(a.detalhe.custo)+' ouro':''):'Jogou fora: '+nome+'.';log('Bolsa trancada · '+aviso,'good')}
  }catch{aviso='Sem resposta do servidor. Tente de novo.'}
  finally{ocupado=false;d?.classList.remove('dp-espera');conta();pinta();fala(aviso)}
  if(aviso===problem('mudou'))busca()
 }
 function peca(){
  const c=d.querySelector('.tr-peca'),e=lista()[foco],i=e&&RPDepot.itemDe(e);c.replaceChildren();c.hidden=!i;if(!i)return;
  const s=raw(),custo=dados.premium?0:dados.tirar,falta=custo-(p.gold||0),cheia=used(s?.bag)>=capacity(s?.equipment),acoes=el('div','tr-acoes');
  const tira=button('',()=>mexe('trancada_tirar'),'rk-compra tr-tira'),fora=button('Jogar fora',()=>{if(fora.dataset.ok)return mexe('trancada_descartar');fora.dataset.ok='1';fora.textContent='Confirmar';setTimeout(()=>{if(fora.isConnected){delete fora.dataset.ok;fora.textContent='Jogar fora'}},4000)},'tr-fora');
  moeda(tira,custo?'Tirar · '+fmt(custo)+' ouro':'Tirar de graça');tira.disabled=ocupado||falta>0||cheia;
  const nota=cheia?'Abra espaço na mochila para tirar.':falta>0?'Faltam '+fmt(falta)+' ouro para tirar.':'';
  const f=RPJanela.rola(el('div','tr-ficha'));f.append(RPDepot.com(e,()=>fichaDica(i)));acoes.append(tira,fora);c.append(f);if(nota){const n=el('p','tr-nota');moeda(n,nota);c.append(n)}c.append(acoes)
 }
 function pinta(){
  if(!aberto())return;visto=foto();const l=lista(),g=d.querySelector('.al-grade'),y=g.scrollTop;if(!l[foco])foco=0;
  d.querySelector('.of-bolsa').lastChild.textContent=fmt(p.gold||0);d.querySelector('.dp-lado h3 small').textContent=l.length+'/'+(dados?.limite||100);
  g.replaceChildren(...l.map((e,n)=>{
   const i=RPDepot.itemDe(e);if(!i)return'';const b=el('button','of-peca');b.type='button';b.style.setProperty('--rc',rarities[rankOf(i)]?.color||'#c2c7d1');RPDepot.com(e,()=>b.append(frame(i)));b.append(el('span','rw-cadeado'));
   b.setAttribute('aria-label',i.name);b.setAttribute('aria-pressed',String(n===foco));b.onclick=()=>{if(ocupado)return;foco=n;fala('');pinta()};return b}).filter(Boolean));
  if(!l.length)g.append(el('p','lt-nada',dados?'Nenhuma peça trancada.':'Abrindo...'));g.scrollTop=y;d.classList.toggle('tr-vazia',!l.length);peca()
 }
 function abrir(volta){
  if(!online()){notify('Entre no mundo online para abrir a bolsa trancada.');return}
  d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela of-banca of-trancada of-toca-fora';ocupado=false;foco=0;
  const cab=el('header'),ouro=el('b','of-bolsa');ouro.append(icAtrib('ouro'),fmt(p.gold||0));const x=button('×',()=>d.close(),'of-x');x.setAttribute('aria-label','Fechar');x.autofocus=true;
  cab.append(desenho(),el('h2','','Bolsa trancada'),ouro,x);RPOficios.deVolta(cab,typeof volta==='function'?volta:'');
  const corpo=el('div','tr-corpo'),s=el('section','dp-lado'),h=el('h3','','Peças valiosas');h.append(el('small'));s.append(h,RPPassa.liga(RPJanela.rola(el('div','al-grade'))));corpo.append(s,el('section','tr-peca'));
  const pe=el('div','dp-pe'),st=el('p','of-st');st.setAttribute('role','status');pe.append(st,el('p','dp-nota','Com a mochila cheia, a peça Épica ou melhor que cair vem para cá. A bolsa é da conta.'));
  d.append(cab,corpo,pe);d.onclose=null;if(!d.open)d.showModal();window.RPSom?.fx?.('mochila',.9);pinta();busca()
 }
 const desenho=()=>{const i=el('i','tr-arte');i.setAttribute('aria-hidden','true');i.style.backgroundImage='url('+FERREIRO_ARTE.src+')';i.style.setProperty('--n',FERREIRO_ARTE.nomes.indexOf('trancada'));return i};
 function botao(volta){const b=button('',()=>abrir(volta),'tr-abre');b.append(desenho(),el('span','','Bolsa trancada'),el('b'));b.title='Peças Épicas ou melhores que caíram com a mochila cheia';requestAnimationFrame(conta);return b}
 // O ouro ou a mochila mudaram com a janela aberta: o botão de tirar muda junto.
 setInterval(()=>{if(!aberto())return;if(!p)return d.close();if(!ocupado&&foto()!==visto)pinta()},300);
 // chegou: caiu peça nova · primeira: pergunta quantas há, uma vez por entrada no jogo
 return {abrir,aberto,botao,vale,conta,chegou:busca,primeira(){if(!dados)busca()},zera(){dados=null;conta()},dados:()=>dados}
})();
