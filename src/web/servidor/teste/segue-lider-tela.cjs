// A party segue o líder, com duas telas de verdade: hunt, dungeon, sala de chefe, ruptura de teste (as duas contas abrindo cada uma a sua) e ruptura de
// verdade; e o que segura: Ficar aqui, luta, janela aberta, mapa PvP, líder que cai, líder que volta para a cidade, auto farm e a chave desligada.
// Uso: node servidor/teste/segue-lider-tela.cjs [caso...]   sem casos, roda todos: hunt segura dungeon sala teste ruptura
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms)),so=process.argv.slice(2)
;(async()=>{
 const j=await iniciar({trancar:true}),{sql}=j.banco,L=j.pagina,ate=async(q,f,x,ms=15000,oque='')=>{try{return await q.waitForFunction(f,x,{timeout:ms,polling:100})}catch(e){console.log('parado em',oque||String(f).slice(0,120),JSON.stringify(await q.evaluate(()=>({segue:RPSegue.ver(),zona:Frontier.huntAt(p)?.id,morto:p.dead,cartao:document.querySelector('#rp-segue').textContent,batalha:rpEmBatalha(),pausado:paused})).catch(String)));throw e}}
 try{
  await sql(`update ${P}cat_config set valor=valor||'{"chance":100,"abertaMin":30}' where chave='dungeons'`);await sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
  await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`)
  await j.entrar(L,'monk','Lider');const M=await j.aba(1);for(const q of [L,M])q.setDefaultTimeout(20000);await j.entrar(M,'mage','Membro')
  for(const [k,c] of [[0,'monk'],[1,'mage']]){await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||'{"level":60,"xp":0}'),rev=rev+1 where user_id=$1`,[j.contas[k].id,c]);await sql(`update ${P}combate set ficha_ate='-infinity'`)}
  for(const q of [L,M]){await ate(q,()=>p.level===60);await q.evaluate(()=>{window.imortal=setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},40)})}
  const caso=t=>console.log('ok · '+t),zona=q=>q.evaluate(()=>Frontier.huntAt(p)?.id),ver=q=>q.evaluate(()=>RPSegue.ver()),vai=(q,z)=>q.evaluate(z=>{p.batalhaEm=p.batalhaPvp=null;RPWorld.viajaCom('pve',()=>Frontier.go(z))},z),calma=q=>q.evaluate(()=>{p.batalhaEm=p.batalhaPvp=null})
  // tipo: onde os dois têm de estar. O status leva até meio segundo para mudar.
  const juntos=async(oque,tipo,z)=>{await ate(M,([t,z])=>{p.batalhaEm=null;const v=RPSegue.ver();return v.lider&&v.eu&&v.lider.k===v.eu.k&&v.lider.t===t&&(!z||v.lider.z===z)},[tipo,z],15000,oque);return (await ver(M)).lider.k},cidade=async()=>{await vai(L,-1);await vai(M,-1);await ate(M,()=>{const v=RPSegue.ver();return v.lider?.k==='cidade'&&v.eu?.k==='cidade'},null,15000,'os dois na cidade')}
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const c of j.contas)await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,c.id]);for(const q of [L,M])await ate(q,()=>RPWorld.party())
  await ate(M,()=>RPSegue.ver().junto);assert.equal(await L.evaluate(()=>!!RPSegue.rodape()),false,'o líder não tem a chave');assert.equal(await M.evaluate(()=>RPSegue.rodape().textContent.includes('Seguir o líder: ligado')),true)
  const roda=k=>!so.length||so.includes(k)

  if(roda('hunt')){
   await vai(L,12);await ate(M,()=>!document.querySelector('#rp-segue').hidden,null,5000,'cartão');const t0=Date.now(),txt=await M.evaluate(()=>document.querySelector('#rp-segue').textContent);assert.match(txt,/Indo com Lider.*Bosque de Sylvaren.*Nv\. 10–20.*Ficar aqui/);assert.equal(await zona(M),0,'foi antes da contagem')
   await juntos('hunt','hunt',12);assert(Date.now()-t0>2000,'sem tempo de recusar');assert.equal(await zona(M),12);const cp=await sql(`select distinct copia from ${P}players`);assert.equal(cp.length,1,'cópias diferentes');await ate(M,()=>RPWorld.peerActors().length===1);await espera(1200);assert.equal(await M.evaluate(()=>document.querySelector('#rp-segue').hidden),true);caso('hunt: 3 s de contagem, a mesma cópia, um vê o outro')
   // volta para a cidade sozinho: ninguém o puxa de volta; o botão leva
   await vai(M,-1);await espera(3000);assert.equal(await zona(M),0,'foi puxado de volta');await ate(M,()=>!document.querySelector('#rp-grupo .gs button:not([aria-pressed])').hidden);await M.evaluate(()=>document.querySelector('#rp-grupo .gs button:not([aria-pressed])').click());await juntos('botão Ir até o líder','hunt',12);caso('quem sai sozinho fica, e o botão leva até o líder')
   // o líder volta para a cidade: vai junto; o auto farm volta a ligar na hunt seguinte
   await M.evaluate(()=>RHUNT.ligar());await vai(L,-1);await ate(M,()=>{p.batalhaEm=null;return Frontier.huntAt(p).id===0},null,10000,'volta com o líder');await vai(L,14);await juntos('outra hunt','hunt',14);await ate(M,()=>RHUNT.farm().on,null,6000,'auto farm de volta');caso('o líder troca de hunt pela cidade: o membro vai junto e o auto farm volta a ligar')
   // Ficar aqui vale até o líder mudar de lugar de novo
   await M.evaluate(()=>RHUNT.desligar());await vai(L,-1);await ate(M,()=>{p.batalhaEm=null;return !document.querySelector('#rp-segue').hidden});await M.evaluate(()=>[...document.querySelectorAll('#rp-segue button')].at(-1).click());await espera(4500);assert.equal(await zona(M),14,'não respeitou o Ficar aqui');await vai(L,12);await juntos('depois do Ficar aqui','hunt',12);caso('Ficar aqui segura até o líder mudar de lugar')
   await cidade()
  }
  if(roda('segura')){
   await vai(L,12);await juntos('hunt','hunt',12)
   // no meio da luta: espera 3 s sem levar golpe. Janela aberta: espera fechar
   await M.evaluate(()=>{window.surra=setInterval(()=>{p.batalhaEm=worldTime},100)});await vai(L,14);await ate(M,()=>/Em batalha/.test(document.querySelector('#rp-segue').textContent)&&!document.querySelector('#rp-segue').hidden);await espera(4000);assert.equal(await zona(M),12,'saiu no meio da luta');await M.evaluate(()=>{clearInterval(surra);p.batalhaEm=null;paused=true});await espera(3800);assert.equal(await zona(M),12,'saiu com a janela aberta')
   await M.evaluate(()=>{paused=false});await juntos('depois da luta','hunt',14);caso('no meio da luta e com janela aberta, espera')
   // o líder cai: ninguém sai da luta
   await L.evaluate(()=>{clearInterval(imortal)});await sql(`update ${P}combate set estado=estado||jsonb_build_object('morte',jsonb_build_object('em',extract(epoch from now()))) where user_id=$1`,[j.contas[0].id]);await vai(L,-1);await espera(4500);assert.equal(await zona(M),14,'largou a luta porque o líder caiu');caso('o líder caiu: quem está lutando fica')
   await sql(`update ${P}combate set estado=estado-'morte'`);await cidade()
   // mapa PvP: só com o toque
   await L.evaluate(()=>{RPWorld.viajaCom('pvp',()=>Frontier.go(14))});await ate(M,()=>/Mapa PvP/.test(document.querySelector('#rp-segue').textContent)&&!document.querySelector('#rp-segue').hidden);await espera(4000);assert.equal(await zona(M),0,'entrou no PvP sem escolher');await M.evaluate(()=>document.querySelector('#rp-segue button.ok').click());await juntos('PvP','hunt',14);assert.equal(await M.evaluate(()=>RPWorld.pvp()),true);caso('mapa PvP: o cartão espera a pessoa escolher')
   await sql(`update ${P}players set last_hit='-infinity',last_hurt='-infinity'`);await cidade();await espera(500)
   // desligado
   await M.evaluate(()=>RPSegue.ligar(false));await vai(L,12);await espera(4500);assert.equal(await zona(M),0,'seguiu desligado');await M.evaluate(()=>RPSegue.ligar(true));await juntos('religou','hunt',12);caso('a chave desliga e liga');await cidade()
  }
  if(roda('dungeon')){
   const [e]=await sql(`select * from ${P}dungeon_entrada(12,now())`),y=768+(e.faixa===1?8:32)+2;await vai(L,12);await juntos('hunt da dungeon','hunt',12);await ate(L,()=>RPDungeon.estado().entrada);await j.por(L,e.coluna-1,y,0);await L.evaluate(()=>RPDungeon.entrar());await ate(L,()=>RPDungeon.zona(Frontier.huntAt(p).id));const k=await juntos('dungeon','dungeon');assert.match(k,/^dg/);await ate(M,()=>monsters.length===28);assert.equal(await zona(M),await zona(L));await ate(M,()=>RPWorld.peerActors().length===1);await espera(1500);assert(await M.evaluate(()=>!!RPDungeon.estado().corrida),'foi posto para fora');caso('dungeon: a mesma, sem chegar perto da porta')
   // o líder sai antes do fim: o membro continua, e só vai quando o baú dele estiver aberto
   await L.evaluate(()=>{p.batalhaEm=null;return RPDungeon.sair()});await espera(4500);assert(await M.evaluate(()=>!!RPDungeon.zona(Frontier.huntAt(p).id)),'largou a dungeon');await M.evaluate(()=>{RPDungeon.estado().corrida.bau=true;const c=RPDungeon.estado().corrida;Object.defineProperty(c,'bau',{get:()=>true,set(){}})});await juntos('volta ao mapa','hunt',12);assert.equal(await zona(M),12);const [m]=await sql(`select x,y from ${P}players where user_id=$1`,[j.contas[1].id]);assert(Math.abs(m.x-(e.coluna*32+16))<200,'voltou longe da porta: '+m.x);caso('o líder saiu: o membro termina a dele e volta pela porta da dungeon');await cidade()
  }
  if(roda('sala')){
   await L.evaluate(async()=>{await Salas.open('w_gryphon');document.querySelector('#sl-party').click()});await ate(L,()=>Salas.active());const k=await juntos('sala','sala');assert.match(k,/^sala/);assert(await M.evaluate(()=>Salas.active()));const n=await sql(`select count(distinct run)::int r,count(*)::int n from ${P}boss_members`);assert.deepEqual(n[0],{r:1,n:2});caso('sala de chefe: a mesma sala, sem abrir a janela')
   // luta de verdade: o líder sai e o membro continua
   await L.evaluate(()=>Salas.exit());await espera(4500);assert(await M.evaluate(()=>Salas.active()),'largou o chefe');await M.evaluate(()=>Salas.exit());await cidade();await espera(500);await sql(`delete from ${P}boss_members`);await sql(`delete from ${P}boss_rooms`)
   await L.evaluate(async()=>{await Salas.open('w_gryphon');document.querySelector('#sl-solo').click()});await ate(L,()=>Salas.active());await espera(4500);assert.equal(await M.evaluate(()=>Salas.active()),false);caso('o líder entrou sozinho: ninguém vai');await L.evaluate(()=>Salas.exit());await espera(600);await sql(`delete from ${P}boss_members`);await sql(`delete from ${P}boss_rooms`)
   // luta de teste, com o membro também liberado
   await cidade();await L.evaluate(()=>{window.RPDev=Object.assign(window.RPDev||{},{itens:()=>true})});await L.evaluate(()=>Salas.direto('w_dragon'));await ate(L,()=>Salas.active());await juntos('sala de teste','sala');assert(await M.evaluate(()=>Salas.active()&&Salas.teste()));caso('chefe de teste (menu Dev): vai junto')
   await L.evaluate(()=>{Salas.liberar(false);Salas.exit()});await ate(M,()=>!Salas.active(),null,10000,'sair da sala de teste com o líder');await cidade()
  }
  if(roda('teste')){
   const abre=(q,k)=>q.evaluate(k=>RPRuptura.testar(k),k);await Promise.all([abre(L,'gosma'),abre(M,'gosma')]);const dif=await sql(`select count(*)::int n from ${P}dungeons where evento ? 'teste' and fecha>now()`);assert.equal(dif[0].n,2,'cada um abriu a sua');await juntos('ruptura de teste','ruptura');assert.equal(await zona(M),await zona(L));await espera(2500);console.log('   vê o líder:',await M.evaluate(()=>[RPWorld.pares().length,RPWorld.peerActors().length,p.gx,p.gy]),await L.evaluate(()=>[RPWorld.pares().length,p.gx,p.gy]));const ev=await M.evaluate(()=>RPRuptura.ver().ev);assert(ev,'sem os dados da ruptura');caso('ruptura de teste: os dois abriram a sua ao mesmo tempo, e o membro foi para a do líder')
   await abre(L,'luas');await ate(M,()=>RPDungeon.estado().corrida?.mapa===RPRuptura.G.mundos.luas.mapa,null,15000,'segunda ruptura');await juntos('segunda ruptura','ruptura');assert.equal(await zona(M),await zona(L));caso('o líder abre outra de dentro da primeira: vai junto');await L.evaluate(()=>{p.batalhaEm=null;return RPDungeon.sair()});await ate(M,()=>Frontier.huntAt(p).id===0,null,12000,'fim do teste');caso('o líder encerra o teste: volta junto');await cidade()
  }
  if(roda('ruptura')){
   await sql(`create or replace function ${P}ruptura_janela(t timestamptz) returns timestamptz language sql stable set search_path='' as 'select to_timestamp(${Math.round(Date.now()/1000+300)})'`);await L.evaluate(()=>RPRuptura.estado());await ate(L,()=>RPRuptura.ver().entra);await L.evaluate(()=>RPRuptura.entrar());await juntos('ruptura de verdade','ruptura');assert.equal(await zona(M),await zona(L));await ate(M,()=>RPRuptura.ver().visto===RPRuptura.ver().abre&&RPRuptura.ver().abre>0,null,8000,'pode voltar');caso('ruptura de verdade: a mesma sala, e o membro pode voltar se cair')
   await L.evaluate(()=>{p.batalhaEm=null;return RPDungeon.sair()});await espera(4500);assert(await M.evaluate(()=>!!RPDungeon.zona(Frontier.huntAt(p).id)),'largou a ruptura');caso('o líder saiu no meio: quem luta continua')
  }
  assert.deepEqual([...new Set(j.erros)],[]);console.log('party segue o líder na tela: ok')
 }finally{await j.fechar().catch(()=>{})}
 process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
