// Incluído em Armory. O catálogo continua imutável. Cada exemplar trabalhado
// recebe uma identidade própria, inclusive ao ir para a mochila ou passar pela forja.
const stars=(()=>{
 const hour=3600000,ECO=RPForca.C,dura=ECO.horas*hour,volta=(ECO.horas+ECO.recarga)*hour,pct=x=>Math.round(x*100)+'%'
 // Imbuimento (antes "passiva"): custo e duração vêm do servidor (cat_config 'imbuimento', servidor/bigorna.sql); estes são só
 // os números de antes da primeira resposta. O tempo de cada peça fica em marks[marca].resta (segundos de caça que sobram) e
 // corre só fora de casa, com a peça vestida e o jogo aberto; `contado` é quando o servidor contou pela última vez.
 const PADRAO={poeira:100,ouro:5000,ouroNivel:0,duracao:43200,aviso:1800,escolhas:null}
 const config=()=>({...PADRAO,...(wallet().imbuimento||{})})
 const cost=()=>config().poeira
 const goldCost=i=>{const c=config();return c.ouro+c.ouroNivel*(i.level||1)}
 // Bônus total da Fonte arcana por quantidade de peças ativas, sem depender da ordem.
 const fonte=n=>[0,4,6,7][Math.min(3,n||0)]
 const attack=['power','critical','leech'],defense=['physical','element','death'],jewelry=['mana','vitality'],step=['stride','freedom']
 const choices={weapon:attack,hands:attack,wrist:attack,helmet:defense,chest:defense,offhand:defense,back:defense,
   ring:jewelry,neck:jewelry,ear:jewelry,legs:step,boots:step}
 const names={
  power:['Impacto','+3% de dano em ataques e magias'],
  critical:['Precisão','+3 pontos percentuais de chance de crítico'],
  leech:['Vampirismo','Recupera 3% do dano causado como vida'],
  physical:['Bastião','−6% de dano físico'],
  element:['Véu elemental','−6% de dano elemental, inclusive veneno'],
  death:['Vigília','−8% de dano de morte e trevas'],
  mana:['Fonte arcana','Com 1, 2 ou 3 peças, você recupera +4, +6 ou +7 de mana por segundo no total.'],
  vitality:['Renovação','+3 de vida por segundo'],
  stride:['Passos leves','+5% de velocidade de movimento'],
  freedom:['Passos livres','−35% na intensidade da lentidão']
 }
 const options=k=>config().escolhas?.[k]||choices[k]||config().escolhas?.outros||['vitality','mana','physical']
 const errors={dust:'Falta Poeira Estelar.',same:'Este imbuimento já está ativo.',invalid:'Passiva incompatível.',cooldown:'Aguarde a recarga do personagem.',ouro:'Falta ouro para despertar o Eco.',not_echo:'Escolha um equipamento Eco.',changed:'A peça mudou. Selecione de novo.'}
 const online=()=>!!window.RPWorld?.live()
 const offline=()=>dev||!!window.RP_LOCAL
 const fresh=()=>({dust:0,marks:{},start:0,tag:null,revision:0})
 const wallet=()=>p.stardust??=fresh()
 const now=()=>{const b=wallet();return b.now?b.now+performance.now()-b.received:Date.now()}
 const active=()=>{const b=wallet();return b.start&&b.start+dura>now()?b.tag:null}
 const wait=()=>{const b=wallet();return b.start?Math.max(0,b.start+volta-now()):0}
 const primary=i=>(i?.starBase||i?.id||'').split('~')[0]
 function tagged(id,tag){
   const model=book.get(id)
   if(!tag||!/^[a-f0-9]{24}$/.test(tag)||!model?.slot||model.starTag)return id
   const key=id+'@'+tag
   if(!book.has(key))book.set(key,{...model,id:key,starBase:id,starTag:tag,baseId:model.baseId||id})
   return key
 }
 function unpack(s){
   if(!s?.starKeys)return s
   const used=new Set()
   const item=(id,key)=>{
     if(!key||used.has(key))return id
     used.add(key);return tagged(id,key)
   }
   return {...s,equipment:Object.fromEntries(Object.entries(s.equipment||{}).map(([k,id])=>[k,item(id,s.starKeys.equipment?.[k])])),
      bag:(Array.isArray(s.bag)?s.bag:[]).map((id,n)=>item(id,s.starKeys.bag?.[n]))}
 }
 function pack(s){
   const keys={equipment:{},bag:{}}
   for(const field of ['equipment','bag'])for(const [k,id] of Object.entries(s[field]||{})){
     const i=book.get(id)
     if(i?.starTag){keys[field][k]=i.starTag;s[field][k]=i.starBase}
   }
   s.starKeys=keys
   if(offline())s.starLocal={...wallet()}
   return s
 }
 function load(row){p.stardust=offline()&&row?.starLocal?row.starLocal:fresh();p.starActive=null;p.slowUntil=0}
 function passive(i){
   if(!i?.starTag||!p)return
   const info=wallet().marks[i.starTag]
   if(info&&info.piece===primary(i)&&info.slot===i.slot&&options(i.slot).includes(info.choice)&&resta(i)>0)return info.choice
 }
 const vestida=i=>Object.values(raw()?.equipment||{}).includes(i?.id)
 // Segundos de caça que sobram. Entre duas contas do servidor, desconta aqui o tempo caçando com a peça vestida.
 function resta(i){
   const b=wallet(),info=i?.starTag&&b.marks[i.starTag];if(!info||!(info.resta>0))return 0
   const passou=b.contado&&vestida(i)&&!inTown()?Math.max(0,(now()-b.contado)/1000):0
   return Math.max(0,info.resta-passou)
 }
 const relogio=s=>{s=Math.ceil(s);const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return h?h+'h'+String(m).padStart(2,'0'):m?m+' min':s+' s'}
 function awake(i){return !!i?.echoOf&&!!i.starTag&&!!p&&active()===i.starTag&&wallet().marks[i.starTag]?.piece===primary(i)}
 function effective(i){
   // As linhas da própria peça e a infusão (oficios.js) valem por cima do catálogo.
   const peca=x=>RPForca.soMago(window.RPOficios?RPOficios.peca(x):x)
   if(!awake(i))return peca(i)
   return peca({...i,stats:i.desperto,values:i.valoresDesperto})
 }
 function info(i){
   const k=passive(i)
   return [i?.echoOf?(awake(i)?'Desperto · '+pct(ECO.desperto):'Eco · '+pct(ECO.desligado)):'',k?'✦ '+names[k].join(' · ')+' · '+relogio(resta(i)):''].filter(Boolean).join(' · ')
 }
 function apply(st,gear,simular=false){
   const n={}
   for(const item of Object.values(gear)){const k=passive(item);if(k)n[k]=(n[k]||0)+1}
   st.crit=Math.min(100,st.crit+(n.critical||0)*3)
   st.star={power:1+(n.power||0)*.03,leech:(n.leech||0)*.03,mana:fonte(n.mana),life:(n.vitality||0)*3,
     freedom:Math.min(.7,(n.freedom||0)*.35),physical:(n.physical||0)*.06,element:(n.element||0)*.06,death:(n.death||0)*.08}
   st.move=Math.min(30,st.move+(n.stride||0)*5)
   st.speed=classes.find(c=>c.id===p.id).speed*(1+st.move/100)
   if(!simular)p.starActive=active()
 }
 function reduce(n,kind,s){
   const family=['slash','pierce','blunt','physical'].includes(kind)?'physical':['dark','death'].includes(kind)?'death':'element'
   return Math.max(1,Math.round(n*(1-s.star[family])))
 }
 function drain(dmg){
   if(p?.dead||!(dmg>0)||!p.rpg?.star?.leech)return
   ganha(p,'hp',dmg*p.rpg.star.leech)
 }
 let acaba=0
 function tick(dt){
   if(!p)return
   if(p.starActive!==active()&&p.rpg)refreshStats()
   // Imbuimento que acabou aqui sai da ficha local na hora; o servidor confirma na próxima conta.
   if((acaba+=dt)>5){acaba=0;const g=raw()?.equipment||{};if(Object.values(g).some(id=>{const i=book.get(id),c=i?.starTag&&wallet().marks[i.starTag];return c?.choice&&c.resta>0&&!(resta(i)>0)}))refreshStats()}
   const b=p.rpg?.star
   if(p.dead||!b)return
   if(b.life)ganha(p,'hp',dt*b.life)
   if(b.mana)ganha(p,'mp',dt*b.mana)
 }
 function speed(mult){return p.slowUntil>worldTime?mult*(1-.25*(1-(p.rpg?.star?.freedom||0))):mult}
 function refreshStats(){
   p.starActive=active()
   window.rupteryaRPG?.recalculate?.()
   refresh(true)
 }
 function receive(s){
   if(!s||!p)return
   const b=wallet()
   if(s.revision<b.revision)return
   const changed=b.revision!==s.revision||b.start!==s.start
   p.stardust={...s,received:performance.now(),earned:0}
   if(s.earned)gained(s.earned)
   if(changed)refreshStats()
   if(shown(panel))render()
   window.RPOficios?.atualiza()
 }
 function gained(n){
   const t='+'+n+' Poeira Estelar'
   log(t+' · saldo '+wallet().dust,'good');float(p.x,p.y-66,t,'#b0eaff')
 }
 function localDust(n){if(offline()&&n){wallet().dust+=n;gained(n);window.rpSaveTown?.()}}
 let panel,selected,choice,loading=false,note='',lastView=''
 // A Poeira é serviço da mesa da Alquimista (oficios.js). A janela antiga só sobra para o modo sem servidor.
 function open(part){
   if(!p||p.dead||!gameReady())return
   if(window.RPOficios&&!offline())return inTown()?RPOficios.abrir('poeira'):say('A Alquimista da cidade cuida da Poeira Estelar.')
   selected=part;choice=null;note='';reveal(panel);render()
   if(online()){
     const owner=p
     RPWorld.doing('estrelas').then(()=>{}).catch(()=>{if(owner===p){note='Não foi possível conferir o saldo.';render()}})
   }
 }
 function mark(slot,state){
   const item=book.get(state.equipment[slot])
   if(item.starTag)return item
   const tag=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('')
   const id=tagged(item.id,tag)
   state.equipment[slot]=id
   rupteryaRPG.restore(state)
   return book.get(id)
 }
 async function use(op,key,expected,pick){
   if(loading||!p||p.dead)return
   const state=raw(),hero=p
   if(state.equipment[key]!==expected){note=errors.changed;render();return}
   const b=wallet(),i=book.get(expected)
   if(!i?.slot||(!offline()&&!online()))return
   if(op==='awaken'&&(!i.echoOf||wait()>0))return
   if(op==='awaken'&&hero.gold<ECO.ouro){note=errors.ouro;log(note);render();return}
   if(op==='inscribe'&&(!options(i.slot).includes(pick)||b.dust<cost()||hero.gold<goldCost(i)))return
   loading=true;note='Confirmando…';render()
   try{
     if(online()){
       // A marca da peça nasce no servidor, junto com o gasto da Poeira.
       const r=await RPWorld.doing(op==='inscribe'?'inscrever':'despertar',{slot:key,item:i.starBase||i.id,escolha:pick,...(op==='awaken'?{ouro:ECO.ouro}:{})})
       if(hero!==p)return
       const error=r.erro?({sem_ouro:'ouro',recarga:'cooldown'}[r.erro]||'changed'):r.stellar.error
       if(error){note=errors[error]||'Tente novamente.';return}
     }else{
       const item=mark(key,state),tag=item.starTag,piece=primary(item)
       const old=b.marks[tag]||{}
       b.marks[tag]={...old,piece,slot:item.slot,choice:op==='inscribe'?pick:old.choice,...(op==='inscribe'?{resta:config().duracao}:{})}
       if(op==='awaken'){b.start=Date.now();b.tag=tag;hero.gold-=ECO.ouro}else{b.dust-=cost();hero.gold-=goldCost(i)}
       refreshStats()
     }
     window.rpSaveTown?.()
     choice=null;note=op==='awaken'?'Eco desperto por '+ECO.horas+' horas.':'Imbuimento · '+names[pick][0]
     log(note,'good')
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)window.RPCombat?.fx('ring',p,.72,{tone:'ice',size:105})
   }catch{
     note='Falha de conexão. Reabra a janela para conferir o saldo e a peça.'
   }finally{
     loading=false
     if(hero===p)render()
   }
 }
 const timer=n=>{const s=Math.ceil(n/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')}
 // Frasco em pixel art de 16 × 16. A poeira é um saldo do personagem.
 function vial(){
   const art=el('canvas','st-vial');art.width=art.height=16
   const ctx=art.getContext('2d'),pal={x:'#17132c',c:'#b27a4b',s:'#ffce7b',b:'#5063be',p:'#a06af4',a:'#60dfff',w:'#faffff',h:'#293554'}
   ;['......xxxx......','.....xssccx..a..','..w..xccccx.awa.','.awa.xwwaax..a..','..a...xwhx......','.....xahhax.....','....xwhhhbax....','...xwhhahhhax...','..xwhhpppahhbx..','..xahppawapbbx..','..xwpppwwwppbx..','..xappbawapbpx..','...xbpawapbbx...','....xabppbax....','.....xxxxxx.....'].forEach((row,y)=>[...row].forEach((k,x)=>{if(pal[k]){ctx.fillStyle=pal[k];ctx.fillRect(x,y,1,1)}}))
   return art
 }
 function timers(){
   if(!p||!shown(panel))return
   const b=wallet(),line=get('st-clock')
   if(!line)return
   const a=active()
   line.textContent=a?'Poder integral · '+timer(b.start+dura-now())+'   /   Recarga · '+timer(wait()):wait()?'Nova ativação em '+timer(wait()):'Pronto para despertar'
   const btn=get('st-awaken')
   if(btn)btn.disabled=!!wait()||loading
 }
 function render(){
   if(!shown(panel)||!p||!gameReady())return
   const b=wallet(),s=raw()
   if(!s)return
   const keys=Object.keys(slots).filter(k=>s.equipment[k]&&book.get(s.equipment[k]))
   if(!keys.includes(selected)){selected=keys.find(k=>book.get(s.equipment[k]).echoOf)||keys[0];choice=null}
   const root=panel.body,scroll=root.scrollTop
   const tag=JSON.stringify(s.equipment)+'/'+p.id
   if(lastView!==tag&&!loading)choice=null
   lastView=tag;root.replaceChildren()
   panel.badge.textContent=fmt(b.dust)+' ✦'
   const banner=el('div','st-banner'),txt=el('div')
   txt.append(el('strong','',fmt(b.dust)+' de Poeira Estelar'),el('small','','Só de elites · Brancos 1 / Azuis 3 / Vermelhos 6 / RGB 12'))
   banner.append(vial(),txt);root.append(banner)
   if(!keys.length){
     root.append(el('p','st-info','Equipe uma peça para escolher uma passiva. Equipamentos Eco também podem despertar.'),button('Ver equipamentos',()=>{hide(panel);tab('bag')}))
     return
   }
   const group=el('div','st-grid')
   for(const k of keys){
     const item=book.get(s.equipment[k])
     const cell=button('',()=>{if(!loading){selected=k;choice=null;note='';render()}},'st-slot')
     cell.title=item.name;cell.dataset.starSlot=k;cell.setAttribute('aria-label',slots[k]+' · '+item.name)
     cell.setAttribute('aria-pressed',String(selected===k))
     cell.append(frame(item));if(passive(item))cell.append(el('span','','✦'));group.append(cell)
   }
   root.append(group)
   const key=selected,i=book.get(s.equipment[key]),cur=passive(i)
   const title=el('div','st-title')
   title.append(el('small','',slots[key]+(i.echoOf?' · '+info(i).split(' · ').slice(0,2).join(' · '):'')),el('strong','',i.name),fichaChips(i))
   root.append(title)
   if(i.echoOf){
     const box=el('div','st-boost'),line=el('strong'),btn=button(awake(i)?'Desperto':'Despertar por '+fmt(ECO.ouro)+' de ouro',()=>use('awaken',key,i.id))
     line.id='kt-st-clock';btn.id='kt-st-awaken'
     box.append(btn,line,el('small','','Custa '+fmt(ECO.ouro)+' de ouro e dura '+ECO.horas+' h, mesmo com o jogo fechado. Depois, '+ECO.recarga+' h de recarga. Uma peça por personagem.'))
     if(!awake(i))box.append(el('small','','Desperto:'),fichaChips({...i,stats:i.desperto,values:i.valoresDesperto}))
     root.append(box)
   }
   root.append(el('h4','',cur?'Trocar imbuimento':'Escolha um imbuimento'))
   const list=el('div','st-options')
   for(const k of options(i.slot)){
     const spec=names[k],btn=button('',()=>{choice=k;note='';render()})
     btn.setAttribute('aria-pressed',String((choice||cur)===k));btn.dataset.starChoice=k
     btn.disabled=loading
     btn.append(el('strong','',spec[0]+(cur===k?'  ✓ Ativa':'')),el('small','',spec[1]))
     list.append(btn)
   }
   root.append(list)
   const pick=choice
   const applyBtn=button((cur?'Substituir':'Imbuir')+' por '+cost()+' ✦ · '+fmt(goldCost(i))+' ouro',()=>use('inscribe',key,i.id,pick),'st-spend')
   applyBtn.disabled=loading||b.dust<cost()||p.gold<goldCost(i)||!pick
   applyBtn.id='kt-st-spend'
   const feedback=el('small','st-note',note|| (b.dust<cost()?'Faltam '+(cost()-b.dust)+' de Poeira Estelar.':p.gold<goldCost(i)?'Ouro insuficiente.':cur?'Trocar apaga o imbuimento atual.':'Um imbuimento por peça, por 12 h de caça.'))
   feedback.setAttribute('role','status')
   root.append(applyBtn,feedback);root.scrollTop=scroll;timers()
 }
 function setupStars(){
   panel=widget('stellar','Poeira Estelar',{width:392,height:574,minW:278,minH:230})
   // A Poeira é serviço da Alquimista (oficios.js): o botão do inventário só mostra o saldo fora de casa.
   const launch=button('',()=>inTown()?open():say('A Alquimista da cidade cuida da Poeira Estelar.'),'st-launch')
   launch.id='kt-st-launch';launch.append(vial(),el('span','','Poeira Estelar'),el('b','','0'))
   gearWin.body.append(launch)
   setInterval(timers,500)
 }
 function update(){
   const badge=get('st-launch')?.querySelector('b')
   if(badge)badge.textContent=fmt(wallet().dust)
   if(shown(panel))render()
 }
 return {load,pack,unpack,receive,localDust,tagged,passive,active,awake,effective,info,apply,reduce,drain,tick,speed,setupStars,open,update,wait,
  resta,relogio,config,goldCost,fonteAtiva:()=>fonte(Object.values(raw()?.equipment||{}).filter(id=>passive(book.get(id))==='mana').length),opcoes:i=>options(i.slot),nome:k=>names[k],saldo:()=>wallet().dust,despertar:(slot,id)=>use('awaken',slot,id)}
})()
