// Timed combat on the existing SQM grid. No network rewards or account mutations here.
window.RPCombat=(()=>{
'use strict';
const S=(name,cost,cd,text,bonus,icon)=>({name,cost,cd,text,bonus,icon});
const taunt=S('Grito de desafio',18,12,'Provoca os monstros visíveis em até 5 SQMs. Eles interrompem o ataque e avançam até você.','Provocação por 5 s · −66% de dano recebido por 3 s','cry');
const book={
 glad:{
 q:S('Corte em arco',12,3.8,'Golpeia as três casas à sua frente com a espada.','195% de dano físico · 1 SQM','cut'),
 e:taunt,
 r:S('Carga de escudo',22,8,'Avança até 3 casas na direção do alvo e atinge os inimigos à frente.','145% de dano · atordoa por 1,2 s','shield'),
 f:S('Redemoinho de aço',45,22,'Executa três giros ao redor do Guerreiro. Cada giro acompanha sua posição.','3 × 115% de dano · raio de 2 SQMs','spin')},
 cent:{
 q:S('Golpe de escudo',14,4,'Atinge as três casas à frente e interrompe o ataque dos alvos.','165% de dano · atordoa por 1,3 s','shield'),
 e:taunt,
 r:S('Muralha',20,11,'Ergue o escudo contra ataques físicos e mágicos.','−66% de dano recebido por 5 s','wall'),
 f:S('Marcha da legião',45,24,'Lança uma formação de lanças em uma faixa de até 4 casas à frente.','320% de dano · proteção de 66% por 3 s','line')},
 arch:{
 q:S('Flecha perfurante',13,4,'Dispara em linha reta, atravessando criaturas até encontrar um obstáculo.','195% de dano por alvo · até 7 SQMs','arrow'),
 e:S('Salto para trás',16,7,'Recua até 2 casas para se afastar do alvo.','−66% de dano recebido por 1,2 s','dash'),
 r:S('Leque de flechas',24,9,'Dispara cinco flechas em cone. Cada inimigo é atingido apenas uma vez.','175% de dano · até 6 SQMs','fan'),
 f:S('Chuva de flechas',45,23,'Marca o chão sob o alvo e lança três salvas em um raio de 2 casas.','3 × 120% de dano · alcance de 7 SQMs','rain')},
 dwarf:{
 q:S('Fende-rocha',14,4,'Varre a frente com o machado e fende o chão em cone até 3 SQMs.','190% de dano físico · atordoa por 1,1 s','axe'),
 e:S('Avanço da forja',18,8,'Avança até 2 SQMs, acerta os adjacentes e provoca os inimigos em até 2 SQMs por 3 s.','135% de dano · −66% de dano recebido por 2 s','dash'),
 r:S('Pele de granito',20,12,'Endurece a armadura para segurar a linha de frente.','Cura 12% da vida · −66% de dano por 4 s','wall'),
 f:S('Ruptura da montanha',42,24,'Salta e golpeia o chão, erguendo uma onda de rochas em cone até 4 SQMs. Cada inimigo é atingido uma vez.','310% de dano físico · atordoa por 2 s','quake')},
 sam:{
 q:S('Iaijutsu duplo',15,3.8,'Executa dois cortes rápidos na direção escolhida.','2 × 95% de dano · até 2 SQMs','cut'),
 e:S('Corrida veloz',22,7,'Avança até 3 casas na direção do movimento.','−66% de dano por 0,65 s','dash'),
 r:S('Ruptura da terra',40,13,'Abre uma fissura em linha reta com a katana.','315% de dano · até 5 SQMs','line'),
 f:S('Lua partida',42,22,'Executa cinco cortes cruzados sobre a área do alvo, em um raio de 1,5 casa.','5 × 75% de dano · alcance de 3 SQMs','moon')},
 mage:{
 q:S('Lança de prisma',15,3.8,'Dispara uma lança de cristal. Ao acertar ela se parte, e duas lascas saltam para os monstros vizinhos.','205% do poder mágico · 60% em até 2 vizinhos · até 7 SQMs','a-lanca'),
 e:S('Passo astral',22,7,'O corpo se desfaz em fatias de luz e ressurge 2 casas atrás, com três prismas girando em volta.','−66% de dano recebido por 1,2 s','a-passo'),
 r:S('Jardim de cristal',40,13,'Cristais rompem o chão ao redor do alvo e prendem quem está no meio.','275% do poder mágico · lentidão por 2 s · raio de 3 SQMs','a-jardim'),
 f:S('Rasgo no vazio',50,20,'Rasga o ar sobre o alvo. O vazio puxa os monstros próximos e fecha num estalo.','Puxa em até 3 SQMs por 1,5 s · 260% de dano em 1 SQM','a-rasgo')},
 pyro:{
 q:S('Cometa',15,3.8,'Arremessa uma rocha em chamas que explode no alvo e o deixa queimando.','175% do poder mágico · queima 15% por 3 vezes · até 7 SQMs','p-cometa'),
 e:S('Passo de brasas',22,7,'Some num redemoinho de fogo, recua 2 casas e deixa o caminho em chamas.','−66% de dano recebido por 1,2 s · 30% de dano a cada 0,8 s no rastro','p-passo'),
 r:S('Sopro do dragão',40,13,'Baforada em leque na direção do alvo. Bom para quem vem em fila atrás de você.','275% do poder mágico · leque de 5 SQMs','p-sopro'),
 f:S('Voo da fênix',50,20,'Uma fênix se ergue, atravessa tudo em linha reta e deixa o chão queimando por 3 s.','320% de dano · faixa de 3 por 7 SQMs · 35% a cada 0,7 s no chão','p-fenix')},
 clerig:{
 q:S('Lança de luz',14,4,'Dispara uma lança sagrada. Ao acertar, parte da luz volta e cura a Clériga.','185% do poder mágico · cura 4% da vida · até 7 SQMs','ray'),
 e:S('Prece de cura',26,9,'Ergue o cajado e cura a Clériga e os aliados da party por perto.','Cura 18% da vida máxima · até 4 SQMs','prayer'),
 r:S('Solo sagrado',38,14,'Abre uma rosácea de luz no chão por 5 s. Quem é da party se cura dentro dela e os inimigos queimam.','Cura 3% da vida por segundo · 45% de dano por segundo · raio de 2 SQMs','rose'),
 f:S('Milagre da aurora',50,28,'Abre as asas da aurora. Cura a party, protege todos e fere os inimigos ao redor.','Cura 35% da vida até 7 SQMs · −66% de dano por 4 s · 220% de dano em 2 SQMs','dawn')},
 viking:{
 q:S('Runa do Trovão',20,8,'Consome 5% da vida máxima e eletrifica o machado por 30 s. Renovar não acumula o efeito.','+30% de dano nos ataques básicos','line'),
 e:S('Frenesi',25,14,'Acelera os ataques básicos por 6 segundos.','+45% de velocidade de ataque','dash'),
 r:S('Machado arremessado',35,10,'Arremessa o machado em linha reta e o recupera.','240% de dano · até 5 SQMs','hammer'),
 f:S('Fúria do Berserker',0,50,'Passiva ao cair para 50% de vida ou menos. Dura 30 s e provoca sangramento nos ataques básicos.','+35% de velocidade de ataque · 12% de roubo de vida','cry')}
};
const custom=id=>['glad','cent','arch','dwarf','sam','clerig','mage','pyro'].includes(id),mago=id=>id==='mage'||id==='pyro',point=o=>center(o.gx,o.gy),D=tileDistance;
const unit=(a,b)=>dir8(b.gx-a.gx,b.gy-a.gy);
function clear(a,b){
 const dx=b.gx-a.gx,dy=b.gy-a.gy,n=D(a,b);
 for(let i=1;i<=n;i++)if(!walkable(a.gx+Math.round(dx*i/n),a.gy+Math.round(dy*i/n)))return false;
 return true
}
function front(a,d,b){return D(a,b)===1&&(b.gx-a.gx)*d.dx+(b.gy-a.gy)*d.dy>0}
const radius=(o,v,r)=>Math.hypot(o.gx-v.gx,o.gy-v.gy)<=r+.001;
const valid=m=>m&&!m.dead&&!m.passive&&!m.returning&&(!m.cfg.front||Frontier.locate(p)?.id===m.cfg.zone);
const palette={glad:'gold',cent:'ice',dwarf:'earth',arch:'leaf',sam:'ice',viking:'earth',clerig:'gold'};
function tune(){
 for(const c of classes){
  if(!book[c.id])continue;
  if(custom(c.id)){for(const k of ['q','e','r','f'])c[k]=book[c.id][k].name}
  if(c.id==='glad')c.desc='Guerreiro de espada e escudo. Provoca os monstros e protege a linha de frente.';
  c.range=rangeSQM(c)*32;
 }
 for(const [id,c] of Object.entries(MOB_TYPES)){
  if(c.passive)continue;
  const reach=id.startsWith('w_satyr')?7:({'w_witch':6,'w_watcher':6,'w_eye':6,'w_medusa':6,'w_skull':5,'w_drake':5,'w_dragon':5,'w_imp':5,'w_demon':5,fly:5})[id]||1;
  c.range=reach;
  // Os seis chefes e seus Ecos usam as três habilidades de FRONTIERS.
  if(c.boss)continue;
  if(c.front&&reach>1){
   const arrow=id.startsWith('w_satyr'),fire=c.kind==='fire',toxic=c.kind==='poison';
   c.skills=[{name:(arrow?'Flecha':fire?'Brasa':toxic?'Veneno':'Orbe arcano')+' · '+reach+' SQMs',type:'bolt'},{name:arrow?'Salva tripla':fire?'Meteoro':toxic?'Nuvem tóxica':'Fenda astral',type:'rain'}]
  }
  if(/^w_satyr[123]$/.test(id))c.skills[0].name=({w_satyr1:'Faísca verde',w_satyr2:'Raio violeta',w_satyr3:'Melodia encantada'})[id]+' · 7 SQMs';
  if(id==='w_eye')c.skills=[{name:'Raio ocular · 6 SQMs',type:'bolt'},{name:'Pulso ocular',type:'rain'}];
  if(c.front&&reach===1&&RPBestiary.moves[id])c.skills=RPBestiary.moves[id].map(name=>({name,type:'contact'}));
  else if(c.front&&reach===1)c.skills=[{name:id==='w_harpy'?'Garras cortantes':'Corte frontal',type:'arc'}];
 }
}
tune();
let events=[],effects=[];
function later(delay,fn){events.push({owner:p,t:worldTime+delay,fn})}
function fx(key,o,life=.4,opt={}){
 if(effects.length>=150)effects.shift();
 effects.push({key,x:o.x,y:o.y,start:worldTime+(opt.delay||0),life,...opt})
}
function hit(v,n,stun=0){
 if(!valid(v))return;
 damageMob(v,n);
 if(stun&&!v.dead){v.stun=Math.max(v.stun||0,worldTime+stun);v.bite=v.wind=null;v.pendingHit=0}
 fx('spark',v,.27,{tone:palette[p.id]})
}
function area(o,test,mult,stun=0,seen=null){
 const n=baseDamage()*mult;
 for(const v of monsters)if(!v.dead&&!v.passive&&test(v)&&!seen?.has(v)&&valid(v)&&clear(o,v)){
  seen?.add(v);hit(v,n,stun)
 }
}
function guard(sec){p.guard=Math.max(p.guard||0,worldTime+sec)}
function shout(o){
 if(p.id!=='glad'){fx('roar',o,.72,{tone:'gold'});fx('ring',o,.55,{tone:'gold',size:130})}
 guard(3);let count=0;
 for(const m of monsters){
  if(D(o,m)>5||!valid(m)||!clear(o,m)||window.RPWorld?.mirror(m))continue;
  m.aggro=true;m.nextPath=0;m.route=[];m.tauntUntil=worldTime+5;m.taunter=p;
  m.wind=m.bite=null;m.pendingHit=0;m.actionEnd=worldTime;
  fx('alert',m,.84,{follow:m,delay:p.id==='glad'?.37:0});count++
 }
 float(p.x,p.y-55,'Provocação · '+count,'#ffd57a')
}

 // Grid-space cone, eight possible headings. Each wave tests the same SQMs as the fissures.
 const fissures=[];
 function insideFan(o,d,v,reach){
  const x=v.gx-o.gx,y=v.gy-o.gy,depth=x*d.dx+y*d.dy;
  return depth>0 && Math.max(Math.abs(x),Math.abs(y))<=reach && Math.abs(x*d.dy-y*d.dx)<=depth
 }
 function earthSight(o,v){
  const n=D(o,v),dx=v.gx-o.gx,dy=v.gy-o.gy;
  for(let i=1;i<=n;i++){
   const x=o.gx+Math.sign(dx)*Math.round(Math.abs(dx)*i/n);
   const y=o.gy+Math.sign(dy)*Math.round(Math.abs(dy)*i/n);
   if(!walkable(x,y))return false
  }
  return true
 }
 function cleave(h){
  const o=point(p),d=h.dir||unit(o,h.m);
  if(!front(o,d,h.m))return;
  hit(h.m,h.damage);
  samVFX('spark',{x:h.m.x,y:h.m.y-16},d,.22,{scale:.54});
  for(const v of monsters)if(v!==h.m&&valid(v)&&front(o,d,v)&&clear(o,v))hit(v,h.damage*.60)
 }
 function earthFloor(c){
  for(const a of fissures){
   const t=worldTime-a.born;
   if(t<0||t>=a.life)continue;
   const index=t<.17?Math.floor(7*t/.17):t<.57?7+Math.floor(5*(t-.17)/.40):12;
   samFrame(c,'rift',index,a.x,a.y,a,{sx:a.len/96,sy:a.big?.88:.82,alpha:Math.min(a.big?.72:1,(a.life-t)/.82)})
  }
 }
 function branch(o,e,big){
  const dx=e.x-o.x,dy=e.y-o.y,r=Math.hypot(dx,dy);
  if(r<10)return;
  fissures.push({x:o.x+dx/r*9,y:o.y+dy/r*9,dx,dy,len:r-4,big,born:worldTime,life:big?3.25:1.85})
 }
 function crack(o,d,n,big){
  const r=big?4:3,edge=[],cell=[];
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
   if(Math.max(Math.abs(i),Math.abs(j))!==n)continue;
   const u=center(o.gx+i,o.gy+j);
   if(!insideFan(o,d,u,r)||!earthSight(o,u))continue;
   const cross=i*d.dy-j*d.dx,dot=i*d.dx+j*d.dy;
   if(cross===0||big&&Math.abs(cross)===dot){
    const prev=center(o.gx+Math.round(i*(n-1)/n),o.gy+Math.round(j*(n-1)/n));
    const src=n===1?o:{x:prev.x-(u.x-prev.x)*.34,y:prev.y-(u.y-prev.y)*.34};
    branch(src,u,big);
    if(cross===0||big&&n>=3)edge.push(u)
   }
   cell.push(u)
  }
  for(const e of edge){
   if(big){
    // Stagger the ridges along the centre and the two outer edges.
    const i=e.gx-o.gx,j=e.gy-o.gy,dot=i*d.dx+j*d.dy,cross=Math.abs(i*d.dy-j*d.dx);
    if(cross===0||n>=3&&cross===dot)
     RPOlympFX.emit('earth-spike',e.x,e.y+3,cross===0?.68:.49,{duration:.93,floor:true});
    continue
   }
   samVFX('rocks',e,{dx:1,dy:0},big?.51:.37,{start:1,end:15,scale:big?.77:.56,mirror:false});
   if(n===r)samVFX('dust',e,{dx:1,dy:0},.47,{scale:big?.71:.49})
  }
  return cell
 }
 function shake(big){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)samShake={born:worldTime,life:big?.27:.14,amp:big?2.8:1.1}
 }
 function splitEarth(o,d,big,visual=false){
  const contact=big?.336:.208,r=big?4:3,step=big?.096:.073;
  if(!visual){
   p.samLock=worldTime+contact+.055;
   p.nextAtk=Math.max(p.nextAtk,worldTime+(big?.74:.49));
   p.pendingHit=null
  }
  const seen=new Set();
  const sign=d.dx||1,base={dx:sign,dy:0};
  const land=samOffset(o,d,28);
  if(big){
   RPOlympFX.emit('weapon-charge-glint',o.x-10*sign,o.y-51,.82,{duration:.225,delay:.092})
  }else{
   const tip={x:land.x-sign*23,y:land.y-16};
   later(.004,()=>samVFX('heavy',tip,base,(contact-.004)*8/3,{start:0,end:8,mirror:sign<0,scale:1.02}))
  }
  for(let n=1;n<=r;n++)later(contact+(n-1)*step,()=>{
   if(n===1){
    if(big)RPOlympFX.emit('ground-slam',land.x,land.y,.9,{duration:.88});
    else samVFX('burst',land,{dx:1,dy:0},.46,{end:14,scale:.62});
    if(!visual)shake(big)
   }
   const wave=crack(o,d,n,big);
   if(visual)return;
   for(const v of monsters){
    if(!valid(v)||seen.has(v)||!wave.some(a=>same(a,v)))continue;
    seen.add(v);
    hit(v,baseDamage()*(big?3.1:1.9),big?2:1.1);
    if(!v.dead){
     v.actionEnd=worldTime;
     v.route=[];v.nextPath=v.stun;
     float(v.x,v.y-((v.cfg.bar||41)+10),big?'Atordoado · 2 s':'Atordoado','#ffe18c')
    }
   }
  })
 }
 function bastion(o,d){
  dash(p,d.dx,d.dy,2);const end=point(p);RPBestiary.dash(p,o,end);
  guard(2);p.samLock=worldTime+.23;p.pendingHit=null;
  samVFX('dust',o,{dx:d.dx||1,dy:0},.45,{scale:.73,mirror:d.dx<0});
  later(.2,()=>{
   samVFX('burst',end,{dx:1,dy:0},.53,{scale:.82,end:15});
   area(end,m=>D(end,m)===1,1.35);
   let num=0;
   for(const v of monsters){
    if(!valid(v)||D(end,v)>2||!clear(end,v)||window.RPWorld?.mirror(v))continue;
    v.aggro=true;v.taunter=p;v.tauntUntil=worldTime+3;v.nextPath=0;
    v.wind=v.bite=null;v.pendingHit=0;v.actionEnd=worldTime;v.route=[];
    fx('alert',v,.70,{follow:v,tone:'gold'});num++
   }
   if(num)float(p.x,p.y-53,'Provocação · '+num,'#ffcf74')
  })
 }

function cast(k){
 const id=p.id,s=book[id]?.[k];if(!s||p.dead||paused||p.samDash||worldTime<(p.samLock||0)||worldTime<(p.cd[k]||0))return false;
 if(p.mp<s.cost){notify('Mana insuficiente');return false}
 const need=id==='dwarf'&&k==='q'?3:id==='arch'&&k!=='e'?k==='r'?6:7:id==='sam'?3:id==='clerig'&&k==='q'||mago(id)&&k!=='e'&&!(id==='pyro'&&k==='r')?7:0;
 const sight=id==='dwarf'&&(k==='q'||k==='f')?earthSight:clear;
 const aimRange=id==="dwarf"&&k==="f"?4:id==="pyro"&&k==="r"?5:mago(id)?7:need||1;
 let m=valid(target)?target:null;
 if(!m||D(p,m)>aimRange||!sight(p,m))m=monsters.filter(v=>D(p,v)<=aimRange&&valid(v)&&sight(p,v)).sort((a,b)=>D(a,p)-D(b,p))[0]||m;
 if(need&&(!m||D(p,m)>need||!sight(p,m))){notify('Escolha um alvo visível em até '+need+' SQMs');return false}
 if(k==='q'&&!need&&(!m||D(p,m)>1||!sight(p,m))){notify('Aproxime-se a 1 SQM');return false}
 const o=point(p),d=m?unit(p,m):samDirection(false),at=m?point(m):o,tone=palette[id],theta=Math.atan2(d.dy,d.dx);
 p.mp-=s.cost;p.cd[k]=worldTime+s.cd;
 if(m&&(id!=='clerig'||k==='q')){face(p,m.x-p.x,m.y-p.y);if(need)target=m}
 if(id==='clerig'){RPClerig.cast(k,m);log(s.name+' utilizada.','good');return true}
 if(mago(id)){const v=m&&D(p,m)<=aimRange?unit(p,m):null;RPMagos.cast(k,m,v&&(v.dx||v.dy)?v:p.facing&&(p.facing.dx||p.facing.dy)?p.facing:{dx:p.flip?-1:1,dy:0});log(s.name+' utilizada.','good');return true}
 if(k!=='e'||id==='dwarf')action(p,'attack',.46);
 RPFull.play(p,k);
 if(id==='dwarf'&&(k==='q'||k==='f'))splitEarth(o,d,k==='f');
 else if(id==='dwarf'&&k==='e')bastion(o,d);
 else if(s===taunt)shout(o);
 else if(id==='sam'){
  fx('seal',at,.91,{tone,size:100});
  for(let j=0;j<5;j++){
   const a=theta+j*2.4;
   fx('cut',at,.31,{tone,theta:a,size:111,delay:j*.15});
   later(.13+j*.15,()=>area(at,v=>radius(at,v,1.5),.75))
  }
 }else if(id==='arch'){
  if(k==='e'){
   dash(p,-d.dx,-d.dy,2);guard(1.2);fx('wind',o,.38,{tone,theta:theta+Math.PI})
  }else if(k==='f'){
   fx('seal',at,1.3,{tone,size:136});
   for(let j=0;j<3;j++){
    for(let n=0;n<9;n++){
     const a=n*2.4+j,r=20*Math.sqrt(n);
     const x=at.x+r*Math.cos(a),y=at.y+r*Math.sin(a);
     fx('arrow',{x:x-30,y:y-112},.33,{to:{x,y},delay:.08+j*.36+n*.009,tone})
    }
    later(.45+j*.36,()=>area(at,v=>radius(at,v,2),1.2))
   }
  }else{
   const ang=Math.atan2(at.y-o.y,at.x-o.x),fan=k==='r',r=fan?6:7;
   for(let j=fan?-2:0;j<=(fan?2:0);j++){
    const a=ang+j*.26,dx=Math.cos(a),dy=Math.sin(a),len=r/Math.max(Math.abs(dx),Math.abs(dy));
    let l=0;for(let n=.25;n<=len+.01;n+=.25){if(!walkable(o.gx+Math.round(dx*n),o.gy+Math.round(dy*n)))break;l=n}
    fx('arrow',o,l*.058,{to:{x:o.x+dx*l*32,y:o.y+dy*l*32},tone})
   }
   const seen=new Set();
   for(let j=1;j<=r;j++)later(j*.058/Math.max(Math.abs(Math.cos(ang)),Math.abs(Math.sin(ang))),()=>area(o,v=>{
    const x=v.gx-o.gx,y=v.gy-o.gy,along=x*Math.cos(ang)+y*Math.sin(ang),side=Math.abs(x*Math.sin(ang)-y*Math.cos(ang));
    return D(o,v)===j&&along>0&&side<=(fan?along*.58+.2:.55)
   },fan?1.75:1.95,0,seen))
  }
 }else if(k==='q'){
  if(id==='cent')fx('cut',o,.4,{tone,theta,size:90});
  later(.18,()=>area(o,v=>front(o,d,v),id==='cent'?1.65:1.95,id==='cent'?1.3:0))
 }else if(id==='glad'&&k==='r'){
  dash(p,d.dx,d.dy,3);const end=point(p);if(D(o,end))p.fullRush={dx:o.x-end.x,dy:o.y-end.y};
  later(.2,()=>area(end,v=>front(end,d,v),1.45,1.2))
 }else if(k==='r'){
  guard(id==='cent'?5:4);fx('shield',o,.76,{tone,follow:p});
  if(id==='dwarf'){samVFX('rocks',o,{dx:1,dy:0},.63,{scale:.94});const heal=Math.min(p.maxhp-p.hp,Math.round(p.maxhp*.12));p.hp+=heal;float(p.x,p.y-45,'+'+heal,'#86f6a3')}
 }else if(id==='glad'){
  for(let j=0;j<3;j++)later(j*.33,()=>{fx('spin',p,.36,{tone:'ice',follow:p,size:138});later(.14,()=>area(point(p),v=>radius(p,v,2),1.15))})
 }else if(id==='cent'){
  guard(3);const line=samCells(o,d,4,1);
  for(const u of line.spine)fx('smash',u,.35,{tone,theta,delay:.08*D(o,u)});
  later(.35,()=>area(o,v=>line.cells.some(a=>a.gx===v.gx&&a.gy===v.gy),3.2))
 }
 log(s.name+' utilizada.','good');return true
}
const previous=skill;
skill=function(k){if(p&&custom(p.id)&&(p.id!=='sam'||k==='f')&&book[p.id][k])return cast(k);return previous(k)};
function bait(m){return m.taunter===p&&worldTime<m.tauntUntil}
// Casa livre encostada no jogador. Com o box cheio, os outros esperam na segunda fila.
let lotado=false,lotadoEm=-1;
function cercado(){
 if(lotadoEm!==worldTime){lotadoEm=worldTime;lotado=true;for(let dx=-1;dx<=1&&lotado;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&walkable(p.gx+dx,p.gy+dy)&&!occupied(p.gx+dx,p.gy+dy,p)){lotado=false;break}}
 return lotado
}
// Movimento no estilo Tibia: persegue, cerca, mantém distância ou foge. Anda mesmo com o golpe em curso.
function mover(m,d,reach){
 if(m.step||m.cfg.boss&&m.wind||m.puxadoAte>worldTime)return;
 const passo=(gx,gy,dx,dy)=>canStep(m,gx,gy,dx,dy),ir=v=>!!v&&startStep(m,v[0],v[1],m.cfg.speed),ve=a=>clear(a,p);
 if(!bait(m)&&m.hp<m.maxhp*(Tatica.FOGE[m.id]||0)){if(d<7)ir(Tatica.recuar({m,alvo:p,passo,casa:m.home}));return}
 if(d>reach||!clear(m,p)){
  if(d===2&&reach===1&&cercado())return;
  if(worldTime>=(m.nextPath||0)){m.route=pathfind(m,p,clear(m,p)?reach:1,true);m.nextPath=worldTime+(m.route.length?.3:.9)}
  if(m.route?.length){if(m.id==='kob'&&d===2&&!(m.fullDash>worldTime))m.fullDash=worldTime+.32;follow(m,m.route,m.cfg.speed)}
  return
 }
 m.route=[];
 if(d<reach){ir(Tatica.recuar({m,alvo:p,passo,casa:m.home,ve}));return}
 if(m.bite||worldTime<(m.danca||0))return;
 if(m.danca)ir(Tatica.rodear({m,alvo:p,passo,casa:m.home,sorte:Math.random()}));
 m.danca=worldTime+2.2+Math.random()*3
}
function npc(m,dt){
 const d=D(m,p),r=m.cfg.range,melee=r===1;
 if(m.stun>worldTime||m.dead||p.dead||m.passive){m.bite=null;return}
 const reach=bait(m)?1:Math.min(r,Tatica.MANTEM[m.id]||1);
 if(m.bite){
  const b=m.bite;
  if(worldTime<b.end){mover(m,d,reach);return}
  m.bite=null;RPBestiary.finish(m);if(m.id==='kob'&&m.fullAttack)m.fullAttack.committed=true;
  if(b.melee){
   // Vale quem está encostado na hora do golpe. Correr com o monstro colado não evita o dano.
   const v=d<=1?unit(m,p):b.d;fx('spark',{x:m.x+v.dx*28,y:m.y+v.dy*28},.17,{tone:b.tone});
   if(d<=1&&clear(m,p)){
    damagePlayer(m.cfg.dmg,m);fx('spark',p,.22,{tone:b.tone})
   }
  }else{
   // O tiro comum segue o alvo. Só a área marcada no chão dá para evitar.
   if(!b.big)b.at=point(p);
   if((m.id==='w_eye'||m.id==='w_watcher'))fx('impact',b.at,.22,{spriteId:m.id,big:b.big,tone:b.tone});else if(m.id==='w_satyr1'||m.id==='w_satyr2')fx('impact',b.at,.32,{spriteId:m.id,big:b.big,tone:b.tone});else fx(b.archer?'spark':'impact',b.at,.46,{tone:b.tone,fire:b.fire,size:b.big?89:47});
   if(b.big&&b.fire){
    for(let j=-1;j<=1;j++)fx('pillar',{x:b.at.x+24*j,y:b.at.y-11},.5,{delay:.05*Math.abs(j),tone:b.tone})
   }
   if(b.big?radius(b.at,p,1.45)&&clear(b.o,p):d<=r+3&&clear(m,p))damagePlayer(m.cfg.dmg*(b.big?1.32:1),m)
  }
  return
 }
 if(!m.aggro&&d<=(m.cfg.boss?7:Tatica.visao(m.cfg))&&clear(m,p))m.aggro=true;
 if(!m.aggro||RPBestiary.awaken(m))return;
 mover(m,d,reach);
 if(worldTime<m.nextAtk||worldTime<m.actionEnd&&m.action!=='hurt'||D(m,p)>r||!clear(m,p))return;
 face(m,p.x-m.x,p.y-m.y);
 const o=point(m),at=point(p),dir=unit(o,at),theta=Math.atan2(dir.dy,dir.dx);
 const seq=m.seq||0; m.seq=seq+1;const native=RPBestiary.start(m,seq,d);
 const fire=m.cfg.kind==='fire'||m.id==='fly',archer=m.id.startsWith('w_satyr');
 const tone=melee?(m.id==='w_harpy'?'ice':m.cfg.kind==='blunt'?'earth':'red'):archer?'leaf':fire?'earth':m.cfg.kind==='poison'?'venom':'arcane';
 const big=!melee&&seq%3===2,wind=native?native.contact:m.id==='kob'?RPFull.monster(m,seq):melee?(m.id==='w_harpy'?.24:m.cfg.boss?.44:.31):big?.51:.27;
 const travel=melee?0:big&&!archer?.52:Math.hypot(m.x-at.x,m.y-at.y)/(archer?390:290),dur=wind+travel;
 action(m,RAW[m.id]?.anims?.attack2&&seq%2?'attack2':'attack',native?native.dur:m.id==='kob'?m.fullAttack.dur:Math.max(.5,wind+.22));
 m.bite={end:worldTime+dur,o,d:dir,at,melee,tone,big,fire,archer};window.RPSom?.combat?.enemy(m,wind,native?.k);m.nextAtk=worldTime+Math.max(dur+.49,m.cfg.boss?1.37:1.72);
 if(melee){
  if(!native&&m.id!=='kob')fx('cut',m,wind*1.65,{tone,theta,size:92,mirror:seq%2,source:m,delay:wind*.32});
 }else{
  fx('charge',o,wind,{tone,source:m,fire});
  if(big)fx('seal',at,dur,{tone,source:m,size:88});
  if(big&&!archer&&!['w_eye','w_watcher'].includes(m.id)){
   if(fire)fx('meteor',{x:at.x-98,y:at.y-159},travel,{source:m,tone,fire,to:at,delay:wind});
   else if(tone==='venom')for(let j=-1;j<=1;j++)fx('orb',{x:o.x+j*15,y:o.y},travel,{source:m,tone,to:{x:at.x+j*18,y:at.y},delay:wind});
   else fx('rift',at,travel,{tone,source:m,delay:wind});
  }else fx(archer?'arrow':'orb',o,travel,{source:m,tone,fire,to:big?at:p,delay:wind,big});
  if(archer&&big)for(const side of [-1,1])fx('arrow',o,travel,{tone,to:{x:at.x+dir.dy*side*28,y:at.y-dir.dx*side*28},source:m,delay:wind})
 }
}
const sheets={};
for(const [key,n] of Object.entries({a_orb:4,a_hit:7,f_orb:4,f_blast:8,f_flame:6,f_mark:4,f_smoke:6,f_meteor:4,f_pillar:6,a_rift:6})){
 const im=new Image();im.src=compactEffects[key];sheets[key]={im,n}
}
const colors={gold:['#902d1d','#ec7028','#ffd562','#fff9cd'],ice:['#234794','#2fabea','#99efff','#effeff'],earth:['#852324','#dc4a1a','#ffb13a','#ffe8ba'],red:['#75152b','#e03c41','#ff9268','#fff2c0'],arcane:['#462279','#8955dd','#c698ff','#fff3ff'],leaf:['#1e6254','#4ec486','#c1ec84','#faffd8'],venom:['#3a6b19','#84cc22','#d5fa52','#faffbc']};
const atlas=new Map();
function frame(kind,tone,i){
 const id=kind+tone+i;if(atlas.has(id))return atlas.get(id);
 const el=document.createElement('canvas');el.width=el.height=80;
 const g=el.getContext('2d'),pal=colors[tone]||colors.gold,t=i/11,pi=Math.PI,cos=Math.cos,sin=Math.sin;
 function dot(x,y,k,w=1){g.fillStyle=pal[k];g.fillRect(Math.round(40+x-w*.5),Math.round(40+y-w*.5),w,w)}
 function line(x,y,u,v,k,w=1){const n=Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)));for(let j=0;j<=n;j++)dot(x+(u-x)*j/n,y+(v-y)*j/n,k,w)}
 function ray(a,r,l,k,w=1,z=1){line(cos(a)*r,sin(a)*r*z,cos(a)*(r+l),sin(a)*(r+l)*z,k,w)}
 function star(x,y,s){line(x-s,y,x+s,y,2);line(x,y-s*1.5,x,y+s*1.5,2);dot(x,y,3,3)}
 const fade=Math.sin(pi*t);
 if(kind==='cut'||kind==='spin'){
  const spin=kind==='spin',s=spin?2:1;
  for(let j=0;j<s;j++)for(let q=0;q<=104;q++){
   const u=q/104,a=(spin?t*6.28+j*pi:-1.45+t*4.75)-(1-u)*2.54;
   if(!spin&&Math.abs(a)>1.4)continue;
   const w=Math.floor((spin?5:7)*fade*sin(u*2.99)),r=30+4*u;
   for(let b=-w;b<=1;b++)dot(cos(a)*(r+b),sin(a)*(r+b)*(spin?.64:1),b===1?0:b===0?3:b>=-2?2:b<-w*.7?0:1);
   if(u>.27&&u<.94)dot(cos(a)*(r-w-3),sin(a)*(r-w-3)*(spin?.64:1),1);
  }
  if(t>.32&&t<.79)star(29,0,Math.round(fade*4))
 }else if(kind==='roar'){
  for(let j=0;j<3;j++){
   const u=(i-2*j)/8;if(u<0||u>=1)continue;
   for(let a=-1.02;a<1.04;a+=.025)for(const side of [-1,1]){
    const r=8+29*(1-(1-u)**2),x=r*cos(a)*side,y=r*sin(a)*.82,b=Math.max(1,Math.ceil((1-u)*4*(1-Math.abs(a))));
    dot(x,y,0,b+2);dot(x+side,y,1,b);dot(x+2*side,y,3)
   }
  }
  for(let n=0;n<16;n++){const a=n*2.4;if(Math.abs(cos(a))>.37)ray(a,10+t*23,5*(1-t),2)}
 }else if(kind==='shield'){
  for(let y=-29;y<29;y++){const r=19-Math.max(0,y-3)*.69;
   for(const s of [-1,1]){dot(s*r,y,0,4);dot(s*r,y,2,2);dot(s*(r-3),y,1)}
  }
  line(-19,-28,19,-28,3,2);line(0,-23,0,18,2,2);line(-13,-8,13,-8,2,2);star(0,-8,6)
 }else if(kind==='ring'||kind==='seal'||kind==='quake'){
  const r=kind==='seal'?35:8+28*Math.sqrt(t);
  for(let j=0;j<165;j++){
   const a=j*pi/82;if(j%22<3)continue;
   const x=r*cos(a),y=r*sin(a)*.74;
   dot(x,y,0,3);dot(x,y,2,1);if(j%22===5)star(x,y,2)
  }
  if(kind==='quake')for(let j=0;j<9;j++){const a=j*2.4;ray(a,2,r-4,0,3,.74);ray(a,4,r-6,1,1,.74);ray(a+.15,r*.46,7,2,1,.74)}
 }else if(kind==='alert'){
  line(0,-19,0,3,0,10);line(0,-18,0,3,2,6);line(-1,-17,-1,-2,3,2);dot(0,13,0,10);dot(0,13,3,6)
 }else if(kind==='arrow'){
  line(-32,0,23,0,0,4);line(-32,0,26,0,2,2);
  for(const d of [-1,1]){line(30,0,16,8*d,3,3);line(22,0,15,5*d,2,3);line(-18,0,-30,6*d,1,4)}
 }else if(kind==='wind'){
  for(let y=-23;y<25;y+=6){const x=57*t-30+sin(y*3)*6;line(x,y,x-17*fade,y,2,2);dot(x,y,3,2)}
 }else{
  for(let j=0;j<14;j++){
   const a=j*2.4,r=3+t*(21+j%5*3);
   ray(a,r,8*fade,1,3);ray(a,r,6*fade,3);if(j%4===0)star(cos(a)*r,sin(a)*r,2)
  }
  if(i<6)star(0,0,17-i*2)
 }
 atlas.set(id,el);return el
}
function draw(c){
 c.save();c.imageSmoothingEnabled=false;
 for(const e of effects){
  const t=(worldTime-e.start)/e.life;if(t<0||t>=1)continue;
  let x=e.follow?.x??e.x,y=e.follow?.y??e.y,ang=e.theta||0;
  if(e.to){ang=Math.atan2(e.to.y-y,e.to.x-x);x+=(e.to.x-x)*t;y+=(e.to.y-y)*t}
  if(!inView(x-160,y-160,320,320))continue;
  if(RPBestiary.projectile(c,e,x,y,ang,t))continue;const key=e.key,tone=e.tone||'gold',n=Math.floor(t*12),size=e.size||({arrow:32,roar:118,shield:54,alert:26,spark:29,smash:73,wind:63}[key]||74);
  const ground=['ring','quake','seal'].includes(key);
  c.save();c.translate(Math.round(x),Math.round(y-(ground?0:key==='roar'?29:key==='alert'?(e.follow.cfg.bar||40)+16:17)));
  c.globalAlpha=Math.min(1,(1-t)*4);
  if(key==='rift'||key==='meteor'||key==='pillar'){
   const {im,n}=sheets[{rift:'a_rift',meteor:'f_meteor',pillar:'f_pillar'}[key]];
   if(im.naturalWidth){
    const h=im.naturalHeight,w=key==='rift'?h:im.naturalWidth/n,count=Math.max(1,Math.floor(im.naturalWidth/w));
    const ix=Math.min(count-1,Math.floor(t*count)),scale=key==='meteor'?2:key==='pillar'?2:72/w;
    c.drawImage(im,ix*w,0,w,h,-w*scale/2,-h*scale/2,w*scale,h*scale)
   }
  }else if(key==='orb'||key==='charge'||key==='impact'){
   const impact=key==='impact',sheet=sheets[e.fire?(impact?'f_blast':'f_orb'):(impact?'a_hit':'a_orb')],im=sheet.im;
   if(tone==='venom')c.filter='hue-rotate(205deg)';
   const w=impact?size:key==='charge'?9+15*t:e.big?31:20;
   if(key==='orb')for(let i=1;i<5;i++){c.fillStyle=colors[tone][3-i%3];c.fillRect(Math.round(-Math.cos(ang)*i*5),Math.round(-Math.sin(ang)*i*5),6-i,6-i)}
   if(im.naturalWidth){const sw=im.naturalWidth/sheet.n,idx=Math.floor((impact?t:t*3%1)*sheet.n);c.drawImage(im,idx*sw,0,sw,im.naturalHeight,-w/2,-w/2,w,w)}
   else c.drawImage(frame('spark',tone,n),-w/2,-w/2,w,w)
  }else{
   if(!ground)c.rotate(ang);if(e.mirror)c.scale(1,-1);
   if(key==='smash')c.translate(20,0);
   c.drawImage(frame(key,tone,n),-size/2,-size/2,size,size)
  }
  c.restore()
 }
 c.restore()
}
const update0=update;
update=function(dt){update0(dt);tick()};
function tick(){
 for(let i=fissures.length-1;i>=0;i--)if(worldTime>=fissures[i].born+fissures[i].life)fissures.splice(i,1);
 const due=events.filter(e=>worldTime>=e.t);
 events=events.filter(e=>worldTime<e.t&&e.owner===p);
 for(const e of due)if(e.owner===p&&!p.dead)e.fn();
 effects=effects.filter(e=>worldTime<e.start+e.life&&(!e.source||(!e.source.dead&&e.source.bite&&!(e.source.stun>worldTime))))
};
function reset(){fissures.length=0;events=[];effects=[];for(const m of monsters){m.taunter=null;m.tauntUntil=0;m.bite=null}}
const choose=selectClass;selectClass=function(...args){reset();const v=choose(...args);tune();return v};
window.addEventListener('rp-hunt-travel',reset);
function basic(o,m){
 if(o.id!=='cent')return;
 const theta=Math.atan2(m.y-o.y,m.x-o.x);fx(o.id==='dwarf'?'smash':'cut',o,.33,{theta,tone:palette[o.id],size:76})
}
function remote(k,o){
 if(o.id==='clerig')return RPClerig.show(k,o);
 if(mago(o.id))return RPMagos.show(k,o);
 if(o.id==='dwarf'){
  const d=o.facing||{dx:o.flip?-1:1,dy:0};
  if(k==='q'||k==='f')return splitEarth(center(Math.floor(o.x/32),Math.floor(o.y/32)),d,k==='f',true);
  if(k==='r')return fx('shield',o,.74,{tone:'earth'});
  if(k==='e')return samVFX('burst',o,{dx:1,dy:0},.56,{scale:.82});return
 }if(o.id==='glad'||o.id==='dwarf'&&k==='a')return;
 const tone=palette[o.id],theta=o.flip?Math.PI:0;
 if(k==='e'&&['glad','cent'].includes(o.id))return fx('roar',o,.72,{tone});
 if(k==='f'&&o.id==='glad')for(let i=0;i<3;i++)fx('spin',o,.35,{tone,size:138,delay:i*.33});
 else if(o.id==='arch')fx(k==='f'?'seal':'arrow',o,.5,{tone,to:k==='f'?null:{x:o.x+Math.cos(theta)*160,y:o.y}});
 else fx(k==='f'?'quake':k==='r'?'shield':o.id==='dwarf'?'smash':'cut',o,.52,{tone,theta})
}
return {cleave,insideFan,earthFloor,tick,cast,custom,book,draw,front,npc,bait,basic,tune,clear,reset,remote,fx}
})();
