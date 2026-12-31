// Farm offline na tela (pedido do dono, 29/12/2026: "eu sair do jogo e meu persoangem continuar farmando ter um tempo limite de 6 horas de estamina offiline e se for
// vip vão ser 12 horas"). Incluído em world-online.js. Quem mede e paga é o servidor (servidor/farm-offline.sql); os números estão em offline.json. Aqui:
//  · a janela "Enquanto você esteve fora", uma vez por ausência; · a seção do Farm manager (tecla Y): se já dá para sair, estamina e poções;
//  · um aviso no registro quando a caçada fica pronta; · o que o herói vende offline é o que está marcado em "Vender na caçada".
//  RPOffline.receber(offline, dormiu) → chega no primeiro sync e no que paga o aparelho que dormiu · painel() e pinta() → Farm manager · tique(caçando) → a cada segundo.
const RPOffline=window.RPOffline=(()=>{
 const el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e},num=n=>Math.floor(n).toLocaleString('pt-BR'),seg=()=>performance.now()/1000;
 const hora=s=>{if(s>0&&s<60)return Math.ceil(s)+' s';const m=Math.max(0,Math.round(s/60)),h=Math.floor(m/60);return h?h+' h'+(m%60?' '+m%60+' min':''):m+' min'};
 const area=id=>Frontier.regions[id]?.name||'',soma=o=>Object.values(o||{}).reduce((a,b)=>a+b,0),CONFERE=20;
 let E=null,em=0,d=null,caixa=null,visto='',pedindo=false,prox=0,enviado=null,aqui={a:0,s:0,dito:false};
 const FIM={morte:'Você morreu. A caçada terminou.',estamina:'A estamina acabou.',pocao:'As poções acabaram.',ouro:'O ouro para as poções acabou.'};
 function receber(o,dormiu){
  if(!o)return;guarda(o);enviado=JSON.stringify([...(o.vende||[])].sort());const u=o.ultimo;if(!u)return;
  if(dormiu&&u.livro)window.RPCaderno?.receber({n:u.livro});
  const viu=()=>{RPWorld.doing('offline',{acao:'visto'}).catch(()=>{})}; // só depois de mostrar: o que se perder no caminho volta na próxima entrada
  if(u.cacou>0){mostra(u);return viu()}
  const t=u.fim==='estamina'?'Farm offline: a estamina tinha acabado, e o herói descansou.':u.fim==='pocao'?'Farm offline: sem poções na mochila, o herói não caçou.':u.fim==='ouro'?'Farm offline: sem poções e sem ouro para comprar, o herói não caçou.':'Farm offline: faltava caçar mais '+hora(u.falta||60)+' no mapa antes de sair.';
  log(t,'bad');notify(t);viu()
 }
 const guarda=o=>{E={...E,...o};em=seg();visto=''};
 // ── A volta
 const linha=(c,nome,valor)=>{const r=el('div','fo-n '+c);r.append(el('span','',nome),el('b','',valor));return r};
 function peca(id,n){
  const i=Armory.book.get(id),b=el('button','fo-peca'),t=el('span','',i?.name||id);if(!i)return null;b.type='button';b.style.setProperty('--rc',Armory.rarities[i.rank??0]?.color||'#ffefd4');b.append(Armory.icon(i),t);if(n>1)b.append(el('em','',n+'×'));b.onclick=()=>Armory.wiki.abrir({item:i});return b
 }
 const ordem=o=>Object.entries(o||{}).map(([id,n])=>({id,n,i:Armory.book.get(id)})).filter(x=>x.i).sort((a,b)=>/^pet-/.test(b.id)-/^pet-/.test(a.id)||!!b.i.slot-!!a.i.slot||(b.i.rank||0)-(a.i.rank||0)||(b.i.level||0)-(a.i.level||0));
 function mostra(u){
  d?.remove();d=el('dialog','gd-win of-toca-fora');d.id='rp-offline';d.setAttribute('aria-labelledby','fo-titulo');d.addEventListener('keydown',e=>e.stopPropagation());
  const D=d,topo=el('header'),t=el('b','','Enquanto você esteve fora'),x=el('button','','×'),corpo=el('div','fo-corpo'),pe=el('footer'),ok=el('button','fo-ok','Continuar');t.id='fo-titulo';x.type=ok.type='button';x.dataset.fechar='';x.setAttribute('aria-label','Fechar');x.onclick=ok.onclick=()=>D.close();topo.append(t,x);
  const cab=el('div','fo-cab'),fotos=el('div','fo-fotos'),mortes=Object.entries(u.mortes||{}).sort((a,b)=>b[1]-a[1]);
  for(const [id,n] of mortes.slice(0,4)){const f=el('figure','');f.title=RPCaderno.nome(id);f.append(RPCaderno.foto(id,false),el('figcaption','',num(n)));fotos.append(f)}
  const quem=el('div','fo-quem');quem.append(el('strong','',area(u.area)),el('span','','Caçou '+hora(u.cacou)),...(u.heroi&&u.heroi!==p?.id?[el('small','',classes.find(c=>c.id===u.heroi)?.name||'')]:[]),...FIM[u.fim]?[el('small','',FIM[u.fim])]:[]);cab.append(quem,fotos);corpo.append(cab);
  if(u.salvou)corpo.append(el('p','fo-nivel','A Fênix salvou você '+num(u.salvou)+(u.salvou===1?' vez.':' vezes.')));
  if(u.morte){
   const aviso=el('p','fo-nivel',u.morte.bencao?'Bênção consumida. Você manteve o XP.':u.morte.perdeu?'Penalidade de morte −'+num(u.morte.perdeu)+' XP.':'Sem perda de XP.');
   aviso.style.color='#ffabab';corpo.append(aviso)
  }
  if(u.nivel?.[1]<u.nivel?.[0])corpo.append(el('p','fo-nivel','Caiu do nível '+u.nivel[0]+' para o '+u.nivel[1]));
  if(u.nivel?.[1]>u.nivel?.[0])corpo.append(el('p','fo-nivel','Subiu do nível '+u.nivel[0]+' para o '+u.nivel[1]));
  const g=el('div','fo-numeros'),ouro=u.ouro+u.espolio+(u.vendeu?.[1]||0);g.append(linha('fo-xp',u.morte?'XP da caça':'XP','+'+num(u.xp)),linha('fo-ouro','Ouro','+'+num(ouro)),linha('','Monstros',num(soma(u.mortes))));if(u.poeira)g.append(linha('','Poeira Estelar','+'+num(u.poeira)));corpo.append(g);
  const notas=[];if(u.vendeu?.[0])notas.push(u.vendeu[0]===1?'1 item vendido, como você marcou em Vender na caçada.':num(u.vendeu[0])+' itens vendidos, como você marcou em Vender na caçada.');
  const goles=soma(u.pocoes);if(goles)notas.push(goles===1?'Bebeu 1 poção.':'Bebeu '+num(goles)+' poções.');
  const novas=soma(u.comprou);if(novas)notas.push('A recompra comprou '+num(novas)+' poções por '+num(u.gastou)+' de ouro.');
  for(const id of (u.caderno||[]).slice(0,3))notas.push('Caderno: nova página de '+RPCaderno.nome(id)+'.');
  const itens=ordem(u.itens),guardou=ordem(u.depot);
  if(itens.length){const l=el('div','fo-pecas');l.append(...itens.map(o=>peca(o.id,o.n)).filter(Boolean));corpo.append(el('h4','','Na mochila'),l)}
  if(guardou.length){const l=el('div','fo-pecas');l.append(...guardou.map(o=>peca(o.id,o.n)).filter(Boolean));corpo.append(el('h4','','A mochila encheu: foi para o depot e a bolsa trancada'),l)}
  if(u.perdeu)notas.push(u.perdeu===1?'1 item comum não coube e ficou para trás.':num(u.perdeu)+' itens comuns não couberam e ficaram para trás.');
  if(notas.length){const l=el('ul','fo-notas');l.append(...notas.map(n=>el('li','',n)));corpo.append(l)}
  corpo.append(barra());pe.append(ok);d.append(topo,corpo,pe);d.addEventListener('close',()=>{D.remove();if(d===D)d=null},{once:true});document.body.append(d);d.showModal();ok.focus({preventScroll:true});
  const mais=()=>corpo.toggleAttribute('data-mais',corpo.scrollHeight-corpo.clientHeight-corpo.scrollTop>6);corpo.onscroll=mais;requestAnimationFrame(mais);
  log('Farm offline · '+hora(u.cacou)+(u.morte?' · Morte · ':' · ')+(u.xp>=(u.morte?.perdeu||0)?'+':'')+num(u.xp-(u.morte?.perdeu||0))+' XP · +'+num(ouro)+' ouro',u.morte?'bad':'good')
 }
 // ── Estamina: volta sozinha com o herói fora da caçada offline
 const resta=()=>E?Math.min(E.limite,E.resta+(seg()-em)*E.limite/Math.max(1,E.volta)):0;
 function barra(){
  const b=el('div','fo-est'),r=resta(),t=el('div','fo-trilho'),i=el('i');i.style.width=(E?.limite?100*r/E.limite:0)+'%';t.append(i);b.append(el('span','','Estamina offline'),el('b','',hora(r)+' de '+hora(E?.limite||0)),t);
  b.append(el('small','',E?.vip?'VIP: até 12 horas. Volta sozinha.':'Volta sozinha. Com VIP são 12 horas.'));return b
 }
 // ── No Farm manager
 function painel(){caixa=el('div','fo');caixa.id='rp-farm-offline';visto='';return caixa}
 async function confere(){
  if(pedindo||!window.RPWorld?.live())return;pedindo=true;prox=seg()+CONFERE;
  try{const r=await RPWorld.doing('offline',{acao:'estado'});if(!r.erro)guarda(r)}catch{}finally{pedindo=false}
 }
 function pinta(){
  if(!caixa||!p)return;caixa.hidden=!E?.cfg?.ligado;if(caixa.hidden)return;if(seg()>=prox)confere();
  const q=E.pronto,falta=q?Math.max(0,q.falta-(seg()-em)):0,k=[q?.area,Math.ceil(falta/60),q?.hora,Math.floor(resta()/60),JSON.stringify(q?.pocoes||0),E.vip].join('|');if(k===visto)return;visto=k;
  const pronto=q&&falta<=0,s=el('p','fo-agora'+(pronto?' fo-pronto':''),!q?'Entre numa caçada e saia do jogo de dentro dela: o herói continua lá.':pronto?'Farm pronto. Se morrer, a caça para e você pode perder XP.':'Cace mais '+Math.max(1,Math.ceil(falta/60))+' min aqui antes de sair.'),l=el('div','fo-dados');
  if(pronto&&q.hora)l.append(linha('','Monstros por hora fora',num(q.hora*(E.cfg.ritmo||100)/100)));
  for(const [t,nome,compra] of [['vida','Poções de vida dão para','Recompra de vida, jogo fechado'],['mana','Poções de mana dão para','Recompra de mana, jogo fechado']]){const o=q?.pocoes?.[t];if(o?.custo)l.append(linha('',compra,num(o.custo)+' ouro/h'));else if(o)l.append(linha(o.dura<resta()?'fo-curto':'',nome,hora(o.dura)))}
  caixa.replaceChildren(el('h5','','Farm offline'),s,l,barra(),el('small','pc-nota','Rende '+(E.cfg.ritmo||100)+'% da caçada com a tela aberta. Não vale em dungeon nem no mapa PvP.'))
 }
 // ── A cada segundo, com o jogo aberto
 function tique(cacando){
  if(!p||!window.RPWorld?.live()||!E?.cfg?.ligado)return;
  // O que ele marca em "Vender na caçada" vale offline: o servidor guarda uma cópia.
  const v=window.RPVendaCaca?JSON.stringify([...RPVendaCaca.marcados()].sort()):null;if(v!==null&&v!==enviado&&seg()>=aqui.manda){aqui.manda=seg()+4;const antes=enviado;enviado=v;RPWorld.doing('offline',{acao:'vende',tipos:JSON.parse(v)}).catch(()=>{enviado=antes})}
  const a=cacando&&Frontier.locate(p)?.id||0;if(!a||a!==aqui.a){aqui={a,s:0,dito:false,manda:aqui.manda||0};return}
  if(!aqui.dito&&++aqui.s>=60*E.cfg.medir[0]+5){aqui.dito=true;confere().then(()=>{if(E.pronto&&E.pronto.falta<=0&&E.pronto.area===aqui.a)log('Farm offline com risco de morte. Tempo máximo de '+hora(resta())+'.','good');else if(E.pronto){aqui.s=Math.max(0,60*E.cfg.medir[0]-E.pronto.falta);aqui.dito=false}})}
 }
 return {receber,mostra,painel,pinta,tique,confere,estado:()=>E}
})();
