// A Clériga escolhe quem curar (clerig-fx.js), com três jogos abertos: quem tem menos vida, um companheiro certo ou ela mesma; o escolhido recebe a até 7 SQMs e os
// outros a até 4; caído, longe ou fora da party dá a vez a quem tem menos vida; o auto farm cura pela vida da party; quem não é da party nunca é curado.
// Uso: node servidor/teste/cura-party.cjs
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',NIVEL=35,H=['clerig','monk','glad']
;(async()=>{const j=await iniciar({}),sql=j.banco.sql,ate=(q,f,a,ms=40000)=>q.waitForFunction(f,a,{timeout:ms,polling:60})
 try{
  const q=[j.pagina,await j.aba(1),await j.aba(2)],id=k=>j.contas[k].id
  for(const [k,h] of H.entries()){await j.entrar(q[k],h,'Heroi '+'ABC'[k])
   await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'level'],$3::jsonb),rev=rev+1 where user_id=$1`,[id(k),h,String(NIVEL)])
   await q[k].evaluate(()=>document.querySelector('#rp-logout').click());await q[k].waitForSelector('body[data-cover]',{timeout:40000});await j.entrar(q[k],h);await ate(q[k],n=>p.level===n,NIVEL)}
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[id(1)]);for(const k of [0,1,2])await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,id(k)])
  for(const x of q){await ate(x,()=>RPWorld.party()&&RPWorld.grupo().length===2);await x.evaluate(()=>Frontier.go(17));await ate(x,()=>Frontier.huntAt(p)?.id===17&&monsters.length>5)}
  // Ninguém apanha e a vida não volta sozinha: só a cura mexe nela.
  for(const x of q)await x.evaluate(()=>{damagePlayer=()=>{};window.__hp=null;setInterval(()=>{for(const m of monsters){m.stun=worldTime+9;m.aggro=false}p.mp=p.maxmp},50);const u=update;update=function(d){const h=p.hp;u(d);if(p.hp>h&&p.hp-h<p.maxhp*.02)p.hp=h};const r=RPClerig.receive;window.__ouvi=0;RPClerig.receive=(v,f)=>{__ouvi++;return r(v,f)}})
  // As esperas são pelo relógio do jogo e pelo aviso ter chegado, nunca por um tempo fixo: num computador carregado o jogo anda mais devagar e a cura só demora.
  let membros=[1,2];const anda=async(x,s)=>{const t=await x.evaluate(()=>worldTime);await ate(x,t=>worldTime>t,t+s)}
  const y=await q[0].evaluate(()=>p.gy),casa=async(...xs)=>{for(const [k,x] of xs.entries())await j.por(q[k],x,y,k);await ate(q[0],l=>l.every(([id,x])=>{const m=RPWorld.grupo().find(v=>v.id===id);return m&&Math.floor(m.x/32)===x}),membros.map(k=>[id(k),xs[k]]))}
  const vida=async(...vs)=>{for(const [k,v] of vs.entries())await q[k].evaluate(v=>{p.hp=Math.round(p.maxhp*v)},v);await ate(q[0],([m,g])=>{const l=RPWorld.grupo(),de=c=>l.find(v=>v.class_id===c)?.vida;return Math.abs(de('monk')-m*100)<2&&Math.abs(de('glad')-g*100)<2},[vs[1],vs[2]])}
  const quanto=x=>x.evaluate(()=>p.hp/p.maxhp),todos=()=>Promise.all(q.map(quanto)),quem=v=>q[0].evaluate(v=>RPClerig.escolher(v),v)
  // Usa a tecla e diz quanto cada um ganhou, em % da vida. clear: cada tela só aceita outra cura dela depois da recarga, que aqui não espera.
  // O servidor guarda cada lance por 2,5 s. Só quando um dos jogos ficou mais do que isso sem conversar com ele (computador parado) o lance pode sumir, e aí usa de novo;
  // se todos conversaram em dia e a cura não chegou, ela se perdeu de verdade e o teste reprova.
  const travou=(i,t0)=>{const l=j.trafego.filter(v=>v.quem===i&&v.op==='sync'&&v.quando>t0-4000).map(v=>v.quando);return Math.max(...[...l,Date.now()].map((v,n)=>v-(l[n-1]??t0-4000)))>2200}
  async function usa(k='e',vez=1){
   for(const x of q)await x.evaluate(()=>RPClerig.clear());const a=await todos(),ouviu=[];for(const i of membros)ouviu[i]=await q[i].evaluate(()=>__ouvi);await anda(q[0],.3);const t0=Date.now()
   assert.equal(await q[0].evaluate(k=>{p.cd={};p.mp=p.maxmp;skill(k);return p.cd[k]>worldTime},k),true,'saiu '+k)
   for(const i of membros)if(!await ate(q[i],n=>__ouvi>n,ouviu[i],12000).then(()=>1,()=>0)){
    assert(vez<6&&(travou(0,t0)||travou(i,t0)),'a cura não chegou ao jogo '+i+' com a conversa em dia');for(const x of q)await anda(x,1);for(const [n,x] of q.entries())await x.evaluate(v=>{p.hp=Math.round(p.maxhp*v)},a[n]);return usa(k,vez+1)}
   if(membros.length<2)await q[0].waitForTimeout(1500)
   for(const x of q)await anda(x,1);const b=await todos();return b.map((v,i)=>Math.round((v-a[i])*100))
  }
  const CURA=22,F=42,perto=(a,e,m)=>assert(a.every((v,i)=>Math.abs(v-e[i])<=2),m+': '+a+' e não '+e) // 18% e 35%, com os 20% de suporte dela
  // 1. Menos vida (o de sempre): o guerreiro a 6 recebe por ter menos; o monge a 2 recebe por estar perto.
  assert.equal(await q[0].evaluate(()=>RPClerig.escolha()),'menos');await casa(4,6,10);await vida(.5,.5,.2);perto(await usa(),[CURA,CURA,CURA],'menos vida, longe')
  // 2. Os dois a 6, o monge escolhido: só ele, mesmo com o guerreiro pior.
  await casa(4,10,10);await vida(.5,.5,.2);await quem(id(1));perto(await usa(),[CURA,CURA,0],'monge escolhido');assert.equal(await q[0].evaluate(()=>p.flip),false)
  await vida(.5,.2,.5);await quem(id(2));perto(await usa(),[CURA,0,CURA],'guerreiro escolhido')
  await vida(1,.6,1);assert.deepEqual(await q[0].evaluate(()=>{RPClerig.escolher('menos');return RPClerig.pede(false)}),['e']);await vida(1,1,.3);assert.deepEqual(await q[0].evaluate(()=>RPClerig.pede(false)),['f','e'])
  // 3. Ela mesma: ninguém longe recebe. O Milagre pega a party toda a até 7, com qualquer escolha.
  await vida(.3,.2,.2);await quem('eu');perto(await usa(),[CURA,0,0],'ela mesma');perto(await usa('f'),[F,F,F],'Milagre')
  // 4. Longe demais ou caído: vai para quem tem menos vida, com aviso; a escolha continua a mesma.
  await casa(4,14,9);await vida(.5,.5,.3);await quem(id(1));perto(await usa(),[CURA,0,CURA],'monge longe');assert.match(await q[0].evaluate(()=>document.querySelector('#notice').textContent),/Heroi B está longe demais/);assert.equal(await q[0].evaluate(()=>RPClerig.escolha()),id(1))
  // 5. Painel da party: um toque no cartão escolhe; os dois botões de cima também; fica guardado no navegador. Só a Clériga vê.
  const painel=()=>q[0].evaluate(()=>({cartoes:[...document.querySelectorAll('#rp-grupo .gp')].map(e=>[e.querySelector('b span').textContent,e.getAttribute('aria-pressed')]),botoes:[...document.querySelectorAll('#rp-grupo .gc button')].map(e=>[e.dataset.quem,e.getAttribute('aria-pressed')]),guardado:localStorage.getItem('rp-cura-v1')}))
  await q[0].evaluate(()=>[...document.querySelectorAll('#rp-grupo .gp')].find(e=>e.textContent.includes('Heroi C')).click());let t=await painel();assert.deepEqual(Object.fromEntries(t.cartoes),{'Heroi B':'false','Heroi C':'true'});assert.deepEqual(t.botoes,[['menos','false'],['eu','false']]);assert.equal(t.guardado,id(2))
  await q[0].click('#rp-grupo .gc button[data-quem="eu"]');t=await painel();assert.deepEqual(t.botoes,[['menos','false'],['eu','true']]);assert.equal(t.guardado,'eu')
  assert.deepEqual(await q[1].evaluate(()=>[document.querySelectorAll('#rp-grupo .gc').length,document.querySelector('#rp-grupo .gp').getAttribute('role')]),[0,null])
  // O Farm manager mostra a mesma escolha.
  await q[0].evaluate(()=>document.querySelector('#rp-farm-estilo').click());await q[0].evaluate(()=>[...document.querySelectorAll('#rp-farm-cura button')].find(b=>b.textContent==='Menos vida').click());assert.equal((await painel()).guardado,'menos');await q[0].evaluate(()=>document.querySelector('#rp-farm-estilo').click())
  const livre=async()=>{for(const x of q)await x.evaluate(()=>{RPClerig.clear();p.cd={}})}
  // 6. Auto farm: com ela inteira, cura o companheiro ferido (antes só olhava a própria vida) e não gasta com todos bem.
  await casa(4,6,7);await vida(1,1,1);const conta=()=>q[0].evaluate(()=>{const a=[p.cd.e||0,p.cd.f||0];return a.filter(v=>v>worldTime).length})
  await livre();await q[0].evaluate(()=>{RHUNT.ligar()});await anda(q[0],2.5);assert.equal(await conta(),0,'todos bem: não cura')
  await vida(1,.6,1);await ate(q[1],()=>p.hp>p.maxhp*.75,null);assert.equal(await q[0].evaluate(()=>(p.cd.f||0)>worldTime),false,'60% pede a Prece, não o Milagre')
  await q[0].waitForTimeout(1500);await livre();await vida(1,1,.3);await ate(q[2],()=>p.hp>p.maxhp*.45,null)
  // Escolhido bem e outro quase caindo: o outro passa na frente. Escolhido bem e outro só ferido: espera.
  await q[0].waitForTimeout(1500);await quem(id(1));await vida(1,1,1);await livre();await vida(1,1,.5);await anda(q[0],2);assert.equal(await conta(),0,'o escolhido está bem');await vida(1,1,.3);await ate(q[2],()=>p.hp>p.maxhp*.5,null);await q[0].evaluate(()=>RHUNT.desligar())
  // 7. Fora da party: nem perto, nem escolhido, nem que o aviso diga que é para ele.
  await sql(`delete from ${P}party_members where user_id=$1`,[id(2)]);membros=[1];for(const x of q.slice(0,2))await ate(x,()=>RPWorld.grupo().length===1);await ate(q[2],()=>!RPWorld.party())
  await sql(`update ${P}players set copia=(select copia from ${P}players where user_id=$1) where user_id=$2`,[id(0),id(2)]);await q[0].waitForTimeout(800);await casa(4,5,5);for(const x of q)await x.evaluate(()=>{p.hp=Math.round(p.maxhp*.3)});await quem(id(2));assert.equal(await q[0].evaluate(()=>RPClerig.escolha()),'menos');const viu=await q[2].evaluate(()=>RPWorld.pares().length)
  perto(await usa(),[CURA,CURA,0],'fora da party');perto(await usa('f'),[F,F,0],'fora da party, Milagre')
  await q[2].evaluate(([a,eu])=>RPClerig.receive({id:a,class_id:'clerig',x:p.x,y:p.y,gesture:{k:'e',alvo:eu}},RPWorld.daParty(a)),[id(0),id(2)]);await anda(q[2],1);assert(Math.abs(await quanto(q[2])-.3)<.01)
  assert.deepEqual(j.erros,[]);console.log('Cura na party: menos vida, escolhido, ela mesma, longe, painel, farm e quem é de fora ('+viu+' à vista) certos');await j.fechar();process.exit(0)
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,1500),JSON.stringify(j.erros||[]).slice(0,600));await j.fechar().catch(()=>{});process.exit(1)}})()
