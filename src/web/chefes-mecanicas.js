// ───────────── Mecânicas dos chefes de sala ─────────────
// O que cada chefe pede para o grupo fazer (pedido do dono, 24/12/2026: "eu quero que cada boss seja unico a sua maneira"). Quem manda é o
// servidor (servidor/chefes-mecanicas.sql, números em chefes.json): a hora de começar, onde fica cada peça, a vida dela, quem chegou a tempo
// e se deu certo. Aqui se mostra isso, igual para todos, e cada tela tira a vida só do próprio herói.
//   Grifo Real            ovos      quebre os três ovos antes que virem harpias
//   Cavaleiro sem Cabeça  almas     encoste nas almas antes que cheguem a ele
//   Minotauro             touro     fique atrás de uma coluna quando ele mirar em você
//   Medusa                gorgona   um herói em cada espelho; os outros viram de costas
//   Dragão Ancião         meteoro   todos dentro do círculo: a força se divide
//   Senhor do Abismo      pilares   um herói parado em cada pilar
//   Rainha de Vorgath     coroa     quem recebeu a coroa em brasa apaga ela num caldeirão, do outro lado da sala
// Sem `mec` na resposta (servidor antigo ou alguém da sala com a página antiga), nada disto aparece e a luta é só a dos golpes.
const RPMecanicas=window.RPMecanicas=(()=>{
 const CFG=/* @json chefes.json */null
// @include chefes-arte.js
 const arte=new Image();arte.src=CHEFES_ARTE.src;arte.decode?.().catch(()=>{})
 // Os efeitos (class-fx.js, efeitos.js) entram na página depois deste arquivo.
 let F,A
 const som=(...a)=>window.RPSom?.combat?.cena?.(...a)
 const agora=()=>window.RPWorld?.relogio?.()??Date.now(),clamp01=v=>Math.max(0,Math.min(1,v))
 const REGRA={
  w_gryphon:{k:'ovos',quem:'O Grifo está',nome:'Ninho do Grifo',como:'De tempos em tempos ele bota 3 ovos. Quebre todos antes que a casca se abra: cada ovo inteiro vira uma harpia que luta ao lado dele. Quebrou os três, o Grifo fica tonto e leva mais dano.'},
  w_rider:{k:'almas',quem:'O Cavaleiro está',nome:'Procissão das almas',como:'Almas saem dos cantos e andam até ele (uma por jogador, mais duas). Encoste em cada uma para soltar. A que chega cura o Cavaleiro e fere todo o grupo.'},
  w_minotaur:{k:'touro',quem:'O Minotauro está',nome:'Fúria do labirinto',como:'Ele escolhe um jogador e investe em linha reta. Fique com uma coluna entre você e ele: ele bate nela e fica tonto. Cada coluna aguenta uma batida só.'},
  w_medusa:{k:'gorgona',quem:'A Medusa está',nome:'Olhar de pedra',como:'Surge um espelho a cada 3 jogadores. Com alguém em cada espelho, o olhar volta para ela. Quem não estiver em um espelho deve virar de costas antes do fim, ou vira pedra.'},
  w_dragon:{k:'meteoro',quem:'O Dragão está',nome:'Estrela cadente',como:'Uma estrela cai no círculo marcado e a força dela se divide entre quem estiver dentro. Junte o grupo inteiro ali: quem fica de fora leva o golpe cheio.'},
  w_demon:{k:'pilares',quem:'O Senhor do Abismo está',nome:'Pilares do Abismo',como:'Nasce um pilar por jogador. Cada um fica parado em cima de um, todos ao mesmo tempo, por 3 segundos. Se faltar alguém, o Abismo explode e cura o Senhor.'},
  w_rainha:{k:'coroa',quem:'A Rainha está',nome:'Coroa ardente',como:'Uma coroa em brasa cai na cabeça de um jogador (uma a cada 2). Quem recebeu leva a coroa até um caldeirão, do outro lado da sala, antes que ela exploda. Todas apagadas: a Rainha fica tonta e leva mais dano.'}
 }
 const COR={ovos:['#ffd46a','#fff3b8'],almas:['#7fe0ff','#e4fbff'],touro:['#ff5a4a','#ffc0a8'],gorgona:['#ffd46a','#fff6cc'],meteoro:['#ff9a3a','#ffe9a0'],pilares:['#ff8a2a','#ffe9a0'],coroa:['#ff8a2a','#fff0b0'],certo:['#7ee06a','#e2ffc8']}
 let M=null,run=null,meu=false,y0=0,visto=null,dor=0,vez=''
 const ovos=new Map(),harpias=new Map(),toques=new Map(),pecas=[],fins=[]
 const chefe=()=>run?.mob,ativa=()=>!!M?.k&&!!run&&!chefe()?.dead,falta=()=>Math.max(0,(M.fim-agora())/1000)
 const noChao=(x,y)=>center((x-16)/32,(y-16)/32+y0/32),casaDe=(x,y)=>{const gx=Math.floor(x/32),gy=Math.floor((y+y0)/32);return center(gx,gy)}
 const ocupado=m=>!!m&&m===chefe()&&ativa()&&M.k!=='ovos'
 const eu=()=>window.RPWorld?.eu?.(),nomeDe=id=>window.RPWorld?.par?.(id)?.nick||'um aliado',corpoDe=id=>id===eu()?p:window.RPWorld?.par?.(id)?.corpo
 const lugar=o=>o===p?p:{x:o.x,y:o.y}

 // ───── Dano: uma parte da vida cheia de cada herói, para doer igual em quem tem 300 ou 9.000 de vida ─────
 // Falhar na mecânica não é golpe que se esquive ou bloqueie; o encantamento Defesa contra Elite e chefe continua valendo.
 function fere(pct){
  if(!pct||p.dead)return
  const s=window.rupteryaRPG?.stats?.(),lim=window.RPEncantos?.C.limites.firmeza||50
  danoDireto(p.maxhp*Math.min(95,pct*Salas.peso())/100*(1-Math.min(lim,s?.firmeza||0)/100),chefe())
 }
 const texto=(o,t,cor,dy=62)=>float(o.x,o.y-dy,t,cor)
 function petrifica(seg){if(p.dead)return;p.samLock=Math.max(p.samLock||0,worldTime+seg);p.nextAtk=Math.max(p.nextAtk,p.samLock);path=[];auto=false;pendingDir=walkGoal=clickMark=null;A.toca('me-pedra',0,0,{follow:p});p.presoAte=p.samLock}
 const deCostas=(o=p)=>{const m=chefe(),dx=m?m.x-o.x:0;return Math.abs(dx)<4?false:Math.sign(dx)===(o.flip?1:-1)}

 // ───── O chefe durante a mecânica ─────
 function segura(m){
  if(m.cfg.peca==='ovo'){if(m.step||m.gx!==m.home.gx||m.gy!==m.home.gy)place(m,m.home.gx,m.home.gy);m.stun=0;m.lentoAte=0;return true}
  if(m!==chefe()||!M)return false
  const resta=(M.tonto-agora())/1000
  if(resta>.05){m.wind=m.bite=null;m.stun=Math.max(m.stun||0,worldTime+Math.min(resta,6));if(!m.step)m.moving=false;if(!ocupado(m))return true}
  if(!ocupado(m))return false
  m.wind=m.bite=null;m.pendingHit=0;m.returning=false;m.route=[];m.fila=[];m.nextSkill=Math.max(m.nextSkill||0,worldTime+1.1);m.nextAtk=Math.max(m.nextAtk||0,worldTime+.9)
  if(resta<=.05)m.stun=0
  const [x,y]=M.b||CFG.centro,q=casaDe(x,y)
  if(!m.step&&(m.gx!==q.gx||m.gy!==q.gy))Frontier.vai(m,q,clamp(Math.hypot(q.x-m.x,q.y-m.y)/(M.b?760:430),.1,1.1))
  else if(!m.step&&resta<=.05)gesto(m)
  return true
 }
 // A pose de quem está juntando a força, para dar para ler de longe que não é um golpe comum.
 function gesto(m){
  m.moving=false;const alvo=M.k==='touro'?corpoDe(M.alvo):M.k==='meteoro'?noChao(M.o[0].x,M.o[0].y):null;if(alvo&&Math.abs(alvo.x-m.x)>6)m.flip=alvo.x<m.x
  if(worldTime<(m.gestoEm||0))return;const pose=RAW[m.id].anims.attack2?'attack2':'attack'
  if(M.k==='touro'){m.gestoEm=worldTime+.62;A.toca('po',m.x-(m.flip?-1:1)*16,m.y+4,{flip:!m.flip});if(!(m.seqGesto=(m.seqGesto||0)+1)%3)som(m,'alerta',.5);return}
  m.gestoEm=worldTime+(M.k==='gorgona'?1.5:2);action(m,pose,.8)
 }

 // ───── Ovos e harpias: monstros da sala que o servidor conta ─────
 function cria(e,cfg,id){
  const q=casaDe(e.x,e.y),m=Ecos.actor(id,{...cfg,hp:e.m,room:true,front:true,zone:run.z.id,ficha:'w_gryphon',boss:false,skills:[]},q.gx,q.gy)
  m.num=e.i;m.hp=e.h;m.forca=0;m.dano=0;m.voo=0;m.flip=q.x>chefe().x;monsters.push(m);return m
 }
 function poeOvo(e){
  const m=cria(e,{...MOB_TYPES.w_gryphon,peca:'ovo',name:'Ovo de Grifo',title:'Ovo de Grifo',dmg:0,xp:0,gold:0,speed:1,range:1,bar:48,labelOffset:52,hitW:22,height:40},'w_gryphon')
  m.nasceu=worldTime;m.fase0=(e.i%7)*.13;m.pinta=pintaOvo;ovos.set(e.i,m)
  A.toca('gr-plumas',m.x,m.y-20,{ate:1.1});A.toca('po',m.x,m.y+3);return m
 }
 function poeHarpia(e){
  const b=MOB_TYPES.w_harpy,m=cria(e,{...b,peca:'harpia',name:'Harpia do Grifo',title:'Harpia do Grifo',dmg:Math.max(1,Math.round(chefe().cfg.dmg*.3)),piso:chefe().cfg.piso*.45,xp:0,gold:0},'w_harpy')
  m.nextAtk=worldTime+1.2;harpias.set(e.i,m);return m
 }
 function tira(m,morre){
  if(target===m){const o=[...ovos.values()].find(v=>v!==m&&!v.dead)||[...harpias.values()].find(v=>v!==m&&!v.dead)||chefe();target=o&&!o.dead?o:null}
  if(p?.pendingHit?.m===m)p.pendingHit=null
  m.hp=0;m.dead=true;m.bite=m.wind=null;m.respawn=worldTime+1.4
  if(morre)action(m,'death',.8);else m.some=true
  fins.push({m,ate:worldTime+(morre?.9:0)})
 }
 function some(m){const l=monsters,n=l.indexOf(m);if(n>=0)l.splice(n,1)}
 function vidaDe(m,e){m.voo=0;m.hp=Math.max(1,Math.min(m.maxhp,e.h-m.dano))}
 // O golpe do herói num ovo ou numa harpia. O número é o da ficha; quem tira a vida de verdade é o servidor, com a força enviada.
 function hit(m,n,force){
  if(m.dead)return
  Armory.stars.drain(Math.min(n,m.hp));m.forca+=force;m.dano+=n;m.hp=Math.max(1,m.hp-n)
  float(m.x,m.y-(m.cfg.peca==='ovo'?46:42),'-'+n,'#ffe3ae');burst(m.x,m.y-18,m.cfg.peca==='ovo'?'#f3e2b8':'#e8b276',6)
  if(m.cfg.peca==='ovo'){m.treme=worldTime+.22;som(m,'casca',.8)}else{window.RPSom?.combat?.impact(m,true);if(!m.bite&&!m.wind)action(m,'hurt',.18)}
 }
 const bicho=i=>ovos.get(i)||harpias.get(i)
 const todas=()=>[...ovos.values(),...harpias.values()]

 // ───── Conversa com o servidor (vai e volta dentro do pedido `fight` da sala) ─────
 function pacote(){
  const l=[];for(const m of todas())if(m.forca>0&&!m.dead){l.push([m.num,Math.round(m.forca*1e4)/1e4]);m.forca=0;m.voo+=m.dano;m.dano=0}
  const t=M?.k==='almas'?[...toques].filter(([,v])=>worldTime-v<2.5).map(([i])=>i):[]
  const bando=[...harpias.values()].filter(m=>!m.dead).map(m=>[m.num,m.gx*32+16,m.gy*32+16-y0,!!m.flip])
  return {...(l.length?{pecas:l.slice(0,9)}:{}),...(t.length?{toca:t}:{}),...(meu&&bando.length?{bando}:{})}
 }
 function recebe(mec,_,r,mine){
  if(run!==r){limpa();F=window.RPOlympFX;A=window.RPArte;run=r;y0=r.z.base*32;if(r.mob.id==='w_gryphon')Sprites.load('w_harpy').catch(()=>{});prepara(r.mob.id)}
  meu=!!mine;const antes=M;M=mec&&typeof mec==='object'?mec:null
  if(!M){if(antes)limpaPecas();return}
  if(M.k&&vez!==M.k+M.n){const primeira=visto===null;vez=M.k+M.n;if(M.k!=='ovos')tiraOvos(null);comeca(primeira)}
  if(antes?.k==='almas'&&antes.n===M.n)almas(antes,M)
  const res=M.e>(visto??M.e)?M.res:null
  sincroniza(res)
  visto=M.e||0
  if(res&&agora()-res.t<5000)acaba(res)
  if(!M.k)pecas.length=0
 }
 function sincroniza(res){
  const nascem=new Set((M.mobs||[]).map(e=>e.i)),l=M.k==='ovos'?M.o:[]
  for(const e of l){if(e.h<=0){const m=ovos.get(e.i);if(m&&!m.dead)quebra(m);continue}const m=ovos.get(e.i)||poeOvo(e);vidaDe(m,e)}
  if(M.k!=='ovos')tiraOvos(nascem,res)
  for(const e of M.mobs||[]){
   const m=harpias.get(e.i)||poeHarpia(e);vidaDe(m,e)
   if(meu){if(m.wReplica)m.fila=[];m.wReplica=0}
   else{if(!window.RPWorld.mirror(m))RPLuta.vira(m);m.wReplica=performance.now()+900;const q=casaDe(e.x,e.y);if(walkable(q.gx,q.gy))RPLuta.segue(m,q.x,q.y);if(!m.step&&!m.bite)m.flip=!!e.f}
  }
  for(const [i,m] of harpias)if(!nascem.has(i)&&!m.dead){tira(m,true);window.RPSom?.combat?.impact(m,true);harpias.delete(i)}
 }
 function quebra(m){A.toca('gr-quebra',m.x,m.y+2);som(m,'quebra',1);tira(m);ovos.delete(m.num)}
 function tiraOvos(nascem){for(const [i,m] of ovos){if(nascem?.has(i)){A.toca('gr-nasce',m.x,m.y+2);tira(m);ovos.delete(i)}else quebra(m)}}
 // Uma alma solta ou que chegou aparece na hora em que o servidor conta.
 function almas(a,b){
  const l=new Map((b.k==='almas'?b.o:[]).map(e=>[e.i,e]))
  for(const e of a.o){
   if(e.a!==undefined)continue;const n=l.get(e.i),[x,y]=ondeAlma(e)
   const fim=n?n.a:b.res?.k==='almas'?(toques.has(e.i)||b.res.falta<=dor?1:0):1;if(fim===undefined)continue
   if(fim)solta(x,y);else chegou()
  }
 }
 function solta(x,y){A.toca('cv-solta',x,y+4);som({x,y},'alma',.8)}
 function chegou(){dor++;const m=chefe();A.toca('cv-cura',0,0,{follow:m});texto(m,'+'+CFG.w_rider.cura+'% de vida','#9fe0b0',104);fere(CFG.w_rider.dor)}
 const ondeAlma=e=>[e.x-e.s*Math.max(0,agora()-e.t)*CFG.w_rider.passo/1000,e.y+y0]

 // ───── Começo e fim de cada uma ─────
 function comeca(chegueiAgora){
  toques.clear();dor=0;pecas.length=0;const m=chefe(),R=REGRA[m.id]
  if(!chegueiAgora){som(m,'alerta',1);A.alerta(m,0)}
  if(M.k==='ovos')return
  Frontier.limpaChao(m) // o chão que ainda feria de um golpe anterior não pode cair em cima da peça da mecânica
  for(const e of M.o)pecas.push({e,nasceu:worldTime+(pecas.length*.08),i:e.i})
  if(M.k==='touro'||M.k==='pilares'||M.k==='gorgona'||M.k==='coroa')for(const q of pecas)A.toca('po',q.e.x,q.e.y+y0+3,{delay:q.nasceu-worldTime})
  if(M.k==='meteoro')chuvaDeBrasas()
 }
 function chuvaDeBrasas(){
  const e=M.o[0],n=M.n,vale=()=>ativa()&&M.n===n&&M.k==='meteoro',t=falta()
  for(let i=0;i<Math.floor(t);i++)A.toca('pyro-meteorito',e.x+((i*53)%150)-75,e.y+y0+((i*37)%80)-40,{bate:.9+i,flip:i%2>0,se:vale,alfa:.9})
  A.toca('pyro-meteoro',e.x,e.y+y0+6,{bate:Math.max(.7,t),se:()=>vale()||M?.res?.k==='meteoro'})
 }
 function acaba(res){
  const m=chefe(),C=CFG[m.id],mim=eu(),avisa=(t,bom)=>{if(!bom)notify(t);log(t,bom?'good':'')}// o acerto já está na faixa, com a contagem do tempo tonto
  const tonto=()=>{som(m,'tonto',1);A.atordoado(m,Math.max(.5,(M.tonto-agora())/1000));m.tontoAte=worldTime+CFG.tonto;texto(m,'VULNERÁVEL','#ffe28a',112)}
  if(res.k==='ovos'){if(res.ok){avisa('Ovos quebrados! O Grifo ficou tonto: bata agora.',1);tonto()}else avisa(res.falta===1?'Um ovo chocou! A harpia luta ao lado do Grifo.':res.falta+' ovos chocaram! As harpias lutam ao lado do Grifo.')}
  else if(res.k==='almas'){while(dor<res.falta)chegou();if(res.ok){avisa('Almas libertas! O Cavaleiro ficou tonto: bata agora.',1);tonto()}else avisa(res.falta===1?'Uma alma chegou ao Cavaleiro.':res.falta+' almas chegaram ao Cavaleiro.')}
  else if(res.k==='touro')touro(res,m,C,tonto,avisa)
  else if(res.k==='gorgona'){
   const [ox,oy]=[m.x,m.y-101];A.toca('me-onda',m.x,m.y+4);som(m,'golpe2',1)
   for(const s of [-1,1])A.mob.raio(m,s,.6)
   if(res.ok){for(const q of pecas)A.mob.reflexo(q.e.x,q.e.y+y0-46,ox,oy,.6);A.toca('me-pedra',0,0,{follow:m});avisa('O olhar voltou para a Medusa: ela ficou presa na pedra! Bata agora.',1);tonto()}
   else if(res.quem?.includes(mim)){A.toca('aco-escudo',p.x,p.y);texto(p,'Protegido pelo espelho','#ffe28a')}
   else if(!p.dead&&deCostas())texto(p,'Você não olhou!','#c8f0a0')
   else if(!p.dead){fere(C.dor);petrifica(C.pedra);avisa('Você olhou para a Medusa e virou pedra.')}
  }
  else if(res.k==='meteoro'){
   const e=pecas[0]?.e;if(e){A.toca('dr-explosao',e.x,e.y+y0+4);A.toca('dr-anel',e.x,e.y+y0+4);samShakeDe(9)}som(m,'golpe2',1.1)
   const dentro=res.quem?.includes(mim);fere(dentro?res.dentro:res.fora);if(!dentro&&!p.dead)texto(p,'Fora do círculo!','#ff9a7a')
   if(res.ok){avisa('A estrela se dividiu entre todos! O Dragão ficou sem fôlego: bata agora.',1);tonto()}else avisa(res.quem?.length?'Faltou gente no círculo: a estrela caiu mais forte.':'Ninguém no círculo: a estrela caiu em cheio.')
  }
  else if(res.k==='coroa'){
   // res.quem: quem ainda estava com a coroa quando o tempo acabou.
   if(res.ok){avisa('Coroas apagadas! A Rainha ficou tonta: bata agora.',1);tonto();return}
   samShakeDe(9);som(m,'golpe2',1.1);for(const id of res.quem||[]){const o=corpoDe(id);if(o){const q=lugar(o);A.toca('de-explosao',q.x,q.y+4,{bate:.03});A.toca('dr-anel',q.x,q.y+4)}}
   const minha=res.quem?.includes(mim);if(!res.quem?.length)return avisa('A coroa se apagou com quem caiu.');fere(C.dor[minha?0:1]);avisa(minha?'A coroa explodiu na sua cabeça: leve até o caldeirão.':'Uma coroa explodiu: faltou chegar ao caldeirão.')
  }
  else if(res.k==='pilares'){
   for(const q of pecas)A.toca(res.ok?'de-feixe':'de-explosao',q.e.x,q.e.y+y0+4,res.ok?{}:{bate:.05})
   if(res.ok){avisa('Pilares selados! O Senhor do Abismo ficou tonto: bata agora.',1);tonto()}
   else{samShakeDe(9);som(m,'golpe2',1.1);A.toca('de-implode',m.x,m.y);A.toca('cv-cura',0,0,{follow:m});texto(m,'+'+C.cura+'% de vida','#9fe0b0',104);fere(C.dor);avisa(pecas.length>1?'O Abismo explodiu: faltou alguém em um pilar.':'O Abismo explodiu: fique parado no pilar até o fim.')}
  }
 }
 function touro(res,m,C,tonto,avisa){
  const [ax,ay]=res.de,[bx,by]=res.ate,t=Math.hypot(bx-ax,by-ay)/760,s=Math.sign(bx-ax)||1;m.flip=s<0
  som(m,'golpe2',1.1);for(let i=0;i<5;i++)A.toca('po',ax+(bx-ax)*i/5,ay+y0+4+(by-ay)*i/5,{delay:t*i/5,flip:s<0})
  A.toca('mi-chifre',0,-6,{follow:m,...F.gira(bx-ax,by-ay)})
  if(res.ok){
   const q=pecas.find(v=>v.i===res.col);if(q){q.quebra=worldTime+t;q.e.a=1}
   A.depois(t,()=>{A.toca('mi-estouro',bx+s*30,by+y0+6);A.toca('mi-racha',bx+s*20,by+y0+5);samShakeDe(8);tonto();avisa('Ele bateu na coluna e ficou tonto: bata agora.',1)});return
  }
  // Só pega quem ainda está no caminho quando ele passa.
  A.depois(t*.85,()=>{
   if(p.dead)return;const vx=bx-ax,vy=by-ay,n=vx*vx+vy*vy||1,px=p.x-ax,py=p.y-y0-ay,u=clamp01((px*vx+py*vy)/n),d=Math.hypot(px-vx*u,(py-vy*u)*1.2);if(d>40)return
   A.toca('aco-golpe',p.x,p.y-20,{flip:s<0});samShakeDe(8);fere(C.dor[res.alvo===eu()?0:1]);Frontier.leva(p.gx+s*4,p.gy,.3)
  });avisa('Nada segurou a investida. Use uma coluna!')
 }
 const samShakeDe=f=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)samShake={born:worldTime,life:.34,amp:f/2.4}}
 // As folhas dos efeitos desta mecânica ficam prontas antes dela.
 const USA={w_gryphon:['gr-ovo','gr-ovo1','gr-ovo2','gr-quebra','gr-nasce','mb-arranha'],w_rider:['cv-alma','cv-solta','cv-cura'],w_minotaur:['mi-estouro','mi-racha','mi-chifre'],w_medusa:['me-olhar','me-pedra','me-onda','aco-escudo'],w_dragon:['dr-explosao','dr-anel','pyro-meteoro','pyro-meteorito'],w_demon:['de-runa','de-feixe','de-implode','de-explosao','cv-cura'],w_rainha:['de-explosao','dr-anel','pyro-arde','aco-escudo']}
 const prepara=id=>window.RPFolhas?.pede([...(USA[id]||[]),'po','atordoado'])

 // ───── Desenho no chão e entre os personagens ─────
 const laco=(c,n,x,y,o={},fase=0)=>F.sprite(c,n,Math.floor((worldTime+fase)*50)%F.efeitos[n].n,x,y,o)
 const peca=(c,n,x,y,{corta=0,flip}={})=>{const [sx,sy,w,h]=CHEFES_ARTE.p[n],k=Math.round(h*corta);if(!arte.width||h-k<1)return;x=Math.round(x-w/2);y=Math.round(y-h);c.drawImage(arte,sx,sy+k,w,h-k,x,y+k,w,h-k)}
 // Corrente de elos entre dois pontos; folga em casas de barriga no meio. Também serve ao golpe do Minotauro (efeitos-chefes.js).
 function elos(c,ax,ay,bx,by,folga=0){
  const [sx,sy,w,h]=CHEFES_ARTE.p.elo,d=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.round(d/11));if(!arte.width)return
  const em=u=>[ax+(bx-ax)*u,ay+(by-ay)*u+Math.sin(u*Math.PI)*folga*9]
  for(let k=0;k<n;k++){const [x,y]=em((k+.5)/n),[x1,y1]=em(k/n),[x2,y2]=em((k+1)/n);c.save();c.translate(Math.round(x),Math.round(y));c.rotate(Math.round(Math.atan2(y2-y1,x2-x1)*12/Math.PI)*Math.PI/12);if(k%2)c.scale(1,.55);c.drawImage(arte,sx,sy,w,h,-w/2,-h/2,w,h);c.restore()}
 }
 // O espelho erguido por cima da cabeça de quem o segura, com o brilho girando em volta.
 function erguido(c,x,y){
  const [sx,sy,w]=CHEFES_ARTE.p.espelho,k=Math.floor(worldTime*10);if(!arte.width)return
  for(let i=0;i<8;i++){const a=i*Math.PI/4+k*.12,r0=17,r1=i%2?22:27;c.fillStyle=i%2?'#ffd46a':'#fff6cc';for(let r=r0;r<=r1;r+=2)c.fillRect(Math.round((x+Math.cos(a)*r)/2)*2-1,Math.round((y+Math.sin(a)*r)/2)*2-1,2,2)}
  c.drawImage(arte,sx,sy,w,28,Math.round(x-w/2),Math.round(y-14),w,28)
  if(k%12<3){c.fillStyle='#ffffff';c.fillRect(x-9+k%12*6,y-9,2,18)}
 }
 // Anel no chão, ponto a ponto: "é aqui que se fica". Os traços giram; cheio, ele fecha.
 function anel(c,x,y,rx,ry,[cor,claro],cheio,u=1){
  const n=Math.round(Math.PI*(rx+ry)/2),k0=Math.floor(worldTime*9);x=Math.round(x);y=Math.round(y)
  for(let pass=0;pass<2;pass++)for(let k=0;k<n;k++){
   if(!cheio&&(k+k0)%12>=8)continue;const a=k/n*Math.PI*2-Math.PI/2,px=x+Math.round(Math.cos(a)*rx/2)*2,py=y+Math.round(Math.sin(a)*ry/2)*2
   c.fillStyle=pass?k/n<=u?(k+k0)%6<2?claro:cor:'#3a3444':'#0c0a12';pass?c.fillRect(px-1,py-1,2,2):c.fillRect(px-2,py-2,4,4)
  }
 }
 const miolos=new Map()
 function miolo(c,x,y,rx,ry,cor,alfa){
  const id=rx+'|'+ry+'|'+cor;let v=miolos.get(id)
  if(!v){v=document.createElement('canvas');v.width=rx*2;v.height=ry*2;const g=v.getContext('2d');g.fillStyle=cor;for(let j=0;j<ry;j++)for(let i=0;i<rx;i++){const d=Math.hypot((i*2+1-rx)/rx,(j*2+1-ry)/ry);if(d<.97&&(d>.72?(i+j)%2===0:d>.4?(i%2===0&&j%2===0):(i%4===0&&j%2===(i/4)%2)))g.fillRect(i*2,j*2,2,2)}miolos.set(id,v)}
  c.globalAlpha*=alfa;c.drawImage(v,Math.round(x-rx),Math.round(y-ry));c.globalAlpha=1
 }
 // Desenhado por baixo de todos (game.js → render).
 function chao(c){
  if(!ativa())return;const m=chefe(),t=falta(),pisca=t<3&&Math.floor(worldTime*8)%2
  if(M.k==='meteoro'){
   const e=M.o[0],y=e.y+y0,C=CFG.w_dragon,cheio=(M.c||0)>0,u=clamp01(1-t/C.seg);miolo(c,e.x,y,C.rx,C.ry,'#ff6a1c',.35+.4*u)
   const r=.25+.75*u,hh=Math.round(C.ry*.6*r/2);c.fillStyle='#14060a88';for(let j=-hh;j<=hh;j++){const w=Math.round(Math.sqrt(Math.max(0,1-j*j/(hh*hh+1)))*C.rx*.62*r/2)*2;c.fillRect(e.x-w,y+j*2,w*2,2)}
   anel(c,e.x,y,C.rx,C.ry,pisca?['#ffe9a0','#fff']:COR.meteoro,cheio,1);anel(c,e.x,y,C.rx*(1-u*.72),C.ry*(1-u*.72),['#ff5a2a','#ffd08a'],false)
  }else if(M.k==='pilares'){
   for(const e of M.o){const y=e.y+y0;laco(c,'de-runa',e.x,y+4,{},e.i*.3);anel(c,e.x,y+2,30,20,e.c?COR.certo:COR.pilares,!!e.c)}
  }else if(M.k==='gorgona'){
   for(const e of M.o)anel(c,e.x,e.y+y0+2,40,25,e.c?COR.certo:COR.gorgona,!!e.c)
  }else if(M.k==='coroa'){
   for(const e of M.o)anel(c,e.x,e.y+y0+4,46,24,e.c?COR.certo:COR.coroa,!!e.c)
  }else if(M.k==='touro'&&M.b&&!M.pausa)trilha(c,t)
 }
 // A investida: da frente do Minotauro até quem ele mira. Verde quando uma coluna segura.
 function investida(){
  const a={x:M.b[0],y:M.b[1]+y0},o=corpoDe(M.alvo);if(!o)return null;const q=lugar(o),vx=q.x-a.x,vy=q.y-a.y,d=Math.max(1,Math.hypot(vx,vy)),x=vx/d,y=vy/d;let col=null,ate=d+60
  for(const v of M.o){if(v.a)continue;const ex=v.x-a.x,ey=v.y+y0-a.y,f=ex*x+ey*y;if(f>20&&f<d+10&&Math.abs(ex*y-ey*x)<=36&&(!col||f<ate)){col=v;ate=f}}
  return {a,x,y,ate:col?ate-26:ate,col,alvo:o}
 }
 function trilha(c,t){
  const v=investida();if(!v)return;const [cor,claro]=v.col?COR.certo:COR.touro,u=clamp01(1-t/CFG.w_minotaur.seg),n=Math.floor(v.ate/4),anda=Math.floor(worldTime*16),L=20,pisca=t<1.6&&Math.floor(worldTime*9)%2
  const em=(k,j)=>[Math.round((v.a.x+v.x*k*4-v.y*j)/2)*2,Math.round((v.a.y+v.y*k*4+v.x*j*.8)/2)*2]
  // Miolo em xadrez, que enche na direção de quem está na mira.
  c.fillStyle=cor;c.globalAlpha=pisca?.75:.5;for(let k=8;k<n;k++)for(let j=-L+4;j<L-2;j+=4)if((k+(j>>2))%2===0||k/n<=u){const [x,y]=em(k,j);c.fillRect(x,y,2,2)}
  c.globalAlpha=1;for(const [w,f] of [[8,'#0c0a12'],[4,cor]])for(const q of [-1,1])for(let k=8;k<n;k++){const [x,y]=em(k,q*L);c.fillStyle=w===4&&k/n<=u?claro:f;c.fillRect(x-w/2+1,y-w/2+1,w,w-2)}
  for(let k=16+anda%14;k<n-4;k+=14)for(const [w,f] of [[8,'#0c0a12'],[4,claro]])for(let j=-12;j<=12;j+=2){const [x,y]=em(k-Math.abs(j)*.45,j);c.fillStyle=f;c.fillRect(x-w/2+1,y-w/2+1,w,w)}
 }
 function pintaOvo(c){
  const m=this,t=falta(),v=m.hp/m.maxhp,n=v<.38||t<3.2?'gr-ovo2':v<.72||t<7.5?'gr-ovo1':'gr-ovo',x=m.x+(worldTime<m.treme?(Math.floor(worldTime*40)%2?2:-2):0),y=m.y+4
  laco(c,n,x,y,{tras:true},m.fase0);laco(c,n,x,y,{},m.fase0)
  RPInterface.barra(c,Math.round(m.x-16),Math.round(m.y-44),32,v,'elite')
  if(target===m){c.fillStyle='#ffe28a';for(const s of [-1,1])for(const k of [-1,1]){c.fillRect(Math.round(m.x+s*19)-(s>0?5:0),Math.round(m.y-14+k*17),6,2);c.fillRect(Math.round(m.x+s*19)-(s>0?1:0),Math.round(m.y-14+k*17)-(k>0?4:0),2,6)}}
 }
 // Peças de pé, na ordem de profundidade dos personagens.
 function objetos(){
  if(!run)return [];const l=[]
  if(ativa()){
   if(M.k==='almas')for(const e of M.o){
    const [x,y]=ondeAlma(e);if(e.a!==undefined||agora()<e.t-500||toques.has(e.i)&&worldTime-toques.get(e.i)<1.4)continue
    l.push({x,y,pinta(c){c.globalAlpha=clamp01((agora()-e.t+500)/500);ellipse(c,x,y,9,4,'#1a24406e');laco(c,'cv-alma',x,y+2,{flip:e.s>0},e.i*.21);c.globalAlpha=1}})
   }
   else if(M.k==='touro')for(const q of pecas){const e=M.o.find(v=>v.i===q.i)||q.e,x=e.x,y=e.y+y0,caiu=(e.a||q.e.a)&&worldTime>=(q.quebra||0);l.push({x,y:y+3,pinta(c){const s=clamp01((worldTime-q.nasceu)/.35);if(s<=0)return;if(!caiu)ellipse(c,x,y+3,20,7,'#14101a70');peca(c,caiu?'coluna-quebrada':'coluna',x,y+8+(1-s)*30,{})}})}
   else if(M.k==='gorgona')for(const e of M.o){const x=e.x,y=e.y+y0-9;l.push({x,y,pinta(c){ellipse(c,x,y+1,18,6,'#14101a60');peca(c,'espelho',x,y+4)}});if(e.c)l.push({x,y:y+12,pinta(c){erguido(c,x,y-34+Math.round(Math.sin(worldTime*4)*2))}})}
   else if(M.k==='coroa'){
    for(const e of M.o){const x=e.x,y=e.y+y0;l.push({x,y,pinta(c){ellipse(c,x,y+2,26,8,'#140c0a70');peca(c,e.c?'caldeirao-cheio':'caldeirao',x,y+7);if(e.c)peca(c,'coroa',x,y-20+Math.round(Math.sin(worldTime*3)*1.5))}})}
    // A coroa na cabeça de quem recebeu: treme e acende mais quando o tempo aperta.
    for(const id of M.marca||[]){const o=corpoDe(id);if(!o||o.dead)continue;const q=lugar(o),aperta=falta()<2.4;l.push({x:q.x,y:q.y+1,pinta(c){const x=q.x+(aperta?Math.floor(worldTime*30)%3-1:0),y=q.y-66+Math.round(Math.sin(worldTime*6)*1.5)/* acima do nome e da barra */;laco(c,'pyro-arde',x,y-4,{});peca(c,'coroa',x,y)}})}
   }
   else if(M.k==='pilares'){const u=clamp01(cargaPilares());for(const e of M.o){const x=e.x,y=e.y+y0-12;l.push({x,y,pinta(c){ellipse(c,x,y+1,18,6,'#0e081870');peca(c,'pilar',x,y+4);const k=e.c?.16+.84*u:u*.5;if(k>0)peca(c,'pilar-aceso',x,y+4,{corta:1-k})}})}}
  }
  return l
 }
 const cargaPilares=()=>{const cheio=M.o.every(e=>e.c);return ((M.c||0)+(cheio?Math.min(500,Math.max(0,agora()-(M.ult||agora()))):0))/1000/CFG.w_demon.segura}

 // ───── Por cima de tudo: onde ir (setas na borda da tela) e quem está na mira ─────
 function metas(){
  if(!ativa()||p.dead)return []
  if(M.k==='ovos')return [...ovos.values()].filter(m=>!m.dead).map(m=>({x:m.x,y:m.y-20,cor:COR.ovos}))
  if(M.k==='almas')return M.o.filter(e=>e.a===undefined&&agora()>=e.t&&!toques.has(e.i)).map(e=>{const [x,y]=ondeAlma(e);return {x,y:y-20,cor:COR.almas}})
  if(M.k==='touro'){if(M.alvo!==eu()||M.pausa)return [];return M.o.filter(e=>!e.a).map(e=>({x:e.x,y:e.y+y0-50,cor:COR.certo}))}
  if(M.k==='meteoro')return [{x:M.o[0].x,y:M.o[0].y+y0,cor:COR.meteoro,chega:80}]
  if(M.k==='coroa'&&!M.marca?.includes(eu()))return []
  return M.o.filter(e=>!e.c).map(e=>({x:e.x,y:e.y+y0-30,cor:COR[M.k],alto:M.k==='pilares'?58:42}))
 }
 function seta(c,x,y,dx,dy,cor){// triângulo de blocos de 2 px, com contorno
  const pontos=[];for(let a=0;a<7;a++)for(let b=-a;b<=a;b++)pontos.push([-a,b])
  for(const [o,q] of [[1,'#0c0a12'],[0,cor]])for(const [a,b] of pontos){c.fillStyle=q;const X=Math.round((x+(dx*a*2-dy*b*1.4))/2)*2,Y=Math.round((y+(dy*a*2+dx*b*1.4))/2)*2;o?c.fillRect(X-2,Y-2,6,6):c.fillRect(X,Y,2,2)}
 }
 function guia(c){
  if(!ativa())return;setas(c,metas());const quica=Math.round(Math.sin(worldTime*7)*3)
  if(M.k==='touro'&&!M.pausa){const o=corpoDe(M.alvo);if(o){const q=lugar(o);seta(c,q.x,q.y-58+quica,0,1,'#ff4a3a');if(o===p){c.font='16px Jersey,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1c0808';c.strokeText('NA MIRA',p.x,p.y-76+quica);c.fillStyle='#ffb09a';c.fillText('NA MIRA',p.x,p.y-76+quica)}}}
 }
 // Uma seta em cima de cada peça à vista e, para as que estão fora da tela, na borda, com a distância. Serve também a mecanicas-pesadelos.js.
 function setas(c,l){
  const L=camera.drawX,T=camera.drawY,W=viewport.width,H=viewport.height,quica=Math.round(Math.sin(worldTime*7)*3)
  for(const q of l){
   if(q.x>L+20&&q.x<L+W-20&&q.y>T+20&&q.y<T+H-20){if(q.alto)seta(c,q.x,q.y-q.alto+quica+14,0,1,q.cor[1]);continue}
   const cx=L+W/2,cy=T+H*.52,a=Math.atan2(q.y-cy,q.x-cx),k=Math.min((W/2-34)/Math.max(.01,Math.abs(Math.cos(a))),(H*.36)/Math.max(.01,Math.abs(Math.sin(a)))),x=cx+Math.cos(a)*(k+quica),y=cy+Math.sin(a)*(k+quica)
   seta(c,x,y,Math.cos(a),Math.sin(a),q.cor[0]);const n=Math.round(Math.hypot(q.x-p.x,q.y-p.y)/32)+' casas';c.font='14px Jersey,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#120e18';const tx=clamp(x-Math.cos(a)*30,L+34,L+W-34),ty=y-Math.sin(a)*22+4;c.strokeText(n,tx,ty);c.fillStyle='#fff4d8';c.fillText(n,tx,ty)
  }
 }

 // ───── Faixa embaixo da barra do chefe: nome, o que fazer e quanto tempo falta (visual em interface.css) ─────
 const faixa=document.createElement('div');faixa.id='rp-mec';faixa.hidden=true;faixa.setAttribute('role','status');faixa.innerHTML='<b></b><span></span><i><u></u></i><small></small>'
 const poe=(e,t)=>{if(e.textContent!==t)e.textContent=t}
 function dizeres(){
  const n=M.o.length,t=falta()
  if(M.k==='ovos'){const v=ovos.size;return ['Quebre os ovos antes que nasçam harpias!',(3-v)+' de 3 quebrados',t/CFG.w_gryphon.seg]}
  if(M.k==='almas'){const v=M.o.filter(e=>e.a===1).length,f=M.o.filter(e=>e.a===undefined).length;return ['Encoste nas almas antes que cheguem ao Cavaleiro!',v+' soltas, faltam '+f,(M.fim-agora())/(M.fim-M.t0)]}
  if(M.k==='touro'){
   if(M.pausa)return [M.vez>=M.de?'Ele está sem fôlego!':'Ele vai escolher outro alvo…','investida '+M.vez+' de '+M.de,0]
   const v=investida(),mim=M.alvo===eu();return [mim?v?.col?'Isso! Fique aí, atrás da coluna!':'Ele mira VOCÊ! Vá para trás de uma coluna!':'Ele mira '+nomeDe(M.alvo)+'! Saia do caminho!','investida '+M.vez+' de '+M.de,(M.fim-agora())/(M.fim-M.t0)]
  }
  if(M.k==='gorgona'){const c=M.o.filter(e=>e.c).length,noEspelho=M.o.some(e=>Math.abs(p.x-e.x)<=54&&Math.abs(p.y-y0-e.y)<=38);return [noEspelho?'Segure o espelho até o fim!':c<n?'Fique em um espelho ou vire de costas!':deCostas()?'Isso! Continue de costas!':'Vire de costas para ela!',c+' de '+n+(n>1?' espelhos':' espelho'),t/CFG.w_medusa.seg]}
  if(M.k==='meteoro'){const C=CFG.w_dragon,e=M.o[0],d=Math.hypot((p.x-e.x)/C.rx,(p.y-y0-e.y)/C.ry)<=1;return [d?'Fique no círculo com o grupo!':'Entre no círculo! Juntos, dói menos.',(M.c||0)+(M.c===1?' dentro':' dentro'),t/C.seg]}
  if(M.k==='coroa'){const m=M.marca||[],c=M.o.filter(e=>e.c).length;return [m.includes(eu())?'A coroa vai explodir! Leve até um caldeirão!':m.length===1?nomeDe(m[0])+' está com a coroa! Abra caminho.':m.length?'As coroas vão para os caldeirões! Abra caminho.':'Coroas apagadas!',c+' de '+n+(n>1?' apagadas':' apagada'),t/CFG.w_rainha.seg]}
  const c=M.o.filter(e=>e.c).length;return [n>1?'Um herói parado em cada pilar!':'Fique parado no pilar!',c===n?'Segurem! '+Math.max(0,(1-cargaPilares())*3).toFixed(1).replace('.',',')+' s':c+' de '+n+' pilares',t/CFG.w_demon.seg]
 }
 function pintaFaixa(){
  const v=$('view');if(v&&faixa.parentElement!==v)v.append(faixa)
  const m=chefe(),tonto=M&&run&&!m?.dead&&M.tonto>agora()+50&&!(M.k&&M.k!=='touro'),on=!p.dead&&(ativa()||tonto)
  if(faixa.hidden===on){faixa.hidden=!on;document.body.classList.toggle('rp-com-mec',on)}
  if(!on)return;const [nome,diz,barra,estado]=faixa.children,R=REGRA[m.id];let d
  if(!ativa()||tonto&&M.pausa){const r=(M.tonto-agora())/1000;d=[R.quem+(R.k==='gorgona'||R.k==='coroa'?' tonta':' tonto')+'! Bata agora: +'+CFG.vulneravel+'% de dano',r.toFixed(1).replace('.',',')+' s',r/CFG.tonto];faixa.className='bom'}
  else{d=dizeres();faixa.className=falta()<3?'fim':''}
  poe(nome,R.nome);poe(diz,d[0]);poe(estado,d[1]);barra.firstChild.style.width=clamp01(d[2])*100+'%'
 }

 // Fora da sala, a mesma faixa diz a mecânica dos chefes de pesadelo: [nome, o que fazer, estado, quanto da barra, classe] ou nada.
 function pintaFora(d){
  const v=$('view');if(v&&faixa.parentElement!==v)v.append(faixa);if(faixa.hidden===!!d){faixa.hidden=!d;document.body.classList.toggle('rp-com-mec',!!d)}
  if(!d)return;const [nome,diz,barra,estado]=faixa.children;if(faixa.className!==d[4])faixa.className=d[4];poe(nome,d[0]);poe(diz,d[1]);poe(estado,d[2]);barra.firstChild.style.width=clamp01(d[3])*100+'%'
 }

 // ───── A cada passo do jogo ─────
 const antes=update;update=function(dt){
  antes(dt);if(!run){pintaFora(window.RPRupMec?.dizeres());return}
  if(fins.length){const ja=fins.filter(f=>worldTime>=f.ate);if(ja.length){for(const f of ja){some(f.m);if(f.m.id==='w_harpy')harpias.delete(f.m.num)}fins.splice(0,fins.length,...fins.filter(f=>worldTime<f.ate))}}
  if(ativa()&&M.k==='almas'&&!p.dead)for(const e of M.o){
   if(e.a!==undefined||agora()<e.t||toques.has(e.i)&&worldTime-toques.get(e.i)<1.4)continue;const [x,y]=ondeAlma(e)
   if(Math.abs(p.x-x)<=44&&Math.abs(p.y-y)<=40){toques.set(e.i,worldTime);solta(x,y);window.RPWorld?.adianta?.()}
  }
  pintaFaixa()
 }
 // De costas para a Medusa no fim do olhar: o ataque automático viraria o herói para ela de novo.
 const bate=attack;attack=function(){if(ativa()&&M.k==='gorgona'&&falta()<3.4&&(target===chefe()||!target)&&deCostas())return false;return bate()}

 function limpaPecas(){for(const m of todas())some(m);for(const f of fins)some(f.m);ovos.clear();harpias.clear();toques.clear();pecas.length=fins.length=0;vez='';visto=null;dor=0}
 function limpa(){limpaPecas();M=null;run=null;meu=false;faixa.hidden=true;document.body.classList.remove('rp-com-mec')}
 return {elos,anel,miolo,setas,segura,ocupado,recebe,pacote,hit,bicho,objetos,limpa,chao,guia,deCostas,como:id=>REGRA[id],estado:()=>({M,meu,ovos,harpias,toques,pecas}),CFG}
})()
