
import {catalogoCompleto} from './loja-teste.js';
export function itensPorAba(itens,classe,opts={}){
 return catalogoCompleto(itens,{...opts,classe:''}).filter(id=>!classe||(classe==='comuns'?!itens[id].classe:itens[id].classe===classe));
}
export function criarModMenu(api){
 const btn=document.createElement('button');btn.id='rpGearQuick';btn.type='button';btn.textContent='MOD MENU';btn.title='Laboratório · F9';
 const modal=document.createElement('div');modal.id='rpLojaTeste';modal.className='rp-gear-modal';modal.hidden=true;
 modal.innerHTML='<section role="dialog" aria-modal="true" aria-label="Mod Menu"><header><div><small>RUPTERYA · LABORATÓRIO LOCAL</small><h2>Mod Menu</h2></div><button id="rpGoldToggle">Gold infinito: OFF</button><button id="rpGearClose">Fechar</button></header><nav id="rpGearTabs" class="rp-gear-filters"></nav><div class="rp-gear-filters"><input id="rpGearBusca" placeholder="Buscar item"><select id="rpGearTipo"><option value="">Todos os tipos</option></select><select id="rpGearNivel"><option value="">Todos os níveis</option></select></div><p id="rpGearSaldo"></p><div id="rpGearList"></div><footer><button id="rpGearPrev">Anterior</button><span id="rpGearPage"></span><button id="rpGearNext">Próxima</button><span id="rpGearMsg" role="status"></span></footer></section>';
 document.body.append(btn,modal);const el=id=>modal.querySelector('#'+id);
 let classe='',page=0;
 const opt=(select,v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;select.appendChild(o)};
 for(const [v,t] of Object.entries(api.tipos))opt(el('rpGearTipo'),v,t);
 for(const n of [...new Set(Object.values(api.itens).map(i=>i.nivelItem||1))].sort((a,b)=>a-b))opt(el('rpGearNivel'),n,'Nv '+n);
 const tabs=[['','Todos'],...api.classes.map(c=>[c,c]),['comuns','Compartilhados']];
 for(const [id,t] of tabs){const b=document.createElement('button');b.type='button';b.textContent=t;b.dataset.classe=id;b.onclick=()=>{classe=id;page=0;render()};el('rpGearTabs').appendChild(b)}
 function render(){
  const ids=itensPorAba(api.itens,classe,{tipo:el('rpGearTipo').value,nivel:el('rpGearNivel').value,busca:el('rpGearBusca').value});
  for(const b of el('rpGearTabs').children)b.classList.toggle('on',b.dataset.classe===classe);
  const pages=Math.max(1,Math.ceil(ids.length/24));page=Math.max(0,Math.min(page,pages-1));
  el('rpGoldToggle').textContent='Gold infinito: '+(api.ouro()?'ON':'OFF');el('rpGoldToggle').classList.toggle('on',api.ouro());el('rpGoldToggle').setAttribute('aria-pressed',String(api.ouro()));
  el('rpGearSaldo').textContent=(api.ouro()?'Ouro: ∞':'Ouro: '+api.save().ouro)+' · '+ids.length+' itens · Clique para receber gratuitamente';
  const list=el('rpGearList');list.replaceChildren();
  for(const id of ids.slice(page*24,page*24+24)){
   const it=api.itens[id],card=document.createElement('article');card.className='rp-gear-item';card.style.borderColor=api.rar[it.rar]?.cor||'#776d58';
   const ico=document.createElement('div');ico.className='rp-gear-icon';ico.innerHTML=api.ic(it.ic);
   const info=document.createElement('div');const name=document.createElement('b');name.textContent=it.nome;name.style.color=api.rar[it.rar]?.cor||'#eee';
   const meta=document.createElement('small');meta.textContent=(it.classe||'Compartilhado')+' · '+(api.rar[it.rar]?.nome||it.rar)+' · Nv '+(it.nivelItem||1);
   const stats=document.createElement('p');stats.textContent=Object.entries(it.st||{}).map(([k,v])=>api.fmt(k,v)).join(' · ')||it.txt||'';
   info.append(name,meta,stats);const special=document.createElement('div');special.innerHTML=api.detalhe(it);info.appendChild(special);
   const b=document.createElement('button');b.type='button';b.textContent='Receber';b.onclick=()=>{if(!api.ativo())return;const ok=api.pegar(id);el('rpGearMsg').textContent=ok?'Recebido: '+it.nome:'Mochila cheia. Libere espaço.';};card.append(ico,info,b);list.appendChild(card);
  }
  if(!ids.length)list.textContent='Nenhum item encontrado.';
  el('rpGearPage').textContent=(page+1)+' / '+pages;el('rpGearPrev').disabled=page===0;el('rpGearNext').disabled=page===pages-1;
 }
 function close(){modal.hidden=true;api.foco()}
 function open(){if(!api.ativo()){btn.textContent='Entre com um personagem';setTimeout(()=>btn.textContent='MOD MENU',1300);return}api.parar();classe=api.classe();page=0;modal.hidden=false;el('rpGearMsg').textContent='';render();el('rpGearBusca').focus()}
 btn.onclick=open;el('rpGearClose').onclick=close;el('rpGoldToggle').onclick=()=>{api.alternarOuro();render()};
 el('rpGearPrev').onclick=()=>{page--;render()};el('rpGearNext').onclick=()=>{page++;render()};
 for(const id of ['rpGearBusca','rpGearTipo','rpGearNivel'])el(id).addEventListener(id==='rpGearBusca'?'input':'change',()=>{page=0;render()});
 modal.addEventListener('pointerdown',e=>{if(e.target===modal)close()});
 window.addEventListener('keydown',e=>{if(e.code==='F9'){e.preventDefault();e.stopImmediatePropagation();modal.hidden?open():close();return}if(!modal.hidden){if(e.code==='Escape'){e.preventDefault();close()}e.stopImmediatePropagation()}},true);
 return {open,close};
}
