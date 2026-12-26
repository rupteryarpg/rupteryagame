// Mede a dificuldade de uma dungeon: um herói do nível pedido, com o melhor equipamento até a raridade pedida, luta sozinho no auto farm.
// node ferramentas/luta-dungeon.cjs <mapa 11|12|2|4|6> <classe> <nivel> [minutos=6] [raridade 0 a 5=2]   ·   GRANDES=80 leva 80 poções grandes de vida · COVIL=1 já entra com os três primeiros andares limpos, para medir só o Premier
// DG=1 a 4: a raridade da dungeon (Comum, Incomum, Rara, Épica); sem ele, Épica
// MUNDO=0 a 6 abre a dungeon com um dos sete mundos da ruptura (dungeon.json, visita)
// OLHO=1 mostra o que ele faz a cada 5 s
const {iniciar}=require('../servidor/teste/jogo.cjs')
const mapa=+process.argv[2],classe=process.argv[3],nivel=+process.argv[4],MIN=+(process.argv[5]||6),RAR=+(process.argv[6]||2)
;(async()=>{const j=await iniciar({}),p=j.pagina,sql=j.banco.sql,eu=()=>j.contas[0].id;p.setDefaultTimeout(20000);const ate=(f,a,ms=20000)=>p.waitForFunction(f,a,{timeout:ms,polling:200})
 const onde=()=>p.evaluate(()=>[Frontier.huntAt(p).key,p.gx,p.gy-Frontier.huntAt(p).base]);const linhas=[];const diz=s=>{linhas.push(s)}
 try{
  await sql(`update rp_pixel_private.cat_config set valor=valor||'{"chance":100,"abertaMin":30}'||jsonb_build_object('raridades',$1::jsonb) where chave='dungeons'`,[JSON.stringify([1,2,3,4].map(r=>r===+(process.env.DG||4)?100:0))])
  // MUNDO=0 a 6: a dungeon vem com um dos sete mundos da ruptura; sem ele, só a dungeon própria do mapa
  await sql(`create or replace function rp_pixel_private.dungeon_mundo(p_mapa int,p_janela bigint) returns int language sql stable set search_path='' as $$select ${process.env.MUNDO?+process.env.MUNDO:'null::int'}$$`)
  await j.entrar(p,classe,'Luta')
  const h=await p.evaluate(([L,R])=>{const c=classes.find(c=>c.id===p.c.id),eq={};p.level=L;for(const s of Object.keys(Armory.slots)){if(s==='bag'||s==='loot'||s==='extra')continue;const l=rupteryaRPG.items.filter(i=>i.slot===s&&i.minLevel<=L&&i.rank<=R&&!i.premium&&!i.dropSource&&(!i.allowed||i.allowed.includes(c.id))).sort((a,b)=>b.level-a.level||b.rank-a.rank);if(l.length)eq[s]=l[0].id}
   rupteryaRPG.stats();rupteryaRPG.restore({equipment:eq,bag:[]});const ok=rupteryaRPG.equipment();return {eq:Object.fromEntries(Object.entries(ok).filter(([,v])=>v)),pocoes:POCOES}},[nivel,RAR])
  const bolsa=[];for(const t of ['vida','mana'])for(const id of h.pocoes[t])if(id!=='pocoes')for(let k=0;k<(t==='mana'?20:id===h.pocoes.vida.at(-1)?+(process.env.GRANDES||12):12);k++)bolsa.push(id)
  await sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||$1::jsonb),rev=rev+1 where user_id=$3`,[JSON.stringify({level:nivel,xp:0,pots:100,equipment:{...h.eq,bag:'mochila-de-couro'},bag:bolsa,gold:5000}),classe,eu()])
  await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,classe);await ate(L=>p.level===L,nivel)
  await p.waitForTimeout(1200);await p.evaluate(()=>{p.hp=p.maxhp;p.mp=p.maxmp});diz(`${classe} nível ${nivel} (poções ${h.pocoes.vida.join('/')}): ${Object.keys(h.eq).length} peças · vida ${await p.evaluate(()=>p.maxhp)} · mana ${await p.evaluate(()=>p.maxmp)} · poder ${await p.evaluate(()=>Armory.meuPoder?.())}`)
  await p.evaluate(i=>Frontier.go(i),mapa);await ate(()=>RPDungeon.estado().entrada);const e=await p.evaluate(()=>{const e=RPDungeon.estado().entrada;return {f:e.f,x:e.x}})
  await j.por(p,e.x-1,mapa*64+(e.f===1?8:32)+2);await ate(()=>!document.querySelector('#rp-dg').hidden);await p.evaluate(()=>RPDungeon.entrar());await ate(()=>RPDungeon.zona(Frontier.huntAt(p).id));await p.waitForTimeout(1500)
  if(process.env.COVIL){const v=await p.evaluate(()=>RPDungeon.estado().corrida.v);await sql(`update rp_pixel_private.olimpo_spawns set hp=null,wakes=now()+interval '1 day',generation=generation+1 where i between $1 and $1+74`,[20000+v*100]);await ate(()=>RPDungeon.vivos(2)===0);await j.por(p,40,(21+v)*64+42);await p.waitForTimeout(600)}
  await p.evaluate(()=>{const l=window.__golpes={p:[],e:[]},d=damagePlayer;damagePlayer=function(n,m){const h=p.hp,r=d.apply(this,arguments);if(p.hp<h)(m?.index%100===75?l.p:l.e).push((h-p.hp)/p.maxhp);return r}})
  const PAS=[[63,3],[63,16],[63,29]],t0=Date.now();let n=0,t=Date.now(),minimo=100,ligado=false
  const pocoes=()=>p.evaluate(()=>p.pots+rupteryaRPG.bag().filter(i=>/pocao|vida|mana/.test(i)).length),q0=await pocoes()
  while(Date.now()-t0<MIN*60000){
   const s=await p.evaluate(()=>({morto:p.dead,hp:Math.round(100*p.hp/p.maxhp),andar:RPDungeon.estado().andar,v:[0,1,2,3].map(RPDungeon.vivos),on:RHUNT.farm().on,premier:RPDungeon.estado().corrida?.premier}))
   if(s.hp<minimo)minimo=s.hp
   if(s.morto){diz(`  morreu no andar ${s.andar+1} aos ${((Date.now()-t0)/1000).toFixed(0)} s · restavam ${s.v[s.andar]} · poções gastas ${q0-await pocoes()}`);break}
   if(s.andar<0){diz('  saiu da dungeon');break}
   if(!s.v[s.andar]){
    diz(`  andar ${s.andar+1} limpo em ${((Date.now()-t)/1000).toFixed(0)} s · vida mínima ${minimo}% · poções gastas ${q0-await pocoes()}`);t=Date.now();minimo=100
    if(s.andar===3){diz(`  VENCEU em ${((Date.now()-t0)/1000).toFixed(0)} s`);break}
    await p.evaluate(()=>RHUNT.desligar());const [x,y]=PAS[s.andar];for(let k=0;k<80&&(await p.evaluate(()=>RPDungeon.estado().andar))===s.andar;k++){await p.evaluate(([x,y])=>{if(p.step)return;target=null;auto=false;const b=Frontier.huntAt(p).base;walkGoal=center(x,b+y);path=pathfind(p,walkGoal,0,true)},[x,y]);await p.waitForTimeout(250)}
    await p.waitForTimeout(600);continue}
   if(!s.on)await p.evaluate(()=>RHUNT.ligar())
   if(process.env.OLHO&&(Date.now()-t0)%5000<600)diz('    '+((Date.now()-t0)/1000).toFixed(0)+'s '+JSON.stringify(await p.evaluate(()=>({st:RHUNT.farm().status,on:RHUNT.farm().on,mp:Math.round(p.mp),hp:Math.round(p.hp),em:[p.gx,p.gy-Frontier.huntAt(p).base],passo:!!p.step,rota:path.length,alvo:target?[target.index%100,target.gx,target.gy-Frontier.huntAt(p).base,target.dead]:null,perto:monsters.filter(m=>!m.dead&&m.index%100<25).map(m=>[m.index%100,m.gx,m.gy-Frontier.huntAt(p).base,Math.round(100*m.hp/m.maxhp),m.aggro?1:0])}))))
   await p.waitForTimeout(500)}
  if(!/VENCEU|morreu|saiu/.test(linhas.at(-1))){const s=await p.evaluate(()=>[RPDungeon.estado().andar,[0,1,2,3].map(RPDungeon.vivos),Math.round(p.hp/p.maxhp*100)]);diz(`  tempo acabou no andar ${s[0]+1} · vivos ${s[1]} · vida ${s[2]}%`)}
  const g=await p.evaluate(()=>__golpes),conta=l=>l.length?l.length+' golpes, média '+(100*l.reduce((a,b)=>a+b)/l.length).toFixed(1)+'% da vida, maior '+(100*Math.max(...l)).toFixed(0)+'%':'nenhum golpe';diz('  apanhou do Premier: '+conta(g.p)+' · dos elites: '+conta(g.e))
  const f=await j.personagem(0,classe);diz(`  servidor: nível ${f.level}, ${f.kills} abates, ouro +${f.gold-5000}`)
 }catch(e){diz('  erro '+String(e.message||e).slice(0,300)+' '+JSON.stringify(j.erros).slice(0,200))}finally{console.log('mapa '+mapa+' · '+linhas.join('\n'));await j.fechar();process.exit(0)}})()
