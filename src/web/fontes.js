// De onde sai cada item: a mesma conta do servidor (premiar, dungeon_bau, joia_sorteio e pet_sorteio, em servidor/*.sql), usada pela wiki.
// servidor/teste/fontes.cjs compara com o sorteio de verdade. Entra em armory.js, depois de `permissions` e `raw`.
//  de(item, nível do herói) → [{t, id|z|d, ch}] da maior chance para a menor. t: mob, mapa, bau, baus, eco, ecos, chefes, elite, abates, fusao, quest, loja
//  solta(monstro, nível)    → o que ele dá. lugares(monstro) → onde ele vive.
const RPFontes=(()=>{
 const RAR=[.5,.28,.13,.06,.025,.005],RAR_DUNGEON=[0,.56,.26,.12,.05,.01],RAR_BAU=[0,0,.5,.32,.15,.03]; // Comum a Mítico
 const POR_ABATE=[.08,.12,.16,.2,.24],DE_CHEFE=.2,SELOS=['selo-comum','selo-incomum','selo-raro','selo-arcano'],GRAUS=['Branco','Azul','Vermelho','Premier'];
 const nv=i=>i.level||i.minLevel||1,geral=i=>!!(i.kit&&i.slot&&!i.source&&!i.premium&&!i.echoOf);
 const mt=()=>rupteryaRPG.monsterTypes;
 let todas=null;const mesas=new Map();
 // Num limite de nível: a chance de cada peça quando o monstro solta equipamento. Sai a mais rara que houver até a raridade sorteada,
 // de preferência a até 30 níveis do limite.
 function mesa(L,D=RAR,heroi=''){
  const k=L+'|'+D[2]+'|'+heroi;if(mesas.has(k))return mesas.get(k);
  todas||=entries.filter(geral);
  const por=D.map((_,r)=>{const t=todas.filter(i=>rankOf(i)===r&&nv(i)<=L&&(!heroi||i.slot!=='bag'&&permissions(i).includes(heroi))),perto=t.filter(i=>nv(i)>=L-30);return perto.length?perto:t});
  const out=new Map();D.forEach((q,cap)=>{let r=cap;while(r>=0&&!por[r].length)r--;if(q&&r>=0)for(const i of por[r])out.set(i.id,(out.get(i.id)||0)+q/por[r].length)});
  mesas.set(k,out);return out
 }
 let mapa=null;
 function mundo(){
  if(mapa)return mapa;
  const onde=new Map(),poe=(id,l)=>{if(!onde.has(id))onde.set(id,[]);onde.get(id).push(l)};
  const hunts=Frontier.special.filter(z=>z.level&&!z.room&&z.spawns?.length).sort((a,b)=>parseInt(a.level)-parseInt(b.level));
  for(const z of hunts)for(const id of new Set(z.spawns.map(a=>a[1])))poe(id,{t:'hunt',z});
  const dungeons=Object.values(window.RPDungeon?.G.mapas||{}).sort((a,b)=>a.nivel-b.nivel);
  for(const d of dungeons){d.especies.forEach((l,n)=>{for(const id of l)if(!onde.get(id)?.some(o=>o.d===d))poe(id,{t:'dungeon',d,grau:n+1})});poe(d.premier,{t:'dungeon',d,grau:4})}
  const chefes=Object.keys(window.RPEcosDados||{});for(const id of chefes)poe(id,{t:'sala',id});
  return mapa={onde,hunts,dungeons,chefes}
 }
 const lugares=id=>mundo().onde.get(id)||[];
 // Chance por abate de uma peça comum do jogo cair do monstro `id`, para um herói de nível `hl`.
 function peca(id,i,hl){
  const L=lugares(id),lv=mt()[id]?.level||1;if(!L.length)return 0;
  if(L[0].t==='sala')return DE_CHEFE*(mesa(hl).get(i.id)||0);
  if(L.some(o=>o.t==='hunt'))return POR_ABATE[0]*(mesa(Math.min(hl+3,Math.max(1,lv+3))).get(i.id)||0);
  const g=Math.max(...L.map(o=>o.grau));return POR_ABATE[g]*1.5*(mesa(Math.min(hl+3,lv+3+3*g),RAR_DUNGEON).get(i.id)||0)
 }
 // Jóias: a cor depende da região do mapa; as universais entram nos dois primeiros tamanhos.
 const grupoJoia=(chave,tier)=>{const C=RPJoias.C;return [...(C.regioes[C.areas[chave]]||[]),...(tier<=C.universalAte?C.universal:[])]};
 function joiaNoMapa(z,i){
  const C=RPJoias.C,{tier,tipo}=i.joia,g=grupoJoia(z.key,tier);
  if(!C.chancePor100[tier-1]||!g.includes(tipo)||!z.spawns.some(a=>(mt()[a[1]]?.level||0)>=C.nivelMin))return 0;
  return C.chancePor100[tier-1]/100*g.filter(x=>x===tipo).length/g.length
 }
 const heroiDe=(i,ch)=>{const a=permissions(i);return a.includes(ch)?ch:a[0]};
 function noBau(d,i,hl,ch){
  const lv=mt()[d.premier]?.level||1;
  if(geral(i))return mesa(Math.min(hl+3,lv+15),RAR_BAU,heroiDe(i,ch)).get(i.id)||0;
  if(i.joia&&lv>=35){const {tier,tipo}=i.joia,z=mundo().hunts.find(z=>window.RPDungeon.G.mapas[z.id]===d);if(tier>3||!z)return 0;const g=tier===3?grupoJoia(z.key,9):grupoJoia(z.key,1);return [.75,.21,.04][tier-1]*g.filter(x=>x===tipo).length/(g.length||1)}
  return i.id==='ferro-ritual'&&lv<35?1:0
 }
 // Bolsa: a loja vai até a azul (pedido do dono, 24/12/2026); a épica e a lendária só caem.
 const vende=i=>i.id==='ferro-ritual'||isBag(i)&&!i.premium&&rankOf(i)<=2||!!i.slot&&!isBag(i)&&!i.source&&!i.caca&&!i.premium&&!i.echoOf&&(i.level||1)<=LOJA_ATE;
 // Nível em que o herói passa a ganhar esta peça dos monstros.
 const nivelHeroi=i=>Math.max(1,nv(i)-3);
 function de(i,hl=p?.level||1,ch=p?.id){
  const l=[],M=mundo(),poe=(t,q,x)=>{if(q>0)l.push({t,ch:Math.min(1,q),...x})};
  if(i.pet)for(const [onde,um] of RPPetsDados.LISTA[i.pet]?.quedas||[]){
   const z=M.hunts.find(z=>z.key===onde);if(z)poe('mapa',1/um,{z});else if(onde==='eco')poe('ecos',1/um);else if(onde==='bau')poe('baus',1/um);else poe('mob',1/um,{id:onde})}
  else if(i.source?.startsWith('w_'))poe('mob',+i.chance,{id:i.source});
  else if(i.source?.startsWith('eco-'))poe('eco',+i.chance,{id:'w_'+i.source.slice(4)});
  else if(geral(i)){
   const h=Math.max(hl,nivelHeroi(i));
   for(const id of M.onde.keys())if(lugares(id)[0].t!=='sala')poe('mob',peca(id,i,h),{id});
   if(M.chefes[0])poe('chefes',peca(M.chefes[0],i,h)); // a mesma chance em todas as salas

   for(const d of M.dungeons)poe('bau',noBau(d,i,h,ch),{d})
  }else if(i.joia){
   for(const z of M.hunts)poe('mapa',joiaNoMapa(z,i),{z,elite:i.joia.tier===3});
   for(const d of M.dungeons)poe('bau',noBau(d,i,hl,ch),{d});
   if(i.joia.tier>1)l.push({t:'fusao'})
  }
  for(const [id,lista] of Object.entries(ESPOLIO))if(M.onde.has(id))for(const [item,q] of lista)if(item===i.id)poe('mob',q,{id});
  const g=SELOS.indexOf(i.id);
  if(i.id==='ferro-ritual'){l.push({t:'abates',n:5});for(const d of M.dungeons)poe('bau',noBau(d,i,hl,ch),{d})}
  else if(i.id==='aco-estelar')poe('elite',.4);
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
  const L=lugares(id),it=x=>book.get(x),r={espolio:(ESPOLIO[id]||[]).map(([x,q])=>[it(x),q]).filter(([i])=>i),chefe:[],eco:[],mapa:[],equip:[]};
  const sala=L[0]?.t==='sala',soma=new Map(),junta=(i,q)=>{if(i&&q>0)soma.set(i,Math.max(soma.get(i)||0,q))};
  if(sala)for(const i of entries){if(i.source===id)r.chefe.push([i,+i.chance]);else if(i.source==='eco-'+id.slice(2))r.eco.push([i,+i.chance])}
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
 // Faixa de nível dos monstros que soltam a peça.
 const faixa=l=>{const n=l.filter(o=>o.t==='mob').map(o=>mt()[o.id]?.level||0);return n.length?[Math.min(...n),Math.max(...n)]:null};
 return {de,solta,lugares,mundo,mesa,peca,faixa,geral,vende,nivelHeroi,GRAUS}
})();
