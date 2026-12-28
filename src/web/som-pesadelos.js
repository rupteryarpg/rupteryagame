// ───────────── A voz dos três chefes de pesadelo ─────────────
// Gravações da ElevenLabs montadas em ferramentas/som-pesadelos.py, todas originais (o taco e a tesoura saem de ferramentas/som-taco.py); ficam em audio-pesadelos.json e só baixam quando se entra num dos três
// mundos. Este trecho entra em audio.js, dentro de `combat`: usa play (com distância e lado), enqueue (hora do golpe) e os canais de lá.
//  · CORTE: o que toca em cada golpe, na hora de cada parte dele (golpes-pesadelos.js)
//  · serra ligada: dois laços, o da marcha e o que grita no golpe, que se cruzam conforme o que ele faz
//  · longe: um som solto de cada vez, com silêncio no meio (regra do dono: "não tudo de uma vez a poluição sonora fica muito alta"). No Tear, uma pessoa gritando
//  · mec: sons do timão, do tonel e do guincho (mecanicas-pesadelos.js)
const pesadelos=(()=>{
 const V=n=>'pesadelos/'+n,VEZES={'lago-passo':2,timao:2,'tear-rasgo':2,'serra-puxa':2,guincho:2,grito:6},vezes=n=>VEZES[n.slice(10)]||1
 const SONS={
  lago:['lago-passo','lago-taco','lago-agua','timao','comporta','longe-porta','longe-tabua','longe-agua'],
  tear:['tear-rasgo','tear-tesoura','tear-sono','tear-copias','tonel','tear-queima','grito'],
  serra:['serra-puxa','serra-liga','serra-passa','serra-corta','serra-engasga','guincho','carga','serra-marcha','serra-berro','longe-ganchos','longe-serra']}
 // Segundos dentro do arquivo até o som bater: o taco racha o chão em 0,34, a tesoura fecha em 0,09, a água arrebenta em 0,41, o rasgo pega em 0,16 e o sono pesa em 1,05.
 const CORTE={
  marcha:(f,c)=>{f.forEach((q,i)=>c(q.t-.04,'lago-passo',.95,i%2?1:.93));c(f.at(-1).t-.05,'*ataque',.7)},
  marchaferida:(f,c)=>CORTE.marcha(f,c),
  execucao:(f,c)=>{c(f[0].t-.34,'lago-taco');c(f[0].t+.02,'*ataque',.5,.8)},
  presenca:(f,c)=>f.forEach((q,i)=>{if(!q.sobe)c(q.t-.81,'lago-agua',.85,i%2?1.06:1);c(q.t-.07,'*ataque',.95,i%2?1.05:.97)}),
  garras:(f,c)=>f.forEach((q,i)=>{c(q.t-.09,'tear-tesoura',.8,[1,1.05,.95][i%3]);c(q.t-.13,'tear-rasgo',.75,[1,1.07,.9][i%3])}),
  sono:(f,c)=>{c(f[0].t-1.05,'tear-sono');c(f[0].t-.09,'tear-tesoura',.9,.9)},
  pesadelo:(f,c)=>{c(.45,'tear-copias',.9);f.forEach((q,i)=>{c(q.t-.09,'tear-tesoura',.8,i?1.08:.95);c(q.t-.16,'tear-rasgo',.8,i?1.05:.95)})},
  motor:(f,c)=>{[.4,.95,1.35,1.7].forEach((t,i)=>c(t,'serra-puxa',.8,.96+i*.03));c(1.95,'serra-liga')},
  serra:(f,c)=>{c(.35,'serra-puxa',.7);c(f[0].t-.2,'serra-passa');c(f[0].t+.02,'serra-corta',.8)},
  zigue:(f,c)=>{[.3,.8,1.3,1.75].forEach((t,i)=>c(t,'serra-puxa',.75,.97+i*.03));CORTE.zigue2(f,c)},
  zigue2:(f,c)=>f.forEach((q,i)=>c(q.t-.28,'serra-passa',.9,i%2?1.05:.97))}
 function golpe(m,w){
  const C=CORTE[w.skill?.type];if(!C)return false;const ok=()=>!m.dead&&m.wind===w&&!(m.stun>worldTime)||m.wind!==w&&worldTime>=w.end-.1&&!m.dead&&!(m.stun>worldTime)
  // Ele só fala de vez em quando: o golpe já tem som próprio.
  if((m.seq||0)%3===0)play(mob(m.id,'alerta'),m,.75,1,'aviso-chefe',.9)
  C(w.fases,(t,nome,vol=1,rate=1)=>{const em=w.from+Math.max(0,t)-worldTime;if(em<-.12)return;const n=nome[0]==='*'?mob(m.id,nome.slice(1)):V(nome);enqueue(em,n,m,vol,rate,n+Math.round(t*20),ok)});return true
 }
 // Golpes em que a serra grita, e o segundo de cada um em que ela pega.
 const BRADA={serra:1.35,zigue:1.8,zigue2:0};let solta=0
 // ── a serra ligada
 const laco={marcha:null,berro:null}
 function toca(n){if(laco[n]||!ctx)return;const v=laco[n]={},id=file(V('serra-'+n),1);decode(id).then(b=>{if(!b||laco[n]!==v){if(laco[n]===v)laco[n]=null;return}const s=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner?.();s.buffer=b;s.loop=true;s.loopStart=.2;s.loopEnd=.2+(n==='berro'?1.6:4);g.gain.value=0;s.connect(g);if(pan){g.connect(pan);pan.connect(bus.bichos)}else g.connect(bus.bichos);s.onended=()=>{s.disconnect();g.disconnect();pan?.disconnect()};s.start(0,.2+Math.random());Object.assign(v,{s,g,pan})})}
 function cala(n,seg=.09){const v=laco[n];if(!v)return;laco[n]=null;if(v.s){const t=ctx.currentTime;v.g.gain.setTargetAtTime(0,t,seg);v.s.stop(t+seg*6)}}
 function serra(){
  if(!ctx)return;const m=playing()&&window.RPRuptura?.chefe?.(),vivo=m&&m.id==='q_acougueiro'&&!m.dead&&!(m.stun>worldTime),q=vivo&&m.wind&&BRADA[m.wind.skill?.type],brada=q!=null&&q!==false&&worldTime>=m.wind.from+q
  if(vivo&&(brada||m.motorAte>worldTime))solta=worldTime+.5 // entre uma corrida e outra ela não chega a parar
  if(!vivo||solta<worldTime||solta>worldTime+1){cala('marcha');cala('berro');return}
  const dx=(m.x-p.x)/32,d=Math.hypot(dx,(m.y-p.y)/32),perto=Math.max(0,1-d/17)**1.15,anda=m.moving||m.step,t=ctx.currentTime,g=m.mecGrau||0
  for(const [n,v0] of [['marcha',brada?.2:anda?.74:.6],['berro',brada?1.05:g>1&&anda?.3:0]]){
   toca(n);const v=laco[n];if(!v?.s)continue;v.g.gain.setTargetAtTime(v0*perto,t,.07);v.s.playbackRate.setTargetAtTime((n==='marcha'?anda?1.06:.96:1)*(1+.05*g),t,.12);v.pan?.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,dx/8)),t,.08)}
 }
 // ── longe
 const LONGE={lago:[['longe-porta','longe-agua','longe-tabua'],16,34,2.1],tear:[['grito'],22,46,2.5],serra:[['longe-ganchos','longe-serra'],15,32,2]}
 let mundo='',proximo=0,ultimos=[],soando=0
 const aqui=()=>{const k=tracks[key]?.[4];return LONGE[k]?k:''}
 function longe(){
  const k=playing()?aqui():'';if(k!==mundo){mundo=k;proximo=k?ctx.currentTime+7+Math.random()*6:0;if(k)baixa(k)}
  if(!k||ctx.currentTime<proximo||ctx.currentTime<soando)return
  const [l,de,ate,vol]=LONGE[k],todos=l.flatMap(n=>Array.from({length:VEZES[n]||1},(_,i)=>file(V(n),i+1))),fora=Math.min(todos.length-1,k==='tear'?3:1),livres=todos.filter(id=>!ultimos.slice(0,fora).includes(id)),id=livres[Math.floor(Math.random()*livres.length)]
  ultimos=[id,...ultimos].slice(0,4);proximo=ctx.currentTime+de+Math.random()*(ate-de)
  decode(id).then(b=>{
   if(!b||aqui()!==k||!playing())return;const s=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner?.(),lado=(Math.random()<.5?-1:1)*(.25+Math.random()*.5)
   s.buffer=b;s.playbackRate.value=.94+Math.random()*.11;g.gain.value=vol*(.72+Math.random()*.28);s.connect(g);if(pan){pan.pan.value=lado;g.connect(pan);pan.connect(bus.amb)}else g.connect(bus.amb)
   soando=ctx.currentTime+b.duration;proximo=Math.max(proximo,soando+de*.6);s.onended=()=>{s.disconnect();g.disconnect();pan?.disconnect()};s.start();stats.longe=(stats.longe||0)+1;stats.ultimoLonge=id})
 }
 // Entrou no mundo: os sons dele baixam um a um, para o primeiro golpe não atrasar.
 function baixa(k){const l=SONS[k].flatMap(n=>Array.from({length:VEZES[n]||1},(_,i)=>file(V(n),i+1)));let i=0;(function vai(){if(aqui()!==k||i>=l.length)return;decode(l[i++]).then(()=>setTimeout(vai,40))})()}
 const mec=(nome,o,vol=1,rate=1,junto=.12)=>play(V(nome),o,vol,rate,'mec-'+nome,junto)
 setInterval(()=>{if(ctx&&!document.hidden)longe()},400)
 return {golpe,serra,mec,vezes,reset(){cala('marcha',.03);cala('berro',.03)},estado:()=>({mundo,proximo,ultimos,serra:Object.fromEntries(Object.entries(laco).map(([k,v])=>[k,v?.g?.gain.value||0]))})}
})();
