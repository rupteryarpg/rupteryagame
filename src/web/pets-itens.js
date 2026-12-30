// Pets como itens (incluído em armory.js). A tabela é pets.json, a mesma do servidor (cat_config 'pets', servidor/pets.sql):
// raridade, efeitos (ef), onde cai e a chance (quedas: [lugar, 1 em N]). Pet de quest tem `missao` e não cai nem se vende. Pet só da loja tem `loja` e também não cai. Pet não pede nível desde 25/12/2026: pegou, já pode adotar (`nivel` 1; um pet pode ter o seu). O pet cai na mochila como item pet-<id>; adotar, chamar e
// guardar são operações do servidor, e o resultado chega em p.pets = {tem, ativo}. O companheiro na tela fica em pets.js.
const RPPetsDados=window.RPPetsDados=(()=>{
 const C=/* @json pets.json */null,LISTA=C.pets;
 const ONDE={esgotos:'Galerias do Esgoto',bosque:'Bosque de Sylvaren',olimpo:'Altheon',templo:'Ruínas de Cnossos',atrio:'Átrio do Sol',estige:'Nerethis',ceu:'Jardins do Éter',harpias:'Campos das Harpias',muralhas:'Muralhas de Kharveth',coroa:'Coroa da Aurora',hades:'Vorgath',hades2:'Profundezas de Vorgath',plague:'Plague',
  legacy:'Morvane',cais:'Cais dos Afogados',fundicao:'Fundição do Silêncio',pomar:'Pomar de Dentes',salinas:'Salinas de Vidro',mosteiro:'Mosteiro das Traças',caravana:'Caravana Sem Sol',geleira:'Geleira dos Sinos Mudos',piche:'Fornalhas de Piche',teatro:'Teatro dos Substitutos',jardimossos:'Jardim de Ossos',estacao:'Estação do Último Trem',barragem:'Barragem de Basalto',enxame:'Enxame da Lua Oca',mangueolhos:'Mangue dos Cem Olhos',arquivo:'Arquivo de Carne',recife:'Recife Suspenso',invertida:'Catedral Invertida',poco:'Poço do Meio-Dia',ossario:'Ossário das Horas',bazar:'Bazar do Fim do Mundo',
  w_gryphon:'Sala do Grifo Real',w_rider:'Sala do Cavaleiro sem Cabeça',w_minotaur:'Sala do Minotauro',w_medusa:'Sala da Medusa',w_dragon:'Sala do Dragão',w_demon:'Sala do Senhor do Abismo',d_rex:'T-Rex Rubro, na Ruptura Ativa',bau:'Baú do Premier, nas dungeons',eco:'Ecos'};
 // A XP pertence ao personagem e à espécie, separada da lista de adoções.
 const cfg=/* @json evolucao-pets.json */null
 const limite=n=>6*n*(n-1),nv=x=>Math.min(20,Math.floor((1+Math.sqrt(1+2*x/3))/2))
 const porNivel=new Map()
 function bonus(id,x=window.RPPets?.xp?.(id)||0){
  const l=nv(x),key=id+':'+l
  if(porNivel.has(key))return porNivel.get(key)
  const e={...LISTA[id].ef}
  for(const [k,m] of Object.entries(cfg.trilhas[id])){
   const [a,b,c]=Array.isArray(m)?m:[m/2,m*.75,m]
   const v=l<=10?a+(b-a)*(l-1)/9:b+(c-b)*(l-10)/10
   e[k]=['cofre','espacos'].includes(k)?Math.round(v):Math.round(v*1000)/1000
  }
  porNivel.set(key,e);return e
 }
 const n=v=>String(v).replace('.',','),mil=v=>v.toLocaleString('pt-BR');
 // Uma linha por efeito: [ícone, valor, texto].
 function linhas(id){
  const e=bonus(id),L=[];
  if(e.ressuscita)L.push(['hp',n(e.ressuscita)+'%','da vida de volta ao morrer para um monstro, a cada '+e.espera_ressuscita/60+' min']);
  if(e.verdadeiro)L.push(['atk','+'+n(e.verdadeiro)+'%','do ataque em dano verdadeiro, que ignora defesa e resistência']);
  if(e.sangra)L.push(['atk',n(e.sangra)+'%','de chance de qualquer ataque fazer o monstro sangrar, com dano verdadeiro']);
  if(e.dano)L.push(['atk','+'+n(e.dano)+'%','de dano']);
  if(e.adapta)L.push(['atk','+'+n(e.adapta)+'%','de dano físico ou mágico, conforme o herói']);
  if(e.crit)L.push(['crit','+'+n(e.crit)+'%','de chance de crítico']);
  if(e.corta)L.push(['def','−'+n(e.corta)+'%','no próximo golpe de monstro, a cada '+e.espera_corta+' s']);
  if(e.reducao)L.push(['def','−'+n(e.reducao)+'%','de dano recebido de monstros']);
  if(e.escudo)L.push(['def',n(e.escudo)+'%','da vida em escudo, a cada '+e.espera_escudo+' s']);
  if(e.esquiva)L.push(['move',n(e.esquiva)+'%','de chance de esquivar do golpe de um monstro']);
  if(e.cura)L.push(['cura','+'+n(e.cura)+'%','da vida ao derrotar um monstro, uma vez a cada '+e.espera+' s']);
  if(e.vida)L.push(['cura','+'+n(e.vida),'de vida por segundo']);
  if(e.mana)L.push(['mp','+'+n(e.mana),'de mana por segundo']);
  if(e.move)L.push(['move','+'+n(e.move)+'%','de movimento']);
  if(e.ouro)L.push(['ouro','+'+n(e.ouro)+'%','de ouro dos monstros']);
  if(e.drop)L.push(['capacity','+'+n(e.drop)+'%','na chance de cair item']);
  if(e.xp)L.push(['nivel','+'+n(e.xp)+'%','de XP']);
  // Os da lista de 29/12/2026.
  if(e.fraca)L.push(['atk','+'+n(e.fraca)+'%','de dano em monstro com menos de '+e.abaixo+'% da vida']);
  if(e.penetra)L.push(['atk',n(e.penetra)+'%','da defesa do monstro é ignorada']);
  if(e.fogo)L.push(['atk','+'+n(e.fogo)+'%','de dano de fogo']);
  if(e.ritmo)L.push(['atk','+'+n(e.ritmo)+'%','de velocidade de ataque']);
  if(e.elite)L.push(['atk','+'+n(e.elite)+'%','de dano em Elite, Eco e chefe']);
  if(e.habilidade)L.push(['atk','+'+n(e.habilidade)+'%','no dano das habilidades']);
  if(e.critdano)L.push(['crit','+'+n(e.critdano)+'%','no dano do crítico']);
  if(e.recarga)L.push(['atk','−'+n(e.recarga)+'%','no tempo de recarga das habilidades']);
  if(e.perto)L.push(['def','−'+n(e.perto)+'%','no golpe de monstro que luta de perto']);
  if(e.longe)L.push(['def','−'+n(e.longe)+'%','no golpe de monstro que ataca de longe']);
  if(e.defesa)L.push(['def','+'+n(e.defesa)+'%','de defesa física']);
  if(e.aperto)L.push(['def','−'+n(e.aperto)+'%','de dano de monstros quando você está com menos de '+e.aperto_em+'% da vida']);
  if(e.firmeza)L.push(['def','−'+n(e.firmeza)+'%','de dano de Elite e chefe']);
  if(e.resist)L.push(['def','+'+n(e.resist)+'%','de resistência a todos os elementos']);
  if(e.males)L.push(['def','−'+n(e.males)+'%','na chance de pegar veneno, sangramento e quebra de armadura']);
  if(e.chao)L.push(['def','−'+n(e.chao)+'%','de dano de poça e de chão em chamas']);
  if(e.hpmax)L.push(['hp','+'+n(e.hpmax)+'%','de vida máxima']);
  if(e.regen)L.push(['cura','+'+n(e.regen)+'%','da vida por segundo, até lutando']);
  if(e.calmo)L.push(['cura','+'+n(e.calmo)+'%','da vida por segundo, depois de '+e.espera_calmo+' s fora de luta']);
  if(e.roubo)L.push(['cura',n(e.roubo)+'%','do dano vira vida']);
  if(e.uso)L.push(['cura','+'+n(e.uso)+'%','da vida a cada habilidade usada']);
  if(e.pocao)L.push(['cura','+'+n(e.pocao)+'%','na cura das poções de vida']);
  if(e.custo)L.push(['mp','−'+n(e.custo)+'%','no custo de mana das habilidades']);
  if(e.manaabate)L.push(['mp','+'+n(e.manaabate)+'%','da mana ao derrotar um monstro']);
  if(e.espolio)L.push(['ouro','+'+n(e.espolio)+'%','no preço do espólio que você vende']);
  if(e.cofre)L.push(['ouro','O ouro de '+e.cofre,'monstros a mais, a cada '+e.cada+' derrotados']);
  if(e.espacos)L.push(['capacity','+'+n(e.espacos),'espaços na mochila']);
  if(e.xpparty)L.push(['nivel','+'+n(e.xpparty)+'%','de XP caçando em party']);
  if(e.morte)L.push(['nivel','−'+n(e.morte)+'%','da XP perdida ao morrer']);
  if(e.voltar)L.push(['move',n(e.voltar)+' s','sem levar golpe já liberam a volta para a cidade, em vez de 3 s']);
  return L
 }
 const texto=id=>linhas(id).map(l=>l[1]+' '+l[2]).join(' · ');
 const nivel=id=>LISTA[id].nivel||C.nivel,origem=id=>LISTA[id].missao?'Prêmio de quest':LISTA[id].loja?'Só na loja':'Cai em: '+quedas(id).join(' ou ');
 const quedas=id=>LISTA[id].quedas.map(([o,um])=>ONDE[o]+' · '+(Number.isInteger(um)?'1 em '+mil(um):n(Math.round(100000/um)/1000)+'% de chance'));
 function entradas(entries,rarities,classes){
  for(const [id,L] of Object.entries(LISTA))entries.push({id:'pet-'+id,name:L.item||L.nome,group:'Pets',subtype:'Pet',slot:null,classes:classes.slice(),allowed:classes.slice(),
   minLevel:nivel(id),level:nivel(id),rarity:rarities[L.rank].name,rank:L.rank,hands:0,stats:{},values:{},element:null,weight:1,stackLimit:100,enchantSlots:0,
   sellGold:L.missao?0:C.venda[L.rank],autoSell:false,premium:false,setId:null,dropSource:null,price:0,kit:true,pet:id,descricao:origem(id)})
 }
 return {C,LISTA,cfg,nv,limite,bonus,ONDE,linhas,texto,quedas,nivel,origem,entradas}
})();
