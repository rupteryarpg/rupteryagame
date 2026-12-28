// O que enfraquece os três chefes de pesadelo, no servidor, sem navegador: quando a peça aparece, onde, quem perto dela conta, o grupo vendo a mesma coisa,
// a carga que só cai com o chefe embaixo, desligar pelo banco, sem gravação à toa, e o script de volta. As contas do jogo: servidor/teste/mecanicas-pesadelos-tela.cjs.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar}=require('./banco.cjs'),G=require('../../rupturas.json'),R=G.mecanicas,P='rp_pixel_private.',arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{const b=await criar({trancar:true}),sql=(q,v)=>b.sql(q,v),caso=t=>console.log('ok · '+t);let contas=0
 for(const [f,s] of Object.entries(require('../gerar-mecanicas-pesadelos.cjs').montar()))assert.equal(arq(f),s,'rode node servidor/gerar-mecanicas-pesadelos.cjs: '+f)
 const def=async()=>(await sql(`select string_agg(md5(pg_get_functiondef(p.oid)),',' order by p.proname) d from pg_proc p where p.pronamespace='${P.slice(0,-1)}'::regnamespace and p.prokind='f'`))[0].d
 {const com=await def();await b.db.exec(arq('mecanicas-pesadelos.sql'));assert.equal(await def(),com,'rodar de novo não muda');await b.db.exec(arq('desfazer-mecanicas-pesadelos.sql'));const sem=await def();assert.notEqual(sem,com)
  assert.equal((await sql(`select valor ? 'mecanicas' t from ${P}cat_config where chave='rupturas'`))[0].t,false);await b.db.exec(arq('mecanicas-pesadelos.sql'));assert.equal(await def(),com,'ida e volta');const {leia,...regras}=R;assert.deepEqual((await sql(`select valor->'mecanicas' m from ${P}cat_config where chave='rupturas'`))[0].m,regras);caso('script de ida duas vezes, de volta e de ida outra vez')}
 const muda=(u,o)=>sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,u.h,JSON.stringify(o)])
 const novo=async h=>{const u=await b.usuario();u.h=h;u.nick='Pesa '+(100+ ++contas);await u.jogo('join',{class_id:h,nick:u.nick});await muda(u,{level:60});await u.jogo('join',{class_id:h,nick:u.nick});u.x=1040;u.y=784;u.sync=()=>u.jogo('sync',{class_id:u.h,x:u.x,y:u.y,dir:3});u.r=a=>u.jogo('ruptura',{acao:a});await u.sync();return u}
 const mec=async v=>(await sql(`select evento->'mec' m from ${P}dungeons where vaga=$1`,[v]))[0].m
 // O tempo passa: os instantes da mecânica ficam mais velhos.
 const passa=async(v,s)=>{const m=await mec(v);for(const k of ['t','f','v'])if(m[k]!=null)m[k]-=s*1000;if(m.d)m.d=m.d.map(d=>d&&d-s*1000);await sql(`update ${P}dungeons set evento=evento||jsonb_build_object('mec',$2::jsonb) where vaga=$1`,[v,JSON.stringify(m)])}
 const chao=v=>(21+v)*2048,vai=async(u,x,y)=>{u.x=x;u.y=y;await sql(`update ${P}players set x=$2,y=$3,hp=greatest(hp,1),updated_at=clock_timestamp()-interval '300 milliseconds' where user_id=$1`,[u.id,x,y]);return u.sync()}
 const xid=async()=>(await sql(`select xmin::text x from ${P}dungeons where vaga=$1`,[V]))[0].x;let V=0
 async function luta(mundo,n){
  await sql(`update ${P}dungeons set fecha=now()-interval '1 second'`);await sql(`update ${P}cat_config set valor=valor||jsonb_build_object('rodizio',jsonb_build_array($1::text)) where chave='rupturas'`,[mundo]);await sql(`create or replace function ${P}ruptura_janela(t timestamptz) returns timestamptz language sql stable set search_path='' as $f$ select to_timestamp(${Math.round(Date.now()/1000+300)}) $f$`)
  const l=[];for(let k=0;k<n;k++){const u=await novo(['glad','mage','arch','viking','clerig'][k]),r=await u.r('entrar');assert(r.ok,JSON.stringify(r));l.v=V=r.dungeon.v;l.push(u)}
  await sql(`update ${P}dungeons set evento=evento||jsonb_build_object('em',extract(epoch from now())-1) where vaga=$1`,[V]);let s;for(const [k,u] of l.entries())s=await vai(u,1200+k*20,chao(V)+42*32+16)
  for(let k=0;k<20&&s.dg.ev[0]<6;k++){assert(!s.dg.mec,'nas hordas não há mecânica');await sql(`update ${P}olimpo_spawns set hp=null,wakes=now()+interval '1 day',generation=generation+1 where i between $1::int and $1::int+99 and (wakes is null or wakes<now()+interval '1 minute')`,[20000+V*100]);for(const u of l)s=await u.sync()}
  assert.equal(s.dg.ev[0],6);await sql(`update ${P}olimpo_spawns set wakes=null where i=$1`,[20075+V*100]);l.todos=async()=>{let r;for(const u of l)r=await u.sync();return r};return l
 }

 {// timão: espera, aparece longe do grupo, quem gira conta, sair zera, girou, fraco, a próxima
  const l=await luta('lago',3),[a,c,d]=l;let s=await l.todos(),m=s.dg.mec;assert.deepEqual([m.k,m.n],['timao',1]);assert(m.v,'espera');let x=await xid();await l.todos();assert.equal(await xid(),x,'esperando, nada é gravado')
  await passa(V,R.comeca+4.1);s=await a.sync();m=s.dg.mec;assert.equal(m.o.length,1);assert.deepEqual([m.d,m.c],[[0],[0]]);assert(m.t);const [ox,oy]=m.o[0];assert(R.lago.lugares.some(([i,j])=>i*32+16===ox&&j*32+16===oy));assert(Math.abs(ox-1200)>120,'não nasce em cima do grupo')
  assert.deepEqual((await c.sync()).dg.mec,m);assert.deepEqual((await d.sync()).dg.mec,m,'o grupo todo vê a mesma peça');x=await xid();await l.todos();assert.equal(await xid(),x,'peça parada, nada é gravado')
  s=await vai(c,ox+R.perto[0]+6,chao(V)+oy);assert.equal(s.dg.mec.d[0],0,'longe demais');s=await vai(c,ox+20,chao(V)+oy+32);assert(s.dg.mec.d[0]>0);assert.deepEqual((await a.sync()).dg.mec.d,s.dg.mec.d,'quem está longe vê o timão girando')
  await passa(V,R.lago.segura-1);assert.equal((await a.sync()).dg.mec.c[0],0);s=await vai(c,ox+400,chao(V)+oy);assert.equal(s.dg.mec.d[0],0,'soltou, volta do zero')
  await vai(c,ox,chao(V)+oy);await passa(V,R.lago.segura-.5);await sql(`update ${P}players set hp=0 where user_id=$1`,[c.id]);assert.equal((await a.sync()).dg.mec.d[0],0,'caído não gira');await vai(d,ox,chao(V)+oy);await passa(V,R.lago.segura+.05);s=await a.sync();m=s.dg.mec;assert.equal(m.c[0],1);assert(Math.abs(m.f-Date.now()-R.dura*1000)<1500);assert.equal(m.n,1)
  x=await xid();await l.todos();assert.equal(await xid(),x,'fraco, nada é gravado');await passa(V,R.dura);s=await a.sync();assert.deepEqual([s.dg.mec.n,!!s.dg.mec.v,s.dg.mec.f],[2,true,undefined]);await passa(V,R.pausa);assert.equal((await a.sync()).dg.mec.o.length,1)
  // todos caídos ou em outro andar: a peça some, nada é gravado enquanto isso, e quem volta encontra outra com a folga inteira
  for(const u of l)await vai(u,1200,chao(V)+100);assert.deepEqual([(await a.sync()).dg.mec.o,!!(await a.sync()).dg.mec.v],[undefined,true]);x=await xid();await passa(V,30);x=await xid();await l.todos();assert.equal(await xid(),x,'arena vazia, nada é gravado')
  s=await vai(a,1200,chao(V)+42*32+16);assert(s.dg.mec.o&&s.dg.mec.t-Date.now()>(R.folga-2)*1000,'volta com a folga inteira');await vai(c,1200,chao(V)+42*32+16);await vai(d,1200,chao(V)+42*32+16)
  // fim da luta: some
  await sql(`update ${P}dungeons set evento=evento||'{"fim":1}' where vaga=$1`,[V]);caso('timão: aparece longe do grupo, quem gira conta para todos, soltar ou cair zera, enfraquece por '+R.dura+' s e volta')}

 {// tonéis: um por pessoa, até três; todos precisam ser abertos, em qualquer ordem, e o que abriu fica aberto
  for(const [n,q] of [[1,1],[2,2],[3,3],[5,3]]){const l=await luta('tear',n);await l.todos();await passa(V,R.comeca+4.1);const s=await l[0].sync(),o=s.dg.mec.o;assert.equal(o.length,q,n+' pessoas');assert.equal(new Set(o.map(String)).size,q)
   if(n<3)continue;const u=l[1];await vai(u,o[2][0],chao(V)+o[2][1]);await passa(V,1);let r=await u.sync();assert.deepEqual(r.dg.mec.c,[0,0,1]);assert(!r.dg.mec.f);await vai(u,o[0][0],chao(V)+o[0][1]);await passa(V,1);await u.sync();await vai(l[0],o[1][0],chao(V)+o[1][1]);await passa(V,1);r=await l[2].sync();assert.deepEqual(r.dg.mec.c,[1,1,1]);assert(r.dg.mec.f)}
  caso('tonéis: um por pessoa, até três, abertos em qualquer ordem e por qualquer um')}

 {// guincho: só puxa com o chefe embaixo
  const l=await luta('serra',1),u=l[0];await l.todos();await passa(V,R.comeca+4.1);let s=await u.sync(),[ox,oy]=s.dg.mec.o[0];const lado=ox<1024?1:-1,poe=(x,y)=>sql(`update ${P}olimpo_spawns set x=$2,y=$3 where i=$1`,[20075+V*100,x,chao(V)+y]),alvo=ox+lado*R.serra.gancho*32
  await poe(alvo+lado*(R.serra.zona[0]+10),oy);s=await vai(u,ox,chao(V)+oy);assert.equal(s.dg.mec.d[0],0,'chefe fora da mira');await poe(alvo+30,oy+40);s=await u.sync();assert(s.dg.mec.d[0]>0);await passa(V,1);assert((await u.sync()).dg.mec.f,'a carga caiu')
  caso('guincho: a alavanca só puxa com o chefe embaixo da carga')}

 {// desligar pelo banco, e outro mundo da ruptura não tem mecânica
  const l=await luta('lago',1);await l.todos();await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{mecanicas,ligado}','false') where chave='rupturas'`);assert(!(await l.todos()).dg.mec);await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{mecanicas,ligado}','true') where chave='rupturas'`);assert((await l.todos()).dg.mec);await sql(`update ${P}dungeons set evento=evento||'{"fim":1}' where vaga=$1`,[V]);await l.todos()
  const k=await luta('dino',1);assert(!(await k.todos()).dg.mec);caso('desliga e liga pelo banco; o T-Rex segue sem mecânica')}
 process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
