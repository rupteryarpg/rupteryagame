// Jóias: peças que caem dos monstros vêm com 0 a 3 encaixes; no Ferreiro da casa a jóia entra e sai por ouro, inteira.
// Nove cores (joias.json → cores, versão 4): a mesma jóia dá dano do tipo na arma e na secundária e resistência nas outras
// peças; a Prismática dá velocidade de ataque. Três da mesma cor vestidas rendem 25% a mais (ressonância).
// Tabelas em joias.json. O servidor usa as mesmas (cat_config 'joias', gerada por npm run catalogo) e decide sorteio, encaixe e dano:
// aqui só se mostra o que ele mandou (c.joias = {marca: {s: encaixes, p: [jóias]}}) e se aplica à ficha local.
const RPJoias=window.RPJoias=(()=>{
 const C=/* @json joias.json */null;
 const FISICOS=['slash','pierce','blunt','physical'];
 const NOMES_EL={fire:'Fogo',ice:'Gelo',holy:'Sagrado',dark:'Sombrio',poison:'Veneno',nature:'Natureza',physical:'Físico',magic:'Mágico'};
 const ler=id=>{const m=/^joia-(.+)-([1-4])$/.exec(id||'');if(!m||!C.cores[m[1]])return null;const t=C.cores[m[1]],tier=+m[2];return {id,tipo:m[1],tier,t,v:t.valores[tier-1]}};
 // Efeito da cor pelo lugar: ataque (arma e secundária) ou defesa (o resto).
 const efeitoDe=(j,l)=>C.tipos[l==='ataque'?j.t.ataque:j.t.defesa];
 const lado=slot=>C.slotsAtaque.includes(slot)?'ataque':C.slotsDefesa.includes(slot)?'defesa':null;
 // "Jóia Pequena de Fogo" · tamanhos: Pequena, Média, Grande e Perfeita (esta só pela fusão).
 const nome=id=>{const j=ler(id);return j?'Jóia '+C.tiers[j.tier-1]+' '+j.t.nome:id};
 const curto=j=>C.tiers[j.tier-1]+' '+j.t.nome.replace(/^d[aeo] /,'').toLowerCase();
 // Texto do bônus de uma jóia: "+2% de dano de Fogo", "+1% de crítico"...
 function efeito(j,l){
  if(!l)return j.t.ataque===j.t.defesa?efeito(j,'ataque')+' em qualquer peça':efeito(j,'ataque')+' na arma · '+efeito(j,'defesa')+' nas outras peças';
  const v=porCento(j.v),t=efeitoDe(j,l);
  switch(t.efeito){
   case 'fisico':return '+'+v+'% de dano físico';
   case 'impacto':return '+'+v+'% de dano total';
   case 'elemento':return '+'+v+'% do golpe como '+NOMES_EL[t.el];
   case 'critico':return '+'+v+'% de chance de crítico';
   case 'velocidade':return '+'+v+'% de velocidade de ataque';
   case 'roubo':return v+'% do dano volta como vida';
   case 'resist':return '+'+v+'% de resistência '+(t.el==='physical'?'física':'a '+NOMES_EL[t.el]);
  }
  return ''
 }
 // Catálogo: 4 tamanhos de cada tipo. Entram na lista do Arsenal antes do livro de itens.
 function entradas(entries,rarities,classes){
  for(const [tipo,t] of Object.entries(C.cores))for(let tier=1;tier<=C.tiers.length;tier++){
   const rank=C.raridadeTier[tier-1],id='joia-'+tipo+'-'+tier;
   entries.push({id,name:nome(id),group:'Materiais',subtype:'Jóia',slot:null,classes:classes.slice(),allowed:classes.slice(),
    minLevel:1,level:1,rarity:rarities[rank].name,rank,hands:0,stats:{},values:{},element:null,weight:1,stackLimit:100,enchantSlots:0,
    sellGold:C.venda[tier-1],autoSell:false,premium:false,setId:null,dropSource:null,price:0,kit:true,joia:{tipo,tier}})
  }
 }
 // Ordem fixa da arte, independente da ordem do catálogo. Cada família ocupa quatro casas do atlas.
 // Cada cor usa uma família do atlas antigo (cores.arte): a de cor mais próxima.
 function icone(out,i){
  const j=ler(i.id);if(!j||!(j.t.arte>=0))return out;
  const linha=j.t.arte,casa=linha*4+j.tier-1;
  out.classList.add('kt-gema');
  out.style.setProperty('--gema-pos',(-32*(casa%8))+'px '+(-32*Math.floor(casa/8))+'px');
  return itemVivo(out,anims.joias+casa)
 }
 // O que o servidor mandou para a peça (pela marca dela). Peça sem marca ou sem linha: sem encaixes.
 const da=i=>i?.starTag&&p?.joias?.[i.starTag]&&p.joias[i.starTag].s>0?p.joias[i.starTag]:null;
 const tem=i=>!!da(i);
 // Soma das jóias encaixadas nas peças vestidas, por tipo.
 // Soma por efeito (o lado sai do espaço da peça), com a ressonância das cores repetidas. Mesmas contas de joias_bonus no servidor.
 function soma(gear){
  const lista=[],conta={},out={},R=C.ressonancia||{};
  for(const [espaco,i] of Object.entries(gear||{})){const d=da(i);if(!d)continue;for(const id of d.p||[]){const j=ler(id);if(j){lista.push([j,lado(espaco)||'defesa']);conta[j.tipo]=(conta[j.tipo]||0)+1}}}
  for(const [j,l] of lista){const k=l==='ataque'?j.t.ataque:j.t.defesa,m=conta[j.tipo]>=(R.minimo||99)?1+(R.bonus||0)/100:1;out[k]=Math.round(((out[k]||0)+j.v*m)*100)/100}
  return out
 }
 // Cores com ressonância nas peças vestidas.
 const ressoa=gear=>{const conta={};for(const i of Object.values(gear||{})){const d=da(i);for(const id of d?.p||[]){const j=ler(id);if(j)conta[j.tipo]=(conta[j.tipo]||0)+1}}return Object.keys(conta).filter(k=>conta[k]>=(C.ressonancia?.minimo||99))};
 // Mesmas contas do servidor (com_joias): o físico só no golpe físico, impacto no golpe todo, elementos somam % do golpe,
 // crítico soma, velocidade divide o intervalo do ataque, roubo de vida soma ao vampirismo, resistências somam (teto C.resMax).
 function aplicar(s,gear){
  const g=soma(gear);s.joias=g;s.fisico=0;s.impacto=0;
  for(const [tipo,v] of Object.entries(g)){
   const t=C.tipos[tipo];if(!t)continue;
   if(t.efeito==='fisico')s.fisico+=v;
   else if(t.efeito==='impacto')s.impacto+=v;
   else if(t.efeito==='elemento')s.elements[t.el]=(s.elements[t.el]||0)+v;
   else if(t.efeito==='critico')s.crit=Math.min(100,(s.crit||0)+v);
   else if(t.efeito==='velocidade')s.rate=Math.max(.45,s.rate/(1+v/100));
   else if(t.efeito==='roubo'){if(s.star)s.star.leech=(s.star.leech||0)+v/100}
   else if(t.efeito==='resist')for(const k of t.el==='physical'?FISICOS:[t.el])s.resist[k]=(s.resist[k]||0)+v;
  }
  return s
 }
 // Golpe do herói: aplica físico e impacto às partes do dano.
 function golpe(parts,s){
  if(!s)return parts;
  for(const k of Object.keys(parts)){if(s.fisico&&FISICOS.includes(k))parts[k]*=1+s.fisico/100;if(s.impacto)parts[k]*=1+s.impacto/100}
  return parts
 }
 // Ocupação e nomes das joias para detalhes, leitura por voz e anúncios.
 function resumo(d){
  if(!d||!(d.s>0))return '';
  const p=d.p||[],livres=d.s-p.length;
  return [p.length+'/'+d.s,livres>0&&livres+(livres===1?' encaixe livre':' encaixes livres'),p.map(id=>{const j=ler(id);return j?curto(j):id}).join(', ')].filter(Boolean).join(' · ')
 }
 const texto=i=>resumo(da(i));
 function descricao(i){
  const j=ler(i.id);if(!j)return '';
  const fusao=j.tier<C.tiers.length?' · '+C.fusao+' iguais viram 1 '+C.tiers[j.tier].toLowerCase()+' no Ferreiro':'';
  return efeito(j)+fusao+' · encaixa em qualquer peça · Ferreiro: '+C.encaixar[j.tier-1].toLocaleString('pt-BR')+' ouro'
 }
 // Ferreiro: encaixar e remover. `alvo` = {slot} para peça vestida; sem slot, a peça é achada na mochila pela marca na hora do pedido.
 function abrir(i,alvo,ctx){
  const d0=da(i);if(!d0)return;
  let d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  if(!d.open)d.className=''; // aberta pela mochila: não herda a moldura nem o relógio da última janela do Ferreiro (a da venda)
  const fmt=n=>Number(n).toLocaleString('pt-BR'),naVila=ctx.inTown(),online=!!window.RPWorld?.live(),l=lado(i.slot);
  d.innerHTML='<header><h2>Ferreiro · jóias</h2></header><p></p><div id="kt-joi-e"></div><h3 style="margin:10px 0 4px;font-size:13px">Jóias na mochila</h3><div id="kt-joi-l"></div><p id="kt-enc-s" role="status"></p><button id="kt-enc-x">Fechar</button>';
  d.querySelector('p').textContent=i.name+' · '+d0.s+(d0.s===1?' encaixe':' encaixes')+(l==='ataque'?' de arma: a cor vira dano.':': a cor vira resistência.')+' A jóia removida volta inteira para a mochila.'+(naVila?'':' O Ferreiro fica na praça da cidade.');
  const status=d.querySelector('#kt-enc-s'),E=d.querySelector('#kt-joi-e'),L=d.querySelector('#kt-joi-l');window.RPPassa?.liga(L);
  const pedir=async(op,extra,b)=>{
   b.disabled=true;status.textContent='Falando com o Ferreiro…';
   try{
    const onde=alvo.slot?{slot:alvo.slot}:{posicao:rupteryaRPG.bag().indexOf(i.id)};
    const antes=ctx.poder?.(),a=await RPWorld.doing(op,{...onde,item:i.starBase||i.id,marca:i.starTag,...extra});
    if(a.erro){status.textContent=ctx.problem(a.erro);b.disabled=false;return}
    ctx.refresh(true);if(op==='encaixar')window.RPOficios?.efeito('joia',{titulo:nome(extra.joia),cor:ler(extra.joia)?.t.cor,antes});abrir(i,alvo,ctx);
    document.getElementById('kt-encanto').querySelector('#kt-enc-s').textContent=op==='encaixar'?'Jóia encaixada · '+fmt(a.detalhe?.custo||0)+' ouro.':'Jóia removida · '+fmt(a.detalhe?.custo||0)+' ouro.'
   }catch{status.textContent='Sem resposta do servidor. Tente de novo.';b.disabled=false}
  };
  const linha=(id,txt,rotulo,custo,fn,off,tip)=>{
   const r=document.createElement('div');r.className='mk-row';const casa=document.createElement('span');casa.className='rk-casa';
   if(id)casa.append(ctx.icon(ctx.book.get(id)));
   const t=document.createElement('div');t.className='mk-txt';const b0=document.createElement('b'),s0=document.createElement('small');b0.textContent=id?nome(id):'Encaixe livre';s0.textContent=txt;t.append(b0,s0);r.append(casa,t);
   if(rotulo){const b=document.createElement('button');b.type='button';b.className='rk-compra';b.textContent=rotulo+' · '+fmt(custo)+' ouro';b.disabled=!!off;if(tip)b.title=tip;b.onclick=()=>fn(b);r.append(b)}
   return r
  };
  const bloqueio=custo=>!online?'Entre no mundo online.':!naVila?'Volte para a cidade.':p.gold<custo?'Ouro insuficiente.':'';
  (d0.p||[]).forEach((id,n)=>{const j=ler(id),custo=C.remover[j.tier-1],por=bloqueio(custo);E.append(linha(id,efeito(j,l),'Remover',custo,b=>pedir('tirar_joia',{indice:n},b),por,por))});
  for(let n=(d0.p||[]).length;n<d0.s;n++)E.append(linha(null,'Escolha uma jóia abaixo.'));
  const livres=d0.s-(d0.p||[]).length,contagem=new Map();
  for(const id of rupteryaRPG.bag()){const j=ler(id);if(j)contagem.set(id,(contagem.get(id)||0)+1)}
  if(!contagem.size)L.textContent='Nenhuma jóia na mochila. Elas caem dos monstros das hunts a partir do nível '+C.nivelMin+'.';
  for(const [id,q] of [...contagem].sort()){const j=ler(id),custo=C.encaixar[j.tier-1],por=!livres?'Sem encaixe livre.':bloqueio(custo);
   const r=linha(id,efeito(j,l)+' · ×'+q,'Encaixar',custo,b=>pedir('encaixar',{joia:id},b),por,por);
   if(j.tier<C.tiers.length&&q>=C.fusao){const b=document.createElement('button');b.type='button';b.textContent='Fundir '+C.fusao+' → '+C.tiers[j.tier].toLowerCase();
    const off=bloqueio(C.fundir[j.tier-1]);b.disabled=!!off;b.title=off||'Junta '+C.fusao+' iguais numa '+C.tiers[j.tier].toLowerCase();b.onclick=async()=>{await fundir(id,ctx,status);abrir(i,alvo,ctx)};r.append(b)}
   L.append(r)}
  d.querySelector('#kt-enc-x').onclick=()=>d.close();if(!d.open)d.showModal()
 }
// Fusão no Ferreiro: C.fusao jóias iguais (mesmo tipo e tamanho) viram uma do tamanho seguinte. O servidor confere e registra.
 const podeFundir=i=>{const j=ler(i?.id);return !!j&&j.tier<C.tiers.length&&rupteryaRPG.bag().filter(v=>v===i.id).length>=C.fusao};
 // `vezes`: quantas fusões seguidas, um pedido por fusão. Para na primeira recusa e conta o que já saiu.
 async function fundir(id,ctx,status,vezes=1){
  const j=ler(id),diz=t=>{if(status)status.textContent=t;else ctx.say(t)};let n=0,nova='';
  if(!window.RPWorld?.live())return diz('Entre no mundo online.');
  if(!ctx.inTown())return diz('O Ferreiro fica na praça da cidade.');
  const conta=()=>n?n*C.fusao+' jóias viraram '+(n>1?n+' × ':'')+nome(nova)+'.':'';
  try{
   for(;n<vezes;n++){if(n)diz(conta());const a=await RPWorld.doing('fundir_joia',{joia:id});if(a.erro){ctx.refresh(true);return diz([conta(),ctx.problem(a.erro)].filter(Boolean).join(' '))}nova=a.detalhe.nova}
   ctx.refresh(true);diz(conta())
  }catch{ctx.refresh(true);diz([conta(),'Sem resposta do servidor. Tente de novo.'].filter(Boolean).join(' '))}
 }
 return {C,ler,podeFundir,fundir,lado,nome,efeito,entradas,icone,da,tem,soma,ressoa,aplicar,golpe,resumo,texto,descricao,abrir,resMax:C.resMax}
})();
