// Caderno de Caça (27/12/2026, pedido do dono): uma página por monstro, que se preenche caçando. Entra em armory.js, depois de wiki.js.
// Quem conta é o servidor (servidor/caderno.sql), no mesmo pedido em que paga o abate: a resposta traz `caderno` com {tudo} na entrada, {n: totais que
// mudaram} e {g: grau que abriu}. Aqui só se mostra. Quatro graus por monstro; os degraus e o bônus de dano estão em caderno.json, iguais aos do banco.
//  I   abriu a página: retrato, vida e onde vive · II com o que bate, fraquezas, resistências e efeito · III espólio e chances · IV Dominado
// Não é outro catálogo: item, chance de equipamento e o resto continuam na wiki, a um toque daqui.
const RPCaderno=window.RPCaderno=(()=>{
 const C=/* @json caderno.json */null,GRAU=['','Grau I','Grau II','Grau III','Dominado'];
 const ABAS=[['caca','Caçadas','atk'],['dungeon','Dungeons','capacity'],['ruptura','Rupturas','estrela'],['chefe','Chefes','elite'],['runas','Runas','']];
 let pags={},credito=0,vale=false,d,aba='caca',mob=null,ultimo=null,relogio=0,livro=null;
 const mt=()=>rupteryaRPG.monsterTypes,nome=id=>(MOB_TYPES[id]?.name||mt()[id]?.name||id).replace(/^★\s*/,''),nv=id=>mt()[id]?.level||MOB_TYPES[id]?.level||1;
 // ---------- contas ----------
 // O tipo, pela mesma regra do banco (caderno_tipos): quem paga muito mais XP que o monstro comum do nível é chefe; quem não nasce em caçada é de dungeon.
 const tipos=new Map(),tipo=id=>{if(!tipos.has(id))tipos.set(id,Salas.chefes.includes(id)||(MOB_TYPES[id]?.xp||0)>2.5*(22+11*nv(id))?'chefe':RPFontes.lugares(id).some(o=>o.t==='hunt')?'comum':'dungeon');return tipos.get(id)};
 const degraus=id=>C.degraus[tipo(id)],abates=id=>pags[id]||0,grau=id=>{const n=abates(id);return degraus(id).filter(x=>x<=n).length},bonusDe=g=>C.bonus[g-1]||0;
 // % de dano a mais contra o monstro. rpg-system.js usa na conta que aparece na tela; quem decide é o servidor (forca).
 const bonus=id=>abates(id)?bonusDe(grau(id)):0;
 // ---------- o livro: onde vive cada monstro, tirado do catálogo do jogo ----------
 function secoes(){
  if(livro)return livro;const M=RPFontes.mundo(),L={caca:[],dungeon:[],ruptura:[],chefe:[]},ord=l=>[...new Set(l)].filter(id=>RAW[id]&&MOB_TYPES[id]).sort((a,b)=>(tipo(a)==='chefe')-(tipo(b)==='chefe')||nv(a)-nv(b));
  for(const z of M.hunts)L.caca.push({lugar:z.key,nome:z.name,nivel:z.level,z,ids:ord(z.spawns.map(a=>a[1]))});
  for(const m of M.dungeons)if(!L.dungeon.some(s=>s.nome===m.nome))L.dungeon.push({lugar:'d_'+m.tema,nome:m.nome,nivel:RPDungeon.G.nivelMin+'+',m,ids:ord([...m.especies.flat(),m.premier])});
  for(const [k,w] of Object.entries(RPRuptura.G.mundos))L.ruptura.push({lugar:'r_'+k,nome:RPRuptura.mundo(k).nome,nivel:RPRuptura.G.nivelMin+'+',ids:ord([...Object.values(w.bichos),w.chefe])});
  L.chefe.push({lugar:'',nome:'Salas de chefe',nivel:'',ids:[...M.chefes]});
  return livro=L
 }
 const todos=()=>[...new Set(Object.values(secoes()).flatMap(l=>l.flatMap(s=>s.ids)))];
 const abaDe=id=>Object.keys(secoes()).find(k=>secoes()[k].some(s=>s.ids.includes(id)))||null,secao=id=>{for(const l of Object.values(secoes())){const s=l.find(s=>s.ids.includes(id));if(s)return s}return null};
 const lugarDoMob=id=>{const n=Salas.chefes.indexOf(id);return n>=0?'s_'+n:secao(id)?.lugar};
 // ---------- desenho ----------
 const soltas=new Map(); // folha parada dos chefes grandes, que o jogo só baixa quando precisa
 function folhaDe(id){const a=RAW[id],u=a?.anims?.idle,im=imgs[id]?.idle;if(!u)return null;if(!a.sozinho||im?.complete&&im.naturalWidth)return im;if(!soltas.has(id))soltas.set(id,Object.assign(new Image(),{src:u.src}));return soltas.get(id)}
 const quando=(im,fn)=>{if(!im)return;im.complete===false||im.naturalWidth===0?im.addEventListener('load',fn,{once:true}):fn()};
 // As folhas chegam em segundo plano depois da entrada (Sprites): a que falta passa na frente, e o desenho espera por ela.
 const pronta=(id,fn,n=0)=>{const im=folhaDe(id);if(im&&im.complete!==false&&(im.naturalWidth||im.width))return fn(im);if(!n&&!RAW[id]?.sozinho)Sprites.load(id).catch(()=>{});if(n<60)setTimeout(()=>pronta(id,fn,n+1),n<10?60:400)};
 // Retrato da lista. Página fechada mostra só a sombra do bicho, inteira, reduzida por um número inteiro para o pixel não quebrar.
 function foto(id,sombra){
  const a=RAW[id],u=a?.anims?.idle,c=el('canvas','cd-foto'+(sombra?' cd-sombra':''));c.width=c.height=60;c.setAttribute('aria-hidden','true');if(!u)return c;
  const cab=Object.values(RPRuptura.G.mundos).find(w=>w.chefe===id)?.cabeca;
  pronta(id,im=>{const g=c.getContext('2d');g.imageSmoothingEnabled=false;
   if(!sombra&&!a.sozinho&&!cab)g.drawImage(RPWiki.retrato(id,60),0,0);
   else if(!sombra&&cab){const x=Math.max(0,Math.min(cab[0]+18,u.w-60)),w=Math.min(60,u.w);g.drawImage(im,x,cab[1],w,60,0,0,w,60)}
   else{const [x,y,w,h]=corpo(id,im,u),k=Math.max(1,Math.ceil(Math.max(h/56,w/61)));g.drawImage(im,x,y,w,h,Math.round(30-w/k/2),Math.round(58-h/k),Math.round(w/k),Math.round(h/k))}});return c
 }
 // Onde o bicho está dentro do primeiro quadro: [x, y, largura, altura].
 const corpos=new Map();
 function corpo(id,im,u){
  if(corpos.has(id))return corpos.get(id);const t=el('canvas');t.width=u.w;t.height=u.h;const g=t.getContext('2d');g.drawImage(im,0,0,u.w,u.h,0,0,u.w,u.h);const q=g.getImageData(0,0,u.w,u.h).data;let x0=u.w,y0=u.h,x1=0,y1=0;
  for(let y=0;y<u.h;y++)for(let x=0;x<u.w;x++)if(q[(y*u.w+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const r=x1<x0?[0,0,u.w,u.h]:[x0,y0,x1-x0+1,y1-y0+1];corpos.set(id,r);return r
 }
 const cenas=new Map(),cenaDe=l=>{const s=CADERNO_CENAS.lugares[l];if(!s)return null;if(!cenas.has(l))cenas.set(l,Object.assign(new Image(),{src:s}));return cenas.get(l)};
 function vinheta(l){const c=el('canvas','cd-vinheta'),im=cenaDe(l);c.width=100;c.height=34;c.setAttribute('aria-hidden','true');quando(im,()=>c.getContext('2d').drawImage(im,50,CADERNO_CENAS.h-42,100,34,0,0,100,34));return c}
 const selo=(g,cls='cd-selinho')=>{const s=el('i',cls);s.style.setProperty('--g',g);s.setAttribute('aria-hidden','true');return s};
 const barra=(n,de,ate)=>{const b=el('span','cd-barra'),i=el('i');i.style.width=Math.max(0,Math.min(100,ate>de?(n-de)/(ate-de)*100:100)).toFixed(1)+'%';b.append(i);return b};
 // Entre o grau aberto e o próximo: {g, n, de, ate}; `ate` é nulo no Dominado.
 const passo=id=>{const D=degraus(id),n=abates(id),g=grau(id);return {g,n,de:g?D[g-1]:0,ate:D[g]??null}};
 // ---------- janela ----------
 function monta(){
  d=document.createElement('dialog');d.id='rp-caderno';d.className='gd-win';d.setAttribute('aria-label','Caderno de Caça');document.body.append(d);
  const cab=el('header'),abas=el('nav','cd-abas'),x=button('×',()=>d.close());x.dataset.fechar='';x.setAttribute('aria-label','Fechar');
  for(const [k,rot,ic] of ABAS){const b=button('',()=>{aba=k;mob=null;d.classList.remove('cd-vendo');desenha(true)});b.dataset.aba=k;b.append(ic?icAtrib(ic):el('i','ru-ponto'),el('span','',rot));abas.append(b)}
  cab.append(el('h2','','Caderno de Caça'),abas,el('p','cd-conta'),x);
  const corpo=el('div','cd-livro'),pag=el('aside','cd-pagina');pag.setAttribute('aria-live','polite');corpo.append(RPPassa.liga(el('section','cd-lista'),{dentro:true}),el('i','cd-lombada'),pag);d.append(cab,corpo);
  d.addEventListener('close',()=>{clearInterval(relogio);relogio=0});d.addEventListener('pointerdown',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})
 }
 // Sem monstro escolhido, abre no último que ele matou; sem nenhum, no da caçada mais perto do nível dele.
 function abrir(id){
  if(typeof ready==='undefined'||!ready||!p)return;if(!d)monta();
  const L=secoes(),z=typeof Frontier!=='undefined'&&Frontier.huntAt?.(p),aqui=L.caca.find(s=>s.z.id===z?.id)||L.caca.reduce((a,b)=>Math.abs(parseInt(b.nivel)-p.level)<Math.abs(parseInt(a.nivel)-p.level)?b:a);
  mob=id&&abaDe(id)?id:ultimo&&abaDe(ultimo)?ultimo:aqui.ids.find(k=>abates(k))||aqui.ids[0];aba=id==='runas'?'runas':abaDe(mob);
  tip.hidden=true;if(!d.open)d.showModal();d.classList.toggle('cd-vendo',!!id&&id!=='runas');desenha(true);const S=d.querySelector('.cd-lista'),c=S.querySelector('.cd-carta[aria-pressed=true]');if(c&&aba!=='runas')S.scrollTop+=c.getBoundingClientRect().top-S.getBoundingClientRect().top-S.clientHeight*.4
 }
 function desenha(zera){
  const T=todos();d.dataset.aba=aba;for(const b of d.querySelectorAll('[data-aba]'))b.setAttribute('aria-pressed',String(b.dataset.aba===aba));
  d.querySelector('.cd-conta').replaceChildren(el('span','cd-abertas',T.filter(abates).length+'/'+T.length+' páginas'),selo(4),el('span','',String(T.filter(id=>grau(id)===4).length)),RPRunas.pts(RPRunas.saldo()));
  d.querySelector('[data-aba=runas]').classList.toggle('ru-da',RPRunas.compra());
  const S=d.querySelector('.cd-lista'),y=zera?0:S.scrollTop;S.replaceChildren();if(aba==='runas'){RPRunas.lista(S,runas);S.scrollTop=y;return pagina()}const L=secoes()[aba];if(!mob)mob=L.flatMap(s=>s.ids).find(abates)||L[0].ids[0];
  for(const s of L){
   const g=el('section','cd-lugar'),h=el('h3'),fim=s.ids.filter(id=>grau(id)===4).length;if(s.lugar)h.append(vinheta(s.lugar));h.append(el('b','',s.nome));if(s.nivel)h.append(el('small','','Nv. '+s.nivel));
   const q=el('span','cd-feitos');q.append(selo(fim===s.ids.length?4:0),fim+'/'+s.ids.length);h.append(q);const box=el('div','cd-cartas');
   for(const id of s.ids){
    const {g:gr,n,de,ate}=passo(id),b=button('',()=>{mob=id;d.classList.add('cd-vendo');for(const c of S.querySelectorAll('.cd-carta'))c.setAttribute('aria-pressed',String(c===b));pagina()},'cd-carta');b.dataset.mob=id;b.setAttribute('aria-pressed',String(id===mob));
    b.append(foto(id,!gr),el('b','',gr?nome(id):'???'),barra(n,de,ate??n));if(gr)b.append(selo(gr));if(gr===4)b.classList.add('cd-ouro');b.title=gr?nome(id)+' · '+GRAU[gr]:'Página fechada';box.append(b)}
   g.append(h,box);S.append(g)}
  S.scrollTop=y;pagina()
 }
 // A aba das runas (runas.js) se redesenha por aqui; `vendo` leva para a página dela no celular.
 const runas=vendo=>{if(!d?.open)return;if(vendo)d.classList.add('cd-vendo');desenha()};
 // ---------- a página ----------
 const fis=k=>['slash','pierce','blunt'].includes(k)?'physical':k,uns=l=>l.map(fis).filter((k,n,a)=>a.indexOf(k)===n);
 const chip=(ic,txt,cor)=>{const s=el('span','cd-chip');s.style.setProperty('--c',cor||'#f2ead8');s.append(icAtrib(ic),txt);return s};
 function linhaTipos(rot,ks){const C=window.RPCombate,g=el('div','cd-tipo');g.append(el('small','',rot));for(const q of ks){const [k,n]=Array.isArray(q)?q:[q];g.append(chip(IC.includes(k)?k:'physical',n||(C?C.nome(k):k),C?.cor(k)))}return g}
 // Uma anotação: aberta mostra o que tem; fechada, um rabisco e quanto falta.
 function nota(id,g,titulo,partes){
  const s=el('section','cd-nota'),{n}=passo(id),aberta=grau(id)>=g,h=el('h4');h.append(selo(aberta?g:0),el('b','',titulo));s.append(h);
  if(aberta)s.append(...partes());else{s.classList.add('cd-fechada');h.append(el('small','','Faltam '+fmt(degraus(id)[g-1]-n)));s.append(el('i','cd-rabisco'))}
  return s
 }
 function palco(id,vista){
  const q=el('div','cd-palco'),a=RAW[id],u=a?.anims?.idle,fundo=cenaDe(lugarDoMob(id)),{w:W,h:H}=CADERNO_CENAS,alto=(a?.height||43)>70,k=alto?2:1,c=el('canvas'),g=c.getContext('2d');c.width=W*k;c.height=H*k;let n=0;
  // Bicho comum: cena e bicho no mesmo pixel, em dobro. Chefe grande: a cena continua em dobro, e ele fica no tamanho natural.
  const pinta=()=>{g.imageSmoothingEnabled=false;g.fillStyle='#2a2230';g.fillRect(0,0,c.width,c.height);if(fundo?.complete&&fundo.naturalWidth)g.drawImage(fundo,0,0,W*k,H*k);const im=folhaDe(id);if(!u||!im)return;
   const X=c.width/2,Y=(H-9)*k;g.fillStyle='#0008';g.beginPath();g.ellipse(X,Y,Math.min(W*k/3,(a.width||44)*.45),3*k,0,0,7);g.fill();const f=vista?n++%(u.n||1):0,t=vista?g:sombraDe(c);
   if(im.complete!==false&&(im.naturalWidth||im.width))t.drawImage(im,f*u.w,0,u.w,u.h,Math.round(X-(a.ax??u.w/2)),Y-(a.foot||u.h),u.w,u.h);if(!vista){t.globalCompositeOperation='source-in';t.fillStyle='#120d16';t.fillRect(0,0,c.width,c.height);g.drawImage(t.canvas,0,0)}};
  pronta(id,()=>{});pinta();clearInterval(relogio);relogio=setInterval(()=>{if(d.open)pinta()},130);q.append(c);return q
 }
 const sombraDe=c=>{const t=el('canvas');t.width=c.width;t.height=c.height;const g=t.getContext('2d');g.imageSmoothingEnabled=false;return g};
 function trilha(id){
  const D=degraus(id),{g,n,de,ate}=passo(id),t=el('div','cd-trilha'),q=el('div','cd-selos');
  D.forEach((x,k)=>{if(k){const v=barra(n,D[k-1],x);v.classList.add('cd-fio');q.append(v)}const s=el('span','cd-grau'+(g>k?' cd-tem':''));s.title=GRAU[k+1]+' · '+fmt(x)+(x>1?' abates':' abate')+(C.bonus[k]?' · +'+C.bonus[k]+'% de dano':'');s.append(selo(g>k?k+1:0,'cd-selo'),el('small','',fmt(x)));q.append(s)});
  const l=el('p','cd-conta2'),b=bonusDe(g);if(!g){t.append(q);return t}l.append(el('b','',ate?fmt(n)+' / '+fmt(ate)+' abates':fmt(n)+(n===1?' abate':' abates')));
  const falas=[];if(b)falas.push(el('span','cd-bonus','+'+b+'% de dano'));if(ate){const q=el('small','cd-vale',GRAU[g+1]+':'+(C.bonus[g]?' +'+C.bonus[g]+'%':''));q.append(RPRunas.pts(RPRunas.doGrau(id,g+1)));falas.push(q)}l.append(...falas);t.append(q,l);return t
 }
 function pagina(){
  const F=d.querySelector('.cd-pagina'),volta=button('‹',()=>d.classList.remove('cd-vendo'),'cd-volta');F.replaceChildren();F.scrollTop=0;volta.setAttribute('aria-label','Voltar');
  if(aba==='runas'){F.classList.remove('cd-dominada');clearInterval(relogio);return RPRunas.pagina(F,volta,runas,abrir)}
  const id=mob,g=grau(id),L=RPFontes.lugares(id),s=secao(id),t=mt()[id]||{};F.classList.toggle('cd-dominada',g===4);
  const topo=el('h3','cd-nome');topo.append(el('b','',g?nome(id):'???'));if(L.some(o=>o.t==='hunt'))topo.append(el('small','','Nv. '+nv(id)));
  F.append(volta,topo,palco(id,g>0),trilha(id));
  const onde=()=>{const o=el('div','cd-onde'),l=Object.values(secoes()).flat().filter(x=>x.ids.includes(id));for(const x of l){const r=el('span','cd-la'),sala=!x.lugar;r.append(vinheta(x.lugar||lugarDoMob(id)),el('b','',sala?Salas.arena(id):x.nome),el('small','',sala?'Sala de chefe':'Nv. '+x.nivel));o.append(r)}return o};
  if(!g)F.append(el('p','cd-dica','Cace um para abrir esta página.'),onde());
  else{
   const vida=MOB_TYPES[id]?.hp||t.hp;
   F.append(nota(id,1,'Onde vive',()=>[onde(),...(L.some(o=>o.t==='hunt')&&vida?[linhaVida(vida)]:[])]),
    nota(id,2,'Como luta',()=>{const o=[linhaTipos('Bate com',uns(Object.keys(t.ataque||{[t.kind||'physical']:100})))],R=RPAfinidade.resumo(t.resist),por=(rot,l)=>{if(l.length)o.push(linhaTipos(rot,juntos(l)))};
     por('Fraco a',R.fraco);por('Resiste a',R.resiste);por('Imune a',R.imune);
     const e=window.RPMales?.info(id,RPFontes.deSala(id)||tipo(id)==='chefe');if(e){const q=el('div','cd-tipo');q.append(el('small','','Pode causar'));const c=el('span','cd-chip',e.nome);c.style.setProperty('--c',e.cor);c.title=e.faz;q.append(c);o.push(q)}
     if(MOB_TYPES[id]?.estoura){const q=el('div','cd-tipo');q.append(el('small','','Cuidado'),el('span','cd-chip','Explode ao morrer'));o.push(q)}return o}),
    nota(id,3,'O que deixa',()=>{const D=RPFontes.solta(id),l=[...D.chefe,...D.espolio],q=el('div','cd-saque');for(const [i,ch] of l){const b=button('',()=>{d.close();RPWiki.abrir({item:i})},'cd-item'),n=i.name+' · '+RPWiki.chance(ch);b.style.setProperty('--rc',rarities[rankOf(i)]?.color||'#c2c7d1');b.title=n;b.setAttribute('aria-label',n);b.append(frame(i,null),el('small','',RPWiki.chance(ch)));q.append(b)}return [l.length?q:el('p','cd-dica','Nada que seja só dele.')]}));
   if(g===4)F.append(el('p','cd-fim','Dominado'))
  }
  const pe=el('div','cd-pe'),sala=Salas.chefes.includes(id);
  if(s?.z){const b=button('Caçar',()=>{d.close();closeAll();Frontier.showGuide(s.z.id)},'gd-ok');pe.append(b)}else if(sala){const b=button('Ver a sala',()=>{d.close();closeAll();Salas.open(id)},'gd-ok');pe.append(b)}
  if(g&&L.length)pe.append(button('Ver na Wiki',()=>{d.close();RPWiki.abrir({mob:id})}));if(pe.childNodes.length)F.append(pe)
 }
 // Corte, perfuração e impacto juntos são o físico; separados, cada um com o seu nome: o herói bate com um deles.
 const FIS=['slash','pierce','blunt'],juntos=l=>FIS.every(k=>l.some(q=>q[0]===k))?[['physical'],...l.filter(q=>fis(q[0])!=='physical')]:l;
 const linhaVida=v=>{const g=el('div','cd-tipo');g.append(el('small','','Vida'),chip('hp',fmt(Math.round(v)),'#ff8a90'));return g};
 // Tira da página de monstro da wiki: em que grau está e o caminho para o caderno.
 function faixa(id){
  if(!abaDe(id))return null;const {g,n,ate}=passo(id),b=button('',()=>{document.getElementById('rp-wiki')?.close();abrir(id)},'cd-faixa');
  b.append(selo(g),el('span','',ate?fmt(n)+' / '+fmt(ate)+' abates':fmt(n)+' abates'));if(bonusDe(g))b.append(el('em','','+'+bonusDe(g)+'% de dano'));b.append(el('strong','','Caderno ›'));return b
 }
 // ---------- aviso de grau novo ----------
 const aviso=el('div');aviso.id='cd-aviso';aviso.hidden=true;aviso.setAttribute('role','status');let fila=[],some=0;
 function proximo(){
  const x=fila.shift();if(!x){some=0;aviso.hidden=true;return}const [id,g]=x,t=el('span'),b=C.bonus[g-1];if(!aviso.isConnected)document.querySelector('.arena-panel')?.append(aviso);
  const m=el('small','',g===1?'Página nova no caderno':GRAU[g]+(b?' · +'+b+'% de dano':''));const v=RPRunas.doGrau(id,g);if(v)m.append(RPRunas.pts(v));t.append(el('b','',nome(id)),m);
  aviso.replaceChildren(foto(id),t,selo(g,'cd-selo'));aviso.classList.toggle('cd-dominada',g===4);aviso.hidden=false;aviso.classList.remove('entra');void aviso.offsetWidth;aviso.classList.add('entra');some=setTimeout(proximo,g===4?5200:3400)
 }
 function receber(c){
  if(!c)return;vale=true;
  if(c.tudo){pags={...c.tudo};credito=pags._credito||0;delete pags._credito;ultimo=null}
  if(c.n){Object.assign(pags,c.n);for(const id in c.n)ultimo=id}
  for(const [id,g] of Object.entries(c.g||{})){
   const v=RPRunas.doGrau(id,g);log('Caderno de Caça · '+nome(id)+' · '+GRAU[g]+(C.bonus[g-1]?' · +'+C.bonus[g-1]+'% de dano':'')+(v?' · +'+v+(v===1?' ponto':' pontos'):''),'good');
   if(!abaDe(id))continue;fila=fila.filter(x=>x[0]!==id);fila.push([id,g]);if(!some)proximo()}
  if(d?.open&&(c.tudo||c.n)){const y=d.querySelector('.cd-pagina').scrollTop;desenha();d.querySelector('.cd-pagina').scrollTop=y}
 }
 return {G:C,abrir,receber,bonus,grau,abates,tipo,nome,foto,nivel:nv,paginas:()=>pags,credito:()=>credito,temPagina:id=>!!abaDe(id),degraus,secoes,todos,faixa,cenario:id=>!!CADERNO_CENAS.lugares[lugarDoMob(id)],aberto:()=>!!d?.open,vale:()=>vale}
})();
