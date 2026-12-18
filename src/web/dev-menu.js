// Menu DEV (F4): cria monstros, elites e Ecos de teste a 4 SQM do jogador.
// Só aparece para a conta do dono (comparada pelo SHA-256 do id da conta, sem guardar o id aqui).
// Os monstros de teste existem só neste navegador: não vão para o servidor, nenhum outro jogador
// os vê e não dão XP, ouro, Poeira nem itens. Por isso o menu não precisa de permissão no servidor.
const DevMenu=(()=>{
 const OWNER=['5c33d93426a070b14293d00b2475142da758e54f5dc69c53f603bfb2c70cd7d7','51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93']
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
  try{ok=!!id&&!!crypto.subtle&&OWNER.includes(await hash(id))}catch{}
  if(checked!==id)return
  allowed=ok
  if(btn)btn.hidden=!ok
  if(!ok){if(win)Armory.hide(win);clear()}
 }
 function button(){
  if(btn)return
  const edit=document.getElementById('rp-edit-map');if(!edit)return
  btn=document.createElement('button');btn.className='small';btn.id='rp-dev-menu';btn.hidden=!allowed
  btn.title='Menu DEV: criar monstros de teste (F4)';btn.innerHTML='Dev <kbd>F4</kbd>'
  btn.onclick=toggle;edit.after(btn)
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
 function make(id,eco,z,o){
  const a=MOB_TYPES[id]
  let cfg
  if(eco){
   const spec=window.RPEcosDados[id],lv=p.level
   cfg={...a,echo:true,name:'Eco · '+spec[0],title:'◆ Eco · '+spec[0]+' · '+lv+' · teste',zone:z.id,level:lv,
    hp:Math.round(42*lv+a.hp*.6),dmg:Math.max(1,Math.round(a.dmg*.7)),xp:0,gold:0,
    bar:Math.round(a.bar*.84),labelOffset:Math.round((a.labelOffset||a.bar)*.84),hitW:Math.round(a.hitW*.84)}
  }else cfg={...a,zone:z.id,title:(a.title||a.name)+' · teste'}
  cfg.dev=true
  const m=Ecos.actor(id,cfg,o.gx,o.gy)
  m.index=-1000-(++serial);m.seconds=Infinity;m.devPool=monsters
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
  const n=win?.body.querySelector('.dv-say');if(n){n.textContent=t;n.classList.toggle('bad',!!bad)}
  if(bad)notify(t)
 }
 const css=`#kt-dev .rw-content{display:flex;flex-direction:column;gap:7px;padding:7px 8px 9px;font:12px system-ui}
#kt-dev .dv-note{margin:0;color:#c9bb98;line-height:1.35}
#kt-dev h4{margin:4px 0 0;font:700 11px system-ui;letter-spacing:1px;text-transform:uppercase;color:#d8b56a}
#kt-dev .dv-row{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
#kt-dev .dv-row>span{color:#a99c7d;min-width:74px}
#kt-dev button.dv{background:#1b2321;color:#efe3c4;border:1px solid #6f5c36;border-radius:2px;padding:3px 7px;font:12px system-ui;cursor:pointer}
#kt-dev button.dv:hover{border-color:#d8b56a;background:#25302c}
#kt-dev button.dv.on{background:#4a3b1d;border-color:#e7c674;color:#fff3cf}
#kt-dev button.dv small{color:#a99c7d;margin-left:4px}
#kt-dev .dv-list{display:grid;grid-template-columns:1fr 1fr;gap:4px}
#kt-dev .dv-list button{text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#kt-dev input[type=search]{width:100%;box-sizing:border-box;background:#111816;color:#efe3c4;border:1px solid #6f5c36;padding:4px 6px;font:12px system-ui}
#kt-dev label{display:flex;gap:6px;align-items:center;color:#d9ccaa}
#kt-dev .dv-say{min-height:16px;color:#9fe0b0}#kt-dev .dv-say.bad{color:#ff9a8a}
#kt-dev .dv-foot{display:flex;gap:6px;align-items:center;justify-content:space-between;border-top:1px solid #3a3424;padding-top:6px}`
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
  const live=spawned.filter(m=>!m.dead).length,rm=B.querySelector('.dv-clear')
  rm.textContent='Remover os de teste ('+live+')';rm.disabled=!spawned.length
 }
 function build(){
  if(win)return win
  const st=document.createElement('style');st.textContent=css;document.head.append(st)
  win=Armory.widget('dev','Menu DEV',{width:340,height:Math.min(560,innerHeight-90),minW:250,minH:200})
  const B=win.body
  B.innerHTML='<p class="dv-note">Monstros de teste aparecem a 4 SQM de você. Só você os vê, e eles não dão XP, ouro nem itens.</p>'+
   '<div class="dv-row"><span>Grau (elite)</span>'+GRADES.map((g,i)=>'<button type="button" class="dv" data-grade="'+i+'">'+g+'</button>').join('')+'</div>'+
   '<div class="dv-row"><span>Quantidade</span>'+[1,3,5].map(n=>'<button type="button" class="dv" data-count="'+n+'">'+n+'</button>').join('')+'</div>'+
   '<div class="dv-row"><span>Meu nível</span>'+[1,10,50,100,150,200].map(n=>'<button type="button" class="dv" data-nivel="'+n+'">'+n+'</button>').join('')+'</div>'+
   '<label><input type="checkbox" class="dv-protect" checked> Não tomar dano dos monstros de teste</label>'+
   '<div class="dv-say" role="status"></div>'+
   '<h4>Desta hunt</h4><div class="dv-list dv-here"></div>'+
   '<h4>Ecos</h4><div class="dv-list dv-echo"></div>'+
   '<h4>Todos os monstros</h4><input type="search" class="dv-q" placeholder="Buscar pelo nome"><div class="dv-list dv-all"></div>'+
   '<div class="dv-foot"><button type="button" class="dv dv-clear">Remover os de teste</button></div>'
  for(const b of B.querySelectorAll('[data-grade]'))b.onclick=()=>{grade=+b.dataset.grade;refresh()}
  for(const b of B.querySelectorAll('[data-count]'))b.onclick=()=>{count=+b.dataset.count;refresh()}
  // Nível de teste: muda o nível do personagem ativo no servidor (só a conta do dono é aceita lá) e recarrega o jogo.
  for(const b of B.querySelectorAll('[data-nivel]'))b.onclick=async()=>{
   if(!window.RPWorld?.live()){say('Entre no mundo online para mudar o nível.');return}
   try{const a=await RPWorld.doing('dev_nivel',{nivel:+b.dataset.nivel});if(a.erro){say(a.erro==='sem_permissao'?'O servidor só aceita isso da conta do dono.':'Não foi possível mudar o nível.');return}location.reload()}catch{say('Sem resposta do servidor.')}
  }
  B.querySelector('.dv-protect').onchange=e=>{protect=e.target.checked}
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
 return {spawn,clear,toggle,live:()=>spawned.slice()}
})()
