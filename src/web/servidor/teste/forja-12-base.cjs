// Forja +12 e imbuimentos numa base que já tem jogadores: vai (os quatro scripts), volta (os quatro desfazer-*) e vai de novo, com contas
// que já têm peça melhorada, imbuimento pago, Eco e poções. Compara a conta da tela com a do servidor em todas as peças e graus.
// SO=tela pula a parte das contas. N=150 sorteia mais por grau.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',C=require('../../forja.json')
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f+'.sql'),'utf8'),IDA=['ritmo-cais','forja-12','imbuimento-custo','equilibrio-imbuimentos']
const ok=t=>console.log('ok · '+t)
;(async()=>{
 const j=await iniciar({trancar:true}),b=j.banco,sql=b.sql,um=async(q,v)=>(await sql(q,v))[0]
 const vai=async()=>{for(const f of IDA)await b.db.exec(ler(f))},volta=async()=>{for(const f of [...IDA].reverse())await b.db.exec(ler('desfazer-'+f))}
 // Tudo o que é das contas, menos o que só marca hora.
 const contas=async()=>JSON.stringify((await um(`select (select jsonb_agg(jsonb_build_array(user_id,data,rev) order by user_id) from ${P}world_accounts) a,
  (select jsonb_agg(jsonb_build_array(owner_id,hero,dust,marks) order by owner_id,hero) from ${P}star_wallets) b,(select count(*)::int from ${P}livro_razao) c`)))
 const catalogo=async()=>JSON.stringify(await sql(`select id,forja,forja_custo,atributos from ${P}cat_itens where id !~ '~1[12]$' order by id`))
 try{
  await vai();const novo=await catalogo();await volta();const velho=await catalogo();assert.notEqual(novo,velho)
  const u=await b.usuario(),ch='mage',cmd=(op,v)=>u.jogo(op,v),arma='cetro-da-nevasca',aqui={class_id:ch,x:1040,y:784,dir:3,vida:600}
  await cmd('join',{class_id:ch,nick:'Base Antiga'});await cmd('sync',aqui)
  const marca=n=>String(n).padStart(24,'c')
  const poe=async(h,dust)=>{
   await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,${ch}}',(data->'characters'->'${ch}')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify(h)])
   if(dust!==undefined)await sql(`insert into ${P}star_wallets(owner_id,hero,dust,marks,revision) values($1,'${ch}',$2,'{}',1) on conflict(owner_id,hero) do update set dust=excluded.dust`,[u.id,dust])
   await sql(`update ${P}combate set ficha_ate='-infinity' where user_id=$1`,[u.id]);await sql(`delete from ${P}ritmo where user_id=$1`,[u.id])
  }
  const heroi=async()=>(await um(`select data->'characters'->'${ch}' h from ${P}world_accounts where user_id=$1`,[u.id])).h
  const carteira=()=>um(`select dust::int dust,marks from ${P}star_wallets where owner_id=$1 and hero='${ch}'`,[u.id])
  const jo={s:2,p:['joia-gelo-1'],a:{crit:3,haste:3,fisico:4},en:{q:0,l:[{k:'elite',r:1,v:6.3}]}}
  await poe({level:60,gold:500000,equipment:{weapon:arma+'~7',helmet:'capuz-da-nevasca~4'},starKeys:{equipment:{weapon:marca(1),helmet:marca(2)},bag:{}},
   joias:{[marca(1)]:jo,[marca(2)]:{s:1,p:[],d:'f',a:{hp:97,cura:21,resist:{nature:4}}}},bag:['ferro-ritual','pocao-de-vida']},130)
  if(process.env.SO!=='tela'){
  // Preço antigo: 20 de Poeira e 100 + 30 × nível.
  const nivel=(await um(`select nivel from ${P}cat_itens where id=$1`,[arma])).nivel
  let r=await cmd('inscrever',{slot:'weapon',item:arma+'~7',escolha:'power'});assert(!r.erro,r.erro)
  let h=await heroi(),w=await carteira();assert.equal(h.gold,500000-100-30*nivel);assert.equal(w.dust,110);assert.equal(r.ficha.poder,1.05)
  await sql(`update ${P}star_wallets set marks=jsonb_set(marks,'{${marca(1)},resta}','30000') where owner_id=$1`,[u.id])
  const antes=await contas();await vai();assert.equal(await contas(),antes);assert.equal(await catalogo(),novo)
  ok('aplicar não muda conta, ouro, Poeira, peça, marca nem o tempo do imbuimento já pago')
  await sql(`update ${P}combate set ficha_ate='-infinity' where user_id=$1`,[u.id]);await cmd('sync',aqui)
  assert.equal(Number((await um(`select ficha from ${P}combate where user_id=$1`,[u.id])).ficha.poder),1.03)
  r=await cmd('inscrever',{slot:'weapon',item:arma+'~7',escolha:'critical'});assert(!r.erro,r.erro)
  h=await heroi();w=await carteira();assert.equal(h.gold,500000-100-30*nivel-5000);assert.equal(w.dust,10);assert.equal(w.marks[marca(1)].choice,'critical');assert.equal(w.marks[marca(1)].resta,43200)
  const guarda=JSON.stringify([h,w]);r=await cmd('inscrever',{slot:'weapon',item:arma+'~7',escolha:'power'});assert.equal(r.erro,'sem_poeira')
  await poe({gold:4999},100);r=await cmd('inscrever',{slot:'weapon',item:arma+'~7',escolha:'power'});assert.equal(r.erro,'sem_ouro');assert.equal((await carteira()).dust,100)
  assert.equal(JSON.stringify([{...await heroi(),gold:h.gold},{...await carteira(),dust:w.dust}]),guarda)
  ok('imbuimento pago antes continua valendo; depois custa 100 de Poeira e 5.000 de ouro; sem um dos dois, não cobra nada')

  // Do +0 ao +12: com a Energia cheia nunca falha; custo, materiais, encaixes e afixos de origem.
  const [base]=await sql(`select * from ${P}cat_itens where id=$1`,[arma]),mats=n=>[...Array(n<=3?1:n<=6?2:3).fill('ferro-ritual'),...(n>=5&&n<=7?['aco-estelar']:n>=8?['nucleo-de-ruptura']:[])]
  let item=arma,m={s:0,p:[],a:jo.a,en:jo.en}
  for(let g=1;g<=12;g++){
   await poe({gold:20000000,equipment:{weapon:item},starKeys:{equipment:{weapon:marca(1)},bag:{}},joias:{[marca(1)]:{...m,e:100}},bag:[...mats(g),'pocao-de-vida']})
   r=await cmd('forjar',{slot:'weapon'});assert(!r.erro,g+' '+r.erro);h=await heroi();item=arma+'~'+g
   assert.equal(r.detalhe.falhou,false);assert.equal(h.equipment.weapon,item);assert.deepEqual(h.bag,['pocao-de-vida'])
   const custo=Math.round((10+10*base.nivel)*g*g*(1+.5*base.raridade));assert.equal(h.gold,20000000-custo,'custo do +'+g)
   m=h.joias[marca(1)];assert.equal(m.e,undefined);assert.deepEqual(m.a,jo.a);assert.deepEqual(m.en,jo.en)
  }
  assert.equal(m.s,Math.min(3,1+Math.floor(base.raridade/2)));await poe({bag:mats(12)});assert.equal((await cmd('forjar',{slot:'weapon'})).erro,'forja_maxima')
  ok('do +0 ao +12 com a Energia cheia: custo, materiais, encaixes no +3, +6 e +9, afixos e encantamento de origem intactos')
  // Sem Energia: a proporção de cada grau e a peça que não sobe, não cai e não some.
  const N=+process.env.N||60,linha=[]
  for(let g=4;g<=12;g++){
   let certo=0
   for(let n=0;n<N;n++){
    await poe({gold:20000000,equipment:{weapon:arma+'~'+(g-1)},joias:{[marca(1)]:jo},bag:mats(g)})
    r=await cmd('forjar',{slot:'weapon',chance:100});assert(!r.erro,r.erro);const x=r.heroi
    if(r.detalhe.falhou){assert.equal(x.equipment.weapon,arma+'~'+(g-1));assert.deepEqual(x.joias[marca(1)],{...jo,e:20});assert.equal(x.bag.length,0)}else{certo++;assert.equal(x.equipment.weapon,arma+'~'+g)}
   }
   const p=C.chance[g]/100,d=Math.abs(certo/N-p),lim=4.5*Math.sqrt(p*(1-p)/N);linha.push('+'+g+' '+Math.round(100*certo/N)+'% ('+C.chance[g]+'%)');assert(d<=lim,'+'+g+' '+certo/N+' longe de '+p)
  }
  ok('sem Energia, '+N+' tentativas por grau: '+linha.join(', '))
  let sorte=0;for(let n=0;n<6;n++){await poe({gold:20000000,bag:mats(12),...(n?{}:{equipment:{weapon:arma+'~11'},joias:{[marca(1)]:jo}})});r=await cmd('forjar',{slot:'weapon'});if(r.erro==='forja_maxima'||!r.detalhe.falhou){sorte=1;break}}
  if(!sorte)assert.fail('cinco falhas deviam garantir a sexta');ok('cinco falhas enchem a Energia e a sexta tentativa é certa')

  // Peça que chegou ao +12 e a volta: fica com o dono, no mesmo grau.
  await poe({equipment:{weapon:arma+'~12'},joias:{[marca(1)]:jo},bag:['ferro-ritual']});const c12=await contas();await volta()
  assert.equal(await contas(),c12);assert.equal(await catalogo(),velho);r=await cmd('sync',aqui);assert(!r.erro,r.erro)
  assert.equal((await heroi()).equipment.weapon,arma+'~12');assert.equal((await cmd('forjar',{slot:'weapon'})).erro,'forja_maxima')
  const at=async g=>Number((await um(`select atributos->>'atk' a from ${P}cat_itens where id=$1`,[arma+'~'+g])).a),k0=Number(base.atributos.atk);assert.equal(await at(12),k0+Math.floor(k0*.48+.5))
  await vai();assert.equal(await contas(),c12);assert.equal(await catalogo(),novo);assert.equal(await at(12),k0+Math.round(k0*.65))
  ok('voltar com uma peça +12: ela fica com o dono valendo +48%, não dá para forjar outra, e aplicar de novo devolve os +65%')

  }
  // Tela contra servidor: todas as peças de forja em todos os graus, com afixos, infusão, defesa trocada e encantamento sorteados, e os Ecos.
  await vai();const q=j.pagina;await j.entrar(q,'clerig','Conta Igual')
  const L=await sql(`with s as (select setseed(.42)),e as (select i.*,(select valor from ${P}cat_config where chave='encantamento') g from s,${P}cat_itens i where i.slot is not null and (i.base=i.id and i.forja is not null or i.eco)),
   v as (select e.id,g.n,jsonb_strip_nulls(jsonb_build_object('s',1,'p','[]'::jsonb,'a',case when random()<.85 then ${P}afixos_rolar(i) end,'d',case when random()<.4 then (array['f','m','a'])[1+floor(random()*3)::int] end,'g',case when random()<.3 then 1 end,
     'el',case when e.slot='weapon' and random()<.4 then (array['fire','ice','holy','dark','poison'])[1+floor(random()*5)::int] end,'en',case when random()<.7 and not e.eco and e.g->'listas' ? ${P}encanto_lista(i,e.g) then ${P}encanto_sortear(i,e.g,floor(random()*4)::int) end)) jo
    from e join ${P}cat_itens i on i.id=e.id cross join lateral (select generate_series(0,case when e.eco then 0 else 12 end) n) g)
   select v.id||case when v.n>0 then '~'||v.n else '' end id,v.jo,${P}atributos_peca(i,v.jo) a from v join ${P}cat_itens i on i.id=v.id||case when v.n>0 then '~'||v.n else '' end`)
  assert(L.length>5600,L.length)
  const vistos=await q.evaluate(L=>{const antes=p.joias,o=[];try{for(const [n,{id,jo}] of L.entries()){const tag='d'+String(n).padStart(23,'0');p.joias={[tag]:jo};const i=Armory.book.get(id);o.push(i?Armory.stars.effective({...i,starTag:tag}).stats:null)}}finally{p.joias=antes}return o},L.map(({id,jo})=>({id,jo})))
  const dif=[],plano=(o,pre='')=>Object.entries(o||{}).flatMap(([k,v])=>v&&typeof v==='object'?plano(v,pre+k+'.'):typeof v==='number'&&v?[[pre+k,v]]:[])
  for(const [n,{id,a,jo}] of L.entries()){
   if(!vistos[n]){dif.push([id,'sem peça na tela']);continue}
   const s=Object.fromEntries(plano(vistos[n])),t=Object.fromEntries(plano(a))
   for(const k of Object.keys(t))if(k!=='afixos'&&Math.abs((s[k]||0)-t[k])>1e-9)dif.push([id,k,s[k]||0,t[k],jo])
  }
  assert.equal(dif.length,0,dif.length+' diferenças: '+JSON.stringify(Object.entries(dif.reduce((o,d)=>(o[d[1]]=(o[d[1]]||0)+1,o),{})))+' '+JSON.stringify(dif.slice(0,6)));assert.deepEqual(j.erros,[])
  ok(L.length+' peças (todos os graus, com marcas sorteadas, e os Ecos): a tela e o servidor dão o mesmo número')
 }finally{await j.fechar()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,1600));process.exit(1)})
