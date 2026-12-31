// A hunt em party na tela, com dois jogos abertos: a vida e o golpe de cada monstro são os do servidor (calibragem.json), sobem quando os dois lutam juntos,
// voltam quando um para, e o monstro ferido guarda a mesma fração da vida. Também o aviso da Casa de Caça. node servidor/teste/hunts-party-tela.cjs
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),C=require('../../calibragem.json'),P='rp_pixel_private.',GRAU=[1,1.6,2.2,3.4,5.5],GOLPE=[1,1.2,1.45,1.85,2.6]
;(async()=>{const j=await iniciar({}),sql=j.banco.sql,ate=(q,f,a,ms=20000)=>q.waitForFunction(f,a,{timeout:ms,polling:100})
 try{
  const q=[j.pagina,await j.aba(1)];await j.entrar(q[0],'glad','Heroi A');await j.entrar(q[1],'monk','Heroi B')
  for(const k of [0,1]){const h=['glad','monk'][k];await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'level'],'35'),rev=rev+1 where user_id=$1`,[j.contas[k].id,h]);await q[k].evaluate(()=>document.querySelector('#rp-logout').click());await q[k].waitForSelector('body[data-cover]');await j.entrar(q[k],h);await ate(q[k],()=>p.level===35)}
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const k of [0,1])await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,j.contas[k].id]);for(const x of q)await ate(x,()=>RPWorld.party()&&RPWorld.grupo().length===1)
  // Casa de Caça: o herói 35 no Átrio (32 a 48) não passa de 5 níveis em quase tudo; em Nerethis (até 58) o golpe rende menos.
  const aviso=async i=>q[0].evaluate(i=>{Frontier.showGuide(i);const e=document.querySelector('#ol-calibragem');return e.hidden?'':[...e.children].map(x=>x.textContent).join('|')},i)
  let t=await aviso(4);assert(t.includes('+80% de vida')&&t.includes('+25% de dano')&&t.includes('seu golpe vale'),t);t=await aviso(12);assert(t.includes('Caçando em dupla')&&t.includes('110% da XP e 80% do ouro')&&t.includes('materiais e espólios 85%')&&!t.includes('seu golpe vale'),t);await q[0].evaluate(()=>document.querySelector('#ol-close').click())
  for(const x of q){await x.evaluate(()=>Frontier.go(17));await ate(x,()=>Frontier.huntAt(p)?.id===17&&monsters.length>5)}
  const ficha=new Map((await sql(`select id,vida from ${P}cat_criaturas`)).map(c=>[c.id,c.vida]))
  // só quem está na lista do servidor (perto): o que está longe acerta a vida quando entra nela
  const ve=x=>x.evaluate(()=>({n:RPCalibragem.quantos(),l:monsters.filter(m=>!m.passive&&!m.cfg.echo&&!m.dead&&Math.abs(m.home.x-p.x)<960&&Math.abs(m.home.y-p.y)<800).map(m=>({id:m.id,i:m.index,e:m.cfg.elite||0,max:m.maxhp,hp:m.hp,dmg:m.cfg.dmg,base:(m.baseCreature||m.cfg).dmg}))}))
  const confere=(v,n)=>{assert.equal(v.n,n);assert(v.l.length>3);for(const m of v.l){assert.equal(m.max,Math.round(Math.round(ficha.get(m.id)*GRAU[m.e])*C.party.vida[n-1]/100),m.id+' vida, '+n);assert.equal(m.dmg,Math.max(1,Math.round(m.base*GOLPE[m.e]*C.party.dano[n-1]/100)),m.id+' golpe, '+n)}}
  await q[0].waitForTimeout(900);for(const x of q)confere(await ve(x),1)
  // um monstro elite de cada grau, perto dos dois, e um ferido pela metade
  const [{copia}]=await sql(`select copia from ${P}players where user_id=$1`,[j.contas[0].id]),vagas=(await ve(q[0])).l.slice(0,5).map(m=>m.i);for(const [e,i] of vagas.entries())await sql(`update ${P}olimpo_spawns set generation=(select g from generate_series(generation,generation+20000) g where ${P}elite_grade($2,g)=$3 limit 1) where i=$1`,[copia*100000+i,i,e])
  await sql(`update ${P}olimpo_spawns set hp=maxhp/2 where i=$1`,[copia*100000+vagas[0]]);await q[0].waitForTimeout(900);confere(await ve(q[0]),1)
  const luta=()=>sql(`update ${P}combate set estado=estado||jsonb_build_object('luta',extract(epoch from clock_timestamp()))`),metade=v=>{const m=v.l.find(m=>m.i===vagas[0]);if(m)assert(Math.abs(m.hp/m.max-.5)<.02,'fração '+m.hp+'/'+m.max)}
  await luta();for(const x of q)await ate(x,()=>RPCalibragem.quantos()===2);await q[0].waitForTimeout(400);for(const x of q){const v=await ve(x);confere(v,2);metade(v)}assert.deepEqual([...new Set((await ve(q[0])).l.map(m=>m.e))].sort(),[0,1,2,3,4],'viu os cinco graus')
  // o parceiro para: 20 s depois o monstro volta ao de um só, na tela de quem ficou
  await sql(`update ${P}combate set estado=estado||jsonb_build_object('luta',extract(epoch from clock_timestamp())-$2) where user_id=$1`,[j.contas[1].id,C.party.luta+2]);await ate(q[0],()=>RPCalibragem.quantos()===1);await q[0].waitForTimeout(300);{const v=await ve(q[0]);confere(v,1);metade(v)}
  // na cidade ninguém conta
  await q[0].evaluate(()=>Frontier.go(-1)).catch(()=>{});assert.deepEqual(j.erros||[],[]);console.log('Hunts em party na tela: vida e golpe iguais aos do servidor, em dupla, nos cinco graus, na ida e na volta')
  await j.fechar();process.exit(0)
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,1200),JSON.stringify(j.erros||[]).slice(0,300));await j.fechar().catch(()=>{});process.exit(1)}})()
