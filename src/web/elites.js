// O servidor anexa o grau ao spawn. A versão local do editor usa a mesma distribuição.
const Elites=(()=>{
 const rows=[
  {hp:1,dmg:1,xp:1,gold:1,dust:0,rate:.08},
  {name:'Branco',color:'#f3fbff',hp:1.6,dmg:1.2,xp:1.4,gold:1.5,dust:1,rate:.12},
  {name:'Azul',color:'#56adff',hp:2.2,dmg:1.45,xp:1.9,gold:2,dust:3,rate:.16},
  {name:'Vermelho',color:'#ff636c',hp:3.4,dmg:1.85,xp:2.7,gold:3,dust:6,rate:.20},
  {name:'Premier',color:'#ffd24a',hp:5.5,dmg:2.6,xp:4,gold:5,dust:12,rate:.24}
 ]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const localRoll=()=>{const n=Math.random()*10000;return n<20?4:n<100?3:n<300?2:n<800?1:0}
 // Monstro abaixo do nível 10 não vira elite: as primeiras hunts são só de bichos comuns. A mesma regra está no servidor (elementos.sql).
 const nivel=m=>m.cfg.level??window.rupteryaRPG?.monsterTypes?.[m.id]?.level??99
 // Na dungeon o grau é fixo por andar e vale para qualquer nível (servidor/dungeon.sql).
 const valid=m=>m&&!m.passive&&!m.cfg.boss&&!m.cfg.echo&&!m.cfg.room&&!!m.cfg.zone&&(nivel(m)>=10||!!window.RPDungeon?.zona(m.cfg.zone))
 function assign(m,grade=0){
   const elite=valid(m),J=window.RPCalibragem?.noMonstro(m) // em party, na hunt: mais vida e mais golpe (calibragem.js), também no bicho abaixo do nível 10
   if(!elite&&!J&&!m.baseCreature)return
   const a=m.baseCreature??={...m.cfg}
   const rank=elite&&Number.isInteger(grade)&&rows[grade]?grade:0,e=rows[rank]
   if(m.cfg.elite===rank&&(m.cfg.juntos||1)===(J?.n||1))return
   const hp=Math.round(Math.round(a.hp*e.hp)*(J?.vida||1))
   // Sem "Elite Azul" no nome: a aura na cor do grau já mostra que o bicho é mais forte.
   const name=a.name,title=a.title
   m.cfg={...a,elite:rank,juntos:J?.n||1,hp,name,title,dmg:Math.max(1,Math.round(a.dmg*e.dmg*(J?.dano||1))),xp:Math.round(a.xp*e.xp)}
   // Cada grau aumenta movimento em 5% e ataques por segundo em 4%.
   // Partir da ficha original evita acumular velocidade em trocas de grupo ou renascimentos.
   // arts.js mantém o tempo de aviso, o voo do projétil e a pausa mínima após o impacto.
   if(rank){
     if(a.speed>0)m.cfg.speed=a.speed*(1+.05*rank)
     m.cfg.cadencia=(a.cadencia||1.72)/(1+.04*rank)
   }
   m.hp=m.dead?0:Math.max(1,Math.round(hp*m.hp/m.maxhp));m.maxhp=hp;m.carry=0
   if(!m.dead)m.warned=false
 }
 function local(m){if(Armory.dev||window.RP_LOCAL)assign(m,localRoll())}
 function coins(m,count=1,risk=false){
   const c=m.cfg
   const base=HuntRules.pay(m,risk)
   const n=Math.max(1,Math.floor(base/count))
   p.gold+=n;m.coins=n
   if(c.elite)float(m.x,m.y-63,'+'+n+' ouro','#ffe398')
 }
 function lootLimit(m,lvl){
   return m.cfg.boss?p.level:Math.min(p.level+3,Math.max(1,lvl+3+3*(m.cfg.elite||0)))
 }
 function equipmentRate(m){return m.cfg.boss?.20:HuntRules.rate(m,rows[m.cfg.elite||0].rate)}
 // Premier: a aura passa pelas cores do arco-íris.
 function arco(t,d=0){return 'hsl('+Math.round(((t*90+d)%360+360)%360)+',100%,62%)'}
 function tint(m){
   if(m.cfg.elite===4)return arco(reduced.matches?0:worldTime,(m.uid||0)*37)
   return rows[m.cfg.elite]?.color||'#f4e6cb'
 }
 // Contorno de 1 pixel na cor do grau, desenhado em volta da silhueta do sprite.
 // Não há mais anel no chão: o elite se destaca pelo próprio corpo.
 // Tudo na placa de vídeo: a silhueta é carimbada deslocada (primeiro na horizontal, depois na vertical)
 // e pintada com source-in. Ler os pixels de volta (getImageData) a cada quadro derrubava o FPS.
 const box=160,lift=118
 let tela,pano
 const novo=()=>{const k=document.createElement('canvas');k.width=k.height=box;const g=k.getContext('2d');g.imageSmoothingEnabled=false;return [k,g]}
 // Silhueta engordada r pixels do mundo, pintada de uma cor só.
 function engorda(r,cor){
   const [h,hg]=pano[0],[v,vg]=pano[r]
   hg.globalCompositeOperation='source-over';hg.clearRect(0,0,box,box)
   for(let x=-r;x<=r;x++)hg.drawImage(tela[0],x,0)
   vg.globalCompositeOperation='source-over';vg.clearRect(0,0,box,box)
   for(let y=-r;y<=r;y++)vg.drawImage(h,0,y)
   vg.globalCompositeOperation='source-in';vg.fillStyle=cor;vg.fillRect(0,0,box,box)
   return v
 }
 // Contorno de qualquer personagem desenhado por sprite(): elites (cor do grau) e a party (azul).
 function contorno(c,m,t,cor,brilho=false){
   if(!tela){tela=novo();pano=[novo(),novo(),novo(),novo()]}
   const ox=Math.round(m.x)-box/2,oy=Math.round(m.y)-lift,g=tela[1]
   g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,box,box)
   // Sem a sombra do chão: ela é semitransparente e não deve ganhar contorno.
   g.setTransform(1,0,0,1,-ox,-oy);m.silhueta=true;try{sprite(g,m,t)}finally{m.silhueta=false}g.setTransform(1,0,0,1,0,0)
   c.save();c.imageSmoothingEnabled=false
   if(brilho){
    // Aura de elite: um halo largo e suave que pulsa, e a borda forte na cor do grau (como as auras do Tibia).
    const pulso=reduced.matches?.5:.5+.5*Math.sin(t*4+(m.uid||0))
    c.globalAlpha=.28+.22*pulso;c.drawImage(engorda(3,cor),ox,oy,box,box)
    c.globalAlpha=1;c.drawImage(engorda(2,cor),ox,oy,box,box)
   }else{
    // Party: por fora um fio escuro (some no chão claro sem ele), por dentro a cor.
    c.drawImage(engorda(2,'#111521'),ox,oy,box,box)
    c.drawImage(engorda(1,cor),ox,oy,box,box)
   }
   c.restore()
 }
 function draw(c,m,t){
   // Erguido pelo Tremor do Templo do Monge: sobe e desce num arco curto.
   const ar=m.noAr&&worldTime<m.noAr.t+m.noAr.dur?Math.round(Math.sin((worldTime-m.noAr.t)/m.noAr.dur*Math.PI)*14):0
   if(ar){m.y-=ar;try{return pinta(c,m,t)}finally{m.y+=ar}}
   return pinta(c,m,t)
 }
 function pinta(c,m,t){
   if(!m.cfg?.elite||m.dead||m.passive)return sprite(c,m,t)
   const premier=m.cfg.elite===4
   if(premier)aura(c,m,t,false)
   contorno(c,m,t,tint(m),true);sprite(c,m,t)
   if(premier)aura(c,m,t,true)
 }
 // Grau 4 (Premier): halo e partículas subindo em volta do corpo, nas cores do arco-íris.
 function aura(c,m,t,frente){
   const x=Math.round(m.x),y=Math.round(m.y),h=Math.max(34,(m.cfg.bar||46)-6),w=Math.max(14,Math.min(30,h*.42)),calmo=reduced.matches
   c.save()
   if(!frente){
     const r=w+12,g=c.createRadialGradient(x,y-2,2,x,y-2,r),a=calmo?.36:.34+.12*Math.sin(t*3)
     c.globalAlpha=a;g.addColorStop(0,arco(calmo?0:t,(m.uid||0)*37));g.addColorStop(1,'rgba(0,0,0,0)')
     c.fillStyle=g;c.beginPath();c.ellipse(x,y-2,r,r*.42,0,0,Math.PI*2);c.fill();c.globalAlpha=1
   }
   // Metade das partículas passa por trás do corpo e metade pela frente.
   for(let i=frente?1:0;i<22;i+=2){
     const s=(m.uid||0)*.37+i*1.618,u=calmo?(s%1):(t*.5+s)%1,ang=s*2.4+(calmo?0:t*1.1)
     const px=x+Math.round(Math.cos(ang)*w*(1-.25*u)),py=y-2-Math.round(u*h)
     c.globalAlpha=Math.sin(u*Math.PI)*.95;c.fillStyle=i%4<2?'#ffffff':arco(calmo?0:t,i*40)
     const k=u<.65?2:1;c.fillRect(px,py,k,k)
     if(i%6<2){c.fillRect(px-1,py,k+2,1);c.fillRect(px,py-1,1,k+2)}
   }
   c.restore()
 }
 let alert,until=0,next=0
 function warn(){
   if(!p||worldTime<next)return
   next=worldTime+.24
   if(alert&&(worldTime>=until||p.dead||Frontier.town(p)))alert.hidden=true
   if(p.dead||Frontier.town(p))return
   const dg=!!window.RPDungeon?.zona(Frontier.huntAt(p)?.id) // lá todos são elite: só o chefe do fundo merece aviso
   const near=monsters.filter(m=>m.cfg.elite&&(!dg||m.index%100===75)&&!m.dead&&!m.warned&&tileDistance(m,p)<=10&&mesmoTrecho(m,p))
   if(!near.length)return
   near.sort((a,b)=>b.cfg.elite-a.cfg.elite)
   const m=near[0],tier=rows[m.cfg.elite]
   for(const q of near){q.warned=true;log('Atenção · '+q.cfg.name+' a '+tileDistance(q,p)+' SQMs','bad')}
   if(!alert){
     alert=document.createElement('aside');alert.id='elite-alert'
     alert.setAttribute('role','alert')
     $('view').append(alert)
   }
   alert.style.color=m.cfg.elite===4?arco(worldTime):tier.color;alert.textContent='⚠ '+m.cfg.name+' · '+tileDistance(m,p)+' SQMs'+(near.length>1?' · +'+(near.length-1)+' mais forte(s)':'')
   const note=document.createElement('div')
   const mais=x=>'+'+paraCima((x-1)*100)+'% de ';note.textContent=mais(tier.hp)+'vida · '+mais(tier.dmg*(m.cfg.golpe||1))+'dano · '+tier.dust+' de Poeira Estelar'
   {const e=window.RPMales?.info(m.cfg.ficha||m.id);if(e)note.textContent+=' · causa '+e.nome}
   alert.append(note);alert.hidden=false;until=worldTime+4
 }
 window.addEventListener('rp-hunt-travel',()=>{if(alert)alert.hidden=true;next=0})
 return {assign,local,coins,lootLimit,equipmentRate,tint,draw,contorno,warn,rows}
})()
