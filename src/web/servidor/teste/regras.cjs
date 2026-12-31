// Regras do servidor num banco local. Cada caso tenta o uso normal e a trapaça correspondente.
'use strict'
const assert=require('node:assert/strict')
// Vida do Grifo Real numa sala de chefe: a da ficha vezes o multiplicador de salas.json.
const VIDA_SALA=37240*require('../../salas.json').vidaX
const {criar}=require('./banco.cjs')
const casos=[],caso=(nome,fn)=>casos.push([nome,fn])
let b
const P='rp_pixel_private.'
const heroi=async(u,h)=>(await b.sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,h]))[0].c
const mudar=(u,h,o)=>b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,JSON.stringify(o)])
let contas=0
async function entrar(h='glad',o){
 const u=await b.usuario();u.h=h;u.n=0;u.nick='Teste '+(1000+ ++contas)
 await u.jogo('join',{class_id:h,nick:u.nick})
 if(o){await mudar(u,h,o);await u.jogo('join',{class_id:h,nick:u.nick})}
 u.x=1040;u.y=784
 u.sync=(extra={})=>(vez=u).jogo('sync',{class_id:h,x:u.x,y:u.y,dir:3,level:1000,...extra})
 // usos e golpes vão num pacote numerado, como no jogo
 u.pacote=extra=>u.sync({batch:++u.n,...extra})
 await u.sync();return u
}
const alvo=kind=>b.criaturas.find(c=>c[1]===kind)
async function ir(u,c){u.x=c[2]*32+16+32;u.y=c[3]*32+16;await b.sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,u.x,u.y]);await u.sync()}
// O monstro que o último jogador a mandar `sync` vê: o da cópia dele ou, no mapa PvP e na dungeon, o de todos (mapas-copias.sql).
let vez=null
const linha=async i=>i+100000*((await b.sql(`select copia from ${P}players where user_id=$1`,[vez?.id]))[0]?.copia||0)
const mob=async i=>(await b.sql(`select * from ${P}olimpo_spawns where i=$1`,[await linha(i)]))[0]
const novo=async i=>{await b.sql(`update ${P}olimpo_spawns set hp=null,wakes=null,generation=(select g from generate_series(generation,generation+99) g where ${P}elite_grade($2,g)=0 limit 1) where i=$1`,[await linha(i),i]);return (await mob(i)).generation}
// Põe os jogadores na mesma party: dividem a mesma cópia do mapa.
const junta=async(...us)=>{const g=(await b.sql(`insert into ${P}parties(leader_id) values($1) returning id`,[us[0].id]))[0].id;for(const u of us)await b.sql(`insert into ${P}party_members(user_id,party_id) values($1,$2)`,[u.id,g]);for(const u of us)await u.sync();return g}
const falha=(p,msg)=>assert.rejects(p,e=>{assert.match(e.message,msg);return true})

caso('personagem novo recebe o kit inicial e nada além dele',async()=>{
 const u=await b.usuario(),r=await u.jogo('join',{class_id:'mage',nick:'Aurora',level:900,gold:1e9,character:{level:900}})
 const c=r.state.characters.mage
 assert.deepEqual([c.level,c.xp,c.gold,c.pots,c.kills],[1,0,0,5,0]);assert.equal(c.bag.length,5);assert.equal(r.ficha.atk,19)
})
caso('nível, ouro e itens enviados pelo navegador são ignorados',async()=>{
 const u=await entrar();await u.sync({character:{level:500,gold:999999},gold:999999,xp:1e9,bag:['x']})
 const c=await heroi(u,'glad');assert.deepEqual([c.level,c.gold],[1,0])
 assert.equal((await b.sql(`select level from ${P}players where user_id=$1`,[u.id]))[0].level,1)
 await falha(u.jogo('save',{class_id:'glad',character:{level:500,bag:[],equipment:{}},seq:9}),/invalid_operation/)
})
caso('golpe sem uso não causa dano; com uso causa o valor da ficha',async()=>{
 const u=await entrar(),c=alvo('w_rat');await ir(u,c);const g=await novo(c[0])
 await u.pacote({hits:[[c[0],g,50]]});assert.equal((await mob(c[0])).hp,null)
 await u.pacote({usos:[['a',0]],hits:[[c[0],g,50]]})
 // 22 de ataque, corte, defesa física 2 da Ratazana (armadura mágica), sem fraqueza a corte: 22*100/102=21,6 de 188 de vida → 17 ou 18 das 150 unidades (70 + 80)
 const hp=(await mob(c[0])).hp;assert(hp>=132&&hp<=133,'vida '+hp)
})
caso('magias liberam por nível: Q no 1, E no 5, R no 15 e F no 20',async()=>{
 for(const [nivel,tecla,recusa] of [[1,'q',false],[4,'e',true],[5,'e',false],[14,'r',true],[15,'r',false],[19,'f',true],[20,'f',false]]){
  const u=await entrar('glad',{level:nivel});await ir(u,alvo('w_gargoyle'))
  const r=await u.pacote({usos:[[tecla,0]]});assert.deepEqual(r.recusas,recusa?[tecla]:[],'nível '+nivel+' tecla '+tecla)
 }
})
caso('recarga e mana são do servidor',async()=>{
 const u=await entrar('glad',{level:20}),c=alvo('w_gargoyle');await ir(u,c);await novo(c[0])
 let r=await u.pacote({usos:[['f',0],['f',0],['f',0]]});assert.deepEqual(r.recusas,['f','f'])
 await b.passar(u,23);r=await u.pacote({usos:[['f',0]]});assert.deepEqual(r.recusas,[])
 // No nível 20 a folga de rede cobre os 20 de mana do R; a mana fica bem abaixo de zero para a recusa não depender disso.
 await b.sql(`update ${P}combate set estado=estado||'{"mp":-100}' where user_id=$1`,[u.id]);await b.sql(`update ${P}combate set quando=now() where user_id=$1`,[u.id])
 r=await u.pacote({usos:[['r',0]]});assert.deepEqual(r.recusas,['r'])
})
caso('disparar ataques sem parar rende o mesmo que o ritmo normal',async()=>{
 const u=await entrar('arch');await ir(u,alvo('w_gargoyle'))
 const r=await u.pacote({usos:Array.from({length:40},()=>['a',0])});assert(r.recusas.length>=38,'aceitou '+(40-r.recusas.length))
})
caso('cada alvo recebe cada uso uma vez só, mesmo em área',async()=>{
 const u=await entrar('glad',{level:200}),[x,y]=b.criaturas.filter(c=>c[1]==='lance');await ir(u,x)
 await b.sql(`update ${P}olimpo_spawns set x=$2,y=$3 where i=$1`,[await linha(y[0]),u.x,u.y])
 const st0=(await b.sql(`select estado from ${P}combate where user_id=$1`,[u.id]))[0].estado
 await u.pacote({usos:[['f',0]],hits:[[x[0],99,3.45]]}) // geração errada não gasta o saldo
 const st=(await b.sql(`select estado from ${P}combate where user_id=$1`,[u.id]))[0].estado
 assert(Math.abs(Number(st.soma)-Number(st0.soma||0)-3.47)<.001);assert.deepEqual(st.alvos,{})
})
caso('pacote repetido não conta duas vezes',async()=>{
 const u=await entrar('glad'),c=alvo('kob');await ir(u,c);const g=await novo(c[0])
 await u.pacote({usos:[['a',0]],hits:[[c[0],g,1]]});const hp=(await mob(c[0])).hp
 await u.sync({batch:u.n,usos:[['q',0]],hits:[[c[0],g,1]]});assert.equal((await mob(c[0])).hp,hp)
})
caso('longe demais não acerta',async()=>{
 const u=await entrar(),c=alvo('liz');await ir(u,c);const g=await novo(c[0])
 await b.sql(`update ${P}olimpo_spawns set x=$2,y=$3 where i=$1`,[await linha(c[0]),u.x+32*11,u.y])
 await u.pacote({usos:[['a',0]],hits:[[c[0],g,1]]});assert.equal((await mob(c[0])).hp,null)
})
async function abater(u,c){const g=await novo(c[0]);await b.sql(`update ${P}olimpo_spawns set hp=1,x=null,y=null where i=$1`,[await linha(c[0])]);await b.passar(u,30);return {g,r:await u.pacote({usos:[['q',0],['a',0]],hits:[[c[0],g,1]]})}}
caso('abate paga XP, ouro e nível uma vez',async()=>{
 // Ratazana nível 2 vale 40 de XP (+2% por estar 1 nível acima do herói: 41); a Ratazana Gigante nível 7 vale 99, na série 103 e, 6 níveis acima, +12%: 115.
 const u=await entrar(),c=alvo('w_rat');await ir(u,c);const {g,r}=await abater(u,c)
 assert.equal(r.premios.length,1);const p=r.premios[0]
 assert.equal(p.xp,41);assert(p.ouro>=2&&p.ouro<=5,'ouro '+p.ouro);assert.equal(r.heroi.xp,41);assert.equal(r.heroi.kills,1);assert.equal(r.heroi.level,1)
 const r2=await u.pacote({usos:[['a',0]],hits:[[c[0],g,1]]});assert.equal(r2.premios.length,0);assert.equal((await heroi(u,'glad')).kills,1)
 const k=alvo('w_rat_gigante');await ir(u,k);const r4=(await abater(u,k)).r;assert.equal(r4.premios[0].serie,2);assert.equal(r4.premios[0].xp,115)
 assert.equal(r4.premios[0].niveis,1);assert.equal(r4.heroi.level,2);assert.equal(r4.heroi.pots,5);assert.equal(r4.ficha.atk,24)// Knight é tanque: +2,2 de ataque por nível (combate-v2.sql)
})
caso('combate v2: papéis, tipo da magia, penetração, afixos e Poder com os itens',async()=>{
 const n=await b.sql(`select ${P}fazer_ficha(gen_random_uuid(),'mage','{"level":11,"equipment":{},"bag":[]}'::jsonb) m,
   ${P}fazer_ficha(gen_random_uuid(),'dwarf','{"level":11,"equipment":{},"bag":[]}'::jsonb) d,
   ${P}fazer_ficha(gen_random_uuid(),'viking','{"level":11,"equipment":{},"bag":[]}'::jsonb) v`)
 const {m,d,v}=n[0],h=Object.fromEntries((await b.sql(`select id,dano,hp,mp,def,mdef from ${P}cat_herois where id in('mage','dwarf','viking')`)).map(x=>[x.id,x]))
 // Arcanista: dano mágico, cresce 3,6 de ataque e 0,8 de def. mágica por nível, bate com mágico e ignora 25% da def. mágica
 assert.equal(m.papel,'magico');assert.equal(m.kind,'magic');assert.equal(m.pen,25);assert.equal(Number(m.atk),h.mage.dano+36);assert.equal(Number(m.mp),h.mage.mp+150)
 // Anão: tanque, mais vida e defesa; Viking: dano físico, +5% de crítico
 assert.equal(d.papel,'tanque');assert.equal(Number(d.hp),h.dwarf.hp+140);assert.equal(Number(d.def),h.dwarf.def+6);assert.equal(v.papel,'fisico');assert.equal(Number(v.crit),5)
 // Penetração: o mesmo golpe mágico tira mais de um monstro com def. mágica
 const g=await b.sql(`select ${P}forca('{"atk":100,"poder":1,"kind":"magic","pen":25}'::jsonb,c) com,${P}forca('{"atk":100,"poder":1,"kind":"magic"}'::jsonb,c) sem from ${P}cat_criaturas c where c.mdef>0 limit 1`)
 assert(Number(g[0].com)>Number(g[0].sem),'penetração aumenta o golpe mágico')
 // Afixos: peça rara ganhou linhas a mais (com a marca) e a forja dela também; rodar de novo não soma outra vez
 const antes=(await b.sql(`select atributos a from ${P}cat_itens where id='vara-de-fogo-vivo'`))[0].a
 assert.equal(Number(antes.afixos),1);assert(Object.keys(antes).length>=5,'raro com duas linhas a mais')
 assert.equal(Number((await b.sql(`select atributos a from ${P}cat_itens where id='vara-de-fogo-vivo~3'`))[0].a.afixos),1)
 await b.db.exec(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','afixos.sql'),'utf8'))
 assert.deepEqual((await b.sql(`select atributos a from ${P}cat_itens where id='vara-de-fogo-vivo'`))[0].a,antes)
 // Poder conta o dano extra de elemento e a resistência dos itens
 const p=await b.sql(`select ${P}poder('{"atk":10,"def":0,"mdef":0,"hp":0,"mp":0}'::jsonb) a,${P}poder('{"atk":10,"def":0,"mdef":0,"hp":0,"mp":0,"bonus":{"fire":5},"resist_itens":3}'::jsonb) b`)
 assert.equal(p[0].b-p[0].a,5*8+3*10)
})
caso('a cada cinco abates vem um Ferro Ritual e a mochila tem limite',async()=>{
 const u=await entrar('glad',{kills:4,bag:[]}),c=alvo('liz');await ir(u,c);let {r}=await abater(u,c);assert(r.premios[0].itens.includes('ferro-ritual'));assert(r.heroi.bag.includes('ferro-ritual'))
 await mudar(u,'glad',{kills:9,bag:Array(19).fill('aro-de-cobre')});({r}=await abater(u,c));assert.equal(r.heroi.bag.length,19)
 // com a mochila cheia ele vai para o depot da conta (servidor/revisao-geral.sql)
 assert(r.premios[0].depot.includes('ferro-ritual')&&!r.premios[0].perdidos.includes('ferro-ritual'))
 // com lote aberto, o Ferro Ritual entra sem gastar espaço
 await mudar(u,'glad',{kills:14,bag:[...Array(18).fill('aro-de-cobre'),'ferro-ritual']});({r}=await abater(u,c));assert(r.premios[0].itens.includes('ferro-ritual'));assert.equal(r.heroi.bag.filter(v=>v==='ferro-ritual').length,2)
})
caso('party na hunt: cada um que caça junto recebe inteiro, no próprio personagem; quem está parado não recebe',async()=>{
 const u=await entrar(),v=await entrar('arch'),c=alvo('w_rat_gigante');await ir(u,c);await ir(v,c)
 await junta(u,v)
 let {r}=await abater(u,c);assert.equal(r.premios[0].juntos,undefined);assert.equal(r.premios[0].xp,111);assert.equal((await v.sync()).premios.length,0) // hunts-party.sql
 await v.pacote({usos:[['a',0]]});r=(await abater(u,c)).r;assert.equal(r.premios[0].partes,1);assert.equal(r.premios[0].juntos,2);assert(r.premios[0].xp>=100,'inteiro, já com o nível novo de quem matou')
 const s=await v.sync();assert.equal(s.premios[0].xp,122,'111 e mais 10% da dupla');assert.equal((await v.sync()).premios.length,0);assert.equal((await heroi(v,'arch')).kills,1)
})
caso('chefes liberados (menu DEV): fora do horário e sem as 24 horas, só para a conta do dono; a party entra junto; sem prêmio',async()=>{
 await abrirSalas(false,{horarios:[]})
 try{
  const u=await entrar('glad',{level:200,bag:[]}),v=await entrar('mage',{level:200,bag:[]}),w=await entrar('arch',{level:200,bag:[]}),chefe='w_gryphon'
  const pid=(await b.sql(`insert into ${P}parties(leader_id) values($1) returning id`,[u.id]))[0].id;for(const q of [u,v])await b.sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[pid,q.id])
  assert.equal((await u.jogo('sala',{op:'enter',boss:chefe,party:true,teste:true})).error,'fechada','conta comum não abre')
  const dono=(await b.sql(`select encode(sha256(convert_to($1::text,'UTF8')),'hex') h`,[u.id]))[0].h
  await b.sql((await b.sql(`select pg_get_functiondef('${P}conta_dev(uuid)'::regprocedure) d`))[0].d.replace("in ('","in ('"+dono+"','"))
  await b.sql(`insert into ${P}boss_wins(player,hero,boss,won_at,run,pago) values($1,'glad',$3,now(),gen_random_uuid(),true),($2,'mage',$3,now(),gen_random_uuid(),true)`,[u.id,v.id,chefe])
  assert.equal((await u.jogo('sala',{op:'enter',boss:chefe,party:true})).error,'fechada','sem pedir o teste, vale o horário')
  const e=await u.jogo('sala',{op:'enter',boss:chefe,party:true,teste:true});assert(e.run&&e.teste,JSON.stringify(e))
  assert.equal((await v.jogo('sala',{op:'status'})).da_party,chefe);assert.equal((await w.jogo('sala',{op:'status'})).da_party,null)
  const f=await v.jogo('sala',{op:'enter',boss:chefe,party:true});assert.equal(f.run,e.run);assert.equal(f.teste,true)
  assert.equal((await w.jogo('sala',{op:'enter',boss:chefe,teste:true})).error,'fechada')
  const antes=await heroi(u,'glad');await b.sql(`update ${P}boss_rooms set health=1 where run=$1`,[e.run]);await b.passar(u,30)
  const r=await u.jogo('sala',{op:'fight',run:e.run,seq:1,golpe:1,usos:[['a',0]],x:900,y:700,life:100});assert.equal(r.hp,0);assert.equal(r.won,true);assert.equal(r.premios.length,0,'teste não paga')
  const depois=await heroi(u,'glad');assert.deepEqual([depois.gold,depois.xp,depois.kills],[antes.gold,antes.xp,antes.kills]);assert.equal((await b.sql(`select count(*)::int n from ${P}boss_wins where run=$1`,[e.run]))[0].n,0)
  const g=await u.jogo('sala',{op:'enter',boss:'w_dragon',party:true,teste:true});assert(g.run&&g.run!==e.run,'abre outro em seguida: '+JSON.stringify(g))
 }finally{await abrirSalas(false,{horarios:require('../../salas.json').horarios})}
})
caso('salas de chefe: horário fixo de Brasília; luta começada termina; party de até 3 (dungeon-raridade.sql)',async()=>{
 const j=async t=>(await b.sql(`select ${P}sala_janela($1::timestamptz) j`,[t]))[0].j
 await abrirSalas(false)
 let x=await j('2026-12-20 15:30:00+00');assert.deepEqual([x.aberta,x.fecha_em],[true,1800])// 12h30 em Brasília
 x=await j('2026-12-20 16:30:00+00');assert.deepEqual([x.aberta,x.abre_em],[false,16200])// 13h30: abre às 18h
 x=await j('2026-12-21 00:30:00+00');assert.deepEqual([x.aberta,x.fecha_em],[true,1800])// 21h30
 x=await j('2026-12-21 01:30:00+00');assert.deepEqual([x.aberta,x.abre_em],[false,48600])// 22h30: abre às 12h do dia seguinte
 const h=(await b.sql(`select extract(hour from now() at time zone 'America/Sao_Paulo')::int h`))[0].h
 await abrirSalas(false,{horarios:[(h+2)%24]})
 const u=await entrar('glad',{level:60,bag:[]})
 let r=await u.jogo('sala',{op:'enter',boss:'w_gryphon'});assert.equal(r.error,'fechada');assert(r.janela.abre_em>3600&&!r.janela.aberta)
 assert.equal((await u.jogo('sala',{op:'status'})).janela.aberta,false)
 await abrirSalas(true);const e=await u.jogo('sala',{op:'enter',boss:'w_gryphon'});assert(e.run)
 await abrirSalas(false);r=await u.jogo('sala',{op:'enter',boss:'w_gryphon'});assert.equal(r.run,e.run,'luta começada continua')
 r=await u.jogo('sala',{op:'fight',run:e.run,seq:1,x:1000,y:800,life:100});assert.equal(r.hp,VIDA_SALA)
 await u.jogo('sala',{op:'leave',run:e.run});await abrirSalas(true,{horarios:[12,18,21]})
 assert((await b.sql(`select pg_get_functiondef('${P}party_command(text,jsonb)'::regprocedure) d`))[0].d.includes(">=3 then raise exception 'party_full'"))
})
caso('recompensa por ajuda: ouro guardado, dividido na vitória, devolvido sem ajuda, no cancelamento e no prazo',async()=>{
 await abrirSalas()
 const u=await entrar('glad',{level:60,bag:[],gold:5000}),v=await entrar('arch',{level:60,bag:[],gold:0}),w=await entrar('mage',{level:60,bag:[],gold:0})
 const ouro=async(q,hh)=>(await heroi(q,hh)).gold,pend=async q=>(await b.sql(`select ouro,motivo from ${P}ouro_pendente where user_id=$1 order by ouro`,[q.id])).map(r=>[+r.ouro,r.motivo])
 assert.equal((await u.jogo('ajuda_pedir',{boss:'w_gryphon',ouro:50})).erro,'valor_invalido')
 assert.equal((await u.jogo('ajuda_pedir',{boss:'w_gryphon',ouro:'1e9'})).erro,'valor_invalido')
 assert.equal((await u.jogo('ajuda_pedir',{boss:'w_rat',ouro:500})).erro,'chefe_invalido')
 assert.equal((await u.jogo('ajuda_pedir',{boss:'w_gryphon',ouro:99999})).erro,'sem_ouro')
 let r=await u.jogo('ajuda_pedir',{boss:'w_gryphon',ouro:1001});assert(r.ok);assert.equal(r.heroi.gold,3999);assert.equal(await ouro(u,'glad'),3999)
 assert.equal((await u.jogo('ajuda_pedir',{boss:'w_gryphon',ouro:1001})).erro,'ja_pediu')
 let l=await v.jogo('ajuda_lista');assert.deepEqual(l.pedidos.map(p=>[p.nick,p.boss,+p.ouro,p.meu]),[[u.nick,'w_gryphon',1001,false]]);assert.equal(l.ajuda.min,100)
 assert.equal((await u.jogo('ajuda_lista')).pedidos[0].meu,true)
 // Party de 3 vence: os outros dois recebem 500 cada; a sobra (1) volta para o dono. Antes, a arena de lado: cada um aparece para os outros
 // onde está, nas colunas 12 a 51, e o chefe também.
 const g=(await b.sql(`insert into ${P}parties(leader_id) values($1) returning id`,[u.id]))[0].id
 await b.sql(`insert into ${P}party_members(user_id,party_id) values($1,$4),($2,$4),($3,$4)`,[u.id,v.id,w.id,g])
 const e=await u.jogo('sala',{op:'enter',boss:'w_gryphon',party:true});await v.jogo('sala',{op:'enter',boss:'w_gryphon',party:true});await w.jogo('sala',{op:'enter',boss:'w_gryphon',party:true})
 const luta=(q,seq,x,pose)=>q.jogo('sala',{op:'fight',run:e.run,seq,x,y:800,life:100,...(pose?{pose}:{})})
 await luta(u,1,400,[1600,780,true,'attack']);r=await luta(v,1,1650);assert.deepEqual(r.players.find(q=>q.id===u.id).x,400);assert.deepEqual(r.pose.slice(0,2),[1600,780])
 assert.equal((await luta(u,2,90)).players.find(q=>q.id===v.id).x,1650);assert.equal((await luta(v,2,1650)).players.find(q=>q.id===u.id).x,384,'fora da arena fica na beira')
 await b.sql(`update ${P}boss_rooms set health=1 where run=$1`,[e.run]);await b.passar(u,30)
 r=await u.jogo('sala',{op:'fight',run:e.run,seq:3,x:1000,y:800,life:100,usos:[['q',0]],golpe:1.95});assert.equal(r.won,true)
 assert.equal((await b.sql(`select estado from ${P}boss_ajuda where dono=$1`,[u.id]))[0].estado,'paga')
 assert.deepEqual(await pend(v),[[500,'ajuda_recebida']]);assert.deepEqual(await pend(w),[[500,'ajuda_recebida']]);assert.deepEqual(await pend(u),[[1,'ajuda_devolvida']])
 r=await v.sync();assert.deepEqual(r.creditos.map(k=>[k.ouro,k.motivo,k.nota.nick]),[[500,'ajuda_recebida',u.nick]]);assert.equal(await ouro(v,'arch'),500)
 assert.deepEqual((await v.sync()).creditos,[]);assert.equal(await ouro(v,'arch'),500,'crédito entra uma vez')
 const antes=await ouro(u,'glad');r=await u.sync();assert.equal(r.creditos[0].ouro,1);assert.equal(await ouro(u,'glad'),antes+1)
 const log=(await b.sql(`select tipo,valor from ${P}livro_razao where tipo like 'ajuda%' and user_id in($1,$2) order by id`,[u.id,v.id])).map(r=>[r.tipo,+r.valor])
 assert.deepEqual(log,[['ajuda_pedir',-1001],['ajuda_paga',0],['ajuda_recebida',500],['ajuda_devolvida',1]])
 // Vitória sem ajudante: o pedido volta inteiro.
 for(const q of [u,v,w])await q.jogo('sala',{op:'leave',run:e.run})
 await b.sql(`delete from ${P}party_members where party_id=$1`,[g])
 const outro=(await b.sql(`select id from ${P}cat_criaturas where chefe and id<>'w_gryphon' order by id limit 1`))[0].id
 assert((await u.jogo('ajuda_pedir',{boss:outro,ouro:300})).ok)
 const s=await u.jogo('sala',{op:'enter',boss:outro});await b.sql(`update ${P}boss_rooms set health=1 where run=$1`,[s.run]);await b.passar(u,30)
 r=await u.jogo('sala',{op:'fight',run:s.run,seq:1,x:1000,y:800,life:100,usos:[['q',0]],golpe:1.95});assert.equal(r.won,true)
 assert.equal((await b.sql(`select estado from ${P}boss_ajuda where dono=$1 and boss=$2`,[u.id,outro]))[0].estado,'devolvida')
 r=await u.sync();assert.deepEqual(r.creditos.map(k=>[k.ouro,k.motivo]),[[300,'ajuda_devolvida']])
 // Cancelar devolve; o prazo também (no sync do dono).
 assert.equal((await v.jogo('ajuda_pedir',{boss:'w_gryphon',ouro:100})).erro,'cooldown')
 assert((await v.jogo('ajuda_pedir',{boss:outro,ouro:100})).ok);assert.equal(await ouro(v,'arch'),400)
 r=await v.jogo('ajuda_cancelar');assert(r.ok);assert.equal(await ouro(v,'arch'),500);assert.equal((await v.jogo('ajuda_cancelar')).erro,'sem_pedido')
 assert((await v.jogo('ajuda_pedir',{boss:outro,ouro:200})).ok);await b.sql(`update ${P}boss_ajuda set expira=now()-interval '1 second' where dono=$1 and estado='aberta'`,[v.id])
 assert.deepEqual((await v.jogo('ajuda_lista')).pedidos.filter(p=>p.nick===v.nick),[],'vencido some da lista')
 r=await v.sync();assert.deepEqual(r.creditos.map(k=>[k.ouro,k.motivo]),[[200,'ajuda_devolvida']]);assert.equal(await ouro(v,'arch'),500)
})
caso('hunt: monstro volta em 30 s e não tem coleira',async()=>{
 const u=await entrar(),c=alvo('w_rat');await ir(u,c);const {r}=await abater(u,c);assert.equal(r.premios.length,1)
 const w=+(await b.sql(`select extract(epoch from wakes-now()) s from ${P}olimpo_spawns where i=$1`,[await linha(c[0])]))[0].s;assert(w>27&&w<=30.5,'respawn '+w)
 // Acabou o tempo, nasce mesmo com o jogador do lado (sem os 4 a 8 s a mais).
 await b.sql(`update ${P}olimpo_spawns set wakes=now()-interval '1 second' where i=$1`,[await linha(c[0])]);await u.sync()
 assert((await b.sql(`select wakes<=now() ok from ${P}olimpo_spawns where i=$1`,[await linha(c[0])]))[0].ok,'nasceu na hora')
 // Sem coleira: a 15 casas do ponto de nascimento o servidor aceita a posição que o jogador manda (antes, só até 10).
 const d=alvo('w_rat_gigante');await novo(d[0]);const lado=d[2]<32?1:-1;u.x=d[2]*32+16+lado*15*32; // 15 casas para dentro do mapa
 u.y=d[3]*32+16
 await b.sql(`update ${P}players set x=$2,y=$3,updated_at=now()-interval '1 minute' where user_id=$1`,[u.id,u.x,u.y]);await u.sync()
 await u.sync({poses:[[d[0],u.x-32,u.y,null,false]]});assert.equal((await mob(d[0])).x,u.x-32)
 // Longe de quem envia, não.
 await u.sync({poses:[[d[0],u.x+(u.x>1024?-1:1)*32*40,u.y,null,false]]});assert.equal((await mob(d[0])).x,u.x-32)
})
caso('hunt: bicho longe de onde nasceu continua na resposta e toma dano; a morte chega a quem mandou a posição dele',async()=>{
 const pos=async(u,x,y)=>{u.x=x;u.y=y;await b.sql(`update ${P}players set x=$2,y=$3,updated_at=now()-interval '1 minute' where user_id=$1`,[u.id,x,y]);await u.sync()}
 const d=b.criaturas.filter(c=>c[1]==='w_rat_gigante'&&c[2]<14)[0],i=d[0],x=(d[2]+40)*32+16,y=d[3]*32+16,acha=r=>r.mobs.find(m=>m[0]===i)
 const u=await entrar(),v=await entrar(),longe=await entrar();await pos(u,x,y);await pos(v,x+96,y);await junta(u,v,longe);await pos(longe,x-32*4,y+32*28);const g=await novo(i)// no trecho de baixo
 // 40 casas do nascimento: quem puxou manda a posição e recebe a vida; quem está por perto recebe o lugar certo; quem não está, nada
 let m=acha(await u.sync({poses:[[i,x-32,y,null,false]]}));assert(m,'sumiu da resposta de quem puxou');assert.deepEqual([m[1],m[3],m[4],m[6]],[g,0,x-32,true])
 m=acha(await v.sync());assert(m,'quem está perto não vê');assert.deepEqual([m[4],m[6]],[x-32,false]);assert.equal(acha(await longe.sync()),undefined)
 // o golpe conta, e a vida nova volta na mesma resposta
 const antes=m[2];m=acha(await u.pacote({usos:[['a',0]],hits:[[i,g,1]],poses:[[i,x-32,y,null,false]]}));assert(m[2]<antes,'vida '+m[2]);assert.equal((await mob(i)).hp,m[2])
 // morreu: a posição some do banco, mas quem mandou a dele fica sabendo; a geração é a da próxima
 await b.sql(`update ${P}olimpo_spawns set hp=1 where i=$1`,[await linha(i)]);await b.passar(u,30)
 let r=await u.pacote({usos:[['a',0]],hits:[[i,g,1]],poses:[[i,x-32,y,null,false]]});assert.equal(r.premios.length,1);m=acha(r);assert(m&&m[1]===g+1&&m[3]>27000,'morte não chegou a quem matou '+JSON.stringify(m))
 m=acha(await v.sync({poses:[[i,x-32,y,null,false]]}));assert(m&&m[1]===g+1&&m[3]>27000,'morte não chegou a quem via '+JSON.stringify(m));assert.equal(acha(await v.sync()),undefined)
 await novo(i)
})
caso('relatos: erro e bug só com login, com limite e sem repetir erro',async()=>{
 const u=await entrar(),rel=(op,payload)=>u.rpc('rp_relato',{op,payload}),n=async()=>+(await b.sql(`select count(*) n from ${P}relatos where user_id=$1`,[u.id]))[0].n
 assert.equal((await rel('bug',{texto:'o prêmio não apareceu',onde:{x:1,y:2},versao:'abc'})).ok,true);assert.equal(await n(),1)
 const [r]=await b.sql(`select heroi,tipo,versao,onde from ${P}relatos where user_id=$1`,[u.id]);assert.deepEqual([r.heroi,r.tipo,r.versao,r.onde.x],['glad','bug','abc',1])
 assert.equal((await rel('erro',{texto:'x is undefined'})).ok,true);assert.equal((await rel('erro',{texto:'x is undefined'})).repetido,true);assert.equal(await n(),2)
 assert.equal((await rel('outro',{texto:'oi'})).erro,'invalido');assert.equal((await rel('bug',{texto:'  '})).erro,'invalido')
 for(let i=0;i<18;i++)await rel('erro',{texto:'erro '+i});assert.equal((await rel('bug',{texto:'mais um'})).erro,'limite');assert.equal(await n(),20)
 // Sem login, não entra; e ninguém lê a tabela pelo navegador.
 await assert.rejects(b.db.transaction(async tx=>{await tx.exec('set local role anon');await tx.query(`select public.rp_relato('bug','{"texto":"oi"}'::jsonb)`)}))
 await assert.rejects(b.db.transaction(async tx=>{await tx.exec('set local role authenticated');await tx.query(`select * from ${P}relatos`)}))
})
caso('loja cobra, confere vila, nível e espaço; equipamento acima do nível 20 não é vendido',async()=>{
 const u=await entrar('glad',{gold:100})
 let r=await u.jogo('comprar',{item:'espada-da-vigilia',preco:0});assert(r.ok);assert.equal(r.heroi.gold,80)
 for(const [item,erro] of [['coroa-inexistente','nao_vende'],['eco-demon-trofeu','nao_vende'],['espada-da-vigilia~3','nao_vende'],['sabre-de-sal','sem_ouro'],['alabarda-de-hera','nao_vende'],['pingente-da-fonte','nao_vende'],['mochila-de-loot','nao_vende'],['mochila-astral','sem_ouro'],['bolsa-carmesim','nao_vende'],['bolsa-da-cripta','nao_vende']])assert.equal((await u.jogo('comprar',{item})).erro,erro,item)
 r=await u.jogo('comprar_pocao',{quantas:5});assert.deepEqual([r.heroi.gold,r.heroi.pots],[58,10])
 r=await u.jogo('comprar_pocao',{quantas:-500});assert.deepEqual([r.heroi.gold,r.heroi.pots],[53,11])
 // Ferro Ritual em quantidade: cobra e ocupa pelo total, de 1 a 100; peça de vestir continua uma por compra.
 const fe=Number((await b.sql(`select preco from ${P}cat_itens where id='ferro-ritual'`))[0].preco);await mudar(u,'glad',{gold:fe*150,bag:[]});r=await u.jogo('comprar',{item:'ferro-ritual',quantas:40});assert(r.ok,r.erro);assert.deepEqual([r.heroi.gold,r.heroi.bag.length,r.detalhe.quantas,r.detalhe.custo],[fe*110,40,40,fe*40])
 r=await u.jogo('comprar',{item:'ferro-ritual',quantas:5000});assert.deepEqual([r.heroi.gold,r.heroi.bag.length],[fe*10,140]);assert.equal((await u.jogo('comprar',{item:'ferro-ritual',quantas:11})).erro,'sem_ouro');r=await u.jogo('comprar',{item:'ferro-ritual',quantas:-3});assert.equal(r.heroi.bag.length,141)
 await mudar(u,'glad',{gold:500,bag:[]});r=await u.jogo('comprar',{item:'espada-da-vigilia',quantas:5});assert.deepEqual([r.heroi.gold,r.heroi.bag],[480,['espada-da-vigilia']])
 await ir(u,alvo('liz'));assert.equal((await u.jogo('comprar',{item:'espada-da-vigilia'})).erro,'longe_da_vila');assert.equal((await u.jogo('vender',{posicao:0,item:'espada-da-vigilia'})).erro,'longe_da_vila')
})
caso('vender só o que existe, pelo preço do servidor',async()=>{
 const u=await entrar('glad',{gold:0,bag:['eco-demon-trofeu','ferro-ritual']})
 assert.equal((await u.jogo('vender',{posicao:1,item:'eco-demon-trofeu'})).erro,'mudou');assert.equal((await u.jogo('vender',{posicao:7,item:'ferro-ritual'})).erro,'mudou')
 const [p,q]=await Promise.all([u.jogo('vender',{posicao:0,item:'eco-demon-trofeu'}),u.jogo('vender',{posicao:0,item:'eco-demon-trofeu'})])
 assert(p.ok);assert.equal(q.erro,'mudou');assert.equal((await heroi(u,'glad')).gold,100000)
})
caso('mercado: anunciar cobra 2%, outro jogador compra, o vendedor recebe; cancelar devolve; não compra o próprio anúncio',async()=>{
 const a=await entrar('glad',{gold:500,bag:['flauta-do-satiro','chifre-de-satiro']}),c=await entrar('arch',{gold:6000,bag:[]})
 let r=await a.jogo('mercado_anunciar',{posicao:0,item:'flauta-do-satiro',preco:5000});assert.equal(r.heroi.gold,400);assert.deepEqual(r.heroi.bag,['chifre-de-satiro'])
 const id=r.detalhe.ofertas[0][0];assert.deepEqual(r.detalhe.ofertas[0].slice(1,3),['flauta-do-satiro',5000]);assert.equal(r.detalhe.ofertas[0][4],true)
 assert.equal((await a.jogo('mercado_comprar',{id})).erro,'oferta_propria');assert.equal((await a.jogo('mercado_receber',{})).erro,'nada_a_receber')
 r=await c.jogo('mercado_comprar',{id});assert.equal(r.heroi.gold,1000);assert.deepEqual(r.heroi.bag,['flauta-do-satiro']);assert.equal(r.detalhe.ofertas.length,0)
 assert.equal((await c.jogo('mercado_comprar',{id})).erro,'oferta_acabou')
 r=await a.jogo('mercado_listar',{});assert.equal(Number(r.detalhe.receber),5000);r=await a.jogo('mercado_receber',{});assert.equal(r.heroi.gold,5400);assert.equal(Number(r.detalhe.receber),0)
 r=await a.jogo('mercado_anunciar',{posicao:0,item:'chifre-de-satiro',preco:30});assert.equal(r.heroi.gold,5399);const id2=r.detalhe.ofertas[0][0]
 assert.equal((await c.jogo('mercado_cancelar',{id:id2})).erro,'oferta_acabou');r=await a.jogo('mercado_cancelar',{id:id2});assert.deepEqual(r.heroi.bag,['chifre-de-satiro']);assert.equal(r.heroi.gold,5399)
 assert.equal((await a.jogo('mercado_anunciar',{posicao:0,item:'chifre-de-satiro',preco:0})).erro,'preco_invalido')
 assert.equal((await b.sql(`select count(*)::int n from ${P}mercado`))[0].n,2)
 // peça com marca de Poeira: a marca sai da carteira de quem vende e entra na de quem compra
 const d=await entrar('glad',{gold:100,bag:[]})
 await b.sql(`insert into ${P}star_wallets(owner_id,hero,marks,revision) values($1,'glad','{"abcdef0123456789abcdef01":{"piece":"espada-da-vigilia","slot":"weapon","choice":"power"}}',1)`,[d.id])
 await mudar(d,'glad',{bag:['espada-da-vigilia~3'],starKeys:{equipment:{},bag:{0:'abcdef0123456789abcdef01'}}})
 r=await d.jogo('mercado_anunciar',{posicao:0,item:'espada-da-vigilia~3',preco:50});assert.deepEqual(r.heroi.bag,[]);const id3=r.detalhe.ofertas.find(o=>o[1]==='espada-da-vigilia~3')
 assert.equal(id3[5],'power');assert.deepEqual((await b.sql(`select marks from ${P}star_wallets where owner_id=$1`,[d.id]))[0].marks,{})
 r=await c.jogo('mercado_comprar',{id:id3[0]});assert(r.heroi.bag.includes('espada-da-vigilia~3'))
 assert.equal((await b.sql(`select marks->'abcdef0123456789abcdef01'->>'choice' m from ${P}star_wallets where owner_id=$1 and hero='arch'`,[c.id]))[0].m,'power')
 assert.equal(r.heroi.starKeys.bag[String(r.heroi.bag.indexOf('espada-da-vigilia~3'))],'abcdef0123456789abcdef01')
})
caso('morte custa XP acima do nível 10; a bênção do Sacerdote zera a perda e é gasta; pode descer de nível',async()=>{
 // nível 20 pede 17 200 de XP: 10% = 1 720; com a bênção, nada
 const u=await entrar('glad',{level:20,xp:5000,gold:1000})
 let r=await u.jogo('renascer');assert.equal(r.heroi.xp,5000-1720);assert.equal(r.detalhe.perdeu,1720)
 r=await u.jogo('abencoar');assert.equal(r.heroi.gold,1000-400);assert.equal(r.heroi.bencao,true);assert.equal((await u.jogo('abencoar')).erro,'ja_abencoado')
 r=await u.jogo('renascer');assert.equal(r.heroi.xp,3280);assert.equal(r.detalhe.perdeu,0);assert.equal(r.heroi.bencao,undefined)
 // sem XP no nível, desce: nível 19 pede 15 400; 100 − 1 720 = −1 620 → nível 19 com 13 780
 await mudar(u,'glad',{xp:100});r=await u.jogo('renascer');assert.deepEqual([r.heroi.level,r.heroi.xp],[19,13780])
 // até o nível 10 não perde nada
 const v=await entrar('glad',{level:10,xp:300});r=await v.jogo('renascer');assert.deepEqual([r.heroi.level,r.heroi.xp],[10,300])
})
caso('morte vale no aviso do jogo: fechar o jogo morto ou trocar de herói não escapa; cada morte cobra uma vez',async()=>{
 // nível 20 pede 17 200 de XP: 10% = 1 720
 const u=await entrar('glad',{level:20,xp:5000}),xp=async()=>(await heroi(u,'glad')).xp
 // o tempo passa: recua as marcas da morte no estado do combate
 const passar=seg=>b.sql(`update ${P}combate set estado=estado||jsonb_strip_nulls(jsonb_build_object('vivo_em',(estado->>'vivo_em')::numeric-$2,
   'renasceu',(estado->>'renasceu')::numeric-$2,'morte',estado->'morte'||jsonb_build_object('em',(estado->'morte'->>'em')::numeric-$2))) where user_id=$1`,[u.id,seg])
 let r=await u.sync({morto:true,vida:0});assert.equal(r.heroi.xp,5000-1720,'cobra quando o jogo avisa a morte')
 await u.sync({morto:true,vida:0});assert.equal(await xp(),3280,'aviso repetido não cobra de novo')
 // fecha o jogo morto, troca de herói e volta: já pagou, não paga de novo nem escapa
 await u.jogo('leave');await u.jogo('join',{class_id:'mage',nick:u.nick});await u.jogo('join',{class_id:'glad',nick:u.nick})
 await u.sync({vida:100});assert.equal(await xp(),3280)
 // morre de novo: cobra na hora; o Renascer só mostra quanto foi
 r=await u.sync({morto:true,vida:0});assert.equal(r.heroi.xp,3280-1720)
 r=await u.jogo('renascer');assert.equal(r.heroi.xp,1560,'Renascer não cobra de novo');assert.equal(r.detalhe.perdeu,1720)
 // pacote antigo (ainda morto) que chega depois do Renascer não cobra
 await u.sync({morto:true,vida:0});assert.equal(await xp(),1560)
 // vivo; uma morte nova depois cobra outra vez e pode descer de nível: 1 560 − 1 720 = −160 → nível 19 com 15 240
 await u.sync({vida:100});await passar(11)
 r=await u.sync({morto:true,vida:0});assert.deepEqual([r.heroi.level,r.heroi.xp],[19,15240])
 // a bênção comprada vale para a morte seguinte e é gasta nela: a morte não tira XP
 r=await u.jogo('renascer');assert.equal(r.heroi.xp,15240);await mudar(u,'glad',{bencao:true});await u.sync({vida:100});await passar(11)
 r=await u.sync({morto:true,vida:0});assert.deepEqual([r.heroi.xp,r.heroi.bencao],[15240,undefined])
})
caso('encantamento: gasta 10 espólios e ouro, vale 4 horas e a arma passa a bater com o elemento',async()=>{
 const u=await entrar('glad',{gold:1000,bag:[...Array(12).fill('gosma-de-ossyr'),'pena-de-harpia'],equipment:{weapon:'espada-da-vigilia'}})
 assert.equal((await u.jogo('encantar',{slot:'weapon',elemento:'holy'})).erro,'sem_material')
 assert.equal((await u.jogo('encantar',{slot:'ring',elemento:'poison'})).erro,'nao_encanta')
 const r=await u.jogo('encantar',{slot:'weapon',elemento:'poison'});assert.equal(r.heroi.gold,1000-130);assert.deepEqual(r.heroi.bag,['gosma-de-ossyr','gosma-de-ossyr','pena-de-harpia'])
 assert.equal(r.heroi.encantos.weapon.el,'poison');assert(Math.abs(r.heroi.encantos.weapon.ate-Date.now()/1000-14400)<30);assert.equal(Number(r.ficha.elementos.poison),10)
 // vencido, deixa de contar
 await mudar(u,'glad',{encantos:{weapon:{el:'poison',ate:1}}});const f=(await b.sql(`select ${P}fazer_ficha($1,'glad',data->'characters'->'glad') f from ${P}world_accounts where user_id=$1`,[u.id]))[0].f;assert.equal(f.elementos.poison,undefined)
})
caso('nível de teste do menu DEV: recusado para quem não é o dono',async()=>{
 const u=await entrar('glad',{level:3});assert.equal((await u.jogo('dev_nivel',{nivel:100})).erro,'sem_permissao');assert.equal((await heroi(u,'glad')).level,3)
})
caso('nível de teste do menu DEV: para o dono, qualquer um de 1 a 200',async()=>{
 const u=await entrar('glad',{level:3}),conta=require('node:crypto').createHash('sha256').update(u.id).digest('hex'),[{d}]=await b.sql(`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`)
 const alvo=/(sha256\(convert_to\(me::text,'UTF8'\)\),'hex'\) not in\(')[a-f0-9]{64}(?=[^\n]*\n    elsif grau is null)/;assert.match(d,alvo)
 await b.db.exec(d.replace(alvo,'$1'+conta))
 try{
  for(const nivel of [20,21,199,200,1,37]){const r=await u.jogo('dev_nivel',{nivel});assert.equal(r.erro,undefined);assert.equal(r.heroi.level,nivel);assert.equal((await heroi(u,'glad')).level,nivel)}
  for(const nivel of [0,-1,201,1000,null])assert.equal((await u.jogo('dev_nivel',{nivel})).erro,'nivel_invalido')
  assert.equal((await heroi(u,'glad')).level,37)
 }finally{await b.db.exec(d)}
})
caso('dev_item: permissão da sessão, lote inteiro, marca e capacidade da mochila',async()=>{
 const ler=f=>require('node:fs').readFileSync(require('node:path').join(__dirname,'..',f),'utf8')
 const u=await entrar('glad',{bag:[],equipment:{},level:5,gold:73}),outro=await entrar('glad',{bag:[]})
 const item='olho-do-ossario',dados={class_id:'glad',item,quantas:1}
 const pedir=(v={})=>u.jogo('dev_item',{...dados,...v})
 assert.equal((await pedir()).erro,'sem_permissao')
 const instalar=ler('dev-item.sql'),tirar=ler('desfazer-dev-item.sql')
 await b.db.exec(ler('desfazer-mais-um-dev.sql')) // veio depois e muda a lista de contas que dev-item.sql confere
 await b.db.exec(instalar)
 // Somente no banco descartável, autoriza a conta gerada para o teste.
 const conta=require('node:crypto').createHash('sha256').update(u.id).digest('hex')
 const local=instalar.replace(/[a-f0-9]{64}/,conta)
 await b.db.exec(tirar)
 try{
  await b.db.exec(local)
  assert.equal((await outro.jogo('dev_item',dados)).erro,'sem_permissao')
  assert.equal((await pedir({user_id:outro.id})).erro,'mudou')
  assert.equal((await pedir({class_id:'mage'})).erro,'mudou')
  for(const quantas of [null,-1,0,1.5,101,'2'])assert.equal((await pedir({quantas})).erro,'quantidade_invalida')
  for(const id of ['item-inexistente','espada-da-vigilia~1'])assert.equal((await pedir({item:id})).erro,'item_invalido')
  const antes=await heroi(u,'glad'),res=await pedir({quantas:2})
  assert(res.ok);assert.deepEqual(res.heroi.bag,[item,item])
  assert.deepEqual(res.heroi.equipment,antes.equipment)
  assert.deepEqual([res.heroi.gold,res.heroi.level],[73,5])
  assert.deepEqual((await heroi(outro,'glad')).bag,[])
  const pot='pocao-de-vida'
  assert((await pedir({item:pot,quantas:99})).ok)
  const cheio=await pedir({quantas:16})
  assert.equal(cheio.heroi.bag.length,117)
  for(const [pos,marca] of Object.entries(cheio.heroi.starKeys.bag)){
   assert.equal(cheio.heroi.bag[pos],item)
   const jo=cheio.heroi.joias[marca];assert(jo.s>0||jo.a,'marca sem encaixe nem linha própria')
  }
  assert.equal((await pedir({item:pot,quantas:2})).erro,'cheia')
  assert.deepEqual(await heroi(u,'glad'),cheio.heroi)
  assert((await pedir({item:pot})).ok)
  assert.equal((await pedir()).erro,'cheia')
  await u.jogo('join',{class_id:'glad',nick:u.nick})
  assert.equal((await heroi(u,'glad')).bag.length,118)
 }finally{await b.db.exec(tirar);await b.db.exec(instalar)}
})
caso('resetar personagem: nível 1 e sem itens, só com a confirmação; o ouro é da conta e fica',async()=>{
 const u=await entrar('glad',{level:40,xp:900,gold:5000,kills:77,bag:['flauta-do-satiro','espada-da-vigilia'],equipment:{weapon:'espada-da-vigilia'}})
 assert.equal((await u.jogo('recomecar',{})).erro,'sem_confirmacao');assert.equal((await heroi(u,'glad')).level,40)
 const r=await u.jogo('recomecar',{confirma:'RESETAR'});assert.deepEqual([r.heroi.level,r.heroi.xp,r.heroi.gold,r.heroi.kills,r.heroi.bag,r.heroi.equipment],[1,0,5000,0,[],{}]);assert.equal(r.ficha.atk,22)
 assert.deepEqual((await heroi(u,'glad')).bag,[])
})
caso('Casa de Caça compra todo o espólio de uma vez e deixa o resto na mochila',async()=>{
 const u=await entrar('glad',{gold:10,bag:['flauta-do-satiro','chifre-de-satiro','espada-da-vigilia','ferro-ritual','chifre-de-satiro']})
 const r=await u.jogo('vender_espolio',{});assert.equal(r.heroi.gold,10+3000+25+25);assert.deepEqual(r.heroi.bag,['espada-da-vigilia','ferro-ritual'])
 assert.equal((await u.jogo('vender_espolio',{})).erro,'sem_espolio')
})
caso('aljava acompanha o arco de duas mãos; escudo não; e a aljava é só do arqueiro',async()=>{
 const u=await entrar('arch',{level:30,bag:['arco-de-teixo','aljava-de-sylvaren','broquel-de-carvalho']})
 let r=await u.jogo('equipar',{posicao:0,item:'arco-de-teixo'});assert.equal(r.heroi.equipment.weapon,'arco-de-teixo')
 const bolsa=r.heroi.bag;assert.equal((await u.jogo('equipar',{posicao:bolsa.indexOf('broquel-de-carvalho'),item:'broquel-de-carvalho'})).erro,'outra_classe')
 r=await u.jogo('equipar',{posicao:bolsa.indexOf('aljava-de-sylvaren'),item:'aljava-de-sylvaren'});assert.equal(r.heroi.equipment.offhand,'aljava-de-sylvaren');assert.equal(Number(r.ficha.elementos.poison),6)
 const g=await entrar('glad',{level:30,bag:['aljava-de-sylvaren']});assert.equal((await g.jogo('equipar',{posicao:0,item:'aljava-de-sylvaren'})).erro,'outra_classe')
})
caso('equipar respeita classe, nível e duas mãos',async()=>{
 const u=await entrar('glad',{level:1,bag:['espada-da-vigilia','ramo-das-fontes','alabarda-de-hera','colete-de-peles']})
 assert.equal((await u.jogo('equipar',{posicao:1,item:'ramo-das-fontes'})).erro,'outra_classe');assert.equal((await u.jogo('equipar',{posicao:2,item:'alabarda-de-hera'})).erro,'outra_classe')
 let r=await u.jogo('equipar',{posicao:0,item:'espada-da-vigilia'});assert.equal(r.ficha.atk,30);assert.deepEqual(r.heroi.equipment,{weapon:'espada-da-vigilia'});assert.equal(r.heroi.bag.length,3)
 r=await u.jogo('retirar',{slot:'weapon'});assert.equal(r.ficha.atk,22);assert.equal(r.heroi.bag.at(-1),'espada-da-vigilia')
 r=await u.jogo('auto_equipar');assert.deepEqual(Object.keys(r.heroi.equipment).sort(),['chest','weapon'])
})
caso('forja: doze graus, custo pelo nível e pelo grau, Aço Estelar e Núcleo, energia que garante e encaixe nos marcos',async()=>{
 // Espada de nível 1 comum: custo 20 × grau². Até o +3 não falha e o +4 é testado com a energia cheia. Custo de quatro sucessos = 20+80+180+320 = 600 de ouro e 1+1+1+2 ferros.
 const u=await entrar('glad',{gold:100000,bag:Array(19).fill('ferro-ritual'),equipment:{weapon:'espada-da-vigilia'}})
 for(let i=1;i<=4;i++){
  if(i===4){const h=await heroi(u,'glad'),m=h.starKeys.equipment.weapon;h.joias[m].e=100;await mudar(u,'glad',{joias:h.joias})}
  const r=await u.jogo('forjar',{slot:'weapon'});assert.equal(r.heroi.equipment.weapon,'espada-da-vigilia~'+i);assert.equal(r.detalhe.falhou,false);assert.equal(r.detalhe.encaixe,i===3)}
 let h=await heroi(u,'glad');assert.equal(h.gold,100000-600);assert.equal(h.bag.length,19-5)
 const m=h.starKeys.equipment.weapon;assert.match(m,/^[0-9a-f]{24}$/);assert.equal(h.joias[m].s,1,'o +3 abre um encaixe')
 // +5 pede também 1 Aço Estelar; sem ele nada é gasto
 assert.equal((await u.jogo('forjar',{slot:'weapon'})).erro,'sem_aco');assert.equal((await heroi(u,'glad')).gold,100000-600)
 await mudar(u,'glad',{bag:[...Array(14).fill('ferro-ritual'),'aco-estelar']})
 const r=await u.jogo('forjar',{slot:'weapon'});assert.equal(r.heroi.gold,100000-1100);assert.equal(r.heroi.bag.length,12);assert(!r.heroi.bag.includes('aco-estelar'))
 assert.equal(r.heroi.equipment.weapon,r.detalhe.falhou?'espada-da-vigilia~4':'espada-da-vigilia~5');assert.equal(r.detalhe.energia,r.detalhe.falhou?20:0)
 // cada falha guarda 20 de energia; com 100 o grau seguinte não falha e ela zera
 await mudar(u,'glad',{gold:9e6,bag:[...Array(3).fill('ferro-ritual'),'nucleo-de-ruptura'],equipment:{weapon:'espada-da-vigilia~9'},joias:{[m]:{s:0,p:[],e:100}}})
 const c=await u.jogo('forjar',{slot:'weapon'});assert.equal(c.detalhe.falhou,false);assert.equal(c.heroi.equipment.weapon,'espada-da-vigilia~10');assert.equal(c.heroi.joias[m].e,undefined);assert.deepEqual(c.heroi.bag,[])
 let falhas=0;for(let k=0;k<40&&!falhas;k++){await mudar(u,'glad',{gold:9e6,bag:[...Array(3).fill('ferro-ritual'),'nucleo-de-ruptura'],equipment:{weapon:'espada-da-vigilia~9'},joias:{[m]:{s:0,p:[],e:90}}})
  const x=await u.jogo('forjar',{slot:'weapon'});if(x.detalhe.falhou){falhas++;assert.equal(x.heroi.joias[m].e,100,'energia para em 100');assert.equal(x.heroi.equipment.weapon,'espada-da-vigilia~9')}}
 assert(falhas,'o +10 pode falhar')
 // peça no grau máximo, falta de ferro e falta de Núcleo
 await mudar(u,'glad',{bag:['ferro-ritual'],equipment:{weapon:'espada-da-vigilia~12'}});assert.equal((await u.jogo('forjar',{slot:'weapon'})).erro,'forja_maxima')
 await mudar(u,'glad',{bag:['ferro-ritual'],equipment:{weapon:'espada-da-vigilia~4'}});assert.equal((await u.jogo('forjar',{slot:'weapon'})).erro,'sem_ferro')
 await mudar(u,'glad',{bag:Array(3).fill('ferro-ritual'),equipment:{weapon:'espada-da-vigilia~7'}});assert.equal((await u.jogo('forjar',{slot:'weapon'})).erro,'sem_nucleo')
 // Hrimvald (44 de ataque) chega a 66 no +10 e 63 no +9
 const g=await b.sql(`select (atributos->>'atk')::int a,forja_custo c from ${P}cat_itens where id in ('fio-da-geada~10','fio-da-geada~9') order by id`)
 assert.deepEqual(g.map(x=>x.a),[66,63]);assert.equal(g[1].c,Math.round((10+350)*100*2.5))// Hrimvald era nível 60: na escala até 75 virou 35
})
caso('Encantadora: reencantar dobra o custo e respeita a linha selada, selar gasta Selo Arcano, infundir troca o elemento da arma',async()=>{
 const it=(await b.sql(`select i.id,i.nivel,i.classes,i.atributos,${P}afixos_mapa()->i.id a from ${P}cat_itens i where i.slot='weapon' and 'glad'=any(i.classes) and i.id not like '%~%' and not i.eco and not coalesce(i.premium,false) and (select count(*) from jsonb_object_keys(${P}afixos_mapa()->i.id))>=2 order by i.nivel limit 1`))[0]
 const cl='glad',custo=100+30*it.nivel,u=await entrar(cl,{level:100,gold:1e6,bag:['selo-arcano','selo-arcano',...Array(10).fill('escama-de-dragao')],equipment:{weapon:it.id}})
 const pedir=(op,o={})=>u.jogo(op,{slot:'weapon',item:it.id,...o}),linhas=Object.keys(it.a)
 assert.equal((await pedir('reencantar',{item:'espada-da-vigilia~9'})).erro,'mudou')
 // selar uma linha gasta um selo; a última linha solta não pode ser selada
 let r=await pedir('selar',{linha:linhas[0]});assert.equal(r.detalhe.selada,true);assert.equal(r.heroi.bag.filter(i=>i==='selo-arcano').length,1);const m=r.heroi.starKeys.equipment.weapon
 assert.deepEqual(r.heroi.joias[m].a,it.a);assert.deepEqual(r.heroi.joias[m].sel,[linhas[0]])
 if(linhas.length===2)assert.equal((await pedir('selar',{linha:linhas[1]})).erro,'selo_maximo')
 assert.equal((await pedir('selar',{linha:'nada'})).erro,'mudou')
 // reencantar: a selada fica, o número de linhas também; o custo dobra a cada vez até 8×
 let ouro=1e6;for(let v=0;v<5;v++){r=await pedir('reencantar');const c=custo*2**Math.min(3,v);ouro-=c;assert.equal(r.detalhe.custo,c);assert.equal(r.heroi.gold,ouro)
  const a=r.heroi.joias[m].a;assert.deepEqual(a[linhas[0]],it.a[linhas[0]]);assert.equal(Object.keys(a).length,linhas.length);assert.equal(r.heroi.joias[m].r,v+1)}
 // a ficha conta as linhas da peça, não as do catálogo
 await b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2,'joias',$3,'a'],'{"crit":9}'::jsonb),rev=rev+1 where user_id=$1`,[u.id,cl,m])
 const f=(await b.sql(`select ${P}atributos_peca(i,'{"a":{"crit":9}}'::jsonb) a from ${P}cat_itens i where id=$1`,[it.id]))[0].a;assert.equal(Number(f.crit),9)
 // destravar é grátis
 await mudar(u,cl,{joias:{[m]:{s:0,p:[],a:it.a,sel:[linhas[0]],r:3}}});r=await pedir('selar',{linha:linhas[0]});assert.equal(r.detalhe.selada,false);assert.deepEqual(r.heroi.joias[m].sel,[])
 // infundir: 10 espólios da hunt do elemento; de novo no mesmo elemento, não
 assert.equal((await pedir('infundir',{elemento:'nada'})).erro,'elemento_invalido');assert.equal((await pedir('infundir',{elemento:'ice'})).erro,'sem_material')
 r=await pedir('infundir',{elemento:'fire'});assert.equal(r.heroi.joias[m].el,'fire');assert(!r.heroi.bag.includes('escama-de-dragao'));assert.equal((await pedir('infundir',{elemento:'fire'})).erro,'ja_infundida')
 const e=(await b.sql(`select ${P}atributos_peca(i,'{"el":"fire"}'::jsonb) a from ${P}cat_itens i where id=$1`,[it.id]))[0].a;assert.deepEqual(Object.keys(e.elements),['fire']);assert(e.elements.fire>=10)
 // sem ouro e longe da casa
 await mudar(u,cl,{gold:5});assert.equal((await pedir('reencantar')).erro,'sem_ouro');await ir(u,alvo('w_rat'));assert.equal((await pedir('reencantar')).erro,'longe_da_vila')
})
caso('Ofícios: as jóias antigas viram a cor equivalente em conta e Mercado, e as peças que já existiam ficam iguais',async()=>{
 // gravado direto na conta, como estava antes da migração: a entrada no jogo já não aceita os nomes antigos
 const u=await entrar('glad',{gold:500,bag:[]});await mudar(u,'glad',{bag:['joia-critico-2','joia-res-fogo-3','espada-da-vigilia'],equipment:{weapon:'espada-da-vigilia~3'},starKeys:{equipment:{weapon:M1},bag:{}},joias:{[M1]:{s:2,p:['joia-impacto-1','joia-roubo-4']}}})
 await b.db.exec(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','oficios.sql'),'utf8'))
 for(const f of ['bigorna.sql','encantos.sql','ouro-da-conta.sql','depot.sql','revisao-geral.sql','bolsa-trancada.sql','venda-de-tudo.sql','forca-itens.sql'])await b.db.exec(require('node:fs').readFileSync(require('node:path').join(__dirname,'..',f),'utf8')) // os que vieram depois trocam as mesmas funções
 const h=await heroi(u,'glad');assert.deepEqual(h.bag,['joia-prisma-2','joia-fogo-3','espada-da-vigilia']);assert.deepEqual(h.joias[M1],{s:2,p:['joia-fisico-1','joia-prisma-4']});assert.equal(h.equipment.weapon,'espada-da-vigilia~3');assert.equal(h.gold,500)
 assert.equal(Number((await um(`select count(*) n from ${P}world_accounts where data::text ~ '"joia-(critico|velocidade|roubo|impacto|res-[a-z]+)-'`)).n),0)
})
caso('poção, descanso e renascimento',async()=>{
 const u=await entrar('mage',{pots:1});assert((await u.jogo('pocao')).ok);assert.equal((await u.jogo('pocao')).erro,'sem_pocao')
 assert.equal((await u.jogo('descansar')).erro,'sem_casa');assert.equal((await u.jogo('renascer')).mp,215)
})
caso('Poeira Estelar: a marca nasce no servidor e o imbuimento custa 100 de Poeira e 5.000 de ouro, por 12 h de caça',async()=>{
 const u=await entrar('glad',{gold:4999,equipment:{weapon:'espada-da-vigilia'}});await b.sql(`insert into ${P}star_wallets(owner_id,hero,dust) values($1,'glad',100)`,[u.id])
 const tenta=()=>u.jogo('inscrever',{slot:'weapon',item:'espada-da-vigilia',escolha:'power',ouro:0,poeira:0})
 assert.equal((await tenta()).erro,'sem_ouro')
 assert.equal(Number((await b.sql(`select dust from ${P}star_wallets where owner_id=$1`,[u.id]))[0].dust),100)
 await mudar(u,'glad',{gold:5000})
 await b.sql(`update ${P}star_wallets set dust=99 where owner_id=$1`,[u.id])
 assert.equal((await tenta()).erro,'sem_poeira');assert.equal((await heroi(u,'glad')).gold,5000)
 await b.sql(`update ${P}star_wallets set dust=100 where owner_id=$1`,[u.id])
 let r=await u.jogo('inscrever',{slot:'weapon',item:'espada-da-vigilia',escolha:'power',dust:999});assert.equal(r.erro,undefined,r.erro);assert.equal(r.stellar.dust,0);assert.equal(Number(r.ficha.poder),1.03)
 const marca=r.heroi.starKeys.equipment.weapon;assert.match(marca,/^[0-9a-f]{24}$/);assert.equal(r.stellar.marks[marca].resta,43200);assert.equal(r.heroi.gold,0)
 r=await u.jogo('inscrever',{slot:'weapon',item:'espada-da-vigilia',escolha:'leech'});assert.equal(r.erro,'sem_poeira')
 // sem tempo de caça, o bônus sai da ficha: com resta 0, desequipar e equipar de novo não devolve o 5%
 await b.sql(`update ${P}star_wallets set marks=jsonb_set(marks,array[$2::text,'resta'],'0') where owner_id=$1`,[u.id,marca])
 r=await u.jogo('retirar',{slot:'weapon'});r=await u.jogo('equipar',{posicao:r.heroi.bag.length-1,item:'espada-da-vigilia'});assert.equal(Number(r.ficha.poder),1,'imbuimento acabado não conta')
 await b.sql(`update ${P}star_wallets set marks=jsonb_set(marks,array[$2::text,'resta'],'43200') where owner_id=$1`,[u.id,marca])
 r=await u.jogo('retirar',{slot:'weapon'});assert.equal(Number(r.ficha.poder),1);assert.equal(Object.values(r.heroi.starKeys.bag)[0],marca)
 r=await u.jogo('equipar',{posicao:r.heroi.bag.length-1,item:'espada-da-vigilia'});assert.equal(Number(r.ficha.poder),1.03)
})
caso('Eco desperto: custa 5.000, dura 3 h, recarga de 12 h depois, e recusa não cobra',async()=>{
 const cfg=(await b.sql(`select valor from ${P}cat_config where chave='eco'`))[0].valor,id='eco-medusa-olho-da-penumbra',item=(await b.sql(`select atributos from ${P}cat_itens where id=$1`,[id]))[0].atributos,on=cfg.pecas[id]
 const u=await entrar('clerig',{level:200,gold:4999,equipment:{ring:id}}),ouro=async()=>(await heroi(u,'clerig')).gold,ativa=(extra={})=>u.jogo('despertar',{slot:'ring',item:id,ouro:cfg.ouro,...extra}),relogio=h=>b.sql(`update ${P}star_wallets set activated=now()-make_interval(secs=>$2) where owner_id=$1`,[u.id,h*3600])
 const soma=o=>Object.values(o||{}).reduce((a,v)=>a+Number(v),0),antes=(await u.jogo('ecos',{ligar:true})).ficha
 assert.equal((await ativa()).erro,'sem_ouro');assert.equal(await ouro(),4999)
 await mudar(u,'clerig',{gold:12000});assert.equal((await ativa({ouro:undefined})).erro,'mudou','página antiga não paga');assert.equal((await ativa({ouro:1})).erro,'mudou');assert.equal(await ouro(),12000)
 const r=await ativa();assert.equal(r.erro,undefined,r.erro);assert.equal(r.stellar.error,null);assert.equal(r.heroi.gold,7000)
 for(const k of ['magico','penetra','roubo','crit'])assert(Math.abs(Number(r.ficha[k]||0)-Number(antes[k]||0)-((on[k]||0)-(item[k]||0)))<.001,k+' desperto '+JSON.stringify([antes[k],r.ficha[k],item[k],on[k]]))
 assert.equal(Number(r.ficha.resist_itens)-Number(antes.resist_itens),soma(on.resist)-soma(item.resist))
 assert(!Object.values(r.heroi.joias||{}).some(j=>'eco' in j),'a marca de desperto não entra na mochila')
 assert.equal((await b.sql(`select count(*)::int n from ${P}livro_razao where user_id=$1 and tipo='despertar'`,[u.id]))[0].n,1)
 // Dois pedidos: o segundo é recusado e não cobra.
 assert.equal((await ativa()).erro,'recarga');assert.equal(await ouro(),7000)
 const ficha=async h=>{await relogio(h);await b.sql(`update ${P}combate set ficha_ate=now() where user_id=$1`,[u.id]);return Number((await u.sync({rev:-1})).ficha.penetra||0)}
 assert.equal(await ficha(2.99),on.penetra);assert.equal(await ficha(3.01),item.penetra)
 await relogio(14.99);assert.equal((await ativa()).erro,'recarga');assert.equal(await ouro(),7000);await relogio(15.01);assert.equal((await ativa()).heroi.gold,2000)
})
caso('peça de mago com linhas próprias: físico vale como mágico, e despertar guarda o imbuimento',async()=>{
 const l=await b.sql(`select i.id,i.classes,i.atributos,${P}atributos_peca(i,jsonb_build_object('a','{"fisico":7}'::jsonb)) a,${P}atributos_peca(i,null) s from ${P}cat_itens i where i.id=i.base and i.atributos ? 'fisico' and i.classes && '{mage,pyro,clerig}' and not i.classes && '{glad,viking,arch,dwarf,monk}'`);assert(l.length>5,'peças '+l.length)
 for(const r of l){assert.equal(r.a.fisico,undefined,r.id);assert.equal(r.s.fisico,undefined,r.id);assert(r.s.magico>=r.atributos.fisico,r.id);assert(r.a.magico>=(r.atributos.eco?0:1),r.id)}
 const id='eco-medusa-olho-da-penumbra',u=await entrar('clerig',{level:200,gold:12000,equipment:{ring:id}});let r=await u.jogo('despertar',{slot:'ring',item:id,ouro:5000});const m=r.heroi.starKeys.equipment.ring
 await b.sql(`update ${P}star_wallets set activated=now()-interval '16 hours',marks=jsonb_set(marks,array[$2::text],(marks->$2::text)||'{"choice":"mana","resta":40000}') where owner_id=$1`,[u.id,m])
 r=await u.jogo('despertar',{slot:'ring',item:id,ouro:5000});assert.equal(r.erro,undefined);assert(r.stellar.marks[m].resta>39000,JSON.stringify(r.stellar.marks));assert.equal(r.stellar.marks[m].choice,'mana')
})
caso('Poder: dano físico só conta para quem bate com físico',async()=>{
 const p=async f=>(await b.sql(`select ${P}poder($1::jsonb) n`,[JSON.stringify({atk:500,def:100,mdef:100,hp:3000,mp:1000,crit:20,...f})]))[0].n
 assert.equal(await p({kind:'holy',fisico:10}),await p({kind:'holy'}));assert(await p({kind:'holy',magico:10})>await p({kind:'holy'}));assert(await p({kind:'slash',fisico:10})>await p({kind:'slash'}));assert.equal(await p({kind:'slash',magico:10}),await p({kind:'slash'}))
})
caso('Eco pessoal nasce, apanha e paga no servidor',async()=>{
 const u=await entrar('glad',{level:150,bag:[],ecos:{on:true}}),c=alvo('inf_diabrete');await ir(u,c);await novo(c[0])
 const st=async o=>b.sql(`update ${P}combate set estado=estado||$2::jsonb where user_id=$1`,[u.id,JSON.stringify(o)])
 await st({eco:{id:'abc',tipo:'w_dragon',nivel:150,hp:50,max:8793,area:Math.floor(u.y/2048),ate:Date.now()/1000+700}})
 let r=await u.pacote({eco:[['abc',5]]});assert.equal(r.eco.hp,50,'sem uso não há dano')
 r=await u.pacote({usos:[['q',0]],eco:[['abc',1.95]]});assert.equal(r.eco,null);assert.equal(r.premios[0].modo,'eco');assert.match(r.heroi.bag.join(),/eco-dragon-(trofeu|parte|vestigio)/)
 assert.equal((await u.pacote({usos:[['r',0]],eco:[['abc',1.95]]})).premios.length,0)
 // sorteio: com 60 s acumulados e várias tentativas, um Eco aparece
 let nasceu=0;for(let i=0;i<900&&!nasceu;i++){await st({eco_seg:59.99,eco_risco:0,caca_ate:Date.now()/1000+50});await b.sql(`update ${P}combate set quando=now()-interval '1 second' where user_id=$1`,[u.id]);await b.sql(`delete from ${P}ritmo`);if((await u.sync()).eco)nasceu=i+1}
 assert(nasceu,'nenhum Eco em 900 minutos')
})
const abrirSalas=(sempre=true,extra={})=>b.sql(`update ${P}cat_config set valor=valor||$1::jsonb where chave='salas'`,[JSON.stringify({sempre,...extra})])
caso('sala de chefe: dano e prêmio do servidor, uma vez por dia',async()=>{
 await abrirSalas()
 // Vida do catálogo (Grifo Real nível 50: 37 240) ×5: a sala é feita para 5 jogadores.
 const u=await entrar('glad',{level:60,bag:[]}),e=await u.jogo('sala',{op:'enter',boss:'w_gryphon'});assert.equal(e.hp,VIDA_SALA);assert.equal(e.max,VIDA_SALA)
 const luta=(seq,extra)=>u.jogo('sala',{op:'fight',run:e.run,seq,x:1000,y:800,life:100,...extra})
 let r=await luta(1,{damage:5000,golpe:99});assert.equal(r.hp,VIDA_SALA,'dano declarado não vale')
 r=await luta(2,{usos:[['f',0]],golpe:99});assert(r.hp<VIDA_SALA&&r.hp>VIDA_SALA-1200,'vida '+r.hp);const hp=r.hp
 r=await luta(2,{usos:[['q',0]],golpe:99});assert.equal(r.hp,hp,'sequência repetida')
 await b.sql(`update ${P}boss_rooms set health=1 where run=$1`,[e.run]);await b.passar(u,30)
 r=await luta(3,{usos:[['q',0]],golpe:1.95});assert.equal(r.won,true);assert.equal(r.premios[0].xp,150*(22+11*60),'150 monstros do nível 60 (xp-do-55.sql)');assert.equal(r.heroi.kills,1)
 r=await luta(4,{});assert.equal(r.premios.length,0);await u.jogo('sala',{op:'leave',run:e.run});assert.equal((await u.jogo('sala',{op:'enter',boss:'w_gryphon'})).error,'cooldown')
})
caso('luta junta: golpe de monstro só vale de quem o controla e chega uma vez a quem está perto',async()=>{
 const pos=async(u,x,y)=>{u.x=x;u.y=y;await b.sql(`update ${P}players set x=$2,y=$3,updated_at=now()-interval '1 minute' where user_id=$1`,[u.id,x,y]);await u.sync()}
 const d=b.criaturas.find(c=>c[1]==='w_rat_gigante'),i=d[0],x=d[2]*32+16,y=d[3]*32+16,de=(r,w)=>(r.luta||[]).find(l=>l[0]===w.id)
 const u=await entrar(),v=await entrar(),longe=await entrar();await junta(u,v,longe);await pos(u,x+32,y);await pos(v,x+96,y);await pos(longe,x>1000?x-1300:x+1300,y);const g=await novo(i)
 await b.sql(`update ${P}olimpo_spawns set owner_id=null,seen=null where i=$1`,[await linha(i)])
 const poses=[[i,x,y,null,false]],golpe=(n,ger=g,bicho=i)=>[n,40,'m',bicho,ger,0,0,d[2],d[3],d[2]+1,d[3],300,0,0,u.id]
 let r=await u.sync({poses,vp:80,lances:[golpe(1)]});assert.equal(r.mobs.find(m=>m[0]===i)[6],true,'u devia controlar o monstro')
 r=await v.sync();let l=de(r,u);assert(l,'v não recebeu os lances de u');assert.equal(l[1],80);assert.equal(l[2].length,1)
 {const [gravado,n,t0,tipo,...resto]=l[2][0];assert.deepEqual([n,tipo,...resto.slice(0,3)],[1,'m',i,g,0]);assert.equal(gravado-t0,40);assert(r.agora>=gravado)}
 // reenvio não repete, e o que já foi ouvido não volta
 await u.sync({poses,lances:[golpe(1)]});assert.equal(de(await v.sync(),u)[2].length,1);assert.equal(de(await v.sync({ouvi:r.agora+200}),u)[2].length,0)
 // v não controla o monstro: o golpe inventado some; a habilidade dele e o atordoar passam
 await v.sync({poses,lances:[golpe(5),[6,0,'h','q',i,10,20,30,40,1,0],[7,0,'s',i,g,'t',1500]]});assert.deepEqual(de(await u.sync({poses}),v)[2].map(e=>e[3]),['h','s'])
 // geração velha, monstro que não existe, tipo desconhecido, objeto no meio e texto comprido: nada passa
 r=await v.sync();await u.sync({poses,lances:[golpe(7,g+9),golpe(8,g,99999),golpe(12,g,100000+i),[9,0,'x',1,1,1],'nada',[10,0,'h',{a:1},1,1],[11,0,'h','q'.repeat(60),1,1]]});assert.deepEqual(de(await v.sync({ouvi:r.agora+125}),u)[2],[])
 // pedido leve, entre um sync e outro: leva e traz só os lances, com as mesmas regras; quem não fez sync não vê ninguém
 r=await u.jogo('luta',{vp:55,lances:[golpe(30),golpe(31,g+9)]});assert.deepEqual(Object.keys(r).sort(),['agora','luta']);r=await v.jogo('luta',{ouvi:r.agora-5,lances:[golpe(32)]})
 assert.deepEqual([de(r,u)[1],...de(r,u)[2].filter(e=>e[1]>=30).map(e=>e[1])],[55,30]);assert(!de(await u.jogo('luta',{}),v)[2].some(e=>e[1]===32),'golpe inventado passou no pedido leve')
 {const w=await entrar();await b.sql(`delete from ${P}luta where user_id=$1`,[w.id]);assert.deepEqual(Object.keys(await w.jogo('luta',{lances:[golpe(33)]})),['agora'])}await falha(u.jogo('luta',{lease:crypto.randomUUID()}),/session_replaced/)
 // pacote torto não derruba o pedido, e quem está longe não recebe nada
 assert((await u.sync({poses,lances:[['x','y','m','z','w']]})).self);assert.equal(de(await longe.sync(),u),undefined)
 await falha(b.db.transaction(async tx=>{await tx.exec('set local role authenticated');await tx.query(`select * from ${P}luta`)}),/permission denied/)
 await novo(i)
})
caso('luta junta: na sala de chefe só quem controla o chefe avisa o golpe; quem abre o mapa passa o controle',async()=>{
 await abrirSalas();const u=await entrar('glad',{level:60}),v=await entrar('arch',{level:60}),[g]=await b.sql(`insert into ${P}parties(leader_id) values($1) returning id`,[u.id])
 for(const w of [u,v])await b.sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,w.id])
 const e=await u.jogo('sala',{op:'enter',boss:'w_gryphon',party:true}),f=await v.jogo('sala',{op:'enter',boss:'w_gryphon',party:true});assert.equal(e.run,f.run)
 const luta=(w,seq,extra={})=>w.jogo('sala',{op:'fight',run:e.run,seq,x:1000,y:800,life:100,pose:[1200,784,false,null],...extra}),magia=n=>[n,30,'m',-1,0,1,0,37,24,38,24,850,0,0,null]
 let r=await luta(u,1);assert.equal(r.mine,true);await luta(v,1);r=await luta(u,2,{lances:[magia(1)]});assert.equal(r.players.length,1);assert(r.players[0].t>0&&r.agora>0)
 r=await luta(v,2,{lances:[magia(1)]});assert.equal(r.mine,false);assert.deepEqual(r.luta[0][2].map(l=>l.slice(3,7)),[['m',-1,0,1]])
 r=await luta(u,3);assert.deepEqual(r.luta[0][2],[],'golpe inventado por quem não controla passou')
 // u abre o mapa: v passa a controlar na hora, e continua com ele quando u volta
 r=await luta(u,4,{pausa:true});assert.equal(r.mine,false);assert.equal((await luta(v,3)).mine,true);assert.equal((await luta(u,5)).mine,false)
 for(const w of [u,v])await w.jogo('sala',{op:'leave',run:e.run})
})
caso('vitória sem resposta é paga na próxima entrada',async()=>{
 const u=await entrar('glad',{level:60});await b.sql(`insert into ${P}boss_wins(player,hero,boss,won_at,run) values($1,'glad','w_rider',now(),gen_random_uuid())`,[u.id])
 let r=await u.jogo('join',{class_id:'glad',nick:u.nick});assert.equal(r.premios[0].criatura,'w_rider');assert.equal(r.state.characters.glad.kills,1)
 r=await u.jogo('join',{class_id:'glad',nick:u.nick});assert.equal(r.premios.length,0)
})
caso('livro-razão fecha a conta e não aceita alteração',async()=>{
 const u=await entrar('glad',{gold:500,bag:['ferro-ritual']}),c=alvo('kob')
 await ir(u,c);for(let i=0;i<3;i++)await abater(u,c)
 u.x=1040;u.y=784;await b.sql(`update ${P}players set x=1040,y=784 where user_id=$1`,[u.id]);await u.sync()
 assert((await u.jogo('comprar_pocao',{quantas:1})).ok);assert((await u.jogo('vender',{posicao:0,item:'ferro-ritual'})).ok);await u.jogo('comprar',{item:'alabarda-de-hera'})
 const l=await b.sql(`select * from ${P}livro_razao where user_id=$1 order by id`,[u.id])
 assert.deepEqual(l.map(r=>r.tipo).slice(-3),['caca','comprar_pocao','vender']);assert.equal(l.at(-3).detalhe.abates,3)
 // `entrar` mexe no saldo direto no banco para montar o teste; dali em diante cada linha começa onde a outra parou
 for(let i=l.length-2;i<l.length;i++)assert.equal(Number(l[i].antes),Number(l[i-1].depois))
 assert.equal(Number(l.at(-1).depois),(await heroi(u,'glad')).gold)
 for(const q of [`update ${P}livro_razao set valor=0`,`delete from ${P}livro_razao`,`truncate ${P}livro_razao`])await falha(b.sql(q),/não pode ser alterado/)
})
caso('vinte compras ao mesmo tempo com saldo para uma',async()=>{
 const u=await entrar('glad',{gold:30,bag:[]});const r=await Promise.all(Array.from({length:20},()=>u.jogo('comprar',{item:'espada-da-vigilia'})))
 assert.equal(r.filter(x=>x.ok).length,1);const c=await heroi(u,'glad');assert.equal(c.gold,10);assert.equal(c.bag.length,1)
})
caso('limite de pedidos por conta, sem afetar as outras',async()=>{
 const u=await entrar(),v=await entrar();let barrados=0
 for(let i=0;i<220;i++)try{await u.jogo('pocao')}catch(e){assert.match(e.message,/rapido_demais/);barrados++}
 assert(barrados>15,'barrados '+barrados);assert((await v.jogo('pocao')).ok)
 await b.sql(`update ${P}ritmo set inicio=now()-interval '11 seconds' where user_id=$1`,[u.id]);await u.sync()
})
caso('o limite vale para carregar, party, casas e pedidos recusados',async()=>{
 const barra=async(fn,teto)=>{let ok=0,barrados=0;for(let i=0;i<teto+15;i++)try{await fn();ok++}catch(e){if(/rapido_demais/.test(e.message))barrados++;else ok++}assert.equal(ok,teto);assert.equal(barrados,15)}
 const zerar=u=>b.sql(`delete from ${P}ritmo where user_id=$1`,[u.id])
 const u=await entrar();await zerar(u)
 await barra(()=>u.jogo('load'),200);await zerar(u)
 await barra(()=>u.jogo('vender',{lease:crypto.randomUUID(),posicao:0}),200)
 await barra(()=>u.rpc('rp_pixel_party',{op:'status'}),40);await zerar(u)
 await barra(()=>u.rpc('rp_pixel_party',{op:'invite',payload:{target:crypto.randomUUID()}}),40)
 await barra(()=>u.rpc('rp_town_houses',{op:'list'}),20)
 await zerar(u);assert((await u.sync()).self)
})
caso('erro de regra desfaz tudo e chega ao jogo com a mesma mensagem',async()=>{
 const u=await entrar('glad',{gold:30,bag:[]}),antes=await heroi(u,'glad')
 await falha(u.jogo('comprar',{lease:crypto.randomUUID(),item:'espada-da-vigilia'}),/^session_replaced$/)
 await falha(u.rpc('rp_pixel_party',{op:'kick',payload:{target:u.id}}),/^leader_only$/);assert.deepEqual(await heroi(u,'glad'),antes)
})
caso('um nome pertence a uma conta, mesmo escrito de outro jeito',async()=>{
 const dono=await b.usuario(),outro=await b.usuario(),join=(u,nick,c='glad')=>u.jogo('join',{class_id:c,nick})
 await join(dono,'Olívia Lua');await join(dono,'Olívia Lua','mage');await join(dono,'Segundo Nome','pyro')
 for(const n of ['Olívia Lua','olivia lua','OLIVIA-LUA','Ol1via_Lua','OliviaLua','segundo nome'])await falha(join(outro,n),/^nome_em_uso$/)
 for(const n of ['Оlivia Lua','Olivia\u200b Lua','Olivia Lua!','---','a b','<b>oi</b>','N\u00famero\u0301'])await falha(join(outro,n),/^invalid_nickname$/)
 assert.equal((await b.sql(`select count(*)::int n from ${P}world_accounts where user_id=$1`,[outro.id]))[0].n,0)
 await join(outro,'Zé 2');await join(dono,'Olívia Lua')
 const corrida=await Promise.all(Array.from({length:8},async()=>join(await b.usuario(),'Mesmo Nome').then(()=>1,e=>{assert.match(e.message,/nome_em_uso/);return 0})))
 assert.equal(corrida.reduce((a,v)=>a+v),1)
 await b.sql('delete from auth.users where id=$1',[dono.id]);await join(outro,'Olivia Lua','mage')
})
caso('placa da casa usa o nome do servidor',async()=>{
 const u=await entrar(),v=await entrar(),casa=(q,op,house)=>q.rpc('rp_town_houses',{op,house,nickname:'Outro Jogador'})
 let r=await casa(u,'claim',3);assert.equal(r.result,'claimed');assert.deepEqual(r.homes.find(h=>h.id===3),{id:3,nick:u.nick,mine:true})
 assert.equal((await casa(v,'claim',3)).result,'occupied');assert.equal((await casa(u,'claim',4)).result,'already_owned');assert.equal((await casa(v,'release',3)).result,'not_owner')
 assert.equal((await casa(u,'release',3)).result,'released');await falha(casa(await b.usuario(),'claim',3),/enter_online_first/)
})
caso('tabela e função novas em public nascem fechadas',async()=>{
 await b.db.exec('create table public.nova(id serial,x text);create function public.nova_f() returns int language sql as $$select 1$$')
 for(const papel of ['anon','authenticated']){
  const r=(await b.sql(`select has_table_privilege($1,'public.nova','select,insert,update,delete,truncate') t,has_sequence_privilege($1,'public.nova_id_seq','usage,select,update') s,has_function_privilege($1,'public.nova_f()','execute') f`,[papel]))[0]
  assert.deepEqual(r,{t:false,s:false,f:false})
  for(const f of ['contar_pedido(text)','reservar_nome(uuid,text)','chave_nome(text)'])assert.equal((await b.sql(`select has_function_privilege($1,'${P}${f}','execute') f`,[papel]))[0].f,papel==='authenticated'&&f.startsWith('contar'))
 }
 await b.db.exec('drop table public.nova;drop function public.nova_f()')
})
caso('sessão de outra aba, outro jogador e acesso direto são barrados',async()=>{
 const u=await entrar(),v=await entrar()
 await falha(u.jogo('sync',{class_id:'glad',x:1,y:1,lease:v.lease}),/session_replaced/);await falha(u.jogo('vender',{lease:crypto.randomUUID(),posicao:0}),/session_replaced/)
 const rodar=q=>b.db.transaction(async tx=>{await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:u.id,session_id:u.sid})]);await tx.exec('set local role authenticated');await tx.query(q)})
 for(const q of [`select * from ${P}world_accounts`,`update ${P}combate set estado='{}'`,`select * from ${P}cat_itens`,`select ${P}premiar('{}','{}','glad','{}','liz',1,0,1,true,'caca',null)`,`select ${P}fazer_ficha(auth.uid(),'glad','{}')`])await falha(rodar(q),/permission denied/)
 await falha(b.db.transaction(async tx=>{await tx.exec('set local role anon');await tx.query("select public.rp_jogo('load','{}')")}),/permission denied/)
})
caso('entradas antigas: abertas antes de trancar, fechadas depois, e o jogo segue',async()=>{
 const falso={characters:{glad:{nick:'Falso',level:900,gold:1e6,bag:['eco-demon-trofeu'],equipment:{}}},nick:'Falso',last:'glad'}
 if(!b.trancado){ // prova que o furo existia
  const u=await b.usuario();await u.rpc('rp_pixel_preview',{op:'save',payload:{state:falso}});assert.equal((await u.jogo('join',{class_id:'glad',nick:'Falso'})).state.characters.glad.level,900)
  await b.trancar()
 }
 const u=await entrar();const c=await heroi(u,'glad')
 await falha(u.rpc('rp_pixel_preview',{op:'save',payload:{state:falso}}),/permission denied/)
 for(const [fn,op,extra] of [['rp_world','save',{class_id:'glad',seq:1,character:{level:900,bag:[],equipment:{}}}],['rp_world','join',{class_id:'glad',nick:u.nick}],['rp_stellar','sync',{class_id:'glad',x:1040,y:784,hits:[]}],['rp_boss_room','fight',{damage:5000}]])
  await falha(u.rpc(fn,{op,payload:{lease:u.lease,...extra}}),/Recarregue a página/)
 const direto=q=>b.db.transaction(async tx=>{await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:u.id,session_id:u.sid})]);await tx.exec('set local role authenticated');await tx.query(q)})
 for(const f of ['world_command','stellar_command','boss_room_command','command'])await falha(direto(`select ${P}${f}('load','{}')`),/permission denied/)
 assert.deepEqual(await heroi(u,'glad'),c);assert((await u.sync()).self);assert((await u.jogo('sala',{op:'status'})).remaining);assert((await u.jogo('estrelas')).stellar)
})
caso('segundo anel: dois anéis ficam equipados, um em cada espaço, e continuam depois de reabrir',async()=>{
 const u=await entrar('glad',{level:30,bag:['aro-de-cobre','aro-de-cobre']})
 let r=await u.jogo('equipar',{posicao:0,item:'aro-de-cobre'});assert.equal(r.erro,undefined);assert.equal(r.heroi.equipment.ring,'aro-de-cobre')
 r=await u.jogo('equipar',{posicao:0,item:'aro-de-cobre',slot:'ring2'});assert.equal(r.erro,undefined)
 assert.equal(r.heroi.equipment.ring,'aro-de-cobre');assert.equal(r.heroi.equipment.ring2,'aro-de-cobre');assert.deepEqual(r.heroi.bag,[])
 r=await u.jogo('retirar',{slot:'ring2'});assert.equal(r.erro,undefined);assert.equal(r.heroi.equipment.ring2,undefined);assert.deepEqual(r.heroi.bag,['aro-de-cobre'])
})
caso('lotes: 100 unidades do mesmo item ocupam um espaço; a 101ª abre outro lote e a mochila cheia recusa',async()=>{
 const pocoes=n=>Array(n).fill('pocao-de-mana')
 assert.equal((await b.sql(`select ${P}ocupa($1::jsonb) n`,[JSON.stringify([...pocoes(100),'aro-de-cobre','aro-de-cobre','chifre-de-satiro'])]))[0].n,4)
 assert.equal((await b.sql(`select ${P}ocupa($1::jsonb) n`,[JSON.stringify(pocoes(101))]))[0].n,2)
 // 18 anéis + 99 poções = 19 espaços: mais uma poção cabe no lote; a 101ª precisaria de um espaço novo
 const u=await entrar('glad',{level:30,gold:100000,bag:[...Array(18).fill('aro-de-cobre'),...pocoes(99)]})
 let r=await u.jogo('comprar',{item:'pocao-de-mana'});assert.equal(r.erro,undefined);assert.equal(r.heroi.bag.filter(v=>v==='pocao-de-mana').length,100)
 r=await u.jogo('comprar',{item:'pocao-de-mana'});assert.equal(r.erro,'cheia')
 r=await u.jogo('comprar',{item:'aro-de-cobre'});assert.equal(r.erro,'cheia')
})
caso('conjuntos de classe: só a classe veste, não se compra, a armadura dá espaços e cai na hunt da faixa',async()=>{
 const u=await entrar('clerig',{level:170,gold:999999,bag:['peito-anjo-hazael','peito-campeao-de-eldravya']})
 let r=await u.jogo('comprar',{item:'peito-anjo-hazael'});assert(r.erro,'conjunto de classe não é vendido no catálogo')
 r=await u.jogo('equipar',{posicao:1,item:'peito-campeao-de-eldravya'});assert.equal(r.erro,'outra_classe')
 const antes=Number(r.ficha.espacos)
 r=await u.jogo('equipar',{posicao:0,item:'peito-anjo-hazael'});assert.equal(r.erro,undefined);assert.equal(r.heroi.equipment.chest,'peito-anjo-hazael')
 assert.equal(Number(r.ficha.espacos),antes+6);assert.equal(Number(r.ficha.elementos.holy),12)
 // as capas saíram do catálogo
 assert.equal((await b.sql(`select count(*)::int n from ${P}cat_itens where slot='back'`))[0].n,0)
 // cada classe tem 27 peças (3 faixas × 9 espaços; o Anão, sem mão secundária, 24), todas só dela, nos níveis 56, 64 e 150 (exceto o conjunto compartilhado da Cripta)
 const q=await b.sql(`select count(*)::int n,count(distinct classes)::int c from ${P}cat_itens where base=id and nivel in(56,64,150) and base not in ('capuz-da-lua-velada','manto-da-lua-velada','calcas-da-lua-velada','luvas-da-lua-velada','botas-da-lua-velada') and loja is null and kit and slot is not null and fonte is null`)
 assert.equal(q[0].n,213);assert.equal(q[0].c,8)
 // nenhuma peça de conjunto serve a duas classes (a Clériga não veste o conjunto do Arcanista)
 assert.equal((await b.sql(`select count(*)::int n from ${P}cat_itens where nivel in(56,64,150) and base not in ('capuz-da-lua-velada','manto-da-lua-velada','calcas-da-lua-velada','luvas-da-lua-velada','botas-da-lua-velada') and loja is null and kit and slot is not null and fonte is null and cardinality(classes)<>1`))[0].n,0)
 const m=await entrar('clerig',{level:170,bag:['peito-arquimago-de-arka']});assert.equal((await m.jogo('equipar',{posicao:0,item:'peito-arquimago-de-arka'})).erro,'outra_classe')
})
caso('custo de mana cresce com a mana máxima: o F gasta o da ficha mais 5% da mana',async()=>{
 const u=await entrar('glad',{level:100}),c=alvo('w_gargoyle');await ir(u,c);await novo(c[0])
 const f=(await b.sql(`select ficha,estado from ${P}combate where user_id=$1`,[u.id]))[0],max=Number(f.ficha.mp)
 const base=(await b.sql(`select custo from ${P}cat_habilidades where heroi='glad' and tecla='f'`))[0].custo
 await b.sql(`update ${P}combate set estado=estado||jsonb_build_object('mp',$2::numeric),quando=now() where user_id=$1`,[u.id,max])
 const r=await u.pacote({usos:[['f',0]]});assert.deepEqual(r.recusas,[])
 const gasto=max-Number(r.mp),esperado=base+Math.round(max*.05)
 assert(Math.abs(gasto-esperado)<2,'gastou '+gasto+', esperado '+esperado+' (mana máxima '+max+')')
 // com pouca mana, a mesma magia é recusada mesmo cobrindo o custo antigo
 await b.passar(u,23);await b.sql(`update ${P}combate set estado=estado||jsonb_build_object('mp',$2::numeric),quando=now() where user_id=$1`,[u.id,base+5-max*.08-6])
 assert.deepEqual((await u.pacote({usos:[['f',0]]})).recusas,['f'])
})
caso('poções: média e grande pedem nível, saem em lote de 10 e a de mana devolve a mana no servidor',async()=>{
 const u=await entrar('glad',{level:20,gold:5000,bag:['pocao-de-mana-media']})
 let r=await u.jogo('comprar',{item:'pocao-de-mana-media',quantas:10});assert.equal(r.erro,'nivel_baixo')
 r=await u.jogo('usar',{posicao:0,item:'pocao-de-mana-media'});assert.equal(r.erro,'nivel_baixo')
 r=await u.jogo('comprar',{item:'pocao-de-mana',quantas:10});assert.equal(r.erro,undefined);assert.equal(r.detalhe.quantas,10)
 assert.equal(r.heroi.bag.filter(v=>v==='pocao-de-mana').length,10);assert.equal(r.heroi.gold,5000-200)
 r=await u.jogo('comprar',{item:'pocao-de-mana',quantas:500});assert.equal(r.detalhe.quantas,100,'no máximo 100 por compra')
 r=await u.jogo('comprar',{item:'aro-de-cobre',quantas:10});assert.equal(r.detalhe.quantas??1,1);assert.equal(r.heroi.bag.filter(v=>v==='aro-de-cobre').length,1,'equipamento sai um por vez')
 const v=await entrar('glad',{level:30,gold:200,bag:['pocao-de-mana-media']})
 r=await v.jogo('comprar',{item:'pocao-de-mana-media',quantas:10});assert.equal(r.erro,'sem_ouro')
 await b.sql(`update ${P}combate set estado=estado||'{"mp":10}' where user_id=$1`,[v.id])
 r=await v.jogo('usar',{posicao:0,item:'pocao-de-mana-media'});assert.equal(r.erro,undefined);assert(Number(r.mp)>=150,'mana '+r.mp);assert.equal(r.heroi.bag.length,0)
})
caso('jogar fora: some da mochila sem ouro, em qualquer lugar; peça sai uma, lote sai até a quantia pedida',async()=>{
 const u=await entrar('glad',{level:30,gold:0,bag:['aro-de-cobre','pocao-de-mana','aro-de-cobre','pocao-de-mana','pocao-de-mana','pocao-de-mana']})
 u.x=1040;u.y=5000;await b.sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,u.x,u.y])
 let r=await u.jogo('descartar',{posicao:0,item:'aro-de-cobre',quantas:5});assert.equal(r.erro,undefined)
 assert.deepEqual(r.heroi.bag,['pocao-de-mana','aro-de-cobre','pocao-de-mana','pocao-de-mana','pocao-de-mana']);assert.equal(r.heroi.gold,0)
 r=await u.jogo('descartar',{posicao:2,item:'pocao-de-mana',quantas:3});assert.equal(r.detalhe.quantas,3)
 assert.deepEqual(r.heroi.bag,['aro-de-cobre','pocao-de-mana'])
 r=await u.jogo('descartar',{posicao:0,item:'pocao-de-mana'});assert.equal(r.erro,'mudou','a posição não bate com o item')
 r=await u.jogo('descartar',{posicao:1,item:'pocao-de-mana',quantas:100});assert.deepEqual(r.heroi.bag,['aro-de-cobre'])
})
caso('PvP: golpe básico e habilidades acertam jogadores; habilidade tem recarga própria e alcance de 3 SQMs',async()=>{
 const c=alvo('w_gargoyle'),x=await entrar('glad',{level:160}),y=await entrar('glad',{level:160})
 await ir(x,c);await ir(y,c);y.x+=32;await b.sql(`update ${P}players set x=$2,hunt_pvp=true,team='red' where user_id=$1`,[y.id,y.x]);await b.sql(`update ${P}players set hunt_pvp=true,team='red' where user_id=$1`,[x.id]);await x.sync();await y.sync()
 // PvP pelo papel (combate-v2.sql): Knight é tanque, bate 13 e tira 4 do golpe de outro tanque.
 let r=await x.jogo('hit',{target:y.id});assert.equal(r.hit.damage,9);assert.equal(r.hit.tecla,null)
 await falha(x.jogo('hit',{target:y.id}),/cooldown/)
 const forca=Number((await b.sql(`select por_alvo from ${P}cat_habilidades where heroi='glad' and tecla='f'`))[0].por_alvo)
 r=await x.jogo('hit',{target:y.id,tecla:'f'});assert.equal(r.hit.tecla,'f');assert.equal(r.hit.damage,Math.round(13*Math.min(2.5,Math.max(1,forca)))-4,'habilidade não espera o golpe básico')
 await falha(x.jogo('hit',{target:y.id,tecla:'f'}),/cooldown/)
 await falha(x.jogo('hit',{target:y.id,tecla:'z'}),/invalid_skill/)
 // a 3 SQMs: habilidade alcança, golpe básico do Knight não
 y.x+=64;await b.sql(`update ${P}players set x=$2 where user_id=$1`,[y.id,y.x]);await y.sync()
 await b.sql(`update ${P}players set last_hit=last_hit-interval '2 seconds' where user_id=$1`,[x.id])
 await falha(x.jogo('hit',{target:y.id}),/out_of_range/)
 r=await x.jogo('hit',{target:y.id,tecla:'q'});assert.equal(r.hit.tecla,'q')
 y.x+=32;await b.sql(`update ${P}players set x=$2 where user_id=$1`,[y.id,y.x]);await y.sync()
 await falha(x.jogo('hit',{target:y.id,tecla:'e'}),/out_of_range/)
})
caso('PvP: imune 5 s só ao chegar numa hunt com o PvP ligado, uma vez a cada 1 min 30 s; bater acaba com ela; PvE, trecho e zona antiga não protegem',async()=>{
 const c=alvo('w_gargoyle'),x=await entrar('glad',{level:160}),y=await entrar('glad',{level:160}),CHEGADA=[112,4432]
 const imune=async u=>!!(await b.sql(`select imune_ate>clock_timestamp() i from ${P}players where user_id=$1`,[u.id]))[0].i
 const poe=async(u,px,py)=>{await b.sql(`update ${P}players set x=$2,y=$3,updated_at=clock_timestamp()-interval '300 milliseconds' where user_id=$1`,[u.id,px,py]);u.x=px;u.y=py}
 const anda=async(u,px,py,modo)=>{u.x=px;u.y=py;const r=await u.sync(modo?{modo}:{});return [Math.round(r.self.x),Math.round(r.self.y),r]}
 const chegar=async(u,modo)=>{await poe(u,1040,784);const [,yy,r]=await anda(u,...CHEGADA,modo);assert.equal(yy,CHEGADA[1],'chegada aceita');return r}
 const passou=(u,s)=>b.sql(`update ${P}players set imune_ganho=imune_ganho-make_interval(secs=>$2),imune_ate=imune_ate-make_interval(secs=>$2),last_hit=last_hit-make_interval(secs=>$2),last_hurt=last_hurt-make_interval(secs=>$2) where user_id=$1`,[u.id,s])
 await ir(x,c);assert.equal(await imune(x),false,'andar não dá')
 let r=await chegar(y);assert.equal(await imune(y),false,'chegar em PvE não dá');assert.equal(r.self.imune,null)
 await b.sql(`update ${P}players set hunt_pvp=true,team='red' where user_id=$1`,[x.id])
 r=await chegar(y,'pvp');assert.equal(await imune(y),true);assert.equal(r.self.imune.length,2);assert(r.self.imune[1]>4000&&r.self.imune[1]<=5000,'falta '+r.self.imune)
 await ir(y,c);await poe(y,y.x+32,y.y);await y.sync();await falha(x.jogo('hit',{target:y.id}),/target_immune/)
 // y ataca: a imunidade dele acaba e x pode responder
 r=await y.jogo('hit',{target:x.id});assert.equal(r.hit.target,x.id);assert.equal(await imune(y),false)
 r=await x.jogo('hit',{target:y.id});assert.equal(r.hit.target,y.id)
 // os dois estão em batalha: o servidor não deixa ir para casa; 20 s depois, deixa
 for(const u of [x,y]){const antes=[u.x,u.y];await poe(u,...antes);assert.equal((await anda(u,1040,784))[1],Math.round(antes[1]),'em batalha fica na hunt');u.x=antes[0];u.y=antes[1]}
 await passou(y,21);await poe(y,y.x,y.y);assert.equal((await anda(y,1040,784))[1],784,'20 s sem luta: vai para casa')
 // de volta antes de 1 min 30 s: chega sem imunidade e apanha; depois de 1 min 30 s ganha outra
 await chegar(y,'pvp');assert.equal(await imune(y),false,'segunda chegada antes de 1 min 30 s')
 await passou(y,70);await chegar(y,'pvp');assert.equal(await imune(y),true,'passou 1 min 30 s')
 // bater num monstro também acaba com a imunidade
 await ir(y,c);const g=await novo(c[0]);await y.pacote({usos:[['a',0]],hits:[[c[0],g,50]]})
 assert(((await mob(c[0])).hp??Infinity)<Infinity,'o golpe acertou');assert.equal(await imune(y),false)
 // passar de trecho na mesma hunt não dá imunidade
 await passou(y,95);await poe(y,2032,24912);assert.equal((await anda(y,80,25680))[1],25680,'passagem aceita');assert.equal(await imune(y),false,'trecho não dá')
 // não existe mais zona protegida fora de casa: no lugar da chegada antiga (casa 32,199) o golpe vale
 await passou(x,20);await poe(x,32*32+16,199*32+16+64);await poe(y,33*32+16,199*32+16+64);await x.sync();await y.sync()
 r=await x.jogo('hit',{target:y.id});assert.equal(r.hit.target,y.id)
})
caso('mapa normal: cada um caça na sua cópia, a party divide a mesma, e ninguém mexe na cópia do outro',async()=>{
 const c=alvo('w_gargoyle'),i=c[0],u=await entrar('glad',{level:60}),v=await entrar('glad',{level:60}),w=await entrar('arch',{level:60}),copia=async a=>(await b.sql(`select copia from ${P}players where user_id=$1`,[a.id]))[0].copia
 const acha=r=>r.mobs.find(m=>m[0]===i),ve=(r,a)=>r.players.some(q=>q.id===a.id)
 await ir(u,c);await ir(v,c);const cu=await copia(u),cv=await copia(v);assert(cu>0&&cv>0&&cu!==cv)
 let r=await u.sync(),s=await v.sync();assert(!ve(r,v)&&!ve(s,u),'um não vê o outro');assert(r.mobs.length>3&&r.mobs.every(m=>m[0]<100000),'o jogo só conhece o número no mapa')
 // o golpe de um não chega na cópia do outro nem no mapa de todos
 const todos=async()=>(await b.sql(`select hp,generation from ${P}olimpo_spawns where i=$1`,[i]))[0],antes=await todos(),g=(vez=u,await novo(i));await u.pacote({usos:[['a',0]],hits:[[i,g,1]]});assert((await mob(i)).hp>0);vez=v;assert.equal((await mob(i)).hp,null)
 assert.deepEqual(await todos(),antes)
 // trapaça: número com a vaga do outro em golpe, posição e lance
 const gv=(vez=v,await novo(i)),fora=cv*100000+i;await b.passar(u,30);await u.pacote({usos:[['q',0],['a',0]],hits:[[fora,gv,1],[(cv-cu)*100000+i,gv,1]],poses:[[fora,u.x,u.y,null,false],[(cv-cu)*100000+i,u.x,u.y,null,false]]})
 vez=v;{const m=await mob(i);assert.deepEqual([m.hp,m.generation],[null,gv]);assert.notEqual(m.owner_id,u.id)}
 // entrar numa party no meio da caçada: o primeiro leva os monstros como estavam; o segundo passa a ver os dele
 vez=u;await b.sql(`update ${P}olimpo_spawns set hp=null,wakes=now()+interval '25 seconds' where i=$1`,[await linha(i)]);const gu=(await mob(i)).generation
 const p=await junta(u,v,w);const cp=await copia(u);assert(cp!==cu&&cp===await copia(v));vez=u;{const m=await mob(i);assert.equal(m.generation,gu);assert(m.wakes>new Date(),'continua caído')}
 r=await u.sync();s=await v.sync();assert(ve(r,v)&&ve(s,u),'a party se vê');assert.equal(acha(r)[1],acha(s)[1])
 // sair da party: volta para a cópia dele, que estava vazia, com os monstros de onde estava
 await b.sql(`delete from ${P}party_members where user_id=$1`,[u.id]);r=await u.sync();assert.equal(await copia(u),cu);assert(!ve(r,v));assert(acha(r)[3]>0,'sair da party não faz renascer')
 // sair e voltar antes de 10 min acha como ficou; na cidade não há cópia
 await b.sql(`update ${P}players set x=1040,y=784 where user_id=$1`,[u.id]);u.x=1040;u.y=784;await u.sync();assert.equal(await copia(u),0)
 await ir(u,c);assert.equal(await copia(u),cu);r=await u.sync();assert(acha(r)[3]>0,'ir e voltar não faz renascer')
 // 10 min sem ninguém: a vaga serve para outro, e quem volta ganha uma nova, com tudo vivo
 await b.sql(`update ${P}copias set vista=now()-interval '11 minutes' where vaga=$1`,[cu]);const z=await entrar('glad',{level:60});await ir(z,c);assert.equal(await copia(z),cu,'reaproveita a primeira livre')
 r=await u.sync();assert.notEqual(await copia(u),cu);assert.equal(acha(r)[3],0);r=await z.sync();assert.equal(acha(r)[3],0);assert(!ve(r,u))
 // ninguém lê nem chama pelo navegador
 for(const q of [`select * from ${P}copias`,`select ${P}copia_de('${u.id}')`,`select ${P}copia_abre(1,2,null,'${u.id}')`])await falha(b.db.transaction(async tx=>{await tx.exec('set local role authenticated');await tx.query(q)}),/permission denied/)
 await b.sql(`delete from ${P}parties where id=$1`,[p])
})
caso('mapa PvP: o mesmo mapa, um só para todos, escolhido na chegada; lá dentro não desliga, e fora da party é inimigo',async()=>{
 const CHEGADA=[112,12624],x=await entrar('glad',{level:60}),y=await entrar('glad',{level:60}),n=await entrar('glad',{level:60}),fraco=await entrar('glad',{level:49})
 const pl=async u=>(await b.sql(`select hunt_pvp p,copia c,team t from ${P}players where user_id=$1`,[u.id]))[0],ve=(r,a)=>r.players.some(q=>q.id===a.id)
 const passa=(u,s)=>b.sql(`update ${P}players set updated_at=updated_at-interval '1 second',last_hit=last_hit-make_interval(secs=>$2),last_hurt=last_hurt-make_interval(secs=>$2),imune_ate=null where user_id=$1`,[u.id,s])
 const vai=async(u,modo,px=CHEGADA[0],py=CHEGADA[1])=>{await passa(u,0);u.x=px;u.y=py;const r=await u.sync(modo?{modo}:{});assert.deepEqual([r.self.x,r.self.y],[px,py]);return r}
 let r=await vai(x,'pvp');assert.deepEqual([r.self.pvp,r.self.risk],[true,true]);await vai(y,'pvp');await vai(n,'pve');r=await vai(fraco,'pvp');assert.equal(r.self.pvp,false,'PvP só do nível 50 em diante');assert((await pl(fraco)).c>0)
 r=await x.sync();assert(ve(r,y)&&!ve(r,n)&&!ve(r,fraco),'no PvP só quem escolheu PvP');assert.equal(r.players.find(q=>q.id===y.id).pvp,true);assert.equal((await pl(x)).c,0);assert(!ve(await n.sync(),x))
 // inimigo fora da party; na party, não; e quem está no mapa normal não é alvo
 await passa(x,0);await passa(y,0);r=await x.jogo('hit',{target:y.id});assert(r.hit.damage>0);await falha(x.jogo('hit',{target:n.id}),/pvp_not_allowed/)
 // lá dentro não desliga: nem pelo botão antigo, nem longe da chegada, nem em batalha
 await falha(y.jogo('team',{team:'none',hunt:true}),/pvp_no_mapa/);await falha(n.jogo('team',{team:'red',hunt:true}),/pvp_no_mapa/)
 r=await vai(y,'pve');assert.equal(r.self.pvp,true,'em batalha não troca de mapa');await passa(y,19);r=await vai(y,'pve',CHEGADA[0]+128);assert.equal(r.self.pvp,true,'fora da chegada não vale')
 r=await vai(y,'pve');assert.equal(r.self.pvp,false,'fora de batalha, na chegada, escolhe o normal');assert((await pl(y)).c>0);assert(!ve(await x.sync(),y))
 r=await vai(y,'pvp');assert.equal(r.self.pvp,true);assert.equal((await pl(y)).c,0)
 const g=await junta(x,y);await passa(x,2);await falha(x.jogo('hit',{target:y.id}),/party_friendly_fire/)
 r=await x.rpc('rp_pixel_party',{op:'status',payload:{}});assert.equal(r.members.find(m=>m.id===y.id).pvp,true,'a party sabe em que mapa cada um está')
 // a party no PvP continua no mapa de todos; voltar para a cidade desliga, e a próxima caçada sem escolha é a normal
 assert.equal((await pl(x)).c,0);await passa(x,30);r=await vai(x,null,1040,784);assert.equal(r.self.pvp,false);assert.equal((await pl(x)).t,'none');r=await vai(x);assert.equal(r.self.pvp,false);assert((await pl(x)).c>0)
 await b.sql(`delete from ${P}parties where id=$1`,[g])
})
caso('pontos de habilidade: 1 a cada 5 níveis, grau até 10, tecla liberada e refazer (1ª grátis, depois paga)',async()=>{
 const u=await entrar('glad',{level:12,gold:5000})
 let r=await u.jogo('aprender',{tecla:'q'});assert.equal(r.erro,undefined);assert.equal(r.detalhe.grau,2)
 r=await u.jogo('aprender',{tecla:'e'});assert.equal(r.erro,undefined)
 r=await u.jogo('aprender',{tecla:'q'});assert.equal(r.erro,'sem_pontos','nível 12 dá só 2 pontos')
 r=await u.jogo('aprender',{tecla:'r'});assert.equal(r.erro,'nivel_baixo')
 r=await u.jogo('aprender',{tecla:'x'});assert.equal(r.erro,'tecla_invalida')
 // longe da vila não refaz
 u.y=5000;await b.sql(`update ${P}players set y=$2 where user_id=$1`,[u.id,u.y])
 r=await u.jogo('refazer_graus');assert.equal(r.erro,'longe_da_vila')
 u.y=784;await b.sql(`update ${P}players set y=$2 where user_id=$1`,[u.id,u.y])
 r=await u.jogo('refazer_graus');assert.equal(r.erro,undefined);assert.equal(r.detalhe.custo,0);assert.equal(r.heroi.gold,5000)
 r=await u.jogo('aprender',{tecla:'q'});r=await u.jogo('refazer_graus');assert.equal(r.detalhe.custo,1200);assert.equal(r.heroi.gold,3800)
 const v=await entrar('glad',{level:200});for(let i=0;i<9;i++)assert.equal((await v.jogo('aprender',{tecla:'q'})).erro,undefined)
 assert.equal((await v.jogo('aprender',{tecla:'q'})).erro,'grau_maximo')
})
caso('grau da habilidade aumenta o teto de força aceito pelo servidor (+6% por grau)',async()=>{
 const teto=async graus=>{const u=await entrar('glad',{level:200,graus}),c=alvo('w_gargoyle');await ir(u,c);await novo(c[0])
  await b.sql(`update ${P}combate set estado=estado||jsonb_build_object('mp',9999),quando=now() where user_id=$1`,[u.id])
  await u.pacote({usos:[['q',0]]});return Number((await b.sql(`select estado->'hist'->-1->>1 s from ${P}combate where user_id=$1`,[u.id]))[0].s)}
 const um=await teto({}),dez=await teto({q:10})
 assert(Math.abs((dez-.02)/(um-.02)-1.54)<.01,'teto grau 1 '+um+' grau 10 '+dez)
})
caso('XP pela diferença de nível: monstro muito mais fraco dá menos, mais forte dá mais; ouro igual',async()=>{
 const ganho=async lv=>{const u=await entrar('glad',{level:lv}),c=alvo('w_gargoyle');await ir(u,c);const m=await novo(c[0])
  const nivel=(await b.sql(`select nivel from ${P}cat_criaturas where id='w_gargoyle'`))[0].nivel
  return {nivel,xp:Number((await b.sql(`select ${P}xp_por_nivel($1,$2) f`,[lv,nivel]))[0].f)}}
 const g=await ganho(1);assert(g.xp>1,'monstro acima')
 const n=g.nivel
 // abate de verdade: o mesmo monstro dá menos XP para quem está 40 níveis acima dele
 const xp=async lv=>{const u=await entrar('glad',{level:lv}),c=alvo('w_gargoyle');await ir(u,c);await novo(c[0]);return (await abater(u,c)).r.premios[0]}
 const perto=await xp(n),longe=await xp(n+40)
 assert.equal(perto.xp,perto.raw,'no mesmo nível, XP cheio');assert.equal(longe.xp,Math.max(1,Math.round(longe.raw*.1)),'perto '+perto.xp+' longe '+longe.xp);assert(Math.abs(longe.ouro-perto.ouro)<=perto.ouro*.6,'ouro não depende do nível')
 assert.equal(Number((await b.sql(`select ${P}xp_por_nivel($1,$2) f`,[n+10,n]))[0].f),1)
 assert.equal(Number((await b.sql(`select ${P}xp_por_nivel($1,$2) f`,[n+30,n]))[0].f),.3)
 assert.equal(Number((await b.sql(`select ${P}xp_por_nivel($1,$2) f`,[n+31,n]))[0].f),.1)
 assert.equal(Number((await b.sql(`select ${P}xp_por_nivel($1,$2) f`,[n-15,n]))[0].f),1.2)
})
// ───── Guildas, inspeção, rankings e GvG ─────
const guilda=(u,op,payload={})=>u.rpc('rp_guilda',{op,payload})
const gvg=(u,op,payload={})=>u.rpc('rp_gvg',{op,payload})
async function fundar(nome,n=5){
 const lider=await entrar('glad',{level:60,gold:60000});await guilda(lider,'criar',{nome})
 const membros=[lider]
 for(let i=1;i<n;i++){const m=await entrar(['arch','mage','monk','clerig'][i%4],{level:40});await guilda(lider,'convidar',{target:m.id});await guilda(m,'aceitar');membros.push(m)}
 return membros
}
caso('guilda: criar pede nível 50 e 50.000 de ouro; convite, cargos, expulsar, liderança e sair',async()=>{
 const pobre=await entrar('glad',{level:60,gold:100});await falha(guilda(pobre,'criar',{nome:'Pobres'}),/sem_ouro/)
 const baixo=await entrar('glad',{level:30,gold:90000});await falha(guilda(baixo,'criar',{nome:'Baixos'}),/nivel_baixo/)
 const l=await entrar('glad',{level:60,gold:60000})
 await falha(guilda(l,'criar',{nome:'<script>'}),/nome_guilda_invalido/)
 let r=await guilda(l,'criar',{nome:'Hunter'});assert.equal(r.guilda.nome,'Hunter');assert.equal(r.guilda.cargo,'lider');assert.equal(r.ouro,10000)
 assert.equal((await b.sql(`select (data->'characters'->'glad'->>'gold')::int g from ${P}world_accounts where user_id=$1`,[l.id]))[0].g,10000)
 const outro=await entrar('glad',{level:60,gold:60000});await falha(guilda(outro,'criar',{nome:'hunter'}),/nome_em_uso/)
 const m=await entrar('arch',{level:10});await falha(guilda(m,'convidar',{target:l.id}),/so_lider_ou_oficial/)
 await guilda(l,'convidar',{target:m.id});r=await guilda(m,'status');assert.equal(r.convite.guilda,'Hunter')
 r=await guilda(m,'aceitar');assert.equal(r.guilda.cargo,'membro');assert.equal(r.guilda.membros.length,2)
 const n2=await entrar('mage',{level:10});await falha(guilda(m,'convidar',{target:n2.id}),/so_lider_ou_oficial/)
 await guilda(l,'promover',{target:m.id});await guilda(m,'convidar',{target:n2.id});await guilda(n2,'aceitar')
 await falha(guilda(m,'expulsar',{target:l.id}),/sem_permissao/)
 r=await guilda(m,'expulsar',{target:n2.id});assert.equal(r.guilda.membros.length,2)
 await falha(guilda(l,'sair'),/passe_a_lideranca/)
 await guilda(l,'lideranca',{target:m.id});r=await guilda(l,'status');assert.equal(r.guilda.cargo,'oficial')
 r=await guilda(l,'sair');assert.equal(r.guilda,null)
 // guilda e cargo aparecem para quem está perto; o nível continua na lista, mas o jogo não mostra mais no nome
 await m.sync();const s=await l.sync();const eu=s.players.find(v=>v.id===m.id)// só aparece quem falou com o servidor nos últimos 6 s;assert.equal(eu.guilda,'Hunter');assert.equal(eu.cargo,'lider')
 // cheia em 30 (o líder antigo saiu: 1 + 29)
 await b.sql(`insert into auth.users select gen_random_uuid() from generate_series(1,29)`)
 await b.sql(`insert into ${P}guilda_membros(user_id,guilda_id) select u.id,(select guilda_id from ${P}guilda_membros where user_id=$1) from auth.users u where not exists(select from ${P}guilda_membros g where g.user_id=u.id) and not exists(select from ${P}world_accounts w where w.user_id=u.id) limit 29`,[m.id])
 const z=await entrar('glad',{level:10});await falha(guilda(m,'convidar',{target:z.id}),/guilda_cheia/)
})
caso('inspecionar mostra equipamento, guilda e poder de quem está perto; rankings de nível, poder e por classe',async()=>{
 const [l,a]=await fundar('Vigias',2)
 await mudar(a,a.h,{equipment:{weapon:'arco-curto'}})
 let r=await guilda(l,'inspecionar',{target:a.id});assert.equal(r.jogador.classe,a.h);assert.equal(r.jogador.equipamento.weapon,'arco-curto');assert.equal(r.jogador.guilda,'Vigias');assert(r.jogador.poder>0)
 a.y=5000;await b.sql(`update ${P}players set y=5000 where user_id=$1`,[a.id]);await falha(guilda(l,'inspecionar',{target:a.id}),/longe_demais/)
 await b.sql(`select ${P}ranking_atualizar(true)`)// a lista vale 5 minutos (carta-e-ranking.sql)
 r=await guilda(l,'ranking',{tipo:'nivel'});assert(r.ranking.length>0);for(let i=1;i<r.ranking.length;i++)assert(r.ranking[i-1].nivel>=r.ranking[i].nivel)
 r=await guilda(l,'ranking',{tipo:'nivel',classe:'mage'});assert(r.ranking.length&&r.ranking.every(v=>v.classe==='mage'))
 r=await guilda(l,'ranking',{tipo:'poder'});assert(r.ranking.length>0);for(let i=1;i<r.ranking.length;i++)assert(r.ranking[i-1].poder>=r.ranking[i].poder)
 await falha(guilda(l,'ranking',{tipo:'x'}),/invalid_payload/)
})
caso('GvG: fila de 5 casa duas guildas; arena com movimento, golpes, queda e volta na base; placar e pontos',async()=>{
 await b.sql(`update ${P}gvg_config set sempre=false`)
 const A=await fundar('Lobos'),B=await fundar('Corvos')
 const hora=(await b.sql(`select ${P}gvg_aberta(now()) a`))[0].a
 if(!hora)await falha(gvg(A[0],'inscrever',{membros:A.map(u=>u.id)}),/gvg_fechada/)
 await b.sql(`update ${P}gvg_config set sempre=true,preparo='0 seconds'`)
 await falha(gvg(A[1],'inscrever',{membros:A.map(u=>u.id)}),/so_lider_ou_oficial/)
 await falha(gvg(A[0],'inscrever',{membros:A.slice(0,4).map(u=>u.id)}),/cinco_membros/)
 let r=await gvg(A[0],'inscrever',{membros:A.map(u=>u.id)});assert.equal(r.fila.membros.length,5);assert.equal(r.partida,null)
 r=await gvg(B[0],'inscrever',{membros:B.map(u=>u.id)});assert(r.partida,'partida criada');assert.equal(r.eu.lado,'b')
 assert(['ponto','abates','carrinho'].includes(r.partida.modo))
 const pid=r.partida.id
 // todos aparecem na arena
 for(const u of [...A,...B])await gvg(u,'sync',{x:0,y:0})
 r=await gvg(A[0],'sync');assert.equal(r.players.length,9);assert.equal(r.players.filter(v=>v.lado==='b').length,5)
 // movimento: perto da base vale; atravessar a arena de uma vez, não
 const base=(await gvg(A[0],'sync')).eu
 r=await gvg(A[0],'sync',{x:base.x+40,y:base.y});assert.equal(r.eu.x,base.x+40)
 await new Promise(o=>setTimeout(o,250));r=await gvg(A[0],'sync',{x:1500,y:784});assert.equal(r.eu.x,base.x+40,'teleporte recusado')
 // golpe: mesmo lado não; longe não; perto sim
 await falha(gvg(A[0],'golpe',{target:A[1].id}),/mesmo_lado/)
 await falha(gvg(A[0],'golpe',{target:B[0].id}),/out_of_range/)
 await b.sql(`update ${P}gvg_lutadores set x=1040,y=784 where partida_id=$1 and user_id in($2,$3)`,[pid,A[0].id,B[0].id])
 await b.sql(`update ${P}gvg_lutadores set hp=9 where partida_id=$1 and user_id=$2`,[pid,B[0].id])
 r=await gvg(A[0],'golpe',{target:B[0].id});assert.equal(r.hit.damage,9,'tanque bate 13 e outro tanque segura 4, como no PvP do mundo');assert.equal(r.hit.knocked_out,true);assert.equal(r.eu.abates,1)
 await falha(gvg(A[0],'golpe',{target:B[0].id}),/cooldown|pvp_not_allowed/)
 // renasce na base 6 s depois
 await b.sql(`update ${P}gvg_lutadores set morreu=now()-interval '7 seconds' where partida_id=$1 and user_id=$2`,[pid,B[0].id])
 r=await gvg(B[0],'sync',{x:1040,y:784});assert.equal(r.eu.hp,100);assert.equal(r.eu.x,1712)
 // modo tomar o ponto: só um lado no círculo soma; 100 vence
 await b.sql(`update ${P}gvg_partidas set modo='ponto',placar_a=99.5,placar_b=0,inicio=now()-interval '10 seconds',tick=now()-interval '1 second' where id=$1`,[pid])
 await b.sql(`update ${P}gvg_lutadores set x=1040,y=784,hp=100 where partida_id=$1 and user_id=$2`,[pid,A[1].id])
 await b.sql(`update ${P}gvg_lutadores set x=1712,y=784 where partida_id=$1 and lado='b'`,[pid])
 r=await gvg(A[1],'sync',{x:1040,y:784});assert.equal(r.partida.vencedor,'a')
 const g=(await b.sql(`select s.pontos,s.vitorias from ${P}gvg_temporada_guildas s join ${P}guildas g on g.id=s.guilda_id where g.nome='Lobos'`))[0];assert.deepEqual([g.pontos,g.vitorias],[3,1])
 const h=(await b.sql(`select pontos,abates from ${P}gvg_temporada_herois where user_id=$1`,[A[0].id]))[0];assert.deepEqual([h.pontos,h.abates],[1+3+1,1])
 const perdeu=(await b.sql(`select pontos from ${P}gvg_temporada_herois where user_id=$1`,[B[1].id]))[0];assert.equal(perdeu.pontos,1)
 await falha(gvg(A[0],'golpe',{target:B[1].id}),/gvg_parada/)
 r=await guilda(A[0],'ranking',{tipo:'gvg_guildas'});assert.equal(r.ranking[0].nome,'Lobos');assert.equal(r.ranking[0].semana,3)
 r=await guilda(A[0],'ranking',{tipo:'gvg_herois'});assert.equal(r.ranking[0].nick,A[0].nick)
})
caso('GvG: carrinho anda para o lado com mais gente perto; deathmatch fecha em 15 abates; W.O. sem ninguém do outro lado',async()=>{
 await b.sql(`update ${P}gvg_config set sempre=true,preparo='0 seconds'`)
 const A=await fundar('Ursos'),B=await fundar('Falcoes')
 await gvg(A[0],'inscrever',{membros:A.map(u=>u.id)});let r=await gvg(B[0],'inscrever',{membros:B.map(u=>u.id)});const pid=r.partida.id
 for(const u of [...A,...B])await gvg(u,'sync')
 await b.sql(`update ${P}gvg_partidas set modo='carrinho',carrinho=1024,inicio=now()-interval '10 seconds',tick=now()-interval '1 second' where id=$1`,[pid])
 await b.sql(`update ${P}gvg_lutadores set x=1024,y=784 where partida_id=$1 and user_id in($2,$3)`,[pid,A[0].id,A[1].id])
 r=await gvg(A[0],'sync',{x:1024,y:784});assert(r.partida.carrinho>1024,'dois do lado A empurram para a direita: '+r.partida.carrinho);assert.equal(r.partida.vencedor,null)
 await b.sql(`update ${P}gvg_lutadores set y=520 where partida_id=$1 and lado='b'`,[pid])
 await b.sql(`update ${P}gvg_partidas set carrinho=1640,tick=now()-interval '1 second' where id=$1`,[pid])
 await b.sql(`update ${P}gvg_lutadores set x=1640,y=784 where partida_id=$1 and user_id=$2`,[pid,A[0].id])
 r=await gvg(A[0],'sync',{x:1640,y:784});assert.equal(r.partida.vencedor,'a')
 // deathmatch
 const C=await fundar('Leoes'),D=await fundar('Touros')
 await gvg(C[0],'inscrever',{membros:C.map(u=>u.id)});r=await gvg(D[0],'inscrever',{membros:D.map(u=>u.id)});const p2=r.partida.id
 for(const u of [...C,...D])await gvg(u,'sync')
 await b.sql(`update ${P}gvg_partidas set modo='abates' where id=$1`,[p2])
 await b.sql(`update ${P}gvg_lutadores set abates=14 where partida_id=$1 and user_id=$2`,[p2,D[0].id])
 await b.sql(`update ${P}gvg_lutadores set x=1040,y=784 where partida_id=$1 and user_id in($2,$3)`,[p2,D[0].id,C[0].id])
 await b.sql(`update ${P}gvg_lutadores set hp=5 where partida_id=$1 and user_id=$2`,[p2,C[0].id])
 r=await gvg(D[0],'golpe',{target:C[0].id});assert.equal(r.partida.vencedor,'b');assert.equal(r.partida.placar_b,15)
 // W.O.
 const E=await fundar('Gatos'),F=await fundar('Ratos')
 await gvg(E[0],'inscrever',{membros:E.map(u=>u.id)});r=await gvg(F[0],'inscrever',{membros:F.map(u=>u.id)});const p3=r.partida.id
 await b.sql(`update ${P}gvg_partidas set inicio=now()-interval '70 seconds',tick=now()-interval '1 second' where id=$1`,[p3])
 r=await gvg(E[1],'sync');assert.equal(r.partida.vencedor,'a')
 // fora da janela e da arena
 await b.sql(`update ${P}gvg_config set sempre=false`)
})
caso('GvG: recompensa da temporada só no fim de semana, uma vez, para quem jogou',async()=>{
 const [u]=await fundar('Premiados',1)
 const fds=(await b.sql(`select extract(isodow from now() at time zone 'America/Sao_Paulo') in(6,7) f`))[0].f
 if(!fds){await falha(gvg(u,'recompensa'),/fora_do_fim_de_semana/);return}
 await falha(gvg(u,'recompensa'),/sem_premio/)
 const t=(await b.sql(`select ${P}gvg_temporada(now())-7 t`))[0].t,gid=(await b.sql(`select guilda_id from ${P}guilda_membros where user_id=$1`,[u.id]))[0].guilda_id
 await b.sql(`insert into ${P}gvg_temporada_guildas(temporada,guilda_id,pontos) values($1,$2,999)`,[t,gid])
 await b.sql(`insert into ${P}gvg_temporada_herois(temporada,user_id,nick,classe,guilda_id,pontos,partidas) values($1,$2,'x','glad',$3,999,1)`,[t,u.id,gid])
 const antes=(await b.sql(`select (data->'characters'->'glad'->>'gold')::bigint g from ${P}world_accounts where user_id=$1`,[u.id]))[0].g
 let r=await gvg(u,'recompensa');assert.equal(r.premio,150000);assert.equal(Number(r.ouro),Number(antes)+150000)
 await falha(gvg(u,'recompensa'),/premio_recebido/)
})
// ───────────── Jóias ─────────────
const M1='a1a1a1a1a1a1a1a1a1a1a1a1',M2='b2b2b2b2b2b2b2b2b2b2b2b2'
const um=async q=>(await b.sql(q))[0]
caso('jóias: encaixes pela raridade, sorteio da jóia pela região e peça nova com marca',async()=>{
 const dist=async r=>um(`select avg((s=0)::int)::float zero,avg((s=3)::int)::float tres,max(s) mx from (select ${P}joia_slots(${r}) s from generate_series(1,6000)) x`)
 let d=await dist(0);assert(d.zero>.66&&d.zero<.74,'comum sem encaixe ~70%: '+d.zero);assert(d.tres>.015&&d.tres<.045);assert.equal(d.mx,3)
 d=await dist(5);assert(d.zero>.16&&d.zero<.24,'mítico sem encaixe ~20%: '+d.zero);assert(d.tres>.12&&d.tres<.18)
 // chance enorme: só a Grande cai e só de Elite ou Eco; nada abaixo do nível 20
 const sorteio=async(area,taxa,nivel=90,esp=true)=>(await b.sql(`select ${P}joia_sorteio($1,$2,$3,$4) j from generate_series(1,60)`,[area,taxa,nivel,esp])).map(r=>r.j)
 assert.deepEqual([...new Set(await sorteio('harpias',100000))].sort(),['joia-fogo-3','joia-gelo-3','joia-sagrado-3','joia-sombrio-3'])
 assert.deepEqual([...new Set(await sorteio('esgotos',100000))].sort(),['joia-fisico-3','joia-natureza-3','joia-veneno-3'])
 assert(!(await sorteio('harpias',100000,90,false)).some(j=>j?.endsWith('-3')),'Grande só de Elite ou Eco')
 assert.deepEqual([...new Set(await sorteio('harpias',100000,19,true))],[null]);assert.deepEqual([...new Set(await sorteio('hades',0))],[null])
 // área sem região (dungeon chama pela área de origem): qualquer uma das nove cores
 assert((await sorteio('inicial',100000)).every(j=>/^joia-(fisico|magico|fogo|gelo|sagrado|sombrio|natureza|veneno|prisma)-3$/.test(j)))
 // chance normal: 7% a cada 100 abates de monstro comum (5 + 2), 7,5% de Elite ou Eco
 const f=(await um(`select avg((${P}joia_sorteio('templo',1,60,false) is not null)::int)::float v from generate_series(1,200000)`)).v;assert(f>.0004&&f<.001,'chance por abate '+f)
 // guardar: peça com encaixe ganha marca na mochila e linha em c.joias; material não
 let c={bag:['ferro-ritual'],starKeys:{equipment:{},bag:{}}},achou=null
 for(let k=0;k<40&&!achou;k++){const r=(await b.sql(`select ${P}guardar($1::jsonb,'espada-da-vigilia') c`,[JSON.stringify(c)]))[0].c;const m=r.starKeys.bag['1'];if(m)achou=[m,r]}
 assert(achou);const [m,r]=achou;assert.match(m,/^[0-9a-f]{24}$/);assert.deepEqual(r.bag,['ferro-ritual','espada-da-vigilia']);assert(r.joias[m].s>=1&&r.joias[m].s<=3);assert.deepEqual(r.joias[m].p,[])
 const mat=(await b.sql(`select ${P}guardar($1::jsonb,'joia-fogo-1') c`,[JSON.stringify(c)]))[0].c;assert.deepEqual(mat.starKeys.bag,{});assert.equal(mat.joias,undefined)
 // premiar usa guardar em todo saque e sorteia jóia só na hunt
 const src=(await um(`select pg_get_functiondef('${P}premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure) d`)).d
 assert.equal(src.split('rp_pixel_private.guardar(c,').length-1,7); // Inclui o saque de fenda. Selo Lendário e Núcleo do Eco dividem a mesma linha (revisao-geral.sql)
assert(src.includes("joia_sorteio(z.chave,taxa,"))
 await b.sql(`update ${P}cat_config set valor=jsonb_set(valor,'{chancePor100}','[10000,0,0]') where chave='joias'`)
 try{
  const premio=async(cri,grau)=>(await um(`select (p).premio from (select ${P}premiar('{"level":100,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[]}','{}','glad','{"espacos":19,"mp":10}','${cri}',12,${grau},1,false,'caca',null) p) x`)).premio.itens
  // monstro de nível 20 para cima dá jóia; abaixo, não
  assert((await premio('w_gargoyle',0)).some(i=>/^joia-(fisico|natureza|veneno|prisma)-1$/.test(i)))
  assert(!(await premio('w_rat',0)).some(i=>i.startsWith('joia-')))
  // Grande: só a Elite
  await b.sql(`update ${P}cat_config set valor=jsonb_set(valor,'{chancePor100}','[0,0,10000]') where chave='joias'`)
  assert(!(await premio('w_gargoyle',0)).some(i=>i.startsWith('joia-')));assert((await premio('w_gargoyle',1)).some(i=>/^joia-.+-3$/.test(i)))
  const sala=await um(`select (p).premio from (select ${P}premiar('{"level":10,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[]}','{}','glad','{"espacos":19,"mp":10}','w_rat',-1,0,1,false,'sala',null) p) x`)
  assert(!sala.premio.itens.some(i=>i.startsWith('joia-')))
 }finally{await b.sql(`update ${P}cat_config set valor=jsonb_set(valor,'{chancePor100}','[5,2,0.5]') where chave='joias'`)}
})
caso('jóias: Ferreiro encaixa qualquer cor em qualquer peça; o lugar decide o efeito, a ficha soma e o livro-razão registra',async()=>{
 const u=await entrar('glad',{gold:20000,equipment:{weapon:'espada-da-vigilia'},bag:['joia-fogo-2','joia-gelo-1','joia-prisma-1','joia-fogo-2'],
  starKeys:{equipment:{weapon:M1},bag:{}},joias:{[M1]:{s:2,p:[]}}})
 const pedir=(op,o)=>u.jogo(op,{slot:'weapon',item:'espada-da-vigilia',marca:M1,...o})
 assert.equal((await pedir('encaixar',{joia:'joia-res-fogo-1'})).erro,'joia_invalida')
 assert.equal((await pedir('encaixar',{joia:'joia-fogo-2',marca:M2})).erro,'mudou')
 assert.equal((await pedir('encaixar',{joia:'joia-sagrado-3'})).erro,'sem_joia')
 assert.equal((await pedir('encaixar',{joia:"joia-x'-1"})).erro,'joia_invalida')
 let r=await pedir('encaixar',{joia:'joia-fogo-2'});assert.equal(r.heroi.gold,20000-1200);assert.deepEqual(r.heroi.joias[M1].p,['joia-fogo-2'])
 assert.deepEqual(r.heroi.bag,['joia-fogo-2','joia-gelo-1','joia-prisma-1']);assert.equal(Number(r.ficha.elementos.fire),3.5)
 const ritmo0=Number(r.ficha.ritmo)
 r=await pedir('encaixar',{joia:'joia-prisma-1'});assert.equal(r.heroi.gold,18500);assert(Number(r.ficha.ritmo)<ritmo0,'a Prismática acelera o ataque')
 assert.equal((await pedir('encaixar',{joia:'joia-fogo-2'})).erro,'sem_encaixe')
 assert.equal((await pedir('tirar_joia',{indice:2})).erro,'mudou')
 r=await pedir('tirar_joia',{indice:0});assert.equal(r.heroi.gold,15500);assert.deepEqual(r.heroi.joias[M1].p,['joia-prisma-1']);assert.deepEqual(r.heroi.bag,['joia-fogo-2','joia-gelo-1','joia-fogo-2'])
 assert.equal(r.ficha.elementos.fire,undefined)
 await mudar(u,'glad',{gold:100});assert.equal((await pedir('tirar_joia',{indice:0})).erro,'sem_ouro')
 const livro=await b.sql(`select tipo,valor,detalhe from ${P}livro_razao where user_id=$1 and tipo in('encaixar','tirar_joia') order by id`,[u.id])
 assert.deepEqual(livro.map(l=>[l.tipo,Number(l.valor),l.detalhe.joia,l.detalhe.marca]),[['encaixar',-1200,'joia-fogo-2',M1],['encaixar',-300,'joia-prisma-1',M1],['tirar_joia',-3000,'joia-fogo-2',M1]])
 // peça sem encaixes, longe da vila
 await mudar(u,'glad',{gold:20000});assert.equal((await u.jogo('encaixar',{slot:'weapon',item:'espada-da-vigilia',marca:M2,joia:'joia-fogo-2'})).erro,'mudou')
 await ir(u,alvo('w_rat'));assert.equal((await pedir('encaixar',{joia:'joia-fogo-2'})).erro,'longe_da_vila')
})
caso('jóias: peça com jóia não vende nem vai fora; espólio não leva jóias; o Mercado leva e devolve as jóias',async()=>{
 const a=await entrar('glad',{gold:500,bag:['espada-da-vigilia','joia-gelo-1'],starKeys:{equipment:{},bag:{'0':M2}},joias:{[M2]:{s:1,p:['joia-fogo-1']}}}),c=await entrar('arch',{gold:6000,bag:[]})
 assert.equal((await a.jogo('vender',{posicao:0,item:'espada-da-vigilia'})).erro,'tem_joias')
 assert.equal((await a.jogo('descartar',{posicao:0,item:'espada-da-vigilia'})).erro,'tem_joias')
 assert.equal((await a.jogo('vender_espolio',{})).erro,'sem_espolio')
 let r=await a.jogo('mercado_anunciar',{posicao:0,item:'espada-da-vigilia',preco:1000});assert.equal(r.heroi.joias[M2],undefined);assert.deepEqual(r.heroi.bag,['joia-gelo-1'])
 const o=r.detalhe.ofertas.find(x=>x[1]==='espada-da-vigilia'&&x[4]);assert.deepEqual(o[6],{s:1,p:['joia-fogo-1']})
 r=await c.jogo('mercado_comprar',{id:o[0]});assert.deepEqual(r.heroi.bag,['espada-da-vigilia']);assert.equal(r.heroi.starKeys.bag['0'],M2);assert.deepEqual(r.heroi.joias[M2],{s:1,p:['joia-fogo-1']})
 assert.deepEqual(r.detalhe.joias,{s:1,p:['joia-fogo-1']})
})
caso('jóias: Poder Físico só no golpe físico; a mesma cor bate na arma e protege na armadura, e três dela rendem 25% a mais',async()=>{
 const f=o=>JSON.stringify({atk:100,poder:1,kind:'slash',elementos:{},bonus:{},...o})
 const forca=async o=>Number((await b.sql(`select ${P}forca($1::jsonb,c) v from ${P}cat_criaturas c where id='w_rat'`,[f(o)]))[0].v)
 assert.equal((await forca({fisico:5})/await forca({})).toFixed(4),'1.0500');assert.equal((await forca({kind:'fire',fisico:5})/await forca({kind:'fire'})).toFixed(4),'1.0000')
 const com=async(arma,elmo)=>{const c={equipment:{weapon:'espada-da-vigilia',helmet:'x'},starKeys:{equipment:{weapon:M1,helmet:M2}},joias:{[M1]:{s:3,p:arma},[M2]:{s:3,p:elmo}}}
  return (await b.sql(`select ${P}com_joias('{"poder":1,"crit":3,"ritmo":1,"elementos":{}}',$1::jsonb) g`,[JSON.stringify(c)]))[0].g}
 let g=await com(['joia-gelo-3','joia-prisma-2'],['joia-fogo-2','joia-fisico-1'])
 assert.equal(Number(g.elementos.ice),5);assert.equal(Number(g.ritmo).toFixed(4),(1/1.03).toFixed(4));assert.equal(Number(g.resist.fire),3.5);assert.equal(Number(g.resist.physical),2);assert.equal(Number(g.crit),3);assert.equal(g.elementos.fire,undefined)
 // ressonância: três jóias da mesma cor, em qualquer lugar, valem 25% a mais
 g=await com(['joia-fogo-1','joia-fogo-2'],['joia-fogo-3']);assert.equal(Number(g.elementos.fire),6.88);assert.equal(Number(g.resist.fire),5*1.25)
 g=await com(['joia-fogo-1'],['joia-fogo-3']);assert.equal(Number(g.elementos.fire),2);assert.equal(Number(g.resist.fire),5)
})
caso('jóias: fusão no Ferreiro junta 4 iguais no tamanho seguinte até a Perfeita (+7%) e fica no livro-razão',async()=>{
 const u=await entrar('glad',{gold:100,bag:[...Array(5).fill('joia-fogo-1'),...Array(3).fill('joia-gelo-1'),'joia-fogo-2',...Array(4).fill('joia-prisma-3'),...Array(4).fill('joia-sagrado-4')]})
 assert.equal((await u.jogo('fundir_joia',{joia:'joia-gelo-1'})).erro,'poucas_joias')
 assert.equal((await u.jogo('fundir_joia',{joia:'joia-sagrado-4'})).erro,'joia_maxima')
 assert.equal((await u.jogo('fundir_joia',{joia:'joia-nada-1'})).erro,'joia_invalida')
 let r=await u.jogo('fundir_joia',{joia:'joia-fogo-1'});assert.equal(r.detalhe.nova,'joia-fogo-2')
 assert.deepEqual(r.heroi.bag.filter(v=>v.startsWith('joia-fogo')).sort(),['joia-fogo-1','joia-fogo-2','joia-fogo-2'])
 assert.equal((await u.jogo('fundir_joia',{joia:'joia-fogo-2'})).erro,'poucas_joias')
 // a Prismática chega à Perfeita pela fusão
 r=await u.jogo('fundir_joia',{joia:'joia-prisma-3'});assert.equal(r.detalhe.nova,'joia-prisma-4');assert.equal(r.heroi.gold,100)
 const livro=await b.sql(`select tipo,valor,detalhe from ${P}livro_razao where user_id=$1 and tipo='fundir_joia' order by id`,[u.id])
 assert.deepEqual(livro.map(l=>[Number(l.valor),l.detalhe.joia,l.detalhe.nova,l.detalhe.quantas]),[[0,'joia-fogo-1','joia-fogo-2',4],[0,'joia-prisma-3','joia-prisma-4',4]])
 // a Perfeita vale 7% na ficha
 const c={equipment:{weapon:'espada-da-vigilia'},starKeys:{equipment:{weapon:M1}},joias:{[M1]:{s:2,p:['joia-sagrado-4','joia-prisma-4']}}}
 const g=(await b.sql(`select ${P}com_joias('{"poder":1,"crit":0,"ritmo":1,"elementos":{}}',$1::jsonb) g`,[JSON.stringify(c)]))[0].g
 assert.equal(Number(g.elementos.holy),7);assert.equal(Number(g.ritmo).toFixed(4),(1/1.07).toFixed(4))
 // longe da vila, não funde
 await ir(u,alvo('w_rat'));assert.equal((await u.jogo('fundir_joia',{joia:'joia-fogo-1'})).erro,'longe_da_vila')
})
// ── Encantamento em dois sorteios (encantos.sql) ──
const EN=require('../../encantos.json')
// Marca nova a cada vez: cada exemplar tem um dono só, e as de cima já são de outras contas.
const encantar=async(u,en,eq='espada-da-vigilia',slot='weapon')=>{const m=u.marca=require('node:crypto').randomBytes(12).toString('hex');await mudar(u,u.h,{equipment:{[slot]:eq},starKeys:{bag:{},equipment:{[slot]:m}},joias:en?{[m]:{s:0,p:[],en}}:{}});return (await u.jogo('join',{class_id:u.h,nick:u.nick})).ficha}
const forca=async(f,tipo)=>Number((await b.sql(`select ${P}forca($1::jsonb,m) v from ${P}cat_criaturas m where id=$2`,[JSON.stringify(f),tipo]))[0].v)
const estado=async u=>(await b.sql(`select estado from ${P}combate where user_id=$1`,[u.id]))[0].estado
const valorEn=(k,nivel,r)=>{const f=EN.valores[k],n=f.m?Math.round(f.b+f.m*nivel):f.b+Math.floor(nivel/f.d);return f.p?Math.round(n*EN.mult[r]*10)/10:Math.max(Math.round(n*EN.mult[r]),n+r)}
caso('encantamento: a tabela da tela é a do servidor, e cada lista soma 100',async()=>{
 assert.deepEqual((await b.sql(`select valor from ${P}cat_config where chave='encantamento'`))[0].valor,EN)
 for(const [n,l] of Object.entries(EN.listas)){assert.equal(l.reduce((a,v)=>a+v[1],0),100,n);for(const [k] of l)assert(k==='proprio'||EN.valores[k],k)}
 assert.equal(EN.chances.reduce((a,v)=>a+v),100)
})
caso('encantamento: dois sorteios, um da quantidade e um de cada bônus; o selo vale nos dois; nada se repete',async()=>{
 const tira=async(id,grau,n)=>(await b.sql(`select ${P}encanto_sortear(i,g.valor,$2::int) e,i.nivel::int nivel from ${P}cat_itens i,${P}cat_config g,generate_series(1,$3::int) where i.id=$1 and g.chave='encantamento'`,[id,grau,n]))
 const DANO=new Set(['fisico','magico','atk','bonus','crit','habilidade','sangra','critdano','haste','penetra','elite','verdadeiro'])
 for(const [id,grau] of [['espada-da-vigilia~9',0],['espada-da-vigilia~9',5],['colete-de-peles',0]]){
  const L=await tira(id,grau,3000),q=[0,0,0,0,0],r=[0,0,0,0,0];let bonus=0,ataque=0,proprio=0,comumLendario=0
  for(const {e,nivel} of L){
   q[e.q]++;assert.equal(e.l.length,EN.quantos[e.q]);assert.equal(new Set(e.l.map(v=>v.k+(v.e||''))).size,e.l.length,'bônus repetido '+JSON.stringify(e))
   if(e.q===0&&e.l[0].r===4)comumLendario++
   for(const v of e.l){bonus++;r[v.r]++;assert.equal(v.v,valorEn(v.k,nivel,v.r),JSON.stringify(v));if(v.k==='fisico')proprio++;if(id==='colete-de-peles'?v.k==='atk'||v.k==='bonus':!DANO.has(v.k))ataque++
    if(v.k==='bonus')assert(id==='colete-de-peles'?v.e==='magic':v.e&&v.e!=='slash')}
  }
  const perto=(v,e,d,o)=>assert(Math.abs(v-e)<d,id+' '+o+' '+v+' ≠ '+e)
  for(let n=0;n<5;n++){const c=(n?EN.chances[n]+grau:EN.chances[0]-4*grau)/100;perto(q[n]/L.length,c,.035,'quantidade '+n);perto(r[n]/bonus,c,.035,'raridade '+n)}
  if(id==='colete-de-peles')perto(ataque/bonus,.2,.03,'ataque na armadura');else{assert.equal(ataque,0,'arma só dá dano');assert(proprio/bonus>.2,'o dano da própria arma é o mais comum')}
  assert(comumLendario>0,'Comum de um bônus só também pode vir com o bônus Lendário')
 }
})
caso('Encantadora: custo, selo, escolha entre o novo e o atual, corpo e mochila',async()=>{
 const espada='espada-da-vigilia~9',nivel=(await b.sql(`select nivel::int n from ${P}cat_itens where id=$1`,[espada]))[0].n,custo=EN.ouro+EN.ouroNivel*nivel
 const u=await entrar('glad',{gold:custo*3+5,bag:['selo-lendario','colete-de-peles','ferro-ritual'],equipment:{weapon:espada}}),rola=o=>u.jogo('encantar_rolar',{slot:'weapon',item:espada,...o})
 assert.equal((await rola({item:'espada-da-vigilia'})).erro,'mudou');assert.equal((await rola({selo:'selo-raro'})).erro,'sem_selo');assert.equal((await rola({selo:'ferro-ritual'})).erro,'sem_selo')
 assert.equal((await u.jogo('encantar_rolar',{posicao:2,item:'ferro-ritual'})).erro,'nao_encanta')
 let r=await rola({selo:'selo-lendario'});const m=r.heroi.starKeys.equipment.weapon,a=r.heroi.joias[m].en;assert.equal(r.heroi.gold,custo*2+5);assert.deepEqual(r.heroi.bag,['colete-de-peles','ferro-ritual'],'gasta um selo')
 assert.deepEqual(r.detalhe.novo,a);assert.equal(r.detalhe.pendente,false);assert.equal(a.l.length,EN.quantos[a.q]);assert.equal((await u.jogo('encantar_escolher',{slot:'weapon',item:espada,novo:true})).erro,'sem_escolha')
 // o segundo espera a escolha, e enquanto espera vale o primeiro
 r=await rola();const n=r.heroi.joias[m].pe;assert.equal(r.detalhe.pendente,true);assert.deepEqual(r.heroi.joias[m].en,a);assert.equal((await rola()).erro,'escolha_pendente');assert.equal((await heroi(u,'glad')).gold,custo+5)
 r=await u.jogo('encantar_escolher',{slot:'weapon',item:espada,novo:true});assert.deepEqual(r.heroi.joias[m].en,n);assert.equal(r.heroi.joias[m].pe,undefined)
 r=await rola();r=await u.jogo('encantar_escolher',{slot:'weapon',item:espada,novo:false});assert.deepEqual(r.heroi.joias[m].en,n,'manter o atual');assert.equal((await rola()).erro,'sem_ouro')
 // peça da mochila
 await mudar(u,'glad',{gold:1e5});r=await u.jogo('encantar_rolar',{posicao:0,item:'colete-de-peles'});assert.equal(r.heroi.starKeys.bag['0'],r.detalhe.marca);assert(r.heroi.joias[r.detalhe.marca].en.l.length)
 await ir(u,alvo('w_rat'));assert.equal((await rola()).erro,'longe_da_vila')
})
caso('encantamento na ficha: o antigo de um bônus continua valendo e o novo soma todos',async()=>{
 const u=await entrar('glad',{level:60}),f0=await encantar(u,null),velho=await encantar(u,{k:'atk',v:7,r:2})
 assert.equal(velho.atk,f0.atk+7,'encantamento de antes');const f=await encantar(u,{q:3,l:[{k:'atk',v:9,r:1},{k:'bonus',e:'ice',v:6,r:4},{k:'verdadeiro',v:8,r:3}]})
 assert.equal(f.atk,f0.atk+9);assert.equal(Number(f.bonus.ice)-Number(f0.bonus?.ice||0),6);assert.equal(f.verdadeiro,8);assert.equal(f0.verdadeiro,undefined)
 const todos=await encantar(u,{q:4,l:[{k:'critdano',v:10,r:1},{k:'habilidade',v:5.5,r:2},{k:'sangra',v:7.8,r:4},{k:'elite',v:4,r:0}]});assert.deepEqual([todos.critdano,todos.habilidade,todos.sangra,todos.elite],[10,5.5,7.8,4])
})
caso('encantamento no golpe: dano verdadeiro passa por cima da defesa, penetração corta a defesa e dano mágico só ajuda golpe mágico',async()=>{
 const u=await entrar('glad',{level:60}),f0=await encantar(u,null),base=await forca(f0,'w_gargoyle'),com=async l=>forca(await encantar(u,{q:3,l}),'w_gargoyle')
 assert(Math.abs(await com([{k:'verdadeiro',v:10,r:0}])-base-10*Number(f0.poder))<.01,'dano verdadeiro entra inteiro')
 const atk=await com([{k:'atk',v:10,r:0}]);assert(atk-base<10*Number(f0.poder)*.95,'ataque comum perde para a defesa')
 assert(await com([{k:'penetra',v:20,r:0}])>base*1.02,'penetração');assert.equal(await com([{k:'penetra',v:60,r:0}]),await com([{k:'penetra',v:90,r:0}]),'limite de 60%')
 assert.equal(await com([{k:'magico',v:50,r:0}]),base,'dano mágico não muda golpe físico')
 const m=await entrar('mage',{level:60}),arma=(await b.sql(`select id from ${P}cat_itens where slot='weapon' and 'mage'=any(classes) and nivel<=60 and not coalesce(eco,false) order by nivel desc,id limit 1`))[0].id
 const g0=await forca(await encantar(m,null,arma),'w_gargoyle'),g=await forca(await encantar(m,{q:0,l:[{k:'magico',v:20,r:4}]},arma),'w_gargoyle');const m0=Number((await b.sql(`select ${P}so_mago(classes,atributos)->>'magico' v from ${P}cat_itens where id=$1`,[arma]))[0].v||0),quer=(120+m0)/(100+m0);assert(Math.abs(g/g0-quer)<.035,'dano mágico +20% (o dano extra da arma não cresce junto) '+g/g0+' '+quer)
})
caso('dano de habilidade vale para as teclas e não para o ataque básico; dano crítico e Elite aumentam o golpe',async()=>{
 // A criatura comum com mais vida do mapa: aguenta o golpe inteiro.
 const {id:tipo}=(await b.sql(`select id from ${P}cat_criaturas where not chefe and id=any($1) order by vida desc limit 1`,[b.criaturas.map(v=>v[1])]))[0],c=alvo(tipo),dano=async(en,tecla,geracao)=>{
  const u=await entrar('glad',{level:60});await encantar(u,en);await ir(u,c);await novo(c[0]);if(geracao)await b.sql(`update ${P}olimpo_spawns set generation=$2 where i=$1`,[await linha(c[0]),geracao]);const g=(await mob(c[0])).generation
  const v=(await b.sql(`select vida::numeric*(array[1,1.6,2.2,3.4,5.5])[${P}elite_grade($1,$2)+1] v from ${P}cat_criaturas where id=$3`,[c[0],g,tipo]))[0].v
  await u.pacote({usos:[[tecla,0]],hits:[[c[0],g,99]]});return (1e6-(await mob(c[0])).hp)/1e6*Number(v)}
 const [{maxhp}]=await b.sql(`select maxhp from ${P}olimpo_spawns where i=$1`,[c[0]]);await b.sql(`update ${P}olimpo_spawns set maxhp=1000000 where i=$1`,[c[0]]) // unidade fina, para medir o golpe exato
 const media=async(...a)=>{let t=0;for(let i=0;i<6;i++)t+=await dano(...a);return t/6}
 const semCrit={k:'crit',v:-100,r:0},cheio={k:'crit',v:100,r:0},H={k:'habilidade',v:50,r:4}
 const perto=(v,e,o)=>assert(Math.abs(v/e-1)<.06,o+' '+v+' ≠ '+e)
 const q=await media({q:2,l:[semCrit]},'f'),a=await media({q:2,l:[semCrit]},'a')
 perto(await media({q:2,l:[semCrit,H]},'f'),q*1.5,'habilidade na tecla');perto(await media({q:2,l:[semCrit,H]},'a'),a,'habilidade não muda o básico')
 perto(await media({q:2,l:[cheio]},'f'),q*1.5,'crítico comum');perto(await media({q:2,l:[cheio,{k:'critdano',v:50,r:4}]},'f'),q*2,'dano crítico +50%')
 let elite=0;for(let g=1;g<4000&&!elite;g++)if((await b.sql(`select ${P}elite_grade($1,$2) v`,[c[0],g]))[0].v>0)elite=g
 assert(elite,'achou uma Elite');const e=await media({q:2,l:[semCrit]},'f',elite);perto(await media({q:2,l:[semCrit,{k:'elite',v:40,r:4}]},'f',elite),e*1.4,'dano em Elite');await b.sql(`update ${P}olimpo_spawns set maxhp=$2,hp=null where i=$1`,[c[0],maxhp])
})
caso('sangramento: o golpe se repete em 4 s, sem novo golpe, sem somar e só no alvo certo',async()=>{
 const u=await entrar('glad',{level:60});await encantar(u,{q:2,l:[{k:'sangra',v:100,r:4},{k:'crit',v:-100,r:0}]});const c=alvo('w_gargoyle');await ir(u,c);const g=await novo(c[0]),volta=s=>b.sql(`update ${P}combate set estado=jsonb_set(estado,array['sangra',$2::text],jsonb_build_array(estado->'sangra'->$2->0,estado->'sangra'->$2->1,(estado->'sangra'->$2->>2)::numeric-$3::numeric,(estado->'sangra'->$2->>3)::numeric-$3::numeric)) where user_id=$1`,[u.id,String(c[0]),s])
 let r=await u.pacote({usos:[['q',0]],hits:[[c[0],g,99]]});assert.deepEqual(r.sangrias.map(v=>v.slice(0,2)),[[c[0],0]],'começou a sangrar');const st=(await estado(u)).sangra[c[0]],hp0=(await mob(c[0])).hp
 r=await u.sync();assert.deepEqual(r.sangrias,[],'antes de 1 s não cobra')
 let total=0;for(let i=0;i<5;i++){await volta(1.02);r=await u.sync();for(const [k,n] of r.sangrias){assert.equal(k,c[0]);assert(n>0);total+=n}}
 const golpe=Number(st[1])*EN.sangra.segundos;assert(Math.abs(total-golpe)<golpe*.06+4,'soma '+total+' ≠ golpe '+golpe);assert.equal((await estado(u)).sangra,undefined,'acaba em 4 s');assert((await mob(c[0])).hp<hp0,'a vida desce sem golpe novo')
 // outra criatura no mesmo lugar (geração nova) não herda o sangramento
 await b.passar(u,30);await u.pacote({usos:[['q',0]],hits:[[c[0],g,99]]});await b.sql(`update ${P}olimpo_spawns set hp=null,wakes=null,generation=generation+1 where i=$1`,[await linha(c[0])]);await volta(1.02);r=await u.sync();assert.deepEqual(r.sangrias,[]);assert.equal((await mob(c[0])).hp,null)
 // Eco pessoal
 await b.passar(u,30);await b.sql(`update ${P}combate set estado=(estado-'sangra')||$2::jsonb where user_id=$1`,[u.id,JSON.stringify({eco:{id:'abc',tipo:'w_dragon',nivel:60,hp:50000,max:50000,area:Math.floor(u.y/2048),ate:Date.now()/1000+700}})])
 r=await u.pacote({usos:[['q',0]],eco:[['abc',9]]});assert.deepEqual(r.sangrias,[['eco',0]]);const vida=r.eco.hp;await b.sql(`update ${P}combate set estado=jsonb_set(jsonb_set(estado,'{sangra,eco,2}',to_jsonb((estado->'sangra'->'eco'->>2)::numeric-1.1)),'{sangra,eco,3}',to_jsonb((estado->'sangra'->'eco'->>3)::numeric-1.1)) where user_id=$1`,[u.id])
 r=await u.sync();assert.equal(r.sangrias[0][0],'eco');assert(r.eco.hp<vida)
})
caso('sangramento na sala de chefe',async()=>{
 await abrirSalas();const u=await entrar('glad',{level:60});await encantar(u,{q:0,l:[{k:'sangra',v:100,r:4}]});const e=await u.jogo('sala',{op:'enter',boss:'w_gryphon'}),luta=(seq,extra)=>u.jogo('sala',{op:'fight',run:e.run,seq,x:1000,y:800,life:100,...extra})
 let r=await luta(1,{usos:[['q',0]],golpe:9});assert.deepEqual(r.sangrias,[['sala',0]]);const hp=r.hp
 await b.sql(`update ${P}combate set estado=jsonb_set(jsonb_set(estado,'{sangra,sala,2}',to_jsonb((estado->'sangra'->'sala'->>2)::numeric-1.1)),'{sangra,sala,3}',to_jsonb((estado->'sangra'->'sala'->>3)::numeric-1.1)) where user_id=$1`,[u.id])
 r=await luta(2,{});assert.equal(r.sangrias[0][0],'sala');assert(r.sangrias[0][1]>0);assert(r.hp<hp);await u.jogo('sala',{op:'leave',run:e.run})
})
caso('desfazer-encantos.sql volta ao encantamento de um bônus sem perder os outros, e aplicar de novo devolve tudo',async()=>{
 const ler=f=>require('node:fs').readFileSync(require('node:path').join(__dirname,'..',f),'utf8'),novoEn={q:3,l:[{k:'crit',v:4,r:2},{k:'atk',v:9,r:3},{k:'verdadeiro',v:8,r:4}]}
 const u=await entrar('glad',{level:60}),f0=await encantar(u,null);await encantar(u,novoEn);const entra=async()=>(await u.jogo('join',{class_id:'glad',nick:u.nick})).ficha
 await b.db.exec(ler('desfazer-encantos.sql'));let h=await heroi(u,'glad'),f=await entra();assert.deepEqual(h.joias[u.marca].en,novoEn.l[0],'um bônus só, no formato de antes');assert.equal(f.verdadeiro,undefined);assert(f.atk>=f0.atk)
 const r=await u.jogo('encantar_rolar',{slot:'weapon',item:'espada-da-vigilia'});assert(!r.erro||r.erro==='sem_ouro')
 await b.db.exec(ler('encantos.sql'));for(const f of ['ouro-da-conta.sql','depot.sql','revisao-geral.sql','bolsa-trancada.sql','venda-de-tudo.sql','forca-itens.sql'])await b.db.exec(ler(f)) // a cópia guardada é de antes destes
 h=await heroi(u,'glad');assert.deepEqual(h.joias[u.marca].en,novoEn);f=await entra();assert.equal(f.verdadeiro,8);assert.equal(f.atk,f0.atk+9)
})
caso('saque segue as chances do jogo',async()=>{
 const n=4000,f=(await b.sql(`select ${P}fazer_ficha(gen_random_uuid(),'glad','{"level":30,"equipment":{}}') f`))[0].f
 const r=(await b.sql(`select avg((p.premio->>'ouro')::numeric) ouro,avg(case when p.premio->'itens' @> any(array(select to_jsonb(id) from ${P}cat_itens where slot is not null)) then 1 else 0 end) equip,
   avg(case when p.premio->'itens' @> any(array(select to_jsonb(id) from ${P}cat_itens where slot is null and id not like 'joia-%')) then 1 else 0 end) solto,
   avg(case when p.premio->'itens' @> any(array(select to_jsonb(id) from ${P}cat_itens where id like 'joia-%')) then 1 else 0 end) joia
   from generate_series(1,${n}) s, lateral ${P}premiar('{"level":30,"xp":0,"gold":0,"pots":0,"kills":0,"bag":[]}'::jsonb,('{"s":'||s||'}')::jsonb,'glad',$1::jsonb,'w_gargoyle',5,0,1,false,'caca',null) p`,[JSON.stringify(f)]))[0]
 const perto=(v,e,d,o)=>assert(Math.abs(v-e)<d,o+' '+v+' ≠ '+e)
 // muralhas: nível mínimo 90, foco em XP; a gárgula é nível 92. Ouro médio (2+92·0,44+91·0,23)·0,85
 perto(Number(r.ouro),(2+92*.44+91*.23)*.85,1,'ouro');perto(Number(r.equip),.08,.015,'equipamento');perto(Number(r.solto),1-.7*.98,.025,'espólio da gárgula: lasca 30% e rubi 2%')
 // jóia: 7% a cada 100 abates de monstro comum de nível 50+ (Muralhas = Descida)
 assert(Number(r.joia)<.004,'jóia por abate '+r.joia)
})
// ───── Ouro da conta e depot (23/12/2026) ─────
const ouros=async u=>Object.fromEntries((await b.sql(`select e.key k,(e.value->>'gold')::bigint g from ${P}world_accounts w,jsonb_each(w.data->'characters') e where w.user_id=$1 order by 1`,[u.id])).map(r=>[r.k,+r.g]))
const trocar=async(u,h)=>{u.h=h;const r=await u.jogo('join',{class_id:h,nick:u.nick});await u.jogo('sync',{class_id:h,x:1040,y:784,dir:3,level:1000});return r}
const rodar=f=>b.db.exec(require('node:fs').readFileSync(require('node:path').join(__dirname,'..',f),'utf8'))
caso('ouro da conta: o mesmo para todos os personagens ao ganhar, gastar, criar, resetar e excluir; o livro-razão fecha',async()=>{
 const u=await entrar('glad',{gold:5000,level:20});let r=await trocar(u,'mage')
 assert.deepEqual(await ouros(u),{glad:5000,mage:5000});assert.equal(r.state.characters.mage.gold,5000,'personagem novo entra com o ouro da conta')
 // Gasta com um, falta para o outro.
 const preco=(await b.sql(`select preco from ${P}cat_itens where id='pocao-de-mana'`))[0].preco;r=await u.jogo('comprar',{item:'pocao-de-mana',quantas:3})
 assert.equal(r.heroi.gold,5000-3*preco);assert.deepEqual(await ouros(u),{glad:5000-3*preco,mage:5000-3*preco})
 r=await trocar(u,'glad');assert.equal(r.state.characters.glad.gold,5000-3*preco);const tem=5000-3*preco
 // Ganha com um: vale para todos. Criar personagem não cria ouro, nem com ouro escrito na ficha nova.
 r=await u.jogo('vender',{posicao:0,item:(await heroi(u,'glad')).bag[0]});assert(r.ok,JSON.stringify(r.erro));const ganho=r.detalhe.ganho
 for(const h of ['arch','viking','monk'])await trocar(u,h);assert.deepEqual([...new Set(Object.values(await ouros(u)))],[tem+ganho])
 await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,sam}','{"level":1,"gold":999999}') where user_id=$1`,[u.id]);assert.deepEqual([...new Set(Object.values(await ouros(u)))],[tem+ganho])
 // Ouro guardado para um personagem entra com outro em jogo.
 await b.sql(`insert into ${P}ouro_pendente(user_id,heroi,ouro,motivo,nota) values($1,'mage',77,'ajuda_recebida','{}')`,[u.id]);await trocar(u,'glad');r=await u.sync({class_id:'glad'})
 assert.equal((await ouros(u)).viking,tem+ganho+77)
 // Resetar e excluir não gastam o ouro da conta.
 await trocar(u,'arch');r=await u.jogo('recomecar',{confirma:'RESETAR'});assert.equal(r.heroi.gold,tem+ganho+77);await b.sql(`update ${P}players set last_hit=now()-interval '1 minute',last_hurt=now()-interval '1 minute' where user_id=$1`,[u.id])
 r=await u.jogo('excluir',{class_id:'mage'});assert.equal(r.state.characters.mage.gold,tem+ganho+77);assert.equal(r.state.characters.mage.level,1);assert.deepEqual([...new Set(Object.values(await ouros(u)))],[tem+ganho+77])
 // Livro-razão: um saldo inicial só, cada linha continua a anterior e a soma bate com o que entrou e saiu (os 5.000 foram postos pelo teste).
 const l=await b.sql(`select tipo,heroi,valor::int v,antes::int a,depois::int d from ${P}livro_razao where user_id=$1 order by id`,[u.id])
 assert.equal(l.filter(x=>x.tipo==='saldo_inicial').length,1);const g=l.filter(x=>x.tipo!=='saldo_inicial');for(let i=1;i<g.length;i++)assert.equal(g[i].a,g[i-1].d,'livro fora de ordem '+JSON.stringify(g))
 assert.equal(g.reduce((s,x)=>s+x.v,0),ganho+77-3*preco);assert(l.some(x=>x.tipo==='recomecar'&&x.v===0)&&l.some(x=>x.tipo==='excluido'&&x.v===0))
 // Nunca fica negativo nem passa do teto.
 await mudar(u,'arch',{gold:-50});assert.equal((await ouros(u)).glad,0);await mudar(u,'arch',{gold:9e12});assert.equal((await ouros(u)).glad,1e9)
})
caso('ouro da conta: a primeira aplicação soma o de todos e anota; desfazer e aplicar de novo não perde nem cria ouro',async()=>{
 const u=await entrar('glad',{gold:400});for(const h of ['mage','arch'])await trocar(u,h)
 const retrato=async()=>(await b.sql(`select md5(string_agg(pg_get_functiondef(p.oid),'' order by p.oid::regprocedure::text)) m from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f'`))[0].m,antes=await retrato()
 await rodar('ouro-da-conta.sql');assert.equal(await retrato(),antes);assert.deepEqual(await ouros(u),{arch:400,glad:400,mage:400})
 await rodar('desfazer-ouro-da-conta.sql');assert.notEqual(await retrato(),antes);assert.deepEqual(await ouros(u),{arch:400,glad:0,mage:0},'o personagem em uso fica com o ouro')
 // Como estava antes de existir o ouro da conta: cada um com o seu.
 await mudar(u,'glad',{gold:100});await mudar(u,'mage',{gold:250});await mudar(u,'arch',{gold:3});assert.deepEqual(await ouros(u),{arch:3,glad:100,mage:250})
 await rodar('ouro-da-conta.sql');assert.equal(await retrato(),antes);assert.deepEqual(await ouros(u),{arch:353,glad:353,mage:353})
 const l=await b.sql(`select valor::int v,depois::int d,detalhe from ${P}livro_razao where user_id=$1 and tipo='ouro_da_conta' order by id desc limit 1`,[u.id]);assert.deepEqual([l[0].v,l[0].d,l[0].detalhe],[0,353,{tinha:{arch:3,glad:100,mage:250}}])
 await rodar('ouro-da-conta.sql');assert.deepEqual(await ouros(u),{arch:353,glad:353,mage:353},'rodar de novo não soma outra vez')
})
caso('depot: 30 espaços da conta; a peça vai e volta com jóias, Inscrição e cadeado, e chega a outro personagem',async()=>{
 const M='a'.repeat(23)+'7',livre=[{s:1,p:['joia-fogo-1'],e:40},{choice:'might',left:900}]
 const u=await entrar('glad',{gold:500,bag:['espada-da-vigilia',...Array(150).fill('ferro-ritual'),'espada-da-vigilia'],starKeys:{equipment:{},bag:{'0':M}},joias:{[M]:livre[0]},locks:{[M]:true}})
 await b.sql(`insert into ${P}star_wallets(owner_id,hero,marks,active_tag,revision) values($1,'glad',jsonb_build_object($2::text,$3::jsonb),$2,1) on conflict(owner_id,hero) do update set marks=excluded.marks,active_tag=excluded.active_tag`,[u.id,M,JSON.stringify(livre[1])])
 const marcas=async h=>(await b.sql(`select marks,active_tag t from ${P}star_wallets where owner_id=$1 and hero=$2`,[u.id,h]))[0]
 let r=await u.jogo('depot_abrir');assert.deepEqual([r.detalhe.itens,r.detalhe.espacos,r.detalhe.ocupa,r.detalhe.premium],[[],30,0,false])
 // O que empilha: sai a quantidade pedida; 100 por espaço.
 r=await u.jogo('depot_guardar',{posicao:1,item:'ferro-ritual',quantas:120});assert.equal(r.detalhe.quantas,120);assert.deepEqual([r.detalhe.itens,r.detalhe.ocupa],[[['ferro-ritual',null,120,null]],2]);assert.equal(r.heroi.bag.filter(i=>i==='ferro-ritual').length,30)
 r=await u.jogo('depot_guardar',{posicao:1,item:'ferro-ritual',quantas:999});assert.equal(r.detalhe.quantas,30);assert.deepEqual(r.detalhe.itens,[['ferro-ritual',null,150,null]]);assert.deepEqual(r.heroi.bag,['espada-da-vigilia','espada-da-vigilia'])
 // Peça com marca: leva tudo o que é dela. Trancada, pode ser guardada, e continua trancada.
 r=await u.jogo('depot_guardar',{posicao:0,item:'espada-da-vigilia',quantas:9});assert.equal(r.detalhe.quantas,1);assert.deepEqual(r.detalhe.itens[1],['espada-da-vigilia',M,1,{j:livre[0],m:livre[1],t:true}])
 assert.deepEqual([r.heroi.bag,r.heroi.joias,r.heroi.locks],[['espada-da-vigilia'],{},{}]);assert.deepEqual(await marcas('glad'),{marks:{},t:null})
 // Outro personagem da conta tira. Pedido repetido não duplica.
 await trocar(u,'mage');r=await u.jogo('depot_tirar',{item:'espada-da-vigilia',marca:M});assert(r.ok,r.erro);const n=r.heroi.bag.indexOf('espada-da-vigilia');assert.equal(r.heroi.starKeys.bag[n],M)
 assert.deepEqual([r.heroi.joias[M],r.heroi.locks],[livre[0],{[M]:true}]);assert.deepEqual((await marcas('mage')).marks,{[M]:livre[1]});assert.deepEqual(r.detalhe.itens,[['ferro-ritual',null,150,null]])
 assert.equal((await u.jogo('depot_tirar',{item:'espada-da-vigilia',marca:M})).erro,'mudou');assert.equal((await u.jogo('vender',{posicao:n,item:'espada-da-vigilia'})).erro,'trancado')
 // Recusas: item trocado, posição inválida, marca errada, fora de casa.
 for(const [op,x] of [['depot_guardar',{posicao:0,item:'espada-da-vigilia'}],['depot_guardar',{posicao:99,item:'ferro-ritual'}],['depot_guardar',{item:'ferro-ritual'}],['depot_tirar',{item:'ferro-ritual',marca:M}],['depot_tirar',{item:'coroa-de-hades'}],['depot_tirar',{}]])assert.equal((await u.jogo(op,x)).erro,'mudou',op+JSON.stringify(x))
 assert.deepEqual((await u.jogo('depot_abrir')).detalhe.itens,[['ferro-ritual',null,150,null]])
 await b.sql(`update ${P}players set y=6000 where user_id=$1`,[u.id]);for(const op of ['depot_abrir','depot_guardar','depot_tirar'])assert.equal((await u.jogo(op,{posicao:0,item:'x'})).erro,'longe_da_vila')
 // Outra conta vê só o depot dela.
 const v=await entrar('glad',{});assert.deepEqual((await v.jogo('depot_abrir')).detalhe.itens,[]);assert.equal((await v.jogo('depot_tirar',{item:'ferro-ritual'})).erro,'mudou')
 const l=await b.sql(`select tipo,valor::int v,detalhe d from ${P}livro_razao where user_id=$1 and tipo like 'depot%' order by id`,[u.id]);assert.deepEqual(l.map(x=>[x.tipo,x.v,x.d.item,x.d.quantas]),[['depot_guardar',0,'ferro-ritual',120],['depot_guardar',0,'ferro-ritual',30],['depot_guardar',0,'espada-da-vigilia',1],['depot_tirar',0,'espada-da-vigilia',1]])
})
caso('depot: cheio guarda só o que cabe; mochila cheia tira só o que cabe; Premium e espaços extras valem quando existirem',async()=>{
 const u=await entrar('glad',{bag:[...Array(19).fill('espada-da-vigilia')]});let r;for(let k=0;k<2;k++){r=await u.jogo('depot_guardar',{posicao:0,item:'espada-da-vigilia',quantas:19});assert.equal(r.detalhe.quantas,k?11:19);if(!k)await mudar(u,'glad',{bag:Array(19).fill('espada-da-vigilia')})}
 // Com um espaço livre cabem 100 ferros.
 await u.jogo('depot_tirar',{item:'espada-da-vigilia',quantas:0});await mudar(u,'glad',{bag:Array(250).fill('ferro-ritual')})
 r=await u.jogo('depot_abrir');const falta=30-r.detalhe.ocupa;assert.equal(falta,1);r=await u.jogo('depot_guardar',{posicao:0,item:'ferro-ritual',quantas:250});assert.equal(r.detalhe.quantas,falta*100);assert.equal(r.detalhe.ocupa,30);assert.equal(r.heroi.bag.length,250-falta*100)
 await mudar(u,'glad',{bag:['ferro-ritual','espada-da-vigilia']});assert.equal((await u.jogo('depot_guardar',{posicao:0,item:'ferro-ritual'})).erro,'depot_cheio');assert.equal((await u.jogo('depot_guardar',{posicao:1,item:'espada-da-vigilia'})).erro,'depot_cheio')
 // Nada que o jogo mande muda o tamanho do depot.
 await u.jogo('depot_abrir',{extra:99,premium:true,premium_ate:'2099-01-01',espacos:999});assert.equal((await u.jogo('depot_abrir')).detalhe.espacos,30)
 await b.sql(`update ${P}deposito set premium_ate=now()+interval '1 day' where user_id=$1`,[u.id]);r=await u.jogo('depot_guardar',{posicao:1,item:'espada-da-vigilia'});assert.deepEqual([r.detalhe.espacos,r.detalhe.ocupa,r.detalhe.premium],[60,31,true])
 await b.sql(`update ${P}deposito set premium_ate=now()-interval '1 day',extra=5 where user_id=$1`,[u.id]);assert.equal((await u.jogo('depot_abrir')).detalhe.espacos,35)
 // O Premium acabou com o depot acima do limite: tirar pode, guardar não. Nada se perde.
 await b.sql(`update ${P}deposito set extra=0 where user_id=$1`,[u.id]);await mudar(u,'glad',{bag:['espada-da-vigilia']});assert.equal((await u.jogo('depot_guardar',{posicao:0,item:'espada-da-vigilia'})).erro,'depot_cheio');r=await u.jogo('depot_tirar',{item:'espada-da-vigilia'});assert.deepEqual([r.detalhe.quantas,r.detalhe.ocupa],[1,30])
 // Mochila com um espaço livre: de 100 ou mais ferros, entram 100. Cheia: nenhum.
 const esp=(await b.sql(`select (ficha->>'espacos')::int e from ${P}combate where user_id=$1`,[u.id]))[0].e;await mudar(u,'glad',{bag:Array(esp-1).fill('espada-da-vigilia')});r=await u.jogo('depot_tirar',{item:'ferro-ritual',quantas:9999});assert.equal(r.detalhe.quantas,100)
 assert.equal((await u.jogo('depot_tirar',{item:'espada-da-vigilia'})).erro,'cheia')
 // Desfazer tira as operações e guarda os itens; aplicar de novo devolve tudo.
 const tinha=(await u.jogo('depot_abrir')).detalhe.itens;await rodar('desfazer-depot.sql');await falha(u.jogo('depot_abrir'),/invalid_operation/);await rodar('depot.sql');await rodar('depot.sql');assert.deepEqual((await u.jogo('depot_abrir')).detalhe.itens,tinha)
})

// ───── Revisão geral (24/12/2026) ─────
caso('exclusão: o kit inicial não vira fábrica de ouro; três por dia, e a conta do menu Dev não tem limite',async()=>{
 const u=await entrar('glad',{level:30,gold:500});for(let k=0;k<3;k++)await u.jogo('excluir',{class_id:'glad'})
 await falha(u.jogo('excluir',{class_id:'glad'}),/limite_exclusoes/);assert.equal((await heroi(u,'glad')).gold,500)
 await b.sql(`update ${P}copia_antes_do_reset set copiado=copiado-interval '25 hours' where linha->>'user_id'=$1`,[u.id]);await u.jogo('excluir',{class_id:'glad'})
 // Outra conta tem o limite dela.
 const v=await entrar('mage',{level:5});await v.jogo('excluir',{class_id:'mage'})
 const src=(await b.sql(`select pg_get_functiondef('${P}excluir_personagem(uuid,text)'::regprocedure) d`))[0].d;assert.match(src,/not rp_pixel_private\.conta_dev\(me\)/)
})
caso('venda em lote: só as peças da lista, no lugar em que o jogador viu; trancada, com jóia ou fora do lugar não vende nada',async()=>{
 const M='a'.repeat(24),N='b'.repeat(24),V=async id=>(await b.sql(`select venda from ${P}cat_itens where id=$1`,[id]))[0].venda
 const u=await entrar('glad',{gold:100,bag:['espada-da-vigilia','ferro-ritual','colete-de-peles','espada-da-vigilia','arco-de-teixo','ferro-ritual'],starKeys:{equipment:{},bag:{0:M,3:N}},joias:{[M]:{s:1,p:[]},[N]:{s:1,p:['joia-fogo-1']}}})
 await b.sql(`insert into ${P}star_wallets(owner_id,hero,dust,marks) values($1,'glad',5,$2)`,[u.id,JSON.stringify({[M]:{piece:'espada-da-vigilia',slot:'weapon',choice:'power',resta:100},[N]:{piece:'espada-da-vigilia',slot:'weapon',choice:'mana',resta:50}})])
 const antes=await heroi(u,'glad'),nada=async(pecas,erro)=>{assert.equal((await u.jogo('vender_lote',{pecas})).erro,erro,JSON.stringify(pecas));assert.deepEqual(await heroi(u,'glad'),antes)}
 for(const p of [undefined,null,'x',[],[[]],[[9,'espada-da-vigilia']],[[0,'arco-de-teixo']],[[0,'espada-da-vigilia'],[0,'espada-da-vigilia']],[[-1,'arco-de-teixo']],[[1,'ferro-ritual',3]],[[1,'ferro-ritual',1],[5,'ferro-ritual',1]],[[1,'ferro-ritual',0]],[[1,'ferro-ritual','2; drop']],[[1,'arco-de-teixo',1],[4,'arco-de-teixo']],[['0; drop','x']],Array(501).fill([0,'espada-da-vigilia'])])await nada(p,'mudou')
 await nada([[0,'espada-da-vigilia'],[3,'espada-da-vigilia']],'tem_joias')
 let r=await u.jogo('trancar',{posicao:0,item:'espada-da-vigilia'});assert(r.ok);assert.equal((await u.jogo('vender_lote',{pecas:[[0,'espada-da-vigilia'],[2,'colete-de-peles']]})).erro,'trancado');assert.equal((await heroi(u,'glad')).bag.length,6);await u.jogo('destrancar',{posicao:0,item:'espada-da-vigilia'})
 r=await u.jogo('vender_lote',{pecas:[[4,'arco-de-teixo'],[0,'espada-da-vigilia'],[2,'colete-de-peles']]});assert(r.ok,r.erro)
 const ganho=await V('arco-de-teixo')+await V('espada-da-vigilia')+await V('colete-de-peles');assert.deepEqual([r.detalhe.itens,+r.detalhe.ganho,r.heroi.gold],[3,ganho,100+ganho])
 assert.deepEqual(r.heroi.bag,['ferro-ritual','espada-da-vigilia','ferro-ritual']);assert.deepEqual(r.heroi.starKeys.bag,{1:N});assert.deepEqual(r.heroi.joias,{[N]:{s:1,p:['joia-fogo-1']}})
 // O imbuimento da peça vendida sai da carteira; o da que ficou continua.
 assert.deepEqual(Object.keys((await b.sql(`select marks from ${P}star_wallets where owner_id=$1`,[u.id]))[0].marks),[N])
 const l=(await b.sql(`select valor::int v,detalhe d from ${P}livro_razao where user_id=$1 and tipo='vender_lote'`,[u.id]));assert.deepEqual([l.length,l[0].v,l[0].d.pecas],[1,ganho,['espada-da-vigilia','colete-de-peles','arco-de-teixo']])
 await b.sql(`update ${P}players set y=6000 where user_id=$1`,[u.id]);assert.equal((await u.jogo('vender_lote',{pecas:[[1,'espada-da-vigilia']]})).erro,'longe_da_vila')
 // Tudo numa venda só (venda-de-tudo.sql): peça e o que empilha, com a quantidade. Trancado pelo tipo, falta ou repetido: nada sai.
 await b.sql(`update ${P}players set y=700 where user_id=$1`,[u.id]);await mudar(u,'glad',{gold:0,bag:['arco-de-teixo',...Array(120).fill('ferro-ritual'),'gosma-de-ossyr','selo-raro','gosma-de-ossyr'],starKeys:{equipment:{},bag:{}},joias:{},locks:{}})
 const pede=x=>u.jogo('vender_lote',{pecas:x});assert.equal((await pede([[1,'ferro-ritual',121]])).erro,'mudou');assert((await u.jogo('trancar',{posicao:122,item:'selo-raro'})).ok);assert.equal((await pede([[122,'selo-raro',1],[1,'ferro-ritual',5]])).erro,'trancado')
 r=await pede([[0,'arco-de-teixo'],[1,'ferro-ritual',115],[121,'gosma-de-ossyr',2]]);assert(r.ok,r.erro);const soma=await V('arco-de-teixo')+115*await V('ferro-ritual')+2*await V('gosma-de-ossyr')
 assert.deepEqual([r.detalhe.itens,+r.detalhe.ganho,r.heroi.gold,r.heroi.bag],[118,soma,soma,[...Array(5).fill('ferro-ritual'),'selo-raro']]);assert.deepEqual(r.detalhe.pecas,['arco-de-teixo',['ferro-ritual',115],['gosma-de-ossyr',2]])
})
caso('bolsa trancada: com a mochila cheia, peça Épica ou melhor vai para ela; tirar custa 30 mil, e nada com Premium',async()=>{
 const cheio=Array(24).fill('espada-da-vigilia'),u=await entrar('glad',{level:60,gold:100000,bag:cheio}),raro=async id=>(await b.sql(`select raridade r from ${P}cat_itens where id=$1`,[id]))[0].r
 const guardado=async()=>(await b.sql(`select itens,trancados from ${P}deposito where user_id=$1`,[u.id]))[0]||{itens:[],trancados:[]}
 // Isola o destino da peça da frequência de épicos. Com 1 em 10.000, 2.500 abates podem dar zero.
 const [{ep}]=await b.sql(`select valor->>'epicoHunt' ep from ${P}cat_config where chave='saque'`)
 const ajusta=chance=>b.sql(`update ${P}cat_config set valor=jsonb_set(valor,'{epicoHunt}',$1::jsonb) where chave='saque'`,[chance])
 let r
 try{
  await ajusta('9')
  ;[{r}]=await b.como(u,`select jsonb_agg(q.premio) r from generate_series(1,2500) g cross join lateral (select premio from ${P}premiar(jsonb_build_object('level',60,'xp',0,'gold',0,'kills',g*5+1,'pots',0,'bag',to_jsonb(array_fill('espada-da-vigilia'::text,array[24]))),'{}'::jsonb,'glad','{"espacos":20}'::jsonb,'w_asterio',(select id from ${P}cat_areas where chave='olimpo'),0,1,false,'caca',null)) q`) }finally{await ajusta(ep)}
 const caiu=r.flatMap(p=>p.depot),perdeu=r.flatMap(p=>p.perdidos);let g=await guardado();assert(caiu.length>0,'nada caiu');assert.equal(r.flatMap(p=>p.itens).filter(i=>!/^pet-/.test(i)).length,0)
 for(const [id,m,n,d] of g.trancados){assert(await raro(id)>=3,id);assert.equal(n,1);if(m){assert.match(m,/^[0-9a-f]{24}$/);assert.deepEqual(d.j.p,[])}}
 for(const [id,m] of g.itens)if(m)assert(await raro(id)<3,'peça valiosa no depot: '+id);assert(g.trancados.length>0&&g.trancados.length<=100);for(const id of perdeu)assert(await raro(id)>=0)
 // Abrir mostra a lista, o preço e se é de graça. Mochila cheia não deixa tirar; sem ouro também não.
 await u.sync();let d=(await u.jogo('trancada_abrir')).detalhe;assert.deepEqual([d.trancados,d.tirar,d.limite,d.premium],[g.trancados,30000,100,false])
 const [id,marca]=d.trancados[0],pede=(op,x)=>u.jogo('trancada_'+op,{posicao:0,item:id,marca,...x});assert.equal((await pede('tirar')).erro,'cheia');await mudar(u,'glad',{bag:[],gold:29999});assert.equal((await pede('tirar')).erro,'sem_ouro')
 await mudar(u,'glad',{gold:70000});for(const x of [{posicao:1},{posicao:-1},{item:'arco-de-teixo'},{marca:'f'.repeat(24)},{posicao:999}])if(!(x.posicao===1&&d.trancados[1]?.[0]===id&&d.trancados[1]?.[1]===marca))assert.equal((await pede('tirar',x)).erro,'mudou',JSON.stringify(x))
 let x=await pede('tirar');assert(x.ok,x.erro);assert.deepEqual([x.heroi.gold,x.heroi.bag,x.detalhe.custo,x.detalhe.trancados.length],[40000,[id],30000,g.trancados.length-1]);if(marca){assert.equal(x.heroi.starKeys.bag[0],marca);assert.deepEqual(x.heroi.joias[marca],d.trancados[0][3].j)}
 const livro=await b.sql(`select tipo,antes::int a,depois::int z,detalhe d from ${P}livro_razao where user_id=$1 and tipo like 'trancada%'`,[u.id]);assert.deepEqual([livro.length,livro[0].a,livro[0].z,livro[0].d.item,livro[0].d.trancados],[1,70000,40000,id,undefined])
 // Fora da cidade também dá para tirar. Com Premium em dia, sai de graça.
 await b.sql(`update ${P}players set y=6000 where user_id=$1`,[u.id]);await b.sql(`update ${P}deposito set premium_ate=now()+interval '1 day' where user_id=$1`,[u.id]);d=(await u.jogo('trancada_abrir')).detalhe;assert.equal(d.premium,true)
 if(d.trancados.length){const q=d.trancados[0];x=await u.jogo('trancada_tirar',{posicao:0,item:q[0],marca:q[1]});assert(x.ok,x.erro);assert.deepEqual([x.heroi.gold,x.detalhe.custo],[40000,0])}
 // Jogar fora não custa e não devolve ouro.
 await b.sql(`update ${P}deposito set premium_ate=null,trancados=$2 where user_id=$1`,[u.id,JSON.stringify([[id,null,1,null],[id,null,1,null]])]);x=await u.jogo('trancada_descartar',{posicao:1,item:id});assert(x.ok,x.erro);assert.deepEqual([x.heroi.gold,x.detalhe.trancados.length],[40000,1])
 // Cheia: a peça se perde e o prêmio diz qual.
 await b.sql(`update ${P}deposito set trancados=(select jsonb_agg(jsonb_build_array($2::text,null,1,null)) from generate_series(1,100)) where user_id=$1`,[u.id,id]);assert.equal((await b.como(u,`select ${P}sobra($1) s`,[id]))[0].s,false);assert.equal((await b.como(u,`select ${P}sobra('ferro-ritual') s`))[0].s,true);assert.equal((await guardado()).trancados.length,100)
})
caso('Mercado em lote: vários iguais num anúncio só, vendidos ou devolvidos inteiros; os meus anúncios aparecem sempre',async()=>{
 const u=await entrar('glad',{gold:1000,bag:['espada-da-vigilia',...Array(120).fill('ferro-ritual'),'arco-de-teixo']}),v=await entrar('mage',{gold:900,bag:Array(18).fill('arco-de-teixo')}),conta=(h,id)=>h.bag.filter(x=>x===id).length
 let r=await u.jogo('mercado_anunciar',{posicao:5,item:'ferro-ritual',preco:600,quantas:110});assert(r.ok,r.erro);assert.deepEqual([r.detalhe.quantas,r.detalhe.taxa,conta(r.heroi,'ferro-ritual'),r.heroi.gold],[110,12,10,988])
 const o=r.detalhe.ofertas.find(x=>x[1]==='ferro-ritual'&&x[4]);assert.equal(o[7],110)
 // Peça que se veste vai uma por anúncio; pedir mais do que tem anuncia o que tem.
 r=await u.jogo('mercado_anunciar',{posicao:0,item:'espada-da-vigilia',preco:50,quantas:9});assert.equal(r.detalhe.quantas,1);r=await u.jogo('mercado_anunciar',{posicao:0,item:'ferro-ritual',preco:40,quantas:999});assert.equal(r.detalhe.quantas,10)
 // 110 ocupam dois espaços: com um só livre, não entra nada.
 assert.equal((await v.jogo('mercado_comprar',{id:o[0]})).erro,'cheia');await mudar(v,'mage',{bag:Array(17).fill('arco-de-teixo')});r=await v.jogo('mercado_comprar',{id:o[0]});assert(r.ok,r.erro);assert.deepEqual([conta(r.heroi,'ferro-ritual'),r.heroi.gold,r.detalhe.quantas],[110,300,110])
 r=await u.jogo('mercado_receber');assert.equal(+r.detalhe.recebeu,600)
 const meu=r.detalhe.ofertas.find(x=>x[4]&&x[1]==='ferro-ritual');assert.equal(meu[7],10);r=await u.jogo('mercado_cancelar',{id:meu[0]});assert.equal(conta(r.heroi,'ferro-ritual'),10)
 // 320 anúncios mais novos de outra conta não escondem o meu.
 await b.sql(`insert into ${P}mercado(vendedor,nome,item,preco) select $1,'Loja','ferro-ritual',5 from generate_series(1,320)`,[v.id]);r=await u.jogo('mercado_listar');assert.equal(r.detalhe.ofertas.length,300);assert(r.detalhe.ofertas.some(x=>x[4]&&x[1]==='espada-da-vigilia'))
 await b.sql(`delete from ${P}mercado where vendedor=$1`,[v.id])
})
caso('poção pequena: de 1 a 100 por compra, 22 a cada cinco',async()=>{
 const u=await entrar('glad',{gold:1000,pots:0});for(const [q,n,custo] of [['1',1,5],['5',5,22],[12,12,54],[100,100,440],[0,1,5],['x',1,5],[500,100,440]]){const antes=await heroi(u,'glad'),r=await u.jogo('comprar_pocao',{quantas:q});if(antes.gold<custo){assert.equal(r.erro,'sem_ouro');continue}assert.deepEqual([r.heroi.pots-antes.pots,antes.gold-r.heroi.gold],[n,custo],String(q))}
})
caso('mochila cheia: o que se perderia vai para o depot; com o depot cheio também, segue como antes',async()=>{
 const cheio=Array(22).fill('espada-da-vigilia'),u=await entrar('glad',{level:60,gold:0,bag:cheio})
 // Uma vitória de chefe ainda não paga entra ao voltar para o jogo: sempre rende um Núcleo de Ruptura.
 const vence=async()=>{await b.sql(`insert into ${P}boss_wins(player,hero,boss,won_at,run,pago) values($1,'glad','w_gryphon',now(),gen_random_uuid(),false) on conflict(player,hero,boss) do update set pago=false,run=excluded.run`,[u.id]);return (await u.jogo('join',{class_id:'glad',nick:u.nick})).premios[0]}
 const p=await vence();assert(p.depot.includes('nucleo-de-ruptura'));assert(!p.perdidos.includes('nucleo-de-ruptura'));assert(!p.itens.includes('nucleo-de-ruptura'))
 await u.sync();let d=(await u.jogo('depot_abrir')).detalhe;assert.equal(d.itens.find(e=>e[0]==='nucleo-de-ruptura')[2],1);assert.equal((await heroi(u,'glad')).bag.filter(i=>!/^pet-/.test(i)).length,22) // pet entra mesmo com a mochila cheia
 // Peça de chefe chega ao depot (ou, Épica e melhor, à bolsa trancada) com marca, encaixes e linhas, como as que caem na mochila. Repete até cair uma.
 for(let k=0;k<60&&!d.itens.some(e=>e[1]&&/arco-das-neves|passos-alados|asas-de-safira/.test(e[0]));k++){await vence();d={itens:(await b.sql(`select itens||trancados itens from ${P}deposito where user_id=$1`,[u.id]))[0].itens}}
 const doGrifo=new Set((await b.sql(`select id from ${P}cat_itens where fonte='w_gryphon'`)).map(r=>r.id)),peca=d.itens.find(e=>e[1]&&doGrifo.has(e[0]));assert(peca,'nenhuma peça de chefe caiu');assert.match(peca[1],/^[0-9a-f]{24}$/);assert.equal(peca[2],1);assert.deepEqual(peca[3].j.p,[])
 assert.equal((await b.sql(`select fonte from ${P}cat_itens where id=$1`,[peca[0]]))[0].fonte,'w_gryphon')
 // Sem lugar em nenhum dos dois: fica como perdido, e nada passa do limite.
 await b.sql(`update ${P}deposito set itens=$2 where user_id=$1`,[u.id,JSON.stringify([['espada-da-vigilia',null,30,null]])]);const q=await vence();assert(q.perdidos.includes('nucleo-de-ruptura'));
 // Só a peça valiosa ainda tem lugar: a bolsa trancada.
 const [tr]=await b.sql(`select trancados from ${P}deposito where user_id=$1`,[u.id]);for(const id of q.depot)assert(tr.trancados.some(e=>e[0]===id),id+' disse que foi guardada e não está na bolsa trancada');
 assert.deepEqual((await b.sql(`select itens from ${P}deposito where user_id=$1`,[u.id]))[0].itens,[['espada-da-vigilia',null,30,null]])
 // Com espaço na mochila nada vai para o depot.
 await mudar(u,'glad',{bag:[]});const z=await vence();assert(z.itens.includes('nucleo-de-ruptura'));assert.deepEqual(z.depot,[])
})
caso('party e guilda na sala de chefe: quem luta continua online, com a vida certa; Inspecionar diz o pet',async()=>{
 await abrirSalas(true)
 try{
  const u=await entrar('glad',{level:150}),v=await entrar('clerig',{level:150,pets:{tem:['fenix','corvo'],ativo:'fenix'}}),party=q=>q.rpc('rp_pixel_party',{op:'status',payload:{}})
  const pid=(await b.sql(`insert into ${P}parties(leader_id) values($1) returning id`,[u.id]))[0].id;for(const q of [u,v])await b.sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[pid,q.id])
  assert.equal((await guilda(u,'inspecionar',{target:v.id})).jogador.pet,'fenix');await mudar(v,'clerig',{pets:{tem:['corvo'],ativo:'fenix'}});assert.equal((await guilda(u,'inspecionar',{target:v.id})).jogador.pet,null)
  const run={};for(const q of [u,v]){const e=await q.jogo('sala',{op:'enter',boss:'w_dragon',party:true});assert(e.run,JSON.stringify(e));run[q.id]=e.run}
  await v.jogo('sala',{op:'fight',run:run[v.id],seq:1,golpe:0,x:900,y:700,life:37});await u.jogo('sala',{op:'fight',run:run[u.id],seq:1,golpe:0,x:900,y:700,life:80})
  // Um minuto de luta: o mundo não tem notícia dos dois, só a sala.
  await b.sql(`update ${P}players set updated_at=now()-interval '1 minute' where user_id=any($1)`,[[u.id,v.id]])
  const m=(await party(u)).members.find(x=>x.id===v.id);assert.deepEqual([m.online,m.vida,m.sala],[true,37,true]);assert.equal((await party(v)).members.find(x=>x.id===u.id).vida,80)
  // Saiu da luta e sumiu: volta a aparecer desligado.
  await b.sql(`update ${P}boss_members set seen=now()-interval '1 minute' where player=$1`,[v.id]);const f=(await party(u)).members.find(x=>x.id===v.id);assert.deepEqual([f.online,f.sala],[false,false])
 }finally{await abrirSalas(false,{horarios:require('../../salas.json').horarios})}
})
caso('GvG bate como o PvP do mundo: por papel, no golpe e na defesa',async()=>{
 const src=(await b.sql(`select pg_get_functiondef('${P}gvg_command(text,jsonb)'::regprocedure) g,pg_get_functiondef('${P}world_command(text,jsonb)'::regprocedure) w`))[0],tabela=t=>[...t.matchAll(/papel_de\([a-z.]+(?:class_id|classe)\) (when.*?) end/g)].map(m=>m[1])
 assert.deepEqual(tabela(src.g),tabela(src.w));assert.equal(tabela(src.g).length,2)
})
;(async()=>{
 b=await criar({trancar:process.argv.includes('--trancado')});let ok=0
 const so=process.env.SO&&new RegExp(process.env.SO);for(const [nome,fn] of casos){if(so&&!so.test(nome))continue;try{await fn();ok++}catch(e){console.log('FALHOU',nome,'\n ',e.message.split('\n').slice(0,6).join('\n  '),(process.env.SO||process.env.PILHA)?(e.stack||'').split('\n').filter(l=>l.includes('regras.cjs')).slice(0,2).join(' | '):'',e.where?'\n  '+e.where.split('\n')[0]:'');process.exitCode=1}}
 console.log('Servidor:',ok+'/'+(so?casos.filter(c=>so.test(c[0])).length:casos.length),'casos')
 await b.fechar()
})()
