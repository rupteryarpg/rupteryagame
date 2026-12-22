// Efeitos das classes com a arte do PVFX Foundry (pvfx-art.js, gerada por arte/pvfx.py). Só desenha: dano e alcance ficam em arts.js, magos-fx.js e viking-fx.js.
// Um conjunto por classe, sem repetir folha entre elas. O Samurai mantém os efeitos próprios, que são da mesma coleção.
window.RPArte=(()=>{
'use strict';
// As folhas são decodificadas já na carga. Sem isso, a primeira vez que cada efeito toca trava o quadro.
for(const [k,a] of Object.entries(PVFX)){OL.magic[k]=a;const im=OL.art[k]=new Image();im.src=a.src;im.decode?.().catch(()=>{})}
const lado=o=>o.flip?-1:1,rumo=o=>o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:lado(o),dy:0},alto=m=>m.cfg?.bar||44;
// Regra da casa: todo efeito nasce virado para o lado do ataque. `s` é 1 para a direita e -1 para a esquerda.
const paraLado=(d,o)=>d.dx||lado(o);
// Gira a folha para a direção sem virar o desenho de cabeça para baixo.
const gira=d=>d.dx<0?{flip:true,angle:Math.atan2(-d.dy,-d.dx)}:{angle:Math.atan2(d.dy,d.dx)};
// de/ate em quadros do original; volta = segundos em laço; vel acelera.
function toca(nome,x,y,s=1,o={}){
 const a=OL.magic[nome],{de=0,ate=a.q.length-1,volta=0,vel=1,...resto}=o;
 window.RPOlympFX.emit(nome,x,y,s,{ritmo:20/vel,fase:a.q[de],life:volta||(a.q[ate]-a.q[de])*.02/vel,...resto})
}
// Ponta da arma de cada classe no quadro do disparo, medida nas folhas de ataque (virado para a direita, a partir do pé):
// a bola do cajado do Mago, a mão em chamas do Pyromancer e a joia do cajado da Clériga. As magias saem daqui.
const ARMA={mage:[22,-10],pyro:[24,-21],clerig:[21,-31]};
function arma(o,alvo){const [x,y]=ARMA[o.id]||[12,-21],s=alvo&&Math.abs(alvo.x-o.x)>2?Math.sign(alvo.x-o.x):lado(o);return {x:o.x+s*x,y:o.y+y}}
// Projétil que nasce na arma: só desenha à frente da ponta, para o rastro não passar por cima de quem lança.
const saida=(a,b)=>({corte:[a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x)],...gira({dx:b.x-a.x,dy:b.y-a.y})});
const depois=(t,fn)=>{const de=worldTime;fila.push({at:de+t,fn})};
let fila=[];
function passo(){if(!fila.length)return;const ja=fila.filter(f=>worldTime>=f.at);fila=fila.filter(f=>worldTime<f.at&&f.at-worldTime<9);for(const f of ja)f.fn()}

// ───────────── Pyromancer ─────────────
const pyro={
 mao(o,forte){const a=arma(o);toca('pyro-mao',a.x,a.y,forte?.62:.4,{vel:1.5,flip:o.flip})},
 toque(x,y,k,s=1){toca('pyro-toque',x,y,1,{flip:s<0})},
 estouro(x,y,s=1,delay=0){toca('pyro-estouro',x,y,1.35,{delay,flip:s<0})},
 arde(m,seg,espera=0){toca('pyro-arde',0,5,Math.min(1.25,Math.max(.8,alto(m)/46)),{follow:m,volta:seg,delay:espera,some:.15})},
 tornado(x,y,delay=0){toca('pyro-tornado',x,y+6,1.1,{volta:.85,delay,some:.2})},
 chao(x,y,espera,seg,fase=0){const a=OL.magic['pyro-chao'];toca('pyro-chao',x,y+13,1,{delay:espera,volta:seg,some:.3,fase:fase%a.n,floor:true})},
 sopro(o,d,espera=0){const a=arma(o,{x:o.x+d.dx*32});toca('pyro-sopro',a.x,a.y+d.dy*10,d.dx&&d.dy?1.7:1.5,{...gira(d),delay:espera,volta:.82,some:.16})},
 // O meteoro bate .36 s depois de aparecer.
 // Na folha ele cai da direita para a esquerda: para atacar à direita, vira.
 queda:.36,meteoro(x,y,espera,s,esc=1.2){toca('pyro-meteoro',x,y+8,esc,{delay:espera,flip:s>0})}
};

// ───────────── Arcanista ─────────────
// Mago (dez/2026): orbe no ataque básico, dardo arcano no Q, relógio (Time stop) no E, chuva arcana no R e poço de gravidade no F. Folhas do site, em arte/pvfx-extra.
const voa=(nome,a,b,t,esc=1,delay=0)=>window.RPOlympFX.emit(nome,a.x,a.y,esc,{to:b,duration:t,life:t,delay,ritmo:20,...saida(a,b)});
const mage={
 mao(o,forte){const a=arma(o);toca('arc-orbe-carga',a.x,a.y,forte?1:.7,{vel:1.4,flip:o.flip})},
 toque(x,y,k,s=1,delay=0){toca('arc-orbe-estouro',x,y,.85,{delay,flip:s<0,vel:1.3})},
 flor(x,y,s=1,delay=0){toca('arc-orbe-estouro',x,y,1.2,{delay,flip:s<0})},
 // O dardo arcano do Q, do cajado ao alvo, e os saltos para os vizinhos.
 dardo(a,b,t,delay=0){voa('arc-dardo',a,b,t,1.1,delay)},
 salto(a,b,t){voa('arc-dardo',a,b,t,.85)},
 passo(de,o,meu,guarda){
  toca('arc-some',de.x,de.y+4,1,{flip:o.flip});toca('arc-surge',0,4,1.1,{follow:o,local:meu,delay:.1,flip:o.flip});
  // A redoma fecha no mago e se quebra quando a proteção acaba.
  toca('arc-escudo',0,6,1.15,{follow:o,local:meu,delay:.3,volta:guarda-.3,de:1,ritmo:1e6});toca('arc-escudo',0,6,1.15,{follow:o,local:meu,delay:guarda,de:1})
 },
 // Chuva arcana do R: começa no quinto quadro para o pico cair junto com o dano.
 chuva(x,y,s=1,delay=0){toca('arc-chuva',x,y+10,2,{de:5,delay,flip:s<0})},
 // Parada no tempo (E): o relógio cobre 4 SQMs em volta do mago e quebra no quadro 11, a hora do atordoamento.
 QUEBRA:.66,relogio(x,y,s=1,delay=0){toca('arc-relogio',x,y-6,3,{delay,flip:s<0,alfa:.6})},
 prende(m,seg){toca('arc-prende',0,5,1.1,{follow:m,volta:seg})},
 // Poço de gravidade do F: gira enquanto puxa e estoura no fim.
 vortice(x,y,seg,s=1){toca('arc-poco',x,y-14,1.5,{volta:seg,some:.15,flip:s<0});toca('arc-orbe-estouro',x,y-14,2,{delay:seg-.12,flip:s<0})}
};

// ───────────── Knight ─────────────
const glad={
 toque(x,y,k=1,s=1){toca('aco-golpe',x,y,.62*k,{flip:s<0})},
 q(o,d){const g=gira(d),x=o.x+d.dx*16,y=o.y-18+d.dy*14;toca('aco-combo',x,y,1.35,{...g,de:3,ate:7,vel:1.6});toca('aco-combo',x+d.dx*8,y+d.dy*6,1.5,{...g,de:7,delay:.11})},
 e(o){const s=lado(o);toca('aco-golpe',o.x+s*6,o.y-40,.7,{delay:.3,flip:s<0});toca('aco-barreira',s*20,-22,1,{follow:o,flip:s<0,delay:.34,vel:.75})},
 alvo(){},
 r(de,o,d){const g=gira(d),v={flip:paraLado(d,o)<0};toca('po',de.x,de.y+4,1,v);toca('aco-estocada',o.x-d.dx*30,o.y-18-d.dy*24,1.7,{...g,delay:.06});toca('aco-golpe',o.x+d.dx*26,o.y-18+d.dy*20,1.25,{...v,delay:.18});toca('po',o.x+d.dx*20,o.y+d.dy*16+5,.8,{...v,delay:.2})},
 f(o,j){if(!j)toca('aco-vento',0,9,1.3,{follow:o,volta:1.05,some:.2,flip:o.flip});const s=(j%2?-1:1)*lado(o);toca('aco-combo',s*10,-12,1.7,{follow:o,flip:s<0,de:3,ate:7,vel:1.15})}
};

// ───────────── Viking ─────────────
const viking={
 toque(x,y,k=1,s=1){toca('vk-golpe',x,y,.6*k,{flip:s<0})},
 choque(x,y,k=1,s=1){toca('vk-choque',x,y,.62*k,{flip:s<0})},
 q(o){toca('vk-raio',o.x+lado(o)*4,o.y+6,1.2,{flip:o.flip});toca('vk-faisca',0,2,1.1,{follow:o,delay:.3,volta:1.4})},
 e(o,seg){toca('vk-impeto',0,6,1.15,{follow:o,volta:.84});toca('vk-impeto',0,6,.95,{follow:o,delay:.84,volta:seg-.84,alfa:.6,some:.4,floor:true})},
 pega(o){toca('vk-golpe',o.x+lado(o)*8,o.y-20,.45,{flip:o.flip})},
 machado(a,eletrico){if(eletrico)window.RPOlympFX.emit('vk-faisca',0,0,1,{life:a.out+a.back,ritmo:20,onde:()=>a.agora})},
 f(o){toca('vk-golpe',o.x,o.y-22,1.35,{flip:o.flip});toca('vk-furia',0,6,1.35,{follow:o,volta:1.12,delay:.1})},
 furia(o){if(!(o.furiaVista>worldTime)){o.furiaVista=worldTime+1.12;toca('vk-furia',0,6,1,{follow:o,volta:1.14,alfa:.55,floor:true})}}
};

// ───────────── Anão ─────────────
const dwarf={
 toque(x,y,k=1,s=1){toca('an-martelo',x+8*s,y+16,.7*k,{de:2,ate:8,flip:s<0})},
 q(o,d){// o martelo desce: o baque é no quadro 2
  toca('an-martelo',o.x+d.dx*30,o.y+6+d.dy*28,1.75,{flip:paraLado(d,o)<0,delay:.06})
 },
 voo:.0085,// segundos por pixel da pedra
 e(o,alvo){
  const de={x:o.x+lado(o)*6,y:o.y-46},q=Math.hypot(alvo.x-de.x,alvo.y-de.y),t=.16+q*.0021,A=OL.magic['an-pedra'];
  window.RPOlympFX.emit('an-pedra',de.x,de.y,1.5,{life:t,delay:.14,desenha(c,e,now){const u=(now-e.start)/t;window.RPOlympFX.sprite(c,'an-pedra',A.q[1],de.x+(alvo.x-de.x)*u,de.y+(alvo.y-6-de.y)*u-Math.sin(u*Math.PI)*(18+q*.12),1.5,(alvo.x<de.x?-1:1)*u*9)}});
  toca('an-pedregulho',alvo.x,alvo.y+6,1.5,{delay:.14+t,flip:alvo.x<o.x});return .14+t
 },
 r(o,seg,casas){toca('an-vapor',0,6,1.1,{follow:o,flip:o.flip,volta:seg,some:.5,alfa:.9});casas.forEach((c,i)=>toca('an-lava',c.x,c.y+8,1,{delay:.05+i*.05,flip:c.x<o.x}))},
 // Cada casa espirra para fora, para longe do Anão.
 onda(o,c,n,i){const flip=c.x<o.x;(n>1&&(i+n)%3===0)?toca('an-espinho',c.x,c.y+9,.62,{vel:1.25,flip}):toca('an-lava',c.x,c.y+9,n===1?1.15:1,{flip})},
 f(o){toca('an-cratera',o.x,o.y+8,1.15,{floor:true,vel:1.15,flip:o.flip})}
};

// ───────────── Arqueiro ─────────────
// As flechas do arqueiro (sprites-arch.js → archArco, medidas em arte/arqueiro/pacote.py): a comum e a solar (F).
const flechaArco=new Image();flechaArco.src=archArco.flecha.src;flechaArco.decode?.().catch(()=>{});
const flechaSolar=new Image();flechaSolar.src=archArco.solar.src;flechaSolar.decode?.().catch(()=>{});
const arch={
 toque(x,y,k=1,s=1){toca('arq-crava',x,y,1,{flip:s<0})},
 // Ponta da flecha encaixada no arco, no último quadro de corda cheia da pose. A flecha do jogo nasce aqui.
 boca(o,pose='attack'){const b=archArco[pose],z=RAW.arch.scale;return {x:o.x+lado(o)*b.x*z,y:o.y+b.y*z}},
 // Quanto da pose passa até a corda soltar.
 solta:(dur,pose='attack')=>dur*archArco[pose].solta,
 // A mesma flecha que estava no arco, com a ponta em (0,0) virada para +x e no tamanho do elfo.
 pinta(c,solar=false){const im=solar?flechaSolar:flechaArco;if(!im.naturalWidth)return;const f=solar?archArco.solar:archArco.flecha,z=RAW.arch.scale;c.imageSmoothingEnabled=false;c.drawImage(im,-f.x*z,-f.y*z,f.w*z,f.h*z)},
 flecha(a,b,t,delay=0,some=0,solar=false){
  const ang=Math.atan2(b.y-a.y,b.x-a.x);
  window.RPOlympFX.emit('arq-flecha',a.x,a.y,1,{duration:t,life:t,delay,desenha(c,e,now){
   const k=Math.min(1,(now-e.start)/t);if(some&&k>1-some)c.globalAlpha*=(1-k)/some;
   c.translate(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k);c.rotate(ang);arch.pinta(c,solar)}})
 },
 // Q e R: o efeito corre da boca do arco (a) até b e nada dele aparece atrás do arco.
 tiro(a,b,t,forte,delay=0){const ang=Math.atan2(b.y-a.y,b.x-a.x);window.RPOlympFX.emit(forte?'arq-lamina':'arq-flecha',a.x,a.y,forte?1.15:1.5,{to:b,duration:t,life:t,delay,ritmo:forte?60:40,angle:ang,corte:[a.x,a.y,ang]});if(forte)toca('arq-corte',b.x,b.y,1.15,{delay:delay+t,flip:b.x<a.x})},
 // F: três flechas solares saem do arco (pose Special do pacote). A chuva cai depois.
 sobe(o){const b=arch.boca(o,'alto'),s=lado(o),a0=archArco.alto.ang*Math.PI/180;[-.09,0,.1].forEach((d,i)=>{const a=a0+d;arch.flecha(b,{x:b.x+Math.cos(a)*s*190,y:b.y+Math.sin(a)*190},.24,i*.035,.35,true)})},
 e(o,d){toca('arq-vento',o.x,o.y-14,1.2,gira(d))},
 // As flechas vêm do lado do arqueiro.
 chuva(x,y,delay,s=1){const a=Math.atan2(116,46*s);window.RPOlympFX.emit('arq-flecha',x-46*s,y-116,1.4,{to:{x,y},duration:.26,life:.26,delay,angle:a});toca('arq-crava',x,y,1,{delay:delay+.26,ate:6,angle:a})},
 folhas(b,d){toca('arq-folhas',b.x+d.dx*10,b.y+d.dy*8,1.5,{...gira(d),de:3,vel:1.5})}
};

// ───────────── Clériga ─────────────
const clerig={
 toque(x,y,k=1,s=1){toca('luz-toque',x,y,k,{flip:s<0})},
 impacto(x,y,forte,s){if(forte)toca('luz-castigo',x,y+24,1.15,{de:1,flip:s<0});else toca('luz-toque',x,y,.75,{flip:s<0})},
 lanca(a,b,t,forte,espera){window.RPOlympFX.emit('luz-orbe',a.x,a.y,forte?1.5:.9,{to:b,delay:espera,duration:t,life:t,ritmo:20,...saida(a,b)});depois(espera+t,()=>clerig.impacto(b.x,b.y,forte,b.x<a.x?-1:1))},
 cura(o,segue,espera=0){const q=OL.magic['luz-cura'].q,sobe=(q[9]-q[5])*.02;toca('luz-cura',o.x,o.y+6,1.15,{de:5,delay:Math.max(0,espera-sobe),...(segue?{follow:segue}:{})})},
 // Luzes nas casas de fora, sem desenho no chão. As de trás ficam atrás de quem está dentro.
 solo(o,espera,seg){
  toca('luz-feixe',o.x,o.y+6,1.3,{de:2});
  [[-2,0],[2,0],[0,-2],[0,2],[-1.4,-1.4],[1.4,-1.4],[-1.4,1.4],[1.4,1.4]].forEach(([x,y],i)=>toca('luz-solo',o.x+x*31,o.y+y*31+8,1,{delay:espera+i*.04,volta:seg-i*.04,some:.4,fase:i*9,floor:y<0,flip:x<0}))
 },
 milagre(o,espera){const q=OL.magic['luz-milagre'].q;toca('luz-milagre',o.x,o.y+8,1.7,{de:3,delay:Math.max(0,espera-(q[8]-q[3])*.02)});toca('luz-penas',o.x,o.y-62,1.5,{delay:espera})},
 redoma(o,seg,espera=0){toca('luz-redoma',0,9,.82,{follow:o,local:o===p,delay:espera,volta:seg,some:.3,alfa:.8})}
};

// ───────────── Centurião ─────────────
const cent={toque:glad.toque,q:glad.q,e:glad.e,r(o){toca('aco-barreira',lado(o)*20,-22,1,{follow:o,flip:o.flip,vel:.5})},f(casas,d){casas.forEach((c,i)=>toca('aco-estocada',c.x-d.dx*30,c.y-16-d.dy*24,1.6,{...gira(d),delay:.05+.07*i}))}};

// ───────────── Monge ─────────────
// Só folhas do banco PVFX: aço (estocada, golpe), a nuvem do salto, o impacto no chão e a fenda.
const FENDAS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const monk={
 toque(x,y,k=1,s=1){toca('aco-golpe',x,y,.6*k,{flip:s<0})},
 q(o,d){toca('aco-estocada',o.x+d.dx*44,o.y-18+d.dy*34,1.6,{...gira(d),delay:.3})},
 // E: a nuvem fica onde ele decolou; o impacto, onde ele caiu.
 salto(de){toca('mg-salto',de.x,de.y-6,1.25,{vel:1.3})},
 impacto(o){toca('mg-impacto',o.x,o.y+8,1.15)},
 // R: o chão racha a partir do cajado para as oito casas vizinhas.
 r(o){FENDAS.forEach(([dx,dy],i)=>toca('mg-fenda',o.x+dx*7,o.y+7+dy*6,1,{...gira({dx,dy}),floor:true,vel:1.5,delay:i%2*.03}))},
 f(o,d,j){const n=(j%3-1)*7;toca('aco-estocada',o.x+d.dx*36-d.dy*n,o.y-18+d.dy*28+d.dx*n,1.25,{...gira(d),vel:1.8})}
};

// ───────────── Monstros ─────────────
// Quem chama é RPCombat.npc (arts.js: comeca e bate) e as habilidades dos chefes (game.js: aviso e estoura). Só desenha: o tempo do golpe vem de lá
// e o efeito se encaixa nele. A maioria já traz o rastro da arma no próprio sprite; esses ganham só a marca no herói, para não haver dois cortes.
//  boca: de onde sai, no quadro do disparo (px à frente e acima do pé, virado para a direita, já com a altura de quem voa).
//  tiro: folha que voa · raio: feixe contínuo do olho · bate: marca em quem levou · area: golpe forte marcado no chão · garra: corte que o sprite não tem.
const FOGO={tiro:'pyro-bola',esc:.6,bate:'fogo',area:'meteoro'},SOMBRA={tiro:'mb-sombra',esc:1,carga:'arc-orbe-carga',bate:'sombra',area:'tentaculo'},
 ACIDO={tiro:'mb-acido',esc:1,bate:'acido',area:'poca'},OLHAR={raio:true,carga:'arc-orbe-carga',bate:'sombra',area:'tentaculo'};
const FERA={
 // Vorgath
 inf_condenado:{garra:'mb-garra',boca:[20,24]},inf_ardente:{garra:'mb-garra-fogo',boca:[20,24]},
 inf_diabrete:{...FOGO,boca:[11,50]},inf_cranio:{...FOGO,boca:[8,14]},inf_olho:{...OLHAR,boca:[6,35]},inf_anciao:{...SOMBRA,boca:[21,50]},
 // Bosque, Cursed, Nerethis e Altheon
 liz:{bate:'talho'},kob:{bate:'talho'},w_orc:{bate:'talho'},w_skeleton:{bate:'talho'},w_rider:{bate:'talho',area:'tentaculo'},w_minotaur:{bate:'talho'},
 w_rat:{bate:'talho',y:11},w_rat_gigante:{bate:'talho',y:13},w_slime:{bate:'acido',y:16},w_slime_azul:{bate:'bolha',y:18},
 w_witch:{...ACIDO,boca:[10,25]},w_skull:{...ACIDO,boca:[40,13]},w_watcher:{...OLHAR,boca:[8,35]},
 w_harpy:{bate:'arranha'},w_gryphon:{bate:'arranha'},
 w_satyr:{tiro:'arq-flecha',esc:1,bate:'flecha',area:'salva',boca:[14,24]},w_satyr3:{tiro:'luz-orbe',esc:.8,bate:'luz',area:'castigo',boca:[10,25]},
 // Demais
 w_satyr1:{tiro:'arq-lamina',esc:.8,bate:'vento',area:'salva',boca:[14,26]},w_satyr2:{tiro:'arc-dardo',esc:.8,carga:'arc-orbe-carga',bate:'arcano',area:'salva',boca:[20,34]},
 w_eye:{...OLHAR,boca:[8,33]},w_drake:{...FOGO,boca:[15,28]},w_imp:{...FOGO,boca:[34,20]},fly:{...FOGO,boca:[8,16]},
 // o sprite destes três já solta o jato ou a labareda: o tiro nasce na ponta dele
 w_medusa:{...ACIDO,boca:[54,25]},w_dragon:{...FOGO,boca:[60,15],sopro:[44,36],perto:'arranha'},w_demon:{...SOMBRA,carga:null,boca:[24,20]},
 w_wolf:{bate:'arranha'},w_gargoyle:{bate:'arranha'},blood:{bate:'arranha'},w_mimic:{bate:'talho',y:14},w_cerberus:{bate:'talho'},
 w_centaur:{bate:'talho'},w_gorgon1:{bate:'acido'},w_gorgon2:{bate:'talho'},w_gorgon3:{bate:'talho'},
 tiny:{bate:'talho',y:12},lance:{bate:'talho'},pal:{bate:'talho'},hammer:{bate:'pancada'},w_golem:{bate:'pancada'},w_cyclops:{bate:'pancada'}
};
const TIPO={fire:FOGO,poison:ACIDO,dark:SOMBRA};
const fera=m=>FERA[m.id]||FERA[window.RP_VARIANTES?.[m.id]]||(m.cfg.range>1?{...(TIPO[m.cfg.kind]||SOMBRA),boca:[12,24]}:{bate:'talho'});
const alvoDe=o=>({x:o.x,y:o.y-18});
// Onde o golpe marca o herói: na metade do corpo virada para quem bateu.
const MARCA={
 talho:(x,y,s,o)=>toca('mb-talho',x-6*s,y,.7,{flip:s<0,vel:1.3,...o}),arranha:(x,y,s,o)=>toca('mb-arranha',x-3*s,y,.8,{flip:s<0,vel:1.15,...o}),
 pancada:(x,y,s,o)=>toca('pyro-toque',x-6*s,y,.8,{flip:s<0,de:1,ate:8,vel:1.2,...o}),
 sombra:(x,y,s,o)=>toca('mb-sombra-bate',x-3*s,y,.7,{flip:s<0,ate:6,vel:1.2,...o}),
 acido:(x,y,s,o)=>toca('mb-acido-bate',x-2*s,y,1,{flip:s<0,ate:9,vel:1.2,...o}),bolha:(x,y,s,o)=>toca('mb-bolha',x-2*s,y,.8,{flip:s<0,de:2,ate:7,...o}),
 flecha:(x,y,s,o)=>toca('arq-crava',x-2*s,y,1,{flip:s<0,ate:7,...o}),vento:(x,y,s,o)=>toca('arq-corte',x,y,.9,{flip:s<0,ate:5,...o}),
 fogo:(x,y,s,o)=>toca('pyro-toque',x-6*s,y,.8,{flip:s<0,de:1,ate:8,vel:1.2,...o}),luz:(x,y,s,o)=>toca('luz-toque',x,y,.8,{flip:s<0,...o}),arcano:(x,y,s,o)=>toca('arc-orbe-estouro',x,y,.75,{flip:s<0,ate:9,vel:1.2,...o})
};
// Golpe forte no ponto marcado: cada folha começa antes para o pico cair junto com o dano (pico em segundos).
const QUEDA={
 meteoro:{pico:.36,tom:'earth',toca:(a,s,o)=>toca('pyro-meteoro',a.x,a.y+8,1,{flip:s>0,ate:16,some:.2,...o})},
 poca:{pico:.21,tom:'venom',toca:(a,s,o)=>toca('mb-acido-chao',a.x,a.y+8,1,{flip:s<0,floor:true,ate:21,vel:1.15,...o})},
 castigo:{pico:.16,tom:'gold',toca:(a,s,o)=>toca('luz-castigo',a.x,a.y+8,1,{flip:s<0,floor:true,...o})},
 tentaculo:{pico:.4,tom:'arcane',toca:(a,s,o)=>[[0,-12],[-25,6],[25,8]].forEach(([x,y],i)=>toca('mb-tentaculo',a.x+x,a.y+y+4,1,{flip:i===2,floor:!i,ate:17,...o}))}
};
// Feixe do olho até o alvo: a boca do feixe fica no olho, o miolo se repete e a bola da ponta acende no alvo.
function feixe(c,now,ini,a,b,perto){
 const A=OL.magic['mb-raio'],im=OL.art['mb-raio'];if(!im?.naturalWidth)return;
 const D=Math.hypot(b.x-a.x,b.y-a.y),z=D<64?.5:.75,longe=D*(perto?1:Math.min(1,.3+(now-ini)/.09)),L=longe/z,[sx,sy]=A.xy[Math.floor((now-ini)*1000/20)%A.n],ponta=122,cauda=A.w-A.ax-ponta+26;
 c.translate(Math.round(a.x),Math.round(a.y));c.rotate(Math.atan2(b.y-a.y,b.x-a.x));c.scale(z,z);c.imageSmoothingEnabled=false;
 const tira=(de,w,x)=>w>0&&c.drawImage(im,sx+de,sy,w,A.h,Math.round(x),-A.ay,w,A.h);
 const fim=L-26,cabo=Math.min(A.ax+44,A.ax+Math.max(0,fim));tira(0,cabo,-A.ax);
 for(let x=44;x<fim;x+=48)tira(A.ax+44,Math.min(48,fim-x),x);
 tira(A.w-cauda,cauda,fim)
}
// De onde sai o golpe, agora: acompanha o monstro se ele der um passo no meio.
const boca=(m,f,s)=>({x:m.x+s*(f.boca?.[0]||12),y:m.y-(f.boca?.[1]||22)});
const mob={
 // Cor do selo no chão, igual à do efeito que vai cair ali.
 tom:m=>QUEDA[fera(m).area]?.tom||'leaf',
 // b: o golpe em curso (arts.js). vento: segundos até sair. voo: segundos no ar; 0 no golpe de perto.
 comeca(m,b,vento,voo){
  const f=fera(m),de=worldTime,s=lado(m),fim=de+vento+voo,firme=()=>!m.dead&&!(m.stun>worldTime),vivo=()=>firme()&&m.bite===b,ate=()=>firme()&&(m.bite===b||worldTime>=fim-.03);
  // Encostado, quem solta o jato pelo próprio sprite (ou pega com a garra) não precisa do tiro: ele nasceria do outro lado do herói.
  const colado=f.boca?.[0]>30&&Math.hypot(p.x-m.x,p.y-m.y)<f.boca[0]+16;
  b.arte={f,s,colado};
  if(f.garra){// o corte passa na frente da mão e o quadro mais forte (o terceiro) cai no contato
   const q=OL.magic[f.garra].q[3]*.02;return toca(f.garra,b.d.dx*f.boca[0],-f.boca[1]+b.d.dy*18,1,{follow:m,flip:s<0,delay:Math.max(0,vento-q),se:ate})}
  if(!f.tiro&&!f.raio||colado&&!b.big)return;
  // De perto não há voo: o disparo atravessa o último décimo antes do dano.
  const t=b.melee?.12:voo,sai=de+vento-(b.melee?.12:0),grande=b.big&&QUEDA[f.area];
  if(f.carga)toca(f.carga,s*f.boca[0],-f.boca[1],.7,{follow:m,flip:s<0,ate:3,vel:Math.max(.6,.18/Math.max(.08,sai-de)),delay:Math.max(0,sai-de-.3),se:vivo});
  if(grande)return grande.toca(b.at,s,{delay:Math.max(0,fim-de-grande.pico),se:ate});
  const mira=()=>b.big?b.at:alvoDe(p),lados=f.area==='salva'&&b.big?[-1,0,1]:[0];
  for(const j of lados){
   let a=null;
   window.RPOlympFX.emit(f.tiro||'mb-raio',m.x,m.y,1,{delay:sai-de,life:t+(f.raio?.09:0),se:f.raio?ate:vivo,desenha(c,e,now){
    a??=boca(m,f,s);const k=mira(),d=unitario(a,k),z={x:k.x+d.y*j*18,y:(b.big?k.y-10:k.y)-d.x*j*18};
    if(f.raio)return feixe(c,now,e.start,boca(m,f,s),z,b.melee);
    const u=Math.min(1,(now-e.start)/t),x=a.x+(z.x-a.x)*u,y=a.y+(z.y-a.y)*u,g=gira({dx:z.x-a.x,dy:z.y-a.y}),A=OL.magic[f.tiro];
    // Nada aparece atrás da boca: o rastro não cobre quem atirou.
    c.beginPath();c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(z.y-a.y,z.x-a.x));c.rect(0,-60,900,120);c.restore();c.clip();
    window.RPOlympFX.sprite(c,f.tiro,Math.floor((now-e.start)*50)%A.n,x,y,f.esc*(b.big?1.2:1),g.angle,g.flip)}})
  }
 },
 // Hora do dano. acertou: o herói levou o golpe.
 bate(m,b,acertou){
  const f=b.arte?.f||fera(m),s=b.at&&Math.abs(p.x-m.x)<2?lado(m):Math.sign(p.x-m.x)||lado(m);
  if(b.big&&QUEDA[f.area]||f.garra)return;
  if(b.big&&f.area==='salva')return [-1,0,1].forEach(j=>{const d=unitario(m,b.at);MARCA[f.bate](b.at.x+d.y*j*18,b.at.y-10-d.x*j*18,s,{})});
  if(acertou&&!b.laser)MARCA[b.arte?.colado&&f.perto||f.bate]?.(0,-(f.y||18),s,{follow:p})
 },
 fragil(){MARCA.sombra(0,-20,1,{follow:p})},
 // Habilidades dos chefes e Ecos: a área já aparece no chão (avisoForma). Aqui só a carga, na boca ou na arma, e o que cai do céu.
 aviso(m,h){
  const f=fera(m),s=lado(m),k=h.skill.type,vivo=()=>!m.dead&&!(m.stun>worldTime)&&(m.wind===h||worldTime>=h.end-.03);
  if(f.carga)toca(f.carga,s*f.boca[0],-f.boca[1],1,{follow:m,flip:s<0,ate:3,vel:.6,delay:Math.max(0,h.dur-.3),se:vivo});
  const q=QUEDA[f.area];if(!q||!['rain','pool','bolt'].includes(k))return;
  for(const [x,y] of k==='rain'?[[0,0],[-2,2],[2,-2]]:[[0,0]])q.toca({x:h.at.x+x*32,y:h.at.y+y*32},s,{delay:Math.max(0,h.dur-q.pico)+.05*Math.abs(x),se:vivo})
 },
 // casas: até nove pontos da área, para o golpe cobrir o desenho do chão.
 estoura(m,h,casas){
  const f=fera(m),k=h.skill.type,s=Math.sign(h.at.x-m.x)||lado(m),fogo=m.cfg.kind==='fire';
  if(QUEDA[f.area]&&['rain','pool','bolt'].includes(k))return;
  if(k==='rain'){for(const [x,y] of [[0,0],[-2,2],[2,-2]])toca('luz-penas',h.at.x+x*32,h.at.y+y*32-44,1,{de:3,ate:17,delay:.05*Math.abs(x)});return}
  if(fogo&&(k==='fan'||k==='line')){const a=boca(m,{boca:f.sopro||f.boca},s);return toca('pyro-sopro',a.x,a.y,1.4,{...gira({dx:Math.max(170,Math.abs(h.at.x-a.x))*s,dy:h.at.y-8-a.y}),volta:.6,some:.16,floor:true})}
  // Investida rasante: uma rajada só, na direção do golpe.
  if(k==='line'&&m.cfg.kind==='pierce'){const u=unitario(h.o,h.at);return toca('arq-vento',h.o.x+u.x*96,h.o.y-14+u.y*96,1.6,{...gira({dx:u.x,dy:u.y}),vel:.8})}
  if(k==='slam'||k==='ring')if(m.cfg.kind==='blunt')toca('mg-impacto',h.o.x,h.o.y+6,1);
  // Folha larga cobre duas casas: metade delas basta.
  if(k==='arc')casas=casas.filter(c=>Math.hypot(c.x-h.o.x,c.y-h.o.y)>45);
  else if(casas.length>5&&['dark','blunt'].includes(m.cfg.kind))casas=casas.filter((_,i)=>i%2===0);
  casas.forEach(c=>{const x=c.x,y=c.y,o={delay:.02*Math.hypot(x-m.x,y-m.y)/32,flip:x<m.x,floor:y<p.y-4}; // o que nasce atrás do herói passa por trás dele
   if(fogo)toca('an-lava',x,y+8,1,{...o,de:2});else if(m.cfg.kind==='dark')toca('mb-tentaculo',x,y+6,1,{...o,de:2,vel:1.4});
   else if(m.cfg.kind==='poison')toca('mb-acido-bate',x,y-4,1,o);else if(m.cfg.kind==='blunt')toca('an-espinho',x,y+9,.62,{...o,vel:1.25});
   else if(k==='ring'||k==='fan')toca('aco-vento',x,y+8,.8,{...o,volta:.5,some:.2});else toca('mb-arranha',x,y-12,1,o)})
 }
};
const unitario=(a,b)=>{const x=b.x-a.x,y=b.y-a.y,n=Math.hypot(x,y)||1;return {x:x/n,y:y/n}};

// ───────────── Moradores da casa ─────────────
// Desenha direto (a cena da casa é redesenhada a cada quadro). x,y e t são os mesmos do sprite; fase é o `phase` dele. Raro e pequeno: um toque a cada poucos segundos.
function morador(c,id,x,y,t,fase=0,flip=false){
 const s=flip?-1:1,q=(nome,k,dx,dy,z=1)=>{const a=OL.magic[nome];if(k>=0&&k<a.n)window.RPOlympFX.sprite(c,nome,k,x+dx*s,y-dy,z,0,flip)};
 const quando=(cada,de=0)=>Math.floor((((t+fase-de)%cada+cada)%cada)*50);
 if(id==='w_blacksmith'){// a martelada bate no quadro 2 da animação (7 quadros a 7 por segundo): faíscas grandes uma vez a cada quatro
  q('aco-golpe',quando(4,2/7)+OL.magic['aco-golpe'].q[2],-12,18,.6)}
 else if(id==='w_enchanter')q('arc-orbe-estouro',quando(6)+OL.magic['arc-orbe-estouro'].q[8],4,24,.6);
 else if(id==='huge'||id==='w_hunt')q('mb-brilho',quando(7),16,8,.6)
}
const KIT={pyro,mage,glad,viking,dwarf,arch,cent,clerig,monk};
// O golpe no corpo do monstro, com a folha da classe.
function bate(id,m,k=1,de=null){const y=m.y-Math.min(28,alto(m)*.42),s=de&&m.x<de.x-1?-1:1;if(id==='viking'&&de?.trovao)viking.choque(m.x,y,k,s);else KIT[id]?.toque?.(m.x,y,k,s)}

// Ícones: o melhor quadro da própria habilidade.
const ICONE={'a-raio':['arc-dardo',3,1.5],'a-passo':['arc-relogio',6,.9],'a-cristal':['arc-chuva',9,.95],'a-vortice':['arc-poco',5,.95],
 'p-cometa':['pyro-bola',1,1.15,-18,0],'p-passo':['pyro-tornado',5,1],'p-sopro':['pyro-sopro',5,.72,50,0],'p-meteoro':['pyro-meteoro',5,1],
 's-lanca':['luz-castigo',4,.95],'s-prece':['luz-cura',11,1.3],'s-solo':['luz-solo',7,1.3],'s-milagre':['luz-milagre',10,1],
 'k-corte':['aco-combo',8,1.05],'k-brado':['aco-barreira',3,1.05],'k-carga':['aco-estocada',2,1.5],'k-giro':['aco-vento',3,.95],
 'v-runa':['vk-raio',5,.95],'v-impeto':['vk-impeto',5,1.1],'v-machado':['vk-choque',2,.8],'v-furia':['vk-furia',5,1.1],
 'q-lamina':['arq-lamina',5,1.5],'q-salto':['arq-vento',2,1.05],'q-leque':['arq-folhas',7,1.35],'q-chuva':['arq-crava',3,1.6],
 'd-martelo':['an-martelo',2,1.5],'d-pedra':['an-pedregulho',3,1.35],'d-forja':['an-lava',4,1.25],'d-erupcao':['an-cratera',6,.8]};
function icone(tipo){
 const f=ICONE[tipo];if(!f)return null;const el=document.createElement('canvas');el.width=el.height=64;const c=el.getContext('2d'),[nome,q,s]=f,a=OL.magic[nome],im=OL.art[nome];
 const cor={k:['#26405f','#0b1220'],v:['#2a3a66','#0c0f20'],q:['#1f4a34','#08160f'],a:['#2c1c5c','#0c0a22'],p:['#4a1a14','#160809'],d:['#4a3018','#140d08'],s:['#54431c','#17110a']}[tipo[0]],g=c.createRadialGradient(32,34,3,32,32,46);g.addColorStop(0,cor[0]);g.addColorStop(1,cor[1]);c.fillStyle=g;c.fillRect(0,0,64,64);
 const tinta=()=>{c.imageSmoothingEnabled=false;const [x,y]=a.xy[a.q[q]],o=document.createElement('canvas');o.width=a.w;o.height=a.h;const z=o.getContext('2d',{willReadFrequently:true});z.drawImage(im,x,y,a.w,a.h,0,0,a.w,a.h);
  // Centraliza pelo que está pintado.
  const d=z.getImageData(0,0,a.w,a.h).data;let x0=a.w,y0=a.h,x1=0,y1=0;for(let j=0;j<a.h;j++)for(let i=0;i<a.w;i++)if(d[(j*a.w+i)*4+3]>90){x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,j);y1=Math.max(y1,j)}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,k=Math.min(s,58/Math.max(1,Math.min(x1-x0,y1-y0)));c.drawImage(o,Math.round(32-cx*k),Math.round(32-cy*k),Math.round(a.w*k),Math.round(a.h*k));el.dispatchEvent(new Event('pronto'))};
 if(im.complete&&im.naturalWidth)queueMicrotask(tinta);else im.addEventListener('load',tinta,{once:true});return el
}
// Ícone de cada tecla: pixel art pintada de 34 px (icones-art.js, gerado por arte/habilidades.cjs), desenhada em 2× para ficar nítida.
const folhaIcones=new Image();folhaIcones.src=ICONES.src;
// A folha entra uma vez só no CSS; cada item pintado (poções) só diz a posição.
{const st=document.createElement('style');st.textContent='.kt-icon.rp-pintado{background:url('+ICONES.src+') no-repeat;image-rendering:pixelated}';document.head.append(st)}
function tecla(id,k){
 const nome=ICONES.teclas[id]?.[k]||ICONES.geral[k];if(!nome)return null;const [x,y]=ICONES.pos[nome],n=ICONES.n,el=document.createElement('canvas');el.width=el.height=n*2;el.style.imageRendering='pixelated';
 const pinta=()=>{const c=el.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(folhaIcones,x,y,n,n,0,0,n*2,n*2);el.dispatchEvent(new Event('pronto'))};
 if(folhaIcones.complete&&folhaIcones.naturalWidth)queueMicrotask(pinta);else folhaIcones.addEventListener('load',pinta,{once:true});return el
}
function limpa(){fila=[]}
return {...KIT,mob,morador,bate,toca,gira,rumo,arma,saida,depois,passo,limpa,icone,tecla}
})();
