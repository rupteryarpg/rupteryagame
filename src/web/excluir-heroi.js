// A pergunta antes de excluir um personagem no Lobby (pedido do dono, 29/12/2026: "preciso melhorar essa tela no laucher do game"). Antes era o
// aviso do navegador, que no programa do Windows virava uma janela branca. Incluído em world-online.js; desenho em excluir-heroi.css.
//  RPExcluir.pergunta(c, ficha) → promessa: true só no botão vermelho. Esc, ×, Cancelar, o voltar do celular e o toque fora respondem false.
// Aqui só se pergunta. Quem zera é o servidor (excluir_personagem): mudou o que ele apaga ou guarda, mude SAI e FICA.
const RPExcluir=(()=>{
 const SAI=[['hunt','Nível, XP, abates e pontos'],['bolsa','Itens, equipamentos e jóias'],['pata','Pets'],['caderno','Quests, Caderno e runas'],['poeira','Poeira Estelar e Ecos']];
 const FICA=[['online','Nome e skin'],['ouro','Ouro da conta'],['bau','Depot e bolsa trancada'],['casa','Casa e guilda']];
 const ESPERA=500; // o segundo toque de quem apertou "Excluir personagem" duas vezes não cai no botão vermelho
 const el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e};
 const icone=nome=>{const i=el('i','rp-ico ex-i');i.dataset.icone=nome;i.setAttribute('aria-hidden','true');return i};
 const lista=(c,titulo,linhas)=>{const d=el('div',c),u=el('ul');for(const [i,t] of linhas){const l=el('li');l.append(icone(i),el('span','',t));u.append(l)}d.append(el('h3','',titulo),u);return d};
 const botao=(t,c,f)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
 // O herói em repouso, no tamanho dele no jogo (o Anão é mais baixo), virado para a direita como nos retratos.
 function vivo(tela,id,aberta){
  const a=RAW[id],an=a?.anims?.idle,g=tela.getContext('2d'),parado=matchMedia('(prefers-reduced-motion: reduce)').matches;if(!an||!a.height)return;
  const z=a.scale*2,x=tela.width/2,y=tela.height-14;let antes=-1;
  const pinta=t=>{
   if(!aberta())return;requestAnimationFrame(pinta);
   const im=imgs[id]?.idle,f=parado?0:Math.floor(t/150)%an.n;if(f===antes||!im?.complete||!im.naturalWidth)return;antes=f;
   g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,tela.width,tela.height);g.imageSmoothingEnabled=false;g.translate(x,y);
   g.fillStyle='#0b0710a0';g.beginPath();g.ellipse(0,0,42,7,0,0,Math.PI*2);g.fill();if(a.mirror??drawnFacingLeft.has(id))g.scale(-1,1);
   g.drawImage(im,f*a.w,0,a.w,an.h,Math.round(-a.ax*z),Math.round(-a.foot*z),Math.round(a.w*z),Math.round(an.h*z))
  };requestAnimationFrame(pinta)
 }
 function pergunta(c,ficha){
  if(document.getElementById('rp-excluir'))return Promise.resolve(false);
  const d=el('dialog','gd-win of-toca-fora'),skins=skinList(c);d.id='rp-excluir';d.setAttribute('role','alertdialog');d.setAttribute('aria-labelledby','ex-titulo');d.setAttribute('aria-describedby','ex-aviso');
  const topo=el('header'),titulo=el('b','','Excluir personagem'),x=botao('×','',()=>d.close());titulo.id='ex-titulo';x.dataset.fechar='';x.setAttribute('aria-label','Fechar');topo.append(titulo,x);
  // Quem é, e a que nível volta. O nome é do jogador: nunca se traduz.
  const heroi=el('div','ex-heroi'),tela=el('canvas'),quem=el('div','ex-quem'),nome=el('b','ex-nome',ficha.nick||c.name),nivel=el('p','ex-nivel'),seta=el('i','ex-seta');
  tela.width=230;tela.height=136;tela.setAttribute('aria-hidden','true');if(ficha.nick)nome.setAttribute('translate','no');seta.setAttribute('aria-hidden','true');
  nivel.append(el('em','','Nv. '+(ficha.level||1)),seta,el('em','ex-um','Nv. 1'));quem.append(nome,el('span','ex-classe',c.name),nivel,el('small','','Recomeça com o kit inicial'));heroi.append(tela,quem);
  const listas=el('div','ex-listas');listas.append(lista('ex-sai','Você perde',SAI),lista('ex-fica','Continua com você',FICA));
  const corpo=el('div','ex-corpo');corpo.append(heroi,listas);
  const pe=el('footer'),aviso=el('p','ex-aviso'),acoes=el('div','gd-acoes'),abriu=performance.now();aviso.id='ex-aviso';aviso.append(icone('chefes'),el('span','','Não dá para desfazer.'));
  const nao=botao('Cancelar','',()=>d.close());
  acoes.append(botao('Excluir personagem','gd-mal',()=>{if(performance.now()-abriu>ESPERA)d.close('sim')}),nao);pe.append(aviso,acoes);d.append(topo,corpo,pe);
  d.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation()});
  return new Promise(ok=>{
   d.addEventListener('close',()=>{d.remove();ok(d.returnValue==='sim')},{once:true});
   document.body.append(d);d.showModal();nao.focus({preventScroll:true}); // Enter sem querer cai no Cancelar
   vivo(tela,(skins.find(s=>s[0]===costumes[c.id])||skins[0])[0],()=>d.open)
  })
 }
 return {pergunta}
})();
