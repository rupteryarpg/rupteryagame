// O piso da arena existe só durante o encontro.
const Salas=(()=>{
 // Os seis que têm Eco e a Rainha de Vorgath, que não tem (25/12/2026).
 const comEco=Object.keys(window.RPEcosDados),ids=[...comEco,'w_rainha'],names=['Cume dos Ventos','Cripta do Ocaso','Átrio de Bronze','Jardim de Pedra','Caldeira Ancestral','Trono da Fenda','Salão da Rainha']
 const online=()=>!!window.RPWorld?.live()
 const day=86400000
 // salas.json: vida (vidaX), dano (danoX), força dos chefes e dos Ecos (forca e eco, abaixo), horários fixos e limites da recompensa por ajuda.
 // O servidor usa o mesmo arquivo (cat_config 'salas') e decide horário, vida e pagamento.
 const CFG=/* @json salas.json */null
 // Força do chefe de sala (pedido do dono, 25/12/2026: "é pra ser dificil fazer boss solo bem dificil"). Todos os números ficam em salas.json → forca:
 //  golpe   quantas vezes o golpe comum, por cima do danoX · magia: quantas vezes o golpe comum vale a habilidade (cfg.magiaX)
 //          magiaDe: a mesma conta para um chefe só, quando o golpe comum e a habilidade dele não combinam com os dos outros
 //  espera  segundos entre o fim de uma habilidade e o começo da outra, com a vida cheia e com menos da metade
 //  piso    % da vida cheia do herói que o golpe comum tira no mínimo, por mais defesa que ele tenha (a habilidade tira `magia` vezes isso)
 //  teto    o máximo, em % da vida cheia: [golpe comum, uma habilidade inteira]. Quem está com a vida cheia nunca cai num golpe só (pedido do dono, 26/12/2026:
 //          "se o cara tomar uma habilidade ele deve ficar mal das pernas", e "os ataque basicos eles podem ser um pouco mais fracos")
 //  ajuste  acerto fino por chefe, por cima de golpe e piso (quem não está na lista vale 1)
 //  grupo   com aliado na sala, tudo o que o chefe tira é multiplicado por isso (golpe, habilidade e erro de mecânica)
 //  solo    sozinho na sala, vale o dano cheio, e quem está abaixo de `nivel` leva +`porNivel`% por nível que falta. `folga`: segundos que a luta
 //          ainda conta como de grupo depois que o último aliado cai ou sai
 // Os dos Ecos ficam ao lado, em salas.json → eco (ecos.js). Para medir uma mudança: ferramentas/simula-chefes.cjs.
 const FORCA=CFG.forca
 // O peso do dano do chefe no herói desta tela, em grupo ou sozinho (rpg-system.js e chefes-mecanicas.js).
 const peso=()=>!run?1:run.grupoAte>worldTime?FORCA.grupo:1+Math.max(0,FORCA.solo.nivel-p.level)*FORCA.solo.porNivel/100
 // Chefes liberados (menu DEV): sem horário e sem a espera de 24 horas. O servidor confere a conta (servidor/chefes-teste.sql) e a luta não dá prêmio.
 // daParty: a luta de teste que alguém da party abriu; os outros entram nela com a party, a qualquer hora.
 const guardaDev='rp-chefes-liberados';let liberados=false,daParty=null;try{liberados=localStorage.getItem(guardaDev)==='1'}catch{}
 const dev=()=>liberados&&!!window.RPDev?.itens?.()
 const semHora=()=>dev()||daParty===chosen
 const fmt=n=>paraCima(+n||0).toLocaleString('pt-BR')
 const horas=()=>(janela?.horarios||CFG.horarios).map(h=>h+'h').join(', ').replace(/, ([^,]*)$/,' e $1')
 const fechadaTxt=()=>'Salas fechadas. Abrem às '+horas()+' (Brasília), por '+CFG.duracaoMin/60+' hora.'
 const erros={chefe_invalido:'Chefe inválido.',valor_invalido:'Ofereça entre '+fmt(CFG.ajuda.min)+' e '+fmt(CFG.ajuda.max)+' de ouro.',ja_pediu:'Você já tem um pedido aberto.',
  cooldown:'Você já venceu este chefe nas últimas 24 horas.',sem_ouro:'Ouro insuficiente na mochila.',sem_pedido:'Nenhum pedido aberto.'}
 let janela=null,janelaEm=0,consultando=false,pedidos=null
 const msg={cooldown:'Você já venceu este chefe nas últimas 24 horas.',party:'Entre em uma party pelo painel Online.',occupied:'A party já está em outra sala. Escolha o mesmo chefe ou aguarde a saída do grupo.',ended:'O encontro terminou.',offline:'Entre no mundo primeiro.',busy:'Saia da sala anterior ou aguarde 15 segundos.',fechada:''}
 let leaving=null,run=null,menu,button,chosen=ids[0],echo=false,locks={},loading=false,entering=false,request=0
 // Cada chefe tem a sua arena de lado (arte/lateral/): a zona é uma só, e a cena é trocada na entrada.
 const cenas=['cume1','ocaso1','bronze1','jardim1','caldeira1','fenda1','rainha1']
 function arena(id){
   const i=Frontier.special.length,base=i*64,n=ids.indexOf(id),Z=Lateral.zonas.boss_room
   Object.assign(Z.faixas[0],{cena:cenas[n],nome:names[n]})
   return {id:i,key:'boss_room',room:true,boss:id,name:names[n],floor:'Sala',area:MOB_TYPES[id].name,
    solid:Lateral.solido('boss_room'),base,point:[Z.chegada[0],base+Z.chegada[1]],safe:[],spawns:[],kinds:[],links:[],fires:[],areas:[0],list:[],footsteps:Array(3072).fill('p')}
 }
 function reset(){
   request++;if(menu?.open)menu.close()
   if(!run)return
   const old=run;run=null;button.hidden=false;RPMecanicas.limpa()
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
   const label='Vitória · '+r.mob.cfg.name+(r.teste?' · luta de teste, sem prêmio':' · Nova entrada em 24 h')
   log(label,'good');notify(label);window.rpSaveTown?.()
 }
 function localWin(m){
   if(!run||run.net||run.mob!==m)return
   if(!p.ecos)Ecos.restore()
   p.ecos.wins[m.id]=Date.now()+day;won(run)
 }
 function hit(m,n,force){
   if(run&&m.cfg.peca)return run.until?0:RPMecanicas.hit(m,n,force)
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
       pose:[m.gx*32+16,m.gy*32+16-y0,!!m.flip,m.actionEnd>worldTime?m.action:null],...(paused?{pausa:true}:RPWorld.fraco()?{fraco:1}:{}),...RPMecanicas.pacote(y0)}
     r.sent=r.damage;r.damage=0;r.force=0
   }
   const saiu=performance.now(),result=await RPWorld.room('fight',{...r.packet,...RPLuta.pacote(),...window.RPPets?.pacote20()});RPWorld.mediu(performance.now()-saiu)
   if(r!==run||r.left||p.dead)return
   r.packet=null;RPLuta.entregue()
   if(result.error){exit();notify(msg[result.error]||'Sala encerrada.');return}
   if(result.hp<m.hp)m.aggro=true // alguém acertou, mesmo de longe: o chefe acorda
   m.hp=result.hp
   if(result.players?.length)r.grupoAte=worldTime+FORCA.solo.folga
   RPMecanicas.recebe(result.mec,result.agora,r,result.mine)
   if(!m.hp){
     if(!result.won){exit();return}
     // O prêmio já veio do servidor e foi mostrado por RPWorld.
     if(!m.dead){settle(m);m.dead=true;m.bite=m.wind=null;action(m,'death',.85)}
     won(r)
   }else if(!result.mine&&result.pose){
     // A tela de outro jogador controla o chefe: aqui ele anda junto e repete cada golpe e habilidade avisada (luta-junta.js).
     const [x,y,flip,act]=result.pose
     if(!RPWorld.mirror(m))RPLuta.vira(m)
     // Quem decide a troca é o servidor (depois de 2 s sem notícia de quem controla). Resposta atrasada não faz esta tela mover o chefe por conta própria.
     m.wReplica=performance.now()+2600
     if(walkable(Math.floor(x/32),Math.floor(y/32)+r.z.base))RPLuta.segue(m,x,y+y0)
     if(!m.step&&!m.bite&&!m.wind)m.flip=flip
     if(act==='hurt'&&!m.bite&&!m.wind&&worldTime>=m.actionEnd)action(m,act,.2)
   }else{if(m.wReplica)m.fila=[];m.wReplica=0}
   return {agora:result.agora,luta:result.luta,players:result.players.map(v=>({...v,y:v.y+y0}))}
 }
 // seguindo: atrás do líder da party (segue-lider.js), sem a janela. Devolve o motivo quando não entra.
 async function enter(party,seguindo){
   if(entering||run||p.dead||!seguindo&&(loading||echo||locks[chosen]>Date.now()&&!semHora()))return seguindo?'Não foi possível agora.':undefined
   const id=seguindo||chosen,hero=p,net=online(),token=request,vale=()=>hero===p&&!p.dead&&(seguindo||menu.open&&token===request)
   entering=true
   try{
     if(!net&&party){hint(msg.party);return}
     if(leaving){await leaving;leaving=null}
     if(!vale())return seguindo?'Não foi possível agora.':undefined
     const a=net?await RPWorld.room('enter',{boss:id,party,v:2,...(dev()&&!seguindo?{teste:true}:{})}):{}
     if(!vale()){
       if(net&&a.run)RPWorld.room('leave',{run:a.run}).catch(()=>{})
       return
     }
     if(a.error&&seguindo)return a.error==='fechada'?fechadaTxt():msg[a.error]||'Entrada indisponível.'
     if(a.error){if(a.janela)setJanela(a.janela);hint(a.error==='fechada'?fechadaTxt():msg[a.error]||'Entrada indisponível.');timers();return}
     const z=arena(id),cfg=Ecos.balance({...MOB_TYPES[id],room:true,zone:z.id})
     delete cfg.units
     cfg.hp=Math.round(cfg.hp*CFG.vidaX);cfg.dmg=Math.max(1,Math.round(cfg.dmg*CFG.danoX*FORCA.golpe*(FORCA.ajuste[id]||1)));cfg.magiaX=FORCA.magiaDe?.[id]||FORCA.magia;cfg.espera=FORCA.espera;cfg.piso=FORCA.piso*(FORCA.ajuste[id]||1);cfg.teto=FORCA.teto
     const mob=Ecos.actor(id,cfg,38,z.base+24);mob.nextSkill=worldTime+3;if(a.max)mob.maxhp=a.max;mob.hp=a.hp??mob.maxhp
     run={z,mob,key:a.run,teste:!!a.teste,seq:a.seq||0,damage:0,force:0,sent:0,net,hero}
     if(menu.open)menu.close();button.hidden=true
     if(mapOpen)toggleMap(false)
     Frontier.enterRoom(z,mob)
     return ''
   }catch(e){if(run)exit();hint('Falha ao entrar na sala. Verifique a conexão.');console.warn('Sala',e.message);return seguindo?'Falha ao entrar na sala. Verifique a conexão.':undefined}
   finally{entering=false}
 }
 const el=(tag,txt,cl)=>{const x=document.createElement(tag);if(txt)x.textContent=txt;if(cl)x.className=cl;return x}
 const hint=txt=>$('sl-hint').textContent=txt
 const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':')
 function timers(){
   const now=Date.now()
   for(const b of menu.querySelectorAll('[data-boss]')){
     const id=b.dataset.boss,sec=Math.ceil(((locks[id]||0)-now)/1000)
     b.querySelector('small').textContent=echo?'Eco · Nv. '+Ecos.nivel+'+':loading?'Consultando…':dev()?'Liberado (teste)':daParty===id?'Sua party está lá':sec>0?clock(sec):'Disponível'
   }
   const wait=locks[chosen]>now&&!semHora(),livre=aberta()
   $('sl-solo').disabled=$('sl-party').disabled=loading||wait||entering||!livre
   if(daParty===chosen&&!dev())$('sl-solo').disabled=true
   $('sl-solo').textContent=wait?'Em espera':livre?'Entrar solo':'Fechada'
   const j=$('sl-janela')
   if(j){
     if(!online()||!janela)j.textContent=online()?'Consultando horário…':'Offline: sala liberada a qualquer hora.'
     else if(dev())j.textContent='Chefes liberados (menu Dev): sem horário e sem a espera de 24 horas. Luta de teste, sem prêmio.'
     else if(daParty===chosen)j.textContent='Sua party abriu uma luta de teste aqui: entre com a party. Sem prêmio.'
     else if(janela.sempre)j.textContent='Salas abertas o dia todo.'
     else j.textContent=livre?'Salas abertas · fecham em '+clock(resta('fecha_em')):'Salas fechadas · abrem em '+clock(resta('abre_em'))+' · '+horas()+' (Brasília), '+CFG.duracaoMin/60+' hora cada.'
     j.className=livre?'sl-aberta':'sl-fechada'
   }
 }
 // Horário vindo do servidor. Quando a contagem chega a zero, consulta de novo.
 const resta=k=>Math.max(0,Math.ceil((janela?.[k]??0)-(Date.now()-janelaEm)/1000))
 function setJanela(j){janela=j;janelaEm=Date.now()}
 function aberta(){
   if(!online()||!janela||janela.sempre||semHora())return true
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
   if(echo&&!comEco.includes(chosen))chosen=comEco[0]
   const list=$('sl-list'),area=$('sl-detail'),a=MOB_TYPES[chosen],meta=RPEcosDados[chosen]
   list.replaceChildren();area.replaceChildren()
   $('sl-boss').setAttribute('aria-pressed',String(!echo));$('sl-echo').setAttribute('aria-pressed',String(echo))
   for(const id of echo?comEco:ids){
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
     area.append(el('p','A partir do nível '+Ecos.nivel+', cada minuto de combate dá 1% de chance de surgir um Eco. Com o minuto inteiro em PvP, a chance sobe para 1,5%. Todos têm a mesma chance. Uma peça Eco pode despertar por 3 h, por 5.000 de ouro, em Equipar → Poeira Estelar.'))
     const mode=el('button'),repaint=()=>{
       const t=Ecos.status()
       mode.disabled=!t.optional
       mode.textContent=p.level<Ecos.nivel?'Libera no nível '+Ecos.nivel:p.level>400?'Sorteio ativo · obrigatório':t.on?'Aparecer boss  ✓  ·  Desligar':'Não aparecer boss  ·  Ativar'
     }
     mode.onclick=()=>{Ecos.choose(!Ecos.status().on);repaint()};repaint();area.append(mode)
   }else{
     area.append(el('p',fmt(Ecos.balance({...a}).hp*CFG.vidaX)+' PV · feito para 5 jogadores'),el('p','Sozinho, ele bate mais forte em quem está abaixo do nível '+FORCA.solo.nivel+'.'))
     const j=el('p');j.id='sl-janela';area.append(j)
     const R=RPMecanicas.como(chosen);if(R)area.append(el('h3','Como vencer · '+R.nome),el('p',R.como),el('h3','Golpes dele'),...a.skills.map(v=>{const l=el('p',null,'sl-golpe');l.append(el('b',v.name),' '+Frontier.golpes[v.type].dica);return l}))
   }
   const xp=RPCalibragem.promete(echo?'eco':'sala');if(xp)area.append(el('p',(echo?'Vencer o Eco dá ':'Vencer dá ')+xp+'.','sl-xp'))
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
   $('sl-actions').hidden=echo;$('sl-actions').classList.toggle('sl-junto',!!window.RPWorld?.party?.()) // em party, o botão em destaque é o que leva todos
   hint(echo?'Um espólio por abate. Cada peça tem um sorteio próprio. A chance de PvP vale em qualquer hunt.':(dev()?'':'A espera de 24 h vale por personagem e por chefe, só após vencer. ')+'Na party, o líder entra com o grupo e quem segue o líder vai junto.')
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
     if(r.janela)setJanela(r.janela);daParty=r.da_party||null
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
   #sl-room .sl-xp{color:#90e8c6}
   #sl-room .sl-golpe{margin:2px 0}#sl-room .sl-golpe b{color:#f0d9a8;font-weight:600;margin-right:4px}
   #sl-room .sl-loot i{flex-shrink:0}
   #sl-room .sl-loot b{margin-left:auto;color:#efd8a5;font-variant-numeric:tabular-nums}
   #sl-room footer{padding:10px 14px;justify-content:space-between;border-top:1px solid #645638;background:#101719}
   #sl-room #sl-hint{margin:0}
   #sl-room #sl-solo{color:#22281f;background:#e0ba70}
   #sl-room .sl-junto #sl-solo{color:#e9d3a0;background:#232d2d}#sl-room .sl-junto #sl-party{color:#22281f;background:#e0ba70}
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
   document.body.append(menu);window.RPPassa?.liga(menu,{dentro:true})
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
 // Menu DEV: liga ou desliga os chefes liberados, e entra direto num deles (com a party, se houver uma). Já numa sala, sai dela antes.
 function liberar(v){liberados=!!v;try{localStorage.setItem(guardaDev,v?'1':'0')}catch{};if(menu?.open)timers();return liberados}
 async function direto(id){
   if(!liberados)liberar(true)
   if(run){exit();for(let i=0;i<20&&(run||leaving);i++){if(leaving){await leaving;leaving=null}await new Promise(ok=>setTimeout(ok,50))}}
   await open(id);if(menu.open&&!loading)await enter(online()&&!!RPWorld.party?.())
 }
 return {install,open,exit,reset,tick,hit,localWin,sync,liberar,direto,liberados:()=>liberados,active:()=>!!run,teste:()=>!!run?.teste,seguir:id=>enter(true,id),saiu:async()=>{if(leaving){await leaving;leaving=null}},peso,forca:FORCA,chefes:ids,arena:id=>names[ids.indexOf(id)],boss:()=>run?.mob}
})()
