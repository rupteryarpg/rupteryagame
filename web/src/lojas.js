
import * as THREE from 'three';
import {catalogoLoja,precoLoja,comprarLoja} from './lojas-economia.js';
import './lojas.css';
import {PROPRIEDADES_FORJA} from './combate/poder.js';
import * as Fund from './itens/fundicao.js';
export function criarLojas(api){
 const shops=[
  // balcões dentro do Salão da Guilda (o ponto de compra fica na frente de cada um)
  {id:'pocoes',peca:'SM_Guild_Alchemy_01',nome:'Loja de Poções',sub:'Alquimia · recuperação',dx:0,dz:2.05,y:3.3,icon:'SM_Item_Potion_Red_01'},
  {id:'equipamentos',peca:'SM_Guild_Forge_01',nome:'Loja de Equipamentos',sub:'Ferraria · armas e armaduras',dx:-2.1,dz:0,y:3.6,icon:'SM_Item_Sword_Long_01'}
 ];
 const layer=document.createElement('div');layer.id='rpCityShops';layer.hidden=true;
 const modal=document.createElement('div');modal.id='rpShopModal';modal.hidden=true;
 modal.innerHTML='<section class="rp-shop-window" role="dialog" aria-modal="true" aria-labelledby="rpShopTitle"><header class="rp-shop-header"><div><small>COMÉRCIO DE RUPTERYA</small><h2 id="rpShopTitle"></h2><p id="rpShopSub"></p></div><button id="rpShopClose" type="button" aria-label="Fechar loja">×</button></header><div class="rp-shop-status"><span>Seu ouro: <b id="rpShopGold"></b></span><span id="rpShopClass"></span></div><nav class="rp-shop-abas" id="rpShopAbas" hidden><button type="button" data-aba="comprar">Comprar</button><button type="button" data-aba="forja">Fundição</button></nav><div id="rpShopItems"></div><footer><span id="rpShopMsg" role="status"></span><span id="rpShopNota">Compras vão para a mochila.</span></footer></section>';
 document.body.append(layer,modal);
 const $=id=>document.getElementById(id), vec=new THREE.Vector3(), p=new THREE.Vector3();
 let active=null,pending=null,deadline=0,lastGold=null,lastClass=null,aba='comprar';
 // segunda aba de cada balcão: na Loja de Equipamentos o ferreiro (banho de prata e propriedades, src/itens/forja.js), na Loja de Poções
 // o alquimista (elixires, src/itens/alquimia.js)
 const ABA2={equipamentos:['forja','Fundição',()=>!!api.forja],pocoes:['alquimia','Alquimia · elixires',()=>!!api.alquimia]};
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
  cancel();api.parar();active=s;modal.hidden=false;lastGold=null;lastClass=null;aba='comprar';fundItem=null;fundMat=null;
  $('rpShopTitle').textContent=s.nome;$('rpShopSub').textContent=s.sub;
  $('rpShopMsg').textContent='';render();$('rpShopClose').focus();
 }
 function render(){
  if(!active)return;
  const a2=ABA2[active.id],tem=!!a2&&a2[2]();
  $('rpShopAbas').hidden=!tem;
  if(tem){const b=$('rpShopAbas').children[1];b.dataset.aba=a2[0];b.textContent=a2[1];}
  for(const b of $('rpShopAbas').children)b.setAttribute('aria-pressed',String(b.dataset.aba===aba));
  modal.querySelector('.rp-shop-window').classList.toggle('larga',tem&&aba==='forja');
  if(tem&&aba===a2[0]){if(aba==='forja'){const y=$('rpShopItems').scrollTop;renderForja();$('rpShopItems').scrollTop=y;}else renderAlquimia();return;}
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
 // fundição do ferreiro: bancada com o slot da peça e o do material, as receitas em cima e as suas peças e materiais embaixo.
 // Clique ou arraste uma peça ou um material para a bancada. As regras e o custo vêm de src/itens/forja.js (as mesmas do servidor).
 let fundItem=null,fundMat=null;
 function renderForja(){
  const f=api.forja,save=api.save(),itens=api.itens,list=$('rpShopItems'),props=f.props?.()||{};
  lastGold=save.ouro;lastClass=api.classe();
  $('rpShopGold').textContent=save.ouro+' ouro';
  $('rpShopClass').textContent='Fundição do ferreiro';
  $('rpShopNota').textContent='Vale para sempre na peça (e nas cópias iguais dela).';
  list.replaceChildren();
  const estado={...save,props,prata:f.prata?.()||save.prata||[],equip:save.equip||{}};
  const vest=f.vestidas?f.vestidas():[f.armaEquipada()].filter(Boolean);
  const pecas=Fund.pecasDaBancada(itens,estado,vest);
  if(fundItem&&!pecas.some(p=>p.id===fundItem))fundItem=null;
  const qtd=m=>f.qtd?f.qtd(m):0;
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
  const icone=(id,extra)=>{const s=el('span','rp-fund-ic'+(extra?' '+extra:''));s.innerHTML=api.ic(itens[id]?.ic||'');return s;};
  // marcas no canto do ícone: ✦ arma de prata; cada propriedade com a cor do tipo de ataque e o nível. mais = {t:nível} da prévia
  const marcas=(id,mais)=>{const it=itens[id],b=el('span','rp-fund-marcas');
   if(it?.tipo==='arma'&&(f.deprata(id)||mais?.prata)){const m=el('i','prata','✦');m.title='Prata';b.append(m);}
   for(const [t,n] of Object.entries({...(props[id]||{}),...(mais||{})})){const d=PROPRIEDADES_FORJA[t];if(!d||!(n>0)||t==='prata')continue;const m=el('i','',String(n));m.style.background=Fund.RECEITAS.find(r=>r.prop===t)?.marca||d.cor;m.title=d.nome+' '+n;b.append(m);}
   return b;};
  const por=(tipo,id)=>{if(tipo==='mat')fundMat=id===fundMat?null:id;else fundItem=id===fundItem?null:id;$('rpShopMsg').textContent='';render();};
  const arrastavel=(node,tipo,id)=>{node.draggable=true;node.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',tipo+':'+id);e.dataTransfer.effectAllowed='copy';});};
  const wrap=el('div','rp-fund');
  // receitas: peça + material = resultado
  const rec=el('section','rp-fund-receitas');
  rec.append(el('h3','',fundItem?'Receitas para '+itens[fundItem].nome:'Receitas da fundição'));
  const rl=el('div','rp-fund-rlista');
  for(const r of Fund.receitasDe(itens,fundItem)){
   const tem=qtd(r.mat),pode=Fund.podeFazer(itens,estado,fundItem,r),b=el('button','rp-fund-rec'+(pode?' pode':'')+(fundMat===r.mat?' sel':''));
   b.type='button';if(r.cor)b.style.setProperty('--pc',r.cor);
   const alvo=el('span','rp-fund-alvo');
   if(fundItem)alvo.append(icone(fundItem));else alvo.textContent=r.alvo==='arma'?'Arma':'Peça';
   const m=icone(r.mat);m.append(el('i','rp-fund-n'+(tem?'':' zero'),String(Math.min(tem,99))));
   const res=el('span','rp-fund-res');res.append(el('b','',r.nome),el('small','',r.curto));
   b.append(alvo,el('span','rp-fund-op','+'),m,el('span','rp-fund-op','='),res);
   b.title=(itens[r.mat]?.nome||r.mat)+(itens[r.mat]?.de?' · cai de '+itens[r.mat].de:'')+(r.quem?' · protege contra '+r.quem:'')+' · você tem '+tem;
   b.addEventListener('click',()=>{fundMat=r.mat;$('rpShopMsg').textContent='';render();});
   rl.append(b);
  }
  rec.append(rl);
  // bancada: [peça] + [material] = [resultado]
  const banc=el('section','rp-fund-bancada');
  const slot=(tipo,id,vazio)=>{const s=el('button','rp-fund-slot '+tipo+(id?' cheio':''));s.type='button';s.dataset.slot=tipo;
   if(id){s.append(icone(id));if(tipo==='item')s.append(marcas(id));if(tipo==='mat')s.append(el('i','rp-fund-n'+(qtd(id)?'':' zero'),String(Math.min(qtd(id),99))));s.title=itens[id]?.nome+' · clique para tirar';}
   else{s.append(el('small','',vazio));s.title=vazio;}
   s.addEventListener('click',()=>{if(tipo==='item')fundItem=null;else fundMat=null;$('rpShopMsg').textContent='';render();});
   s.addEventListener('dragover',e=>{e.preventDefault();s.classList.add('alvo');});
   s.addEventListener('dragleave',()=>s.classList.remove('alvo'));
   s.addEventListener('drop',e=>{e.preventDefault();s.classList.remove('alvo');const [t,i]=(e.dataTransfer.getData('text/plain')||'').split(':');if(!i||!itens[i])return;
    if(t==='mat'&&tipo==='mat')fundMat=i;else if(t==='item'&&tipo==='item')fundItem=i;else return;$('rpShopMsg').textContent='';render();});
   return s;};
  const pv=Fund.previa(itens,estado,fundItem,fundMat);
  const res=el('div','rp-fund-slot res'+(pv.receita?' pronto':'')+(pv.fim?' fim':''));
  if(pv.receita){res.append(icone(fundItem),marcas(fundItem,pv.acao.t==='prata'?{prata:1}:{[pv.acao.p]:pv.proximo||pv.nivel}));res.title='Como a peça fica: '+pv.depois;if(pv.receita.cor)res.style.setProperty('--pc',pv.receita.cor);else res.style.setProperty('--pc','#dfe9ff');}else res.append(el('small','','Resultado'));
  const linha=el('div','rp-fund-linha');
  linha.append(slot('item',fundItem,'Peça'),el('span','rp-fund-op','+'),slot('mat',fundMat,'Material'),el('span','rp-fund-op','='),res);
  const info=el('div','rp-fund-info');
  if(pv.vazio){info.append(el('p','rp-fund-dica'+(pv.erro?' erro':''),pv.vazio));}
  else{
   info.append(el('b','rp-fund-nome',itens[fundItem].nome+' · '+pv.receita.nome));
   const ad=el('p','rp-fund-ad');ad.append(el('span','antes',pv.antes),el('span','seta','→'),el('span','depois',pv.depois));info.append(ad);
   if(pv.custo){
    const c=el('div','rp-fund-custo');
    const cm=el('span',pv.custo.tem>=pv.custo.qtd?'ok':'falta');cm.append(icone(pv.custo.mat),el('i','',pv.custo.qtd+' '+(itens[pv.custo.mat]?.nome||pv.custo.mat)),el('small','','(você tem '+pv.custo.tem+')'));
    const co=el('span','ouro '+(save.ouro>=pv.custo.ouro?'ok':'falta'),pv.custo.ouro+' ouro');
    c.append(cm,co);info.append(c);
   }
   const b=el('button','rp-fund-forjar',pv.fim?'Nível máximo':'Forjar');b.type='button';b.disabled=!pv.ok;b.title=pv.motivo||'Gastar o material e o ouro';
   if(pv.motivo&&!pv.fim)info.append(el('p','rp-fund-dica erro',pv.motivo));
   b.addEventListener('click',()=>{
    if(!active||!enabled()||dist(active)>1.65){close();return;}
    const r=pv.acao.t==='prata'?f.banhar(fundItem):f.subirProp(fundItem,pv.acao.p);
    if(r.ok){api.persistir();render();}
    $('rpShopMsg').textContent=r.msg||(r.ok?'Pronto.':'Não deu.');$('rpShopMsg').classList.toggle('erro',!r.ok);
    if(r.ok){const x=$('rpShopItems').querySelector('.rp-fund-slot.res');x?.classList.add('brilho');}
   });
   info.append(b);
  }
  banc.append(linha,info);
  // suas peças e materiais
  const inv=el('section','rp-fund-inv');
  inv.append(el('h3','','Suas peças'));
  const g1=el('div','rp-fund-grade');
  if(!pecas.length)g1.append(el('p','rp-forja-vazio','Nenhuma arma ou peça de armadura vestida ou na mochila.'));
  for(const p of pecas){
   const it=itens[p.id],b=el('button','rp-fund-cel '+it.rar+(p.id===fundItem?' sel':''));b.type='button';
   b.append(icone(p.id),marcas(p.id));if(p.vestida)b.append(el('em','','vestida'));
   b.title=it.nome+' · '+Fund.nomePeca(it)+(it.nivelItem?' · nível '+it.nivelItem:'')+(p.vestida?' · vestida':' · na mochila');
   b.addEventListener('click',()=>por('item',p.id));arrastavel(b,'item',p.id);g1.append(b);
  }
  inv.append(g1,el('h3','','Materiais'));
  const g2=el('div','rp-fund-grade');
  for(const m of Fund.MATERIAIS){
   const n=qtd(m),b=el('button','rp-fund-cel mat'+(m===fundMat?' sel':'')+(n?'':' zero'));b.type='button';
   b.append(icone(m),el('i','rp-fund-n'+(n?'':' zero'),String(Math.min(n,99))));
   b.title=(itens[m]?.nome||m)+(itens[m]?.de?' · cai de '+itens[m].de:'')+' · você tem '+n;
   b.addEventListener('click',()=>por('mat',m));arrastavel(b,'mat',m);g2.append(b);
  }
  inv.append(g2);
  wrap.append(rec,banc,inv);list.append(wrap);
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
