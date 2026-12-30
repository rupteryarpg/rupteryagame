// Ofícios da casa (incluído em Armory). Cada morador fica com o seu serviço: o Ferreiro forja e encaixa jóias, a Encantadora
// mexe nos afixos e a Alquimista guarda a Poeira Estelar. As regras são do servidor (servidor/oficios.sql): aqui só se mostra
// a peça, o custo e a chance, se pede a ação e se toca o efeito (brilho na tela, faíscas e som) com o que o servidor respondeu.
// As linhas de cada peça ficam em p.joias[marca]: a (afixos da peça), sel (seladas), r (reencantes), el (elemento infundido),
// e (Energia do Ferreiro), s/p (encaixes e jóias) e en/pe (o encantamento e o que espera a escolha: ver encantos.js).
const RPOficios=window.RPOficios=(()=>{
 const MATERIAL=g=>g>=8?'nucleo-de-ruptura':g>=5?'aco-estelar':null;
 const NOME_EL={fire:'Fogo',ice:'Gelo',holy:'Sagrado',dark:'Sombrio',poison:'Veneno',magic:'Mágico',nature:'Natureza'};
 const COR_EL={fire:'#ff8a3d',ice:'#7fd8ff',holy:'#ffd75a',dark:'#e0566e',poison:'#8ee04f',magic:'#b77cff',nature:'#c9a35b'};
 const fmt=n=>Math.round(n).toLocaleString('pt-BR');
 const da=i=>i?.starTag&&p?.joias?.[i.starTag]||null;
 const conta=id=>rupteryaRPG.bag().filter(v=>v===id).length;
 const online=()=>!!window.RPWorld?.live();
 const nomeItem=id=>book.get(id)?.name||id;

 // Atributos da peça como o servidor conta (atributos_peca): tira as linhas do catálogo, põe as da peça e o elemento infundido.
 function peca(i){
  const j=da(i)||{};
  const origem=j.a||i?.afixos,af=j.forjaNova?origem:FORJA.reforcar(origem,i?.tier);
  if(!i?.stats||(!j.a&&!j.el&&!j.en&&!j.d&&!j.g&&af===origem))return i;
  let st=RPDefesas.daPeca(i.stats,j);
  if(af&&(i.afixos||j.forjaNova)&&!i.echo){const f=i.afixosFracao||1,neg={};
   for(const [k,v] of Object.entries(i.afixos||{}))neg[k]=typeof v==='number'?-v:Object.fromEntries(Object.entries(v).map(([e,n])=>[e,-n]));
   st=RPAfixos.somar(RPAfixos.somar(st,neg,f),af,f)}
  if(j.el&&i.slot==='weapon'){
   const soma=o=>Object.values(o||{}).reduce((a,b)=>a+b,0),el=Math.max(10,soma(st.elements)),bo=soma(st.bonus);
   st={...st,elements:{[j.el]:el},...(bo>0?{bonus:{[j.el]:bo}}:{})}
  }
  // O encantamento entra por último: o adicional dele não muda de tipo numa arma infundida.
  if(j.en)st=RPEncantos.somar(st,j.en);
  return {...i,stats:st,afixos:af,infusao:j.el||null,encanto:j.en||null}
 }
 const SELOS=Object.keys(RPEncantos.C.selos);

 // ─── efeito na tela: brilho, faíscas de pixel e o número do Poder ───
 let camada,solta=null;
 function efeito(tipo,o={}){
  const cores={forja:'#ffb347',joia:o.cor||'#9ee4ff',encanto:'#b77cff',falha:'#8a8a8a'};
  const cor=o.cor||cores[tipo]||'#ffd75a',falhou=tipo==='falha';
  window.RPSom?.oficio?.(o.som||(tipo==='forja'?'fundicao':tipo==='falha'?'forja-falha':tipo),tipo==='forja'?.9:.8);
  solta?.();camada?.remove();
  camada=el('div','of-brilho'+(falhou?' of-falha':''));camada.style.setProperty('--of-cor',cor);camada.setAttribute('role','status');
  const tela=document.createElement('canvas');tela.className='of-faiscas';
  const caixa=el('div','of-caixa');
  caixa.append(el('small','of-tipo',{forja:'Forja',joia:'Jóia encaixada',guarda:'Pedra gravada',encanto:'Encantamento',falha:'A forja falhou'}[tipo]||''),el('strong','of-titulo',o.titulo||''));
  if(o.linha)caixa.append(el('span','of-linha',o.linha));
  for(const [t,c] of o.linhas||[]){const l=el('span','of-linha',t);l.style.color=c;caixa.append(l)}
  const pw=el('div','of-poder');caixa.append(pw);
  camada.append(tela,caixa);document.body.append(camada);
  // Com a janela da forja aberta (dialog), só a camada de cima do navegador aparece na frente dela.
  if(camada.showPopover){camada.popover='manual';camada.showPopover()}
  // O Poder chega com a ficha nova do servidor: mostra antes → depois assim que ela muda.
  const antes=o.antes;
  setTimeout(()=>{const d=meuPoder();if(antes>0&&d>0&&!falhou){pw.append('Poder ',numeroPoder(antes),' → ',numeroPoder(d));if(d>antes)pw.append(el('b','of-ganho',' +'+fmt(d-antes)))}},450);
  faiscas(tela,cor,falhou);
  const fim=setTimeout(()=>{camada?.classList.add('of-sai');setTimeout(()=>camada?.remove(),600)},falhou?2200:o.linhas?.length>1?4200:3200);
  // Um toque fecha antes da hora, sem apertar o botão que está embaixo. O aviso anterior, se houver, já soltou os toques dele.
  const minha=camada,fecha=e=>{e.preventDefault();e.stopImmediatePropagation();clearTimeout(fim);minha.remove();if(e.type==='click')solta()};
  solta=()=>{for(const t of ['pointerdown','click'])removeEventListener(t,fecha,true);clearTimeout(prazo);solta=null};
  for(const t of ['pointerdown','click'])addEventListener(t,fecha,true);
  const prazo=setTimeout(()=>solta?.(),falhou?2700:3700);
 }
 // Faíscas quadradas (pixel art) que saltam do centro e caem; na falha, fumaça cinza que sobe.
 function faiscas(c,cor,falhou){
  const w=c.width=Math.floor(innerWidth/3),h=c.height=Math.floor(innerHeight/3),x=c.getContext('2d'),cx=w/2,cy=h/2;
  const ps=Array.from({length:falhou?26:90},(_,n)=>{const a=Math.random()*Math.PI*2,v=falhou?.2+Math.random()*.4:1+Math.random()*3.2;
   return {x:cx,y:cy,vx:Math.cos(a)*v,vy:falhou?-.3-Math.random()*.6:Math.sin(a)*v-1.6,t:0,vida:falhou?90:50+Math.random()*50,c:n%3?cor:'#fff6d8'}});
  let q=0;
  (function passo(){
   if(!c.isConnected||q++>160)return;
   x.clearRect(0,0,w,h);
   for(const s of ps){if(s.t++>s.vida)continue;s.x+=s.vx;s.y+=s.vy;if(!falhou){s.vy+=.06;s.vx*=.985}
    x.globalAlpha=1-s.t/s.vida;x.fillStyle=s.c;const t=falhou?2+s.t/18|0:1+(s.t<12);x.fillRect(s.x|0,s.y|0,t,t)}
   requestAnimationFrame(passo)
  })()
 }

 // De onde a janela foi aberta: a loja de um morador ('w_blacksmith'...), ou outra janela (uma função que a abre), põe um ‹ no cabeçalho, que volta
 // para lá. Aberta pela mochila, não tem.
 let origem='';
 function deVolta(cab,de=origem){
  if(!de)return;const b=button('‹',()=>{document.getElementById('kt-encanto')?.close();typeof de==='function'?de():Frontier.trade(de)},'of-volta');b.setAttribute('aria-label','Voltar');b.title='Voltar';cab.prepend(b)
 }
 // ─── janela (o mesmo diálogo das jóias, com moldura de madeira) ───
 function janela(titulo,texto){
  let d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela';
  const cab=el('header');cab.append(el('h2','',titulo));deVolta(cab);d.append(cab,el('p','of-texto',texto));
  const lista=RPPassa.liga(el('div','of-lista')),st=el('p','of-st');st.id='kt-enc-s';st.setAttribute('role','status');
  const x=button('Fechar',()=>d.close());x.id='kt-enc-x';
  d.append(lista,st,x);if(!d.open)d.showModal();
  return {d,lista,st}
 }
 const vestidas=()=>{const s=raw();return positions.map(k=>[k,book.get(s?.equipment?.[k])]).filter(([k,i])=>i&&i.slot&&i.slot!=='bag')};
 const bloqueio=(custo=0)=>!online()?'Entre no mundo online.':!inTown()?'Volte para a cidade.':p.gold<custo?'Ouro insuficiente.':'';
 function linha(i,titulo,texto){
  const r=el('div','mk-row of-row'),casa=el('span','rk-casa');casa.append(icon(i));
  const t=el('div','mk-txt');t.append(el('b','',titulo));if(texto)t.append(el('small','',texto));r.append(casa,t);return r
 }
 async function pedir(op,dados,b,st){
  b.disabled=true;st.textContent='…';
  const antes=meuPoder();
  try{const a=await RPWorld.doing(op,dados);if(a.erro){st.textContent=problem(a.erro);b.disabled=false;return null}refresh(true);return {a,antes}}
  catch{st.textContent='Sem resposta do servidor. Tente de novo.';b.disabled=false;return null}
 }

 // ─── bigorna e mesa: o palco de cada ofício, com encaixe para a peça ───
 // O palco é a arte de arte/oficios/bancadas.py (a própria casa, com a bigorna ou a mesa na frente), em 256 × 124 px de arte.
 // Tudo que fica por cima dele (encaixes, materiais, efeitos) é posto em px de arte e vira porcentagem, para escalar junto.
 const AW=256,AH=124,pc=(x,y,w,h)=>'left:'+x/AW*100+'%;top:'+y/AH*100+'%;width:'+w/AW*100+'%;height:'+h/AH*100+'%';
 const BANCA={
  forja:{peca:[113,38,30,30],mats:[[28,92],[64,92],[164,92],[200,92]],fx:[128,62],titulo:'Bigorna'},
  poeira:{peca:[113,63,30,30],vidro:[160,68,22,26],fx:[128,84],titulo:'Mesa da Alquimista'}
 };
 // Imbuimentos: ícone da ficha (atributos.webp) e o número do bônus. As regras ficam no servidor (cat_config 'imbuimento').
 const IMB={power:['atk','+3%','Dano'],critical:['crit','+3%','Crítico'],leech:['roubo','3%','Vampirismo'],physical:['physical','−6%','Físico'],
  element:['magic','−6%','Elemental'],death:['dark','−8%','Trevas'],mana:['mp','+4/2/1','Mana/s'],vitality:['hp','+3/s','Vida'],stride:['move','+5%','Passos'],freedom:['haste','−35%','Lentidão']};
 let banca=null; // {tipo, tag, onde:{slot}|{posicao}, escolha}
 const lentas=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 // As peças que podem ir para o encaixe: do corpo e da mochila (só equipamento).
 function pecas(tipo){
  const s=raw();if(!s)return [];const out=[];
  for(const k of positions){const i=book.get(s.equipment?.[k]);if(i?.slot&&i.slot!=='bag'&&!i.joia)out.push({i,onde:{slot:k},corpo:true})}
  (s.bag||[]).forEach((id,n)=>{const i=book.get(id);if(i?.slot&&i.slot!=='bag'&&!i.joia&&!i.pieces)out.push({i,onde:{posicao:n},corpo:false})});
  return tipo==='forja'?out.filter(x=>x.i.forge||x.i.tier===FORJA.graus||RPDefesas.defende(x.i)):tipo==='encanto'?out.filter(x=>RPEncantos.pode(x.i)):out
 }
 const chave=x=>x.i.starTag||JSON.stringify(x.onde);
 // A peça escolhida, achada de novo a cada desenho: a posição na mochila muda quando os materiais saem.
 function escolhida(tipo){const l=pecas(tipo);return banca&&l.find(x=>chave(x)===banca.chave)||null}
 function janelaBanca(tipo){
  let d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela of-banca of-'+tipo;RPPassa.liga(d,{dentro:true,se:()=>d.matches('.of-forja,.of-poeira')});
  const B=BANCA[tipo],cab=el('header'),ouro=el('b','of-bolsa');ouro.append(icAtrib('ouro'),fmt(p.gold||0));
  const x=button('×',()=>d.close(),'of-x');x.id='kt-enc-x';x.setAttribute('aria-label','Fechar');
  cab.append(el('h2','',B.titulo),ouro,x);deVolta(cab);
  const palco=el('div','of-palco'),tela=document.createElement('canvas');tela.className='of-fx';tela.width=AW;tela.height=AH;palco.append(tela);
  const st=el('p','of-st');st.id='kt-enc-s';st.setAttribute('role','status');
  d.append(cab,palco,el('div','of-info'),el('div','of-escolhas'),el('div','of-acoes'),el('div','of-bandeja'),st);
  if(!d.open)d.showModal();
  window.RPFolhas?.pede(tipo==='forja'?['aco-golpe','bt-ouro','brilho','po']:['brilho-arcano','bt-arcano']);
  return d
 }
 // Encaixe: um botão sobre o palco. Recebe a peça arrastada ou, no toque, a peça marcada na bandeja.
 function encaixe(palco,caixa,conteudo,rotulo,ao){
  const b=el('button','of-encaixe');b.type='button';b.style.cssText=pc(...caixa);b.setAttribute('aria-label',rotulo);if(conteudo)b.append(conteudo);else b.classList.add('of-vazio');
  b.onclick=ao;palco.append(b);return b
 }
 // Arrastar com o dedo ou o mouse (pointer events): solta sobre o encaixe para pôr a peça. Um toque sem arrastar só marca.
 function arrastavel(nodo,x,tipo,d){
  nodo.addEventListener('pointerdown',e=>{
   if(e.button>0)return;const x0=e.clientX,y0=e.clientY;let fantasma=null;
   const mexe=ev=>{if(!fantasma&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<8)return;
    if(!fantasma){fantasma=frame(x.i);fantasma.classList.add('of-fantasma');d.append(fantasma);d.querySelector('.of-encaixe')?.classList.add('of-espera')}
    fantasma.style.left=ev.clientX-d.getBoundingClientRect().left-21+'px';fantasma.style.top=ev.clientY-d.getBoundingClientRect().top-21+'px'};
   const solta=ev=>{removeEventListener('pointermove',mexe);removeEventListener('pointerup',solta);removeEventListener('pointercancel',solta);
    if(!fantasma)return;fantasma.remove();d.querySelector('.of-encaixe')?.classList.remove('of-espera');nodo.dataset.arrastou='1';
    const alvo=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.of-encaixe');if(alvo)poe(tipo,x)};
   addEventListener('pointermove',mexe);addEventListener('pointerup',solta);addEventListener('pointercancel',solta)
  })
 }
 function poe(tipo,x){banca={...banca,tipo,chave:chave(x),marcada:null,escolha:null};window.RPSom?.oficio?.(tipo==='forja'?'forja':tipo==='encanto'?'altar-peca':'joia',tipo==='encanto'?.9:.45);desenha(tipo)}
 function bandeja(d,tipo,atual){
  const caixa=d.querySelector('.of-bandeja');caixa.replaceChildren();
  for(const [corpo,nome,ic] of [[true,'Corpo','def'],[false,'Mochila','capacity']]){
   const l=pecas(tipo).filter(x=>x.corpo===corpo);if(!l.length)continue;
   const g=el('div','of-grupo');g.append(el('span','of-rot',''));g.firstChild.append(icAtrib(ic),nome);
   for(const x of l){
    const b=el('button','of-peca');b.type='button';b.append(frame(x.i));b.title=x.i.name;b.setAttribute('aria-label',x.i.name+(corpo?' · vestida':' · mochila'));
    b.setAttribute('aria-pressed',String(banca?.marcada===chave(x)||atual&&chave(atual)===chave(x)));
    b.onclick=()=>{if(b.dataset.arrastou){delete b.dataset.arrastou;return}
     // Toque: marca a peça; o encaixe pisca e o próximo toque nele põe. Sem nada no encaixe, já põe direto.
     if(!atual)return poe(tipo,x);banca={...banca,marcada:chave(x)};desenha(tipo)};
    arrastavel(b,x,tipo,d);g.append(b)
   }
   caixa.append(g)
  }
  if(!caixa.children.length)caixa.append(el('small','of-nada',tipo==='forja'?'Nenhuma peça para forjar.':'Nenhuma peça.'))
 }
 function desenha(tipo){
  if(tipo==='encanto')return altar();
  const d=document.getElementById('kt-encanto');if(!d?.open||!d.classList.contains('of-'+tipo))return;
  const palco=d.querySelector('.of-palco');for(const n of [...palco.children])if(!n.classList.contains('of-fx'))n.remove();
  d.querySelector('.of-bolsa').lastChild.textContent=fmt(p.gold||0);
  const x=escolhida(tipo),B=BANCA[tipo],marcada=banca?.marcada&&pecas(tipo).find(y=>chave(y)===banca.marcada);
  const ao=()=>{if(marcada)poe(tipo,marcada)};
  const e=encaixe(palco,B.peca,x?frame(x.i):null,x?x.i.name:'Encaixe da peça: arraste uma peça para cá',ao);
  if(marcada)e.classList.add('of-espera');
  bandeja(d,tipo,x);
  (tipo==='forja'?bigorna:mesa)(d,palco,x)
 }
 // Materiais em volta da bigorna: desenho, "tenho/preciso", aceso quando tem.
 function material(palco,pos,i,tem,precisa){
  const m=el('div','of-mat'+(tem>=precisa?' of-tem':''));m.style.cssText=pc(pos[0],pos[1],30,28);m.title=(i?.name||'')+': '+tem+' de '+precisa;
  const c=el('span','kt-art');if(i)c.append(icon(i));m.append(c,el('b','',fmt(Math.min(tem,99999))+'/'+fmt(precisa)));palco.append(m);return tem>=precisa
 }
 function ganhos(atual,prox){
  const k=l=>l.g+'/'+l.ic+'/'+l.nome,a=new Map(linhasItem(atual).map(l=>[k(l),l])),g=el('div','of-ganho');
  for(const l of linhasItem(prox)){const v=casas(l.v-(a.get(k(l))?.v||0));if(!v)continue;
   const c=el('span','fi-chip fi-sobe');c.style.setProperty('--c',l.cor);c.title=l.nome;c.append(icAtrib(l.ic),el('b','',(v>0?'+':'−')+Math.abs(v).toLocaleString('pt-BR')+l.un));g.append(c)}
  return g
 }
 function bigorna(d,palco,x){
  const info=d.querySelector('.of-info'),acoes=d.querySelector('.of-acoes'),st=d.querySelector('.of-st');info.replaceChildren();acoes.replaceChildren();d.querySelector('.of-escolhas').replaceChildren();
  const B=BANCA.forja,i=x?.i,f=i?.forge,j=da(i)||{},g=(i?.tier||0)+1,mat=f&&MATERIAL(g);
  // Os encaixes dos materiais ficam no chão mesmo sem peça, apagados, para mostrar o que a bigorna pede.
  const tem=i&&!f?[]:[material(palco,B.mats[0],book.get('ferro-ritual'),conta('ferro-ritual'),f?.ferro||0),
   mat?material(palco,B.mats[3],book.get(mat),conta(mat),1):true];
  if(i)guarda(d,x,j,st);
  if(!f){
   info.append(el('div','of-vazia',i?i.tier===FORJA.graus?'Forja máxima: +'+FORJA.graus:'Esta peça não vai para a forja':'Arraste uma peça para a bigorna'));
   const b=button('Forjar',()=>{},'of-acao');b.disabled=true;acoes.append(b);return
  }
  const e=j.e||0,chance=e>=100?1:f.chance,prox=book.get(stars.tagged(f.id,i.starTag));
  const grau=el('div','of-grau');grau.append(el('b','',i.tier?'+'+i.tier:'+0'),el('i','of-seta','→'),el('b','of-novo','+'+g));
  const meta=el('div','of-meta'),ch=el('span','of-chance'+(chance<1?' of-risco':''));ch.style.setProperty('--of-p',chance*100+'%');ch.title='Chance de dar certo';ch.append(el('b','',Math.round(chance*100)+'%'));meta.append(ch);
  if(g>=4){const en=el('span','of-energia');en.style.setProperty('--of-e',e+'%');en.title='Energia do Ferreiro: '+e+'/100. Com 100, o próximo grau não falha.';en.append(el('i'),el('b','',e+'/100'));meta.append(en)}
  if(g%3===0&&g<10){const ex=el('span','of-extra');ex.append(icAtrib('encaixe'),'+1');ex.title='Ganha um encaixe de jóia';meta.append(ex)}
  // linhasItem já chama stars.effective. Aplicar a marca aqui duplicaria o encanto.
  info.append(grau,ganhos(i,prox),meta);
  if(j.forjaNova){
   if([2,4,6,8].includes(g))meta.append(el('span','of-afixos','+1 afixo permanente'))
  }else if(Object.keys(j.a||i.afixos||{}).length&&FORJA.C.afixos[g]){
   const taxas=Object.keys(j.a||i.afixos).map(k=>FORJA.taxa(k,g)),a=Math.min(...taxas),z=Math.max(...taxas);
   const b=el('span','of-afixos','Afixos +'+(a===z?a:a+'–'+z)+'%');
   b.title='Bônus total sobre os afixos de origem, sem joias ou encantamentos.';meta.append(b)
  }
  const custo=el('span','of-custo'+(p.gold>=f.cost?'':' of-falta'));custo.append(icAtrib('ouro'),fmt(f.cost));
  const falta=!tem[0]?problem('sem_ferro'):!tem[1]?'Falta '+nomeItem(mat)+'.':bloqueio(f.cost);
  const b=button('Forjar',async()=>{
   const res=await pedir('forjar',x.onde.slot?{slot:x.onde.slot}:{posicao:x.onde.posicao,item:i.starBase||i.id},b,st);if(!res)return;
   const dt=res.a.detalhe||{};if(dt.marca)banca={...banca,chave:dt.marca};
   martelada(d,!dt.falhou,()=>{
    if(dt.falhou)efeito('falha',{titulo:i.name+' continua +'+(g-1),linha:'Energia do Ferreiro '+(dt.energia||0)+'/100'});
    else efeito('forja',{titulo:nomeItem(dt.item),linha:dt.r12?'✦ '+RUPNICAS[dt.r12-1][0]:dt.encaixe?'Novo encaixe de jóia!':f.gain,antes:x.corpo?res.antes:0});
    st.textContent='';desenha('forja')
   })
  },'of-acao');
  b.disabled=!!falta;if(falta){b.title=falta;st.textContent=falta}else st.textContent='';
  acoes.append(custo,b)
 }
 // Pedra da Guarda: a defesa que falta na peça, mais fraca do que a de uma que já caiu com as duas (defesas.js; operação `guarda` no servidor).
 function guarda(d,x,j,st){
  const i=x.i;if(!RPDefesas.defende(i)||j.d==='a'||j.g||!online())return;
  const C=RPDefesas.C.pedra,pedra=book.get(C.id),tem=conta(C.id),custo=RPDefesas.custo(i),depois=RPDefesas.daPeca(i.stats,{...j,g:1}),agora=RPDefesas.daPeca(i.stats,j),k=(depois.def||0)>(agora.def||0)?'def':'mdef';
  const c=el('div','of-guarda'),art=el('span','kt-art'),t=el('div','of-guarda-t');art.append(icon(pedra));
  t.append(el('b','','+'+fmt((depois[k]||0)-(agora[k]||0))+' '+(k==='def'?'def. física':'def. mágica')),el('small','',pedra.name+' '+fmt(tem)+'/1'));
  const preco=el('span','of-custo'+(p.gold>=custo?'':' of-falta'));preco.append(icAtrib('ouro'),fmt(custo));
  const falta=!tem?problem('sem_pedra'):bloqueio(custo),b=button('Gravar',async()=>{
   const res=await pedir('guarda',{...(x.onde.slot?{slot:x.onde.slot}:{posicao:x.onde.posicao}),item:i.starBase||i.id,...(i.starTag?{marca:i.starTag}:{})},b,st);if(!res)return;
   const dt=res.a.detalhe||{};if(dt.marca)banca={...banca,chave:dt.marca};
   martelada(d,true,()=>{efeito('guarda',{som:'joia',cor:k==='def'?'#a9cdf2':'#c3a4ff',titulo:i.name,linha:(k==='def'?'Defesa física':'Defesa mágica')+' gravada!',antes:x.corpo?res.antes:0});st.textContent='';desenha('forja')})
  },'of-acao');b.disabled=!!falta;b.title=falta||'Grava na peça a defesa que falta';
  c.append(art,t,preco,b);d.querySelector('.of-escolhas').append(c)
 }
 // ─── efeitos do palco: biblioteca pixelfx (RPOlympFX), no mesmo pixel do palco ───
 function toca(tela,lista,fim,LW=AW,LH=AH){
  const c=tela.getContext('2d'),F=window.RPOlympFX,t0=performance.now();c.imageSmoothingEnabled=false;
  const dur=Math.max(...lista.map(([n,,,de=0])=>de+((F?.efeitos[n]?.q?.at(-1)||30)*20)));
  (function passo(){
   const t=performance.now()-t0;c.clearRect(0,0,LW,LH);
   for(const [n,x,y,de=0,o={}] of lista){const a=F?.efeitos[n];if(!a||t<de)continue;const k=Math.floor((t-de)/20);if(k>=a.q.at(-1))continue;
    let q=0;while(a.q[q+1]<=k)q++;F.sprite(c,n,k,x,y,o)}
   if(t<dur&&tela.isConnected)requestAnimationFrame(passo);else{c.clearRect(0,0,LW,LH);fim?.()}
  })()
 }
 function martelada(d,deu,fim){
  const tela=d.querySelector('.of-fx'),[x,y]=BANCA.forja.fx;
  if(lentas())return fim();
  const m=el('i','of-martelo');d.querySelector('.of-palco').append(m);
  window.RPSom?.oficio?.('forja',.7);
  setTimeout(()=>toca(tela,[['aco-golpe',x,y+4],['bt-ouro',x-6,y+2,40],['bt-ouro',x+8,y,120,{flip:true}],deu?['brilho',x,y+6,160]:['po',x,y+10,120]],()=>{m.remove()}),260);
  setTimeout(fim,deu?620:520)
 }
 function imbuir(d,fim){
  const tela=d.querySelector('.of-fx'),B=BANCA.poeira,[x,y]=B.fx,v=B.vidro;
  if(lentas())return fim();
  // a Poeira sai do frasco em grãos e cai dentro da peça
  const c=tela.getContext('2d'),t0=performance.now(),vx=v[0]+v[2]/2,vy=v[1]+4,grao=Array.from({length:46},(_,n)=>({d:n*9+Math.random()*30,a:Math.random()*.6+.7,s:Math.random()*16-8}));
  window.RPSom?.oficio?.('encanto',.7);
  (function passo(){
   const t=performance.now()-t0;c.clearRect(0,0,AW,AH);
   for(const g of grao){const u=Math.min(1,Math.max(0,(t-g.d)/560));if(u<=0||u>=1)continue;const px=vx+(x-vx)*u+g.s*Math.sin(u*Math.PI),py=vy+(y-vy)*u-34*g.a*Math.sin(u*Math.PI);
    c.fillStyle=u<.85?(g.s>0?'#b48cf4':'#e6d8ff'):'#ffffff';c.globalAlpha=1-u*.4;c.fillRect(px|0,py|0,1+(u<.3),1)}
   c.globalAlpha=1;if(t<1000&&tela.isConnected)requestAnimationFrame(passo);else toca(tela,[['brilho-arcano',x,y+8],['bt-arcano',x,y-4,60]],null)
  })();
  setTimeout(fim,1050)
 }
// @include encantadora.js
 // ─── mesa da Alquimista: imbuimento ───
 function mesa(d,palco,x){
  const info=d.querySelector('.of-info'),esc=d.querySelector('.of-escolhas'),acoes=d.querySelector('.of-acoes'),st=d.querySelector('.of-st');
  info.replaceChildren();esc.replaceChildren();acoes.replaceChildren();
  const C=stars.config(),B=BANCA.poeira,po=stars.saldo();
  // Encaixe da Poeira: o frasco, cheio quando dá para pagar.
  const v=el('div','of-vidro'+(po>=C.poeira?' of-tem':''));v.style.cssText=pc(...B.vidro);v.title='Poeira Estelar: '+po+' de '+C.poeira;v.append(el('i'),el('b','',fmt(po)+'/'+C.poeira));palco.append(v);
  const i=x?.i;
  if(!i){info.append(el('div','of-vazia','Arraste uma peça para a mesa'));const b=button('Imbuir',()=>{},'of-acao');b.disabled=true;acoes.append(b);return}
  const cur=stars.passive(i),resta=stars.resta(i);
  const topo=el('div','of-imb-atual');
  if(cur){const t=el('span','of-relogio'+(resta<C.aviso?' of-fim':''));t.title='Tempo de caça que resta';t.append(icAtrib(IMB[cur][0]),el('b','',cur==='mana'?(x.corpo?'Total +'+stars.fonteAtiva()+'/s':'Mana/s'):IMB[cur][1]),stars.relogio(resta));topo.append(t)}
  else topo.append(el('span','of-sem','Sem imbuimento'));
  info.append(topo,el('small','of-dura','12 h de caça · só com a peça vestida'));
  const ops=stars.opcoes(i);if(!banca.escolha||!ops.includes(banca.escolha))banca.escolha=cur&&ops.includes(cur)?cur:ops[0];
  for(const k of ops){
   const [ic,num,nome]=IMB[k],b=el('button','of-imb');b.type='button';b.setAttribute('aria-pressed',String(banca.escolha===k));b.title=stars.nome(k)[0]+': '+stars.nome(k)[1];
   b.append(icAtrib(ic,'g'),el('b','',num),el('small','',nome));if(cur===k)b.append(el('i','of-ativo','✦'));
   b.onclick=()=>{banca.escolha=k;desenha('poeira')};esc.append(b)
  }
  const ouro=stars.goldCost(i),custo=el('span','of-custo');
  const cp=el('span',po>=C.poeira?'':'of-falta');cp.append(el('i','of-pingo'),fmt(C.poeira));const co=el('span',p.gold>=ouro?'':'of-falta');co.append(icAtrib('ouro'),fmt(ouro));custo.append(cp,co);
  const renova=cur===banca.escolha,falta=po<C.poeira?problem('sem_poeira'):bloqueio(ouro);
  const b=button(renova?'Renovar':cur?'Trocar':'Imbuir',async()=>{
   const res=await pedir('inscrever',{...x.onde,item:i.starBase||i.id,escolha:banca.escolha},b,st);if(!res)return;
   if(res.a.detalhe?.marca)banca={...banca,chave:res.a.detalhe.marca};
   imbuir(d,()=>{efeito('encanto',{titulo:i.name,linha:stars.nome(banca.escolha)[0]+' · 12 h de caça',cor:'#b48cf4',antes:x.corpo?res.antes:0});st.textContent='';desenha('poeira')})
  },'of-acao');
  b.disabled=!!falta;st.textContent=falta||(cur&&!renova?'Trocar apaga o imbuimento atual.':renova?'Renovar volta para 12 h, sem somar.':'');if(falta)b.title=falta;
  acoes.append(custo,b);
  // O Eco vestido continua despertando aqui, como antes (tempo e preço em eco.json).
  if(i.echoOf&&x.corpo){const w=stars.wait(),a=button(stars.awake(i)?'Desperto':'Despertar',()=>stars.despertar(x.onde.slot,i.id).then(()=>desenha('poeira')),'of-eco');a.disabled=!!w||stars.awake(i);if(!stars.awake(i)&&!w)a.append(icAtrib('ouro'),fmt(RPForca.C.ouro));a.title=w?'Nova ativação em '+stars.relogio(w/1000):'Dura '+RPForca.C.horas+' horas';acoes.append(a)}
 }
 function bancada(tipo,o){
  if(!p||!gameReady?.())return;
  banca={tipo,chave:banca?.tipo===tipo?banca.chave:null,marcada:null,escolha:null,selo:banca?.tipo===tipo?banca.selo:null};
  if(o?.slot||o?.posicao!==undefined){const x=pecas(tipo).find(y=>JSON.stringify(y.onde)===JSON.stringify(o.slot?{slot:o.slot}:{posicao:o.posicao}));if(x)banca.chave=chave(x)}
  tipo==='encanto'?janelaAltar():janelaBanca(tipo);desenha(tipo);window.RPSom?.oficio?.(tipo==='forja'?'forja':'encanto',.4);
  if(tipo==='poeira'&&online())RPWorld.doing('estrelas').then(()=>desenha('poeira')).catch(()=>{})
 }

 // Ferreiro: jóias das peças vestidas e fusão das que estão na mochila.
 function joias(){
  const {lista,st}=janela('Ferreiro · jóias','A mesma jóia vira dano do tipo na arma e na secundária e resistência nas outras peças. Três jóias da mesma cor vestidas rendem 25% a mais. Quatro iguais viram uma maior.');
  const res=RPJoias.ressoa(Object.fromEntries(vestidas()));
  if(res.length)lista.append(el('small','of-ressoa','Ressonância ativa: '+res.map(c=>RPJoias.C.cores[c].nome.replace(/^d[aeo] /,'')).join(', ')));
  for(const [k,i] of vestidas()){
   const j=RPJoias.da(i);if(!j)continue;
   const r=linha(i,i.name,RPJoias.texto(i));const b=button('Jóias',()=>RPJoias.abrir(i,{slot:k},joiaCtx),'rk-compra');r.append(b);lista.append(r)
  }
  const soltas=[...new Set(rupteryaRPG.bag().filter(id=>RPJoias.ler(id)))];
  for(const id of soltas){
   const q=conta(id),j=RPJoias.ler(id),r=linha(book.get(id),RPJoias.nome(id)+' ×'+q,RPJoias.efeito(j));
   if(RPJoias.podeFundir(book.get(id))){
    // Uma fusão, ou todas de uma vez: quantas dá para pagar com as que estão na mochila.
    const C=RPJoias.C,preco=C.fundir[j.tier-1],todas=Math.min(Math.floor(q/C.fusao),Math.floor(p.gold/preco));
    const funde=(txt,vezes)=>{const b=button(txt,async()=>{for(const x of r.querySelectorAll('button'))x.disabled=true;await RPJoias.fundir(id,joiaCtx,st,vezes);const fim=st.textContent;joias();document.getElementById('kt-enc-s').textContent=fim},'rk-compra');b.title=fmt(preco*vezes)+' ouro';b.disabled=!!bloqueio(preco);r.append(b)};
    funde('Fundir 4',1);if(todas>1)funde('Fundir '+todas*C.fusao,todas)
   }
   lista.append(r)
  }
  if(!lista.children.length)lista.append(el('small','','Nenhuma peça com encaixe. Elas caem dos monstros, e a forja abre encaixes no +3, +6 e +9.'));
 }

 // Infusão (Encantadora, só arma): troca o elemento da arma para sempre; 10 espólios da hunt do elemento e ouro.
 function infusao(){
  const {lista,st}=janela('Encantadora · elemento','A arma passa a golpear com o elemento escolhido.');
  const k='weapon',i0=book.get(raw()?.equipment?.weapon);if(!i0){lista.append(el('small','','Vista uma arma.'));return}
  const i=peca(i0),r=linha(i0,i0.name,i.infusao?'Agora: '+NOME_EL[i.infusao]:''),txt=r.querySelector('.mk-txt'),inf=el('div','of-linhas'),custo=100+30*(i0.level||1);
  for(const [e,mat] of Object.entries(ENCANTO.materiais)){
   const tem=conta(mat),b=button(NOME_EL[e]+' '+tem+'/10',async()=>{
    const res=await pedir('infundir',{slot:k,item:i0.starBase||i0.id,elemento:e},b,st);if(!res)return;
    efeito('encanto',{titulo:i0.name,linha:'Infundida com '+NOME_EL[e],cor:COR_EL[e],antes:res.antes});infusao()},'of-linha-b');
   b.style.color=COR_EL[e];const por=i.infusao===e?'Já infundida.':tem<10?'Faltam espólios: '+nomeItem(mat)+'.':bloqueio(custo);b.disabled=!!por;b.title=por||nomeItem(mat)+' · '+fmt(custo)+' ouro';inf.append(b)
  }
  txt.append(inf);lista.append(r)
 }

 const abrir=(o,peca,de='')=>{origem=de;return o==='forja'||o==='poeira'||o==='encanto'?bancada(o,peca):o==='joias'?joias():o==='infusao'?infusao():null};
 // Quando a mochila ou a carteira de Poeira mudam com a janela aberta, ela se desenha de novo.
 const atualiza=()=>{if(banca)desenha(banca.tipo)};
 return {abrir,peca,efeito,da,atualiza,deVolta}
})();
