// Qual efeito é de qual habilidade, golpe e monstro. Só desenha: dano, alcance e recarga ficam em arts.js, magos-fx.js, clerig-fx.js, viking-fx.js e game.js.
// Os desenhos vêm da biblioteca pixelfx (arte/pixelfx, MIT) pela lista arte/efeitos-lista.mjs; os que ela não tinha são nossos, no mesmo estilo (pixelfx/src/fx/rupterya).
window.RPArte=(()=>{
'use strict';
const {emit,gira:giraXY}=window.RPOlympFX,Folhas=window.RPFolhas;
const lado=o=>o.flip?-1:1,rumo=o=>o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:lado(o),dy:0},alto=m=>m===p||!m.cfg?40:m.cfg.bar||44;
// Regra da casa: todo efeito nasce virado para o lado do ataque. `s` é 1 para a direita e -1 para a esquerda.
const paraLado=(d,o)=>d.dx||lado(o);
// Aponta o efeito para a direção sem virar o desenho de cabeça para baixo.
const gira=d=>giraXY(d.dx,d.dy);
// bate: segundos até o impacto do efeito cair (o efeito sabe em que instante ele bate); volta: segundos em laço; de/ate: trecho, em segundos; vel acelera.
function toca(nome,x,y,{bate,volta=0,vel=1,delay=0,de=0,ate,...o}={}){
 const a=EFEITOS[nome.split('%')[0]];
 if(bate!==undefined){delay+=bate-(a.p||0)/vel;if(delay<0){de+=-delay*vel;delay=0}}
 emit(nome,x,y,{delay,vel,volta,fase:Math.round(de*50),life:volta||Math.max(.04,((ate??a.dur)-de)/vel),...o})
}
const preso=(nome,o,seg,x={})=>toca(nome,0,0,{follow:o,volta:seg,some:.18,surge:.12,alt:alto(o),...x});
// Ponta da arma de cada classe no quadro do disparo, medida nas folhas de ataque (virado para a direita, a partir do pé):
// a bola do cajado do Mago, a mão em chamas do Pyromancer e a cruz do cetro da Clériga. As magias saem daqui.
// Em pixels da folha; a escala do herói (RP_ESCALA) leva para o tamanho do jogo.
const ARMA=Object.fromEntries(Object.entries({mage:[29.7,-13.5],pyro:[26.4,-23.1],clerig:[27.5,-19.5],skel:[39,-36]}).map(([id,[x,y]])=>[id,[Math.round(x*RP_ESCALA[id]),Math.round(y*RP_ESCALA[id])]]));
// O Arcanista com a aparência de esqueleto segura o cajado mais alto.
// Quem não tem ponto medido (guerreiros e Arqueiro) usa a altura da mão.
const MAO=[12,-21],daArma=o=>ARMA[o.id==='mage'&&(o===p?costumes.mage:o.appearance)==='skel'?'skel':o.id]||MAO;
function arma(o,alvo){const [x,y]=daArma(o),s=alvo&&Math.abs(alvo.x-o.x)>2?Math.sign(alvo.x-o.x):lado(o);return {x:o.x+s*x,y:o.y+y}}
// Tiro que nasce na arma: só desenha à frente da ponta, para o rastro não passar por cima de quem lança.
const saida=(a,b)=>({corte:[a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x)],...giraXY(b.x-a.x,b.y-a.y)});
const voa=(nome,a,b,t,o={})=>emit(nome,a.x,a.y,{to:b,duration:t,life:t,...saida(a,b),...o});
const depois=(t,fn)=>{const de=worldTime;fila.push({at:de+t,fn})};
let fila=[];
function passo(){mob.vigia();if(!fila.length)return;const ja=fila.filter(f=>worldTime>=f.at);fila=fila.filter(f=>worldTime<f.at&&f.at-worldTime<9);for(const f of ja)f.fn()}
// A carga na arma acompanha quem conjura: `forte` acende o orbe inteiro, o ataque básico só um lampejo.
// Quem segura a arma longe da mão da frente: o lampejo acende na lâmina, no machado ou no punho, medido no herói parado.
const LAMINA={dwarf:[-14,-27],glad:[-14,-9],viking:[-19,-18],monk:[16,-31],arch:[15,-21]};
const carga=(tom,o,forte)=>{const [x,y]=LAMINA[o.id]||daArma(o),s=lado(o);forte?toca('ca-'+tom,s*x,y,{follow:o,flip:s<0}):toca('bt-'+tom,s*x,y,{follow:o,flip:s<0,ate:.2})};

// ───────────── Pyromancer ─────────────
const pyro={
 mao(o,forte){carga('fogo',o,forte)},
 toque(x,y,k,s=1){toca('bt-fogo',x,y,{flip:s<0})},
 estouro(x,y,s=1,delay=0){toca('pyro-estouro',x,y,{delay,flip:s<0})},
 arde(m,seg,espera=0){preso('pyro-arde',m,seg,{delay:espera})},
 // O furacão do E acompanha `z`, o ponto do chão que persegue o alvo (magos-fx.js). Fica atrás dos corpos: o monstro, o nome e a vida dele continuam à vista.
 furacao(z,espera,seg,s=1){toca('pyro-furacao',0,4,{follow:z,delay:espera,volta:seg,some:.4,surge:.25,flip:s<0,piso:true})},
 chao(x,y,espera,seg,fase=0){toca('pyro-chao',x,y+12,{delay:espera,volta:seg,some:.35,surge:.2,de:fase*.02%EFEITOS['pyro-chao'].dur,piso:true})},
 sopro(o,d,espera=0){const a=arma(o,{x:o.x+d.dx*32});toca('pyro-sopro',a.x,a.y,{...gira(d),delay:espera,volta:.82,some:.18,surge:.12})},
 // O meteoro grande cai no alvo; os outros, menores, em volta. Batem .42 s depois de chamados.
 queda:.42,meteoro(x,y,espera,s,grande){toca(grande?'pyro-meteoro':'pyro-meteorito',x,y+6,{bate:espera+.42,flip:s<0})}
};

// ───────────── Arcanista ─────────────
const mage={
 mao(o,forte){carga('arcano',o,forte)},
 toque(x,y,k,s=1,delay=0){toca('bt-arcano',x,y,{delay,flip:s<0})},
 flor(x,y,s=1,delay=0){toca('arc-flor',x,y,{delay,flip:s<0})},
 // O dardo arcano do Q, do cajado ao alvo, e os saltos para os vizinhos.
 dardo(a,b,t,delay=0){voa('arc-dardo',a,b,t,{delay})},
 salto(a,b,t){voa('tr-arcano',a,b,t)},
 // Chuva arcana do R: as estrelas caem na área e a onda no chão mostra até onde vai.
 chuva(x,y,s=1,delay=0){toca('arc-chuva',x,y+8,{bate:delay+.2,flip:s<0});toca('arc-onda',x,y+4,{bate:delay+.2})},
 // Parada no tempo (E): o relógio se forma, para (é a hora do atordoamento) e quebra. A onda corre pelo chão até 4 SQMs.
 QUEBRA:.66,relogio(x,y,s=1,delay=0){toca('arc-relogio',x,y-34,{bate:delay+.66,flip:s<0});toca('arc-tempo',x,y+4,{bate:delay+.66})},
 prende(m,seg){preso('arc-prende',m,seg)},
 // Poço de gravidade do F: gira enquanto puxa e estoura no fim.
 vortice(x,y,seg,s=1){toca('arc-poco',x,y+10,{volta:seg,some:.12,surge:.3,flip:s<0});toca('arc-fim',x,y-34,{delay:seg-.06,flip:s<0})}
};

// ───────────── Knight ─────────────
const PEITO=20;
const glad={
 toque(x,y,k=1,s=1){toca('bt-ouro',x,y,{flip:s<0})},
 q(o,d){toca('aco-corte',o.x,o.y-PEITO,{...gira(d),bate:.16})},
 e(o){toca('aco-brado',o.x,o.y,{flip:o.flip});preso('aco-redoma',o,3,{delay:.3})},
 r(de,o,d){const g=gira(d),v={flip:paraLado(d,o)<0};toca('po',de.x,de.y+3,v);toca('aco-estocada',de.x,de.y-PEITO,g);toca('aco-escudo',o.x,o.y,{...v,delay:.14});toca('aco-golpe',o.x+d.dx*26,o.y-PEITO+d.dy*22,{...v,delay:.18})},
 f(o,j){const s=(j%2?-1:1)*lado(o);toca('aco-giro',0,0,{follow:o,flip:s<0});if(!j)toca('po',o.x,o.y+3)}
};

// ───────────── Centurião ─────────────
const cent={toque:glad.toque,e:glad.e,
 q(o,d){const v={flip:paraLado(d,o)<0};toca('aco-escudo',0,0,{...v,follow:o,delay:.06});toca('aco-golpe',o.x+d.dx*28,o.y-PEITO+d.dy*24,{...v,delay:.18})},
 r(o){toca('aco-escudo',0,0,{follow:o,flip:o.flip});preso('aco-redoma',o,5,{delay:.12})},
 // A legião: três fileiras de lanças saem juntas, da frente dele até o fim da faixa.
 f(casas,d){const c=casas[0];if(!c)return;const n=Math.hypot(d.dx,d.dy)||1;for(const j of [0,-1,1])toca('aco-lancas',c.x-d.dx*32-d.dy/n*j*22,c.y-d.dy*32-PEITO+d.dx/n*j*22,{...gira(d),bate:.33+Math.abs(j)*.05})}
};

// ───────────── Viking ─────────────
const viking={
 toque(x,y,k=1,s=1){toca('bt-fogo',x,y,{flip:s<0})},
 choque(x,y,k=1,s=1){toca('vk-choque',x,y,{flip:s<0})},
 q(o){toca('vk-raio',o.x,o.y+4,{flip:o.flip});preso('vk-faisca',o,1.5,{delay:.36})},
 e(o,seg){toca('vk-trovao',o.x,o.y+4,{});preso('vk-impeto',o,seg,{some:.4})},
 pega(o){toca('bt-raio',o.x+lado(o)*8,o.y-PEITO,{flip:o.flip})},
 sangra(m,seg){if(!(m.sangraAte>worldTime+.2)){m.sangraAte=worldTime+seg;preso('vk-sangra',m,seg)}},
 f(o){toca('vk-golpe',o.x,o.y-22,{flip:o.flip});toca('po',o.x,o.y+3)},
 // Enquanto a fúria dura o corpo ferve. Chamado a cada passo do jogo: só acende de novo quando a anterior acaba.
 furia(o){if(!(o.furiaVista>worldTime)){o.furiaVista=worldTime+2.4;preso('vk-furia',o,2.4,{some:0,surge:0})}}
};

// Passiva dos itens (passivas.js): um lampejo quando ela acende; na de chefe, do efeito dele.
const PASSIVA={gryphon:m=>toca('gr-plumas',m.x,m.y-20,{flip:m.flip}),rider:m=>toca('cv-alma',m.x,m.y-6,{}),minotaur:m=>toca('mi-racha',m.x,m.y+6,{piso:true,flip:m.flip}),medusa:m=>toca('me-pedra',0,0,{follow:m,ate:.9}),
 dragon:o=>carga('fogo',o,false),demon:o=>toca('bt-sombra',o.x,o.y-20,{flip:o.flip}),rex:m=>toca('mb-mordida-p',m.x,m.y-12,{flip:m.flip}),
 // Dos conjuntos: nas que nascem de habilidade o lampejo sai da arma, nas outras aparece no monstro, sempre na cor da classe.
 cent:o=>carga('ouro',o,false),sam:o=>carga('fogo',o,false),glad:o=>carga('ouro',o,false),dwarf:o=>carga('fogo',o,false),mage:o=>carga('arcano',o,false),clerig:o=>carga('luz',o,false),kharveth:o=>carga('fogo',o,false),
 viking:m=>toca('bt-sangue',m.x,m.y-20,{}),monk:m=>toca('bt-raio',m.x,m.y-20,{}),arch:m=>toca('bt-folha',m.x,m.y-20,{}),pyro:m=>toca('bt-fogo',m.x,m.y-20,{}),vorgath:m=>toca('bt-sombra',m.x,m.y-20,{}),morvane:m=>toca('bt-gelo',m.x,m.y-20,{}),
 // Do conjunto completo: aparecem no herói quando o efeito age (escudo, cura, pele). Fonte, custo menor, esquiva e cura maior não têm desenho próprio.
 'set-fenda-glad-85':o=>PASSIVA['set-campeao-de-eldravya'](o),
 'set-fenda-cent-85':o=>PASSIVA['set-campeao-de-eldravya'](o),
 'set-fenda-viking-85':o=>PASSIVA['set-trovao-de-skaldheim'](o),
 'set-fenda-sam-85':o=>PASSIVA['set-forja-viva-de-thrundar'](o),
 'set-fenda-dwarf-85':o=>PASSIVA['set-forja-viva-de-thrundar'](o),
 'set-fenda-mage-85':o=>PASSIVA['set-arquimago-de-arka'](o),
 'set-fenda-pyro-85':o=>PASSIVA['set-senhor-das-cinzas'](o),
 'set-fenda-clerig-85':o=>PASSIVA['set-anjo-hazael'](o),
 'set-fenda-monk-85':o=>PASSIVA['set-dragao-de-ryukuzan'](o),
 'set-fenda-glad-100':o=>PASSIVA['set-campeao-de-eldravya'](o),
 'set-fenda-cent-100':o=>PASSIVA['set-campeao-de-eldravya'](o),
 'set-fenda-viking-100':o=>PASSIVA['set-trovao-de-skaldheim'](o),
 'set-fenda-sam-100':o=>PASSIVA['set-forja-viva-de-thrundar'](o),
 'set-fenda-dwarf-100':o=>PASSIVA['set-forja-viva-de-thrundar'](o),
 'set-fenda-mage-100':o=>PASSIVA['set-arquimago-de-arka'](o),
 'set-fenda-pyro-100':o=>PASSIVA['set-senhor-das-cinzas'](o),
 'set-fenda-clerig-100':o=>PASSIVA['set-anjo-hazael'](o),
 'set-fenda-monk-100':o=>PASSIVA['set-dragao-de-ryukuzan'](o),
 'set-campeao-de-eldravya':o=>preso('aco-redoma',o,1.6),'set-trovao-de-skaldheim':o=>preso('luz-redoma%azulada',o,1.2),'set-mestre-ferreiro-de-thrundar':o=>toca('aco-escudo',0,0,{follow:o,flip:o.flip}),
 'set-arquimago-de-arka':o=>preso('luz-redoma%sombra',o,1.2),'set-anjo-hazael':o=>preso('luz-redoma',o,1.2),'set-senhor-das-cinzas':o=>toca('pyro-estouro',0,-18,{follow:o}),
 'set-jarl-de-skaldheim':o=>toca('pocao-vida',0,0,{follow:o}),'set-dragao-de-ryukuzan':o=>toca('pocao-vida',0,0,{follow:o}),'set-forja-viva-de-thrundar':o=>toca('pocao-vida',0,0,{follow:o}),'set-luar-de-sylvaren':o=>toca('pocao-vida',0,0,{follow:o})};
// Runa do Caderno (runas.js): o estouro no pé do monstro, na cor do dano dela.
const runa=(k,m)=>{const n='ru-'+k;if(!m||!EFEITOS[n])return;try{toca(n,m.x,m.y+4,{flip:m.x<p.x})}catch(e){if(typeof RPRelato!=='undefined')RPRelato.erro(e,'runa '+k)}};
// Desenho que falha não pode levar junto o golpe nem a habilidade: vira relato e o jogo segue.
const passiva=(k,o)=>{if(!o||typeof PASSIVA[k]!=='function')return;try{PASSIVA[k](o)}catch(e){if(typeof RPRelato!=='undefined')RPRelato.erro(e,'passiva '+k)}};
// ───────────── Anão ─────────────
const dwarf={
 toque(x,y,k=1,s=1){toca('bt-fogo',x,y,{flip:s<0})},
 q(o,d){toca('an-martelo',o.x+(d.dx?0:0),o.y+3+d.dy*20,{flip:paraLado(d,o)<0,bate:.17})},
 e(o,alvo){// a pedra sai de cima da cabeça, faz um arco e racha o chão onde cai
  const de={x:o.x+lado(o)*6,y:o.y-46},q=Math.hypot(alvo.x-de.x,alvo.y-de.y),t=.16+q*.0021,A=EFEITOS['an-pedra'],flip=alvo.x<de.x;
  emit('an-pedra',de.x,de.y,{life:t,delay:.14,desenha(c,e,now){const u=(now-e.start)/t,x=de.x+(alvo.x-de.x)*u,h=18+q*.12,y=de.y+(alvo.y-6-de.y)*u-Math.sin(u*Math.PI)*h,vy=(alvo.y-6-de.y)-Math.cos(u*Math.PI)*Math.PI*h;window.RPOlympFX.sprite(c,'an-pedra',Math.floor((now-e.start)*50)%A.n,x,y,giraXY(alvo.x-de.x,vy))}});
  toca('an-pedregulho',alvo.x,alvo.y+4,{delay:.14+t,flip});return .14+t
 },
 r(o,seg,casas){toca('an-forja',o.x,o.y+4,{});casas.forEach((c,i)=>toca('an-lava',c.x,c.y+8,{delay:.05+i*.05,flip:c.x<o.x,piso:c.y<o.y-4}))},
 // Cada casa espirra para longe do Anão. O que nasce atrás dele passa por trás.
 onda(o,c,n,i){toca(n>1&&(i+n)%3===0?'an-espinho':'an-lava',c.x,c.y+8,{bate:.2,flip:c.x<o.x,piso:c.y<o.y-4})},
 f(o){toca('an-cratera',o.x,o.y+6,{bate:.06,piso:true,flip:o.flip})}
};

// ───────────── Arqueiro ─────────────
// As flechas do arqueiro (sprites-arch.js → archArco, medidas em arte/arqueiro/pacote.py): a comum e a solar (F).
const flechaArco=new Image();flechaArco.src=archArco.flecha.src;flechaArco.decode?.().catch(()=>{});
const flechaSolar=new Image();flechaSolar.src=archArco.solar.src;flechaSolar.decode?.().catch(()=>{});
const arch={
 toque(x,y,k=1,s=1){toca('bt-folha',x,y,{flip:s<0})},
 // Ponta da flecha encaixada no arco, no último quadro de corda cheia da pose. A flecha do jogo nasce aqui.
 boca(o,pose='attack'){const b=archArco[pose],z=RAW.arch.scale;return {x:o.x+lado(o)*b.x*z,y:o.y+b.y*z}},
 // Quanto da pose passa até a corda soltar.
 solta:(dur,pose='attack')=>dur*archArco[pose].solta,
 // A mesma flecha que estava no arco, com a ponta em (0,0) virada para +x e no tamanho do elfo.
 pinta(c,solar=false){const im=solar?flechaSolar:flechaArco;if(!im.naturalWidth)return;const f=solar?archArco.solar:archArco.flecha,z=RAW.arch.scale;c.imageSmoothingEnabled=false;c.drawImage(im,-f.x*z,-f.y*z,f.w*z,f.h*z)},
 flecha(a,b,t,delay=0,some=0,solar=false){
  const ang=Math.atan2(b.y-a.y,b.x-a.x);
  emit('arq-flecha',a.x,a.y,{duration:t,life:t,delay,desenha(c,e,now){
   const k=Math.min(1,(now-e.start)/t);if(some&&k>1-some)c.globalAlpha*=(1-k)/some;
   c.translate(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k);c.rotate(ang);arch.pinta(c,solar)}})
 },
 // Q e R: o tiro corre da boca do arco (a) até b e nada dele aparece atrás do arco.
 tiro(a,b,t,forte,delay=0){voa(forte?'arq-flechao':'arq-flecha',a,b,t,{delay});if(forte)toca('arq-corte',b.x,b.y,{delay:delay+t,flip:b.x<a.x})},
 // F: três flechas solares saem do arco (pose Special do pacote). A chuva cai depois.
 sobe(o){const b=arch.boca(o,'alto'),s=lado(o),a0=archArco.alto.ang*Math.PI/180;[-.09,0,.1].forEach((d,i)=>{const a=a0+d;arch.flecha(b,{x:b.x+Math.cos(a)*s*190,y:b.y+Math.sin(a)*190},.24,i*.035,.35,true)})},
 // As flechas vêm do lado do arqueiro.
 chuva(x,y,delay,s=1){emit('arq-flecha',x-46*s,y-116,{to:{x,y:y-4},duration:.26,life:.26,delay,...giraXY(46*s,112)});toca('arq-crava',x,y,{delay:delay+.26,flip:s<0})},
 salva(x,y,delay,s=1){toca('arq-chuva',x,y+4,{bate:delay,flip:s<0})},
 marca(m,seg){preso('arq-marca',m,seg)},
 // R: o vento de folhas gira em volta do elfo (b é a boca do arco).
 folhas(b,d){const q=archArco.attack,z=RAW.arch.scale,s=d.dx<0?-1:1;toca('arq-folhas',b.x-s*q.x*z,b.y-q.y*z,{flip:s<0,volta:1,some:.3})}
};

// ───────────── Clériga ─────────────
const clerig={
 toque(x,y,k=1,s=1){toca('bt-luz',x,y,{flip:s<0})},
 impacto(x,y,forte,s){if(forte)toca('luz-castigo',x,y+24,{flip:s<0});else toca('bt-luz',x,y,{flip:s<0})},
 lanca(a,b,t,forte,espera){voa('luz-orbe',a,b,t,{delay:espera});depois(espera+t,()=>clerig.impacto(b.x,b.y,forte,b.x<a.x?-1:1))},
 // Prece e Milagre: a luz sai do cetro erguido e vai até o aliado escolhido.
 envia(a,b,t,espera){toca('bt-luz',a.x,a.y,{delay:Math.max(0,espera-.08),ate:.2});voa('luz-orbe',a,b,t,{delay:espera})},
 cura(o,segue,espera=0){toca('luz-cura',segue?0:o.x,segue?0:o.y,{bate:espera,...(segue?{follow:segue}:{})})},
 solo(o,espera,seg){toca('luz-onda',o.x,o.y+4,{bate:espera});toca('luz-solo',o.x,o.y+4,{delay:espera,volta:seg,some:.5,surge:.3,piso:true})},
 milagre(o,espera){toca('luz-milagre',0,0,{follow:o,bate:espera});toca('luz-onda',o.x,o.y+4,{bate:espera})},
 redoma(o,seg,espera=0){preso('luz-redoma',o,seg,{delay:espera})}
};

// ───────────── Monge ─────────────
const monk={
 toque(x,y,k=1,s=1){toca('mg-soco',x,y,{flip:s<0,ate:.5})},
 q(o,d){toca('mg-estocada',o.x+d.dx*6,o.y-PEITO+d.dy*6,{...gira(d),bate:.33})},
 f(o,d,j){const n=(j%3-1)*8;toca('mg-fura',o.x+d.dx*4-d.dy*n,o.y-PEITO+d.dy*4+d.dx*n,gira(d))},
 // Cajado Celeste (R). `acende` é o instante do R; `chi` roda a cada quadro desenhado (game.js) enquanto o cajado está azul e solta as línguas de chi
 // da haste, no lugar em que ela está naquele quadro (CAJADO). Nada nasce no corpo.
 acende(o){const s=lado(o);toca('mg-acende',s*-6,-32,{follow:o,flip:s<0})},
 chi(o,k,f,escala,flip,alto,dono){
  const h=CAJADO[k]?.[f],q=chis.get(dono)||{t:0,n:0};if(!h||worldTime<q.t&&q.t-worldTime<1)return;
  q.n++;q.t=worldTime+(leve()?.17:.085);chis.set(dono,q);
  // Mais línguas nas duas metades de fora, que o corpo não cobre: a cada três, uma na ponta.
  const u=q.n%3===0?(q.n%2?.02:.98):Math.random()<.5?Math.random()*.36:.64+Math.random()*.36,e=escala*(flip?-1:1),x=o.x+(h[0]+(h[2]-h[0])*u)*e,y=o.y-alto+(h[1]+(h[3]-h[1])*u)*escala;
  toca(CHI[q.n%3],x,y,{flip:q.n%2>0});
  if(q.n%6===0)for(const i of [0,2])toca('mg-ponta',o.x+h[i]*e,o.y-alto+h[i+1]*escala,{ate:.32,some:.12,surge:.06})
 }
};
// Pontas do cajado em cada quadro do Monge. Gerado por arte/monge/cajado.py.
const CAJADO={"idle":[[-32,-16,23,-34],[-32,-15,23,-33],[-32,-14,22,-33],[-32,-14,22,-33],[-32,-14,22,-33],[-32,-12,22,-33],[-31,-11,22,-34],[-31,-12,21,-35],[-31,-12,20,-38],[-31,-12,20,-38],[-31,-12,20,-38],[-31,-14,21,-37],[-31,-16,23,-35],[-31,-16,23,-35]],"walk":[[-33,-10,22,-29],[-32,-11,23,-30],[-32,-12,23,-31],[-32,-11,23,-30],[-32,-10,23,-29],[-33,-11,22,-30],[-33,-12,22,-31],[-33,-11,22,-30]],"attack":[[-34,-7,21,-25],[-35,-7,20,-25],0,0,[-24,-36,52,-18],[-24,-36,32,-22],[-25,-35,31,-23]],"attack2":[0,0,0,0,[-33,-47,21,-26],[-38,-40,21,-32]],"queda":[[-37,-42,19,-31],[-20,-61,20,-21],[-12,-19,21,-6],[-11,-19,39,-2],[-11,-18,49,1],[-11,-18,49,1],[-11,-18,49,1]],"sopro":[[-34,-7,21,-25],[-35,-7,20,-24],[-32,-7,21,-24],[-32,-7,21,-24],[-32,-7,21,-24],[-23,-12,13,-17],[12,-18,50,-18],[0,-19,9,-20],[-6,-19,11,-18],[-4,-18,53,-16],[-5,-18,54,-16],[-8,-18,52,-15],[-10,-17,50,-14],[-19,-15,19,-9],[-34,-7,21,-25]],"dash":[[-32,-9,23,-27],[-32,-9,23,-27],[-34,-10,21,-28],[-35,-10,20,-28]],"pulo":[[-33,-11,22,-29],[-33,-11,22,-29],[-33,-11,22,-29],[-34,-14,21,-32],[-36,-15,19,-33],[-36,-15,19,-33],[-36,-15,19,-33]],"guarda":[[-1,7,19,-48],[-6,7,14,-48],[-5,7,15,-48],[-4,7,16,-48],[-3,7,17,-48],[-1,7,19,-48]],"hurt":[0,[-39,-16,16,-34],[-40,-16,15,-34],[-39,-16,16,-34],[-34,-20,23,-31],[-32,-16,23,-34]]};
const CHI=['mg-chi1','mg-chi2','mg-chi3'],chis=new Map(),leve=()=>window.rpGraficosAtual?.()==='leve';

// ───────────── Samurai ─────────────
// Chamado por game.js (Q, E e R) e arts.js (F).
const sam={
 toque(x,y,k=1,s=1){toca('bt-gelo',x,y,{flip:s<0})},
 basico(o,d){toca('sam-corte',d.dx*16,-PEITO-4+d.dy*14,{...gira(d),follow:o,ate:.42})},
 q(o,d){toca('sam-duplo',o.x,o.y-PEITO,{...gira(d),bate:.1})},
 e(o,d,seg=.45){preso('sam-vulto',o,seg,{flip:paraLado(d,o)<0});toca('po',o.x,o.y+3,{flip:d.dx<0})},
 // R: o corte pesado bate e a lâmina corre o chão; cada casa racha quando ela passa (`passo` segundos por casa).
 r(o,d,casas,passo){toca('sam-pesado',o.x,o.y,{flip:paraLado(d,o)<0,bate:.24});const u=casas[casas.length-1];if(!u)return;const a={x:o.x+d.dx*14,y:o.y-12+d.dy*10};voa('sam-lamina',a,{x:u.x,y:u.y-12},Math.max(.12,passo*casas.length),{delay:.24});
  casas.forEach((c,i)=>toca('sam-lasca',c.x,c.y+6,{bate:.24+i*passo,flip:d.dx<0,piso:c.y<o.y-4}))},
 // F: cinco cortes cruzados no alvo e a meia-lua no fim.
 corte(at,ang,delay){toca('sam-corte',at.x,at.y-PEITO,{...giraXY(Math.cos(ang),Math.sin(ang)),delay})},
 lua(at,s,delay){toca('sam-foice',at.x,at.y-PEITO+4,{flip:s<0,delay})}
};

// ───────────── Marcas de todos ─────────────
const alerta=(m,delay=0)=>toca('alerta',0,40-alto(m),{follow:m,delay});
// No T-Rex as estrelas giram em cima da cabeça, que fica alta e à frente do corpo.
const atordoado=(m,seg)=>m.cfg?.arena?toca('atordoado',m.flip?-40:40,56-m.cfg.bar,{follow:m,volta:seg,some:.18,surge:.12}):preso('atordoado',m,seg,{alt:0,y:0});
const selo=(o,seg,tom='gold',se)=>toca('selo-'+tom,o.x,o.y+4,{volta:seg,some:.15,surge:.15,piso:true,se});
const chegada=(x,y)=>toca('chegada',x,y+3);
const pocao=(o,tipo)=>toca('pocao-'+tipo,0,0,{follow:o});
const nivel=o=>toca('nivel',0,0,{follow:o});
const raro=(o,rank)=>toca('raro-'+rank,0,0,{follow:o,volta:2.4,some:.5,surge:.2});

// @include efeitos-feras.js

// ───────────── Moradores da casa ─────────────
// Desenha direto (a cena da casa é redesenhada a cada quadro). x,y e t são os mesmos do sprite; fase é o `phase` dele. Raro e pequeno: um toque a cada poucos segundos.
function morador(c,id,x,y,t,fase=0,flip=false){
 const s=flip?-1:1,q=(nome,k,dx,dy)=>{const a=EFEITOS[nome];if(k>=0&&k<a.n)window.RPOlympFX.sprite(c,nome,k,x+dx*s,y-dy,{flip})};
 const quando=(cada,de=0)=>Math.floor((((t+fase-de)%cada+cada)%cada)*50);
 if(id==='w_blacksmith')q('bt-fogo',quando(4,2/7),-12,18);// a martelada bate no quadro 2 da animação (7 quadros a 7 por segundo): faíscas uma vez a cada quatro
 else if(id==='w_enchanter')q('brilho-arcano',quando(6),4,24);
 else if(id==='huge'||id==='w_hunt')q('brilho',quando(7),16,8)
}
// Efeitos negativos no herói (males.js). Veneno e sangue são chamados a cada passo enquanto duram: um laço só acende quando o anterior acaba, e curar apaga na hora certa.
const laco=(k,nome)=>o=>{if(!(o[k]>worldTime)){const d=EFEITOS[nome].dur;o[k]=worldTime+d;preso(nome,o,d,{some:0,surge:0})}};
const males={veneno:laco('venenoVisto','male-veneno'),sangue:laco('sangueVisto','vk-sangra'),armadura(o){toca('male-armadura',0,0,{follow:o})},sono:o=>dormindo(o)};
// @include anao-forja.js
const KIT={pyro,mage,glad,viking,dwarf,arch,cent,clerig,monk,sam};
// O golpe no corpo do monstro, com o efeito da classe.
function bate(id,m,k=1,de=null){const y=m.y-Math.min(28,alto(m)*.42),s=de&&m.x<de.x-1?-1:1;if(id==='viking'&&de?.trovao)viking.choque(m.x,y,k,s);else if(id==='viking'&&de?.furia)toca('bt-sangue',m.x,y,{flip:s<0});else KIT[id]?.toque?.(m.x,y,k,s)}
// O que cada classe usa, para as folhas ficarem prontas antes da luta. O resto da tela (monstros do lugar) entra depois.
const USA={pyro:['pyro','ca-fogo','bt-fogo'],mage:['arc','ca-arcano','bt-arcano','tr-arcano'],glad:['aco','po','bt-ouro'],cent:['aco','po','bt-ouro'],viking:['vk','po','bt-fogo','bt-raio','bt-sangue'],dwarf:['an','bt-fogo'],arch:['arq','bt-folha'],clerig:['luz','bt-luz'],monk:['mg','po','bt-raio'],sam:['sam','po','bt-gelo']};
const NOMES=Object.keys(EFEITOS),abre=l=>NOMES.filter(n=>l.some(q=>n===q||n.startsWith(q+'-')));
function prepara(){
 if(typeof p==='undefined'||!p)return;
 const perto=new Set();for(const m of monsters)if(!m.passive&&m.cfg&&typeof mesmoTrecho==='function'&&m.cfg.zone===Frontier.huntAt?.(p)?.id)for(const n of mob.usa(m))perto.add(n);
 // Também as classes de quem está perto: sem isso a primeira magia do aliado saía cortada, com a folha ainda sendo montada.
 RPCoresCombate.prepara(p.id);for(const id of window.RPWorld?.classesPerto?.()||[])RPCoresCombate.prepara(id);
 if(p.id==='dwarf'||window.RPWorld?.classesPerto?.()?.includes('dwarf'))dwarf.prepara();
 Folhas.pede([...abre(USA[p.id]||[]),...(window.RPWorld?.classesPerto?.()||[]).flatMap(c=>abre(USA[c]||[])),...perto,...abre(['alerta','atordoado','chegada','pocao','nivel']),...(window.RPRunas?.usa()||[]).map(k=>'ru-'+k).filter(n=>EFEITOS[n])])
}
// Chegou outro jogador: os efeitos da classe dele ficam prontos antes da primeira magia, senão o começo dela não aparecia aqui.
const chegaAliado=id=>{RPCoresCombate.prepara(id);if(id==='dwarf')dwarf.prepara();return Folhas.pede(abre(USA[id]||[]))};
// Ícone de cada tecla: pixel art pintada de 34 px (icones-art.js, gerado por arte/habilidades.cjs), desenhada em 2× para ficar nítida.
const folhaIcones=new Image();folhaIcones.src=ICONES.src;
// A folha entra uma vez só no CSS; cada item pintado (poções) só diz a posição.
{const st=document.createElement('style');st.textContent='.kt-icon.rp-pintado{background:url('+ICONES.src+') no-repeat;image-rendering:pixelated}';document.head.append(st)}
const tecla=(id,k)=>desenhoDe(ICONES.teclas[id]?.[k]||ICONES.geral[k]);
function desenhoDe(nome){
 if(!nome)return null;const [x,y]=ICONES.pos[nome],n=ICONES.n,el=document.createElement('canvas');el.width=el.height=n*2;el.style.imageRendering='pixelated';
 const pinta=()=>{const c=el.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(folhaIcones,x,y,n,n,0,0,n*2,n*2);el.dispatchEvent(new Event('pronto'))};
 if(folhaIcones.complete&&folhaIcones.naturalWidth)queueMicrotask(pinta);else folhaIcones.addEventListener('load',pinta,{once:true});return el
}
function limpa(){fila=[]}
return {...KIT,nevoa,respingo,passiva,runa,males,mob,morador,bate,toca,preso,gira,rumo,arma,saida,depois,passo,limpa,tecla,desenhoDe,prepara,chegaAliado,alerta,atordoado,selo,chegada,pocao,nivel,raro}
})();
