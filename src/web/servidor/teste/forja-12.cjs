// Teste autocontido. Conta temporária no PGlite e cliente compilado no Chromium.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',C=require('../../forja.json'),foto=process.env.FOTOS
const base='arma-novica-de-kadesh-ael',tag='a'.repeat(24)
const jo={s:2,p:[],a:{crit:3,roubo:2,bonus:{holy:20}},en:{q:2,l:[{k:'critdano',r:0,v:8},{k:'habilidade',r:0,v:4}]}}
;(async()=>{
 const j=await iniciar({trancar:true,tela:{width:1366,height:800}}),q=j.pagina,b=j.banco,sql=b.sql,um=async(s,v)=>(await sql(s,v))[0]
 try{
  const {leia,...t}=C
  assert.deepEqual((await um(`select ${P}forja_curva() c`)).c,t)
  // Os bônus de defesa começam no +7. Não ampliar penalidades nem atributos ofensivos.
  const misto={hp:100,def:5,mdef:4,resist:{dark:10,ice:-4},crit:3,bonus:{holy:20}}
  for(const [g,esperado] of [[6,{hp:108,def:5.4,mdef:4.3,resist:{dark:10.8,ice:-4},crit:3.2,bonus:{holy:22}}],
    [12,{hp:180,def:9,mdef:7.2,resist:{dark:15.5,ice:-4},crit:3.9,bonus:{holy:26}}]]){
   assert.deepEqual((await um(`select ${P}forja_afixos($1::jsonb,$2) a`,[JSON.stringify(misto),g])).a,esperado)
  }
  const migrar=()=>b.db.exec(fs.readFileSync(path.join(__dirname,'../forja-12.sql'),'utf8'))
  const resumo=async()=>um(`select count(*)::int n, sum(forja_custo) custo,sum((atributos->>'atk')::numeric) ataque from ${P}cat_itens`)
  const antes=await resumo()
  // Como na atualização de uma base existente, em que o +10 era o último grau.
  await sql(`delete from ${P}cat_itens where id ~ '~1[12]$'`)
  await sql(`update ${P}cat_itens set forja=null,forja_custo=null where id like '%~10'`)
  await migrar();await migrar();assert.deepEqual(await resumo(),antes)
  const valores=await sql(`select i.id,i.forja_custo, ${P}atributos_peca(i,$1::jsonb) a from ${P}cat_itens i where base=$2 order by length(i.id),i.id`,[JSON.stringify(jo),base])
  assert.equal(valores.length,13)
  for(const [g,i] of valores.entries()){
   assert.equal(i.forja_custo,g===12?null:1425*(g+1)**2)
   assert.equal(i.a.atk,77+Math.round(77*C.principal[g]/100))
   assert.equal(i.a.critdano,8);assert.equal(i.a.habilidade,4)
   assert.equal(i.a.bonus.holy,32+Math.round(20*(100+C.afixos[g])/100))
  }
  assert.equal(valores[12].a.crit,4.9);assert.equal(valores[12].a.roubo,2.6)
  const u=await b.usuario(),cmd=(op,v)=>u.jogo(op,v),ch='clerig'
  await cmd('join',{class_id:ch,nick:'Forja Luz'})
  await cmd('sync',{class_id:ch,x:1040,y:784,dir:3,vida:600})
  const poe=async (g,e,mochila=false)=>{
   const item=base+'~'+g
   const h={level:56,gold:1000000,bag:[...Array(3).fill('ferro-ritual'),'nucleo-de-ruptura',...(mochila?[item]:[])],
    equipment:mochila?{}:{weapon:item},starKeys:mochila?{equipment:{},bag:{4:tag}}:{equipment:{weapon:tag},bag:{}},joias:{[tag]:{...jo,e}}}
   await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,clerig}',(data->'characters'->'clerig')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify(h)])
  }
  for(const g of [10,11]){
   for(const mochila of [false,true]){
    await poe(g,100,mochila)
    const r=await cmd('forjar',mochila?{item:base+'~'+g,posicao:4}:{slot:'weapon'}),h=r.heroi
    assert(!r.erro,r.erro);assert.equal(r.detalhe.falhou,false)
    assert.equal(mochila?h.bag[0]:h.equipment.weapon,base+'~'+(g+1))
    assert.equal(h.gold,1000000-1425*(g+1)**2);assert.equal(h.bag.length,+mochila)
    if(g===11){assert.equal(h.joias[tag].r12,r.detalhe.r12);assert(r.detalhe.r12>=1&&r.detalhe.r12<=40);delete h.joias[tag].r12}
    assert.deepEqual(h.joias[tag],jo)
   }
  }
  let falhou=false
  for(let n=0;n<15&&!falhou;n++){
   await poe(11,80)
   const r=await cmd('forjar',{slot:'weapon',chance:100,grau:2}),h=r.heroi
   if(r.detalhe.falhou){
    falhou=true;assert.equal(h.gold,794800);assert.equal(h.bag.length,0);assert.equal(h.equipment.weapon,base+'~11')
    assert.deepEqual(h.joias[tag],{...jo,e:100})
   }
  }
  assert(falhou)
  await poe(12,0);assert.equal((await cmd('forjar',{slot:'weapon'})).erro,'forja_maxima')
  const vizinho=await b.usuario(),local={class_id:ch,x:1040,y:784,dir:3,vida:600}
  await vizinho.jogo('join',{class_id:ch,nick:'Forja Aliada'})
  for(const g of [12,11]){
   await poe(g,0);await cmd('sync',local)
   const sala=await vizinho.jogo('sync',local)
   assert.equal(sala.players.find(v=>v.id===u.id)?.forja12,g===12,'arma vista por outro jogador')
  }
  await j.entrar(q,'clerig','Forja Tela')
  const resultados=await q.evaluate(({base,tag,jo})=>{
   const antes=p.joias;p.joias={[tag]:jo}
   try{return Array.from({length:13},(_,g)=>{
    const i=Armory.book.get(base+(g?'~'+g:'')),ef=Armory.stars.effective({...i,starTag:tag})
    return {stats:ef.stats,chance:i.forge?.chance||0}
   })}finally{p.joias=antes}
  },{base,tag,jo})
  for(const [g,v] of resultados.entries()){
   assert.equal(v.chance,(C.chance[g+1]||0)/100)
   for(const k of ['atk','crit','roubo','bonus','critdano','habilidade'])assert.deepEqual(v.stats[k],valores[g].a[k],k+' +'+g)
  }
  // Sem marca individual, os afixos vêm do catálogo. Valida inclusive resistências aninhadas.
  const maximos=await sql(`select i.id,${P}atributos_peca(i,null) a from ${P}cat_itens i where i.id like '%~12' order by i.id`)
  const vistas=await q.evaluate(ids=>ids.map(id=>{
   const i=Armory.book.get(id)
   if(!i)throw Error(id)
   return {s:Armory.stars.effective(i).stats,keys:Object.keys(i.afixos||{})}
  }),maximos.map(i=>i.id))
  assert(maximos.length>400)
  for(const [n,{id,a}] of maximos.entries()){
   const {s,keys}=vistas[n]
   for(const k of new Set([...keys,'atk','def','mdef','hp','mp','crit']))
    assert.deepEqual(s[k]??0,a[k]??0,id+' / '+k)
  }
  console.log(maximos.length+' peças +12 conferidas no cliente e no banco local.')
  const preparar=async g=>{
   const controle=j.contas[0]
   const h={level:56,gold:1000000,equipment:{weapon:base+'~'+g},starKeys:{equipment:{weapon:tag},bag:{}},bag:['ferro-ritual','ferro-ritual','ferro-ritual','nucleo-de-ruptura'],joias:{[tag]:jo}}
   await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,clerig}',(data->'characters'->'clerig')||$2::jsonb),rev=rev+1 where user_id=$1`,[controle.id,JSON.stringify(h)])
   await q.waitForFunction(g=>String(rupteryaRPG.equipment().weapon).split('@')[0].endsWith('~'+g),g,{timeout:15000})
   await q.evaluate(()=>{document.querySelector('#kt-encanto')?.close();Armory.oficios.abrir('forja',{slot:'weapon'})})
   await q.waitForTimeout(350)
  }
  for(const g of [11,12]){
   await preparar(g);assert.equal(await q.evaluate(()=>p.forja12),g===12)
   if(g===11){
    assert.equal(await q.locator('.of-chance b').innerText(),'5%')
    assert.equal(await q.locator('.of-afixos').innerText(),'Afixos +30%')
    assert.match(await q.locator('.of-ganho').innerText(),/\+6/)
   }else{
    assert.match(await q.locator('.of-vazia').innerText(),/\+12/)
    assert(await q.locator('.of-encaixe .rp-arma-12').count())
   }
   for(const [tela,width,height] of [['pc',1366,800],['celular',390,844]]){
    await q.setViewportSize({width,height});await q.waitForTimeout(280)
    if(foto)await q.screenshot({path:foto+'-'+tela+'-'+g+'.png'})
   }
   await q.setViewportSize({width:1366,height:800})
  }
  assert.deepEqual(j.erros,[])
  console.log('Forja +12 OK · migração e reaplicação, chance, custo, corpo, mochila, falha, energia, afixos, magia e telas.')
 }finally{await j.fechar()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,1050));process.exit(1)})
