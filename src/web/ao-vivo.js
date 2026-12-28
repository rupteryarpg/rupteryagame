// ───── Canal ao vivo da party ─────
// O que um membro faz chega aos outros na hora (Supabase Realtime, canal com o código secreto da party), sem esperar a próxima consulta
// ao banco: cada passo, cada lance da luta (luta-junta.js) e o dano que levou. O que vale vem de rp_jogo: vida de monstro, XP e posição; e o
// golpe de monstro que chega por aqui só tira vida depois que o servidor confirma (RPLuta.fere). Sem o canal (rede bloqueada, cota do
// Realtime), os lances seguem só pelo servidor, um pouco depois.
//  passo ['p',t,x0,y0,x1,y1,ms,flip,dir] · lugar ['s',t,x,y,flip,dir] · lance ['l',t,número,tipo,…] · dano ['d',t,n] · cura da Clériga ['c',t,n] · pet ['b',t,nome,agiu]
const Vivo=(()=>{
 const N=Number.isFinite,R=Math.round;
 // Espera de cada aviso antes de sair: passo e lance quase na hora; o dano vai de carona no próximo envio.
 const PRESSA={p:25,l:0,s:20,d:90,c:90,b:90};
 let ws=null,sala=null,pronto=false,ref=0,falhas=0,proxima=0,bate=0,fila=[],sai=Infinity,ultimo=-1e9,passo=null,fim=null,lugar=0;
 const conta={saiu:0,chegou:0};
 const aliados=()=>[...peers.values()].filter(v=>isPartyMember(v.id));
 const tem=v=>pronto&&v.vivo>performance.now()-10000&&isPartyMember(v.id);// este jogador está falando pelo canal
 const grupo=()=>online&&partyState?.party_id||null;
 function fecha(){const w=ws;ws=null;pronto=false;fila=[];sai=Infinity;if(w){w.onclose=w.onmessage=w.onerror=w.onopen=null;try{w.close()}catch{}}}
 function caiu(w){if(w!==ws)return;fecha();proxima=performance.now()+[1500,4000,12000,45000][Math.min(3,falhas++)]}
 function fala(w,event,payload,topic='realtime:rp-party-'+sala){w.send(JSON.stringify({topic,event,payload,ref:String(++ref),join_ref:'1'}))}
 function abre(){
  if(typeof WebSocket==='undefined')return;
  let w;try{w=ws=new WebSocket(URL.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+KEY+'&vsn=1.0.0')}catch{proxima=performance.now()+45000;return}
  w.onopen=()=>{bate=performance.now();fala(w,'phx_join',{config:{broadcast:{self:false,ack:false},presence:{key:''},private:false}})};
  w.onerror=w.onclose=()=>caiu(w);
  w.onmessage=m=>{if(w!==ws)return;let o;try{o=JSON.parse(m.data)}catch{return}
   if(o.event==='phx_reply'&&o.topic!=='phoenix'){if(o.payload?.status==='ok'){pronto=true;falhas=0}else caiu(w)}
   else if(o.event==='phx_error'||o.event==='phx_close')caiu(w);
   else if(o.event==='broadcast'&&o.payload?.event==='v')recebe(o.payload.payload)}
 }
 function cuida(){
  const g=grupo(),now=performance.now();
  if(g!==sala){fecha();sala=g;falhas=0;proxima=0}
  if(!g)return;
  if(!ws){if(now>=proxima)abre();return}
  if(ws.readyState===1&&now-bate>25000){bate=now;fala(ws,'heartbeat',{},'phoenix')}
 }
 setInterval(cuida,500);
 // Quem quer saber se o canal está ligado: linha "Ao vivo" no quadro da party (botão Online) e, nas prévias, também o selo do banco de teste.
 {const linha=document.createElement('div');linha.id='rp-party-canal';linha.style.margin='4px 0';partyBox.querySelector('#rp-party-members').before(linha);
  setInterval(()=>{const g=!!grupo(),t=g?pronto?'Ao vivo: ligado':'Ao vivo: desligado, usando o modo antigo':'';if(linha.textContent!==t)linha.textContent=t;
   const e=!PRODUCAO&&document.getElementById('rp-banco-teste'),s='BANCO DE TESTE'+(g?pronto?' · PARTY AO VIVO':' · PARTY SEM CANAL':'');if(e&&e.textContent!==s)e.textContent=s},1000)}
 // Com #canal no endereço, confere sem entrar na conta se o Supabase aceita o canal: entra num canal vazio, manda uma mensagem para si e sai.
 if(location.hash==='#canal'){
  const nota=document.createElement('div');nota.id='rp-sonda';nota.style.cssText='position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:2147483647;margin:0;right:auto;bottom:auto;padding:6px 10px;background:#171821;border:1px solid #a68956;color:#efe2c2;font:600 13px system-ui';
  const diz=x=>nota.textContent='Canal ao vivo: '+x,topic='realtime:rp-sonda-'+crypto.randomUUID();diz('conferindo…');document.documentElement.append(nota);try{nota.popover='manual';nota.showPopover()}catch{} // por cima da tela de entrada
  const w=new WebSocket(URL.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+KEY+'&vsn=1.0.0'),manda=(event,payload)=>w.send(JSON.stringify({topic,event,payload,ref:'1',join_ref:'1'}));
  let t=0,fim=false;const acaba=x=>{if(fim)return;fim=true;diz(x);try{w.close()}catch{}};
  w.onopen=()=>manda('phx_join',{config:{broadcast:{self:true,ack:false},presence:{key:''},private:false}});
  w.onerror=()=>acaba('recusado');setTimeout(()=>acaba('sem resposta'),9000);
  w.onmessage=m=>{const o=JSON.parse(m.data);if(o.event==='phx_reply'&&!t){if(o.payload?.status!=='ok')return acaba('recusado');t=performance.now();manda('broadcast',{type:'broadcast',event:'v',payload:{}})}
   else if(o.event==='broadcast')acaba('ok, '+R(performance.now()-t)+' ms')}
 }
 // ── Envio ──
 function manda(...e){
  if(!pronto||!self||!aliados().length)return;
  if(fila.length<60)fila.push(e);sai=Math.min(sai,performance.now()+PRESSA[e[0]]);escoa()
 }
 // Um envio por vez, com pausa que cresce com o grupo: cada mensagem conta uma vez para cada membro que a recebe.
 function escoa(){
  const now=performance.now(),n=partyState?.members?.length||2;
  if(!fila.length||now<sai||now-ultimo<(fila.some(e=>'psl'.includes(e[0]))?15+25*(n-1):50+40*(n-1)))return;
  if(!pronto||ws?.readyState!==1){fila=[];sai=Infinity;return}
  ultimo=now;const e=fila;fila=[];sai=Infinity;conta.saiu++;
  try{fala(ws,'broadcast',{type:'broadcast',event:'v',payload:{id:self.id,e}})}catch{}
 }
 const agora=()=>R(serverNow());
 function quadro(){
  if(!online||!p){passo=null;return}
  noteF();
  if(pronto){
   if(p.step&&p.step!==passo){const s=passo=p.step;fim=[s.tx,s.ty];manda('p',R(serverNow()-s.elapsed*1000),R(s.fx),R(s.fy),R(s.tx),R(s.ty),R(s.duration*1000),!!p.flip,p.dir||0)}
   else if(!p.step&&passo){passo=null;manda('s',agora(),R(p.x),R(p.y),!!p.flip,p.dir||0)} // parou: quem vê não segue adivinhando
   else if(!p.step&&(!fim||Math.hypot(p.x-fim[0],p.y-fim[1])>6)&&performance.now()-lugar>100){lugar=performance.now();fim=[p.x,p.y];manda('s',agora(),R(p.x),R(p.y),!!p.flip,p.dir||0)}
   escoa()
  }
 }
 // Lance da luta: número, tipo e dados, como vai para o servidor. Lá ele é conferido; aqui ele só chega antes.
 const lance=(n,tipo,...x)=>manda('l',agora(),n,tipo,...x);
 const dano=n=>manda('d',agora(),R(n));
 const cura=n=>manda('c',agora(),R(n));
 const pet=(id,agiu)=>manda('b',agora(),id,agiu?1:0);
 // ── Chegada ── (dados de outro navegador: tudo é conferido antes de usar)
 function recebe(d){
  const o=d&&peers.get(d.id);if(!o||!isPartyMember(d.id)||!Array.isArray(d.e))return;
  conta.chegou++;o.vivo=performance.now();
  for(const e of d.e.slice(0,60)){
   if(!Array.isArray(e)||!N(e[1]))continue;
   const t=clamp(e[1],serverNow()-3000,serverNow()+400),k=e[0];
   // Atraso desta trilha: o que a rede levou, com uma folga curta para a oscilação.
   if('pl'.includes(k)){const need=clamp(serverNow()-t+35,90,450);if(!o.aoVivo){o.aoVivo=true;o.delay=need}else o.delay+=(need-o.delay)*(need>o.delay?.45:.05)}
   if(k==='p'&&e.slice(2,7).every(N))anda(o,t,e[2],e[3],e[4],e[5],clamp(e[6],30,1500),!!e[7],e[8]|0);
   else if(k==='s'&&N(e[2])&&N(e[3])){const u=o.trail.at(-1);if(u&&Math.hypot(u.x-e[2],u.y-e[3])<3)u.parou=true;else{anda(o,t,e[2],e[3],e[2],e[3],1,!!e[4],e[5]|0);const f=o.trail.at(-1);if(f)f.parou=true}}
   else if(k==='l'&&N(e[2]))RPLuta.canal(o,t,e[2],e[3],e.slice(4,20));
   else if(k==='d'&&e[2]>0&&N(e[2]))o.cues.push({t,fn:()=>levou(o,R(e[2]))})
   else if(k==='c'&&e[2]>0&&N(e[2]))o.cues.push({t,fn:()=>float(o.rx,o.ry-45,'+'+R(e[2]),'#a5f28f')})
   else if(k==='b')window.RPPets?.avisoDeAliado(o,String(e[2]),!!e[3])
  }
  if(o.cues.length>80)o.cues.splice(0,o.cues.length-80)
 }
 // Um passo entra na trilha com o começo e o fim: a tela já sabe onde ele termina e anda até lá sem esperar mais nada.
 function anda(o,t,x0,y0,x1,y1,ms,flip,dir){
  // Longe do que o servidor diz (ou em outro andar): não vale.
  if(Math.floor(y1/2048)!==Math.floor(o.y/2048)||Math.hypot(x1-o.x,y1-o.y)>420)return;
  const r=o.trail,ult=r.at(-1);
  if(ult&&Math.hypot(ult.x-x0,ult.y-y0)>240){r.length=0;o.head=null}
  while(r.length&&r.at(-1).t>t&&r.length>1)r.pop();
  const antes=r.at(-1);if(!antes||t-antes.t>1||Math.hypot(antes.x-x0,antes.y-y0)>2)r.push({t:Math.max(t,(antes?.t??-1e15)+1),x:x0,y:y0,moving:true,flip,dir});
  else Object.assign(antes,{flip,dir});
  r.push({t:Math.max(t+ms,r.at(-1).t+1),x:x1,y:y1,moving:true,flip,dir,vx:(x1-x0)/ms,vy:(y1-y0)/ms});
  while(r.length>16)r.shift()
 }
 function levou(o,n){
  float(o.rx,o.ry-42,'-'+n,'#ff9382');burst(o.rx,o.ry-17,'#c85d4e',5);o.dorAte=performance.now()+240
 }
 // As últimas camadas de damagePlayer entram depois deste arquivo: liga no primeiro quadro do jogo.
 let ligado=false;
 function liga(){
  if(!window.RPArte?.mob)return;ligado=true;
  const d=damagePlayer;damagePlayer=function(...x){const h=p.hp,r=d.apply(this,x);if(p.hp<h)dano(h-p.hp);return r}
 }
 const u=update;update=function(dt){if(!ligado)liga();u(dt);quadro()};
 return {lance,pet,cura,tem,estado:()=>({ligado:pronto,sala:!!sala,...conta})}
})();
