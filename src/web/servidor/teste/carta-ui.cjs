// Ranking e carta do herói pela tela (ranking.js, carta.js), no jogo de verdade contra o servidor local: pódio, lista, filtro, a carta de quem se toca,
// a própria, a imagem que se salva (1080 × 1344), quantos pedidos saem, as janelas em sete telas e nas cinco línguas.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.'
;(async()=>{
 const j=await iniciar({}),p=j.pagina,sql=(q,v)=>j.banco.sql(q,v);p.setDefaultTimeout(12000)
 const pedidos=op=>j.trafego.filter(t=>t.fn==='rp_guilda'&&t.op===op).length,pronta=()=>p.waitForFunction(()=>document.querySelector('.ca-folha canvas')?.width>10)
 try{
  await j.entrar(p,'mage')
  const eu=j.contas[0].id,classes=['glad','arch','viking','mage','pyro','clerig','dwarf','monk'],pets=[null,'dragao','cerbero','fenix']
  const pecas=await p.evaluate(cs=>cs.map(c=>{const o={};for(const s of ['helmet','chest','hands','legs','boots','weapon','offhand','neck','ring']){const i=Armory.entries.filter(i=>i.slot===s&&(!i.allowed||i.allowed.includes(c))).pop();if(i)o[s]=i.id}return o}),classes)
  for(let k=0;k<60;k++){const u=await j.banco.usuario(),c=classes[k%8],eq={...pecas[k%8]};if(k%3===0&&eq.helmet)eq.helmet+='~5'
   await sql(`insert into ${P}world_accounts(user_id,active,data,saved_at) values($1,$2,$3::jsonb,now())`,[u.id,c,JSON.stringify({nick:'Jogador '+k,characters:{[c]:{nick:k===7?'Ygór o Último Só':'Jogador '+k,level:200-k*3,xp:k,gold:1,equipment:eq,starKeys:{equipment:{weapon:'a'+k}},joias:{['a'+k]:{s:3,p:['joia-crit-2']}},...(pets[k%4]?{pets:{tem:[pets[k%4]],ativo:pets[k%4]}}:{})}}})])}
  await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,mage}',(data->'characters'->'mage')||$2::jsonb),saved_at=clock_timestamp(),rev=rev+1 where user_id=$1`,[eu,JSON.stringify({equipment:pecas[3],pets:{tem:['fenix'],ativo:'fenix'}})]);await sql(`select ${P}ranking_atualizar(true)`)
  // Nível, Poder e filtro.
  await p.click('#gd-rank');await p.waitForSelector('.rk-linha');assert.equal(await p.locator('.rk-lugar').count(),3);assert.equal(await p.locator('.rk-linha').count(),47)
  assert.equal(await p.locator('.rk-l1 bdi').first().textContent(),'Jogador 0');assert.match(await p.locator('#rp-ranking footer .rk-quem').innerText(),/Aurora[\s\S]*#\d+ em nível/)
  await p.locator('.rk-abas button').nth(1).click();await p.waitForFunction(()=>/em Poder/.test(document.querySelector('#rp-ranking footer')?.textContent));const n=pedidos('ranking')
  await p.locator('.rk-abas button').first().click();await p.waitForFunction(()=>/em nível/.test(document.querySelector('#rp-ranking footer')?.textContent));assert.equal(pedidos('ranking'),n,'voltar para a aba não pede de novo')
  await p.selectOption('.rk-abas select','dwarf');await p.waitForFunction(()=>document.querySelectorAll('.rk-linha').length<10&&document.querySelector('.rk-linha'));assert(await p.evaluate(()=>[...document.querySelectorAll('.rk-linha .rk-quem small')].every(x=>x.textContent.startsWith('Anão'))));await p.selectOption('.rk-abas select','')
  for(const k of [2,3]){await p.locator('.rk-abas button').nth(k).click();await p.waitForFunction(()=>/Ninguém pontuou/.test(document.querySelector('#rp-ranking').textContent))}
  await p.locator('.rk-abas button').first().click();await p.waitForSelector('.rk-linha')
  console.log('ok nível, Poder, classe e GvG')
  // A carta de outro: um pedido, nada de salvar, e a peça tocada aparece embaixo.
  const c0=pedidos('carta');await p.locator('.rk-linha').nth(4).click();await pronta();assert.equal(pedidos('carta'),c0+1);assert.match(await p.locator('.ca-folha canvas').getAttribute('aria-label'),/^Ygór o Último Só · Monge · Nível 179 · Poder [\d.]+$/)
  assert.equal(await p.locator('.ca-acoes').count(),0);await p.locator('.ca-casa').nth(5).click();const nota=await p.locator('.ca-nota').textContent();assert(nota.includes(await p.evaluate(id=>Armory.book.get(id).name,pecas[7].weapon))&&/Jóias/.test(nota),nota)
  await p.click('#rp-carta [data-fechar]');await p.locator('.rk-linha').nth(4).click();await pronta();assert.equal(pedidos('carta'),c0+1,'a mesma carta não pede de novo');await p.click('#rp-carta [data-fechar]')
  // A minha, e a imagem.
  await p.evaluate(()=>{const c=URL.createObjectURL;URL.createObjectURL=b=>{window.__b=b;return c.call(URL,b)};const k=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__nome=this.download;else k.call(this)}})
  await p.locator('#rp-ranking footer .gd-ok').click();await pronta();await p.locator('.ca-acoes .gd-ok').click();await p.waitForFunction(()=>window.__nome)
  const im=await p.evaluate(async()=>{const i=await createImageBitmap(window.__b),c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let vazio=0;const cores=new Set();for(let k=0;k<d.length;k+=4*97){if(d[k+3]<255)vazio++;cores.add(d[k]<<16|d[k+1]<<8|d[k+2])}return {nome:window.__nome,tipo:window.__b.type,w:i.width,h:i.height,vazio,cores:cores.size,kb:window.__b.size>>10}})
  assert.equal(im.nome,'rupterya-aurora.png');assert.equal(im.tipo,'image/png');assert.deepEqual([im.w,im.h],[1080,1344]);assert(im.cores>200&&im.vazio<40&&im.kb<2500,JSON.stringify(im));console.log('ok carta de outro, a minha e a imagem · '+im.kb+' KB')
  await p.click('#rp-carta [data-fechar]')
  // Sete telas e cinco línguas: nada sai da janela, nada sobra em português.
  for(const [w,h] of [[1366,768],[1366,641],[1280,720],[1920,1080],[390,844],[360,640],[844,390]])for(const l of w===390||h===768?['pt','en','es','ru','zh']:['ru']){
   await p.setViewportSize({width:w,height:h});await p.evaluate(l=>RPIdioma.trocar(l),l);await p.evaluate(()=>RPRanking.abrir('poder'));await p.waitForSelector('.rk-linha');await p.evaluate(()=>RPCarta.abrir());await pronta();await p.waitForTimeout(120)
   const m=await p.evaluate(()=>{const r=[],fora=(d,q,e,n)=>{const a=e.getBoundingClientRect();if(a.width&&(a.left<q.left-1||a.right>q.right+1))r.push(n)};for(const s of ['#rp-ranking','#rp-carta']){const d=document.querySelector(s),q=d.getBoundingClientRect();if(q.left<-1||q.top<-1||q.right>innerWidth+1||q.bottom>innerHeight+1)r.push(s+' fora da tela');const rola=d.querySelector('.gd-corpo')||d;if(rola.scrollWidth>rola.clientWidth+1||d.scrollWidth>d.clientWidth+1)r.push(s+' rola de lado');for(const e of d.querySelectorAll('button,footer,.rk-pe,.ca-nota,canvas'))fora(d,q,e,s+' '+(e.className||e.nodeName))}
    const c=document.querySelector('.ca-folha canvas').getBoundingClientRect();if(c.height<238||Math.abs(c.width/c.height-270/336)>.01)r.push('carta '+c.width+'x'+c.height);if(innerHeight>480&&document.querySelector('#rp-carta').scrollHeight>document.querySelector('#rp-carta').clientHeight+1)r.push('carta rola');return [r,[...RPIdioma.falta].filter(t=>/carta|ranking|imagem|Compart|em n[ií]vel|em Poder|filtro/i.test(t)&&!/\.png$|Ygór/.test(t))]})
   assert.deepEqual(m,[[],[]],w+'x'+h+' '+l);await p.click('#rp-carta [data-fechar]');await p.click('#rp-ranking [data-fechar]')
  }
  console.log('ok sete telas e cinco línguas')
  assert.deepEqual(j.erros,[]);console.log('Carta e ranking na tela OK')
 }catch(e){console.error(String(e.stack||e).slice(0,1500),j.erros.slice(0,3));await p.screenshot({path:'/tmp/carta-falha.png',timeout:60000}).catch(()=>{});process.exitCode=1}finally{await j.fechar()}
})()
