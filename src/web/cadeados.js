// Cadeados e venda por quantidade. Roda no escopo de armory.js (usa el, button, icon, rankOf, rarities, book) e abre para o jogo
// inteiro em window.RPCadeado. O servidor decide de verdade (venda-cadeados.sql); aqui é a tela: selo de cadeado, barra de
// quantidade e a pergunta antes de vender equipamento ou item acima de Raro.
const RPCadeado=(()=>{
 const locks=()=>p?.locks&&typeof p.locks==='object'?p.locks:{};
 // Peça vestível tranca pela marca (Poeira Estelar); o que empilha, pelo tipo ('#'||id).
 const marca=i=>i?.starTag||(i&&!i.slot?'#'+(i.starBase||i.id):null);
 const trancado=i=>{const k=marca(i);return !!k&&!!locks()[k]};
 // Equipamento ou item acima de Raro (raridade 3+) pede confirmação antes de vender.
 const bom=i=>!!i&&(i.slot!=null||rankOf(i)>=3);
 const nomeRank=i=>rarities[rankOf(i)]?.name||'';

 // Selo de cadeado numa casa ou num frame de item.
 function selo(frame,i){
  const tem=frame.querySelector('.rw-cadeado');
  if(trancado(i)){frame.classList.add('rw-trancado');if(!tem)frame.append(el('span','rw-cadeado'))}
  else{frame.classList.remove('rw-trancado');tem?.remove()}
  return frame
 }

 // Janela com a moldura do kit. Devolve {win, corpo, fechar} e já abre.
 function janela(titulo){
  const d=document.createElement('dialog');d.className='gd-win rp-cadeado-win of-toca-fora';
  d.innerHTML='<header><b></b><button type="button" data-fechar aria-label="Fechar">×</button></header><section></section>';
  d.querySelector('header b').textContent=titulo;
  document.body.append(d);
  const fechar=()=>{d.close();d.remove()};
  d.querySelector('[data-fechar]').onclick=fechar;
  d.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation()},true);
  d.addEventListener('close',()=>d.isConnected&&d.remove());
  d.showModal();
  return {win:d,corpo:d.querySelector('section'),fechar}
 }

 // Saiu da loja, viajou ou morreu com a pergunta aberta: ela some junto, sem vender nada.
 const fecha=()=>{for(const d of document.querySelectorAll('dialog.rp-cadeado-win'))d.remove()};
 window.addEventListener('rp-hunt-travel',fecha);

 const moeda=(b,txt)=>{(window.rkCoin||((e,t)=>e.append(t)))(b,txt);return b};

 // Uma peça na pergunta: o nome na cor da raridade, a raridade escrita e quanto ela dá.
 function linha(i,q=1,v=0){
  const l=el('div','gd-linha'),t=el('div','rp-cad-nome');l.style.setProperty('--rc',rarities[rankOf(i)]?.color||'#c2c7d1');t.append(el('b','',i.name+(q>1?' ×'+q:'')),el('small','',nomeRank(i)));l.append(icon(i),t);if(v)l.append(moeda(el('strong','rp-cad-v'),v.toLocaleString('pt-BR')+' ouro'));return l
 }

 // Barra para escolher quanto vender (1 até max). onVender(n) faz a venda. Para peça única (max 1) é só confirmar.
 function barra(i,max,venda,onVender){
  const {corpo,fechar}=janela('Vender '+i.name);
  corpo.append(linha(i));
  let n=max;
  const resumo=el('p','rp-cad-resumo');
  const faixa=RPJanela.faixa(max,max,'Quantidade para vender');
  const pinta=()=>{n=Math.max(1,Math.min(max,faixa.valueAsNumber||1));resumo.replaceChildren();resumo.append('Vender '+n+(max>1?' de '+max:'')+' · ');resumo.append(...moeda(el('span','rk-vende'),'+'+(venda*n).toLocaleString('pt-BR')+' ouro').childNodes)};
  if(max>1){faixa.addEventListener('input',pinta);corpo.append(faixa)}
  corpo.append(resumo);pinta();
  const acoes=el('div','gd-acoes');
  const ok=button('Vender',()=>{fechar();onVender(n)},'gd-ok');
  acoes.append(ok,button('Cancelar',fechar));corpo.append(acoes);
  ok.focus({preventScroll:true})
 }

 // Pergunta de confirmação para equipamento ou item acima de Raro. Para empilhável, a barra já é a confirmação.
 function confirmar(i,venda,onOk){
  const {corpo,fechar}=janela('Vender '+i.name);
  corpo.append(linha(i));
  corpo.append(el('p','rp-cad-resumo',(i.slot?'Equipamento':nomeRank(i))+' · você vai receber '+venda.toLocaleString('pt-BR')+' de ouro.'));
  const acoes=el('div','gd-acoes');
  const ok=button('Vender mesmo assim',()=>{fechar();onOk()},'gd-ok');
  acoes.append(ok,button('Manter',fechar));corpo.append(acoes);
  ok.focus({preventScroll:true})
 }

 // Vários de uma vez (Ferreiro e Casa de Caça): com item que pede pergunta no meio, mostra quais são antes de vender.
 //  itens: [item, quantos, ouro por todos] ou só o item · pergunta: quais pedem (na Casa de Caça, os acima de Raro)
 function confirmarLote(itens,total,onOk,{pergunta=i=>rankOf(i)>=3,titulo='Vender espólio'}={}){
  const conta=new Map();let n=0;for(const x of itens){const [i,q,v]=Array.isArray(x)?x:[x,1,x.sellGold];n+=q;if(pergunta(i)){const t=conta.get(i.id)||[i,0,0];t[1]+=q;t[2]+=v||0;conta.set(i.id,t)}}
  if(!conta.size)return onOk();
  const {corpo,fechar}=janela(titulo),l=[...conta.values()].sort((a,b)=>rankOf(b[0])-rankOf(a[0])||b[2]-a[2]),lista=RPPassa.liga(RPJanela.rola(el('div','rp-cad-lista')));
  lista.append(...l.map(([i,q,v])=>linha(i,q,v)));corpo.append(lista);
  corpo.append(el('p','rp-cad-resumo','Ao todo, '+n.toLocaleString('pt-BR')+(n>1?' itens':' item')+' por '+total.toLocaleString('pt-BR')+' de ouro.'));
  const acoes=el('div','gd-acoes'),ok=button('Vender tudo',()=>{fechar();onOk()},'gd-ok');acoes.append(ok,button('Manter',fechar));corpo.append(acoes);ok.focus({preventScroll:true})
 }

 // Decide o fluxo de venda. venderN(n) é quem chama o servidor; trava(valor) liga/desliga o cadeado.
 //  i: item · max: quantas iguais existem · venda: ouro por unidade · venderN · say: mostra aviso.
 function vender({i,max,venda,venderN,say}){
  if(trancado(i))return say?.('Item trancado. Abra o cadeado para vender.');
  if(!i.slot&&max>1)return barra(i,max,venda,venderN);      // empilhável: barra até o máximo
  if(bom(i))return confirmar(i,venda,()=>venderN(1));        // equipamento ou acima de Raro: pergunta
  venderN(1)                                                 // resto: direto
 }

 // Botão de cadeado para uma linha/menu. onToggle(trancar:boolean) chama o servidor.
 function botao(i,onToggle){
  const t=trancado(i);
  const b=button('',()=>onToggle(!t),'rk-cadeado-btn'+(t?' rk-trancado':'')),nome=t?'Destrancar':'Trancar';b.append(el('i'),el('span','',nome));b.setAttribute('aria-label',nome+' '+i.name);
  b.title=t?'Trancado: não vende, não é jogado fora nem anunciado. Toque para abrir':'Trancar para não vender, jogar fora ou anunciar sem querer';
  return b
 }

 return {marca,trancado,bom,selo,barra,confirmar,confirmarLote,vender,botao,fecha};
})();
window.RPCadeado=RPCadeado;
