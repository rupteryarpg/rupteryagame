// De onde sai cada item: a mesma conta do servidor (premiar, dungeon_bau, joia_sorteio e pet_sorteio, em servidor/*.sql), usada pela wiki.
// servidor/teste/fontes.cjs compara com o sorteio de verdade. Entra em armory.js, depois de `permissions` e `raw`.
//  de(item, nível do herói) → [{t, id|z|d, ch}] da maior chance para a menor; `ate`: a peça não cai no nível dele, e as chances são desse nível. t: mob, mapa, bau, baus, eco, ecos, chefes, elite, abates, fusao, quest, loja
//  solta(monstro, nível)    → o que ele dá. lugares(monstro) → onde ele vive.
const RPFontes=(()=>{
 // Chefes de sala usam a tabela completa. A hunt e a DG compartilham a tabela por abate.
 const RAR=[.5,.28,.13,.06,.025,.005],epico=(SAQUE.epicoHunt??.125)/100;
 const pesos=/* @json camadas.json */null
 const RAR_HUNT=[pesos.comum,pesos.incomum,1-pesos.comum-pesos.incomum-epico,epico,0,0];
 const POR_ABATE=RPPetsDados.C.elite.map(x=>pesos.base*Math.min(pesos.tetoElite,x)),DE_CHEFE=.2,SELOS=['selo-comum','selo-incomum','selo-raro','selo-arcano'],GRAUS=['Branco','Azul','Vermelho','Premier'];
 const nv=i=>i.level||i.minLevel||1,geral=i=>!!(i.kit&&i.slot&&!retired.has(i.slot)&&!i.source&&!i.premium&&!i.echoOf);
 const mt=()=>rupteryaRPG.monsterTypes;
 const catalogo=/* @json saque-mapas.json */null,mesas=new Map();
 // Num limite de nível: a chance de cada peça quando o monstro solta equipamento. Sai a mais rara que houver até a raridade sorteada,
 // de preferência a até 30 níveis do limite.
 const nomes=catalogo.ids.split(' '),listas=new Map()
 function lista(origem){
  if(!listas.has(origem)){
   const l=RAR.map(()=>[])
   for(const ref of catalogo.refs[origem]?.match(/../g)||[]){
    const i=book.get(nomes[parseInt(ref,36)])
    if(i&&geral(i))l[rankOf(i)].push(i)
   }
   listas.set(origem,l)
  }
  return listas.get(origem)
 }
 function mesa(L,D,origem){
  const k=origem+'|'+L+'|'+D;if(mesas.has(k))return mesas.get(k);
  const por=lista(origem).map((items,r)=>{
   const t=items.filter(i=>nv(i)<=L);
   const perto=t.filter(i=>nv(i)>=L-30);
   if(perto.length||r<3)return perto.length?perto:t;
   const maior=Math.max(...t.map(nv));return t.filter(i=>nv(i)===maior)
  });
  const out=new Map();D.forEach((q,cap)=>{let r=cap;while(r>=0&&!por[r].length)r--;if(q&&r>=0)for(const i of por[r])out.set(i.id,(out.get(i.id)||0)+q/por[r].length)});
  mesas.set(k,out);return out
 }
 let mapa=null;
 function mundo(){
  if(mapa)return mapa;
  const onde=new Map(),poe=(id,l)=>{if(!onde.has(id))onde.set(id,[]);onde.get(id).push(l)};
  const hunts=Frontier.special.filter(z=>z.level&&!z.room&&!window.RPDungeon?.zona(z.id)&&z.spawns?.length).sort((a,b)=>parseInt(a.level)-parseInt(b.level));
  for(const z of hunts)for(const id of new Set(z.spawns.map(a=>a[1])))poe(id,{t:'hunt',z});
  const dungeons=Object.values(window.RPDungeon?.G.mapas||{});
  // Na dungeon conta o andar mais fundo em que o bicho aparece: é onde ele dá mais.
  for(const d of dungeons){d.especies.forEach((l,n)=>{for(const id of l){const o=onde.get(id)?.find(o=>o.d===d);if(o)Object.assign(o,{andar:n,grau:Math.min(3,n+1)});else poe(id,{t:'dungeon',d,andar:n,grau:Math.min(3,n+1)})}});poe(d.premier,{t:'dungeon',d,andar:3,grau:4})}
  const chefes=Salas.chefes;for(const id of chefes)poe(id,{t:'sala',id});
  // O T-Rex Rubro, dono dos Primitivos e do espólio dele: chefe da Ruptura Ativa, paga como chefe de sala.
  const rupturas=[...new Set([RPPrimitivos.G.chefe,...entries.filter(i=>i.fenda!=null).map(i=>i.source.slice(6))])];for(const id of rupturas)poe(id,{t:'ruptura',id});
  return mapa={onde,hunts,dungeons,chefes,rupturas}
 }
 const lugares=id=>mundo().onde.get(id)||[],deSala=id=>['sala','ruptura'].includes(lugares(id)[0]?.t),soDungeon=id=>{const l=lugares(id);return l.length>0&&l.every(o=>o.t==='dungeon')};
 // Chance por abate de uma peça comum do jogo cair do monstro `id`, para um herói de nível `hl`.
 function peca(id,i,hl,z){
  const L=lugares(id),lv=mt()[id]?.level||1;if(!L.length)return 0;
  if(deSala(id))return DE_CHEFE*(mesa(hl,RAR,id).get(i.id)||0);
  if(L.some(o=>o.t==='hunt'))return Math.max(0,...L.filter(o=>o.t==='hunt'&&(!z||o.z===z)).map(o=>POR_ABATE[0]*(mesa(Math.min(hl+3,Math.max(1,lv+3)),RAR_HUNT,o.z.key).get(i.id)||0)));
  // Só de dungeon: todos vêm no nível do herói mais alto (aqui, este), na parte de cada andar (dungeon.json → niveis), e a entrada só abre no
  // nível mínimo. `grau` é o da queda: a chance de cada andar é a mesma em toda raridade de dungeon (servidor/dungeon-raridade.sql).
  const G=window.RPDungeon.G,g=Math.max(...L.map(o=>o.grau)),a=g===4?4:Math.max(...L.map(o=>o.andar));hl=Math.max(G.nivelMin,hl);
  return POR_ABATE[g]*(mesa(Math.min(hl+3,Math.round(hl*G.niveis[a]/100)+15),RAR_HUNT,catalogo.maps[id]).get(i.id)||0)
 }
 // Jóias: a cor depende da região do mapa (na caçada sem região, qualquer cor; no baú, a de `bau`); as universais entram nos dois primeiros tamanhos.
 const grupoJoia=(chave,tier,bau)=>{const C=RPJoias.C;return [...(C.regioes[C.areas[chave]||bau&&C.bau[chave]]||(bau?[]:Object.keys(C.cores))),...(tier<=C.universalAte?C.universal:[])]};
 function joiaNoMapa(z,i){
  const C=RPJoias.C,{tier,tipo}=i.joia,g=grupoJoia(z.key,tier);
  if(!C.chancePor100[tier-1]||!g.includes(tipo)||!z.spawns.some(a=>(mt()[a[1]]?.level||0)>=C.nivelMin))return 0;
  return C.chancePor100[tier-1]/100*g.filter(x=>x===tipo).length/g.length
 }
 // Baú do Premier (bau-premier.json, servidor/bau-premier.sql): cada sorteio dá uma peça de qualquer classe (`peca`, por raridade) ou um material
 // (`outros`), e mais uma joia; cada raridade de baú repete tudo `sorteios` vezes, sem dar a mesma peça ou joia de novo.
 const BAU=/* @json bau-premier.json */null,RAR_BAU=BAU.peca.map(x=>x/100);
 // `q` é a chance do grupo num sorteio (uma raridade de peça, um tamanho de joia) e `n`, quantas coisas há nele: em `v` sorteios o grupo sai k vezes e
 // cada coisa dele fica com min(k, n) ÷ n.
 function emSorteios(q,n,v){let s=0,c=1;for(let k=0;k<=v;k++){s+=c*q**k*(1-q)**(v-k)*Math.min(k,n);c=c*(v-k)/(k+1)}return s/n}
 // A chance em cada baú (`graus`) e a de um baú qualquer (`ch`), que já pesa quanto cada raridade de dungeon aparece (dungeon.json → raridades).
 const noGrau=f=>{const graus=BAU.graus.map((g,k)=>f(g.sorteios,k)),R=window.RPDungeon.G.raridades;return {ch:graus.reduce((a,x,k)=>a+x*R[k]/100,0),graus}};
 const doGrau=(o,k)=>o.item[Math.min(k,o.item.length-1)];
 function noBau(d,i,hl){
  const G=window.RPDungeon.G,lv=hl=Math.max(G.nivelMin,hl);
  if(geral(i)){const M=mesa(Math.min(hl+3,lv+15),RAR_BAU,'bau_'+d.tema),um=M.get(i.id);if(!um)return null;let n=0;for(const id of M.keys())if(rankOf(book.get(id))===rankOf(i))n++;return noGrau(v=>emSorteios(um*n,n,v))}
  if(i.joia&&lv>=35){const {tier,tipo}=i.joia,z=mundo().hunts.find(z=>window.RPDungeon.G.mapas[z.id]===d);if(tier>3||!z)return null;const g=grupoJoia(z.key,tier===3?9:1,true);return g.includes(tipo)?noGrau(v=>emSorteios([.75,.21,.04][tier-1],g.length,v)):null}
  if(BAU.outros.some(o=>o.item.includes(i.id)))return noGrau((v,k)=>1-(1-BAU.outros.reduce((a,o)=>a+(doGrau(o,k)===i.id?o.chance:0),0)/100)**v);
  return i.id==='ferro-ritual'&&lv<35?{ch:1}:null
 }
 // Bolsa: a loja vai até a azul (pedido do dono, 24/12/2026); a épica e a lendária só caem.
 const vende=i=>i.id==='ferro-ritual'||isBag(i)&&!i.premium&&rankOf(i)<=2||!!i.slot&&!isBag(i)&&!i.source&&!i.caca&&!i.premium&&!i.echoOf&&(i.level||1)<=LOJA_ATE;
 // Nível em que o herói passa a ganhar esta peça dos monstros.
 const nivelHeroi=i=>Math.max(1,nv(i)-3);
 function de(i,hl=p?.level||1,ch=p?.id){
  const l=[],M=mundo(),poe=(t,q,x)=>{if(q>0)l.push({t,ch:Math.min(1,q),...x})},poeBau=(d,h)=>{const b=noBau(d,i,h);if(b)poe('bau',b.ch,{d,graus:b.graus})};
  if(i.pet)for(const [onde,um] of RPPetsDados.LISTA[i.pet]?.quedas||[]){
   const z=M.hunts.find(z=>z.key===onde);if(z)poe('mapa',1/um,{z});else if(onde==='eco')poe('ecos',1/um);else if(onde==='bau'){const b=noGrau(v=>Math.min(1,(i.pet==='fenix'?1:v)/um));poe('baus',b.ch,{graus:b.graus})}else poe('mob',1/um,{id:onde})}
  else if(i.slot&&retired.has(i.slot));// brinco, capa, cinto e pulseira não caem mais
  else if(i.source?.startsWith('fenda:'))poe('mob',i.chance,{id:i.source.slice(6)});
  else if(i.source?.startsWith('w_')||i.source&&M.rupturas.includes(i.source))poe('mob',+i.chance,{id:i.source});
  else if(i.source?.startsWith('eco-'))poe('eco',+i.chance,{id:'w_'+i.source.slice(4)});
  else if(geral(i)){
   const min=nivelHeroi(i),em=h=>{
    for(const [id,locais] of M.onde){
     const zonas=locais.filter(o=>o.t==='hunt');
     if(zonas.length>1)for(const {z} of zonas)poe('mob',peca(id,i,h,z),{id,z});
     else poe('mob',peca(id,i,h),{id})
    }
    for(const d of M.dungeons)poeBau(d,h)};
   em(Math.max(hl,min));
   // As salas exigem o nível da peça, sem os três níveis de tolerância da hunt.
   if(!l.length&&hl<nv(i))em(nv(i));
   // Consulta anterior para peças que já saíram da faixa do herói.
   for(let h=hl-1;!l.length&&h>=min;h--){em(h);if(l.length)l.ate=h}
  }else if(i.joia){
   for(const z of M.hunts)poe('mapa',joiaNoMapa(z,i),{z,elite:i.joia.tier===3});
   for(const d of M.dungeons)poeBau(d,hl);
   if(i.joia.tier>1)l.push({t:'fusao'})
  }
  for(const [id,lista] of Object.entries(ESPOLIO))if(M.onde.has(id))for(const [item,q] of lista)if(item===i.id)poe('mob',q,{id});
  const g=SELOS.indexOf(i.id);
  if(!i.slot&&!i.joia&&!i.pet)for(const d of M.dungeons)poeBau(d,hl);
  if(i.id==='ferro-ritual')l.push({t:'abates',n:5});
  else if(i.id==='aco-estelar')poe('elite',.4);
  else if(i.id===RPDefesas.C.pedra.id){poe('guarda',RPDefesas.C.pedra.queda[1]/100,{elite:true});poe('guarda',RPDefesas.C.pedra.queda[0]/100)}
  else if(g>=0)poe('elite',.15,{grau:g+1});
  else if(i.id==='selo-lendario'){poe('chefes',.3);poe('ecos',.1)}
  else if(i.id==='nucleo-de-ruptura'){poe('chefes',1);poe('ecos',.2)}
  const lv=o=>o.t==='mob'?mt()[o.id]?.level||0:0,perto=o=>Math.abs(lv(o)-hl);
  const fim=o=>o.t==='bau'?2:o.t==='chefes'&&geral(i)?1:0;l.sort((a,b)=>fim(a)-fim(b)||(b.ch||0)-(a.ch||0)||perto(a)-perto(b));
  for(const id of RPPremios.onde(i.baseId||i.id))l.push({t:'quest',id});
  if(RPPetsDados.LISTA[i.pet]?.missao)l.push({t:'quest',id:RPPetsDados.LISTA[i.pet].missao});
  if(vende(i))l.push({t:'loja',id:'w_blacksmith',preco:i.price});
  else if(i.group==='Consumíveis')l.push({t:'loja',id:'w_alchemist',preco:i.price||5});
  return l
 }
 // O que um monstro dá: espólio dele, peças de chefe e do Eco, jóias e pets dos mapas onde vive e o equipamento para `ch`.
 function solta(id,hl=p?.level||1,ch=p?.id){
  const L=lugares(id),it=x=>book.get(x),r={espolio:(ESPOLIO[id]||[]).map(([x,q])=>[it(x),Math.min(1,q)]).filter(([i])=>i),chefe:[],eco:[],mapa:[],equip:[]};
  const sala=deSala(id),soma=new Map(),junta=(i,q)=>{if(i&&q>0)soma.set(i,Math.max(soma.get(i)||0,q))};
  if(sala)for(const i of entries)if(!retired.has(i.slot)){if(i.source===id||i.source==="fenda:"+id)r.chefe.push([i,+i.chance]);else if(i.source==='eco-'+id.slice(2))r.eco.push([i,+i.chance])}
  for(const i of entries){
   if(i.joia){for(const o of L)if(o.t==='hunt'&&(mt()[id]?.level||0)>=RPJoias.C.nivelMin&&i.joia.tier<3)junta(i,joiaNoMapa(o.z,i))}
   else if(i.pet)for(const [onde,um] of RPPetsDados.LISTA[i.pet]?.quedas||[])if(onde===id||L.some(o=>o.t==='hunt'&&o.z.key===onde))junta(i,1/um)
  }
  r.mapa=[...soma];
  if(sala){r.mapa.push([it('nucleo-de-ruptura'),1],[it('selo-lendario'),.3])}
  for(const i of entries)if(geral(i)&&!retired.has(i.slot)&&(!ch||permissions(i).includes(ch))){const q=peca(id,i,hl);if(q>0)r.equip.push([i,q])}
  for(const k in r)r[k].sort((a,b)=>b[1]-a[1]);
  r.equip.sort((a,b)=>rankOf(b[0])-rankOf(a[0])||nv(b[0])-nv(a[0]));
  return r
 }
 // Tudo o que monstro comum e Elite podem soltar numa hunt, para um herói do nível `hl`, sem o que sempre entra na mochila: Lendário, Mítico, pet, peça de
 // chefe e de Eco, poção. É a lista do filtro da caçada (filtro-caca.js); o servidor tem a mesma regra em filtro_pode (servidor/filtro-de-itens.sql).
 const podeFicar=i=>!!i&&i.kit&&!i.source&&!i.echoOf&&!i.premium&&!i.pet&&rankOf(i)<=3&&i.group!=='Consumíveis'&&(!i.slot||geral(i));
 const deElite=['aco-estelar',...SELOS];
 function naHunt(z,hl=p?.level||1){
  const r=new Set(['ferro-ritual',...deElite]),ids=[...new Set(z.spawns.map(a=>a[1]))],lv=id=>mt()[id]?.level||1;
  if(ids.some(id=>lv(id)>=RPDefesas.C.pedra.nivel))r.add(RPDefesas.C.pedra.id);
  for(const id of ids){for(const [x] of ESPOLIO[id]||[])r.add(x);for(let g=0;g<5;g++)for(const [x,q] of mesa(Math.min(hl+3,Math.max(1,lv(id)+3+3*g)),RAR_HUNT,z.key))if(q>0)r.add(x)}
  for(const i of entries)if(i.joia&&joiaNoMapa(z,i)>0)r.add(i.id);
  return new Set([...r].filter(x=>podeFicar(book.get(x))))
 }
 // Em todas as hunts e dungeons, em qualquer nível.
 function nasHunts(){
  const M=mundo(),r=new Set(['ferro-ritual',...deElite,RPDefesas.C.pedra.id]);for(const id of M.onde.keys())if(!deSala(id))for(const [x] of ESPOLIO[id]||[])r.add(x);
  for(const i of entries)if(geral(i)||i.joia&&M.hunts.some(z=>joiaNoMapa(z,i)>0))r.add(i.id);
  return new Set([...r].filter(x=>podeFicar(book.get(x))))
 }
 // Faixa de nível dos monstros que soltam a peça.
 const faixa=l=>{const n=l.filter(o=>o.t==='mob'&&!soDungeon(o.id)).map(o=>mt()[o.id]?.level||0);return n.length?[Math.min(...n),Math.max(...n)]:null};
 return {de,solta,naHunt,nasHunts,podeFicar,lugares,deSala,soDungeon,mundo,mesa,peca,faixa,geral,vende,nivelHeroi,GRAUS}
})();
