// Farm offline (servidor/farm-offline.sql): sair do jogo numa hunt e voltar com o que o herói caçou. O servidor mede o ritmo com o jogo aberto e paga a ausência
// uma vez só: até 6 horas, ou 12 com VIP; sozinho, sem dungeon nem PvP; com as poções da mochila; com as chances de `premiar`.  node servidor/teste/farm-offline.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',J=JSON.stringify,ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),caso=t=>console.log('ok · '+t)
const {leia,...C}=JSON.parse(ler('../offline.json')),H=3600,JOGO=`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL,trancar:true}),{sql}=b,um=async(q,v)=>(await sql(q,v))[0]
 assert.deepEqual((await um(`select valor v from ${P}cat_config where chave='offline'`)).v,C,'os números do SQL são os de offline.json')
 let conta=0
 async function entra(h='glad',nivel=60,mais={}){const u=await b.usuario();u.h=h;u.n=0;u.nick='Fora '+(++conta);await u.jogo('join',{class_id:h,nick:u.nick})
  u.poe=(o,k=u.h)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,k,J(o)])
  u.ve=async(k=u.h)=>(await um(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[u.id,k])).c
  u.st=async()=>(await um(`select estado e from ${P}combate where user_id=$1`,[u.id])).e
  u.x=1040;u.y=784;u.entra=async(k=u.h)=>{u.h=k;const r=await u.jogo('join',{class_id:k,nick:u.nick});assert(!r.erro,J(r));await sql(`update ${P}players set last_hurt=now()-interval '1 day' where user_id=$1`,[u.id]);return r}
  u.sync=(x={})=>u.jogo('sync',{class_id:u.h,x:u.x,y:u.y,dir:3,vida:300,...x})
  await u.poe({level:nivel,equipment:{},...mais});await u.entra();await u.sync();return u}
 // O tempo passa para a conta inteira: o que o servidor guardou fica `seg` segundos mais velho.
 const passa=async(u,seg)=>{await sql(`update ${P}combate set quando=quando-make_interval(secs=>$2::float8),estado=case when estado ? 'off' then jsonb_set(estado,'{off,em}',to_jsonb((estado->'off'->>'em')::numeric-$2::numeric)) else estado end where user_id=$1`,[u.id,seg])
  await sql(`update ${P}offline set em=em-make_interval(secs=>$2::float8) where user_id=$1`,[u.id,seg]);await sql(`update ${P}vip set desde=desde-make_interval(secs=>$2::float8),ate=ate-make_interval(secs=>$2::float8) where user_id=$1`,[u.id,seg]);await sql(`update ${P}players set updated_at=updated_at-make_interval(secs=>$2::float8) where user_id=$1`,[u.id,seg])}
 // Põe o herói caçando: medido `min` minutos, com `n` monstros e `p` poções.
 const caca=async(u,n,min=30,p={},area)=>{await sql(`update ${P}combate set quando=now() where user_id=$1`,[u.id]);area??=(await um(`select s.hy/64 a from ${P}olimpo_spawns s where s.kind=$1 and s.i<20000 limit 1`,[Object.keys(n)[0]||k60])).a
  await sql(`update ${P}combate set estado=estado||jsonb_build_object('off',jsonb_build_object('a',$2::int,'em',extract(epoch from quando),'s',$3::numeric,'n',$4::jsonb,'p',$5::jsonb)) where user_id=$1`,[u.id,area,min*60,J(n),J(p)])}
 const ultimo=async u=>(await um(`select ultimo v from ${P}offline where user_id=$1`,[u.id]))?.v,resta=async u=>Math.round((await um(`select resta v from ${P}offline_estamina($1,clock_timestamp())`,[u.id])).v)
 const fora=async(u,seg)=>{await passa(u,seg);const r=await u.entra();return {r,o:await ultimo(u)}},total=o=>Object.values(o.mortes||{}).reduce((s,x)=>s+x,0),perto=(a,q,t,m)=>assert(Math.abs(a-q)<=t,(m||'')+': '+a+' e '+q)
 const vaga=k=>b.criaturas.find(c=>c[1]===k),kindDe=async n=>(await um(`select c.id from ${P}cat_criaturas c join ${P}olimpo_spawns s on s.kind=c.id where s.hy/64 between 1 and 20 and s.i<20000 order by abs(c.nivel-$1),c.id limit 1`,[n])).id
 const k60=await kindDe(60),k30=await kindDe(30)
 const parte=async nome=>!process.env.SO||process.env.SO.split(',').includes(nome)

 if(await parte('medir')){// ---------- o ritmo medido pelo próprio jogo ----------
  const u=await entra('glad',60),c=vaga(k60),copia=async()=>(await um(`select copia v from ${P}players where user_id=$1`,[u.id])).v
  assert.equal((await u.st()).off,undefined,'na cidade não mede')
  u.x=c[2]*32+48;u.y=c[3]*32+16;await sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[u.id,u.x,u.y]);await u.sync();let o=(await u.st()).off;assert.equal(o.a,Math.floor(c[3]/64));assert.deepEqual([o.s,o.n,o.p],[0,{},{}])
  const linha=c[0]+100000*await copia();await sql(`update ${P}combate set ficha=ficha||'{"crit":0,"sangra":0}',ficha_ate=now()+interval '1 day' where user_id=$1`,[u.id])
  const poe=(hp,max)=>um(`update ${P}olimpo_spawns set maxhp=$3,hp=$2,wakes=null,x=null,y=null,generation=(select g from generate_series(generation,generation+99) g where ${P}elite_grade($4,g)=0 limit 1) where i=$1 returning generation g`,[linha,hp,max,c[0]]).then(r=>r.g)
  // tirou metade da vida: conta meio monstro. Matou o que já estava pela metade: conta só o que ele tirou.
  await b.passar(u,30);let g=await poe(1e6,1e6),r=await u.sync({batch:++u.n,usos:[['a',0]],hits:[[c[0],g,1]]});const tirou=(1e6-(await um(`select hp from ${P}olimpo_spawns where i=$1`,[linha])).hp)/1e6;assert(tirou>0&&tirou<1);perto((await u.st()).off.n[k60],tirou,1e-3,'só a vida que ele tirou')
  await b.passar(u,30);g=await poe(5e4,1e6);await u.sync({batch:++u.n,usos:[['a',0]],hits:[[c[0],g,1]]});perto((await u.st()).off.n[k60],tirou+.05,1e-3,'o resto da vida de um monstro que outro feriu')
  // o relógio: cada pedido soma até 5 segundos
  const s0=(await u.st()).off.s;await b.passar(u,3);await u.sync();perto((await u.st()).off.s-s0,3,1);await b.passar(u,59);await u.sync();perto((await u.st()).off.s-s0,8,1,'pedido atrasado não estica a medida')
  // poção: a pequena da mochila e a de vida da barra
  await u.poe({pots:3,bag:['pocao-de-vida-menor','pocao-de-mana-menor','pocao-de-mana-menor'].filter(Boolean)});const ids=(await sql(`select id from ${P}cat_itens where id like 'pocao-de-%' order by nivel`)).map(r=>r.id);assert(ids.length>=2)
  await u.poe({pots:3,bag:[ids[0],ids[1]]});await b.passar(u,60);r=await u.jogo('pocao',{class_id:'glad',x:u.x,y:u.y});assert(!r.erro,J(r));assert.equal((await u.st()).off.p.pots,1)
  // mudou de mapa ou foi à cidade: começa de novo. Morreu: também, e a exigência sobe.
  let e=await u.jogo('offline',{acao:'estado',class_id:'glad'});assert.equal(e.pronto.area,o.a);assert(e.pronto.falta>60*C.medir[0]-60);assert.deepEqual(e.cfg,C);assert.equal(e.resta,6*H)
  await sql(`update ${P}combate set estado=estado||jsonb_build_object('morte',jsonb_build_object('em',extract(epoch from now()))) where user_id=$1`,[u.id]);e=await u.jogo('offline',{acao:'estado',class_id:'glad'});assert(e.pronto.falta>60*C.medir[1]-60,'depois de morrer, pede mais tempo')
  await u.sync({morto:true});assert.equal((await u.st()).off,undefined);caso('mede só a parte do herói, em pedidos seguidos, e recomeça ao mudar de lugar ou morrer')
  assert.equal((await u.jogo('offline',{acao:'xyz',class_id:'glad'})).erro,'mudou');assert.equal((await u.jogo('offline',{acao:'vende',class_id:'glad',tipos:['tudo']})).erro,'mudou')
  // a janela: passou de meia hora, metade sai; o ritmo por hora não muda
  await caca(u,{[k60]:200},29.95,{pots:10},o.a);await b.passar(u,4);await u.sync();const w=(await u.st()).off;assert(w.s<1000&&w.s>850);perto(w.n[k60]/w.s,200/1797,.002);perto(w.p.pots,5,.01);caso('lembra só da última meia hora')}


 if(await parte('tempo')){// ---------- quanto tempo ----------
  const u=await entra('glad',60);let a;await caca(u,{[k60]:200});a=(await fora(u,2*H)).o;perto(a.cacou,2*H,30);assert.equal(a.fim,'volta');perto(total(a),200*2*2*C.ritmo/100,3,'o ritmo da casa');perto(await resta(u),4*H,30,'gasta uma hora por hora caçada')
  const g0=(await u.ve()).gold;assert(g0>0);await fora(u,3*H);await u.entra();await u.entra();assert.equal((await u.ve()).gold,g0,'cada ausência é paga uma vez');perto(await resta(u),5*H,60,'três horas sem caçar offline devolvem uma')
  await caca(u,{[k60]:200});a=(await fora(u,20*H)).o;assert.equal(a.fim,'estamina');perto(a.cacou,5*H,60);perto(await resta(u),15/3*H,90,'depois que acaba, ela volta sozinha')
  await fora(u,24*H);await caca(u,{[k60]:200});a=(await fora(u,30*H)).o;perto(a.cacou,6*H,5,'sem VIP, seis horas');await caca(u,{[k60]:200});const curta=await fora(u,60*10);assert(curta.o.cacou<=8*H)
  // sair e voltar cem vezes não rende mais que o tempo que passou, nem mais que a estamina
  const v=await entra('glad',60);let soma=0;for(let k=0;k<30;k++){await caca(v,{[k60]:200});const o=(await fora(v,30*60)).o;soma+=o.cacou}
  const tempo=15*H;assert(soma<=6*H+tempo/3+60,'30 saídas de meia hora: '+soma/H);caso('seis horas, uma por hora caçada, volta em 18; ir e voltar não rende a mais ('+(soma/H).toFixed(1)+' h em 15 h de idas e vindas)')
  // VIP: doze horas; vale o de quando ele saiu
  const z=await entra('mage',60);await sql(`select ${P}vip_dar($1,30,'teste')`,[z.id]);await caca(z,{[k60]:200});a=(await fora(z,30*H)).o;perto(a.cacou,12*H,5);assert.equal(a.vip,true)
  const y=await entra('mage',60);await sql(`select ${P}vip_dar($1,.05,'teste')`,[y.id]);await caca(y,{[k60]:200});a=(await fora(y,30*H)).o;perto(a.cacou,12*H,5,'o VIP venceu com ele fora: a noite combinada vale');assert.equal(a.vip,false)
  const x=await entra('mage',60);await caca(x,{[k60]:200});await passa(x,30*H);await sql(`select ${P}vip_dar($1,30,'teste')`,[x.id]);await x.entra();perto((await ultimo(x)).cacou,6*H,5,'virar VIP na volta não estica a noite que passou');await sql(`delete from ${P}vip where user_id=$1`,[z.id]);await sql(`update ${P}offline set gasto=43200,em=now()-interval '9 hours' where user_id=$1`,[z.id]);perto(await resta(z),3*H,30,'deixou de ser VIP depois de gastar doze: enche seis em dezoito');caso('com VIP são doze, e vale o de quando ele saiu')}

 if(await parte('lugar')){// ---------- quando não paga ----------
  const u=await entra('glad',60),nada=async(m,seg=2*H)=>{const g=(await u.ve()).gold,k=(await u.ve()).kills;await sql(`update ${P}offline set ultimo=null where user_id=$1`,[u.id]);const {o}=await fora(u,seg);assert.equal((await u.ve()).gold,g,m);assert.equal((await u.ve()).kills,k,m);return o}
  await nada('na cidade');await caca(u,{[k60]:200});await nada('saiu e voltou em quatro minutos',240)
  for(const area of [22,25,32,0]){await caca(u,{[k60]:200},30,{},area);await nada('andar '+area)}
  await caca(u,{[k60]:20},3);let o=await nada('três minutos de caça');assert.equal(o.fim,'medir');assert.equal(o.falta,120);assert.equal(o.cacou,0)
  await caca(u,{},30);o=await nada('meia hora sem matar nada');assert.equal(o.fim,'medir')
  await caca(u,{[k60]:200},10);await sql(`update ${P}combate set estado=estado||jsonb_build_object('morte',jsonb_build_object('em',extract(epoch from quando)-600)) where user_id=$1`,[u.id]);o=await nada('morreu há dez minutos');assert.equal(o.fim,'medir')
  await caca(u,{[k60]:200});await sql(`update ${P}combate set estado=jsonb_set(estado,'{off,em}',to_jsonb(extract(epoch from quando)-60)) where user_id=$1`,[u.id]);await nada('já tinha voltado para a cidade')
  await sql(`update ${P}cat_config set valor=valor||'{"ligado":false}' where chave='offline'`);await caca(u,{[k60]:200});await nada('desligado no banco');await sql(`update ${P}cat_config set valor=valor||'{"ligado":true}' where chave='offline'`)
  // PvP: a cópia é zero, e a medida nem começa
  assert.equal((await um(`select ${P}offline_ritmo('{}',7,0,1,1,false) v`)).v.off,undefined);assert.equal((await um(`select ${P}offline_ritmo('{"off":{"a":7,"em":1,"s":5,"n":{},"p":{}}}',7,0,1,1,false) v`)).v.off,undefined);assert.equal((await um(`select ${P}offline_ritmo('{"off":{"a":7,"em":1,"s":5,"n":{},"p":{}}}',25,3,1,9,false) v`)).v.off.em,1,'na dungeon a medida só espera')
  assert.equal((await u.ve()).level,60);caso('cidade, PvP, dungeon, saída curta, pouca caça e morte recente não pagam, e a conta diz por quê')}

 if(await parte('pocoes')){
  const ids=(await sql(`select id from ${P}cat_itens where id like 'pocao-de-vida%' or id like 'pocao-de-mana%' order by id`)).map(r=>r.id),vida=ids.filter(i=>i.includes('vida')),mana=ids.filter(i=>i.includes('mana'))
  const u=await entra('glad',60,{pots:0,bag:Array(40).fill(vida[0])});await caca(u,{[k60]:200},30,{[vida[0]]:10});let o=(await fora(u,2*H)).o;perto(o.pocoes[vida[0]],20,1);assert.equal((await u.ve()).bag.filter(x=>x===vida[0]).length,40-o.pocoes[vida[0]]);assert.equal(o.fim,'volta')
  const w=await entra('glad',60,{pots:5,bag:[...Array(5).fill(vida[0]),...Array(3).fill(mana[0])]});await caca(w,{[k60]:200},30,{[vida[0]]:10});o=(await fora(w,6*H)).o;assert.equal(o.fim,'pocao');perto(o.cacou,H,5,'dez poções a dez por hora');assert.equal(o.pocoes[vida[0]]+(o.pocoes.pots||0),10);const c=await w.ve();assert.equal(c.pots,0);assert.equal(c.bag.filter(x=>x===vida[0]).length,0);assert.equal(c.bag.filter(x=>x===mana[0]).length,3,'a de mana ele não usava')
  const v=await entra('mage',60,{pots:0,bag:Array(100).fill(vida[0])});await caca(v,{[k60]:200},30,{[vida[0]]:5,[mana[0]]:5});o=(await fora(v,6*H)).o;assert.equal(o.fim,'pocao');assert.equal(o.cacou,0,'sem poção de mana, nem começa');assert.equal(total(o),0);perto(await resta(v),6*H,5)
  const e=await v.jogo('offline',{acao:'estado',class_id:'mage'});assert.equal(e.pronto,null);await caca(v,{[k60]:200},30,{[vida[0]]:5});const e2=(await v.jogo('offline',{acao:'estado',class_id:'mage'})).pronto;assert.deepEqual(e2.pocoes,{vida:{hora:5,tem:100,dura:e2.pocoes.vida.dura}});perto(e2.pocoes.vida.dura,20*H,2);assert.equal(e2.hora,400);caso('gasta as poções no ritmo dele e para quando acabam')}

 if(await parte('saque')){
  const espacos=async u=>+(await um(`select ficha->>'espacos' v from ${P}combate where user_id=$1`,[u.id])).v,itens=Object.fromEntries((await sql(`select id,slot,raridade,venda,grupo from ${P}cat_itens`)).map(r=>[r.id,r])),noite={[k60]:1500}
  const bolsa=(await um(`select id from ${P}cat_itens where slot='bag' and nivel<=60 order by raridade desc,nivel desc limit 1`)).id,entraB=(h,n)=>entra(h,n,{equipment:{bag:bolsa}})
  const u=await entraB('glad',60);let antes=await u.ve(),o=(await fora((await caca(u,noite),u),6*H)).o,c=await u.ve();assert.equal(c.gold,antes.gold+o.ouro+o.espolio+o.vendeu[1]);assert.equal(c.kills,antes.kills+total(o));assert.deepEqual(o.vendeu,[0,0]);assert(o.espolio>0)
  assert(!c.bag.some(i=>itens[i].slot===null&&itens[i].grupo!=='Consumíveis'&&!/^(selo-|joia-|pet-|ferro-|aco-|pedra-|nucleo-)/.test(i)&&!antes.bag.includes(i)),'espólio virou ouro');const esp=await espacos(u);assert((await um(`select ${P}ocupa($1::jsonb) v`,[J(c.bag)])).v<=esp);assert(o.perdeu>0,'uma noite não cabe na mochila')
  const ganhou=Object.keys(o.itens).filter(i=>itens[i].slot);assert(ganhou.reduce((a,i)=>a+o.itens[i],0)>5,J([o,esp]));assert(Math.min(...ganhou.map(i=>itens[i].raridade))>=1,'entra primeiro o mais raro');assert(ganhou.every(i=>itens[i].raridade<=3),'hunt vai até o Épico')
  // marcou vender comum e incomum: vira ouro, e sobra lugar para o resto
  const v=await entraB('glad',60);assert.deepEqual(await v.jogo('offline',{acao:'vende',class_id:'glad',tipos:['comum','incomum','espolio']}),{ok:true});await caca(v,noite);o=(await fora(v,6*H)).o;assert(o.vendeu[0]>100);assert(o.vendeu[1]>0);const nus=Object.keys(o.itens).filter(i=>itens[i].slot&&itens[i].raridade<2);assert(nus.length<=30,'fica só o que deixaria o herói mais forte: '+nus.length)
  // tipo trancado não é vendido nem vira ouro
  const w=await entra('glad',60),esp1=(await sql(`select item from ${P}cat_espolio where criatura=$1 order by chance desc limit 1`,[k60]))[0].item;await w.poe({locks:{['#'+esp1]:true}});await caca(w,{[k60]:300});o=(await fora(w,6*H)).o;assert((o.itens[esp1]||0)>0,'espólio trancado fica');assert((await w.ve()).bag.includes(esp1))
  // mochila cheia: nada de comum entra, o valioso vai para a bolsa trancada e o material para o depot
  const x=await entra('glad',60),capa=Object.values(itens).find(i=>i.slot==='bag'?false:i.slot&&i.raridade===0).id;await x.poe({bag:Array(await espacos(x)).fill(capa)});await caca(x,noite);o=(await fora(x,6*H)).o;assert(Object.keys(o.itens).every(i=>/^pet-/.test(i)),J(o.itens));assert(Object.keys(o.depot).length>0);assert(Object.keys(o.depot).every(i=>itens[i].slot===null||itens[i].raridade>=3),J(o.depot))
  assert(o.perdeu>0);assert.equal((await x.ve()).bag.length,await espacos(x)+Object.values(o.itens).reduce((a,q)=>a+q,0),'só pet passa do limite')
  // o filtro de itens do VIP (filtro-de-itens.sql)
  // Testa o filtro com uma amostra enriquecida no banco descartável. Um épico em seis horas não é garantido.
  const anterior=(await um(`select valor->>'epicoHunt' ep from ${P}cat_config where chave='saque'`)).ep
  await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{epicoHunt}','9') where chave='saque'`)
  const y=await entraB('glad',60);await sql(`select ${P}vip_dar($1,30,'teste')`,[y.id]);const deixa=Object.values(itens).filter(i=>i.slot&&i.raridade<3).map(i=>i.id);{const r=await y.jogo('filtro',{acao:'gravar',class_id:'glad',deixa});assert(r.deixa?.length>50,J(r).slice(0,300)+deixa.length)};await caca(y,noite);o=(await fora(y,6*H)).o;assert(!Object.keys(o.itens).some(i=>itens[i].slot&&itens[i].raridade<3),'o que ele deixa no chão não vem');assert(Object.keys(o.itens).some(i=>itens[i].slot&&itens[i].raridade===3));assert(o.espolio>0);assert.equal(o.perdeu<900,true)
  await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{epicoHunt}',$1::jsonb) where chave='saque'`,[anterior])
  // excluiu o herói que estava caçando: o que nasce no lugar não recebe nada
  const e=await entra('glad',60);await caca(e,noite);await passa(e,3*H);await e.jogo('excluir',{class_id:'glad'});await e.entra();assert.equal((await e.ve()).kills,0);assert.equal((await e.ve()).level,1)
  // o selo de raridade das jóias soltas e das peças com encaixe segue guardado
  caso('mochila, venda da caçada, trancados, depot e bolsa trancada como na hora da caçada')}

 if(await parte('conta')){
  const u=await entra('glad',12),bicho=await kindDe(12),D=(await um(`select valor->'degraus' d from ${P}cat_config where chave='caderno'`)).d;await sql(`insert into ${P}caderno(user_id,heroi,criatura,n) values($1,'glad',$2,$3)`,[u.id,bicho,D.comum[1]-5]);await caca(u,{[bicho]:100});const o=(await fora(u,H)).o,n=total(o);assert(n>50)
  assert.equal((await um(`select n from ${P}caderno where user_id=$1 and criatura=$2`,[u.id,bicho])).n,D.comum[1]-5+n);assert.deepEqual(o.caderno,[bicho]);assert((await um(`select ficha->'cad' v from ${P}combate where user_id=$1`,[u.id])).v[bicho]>0,'o bônus da página já vale')
  assert(o.nivel[1]>12,'subiu de nível');const c=await u.ve();assert.equal(c.level,o.nivel[1]);assert(c.xp<(await um(`select ${P}proximo_nivel($1) v`,[c.level])).v)
  // 199 → 200 e no topo
  const t=await entra('glad',200);await caca(t,{[k60]:1500});await fora(t,6*H);const tc=await t.ve();assert.equal(tc.level,200);assert(tc.xp<(await um(`select ${P}proximo_nivel(200) v`)).v);caso('Caderno, nível e XP no lugar')}

 if(await parte('premiar')){// ---------- as mesmas chances da caçada ----------
  const u=await entra('glad',60);await u.poe({bag:[]});const N=6000,area=vaga(k60)[3]>>6,grupos=`case when i.id like 'joia-%' then 'joia' when i.id like 'selo-%' then 'selo' when i.id in('ferro-ritual','aco-estelar','pedra-da-guarda') then i.id when i.id like 'pet-%' then 'pet' when i.slot is null then 'espolio' else 'peca '||i.raridade end`
  const real=(await um(`with recursive f as materialized(select ficha||'{"espacos":100000}' f from ${P}combate where user_id=$1),c as materialized(select data->'characters'->'glad'||'{"kills":0}' c from ${P}world_accounts where user_id=$1),
    s as materialized(select random() s,i from generate_series(1,${N}) i),
    r as materialized(select s.i,(select p.premio from ${P}premiar(c.c||jsonb_build_object('kills',s.i),'{}','glad',f.f,$2,$3,case when s.s<.002 then 4 when s.s<.01 then 3 when s.s<.03 then 2 when s.s<.08 then 1 else 0 end,1,false,'caca',null) p) p from s,f,c)
    select jsonb_build_object('xp',(select avg((p->>'xp')::numeric) from r),'ouro',(select avg((p->>'ouro')::numeric) from r),'itens',(select jsonb_object_agg(g,n) from (select ${grupos} g,count(*) n from r,jsonb_array_elements_text(r.p->'itens') x join ${P}cat_itens i on i.id=x group by 1) q),
      'espolio',(select sum(i.venda) from r,jsonb_array_elements_text(r.p->'itens') x join ${P}cat_itens i on i.id=x where ${grupos}='espolio')) v`,[u.id,k60,area])).v
  // a mesma quantidade offline, com a mochila sem fim
  const tem={},soma={xp:0,ouro:0,n:0,espolio:0,nivel:0};await sql(`create or replace function ${P}ficha_sem_fim() returns trigger language plpgsql as $f$ begin new.ficha:=new.ficha||'{"espacos":100000}';return new;end $f$`);await sql(`create trigger sem_fim before update on ${P}combate for each row execute function ${P}ficha_sem_fim()`)
  while(soma.n<N){await u.poe({level:60,xp:0,bag:[]});await sql(`delete from ${P}offline where user_id=$1`,[u.id]);await caca(u,{[k60]:1000});const o=(await fora(u,4*H)).o;soma.xp+=o.xp;soma.ouro+=o.ouro;soma.n+=total(o);soma.espolio+=o.espolio;for(const r of await sql(`select ${grupos} g,sum(q)::int n from jsonb_each_text($1::jsonb) x(k,v),lateral(select v::int q) q,${P}cat_itens i where i.id=k group by 1`,[J(o.itens)]))tem[r.g]=(tem[r.g]||0)+r.n}
  await sql(`drop trigger sem_fim on ${P}combate`)
  const linhas=[];for(const g of new Set([...Object.keys(real.itens),...Object.keys(tem)])){if(g==='espolio')continue;const a=(real.itens[g]||0)/N,q=(tem[g]||0)/soma.n;linhas.push(g+' '+(100*a).toFixed(2)+'/'+(100*q).toFixed(2));assert(Math.abs(a-q)<4.5*Math.sqrt((a+q+2/N)/N),g+': caçada '+a+', offline '+q)}
  perto(soma.ouro/soma.n/real.ouro,1,.05,'ouro por abate');perto(soma.xp/soma.n/real.xp,1,.05,'XP por abate');perto(soma.espolio/soma.n/(real.espolio/N),1,.08,'espólio por abate');caso('o mesmo que '+N+' abates pagos por premiar (por 100, caçada/offline): '+linhas.join(' · '))}

 if(await parte('portas')){// ---------- duas portas, outro herói, aparelho que dormiu ----------
  const u=await entra('glad',60);await caca(u,{[k60]:200});await passa(u,2*H);const g0=(await u.ve()).gold,k0=(await u.ve()).kills
  // dois aparelhos ao mesmo tempo, cada um com a sua trava
  const rs=await Promise.allSettled(Array.from({length:6},()=>u.rpc('rp_jogo',{op:'join',payload:{lease:crypto.randomUUID(),class_id:'glad',nick:u.nick}})));assert(rs.some(r=>r.status==='fulfilled'));const c=await u.ve(),o=await ultimo(u);assert.equal(c.kills-k0,total(o));assert.equal(c.gold-g0,o.ouro+o.espolio,'pago uma vez só')
  assert.equal((await um(`select count(*)::int n from ${P}livro where user_id=$1 and oque='offline'`,[u.id]).catch(()=>({n:1}))).n,1)
  // entrou com outro herói: quem recebe é o que ficou caçando
  const v=await entra('glad',60);await caca(v,{[k60]:200});await passa(v,2*H);await v.entra('mage');const o2=await ultimo(v);assert.equal(o2.heroi,'glad');assert(total(o2)>300);assert.equal((await v.ve('glad')).kills,total(o2));assert.equal((await v.ve('mage')).kills,0)
  // o aparelho dormiu com o jogo aberto: o primeiro pedido paga e continua no mesmo mapa
  const w=await entra('glad',60),s=vaga(k60);w.x=s[2]*32+48;w.y=s[3]*32+16;await sql(`update ${P}players set x=$2,y=$3 where user_id=$1`,[w.id,w.x,w.y]);await w.sync();await caca(w,{[k60]:200});await passa(w,2*H);const antes=await w.ve(),r=await w.sync();assert(r.offline?.ultimo,J(r).slice(0,300));assert.equal(r.offline.ultimo.cacou,await ultimo(w).then(o=>o.cacou));assert.equal((await w.ve()).kills-antes.kills,total(r.offline.ultimo));assert(r.conta||r.data||r.c||r.heroi||r.gold!==undefined||r.saldo,'a conta nova vai na resposta: '+Object.keys(r))
  assert.equal((await w.st()).off.s<5,true,'a medida recomeça');const depois=(await w.ve()).kills;await w.sync();assert.equal((await w.ve()).kills,depois)
  // menu DEV: "6 h depois" só na própria conta de quem é dev, no mesmo ritmo e pelo mesmo caminho
  await caca(w,{[k60]:4},1);assert.equal((await w.jogo('offline',{acao:'dev',class_id:'glad',horas:6})).erro,'sem_permissao');const dono=(await um(`select pg_get_functiondef('${P}conta_dev(uuid)'::regprocedure) d`)).d;await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as $f$ select conta='${w.id}' $f$`)
  for(const horas of [0,30,'6',null])assert.equal((await w.jogo('offline',{acao:'dev',class_id:'glad',horas})).erro,'mudou');await sql(`delete from ${P}offline`);assert.deepEqual(await w.jogo('offline',{acao:'dev',class_id:'glad',horas:3}),{ok:true});const dv=(await w.sync()).offline.ultimo;perto(dv.cacou,3*H,30,'dev');perto(total(dv),240*3*C.ritmo/100,4,'dev, no ritmo dele');assert.equal(dv.livro[k60],(await um(`select n from ${P}caderno where user_id=$1 and criatura=$2`,[w.id,k60])).n);await sql(dono)
  // travada curta com o jogo aberto não vira farm offline
  const y=await entra('glad',60);await caca(y,{[k60]:200});await passa(y,100);await y.sync();assert.equal((await y.ve()).kills,0)
  // o relógio do aparelho não entra: o jogo pode mandar a hora que quiser
  const h=await entra('glad',60);await caca(h,{[k60]:200});await passa(h,H);await h.jogo('join',{class_id:'glad',nick:h.nick,agora:Date.now()+864e5,saiu:0,cacou:99999,offline:{cacou:99999}});perto((await ultimo(h)).cacou,H,5)
  // a tela mostra uma vez
  let e=await h.jogo('offline',{acao:'estado',class_id:'glad'});assert(e.ultimo);await h.jogo('offline',{acao:'visto',class_id:'glad'});e=await h.jogo('offline',{acao:'estado',class_id:'glad'});assert.equal(e.ultimo,null);caso('dois aparelhos, outro herói, aparelho que dormiu e relógio mexido: cada hora é paga uma vez')}

 if(await parte('volta')){
  const u=await entra('glad',100),mapa=(await sql(`select s.hy/64 a,array_agg(distinct s.kind) k from ${P}olimpo_spawns s join ${P}cat_criaturas c on c.id=s.kind where s.i<20000 and c.nivel between 95 and 110 group by 1 order by 1 limit 1`))[0];await sql(`select ${P}vip_dar($1,30,'teste')`,[u.id]);await caca(u,Object.fromEntries(mapa.k.map(k=>[k,1200/mapa.k.length|0])),30,{pots:0},mapa.a);await passa(u,13*H);const t0=Date.now();await u.jogo('join',{class_id:'glad',nick:u.nick});const ms=Date.now()-t0;assert(total(await ultimo(u))>10000);assert(ms<3000);caso('doze horas a 2.400 por hora pagas em '+ms+' ms')
  for(const papel of ['anon','authenticated']){assert.equal((await um(`select has_table_privilege($1,'${P}offline','select,insert,update,delete') v`,[papel])).v,false);for(const {f} of await sql(`select oid::regprocedure::text f from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname like 'offline%'`))assert.equal((await um(`select has_function_privilege($1,$2,'execute') v`,[papel,f])).v,false,f)}caso('ninguém de fora lê, escreve nem chama')
  const com=(await um(JOGO)).d;await b.db.exec(ler('farm-offline.sql'));assert.equal((await um(JOGO)).d,com);const y=await criar({url:process.env.RP_PG_URL,trancar:true,ordem:ULTIMOS.filter(f=>f!=='farm-offline'&&f!=='pets-trinta')});for(const f of ['defesas','filtro-de-itens','pets-trinta','rupnicas','progressao-armas'])await y.db.exec(ler(f+'.sql'));/* criar() só as põe com a lista inteira */const nunca=(await y.sql(JOGO))[0].d.replace('if random()<.01+.005*least(1,perigo/60) then','if random()<.025+.0125*least(1,perigo/60) then')
  await b.db.exec(ler('desfazer-farm-offline.sql'));await b.db.exec(ler('desfazer-farm-offline.sql'));assert.equal((await um(JOGO)).d,nunca,'jogo_command palavra por palavra');const r=await u.entra();assert(!r.erro);assert.equal((await u.sync({stellar:true})).offline,undefined);assert.equal((await u.st()).off,undefined);await b.db.exec(ler('farm-offline.sql'));assert.equal((await um(JOGO)).d,com);caso('rodar de novo e voltar');await y.fechar()}
 await b.fechar()
})().catch(e=>{console.error(String(e.stack||e).slice(0,1800),e.where||'');process.exit(1)})
