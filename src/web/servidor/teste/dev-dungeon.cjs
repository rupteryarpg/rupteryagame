// Dungeon de teste do menu DEV, no servidor, sem navegador: abrir qualquer uma em qualquer mapa e na cidade, quem vê e quem entra, a party atrás do líder,
// nenhum prêmio, abrir de novo, as recusas (que não mudam nada), a dungeon sorteada intacta e o script de volta. As telas: dev-dungeon-tela.cjs.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),G=require('../../dungeon.json'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const T=32,MUNDO=2048
;(async()=>{const b=await criar({trancar:true}),{sql}=b,caso=t=>console.log('ok · '+t);let contas=0
 const novo=async(h,level=60)=>{const u=await b.usuario();u.h=h;u.nick='Teste '+(100+ ++contas);u.lv=level;await u.jogo('join',{class_id:h,nick:u.nick});await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'level'],to_jsonb($3::int)),rev=rev+1 where user_id=$1`,[u.id,h,level]);await u.jogo('join',{class_id:h,nick:u.nick})
  u.x=1040;u.y=784;u.sync=(e={})=>u.jogo('sync',{class_id:h,x:u.x,y:u.y,dir:3,level:u.lv,...e});u.dg=(acao,mais)=>u.jogo('dungeon',{acao,...mais});u.st=()=>u.rpc('rp_pixel_party',{op:'status',payload:{}});await u.sync();return u}
 const poe=async(u,x,y)=>{u.x=x;u.y=y;await sql(`update ${P}players set x=$2,y=$3,updated_at=clock_timestamp() where user_id=$1`,[u.id,x,y])},em=(u,area,gx,gy)=>poe(u,gx*T+16,(area*64+gy)*T+16)
 const onde=async u=>{const [r]=await sql(`select x,y,level from ${P}players where user_id=$1`,[u.id]);u.x=r.x;u.y=r.y;return r},andar=async u=>Math.floor((await onde(u)).y/MUNDO)
 const party=async(...l)=>{const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[l[0].id]);for(const u of l)await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,u.id]);return g.id}
 const dono=(...l)=>sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as $f$ select conta::text=any(array[${l.map(u=>`'${u.id}'`).join(',')}]::text[]) $f$`)
 const abertas=async()=>(await sql(`select count(*)::int n from ${P}dungeons where janela<0 and mapa<100 and fecha>now()`))[0].n,bichos=async v=>Object.fromEntries((await sql(`select i%100 i,kind from ${P}olimpo_spawns where i between $1 and $1+99`,[20000+v*100])).map(r=>[r.i,r.kind]))
 const conta=async u=>JSON.stringify((await sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,u.h]))[0].c),foto=async()=>JSON.stringify([await sql(`select vaga,corrida,fecha from ${P}dungeons order by vaga`),await sql(`select count(*) from ${P}dungeon_visitas`),await sql(`select user_id,x,y from ${P}players order by 1`)])
 // caem com um golpe de verdade: o servidor registra a morte e, se for o caso, paga
 const abate=async(u,i)=>{const [m]=await sql(`update ${P}olimpo_spawns set hp=1,wakes=null where i=$1 returning generation g,hx,hy`,[i]);await poe(u,m.hx*T+16-40,m.hy*T+16);for(let n=0;n<8;n++){await b.passar(u,8);const s=await u.sync({batch:(u.lote=(u.lote||0)+1),poses:[],usos:[['a',0]],hits:[[i,m.g,1]]});if((await sql(`select wakes>now() m from ${P}olimpo_spawns where i=$1`,[i]))[0].m)return s}throw Error('o golpe não derrubou '+i)}
 const limpa=()=>sql(`update ${P}dungeons set fecha=now()-interval '1 second'`)
 const [{chance}]=await sql(`select (valor->>'chance')::int chance from ${P}cat_config where chave='dungeons'`);await sql(`update ${P}cat_config set valor=valor||'{"chance":0}' where chave='dungeons'`)

 const a=await novo('glad'),c=await novo('mage',12),f=await novo('arch');await dono(a)
 {// cada dungeon e cada mundo, no mapa em que a pessoa está
  const quais=[...Object.keys(G.mapas).map(m=>({mapa:+m})),...G.visita.mundos.map((_,mundo)=>({mundo}))],areas=[1,2,3,4,6,8,11,14,16,20]
  for(const [n,q] of quais.entries()){
   const area=areas[n%areas.length];await em(a,area,20+n,n%2?10:34);const r=await a.dg('testar',{...q,lado:n%3?1:-1}),d=r.dg;assert(r.ok,JSON.stringify([q,r]))
   assert.deepEqual([d.teste,d.x,d.y,d.sai],[true,20+n+(n%3?3:-3),n%2?10:34,area]);assert.equal(d.w??null,q.mundo??null);if(q.mapa)assert.equal(d.mapa,q.mapa);assert(d.fim-Date.now()>29*6e4&&d.fim-Date.now()<=30*6e4+2e3)
   const M=q.mapa?G.mapas[q.mapa]:G.visita.mundos[q.mundo],B=await bichos(d.v);for(const [i] of G.lugares)assert.equal(B[i],i===75?M.premier:M.especies[Math.floor(i/25)][i%25%M.especies[Math.floor(i/25)].length],JSON.stringify([q,i]))
   const s=await a.sync();assert.deepEqual(s.dg,d,'a sincronização traz a mesma entrada');assert.equal(await abertas(),1,'abrir outra fecha a anterior')
  }
  await em(a,3,1,10);assert.equal((await a.dg('testar',{mapa:11,lado:-1})).dg.x,4,'na ponta, abre do outro lado');await em(a,3,62,10);assert.equal((await a.dg('testar',{mapa:11,lado:1})).dg.x,59);caso('abre as '+quais.length+' escolhas em qualquer mapa, com os monstros certos')}

 {// recusas: quem não é DEV, na casa, dentro, longe, e escolha que não existe
  await em(c,3,20,10);const r0=await foto();assert.equal((await c.dg('testar',{mapa:11})).erro,'sem_permissao');await poe(a,1040,11*T);const r1=await foto();assert.equal((await a.dg('testar',{mapa:11})).erro,'casa');assert.equal(await foto(),r1)
  await em(a,3,20,10);const r=await a.dg('testar',{mapa:11});await em(a,3,40,10);assert.equal((await a.dg('entrar',{teste:true,v:r.dg.v})).erro,'longe');await em(a,3,23,10);
  assert.equal((await c.dg('entrar',{teste:true,v:r.dg.v})).erro,'fechada','quem não é da party');assert.equal((await c.sync()).dg,undefined,'nem vê');for(const q of [{mapa:3},{mundo:99},{mundo:-1},{}])await assert.rejects(a.dg('testar',q),/invalid_operation/)
  assert(r0);caso('recusas')}

 {// sozinho: entra, limpa, vence, não ganha nada, sai na entrada e abre de novo
  await limpa();await em(a,3,20,10);const r=(await a.dg('testar',{mapa:11,lado:1})).dg;await em(a,3,22,9);const antes=await conta(a),e=await a.dg('entrar',{teste:true,v:r.v});assert(e.ok,JSON.stringify(e));assert.deepEqual([e.dungeon.v,e.dungeon.mapa,e.dungeon.nv,e.dungeon.teste,e.dungeon.sai],[r.v,11,60,true,3])
  assert.equal(await andar(a),21+r.v);let s=await a.sync();assert.deepEqual([s.dg.teste,s.dg.bau,s.dg.vivos,s.dg.premier],[true,true,[8,8,8,4],true]);assert.equal((await a.dg('testar',{mapa:11})).erro,'dentro')
  // golpe de verdade no último ponto de vida de um elite e do Premier: caem sem prêmio. Na dungeon sorteada, o mesmo golpe paga (controle, mais abaixo)
  for(const i of [0,75]){s=await abate(a,20000+r.v*100+i);assert.deepEqual([s.premios||[],s.recusas||[]],[[],[]],JSON.stringify(s.premios))}
  assert.equal((await a.sync()).dg.premier,false);await poe(a,1700,(21+r.v)*MUNDO+1344);assert.equal((await a.dg('bau')).erro,'vazio');
  const sai=await a.dg('sair');assert.deepEqual([sai.x,sai.y],[23*T+16,(3*64+10)*T+16]);a.x=sai.x;a.y=sai.y;s=await a.sync();assert.equal(s.dg,undefined,'vencida: a entrada some');assert.equal(await conta(a),antes,'nada mudou na ficha')
  const o=(await a.dg('testar',{mapa:11})).dg;assert(o.teste&&o.j!==r.j,'abre de novo na hora');caso('sozinho: entra, vence sem prêmio, sai na entrada e repete')}

 {// party: o membro vê a entrada, segue o líder de longe (nível 12, que na dungeon de verdade não entra), e volta com ele
  await limpa();const g=await party(a,c);await em(a,0,30,23);const r=(await a.dg('testar',{mundo:3})).dg;assert.equal(r.sai,0);await em(c,0,40,24);assert.equal((await c.sync()).dg.v,r.v,'a party vê');await em(f,0,40,24);assert.equal((await f.sync()).dg,undefined)
  await em(c,14,10,10);await em(a,0,31,23);const e=await a.dg('entrar',{teste:true,v:r.v});assert(e.ok,JSON.stringify(e));await a.jogo('sync',{class_id:a.h,x:112,y:(21+r.v)*MUNDO+112,dir:3,level:60})
  let q=await c.st();assert.deepEqual([q.lugar.t,q.lugar.teste,q.lugar.w,q.lugar.sai,q.lugar.mapa],['dungeon',true,3,0,e.dungeon.mapa]);const s=await c.jogo('seguir');assert(s.ok,JSON.stringify(s));assert.deepEqual([s.tipo,s.dungeon.v,s.dungeon.nv,s.dungeon.w,s.dungeon.teste],['dungeon',r.v,60,3,true]);assert.equal(await andar(c),21+r.v)
  await c.sync();q=await c.st();assert.equal(q.lugar.k,q.eu.k);assert.equal(q.eu.teste,true)
  // com o amigo lá dentro, abrir outra não derruba a dele
  const sa=await a.dg('sair');assert.equal(Math.floor(sa.y/MUNDO),0);await onde(a);await a.sync();const n2=(await a.dg('testar',{mapa:2})).dg;assert.notEqual(n2.v,r.v);assert.equal(await abertas(),2);assert.equal((await c.sync()).dg.v,r.v)
  // duas contas DEV na party: todos veem a última que abriu
  await dono(a,c);await c.dg('sair');await onde(c);await em(c,0,33,23);await c.sync();const n3=(await c.dg('testar',{mundo:0})).dg;assert.deepEqual([(await a.sync()).dg.v,(await c.sync()).dg.v],[n3.v,n3.v]);await dono(a)
  await sql(`delete from ${P}party_members where party_id=$1`,[g]);await sql(`delete from ${P}parties where id=$1`,[g]);caso('party: vê, segue o líder em qualquer nível, e abrir outra não tira ninguém de dentro')}

 {// a dungeon de verdade do mapa continua igual, antes, durante e depois
  await limpa();await sql(`update ${P}cat_config set valor=valor||'{"chance":100,"abertaMin":30}' where chave='dungeons'`);const [e]=await sql(`select * from ${P}dungeon_entrada(12,now())`),y=e.faixa===1?8:32;await em(f,12,e.coluna,y);await em(a,12,e.coluna,y);const v=(await f.sync()).dg;assert.equal(v.teste,undefined);assert.equal(+v.j,+e.janela)
  const r=(await a.dg('testar',{mapa:2})).dg;assert.equal((await a.sync()).dg.teste,true);assert.deepEqual((await f.sync()).dg,v,'os outros veem a sorteada');let x=await f.dg('entrar');assert(x.ok&&!x.dungeon.teste);const pago=await abate(f,20000+x.dungeon.v*100);assert.equal(pago.premios?.length,1,'a sorteada paga');assert(pago.premios[0].xp>0);assert.equal(x.dungeon.mapa,12);const d=(await bichos(x.dungeon.v)),m=(await sql(`select ${P}dungeon_mundo(12,$1) w`,[e.janela]))[0].w;assert.equal(d[75],m==null?G.mapas[12].premier:G.visita.mundos[m].premier)
  await em(a,12,r.x,y);assert((await a.dg('entrar',{teste:true,v:r.v})).ok);await a.dg('sair');await sql(`update ${P}dungeons set fecha=now() where vaga=$1`,[r.v]);await em(a,12,e.coluna,y);assert.equal(+(await a.sync()).dg.j,+e.janela,'a sorteada volta');x=await a.dg('entrar');assert(x.ok,JSON.stringify(x));await a.dg('sair');await sql(`update ${P}dungeons set fecha=now()`);await em(a,12,e.coluna,y);assert.equal((await a.dg('entrar')).erro,'ja_foi','a ida única continua')
  await sql(`update ${P}cat_config set valor=valor||$1::jsonb where chave='dungeons'`,[JSON.stringify({chance,abertaMin:G.abertaMin})]);caso('a dungeon sorteada continua igual')}

 {// rodar de novo não muda nada; a volta devolve as funções como estavam
  const L=['jogo_command','dungeon_command','dungeon_estado','dungeon_mundo','dungeon_visita','dungeon_povoar','lugar_de','seguir_lider','quest_contar','premiar','world_command'],F=async q=>JSON.stringify(await q(`select proname,md5(prosrc) m from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname=any($1) order by 1`,[L]))
  const {ULTIMOS}=require('./banco.cjs'),sem=(...f)=>ULTIMOS.filter(n=>n!=='pets-trinta'&&n!=='dungeon-raridade'&&n!=='menos-peso'&&n!=='chat'&&n!=='hunts-party'&&!f.includes(n)),z=await criar({ordem:sem('dev-dungeon')}),y=await criar({ordem:sem()}),com=await F(y.sql);await y.db.exec(arq('dev-dungeon.sql'));assert.equal(await F(y.sql),com);await y.db.exec(arq('desfazer-dev-dungeon.sql'));assert.equal(await F(y.sql),await F(z.sql));await y.db.exec(arq('desfazer-dev-dungeon.sql'));await y.db.exec(arq('dev-dungeon.sql'));assert.equal(await F(y.sql),com)
  assert.equal((await y.sql(`select count(*)::int n from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname like 'dungeon%' and (has_function_privilege('authenticated',p.oid,'execute') or has_function_privilege('anon',p.oid,'execute'))`))[0].n,0);caso('rodar de novo e a volta')}
 console.log('Dungeon de teste OK');process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
