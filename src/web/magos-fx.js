// Arcanista e Pyromancer · o que cada habilidade faz. A ficha (custo, recarga e texto) fica em arts.js → book e os desenhos em efeitos.js → RPArte.
window.RPMagos=(()=>{
'use strict';
const A=RPArte;
const RULES={
 mage:{
  q:{solta:.2,bate:.07,mult:2.05,salto:.6,alcance:3},
  e:{raio:4,atordoa:4},
  r:{solta:.16,mult:2.75,raio:3,lento:2},
  f:{vida:1.5,mult:2.6,raio:1,puxa:3}
 },
 pyro:{
  q:{solta:.2,mult:1.75,queima:.15,vezes:3},
  e:{solta:.2,vida:2.4,mult:.3,passo:.4,vezes:5,vel:170,troca:3},
  r:{solta:.14,mult:2.75,alcance:5},
  f:{solta:.16,mult:3.2,raio:2,brasa:.35,passo:.7,vida:3,quantos:7}
 }
};
let jobs=[],chamas=[],rasgos=[],giros=[],queimas=new Map(),tiros=[],dono=null;
const later=(t,fn)=>{const k=window.RPGrau?.atual();jobs.push({at:worldTime+t,hero:p,fn:k?()=>RPGrau.com(k,fn):fn})};
const casa=o=>center(Math.floor(o.x/32),Math.floor(o.y/32)),chave=(x,y)=>x+','+y;
const vale=m=>m&&!m.dead&&!m.passive&&(!m.cfg.front||Frontier.locate(p)?.id===m.cfg.zone);
const ferir=(m,mult)=>damageMob(m,Armory.spellDamage()*mult);
// O furacão bate até cinco vezes seguidas: só o primeiro golpe em cada monstro faz som (audio.js → pinga).
const calado=(m,mult)=>{const s=window.RPSom?.combat;s?.pinga?s.pinga(()=>ferir(m,mult)):ferir(m,mult)};
const treme=(amp,life=.2)=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)samShake={born:worldTime,life,amp}};
const rumo=o=>o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0};

const virado=(o,x)=>Math.abs(x-o.x)>4?Math.sign(x-o.x):o.flip?-1:1;// para que lado o golpe vai

// ───────────── desenhos, iguais para o próprio jogador e para os outros ─────────────
const fogoso=o=>o.id==='pyro',mao=(o,forte)=>A[o.id].mao(o,forte);
function impacto(id,x,y,forte,delay=0,ang=0){const s=Math.cos(ang)<-.01?-1:1;if(id==='pyro')forte?A.pyro.estouro(x,y,s,delay):A.pyro.toque(x,y,1,s);else A.mage.toque(x,y,1,s,delay)}
// Onde cai cada meteoro: primeiro o alvo, depois cada monstro da área, depois o que faltar em volta.
const VOLTA=[[0,0],[-2,0],[1,1],[1,-1],[-1,-1],[2,0],[-1,1],[0,2],[0,-2]];
function meteoros(o,g,casas){
 const r=RULES.pyro.f,lista=[...casas];for(const [x,y] of VOLTA){if(lista.length>=r.quantos)break;const c=center(g.gx+x,g.gy+y);if(walkable(c.gx,c.gy)&&!lista.some(q=>q.gx===c.gx&&q.gy===c.gy))lista.push(c)}
 const s=virado(o,g.x);
 return lista.map((c,i)=>{const t=r.solta+i*.085;A.pyro.meteoro(c.x,c.y,t,s,!i);const bate=t+A.pyro.queda;A.pyro.chao(c.x,c.y,bate+.16,r.vida-.5-i*.06,i*9);return {c,bate}})
}
// Chuva arcana sobre o alvo (R). O pico das lanças cai junto com o dano.
function jardim(o,at){const g=casa(at);A.mage.chuva(g.x,g.y,virado(o,at.x),.06)}
// Parada no tempo (E): o relógio se forma em volta do mago e, quando quebra, atordoa todos em até 4 SQMs. Não dá dano.
function relogio(o){const g=casa(o);A.mage.relogio(g.x,g.y,o.flip?-1:1)}
// Furacão de fogo (E): nasce no chão, embaixo da mão em chamas, e corre atrás do alvo; se ele morre, vai para o inimigo mais perto.
// Fere quem estiver a 1 SQM, a cada `passo`, no máximo `vezes` por inimigo. Só o de quem lançou (`meu`) dá dano; o do aliado é desenho.
function furacao(o,at,m,meu){
 const r=RULES.pyro.e,de=A.arma(o,at),z={x:de.x,y:o.y,at:{x:at.x,y:at.y},alvo:m&&!m.fantasma?m:null,nasce:worldTime+r.solta,fim:worldTime+r.solta+r.vida,next:worldTime+r.solta+.1,meu,grau:meu&&window.RPGrau?.atual(),levou:new Map()};
 giros.push(z);A.pyro.furacao(z,r.solta,r.vida,virado(o,at.x))
}
function venta(dt){
 const r=RULES.pyro.e;
 for(const z of giros){
  if(worldTime<z.nasce)continue;
  if(z.alvo?.dead){const c=casa(z);z.at={x:z.x,y:z.y};z.alvo=monsters.filter(v=>vale(v)&&tileDistance(c,v)<=r.troca&&RPCombat.clear(c,v)).sort((a,b)=>tileDistance(c,a)-tileDistance(c,b))[0]||null}
  const a=z.alvo||z.at,dx=a.x-z.x,dy=a.y-z.y,d=Math.hypot(dx,dy),n=Math.min(d,r.vel*dt);if(d>1){z.x+=dx/d*n;z.y+=dy/d*n}
  while(z.meu&&!z.meu.dead&&z.meu===p&&worldTime>=z.next&&z.next<z.fim){
   z.next+=r.passo;const c=casa(z);
   for(const v of monsters)if(vale(v)&&tileDistance(c,v)<=1&&(z.levou.get(v)||0)<r.vezes&&RPCombat.clear(c,v)){const n=z.levou.get(v)||0,bate=()=>(n?calado:ferir)(v,r.mult);z.levou.set(v,n+1);z.grau?RPGrau.com(z.grau,bate):bate();if(!v.dead)A.pyro.arde(v,.5)}
  }
 }
 giros=giros.filter(z=>worldTime<z.fim)
}
// Só o visual: usado para os outros jogadores.
// `m`: o monstro que o aliado atacou (vem no golpe). Com ele, a magia vai nele; sem ele, para a frente.
function show(k,o,m){
 if(m&&!m.dead){o.flip=m.x<o.x;o.facing=dir8(m.x-o.x,m.y-o.y)}
 // Área e fenda caem no lugar que o aliado mirou (o.mira); tiro vai no monstro, onde ele aparece aqui.
 const d=rumo(o),at=o.mira||(m&&!m.dead?{x:m.x,y:m.y}:{x:o.x+d.dx*128,y:o.y+d.dy*128}),s=d.dx||(o.flip?-1:1);
 if(k==='a'||k==='q'){
  const forte=k==='q',n=forte?5:3,to=m&&!m.dead?RPCombat.segueAlvo(m,-20):o.mira?{x:o.mira.x,y:o.mira.y-20}:{x:o.x+d.dx*32*n,y:o.y+d.dy*32*n-21},de=A.arma(o,to),ang=Math.atan2(to.y-de.y,to.x-de.x);mao(o,forte);
  if(forte&&!fogoso(o)){const t=dardoT(de,to);A.depois(RULES.mage.q.solta,()=>{A.mage.dardo(de,to,t);A.mage.flor(to.x,to.y,s,t)});return}
  // O orbe voa do cajado até o alvo na mesma velocidade do de quem lançou: perto chega logo, longe demora mais.
  const t=Math.max(.06,Math.hypot(to.x-de.x,to.y-de.y)/340);window.RPOlympFX.emit(fogoso(o)?(forte?'pyro-bolao':'pyro-bola'):'arc-orbe',de.x,de.y,{to,delay:.14,duration:t,life:t,...A.saida(de,to)});
  A.depois(.14+t,()=>impacto(o.id,to.x,to.y,forte,0,ang))
 }else if(k==='e'){
  if(!fogoso(o))return relogio(o);
  mao(o,true);furacao(o,at,m,null)
 }
 else if(k==='r'){mao(o,true);fogoso(o)?A.pyro.sopro(o,d,RULES.pyro.r.solta-.05):jardim(o,at)}
 else if(k==='f'){mao(o,true);fogoso(o)?meteoros(o,{...casa(at)},[casa(at)]):A.mage.vortice(at.x,at.y,RULES.mage.f.vida,s)}
}
// ───────────── efeitos nos monstros ─────────────
function queimar(m){
 const r=RULES.pyro.q;queimas.set(m,{faltam:r.vezes,next:worldTime+.9});
 A.pyro.arde(m,r.vezes*.9,.16)
}
// Atordoado: o monstro para de andar e de atacar (npc em arts.js olha m.stun).
function atordoar(m,seg){m.stun=Math.max(m.stun||0,worldTime+seg);m.bite=m.wind=null;m.step=null;A.mage.prende(m,seg);RPLuta.estado(m,'t',seg)}
function prender(m,seg){m.lentoAte=Math.max(m.lentoAte||0,worldTime+seg);A.mage.prende(m,seg);RPLuta.estado(m,'l',seg)}
const lento=o=>o!==p&&o.lentoAte>worldTime;
function puxar(z){
 for(const m of monsters){
  if(!vale(m)||m.cfg.boss||m.cfg.echo||m.step||window.RPWorld?.mirror(m))continue;
  const n=tileDistance(z,m);if(n<1||n>RULES.mage.f.puxa||!RPCombat.clear(z,m))continue;
  m.puxadoAte=worldTime+.35;const dx=Math.sign(z.gx-m.gx),dy=Math.sign(z.gy-m.gy);
  startStep(m,dx,dy,120)||dx&&startStep(m,dx,0,120)||dy&&startStep(m,0,dy,120)
 }
}
// ───────────── conjuração ─────────────
function cast(k,m,d){
 const id=p.id,r=RULES[id][k],o=center(p.gx,p.gy),de={x:p.x,y:p.y};
 p.mira={k,t:worldTime,o:de,at:m&&(k==='q'||k==='r'&&id==='mage'||k==='e'&&id==='pyro'||k==='f')?{x:m.x,y:m.y}:null,d};
 if(k!=='e'||id==='pyro'){action(p,'attack',.55);mao(p,true)}
 if(k==='q'){
  if(id==='mage'){later(r.solta,()=>{if(m&&!m.dead)raioArcano(m)});return}
  later(r.solta,()=>{if(!m||m.dead)return;projectile(m,Armory.spellDamage()*r.mult);const s=shots[shots.length-1];s.rpQ=true;tiros.push(s)});return
 }
 if(id==='mage'&&k==='e'){
  action(p,'attack',.55);mao(p,true);const c=casa(p);relogio(p);
  later(A.mage.QUEBRA,()=>{treme(1.2);for(const v of monsters)if(vale(v)&&Math.hypot(v.gx-c.gx,v.gy-c.gy)<=r.raio+.2&&RPCombat.clear(c,v))atordoar(v,r.atordoa)});return
 }
 if(k==='e'){
  furacao(p,m,m,p);return
 }
 if(id==='mage'&&k==='r'){
  const c=casa(m);jardim(p,c);
  later(r.solta+.1,()=>{treme(1.6);for(const v of monsters)if(vale(v)&&Math.hypot(v.gx-c.gx,v.gy-c.gy)<=r.raio+.2&&RPCombat.clear(c,v)){ferir(v,r.mult);if(!v.dead)prender(v,r.lento)}});return
 }
 if(id==='mage'){const c=casa(m);A.mage.vortice(c.x,c.y,r.vida,virado(p,c.x));rasgos.push({...c,next:worldTime+.25,end:worldTime+r.vida});return}
 if(k==='r'){
  A.pyro.sopro(p,d,r.solta-.05);const alvos=monsters.filter(v=>vale(v)&&RPCombat.insideFan(o,d,v,r.alcance)&&RPCombat.clear(o,v));
  for(const v of alvos)later(r.solta+.05*tileDistance(o,v),()=>{if(vale(v)){ferir(v,r.mult);if(!v.dead)A.pyro.arde(v,.8)}});return
 }
 // Chuva de meteoros: cada monstro da área recebe o seu, na hora em que ele bate.
 const g=casa(m),dentro=monsters.filter(v=>vale(v)&&Math.hypot(v.gx-g.gx,v.gy-g.gy)<=r.raio+.2&&RPCombat.clear(g,v)),feridos=new Set();
 const quedas=meteoros(p,g,[g,...dentro.filter(v=>v!==m).map(v=>casa(v))].filter((c,i,l)=>l.findIndex(q=>q.gx===c.gx&&q.gy===c.gy)===i).slice(0,9));
 const acerta=v=>{if(vale(v)&&!feridos.has(v)){feridos.add(v);ferir(v,r.mult)}};
 quedas.forEach(({c,bate},i)=>later(bate,()=>{treme(i?1.2:3,i?.12:.26);for(const v of monsters)if(tileDistance(c,v)===0)acerta(v)}));
 // Quem andou entre o aviso e a queda, mas ainda está na área, leva o último.
 const fim=quedas[quedas.length-1].bate+.05,area=new Set();for(let x=-r.raio;x<=r.raio;x++)for(let y=-r.raio;y<=r.raio;y++)if(Math.hypot(x,y)<=r.raio+.2&&walkable(g.gx+x,g.gy+y))area.add(chave(g.gx+x,g.gy+y));
 later(fim,()=>{for(const v of monsters)if(area.has(chave(v.gx,v.gy)))acerta(v)});
 chamas.push({cells:area,next:worldTime+fim+r.passo,end:worldTime+fim+r.vida,passo:r.passo,mult:r.brasa})
}
// O dardo arcano voa até o alvo e acerta quando chega; duas faíscas saltam para os vizinhos.
const dardoT=(a,b)=>Math.max(RULES.mage.q.bate,Math.min(.32,Math.hypot(b.x-a.x,b.y-a.y)/620));
function raioArcano(m){
 const r=RULES.mage.q,at={x:m.x,y:m.y-20},de=A.arma(p,at),s=virado(p,m.x),t=dardoT(de,at);face(p,m.x-p.x,m.y-p.y);
 A.mage.dardo(de,at,t);A.mage.flor(at.x,at.y,s,t);later(t,()=>{if(!vale(m))return;ferir(m,r.mult);saltar(m)})
}
function saltar(m){
 const r=RULES.mage.q,o={...casa(m),x:m.x,y:m.y};
 const perto=monsters.filter(v=>v!==m&&vale(v)&&tileDistance(o,v)<=r.alcance&&RPCombat.clear(o,v)).sort((a,b)=>tileDistance(o,a)-tileDistance(o,b)).slice(0,2);
 for(const v of perto){const t=Math.max(.1,Math.hypot(v.x-m.x,v.y-m.y)/330);A.mage.salto({x:m.x,y:m.y-20},{x:v.x,y:v.y-20},t);later(t,()=>{if(vale(v)){ferir(v,r.salto);A.mage.toque(v.x,v.y-20,1,virado(m,v.x))}})}
}
function acertou(s){const m=s.m;if(p.id==='pyro'&&!m.dead&&Math.hypot(s.tx-s.x,s.ty-s.y)<=24)queimar(m)}
function clear(){A.limpa();jobs=[];chamas=[];rasgos=[];giros=[];queimas.clear();tiros=[]}
function tick(){
 if(dono!==p){dono=p;clear();return}
 if(p.id!=='mage'&&p.id!=='pyro')return;
 if(p.dead){clear();return}
 for(const j of jobs.filter(j=>worldTime>=j.at)){jobs.splice(jobs.indexOf(j),1);if(j.hero===p)j.fn()}
 tiros=tiros.filter(s=>{if(!s.done)return true;acertou(s);return false});
 for(const z of chamas)while(worldTime>=z.next&&z.next<=z.end){z.next+=z.passo;for(const v of monsters)if(vale(v)&&z.cells.has(chave(v.gx,v.gy)))ferir(v,z.mult)}
 chamas=chamas.filter(z=>worldTime<z.end);
 for(const [m,q] of queimas)if(m.dead||!q.faltam)queimas.delete(m);else if(worldTime>=q.next){q.next+=.9;q.faltam--;if(vale(m))ferir(m,RULES.pyro.q.queima)}
 for(const z of rasgos){
  for(const v of monsters)if(vale(v)&&tileDistance(z,v)<=1)v.lentoAte=Math.max(v.lentoAte||0,worldTime+.12);
  if(worldTime>=z.next&&z.next<z.end-.15){z.next+=.4;puxar(z)}
  if(worldTime>=z.end&&!z.fim){z.fim=true;treme(2.4,.24);for(const v of monsters)if(vale(v)&&tileDistance(z,v)<=RULES.mage.f.raio&&RPCombat.clear(z,v))ferir(v,RULES.mage.f.mult)}
 }
 rasgos=rasgos.filter(z=>!z.fim)
}
const up=update;update=function(dt){up(dt);A.passo();if(p){venta(dt);tick()}};
const anda=advance;advance=function(o,dt){return anda(o,o&&lento(o)?dt*.45:dt)};
window.addEventListener('rp-hunt-travel',clear);
return {cast,show,mao,impacto,clear,puxar,rules:RULES,estado:()=>({chamas:chamas.length,rasgos:rasgos.length,giros:giros.length,queimas:queimas.size})}
})();
