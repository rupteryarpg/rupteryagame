// O Varkhun (pedido do dono, 30/12/2026): todas as guildas atacam o mesmo chefe ao mesmo tempo, cada uma na própria cópia da arena, e vence a que deu mais dano.
// Todo mundo entra com o herói pronto (nível 100, sem equipamento, pet nem runa), até 10 por guilda, e os bots completam os lugares vazios.
// Aqui ficam a tela e as mãos do jogador; dano, queda, selo, placar e vencedor são do servidor (servidor/varkhun.sql). O relógio da luta e as casas de perigo são
// os mesmos nos dois lados (varkhun-regras.js) e a arte do chefe é a do pacote dele (varkhun-chefe.js). Os números estão em varkhun.json.
// A arena é uma sala temporária, como a da GvG 5×5: linha 22 é a beira onde o Varkhun está; o chão vai da 23 à 27, com 17 colunas.
const RPVarkhun=window.RPVarkhun=(()=>{
'use strict';
const G=/* @json varkhun.json */null,FORCA=/* @json varkhun-forca.json */null,R=RPVarkhunRegras.cria(G),V=VarkhunChefe,CH=G.ciclo;
const Y0=23,COL=G.colunas,LIN=G.linhas,LARG=COL*32,BICHOS=['w_slime_fenda'];
const W=()=>window.RPWorld,by=id=>document.getElementById(id),lim=(v,a,b)=>Math.max(a,Math.min(b,v)),mil=n=>Math.round(n).toLocaleString('pt-BR');
const el=(tag,txt,cl)=>{const x=document.createElement(tag);if(txt!=null)x.textContent=txt;if(cl)x.className=cl;return x};
const põe=(x,t)=>{if(x.textContent!==t)x.textContent=t};
const aviso=t=>{try{notify(t)}catch{}};
const pede=(op,x={})=>W().api('rp_varkhun',op,x);
const ERRO={varkhun_fechado:'O Varkhun não está aberto agora.',sem_guilda:'Entre em uma guilda para enfrentar o Varkhun.',ja_comecou:'A batalha já começou sem a sua guilda. Fica para a próxima.',guilda_cheia:'Sua guilda já tem 10 lutadores lá dentro.',
 so_dev:'Só a conta do dono abre a batalha de teste.',enter_online_first:'Entre no mundo primeiro.',classe_invalida:'Esta classe ainda não luta aqui.',rapido_demais:'Muitos pedidos seguidos. Aguarde.'};
const erro=e=>ERRO[e?.message]||'Não deu certo agora.';
let run=null,st=null,visto=0;

// ───── Entrar e sair ─────
function arena(){
 const i=Frontier.special.length,base=i*64,Z=Lateral.zonas.varkhun_arena,chao=[...Lateral.solido('varkhun_arena')];
 // A beira vale como chão para mirar e enxergar o chefe; quem não deixa pisar nela é barra().
 for(let x=0;x<COL;x++)chao[(Y0-1)*64+x]='0';
 return {id:i,key:'varkhun_arena',room:true,varkhun:true,name:'Arena do Varkhun',floor:'Varkhun',area:'Arena',solid:chao.join(''),base,point:[Z.chegada[0],base+Z.chegada[1]],safe:[],spawns:[],kinds:[],links:[],fires:[],areas:[0],list:[],footsteps:Array(3072).fill('p')}
}
async function abre(op='entrar',x={}){
 if(run)return;
 if(!W()?.live()||!p){aviso('Entre no mundo primeiro.');return}
 if(p.dead){aviso('Espere o seu herói voltar.');return}
 if(Salas.active())Salas.exit();
 if(Frontier.huntAt(p)?.room){aviso('Saia da sala em que você está primeiro.');return}
 try{const r=await pede(op,x);if(!run)comeca(r)}catch(e){aviso(erro(e))}
}
function comeca(r){
 window.RHUNT?.desligar?.();
 for(const id of ['gv-janela','gd-janela'])if(by(id)?.open)by(id).close();
 const z=arena(),base=z.base;
 run={z,id:r.batalha,teste:!!r.teste,limite:r.limite,zero:performance.now()-r.t,yh:(base+Y0)*32,hero:p,hp:100,caido:-1e9,versao:-1,eu:0,time:0,guildas:[],placar:[],selos:[],vida:null,resta:null,fase2:null,marcas:[],marcasDe:-1,
  bichos:new Map(),golpes:new Map(),impactos:[],impacto:-1,certos:[],pend:[],mordido:0,meu:0,bots:new Map(),tropa:new Map(),vistos:new Map(),ritmo:G.ritmoMs.base,saltoEm:0,saltou:false,fx:[],clarao:null,anterior:performance.now(),erros:0,falhas:0,quedas:0,rompeu:-1};
 run.guarda={level:p.level,graus:p.graus,hp:p.hp/Math.max(1,p.maxhp),mp:p.mp/Math.max(1,p.maxmp),cd:p.cd};
 V.carrega().catch(e=>console.warn('Varkhun',e));for(const id of BICHOS)Sprites.load(id).catch(()=>{});
 Object.assign(V.estado,{t:0,eclipse:false,changed:1e6,echoFired:false,round:0,seq:99,skill:'front',selos:[0,0],death:0,lastPose:null});V.estado.teams[0]={locked:false,unsealed:null,marks:[]};
 instala();Frontier.enterRoom(z,null);
 run.chefe={uid:++uid,id:BICHOS[0],cfg:{varkhun:'c',boss:true,name:'Varkhun',title:'Varkhun',hp:1,xp:0,gold:0,dmg:0,speed:0,range:1,bar:200,hitW:300},pinta(){},...center(8,base+Y0-1),home:center(8,base+Y0-1),step:null,hp:1,maxhp:1,flip:false,phase:0,dead:false,moving:false,nextAtk:0,actionEnd:0,route:[],index:900000};
 monsters.push(run.chefe);
 document.body.classList.add('rp-varkhun');prepara();pick(run.chefe,false);emBriga=run.chefe;
 hudFaz();vive();
 if(r.robos?.length)run.carga=RPVarkhunRobos.cria({regras:R,habilidades:golpesDaClasse(),pede:x=>pede('passo',x),agora:()=>performance.now()}).grupo({batalha:r.batalha,t:r.t,robos:r.robos});
 aviso('O Varkhun despertou. Todos lutam com o mesmo preparo.');
 try{log('Varkhun · vence a guilda que der mais dano. Sem poção: escape das casas vermelhas.','good')}catch{}
}
// Quanto cada tecla vale e de quanto em quanto tempo volta: as mesmas contas do servidor, para os bots.
const golpesDaClasse=()=>Object.fromEntries(Object.entries(FORCA).map(([c,F])=>[c,Object.fromEntries(Object.entries(F).map(([k,porAlvo])=>[k,{porAlvo,recarga:RPCombat.book[c]?.[k]?.cd||0}]))]));
// Todos iguais: nível 100, sem equipamento, sem pet, sem runa e com as habilidades no grau 1 (recalc, em rpg-system.js, pergunta por preparo()).
const SEM_GRAU={};
function prepara(){
 if(!run)return;const h=run.hero;h.level=G.heroi.nivel;h.graus=SEM_GRAU;h.cd={q:0,e:0,r:0,f:0};rupteryaRPG.recalculate();h.hp=h.maxhp;h.mp=h.maxmp;h.immune=0;updateUI()
}
function sai(avisar=true){
 if(!run)return;const r=run,h=r.hero;r.saindo=true;r.carga?.para();
 if(r.teste&&r.carga&&!r.fim)pede('parar').catch(()=>{});else if(!r.fim)pede('sair').catch(()=>{});
 run=null;document.body.classList.remove('rp-varkhun');hudFora();
 Object.assign(h,{level:r.guarda.level,graus:r.guarda.graus,cd:r.guarda.cd,samLock:0,firme:0,actionEnd:0,action:null});
 if(p===h){rupteryaRPG.recalculate();h.hp=Math.max(1,Math.round(h.maxhp*r.guarda.hp));h.mp=Math.round(h.maxmp*r.guarda.mp);target=null;auto=false;emBriga=null;path=[];updateUI()}
 if(Frontier.huntAt(p)===r.z)Frontier.go(-1);
 Frontier.dropRoom(r.z);
 if(avisar)aviso('Você saiu da arena do Varkhun.');
 setTimeout(status,1200)
}
window.addEventListener('rp-hunt-travel',()=>{if(run&&!run.saindo&&(p!==run.hero||Frontier.huntAt(p)!==run.z))sai(false)});

// ───── O relógio da luta ─────
const agora=()=>performance.now()-run.zero,lin=o=>o.gy-run.z.base-Y0,noChao=()=>[lim(p.gx,0,COL-1),lim(lin(p),0,LIN-1)];
const perigoAqui=(m,x,y)=>m.tipo!=null&&(m.tipo||run.marcasDe===m.ciclo)&&R.perigo(m.tipo,m.ciclo,x,y,run.marcas);
const caido=()=>!!run&&run.caido>agora();
// Vinte vezes por segundo, com ou sem janela aberta: impactos, bichos, chefe e os números na tela.
function vive(){
 if(!run)return;const h=run.hero,ms=agora(),t=performance.now(),dt=Math.min(.25,(t-run.anterior)/1000);run.anterior=t;
 if(p!==h){sai(false);return}
 // Uma resposta atrasada do mundo pode trazer o nível de verdade: guarda para a saída e volta ao herói pronto.
 if(h.level!==G.heroi.nivel||h.graus!==SEM_GRAU){if(h.level!==G.heroi.nivel)run.guarda.level=h.level;if(h.graus!==SEM_GRAU)run.guarda.graus=h.graus;h.level=G.heroi.nivel;h.graus=SEM_GRAU;rupteryaRPG.recalculate()}
 if(window.RHUNT?.farm?.().on){window.RHUNT.desligar();aviso('Contra o Varkhun a luta é na mão.')}
 if(ms>=0){const k0=Math.floor(ms/CH.total)*4;for(let k=Math.max(run.impacto+1,k0-4);k<k0+4;k++){if(R.quando(k)>ms)break;run.impacto=k;cai(k,ms)}}
 if(h.mp<h.maxmp&&!run.fim)h.mp=Math.min(h.maxmp,h.mp+G.heroi.manaSeg*dt);
 h.hp=h.maxhp*Math.max(run.caido>ms?0:.01,(run.hp-run.pend.reduce((a,q)=>a+q.d,0))/100);
 if(run.caido>ms){path=[];keys={};pendingDir=null;h.moving=false;h.samLock=Math.max(h.samLock||0,worldTime+.15);if(h.action!=='death'||h.actionEnd<worldTime+.2){h.action='death';h.actionStart??=worldTime;h.actionDur=.8;h.actionEnd=worldTime+5}}
 chefe(ms);bichos(ms,dt);completa(ms,dt);hud(ms)
}
setInterval(()=>{try{vive()}catch(e){if(run&&run.erros++<3){console.error('Varkhun',e);if(typeof RPRelato!=='undefined')RPRelato.erro(e,'varkhun')}}},50);

// O golpe caiu agora: quem está numa casa vermelha leva. A tela mostra na hora e conta ao servidor em que casa estava; a conta que vale é a dele.
function cai(k,ms){
 const tipo=k%4,ciclo=Math.floor(k/4),tarde=ms-R.quando(k);if(!R.vale(k,run.fase2))return;
 const [x,y]=noChao();run.impactos.push([k,x,y]);if(run.impactos.length>6)run.impactos.shift();
 if(tarde>600||tipo===0&&run.marcasDe!==ciclo)return;
 run.clarao={tipo,ciclo,marcas:run.marcas,em:ms};
 const F=run.fx,casa=(id,i,j,d,z,atraso=0,dy=0)=>F.push({id,x:16+i*32,y:16+j*32+dy,d,z,em:ms+atraso*1000});
 if(tipo===0)for(const [i,j] of run.marcas){casa('shadow-burst',i,j,.59,.91);casa('stars',i,j,.67,.9);casa('rock-shatter',i,j,.53,1.24,0,4)}
 else if(tipo<3){for(let i=0;i<COL;i++)if(R.perigo(tipo,ciclo,i,0))for(let j=0;j<LIN;j+=2)casa('nova',i,j,.54,.66,.022*j,4)}
 else for(let j=0;j<LIN;j+=2)for(let i=0;i<COL;i+=2)if(R.perigo(3,ciclo,i,j))casa('shadow-spikes',i,j,.73,.62,.013*i,7);
 som(tipo===0?'rocha':tipo===3?'pesado':'raio',.8);run.treme=ms+190;
 if(!caido()&&R.perigo(tipo,ciclo,x,y,run.marcas)){
  const d=G.heroi.golpeArea*(p.guard>worldTime?G.guarda.area:1);run.pend.push({k,d});F.push({id:'clash-sparks',x:p.x,y:p.y-run.yh-14,d:.4,z:.86,em:ms});
  float(p.x,p.y-42,'-'+Math.round(d)+'%','#ff9b95');if(!p.samDash&&!p.pendingHit)action(p,'hurt',.24);som('couro',.6)
 }
}
const som=(k,v)=>{try{window.RPSom?.fx(k,v)}catch{}};
function chefe(ms){
 const b=run.chefe,E=V.estado,longe=rangeSQM(p.c)>1,m=R.momento(ms,run.fase2),fase=Math.max(0,ms)%CH.total,ciclo=Math.floor(Math.max(0,ms)/CH.total),rompido=run.selos[run.time]===ciclo&&ms>=0;
 // Do lado dele não há casa: o chefe ocupa a beira inteira, então o alvo anda junto com o herói. Quem atira mira no rosto.
 b.gx=lim(p.gx,0,COL-1);b.gy=run.z.base+Y0-1;b.x=longe?p.x+(LARG/2-p.x)*.62:p.x;b.y=run.yh+(longe?-80:4);
 if(run.vida){b.maxhp=run.vida;b.hp=Math.max(run.fim?.como==='venceu'?0:1,run.resta??run.vida)}else b.hp=b.maxhp=G.vidaPorGuilda*Math.max(1,run.guildas.length);
 b.cfg.title=run.fase2!=null?'Varkhun · Eclipse':'Varkhun';
 E.t=Math.max(0,ms)/1000;E.round=ciclo;E.eclipse=run.fase2!=null&&ms>=run.fase2;E.changed=run.fase2!=null?run.fase2/1000:1e6;
 const eco=R.temEco(ciclo,run.fase2);E.echoFired=eco&&fase>=CH.eco[0];E.seq=eco?0:99;
 E.skill={salva:'salvo',sopro:'breath',eco:'echo',onda:'wave',selos:'anchor',aberto:'open'}[m.passo]||'front';
 E.teams[0].locked=rompido;if(rompido&&run.rompeu!==ciclo){run.rompeu=ciclo;E.teams[0].unsealed=fase/1000;rompeu(ciclo)}else if(!rompido)E.teams[0].unsealed=null;
 E.teams[0].marks=run.marcasDe===ciclo?run.marcas.map(([x,y])=>({x,y})):[];E.selos=ilhas();
 if(run.fim?.como==='venceu'){E.lastPose??=V.pose();E.death=Math.max(.001,(performance.now()-run.fimEm)/1000);if(E.death<.1&&!run.caiuSom){run.caiuSom=true;som('mage-fim',1)}}
 if(run.fim&&!run.janela&&performance.now()-run.fimEm>(run.fim.como==='venceu'?3300:600))resultado()
}
// Quantos da guilda estão em cada ilha agora. Os bots que completam entram na conta, como no servidor.
function ilhas(){
 const n=[0,0];const conta=(x,y)=>{const i=R.ilha(x,y);if(i>=0)n[i]++};
 if(!caido())conta(...noChao());for(const v of run.vistos.values())if(v[4]>0)conta(v[1],v[2]);for(const b of run.bots.values())conta(b.x,b.y);
 return n.map(v=>Math.min(5,v))
}
function rompeu(ciclo){
 const primeiro=run.primeiro===ciclo;aviso(primeiro?'Sua guilda rompeu o selo primeiro! Dano extra.':'Selo rompido! O dano dobra quando o núcleo abrir.');som('mage-impacto',.9);
 for(const x of [128,416])run.fx.push({id:'nova',x,y:80,d:.6,z:1.1,em:agora()})
}

// ───── Os bichos: um persegue cada lutador. Quem morde enfraquece o golpe no Varkhun ─────
const lugarDe=v=>v===run.eu?(caido()?null:[p.x,p.y]):(()=>{const q=run.tropa.get(v),o=q&&W().par(q.id);return o&&o.hp>0?[o.rx,o.ry]:null})();
function bicho(v,hp,de){
 let m=run.bichos.get(v);const ms=agora();
 if(m&&m.de===de){
  if(hp<=0){if(!m.dead)morre(m)}
  else if(m.dead){if(ms-m.morreu>1300){m.dead=false;m.hp=hp;if(!monsters.includes(m))monsters.push(m)}}
  else m.hp=v===run.eu?Math.max(1,hp-(run.golpes.get(String(v))||0)*G.classes[p.id].dano):hp;
  return
 }
 if(hp<=0)return;
 if(m){m.dead=true;const i=monsters.indexOf(m);if(i>=0)monsters.splice(i,1)}
 const id=BICHOS[Math.floor(de/G.bicho.cadaMs)%BICHOS.length],alvo=lugarDe(v)||[272,run.yh+80],anda=Math.max(0,de+G.bicho.chegaMs-ms-SOBE*1000)/1000*MOB_TYPES[id].speed,[x,y,lado]=vaga(alvo,v%2?1:-1,26+anda,v%3-1);
 m={uid:++uid,id,cfg:{...MOB_TYPES[id],varkhun:String(v),bichoVk:true,name:'',title:'',hp:G.bicho.vida,xp:0,gold:0,dmg:0,boss:false},passive:false,gx:0,gy:0,x,y,home:center(8,run.z.base+Y0),
  step:null,hp,maxhp:G.bicho.vida,flip:lado>0,phase:v*.31,dead:false,moving:false,nextAtk:0,actionEnd:0,route:[],index:900001+v,v,de,lado,morde:0,respawn:0};
 casaDe(m);run.bichos.set(v,m);monsters.push(m);sobe(m)
}
// A gosma anda na velocidade dela, a mesma da caçada (MOB_TYPES). Por isso ela brota do chão a uma distância que dá para vencer até a hora da mordida, e, quando
// o herói sai correndo, afunda e brota de novo perto dele em vez de disparar atrás. Brotar e afundar são os quadros da morte dela, de trás para a frente e de frente.
const SOBE=.34;
const casaDe=m=>{m.gx=Math.floor(m.x/32);m.gy=Math.floor(m.y/32)};
function vaga([x,y],lado,longe,fila){
 if(x+lado*longe>LARG-14||x+lado*longe<14)lado=-lado;
 return [lim(x+lado*longe,14,LARG-14),lim(y+fila*Math.min(20,longe*.25),run.yh+14,run.yh+LIN*32-8),lado]
}
const derrete=(m,volta)=>{action(m,'attack',SOBE);m.gesto={em:m.actionStart,nos:volta?[[0,2,'death'],[SOBE,0,'death'],[SOBE+.01,0,'death']]:[[0,0,'death'],[SOBE,2,'death'],[SOBE+.01,2,'death']]}};
function sobe(m){m.brota=worldTime+SOBE;m.some=0;derrete(m,true);run.fx.push({id:'shadow-burst',x:m.x,y:m.y-run.yh-2,d:.5,z:.42,em:agora()})}
function morre(m){m.dead=true;m.anda=false;m.morreu=agora();action(m,'death',.85);m.respawn=worldTime+1.25;if(target===m){target=null;if(!caido()){pick(run.chefe,false);emBriga=run.chefe}}}
function bichos(ms,dt){
 for(const [v,m] of run.bichos){
  if(m.dead){if(worldTime>m.respawn){const i=monsters.indexOf(m);if(i>=0)monsters.splice(i,1);if(ms-m.morreu>2500)run.bichos.delete(v)}continue}
  const alvo=lugarDe(v);if(!alvo){m.anda=false;continue}
  const chega=m.de+G.bicho.chegaMs;
  if(m.brota>worldTime){m.anda=false;continue}
  // Afundada: brota ao lado do herói.
  if(m.some){if(worldTime<m.some){m.anda=false;continue}[m.x,m.y,m.lado]=vaga(alvo,m.lado,34,v%3-1);casaDe(m);m.flip=m.lado>0;sobe(m);continue}
  let lado=m.lado;if(alvo[0]+lado*26>LARG-8||alvo[0]+lado*26<8)lado=-lado;
  const ax=alvo[0]+lado*26,ay=alvo[1]+(v%3-1)*3,dx=ax-m.x,dy=ay-m.y,falta=Math.hypot(dx,dy),vel=m.cfg.speed;
  if(ms>chega-300&&falta>vel*1.1){m.some=worldTime+SOBE;derrete(m,false);m.anda=false;continue}
  if(falta>(m.anda?2:7)){const k=Math.min(1,vel*dt/falta);m.x+=dx*k;m.y+=dy*k;m.anda=true;if(Math.abs(dx)>4)m.flip=dx<0}else m.anda=false;
  if(!m.anda)m.flip=alvo[0]<m.x;
  casaDe(m);
  const n=Math.floor((ms-chega)/G.bicho.mordeMs);
  if(ms>=chega&&n>=m.morde&&falta<40){m.morde=n+1;action(m,'attack',.5);if(v===run.eu&&!caido()){run.mordido=ms+1200;float(p.x+8,p.y-36,'-'+G.bicho.mordida+'%','#ff9382')}}
  // Chegou no herói que só batia no chefe: ele se vira para o bicho, que é quem está tirando força do golpe.
  if(v===run.eu&&!m.chamou&&ms>=chega-200&&falta<44){m.chamou=true;if(!p.dead&&(!target||target===run.chefe)){pick(m,false);emBriga=m}}
 }
}

// ───── Bots que completam: o servidor já soma o dano deles; aqui eles aparecem lutando ao lado da guilda ─────
const NOMES_BOT=['Bot Ferro','Bot Brasa','Bot Lança','Bot Vento','Bot Cinza','Bot Trovão','Bot Pedra','Bot Névoa','Bot Aço','Bot Raiz'];
let fabrica=null;
function completa(ms,dt){
 if(!G.bots.completam)return;const usados=new Set([run.eu,...run.vistos.keys()]),faltam=run.versao<0?0:Math.max(0,G.vagas-usados.size);
 for(const v of run.bots.keys())if(usados.has(v)||run.bots.size>faltam)run.bots.delete(v);
 fabrica??=RPVarkhunRobos.cria({regras:R,habilidades:golpesDaClasse(),pede:null,agora:()=>performance.now()});
 for(let v=0;v<G.vagas&&run.bots.size<faltam;v++)if(!usados.has(v)&&!run.bots.has(v)){
  const b=fabrica.bot({id:'vk-bot-'+v,b:null,c:G.bots.classes[(v*5+run.time*3)%G.bots.classes.length],n:NOMES_BOT[v],v},{batalha:run.id});b.erra=0;b.x=1+(v*5)%15;b.y=b.linha;run.bots.set(v,b)
 }
 for(const b of run.bots.values()){b.fase2=run.fase2;b.marcas=run.marcas;b.marcasDe=run.marcasDe;b.selou=run.selos[run.time]===Math.floor(ms/CH.total);b.pensa(ms,dt);b.usos.length=0;b.golpes.clear()}
}

// ───── O pedido ao servidor ─────
async function sync(){
 const r0=run;if(!r0||r0.saindo||r0.fim)return null;
 const usos=W().usos(),[x,y]=noChao(),golpes=[...r0.golpes].slice(0,14),impactos=r0.impactos.slice(0,6),salto=r0.saltou,ultimo=usos.at(-1);
 const pacote={b:r0.id,x,y,j:(p.flip?1:0)|(p.moving?2:0),v:r0.versao};
 if(usos.length)pacote.u=usos.slice(0,20);
 if(golpes.length)pacote.h=golpes.map(([a,f])=>[a,Math.round(f*100)/100]);
 if(impactos.length)pacote.i=impactos;if(salto)pacote.s=true;
 if(ultimo&&!caido())pacote.e=[ultimo[0],target&&target.cfg?.bichoVk?target.v:-1];
 let r;const saiu=performance.now();
 try{r=await pede('passo',pacote)}catch(e){if(r0===run&&++r0.falhas>20&&!r0.fim)aviso('Sem resposta do servidor. Tentando de novo.');return null}
 RPLuta.entregue();if(r0!==run)return null;
 r0.falhas=0;r0.demora=performance.now()-saiu;
 W().usosFoi(Math.min(usos.length,20));
 for(const [a,f] of golpes){const q=(r0.golpes.get(a)||0)-f;q>.001?r0.golpes.set(a,q):r0.golpes.delete(a)}
 r0.impactos.splice(0,impactos.length);if(salto)r0.saltou=false;
 const foi=new Set(impactos.map(i=>i[0]));r0.pend=r0.pend.filter(q=>!foi.has(q.k));
 return recebe(r)
}
function recebe(r){
 if(r.fora){aviso('A batalha já acabou.');sai(false);return null}
 const z=performance.now()-r.t;run.zero=z<run.zero?z:run.zero+Math.min(.4,z-run.zero);const ms=agora();
 if(r.v!=null){run.versao=r.v;run.eu=r.eu;run.time=r.time;run.tropa=new Map((r.tropa||[]).map(([v,id,nick,classe,outfit,robo])=>[v,{id,nick,classe,outfit,robo}]))}
 if(r.vida)run.vida=r.vida;if(r.guildas)run.guildas=r.guildas;
 run.placar=r.g||run.placar;run.selos=r.s||run.selos;if(r.c!=null)run.resta=r.c;if(r.k)run.ritmo=r.k;if(r.w)run.lutando=r.w;
 if(r.f!=null&&run.fase2==null){run.fase2=r.f;aviso('Eclipse! Agora o olhar do Varkhun se repete.');som('uivo',.8)}
 if(r.m){run.marcas=r.m;run.marcasDe=Math.floor(r.t/CH.total)}
 if(r[1])run.primeiro=Math.floor(r.t/CH.total);
 run.vistos=new Map((r.p||[]).map(q=>[q[0],q]));
 const [hp,cai,bh,bde,dano,mana,quedas]=r.e,estava=run.caido>0;
 run.hp=hp;run.meu=dano;run.quedas=quedas;
 if(cai>0){run.caido=ms+cai;if(!estava)queda()}
 else if(estava){run.caido=-1e9;run.pend=[];run.impactos=[];run.golpes.clear();levanta()}
 // A mana certa é a do servidor, menos o que saiu depois deste pedido.
 p.mp=Math.max(0,mana-W().usos().reduce((s,[k])=>s+(RPCombat.book[p.id]?.[k]?custoMana(k,RPCombat.book[p.id][k].cost):0),0));
 if(r.o){const c=center(r.o[0],run.z.base+Y0+r.o[1]);if(c.gx!==p.gx||c.gy!==p.gy){settle(p);place(p,c.gx,c.gy);path=[]}}
 bicho(run.eu,bh,bde);for(const q of run.vistos.values())bicho(q[0],q[5],q[6]);
 if(r.fim&&!run.fim){run.fim=r.fim;run.fimEm=performance.now();run.carga?.para();if(run.teste&&run.carga)pede('medida',{b:run.id,m:{...run.carga.medida(),seg:Math.round((run.fimEm-run.zero)/1000),meu:Math.round(run.demora||0)}}).catch(()=>{});target=null;auto=false;emBriga=null}
 hudRanking();
 return {agora:0,luta:null,players:[...aliados(),...doLado()]}
}
const lugar=(x,y)=>({x:16+x*32,y:run.yh+16+y*32});
function gestoDe(id,n,g){
 if(!g)return null;const [k,a]=g,m=a>=0?run.bichos.get(a):null;
 return {id:id+':'+n,k,mira:m&&!m.dead?{x:m.x,y:m.y}:{x:272,y:run.yh-60}}
}
const aliados=()=>[...run.vistos.values()].flatMap(q=>{
 const [v,x,y,j,hp,,,n,g]=q,o=run.tropa.get(v);if(!o)return [];
 return [{id:o.id,nick:o.nick,class_id:o.classe,outfit:o.outfit,level:G.heroi.nivel,...lugar(x,y),dir:j&1?1:2,flip:!!(j&1),moving:!!(j&2),hp,pvp:false,gesture:n?gestoDe(o.id,n,g):null}]
});
const doLado=()=>[...run.bots.values()].map(b=>({id:b.id,nick:b.n,class_id:b.c,outfit:null,level:G.heroi.nivel,...lugar(b.x+(b.vaiX||0),b.y+(b.vaiY||0)),dir:b.vira?1:2,flip:!!b.vira,moving:!!b.destino,hp:100,pvp:false,gesture:b.gesto?gestoDe(b.id,Math.floor(b.prox),b.gesto):null}));
function queda(){settle(p);path=[];keys={};p.pendingHit=null;p.fullMotion=null;p.samDash=null;p.actionStart=worldTime;p.action='death';p.actionDur=.8;p.actionEnd=worldTime+5;shots=[];target=null;emBriga=null;aviso('Você caiu! Volta em '+Math.ceil(G.heroi.caidoMs/1000)+' s.')}
function levanta(){p.action=null;p.actionEnd=0;p.samLock=0;p.firme=0;p.cd={q:0,e:0,r:0,f:0};pick(run.chefe,false);emBriga=run.chefe;run.fx.push({id:'seal',x:16+G.heroi.volta[0]*32,y:16+G.heroi.volta[1]*32+8,d:.9,z:1,em:agora()})}

// ───── O golpe do herói: vai para o servidor em múltiplos do ataque, e a tela mostra o que ele vale com o herói pronto ─────
let instalado=false;
function instala(){
 if(instalado)return;instalado=true;const antes=damageMob;
 damageMob=function(m,n){return m?.cfg?.varkhun!=null?fere(m,n):antes(m,n)}
}
function fere(m,n){
 if(!run||run.fim||m.dead||!(n>0)||caido()||agora()<0)return;p.immune=0;
 const a=m.cfg.varkhun,f=n/Math.max(1,p.rpg?.atk||1),ms=agora(),ciclo=Math.floor(ms/CH.total);let v=f*G.classes[p.id].dano,dobro=false;
 run.golpes.set(a,(run.golpes.get(a)||0)+f);
 if(a==='c'){
  dobro=run.selos[run.time]===ciclo&&ms%CH.total>=CH.aberto[0];v*=(dobro?G.selo.dobro:1)*(run.mordido>ms?G.bicho.enfraquece:1);
  const x=rangeSQM(p.c)>1?m.x+(Math.random()*44-22):p.x+(Math.random()*30-15);float(lim(x,24,LARG-24),run.yh-(rangeSQM(p.c)>1?66:20)-Math.random()*14,'-'+mil(v),dobro?'#ffd35d':'#ffe3ae');burst(x,run.yh-(rangeSQM(p.c)>1?80:6),dobro?'#ffd35d':'#8ff4ff',5)
 }else{
  m.hp=Math.max(0,m.hp-v);float(m.x,m.y-42,'-'+mil(v),'#ffe3ae');burst(m.x,m.y-20,'#e8b276',6);
  if(m.hp<=0)morre(m);else if(!(m.actionEnd>worldTime&&m.action==='attack'))action(m,'hurt',.2)
 }
 try{window.RPSom?.combat?.impact(m,true)}catch{}
}

// ───── Salto: sai da casa vermelha para a segura mais perto, uma vez a cada 8 segundos ─────
function salta(){
 if(!run||run.fim||caido()||paused)return;const ms=agora(),m=R.momento(ms,run.fase2),[x,y]=noChao();
 if(ms<run.saltoEm){aviso('Salto em '+Math.ceil((run.saltoEm-ms)/1000)+' s.');return}
 if(!perigoAqui(m,x,y)){aviso('O Salto só sai de uma casa vermelha.');return}
 const c=R.segura(m.tipo,m.ciclo,x,y,run.marcas,(i,j)=>[...run.vistos.values()].some(q=>q[1]===i&&q[2]===j),rangeSQM(p.c)>1?1:0);if(!c)return;
 run.fx.push({id:'void-implosion',x:p.x,y:p.y-run.yh-8,d:.45,z:.6,em:ms},{id:'nova',x:16+c[0]*32,y:20+c[1]*32,d:.5,z:.6,em:ms+60});
 settle(p);place(p,c[0],run.z.base+Y0+c[1]);path=[];pendingDir=null;run.saltoEm=ms+G.heroi.saltoMs;run.saltou=true;som('mage-e',.7)
}
window.addEventListener('keydown',e=>{if(run&&e.key==='Shift'&&!e.repeat&&!/^(input|textarea|select)$/i.test(e.target?.tagName||'')){e.preventDefault();salta()}},true);

// ───── Desenho ─────
// Atrás, o céu com o sol preto e o Varkhun; na frente dele, o chão e as ruínas (lateral-arte-varkhun.js), pelo mesmo desenho dos outros mapas de lado.
function pinta(c,z,x0,yh,cx,cy,vw,vh,t){
 const ms=run?agora():0;if(!run||!V.pronto()||run.treme>ms){c.fillStyle='#050514';c.fillRect(cx-2,cy-2,vw+4,vh+4)}if(!run)return;
 for(const m of run.bichos.values())m.moving=!!m.anda&&!m.dead;
 if(!V.pronto()){c.font='18px Jersey,monospace';c.textAlign='center';c.fillStyle='#b9a8e8';c.fillText('Abrindo a arena…',x0+272,yh+60);LateralCenas.carrega('varkhun');return}
 c.save();if(run.treme>ms)c.translate(Math.round(2*Math.sin(ms*.14)),Math.round(2*Math.cos(ms*.17)));
 // Celular em pé: o céu continua acima do desenho dele.
 LateralCenas.meio(c,'varkhun',x0,yh,cx,cy,vw,vh,t,B=>{
  const dele=V.fundo(t,cx+vw/2-x0-272),ceu=LateralCenas.imagem('varkhun','horizonte'),alto=ceu.height-208,larg=dele.width;
  if(yh-208>cy)B.drawImage(ceu,24-V.recuo(),0,larg,alto,x0-V.LADO,yh-208-alto,larg,alto);B.drawImage(dele,x0-V.LADO,yh-208)});
 c.translate(x0,yh);casas(c,ms,t);
 c.save();c.translate(0,-160);if(!run.fim&&ms>0)V.ataques(c,t);c.restore();
 c.restore()
}
function mini(c){
 const ceu=LateralCenas.imagem('varkhun','horizonte');if(!ceu)return false;
 c.drawImage(ceu,360,ceu.height-208,LARG,208,0,-208,LARG,208);const s=LateralCenas.imagem('varkhun','chao');c.drawImage(s,336,0,LARG,s.height,0,-60,LARG,s.height);return true
}
function casas(c,ms,t){
 const box=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))},H=LIN*32,m=R.momento(ms,run.fase2),fase=Math.max(0,ms)%CH.total,ciclo=Math.floor(Math.max(0,ms)/CH.total),rompido=run.selos[run.time]===ciclo&&ms>=0;
 if(run.fim)return;
 const longe=rangeSQM(p.c)>1,perigo=m.tipo!=null&&(m.tipo||run.marcasDe===m.ciclo);
 if(!perigo&&!(m.passo==='selos'&&!rompido)){
// Até onde o golpe desta classe alcança o chefe: aparece para quem está longe demais, e em ouro, para todos, quando o dano é em dobro.
  const dobro=m.passo==='aberto'&&rompido,fil=longe?3:1,fora=noChao()[1]>=fil;
  if(dobro)box(0,0,LARG,32*fil,'#ffd76d26');
  if(dobro||fora)for(let x=4;x<LARG;x+=16){box(x,32*fil-2,8,2,dobro?'#ffed8eb0':'#f6ba6590');if(fora&&x%64===4&&ms>0)for(let k=0;k<4;k++){const y=32*fil+7+k-Math.round(1.5*Math.sin(t*5));box(x+4-k,y,1,2,'#f4c87a');box(x+4+k,y,1,2,'#f4c87a')}}
 }
 if(perigo){
  const prog=1-m.falta/m.dura,hot=m.falta<560,D=(x,y)=>x>=0&&x<COL&&y>=0&&y<LIN&&R.perigo(m.tipo,m.ciclo,x,y,run.marcas),cor=hot?'#ffde8e':'#ff7475';
  for(let j=0;j<LIN;j++)for(let i=0;i<COL;i++)if(D(i,j)){
   const x=i*32,y=j*32;box(x+1,y+1,31,31,hot?'#ff35199e':'#db133f94');
   for(let l=0;l<4;l++)for(let k=0;k<7;k++)box(x+3+l*8+k,y+29-k*(1+l*.1)*3,1,2,'#f97f7826');
   if(!D(i-1,j))box(x,y,2,32,cor);if(!D(i+1,j))box(x+30,y,2,32,cor);if(!D(i,j-1))box(x,y,32,2,cor);if(!D(i,j+1))box(x,y+30,32,2,cor);
   box(x+2,y+28,28*prog,2,'#ffd399')
  }
  if(m.tipo===0)for(const [i,j] of run.marcas){const x=16+i*32,y=16+j*32,s=Math.round(6+(1-prog)*30),h=Math.round(s*.8);for(const u of [-1,1])for(const w of [-1,1]){box(x+u*s-(u>0?5:0),y+w*h,6,2,'#fff7ca');box(x+u*s,y+w*h-(w>0?4:0),2,6,'#fff7ca')}box(x-5,y,11,1,'#fff2c8');box(x,y-5,1,11,'#fff2c8')}
  if(m.tipo===1||m.tipo===2)for(let x=0;x<COL;x++)if(!D(x,0)){box(x*32,0,32,H,'#1fede822');for(const y of [0,2,4])losango(box,16+x*32,16+y*32,3,'#70ffe5')}
  if(m.tipo===3)for(const [a] of G.ilhas)ilha(c,box,a,'#83ffdf','#37ffe735',t)
 }
 if(m.passo==='selos'){
  const n=ilhas(),meta=run.eu<5?0:1;
  for(const [i,[a]] of G.ilhas.entries()){
   const ok=n[i]>=5||rompido,k=ok?'#6cffdd':'#ffe291';ilha(c,box,a,k,ok?'#05eacf38':'#e8972233',t);
   for(let j=0;j<5;j++)box(a*32+9+22*j,32+88,20,3,j<n[i]||rompido?k:'#162036');
   if(!rompido){const x=a*32+64;box(x-23,8,46,18,'#040c1be0');texto(c,rompido?'✓':n[i]+' / 5',x,21,ok?'#75ffe2':'#ffdb83',14);if(i===meta&&!ok)for(let q=0;q<2;q++){const y=40+Math.round(3*Math.sin(t*6))+q*7;for(let e=0;e<6;e++){box(x-e,y-e,1,2,k);box(x+e,y-e,1,2,k)}}}
  }
 }
 // O instante do impacto: as casas acendem e apagam.
 const f=run.clarao;if(f&&ms-f.em<320){c.globalAlpha=.75*(1-(ms-f.em)/320);for(let j=0;j<LIN;j++)for(let i=0;i<COL;i++)if(R.perigo(f.tipo,f.ciclo,i,j,f.marcas))box(i*32,j*32,32,32,'#fff0d0');c.globalAlpha=1}
 // A casa do herói: dourada, ou branca piscando quando ela está em perigo.
 const [x,y]=noChao(),mal=perigoAqui(m,x,y);if(!caido()){const k=mal&&Math.floor(t*8)%2?'#ffffff':'#ffda64';for(const u of [0,1])for(const w of [0,1]){box(x*32+(u?23:1),y*32+(w?29:1),8,2,k);box(x*32+(u?29:1),y*32+(w?23:1),2,8,k)}}
}
const losango=(box,x,y,h,k)=>{for(let i=-h;i<=h;i++){const r=h-Math.abs(i);box(x-r,y+i,2*r+1,1,k)}};
function ilha(c,box,a,k,dentro,t){const x=a*32,y=G.ilhaLinhas[0]*32,h=(G.ilhaLinhas[1]-G.ilhaLinhas[0]+1)*32;box(x,y,128,h,dentro);if(V.pronto())V.efeito(c,'seal',x+64,y+h/2+4,(t*.75)%1,1.26);for(const q of [0,1]){box(x,y+(h-2)*q,128,2,k);box(x+q*126,y,2,h,k)}}
function texto(c,s,x,y,k,n){c.font=n+'px Jersey,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#0a0a18';c.strokeText(s,x,y);c.fillStyle=k;c.fillText(s,x,y)}
function frente(c,z,x0,yh,t,cx,cy,vw,vh){
 if(!run||!V.pronto())return;const ms=agora();LateralCenas.frente(c,'varkhun',x0,yh,cx,cy,vw,vh,t);c.save();c.translate(x0,yh);
 run.fx=run.fx.filter(f=>ms-f.em<f.d*1000);for(const f of run.fx){const u=(ms-f.em)/1000/f.d;if(u>=0)V.efeito(c,f.id,f.x,f.y,u,f.z)}
 if(ms<0){const s=Math.ceil(-ms/1000);texto(c,s<=5?String(s):'Começa em '+s+' s',272,s<=5?92:86,s<=5?'#ffde8e':'#e6dcff',s<=5?64:26)}
 c.restore()
}
// Câmera: a arena inteira na tela, com o Varkhun em cima. No celular em pé a tela é estreita: a altura continua, e a câmera anda para os lados com o herói.
// No computador a barra de baixo cobre mais chão: a vista é um pouco mais alta.
const escala=(larg,alt)=>!run?null:larg>=alt*.9?Math.max((document.body.classList.contains('rp-touch')?404:432)/alt,300/larg):Math.max(352/larg,430/alt);
function camera(z,foco,vw,vh){
 const yh=(z.base+Y0)*32,deitada=vw>=vh*.9,y=deitada?yh-Math.min(196,vh-LIN*32-36):yh-Math.round(vh*.52),folga=deitada?60:26,a=-folga,b=LARG+folga-vw;
 return {x:a>b?(LARG-vw)/2:lim(foco.x-vw/2,a,b),y,horizonte:yh}
}

// ───── Na tela: ranking ao vivo, fase da luta e saída ─────
const estilo=document.createElement('style');estilo.textContent=`
#vk-lado{position:absolute;z-index:8;left:10px;top:92px;width:236px;box-sizing:border-box;padding:8px 9px 7px;background:#0b0a14e6;border:2px solid #8a6a35;box-shadow:0 0 0 1px #17101f,inset 0 0 0 1px #2c2440;color:#f4e6c4;font:400 17px/1.05 Jersey,monospace;text-shadow:1px 1px #07060a}
#vk-lado header{display:flex;align-items:center;gap:6px;margin-bottom:6px}#vk-lado header b{font-weight:400;font-size:18px;color:#ffe3a0;flex:1}#vk-lado header time{font-size:20px;color:#fff;font-variant-numeric:tabular-nums}#vk-lado header time.pouco{color:#ff8d78}
#vk-lista{position:relative}#vk-lista>div{position:absolute;left:0;right:0;height:24px;transition:transform .35s ease-out;display:grid;grid-template-columns:17px 1fr auto;align-items:center;gap:5px;padding:0 5px;box-sizing:border-box;overflow:hidden}
#vk-lista>div i{position:absolute;left:0;top:2px;bottom:2px;width:0;background:#40306c;transition:width .4s;z-index:-1}#vk-lista>div::before{content:'';position:absolute;inset:2px 0;background:#17132499;z-index:-2}
#vk-lista>div.minha i{background:#8a5a18}#vk-lista>div.minha{color:#fff3cc}#vk-lista>div.primeira span:first-child{color:#ffd35d}
#vk-lista span:nth-of-type(2){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vk-lista em{font-style:normal;font-variant-numeric:tabular-nums;color:#ffe9b8}
#vk-lado p{margin:6px 0 0;font-size:16px;color:#c9bce6;line-height:1.05}#vk-lado p.teste{color:#8fe0c8;font-size:15px}
#vk-sair{all:unset;box-sizing:border-box;cursor:pointer;margin-top:7px;padding:5px 9px;min-height:26px;background:#2b1a1d;border:1px solid #8a4a3f;color:#ffc9b8;font:400 16px/1 Jersey,monospace}#vk-sair:hover,#vk-sair:focus-visible{background:#4a2426;color:#fff}
#vk-fase{position:absolute;z-index:8;left:50%;top:69px;transform:translateX(-50%);max-width:min(560px,calc(100% - 24px));box-sizing:border-box;padding:4px 14px 7px;text-align:center;background:#0b0a14d9;border:1px solid #6f5a86;color:#f0e6ff;font:400 18px/1.05 Jersey,monospace;text-shadow:1px 1px #07060a;pointer-events:none}
#vk-fase b{font-weight:400;font-size:20px;color:#cfb8ff;margin-right:8px}#vk-fase i{position:absolute;left:0;bottom:0;height:3px;width:100%;transform-origin:left;background:#a98bff}
#vk-fase.perigo{border-color:#e2505a;background:#2a0a14e6}#vk-fase.perigo b{color:#ff9a8a}#vk-fase.perigo i{background:#ff7a6a}#vk-fase.bom{border-color:#4ec9b0}#vk-fase.bom b{color:#8df5dc}#vk-fase.bom i{background:#4ec9b0}
#vk-salto{all:unset;position:absolute;z-index:9;right:14px;bottom:118px;box-sizing:border-box;width:172px;min-height:40px;padding:7px 16px;text-align:center;cursor:pointer;background:#16323c;border:2px solid #4fbfd0;color:#d9fbff;font:400 20px/1.05 Jersey,monospace;text-shadow:1px 1px #07060a;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#vk-salto small{font-size:14px;color:#8fd2dc}#vk-salto.ja{background:#c8322f;border-color:#ffd08a;color:#fff}#vk-salto.ja small{color:#ffe0c0}#vk-salto.espera{opacity:.55}
body.rp-varkhun :is(#kt-meter,#rp-hunt,#battle-log,#rp-chat,.xp-label,#rp-party,#rp-grupo,#wf-hunt-exit,#rp-casa,#rp-segue,.rp-lugar,#rp-pvp-hit,#rp-alvo-party){display:none!important}body.rp-varkhun #rp-consumiveis{opacity:.3;pointer-events:none}body.rp-varkhun.rp-touch #rp-consumiveis{visibility:hidden}
body.rp-touch #vk-lado{left:7px;top:116px;width:154px;padding:5px 6px;font-size:14px}body.rp-touch #vk-lado header{margin-bottom:3px}body.rp-touch #vk-lado header b{font-size:14px}body.rp-touch #vk-lado header time{font-size:16px}body.rp-touch #vk-lista>div{height:18px;grid-template-columns:12px 1fr auto;gap:3px;padding:0 3px}body.rp-touch #vk-lado p{font-size:13px;margin-top:3px}body.rp-touch #vk-lado p.teste{font-size:12px}
body.rp-touch #vk-fase{padding:3px 10px 6px;font-size:15px}body.rp-touch #vk-fase b{font-size:17px;margin-right:6px}@media(max-width:520px){body.rp-touch #vk-fase{top:169px;left:auto;right:7px;transform:none;width:200px;text-align:left}body.rp-touch #vk-fase b{display:block}body.rp-touch #vk-salto{right:auto;left:160px;bottom:18px;width:78px}body.rp-touch #vk-lado{top:169px}body.rp-touch #vk-sair{position:static;margin-top:3px}}
body.rp-touch #vk-salto{right:134px;bottom:14px;width:78px;min-height:58px;padding:8px 6px;font-size:18px}body.rp-touch #vk-salto small{display:none}body.rp-touch #vk-lado p:not(.dif){display:none}body.rp-touch #vk-sair{position:fixed;right:9px;top:130px;padding:4px 7px;min-height:24px;font-size:14px}
#vk-fim{border:2px solid #b8893f}#vk-fim ol{list-style:none;margin:8px 0;padding:0}#vk-fim li{display:grid;grid-template-columns:28px 1fr auto;gap:8px;padding:6px 8px;background:#1a1526;margin-bottom:3px}#vk-fim li.minha{background:#4a3315}#vk-fim li:first-child{color:#ffd35d}
#vk-convite{position:fixed;z-index:70;left:50%;top:64px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:calc(100% - 20px);box-sizing:border-box;padding:8px 10px 8px 14px;background:#0b0a14f2;border:2px solid #a98bff;color:#f0e6ff;font:400 18px/1.05 Jersey,monospace;text-shadow:1px 1px #07060a}#vk-convite[hidden]{display:none}
#vk-convite button{all:unset;cursor:pointer;padding:7px 12px;background:#4a2f86;border:1px solid #cbb6ff;color:#fff;white-space:nowrap}#vk-convite button.nao{background:none;border-color:#5a4a78;color:#cbbbe8}
#vk-bonus{position:absolute;z-index:7;left:14px;top:86px;padding:3px 8px;background:#0b0a14d9;border:1px solid #a98bff;color:#dccbff;font:400 16px/1.1 Jersey,monospace;text-shadow:1px 1px #07060a;cursor:pointer}#vk-bonus[hidden],body.rp-varkhun #vk-bonus{display:none}body.rp-touch #vk-bonus{left:7px;top:158px;font-size:14px}
@media(prefers-reduced-motion:reduce){#vk-lista>div,#vk-lista>div i{transition:none}}`;
document.head.append(estilo);
let H=null;
const mmss=s=>Math.floor(s/60)+':'+String(Math.max(0,Math.floor(s%60))).padStart(2,'0');
function hudFaz(){
 hudFora();const v=by('view')||document.body,lado=el('section'),cab=el('header'),lista=el('div'),fase=el('div'),salto=el('button');
 lado.id='vk-lado';lado.setAttribute('aria-label','Ranking de dano');lista.id='vk-lista';fase.id='vk-fase';fase.setAttribute('role','status');salto.id='vk-salto';salto.type='button';
 const tempo=el('time'),dif=el('p',null,'dif'),gente=el('p'),teste=el('p',null,'teste'),sair=el('button','Sair da batalha');sair.id='vk-sair';sair.type='button';
 cab.append(el('b','Dano por guilda'),tempo);lado.append(cab,lista,dif,gente,...(run.teste?[teste]:[]),sair);
 const nome=el('b'),diz=el('span'),barra=el('i');fase.append(nome,diz,barra);const s1=el('span','Salto'),s2=el('small','Shift');salto.append(s1,document.createTextNode(' '),s2);
 salto.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();salta()});salto.onclick=e=>{if(!e.detail)salta()};
 let certeza=0;sair.onclick=()=>{if(run?.fim||performance.now()-certeza<3500){sai();return}certeza=performance.now();sair.textContent='Toque de novo para sair';setTimeout(()=>{if(sair.isConnected)sair.textContent='Sair da batalha'},3500)};
 for(const x of [lado,salto])for(const t of ['pointerdown','click'])x.addEventListener(t,e=>e.stopPropagation());
 v.append(lado,fase,salto);H={lado,tempo,lista,dif,gente,teste,sair,fase,nome,diz,barra,salto,s1,s2,linhas:new Map()};hudRanking()
}
function hudFora(){for(const id of ['vk-lado','vk-fase','vk-salto','vk-fim'])by(id)?.remove();H=null}
// As guildas em ordem de dano, contado pelo servidor, a cada resposta. Muitas guildas: as primeiras e a sua.
function hudRanking(){
 if(!H||!run)return;const toque=document.body.classList.contains('rp-touch'),alto=toque?18:24,cabem=toque?4:7;
 const L=run.guildas.map((nome,i)=>({i,nome,d:run.placar[i]||0})).sort((a,b)=>b.d-a.d||a.i-b.i).map((g,k)=>({...g,k})),eu=L.find(g=>g.i===run.time),topo=Math.max(1,L[0]?.d||0);
 const mostra=L.length<=cabem?L:eu&&eu.k>=cabem-1?[...L.slice(0,cabem-1),eu]:L.slice(0,cabem),vivos=new Set(mostra.map(g=>g.i));
 for(const [i,x] of H.linhas)if(!vivos.has(i)){x.remove();H.linhas.delete(i)}
 mostra.forEach((g,n)=>{
  let x=H.linhas.get(g.i);if(!x){x=el('div');x.append(el('i'),el('span'),el('span'),el('em'));H.lista.append(x);H.linhas.set(g.i,x)}
  const [barra,pos,nome,dano]=x.children;põe(pos,String(g.k+1));põe(nome,g.nome);põe(dano,mil(g.d));barra.style.width=(g.d/topo*100).toFixed(1)+'%';x.style.transform='translateY('+n*alto+'px)';x.className=(g.i===run.time?'minha ':'')+(g.k===0&&g.d>0?'primeira':'')
 });
 H.lista.style.height=mostra.length*alto+'px';
 const outro=eu&&(eu.k===0?L[1]:L[0]);
 põe(H.dif,!eu||!outro||!topo||agora()<0?'':eu.k===0?'Na frente por '+mil(eu.d-outro.d):'Faltam '+mil(outro.d-eu.d)+' para o primeiro');
 const gente=run.versao<0?0:1+[...run.vistos.keys()].filter(v=>!run.tropa.get(v)?.robo).length;põe(H.gente,gente?(gente===1?'1 jogador e ':gente+' jogadores e ')+(G.vagas-gente)+' bots na sua guilda':'');
}
let hudEm=0,testeEm=0;
function hud(ms){
 const t=performance.now();if(!H||t-hudEm<90)return;hudEm=t;
 const resta=Math.max(0,(run.limite-Math.max(0,ms))/1000);põe(H.tempo,mmss(Math.ceil(run.fim?0:resta)));H.tempo.className=resta<30?'pouco':'';
 const m=R.momento(ms,run.fase2),longe=rangeSQM(p.c)>1,ciclo=Math.floor(Math.max(0,ms)/CH.total),rompido=run.selos[run.time]===ciclo&&ms>=0,s=Math.max(0,m.falta/1000);
 let nome,diz,cl='',parte=m.dura?m.falta/m.dura:0;
 if(run.fim){nome=run.fim.como==='venceu'?'O Varkhun se desfaz':'O Varkhun resistiu';diz='A batalha acabou.';parte=0}
 else if(caido()){nome='Você caiu';diz='Volta em '+Math.ceil((run.caido-ms)/1000)+' s.';cl='perigo';parte=(run.caido-ms)/G.heroi.caidoMs}
 else if(ms<0){nome='A ruptura está abrindo';diz='Heróis iguais para todos: nível '+G.heroi.nivel+', sem equipamento.';parte=0}
 else if(m.passo==='salva'){nome='Queda dos Reinos';diz='Saia das casas vermelhas.';cl='perigo'}
 else if(m.passo==='sopro'){nome='Olhar do Abismo';diz='Vá para uma faixa azul.';cl='perigo'}
 else if(m.passo==='eco'){nome='Eco do Abismo';diz='Troque de faixa! O olhar volta no abrigo de antes.';cl='perigo'}
 else if(m.passo==='onda'){nome='Colapso do céu';diz='Entre em uma das duas ilhas verdes.';cl='perigo'}
 else if(m.passo==='selos'&&!rompido){nome='Selos gêmeos';diz=run.eu<5?'Cinco em cada ilha: vá para a da esquerda.':'Cinco em cada ilha: vá para a da direita.'}
 else if(m.passo==='selos'){nome='Selo rompido!';diz='Volte para bater: o dano dobra já.';cl='bom'}
 else if(m.passo==='aberto'&&rompido){nome='Núcleo exposto · dano em dobro';diz='Bata sem parar!';cl='bom'}
 else{nome=p.gy-run.z.base-Y0<(longe?3:1)?'Você alcança o Varkhun':longe?'Chegue mais perto':'Avance até a beira dourada';diz=longe?'Atire das três primeiras fileiras.':'Fique na primeira fileira e bata.';parte=0}
 põe(H.nome,nome);põe(H.diz,diz);H.fase.className=cl;H.barra.style.transform='scaleX('+lim(parte,0,1).toFixed(3)+')';
 const espera=(run.saltoEm-ms)/1000,[x,y]=noChao(),ja=espera<=0&&!caido()&&!run.fim&&perigoAqui(m,x,y);
 H.salto.className=ja?'ja':espera>0||run.fim?'espera':'';põe(H.s1,espera>0?'Salto '+Math.ceil(espera)+' s':'Salto');
 if(run.teste&&run.carga&&t-testeEm>1500){testeEm=t;const q=run.carga.medida();põe(H.teste,'Teste: '+(run.lutando||0)+' lutando · resposta '+q.meio+' ms, pior '+q.pior+' ms'+(q.erros?' · '+q.erros+' erros':''))}
}
function resultado(){
 const f=run.fim,d=document.createElement('dialog');run.janela=true;d.id='vk-fim';d.className='gd-win';const c=el('div',null,'gd-corpo'),s=el('section'),cab=el('header'),x=el('button','×');x.setAttribute('aria-label','Fechar');
 cab.append(el('b','Varkhun'),x);c.append(s);d.append(cab,c);
 s.append(el('h3',f.como==='venceu'?(f.nossa?'Sua guilda venceu!':'Vitória de '+(f.quem||'outra guilda')):f.como==='tempo'?'O tempo acabou e o Varkhun resistiu':'Batalha encerrada'));
 if(f.como==='tempo')s.append(el('p','Se ele não cai, nenhuma guilda leva o prêmio.'));
 const o=el('ol');for(const [i,[nome,dano,minha]] of [...(f.placar||[])].sort((a,b)=>b[1]-a[1]).entries()){const l=el('li',null,minha?'minha':'');l.append(el('span',String(i+1)),el('span',nome),el('span',mil(dano)));o.append(l)}
 s.append(o,el('p','Seu dano: '+mil(run.meu)+' · quedas: '+(run.quedas||0)));
 if(f.nossa&&f.como==='venceu')s.append(el('p',f.premio?'Prêmio: +'+G.bonus.dano+'% de dano e +'+G.bonus.defesa+'% de defesa física e mágica por 2 dias para a sua guilda.':'No jogo de verdade, sua guilda ganharia +'+G.bonus.dano+'% de dano e de defesas por 2 dias.'));
 if(run.teste&&run.carga){const q=run.carga.medida(),seg=Math.max(1,(run.fimEm-run.zero)/1000);s.append(el('p','Capacidade: '+(q.pedidos?Math.round(q.pedidos/seg):0)+' pedidos por segundo dos bots, metade respondida em até '+q.meio+' ms, 95 de cada 100 em até '+q.alto+' ms, '+q.erros+' erros.'))}
 const pe=el('div',null,'gd-acoes'),b=el('button','Voltar para a cidade','gd-ok'),teste=run.teste;b.type='button';b.onclick=x.onclick=()=>d.close();pe.append(b);
 if(teste){const n=el('button','Lutar de novo');n.type='button';n.onclick=()=>{d.close();setTimeout(()=>abre('teste'),700)};pe.append(n)}
 s.append(pe);d.addEventListener('keydown',e=>e.stopPropagation());d.addEventListener('close',()=>{d.remove();sai(false)});document.body.append(d);d.showModal()
}

// ───── Fora da batalha: quando abre, o convite e o bônus da guilda vencedora ─────
let convite=null,horaDoConvite=0,bonusAte=0,chip=null;
async function status(){
 if(run||!W()?.live())return st;
 try{st=await pede('status');visto=performance.now()}catch{return st}
 const antes=bonusAte;bonusAte=st.bonus>0?performance.now()+st.bonus:0;if(!!antes!==!!bonusAte&&p)rupteryaRPG.recalculate();
 clearTimeout(horaDoConvite);
 // A entrada abre alguns minutos antes. Cada um pergunta num segundo diferente, para não chegarem todos juntos.
 if(st.inicio!=null&&st.guilda){const falta=st.inicio-st.entradaMin*60000;if(falta>0&&falta<2e9)horaDoConvite=setTimeout(status,falta+500+Math.random()*9000)}
 convida();fala();return st
}
// O dono pediu (30/12/2026): "no momento que eu clicar em gvg ele abre com os 'bots' pra eu testar". Só onde o servidor liga teste.direto.
async function direto(){if(!st)await status();if(!st?.direto)return false;abre('teste');return true}
function convida(){
 const b=st?.batalha,pode=b&&!b.teste&&!run&&st.guilda;
 if(!convite){convite=el('div');convite.id='vk-convite';convite.hidden=true;convite.setAttribute('role','alert');const t=el('span'),s=el('button','Entrar'),n=el('button','Agora não','nao');s.type=n.type='button';s.onclick=()=>{convite.hidden=true;abre()};n.onclick=()=>{convite.hidden=true;convite.dataset.nao=st?.batalha?.id||''};convite.append(t,s,n);document.body.append(convite)}
 if(!pode||convite.dataset.nao===b.id){convite.hidden=true;return}
 põe(convite.firstChild,'O Varkhun apareceu! Sua guilda pode entrar.');convite.hidden=false
}
const falta=ms=>{const m=Math.max(0,Math.round(ms/60000)),h=Math.floor(m/60),d=Math.floor(h/24);return d>=2?d+' dias':h>=1?h+' h '+m%60+' min':m+' min'};
function bonus(){
 const ms=bonusAte-performance.now(),v=by('view');if(ms<=0&&bonusAte){bonusAte=0;if(p)rupteryaRPG.recalculate()}
 if(!chip&&ms>0&&v){chip=el('button');chip.id='vk-bonus';chip.type='button';chip.onclick=()=>aviso('Vitória sobre o Varkhun: +'+G.bonus.dano+'% de dano e +'+G.bonus.defesa+'% de defesa física e mágica.');v.append(chip)}
 if(chip){chip.hidden=!(ms>0);if(ms>0)põe(chip,'Varkhun +'+G.bonus.dano+'% · '+falta(ms))}
 if(convite&&!convite.hidden&&(run||!W()?.live()))convite.hidden=true
}
let mundo=false;setInterval(()=>{const vivo=!!W()?.live?.();if(vivo&&!mundo)setTimeout(status,2500+Math.random()*2500);mundo=vivo;bonus()},1000);
const DIAS=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const horarios=()=>(st?.horarios||[]).map(h=>(h.dias?.length===7||!h.dias?'todo dia':h.dias.map(d=>DIAS[d]).join(' e '))+' às '+h.hora).join('; ');
// O cartão dentro da janela da GvG.
let cartaoVivo=null;
function cartao(){
 const s=el('section');s.id='vk-cartao';cartaoVivo=s;fala();if(performance.now()-visto>15000)status();return s
}
function fala(){
 const s=cartaoVivo;if(!s||s.isConnected===false&&s.childNodes.length)return;s.replaceChildren(el('h3','Varkhun: guilda contra guilda'));
 s.append(el('p','Todas as guildas atacam o Varkhun ao mesmo tempo, cada uma no próprio mapa. Vence a que der mais dano. Até 10 por guilda, bots completam os lugares, e todos lutam com o herói no mesmo preparo.'),
  el('p','A guilda vencedora ganha +'+G.bonus.dano+'% de dano e +'+G.bonus.defesa+'% de defesa física e mágica por 2 dias.'));
 if(!st)return;const passou=performance.now()-visto,ini=st.inicio!=null?st.inicio-passou:null,b=st.batalha;
 if(b&&!b.teste)s.append(el('p',ini>0?'● Entrada aberta · começa em '+falta(ini):'● A batalha está acontecendo agora'));
 else if(ini>0)s.append(el('p','○ Próximo: '+horarios()+' · em '+falta(ini)));
 else s.append(el('p','○ O dia e a hora ainda vão ser marcados.'));
 if(b&&!b.teste&&st.guilda){const x=el('button','Entrar na batalha','gd-ok');x.type='button';x.onclick=()=>abre();const a=el('div',null,'gd-acoes');a.append(x);s.append(a)}
 else if(!st.guilda)s.append(el('p','Entre em uma guilda para enfrentar o Varkhun.'));
 if(st.ultima?.quem)s.append(el('p','Última vencedora: '+st.ultima.quem))
}
return {active:()=>!!run,abre,teste:()=>abre('teste'),direto,sai,sync,ritmo:()=>!run?0:run.fim?2000:run.ritmo,status,cartao,salta,
 preparo:()=>run&&!run.saindo&&p===run.hero?{nivel:G.heroi.nivel,mana:G.heroi.mana,ritmo:G.classes[p.id]?.ritmo||.8,passo:classes.find(c=>c.id===p.id).speed}:null,
 bonus:()=>bonusAte>performance.now()?{dano:1+G.bonus.dano/100,defesa:1+G.bonus.defesa/100}:null,
 // Ninguém pisa na beira do chefe, e quem caiu não anda.
 barra:(gy,o)=>!!run&&(gy===run.z.base+Y0-1||o===p&&caido()),caido,pinta,frente,escala,camera,
 mini,estado:()=>run,regras:R}
})();
