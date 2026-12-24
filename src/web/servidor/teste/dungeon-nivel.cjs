// Dungeon no nível de quem entra, no jogo rodando: abaixo do nível mínimo ela não aparece nem abre; numa party de níveis diferentes, cada um
// enfrenta os mesmos monstros no seu nível, a vida que um tira o outro vê, e cada um ganha pelo seu.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.'
const G=JSON.parse(fs.readFileSync(path.join(__dirname,'../../dungeon.json'),'utf8')),espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const j=await iniciar({trancar:true}),sql=j.banco.sql,a=j.pagina,ate=(q,f,x,ms=20000)=>q.waitForFunction(f,x,{timeout:ms,polling:100})
 try{
  await sql(`update ${P}cat_config set valor=valor||'{"chance":100,"abertaMin":30}' where chave='dungeons'`)
  await j.entrar(a,'monk','Novato');const b=await j.aba(1);for(const q of [a,b])q.setDefaultTimeout(20000);await j.entrar(b,'glad','Veterano')
  const nivel=async(q,k,classe,n)=>{await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||jsonb_build_object('level',$3::int,'xp',0)),rev=rev+1 where user_id=$1`,[j.contas[k].id,classe,n])
   await q.evaluate(()=>{p.batalhaEm=null;document.querySelector('#rp-logout').click()});await q.waitForSelector('body[data-cover]');await j.entrar(q,classe);await ate(q,n=>p.level===n,n);await q.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},40)})}
  const dg=(q,acao)=>q.evaluate(acao=>RPWorld.doing('dungeon',{acao}),acao),heroi=(k,c)=>j.personagem(k,c)
  // 1. Um nível antes de abrir: nada no mapa, e o servidor recusa mesmo com o herói na porta.
  await nivel(a,0,'monk',G.nivelMin-1);await a.evaluate(()=>Frontier.go(12));await espera(2500);assert.equal(await a.evaluate(()=>RPDungeon.estado().entrada),null,'entrada à vista antes do nível '+G.nivelMin)
  const e=(await sql(`select * from ${P}dungeon_entrada(12,now())`))[0],casa=e.coluna,linha=(e.faixa===1?8:32)+2;await j.por(a,casa-1,768+linha,0);assert.equal((await dg(a,'entrar')).erro,'nivel')
  // 2. Party do nível 30 com o nível 100, pela mesma porta: a mesma dungeon.
  await nivel(a,0,'monk',G.nivelMin);await nivel(b,1,'glad',100)
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const c of j.contas)await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,c.id]);for(const q of [a,b])await ate(q,()=>RPWorld.party())
  for(const [k,q] of [a,b].entries()){await q.evaluate(()=>Frontier.go(12));await ate(q,()=>RPDungeon.estado().entrada);await j.por(q,casa-1,768+linha,k);await ate(q,()=>!document.querySelector('#rp-dg').hidden);await q.evaluate(()=>RPDungeon.entrar());await ate(q,()=>RPDungeon.zona(Frontier.huntAt(p).id)&&monsters.length===28)}
  const [va,vb]=await Promise.all([a,b].map(q=>q.evaluate(()=>RPDungeon.estado().corrida.v)));assert.equal(va,vb,'a party caiu em dungeons diferentes');const vaga=20000+va*100
  // Cada um vê os monstros no seu nível, com a vida, o dano, o XP e as defesas da ficha que o servidor usa.
  const ver=q=>q.evaluate(()=>monsters.map(m=>({i:m.index%100,id:m.id,n:m.cfg.level,hp:m.maxhp,dmg:m.cfg.dmg,def:rupteryaRPG.monsterTypes[m.cfg.ficha].def,mdef:rupteryaRPG.monsterTypes[m.cfg.ficha].mdef})).sort((x,y)=>x.i-y.i)),tela=[await ver(a),await ver(b)]
  for(const [k,nv] of [[0,G.nivelMin],[1,100]])for(const m of tela[k]){const d=G.degraus[m.i===75?4:Math.floor(m.i/25)];assert.equal(m.n,nv+d,m.id+' no nível errado')
   const [s]=await sql(`select (x.m).nivel,(x.m).def,(x.m).mdef from (select ${P}bicho_no_nivel(c,${P}dungeon_nivel($1,$2,$3)) m from ${P}cat_criaturas c where id=$4) x`,[j.contas[k].id,k?'glad':'monk',vaga+m.i,m.id]);assert.deepEqual([m.n,m.def,m.mdef],[s.nivel,s.def,s.mdef],m.id+': jogo e servidor diferentes')}
  assert(tela[1].every((m,n)=>m.hp>tela[0][n].hp*2&&m.dmg>tela[0][n].dmg*2),'o veterano não enfrentou monstros mais fortes')
  // 3. A vida que um tira aparece na mesma fração para o outro, e cada um ganha pelo seu nível.
  for(const q of [a,b])await q.evaluate(()=>{for(const m of monsters)m.speed=0})
  await sql(`update ${P}olimpo_spawns set hp=maxhp*.5 where i=$1`,[vaga]);await espera(1500);const fr=await Promise.all([a,b].map(q=>q.evaluate(()=>{const m=monsters.find(m=>m.index%100===0);return m.hp/m.maxhp})));for(const f of fr)assert(Math.abs(f-.5)<.06,'vida diferente nas duas telas: '+fr)
  const antes=[await heroi(0,'monk'),await heroi(1,'glad')];await sql(`update ${P}olimpo_spawns set maxhp=4,hp=null where i=$1`,[vaga])
  await Promise.all([a,b].map((q,k)=>j.por(q,k?12:13,(21+va)*64+3,k)));for(const q of [a,b])await q.evaluate(()=>{target=monsters.find(m=>m.index%100===0);auto=true})
  await Promise.all([a,b].map(q=>ate(q,()=>monsters.find(m=>m.index%100===0).dead,null,30000)));await espera(2500)
  const depois=[await heroi(0,'monk'),await heroi(1,'glad')],xp=depois.map((h,k)=>h.xp-antes[k].xp),mortes=depois.map((h,k)=>h.kills-antes[k].kills);assert(mortes[0]===1&&mortes[1]===1,'os dois ganham o abate: '+mortes);assert(xp[1]>xp[0]*1.6,'cada um ganha pelo seu nível: '+xp)
  // 4. O Premier: o mesmo monstro, um pouco acima de cada um.
  const pr=tela.map(l=>l.find(m=>m.i===75));assert.deepEqual(pr.map(m=>m.n),[G.nivelMin+G.degraus[4],100+G.degraus[4]])
  assert.deepEqual(j.erros,[]);console.log('dungeon no nível de cada um: ok · nível',G.nivelMin,'e 100 na mesma · Premier',pr.map(m=>'nível '+m.n+' vida '+Math.round(m.hp)+' dano '+m.dmg).join(' e '),'· XP do mesmo elite',xp.join(' e '))
 }finally{await j.fechar()}
 process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
