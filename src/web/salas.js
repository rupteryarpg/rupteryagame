// O piso da arena existe só durante o encontro e não é exportado pelo editor.
const Salas=(()=>{
 const ids=Object.keys(window.RPEcosDados),names=['Cume dos Ventos','Cripta do Ocaso','Átrio de Bronze','Jardim de Pedra','Caldeira Ancestral','Trono da Fenda']
 const arch=['skyArch','deathArch','stoneArch','rootArch','olympArch','riverArch']
 const online=()=>!!window.RPWorld?.live()
 const day=86400000
 // salas.json: vida ×5 e dano ×1,25 (feito para 5 jogadores), horários fixos e limites da recompensa por ajuda.
 // O servidor usa o mesmo arquivo (cat_config 'salas') e decide horário, vida e pagamento.
 const CFG=/* @json salas.json */null
 const fmt=n=>Math.floor(+n||0).toLocaleString('pt-BR')
 const horas=()=>(janela?.horarios||CFG.horarios).map(h=>h+'h').join(', ').replace(/, ([^,]*)$/,' e $1')
 const fechadaTxt=()=>'Salas fechadas. Abrem às '+horas()+' (Brasília), por '+CFG.duracaoMin/60+' hora.'
 const erros={chefe_invalido:'Chefe inválido.',valor_invalido:'Ofereça entre '+fmt(CFG.ajuda.min)+' e '+fmt(CFG.ajuda.max)+' de ouro.',ja_pediu:'Você já tem um pedido aberto.',
  cooldown:'Você já venceu este chefe nas últimas 24 horas.',sem_ouro:'Ouro insuficiente na mochila.',sem_pedido:'Nenhum pedido aberto.'}
 let janela=null,janelaEm=0,consultando=false,pedidos=null
 const msg={cooldown:'Você já venceu este chefe nas últimas 24 horas.',party:'Entre em uma party pelo painel Online.',occupied:'A party já está em outra sala. Escolha o mesmo chefe ou aguarde a saída do grupo.',ended:'O encontro terminou.',offline:'Entre no mundo primeiro.',busy:'Saia da sala anterior ou aguarde 15 segundos.',fechada:''}
 let leaving=null,run=null,menu,button,chosen=ids[0],echo=false,locks={},loading=false,entering=false,request=0
 function arena(id){
   const i=Frontier.special.length,base=i*64
   let solid=''
   for(let y=0;y<48;y++)for(let x=0;x<64;x++){
     const a=Math.abs(x-32),b=Math.abs(y-24)
     solid+=a<=9&&b<=7&&a+b<=13?'0':'1'
   }
   return {id:i,key:'boss_room',room:true,boss:id,name:names[ids.indexOf(id)],floor:'Sala',area:MOB_TYPES[id].name,
    solid,base,point:[32,base+27],safe:[],spawns:[],kinds:[],links:[],fires:[],areas:[0],list:[],footsteps:Array(3072).fill('p')}
 }
 function draw(c,z,mini=false){
   if(z.gvg)return RPGvg.draw(c,z,mini)
   const accent=RPEcosDados[z.boss][7],y0=mini?0:z.base*32
   if(!z.paint){
     const a=z.paint=document.createElement('canvas');a.width=896;a.height=768
     const g=a.getContext('2d');g.imageSmoothingEnabled=false
     const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
     const inside=(x,y)=>z.solid[64*y+x]==='0'
     const stone=['#313641','#373a45','#333943','#393e49','#343845']
     rect(0,0,896,768,'#0f121b')
     for(let y=15;y<=32;y++)for(let x=21;x<=43;x++){
       const u=(x-18)*32,v=(y-12)*32,n=((x*19+y*13+x*y)*41)%97
       if(!inside(x,y)){
         if(!inside(x,y+1)&&!inside(x,y+2)&&!inside(x,y-1)&&!inside(x-1,y)&&!inside(x+1,y))continue
         for(let j=0;j<2;j++){
           rect(u,v+j*16,31,15,'#232634');rect(u,v+j*16,31,2,'#3b3f4f');rect(u+1,v+j*16+12,30,3,'#181c25')
         }
         if(inside(x,y+1))rect(u,v+29,32,2,'#98764b')
         continue
       }
       rect(u,v,31,31,stone[n%5]);rect(u+1,v+1,29,1,'#555861');rect(u,v+30,31,1,'#242632')
       rect(u+n%23+3,v+n%19+3,3,2,'#292d38')
       if(!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1)){
         rect(u+3,v+3,25,25,'#242735');g.strokeStyle='#846e50';g.strokeRect(u+4.5,v+4.5,22,22)
         rect(u+14,v+14,4,4,accent+'aa')
       }
     }
     g.save();g.translate(464,400);g.scale(1,.82)
     for(const r of [87,126,133])ellipse(g,0,0,r,r,null,r===126?'#a28258':accent+'66',2)
     for(let i=0;i<16;i++){
       g.rotate(Math.PI/8);rect(-2,93,4,i%2?11:24,accent+'9b');rect(-2,127,4,4,'#ffdc95')
     }
     g.rotate(Math.PI/4);g.strokeStyle=accent+'66';g.strokeRect(-60,-60,120,120);g.rotate(Math.PI/4);g.strokeRect(-60,-60,120,120);g.restore()
     const prop=(id,x,y)=>RPKit.decor(g,id,(x-18)*32+16,(y-12)*32+16)
     prop(arch[ids.indexOf(z.boss)],32,16)
     for(const side of [-1,1]){
       for(const y of [19,24,29])prop('olColumn',32+side*10,y)
       for(const x of [3,6])prop('olStandard',32+side*x,16)
       for(const y of [18,31])prop('olPyre',32+side*8,y)
     }
   }
   c.save();c.imageSmoothingEnabled=false;c.fillStyle='#0f121b';c.fillRect(0,y0,2048,1536);c.drawImage(z.paint,576,y0+384)
   for(const x of [784,1296])for(const y of [574,990]){
      const v=y0+y,g=c.createRadialGradient(x,v,1,x,v,70)
      g.addColorStop(0,accent+'90');g.addColorStop(1,accent+'00');c.globalAlpha=.64+.14*Math.sin(worldTime*4+x+y)
      c.fillStyle=g;c.fillRect(x-70,v-70,140,140)
   }
   c.restore()
 }
 function reset(){
   request++;if(menu?.open)menu.close()
   if(!run)return
   const old=run;run=null;button.hidden=false
   if($('rp-edit-map'))$('rp-edit-map').disabled=false
   old.mob.dead=true;old.mob.bite=old.mob.wind=null
   if(old.net&&!old.left)leaving=RPWorld.room('leave',{run:old.key}).catch(()=>{})
   Frontier.dropRoom(old.z)
 }
 function exit(){
   if(!run)return
   if(!p.dead&&Frontier.huntAt(p)===run.z)Frontier.go(-1)
   reset()
 }
 window.addEventListener('rp-hunt-travel',()=>{if(run&&Frontier.huntAt(p)!==run.z)reset()})
 function tick(){
   if(!run)return
   if(run.hero!==p||Frontier.huntAt(p)!==run.z){reset();return}
   if(p.dead){
     if(!run.left&&run.net){run.left=true;leaving=RPWorld.room('leave',{run:run.key}).catch(()=>{})}
     return
   }
   if(run.left||run.until&&worldTime>=run.until)exit()
 }
 function won(r){
   if(r.until)return
   r.until=worldTime+4
   const label='Vitória · '+r.mob.cfg.name+' · Nova entrada em 24 h'
   log(label,'good');notify(label);window.rpSaveTown?.()
 }
 function localWin(m){
   if(!run||run.net||run.mob!==m)return
   if(!p.ecos)Ecos.restore()
   p.ecos.wins[m.id]=Date.now()+day;won(run)
 }
 function hit(m,n,force){
   if(!run||run.mob!==m||run.until)return
   Armory.stars.drain(Math.min(n,Math.max(0,m.hp-run.damage-(run.packet?run.sent:0))))
   run.damage+=n;run.force+=force
   float(m.x,m.y-42,'-'+n,'#ffe3ae');burst(m.x,m.y-20,'#e8b276',6)
   window.RPSom?.combat?.impact(m,true)
   if(!m.bite&&!m.wind)action(m,'hurt',.18)
 }
 async function sync(){
   const r=run
   if(!r||r.left||r.until||p.dead)return
   const m=r.mob,y0=r.z.base*32
   if(!r.packet){
     r.packet={run:r.key,seq:++r.seq,golpe:Math.round(r.force*1e4)/1e4,
       x:Math.round(p.x),y:Math.round(p.y-y0),moving:!!p.moving,flip:!!p.flip,life:Math.ceil(100*p.hp/p.maxhp),
       pose:[Math.round(m.x),Math.round(m.y-y0),!!m.flip,m.actionEnd>worldTime?m.action:null]}
     r.sent=r.damage;r.damage=0;r.force=0
   }
   const result=await RPWorld.room('fight',r.packet)
   if(r!==run||r.left||p.dead)return
   r.packet=null
   if(result.error){exit();notify(msg[result.error]||'Sala encerrada.');return}
   m.hp=result.hp
   if(!m.hp){
     if(!result.won){exit();return}
     // O prêmio já veio do servidor e foi mostrado por RPWorld.
     if(!m.dead){settle(m);m.dead=true;m.bite=m.wind=null;action(m,'death',.85)}
     won(r)
   }else if(!result.mine&&result.pose){
     const [x,y,flip,act]=result.pose
     m.wReplica=performance.now()+650;m.wind=m.bite=null;m.flip=flip
     const gx=Math.floor(x/32),gy=Math.floor(y/32)+r.z.base
     if(walkable(gx,gy)){
       const far=Math.hypot(x-m.x,y+y0-m.y)>120
       if(far)place(m,gx,gy)
       else if(m.x!==x||m.y!==y+y0){
         m.gx=gx;m.gy=gy;m.step={fx:m.x,fy:m.y,fgx:gx,fgy:gy,tx:x,ty:y+y0,elapsed:0,duration:.19}
       }
     }
     if(act&&worldTime>=m.actionEnd)action(m,act,.42)
   }else m.wReplica=0
   return {players:result.players.map(v=>({...v,y:v.y+y0}))}
 }
 async function enter(party){
   if(entering||run||loading||p.dead||echo||locks[chosen]>Date.now())return
   const id=chosen,hero=p,net=online(),token=request
   entering=true
   try{
     if(!net&&party){hint(msg.party);return}
     if(leaving){await leaving;leaving=null}
     if(hero!==p||p.dead||!menu.open||token!==request)return
     const a=net?await RPWorld.room('enter',{boss:id,party}):{}
     if(hero!==p||p.dead||!menu.open||token!==request){
       if(net&&a.run)RPWorld.room('leave',{run:a.run}).catch(()=>{})
       return
     }
     if(a.error){if(a.janela)setJanela(a.janela);hint(a.error==='fechada'?fechadaTxt():msg[a.error]||'Entrada indisponível.');timers();return}
     const z=arena(id),cfg=Ecos.balance({...MOB_TYPES[id],room:true,zone:z.id})
     delete cfg.units
     cfg.hp=Math.round(cfg.hp*CFG.vidaX);cfg.dmg=Math.max(1,Math.round(cfg.dmg*CFG.danoX))
     const mob=Ecos.actor(id,cfg,32,z.base+23);if(a.max)mob.maxhp=a.max;mob.hp=a.hp??mob.maxhp
     run={z,mob,key:a.run,seq:a.seq||0,damage:0,force:0,sent:0,net,hero}
     menu.close();button.hidden=true
     if($('rp-edit-map'))$('rp-edit-map').disabled=true
     if(mapOpen)toggleMap(false)
     Frontier.enterRoom(z,mob)
   }catch(e){if(run)exit();hint('Falha ao entrar na sala. Verifique a conexão.');console.warn('Sala',e.message)}
   finally{entering=false}
 }
 const el=(tag,txt,cl)=>{const x=document.createElement(tag);if(txt)x.textContent=txt;if(cl)x.className=cl;return x}
 const hint=txt=>$('sl-hint').textContent=txt
 const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':')
 function timers(){
   const now=Date.now()
   for(const b of menu.querySelectorAll('[data-boss]')){
     const id=b.dataset.boss,sec=Math.ceil(((locks[id]||0)-now)/1000)
     b.querySelector('small').textContent=echo?'Eco · Nv. 150+':loading?'Consultando…':sec>0?clock(sec):'Disponível'
   }
   const wait=locks[chosen]>now,livre=aberta()
   $('sl-solo').disabled=$('sl-party').disabled=loading||wait||entering||!livre
   $('sl-solo').textContent=wait?'Em espera':livre?'Entrar solo':'Fechada'
   const j=$('sl-janela')
   if(j){
     if(!online()||!janela)j.textContent=online()?'Consultando horário…':'Offline: sala liberada a qualquer hora.'
     else if(janela.sempre)j.textContent='Salas abertas o dia todo.'
     else j.textContent=livre?'Salas abertas · fecham em '+clock(resta('fecha_em')):'Salas fechadas · abrem em '+clock(resta('abre_em'))+' · '+horas()+' (Brasília), '+CFG.duracaoMin/60+' hora cada.'
     j.className=livre?'sl-aberta':'sl-fechada'
   }
 }
 // Horário vindo do servidor. Quando a contagem chega a zero, consulta de novo.
 const resta=k=>Math.max(0,Math.ceil((janela?.[k]??0)-(Date.now()-janelaEm)/1000))
 function setJanela(j){janela=j;janelaEm=Date.now()}
 function aberta(){
   if(!online()||!janela||janela.sempre)return true
   const agora=janela.aberta?resta('fecha_em')>0:resta('abre_em')<=0
   if(agora!==janela.aberta&&!consultando&&menu?.open)consultar()
   return agora
 }
 async function consultar(){
   consultando=true
   try{const r=await RPWorld.room('status');if(r.janela)setJanela(r.janela)}catch{}
   finally{setTimeout(()=>consultando=false,5000)}
 }
 // Recompensa por ajuda: o ouro sai da mochila agora e o servidor divide entre quem vencer junto.
 async function carregarAjuda(){
   if(!online())return
   try{const r=await RPWorld.doing('ajuda_lista');pedidos=r.pedidos||[];if(r.janela)setJanela(r.janela)}catch{pedidos=pedidos||[]}
   pintaAjuda()
 }
 async function ajuda(op,data){
   try{
     const r=await RPWorld.doing(op,data)
     if(r.erro){hint(erros[r.erro]||'Não foi possível agora.');return}
     hint(op==='ajuda_pedir'?'Recompensa oferecida: '+fmt(data.ouro)+' ouro.':'Pedido cancelado. O ouro voltou para a mochila.')
     await carregarAjuda()
   }catch{hint('Falha na conexão. Tente de novo.')}
 }
 function pintaAjuda(){
   const box=$('sl-ajuda');if(!box)return
   box.replaceChildren(el('h3','Recompensa por ajuda'),
     el('p','Ofereça ouro para quem vencer este chefe com você. O ouro sai da mochila agora e é dividido entre os outros vencedores. Sem ajuda, ao cancelar ou depois de '+CFG.ajuda.horas+' h, ele volta para você.'))
   if(!online()){box.append(el('p','Funciona no mundo online.'));return}
   if(!pedidos){box.append(el('p','Consultando pedidos…'));return}
   const meu=pedidos.find(v=>v.meu),linha=el('div',null,'sl-ajuda')
   if(meu){
     const bt=el('button','Cancelar e receber de volta')
     linha.append(el('span','Seu pedido: '+fmt(meu.ouro)+' ouro · '+(MOB_TYPES[meu.boss]?.name||meu.boss)+' · expira em '+(meu.expira>=3600?Math.floor(meu.expira/3600)+' h '+Math.floor(meu.expira%3600/60)+' min':Math.ceil(meu.expira/60)+' min')),bt)
     bt.onclick=()=>ajuda('ajuda_cancelar',{})
   }else{
     const inp=el('input'),bt=el('button','Oferecer')
     inp.type='number';inp.min=CFG.ajuda.min;inp.max=CFG.ajuda.max;inp.step=100;inp.value=1000;inp.id='sl-ajuda-ouro';inp.setAttribute('aria-label','Ouro oferecido')
     linha.append(inp,el('span','ouro para quem vencer '+MOB_TYPES[chosen].name+' com você'),bt)
     bt.onclick=()=>ajuda('ajuda_pedir',{boss:chosen,ouro:Math.floor(+inp.value)})
   }
   box.append(linha)
   const outros=pedidos.filter(v=>!v.meu)
   box.append(el('h3','Pedidos abertos'))
   if(!outros.length)box.append(el('p','Nenhum pedido agora.'))
   for(const v of outros){
     const l=el('div',null,'sl-loot'),quem=el('span',v.nick||'Jogador')
     quem.append(el('small','Nv. '+v.nivel+' · '+(MOB_TYPES[v.boss]?.name||v.boss)))
     l.append(quem,el('b',fmt(v.ouro)+' ouro'));box.append(l)
   }
   if(outros.length)box.append(el('p','Para ajudar, entre na party de quem pediu e escolha o mesmo chefe.'))
 }
 function paint(){
   const list=$('sl-list'),area=$('sl-detail'),a=MOB_TYPES[chosen],meta=RPEcosDados[chosen]
   list.replaceChildren();area.replaceChildren()
   $('sl-boss').setAttribute('aria-pressed',String(!echo));$('sl-echo').setAttribute('aria-pressed',String(echo))
   for(const id of ids){
     const b=el('button'),cv=el('canvas'),label=el('span',echo?RPEcosDados[id][0]:MOB_TYPES[id].name)
     b.dataset.boss=id;b.setAttribute('aria-pressed',String(chosen===id))
     cv.width=52;cv.height=50;const g=cv.getContext('2d')
     g.imageSmoothingEnabled=false
     const f=Math.min(.83,42/(MOB_TYPES[id].height||70),48/RAW[id].width)
     g.translate(26,46);g.scale(f,f)
     sprite(g,{id,cfg:{...MOB_TYPES[id],echo},x:0,y:0,phase:0,actionEnd:0},worldTime)
     label.append(el('small'));b.append(cv,label);list.append(b)
     b.onclick=()=>{if(!entering){chosen=id;paint()}}
   }
   const title=el('h2',echo?'Eco · '+meta[0]:a.name);title.style.color=echo?meta[7]:'#ffdf96'
   area.append(el('small',echo?'TODAS AS HUNTS  /  SORTEIO':names[ids.indexOf(chosen)].toUpperCase()),title)
   if(echo){
     area.append(el('p','A partir do nível 150, cada minuto de combate dá 1% de chance de surgir um Eco. Com o minuto inteiro em PvP, a chance sobe para 1,5% a partir do nível 151. Todos têm a mesma chance. Com 25% do poder, uma peça Eco pode despertar por 1 h a cada 24 h em Equipar → Poeira Estelar.'))
     const mode=el('button'),repaint=()=>{
       const t=Ecos.status()
       mode.disabled=!t.optional
       mode.textContent=p.level<150?'Libera no nível 150':p.level>400?'Sorteio ativo · obrigatório':t.on?'Aparecer boss  ✓  ·  Desligar':'Não aparecer boss  ·  Ativar'
     }
     mode.onclick=()=>{Ecos.choose(!Ecos.status().on);repaint()};repaint();area.append(mode)
   }else{
     area.append(el('p',fmt(Ecos.balance({...a}).hp*CFG.vidaX)+' PV · feito para 5 jogadores · '+a.skills.map(v=>v.name).join('  /  ')))
     const j=el('p');j.id='sl-janela';area.append(j)
   }
   area.append(el('h3',echo?'Chance por abate · PvE e PvP':'Recompensas por vitória'))
   const src=echo?'eco-'+chosen.slice(2):chosen
   const drops=Armory.entries.filter(i=>i.source===src).sort((a,b)=>b.rank-a.rank||a.chance-b.chance)
   for(const item of drops){
     const line=el('div',null,'sl-loot'),desc=el('span',item.name),chance=el('b',(100*item.chance).toLocaleString('pt-BR')+'%')
     if(echo){
       const bonus=item.id.endsWith('-vestigio')?1-HuntRules.rate({pvpBonus:true},.25):HuntRules.rate({pvpBonus:true},item.chance)
       chance.prepend('PvE ');chance.append(el('small','PvP '+(100*bonus).toLocaleString('pt-BR')+'%'))
       chance.style.cssText='text-align:right;white-space:nowrap'
     }
     desc.style.color=['#ddd','#8cdb87','#7ab8ff','#d4a6ff','#ffd073','#ff8491'][item.rank]
     desc.append(el('small',item.rarity+' · '+(item.slot?Armory.slots[item.slot]:item.sellGold.toLocaleString('pt-BR')+' ouro')))
     line.append(Armory.icon(item),desc,chance);area.append(line)
   }
   if(!echo){const box=el('div');box.id='sl-ajuda';area.append(box);pintaAjuda()}
   $('sl-actions').hidden=echo
   hint(echo?'Um espólio por abate. Cada peça tem um sorteio próprio. A chance de PvP vale fora da proteção.':'A espera de 24 h vale por personagem e por chefe, só após vencer. Na party, cada integrante escolhe o mesmo chefe e entra com o grupo.')
   area.scrollTop=0;timers()
 }
 async function open(id=chosen,showEcho=false){
   if(!ready||!p||p.dead||run||entering)return
   if(ids.includes(id))chosen=id
   echo=showEcho;keys={};pendingDir=null
   const token=++request
   locks={};loading=online()
   if(!menu.open){menu.showModal();menu.scrollTop=0}
   paint()
   if(!loading){locks=Ecos.snapshot().wins;timers();return}
   try{
     const r=await RPWorld.room('status')
     if(token!==request)return
     for(const [k,seconds] of Object.entries(r.remaining))locks[k]=Date.now()+seconds*1000
     if(r.janela)setJanela(r.janela)
     loading=false;timers();carregarAjuda()
   }catch{if(token===request)hint('Não foi possível conferir o intervalo. Reabra a janela para tentar novamente.')}
 }
 function install(after){
   button=el('button','Chefes','small');button.id='sl-open';button.onclick=()=>open();after.after(button)
   const css=el('style')
   css.textContent=`
   body.rp-moba .topright #sl-open{color:#ffda89;border-color:#b58d56}
   @media(max-width:1160px){
     body.rp-moba .shell .topright{justify-content:flex-start!important;overflow-x:auto!important;min-width:0}
     body.rp-moba .topright #wf-open{order:-3}
     body.rp-moba .topright #sl-open{order:-2}
     body.rp-moba .topright #wf-hunt-exit{order:-1}
   }
   #sl-room{width:min(680px,96vw);max-width:96vw;max-height:93dvh;background:#171f22;color:#dfdac7;border:1px solid #a98b56;padding:0;font:14px system-ui;box-shadow:0 8px 55px #000b;overflow:auto}
   #sl-room::backdrop{background:#0709119e}
   #sl-room button{position:static;display:flex;align-items:center;gap:8px;font:600 13px system-ui;border:1px solid #544e41;background:#232d2d;color:#e9d3a0;cursor:pointer;padding:8px 12px;min-height:32px;border-radius:3px;text-align:left}
   #sl-room button:enabled:hover,#sl-room button[aria-pressed=true]{background:#403a2a;color:#ffe6a9;border-color:#c6a161}
   #sl-room button:disabled{cursor:default;opacity:.7}
   #sl-room header,#sl-room footer,#sl-actions{display:flex;align-items:center;gap:6px}
   #sl-room header{padding:10px 14px;background:#111819;border-bottom:1px solid #665433;position:sticky;top:0;z-index:2}
   #sl-room #sl-close{margin-left:auto;font-size:20px;padding:3px 10px}
   #sl-room article{display:grid;grid-template-columns:225px minmax(0,1fr)}
   #sl-list{display:flex;flex-direction:column;gap:5px;padding:10px;background:#11191c}
   #sl-list button{flex:1;padding:5px;font-size:12px;width:100%;min-height:55px}
   #sl-room canvas{width:52px;height:50px;flex-shrink:0;image-rendering:pixelated;background:none;border:0;position:static;display:block}
   #sl-room small{display:block;font:11px system-ui;letter-spacing:.4px;color:#b9bbac;margin-top:2px}
   #sl-list small{color:#a6cbb1}
   #sl-detail{padding:16px;height:clamp(390px,63dvh,552px);overflow:auto;box-sizing:border-box;scrollbar-color:#927a4d #152021}
   #sl-room h2{font:700 24px Georgia;margin:5px 0}
   #sl-room h3{font:600 13px system-ui;color:#f3c875;margin:14px 0 5px}
   #sl-room p,#sl-hint{font:12px/1.5 system-ui;color:#c4c9be;margin:6px 0 10px}
   #sl-room .sl-loot{display:flex;align-items:center;gap:10px;border-top:1px solid #353e3d;padding:6px 0;font-size:13px}
   #sl-room .sl-loot i{flex-shrink:0}
   #sl-room .sl-loot b{margin-left:auto;color:#efd8a5;font-variant-numeric:tabular-nums}
   #sl-room footer{padding:10px 14px;justify-content:space-between;border-top:1px solid #645638;background:#101719}
   #sl-room #sl-hint{margin:0}
   #sl-room #sl-solo{color:#22281f;background:#e0ba70}
   #sl-actions[hidden]{display:none}
   #sl-room #sl-actions button{white-space:nowrap}
   #sl-room #sl-janela{font-weight:600}#sl-room .sl-aberta{color:#9fe09a!important}#sl-room .sl-fechada{color:#f2b36f!important}
   #sl-room .sl-ajuda{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-top:1px solid #353e3d;padding:8px 0;font-size:13px}
   #sl-room .sl-ajuda input{width:110px;font:600 13px system-ui;background:#0f1617;color:#ffe6a9;border:1px solid #6b5a3a;border-radius:3px;padding:6px}
   #sl-room .sl-ajuda span{flex:1;min-width:140px}
   @media(max-width:620px){
     #sl-room article{display:block}#sl-room #sl-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));padding:6px}
     #sl-room #sl-list button{height:53px;font-size:11px;gap:3px}
     #sl-room #sl-list canvas{width:38px;height:37px}
     #sl-detail{height:auto;padding:12px}#sl-room footer{flex-direction:column;position:sticky;bottom:0}
   }
   `
   document.head.append(css)
   menu=el('dialog');menu.id='sl-room';menu.setAttribute('aria-label','Salas de chefes e Ecos')
   menu.innerHTML='<header><button id="sl-boss">Chefes de sala</button><button id="sl-echo">Ecos da hunt</button><button id="sl-close" aria-label="Fechar">×</button></header><article><nav id="sl-list"></nav><section id="sl-detail"></section></article><footer><span id="sl-hint" role="status"></span><div id="sl-actions"><button id="sl-solo">Entrar solo</button><button id="sl-party">Com a party</button></div></footer>'
   document.body.append(menu)
   $('sl-close').onclick=()=>menu.close()
   $('sl-boss').onclick=()=>{if(!entering){echo=false;paint()}}
   $('sl-echo').onclick=()=>{if(!entering){echo=true;paint()}}
   $('sl-solo').onclick=()=>enter(false);$('sl-party').onclick=()=>enter(true)
   window.addEventListener('keydown',e=>{
     if(menu.open){e.stopImmediatePropagation();if(e.key==='Escape')menu.close()}
     else if(run&&e.key==='F2'){e.preventDefault();e.stopImmediatePropagation();notify('Saia da sala para abrir o editor.')}
   },true)
   setInterval(()=>{if(menu.open){if(p.dead)menu.close();else timers()}},500)
 }
 return {install,open,exit,reset,tick,hit,localWin,draw,sync,active:()=>!!run,boss:()=>run?.mob}
})()
