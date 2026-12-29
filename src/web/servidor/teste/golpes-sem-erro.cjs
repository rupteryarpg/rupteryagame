// Todo golpe de todo chefe, do aviso ao dano, sem erro no navegador. Em 28/12/2026 duas funções com o mesmo nome (`arco`, em efeitos-chefes.js e
// efeitos-pesadelos.js) quebraram o aviso do Cuspe cáustico (Rei Gosma), da Dissonância (Maestro) e do Baltor, e só os relatos dos jogadores mostraram.
// node servidor/teste/golpes-sem-erro.cjs · SO=q_gosma,q_maestro só alguns chefes
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',SO=process.env.SO?.split(',')
;(async()=>{
 const j=await iniciar({trancar:true}),p=j.pagina,falhas=new Set();p.setDefaultTimeout(20000)
 p.on('console',m=>{if(m.type()==='error'&&/Quadro ignorado/.test(m.text()))falhas.add('quadro: '+m.text().split('\n').slice(0,4).join(' | '))})
 try{
  await j.entrar(p,'glad','Prova');await j.banco.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||'{"level":60}'),rev=rev+1 where user_id=$1`,[j.contas[0].id])
  await p.waitForFunction(()=>p.level===60);await p.evaluate(()=>Frontier.go(12));await p.waitForFunction(()=>Frontier.huntAt(p).id===12)
  await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},30);auto=false});await j.por(p,30,await p.evaluate(()=>p.gy)) // no meio do trecho: há chão dos dois lados
  const chefes=await p.evaluate(so=>Object.keys(MOB_TYPES).filter(k=>MOB_TYPES[k].boss&&MOB_TYPES[k].front&&MOB_TYPES[k].skills?.length&&RAW[k]&&(!so||so.includes(k))),SO||null);assert(chefes.length>=(SO?.length||20),'chefes achados: '+chefes.length)
  const golpes=await p.evaluate(l=>Math.max(...l.map(k=>MOB_TYPES[k].skills.length)),chefes);let sairam=0
  // Todos soltam o golpe n ao mesmo tempo, em três lugares: uns de cada lado do herói, no meio do trecho, e outros colados em cada ponta do mapa, onde
  // falta chão de um lado (ali o Eclipse da Fera das Duas Luas quebrava, 29/12/2026).
  for(let n=0;n<golpes;n++){
   const r=await p.evaluate(([l,n])=>{const z=Frontier.huntAt(p),out=[];window.__prova?.forEach(m=>{const i=monsters.indexOf(m);if(i>=0)monsters.splice(i,1)});window.__prova=[]
    l.forEach((id,i)=>{for(const [mx,ax,seq] of [[p.gx+(i%2?3:-3),p.gx,i%4>1?1:0],[2,3,0],[60,60,1]]){const skill=MOB_TYPES[id].skills[n],alvo={...p,gx:ax,x:ax*32+16};if(!skill)return;const m=Ecos.actor(id,{...MOB_TYPES[id],zone:z.id,dev:true,dmg:0,xp:0,gold:0,hp:1e6},mx,p.gy);Object.assign(m,{index:-5000-__prova.length,seconds:Infinity,seq,nextAtk:worldTime+99,nextSkill:worldTime+99,aggro:true});monsters.push(m);__prova.push(m)
     try{const ok=Frontier.castAt(m,mx===2||mx===60?alvo:p,skill);m.nextSkill=m.nextAtk=worldTime+99;out.push([id,skill.type,ok?m.wind.dur:0])}catch(e){m.wind=null;out.push([id,skill.type+' na coluna '+mx,String(e.stack||e).split('\n').slice(0,3).join(' | ')])}}});return out},[chefes,n])
   for(const [id,tipo,d] of r)if(typeof d==='string')falhas.add(id+' · '+tipo+': '+d);else if(d)sairam++
   await p.waitForTimeout(1000*Math.max(1,...r.map(q=>+q[2]||0))+900)
  }
  assert.deepEqual([...falhas],[],'golpe com erro');console.log('ok ·',sairam,'golpes de',chefes.length,'chefes, do aviso ao dano, sem erro')
 }finally{await j.fechar()}
 process.exit(0)
})().catch(e=>{console.error(e.message);process.exit(1)})
