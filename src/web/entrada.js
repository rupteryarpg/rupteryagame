;(() => {
  'use strict'
  const el=id=>document.getElementById(id)
  const root=el('rp-cover'),scroller=root.querySelector('.gate-scroll')
  const dialog=el('gate-access'),form=el('rp-login'),submit=el('gate-submit'),email=el('rp-email')
  const pwd=el('rp-pass'),repeat=el('gate-confirm'),switcher=el('rp-register'),eye=el('gate-eye')
  const forgot=el('gate-forgot'),aviso=el('gate-aviso'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
  // Volta de um link do e-mail: `type=recovery` traz a chave que troca a senha, `signup` é o cadastro confirmado e `error` é link vencido.
  // A chave sai do endereço na hora: não fica no histórico nem em print da tela.
  const volta=new URLSearchParams(location.hash.slice(1)),chaveSenha=volta.get('type')==='recovery'&&volta.get('access_token')||''
  if(volta.has('access_token')||volta.has('error'))history.replaceState(history.state,'',location.pathname+location.search)
  const stories={
    glad:['Linha de frente','Espada e escudo','Chame os inimigos para perto, bloqueie a passagem e abra espaço para o grupo. Depois de uma carga, use o redemoinho para atingir os adversários ao redor.'],
    arch:['Ataque à distância','Arco','Escolha um corredor livre para atravessar vários alvos com uma flecha. Recue antes de ser cercado e use uma chuva de flechas contra grupos parados.'],
    mage:['Controle à distância','Magia arcana','Abra o vórtice para puxar o grupo até um ponto e erga o jardim de cristal sobre ele. O passo astral dá espaço para lançar o próximo feitiço.'],
    viking:['Combate corpo a corpo','Machado','Sacrifique um pouco de vida para eletrificar o machado. Combine a runa com ataques rápidos e acompanhe a trajetória de ida e volta do arremesso.'],
    pyro:['Dano em área','Magia de fogo','Corra com os inimigos atrás e vire com o sopro do dragão quando eles formarem fila. Derrube a chuva de meteoros sobre o grupo e solte o furacão de fogo atrás de quem sobrar.'],
    dwarf:['Defesa e controle','Machado duplo','Puxe a horda com o pedregulho, feche o box e acenda a fornalha. Quando estiver cercado, a erupção atordoa todos de uma vez.'],
    sam:['Mobilidade','Katana','Acerte o primeiro corte, atravesse a luta com uma corrida e alinhe a katana para atingir vários alvos. Sua técnica final concentra cinco cortes em uma área pequena.'],
    monk:['Lutador e controle','Cajado','Fique colado no mesmo inimigo: cada golpe seguido deixa o próximo mais rápido. Use a Onda de Chi quando eles se alinharem e guarde o Tremor do Templo para quando estiver cercado.'],
    clerig:['Suporte e cura','Cajado sagrado','Fique no meio da party. A prece cura quem está por perto e o solo sagrado segura uma posição. Guarde o milagre para quando o grupo estiver quase caindo.'],
    cent:['Proteção','Espada e escudo','Interrompa uma investida com o escudo e provoque os inimigos que ameaçam seus aliados. Use Muralha para resistir aos golpes enquanto a legião avança.']
  }
  function drawCharacter(ctx,id,x,y,height,ms) {
    const a=RAW[id],an=a?.anims?.idle,im=imgs[id]?.idle
    if(!an||!im?.naturalWidth)return
    // O ícone é pintado depois da criação do canvas quando só existe a imagem provisória de 1 px.
    if(an.h<2){
      const icon=RPCombat.glyph(id,id==='cent'?'q':id==='arch'?'r':'f')
      const size=Math.round(height*.9)
      ctx.imageSmoothingEnabled=false
      const paint=()=>{
        if(ctx.canvas!==art||skinList(sheetHero)[0][0]===id)ctx.drawImage(icon,x-Math.round(size/2),y-size,size,size)
      }
      icon.addEventListener('pronto',paint,{once:true})
      paint()
      return
    }
    const z=height/(a.height||an.h*.55)
    const f=reduced.matches?0:Math.floor(ms/150)%an.n
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x,y)
    if(a.mirror??drawnFacingLeft.has(id))ctx.scale(-1,1)
    ctx.drawImage(im,f*a.w,0,a.w,an.h,Math.round(-(a.ax??a.w/2)*z),Math.round(-a.foot*z),Math.round(a.w*z),Math.round(an.h*z))
    ctx.restore()
  }
  const guide=el('gate-guide'),raiz=document.documentElement,noApp='app' in raiz.dataset
  // Os painéis da entrada (porta.js escolhe o primeiro): inicio, celular, pc e login. No aplicativo e no programa do PC só existe o login.
  const TITULO={inicio:'gate-inicio-titulo',celular:'gate-celular-titulo',pc:'gate-pc-titulo',login:'gate-heading'}
  const porta=()=>raiz.dataset.porta
  function painel(qual,foca=true){
    if(noApp)qual='login'
    raiz.dataset.porta=qual;dialog.setAttribute('aria-labelledby',TITULO[qual]);dialog.scrollTop=0
    if(foca&&dialog.open)el(TITULO[qual]).focus({preventScroll:true})
  }
  function abre(qual){
    if(!dialog.open){guide.hidden=true;mode(false);dialog.showModal();clearInterval(frame)}
    painel(qual)
  }
  const create=(tag,txt)=>{const e=document.createElement(tag);e.textContent=txt;return e}
  const roster=el('gate-roster'),art=el('gate-hero-art'),heroes=el('herois')
  let sheetHero=null,frame=0,canSee=false,register=false,passo='',waiting=false,account=false,checking=false,booted=false
  function pose(t) {
    if(!sheetHero)return
    const g=art.getContext('2d')
    g.clearRect(0,0,168,88)
    g.fillStyle='#170f2499'
    g.beginPath();g.ellipse(84,54,16,3,0,0,Math.PI*2);g.fill()
    drawCharacter(g,skinList(sheetHero)[0][0],84,54,41,t)
  }
  function breathe(){
    clearInterval(frame)
    if(sheetHero&&canSee&&!dialog.open&&!root.hidden&&!reduced.matches&&RAW[skinList(sheetHero)[0][0]]?.anims?.idle?.n>1)frame=setInterval(()=>pose(performance.now()),150)
    pose(0)
  }
  new IntersectionObserver(([item])=>{canSee=item.isIntersecting;breathe()}).observe(art)
  function describe(c){
    sheetHero=c
    const [role,weapon,desc]=stories[c.id]
    for(const b of roster.children)b.setAttribute('aria-pressed',String(b.dataset.hero===c.id))
    el('gate-name').textContent=c.name
    el('gate-role').textContent=role+' · '+weapon
    el('gate-lore').textContent=desc
    el('gate-availability').textContent=c.id==='cent'?'Classe clássica para contas que já possuem um Centurião.':RPFull.enabled(c.id)?'':'Esta classe está disponível apenas para consulta.'
    const stats=el('gate-stats')
    stats.replaceChildren()
    for(const [label,val] of [['Vida',c.hp],['Mana',c.mp],['Ataque',c.dmg],['Alcance',rangeSQM(c)+' SQM']]){
      const line=create('div','');line.append(create('dt',label),create('dd',val));stats.append(line)
    }
    const list=el('gate-skills')
    list.replaceChildren()
    for(const key of ['q','e','r','f']){
      const info=RPCombat.book[c.id][key]
      const row=create('article',''),image=create('div',''),text=create('div','')
      const meta=info.cost+' mana · '+info.cd.toLocaleString('pt-BR')+' s'
      image.append(RPCombat.glyph(c.id,key),create('kbd',key.toUpperCase()))
      const title=create('h4',info.name)
      title.append(create('small',key==='f'&&c.id==='viking'?'Passiva · '+meta:meta))
      text.append(title,create('p',info.text),create('strong',info.bonus))
      row.append(image,text);list.append(row)
    }
    breathe()
  }
  function setupGuide(){
    for(const id of Object.keys(stories)){
      const c=classes.find(item=>item.id===id)
      if(!c||!RPCombat.book[id])continue
      const b=create('button',''),pic=create('canvas','')
      pic.width=56;pic.height=48
      drawCharacter(pic.getContext('2d'),skinList(c)[0][0],28,43,34,0)
      b.append(pic,create('span',c.name));b.dataset.hero=id;b.onclick=()=>describe(c);roster.append(b)
    }
    el('gate-load').hidden=true;el('gate-sheet').hidden=false
    describe(classes.find(item=>item.id==='glad'))
  }
  function screenMessage(s,ok=false){
    const box=el('gate-msg');box.textContent=s;box.classList.toggle('gate-ok',ok)
  }
  function setVisible(visible){
    pwd.type=visible?'text':'password'
    eye.setAttribute('aria-label',visible?'Ocultar senha':'Mostrar senha')
    eye.setAttribute('aria-pressed',String(visible))
  }
  // etapa: '' (entrar ou criar conta), 'pedir' (só o e-mail, para receber o link) ou 'nova' (a senha nova, vindo do link).
  function mode(isNew,etapa='') {
    register=isNew;passo=etapa;screenMessage('');setVisible(false)
    const duas=register||passo==='nova'
    repeat.disabled=!duas;repeat.required=duas;repeat.value=''
    pwd.value='';pwd.placeholder=duas?'Mín. 6 caracteres':''
    pwd.autocomplete=duas?'new-password':'current-password'
    el('gate-repeat').hidden=!duas
    for(const n of [pwd.parentNode,form.querySelector('label[for=rp-pass]')])n.hidden=passo==='pedir'
    for(const n of [email,form.querySelector('label[for=rp-email]')])n.hidden=passo==='nova'
    forgot.hidden=register||!!passo
    el('gate-heading').textContent=passo==='nova'?'Criar senha nova':passo?'Esqueci a senha':register?'Criar conta':'Entrar no jogo'
    switcher.textContent=register||passo?'Fazer login':'Criar conta'
    switcher.previousElementSibling.textContent=passo?'Lembrou a senha?':register?'Já tem uma conta?':'Ainda não tem conta?'
    update()
  }
  function update(){
    const block=waiting||checking
    submit.disabled=block||!booted
    submit.textContent=waiting?(passo==='nova'?'Salvando…':passo?'Enviando…':register?'Criando conta…':'Entrando…'):checking?'Verificando sessão…':!booted?'Carregando…':passo==='nova'?'Salvar senha':passo?'Enviar link':register?'Criar conta':'Entrar'
    for(const n of [eye,switcher,forgot,el('gate-close')])n.disabled=waiting
    email.disabled=waiting||passo==='nova';pwd.disabled=waiting||passo==='pedir';repeat.disabled=waiting||!register&&passo!=='nova'
    for(const n of root.querySelectorAll('[data-enter] span'))n.textContent=account?'Continuar':n.parentNode.classList.contains('gate-login')?'Login':'Jogar agora'
  }
  function enter(note=''){
    if(account){openRoster();return}
    abre('login')
    if(note)screenMessage(note)
    if(matchMedia('(pointer:fine)').matches)email.focus({preventScroll:true})
  }
  function openRoster(){
    if(!booted||!window.RPWorld?.hasSession())return
    dismiss()
    window.rpShowCharacters()
  }
  function dismiss(){
    if(aviso.open)aviso.close()
    if(dialog.open)dialog.close()
    form.reset();root.hidden=true;clearInterval(frame)
    document.body.removeAttribute('data-cover')
    document.querySelector('.shell').inert=false
  }
  function home(note=''){
    account=false;root.hidden=false;document.body.setAttribute('data-cover','')
    document.querySelector('.shell').inert=true
    scroller.scrollTop=0
    form.reset()
    if(note||noApp)enter(note);else abre('inicio')
  }
  function navigate(id){
    if(id==='login'){enter();return}
    if(id==='inicio'){abre('inicio');return}
    const target=el(id)
    if(!target)return
    if(dialog.open)dialog.close()
    scroller.scrollTo({top:target.offsetTop,behavior:reduced.matches?'instant':'smooth'})
    const first=target.querySelector('button')
    first?.focus({preventScroll:true})
  }
  root.querySelectorAll('a[href^="#"]').forEach(a=>a.onclick=e=>{e.preventDefault();navigate(a.hash.slice(1))})
  root.querySelectorAll('[data-enter]').forEach(b=>b.onclick=()=>enter())
  // Cancelar e Esc voltam para a tela inicial; dela, Esc mostra o guia do jogo.
  const sai=()=>{if(waiting)return;if(noApp||porta()==='inicio')dialog.close();else{mode(false);painel('inicio')}}
  el('gate-close').onclick=sai
  dialog.oncancel=e=>{if(waiting||!noApp&&porta()!=='inicio'){e.preventDefault();sai()}}
  el('gate-jogar').onclick=()=>enter()
  dialog.querySelectorAll('[data-porta]').forEach(b=>b.onclick=()=>painel(b.dataset.porta))
  dialog.onclose=()=>{
    pwd.value='';repeat.value='';setVisible(false)
    if(!root.hidden&&!dialog.open){
      guide.hidden=false
      breathe()
      root.querySelector('.gate-login').focus({preventScroll:true})
    }
    if(location.hash==='#login')history.replaceState(history.state,'',location.pathname+location.search)
  }
  eye.onclick=()=>setVisible(pwd.type==='password')
  switcher.onclick=()=>{mode(!register&&!passo);(email.value?pwd:email).focus()}
  forgot.onclick=()=>{mode(false,'pedir');email.focus()}
  // O aviso abre por cima do login e não apaga o que já foi digitado. O endereço com #privacidade abre direto nele.
  const abreAviso=()=>{if(!aviso.open){aviso.showModal();aviso.scrollTop=0}}
  el('gate-privacy').onclick=abreAviso
  el('gate-aviso-fecha').onclick=()=>aviso.close()
  window.addEventListener('hashchange',()=>{const alvo={'#login':'login','#baixar':'inicio','#celular':'celular','#pc':'pc'}[location.hash];if(alvo&&!root.hidden&&!waiting)alvo==='login'?enter():abre(alvo)})
  const nav=[...root.querySelectorAll('nav a')]
  nav[0].classList.add('current')
  scroller.onscroll=()=>{
    const now=scroller.scrollTop+scroller.clientHeight*.43
    const current=now>=el('sobre').offsetTop?'#sobre':now>=heroes.offsetTop?'#herois':''
    for(const a of nav)a.classList.toggle('current',a.hash===current)
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    if(waiting||!booted||checking)return
    if((register||passo==='nova')&&pwd.value!==repeat.value){screenMessage('As senhas precisam ser iguais.');repeat.focus();return}
    waiting=true;update();screenMessage('')
    try{
      if(passo==='pedir'){
        await RPWorld.pedirSenha(email.value.trim())
        screenMessage('Se este e-mail tem conta, o link para criar a senha nova chega em alguns minutos. Olhe também o spam.',true);return
      }
      if(passo==='nova'){
        const dono=await RPWorld.trocarSenha(chaveSenha,pwd.value)
        mode(false);email.value=dono;screenMessage('Senha trocada. Entre com a senha nova.',true);return
      }
      const signed=await RPWorld.signIn(register)
      if(!signed){mode(false);screenMessage('Confirme o e-mail de cadastro e depois faça login.',true);return}
      account=true;openRoster()
    }catch(error){screenMessage(error.message)}
    finally{waiting=false;pwd.value=repeat.value='';setVisible(false);update()}
  }
  // Stop game shortcuts before the game installs its window listeners.
  for(const event of ['keydown','keyup','keypress'])window.addEventListener(event,e=>{
    if(!root.hidden)e.stopImmediatePropagation()
  },true)
  const shell=document.querySelector('.shell')
  shell.inert=true
  // A caverna já está aberta no HTML. Ative o foco modal sem esperar o jogo ou a sessão.
  dialog.removeAttribute('open')
  dialog.showModal()
  if(chaveSenha)mode(false,'nova')
  else if(volta.has('error'))screenMessage('Este link venceu ou já foi usado. Tente entrar ou peça outro em Esqueci a senha.')
  else if(volta.get('type')==='signup')screenMessage('E-mail confirmado. Faça login.',true)
  painel(porta()||'inicio')
  if(porta()==='login'&&matchMedia('(pointer:fine)').matches)(chaveSenha?pwd:email).focus({preventScroll:true})
  if(location.hash==='#privacidade')abreAviso()
  update()
  // O voltar do aplicativo (voltar.js): do aviso para o login, do guia para o login, de Criar conta para Entrar. No login, false: sair.
  function voltar(){
    if(aviso.open){aviso.close();return true}
    if(!dialog.open){noApp?enter():abre('inicio');return true}
    if(waiting)return true
    if(porta()==='login'&&(register||passo)){mode(false);return true}
    if(!noApp&&porta()!=='inicio'){sai();return true}
    return false
  }
  window.RPWelcome={home,dismiss,voltar,async ready(){
    booted=true;checking=true;update()
    try{setupGuide()}catch(e){console.error(e);el('gate-load').textContent='Não foi possível abrir o guia. Recarregue a página.'}
    if(passo==='nova'){checking=false;update();return} // veio trocar a senha: a sessão guardada aqui não abre o jogo por cima
    try{
      const logged=await window.RPWorld.initial()
      account=!!logged
      if(account&&dialog.open&&!('divulga' in raiz.dataset)){if(aviso.open)aviso.onclose=()=>{aviso.onclose=null;openRoster()};else openRoster()}
    }catch(error){enter(error.message)}finally{checking=false;update()}
  }}
})()
