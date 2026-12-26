// sem-host.sql, só o servidor: a party não acaba quando o líder sai, e com ele fora do jogo quem ficou convida e remove.
// node servidor/teste/party-lider.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{const b=await criar({url:process.env.RP_PG_URL}),U=[];for(let k=0;k<4;k++){const u=await b.usuario();u.nick='Jogador '+(k+1);await u.jogo('join',{class_id:'glad',nick:u.nick});await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:150});U.push(u)}
 const [A,B,C,D]=U,pt=(u,op,x={})=>u.rpc('rp_pixel_party',{op,payload:x}),vivo=(...l)=>b.sql(`update ${P}players set updated_at=now() where user_id=any($1)`,[l.map(u=>u.id)]),fora=u=>b.sql(`update ${P}players set updated_at=now()-interval '1 minute' where user_id=$1`,[u.id])
 const chama=async(q,u)=>{await vivo(...U);await pt(q,'invite',{target:u.id});return pt(u,'accept')}
 const r=await chama(A,B),id=r.party_id
 // O líder sai: a party é a mesma, e quem ficou assume. Um convite dele em aberto continua valendo.
 await vivo(...U);await pt(A,'invite',{target:C.id});await pt(A,'leave');let s=await pt(B,'status');assert.equal(s.party_id,id);assert.equal(s.leader,B.id);assert.deepEqual(s.members.map(m=>m.id),[B.id]);assert.equal((await pt(A,'status')).party_id,null)
 s=await pt(C,'accept');assert.equal(s.party_id,id);assert.deepEqual(s.members.map(m=>m.id),[B.id,C.id]);s=await chama(B,D);assert.equal(s.members.length,3)
 // Quem está fora do jogo não assume, mesmo tendo entrado antes: a vez é de quem está jogando.
 await vivo(...U);await fora(C);await pt(B,'leave');s=await pt(D,'status');assert.equal(s.leader,D.id)
 // Líder fora do jogo: antes de 10 s só ele manda; depois, quem ficou convida e assume.
 await b.sql(`update ${P}parties set leader_id=$1`,[C.id]);await vivo(...U);await assert.rejects(pt(D,'invite',{target:A.id}),/leader_only/);await fora(C);await pt(D,'invite',{target:A.id});assert.equal((await pt(D,'status')).leader,D.id);await pt(A,'accept')
 await pt(D,'kick',{target:C.id});s=await pt(D,'status');assert.deepEqual(s.members.map(m=>m.id).sort(),[A.id,D.id].sort())
 // O último a sair apaga a party.
 await pt(D,'leave');await pt(A,'leave');assert.equal((await b.sql(`select count(*)::int n from ${P}parties`))[0].n,0)
 // Fechou o jogo e voltou para a cidade: não puxa a party.
 const lugar=async()=>(await b.sql(`select ${P}lugar_de($1,clock_timestamp()) l`,[A.id]))[0].l;await A.jogo('join',{class_id:'glad',nick:A.nick});await vivo(A);assert.equal((await lugar()).caiu,true);await b.sql(`update ${P}players set entrou_em=now()-interval '1 minute' where user_id=$1`,[A.id]);assert.equal((await lugar()).caiu,false)
 // O jogo antigo, sem o aviso, e o aviso errado valem 0.
 for(const [v,e] of [[undefined,0],[2,2],[1,1],[9,0],['x',0]]){await b.sql(`update ${P}players set updated_at=now()-interval '1 second' where user_id=$1`,[A.id]);await A.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:150,...(v===undefined?{}:{fraco:v})});assert.equal((await b.sql(`select fraco f from ${P}players where user_id=$1`,[A.id]))[0].f,e)}
 // Ida e volta do script
 const f=async()=>JSON.stringify(await b.sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)) d from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f' order by 1`)),com=await f();await b.db.exec(arq('sem-host.sql'));assert.equal(await f(),com)
 await b.db.exec(arq('desfazer-sem-host.sql'));await b.db.exec(arq('desfazer-sem-host.sql'));assert.notEqual(await f(),com);await chama(A,B);await pt(A,'leave');assert.equal((await pt(B,'status')).party_id,null,'o defeito existia');await b.db.exec(arq('sem-host.sql'));assert.equal(await f(),com)
 console.log('Party sem dono: ok');process.exit()})().catch(e=>{console.log('FALHOU',e.stack);process.exit(1)})
