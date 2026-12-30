// Ficha do item: o que a peça dá, em linhas com ícone e cor, no lugar da frase corrida. Serve à dica do mouse (fichaDica),
// ao painel do toque (fichaSecoes) e às listas (fichaChips). Entra dentro de armory.js e usa as tabelas dele.
// Os ícones são uma fila de 16 px em arte/entrada/atributos.webp, na ordem de IC (gerada por arte/ui/atributos.py).
const IC=['atk','def','mdef','hp','mp','crit','haste','move','capacity','cura','roubo','fisico','fire','ice','holy','dark','poison','nature','magic','physical','afixo','encaixe','estrela','conjunto','peso','ouro','nivel','verdadeiro','critdano','habilidade','sangra','penetra','elite','vidaseg','bloqueio','esquiva','firmeza'];
const CORES_ATRIB={atk:'#ffb36b',def:'#a9cdf2',mdef:'#c3a4ff',hp:'#ff8a90',mp:'#74bcff',crit:'#ffa65c',haste:'#74ead6',move:'#b9e87e',capacity:'#e6be8c',cura:'#86eba4',roubo:'#ff7d95',fisico:'#f2ead8'};
const NOMES_ATRIB={...statNames,...Object.fromEntries(RPEncantos.NOVOS.map(k=>[k,RPEncantos.nome(k)])),roubo:'Roubo de vida',fisico:'Dano físico'};
const ATRIB_PCT=new Set(['crit','haste','move','roubo','fisico',...RPEncantos.NOVOS.filter(RPEncantos.pct)]),CORPO_ITEM=['atk','def','mdef'],ORDEM_ATRIB=[...CORPO_ITEM,'hp','mp','crit','haste','roubo','fisico',...RPEncantos.NOVOS,'cura','move','capacity'];
const icAtrib=(k,cls='')=>{const e=el('i','fi-ic'+(cls?' '+cls:''));e.setAttribute('aria-hidden','true');e.style.setProperty('--n',Math.max(0,IC.indexOf(k)));return e};
const casas=n=>Math.round(n*100)/100;
// O encantamento sai dos atributos e aparece à parte, na cor da raridade de cada bônus (g:'encanto').
const tiraEncanto=(st,L)=>{const t={...st};for(const l of L)if(l.k==='bonus'||l.k==='resist')t[l.k]={...t[l.k],[l.e]:(t[l.k]?.[l.e]||0)-l.v};else t[l.k]=(t[l.k]||0)-l.v;return t};
// Uma linha por atributo, sem repetir: a parte dos afixos sai separada (g:'afixo') e o resto é o que a peça tem de fábrica.
function linhasItem(i){
 const e=stars.effective(i),En=RPEncantos.linhas(e.encanto),t=En.length?tiraEncanto(e.stats,En):e.stats||{},f=e.afixosFracao||1,A=e.afixos||{},C=window.RPCombate,L=[];
 const nomeEl=k=>((C?C.nome(k):rupteryaRPG.labels[k])||k),danoDe=k=>{const n=nomeEl(k).toLowerCase();return 'Dano '+(['fogo','gelo','veneno','natureza'].includes(n)?'de ':'')+n},cor=k=>C?C.cor(k):'#f2ead8',ic=k=>{const n=RPEncantos.NOVOS.includes(k)?RPEncantos.icone(k):k;return IC.includes(n)?n:'physical'};
 const poe=(g,k,v,nome,un,c)=>{v=casas(v);if(v)L.push({g,k,ic:ic(k),cor:c||CORES_ATRIB[k]||cor(k),nome,v,un,txt:(g==='corpo'?v<0?'−':'':v>0?'+':'−')+fmt(Math.abs(v))+un})};
 const numero=(g,k,v)=>poe(g,k,v,k==='atk'?RPDefesas.nomePoder(i):NOMES_ATRIB[k],ATRIB_PCT.has(k)?'%':'');
 const dano=(g,o)=>{for(const [k,v] of Object.entries(o||{}))poe(g,k,v,danoDe(k),'')};
 const guarda=(g,o)=>{for(const [k,v] of Object.entries(o||{}))poe(g,k,v,g==='afixo'?'Resist. '+nomeEl(k).toLowerCase():nomeEl(k),'%')};
 const menos=(o,a)=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[k,v-(a?.[k]||0)*f]));
 for(const k of ORDEM_ATRIB)if(t[k])numero(CORPO_ITEM.includes(k)?'corpo':'atrib',k,t[k]-(typeof A[k]==='number'?A[k]*f:0));
 dano('dano',menos(t.bonus,A.bonus));
 for(const [k,v] of Object.entries(t.elements||{}))poe('dano',k,v,'Golpe vira '+nomeEl(k).toLowerCase(),'%');
 guarda('resist',menos(t.resist,A.resist));
 for(const [k,v] of Object.entries(A))if(k==='resist')guarda('afixo',Object.fromEntries(Object.entries(v).map(([a,n])=>[a,n*f])));else if(k==='bonus')dano('afixo',Object.fromEntries(Object.entries(v).map(([a,n])=>[a,n*f])));else numero('afixo',k,v*f);
 for(const l of En)L.push({g:'encanto',ic:RPEncantos.icone(l.k,l.e),cor:rarities[l.r]?.color||'#c2c7d1',nome:RPEncantos.nome(l.k,l.e),v:l.v,un:RPEncantos.pct(l.k)?'%':'',txt:RPEncantos.numero(l.k,l.v),rar:rarities[l.r]?.name||''});
 return L
}
const linhaAtrib=(l,cls='fi-l')=>{const d=el('div',cls+(l.v<0?' fi-ruim':' fi-mais'));d.style.setProperty('--c',l.cor);d.append(icAtrib(l.ic),el('span','',l.nome),el('b','',l.txt));return d};
const tituloFicha=(txt,ic)=>{const h=el('div','fi-tit');if(ic)h.append(icAtrib(ic));h.append(el('span','',txt));return h};
// Seções da peça: atributo principal em destaque, atributos, dano, proteções, afixos e encaixes.
function fichaSecoes(i){
 const box=el('div','fi-secoes'),L=linhasItem(i),de=g=>L.filter(l=>l.g===g),e=stars.effective(i),C=window.RPCombate;
 const novos=p?.joias?.[i.starTag]?.forjaNova
 if(novos){
  const d=el('div','fi-rupnica')
  d.append(el('b','','Afixos permanentes · '+novos.length+'/4'))
  for(const a of novos){
   const l=L.find(x=>x.g==='afixo'&&x.k===a.k),r=rarities[a.r]
   const linha=el('div','','+'+a.g+' · '+(l?.nome||a.k)+' '+(l?.txt||'+'+a.v)+' · '+r.name)
   linha.style.color=r.color;d.append(linha)
  }
  d.append(el('small','',novos.length<4?'Próximo afixo no +'+(2+novos.length*2):i.tier<12?'Rúpnica no +12':'Forja completa'))
  box.append(d)
 }
 const segredo=rupnica(i)
 if(segredo){
  const d=el('div','fi-rupnica')
  d.append(el('b','','✦ '+segredo[0]),el('div','',segredo[1]),el('small','','Rúpnica · 60 s · PvE · Chefes até +15%, sem execução'))
  box.append(d)
 }
 const corpo=de('corpo');
 if(corpo.length){
  const c=el('div','fi-corpo');
  for(const l of corpo){const d=el('div','fi-peca');d.style.setProperty('--c',l.cor);const t=el('div','');t.append(el('b','',l.txt),el('small','',l.nome));d.append(icAtrib(l.ic,'g'),t);c.append(d)}
  if(e.stats?.kind&&corpo.some(l=>l.ic==='atk')){const k=e.stats.kind,d=el('div','fi-peca fi-tipo');d.style.setProperty('--c',C?.cor(k)||'#f2ead8');const t=el('div','');t.append(el('b','',C?.nome(k)||k),el('small','','Tipo do golpe'));d.append(icAtrib(IC.includes(k)?k:'physical','g'),t);c.append(d)}
  box.append(c)
 }
 {const j=RPJoias.da(i);if(j?.d==='a'||j?.g){const d=el('div','fi-estrela fi-guarda');d.append(icAtrib(j.g?'encaixe':'def'),el('span','',j.g?'Pedra da Guarda gravada':'Caiu com as duas defesas'));box.append(d)}}
 const atrib=[...de('atrib'),...de('dano')];
 if(atrib.length){const g=el('div','fi-grade');for(const l of atrib)g.append(linhaAtrib(l));box.append(g)}
 const res=de('resist');
 if(res.length){box.append(tituloFicha('Proteções'));const g=el('div','fi-chips');for(const l of res){const d=linhaAtrib(l,'fi-chip');d.prepend(icAtrib('def','fi-mini'));d.title=(l.v<0?'Você toma mais dano de ':'Você toma menos dano de ')+l.nome.toLowerCase()+(l.v<0?'':/veneno/i.test(l.nome)?' · menor chance de ser envenenado':/físic/i.test(l.nome)?' · menor chance de sangrar ou ter a armadura quebrada':'');g.append(d)}box.append(g)}
 {const pas=fichaPassiva(i);if(pas)box.append(pas)}
 const af=de('afixo');
 if(af.length&&!novos){box.append(tituloFicha(af.length>1?'Afixos':'Afixo','afixo'));const g=el('div','fi-grade fi-afixos');for(const l of af){const d=linhaAtrib(l);if(guardaDe(l))d.querySelector('.fi-ic')?.after(icAtrib('def','fi-mini fi-canto'));g.append(d)}box.append(g)}
 const en=de('encanto');
 if(en.length){box.append(tituloFicha('Encantamento','magic'));const g=el('div','fi-grade fi-encanto');for(const l of en){const d=linhaAtrib(l);d.title=l.rar;g.append(d)}box.append(g)}
 const jo=RPJoias.da(i);
 if(jo?.s>0){
  box.append(tituloFicha('Jóias '+(jo.p||[]).length+'/'+jo.s,'encaixe'));const g=el('div','fi-joias');
  for(let n=0;n<jo.s;n++){const id=jo.p?.[n],j=id&&RPJoias.ler(id),d=el('div',j?'':'fi-livre');if(j){d.style.setProperty('--joia',j.t.cor||'#ffdb8a');d.append(el('i','fi-gema'),el('span','',RPJoias.nome(id).replace(/^Jóia /,'')),el('b','',RPJoias.efeito(j,RPJoias.lado(i.slot)||'defesa')))}else d.append(icAtrib('encaixe'),el('span','','Encaixe livre'));g.append(d)}
  box.append(g)
 }
 if(e.infusao){const d=el('div','fi-estrela');d.append(icAtrib(IC.includes(e.infusao)?e.infusao:'magic'),el('span','','Arma infundida · '+(C?C.nome(e.infusao):e.infusao)));box.append(d)}
 const estrela=stars.info(i);
 if(estrela){const d=el('div','fi-estrela');d.append(icAtrib('estrela'),el('span','',estrela.replace(/✦ /g,'')));box.append(d)}
 return box
}
// Linha curta para listas: ícone e número; o nome completo fica no título de cada etiqueta.
// Proteção leva um escudo antes do elemento, para o roxo com % não parecer dano mágico.
const guardaDe=l=>l.g==='resist'||l.g!=='dano'&&/^Resist/.test(l.nome);
function fichaChips(i){
 const L=linhasItem(i);if(!L.length)return el('div','kt-desc',statsLabel(i));
 const g=el('div','kt-desc fi-chips fi-curta'),k=stars.effective(i).stats?.kind;g.setAttribute('aria-label',statsLabel(i));
 for(const l of L){const d=el('div','fi-chip'+(l.g==='afixo'?' fi-af':l.g==='encanto'?' fi-en':'')+(l.v<0?' fi-ruim':' fi-mais'));d.style.setProperty('--c',l.cor);d.title=l.nome+' '+l.txt+(l.g==='afixo'?' · afixo':l.g==='encanto'?' · encantamento '+l.rar.toLowerCase():l.g==='resist'?' de proteção':'')+(l.ic==='atk'&&k&&window.RPCombate?' · '+RPCombate.nome(k):'');if(guardaDe(l))d.append(icAtrib('def','fi-mini'));d.append(icAtrib(l.ic),el('b','',l.txt));g.append(d)}
 return g
}
// O que muda na ficha do herói ao vestir a peça: Poder e, de cada atributo, só a diferença.
function fichaTroca(s,i,slot){
 const r=projetar(s,slot,i.id),box=el('div','fi-troca'),t=el('div','fi-poder'),atual=book.get(s.equipment[slot]);
 t.append(el('span','',atual?'Se trocar':'Se equipar'),el('b',r.ganho>0?'fi-sobe':r.ganho<0?'fi-desce':'',(r.ganho>0?'▲ ':r.ganho<0?'▼ ':'= ')+(r.ganho?fmt(Math.abs(r.ganho))+' Poder':'mesmo Poder')));box.append(t);
 const g=el('div','fi-chips');
 const poe=(ic,nome,d,un)=>{if(!d)return;const c=el('div','fi-chip '+(d>0?'fi-sobe':'fi-desce'));c.title=nome;if(/^Proteção/.test(nome))c.append(icAtrib('def','fi-mini'));c.append(icAtrib(ic),el('b','',(d>0?'+':'−')+fmt(casas(Math.abs(d)))+un));g.append(c)};
 for(const k of Object.keys(statNames))poe(k,nomeAtrib(k),(+r.depois[k]||0)-(+r.antes[k]||0),ATRIB_PCT.has(k)?'%':'');
 for(const [k,un] of [['bonus',''],['resist','%']]){const de=s.stats[k]||{},para=k==='resist'?r.resistencias||{}:r.depois[k]||{};for(const a of new Set([...Object.keys(de),...Object.keys(para)]))poe(IC.includes(a)?a:'physical',(k==='bonus'?'Dano de ':'Proteção a ')+(window.RPCombate?RPCombate.nome(a).toLowerCase():a),(para[a]||0)-(de[a]||0),un)}
 for(const k of RPEncantos.NOVOS)poe(RPEncantos.icone(k),RPEncantos.nome(k),(+r.depois[k]||0)-(+r.antes[k]||0),RPEncantos.pct(k)?'%':'');
 if(g.childNodes.length)box.append(g);
 return box
}
// De quem é a peça: o ícone de cada família (espada, arco, cajado) e o nome por extenso. Vermelho quando o herói de agora não pode usar.
function seloDono(q){
 const nao=p&&!q.common&&!q.allowed.includes(p.id),d=el('div','fi-dono'+(nao?' fi-falta':''));d.dataset.family=q.common?'all':q.groups.length===1?q.groups[0]:'shared';
 if(!q.common)for(const k of q.groups){const g=icon(book.get(families[k].image));g.setAttribute('aria-hidden','true');d.append(g)}
 d.append(el('span','',q.text));if(nao)d.title='O seu herói não usa esta peça';return d
}
// Passiva da peça (do chefe que a solta ou do conjunto dela): o que faz agora, quantas peças estão vestidas e quanto a próxima dá.
function fichaPassiva(i){
 const R=RPPassivas,k=i.slot&&R.qual(i);if(!k)return null
 const g=R.G[k],max=g.v.length,set=!R.C.chefes[k],s=raw(),veste=s?Object.values(s.equipment||{}).map(id=>book.get(id)).filter(x=>x?.slot):[],n=veste.filter(x=>R.qual(x)===k).length+(R.classe(k)&&veste.some(R.coringa)?1:0),liga=(i.rank|0)>=R.C.rank,d=el('div','fi-passiva'+(liga?'':' fi-conta'))
 if(R.coringa(i)){ // Rúpnica: sozinha já é a passiva inteira, e vale como peça do conjunto da classe
  d.append(tituloFicha('Passiva rúpnica','estrela'),el('b','',g.nome),el('p','',R.texto(k,g.v.at(-1))),el('p','fi-veste','Já vem completa, sem precisar de set.'));const c=el('div','fi-cheio fi-aceso');
  c.append(el('small','','Coringa do set'),el('p','','Conta como mais uma peça do set da sua classe e entra no lugar da que falta.'));d.append(c);return d}
 d.append(tituloFicha(set?'Passiva do set':'Passiva de chefe','estrela'),el('b','',g.nome))
 if(!liga){d.append(el('p','','Esta peça conta para a passiva crescer. Ela acende com uma peça Lendária ou melhor do mesmo chefe.'));return d}
 d.append(el('p','',R.texto(k,R.forca(k,n))))
 const q=el('div','fi-graus');if(max>4)q.classList.add('fi-nove');q.style.setProperty('--n',max)
 g.v.forEach((v,j)=>{const c=el('span',j===Math.min(n,max)-1?'fi-agora':j<n?'fi-ja':'');c.append(el('small','',max>4?String(j+1):(j+1)+(j?' peças':' peça')),el('b','',v+'%'));q.append(c)});d.append(q)
 d.append(el('p','fi-veste',n>=max?'Set completo: a passiva está no máximo.':n?'Você veste '+n+' de '+max+' peças. A próxima sobe para '+g.v[n]+'%.':'Você veste 0 de '+max+' peças. Uma já dá '+g.v[0]+'%.'))
 if(set&&g.ids.length>1)d.append(el('small','fi-nota','Peças Lendárias e Míticas da classe contam juntas.'))
 const c=fichaCheio(i);if(c)d.append(c)
 return d
}
// Efeito do conjunto completo: o que faz e quais espaços ainda faltam para acender.
function fichaCheio(i){
 const R=RPPassivas,g=R.C.cheios[i.setId];if(!g)return null
 const s=raw(),veste=s?Object.values(s.equipment||{}).map(id=>book.get(id)):[],t=R.tem(veste,i.setId),cor=veste.find(R.coringa);if(cor)t.add(cor.slot);const max=R.inteiro(i.setId),falta=new Map([...book.values()].filter(x=>x.setId===i.setId&&x.slot&&!t.has(x.slot)).map(x=>[x.slot,x.slot==='offhand'?x.subtype:label[x.slot]])),d=el('div','fi-cheio'+(t.size>=max?' fi-aceso':''))
 d.append(el('small','','Com o set inteiro'),el('b','',g.nome),el('p','',R.textoCheio(i.setId)))
 if(t.size>=max)d.append(el('p','fi-veste','Aceso: você veste o set inteiro.'))
 else if(!t.size)d.append(el('p','fi-veste','Vista as '+max+' peças deste set para acender.'))
 else{const f=el('p','fi-falta-set');f.append(el('span','',falta.size>1?'Faltam':'Falta'));for(const k of ORDEM_SET)if(falta.has(k))f.append(el('i','',falta.get(k)));d.append(f)}
 return d
}
const ORDEM_SET=['weapon','offhand','helmet','chest','legs','boots','hands','neck','ring'];
function fichaTopo(i){
 const rank=rankOf(i),top=el('div','fi-topo'),art=frame(i),t=el('div','fi-nome');art.classList.add('fi-arte');
 t.append(el('b','',i.name));
 const l=el('div','fi-sob');l.append(el('span','fi-rar',rarities[rank].name),el('span','',i.slot?(i.slot==='offhand'?(i.subtype||offName(p.id)):label[i.slot]||slots[i.slot]):i.joia||i.pet?i.subtype:i.group));
 if(i.hands===2)l.append(el('span','','2 mãos'));t.append(l);
 if(i.slot&&!isBag(i)){const nv=i.level||i.minLevel||1,q=tags(i),d=el('div','fi-req');d.append(el('span',p&&nv>p.level?'fi-falta':'','Nível '+nv));t.append(d);t.append(seloDono(q))}
 top.append(art,t);return top
}
// Poções e jóias: o efeito em destaque e, na jóia, onde encaixa e quanto custa.
const IC_JOIA={fisico:'fisico',impacto:'atk',critico:'crit',velocidade:'haste',roubo:'roubo'};
function fichaUso(i){
 const box=el('div','fi-secoes'),v=i.values||{},j=i.joia&&RPJoias.ler(i.id);
 const peca=(ic,cor,num,txt)=>{const c=el('div','fi-corpo fi-um'),d=el('div','fi-peca'),t=el('div','');d.style.setProperty('--c',cor);t.append(el('b','',num),el('small','',txt));d.append(icAtrib(ic,'g'),t);c.append(d);box.append(c)};
 const linha=(ic,nome,val,cor)=>linhaAtrib({ic,nome,txt:val,cor,v:1});
 if(j){
  // A mesma jóia faz uma coisa na arma e outra nas demais peças (joias.json → cores).
  for(const [l,onde] of j.t.ataque===j.t.defesa?[['ataque','em qualquer peça']]:[['ataque','na arma ou na secundária'],['defesa','nas outras peças']]){
   const t=RPJoias.C.tipos[l==='ataque'?j.t.ataque:j.t.defesa]||{},[num,...resto]=RPJoias.efeito(j,l).split(' ');
   peca(IC_JOIA[l==='ataque'?j.t.ataque:j.t.defesa]||(l==='defesa'?'def':IC.includes(t.el)?t.el:'physical'),j.t.cor||'#ffdb8a',num,resto.join(' ')+' '+onde)}
  const g=el('div','fi-grade');g.append(linha('ouro','Encaixar no Ferreiro',fmt(RPJoias.C.encaixar[j.tier-1]),'#ffe08a'));
  if(j.tier<RPJoias.C.tiers.length)g.append(linha('nivel',RPJoias.C.fusao+' iguais viram','1 '+RPJoias.C.tiers[j.tier].toLowerCase(),'#ffc56b'));
  box.append(g)
 }else if(i.pet){for(const [ic,num,txt] of RPPetsDados.linhas(i.pet))peca(IC.includes(ic)?ic:'atk',CORES_ATRIB[ic]||'#ffdb8a',num,txt);
  const g=el('div','fi-grade');for(const [onde,um] of RPPetsDados.LISTA[i.pet].quedas)g.append(linha('nivel',RPPetsDados.ONDE[onde],Number.isInteger(um)?'1 em '+fmt(um):Math.round(1000/um)/10+'%','#ffc56b'));if(RPPetsDados.LISTA[i.pet].missao)g.append(linha('nivel','Prêmio de quest','','#ffc56b'));box.append(g)
 }else if(v.heal)peca('hp',CORES_ATRIB.hp,'+'+fmt(v.heal),'de vida ao beber');
 else if(v.refill)peca('mp',CORES_ATRIB.mp,'+'+fmt(v.refill),'de mana ao beber');
 else if(v.cure)peca('poison','#8ee04f','12 s','sem sofrer veneno');
 else if(statsLabel(i))box.append(el('div','fi-texto',statsLabel(i)));
 return box
}
// Dica do mouse. op: {hint, troca:slot onde a peça entraria, dela:true se já está vestida}
function fichaDica(i,op={}){
 const box=el('div','fi-dica'),rank=rankOf(i),s=raw();box.dataset.rank=rank;box.style.setProperty('--rc',rarities[rank]?.color||'#c2c7d1');
 box.append(fichaTopo(i));
 const sec=fichaSecoes(i);
 if(sec.childNodes.length)box.append(sec);else{const u=fichaUso(i);if(u.childNodes.length)box.append(u)}
 const conj=i.setId&&!RPPassivas.C.cheios[i.setId]&&sets.find(z=>z.id===i.setId); // nos conjuntos de classe o nome já está na peça e a contagem, no quadro da passiva
 if(conj&&s){const veste=Object.values(s.equipment||{}).filter(id=>book.get(id)?.setId===i.setId).length,d=el('div','fi-conj');d.append(icAtrib('conjunto'),el('span','',conj.name),RPPassivas.qual(i)?'':el('b','',veste+'/'+(conj.pieces?.length||5)));box.append(d)} // com passiva, a contagem está no quadro dela
 if(op.troca&&s)try{box.append(fichaTroca(s,i,op.troca))}catch(e){console.warn('Comparação',e)}
 const pe=el('div','fi-pe');
 if(i.sellGold){const v=el('span','');v.append(icAtrib('ouro'),fmt(i.sellGold));v.title='Valor de venda';pe.append(v)}
 if(i.weight){const v=el('span','');v.append(icAtrib('peso'),fmt(i.weight));v.title='Peso';pe.append(v)}
 if(op.hint)pe.append(el('small','',op.hint));
 if(pe.childNodes.length)box.append(pe);
 return box
}
