// Menu DEV (F4): dungeons e rupturas de teste, monstros locais, nível, Poeira Estelar e itens do próprio herói, e chefes de sala a qualquer hora. O servidor autoriza dungeons, rupturas, nível, Poeira, itens e chefes.
// Só aparece para a conta do dono (comparada pelo SHA-256 do id da conta, sem guardar o id aqui).
// Os monstros de teste não vão para o servidor e não dão XP, ouro, Poeira nem itens. Quem está na mesma party vê os de
// teste dos outros (cópias que seguem o dono pelo status da party, a cada 0,5 s) e pode bater neles: o golpe vai para o dono,
// que aplica e devolve a vida. Os itens da mochila passam pelo servidor, ao contrário desses monstros.
const DevMenu=(()=>{
 const OWNER=['c02c0e46020acc0f1f3c5dfb1f4cdd56008a02407cabdd41401c4dd069a13779','5c33d93426a070b14293d00b2475142da758e54f5dc69c53f603bfb2c70cd7d7','51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93']
 // Conta do dono no banco de teste (prévias): só vale fora do endereço oficial. No servidor, servidor/dev-teste.sql.
 const OWNER_TESTE=['c1484623c947a560828bf6a02f9e07a9e3ad566471cc7ff9a23f86a06c8770be']
 const DIST=4,GRADES=['Normal','Branco','Azul','Vermelho','Premier']
 let allowed=false,checked=null,btn=null,win=null,grade=0,count=1,protect=true,serial=0,query=''
 const spawned=[]
 // ---------- quem pode ver ----------
 async function hash(t){
  const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))
  return [...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('')
 }
 async function check(){
  const id=window.RPWorld?.user?.()||null
  if(id===checked)return
  checked=id
  let ok=false
  try{ok=!!id&&!!crypto.subtle&&(window.RPBanco?.producao===false?[...OWNER,...OWNER_TESTE]:OWNER).includes(await hash(id))}catch{}
  if(checked!==id)return
  allowed=ok
  if(btn)btn.hidden=!ok
  if(!ok){if(win)Armory.hide(win);clear()}
 }
 function button(){
  if(btn)return
  const mapa=document.getElementById('worldMap');if(!mapa)return
  btn=document.createElement('button');btn.className='small';btn.id='rp-dev-menu';btn.hidden=!allowed
  btn.title='Menu DEV · Dungeons, rupturas, monstros, nível, Poeira, itens e chefes (F4)';btn.innerHTML='Dev <kbd>F4</kbd>'
  btn.onclick=toggle;mapa.before(btn)
 }
 // ---------- onde aparece ----------
 function spot(z,ahead){
  // Caminho livre até a casa, sem água, portais, área segura nem outra criatura.
  let q=[{gx:p.gx,gy:p.gy}],seen=new Set([p.gy*64+p.gx]),found=[]
  for(let step=1;step<=9&&q.length;step++){
   const next=[]
   for(const a of q)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const x=a.gx+dx,y=a.gy+dy,key=y*64+x
    if(seen.has(key)||!walkable(x,y)||portalAt(x,y))continue
    seen.add(key)
    const pos=center(x,y)
    if(Frontier.huntAt(pos)!==z||Frontier.nearGate(pos))continue
    next.push(pos)
    const d=tileDistance(p,pos)
    if(d>=DIST-1&&d<=DIST+1&&!occupied(x,y,null)&&!monsters.some(m=>!m.dead&&m.home.gx===x&&m.home.gy===y))found.push(pos)
   }
   q=next
  }
  if(!found.length)return null
  // Exatamente 4 SQM primeiro, depois do lado para onde o personagem olha, depois o mais em linha reta.
  const score=o=>Math.abs(tileDistance(p,o)-DIST)*100+(Math.sign(o.gx-p.gx)===ahead?0:30)+Math.abs(o.gy-p.gy)*3+Math.abs(Math.abs(o.gx-p.gx)-DIST)
  found.sort((a,b)=>score(a)-score(b))
  return found[0]
 }
 function where(){
  const z=Frontier.huntAt(p)
  if(!p||p.dead)return {error:'Você está morto.'}
  if(!z?.id||z.room)return {error:'Entre numa hunt para criar monstros.'}
  if(Frontier.nearGate(p))return {error:'Saia da área segura para criar monstros.'}
  return {z}
 }
 // ---------- criar ----------
 function make(id,eco,z,o,nivel){
  const a=MOB_TYPES[id]
  let cfg
  if(eco){
   const spec=window.RPEcosDados[id],lv=nivel||p.level
   cfg={...a,echo:true,name:'Eco · '+spec[0],title:'◆ Eco · '+spec[0]+' · '+lv+' · teste',zone:z.id,level:lv,
    hp:Math.round(42*lv+a.hp*.6),dmg:Math.max(1,Math.round(a.dmg*.7)),xp:0,gold:0,
    bar:Math.round(a.bar*.84),labelOffset:Math.round((a.labelOffset||a.bar)*.84),hitW:Math.round(a.hitW*.84)}
  }else cfg={...a,zone:z.id,title:(a.title||a.name)+' · teste'}
  cfg.dev=true
  const m=Ecos.actor(id,cfg,o.gx,o.gy)
  m.index=-1000-(++serial);m.seconds=Infinity;m.devPool=monsters;m.devKind=id;m.devEco=!!eco;m.devGrade=eco?0:grade
  if(!eco&&grade)Elites.assign(m,grade)
  monsters.push(m);spawned.push(m)
  burst(m.x,m.y-20,eco?'#c9a2ff':'#9fe0ff',10)
  return m
 }
 function spawn(id,eco){
  const w=where();if(w.error){say(w.error,true);return}
  hook()
  let made=0,last=null
  for(let i=0;i<count;i++){
   const o=spot(w.z,p.flip?-1:1);if(!o)break
   last=make(id,eco,w.z,o);made++
  }
  if(!made){say('Sem espaço livre a 4 SQM de você.',true);return}
  const name=last.cfg.name
  say((made>1?made+'× ':'')+name+' criado'+(made>1?'s':'')+' a 4 SQM.'+(made<count?' Só coube'+(made>1?'ram':'')+' '+made+'.':''))
  refresh()
 }
 function remove(m){
  const pool=m.devPool||monsters,n=pool.indexOf(m);if(n>=0)pool.splice(n,1)
  const k=spawned.indexOf(m);if(k>=0)spawned.splice(k,1)
  if(target===m){target=null;auto=false;path=[]}
  if(p?.pendingHit?.m===m)p.pendingHit=null
 }
 function clear(){for(const m of [...spawned])remove(m);refresh()}
 // ---------- combate só local ----------
 // O dano passa pela mesma conta das armas e habilidades. Só o registro final fica aqui,
 // longe do servidor e das recompensas.
 function hit(m,n){
  if(m.dead||m.devDown||!Number.isFinite(n)||n<=0)return
  n=paraCima(n)
  if(m.devDono){// cópia de outro jogador: o golpe vai para o dono pelo status da party
   golpes.push({d:m.devDono,u:m.devU,n,i:crypto.randomUUID(),t:Date.now()});m.aggro=true
   window.RPSom?.combat?.impact(m,true);float(m.x,m.y-42,'-'+n,'#ffe3ae');burst(m.x,m.y-20,'#e8b276',6);m.hp=Math.max(1,m.hp-n);return
  }
  m.hp=Math.max(0,m.hp-n);m.aggro=true
  window.RPSom?.combat?.impact(m,true)
  float(m.x,m.y-42,'-'+n,'#ffe3ae');burst(m.x,m.y-20,'#e8b276',6)
  if(m.hp<=0){m.hp=1;m.devDown=true;queueMicrotask(()=>die(m))}
  else if(!m.pendingHit)action(m,'hurt',.24)
 }
 function die(m){
  if(m.dead)return
  m.hp=0;settle(m);m.dead=true;m.moving=false;m.pendingHit=0;m.wind=m.bite=null;m.respawn=Infinity
  action(m,'death',.85);window.RPSom?.combat?.remote?.(m,'death')
  if(target===m){target=null;auto=false;path=[]}
  log(m.cfg.name+' (teste) derrotado · sem recompensa','good')
  setTimeout(()=>{remove(m);refresh()},1400)
 }
 function hook(){
  if(!damageMob.devHook){
   const inner=damageMob
   const wrap=function(m,n,...rest){
    if(!m?.cfg?.dev)return inner.call(this,m,n,...rest)
    const real=window.RPWorld
    window.RPWorld={...(real||{}),live:()=>true,registerHit:hit}
    try{return inner.call(this,m,n,...rest)}finally{window.RPWorld=real}
   }
   wrap.devHook=true;damageMob=wrap
  }
  if(!damagePlayer.devHook){
   const inner=damagePlayer
   const wrap=function(n,m,...rest){
    if(protect&&m?.cfg?.dev){float(p.x,p.y-42,'0','#9fd8ff');return}
    return inner.call(this,n,m,...rest)
   }
   wrap.devHook=true;damagePlayer=wrap
  }
 }
 // ---------- janela ----------
 function say(t,bad){
  const n=win?.body.querySelector('.dv-aviso');if(n){n.textContent=t;n.classList.toggle('bad',!!bad)}
  if(bad)notify(t)
 }
 const css=`#kt-dev .rw-content{display:flex;flex-direction:column;gap:7px;padding:7px 8px 9px;font:12px system-ui}
#kt-dev .dv-note{margin:0;color:#c9bb98;line-height:1.35}
#kt-dev h4{margin:4px 0 0;font:700 11px system-ui;letter-spacing:1px;text-transform:uppercase;color:#d8b56a}
#kt-dev .dv-row{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
#kt-dev .dv-row>span{color:#a99c7d;min-width:74px}
#kt-dev .dv-meu-nivel{margin:0}
#kt-dev .dv-meu-nivel>span{flex:0 0 100%}
#kt-dev .dv-meu-nivel [type=submit]{margin-left:auto}
#kt-dev button.dv{background:#17181e;color:#efe3c4;border:1px solid #6f5c36;border-radius:2px;padding:3px 7px;font:12px system-ui;cursor:pointer}
#kt-dev button.dv:hover{border-color:#d8b56a;background:#202129}
#kt-dev button.dv.on{background:#242634;border-color:#e7c674;color:#fff3cf}
#kt-dev button.dv small{color:#a99c7d;margin-left:4px}
#kt-dev .dv-list{display:grid;grid-template-columns:1fr 1fr;gap:4px}
#kt-dev .dv-list button{text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#kt-dev .dv-salas button{white-space:normal}
#kt-dev input[type=search]{width:100%;box-sizing:border-box;background:#0f0f15;color:#efe3c4;border:1px solid #6f5c36;padding:4px 6px;font:12px system-ui}
#kt-dev .dv-nivel{width:52px;box-sizing:border-box;background:#0f0f15;color:#efe3c4;border:1px solid #6f5c36;padding:3px 4px;font:13px system-ui;text-align:center;appearance:textfield;-moz-appearance:textfield}
#kt-dev .dv-quanta{width:78px}
#kt-dev .dv-nivel::-webkit-inner-spin-button{appearance:none;-webkit-appearance:none;margin:0}
#kt-dev label{display:flex;gap:6px;align-items:center;color:#d9ccaa}
#kt-dev .dv-say{min-height:16px;color:#9fe0b0}#kt-dev .dv-say.bad{color:#ff9a8a}
#kt-dev .dv-foot{display:flex;gap:6px;align-items:center;justify-content:space-between;border-top:1px solid #212330;padding-top:6px}`
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
 function pick(id,eco){
  const a=MOB_TYPES[id],b=el('button','dv')
  b.type='button';b.textContent=eco?window.RPEcosDados[id][0]:a.name
  const lv=eco?p?.level:a.level;if(lv!=null)b.append(el('small','',(a.boss&&!eco?'★ ':'')+'nv '+lv))
  b.title='Criar '+b.firstChild.textContent+' a 4 SQM';b.onclick=()=>spawn(id,eco)
  return b
 }
 const usable=id=>{const a=MOB_TYPES[id];return a&&a.front&&!a.passive&&RAW[id]}
 function hereIds(){
  const seen=new Set()
  for(const m of monsters)if(!m.passive&&!m.cfg?.dev&&!m.cfg?.echo&&!m.cfg?.room&&usable(m.id))seen.add(m.id)
  return [...seen].sort((a,b)=>(MOB_TYPES[a].level||0)-(MOB_TYPES[b].level||0))
 }
 function allIds(){
  return Object.keys(MOB_TYPES).filter(usable).sort((a,b)=>(MOB_TYPES[a].level||0)-(MOB_TYPES[b].level||0)||MOB_TYPES[a].name.localeCompare(MOB_TYPES[b].name))
 }
 function refresh(){
  if(!win||win.node.hidden)return
  const B=win.body,here=B.querySelector('.dv-here'),all=B.querySelector('.dv-all'),echo=B.querySelector('.dv-echo')
  const w=where()
  here.replaceChildren(...(w.error?[el('p','dv-note',w.error)]:hereIds().map(id=>pick(id,false))))
  if(!w.error&&!here.children.length)here.append(el('p','dv-note','Nenhum monstro nesta hunt.'))
  echo.replaceChildren(...Object.keys(window.RPEcosDados).filter(usable).map(id=>pick(id,true)))
  const q=query.trim().toLowerCase()
  all.replaceChildren(...allIds().filter(id=>!q||MOB_TYPES[id].name.toLowerCase().includes(q)).slice(0,80).map(id=>pick(id,false)))
  for(const b of B.querySelectorAll('[data-grade]'))b.classList.toggle('on',+b.dataset.grade===grade)
  for(const b of B.querySelectorAll('[data-count]'))b.classList.toggle('on',+b.dataset.count===count)
  B.querySelector('.dv-chefes').checked=Salas.liberados()
  B.querySelector('.dv-vip').checked=RPVip.ativo()
  {const c=B.querySelector('.dv-nivel');if(document.activeElement!==c)c.value=p.level}
  const live=spawned.filter(m=>!m.dead).length,rm=B.querySelector('.dv-clear')
  rm.textContent='Remover os de teste ('+live+')';rm.disabled=!spawned.length
 }
 function build(){
  if(win)return win
  const st=document.createElement('style');st.textContent=css;document.head.append(st)
  win=Armory.widget('dev','Menu DEV',{width:340,height:Math.min(560,innerHeight-90),minW:250,minH:200})
  const B=win.body
  B.innerHTML='<form class="dv-row dv-meu-nivel" novalidate><span>Meu nível</span><button type="button" class="dv" data-passo="-10">−10</button><button type="button" class="dv" data-passo="-1">−1</button>'+
   '<input type="number" class="dv-nivel" min="1" max="200" step="1" inputmode="numeric" aria-label="Meu nível, de 1 a 200"><button type="button" class="dv" data-passo="1">+1</button><button type="button" class="dv" data-passo="10">+10</button><button type="submit" class="dv">Mudar</button></form>'+
   '<form class="dv-row dv-poeira" novalidate><span>Poeira Estelar</span><input type="number" class="dv-nivel dv-quanta" min="1" max="100000" step="1" value="100" inputmode="numeric" aria-label="Poeira Estelar, de 1 a 100.000"><button type="submit" class="dv">Adicionar</button></form>'+
   '<div class="dv-say dv-diz" role="status" hidden></div><label><input type="checkbox" class="dv-vip"> Minha conta é VIP (30 dias, para testar)</label><div class="dv-row"><span>Farm offline: simular</span><button type="button" class="dv" data-ausente="6">6 h</button><button type="button" class="dv" data-ausente="12">12 h</button></div><button type="button" class="dv dv-itens">Criar itens na mochila</button>'+
   '<div class="dv-varkhun"></div><div class="dv-dungeons"></div><div class="dv-rupturas"></div><h4>Chefes de sala</h4><label><input type="checkbox" class="dv-chefes"> Chefes liberados: sem horário e sem a espera de 24 horas</label>'+
   '<div class="dv-list dv-salas"></div><p class="dv-note">Entra direto na sala, com a party se você estiver em uma. Luta de teste: não dá prêmio nem conta como vitória.</p>'+
   '<h4>Monstros de teste</h4><p class="dv-note">Monstros de teste aparecem a 4 SQM de você. Só você os vê, e eles não dão XP, ouro nem itens.</p>'+
   '<div class="dv-row"><span>Grau (elite)</span>'+GRADES.map((g,i)=>'<button type="button" class="dv" data-grade="'+i+'">'+g+'</button>').join('')+'</div>'+
   '<div class="dv-row"><span>Quantidade</span>'+[1,3,5].map(n=>'<button type="button" class="dv" data-count="'+n+'">'+n+'</button>').join('')+'</div>'+
   '<label><input type="checkbox" class="dv-protect" checked> Não tomar dano dos monstros de teste</label>'+
   '<div class="dv-say dv-aviso" role="status"></div>'+
   '<h4>Desta hunt</h4><div class="dv-list dv-here"></div>'+
   '<h4>Ecos</h4><div class="dv-list dv-echo"></div>'+
   '<h4>Todos os monstros</h4><input type="search" class="dv-q" placeholder="Buscar pelo nome"><div class="dv-list dv-all"></div>'+
   '<div class="dv-foot"><button type="button" class="dv dv-clear">Remover os de teste</button></div>'
  // Batalha de guildas contra o Varkhun com 30 bots (varkhun.js): cada bot é um lutador de verdade para o servidor, para medir quanto o jogo aguenta.
  {const s=el('section','rup-teste'),b=el('button','dv');b.type='button';b.append(el('b','','Batalha do Varkhun com 30 bots'),el('small','','9 na sua guilda e 21 em três rivais'));
   b.onclick=()=>{if(!window.RPWorld?.live())return say('Entre no mundo online para abrir a batalha.',true);Armory.hide(win);RPVarkhun.teste()}
   s.append(el('h3','','Guilda contra guilda'),b,el('p','','Começa 10 segundos depois do toque. No fim aparece quantos pedidos por segundo o jogo aguentou.'));B.querySelector('.dv-varkhun').append(s)}
  // Dungeons: a lista é a de dungeon.json (RPDungeon.testes), então dungeon nova aparece aqui sozinha. A entrada abre ao lado do herói; quem abre é o servidor.
  // A raridade escolhida vale para a próxima que abrir: Comum, Incomum, Rara ou Épica, com os bichos e o chefe dela.
  {const s=el('section','rup-teste'),g=el('div','rup-mundos'),linha=el('div','dv-row dv-rar');let raridade=1
   for(let r=1;r<=4;r++){const b=el('button','dv',RPDungeon.RAR[r]);b.type='button';b.style.color=RPDungeon.CORRAR[r];b.onclick=()=>{raridade=r;[...linha.children].forEach((x,k)=>{x.classList.toggle('on',k+1===r);x.setAttribute('aria-pressed',k+1===r)})};linha.append(b)}linha.children[0].click()
   const vivo=()=>{if(window.RPWorld?.live())return true;say('Entre no mundo online para abrir a dungeon.',true)}
   for(const q of RPDungeon.testes()){const b=el('button','dv');b.type='button';b.append(el('b','',q.nome),el('small','',MOB_TYPES[q.premier]?.name||''));b.onclick=async()=>{if(vivo()&&await RPDungeon.testar({...q,raridade}))Armory.hide(win)};g.append(b)}
   s.append(el('h3','','Abrir uma dungeon aqui'),linha,g,el('p','','Escolha a raridade e toque na dungeon. A entrada abre a três passos de você, no mapa em que você estiver, e fica 30 minutos. A sua party vê e vai junto. Não dá prêmio, XP nem ouro.'));B.querySelector('.dv-dungeons').append(s)}
  // Rupturas de teste: os botões são os mesmos da janela da praça (rupturas.js → teste).
  {const r=RPRuptura.teste();r.addEventListener('click',e=>{if(!e.target.closest('button'))return;if(!window.RPWorld?.live()){e.stopPropagation();e.preventDefault();return say('Entre no mundo online para abrir a ruptura.',true)}Armory.hide(win)},true);B.querySelector('.dv-rupturas').append(r)}
  B.querySelector('.dv-itens').onclick=()=>{
   if(!itens())return say('Entre no mundo online para criar itens.',true)
   Armory.hide(win);Armory.open('criar')
  }
  for(const b of B.querySelectorAll('[data-grade]'))b.onclick=()=>{grade=+b.dataset.grade;refresh()}
  for(const b of B.querySelectorAll('[data-count]'))b.onclick=()=>{count=+b.dataset.count;refresh()}
  // Nível de teste, de 1 a 200: o número digitado (Enter ou Mudar) ou os passos. Quem muda é o servidor, e só para a conta do dono. Cliques seguidos num passo viram um pedido só.
  {const campo=B.querySelector('.dv-nivel'),certo=v=>Math.max(1,Math.min(200,Math.round(v)));let espera=0,indo=false
   const diz=(t,ruim)=>{const n=B.querySelector('.dv-diz');n.hidden=false;n.textContent=t;n.classList.toggle('bad',!!ruim)}
   const muda=async()=>{
    clearTimeout(espera);espera=0
    if(indo){espera=setTimeout(muda,150);return}
    if(!window.RPWorld?.live())return diz('Entre no mundo online para mudar o nível.',true)
    if(!campo.value.trim()||!Number.isFinite(+campo.value))return diz('Digite um nível de 1 a 200.',true)
    const n=certo(+campo.value);campo.value=n;if(n===p.level)return diz('Você já está no nível '+n+'.')
    indo=true
    try{
     const a=await RPWorld.doing('dev_nivel',{nivel:n})
     if(a.erro)diz(a.erro==='sem_permissao'?'O servidor só aceita isso da conta do dono.':'Não foi possível mudar o nível.',true)
     else{if(!p.dead){p.hp=p.maxhp;p.mp=p.maxmp}updateUI();diz('Nível '+p.level+'.')}
    }catch{diz('Sem resposta do servidor.',true)}finally{indo=false;if(!espera&&document.activeElement!==campo)campo.value=p.level}
   }
   // Formulário: o Enter chega por ele, porque moba.js segura as teclas digitadas em qualquer campo.
   B.querySelector('.dv-meu-nivel').onsubmit=e=>{e.preventDefault();muda()}
   for(const b of B.querySelectorAll('[data-passo]'))b.onclick=()=>{campo.value=certo((+campo.value||p.level)+ +b.dataset.passo);clearTimeout(espera);espera=setTimeout(muda,250)}
  }
  // Poeira Estelar: soma o número digitado ao saldo do herói em uso (Enter ou Adicionar). Quem soma é o servidor, só nas contas DEV (servidor/dev-poeira.sql).
  B.querySelector('.dv-poeira').onsubmit=async e=>{
   e.preventDefault()
   const campo=B.querySelector('.dv-quanta'),b=e.target.querySelector('[type=submit]'),n=campo.value.trim()?+campo.value:NaN,diz=(t,ruim)=>{const n=B.querySelector('.dv-diz');n.hidden=false;n.textContent=t;n.classList.toggle('bad',!!ruim)}
   if(b.disabled)return
   if(!window.RPWorld?.live())return diz('Entre no mundo online para adicionar Poeira Estelar.',true)
   if(!Number.isInteger(n)||n<1||n>1e5)return diz('Digite uma quantidade de 1 a 100.000.',true)
   b.disabled=true
   try{
    const a=await RPWorld.doing('dev_poeira',{quantas:n})
    if(a.erro)diz(a.erro==='sem_permissao'?'O servidor só aceita isso da conta do dono.':'Não foi possível adicionar a Poeira Estelar.',true)
    else diz('Poeira Estelar: '+a.detalhe.saldo.toLocaleString('pt-BR')+' neste herói.')
   }catch{diz('Sem resposta do servidor. Confira o saldo antes de tentar de novo.',true)}finally{b.disabled=false}
  }
  // VIP de teste: só na própria conta, e quem liga é o servidor (servidor/vip.sql).
  B.querySelector('.dv-vip').onchange=async e=>{
   const c=e.target,diz=(t,ruim)=>{const n=B.querySelector('.dv-diz');n.hidden=false;n.textContent=t;n.classList.toggle('bad',!!ruim)}
   if(!window.RPWorld?.live()){c.checked=RPVip.ativo();return diz('Entre no mundo online para mudar o VIP.',true)}
   c.disabled=true
   try{
    const a=await RPWorld.doing('dev_vip',{ligar:c.checked})
    if(a.erro)diz(a.erro==='sem_permissao'?'O servidor só aceita isso da conta do dono.':'Não foi possível mudar o VIP.',true)
    else{RPVip.receber(a.detalhe?.vip);diz(RPVip.ativo()?'VIP ligado nesta conta.':'VIP desligado.')}
   }catch{diz('Sem resposta do servidor.',true)}finally{c.disabled=false;c.checked=RPVip.ativo()}
  }
  // Farm offline sem esperar a noite: o servidor recua o relógio da própria conta e paga no próximo pedido (servidor/farm-offline.sql, acao 'dev').
  for(const b of B.querySelectorAll('[data-ausente]'))b.onclick=async()=>{
   const diz=(t,ruim)=>{const n=B.querySelector('.dv-diz');n.hidden=false;n.textContent=t;n.classList.toggle('bad',!!ruim)}
   if(!window.RPWorld?.live())return diz('Entre no mundo online para testar.',true)
   b.disabled=true
   try{const a=await RPWorld.doing('offline',{acao:'dev',horas:+b.dataset.ausente});if(a.erro)diz(a.erro==='sem_permissao'?'O servidor só aceita isso da conta do dono.':a.erro==='sem_caca'?'Cace pelo menos 30 segundos num mapa e tente de novo.':'Não foi possível agora.',true);else{diz('Pronto.');Armory.hide(win)}}
   catch{diz('Sem resposta do servidor.',true)}finally{b.disabled=false}
  }
  B.querySelector('.dv-protect').onchange=e=>{protect=e.target.checked}
  B.querySelector('.dv-chefes').onchange=e=>{Salas.liberar(e.target.checked);refresh();say(e.target.checked?'Chefes liberados.':'Chefes no horário normal.')}
  B.querySelector('.dv-salas').append(...Salas.chefes.map(id=>{
   const b=el('button','dv',MOB_TYPES[id].name);b.type='button';b.title='Entrar na sala de '+MOB_TYPES[id].name+' · nível '+MOB_TYPES[id].level
   b.onclick=()=>{if(!window.RPWorld?.live())return say('Entre no mundo online para abrir a sala.',true);Armory.hide(win);Salas.direto(id)};return b
  }))
  B.querySelector('.dv-q').oninput=e=>{query=e.target.value;refresh()}
  B.querySelector('.dv-clear').onclick=()=>{clear();say('Monstros de teste removidos.')}
  B.addEventListener('keydown',e=>e.stopPropagation())
  return win
 }
 function toggle(){
  if(!allowed||!p)return
  build()
  if(win.node.hidden){keys={};pendingDir=null;Armory.reveal(win);refresh()}else Armory.hide(win)
 }
 window.addEventListener('keydown',e=>{
  if(e.key!=='F4'||!allowed)return
  e.preventDefault();e.stopPropagation();if(!e.repeat)toggle()
 },true)
 window.addEventListener('rp-hunt-travel',()=>{clear();setTimeout(refresh,50)})
 window.addEventListener('rp-map-applied',()=>{clear();setTimeout(refresh,50)})
 setInterval(()=>{button();check()},2000)
 // ---------- party: cópias dos monstros de teste dos outros ----------
 const espelhos=new Map(),golpes=[],vistos=new Set()
 function lista(){return spawned.filter(m=>!m.dead&&!m.devDown).slice(0,20).map(m=>({u:m.index,k:m.devKind,e:m.devEco?1:0,g:m.devGrade||0,lv:m.cfg.level||0,x:Math.round(m.x),y:Math.round(m.y),h:Math.round(m.hp),mh:Math.round(m.maxhp)}))}
 function meusGolpes(){const ate=Date.now()-3500;while(golpes.length&&golpes[0].t<ate)golpes.shift();return golpes.slice(-30).map(({d,u,n,i})=>({d,u,n,i}))}
 function party(membros){
  const eu=window.RPWorld?.user?.(),z=p&&Frontier.huntAt(p),vivos=new Set()
  for(const mb of membros||[]){
   if(!mb||mb.id===eu)continue
   // golpes dos outros nos meus monstros de teste: cada um vale uma vez
   for(const g of mb.golpes||[])if(g&&g.d===eu&&!vistos.has(g.i)){vistos.add(g.i);const m=spawned.find(x=>x.index===g.u);if(m&&Number.isFinite(+g.n)&&g.n>0&&g.n<1e6)hit(m,Math.round(g.n))}
   for(const d of mb.dev||[]){
    if(!z||!MOB_TYPES[d.k]||Frontier.huntAt({x:d.x,y:d.y})!==z)continue
    const k=mb.id+'|'+d.u;vivos.add(k);let m=espelhos.get(k)
    if(!m){hook();const gx=Math.floor(d.x/32),gy=Math.floor(d.y/32),g0=grade;grade=d.g||0;m=make(d.k,!!d.e,z,{gx,gy,x:gx*32+16,y:gy*32+16},d.lv);grade=g0
     spawned.splice(spawned.indexOf(m),1);m.devDono=mb.id;m.devU=d.u;m.cfg={...m.cfg,title:(m.cfg.title||m.cfg.name).replace(' · teste','')+' · teste de '+(mb.nick||'aliado')};espelhos.set(k,m)}
    m.maxhp=d.mh||m.maxhp;m.hp=Math.max(1,Math.min(m.maxhp,d.h));
    // Os passos e golpes chegam como lances (luta-junta.js); este status, a cada meio segundo, só corrige quem se perdeu.
    const dono=window.RPWorld?.par?.(mb.id),junto=dono&&RPLuta.novo(dono),fora=Math.hypot(m.x-d.x,m.y-d.y);
    if(fora>(junto?160:48)){m.x=d.x;m.y=d.y;m.gx=Math.floor(d.x/32);m.gy=Math.floor(d.y/32);m.step=null;m.fila=[]}
   }
  }
  for(const [k,m] of espelhos)if(!vivos.has(k)){espelhos.delete(k);remove(m);burst(m.x,m.y-20,'#9fe0ff',6)}
  if(vistos.size>500)vistos.clear()
 }
 const itens=()=>allowed&&!!checked&&checked===window.RPWorld?.user()&&RPWorld.live()
 window.RPDev={lista,golpes:meusGolpes,party,itens,meus:()=>spawned}
 return {spawn,clear,toggle,live:()=>spawned.slice(),pode:()=>allowed}
})()
