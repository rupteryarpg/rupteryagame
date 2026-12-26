// Motor dos efeitos. Três partes:
//   Folhas          os desenhos: cada efeito é montado uma vez no aparelho (efeitos-forno.js, com a biblioteca pixelfx, num Worker) e fica guardado
//   RPOlympFX.emit  o que está tocando agora, onde, em que camada
//   RPArte          (efeitos.js) qual efeito é de qual habilidade, golpe e monstro
// 1 px do efeito é 1 px do jogo: nada é esticado. Efeito maior ou para um corpo mais alto é outra folha, desenhada no tamanho certo.
(function motor(){
'use strict';
// @include efeitos-meta.js
// @include efeitos-quests.js
// Folha pronta (os golpes dos chefes do dono): baixa a imagem em vez de montar no aparelho. No jogo o nome ganha 'qx-' na frente.
const PRONTAS=new Map();for(const [n,a] of Object.entries(QUESTFX)){PRONTAS.set('qx-'+n,a);EFEITOS['qx-'+n]={q:Array.from({length:a.n+1},(_,i)=>Math.round(i*a.d*2.5/a.n)),...(a.l?{l:1}:{}),...(a.p?{p:a.p}:{})}}
const TIQUE=.02;
for(const a of Object.values(EFEITOS)){a.n=a.q[a.q.length-1];a.dur=a.n*TIQUE;a.em=new Uint16Array(a.n);for(let i=0,k=0;k<a.n;k++){while(a.q[i+1]<=k)i++;a.em[k]=i}}
const Folhas=window.RPFolhas=(()=>{
 const FORNO='efeitos-forno.js',TETO=90,prontas=new Map(),fila=[];// TETO em MB: passou disso, saem as folhas paradas há mais tempo
 let w=null,aqui=false,fazendo=null,peso=0;
 const agora=()=>performance.now();
 function guarda(r){
  fazendo=null;
  if(r.erro)console.error('Efeito sem folha:',r.n,r.erro);
  let im=r.im;if(!im&&r.buf){im=document.createElement('canvas');im.width=r.w;im.height=r.h;im.getContext('2d').putImageData(new ImageData(r.buf,r.w,r.h),0,0)}
  const mb=im?r.w*r.h/262144:0;prontas.set(r.n,{im,f:r.f||[],t:r.t||0,mb,uso:agora()});peso+=mb;
  if(peso>TETO)for(const [n,F] of [...prontas].sort((a,b)=>a[1].uso-b[1].uso)){if(peso<=TETO*.8||agora()-F.uso<8000)break;prontas.delete(n);peso-=F.mb;F.im?.close?.()}
  manda()
 }
 function manda(){
  if(fazendo||!fila.length||!w&&!aqui)return;const n=fazendo=fila.shift();
  if(w)return w.postMessage(n);
  // Sem Worker, a folha é montada aqui mesmo, num momento livre.
  (window.requestIdleCallback||(f=>setTimeout(f,30)))(()=>{let r;try{r={n,...window.RPForno(n)}}catch(e){r={n,erro:String(e)}}guarda(r)})
 }
 function semWorker(){
  w=null;fazendo=null;const s=document.createElement('script'),dentro=document.getElementById('rp-forno'),pronto=()=>{aqui=!!window.RPForno;manda()};
  if(dentro){s.textContent=dentro.textContent;document.head.append(s);return pronto()}
  s.src=FORNO;s.onload=pronto;document.head.append(s)
 }
 function liga(){
  if(typeof Worker==='undefined'||document.getElementById('rp-forno'))return semWorker();
  try{w=new Worker(FORNO);w.onmessage=e=>guarda(e.data);w.onerror=e=>{e.preventDefault?.();if(fazendo)fila.unshift(fazendo);semWorker()}}catch{semWorker()}
 }
 let ligado=false;
 const vindo=new Set();
 function baixa(n){
  if(vindo.has(n)||typeof Image==='undefined')return;vindo.add(n);const a=PRONTAS.get(n),im=new Image();
  im.onload=()=>{vindo.delete(n);const c=a.cols||a.n,mb=im.naturalWidth*im.naturalHeight/262144;prontas.set(n,{im,t:0,mb,uso:agora(),f:Array.from({length:a.n},(_,i)=>[i%c*a.w,Math.floor(i/c)*a.h,a.w,a.h,-a.ax,-a.foot])});peso+=mb};
  im.onerror=()=>vindo.delete(n);im.src=a.src
 }
 function pede(nomes,urgente){
  for(const n of [].concat(nomes)){if(prontas.has(n)||fazendo===n)continue;if(PRONTAS.has(n)){baixa(n);continue}const i=fila.indexOf(n);if(i>=0){if(!urgente)continue;fila.splice(i,1)}urgente?fila.unshift(n):fila.push(n)}
  if(!ligado&&typeof document.createElement==='function'){ligado=true;liga()}else manda()
 }
 return {pede,de(n){const F=prontas.get(n);if(F){F.uso=agora();return F}pede(n,true);return null},tem:n=>prontas.has(n),estado:()=>({prontas:[...prontas.keys()],fila:fila.length+(fazendo?1:0),mb:+peso.toFixed(1),worker:!!w})}
})();
// Efeito que veste o corpo (fogo, choque, redoma) tem uma folha por altura de quem recebe; o que aponta para um lado, uma a cada 15 graus.
const ALTURAS=[20,28,40,56,78,104,132],altura=v=>ALTURAS.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);
// O nome aceita a tinta junto (nome%tinta), como nas folhas.
function spriteFx(c,nome,tique,x,y,{alt=0,ang=0,flip=false,tras=false,cor}={}){
 if(nome.includes('%')){const q=nome.split('%');nome=q[0];cor??=q[1]}
 const a=EFEITOS[nome];if(!a)return false;
 const pronta=PRONTAS.has(nome),corpo=a.a&&alt?altura(alt):40,base=pronta?nome:nome+(cor?'%'+cor:'')+(corpo===40?'':'~'+corpo),g=pronta?0:Math.round(ang*12/Math.PI)*15;
 let F=Folhas.de(g?base+'@'+g:base),giro=0;if(!F&&g&&Folhas.tem(base)){F=Folhas.de(base);giro=ang}// a folha girada chega em instantes; até lá, gira a comum
 if(!F)return false;
 const r=(tras?F.t:F.f)?.[a.em[tique]];if(!r||!F.im)return true;
 x=Math.round(x);y=Math.round(y);
 if(!flip&&!giro){c.drawImage(F.im,r[0],r[1],r[2],r[3],x+r[4],y+r[5],r[2],r[3]);return true}
 c.save();c.translate(x,y);if(flip)c.scale(-1,1);if(giro)c.rotate(giro);c.drawImage(F.im,r[0],r[1],r[2],r[3],r[4],r[5],r[2],r[3]);c.restore();return true
}
let fx=[];
const vivos=new Map(),MAX=140;
// piso: tudo por baixo dos personagens. Sem ele, a frente do efeito vai por cima e a parte de trás (redoma, giro, tornado) por baixo.
function emit(nome,x,y,o={}){
 if(fx.length>=MAX)fx.shift();
 const [base,tinta]=nome.split('%'),a=EFEITOS[base],start=worldTime+(o.delay||0);
 fx.push({nome:base,x,y,fase:0,vel:1,...o,cor:o.cor||tinta,start,until:start+(o.life||a.dur)})
}
// corte [x,y,ângulo]: só desenha à frente desse ponto. O tiro sai da arma sem o rastro atravessar quem atirou.
function pinta(c,e,tras){
 const now=worldTime;
 // se: condição do efeito (o golpe do monstro foi interrompido? some na hora).
 if(now<e.start||now>=e.until||e.follow?.dead||(e.local&&e.follow!==p)||e.se&&!e.se())return;
 if(e.desenha){if(tras)return;c.save();if(e.alfa)c.globalAlpha*=e.alfa;try{e.desenha(c,e,now)}finally{c.restore()}return}
 const f=e.follow?.tracked||e.follow;if(f?.hp<=0||(e.follow&&'tracked' in e.follow&&!e.follow.tracked))return;
 const lugar=e.onde?.();if(e.onde&&!lugar)return;
 const u=e.to?Math.min(1,(now-e.start)/e.duration):0;
 const x=lugar?lugar[0]:f?(f.rx??f.x)+e.x:e.to?e.x+(e.to.x-e.x)*u:e.x,y=lugar?lugar[1]:f?(f.ry??f.y)+e.y:e.to?e.y+(e.to.y-e.y)*u:e.y;
 if(typeof inView==='function'&&!inView(x-190,y-250,380,340))return;
 const a=EFEITOS[e.nome],t=(Math.floor((now-e.start)/TIQUE*e.vel+1e-6)+e.fase)%a.n;
 const luz=(e.alfa||1)*(e.some?Math.min(1,(e.until-now)/e.some):1)*(e.surge?Math.min(1,(now-e.start)/e.surge+.2):1);
 if(luz<1||e.corte)c.save();if(luz<1)c.globalAlpha*=luz;
 if(e.corte){const [X,Y,A]=e.corte;c.save();c.translate(X,Y);c.rotate(A);c.beginPath();c.rect(0,-900,3000,1800);c.restore();c.clip()}
 const foi=spriteFx(c,e.nome,t,x,y,{alt:e.alt,ang:e.ang,flip:e.flip,cor:e.cor,tras});
 if(luz<1||e.corte)c.restore();
 // A primeira vez que um efeito toca a folha pode ainda estar no forno: ele espera um pouco em vez de perder o começo.
 if(!foi&&!tras&&!e.to&&!e.volta){const d=now-(e.visto??e.start);e.visto=now;e.atraso=(e.atraso||0)+d;if(e.atraso<.35){e.start+=d;e.until+=d}}
}
// Tiros do ataque básico e do Q de quem conjura. O desenho não vira de cabeça para baixo para a esquerda e só aparece à frente da arma.
const TIRO={clerig:['luz-orbe','luz-orbe'],pyro:['pyro-bola','pyro-bolao'],mage:['arc-orbe','arc-orbe']};
const gira=(x,y)=>x<-.01?{flip:true,ang:Math.atan2(y,-x)}:{ang:Math.atan2(y,x)};
function drawProjectile(c,s,id){
 const nome=TIRO[id][s.rpQ?1:0],a=EFEITOS[nome],A=s.angle||0;s.saiu??=[s.x,s.y,A];
 c.rotate(-A);c.translate(-s.x,-s.y);c.save();c.translate(s.saiu[0],s.saiu[1]);c.rotate(s.saiu[2]);c.beginPath();c.rect(0,-900,3000,1800);c.restore();c.clip();
 spriteFx(c,nome,Math.floor(s.life/TIQUE)%a.n,s.x,s.y,gira(Math.cos(A),Math.sin(A)))
}
function impact(id,x,y,forte,ang=0){
 const s=Math.cos(ang)<-.01?-1:1;
 if(id==='clerig')return RPArte.clerig.impacto(x,y,forte,s);
 if(id==='arch')return RPArte.arch.toque(x,y,1,s);
 RPMagos.impacto(id,x,y,forte,0,ang)
}
window.RPOlympFX={emit,sprite:spriteFx,gira,efeitos:EFEITOS};
const conjura=id=>id==='mage'||id==='pyro'||id==='clerig';
function trackShots(){
 if(!p||!conjura(p.id)&&p.id!=='arch'){vivos.clear();return}
 const now=new Set(shots);
 for(const s of shots)if(!vivos.has(s))vivos.set(s,p.id);
 for(const [s,id] of vivos)if(!now.has(s)){vivos.delete(s);impact(id,s.tx,s.ty,!!s.rpQ,s.angle||0)}
}
const air=samAirFX;samAirFX=function(c){air(c);trackShots();const now=worldTime;fx=fx.filter(e=>now<e.until);c.save();c.imageSmoothingEnabled=false;for(const e of fx)if(!e.piso)pinta(c,e,false);c.restore()};
const ground=samGroundFX;samGroundFX=function(c){ground(c);c.save();c.imageSmoothingEnabled=false;for(const e of fx){if(e.piso){pinta(c,e,true);pinta(c,e,false)}else if(EFEITOS[e.nome]?.t)pinta(c,e,true)}c.restore()};
{const a=attack;attack=function(){const ok=a();if(ok&&p&&(p.id==='mage'||p.id==='pyro'))RPMagos.mao(p,false);return ok}}
// @include icones-art.js
// @include efeitos.js
// @include clerig-fx.js
// @include magos-fx.js
const limpa=()=>{fx=[];vivos.clear()};
const oldSelect=selectClass;selectClass=function(i,announce){limpa();const v=oldSelect(i,announce);RPArte.prepara();return v};
window.addEventListener('rp-hunt-travel',()=>RPArte.prepara());
// cast: o que um aliado fez (world-online.js). Quem desenha é a classe dele, em arts.js → remote.
window.RPClassFX={clear:limpa,teleport:(x,y)=>RPArte.chegada(x,y),cast:()=>true,drawProjectile,available:conjura,ready:()=>Folhas.estado().fila===0,count:()=>fx.length,tocando:()=>fx.map(e=>e.nome)};
})();
