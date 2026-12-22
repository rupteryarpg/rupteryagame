// A sala usa a mesma soleira na rua, a pé e no mezanino. O servidor mantém a posição na porta.
// A grade local de 16 px conserva os obstáculos, as escadas e os balcões de casas-salas.json.
const RPCasa=(()=>{
 const S=/* @json casas-salas.json */null
 const {floor,abs,max,min,round,sin,cos,PI}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v))
 const img={}
 ;(async()=>{for(const k of ['salas','escadas']){const i=new Image();i.src=CASAS_ARTE[k];await i.decode();img[k]=i}})().catch(e=>console.error('Casas',e))
 for(const c of S)for(const s of c.salas)s.livre=new Set(s.w)
 const api={get ativo(){return !!casa}}
 let casa=null,emCima=false,pe={x:0,y:0},mov=null,rota=[],sentido=1,trav=null,vista=null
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
 function host(c=casa){return c.loja?Frontier.hosts.find(a=>a.shopKey===c.k):null}
 // O centro da saída (10,8) coincide com o centro da porta no mapa.
 for(const c of S){
  c.z=c.loja ? .8 : 1
  c.ox=c.x*32+16-168*c.z;c.oy=c.y*32+16-216*c.z
 }
 api.proxima=casas=>{
  vista=casa||img.salas&&S.find(c=>{
   const x=abs(p.x-c.x*32-16),y=p.y-c.y*32-16
   return x<=144&&y>=-144&&y<=76&&casas.some(h=>h.x===c.x&&h.y===c.y)
  })||null
  return vista
 }
 api.aberta=h=>vista?.x===h.x&&vista.y===h.y
 api.foco=()=>{
  if(!casa)return p
  const q=posicao()
  return {x:casa.ox+q.x*casa.z,y:casa.oy+q.y*casa.z}
 }
 api.alvo=o=>{
  if(!vista||casa)return null
  const {x,y,escada,balcao}=local(o,vista,vista.salas[0])
  if(escada||balcao||livre(x,y,vista.salas[0]))return vista
 }

 function entrar(c){
  casa=vista=c;emCima=false;sentido=p.flip?-1:1;const {en,ex}=sala()
  pe={x:ex[0],y:ex[1]};mov={x:en[0],y:en[1],p:0};rota=[];trav=null
  path=[];walkGoal=null;auto=false;target=null;pendingDir=null;p.moving=false
  // A tecla mantida na rua continua movendo o herói depois da soleira.
  for(const k of Object.keys(keys))if(!moveKeys.includes(k))delete keys[k]
  clickMark=null;notify(c.nome+(c.loja?" · E no balcão":"")+" · Esc para sair")
 }
 function sair(){
  if(!casa)return
  const c=casa;casa=null;emCima=false;mov=null;rota=[];trav=null;pendingDir=null;path=[];walkGoal=null;auto=false
  if(!startStep(p,0,1,p.c.speed))place(p,c.x,c.y+1);p.dir=0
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
  trav.tempo=min(DUR,trav.tempo+dt)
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
  if(em(ex)&&!mov)return sair()
  ir(ex[0],ex[1],sair)
 }
 api.agir=()=>{
  if(!casa||mov||trav)return
  const s=sala()
  if(em(s.s))return trocar()
  if(s.c&&em(s.c))return falar()
  if(!emCima&&(em(s.en)||em(s.ex)))return irSaida()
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
  if(casa||!img.salas||o!==p||o.step||o.dead||Frontier.huntAt(o)?.key!=='inicial')return false
  const c=S.find(c=>c.x===o.gx&&c.y===o.gy);if(!c)return false
  entrar(c);return true
 }
 api.passo=dt=>{
  if(!casa)return
  if(p.dead||p.gx!==casa.x||p.gy!==casa.y){casa=vista=mov=trav=null;rota=[];return}
  if(worldTime>noticeT)$('notice').classList.remove('show')
  if(trav)return escada(dt)
  if(!mov){
   const dir=directionInput(),d=dir.dx||dir.dy||!pendingDir?dir:pendingDir
   pendingDir=null
   if(d.dx||d.dy){rota=[];const dx=d.dx?Math.sign(d.dx):0,dy=dx?0:Math.sign(d.dy);if(livre(pe.x+dx,pe.y+dy))mov={x:pe.x+dx,y:pe.y+dy,p:0}}
   else if(rota.length)seguir()
  }
  if(!mov)return
  if(mov.x!==pe.x)sentido=Math.sign(mov.x-pe.x)
  mov.p+=dt*6.5
  if(mov.p>=1){
   pe={x:mov.x,y:mov.y};mov=null
   if(!rota.length&&!emCima&&em(casa.salas[0].ex))return sair()
   seguir()
  }
 }
 function local(o,c,s){
  const ax=(o.x-c.ox)/c.z,ay=(o.y-c.oy)/c.z,x=floor(ax/16),y=floor((ay-80)/16)
  const [sx,sy]=s.sp
  return {x,y,ax,ay,escada:ax>=sx&&ax<sx+48&&ay>=sy+8&&ay<sy+80,
   balcao:s.c&&abs(x-s.c[0])<=2&&y<s.c[1]&&y>=-2}
 }
 api.clique=(o,entrando=false)=>{
  if(!casa||trav)return
  const s=sala(),{x,y,ax,ay,escada,balcao}=local(o,casa,s)
  if(escada)return ir(...s.s,trocar)
  if(balcao)return ir(...s.c,falar)
  if(!emCima&&s.ex&&abs(x-s.ex[0])<=1&&y>=s.ex[1])return entrando||irSaida()
  if(ax<0||ax>336||ay<0||ay>230)return irSaida()
  irPerto(x,y)
 }
 function posicao(){
  if(trav){const d=degrau();return {x:pe.x*16+8+d.x,y:80+pe.y*16+8+d.y}}
  const m=mov,f=m?m.p:0
  return {x:(m?pe.x+(m.x-pe.x)*f:pe.x)*16+8,y:80+(m?pe.y+(m.y-pe.y)*f:pe.y)*16+8}
 }
 function efeito(g,[tipo,x,y]){
  const pot=tipo==='pot',lt=round((worldTime%7.2)*1e6)/1e6%7.2,fase=lt*2*PI/2.4
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),w,h)}
  for(let i=-6;i<=6;i++){const u=fase*4+i*.53,v=sin(u)+.62*sin(fase*7-i*.7)+.4*cos(fase*11+i),h=round((pot?3:6)+v*(pot?1.2:2.1)-abs(i)*.29)
   if(h>0){rect(x+i,y-h,1,h,'#d65418');rect(x+i,y-round(h*.7),1,round(h*.7),'#f69d27');if(h>3)rect(x+i,y-round(h*.32),1,round(h*.32),'#ffe87f')}}
  if(pot){for(let j=0;j<3;j++){const v=(lt/1.8+j/3)%1;rect(x-5+j*4,y-12-round(3*v),2,1,v<.5?'#dbbb5c':'#b8c788')
   g.globalAlpha=.32*sin(v*PI);for(let q=0;q<6;q++)rect(x-5+j*4+sin(fase*2+q*.7+j)*2,y-15-v*21-q,2,1,'#f5ecce');g.globalAlpha=1}}
  for(let j=0;j<4;j++){g.globalAlpha=(.09+.022*sin(fase*4))*(1-.2*j);rect(x-8-j*2,y+j*2,16+4*j,2,'#f7ae49')}
  g.globalAlpha=1
 }
 // Mesma arte e mesmos atores antes e depois de pisar na porta.
 api.desenhar=(g,c)=>{
  const andar=Number(c===casa&&emCima),id=c.d+15*andar,sl=c.salas[andar]
  g.save();g.imageSmoothingEnabled=false;g.translate(c.ox,c.oy);g.scale(c.z,c.z)
  g.drawImage(img.salas,id%5*336,floor(id/5)*256,336,256,0,0,336,256)
  for(const e of sl.e)efeito(g,e)
  const hs=!andar&&host(c)
  if(hs)RPMaps.drawShopActor(g,{id:hs.id,x:c.x,y:c.y,phase:0},hs.id==='w_hunt'?143:168,93,worldTime)
  if(!casa){g.restore();return}
  const pos=posicao(),[x0,y0,dir]=sl.sp
  g.save()
  if(trav){g.beginPath();g.rect(dir>0?x0-64:x0,y0-64,112,emCima?138:144);g.clip()}
  const andando=!!mov||!!trav,heroi={...p,appearance:costumes[p.id],x:0,y:0,moving:andando,flip:sentido<0,dir:0,action:null,dead:false}
  g.translate(round(pos.x),round(pos.y));g.scale(1/c.z,1/c.z)
  ellipse(g,0,0,13,5,"#242b2266");sprite(g,heroi,worldTime)
  g.restore()
  // Corrimão da frente por cima do herói perto da escada.
  if(img.escadas&&pos.y<y0+79&&pos.x>=x0-24&&pos.x<=x0+72){g.save();g.translate(dir>0?x0:x0+48,y0);g.scale(dir,1);g.drawImage(img.escadas,48,emCima?80:0,48,80,0,0,48,80);g.restore()}
  g.restore()
 }
 api.estado=()=>casa&&{casa:casa.nome,emCima,pe,trav:!!trav,rota:rota.length}
 return api
})()
