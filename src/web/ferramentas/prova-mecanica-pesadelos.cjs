// Fotografa o que enfraquece os chefes de pesadelo, dentro da ruptura de teste e pela regra do servidor de verdade: a peça à vista, a fúria subindo, o herói
// nela, a hora em que dá certo e o chefe fraco. node ferramentas/prova-mecanica-pesadelos.cjs <lago|tear|serra> <pasta> [LxA=1280x720] · N=3 heróis no grupo · monte antes (node build.cjs)
'use strict'
const fs=require('node:fs'),path=require('node:path'),{iniciar}=require('../servidor/teste/jogo.cjs'),E=process.env,P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms))
const [,,mundo,pasta,T='1280x720']=process.argv,[W,H]=T.split('x').map(Number),N=+(E.N||1)
;(async()=>{fs.mkdirSync(pasta,{recursive:true});const j=await iniciar({tela:{width:W,height:H,...(W<900?{celular:true}:{})}}),p=j.pagina,sql=j.banco.sql,eu=()=>j.contas[0].id;p.setDefaultTimeout(25000);const ate=(f,a)=>p.waitForFunction(f,a,{polling:60}),foto=async n=>{await p.evaluate(()=>{paused=true});await p.screenshot({path:path.join(pasta,n+'.png'),scale:'css'});await p.evaluate(()=>{paused=false})}
 try{
  await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`);await sql(`update ${P}cat_config set valor=jsonb_set(jsonb_set(jsonb_set(valor,'{mecanicas,comeca}','1'),'{mecanicas,folga}','${E.FOLGA||3}'),'{mecanicas,passo}','3') where chave='rupturas'`)
  await j.entrar(p,'glad','Prova');await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$3::text],(data->'characters'->$3::text)||$1::jsonb),rev=rev+1 where user_id=$2`,[JSON.stringify({level:60}),eu(),'glad']);await ate(()=>p.level===60)
  await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},30);auto=false});await p.evaluate(k=>RPRuptura.testar(k),mundo);await ate(()=>!!RPRuptura.chefe());if(N>1)await sql(`update ${P}dungeons set evento=evento||'{"n":${N}}' where evento ? 'teste'`);await sql(`update ${P}olimpo_spawns set wakes=null where i between 20000 and 21199 and wakes<now()+interval '1 minute'`)
  const est=()=>p.evaluate(()=>{const v=RPRupMec.ver(),m=RPRuptura.chefe();return {k:v.M?.k,o:v.M?.o,d:v.M?.d,c:v.M?.c,f:v.fraco,g:v.grau,dmg:m.cfg.dmg,vel:+m.cfg.speed.toFixed(1),espera:m.cfg.espera.map(q=>+q.toFixed(2)),tonto:m.stun>worldTime,boss:[m.gx,m.gy%64],eu:[p.gx,p.gy%64],faixa:[...document.querySelector('#rp-mec').children].map(e=>e.textContent).join(' | '),oculta:document.querySelector('#rp-mec').hidden}})
  const quieto=()=>p.evaluate(()=>{const m=RPRuptura.chefe();m.nextSkill=m.nextAtk=worldTime+99;m.wind=m.bite=m.emenda=null;m.route=[]})
  await ate(()=>RPRupMec.ver().armada);await espera(500);await quieto();console.log('peça',JSON.stringify(await est()));
  const o=(await est()).o[0],gx=o[0]>>5,gy=(o[1]>>5)+await p.evaluate(()=>Frontier.huntAt(p).base);const lado=o[0]<1024?1:-1
  await j.por(p,gx+4*lado,gy+1);await p.evaluate(([x,y])=>place(RPRuptura.chefe(),x,y),[gx+7*lado,gy+1]);await espera(500);await foto('1-peca')
  await ate(()=>RPRupMec.ver().grau>=2);await espera(260);await quieto();console.log('fúria',JSON.stringify(await est()));await foto('2-furia')
  await p.evaluate(([x,y])=>{const m=RPRuptura.chefe();m.nextPath=worldTime+99;place(m,x,y)},[gx+3*lado,gy+1])
  for(let k=0;k<(await est()).o.length;k++){const q=(await est()).o[k];await j.por(p,q[0]>>5,(q[1]>>5)+gy-(o[1]>>5));await ate(k=>!!RPRupMec.ver().M.d?.[k]||RPRupMec.ver().fraco,k);await espera(k?0:350);if(!k){console.log('mexendo',JSON.stringify(await est()));await foto('3-mexe')}await ate(k=>RPRupMec.ver().M.c[k],k);if(k<(await est()).o.length-1){await espera(120);await foto('4-caiu-'+k)}}
  for(const [n,t] of [['a',.12],['b',.3],['c',.42],['d',.75],['e',1.4],['f',4.5]]){await p.waitForFunction(t=>{const v=RPRupMec.ver();return v.fraco&&(12-(v.M.f-RPDungeon.agora())/1000)>=t&&(paused=true)},t,{polling:'raf'});await foto('5-fraco-'+n);if(n==='a'||n==='f')console.log('fraco',JSON.stringify(await est()))}
  await ate(()=>!RPRupMec.ver().fraco);await espera(300);console.log('depois',JSON.stringify(await est()));await foto('6-depois')
  if(j.erros.length)console.log('erros na página',[...new Set(j.erros)].slice(0,4))
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,700),j.erros.slice(0,3))}finally{await j.fechar();process.exit(0)}})()
