// Mede a dificuldade da ruptura de uma quest: um herói do nível dela, com peças até a raridade pedida, faz o caminho inteiro sozinho no auto farm.
// node ferramentas/luta-quest.cjs <quest> <classe> [raridade 0 a 5=1] [minutos=8]   ·   ESQUIVA=1 sai dos golpes do chefe · POCOES=12 de cada · NIVEL=n outro nível
// PREMIOS=1 veste também o que as quests de antes já pagaram.
// CHEFE=1 vai direto ao chefe, com os três primeiros trechos já limpos: mede só a luta dele.
// Monte antes com QUESTS_SEM_SELO=1 node build.cjs se a quest ainda não tem o selo do revisor.
const {iniciar}=require('../servidor/teste/jogo.cjs'),G=require('../quests.json')
const [,,quest,classe,R='1',MI='8']=process.argv,Q=G.lista.find(q=>q.id===quest),nivel=+(process.env.NIVEL||Q.nivel),RAR=+R,MIN=+MI,POC=+(process.env.POCOES||12),passo=Q.passos.findIndex(s=>s.t==='ruptura'),mapa=Q.passos[passo].mapa,M=G.mapas[mapa],P='rp_pixel_private.'
;(async()=>{const j=await iniciar({}),p=j.pagina,sql=j.banco.sql,eu=()=>j.contas[0].id;p.setDefaultTimeout(20000);const ate=(f,a,ms=20000)=>p.waitForFunction(f,a,{timeout:ms,polling:200}).catch(async()=>{throw Error('esperou '+String(f).slice(0,90)+' '+JSON.stringify(await p.evaluate(()=>({nivel:p?.level,lugar:Frontier.huntAt(p)?.id,quests:RPQuests.estado().minhas,bichos:monsters.length,corrida:RPDungeon.estado().corrida,vivo:RPWorld.live()}))))}),linhas=[],diz=s=>linhas.push(s)
 try{
  await j.entrar(p,classe,'Luta')
  const h=await p.evaluate(([L,R,PR])=>{const c=classes.find(c=>c.id===p.c.id),eq={};p.level=L;for(const s of Object.keys(Armory.slots)){if(s==='bag'||s==='loot'||s==='extra')continue;const l=rupteryaRPG.items.filter(i=>i.slot===s&&(PR&&i.source==='quest'&&i.minLevel<L||i.minLevel<=L&&i.rank<=R&&!i.premium&&!i.dropSource)&&(!i.allowed||i.allowed.includes(c.id))).sort((a,b)=>b.level-a.level||b.rank-a.rank);if(l.length)eq[s]=l[0].id}
   rupteryaRPG.stats();rupteryaRPG.restore({equipment:eq,bag:[]});const ok=rupteryaRPG.equipment();return {eq:Object.fromEntries(Object.entries(ok).filter(([,v])=>v)),pocoes:POCOES}},[nivel,RAR,!!process.env.PREMIOS])
  const bolsa=[];for(const t of ['vida','mana'])for(const i of h.pocoes[t])if(i!=='pocoes')for(let k=0;k<POC;k++)bolsa.push(i)
  await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||$1::jsonb),rev=rev+1 where user_id=$3`,[JSON.stringify({level:nivel,xp:0,pots:POC,equipment:{...h.eq,bag:'mochila-de-couro'},bag:bolsa,gold:0}),classe,eu()])
  await sql(`insert into ${P}quests(user_id,heroi,quest,passo,conta) values($1,$2,$3,$4,'{}') on conflict do nothing`,[eu(),classe,quest,passo])
  await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,classe);await ate(L=>p.level===L,nivel);await ate(q=>RPQuests.estado().minhas[q],quest);await p.waitForTimeout(900)
  diz(`${classe} nível ${nivel}, ${Object.keys(h.eq).length} peças até raridade ${RAR} · vida ${await p.evaluate(()=>p.maxhp)} · mana ${await p.evaluate(()=>p.maxmp)} · arma ${await p.evaluate(id=>{const i=rupteryaRPG.items.find(i=>i.id===id);return i?i.name+' nv '+i.minLevel+' '+JSON.stringify(i.stats||{atk:i.atk}).slice(0,60):'nenhuma'},h.eq.weapon)}`)
  await p.evaluate(async q=>{await RPWorld.passa('quest',{acao:'entrar',quest:q},r=>RPDungeon.abre(r.dungeon))},quest);await ate(()=>RPDungeon.zona(Frontier.huntAt(p)?.id)&&monsters.length>=8);await p.waitForTimeout(1500)
  if(process.env.CHEFE){const v=(await sql(`select vaga from ${P}dungeons where mapa=$1 and fecha>now() order by aberta desc limit 1`,[mapa]))[0].vaga;await sql(`update ${P}olimpo_spawns set hp=null,wakes=now()+interval '1 day',generation=generation+1 where i between $1::int and $1::int+74`,[20000+v*100]);await sql(`update ${P}dungeons set solto=true where mapa=$1 and vaga=$2`,[mapa,v])
   const c=await p.evaluate(()=>{const m=monsters.find(m=>m.cfg.boss);return {x:m.home.gx,y:m.home.gy}});await j.por(p,c.x+12,c.y);await p.waitForTimeout(1500)}
  const PAS=[[63,3],[63,16],[63,29]],pocoes=()=>p.evaluate(()=>(p.pots||0)+rupteryaRPG.bag().filter(i=>/pocao|vida|mana/.test(i)).length),q0=await pocoes(),t0=Date.now();let t=t0,minimo=100
  if(process.env.ESQUIVA)await p.evaluate(()=>{window.__fuga=0;setInterval(()=>{
   const b=monsters.find(m=>m.cfg.boss&&!m.dead);if(!b||p.dead||RPDungeon.estado().andar!==3)return;const m=b,w=b.wind;if(!w){if(worldTime>__fuga&&!RHUNT.farm().on)RHUNT.ligar();return}
   const fim=w.fases.map(f=>({f,h:w.from+f.t,s:new Set(f.casas.map(c=>c.gx+','+c.gy))})).filter(x=>x.h>worldTime-.05),passo=.305,aqui=p.gx+','+p.gy,ruim=(k,quando)=>fim.some(x=>x.h>=quando&&x.s.has(k))
   if(!ruim(aqui,worldTime)){if(worldTime>__fuga&&!RHUNT.farm().on&&tileDistance(p,m)<=2)RHUNT.ligar();return}let melhor=null
   // caminho de verdade, em volta do chefe: a casa a salvo que ele alcança primeiro
   const visto=new Map([[aqui,0]]),fila=[[p.gx,p.gy,0]],cheia=new Set(monsters.filter(o=>!o.dead).map(o=>o.gx+','+o.gy))
   while(fila.length&&!melhor){fila.sort((a,b)=>a[2]-b[2]);const [gx,gy,d]=fila.shift(),k=gx+','+gy;if(d&&!ruim(k,worldTime+d*passo)){melhor={d,gx,gy};break}
    for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const c=[gx+x,gy+y],q=c.join(),e=d+(x&&y?1.5:1);if(!x&&!y||e>9||cheia.has(q)||!walkable(...c)||visto.get(q)<=e)continue;visto.set(q,e);fila.push([...c,e])}}
   if(melhor)(window.__log??=[]).push([+worldTime.toFixed(2),w.skill.type,+(w.from).toFixed(2),aqui,m.gx+','+m.gy,melhor.gx+','+melhor.gy,+melhor.d.toFixed(1),!!p.step,p.hp|0]);else (window.__log??=[]).push([+worldTime.toFixed(2),w.skill.type,'sem saida',aqui]);if(melhor&&!p.step){if(RHUNT.farm().on)RHUNT.desligar();auto=false;target=null;walkGoal=center(melhor.gx,melhor.gy);path=pathfind(p,walkGoal,0,true);__fuga=worldTime+melhor.d*passo+.3}},60)})
  let golpes=null
  while(Date.now()-t0<MIN*60000){
   const s=await p.evaluate(()=>({morto:p.dead,hp:Math.round(100*p.hp/p.maxhp),andar:RPDungeon.estado().andar,v:[0,1,2,3].map(RPDungeon.vivos),on:RHUNT.farm().on,ponto:RPQuests.ponto?.()?.rotulo,solto:RPDungeon.estado().corrida?.solto,golpe:!!monsters.find(m=>m.cfg.boss&&m.wind)}))
   if(s.hp<minimo)minimo=s.hp
   if(s.morto){diz(`  morreu no trecho ${s.andar+1} aos ${((Date.now()-t0)/1000).toFixed(0)} s · restavam ${s.v[s.andar]} · poções gastas ${q0-await pocoes()} · chefe com ${await p.evaluate(()=>{const m=monsters.find(m=>m.cfg.boss);return m?Math.round(100*m.hp/m.maxhp):0})}%`);break}
   if(s.andar<0){diz('  saiu da ruptura');break}
   if(!s.v[s.andar]){
    diz(`  trecho ${s.andar+1} limpo em ${((Date.now()-t)/1000).toFixed(0)} s · vida mínima ${minimo}% · poções gastas ${q0-await pocoes()}`);t=Date.now();minimo=100
    if(s.andar===3){diz(`  VENCEU em ${((Date.now()-t0)/1000).toFixed(0)} s`);break}
    await p.evaluate(()=>RHUNT.desligar())
    if(M.preso?.n===s.andar&&!s.solto){const r=await p.evaluate(async([x,y,q])=>{const b=Frontier.huntAt(p).base;let ultimo;for(let k=0;k<60;k++){if(Math.abs(p.gx-x)>1||Math.abs(p.gy-b-y)>1){if(!p.step){target=null;auto=false;walkGoal=center(x-1,b+y+1);path=pathfind(p,walkGoal,0,true)}await new Promise(ok=>setTimeout(ok,250));continue}const r=await RPWorld.doing('quest',{acao:'soltar',quest:q});if(!r.erro){RPDungeon.estado().corrida.solto=true;return 'soltou o preso'}ultimo=r.erro;await new Promise(ok=>setTimeout(ok,400))}return 'não soltou: '+ultimo},[M.preso.x,M.preso.y,quest]);diz('  '+r)}
    const [x,y]=PAS[s.andar];for(let k=0;k<100&&(await p.evaluate(()=>RPDungeon.estado().andar))===s.andar;k++){await p.evaluate(([x,y])=>{if(p.step)return;target=null;auto=false;const b=Frontier.huntAt(p).base;walkGoal=center(x,b+y);path=pathfind(p,walkGoal,0,true)},[x,y]);await p.waitForTimeout(250)}
    await p.waitForTimeout(600);t=Date.now();continue}
   if(s.andar===3&&!golpes){golpes=[];await p.evaluate(()=>{window.__dano=[];let v=p.hp;setInterval(()=>{const m=monsters.find(m=>m.cfg.boss);if(m?.wind)window.__ult=[m.wind.skill?.type,worldTime];if(p.hp<v-1)__dano.push([m?.wind?.skill?.type||(window.__ult&&worldTime-__ult[1]<.6?__ult[0]:'mordida'),Math.round(v-p.hp)]);v=p.hp},40)})}
   if(!s.on&&!(process.env.ESQUIVA&&s.andar===3))await p.evaluate(()=>RHUNT.ligar())
   await p.waitForTimeout(300)}
  if(!/VENCEU|morreu|saiu/.test(linhas.at(-1))){const s=await p.evaluate(()=>[RPDungeon.estado().andar,[0,1,2,3].map(RPDungeon.vivos),Math.round(p.hp/p.maxhp*100),monsters.filter(m=>m.cfg.boss).map(m=>Math.round(100*m.hp/m.maxhp))]);diz(`  tempo acabou no trecho ${s[0]+1} · vivos ${s[1]} · vida ${s[2]}% · chefe ${s[3]}%`)}
  const d=await p.evaluate(()=>window.__dano||[]),r={};for(const [k,v] of d)(r[k]??=[]).push(v);if(d.length)diz('  dano levado do chefe: '+Object.entries(r).map(([k,v])=>`${k} ${v.length}x, maior ${Math.max(...v)}`).join(' · '))
  if(process.env.OLHO)for(const l of await p.evaluate(()=>window.__log||[]))diz('    '+JSON.stringify(l))
  if(j.erros.length)diz('  erros na página: '+[...new Set(j.erros)].slice(0,3).join(' / ').slice(0,400))
  const f=await j.personagem(0,classe);diz(`  servidor: nível ${f.level}, ${f.kills} abates, ouro ${f.gold}`)
 }catch(e){diz('  erro '+String(e.message||e).slice(0,300)+' '+JSON.stringify(j.erros).slice(0,200))}finally{console.log(quest+' · '+linhas.join('\n'));await j.fechar();process.exit(0)}})()
