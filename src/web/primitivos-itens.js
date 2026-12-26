// Itens Rúpnicos (nome dado pelo dono em 26/12/2026; no código a raridade segue como `primitivo`) e espólios do T-Rex Rubro (incluído em armory.js, depois dos prêmios de quest). Pedido do dono, 26/12/2026: uma peça para cada herói,
// mais rara que as Míticas, e só da Ruptura Ativa. A tabela única é primitivos.json: o que cada peça dá, a chance de cada uma por vitória e os espólios.
// `original` é o nível antes da conta de nivelItem (170 vira 75, o das Míticas de classe). As linhas da raridade (afixos.js) entram depois, todas elas.
// `casa`: espólio que também vai para a parede da casa (casa.js, aba Troféus), com o nome do troféu lá.
// `source` 'd_rex' tira a peça das outras quedas, da loja e do baú. Quem sorteia é o servidor: servidor/primitivos.sql, gerado por servidor/gerar-primitivos.cjs.
const RPPrimitivos=window.RPPrimitivos=(()=>{
 const G=/* @json primitivos.json */null,TODOS=['glad','cent','arch','sam','viking','dwarf','hammer','pal','lance','monk','mage','pyro','clerig']
 const VALOR={atk:'attack',def:'protection',mdef:'resist',hp:'health',mp:'mana',crit:'crit'}
 function entradas(entries,rarities,espolio){
  for(const [id,i] of Object.entries(G.itens)){
   const values=Object.fromEntries(Object.entries(VALOR).filter(([k])=>i.stats[k]).map(([k,v])=>[v,i.stats[k]]))
   entries.push({id,name:i.nome,group:i.slot==='weapon'?'Armas':'Escudos',subtype:i.tipo,slot:i.slot,classes:i.classes.slice(),allowed:i.classes.slice(),minLevel:G.original,level:G.original,rarity:rarities[G.raridade].name,rank:G.raridade,
    hands:i.maos,stats:{...i.stats},values,element:null,weight:10,stackLimit:1,enchantSlots:0,sellGold:G.venda,autoSell:false,premium:false,setId:null,dropSource:null,price:0,kit:true,source:G.chefe,boss:'T-Rex Rubro',chance:G.chance})
  }
  for(const [id,i] of Object.entries(G.espolio)){
   entries.push({id,name:i.nome,group:i.tipo==='Troféu'?'Troféus':'Tesouros',subtype:i.tipo,slot:null,classes:TODOS.slice(),allowed:TODOS.slice(),minLevel:1,level:1,rarity:rarities[i.raridade].name,rank:i.raridade,hands:0,stats:{},values:{},element:null,
    weight:1,stackLimit:100,enchantSlots:0,sellGold:i.venda,autoSell:false,premium:false,setId:null,dropSource:null,price:0,kit:true,...(i.descricao?{descricao:i.descricao}:{})})
   ;(espolio[G.chefe]??=[]).push([id,i.chance])
  }
 }
 return {G,entradas,tem:id=>String(id||'').split('~')[0] in G.itens,cor:'#52f2ea'}
})();
