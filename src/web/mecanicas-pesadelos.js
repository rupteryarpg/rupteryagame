// ───────────── O que enfraquece os três chefes de pesadelo ─────────────
// Pedido do dono, 28/12/2026: "abrir um tonel que cai fogo para enfraquecer ele se nao ele nao para de ficar soltando habiliade mais rapido, girar um
// timão pra deixar o algoz do lago mais fraco se nao ele fica andando mais rapido e dano dano maior, coisas assim sabe?".
//   Algoz do Lago   timao    ficar no timão até a comporta abrir. Enquanto ninguém gira, ele anda mais depressa e bate mais forte
//   Pesadelo        tonel    derrubar os tonéis de óleo em brasa (um por herói, até três). Enquanto não caem, ele solta uma habilidade atrás da outra
//   Açougueiro      guincho  ficar na alavanca com ele embaixo da carga. Enquanto ela não cai, a serra ganha força e não desliga mais
// Quem manda é o servidor (servidor/mecanicas-pesadelos.sql, números em rupturas.json → mecanicas): onde nasce cada peça, quem chegou e até quando ele fica
// fraco, igual para o grupo inteiro. Vem em `mec`, junto com o estado da ruptura, e não custa pedido novo. Aqui se mostra, e o passo, a força e o ritmo do
// chefe mudam em cada tela pela mesma conta e pela hora do servidor. Sem `mec`, nada disto aparece e ele luta como antes.
const RPRupMec=window.RPRupMec=(()=>{
 const R=RPRuptura.G.mecanicas
// @include pesadelos-arte.js
 const arte=new Image();arte.src=PESADELOS_ARTE.src;arte.decode?.().catch(()=>{})
 const A=()=>window.RPArte,som=(...a)=>window.RPSom?.combat?.pesadelos?.mec(...a),agora=()=>RPDungeon.agora(),clamp01=v=>Math.max(0,Math.min(1,v)),calmo=matchMedia('(prefers-reduced-motion: reduce)')
 const DE={timao:'lago',tonel:'tear',guincho:'serra'}
 const COR={timao:['#58c8d8','#dcfbff'],tonel:['#ff8a2a','#ffe9a0'],guincho:['#ffb03c','#fff0b0'],certo:['#7ee06a','#e2ffc8'],furia:['#ff5a4a','#ffc0a8']}
 const DIZ={
  timao:{nome:'Comporta do lago',faz:()=>'Gire o timão para enfraquecer o Algoz!',indo:()=>'Segure o timão até a comporta abrir!',furia:'Ele anda mais rápido e bate mais forte! Gire o timão!',fraco:'O Algoz está fraco! Bata agora!',deu:'A comporta abriu e a correnteza prendeu as pernas do Algoz: bata agora.'},
  tonel:{nome:'Óleo em brasa',faz:n=>n>1?'Derrube os tonéis de fogo para enfraquecer o Pesadelo!':'Derrube o tonel de fogo para enfraquecer o Pesadelo!',indo:n=>n>1?'Isso! Agora falta cair o resto!':'Segure, o tonel está virando!',furia:'Ele ataca cada vez mais rápido! Derrube o fogo!',fraco:'O Pesadelo está fraco! Bata agora!',deu:'O fogo correu pelo chão e pegou o Pesadelo: bata agora.'},
  guincho:{nome:'Carga do guincho',faz:()=>'Fique na alavanca com o Açougueiro embaixo da carga!',indo:()=>'Espere ele entrar na marca!',furia:'A serra não para mais! Derrube a carga em cima dele!',fraco:'O Açougueiro está fraco! Bata agora!',deu:'A carga caiu em cima do Açougueiro e a serra engasgou: bata agora.'}
 }
 let M=null,C=null,y0=0,nasceu=0,vez='',grau=0,clicada=null,soou=0,junto=false,queda=null,trilhas=[],foi=false
 const chefe=()=>{const m=RPRuptura.chefe();return m&&!m.dead?m:null}
 const armada=()=>!!M?.o&&!M.f,fraco=()=>!!M?.f&&agora()<M.f,ativa=()=>!!M&&!!chefe()&&(armada()||fraco())
 const px=i=>[M.o[i][0],M.o[i][1]+y0],perto=(i,o=p)=>!o.dead&&Math.abs(o.x-px(i)[0])<=R.perto[0]&&Math.abs(o.y-px(i)[1])<=R.perto[1]
 const carga=i=>{const [x,y]=px(i);return [x+(M.o[i][0]<1024?1:-1)*C.gancho*32,y]},naMira=i=>{const m=chefe(),[x,y]=carga(i);return !!m&&Math.abs(m.x-x)<=C.zona[0]&&Math.abs(m.y-y)<=C.zona[1]}
 const anda=i=>M.c[i]?1:M.d[i]?clamp01((agora()-M.d[i])/1000/C.segura):0
 // Quantos degraus de fúria: nenhum até a folga acabar, e mais um a cada `passo`.
 const conta=()=>armada()?agora()<M.t?0:Math.min(3,1+Math.floor((agora()-M.t)/1000/R.passo)):0
 const texto=(o,t,cor,dy)=>float(o.x,o.y-dy,t,cor)

 // ───── O chefe: o passo, a força e o ritmo saem sempre dos números dele, nunca do valor já mudado ─────
 function ajusta(m){
  const b=m.cfg.antes||={dmg:m.cfg.dmg,speed:m.cfg.speed,espera:m.cfg.espera},f=fraco()&&C.fraco,q=f||C?.furia,n=f?1:grau,x=k=>1+(q?.[k]||0)*n/100
  m.cfg.dmg=Math.round(b.dmg*x('dano'));m.cfg.speed=b.speed*x('veloz');m.cfg.espera=b.espera?.map(v=>v*x('espera'));m.mecGrau=f?0:grau;m.alcanca=C?.longe&&m.mecGrau?C.longe:0
 }
 function sobe(m){
  // A pressa vale já: a espera que falta encolhe junto com o ritmo novo.
  const falta=m.nextSkill-worldTime,antes=m.cfg.espera?.[0]||1;ajusta(m);if(falta>0&&falta<30)m.nextSkill=worldTime+falta*Math.min(1,(m.cfg.espera?.[0]||1)/antes)
  if(!grau)return;A().preso('ch-furia',m,1.6+grau*.5,{some:0,surge:0});A().toca('ch-onda',m.x,m.y+4,{cor:M.k==='timao'?'agua':M.k==='tonel'?'sombra':'ambar'})
  texto(m,grau>2?'FÚRIA MÁXIMA':'FÚRIA '+'I'.repeat(grau),'#ff9a7a',112);window.RPSom?.combat?.cena?.(m,'alerta',.9);if(grau>2)treme(5)
 }
 const treme=f=>{if(!calmo.matches)samShake={born:worldTime,life:.34,amp:f/2.4}}
 function solta(m){if(!m?.cfg.antes)return;Object.assign(m.cfg,m.cfg.antes);m.mecGrau=m.alcanca=0}

 // ───── O que chega do servidor ─────
 function recebe(mec,fim){
  const z=Frontier.huntAt(p),antes=M,m=chefe();y0=z.base*32
  if(!mec||fim||!m||!DE[mec.k]){if(antes)limpa();return}
  M=mec;C=R[DE[M.k]];const id=M.k+M.n
  if(vez!==id&&M.o){// peça nova
   const primeira=!antes;vez=id;nasceu=worldTime;grau=conta();ajusta(m);clicada=null;soou=0;queda=null;trilhas=[];for(const k in lados)delete lados[k]
   if(!primeira&&armada()){for(const i of M.o.keys()){const [x,y]=px(i);A().toca('po',x,y+3);A().toca('qx-landing-dust',x,y+5,{piso:true})}som('guincho',{x:px(0)[0],y:px(0)[1]},.5,.8)}
  }
  if(antes?.o&&M.o&&antes.n===M.n)for(const i of M.o.keys())if(M.c[i]&&!antes.c[i])cumpre(i)
  if(M.f&&!antes?.f){if(antes&&antes.n===M.n&&agora()<M.f)venceu(m);else ajusta(m)}
  if(!M.f&&antes?.f){grau=0;ajusta(m)}
 }
 function cumpre(i){
  const [x,y]=px(i);if(perto(i))texto(p,M.k==='timao'?'Comporta aberta!':M.k==='tonel'?'Tonel no chão!':'Carga solta!','#c8f6a4',70)
  if(M.k==='timao')som('comporta',{x,y},1)
  else if(M.k==='tonel'){som('tonel',{x,y},1);lados[i]=virado(i);queda={...queda,[i]:worldTime};A().respingo({x:x+lado(i)*20,y:y+4},['#fffbe0','#ffd046','#ff7a1e','#7a2408'],26);A().toca('qx-landing-dust',x+lado(i)*16,y+6,{piso:true})}
  else som('guincho',{x,y},1,1.1)
 }
 function venceu(m){
  const seg=R.tonto-(R.dura-(M.f-agora())/1000),i=M.o.length-1;grau=0;ajusta(m)
  // Ele para onde está: o golpe que vinha some em toda tela, porque a hora é a mesma.
  if(seg>0){m.wind=m.bite=m.emenda=null;m.pendingHit=0;m.motorAte=0;m.route=[];m.fila=[];m.actionEnd=worldTime;m.stun=Math.max(m.stun||0,worldTime+seg);m.nextPath=m.stun;m.nextSkill=Math.max(m.nextSkill||0,m.stun+1.2);m.nextAtk=Math.max(m.nextAtk||0,m.stun+.5)}
  log(DIZ[M.k].deu,'good');texto(m,'ENFRAQUECIDO','#ffe28a',112);Frontier.limpaChao?.(m)
  const vale=()=>fraco()&&!m.dead
  if(M.k==='timao'){// a água corre da comporta até ele e prende as pernas
   const [x,y]=px(0),n=9,s=Math.sign(m.x-x)||1;for(let k=0;k<n;k++){const u=(k+.6)/n,X=x+(m.x-x)*u,Y=y+4+(m.y-y)*u;A().toca('qx-water-splash',X,Y+4,{delay:u*.55,flip:s<0});A().toca('qx-ripple',X,Y+6,{delay:u*.55,piso:true})}
   A().depois(.55,()=>{A().toca('qx-water-dive-splash',m.x,m.y+8);som('comporta',m,.45,1.2);treme(6)})
  }else if(M.k==='tonel'){// cada tonel abre um rastro de fogo até ele
   trilhas=M.o.map((_,k)=>{const [x,y]=px(k);return {a:{x:x+lado(k)*24,y:y+4},de:worldTime,dur:.5}});A().depois(.5,()=>{if(m.dead)return;A().toca('pyro-estouro',m.x,m.y-14);som('tear-queima',m,1);treme(5)})
   A().preso('pyro-arde',m,Math.max(.5,(M.f-agora())/1000),{y:0})
  }else{
   const [x,y]=carga(i);queda={de:worldTime,x,y};A().depois(.26,()=>{som('carga',{x,y},1);treme(9);A().toca('mi-racha',x,y+6,{piso:true});A().toca('mi-estouro',x,y+4);for(const s of [-1,1])A().toca('qx-landing-dust',x+s*30,y+6,{flip:s<0});A().toca('qx-forge-sparks',m.x,m.y-20)})
   A().depois(.75,()=>{if(vale())som('serra-engasga',m,1)})
  }
 }
 const lados={},lado=i=>lados[i]??=virado(i)
 const virado=i=>{const m=chefe(),[x]=px(i);return m&&m.x<x?-1:1}

 // ───── A cada passo do jogo ─────
 let gotas=0
 const passoAntes=update;update=function(dt){
  passoAntes(dt);if(!M)return;const m=chefe();if(!m||!RPDungeon.zona(Frontier.huntAt(p)?.id)){limpa();return}
  const fr=fraco(),g=conta();if(fr!==foi){foi=fr;ajusta(m)} // a fraqueza acaba na hora certa, sem esperar a resposta do servidor
  if(g!==grau){const sobeu=g>grau;grau=g;if(sobeu)sobe(m);else ajusta(m)}
  if(M.k==='guincho'){if(fraco())m.motorAte=0;else if(grau>1&&!(m.stun>worldTime))m.motorAte=Math.max(m.motorAte||0,worldTime+.4)}
  if(armada()){
   const i=M.o.findIndex((_,i)=>!M.c[i]&&perto(i)),la=i>=0;if(la!==junto){junto=la;if(la){clicada=null;window.RPWorld?.adianta?.()}}
   // A última parte: pede a resposta na hora em que a peça termina.
   if(la&&M.d[i]&&anda(i)>=1&&worldTime>soou+.3)window.RPWorld?.adianta?.()
   for(const k of M.o.keys())if(M.d[k]&&!M.c[k]&&worldTime>=soou){const [x,y]=px(k);soou=worldTime+(M.k==='timao'?.62:.5);if(M.k==='timao'){som('timao',{x,y},.95,.94+.22*anda(k));A().toca('qx-ripple',x,y+8,{piso:true})}else if(M.k==='tonel')som('guincho',{x,y},.6,1.25);else som('guincho',{x,y},.8);break}
  }else junto=false
  if(fraco()&&worldTime>gotas&&!m.dead){gotas=worldTime+.34
   if(M.k==='timao'){A().toca('qx-ripple',m.x+(m.step?-10:0),m.y+8,{piso:true});if(Math.random()<.5)A().toca('qx-water-splash',m.x+(Math.random()*36-18),m.y+8,{})}
   else if(M.k==='tonel'){A().nevoa(m.x,m.y-34,['#6a5a58','#463c40','#2c262e','#1a161e'],{n:3,raio:8,t:.8,alto:10,largo:12,sobe:32});A().respingo({x:m.x,y:m.y-8},['#fffbe0','#ffd046','#ff7a1e','#7a2408'],4)}
   else{const s=m.flip?-1:1;A().nevoa(m.x+s*10,m.y-30,['#d6cdc4','#a0968f','#6b6360','#3a3437'],{n:4,raio:8,t:.9,alto:10,largo:8,sobe:34})}}
 }

 // ───── Desenho ─────
 const H=()=>RPMecanicas
 const peca=(c,n,x,y,{gira=0,alfa=1}={})=>{const [sx,sy,w,h]=PESADELOS_ARTE.p[n];if(!arte.width)return;x=Math.round(x-w/2);y=Math.round(y-h);c.globalAlpha=alfa;if(gira<0){c.save();c.translate(x*2+w,0);c.scale(-1,1);c.drawImage(arte,sx,sy,w,h,x,y,w,h);c.restore()}else c.drawImage(arte,sx,sy,w,h,x,y,w,h);c.globalAlpha=1}
 // No chão, por baixo de todos: onde ficar, a marca da carga e o fogo que corre.
 function chao(c){
  if(!ativa())return
  if(armada())for(const i of M.o.keys()){
   const [x,y]=px(i),u=anda(i),surge=clamp01((worldTime-nasceu)*3);if(surge<=0)continue
   if(!M.c[i]){const cor=M.d[i]?COR.certo:grau?COR.furia:COR[M.k];H().miolo(c,x,y+4,46,24,cor[0],.28);H().anel(c,x,y+4,46,24,cor,false,1);if(M.d[i])H().anel(c,x,y+4,38,19,COR.certo,true,u)}
   if(M.k==='guincho'&&!M.c[i]){const [X,Y]=carga(i),ok=naMira(i),rx=C.zona[0],ry=Math.round(C.zona[1]*.62);H().miolo(c,X,Y+4,rx,ry,ok?COR.certo[0]:'#ff7a1e',.34);H().anel(c,X,Y+4,rx,ry,ok?COR.certo:COR.guincho,ok,1)}
  }
  for(const t of trilhas){const m=chefe(),u=clamp01((worldTime-t.de)/t.dur),n=Math.max(2,Math.round(Math.hypot(m.x-t.a.x,m.y-t.a.y)/22)),some=clamp01((M.f-agora())/1200);for(let k=0;k<=n*u;k++){const v=k/n,X=t.a.x+((t.fim?.x??m.x)-t.a.x)*v,Y=t.a.y+((t.fim?.y??m.y+4)-t.a.y)*v+Math.sin(k*1.9)*5;c.globalAlpha=some;fogo(c,X,Y,.6+(k%3)*.13,k);c.globalAlpha=1}if(u>=1&&!t.fim)t.fim={x:m.x,y:m.y+4}}
 }
 // Uma língua de fogo pequena, em pontos de 2 px.
 const LINGUA=['#fff3a6','#ffc23c','#ff7a1e','#c4371a','#5a1a14']
 function fogo(c,x,y,k,f){const t=Math.floor(worldTime*12)+f*5,h=Math.round((10+((t*7)%5)*2)*k);for(let j=0;j<h;j++){const v=j/h,w=Math.round((1-v)**.8*5*k+((t+j)%3===0?1:0)),s=Math.round(Math.sin(t*.9+j*.6)*v*2);for(let i=-w;i<=w;i++){c.fillStyle=LINGUA[Math.min(4,Math.round(Math.abs(i)/Math.max(1,w)*2.4+v*2))];c.fillRect(Math.round(x/2)*2+(i+s)*2,Math.round(y/2)*2-j*2,2,2)}}}
 // De pé, na ordem de profundidade dos personagens.
 function objetos(){
  if(!M?.o||!chefe())return [];const l=[],resta=M.f?(M.f-agora())/1000:9,alfa=clamp01(resta/.8);if(!ativa())return l
  for(const i of M.o.keys()){const [x,y]=px(i),s=clamp01((worldTime-nasceu)/.35),cai=Math.round((1-s)*(1-s)*-46)
   if(M.k==='timao')l.push({x,y:y-6,pinta(c){const u=M.c[i]?1:anda(i),volta=M.c[i]?Math.max(0,1.4-(worldTime-(this.fim??=worldTime)))*9:0,k=Math.floor((M.d[i]&&!M.c[i]?worldTime*14:M.c[i]?worldTime*Math.min(16,volta):0))%6;ellipse(c,x,y+1,22,6,'#0a141870');peca(c,'timao-'+((k%6)+6)%6,x,y+4+cai,{alfa:alfa*s})}})
   else if(M.k==='tonel'){const v=lado(i),t=queda?.[i]!=null?worldTime-queda[i]:9,no=M.c[i];l.push({x,y:y-2,pinta(c){ellipse(c,x+(no?v*10:0),y+1,no?26:18,6,'#14080a70');if(!no){const b=M.d[i]?Math.round(Math.sin(worldTime*38)*2):0;peca(c,'tonel',x+b,y+4+cai,{alfa:s});return}const g=clamp01(t/.22);if(g<1){peca(c,'tonel',x+v*Math.round(g*12),y+4+Math.round(g*4));return}peca(c,'tonel-deitado',x+v*12,y+6,{gira:v,alfa});c.globalAlpha=alfa;for(let k=0;k<4;k++)fogo(c,x+v*(34+k*9),y+6+(k%2)*5,.8-k*.08,k+i*3);c.globalAlpha=1}})}
   else{const [X,Y]=carga(i),t=queda?.de!=null?worldTime-queda.de:-1,u=t<0?0:clamp01(t/.26)**2,alto=112,h=alto*(1-u)+Math.round((1-s)*60),bal=t<0?Math.round(Math.sin(worldTime*1.7+i)*3+(M.d[i]?Math.sin(worldTime*40)*2:0)):0
    l.push({x,y:y-6,pinta(c){ellipse(c,x,y+1,20,6,'#120c0a70');peca(c,M.c[i]||M.d[i]?'alavanca-puxada':'alavanca',x,y+4+cai,{gira:x<X?1:-1,alfa:alfa*s})}})
    l.push({x:X,y:t>=0&&u>=1?Y-16:Y+34,pinta(c){
     if(u<1){ellipse(c,X,Y+4,18+10*(1-h/alto),6,'#120c0a80');const cy=Y-h-34;for(let k=0;k<9;k++)peca(c,'corrente',X+bal*(1-k/9),cy-66-k*22+4,{alfa:s});peca(c,'gancho',X+bal,cy,{alfa:s});peca(c,'vagonete',X+bal,cy+31,{alfa:s})}
     else{ellipse(c,X,Y-14,24,6,'#120c0a70');peca(c,'vagonete',X,Y-10,{alfa})}}})}
  }
  return l
 }
 // Por cima de tudo: a seta na borda da tela diz para que lado fica a peça.
 function metas(){if(!armada()||p.dead)return [];const l=[];for(const i of M.o.keys())if(!M.c[i]&&!M.d[i]){const [x,y]=px(i);l.push({x,y:y-30,cor:grau?COR.furia:COR[M.k],alto:M.k==='tonel'?38:50})}return l}
 function guia(c){if(armada()&&chefe())H().setas(c,metas())}

 // ───── A faixa embaixo da barra do chefe (a mesma dos chefes de sala, chefes-mecanicas.js) ─────
 const seg=v=>Math.max(0,v).toFixed(1).replace('.',',')+' s'
 function dizeres(){
  if(!ativa()||p.dead)return null;const T=DIZ[M.k];if(fraco()){const r=(M.f-agora())/1000;return [T.nome,T.fraco,seg(r),r/R.dura,'bom']}
  const n=M.o.length,feitas=M.c.filter(Boolean).length,i=M.o.findIndex((_,i)=>M.d[i]&&!M.c[i]),meu=M.o.findIndex((_,i)=>perto(i)),de=grau?'fúria '+grau+' de 3':n>1?feitas+' de '+n:''
  if(i>=0)return [T.nome,M.k==='guincho'?'Isso! A carga vai cair!':T.indo(1),seg(C.segura*(1-anda(i))),anda(i),'bom']
  const falta=grau>2?1:grau?clamp01(((agora()-M.t)/1000%R.passo)/R.passo):clamp01((M.t-agora())/1000/(C.folga||R.folga))
  return [T.nome,meu>=0&&(M.k==='guincho'||M.c[meu])?M.k==='guincho'?T.indo(1):T.indo(n):grau?T.furia:T.faz(n),de,grau?falta:falta,grau?'fim':'']
 }

 // ───── Clique na peça: o herói anda até ela (dungeon.js pergunta por alvo e ponto) ─────
 const casa=i=>{const [x,y]=px(i);return {gx:Math.floor(x/32),gy:Math.floor(y/32)}}
 function alvo(o){if(!armada()||!chefe())return false;const i=M.o.findIndex((q,i)=>{const [x,y]=px(i);return !M.c[i]&&Math.abs(o.x-x)<30&&o.y>y-58&&o.y<y+16});clicada=i<0?null:i;return i>=0}
 const ponto=()=>clicada==null||!armada()||M.c[clicada]?null:{...casa(clicada),perto:false}
 function limpa(){solta(RPRuptura.chefe());M=C=null;foi=false;vez='';grau=0;clicada=null;junto=false;queda=null;trilhas=[]}
 return {recebe,chao,objetos,guia,dizeres,alvo,ponto,limpa,ver:()=>({M,grau,fraco:fraco(),armada:armada(),perto:M?.o?M.o.map((_,i)=>perto(i)):[],px:M?.o?M.o.map((_,i)=>px(i)):[],casa,y0})}
})();
