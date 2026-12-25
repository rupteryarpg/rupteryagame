// As janelas do Ferreiro, da bolsa trancada e do depot depois de cada toque (aviso, confirmação, pergunta, ficha), em cinco línguas e seis tamanhos
// de tela: nada cortado, nada fora do botão, nada por cima de nada. Nasceu da revisão de 24/12/2026, que achou em espanhol e em russo, e só depois do
// toque, o que os outros testes não viam.
//   r.sh servidor/teste/janelas-ui.cjs [pt,en,es,ru,zh] [1280x720,390x844,...]     FOTOS=<pasta>: guarda uma foto de cada momento
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',FOTOS=process.env.FOTOS
const LOCAL={pt:'pt-BR',en:'en-US',es:'es-ES',ru:'ru-RU',zh:'zh-CN'},[,,ls='pt,en,es,ru,zh',ts='1280x720,1366x768,390x844,360x640,844x390,667x375']=process.argv
// Devolve o que está errado na janela aberta por cima. Quem rola só responde pela largura: o que passa da altura se vê rolando.
function confere(){
 const d=[...document.querySelectorAll('dialog[open],#vt:not([hidden])>section')].pop();if(!d)return ['sem janela'];
 const ruim=[],F=1.5,q=d.getBoundingClientRect(),b={l:q.left+d.clientLeft,t:q.top+d.clientTop};b.r=b.l+d.clientWidth;b.b=b.t+d.clientHeight
 const vis=e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return c.visibility!=='hidden'&&c.display!=='none'&&r.width>1&&r.height>1&&!e.closest('[hidden]')}
 const nome=e=>(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).join('.'):e.tagName.toLowerCase())+' "'+(e.textContent||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,34)+'"'
 if(q.left<-1||q.top<-1||q.right>innerWidth+1||q.bottom>innerHeight+1)ruim.push('janela fora da tela')
 const area=e=>{let a={...b};for(let x=e.parentElement;x&&x!==d.parentElement;x=x.parentElement){const o=getComputedStyle(x);if(o.overflowY==='auto'||o.overflowY==='scroll'){const r=x.getBoundingClientRect();return {rola:x,l:r.left+x.clientLeft,r:r.left+x.clientLeft+x.clientWidth,t:r.top+x.clientTop,b:r.top+x.clientTop+x.clientHeight}}if(x===d)break}return a}
 // Onde está a letra de `e`: só o texto dele mesmo, na largura; na altura vale a caixa, porque a da fonte é mais alta que o desenho da letra.
 const letra=e=>{let l=1e9,r=-1e9;for(const n of e.childNodes)if(n.nodeType===3&&n.data.trim()){const g=document.createRange();g.selectNode(n);const q=g.getBoundingClientRect();if(q.width){l=Math.min(l,q.left);r=Math.max(r,q.right)}}const c=e.getBoundingClientRect();return {left:l,right:r,top:c.top,bottom:c.bottom,width:Math.max(0,r-l)}}
 // 1. cada botão guarda o próprio texto e desenho
 for(const e of d.querySelectorAll('button'))if(vis(e)){const r=e.getBoundingClientRect();for(const x of [...e.childNodes]){const s=x.nodeType===3?x.data.trim()&&(()=>{const g=document.createRange();g.selectNode(x);return g.getBoundingClientRect()})():x.nodeType===1&&vis(x)&&getComputedStyle(x).position!=='absolute'&&x.getBoundingClientRect();if(s&&(s.left<r.left-F||s.right>r.right+F||s.top<r.top-3||s.bottom>r.bottom+3)){ruim.push('sai do botão: '+nome(e));break}}}
 // 2. cada texto dentro da moldura (e, onde rola, dentro da largura)
 const folhas=[...d.querySelectorAll('*')].filter(e=>vis(e)&&!e.closest('.al-dica,.al-fundo')&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))
 for(const e of folhas){const r=letra(e),a=area(e);if(!r.width)continue;if(r.left<a.l-F||r.right>a.r+F)ruim.push('passa da largura: '+nome(e));if(!a.rola&&(r.top<a.t-F||r.bottom>a.b+F))ruim.push('passa da altura: '+nome(e))}
 for(const s of ['.of-rola']){for(const e of d.querySelectorAll(s))if(vis(e)&&e.scrollWidth>e.clientWidth+1)ruim.push('rola de lado: '+nome(e).slice(0,40))}
 // 3. textos e botões não se cobrem
 const pecas=[...new Set([...folhas.filter(e=>!e.closest('button')),...[...d.querySelectorAll('button,input')].filter(vis)])].filter(e=>!e.closest('.al-dica,.al-fundo')),caixa=e=>{const r=e.matches('button,input')?e.getBoundingClientRect():letra(e),a=area(e);return {l:Math.max(r.left,a.l),r:Math.min(r.right,a.r),t:Math.max(r.top,a.t),b:Math.min(r.bottom,a.b)}},C=pecas.map(e=>[e,caixa(e)])
 for(let i=0;i<C.length;i++)for(let k=i+1;k<C.length;k++){const [x,p]=C[i],[y,s]=C[k];if(x.contains(y)||y.contains(x)||x.closest('h4')&&y.closest('.al-grade,.lj-grade')||y.closest('h4')&&x.closest('.al-grade,.lj-grade'))continue;const w=Math.min(p.r,s.r)-Math.max(p.l,s.l),h=Math.min(p.b,s.b)-Math.max(p.t,s.t);if(w>2.5&&h>4)ruim.push('por cima: '+nome(x)+' e '+nome(y))}
 // 4. a ficha solta, inteira dentro da moldura
 const t=d.querySelector('.al-dica');if(t){const r=t.getBoundingClientRect();if(r.left<b.l-1||r.right>b.r+1||r.top<b.t-1||r.bottom>b.b+1)ruim.push('ficha fora da moldura');if(t.scrollHeight>t.clientHeight+1&&!t.classList.contains('al-toque'))ruim.push('ficha cortada')}
 return [...new Set(ruim)].slice(0,8)
}
;(async()=>{let erros=0,vistas=0
 for(const l of ls.split(',')){
  const j=await iniciar({tela:{width:390,height:844,celular:true,escala:FOTOS?2:1,lingua:LOCAL[l]}}),p=j.pagina;p.setDefaultTimeout(12000);const sql=(q,v)=>j.banco.sql(q,v)
  try{
   await j.entrar(p,'glad','Rupttor');const u=j.contas[0].id,peca=async(onde,n)=>(await sql(`select id from ${P}cat_itens where base=id and kit and not eco and slot is not null and slot not in('bag','loot','belt','earring','bracelet') and nivel<=60 and ${onde} order by length(id) desc,md5(id) limit ${n}`)).map(x=>x.id)
   const altas=await peca('raridade>=3',12),baixas=await peca('raridade<3',9),solto=(await sql(`select l.item id from ${P}cat_espolio l join ${P}cat_itens i on i.id=l.item where i.slot is null and i.venda>0 group by 1 order by md5(l.item) limit 7`)).map(x=>x.id)
   await sql(`insert into ${P}deposito(user_id,trancados) values($1,$2) on conflict(user_id) do update set trancados=excluded.trancados`,[u,JSON.stringify(Array.from({length:60},(_,n)=>[altas[n%12],null,1,null]))])
   await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[u,JSON.stringify({level:60,gold:1069452,bag:[...altas.slice(0,8),...baixas,...solto.flatMap((x,n)=>Array([77,12,120,3,1,55,9][n]).fill(x)),...Array(46).fill('ferro-ritual'),'selo-raro','joia-fogo-1','pocao-de-mana']})])
   await p.waitForFunction(()=>p.gold===1069452);await p.waitForTimeout(1200);await p.evaluate(()=>{window.__antes=new Set(RPIdioma.falta)})
   for(const t of ts.split(',')){
    const [w,h]=t.split('x').map(Number);await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150)
    const ve=async nome=>{await p.waitForTimeout(140);vistas++;const r=await p.evaluate(confere);if(FOTOS)await p.screenshot({path:FOTOS+'/'+l+'-'+w+'-'+nome+'.png'});if(r.length){erros++;console.log(l,t,nome,'·',r.join(' · '))}},clica=s=>p.evaluate(s=>document.querySelector(s).click(),s)
    await p.evaluate(()=>Frontier.trade('w_blacksmith'));await p.waitForSelector('.vt-porta');await ve('1menu')
    await clica('.vt-porta[data-porta=vender]');await p.waitForSelector('.of-vender[open]');await ve('2vender')
    await p.evaluate(()=>{document.querySelectorAll('.lt-atalho').forEach(b=>b.click());const c=document.querySelectorAll('.of-vender .al-grade');c[0].querySelectorAll('.of-peca:not(.lt-vai)').forEach(b=>b.click());c[2]?.querySelectorAll('.of-peca').forEach(b=>b.click())});await ve('3balcao')
    await p.locator('.lt-linha .lt-ver').first().tap();await p.waitForSelector('.al-dica');await ve('4ficha');const antes=await p.evaluate(()=>document.querySelectorAll('.lt-linha').length);await p.locator('.al-fundo').tap({position:{x:9,y:120}});assert.equal(await p.locator('.al-dica,.al-fundo').count(),0);assert.equal(await p.evaluate(()=>document.querySelectorAll('.lt-linha').length),antes,'o toque que fecha a ficha não mexe no balcão')
    await clica('.lt-vende');await p.waitForSelector('.rp-cadeado-win');await ve('5pergunta');assert.equal(await p.evaluate(()=>document.querySelector('.rp-cad-lista').scrollTop),0,'a pergunta abre no começo, com as mais raras');await clica('.rp-cadeado-win .gd-acoes button:last-child')
    await clica('.lt-trava');await ve('6cadeados');await p.evaluate(()=>document.querySelector('#kt-encanto').close())
    await p.evaluate(()=>RPTrancada.abrir(()=>0));await p.waitForSelector('.of-trancada .of-peca');await ve('7bolsa');await clica('.tr-fora');await ve('8confirmar');await clica('.tr-fora');await p.waitForFunction(()=>document.querySelector('.of-trancada .of-st').textContent);await ve('9aviso');await p.evaluate(()=>document.querySelector('#kt-encanto').close())
    await p.evaluate(()=>RPDepot.abrir());await p.waitForTimeout(250);await ve('10depot');await p.evaluate(()=>[...document.querySelectorAll('.dp-lado[data-lado=mochila] .of-peca')].find(b=>+b.querySelector('.of-qtd')?.textContent>1).click());await ve('11quantos');await p.evaluate(()=>document.querySelector('#kt-encanto').close())
    await p.evaluate(()=>RPLoja.abrir('w_blacksmith'));await ve('12loja');await clica('.lj-meu');await ve('13tudo');await p.evaluate(()=>{document.querySelector('#kt-encanto').close();RPLoja.abrir('w_blacksmith','ferro-ritual')});await ve('14material');await p.evaluate(()=>{document.querySelector('#kt-encanto').close();document.querySelector('#vt-close')?.click()})
   }
   // Sem ouro, a bolsa e a loja dizem quanto falta.
   await sql(`update ${P}world_accounts set data=jsonb_set(jsonb_set(data,'{characters,glad,gold}','100'),'{characters,glad,bag}','[]'),rev=rev+1 where user_id=$1`,[u]);await p.waitForFunction(()=>p.gold===100)
   for(const [w,h] of [[390,844],[667,375]]){await p.setViewportSize({width:w,height:h});const ve=async nome=>{await p.waitForTimeout(200);vistas++;const r=await p.evaluate(confere);if(FOTOS)await p.screenshot({path:FOTOS+'/'+l+'-'+w+'-'+nome+'.png'});if(r.length){erros++;console.log(l,w+'x'+h,nome,'·',r.join(' · '))}}
    await p.evaluate(()=>RPTrancada.abrir());await p.waitForSelector('.tr-nota');await ve('16faltaouro');await p.evaluate(()=>{document.querySelector('#kt-encanto').close();RPLoja.abrir('','bico-de-jade')});await p.waitForSelector('.lj-peca .tr-nota:not([hidden])');await ve('17lojafalta');await p.evaluate(()=>document.querySelector('#kt-encanto').close())}
   await sql(`update ${P}deposito set trancados='[]' where user_id=$1`,[u]);await p.setViewportSize({width:667,height:375});await p.evaluate(()=>RPTrancada.abrir());await p.waitForSelector('.tr-vazia .lt-nada');await p.waitForTimeout(500);vistas++;const r=await p.evaluate(confere);assert(await p.locator('.of-trancada .dp-nota').isVisible(),'vazia, a bolsa diz para que serve');if(FOTOS)await p.screenshot({path:FOTOS+'/'+l+'-667-15vazia.png'});if(r.length){erros++;console.log(l,'667x375 vazia ·',r.join(' · '))}
   assert.deepEqual(j.erros,[])
   // Tudo que estas janelas mostraram tem tradução inteira: RPIdioma.falta guarda o que ficou com letra em português. O que já faltava antes de
   // abrir a primeira é do resto do jogo.
   const falta=l==='pt'?[]:await p.evaluate(()=>[...RPIdioma.falta].filter(t=>!__antes.has(t)));if(falta.length){erros++;console.log(l,'sem tradução ·',falta.slice(0,80).join(' | '))}
   console.log('ok',l)
  }catch(e){erros++;console.log(l,'FALHOU',String(e.stack||e).slice(0,700));await p.screenshot({path:'/tmp/janelas-ui-falha.png'}).catch(()=>{})}finally{await j.fechar()}
 }
 console.log(erros?'FALHOU: '+erros+' de '+vistas+' vistas com problema':'Janelas do Ferreiro, da bolsa e do depot: '+vistas+' vistas sem problema');process.exit(erros?1:0)
})()
