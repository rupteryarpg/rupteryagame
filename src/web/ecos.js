// Encontro pessoal. Não ocupa índice permanente do mapa ou da rede.
const Ecos=(()=>{
 const catalogue=window.RPEcosDados,ids=Object.keys(catalogue)
 let live=null,pool=null,exit=0,combatUntil=0
 // Força do Eco (salas.json → eco; as mesmas palavras de `forca`, explicadas em salas.js). `vida` multiplica a vida, e o servidor lê o mesmo número.
 // `nivel`: a partir de que nível o herói pode ligar os Ecos. Ali o Eco tem a parte `comeca` da vida e do dano, que sobe em linha até a força inteira no
 // nível `cheio`. O servidor lê os mesmos números e faz a mesma conta da vida (servidor/eco-nivel.sql, eco_forca).
 const FORCA=(/* @json salas.json */null)?.eco||{vida:1,golpe:1,magia:1,espera:[1.9,1.25],piso:0,ajuste:{}},NIVEL=FORCA.nivel||50
 const forca=n=>FORCA.comeca?Math.min(1,Math.max(FORCA.comeca,FORCA.comeca+(1-FORCA.comeca)*(n-NIVEL)/Math.max(1,FORCA.cheio-NIVEL))):1
 function restore(v){
   clear()
   p.ecos={risk:clamp(Number(v?.ecos?.risk)||0,0,clamp(Number(v?.ecos?.sec)||0,0,59.999)),on:v?.ecos?.on===true,sec:clamp(Number(v?.ecos?.sec)||0,0,59.999),wins:v?.ecos?.wins||{}}
 }
 function snapshot(){
   if(!p.ecos)restore()
   return {...p.ecos,sec:Math.floor(p.ecos.sec*100)/100}
 }
 function status(){
   const optional=p.level>=NIVEL&&p.level<=400
   const on=p.level>400||optional&&!!p.ecos?.on
   return {optional,on,hint:p.level<NIVEL?'Ecos a partir do nível '+NIVEL+'.':p.level>400?'Sorteio obrigatório. A aparição continua aleatória.':on?(HuntRules.pvp()?'Até 3,75% por minuto em PvP.':'2,5% por minuto de combate.')+' Qualquer um dos seis Ecos.':'Farm sem Ecos. Você pode ativá-los até o nível 400.'}
 }
 function choose(on){
   if(!status().optional)return
   if(!p.ecos)restore()
   p.ecos.on=!!on
   if(!on)clear()
   if(window.RPWorld?.live())window.RPWorld.doing('ecos',{ligar:!!on}).catch(()=>{})
   window.rpSaveTown?.()
 }
 function allowed(z){return !!z?.id&&!z.room&&z.spawns.length>0&&status().on}
 // O banco usa unidades de vida compartilhadas com os outros clientes.
 // Converte na fronteira da rede e conserva a fração entre golpes da mesma geração.
 function balance(cfg){
   if(cfg.passive||cfg.town)return cfg
   cfg.units=cfg.hp
   cfg.hp=Math.round(cfg.hp*(cfg.boss?1.4:1.25))
   cfg.dmg=Math.max(1,Math.round(cfg.dmg*(cfg.boss?.78:.82)))
   return cfg
 }
 function toUnits(m,n){
   if(!m.cfg.units)return n
   const raw=n*m.cfg.units/m.maxhp+(m.carry||0)
   const hit=n>=m.hp?Math.max(1,Math.ceil(m.hp*m.cfg.units/m.maxhp)):Math.round(raw)
   m.carry=raw-hit
   return hit
 }
 const toLife=(m,n)=>m.cfg.units?Math.min(m.maxhp,Math.round(n*m.maxhp/m.cfg.units)):n
 function spot(z){
   if(!allowed(z)||p.dead||Frontier.nearGate(p))return
   // Apenas caminhos livres, sem atravessar água, portões ou o espaço de chegada.
   let q=[p],seen=new Set([p.gy*64+p.gx])
   for(let step=1;step<=8;step++){
     const next=[]
     for(const a of q)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
       const x=a.gx+dx,y=a.gy+dy,key=y*64+x
       if(seen.has(key)||!walkable(x,y)||portalAt(x,y))continue
       seen.add(key)
       const pos=center(x,y)
       if(Frontier.huntAt(pos)!==z||Frontier.nearGate(pos))continue
       next.push(pos)
     }
     if(step>=5){
       const free=next.filter(o=>tileDistance(p,o)>=4&&!occupied(o.gx,o.gy,null)&&!monsters.some(m=>m.home.gx===o.gx&&m.home.gy===o.gy))
       if(free.length){const o=free[Math.floor(Math.random()*free.length)];return [o.gx,o.gy]}
     }
     q=next
   }
 }

 function actor(id,cfg,x,y){
   const home=center(x,y)
   return {uid:++uid,id,cfg,passive:false,...home,home,step:null,hp:cfg.hp,maxhp:cfg.hp,
     flip:false,phase:0,dead:false,moving:false,nextAtk:worldTime+1.5,actionEnd:0,
     nextPath:0,patrolAt:Infinity,route:[],aggro:true,index:9000+cfg.zone,group:(x>=32?1:0)+(y%64>=24?2:0),
     seconds:Infinity,nextSkill:worldTime+2}
 }
 function begin(z,x,y,id,level=p.level){
   const a=MOB_TYPES[id],spec=catalogue[id],parte=forca(level),fino=(FORCA.ajuste[id]||1)*parte
   const cfg={...a,echo:true,name:'Eco · '+spec[0],title:'◆ Eco · '+spec[0]+' · '+level,zone:z.id,level,
     hp:Math.round((42*level+a.hp*.6)*FORCA.vida*parte),dmg:Math.max(1,Math.round(a.dmg*.7*FORCA.golpe*fino)),magiaX:FORCA.magia,espera:FORCA.espera,piso:FORCA.piso*fino,xp:Math.round(a.xp*.65+level*10),gold:Math.round(a.gold*.7),
     bar:a.bar,labelOffset:a.labelOffset||a.bar,hitW:a.hitW}
   live=actor(id,cfg,x,y)
   pool=monsters;pool.push(live)
   exit=worldTime+720
   const msg=cfg.name+' · '+z.name+' ('+x+', '+(y-z.base)+')'
   log(msg,'good');notify(msg)
 }
 function clear(){
   if(live){
     if(target===live){target=null;auto=false;path=[]}
     if(p?.pendingHit?.m===live)p.pendingHit=null
     live.dead=true;live.bite=live.wind=null;live.pendingHit=0
     const n=pool.indexOf(live);if(n>=0)pool.splice(n,1)
   }
   pool=live=null;exit=combatUntil=0
 }
 function contact(m){
   if(window.RPWorld?.live())return
   if(m.cfg.room)return
   if(m.cfg.echo){
     if(m.dead&&m===live&&!m.paid){
       m.paid=true;exit=worldTime+1.23
       const roll=Math.random(),source='eco-'+m.id.slice(2)
       const part=roll<HuntRules.rate(m,.03)?'trofeu':roll<HuntRules.rate(m,.25)?'parte':'vestigio'
       m.echoLoot=[Armory.book.get(source+'-'+part)]
       let faixa=Math.random()
       for(const item of Armory.entries.filter(i=>i.slot&&!Armory.saque.fora.includes(i.slot)&&i.source===source).sort((a,b)=>b.rank-a.rank||a.id.localeCompare(b.id))){
         faixa-=HuntRules.rate(m,item.chance)
         if(faixa<0){m.echoLoot.push(item);break}
       }
     }
     return
   }
   if(!m.cfg.boss&&allowed(Frontier.huntAt(p)))combatUntil=worldTime+8
 }
 function tick(dt){
   const z=Frontier.huntAt(p)
   if(live&&(pool!==monsters||p.dead||!allowed(z)||worldTime>=exit))clear()
   if(window.RPWorld?.live())return
   if(live||worldTime>combatUntil||p.dead||!allowed(z)||Frontier.nearGate(p))return
   if(!p.ecos)p.ecos={on:false,sec:0,wins:{}}
   const exposed=HuntRules.risk()
   p.ecos.risk=(p.ecos.risk||0)+(exposed?Math.min(dt,60-p.ecos.sec):0)
   p.ecos.sec+=dt
   if(p.ecos.sec<60)return
   const chance=.025+.0125*Math.min(1,p.ecos.risk/60)
   p.ecos.sec%=60
   p.ecos.risk=exposed?p.ecos.sec:0
   window.rpSaveTown?.()
   if(Math.random()>=chance)return
   const xy=spot(z)
   if(xy)begin(z,...xy,ids[Math.floor(Math.random()*ids.length)])
 }
 // Online, o servidor sorteia o Eco e guarda a vida dele. Aqui ele só ganha um lugar no mapa.
 function server(e){
   if(live?.paid)return
   if(!e){if(live)clear();return}
   if(live&&live.sid!==e.id)clear()
   if(!live){
     const z=Frontier.huntAt(p),xy=z?.id===e.area&&spot(z)
     if(!xy)return
     begin(z,...xy,e.tipo,e.nivel);live.sid=e.id;live.maxhp=live.cfg.hp=e.max
   }
   live.hp=Math.max(1,Math.min(live.sid===e.id?e.hp:live.hp,live.maxhp))
 }
 function paid(){if(live){live.paid=true;exit=worldTime+1.23}}
 const original=sprite
 sprite=function(c,m,t){
   if(!m.cfg?.echo)return original(c,m,t)
   const normal=imgs[m.id]
   imgs[m.id]=tingida(m.id)
   try{original(c,m,t)}finally{imgs[m.id]=normal}
 }
 // A arte do Eco é a do chefe com a cor girada e um fio de luz em volta, feita uma vez por folha. O filtro do canvas custava caro a cada quadro e não existe no Safari.
 const tintas={}
 function tingida(id){
   const de=imgs[id],para=tintas[id]??={}
   for(const k in de){
     const im=de[k];if(para[k]&&para[k].de===im||!im?.width)continue
     const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),w=c.width=c.naturalWidth=im.naturalWidth||im.width,h=c.height=c.naturalHeight=im.naturalHeight||im.height
     g.drawImage(im,0,0);const d=g.getImageData(0,0,w,h),q=new Uint32Array(d.data.buffer),src=q.slice(),a=catalogue[id][6]*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),n=parseInt(catalogue[id][7].slice(1),16),luz=((190<<24)|(n&255)<<16|n&0xff00|n>>16)>>>0,cor=new Map()
     const gira=v=>{let r=v&255,g=v>>>8&255,b=v>>>16&255
       const R=r*(.213+cs*.787-sn*.213)+g*(.715-cs*.715-sn*.715)+b*(.072-cs*.072+sn*.928),G=r*(.213-cs*.213+sn*.143)+g*(.715+cs*.285+sn*.14)+b*(.072-cs*.072-sn*.283),B=r*(.213-cs*.213-sn*.787)+g*(.715-cs*.715+sn*.715)+b*(.072+cs*.928+sn*.072)
       const m=(R+G+B)/3,f=x=>Math.max(0,Math.min(255,Math.round((m+(x-m)*1.45)*1.12+3)));return (0xff000000|f(B)<<16|f(G)<<8|f(R))>>>0}
     for(let i=0;i<src.length;i++){const v=src[i];if(v>>>24>127){let t=cor.get(v);if(t===undefined)cor.set(v,t=gira(v));q[i]=t}
       else{const x=i%w;if(x&&src[i-1]>>>24>127||x<w-1&&src[i+1]>>>24>127||src[i-w]>>>24>127||src[i+w]>>>24>127)q[i]=luz}}
     g.putImageData(d,0,0);c.de=im;para[k]=c
   }
   return para
 }
 window.addEventListener('rp-hunt-travel',clear)
 window.addEventListener('rp-map-applied',clear)
 return {nivel:NIVEL,forca,server,paid,live:()=>live,balance,toUnits,toLife,actor,status,choose,restore,snapshot,contact,clear,tick}
})()

// Saque raro: um feixe de luz na cor da raridade sobe de quem recebeu, e o aviso com o item aparece no alto. O desenho é de efeitos.js (RPArte.raro).
const Brilho=(()=>{
 const colors={3:['#c38bff','#6c36db'],4:['#ffda72','#fa8c1a'],5:['#ff737e','#d51a4e'],6:['#7ef5e6','#12a898']}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let active=null,card
 function show(item){
   if(!colors[item.rank]||!p)return
   if(active&&active.hero===p&&worldTime-active.time<.4&&active.item.rank>item.rank)return
   active={hero:p,item,time:worldTime}
   if(!reduced.matches)RPArte.raro(p,item.rank)
   window.RPSom?.raro?.(item.rank)
   const [color,shade]=colors[item.rank]
   if(!card){
     card=document.createElement('div');card.id='rp-rare-drop';card.setAttribute('role','status')
     card.style.cssText='position:fixed;z-index:180;top:15%;left:50%;transform:translateX(-50%);pointer-events:none;max-width:85vw;display:flex;align-items:center;gap:11px;background:linear-gradient(110deg,#151420f5,#201c24ef);border:1px solid;padding:7px 17px;font:600 14px system-ui;border-radius:4px'
     document.body.append(card)
   }
   card.style.color=color;card.style.boxShadow='0 2px 16px '+shade+'88,inset 0 0 12px '+shade+'38'
   card.style.display='flex';card.style.opacity=1
   const text=document.createElement('div'),title=document.createElement('small')
   title.textContent='◆  '+item.rarity.toUpperCase()+'  ◆';title.style.cssText='display:block;letter-spacing:2px;font-size:10px;margin-bottom:2px'
   text.append(title,document.createTextNode(item.name))
   card.replaceChildren(Armory.icon(item),text)
   if(!reduced.matches)card.animate([{opacity:.5,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:200})
 }
 function draw(){
   if(!active)return
   const {hero,time}=active,t=worldTime-time
   if(t>3.2||p!==hero||p.dead){active=null;card.style.display='none';return}
   card.style.opacity=clamp((3.2-t)*2,0,1)
 }
 return {show,draw}
})()
