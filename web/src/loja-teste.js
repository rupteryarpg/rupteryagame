
export function catalogoCompleto(itens,{classe='',tipo='',nivel='',busca=''}={}){
 const q=busca.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 return Object.keys(itens).filter(id=>{
  const it=itens[id],label=it.nome.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  return (!classe||!it.classe||it.classe===classe)&&(!tipo||it.tipo===tipo)&&(!nivel||Number(it.nivelItem||1)===Number(nivel))&&(!q||label.includes(q));
 }).sort((a,b)=>itens[a].nome.localeCompare(itens[b].nome,'pt-BR')||(itens[a].nivelItem||1)-(itens[b].nivelItem||1));
}
export function comprarTeste(save,itens,id,preco,infinito){
 const it=itens[id];if(!it)return {ok:false,mensagem:'Item inexistente.'};
 const custo=Math.max(1,Math.ceil(preco(id)*2));if(!infinito&&save.ouro<custo)return {ok:false,mensagem:'Ouro insuficiente.'};
 if(it.tipo==='pet'||it.tipo==='montaria'){
  const list=it.tipo==='pet'?save.pets:save.montarias;if(list.includes(id))return {ok:false,mensagem:'Já está na coleção.'};list.push(id);
 }else{
  let slot=save.mochila.find(s=>s?.id===id&&s.n<(it.pilha||1));
  if(slot)slot.n++;else {const i=save.mochila.indexOf(null);if(i<0)return {ok:false,mensagem:'Mochila cheia.'};save.mochila[i]={id,n:1};}
 }
 if(!infinito)save.ouro-=custo;return {ok:true,mensagem:it.nome+' comprado.'};
}
