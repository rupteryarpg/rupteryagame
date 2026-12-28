// Dungeon no nível do mais alto da party e com raridade, no jogo rodando: abaixo do nível mínimo ela não aparece nem abre; a entrada já diz a raridade; numa
// party de níveis diferentes, todos enfrentam os mesmos monstros, de 80% a 100% do nível mais alto entre os que entraram, no grau da raridade (Branco, Azul,
// Vermelho ou Premier), com o chefe mais forte na Épica. Cada pessoa que entra muda o dano, a XP e o nível também na tela de quem já estava dentro, e a vida
// que o monstro perdeu continua perdida. A vida que um tira o outro vê, e cada um ganha.
// Uso: RAR=1 a 4 node servidor/teste/dungeon-nivel.cjs [níveis, do primeiro a entrar ao último]   ·   sem nada: Épica, 50 100
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.'
const NV=process.argv.slice(2).map(Number).filter(Boolean),NIVEIS=NV.length?NV:[50,100],CL=['monk','glad','arch'].slice(0,NIVEIS.length),TOPO=Math.max(...NIVEIS),RAR=+(process.env.RAR||4),VIDA=[1,1.6,2.2,3.4,5.5],DANO=[1,1.2,1.45,1.85,2.6],XP=[1,1.4,1.9,2.7,4],NOME=['','Comum','Incomum','Rara','Épica'][RAR],ANDAR=['','Elite Branco','Elite Azul','Elite Vermelho','Premier'][RAR],forca=n=>1+G.party.dano[n-1]/100,perto=(a,b,m)=>assert(Math.abs(a/b-1)<.012,m+': '+a+' e não '+b)
const G=JSON.parse(fs.readFileSync(path.join(__dirname,'../../dungeon.json'),'utf8')),espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const j=await iniciar({trancar:true}),sql=j.banco.sql,a=j.pagina,ate=(q,f,x,ms=20000)=>q.waitForFunction(f,x,{timeout:ms,polling:100})
 try{
  await sql(`update ${P}cat_config set valor=valor||'{"chance":100,"abertaMin":30}'||jsonb_build_object('raridades',$1::jsonb) where chave='dungeons'`,[JSON.stringify([1,2,3,4].map(r=>r===RAR?100:0))])
  await j.entrar(a,'monk','Novato');const abas=[a];for(let k=1;k<CL.length;k++){const q=await j.aba(k);abas.push(q);await j.entrar(q,CL[k],['','Veterano','Arqueira'][k])}for(const q of abas)q.setDefaultTimeout(20000)
  const nivel=async(q,k,classe,n)=>{await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||jsonb_build_object('level',$3::int,'xp',0)),rev=rev+1 where user_id=$1`,[j.contas[k].id,classe,n])
   await q.evaluate(()=>{p.batalhaEm=null;document.querySelector('#rp-logout').click()});await q.waitForSelector('body[data-cover]');await j.entrar(q,classe);await ate(q,n=>p.level===n,n);await q.evaluate(()=>{damagePlayer=()=>false})} // sem apanhar: aqui se mede o monstro, não a luta
  const dg=(q,acao)=>q.evaluate(acao=>RPWorld.doing('dungeon',{acao}),acao),heroi=(k,c)=>j.personagem(k,c)
  // 1. Um nível antes de abrir: nada no mapa, e o servidor recusa mesmo com o herói na porta.
  await nivel(a,0,'monk',G.nivelMin-1);await a.evaluate(()=>Frontier.go(12));await espera(2500);assert.equal(await a.evaluate(()=>RPDungeon.estado().entrada),null,'entrada à vista antes do nível '+G.nivelMin)
  const e=(await sql(`select * from ${P}dungeon_entrada(12,now())`))[0],casa=e.coluna,linha=(e.faixa===1?8:32)+2;await j.por(a,casa-1,768+linha,0);assert.equal((await dg(a,'entrar')).erro,'nivel')
  // 2. Party de níveis diferentes, pela mesma porta: a mesma dungeon.
  for(const [k,q] of abas.entries())await nivel(q,k,CL[k],NIVEIS[k])
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const c of j.contas.slice(0,CL.length))await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,c.id]);for(const q of abas)await ate(q,()=>RPWorld.party())
  for(const q of abas)await q.evaluate(()=>{RPWorld.lugares=()=>null}) // aqui cada um entra na sua vez: ninguém é levado pelo líder (segue-lider.js)
  const ver=q=>q.evaluate(()=>monsters.map(m=>({i:m.index%100,id:m.id,n:m.cfg.level,hp:m.maxhp,f:m.hp/m.maxhp,dmg:m.cfg.dmg,elite:m.cfg.elite||0,boss:!!m.cfg.boss,golpe:m.cfg.golpe,comum:Ecos.balance({...Frontier.noNivel(m.id,m.cfg.level),zone:m.cfg.zone}).dmg,def:rupteryaRPG.monsterTypes[m.cfg.ficha].def,mdef:rupteryaRPG.monsterTypes[m.cfg.ficha].mdef})).sort((x,y)=>x.i-y.i))
  const nivelDe=(topo,i)=>Math.round(topo*G.niveis[i===75?4:Math.floor(i/25)]/100),topoAte=k=>Math.max(...NIVEIS.slice(0,k+1)),subidas=[];let vaga
  for(const [k,q] of abas.entries()){
   await q.evaluate(()=>Frontier.go(12));await ate(q,()=>RPDungeon.estado().entrada);await j.por(q,casa-1,768+linha,k);await ate(q,()=>!document.querySelector('#rp-dg').hidden)
   if(!k){await q.evaluate(()=>RPDungeon.janela());const t=await q.textContent('#rp-dg-janela');assert.match(t,/No nível do mais alto da party/);assert(t.includes('Dungeon '+NOME)&&t.includes('Andar 1 · '+ANDAR)&&t.includes(RAR===4?'Fundo · Chefe Premier':'Fundo · Chefe'),t)}
   await q.evaluate(()=>RPDungeon.entrar());await ate(q,()=>RPDungeon.zona(Frontier.huntAt(p).id)&&monsters.length===28)
   if(!k){vaga=20000+100*await q.evaluate(()=>RPDungeon.estado().corrida.v);await q.evaluate(()=>{for(const m of monsters)m.speed=0});await sql(`update ${P}olimpo_spawns set hp=maxhp*.5 where i=$1`,[vaga]);await ate(q,()=>{const m=monsters.find(m=>m.index%100===0);return Math.abs(m.hp/m.maxhp-.5)<.06})}
   // Todos os que já entraram passam para o nível do mais alto, sem perder a vida que o monstro já tinha perdido.
   for(const o of abas.slice(0,k+1)){await ate(o,n=>monsters.find(m=>m.index%100===75).cfg.level===n,topoAte(k));await ate(o,()=>{const m=monsters.find(m=>m.index%100===0);return Math.abs(m.hp/m.maxhp-.5)<.06})}
   const f=(await ver(a)).find(m=>m.i===0),[c]=await sql(`select (${P}bicho_no_nivel(c,$2)).vida from ${P}cat_criaturas c where id=$1`,[f.id,f.n]);perto(f.hp,c.vida*VIDA[RAR],'vida com '+(k+1));perto(f.dmg,f.comum*DANO[RAR]*forca(k+1),'dano com '+(k+1))
   subidas.push((await ver(a)).filter(m=>[0,75].includes(m.i)).map(m=>m.n).join(' a '))
  }
  const v=await Promise.all(abas.map(q=>q.evaluate(()=>RPDungeon.estado().corrida.v)));assert(v.every(x=>x===v[0]),'a party caiu em dungeons diferentes');const va=v[0]
  // A mesma tela para todos: nível, vida, dano e grau. E a mesma ficha que o servidor usa, para cada um.
  const tela=[];for(const q of abas)tela.push((await ver(q)).map(({f,...m})=>m));for(const l of tela.slice(1))assert.deepEqual(l,tela[0],'monstros diferentes nas telas')
  for(const m of tela[0]){assert.equal(m.n,nivelDe(TOPO,m.i),m.id+' no nível errado');assert(m.n>=Math.round(TOPO*.8)&&m.n<=TOPO)
   const F=forca(CL.length),E=m.i===75&&RAR===4?G.chefeEpico:{vida:1,dano:1};if(m.i===75)assert(m.boss&&m.golpe>=F*E.dano-.001&&m.golpe<=F*E.dano*G.danoPremier[1]+.001,'golpe do chefe '+m.golpe);else{assert.equal(m.elite,RAR,m.id+' no grau errado');perto(m.dmg,m.comum*DANO[RAR]*F,m.id+', dano')}
   for(const k of CL.keys()){const [s]=await sql(`select (x.m).nivel,(x.m).vida,${P}dungeon_vida($3)::float vezes,(x.m).def,(x.m).mdef,${P}elite_grade($3,1) grau from (select ${P}bicho_no_nivel(c,${P}dungeon_nivel($1,$2,$3)) m from ${P}cat_criaturas c where id=$4) x`,[j.contas[k].id,CL[k],vaga+m.i,m.id]);assert.deepEqual([m.n,m.def,m.mdef,m.i===75?4:RAR],[s.nivel,s.def,s.mdef,s.grau],m.id+': jogo e servidor diferentes');assert.equal(s.vezes,E.vida);perto(m.hp,s.vida*VIDA[m.i===75?4:RAR]*E.vida,m.id+', vida no jogo e no servidor')}}
  // 3. A vida que um tira aparece na mesma fração para os outros, e cada um ganha o abate.
  for(const q of abas)await q.evaluate(()=>{for(const m of monsters)m.speed=0})
  const antes=await Promise.all(CL.map((c,k)=>heroi(k,c)));await sql(`update ${P}olimpo_spawns set maxhp=20000,hp=1 where i=$1`,[vaga])
  await Promise.all(abas.map((q,k)=>j.por(q,11+k,(21+va)*64+3,k)));for(const q of abas)await q.evaluate(()=>{target=monsters.find(m=>m.index%100===0);auto=true})
  await Promise.all(abas.map(q=>ate(q,()=>monsters.find(m=>m.index%100===0).dead,null,30000)));await espera(2500)
  const depois=await Promise.all(CL.map((c,k)=>heroi(k,c))),mortes=depois.map((h,k)=>h.kills-antes[k].kills),nd=depois.map((h,k)=>h.level-antes[k].level),xp=depois.map((h,k)=>h.xp-antes[k].xp);assert(mortes.every(m=>m===1),'todos ganham o abate: '+mortes)
  // XP: a do grau com o ×1,5 da dungeon, mais o que a party soma, dividida por todos. Quem está mais alto que o monstro não perde nada.
  const alto=NIVEIS.indexOf(TOPO),[b0]=await sql(`select (x.m).xp,greatest(1,${P}xp_por_nivel($3,(x.m).nivel))::float n from (select ${P}bicho_no_nivel(c,$2) m from ${P}cat_criaturas c where id=$1) x`,[tela[0][0].id,nivelDe(TOPO,0),TOPO])
  assert(!nd[alto],'subiu de nível');perto(xp[alto],b0.xp*XP[RAR]*1.5*(1+G.party.xp[CL.length-1]/100)/CL.length*b0.n,'XP do mais alto')
  const chefe=tela[0].find(m=>m.i===75)
  assert.deepEqual(j.erros,[]);console.log('dungeon '+NOME+' no nível do mais alto: ok · party',NIVEIS.join(', '),'· andar 1 a chefe, a cada um que entrou:',subidas.join(' | '),'· chefe vida',Math.round(chefe.hp),'dano',chefe.dmg,'· andar 1 dano',tela[0][0].dmg,'· dano ×'+forca(CL.length).toFixed(1),'com',CL.length,'· XP do mesmo elite',xp.map((x,k)=>x+(nd[k]?' (e subiu '+nd[k]+')':'')).join(', '))
 }finally{await j.fechar()}
 process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
