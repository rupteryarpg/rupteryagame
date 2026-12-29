// Simulador das lutas de chefe de sala e de Eco: o jogo de verdade (golpes, passos, defesa, poções, habilidades), sem desenhar e com o relógio
// acelerado, para medir a dificuldade sem esperar a luta. Rode `node build.cjs` antes; usa um banco local descartável só para abrir a página.
//   node ferramentas/simula-chefes.cjs [opções]
//     modo=sala|eco  chefe=w_gryphon,…|todos  classe=glad,…|quatro|todas  nivel=75,150,200  grupo=1,2,5  kit=bom|topo  jeito=bem|medio|parado  n=lutas por linha
//   modo=aviso: para cada habilidade, quanto sobra do aviso para um herói a 94 px/s (o Viking) que já está perto do chefe, em cada casa em volta dele.
//   heroi=arquivo.json (no lugar de classe, nivel e kit): um herói com peças próprias, {classe, level, eq, sk, joias, graus}. Dado de conta de verdade fica fora do Git.
//   POCAO='{"ligado":false}' troca os números da poção de vida (calibragem.json, pocao)
//   REGRAS='{"salas":{…},"chefes":{…},"eco":{…}}' troca números só na simulação · DETALHE=1 mostra o dano por golpe · JSON=1
// kit bom: melhor peça de cada espaço até o nível, forja +7, encantamento Raro e uma jóia Média. topo: +10, encantamento Lendário e duas jóias Grandes
//   (nas defesas, uma contra o elemento do chefe; Defesa contra Elite e chefe só na armadura) e uma peça Eco desperta. jeito bem: reage em 0,35 s e erra pouco; medio: 0,7 s e erra mais; parado: nunca sai do lugar.
// O que é medido: tudo o que acontece com o herói desta tela. O que é estimado: os aliados do grupo. Eles são alvos do chefe, ficam em volta dele,
// cumprem a parte deles nas mecânicas e somam, cada um, o mesmo dano por segundo do herói medido; não morrem. A rede não entra (na vida real, some ~0,1 s).
// As mecânicas são as contas de servidor/chefes-mecanicas.sql, refeitas aqui em JavaScript.
'use strict'
const fs=require('node:fs'),path=require('node:path'),{iniciar}=require('../servidor/teste/jogo.cjs')
const A=Object.fromEntries(process.argv.slice(2).map(a=>a.split('='))),E=process.env,lista=(k,d)=>(A[k]||d).split(',')
const CHEFES=['w_gryphon','w_rider','w_minotaur','w_medusa','w_dragon','w_demon','w_rainha'],TODAS=['glad','cent','arch','dwarf','mage','pyro','monk','clerig','viking']
const modo=A.modo||'sala',chefes=!A.chefe||A.chefe==='todos'?CHEFES:lista('chefe'),classes=A.classe==='todas'?TODAS:!A.classe||A.classe==='quatro'?['glad','arch','mage','clerig']:lista('classe')
const HEROI=A.heroi?JSON.parse(fs.readFileSync(A.heroi,'utf8')):null;if(HEROI)classes.splice(0,9,HEROI.classe)
const base=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'..',f),'utf8')),R=E.REGRAS?JSON.parse(E.REGRAS):{},CH={...base('chefes.json'),...(R.chefes||{})}
for(const id of CHEFES)if(R.chefes?.[id])CH[id]={...base('chefes.json')[id],...R.chefes[id]}

/* global p:writable,path:writable,auto:writable,target:writable,walkGoal:writable,worldTime,classes,monsters,floaters:writable,particles:writable */
function dentro(){// roda uma vez na página: monta as funções da simulação
 const $id=x=>document.getElementById(x),DIRS=[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]],fora=['bag','loot','extra']
 let agoraMs=()=>Math.round(worldTime*1000);window.requestAnimationFrame=()=>0;RPWorld.live=()=>false;RPWorld.relogio=agoraMs;RPWorld.eu=()=>'eu';RPWorld.mirror=()=>false;notify=()=>{};log=()=>{};render=()=>{};updateUI=()=>{};float=()=>{};burst=()=>{}
 for(const k of ['toca','alerta','atordoado','raro','pocao'])if(RPArte[k])RPArte[k]=()=>{};for(const k in RPArte.mob)if(typeof RPArte.mob[k]==='function'&&!['depois'].includes(k)){const f=RPArte.mob[k];RPArte.mob[k]=function(){try{return f.apply(this,arguments)}catch{return undefined}}}
 window.RPSom=undefined
 const ordem={};let seq=0;window.__peso=Salas.peso
 function veste(classe,nivel,kit,el){
  if(typeof kit==='object'){selectClass(classes.findIndex(c=>c.id===classe),false);p.level=nivel;p.joias=structuredClone(kit.joias||{});p.graus={...kit.graus};p.stardust={dust:0,marks:{},start:0,tag:null,revision:0};rupteryaRPG.stats();rupteryaRPG.restore({equipment:kit.eq,bag:[],starKeys:{equipment:kit.sk||{},bag:{}}});rupteryaRPG.recalculate?.();return pronto()}
  selectClass(classes.findIndex(c=>c.id===classe),false);p.level=nivel;p.joias={};p.graus={};const keys={},eq={},topo=kit==='topo',forja=topo?10:7,J=RPJoias.C?.cores||{}
  const chave=JSON.stringify([classe,Math.min(nivel,75)]);let base=ordem[chave]
  if(!base){base={};rupteryaRPG.stats();for(let volta=0;volta<2;volta++)for(const s of [...Object.keys(Armory.slots),'ring2']){if(fora.includes(s))continue;const alvo=s==='ring2'?'ring':s
    const l=rupteryaRPG.items.filter(i=>i.slot===alvo&&!i.id.includes('~')&&!i.id.includes('@')&&!i.premium&&(i.level||1)<=nivel&&(!i.allowed||i.allowed.includes(classe))).sort((a,b)=>(b.level||1)-(a.level||1)).slice(0,10);let m=-1,q=null
    for(const i of l){rupteryaRPG.restore({equipment:{...base,[s]:i.id},bag:[]});const v=Armory.meuPoder();if(v>m){m=v;q=i.id}}
    if(q){base[s]=q;rupteryaRPG.restore({equipment:{...base},bag:[]});if(!rupteryaRPG.equipment()[s])delete base[s]}}ordem[chave]=base}
  const G=RPEncantos,cores=Object.entries(window.RPJoias.cores||{})
  for(const [s,id] of Object.entries(base)){const g=id+'~'+forja,it=rupteryaRPG.items.find(i=>i.id===g)||rupteryaRPG.items.find(i=>i.id===id);eq[s]=it.id;const k=(++seq).toString(16).padStart(24,'a');keys[s]=k
   const onde=s==='weapon'?'arma':s==='ring'||s==='ring2'?'anel':s==='neck'?'colar':'armadura',q=topo?4:2,n=topo?4:3,mix={arma:['atk','crit','habilidade','critdano'],armadura:s==='chest'?['def','mdef','hp','firmeza']:['def','mdef','hp','atk'],anel:['atk','crit','hp','critdano'],colar:['habilidade','crit','hp','atk']}[onde]
   const l=G.pode?.(it)?mix.slice(0,n).map(k=>({k,v:G.valor(k,it.level,topo?3:2),r:topo?3:2})):[]
   const ataque=['weapon','offhand'].includes(s),cor=f=>window.__cores.find(f)?.[0],t=topo?3:2,bom=ataque?cor(([,c])=>c.ataque==='impacto')||cor(()=>true):cor(([,c])=>c.defesa===window.__res[el])||cor(([,c])=>c.defesa==='res-fisica'),outro=ataque?bom:cor(([,c])=>c.defesa==='res-magico')
   p.joias[k]={s:topo?2:1,p:topo?['joia-'+bom+'-'+t,'joia-'+outro+'-'+t]:['joia-'+window.__cores[seq%window.__cores.length][0]+'-'+t],...(l.length?{en:{q,l}}:{})}}
  const vesteTudo=()=>{rupteryaRPG.stats();rupteryaRPG.restore({equipment:eq,bag:[],starKeys:{equipment:keys,bag:{}}});rupteryaRPG.recalculate?.()};p.stardust={dust:0,marks:{},start:0,tag:null,revision:0};vesteTudo()
  // topo: uma peça Eco desperta, a que mais aumenta o Poder.
  if(topo){const kd=chave+'desperto';if(ordem[kd]===undefined){let m=Armory.meuPoder(),q=null;for(const s of Object.keys(eq))for(const i of rupteryaRPG.items.filter(i=>i.echo&&i.slot===(s==='ring2'?'ring':s)&&!i.id.includes('@')&&(!i.id.includes('~')||i.id.endsWith('~10'))&&(i.level||1)<=nivel&&(!i.allowed||i.allowed.includes(classe)))){
    const antes=eq[s];eq[s]=i.id;p.stardust={dust:0,marks:{[keys[s]]:{piece:i.id.split('~')[0],slot:i.slot,choice:null,resta:0}},start:Date.now(),tag:keys[s],revision:0};vesteTudo();const v=Armory.meuPoder();if(v>m){m=v;q=[s,i.id]}eq[s]=antes}ordem[kd]=q}
   const q=ordem[kd];p.stardust={dust:0,marks:{},start:0,tag:null,revision:0};if(q){eq[q[0]]=q[1];p.stardust={dust:0,marks:{[keys[q[0]]]:{piece:q[1].split('~')[0],slot:q[0]==='ring2'?'ring':q[0],choice:null,resta:0}},start:Date.now(),tag:keys[q[0]],revision:0}}vesteTudo()}
  return pronto()
 }
 function pronto(){
  const f=rupteryaRPG.stats();p.hp=p.maxhp;p.mp=p.maxmp;p.dead=false;$id('death').classList.remove('show');for(const k in p.cd)p.cd[k]=0;p.cd.f=0;p.nextAtk=0;p.guard=0;p.immune=0;p.pocaoAte={};p.curaAos=null;p.samLock=0;p.firme=0;p.vkRune=null;p.vkFrenzy=p.vkFury=0;return f
 }
 // As contas do servidor (chefe_mec), para um herói de verdade e N−1 aliados que cumprem a parte deles.
 function mecanica(CH,m,N,vida,bem){
  const b=CH[m.id],y0=m.home.gy*32-24*32,cx=CH.centro[0],cy=CH.centro[1];let q={n:0,e:0,mobs:[],prox:null,tonto:0},conta={certo:0,erro:0,inicio:[],fim:[]}
  const sorte=n=>Math.floor(Math.random()*n),eu=()=>({x:p.x,y:p.y-y0,anda:!!p.moving}),perto=(e,ax,ay)=>Math.abs(p.x-e.x)<=ax&&Math.abs(p.y-y0-e.y)<=ay
  const fecha=(ms,ok,res,k)=>{conta.fim.push(ms);conta[ok?'certo':'erro']++;q.e++;q.res={...res,k,ok,t:ms,n:q.n};if(ok)q.tonto=ms+CH.tonto*1000}
  const acabou=ms=>{for(const k of ['k','o','c','ult','t0','fim','vez','de','b','alvo','pausa','u','meu','marca'])delete q[k];q.prox=ms+Math.round((m.hp*2<m.maxhp?CH.esperaFuria:CH.espera)*1000)}
  return {conta,passo(ms){
   if(!CH.ligado||!b)return
   q={...q,mobs:q.mobs.map(e=>{const h=RPMecanicas.bicho(e.i);return {...e,h:h?.dead?0:h?h.hp:e.h,x:h?h.gx*32+16:e.x,y:h?h.gy*32+16-y0:e.y}}).filter(e=>e.h>0)}
   if(q.k){andamento(ms)}else{
    if(q.prox==null&&m.hp<m.maxhp)q.prox=ms+CH.primeira*1000
    if(q.prox!=null&&ms>=q.prox)comeca(ms)}
   RPMecanicas.recebe(JSON.parse(JSON.stringify(q)),0,this.r,true)},r:{z:Frontier.huntAt(p),mob:m}}
  function comeca(ms){
   const s=Math.random()<.5?-1:1,n=++q.n;q.k=b.k;q.t0=ms;q.fim=ms+Math.round((b.seg||12)*1000);conta.inicio.push(ms)
   if(b.k==='ovos'){const u=Math.max(1,Math.round(window.__golpe*N)),i=Math.max(20,Math.min(43,m.gx));q.u=u;const h=Math.round(u*b.forca);q.o=[1,2,3].slice(0,b.n).map(z=>({i:n*10+z,x:(i+[-5,1,6][z-1]*s)*32+16,y:[23,26,24][z-1]*32+16,h,m:h}))}
   else if(b.k==='almas'){q.o=Array.from({length:N+b.mais},(_,j)=>{const z=j+1,l=z%2?-1:1;return {i:n*10+z,x:cx+b.longe*s*l,y:(22+(z*2+n)%5)*32+16,s:s*l,t:ms+800+Math.floor((z-1)/2)*(b.fila??1700)+(z%2)*500}});q.fim=Math.max(...q.o.map(e=>e.t))+Math.round(b.longe/b.passo*1000)}
   else if(b.k==='touro'){const f=Math.min(N,b.vezes);q.o=Array.from({length:f+1},(_,j)=>({i:n*10+j+1,x:(32+[-6,6,-12,12][j]*s)*32+16,y:(23+sorte(3))*32+16}));q.vez=1;q.de=f;q.b=[cx,cy];q.alvo='eu'}
   else if(b.k==='gorgona')q.o=Array.from({length:Math.min(2,Math.ceil(N/b.por))},(_,j)=>({i:n*10+j+1,x:(32+s*(j?-7:7))*32+16,y:(23+sorte(3))*32+16,c:false}))
   else if(b.k==='meteoro'){q.o=[{i:n*10+1,x:(32+s*(7+sorte(3)))*32+16,y:24*32+16}];q.c=0}
   else if(b.k==='coroa'){const n0=Math.min(3,Math.ceil(N/b.por)),e=eu(),mim=Math.random()<n0/N;q.marca=Array.from({length:n0},(_,j)=>mim&&!j?'eu':'ali'+j);q.o=q.marca.map((id,j)=>{const x=id==='eu'?e.x:cx+(j%2?-160:160);return {i:n*10+j+1,x:Math.max(592,Math.min(1488,Math.floor(x/32)*32+16+(x>=cx?-1:1)*b.longe*32)),y:(22+(j*2+n)%5)*32+16,c:false}})}
   else {const k=Math.min(5,N),pos=[[6],[-6,6],[-10,-4,7],[-12,-5,5,12],[-13,-7,-2,6,13]][k-1];q.o=pos.map((v,j)=>({i:n*10+j+1,x:(32+s*v)*32+16,y:(Math.abs(v)<4?26:22+sorte(5))*32+16,c:false}));q.c=0;q.ult=ms}
  }
  function andamento(ms){
   const k=q.k
   if(k==='ovos'){const meus=N-1;for(const e of q.o){const v=RPMecanicas.bicho(e.i);if(v)e.h=v.dead?0:Math.max(0,v.hp);if(!v&&e.vista)e.h=0;e.vista=1}
    // aliados: cada um bate no ovo mais fraco, no ritmo do herói, depois de 2 s de caminhada
    if(meus&&ms-q.t0>2000){let d=meus*window.__golpe/window.__ritmo*(ms-(q.ultA||ms))/1000;for(const e of q.o.filter(e=>e.h>0).sort((a,b)=>a.h-b.h)){const t=Math.min(d,e.h);e.h-=t;d-=t;const v=RPMecanicas.bicho(e.i);if(v&&e.h>0)v.hp=e.h}}q.ultA=ms
    const f=q.o.filter(e=>e.h>0);if(!f.length||ms>=q.fim){fecha(ms,!f.length,{falta:f.length},k);for(const e of f)if(q.mobs.length<b.max)q.mobs.push({i:e.i,x:e.x,y:e.y,f:false,h:Math.round(q.u*b.harpia),m:Math.round(q.u*b.harpia)});delete q.ultA;acabou(ms)}}
   else if(k==='almas'){for(const [j,e] of q.o.entries())if(e.a===undefined){const x=e.x-e.s*Math.max(0,ms-e.t)*b.passo/1000;if(RPMecanicas.estado().toques.has(e.i)&&perto({x,y:e.y},b.toque,b.toque*.6))e.a=1;else if(j>=b.mais+1&&ms>e.t+2500)e.a=1;else if(ms>=e.t+b.longe/b.passo*1000+350){e.a=0;m.hp=Math.min(m.maxhp,m.hp+Math.round(m.maxhp*b.cura/100))}}
    if(q.o.every(e=>e.a!==undefined)){const f=q.o.filter(e=>e.a===0).length;fecha(ms,!f,{falta:f},k);acabou(ms)}}
   else if(k==='touro'){
    if(q.pausa){if(ms>=q.pausa){if(q.vez>=q.de)acabou(ms);else{delete q.pausa;q.vez++;q.alvo=q.alvo==='eu'?'ali':'eu';q.t0=ms;q.fim=ms+Math.round((b.segue??4.8)*1000)}}}
    else if(ms>=q.fim){const [bx,by]=q.b;let alvo=eu();if(q.alvo!=='eu'){const c=q.o.find(e=>!e.a);alvo=c?{x:c.x+Math.sign(c.x-bx||1)*64,y:c.y}:{x:bx+200,y:by}}
     let px=alvo.x-bx,py=alvo.y-by;const d=Math.max(1,Math.hypot(px,py));px/=d;py/=d;let col=null,a=0
     for(const e of q.o){if(e.a)continue;const f=(e.x-bx)*px+(e.y-by)*py;if(Math.abs((e.x-bx)*py-(e.y-by)*px)<=36&&f>=20&&f<=d+10&&(!col||f<a)){col=e;a=f}}
     const de=[bx,by];if(col){col.a=1;a=Math.max(0,a-34);q.tonto=ms+CH.tonto*1000;q.pausa=q.tonto+300}else{a=d+110;q.pausa=ms+Math.round((b.folego??2.3)*1000)}
     q.b=[Math.round(Math.max(400,Math.min(1648,bx+px*a))),Math.round(Math.max(720,Math.min(848,by+py*a)))];q.e++;conta[col?'certo':'erro']++;conta.fim.push(ms);q.res={k,ok:!!col,t:ms,alvo:q.alvo,de,ate:q.b,col:col?col.i:null}}}
   else if(k==='gorgona'){const quem=[];q.o.forEach((e,j)=>{e.c=j<N-1||perto(e,b.alcance,b.alcance*.7);if(e.c)quem.push(perto(e,b.alcance,b.alcance*.7)?'eu':'ali'+j)});if(ms>=q.fim){fecha(ms,q.o.every(e=>e.c),{quem},k);acabou(ms)}}
   else if(k==='coroa'){for(const e of q.o)if(!e.c&&q.marca.includes('eu')&&perto(e,b.alcance,b.alcance)){e.c=true;q.marca=q.marca.filter(v=>v!=='eu')}
    if(ms-q.t0>4500)for(const id of q.marca.filter(v=>v!=='eu')){const e=q.o.find(e=>!e.c);if(e){e.c=true;q.marca=q.marca.filter(v=>v!==id)}}
    if(!q.marca.length||ms>=q.fim){fecha(ms,!q.marca.length,{quem:q.marca},k);acabou(ms)}}
   else if(k==='meteoro'){const e=q.o[0],d=((p.x-e.x)/b.rx)**2+((p.y-y0-e.y)/b.ry)**2<=1,n=N-1+(d?1:0);q.c=n;if(ms>=q.fim){fecha(ms,n>0&&n>=N,{quem:[...(d?['eu']:[]),...Array(N-1).fill('ali')],dentro:Math.min(b.dor[1],Math.ceil(b.dor[0]*N/Math.max(1,n))),fora:b.dor[1]},k);acabou(ms)}}
   else{const mais=q.o.slice().sort((u,v)=>Math.abs(u.x-p.x)-Math.abs(v.x-p.x))[0];let n=0;for(const e of q.o){e.c=e===(q.meu?q.o.find(o=>o.i===q.meu):mais)?perto(e,b.alcance,b.alcance)&&!p.moving:ms-q.t0>3000;if(e.c)n++}
    q.meu??=mais.i;const d=Math.min(400,ms-q.ult);q.c=n>=q.o.length?q.c+d:Math.max(0,q.c-d);q.ult=ms;const ok=q.c>=b.segura*1000;if(ok||ms>=q.fim){if(!ok)m.hp=Math.min(m.maxhp,m.hp+Math.round(m.maxhp*b.cura/100));fecha(ms,ok,{falta:q.o.length-n},k);acabou(ms)}}
   if(k!=='ovos'&&!q.k){}
  }
 }
 // Folga do aviso: o maior atraso com que o herói ainda sai a tempo, de cada casa até `perto` casas do chefe.
 function folgas(m,perto,vel){
  const out={};for(const [n,skill] of m.cfg.skills.entries()){const l=[];for(const par of [0,1])for(let y=-perto;y<=perto;y++)for(let x=-perto;x<=perto;x++){
   if(!x&&!y||!walkable(m.gx+x,m.gy+y))continue;m.wind=null;m.seq=par;place(p,m.gx+x,m.gy+y);if(!Frontier.castAt(m,p,skill))continue;const w=m.wind,T=w.from
   const F=w.fases.filter(h=>h.fator&&h.casas.length).flatMap(h=>{const s=new Set(h.casas.map(c=>c.gx+','+c.gy));return [{s,a:h.t-.001,b:h.t+.03,onda:h.onda},...(h.fica?[{s,a:h.t+.6,b:h.t+h.fica.seg}]:[])]}),fim=Math.max(...F.map(f=>f.b)),puxa=w.fases.filter(h=>h.puxa!=null||h.empurra||h.arrasta)
   if(puxa.length&&puxa.some(h=>h.t<w.dur-.01)){l.push(null);continue} // o golpe mexe no herói no meio: a conta parada não vale (a luta simulada cobre)
   const mau=(k,a,b)=>F.some(f=>f.s.has(k)&&f.a<b&&f.b>a),passo=32/vel
   const sai=atraso=>{const k0=p.gx+','+p.gy;if(mau(k0,0,atraso))return false;const fila=[[p.gx,p.gy,atraso]],visto=new Set([k0+'|'+atraso.toFixed(1)])
    while(fila.length){fila.sort((a,b)=>a[2]-b[2]);const [gx,gy,t]=fila.shift();if(!mau(gx+','+gy,t,fim+.1))return true;if(t>fim)continue
     for(const [dx,dy] of [[0,0],...DIRS]){const nx=gx+dx,ny=gy+dy,d=dx||dy?passo*(dx&&dy?1.5:1):.1,k=nx+','+ny,q=k+'|'+(t+d).toFixed(1);if(visto.has(q)||(dx||dy)&&!terrainStep(gx,gy,dx,dy)||nx===m.gx&&ny===m.gy||mau(k,t,t+d))continue;visto.add(q);fila.push([nx,ny,t+d])}}return false}
   let v=-1;for(let a=0;a<=2;a+=.1)if(sai(a))v=a;else break;l.push(v)}
   m.wind=null;const q=l.filter(v=>v!==null).sort((a,b)=>a-b);out[skill.type]=q.length?{min:q[0],meio:q[q.length>>1],semSaida:q.filter(v=>v<0).length,casas:q.length}:null}
  return out}
 window.__sim={veste,async aviso(chefe){Salas.reset();await Salas.open(chefe);$id('sl-solo').disabled=false;$id('sl-solo').click();for(let i=0;i<40&&!Salas.active();i++)await new Promise(ok=>setTimeout(ok,10));const m=Salas.boss();place(m,32,m.home.gy);m.hp=m.maxhp;const r=folgas(m,3,94);Salas.exit();return r},async luta(o){
  const {modo,chefe,classe,nivel,N,kit,jeito,CH,R}=o,el=MOB_TYPES[chefe].kind,f=veste(classe,nivel,kit,el),J={bem:{re:.35,erro:.05,mec:.05,pot:.7},medio:{re:.7,erro:.2,mec:.2,pot:.5},parado:{re:9,erro:1,mec:1,pot:.5}}[jeito]
  window.__golpe=f.atk;window.__ritmo=f.rate;let m,mec=null
  if(modo==='sala'){
   Salas.reset();await Salas.open(chefe);$id('sl-solo').disabled=false;$id('sl-solo').click();for(let i=0;i<40&&!Salas.active();i++)await new Promise(ok=>setTimeout(ok,10));if(!Salas.active())throw Error('não entrou na sala')
   m=Salas.boss();const S=R.salas||{};if(S.vida)m.hp=m.maxhp=m.cfg.hp=Math.round(m.maxhp*S.vida);if(S.dano)m.cfg.dmg=Math.round(m.cfg.dmg*S.dano);if(S.magia)m.cfg.magiaX=S.magia;if(S.espera)m.cfg.espera=S.espera;if(S.piso!=null)m.cfg.piso=S.piso
   place(p,29,m.home.gy);mec=mecanica(CH,m,N,f.hp,J)
  }else{
   Salas.reset();if(Frontier.huntAt(p)?.id!==4)Frontier.go(4);p.ecos={on:true,sec:0,wins:{}};const z=Frontier.huntAt(p);const [cx,cy]=[32,z.base+24];sai:for(let r=0;r<24;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(walkable(cx+x,cy+y)&&Frontier.huntAt(center(cx+x,cy+y))===z&&!Frontier.nearGate(center(cx+x,cy+y))){place(p,cx+x,cy+y);break sai}monsters.splice(0,monsters.length);Ecos.clear();const hp=Math.round((42*nivel+MOB_TYPES[chefe].hp*.6)*o.ecoX*Ecos.forca(nivel));
   for(let i=0;i<30&&!Ecos.live();i++)Ecos.server({id:'e'+Math.random(),tipo:chefe,nivel,hp:o.ecoVida||hp,max:o.ecoVida||hp,area:z.id});m=Ecos.live();if(!m)throw Error('Eco não apareceu')
   const S=R.eco||{};if(S.vida)m.hp=m.maxhp=m.cfg.hp=Math.round(m.maxhp*S.vida);if(S.dano)m.cfg.dmg=Math.round(m.cfg.dmg*S.dano);if(S.magia)m.cfg.magiaX=S.magia;if(S.espera)m.cfg.espera=S.espera;if(S.piso!=null)m.cfg.piso=S.piso
  }
  // Um golpe comum do herói neste chefe, para a vida dos ovos (forca no servidor).
  {const h=m.hp,mx=Math.random;Math.random=()=>.999;m.hp=1e8;const a=m.maxhp;m.maxhp=1e8;damageMob(m,f.atk);window.__golpe=1e8-m.hp;Math.random=mx;m.hp=h;m.maxhp=a;m.aggro=true}
  const aliados=Array.from({length:N-1},(_,i)=>({id:'glad',ali:1,dead:false,kind:'par',x:0,y:0,gx:0,gy:0,i}))
  const poeAli=()=>aliados.forEach((a,i)=>{const [dx,dy]=[[2,1],[-3,1],[3,-1],[-2,-1]][i];let gx=m.gx+dx,gy=m.gy+dy;if(!walkable(gx,gy)){gx=m.gx-dx;gy=m.gy}Object.assign(a,center(gx,gy))});poeAli()
  const L=RPLuta,guarda=[L.alvo,L.alvos,L.alvoMagia];if(N>1){let vez=null,ate=0,mag=0;const todos=()=>[p,...aliados];L.alvos=()=>todos();L.alvo=x=>{if(x!==m)return p;if(!vez||worldTime>ate){const l=todos();vez=l[(l.indexOf(vez)+1)%l.length];ate=worldTime+4+Math.random()*2}return vez};L.alvoMagia=()=>todos()[mag++%N]}
  if(window.__peso)Salas.peso=N>1?()=>Salas.forca.grupo:window.__peso;const dano={},t0=worldTime,h0=m.hp;let causado=0,pot=0,pmana=0,ultV=m.hp,ultMec=0,minimo=100,skills=[],vento=null,ign=false,proxS=0,mecIgn=null,maior={},levou=0,ameaca=[],bites=0,fonte='golpe',sofreu=0,emGolpe=0
  const D=damagePlayer,anota=(n,q)=>{(dano[q]??=[]).push(100*n/p.maxhp)}
  // Cada número que tirou vida, com quem tirou. Nenhuma camada muda: só se olha a vida antes e depois.
  const vigia=q=>{const h=p.hp;return ()=>{if(p.hp<h){anota(h-p.hp,q);levou+=h-p.hp}}}
  damagePlayer=function(n,x){const q=x?.cfg?.peca?'harpia':x!==m?'outro':m.wind?m.wind.skill.type:Math.abs(n/m.cfg.dmg-1)<.01||Math.abs(n/m.cfg.dmg-1.32)<.01?'comum':'chão',fim=vigia(q);const r=D.apply(this,arguments);fim();return r}
  const threats=()=>ameaca.filter(a=>a.ate>worldTime)
  const ruim=(k,ini,fim)=>threats().some(a=>a.s.has(k)&&(a.chao?a.h<fim&&a.ate>ini:a.h>=ini-.02&&a.h<fim+.02))
  function plano(alvoCasa){// primeira casa a salvo (ou a casa pedida) por um caminho que não leva golpe
   const passo=32/Math.max(40,Armory.stars.speed(p.c.speed)),ini=[p.gx,p.gy,0,null],visto=new Map([[p.gx+','+p.gy,0]]),fila=[ini],T=worldTime+(p.step?p.step.duration-p.step.elapsed:0),fimT=Math.max(worldTime,...threats().map(a=>a.chao?a.h:a.h))
   while(fila.length){let k=0;for(let i=1;i<fila.length;i++)if(fila[i][2]<fila[k][2])k=i;const a=fila.splice(k,1)[0],[gx,gy,d]=a,c=gx+','+gy
    if(alvoCasa?gx===alvoCasa.gx&&gy===alvoCasa.gy:!ruim(c,T+d,fimT+.1)){const l=[];let q=a;while(q[3]){l.unshift(center(q[0],q[1]));q=q[3]}return {l,d}}
    if(visto.size>700)break
    for(const [x,y] of DIRS){const nx=gx+x,ny=gy+y,q=nx+','+ny,e=d+passo*(x&&y?1.5:1);if(visto.get(q)<=e||!terrainStep(gx,gy,x,y)||occupied(nx,ny,p))continue;if(ruim(q,T+d,T+e))continue;visto.set(q,e);fila.push([nx,ny,e,a])}}
   return null}
  const vai=l=>{target=null;auto=false;walkGoal=null;path=l},CLA={glad:[['r',d=>d>1&&d<=4],['f',d=>d<=2],['q',d=>d<=1],['r',d=>d<=1]],cent:[['r',(d,w)=>w],['f',d=>d<=4],['q',d=>d<=1]],arch:[['f',d=>d<=7],['e',d=>d<=7],['r',d=>d<=6],['q',d=>d<=7]],dwarf:[['r',(d,w)=>d<=1&&(w||p.hp<p.maxhp*.8)],['f',d=>d<=3],['q',d=>d<=1],['e',d=>d<=5]],mage:[['f',d=>d<=7],['r',d=>d<=7],['q',d=>d<=7]],pyro:[['f',d=>d<=7],['r',d=>d<=5],['q',d=>d<=7]],monk:[['f',d=>d<=3],['r',d=>d<=1],['q',d=>d<=3]],clerig:[['f',()=>p.hp<p.maxhp*.42],['e',()=>p.hp<p.maxhp*.7],['r',d=>d<=2],['q',d=>d<=7]],viking:[['q',()=>!p.vkRune],['e',d=>d<=1],['r',d=>d<=5]]}
  function mira(M){// onde o herói tem de estar na mecânica (px da sala), ou null
   const y0=m.home.gy*32-24*32,l=M.o||[]
   if(M.k==='almas'){const a=l.filter(e=>e.a===undefined&&!RPMecanicas.estado().toques.has(e.i)).map(e=>[e,e.x-e.s*Math.max(0,agoraMs()-e.t)*CH.w_rider.passo/1000]).slice(0,3).sort((u,v)=>Math.abs(u[1]-CH.centro[0])-Math.abs(v[1]-CH.centro[0]));return a[0]?[a[0][1],a[0][0].y]:null}
   if(M.k==='touro'){if(M.pausa)return null;const c=l.filter(e=>!e.a).sort((u,v)=>Math.abs(u.x-p.x)-Math.abs(v.x-p.x))[0];if(M.alvo==='eu'&&c){const s=Math.sign(c.x-M.b[0])||1;return [c.x+s*64,c.y+(c.y-M.b[1])*64/Math.max(64,Math.abs(c.x-M.b[0]))]}return [M.b[0]+40,Math.abs(p.y-y0-M.b[1])<60?M.b[1]+110:p.y-y0]}
   if(M.k==='gorgona')return N===1||l.some(e=>!e.c)?[l[0].x,l[0].y]:null
   if(M.k==='meteoro')return [l[0].x,l[0].y]
   if(M.k==='coroa'){const e=M.marca?.includes('eu')&&l.find(e=>!e.c);return e?[e.x,e.y]:null}
   if(M.k==='pilares'){const e=l.find(e=>e.i===M.meu)||l[0];return [e.x,e.y]}
   return null}
  function bot(){
   if(p.dead)return
   {const id=nivel>=38?'pocao-de-vida-grande':nivel>=24?'pocao-de-vida-media':'pocoes',C=RPPocao.config(); // com a cura em 15 s, o herói mantém uma poção correndo sempre que já perdeu meia dose
    if(worldTime>=(p.pocaoAte.vida||0)&&(C?!RPPocao.ativa()&&p.maxhp-p.hp>=RPPocao.total(id)/2:p.hp<p.maxhp*J.pot)){p.pocaoAte.vida=worldTime+1;pot++;RPPocao.bebe(id)}}
   if(p.mp<p.maxmp*.3&&worldTime>=(p.pocaoAte.mana||0)){p.pocaoAte.mana=worldTime+1;pmana++;ganha(p,'mp',nivel>=38?350:150)}
   const w=m.wind;if(w&&w!==vento){vento=w;ign=Math.random()<J.erro;const de=w.from+J.re;skills.push([w.from,w.end,w.skill.type]);for(const h of w.fases)if(!h.casas.length)continue;else{const s=new Set(h.casas.map(c=>c.gx+','+c.gy));ameaca.push({s,h:w.from+h.t,ate:w.from+h.t+.02,w,de});if(h.fica)ameaca.push({s,h:w.from+h.t,ate:w.from+h.t+h.fica.seg,chao:1,w,de})}}
   if(!w&&vento){ameaca=ameaca.filter(a=>a.chao&&a.h<=worldTime);vento=null}
   if(p.step||p.samDash||p.samLock>worldTime||p.firme>worldTime)return
   const aqui=p.gx+','+p.gy,M=RPMecanicas.estado().M,ve=!vento||worldTime>=vento.from+J.re
   if(mec&&M?.k&&M.k!=='ovos'){
    if(mecIgn?.n!==M.n)mecIgn={n:M.n,ign:Math.random()<J.mec};if(worldTime*1000<M.t0+J.re*1000||mecIgn.ign){if(tileDistance(p,m)<=rangeSQM(p.c)){target=m;auto=true}return}
    const v=mira(M);if(M.k==='gorgona'&&(!v||M.fim-agoraMs()<900)&&!RPMecanicas.deCostas()&&!(v&&Math.abs(p.x-v[0])<54)){auto=false;target=null;p.flip=m.x>p.x;return}
    if(v){const y0=m.home.gy*32-24*32,g={gx:Math.max(12,Math.min(51,Math.floor(v[0]/32))),gy:Math.floor((v[1]+y0)/32)};if(p.gx!==g.gx||p.gy!==g.gy){let q=null;if(walkable(g.gx,g.gy))q=plano(g)?.l;q??=pathfind(p,center(g.gx,g.gy),0,true);if(q.length){vai(q.slice(0,2));return}}
     target=null;auto=false;path=[];if(M.k==='pilares')return}
    if(tileDistance(p,m)<=rangeSQM(p.c)&&M.k!=='pilares')usa(m);return}
   if(ve&&!ign&&threats().length){const fimT=Math.max(...threats().map(a=>a.h));if(ruim(aqui,worldTime,Math.max(fimT,worldTime)+.1)){const q=plano();if(q&&q.l.length){vai(q.l);return}}
    if(tileDistance(p,m)>rangeSQM(p.c)&&vento){target=null;auto=false;path=[];return}}
   // Ovos e harpias primeiro, como um bom jogador; depois o chefe.
   let a=m;if(mec){const {ovos,harpias}=RPMecanicas.estado(),v=[...ovos.values(),...harpias.values()].filter(v=>!v.dead);if(v.length&&J.mec<1)a=v.sort((u,v)=>(u.cfg.peca==='ovo'?0:1)-(v.cfg.peca==='ovo'?0:1)||tileDistance(u,p)-tileDistance(v,p))[0]}
   usa(a)}
  function usa(a){target=a;auto=true;const d=tileDistance(p,a);if(worldTime<proxS||!RPCombat.clear(p,a))return;for(const [k,ok] of CLA[classe]||[]){if(p.mp<60||worldTime<(p.cd[k]||0)||!ok(d,!!m.wind))continue;proxS=worldTime+.5;skill(k);break}}
  let vulner=0;const B=damageMob;damageMob=function(x,n){if(x===m&&mec&&RPMecanicas.estado().M?.tonto>agoraMs())n*=1+CH.vulneravel/100;return B(x,n)}
  const max=o.max||900,lim=t0+max;let quadros=0,ocioso=0;const dt=1/30,meio=p.level
  try{while(worldTime<lim&&!p.dead&&!m.dead&&m.hp>0){
   const h=m.hp;bot();update(dt);p.level=meio;const morreu=p.dead;if(m.hp<h)causado+=h-m.hp
   if(mec&&!m.dead&&worldTime-ultMec>=.1){ultMec=worldTime;const hv=p.hp;mec.passo(agoraMs());if(p.hp<hv){anota(hv-p.hp,'mecânica');levou+=hv-p.hp}}
   if(N>1){const s=Math.max(1,worldTime-t0);if(!(quadros%15)&&!m.wind)poeAli();const M=RPMecanicas.estado().M,livre=!(M?.k&&M.k!=='touro'&&mec);if(livre&&s>3)m.hp=Math.max(0,m.hp-(N-1)*causado/s*dt)}
   minimo=Math.min(minimo,100*p.hp/p.maxhp);if(!(++quadros%600)){floaters=[];particles=[];RPClassFX.clear?.();RPArte.limpa?.()}}}
  finally{damagePlayer=D;damageMob=B;[L.alvo,L.alvos,L.alvoMagia]=guarda}
  const dur=worldTime-t0,r={venceu:!p.dead&&m.hp<=0,dur,resta:Math.max(0,100*m.hp/m.maxhp),pot,pmana,minimo,dps:causado/dur,levou:levou/dur,vida:p.maxhp,atk:f.atk,def:f.def,mdef:f.mdef,chefe:h0,dano,skills:skills.map(s=>[s[0]-t0,s[1]-t0,s[2]]),mec:mec?.conta&&{certo:mec.conta.certo,erro:mec.conta.erro,ini:mec.conta.inicio.map(x=>x/1000-t0),fim:mec.conta.fim.map(x=>x/1000-t0)}}
  p.dead=false;p.hp=p.maxhp;$id('death').classList.remove('show');target=null;auto=false;path=[];if(modo==='sala')Salas.exit();else Ecos.clear();return r
 }}
}
const media=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:0,f1=v=>v.toFixed(1).replace('.',',')
;(async()=>{const j=await iniciar({}),pg=j.pagina,tudo=[]
 try{
  await j.entrar(pg,'glad','Sim');await pg.waitForTimeout(600)
  const J=base('joias.json');await pg.evaluate(([c,r])=>{window.__cores=c;window.__res=r},[Object.entries(J.cores),Object.fromEntries(Object.entries(J.tipos).filter(([,t])=>t.lado==='defesa').map(([k,t])=>[t.el,k]))])
  await pg.evaluate(dentro)
  if(E.POCAO)await pg.evaluate(c=>RPCalibragem.receber({...RPCalibragem.config(),pocao:{...RPCalibragem.config()?.pocao,...c}}),JSON.parse(E.POCAO))
  if(modo==='aviso'){for(const c of chefes)for(const [k,v] of Object.entries(await pg.evaluate(c=>__sim.aviso(c),c)))console.log(c.slice(2).padEnd(9),k.padEnd(11),v?`sobra no pior lugar ${f1(v.min)} s · no comum ${f1(v.meio)} s · casas sem saída ${v.semSaida} de ${v.casas}`:'mexe no herói no meio do golpe: veja a luta simulada');return}
  for(const chefe of chefes)for(const N of lista('grupo','1').map(Number))for(const nivel of HEROI?[HEROI.level]:lista('nivel','200').map(Number)){
   const kit=HEROI||A.kit||(nivel>=200?'topo':'bom'),porClasse=[]
   for(const classe of classes){const l=[];for(let i=0;i<+(A.n||4);i++)l.push(await pg.evaluate(o=>__sim.luta(o),{modo,ecoX:base('salas.json').eco?.vida||1,chefe,classe,nivel,N,kit,jeito:A.jeito||'bem',CH,R,max:+(A.max||900)}));porClasse.push([classe,l]);tudo.push({chefe,N,nivel,kit,classe,l})}
   const L=porClasse.flatMap(x=>x[1]),d={};for(const r of L)for(const [k,v] of Object.entries(r.dano))(d[k]??=[]).push(...v)
   const semMec=(r,a,b)=>!r.mec||!r.mec.ini.some((x,i)=>x<b&&(r.mec.fim.find(f=>f>x)??1e9)+6>a),gaps=L.flatMap(r=>r.skills.slice(1).map((s,i)=>[r.skills[i][1],s[0]]).filter(g=>semMec(r,...g)).map(g=>g[1]-g[0])),mg=L.flatMap(r=>r.mec?r.mec.ini.slice(1).map((s,i)=>s-Math.max(...r.mec.fim.filter(f=>f<s),0)):[])
   if(E.JSON)continue
   if(E.CURTO){console.log(chefe.slice(2).padEnd(9),nivel,HEROI?'real':kit,'x'+N,String(Math.round(100*media(L.map(r=>+r.venceu)))).padStart(3)+'%',porClasse.map(([c,l])=>c+' '+l.filter(r=>r.venceu).length+'/'+l.length+' '+Math.round(media(l.map(r=>r.dur)))+'s').join(' '),'| resta',Math.round(media(L.filter(r=>!r.venceu).map(r=>r.resta)))+'%','poç',Math.round(media(L.map(r=>r.pot))));if(!E.DETALHE)continue}
   if(!E.CURTO)console.log(`${chefe} nv ${nivel} ${HEROI?'real':kit} x${N}: vence ${Math.round(100*media(L.map(r=>+r.venceu)))}% (${porClasse.map(([c,l])=>c+' '+l.filter(r=>r.venceu).length+'/'+l.length+' '+Math.round(media(l.map(r=>r.dur)))+'s '+Math.round(media(l.map(r=>r.dps)))).join(' ')}) · dura ${Math.round(media(L.map(r=>r.dur)))} s · vitória em ${Math.round(media(L.filter(r=>r.venceu).map(r=>r.dur)))} s · sobra ${Math.round(media(L.filter(r=>!r.venceu).map(r=>r.resta)))}% · poções ${Math.round(media(L.map(r=>r.pot)))} · chefe ${Math.round(media(L.map(r=>r.chefe)))} · vida ${Math.round(media(L.map(r=>r.vida)))} atk ${Math.round(media(L.map(r=>r.atk)))} def ${Math.round(media(L.map(r=>r.def)))}/${Math.round(media(L.map(r=>r.mdef)))} · dps ${Math.round(media(L.map(r=>r.dps)))} · leva ${f1(100*media(L.map(r=>r.levou/r.vida)))}%/s · entre habilidades ${f1(media(gaps))} s · entre mecânicas ${f1(media(mg))} s · acertos ${L.reduce((a,r)=>a+(r.mec?.certo||0),0)}/${L.reduce((a,r)=>a+(r.mec?r.mec.certo+r.mec.erro:0),0)}`)
   if(E.DETALHE)console.log('   dano (% da vida, média/maior, quantos): '+Object.entries(d).map(([k,v])=>k+' '+f1(media(v))+'/'+f1(Math.max(...v))+' ×'+Math.round(v.length/L.length*10)/10).join(' · '))
  }
  if(E.JSON)console.log(JSON.stringify(tudo))
  if(j.erros.length)console.log('erros na página',JSON.stringify([...new Set(j.erros)]).slice(0,1500))
 }finally{await j.fechar()}process.exit(0)})().catch(e=>{console.log(String(e.stack||e).slice(0,2500));process.exit(1)})
