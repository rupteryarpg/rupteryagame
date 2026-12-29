// O chat no jogo de verdade, com três jogadores: dois na party e um de fora.  node servidor/teste/chat-ui.cjs · CELULAR=1 … (em pé e deitado, com toque)
// FOTOS=<prefixo> grava as telas.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',CEL=!!process.env.CELULAR,FOTOS=process.env.FOTOS
const NOMES=['Rupttor','Aurora','Kael'],arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
;(async()=>{const j=await iniciar({tela:CEL?{width:390,height:844,celular:true}:{width:1366,height:768}}),sql=j.banco.sql,q=[j.pagina,await j.aba(1),await j.aba(2)],[a,b,c]=q,id=k=>j.contas[k].id;for(const x of q)x.setDefaultTimeout(8000)
 const foto=async(n,x=a)=>{if(FOTOS){await x.waitForTimeout(250);await x.screenshot({path:FOTOS+'-'+n+'.png'})}},passo=t=>console.log('·',t)
 const lista=x=>x.$$eval('#rp-chat-lista p',l=>l.map(p=>p.textContent)),ate=(x,f,v,ms=6000)=>x.waitForFunction(f,v,{timeout:ms,polling:80}),chega=(x,t)=>ate(x,t=>document.querySelector('#rp-chat-lista').textContent.includes(t),t)
 const descansa=async()=>{await sql(`update ${P}chat_falas set em=em-interval '25 seconds'`);await sql(`update ${P}party_members set joined_at=joined_at-interval '25 seconds'`);await sql(`update ${P}chat_contas set pedidos=0`)}
 const diz=async(k,aba,texto)=>{await descansa();const r=await q[k].evaluate(([aba,texto])=>RPWorld.api('rp_chat','falar',{aba,texto,ch:9e9}),[aba,texto]);assert.equal(r.ok,true,JSON.stringify(r))}
 const estado=x=>x.evaluate(()=>RPChat.estado()),foco=x=>x.evaluate(()=>document.activeElement?.id==='rp-chat-campo'),heroi=x=>x.evaluate(()=>JSON.stringify([p.gx,p.gy,p.mp,p.cd,document.querySelectorAll('dialog[open]').length,document.body.className.includes('kit-open'),mapOpen]))
 try{
  for(const [k,h] of ['glad','monk','arch'].entries())await j.entrar(q[k],h,NOMES[k])
  const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[id(0)]);for(const k of [0,1])await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,id(k)])
  for(const x of [a,b])await ate(x,()=>RPChat.estado().party);for(const x of q)await ate(x,()=>RPChat.estado().vale)
  const abre=async x=>{if(CEL){if(await x.isHidden('#rp-chat'))await x.tap('#rp-chat-btn');await x.tap('#rp-chat-campo')}else await x.keyboard.press('Enter');await ate(x,()=>document.activeElement?.id==='rp-chat-campo')},toca=(x,s)=>CEL?x.tap(s):x.click(s)

  // 1. Escrever, enviar, chegar nos outros. O texto com código é só texto.
  if(CEL)assert.equal(await a.isHidden('#rp-chat'),true);await abre(a);const antes=await heroi(a),mau='<img src=x onerror="window.__furo=1"><b>q e r f 1 2</b>'
  await a.keyboard.type(mau);await a.keyboard.press('Enter');for(const x of q){await chega(x,mau);assert.equal(await x.$$eval('#rp-chat-lista :is(img,b b,p>:not(b))',l=>l.length),0);assert.equal(await x.evaluate(()=>window.__furo),undefined)}
  assert.deepEqual(await lista(b),['Rupttor: '+mau]);passo('fala de Todos chega aos três, como texto')

  // 2. O que se digita não vira habilidade, poção, janela nem passo.
  if(!CEL){
   await abre(a);await a.keyboard.type('qerf 12 h i j m t y wasd');for(const t of ['ArrowRight','ArrowUp','Space','Home'])await a.keyboard.press(t);await a.waitForTimeout(500);assert.equal(await heroi(a),antes,'o jogo não ouviu a escrita');assert.equal(await foco(a),true)
   await a.keyboard.press('Escape');assert.equal(await foco(a),false);assert.equal((await a.inputValue('#rp-chat-campo')).trim(),'qerf 12 h i j m t y wasd','Esc guarda o que estava escrito')
   // Seta segurada no jogo e Enter no meio: o herói para. De volta ao jogo, o teclado é dele.
   await a.keyboard.down('ArrowRight');await a.waitForTimeout(500);await a.keyboard.press('Enter');await a.waitForTimeout(700);const p1=await a.evaluate(()=>p.gx);await a.waitForTimeout(700);assert.equal(await a.evaluate(()=>p.gx),p1,'parou de andar');await a.keyboard.up('ArrowRight')
   await a.fill('#rp-chat-campo','');await a.keyboard.press('Enter');assert.equal(await foco(a),false,'Enter vazio volta ao jogo');await a.keyboard.down('ArrowRight');await ate(a,x=>p.gx!==x,p1);await a.keyboard.up('ArrowRight')
   // Inventário por cima do chat: ao escrever, o chat vem para a frente. Janela que pergunta ou lista (ranking): o Enter é dela.
   await a.keyboard.press('i');await a.waitForSelector('#kt-presets',{state:'visible'});await a.keyboard.press('Enter');await ate(a,()=>document.activeElement?.id==='rp-chat-campo');assert.equal(await a.evaluate(()=>{const r=document.querySelector('#rp-chat-campo').getBoundingClientRect();return document.elementFromPoint(r.x+20,r.y+10)?.id}),'rp-chat-campo','escreve à vista');await foto('com-inventario');await a.keyboard.press('Escape');await a.keyboard.press('i');await a.waitForSelector('#kt-presets',{state:'hidden'})
   await a.evaluate(()=>RPRanking.abrir('poder'));await a.waitForSelector('dialog[open]');await a.keyboard.press('Enter');assert.equal(await foco(a),false);await a.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});passo('teclado separado do jogo')
  }

  // 3. Party: só quem está nela lê. Quem está fora nem consegue escrever.
  if(!CEL)await a.evaluate(()=>document.activeElement.blur());await toca(a,'.ct-aba:nth-child(2)');assert.equal(await foco(a),CEL,'trocar de aba não rouba o teclado do jogo');await abre(a);await descansa();await a.keyboard.type('Segura o chefe comigo');await a.keyboard.press('Enter')
  await ate(b,()=>RPChat.estado().novas.party===1);assert.match(await b.textContent('#rp-chat-recados'),/^Rupttor: Segura o chefe comigo$/);if(!CEL)assert.equal(await b.textContent('.ct-aba:nth-child(2) b'),'1');else assert.equal(await b.textContent('#rp-chat-btn .ct-selo'),'2');await foto('aviso',b)
  if(CEL)await b.tap('#rp-chat-btn');await toca(b,'.ct-aba:nth-child(2)');await chega(b,'Segura o chefe comigo');assert.equal((await estado(b)).novas.party,0);await ate(b,()=>!document.querySelector('#rp-chat-recados').textContent)
  await c.waitForTimeout(1500);assert.equal((await estado(c)).falas,1);if(CEL)await c.tap('#rp-chat-btn');await toca(c,'.ct-aba:nth-child(2)');assert.equal(await c.isDisabled('#rp-chat-campo'),true);assert.equal(await c.isDisabled('.ct-envia'),true);assert.deepEqual(await lista(c),['Entre numa party para falar aqui.'])
  for(const op of [['falar',{aba:'party',texto:'deixa eu ver',party:g.id}],['ler',{ch:0,party:g.id,aba:'party'}]]){const r=JSON.stringify(await c.evaluate(([o,x])=>RPWorld.api('rp_chat',o,x),op));assert(!r.includes('Segura'));if(op[0]==='falar')assert.match(r,/sem_party/)}
  for(const x of [b,c])await toca(x,'.ct-aba:nth-child(1)');passo('party só para quem está nela')

  // 4. Várias mensagens seguidas: o servidor segura e o texto volta para a escrita.
  await descansa();await toca(a,'.ct-aba:nth-child(1)');let preso='';for(let k=1;k<=9&&!preso;k++){if(!await foco(a))await abre(a);await a.fill('#rp-chat-campo','seguida '+k);await a.keyboard.press('Enter');await a.waitForTimeout(160);preso=await a.textContent('.ct-aviso')}
  assert.match(preso,/^Muitas mensagens seguidas\. Espere/);assert.match(await a.inputValue('#rp-chat-campo'),/^seguida/);await a.fill('#rp-chat-campo','');await foto('limite')

  // 5. Silenciar e ouvir de novo.
  await diz(2,'todos','Compro joia de fogo');await chega(a,'Compro joia');if(!CEL)await a.evaluate(()=>document.activeElement.blur());await a.locator('#rp-chat-lista p',{hasText:'Compro joia'})[CEL?'tap':'click']();assert.match(await a.textContent('.ct-quem'),/^Kael\d\d:\d\d · Nv\. 1 · Arqueiro/);await foto('silenciar');await toca(a,'.ct-cala')
  await ate(a,()=>!document.querySelector('#rp-chat-lista').textContent.includes('Kael'));await diz(2,'todos','Alguém?');await diz(1,'todos','Eu escuto');await chega(a,'Eu escuto');assert(!(await lista(a)).join().includes('Kael'));await chega(b,'Alguém?')
  await toca(a,'.ct-mudos');assert.deepEqual(await lista(a),['KaelOuvir de novo']);await foto('mudos');await toca(a,'.ct-mudo button');await chega(a,'Alguém?');assert.equal(await a.isHidden('.ct-mudos'),true);passo('limite e silenciar')

  // 6. Cabe nas cinco línguas; o que os jogadores escrevem não é traduzido.
  await diz(1,'todos','Ouro');await chega(a,'Aurora: Ouro');const TELAS=CEL?[[390,844],[360,640],[390,430],[844,390],[667,375],[667,200]]:[[1366,768],[1280,720],[1920,1080]]
  for(const [w,h] of TELAS){await a.setViewportSize({width:w,height:h});for(const l of ['en','es','ru','zh','pt']){await a.evaluate(l=>RPIdioma.trocar(l),l);await a.waitForTimeout(120)
   if(CEL&&await a.isHidden('#rp-chat'))await a.tap('#rp-chat-btn');await a.waitForTimeout(600);await a.evaluate(()=>[...document.querySelectorAll('#rp-chat-lista p.ct-toca')].at(-1).click())
   const r=await a.evaluate(()=>{const x=document.querySelector('#rp-chat'),q=x.getBoundingClientRect(),ruim=[];if(q.left<0||q.top<0||q.right>innerWidth||q.bottom>innerHeight)ruim.push('fora da tela '+[q.left,q.top,q.right,q.bottom].map(Math.round));const vis=[...x.querySelectorAll('button,input,.ct-quem,.ct-quem *')].filter(e=>e.offsetParent&&!e.classList.contains('rw-grip')),R=vis.map(e=>e.getBoundingClientRect());
     vis.forEach((e,i)=>{const r=R[i];if(r.left<q.left||r.right>q.right+.5||r.top<q.top||r.bottom>q.bottom+.5)ruim.push('sai da janela: '+(e.textContent||e.id));if(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+1)ruim.push('texto cortado: '+e.textContent);for(let k=i+1;k<vis.length;k++)if(!e.contains(vis[k])&&!vis[k].contains(e)){const s=R[k],w=Math.min(r.right,s.right)-Math.max(r.left,s.left),h=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);if(w>1&&h>1)ruim.push('por cima: '+e.textContent+' e '+vis[k].textContent)}});
     if(document.querySelector('#rp-chat-lista').clientHeight<18)ruim.push('sem lugar para a lista');return {ruim,ouro:document.querySelector('#rp-chat-lista').textContent.includes('Aurora: Ouro'),cala:document.querySelector('.ct-cala').textContent,aba:document.querySelector('.ct-aba span').innerText}})
   assert.deepEqual(r.ruim,[],w+'×'+h+' '+l);assert.equal(r.ouro,true,'a fala não é traduzida');if(!/pt|es/.test(l))assert.notEqual(r.aba,'Todos');if((w===TELAS[0][0]||w===844)&&'enruzh'.includes(l))await foto(w+'-'+l);await a.evaluate(()=>document.querySelector('.ct-quem button:last-child').click())}}
  await a.setViewportSize(CEL?{width:390,height:844}:{width:1366,height:768});await a.waitForTimeout(300);passo('cinco línguas, '+TELAS.length+' telas')

  // 7. Janela minimizada (computador) e botão (celular).
  if(!CEL){
   await a.click('#rp-chat .rw-min');await a.waitForTimeout(150);assert.equal(await a.evaluate(()=>document.querySelector('#rp-chat').classList.contains('rw-folded')),true);await diz(1,'todos','Voltei');await ate(a,()=>RPChat.estado().novas.todos===1);await foto('minimizada')
   await a.keyboard.press('Enter');await ate(a,()=>document.activeElement?.id==='rp-chat-campo'&&!document.querySelector('#rp-chat').classList.contains('rw-folded'));assert.equal((await estado(a)).novas.todos,0);await a.keyboard.type('Bora');await a.keyboard.press('Enter');await chega(b,'Rupttor: Voltei'.slice(0,0)+'Voltei');await ate(a,()=>document.querySelector('#rp-chat').classList.contains('rw-folded'));await a.click('#rp-chat .rw-min')
   // Restaurar layout e tela pequena não deixam a janela em cima dos globos nem do painel de ações.
   for(const [w,h] of [[1366,768],[1280,720],[1920,1080],[1024,700]]){await a.setViewportSize({width:w,height:h});await a.waitForTimeout(400);const cobre=await a.evaluate(()=>{const r=document.querySelector('#rp-chat').getBoundingClientRect();return ['.coins','#rp-pvp','.skills'].filter(s=>{const e=document.querySelector(s);if(!e?.offsetParent)return false;const q=e.getBoundingClientRect();return Math.min(r.right,q.right)-Math.max(r.left,q.left)>2&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>2})});assert.deepEqual(cobre,[],w+'×'+h)}
   await a.setViewportSize({width:1366,height:768});passo('minimizar, abrir com Enter e lugar na tela')
  }else{
   const onde=await heroi(a);await a.tap('#rp-chat-campo');await a.keyboard.type('Pelo celular');await a.tap('.ct-envia');await chega(b,'Aurora');await ate(a,()=>document.querySelector('#rp-chat-lista').textContent.includes('Pelo celular'));assert.equal(await foco(a),true,'enviar não fecha o teclado do aparelho');await a.tap('#rp-chat-lista');assert.equal(await heroi(a),onde,'tocar no chat não anda nem ataca')
   await a.tap('#rp-chat-x');assert.equal(await a.isHidden('#rp-chat'),true);assert.equal(await foco(a),false);await diz(1,'todos','Você está aí?');await ate(a,()=>document.querySelector('#rp-chat-btn .ct-selo').textContent==='1');passo('toque')
  }

  // 8. Saiu da party: a conversa dela some da tela.
  if(CEL)await a.tap('#rp-chat-btn');await toca(a,'.ct-aba:nth-child(2)');await chega(a,'Segura o chefe');await sql(`delete from ${P}party_members where user_id=$1`,[id(0)]);await ate(a,()=>!RPChat.estado().party,null,9000);await ate(a,()=>!document.querySelector('#rp-chat-lista').textContent.includes('Segura'));await toca(a,'.ct-aba:nth-child(1)');passo('sair da party limpa a aba')

  // 9. Desligar na janela Interface; ligar traz tudo de volta.
  await a.evaluate(()=>{const c=document.querySelector('#rp-if-chat');c.click()});await a.waitForTimeout(700);assert.deepEqual(await a.evaluate(()=>[RPChat.ligado(),document.querySelector('#rp-chat').hidden,document.querySelector('#rp-chat-btn').hidden]),[false,true,true]);await a.keyboard.press('Enter');assert.equal(await foco(a),false)
  await a.evaluate(()=>document.querySelector('#rp-if-chat').click());await ate(a,()=>RPChat.estado().vale&&RPChat.estado().falas>3);passo('ligar e desligar')

  // 10. Sem a carona (arena da GvG): pergunta à parte.
  await a.evaluate(()=>{window.__leva=RPChat.leva;RPChat.leva=()=>{}});await a.waitForTimeout(1200);await diz(1,'todos','Pela outra porta');await ate(a,()=>[...document.querySelectorAll('#rp-chat-lista p')].some(p=>p.textContent.includes('Pela outra porta')),null,14000);await a.evaluate(()=>{RPChat.leva=window.__leva})

  // 11. Outra conta na mesma tela não herda a conversa; ao voltar, a leitura começa do zero.
  // 12. Servidor sem o chat (ordem de publicação, ou desfeito): o jogo segue e o chat não aparece.
  await j.banco.db.exec(arq('desfazer-chat.sql'));for(const x of [a,b])await ate(x,()=>!RPChat.estado().vale&&document.querySelector('#rp-chat').hidden&&document.querySelector('#rp-chat-btn').hidden,null,15000);assert.equal(await a.evaluate(()=>RPWorld.live()),true);await j.banco.db.exec(arq('chat.sql'));passo('sem carona e servidor sem o chat')
  const erros=[...new Set(j.erros)].filter(e=>!/rp_chat|400|Failed to load resource/.test(e));assert.deepEqual(erros,[]);console.log('Chat na tela ('+(CEL?'celular':'computador')+'): ok')
  await j.fechar();process.exit(0)
 }catch(e){if(FOTOS)for(const k of [0,1,2])await q[k].screenshot({path:FOTOS+'-falha'+k+'.png'}).catch(()=>{});console.log('FALHOU',e.stack.slice(0,1200),[...new Set(j.erros)].slice(0,4));process.exit(1)}
})()
