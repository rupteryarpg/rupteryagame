// Venda na caçada (incluído em Armory, depois de vender.js). Pedido do dono em 29/12/2026: "O jogador deve escolher o que ele quer vender [...] Aí ele põe e
// o personagem vai vendendo automaticamente na hunt mesmo". A escolha fica no Farm manager (hunt.js, tecla Y) e nada vem marcado. Com o Auto farm ligado, o herói
// vende o que foi marcado a cada CADA segundos, ou antes se a mochila estiver quase cheia, pelo preço do Ferreiro.
// O que o Ferreiro guarda fica guardado aqui também (RPVender.lista → livre), e mais: peça de um preset, com Pedra da Guarda, e a que será melhor que a do corpo
// quando o herói chegar no nível dela. O servidor confere tudo outra vez e paga (vender_caca, servidor/venda-na-caca.sql).
const RPVendaCaca=window.RPVendaCaca=(()=>{
 const TIPOS=[['comum','Comum',0],['incomum','Incomum',1],['raro','Raro',2],['espolio','Espólio'],['joias','Jóias']];
 const CADA=60,APERTO=10,ESPERA=10,VAGAS=3,NIVEIS=5,GUARDA='rp-venda-caca-v1',seg=()=>performance.now()/1000;
 // A escolha é da conta e do herói: outra conta no mesmo aparelho começa sem nada marcado.
 let todas={};try{todas=JSON.parse(localStorage.getItem(GUARDA)||'{}')||{}}catch{}
 const dono=()=>(window.RPWorld?.user?.()||'local')+'/'+p.id,marcados=()=>new Set((Array.isArray(todas[dono()])?todas[dono()]:[]).filter(t=>TIPOS.some(x=>x[0]===t)));
 function marca(t){
  const m=marcados();m.has(t)?m.delete(t):m.add(t);todas[dono()]=[...m];trava=seg()+ESPERA; // um tempo para desfazer um toque errado
  try{localStorage.setItem(GUARDA,JSON.stringify(todas))}catch{}
 }
 const tipo=o=>o.t==='peca'?TIPOS.find(t=>t[2]===o.r)?.[0]:o.t==='espolio'?'espolio':o.i.joia?'joias':null;
 // Peça que o herói ainda não tem nível para usar, mas logo terá, e que será melhor que a do corpo.
 function logo(i,s){
  if(!i.slot||retired.has(i.slot)||!(i.level>p.level)||i.level-p.level>NIVEIS||reason(i,p.id,i.level,s.equipment))return false;
  if(i.slot==='bag')return (i.stats?.capacity||0)>(book.get(s.equipment.bag)?.stats?.capacity||0);
  for(const k of i.slot==='ring'&&ring2Live?['ring','ring2']:[i.slot])try{if(melhora(s,k,i.id)>0)return true}catch{}return false
 }
 // Tudo o que pode ser vendido na caçada, com o tipo de cada um, marcado ou não.
 function lista(){
  const s=raw();if(!s)return [];const presets=new Set((Array.isArray(p.presets)?p.presets:[]).flatMap(P=>Object.values(P?.e||{}).map(v=>v?.[1])));
  return RPVender.lista().filter(o=>o.livre&&(o.q=tipo(o))&&!(o.i.starTag&&(presets.has(o.i.starTag)||p.joias?.[o.i.starTag]?.g))&&!logo(o.i,s))
 }
 const soma=l=>l.reduce((a,o)=>({n:a.n+o.max,v:a.v+o.max*o.v}),{n:0,v:0});
 // ── A venda
 let ligado=false,ocupado=false,trava=0,prox=0,ultimo=0,falhou=false,V;
 const zera=()=>{V={n:0,v:0,itens:new Map(),vezes:0};visto=''};
 function tique(on){
  const t=seg();
  if(!on||!p||p.dead||!window.RPWorld?.live()||!marcados().size){ligado=false;return}
  if(!ligado){ligado=true;prox=t+ESPERA}
  if(ocupado||t<trava)return;
  const s=raw();if(!s||t<prox&&!(t>=ultimo+APERTO&&capacity(s.equipment)-used(s.bag)<=VAGAS))return;
  ultimo=t;const m=marcados(),l=lista().filter(o=>m.has(o.q)).slice(0,200);
  if(!l.length){prox=t+APERTO;return}
  prox=t+CADA;vende(l)
 }
 async function vende(l){
  ocupado=true;const h=p;
  try{
   const a=await RPWorld.doing('vender_caca',{pecas:l.map(o=>[o.n,o.i.starBase||o.i.id,o.max])});
   // A mochila mudou no meio do pedido (uma poção usada): confere de novo logo. Outra recusa espera a próxima vez.
   if(a.erro){falhou=a.erro!=='mudou';prox=trava=seg()+(falhou?CADA:APERTO);return}
   const {itens:n,ganho:v}=a.detalhe;falhou=false;V.n+=n;V.v+=v;V.vezes++;
   for(const o of l){const x=V.itens.get(o.i.starBase||o.i.id)||{i:o.i,n:0,v:0};x.n+=o.max;x.v+=o.max*o.v;V.itens.set(o.i.starBase||o.i.id,x)}
   log('Auto farm · '+(n===1?'1 item vendido':fmt(n)+' itens vendidos')+' · +'+fmt(v)+' ouro','good');float(h.x,h.y-58,'+'+fmt(v)+' ouro','#ffe2a1');refresh(true)
  }catch{falhou=true;prox=trava=seg()+CADA}
  finally{ocupado=false}
 }
 // ── No Farm manager
 let caixa=null,visto='',aberta=false;
 function painel(){
  caixa=el('div','vd');caixa.id='rp-venda';const g=el('div','vd-tipos');
  for(const [k,nome,r] of TIPOS){const b=button(nome,()=>{marca(k);pinta()});b.dataset.k=k;if(r!=null)b.style.setProperty('--rc',rarities[r].color);b.append(el('small'));g.append(b)}
  const ver=button('Ver',()=>{aberta=!aberta;visto='';pinta()},'vd-ver');
  const feito=el('div','qt vd-feito');feito.append(el('span'),ver);
  caixa.append(el('h5','','Vender na caçada'),g,el('small','pc-nota vd-agora'),feito,el('div','vd-lista'),el('small','pc-nota','Pelo preço do Ferreiro, com o Auto farm ligado: a cada 1 minuto, ou antes se a mochila encher.'),
   el('small','pc-nota','Não vende: acima de Raro, com cadeado, com jóia, encantado, forjado, imbuído, de chefe, de preset ou melhor que o seu.'));
  zera();return caixa
 }
 function pinta(){
  if(!caixa||!p)return;const m=marcados(),s=raw(),k=[dono(),p.level,[...m],V.vezes,aberta,falhou,s?.bag?.join(),JSON.stringify([s?.equipment,p.locks,p.joias,p.presets])].join('|');if(k===visto)return;visto=k;
  const l=lista(),vai=soma(l.filter(o=>m.has(o.q)));
  for(const b of caixa.querySelectorAll('.vd-tipos button')){const n=soma(l.filter(o=>o.q===b.dataset.k)).n,on=m.has(b.dataset.k);b.setAttribute('aria-pressed',String(on));b.lastChild.textContent=n?fmt(n):''}
  caixa.querySelector('.vd-agora').textContent=!m.size?'Nada marcado. Toque no que o herói pode vender sozinho.':falhou?'A última venda não saiu. O herói tenta de novo em 1 minuto.':vai.n?'Na mochila agora: '+fmt(vai.n)+(vai.n===1?' item':' itens')+' · '+fmt(vai.v)+' ouro':'Nada disso na mochila agora.';
  const f=caixa.querySelector('.vd-feito'),c=caixa.querySelector('.vd-lista'),ver=f.lastChild;f.hidden=!V.n;c.hidden=!V.n||!aberta;
  f.firstChild.textContent='Vendido nesta caçada: '+fmt(V.n)+(V.n===1?' item':' itens')+' · +'+fmt(V.v)+' ouro';ver.textContent=aberta?'Fechar':'Ver';ver.setAttribute('aria-expanded',String(aberta));
  if(!c.hidden)c.replaceChildren(...[...V.itens.values()].sort((a,b)=>b.v-a.v).map(x=>{const r=el('div','vd-linha'),n=el('span','',x.i.name+(x.n>1?' ×'+fmt(x.n):''));n.style.color=rarities[rankOf(x.i)]?.color||'';r.append(n,el('b','','+'+fmt(x.v)));return r}))
 }
 return {tique,painel,pinta,zera,lista,marcados,marca,vendido:()=>({n:V?.n||0,v:V?.v||0})}
})();
