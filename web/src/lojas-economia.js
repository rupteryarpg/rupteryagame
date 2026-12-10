
const POCOES=new Set(['pocao_vida','pocao_mana']);
const TIPOS=new Set(['arma','cabeca','peito','pernas','pes','capa','colar','anel','secundaria']);
const RARIDADES=new Set(['comum','incomum']);
export function catalogoLoja(itens,tipo,classe){
 return Object.keys(itens).filter(id=>tipo==='pocoes'?POCOES.has(id):tipo==='equipamentos'&&TIPOS.has(itens[id].tipo)&&RARIDADES.has(itens[id].rar)&&(!itens[id].classe||itens[id].classe===classe))
 .sort((a,b)=>(itens[a].rar==='incomum')-(itens[b].rar==='incomum')||itens[a].nome.localeCompare(itens[b].nome,'pt-BR'));
}
export function precoLoja(id,precoVenda){return POCOES.has(id)?10:Math.max(1,Math.ceil(precoVenda(id)*2));}
export function comprarLoja(save,itens,tipo,classe,id,n,precoVenda){
 if(!catalogoLoja(itens,tipo,classe).includes(id)||!Number.isInteger(n)||n<1||n>(tipo==='pocoes'?10:1))return {ok:false,mensagem:'Item ou quantidade inválida.'};
 const unit=precoLoja(id,precoVenda),total=unit*n;
 if(!Number.isFinite(save.ouro)||save.ouro<total)return {ok:false,mensagem:'Ouro insuficiente.'};
 const pilha=Math.max(1,itens[id].pilha||1),mochila=save.mochila.map(s=>s?{...s}:null);
 let falta=n;
 for(const s of mochila){if(s?.id===id&&s.n<pilha){const k=Math.min(falta,pilha-s.n);s.n+=k;falta-=k;}if(!falta)break;}
 while(falta){const i=mochila.indexOf(null);if(i<0)return {ok:false,mensagem:'Mochila cheia. Libere espaço antes de comprar.'};const k=Math.min(falta,pilha);mochila[i]={id,n:k};falta-=k;}
 save.mochila.splice(0,save.mochila.length,...mochila);save.ouro-=total;
 return {ok:true,total,mensagem:n+' × '+itens[id].nome+' comprado. -'+total+' ouro.'};
}
