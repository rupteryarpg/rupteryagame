// A Loja da conta (pedido do dono, 29/12/2026: "deixa a loja toda 'grátis' a pessoa entra e resgata o vip atualmente tudo de graça para testes").
// Incluído em Armory, depois de loja.js, que é a loja do Ferreiro (essa vende por ouro). Abre pelo botão Loja do alto da tela, em qualquer lugar do jogo.
// Quem dá, conta o tempo e recusa é o servidor (servidor/vitrine.sql, rp_loja): aqui só se mostra e se pede. Há um pedido ao abrir e um ao resgatar; mais nada.
// Produto novo (o founders pack, depois): uma linha em PRODUTOS, o desenho em arte/ui/vitrine.py e o ramo dele em loja_command. Enquanto não houver, a
// prateleira mostra o caixote coberto. O que o VIP dá vem do servidor (`da`), na ordem de lá; DA diz como cada coisa se chama.
const RPVitrine=window.RPVitrine=(()=>{
 const PRODUTOS={vip:{nome:'VIP',arte:0}};
 // [ícone da folha ferro-icones, nome, explicação, já está no jogo?]
 const DA={offline:[1,'12 horas de farm offline','Sem VIP são 6 horas.',()=>!!window.RPOffline],
  filtro:[0,'Filtro item por item nas caçadas','Você marca o que o herói pega e o que ele deixa no chão.',()=>!!window.RPFiltro],
  recompra:[10,'Recompra de poções','Ative vida e mana no Farm manager. Usa o seu ouro.',()=>!!window.RPFarm?.recompra],
  deposito:[29,'Depot com 60 espaços','Sem VIP são 30.',()=>true],
  bolsa:[10,'Bolsa trancada de graça','Tirar um item dela não custa ouro.',()=>true]};
 let d=null,loja=null,foco='vip',ocupado=false,fala='',ruim=false,ganhou=false,serie=0,relogio=0,quadro=0;const VISTO='rp-loja-vista';
 const vip=()=>window.RPVip?.ativo()?RPVip.ate():0,agora=()=>window.RPWorld?.relogio?.()??Date.now(),lingua=()=>document.documentElement.lang||'pt-BR';
 const quando=ms=>new Date(ms).toLocaleDateString(lingua(),{day:'2-digit',month:'2-digit',year:'numeric'})+' '+new Date(ms).toLocaleTimeString(lingua(),{hour:'2-digit',minute:'2-digit'});
 const falta=ms=>{const h=Math.max(1,Math.ceil((ms-agora())/36e5)),n=h>=48?Math.round(h/24):0;return n?'Faltam '+n+' dias':h===1?'Falta 1 hora':'Faltam '+h+' horas'};
 const peca=n=>{const i=el('i','lv-peca');i.style.setProperty('--n',n);i.setAttribute('aria-hidden','true');return i},icone=n=>{const i=el('i','lv-ic');i.style.setProperty('--i',n);i.setAttribute('aria-hidden','true');return i};
 // ---------- a loja da rua do mercado, com o lojista respirando ----------
 let gente=null; // o fundo (arte/entrada/vitrine-cena.webp) é do estilo; aqui só entra a pessoa
 function cena(c){
  const g=c.getContext('2d'),a=moradoresKit.gente.lojista.parado;gente??=Object.assign(new Image(),{src:a.src});g.imageSmoothingEnabled=false;
  if(!gente.complete||!gente.naturalWidth)return;g.clearRect(0,0,c.width,c.height);
  g.fillStyle='#242b2266';g.beginPath();g.ellipse(138,104,12,4,0,0,7);g.fill();g.save();g.translate(138,104);g.scale(-1,1);g.drawImage(gente,a.q[document.documentElement.dataset.rpAnimar==='nao'?0:Math.floor(performance.now()/143)%a.q.length]*a.w,0,a.w,a.h,a.dx,a.dy,a.w,a.h);g.restore()
 }
 // ---------- janela ----------
 function monta(){
  d=document.createElement('dialog');d.id='rp-vitrine';d.className='gd-win of-toca-fora';d.setAttribute('aria-label','Loja');document.body.append(d);
  const cab=el('header'),x=button('×',()=>d.close());x.dataset.fechar='';x.setAttribute('aria-label','Fechar');cab.append(el('h2','','Loja'),el('p','lv-selo','Tudo grátis nos testes'),x);
  const corpo=el('div','lv-corpo'),lado=el('section','lv-lado'),rua=el('div','lv-rua'),c=el('canvas','lv-cena'),ficha=el('section','lv-ficha');c.width=232;c.height=112;c.setAttribute('aria-hidden','true');
  ficha.setAttribute('aria-live','polite');rua.append(c);lado.append(rua,el('div','lv-estante'));corpo.append(lado,ficha);d.append(cab,corpo);
  d.addEventListener('close',()=>{clearInterval(relogio);cancelAnimationFrame(quadro);relogio=quadro=0});window.RPVip?.muda(()=>{if(d.open)pinta()})
 }
 function carta(id){
  const P=PRODUTOS[id],b=el('button','lv-carta');b.type='button';if(!P){b.classList.add('lv-fechada');b.disabled=true;const f=el('span','lv-friso');f.append(el('b','','Em breve'));b.append(peca(1),f);return b}
  const tem=id==='vip'&&vip();b.dataset.produto=id;b.setAttribute('aria-pressed',String(foco===id));const f=el('span','lv-friso');f.append(el('b','',P.nome),el('span','lv-preco'+(tem?' lv-tem':''),tem?'Ativo':loja?loja.gratis?'Grátis':'Em breve':'…'));b.append(peca(P.arte),f);b.onclick=()=>{foco=id;fala='';pinta()};return b
 }
 function pinta(){
  if(!d?.open)return;const ativo=vip(),gratis=!!loja?.gratis,dias=loja?.produtos?.vip?.dias;d.querySelector('.lv-selo').hidden=!gratis;
  const E=d.querySelector('.lv-estante');E.replaceChildren(...Object.keys(PRODUTOS).map(carta),carta(''));
  const F=d.querySelector('.lv-ficha'),t=el('h3','lv-nome'),l=el('ul','lv-da');t.append(el('b','','VIP'));if(dias)t.append(el('small','',dias+' dias para todos os heróis da conta'));
  for(const k of loja?.da||['offline','filtro','deposito','bolsa']){const x=DA[k];if(!x)continue;const li=el('li'),q=el('div'),n=el('b','',x[1]);q.append(n,el('small','',x[2]));li.append(icone(x[0]),q);if(!x[3]())li.append(el('em','','Em breve'));l.append(li)}
  const pe=el('div','lv-pe'),st=el('p','lv-st'+(ruim?' lv-ruim':''));st.setAttribute('role','status');let b;
  if(ativo){const v=el('div','lv-ativo');v.append(el('strong','',ganhou?'VIP resgatado!':'VIP ativo'),el('span','','Vale até'),el('b','',quando(ativo)),el('small','',falta(ativo)));pe.append(v)}
  else if(!loja){b=button(ruim?'Tentar de novo':'Abrindo a loja…',busca);b.disabled=!ruim}
  else if(!gratis){pe.append(el('p','lv-ate','O resgate grátis dos testes acabou.'));b=button('Em breve',()=>{});b.disabled=true}
  else{b=button('Resgatar grátis',resgata,'gd-ok');b.disabled=ocupado}
  st.textContent=fala;st.hidden=!fala;pe.append(st);if(b){b.classList.add('lv-botao');pe.append(b)}const lista=RPJanela.rola(el('div','lv-rola'));lista.append(l);F.replaceChildren(t,lista,pe);d.classList.toggle('lv-vip',!!ativo)
 }
 // ---------- pedidos ----------
 const recebe=r=>{if(!r||!r.produtos)return false;loja={gratis:r.gratis===true,produtos:r.produtos,da:r.da};window.RPVip?.receber(r.vip);window.RPFarm?.recompra(r.da?.includes('recompra'));return true};
 async function busca(){
  const s=++serie;ruim=false;fala='';loja=null;pinta();
  try{const r=await RPWorld.api('rp_loja','abrir');if(s!==serie)return;if(!recebe(r))throw 0}catch{if(s!==serie)return;ruim=true;fala='Sem resposta do servidor. Tente de novo.'}
  pinta()
 }
 async function resgata(){
  if(ocupado)return;ocupado=true;fala='';ruim=false;pinta();const s=++serie;
  try{
   const r=await RPWorld.api('rp_loja','resgatar',{produto:'vip'});recebe(r);
   if(r.ok){ganhou=true;log('Loja · VIP resgatado','good');window.RPSom?.raro?.();d?.classList.remove('lv-ganhou');void d?.offsetWidth;d?.classList.add('lv-ganhou')}
   else{ruim=true;fala=r.erro==='ja_tem'?'Sua conta já é VIP.':r.erro==='fechada'?'O resgate grátis dos testes acabou.':'Não foi possível agora.'}
  }catch{ruim=true;fala='Sem resposta do servidor. Tente de novo.'}
  finally{ocupado=false;if(s===serie)pinta()}
 }
 function abrir(){
  if(typeof ready==='undefined'||!ready||!p)return;if(!window.RPWorld?.live()){notify('Entre no mundo online para abrir a loja.');return}
  if(!d)monta();foco='vip';fala='';ruim=ganhou=false;d.classList.remove('lv-ganhou');if(!d.open)d.showModal();try{localStorage.setItem(VISTO,'1')}catch{}marca();
  const c=d.querySelector('.lv-cena');let antes=0;cancelAnimationFrame(quadro);const roda=t=>{if(!d.open)return;quadro=requestAnimationFrame(roda);if(t-antes>140){antes=t;cena(c)}};roda(performance.now());clearInterval(relogio);relogio=setInterval(()=>{if(vip()&&!ocupado)pinta()},60000);busca()
 }
 // O ponto de novidade no botão, até a loja ser aberta uma vez neste aparelho.
 function marca(){let v='1';try{v=localStorage.getItem(VISTO)}catch{}document.getElementById('lj-open')?.classList.toggle('lv-nova',!v)}
 return {abrir,marca,aberto:()=>!!d?.open}
})();
