// Teste opcional em Chromium. Todas as requisições HTTP são interceptadas.
const path=require('node:path'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright')
const TYPES={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',svg:'image/svg+xml',ttf:'font/ttf',woff:'font/woff',mp3:'audio/mpeg',wav:'audio/wav'}
// O site publicado é dividido em arquivos e precisa de um servidor.
const server=http.createServer((q,r)=>{
 const name=decodeURIComponent(q.url.split('?')[0]),file=path.join(__dirname,'dist',name.endsWith('/')?name+'index.html':name)
 if(!file.startsWith(path.join(__dirname,'dist'))||!fs.existsSync(file)){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':TYPES[file.split('.').pop()]||'application/octet-stream'});fs.createReadStream(file).pipe(r)
})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const p=await b.newPage({locale:'pt-BR',viewport:{width:1366,height:768}, reducedMotion:'no-preference'})
 p.setDefaultTimeout(6000)
 const errors=[],sequence=[]
 p.on('pageerror',e=>{console.log('PAGE',e.message.slice(0,200),e.stack.slice(0,340));errors.push(e.message)})
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const url='http://127.0.0.1:'+server.address().port+'/'
 const key='rp-pixel-online-session-v1'
 const token={access_token:'stub',refresh_token:'stub-refresh',expires_in:3600,user:{id:'test-only'}}
 let kit,profile={characters:{},last:'glad',nick:''},expired=false
 await p.route(/^https?:/,async r=>{
  const req=r.request(), u=new URL(req.url());if(u.hostname==='127.0.0.1')return r.continue()
  const q=u.pathname, body=req.postDataJSON()||{}
  const reply=(json,status=200)=>r.fulfill({json,status})
  if(!u.hostname.endsWith('.supabase.co')){errors.push('unexpected request');return r.abort()}
  if(q==='/auth/v1/token'){
    if(u.searchParams.get('grant_type')==='refresh_token'){
     sequence.push('refresh')
     if(expired)return reply({msg:'Invalid Refresh Token: Refresh Token Not Found'},400)
     return reply(token)
    }
    sequence.push('auth')
    if(body.email!=='teste@example.com'||body.password!=='verificar')return reply({error_description:'Invalid login credentials'},400)
    return reply(token)
  }
  if(q==='/auth/v1/signup'){sequence.push('signup');return reply({id:'wait-email'})}
  if(req.headers().authorization!=='Bearer stub')errors.push('wrong authorization')
  if(q==='/auth/v1/logout'){sequence.push('logout');return r.fulfill({status:204})}
  if(q.endsWith('rp_pixel_party'))return reply({members:[]})
  if(q.endsWith('rp_town_houses'))return reply({homes:[]})
  if(q.endsWith('rp_chat'))return reply({})
  if(q.endsWith('rp_guilda')&&body.op==='status')return reply({guilda:null,convite:null})
  if(q.endsWith('rp_varkhun')&&body.op==='status')return reply({aberta:false,partida:null})
  if(q.endsWith('rp_gvg')&&body.op==='status')return reply({aberta:false,partida:null})
  if(!q.endsWith('rp_jogo')){errors.push(q);return r.abort()}
  const {op,payload:row}=body
  sequence.push(op)
  if(op==='load')return reply({state:profile})
  if(op==='join'){
   profile.last=row.class_id;profile.nick=row.nick;profile.characters[row.class_id]??={nick:row.nick,level:1}
   return reply({state:profile,rev:0})
  }
  if(op==='equipar'){
   const bag=kit.bag.slice(),weapon=bag.splice(row.posicao,1)[0]
   return reply({heroi:{...kit,bag,equipment:{weapon}},rev:1})
  }
  if(op==='retirar'&&row.slot==='weapon')return reply({heroi:kit,rev:2})
  if(op==='sync')return reply({self:{x:row.x,y:row.y,id:'test-only',hp:100,team:'none',kills:0,deaths:0},players:[],shares:[],mobs:[]})
  return reply({})
 })
 const click=selector=>p.click(selector),wait=selector=>p.waitForSelector(selector,{timeout:7000})
 const msg=()=>p.textContent('#gate-msg')
 const load=async(hash='')=>{await p.goto(url+hash,{timeout:30000});await p.waitForSelector('#gate-submit:enabled',{state:'attached',timeout:16000})}
 const state=()=>p.evaluate(()=>[document.querySelector('#rp-cover').hidden,document.querySelector('#rp-lobby').hidden,RPWorld.hasSession(),RPWorld.live(),document.querySelector('#gate-access').open])
 const logout=async()=>{await wait('body[data-cover]');await wait('#gate-access');assert.deepEqual(await state(),[false,true,false,false,true]);assert(!(await p.evaluate(k=>localStorage.getItem(k),key)))}
 const login=async()=>{if(await p.isVisible('#gate-jogar'))await click('#gate-jogar');await p.fill('#rp-email','teste@example.com');await p.fill('#rp-pass','verificar');await p.press('#rp-pass','Enter');await wait('#rp-lobby');assert.deepEqual(await state(),[true,false,true,false,false])}
 try{
 // Antes do primeiro script, a raiz já mostra a tela inicial, sem o login por baixo.
 for(const [width,height,hash] of [[390,844,''],[1366,768,'']]){
  const cold=await b.newPage({locale:'pt-BR',viewport:{width,height},javaScriptEnabled:false})
  try{
   await cold.goto(url+hash,{waitUntil:'domcontentloaded'})
   assert(await cold.isVisible('#gate-access[open] #gate-inicio')&&await cold.isHidden('#rp-login'))
   assert(await cold.isHidden('#gate-guide'))
   assert.equal(await cold.locator('#gate-world').count(),0)
   assert(await cold.isDisabled('#gate-submit'))
   assert((await cold.locator('#gate-access').evaluate(e=>getComputedStyle(e).backgroundImage)).includes('.webp'))
  }finally{await cold.close()}
 }
 await load()
 await wait('#gate-access')
 await p.reload({waitUntil:'domcontentloaded'})
 await p.waitForSelector('#gate-submit:enabled',{state:'attached'})
 assert(await p.isHidden('#gate-guide'))
 // A tela inicial: jogar leva ao login, Cancelar e Esc voltam; os dois de baixar abrem o próprio painel; os atalhos abrem o guia.
 const painel=async id=>{await wait(id);assert.deepEqual(await p.locator('.gate-painel:visible').evaluateAll(l=>l.map(e=>'#'+e.id)),[id])}
 await painel('#gate-inicio')
 await click('#gate-jogar');await painel('#gate-entrar');await click('#gate-close');await painel('#gate-inicio')
 await click('#gate-jogar');await p.keyboard.press('Escape');await painel('#gate-inicio')
 for(const [k,alvo] of [['celular',url+'baixar/rupterya.apk'],['pc','https://github.com/rupteryarpg/rupteryagame/releases/latest/download/Rupterya-Instalador.exe']]){
  await click('#gate-inicio [data-porta='+k+']');await painel('#gate-'+k)
  assert.equal(await p.locator('#gate-'+k+' a.ouro').evaluate(a=>a.href),alvo)
  await click('#gate-'+k+' [data-porta=inicio]');await painel('#gate-inicio')
 }
 await click('.gate-atalhos [href="#sobre"]');await wait('.gate-login');assert.equal(await p.isVisible('#gate-access'),false)
 await click('.gate-brand');await painel('#gate-inicio')
 for(const [hash,id] of [['#celular','#gate-celular'],['#pc','#gate-pc'],['#baixar','#gate-inicio']]){await p.goto('about:blank');await load(hash);await painel(id)}
 // No aplicativo do Android e no programa do PC não há o que baixar: abre no login, e o voltar do Android anda de um em um.
 for(const nave of ['Mozilla/5.0 (Linux; Android 14; wv) Chrome/120 Mobile RupteryaApp/1.0','Mozilla/5.0 (Windows NT 10.0) Chrome/140 Electron/45.8.2']){
  const c=await b.newContext({locale:'pt-BR',userAgent:nave,viewport:{width:844,height:390}}),q=await c.newPage();await q.goto(url);await q.waitForSelector('#rp-email')
  assert.equal(await q.isVisible('#gate-inicio'),false);await q.waitForFunction(()=>window.RPApp&&window.RPWelcome)
  const volta=()=>q.evaluate(()=>RPApp.voltar())
  assert.equal(await volta(),false,'no login, sai');await q.click('#rp-register');assert.equal(await volta(),true);assert.equal(await q.textContent('#gate-heading'),'Entrar no jogo')
  await q.click('#gate-privacy');assert.equal(await volta(),true);assert.equal(await q.isVisible('#gate-aviso'),false);assert.equal(await volta(),false);await c.close()
 }
 await p.goto('about:blank');await load('#login')
 await painel('#gate-entrar')
 console.log('OK tela inicial, baixar, recarga, endereços diretos e aplicativo')
 let fundo=''
 for(const [width,height] of [[390,844],[320,568],[768,1024],[568,320],[844,390],[1366,768],[1920,1080]]){
  await p.setViewportSize({width,height})
  const scene=await p.evaluate(async()=>{
   const dialog=document.querySelector('#gate-access'),title=dialog.querySelector('.gate-title'),card=dialog.querySelector('.gate-card')
   // Em pé a pintura parada tem duas partes: os heróis em cima e a fogueira embaixo.
   const imagens=[getComputedStyle(dialog).backgroundImage,getComputedStyle(title).backgroundImage,getComputedStyle(card).borderImageSource].flatMap(css=>[...css.matchAll(/url\("([^"]+)"\)/g)].map(m=>m[1]))
   const fontes=await Promise.all(imagens.map(async src=>{
    const img=new Image();img.src=src;await img.decode();return img.src
   }))
   const area=card.getBoundingClientRect(),logo=title.getBoundingClientRect(),linguas=dialog.querySelector('.rp-linguas').getBoundingClientRect(),longe=(a,b)=>Math.abs((a+b)/2-innerHeight/2)
   const centrado=r=>Math.abs(r.left+r.width/2-innerWidth/2)<1
   return {
    bg:fontes[0],centro:centrado(logo)&&centrado(area),
    // No meio fica o painel ou, com as bandeiras embaixo, o conjunto dos dois.
    altura:Math.min(longe(area.top,area.bottom),longe(area.top,linguas.bottom)),
    fits:dialog.scrollWidth===dialog.clientWidth&&logo.top>=0&&area.top>=logo.bottom&&linguas.top>=area.bottom&&linguas.bottom<=innerHeight
   }
  })
  assert(scene.fits,'Janela de login fora da tela em '+width+' × '+height)
  assert(scene.centro,'O painel e o logo devem permanecer no eixo da caverna em '+width+' × '+height)
  if(width<height){
   if(!fundo)fundo=scene.bg
   assert.equal(scene.bg,fundo)
  }else{
   assert.notEqual(scene.bg,fundo)
   assert(scene.altura<height*0.03,'O login deve ocupar o centro da passagem')
  }
  await click('#rp-register')
  assert(await p.locator('.gate-card').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),'Cadastro fora da tela em '+width+' × '+height)
  await click('#rp-register')
 }
 // A cena viva monta com as camadas publicadas e pinta a tela, deitada e em pé, sem erro de desenho.
 for(const [l,a,retrato] of [[160,90,false],[60,130,true]]){
  const cor=await p.evaluate(async([l,a,retrato])=>{
   const t=document.createElement('canvas');t.width=l;t.height=a
   if(!document.createElement('canvas').getContext('webgl'))return null
   const cena=await EntradaViva.monta(t,{filme:true,retrato});cena.css(l);cena(4.7)
   const c=document.createElement('canvas');c.width=l;c.height=a;const g=c.getContext('2d');g.drawImage(t,0,0);const d=g.getImageData(0,0,l,a).data
   let soma=0,claros=0;for(let i=0;i<d.length;i+=4){const v=(d[i]+d[i+1]+d[i+2])/3;soma+=v;if(v>150)claros++}
   cena.solta();return [soma/(l*a),claros]
  },[l,a,retrato])
  if(cor)assert(cor[0]>35&&cor[0]<130&&cor[1]>40,'A cena da entrada não pintou: '+cor)
 }
 await click('#gate-eye');assert.equal(await p.getAttribute('#rp-pass','type'),'text')
 await click('#gate-close');await p.keyboard.press('Escape');await p.waitForSelector('#gate-access',{state:'hidden'})
 await p.waitForFunction(()=>location.hash===''&&document.querySelector('#rp-pass').type==='password')
 console.log('OK acesso direto, arte do login, retrato, paisagem e cancelamento')

 // Os ícones do Arsenal também são usados no Ferreiro e na mochila.
 for(const motion of ['no-preference','reduce']){
  await p.emulateMedia({reducedMotion:motion})
  const report=await p.evaluate(async()=>{
   const root=document.createElement('div'),urls=new Set(),casas=new Set(),linhas=new Set()
   root.style.cssText='position:fixed;visibility:hidden;pointer-events:none'
   document.body.append(root)
   try{
    const gemas=Armory.entries.filter(i=>i.joia)
    const nodes=gemas.map(i=>root.appendChild(Armory.icon(i)))
    for(const [k,node] of nodes.entries()){
     const estilo=getComputedStyle(node),fx=getComputedStyle(node,'::after')
     if(fx.animationName!=='kt-reflexo')throw Error(gemas[k].id)
     casas.add(estilo.backgroundPosition)
     linhas.add(fx.backgroundImage+' '+fx.backgroundPositionY)
     urls.add(fx.backgroundImage.slice(5,-2))
     urls.add(estilo.backgroundImage.slice(5,-2))
    }
    const tamanhos=await Promise.all([...urls].map(async url=>{
     const img=new Image();img.src=url;await img.decode();return img.width+'x'+img.height
    }))
    return [gemas.length,casas.size,linhas.size,tamanhos.sort()]
   }finally{root.remove()}
  })
  assert.deepEqual(report,[36,36,36,['1024x1536','1024x512','256x256']]) // nove cores em quatro tamanhos
 }
 await p.emulateMedia({reducedMotion:'no-preference'})
 console.log('OK 36 gemas, 36 reflexos e movimento reduzido')
 assert.deepEqual(await state(),[false,true,false,false,false])
 assert.equal(await p.locator('#rp-login').count(),1)
 await p.keyboard.press('F2');await p.keyboard.press('q')
 assert.equal(await p.evaluate(()=>worldTime),0)
 await click('.gate-top a[href="#herois"]')
 await p.waitForFunction(()=>document.getElementById('herois').getBoundingClientRect().top<=74)
 for(const hero of await p.locator('#gate-roster button').all()){
  await hero.click()
  assert.equal(await hero.textContent(),await p.textContent('#gate-name'))
  assert.equal(await p.locator('#gate-skills article').count(),4)
  assert(!/NaN|undefined/.test(await p.textContent('#gate-sheet')))
 }
 assert.equal(await p.locator('#gate-roster button').count(),10)
 await click('.gate-brand');await painel('#gate-inicio');await p.keyboard.press('Escape');await wait('.gate-login')
 assert.equal(sequence.length,0)
 await click('.gate-login')
 await p.fill('#rp-email','teste@example.com');await p.fill('#rp-pass','incorreta');await click('#gate-submit')
 await p.waitForFunction(()=>document.getElementById('gate-msg').textContent.includes('incorretos'))
 assert.equal(await p.inputValue('#rp-pass'),'')
 assert.deepEqual(await state(),[false,true,false,false,true])
 await click('#rp-register');await p.fill('#rp-pass','verificar');await p.fill('#gate-confirm','diferente');await click('#gate-submit');assert.match(await msg(),/iguais/);
 await p.fill('#gate-confirm','verificar');await click('#gate-submit')
 await p.waitForFunction(()=>document.getElementById('gate-msg').textContent.includes('Confirme'))
 assert.deepEqual(sequence,['auth','signup'])
 await login()
 assert.deepEqual(sequence,['auth','signup','auth','load'])
 console.log('OK 10 fichas, F2, 40 habilidades, senha inválida, cadastro, confirmação de e-mail e login')
 // O altar usa uma imagem separada do sprite. Confira ambos e os controles de cada classe.
 const altar=await p.evaluate(async()=>{
  const palco=document.querySelector('.rp-santuario'),canvas=document.querySelector('#rp-stage-sprite')
  const bg=new Image();bg.src=getComputedStyle(palco).backgroundImage.slice(5,-2)
  await bg.decode()
  const ataques=classes.flatMap(c=>['space','q','e','r','f'].map(key=>RPArte.tecla(c.id,key)))
  await new Promise(resolve=>requestAnimationFrame(resolve))
  const imagens=ataques.map(icon=>icon.toDataURL())
  if(new Set(imagens).size!==50)throw Error('Confira os 50 ícones de combate')
  const cards=[...document.querySelectorAll('.rp-class-card')].filter(b=>b.offsetWidth)
  const atual=cards.find(b=>b.getAttribute('aria-pressed')==='true')
  for(const card of cards){
   card.click()
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
   if(!pixels.some((v,i)=>i%4===3&&v===255))throw Error('Herói vazio em '+card.innerText)
   const bar=document.getElementById('rp-lobby-abilities')
   if(bar.children.length!==6)throw Error('Habilidades de '+card.innerText)
   for(const b of bar.children){
    b.click()
    if(!b.ariaLabel||b.getAttribute('aria-pressed')!=='true')throw Error('Seleção da habilidade')
    const info=document.getElementById('rp-skill-detail')
    if(!info.querySelector('.rp-fx')||/NaN|undefined/.test(info.textContent))throw Error('Ficha de '+b.ariaLabel)
   }
  }
  atual.click()
  document.querySelector('#rp-lobby-abilities [data-skill="q"]').click()
  return [bg.naturalWidth,bg.naturalHeight,canvas.clientHeight>0,cards.length]
 })
 assert.deepEqual(altar,[360,240,true,8])
 console.log('OK altar, oito personagens e seis fichas por classe')
 await click('#rp-lobby-play');await wait('#rp-name-input');assert.equal(await p.isVisible('#rp-login'),false)
 await click('#rp-switch');await wait('#gate-access');assert.equal(sequence.at(-1),'logout')
 await login();await click('#rp-lobby-play');await wait('#rp-name-input')
 await p.fill('#rp-name-input','Rup Test');await p.press('#rp-name-input','Enter')
 await p.waitForFunction(()=>RPWorld.live()&&worldTime>0)
 assert.deepEqual(await state(),[true,true,true,true,false])
 assert(sequence.includes('join')&&sequence.includes('sync'))
 console.log('OK troca de conta, nome, criação, entrada, estado',await p.evaluate(()=>[p.nick,p.id,Frontier.huntAt(p).key,RPSom.scene()]))
 // O cliente recebe a peça equipada do servidor simulado.
 kit=await p.evaluate(()=>({level:p.level,gold:p.gold,xp:p.xp,kills:p.kills,pots:p.pots,nick:p.nick,bag:rupteryaRPG.bag(),equipment:rupteryaRPG.equipment()}))
 // O retrato e a barra são independentes. Reutilizar os controles evita duplicar atalhos.
 await p.setViewportSize({width:1366,height:768})
 await wait('.rp-hud-pc .rp-hud-acoes #skills')
 const checkHud=async()=>{
  await wait('.rp-hud-acoes .rp-globo-mana canvas') // os globos mudam de lugar em até 0,6 s
  const hud=await p.evaluate(()=>{
   const box=s=>document.querySelector(s).getBoundingClientRect()
   const hero=box('.rp-player'),slots=box('.rp-hud-acoes'),lugar=box('.area-tag')
   const xp=box('.rp-hud-acoes .xp'),skills=box('#skills')
   const botoes=[...document.querySelectorAll('.rp-hud-acoes .skill')].filter(b=>b.offsetWidth)
   return [hero.left<50&&hero.top<100,slots.height<190&&slots.bottom>innerHeight-35,
    Math.abs(slots.left+slots.width/2-innerWidth/2)<3,slots.right<box('.coins').left,hero.right<lugar.left&&lugar.top<100,
    !document.querySelector('#rp-minimapa'),xp.height>=12&&xp.bottom<skills.top,botoes.length,
    botoes.every(b=>Math.abs(b.getBoundingClientRect().top-skills.top)<1)&&document.querySelectorAll('.rp-hud-acoes .rp-globo canvas').length===2,document.querySelectorAll('#rp-consumiveis .rp-cons').length]
  })
  assert.deepEqual(hud,[true,true,true,true,true,true,true,7,true,2])
 }
 await checkHud()
 await click('.rp-cons-troca')
 await wait('#rp-cons-menu [role=menuitem].on')
 await click('#rp-cons-menu [role=menuitem].on')
 await p.waitForSelector('#rp-cons-menu',{state:'hidden'})
 // O Battle Log aberto antes ocultava a vida do alvo durante o combate.
 const alvo=await p.evaluate(()=>{
  const node=id=>document.getElementById(id)
  const log=node('battle-log'),target=node('target')
  const fecharLog=log.hidden,fecharAlvo=target.hidden
  log.hidden=target.hidden=false
  const t=target.getBoundingClientRect()
  const visivel=t.height>0&&Math.abs(t.left+t.width/2-innerWidth/2)<2&&t.top<100
  log.hidden=fecharLog;target.hidden=fecharAlvo
  return visivel
 })
 assert(alvo)
 await click('#kt-hud-toggle')
 await click('#kt-arrange')
 await wait('.rw-adjust[data-adjust=vida]')
 const atalho=p.locator('.rw-adjust[data-adjust=skills]')
 const antes=await atalho.boundingBox(),retrato=await p.locator('.rp-player').boundingBox()
 const x=antes.x+antes.width/2,y=antes.y+antes.height/2
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-50,y-60,{steps:3});await p.mouse.up()
 await click('#kt-done')
 const depois=await p.locator('.rp-hud-acoes').boundingBox()
 assert(Math.abs(depois.x-antes.x+50)<2&&Math.abs(depois.y-antes.y+60)<2)
 assert.deepEqual(await p.locator('.rp-player').boundingBox(),retrato)
 await click('#kt-hud-toggle');await click('#kt-reset');await click('#kt-hud-toggle')
 await checkHud()
 console.log('OK HUD compacta, sem minimapa, seleção de consumível e arraste individual')
 await p.keyboard.press('i')
 await wait('#kt-avatar')
 for(const [width,height] of [[390,844],[320,568],[1366,768]]){
  await p.setViewportSize({width,height})
  await p.waitForFunction(()=>{const a=document.querySelector('#kt-avatar'),r=document.querySelector('#kt-gear').getBoundingClientRect();return a?.dataset.pose&&r.right<=innerWidth&&r.width>Math.min(290,innerWidth-10)})
  if(width<600){
   await p.waitForFunction(()=>document.querySelector('.rp-player .xp')&&!document.querySelector('.rp-hud-acoes')&&document.querySelectorAll('#skills .rp-cons').length===2)
  }else await checkHud()
  const painel=await p.evaluate(()=>{
   const one=s=>document.querySelector('#kt-gear '+s)
   const canvas=one('#kt-avatar'),c=canvas.getBoundingClientRect(),game=one('.rw-content')
   const ordered=[...one('#kt-paper').querySelectorAll('[data-slot]')].map(x=>({id:x.dataset.slot,r:x.getBoundingClientRect()})).sort((a,b)=>a.r.top-b.r.top)
   const left=ordered.filter(a=>a.r.right<=c.left+1),right=ordered.filter(a=>a.r.left>=c.right-1)
   const placa=one('#kt-paper #kt-power'),r=placa.getBoundingClientRect()
   if(r.top<c.bottom||Math.abs(r.left+r.right-c.left-c.right)>2||placa.scrollWidth>placa.clientWidth+1)throw Error('Poder fora do centro ou cortado')
   if(document.querySelectorAll('#kt-power').length!==1||!placa.textContent.startsWith('Poder '))throw Error('Placa de poder duplicada ou sem rótulo')
   const casas=one('#kt-cargo').children
   if(casas[5].getBoundingClientRect().top-casas[0].getBoundingClientRect().bottom<1)throw Error('Molduras da mochila sobrepostas')
   // Usa uma peça de inspeção nos dois tamanhos reais, sem mexer no estado da mochila.
   const ficha=Armory.boneco({weapon:'arma-arquimago-de-arka'},{marcas:{weapon:'teste'},joias:{teste:{s:3,p:['joia-gelo-2']}}})
   const arma=ficha.querySelector('[data-slot=weapon]'),arte=arma.querySelector('.kt-art')
   const linha=arte.querySelector('.kt-joias'),icone=arte.querySelector('.kt-icon')
   if(linha.children.length!==3||linha.querySelectorAll('.kt-cravada').length!==1||!arma.title.includes('1/3'))throw Error('Ocupação das joias incorreta')
   for(const original of [one('#kt-paper [data-slot=weapon] .kt-art'),one('#kt-cargo .kt-art')]){
    original.replaceWith(arte)
    try{
     const f=arte.getBoundingClientRect(),i=icone.getBoundingClientRect(),j=linha.getBoundingClientRect()
     if(!j.height||j.top<i.bottom-.1||i.top<f.top-.1||j.bottom>f.bottom+.1||Math.abs(j.left+j.right-f.left-f.right)>1)throw Error('Encaixes fora da borda ou sobre a arte')
     if(getComputedStyle(linha.firstChild).backgroundColor===getComputedStyle(linha.lastChild).backgroundColor)throw Error('Joia e encaixe livre indistinguíveis')
    }finally{arte.replaceWith(original)}
   }
   const titulo=one('.rw-bar strong')
   const cab=one('.rw-bagcol h3')
   if(!cab.querySelector('.rp-efeitos')||cab.scrollWidth>cab.clientWidth+1)throw Error('Atalho de efeitos fora da mochila')
   const abas=[...document.querySelectorAll('#kt-gear .rw-tabs button')]
   if(abas.some(b=>b.scrollWidth>b.clientWidth+1))throw Error('O texto das abas ultrapassou o botão')
   if(innerWidth>600&&abas.some(b=>getComputedStyle(b,'::before').display==='none'))throw Error('Ícones ausentes')
   const pix=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
   return [left.map(a=>a.id),right.map(a=>a.id),pix.some(x=>x!==0),pix.some((x,n)=>n%4===3&&x===0),game.scrollWidth<=game.clientWidth+1,titulo.scrollWidth<=titulo.clientWidth+1,one('#kt-life').textContent.endsWith('/ '+p.maxhp),one('#kt-mana').textContent.endsWith('/ '+p.maxmp)]
  })
  assert.deepEqual(painel,[['helmet','chest','hands','legs','boots'],['weapon','offhand','neck','ring','ring2'],true,true,true,true,true,true])
 }
 // O inventário anima a aparência atual sem exigir mudança de atributos.
 const pose=()=>p.getAttribute('#kt-avatar','data-pose')
 const mudou=async()=>p.waitForFunction(v=>document.querySelector('#kt-avatar').dataset.pose!==v,await pose(),{timeout:3000})
 await mudou()
 await p.emulateMedia({reducedMotion:'reduce'})
 // Reprodução do vídeo. Sem tocar em Interface, ache o cajado na wiki e depois olhe a mochila.
 await mudou()
 assert.equal(await p.inputValue('#rp-animacoes'),'sim')
 await click('#wk-open')
 await p.fill('#rp-wiki input','olho do ossário')
 const cajado='#rp-wiki .wk-item[data-id="olho-do-ossario"] .kt-icon'
 await wait(cajado)
 await p.locator(cajado).evaluate(i=>i.scrollIntoView({block:'center'}))
 await p.mouse.move(4,100)
 const pixels=async sel=>{
  const clip=await p.locator(sel).first().boundingBox(),quadros=new Set()
  for(let i=0;i<25&&quadros.size<3;i++){
   quadros.add((await p.screenshot({clip})).toString('base64'))
   await p.waitForTimeout(100)
  }
  assert(quadros.size>=3,'Imagem parada em '+sel)
 }
 await pixels(cajado)
 await click('#rp-wiki .of-x')
 await pixels('#kt-cargo .kt-icon')
 await click('#kt-gear .rp-efeitos')
 assert.equal(await p.getAttribute('#kt-gear .rp-efeitos','data-ativo'),'false')
 assert.equal(await p.inputValue('#rp-animacoes'),'nao')
 await click('#kt-gear .rp-efeitos')
 await mudou()
 await click('#kt-hud-toggle')
 await p.selectOption('#rp-animacoes','auto')
 await click('#kt-hud-toggle')
 await wait('#kt-idle[data-ativo=false]')
 const parado=await pose()
 await p.waitForTimeout(420)
 assert.equal(await pose(),parado)
 await click('#kt-hud-toggle')
 await p.selectOption('#rp-animacoes','sim')
 await click('#kt-hud-toggle')
 await mudou()
 await click('#kt-hud-toggle')
 await p.selectOption('#rp-animacoes','auto')
 await click('#kt-hud-toggle')
 await wait('#kt-idle[data-ativo=false]')
 await click('#kt-idle')
 await mudou()
 await click('#kt-idle')
 const pausa=await pose()
 await p.waitForTimeout(420)
 assert.equal(await pose(),pausa)
 await click('#kt-idle')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.keyboard.press('F4')
 assert(!await p.isVisible('#kt-dev'))
 assert(!await p.isVisible('#kt-lote'))
 assert(!sequence.includes('dev_item'))
 console.log('OK repouso, controle de movimento e menu DEV fechado para conta comum')
 // Verifica os componentes da janela após a separação dos recursos pelo build.
 const artes=await p.evaluate(async()=>{
  const fontes=[['#kt-power','backgroundImage'],['#kt-gear','backgroundImage'],['#kt-gear','borderImageSource'],['#kt-itens','backgroundImage','::before'],['#kt-life','borderImageSource'],['#kt-forge','borderImageSource'],['#kt-quick','borderImageSource']]
  return Promise.all(fontes.map(async ([sel,k,pseudo])=>{
   const css=getComputedStyle(document.querySelector(sel),pseudo)[k]
   const im=new Image();im.src=css.slice(5,-2);await im.decode()
   return [im.naturalWidth,im.naturalHeight]
  }))
 })
 assert.deepEqual(artes,[[48,26],[48,32],[60,60],[144,16],[24,10],[28,22],[28,22]])
 // Verifica cada raridade no componente de inspeção, sem alterar o equipamento.
 const molduras=await p.evaluate(async()=>{
  const casa='.kt-art:not(.rw-placeholder)',armas=['espada-da-vigilia','sabre-de-sal','adaga-do-veu','fio-da-geada','olho-do-ossario','lua-de-kuro']
  const amostra=document.createElement('div')
  amostra.hidden=true;document.body.append(amostra)
  try{
   const pos=[]
   for(const id of armas){
    const ficha=Armory.boneco({weapon:id})
    amostra.replaceChildren(ficha)
    const estilo=getComputedStyle(ficha.querySelector(casa),'::before')
    if(!pos.length){
     const im=new Image();im.src=estilo.backgroundImage.slice(5,-2);await im.decode()
     if(im.width!==42||im.height!==294)throw Error('Folha de raridades inválida')
     if(getComputedStyle(ficha.querySelector('.rw-placeholder'),'::before').backgroundImage!=='none')throw Error('Fundo de raridade em espaço vazio')
    }
    pos.push(estilo.backgroundPositionY)
   }
   return pos
  }finally{amostra.remove()}
 })
 assert.deepEqual(molduras.map(v=>Math.round(parseFloat(v)*6/100)),[0,1,2,3,4,5]) // a folha tem sete molduras; a última é a rúpnica
 // Usa ícones do catálogo em um recorte de teste sem criar posse ou enviar comandos.
 const sheet=JSON.parse(fs.readFileSync(path.join(__dirname,'armory.js'),'utf8').match(/const sheet=(\{.*?\}),anims=/)[1])
 const idx=require('./itens-vivos.json').idx
 const comFaixa=Object.keys(sheet).filter(id=>{const [x,y]=sheet[id];return idx[12*y+x]>=0&&idx[12*y+x]!=null})
 const vivos=await p.evaluate(async comFaixa=>{
  const todos=Armory.entries.filter(i=>i.kit&&i.group!=='Pets'&&(i.rank>=3||i.joia)) // o pet se mexe pelo próprio desenho
  const folhas=new Map(),temp=document.createElement('div')
  temp.style.cssText='position:fixed;left:-100px;top:0;pointer-events:none'
  document.body.append(temp)
  try{
   const imagens=new Map()
   for(const item of todos){
    const icon=Armory.icon(item),n=icon.dataset.vivo
    if(!n){
     if(item.joia||item.glyph==='trofeu'||comFaixa.includes(item.baseId||item.id))throw Error('Sem faixa própria em '+item.id)
     // Os desenhos sem faixa usam a própria arte como máscara do brilho.
     temp.append(icon)
     const fx=getComputedStyle(icon,'::after')
     if(fx.animationName!=='kt-lustre'||fx.backgroundImage==='none'||fx.backgroundImage!==getComputedStyle(icon).backgroundImage)throw Error('Sem brilho em '+item.id)
     icon.remove()
     continue
    }
    const linha=-parseInt(icon.style.getPropertyValue('--linha-viva'),10)
    if(linha<0||linha%32!==0)throw Error('Linha de ícone incorreta em '+item.id)
    if(!imagens.has(n)){
     temp.append(icon)
     const css=getComputedStyle(icon,'::after'),img=new Image()
     if(css.animationName!=='kt-reflexo')throw Error('Sem movimento em '+item.id)
     img.src=css.backgroundImage.slice(5,-2)
     imagens.set(n,img)
    }
    folhas.set(n,Math.max(linha+32,folhas.get(n)||0))
   }
   await Promise.all([...imagens].map(async ([n,img])=>{
    await img.decode()
    if(img.naturalWidth!==32*32||img.naturalHeight<folhas.get(n))throw Error('Folha incompleta '+n)
   }))
   const comum=Armory.icon(Armory.book.get('espada-da-vigilia'))
   const arma=Armory.book.get('olho-do-ossario')
   const marcada=Armory.icon({...arma,id:arma.id+'~teste',baseId:arma.id})
   const linha=icon=>[icon.dataset.vivo,icon.style.getPropertyValue('--linha-viva')].join('/')
   return [todos.filter(i=>i.joia).length,comum.hasAttribute('data-vivo'),linha(marcada)===linha(Armory.icon(arma))]
  }finally{temp.remove()}
 },comFaixa)
 assert.deepEqual(vivos,[36,false,true])
 await p.emulateMedia({reducedMotion:'reduce'})
 await wait('html[data-rp-animar=nao]')
 assert.equal(await p.evaluate(()=>{
  const a=Armory.icon(Armory.book.get('joia-prisma-4'));document.body.append(a)
  const nome=getComputedStyle(a,'::after').animationName;a.remove();return nome
 }),'none')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await wait('html[data-rp-animar=sim]')
 console.log('OK efeitos de equipamento, Ecos, 36 jóias e movimento reduzido')
 // Um nome de animação correto não basta. Confira os quadros, a repetição e o controle no jogo.
 const efeito=sel=>p.locator(sel).first().evaluate(i=>getComputedStyle(i,'::after').animationName)
 const comum='#kt-cargo .kt-icon'
 await p.emulateMedia({reducedMotion:'reduce'})
 await wait('html[data-rp-animar=nao]')
 assert.equal(await efeito(comum),'none')
 await click('#kt-hud-toggle')
 await p.selectOption('#rp-animacoes','sim')
 assert.equal(await efeito(comum),'kt-lustre')
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('rp-interface-v1')).animar),'sim')
 await p.selectOption('#rp-animacoes','nao')
 await p.emulateMedia({reducedMotion:'no-preference'})
 assert.equal(await efeito(comum),'none')
 await p.selectOption('#rp-animacoes','auto')
 await click('#kt-hud-toggle')
 assert.equal(await efeito(comum),'kt-lustre')
 const ciclo=await p.evaluate(()=>{
  const icon=Armory.icon(Armory.book.get('olho-do-ossario'))
  document.body.append(icon)
  try{
   const a=icon.getAnimations({subtree:true}).find(v=>v.animationName==='kt-reflexo')
   a.pause()
   return Array.from({length:33},(_,k)=>{
    a.currentTime=3200+100*k+50+a.effect.getTiming().delay
    return parseFloat(getComputedStyle(icon,'::after').backgroundPositionX)
   })
  }finally{icon.remove()}
 })
 assert.deepEqual(ciclo,Array.from({length:33},(_,k)=>-32*(k%32)||0))
 const poder=()=>p.evaluate(()=>{
  const placa=document.querySelector('#kt-power'),valor=Armory.meuPoder()
  if(placa.textContent!=='Poder '+valor.toLocaleString('pt-BR'))throw Error('Poder diferente da ficha')
  return valor
 })
 const inicial=await poder()
 assert.equal(await p.evaluate(()=>Armory.escalaPoder(9654)),96540)
 for(const width of [320,390,1366]){
  await p.setViewportSize({width,height:768})
  await click('#kt-power')
  await wait('#kt-stats table')
  assert.equal(await p.textContent('#kt-stats .pw-total strong'),inicial.toLocaleString('pt-BR'))
  assert.equal(await p.locator('#kt-stats tbody tr').count(),6)
  assert(await p.locator('#kt-attributes .rw-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await click('#kt-attributes .rw-x')
 }
 await p.locator('#kt-cargo button.rw-cell').first().click()
 const estimado=Number(await p.getAttribute('#kt-detail .pw-troca','data-poder'))
 assert.equal(await poder(),inicial)
 assert.equal(estimado-inicial,8*80)
 assert(await p.textContent('#kt-detail .rw-rank'))
 assert.equal(await p.textContent('#kt-primary'),'Equipar')
 await click('#kt-primary')
 await wait('#kt-paper [data-slot=weapon].rw-full')
 assert.equal(await p.evaluate(()=>rupteryaRPG.equipment().weapon),kit.bag[0])
 assert(await poder()>inicial)
 assert.equal(await poder(),estimado)
 await click('#kt-paper [data-slot=weapon]')
 assert.equal(Number(await p.getAttribute('#kt-detail .pw-troca','data-poder')),inicial)
 assert.equal(await p.textContent('#kt-primary'),'Retirar')
 await click('#kt-primary')
 await wait('#kt-paper [data-slot=weapon]:not(.rw-full)')
 assert.deepEqual(await p.evaluate(()=>rupteryaRPG.bag()),kit.bag)
 assert.equal(await poder(),inicial)
 await p.evaluate(()=>{window.rpFicha={heroi:p.id,ficha:{atk:50,def:20,mdef:10,hp:200,mp:166}};Armory.refresh()})
 assert.equal(await poder(),7930)
 // As faixas usam o total visível. Confira os dois lados de cada limite.
 const cores=await p.evaluate(()=>{
  const caixa=document.createElement('div'),lista=[]
  document.body.append(caixa)
  try{
   for(let n=0;n<100000;n+=10000){
    const a=caixa.appendChild(Armory.numeroPoder(n)),b=caixa.appendChild(Armory.numeroPoder(n+9999))
    const cor=getComputedStyle(a).color
    if(cor!==getComputedStyle(b).color||a.getAnimations().length)throw Error('Faixa '+n)
    lista.push(cor)
   }
   return new Set(lista).size
  }finally{caixa.remove()}
 })
 assert.equal(cores,10)
 const simularPoder=valor=>p.evaluate(n=>{window.rpFicha={heroi:p.id,ficha:{hp:n/10}};Armory.refresh()},valor)
 const arco='#kt-power .pw-valor'
 await simularPoder(100000)
 assert.equal(await p.locator(arco).evaluate(e=>getComputedStyle(e).animationName),'none')
 assert.match(await p.locator(arco).evaluate(e=>getComputedStyle(e).backgroundImage),/gradient/)
 await simularPoder(100010)
 const estadoArco=()=>p.locator(arco).evaluate(e=>getComputedStyle(e).backgroundPositionX)
 assert.equal(await p.locator(arco).evaluate(e=>getComputedStyle(e).animationDuration),'12s')
 await p.waitForFunction(([sel,x])=>getComputedStyle(document.querySelector(sel)).backgroundPositionX!==x,[arco,await estadoArco()])
 await click('#kt-gear .rp-efeitos')
 assert.equal(await p.locator(arco).evaluate(e=>getComputedStyle(e).animationName),'none')
 await click('#kt-gear .rp-efeitos')
 await simularPoder(96540)
 assert.equal(await p.getAttribute(arco,'data-faixa'),'9')
 assert.equal(await p.locator(arco).evaluate(e=>getComputedStyle(e).backgroundImage),'none')
 console.log('OK dez cores de Poder, gradiente, ciclo, pausa e retorno ao dourado')
 await p.evaluate(()=>{delete window.rpFicha;Armory.refresh()})
 assert.equal(await poder(),inicial)
 console.log('OK sete raridades e poder abaixo do herói ao equipar, retirar e receber a ficha online')
 await click('#kt-gear .rw-min')
 assert(await p.isHidden('#kt-avatar'))
 await click('#kt-gear .rw-min')
 await wait('#kt-avatar')
 await click('#kt-sell')
 // O botão Vender do inventário abre a venda direto; falando com o Ferreiro aparecem as quatro portas, sem nada da mochila.
 // O brilho dos itens e o combate parado se conferem na Alquimista, que tem lista.
 await wait('#kt-encanto.of-vender[open]')
 await click('.of-vender .of-x')
 await p.evaluate(()=>Frontier.trade('w_blacksmith'))
 await wait('#vt[data-merchant=w_blacksmith] .vt-porta')
 assert.equal(await p.locator('#vt .vt-porta').count(),4)
 assert.equal(await p.locator('#vt-rows .kt-icon').count(),0)
 await click('#vt-close')
 await p.evaluate(()=>Frontier.trade('w_alchemist'))
 const venda='#vt-rows .kt-icon'
 await wait(venda)
 assert.equal(await efeito(venda),'kt-lustre')
 const inicioLoja=await p.evaluate(()=>worldTime)
 const observar=sel=>p.locator(sel).first().evaluate(i=>getComputedStyle(i,'::after').clipPath)
 await p.waitForFunction(([sel,antes])=>getComputedStyle(document.querySelector(sel),'::after').clipPath!==antes,[venda,await observar(venda)])
 assert.equal(await p.evaluate(()=>worldTime),inicioLoja,'A loja não deve avançar o combate')
 assert(!sequence.includes('vender'))
 await click('#vt-close')
 if(await p.isVisible('#kt-gear'))await click('#kt-gear .rw-x')
 console.log('OK inventário em três larguras, dez posições, personagem, equipar, retirar e consultar venda')
 console.log('OK mochila, venda e 32 quadros do cajado')
 // Casa do jogador (visão lateral): chão em 60% da tela, cada morador abre a sua janela com um clique e o mestre de caça, o guia.
 const volta=await p.evaluate(()=>[p.gx,p.gy])
 const rua=async(x,y)=>p.evaluate(([x,y])=>{place(p,x,y);updateCamera(0,true);render()},[x,y])
 const tocarMapa=async(x,y)=>{
  const pos=await p.evaluate(([x,y])=>{
   const r=cv.getBoundingClientRect()
   return [r.x+(x-camera.drawX)*r.width/viewport.width,r.y+(y-camera.drawY)*r.height/viewport.height]
  },[x,y])
  await p.mouse.click(...pos)
 }
 await rua(32,22)
 const vista=await p.evaluate(()=>({casa:Lateral.de(Frontier.huntAt(p)),chao:1-(21*32-camera.drawY)/viewport.height}))
 assert(vista.casa&&Math.abs(vista.chao-.6)<.02,'chão '+vista.chao)
 // Praça Central: os três ofícios e o mestre da Casa de Caça. px: do começo do trecho até o balcão de cada um.
 const balcao=async(y,px)=>{await rua(32,y);return p.evaluate(px=>{const f=Lateral.faixa(Frontier.huntAt(p),p);return [Math.floor((Lateral.origem(f)+px)/32),f.y0]},px)}
 for(const [id,px] of [['w_blacksmith',1328],['w_alchemist',496],['w_enchanter',752]]){
  const [x,y0]=await balcao(23,px);await rua(x,y0+2);await tocarMapa(x*32+16,y0*32)
  await wait('#vt[data-merchant='+id+']:not([hidden])');await click('#vt-close')
 }
 {const [x,y0]=await balcao(23,1680);await rua(x,y0+2);await tocarMapa(x*32+16,y0*32);await wait('#ol-guide');await click('#ol-close')}
 await rua(...volta)
 console.log('OK cidade: vista lateral, ferreiro, alquimista, encantadora e mestre de caça')
 await p.evaluate(()=>document.getElementById('rp-classes').click());await wait('#rp-lobby');await click('#rp-lobby-back');assert.equal(await p.isVisible('#rp-lobby'),false)
 await p.evaluate(()=>document.getElementById('rp-online-btn').click())
 await wait('#rp-logout');await click('#rp-logout');await logout()
 assert(!sequence.includes('save')&&sequence.includes('leave'))
 console.log('OK saída e salvamento')
 await login();await click('#rp-lobby-back');await logout()
 profile={characters:{mage:{level:12,nick:'Visitante'}},last:'mage',nick:'Visitante'}
 await p.evaluate(({token,key})=>localStorage.setItem(key,JSON.stringify({...token,expires_at:1})),{token,key})
 await load();await wait('#rp-lobby')
 assert.equal(await p.isVisible('#gate-access'),false)
 assert.match(await p.textContent('#rp-lobby-status'),/Visitante.*12/)
 await click('#rp-lobby-play');await p.waitForFunction(()=>RPWorld.live()&&p.id==='mage'&&p.level===12)
 console.log('OK restauração de sessão, classe e nível')
 await p.evaluate(()=>document.getElementById('rp-logout').click());await logout()
 expired=true
 await p.evaluate(({token,key})=>localStorage.setItem(key,JSON.stringify({...token,expires_at:1})),{token,key})
 await load();await wait('#gate-access');assert.match(await msg(),/terminou/)
 await p.keyboard.press('Escape');await painel('#gate-inicio');await p.keyboard.press('Escape');await wait('.gate-login')
 assert.deepEqual(await state(),[false,true,false,false,false])
 assert(!(await p.evaluate(k=>localStorage.getItem(k),key)))
 assert.deepEqual(errors,[])
 console.log('OK expiração e retorno, nenhuma chamada real ao servidor')
 }catch(e){
  console.log('Sequence',sequence.slice(-18),await state().catch(()=>{}),await p.evaluate(()=>[document.getElementById('rp-online-msg')?.textContent,document.getElementById('gate-msg')?.textContent,null,document.activeElement.id]))
  throw e
 }finally{await b.close();server.close()}
})().catch(e=>{console.log(e.stack.slice(0,800));process.exitCode=1})
