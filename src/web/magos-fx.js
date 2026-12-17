// Arcanista e Pyromancer · o que cada habilidade faz e mostra.
// A ficha (custo, recarga e texto) fica em arts.js → book. Os desenhos ficam em magos-luz.js.
window.RPMagos=(()=>{
'use strict';
const F=RPMagosLuz,L=RPLuz;
const RULES={
 mage:{
  q:{solta:.2,mult:2.05,salto:.6,alcance:3},
  e:{guarda:1.2,casas:2},
  r:{solta:.16,mult:2.75,raio:3,lento:2},
  f:{vida:1.5,mult:2.6,raio:1,puxa:3}
 },
 pyro:{
  q:{solta:.2,mult:1.75,queima:.15,vezes:3},
  e:{guarda:1.2,casas:2,mult:.3,passo:.8,vida:2.4},
  r:{solta:.14,mult:2.75,alcance:5},
  f:{solta:.42,mult:3.2,alcance:7,brasa:.35,passo:.7,vida:3}
 }
};
let jobs=[],chamas=[],rasgos=[],queimas=new Map(),tiros=[],dono=null;
const later=(t,fn)=>jobs.push({at:worldTime+t,hero:p,fn});
const casa=o=>center(Math.floor(o.x/32),Math.floor(o.y/32)),chave=(x,y)=>x+','+y;
const vale=m=>m&&!m.dead&&!m.passive&&!m.returning&&(!m.cfg.front||Frontier.locate(p)?.id===m.cfg.zone);
const ferir=(m,mult)=>damageMob(m,Armory.spellDamage()*mult);
const treme=(amp,life=.2)=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)samShake={born:worldTime,life,amp}};
const rumo=o=>o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0};
const tamanho=m=>Math.max(.8,Math.min(1.7,(m.cfg?.bar||43)/46));

// ───────────── desenhos, iguais para o próprio jogador e para os outros ─────────────
const fogoso=o=>o.id==='pyro';
function mao(o,forte){const x=o.x+(o.flip?-1:1)*15,y=o.y-25;fogoso(o)?F.maoFogo(x,y,forte):F.maoArcano(x,y,forte)}
function impacto(id,x,y,forte,delay=0,ang=null){(id==='pyro'?F.impactoFogo:F.impactoArcano)(x,y,forte,delay,ang)}
// Cabeça e cauda do tiro: um passo por quadro, na posição de agora.
function voa(id,s,ang,forte,dt){const k=forte?1.5:1;s.fase=(s.fase||0)+dt*44;(id==='pyro'?F.bolaFogo:F.setaArcana)(s.x,s.y,ang,k,dt,s.fase)}
// Casas do voo: três de largura, até a primeira parede.
function faixa(o,d,n){
 const passos=[],vistas=new Set([chave(o.gx,o.gy)]);
 for(let i=1;i<=n;i++){
  const x=o.gx+d.dx*i,y=o.gy+d.dy*i;if(!walkable(x,y))break;
  const lados=d.dx&&d.dy?[[x-d.dx,y],[x,y-d.dy]]:[[x-d.dy,y-d.dx],[x+d.dy,y+d.dx]],linha=[];
  for(const [a,b] of [[x,y],...lados])if(walkable(a,b)&&!vistas.has(chave(a,b))){vistas.add(chave(a,b));linha.push(center(a,b))}
  passos.push(linha)
 }
 return passos
}
function fenix(o,passos,d){
 const r=RULES.pyro.f,n=passos.length,passo=.06*(d.dx&&d.dy?1.35:1);
 F.fenix(o,d,n,r.solta,passo);
 // Nem toda casa ganha chama do mesmo tamanho: o rastro fica falhado, como queimada.
 for(const [i,linha] of passos.entries())linha.forEach((c,q)=>{
  const k=(c.gx*11+c.gy*5+q)%7;if(k<2&&q)return;
  F.fogueira(c.x+k*2-6,c.y+10,r.solta+passo*(i+.6)+k*.03,r.vida-k*.12,q?.42+k*.06:.9-i%3*.1)
 });
 return passo
}
const brasas=(c,espera,vida)=>F.fogueira(c.x,c.y+10,espera,vida,.9);
// Onde as estrelas caem. Fixo, para todos verem a mesma chuva; a primeira é a do alvo.
const CEU=[[0,0],[-1,-1],[2,-1],[-2,1],[1,1],[0,-2],[3,0],[-3,0],[0,2],[2,2],[-2,-2],[-1,3],[1,-3],[2,0],[-1,1]];
function chuva(at){
 const g=casa(at);F.chuvaEstelar(CEU.map(([x,y])=>center(g.gx+x,g.gy+y)).filter(c=>walkable(c.gx,c.gy)),RULES.mage.r.solta+.1)
}
const rasgo=at=>F.rasgo(at.x,at.y,RULES.mage.f.vida);
// Só o visual: usado para os outros jogadores.
function show(k,o){
 const d=rumo(o),g={...casa(o),x:o.x,y:o.y},at={x:o.x+d.dx*128,y:o.y+d.dy*128};
 if(k==='a'||k==='q'){
  const forte=k==='q',n=forte?5:3,de={x:o.x,y:o.y-21},to={x:o.x+d.dx*32*n,y:o.y+d.dy*32*n-21},ang=Math.atan2(d.dy,d.dx),id=o.id,s={...de};mao(o,forte);
  L.efeito({espera:.14,dur:n*32*(d.dx&&d.dy?1.41:1)/340,tick(u,dt){s.x=de.x+(to.x-de.x)*u;s.y=de.y+(to.y-de.y)*u;voa(id,s,ang,forte,dt)},fim(){impacto(id,to.x,to.y,forte,0,ang)}})
 }else if(k==='e'){if(fogoso(o)){F.jato(o.x,o.y+5,1);brasas(casa(o),.1,2)}else F.passoAstral({x:o.x-d.dx*64,y:o.y-d.dy*64},o)}
 else if(k==='r'){mao(o,true);fogoso(o)?F.sopro(o.x,o.y,d,RULES.pyro.r.solta-.05):chuva(at)}
 else if(k==='f'){mao(o,true);fogoso(o)?fenix(o,faixa(g,d,RULES.pyro.f.alcance),d):rasgo(at)}
}
// ───────────── efeitos nos monstros ─────────────
function queimar(m){
 const r=RULES.pyro.q;queimas.set(m,{faltam:r.vezes,next:worldTime+.9});
 F.arde(m,r.vezes*.9+.1,tamanho(m))
}
function prender(m,seg){m.lentoAte=Math.max(m.lentoAte||0,worldTime+seg);F.preso(m,seg,m.cfg?.bar||43)}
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
 if(k!=='e'){action(p,'attack',.55);mao(p,true)}
 if(k==='q'){
  later(r.solta,()=>{if(!m||m.dead)return;projectile(m,Armory.spellDamage()*r.mult);const s=shots[shots.length-1];s.rpQ=true;tiros.push(s)});return
 }
 if(k==='e'){
  dash(p,-d.dx,-d.dy,r.casas);p.guard=Math.max(p.guard||0,worldTime+r.guarda);
  if(id==='mage'){F.passoAstral(de,p);return}
  const cells=[];for(let x=o.gx,y=o.gy;;x=x-d.dx,y=y-d.dy){cells.push(center(x,y));if(x===p.gx&&y===p.gy||cells.length>r.casas)break}
  if(cells.length>1)cells.pop();// a casa de chegada fica livre para o mago
  F.jato(de.x,de.y+5,1.1);F.arde(p,r.guarda,.9);for(const c of cells)brasas(c,.06,r.vida);
  chamas.push({cells:new Set(cells.map(c=>chave(c.gx,c.gy))),next:worldTime+.15,end:worldTime+r.vida,passo:r.passo,mult:r.mult});return
 }
 if(id==='mage'&&k==='r'){
  const c=casa(m);chuva(c);
  later(r.solta+.1,()=>{treme(1.6);for(const v of monsters)if(vale(v)&&Math.hypot(v.gx-c.gx,v.gy-c.gy)<=r.raio+.2&&RPCombat.clear(c,v)){ferir(v,r.mult);if(!v.dead)prender(v,r.lento)}});return
 }
 if(id==='mage'){const c=casa(m);rasgo(c);rasgos.push({...c,next:worldTime+.25,end:worldTime+r.vida});return}
 if(k==='r'){
  F.sopro(p.x,p.y,d,r.solta-.05);const alvos=monsters.filter(v=>vale(v)&&RPCombat.insideFan(o,d,v,r.alcance)&&RPCombat.clear(o,v));
  for(const v of alvos)later(r.solta+.05*tileDistance(o,v),()=>{if(vale(v)){ferir(v,r.mult);if(!v.dead)F.arde(v,.8,tamanho(v))}});return
 }
 const passos=faixa(o,d,r.alcance),passo=fenix(p,passos,d),feridos=new Set();
 passos.forEach((linha,i)=>later(r.solta+passo*(i+.6),()=>{
  for(const v of monsters)if(vale(v)&&!feridos.has(v)&&linha.some(c=>c.gx===v.gx&&c.gy===v.gy)){feridos.add(v);ferir(v,r.mult)}
 }));
 later(r.solta+passo*passos.length,()=>treme(3,.28));
 chamas.push({cells:new Set(passos.flat().map(c=>chave(c.gx,c.gy))),next:worldTime+r.solta+passo*passos.length+r.passo,end:worldTime+r.solta+r.vida,passo:r.passo,mult:r.brasa})
}
function acertou(s){
 const m=s.m,id=p.id;if(Math.hypot(s.tx-s.x,s.ty-s.y)>24)return;
 if(id==='pyro'){if(!m.dead)queimar(m);return}
 // A lança se parte e duas lascas saltam para os vizinhos.
 const r=RULES.mage.q,o={...casa(m),x:m.x,y:m.y};
 const perto=monsters.filter(v=>v!==m&&vale(v)&&tileDistance(o,v)<=r.alcance&&RPCombat.clear(o,v)).sort((a,b)=>tileDistance(o,a)-tileDistance(o,b)).slice(0,2);
 for(const v of perto){
  const t=.07;
  F.fioArcano({x:m.x,y:m.y-20},{x:v.x,y:v.y-20});
  later(t,()=>{if(vale(v)){ferir(v,r.salto);impacto('mage',v.x,v.y-20,false)}})
 }
}
function clear(){L.limpa();jobs=[];chamas=[];rasgos=[];queimas.clear();tiros=[]}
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
const up=update;update=function(dt){up(dt);if(!p)return;tick();if(p.id==='mage'||p.id==='pyro')for(const s of shots)if(!s.done)voa(p.id,s,s.angle||0,s.rpQ,dt)};
const anda=advance;advance=function(o,dt){return anda(o,o&&lento(o)?dt*.45:dt)};
window.addEventListener('rp-hunt-travel',clear);
// Ícones: cada um é a própria habilidade, fotografada no melhor quadro.
const FOTO={
 'a-lanca':[.1,()=>(t,dt)=>F.setaArcana(48+t*200,48-t*200,-Math.PI/4,1.9,dt,t*44)],
 'a-passo':[.3,()=>F.passoAstral({x:84,y:88},{x:34,y:88,flip:false})],
 'a-chuva':[.3,()=>{F.chuvaEstelar([{x:50,y:72},{x:20,y:44},{x:80,y:34},{x:78,y:88}],.22)}],
 'a-rasgo':[.5,()=>F.rasgo(48,78,1.5)],
 'p-cometa':[.16,()=>(t,dt)=>F.bolaFogo(20+t*300,76-t*300,-Math.PI/4,2.5,dt)],
 'p-passo':[.5,()=>{F.fogueira(26,84,0,3,1.5);F.fogueira(58,76,0,3,1.7);F.fogueira(82,90,0,3,1.2)}],
 'p-sopro':[.36,()=>F.sopro(-4,108,{dx:.72,dy:-.6})],
 'p-fenix':[.02,x=>{L.efeito({dur:1,pinta(b,l,u,t,m){m(46,50,60);F.ave(b,l,44,52,-Math.PI/4,.98,.8)}})}]
};
const fotos={};
function icone(tipo){
 if(!FOTO[tipo])return null;if(fotos[tipo])return fotos[tipo];
 const [t,cena]=FOTO[tipo],roxo=tipo[0]==='a';
 return fotos[tipo]=L.retrato(96,96,t,x=>{const g=x.createRadialGradient(48,52,4,48,48,70);g.addColorStop(0,roxo?'#2c1c5c':'#4a1a14');g.addColorStop(1,roxo?'#0c0a22':'#160809');x.fillStyle=g;x.fillRect(0,0,96,96);return cena(x)})
}
return {cast,show,mao,impacto,clear,icone,rules:RULES,estado:()=>({chamas:chamas.length,rasgos:rasgos.length,queimas:queimas.size})}
})();
