// O baú do fim das dungeons, no servidor: em cada dungeon (as do mapa e as com mundo das rupturas), nas quatro raridades, sozinho, em dois e em três, cada um
// abre o seu uma vez só, e o que a resposta diz é o que entrou na mochila, no ouro e na Poeira. Toques juntos, entrar de novo e mochila cheia.
// Uso: node servidor/teste/bau-uma-vez.cjs
'use strict'
const assert=require('node:assert/strict'),{criar}=require('./banco.cjs'),G=require('../../dungeon.json'),B=require('../../bau-premier.json'),P='rp_pixel_private.',T=32
;(async()=>{const b=await criar({trancar:true}),{sql}=b,caso=t=>console.log('ok · '+t),um=async(q,v)=>(await sql(q,v))[0];let contas=0
 await sql(`create or replace function ${P}contar_pedido(p_porta text) returns void language sql set search_path='' as ''`) // sem o limite de pedidos por segundo, só neste banco
 const conta=l=>{const m={};for(const i of l){const k=(typeof i==='string'?i:i[0]).split('~')[0];m[k]=(m[k]||0)+1}return m},menos=(a,z)=>{const m={};for(const k of new Set([...Object.keys(a),...Object.keys(z)])){const n=(a[k]||0)-(z[k]||0);if(n)m[k]=n}return m}
 const novo=async(h,level)=>{const u=await b.usuario();u.h=h;const nick='Bau '+(100+ ++contas);await u.jogo('join',{class_id:h,nick});await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'level'],to_jsonb($3::int)),rev=rev+1 where user_id=$1`,[u.id,h,level]);u.entra=()=>u.jogo('join',{class_id:h,nick});await u.entra()
  u.x=1040;u.y=784;u.sync=()=>u.jogo('sync',{class_id:h,x:u.x,y:u.y,dir:3,level});u.dg=(acao,mais)=>u.jogo('dungeon',{acao,...mais})
  u.tem=async()=>{const c=(await um(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,h])).c;return {bolsa:conta(c.bag),ouro:c.gold,po:(await um(`select coalesce(max(dust),0)::int d from ${P}star_wallets where owner_id=$1 and hero=$2`,[u.id,h])).d,livro:(await um(`select count(*)::int n from ${P}livro_razao where user_id=$1 and tipo='dungeon_bau'`,[u.id])).n,bag:c.bag}}
  return u}
 const poe=async(u,x,y)=>{u.x=x;u.y=y;await sql(`update ${P}players set x=$2,y=$3,updated_at=clock_timestamp() where user_id=$1`,[u.id,x,y])},bolsa=(u,l)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'bag'],$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,u.h,JSON.stringify(l)])
 const regra=(r,visita,w)=>sql(`update ${P}cat_config set valor=jsonb_set(jsonb_set(valor,'{raridades}',$1::jsonb),'{visita,chance}',$2::jsonb)||'{"chance":100,"abertaMin":30}' where chave='dungeons'`,[JSON.stringify([0,1,2,3].map(k=>k===r-1?100:0)),String(visita?100:0)]).then(()=>w!=null&&sql(`create or replace function ${P}dungeon_mundo(p_mapa int,p_janela bigint) returns int language sql stable set search_path='' as 'select ${w}'`))
 const gente=[await novo('glad',60),await novo('mage',34),await novo('arch',100)],grupo=async n=>{await sql(`delete from ${P}party_members`);if(n<2)return;const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[gente[0].id]);for(const u of gente.slice(0,n))await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,u.id])}
 const portaDe=async area=>{const en=await um(`select * from ${P}dungeon_entrada($1,now())`,[area]);return [en.coluna*T+16,(area*64+(en.faixa===1?8:32)+1)*T+16]}
 const desce=async(u,area)=>{await poe(u,1040,784);await u.sync();await poe(u,...await portaDe(area));await u.sync();const r=await u.dg('entrar');assert(r.ok,JSON.stringify(r));return r.dungeon.v},covil=(u,v)=>poe(u,1690,(21+v)*2048+1344),vence=v=>sql(`update ${P}olimpo_spawns set hp=null,wakes=now()+interval '1 day' where i between $1::int and $1::int+99`,[20000+v*100])
 const limpa=async()=>{await sql(`delete from ${P}dungeons`);await sql(`delete from ${P}dungeon_visitas`)}

 // Abre de verdade e confere cada coisa que a resposta diz. Três toques ao mesmo tempo: um paga, os outros ouvem que já abriu.
 const abre=async(u,rar,n,onde)=>{
  const a=await u.tem();assert.equal((await u.sync()).dg.bau,false,onde+': o baú já veio aberto')
  const rs=await Promise.all([u.dg('bau'),u.dg('bau'),u.dg('bau')]),pagos=rs.filter(r=>r.bau),r=pagos[0];assert.equal(pagos.length,1,onde+': pagou '+pagos.length);assert(rs.every(x=>x===r||x.erro==='vazio'),onde+JSON.stringify(rs.map(x=>x.erro)))
  const d=await u.tem(),p=r.bau;assert.deepEqual(menos(d.bolsa,a.bolsa),conta(p.itens),onde+': a mochila não ganhou o que a resposta diz');assert.deepEqual(conta(r.heroi.bag),d.bolsa,onde+': a ficha que o jogo recebe é outra')
  assert.equal(d.ouro-a.ouro,p.ouro,onde+': ouro');assert.equal(d.po-a.po,20);assert.equal(d.livro-a.livro,1);assert.equal(p.grauBau,rar-1,onde+': raridade do baú');assert(p.itens.length>=1&&!p.perdidos.length&&!p.depot.length,onde+': '+JSON.stringify(p))
  assert.deepEqual((await um(`select coalesce(data->'characters'->$2->'bauJoias','[]') v from ${P}world_accounts where user_id=$1`,[u.id,u.h])).v,[...new Set(p.itens.concat(p.depot,p.perdidos).filter(i=>i.startsWith('joia-')).map(i=>i.split('-')[1]))].sort(),onde+': as cores do último baú (bau-cores.sql)');assert.equal((await u.dg('bau')).erro,'vazio');assert.equal((await u.sync()).dg.bau,true,onde+': segue fechado na tela');assert.deepEqual((await u.tem()).bag,d.bag,onde+': pagou de novo');return p}

 const lugares=[...Object.keys(G.mapas).map(m=>({area:+m,nome:G.mapas[m].nome+' (mapa '+m+')'})),...G.visita.mundos.map((_,w)=>({area:2,w,nome:'mundo '+_.mapaQuest}))];let abertos=0;const ouro={}
 for(const L of lugares)for(const rar of [1,2,3,4])for(const n of [1,2,3]){
  await limpa();await regra(rar,L.w!=null,L.w);await grupo(n);const g=gente.slice(0,n),onde=L.nome+', raridade '+rar+', '+n+' pessoa(s)';let v
  for(const u of g){await bolsa(u,[]);const x=await desce(u,L.area);assert(v===undefined||v===x,onde+': cada um numa dungeon');v=x}
  const [linha]=await sql(`select raridade,mapa from ${P}dungeons where vaga=$1`,[v]);assert.deepEqual([linha.raridade,linha.mapa],[rar,L.area]);if(L.w!=null)assert.equal((await um(`select kind k from ${P}olimpo_spawns where i=$1`,[20075+v*100])).k,G.visita.mundos[L.w].premier)
  await covil(g[0],v);assert.equal((await g[0].dg('bau')).erro,'premier');await vence(v)
  for(const u of g){await poe(u,900,(21+v)*2048+1344);assert.equal((await u.dg('bau')).erro,'longe_bau');await covil(u,v);const p=await abre(u,rar,n,onde);abertos++;if(L===lugares[0]&&u===g[0])ouro[rar+'/'+n]=p.ouro}
 }
 caso(abertos+' baús em '+lugares.length+' dungeons, quatro raridades, 1 a 3 pessoas: cada um abre o seu uma vez, e entra o que a resposta diz')

 {// entrar de novo (recarregar a página) antes e depois de abrir, pela mesma entrada
  await limpa();await regra(4,false);await grupo(1);const u=gente[0];await bolsa(u,[]);let v=await desce(u,2);await vence(v);await covil(u,v);await u.entra();const s=await u.sync();console.log('   recarregou no covil:',JSON.stringify(s.dg),(await um(`select floor(y/2048)::int a from ${P}players where user_id=$1`,[u.id])).a)
  assert.equal(await desce(u,2),v);await covil(u,v);assert.equal((await u.sync()).dg.bau,false);const p=await abre(u,4,1,'depois de recarregar');await u.entra();assert.equal(await desce(u,2),v);assert.equal((await u.sync()).dg.bau,true);await covil(u,v);assert.equal((await u.dg('bau')).erro,'vazio');caso('recarregar antes não perde o baú; depois, ele segue aberto')}

 {// mochila cheia: nada some sem aviso. O que não coube está no depot ou na bolsa trancada, ou dito como perdido
  const u=gente[0],guardado=async()=>JSON.stringify([await sql(`select * from ${P}deposito where user_id=$1`,[u.id]).catch(e=>e.message)]);let foraDaBolsa=0,perdidos=0
  for(let k=0;k<12;k++){await limpa();await regra(4,false);const v=await desce(u,2);await vence(v);await covil(u,v);await bolsa(u,Array.from({length:400},(_,i)=>'espada-de-treino'));const a=await u.tem(),g0=await guardado(),r=await u.dg('bau'),d=await u.tem(),g1=await guardado(),p=r.bau
   assert.deepEqual(menos(d.bolsa,a.bolsa),conta(p.itens));assert.equal(d.ouro-a.ouro,p.ouro);foraDaBolsa+=p.depot.length;perdidos+=p.perdidos.length;if(p.depot.length)assert.notEqual(g0,g1,'dito como guardado, mas não está')}
  console.log('   doze baús Épicos com a mochila cheia:',foraDaBolsa,'guardados e',perdidos,'perdidos');caso('mochila cheia')}

 {// o mesmo dono com outro herói, na mesma dungeon da party, com o baú já aberto
  await limpa();await regra(4,false);await grupo(2);const [u,m]=gente;await bolsa(u,[]);const v=await desce(u,2);await desce(m,2);await vence(v);await covil(u,v);await u.dg('bau');const nick='Outro 1';await u.jogo('join',{class_id:'viking',nick});await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters','viking','level'],to_jsonb(60)),rev=rev+1 where user_id=$1`,[u.id]);await u.jogo('join',{class_id:'viking',nick})
  await poe(u,...await portaDe(2));const e=await u.jogo('dungeon',{acao:'entrar'});if(e.ok)await covil(u,e.dungeon.v);const r=await u.jogo('dungeon',{acao:'bau'});console.log('   outro herói da mesma conta:',JSON.stringify({entrou:e.ok||e.erro,mesma:e.dungeon?.v===v,bau:r.bau?'PAGOU':r.erro}))}
 console.log('   ouro no nível 60, por raridade e gente:',JSON.stringify(ouro));console.log('Baú uma vez só OK');await b.fechar();process.exit()})().catch(e=>{console.error(e);process.exit(1)})
