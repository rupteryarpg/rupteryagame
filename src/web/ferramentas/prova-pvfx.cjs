// Folha de prova dos efeitos dos monstros, desenhada pelo código do jogo num banco local descartável (rode o build antes).
// node ferramentas/prova-pvfx.cjs saida.png chao modo dist id[:seq] ...
//   chao: escuro | verde | claro | pedra   ·   modo: npc (golpe comum) ou skill:0, skill:1, skill:2 (habilidades de chefe)
//   dist: casas entre o monstro e o herói; 0 usa o alcance da ficha. seq 2 é o golpe forte, marcado no chão. DY=1 põe um acima do outro.
// Cada criatura sai em duas linhas (ataque para a direita e para a esquerda) e seis momentos: preparo, saída, voo, chegada, impacto e fim.
const {iniciar}=require('../servidor/teste/jogo.cjs'),[,,out,chao,modo,dist,...ids]=process.argv
const base=async fn=>{const j=await iniciar({tela:{width:1280,height:720}}),p=j.pagina
 try{await j.entrar(p,'glad','Teste');await p.waitForTimeout(800);await p.evaluate(async()=>{for(const id of Object.keys(RAW))await Sprites.load(id).catch(()=>0);window.requestAnimationFrame=()=>0});await p.waitForTimeout(200)
  await fn(p);if(j.erros.length)console.log('erros',JSON.stringify(j.erros).slice(0,500))}finally{await j.fechar()}}
base(async p0=>{await p0.evaluate(()=>{Frontier.go(6)});await p0.waitForTimeout(600)
 const txt=await p0.evaluate(({ids,chao,modo,dist,vertical})=>{const Z=2,W=206,H=112,N=6,out=[]
 const c=document.createElement('canvas');c.width=W*Z*N;c.height=H*Z*ids.length*2;c.id='prova';c.style.cssText='position:absolute;left:0;top:0;z-index:99999';document.body.append(c);document.body.style.cssText='overflow:visible;height:auto';document.documentElement.style.overflow='visible'
 const g=c.getContext('2d');g.imageSmoothingEnabled=false
 const F={escuro:['#2a1a1c','#331f20'],verde:['#4d6b3a','#557341'],claro:['#b9ab8a','#c2b593'],pedra:['#4a4b57','#535462']}[chao]
 const base0=[30,Math.floor(p.gy/64)*64+10]
 ids.forEach((spec,i)=>[1,-1].forEach((s,l)=>{const [id,sq]=spec.split(':')
  RPCombat.reset();RPClassFX.clear();RPArte.limpa();monsters.length=0;worldTime+=20
  const D=+dist||(MOB_TYPES[id].range>1?4:1)
  place(p,...base0);p.hp=p.maxhp=9e6;p.dead=false;p.immune=0;p.guard=0;p.action=null;p.actionEnd=0;p.fullMotion=null;p.fullAttack=null
  const h=center(base0[0]-(vertical?0:s*D),base0[1]+(vertical?(l?-1:1):0));const z=Frontier.locate(p)
  const m={uid:9e5+i,id,cfg:{...MOB_TYPES[id],zone:z.id,skills:MOB_TYPES[id].skills},...h,home:h,hp:9e6,maxhp:9e6,flip:false,phase:0,dead:false,moving:false,nextAtk:0,actionEnd:0,nextPath:1e9,patrolAt:1e9,route:[],aggro:true,index:0,group:0,step:null,seq:+(sq||0),nextSkill:1e9,puxadoAte:1e9}
  if(+dist)m.cfg.range=+dist;monsters.push(m);face(p,-s,0);RPBestiary.awaken(m);worldTime+=1.5
  camera.x=camera.drawX=p.x-640;camera.y=camera.drawY=p.y-360
  const passo=dt=>{worldTime+=dt;if(!m.wind)RPCombat.npc(m,dt);RPCombat.tick();RPArte.passo()}
  let ini,fim;const sk=modo.startsWith('skill:')?m.cfg.skills[+modo.slice(6)]:null
  if(sk){RPCombat.npc(m,0);m.bite=null;m.nextAtk=1e9;RPCombat.reset();RPClassFX.clear();Frontier.castAt(m,p,sk);ini=m.wind.from;fim=m.wind.end}
  else{RPCombat.npc(m,0);if(!m.bite){out.push(id+' NÃO ATACOU');return}m.nextAtk=1e9;ini=worldTime;fim=m.bite.end}
  const b=m.bite,wind=sk?fim-ini:(b.wind??(b.melee?fim-ini:(fim-ini)*.5)),tr=fim-ini-wind
  const T=sk?[.3,.7,.97].map(k=>wind*k).concat([wind+.08,wind+.25,wind+.5]):b.melee?[wind*.5,wind-.05,wind+.02,wind+.08,wind+.17,wind+.32]:[wind*.6,wind+.02,wind+tr*.35,wind+tr*.8,wind+tr+.07,wind+tr+.24]
  out.push(id+(sq?':'+sq:'')+' s'+s+' vento '+wind.toFixed(2)+' voo '+tr.toFixed(2))
  T.forEach((t,j)=>{while(worldTime<ini+t-1e-6){const dt=Math.min(1/60,ini+t-worldTime);if(sk){worldTime+=dt;if(m.wind)Frontier.think(m,dt);RPCombat.tick();RPArte.passo()}else passo(dt)}
   const X=j*W,Y=(i*2+l)*H,cx=(m.x+p.x)/2,cy=p.y
   g.setTransform(Z,0,0,Z,X*Z,Y*Z);g.save();g.beginPath();g.rect(0,0,W-1,H-1);g.clip();g.translate(Math.round(W/2-cx),Math.round(H-22-cy))
   for(let y=-6;y<3;y++)for(let x=-8;x<9;x++){g.fillStyle=F[(x+y)&1];g.fillRect(Math.floor(cx/32)*32+x*32,Math.floor(cy/32)*32+y*32,32,32)}
   samGroundFX(g);Frontier.floorFX(g);for(const o of [m,p].sort((a,b)=>a.y-b.y))sprite(g,o,worldTime);samAirFX(g);RPCombat.draw(g);Frontier.effects(g)
   g.fillStyle='#000';g.fillRect(p.x-16,p.y-52,32,4);g.fillStyle='#4c4';g.fillRect(p.x-15,p.y-51,30,2)
   g.restore();g.setTransform(Z,0,0,Z,X*Z,Y*Z);g.fillStyle='#fff';g.font='6px sans-serif';g.fillText(spec+' '+(t*1000|0)+'ms'+['',' ',''][j%3],3,8)})}))
 return out},{ids,chao,modo,dist,vertical:!!process.env.DY})
 console.log(txt.join('\n'));await p0.waitForTimeout(100);await (await p0.$('#prova')).screenshot({path:out})}).catch(e=>console.log(String(e.stack||e).slice(0,900)))
