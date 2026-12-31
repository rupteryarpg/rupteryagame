// De quem é cada peça geral e as peças que completam os conjuntos de classe (incluído em armory.js, depois dos empréstimos de família e antes dos prêmios
// de quest). Regra do dono, 26/12/2026: do nível 1 ao 55 os itens são gerais e dão o básico; depois do 55 cada classe busca o próprio conjunto.
//  · classes-itens.json é a tabela única. `donos` diz o dono de cada peça geral: `fisico` (guerreiros, Monge e Arqueiro), `magos`, `todos` ou `escudos`.
//    `meio` divide a defesa meio a meio na roupa que serve a todos. Peça geral nova entra nela: ferramentas/confere-donos.cjs reprova a que ficar de fora.
//  · `classes` traz as luvas, a mão secundária, o anel e o colar de cada classe nas três faixas (nível 56, 64 e 75), com os números de cada faixa. O nome, a
//    caçada e a raridade vêm do conjunto que já existia. `faixas` é o nível antes de nivelItem; `epico` passa a primeira faixa de 53 para 56;
//    `forca` reforça todas as peças de classe, as antigas também. `magos35` é a roupa da Nevasca, que nasce da armadura da Geada.
//  · Peça geral que não é de chefe só ganha linhas básicas em afixos.js (`geral`): vida, mana, cura, resistência e, na arma, dano.
// Servidor: servidor/classes-itens.sql, gerado por servidor/gerar-classes.cjs.
const RPClasses=window.RPClasses=(()=>{
 const G=/* @json classes-itens.json */null
 const ESPACO={hands:['luvas','Armaduras','Luvas',7],offhand:['mao','Escudos',null,10],ring:['anel','Acessórios','Anel',.3],neck:['colar','Acessórios','Colar',1.2]}
 const TIPO={Escudo:['Escudo',1],Aljava:['Aljava',-1],Orbe:['Orbe',-1],Tomo:['Grimório',-1],'Relicário':['Relicário',-1],Contas:['Contas',-1]}
 const VALOR={atk:'attack',def:'protection',mdef:'resist',hp:'health',mp:'mana',crit:'crit'},BASE={hands:6,offhand:8,neck:8,ring:8}
 const quem=(g,todas)=>(G.grupos[g]||todas).slice(),novas=new Set()
 const naFaixa=(o,f)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Array.isArray(v)?v[f]:naFaixa(v,f)]))
 const deChefe=i=>/^(w_|eco-|d_|fenda:)/.test(i.source||'')
 // O que faz a de classe passar de longe a geral: ataque, defesas, vida e mana vezes `forca` da faixa.
 function reforca(i){
  const f=G.forca[i.rank-3],m=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[k,['atk','def','mdef','hp','mp'].includes(k)||['attack','protection','resist','health','mana','elemental'].includes(k)?Math.round(v*f):k==='bonus'?Object.fromEntries(Object.entries(v).map(([e,n])=>[e,Math.round(n*f)])):v]))
  i.stats=m(i.stats);i.values=m(i.values)
 }
 function entradas(entries,sets,rarities,todas){
  const por=new Map(entries.map(i=>[i.id,i])),dono=(i,g)=>{i.allowed=quem(g,todas);i.classes=i.allowed.slice()}
  // Roupa de mago do nível 35: a Geada de Caelgard é armadura de placa e ficou com guerreiros e Arqueiro; a Nevasca é a mesma força, com a defesa mágica na frente.
  {const N=G.magos35,s=sets.find(s=>s.id===N.set);sets.push({...s,id:N.id,name:N.nome,pieces:N.pecas.map(p=>p[0]),classes:G.grupos.magos.slice()})
   for(const [id,nome,de,feitio] of N.pecas){const b=por.get(de),f=por.get(feitio),i={...b,id,name:nome+' da '+N.nome,group:f.group,subtype:f.subtype,weight:f.weight,setId:N.id,stats:{...b.stats,def:b.stats.mdef,mdef:b.stats.def},values:{...b.values,protection:b.stats.mdef,resist:b.stats.def}};entries.push(i);por.set(id,i)}}
  for(const [g,ids] of Object.entries(G.donos))for(const id of ids){if(!por.has(id))throw Error('classes-itens.json: '+id+' não existe');dono(por.get(id),g)}
  // O Eco de uma peça serve a quem serve a peça; anel e amuleto de Eco são de todos.
  for(const i of entries)if(i.echoOf&&i.slot&&i.allowed.length!==todas.length){const g=Object.keys(G.donos).find(g=>G.donos[g].includes(i.echoOf));if(g)dono(i,g)}
  // Peça de `meio`: a geral que serve a todos divide a defesa meio a meio entre física e mágica.
  for(const id of G.meio){const i=por.get(id),v=Math.ceil(((i.stats.def||0)+(i.stats.mdef||0))/2);i.stats={...i.stats,def:v,mdef:v};i.values={...i.values,protection:v,resist:v}}
  for(const i of entries)if(i.caca){if(i.level===G.epico.de)i.level=i.minLevel=G.epico.para;reforca(i)}
  for(const [c,K] of Object.entries(G.classes))K.sets.forEach((k,f)=>{
   const s=sets.find(s=>s.id==='set-'+k),peito=por.get(s.pieces.find(id=>por.get(id).slot==='chest')),resto=peito.name.slice(peito.name.indexOf(' ')),r=peito.rank,L=G.faixas[f];s.minLevel=L
   for(const [slot,[pre,grupo,tipo,peso]] of Object.entries(ESPACO)){
    if(!K[slot])continue
    const id=pre+'-'+k,nome=(slot==='hands'?K.luvas:slot==='offhand'?K.mao:slot==='ring'?'Anel':G.colar[f])+resto,[sub,maos]=slot==='offhand'?TIPO[K.mao]:[tipo,0],stats=naFaixa(K[slot],f)
    const preco=Math.round(BASE[slot]*(r+1)*(L+1)),values=Object.fromEntries(Object.entries(VALOR).filter(([k])=>stats[k]).map(([k,v])=>[v,stats[k]]))
    const i={id,name:nome,group:grupo,subtype:sub,slot,classes:[c],allowed:[c],minLevel:L,level:L,rarity:rarities[r].name,rank:r,hands:maos,stats,values,element:null,weight:peso,
     stackLimit:1,enchantSlots:Math.min(3,r),sellGold:preco/2|0,autoSell:false,premium:false,setId:s.id,dropSource:null,price:preco,kit:true,caca:peito.caca}
    reforca(i);entries.push(i);por.set(id,i);s.pieces.push(id);novas.add(id)
   }
  })
 }
 // Geral: do nível 1 ao 55, sem ser de chefe. De classe: as peças dos conjuntos de classe (`caca`).
 const geral=i=>!!i?.slot&&!!i.kit&&!i.caca&&!i.echoOf&&!i.premium&&!deChefe(i)
 return {G,entradas,geral,deChefe,nova:id=>novas.has(String(id||'').split('~')[0])}
})();
