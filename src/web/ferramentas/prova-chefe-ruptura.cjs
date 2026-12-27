// Fotografa cada golpe do chefe de um mundo da Ruptura Ativa, para os dois lados, dentro da ruptura de teste: o aviso, a batida e logo depois.
// node ferramentas/prova-chefe-ruptura.cjs <mundo> <pasta> [LxA=1280x720] [golpes, com vírgula]  ·  LADOS=1 só para a direita · TEMPOS=0.5,1.2 · CLASSE=mage · ANDA=1 foto dele andando · CAI=1 a derrota · monte antes (node build.cjs)
'use strict'
const fs=require('node:fs'),path=require('node:path'),{iniciar}=require('../servidor/teste/jogo.cjs'),E=process.env,P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms))
const [,,mundo,pasta,T='1280x720',SO='']=process.argv,so=SO.split(',').filter(Boolean),[W,H]=T.split('x').map(Number),classe=E.CLASSE||'glad'
;(async()=>{fs.mkdirSync(pasta,{recursive:true});const j=await iniciar({tela:{width:W,height:H,...(W<900?{celular:true}:{})}}),p=j.pagina,sql=j.banco.sql,eu=()=>j.contas[0].id;p.setDefaultTimeout(+(E.PRAZO||20000));const ate=(f,a)=>p.waitForFunction(f,a,{polling:100}),foto=async n=>{await p.evaluate(()=>{paused=true});await p.screenshot({path:path.join(pasta,n+'.png'),scale:'css'});await p.evaluate(()=>{paused=false})}
 try{
  await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`)
  await j.entrar(p,classe,'Prova');await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$3::text],(data->'characters'->$3::text)||$1::jsonb),rev=rev+1 where user_id=$2`,[JSON.stringify({level:60}),eu(),classe]);await ate(()=>p.level===60)
  await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead&&!window.__fere)p.hp=p.maxhp},30);auto=false});await p.evaluate(k=>RPRuptura.testar(k),mundo);await ate(()=>!!RPRuptura.chefe());await sql(`update ${P}olimpo_spawns set wakes=null where i between 20000 and 21199 and wakes<now()+interval '1 minute'`);await ate(()=>!RPRuptura.chefe().dead);await espera(1500)
  const m=await p.evaluate(()=>{const m=RPRuptura.chefe();return {x:m.home.gx,y:m.home.gy,s:m.cfg.skills.map(s=>s.type)}})
  const quieto=()=>p.evaluate(()=>{const m=RPRuptura.chefe();m.nextSkill=m.nextAtk=m.nextPath=worldTime+99;m.wind=m.bite=null;m.emenda=null;m.route=[];m.motorAte=0;m.stun=0})
  if(E.ANDA){await quieto();await j.por(p,m.x-6,m.y);await foto('parado');await p.evaluate(()=>{const m=RPRuptura.chefe();m.nextPath=0});for(let k=0;k<6;k++){await espera(260);await foto('andando-'+k)}}
  for(const [s,tipo] of m.s.entries()){if(so.length&&!so.includes(tipo))continue;for(const lado of E.LADOS==='1'?[1]:[1,-1]){
   await j.por(p,m.x+4*lado,m.y);await espera(300)
   const r=await p.evaluate(async([s,lado,x,y])=>{const m=RPRuptura.chefe();m.nextSkill=m.nextAtk=worldTime+99;m.wind=m.bite=null;await new Promise(ok=>setTimeout(ok,900));place(m,x,y);place(p,x+4*lado,y);target=null;m.flip=lado<0;m.stun=0;m.emenda=null;await new Promise(ok=>setTimeout(ok,200));m.seq=lado>0?0:1;const ok=Frontier.castAt(m,p,m.cfg.skills[s]);m.nextSkill=m.nextAtk=worldTime+99;return ok&&{from:m.wind.from,t:m.wind.fases.map(f=>f.t),dur:m.wind.dur}},[s,lado,m.x,m.y])
   if(!r){console.log(tipo,'NÃO SAIU');continue}
   const t=E.TEMPOS?E.TEMPOS.split(',').map(Number):[...new Set([.35,...r.t.filter((t,i,l)=>!i||t-l[i-1]>.4).flatMap(t=>[t-.15,t+.1]),r.dur+.35].map(t=>+t.toFixed(2)))].sort((a,b)=>a-b),f=[]
   for(const q of t){await p.waitForFunction(t=>worldTime>=t&&(paused=true),r.from+q,{polling:'raf'});f.push((await p.evaluate(a=>worldTime-a,r.from)).toFixed(2));await foto(tipo+(lado>0?'-d-':'-e-')+String(Math.round(q*100)).padStart(3,'0'))}
   console.log(tipo,lado>0?'direita':'esquerda','bate em',r.t.map(t=>t.toFixed(2)).join(' '),'fotos em',f.join(' '),await p.evaluate(()=>JSON.stringify({dorme:+(p.dormeAte>worldTime),sangra:!!p.sangue,lento:p.slowUntil>worldTime,motor:RPRuptura.chefe().motorAte>worldTime,emenda:!!RPRuptura.chefe().emenda})));await quieto();await espera(700);await p.evaluate(()=>RPMales.tick())}}
  if(E.CAI){await quieto();await j.por(p,m.x-3,m.y);await espera(500);await p.evaluate(([x,y])=>{const m=RPRuptura.chefe();m.wind=null;place(m,x,y);m.flip=false;m.dead=true;m.hp=0;action(m,'death',.88);m.respawn=Infinity},[m.x,m.y]);for(const q of [.3,.8,1.3,1.8,2.4,2.9]){await p.waitForFunction(t=>worldTime>=RPRuptura.chefe().actionStart+t&&(paused=true),q,{polling:'raf'});await foto('cai-'+String(q*100).padStart(3,'0'))}}
  if(j.erros.length)console.log('erros na página',[...new Set(j.erros)].slice(0,4))
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,600),j.erros.slice(0,3))}finally{await j.fechar();process.exit(0)}})()
