// Vender em lote (incluído em Armory, depois de cadeados.js): várias peças da mochila de uma vez, no Ferreiro. O jogador escolhe até que
// raridade vender, vê peça por peça o que vai e toca para tirar ou pôr. O que ele cuidou nunca entra (cadeado, jóia, encantamento, forja,
// imbuimento, peça de chefe ou de Eco, acima de Raro), e a peça melhor que a do corpo (mais Poder ou, na bolsa, mais espaço) começa de fora, com uma seta. O servidor confere cada
// posição (vender_lote, servidor/revisao-geral.sql): se uma mudou de lugar, nada é vendido.
const RPLote=window.RPLote=(()=>{
 const TETO=2; // Raro
 let d=null,vai=new Set(),faixas=new Set([0,1]),ocupado=false,visto='';
 const aberto=()=>!!d?.open&&d.classList.contains('of-lote');
 function fora(i){
  const jo=i.starTag&&p?.joias?.[i.starTag];
  return RPCadeado.trancado(i)?'trancada':rankOf(i)>TETO?'acima de Raro':i.source||i.echoOf||i.premium?'de chefe ou Eco':jo?.p?.length?'com jóia':jo?.en||jo?.pe?'encantada':/~\d+$/.test(i.starBase||i.id)?'forjada':stars.resta(i)>0?'com imbuimento':''
 }
 // Quanto a peça melhoraria o herói se fosse vestida agora: o Poder a mais ou, na bolsa, os espaços a mais. Zero para a que não serve.
 const cabem=id=>book.get(id)?.stats?.capacity||0;
 function ganho(i,s){
  if(retired.has(i.slot)||reason(i,p.id,p.level,s.equipment))return 0;
  if(i.slot==='bag')return Math.max(0,cabem(i.id)-cabem(s.equipment.bag));
  let top=0;for(const k of i.slot==='ring'&&ring2Live?['ring','ring2']:[i.slot])try{top=Math.max(top,melhora(s,k,i.id))}catch{}return top
 }
 function monta(){
  const s=raw(),l=[],conta={};
  (s?.bag||[]).forEach((id,n)=>{const i=book.get(id);if(!i?.slot)return;const q=fora(i);if(q)conta[q]=(conta[q]||0)+1;else l.push({i,n,r:rankOf(i),g:ganho(i,s),v:i.kit?i.sellGold:Math.min(35,5+3*i.level)})});
  l.sort((a,b)=>a.r-b.r||b.v-a.v||a.n-b.n);return {l,conta}
 }
 const marca=o=>o.n+'|'+o.i.id;
 function escolhe(l){vai=new Set(l.filter(o=>faixas.has(o.r)&&!(o.g>0)).map(marca))}
 async function vende(l){
  if(ocupado||!l.length)return;ocupado=true;d.classList.add('dp-espera');const st=d.querySelector('.of-st');let aviso='';
  try{
   const a=await RPWorld.doing('vender_lote',{pecas:l.map(o=>[o.n,o.i.starBase||o.i.id])});
   if(a.erro)aviso=problem(a.erro);
   else{aviso=a.detalhe.itens+(a.detalhe.itens>1?' peças vendidas':' peça vendida')+' · +'+fmt(a.detalhe.ganho)+' ouro';log('Ferreiro · '+aviso,'good');window.RPSom?.coin?.();refresh(true)}
  }catch{aviso='Sem resposta do servidor. Tente de novo.'}
  finally{ocupado=false;d.classList.remove('dp-espera');const m=monta();escolhe(m.l);pinta(m);st.replaceChildren();(window.rkCoin||((e,t)=>e.append(t)))(st,aviso)}
 }
 function dica(b,o){
  const tira=()=>d.querySelector('.al-dica')?.remove();
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse')return;tira();const t=el('div','rw-tip fi-caixa al-dica');t.append(fichaDica(o.i,{hint:vai.has(marca(o))?'Toque para ficar com ela':'Toque para vender'}));d.append(t);
   const r=b.getBoundingClientRect(),j=d.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight,x=r.left-j.left-d.clientLeft;t.style.left=(x>w+10?x-w-8:Math.min(d.clientWidth-w-6,x+r.width+8))+'px';t.style.top=Math.max(4,Math.min(j.height-h-8,r.top-j.top-20))+'px'});
  for(const ev of ['pointerleave','pointerdown'])b.addEventListener(ev,tira)
 }
 function pinta(m=monta()){
  if(!aberto())return;d.querySelector('.al-dica')?.remove();visto=JSON.stringify([raw()?.bag,p.joias,p.locks]);
  const {l,conta}=m,g=d.querySelector('.al-grade'),y=g.scrollTop,vao=l.filter(o=>vai.has(marca(o))),total=vao.reduce((a,o)=>a+o.v,0);
  d.querySelector('.of-bolsa').lastChild.textContent=fmt(p.gold||0);
  for(const b of d.querySelectorAll('.lt-faixas button')){const r=+b.dataset.r;b.setAttribute('aria-pressed',String(faixas.has(r)));b.querySelector('small').textContent=l.filter(o=>o.r===r).length}
  g.replaceChildren(...l.map(o=>{
   const on=vai.has(marca(o)),b=el('button','of-peca'+(on?' lt-vai':''));b.type='button';b.style.setProperty('--rc',rarities[o.r]?.color||'#c2c7d1');b.append(frame(o.i));if(o.g>0){const s=el('i','lt-melhor','▲');s.title='Melhor que a que você usa';b.append(s)}
   b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',o.i.name+' · '+fmt(o.v)+' ouro'+(o.g>0?' · melhor que a sua':''));b.onclick=()=>{on?vai.delete(marca(o)):vai.add(marca(o));pinta(m)};dica(b,o);return b}));
  if(!l.length)g.append(el('p','lt-nada','Nenhuma peça para vender em lote.'));g.scrollTop=y;
  const f=Object.entries(conta),seta=l.filter(o=>o.g>0&&!vai.has(marca(o))).length,partes=f.map(([q,n])=>n+' '+(n>1?q.replace(/ada$/,'adas'):q));if(seta)partes.unshift(seta+' com ▲ (melhor que a sua)');
  d.querySelector('.dp-nota').textContent=partes.length?'Ficam com você: '+partes.join(' · ')+'.':'Toque numa peça para tirar ou pôr na venda.';
  const b=d.querySelector('.lt-vende');b.disabled=!vao.length||ocupado;b.replaceChildren();(window.rkCoin||((e,t)=>e.append(t)))(b,vao.length?'Vender '+vao.length+(vao.length>1?' peças':' peça')+' · +'+fmt(total)+' ouro':'Escolha o que vender');b.onclick=()=>vende(vao)
 }
 function abrir(){
  if(!inTown()){notify('O Ferreiro atende na praça da cidade.');return}
  if(!window.RPWorld?.live()){notify('Entre no mundo online para vender.');return}
  d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela of-banca of-lote';ocupado=false;
  const cab=el('header'),ouro=el('b','of-bolsa');ouro.append(icAtrib('ouro'),fmt(p.gold||0));const x=button('×',()=>d.close(),'of-x');x.setAttribute('aria-label','Fechar');cab.append(el('h2','','Vender em lote'),ouro,x);
  const faixa=el('div','lt-faixas');faixa.setAttribute('role','group');faixa.setAttribute('aria-label','Raridades');
  for(let r=0;r<=TETO;r++){const b=button(rarities[r].name,()=>{faixas.has(r)?faixas.delete(r):faixas.add(r);const m=monta();for(const o of m.l)if(o.r===r)faixas.has(r)&&!(o.g>0)?vai.add(marca(o)):vai.delete(marca(o));pinta(m)});b.dataset.r=r;b.style.setProperty('--rc',rarities[r].color);b.append(el('small'));faixa.append(b)}
  const lado=el('section','dp-lado');lado.append(faixa,el('div','al-grade'));
  const pe=el('div','dp-pe'),st=el('p','of-st');st.setAttribute('role','status');pe.append(el('p','dp-nota'),st);const fim=el('div','lt-fim');fim.append(button('','','rk-compra lt-vende'));
  d.append(cab,lado,pe,fim);d.onclose=null;if(!d.open)d.showModal();const m=monta();escolhe(m.l);pinta(m)
 }
 setInterval(()=>{if(!aberto())return;if(!p||p.dead||!inTown())return d.close();if(!ocupado&&JSON.stringify([raw()?.bag,p.joias,p.locks])!==visto){const m=monta(),tem=new Set(m.l.map(marca));vai=new Set([...vai].filter(k=>tem.has(k)));pinta(m)}},300);
 return {abrir,aberto,monta}
})();
