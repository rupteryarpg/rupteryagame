// Os três assassinos com duas telas na mesma party, na ruptura de teste: cada golpe tem de aparecer e bater nas duas, na mesma hora, com o sono, o
// sangue, a serra ligada e a Caçada emendada iguais. Mede também quanto tempo cada um fica sem poder agir.
// Uso: node servidor/teste/pesadelos-dupla.cjs [lago|tear|serra] [segundos=40]
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms)),mundo=process.argv[2]||'tear',SEG=+process.argv[3]||40
;(async()=>{
 const j=await iniciar({trancar:true}),{sql}=j.banco,L=j.pagina,ate=(q,f,x,ms=20000)=>q.waitForFunction(f,x,{timeout:ms,polling:100})
 try{
  await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`)
  await j.entrar(L,'monk','Lider');const M=await j.aba(1);M.setDefaultTimeout(20000);await j.entrar(M,'mage','Membro')
  for(const [k,c] of [[0,'monk'],[1,'mage']]){await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||'{"level":60,"xp":0}'),rev=rev+1 where user_id=$1`,[j.contas[k].id,c]);await sql(`update ${P}combate set ficha_ate='-infinity'`)}
  for(const q of [L,M]){await ate(q,()=>p.level===60);await q.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},40);auto=false})}
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const c of j.contas)await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,c.id]);for(const q of [L,M])await ate(q,()=>RPWorld.party())
  await L.evaluate(k=>RPRuptura.testar(k),mundo);for(const q of [L,M])await ate(q,()=>!!RPRuptura.chefe())
  await sql(`update ${P}olimpo_spawns set wakes=null where i between 20000 and 21199 and wakes<now()+interval '1 minute'`);for(const q of [L,M])await ate(q,()=>!RPRuptura.chefe().dead)
  // Cada tela anota: golpe que começou (e quando bate), vida perdida, sono, sangue, serra ligada e quanto tempo ficou presa.
  for(const [k,q] of [[0,L],[1,M]])await q.evaluate(k=>{const m=RPRuptura.chefe(),l=window.__v={golpes:[],levou:{},sono:0,maior:0,preso:0,sangue:0,motor:0,copia:0,dono:0},d=damagePlayer;let w=null,o=null,de=0,s=null,antes=worldTime
   damagePlayer=function(n,...r0){const m=r0[0],r=d.call(this,n*.1/* sem gear nenhum: um décimo do dano, para ninguém cair no meio */,...r0);if(n>0&&m?.cfg?.arena){const t=m.wind?.skill?.type||'golpe comum';l.levou[t]=(l.levou[t]||0)+1}return r}
   setInterval(()=>{const m=RPRuptura.chefe();if(!m)return;const dt=worldTime-antes;antes=worldTime;l[RPWorld.mirror(m)?'copia':'dono']+=dt;if(m.wind&&m.wind!==w)l.golpes.push([m.wind.skill.type,Date.now()+(m.wind.end-worldTime)*1000,!!RPWorld.mirror(m)]);w=m.wind
    const n=p.dormeAte>worldTime;if(n&&!o){l.sono++;de=worldTime}if(n){l.preso+=dt;l.maior=Math.max(l.maior,worldTime-de)}o=n;if(p.sangue&&p.sangue!==s)l.sangue++;s=p.sangue;if(m.motorAte>worldTime)l.motor+=dt},16)},k)
  const casa=await L.evaluate(()=>{const m=RPRuptura.chefe();return [m.home.gx,m.home.gy]});await j.por(L,casa[0]-3,casa[1]);await j.por(M,casa[0]+3,casa[1],1);
  if(process.env.VER)for(let k=0;k<6;k++){await espera(2500);for(const q of [L,M])console.log(await q.evaluate(()=>{const m=RPRuptura.chefe();return JSON.stringify([p.gx,p.gy,p.dead,Math.round(p.hp),m.gx,m.gy,m.wind?.skill?.type,m.wind?.zone?.length||Object.keys(m.wind||{}).join(),RPLuta.vizinhos().length,RPLuta.alvos?.(m)?.length])}))}
  await espera(SEG*1000);const [A,B]=await Promise.all([L,M].map(q=>q.evaluate(()=>__v)))
  // Um golpe da tela que controla o chefe procura o par dele na outra: mesmo nome, batendo com menos de 700 ms de diferença.
  let pares=0,so=[];const fim=[];const livres=B.golpes.slice();for(const [t,em] of A.golpes){const i=livres.findIndex(v=>v[0]===t&&Math.abs(v[1]-em)<700);if(i<0){so.push(t);continue}fim.push(Math.abs(livres[i][1]-em));livres.splice(i,1);pares++}
  fim.sort((a,b)=>a-b);const tipos={};for(const [t] of A.golpes)tipos[t]=(tipos[t]||0)+1
  console.log(mundo,'·',A.golpes.length,'golpes na tela do líder,',B.golpes.length,'na do outro,',pares,'iguais, diferença do meio',Math.round(fim[fim.length>>1]||0),'ms, maior',Math.round(fim.at(-1)||0),'ms');console.log('  golpes',JSON.stringify(tipos),'· sem par',JSON.stringify([so,livres.map(v=>v[0])]))
  for(const [n,v] of [['líder',A],['outro',B]])console.log('  '+n+': levou',JSON.stringify(v.levou),'· dormiu',v.sono,'vezes, a maior',v.maior.toFixed(1),'s, no total',v.preso.toFixed(1),'s · sangrou',v.sangue,'· serra ligada',v.motor.toFixed(0),'s · controlou o chefe',v.dono.toFixed(0),'s')
  if(j.erros.length)console.log('erros na página',[...new Set(j.erros)].slice(0,4))
  assert(pares>=4,'poucos golpes nas duas telas');assert(so.length+livres.length<=2,'golpe que só uma tela viu');assert(A.maior<=2.1&&B.maior<=2.1,'preso tempo demais');for(const v of [A,B])assert(Object.keys(v.levou).length,'uma tela não levou dano nenhum')
  // A Caçada volta duas vezes, também quando ele corre para perto do outro e o comando troca de tela no meio.
  if(mundo==='serra')assert((tipos.zigue2||0)>=2*((tipos.zigue||0)-1)&&tipos.zigue2,'a Caçada não emendou '+JSON.stringify(tipos))
  console.log(mundo+' em dupla: ok')
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,700),j.erros.slice(0,3));process.exitCode=1}finally{await j.fechar();process.exit()}})()
