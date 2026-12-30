// Recompra VIP com o jogo fechado (servidor/recompra-offline.sql): com a opção ligada e o VIP valendo, a caçada offline compra a poção que o herói vem bebendo, com o
// ouro da conta mais o que ganha, e só para na volta, na estamina ou no fim do ouro. Com o jogo aberto, completa 100 quando sobram 10.  node servidor/teste/recompra-offline.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs')
const P='rp_pixel_private.',J=JSON.stringify,H=3600,ler=f=>fs.readFileSync(path.join(__dirname,'..',f+'.sql'),'utf8'),caso=t=>console.log('ok · '+t),perto=(a,q,t,m)=>assert(Math.abs(a-q)<=t,(m||'')+': '+a+' e '+q)
const VG='pocao-de-vida-grande',MG='pocao-de-mana-grande',M='pocao-de-mana',PRECO={[VG]:80,[MG]:100,[M]:20}
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL,trancar:true}),{sql}=b,um=async(q,v)=>(await sql(q,v))[0]
 await b.db.exec(ler('recompra-vip'));await b.db.exec(ler('recompra-offline'))
 const k60=(await um(`select c.id from ${P}cat_criaturas c join ${P}olimpo_spawns s on s.kind=c.id where s.hy/64 between 1 and 20 and s.i<20000 order by abs(c.nivel-60),c.id limit 1`)).id,area=(await um(`select s.hy/64 a from ${P}olimpo_spawns s where s.kind=$1 and s.i<20000 limit 1`,[k60])).a
 let conta=0
 async function entra(h,ficha,liga,vip=30){const u=await b.usuario();u.nick='Fora '+(++conta);u.h=h;await u.jogo('join',{class_id:h,nick:u.nick})
  u.poe=o=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,u.h,J(o)])
  u.ve=async()=>(await um(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,u.h])).c;u.tem=async id=>(await u.ve()).bag.filter(x=>x===id).length
  if(vip)await sql(`select ${P}vip_dar($1,$2,'teste')`,[u.id,vip]);await u.poe({level:60,equipment:{},pots:0,bag:[],gold:0,...ficha});if(liga)assert.deepEqual(await u.jogo('offline',{acao:'repoe',class_id:h,tipos:liga}),{ok:true});return u}
 // Fora `seg` segundos, medido em meia hora com `n` monstros e as poções `p`.
 const relogio=async(u,seg)=>{await sql(`update ${P}combate set quando=quando-make_interval(secs=>$2::float8),estado=jsonb_set(estado,'{off,em}',to_jsonb((estado->'off'->>'em')::numeric-$2::numeric)) where user_id=$1`,[u.id,seg])
  await sql(`update ${P}offline set em=em-make_interval(secs=>$2::float8) where user_id=$1`,[u.id,seg]);await sql(`update ${P}vip set desde=desde-make_interval(secs=>$2::float8),ate=ate-make_interval(secs=>$2::float8) where user_id=$1`,[u.id,seg])}
 const caca=(u,n,p)=>sql(`update ${P}combate set quando=now(),estado=estado||jsonb_build_object('off',jsonb_build_object('a',$2::int,'em',extract(epoch from now()),'s',1800,'n',$3::jsonb,'p',$4::jsonb)) where user_id=$1`,[u.id,area,J({[k60]:n}),J(p)])
 const ultimo=async u=>(await um(`select ultimo v from ${P}offline where user_id=$1`,[u.id])).v,soma=o=>Object.values(o||{}).reduce((a,x)=>a+x,0)
 const custo=o=>Object.entries(o.comprou||{}).reduce((s,[id,n])=>s+(id==='pots'?Math.floor(n/5)*22+n%5*5:n*PRECO[id]),0)
 // Volta e confere o que vale sempre: ouro certo, nunca negativo, cobrado uma vez, e poção comprada = bebida − a que tinha + a que voltou.
 async function fora(u,seg,{exato=true}={}){const a=await u.ve();await relogio(u,seg);assert(!(await u.jogo('join',{class_id:u.h,nick:u.nick})).erro);const o=await ultimo(u),d=await u.ve();if(!o.cacou)return o
  assert.equal(d.gold,a.gold+o.ouro+o.espolio+o.vendeu[1]-o.gastou,'o ouro bate');assert(d.gold>=0);if(exato)assert.equal(o.gastou,custo(o),'preço do Alquimista');else assert(o.gastou<=custo(o))
  for(const id of [VG,MG,M,'pots']){const tinha=id==='pots'?a.pots:a.bag.filter(x=>x===id).length,ficou=id==='pots'?d.pots:d.bag.filter(x=>x===id).length;assert.equal(ficou,tinha+(o.comprou[id]||0)-(o.pocoes[id]||0),id);if(o.comprou[id])assert(ficou<100,'volta com menos de um lote')}
  const g=d.gold;await u.jogo('join',{class_id:u.h,nick:u.nick});assert.equal((await u.ve()).gold,g,'cobrado uma vez');return o}

 {// ---------- 12 horas ----------
  const u=await entra('mage',{gold:500000,bag:Array(30).fill(MG)},['vida','mana']);await caca(u,300,{[MG]:80,[VG]:10});let o=await fora(u,20*H);assert.equal(o.fim,'estamina');perto(o.cacou,12*H,5);perto(o.pocoes[MG],960,2,'80 por meia hora, a metade do ritmo, em 12 horas');perto(o.pocoes[VG],120,2);assert(o.comprou[MG]>=930&&o.comprou[VG]>=120)
  const l=await um(`select valor,antes,depois,detalhe d from ${P}livro_razao where user_id=$1 and tipo='offline'`,[u.id]);assert.equal(l.valor,l.depois-l.antes);assert.equal(l.d.gastou,o.gastou);assert.deepEqual(l.d.comprou,o.comprou);caso('12 horas com ouro sobrando: caça tudo, '+soma(o.comprou)+' poções por '+o.gastou+' de ouro')
  const w=await entra('mage',{gold:0,bag:[]},['vida','mana']);await caca(w,300,{[MG]:80});o=await fora(w,20*H);assert.equal(o.fim,'estamina');perto(o.cacou,12*H,5);caso('sem nenhuma poção e sem ouro guardado, o que a caçada rende paga')
  const z=await entra('mage',{gold:20000,bag:Array(40).fill(MG)},['mana']);await caca(z,20,{[MG]:80});o=await fora(z,20*H,{exato:false});assert.equal(o.fim,'ouro');assert(o.cacou>2*H&&o.cacou<8*H,'parou no meio: '+o.cacou/H);const s=await z.ve();assert(s.gold>=0&&s.gold<4000,'sobrou quase nada: '+s.gold);assert.equal(await z.tem(MG),0);caso('ouro acabando no meio: para em '+(o.cacou/H).toFixed(1)+' h com '+s.gold+' de ouro, e a conta diz por quê')
  const y=await entra('mage',{gold:0,bag:[]},['mana']);await caca(y,1,{[MG]:80});o=await fora(y,5*H);assert.deepEqual([o.fim,o.cacou],['ouro',0]);assert.equal((await y.ve()).gold,0)}

 {// ---------- quando não compra ----------
  const p={[MG]:20,[VG]:20},bag=[...Array(40).fill(MG),...Array(60).fill(VG)],para=async(m,u,h)=>{const g=(await u.ve()).gold;await caca(u,200,p);const o=await fora(u,5*H);assert.equal(o.fim,'pocao',m);perto(o.cacou,h*H,5,m);assert.deepEqual([o.comprou,o.gastou],[{},0],m);assert((await u.ve()).gold>=g);return o}
  await para('nunca ligou',await entra('mage',{gold:9e5,bag}),2);await para('desligou',await entra('mage',{gold:9e5,bag},[]),2);await para('sem VIP',await entra('mage',{gold:9e5,bag},['vida','mana'],0),2)
  let u=await entra('mage',{gold:9e5,bag},['vida','mana']);await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{vip}',(valor->'vip')-'recompra') where chave='loja'`);await para('vantagem desligada na Loja',u,2);await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{vip}',(valor->'vip')||'["recompra"]') where chave='loja'`)
  u=await entra('mage',{gold:9e5,bag},['vida']);await caca(u,200,p);let o=await fora(u,5*H);assert.equal(o.fim,'pocao');perto(o.cacou,2*H,5,'só vida ligada: a mana dá para duas horas');assert.equal(o.comprou[MG],undefined)
  u=await entra('mage',{gold:9e5,bag},['mana']);await caca(u,200,p);o=await fora(u,5*H);assert.equal(o.fim,'pocao');perto(o.cacou,3*H,5,'só mana ligada: a vida dá para três');assert(o.comprou[MG]>0);assert.equal(o.comprou[VG],undefined)
  u=await entra('mage',{gold:9e5,bag},['mana']);await caca(u,200,{[MG]:20});o=await fora(u,5*H);assert.equal(o.fim,'volta');perto(o.cacou,5*H,5)
  caso('desligada, sem VIP e tipo por tipo: vale a mochila, como antes')
  // O VIP vence com ele fora: compra até ali; o que ainda houver na mochila ele bebe.
  u=await entra('mage',{gold:9e5,bag},['vida','mana'],2.5/24);await caca(u,200,p);o=await fora(u,9*H);assert.equal(o.fim,'pocao');perto(o.cacou,2.5*H,5,'a mana só com o VIP');assert(o.comprou[MG]>0);assert.equal(await u.tem(MG),0);assert.equal(o.comprou[VG],undefined)
  u=await entra('mage',{gold:9e5,bag},['vida','mana'],1/24);await caca(u,200,p);o=await fora(u,9*H);perto(o.cacou,2*H,5);assert.deepEqual(o.comprou,{});caso('o VIP que vence no meio para de comprar naquela hora')}

 {// ---------- a pequena, a mochila e dois aparelhos ----------
  let u=await entra('glad',{gold:50000,pots:12},['vida']);await caca(u,200,{pots:15});let o=await fora(u,4*H);assert.equal(o.fim,'volta');perto(o.pocoes.pots,60,2);assert.equal(o.comprou.pots,100);assert.equal(o.gastou,440)
  const vagas=+(await um(`select ficha->>'espacos' v from ${P}combate where user_id=$1`,[u.id])).v,capa=(await um(`select id from ${P}cat_itens where slot='cloak' or slot='helmet' or slot='head' order by raridade,nivel limit 1`))?.id||(await um(`select id from ${P}cat_itens where slot is not null and slot<>'bag' and raridade=0 limit 1`)).id
  u=await entra('mage',{gold:50000,bag:Array(vagas).fill(capa)},['mana']);await caca(u,200,{[M]:15});o=await fora(u,4*H);assert.equal(o.fim,'volta');assert.equal(o.comprou[M],o.pocoes[M],'mochila cheia: compra só o que bebe');assert.equal((await u.ve()).bag.filter(x=>x===capa).length,vagas)
  u=await entra('mage',{gold:50000,bag:[...Array(vagas-1).fill(capa),...Array(5).fill(M)]},['mana']);await caca(u,200,{[M]:15});o=await fora(u,4*H);assert.equal(o.comprou[M],100);assert(await u.tem(M)>0,'o resto do lote volta no espaço da pilha que acabou')
  u=await entra('mage',{gold:300000,bag:[]},['mana']);await caca(u,200,{[MG]:80});await relogio(u,6*H);const r=await Promise.allSettled(Array.from({length:6},()=>u.rpc('rp_jogo',{op:'join',payload:{lease:crypto.randomUUID(),class_id:'mage',nick:u.nick}})));assert(r.some(x=>x.status==='fulfilled'));o=await ultimo(u);assert.equal((await u.ve()).gold,300000+o.ouro+o.espolio+o.vendeu[1]-custo(o));caso('poção pequena, mochila cheia e seis entradas ao mesmo tempo: uma cobrança só')}

 {// ---------- sorteio de casos: o que vale sempre vale em todos ----------
  const R=n=>Math.floor(Math.random()*n),fins={};for(let k=0;k<60;k++){const liga=['vida','mana'].filter(()=>Math.random()<.75),u=await entra(['mage','glad'][k%2],{gold:R(4)?R(60000):0,pots:R(60),bag:[...Array(R(90)).fill(MG),...Array(R(50)).fill(M),...Array(R(90)).fill(VG)]},liga,R(5)?30:R(8)/24+.01);await caca(u,5+R(300),{[[MG,M][R(2)]]:1+R(200),[[VG,'pots'][R(2)]]:1+R(60)});const o=await fora(u,(1+R(20))*H,{exato:false});fins[o.fim]=(fins[o.fim]||0)+1}
  assert(fins.ouro&&fins.pocao&&fins.estamina+(fins.volta||0),J(fins));caso('60 noites sorteadas, com o ouro e as poções sempre batendo '+J(fins))}

 {// ---------- a opção e a tela ----------
  const u=await entra('glad',{gold:1e5}),e=()=>u.jogo('offline',{acao:'estado',class_id:'glad'});let r=await e();assert.deepEqual([r.heroi,r.repoe],['glad',null],'nunca escolheu');for(const tipos of [null,'vida',['tudo'],[1],['vida','mana','vida']])assert.equal((await u.jogo('offline',{acao:'repoe',class_id:'glad',tipos})).erro,'mudou')
  await u.jogo('offline',{acao:'repoe',class_id:'glad',tipos:['mana']});assert.deepEqual((await e()).repoe,['mana']);await sql(`update ${P}offline set vende='{"glad":["comum"]}' where user_id=$1`,[u.id]);await caca(u,200,{[MG]:30,[VG]:10});r=await e();assert.equal(r.pronto.pocoes.mana.custo,3000);assert.equal(r.pronto.pocoes.vida.custo,undefined);assert.deepEqual(r.vende,['comum'])
  u.h='mage';await u.jogo('join',{class_id:'mage',nick:u.nick});assert.equal((await u.jogo('offline',{acao:'estado',class_id:'mage'})).repoe,null,'cada herói com a sua');u.h='glad';await u.jogo('join',{class_id:'glad',nick:u.nick});await u.jogo('offline',{acao:'repoe',class_id:'glad',tipos:[]});assert.deepEqual((await e()).repoe,[]);caso('cada herói guarda a sua escolha, e a tela sabe quanto gasta por hora')}

 {// ---------- com o jogo aberto ----------
  const u=await entra('glad',{gold:50000,bag:Array(11).fill(MG)}),compra=(item=MG)=>u.jogo('repor_vip',{class_id:'glad',item}),onde=()=>sql(`update ${P}players set x=1040,y=2500 where user_id=$1`,[u.id]);await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:300});await onde()
  assert.equal((await compra()).erro,'estoque_suficiente');await u.poe({bag:Array(10).fill(MG)});let r=await Promise.all([compra(),compra(),compra()]);assert.deepEqual(r.map(x=>x.erro||x.detalhe.quantas).sort(),[90,'estoque_suficiente','estoque_suficiente']);assert.equal(await u.tem(MG),100);assert.equal((await u.ve()).gold,41000)
  const vagas=+(await um(`select ficha->>'espacos' v from ${P}combate where user_id=$1`,[u.id])).v;await u.poe({bag:[...Array(vagas-1).fill('botas-de-trilha'),MG]});assert.equal((await compra()).detalhe.quantas,99,'mochila cheia, mas a pilha ainda está lá');await u.poe({gold:250,bag:[MG]});assert.deepEqual((await compra()).detalhe,{item:MG,custo:200,quantas:2});assert.equal((await compra()).erro,'sem_ouro');assert.equal((await u.ve()).gold,50)
  await u.poe({gold:57,pots:3});assert.deepEqual((await compra('pocoes')).detalhe,{quantas:12,custo:54});await u.poe({gold:50000,pots:4});assert.deepEqual((await compra('pocoes')).detalhe,{quantas:96,custo:423});assert.equal((await u.ve()).pots,100);await u.poe({gold:4,pots:0});assert.equal((await compra('pocoes')).erro,'sem_ouro');assert.equal((await u.ve()).gold,4);caso('com o jogo aberto, completa 100 quando sobram 10, e com pouco ouro compra o que dá')}

 for(const papel of ['anon','authenticated'])for(const {f} of await sql(`select oid::regprocedure::text f from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname like 'offline%'`))assert.equal((await um(`select has_function_privilege($1,$2,'execute') v`,[papel,f])).v,false,f)
 const defs=async()=>J(await sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)) m from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f' order by 1`)),com=await defs();await b.db.exec(ler('recompra-offline'));assert.equal(await defs(),com)
 for(let k=0;k<2;k++)await b.db.exec(ler('desfazer-recompra-offline'));const sem=await defs(),u=await entra('mage',{gold:9e5,bag:Array(40).fill(MG)});await caca(u,200,{[MG]:20});await relogio(u,5*H);await u.jogo('join',{class_id:'mage',nick:u.nick});assert.equal((await ultimo(u)).fim,'pocao');await b.db.exec(ler('recompra-offline'));assert.equal(await defs(),com);await b.db.exec(ler('desfazer-recompra-offline'));assert.equal(await defs(),sem);caso('rodar de novo e voltar, palavra por palavra')
 await b.fechar()
})().catch(e=>{console.error(String(e.stack||e).slice(0,1800),e.where||'');process.exit(1)})
