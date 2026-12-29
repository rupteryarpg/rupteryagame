// Chat do jogo (incluído em world-online.js; regras em servidor/chat.sql): abas Todos e Party.
//  · As falas novas vêm de carona no pedido do jogo: `leva` põe em `ch` o número da última que esta tela tem, `traz` recebe. Um pedido à parte só para
//    falar, silenciar e onde não há carona (arena da GvG).
//  · Tudo o que outro jogador escreve entra com textContent, nunca como HTML, e link não vira link. A lista tem translate=no: o idioma do jogo não mexe nela.
//  · Enter abre a escrita e envia, Esc volta ao jogo, Tab troca de aba. `tecla` é chamada por teclas.js, o primeiro a ouvir o teclado: o que se digita aqui
//    não chega às habilidades, às poções nem ao andar.
//  · Computador: janela pequena acima do painel de ações, do mesmo jeito das outras (armory.js → widget: arrasta, redimensiona, minimiza, Restaurar layout).
//    Celular: botão na barra de cima; a janela abre no alto, para o teclado do aparelho não cobrir a escrita.
const RPChat=window.RPChat=(()=>{
 const SAVE='rp-chat-v1',TAM=160,GUARDA=150,RITMO=1000,ABAS=['todos','party'];
 let cfg={ligado:true,fechado:false,aba:'todos'};try{cfg={...cfg,...JSON.parse(localStorage.getItem(SAVE)||'{}')}}catch{}
 if(!ABAS.includes(cfg.aba))cfg.aba='todos';
 const salva=()=>{try{localStorage.setItem(SAVE,JSON.stringify(cfg))}catch{}};
 const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n},bt=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
 const toque=()=>document.body.classList.contains('rp-touch');
 let falas=[],vistos=new Set(),ultimo=0,eu=null,mudos=new Map(),novas={todos:0,party:0};
 let vale=false,aberto=false,vendoMudos=false,serie=-1,minhaParty=null,pedido=0,resposta=0,ocupado=false,semServidor=0,ultimaFala=-1e9,refecha=false,relogio=0;

 // ───── A janela ─────
 const caixa=el('section');caixa.id='rp-chat';caixa.hidden=true;caixa.setAttribute('aria-label','Chat');
 const topo=el('header'),abas=el('div','ct-abas'),botoes={};abas.setAttribute('role','tablist');
 for(const [a,nome] of [['todos','Todos'],['party','Party']]){const b=botoes[a]=bt('ct-aba','',()=>troca(a));b.setAttribute('role','tab');b.append(el('span','',nome),el('b'));abas.append(b)}
 const verMudos=bt('ct-mudos','',()=>{vendoMudos=!vendoMudos;pinta()});verMudos.hidden=true;
 const fecha=bt('ct-x','×',()=>{aberto=false;campo.blur();mostra()});fecha.id='rp-chat-x';fecha.dataset.fechar='';fecha.setAttribute('aria-label','Fechar o chat');
 topo.append(abas,verMudos,fecha);
 const lista=el('div','ct-lista');lista.id='rp-chat-lista';lista.setAttribute('role','log');lista.setAttribute('aria-live','polite');lista.setAttribute('translate','no');lista.tabIndex=-1;
 const quem=el('div','ct-quem');quem.hidden=true;
 const aviso=el('small','ct-aviso');aviso.setAttribute('role','status');
 const form=el('form','ct-form'),campo=el('input'),envia=el('button','ct-envia','Enviar');campo.id='rp-chat-campo';campo.type='text';campo.maxLength=TAM;campo.autocomplete='off';campo.enterKeyHint='send';campo.setAttribute('aria-label','Mensagem');envia.type='submit';
 form.append(campo,envia);caixa.append(topo,lista,quem,aviso,form);document.getElementById('view').append(caixa);
 // Celular: o botão fica na barra de cima, ao lado do Menu.
 const botao=bt('small','',()=>{aberto=!aberto;if(!aberto)campo.blur();mostra()});botao.id='rp-chat-btn';botao.hidden=true;botao.title='Chat';botao.setAttribute('aria-label','Chat');const selo=el('b','ct-selo');botao.append(selo);document.querySelector('.topright').append(botao);

 const recados=el('div');recados.id='rp-chat-recados';recados.setAttribute('translate','no');document.body.append(recados);
 const dobrado=()=>!toque()&&caixa.classList.contains('rw-folded'),lendo=()=>!caixa.hidden&&!dobrado()&&!document.hidden;
 let assunto='',dicaVista='';
 function mostra(){
  vale=online&&cfg.ligado&&!!resposta&&!semServidor;
  const t=toque(),some=!vale||t&&!aberto;if(caixa.hidden!==some)caixa.hidden=some;if(some&&document.activeElement===campo)campo.blur();
  if(botao.hidden!==!vale)botao.hidden=!vale;
  if(lendo()){novas[cfg.aba]=0;if(recados.firstChild&&(t||cfg.aba==='party'))recados.replaceChildren()}
  const n=novas.todos+novas.party,s=[n,novas.todos,novas.party,cfg.aba,mudos.size,vendoMudos].join();
  if(s!==assunto){assunto=s;
   for(const a of ABAS){const b=botoes[a],c=b.lastChild;c.textContent=novas[a]?novas[a]>99?'99+':novas[a]:'';b.setAttribute('aria-selected',String(cfg.aba===a&&!vendoMudos));b.classList.toggle('ct-nova',!!novas[a])}
   selo.textContent=n?n>99?'99+':n:'';selo.classList.toggle('ct-da-party',!!novas.party);
   verMudos.hidden=!mudos.size;verMudos.textContent='Mudos '+mudos.size;verMudos.setAttribute('aria-pressed',String(vendoMudos))}
  const semParty=cfg.aba==='party'&&!partyState?.party_id,dica=semParty?'Entre numa party para falar aqui':t?'Escreva aqui':'Enter para conversar';
  if(dica!==dicaVista)campo.placeholder=dicaVista=dica;if(campo.disabled!==semParty){campo.disabled=envia.disabled=semParty}
  caixa.classList.toggle('ct-calmo',!t&&document.activeElement!==campo&&!caixa.matches(':hover')&&performance.now()-ultimaFala>9000);
  if(t&&!some)ajeita()
 }
 // Celular: entre a barra de cima e o teclado do aparelho. visualViewport é a parte da tela que o teclado deixou livre. Em pé, embaixo da vida, da mana
 // e do chefe, para dar para ler sem perder a luta de vista; se o teclado não deixar espaço para isso, encosta na barra.
 const fundo=q=>{const r=document.querySelector(q)?.getBoundingClientRect();return r?.height?r.bottom:0};
 function ajeita(){
  if(!toque()||caixa.hidden)return;
  const v=window.visualViewport,alto=v?.height||innerHeight,desce=v?.offsetTop||0,fim=desce+alto-4,barra=Math.max(fundo('.shell>header.top')||42,desce)+3;let cima=barra;
  if(innerHeight>innerWidth||screen.height>screen.width){const vida=Math.max(fundo('.xp-label'),fundo('#rp-chefe'))+3;if(vida>barra&&vida<alto/2&&fim-vida>=190)cima=vida}
  for(const [k,x] of [['--ct-cima',Math.round(cima)+'px'],['--ct-livre',Math.max(110,Math.round(fim-cima))+'px']])if(caixa.style.getPropertyValue(k)!==x)caixa.style.setProperty(k,x)
  caixa.classList.toggle('ct-baixo',fim-cima<175)
 }
 window.visualViewport?.addEventListener('resize',ajeita);window.visualViewport?.addEventListener('scroll',ajeita);

 // ───── A lista ─────
 const classe=id=>classes.find(c=>c.id===id)?.name||'',hora=s=>{const d=new Date(s*1000),n=x=>String(x).padStart(2,'0');return (Date.now()-d>72e6?n(d.getDate())+'/'+n(d.getMonth()+1)+' ':'')+n(d.getHours())+':'+n(d.getMinutes())};
 const fala=t=>window.RPIdioma?.T(t)??t,detalhe=f=>hora(f.em)+(f.nivel?' · Nv. '+f.nivel:'')+(f.classe?' · '+classe(f.classe):'');
 const noFim=()=>lista.scrollHeight-lista.scrollTop-lista.clientHeight<24;
 function linha(f){
  const l=el('p',f.autor===eu?'ct-minha':f.party?'ct-party':''),n=el('b','',f.nick);l.title=fala(detalhe(f));
  l.append(n,': '+f.texto);if(f.autor!==eu){l.classList.add('ct-toca');l.onclick=()=>escolhe(f)}return l
 }
 // A lista encolhe quando abre a barra de quem falou ou um aviso: quem estava na última fala continua nela.
 let colada=true;lista.addEventListener('scroll',()=>{colada=noFim()},{passive:true});new ResizeObserver(()=>{if(colada)lista.scrollTop=lista.scrollHeight}).observe(lista);
 const daAba=f=>f.party===(cfg.aba==='party');
 function pinta(){
  quem.hidden=true;lista.replaceChildren();
  if(vendoMudos&&!mudos.size)vendoMudos=false;
  if(vendoMudos)for(const [a,nick] of mudos){const l=el('p','ct-mudo');l.append(el('b','',nick),traduzido(bt('','Ouvir de novo',()=>silencia('ouvir',a,nick))));lista.append(l)}
  else{const l=falas.filter(daAba);lista.append(...l.map(linha));if(!l.length)lista.append(traduzido(el('p','ct-vazio',cfg.aba==='party'?partyState?.party_id?'Só a sua party lê o que é dito aqui.':'Entre numa party para falar aqui.':'Ninguém falou nas últimas 24 horas. Comece a conversa.')))}
  lista.scrollTop=lista.scrollHeight;mostra()
 }
 const traduzido=n=>{n.textContent=fala(n.textContent);return n};
 function troca(a){if(cfg.aba!==a||vendoMudos){cfg.aba=a;vendoMudos=false;novas[a]=0;salva();avisa('');pinta()}if(dobrado()){refecha=false;dobra()}}
 let apaga=0;function avisa(t){aviso.textContent=t;clearTimeout(apaga);if(t)apaga=setTimeout(()=>{aviso.textContent=''},5000)}
 // Tocar numa fala mostra quem disse e a opção de silenciar.
 function escolhe(f){
  const n=el('b','',f.nick),d=el('span','',detalhe(f)),sai=bt('','×',()=>{quem.hidden=true});sai.setAttribute('aria-label','Voltar');n.setAttribute('translate','no');
  // “Silenciar” sozinho já é, nas outras línguas, o botão do som.
  const cala=bt('ct-cala',fala('Silenciar este jogador').replace('Silenciar este jogador','Silenciar'),()=>silencia('silenciar',f.autor,f.nick));cala.setAttribute('translate','no');
  quem.replaceChildren(n,d,cala,sai);quem.hidden=false
 }
 async function silencia(op,autor,nick){
  quem.hidden=true;try{const r=await api('rp_chat',op,{autor});if(r?.erro){avisa(ERRO[r.erro]||'Não foi possível agora.');return}recebe(r?.ch);avisa(op==='silenciar'?'Você não vê mais o que '+nick+' escreve.':'Você voltou a ouvir '+nick+'.')}catch{avisa('Sem resposta do servidor. Tente de novo.')}
 }

 // ───── Chegada ─────
 function limpa(){falas=[];vistos.clear();ultimo=0;eu=null;mudos=new Map();novas={todos:0,party:0};minhaParty=null;vendoMudos=false;pinta()}
 function recebe(c){
  if(c==null)return;resposta=performance.now();semServidor=0;if(c===1)return;
  if(c.desligado){semServidor=performance.now()+300000;mostra();return}
  if(!Array.isArray(c.m)||!Number.isFinite(c.u))return;
  const inicio=Array.isArray(c.mudos);if(inicio){falas=[];vistos.clear();eu=c.eu??eu;mudos=new Map(c.mudos.filter(Array.isArray).map(([a,n])=>[a,String(n)]))}
  ultimo=Math.max(ultimo,c.u);const embaixo=noFim(),entrou=[];
  for(const f of c.m){
   if(!Array.isArray(f)||vistos.has(f[0])||mudos.has(f[2]))continue;vistos.add(f[0]);
   const v={id:f[0],party:!!f[1],autor:f[2],nick:String(f[3]??'').slice(0,18),classe:f[4],nivel:f[5]|0,em:+f[6]||0,texto:String(f[7]??'').slice(0,TAM)};falas.push(v);entrou.push(v)
  }
  if(!entrou.length&&!inicio)return;falas.sort((a,b)=>a.id-b.id);
  for(const a of [true,false]){const l=falas.filter(f=>f.party===a);if(l.length>GUARDA){const corta=new Set(l.slice(0,l.length-GUARDA));falas=falas.filter(f=>!corta.has(f))}}
  if(!inicio){ultimaFala=performance.now();for(const v of entrou){if(v.autor===eu)continue;const a=v.party?'party':'todos';if(lendo()&&cfg.aba===a&&!vendoMudos)continue;novas[a]++;if(v.party)recado(v)}}
  if(inicio||vendoMudos||!lista.querySelector('p:not(.ct-vazio)'))pinta();
  else{const l=entrou.filter(daAba);lista.append(...l.map(linha));while(lista.childElementCount>GUARDA)lista.firstChild.remove();if(embaixo||l.some(f=>f.autor===eu))lista.scrollTop=lista.scrollHeight;mostra()}
 }
 // Fala da party com a janela fechada ou na outra aba: aparece por 5 s. No computador, em cima da janela do chat; no celular, onde não tampa vida, chefe nem botões.
 function recado(f){
  const t=el('p');t.append(el('b','',f.nick),': '+f.texto);
  if(!toque()&&!caixa.hidden){const r=caixa.getBoundingClientRect();Object.assign(recados.style,{right:Math.max(6,innerWidth-r.right)+'px',bottom:innerHeight-r.top+5+'px'})}else recados.removeAttribute('style');
  recados.append(t);while(recados.childElementCount>2)recados.firstChild.remove();setTimeout(()=>t.remove(),5000)
 }

 // ───── Carona no pedido do jogo ─────
 let direto=0;const sessao=()=>{if(serie!==serial){serie=serial;direto=performance.now();limpa()}}; // outra conta ou outro herói: começa de novo
 function leva(packet){
  sessao();const t=performance.now();if(!cfg.ligado||t<semServidor||t-pedido<RITMO)return;pedido=t;packet.ch=ultimo
 }
 const traz=r=>{if(r&&'ch' in r)recebe(r.ch)};
 // Sem carona há 5 s (arena da GvG ou servidor sem o chat): pergunta à parte, de 4 em 4 s. Servidor sem o chat: tenta de novo dali a 5 minutos.
 async function pergunta(){
  if(ocupado)return;ocupado=true;const s=serial;try{const r=await api('rp_chat','ler',{ch:ultimo});if(s===serial&&online)recebe(r?.ch)}
  catch(e){if(/rp_chat/.test(e.message))semServidor=performance.now()+300000}finally{ocupado=false}
 }
 setInterval(()=>{
  if(online)sessao();const t=performance.now();if(online&&cfg.ligado&&t>semServidor&&t-Math.max(resposta,direto)>5000){direto=t-1000;pergunta()}
  mostra()
 },500);
 window.addEventListener('rp-idioma',()=>pinta());
 window.addEventListener('rp-party',()=>{
  const id=partyState?.party_id||null;if(id===minhaParty)return;
  if(minhaParty){falas=falas.filter(f=>!f.party);novas.party=0} // saiu: o que era da party some
  minhaParty=id;pinta()
 });

 // ───── Envio ─────
 const ERRO={devagar:'Muitas mensagens seguidas. Espere um pouco.',repetida:'Você acabou de mandar isso.',calado:'Você não pode falar no chat por enquanto.',sem_party:'Entre numa party para falar aqui.',fora_do_mundo:'Entre no mundo primeiro.',desligado:'O chat está desligado por enquanto.',cheio:'Você já silenciou 200 jogadores.'};
 let mandando=false;
 async function manda(){
  const texto=campo.value.trim(),aba=cfg.aba;if(mandando)return;if(!texto){campo.value='';volta();return}
  mandando=true;campo.value='';avisa('');if(!toque())volta();
  const perdeu=t=>{if(!campo.value)campo.value=texto;avisa(t)};
  try{const r=await api('rp_chat','falar',{aba,texto,ch:ultimo});if(r?.eu)eu=r.eu;
   if(r?.erro)r.erro==='vazio'?avisa('Escreva alguma coisa.'):perdeu(r.erro==='devagar'&&r.espera>1?'Muitas mensagens seguidas. Espere '+r.espera+' s.':ERRO[r.erro]||'Não foi possível enviar.');
   else{vendoMudos=false;recebe(r?.ch)}
  }catch{perdeu('Sem resposta do servidor. Tente de novo.')}finally{mandando=false}
 }
 form.onsubmit=e=>{e.preventDefault();manda()};
 // Quem minimizou a janela no computador continua com ela assim: o Enter abre só enquanto se escreve e ela fecha 4 s depois.
 const dobra=()=>caixa.querySelector('.rw-min')?.click();
 function abre(){
  if(!vale)return;if(cfg.aba==='party'&&!partyState?.party_id)cfg.aba='todos';
  vendoMudos=false;if(dobrado()){refecha=true;dobra()}pinta();campo.focus({preventScroll:true})
 }
 function volta(){
  campo.blur();if(!refecha)return;
  clearTimeout(relogio);relogio=setTimeout(()=>{if(refecha&&document.activeElement!==campo&&!dobrado()){dobra();refecha=false}},4000)
 }
 caixa.addEventListener('click',e=>{if(e.isTrusted&&e.target.closest('.rw-min'))refecha=false},true);
 campo.addEventListener('focus',()=>{keys={};pendingDir=null;caixa.classList.add('ct-escreve');clearTimeout(relogio);ajeita();mostra()});
 campo.addEventListener('blur',()=>{caixa.classList.remove('ct-escreve');mostra()});
 // Tocar no jogo devolve o teclado para ele.
 addEventListener('pointerdown',e=>{if(document.activeElement===campo&&!caixa.contains(e.target))volta()},true);
 // Botões do celular: o dedo não tira a escrita do campo (o teclado do aparelho não some ao enviar).
 caixa.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
 // Janela aberta, conversa de quest, lobby, mapa: ali o Enter é deles.
 const livre=e=>{const a=e.target;return !paused&&!mapOpen&&!document.body.classList.contains('kit-open')&&document.getElementById('rp-lobby')?.hidden!==false&&!document.querySelector('dialog[open],#rp-fala')&&!a?.closest?.('input,textarea,select,[contenteditable],#kt,#rp-online,#rp-hunt,#rp-estilo,#vt,#ol-guide,#ra-box')};
 // teclas.js chama antes de todos. Verdadeiro: a tecla era do chat e ninguém mais a recebe. O soltar da tecla sempre passa, para o herói parar.
 function tecla(e){
  if(e.type!=='keydown')return false;
  if(e.target===campo){
   if(/^F\d+$/.test(e.key||''))return false;
   e.stopImmediatePropagation();if(e.isComposing||e.keyCode===229)return true;
   if(e.key==='Escape'){e.preventDefault();volta()}else if(e.key==='Tab'){e.preventDefault();troca(cfg.aba==='todos'?'party':'todos')}
   return true
  }
  if(e.key!=='Enter'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!vale||toque()&&!aberto||!livre(e))return false;
  e.preventDefault();e.stopImmediatePropagation();abre();return true
 }
 document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
  if(cfg.fechado&&!toque())dobra();
  new MutationObserver(()=>{const f=caixa.classList.contains('rw-folded');if(!f&&!refecha)ultimaFala=performance.now();if(!toque()&&!refecha&&cfg.fechado!==f){cfg.fechado=f;salva()}if(!f){lista.scrollTop=lista.scrollHeight}mostra()}).observe(caixa,{attributes:true,attributeFilter:['class']})
 },0));
 return {leva,traz,tecla,ligado:()=>cfg.ligado,ligar(v){cfg.ligado=!!v;salva();if(!v){limpa();resposta=0}pedido=0;mostra()},estado:()=>({vale,party:partyState?.party_id||null,ultimo,eu,novas:{...novas},falas:falas.length,mudos:mudos.size})}
})();
