// Prova dos efeitos dentro do jogo, com o relógio parado e andando quadro a quadro (rode o build antes; usa um banco local descartável).
//   node ferramentas/prova-golpes.cjs saida.png classe <id> [teclas, ex.: aqerf]          uma linha por tecla, nos instantes de TEMPOS
//   node ferramentas/prova-golpes.cjs saida.png golpe <monstro[:seq]> ...                 golpe comum (seq 2: o golpe forte marcado no chão)
//   node ferramentas/prova-golpes.cjs saida.png chefe <chefe|eco-chefe> [0,1,2]           as habilidades do chefe
// Variáveis: Z zoom (1) · CHAO escuro|claro|verde|pedra · N quadros por linha (8) · DIST casas até o alvo · LADO -1 vira para a esquerda · DIR dx,dy (só classe) · LUZ=1 fundo claro em cima
'use strict'
const {iniciar}=require('../servidor/teste/jogo.cjs'),[,,out,modo,...args]=process.argv,E=process.env
const op={modo,args,Z:+(E.Z||1),chao:E.CHAO||'escuro',N:+(E.N||8),dist:+(E.DIST||0),lado:+(E.LADO||1),dir:E.DIR?E.DIR.split(',').map(Number):null,W:+(E.W||0),H:+(E.H||0)}
;(async()=>{const j=await iniciar({tela:{width:1280,height:720}}),pg=j.pagina
 try{// Samurai e Centurião não aparecem na escolha: entram por selectClass.
  const cl=modo==='classe'?args[0]:'glad',fora=['sam','cent'].includes(cl);await j.entrar(pg,fora?'glad':cl,'Prova');await pg.waitForTimeout(900);if(fora){await pg.evaluate(async c=>{await Sprites.load(c).catch(()=>0);RPWorld.live=()=>false;selectClass(classes.findIndex(x=>x.id===c),false)},cl);await pg.waitForTimeout(400)}
  await pg.evaluate(async()=>{window.requestAnimationFrame=()=>0;damagePlayer=()=>{}});await pg.evaluate(()=>Frontier.go(6));await pg.waitForTimeout(500)
  await pg.evaluate(async({modo,args})=>{const ids=modo==='classe'?['w_skeleton','w_orc']:args.filter(a=>!/^[\d,]+$/.test(a)).map(a=>a.replace(/^eco-/,'').split(':')[0]);for(const id of ids)await Sprites.load(id).catch(()=>0)},op)
  const roda=desenha=>pg.evaluate(({op,desenha})=>{
   const {Z,N,modo,args}=op,CH={escuro:['#201c2c','#3a3547'],verde:['#2c3f38','#4f6b3f'],claro:['#c9b7b9','#b9ab8a'],pedra:['#33343f','#55565f']}[op.chao],info=[],T0=p.gx,base=[30,Math.floor(p.gy/64)*64+24]
   const bicho=(id,gx,gy,x={})=>{const h=center(gx,gy),z=Frontier.locate(p);return {uid:9e5+Math.random()*1e4,id,cfg:{...MOB_TYPES[id],zone:z.id},...h,home:h,hp:9e7,maxhp:9e7,flip:false,phase:0,dead:false,moving:false,nextAtk:0,actionEnd:0,nextPath:1e9,patrolAt:1e9,route:[],aggro:true,index:0,group:0,step:null,seq:0,nextSkill:1e9,puxadoAte:1e9,...x}}
   const limpa=()=>{RPCombat.reset();RPClassFX.clear();RPArte.limpa();monsters.length=0;shots=[];floaters=[];particles=[];clearSam();worldTime+=20;place(p,...base);Object.assign(p,{dead:false,immune:0,guard:0,action:null,actionEnd:0,fullMotion:null,fullAttack:null,pendingHit:null,samLock:0,nextAtk:0,hp:p.maxhp,mp:1e5,maxmp:1e5,vkRune:null,vkFrenzy:0,vkFury:0,marca:null});for(const k in p.cd)p.cd[k]=0;target=null;auto=false;path=[]}
   const cenas=[]
   if(modo==='classe')for(const k of args[1]||'aqerf')cenas.push({nome:args[0]+' '+k.toUpperCase(),W:op.W||300,H:op.H||190,cx:60,arma(){
     limpa();p.level=30;p.graus={};const [dx,dy]=op.dir||[op.lado,0],D=op.dist||({glad:1,cent:1,viking:1,dwarf:1,monk:1,sam:1}[p.id]||4)
     monsters.push(bicho('w_skeleton',p.gx+dx*D,p.gy+dy*D,{stun:1e9,flip:op.lado>0}),bicho('w_orc',p.gx+dx*(D+1)-dy,p.gy+dy*(D+1)+(dx?1:0),{stun:1e9,flip:op.lado>0}));target=monsters[0];face(p,dx,dy);p.facing={dx,dy}
     if(k==='a')attack();else if(k==='f'&&p.id==='viking'){p.hp=p.maxhp*.4;RPViking.startFury(false)}else skill(k)
     const dur={a:.75,q:1.5,e:1.8,r:2.4,f:3}[k];return Array.from({length:N},(_,i)=>.06+(dur-.06)*(i/(N-1))**1.25)},passo:dt=>{for(const m of monsters){m.stun=1e9;m.hp=m.maxhp;m.dead=false}update(dt)},atores:()=>[...monsters,p]})
   else{
    const lista=modo==='chefe'?(args[1]||'0,1,2').split(',').map(n=>[args[0],+n]):args.map(a=>[a.split(':')[0],+(a.split(':')[1]||0),1])
    for(const [idx,n,npc] of lista){const eco=idx.startsWith('eco-'),id=idx.replace(/^eco-/,'')
     cenas.push({nome:idx+(npc?(n?' forte':''):' · '+MOB_TYPES[id].skills[n]?.name),W:op.W||(npc?230:440),H:op.H||(npc?130:250),cx:0,m:null,arma(){
      limpa();const D=op.dist||(npc?MOB_TYPES[id].range>1?4:1:3),m=this.m=bicho(id,p.gx-op.lado*D,p.gy,{seq:n});if(eco)m.cfg.echo=true;m.cfg.range=Math.max(m.cfg.range,op.dist||0);monsters.push(m);face(p,-op.lado,0);RPBestiary.awaken(m);worldTime+=1.5
      let ini,fim;if(npc){RPCombat.npc(m,0);if(!m.bite){info.push(idx+' não atacou');return []}m.nextAtk=1e9;ini=worldTime;fim=m.bite.end}else{m.nextAtk=1e9;Frontier.castAt(m,p,MOB_TYPES[id].skills[n]);if(!m.wind){info.push(idx+' sem área');return []}ini=m.wind.from;fim=m.wind.end}
      const v=fim-ini;info.push(idx+':'+n+' dano em '+v.toFixed(2)+' s');return npc?[v*.35,v*.7,v-.03,v+.02,v+.09,v+.17,v+.29,v+.45].slice(0,N):Array.from({length:N},(_,i)=>i<3?v*[.35,.75,.98][i]:v+.04+(i-3)**1.35*.11)},
      passo(dt){worldTime+=dt;const m=this.m;if(!npc){if(m.wind&&worldTime>=m.wind.end)Frontier.think(m,dt);else if(m.wind)Frontier.anda(m)}else RPCombat.npc(m,dt);RPCombat.tick();RPArte.passo()},atores(){return [this.m,p]}})}
   }
   let g,cv;if(desenha){const LX=Math.max(...cenas.map(c=>c.W))*N,LY=cenas.reduce((s,c)=>s+c.H,0);cv=document.createElement('canvas');cv.width=LX*Z;cv.height=LY*Z;cv.id='prova';cv.style.cssText='position:absolute;left:0;top:0;z-index:99999';document.body.append(cv);document.body.style.cssText='overflow:visible;height:auto';document.documentElement.style.overflow='visible';g=cv.getContext('2d');g.imageSmoothingEnabled=false}
   let Y=0;for(const c of cenas){const T=c.arma(),t0=worldTime,cx=modo==='classe'?p.x+op.lado*c.cx*(op.dir?0:1):(c.m.x+p.x)/2,cy=p.y;camera.x=camera.drawX=cx-viewport.width/2;camera.y=camera.drawY=cy-viewport.height*.7
    T.forEach((t,k)=>{while(worldTime<t0+t-1e-6)c.passo(Math.min(1/60,t0+t-worldTime));if(!desenha){const n=document.createElement('canvas').getContext('2d');samGroundFX(n);samAirFX(n);return}
     const {W,H}=c;g.setTransform(Z,0,0,Z,k*W*Z,Y*Z);g.save();g.beginPath();g.rect(0,0,W-1,H-1);g.clip();g.fillStyle=CH[0];g.fillRect(0,0,W,H);const pe=H-46;g.fillStyle=CH[1];g.fillRect(0,pe-34,W,H);g.translate(Math.round(W/2-cx),Math.round(pe-cy))
     samGroundFX(g);for(const o of c.atores().sort((a,b)=>a.y-b.y))if(!o.dead)sprite(g,o,worldTime);samAirFX(g);for(const s of shots){g.save();g.translate(s.x,s.y);g.rotate(s.angle||0);if(['mage','pyro','clerig'].includes(p.id))RPClassFX.drawProjectile(g,s,p.id);else if(p.id==='arch')RPArte.arch.pinta(g);g.restore()}
     g.restore();g.fillStyle='#fff';g.font='7px monospace';g.fillText((k?'':c.nome+' ')+Math.round(t*1000)+'ms',3,8)});Y+=c.H}
   return info},{op,desenha})
  await roda(false);await pg.waitForFunction(()=>RPFolhas.estado().fila===0,null,{timeout:120000});await roda(false);await pg.waitForFunction(()=>RPFolhas.estado().fila===0,null,{timeout:120000})
  console.log((await roda(true)).join('\n'));console.log('folhas',JSON.stringify(await pg.evaluate(()=>{const e=RPFolhas.estado();return {n:e.prontas.length,mb:e.mb,worker:e.worker}})))
  await (await pg.$('#prova')).screenshot({path:out});if(j.erros.length)console.log('erros',JSON.stringify(j.erros).slice(0,900))
 }finally{await j.fechar()}process.exit(0)})().catch(e=>{console.log(String(e.stack||e).slice(0,1200));process.exit(1)})
