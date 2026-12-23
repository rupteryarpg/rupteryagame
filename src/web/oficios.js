// Ofícios da casa (incluído em Armory). Cada morador fica com o seu serviço: o Ferreiro forja e encaixa jóias, a Encantadora
// mexe nos afixos e a Alquimista guarda a Poeira Estelar. As regras são do servidor (servidor/oficios.sql): aqui só se mostra
// a peça, o custo e a chance, se pede a ação e se toca o efeito (brilho na tela, faíscas e som) com o que o servidor respondeu.
// As linhas de cada peça ficam em p.joias[marca]: a (afixos da peça), sel (seladas), r (reencantes), el (elemento infundido),
// e (Energia do Ferreiro) e s/p (encaixes e jóias).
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
  const j=da(i);if(!i?.stats||!j||(!j.a&&!j.el))return i;
  let st=i.stats;
  if(j.a&&i.afixos&&!i.echo){const f=i.afixosFracao||1,neg={};
   for(const [k,v] of Object.entries(i.afixos))neg[k]=typeof v==='number'?-v:Object.fromEntries(Object.entries(v).map(([e,n])=>[e,-n]));
   st=RPAfixos.somar(RPAfixos.somar(st,neg,f),j.a,f)}
  if(j.el&&i.slot==='weapon'){
   const soma=o=>Object.values(o||{}).reduce((a,b)=>a+b,0),el=Math.max(10,soma(st.elements)),bo=soma(st.bonus);
   st={...st,elements:{[j.el]:el},...(bo>0?{bonus:{[j.el]:bo}}:{})}
  }
  return {...i,stats:st,afixos:j.a||i.afixos,infusao:j.el||null}
 }

 // ─── efeito na tela: brilho, faíscas de pixel e o número do Poder ───
 let camada,solta=null;
 function efeito(tipo,o={}){
  const cores={forja:'#ffb347',joia:o.cor||'#9ee4ff',encanto:'#b77cff',falha:'#8a8a8a'};
  const cor=o.cor||cores[tipo]||'#ffd75a',falhou=tipo==='falha';
  window.RPSom?.oficio?.(tipo==='forja'?'fundicao':tipo==='falha'?'forja-falha':tipo,tipo==='forja'?.9:.8);
  solta?.();camada?.remove();
  camada=el('div','of-brilho'+(falhou?' of-falha':''));camada.style.setProperty('--of-cor',cor);camada.setAttribute('role','status');
  const tela=document.createElement('canvas');tela.className='of-faiscas';
  const caixa=el('div','of-caixa');
  caixa.append(el('small','of-tipo',{forja:'Forja',joia:'Jóia encaixada',encanto:'Encantamento',falha:'A forja falhou'}[tipo]||''),el('strong','of-titulo',o.titulo||''));
  if(o.linha)caixa.append(el('span','of-linha',o.linha));
  const pw=el('div','of-poder');caixa.append(pw);
  camada.append(tela,caixa);document.body.append(camada);
  // Com a janela da forja aberta (dialog), só a camada de cima do navegador aparece na frente dela.
  if(camada.showPopover){camada.popover='manual';camada.showPopover()}
  // O Poder chega com a ficha nova do servidor: mostra antes → depois assim que ela muda.
  const antes=o.antes;
  setTimeout(()=>{const d=meuPoder();if(antes>0&&d>0&&!falhou){pw.append('Poder ',numeroPoder(antes),' → ',numeroPoder(d));if(d>antes)pw.append(el('b','of-ganho',' +'+fmt(d-antes)))}},450);
  faiscas(tela,cor,falhou);
  const fim=setTimeout(()=>{camada?.classList.add('of-sai');setTimeout(()=>camada?.remove(),600)},falhou?2200:3200);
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

 // ─── janela (o mesmo diálogo das jóias, com moldura de madeira) ───
 function janela(titulo,texto){
  let d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela';
  const cab=el('header');cab.append(el('h2','',titulo));d.append(cab,el('p','of-texto',texto));
  const lista=el('div','of-lista'),st=el('p','of-st');st.id='kt-enc-s';st.setAttribute('role','status');
  const x=button('Fechar',()=>d.close());x.id='kt-enc-x';
  d.append(lista,st,x);if(!d.open)d.showModal();
  return {d,lista,st}
 }
 const vestidas=()=>{const s=raw();return positions.map(k=>[k,book.get(s?.equipment?.[k])]).filter(([k,i])=>i&&i.slot&&i.slot!=='bag')};
 const bloqueio=(custo=0)=>!online()?'Entre no mundo online.':!inTown()?'Volte para a sua casa.':p.gold<custo?'Ouro insuficiente.':'';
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

 // Ferreiro: forja. Mostra o próximo grau, os materiais, a chance e a Energia do Ferreiro.
 function forja(){
  const {lista,st}=janela('Ferreiro · forja','Cada grau soma 4% do atributo principal. Do +5 ao +7 a forja pede Aço Estelar e do +8 ao +10 Núcleo de Ruptura. Do +5 em diante ela pode falhar: a peça não perde nada e guarda Energia do Ferreiro; com a barra cheia o grau seguinte não falha. No +3, +6 e +9 a peça ganha um encaixe de jóia.');
  for(const [k,i] of vestidas()){
   const f=i.forge,j=da(i)||{},g=(i.tier||0)+1;
   if(!f){if(i.tier===FORJA.graus)lista.append(linha(i,i.name,'Forja máxima.'));continue}
   const mat=MATERIAL(g),fer=conta('ferro-ritual'),tm=mat?conta(mat):1,e=j.e||0,chance=e>=100?1:f.chance;
   const r=linha(i,i.name+' → +'+g,f.gain+(g%3===0&&g<10?' · abre um encaixe':''));
   const custo=el('small','of-custo');
   custo.append(fer+'/'+f.ferro+' Ferro Ritual'+(mat?' · '+tm+'/1 '+nomeItem(mat):'')+' · '+fmt(f.cost)+' ouro · '+Math.round(chance*100)+'% de chance');
   r.querySelector('.mk-txt').append(custo);
   if(g>=5){const barra=el('span','of-energia');barra.style.setProperty('--of-e',e+'%');barra.title='Energia do Ferreiro: '+e+'/100';barra.append(el('i'));r.querySelector('.mk-txt').append(barra)}
   const falta=fer<f.ferro?'Falta Ferro Ritual.':tm<1?'Falta '+nomeItem(mat)+'.':bloqueio(f.cost);
   const b=button('Forjar +'+g,async()=>{
    const res=await pedir('forjar',{slot:k},b,st);if(!res)return;
    const d=res.a.detalhe||{};
    if(d.falhou)efeito('falha',{titulo:i.name+' continua +'+(g-1),linha:'Energia do Ferreiro '+(d.energia||0)+'/100'});
    else efeito('forja',{titulo:nomeItem(d.item),linha:d.encaixe?'Novo encaixe de jóia!':f.gain,antes:res.antes});
    forja()
   },'rk-compra');
   b.disabled=!!falta;if(falta)b.title=falta;r.append(b);lista.append(r)
  }
  window.RPSom?.oficio?.('forja',.55)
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
   if(RPJoias.podeFundir(book.get(id))){const b=button('Fundir 4',async()=>{await RPJoias.fundir(id,joiaCtx,st);joias()},'rk-compra');b.disabled=!!bloqueio();r.append(b)}
   lista.append(r)
  }
  if(!lista.children.length)lista.append(el('small','','Nenhuma peça com encaixe. Elas caem dos monstros, e a forja abre encaixes no +3, +6 e +9.'));
 }

 // Encantadora: linhas de cada peça, selos e reencante; na arma, a infusão de elemento.
 function encanto(){
  const {lista,st}=janela('Encantadora','Reencantar sorteia de novo as linhas que não estão seladas; o preço dobra a cada vez na mesma peça, até 8 vezes. Selar uma linha gasta 1 Selo Arcano. Na arma, a infusão troca o elemento para sempre.');
  lista.append(el('small','of-ressoa','Selos Arcanos na mochila: '+conta('selo-arcano')));
  for(const [k,i0] of vestidas()){
   const i=peca(i0),j=da(i0)||{},linhas=j.a||i0.afixos;
   if(!linhas&&k!=='weapon')continue;
   const r=linha(i0,i0.name,linhas?'':'Sem afixos para reencantar.'),txt=r.querySelector('.mk-txt'),sel=j.sel||[];
   if(linhas){
    const box=el('div','of-linhas');
    for(const [t,tipo,chave] of RPAfixos.linhas(linhas)){
     const selada=sel.includes(chave),b=button((selada?'🔒 ':'')+t,async()=>{
      const res=await pedir('selar',{slot:k,item:i0.starBase||i0.id,linha:chave},b,st);if(res)encanto()},'of-linha-b'+(selada?' of-selada':''));
     if(tipo&&window.RPCombate)b.style.color=RPCombate.cor(tipo);
     b.title=selada?'Destravar (grátis)':'Selar com 1 Selo Arcano';b.disabled=!!bloqueio()||(!selada&&!conta('selo-arcano'));box.append(b)
    }
    txt.append(box);
    const custo=(100+30*(i0.level||1))*2**Math.min(3,j.r||0),livres=Object.keys(linhas).length-sel.length;
    const b=button('Reencantar · '+fmt(custo),async()=>{
     const res=await pedir('reencantar',{slot:k,item:i0.starBase||i0.id},b,st);if(!res)return;
     const novas=RPAfixos.linhas(res.a.detalhe?.depois||{}).map(x=>x[0]).join(' · ');
     efeito('encanto',{titulo:i0.name,linha:novas,antes:res.antes});encanto()
    },'rk-compra');
    const por=livres<1?'Todas as linhas estão seladas.':bloqueio(custo);b.disabled=!!por;if(por)b.title=por;r.append(b)
   }
   if(k==='weapon'){
    const inf=el('div','of-linhas'),custo=100+30*(i0.level||1);
    txt.append(el('small','',i.infusao?'Infundida: '+NOME_EL[i.infusao]:'Infusão: troque o elemento da arma (10 espólios + '+fmt(custo)+' ouro)'));
    for(const [e,mat] of Object.entries(ENCANTO.materiais)){
     const tem=conta(mat),b=button(NOME_EL[e]+' '+tem+'/10',async()=>{
      const res=await pedir('infundir',{slot:k,item:i0.starBase||i0.id,elemento:e},b,st);if(!res)return;
      efeito('encanto',{titulo:i0.name,linha:'Infundida com '+NOME_EL[e],cor:COR_EL[e],antes:res.antes});encanto()},'of-linha-b');
     b.style.color=COR_EL[e];const por=i.infusao===e?'Já infundida.':tem<10?'Faltam espólios: '+nomeItem(mat)+'.':bloqueio(custo);b.disabled=!!por;b.title=por||nomeItem(mat);inf.append(b)
    }
    txt.append(inf)
   }
   lista.append(r)
  }
  window.RPSom?.oficio?.('encanto',.4)
 }

 const abrir=o=>o==='forja'?forja():o==='joias'?joias():o==='encanto'?encanto():o==='poeira'?stars.open():null;
 return {abrir,peca,efeito,da}
})();
