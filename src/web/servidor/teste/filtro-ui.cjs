// O filtro item por item pela tela (filtro-caca.js), no jogo de verdade contra o servidor local. Sem VIP: vê e não muda. Com VIP: tudo o que cai nesta hunt
// está na lista, tocar deixa no chão, Épico pede dois toques, o grupo nunca leva Épico, a busca acha, o servidor guarda, o monstro paga sem o deixado, e outro
// aparelho abre com a mesma lista. Sem pedido periódico. Computador; com CELULAR=1, celular em pé e deitado.  node servidor/teste/filtro-ui.cjs
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',HUNT=33,cel=!!process.env.CELULAR,onde=cel?'celular':'computador'
;(async()=>{
 const j=await iniciar(cel?{tela:{width:390,height:844,celular:true,escala:2}}:{tela:{width:1280,height:720}}),p=j.pagina,sql=(q,v)=>j.banco.sql(q,v),um=async(q,v)=>(await sql(q,v))[0];p.setDefaultTimeout(12000)
 const caso=t=>console.log('ok',onde,'·',t),toca=l=>cel?l.tap():l.click(),linha=id=>p.locator(`#kt-encanto .fc-item[data-id="${id}"]`),st=()=>p.locator('.of-filtro .of-st').textContent(),grupo=(g,t)=>p.locator(`.fc-grupo[data-grupo=${g}] button`,{hasText:t})
 const ate=async(f,q,ms=12000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await f())return;await p.waitForTimeout(80)}throw Error('esperou demais: '+q)}
 const conta=()=>j.contas[0].id,lista=async(h='glad')=>(await um(`select deixa from ${P}filtros where user_id=$1 and heroi=$2`,[conta(),h]))?.deixa||null,pedidos=()=>j.trafego.filter(t=>t.op==='filtro')
 const salvou=()=>ate(async()=>/^Salvo/.test(await st()),'salvar'),ids=()=>p.evaluate(()=>[...document.querySelectorAll('#kt-encanto .fc-item')].map(b=>b.dataset.id))
 const vaiCacar=async()=>{await p.evaluate(h=>Frontier.go(h),HUNT);await p.waitForFunction(h=>Frontier.huntAt(p)?.id===h,HUNT,{polling:100})}
 const abre=async()=>{await p.evaluate(()=>{if(!document.querySelector('.fc-abre')?.checkVisibility())document.querySelector('#rp-farm-estilo').click()});const b=p.locator('#rp-filtro .fc-abre');await b.scrollIntoViewIfNeeded();await toca(b);await p.waitForSelector('#kt-encanto.of-filtro[open] .fc-item')}
 const fecha=async()=>{await toca(p.locator('.of-filtro .of-x'));await p.waitForSelector('#kt-encanto[open]',{state:'hidden'})}
 const cabe=async q=>{const m=await p.evaluate(()=>{const d=document.querySelector('#kt-encanto').getBoundingClientRect(),R=document.querySelector('.fc-rola'),c=[...document.querySelectorAll('#kt-encanto :is(.fc-item,.fc-atalho,.fc-so,.of-x,select,input)')].map(b=>b.getBoundingClientRect()).filter(r=>r.width);return {fora:d.left<-1||d.top<-1||d.right>innerWidth+1||d.bottom>innerHeight+1,lado:R.scrollWidth-R.clientWidth,menor:Math.min(...c.map(r=>r.height)),saem:c.filter(r=>r.left<d.left||r.right>d.right).length,rola:R.clientHeight}})
  assert(!m.fora&&m.lado<=1&&!m.saem&&m.menor>=32&&m.rola>=120,q+': '+JSON.stringify(m))}
 try{
  await j.entrar(p,'glad','Rupttor');await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||'{"level":70}'),rev=rev+1 where user_id=$1`,[conta()]);await p.waitForFunction(()=>p.level===70);await vaiCacar()

  // ── Sem VIP
  await abre();await ate(async()=>/do VIP/.test(await p.locator('.fc-aviso').innerText()),'aviso do VIP');const antes=await ids();assert(antes.length>40)
  await toca(linha('ferro-ritual'));assert.match(await st(),/Só VIP/);assert.equal(await linha('ferro-ritual').getAttribute('aria-checked'),'true');await toca(grupo('joia','Deixar'));await p.waitForTimeout(1300);assert.equal(await lista(),null);assert.deepEqual(pedidos().map(t=>t.corpo.acao),['ver'],'só um pedido, para ver');await cabe('sem VIP');caso('sem VIP: vê '+antes.length+' itens e não muda nada')

  // ── Ganhou o VIP com a janela aberta
  await sql(`select ${P}vip_dar($1,1,'teste')`,[conta()]);const vip=Number((await um(`select ${P}vip_ver($1) v`,[conta()])).v);await p.evaluate(v=>RPVip.receber(v),vip);await ate(()=>p.locator('.fc-aviso').isHidden(),'o aviso sumir')
  // O que o servidor solta nesta hunt está todo na lista, e o servidor aceita a lista toda.
  const kinds=await p.evaluate(h=>[...new Set(Armory.fontes.mundo().hunts.find(z=>z.id===h).spawns.map(a=>a[1]))],HUNT);assert(kinds.length>=2)
  const area=(await um(`select hy/64 a from ${P}olimpo_spawns where kind=$1 limit 1`,[kinds[0]])).a,base={level:70,xp:0,gold:0,pots:0,bag:[],equipment:{},starKeys:{equipment:{},bag:{}},joias:{}},cai=new Set()
  for(const k of kinds)for(const grau of [0,1,2,3,4])for(const x of await j.banco.como(j.contas[0],`select distinct i from generate_series(1,500) g cross join lateral ${P}premiar($1::jsonb||jsonb_build_object('kills',g),'{}'::jsonb,'glad','{"espacos":90,"mp":100}',$2,$3,$4,1,false,'caca',null) q cross join lateral jsonb_array_elements_text(q.premio->'itens') i`,[JSON.stringify(base),k,area,grau]))cai.add(x.i)
  const pode=new Set((await um(`select ${P}filtro_pode($1) v`,[[...cai]])).v),tela=new Set(await ids());assert(pode.size>60);assert.deepEqual([...pode].filter(x=>!tela.has(x)),[],'cai aqui e não está na lista');for(const f of ['naHunt','nasHunts']){const l=await p.evaluate(([f,h])=>[...Armory.fontes[f](Armory.fontes.mundo().hunts.find(z=>z.id===h))],[f,HUNT]);assert.equal((await um(`select cardinality(${P}filtro_pode($1)) n`,[l])).n,l.length,f+': o servidor aceita tudo')}
  caso(`os ${pode.size} itens que o servidor soltou nesta hunt estão na lista de ${tela.size}`)

  // ── Tocar deixa; o servidor guarda; tocar de novo pega
  await toca(linha('ferro-ritual'));assert.equal(await linha('ferro-ritual').getAttribute('aria-checked'),'false');assert.equal(await linha('ferro-ritual').locator('.fc-sim').textContent(),'Deixa');await salvou();assert.deepEqual(await lista(),['ferro-ritual'])
  const epica=await p.locator('.fc-grupo[data-grupo=r3] .fc-item').first().getAttribute('data-id');await linha(epica).scrollIntoViewIfNeeded();await toca(linha(epica));assert.equal(await linha(epica).getAttribute('aria-checked'),'true');assert.equal(await linha(epica).locator('.fc-sim').textContent(),'Deixar?');await toca(linha(epica));assert.equal(await linha(epica).getAttribute('aria-checked'),'false');await salvou();assert.deepEqual(await lista(),[epica,'ferro-ritual'].sort())
  await linha(epica).scrollIntoViewIfNeeded();await toca(linha(epica));await salvou();assert.deepEqual(await lista(),['ferro-ritual']);caso('um toque deixa no chão, Épico pede dois, e tocar de novo volta a pegar')
  const j3=await p.evaluate(()=>[...document.querySelectorAll('.fc-grupo[data-grupo=joia] .fc-item')].map(b=>[b.dataset.id,+/-(\d)$/.exec(b.dataset.id)[1]]));assert(j3.some(x=>x[1]===3));for(let i=1;i<j3.length;i++)if(j3[i][0].replace(/-\d$/,'')===j3[i-1][0].replace(/-\d$/,''))assert(j3[i][1]>j3[i-1][1],'cada cor junta, da menor para a maior')
  await toca(grupo('joia','Deixar até Raro'));await salvou();let L=await lista();assert.deepEqual(L.filter(x=>x.startsWith('joia-')).sort(),j3.filter(x=>x[1]<3).map(x=>x[0]).sort(),'o grupo não leva o Épico');assert(await grupo('joia','Deixar até Raro').isDisabled());assert.equal(await p.locator('.fc-grupo[data-grupo=r3] button',{hasText:/^Deixar/}).count(),0,'peças épicas não têm botão de grupo');caso('o botão do grupo deixa até Raro')
  // ── Busca, só o que fica no chão, e todas as hunts
  await toca(p.locator('.fc-so'));assert.deepEqual((await ids()).sort(),[...L].sort());await toca(p.locator('.fc-so'));await p.fill('#fc-busca','joia pequena');let b=await ids();assert(b.length&&b.every(x=>/^joia-.+-1$/.test(x)));await p.fill('#fc-busca','zzzz');assert.equal((await ids()).length,0);assert.match(await p.locator('.fc-rola').innerText(),/Nada com esse nome/);await p.fill('#fc-busca','')
  await p.selectOption('#fc-onde','');assert((await ids()).length>tela.size);await p.selectOption('#fc-onde',String(HUNT));await toca(grupo('joia','Pegar tudo'));await salvou();assert.deepEqual(await lista(),['ferro-ritual']);await cabe('com VIP');caso('busca, "No chão" e todas as hunts')
  if(cel){await p.setViewportSize({width:844,height:390});await p.waitForTimeout(400);await cabe('deitado');await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);caso('cabe em pé e deitado')}

  // ── O monstro paga sem o deixado, e a janela conta
  const s=await um(`select i,kind from ${P}olimpo_spawns where kind=any($1) order by i limit 1`,[kinds]),loot=(await um(`select item from ${P}cat_espolio where criatura=$1 order by chance desc limit 1`,[s.kind])).item;await sql(`update ${P}cat_espolio set chance=1 where criatura=$1 and item=$2`,[s.kind,loot])
  await linha(loot).scrollIntoViewIfNeeded();await toca(linha(loot));await salvou();const bolsa=async()=>(await j.personagem(0,'glad')).bag.filter(x=>x===loot).length,tinha=await bolsa()
  for(let g=1;g<=5;g++)await sql(`insert into ${P}olimpo_shares(owner_id,hero,spawn,generation,fraction,ts,risk) values($1,'glad',$2,$3,1,clock_timestamp(),false)`,[conta(),s.i,900+g])
  await ate(async()=>+(/caçada: (\d+)/.exec(await p.locator('.fc-chao').textContent())||[])[1]>=5,'contar o que ficou no chão');assert.equal(await bolsa(),tinha);assert.equal(await p.evaluate(id=>rupteryaRPG.bag().filter(x=>x===id).length,loot),tinha);await fecha();assert.match(await p.locator('#rp-filtro .fc-diz').innerText(),/Fica no chão: 2 itens/);caso('o monstro paga sem o deixado, e a janela conta quantos ficaram')

  // ── Fechar logo depois de tocar não perde a mudança; sem pedido à toa
  await abre();await toca(linha('selo-comum'));await fecha();await ate(async()=>(await lista()).includes('selo-comum'),'salvar ao fechar');const n=pedidos().length;await p.waitForTimeout(6000);assert.equal(pedidos().length,n,'parado, não pede nada');assert.equal(pedidos().filter(t=>t.corpo.acao==='ver').length,1)
  // ── Outro aparelho: nada guardado no navegador, e a mesma lista
  await p.evaluate(()=>localStorage.clear());await p.reload();await j.entrar(p,'glad');await vaiCacar();await abre();await ate(async()=>await linha('ferro-ritual').getAttribute('aria-checked')==='false','a lista do servidor');assert.deepEqual((await p.evaluate(()=>[...RPFiltro.deixa()])).sort(),['ferro-ritual','selo-comum',loot].sort());caso('guarda ao fechar, não pede nada parado, e em outro aparelho a lista é a mesma')
  // ── O VIP acabou: volta a pegar tudo, com a lista guardada
  await sql(`select ${P}vip_tirar($1)`,[conta()]);await p.evaluate(()=>RPVip.receber(null));await ate(async()=>/VIP acabou/.test(await p.locator('.fc-aviso').innerText()),'aviso do fim');await toca(linha('selo-comum'));assert.equal((await lista()).length,3);caso('sem VIP de novo: avisa e guarda a lista')
  assert.deepEqual(j.erros,[]);console.log('Filtro de itens na tela OK ·',onde)
 }catch(e){console.error(e);await p.screenshot({path:`/tmp/filtro-ui-${onde}.png`,timeout:60000}).catch(()=>{});process.exitCode=1}finally{await j.fechar()}
})()
