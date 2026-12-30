/* Rupterya. Web Audio para o mapa de Olimpo. Não acessa o servidor. */
(()=>{
'use strict';
// Trilha de 24/12/2026: uma música por lugar e uma por chefe, compostas para o jogo com gravações em domínio público (ferramentas/trilha/).
// Cada linha: arquivo, lugar, nome da música, segundos do laço, ambiente e, quando não é a do ambiente, a cena que chama a linha.
const tracks=[
 ['musicas/entrada','Rupterya','Antes da ruptura',165.517234,'altar','entrada'],
 ['musicas/cidade','Cidade central','A praça do portal',192,'cidade'],
 ['musicas/casa','Casa','Fogo baixo',232.727279,'casa'],
 ['mapas/sylvaren','Bosque de Sylvaren','A cabeça de pedra',172.173923,'bosque'],
 ['mapas/morvane','Morvane','Abaixo de Morvane',227.368413,'cursed'],
 ['mapas/cnossos','Ruínas de Cnossos','O fio de Astério',177.692313,'cnossos'],
 ['mapas/esgoto','Galerias do Esgoto','Água sem sol',180,'esgoto'],
 ['mapas/atrio','Átrio do Sol','Marcha para o mar',187.826077,'atrio'],
 ['mapas/altheon','Altheon','O dragão de mármore',192,'altheon'],
 ['mapas/nerethis','Nerethis','O barqueiro',172.8,'nerethis'],
 ['mapas/eter','Jardins do Éter','Cristal adormecido',192,'eter'],
 ['mapas/harpias','Campos das Harpias','Ninhos na tempestade',174.545465,'harpias'],
 ['mapas/coroa','Coroa da Aurora','O trono do sol',182.857143,'coroa'],
 ['mapas/muralhas','Muralhas de Kharveth','As paredes respiram',198.62068,'muralhas'],
 ['mapas/vorgath','Vorgath','Onde a pedra derrete',182.857143,'vorgath'],
 ['mapas/vorgath','Profundezas de Vorgath','Onde a pedra derrete',182.857143,'vorgath','fundo'],
 ['mapas/esgoto','Plague','Água sem sol',180,'plague'],
 ['mapas/dungeon','Dungeon','O que respira no fundo',205.714286,'dungeon'],
 ['musicas/gvg','Arena da GvG','Dois estandartes',152.380952,'atrio','gvg'],
 ['suspense/lago','Lago do Silêncio','O que a água guarda',146.666667,'lago'],
 ['suspense/tear','Tear do Avesso','Fios que não dormem',135,'tear'],
 ['suspense/serra','Matadouro de Ferro','O ferro ainda gira',144.761905,'serra'],
 ['chefes/grifo','Cume dos Ventos','O rei do vento',145.714286,'harpias','cume'],
 ['chefes/cavaleiro','Cripta do Ocaso','Galope sem rosto',134.4,'cursed','ocaso'],
 ['chefes/minotauro','Átrio de Bronze','O machado de bronze',153.043469,'cnossos','bronze'],
 ['chefes/medusa','Jardim de Pedra','Olhos que viram pedra',130.232562,'muralhas','jardim'],
 ['chefes/dragao','Caldeira Ancestral','A última brasa',147.692313,'vorgath','caldeira'],
 ['chefes/abismo','Trono da Fenda','O trono do abismo',144,'vorgath','fenda'],
 ['chefes/abismo','Salão da Rainha','O trono do abismo',144,'vorgath','rainha']];
// Mundos das rupturas (quests.json) e hunts do 55 ao 100 (hunts.json): tocam a de um lugar parecido; os três mundos de pesadelo têm a sua.
const MUNDO={varkhun:'tear',cais:'nerethis',fundicao:'vorgath',pomar:'bosque',salinas:'nerethis',mosteiro:'cursed',caravana:'gvg',geleira:'nerethis',piche:'vorgath',teatro:'eter',jardimossos:'cursed',estacao:'nerethis',barragem:'vorgath',enxame:'eter',mangueolhos:'bosque',arquivo:'vorgath',recife:'eter',invertida:'coroa',poco:'vorgath',ossario:'cnossos',bazar:'gvg',ruptura:'eter',dino:'bosque',rx_gosma:'esgoto',rx_ambar:'bosque',rx_pedra:'cnossos',rx_opera:'eter',rx_sol:'gvg',rx_mar:'nerethis',rx_luas:'cursed',rx_lago:'lago',rx_tear:'tear',rx_serra:'serra'};
const linhaDe=cena=>tracks.findIndex(q=>(q[5]||q[4])===cena),ENTRADA=linhaDe('entrada'),CIDADE=linhaDe('cidade');
const fundo=q=>'ambientes/'+q[4]+'.mp3',MUSICA=/^(musicas|mapas|chefes|suspense)\//;
// Laços novos levam 0,2 s de sobra em cada ponta: repete só o miolo. Nos ambientes (ferramentas/som-ambientes.py) ele tem segundos inteiros.
// Os dois ambientes antigos que continuam (cidade e altar) repetem o arquivo todo.
function gira(s,id){
 s.loop=true;
 if(!/^ambientes\/(cidade|altar)\.mp3$/.test(id)){s.loopStart=.2;s.loopEnd=.2+Math.floor(s.buffer.duration)}
}
const mixTime={music:3,amb:2};
const layers={music:new Map(),amb:new Map()};
let lastArea=-1,active=-1,arNoAr='',retryAfter=0,seqNo=0;
const get=id=>document.getElementById(id);
const a={music:.43,amb:.48,fx:.59,combate:.68,bichos:.61,asas:.63};
// Ajuste fixo por canal, por cima do volume que o jogador escolheu (o salvo no navegador continua valendo).
const trim={music:1,amb:1.2,fx:1,combate:1,bichos:1.6,asas:1.25};
// A música repete sem emenda; ao voltar a um mapa, continua de onde parou. A do chefe começa sempre do início.
const resume=new Map();

let muted=false,version='musicas',locked=false,ctx,master,bus={},key=-1,forced=-1,lastHowl=-99,lastStep=-99;
const prefs='rp-som-vol2';
try{
 const saved=JSON.parse(localStorage.getItem(prefs)||localStorage.getItem('rp-som-v1')||'{}');
 for(const k of Object.keys(a))if(Number.isFinite(saved[k]))a[k]=Math.min(1,Math.max(0,saved[k]));
 muted=saved.muted===true;
}catch{}
const stats={passos:0,uivos:0,mochila:0,ouro:0,portal:0,fogueira:0,lendario:0,mitico:0,piso:null,erros:[]};
const last={},memo=new Map(),voices=new Set(),samples={
 pedra:[1,2,3,4].map(i=>'passos/pedra-0'+i+'.wav'),
 terra:[1,2,3,4].map(i=>'passos/terra-0'+i+'.wav'),
 grama:[1,2,3,4].map(i=>'passos/grama-0'+i+'.wav'),
 uivo:['criaturas/lobisomem-01.mp3','criaturas/lobisomem-02.mp3'],
 mochila:['efeitos/mochila.wav'],ouro:[1,2,3].map(i=>'efeitos/ouro-'+i+'.wav'),
 portal:['efeitos/portal.wav'],fogueira:['efeitos/fogueira.mp3'],
 // Saque raro: toca com o cartão de item Lendário (4) ou Mítico (5).
 lendario:['efeitos/lendario.mp3'],mitico:['efeitos/mitico.mp3'],
 // Ofícios da casa (oficios.js): forja, fundição (melhoria que deu certo), forja que falhou, jóia encaixada e encantamento.
 // Altar da Encantadora (ferramentas/som-altar.py): só baixam quando a janela abre (prepara).
 ...Object.fromEntries(['peca','tira','selo','carga','runa','r0','r1','r2','r3','r4','sela','volta'].map(k=>['altar-'+k,['efeitos/altar-'+k+'.mp3']])),'altar-giro':[1,2,3].map(i=>'efeitos/altar-giro-'+i+'.mp3'),
 forja:['efeitos/forja.mp3'],fundicao:['efeitos/fundicao.mp3'],'forja-falha':['efeitos/forja-falha.mp3'],joia:['efeitos/joia.mp3'],encanto:['efeitos/encanto.mp3']
};
function volume(save){
 if(save)try{localStorage.setItem(prefs,JSON.stringify({...a,muted,scoreBank:version}))}catch{}
 if(ctx){
  for(const k of Object.keys(a))bus[k].gain.setTargetAtTime(a[k]*trim[k],ctx.currentTime,.022);
  master.gain.setTargetAtTime(muted?0:.91,ctx.currentTime,.025)
 }
 for(const b of [get('ra-button'),get('ra-top')])if(b)b.textContent=muted?'Som off':'♫ Som';
 get('ra-mute').textContent=muted?'Ativar som':'Silenciar';
 get('ra-mute').setAttribute('aria-pressed',String(muted));
 for(const b of box.querySelectorAll('[data-score]'))b.setAttribute('aria-pressed',String(b.dataset.score===version));
}
function decode(id){
 if(memo.has(id))return memo.get(id);
 for(const pool of Object.values(layers))if(pool.has(id))return Promise.resolve(pool.get(id).s.buffer);
 const work=(async()=>{
   let buf,src=window.RP_BANK?.[id];
   if(src?.includes('.')){
    // Arquivo separado do site. Só baixa quando o som é usado.
    const r=await fetch(src);if(!r.ok)throw Error('Som indisponível '+id);buf=await r.arrayBuffer()
   }else if(src){const data=atob(src);let b=new Uint8Array(data.length);for(let i=0;i<data.length;i++)b[i]=data.charCodeAt(i);buf=b.buffer}
   else throw Error('Som indisponível '+id);
   // Música de três minutos ocupa muita memória aberta: em 32 kHz é um terço menos, e o MP3 já não tem nada acima disso.
   if(MUSICA.test(id)&&window.OfflineAudioContext)try{return await new OfflineAudioContext(2,1,32000).decodeAudioData(buf.slice(0))}catch{}
   return ctx.decodeAudioData(buf)
 })().catch(e=>{memo.delete(id);stats.erros.push(id);console.warn(id,e);return null});
 memo.set(id,work);return work
}
function activate(){
 if(!ctx){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  ctx=new AC();master=ctx.createGain();
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-5;limiter.knee.value=4;limiter.ratio.value=12;limiter.attack.value=.004;limiter.release.value=.16;
  master.connect(limiter);limiter.connect(ctx.destination);
  for(const k of Object.keys(a)){bus[k]=ctx.createGain();bus[k].gain.value=a[k]*trim[k];bus[k].connect(master)}
  master.gain.value=muted?0:.91;
  follow();combat.warm(); for(const id of Object.values(samples).flat())if(!id.startsWith('efeitos/altar-'))decode(id)
 }
 if(ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{})
}
const onCover=()=>document.body.hasAttribute?.('data-cover');
function scene(){
 if(onCover()||get('rp-lobby')&&!get('rp-lobby').hidden||typeof p==='undefined'||!p||typeof Frontier==='undefined')return ENTRADA;
 const z=Frontier.huntAt(p);
 if(!z)return lastArea>=0?lastArea:CIDADE;
 // Vale o nome da cena do trecho onde o herói está (vorgath1 → vorgath).
 // A ruptura das quests usa os andares da dungeon: cada mundo dela toca a música do lugar que mais combina com ele (MUNDO); a do evento, a do bosque e, com o T-Rex, a da caldeira.
 const trecho=Lateral.faixa(z,p)?.cena||'',nome=trecho.replace(/\d+e?$/,''),cena=trecho==='dino4'?'caldeira':MUNDO[nome]||(/^dg\d/.test(z.key)?'dungeon':nome),i=linhaDe(cena);
 return lastArea=i<0?CIDADE:i
}
function retire(){
 if(!ctx)return;
 for(const pool of Object.values(layers))for(const [id,v] of pool){
  if(v.until>ctx.currentTime)continue;
  if(v.s.position&&!id.startsWith('chefes/'))resume.set(id,v.s.position());
  v.s.stop();v.s.disconnect();v.g.disconnect();pool.delete(id)
 }
}
// Sample our last envelope at the audio clock, including mid-teleport reversals.
function level(v,now){
 if(now<=v.at)return v.curve[0];
 const end=v.curve.length-1,f=(now-v.at)/v.duration*end;
 if(f>=end)return v.curve[end];
 const i=Math.floor(f);
 return v.curve[i]+(v.curve[i+1]-v.curve[i])*(f-i)
}
// Trilha em laço: o arquivo tem 0,2 s de sobra em cada ponta, e o miolo de `seg` segundos emenda nele mesmo.
function score(buffer,offset,now,out,seg){
 const s=ctx.createBufferSource(),from=offset%seg;
 s.buffer=buffer;s.loop=true;s.loopStart=.2;s.loopEnd=.2+seg;s.connect(out);s.start(now,.2+from);
 return {buffer,position:()=>(Math.max(0,ctx.currentTime-now)+from)%seg,stop(t){try{s.stop(t)}catch{}},disconnect(){s.disconnect()}}
}
function blend(channel,id,buffer,now,seg){
 const pool=layers[channel];
 let target=pool.get(id);
 if(!target){
  const g=ctx.createGain();g.gain.value=0;g.connect(bus[channel]);
  let s;
  if(channel==='music')s=score(buffer,resume.get(id)||0,now,g,seg);
  else{s=ctx.createBufferSource();s.buffer=buffer;gira(s,id);s.connect(g);s.start(now)}
  target={s,g,at:now,curve:[0],duration:1,until:Infinity};
  pool.set(id,target)
 }
 const all=Array.from(pool.values());
 for(const v of all)v.from=level(v,now);
 const outgoing=Math.hypot(...all.filter(v=>v!==target).map(v=>v.from));
 const total=Math.hypot(outgoing,target.from);
 const start=Math.atan2(target.from,outgoing);
 const length=total<.001?.65:id.startsWith('chefes/')?1.2:mixTime[channel],N=Math.ceil(length*40);
 // Rotate between the audible mix and the destination at constant power.
 for(const v of all){
  const p=v.g.gain;
  if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);
  else p.cancelScheduledValues(now);
  p.setValueAtTime(v.from,now);
  v.at=now;v.duration=length;v.until=v===target?Infinity:now+length+.04;
  v.curve=new Float32Array(N+1);v.curve[0]=v.from;
  for(let i=1;i<=N;i++){
   const x=i/N,k=x*x*(3-2*x),angle=start+(Math.PI/2-start)*k;
   const amplitude=total+(1-total)*k;
   const weight=v===target?Math.sin(angle):outgoing>0?v.from/outgoing*Math.cos(angle):0;
   const gain=i===N?(v===target?1:0):weight*amplitude;
   v.curve[i]=gain;p.linearRampToValueAtTime(gain,now+length*x)
  }
 }
}
async function follow(){
 if(!ctx)return;
 retire();
 const next=forced>=0?forced:scene();
 if(next===key&&(active===key||ctx.currentTime<retryAfter))return;
 key=next;const ticket=++seqNo,[id,map,title,seg]=tracks[next];
 retryAfter=Infinity;
 const mostra=()=>{get('ra-where').textContent=map;get('ra-title').textContent=title};
 const files=[id+'.mp3',fundo(tracks[next])];
 if(active===next&&arNoAr===files[1]){mostra();return}
 const [pm,pa]=files.map(decode);
 // O ambiente é pequeno e entra na frente; a música, assim que chegar.
 const amb=await pa;if(ticket!==seqNo)return;
 if(amb){blend('amb',files[1],amb,ctx.currentTime+.03);arNoAr=files[1]}
 const music=await pm;if(ticket!==seqNo)return;
 if(!music||!amb){retryAfter=ctx.currentTime+4;get('ra-where').textContent='Tentando carregar '+map;return}
 blend('music',files[0],music,ctx.currentTime+.03,seg);
 active=next;mostra();
 for(const name of memo.keys())if((MUSICA.test(name)||/^(ambientes|lugares)\//.test(name))&&!files.includes(name))memo.delete(name)
}
function travelMusic(){
 combat.reset();forced=-1;choose.value='-1';lastArea=-1;
 follow()
}
let preview=0;
// Sons da janela aberta: baixa e decodifica antes do primeiro uso, para o golpe não atrasar.
function prepara(prefixo){if(ctx)for(const k of Object.keys(samples))if(k.startsWith(prefixo))for(const id of samples[k])decode(id)}
// o (opcional): em = segundos até tocar, corta = segundos pulados da frente, no = recebe {para} para calar antes do fim.
function oficio(k,v=.8,o={}){
 const h={para(){h.fim=true;if(!h.s)return;const t=ctx.currentTime;h.g.gain.setTargetAtTime(0,t,.03);try{h.s.stop(t+.2)}catch{}}};
 fx(k,v,o.pan||0,o.altura||1,false,{...o,no:h});return h
}
async function fx(k,level=1,pan=0,rate=1,test=false,o=null){
 if(!ctx||muted||document.hidden)return;
 const token=preview,files=samples[k],pedido=ctx.currentTime;if(!files)return;
 const n=files.length;
 let i=Math.floor(Math.random()*n);
 if(n>1&&i===last[k])i=(i+1+Math.floor(Math.random()*(n-1)))%n;
 last[k]=i;
 const buf=await decode(files[i]);if(!buf||document.hidden||muted||test&&token!==preview||o?.no?.fim)return;
 const s=ctx.createBufferSource(),g=ctx.createGain(),time=ctx.currentTime,em=Math.max(time,pedido+(o?.em||0));
 // Som de um instante da tela que chegou tarde (arquivo ainda baixando) não toca fora de hora.
 if(o&&time-em>.25)return;
 s.buffer=buf;s.playbackRate.value=rate*(['portal','fogueira','lendario','mitico','fundicao','encanto'].includes(k)||k.startsWith('altar-')&&k!=='altar-giro'?1:.978+Math.random()*.044);
 
 g.gain.value=level;s.connect(g);
 if(k==='fogueira'){
  g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(level,time+.21);
  g.gain.setValueAtTime(level,time+3.2);g.gain.linearRampToValueAtTime(0,time+4.1);
 }
 if(ctx.createStereoPanner){const pos=ctx.createStereoPanner();pos.pan.value=Math.min(.8,Math.max(-.8,pan));g.connect(pos);pos.connect(bus[k==='fogueira'?'amb':'fx'])}
 else g.connect(bus[k==='fogueira'?'amb':'fx']);
 if(o){s.start(em,o.corta||0);if(o.no)Object.assign(o.no,{s,g})}else s.start();if(k==="fogueira")s.stop(time+4.15);if(test)voices.add(s);s.onended=()=>voices.delete(s);
 if(k==='uivo')stats.uivos++;else if(k in stats)stats[k]++;else if(/^(pedra|terra|grama)$/.test(k)){stats.passos++;stats.piso=k}
}
let lastCoin=-9,lastRare=-9;
function raro(rank){
 if(!ctx||rank<4||ctx.currentTime-lastRare<1.2)return;
 lastRare=ctx.currentTime;fx(rank>=5?'mitico':'lendario',rank>=5?.86:.78)
}
function coin(){
 if(!ctx||ctx.currentTime-lastCoin<.55)return;
 lastCoin=ctx.currentTime;fx('ouro',.81)
}
const combat=(()=>{
 const catalog={"q_carrasco":{"name":"Algoz do Lago","move":"walk","wing":false,"frames":[2,12],"first":"attack","second":"attack2","label":"Botas encharcadas e taco"},"q_tecelao":{"name":"Pesadelo","move":"walk","wing":false,"frames":[4,18],"first":"attack","second":"attack2","label":"Tesoura arrastada"},"q_acougueiro":{"name":"Açougueiro","move":"walk","wing":false,"frames":[4,20],"first":"attack","second":"attack2","label":"Avental de couro e serra"},"liz":{"name":"Lizardman","move":"walk","wing":false,"frames":[2,7],"first":"attack","second":"attack2","label":"Escamas e garras"},"kob":{"name":"Kobold Warrior","move":"run","wing":false,"frames":[1,5],"first":"attack1","second":"attack2","label":"Corrida de cota leve"},"w_goblin":{"name":"Goblin","move":"walk","wing":false,"frames":[0,3],"first":"attack","second":"attack2","label":"Passos furtivos"},"lance":{"name":"Lanceiro","move":"walk","wing":false,"frames":[0,3],"first":"attack","second":null,"label":"Estocada"},"hammer":{"name":"Berserker","move":"walk","wing":false,"frames":[1,4],"first":"attack","second":null,"label":"Golpe de martelo"},"pal":{"name":"Amazon","move":"walk","wing":false,"frames":[1,4],"first":"attack","second":null,"label":"Investida"},"w_orc":{"name":"Orc Mascarado","move":"walk","wing":false,"frames":[0,3],"first":"attack","second":null,"label":"Golpe brutal"},"w_witch":{"name":"Bruxa","move":"move","wing":false,"frames":[2],"first":"attack","second":null,"label":"Maldição"},"blood":{"name":"Blood Monster","move":"walk","wing":false,"frames":[1,5],"first":"attack","second":"attack2","label":"Investida viscosa"},"fly":{"name":"Flying Demon","move":"walk","wing":true,"frames":[1],"first":"attack","second":null,"label":"Sopro de enxofre"},"tiny":{"name":"Tiny Demon","move":"walk","wing":false,"frames":[2,6],"first":"attack","second":"attack2","label":"Arranhão"},"w_wolf":{"name":"Lobisomem","move":"run","wing":false,"frames":[0,3],"first":"attack","second":"attack2","label":"Bote"},"w_wolf_black":{"name":"Lobisomem Negro","move":"run","wing":false,"frames":[0,3],"first":"attack","second":"attack2","label":"Bote sombrio"},"w_wolf_white":{"name":"Lobisomem Branco","move":"run","wing":false,"frames":[0,3],"first":"attack","second":"attack2","label":"Bote glacial"},"w_wolf_red":{"name":"Lobisomem Rubro","move":"run","wing":false,"frames":[0,3],"first":"attack","second":"attack2","label":"Bote rubro"},"w_satyr1":{"name":"Sátiro Esmeralda","move":"walk","wing":false,"frames":[2,8],"first":"attack","second":null,"label":"Flecha da mata"},"w_satyr2":{"name":"Sátiro do Eclipse","move":"walk","wing":false,"frames":[2,8],"first":"attack","second":null,"label":"Flecha do eclipse"},"w_satyr3":{"name":"Sátiro Flautista","move":"walk","wing":false,"frames":[2,8],"first":"attack","second":null,"label":"Nota encantada"},"w_satyr":{"name":"Sátiro Arqueiro","move":"walk","wing":false,"frames":[0,4],"first":"attack","second":null,"label":"Disparo"},"w_centaur":{"name":"Centauro","move":"run","wing":false,"frames":[0,4],"first":"attack","second":null,"label":"Galope e corte"},"w_harpy":{"name":"Harpia","move":"move","wing":true,"frames":[2],"first":"attack","second":null,"label":"Rasante"},"w_minotaur":{"name":"Minotauro","move":"walk","wing":false,"frames":[0,4],"first":"attack","second":"attack2","label":"Machadada"},"w_gryphon":{"name":"Grifo Real","move":"move","wing":true,"frames":[1],"first":"attack","second":"attack2","label":"Bote do grifo"},"w_golem":{"name":"Golem de Pedra","move":"walk","wing":false,"frames":[2,8],"first":"attack","second":null,"label":"Ruptura de pedra"},"w_skeleton":{"name":"Guerreiro Esqueleto","move":"walk","wing":false,"frames":[0,3],"first":"attack","second":"attack2","label":"Lâmina de ossos"},"w_skull":{"name":"Caveira Venenosa","move":"walk","wing":false,"frames":[1,5],"first":"attack","second":null,"label":"Cuspe tóxico"},"w_watcher":{"name":"Olho Sepulcral","move":"idle","wing":true,"frames":[2],"first":"attack","second":null,"label":"Pulso sepulcral"},"w_rider":{"name":"Cavaleiro sem Cabeça","move":"run","wing":false,"frames":[0,2],"first":"attack","second":null,"label":"Corte espectral"},"w_mimic":{"name":"Mímico","move":"walk","wing":false,"frames":[2,8],"first":"attack","second":null,"label":"Mordida do baú"},"w_eye":{"name":"Olho Voador","move":"idle","wing":true,"frames":[2],"first":"attack","second":null,"label":"Raio ocular"},"w_gargoyle":{"name":"Gárgula","move":"move","wing":true,"frames":[2],"idle":[1],"first":"attack","second":"attack2","label":"Garras de pedra"},"w_cyclops":{"name":"Ciclope","move":"walk","wing":false,"frames":[1,7],"first":"attack","second":"attack2","label":"Pancada"},"w_gorgon1":{"name":"Górgona da Selva","move":"walk","wing":false,"frames":[1,7],"first":"attack","second":"attack2","label":"Bote da selva"},"w_gorgon3":{"name":"Górgona de Marfim","move":"walk","wing":false,"frames":[2,8],"first":"attack","second":"attack2","label":"Bote de marfim"},"w_medusa":{"name":"Medusa","move":"move","wing":false,"frames":[1],"first":"attack","second":"attack2","label":"Petrificação"},"w_gorgon2":{"name":"Górgona do Breu","move":"walk","wing":false,"frames":[1,7],"first":"attack","second":"attack2","label":"Bote do breu"},"w_drake":{"name":"Dragão Filhote","move":"move","wing":true,"frames":[1],"first":"attack","second":null,"label":"Bolha de fogo"},"w_imp":{"name":"Diabrete","move":"move","wing":false,"frames":[1,4],"first":"attack","second":null,"label":"Centelha"},"w_dragon":{"name":"Dragão Ancião","move":"run","wing":false,"frames":[1,5],"first":"attack","second":"attack2","label":"Mordida de dragão"},"w_cerberus":{"name":"Cérbero","move":"run","wing":false,"frames":[0,4],"first":"attack","second":null,"label":"Mordida tripla"},"w_demon":{"name":"Senhor do Abismo","move":"flying","wing":true,"frames":[2],"first":"attack","second":null,"label":"Chama do abismo"},"inf_condenado":{"name":"Condenado","move":"walk","wing":false,"frames":[3,7],"first":"attack","second":null,"avisa":true,"label":"Unhas da alma penada"},"inf_ardente":{"name":"Condenado em Chamas","move":"walk","wing":false,"frames":[3,7],"first":"attack","second":null,"avisa":true,"label":"Golpe em brasa"},"inf_diabrete":{"name":"Diabrete Rubro","move":"walk","wing":true,"frames":[1,5],"idle":[4],"first":"attack","second":"area","avisa":true,"label":"Cuspe de fogo"},"inf_cranio":{"name":"Crânio Ardente","move":"walk","wing":true,"frames":[1],"first":"attack","second":"area","avisa":true,"label":"Sopro entre os dentes"},"inf_olho":{"name":"Olho do Abismo","move":"walk","wing":true,"frames":[4],"first":"attack","second":"area","avisa":true,"label":"Raio do abismo"},"inf_anciao":{"name":"Ancião do Abismo","move":"walk","wing":false,"frames":[0,4],"first":"attack","second":"area","avisa":true,"label":"Magia sussurrada"},"w_rat":{"name":"Ratazana","move":"walk","wing":false,"frames":[0,3],"first":"attack","second":null,"avisa":true,"label":"Mordida"},"w_rat_gigante":{"name":"Ratazana Gigante","move":"walk","wing":false,"frames":[0,3],"first":"attack","second":null,"avisa":true,"label":"Mordida funda"},"w_slime":{"name":"Slime","move":"walk","wing":false,"frames":[2,6],"first":"attack","second":null,"avisa":true,"label":"Tapa ácido"},"w_slime_azul":{"name":"Slime Azul","move":"walk","wing":false,"frames":[2,6],"first":"attack","second":null,"avisa":true,"label":"Tapa de bolha"},"pg_mosca":{"name":"Moscas da Praga","move":"walk","wing":true,"frames":[1,5],"first":"attack","second":null,"avisa":true,"label":"Zumbido do enxame"},"pg_inchado":{"name":"Zumbi Inchado","move":"walk","wing":false,"frames":[3,7],"first":"attack","second":"area","avisa":true,"label":"Cuspe de pus"},"pg_varejeira":{"name":"Varejeira Gigante","move":"walk","wing":true,"frames":[1,5],"first":"attack","second":null,"avisa":true,"label":"Ferroada"},"pg_putrido":{"name":"Zumbi Pútrido","move":"walk","wing":false,"frames":[3,7],"first":"attack","second":"area","avisa":true,"label":"Bile podre"},"inf_cabeca":{"name":"Cabeça Alada","move":"walk","wing":true,"frames":[2],"first":"attack","second":"area","avisa":true,"label":"Baforada"},"inf_retorcido":{"name":"Retorcido","move":"walk","wing":false,"frames":[3,7],"first":"attack","second":null,"avisa":true,"label":"Garra quebrada"},"inf_vela":{"name":"Crânio de Vela","move":"walk","wing":true,"frames":[1],"first":"attack","second":"area","avisa":true,"label":"Cera fervente"},"inf_azul":{"name":"Condenado da Chama Azul","move":"walk","wing":false,"frames":[3,7],"first":"attack","second":null,"avisa":true,"label":"Garra azul"},"inf_cranio_azul":{"name":"Crânio de Chama Azul","move":"walk","wing":true,"frames":[1],"first":"attack","second":"area","avisa":true,"label":"Chama azul"},"inf_arvore":{"name":"Árvore dos Condenados","move":"walk","wing":false,"frames":[0,4],"first":"attack","second":"area","avisa":true,"label":"Fruto em brasa"},"inf_mina":{"name":"Mina de Crânios","move":"walk","wing":true,"frames":[2],"first":"attack","second":null,"avisa":true,"label":"Trombada"},"inf_krampus":{"name":"Krampus","move":"walk","wing":false,"frames":[0,4],"first":"attack","second":"area","avisa":true,"label":"Tocha arremessada"},"inf_caldeirao":{"name":"Diabo do Caldeirão","move":"walk","wing":false,"frames":[6],"first":"attack","second":"area","avisa":true,"label":"Concha de lava"},"w_rainha":{"name":"Rainha de Vorgath","move":"idle","wing":true,"frames":[2],"first":"attack","second":"attack2","avisa":true,"label":"Sopro do crânio"}};
 const keys=['q','e','r','f'];
 // Tempo, arquivo, ganho, altura e origem no alvo. A mesma sequência serve à audição.
 const cues={
  mage:{q:[[.12,'mage-q'],[.5,'mage-impacto',.74]],e:[[0,'mage-e']],r:[[.1,'mage-r',1,1,1]],f:[[0,'mage-f',1,1,1],[1.5,'mage-fim',1,1,1]]},
  pyro:{q:[[.12,'pyro-q'],[.5,'fogo',.42]],e:[[.1,'pyro-e'],[.3,'pyro-r',.5],[1.35,'pyro-r',.38]],r:[[.08,'pyro-r']],f:[[.1,'pyro-f'],[.82,'pyro-fim',1,1,1]]},
  monk:{q:[[.3,'monk-q']],e:[[0,'monk-e']],r:[[.28,'monk-r']],f:[[0,'monk-f']]},
  clerig:{q:[[.18,'mage-q',.72,1.32],[.5,'mage-contato',.6,1.2,1]],e:[[.1,'mage-e',.85,1.42]],r:[[.2,'mage-r',.6,1.38]],f:[[0,'mage-f',.8,1.3],[.42,'mage-fim',.8,1.28]]},
  viking:{q:[[.085,'raio']],e:[[0,'viking-e']],r:[[.19,'viking-r'],[.63,'viking-r',.71,1.17],[.98,'aco',.5]],f:[[0,'viking-f']]},
  glad:{q:[[.065,'corte']],e:[[.025,'provocar']],r:[[0,'avanco',.67],[.16,'escudo']],f:[0,1,2].map(i=>[.02+.33*i,'corte',.87,.9+.12*i])},
  cent:{q:[[.14,'escudo']],e:[[.025,'provocar',.94,.91]],r:[[0,'defesa']],f:[[0,'defesa',.66,.9],[.12,'escudo',.65],[.31,'escudo',.87,.79]]},
  arch:{q:[[0,'arch-q']],e:[[0,'arch-e']],r:[[0,'arch-r']],f:[[.08,'arch-f']]},
  sam:{q:[[.045,'katana'],[.224,'katana',.93,1.2]],e:[[0,'avanco',.92,1.37]],r:[[.05,'katana',1,.85],[.24,'ruptura',.86,1.13]],f:[0,1,2,3,4].map(i=>[.04+.15*i,'katana',.77,.91+.09*i])},
  dwarf:{q:[[.08,'viking-r',.56,.88],[.196,'rocha']],e:[[0,'avanco'],[.17,'escudo',.95,.84]],r:[[0,'granito']],f:[[.14,'pesado',.65],[.326,'ruptura']]}
 };
 const old=new Set(['aco','toque','arco','rocha','fogo','pesado','raio','garra','mordida']);
 const history={},lastAt={},activeSounds=new Set(),queue=[],seen=new WeakMap(),viu=new WeakMap(),landed=new WeakSet();
 let owner=null,cool={},epoch=0,previewID=0,poseCycle='',poseFrame=-1,sampleFrame=-1;
 stats.combate={};stats.asas=0;stats.criaturas={};
 // Variantes (Campos das Harpias, Coroa da Aurora) usam os sons do monstro original.
 // Chefe de quest com voz de outro bicho; os outros usam a do original. Os três de pesadelo têm a própria (som-pesadelos.js).
 const VOZ={q_gosma:'w_slime',q_colosso:'w_golem',q_maestro:'w_witch',q_campeao:'w_minotaur',q_leviata:'w_dragon',q_fera:'w_cerberus',q_tirano:'w_cyclops',q_carrasco:'q_carrasco',q_tecelao:'q_tecelao',q_acougueiro:'q_acougueiro'};
 const base=id=>VOZ[id]||window.RP_VARIANTES?.[id]||id;
 const mob=(id,k)=>base(id)+'/'+k;
 const count=name=>name.endsWith('/movimento')||name.endsWith('/ataque')||name==='mage-base'?2:name.startsWith('pesadelos/')?pesadelos.vezes(name):old.has(name)?4:1;
 function file(name,i){
  const folder=name.startsWith('pesadelos/')?'':name.includes('/')?'bestiario/':old.has(name)?'combate/':'magia/';
  return folder+name+(count(name)>1?'-'+i:'')+'.mp3'
 }
 function warm(){
  const list=['mage-base','mage-contato','mage-q','mage-impacto','mage-e','mage-r','mage-f','mage-fim','raio','aco','toque','fogo','corte','pesado','rocha','arco','faisca'];
  let j=0;
  function load(){
   for(let i=0;i<3&&j<list.length;i++,j++)decode(file(list[j],1));
   if(j<list.length)setTimeout(load,70)
  }
  load()
 }
 // Cada mapa pré-carrega as criaturas próximas, uma só vez por espécie.
 const prepared=new Set();
 function prefetch(id){
  if(prepared.has(id)||!ctx)return;
  prepared.add(id);
  const q=catalog[base(id)];
  for(const k of ['movimento','ataque','queda',q.avisa&&'alerta',q.second==='area'&&'ataque2'].filter(Boolean)){
   const name=mob(id,k);for(let j=1;j<=count(name);j++)decode(file(name,j))
  }
 }
 const audible=()=>!!ctx&&!muted&&!document.hidden&&ctx.state!=='closed';
 const playing=()=>!onCover()&&audible()&&p&&!p.dead&&!get('ra-box')?.open&&!get('rp-poses')?.open&&get('rp-lobby')?.hidden!==false;
 function play(name,o=null,amount=1,rate=1,group='',limit=.075,preview=false){
  if(!name||(preview?!audible():!playing()))return;
  const [id,event]=name.split('/'),motion=event==='movimento',wing=motion&&catalog[base(id)]?.wing;
  const channel=wing?'asas':event?'bichos':'combate';
  if(!a[channel])return;
  const dx=o&&o!==p?(o.x-p.x)/32:0,dy=o&&o!==p?(o.y-p.y)/32:0;
  const d=Math.hypot(dx,dy),radius=motion?7.6:12;
  if(!(d<radius))return;
  const now=ctx.currentTime,tag=group||name;
  if(!preview){
   if(now-(lastAt[tag]??-10)<limit)return;
   let air=0,steps=0;
   for(const v of activeSounds){if(v.wing)air++;else if(v.motion)steps++}
   if((wing&&air>=2)||(motion&&!wing&&steps>=3)||activeSounds.size>=(motion?7:event?10:14))return;
   const type=wing?'air':'steps';
   if(motion&&now-(lastAt[type]??-10)<(wing?.195:.101))return;
   if(motion)lastAt[type]=now;
   lastAt[tag]=now
  }
  let i=1+Math.floor(Math.random()*count(name));
  if(i===history[name])i=i%count(name)+1;history[name]=i;
  const v={epoch,preview,token:previewID,motion,wing};
  activeSounds.add(v);
  decode(file(name,i)).then(b=>{
   if(!b||v.epoch!==epoch||!audible()||(preview?v.token!==previewID:!playing())||ctx.currentTime-now>.28){activeSounds.delete(v);return}
   const s=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner?.();
   v.s=s;v.g=g;s.buffer=b;
   const fixed=name.startsWith('mage-')||name==='w_cyclops/ataque2'||name==='w_cyclops/carga'||name==='pyro-f';
   s.playbackRate.value=rate*(fixed?1:.968+Math.random()*.064);
   const gain=motion?Math.min(1,1.2*(1-d/radius)):Math.min(1,1.16*(1-d/radius));
   g.gain.value=amount*gain*(fixed?1:.965+Math.random()*.035);s.connect(g);
   if(pan){pan.pan.value=Math.max(-.82,Math.min(.82,dx/7));g.connect(pan);pan.connect(bus[channel])}
   else g.connect(bus[channel]);
   s.onended=()=>{activeSounds.delete(v);s.disconnect();g.disconnect();pan?.disconnect()};
   s.start();if(wing)stats.asas++;
   if(event){const rec=stats.criaturas[id]??={};rec[event]=(rec[event]||0)+1}
   else stats.combate[name]=(stats.combate[name]||0)+1
  })
 }
 function fadeOld(previewOnly){
  if(!ctx)return;
  for(const v of activeSounds){
   if(previewOnly&&!v.preview)continue;
   if(v.s){const now=ctx.currentTime;v.g.gain.setTargetAtTime(0,now,.027);v.s.stop(now+.145)}
   activeSounds.delete(v)
  }
 }
 function reset(){
  epoch++;queue.length=0;owner=p;cool={...p?.cd};fadeOld(false);pesadelos.reset();
  for(const k in lastAt)delete lastAt[k]
 }
 function enqueue(delay,name,o,vol=1,rate=1,group='',valid=null){
  if(playing())queue.push({time:worldTime+Math.max(0,delay),name,o,vol,rate,group,valid})
 }
 function basic(h){
  if(p.c.type==='ranged'&&!h.melee)return;
  const k=({viking:'pesado',dwarf:'rocha',sam:'katana',cent:'pesado',mage:'pesado'})[p.id]||'corte';
  const check=()=>p.pendingHit===h;
  enqueue(h.at-worldTime-(k==='rocha'?.051:.1),k,p,.84,1,'basico',check);
  if(p.id==='viking'&&p.vkRune?.until>worldTime)enqueue(h.at-worldTime-.05,'faisca',p,.57,1,'runa',check)
 }
 function shot(strong){
  const name=p.id==='mage'||p.id==='clerig'?(strong?'mage-q':'mage-base'):p.id==='pyro'?(strong?'pyro-q':'fogo'):'arco';
  play(name,p,strong?1:.84,1,'disparo')
 }
 const number=k=>k==='strongattack'?4:Number(k.slice(-1))||1;
 const action=(id,n)=>mob(id,'ataque'+(n>1&&window.RP_BANK['bestiario/'+id+'/ataque'+n+'.mp3']?n:''));
 function enemy(m,wind,move){
  const id=m.id,q=catalog[base(id)],b=m.bite;if(!q||!b)return;
  const key=(id==='kob'?m.fullAttack?.k:null)||move||m.action||'attack';
  const n=number(key);
  const ok=()=>!m.dead&&m.bite===b&&!(m.stun>worldTime)&&!m.returning;
  if(id==='w_cyclops'&&n===2){
   const t=RPBestiary.rhythms[id][1][0]/RPFull.kits[id].anims.attack2.n;
   enqueue(2*t,mob(id,'carga'),m,.85,1,'olho',ok);
   enqueue(9*t,action(id,2),m,1,1,'laser',ok);
   return
  }
  if(id==='w_witch')enqueue(.025,mob(id,'alerta'),m,.39,1.37,'bruxa-carga',ok);
  if(['w_cyclops','w_minotaur','w_dragon','w_cerberus','w_demon','w_orc','w_harpy','w_gryphon','d_rex'].includes(id)&&m.seq%3===1)
   play(mob(id,'alerta'),m,.59,1,'aviso',1.35);
  if(id==='w_harpy'||id==='w_gryphon')enqueue(.055,mob(id,'movimento'),m,.94,1,'asa-'+id,ok);
  const lead=b.melee?(id==='w_golem'?.048:.088):.046;
  enqueue(wind-lead,action(id,n),m,1,b.big?.9:1,'golpe-'+id,ok);
  // Golpe em área: o que cai no chão tem som próprio, no ponto marcado e na hora do dano.
  if(b.big&&q.second==='area')enqueue(b.end-worldTime-.09,mob(id,'ataque2'),b.at,1,1,'area-'+id,()=>!m.dead&&!(m.stun>worldTime)&&!m.returning)
 }
 // Monstro não geme quando apanha, só quando morre (pedido do dono, 25/12/2026: "ele só deve fazer o barulho quando morre"). O que se ouve no golpe é a arma ou a magia.
 // `pinga`: golpe seguido da mesma magia (furacão de fogo); só o primeiro faz som. A morte sempre faz.
 let calado=false;
 function pinga(fn){calado=true;try{fn()}finally{calado=false}}
 function impact(m,hero){
  if(!p||!m||calado&&hero&&m.hp>0)return;
  if(!hero){play('toque',p,.68,.9,'dano-jogador',.15);return}
  const dead=m.hp<=0;
  if(dead&&catalog[base(m.id)])play(mob(m.id,'queda'),m,1,1,'queda',.105);
  const caster=['mage','pyro','clerig'].includes(p.id);
  if(caster){
   const projectile=shots.find(s=>s.m===m&&!s.done&&Math.hypot(s.x-m.x,s.y-(m.y-22))<23);
   if(projectile)play(p.id==='mage'?(projectile.rpQ?'mage-impacto':'mage-contato'):'fogo',m,projectile.rpQ?.74:.49,p.id==='mage'?1:.76,'impacto',.106);
   return
  }
  if(['viking','glad','sam','cent','arch'].includes(p.id))play('aco',m,.38,1.1,'impacto',.148)
 }
 function skillSound(k){
  if(k==='q'&&['mage','pyro'].includes(p.id))return;
  const dest=target?{x:target.x,y:target.y}:p;
  for(const [delay,name,v,r,at] of cues[p.id]?.[k]||[])enqueue(delay,name,at?dest:p,v,r,'skill-'+name)
 }
 function tick(){
  if(!p)return;
  if(owner!==p)reset();
  for(const k of keys){
   const until=p.cd?.[k]||0;
   if(until>worldTime&&until>(cool[k]||0))skillSound(k);
   cool[k]=until
  }
  for(let i=queue.length-1;i>=0;i--){
   const v=queue[i];if(v.time>worldTime)continue;
   queue.splice(i,1);
   if(!v.valid||v.valid())play(v.name,v.o,v.vol,v.rate,v.group)
  }
  pesadelos.serra()
 }
 // O passo de um monstro curto pode terminar antes do próximo quadro de contato.
 function stepMob(o){
  const q=catalog[base(o.id)];
  if(!q||q.wing||o.dead||o.passive||!o.step||landed.has(o.step)||!playing())return;
  landed.add(o.step);
  play(mob(o.id,'movimento'),o,o.aggro?.8:.62,1,'passo-'+o.id,.17)
 }
 function wing(o,key,f){
  const id=o.id,q=catalog[base(id)];
  if(!q||o.dead||o.passive||!playing()||Math.hypot(o.x-p.x,o.y-p.y)>9*32)return;
  prefetch(id);
  // Quem tem `avisa` grita ao perceber o herói: uma vez por perseguição, um bicho de cada vez.
  if(q.avisa&&o.aggro){if(worldTime-(viu.get(o)??-9)>6)play(mob(id,'alerta'),o,.85,1,'viu',1.1);viu.set(o,worldTime)}
  const token=key+':'+f;
  if(seen.get(o)===token)return;
  seen.set(o,token);
  if(['transition','special','appear','jump'].includes(key)&&f===0&&o.aggro)play(mob(id,'alerta'),o,.71,1,'alerta-'+id,1.2);
  if(!q.wing){if(o.step&&q.frames.includes(f)&&['run','walk','move','dash'].includes(key))stepMob(o);return}
  if(!['idle','walk','move','flying'].includes(key)||id==='w_demon'&&key!=='flying')return;
  if((key==='idle'&&q.idle||q.frames).includes(f))play(mob(id,'movimento'),o,o.aggro?.94:.79,1,'asa-'+id,.32)
 }
 // A galeria e o painel usam as mesmas marcações dos ataques em combate.
 function restart(){
  previewID++;poseCycle='';poseFrame=sampleFrame=-1;fadeOld(true)
 }
 function demo(name,amount=.93,rate=1){play(name,null,amount,rate,'',0,true)}
 function pose(id,key,f,n,running,cycle){
  const seq=id+'-'+key+'-'+cycle;
  const from=seq!==poseCycle||f<poseFrame?-1:poseFrame;
  poseCycle=seq;poseFrame=f;
  if(!running||from===f)return;
  const at=i=>from<i&&f>=i;
  if(key==='transformation'&&at(0)){fx('uivo',.75);return}
  const q=catalog[base(id)];
  if(q){
   if(key==='death'||key==='hurt'){if(at(0))demo(mob(id,key==='death'?'queda':'dano'));return}
   if(['special','jump','transition','appear'].includes(key)){if(at(0))demo(mob(id,'alerta'));return}
   if(['run','walk','move','flying','dash'].includes(key)||key==='idle'&&q.wing&&id!=='w_demon'){
    const contacts=key==='idle'&&q.idle||q.frames;
    if(contacts.some(i=>at(i%n)))demo(mob(id,'movimento'));return
   }
   if(key==='attack2'&&id==='w_cyclops'){
    if(at(2))demo(mob(id,'carga'),.83);
    if(at(9))demo(action(id,2));return
   }
   if(!/^(attack|strongattack)/.test(key))return;
   const j=number(key),hit=RPBestiary.rhythms[id]?.[j-1]?.[1]??Math.floor(n*.52);
   if(at(Math.max(0,hit-1)))demo(action(id,j));
   if(at(1)&&(id==='w_harpy'||id==='w_gryphon'))demo(mob(id,'movimento'),.71);
   return
  }
  if(!/^(attack|melee|throw|buffsword|thrustattack|block|dash)/.test(key))return;
  const actor=id==='skel'?'mage':id;
  const effect=key==='buffsword'?'provocar':key==='block'&&actor==='viking'?'raio':key==='throw'?'viking-r':key==='dash'?'avanco':key==='melee'?'pesado':({mage:'mage-q',pyro:'pyro-q',glad:'corte',viking:'pesado',dwarf:'rocha'})[actor]||'corte';
  if(at(key==='throw'?2:Math.max(0,Math.floor(n*.36))))demo(effect)
 }

 function remote(m,event){
  if(!catalog[base(m.id)]||m.passive)return;
  const g=grave(m);
  if(event==='attack'||event==='attack2')play(action(m.id,number(event)),m,1,g,'golpe-'+m.id);
  else if(event==='death')play(mob(m.id,'queda'),m,1,g,'queda',.105)
 }
 // Chefe de quest usa a voz do bicho de que veio, mais lenta e grave: corpo grande, voz grande.
 const PROPRIA=new Set(['q_carrasco','q_tecelao','q_acougueiro']),grave=m=>m.cfg?.quest&&m.cfg.boss&&!PROPRIA.has(m.id)?.7:1; // os três de pesadelo têm voz própria
// @include som-pesadelos.js
 // Golpe de chefe (chefes-golpes.js): o aviso na hora em que a área acende e o ataque dele em cada parte que bate.
 function golpeChefe(m,w){
  if(PROPRIA.has(m.id)&&pesadelos.golpe(m,w))return;
  const id=m.id,g=grave(m),ok=()=>!m.dead&&m.wind===w&&!(m.stun>worldTime);let ultimo=-1;
  play(mob(id,'alerta'),m,.75,g,'aviso-chefe',.9);
  w.fases.forEach((f,i)=>{if(!f.fator||f.t-ultimo<.29)return;ultimo=f.t;enqueue(w.from+f.t-worldTime-.07,action(id,i%2?1:2),m,1,g*(i%2?1.06:.94),'golpe-'+id+i,()=>ok()||worldTime>=w.end-.1)})
 }
 // Sons das mecânicas (chefes-mecanicas.js).
 const CENA={casca:['aco',1.7],quebra:['rocha',1.45],alma:['mage-impacto',1.5],tonto:['pesado',.8]};
 function cena(o,nome,vol=1){const c=CENA[nome];if(c)return play(c[0],o,vol,c[1],'mec-'+nome,.07);if(o.id)play(nome==='golpe2'?action(o.id,2):mob(o.id,nome),o,vol,nome==='golpe2'?.86:1,'mec-'+nome,.4)}
 return {pesadelos,golpeChefe,cena,basic,shot,enemy,impact,pinga,tick,wing,stepMob,pose,restart,reset,warm,remote}
})();
function step(o){
 if(!ctx||o!==p||o.dead||o.samDash||ctx.currentTime-lastStep<.112)return;
 lastStep=ctx.currentTime;
 const z=Frontier.huntAt(o),tile=z?.footsteps?.[(o.gy%64)*64+o.gx];
 const floor=({p:'pedra',g:'grama',t:'terra'})[tile]||'pedra';
 fx(floor,floor==='pedra'?.62:.8,stats.passos%2?.065:-.065)
}
function awaken(o){
 if(!ctx||!p||p.dead||o.dead||!o.id.startsWith('w_wolf')||ctx.currentTime-lastHowl<2.85)return;
 const dx=o.gx-p.gx,d=Math.hypot(dx,o.gy-p.gy);
 if(d>12)return;lastHowl=ctx.currentTime;
 fx('uivo',1.05/(1+.08*d),dx/11);
}
const quadroFx=(g,nome,x,y,t)=>{const a=window.RPOlympFX?.efeitos[nome];if(a)RPOlympFX.sprite(g,nome,Math.min(a.l?1e9:a.n-1,Math.floor(t*50))%a.n,x,y)};
let flameLoop,loadingFire=false;
async function fireVolume(){
 if(!ctx||document.hidden||typeof p==='undefined'||!p)return;
 const floor=Frontier.huntAt(p);
 let dx=100,dy=100;
 for(const [x,y] of floor?.fires||[]){
  const a=x+.5-p.x/32,b=y+floor.base+.5-p.y/32;
  if(a*a+b*b<dx*dx+dy*dy){dx=a;dy=b}
 }
 const dist=onCover()||box.open||get('rp-lobby')?.hidden===false||p.dead?20:Math.hypot(dx,dy);
 const gain=Math.max(0,1-dist/7.5)**1.25;
 if(!flameLoop&&gain>0&&!loadingFire&&!muted){
  loadingFire=true;const buf=await decode(samples.fogueira[0]);loadingFire=false;if(!buf)return;
  const s=ctx.createBufferSource(),g=ctx.createGain(),st=ctx.createStereoPanner?.();
  s.buffer=buf;s.loop=true;s.connect(g);g.gain.value=0;
  if(st){g.connect(st);st.connect(bus.amb)}else g.connect(bus.amb);
  s.start();flameLoop={s,g,st};stats.fogueira++;
  return fireVolume()
 }
 if(flameLoop){
  const t=ctx.currentTime,{g,st,s}=flameLoop;
  if(gain===0){g.gain.setTargetAtTime(0,t,.08);s.stop(t+.55);flameLoop=null}
  else{g.gain.setTargetAtTime(gain*1.14,t,.12);if(st)st.pan.setTargetAtTime(dx/10,t,.1)}
 }
}
// Sons presos a um lugar nos mapas de lado: LateralCenas.CENAS[cena].vida.sons=[[tipo, x em px da faixa, raio em px, volume 0 a 1]]; na casa, faixa.sons.
// Um laço por tipo: vários fogos perto somam num só, com o estéreo no meio deles. Tocam os quatro mais fortes.
const lugar=new Map();
function fontes(){
 if(muted||onCover()||get('rp-lobby')?.hidden===false||typeof Lateral==='undefined'||typeof p==='undefined'||!p)return [];
 const z=Frontier.huntAt(p);if(!Lateral.de(z))return [];
 const f=Lateral.faixa(z,p),v=LateralCenas.CENAS[f.cena]?.vida,x=p.x-Lateral.origem(f),soma={};
 // Andar espelhado da dungeon: as posições viram junto com o cenário. A entrada sorteada da dungeon também soa (dungeon.js).
 const lista=(f.sons||v?.sons||(v?.fogos||[]).map(q=>[/_queda$/.test(q[0])?'lavaqueda':'fogo',q[2],300,.8]));
 for(const [tipo,sx,raio,vol=1] of [...lista,...window.RPDungeon?.sons(z,f)||[]]){
  const k=1-Math.abs(sx-x)/raio;if(!(k>0)||!window.RP_BANK['lugares/'+tipo+'.mp3'])continue;
  const g=(vol*k*k*(3-2*k))**2,t=soma[tipo]??=[0,0];t[0]+=g;t[1]+=g*(sx-x)
 }
 return Object.entries(soma).map(([tipo,[g,s]])=>[tipo,Math.min(1,Math.sqrt(g)),s/g]).sort((a,b)=>b[1]-a[1]).slice(0,4)
}
function lugares(){
 if(!ctx||document.hidden)return;
 const t=ctx.currentTime,lista=fontes();
 for(const [tipo,v] of lugar)if(!lista.some(q=>q[0]===tipo)){
  lugar.delete(tipo);if(v.s){v.g.gain.setTargetAtTime(0,t,.16);v.s.stop(t+1.2)}
 }
 for(const [tipo,g,dx] of lista){
  const v=lugar.get(tipo),id='lugares/'+tipo+'.mp3';
  if(v?.s){v.g.gain.setTargetAtTime(g*1.1,t,.2);v.pan?.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,dx/420)),t,.15)}
  else if(!v){
   const n={};lugar.set(tipo,n);
   decode(id).then(b=>{
    if(!b||lugar.get(tipo)!==n){if(!b)setTimeout(()=>lugar.get(tipo)===n&&lugar.delete(tipo),5000);return}
    const s=ctx.createBufferSource(),e=ctx.createGain(),pan=ctx.createStereoPanner?.();
    s.buffer=b;gira(s,id);e.gain.value=0;s.connect(e);if(pan){e.connect(pan);pan.connect(bus.amb)}else e.connect(bus.amb);
    s.onended=()=>{s.disconnect();e.disconnect();pan?.disconnect()};
    s.start(0,Math.random()*(b.duration-.5));Object.assign(n,{s,g:e,pan});lugares()
   })
  }
 }
}
window.RPSom={step,awaken,stats,coin,raro,fx,combat,oficio,prepara,scene:()=>tracks[key]?.[0],activate,
 state:()=>({versao:version,musica:tracks[active]?tracks[active][0]+'.mp3':null,ambiente:tracks[active]?fundo(tracks[active]):null,lugares:Object.fromEntries([...lugar].map(([k,v])=>[k,[v.g?.gain.value||0,v.pan?.pan.value||0]])),fogo:flameLoop?.g.gain.value||0,muted})};
const ui=document.createElement('div');ui.id='ra';
ui.innerHTML=`<button type="button" id="ra-button">♫ Som</button>
<dialog id="ra-box" aria-label="Sons de Rupterya">
 <header><div><small>RUPTERYA &nbsp; / &nbsp; TRILHA SONORA</small><h2 id="ra-title">Trilha do jogo</h2><span id="ra-where"></span></div><button id="ra-x" aria-label="Fechar">×</button></header>
 
 <select id="ra-select" aria-label="Ouvir um mapa"><option value="-1">Acompanhar personagem</option>${tracks.map((q,i)=>'<option value="'+i+'">'+q[1]+'</option>').join('')}</select>
 <div class="ra-vol">${Object.keys(a).map((k,i)=>'<label>'+['Música','Ambiente','Efeitos','Habilidades','Criaturas','Asas'][i]+'<input type="range" min="0" max="100" value="'+Math.round(a[k]*100)+'" data-k="'+k+'" aria-label="'+['Música','Ambiente','Efeitos','Habilidades','Criaturas','Asas'][i]+'"><output>'+Math.round(a[k]*100)+'%</output></label>').join('')}</div>
 <div class="ra-test"><canvas width="132" height="104" id="ra-wolf"></canvas><div><small>TESTAR EFEITOS</small>
 <div class="ra-grid">${['Pedra','Terra','Grama','Uivo','Mochila','Ouro','Portal','Fogueira'].map(k=>'<button data-fx="'+k.toLowerCase()+'">'+k+'</button>').join('')}</div></div></div>
 <footer><button id="ra-mute">Silenciar</button><button id="ra-done">Voltar ao jogo</button></footer></dialog>`;
document.body.append(ui);
const box=get('ra-box'),button=get('ra-button'),choose=get('ra-select'),top=document.createElement('button');
top.id='ra-top';top.className='small';document.querySelector('.topright')?.prepend(top);
let pausedBefore=false,anim=0,kind='idle',since=0;
function animate(now){
 if(!box.open)return;
 const g=get('ra-wolf').getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,132,104);
 const t=Math.max(0,(now-since)/1000);
 if(kind==='fogueira'&&t<4.15){quadroFx(g,'fogueira',66,88,t);anim=requestAnimationFrame(animate);return}
 if(kind==='portal'&&t<1.45){
  quadroFx(g,'chegada',66,96,t);
  anim=requestAnimationFrame(animate);return
 }
 if(typeof ready!=='undefined'&&ready&&typeof RPFull!=='undefined'&&RPFull.kits?.w_wolf){
  if(kind==='walk'||kind==='ouro'||kind==='mochila'){
    const id=RPFull.kits[p?.id]?.anims?.walk?p.id:'glad',u=RPFull.kits[id];
    const k=kind==='walk'&&t<1.2?'walk':'idle',a=u.anims[k];
    if(a){const f=k==='walk'?Math.floor(t/.6*a.n)%a.n:Math.floor(now*.007)%a.n;
     const zoom=Math.min(68/(u.height||48),2.2);
     RPFull.draw(g,id,k,f,66,91,zoom,!!u.mirror)}
    if(kind!=='walk'&&t<1.4){g.fillStyle='#ffe8a7';g.font='bold 12px system-ui';g.textAlign='center';g.fillText(kind==='ouro'?'+ Ouro':'Mochila',66,15)}
    anim=requestAnimationFrame(animate);return
  }
  const id='w_wolf',actor=RPFull.kits[id],key=kind==='howl'?(t<.6?'transformation':t<3?'idle':'idlehuman'):'idlehuman',a=actor.anims[key];
  if(a){const f=key==='transformation'?Math.min(a.n-1,Math.floor(t/.6*a.n)):Math.floor(now*.007)%a.n;
    const zoom=Math.min(77/actor.height,104/actor.foot,66/Math.max(actor.ax,a.w-actor.ax));
    RPFull.draw(g,id,key,Math.max(0,f),66,96,zoom,!!actor.mirror)}
 }
 anim=requestAnimationFrame(animate)
}
function endSample(){
 preview++;
 for(const s of voices){try{s.stop()}catch{}}
 voices.clear();
 for(const b of box.querySelectorAll('[data-fx]'))b.classList.remove('ra-playing')
}
function open(){
 activate();if(box.open)return;
 if(typeof paused!=='undefined'&&window.RP_LOCAL){pausedBefore=paused;paused=true;locked=true}
 box.showModal();kind='idle';anim=requestAnimationFrame(animate);fireVolume()
}
function close(){box.close()}
box.onclose=()=>{endSample();cancelAnimationFrame(anim);if(locked){paused=pausedBefore;locked=false}choose.value='-1';forced=-1;follow();fireVolume()};
button.onclick=top.onclick=open;get('ra-done').onclick=get('ra-x').onclick=close;
get('ra-mute').onclick=()=>{muted=!muted;volume(true)};
choose.onchange=()=>{forced=Number(choose.value);follow()};
for(const r of box.querySelectorAll('input'))r.oninput=()=>{a[r.dataset.k]=r.value/100;r.nextElementSibling.textContent=r.value+'%';volume(true)};
for(const b of box.querySelectorAll('[data-fx]'))b.onclick=()=>{
 endSample();const k=b.dataset.fx,n=preview;
 if(muted){muted=false;volume(true)}
 b.classList.add('ra-playing');
 setTimeout(()=>{if(n===preview)b.classList.remove('ra-playing')},({fogueira:4140,mochila:700,ouro:480,portal:1450,uivo:3170})[k]||1200);
 since=performance.now();
 if(['pedra','terra','grama'].includes(k)){
  kind="walk";for(let j=0;j<4;j++)setTimeout(()=>{if(box.open&&preview===n)fx(k,.94,j%2?.09:-.09,1,true)},j*300)
 }else{kind=k==='uivo'?'howl':k;fx(k,k==='portal'?.74:1,0,1,true)}
};
box.addEventListener('keydown',e=>e.stopPropagation());box.addEventListener('pointerdown',e=>e.stopPropagation());
function buttons(){
 const l=get('rp-lobby'),home=l&&!l.hidden;button.hidden=!home&&top.offsetWidth>0;document.body.classList.toggle('rp-sem-som',button.hidden);
 button.classList.toggle('ra-home',!!home)
}
function watchPacks(){
 const layer=get('kt');
 if(!layer)return;
 new MutationObserver(list=>{
  if(!box.open&&list.some(m=>m.target.matches('[data-pack]')&&!m.target.hidden&&m.oldValue!==null))fx('mochila',.98)
 }).observe(layer,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['hidden']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watchPacks,{once:true});
else watchPacks();
const inv=get('rp-inv'),bag=get('rp-bag');
if(inv&&bag){
 let openBag=!inv.hidden&&!bag.hidden;
 const change=new MutationObserver(()=>{
  const show=!inv.hidden&&!bag.hidden;
  if(!openBag&&show&&!box.open)fx('mochila',.98);
  openBag=show
 });
 for(const node of [inv,bag])change.observe(node,{attributes:true,attributeFilter:['hidden']})
}
for(const k of ['pointerdown','keydown','touchend'])window.addEventListener(k,activate,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{})});
window.addEventListener('rp-hunt-travel',event=>{if(!event.detail?.walking)fx('portal',.72);travelMusic();fireVolume()});
const lobby=get('rp-lobby');if(lobby)new MutationObserver(()=>{combat.reset();follow()}).observe(lobby,{attributes:true,attributeFilter:['hidden']});
setInterval(()=>{buttons();follow();fireVolume();lugares()},185);volume(false);buttons()
})();
