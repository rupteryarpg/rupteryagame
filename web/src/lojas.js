
import * as THREE from 'three';
import {catalogoLoja,precoLoja,comprarLoja} from './lojas-economia.js';
import './lojas.css';
import {PROPRIEDADES_FORJA,PESO_PECA} from './combate/poder.js';
export function criarLojas(api){
 const shops=[
  // balcões dentro do Salão da Guilda (o ponto de compra fica na frente de cada um)
  {id:'pocoes',peca:'SM_Guild_Alchemy_01',nome:'Loja de Poções',sub:'Alquimia · recuperação',dx:0,dz:2.05,y:3.3,icon:'SM_Item_Potion_Red_01'},
  {id:'equipamentos',peca:'SM_Guild_Forge_01',nome:'Loja de Equipamentos',sub:'Ferraria · armas e armaduras',dx:-2.1,dz:0,y:3.6,icon:'SM_Item_Sword_Long_01'}
 ];
 const layer=document.createElement('div');layer.id='rpCityShops';layer.hidden=true;
 const modal=document.createElement('div');modal.id='rpShopModal';modal.hidden=true;
 modal.innerHTML='<section class="rp-shop-window" role="dialog" aria-modal="true" aria-labelledby="rpShopTitle"><header class="rp-shop-header"><div><small>COMÉRCIO DE RUPTERYA</small><h2 id="rpShopTitle"></h2><p id="rpShopSub"></p></div><button id="rpShopClose" type="button" aria-label="Fechar loja">×</button></header><div class="rp-shop-status"><span>Seu ouro: <b id="rpShopGold"></b></span><span id="rpShopClass"></span></div><nav class="rp-shop-abas" id="rpShopAbas" hidden><button type="button" data-aba="comprar">Comprar</button><button type="button" data-aba="forja">Forja · banho de prata</button></nav><div id="rpShopItems"></div><footer><span id="rpShopMsg" role="status"></span><span id="rpShopNota">Compras vão para a mochila.</span></footer></section>';
 document.body.append(layer,modal);
 const $=id=>document.getElementById(id), vec=new THREE.Vector3(), p=new THREE.Vector3();
 let active=null,pending=null,deadline=0,lastGold=null,lastClass=null,aba='comprar';
 // segunda aba de cada balcão: na Loja de Equipamentos o ferreiro (banho de prata e propriedades, src/itens/forja.js), na Loja de Poções
 // o alquimista (elixires, src/itens/alquimia.js)
 const ABA2={equipamentos:['forja','Forja · propriedades',()=>!!api.forja],pocoes:['alquimia','Alquimia · elixires',()=>!!api.alquimia]};
 $('rpShopAbas').addEventListener('click',e=>{const b=e.target.closest('[data-aba]');if(!b||!active)return;aba=b.dataset.aba;$('rpShopMsg').textContent='';render();});
 for(const s of shops){
  const el=document.createElement('button');el.type='button';el.className='rp-shop-world';el.innerHTML=api.ic(s.icon)+'<span><b>'+s.nome+'</b><small>Visitar loja</small></span>';
  el.addEventListener('click',()=>visit(s));layer.append(el);s.el=el;
 }
 function enabled(){
  return api.mapa()==='cidade'&&api.vivo()&&!api.viajando()&&!api.bloqueado();
 }
 function dist(s){const a=api.pos();return Math.hypot(a.x-s.ax,a.z-s.az);}
 function cancel(){pending=null;deadline=0;}
 function visit(s){
  if(!enabled()||!Number.isFinite(s.ax))return;
  if(api.autoOn())api.autoOff();
  if(dist(s)<=1.65){open(s);return;}
  pending=s;deadline=performance.now()+18000;
  p.set(s.ax,0,s.az);api.mover(p);
  api.msg('Indo até '+s.nome+'…',2);
 }
 function close(){
  if(!active)return;active=null;modal.hidden=true;api.foco();
 }
 function open(s){
  if(!enabled()||dist(s)>1.65)return;
  cancel();api.parar();active=s;modal.hidden=false;lastGold=null;lastClass=null;aba='comprar';
  $('rpShopTitle').textContent=s.nome;$('rpShopSub').textContent=s.sub;
  $('rpShopMsg').textContent='';render();$('rpShopClose').focus();
 }
 function render(){
  if(!active)return;
  const a2=ABA2[active.id],tem=!!a2&&a2[2]();
  $('rpShopAbas').hidden=!tem;
  if(tem){const b=$('rpShopAbas').children[1];b.dataset.aba=a2[0];b.textContent=a2[1];}
  for(const b of $('rpShopAbas').children)b.setAttribute('aria-pressed',String(b.dataset.aba===aba));
  if(tem&&aba===a2[0]){if(aba==='forja')renderForja();else renderAlquimia();return;}
  $('rpShopNota').textContent='Compras vão para a mochila.';
  const save=api.save(),classe=api.classe(),itens=api.itens,ids=catalogoLoja(itens,active.id,classe);
  lastGold=save.ouro;lastClass=classe;
  $('rpShopGold').textContent=save.ouro+' ouro';
  $('rpShopClass').textContent=active.id==='equipamentos'?'Equipamentos para '+classe:'Poções de vida e mana';
  const list=$('rpShopItems');list.replaceChildren();
  const labels={vida:'Vida',mana:'Mana',dano:'Dano',danoBase:'Dano base',defesa:'Defesa',vel:'Velocidade',regen:'Regeneração',velAtq:'Vel. ataque',recarga:'Recarga',critico:'Crítico',danoCritico:'Dano crítico'};
  for(const id of ids){
   const it=itens[id],unit=precoLoja(id,api.preco),card=document.createElement('article');
   card.className='rp-shop-item '+it.rar;
   const icon=document.createElement('div');icon.className='rp-shop-icon';icon.innerHTML=api.ic(it.ic);
   const detail=document.createElement('div');detail.className='rp-shop-detail';
   const name=document.createElement('b');name.textContent=it.nome;
   const sub=document.createElement('small');sub.textContent=(it.classe?it.classe+' · ':'')+(it.rar==='incomum'?'Incomum':'Comum');
   const stats=document.createElement('p');stats.textContent=it.usar?it.txt:Object.entries(it.st||{}).map(([k,v])=>(v>=0?'+':'')+v+' '+(labels[k]||k)).join(' · ');
   detail.append(name,sub,stats);
   const actions=document.createElement('div');actions.className='rp-shop-buy';
   for(const n of active.id==='pocoes'?[1,5,10]:[1]){
    const b=document.createElement('button');b.type='button';b.textContent=(n===1?'Comprar':'×'+n)+' · '+unit*n+' ouro';b.disabled=save.ouro<unit*n;
    b.addEventListener('click',()=>{
     if(!active||!enabled()||dist(active)>1.65){close();return;}
     const result=comprarLoja(api.save(),itens,active.id,api.classe(),id,n,api.preco);
     if(result.ok){api.srv?.({t:'comprar',loja:active.id,id,n});api.persistir();render();}
     $('rpShopMsg').textContent=result.mensagem;$('rpShopMsg').classList.toggle('erro',!result.ok);
    });actions.append(b);
   }
   card.append(icon,detail,actions);list.append(card);
  }
 }
 // ferreiro: armas que dá para banhar em prata (a equipada e as da mochila)
 // ferreiro: banho de prata nas armas e propriedades (nível 1 a 3) nas peças de armadura, vestidas ou na mochila
 function renderForja(){
  const f=api.forja,save=api.save(),itens=api.itens,list=$('rpShopItems'),props=f.props?.()||{};
  lastGold=save.ouro;lastClass=api.classe();
  $('rpShopGold').textContent=save.ouro+' ouro';
  $('rpShopClass').textContent=Object.values(PROPRIEDADES_FORJA).map(p=>(itens[p.mat]?.nome||p.mat)+' '+(f.qtd?f.qtd(p.mat):0)).join(' · ');
  $('rpShopNota').textContent='Vale para sempre na peça (e nas cópias iguais dela).';
  list.replaceChildren();
  const intro=document.createElement('p');intro.className='rp-forja-intro';
  intro.textContent='Peças de armadura ganham propriedades contra o tipo de ataque dos monstros, nível 1 a 3 (cada nível tira 10% daquele dano, pesado pela peça: o peito vale mais que os pés). O efeito da peça continua o mesmo. Armas recebem o banho de prata: '+f.texto+' Os materiais caem em outras regiões: o cemitério dá osso e couro de carniçal; a floresta dá prata, tinta rúnica e couro de orc.';
  list.append(intro);
  const vest=new Set(f.vestidas?f.vestidas():[f.armaEquipada()].filter(Boolean));
  const serve=id=>itens[id]&&(itens[id].tipo==='arma'||PESO_PECA[itens[id].tipo]);
  const ids=[...new Set([...vest,...save.mochila.filter(Boolean).map(x=>x.id)].filter(serve))];
  if(!ids.length){const p=document.createElement('p');p.className='rp-forja-vazio';p.textContent='Nenhuma arma ou peça de armadura vestida ou na mochila.';list.append(p);return;}
  const fazer=(acao)=>{
   if(!active||!enabled()||dist(active)>1.65){close();return;}
   const r=acao();
   if(r.ok){api.persistir();render();}
   $('rpShopMsg').textContent=r.msg;$('rpShopMsg').classList.toggle('erro',!r.ok);
  };
  for(const id of ids){
   const it=itens[id],arma=it.tipo==='arma',card=document.createElement('article');
   const prata=arma&&f.deprata(id),p=props[id]||{};
   card.className='rp-shop-item rp-forja-arma '+it.rar+(prata?' prata':'');
   const icon=document.createElement('div');icon.className='rp-shop-icon';icon.innerHTML=api.ic(it.ic);
   const detail=document.createElement('div');detail.className='rp-shop-detail';
   const name=document.createElement('b');name.textContent=it.nome;
   const sub=document.createElement('small');sub.textContent=(vest.has(id)?'Vestida':'Na mochila')+(it.classe?' · '+it.classe:'')+(it.nivelItem?' · nível '+it.nivelItem:'');
   const txt=document.createElement('p');
   detail.append(name,sub,txt);
   const actions=document.createElement('div');actions.className='rp-shop-buy';
   if(arma){
    const custo=f.custo(id),nb=f.barras();
    txt.textContent=prata?'✦ Prata: +20% de dano contra vampiros.':'Banho de prata: 1 Barra de Prata + '+custo+' ouro.';
    if(!prata){
     const b=document.createElement('button');b.type='button';b.textContent='Banhar em prata';b.disabled=nb<1||save.ouro<custo;
     b.title=nb<1?'Falta uma Barra de Prata (cai dos goblins da floresta)':save.ouro<custo?'Ouro insuficiente':'Gastar 1 Barra de Prata e '+custo+' ouro';
     b.addEventListener('click',()=>fazer(()=>f.banhar(id)));actions.append(b);
    }
   }else{
    const tem=Object.entries(p).filter(([t,n])=>PROPRIEDADES_FORJA[t]&&n>0).map(([t,n])=>PROPRIEDADES_FORJA[t].nome+' '+n);
    txt.textContent='Propriedades: '+(tem.length?tem.join(' · '):'nenhuma ainda')+'.';
    const box=document.createElement('div');box.className='rp-forja-props';
    for(const [t,def] of Object.entries(PROPRIEDADES_FORJA)){
     const n=Math.max(0,Math.min(3,Number(p[t])||0)),c=f.custoProp(id,t),b=document.createElement('button');
     b.type='button';b.style.setProperty('--pc',def.cor);if(n)b.classList.add('tem');
     const mat=c?(itens[c.mat]?.nome||c.mat):'';
     b.innerHTML='<b></b><small></small>';
     b.firstChild.textContent=def.nome+(n?' '+n:'')+(c?' → '+c.nivel:'');
     b.lastChild.textContent=c?c.qtd+' '+mat+' + '+c.ouro+' ouro':'Nível máximo';
     const erro=c?f.motivoProp(id,t):'Já está no nível 3.';
     b.disabled=!!erro;b.title=erro||('Subir '+def.nome+' para o nível '+c.nivel);
     if(c)b.addEventListener('click',()=>fazer(()=>f.subirProp(id,t)));
     box.append(b);
    }
    detail.append(box);
   }
   card.append(icon,detail,actions);list.append(card);
  }
 }
 // alquimista: receitas com o material que você tem (só conta o que está na mochila)
 function renderAlquimia(){
  const A=api.alquimia,save=api.save(),itens=api.itens,list=$('rpShopItems');
  lastGold=save.ouro;lastClass=api.classe();
  $('rpShopGold').textContent=save.ouro+' ouro';
  $('rpShopClass').textContent='Alquimista · elixires';
  $('rpShopNota').textContent='Beba pela mochila. Beber de novo renova o tempo.';
  list.replaceChildren();
  const intro=document.createElement('p');intro.className='rp-forja-intro';
  intro.textContent='Traga material de monstro e o alquimista prepara o elixir. O efeito dura alguns minutos e vale para o herói que beber.';
  list.append(intro);
  for(const r of A.receitas){
   const it=itens[r.id],da=A.quantos(r.id),card=document.createElement('article');
   card.className='rp-shop-item rp-alq '+it.rar+(da?' pode':'');
   const icon=document.createElement('div');icon.className='rp-shop-icon';icon.innerHTML=api.ic(it.ic);
   const detail=document.createElement('div');detail.className='rp-shop-detail';
   const name=document.createElement('b');name.textContent=it.nome;
   const sub=document.createElement('small');sub.textContent=A.efeito(r.id);
   const ing=document.createElement('div');ing.className='rp-alq-ing';
   for(const [m,q] of Object.entries(r.de)){
    const tem=A.tem(m),s=document.createElement('span');s.className=tem>=q?'ok':'falta';s.title=(itens[m]?.nome||m)+(itens[m]?.de?' · cai de '+itens[m].de:'');
    s.innerHTML=api.ic(itens[m]?.ic||'');const t=document.createElement('i');t.textContent=Math.min(tem,99)+'/'+q;s.append(t);ing.append(s);
   }
   const o=document.createElement('span');o.className=save.ouro>=r.ouro?'ok ouro':'falta ouro';o.textContent=r.ouro+' ouro';ing.append(o);
   detail.append(name,sub,ing);
   const actions=document.createElement('div');actions.className='rp-shop-buy';
   for(const n of da>=2?[1,Math.min(da,5)]:[1]){
    const b=document.createElement('button');b.type='button';b.textContent=n>1?'Fazer ×'+n:'Fazer';b.disabled=da<n;
    b.title=da<n?'Falta material ou ouro':'Gastar o material e '+(r.ouro*n)+' ouro';
    b.addEventListener('click',()=>{
     if(!active||!enabled()||dist(active)>1.65){close();return;}
     const res=A.fazer(r.id,n);
     if(res.ok){api.persistir();render();}
     $('rpShopMsg').textContent=res.msg;$('rpShopMsg').classList.toggle('erro',!res.ok);
    });actions.append(b);
   }
   card.append(icon,detail,actions);list.append(card);
  }
 }
 $('rpShopClose').addEventListener('click',close);
 modal.addEventListener('pointerdown',e=>{if(e.target===modal)close();});
 api.canvas.addEventListener('pointerdown',cancel,true);
 window.addEventListener('keydown',e=>{
  if(active){if(e.key==='Escape'){e.preventDefault();close();}else if(e.key==='Tab'){const buttons=[...modal.querySelectorAll('button:not(:disabled)')];if(buttons.length){const i=buttons.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();buttons.at(-1).focus();}else if(!e.shiftKey&&(i<0||i===buttons.length-1)){e.preventDefault();buttons[0].focus();}}}else if(!((e.key==='Enter'||e.key===' ')&&modal.contains(e.target)&&e.target.tagName==='BUTTON'))e.preventDefault();e.stopImmediatePropagation();return;}
  if(pending&&['Escape','KeyS','KeyA','KeyT','KeyW','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))cancel();
 },true);
 function atualizar(){
  if(!enabled()){layer.hidden=true;cancel();close();return;}
  layer.hidden=false;
  for(const s of shops){
   const anchor=api.dados().itens.find(v=>v.p===s.peca);
   if(!anchor){s.el.hidden=true;continue;}
   s.ax=anchor.x+s.dx;s.az=anchor.z+s.dz;
   vec.set(anchor.x,s.y,anchor.z).project(api.camera);
   const rect=api.canvas.getBoundingClientRect();
   const visible=vec.z>-1&&vec.z<1&&Math.abs(vec.x)<.98&&Math.abs(vec.y)<.92;
   s.el.hidden=!visible||!!active;
   if(!s.el.hidden){s.el.style.left=(rect.left+(vec.x+1)*.5*rect.width)+'px';s.el.style.top=(rect.top+(1-vec.y)*.5*rect.height)+'px';s.el.querySelector('small').textContent=dist(s)<=1.65?'Abrir loja':'Visitar loja';}
  }
  if(pending){if(performance.now()>deadline)cancel();else if(dist(pending)<=1.65)open(pending);}
  if(active){if(dist(active)>2.2){close();return;}if(api.save().ouro!==lastGold||api.classe()!==lastClass)render();}
 }
 return {atualizar};
}
