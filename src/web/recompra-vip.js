// Incluído em hunt.js. Cada herói escolhe vida e mana separadamente. A escolha fica no servidor (`repoe`, servidor/recompra-offline.sql), que é quem continua
// comprando com o jogo fechado; a cópia deste aparelho vale até a dele chegar, e quem já tinha ligado aqui não precisa ligar de novo.
// O servidor decide se pode comprar, a quantidade, o preço e o espaço. Não antecipa ouro nem poções.
const recompra=(()=>{
 const tipos=['vida','mana'],botoes={},painel=document.createElement('div'),titulo=document.createElement('h5'),nota=document.createElement('small');
 painel.id='rp-recompra';painel.hidden=true;titulo.textContent='Recompra VIP';nota.className='pc-nota';painel.append(titulo);
 const linha=document.createElement('div');linha.className='rv-linha';painel.append(linha,nota);
 let disponivel=false,ocupado=false,proxima=0,aviso='',ate=0,dono='',marcas={},ultimo={},lido='',enviado='',manda=0;
 const POUCO=10; // com isto ou menos, completa 100: antes de acabar e antes do aviso de poção acabando (hud-rpg.js)
 const vip=()=>window.RPVip?.ativo()&&window.RPWorld?.live();
 function conta(){
  const uid=window.RPWorld?.user?.(),chave=uid&&p?'rp-recompra-v1/'+uid+'/'+p.id:'';
  if(chave!==dono){
   dono=chave;marcas={};ultimo={};aviso='';proxima=0;
   try{const f=JSON.parse(localStorage.getItem(dono));for(const t of tipos){marcas[t]=f?.[t]===true;if(POCOES[t].includes(f?.usou?.[t]))ultimo[t]=f.usou[t]}}catch{}
  }
  return !!dono
 }
 const salva=()=>{try{localStorage.setItem(dono,JSON.stringify({...marcas,usou:ultimo}))}catch{}};
 // A primeira resposta do servidor para este herói manda; depois, o que ele tocar aqui vai para lá.
 function combina(){
  const o=window.RPOffline?.estado();if(!o||!p||o.heroi!==p.id||!('repoe' in o)||!conta())return;
  if(lido!==dono){lido=dono;manda=0;if(o.repoe){for(const t of tipos)marcas[t]=o.repoe.includes(t);salva()}enviado=JSON.stringify(o.repoe||[])}
  const v=JSON.stringify(tipos.filter(t=>marcas[t]));if(v===enviado||performance.now()<manda)return;
  const antes=enviado;enviado=v;manda=performance.now()+4000;
  RPWorld.doing('offline',{acao:'repoe',tipos:JSON.parse(v)}).then(r=>{if(r.erro)enviado=antes;else RPOffline.confere()}).catch(()=>{enviado=antes})
 }
 // Leia o atalho escolhido, não o substituto que aparece depois da última dose.
 // Em Auto, lembre a última usada para não trocar de tamanho quando a pilha zera.
 function alvo(t,bag){
  const lista=POCOES[t],slot=window.RPConsumiveis?.slots().find(x=>lista.includes(x)||x==='auto-'+t)||'auto-'+t; // sem atalho, a mesma do Auto farm
  const auto=slot==='auto-'+t,quantas=id=>id==='pocoes'?p.pots:bag.filter(x=>x===id).length;
  let id=auto?escolhePocao(t)||ultimo[t]||lista[0]:slot;
  // Em Auto, os outros tamanhos também contam: só falta poção quando a soma é pouca, e aí repõe a que ele mais tem.
  const usa=auto?lista.filter(podePocao):[id],resta=usa.reduce((s,x)=>s+quantas(x),0);
  if(auto&&resta&&resta<=POUCO)id=usa.reduce((a,x)=>quantas(x)>=quantas(a)?x:a);
  if(!podePocao(id))return null;
  const i=fichaPocao(id),tem=quantas(id);
  if(tem&&ultimo[t]!==id){ultimo[t]=id;salva()}
  return {id,i,tem,resta,uma:id==='pocoes'?precoVidaPequena(1):i.price,custo:id==='pocoes'?precoVidaPequena(100):100*i.price}
 }
 for(const t of tipos){
  const b=document.createElement('button'),rot=document.createElement('b'),q=document.createElement('small'),preco=document.createElement('small'),estado=document.createElement('small');
  b.type='button';b.dataset.tipo=t;
  const nome=document.createElement('span');nome.textContent=t==='vida'?'Vida':'Mana';
  rot.append(nome);b.append(rot,q,preco,estado);
  b.onclick=()=>{
   if(!conta()||!vip()||!disponivel)return;
   marcas[t]=!marcas[t];proxima=performance.now()+2000;aviso='';salva();manda=0;combina();pinta()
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
  setTxt(nota,!ativo?'Ative o VIP na Loja para recomprar.':aviso&&performance.now()<ate?aviso:'Na caçada, quando sobram 10, completa 100. Com o jogo fechado, continua comprando.');
 }
 function mensagem(txt){aviso=txt;ate=performance.now()+7500}
 // Não comprou por ouro ou espaço: a janela pode estar fechada, então o motivo aparece na tela também, uma vez por minuto.
 let avisou=-1e9;
 function falhou(txt,grita=true){proxima=performance.now()+15000;mensagem(txt);if(!grita||performance.now()-avisou<60000)return;avisou=performance.now();log(txt,'bad');notify(txt)}
 async function tique(cacando){
  combina();
  if(!disponivel||!cacando||!p||p.dead||ocupado||!vip()||!conta()||performance.now()<proxima)return;
  if(!marcas.vida&&!marcas.mana)return;
  const bag=rupteryaRPG.bag();
  for(const t of tipos){
   if(!marcas[t])continue;
   const item=alvo(t,bag);if(!item||item.resta>POUCO)continue;
   const {id,i,tem,uma}=item;
   if(p.gold<uma){falhou('Ouro insuficiente.');continue}
   if(!tem&&id!=='pocoes'&&Armory.used(bag)>=rupteryaRPG.stats().capacity){falhou('Mochila cheia.');continue}
   const heroi=p;ocupado=true;
   try{
    const r=await RPWorld.doing('repor_vip',{class_id:p.id,item:id});
    if(p!==heroi)return;
    if(r.erro){
     if(r.erro==='sem_vip')disponivel=false;
     if(r.erro!=='estoque_suficiente')falhou(Armory.problem(r.erro),r.erro==='sem_ouro'||r.erro==='cheia');else proxima=performance.now()+5000;
     return
    }
    const d=r.detalhe,txt=d.quantas+' × '+i.name+' · −'+fmtN(d.custo)+' ouro';
    mensagem(txt);log(txt,'good');if(d.quantas<100-tem)proxima=performance.now()+15000 // o ouro não deu para tudo: junta mais antes de comprar de novo
   }catch{falhou('Sem resposta do servidor.',false)}
   finally{ocupado=false}
   return // um tipo por vez. A próxima compra já vê o saldo e o espaço atualizados.
  }
 }
 return {painel,pinta,tique,configura:v=>{disponivel=v===true}}
})();
window.RPFarm.recompra=recompra.configura;
