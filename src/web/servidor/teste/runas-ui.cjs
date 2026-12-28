// Runas do Caderno pela tela (runas.js, caderno.js), no jogo de verdade contra o servidor local: os pontos da tela batem com os do banco em todo monstro,
// comprar, melhorar, trocar e tirar pelos botões, a ficha da tela igual à do servidor, o golpe na caçada e a janela em sete telas e cinco línguas.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',C=require('../../runas.json')
;(async()=>{
 const j=await iniciar({}),p=j.pagina,sql=(q,v)=>j.banco.sql(q,v);p.setDefaultTimeout(12000)
 try{
  await j.entrar(p,'mage');const eu=j.contas[0].id,ver=async()=>{const [r]=await sql(`select ${P}caderno_ver($1,'mage') v`,[eu]);await p.evaluate(v=>RPCaderno.receber(v),r.v)}
  const pagina=(k,n)=>sql(`insert into ${P}caderno values($1,'mage',$2,$3) on conflict(user_id,heroi,criatura) do update set n=excluded.n`,[eu,k,n])
  // Pontos: cada monstro com página, um por um, tela e banco.
  const ids=await p.evaluate(()=>Object.keys(MOB_TYPES).filter(RPCaderno.temPagina)),banco={};assert(ids.length>100,'páginas: '+ids.length)
  for(const id of ids){await sql(`delete from ${P}caderno where user_id=$1`,[eu]);await pagina(id,99999);const [r]=await sql(`select ${P}caderno_pontos($1,'mage') n`,[eu]);banco[id]=r.n}
  assert.deepEqual(await p.evaluate(l=>Object.fromEntries(l.map(id=>[id,[1,2,3,4].reduce((s,g)=>s+RPRunas.doGrau(id,g),0)])),ids),banco);const total=Object.values(banco).reduce((a,v)=>a+v,0),tudo=14*C.custo.reduce((a,v)=>a+v,0);console.log('ok pontos de '+ids.length+' monstros iguais no banco · o caderno inteiro dá '+total+', todas as runas custam '+tudo);assert(total>=tudo*.8,'dá para ter quase todas')
  // A loja: sem pontos, comprar, melhorar, encher as vagas, trocar, tirar.
  await sql(`delete from ${P}caderno where user_id=$1`,[eu]);await pagina('w_skeleton',150);await ver();const conta=()=>p.evaluate(()=>[RPRunas.ganhos(),RPRunas.saldo(),RPRunas.vagas(),RPRunas.usa(),p.runas?.tem||{}]),clica=async(id,nome)=>{await p.evaluate(id=>document.querySelector('[data-runa='+id+']').click(),id);await p.locator('.ru-pe button',{hasText:nome}).click();await p.waitForFunction(()=>![...document.querySelectorAll('.ru-pe button')].some(b=>b.disabled&&!b.title))}
  await p.evaluate(()=>RPCaderno.abrir('runas'));await p.waitForSelector('.ru-carta');assert.equal(await p.locator('.ru-carta').count(),14);assert.deepEqual((await conta()).slice(0,3),[12,12,1]);assert.equal(await p.locator('.ru-pe .gd-ok').isDisabled(),true);assert.match(await p.locator('.ru-falta').innerText(),/Faltam 8 pontos/)
  for(const k of ['inf_condenado','inf_diabrete'])await pagina(k,2000);await ver();const [g0]=await conta();assert.equal(g0,12+2*3*51);await clica('sagrada','Comprar');assert.deepEqual((await conta())[3],['sagrada']);await clica('sagrada','Melhorar');assert.deepEqual((await conta())[4],{sagrada:2})
  await clica('mira','Comprar');await clica('fogo','Comprar');assert.deepEqual((await conta()).slice(2,4),[2,['sagrada','mira']]);assert.equal((await conta())[1],g0-C.custo[0]*3-C.custo[1]);assert.equal(await p.locator('.ru-vaga:not(.ru-livre):not(.ru-fechada) .ru-arte').count(),2)
  await p.evaluate(()=>document.querySelector('[data-runa=fogo]').click());await p.locator('.ru-pe button',{hasText:/^Usar$/}).click();await p.locator('.ru-troca .ru-vaga').first().click();await p.waitForFunction(()=>RPRunas.usa().includes('fogo'));assert.deepEqual((await conta())[3],['mira','fogo']);await clica('fogo','Parar de usar');assert.deepEqual((await conta())[3],['mira']);await clica('fogo','Usar');console.log('ok comprar, melhorar, trocar e tirar')
  // A ficha da tela é a do servidor.
  const igual=async q=>{const [r]=await sql(`select ficha f from ${P}combate where user_id=$1`,[eu]),t=await p.evaluate(()=>{const s=rupteryaRPG.stats();return {crit:s.crit,passiva:s.passiva}});assert.equal(t.crit,r.f.crit,q);assert.equal(+(t.passiva||0).toFixed(3),+(+(r.f.passiva||0)).toFixed(3),q);return r.f};const f=await igual('fogo e mira');assert.deepEqual(f.runas.map(r=>r.k),['fogo'])
  await clica('mana','Comprar');await clica('mira','Parar de usar');await clica('mana','Usar');const f2=await igual('mana');assert(await p.evaluate(()=>rupteryaRPG.stats().star.mana>0));assert(f2.regen>f.regen);console.log('ok a ficha da tela é a do servidor')
  // Monstro imune ao golpe do herói, mas não à runa: o golpe segue para o servidor.
  assert.deepEqual(await p.evaluate(()=>{const m=(id)=>({id,cfg:{}}),im=Object.keys(rupteryaRPG.monsterTypes).find(k=>(rupteryaRPG.monsterTypes[k].resist?.fire||0)>=100);return [RPRunas.fere(m('w_skeleton')),im?RPRunas.fere(m(im)):false]}),[true,false])
  await p.keyboard.press('Escape')
  // Na sala do chefe, sozinho: a resposta do servidor chega à tela, com o número e o estouro da runa.
  await sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`);await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,mage,level}','120'),rev=rev+1 where user_id=$1`,[eu]);await p.evaluate(()=>{p.level=120;window.__b=[];const o=RPRunas.bate;RPRunas.bate=(m,k,n)=>{__b.push([!!m&&m===Salas.boss(),k,n]);return o(m,k,n)}})
  await p.evaluate(()=>Salas.open('w_gryphon'));await p.waitForSelector('#sl-solo:enabled');await p.click('#sl-solo');await p.waitForFunction(()=>Salas.active());await p.evaluate(()=>{const m=Salas.boss();place(p,m.gx-3,m.gy);window.__v=setInterval(()=>{p.hp=p.maxhp;p.mp=p.maxmp},50);pick(m,true)})
  await p.waitForFunction(()=>__b.length>0,null,{timeout:25000});const [t]=await p.evaluate(()=>__b);assert.equal(t[0],true);assert.equal(t[1],'fogo');assert(t[2]>0);await p.evaluate(()=>{clearInterval(__v);target=null;auto=false;Salas.exit()});await p.waitForFunction(()=>!Salas.active());console.log('ok a runa bate no chefe da sala: '+t[2])
  // Sete telas e cinco línguas: nada sai da janela, nada sobra em português, e toda runa abre.
  for(const [w,h] of [[1366,768],[1366,641],[1280,720],[1920,1080],[390,844],[360,640],[844,390]])for(const l of w===390||h===768?['pt','en','es','ru','zh']:['ru']){
   await p.setViewportSize({width:w,height:h});await p.evaluate(l=>RPIdioma.trocar(l),l)
   const r=await p.evaluate(async()=>{const r=[];RPCaderno.abrir('runas');const d=document.querySelector('#rp-caderno'),q=d.getBoundingClientRect(),X=d.querySelector('.gd-x,.of-x,[aria-label=Fechar],header button:last-child').getBoundingClientRect();if(X.right>q.right||X.width<20)r.push('fechar');if(d.scrollWidth>d.clientWidth+1)r.push('larga')
    for(const id of Object.keys(RPRunas.C.runas)){d.querySelector('[data-runa='+id+']').click();await new Promise(k=>setTimeout(k,0));const F=d.querySelector('.cd-pagina'),v=F.getBoundingClientRect();if(!v.width)r.push(id+' fechada');for(const e of F.querySelectorAll('*')){const a=e.getBoundingClientRect();if(a.width&&(a.left<v.left-1||a.right>v.right+1)){r.push(id+' '+e.className);break}}d.classList.remove('cd-vendo')}
    const S=d.querySelector('.cd-lista'),v=S.getBoundingClientRect();for(const e of S.querySelectorAll('*')){const a=e.getBoundingClientRect();if(a.width&&(a.left<v.left-1||a.right>v.right+1)){r.push('lista '+e.className);break}}return r})
   assert.deepEqual(r,[],w+'x'+h+' '+l);if(l!=='pt'){const t=await p.evaluate(()=>{const o=[],w=document.createTreeWalker(document.querySelector('#rp-caderno'),4);for(let n=w.nextNode();n;n=w.nextNode())o.push(n.data);return o.join('|')});assert(!/pontos|Melhorar|segundos|Fere mais|Em uso|Caça\b|do seu ataque|monstros/.test(t.replace(/puntos/g,'')),l+': '+t.slice(0,900))}
   await p.evaluate(()=>document.querySelector('#rp-caderno').close())}
  console.log('ok sete telas e cinco línguas');assert.deepEqual(j.erros,[]);console.log('Runas na tela OK')
 }catch(e){console.error(String(e.stack||e).slice(0,1800),j.erros.slice(0,3));await p.screenshot({path:'/tmp/runas-falha.png',timeout:60000}).catch(()=>{});process.exitCode=1}finally{await j.fechar()}
})()
