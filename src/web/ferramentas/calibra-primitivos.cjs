// Mede os itens Primitivos: cada herói com as melhores peças Míticas do jogo e, depois, com a Primitiva dele no lugar da arma ou da mão secundária.
// Mostra o Poder, o dano médio por segundo (crítico, sangramento, penetração, velocidade e metade do dano em habilidades) e quantos golpes aguenta,
// contra um chefe e contra os monstros do nível. Uso: node ferramentas/calibra-primitivos.cjs          node ferramentas/calibra-primitivos.cjs ritmo → quanto tempo leva para cair um
// Fora do Chromium: RP_CARGA=<módulo que devolve {J(código)}>
'use strict'
// Faixa pedida ("bem fortes"): arma ou orbe bate de 25% a 45% mais que a Mítica; o escudo aguenta de 25% a 45% mais e ainda bate um pouco mais.
const ALVO={dano:[25,45],aguenta:[25,45]}
function medir(){
 const B=Armory.book,mt=rupteryaRPG.monsterTypes,HEROIS=['glad','viking','dwarf','monk','arch','mage','pyro','clerig'],G=RPPrimitivos.G,saida=[]
 const pecas=[...B.values()].filter(i=>i.kit&&i.slot&&!i.baseId&&!i.id.includes('~')&&!i.premium&&!i.echoOf&&!Armory.retired?.has?.(i.slot)&&i.slot!=='bag'&&!RPPrimitivos.tem(i.id)&&(i.level||1)<=75)
 const chefe={def:210,mdef:170,resist:{}},bichos=Object.entries(mt).filter(([id,m])=>m.level>=120&&m.level<=180&&MOB_TYPES[id]&&!MOB_TYPES[id].boss).map(([id,m])=>m)
 const mede=(eq,L)=>{const s=rupteryaRPG.prever(eq,L),parte={[s.kind]:s.atk*(RPCombate.fisico(s.kind)?1:1+(s.magico||0)/100)};for(const [k,v] of Object.entries(s.elements||{}))parte[k]=(parte[k]||0)+s.atk*v/100;for(const [k,v] of Object.entries(s.bonus||{}))parte[k]=(parte[k]||0)+v
  if(RPCombate.fisico(s.kind)&&s.fisico)parte[s.kind]*=1+s.fisico/100
  const bate=al=>rupteryaRPG.calculateDamage(parte,al,100,s.pen,s.penetra).total*(1+Math.min(100,s.crit||0)/100*(.5+(s.critdano||0)/100))*(1+(s.sangra||0)/100)*(1+(s.haste||0)/100)*(1+.5*(s.habilidade||0)/100)
  const leva=al=>rupteryaRPG.calculateDamage(Object.fromEntries(Object.entries(al.ataque||{[al.kind||'slash']:100}).map(([k,v])=>[k,(al.atk||al.level*2.2)*v/100])),s,75).total*(1-Math.min(50,s.bloqueio||0)/200)*(1-Math.min(30,s.esquiva||0)/100)
  const m=f=>bichos.reduce((a,b)=>a+f(b),0)/bichos.length
  return {poder:Armory.poderDe({...s,elementos:s.elements,roubo:s.rouboItens||0,resist:{},resist_itens:s.resistItens||0,poder:s.star?.power||1}),chefe:bate(chefe),dano:m(bate),golpes:s.hp/m(leva),chefeGolpes:s.hp/(m(leva)*(1-Math.min(50,s.firmeza||0)/100)),hp:s.hp,atk:s.atk,def:s.def,mdef:s.mdef}}
 for(const ch of HEROIS){
  selectClass(classes.findIndex(c=>c.id===ch));const meu=Object.entries(G.itens).find(([,i])=>i.classes.includes(ch)),id=meu[0],minhas=pecas.filter(i=>(i.allowed||i.classes||[]).includes(ch))
  for(const L of [80,150,200]){
   const eq={};for(const k of ['helmet','chest','legs','hands','boots','neck','ring'])for(const i of minhas.filter(i=>i.slot===k)){const de=eq[k]?mede(eq,L).poder:0;if(!eq[k]||mede({...eq,[k]:i.id},L).poder>de)eq[k]=i.id}
   for(const i of minhas.filter(i=>i.slot==='ring'&&i.id!==eq.ring))if(!eq.ring2||mede({...eq,ring2:i.id},L).poder>mede(eq,L).poder)eq.ring2=i.id
   // arma e mão secundária: a melhor dupla pelo dano no chefe vezes o que aguenta
   const nota=e=>{const r=mede(e,L);return r.chefe*Math.sqrt(r.golpes)},armas=minhas.filter(i=>i.slot==='weapon'&&i.rank>=4),maos=minhas.filter(i=>i.slot==='offhand'&&i.rank>=3);let top=null
   const duplas=(as,ms)=>{let b=null;for(const a of as)for(const m of [null,...ms]){if(m&&a.hands===2&&m.hands!==-1)continue;const e={...eq,weapon:a.id,...(m?{offhand:m.id}:{})},n=nota(e);if(!b||n>b.n)b={n,e}}return b.e}
   const antes=duplas(armas,maos),P=B.get(id),depois=P.slot==='weapon'?duplas([P],maos):duplas(armas,[P]);const a=mede(antes,L),d=mede(depois,L),q=k=>Math.round((d[k]/a[k]-1)*100)
   saida.push({ch,id,L,arma:antes.weapon,mao:antes.offhand,maoDepois:depois.offhand,poder:[a.poder,d.poder,q('poder')],chefe:q('chefe'),dano:q('dano'),golpes:q('golpes'),noChefe:q('chefeGolpes'),hp:[a.hp,d.hp],atk:[Math.round(a.atk),Math.round(d.atk)],def:[Math.round(a.def),Math.round(d.def)]})
  }}
 return saida
}
async function carga(){
 if(process.env.RP_CARGA)return require(process.env.RP_CARGA)()
 const {iniciar}=require('../servidor/teste/jogo.cjs'),j=await iniciar({}),p=j.pagina;await j.entrar(p,'glad');return {J:c=>p.evaluate('(()=>{'+c+'})()'),fecha:()=>j.fechar()}
}
// Quanto tempo leva para cair um Primitivo, no ritmo de hoje: aberturas por dia e o lugar do T-Rex no rodízio (rupturas.json), chance de cada peça (primitivos.json).
function ritmo(){
 const R=require('../rupturas.json'),G=require('../primitivos.json'),mundos=R.rodizio||['dino'],rex=mundos.filter(k=>k==='dino').length/mundos.length,porDia=(R.cada?1440/R.cada:R.horarios.length)*rex,n=Object.keys(G.itens).length,q=1-(1-G.chance)**n
 const dias=g=>1/(porDia*(1-(1-q)**g)),ouro=Object.values(G.espolio).reduce((a,e)=>a+e.chance*e.venda,0)
 return {porDia,chance:q,dias:Object.fromEntries([1,5,10].map(g=>[g,Math.round(dias(g))])),doMeuHeroi:Math.round(1/(porDia*G.chance)),ouro:Math.round(ouro)}
}
if(process.argv[2]==='ritmo'){const r=ritmo();console.log(`T-Rex: ${(1/r.porDia).toFixed(1)} dias entre um e outro · Primitivo por vitória: ${(r.chance*100).toFixed(2)}% · em média, um a cada ${r.dias[1]} dias para quem vai em todos, ${r.dias[5]} dias num grupo de 5 e ${r.dias[10]} dias num grupo de 10 · o do próprio herói: ${r.doMeuHeroi} dias · ouro do espólio por vitória: ${r.ouro}`);process.exit()}
if(require.main===module)(async()=>{const j=await carga(),r=await j.J('return ('+medir+')()');await j.fecha?.();const s=v=>(v>=0?'+':'')+v+'%'
 for(const x of r)console.log(String(x.L).padStart(3),x.ch.padEnd(7),x.id.padEnd(24),'Poder',x.poder[0],'→',x.poder[1],s(x.poder[2]).padStart(5),'| dano no chefe',s(x.chefe).padStart(5),'· nos bichos',s(x.dano).padStart(5),'| aguenta',s(x.golpes).padStart(5),'· do chefe',s(x.noChefe).padStart(5),'| antes',x.arma,'+',x.mao||'-','· depois +',x.maoDepois||'-')
 process.exit()})().catch(e=>{console.error(e);process.exit(1)})
module.exports={medir,ritmo,ALVO}
