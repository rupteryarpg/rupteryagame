// Mecânicas dos chefes no jogo de verdade, com duas telas da mesma party: as peças, a vida delas e o resultado são os mesmos nas duas.
//   node servidor/teste/chefes.cjs [w_gryphon,w_rider,...]        (rode o build antes)
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),{robo}=require('./robo-chefes.cjs'),P='rp_pixel_private.',H=['glad','arch'],espera=ms=>new Promise(ok=>setTimeout(ok,ms))
const TODOS=['w_gryphon','w_rider','w_minotaur','w_medusa','w_dragon','w_demon','w_rainha'],quais=process.argv[2]?process.argv[2].split(','):TODOS
;(async()=>{
 const j=await iniciar({atraso:40}),sql=j.banco.sql,a=j.pagina,b=await j.aba(1),g=[a,b]
 await sql(`insert into ${P}cat_config(chave,valor) values('chefes','{"primeira":2}') on conflict(chave) do update set valor=excluded.valor`);await sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
 for(const [i,q] of g.entries()){q.setDefaultTimeout(25000);await j.entrar(q,H[i],['Leo','Lia'][i]);await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'level'],'120'),rev=rev+1 where user_id=$1`,[j.contas[i].id,H[i]])
  await q.evaluate(()=>{p.level=120;setInterval(()=>{if(!p.dead){p.hp=p.maxhp;p.mp=p.maxmp}},40)})}
 const [{id}]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const c of j.contas)await sql(`insert into ${P}party_members(user_id,party_id) values($1,$2)`,[c.id,id]);await espera(800)
 // As duas telas ao mesmo tempo. passos(x,y): a maior distância em casas entre os mesmos bichos.
 const olha=()=>Promise.all(g.map(q=>q.evaluate(()=>{const e=RPMecanicas.estado(),y0=(Salas.boss()?.home.gy||24)*32-24*32;return {k:e.M?.k,n:e.M?.n,e:e.M?.e,res:e.M?.res,o:e.M?.o?.map(v=>[v.i,v.x,v.y]),ovos:[...e.ovos.values()].map(m=>[m.num,m.x,m.y-y0]),harpias:[...e.harpias.values()].map(m=>[m.num,m.gx,m.gy]),faixa:(f=>!f||f.hidden?'':f.innerText)(document.getElementById('rp-mec'))}})))
 const ate=async(f,ms,diz)=>{for(const t=Date.now();Date.now()-t<ms;){const v=await olha();if(f(v))return v;await espera(90)}throw Error(diz+': '+JSON.stringify(await olha()))}
 for(const chefe of quais)for(const certo of chefe==='w_gryphon'?[false,true]:[true]){
  await sql(`delete from ${P}boss_rooms`)
  for(const [i,q] of g.entries()){await q.evaluate(c=>Salas.open(c),chefe);await q.waitForSelector('#sl-party:enabled');await q.click('#sl-party');await q.waitForFunction(()=>Salas.active());await q.evaluate(i=>{const y=Salas.boss().home.gy;place(p,i?36:29,y);Object.assign(Salas.boss().cfg,{dmg:30,piso:0})/* herói sem peça: aqui se testa a mecânica, não a força */},i)}
  await a.evaluate(()=>pick(Salas.boss(),true));const c=await ate(([x,y])=>x.k&&y.k&&x.faixa&&y.faixa,14000,chefe+' não começou')
  assert.equal(c[0].k,c[1].k);assert.deepEqual(c[0].o,c[1].o,'as mesmas peças');assert(c[0].faixa&&c[1].faixa,'a faixa diz o que fazer')
  if(certo)for(const [i,q] of g.entries())await q.evaluate(robo,[i,2]);else await a.evaluate(()=>{target=null;auto=false})
  const f=await ate(([x,y])=>x.e>=1&&y.e>=1,20000,chefe+' não acabou')
  assert.deepEqual(f[0].res,f[1].res,'o mesmo resultado');assert.equal(f[0].res.ok,certo,chefe+' '+JSON.stringify(f[0].res))
  if(certo){for(const q of g)await q.waitForFunction(()=>Salas.boss().stun>worldTime+.5,null,{timeout:4000});assert.match((await olha()).map(v=>v.faixa).join(' | '),/tont[ao]! Bata agora.*tont[ao]! Bata agora/s)}
  else{// três harpias, nas mesmas casas das duas telas; quem move sai e a outra tela assume; mortas, somem das duas
   await ate(([x,y])=>x.harpias.length===3&&y.harpias.length===3,5000,'três harpias');await espera(2500);const [x,y]=await olha()
   for(const [i,gx,gy] of x.harpias){const o=y.harpias.find(v=>v[0]===i);assert(o&&Math.max(Math.abs(o[1]-gx),Math.abs(o[2]-gy))<=2,'harpia '+i+' '+[gx,gy]+' e '+o)}
   await b.evaluate(()=>{const m=[...RPMecanicas.estado().harpias.values()][0];pick(m,true)});await ate(([x,y])=>x.harpias.length===2&&y.harpias.length===2,24000,'uma harpia a menos nas duas telas')
   const dono=await a.evaluate(()=>RPMecanicas.estado().meu)?0:1;await g[dono].evaluate(()=>Salas.exit());await espera(1500);assert(await g[1-dono].evaluate(()=>RPMecanicas.estado().meu&&RPMecanicas.estado().harpias.size===2),'a outra tela assume as harpias')
  }
  console.log('ok',chefe,certo?'vencida':'perdida',JSON.stringify({k:f[0].k||f[0].res.k,falta:f[0].res.falta}))
  for(const q of g)await q.evaluate(()=>{clearInterval(window.__ia);Salas.exit()});await espera(700);for(const q of g)assert(await q.evaluate(()=>!RPMecanicas.estado().M&&!document.body.classList.contains('rp-com-mec')),'limpou ao sair')
 }
 assert.deepEqual(j.erros,[]);console.log('Chefes: '+quais.length+' mecânicas iguais nas duas telas');await j.fechar();process.exit()
})().catch(e=>{console.error(String(e.message).slice(0,1500));process.exit(1)})
