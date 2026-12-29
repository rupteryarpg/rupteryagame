// chat.sql, só o servidor: quem fala é sempre o herói do servidor, a party só é lida e escrita por quem está nela, limites, silenciar, texto limpo,
// fila de quem fala ao mesmo tempo, limpeza e ida e volta do script.  node servidor/teste/chat.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar}=require('./banco.cjs'),P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{const b=await criar({url:process.env.RP_PG_URL}),U=[]
 for(const [k,h] of ['glad','monk','arch','mage'].entries()){const u=await b.usuario();u.h=h;u.nick='Jogador '+'ABCD'[k];await u.jogo('join',{class_id:h,nick:u.nick});await u.jogo('sync',{class_id:h,x:1040,y:784,dir:3,vida:150});U.push(u)}
 const [A,B,C,D]=U,chat=(u,op,x={})=>u.rpc('rp_chat',{op,payload:x}),descansa=()=>b.sql(`update ${P}chat_falas set em=em-interval '30 seconds'`).then(()=>b.sql(`update ${P}chat_contas set pedidos=0`))
 const diz=async(u,aba,texto,x={})=>{await descansa();return chat(u,'falar',{aba,texto,...x})},ve=async(u,ch=0)=>{const r=(await chat(u,'ler',{ch})).ch;return r===1?[]:r.m},textos=async(u,ch)=>(await ve(u,ch)).map(f=>f[7])
 const carona=async(u,ch)=>(await u.jogo('sync',{class_id:u.h,x:1040,y:784,dir:3,vida:150,...(ch===undefined?{}:{ch})})).ch
 // 1. Todos: chega a todo mundo, com nome, classe e nível do servidor, ainda que o pedido diga outra coisa.
 assert.deepEqual((await chat(A,'ler')).ch,{u:1,m:[],eu:(await b.sql(`select autor::int a from ${P}chat_contas where user_id=$1`,[A.id]))[0].a,mudos:[]})
 let r=await diz(A,'todos','Oi, alguém no Bosque?',{nick:'Jogador B',autor:999,user_id:B.id,classe:'monk',nivel:200,party:'x',em:'2020-01-01'});assert.equal(r.ok,true)
 let [f]=await ve(C);assert.deepEqual([f[1],f[3],f[4],f[5],f[7]],[0,'Jogador A','glad',1,'Oi, alguém no Bosque?']);assert(Math.abs(f[6]-Date.now()/1000)<60);assert.equal(f[2],r.eu);assert.equal(f.length,8)
 assert(!JSON.stringify(await chat(C,'ler')).match(/[0-9a-f]{8}-[0-9a-f]{4}/),'nenhum id de conta sai')
 // Quem não entrou no mundo não fala; sem login nada funciona.
 const fora=await b.usuario();assert.equal((await chat(fora,'falar',{aba:'todos',texto:'oi'})).erro,'fora_do_mundo')
 await assert.rejects(b.db.transaction(async t=>{await t.exec('set local role anon');await t.query("select public.rp_chat('ler','{}')")}),/permission denied/)
 await assert.rejects(b.db.transaction(async t=>{await t.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:C.id,role:'authenticated'})]);await t.exec('set local role authenticated');await t.query(`select * from ${P}chat_falas`)}),/permission denied/)
 // 2. Carona no pedido do jogo: nada novo é 1; fala nova vem uma vez; sem `ch` nada muda.
 let ate=(await carona(B,0)).u;assert.equal(await carona(B,ate),1);assert.equal(await carona(B),undefined);await diz(C,'todos','Bora');let c=await carona(B,ate);assert.deepEqual(c.m.map(f=>f[7]),['Bora']);assert.equal(c.mudos,undefined);assert.equal(await carona(B,c.u),1)
 for(const ch of ['1; drop table x',-5,null,{},1e300])await carona(B,ch) // `ch` torto não derruba o jogo
 // 3. Party: A e B dentro, C fora.
 assert.equal((await diz(C,'party','me ouvem?')).erro,'sem_party')
 const party=async(...l)=>{const [g]=await b.sql(`insert into ${P}parties(leader_id) values($1) returning id`,[l[0].id]);for(const u of l)await b.sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,u.id]);return g.id}
 const um=await party(A,B),dois=await party(D);await diz(A,'party','segredo da party');assert((await textos(B)).includes('segredo da party'));
 for(const u of [C,D]){assert(!(await textos(u)).includes('segredo da party'));assert(!JSON.stringify(await carona(u,1)).includes('segredo'));assert(!JSON.stringify(await chat(u,'ler',{ch:1,party:um,aba:'party'})).includes('segredo'))}
 assert.equal((await chat(D,'falar',{aba:'party',texto:'invadindo',party:um,party_id:um})).ok,true);assert(!(await textos(A)).includes('invadindo'),'o código da party no pedido não vale')
 // Entrou depois: não vê o que já foi dito. Saiu: para de ver e de falar na hora.
 await b.sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[um,C.id]);assert(!(await textos(C)).includes('segredo da party'));await diz(B,'party','bem-vindo');assert((await textos(C)).includes('bem-vindo'))
 ate=(await chat(C,'ler')).ch.u;await b.sql(`delete from ${P}party_members where user_id=$1`,[C.id]);await diz(A,'party','sem ele');assert(!(await textos(C)).some(t=>/bem-vindo|sem ele/.test(t)));assert.deepEqual((await carona(C,ate)).m,[]);assert.equal((await diz(C,'party','ainda aqui')).erro,'sem_party')
 // 4. Limites: uma por segundo, cinco em 10 s, sem repetir, 160 letras, 40 pedidos em 10 s.
 await descansa();assert.equal((await chat(A,'falar',{aba:'todos',texto:'um'})).ok,true);assert.deepEqual(await chat(A,'falar',{aba:'todos',texto:'dois'}),{erro:'devagar',espera:1})
 const passa=s=>b.sql(`update ${P}chat_falas set em=em-make_interval(secs=>$2) where user_id=$1`,[A.id,s]);await passa(1.1);assert.equal((await chat(A,'falar',{aba:'todos',texto:'UM '})).erro,'repetida');assert.equal((await chat(A,'falar',{aba:'party',texto:'um'})).ok,true,'na outra aba pode')
 for(const t of ['a','b','c']){await passa(1.1);assert.equal((await chat(A,'falar',{aba:'todos',texto:t})).ok,true)}await passa(1.1);r=await chat(A,'falar',{aba:'todos',texto:'d'});assert.equal(r.erro,'devagar');assert(r.espera>=1&&r.espera<=10)
 assert.equal((await diz(A,'todos','x'.repeat(500))).ok,true);assert.equal((await textos(B)).at(-1).length,160)
 await b.sql(`update ${P}chat_contas set pedidos=0,inicio=clock_timestamp()`);let barrados=0;for(let k=0;k<45;k++)if((await chat(D,'ler',{ch:1})).erro==='devagar')barrados++;assert.equal(barrados,5)
 assert.equal((await chat(B,'falar',{aba:'todos',texto:'x'.repeat(9000)})).erro,'invalido');for(const x of [{aba:'gm',texto:'oi'},{texto:'oi'}])assert.equal((await diz(B,'todos','oi',x.aba?x:{aba:null})).erro,'invalido');assert.equal((await chat(B,'apagar')).erro,'invalido')
 // 5. Texto: HTML e SQL são só texto; o que não se vê e o que bagunça a linha sai.
 const T=async t=>(await b.sql(`select ${P}chat_limpo($1) t`,[t]))[0].t
 for(const t of ['<img src=x onerror=alert(1)>',"'); drop table x; --",'https://exemplo.com/a?b=1&c=2','Привет, 你好 👋🏽','👨‍👩‍👧 família','ação ñ ü'])assert.equal(await T(t),t)
 assert.equal(await T('  a \n\t b\u00a0\u3000c  '),'a b c');assert.equal(await T('\u202Eoãsrevni\u2066 x\u200b\ufeff'),'oãsrevni x');for(const t of ['','   ','\u200d\u200d','\u3164\u2800','\u200b\u202e',null])assert.equal(await T(t),'')
 assert.equal(await T('Z'+'\u0300\u0301\u0302\u0303'.repeat(20)+'!'),('Z\u0300\u0301!').normalize('NFC')+'');assert.equal((await diz(B,'todos',' \u200b ')).erro,'vazio')
 r=await diz(B,'todos','<b>negrito</b><script>x</script>');assert.equal((await textos(A)).at(-1),'<b>negrito</b><script>x</script>')
 // 6. Silenciar: some para quem pediu, vale para a conta inteira, fica guardado, e dá para voltar a ouvir.
 const autor=async u=>(await b.sql(`select autor::int a from ${P}chat_contas where user_id=$1`,[u.id]))[0].a
 r=await chat(C,'silenciar',{autor:await autor(B)});assert.deepEqual(r.ch.mudos,[[await autor(B),'Jogador B']]);assert(!r.ch.m.some(f=>f[3]==='Jogador B'));ate=r.ch.u
 await b.sql(`update ${P}players set nick='Outro Nome' where user_id=$1`,[B.id]);await diz(B,'todos','agora com outro nome');assert.deepEqual((await carona(C,ate)).m,[]);assert((await textos(A)).includes('agora com outro nome'),'os outros continuam vendo')
 r=await chat(C,'ouvir',{autor:await autor(B)});assert.deepEqual(r.ch.mudos,[]);assert(r.ch.m.some(f=>f[7]==='agora com outro nome'))
 for(const a of [await autor(C),123456,'1 or 1=1',null])assert.equal((await chat(C,'silenciar',{autor:a})).erro,'invalido')
 // Quem só falou na party dos outros não pode ser descoberto pelo número.
 await b.sql(`delete from ${P}chat_falas where user_id=$1 and party is null`,[D.id]);assert.deepEqual((await chat(C,'silenciar',{autor:await autor(D)})).ch.mudos,[])
 // 7. O dono cala uma conta e desliga o chat sem publicar nada.
 await b.sql(`update ${P}chat_contas set calado_ate=now()+interval '1 hour' where user_id=$1`,[B.id]);r=await diz(B,'todos','oi?');assert.equal(r.erro,'calado');await b.sql(`update ${P}chat_contas set calado_ate=null`)
 await b.sql(`update ${P}cat_config set valor=valor||'{"ligado":false}' where chave='chat'`);assert.equal((await diz(A,'todos','oi?')).erro,'desligado');assert.deepEqual((await chat(A,'ler')).ch,{desligado:true});await b.sql(`update ${P}cat_config set valor=valor||'{"ligado":true}' where chave='chat'`)
 // 8. Quem entra vê as últimas 30 de 24 h; com 7 dias, apaga.
 for(let k=0;k<40;k++)await b.sql(`insert into ${P}chat_falas(user_id,autor,nick,texto) values($1,1,'X',$2)`,[A.id,'n'+k]);assert.equal((await ve(D)).filter(f=>!f[1]).length,30);assert.equal((await textos(D)).at(-1),'n39')
 await b.sql(`update ${P}chat_falas set em=now()-interval '25 hours' where texto<>'n39'`);assert.deepEqual(await textos(D),['n39']);await b.sql(`update ${P}chat_falas set em=now()-interval '8 days' where texto like 'n1%'`);const antes=(await b.sql(`select count(*)::int n from ${P}chat_falas`))[0].n;assert.equal((await b.sql(`select ${P}chat_apagar_velhas() n`))[0].n,11);assert.equal((await b.sql(`select count(*)::int n from ${P}chat_falas`))[0].n,antes-11)
 // Conta apagada: as falas dela vão junto.
 await b.sql(`delete from ${P}party_members`);await b.sql(`delete from ${P}parties`);await b.sql('delete from auth.users where id=$1',[A.id]).catch(()=>{});if(!(await b.sql('select 1 from auth.users where id=$1',[A.id])).length)assert.equal((await b.sql(`select count(*)::int n from ${P}chat_falas where user_id=$1`,[A.id]))[0].n,0)
 // Todos falando ao mesmo tempo (só com um PostgreSQL de verdade, RP_PG_URL): quem lê "depois da última" não perde nenhuma.
 if(b.db.varias){
  const G=[];for(let k=0;k<24;k++){const u=await b.usuario();await b.sql(`insert into ${P}players(user_id,nick,class_id,level,x,y,updated_at) select $1,$2,class_id,level,x,y,now() from ${P}players where user_id=$3`,[u.id,'Coro '+k,C.id]);G.push(u)}
  let ch=(await chat(C,'ler')).ch.u,fim=false;const li=[],leitor=(async()=>{while(!fim||li.length<240&&Date.now()<limite){await b.sql(`update ${P}chat_contas set pedidos=0 where user_id=$1`,[C.id]);const r=(await chat(C,'ler',{ch})).ch;if(r!==1){ch=r.u;li.push(...r.m)}}})(),limite=Date.now()+15000
  for(let v=0;v<10;v++){await Promise.all(G.map((u,k)=>chat(u,'falar',{aba:'todos',texto:'v'+v+' k'+k}).then(r=>assert.equal(r.ok,true,JSON.stringify(r)))));await b.sql(`update ${P}chat_falas set em=em-interval '11 seconds'`)}
  fim=true;await leitor;assert.equal(new Set(li.map(f=>f[7])).size,240,'chegaram '+li.length);assert.equal(li.length,240);console.log('240 falas simultâneas, nenhuma perdida')
 }
 // 9. Ida e volta do script: rodar de novo não muda nada; a volta deixa rp_jogo como era e o jogo segue.
 const jogo=async()=>(await b.sql(`select md5(pg_get_functiondef('public.rp_jogo(text,jsonb)'::regprocedure)) m`))[0].m,com=await jogo(),n=(await b.sql(`select count(*)::int n from ${P}chat_falas`))[0].n
 await b.db.exec(arq('chat.sql'));assert.equal(await jogo(),com);assert.equal((await b.sql(`select count(*)::int n from ${P}chat_falas`))[0].n,n)
 await b.db.exec(arq('desfazer-chat.sql'));await b.db.exec(arq('desfazer-chat.sql'));const sem=await jogo();assert.notEqual(sem,com);assert.equal((await b.sql(`select to_regclass('${P}chat_falas') t,to_regprocedure('public.rp_chat(text,jsonb)') f`))[0].t,null);assert.equal(await carona(C,0),undefined)
 console.log('rp_jogo sem o chat:',sem);await b.db.exec(arq('chat.sql'));assert.equal(await jogo(),com);assert.equal((await diz(C,'todos','de volta')).ok,true)
 console.log('Chat no servidor: ok');process.exit()})().catch(e=>{console.log('FALHOU',String(e.stack).slice(0,1500));process.exit(1)})
