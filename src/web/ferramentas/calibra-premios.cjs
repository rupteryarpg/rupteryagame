// Calibra os prêmios das quests: o que um herói costuma ter em cada nível, sem quest, e o que muda com o prêmio dela.
// Joga a sorte das quedas 60 vezes com a conta do próprio jogo (Armory.fontes.mesa), somada ao que a loja vende, veste o melhor de cada espaço e compara
// com os monstros das próximas hunts: quantos golpes aguenta e quanto da vida perde por monstro. Vale para as oito classes jogáveis.
// Uso: node ferramentas/calibra-premios.cjs [--json saida.json]     Fora do Chromium: RP_CARGA=<módulo que devolve {J(código)}> node ...
// "ganho" compara com quem já fez as quests de antes; "sem nenhuma", com quem não fez quest alguma.
// Mude `forca` (ou `stats`) em premios.json, monte o jogo de novo e rode até a coluna "ganho" ficar na faixa de ALVO.
'use strict'
const fs=require('node:fs')
// O prêmio tem de dar segurança de verdade: arma mata pelo menos 5% mais rápido; set e jóias aguentam de 20% a 115% mais golpes. O alto da faixa é do
// nível 40, onde Viking e Anão não têm armadura de hunt entre o 10 e o 53. O corpo da peça fica abaixo da lendária de chefe do mesmo nível.
const ALVO={golpes:[20,115],mata:5}
function medir(){
 const F=Armory.fontes,G=RPPremios.G.quests,ATIVOS=['glad','viking','dwarf','monk','arch','mage','pyro','clerig'],SEM_CHEFE=[.5,.28,.13,.09,0,0],VEZES=60
 let semente=7;const sorte=()=>{semente=semente*1664525+1013904223>>>0;return semente/4294967296}
 const B=Armory.book,mt=rupteryaRPG.monsterTypes,hunts=Frontier.special.filter(z=>z.spawns?.length&&!z.room&&z.level),bichos=[...new Set(hunts.flatMap(z=>z.spawns.map(a=>a[1])))].filter(id=>mt[id]&&MOB_TYPES[id]).map(id=>({id,...MOB_TYPES[id],ficha:mt[id],n:mt[id].level||1})).sort((a,b)=>a.n-b.n)
 const perto=l=>bichos.reduce((a,b)=>Math.abs(b.n-l)<Math.abs(a.n-l)?b:a),precisa=l=>50*l*l-150*l+200,fis=k=>['slash','pierce','blunt','physical'].includes(k)
 const todas=[...B.values()].filter(i=>i.kit&&i.slot&&!i.baseId&&!i.id.includes('~')&&!i.premium&&!i.echoOf&&!Armory.retired?.has?.(i.slot)&&i.slot!=='bag')
 const nota=i=>i.slot==='weapon'?(i.stats.atk||0)+Object.values(i.stats.bonus||{}).reduce((a,b)=>a+b,0):(i.stats.def||0)+(i.stats.mdef||0)*.6+(i.stats.hp||0)/9+(i.stats.atk||0)*3+(i.stats.crit||0)+(i.stats.cura||0)/8
 // melhor peça de cada espaço; arma de duas mãos só se ganhar da de uma mão com a secundária
 const veste=l=>{const m={};for(const i of l.slice().sort((a,b)=>nota(b)-nota(a))){if(i.slot==='weapon'){m[i.hands===2?'w2':'w1']??=i}else if(i.slot==='ring'){if(!m.ring)m.ring=i;else if(!m.ring2&&i!==m.ring)m.ring2=i}else m[i.slot]??=i}
  if(m.w2&&nota(m.w2)>(m.w1?nota(m.w1):0)*1.35){m.weapon=m.w2;delete m.offhand}else m.weapon=m.w1||m.w2;delete m.w1;delete m.w2;return Object.fromEntries(Object.entries(m).filter(([,i])=>i).map(([k,i])=>[k,i.id]))}
 const med=l=>l.slice().sort((a,b)=>a-b)[l.length>>1],saida=[]
 ATIVOS.forEach(ch=>{selectClass(classes.findIndex(c=>c.id===ch));const minhas=todas.filter(i=>(i.allowed||i.classes||[]).includes(ch)),esp=new Map(),antes=[];let l=1,abates=0
  for(const [q,x] of Object.entries(G)){const L=x.nivel
   for(;l<L;l++){const b=perto(l),k=precisa(l)/b.xp;abates+=k;for(const [id,c] of F.mesa(Math.min(l+3,b.n+3),SEM_CHEFE))esp.set(id,(esp.get(id)||0)+k*.08*c)}
   if(!x.itens)continue
   const premio=RPPremios.de(q,ch).filter(o=>x.itens[o.id]).map(o=>B.get(o.id)),loja=minhas.filter(i=>F.vende(i)&&i.level<=L)
   // As próximas hunts: do nível da quest até 12 acima.
   const alvos=bichos.filter(b=>b.n>=L-2&&b.n<=L+12),nada=[],sem=[],com=[]
   for(let v=0;v<VEZES;v++){const tenho=[...loja,...minhas.filter(i=>i.level<=L&&!i.source&&sorte()<1-Math.exp(-(esp.get(i.id)||0)))]
    for(const [grupo,lista] of [[nada,tenho],[sem,[...tenho,...antes]],[com,[...tenho,...antes,...premio]]]){const eq=veste(lista),s=rupteryaRPG.prever(eq,L),r=alvos.map(b=>{const mix=b.ficha.ataque||{[b.ficha.kind]:100},g=rupteryaRPG.calculateDamage(Object.fromEntries(Object.entries(mix).map(([k,pc])=>[k,b.dmg*1.1*pc/100])),s).total
      const parte={[s.kind]:s.atk};for(const [k,n] of Object.entries(s.bonus||{}))parte[k]=(parte[k]||0)+n;const meu=rupteryaRPG.calculateDamage(parte,{def:b.ficha.def,mdef:b.ficha.mdef,resist:b.ficha.resist||{}}).total;return {golpes:s.hp/g,bate:Math.ceil(b.hp*1.25/meu)}})
     grupo.push({eq,hp:s.hp,def:Math.round(s.def),mdef:Math.round(s.mdef),atk:Math.round(s.atk),golpes:r.reduce((a,x)=>a+x.golpes,0)/r.length,pior:Math.min(...r.map(x=>x.golpes)),bate:r.reduce((a,x)=>a+x.bate,0)/r.length,novas:premio.filter(i=>Object.values(eq).includes(i.id)).length})}}
   antes.push(...premio);const c=k=>[med(sem.map(x=>x[k])),med(com.map(x=>x[k]))],[g0,g1]=c('golpes'),[b0,b1]=c('bate')
   saida.push({ch,q,L,abates:Math.round(abates),hp:c('hp'),def:c('def'),mdef:c('mdef'),golpes:[+g0.toFixed(1),+g1.toFixed(1)],pior:c('pior').map(v=>+v.toFixed(1)),bate:[+b0.toFixed(1),+b1.toFixed(1)],ganho:Math.round((g1/g0-1)*100),total:Math.round((g1/med(nada.map(x=>x.golpes))-1)*100),mata:Math.round((b0/b1-1)*100),usa:med(com.map(x=>x.novas))+'/'+premio.length,veste:(k=>[sem[k].eq,com[k].eq])(sem.map((x,k)=>[x.golpes,k]).sort((a,b)=>a[0]-b[0])[VEZES>>1][1])})
  }})
 return saida
}
async function carga(){
 if(process.env.RP_CARGA)return require(process.env.RP_CARGA)()
 const {iniciar}=require('../servidor/teste/jogo.cjs'),j=await iniciar({}),p=j.pagina;await j.entrar(p,'glad');return {J:c=>p.evaluate('(()=>{'+c+'})()'),fecha:()=>j.fechar()}
}
if(require.main===module)(async()=>{const j=await carga(),r=await j.J('return ('+medir+')()'),i=process.argv.indexOf('--json');await j.fecha?.();if(i>0)fs.writeFileSync(process.argv[i+1],JSON.stringify(r,null,1))
 const P=(v,n)=>String(v).padStart(n);console.log('quest nv classe  abates |  vida sem→com  | def  | golpes que aguenta | ganho | sem nenhuma | golpes para matar | mais rápido | peças usadas')
 for(const x of r)console.log(x.q,P(x.L,2),x.ch.padEnd(7),P(x.abates,5),'|',P(x.hp[0],5)+' → '+P(x.hp[1],5),'|',P(x.def.join('→'),7),'|',P(x.golpes.join(' → '),13),'(pior '+x.pior.join('→')+')','|',P('+'+x.ganho+'%',5),(x.q==='q010'?x.mata>=ALVO.mata:x.ganho>=ALVO.golpes[0]&&x.ganho<=ALVO.golpes[1])?' ':'!','|',P('+'+x.total+'%',5),'|',P(x.bate.join(' → '),12),'|',P('+'+x.mata+'%',5),'|',x.usa)
 process.exit()})().catch(e=>{console.error(e);process.exit(1)})
module.exports={medir,ALVO}
