// Ninguém depende do jogo do outro (26/12/2026): dois em party, um deles comandando os monstros perto dos dois. Ele abre o mapa, esconde a aba, some,
// volta para a cidade ou fica lento, e o teste mede em quanto tempo os monstros passam para a tela de quem continua lutando. Depois o líder sai da
// party, na caçada e na sala de chefe: quem ficou continua na party, no mesmo mapa e na mesma luta.
// Uso: node servidor/teste/sem-host.cjs [só estes: mapa,aba,cidade,lento,some,lider,sala]   ·   SO_MEDE=1 só mostra os números
'use strict'
const {duo}=require('./duo.cjs'),E=process.env,P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{const quais=(process.argv[2]||'mapa,aba,lento,cidade,lider,sala,some').split(','),ruins=[],mostra=(n,x,bom)=>{console.log((bom?'ok     ':'RUIM   ')+n+' · '+x);if(!bom)ruins.push(n)}
 let t=await duo({hunt:14,niveis:60,classes:['glad','dwarf']}),{sql}=t.banco
 const fica=()=>t.v,host=()=>t.o,id=k=>t.contas[k].id // contas[0] é quem fica (t.v); contas[1], o líder e dono dos monstros (t.o)
 // Os dois na mesma área, com monstros por perto, todos comandados pelo líder.
 const arma=async()=>{for(const g of [fica(),host()])await g.evaluate(()=>{RHUNT.desligar();auto=false;target=null;path=[]})
  const lugar=await fica().evaluate(()=>{const z=Frontier.huntAt(p),l=monsters.filter(m=>m.cfg.zone===z.id&&!m.passive);let melhor=null;for(const m of l){const n=l.filter(o=>tileDistance(o.home,m.home)<=7).length;if(!melhor||n>melhor.n)melhor={n,x:m.home.gx,y:m.home.gy}}return melhor})
  await sql(`update ${P}olimpo_spawns set hp=null,wakes=null where hy/64=14 and i>=100000`)
  await t.por(host(),lugar.x+1,lugar.y,1);await t.por(fica(),lugar.x-1,lugar.y,0);await espera(1200)
  for(let k=0;k<40;k++){const {copia}=(await sql(`select copia from ${P}players where user_id=$1`,[id(1)]))[0];await sql(`update ${P}olimpo_spawns set owner_id=$1,seen=clock_timestamp() where i>=$2 and i<$2+100000 and hy/64=14 and (wakes is null or wakes<=now())`,[id(1),copia*100000]);await espera(150)
   const n=await perto();if(n.vivos>=2&&n.deles===n.vivos)return n}return perto()}
 const perto=()=>fica().evaluate(()=>{const l=monsters.filter(m=>!m.dead&&!m.passive&&!m.cfg.room&&tileDistance(m,p)<=9);return {vivos:l.length,deles:l.filter(m=>RPWorld.mirror(m)).length}})
 const mede=async(ms=6000)=>{const t0=Date.now();let livre=null,ultimo=0,n=0,preso=0;while(Date.now()-t0<ms){const q=await perto();n++;if(q.deles){preso++;ultimo=Date.now()-t0;livre=null}else livre??=Date.now()-t0;await espera(40)}return {livre,preso:Math.round(100*preso/n)}}
 const caso=async(nome,teto,faz,volta)=>{if(!quais.includes(nome))return;const a=await arma();await faz(host());const r=await mede();mostra(nome,a.deles+' monstros do outro · livres em '+(r.livre==null?'nunca (6 s)':r.livre+' ms')+' · presos '+r.preso+'% do tempo',a.deles>0&&r.livre!=null&&r.livre<=teto);await volta?.(host());await espera(800)}
 await caso('mapa',700,g=>g.evaluate(()=>toggleMap(true)),g=>g.evaluate(()=>toggleMap(false)))
 await caso('aba',900,g=>g.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))}),g=>g.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}))
 let lento=0;await host().route(/\/rest\/v1\/rpc\//,async r=>{if(lento)await espera(lento);return r.fallback()})
 await caso('lento',2500,async()=>{lento=1200},async()=>{lento=0;await espera(1500)})
 await caso('cidade',1300,g=>g.evaluate(()=>Frontier.go(0)),async g=>{await g.evaluate(()=>Frontier.go(14));await espera(1500)})
 if(quais.includes('lider')){await arma();const antes=(await sql(`select copia from ${P}players where user_id=$1`,[id(0)]))[0].copia
  await host().evaluate(()=>document.getElementById('rp-party-leave').onclick());await espera(3500)
  const [d]=await sql(`select copia from ${P}players where user_id=$1`,[id(0)]),[m]=await sql(`select m.party_id,g.leader_id=m.user_id lider from ${P}party_members m join ${P}parties g on g.id=m.party_id where m.user_id=$1`,[id(0)]);mostra('lider','quem ficou: '+(m?'na party'+(m.lider?', agora líder':''):'sem party')+' · mapa '+(d.copia===antes?'o mesmo':'trocou de cópia'),!!m?.lider&&d.copia===antes)
  if(m)await sql(`insert into ${P}party_members(user_id,party_id) values($1,$2) on conflict do nothing`,[id(1),m.party_id]);else{const pid=(await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[id(1)]))[0].id;for(const k of [0,1])await sql(`insert into ${P}party_members(user_id,party_id) values($1,$2)`,[id(k),pid])}
  await espera(2500)}
 if(quais.includes('sala')){const [q]=await sql(`select m.party_id p from ${P}party_members m where m.user_id=$1`,[id(1)]);await sql(`update ${P}parties set leader_id=$2 where id=$1`,[q.p,id(1)]);await sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`);for(const g of [host(),fica()])await g.evaluate(()=>{Frontier.go(-1)});await espera(2500)
  const entra=async g=>{if(await g.evaluate(()=>Salas.active()))return;await g.evaluate(()=>Salas.open('w_gryphon'));await g.waitForSelector('#sl-party:enabled');await g.click('#sl-party')}
  await entra(host());for(let k=0;k<60&&!await fica().evaluate(()=>Salas.active());k++)await espera(200);await entra(fica());await fica().waitForFunction(()=>Salas.active()&&!!Salas.boss(),null,{timeout:15000});await espera(2500)
  const vida=()=>fica().evaluate(()=>{const m=Salas.boss();return {sala:Salas.active(),comando:m?!RPWorld.mirror(m):null}}),a=await vida()
  await host().evaluate(()=>document.getElementById('rp-party-leave').onclick());const t0=Date.now();let livre=null;while(Date.now()-t0<6000){const v=await vida();if(!v.sala){livre=null;break}if(v.comando){livre??=Date.now()-t0}else livre=null;await espera(60)}
  const d=await vida();mostra('sala','antes '+JSON.stringify(a)+' · depois que o líder saiu: '+(d.sala?'continua na sala, comanda o chefe em '+livre+' ms':'expulso da sala'),d.sala&&livre!=null&&livre<1500)}
 if(quais.includes('some')){if(quais.length>1){await fica().evaluate(()=>{if(Salas.active())Salas.exit()});await espera(2500);await sql(`insert into ${P}party_members(user_id,party_id) select $1,party_id from ${P}party_members where user_id=$2 on conflict do nothing`,[id(1),id(0)]);for(const g of [host(),fica()])await g.evaluate(()=>Frontier.go(14));await espera(3500)}
  const a=await arma();await host().context().setOffline(true);await host().route(/.*/,r=>r.abort());const r=await mede();mostra('some',a.deles+' monstros do outro · livres em '+(r.livre==null?'nunca (6 s)':r.livre+' ms'),a.deles>0&&r.livre!=null&&r.livre<=1500)}
 const erros=[...new Set(t.erros)].filter(e=>!/fetch|network|ERR_FAILED|ERR_INTERNET|offline/i.test(e));if(erros.length){console.log('ERROS',erros.slice(0,3).join('\n').slice(0,600));ruins.push('erros')}
 console.log(ruins.length?'Ainda depende do outro: '+ruins.join(', '):'Sem host: ok');await t.fechar();process.exit(ruins.length&&!E.SO_MEDE?1:0)
})().catch(e=>{console.log('FALHOU',String(e.stack||e).slice(0,1500));process.exit(1)})
