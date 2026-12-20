// Casas da Praça da Fonte por dentro (cidade v2.1). Cada casa tem térreo e mezanino, desenhados como uma cena própria.
// Entra-se pisando na porta da casa (andar inicial). Lá dentro o herói anda na grade da sala (21 colunas); no mundo ele
// continua parado na porta, na área segura da cidade, então o servidor não precisa saber da sala.
// Lojas: o NPC do jogo fica atrás do balcão (casa 10,0 da sala). E, espaço ou clique no balcão abre a loja
// (na Casa de Caça, o guia do Aldren). Escada: E ao pé dela ou clique nela; o andar troca no ponto mais escuro da travessia.
// Sair: pisar na soleira, clicar nela ou Esc.
// Dados: casas-salas.json (do pacote "Casas da Praça da Fonte" v2.1); arte: casas-arte.js.
// Ligações em game.js: update (RPCasa.porta / RPCasa.passo), render (RPCasa.desenhar), teclado (RPCasa.tecla).
const RPCasa=(()=>{
 const S=/* @json casas-salas.json */null
 const {floor,abs,max,min,round,sin,cos,PI}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v))
 const img={}
 ;(async()=>{for(const k of ['salas','escadas']){const i=new Image();i.src=CASAS_ARTE[k];await i.decode();img[k]=i}})().catch(e=>console.error('Casas',e))
 for(const c of S)for(const s of c.salas)s.livre=new Set(s.w)
 const api={get ativo(){return !!casa}}
 let casa=null,emCima=false,pe={x:0,y:0},mov=null,rota=[],sentido=1,passoT=0,trav=null,t=0,tela={x:0,y:0,s:2}
 const sala=()=>casa?.salas[+emCima]
 const livre=(x,y,s=sala())=>x>=0&&x<21&&y>=0&&s.livre.has(x+y*21)
 const em=q=>!!q&&q[0]===pe.x&&q[1]===pe.y
 function caminho(x,y){
  const s=sala(),a=mov?[mov.x,mov.y]:[pe.x,pe.y],ini=a[0]+a[1]*21,fim=x+y*21
  if(!livre(x,y))return null
  const pai=new Map([[ini,ini]]),fila=[ini]
  for(let i=0;i<fila.length;i++){let n=fila[i]
   if(n===fim){const r=[];while(n!==ini){r.push([n%21,floor(n/21)]);n=pai.get(n)}return r.reverse()}
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=n%21+dx,v=floor(n/21)+dy,k=u+v*21;if(pai.has(k)||!livre(u,v,s))continue;pai.set(k,n);fila.push(k)}}
  return null
 }
 function host(){return casa.loja?Frontier.hosts.find(a=>a.shopKey===casa.k):null}
 function entrar(c){
  casa=c;emCima=false;pe={x:c.salas[0].en[0],y:c.salas[0].en[1]};mov=null;rota=[];trav=null
  path=[];walkGoal=null;auto=false;target=null;pendingDir=null;keys={};p.moving=false
  notify(c.nome)
 }
 function sair(){
  if(!casa)return
  const c=casa;casa=null;emCima=false;mov=null;rota=[];trav=null;keys={};pendingDir=null;path=[];walkGoal=null;auto=false
  place(p,c.x,c.y+1);p.dir=0;updateCamera(0,true)
 }
 // Balcão: a loja do NPC desta casa.
 function falar(){
  const h=host();if(!h)return
  if(h.id==='w_hunt')Frontier.showGuide();else Frontier.trade(h.id)
 }
 // Escada: 1,12 s de travessia; o andar troca aos 0,65 s, quando a tela está mais escura.
 const DUR=1.12,TROCA=.65
 function trocar(depois=null){if(typeof depois!=='function')depois=null;if(!casa||trav||!em(sala().s))return;rota=[];trav={sobe:!emCima,tempo:0,depois};sentido=sala().sp[2]}
 const progresso=()=>trav.sobe?trav.tempo:DUR-trav.tempo
 function degrau(){
  const q0=progresso(),dir=sala().sp[2],q=emCima?(DUR-q0)/(DUR-TROCA):q0/TROCA,dx=q*(emCima?33:43)
  const i=max(0,(dx-8)/5),r=clamp((i-floor(i)-.18)/.64),h=5*(floor(i)+r*r*(3-2*r))
  return {x:dir*dx,y:emCima?h:-h}
 }
 function escada(dt){
  trav.tempo=min(DUR,trav.tempo+dt);passoT+=dt
  const alto=(trav.sobe?trav.tempo:DUR-trav.tempo)>=TROCA
  if(alto!==emCima){emCima=alto;pe={x:sala().s[0],y:sala().s[1]};notify(casa.nome+(emCima?' · Mezanino':' · Térreo'))}
  sentido=sala().sp[2]*(emCima===trav.sobe?-1:1)
  if(trav.tempo>=DUR){const f=trav.depois;trav=null;if(f)f();else seguir()}
 }
 function seguir(){
  if(mov||trav)return
  while(rota.length){const q=rota.shift()
   if(typeof q==='function'){q();if(trav||!casa)return;continue}
   if(!livre(q[0],q[1])||abs(pe.x-q[0])+abs(pe.y-q[1])!==1){rota=[];return}
   mov={x:q[0],y:q[1],p:0};return}
 }
 function ir(x,y,acao){
  if(trav)return false
  const r=caminho(x,y);if(!r)return false
  rota=r;if(acao)rota.push(acao);seguir();return true
 }
 function irPerto(x,y,acao){if(ir(x,y,acao))return true;for(const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]])if(ir(x+dx,y+dy,acao))return true;return false}
 // Sair: desce do mezanino, se for o caso, e vai até a soleira.
 function irSaida(){
  if(trav)return
  const ex=casa.salas[0].ex
  if(emCima){if(em(sala().s))trocar(irSaida);else ir(...sala().s,()=>trocar(irSaida));return}
  if(em(ex)||em(casa.salas[0].en)&&!ir(...ex))return sair()
  ir(ex[0],ex[1],sair)
 }
 api.agir=()=>{
  if(!casa||mov||trav)return
  const s=sala()
  if(em(s.s))return trocar()
  if(s.c&&em(s.c))return falar()
  if(!emCima&&(em(s.en)||em(s.ex)))return sair()
  if(s.c&&abs(pe.x-s.c[0])<=2&&abs(pe.y-s.c[1])<=1)return ir(s.c[0],s.c[1],falar)
  ir(s.s[0],s.s[1],trocar)
 }
 // Teclado: devolve true quando a tecla foi usada aqui (as de movimento seguem para o jogo, que guarda keys).
 api.tecla=k=>{
  if(!casa)return false
  if(k==='e'||k===' '||k==='enter'){api.agir();return true}
  if(k==='escape'){irSaida();return true}
  return ['q','r','f','h','tab','1','2','3','4','5'].includes(k)
 }
 // Na cidade: pisou na porta, entra.
 // Sai na hora (viagem para a hunt escolhida no guia).
 api.sair=sair
 api.porta=o=>{
  if(casa||o!==p||o.step||o.dead||Frontier.huntAt(o)?.key!=='inicial')return false
  const c=S.find(c=>c.x===o.gx&&c.y===o.gy);if(!c)return false
  entrar(c);return true
 }
 api.passo=dt=>{
  t+=dt;if(!casa)return
  if(trav)return escada(dt)
  if(!mov){
   const d=directionInput()
   if(d.dx||d.dy){rota=[];const dx=d.dx?Math.sign(d.dx):0,dy=dx?0:Math.sign(d.dy);if(livre(pe.x+dx,pe.y+dy))mov={x:pe.x+dx,y:pe.y+dy,p:0}}
   else if(rota.length)seguir()
  }
  if(!mov)return
  if(mov.x!==pe.x)sentido=Math.sign(mov.x-pe.x)
  passoT+=dt;mov.p+=dt*6.5
  if(mov.p>=1){
   pe={x:mov.x,y:mov.y};mov=null
   if(!rota.length&&!emCima&&em(casa.salas[0].ex))return sair()
   seguir()
  }
 }
 api.clique=(cx,cy)=>{
  if(!casa||trav)return
  const ax=(cx-tela.x)/tela.s,ay=(cy-tela.y)/tela.s,s=sala(),x=floor(ax/16),y=floor((ay-80)/16)
  const [x0,y0,dir]=s.sp,u=dir>0?floor(ax-x0):47-floor(ax-x0),v=floor(ay-y0)
  if(u>=0&&u<48&&v>=8&&v<80)return ir(s.s[0],s.s[1],trocar)
  if(s.c&&abs(x-s.c[0])<=2&&y<=s.c[1]-1&&y>=-2)return ir(s.c[0],s.c[1],falar)
  if(!emCima&&s.ex&&abs(x-s.ex[0])<=1&&y>=s.ex[1])return irSaida()
  irPerto(x,y)
 }
 function posicao(){
  if(trav){const d=degrau();return {x:pe.x*16+8+d.x,y:80+pe.y*16+8+d.y}}
  const m=mov,f=m?m.p:0
  return {x:(m?pe.x+(m.x-pe.x)*f:pe.x)*16+8,y:80+(m?pe.y+(m.y-pe.y)*f:pe.y)*16+8}
 }
 function efeito(g,[tipo,x,y]){
  const pot=tipo==='pot',lt=round((t%7.2)*1e6)/1e6%7.2,fase=lt*2*PI/2.4
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),w,h)}
  for(let i=-6;i<=6;i++){const u=fase*4+i*.53,v=sin(u)+.62*sin(fase*7-i*.7)+.4*cos(fase*11+i),h=round((pot?3:6)+v*(pot?1.2:2.1)-abs(i)*.29)
   if(h>0){rect(x+i,y-h,1,h,'#d65418');rect(x+i,y-round(h*.7),1,round(h*.7),'#f69d27');if(h>3)rect(x+i,y-round(h*.32),1,round(h*.32),'#ffe87f')}}
  if(pot){for(let j=0;j<3;j++){const v=(lt/1.8+j/3)%1;rect(x-5+j*4,y-12-round(3*v),2,1,v<.5?'#dbbb5c':'#b8c788')
   g.globalAlpha=.32*sin(v*PI);for(let q=0;q<6;q++)rect(x-5+j*4+sin(fase*2+q*.7+j)*2,y-15-v*21-q,2,1,'#f5ecce');g.globalAlpha=1}}
  for(let j=0;j<4;j++){g.globalAlpha=(.09+.022*sin(fase*4))*(1-.2*j);rect(x-8-j*2,y+j*2,16+4*j,2,'#f7ae49')}
  g.globalAlpha=1
 }
 // Desenha a sala no lugar do mundo. w × h: tamanho da tela do jogo.
 api.desenhar=(g,w,h)=>{
  g.fillStyle='#181820';g.fillRect(0,0,w,h)
  if(!casa||!img.salas)return
  // A barra do herói ocupa o pé da tela: a sala fica nos 3/4 de cima.
  const s=min(2,(w-12)/336,h*.74/256)
  tela={s,x:round((w-336*s)/2),y:round(h*.05)}
  const id=casa.d+15*Number(emCima),sl=sala()
  g.save();g.imageSmoothingEnabled=false;g.translate(tela.x,tela.y);g.scale(s,s)
  g.drawImage(img.salas,id%5*336,floor(id/5)*256,336,256,0,0,336,256)
  for(const e of sl.e)efeito(g,e)
  // NPC da loja atrás do balcão.
  const hs=!emCima&&host()
  if(hs){g.save();g.translate(10*16+8,80+8+5);g.scale(.5,.5);RPMaps.drawShopActor(g,{id:hs.id,x:-99,y:-99,phase:0},0,0,worldTime);g.restore()}
  const pos=posicao(),[x0,y0,dir]=sl.sp
  g.save()
  if(trav){g.beginPath();g.rect(dir>0?x0-64:x0,y0-64,112,emCima?138:144);g.clip()}
  const andando=!!mov||!!trav,heroi={...p,x:0,y:0,moving:andando,flip:sentido<0,dir:0,action:null,dead:false}
  g.save();g.translate(round(pos.x),round(pos.y));g.scale(.5,.5);sprite(g,heroi,worldTime);g.restore()
  g.restore()
  // Corrimão da frente por cima do herói perto da escada.
  if(img.escadas&&pos.y<y0+79&&pos.x>=x0-24&&pos.x<=x0+72){g.save();g.translate(dir>0?x0:x0+48,y0);g.scale(dir,1);g.drawImage(img.escadas,48,emCima?80:0,48,80,0,0,48,80);g.restore()}
  if(trav){const luz=clamp((abs(progresso()-TROCA)-.025)/.145);if(luz<1){g.globalAlpha=1-luz;g.fillStyle='#181820';g.fillRect(-tela.x/s,-tela.y/s,w/s,h/s);g.globalAlpha=1}}
  g.restore()
  // Dica no rodapé.
  const dica=em(sl.s)?(emCima?'E · Descer':'E · Subir'):sl.c&&em(sl.c)?'E · Falar':!emCima&&em(casa.salas[0].ex)?'Saindo…':'E · '+(emCima?'Escada':sl.c?'Balcão':'Escada')+' · Esc · Sair'
  const txt=casa.nome+(emCima?' · Mezanino':'')+' — '+dica
  g.font='bold 11px system-ui,sans-serif';const tw=g.measureText(txt).width+16,ty=tela.y+256*s+4
  g.fillStyle='#000a';g.fillRect(round(w/2-tw/2),ty,round(tw),18);g.fillStyle='#f3e3b5';g.textAlign='center';g.fillText(txt,w/2,ty+13);g.textAlign='left'
 }
 api.estado=()=>casa&&{casa:casa.nome,emCima,pe,trav:!!trav,rota:rota.length}
 return api
})()
