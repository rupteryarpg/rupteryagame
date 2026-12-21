;(() => {
  'use strict'
  const el=id=>document.getElementById(id)
  const root=el('rp-cover'),scroller=root.querySelector('.gate-scroll')
  const dialog=el('gate-access'),form=el('rp-login'),submit=el('gate-submit'),email=el('rp-email')
  const pwd=el('rp-pass'),repeat=el('gate-confirm'),switcher=el('rp-register'),eye=el('gate-eye')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const stories={
    glad:['Linha de frente','Espada e escudo','Chame os inimigos para perto, bloqueie a passagem e abra espaço para o grupo. Depois de uma carga, use o redemoinho para atingir os adversários ao redor.'],
    arch:['Ataque à distância','Arco','Escolha um corredor livre para atravessar vários alvos com uma flecha. Recue antes de ser cercado e use uma chuva de flechas contra grupos parados.'],
    mage:['Controle à distância','Magia arcana','Abra o vórtice para puxar o grupo até um ponto e erga o jardim de cristal sobre ele. O passo astral dá espaço para lançar o próximo feitiço.'],
    viking:['Combate corpo a corpo','Machado','Sacrifique um pouco de vida para eletrificar o machado. Combine a runa com ataques rápidos e acompanhe a trajetória de ida e volta do arremesso.'],
    pyro:['Dano em área','Magia de fogo','Corra com os inimigos atrás e vire com o sopro do dragão quando eles formarem fila. Derrube a chuva de meteoros sobre o grupo e recue deixando o chão em brasas.'],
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
  const guide=el('gate-guide')
  const create=(tag,txt)=>{const e=document.createElement(tag);e.textContent=txt;return e}
  const roster=el('gate-roster'),art=el('gate-hero-art'),heroes=el('herois')
  let sheetHero=null,frame=0,canSee=false,register=false,waiting=false,account=false,checking=false,booted=false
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
    for(const [i,ca] of [...root.querySelectorAll('.gate-journey canvas')].entries()){
      const c=ca.getContext('2d');c.imageSmoothingEnabled=false
      c.translate(64,66);c.scale(.38,.38)
      RPKit.decor(c,['ctShrine','olTemple','deathArch'][i],0,0)
    }
  }
  function screenMessage(s,ok=false){
    const box=el('gate-msg');box.textContent=s;box.classList.toggle('gate-ok',ok)
  }
  function setVisible(visible){
    pwd.type=visible?'text':'password'
    eye.setAttribute('aria-label',visible?'Ocultar senha':'Mostrar senha')
    eye.setAttribute('aria-pressed',String(visible))
  }
  function mode(isNew) {
    register=isNew;screenMessage('');setVisible(false)
    repeat.disabled=!register;repeat.required=register;repeat.value=''
    pwd.value='';pwd.placeholder=register?'Mín. 6 caracteres':''
    pwd.autocomplete=register?'new-password':'current-password'
    el('gate-repeat').hidden=!register
    el('gate-heading').textContent=register?'Criar conta':'Entrar no jogo'
    switcher.textContent=register?'Fazer login':'Criar conta'
    switcher.previousElementSibling.textContent=register?'Já tem uma conta?':'Ainda não tem conta?'
    update()
  }
  function update(){
    const block=waiting||checking
    submit.disabled=block||!booted
    submit.textContent=waiting?(register?'Criando conta…':'Entrando…'):checking?'Verificando sessão…':!booted?'Carregando…':register?'Criar conta':'Entrar'
    for(const n of [email,pwd,eye,switcher,el('gate-close')])n.disabled=waiting
    repeat.disabled=waiting||!register
    for(const n of root.querySelectorAll('[data-enter] span'))n.textContent=account?'Continuar':n.parentNode.classList.contains('gate-login')?'Login':'Jogar agora'
  }
  function enter(note=''){
    if(account){openRoster();return}
    if(!dialog.open){
      guide.hidden=true
      mode(false)
      dialog.showModal()
      dialog.scrollTop=0
      clearInterval(frame)
    }
    if(note)screenMessage(note)
    if(matchMedia('(pointer:fine)').matches)email.focus({preventScroll:true})
  }
  function openRoster(){
    if(!booted||!window.RPWorld?.hasSession())return
    dismiss()
    window.rpShowCharacters()
  }
  function dismiss(){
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
    enter(note)
  }
  function navigate(id){
    if(id==='login'){enter();return}
    const target=el(id)
    if(!target)return
    scroller.scrollTo({top:target.offsetTop,behavior:reduced.matches?'instant':'smooth'})
    const first=target.querySelector('button')
    first?.focus({preventScroll:true})
  }
  root.querySelectorAll('a[href^="#"]').forEach(a=>a.onclick=e=>{e.preventDefault();navigate(a.hash.slice(1))})
  root.querySelectorAll('[data-enter]').forEach(b=>b.onclick=()=>enter())
  el('gate-close').onclick=()=>{if(!waiting)dialog.close()}
  dialog.oncancel=e=>{if(waiting)e.preventDefault()}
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
  switcher.onclick=()=>{mode(!register);(email.value?pwd:email).focus()}
  window.addEventListener('hashchange',()=>{if(location.hash==='#login'&&!root.hidden&&!dialog.open)enter()})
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
    if(register&&pwd.value!==repeat.value){screenMessage('As senhas precisam ser iguais.');repeat.focus();return}
    waiting=true;update();screenMessage('')
    try{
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
  if(matchMedia('(pointer:fine)').matches)email.focus({preventScroll:true})
  update()
  window.RPWelcome={home,dismiss,async ready(){
    booted=true;checking=true;update()
    try{setupGuide()}catch(e){console.error(e);el('gate-load').textContent='Não foi possível abrir o guia. Recarregue a página.'}
    try{
      const logged=await window.RPWorld.initial()
      account=!!logged
      if(account&&dialog.open)openRoster()
    }catch(error){enter(error.message)}finally{checking=false;update()}
  }}
})()
