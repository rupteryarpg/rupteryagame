// Mede a dificuldade de uma dungeon para uma party: os heróis lutam no auto farm, cada um com o melhor equipamento até a raridade pedida.
// node ferramentas/luta-dungeon-party.cjs <mapa 11|12|2|4|6> <classe:nivel,classe:nivel,...> [minutos=6] [raridade 0 a 5=3]   ·   GRANDES=60: poções grandes de vida de cada um · DG=1 a 4: a raridade da dungeon (sem ele, Épica)
// Um herói só: luta-dungeon.cjs, que também mede golpe por golpe. Aqui importa se passam, em quanto tempo e quem cai.
const {iniciar}=require('../servidor/teste/jogo.cjs')
const mapa=+process.argv[2],H=process.argv[3].split(',').map(x=>x.split(':')).map(([c,n])=>({c,n:+n})),MIN=+(process.argv[4]||6),RAR=+(process.argv[5]||3),espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{const j=await iniciar({}),sql=j.banco.sql,P='rp_pixel_private.',linhas=[],diz=s=>linhas.push(s),ate=(q,f,a,ms=25000)=>q.waitForFunction(f,a,{timeout:ms,polling:200})
 try{
  await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{visita,chance}','0')||'{"chance":100,"abertaMin":30}'||jsonb_build_object('raridades',$1::jsonb) where chave='dungeons'`,[JSON.stringify([1,2,3,4].map(r=>r===+(process.env.DG||4)?100:0))])
  for(const [k,h] of H.entries()){
   const q=h.q=k?await j.aba(k):j.pagina;q.setDefaultTimeout(25000);await j.entrar(q,h.c,'Heroi '+'ABCDEFGH'[k])
   const e=await q.evaluate(([L,R])=>{const c=classes.find(c=>c.id===p.c.id),eq={};p.level=L;for(const s of Object.keys(Armory.slots)){if(s==='bag'||s==='loot'||s==='extra')continue;const l=rupteryaRPG.items.filter(i=>i.slot===s&&i.minLevel<=L&&i.rank<=R&&!i.premium&&!i.dropSource&&(!i.allowed||i.allowed.includes(c.id))).sort((a,b)=>b.level-a.level||b.rank-a.rank);if(l.length)eq[s]=l[0].id}
    rupteryaRPG.stats();rupteryaRPG.restore({equipment:eq,bag:[]});return {eq:Object.fromEntries(Object.entries(rupteryaRPG.equipment()).filter(([,v])=>v)),pocoes:POCOES}},[h.n,RAR])
   const bolsa=[];for(const t of ['vida','mana'])for(const id of e.pocoes[t])if(id!=='pocoes')for(let i=0;i<(t==='mana'?20:id===e.pocoes.vida.at(-1)?+(process.env.GRANDES||60):12);i++)bolsa.push(id)
   await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||$1::jsonb),rev=rev+1 where user_id=$3`,[JSON.stringify({level:h.n,xp:0,pots:100,equipment:{...e.eq,bag:'mochila-de-couro'},bag:bolsa,gold:5000}),h.c,j.contas[k].id])
   await q.evaluate(()=>document.querySelector('#rp-logout').click());await q.waitForSelector('body[data-cover]');await j.entrar(q,h.c);await ate(q,L=>p.level===L,h.n);h.min=100}
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const k of H.keys())await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,j.contas[k].id])
  for(const [k,h] of H.entries()){const q=h.q;await ate(q,()=>RPWorld.party());await q.evaluate(()=>{p.hp=p.maxhp;p.mp=p.maxmp});await q.evaluate(i=>Frontier.go(i),mapa);await ate(q,()=>RPDungeon.estado().entrada);const e=await q.evaluate(()=>{const e=RPDungeon.estado().entrada;return {f:e.f,x:e.x}})
   await j.por(q,e.x-1,mapa*64+(e.f===1?8:32)+2,k);await ate(q,()=>!document.querySelector('#rp-dg').hidden);await q.evaluate(()=>RPDungeon.entrar());await ate(q,()=>RPDungeon.zona(Frontier.huntAt(p).id));h.vida=await q.evaluate(()=>p.maxhp)}
  diz(H.map(h=>h.c+' '+h.n+' (vida '+h.vida+')').join(' + ')+' · monstros do nível '+await H[0].q.evaluate(()=>[0,25,50,76,75].map(i=>monsters.find(m=>m.index%100===i).cfg.level).join(', ')))
  const PAS=[[63,3],[63,16],[63,29]],t0=Date.now(),seg=()=>((Date.now()-t0)/1000).toFixed(0);let limpo=0,fim=''
  while(!fim&&Date.now()-t0<MIN*60000){
   for(const h of H){if(h.morto)continue;const q=h.q,s=await q.evaluate(()=>({morto:p.dead,hp:Math.round(100*p.hp/p.maxhp),andar:RPDungeon.estado().andar,v:[0,1,2,3].map(RPDungeon.vivos),on:RHUNT.farm().on,passo:!!p.step,rota:path.length}))
    h.min=Math.min(h.min,s.hp);if(s.morto||s.andar<0){h.morto=true;diz(`  ${h.c} ${h.n} caiu no andar ${limpo+1} aos ${seg()} s`);continue}
    while(limpo<4&&!s.v[limpo]){diz(`  andar ${limpo+1} limpo aos ${seg()} s · vida mínima até aqui ${H.map(x=>x.morto?'caiu':x.min+'%').join(', ')}`);limpo++}
    if(limpo===4){fim='VENCERAM em '+seg()+' s, '+H.filter(x=>!x.morto).length+' de '+H.length+' de pé';break}
    if(s.andar<limpo){if(s.on)await q.evaluate(()=>RHUNT.desligar());if(!s.passo&&!s.rota){const [x,y]=PAS[s.andar];await q.evaluate(([x,y])=>{target=null;auto=false;const b=Frontier.huntAt(p).base;walkGoal=center(x,b+y);path=pathfind(p,walkGoal,0,true)},[x,y])}}
    else if(!s.on)await q.evaluate(()=>RHUNT.ligar())}
   if(H.every(h=>h.morto))fim='todos caíram aos '+seg()+' s, no andar '+(limpo+1)
   await espera(300)}
  if(!fim)fim='tempo acabou no andar '+(limpo+1)+' · vivos '+JSON.stringify(await H[0].q.evaluate(()=>[0,1,2,3].map(RPDungeon.vivos)))
  diz('  '+fim)
 }catch(e){diz('  erro '+String(e.message||e).slice(0,300)+' '+JSON.stringify(j.erros).slice(0,200))}finally{console.log('mapa '+mapa+' · '+linhas.join('\n'));await j.fechar();process.exit(0)}})()
