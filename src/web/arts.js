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
 r:S('Fornalha',20,12,'A armadura fica em brasa durante a proteção e o chão cospe lava nas oito casas ao redor.','Cura 12% da vida · −66% de dano por 4 s · 90% de dano em 1 SQM','d-forja'),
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
 e:S('Furacão de fogo',22,7,'Solta da mão um furacão de fogo que persegue o alvo e queima quem estiver em volta. Se o alvo cai, ele vai para o inimigo mais perto.','5 × 30% de dano · raio de 1 SQM · até 7 SQMs','p-furacao'),
 r:S('Sopro do dragão',40,13,'Baforada em leque na direção do alvo. Bom para quem vem em fila atrás de você.','275% do poder mágico · leque de 5 SQMs','p-sopro'),
 f:S('Chuva de meteoros',50,20,'Meteoros caem sobre o alvo e sobre quem estiver perto dele. O chão fica queimando por 3 s.','320% de dano · raio de 2 SQMs · 35% a cada 0,7 s no chão','p-meteoro')},
 monk:{
 q:S('Onda de Chi',12,4,'Estoca o cajado envolto em energia azul e atinge todos os inimigos na linha à frente.','185% de dano · linha de 3 SQMs','line'),
 e:S('Golpe Duplo',0,0,'Passiva. A cada três ataques básicos que acertam, desfere dois golpes rápidos no mesmo alvo. Os golpes extras não ativam a passiva.','2 × 100% de dano · sem custo de mana','wind'),
 r:S('Cajado Celeste',30,16,'O cajado se acende em azul. Durante 8 s, você ataca 25% mais rápido e soma 15 pontos percentuais à chance de crítico.','+25% de velocidade de ataque · +15 p.p. de crítico · dura 8 s','line'),
 f:S('Mil Estocadas',45,22,'Dispara sete estocadas seguidas na linha à frente. Todas acertam como golpe crítico.','7 × 60% de dano crítico · linha de 3 SQMs','line')},
 clerig:{
 q:S('Lança de luz',14,4,'Dispara uma centelha que chama um feixe do céu sobre o alvo. Parte da luz volta e cura a Clériga.','185% do poder mágico · cura 4% da vida · até 7 SQMs','s-lanca'),
 e:S('Prece de cura',26,9,'Ergue o cajado e cura a Clériga e os aliados da party por perto. Quem você escolheu curar recebe de mais longe.','Cura 18% da vida máxima · até 4 SQMs · escolhido até 7 SQMs','s-prece'),
 r:S('Solo sagrado',38,14,'Acende luzes sagradas ao redor por 5 s. A cura fixa do equipamento é dividida entre os cinco pulsos. Aliados recebem cura e inimigos queimam.','Cura 3% da vida por segundo · 45% de dano por segundo · raio de 2 SQMs','s-solo'),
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
function custoMana(k,base){return base>0?Math.round((base+Math.round(((typeof p!=='undefined'&&p)?p.maxmp:0)*(PARTE_DA_MANA[k]||0)))*(window.RPPets?.custo()??1)):0}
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
const valid=m=>m&&!m.dead&&!m.passive&&(!m.cfg.front||Frontier.locate(p)?.id===m.cfg.zone);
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
  const reach=id.startsWith('w_satyr')?7:({'q_maestro':5,'w_witch':6,'w_watcher':6,'w_eye':6,'w_medusa':6,'w_skull':5,'w_drake':5,'w_dragon':5,'w_imp':5,'w_demon':5,'w_rainha':5,fly:5,inf_diabrete:5,inf_cranio:4,inf_olho:5,inf_anciao:4,pg_inchado:3,pg_putrido:3,inf_cabeca:4,inf_vela:5,inf_cranio_azul:4,inf_arvore:5,inf_krampus:4,inf_caldeirao:5,d_dilo:5,d_rex:2,cp_pavio:4,ea_draco:4,nx_cuspidor:4,cp_sineiro:2,ea_mordran:2,nx_baltor:2})[window.RP_VARIANTES?.[id]==='w_skull'?'w_skull':id]||1;
  if(c.basico){c.skills=[{name:c.golpe+(c.range>1?' · '+c.range+' SQMs':''),type:c.range>1?'bolt':'contact'}];continue} // hunts.json: o alcance já veio de lá, e só há o ataque básico
  c.range=reach;
  // Os seis chefes e seus Ecos usam as três habilidades de FRONTIERS.
  if(c.boss)continue;
  if(c.front&&reach>1){
   const arrow=id.startsWith('w_satyr'),fire=c.kind==='fire',toxic=c.kind==='poison';
   c.skills=[{name:(arrow?'Flecha':fire?'Brasa':toxic?'Veneno':'Orbe arcano')+' · '+reach+' SQMs',type:'bolt'},{name:arrow?'Salva tripla':fire?'Meteoro':toxic?'Nuvem tóxica':'Fenda astral',type:'rain'}]
  }
  if(/^w_satyr[123]$/.test(id))c.skills[0].name=({w_satyr1:'Faísca verde',w_satyr2:'Raio violeta',w_satyr3:'Melodia encantada'})[id]+' · 7 SQMs';
  const longe={cp_pavio:['Fogo fúnebre','Pavio que cai'],ea_draco:['Jato de sal','Coluna de sal'],nx_cuspidor:['Cuspe de praga','Chuva de praga']}[id];if(longe){c.skills[0].name=longe[0]+' · 4 SQMs';c.skills[1].name=longe[1]}
  if(id==='w_eye')c.skills=[{name:'Raio ocular · 6 SQMs',type:'bolt'},{name:'Pulso ocular',type:'rain'}];
  if(c.front&&reach===1&&RPBestiary.moves[id])c.skills=RPBestiary.moves[id].map(name=>({name,type:'contact'}));
  else if(c.front&&reach===1)c.skills=[{name:id==='w_harpy'?'Garras cortantes':'Corte frontal',type:'arc'}];
 }
}
tune();
let events=[];
function later(delay,fn){const k=habAtual;events.push({owner:p,t:worldTime+delay,fn:k?()=>comGrau(k,fn):fn})}
// Pontos de habilidade (graus.sql no servidor): 1 a cada 5 níveis; Q, E, R e F vão do grau 1 ao 10. Cada grau soma 6% ao que a habilidade faz:
// dano (baseDamage, em rpg-system.js), cura (heal da Clériga, fornalha do Anão) ou duração (proteções e buffs). `habAtual` é a tecla da habilidade
// que está acontecendo agora; os agendadores (later aqui, na Clériga e nos magos) guardam a tecla para o golpe atrasado contar o grau certo.
let habAtual=null;
const LIBERA={q:1,e:5,r:15,f:20};
function grau(k){return Math.max(1,Math.min(10,(p?.graus?.[k]|0)||1))}
function grausGastos(){return ['q','e','r','f'].reduce((a,k)=>a+grau(k)-1,0)}
function pontosLivres(){return window.RPVarkhun?.preparo()?0:p?Math.floor(p.level/5)-grausGastos():0}
function podeAprender(k){return !!p&&!p.dead&&pontosLivres()>0&&grau(k)<10&&p.level>=LIBERA[k]}
function fatorGrau(k=habAtual){return k&&LIBERA[k]?1+.06*(grau(k)-1):1}
function comGrau(k,fn){const a=habAtual;habAtual=k;try{return fn()}finally{habAtual=a}}
// O que o grau melhora em cada habilidade (só para o texto; o efeito vem de onde ela tira o número).
const DURACAO={'monk.r':1,'glad.e':1,'mage.e':1,'viking.q':1,'viking.e':1},CURA={'clerig.e':1},MISTO={'dwarf.r':1};
function efeitoGrau(id,k){const c=id+'.'+k;return CURA[c]?'cura':DURACAO[c]?'duração':MISTO[c]?'dano e cura':c==='monk.f'?'dano crítico':'dano'}
function aprender(k){
 if(!podeAprender(k)){notify(p.level<LIBERA[k]?'Habilidade liberada no nível '+LIBERA[k]+'.':grau(k)>=10?'Grau máximo.':'Sem pontos de habilidade.');return}
 const ok=()=>{const s=book[p.id]?.[k];notify((s?.name||k.toUpperCase())+' · grau '+grau(k));window.RPSom?.ui?.('ok');const dica=document.getElementById('rp-art-info');if(dica)dica.hidden=true;updateUI()};
 if(!window.RPWorld?.live()){p.graus={...(p.graus||{}),[k]:grau(k)+1};ok();return}
 RPWorld.doing('aprender',{tecla:k}).then(r=>{if(r.erro)notify(Armory.problem(r.erro));else ok()},()=>notify('Sem resposta do servidor. Tente de novo.'))
}
window.RPGrau={grau,pontos:pontosLivres,gastos:grausGastos,pode:podeAprender,fator:fatorGrau,com:comGrau,atual:()=>habAtual,efeito:efeitoGrau,aprender,libera:LIBERA};
// O desenho de cada golpe fica em efeitos.js (RPArte).
function hit(v,n,stun=0,forca=1){
 if(!valid(v))return;
 damageMob(v,n);
 if(stun&&!v.dead){v.stun=Math.max(v.stun||0,worldTime+stun);v.bite=v.wind=null;v.pendingHit=0;RPLuta.estado(v,'t',stun)}
 RPArte.bate(p.id,v,forca,p)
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
 const MAX=5,PASSO=.06;let alvo=null,pilha=0,ate=0,par=false;
 const fator=()=>(1+PASSO*MAX)/(1+PASSO*pilha);
 function ritmo(m){
  if(m!==alvo||worldTime>ate){alvo=m;pilha=0}else if(pilha<MAX){pilha++;if(pilha===MAX)float(p.x,p.y-58,'Ritmo do Mestre','#8fe3ff')}
  ate=worldTime+4;return fator()/(p.corAte>worldTime?1.25:1)
 }
 const alterna=()=>(par=!par);
 const acumulos=()=>worldTime>ate?0:pilha;
 const em=(o,d,v)=>{const dx=v.gx-o.gx,dy=v.gy-o.gy,n=Math.hypot(d.dx,d.dy)||1,ao=(dx*d.dx+dy*d.dy)/n,lado=Math.abs(dx*d.dy-dy*d.dx)/n;return ao>=.9&&ao<=3.1&&lado<.6};
 const celula=o=>({gx:Math.floor(o.x/32),gy:Math.floor(o.y/32)});
 // Só o impacto de um básico válido alimenta a sequência. Os extras não chamam attack().
 function basico(h){
  const m=h.m,geracao=m.wGeneration
  window.RPWorld?.basicoMonge?.()
  RPArte.bate('monk',m,.8,p)
  const dupla=p.level>=LIBERA.e&&(p.sequencia=(p.sequencia||0)+1)>=3
  if(dupla)p.sequencia=0
  damageMob(m,h.damage)
  if(!dupla||m.dead||p.dead)return
  const pode=()=>!p.dead&&!p.step&&valid(m)&&m.wGeneration===geracao&&D(p,m)<=h.range&&clear(p,m)&&!Frontier.sheltered(p)
  const dano=h.damage*fatorGrau('e')
  p.samLock=Math.max(p.samLock||0,worldTime+.26)
  p.nextAtk=Math.max(p.nextAtk,worldTime+.27)
  p.duplaAte=worldTime+.26
  float(p.x,p.y-47,'Golpe Duplo','#82e9ff')
  for(let i=0;i<2;i++){
   later(.055+i*.12,()=>{
    if(!pode())return
    face(p,m.x-p.x,m.y-p.y)
    action(p,i?'attack':'attack2',.145)
    window.RPSom?.combat?.basic({...h,at:worldTime+.05,damage:dano})
   })
   later(.105+i*.12,()=>{
    if(!pode())return
    RPArte.bate('monk',m,.8,p)
    damageMob(m,dano)
   })
  }
 }
 function usa(k,o,d){
  // Os desenhos ficam em efeitos.js → monk.
  if(k==='q'){action(p,'sopro',.72);RPArte.monk.q(p,d);later(.34,()=>area(o,v=>em(celula(o),d,v),1.85))}
  else if(k==='r'){
   p.corAte=worldTime+8*fatorGrau('r')
   float(p.x,p.y-48,'Cajado Celeste','#70deff')
   RPArte.monk.acende(p)
  }
  else if(k==='f'){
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
  else if(k==='r'){if(o.ref)o.ref.corAte=worldTime+8;RPArte.monk.acende(o)}
  else if(k==='f')for(let j=0;j<7;j++)events.push({owner:p,t:worldTime+j*.12,fn:()=>RPArte.monk.f(o,d,j)})
 }
 return {ritmo,alterna,acumulos,usa,mostra,basico}
})();
function provoca(m,seg){
 m.tauntUntil=worldTime+seg;m.taunter=p;RPLuta.estado(m,'p',seg);if(window.RPWorld?.mirror(m))return;
 m.aggro=true;m.nextPath=0;m.route=[];m.wind=m.bite=null;m.pendingHit=0;m.actionEnd=worldTime
}
function shout(o){
 RPArte.glad.e(p);
 guard(3);let count=0;
 for(const m of monsters){
  if(D(o,m)>5||!valid(m)||!clear(o,m))continue;
  // Monstro que a tela de um aliado controla também é provocado: quem controla recebe o aviso e o manda para cá.
  provoca(m,5);
  RPArte.alerta(m,.3);count++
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
   for(const v of monsters){if(!valid(v)||D(alvo,v)>1||!clear(alvo,v))continue;hit(v,baseDamage()*1.35,0,1);if(!valid(v))continue;
    provoca(v,3);RPArte.alerta(v);num++}
   if(num)float(p.x,p.y-53,'Provocação · '+num,'#ffcf74')})
 }
 const ANEL=n=>{const l=[];for(let x=-n;x<=n;x++)for(let y=-n;y<=n;y++)if(Math.max(Math.abs(x),Math.abs(y))===n)l.push([x,y]);return l};
 const casas=(o,n)=>ANEL(n).map(([x,y])=>center(o.gx+x,o.gy+y)).filter(c=>walkable(c.gx,c.gy)&&clear(o,c));
 function fornalha(o,visual){
  G().dwarf.r(visual||p,visual?4:4*fatorGrau('r'),casas(o,1).filter((c,i)=>i%2===0||!visual));if(visual)return;guard(4);
  const cura=Math.min(p.maxhp-p.hp,RPMales.cura(Math.round(p.maxhp*.12*fatorGrau())));p.hp+=cura;float(p.x,p.y-45,'+'+paraCima(cura),'#86f6a3');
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
 if(p.id==='monk'&&k==='e')return false;
 const id=p.id,s=book[id]?.[k];if(!s||p.dead||paused||p.samDash||worldTime<(p.samLock||0)||worldTime<(p.cd[k]||0))return false;
 const gasto=custoMana(k,s.cost);if(p.mp<gasto){notify('Mana insuficiente');return false}
 const need=id==='monk'?k==='q'||k==='f'?3:0:id==='dwarf'&&k==='e'?5:id==='arch'?k==='r'?6:7:id==='sam'?3:id==='clerig'&&k==='q'||mago(id)&&!(id==='mage'&&k==='e')&&!(id==='pyro'&&k==='r')?7:0;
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
 // Para a tela dos aliados: de onde saiu, o lugar mirado e a direção (luta-junta.js).
 {const a=m||alvo;p.mira={k,t:worldTime,o:{x:p.x,y:p.y},at:a?{x:a.x,y:a.y}:null,d}}
 if(m&&(id!=='clerig'||k==='q')){face(p,m.x-p.x,m.y-p.y);if(need)target=m}
 if(id==='clerig'){RPClerig.cast(k,m);log(s.name+' utilizada.','good');return true}
 if(mago(id)){const v=m&&D(p,m)<=aimRange?unit(p,m):null;RPMagos.cast(k,m,v&&(v.dx||v.dy)?v:p.facing&&(p.facing.dx||p.facing.dy)?p.facing:{dx:p.flip?-1:1,dy:0});log(s.name+' utilizada.','good');return true}
 if((k!=='e'||id==='dwarf')&&!((id==='monk'||id==='dwarf')&&k==='r'))action(p,id==='arch'&&k==='f'?'alto':'attack',id==='arch'?k==='f'?.45:.5:.46);
 RPFull.play(p,k);
 if(id==='monk')monge.usa(k,o,d);
 else if(id==='dwarf'){if(k==='q')martelo(o,d);else if(k==='e')pedregulho(o,at);else if(k==='r')fornalha(o);else erupcao(o)}
 else if(s===taunt)shout(o);
 else if(id==='sam'){
  // Cinco cortes, cada um de um lado, e a meia-lua que fecha a área com o último.
  for(let j=0;j<5;j++){
   RPArte.sam.corte(at,theta+j*2.4,.07+j*.15);
   later(.13+j*.15,()=>area(at,v=>radius(at,v,1.5),.75))
  }
  RPArte.sam.lua(at,d.dx||(p.flip?-1:1),.55)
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
     if(presa){p.marca={m:presa,ate:worldTime+8};RPArte.arch.marca(presa,8);float(presa.x,presa.y-52,'◎ Marcado','#ffd765');RPArte.arch.tiro(fim,{x:presa.x,y:presa.y-18},.12,false)}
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
   later(sol,()=>RPArte.arch.sobe(p));for(let j=0;j<3;j++)RPArte.arch.salva(at.x,at.y,sol+.45+j*.36,s);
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
  dash(p,d.dx,d.dy,3);const end=point(p);p.mira.at=end;if(D(o,end))p.fullRush={dx:o.x-end.x,dy:o.y-end.y};
  RPArte.glad.r(o,{...end,flip:p.flip},d);
  later(.2,()=>{shake(false);area(end,v=>front(end,d,v),1.45,1.2)})
 }else if(k==='r'){
  guard(5);RPArte.cent.r(p)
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
function bait(m,q=p){return m.taunter===q&&worldTime<m.tauntUntil}
// Casa livre encostada no jogador. Com o box cheio, os outros esperam na segunda fila.
let lotadoEm=-1;const lotados=new Map();
function cercado(q=p){
 if(lotadoEm!==worldTime){lotadoEm=worldTime;lotados.clear()}
 if(!lotados.has(q)){let l=true;for(let dx=-1;dx<=1&&l;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&walkable(q.gx+dx,q.gy+dy)&&!occupied(q.gx+dx,q.gy+dy,p)){l=false;break}lotados.set(q,l)}
 return lotados.get(q)
}
// Movimento no estilo Tibia: persegue, cerca ou foge com pouca vida. Atirador para no alcance e fecha a box. Anda mesmo com o golpe em curso.
// q: quem ele enfrenta, este herói ou o de outro jogador (luta-junta.js).
function mover(m,d,reach,q=p){
 if(m.step||m.cfg.boss&&m.wind||m.puxadoAte>worldTime)return;
 const passo=(gx,gy,dx,dy)=>canStep(m,gx,gy,dx,dy),ir=v=>!!v&&startStep(m,v[0],v[1],ligeiro(m)),ve=a=>clear(a,q);
 if(!bait(m,q)&&m.hp<m.maxhp*(Tatica.FOGE[m.id]||0)){if(d<7)ir(Tatica.recuar({m,alvo:q,passo,casa:m.home}));return}
 if(d>reach||!clear(m,q)){
  if(d===2&&reach===1&&cercado(q))return;
  if(worldTime>=(m.nextPath||0)){m.route=pathfind(m,q,clear(m,q)?reach:1,true);m.nextPath=worldTime+(m.route.length?.3:.9)}
  if(m.route?.length){if(m.id==='kob'&&d===2&&!(m.fullDash>worldTime))m.fullDash=worldTime+.32;follow(m,m.route,ligeiro(m))}
  return
 }
 m.route=[];
 if(m.bite||worldTime<(m.danca||0))return;
 if(reach>1){
  ir(Tatica.fechar({m,alvo:q,passo,ve,outros:monsters.filter(o=>o!==m&&!o.dead&&!o.passive&&o.aggro&&D(o,q)<=5)}));
  m.danca=worldTime+.5+Math.random()*.7;return
 }
 if(m.danca)ir(Tatica.rodear({m,alvo:q,passo,casa:m.home,sorte:Math.random()}));
 m.danca=worldTime+2.2+Math.random()*3
}
// O golpe chega. Cada jogo fere só o próprio herói; no dos outros aparece a marca. A cópia (monstro que outra tela controla) dá uma casa a mais
// de folga, porque o lugar dela aqui é o de um instante atrás.
function resolve(m){
 const b=m.bite,q=b.quem||p,eu=q===p,folga=b.copia?1:0;m.bite=null;m.bateu=worldTime;RPBestiary.finish(m);if(m.id==='kob'&&m.fullAttack)m.fullAttack.committed=true;
 if(b.melee){
  // O monstro para para bater (26/12/2026): não corre mais atrás do herói com o golpe armado. Em troca, um passo para trás não evita o dano; dois, sim.
  const acerta=!b.longe&&!q.dead&&D(m,q)<=2+folga&&clear(m,q);
  if(acerta&&eu)RPLuta.fere(b,()=>{m.laser=!!b.laser;damagePlayer(m.cfg.dmg,m)});
  RPArte.mob.bate(m,b,acerta)
 }else{
  // O tiro comum segue o alvo. Só a área marcada no chão dá para evitar, e ela pega quem estiver dentro, não só quem levou a mira.
  if(!b.big&&!b.longe)b.at=point(q);
  const dentro=o=>!o.dead&&radius(b.at,o,1.45)&&clear(b.o,o),acerta=b.big?dentro(q):!b.longe&&!q.dead&&D(m,q)<=m.cfg.range+3+folga&&clear(m,q);
  RPArte.mob.bate(m,b,acerta);
  if(b.big?dentro(p):acerta&&eu)RPLuta.fere(b,()=>{m.laser=!!b.laser;damagePlayer(m.cfg.dmg*(b.big?1.32:1),m)})
 }
}
// Quanto dura e quando solta cada golpe. corta: segundos que já passaram quando o aviso chegou de outra tela.
function ritmo(m,seq,d,o,at,big,corta=0){
 const r=m.cfg.range,melee=r===1,native=RPBestiary.start(m,seq,d,worldTime-corta),archer=m.id.startsWith('w_satyr');
 const wind=native?native.contact:m.id==='kob'?RPFull.monster(m,seq):melee?(m.id==='w_harpy'?.24:m.cfg.boss?.44:.31):big?.51:.27;
 if(corta&&!native&&m.id==='kob'&&m.fullAttack)m.fullAttack.start-=corta;
 action(m,RAW[m.id]?.anims?.attack2&&seq%2?'attack2':'attack',native?native.dur:m.id==='kob'?m.fullAttack.dur:Math.max(.5,wind+.22));
 if(corta){m.actionStart-=corta;m.actionEnd-=corta}
 return {native,wind,travel:melee?0:big&&!archer?.52:Math.hypot(m.x-at.x,m.y-at.y)/(archer?390:290),
  // Laser do Ciclope (o segundo ataque, que sai do olho): a chance de quebrar a armadura é três vezes a do golpe comum (males.js, males.json → laser).
  laser:native?.k==='attack2'&&m.id.startsWith('w_cyclops')}
}
function npc(m,dt,q=RPLuta.alvo(m)){
 const d=D(m,q),r=m.cfg.range,melee=r===1;
 if(m.stun>worldTime||m.dead||q.dead||m.passive){m.bite=null;return}
 const reach=bait(m,q)?1:Math.min(r,m.cfg.mantem||Tatica.MANTEM[m.id]||1);
 if(m.bite){
  if(worldTime>=m.bite.end)resolve(m);
  return
 }
 if(!m.aggro&&d<=(m.cfg.boss?7:Tatica.visao(m.cfg))&&clear(m,q))m.aggro=true;
 if(!m.aggro||RPBestiary.awaken(m))return;
 if(m.bateu>worldTime-.16)return;// o golpe acabou de cair: fica no lugar mais um instante
 mover(m,d,reach,q);
 // Só bate parado: o passo termina na velocidade dele (o último décimo de segundo já pode levantar a arma).
 if(m.step&&m.step.duration-m.step.elapsed>.1)return;
 if(worldTime<m.nextAtk||worldTime<m.actionEnd&&m.action!=='hurt'||D(m,q)>r||!clear(m,q))return;
 face(m,q.x-m.x,q.y-m.y);
 const o=point(m),at=point(q),seq=m.seq||0;m.seq=seq+1;
 const big=!melee&&!m.cfg.basico&&seq%3===2,{native,wind,travel,laser}=ritmo(m,seq,d,o,at,big),dur=wind+travel;
 m.bite={end:worldTime+dur,o,d:unit(o,at),at,melee,big,laser,quem:q};window.RPSom?.combat?.enemy(m,wind,native?.k);m.nextAtk=worldTime+Math.max(dur+.49,m.cfg.cadencia||(m.cfg.boss?1.37:1.72));
 // Desenho do golpe em efeitos-feras.js (RPArte.mob). A área do golpe forte acende no chão e dá para evitar.
 RPArte.mob.comeca(m,m.bite,wind,travel);
 m.bite.dito=true;RPLuta.anuncia(m,0,seq,o,at,wind,travel,(big?1:0)+(laser?2:0),q)
}
// O mesmo golpe, avisado pela tela que controla o monstro. vento e voo são os de lá; corta desconta o tempo da viagem do aviso.
function repeteGolpe(m,{seq,o,at,vento,voo,corta,big,laser,quem,longe,prova}){
 const melee=m.cfg.range===1,q=quem;m.seq=seq+1;face(m,at.x-o.x,at.y-o.y);
 const {native}=ritmo(m,seq,tileDistance(o,at),o,at,big,corta);
 // O corte come primeiro a espera e depois o voo.
 const w=Math.max(.04,vento-corta),v=Math.max(0,voo-Math.max(0,corta-vento+.04));
 m.bite={end:worldTime+w+v,o,d:unit(o,at),at,melee,big,laser,quem:q,copia:true,longe,prova};
 window.RPSom?.combat?.enemy(m,w,native?.k);m.nextAtk=worldTime+Math.max(w+v+.49,m.cfg.cadencia||(m.cfg.boss?1.37:1.72));
 RPArte.mob.comeca(m,m.bite,w,v)
}
const update0=update;
update=function(dt){update0(dt);tick()};
function tick(){
 const due=events.filter(e=>worldTime>=e.t);
 events=events.filter(e=>worldTime<e.t&&e.owner===p);
 for(const e of due)if(e.owner===p&&!p.dead)e.fn();
};
function reset(){events=[];if(p){p.sequencia=0;p.duplaAte=0;p.corAte=0}for(const m of monsters){m.taunter=null;m.tauntUntil=0;m.bite=null}}
const choose=selectClass;selectClass=function(...args){reset();const v=choose(...args);tune();return v};
window.addEventListener('rp-hunt-travel',reset);
// `m`: o monstro que o aliado atacou (vem no golpe). Vira o aliado para ele antes de desenhar.
// Alvo que anda: o tiro do aliado segue o monstro até acertar, como o tiro do próprio jogador.
const segueAlvo=(m,dy)=>({get x(){return m.x},get y(){return m.y+dy}});
// o.de, o.mira: de onde saiu e o lugar que o aliado mirou (luta-junta.js). Sem eles (jogo antigo), vale o palpite de antes.
// o.tracked: o efeito que acompanha o corpo segue o aliado. Sem isso a redoma e o brilho ficavam parados no ar quando ele andava.
function remote(k,o,m){
 if(m&&!m.dead&&!o.de){o.flip=m.x<o.x;o.facing=dir8(m.x-o.x,m.y-o.y)}
 // Golpe básico de perto: a marca da arma no monstro, na hora em que ela encosta.
 if(k==='a'&&['glad','cent','dwarf','sam','monk'].includes(o.id)){if(m&&!m.dead){const de={x:o.x,y:o.y};RPArte.depois(.16,()=>{if(!m.dead)RPArte.bate(o.id,m,.8,de)})}return}
 if(o.id==='monk')return monge.mostra(k,o);
 if(o.id==='clerig')return RPClerig.show(k,o,m);
 if(mago(o.id))return RPMagos.show(k,o,m);
 if(o.id==='dwarf'){
  const u=o.de||o,d=o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0},c=center(Math.floor(u.x/32),Math.floor(u.y/32)),eu={x:u.x,y:u.y,flip:o.flip};
  return k==='q'?martelo(c,d,eu):k==='e'?pedregulho(c,o.mira?o.mira:m?{x:m.x,y:m.y}:{x:o.x+d.dx*112,y:o.y+d.dy*112},eu):k==='r'?fornalha(c,o):erupcao(c,eu)
 }
 if(k!=='a'&&(o.id==='glad'||o.id==='cent')){
  const G=RPArte,d=o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0};
  if(k==='e')return G.glad.e(o);if(k==='q')return G[o.id].q(o,d);
  if(o.id==='glad'){if(k==='r')return G.glad.r(o.de||{x:o.x-d.dx*96,y:o.y-d.dy*96},o.mira?{...o.mira,flip:o.flip}:o,d);for(let i=0;i<3;i++)G.depois(i*.33,()=>G.glad.f(o,i));return}
  if(k==='r')return G.cent.r(o);
  const u=o.de||o,c=center(Math.floor(u.x/32),Math.floor(u.y/32));return G.cent.f([1,2,3,4].map(i=>center(c.gx+d.dx*i,c.gy+d.dy*i)),d)
 }
 if(o.id==='arch'){
  // Outro arqueiro: a pose dele dura .45 s (world-online.js); a flecha sai do arco dele quando a corda solta, de onde ele estiver.
  const A=RPArte.arch,G=RPArte,d=o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0},s=d.dx||(o.flip?-1:1),ang=Math.atan2(d.dy,d.dx);
  const agora=()=>o.ref?{x:o.ref.rx,y:o.ref.ry,flip:m?m.x<o.ref.rx:o.ref.flip}:o;

  // Com o monstro do golpe, as flechas vão nele; sem ele, para a frente.
  const alvo=m?{x:m.x,y:m.y-20}:o.mira?{x:o.mira.x,y:o.mira.y-20}:null,cx=o.mira?o.mira.x:m?m.x:o.x+d.dx*128,cy=o.mira?o.mira.y:m?m.y:o.y+d.dy*128;
  if(k==='f'){const sol=A.solta(.45,'alto');G.depois(sol,()=>A.sobe(agora()));for(let j=0;j<3;j++)A.salva(cx,cy,sol+.45+j*.36,s);for(let j=0;j<3;j++)for(let n=0;n<9;n++){const a=n*2.4+j,r=20*Math.sqrt(n);if((n+j)%3)A.chuva(cx+r*Math.cos(a),cy+r*Math.sin(a),sol+.1+j*.36+n*.014,s)}return}
  return G.depois(A.solta(.45),()=>{
   if(m&&!m.dead&&alvo){alvo.x=m.x;alvo.y=m.y-20}
   const b=A.boca(agora()),mira=alvo?Math.atan2(alvo.y-b.y,alvo.x-b.x):ang,longe=alvo?Math.max(40,Math.hypot(alvo.x-b.x,alvo.y-b.y)):170;
   if(k==='a')return A.flecha(b,{x:b.x+Math.cos(mira)*longe,y:b.y+Math.sin(mira)*longe},Math.max(.12,.5*longe/170));
   if(k==='r')A.folhas(b,d);
   const fan=k==='r';for(let j=fan?-2:0;j<=(fan?2:0);j++){const a=mira+j*.26,l=j?Math.max(longe,170):longe;A.tiro(b,{x:b.x+Math.cos(a)*l,y:b.y+Math.sin(a)*l},Math.max(.1,.31*l/170),k==='q'||k==='e')}
  })
 }
 // Outro samurai: os mesmos golpes, sem dano.
 if(o.id==='sam'){
  const S=RPArte.sam,u=o.de||o,d=o.facing&&(o.facing.dx||o.facing.dy)?o.facing:{dx:o.flip?-1:1,dy:0},eu={x:u.x,y:u.y,flip:o.flip,ref:o.ref};
  if(k==='q')return S.q(eu,d);if(k==='e')return S.e(o.ref||eu,d);
  if(k==='r')return S.r(eu,d,[1,2,3,4,5].map(i=>({x:u.x+d.dx*32*i,y:u.y+d.dy*32*i})),.065);
  const at=o.mira?o.mira:m?{x:m.x,y:m.y}:{x:o.x+d.dx*64,y:o.y+d.dy*64},ang=Math.atan2(d.dy,d.dx);for(let j=0;j<5;j++)S.corte(at,ang+j*2.4,.07+j*.15);S.lua(at,d.dx||(o.flip?-1:1),.55)
 }
}
// Casas livres a até r de um ponto: a área que o golpe forte de um monstro vai pegar.
function casasEm(o,r){const l=[];for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){const c=center(o.gx+x,o.gy+y);if(Math.hypot(x,y)<=r+.001&&walkable(c.gx,c.gy))l.push(c)}return l}
return {segueAlvo,cleave,insideFan,tick,cast,custom,book,front,npc,resolve,repeteGolpe,bait,tune,clear,reset,remote,casasEm,monge}
})();
// @include luta-junta.js
