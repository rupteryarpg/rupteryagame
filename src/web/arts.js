// Timed combat on the existing SQM grid. No network rewards or account mutations here.
window.RPCombat=(()=>{
'use strict';
const S=(name,cost,cd,text,bonus,icon)=>({name,cost,cd,text,bonus,icon});
const taunt=S('Grito de desafio',18,12,'Provoca os monstros visíveis em até 5 SQMs. Eles interrompem o ataque e avançam até você.','Provocação por 5 s · −66% de dano recebido por 3 s','cry');
const book={
 glad:{
 q:S('Corte em arco',12,3.8,'Golpeia as três casas à sua frente com a espada.','195% de dano físico · 1 SQM','cut'),
 e:taunt,
 r:S('Carga de escudo',22,8,'Avança até 3 casas na direção do alvo e atinge os inimigos à frente.','145% de dano · atordoa por 1,2 s','shield'),
 f:S('Redemoinho de aço',45,22,'Executa três giros ao redor do Guerreiro. Cada giro acompanha sua posição.','3 × 115% de dano · raio de 2 SQMs','spin')},
 cent:{
 q:S('Golpe de escudo',14,4,'Atinge as três casas à frente e interrompe o ataque dos alvos.','165% de dano · atordoa por 1,3 s','shield'),
 e:taunt,
 r:S('Muralha',20,11,'Ergue o escudo contra ataques físicos e mágicos.','−66% de dano recebido por 5 s','wall'),
 f:S('Marcha da legião',45,24,'Lança uma formação de lanças em uma faixa de até 4 casas à frente.','320% de dano · proteção de 66% por 3 s','line')},
 arch:{
 q:S('Flecha caçadora',13,4,'Atira no alvo. Se a flecha matar, ela salta para o inimigo mais próximo e segue assim, até cinco saltos.','195% de dano · salta até 4 SQMs','arrow'),
 e:S('Marca do caçador',16,12,'Atira no alvo e marca o inimigo mais próximo dele. Enquanto a marca durar, cada ataque básico também dispara uma flecha no marcado.','110% de dano no alvo · flecha extra de 60% no marcado · dura 8 s','dash'),
 r:S('Tiro em arco',24,9,'Dispara cinco flechas em arco e atinge todos os inimigos à frente. Cada um é atingido apenas uma vez.','175% de dano · até 6 SQMs','fan'),
 f:S('Chuva de flechas',45,23,'Marca o chão sob o alvo e lança três salvas em um raio de 2 casas.','3 × 120% de dano · alcance de 7 SQMs','rain')},
 dwarf:{
 q:S('Martelo da forja',14,4,'Desce o machado com peso de martelo sobre as três casas à frente.','190% de dano físico · atordoa por 1,1 s','d-martelo'),
 e:S('Pedregulho',18,8,'Arranca uma pedra do chão e arremessa no alvo. Quem é atingido larga o que faz e vem até você.','135% de dano em 1 SQM · até 5 SQMs · provoca por 3 s','d-pedra'),
 r:S('Fornalha',20,12,'A armadura esquenta e o chão cospe lava nas oito casas ao redor.','Cura 12% da vida · −66% de dano por 4 s · 90% de dano em 1 SQM','d-forja'),
 f:S('Erupção',42,24,'Salta e racha o chão. Lava e rocha sobem em ondas, de dentro para fora.','310% de dano físico · raio de 3 SQMs · atordoa por 2 s','d-erupcao')},
 sam:{
 q:S('Iaijutsu duplo',15,3.8,'Executa dois cortes rápidos na direção escolhida.','2 × 95% de dano · até 2 SQMs','cut'),
 e:S('Corrida veloz',22,7,'Avança até 3 casas na direção do movimento.','−66% de dano por 0,65 s','dash'),
 r:S('Ruptura da terra',40,13,'Abre uma fissura em linha reta com a katana.','315% de dano · até 5 SQMs','line'),
 f:S('Lua partida',42,22,'Executa cinco cortes cruzados sobre a área do alvo, em um raio de 1,5 casa.','5 × 75% de dano · alcance de 3 SQMs','moon')},
 mage:{
 q:S('Dardo arcano',15,3.8,'Dispara um dardo arcano no alvo. Do impacto saltam duas faíscas para os monstros vizinhos.','205% do poder mágico · 60% em até 2 vizinhos · até 7 SQMs','a-raio'),
 e:S('Parada no tempo',22,7,'Um relógio arcano se forma em volta do mago. Quando ele quebra, todos os inimigos em volta ficam atordoados. Não causa dano.','Atordoa por 4 s · raio de 4 SQMs','a-passo'),
 r:S('Chuva arcana',40,13,'Lanças de luz arcana caem sobre a área do alvo e prendem quem está no meio.','275% do poder mágico · lentidão por 2 s · raio de 3 SQMs','a-cristal'),
 f:S('Poço de gravidade',50,20,'Abre um poço de gravidade sobre o alvo. Ele puxa os monstros para o meio e implode.','Puxa em até 3 SQMs por 1,5 s · 260% de dano em 1 SQM','a-vortice')},
 pyro:{
 q:S('Cometa',15,3.8,'Arremessa uma bola de fogo que explode no alvo e o deixa queimando.','175% do poder mágico · queima 15% por 3 vezes · até 7 SQMs','p-cometa'),
 e:S('Passo de brasas',22,7,'Some num redemoinho de fogo, recua 2 casas e deixa o caminho em chamas.','−66% de dano recebido por 1,2 s · 30% de dano a cada 0,8 s no rastro','p-passo'),
 r:S('Sopro do dragão',40,13,'Baforada em leque na direção do alvo. Bom para quem vem em fila atrás de você.','275% do poder mágico · leque de 5 SQMs','p-sopro'),
 f:S('Chuva de meteoros',50,20,'Meteoros caem sobre o alvo e sobre quem estiver perto dele. O chão fica queimando por 3 s.','320% de dano · raio de 2 SQMs · 35% a cada 0,7 s no chão','p-meteoro')},
 monk:{
 q:S('Onda de Chi',12,4,'Estoca o cajado envolto em energia azul e atinge todos os inimigos na linha à frente.','185% de dano · linha de 3 SQMs','line'),
 e:S('Passo do Vento',14,7,'Salta até 3 casas na direção do alvo, por cima de quem estiver no caminho, e cai com um impacto no chão. Fere quem estava no caminho e quem está ao lado da queda.','120% de dano · salto de 3 SQMs','wind'),
 r:S('Tremor do Templo',30,16,'Bate o cajado no chão. O chão racha em volta, ergue os inimigos das casas vizinhas e os deixa atordoados.','220% de dano · SQMs adjacentes · atordoa por 3 s','quake'),
 f:S('Mil Estocadas',45,22,'Dispara sete estocadas seguidas na linha à frente. Todas acertam como golpe crítico.','7 × 60% de dano crítico · linha de 3 SQMs','line')},
 clerig:{
 q:S('Lança de luz',14,4,'Dispara uma centelha que chama um feixe do céu sobre o alvo. Parte da luz volta e cura a Clériga.','185% do poder mágico · cura 4% da vida · até 7 SQMs','s-lanca'),
 e:S('Prece de cura',26,9,'Ergue o cajado e cura a Clériga e os aliados da party por perto.','Cura 18% da vida máxima · até 4 SQMs','s-prece'),
 r:S('Solo sagrado',38,14,'Acende luzes sagradas ao redor por 5 s. Quem é da party se cura dentro dela e os inimigos queimam.','Cura 3% da vida por segundo · 45% de dano por segundo · raio de 2 SQMs','s-solo'),
 f:S('Milagre da aurora',50,28,'A aurora desce sobre a Clériga. Cura a party, protege todos e fere os inimigos ao redor.','Cura 35% da vida até 7 SQMs · −66% de dano por 4 s · 220% de dano em 2 SQMs','s-milagre')},
 viking:{
 q:S('Runa do Trovão',20,8,'Consome 5% da vida máxima e eletrifica o machado por 30 s. Renovar não acumula o efeito.','+30% de dano nos ataques básicos','line'),
 e:S('Frenesi',25,14,'Acelera os ataques básicos por 6 segundos.','+45% de velocidade de ataque','dash'),
 r:S('Machado arremessado',35,10,'Arremessa o machado em linha reta e o recupera.','240% de dano · até 5 SQMs','hammer'),
 f:S('Fúria do Berserker',0,50,'Passiva ao cair para 50% de vida ou menos. Dura 30 s e provoca sangramento nos ataques básicos.','+35% de velocidade de ataque · 12% de roubo de vida','cry')}
};
// Custo de mana: o da ficha mais uma parte da mana máxima (Q 2%, E 3%, R 4%, F 5%). Nos níveis altos a mana sobrava;
// assim o gasto cresce junto com a mana e as poções de mana entram na caçada. O servidor faz a mesma conta (registrar_usos).
const PARTE_DA_MANA={q:.02,e:.03,r:.04,f:.05};
function custoMana(k,base){return base>0?base+Math.round(((typeof p!=='undefined'&&p)?p.maxmp:0)*(PARTE_DA_MANA[k]||0)):0}
window.custoMana=custoMana;
const custom=id=>['glad','cent','arch','dwarf','sam','clerig','mage','pyro','monk'].includes(id),mago=id=>id==='mage'||id==='pyro',point=o=>center(o.gx,o.gy),D=tileDistance;
const unit=(a,b)=>dir8(b.gx-a.gx,b.gy-a.gy);
function clear(a,b){
 const dx=b.gx-a.gx,dy=b.gy-a.gy,n=D(a,b);
 for(let i=1;i<=n;i++)if(!walkable(a.gx+Math.round(dx*i/n),a.gy+Math.round(dy*i/n)))return false;
 return true
}
function front(a,d,b){return D(a,b)===1&&(b.gx-a.gx)*d.dx+(b.gy-a.gy)*d.dy>0}
const radius=(o,v,r)=>Math.hypot(o.gx-v.gx,o.gy-v.gy)<=r+.001;
const valid=m=>m&&!m.dead&&!m.passive&&!m.returning&&(!m.cfg.front||Frontier.locate(p)?.id===m.cfg.zone);
const palette={glad:'gold',cent:'ice',dwarf:'earth',arch:'leaf',sam:'ice',viking:'earth',clerig:'gold',monk:'ice'};
function tune(){
 for(const c of classes){
  if(!book[c.id])continue;
  if(custom(c.id)){for(const k of ['q','e','r','f'])c[k]=book[c.id][k].name}
  if(c.id==='glad')c.desc='Guerreiro de espada e escudo. Provoca os monstros e protege a linha de frente.';
  c.range=rangeSQM(c)*32;
 }
 for(const [id,c] of Object.entries(MOB_TYPES)){
  if(c.passive)continue;
  const reach=id.startsWith('w_satyr')?7:({'w_witch':6,'w_watcher':6,'w_eye':6,'w_medusa':6,'w_skull':5,'w_drake':5,'w_dragon':5,'w_imp':5,'w_demon':5,fly:5})[id]||1;
  c.range=reach;
  // Os seis chefes e seus Ecos usam as três habilidades de FRONTIERS.
  if(c.boss)continue;
  if(c.front&&reach>1){
   const arrow=id.startsWith('w_satyr'),fire=c.kind==='fire',toxic=c.kind==='poison';
   c.skills=[{name:(arrow?'Flecha':fire?'Brasa':toxic?'Veneno':'Orbe arcano')+' · '+reach+' SQMs',type:'bolt'},{name:arrow?'Salva tripla':fire?'Meteoro':toxic?'Nuvem tóxica':'Fenda astral',type:'rain'}]
  }
  if(/^w_satyr[123]$/.test(id))c.skills[0].name=({w_satyr1:'Faísca verde',w_satyr2:'Raio violeta',w_satyr3:'Melodia encantada'})[id]+' · 7 SQMs';
  if(id==='w_eye')c.skills=[{name:'Raio ocular · 6 SQMs',type:'bolt'},{name:'Pulso ocular',type:'rain'}];
  if(c.front&&reach===1&&RPBestiary.moves[id])c.skills=RPBestiary.moves[id].map(name=>({name,type:'contact'}));
  else if(c.front&&reach===1)c.skills=[{name:id==='w_harpy'?'Garras cortantes':'Corte frontal',type:'arc'}];
 }
}
tune();
let events=[],effects=[];
function later(delay,fn){const k=habAtual;events.push({owner:p,t:worldTime+delay,fn:k?()=>comGrau(k,fn):fn})}
// Pontos de habilidade (graus.sql no servidor): 1 a cada 5 níveis; Q, E, R e F vão do grau 1 ao 10. Cada grau soma 6% ao que a habilidade faz:
// dano (baseDamage, em rpg-system.js), cura (heal da Clériga, fornalha do Anão) ou duração (proteções e buffs). `habAtual` é a tecla da habilidade
// que está acontecendo agora; os agendadores (later aqui, na Clériga e nos magos) guardam a tecla para o golpe atrasado contar o grau certo.
let habAtual=null;
const LIBERA={q:1,e:5,r:15,f:20};
function grau(k){return Math.max(1,Math.min(10,(p?.graus?.[k]|0)||1))}
function grausGastos(){return ['q','e','r','f'].reduce((a,k)=>a+grau(k)-1,0)}
function pontosLivres(){return p?Math.floor(p.level/5)-grausGastos():0}
function podeAprender(k){return !!p&&!p.dead&&pontosLivres()>0&&grau(k)<10&&p.level>=LIBERA[k]}
function fatorGrau(k=habAtual){return k&&LIBERA[k]?1+.06*(grau(k)-1):1}
function comGrau(k,fn){const a=habAtual;habAtual=k;try{return fn()}finally{habAtual=a}}
// O que o grau melhora em cada habilidade (só para o texto; o efeito vem de onde ela tira o número).
const DURACAO={'glad.e':1,'mage.e':1,'viking.q':1,'viking.e':1},CURA={'clerig.e':1},MISTO={'dwarf.r':1};
function efeitoGrau(id,k){const c=id+'.'+k;return CURA[c]?'cura':DURACAO[c]?'duração':MISTO[c]?'dano e cura':c==='monk.f'?'dano crítico':'dano'}
function aprender(k){
 if(!podeAprender(k)){notify(p.level<LIBERA[k]?'Habilidade liberada no nível '+LIBERA[k]+'.':grau(k)>=10?'Grau máximo.':'Sem pontos de habilidade.');return}
 const ok=()=>{const s=book[p.id]?.[k];notify((s?.name||k.toUpperCase())+' · grau '+grau(k));window.RPSom?.ui?.('ok');const dica=document.getElementById('rp-art-info');if(dica)dica.hidden=true;updateUI()};
 if(!window.RPWorld?.live()){p.graus={...(p.graus||{}),[k]:grau(k)+1};ok();return}
 RPWorld.doing('aprender',{tecla:k}).then(r=>{if(r.erro)notify(Armory.problem(r.erro));else ok()},()=>notify('Sem resposta do servidor. Tente de novo.'))
}
window.RPGrau={grau,pontos:pontosLivres,gastos:grausGastos,pode:podeAprender,fator:fatorGrau,com:comGrau,atual:()=>habAtual,efeito:efeitoGrau,aprender,libera:LIBERA};
function fx(key,o,life=.4,opt={}){
 if(effects.length>=150)effects.shift();
 effects.push({key,x:o.x,y:o.y,start:worldTime+(opt.delay||0),life,...opt})
}
// O impacto de cada classe fica em pvfx-fx.js.
const luz=id=>['glad','dwarf','cent','viking','arch','monk'].includes(id);
function hit(v,n,stun=0,forca=1){
 if(!valid(v))return;
 damageMob(v,n);
 if(stun&&!v.dead){v.stun=Math.max(v.stun||0,worldTime+stun);v.bite=v.wind=null;v.pendingHit=0}
 if(luz(p.id))RPArte.bate(p.id,v,forca,p);else fx('spark',v,.27,{tone:palette[p.id]})
}
function area(o,test,mult,stun=0,seen=null){
 const n=baseDamage()*mult;
 for(const v of monsters)if(!v.dead&&!v.passive&&test(v)&&!seen?.has(v)&&valid(v)&&clear(o,v)){
  seen?.add(v);hit(v,n,stun)
 }
}
function guard(sec){p.guard=Math.max(p.guard||0,worldTime+sec*fatorGrau())}
// Monge. Passiva "Ritmo do Mestre": cada golpe básico no mesmo alvo soma um acúmulo (até 5, +6% de velocidade de ataque cada).
// Trocar de alvo ou ficar 4 s sem bater zera. A cadência do herói (rate) já é a de 5 acúmulos; com menos, o intervalo cresce.
const monge=(()=>{
 const MAX=5,PASSO=.06,VOO=.24;let alvo=null,pilha=0,ate=0,par=false;
 const fator=()=>(1+PASSO*MAX)/(1+PASSO*pilha);
 function ritmo(m){
  if(m!==alvo||worldTime>ate){alvo=m;pilha=0}else if(pilha<MAX){pilha++;if(pilha===MAX)float(p.x,p.y-58,'Ritmo do Mestre','#8fe3ff')}
  ate=worldTime+4;return fator()
 }
 const alterna=()=>(par=!par);
 const acumulos=()=>worldTime>ate?0:pilha;
 const em=(o,d,v)=>{const dx=v.gx-o.gx,dy=v.gy-o.gy,n=Math.hypot(d.dx,d.dy)||1,ao=(dx*d.dx+dy*d.dy)/n,lado=Math.abs(dx*d.dy-dy*d.dx)/n;return ao>=.9&&ao<=3.1&&lado<.6};
 const celula=o=>({gx:Math.floor(o.x/32),gy:Math.floor(o.y/32)});
 function usa(k,o,d){
  // Todos os efeitos vêm do banco PVFX do jogo (pvfx-fx.js → monk).
  if(k==='q'){action(p,'sopro',.72);RPArte.monk.q(p,d);later(.34,()=>area(o,v=>em(celula(o),d,v),1.85))}
  else if(k==='e'){
   // Salto: nuvem na decolagem, voo curto por cima de quem estiver no caminho e impacto no chão na chegada.
   // Fere quem estava nas 3 casas do salto e quem está ao lado da queda; cada inimigo apanha uma vez.
   const de=point(p),sx=Math.sign(d.dx),sy=Math.sign(d.dy),noCaminho=v=>{for(let i=1;i<=3;i++)if(v.gx===de.gx+sx*i&&v.gy===de.gy+sy*i)return true;return false};
   salto(p,sx,sy,3,VOO);action(p,'pulo',VOO);p.samLock=Math.max(p.samLock||0,worldTime+VOO+.1);RPArte.monk.salto(de);
   later(VOO,()=>{if(p.dead)return;const aqui=point(p);shake(false);RPArte.monk.impacto(aqui);action(p,'queda',.32);p.actionStart=worldTime-.32*4.2/7;
    area(aqui,v=>D(aqui,v)<=1||noCaminho(v),1.2)})
  }
  else if(k==='r'){action(p,'queda',.62);later(.3,()=>{shake(true);RPArte.monk.r(point(p));
   for(const v of monsters)if(valid(v)&&D(p,v)<=1&&clear(p,v)){hit(v,baseDamage()*2.2,3,1.3);if(valid(v)){v.actionEnd=worldTime;v.route=[];v.nextPath=v.stun;v.noAr={t:worldTime,dur:.7};float(v.x,v.y-((v.cfg.bar||41)+10),'Atordoado','#ffe18c')}}})}
  else{
   // Mil Estocadas: sete estocadas rápidas na mesma linha; cada uma conta como crítico.
   const cel=celula(o),dano=baseDamage()*.6;p.samLock=Math.max(p.samLock||0,worldTime+7*.12);
   for(let j=0;j<7;j++)later(j*.12,()=>{if(p.dead)return;action(p,j%2?'attack2':'attack',.2);p.actionStart=worldTime-.07;RPArte.monk.f(p,d,j);
    for(const v of monsters)if(valid(v)&&em(cel,d,v)&&clear(o,v)){hit(v,dano,0,1.1);if(j%2===0)float(v.x+(j-3)*3,v.y-((v.cfg.bar||41)+12),'Crítico!','#ffd24a')}})
  }
 }
 // O que os outros jogadores veem: só a pose e os efeitos; o dano é de quem usou.
 function mostra(k,o){
  const d=o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0};
  if(k==='q')RPArte.monk.q(o,d);
  else if(k==='e'){const r=o.ref;RPArte.monk.salto({x:o.x,y:o.y});events.push({owner:p,t:worldTime+VOO,fn:()=>RPArte.monk.impacto({x:r?.rx??o.x,y:r?.ry??o.y})})}
  else if(k==='r'){const at={x:o.x,y:o.y};events.push({owner:p,t:worldTime+.3,fn:()=>RPArte.monk.r(at)})}
  else if(k==='f')for(let j=0;j<7;j++)events.push({owner:p,t:worldTime+j*.12,fn:()=>RPArte.monk.f(o,d,j)})
 }
 return {ritmo,alterna,acumulos,usa,mostra}
})();
function shout(o){
 RPArte.glad.e(p);
 guard(3);let count=0;
 for(const m of monsters){
  if(D(o,m)>5||!valid(m)||!clear(o,m)||window.RPWorld?.mirror(m))continue;
  m.aggro=true;m.nextPath=0;m.route=[];m.tauntUntil=worldTime+5;m.taunter=p;
  m.wind=m.bite=null;m.pendingHit=0;m.actionEnd=worldTime;
  fx('alert',m,.84,{follow:m,delay:.37});count++
 }
 float(p.x,p.y-55,'Provocação · '+count,'#ffd57a')
}

 // Cone na grade, nas oito direções. O Sopro do dragão usa este teste.
 function insideFan(o,d,v,reach){
  const x=v.gx-o.gx,y=v.gy-o.gy,depth=x*d.dx+y*d.dy;
  return depth>0 && Math.max(Math.abs(x),Math.abs(y))<=reach && Math.abs(x*d.dy-y*d.dx)<=depth
 }
 function cleave(h){
  const o=point(p),d=h.dir||unit(o,h.m);
  if(!front(o,d,h.m))return;
  hit(h.m,h.damage,0,.9);
  for(const v of monsters)if(v!==h.m&&valid(v)&&front(o,d,v)&&clear(o,v))hit(v,h.damage*.60,0,.6)
 }
 function shake(big){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)samShake={born:worldTime,life:big?.27:.14,amp:big?2.8:1.1}
 }
 // ───────── Anão: forja e vulcão. `visual` desenha para os outros jogadores, sem dano.
 const G=()=>window.RPArte;
 function trava(contato){p.samLock=worldTime+contato+.055;p.nextAtk=Math.max(p.nextAtk,worldTime+contato+.3);p.pendingHit=null}
 function atordoa(v,n,seg,forca){hit(v,n,seg,forca);if(valid(v)){v.actionEnd=worldTime;v.route=[];v.nextPath=v.stun;float(v.x,v.y-((v.cfg.bar||41)+10),'Atordoado','#ffe18c')}}
 function martelo(o,d,visual){
  G().dwarf.q(visual||p,d);if(visual)return;trava(.18);
  later(.18,()=>{shake(false);for(const v of monsters)if(valid(v)&&front(o,d,v)&&clear(o,v))atordoa(v,baseDamage()*1.9,1.1,1.1)})
 }
 function pedregulho(o,alvo,visual){
  const t=G().dwarf.e(visual||p,alvo);if(visual)return;guard(2);trava(.2);
  later(t,()=>{shake(false);let num=0;
   for(const v of monsters){if(!valid(v)||D(alvo,v)>1||!clear(alvo,v))continue;hit(v,baseDamage()*1.35,0,1);if(!valid(v)||window.RPWorld?.mirror(v))continue;
    v.aggro=true;v.taunter=p;v.tauntUntil=worldTime+3;v.nextPath=0;v.wind=v.bite=null;v.pendingHit=0;v.actionEnd=worldTime;v.route=[];fx('alert',v,.7,{follow:v,tone:'gold'});num++}
   if(num)float(p.x,p.y-53,'Provocação · '+num,'#ffcf74')})
 }
 const ANEL=n=>{const l=[];for(let x=-n;x<=n;x++)for(let y=-n;y<=n;y++)if(Math.max(Math.abs(x),Math.abs(y))===n)l.push([x,y]);return l};
 const casas=(o,n)=>ANEL(n).map(([x,y])=>center(o.gx+x,o.gy+y)).filter(c=>walkable(c.gx,c.gy)&&clear(o,c));
 function fornalha(o,visual){
  G().dwarf.r(visual||p,4,casas(o,1).filter((c,i)=>i%2===0||!visual));if(visual)return;guard(4);
  const cura=Math.min(p.maxhp-p.hp,Math.round(p.maxhp*.12*fatorGrau()));p.hp+=cura;float(p.x,p.y-45,'+'+cura,'#86f6a3');
  later(.28,()=>area(o,v=>D(o,v)===1,.9))
 }
 function erupcao(o,visual){
  const contato=.336;if(!visual)trava(contato);
  const agenda=visual?G().depois:later;
  agenda(contato-.06,()=>G().dwarf.f(visual||{...o,flip:p.flip}));
  for(let n=1;n<=3;n++){
   const bate=contato+(n-1)*.11;
   // A lava leva .2 s para subir, então brota antes do golpe. Só parte das casas, para dar para ver os monstros.
   agenda(Math.max(0,bate-.2),()=>casas(o,n).forEach((c,i)=>{if(n===1?i%2===1:(c.gx*5+c.gy*3+n)%3===0)G().dwarf.onda(o,c,n,i)}));
   if(!visual)later(bate,()=>{if(n===1)shake(true);for(const v of monsters)if(valid(v)&&D(o,v)===n&&clear(o,v))atordoa(v,baseDamage()*3.1,2,1.3)})
  }
 }

// PvP: sem monstro ao alcance, a habilidade mira o jogador escolhido (world-online.js → alvoPvp). O "fantasma" só dá a posição
// para a animação: hit() ignora alvos inválidos, então nenhum dano local sai dele. O dano no jogador é o servidor que decide.
function fantasma(r){const c=center(Math.floor(r.x/TILE),Math.floor(r.y/TILE));return {...c,x:r.x,y:r.y,fantasma:true,passive:true,dead:false,hp:1,maxhp:1,cfg:{name:r.nick||'Jogador'}}}
function cast(k){
 const antes=target,ok=comGrau(k,()=>castHabilidade(k));
 if(target?.fantasma)target=antes?.fantasma?null:antes;
 if(ok)window.dispatchEvent(new CustomEvent('rp-habilidade',{detail:k}));
 return ok
}
function castHabilidade(k){
 const id=p.id,s=book[id]?.[k];if(!s||p.dead||paused||p.samDash||worldTime<(p.samLock||0)||worldTime<(p.cd[k]||0))return false;
 const gasto=custoMana(k,s.cost);if(p.mp<gasto){notify('Mana insuficiente');return false}
 const need=id==='monk'?k==='q'||k==='f'?3:k==='e'?4:0:id==='dwarf'&&k==='e'?5:id==='arch'?k==='r'?6:7:id==='sam'?3:id==='clerig'&&k==='q'||mago(id)&&k!=='e'&&!(id==='pyro'&&k==='r')?7:0;
 const sight=clear;
 const aimRange=id==="pyro"&&k==="r"?5:mago(id)||id==='arch'&&k==='e'?7:need||1;
 let m=valid(target)?target:null;
 // Sem monstro ao alcance, a habilidade sai na direção do alvo escolhido, não para onde o herói estava olhando.
 const alvo=valid(target)&&!target.fantasma?target:null;
 if(!m||D(p,m)>aimRange||!sight(p,m))m=monsters.filter(v=>D(p,v)<=aimRange&&valid(v)&&sight(p,v)).sort((a,b)=>D(a,p)-D(b,p))[0]||m;
 {const rival=window.RPWorld?.alvoPvp?.();if(rival&&(!m||D(p,m)>aimRange||!sight(p,m))){const g=fantasma(rival);if(D(p,g)<=Math.max(aimRange,need||0,3))m=g}}
 if(need&&(!m||D(p,m)>need||!sight(p,m))){notify('Escolha um alvo visível em até '+need+' SQMs');return false}
 if(k==='q'&&!need&&(!m||D(p,m)>1||!sight(p,m))){notify('Aproxime-se a 1 SQM');return false}
 // Para os aliados verem a habilidade ir no mesmo monstro (o golpe enviado leva este alvo).
 if(m||alvo)p.alvoGolpe={m:m||alvo,ate:worldTime+1};
 const o=point(p),d=m?unit(p,m):alvo?unit(p,alvo):samDirection(false),at=m?point(m):o,tone=palette[id],theta=Math.atan2(d.dy,d.dx);
 p.mp-=gasto;p.cd[k]=worldTime+s.cd;
 if(m&&(id!=='clerig'||k==='q')){face(p,m.x-p.x,m.y-p.y);if(need)target=m}
 if(id==='clerig'){RPClerig.cast(k,m);log(s.name+' utilizada.','good');return true}
 if(mago(id)){const v=m&&D(p,m)<=aimRange?unit(p,m):null;RPMagos.cast(k,m,v&&(v.dx||v.dy)?v:p.facing&&(p.facing.dx||p.facing.dy)?p.facing:{dx:p.flip?-1:1,dy:0});log(s.name+' utilizada.','good');return true}
 if(k!=='e'||id==='dwarf')action(p,id==='arch'&&k==='f'?'alto':'attack',id==='arch'?k==='f'?.45:.5:.46);
 RPFull.play(p,k);
 if(id==='monk')monge.usa(k,o,d);
 else if(id==='dwarf'){if(k==='q')martelo(o,d);else if(k==='e')pedregulho(o,at);else if(k==='r')fornalha(o);else erupcao(o)}
 else if(s===taunt)shout(o);
 else if(id==='sam'){
  fx('seal',at,.91,{tone,size:100});
  for(let j=0;j<5;j++){
   const a=theta+j*2.4;
   fx('cut',at,.31,{tone,theta:a,size:111,delay:j*.15});
   later(.13+j*.15,()=>area(at,v=>radius(at,v,1.5),.75))
  }
 }else if(id==='arch'){
  if(k==='e'){
   // Marca do caçador: a flecha acerta o alvo e o inimigo mais próximo dele fica marcado por 8 s.
   // Enquanto a marca durar, cada ataque básico também manda uma flecha no marcado (game.js, onde o tiro básico nasce).
   const alvo=m&&D(p,m)<=7&&clear(p,m)?m:null;action(p,'attack',.5);
   later(RPArte.arch.solta(.5),()=>{
    if(!valid(alvo))return;
    face(p,alvo.x-p.x,alvo.y-p.y);
    const bo=RPArte.arch.boca(p),fim={x:alvo.x,y:alvo.y-18},t=Math.max(.06,Math.hypot(fim.x-bo.x,fim.y-bo.y)*.058/32);
    RPArte.arch.tiro(bo,fim,t,true);
    later(t,()=>{
     hit(alvo,baseDamage()*1.1);
     const presa=monsters.filter(u=>u!==alvo&&valid(u)&&D(alvo,u)<=5&&D(p,u)<=7&&clear(p,u)).sort((a,b)=>D(a,alvo)-D(b,alvo))[0];
     if(presa){p.marca={m:presa,ate:worldTime+8};float(presa.x,presa.y-52,'◎ Marcado','#ffd765');RPArte.arch.tiro(fim,{x:presa.x,y:presa.y-18},.12,false)}
    })
   })
  }else if(k==='q'){
   // Flecha caçadora: acerta o alvo; se ele cair, a mesma flecha salta para o inimigo mais próximo (até 4 SQMs) e repete, até cinco saltos.
   // Online a morte é do servidor: aqui o salto acontece quando o golpe zera a vida que o jogo conhece.
   const alvo=m;
   later(RPArte.arch.solta(.5),()=>{
    if(!valid(alvo))return;
    face(p,alvo.x-p.x,alvo.y-p.y);
    const visto=new Set();let saltos=0;
    const voa=(de,v,primeira)=>{
     const para={x:v.x,y:v.y-18},t=Math.max(.06,Math.hypot(para.x-de.x,para.y-de.y)*.058/32);
     RPArte.arch.tiro(de,para,t,true);
     later(t,()=>{
      if(!valid(v))return;
      visto.add(v);hit(v,baseDamage()*1.95);
      if(!(v.dead||v.hp<=1)||saltos>=5)return;
      const prox=monsters.filter(u=>!visto.has(u)&&valid(u)&&D(v,u)<=4&&clear(v,u)).sort((a,b)=>D(a,v)-D(b,v))[0];
      if(prox){saltos++;voa(para,prox)}
     })
    };
    voa(RPArte.arch.boca(p),alvo)
   })
  }else if(k==='f'){
   // A salva sobe do arco quando a corda solta (pose alto) e a chuva cai depois dela.
   const s=Math.abs(at.x-o.x)>4?Math.sign(at.x-o.x):p.flip?-1:1,sol=RPArte.arch.solta(.45,'alto');
   later(sol,()=>RPArte.arch.sobe(p));
   for(let j=0;j<3;j++){
    for(let n=0;n<9;n++){
     const a=n*2.4+j,r=20*Math.sqrt(n);
     const x=at.x+r*Math.cos(a),y=at.y+r*Math.sin(a);
     if((n+j)%3)RPArte.arch.chuva(x,y,sol+.1+j*.36+n*.014,s)
    }
    later(sol+.45+j*.36,()=>area(at,v=>radius(at,v,2),1.2))
   }
  }else{
   // R (tiro em arco): tudo acontece quando a corda solta, a partir de onde o elfo está nessa hora; as flechas saem da ponta do arco.
   const fan=true,r=6,alvo=m;
   later(RPArte.arch.solta(.5),()=>{
    const o=point(p),mira=valid(alvo)?point(alvo):at,ang=Math.atan2(mira.y-o.y,mira.x-o.x);
    face(p,mira.x-p.x,mira.y-p.y);// se andou e o alvo ficou do outro lado, o arco vira junto
    const bo=RPArte.arch.boca(p),alto=bo.y-p.y;
    if(fan)RPArte.arch.folhas(bo,{dx:Math.cos(ang),dy:Math.sin(ang)});
    for(let j=fan?-2:0;j<=(fan?2:0);j++){
     const a=ang+j*.26,dx=Math.cos(a),dy=Math.sin(a),len=r/Math.max(Math.abs(dx),Math.abs(dy));
     let l=0;for(let n=.25;n<=len+.01;n+=.25){if(!walkable(o.gx+Math.round(dx*n),o.gy+Math.round(dy*n)))break;l=n}
     // termina na altura do arco, sobre a última casa livre; sem espaço à frente, não desenha
     const fim={x:o.x+dx*l*32,y:o.y+dy*l*32+alto},vai=(fim.x-bo.x)*dx+(fim.y-bo.y)*dy;
     if(vai>6)RPArte.arch.tiro(bo,fim,vai*.058/32,!fan)
    }
    const seen=new Set();
    for(let j=1;j<=r;j++)later(j*.058/Math.max(Math.abs(Math.cos(ang)),Math.abs(Math.sin(ang))),()=>area(o,v=>{
     const x=v.gx-o.gx,y=v.gy-o.gy,along=x*Math.cos(ang)+y*Math.sin(ang),side=Math.abs(x*Math.sin(ang)-y*Math.cos(ang));
     return D(o,v)===j&&along>0&&side<=(fan?along*.58+.2:.55)
    },fan?1.75:1.95,0,seen))
   })
  }
 }else if(k==='q'){
  RPArte[id].q(p,d);
  later(.18,()=>area(o,v=>front(o,d,v),id==='cent'?1.65:1.95,id==='cent'?1.3:0))
 }else if(id==='glad'&&k==='r'){
  dash(p,d.dx,d.dy,3);const end=point(p);if(D(o,end))p.fullRush={dx:o.x-end.x,dy:o.y-end.y};
  RPArte.glad.r(o,{...end,flip:p.flip},d);
  later(.2,()=>{shake(false);area(end,v=>front(end,d,v),1.45,1.2)})
 }else if(k==='r'){
  guard(5);RPArte.cent.r(p);fx('shield',o,.76,{tone,follow:p})
 }else if(id==='glad'){
  for(let j=0;j<3;j++)later(j*.33,()=>{RPArte.glad.f(p,j);later(.14,()=>area(point(p),v=>radius(p,v,2),1.15))})
 }else if(id==='cent'){
  guard(3);const line=samCells(o,d,4,1);
  RPArte.cent.f(line.spine,d);
  later(.35,()=>area(o,v=>line.cells.some(a=>a.gx===v.gx&&a.gy===v.gy),3.2))
 }
 log(s.name+' utilizada.','good');return true
}
const previous=skill;
skill=function(k){if(p&&custom(p.id)&&(p.id!=='sam'||k==='f')&&book[p.id][k])return cast(k);return previous(k)};
function bait(m){return m.taunter===p&&worldTime<m.tauntUntil}
// Casa livre encostada no jogador. Com o box cheio, os outros esperam na segunda fila.
let lotado=false,lotadoEm=-1;
function cercado(){
 if(lotadoEm!==worldTime){lotadoEm=worldTime;lotado=true;for(let dx=-1;dx<=1&&lotado;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&walkable(p.gx+dx,p.gy+dy)&&!occupied(p.gx+dx,p.gy+dy,p)){lotado=false;break}}
 return lotado
}
// Movimento no estilo Tibia: persegue, cerca, mantém distância ou foge. Anda mesmo com o golpe em curso.
function mover(m,d,reach){
 if(m.step||m.cfg.boss&&m.wind||m.puxadoAte>worldTime)return;
 const passo=(gx,gy,dx,dy)=>canStep(m,gx,gy,dx,dy),ir=v=>!!v&&startStep(m,v[0],v[1],m.cfg.speed),ve=a=>clear(a,p);
 if(!bait(m)&&m.hp<m.maxhp*(Tatica.FOGE[m.id]||0)){if(d<7)ir(Tatica.recuar({m,alvo:p,passo,casa:m.home}));return}
 if(d>reach||!clear(m,p)){
  if(d===2&&reach===1&&cercado())return;
  if(worldTime>=(m.nextPath||0)){m.route=pathfind(m,p,clear(m,p)?reach:1,true);m.nextPath=worldTime+(m.route.length?.3:.9)}
  if(m.route?.length){if(m.id==='kob'&&d===2&&!(m.fullDash>worldTime))m.fullDash=worldTime+.32;follow(m,m.route,m.cfg.speed)}
  return
 }
 m.route=[];
 if(d<reach){ir(Tatica.recuar({m,alvo:p,passo,casa:m.home,ve}));return}
 if(m.bite||worldTime<(m.danca||0))return;
 if(m.danca)ir(Tatica.rodear({m,alvo:p,passo,casa:m.home,sorte:Math.random()}));
 m.danca=worldTime+2.2+Math.random()*3
}
// Fragilizar: −30% da armadura (defesa física) do herói por 6 s. O desconto entra no dano recebido (rpg-system.js, damagePlayer).
const FRAGIL={corte:.3,dura:6};
function fragilizar(){
 if(p.dead)return;const novo=!(p.fragilAte>worldTime);p.fragilAte=worldTime+FRAGIL.dura;
 if(novo){float(p.x,p.y-64,'Fragilizado −30% armadura','#c9a2ff');log('Laser do Ciclope · armadura −30% por '+FRAGIL.dura+' s','bad')}
 fx('seal',p,.5,{tone:'arcane',size:70})
}
function npc(m,dt){
 const d=D(m,p),r=m.cfg.range,melee=r===1;
 if(m.stun>worldTime||m.dead||p.dead||m.passive){m.bite=null;return}
 const reach=bait(m)?1:Math.min(r,Tatica.MANTEM[m.id]||1);
 if(m.bite){
  const b=m.bite;
  if(worldTime<b.end){mover(m,d,reach);return}
  m.bite=null;RPBestiary.finish(m);if(m.id==='kob'&&m.fullAttack)m.fullAttack.committed=true;
  if(b.melee){
   // Vale quem está encostado na hora do golpe. Correr com o monstro colado não evita o dano.
   const v=d<=1?unit(m,p):b.d;fx('spark',{x:m.x+v.dx*28,y:m.y+v.dy*28},.17,{tone:b.tone});
   if(d<=1&&clear(m,p)){
    damagePlayer(m.cfg.dmg,m);fx('spark',p,.22,{tone:b.tone});if(b.laser)fragilizar()
   }
  }else{
   // O tiro comum segue o alvo. Só a área marcada no chão dá para evitar.
   if(!b.big)b.at=point(p);
   if((m.id==='w_eye'||m.id==='w_watcher'))fx('impact',b.at,.22,{spriteId:m.id,big:b.big,tone:b.tone});else if(m.id==='w_satyr1'||m.id==='w_satyr2')fx('impact',b.at,.32,{spriteId:m.id,big:b.big,tone:b.tone});else fx(b.archer?'spark':'impact',b.at,.46,{tone:b.tone,fire:b.fire,size:b.big?89:47});
   if(b.big&&b.fire){
    for(let j=-1;j<=1;j++)fx('pillar',{x:b.at.x+24*j,y:b.at.y-11},.5,{delay:.05*Math.abs(j),tone:b.tone})
   }
   if(b.big?radius(b.at,p,1.45)&&clear(b.o,p):d<=r+3&&clear(m,p)){damagePlayer(m.cfg.dmg*(b.big?1.32:1),m);if(b.laser)fragilizar()}
  }
  return
 }
 if(!m.aggro&&d<=(m.cfg.boss?7:Tatica.visao(m.cfg))&&clear(m,p))m.aggro=true;
 if(!m.aggro||RPBestiary.awaken(m))return;
 mover(m,d,reach);
 if(worldTime<m.nextAtk||worldTime<m.actionEnd&&m.action!=='hurt'||D(m,p)>r||!clear(m,p))return;
 face(m,p.x-m.x,p.y-m.y);
 const o=point(m),at=point(p),dir=unit(o,at),theta=Math.atan2(dir.dy,dir.dx);
 const seq=m.seq||0; m.seq=seq+1;const native=RPBestiary.start(m,seq,d);
 const fire=m.cfg.kind==='fire'||m.id==='fly',archer=m.id.startsWith('w_satyr');
 const tone=melee?(m.id==='w_harpy'?'ice':m.cfg.kind==='blunt'?'earth':'red'):archer?'leaf':fire?'earth':m.cfg.kind==='poison'?'venom':'arcane';
 const big=!melee&&seq%3===2,wind=native?native.contact:m.id==='kob'?RPFull.monster(m,seq):melee?(m.id==='w_harpy'?.24:m.cfg.boss?.44:.31):big?.51:.27;
 const travel=melee?0:big&&!archer?.52:Math.hypot(m.x-at.x,m.y-at.y)/(archer?390:290),dur=wind+travel;
 action(m,RAW[m.id]?.anims?.attack2&&seq%2?'attack2':'attack',native?native.dur:m.id==='kob'?m.fullAttack.dur:Math.max(.5,wind+.22));
 // Laser do Ciclope (o segundo ataque, que sai do olho): quem é atingido fica Fragilizado (−30% de armadura por 6 s).
 const laser=native?.k==='attack2'&&m.id.startsWith('w_cyclops');
 m.bite={end:worldTime+dur,o,d:dir,at,melee,tone,big,fire,archer,laser};window.RPSom?.combat?.enemy(m,wind,native?.k);m.nextAtk=worldTime+Math.max(dur+.49,m.cfg.boss?1.37:1.72);
 if(melee){
  if(!native&&m.id!=='kob')fx('cut',m,wind*1.65,{tone,theta,size:92,mirror:seq%2,source:m,delay:wind*.32});
 }else{
  fx('charge',o,wind,{tone,source:m,fire});
  if(big)fx('seal',at,dur,{tone,source:m,size:88});
  if(big&&!archer&&!['w_eye','w_watcher'].includes(m.id)){
   if(fire)fx('meteor',{x:at.x-98,y:at.y-159},travel,{source:m,tone,fire,to:at,delay:wind});
   else if(tone==='venom')for(let j=-1;j<=1;j++)fx('orb',{x:o.x+j*15,y:o.y},travel,{source:m,tone,to:{x:at.x+j*18,y:at.y},delay:wind});
   else fx('rift',at,travel,{tone,source:m,delay:wind});
  }else fx(archer?'arrow':'orb',o,travel,{source:m,tone,fire,to:big?at:p,delay:wind,big});
  if(archer&&big)for(const side of [-1,1])fx('arrow',o,travel,{tone,to:{x:at.x+dir.dy*side*28,y:at.y-dir.dx*side*28},source:m,delay:wind})
 }
}
const sheets={};
for(const [key,n] of Object.entries({a_orb:4,a_hit:7,f_orb:4,f_blast:8,f_flame:6,f_mark:4,f_smoke:6,f_meteor:4,f_pillar:6,a_rift:6})){
 const im=new Image();im.src=compactEffects[key];sheets[key]={im,n}
}
const colors={gold:['#902d1d','#ec7028','#ffd562','#fff9cd'],ice:['#234794','#2fabea','#99efff','#effeff'],earth:['#852324','#dc4a1a','#ffb13a','#ffe8ba'],red:['#75152b','#e03c41','#ff9268','#fff2c0'],arcane:['#462279','#8955dd','#c698ff','#fff3ff'],leaf:['#1e6254','#4ec486','#c1ec84','#faffd8'],venom:['#3a6b19','#84cc22','#d5fa52','#faffbc']};
const atlas=new Map();
function frame(kind,tone,i){
 const id=kind+tone+i;if(atlas.has(id))return atlas.get(id);
 const el=document.createElement('canvas');el.width=el.height=80;
 const g=el.getContext('2d'),pal=colors[tone]||colors.gold,t=i/11,pi=Math.PI,cos=Math.cos,sin=Math.sin;
 function dot(x,y,k,w=1){g.fillStyle=pal[k];g.fillRect(Math.round(40+x-w*.5),Math.round(40+y-w*.5),w,w)}
 function line(x,y,u,v,k,w=1){const n=Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)));for(let j=0;j<=n;j++)dot(x+(u-x)*j/n,y+(v-y)*j/n,k,w)}
 function ray(a,r,l,k,w=1,z=1){line(cos(a)*r,sin(a)*r*z,cos(a)*(r+l),sin(a)*(r+l)*z,k,w)}
 function star(x,y,s){line(x-s,y,x+s,y,2);line(x,y-s*1.5,x,y+s*1.5,2);dot(x,y,3,3)}
 const fade=Math.sin(pi*t);
 if(kind==='cut'||kind==='spin'){
  const spin=kind==='spin',s=spin?2:1;
  for(let j=0;j<s;j++)for(let q=0;q<=104;q++){
   const u=q/104,a=(spin?t*6.28+j*pi:-1.45+t*4.75)-(1-u)*2.54;
   if(!spin&&Math.abs(a)>1.4)continue;
   const w=Math.floor((spin?5:7)*fade*sin(u*2.99)),r=30+4*u;
   for(let b=-w;b<=1;b++)dot(cos(a)*(r+b),sin(a)*(r+b)*(spin?.64:1),b===1?0:b===0?3:b>=-2?2:b<-w*.7?0:1);
   if(u>.27&&u<.94)dot(cos(a)*(r-w-3),sin(a)*(r-w-3)*(spin?.64:1),1);
  }
  if(t>.32&&t<.79)star(29,0,Math.round(fade*4))
 }else if(kind==='roar'){
  for(let j=0;j<3;j++){
   const u=(i-2*j)/8;if(u<0||u>=1)continue;
   for(let a=-1.02;a<1.04;a+=.025)for(const side of [-1,1]){
    const r=8+29*(1-(1-u)**2),x=r*cos(a)*side,y=r*sin(a)*.82,b=Math.max(1,Math.ceil((1-u)*4*(1-Math.abs(a))));
    dot(x,y,0,b+2);dot(x+side,y,1,b);dot(x+2*side,y,3)
   }
  }
  for(let n=0;n<16;n++){const a=n*2.4;if(Math.abs(cos(a))>.37)ray(a,10+t*23,5*(1-t),2)}
 }else if(kind==='shield'){
  for(let y=-29;y<29;y++){const r=19-Math.max(0,y-3)*.69;
   for(const s of [-1,1]){dot(s*r,y,0,4);dot(s*r,y,2,2);dot(s*(r-3),y,1)}
  }
  line(-19,-28,19,-28,3,2);line(0,-23,0,18,2,2);line(-13,-8,13,-8,2,2);star(0,-8,6)
 }else if(kind==='ring'||kind==='seal'||kind==='quake'){
  const r=kind==='seal'?35:8+28*Math.sqrt(t);
  for(let j=0;j<165;j++){
   const a=j*pi/82;if(j%22<3)continue;
   const x=r*cos(a),y=r*sin(a)*.74;
   dot(x,y,0,3);dot(x,y,2,1);if(j%22===5)star(x,y,2)
  }
  if(kind==='quake')for(let j=0;j<9;j++){const a=j*2.4;ray(a,2,r-4,0,3,.74);ray(a,4,r-6,1,1,.74);ray(a+.15,r*.46,7,2,1,.74)}
 }else if(kind==='alert'){
  line(0,-19,0,3,0,10);line(0,-18,0,3,2,6);line(-1,-17,-1,-2,3,2);dot(0,13,0,10);dot(0,13,3,6)
 }else if(kind==='arrow'){
  line(-32,0,23,0,0,4);line(-32,0,26,0,2,2);
  for(const d of [-1,1]){line(30,0,16,8*d,3,3);line(22,0,15,5*d,2,3);line(-18,0,-30,6*d,1,4)}
 }else if(kind==='wind'){
  for(let y=-23;y<25;y+=6){const x=57*t-30+sin(y*3)*6;line(x,y,x-17*fade,y,2,2);dot(x,y,3,2)}
 }else{
  for(let j=0;j<14;j++){
   const a=j*2.4,r=3+t*(21+j%5*3);
   ray(a,r,8*fade,1,3);ray(a,r,6*fade,3);if(j%4===0)star(cos(a)*r,sin(a)*r,2)
  }
  if(i<6)star(0,0,17-i*2)
 }
 atlas.set(id,el);return el
}
function draw(c){
 c.save();c.imageSmoothingEnabled=false;
 for(const e of effects){
  const t=(worldTime-e.start)/e.life;if(t<0||t>=1)continue;
  let x=e.follow?.x??e.x,y=e.follow?.y??e.y,ang=e.theta||0;
  if(e.to){ang=Math.atan2(e.to.y-y,e.to.x-x);x+=(e.to.x-x)*t;y+=(e.to.y-y)*t}
  if(!inView(x-160,y-160,320,320))continue;
  if(RPBestiary.projectile(c,e,x,y,ang,t))continue;const key=e.key,tone=e.tone||'gold',n=Math.floor(t*12),size=e.size||({arrow:32,roar:118,shield:54,alert:26,spark:29,smash:73,wind:63}[key]||74);
  const ground=['ring','quake','seal'].includes(key);
  c.save();c.translate(Math.round(x),Math.round(y-(ground?0:key==='roar'?29:key==='alert'?(e.follow.cfg.bar||40)+16:17)));
  c.globalAlpha=Math.min(1,(1-t)*4);
  if(key==='rift'||key==='meteor'||key==='pillar'){
   const {im,n}=sheets[{rift:'a_rift',meteor:'f_meteor',pillar:'f_pillar'}[key]];
   if(im.naturalWidth){
    const h=im.naturalHeight,w=key==='rift'?h:im.naturalWidth/n,count=Math.max(1,Math.floor(im.naturalWidth/w));
    const ix=Math.min(count-1,Math.floor(t*count)),scale=key==='meteor'?2:key==='pillar'?2:72/w;
    c.drawImage(im,ix*w,0,w,h,-w*scale/2,-h*scale/2,w*scale,h*scale)
   }
  }else if(key==='orb'||key==='charge'||key==='impact'){
   const impact=key==='impact',sheet=sheets[e.fire?(impact?'f_blast':'f_orb'):(impact?'a_hit':'a_orb')],im=sheet.im;
   if(tone==='venom')c.filter='hue-rotate(205deg)';
   const w=impact?size:key==='charge'?9+15*t:e.big?31:20;
   if(key==='orb')for(let i=1;i<5;i++){c.fillStyle=colors[tone][3-i%3];c.fillRect(Math.round(-Math.cos(ang)*i*5),Math.round(-Math.sin(ang)*i*5),6-i,6-i)}
   if(im.naturalWidth){const sw=im.naturalWidth/sheet.n,idx=Math.floor((impact?t:t*3%1)*sheet.n);c.drawImage(im,idx*sw,0,sw,im.naturalHeight,-w/2,-w/2,w,w)}
   else c.drawImage(frame('spark',tone,n),-w/2,-w/2,w,w)
  }else{
   if(!ground)c.rotate(ang);if(e.mirror)c.scale(1,-1);
   if(key==='smash')c.translate(20,0);
   c.drawImage(frame(key,tone,n),-size/2,-size/2,size,size)
  }
  c.restore()
 }
 c.restore()
}
const update0=update;
update=function(dt){update0(dt);tick()};
function tick(){
 const due=events.filter(e=>worldTime>=e.t);
 events=events.filter(e=>worldTime<e.t&&e.owner===p);
 for(const e of due)if(e.owner===p&&!p.dead)e.fn();
 effects=effects.filter(e=>worldTime<e.start+e.life&&(!e.source||(!e.source.dead&&e.source.bite&&!(e.source.stun>worldTime))))
};
function reset(){events=[];effects=[];for(const m of monsters){m.taunter=null;m.tauntUntil=0;m.bite=null}}
const choose=selectClass;selectClass=function(...args){reset();const v=choose(...args);tune();return v};
window.addEventListener('rp-hunt-travel',reset);
function basic(o,m){
 if(o.id!=='cent')return;
 const theta=Math.atan2(m.y-o.y,m.x-o.x);fx(o.id==='dwarf'?'smash':'cut',o,.33,{theta,tone:palette[o.id],size:76})
}
// `m`: o monstro que o aliado atacou (vem no golpe). Vira o aliado para ele antes de desenhar.
function remote(k,o,m){
 if(m&&!m.dead){o.flip=m.x<o.x;o.facing=dir8(m.x-o.x,m.y-o.y)}
 if(o.id==='monk')return monge.mostra(k,o);
 if(o.id==='clerig')return RPClerig.show(k,o,m);
 if(mago(o.id))return RPMagos.show(k,o,m);
 if(o.id==='dwarf'){
  if(k==='a')return;
  const d=o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0},c=center(Math.floor(o.x/32),Math.floor(o.y/32)),eu={x:o.x,y:o.y,flip:o.flip};
  return k==='q'?martelo(c,d,eu):k==='e'?pedregulho(c,m?{x:m.x,y:m.y}:{x:o.x+d.dx*112,y:o.y+d.dy*112},eu):k==='r'?fornalha(c,o):erupcao(c,eu)
 }
 if(k==='a'&&o.id!=='cent'&&o.id!=='arch')return;
 const tone=palette[o.id],theta=o.flip?Math.PI:0;
 if(k!=='a'&&(o.id==='glad'||o.id==='cent')){
  const G=RPArte,d=o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0};
  if(k==='e')return G.glad.e(o);if(k==='q')return G[o.id].q(o,d);
  if(o.id==='glad'){if(k==='r')return G.glad.r({x:o.x-d.dx*96,y:o.y-d.dy*96},o,d);for(let i=0;i<3;i++)G.depois(i*.33,()=>G.glad.f(o,i));return}
  if(k==='r'){G.cent.r(o);return fx('shield',o,.74,{tone})}
  const c=center(Math.floor(o.x/32),Math.floor(o.y/32));return G.cent.f([1,2,3,4].map(i=>center(c.gx+d.dx*i,c.gy+d.dy*i)),d)
 }
 if(o.id==='arch'){
  // Outro arqueiro: a pose dele dura .45 s (world-online.js); a flecha sai do arco dele quando a corda solta, de onde ele estiver.
  const A=RPArte.arch,G=RPArte,d=o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0},s=d.dx||(o.flip?-1:1),ang=Math.atan2(d.dy,d.dx);
  const agora=()=>o.ref?{x:o.ref.rx,y:o.ref.ry,flip:m?m.x<o.ref.rx:o.ref.flip}:o;

  // Com o monstro do golpe, as flechas vão nele; sem ele, para a frente.
  const alvo=m?{x:m.x,y:m.y-20}:null,cx=m?m.x:o.x+d.dx*128,cy=m?m.y:o.y+d.dy*128;
  if(k==='f'){const sol=A.solta(.45,'alto');G.depois(sol,()=>A.sobe(agora()));for(let j=0;j<3;j++)for(let n=0;n<9;n++){const a=n*2.4+j,r=20*Math.sqrt(n);if((n+j)%3)A.chuva(cx+r*Math.cos(a),cy+r*Math.sin(a),sol+.1+j*.36+n*.014,s)}return}
  return G.depois(A.solta(.45),()=>{
   const b=A.boca(agora()),mira=alvo?Math.atan2(alvo.y-b.y,alvo.x-b.x):ang,longe=alvo?Math.max(40,Math.hypot(alvo.x-b.x,alvo.y-b.y)):170;
   if(k==='a')return A.flecha(b,{x:b.x+Math.cos(mira)*longe,y:b.y+Math.sin(mira)*longe},Math.max(.12,.5*longe/170));
   if(k==='r')A.folhas(b,d);
   const fan=k==='r';for(let j=fan?-2:0;j<=(fan?2:0);j++){const a=mira+j*.26,l=j?Math.max(longe,170):longe;A.tiro(b,{x:b.x+Math.cos(a)*l,y:b.y+Math.sin(a)*l},Math.max(.1,.31*l/170),k==='q')}
  })
 }
 fx(k==='f'?'quake':k==='r'?'shield':o.id==='dwarf'?'smash':'cut',o,.52,{tone,theta})
}
return {FRAGIL,fragilizar,cleave,insideFan,tick,cast,custom,book,draw,front,npc,bait,basic,tune,clear,reset,remote,fx,monge}
})();
