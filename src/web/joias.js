// Jóias: peças que caem dos monstros vêm com 0 a 3 encaixes; no Ferreiro (vila) a jóia entra e sai por ouro, inteira.
// Tabelas em joias.json. O servidor usa as mesmas (cat_config 'joias', gerada por npm run catalogo) e decide sorteio, encaixe e dano:
// aqui só se mostra o que ele mandou (c.joias = {marca: {s: encaixes, p: [jóias]}}) e se aplica à ficha local.
const RPJoias=window.RPJoias=(()=>{
 const C=/* @json joias.json */null;
 const FISICOS=['slash','pierce','blunt','physical'];
 const NOMES_EL={fire:'Fogo',ice:'Gelo',holy:'Sagrado',dark:'Sombrio',poison:'Veneno',nature:'Natureza',physical:'Físico'};
 const ler=id=>{const m=/^joia-(.+)-([1-4])$/.exec(id||'');if(!m||!C.tipos[m[1]])return null;const t=C.tipos[m[1]],tier=+m[2];return {id,tipo:m[1],tier,t,v:t.valores[tier-1]}};
 const lado=slot=>C.slotsAtaque.includes(slot)?'ataque':C.slotsDefesa.includes(slot)?'defesa':null;
 // "Jóia Pequena de Fogo" · tamanhos: Pequena, Média, Grande e Perfeita (esta só pela fusão).
 const nome=id=>{const j=ler(id);return j?'Jóia '+C.tiers[j.tier-1]+' de '+j.t.nome:id};
 const curto=j=>j.t.nome+' '+C.tiers[j.tier-1].toLowerCase();
 // Texto do bônus de uma jóia: "+2% de dano de Fogo", "+1% de crítico"...
 function efeito(j){
  const v=String(j.v).replace('.',',');
  switch(j.t.efeito){
   case 'fisico':return '+'+v+'% de dano físico';
   case 'impacto':return '+'+v+'% de dano total';
   case 'elemento':return '+'+v+'% do golpe como '+NOMES_EL[j.t.el];
   case 'critico':return '+'+v+'% de chance de crítico';
   case 'velocidade':return '+'+v+'% de velocidade de ataque';
   case 'roubo':return v+'% do dano volta como vida';
   case 'resist':return '+'+v+'% de resistência '+(j.t.el==='physical'?'física':'a '+NOMES_EL[j.t.el]);
  }
  return ''
 }
 // Catálogo: 4 tamanhos de cada tipo. Entram na lista do Arsenal antes do livro de itens.
 function entradas(entries,rarities,classes){
  for(const [tipo,t] of Object.entries(C.tipos))for(let tier=1;tier<=C.tiers.length;tier++){
   const rank=C.raridadeTier[tier-1],id='joia-'+tipo+'-'+tier;
   entries.push({id,name:nome(id),group:'Materiais',subtype:'Jóia de '+t.lado,slot:null,classes:classes.slice(),allowed:classes.slice(),
    minLevel:1,level:1,rarity:rarities[rank].name,rank,hands:0,stats:{},values:{},element:null,weight:1,stackLimit:100,enchantSlots:0,
    sellGold:C.venda[tier-1],autoSell:false,premium:false,setId:null,dropSource:null,price:0,kit:true,joia:{tipo,tier}})
  }
 }
 // Ícone em pixel art (grade 16×16 em blocos de 2 px, contorno escuro, como os ícones dos Ecos): lapidação em diamante para ataque,
 // octógono para defesa; o grau aumenta a pedra e o III ganha brilho.
 const icones=new Map();
 const hex=c=>[1,3,5].map(n=>parseInt(c.slice(n,n+2),16)),rgb=a=>'rgb('+a.map(v=>Math.round(Math.max(0,Math.min(255,v)))).join(',')+')';
 const mistura=(c,alvo,f)=>rgb(hex(c).map((v,n)=>v+(alvo[n]-v)*f));
 function desenho(j){
  const r=[3,4,5,6][j.tier-1],pal={o:'#181720',c:j.t.cor,l:mistura(j.t.cor,[255,255,255],.5),d:mistura(j.t.cor,[0,0,0],.45),w:'#fffaf0'};
  const dentro=(x,y)=>j.t.lado==='ataque'?Math.abs(x)+Math.abs(y)<=r+.5&&y>=-Math.ceil(r*.6):Math.abs(x)<=r&&Math.abs(y)<=r&&Math.abs(x)+Math.abs(y)<=r*1.45;
  const g=[];
  for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++){
   if(!dentro(x,y)){if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>dentro(x+a,y+b)))g.push([x,y,'o']);continue}
   g.push([x,y,y<-r*.3?'l':x<0?'c':x>0?'d':y<r*.3?'c':'d'])
  }
  g.push([-1,-Math.ceil(r*.6)+ (j.t.lado==='ataque'?0:1),'w']);
  // Grande: um brilho; Perfeita: dois brilhos e contorno dourado.
  const brilho=(cx,cy)=>{for(const [x,y] of [[cx,cy+1],[cx+1,cy],[cx,cy-1],[cx-1,cy]])g.push([x,y,'l']);g.push([cx,cy,'w'])};
  if(j.tier===3)brilho(r+1,-r-1);
  if(j.tier===4){brilho(6,-6);brilho(-6,5);for(const q of g)if(q[2]==='o')q[2]='g';pal.g='#b8862a'}
  return {g,pal}
 }
 function icone(out,i){
  const j=ler(i.id);if(!j)return out;
  if(!icones.has(i.id)){
   const cv=document.createElement('canvas'),ctx=cv.getContext('2d');cv.width=cv.height=32;
   const {g,pal}=desenho(j);for(const [x,y,k] of g){ctx.fillStyle=pal[k];ctx.fillRect(16+x*2-1,16+y*2-1,2,2)}
   icones.set(i.id,'url('+cv.toDataURL()+')')
  }
  out.style.backgroundImage=icones.get(i.id);out.style.backgroundSize='32px 32px';out.style.backgroundPosition='center';out.style.backgroundRepeat='no-repeat';
  return out
 }
 // O que o servidor mandou para a peça (pela marca dela). Peça sem marca ou sem linha: sem encaixes.
 const da=i=>i?.starTag&&p?.joias?.[i.starTag]&&p.joias[i.starTag].s>0?p.joias[i.starTag]:null;
 const tem=i=>!!da(i);
 // Soma das jóias encaixadas nas peças vestidas, por tipo.
 function soma(gear){
  const out={};
  for(const i of Object.values(gear||{})){const d=da(i);if(!d)continue;for(const id of d.p||[]){const j=ler(id);if(j)out[j.tipo]=(out[j.tipo]||0)+j.v}}
  return out
 }
 // Mesmas contas do servidor (com_joias): o físico só no golpe físico, impacto no golpe todo, elementos somam % do golpe,
 // crítico soma, velocidade divide o intervalo do ataque, roubo de vida soma ao vampirismo, resistências somam (teto C.resMax).
 function aplicar(s,gear){
  const g=soma(gear);s.joias=g;s.fisico=0;s.impacto=0;
  for(const [tipo,v] of Object.entries(g)){
   const t=C.tipos[tipo];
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
 // "◆◆◇ Fogo I, Crítico II" para listas e anúncios.
 function resumo(d){
  if(!d||!(d.s>0))return '';
  const p=d.p||[];return '◆'.repeat(p.length)+'◇'.repeat(Math.max(0,d.s-p.length))+(p.length?' '+p.map(id=>{const j=ler(id);return j?curto(j):id}).join(', '):' · '+d.s+(d.s===1?' encaixe livre':' encaixes livres'))
 }
 const texto=i=>resumo(da(i));
 function descricao(i){
  const j=ler(i.id);if(!j)return '';
  const fusao=j.tier<C.tiers.length?' · '+C.fusao+' iguais viram 1 '+C.tiers[j.tier].toLowerCase()+' no Ferreiro':'';
  return efeito(j)+fusao+' · encaixa em '+(j.t.lado==='ataque'?'arma ou secundária':'capacete, armadura, calça, luvas, botas, anel ou colar')+' · Ferreiro: '+C.encaixar[j.tier-1].toLocaleString('pt-BR')+' ouro'
 }
 // Ferreiro: encaixar e remover. `alvo` = {slot} para peça vestida; sem slot, a peça é achada na mochila pela marca na hora do pedido.
 function abrir(i,alvo,ctx){
  const d0=da(i);if(!d0)return;
  let d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  const fmt=n=>Number(n).toLocaleString('pt-BR'),naVila=ctx.inTown(),online=!!window.RPWorld?.live(),l=lado(i.slot);
  d.innerHTML='<header><h2>Ferreiro · jóias</h2></header><p></p><div id="kt-joi-e"></div><h3 style="margin:10px 0 4px;font-size:13px">Jóias na mochila</h3><div id="kt-joi-l"></div><p id="kt-enc-s" role="status"></p><button id="kt-enc-x">Fechar</button>';
  d.querySelector('p').textContent=i.name+' · '+d0.s+(d0.s===1?' encaixe':' encaixes')+' de '+l+'. A jóia removida volta inteira para a mochila.'+(naVila?'':' O Ferreiro fica na vila.');
  const status=d.querySelector('#kt-enc-s'),E=d.querySelector('#kt-joi-e'),L=d.querySelector('#kt-joi-l');
  const pedir=async(op,extra,b)=>{
   b.disabled=true;status.textContent='Falando com o Ferreiro…';
   try{
    const onde=alvo.slot?{slot:alvo.slot}:{posicao:rupteryaRPG.bag().indexOf(i.id)};
    const a=await RPWorld.doing(op,{...onde,item:i.starBase||i.id,marca:i.starTag,...extra});
    if(a.erro){status.textContent=ctx.problem(a.erro);b.disabled=false;return}
    ctx.refresh(true);abrir(i,alvo,ctx);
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
  const bloqueio=custo=>!online?'Entre no mundo online.':!naVila?'Volte à vila.':p.gold<custo?'Ouro insuficiente.':'';
  (d0.p||[]).forEach((id,n)=>{const j=ler(id),custo=C.remover[j.tier-1],por=bloqueio(custo);E.append(linha(id,efeito(j),'Remover',custo,b=>pedir('tirar_joia',{indice:n},b),por,por))});
  for(let n=(d0.p||[]).length;n<d0.s;n++)E.append(linha(null,'Escolha uma jóia de '+l+' abaixo.'));
  const livres=d0.s-(d0.p||[]).length,contagem=new Map();
  for(const id of rupteryaRPG.bag()){const j=ler(id);if(j&&j.t.lado===l)contagem.set(id,(contagem.get(id)||0)+1)}
  if(!contagem.size)L.textContent='Nenhuma jóia de '+l+' na mochila. Elas caem dos monstros das hunts.';
  for(const [id,q] of [...contagem].sort()){const j=ler(id),custo=C.encaixar[j.tier-1],por=!livres?'Sem encaixe livre.':bloqueio(custo);
   const r=linha(id,efeito(j)+' · ×'+q,'Encaixar',custo,b=>pedir('encaixar',{joia:id},b),por,por);
   if(j.tier<C.tiers.length&&q>=C.fusao){const b=document.createElement('button');b.type='button';b.textContent='Fundir '+C.fusao+' → '+C.tiers[j.tier].toLowerCase();
    const off=bloqueio(C.fundir[j.tier-1]);b.disabled=!!off;b.title=off||'Junta '+C.fusao+' iguais numa '+C.tiers[j.tier].toLowerCase();b.onclick=async()=>{await fundir(id,ctx,status);abrir(i,alvo,ctx)};r.append(b)}
   L.append(r)}
  d.querySelector('#kt-enc-x').onclick=()=>d.close();if(!d.open)d.showModal()
 }
// Fusão no Ferreiro: C.fusao jóias iguais (mesmo tipo e tamanho) viram uma do tamanho seguinte. O servidor confere e registra.
 const podeFundir=i=>{const j=ler(i?.id);return !!j&&j.tier<C.tiers.length&&rupteryaRPG.bag().filter(v=>v===i.id).length>=C.fusao};
 async function fundir(id,ctx,status){
  const j=ler(id),diz=t=>{if(status)status.textContent=t;else ctx.say(t)};
  if(!window.RPWorld?.live())return diz('Entre no mundo online.');
  if(!ctx.inTown())return diz('O Ferreiro fica na vila.');
  try{const a=await RPWorld.doing('fundir_joia',{joia:id});if(a.erro)return diz(ctx.problem(a.erro));ctx.refresh(true);diz(C.fusao+' jóias viraram '+nome(a.detalhe.nova)+'.')}
  catch{diz('Sem resposta do servidor. Tente de novo.')}
 }
 return {C,ler,podeFundir,fundir,lado,nome,efeito,entradas,icone,da,tem,soma,aplicar,golpe,resumo,texto,descricao,abrir,resMax:C.resMax}
})();
