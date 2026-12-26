// Dungeon de teste do menu DEV com duas telas de verdade: chamar pelo botão do menu em dois mapas de hunt e na praça, o amigo vendo a entrada e indo junto,
// sair pela entrada, repetir, e as recusas em casa e lá dentro. Uso: node servidor/teste/dev-dungeon-tela.cjs [caso...]   casos: sozinho party cidade
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms)),so=process.argv.slice(2),roda=k=>!so.length||so.includes(k)
;(async()=>{
 const j=await iniciar({trancar:true}),{sql}=j.banco,L=j.pagina,ate=async(q,f,x,ms=12000)=>{try{return await q.waitForFunction(f,x,{timeout:ms,polling:100})}catch(e){console.log('parado em',String(f).slice(0,140),JSON.stringify(await q.evaluate(()=>({dg:RPDungeon.estado(),zona:Frontier.huntAt(p)?.id,x:p.gx,y:p.gy,segue:RPSegue.ver(),aviso:document.querySelector('#toast,.toast')?.textContent})).catch(String)).slice(0,900));throw e}}
 try{
  await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`)
  await j.entrar(L,'monk','Lider');const duas=roda('party')||roda('cidade'),M=duas?await j.aba(1):null;if(M)await j.entrar(M,'mage','Membro')
  for(const [k,q,c] of [[0,L,'monk'],[1,M,'mage']])if(q){await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[j.contas[k].id,c,JSON.stringify({level:k?12:60,xp:0})]);await sql(`update ${P}combate set ficha_ate='-infinity'`);await ate(q,n=>p.level===n,k?12:60);await q.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp;p.batalhaEm=p.batalhaPvp=null},40)})}
  const caso=t=>console.log('ok · '+t),zona=q=>q.evaluate(()=>Frontier.huntAt(p)?.id),vai=async(q,z)=>{await q.evaluate(z=>{RPWorld.viajaCom('pve',()=>Frontier.go(z))},z);await ate(q,z=>Frontier.huntAt(p)?.id===(z<0?0:z),z);await espera(700)}
  // o mesmo que tocar no botão do menu Dev
  const chama=(q,nome)=>q.evaluate(n=>RPDungeon.testar(RPDungeon.testes().find(d=>d.nome===n)),nome),lista=await L.evaluate(()=>RPDungeon.testes()),nomes=lista.map(d=>d.nome);assert.equal(new Set(nomes).size,nomes.length);console.log('   lista:',nomes.join(', '))
  // a entrada tem de continuar no lugar depois de várias sincronizações: é por `mapa` e `f` que o cenário a desenha
  const parada=q=>q.evaluate(async()=>{const z=Frontier.huntAt(p);for(let n=0;n<40;n++){const e=RPDungeon.estado().entrada;if(!e||e.mapa!==z.id||!Lateral.zonas[z.key].faixas[e.f-1])return JSON.stringify(e);await new Promise(ok=>setTimeout(ok,50))}return ''})
  const entra=async q=>{await ate(q,()=>RPDungeon.estado().entrada?.teste);assert.equal(await parada(q),'','a entrada saiu do lugar');await q.evaluate(()=>{const e=RPDungeon.estado().entrada;Frontier.routeStep(center(e.x,Frontier.huntAt(p).base+e.y))});await ate(q,()=>document.querySelector('#rp-dg').textContent==='ENTRAR NA DUNGEON'&&!document.querySelector('#rp-dg').hidden);await q.evaluate(()=>document.querySelector('#rp-dg').click());await ate(q,()=>!!document.querySelector('#rp-dg-janela'));const t=await q.evaluate(()=>document.querySelector('#rp-dg-janela').textContent);assert.match(t,/Dungeon (Comum|Incomum|Rara|Épica) de teste/);assert.match(t,/Não dá prêmio/);await q.evaluate(()=>document.querySelector('#rp-dg-janela .dg-vai').click());await ate(q,()=>!!RPDungeon.zona(Frontier.huntAt(p)?.id)&&monsters.filter(m=>m.cfg.zone===Frontier.huntAt(p).id).length===28)}
  const dentro=q=>q.evaluate(()=>({nome:Frontier.huntAt(p).name,premier:monsters.find(m=>m.index%100===75&&m.cfg.zone===Frontier.huntAt(p).id)?.id,teste:RPDungeon.estado().corrida.teste,nv:RPDungeon.estado().corrida.nv}))

  if(roda('sozinho'))for(const [z,nome] of [[3,nomes[0]],[14,nomes[5]]]){
   await vai(L,z);assert.equal(await chama(L,nome),true);await entra(L);const d=await dentro(L);assert.deepEqual([d.nome,d.premier,d.teste,d.nv],[nome,lista.find(q=>q.nome===nome).premier,true,60]);await espera(900);assert.equal(!!await L.evaluate(()=>RPDungeon.zona(Frontier.huntAt(p)?.id)),true,'foi tirado do andar')
   assert.equal(await chama(L,nomes[1]),false,'lá dentro não abre outra')
   // vencida: aviso sem prêmio, sem baú para abrir, e o botão leva de volta à entrada
   const v=await L.evaluate(()=>RPDungeon.estado().corrida.v);await sql(`update ${P}olimpo_spawns set wakes=now()+interval '1 day' where i=$1`,[20075+v*100]);await ate(L,()=>document.querySelector('#rp-dg').textContent==='VOLTAR AO MAPA'&&!document.querySelector('#rp-dg').hidden);await L.evaluate(()=>document.querySelector('#rp-dg').click());await ate(L,z=>Frontier.huntAt(p)?.id===z,z);await espera(1200);assert.equal(await L.evaluate(()=>RPDungeon.estado().entrada),null)
   assert.equal(await chama(L,nome),true,'abre de novo');await ate(L,()=>RPDungeon.estado().entrada?.teste);caso('mapa '+z+': '+nome+', entra, vence, volta e repete')
  }
  if(duas){const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const c of j.contas)await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,c.id]);for(const q of [L,M])await ate(q,()=>RPWorld.party())
   const juntos=async()=>{await ate(M,()=>{const v=RPSegue.ver();return v.lider&&v.eu&&v.lider.k===v.eu.k&&v.lider.t==='dungeon'});assert.equal(await zona(M),await zona(L));await ate(M,()=>monsters.filter(m=>m.cfg.zone===Frontier.huntAt(p).id).length===28)}
   if(roda('party')){
    await vai(L,12);await ate(M,()=>Frontier.huntAt(p)?.id===12);await espera(800);assert.equal(await chama(L,nomes[2]),true);await ate(M,n=>RPDungeon.estado().entrada?.M.nome===n,nomes[2]);await entra(L);await juntos();const d=await dentro(M);assert.deepEqual([d.nome,d.teste,d.nv],[nomes[2],true,60]);caso('party na hunt: o amigo vê a entrada e vai junto, mesmo abaixo do 30')
    // o líder sai: na de teste ninguém fica preso, o membro volta para a mesma entrada
    await L.evaluate(()=>RPDungeon.sair());await ate(M,()=>Frontier.huntAt(p)?.id===12);await espera(900);const [a,b]=[await L.evaluate(()=>p.gx),await M.evaluate(()=>p.gx)];assert(Math.abs(a-b)<=4,a+' e '+b);await ate(L,()=>RPDungeon.estado().entrada?.teste);caso('o líder sai e o amigo volta com ele para a entrada')
   }
   if(roda('cidade')){
    await vai(L,-1);await vai(M,-1).catch(()=>{});await L.evaluate(()=>Frontier.travel([20,Frontier.special[0].base+24],'Praça Central',true));await espera(1200);await j.por(L,20,24,0);assert.equal(await chama(L,nomes.at(-1)),true);await ate(M,()=>RPDungeon.estado().entrada?.teste);await entra(L);await juntos();assert.equal((await dentro(M)).nome,nomes.at(-1));await espera(1500);assert.equal(await zona(M),await zona(L));caso('na praça: '+nomes.at(-1)+', os dois juntos')
    await L.evaluate(()=>RPDungeon.sair());await ate(L,()=>Frontier.huntAt(p)?.id===0);await ate(M,()=>Frontier.huntAt(p)?.id===0);assert.equal(await L.evaluate(()=>Lateral.nome(Frontier.huntAt(p),p)),'Praça Central');await j.por(L,30,11,0);await espera(500);assert.equal(await chama(L,nomes[0]),false,'em casa não abre');caso('sai na praça; em casa não abre')
   }}
  const erros=j.erros?.filter?.(e=>!/AudioContext/.test(e))||[];assert.deepEqual(erros,[]);console.log('Dungeon de teste, telas OK');process.exit()
 }catch(e){console.error(e);process.exit(1)}
})()
