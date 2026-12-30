// Wiki do jogo (24/12/2026): todos os itens, com o monstro que solta, o nível dele e a chance por abate, e todos os monstros, com onde
// vivem e o que dão. Abre pelo livro na barra do topo, pelo item na mochila e pelo espaço vazio do herói. Entra em armory.js.
// As contas vêm de fontes.js, as mesmas do servidor. Comprar não é aqui: a loja é a do Ferreiro.
const RPWiki=window.RPWiki=(()=>{
 const slot=k=>i=>i.slot===k,mat=id=>/^selo-(comum|incomum|raro|arcano|lendario)$/.test(id)||['ferro-ritual','aco-estelar','nucleo-de-ruptura','pedra-da-guarda'].includes(id)||/^eco-.*-(vestigio|parte|trofeu)$/.test(id);
 const CATS=[['weapon','Armas','espada-da-vigilia',slot('weapon')],['offhand','Mão secundária','broquel-de-carvalho',slot('offhand')],['helmet','Capacetes','elmo-do-vigia',slot('helmet')],
  ['chest','Peitorais','cota-do-vigia',slot('chest')],['hands','Luvas','manoplas-do-vigia',slot('hands')],['legs','Coxas','grevas-do-vigia',slot('legs')],['boots','Botas','botas-do-vigia',slot('boots')],
  ['neck','Colares','gota-de-jade',slot('neck')],['ring','Anéis','anel-da-fagulha',slot('ring')],['bag','Bolsas','mochila-de-couro',isBag],['joia','Jóias','joia-prisma-3',i=>!!i.joia],['pet','Pets','pet-raposa',i=>!!i.pet],
  ['material','Materiais','selo-arcano',i=>mat(i.id)],['consumivel','Poções','pocao-de-vida',i=>i.group==='Consumíveis'],['espolio','Espólio','ovo-draconico',i=>!i.slot&&!i.joia&&!i.pet&&!mat(i.id)&&i.group!=='Consumíveis']]
  .map(([k,nome,icone,f])=>({k,nome,icone,f}));
 const GERAL=new Set(['joia','pet','material','consumivel','espolio','bag']); // sem filtro de herói
 const T={wiki:'Wiki',itens:'Itens',monstros:'Monstros',buscar:'Buscar',fechar:'Fechar',voltar:'Voltar',meu:'Meu herói',todos:'Todos os heróis',melhor:'Melhor que o meu',melhorCurto:'Melhor',cai:'Onde cai',nada:'Nada com esse nome.',nenhuma:'Nada aqui para este herói.',sempre:'Sempre',
  escolhe:'Toque num item para ver quem solta.',escolheMob:'Toque num monstro para ver o que ele dá.',ir:'Caçar',sala:'Sala de chefe',salas:'Salas de chefe',dungeon:'Dungeon',dungeons:'Dungeons',ruptura:'Ruptura Ativa',vida:'Vida',defende:'Defesa',bate:'Bate com',fraco:'Fraco a',imune:'Imune a',vive:'Onde vive',dele:'Espólio',atributos:'Atributos',equip:'Equipamento',mapa:'Também solta',porAbate:'chance por abate',eco:'Eco'};
 const nv=i=>i.level||i.minLevel||1,mt=()=>rupteryaRPG.monsterTypes,nomeMob=id=>(MOB_TYPES[id]?.name||mt()[id]?.name||id).replace(/^★\s*/,''),lvMob=id=>mt()[id]?.level||MOB_TYPES[id]?.level||1;
 // Bicho que só vive em dungeon vem no nível do herói: em vez de um número, a partir de quando a dungeon abre ("30+").
 const nvMob=id=>RPFontes.soDungeon(id)?RPDungeon.G.nivelMin+'+':RPFontes.lugares(id)[0]?.t==='ruptura'?RPRuptura.G.nivelMin+'+':lvMob(id);
 const chance=q=>{if(q>=.995)return T.sempre;if(q>=.01){const v=q*100;return (v<10?Math.round(v*10)/10:Math.round(v)).toLocaleString('pt-BR')+'%'}const n=1/q,e=10**Math.max(0,Math.floor(Math.log10(n))-1);return '1 em '+fmt(Math.round(n/e)*e)};
 // O nível na cor do que o monstro é para este herói, como na Casa de Caça.
 const faixaNivel=v=>v>p.level+8?'acima':v<p.level-25?'abaixo':'certo';
 const selo=(v,cls='wk-nv')=>{const b=el('small',cls,'Nv. '+v);b.dataset.nivel=faixaNivel(typeof v==='number'?v:parseInt(v));return b};
 let d,aba='itens',cat='weapon',heroi='mine',melhor=false,busca='',couro='',item=null,mob=null,volta=[],relogio=0,memoria=new Map();
 const existe=i=>!i.premium&&!(i.slot&&retired.has(i.slot))&&(memoria.has(i.id)?memoria.get(i.id):(memoria.set(i.id,!!RPFontes.de(i,75).length),memoria.get(i.id)));

 // Retrato: o quadro parado do monstro, com o pixel inteiro. Se não couber, aparece o rosto: distância do eixo e do pé, em pixels da folha.
 const FOCO={w_gryphon:[42,99],w_rider:[10,99],w_minotaur:[0,108],w_medusa:[-21,106],w_dragon:[-62,107],w_demon:[16,100],w_rainha:[9,48],w_rider_cripta:[10,72],w_gryphon_nuvens:[20,46],w_gryphon_aurora:[20,46],w_gryphon_solar:[20,46],
  w_satyr2:[10,64],w_satyr_ventos:[10,64],w_satyr1:[1,60],w_satyr3:[-2,60],w_gargoyle:[-18,48],w_gargoyle_solar:[-18,48],w_watcher:[5,54],w_eye:[5,54],w_cerberus:[20,36],w_drake:[-10,46]};
 function retrato(id,lado=44){
  const c=document.createElement('canvas'),a=RAW[id],u=a?.anims?.idle,im=imgs[id]?.idle;c.width=c.height=lado;c.className='wk-foto';c.setAttribute('aria-hidden','true');
  if(!u||!im)return c;const g=c.getContext('2d'),h=a.height||43,pe=a.foot||u.h;g.imageSmoothingEnabled=false;
  const cabe=h<=lado-4&&(a.width||0)<=lado+16,f=!cabe&&FOCO[id],y=f?Math.round(lado/2-(pe-f[1])):cabe?lado-3-pe:3-(pe-h),x=Math.round(lado/2-(a.ax??u.w/2)-(f?f[0]:0)),pinta=()=>g.drawImage(im,0,0,u.w,u.h,x,y,u.w,u.h);
  im.complete?pinta():im.addEventListener('load',pinta,{once:true});return c
 }
 const cena=(chave,cls='')=>{const c=el('span','ol-carta wk-cena'+(cls?' '+cls:''));c.dataset.floor=chave;c.setAttribute('aria-hidden','true');c.append(el('i'));return c};
 const comIcone=(ic,txt,cls)=>{const s=el('span',cls);s.append(icAtrib(ic),txt);return s};

 function monta(){
  d=document.createElement('dialog');d.id='rp-wiki';d.className='of-janela';d.setAttribute('aria-label',T.wiki);document.body.append(d);
  const cab=el('header'),abas=el('nav','wk-abas'),x=button('×',()=>d.close(),'of-x');x.setAttribute('aria-label',T.fechar);
  for(const [k,ic] of [['itens','atk'],['monstros','elite']]){const b=button('',()=>{aba=k;item=mob=null;volta=[];d.classList.remove('wk-vendo');desenha(true)});b.dataset.aba=k;b.append(icAtrib(ic),T[k]);abas.append(b)}
  const q=document.createElement('input');q.type='search';q.id='wk-busca';q.placeholder=T.buscar;q.setAttribute('aria-label',T.buscar);q.autocomplete='off';q.oninput=()=>{busca=lower(q.value.trim());item=mob=null;volta=[];desenha(true)};
  cab.append(el('h2','',T.wiki),abas,q,x);
  const corpo=el('div','wk-corpo'),cats=el('nav','wk-cats');cats.setAttribute('aria-label','Tipos de item');
  for(const c of CATS){const b=button('',()=>{cat=c.k;item=null;volta=[];limpaBusca();desenha(true)});b.dataset.cat=c.k;b.title=c.nome;b.setAttribute('aria-label',c.nome);const i=book.get(c.icone)||entries.find(c.f);if(i)b.append(icon(i));cats.append(b)}
  const meio=el('section','wk-meio'),topo=el('div','wk-topo'),sel=document.createElement('select');sel.id='wk-heroi';sel.setAttribute('aria-label','Herói');sel.onchange=()=>{heroi=sel.value;item=null;volta=[];if(heroi!=='mine')melhor=false;desenha(true)};
  const mais=button('',()=>{melhor=!melhor;item=null;volta=[];desenha(true)});mais.id='wk-melhor';mais.title=T.melhor;mais.append(el('i','wk-seta'),el('span','wk-longo',T.melhor),el('span','wk-curto',T.melhorCurto));
  topo.append(el('b','wk-titulo'),sel,mais);meio.append(topo,RPPassa.liga(el('div','wk-lista')));
  const ficha=el('aside','wk-ficha');ficha.setAttribute('aria-live','polite');corpo.append(cats,meio,ficha);d.append(cab,corpo);
  d.addEventListener('close',()=>{clearInterval(relogio);relogio=0});d.addEventListener('pointerdown',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})
 }
 // onde: {item, mob, cat, aba}
 function abrir(onde={}){
  if(typeof ready==='undefined'||!ready||!p)return;
  if(!d)monta();
  const sel=d.querySelector('#wk-heroi');sel.replaceChildren(new Option(T.meu+' · '+(extraNames[p.id]||p.c.name),'mine'),new Option(T.todos,'all'));for(const id of Object.keys(role))if(id!==p.id&&extraNames[id])sel.add(new Option(extraNames[id],id));
  const i=typeof onde.item==='string'?book.get(onde.item.split('~')[0])||book.get(onde.item):onde.item;
  aba=onde.aba||(onde.mob?'monstros':'itens');item=i||null;mob=onde.mob||null;volta=[];melhor=false;busca='';d.querySelector('#wk-busca').value='';
  if(onde.cat)cat=onde.cat;else if(i)cat=CATS.find(c=>c.f(i))?.k||cat;
  heroi=i&&i.slot&&!isBag(i)&&!permissions(i).includes(p.id)?'all':'mine';sel.value=heroi;
  tip.hidden=true;if(!d.open)d.showModal();d.classList.toggle('wk-vendo',!!(item||mob));desenha(true);if(item||mob)mostra()
 }
 const desenha=zera=>{lista(zera);ficha()};
 function lista(zera){
  const L=d.querySelector('.wk-lista'),y=zera?0:L.scrollTop;L.replaceChildren();d.dataset.aba=aba;
  for(const b of d.querySelectorAll('[data-aba]'))b.setAttribute('aria-pressed',String(b.dataset.aba===aba));
  for(const b of d.querySelectorAll('[data-cat]'))b.setAttribute('aria-pressed',String(!busca&&b.dataset.cat===cat));
  aba==='itens'?listaItens(L):listaMonstros(L);L.scrollTop=y
 }
 // A busca olha o jogo inteiro; o filtro de herói só vale nas categorias.
 function listaItens(L){
  const C=CATS.find(c=>c.k===cat),s=raw(),comHeroi=!busca&&!GERAL.has(cat),sel=d.querySelector('#wk-heroi'),mais=d.querySelector('#wk-melhor');
  sel.hidden=!comHeroi;mais.hidden=!!busca||GERAL.has(cat)||heroi!=='mine'||!s;mais.setAttribute('aria-pressed',String(melhor));
  let l=entries.filter(i=>(busca?lower([i.name,i.oldName,i.subtype,i.boss,rarities[rankOf(i)]?.name].map(v=>v&&RPIdioma.busca(v)).join(' ')).includes(busca):C.f(i))&&existe(i));
  if(comHeroi&&heroi!=='all'){const h=heroi==='mine'?p.id:heroi;l=l.filter(i=>!i.slot||isBag(i)||permissions(i).includes(h))}
  const ganho=new Map();
  if(melhor&&!mais.hidden){for(const i of l)try{const k=i.slot==='ring'&&ring2Live&&s.equipment.ring&&!s.equipment.ring2?'ring2':i.slot,r=projetar(s,k,i.id,Math.max(i.level,p.level));if(r.ganho>0)ganho.set(i,r.ganho)}catch{}l=l.filter(i=>ganho.has(i))}
  l.sort(cat==='joia'&&!busca?(a,b)=>(a.joia?.tipo||'').localeCompare(b.joia?.tipo||'')||rankOf(a)-rankOf(b):(a,b)=>nv(a)-nv(b)||rankOf(a)-rankOf(b)||a.name.localeCompare(b.name));
  d.querySelector('.wk-titulo').textContent=(busca?T.itens:C.nome)+' · '+l.length;
  if(!l.length){L.append(el('p','wk-nada',busca?T.nada:T.nenhuma));return}
  // Nada escolhido: a ficha ao lado já abre na melhor peça que o herói pode usar hoje.
  if(!item)item=[...l].reverse().find(i=>nv(i)<=p.level)||l[0];
  const g=el('div','wk-grade');
  for(const i of l){
   const b=button('',()=>ver({item:i},true),'wk-item');b.dataset.id=i.id;b.setAttribute('aria-pressed',String(item?.id===i.id));b.style.setProperty('--rc',rarities[rankOf(i)]?.color||'#c2c7d1');
   b.title=[i.name,rarities[rankOf(i)]?.name,i.slot&&'Nv. '+nv(i),ganho.has(i)&&'▲ '+fmt(ganho.get(i))+' Poder'].filter(Boolean).join(' · ');b.setAttribute('aria-label',b.title);
   b.append(frame(i,null));if(i.slot){const n=el('small','wk-num'+(nv(i)>p.level?' wk-alto':''),String(nv(i)));b.append(n)}if(ganho.has(i))b.append(el('i','wk-seta'));
   g.append(b)
  }
  L.append(g)
 }
 function listaMonstros(L){
  const M=RPFontes.mundo(),vistos=new Set();let n=0;d.querySelector('#wk-heroi').hidden=d.querySelector('#wk-melhor').hidden=true;
  // Armadura: mostra só quem segura golpe físico ou só quem segura magia. O herói rende mais em quem não segura o golpe dele.
  {const c=el('div','wk-armadura');c.setAttribute('role','group');c.setAttribute('aria-label',T.defende);for(const [k,ic,nome] of [['','elite','Todos'],['f','def',RPDefesas.NOME.f],['m','mdef',RPDefesas.NOME.m]]){const b=button('',()=>{couro=k;mob=null;desenha(true)});b.append(icAtrib(ic),nome);b.setAttribute('aria-pressed',String(couro===k));if(k)b.title=RPDefesas.DICA[k];c.append(b)}L.append(c)}
  // Nada escolhido: o monstro mais perto do nível do herói.
  if(!mob)mob=M.hunts.filter(z=>!busca||lower(RPIdioma.busca(z.name)).includes(busca)||z.spawns.some(a=>lower(RPIdioma.busca(nomeMob(a[1]))).includes(busca))).flatMap(z=>z.spawns.map(a=>a[1]).filter(id=>!busca||lower(RPIdioma.busca(z.name)).includes(busca)||lower(RPIdioma.busca(nomeMob(id))).includes(busca))).filter(id=>!couro||RPDefesas.armadura(id)===couro).sort((a,b)=>Math.abs(lvMob(a)-p.level)-Math.abs(lvMob(b)-p.level))[0]||(busca&&[...M.chefes,...M.rupturas].find(id=>lower(RPIdioma.busca(nomeMob(id))).includes(busca)))||null;
  const grupo=(chave,nome,nivel,ids,sala)=>{
   const casa=busca&&lower(nome).includes(busca),l=ids.filter(id=>(!busca||casa||lower(RPIdioma.busca(nomeMob(id))).includes(busca))&&(!couro||RPDefesas.armadura(id)===couro)).sort((a,b)=>lvMob(a)-lvMob(b));if(!l.length)return;
   const g=el('section','wk-hunt'),h=el('h3','');if(chave)h.append(cena(chave));h.append(el('b','',nome));if(nivel)h.append(selo(nivel));g.append(h);const grade=el('div','wk-bichos');
   for(const id of l){vistos.add(id);const b=button('',()=>ver({mob:id},true),'wk-bicho');b.dataset.mob=id;b.setAttribute('aria-pressed',String(mob===id));b.append(retrato(id,60),el('b','',nomeMob(id)),selo(nvMob(id)));{const a=RPDefesas.armadura(id);if(a){const s=icAtrib(a==='f'?'def':'mdef','wk-couro');s.title=RPDefesas.NOME[a];b.append(s);b.setAttribute('aria-label',nomeMob(id)+' · Nv. '+nvMob(id)+' · '+RPDefesas.NOME[a])}}if(sala)b.classList.add('wk-chefe');grade.append(b)}
   g.append(grade);L.append(g)
  };
  for(const z of M.hunts)grupo(z.key,z.name,z.level,[...new Set(z.spawns.map(a=>a[1]))]);
  grupo('',T.salas,'',M.chefes,true);grupo('',T.ruptura,'',M.rupturas,true);
  const so=[...M.onde].filter(([,l])=>l.every(o=>o.t==='dungeon')).map(([id])=>id);if(so.length)grupo('',T.dungeons,'',so);
  n=vistos.size;d.querySelector('.wk-titulo').textContent=T.monstros+' · '+n;if(!n)L.append(el('p','wk-nada',T.nada))
 }
 // Abre outra ficha. Da lista, começa de novo; de dentro de uma ficha, guarda o caminho de volta e a lista acompanha.
 function ver(alvo,daLista){
  if(daLista)volta=[];else if(item||mob)volta.push({aba,cat,item,mob});
  item=alvo.item||null;mob=alvo.mob||null;const antes=aba+cat;aba=mob?'monstros':'itens';
  if(!daLista){limpaBusca();if(item){cat=CATS.find(c=>c.f(item))?.k||cat;melhor=false;if(item.slot&&heroi!=='all'&&!permissions(item).includes(heroi==='mine'?p.id:heroi))d.querySelector('#wk-heroi').value=heroi='all'}}
  d.classList.add('wk-vendo');desenha(aba+cat!==antes);if(!daLista)mostra()
 }
 const limpaBusca=()=>{busca='';d.querySelector('#wk-busca').value=''},mostra=()=>d.querySelector('.wk-lista [aria-pressed=true]')?.scrollIntoView({block:'center'});
 function voltar(){
  const v=volta.pop();if(!v){d.classList.remove('wk-vendo');return}
  ({aba,cat,item,mob}=v);desenha(true);mostra()
 }
 function ficha(){
  const F=d.querySelector('.wk-ficha');F.replaceChildren();F.scrollTop=0;clearInterval(relogio);relogio=0;
  const b=button('‹',voltar,'wk-volta');b.setAttribute('aria-label',T.voltar);b.classList.toggle('wk-tem',!!volta.length);F.append(b);
  if(item)fichaItem(F);else if(mob)fichaMonstro(F);else F.append(el('p','wk-nada',aba==='itens'?T.escolhe:T.escolheMob))
 }
 // Uma linha de origem: retrato (ou miniatura do mapa), nome, onde, nível e chance.
 function linha({foto,nome,sub,nivel,ch,preco,fn,dica}){
  const r=button('',fn||(()=>{}),'wk-linha');if(!fn)r.disabled=true;const t=el('span','wk-txt');t.append(el('b','',nome));if(sub)t.append(el('small','',sub));
  r.append(foto,t);if(nivel)r.append(selo(nivel));
  if(preco!=null)r.append(comIcone('ouro',fmt(preco),'wk-ch wk-preco'));else if(ch!=null)r.append(el('span','wk-ch',typeof ch==='number'?chance(ch):ch));
  if(dica)r.title=dica;return r
 }
 const chefesNv=()=>{const n=RPFontes.mundo().chefes.map(lvMob);return Math.min(...n)+'–'+Math.max(...n)};
 const fotoItem=id=>{const s=el('span','wk-foto wk-foto-item');s.append(icon(book.get(id)));return s};
 const locais=id=>RPFontes.lugares(id).filter((o,n,l)=>o.t!=='dungeon'||!l.some(x=>x.t==='hunt')).map(o=>o.t==='hunt'?o.z.name:o.t==='dungeon'?o.d.nome:o.t==='ruptura'?T.ruptura:T.sala).filter((x,n,l)=>l.indexOf(x)===n).join(' · ');
 // A mesma dungeon abre em mais de um mapa: a linha diz em qual.
 const noMapa=d=>{const G=RPDungeon.G.mapas;return Frontier.special[Object.keys(G).find(k=>G[k]===d)]?.name||''};
 function origem(o,i){
  switch(o.t){
   case 'mob':return linha({foto:retrato(o.id),nome:nomeMob(o.id),sub:o.z?.name||locais(o.id),nivel:nvMob(o.id),ch:o.ch,fn:()=>ver({mob:o.id})});
   case 'mapa':return linha({foto:cena(o.z.key,'wk-foto'),nome:o.z.name,sub:o.elite?'Só de Elite':'Qualquer monstro',nivel:o.z.level,ch:o.ch,fn:()=>{limpaBusca();aba='monstros';item=mob=null;volta=[];d.classList.remove('wk-vendo');desenha(true);d.querySelector('.wk-cena[data-floor="'+o.z.key+'"]')?.closest('section').scrollIntoView({block:'start'})}});
   case 'bau':return linha({foto:fotoBau(),nome:'Baú do Premier',sub:o.d.nome+' · '+noMapa(o.d),nivel:RPDungeon.G.nivelMin+'+',ch:o.ch,fn:()=>ver({mob:o.d.premier})});
   case 'baus':return linha({foto:fotoBau(),nome:'Baú do Premier',sub:'Qualquer dungeon',ch:o.ch});
   case 'eco':return linha({foto:retrato(o.id),nome:T.eco+' · '+nomeMob(o.id),sub:'Desafio sozinho',nivel:lvMob(o.id),ch:o.ch,fn:()=>{d.close();closeAll();Salas.open(o.id,true)}});
   case 'ecos':return linha({foto:fotoItem('eco-dragon-trofeu'),nome:'Ecos',sub:'Qualquer Eco de chefe',ch:o.ch,fn:()=>{d.close();closeAll();Salas.open(undefined,true)}});
   case 'chefes':return linha({foto:retrato('w_dragon'),nome:'Chefes',sub:'Qualquer sala de chefe',nivel:chefesNv(),ch:o.ch,fn:()=>{d.close();closeAll();Salas.open()}});
   case 'guarda':return linha({foto:fotoItem('pedra-da-guarda'),nome:o.elite?'Elites':'Qualquer monstro',sub:'Do nível '+RPDefesas.C.pedra.nivel+' em diante',ch:o.ch});
   case 'elite':return linha({foto:fotoItem('aco-estelar'),nome:o.grau?'Elite '+RPFontes.GRAUS[o.grau-1]:'Elite',sub:'Qualquer mapa e dungeon',ch:o.ch});
   case 'abates':return linha({foto:fotoItem('ferro-ritual'),nome:'Qualquer monstro',sub:'Em toda caçada',ch:'1 a cada '+o.n});
   case 'fusao':{const antes=book.get(i.id.replace(/\d$/,n=>n-1));return linha({foto:fotoItem(antes.id),nome:'Fusão no Ferreiro',sub:RPJoias.C.fusao+' × '+antes.name,ch:'',fn:()=>ver({item:antes})})}
   case 'quest':{const q=RPQuests.POR[o.id],falta=RPQuests.estado(q)==='criacao',foto=el('canvas','wk-foto');foto.width=foto.height=44;{let n=0;const vai=setInterval(()=>{LateralGente.retrato(foto,'cartografa',0);if(++n>20)clearInterval(vai)},200);LateralGente.retrato(foto,'cartografa',0)}
    return linha({foto,nome:falta?'Quest em criação':q.nome,sub:'Prêmio de quest',nivel:q.nivel,ch:'',fn:()=>{d.close();closeAll();RPQuests.abrir(q.id)}})}
   case 'loja':return linha({foto:retrato(o.id),nome:o.id==='w_blacksmith'?'Ferreiro':'Alquimista',sub:'Compra na cidade',preco:o.preco,fn:()=>{if(!inTown())return aviso('Volte para a cidade para comprar.');d.close();closeAll();o.id==='w_blacksmith'?RPLoja.abrir('',i.id):Frontier.trade(o.id)}})
  }
 }
 // O baú fechado, da própria folha do jogo (bau-premier.js).
 const fotoBau=()=>{const s=el('span','wk-foto wk-foto-item'),B=RPBauPremier,c=document.createElement('canvas'),g=c.getContext('2d'),im=B.sprite,pinta=()=>g.drawImage(im,0,0,B.LARGURA,B.ALTURA,0,5,B.LARGURA,B.ALTURA);c.width=c.height=44;im.naturalWidth?pinta():im.addEventListener('load',pinta,{once:true});s.append(c);return s};
 // O mesmo item em cada grau do baú, do Comum ao Épico (RPFontes: graus).
 const pct=q=>(q*100).toLocaleString('pt-BR',{maximumFractionDigits:q<.1?2:0})+'%';
 function porGrau(graus){
  const s=el('div','wk-bau'),g=el('div','wk-male-ch');s.append(el('small','','Chance em cada Baú do Premier'));
  graus.forEach((q,n)=>{const a=el('span','');a.style.setProperty('--c',RPBauPremier.cores[n][1]);a.append(el('small','',RPBauPremier.G.graus[n].nome),el('b','',pct(q)));g.append(a)});s.append(g);return s
 }
 let avisoEm=0;const aviso=t=>{const m=el('p','wk-aviso',t);d.querySelector('.wk-aviso')?.remove();d.append(m);clearTimeout(avisoEm);avisoEm=setTimeout(()=>m.remove(),2600)};
 function fichaItem(F){
  const i=item,l=RPFontes.de(i),s=raw(),tudo=fichaDica(i,s&&i.slot&&!isBag(i)&&!retired.has(i.slot)&&!reason(i,p.id,p.level,s.equipment)&&!Object.values(s.equipment).includes(i.id)?{troca:lugarDe(i,s.equipment)}:{});
  // A mesma dica do inventário em duas partes: o nome em cima e, depois de onde cai, o que a peça dá.
  const cabeca=tudo.cloneNode(false);cabeca.append(tudo.firstChild);if(i.pet)tudo.classList.add('wk-pet');const frase=tudo.querySelector('.fi-texto');if(frase&&!i.slot)i.descricao?frase.textContent=i.descricao:frase.closest('.fi-secoes').remove();F.append(cabeca);
  const cai=el('section','wk-cai'),tit=tituloFicha(T.cai,'elite');cai.append(tit);
  if(RPFontes.geral(i)){
   const f=RPFontes.faixa(l),alvo=RPFontes.nivelHeroi(i);
   if(f)tit.append(el('small','','Nv. '+f[0]+' ao '+f[1]+' · '+T.porAbate));
   if(p.level<alvo)cai.append(el('p','wk-regra','Seu herói ganha a partir do Nv. '+alvo+'.'));
   else if(l.ate)cai.append(el('p','wk-regra','Não cai no nível do seu herói. As chances são de um herói Nv. '+l.ate+'.'))
  }else if(l.some(o=>o.t==='mob'||o.t==='mapa'))tit.append(el('small','',T.porAbate));
  const mobs=l.filter(o=>o.t!=='bau'&&o.t!=='loja'&&o.t!=='fusao'),resto=l.filter(o=>o.t==='loja'||o.t==='fusao'),baus=l.filter(o=>o.t==='bau').slice(0,2),MAX=6,box=el('div','wk-linhas');
  const poe=n=>{box.replaceChildren(...mobs.slice(0,n).map(o=>origem(o,i)));if(mobs.length>n)box.append(button('+ '+(mobs.length-n),()=>poe(999),'wk-mais'))};
  poe(mobs.length===MAX+1?MAX+1:MAX);cai.append(box);
  if(baus.length||resto.length){const r=el('div','wk-linhas');for(const o of [...baus,...resto])r.append(origem(o,i));cai.append(r)}
  {const b=l.find(o=>o.graus);if(b)cai.append(porGrau(b.graus))}
  F.append(cai);if(tudo.childNodes.length){tudo.classList.add('wk-resto');F.append(tudo)}
  const conj=i.setId&&sets.find(z=>z.id===i.setId);
  if(conj?.pieces?.length>1){const c=el('section','wk-cai'),g=el('div','wk-saque');c.append(tituloFicha(conj.name,'conjunto'));for(const id of conj.pieces){const x=book.get(id);if(x)g.append(peca(x))}c.append(g);F.append(c)}
 }
 // Item pequeno, com a chance embaixo.
 function peca(i,ch){
  const b=button('',()=>ver({item:i}),'wk-item');b.style.setProperty('--rc',rarities[rankOf(i)]?.color||'#c2c7d1');b.title=[i.name,i.slot&&'Nv. '+nv(i),ch&&chance(ch)].filter(Boolean).join(' · ');b.setAttribute('aria-label',b.title);
  b.append(frame(i,null));if(i.slot)b.append(el('small','wk-num'+(nv(i)>p.level?' wk-alto':''),String(nv(i))));if(item===i)b.setAttribute('aria-pressed','true');if(!ch)return b;
  const c=el('span','wk-com');c.append(b,el('small','',chance(ch)));return c
 }
 function fichaMonstro(F){
  const id=mob,t=mt()[id]||{},L=RPFontes.lugares(id),lv=nvMob(id),D=RPFontes.solta(id),C=window.RPCombate,topo=el('div','wk-palco'),hunt=L.find(o=>o.t==='hunt');
  // O monstro no cenário dele, com o mesmo pixel do jogo em dobro (chefes, em tamanho natural).
  topo.append(cena(hunt?hunt.z.key:'hades','wk-fundo'));const a=RAW[id],u=a?.anims?.idle,im=imgs[id]?.idle;
  if(u&&im){const z=(a.height||43)<=66?2:1,W=Math.round(380/z),H=Math.round(150/z),c=document.createElement('canvas'),g=c.getContext('2d');c.width=W;c.height=H;c.style.width=W*z+'px';c.style.height=H*z+'px';let n=0;
   const pinta=()=>{g.clearRect(0,0,W,H);g.imageSmoothingEnabled=false;g.fillStyle='#0007';g.beginPath();g.ellipse(W/2,H-7,Math.min(W/3,(a.width||44)*.5),3,0,0,7);g.fill();g.drawImage(im,(n++%(u.n||1))*u.w,0,u.w,u.h,Math.round(W/2-(a.ax??u.w/2)),H-6-(a.foot||u.h),u.w,u.h)};
   pinta();relogio=setInterval(()=>{if(d.open)pinta()},130);topo.append(c)}
  const nome=el('div','wk-nome');nome.append(el('b','',nomeMob(id)),selo(lv));topo.append(nome);F.append(topo);{const f=window.RPCaderno?.faixa(id);if(f)F.append(f)}
  const chips=el('div','wk-tipos'),tipo=(ks,rot)=>{if(!ks.length)return;const g=el('div','wk-tipo');g.append(el('small','',rot));for(const q of ks){const [k,n]=Array.isArray(q)?q:[q],s=comIcone(IC.includes(k)?k:'physical',n||(C?C.nome(k):k),'fi-chip');s.style.setProperty('--c',C?.cor(k)||'#f2ead8');g.append(s)}chips.append(g)};
  const fis=k=>['slash','pierce','blunt'].includes(k)?'physical':k,uns=l=>l.map(fis).filter((k,n,a)=>a.indexOf(k)===n);
  {const g=el('div','wk-tipo');g.append(el('small','',T.vida),comIcone('hp',fmt(Math.round(MOB_TYPES[id]?.hp||t.hp||0)),'fi-chip'));g.lastChild.style.setProperty('--c','#ff8a90');if(!RPFontes.deSala(id)&&!RPFontes.soDungeon(id)&&(MOB_TYPES[id]?.hp||t.hp))chips.append(g)}
  if(t.armadura){tipo([[t.armadura==='f'?'def':'mdef',RPDefesas.NOME[t.armadura]]],T.defende);chips.lastChild.lastChild.style.setProperty('--c',C?.cor(t.armadura==='f'?'physical':'magic'));chips.lastChild.title=RPDefesas.DICA[t.armadura]}
  tipo(uns(Object.keys(t.ataque||{[t.kind||'physical']:100})),T.bate);tipo(uns(Object.entries(t.resist||{}).filter(([,x])=>x<0).sort((a,b)=>a[1]-b[1]).map(([k])=>k)).slice(0,3),T.fraco);tipo(RPAfinidade.resumo(t.resist).imune,T.imune);F.append(chips);
  // Efeito negativo que ele causa no herói: o que faz, a chance em cada grau e o que segura (males.json).
  {const e=window.RPMales?.info(id,RPFontes.deSala(id));if(e){const s=el('section','wk-cai wk-male'),c=el('div','wk-male-corpo'),q=el('div','');s.style.setProperty('--c',e.cor);s.append(tituloFicha('Efeito negativo'));
   q.append(el('b','',e.nome),el('span','',e.faz),el('small','',e.contra));const g=el('div','wk-male-ch');for(const [n,v] of e.chances){const a=el('span','');a.append(el('small','',n),el('b','',v+'%'));g.append(a)}
   c.append(RPArte.desenhoDe(e.icone),q);s.append(c,g);F.append(s)}}
  // Zumbi e mina de crânios: o golpe que vem depois da morte (MOB_TYPES.estoura).
  {const e=MOB_TYPES[id]?.estoura;if(e){const s=el('section','wk-cai wk-male'),q=el('div','');s.style.setProperty('--c',e.tom==='fire'?'#ff9a3a':'#9ad63a');s.append(tituloFicha('Explode ao morrer'));
   q.append(el('span','','Quando a vida acaba, ele incha e explode em volta logo depois.'),el('small','',e.raio>2?'Afaste-se 3 casas do corpo.':'Afaste-se 2 casas do corpo.'));s.append(q);F.append(s)}}
  const onde=el('section','wk-cai');onde.append(tituloFicha(T.vive,'capacity'));const lin=el('div','wk-linhas');
  for(const o of L)lin.append(o.t==='hunt'?linha({foto:cena(o.z.key,'wk-foto'),nome:o.z.name,nivel:o.z.level,ch:T.ir+' ›',fn:()=>{d.close();closeAll();Frontier.showGuide(o.z.id)}})
   :o.t==='dungeon'?linha({foto:fotoBau(),nome:o.d.nome,sub:noMapa(o.d)+' · '+(o.grau===4?'Chefe':'Elite'),nivel:RPDungeon.G.nivelMin+'+'}):o.t==='ruptura'?linha({foto:retrato(id),nome:T.ruptura,sub:'Entrada com hora marcada',nivel:RPRuptura.G.nivelMin+'+'}):linha({foto:retrato(id),nome:T.sala,sub:'Entrada com hora marcada',ch:'Ver ›',fn:()=>{d.close();closeAll();Salas.open(id)}}));
  onde.append(lin);F.append(onde);
  const saque=(rot,ic,l,max=99)=>{if(!l.length)return;const s=el('section','wk-cai'),g=el('div','wk-saque'),poe=n=>{g.replaceChildren(...l.slice(0,n).map(([i,q])=>peca(i,q)));if(l.length>n)g.append(button('+ '+(l.length-n),()=>poe(999),'wk-mais'))};s.append(tituloFicha(rot,ic));poe(max);s.append(g);F.append(s)};
  saque(T.dele,'estrela',[...D.chefe,...D.espolio]);saque(T.eco,'elite',D.eco);saque(T.mapa,'encaixe',D.mapa);saque(T.equip+' · '+(extraNames[p.id]||p.c.name),'atk',D.equip,20)
 }
 return {abrir,aberta:()=>!!d?.open,CATS,retrato,chance}
})();
