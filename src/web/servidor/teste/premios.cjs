// Prêmios das quests no servidor, sem navegador: cada herói recebe só o que é dele, uma vez só, com a mochila cheia, com o depot cheio, quem terminou
// antes de haver prêmio, o sorteio do pet, e o script de volta.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),G=require('../../premios.json'),Q=require('../../quests.json'),gerar=require('../gerar-premios.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{
 // As linhas das peças e os afixos de premios.sql são os do dia em que foi ao ar: classes-itens.sql, que roda depois, traz os de hoje. Aqui se conferem as regras.
 const regras=t=>t.replace(/(-- \[(itens|afixos)\]\n)[\s\S]*?(-- \[\/\2\])/g,'$1$3');assert.equal(regras(gerar.montar(arq('premios.sql'))),regras(arq('premios.sql')),'premios.json e premios.sql diferentes: rode node servidor/gerar-premios.cjs')
 const b=await criar({trancar:true}),sql=(q,v)=>b.sql(q,v),caso=t=>console.log('ok · '+t);let contas=0
 const muda=(u,o)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,u.h,JSON.stringify(o)])
 const novo=async(h,o={level:60,bag:[]})=>{const u=await b.usuario();u.h=h;u.nick='Premio '+(100+ ++contas);await u.jogo('join',{class_id:h,nick:u.nick});await muda(u,o);await u.jogo('join',{class_id:h,nick:u.nick});u.q=(acao,quest)=>u.jogo('quest',{acao,quest});await u.jogo('sync',{class_id:h,x:1040,y:784,dir:3});return u}
 const eu=async u=>(await sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,u.h]))[0].c,casa=(u,y=784)=>sql(`update ${P}players set x=1040,y=$2,updated_at=clock_timestamp() where user_id=$1`,[u.id,y])
 // a última conversa: o herói já fez todos os passos antes dela
 const noFim=(u,q)=>sql(`insert into ${P}quests(user_id,heroi,quest,passo) values($1,$2,$3,$4)`,[u.id,u.h,q,Q.lista.find(x=>x.id===q).passos.length-1]),feita=(u,q)=>sql(`insert into ${P}quests(user_id,heroi,quest,passo,feita) values($1,$2,$3,9,now())`,[u.id,u.h,q])
 const cat=new Map((await sql(`select * from ${P}cat_itens where fonte='quest'`)).map(i=>[i.id,i])),pecas=(q,h)=>[...Object.keys(G.quests[q].itens||{}).filter(id=>cat.get(id).classes.includes(h)),...(G.quests[q].leva||[]).flatMap(([id,n])=>Array(n).fill(id))],pocoes=q=>G.ganhos[q].pocoes.filter(([id])=>id!=='pocao-de-vida').flatMap(([id,n])=>Array(n).fill(id)),dele=(q,h)=>[...pecas(q,h),...pocoes(q)] // a poção de vida pequena é o contador `pots`: quests-em-ordem.cjs confere, com o XP e o ouro
 const ATIVOS=['glad','arch','viking','dwarf','monk','mage','pyro','clerig']
 assert.deepEqual((await sql(`select valor from ${P}cat_config where chave='premios'`))[0].valor,gerar.regras())

 for(const h of ATIVOS){const u=await novo(h)
  for(const q of Object.keys(G.quests)){if(q==='q005'||q==='q040')await muda(u,{bag:(await eu(u)).bag.slice(0,0)});const antes=(await eu(u)).bag.length,vai=dele(q,h);assert(vai.length,h+' sem prêmio em '+q);if(G.quests[q].itens)assert.equal(pecas(q,h).length,{q010:1,q020:5,q030:3,q040:5,q050:5}[q],h+' '+q)
   await noFim(u,q);await casa(u);const r=await u.q('falar',q);assert(r.ok,JSON.stringify(r));assert.deepEqual(r.premio.itens,vai);assert.deepEqual(r.premio.depot,[]);assert.deepEqual(r.receber,[]);assert.equal(r.quests[q].f,true);assert(r.ficha&&r.heroi.bag.length===antes+vai.length)
   const c=await eu(u);assert.deepEqual(c.bag.slice(antes).map(x=>Array.isArray(x)?x[0]:x),vai)
   assert.equal((await u.q('falar',q)).erro,'nao_agora');assert.equal((await u.q('premio',q)).erro,'ja_recebeu');assert.equal((await eu(u)).bag.length,antes+vai.length)}
  // veste o que ganhou: cada peça cai no lugar dela, e nenhuma é recusada
  await sql(`update ${P}combate set estado=estado||'{"luta":0}' where user_id=$1`,[u.id])
  await muda(u,{bag:[...pecas('q010',h),...pecas('q030',h),...pecas('q050',h)],starKeys:{},joias:{}})
  for(const id of [...pecas('q010',h),...pecas('q030',h),...pecas('q050',h)]){const c=await eu(u),n=c.bag.findIndex(x=>(Array.isArray(x)?x[0]:x)===id),slot=id==='anel-da-estrela-de-asterio'?'ring2':cat.get(id).slot,r=await u.jogo('equipar',{posicao:n,item:id,slot});assert(r.ok,h+' '+id+' '+JSON.stringify(r).slice(0,200))}
  const e=(await eu(u)).equipment;assert(e.weapon&&e.helmet&&e.chest&&e.legs&&e.hands&&e.boots&&e.ring&&e.ring2&&e.neck)}
 caso('cada um dos oito heróis recebe só as peças dele, uma vez só, e consegue vestir todas')

 {const u=await novo('glad');await feita(u,'q005');let r=await u.q('lista');assert.deepEqual(r.receber,['q005']);await casa(u,43120);assert.equal((await u.q('premio','q005')).erro,'longe');await casa(u);r=await u.q('premio','q005');assert(r.ok);assert.deepEqual(r.premio.itens,dele('q005','glad'));assert.deepEqual(r.receber,[])
  assert.equal((await u.q('premio','q005')).erro,'ja_recebeu');assert.equal((await u.q('premio','q020')).erro,'nao_agora');await noFim(u,'q020');assert.equal((await u.q('premio','q020')).erro,'nao_agora');caso('quem terminou antes de haver prêmio recebe depois, na cidade, e só a quest terminada')}

 {// mochila cheia: vai para o depot; depot cheio também: nada sai, e o prêmio espera
  const lixo=(await sql(`select id from ${P}cat_itens where slot='chest' and fonte is null and kit and id=base limit 1`))[0].id,u=await novo('mage',{level:60,bag:Array(60).fill(lixo)});await noFim(u,'q020');await casa(u);let r=await u.q('falar','q020');assert(r.ok);assert.deepEqual(r.premio.itens,[]);assert.deepEqual(r.premio.depot,dele('q020','mage'))
  let d=(await sql(`select itens from ${P}deposito where user_id=$1`,[u.id]))[0].itens;assert.deepEqual(d.map(x=>x[0]),[...new Set(dele('q020','mage'))]);caso('mochila cheia: o set vai inteiro para o depot')
  // Épico de quest não cobra os 30.000 da bolsa trancada (bolsa-trancada.sql é só do que cai).
  await muda(u,{bag:Array(60).fill(lixo)});await sql(`update ${P}deposito set itens='[]' where user_id=$1`,[u.id]);await noFim(u,'q040');await casa(u);const ouro=(await eu(u)).gold;r=await u.q('falar','q040');assert(r.ok);assert.deepEqual(r.premio.depot,dele('q040','mage'))
  d=(await sql(`select itens,trancados from ${P}deposito where user_id=$1`,[u.id]))[0];assert.deepEqual([d.itens.map(x=>x[0]),d.trancados,(await eu(u)).gold],[[...new Set(dele('q040','mage'))],[],ouro+G.ganhos.q040.ouro]);caso('mochila cheia com peça Épica: depot, sem passar pela bolsa trancada nem cobrar')
  // Vende no Ferreiro novo, várias de uma vez, pelo preço da tabela.
  await muda(u,{bag:pecas('q040','mage'),starKeys:{},joias:{}});r=await u.jogo('vender_lote',{pecas:pecas('q040','mage').map((id,n)=>[n,id])});assert(r.ok,JSON.stringify(r).slice(0,300));assert.equal((await eu(u)).bag.length,0)
  assert.equal((await eu(u)).gold-ouro-G.ganhos.q040.ouro,pecas('q040','mage').reduce((n,id)=>n+Number(cat.get(id).venda),0));caso('peça de quest se vende no Ferreiro pelo preço da tabela')
  await sql(`update ${P}deposito set itens='[]' where user_id=$1`,[u.id])
  
  const v=await novo('mage',{level:60,bag:Array(60).fill(lixo)}),cabe=(await sql(`select (valor->>'espacos')::int n from ${P}cat_config where chave='deposito'`))[0].n;await sql(`insert into ${P}deposito(user_id,itens) values($1,$2::jsonb) on conflict(user_id) do update set itens=excluded.itens`,[v.id,JSON.stringify(Array(cabe-2).fill([lixo,null,1,null]))])
  await noFim(v,'q020');await casa(v);r=await v.q('falar','q020');assert(r.ok);assert.equal(r.premio.erro,'sem_lugar');assert.equal(r.quests.q020.f,true);assert.deepEqual(r.receber,['q020']);assert.equal((await sql(`select jsonb_array_length(itens) n from ${P}deposito where user_id=$1`,[v.id]))[0].n,cabe-2);assert.equal((await eu(v)).bag.length,60)
  assert.equal((await v.q('premio','q020')).erro,'sem_lugar');await muda(v,{bag:[]});r=await v.q('premio','q020');assert(r.ok);assert.deepEqual(r.premio.itens,dele('q020','mage'));caso('sem lugar nenhum: nada se perde nem sai pela metade, e o prêmio espera')}

 {// pet: sorteio entre os três da missão que o herói ainda não tem, já com ele e valendo no nível 10
  const lista=G.quests.q010.pets,vistos=new Set(),EF={lebre:'vidaseg',mariposa:'regen'};assert.deepEqual(lista,Object.entries(require('../../pets.json').pets).filter(([,x])=>x.missao==='q010').map(([k])=>k))
  const ficha=async u=>(await sql(`select ficha from ${P}combate where user_id=$1`,[u.id]))[0].ficha
  for(let k=0;k<24;k++){const u=await novo(ATIVOS[k%8],{level:10,bag:[],equipment:{}});await noFim(u,'q010');await casa(u);const a=await ficha(u),r=await u.q('falar','q010'),id=r.premio.pet;assert(lista.includes(id));vistos.add(id);const c=await eu(u);assert.deepEqual(c.pets,{tem:[id],ativo:id})
   const campo=EF[id]||(['mage','pyro','clerig'].includes(u.h)?'magico':'fisico'),f=await ficha(u);assert((+f[campo]||0)>(+a[campo]||0),u.h+' '+id+' '+campo+' '+a[campo]+' '+f[campo])}assert.equal(vistos.size,3)
  const u=await novo('glad',{level:60,bag:[],pets:{tem:['gosma','lebre','camaleao'],ativo:'gosma'}});await noFim(u,'q010');await casa(u);assert.equal((await u.q('falar','q010')).premio.pet,'mariposa');assert.deepEqual((await eu(u)).pets,{tem:['gosma','lebre','camaleao','mariposa'],ativo:'gosma'})
  const v=await novo('glad',{level:60,bag:[],pets:{tem:lista,ativo:null}});await noFim(v,'q010');await casa(v);const r=await v.q('falar','q010');assert(r.ok&&!r.premio.pet&&r.premio.itens.length===dele('q010','glad').length);caso('o pet sai por sorteio, nunca repetido, vale no nível 10, e o que já estava chamado continua')}

 {// as peças de quest não caem, não vendem na loja e não saem no baú; o exemplar sorteia os afixos dele
  assert.equal((await sql(`select count(*)::int n from ${P}cat_itens where fonte='quest' and loja is not null`))[0].n,0);assert.equal((await sql(`select count(*)::int n from ${P}cat_espolio where item in (select id from ${P}cat_itens where fonte='quest')`))[0].n,0)
  const u=await novo('viking');await noFim(u,'q050');await casa(u);await u.q('falar','q050');const c=await eu(u);assert.equal(Object.values(c.joias||{}).filter(j=>j.a).length,5);const m=(await sql(`select ${P}afixos_mapa() m`))[0].m;for(const i of require('../../ferramentas/confere-donos.cjs').D.entries.filter(i=>i.source==='quest'&&i.afixos))assert.deepEqual(m[i.id],JSON.parse(JSON.stringify(i.afixos)),i.id)
  const [l]=await sql(`select detalhe from ${P}livro_razao where user_id=$1 and tipo='quest'`,[u.id]);assert.equal(l.detalhe.quest,'q050');caso('fora das quedas e da loja, com afixo próprio, e anotado no livro')}

 {// volta e aplica de novo: as funções ficam iguais, ninguém perde nada nem recebe de novo (classes-itens.sql roda sempre depois de premios.sql)
  const funcoes=async()=>(await sql(`select md5(string_agg(pg_get_functiondef(p.oid),'' order by p.oid::regprocedure::text)) m from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f'`))[0].m,tudo=async()=>(await sql(`select md5(string_agg(data::text,'' order by user_id)) m from ${P}world_accounts`))[0].m
  const u=await novo('dwarf');await noFim(u,'q010');await casa(u);await u.q('falar','q010');await b.db.exec(arq('desfazer-pets-trinta.sql'));await b.db.exec(arq('desfazer-defesas.sql'));await b.db.exec(arq('desfazer-quests-ganhos.sql'))/* veio depois e troca as funções daqui */;await b.db.exec(arq('desfazer-monge-chi.sql'))/* veio depois e troca trechos que classes-itens.sql confere */;const f=await funcoes(),c=await tudo();await b.db.exec(arq('desfazer-premios.sql'));assert.equal((await sql(`select count(*)::int n from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f' and pg_get_functiondef(p.oid) ~ 'quest_premio|quest_a_receber'`))[0].n,0)
  const v=await novo('arch');await noFim(v,'q010');await casa(v);const r=await v.q('falar','q010');assert(r.ok&&!r.premio&&!r.receber);await b.db.exec(arq('premios.sql'));await b.db.exec(arq('classes-itens.sql'));await b.db.exec(arq('passiva-do-set.sql'));await b.db.exec(arq('set-completo.sql'));await b.db.exec(arq('caderno.sql'));await b.db.exec(arq('hunts-party.sql'));await b.db.exec(arq('runas.sql'));assert.equal(await funcoes(),f);await b.db.exec(arq('premios.sql'));await b.db.exec(arq('classes-itens.sql'));await b.db.exec(arq('passiva-do-set.sql'));await b.db.exec(arq('set-completo.sql'));await b.db.exec(arq('caderno.sql'));await b.db.exec(arq('hunts-party.sql'));await b.db.exec(arq('runas.sql'));assert.equal(await funcoes(),f);assert.deepEqual((await u.q('lista')).receber,[]);assert.deepEqual((await v.q('lista')).receber,['q010']);assert.equal((await u.q('premio','q010')).erro,'ja_recebeu');caso('desfazer e aplicar de novo não paga duas vezes')}
 console.log('Prêmios das quests OK');await b.fechar();process.exit()})().catch(e=>{console.log('FALHOU',String(e.stack||e).slice(0,1500));process.exit(1)})
