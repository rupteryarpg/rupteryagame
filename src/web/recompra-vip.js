// Incluído em hunt.js. A conta e o herói escolhem cada tipo separadamente neste aparelho.
// O servidor decide se pode comprar, a quantidade, o preço e o espaço. Não antecipa ouro nem poções.
const recompra=(()=>{
 const tipos=['vida','mana'],botoes={},painel=document.createElement('div'),titulo=document.createElement('h5'),nota=document.createElement('small');
 painel.id='rp-recompra';painel.hidden=true;titulo.textContent='Recompra VIP';nota.className='pc-nota';painel.append(titulo);
 const linha=document.createElement('div');linha.className='rv-linha';painel.append(linha,nota);
 let disponivel=false,ocupado=false,proxima=0,aviso='',ate=0,dono='',marcas={},ultimo={};
 const vip=()=>window.RPVip?.ativo()&&window.RPWorld?.live();
 function conta(){
  const uid=window.RPWorld?.user?.(),chave=uid&&p?'rp-recompra-v1/'+uid+'/'+p.id:'';
  if(chave!==dono){
   dono=chave;marcas={};ultimo={};aviso='';proxima=0;
   try{const f=JSON.parse(localStorage.getItem(dono));for(const t of tipos)marcas[t]=f?.[t]===true}catch{}
  }
  return !!dono
 }
 // Leia o atalho escolhido, não o substituto que aparece depois da última dose.
 // Em Auto, lembre a última usada para não trocar de tamanho quando a pilha zera.
 function alvo(t,bag){
  const lista=POCOES[t],slot=window.RPConsumiveis?.slots().find(x=>lista.includes(x)||x==='auto-'+t);
  if(!slot){delete ultimo[t];return null}
  const id=slot==='auto-'+t?escolhePocao(t)||ultimo[t]||lista[0]:slot;
  if(!podePocao(id))return null;
  const i=fichaPocao(id),tem=id==='pocoes'?p.pots:bag.filter(x=>x===id).length;
  if(tem)ultimo[t]=id;
  return {id,i,tem,custo:id==='pocoes'?precoVidaPequena(100):100*i.price}
 }
 for(const t of tipos){
  const b=document.createElement('button'),rot=document.createElement('b'),q=document.createElement('small'),preco=document.createElement('small'),estado=document.createElement('small');
  b.type='button';b.dataset.tipo=t;
  const nome=document.createElement('span');nome.textContent=t==='vida'?'Vida':'Mana';
  rot.append(nome);b.append(rot,q,preco,estado);
  b.onclick=()=>{
   if(!conta()||!vip()||!disponivel)return;
   marcas[t]=!marcas[t];proxima=performance.now()+2000;aviso='';
   try{localStorage.setItem(dono,JSON.stringify(marcas))}catch{}
   pinta()
  };
  linha.append(b);botoes[t]={b,q,preco,estado,rot}
 }
 function pinta(){
  painel.hidden=!disponivel||!conta();if(painel.hidden)return;
  const ativo=vip(),bag=rupteryaRPG.bag();
  for(const t of tipos){
   const item=alvo(t,bag),{b,q,preco,estado,rot}=botoes[t],ligada=!!(ativo&&marcas[t]);
   b.disabled=!ativo||(!item&&!ligada);b.setAttribute('aria-pressed',String(ligada));
   if(rot.dataset.id!==(item?.id||'')){
    rot.dataset.id=item?.id||'';rot.querySelector('i')?.remove();
    if(item)rot.prepend(Armory.icon(item.i))
   }
   const tamanho=item?TAMANHOS[POCOES[t].indexOf(item.id)+1]:'Sem atalho',quantas=item?' × '+item.tem:'';
   if(q.dataset.valor!==tamanho+quantas){
    q.dataset.valor=tamanho+quantas;
    const nome=document.createElement('span');nome.textContent=tamanho;q.replaceChildren(nome,quantas)
   }
   setTxt(preco,item?fmtN(item.custo)+' ouro':'');
   setTxt(estado,ligada?'Ligada':'Desligada');
  }
  setTxt(nota,!ativo?'Ative o VIP na Loja para recomprar.':aviso&&performance.now()<ate?aviso:'No Auto farm, quando acabar, compra 100 pelo valor indicado.');
 }
 function mensagem(txt){aviso=txt;ate=performance.now()+7500}
 async function tique(cacando){
  if(!disponivel||!cacando||!p||p.dead||ocupado||!vip()||!conta()||performance.now()<proxima)return;
  if(!marcas.vida&&!marcas.mana)return;
  const bag=rupteryaRPG.bag();
  for(const t of tipos){
   if(!marcas[t])continue;
   const item=alvo(t,bag);if(!item||item.tem!==0)continue;
   const {id,i,custo}=item;
   if(p.gold<custo){mensagem('Ouro insuficiente.');continue}
   if(id!=='pocoes'&&Armory.used(bag)>=rupteryaRPG.stats().capacity){mensagem('Mochila cheia.');continue}
   const heroi=p;ocupado=true;
   try{
    const r=await RPWorld.doing('repor_vip',{class_id:p.id,item:id});
    if(p!==heroi)return;
    if(r.erro){
     if(r.erro==='sem_vip')disponivel=false;
     if(r.erro!=='estoque_suficiente'){proxima=performance.now()+15000;mensagem(Armory.problem(r.erro))}
     return
    }
    const d=r.detalhe,txt=d.quantas+' × '+i.name+' · −'+fmtN(d.custo)+' ouro';
    mensagem(txt);log(txt,'good')
   }catch{proxima=performance.now()+15000;mensagem('Sem resposta do servidor.')}
   finally{ocupado=false}
   return // um tipo por vez. A próxima compra já vê o saldo e o espaço atualizados.
  }
 }
 return {painel,pinta,tique,configura:v=>{disponivel=v===true}}
})();
window.RPFarm.recompra=recompra.configura;
