// Arcanista e Pyromancer · o que cada habilidade faz e mostra.
// A ficha (custo, recarga e texto) fica em arts.js → book. A arte vem de magos-art.js, gerada por arte/magos.py.
// Cada classe tem linguagem própria: o fogo é irregular e fica no chão; o arcano é facetado, prende e puxa. Sem círculo no chão.
window.RPMagos=(()=>{
'use strict';
for(const [k,a] of Object.entries(MAGOS)){OL.magic[k]=a;const im=OL.art[k]=new Image();im.src=a.src}
const icons=new Image();icons.src=MAGOS_ICONES;
const ICONE={'a-lanca':[1,0],'a-passo':[2,0],'a-jardim':[3,0],'a-rasgo':[4,0],'p-cometa':[1,1],'p-passo':[2,1],'p-sopro':[3,1],'p-fenix':[4,1]};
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
const emit=(n,x,y,s=1,o={})=>window.RPOlympFX.emit(n,x,y,s,o);
const later=(t,fn)=>jobs.push({at:worldTime+t,hero:p,fn});
const casa=o=>center(Math.floor(o.x/32),Math.floor(o.y/32)),chave=(x,y)=>x+','+y;
const vale=m=>m&&!m.dead&&!m.passive&&!m.returning&&(!m.cfg.front||Frontier.locate(p)?.id===m.cfg.zone);
const ferir=(m,mult)=>damageMob(m,Armory.spellDamage()*mult);
const treme=(amp,life=.2)=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)samShake={born:worldTime,life,amp}};
const rumo=o=>o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0};
const tamanho=m=>Math.max(.8,Math.min(1.7,(m.cfg?.bar||43)/46));

// ───────────── desenhos, iguais para o próprio jogador e para os outros ─────────────
function mao(o,forte){emit(o.id==='pyro'?'pyro-mao':'arc-mao',o.x+(o.flip?-1:1)*15,o.y-24,forte?1:.66,{duration:forte?.4:.3})}
function impacto(id,x,y,forte,delay=0){
 if(id==='pyro')emit('pyro-explosao',x,y+(forte?10:5),forte?1:.42,{duration:forte?.9:.5,delay});
 else emit('arc-quebra',x,y,forte?1:.46,{duration:forte?.66:.42,delay})
}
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
 const r=RULES.pyro.f,n=passos.length,ang=Math.atan2(d.dy,d.dx),passo=.06*(d.dx&&d.dy?1.35:1);
 // Ergue-se sobre o mago e mergulha na direção do alvo.
 emit('pyro-fenix',o.x,o.y-14,.6,{to:{x:o.x,y:o.y-64},duration:r.solta+.04,angle:-Math.PI/2,ritmo:62});
 const fim={x:o.x+d.dx*32*(n+1.2),y:o.y+d.dy*32*(n+1.2)-18};
 emit('pyro-fenix',o.x,o.y-22,1,{to:fim,delay:r.solta,duration:passo*(n+1.2),angle:ang,ritmo:50});
 impacto('pyro',fim.x-d.dx*30,fim.y-d.dy*30,true,r.solta+passo*(n+.4));
 // Nem toda casa ganha chama do mesmo tamanho: o rastro fica falhado, como queimada.
 const todas=passos.flatMap((l,i)=>l.map((c,n)=>[c,i,n])).sort((a,b)=>a[0].y-b[0].y);
 for(const [c,i,n] of todas){const k=(c.gx*11+c.gy*5+n)%7;if(k<2&&n)continue;fogo(c,r.solta+passo*(i+.6)+k*.03,r.vida-k*.12,n?.34+k*.075:1.02-i%3*.14,(k-3)*3)}
 return passo
}
const fogo=(c,delay,vida,escala,desvio=0)=>{const k=(c.gx*7+c.gy*13)%10;emit('pyro-lingua',c.x+(k-4.5)*1.3+desvio,c.y+12-desvio*.7,escala||.74+k*.045,{delay,life:vida,ritmo:75,fase:k})};
// Posições dos cristais em volta do alvo. Fixas, para todos verem o mesmo jardim.
const JARDIM=[[0,0,1.02],[-1,-1,.78],[2,-1,.70],[-2,1,.72],[1,1,.86],[0,-2,.62],[3,0,.52],[-3,0,.55],[0,2,.74],[2,2,.58],[-2,-2,.5],[-1,3,.5],[1,-3,.46]];
function jardim(at){
 const g=casa(at),r=RULES.mage.r;
 for(const [x,y,s] of [...JARDIM].sort((a,b)=>a[1]-b[1])){
  const c=center(g.gx+x,g.gy+y);if(!walkable(c.gx,c.gy))continue;
  emit((x+y*3)%2?'arc-espinho-b':'arc-espinho-a',c.x,c.y+9,s,{delay:r.solta+.055*Math.hypot(x,y),duration:1.16})
 }
}
function rasgo(at){const r=RULES.mage.f;emit('arc-rasgo',at.x,at.y+8,1,{duration:r.vida});emit('arc-fecha',at.x,at.y-28,1,{delay:r.vida-.04,duration:.55})}
function passoAstral(de,o,meu){
 emit('arc-some',de.x,de.y+3,1,{duration:.5});
 for(let i=0;i<4;i++)emit('arc-runa',de.x+(o.x-de.x)*(i+.5)/4+(i%2?5:-5),de.y+(o.y-de.y)*(i+.5)/4-14-i%3*7,1,{delay:.04*i,duration:.62});
 const f={x:0,y:3,follow:o,local:meu};emit('arc-surge',f.x,f.y,1,{...f,delay:.04,duration:.4});
 for(const lado of ['tras','frente'])emit('arc-guarda-'+lado,0,-2,1,{follow:o,local:meu,floor:lado==='tras',delay:.22,life:RULES.mage.e.guarda-.1,ritmo:70})
}
// Só o visual: usado para os outros jogadores.
function show(k,o){
 const d=rumo(o),fogoso=o.id==='pyro',g={...casa(o),x:o.x,y:o.y},at={x:o.x+d.dx*128,y:o.y+d.dy*128};
 if(k==='a'||k==='q'){
  const n=k==='q'?5:3,to={x:o.x+d.dx*32*n,y:o.y+d.dy*32*n-21},t=n*32/340;mao(o,k==='q');
  emit(fogoso?(k==='q'?'pyro-cometa':'pyro-brasa'):k==='q'?'arc-lanca':'arc-estilhaco',o.x,o.y-21,k==='q'?.86:.9,{to,delay:.14,duration:t,angle:Math.atan2(d.dy,d.dx)});
  impacto(o.id,to.x,to.y,k==='q',.14+t)
 }else if(k==='e'){if(fogoso){emit('pyro-jato',o.x,o.y+5,.9,{duration:.78});fogo(casa(o),.1,2)}else passoAstral(o,o,false)}
 else if(k==='r'){mao(o,true);if(fogoso)sopro(o,d);else jardim(at)}
 else if(k==='f'){mao(o,true);if(fogoso)fenix(o,faixa(g,d,RULES.pyro.f.alcance),d);else rasgo(at)}
}
function sopro(o,d){
 const diag=d.dx&&d.dy?1.3:1;
 emit('pyro-sopro',o.x+d.dx*12,o.y-16+d.dy*8,diag,{delay:RULES.pyro.r.solta-.05,duration:.95,angle:Math.atan2(d.dy,d.dx)})
}
// ───────────── efeitos nos monstros ─────────────
function queimar(m){
 const r=RULES.pyro.q;queimas.set(m,{faltam:r.vezes,next:worldTime+.9});
 emit('pyro-queima',0,4,tamanho(m),{follow:m,life:r.vezes*.9+.1,ritmo:80})
}
function prender(m,seg){m.lentoAte=Math.max(m.lentoAte||0,worldTime+seg);emit('arc-runa',0,-(m.cfg?.bar||43)-9,1,{follow:m,life:seg,ritmo:90})}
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
  if(id==='mage'){passoAstral(de,p,true);return}
  const cells=[];for(let x=o.gx,y=o.gy;;x=x-d.dx,y=y-d.dy){cells.push(center(x,y));if(x===p.gx&&y===p.gy||cells.length>r.casas)break}
  if(cells.length>1)cells.pop();// a casa de chegada fica livre para o mago
  emit('pyro-jato',de.x,de.y+5,1,{duration:.78});emit('pyro-jato',0,5,.62,{follow:p,local:true,duration:.5});emit('pyro-queima',0,6,1.2,{follow:p,local:true,delay:.3,life:r.guarda-.1,ritmo:80});
  for(const c of cells)fogo(c,.06,r.vida);
  chamas.push({cells:new Set(cells.map(c=>chave(c.gx,c.gy))),next:worldTime+.15,end:worldTime+r.vida,passo:r.passo,mult:r.mult});return
 }
 if(id==='mage'&&k==='r'){
  const c=casa(m);jardim(c);
  later(r.solta+.1,()=>{treme(1.6);for(const v of monsters)if(vale(v)&&Math.hypot(v.gx-c.gx,v.gy-c.gy)<=r.raio+.2&&RPCombat.clear(c,v)){ferir(v,r.mult);if(!v.dead)prender(v,r.lento)}});return
 }
 if(id==='mage'){const c=casa(m);rasgo(c);rasgos.push({...c,next:worldTime+.25,end:worldTime+r.vida});return}
 if(k==='r'){
  sopro(p,d);const alvos=monsters.filter(v=>vale(v)&&RPCombat.insideFan(o,d,v,r.alcance)&&RPCombat.clear(o,v));
  for(const v of alvos)later(r.solta+.05*tileDistance(o,v),()=>{if(vale(v)){ferir(v,r.mult);if(!v.dead)emit('pyro-queima',0,4,tamanho(v),{follow:v,life:.8,ritmo:80})}});return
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
  const dx=v.x-m.x,dy=v.y-m.y,t=Math.max(.07,Math.hypot(dx,dy)/380);
  emit('arc-estilhaco',m.x,m.y-22,1,{to:{x:v.x,y:v.y-22},duration:t,angle:Math.atan2(dy,dx)});
  later(t,()=>{if(vale(v)){ferir(v,r.salto);impacto('mage',v.x,v.y-20,false)}})
 }
}
function clear(){jobs=[];chamas=[];rasgos=[];queimas.clear();tiros=[]}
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
const up=update;update=function(dt){up(dt);if(p)tick()};
const anda=advance;advance=function(o,dt){return anda(o,o&&lento(o)?dt*.45:dt)};
window.addEventListener('rp-hunt-travel',clear);
return {cast,show,mao,impacto,clear,icons,icone:ICONE,rules:RULES,estado:()=>({chamas:chamas.length,rasgos:rasgos.length,queimas:queimas.size})}
})();
