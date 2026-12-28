// O ajuste de 27/12/2026 na tela: golpe de monstro bem abaixo do herói, imunidade que o servidor pode trocar, Runa do Trovão no farm e o quadro da passiva.
// Uso: node servidor/teste/ajuste-tela.cjs   (WebKit também)
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),K=require('../../calibragem.json'),PA=require('../../passivas.json')
;(async()=>{const j=await iniciar({}),q=j.pagina;q.setDefaultTimeout(25000)
 try{
  await j.entrar(q,'viking','Ajuste')
  const r=await q.evaluate(()=>{const R=RPCalibragem,c=R.config(),o={conf:[c.imunidade,c.nivel.folgaAbaixo]},cfg={...MOB_TYPES.pd_pera},m={id:'pd_pera',cfg};let ant=99;o.desce=true;for(let h=1;h<=220;h++){const v=R.pesa(h,60);if(v>ant+1e-9)o.desce=false;ant=v}
   o.p=[60,70,85,110,150,190,220].map(h=>Math.round(R.pesa(h,60)*100));p.level=199;o.hunt=Math.round(R.apanha(m)*100);o.chefe=R.apanha({id:'pd_pera',cfg:{...cfg,boss:true}});o.sala=R.apanha({id:'pd_pera',cfg:{...cfg,room:true}})
   // o golpe de verdade, com a mesma ficha: 199 contra 60
   p.immune=0;const bate=()=>{p.hp=p.maxhp;const h=p.hp;damagePlayer(400,m);return h-p.hp},fora=Frontier.sheltered;Frontier.sheltered=()=>false;bate();const a=bate();R.receber({...c,nivel:{...c.nivel,abaixo:null}});const b=bate();R.receber(c);Frontier.sheltered=fora;o.golpe=[a,b]
   const t=rupteryaRPG.monsterTypes,ve=()=>[t.cs_guarda.resist.slash,t.cs_guarda.resist.holy,t.fs_golem.resist.fire,t.fs_golem.resist.blunt,t.pd_pera.resist.poison];o.imune=ve();R.receber({...c,imunidade:40});o.resiste=ve();o.passa=RPAfinidade.passa('cs_guarda');R.receber(c);o.volta=ve();R.receber(null);o.sem=ve();R.receber(c);RPAfinidade.novo()
   const el=document.createElement('div');R.aviso(Frontier.special.find(z=>z.key==='pomar'),el);o.aviso=el.textContent;p.level=60;R.aviso(Frontier.special.find(z=>z.key==='pomar'),el);o.igual=el.textContent;return o})
  assert.deepEqual(r.conf,[K.imunidade,K.nivel.folgaAbaixo]);assert(r.desce,'a curva só pode descer');assert.deepEqual(r.p,[100,100,80,50,30,22,20]);assert.deepEqual([r.hunt,r.chefe,r.sala],[20,1,1]);assert(r.golpe[0]>0&&Math.abs(r.golpe[0]/r.golpe[1]-.2)<.03,'golpe '+r.golpe)
  assert.deepEqual(r.imune,[100,-50,100,-50,100]);assert.deepEqual(r.resiste,[40,-50,40,-50,100]);assert(r.passa>.3&&r.passa<=1,'com a armadura física, passa '+r.passa);assert.deepEqual(r.volta,r.imune);assert.deepEqual(r.sem,r.imune)
  assert(/muito abaixo do seu nível: o golpe do mais forte daqui vale \d+%/.test(r.aviso),r.aviso);assert(!/abaixo/.test(r.igual),r.igual)
  // a passiva cheia e a soma param no teto
  const s=await q.evaluate(()=>{const C=RPPassivas.C,o={};for(const [k,g] of Object.entries(C.sets))o[k]=[g.v[0],g.v.at(-1)];return {o,teto:C.teto,chefe:Math.max(...Object.entries(C.chefes).filter(([k])=>!/^rex/.test(k)).map(([,g])=>g.v.at(-1)))}});for(const [k,[a,b]] of Object.entries(s.o))assert(a===5&&b<=15,k);assert.deepEqual([s.teto,s.chefe],[15,10]);assert.equal(PA.teto,15)
  console.log('Ajuste na tela: golpe de monstro fraco pesa menos, imunidade segue o servidor, aviso na Casa de Caça e passiva até 15%');await j.fim?.();process.exit()
 }catch(e){console.log('FALHOU',e.stack||e);process.exit(1)}
})()
