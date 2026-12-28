// Defesa física ou mágica (pedido do dono, 28/12/2026). Incluído em armory.js depois da força dos itens, com a tabela defesas.json, que explica cada número.
//  1. Peça de defesa tem uma defesa só. O catálogo diz a de fábrica; na queda ela pode vir trocada (d:'f' ou 'm') ou, com sorte, com as duas (d:'a').
//  2. A Pedra da Guarda (g:1) põe a que falta, mais fraca do que a de uma peça que já caiu com as duas.
//  3. Monstro tem armadura física ou mágica: forte numa, fraca na outra.
//  4. Poder físico e poder mágico: o ataque é de um dos dois, pelo papel da classe. O Monge tem um pouco de mágico, que só sai com o R aceso.
// O servidor faz as mesmas contas: servidor/gerar-defesas.cjs → servidor/defesas.sql.
const RPDefesas=window.RPDefesas=(()=>{
 const C=/* @json defesas.json */null,MAGOS=['mage','pyro','clerig'],pc=(v,p)=>Math.round(v*p/100);
 // Uma defesa só, no catálogo. Vale para a peça de fábrica e para o Eco desperto.
 function unica(s,i){
  const d=s?.def||0,m=s?.mdef||0;if(!(d>0&&m>0))return s;
  const {def,mdef,...r}=s,v=Math.round(Math.max(d,m)+Math.min(d,m)*(i?.allowed?.length===1?C.item.somaClasse:C.item.soma)/100);return {...r,[d>=m?'def':'mdef']:v}
 }
 const valores=(i,st)=>i.values?{...i.values,...(i.values.protection!=null||st.def?{protection:st.def||0}:{}),...(i.values.resist!=null||st.mdef?{resist:st.mdef||0}:{})}:i.values;
 function aplicar(entries){
  for(const i of entries){
   if(i.slot&&i.stats){const s=unica(i.stats,i);if(s!==i.stats){i.stats=s;i.values=valores(i,s)}}
   if(i.desperto){const s=unica(i.desperto,i);if(s!==i.desperto){i.desperto=s;if(i.valoresDesperto)i.valoresDesperto=valores({values:i.valoresDesperto},s)}}
  }
 }
 const defende=i=>!!i?.slot&&((i.stats?.def||0)>0)!==((i.stats?.mdef||0)>0); // tem uma defesa só: pode receber a pedra
 const tipo=(i,j)=>j?.d||((i?.stats?.def||0)>0?'f':(i?.stats?.mdef||0)>0?'m':''); // 'f', 'm', 'a' (as duas) ou nada
 // A peça como ela caiu: troca, soma a segunda defesa ou a da pedra. `st` é o de catálogo, com uma defesa só.
 function daPeca(st,j){
  const d=st.def||0,m=st.mdef||0,v=d+m;if(!(v>0)||d>0&&m>0||!j||!j.d&&!j.g)return st;
  const {def,mdef,...r}=st,fab=d>0?'f':'m',t=j.d||fab,p=t==='a'?fab:t,o=t==='a'?pc(v,C.item.outra):j.g?Math.max(1,pc(v,C.pedra.outra)):0,L=p==='f'?[v,o]:[o,v];
  return {...r,...(L[0]?{def:L[0]}:{}),...(L[1]?{mdef:L[1]}:{})}
 }
 // A pedra entra na lista de itens como os outros materiais; o desenho é próprio (arte/itens/pedra-guarda.py).
 function entradas(entries){
  const m=entries.find(i=>i.id==='aco-estelar');
  entries.push({...m,id:C.pedra.id,name:'Pedra da Guarda',rarity:'Raro',rank:2,sellGold:400,arte:PEDRA_GUARDA,
   descricao:'No Ferreiro, põe na armadura a defesa que falta: mágica na peça física, física na peça mágica · cai de monstros do nível '+C.pedra.nivel+' em diante'})
 }
 const custo=i=>C.pedra.ouro[0]+C.pedra.ouro[1]*(i?.level||1);
 // ─── monstros ───
 const FIS=new Set(C.fisica),MAG=new Set(C.magica),armadura=id=>FIS.has(id)?'f':MAG.has(id)?'m':'';
 function doMonstro(id,def,mdef,chefe){
  const a=armadura(id);if(!a)return {def,mdef};const [f,r]=chefe?C.monstro.chefe:[C.monstro.forte,C.monstro.fraca];
  return a==='f'?{def:pc(def,f),mdef:pc(mdef,r)}:{def:pc(def,r),mdef:pc(mdef,f)}
 }
 function monstros(T,M){for(const [id,t] of Object.entries(T))if(M[id]&&!t.armadura&&armadura(id)){Object.assign(t,doMonstro(id,t.def,t.mdef,M[id].boss),{armadura:armadura(id)})}}
 const NOME={f:'Armadura física',m:'Armadura mágica'},DICA={f:'Segura golpe físico. Magia passa quase inteira.',m:'Segura magia. Golpe físico passa quase inteiro.'};
 // ─── poder ───
 const magico=id=>MAGOS.includes(id),chi=nivel=>Math.floor(C.monge.base+C.monge.porNivel*Math.max(0,nivel-1));
 // De quem a peça aumenta o poder: 'f', 'm' ou '' (serve aos dois: vale o poder de quem veste).
 const poderDaPeca=i=>{const q=i?.allowed||[];if(!q.length)return '';const m=q.some(magico),f=q.some(c=>!magico(c));return m&&f?'':m?'m':'f'};
 const nomePoder=i=>({f:'Poder físico',m:'Poder mágico','':'Poder de ataque'})[poderDaPeca(i)];
 const poderDe=id=>magico(id)?'Poder mágico':'Poder físico';
 return {C,poderDe,unica,aplicar,entradas,defende,tipo,daPeca,custo,armadura,doMonstro,monstros,NOME,DICA,magico,chi,poderDaPeca,nomePoder}
})();
