// Os 30 pets da lista de 29/12/2026 na tela: a ficha do jogo cresce o mesmo que a do servidor, e cada passiva que só existe aqui faz a conta que promete.
// Uso: node servidor/teste/pets-trinta-tela.cjs
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),{novos}=require('../gerar-pets.cjs'),P='rp_pixel_private.'
const perto=(a,b,t,m)=>assert(Math.abs(a-b)<=t,m+': '+a+' e não '+b)
;(async()=>{const j=await iniciar({}),q=j.pagina;q.setDefaultTimeout(25000)
 try{
  await j.entrar(q,'glad','Trinta')
  await j.banco.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$1::jsonb),rev=rev+1`,[JSON.stringify({level:100,pets:{tem:[...novos,'lobo'],ativo:null}})])
  for(let i=0;i<60&&!await q.evaluate(()=>p.pets?.tem?.length>30);i++)await q.waitForTimeout(250)
  assert.equal(await q.evaluate(()=>p.level),100)
  const base=(await j.banco.sql(`select ${P}fazer_ficha(data->'characters'->'glad','glad') f from ${P}world_accounts limit 1`).catch(()=>[{}]))[0].f
  // 1. Ficha: o que o pet soma na tela é o que soma no servidor.
  const tela=await q.evaluate(ids=>{const antes=p.pets,tira=()=>{const s=rupteryaRPG.prever(rupteryaRPG.equipment());return {atk:s.atk,def:s.def,hp:s.hp,rate:s.rate,capacity:s.capacity||0,penetra:s.penetra||0,elite:s.elite||0,firmeza:s.firmeza||0,habilidade:s.habilidade||0,critdano:s.critdano||0,roubo:s.rouboItens||0,fogo:s.elements?.fire||0,resist:{...s.resist},maxhp:p.maxhp}},o={}
   for(const id of [null,...ids]){p.pets={...antes,ativo:id};o[id]=tira();o[id].cap=Armory.capacity(p.equipment||{})}p.pets=antes;return o},novos)
  const z=tela[null],um=(k,c)=>tela[k][c]-z[c]
  for(const [k,c,n] of [['escorpiao','penetra',3],['ossos','elite',4],['gargula','firmeza',5],['livro','habilidade',3],['mamute','critdano',6],['urubu','roubo',1],['salamandra','fogo',3]])perto(um(k,c),n,1e-9,k)
  perto(tela.foca.hp,Math.round(z.hp*1.03),0,'foca');perto(tela.caranguejo.def,Math.round(z.def*1.05),0,'caranguejo');perto(tela.macaco.rate,z.rate/1.02,1e-6,'macaco');perto(tela.burrico.cap-z.cap,5,0,'burrico')
  for(const e of ['magic','fire','ice','holy','dark','nature','poison'])perto((tela.arara.resist[e]||0)-(z.resist[e]||0),3,1e-9,'arara '+e)
  for(const k of novos)assert.equal(tela[k].atk,z.atk,k+' mexeu no ataque')
  if(base){assert.equal(+base.hp,z.hp,'vida sem pet');const s=(await j.banco.sql(`select k,${P}pet_ficha($1::jsonb,jsonb_build_object('level',100,'pets',jsonb_build_object('tem',jsonb_build_array(k),'ativo',k))) f from unnest($2::text[]) k`,[JSON.stringify(base),novos]))
   for(const {k,f} of s){assert.equal(+f.hp,tela[k].hp,k+' vida');perto(+f.def-+base.def,um(k,'def'),1,k+' defesa');for(const c of ['penetra','elite','firmeza','habilidade','critdano','roubo'])perto((+f[c]||0)-(+base[c]||0),um(k,c),1e-6,k+' '+c)}}
  // 2. As contas que só a tela faz.
  const r=await q.evaluate(()=>{const antes=p.pets,com=id=>{p.pets={...antes,ativo:id};update(0)},o={},m=(range,hp=100)=>({cfg:{range},hp,maxhp:100,x:p.x,y:p.y}),R=RPPets
   const prot=(id,mm,vida=1)=>{com(id);const h=p.hp;p.hp=p.maxhp*vida;const v=R.protege(1000,mm);p.hp=h;return v}
   o.nada=prot(null,m(1));o.lobo=prot('lobo',m(1));o.ourico=[prot('ourico',m(1)),prot('ourico',m(2)),prot('ourico',m(5))];o.fantasma=[prot('fantasma',m(1)),prot('fantasma',m(5))];o.tatu=[prot('tatu',m(1),.34),prot('tatu',m(1),.36)]
   com('jacare');o.jacare=[R.golpe(m(1,24)),R.golpe(m(1,25)),R.golpe(m(1,100))];com(null);o.semJacare=R.golpe(m(1,10))
   com('alien');o.chao=R.chao();com('sapo');o.males=R.males();com('castor');o.pocao=R.pocao();com('cavalomarinho');o.custo=R.custo();const caro=custoMana('q',20);com(null);o.mana=[custoMana('q',20),caro];o.vazio=[R.chao(),R.males(),R.pocao(),R.custo(),R.espacos(),R.volta(3)];com('pombo');o.volta=[R.volta(3),R.volta(1)]
   const w=worldTime;p.batalhaEm=w-2.1;o.livre=rpEmBatalha();com(null);o.preso=rpEmBatalha();p.batalhaEm=null
   // recarga: o que falta encolhe uma vez só
   com('escaravelho');p.cd.q=w-1;update(0);p.cd.q=worldTime+20;update(0);const a=p.cd.q-worldTime;update(0);o.cd=[a,p.cd.q-worldTime];p.cd.a=worldTime+1;update(0);o.cdA=p.cd.a-worldTime;com(null);p.cd.e=worldTime+20;update(0);o.cdSem=p.cd.e-worldTime;com('escaravelho');update(0);o.cdTroca=p.cd.e-worldTime;p.cd.q=p.cd.e=p.cd.a=0
   // vida por habilidade usada e por segundo
   com('abelha');p.hp=Math.round(p.maxhp*.5);let h=p.hp;dispatchEvent(new CustomEvent('rp-habilidade',{detail:'q'}));o.uso=(p.hp-h)/p.maxhp*100;h=p.hp;dispatchEvent(new CustomEvent('rp-habilidade',{detail:'a'}));o.usoA=p.hp-h
   com('broto');p.mp=Math.round(p.maxmp*.3);h=p.mp;R.abateu(m(1,0));o.broto=(p.mp-h)/p.maxmp*100
   p.hp=p.maxhp;p.mp=p.maxmp;com(null);p.pets=antes;return o})
  assert.equal(r.nada,1000);assert.deepEqual(r.ourico,[950,950,1000]);assert.deepEqual(r.fantasma,[1000,950]);assert.deepEqual(r.tatu,[900,1000]);assert.deepEqual(r.jacare,[1.06,1,1]);assert.equal(r.semJacare,1)
  perto(r.chao,.7,1e-9,'alien');perto(r.males,.8,1e-9,'sapo');perto(r.pocao,1.08,1e-9,'castor');perto(r.custo,.95,1e-9,'cavalo-marinho');assert.equal(r.mana[1],Math.round(r.mana[0]*.95));assert.deepEqual(r.vazio,[1,1,1,1,0,3]);assert.deepEqual(r.volta,[2,1])
  assert.equal(r.livre,0);assert.equal(r.preso,1);perto(r.cd[0],19.4,.05,'escaravelho');perto(r.cd[1],r.cd[0],.05,'encolheu duas vezes');perto(r.cdA,1,.05,'ataque comum');perto(r.cdSem,20,.05,'sem pet');perto(r.cdTroca,20,.05,'trocou de pet no meio');perto(r.uso,1,.6,'abelha');assert.equal(r.usoA,0);perto(r.broto,1,1,'broto')
  // 3. A janela e o item de cada um.
  const cartao=await q.evaluate(ids=>ids.map(id=>{const it=Armory.book.get('pet-'+id);return {id,nome:it?.name,linhas:RPPetsDados.linhas(id).map(l=>l.slice(1).join(' ')),origem:RPPetsDados.origem(id)}}),novos)
  for(const c of cartao){assert(c.nome,c.id+' sem item');assert(c.linhas.length>=1,c.id+' sem texto');assert(!/undefined|NaN/.test(c.linhas.join()+c.origem),c.id)}
  if(process.env.LISTA)for(const c of cartao)console.log(c.nome+' · '+c.linhas.join(' | ')+' · '+c.origem)
  assert.deepEqual(j.erros||[],[])
  console.log('30 pets na tela OK · fichas iguais às do servidor, contas, recarga, curas e cartões');await j.fim?.();process.exit()
 }catch(e){console.log('FALHOU',e.stack||e);process.exit(1)}
})()
