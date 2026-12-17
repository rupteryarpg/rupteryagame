;(()=>{
  'use strict'
  const botao=document.createElement('button')
  botao.id='rp-jornada';botao.className='small';botao.textContent='Jornada'
  botao.title='Nível, treino e bestiário (L)'
  document.querySelector('.topright').prepend(botao)
  const dlg=document.createElement('dialog')
  dlg.id='jr';dlg.setAttribute('aria-labelledby','jr-titulo')
  dlg.innerHTML=`<header><div><small>RUPTERYA</small><h2 id="jr-titulo">Jornada</h2></div><button id="jr-sair" aria-label="Fechar">×</button></header>
  <nav><button data-v="heroi">Herói</button><button data-v="bot">Bot</button><button data-v="skills">Skills</button><button data-v="livro">Bestiário</button><button data-v="treino">Treino</button></nav>
  <main>
   <section id="jr-heroi">
    <article><small id="jr-funcao"></small><h3 id="jr-nv"></h3><progress id="jr-xp"></progress><p id="jr-total"></p>
    <div class="jr-grid" id="jr-numeros"></div></article>
    <article><small>CAÇA CONTÍNUA</small><h3 id="jr-estado"></h3><p id="jr-dica"></p>
    <p id="jr-relato" role="status"></p><div class="jr-acoes"><button id="jr-ajustar">Configurar bot</button><button id="jr-cacar"></button></div></article>
   </section>
   <section id="jr-bot" hidden></section>
   <section id="jr-skills" hidden>
    <article><small id="jr-ritmo"></small><h3>Skills do personagem</h3><div id="jr-pericias"></div>
    <p>As taxas indicam o ganho de prática. Toque em uma skill para escolher o equipamento de treino.</p></article>
   </section>
   <section id="jr-livro" hidden>
    <div class="jr-resumo"><b id="jr-pontos"></b><select id="jr-filtro" aria-label="Filtrar por mapa"><option value="">Todos os mapas</option></select></div>
    <div id="jr-fichas"></div>
   </section>
   <section id="jr-treino" hidden>
    <article><div class="jr-resumo"><small id="jr-arma"></small><select id="jr-escolha" aria-label="Equipamento de treino"></select></div><h3 id="jr-skill"></h3><progress id="jr-progresso"></progress><p id="jr-bonus"></p></article>
    <article><div class="jr-campo"><canvas id="jr-modelo" width="192" height="68"></canvas></div>
     <h3 id="jr-dummy">Boneco de treino</h3><p id="jr-cargas"></p>
     <div id="jr-escudos" hidden>
       <div class="jr-resumo"><b id="jr-quantos"></b><button id="jr-adicionar">+1 boneco · 2.500 ouro</button></div>
       <p id="jr-golpes"></p>
     </div>
     <div class="jr-acoes"><button id="jr-iniciar"></button><button id="jr-comprar">+500 por 2.500 ouro</button></div>
     <p id="jr-regra"></p><p>Cada carga dura 2 segundos. O treino continua com o jogo fechado e termina quando as cargas acabam. Caminhar interrompe o treino.</p>
    </article>
   </section>
  </main>`
  document.body.append(dlg)
  const el=k=>dlg.querySelector('#jr-'+k)
  const fmt=n=>n.toLocaleString('pt-BR')
  const texto=(k,v)=>{if(el(k).textContent!==v)el(k).textContent=v}
  const barra=(k,v,max)=>{el(k).max=max;el(k).value=v}
  let aba='heroi',assinatura='',ultimaLista=''
  const secoes=['heroi','bot','skills','livro','treino']
  const bot=montarBot(el('bot'))
  const taxa=k=>fmt(Progressao.ritmo(p.id,k)/10)+'×'
  const defesaAtual=nivel=>{
    const {def,mdef}=Progressao.protecao(nivel)
    return '+'+def+' de defesa física e +'+mdef+' de defesa mágica.'
  }
  const uso=k=>{
    if(k==='armor')return defesaAtual(Progressao.pericia(p.jornada,k).nivel)+' Na caça, até um ganho a cada '+fmt(Progressao.intervaloArmor)+' s por personagem.'
    if(k==='magic')return 'Gastar mana · '+(p.id==='mage'||p.id==='pyro'?'+2 de poder mágico e +4 mana por nível.':'+2 de mana por nível e +1 de poder mágico a cada 2.')
    if(k===Progressao.principal(p.id))return 'Abater criaturas · +1 de ataque a cada 2 níveis.'
    return 'Treino no boneco · sem bônus para a arma desta classe.'
  }
  function escolher(k){
    if(p.jornada.treino&&p.jornada.foco!==k)Jornada.parar()
    if(p.jornada.foco!==k){
      if(p.jornada.foco==='armor')p.jornada.restoEscudo=p.jornada.resto
      p.jornada.resto=k==='armor'?p.jornada.restoEscudo:0
    }
    p.jornada.foco=k
    window.rpSaveTown?.();mostrar('treino')
  }
  for(const [k,nome] of Object.entries(Progressao.nomes)){
    el('escolha').add(new Option(Progressao.armas[k],k))
    const b=document.createElement('button')
    b.type='button';b.dataset.skill=k
    b.innerHTML='<b></b><span></span><progress></progress><small></small>'
    b.onclick=()=>escolher(k)
    el('pericias').append(b)
  }
  el('escolha').onchange=()=>escolher(el('escolha').value)
  function painelSkills(){
    texto('ritmo',p.c.name+' · Prática por classe')
    for(const b of el('pericias').children){
      const k=b.dataset.skill,v=Progressao.pericia(p.jornada,k)
      b.querySelector('b').textContent=Progressao.nomes[k]+' '+v.nivel
      b.querySelector('span').textContent=fmt(v.parte)+' / '+fmt(v.meta)+' · '+taxa(k)
      b.querySelector('progress').max=v.meta
      b.querySelector('progress').value=v.parte
      b.querySelector('small').textContent=uso(k)
    }
  }
  function mostrar(id){
    aba=id
    for(const a of secoes)el(a).hidden=a!==id
    for(const b of dlg.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.dataset.v===id))
    dlg.querySelector('main').scrollTop=0
    if(id==='bot')bot.mostrar()
    atualizar()
  }
  const foto=(id,c)=>{
    const a=RAW[id],u=a.anims.idle,im=imgs[id]?.idle
    if(!im?.naturalWidth)return
    const ctx=c.getContext('2d'),z=42/Math.max(1,a.height)
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(im,0,0,u.w,u.h,Math.round(32-a.ax*z),Math.round(54-a.foot*z),Math.round(u.w*z),Math.round(u.h*z))
  }
  function livro(){
    const j=p.jornada,filtro=el('filtro').value
    const catalogo=Frontier.special.filter(z=>z.kinds.length&&z.id)
    const chaves=[...new Set(catalogo.flatMap(z=>z.kinds))].filter(id=>MOB_TYPES[id]&&!MOB_TYPES[id].passive)
    const total=chaves.filter(id=>j.abates[id]>=Progressao.marcos(MOB_TYPES[id])[2]).length
    texto('pontos',total+' / '+chaves.length+' completos · '+Progressao.pontos(j,MOB_TYPES)+' pontos')
    const chave=[p.id,filtro,...chaves.map(id=>id+(j.abates[id]||0))].join('/')
    if(chave===ultimaLista)return
    ultimaLista=chave
    const abertos=new Set([...el('fichas').querySelectorAll('details[open]')].map(d=>d.dataset.id))
    el('fichas').replaceChildren()
    for(const id of chaves.sort((a,b)=>Number(!j.abates[a])-Number(!j.abates[b])||MOB_TYPES[a].level-MOB_TYPES[b].level)){
      const locais=catalogo.filter(z=>z.kinds.includes(id))
      if(filtro&&!locais.some(z=>z.key===filtro))continue
      const q=j.abates[id]||0,m=MOB_TYPES[id],[a,b,fim,pts]=Progressao.marcos(m)
      const grau=q>=fim?3:q>=b?2:q>=a?1:0
      const ficha=document.createElement('details')
      ficha.open=abertos.has(id);ficha.dataset.id=id;ficha.dataset.grau=grau
      ficha.innerHTML='<summary><canvas width="64" height="64"></canvas><div><b></b><small></small><progress></progress></div><strong></strong></summary><p></p>'
      foto(id,ficha.querySelector('canvas'))
      ficha.querySelector('b').textContent=m.name
      ficha.querySelector('small').textContent=(m.boss?'Chefe · ':'')+'Nv. '+m.level+' · '+fmt(q)+' abates'
      const barra=ficha.querySelector('progress');barra.max=fim;barra.value=Math.min(q,fim)
      ficha.querySelector('strong').textContent=grau===3?'★ +'+pts:grau+'/3'
      const proximo=grau===3?'Domínio · +5% de dano nesta espécie.':'Próximo marco em '+fmt([a,b,fim][grau]-q)+' abates.'
      ficha.querySelector('p').textContent=[
        locais.map(z=>z.name).join(' · '),
        grau>=1?fmt(m.hp)+' PV · '+fmt(m.xp)+' XP base':'Com '+a+' abates, descubra vida e XP.',
        grau>=2?'Ataque base '+m.dmg+' · Alcance '+m.range+' SQM':'Com '+b+' abates, revele o ataque.',
        grau===3?null:'Com '+fmt(fim)+' abates, +5% de dano e '+pts+' pontos.',
        proximo].filter(Boolean).join('\n')
      el('fichas').append(ficha)
    }
  }
  function boneco(){
    const g=el('modelo').getContext('2d')
    g.imageSmoothingEnabled=false;g.clearRect(0,0,192,g.canvas.height)
    const ativo=p.jornada.treino
    if(p.jornada.foco==='armor')return escudos(g,ativo)
    const id=costumes[p.id]||p.id,a=RAW[id],anim=ativo?['attack','attack1','melee'].find(k=>a.anims[k]):null
    const k=anim||'idle',u=a.anims[k],im=imgs[id]?.[k]
    const z=42/a.height,t=(worldTime%2)/2,f=Math.min(u.n-1,Math.floor((ativo?Math.min(1,t*2):t)*u.n))
    const arco=Progressao.distancia(p.id)>1
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
    rect(1,57,190,2,'#51543a');rect(21,59,147,1,'#363e2f')
    if(im?.naturalWidth){
      g.save();g.translate(arco?45:88,57);if(a.mirror??drawnFacingLeft.has(id))g.scale(-1,1)
      g.drawImage(im,f*u.w,0,u.w,u.h,Math.round(-a.ax*z),Math.round(-a.foot*z),Math.round(u.w*z),Math.round(u.h*z));g.restore()
    }
    const x=126+(ativo&&t>.39&&t<.51?2:0)
    rect(115,54,25,3,'#885034');rect(x-2,24,5,31,'#72462d');rect(x-1,22,2,31,'#bc8442')
    rect(x-15,26,31,4,'#a96b38');rect(x-7,22,16,19,'#784127');rect(x-6,22,13,16,'#d4a04e')
    rect(x-4,11,10,10,'#ac713c');rect(x-3,11,7,8,'#edbd62');rect(x-1,14,2,2,'#542e29')
    rect(x-4,25,10,10,'#ac3832');rect(x-2,27,6,6,'#ffe5a0');rect(x,29,2,2,'#c64f34')
    if(ativo&&arco&&t>.21&&t<.43)rect(56+Math.floor(313*(t-.21)),28,8,3,'#9df4ff')
    if(ativo&&t>.39&&t<.52){rect(x-11,25,2,11,'#fff1b1');rect(x-15,29,10,2,'#fff1b1')}
  }
  // O intervalo de 2 s é dividido igualmente entre os atacantes. O relógio
  // do desenho é o mesmo que contabiliza os bloqueios (inclusive após pausa).
  function escudos(g,ativo){
    const j=p.jornada,n=j.bonecos,t=j.resto
    const x0=96,y0=62,rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
    const ordem=[0,4,2,6,1,5,3,7]
    const pos=ordem.slice(0,n).map((lado,i)=>{
      const ang=lado*Math.PI/4
      return {x:x0+Math.round(64*Math.cos(ang)),y:y0+Math.round(33*Math.sin(ang)),i,ang}
    })
    const sombra=(x,y,w)=>{rect(x-w,y-1,w*2,3,'#101c18');rect(x-w+2,y-2,w*2-4,5,'#101c18')}
    const desenhar=({x,y,i,ang})=>{
      const ate=ativo?((i+1)*2000/n-t+2000)%2000:1000
      const ataque=ate<210?1-ate/210:ate>1810?(ate-1810)/190:0
      const dx=Math.cos(ang),dy=Math.sin(ang)
      sombra(x,y,10)
      rect(x-8,y-3,16,3,'#825636');rect(x-2,y-15,4,13,'#ae7743')
      rect(x-10,y-17,20,3,'#905732');rect(x-5,y-18,10,11,'#734029')
      rect(x-4,y-17,8,9,'#cea05c');rect(x-4,y-25,8,7,'#935730');rect(x-3,y-25,6,6,'#ecc574')
      rect(x-3,y-22,2,2,'#522c20');rect(x+1,y-22,2,2,'#522c20')
      rect(x-3,y-15,6,5,'#994632');rect(x-1,y-14,2,3,'#ffde8e')
      const largo=13+ataque*(Math.hypot(x-x0,y-y0)-26)
      for(let k=0;k<largo;k++)rect(x-dx*k,y-16-dy*k,2,3,k<7?'#754323':'#d3a461')
      rect(x-dx*largo-2,y-18-dy*largo,6,6,'#895332')
      rect(x-dx*largo-1,y-18-dy*largo,4,4,'#ead097')
    }
    for(const v of pos)if(v.y<=y0)desenhar(v)
    const id=costumes[p.id]||p.id,a=RAW[id],u=a.anims.idle,im=imgs[id]?.idle,z=32/a.height
    sombra(x0,y0,14)
    const indice=Math.floor(t*n/2000)%n,seg=pos[indice]
    if(im?.naturalWidth){
      g.save();g.translate(x0,y0)
      if(Boolean(a.mirror??drawnFacingLeft.has(id))!==(seg.x<x0))g.scale(-1,1)
      const frame=Math.floor(worldTime*6)%u.n
      g.drawImage(im,frame*u.w,0,u.w,u.h,Math.round(-a.ax*z),Math.round(-a.foot*z),Math.round(u.w*z),Math.round(u.h*z))
      g.restore()
    }
    for(const v of pos)if(v.y>y0)desenhar(v)
    const desde=t% (2000/n),impacto=ativo&&j.bloqueios>0&&desde<135
    const dir=impacto?pos[(indice+n-1)%n]:seg
    const sx=x0+Math.cos(dir.ang)*13,sy=y0-14+Math.sin(dir.ang)*11
    rect(sx-6,sy-7,13,11,'#e0bd79');rect(sx-4,sy+4,9,3,'#d3a15b')
    rect(sx-5,sy-6,11,9,impacto?'#ecffff':'#416581')
    rect(sx-1,sy-5,3,10,'#f4de9a');rect(sx-4,sy-3,9,2,'#f4de9a')
    if(impacto)for(let i=0;i<6;i++){
      const r=8+desde/23
      rect(sx+Math.cos(i*1.05)*r,sy+Math.sin(i*1.05)*r,2,2,'#ffefaa')
    }
  }
  function atualizar(){
    if(!dlg.open||!p)return
    if(p.dead){dlg.close();return}
    if(aba==='bot')return bot.atualizar()
    if(aba==='skills')return painelSkills()
    const j=p.jornada,k=j.foco,skill=Progressao.pericia(j,k),nome=Progressao.nomes[k],cargas=j.estoque[k]
    if(aba==='livro')return livro()
    if(aba==='treino'){
      const local=Frontier.town(p)&&!p.step,escudo=k==='armor'
      el('escudos').hidden=!escudo
      const altura=escudo?102:68
      if(el('modelo').height!==altura)el('modelo').height=altura
      if(escudo){
        texto('quantos',j.bonecos+' / 8 bonecos')
        el('adicionar').disabled=!local||j.bonecos>=8||p.gold<Progressao.precoBoneco
        texto('adicionar',j.bonecos===8?'Grupo completo':'+1 boneco · '+fmt(Progressao.precoBoneco)+' ouro')
        texto('golpes',fmt(j.bloqueios)+' bloqueios · '+j.bonecos+'× de prática. Cada boneco ataca uma vez por rodada. O escudo bloqueia sem perder vida.')
      }
      el('escolha').value=k
      el('escolha').disabled=j.treino
      texto('arma',Progressao.armas[k]+' de treino · '+taxa(k)+' da classe')
      texto('skill',nome+' '+skill.nivel)
      barra('progresso',skill.parte,skill.meta)
      texto('bonus',fmt(skill.parte)+' / '+fmt(skill.meta)+' de prática · +'+fmt(4*Progressao.ritmo(p.id,k)/10*(escudo?j.bonecos:1))+' por carga')
      texto('dummy',escudo?'Treino de escudo · Armor':j.treino?'Treinando no boneco':'Boneco de treino')
      texto('cargas',fmt(cargas)+' cargas · '+Math.floor(cargas/30)+' min '+cargas*2%60+' s · '+fmt(p.gold)+' ouro')
      texto('iniciar',j.treino?'Pausar treino':'Treinar')
      el('iniciar').disabled=!j.treino&&(!local||!cargas)
      el('comprar').disabled=!local||p.gold<2500
      texto('regra',local?(escudo?defesaAtual(skill.nivel)+' Após Armor 10, o bônus cresce mais devagar. Os equipamentos consideram o nível completo.':uso(k)):'Para treinar ou comprar cargas, pare na Praça da Fonte.')
      return
    }
    const b=j.bot,st=window.rupteryaRPG.stats(),farm=RHUNT.farm(),roda=RHUNT.circuito()
    texto('funcao',p.c.name+' · '+(b.modo==='box'?'Box · meta de '+b.grupo:'Kite · '+b.distancia+' SQMs'))
    texto('nv','Nível '+p.level)
    barra('xp',p.xp,needXP())
    texto('total','Taxa '+Progressao.taxa(p.level)+'× · '+fmt(p.xp)+' / '+fmt(needXP())+' XP · '+fmt(needXP()-p.xp)+' para o próximo nível')
    const nums=[['Vida',st.hp],['Mana',st.mp],['Ataque',st.atk],['Def. física',st.def],['Def. mágica',st.mdef],[Progressao.nomes[Progressao.principal(p.id)],st.skills[Progressao.principal(p.id)]]]
    if(assinatura!==JSON.stringify(nums)){
      assinatura=JSON.stringify(nums)
      el('numeros').replaceChildren()
      for(const [rotulo,n] of nums){
        const linha=document.createElement('div'),v=document.createElement('b')
        v.textContent=fmt(n);linha.append(rotulo,v);el('numeros').append(linha)
      }
    }
    const viagem=Progressao.projetar(roda,8*3600000,MOB_TYPES)
    const teste={level:p.level,xp:p.xp}
    if(viagem)viagem.xp=Progressao.avancar(teste,viagem.xp).xp
    texto('estado',j.treino?'Treino em andamento':viagem?'Pronto para sair':farm.on?'Medindo a caça':'Automático desligado')
    texto('dica',viagem?'Em 8 h, cerca de '+fmt(viagem.xp)+' XP e nível '+teste.level+'. Pode fechar a aba. Ao voltar, você recebe XP, ouro, abates e prática de skills. Chefes, drops e bônus de série ficam de fora.':
      'Ative o automático na área de caça. Após 1 min e 5 abates comuns, mantenha pelo menos 45% de vida e um abate nos últimos 30 s para progredir com a aba fechada.')
    texto('relato',Jornada.relato())
    texto('cacar',Frontier.town(p)?'Ir aos Arredores':farm.on?'Desligar automático':'Ativar automático')
  }
  function abrir(id="heroi"){
    if(!ready||!p||p.dead||paused||window.RPMaps?.editing||document.body.hasAttribute('data-cover')||dlg.open)return
    keys={};pendingDir=null
    el('filtro').length=1
    for(const z of Frontier.special)if(z.id&&z.kinds.length)el('filtro').add(new Option(z.name,z.key))
    dlg.showModal();mostrar(id)
  }
  el('sair').onclick=()=>dlg.close()
  botao.onclick=()=>abrir()
  window.abrirSkills=()=>abrir('skills')
  window.abrirBot=()=>abrir('bot')
  el('ajustar').onclick=()=>mostrar('bot')
  el('adicionar').onclick=()=>{
    const j=p.jornada
    if(!Frontier.town(p)||p.dead||p.step||j.foco!=='armor'||j.bonecos>=8||p.gold<Progressao.precoBoneco)return
    p.gold-=Progressao.precoBoneco;j.bonecos++
    window.rpSaveTown?.();updateUI();atualizar();boneco()
  }
  for(const b of dlg.querySelectorAll('nav button'))b.onclick=()=>mostrar(b.dataset.v)
  el('filtro').onchange=livro
  el('cacar').onclick=()=>{
    dlg.close()
    if(Frontier.town(p)){Jornada.parar();Frontier.go(1)}
    else if(RHUNT.farm().on)RHUNT.desligar()
    else RHUNT.ligar()
  }
  el('iniciar').onclick=()=>{
    if(p.jornada.treino)Jornada.parar()
    else if(Frontier.town(p)&&!p.step&&p.jornada.estoque[p.jornada.foco]){
      path=[];walkGoal=null;target=null;auto=false;p.jornada.treino=true;window.rpSaveTown?.()
    }
    atualizar()
  }
  el('comprar').onclick=()=>{
    if(!Frontier.town(p)||p.step||p.gold<2500)return
    p.gold-=2500;p.jornada.estoque[p.jornada.foco]+=500;window.rpSaveTown?.();updateUI();atualizar()
  }
  window.addEventListener('keydown',e=>{
    if(dlg.open){
      e.stopImmediatePropagation()
      if(e.target.id==='bt-nome'&&e.key==='Enter'){e.preventDefault();document.getElementById('bt-salvar').click();return}
      if(e.key.toLowerCase()==='l'&&!e.repeat&&!e.target.closest('input,select,textarea'))dlg.close()
    }else if(e.key.toLowerCase()==='l'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,select,textarea,[contenteditable]'))abrir()
  },true)
  setInterval(()=>{if(!document.hidden&&dlg.open&&aba==='treino'&&p?.jornada.foco==='armor')boneco()},40)
  setInterval(()=>{
    if(dlg.open){atualizar();if(aba==='treino'&&p?.jornada.foco!=='armor')boneco()}
    if(ready&&p){
      const msg=p.jornada.treino?'Treino · '+p.jornada.estoque[p.jornada.foco]:RHUNT.circuito()?'Idle pronto':'Jornada'
      if(botao.textContent!==msg)botao.textContent=msg
    }
  },160)
})();
