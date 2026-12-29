// O que pegar na caçada, item por item, só para VIP (incluído em Armory, depois de wiki.js). Pedido do dono em 29/12/2026: "filtro de itens para as hunts o
// cara selecionar o que ele nao quer pegar especificamente ao invés de só 'comum incomum' pq tem pedras [...] eu quero que isso seja só para vips também".
// A lista é do que fica no chão: item novo, ou que o jogador nunca viu, entra na mochila até ele marcar. Lendário, Mítico, pet e peça de chefe nem aparecem:
// sempre entram. Épico só fica com dois toques, um por um. Quem decide é o servidor (premiar, servidor/filtro-de-itens.sql), então vale em qualquer aparelho.
// Vem antes da venda na caçada (venda-caca.js), que é de todos: o que fica no chão não entra, e do que entrou o herói vende o que estiver marcado lá.
// Quem não é VIP vê a lista e não muda nada.
const RPFiltro=window.RPFiltro=(()=>{
 const MATERIAL=/^(ferro-ritual|aco-estelar|pedra-da-guarda|selo-.+)$/,EPICO=3,ESPERA=900,CERTEZA=4000;
 const GRUPOS=[['joia','Jóias',i=>!!i.joia],['material','Pedras e materiais',i=>MATERIAL.test(i.id)],['espolio','Espólio',i=>!i.slot&&!i.joia&&!MATERIAL.test(i.id)],
  ['r0','Peças comuns',i=>i.slot&&rankOf(i)===0],['r1','Peças incomuns',i=>i.slot&&rankOf(i)===1],['r2','Peças raras',i=>i.slot&&rankOf(i)===2],['r3','Peças épicas',i=>i.slot&&rankOf(i)===3]];
 // `deixa`: ids que ficam no chão. `de`: a conta e o herói de quem é a lista. `mudei`: há mudança que o servidor ainda não tem.
 let d=null,deixa=new Set(),guardado='',de='',vip=false,falhou=0,pedindo=false,mudei=0,relogio=0,tentou=0,onde='',busca='',so=false,certeza='',chao=new Map(),farm=null,visto='';
 const dono=()=>(window.RPWorld?.user?.()||'local')+'/'+(p?.id||''),aberto=()=>!!d?.open&&d.classList.contains('of-filtro'),pronto=()=>de===dono(),nv=i=>i.level||i.minLevel||1;
 const fala=t=>{if(aberto())d.querySelector('.of-st').textContent=t||''};
 const quantos=n=>fmt(n)+(n===1?' item':' itens');
 // ── O servidor
 function recebeLista(a,q){vip=!!a.vip;guardado=JSON.stringify(a.deixa||[]);deixa=new Set(a.deixa||[]);de=q;falhou=0;visto=''}
 let ouve=null; // vip.js entra depois deste arquivo
 async function carrega(){
  ouve||=window.RPVip?.muda(v=>{if(vip===v||!pronto())return;vip=v;if(aberto())monta();pinta()}); // ganhou ou perdeu o VIP com o jogo aberto
  const q=dono();if(pedindo||!window.RPWorld?.live()||performance.now()-tentou<4000&&falhou)return;pedindo=true;tentou=performance.now();
  try{const a=await RPWorld.doing('filtro',{acao:'ver'});if(a.erro)throw Error(a.erro);if(q===dono()){recebeLista(a,q);chao=new Map()}}
  catch{falhou=1}finally{pedindo=false;visto='';if(aberto())monta();pinta()}
 }
 function agenda(ms=ESPERA){clearTimeout(relogio);relogio=setTimeout(salva,ms);fala('Salvando…')}
 async function salva(){
  clearTimeout(relogio);if(!mudei||!pronto())return;if(pedindo)return agenda(300);
  const vez=mudei,q=dono();pedindo=true;let volta=0;
  try{
   const a=await RPWorld.doing('filtro',{acao:'gravar',deixa:[...deixa]});
   if(q!==dono())return;
   if(a.erro){const era=JSON.parse(guardado);mudei=0;recebeLista({vip:false,deixa:era},q);if(aberto())monta();fala('Só VIP escolhe item por item.');return}
   if(vez===mudei){mudei=0;recebeLista(a,q);fala('Salvo. Vale a partir do próximo monstro.')}else volta=ESPERA
  }catch{volta=5000;fala('Não salvou. Tento de novo em alguns segundos.')}
  finally{pedindo=false;pinta();if(volta){clearTimeout(relogio);relogio=setTimeout(salva,volta)}}
 }
 // Trocou de herói ou de conta com algo por salvar: a mudança era do outro, e não vai para este.
 function confereDono(){if(de&&!pronto()){clearTimeout(relogio);mudei=0;de='';deixa=new Set();guardado='';certeza='';if(aberto())d.close()}}
 // ── A lista
 const hunts=()=>RPFontes.mundo().hunts,aqui=()=>{const z=Frontier.huntAt(p);return z&&hunts().find(h=>h.id===z.id)};
 function itens(){
  const z=hunts().find(h=>String(h.id)===onde),ids=z?RPFontes.naHunt(z):RPFontes.nasHunts();
  return [...ids].map(id=>book.get(id)).filter(i=>i&&(!so||deixa.has(i.id))&&(!busca||lower([i.name,i.subtype,rarities[rankOf(i)]?.name].map(v=>v&&RPIdioma.busca(v)).join(' ')).includes(busca)))
 }
 const ordem=(a,b)=>a.joia&&b.joia?(a.joia.tipo||'').localeCompare(b.joia.tipo||'')||rankOf(a)-rankOf(b):a.slot&&b.slot?nv(b)-nv(a)||a.name.localeCompare(b.name):rankOf(a)-rankOf(b)||a.sellGold-b.sellGold||a.name.localeCompare(b.name);
 // O que entra e depois é vendido sozinho, pela escolha de "Vender na caçada".
 function vende(i){
  const r=rankOf(i),m=window.RPVendaCaca?.marcados();if(!m?.size||r>2||p.locks?.['#'+i.id]||!(i.sellGold>0))return false;
  return m.has(i.slot?['comum','incomum','raro'][r]:i.joia?'joias':MATERIAL.test(i.id)?'':'espolio')
 }
 const barrado=()=>{if(vip&&pronto())return false;fala(!pronto()?'Espere a lista chegar do servidor.':'Só VIP escolhe item por item.');return true};
 function toca(i){
  if(barrado())return;const epico=rankOf(i)>=EPICO;
  if(!deixa.has(i.id)&&epico&&certeza!==i.id){certeza=i.id;linhas();fala('Épico: toque de novo para deixar no chão.');setTimeout(()=>{if(certeza===i.id){certeza='';if(aberto())linhas()}},CERTEZA);return}
  certeza='';deixa.has(i.id)?deixa.delete(i.id):deixa.add(i.id);mudou()
 }
 // O grupo inteiro que está na tela. "Deixar" nunca leva um Épico junto.
 function todos(l,fica){if(barrado())return;for(const i of l)fica?rankOf(i)<EPICO&&deixa.add(i.id):deixa.delete(i.id);certeza='';mudou()}
 function mudou(){mudei++;linhas();agenda()}
 let nos=new Map(),grupos=[];
 function linhas(){
  for(const [id,b] of nos){
   const i=book.get(id),fica=deixa.has(id),v=!fica&&vende(i);b.setAttribute('aria-checked',String(!fica));b.classList.toggle('fc-fica',fica);b.classList.toggle('fc-certeza',certeza===id);
   b.querySelector('.fc-diz').textContent=[i.slot&&'Nv. '+nv(i),i.sellGold>0&&fmt(i.sellGold)+' ouro',v&&'vende sozinho'].filter(Boolean).join(' · ');
   b.lastChild.textContent=certeza===id?'Deixar?':fica?'Deixa':'Pega'
  }
  for(const g of grupos){const n=g.l.filter(i=>deixa.has(i.id)).length;g.conta.textContent=n?fmt(n)+' no chão':fmt(g.l.length);g.pega.disabled=!n;if(g.deixa)g.deixa.disabled=g.l.every(i=>deixa.has(i.id)||rankOf(i)>=EPICO)}
  const s=d.querySelector('.fc-so');s.lastChild.textContent=fmt(deixa.size);s.setAttribute('aria-pressed',String(so));d.querySelector('.fc-chao').textContent=textoChao()
 }
 const textoChao=()=>{const n=[...chao.values()].reduce((a,b)=>a+b,0);return n?'Ficou no chão nesta caçada: '+quantos(n):''};
 function linha(i){
  const b=button('',()=>toca(i),'fc-item'),t=el('span','fc-txt');b.setAttribute('role','switch');b.dataset.id=i.id;b.style.setProperty('--rc',rarities[rankOf(i)]?.color||'#c2c7d1');b.setAttribute('aria-label',i.name+' · '+rarities[rankOf(i)]?.name);
  t.append(el('b','',i.name),el('small','fc-diz'));b.append(frame(i,null),t,el('span','fc-sim'));nos.set(i.id,b);return b
 }
 function monta(){
  if(!aberto())return;const R=d.querySelector('.fc-rola'),y=R.scrollTop;nos=new Map();grupos=[];R.replaceChildren();certeza='';
  d.classList.toggle('fc-so-ver',!vip||!pronto());
  const aviso=d.querySelector('.fc-aviso');aviso.hidden=vip&&pronto();aviso.lastChild.hidden=vip||!pronto();
  aviso.children[1].textContent=!pronto()?falhou?'O filtro não respondeu. Tento de novo em alguns segundos.':'Carregando a sua lista…':deixa.size?'Seu VIP acabou. O herói voltou a pegar tudo, e a sua lista ficou guardada.':'Escolher item por item é do VIP. Sem VIP o herói pega tudo, e a venda por raridade continua para todos.';
  const L=itens();
  for(const [k,nome,f] of GRUPOS){
   const l=L.filter(f).sort(ordem);if(!l.length)continue;const s=el('section','fc-grupo'),h=el('h4','',nome),conta=el('small'),a=el('span','fc-atalhos'),pega=button('Pegar tudo',()=>todos(l,false),'fc-atalho');
   const pode=l.some(i=>rankOf(i)<EPICO)?button(l.some(i=>rankOf(i)>=EPICO)?'Deixar até Raro':'Deixar tudo',()=>todos(l,true),'fc-atalho'):null;
   a.append(pega);if(pode)a.append(pode);h.append(conta,a);const g=el('div','fc-lista');g.append(...l.map(linha));s.dataset.grupo=k;s.append(h,g);R.append(s);grupos.push({l,conta,pega,deixa:pode})
  }
  if(!L.length)R.append(el('p','lt-nada',so&&!busca?'Nada fica no chão. O herói pega tudo.':'Nada com esse nome.'));
  linhas();R.scrollTop=y
 }
 function abrir(){
  if(typeof ready==='undefined'||!ready||!p)return;if(!window.RPWorld?.live()){notify('Entre no mundo online para usar o filtro.');return}
  confereDono();d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela of-banca of-filtro of-toca-fora';busca='';so=false;onde=String(aqui()?.id??'');
  const cab=el('header'),x=button('×',()=>d.close(),'of-x');x.setAttribute('aria-label','Fechar');x.autofocus=true;cab.append(el('h2','','O que pegar'),el('b','fc-vip','VIP'),x);
  const aviso=el('p','fc-aviso');aviso.append(el('b','fc-vip','VIP'),el('span'),button('Resgatar na Loja',()=>{d.close();RPVitrine.abrir()},'fc-loja'));
  const barra=el('div','fc-barra'),sel=document.createElement('select');sel.id='fc-onde';sel.setAttribute('aria-label','Onde cai');sel.add(new Option('Todas as hunts',''));for(const z of hunts())sel.add(new Option(z.name+' · '+z.level,String(z.id)));sel.value=onde;sel.onchange=()=>{onde=sel.value;monta();d.querySelector('.fc-rola').scrollTop=0};
  const q=document.createElement('input');q.type='search';q.id='fc-busca';q.placeholder='Buscar';q.setAttribute('aria-label','Buscar');q.autocomplete='off';q.oninput=()=>{busca=lower(q.value.trim());monta()};
  const s=button('No chão',()=>{so=!so;monta()},'fc-so');s.append(el('small'));s.title='Só o que fica no chão';barra.append(sel,q,s);
  const st=el('p','of-st');st.setAttribute('role','status');const pe=el('div','fc-pe');
  pe.append(st,el('p','fc-chao'),el('p','fc-nota','Lendário, Mítico, pet e peça de chefe sempre entram. Item novo também entra, até você marcar. O que fica no chão não vira ouro.'));
  d.append(cab,aviso,barra,RPPassa.liga(RPJanela.rola(el('div','fc-rola'))),pe);d.onpointerdown=null;d.onclose=()=>{salva()};if(!d.open)d.showModal();monta();if(!pronto())carrega()
 }
 // ── No Farm manager, acima de "Vender na caçada": primeiro o que entra, depois o que sai.
 function painel(){
  farm=el('div','vd');farm.id='rp-filtro';const h=el('h5','','O que pegar');h.append(el('b','fc-vip','VIP'));
  farm.append(h,button('Escolher item por item',abrir,'fc-abre'),el('small','pc-nota fc-diz'));visto='';return farm
 }
 function pinta(){
  if(!farm||!p)return;confereDono();if(!pronto()&&!farm.closest('[hidden]'))carrega();
  const n=pronto()?deixa.size:0,k=[de,vip,n,falhou].join('|');if(k===visto)return;visto=k;
  farm.querySelector('.fc-diz').textContent=pronto()&&!vip?'Só VIP. Sem VIP o herói pega tudo o que cai.':n?'Fica no chão: '+quantos(n)+'. O resto entra na mochila.':'O herói pega tudo o que cai.'
 }
 // Um prêmio do servidor: `deixados` são os itens que caíram e ficaram no chão.
 function recebe(r){if(!r?.deixados?.length)return;for(const id of r.deixados)chao.set(id,(chao.get(id)||0)+1);if(aberto())d.querySelector('.fc-chao').textContent=textoChao()}
 setInterval(()=>{if(!p||de&&!pronto())confereDono();else if(aberto()&&!pronto()&&falhou)carrega()},1500);
 return {abrir,aberto,painel,pinta,recebe,zera:()=>{chao=new Map()},deixa:()=>new Set(deixa),vip:()=>vip,salva}
})();
