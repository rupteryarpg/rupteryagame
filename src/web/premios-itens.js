// Itens que só vêm de quest (incluído em armory.js). A tabela é premios.json: o que cada quest paga e as peças novas dela.
// `forca` calibra a quest inteira num número só: os atributos saem do nível original da peça × a parte de cada espaço × forca. `vida`: a mais em cada peça.
// Quem paga é o servidor (servidor/premios.sql, gerado por servidor/gerar-premios.cjs). Medida: node ferramentas/calibra-premios.cjs.
// fonte 'quest' tira a peça das quedas, da loja e do Baú do Premier; ela pode ser vendida no Mercado como qualquer outra.
const RPPremios=window.RPPremios=(()=>{
 const G=/* @json premios.json */null
 // Quanto cada espaço leva por nível: [defesa, defesa mágica] do Guerreiro; o Mago troca as duas. Sai das peças do jogo.
 const PARTE={helmet:[.19,.08],chest:[.36,.16],legs:[.28,.125],hands:[.155,.075],boots:[.165,.075]},RESIST={helmet:6,chest:10,legs:8,hands:5,boots:5}
 const TIPO={helmet:'Proteção de cabeça',chest:'Armadura',legs:'Calça',hands:'Luvas',boots:'Botas',ring:'Anel',neck:'Colar'},GRUPO={weapon:'Armas',ring:'Acessórios',neck:'Acessórios'}
 const porItem={};for(const [q,x] of Object.entries(G.quests))for(const id of Object.keys(x.itens||{}))porItem[id]=q
 // O nível que aparece no jogo sai do original pela conta de nivelItem (armory.js): 20 fica 20, 47 vira 30, 75 vira 40, 102 vira 50.
 function atributos(x,i){
  if(i.stats)return i.stats
  const [d,m]=PARTE[i.slot],mago=i.classes==='mago',v=k=>Math.max(1,Math.round(k*x.original*x.forca)),hp=x.vida?.[i.classes];return {def:v(mago?m:d),mdef:v(mago?d:m),...(hp?{hp}:{}),...(x.resist?{resist:{[x.resist]:RESIST[i.slot]}}:{})}
 }
 let cores=[];const classesDe=i=>Array.isArray(i.classes)?i.classes:G.classes[i.classes]
 function entradas(entries,sets,rarities){
  cores=rarities.map(r=>r.color)
  for(const x of Object.values(G.quests))for(const [id,i] of Object.entries(x.itens||{})){
   const cl=classesDe(i),conjunto=i.conjunto?'set-'+i.conjunto:null
   entries.push({id,name:i.nome,group:GRUPO[i.slot]||'Armaduras',subtype:i.tipo||TIPO[i.slot],slot:i.slot,classes:cl.slice(),allowed:cl.slice(),minLevel:x.original,level:x.original,rarity:rarities[x.raridade].name,rank:x.raridade,hands:i.maos||0,
    stats:atributos(x,i),values:{},element:null,weight:1,stackLimit:1,enchantSlots:0,sellGold:G.venda*x.nivel,autoSell:false,premium:false,setId:conjunto,dropSource:null,price:0,kit:true,source:'quest'})
   if(conjunto){let s=sets.find(s=>s.id===conjunto);if(!s)sets.push(s={name:G.conjuntos[i.conjunto],id:conjunto,pieces:[],classes:cl.slice(),minLevel:x.nivel,rarity:x.raridade});s.pieces.push(id)}
  }
 }
 // O que um herói recebe por uma quest: [{id, n}], na ordem em que aparece. Pet: só o aviso, o servidor sorteia.
 const de=(q,ch)=>{const x=G.quests[q];return x?[...Object.entries(x.itens||{}).filter(([,i])=>classesDe(i).includes(ch)).map(([id])=>({id,n:1})),...(x.leva||[]).map(([id,n])=>({id,n}))]:[]}
 // As quests que dão este item, para a wiki.
 const onde=id=>Object.entries(G.quests).filter(([q,x])=>x.itens?.[id]||x.leva?.some(l=>l[0]===id)||G.ganhos[q]?.pocoes.some(l=>l[0]===id)).map(([q])=>q)
 // XP, ouro e poções, que vêm a mais em toda quest: {xp, ouro, pocoes: [[id, quantas]]}. Quem paga é servidor/quests-ganhos.sql.
 const ganhos=q=>G.ganhos[q]||null
 return {G,entradas,de,onde,ganhos,cor:r=>cores[r]||cores[0],quest:id=>porItem[String(id).split('~')[0]]||null,pets:q=>G.quests[q]?.pets||[]}
})();
