// Fotografa cada golpe do chefe de uma quest, para os dois lados: o aviso, a hora da batida e logo depois. É a prova que o revisor pede.
// node ferramentas/prova-chefe-quest.cjs <quest> <pasta> [LxA=1280x720] [golpe]   ·   monte antes (QUESTS_SEM_SELO=1 node build.cjs se a quest ainda não tem selo)
'use strict'
const fs=require('node:fs'),path=require('node:path'),{iniciar}=require('../servidor/teste/jogo.cjs'),G=require('../quests.json')
const [,,quest,pasta,T='1280x720',SO='']=process.argv,Q=G.lista.find(q=>q.id===quest),passo=Q.passos.findIndex(s=>s.t==='ruptura'),mapa=Q.passos[passo].mapa,M=G.mapas[mapa],P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms)),[W,H]=T.split('x').map(Number)
;(async()=>{fs.mkdirSync(pasta,{recursive:true});const cel=W<900,j=await iniciar({tela:{width:W,height:H,...(cel?{celular:true}:{})}}),p=j.pagina,sql=j.banco.sql,eu=()=>j.contas[0].id;p.setDefaultTimeout(+(process.env.PRAZO||20000));const ate=(f,a)=>p.waitForFunction(f,a,{polling:100})
 try{
  await j.entrar(p,'glad','Prova');await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$1::jsonb),rev=rev+1 where user_id=$2`,[JSON.stringify({level:Q.nivel}),eu()]);await ate(l=>p.level===l,Q.nivel)
  await sql(`insert into ${P}quests(user_id,heroi,quest,passo,conta) values($1,'glad',$2,$3,'{}')`,[eu(),quest,passo]);await p.evaluate(()=>RPQuests.abrir());await ate(q=>RPQuests.estado().minhas[q],quest);await p.evaluate(()=>RPQuests.fecha())
  await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},30);auto=false})
  await p.evaluate(async q=>{await RPWorld.passa('quest',{acao:'entrar',quest:q},r=>RPDungeon.abre(r.dungeon))},quest);await ate(()=>RPDungeon.zona(Frontier.huntAt(p)?.id)&&monsters.some(m=>m.cfg.boss));await espera(1500)
  const v=(await sql(`select vaga from ${P}dungeons where mapa=$1 and fecha>now() order by aberta desc limit 1`,[mapa]))[0].vaga;await sql(`update ${P}olimpo_spawns set hp=null,wakes=now()+interval '1 day',generation=generation+1 where i between $1::int and $1::int+74`,[20000+v*100]);await sql(`update ${P}dungeons set solto=true where mapa=$1 and vaga=$2`,[mapa,v])
  await ate(()=>RPDungeon.zona(Frontier.huntAt(p)?.id)&&monsters.some(m=>m.cfg.boss));const base=await p.evaluate(()=>Frontier.huntAt(p).base),m=await p.evaluate(()=>{const m=monsters.find(m=>m.cfg.boss);return {x:m.home.gx,y:m.home.gy,s:m.cfg.skills.map(s=>s.type)}});await j.por(p,m.x+4,m.y);await espera(1500)
  for(const [s,tipo] of m.s.entries()){if(SO&&SO!==tipo)continue;for(const lado of [1,-1]){
   await j.por(p,m.x+3*lado,m.y);await espera(400);// pelo servidor: o golpe que empurra deixa o herói longe, e ele recusa o salto de volta
   const r=await p.evaluate(async([s,lado,x,y])=>{const m=monsters.find(m=>m.cfg.boss);m.nextSkill=m.nextAtk=worldTime+99;m.wind=m.bite=null;await new Promise(ok=>setTimeout(ok,1100));place(m,x,y);place(p,x+3*lado,y);target=null;m.flip=lado<0;m.stun=0;await new Promise(ok=>setTimeout(ok,250));m.seq=lado>0?0:1;const ok=Frontier.castAt(m,p,m.cfg.skills[s]);m.nextSkill=m.nextAtk=worldTime+99;return ok&&{from:m.wind.from,t:m.wind.fases.map(f=>f.t),dur:m.wind.dur}},[s,lado,m.x,m.y])
   if(!r){console.log(tipo,'NÃO SAIU');continue}
   const t=process.env.TEMPOS?process.env.TEMPOS.split(',').map(Number):[...new Set([.35,...r.t.filter((t,i,l)=>!i||t-l[i-1]>.5).flatMap(t=>[t-.15,t+.1]),...(r.t.length>4?[r.t[Math.floor(r.t.length/2)]+.08]:[]),r.dur+.35].map(t=>+t.toFixed(2)))].sort((a,b)=>a-b)
   for(const q of t){await p.waitForFunction(t=>worldTime>=t,r.from+q,{polling:'raf'});await p.screenshot({path:path.join(pasta,tipo+(lado>0?'-direita-':'-esquerda-')+String(Math.round(q*100)).padStart(3,'0')+'.png'),scale:'css'})}
   console.log(tipo,lado>0?'direita':'esquerda','bate em',r.t.map(t=>t.toFixed(2)).join(' '),'fotos em',t.join(' '))}}
  if(j.erros.length)console.log('erros na página',[...new Set(j.erros)].slice(0,4))
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,500),j.erros.slice(0,3),await p.evaluate(()=>JSON.stringify({p:[p.x,p.y,p.hp,p.dead,p.gx,p.gy],zona:Frontier.huntAt(p)?.id,sala:RPDungeon.zona(Frontier.huntAt(p)?.id),bichos:monsters.map(m=>m.kind+':'+m.hp+(m.dead?'x':'')).join(' ').slice(0,300)})).catch(String))}finally{await j.fechar();process.exit(0)}})()
