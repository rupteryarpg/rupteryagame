// Imune leva zero na tela: nenhum monstro perde vida, nem o golpe vai ao servidor, quando ele é todo de um tipo a que o monstro é imune.
// Uso: node servidor/teste/imune-tela.cjs   (WebKit também)
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
;(async()=>{const j=await iniciar({}),q=j.pagina;q.setDefaultTimeout(25000)
 try{
  await j.entrar(q,'viking','Imune')
  const r=await q.evaluate(()=>{const R=rupteryaRPG,T=R.monsterTypes,o={pares:0,vaza:[],parte:[]}
   for(const [id,t] of Object.entries(T))for(const [k,v] of Object.entries(t.resist||{}))if(v>=100){o.pares++;const d=R.calculateDamage({[k]:1e7},t,100,90,60);if(d.total!==0)o.vaza.push(id+' '+k);const m=R.calculateDamage({[k]:1e7,true_:0,arcano:0},t,100,0,0);if(m.total)o.vaza.push(id+' misto '+k)}
   const g=T.cs_guarda,a=R.calculateDamage({slash:5000,fire:300},g,100,0,0).total,b=R.calculateDamage({fire:300},g,100,0,0).total;o.parte=[a,b];return o})
  assert(r.pares>40,'pares '+r.pares);assert.deepEqual(r.vaza,[]);assert(r.parte[0]>0);assert.equal(r.parte[0],r.parte[1],'a parte imune entrou no golpe misto')
  // o golpe inteiro, pelo caminho do jogo
  const g=await q.evaluate(()=>{const cfg={...MOB_TYPES.cs_guarda,hp:5000,front:false},m={id:'cs_guarda',cfg,x:p.x+20,y:p.y,hp:5000,maxhp:5000,uid:'t',dead:false},s=rupteryaRPG.stats(),f=floaters.length,fora=Frontier.sheltered;Frontier.sheltered=()=>false;for(let i=0;i<40;i++)damageMob(m,baseDamage()*5);Frontier.sheltered=fora;return {tipo:s.kind,outros:Object.keys({...s.elements,...s.bonus}).filter(k=>!RPCombate.fisico(k)),hp:m.hp,diz:floaters.slice(f).map(x=>x.text).slice(0,2),passa:RPAfinidade.passa('cs_guarda')}})
  assert(['slash','blunt','pierce','physical'].includes(g.tipo));assert.deepEqual(g.outros,[]);assert.equal(g.hp,5000);assert.deepEqual(g.diz,['Imune','Imune']);assert.equal(g.passa,0)
  if(process.env.EQ){console.log(JSON.stringify(await q.evaluate(eq=>{const J={};for(const [k,v] of Object.entries(eq))J[k]=v;return {itens:Object.fromEntries(Object.entries(J).map(([k,v])=>[k,(({elements,bonus,magic,atk,passiva})=>({elements,bonus,atk}))(rupteryaRPG.items[v]||{})]))}},JSON.parse(process.env.EQ))))}
  console.log('Imune leva zero na tela: '+r.pares+' pares de monstro e tipo, golpe misto e 40 golpes seguidos num Guarda do Cais');await j.fim?.();process.exit()
 }catch(e){console.log('FALHOU',e.stack||e);process.exit(1)}
})()
