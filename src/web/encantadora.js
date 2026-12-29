 // ─── Encantadora: a janela do altar (24/12/2026), incluída em oficios.js ───
 // À esquerda o altar em pixel art (arte/oficios/bancadas.py → encanto, 320 × 184), com a peça grande no centro e quatro pedras de runa: cada
 // bônus acende uma. À direita o inventário (corpo, mochila e selos): arrasta-se para o altar com o mouse; um toque também põe.
 // São dois sorteios: quantas pedras acendem e a raridade de cada uma. Tabelas em encantos.json (RPEncantos); quem sorteia é o servidor.
 const EW=320,EH=184,pcE=(x,y,w,h)=>'left:'+x/EW*100+'%;top:'+y/EH*100+'%;width:'+w/EW*100+'%;height:'+h/EH*100+'%';
 const ALTAR={peca:[138,70,44,44],selo:[91,127,24,24],fx:[160,92],runas:[[58,122],[97,64],[223,64],[262,122]]};
 const ORDEM=['weapon','offhand','helmet','chest','hands','legs','boots','neck','ring','ring2'];
 let rolando=false;
 // Sons do altar (ferramentas/som-altar.py). FRENTE = segundos de sopro antes da batida, para ela cair junto com a luz da pedra.
 const FRENTE=[0,0,0,.16,.26],soa=(k,v,o)=>window.RPSom?.oficio?.('altar-'+k,v,o),lado=n=>(ALTAR.runas[n][0]-160)/160*.7;
 const corRar=n=>rarities[n]?.color||'#c2c7d1',nomeRar=n=>rarities[n]?.name||'';
 const pontos=(q,cor)=>{const n=RPEncantos.C.quantos[q],s=el('span','al-pontos');s.setAttribute('aria-hidden','true');if(cor)s.style.setProperty('--c',cor);for(let i=0;i<4;i++)s.append(el('i',i<n?'al-on':''));return s};
 // Um bônus: ícone, texto na cor da raridade e o nome dela.
 function chipEn(l){
  const c=el('div','of-en');c.style.setProperty('--c',corRar(l.r));c.title=[RPEncantos.texto(l),nomeRar(l.r),RPEncantos.FAZ[l.k]].filter(Boolean).join(' · ');
  c.append(icAtrib(RPEncantos.icone(l.k,l.e)),el('b','',RPEncantos.texto(l)),el('small','',nomeRar(l.r)));return c
 }
 function carta(en,rotulo,poder){
  const c=el('div','al-carta'),h=el('div','al-topo'),L=RPEncantos.linhas(en);if(rotulo)h.append(el('b','al-rot',rotulo));
  if(en.q!=null){const q=el('span','al-q',nomeRar(en.q));q.style.setProperty('--c',corRar(en.q));h.append(q,pontos(en.q,corRar(en.q)))}
  c.append(h);for(const l of L)c.append(chipEn(l));
  if(poder){const w=el('small','al-poder','Poder ');w.append(numeroPoder(poder));c.append(w)}
  return c
 }
 // Poder do herói com `en` na peça vestida `x`, para comparar o atual e o novo.
 function poderCom(x,en){
  if(!x.corpo||!p?.joias?.[x.i.starTag])return 0;const antes=p.joias[x.i.starTag];
  try{p.joias[x.i.starTag]={...antes,en};return poderDe(fichaLocal(rupteryaRPG.prever(raw().equipment)))}catch{return 0}finally{p.joias[x.i.starTag]=antes}
 }
 function runa(palco,n,l){
  const [x,y]=ALTAR.runas[n],r=el('div','al-runa'+(l?' al-acesa':''));r.style.cssText=pcE(x-12,y-12,24,24);r.dataset.n=n;
  if(l){r.style.setProperty('--c',corRar(l.r));const f=el('span','kt-art');f.dataset.rank=l.r;f.append(icAtrib(RPEncantos.icone(l.k,l.e),'g'));r.append(f);r.title=RPEncantos.texto(l)+' · '+nomeRar(l.r)}
  palco.append(r);return r
 }
 // Dica do item na própria janela (a do inventário fica atrás do diálogo). Só com mouse.
 function comDica(b,i,d){
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse'||d.querySelector('.of-fantasma'))return;d.querySelector('.al-dica')?.remove();
   const t=el('div','rw-tip al-dica');t.append(fichaDica(i,{hint:'Arraste para o altar'}));d.append(t);
   const r=b.getBoundingClientRect(),c=d.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;
   t.style.left=Math.max(4,r.left-c.left-w-10)+'px';t.style.top=Math.max(4,Math.min(c.height-h-8,r.top-c.top-20))+'px'});
  for(const ev of ['pointerleave','pointerdown'])b.addEventListener(ev,()=>d.querySelector('.al-dica')?.remove())
 }
 // Arrastar com o mouse: solta em qualquer ponto do altar. No toque, o dedo rola a lista e um toque põe a peça.
 function puxa(b,mostra,d,ao){
  b.addEventListener('pointerdown',e=>{
   if(e.button>0||e.pointerType==='touch'||rolando)return;e.preventDefault();const x0=e.clientX,y0=e.clientY,palco=d.querySelector('.of-palco');let f=null;
   const mexe=ev=>{if(!f&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<6)return;
    if(!f){soa('tira',.45);f=mostra();f.classList.add('of-fantasma');d.append(f);palco.classList.add('al-espera')}
    const c=d.getBoundingClientRect();f.style.left=ev.clientX-c.left-21+'px';f.style.top=ev.clientY-c.top-21+'px'};
   const larga=ev=>{removeEventListener('pointermove',mexe);removeEventListener('pointerup',larga);removeEventListener('pointercancel',larga);
    if(!f)return;f.remove();palco.classList.remove('al-espera');b.dataset.arrastou='1';setTimeout(()=>delete b.dataset.arrastou,0);
    const r=palco.getBoundingClientRect();if(ev.type==='pointerup'&&ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom)ao()};
   addEventListener('pointermove',mexe);addEventListener('pointerup',larga);addEventListener('pointercancel',larga)
  });
  b.onclick=()=>{if(b.dataset.arrastou||rolando)return;ao()}
 }
 function inventario(d,atual){
  const lado=d.querySelector('.al-lado'),rola=lado.scrollTop;lado.replaceChildren();
  const grupo=(nome,ic,cls)=>{const g=el('section','al-grupo'),h=el('h3','',nome);h.prepend(icAtrib(ic));const grade=el('div','al-grade '+(cls||''));g.append(h,grade);lado.append(g);return grade};
  const todas=pecas('encanto');
  for(const [corpo,nome,ic] of [[true,'Corpo','def'],[false,'Mochila','capacity']]){
   const l=todas.filter(x=>x.corpo===corpo);if(!l.length)continue;if(corpo)l.sort((a,b)=>ORDEM.indexOf(a.i.slot)-ORDEM.indexOf(b.i.slot));const g=grupo(nome,ic);
   for(const x of l){
    const b=el('button','of-peca');b.type='button';b.append(frame(x.i));b.setAttribute('aria-label',x.i.name+(corpo?' · vestida':' · mochila'));b.setAttribute('aria-pressed',String(!!atual&&chave(atual)===chave(x)));
    // Peça já encantada: um ponto por bônus, na cor da raridade dele.
    const L=RPEncantos.linhas(da(x.i)?.en);if(L.length){const s=el('span','al-marca');for(const v of L){const i=el('i');i.style.setProperty('--c',corRar(v.r));s.append(i)}b.append(s)}
    puxa(b,()=>frame(x.i),d,()=>poe('encanto',x));comDica(b,x.i,d);g.append(b)
   }
  }
  const tem=SELOS.filter(id=>conta(id));
  if(tem.length){const g=grupo('Selos','estrela','al-selos');
   for(const id of tem){const i=book.get(id),b=el('button','of-peca of-peca-selo');b.type='button';b.append(frame(i),el('b','of-qtd',String(conta(id))));b.title=nomeItem(id);b.setAttribute('aria-label',nomeItem(id)+' · você tem '+conta(id));
    b.setAttribute('aria-pressed',String(banca.selo===id));puxa(b,()=>frame(i),d,()=>{banca.selo=banca.selo===id?null:id;soa(banca.selo?'selo':'tira',banca.selo?.9:.6);desenha('encanto')});g.append(b)}}
  if(!todas.length)lado.prepend(el('p','of-nada','Nenhuma peça para encantar.'));
  lado.scrollTop=rola
 }
 function janelaAltar(){
  let d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela of-banca of-encanto';rolando=false;
  const cab=el('header'),ouro=el('b','of-bolsa');ouro.append(icAtrib('ouro'),fmt(p.gold||0));
  const x=button('×',()=>d.close(),'of-x');x.id='kt-enc-x';x.setAttribute('aria-label','Fechar');cab.append(el('h2','','Encantadora'),ouro,x);deVolta(cab);
  const corpo=el('div','al-corpo'),cena=el('section','al-cena'),jan=el('div','al-vista'),palco=el('div','of-palco'),tela=document.createElement('canvas');
  tela.className='of-fx';tela.width=EW;tela.height=EH;palco.append(tela);jan.append(palco);
  const st=el('p','of-st');st.id='kt-enc-s';st.setAttribute('role','status');
  cena.append(jan,el('div','of-info'),el('div','of-acoes'),st,el('div','of-escolhas'));
  const lado=RPPassa.liga(el('aside','al-lado'),{dentro:true});lado.setAttribute('aria-label','Inventário');corpo.append(cena,lado);d.append(cab,corpo);
  if(!d.open)d.showModal();window.RPSom?.prepara?.('altar-');window.RPFolhas?.pede(['ca-arcano','brilho-arcano','bt-arcano','bt-ouro','brilho']);return d
 }
 // As chances: a mesma tabela serve aos dois sorteios (quantos bônus e a força de cada um).
 function tabelaSorte(selo){
  const t=el('div','al-sorte'),M=RPEncantos.C.mult;t.title='Dois sorteios: primeiro quantos bônus, depois a raridade de cada um'+(selo?'. '+nomeItem(selo)+' vale nos dois.':'.');
  const rot=el('div','al-rots');rot.append(el('small','','Chance'),el('small','','Bônus'),el('small','','Força'));t.append(rot);
  RPEncantos.chances(selo).forEach((c,n)=>{const b=el('span','of-rar'),f=el('span','al-forca');b.style.setProperty('--c',corRar(n));f.style.setProperty('--h',Math.round(M[n]/M[4]*100)+'%');f.append(el('i'));
   b.append(el('small','al-nome',nomeRar(n)),el('b',selo&&n?'al-sobe':'',c+'%'),pontos(n),f);t.append(b)});
  return t
 }
 function podeSair(i){
  const box=el('div','al-pode');
  for(const o of RPEncantos.podeSair(i)){
   const c=el('span','of-pool'),nome=o.k==='bonus'&&!o.e?'Adicional de outro tipo':o.k==='resist'?'Resistência a um tipo':RPEncantos.nome(o.k,o.e),ic=o.k==='bonus'&&!o.e?'magic':o.k==='resist'?'physical':RPEncantos.icone(o.k,o.e);
   c.title=[nome,'chance '+o.chance+'%',RPEncantos.FAZ[o.k]].filter(Boolean).join(' · ');
   const n=v=>RPEncantos.pct(o.k)?porCento(v):fmt(v);c.append(icAtrib(ic),el('span','al-nomeb',RPEncantos.curto(o.k,o.e)),el('b','',n(o.de)+'–'+n(o.ate)+(RPEncantos.pct(o.k)?'%':'')),el('small','',o.chance+'%'));box.append(c)
  }
  return box
 }
 function altar(){
  const d=document.getElementById('kt-encanto');if(!d?.open||!d.classList.contains('of-encanto')||rolando)return;
  const palco=d.querySelector('.of-palco'),info=d.querySelector('.of-info'),esc=d.querySelector('.of-escolhas'),acoes=d.querySelector('.of-acoes'),st=d.querySelector('.of-st');
  for(const n of [...palco.children])if(!n.classList.contains('of-fx'))n.remove();d.querySelector('.al-dica')?.remove();
  for(const n of [info,esc,acoes])n.replaceChildren();st.textContent='';d.querySelector('.of-bolsa').lastChild.textContent=fmt(p.gold||0);
  if(banca.selo&&!conta(banca.selo))banca.selo=null;const selo=banca.selo,x=escolhida('encanto'),i=x?.i;
  const e=el('button','of-encaixe al-peca'+(i?'':' of-vazio'));e.type='button';e.style.cssText=pcE(...ALTAR.peca);e.setAttribute('aria-label',i?i.name+': toque para tirar':'Altar: arraste uma peça para cá');
  if(i){e.append(frame(i));e.title=i.name}e.onclick=()=>{if(rolando||!i)return;soa('tira',.7);banca.chave=null;altar()};palco.append(e);
  const s=el('button','of-encaixe of-selo'+(selo?'':' of-vazio'));s.type='button';s.style.cssText=pcE(...ALTAR.selo);s.setAttribute('aria-label',selo?nomeItem(selo)+': toque para tirar':'Encaixe do selo (opcional)');
  s.title=selo?nomeItem(selo)+' · toque para tirar':'Selo (opcional): sobe a chance das raridades altas nos dois sorteios';if(selo)s.append(icon(book.get(selo)));s.onclick=()=>{if(rolando||!selo)return;soa('tira',.6);banca.selo=null;altar()};palco.append(s);
  inventario(d,x);
  const j=i&&da(i)||{},mostra=RPEncantos.linhas(j.pe||j.en);for(let n=0;n<4;n++)runa(palco,n,mostra[n]);
  if(!i){
   d.classList.remove('al-escolhe');   info.append(el('div','of-vazia','Ponha uma peça no altar'));esc.append(tabelaSorte(selo));
   const b=button('Encantar',()=>{},'of-acao');b.disabled=true;acoes.append(b);return
  }
  d.classList.toggle('al-escolhe',!!j.pe);if(j.pe)return escolhaEn(d,x,j);
  if(j.en)info.append(carta(j.en,i.name));else info.append(el('div','of-sem',i.name));
  esc.append(tabelaSorte(selo),podeSair(i));
  const ouro=RPEncantos.ouro(i),custo=el('span','of-custo'),co=el('span',p.gold>=ouro?'':'of-falta');co.append(icAtrib('ouro'),fmt(ouro));custo.append(co);
  if(selo){const cs=el('span');cs.append(icon(book.get(selo)),'1');cs.querySelector('.kt-icon').classList.add('of-mini');custo.append(cs)}
  const falta=!RPEncantos.pode(i)?problem('nao_encanta'):bloqueio(ouro);
  const b=button(j.en?'Encantar de novo':'Encantar',async()=>{
   rolando=true;const res=await pedir('encantar_rolar',{...x.onde,item:i.starBase||i.id,...(selo?{selo}:{})},b,st);if(!res){rolando=false;return}
   const dt=res.a.detalhe||{};if(dt.marca)banca={...banca,chave:dt.marca};
   revela(d,dt.novo,()=>{rolando=false;altar();
    if(!dt.pendente){const L=RPEncantos.linhas(dt.novo);efeito('encanto',{som:'altar-sela',titulo:nomeRar(dt.novo.q)+' · '+L.length+(L.length===1?' bônus':' bônus'),linhas:L.map(l=>[RPEncantos.texto(l),corRar(l.r)]),cor:corRar(Math.max(...L.map(l=>l.r))),antes:x.corpo?res.antes:0})}})
  },'of-acao');
  b.disabled=!!falta;if(falta){b.title=falta;st.textContent=falta}acoes.append(custo,b);
  if(i.slot==='weapon'&&x.corpo){const inf=button('Elemento',()=>infusao(),'of-eco');inf.title='Infusão: troca o elemento da arma';acoes.append(inf)}
 }
 // Os dois sorteios na tela: as pedras piscam até parar na quantidade; depois cada pedra acesa gira até a raridade e o bônus dela.
 // Um toque no altar adianta tudo.
 function revela(d,en,fim){
  const palco=d.querySelector('.of-palco'),tela=d.querySelector('.of-fx'),L=RPEncantos.linhas(en),st=d.querySelector('.of-st');
  palco.querySelectorAll('.al-runa').forEach(r=>r.remove());const R=ALTAR.runas.map((_,n)=>runa(palco,n));
  let pula=lentas(),acabou=false,hora=performance.now();
  // O relógio é um só: em aparelho lento os passos atrasados não esperam de novo, e o sorteio dura o mesmo em todos.
  const espera=ms=>new Promise(ok=>{hora+=ms;(function v(){pula||performance.now()>=hora?ok():setTimeout(v,30)})()});
  const adianta=()=>{pula=true};palco.addEventListener('pointerdown',adianta,{once:true});
  const icones=['atk','magic','sangra','crit','resist','hp','verdadeiro','habilidade','penetra'].map(k=>k==='resist'?'def':k);
  const acende=(r,l)=>{r.replaceWith(r=runa(palco,+r.dataset.n,l));return r};
  (async()=>{
   st.textContent='';palco.classList.add('al-gira');const carga=pula?null:soa('carga',.7);if(!pula)toca(tela,[['ca-arcano',ALTAR.fx[0],ALTAR.fx[1]+16],['ca-arcano',ALTAR.fx[0],ALTAR.fx[1]+16,420]],null,EW,EH);
   // 1º sorteio: quantas pedras acendem
   for(let v=0,ms=70;v<11&&!pula;v++,ms+=13){const n=1+(v%4);R.forEach((r,k)=>r.classList.toggle('al-quase',k<n));soa('giro',.4,{altura:.9+v*.02});await espera(ms)}
   if(pula)carga?.para();
   R.forEach(r=>r.classList.remove('al-quase'));
   // As pedras acendem uma a uma, cada batida uma nota acima.
   for(let k=0;k<L.length;k++){R[k].classList.add('al-viva');R[k].style.setProperty('--c',corRar(en.q));if(!pula)soa('runa',.8,{pan:lado(k),altura:2**([0,2,4,7][k]/12)});await espera(100)}
   st.textContent=nomeRar(en.q)+' · '+L.length+' bônus';await espera(320);let resto=-1;
   // 2º sorteio: a raridade e o bônus de cada pedra
   for(let n=0;n<L.length;n++){
    const l=L[n],r=R[n],[x,y]=ALTAR.runas[n],f=el('span','kt-art');r.replaceChildren(f);
    let gira=0;for(let v=0;v<8+l.r;v++)gira+=45+11*v;const batida=pula?null:soa('r'+l.r,.9,{pan:lado(n)*.6,em:Math.max(0,(hora+gira-performance.now())/1000-FRENTE[l.r])});
    for(let v=0,ms=45;v<8+l.r&&!pula;v++,ms+=11){f.dataset.rank=v%5;r.style.setProperty('--c',corRar(v%5));f.replaceChildren(icAtrib(icones[(v+n*3)%icones.length],'g'));soa('giro',.35,{pan:lado(n),altura:1+v*.025});await espera(ms)}
    // Quem adianta ouve uma batida só: a da melhor pedra que faltava.
    if(pula){batida?.para();resto=Math.max(resto,l.r)}
    acende(r,l).classList.add('al-parou');if(!lentas())toca(tela,[[l.r>2?'bt-ouro':'bt-arcano',x,y+6],...(l.r>3?[['brilho',x,y+14,60]]:[])],null,EW,EH);await espera(l.r>2?420:240)
   }
   palco.classList.remove('al-gira');palco.removeEventListener('pointerdown',adianta);if(resto>=0)soa('r'+resto,.9,{corta:FRENTE[resto]});await espera(300);if(!acabou){acabou=true;fim()}
  })()
 }
 // Peça com encantamento novo esperando: o jogador escolhe. Sem botão dourado: nenhum dos dois é o certo de antemão.
 function escolhaEn(d,x,j){
  const info=d.querySelector('.of-info'),st=d.querySelector('.of-st'),i=x.i,pa=poderCom(x,j.en),pn=poderCom(x,j.pe),duelo=el('div','of-duelo');
  const quer=novo=>async()=>{const res=await pedir('encantar_escolher',{...x.onde,item:i.starBase||i.id,novo},novo?bn:bv,st);if(!res)return;
   if(novo){const L=RPEncantos.linhas(j.pe);efeito('encanto',{som:'altar-sela',titulo:nomeRar(j.pe.q)+' · '+L.length+' bônus',linhas:L.map(l=>[RPEncantos.texto(l),corRar(l.r)]),cor:corRar(Math.max(...L.map(l=>l.r))),antes:x.corpo?res.antes:0})}else soa('volta',.9);altar()};
  const bv=button('Manter o atual',quer(false),'of-duas'),bn=button('Ficar com o novo',quer(true),'of-duas'),a=carta(j.en,'Atual',pa),n=carta(j.pe,'Novo',pn);
  if(pa&&pn&&pa!==pn)n.querySelector('.al-poder').append(el('i','of-sinal '+(pn>pa?'of-sobe':'of-desce'),(pn>pa?' ▲ ':' ▼ ')+fmt(Math.abs(pn-pa))));
  a.append(bv);n.append(bn);duelo.append(a,n);info.append(duelo);st.textContent='Ficar com o novo apaga o atual.'
 }
