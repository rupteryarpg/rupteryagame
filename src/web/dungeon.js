// Dungeons. Uma entrada abre num lugar sorteado de cada hunt (o servidor escolhe lugar, hora e raridade) e leva a um andar só do jogador, ou da
// party dele. Quatro andares, sempre da esquerda para a direita, só com elites e, no fundo, o chefe e um baú.
// `rar`, a raridade, já aparece na entrada: 1 Comum, 2 Incomum, 3 Rara e 4 Épica. Ela é o grau de elite de todos os andares (Branco, Azul, Vermelho e Premier)
// e, na Épica, o chefe tem mais vida e bate mais (G.chefeEpico). O baú do fim é da mesma raridade.
// Abre no nível G.nivelMin. Os monstros são os mesmos para todos: `nv` (do servidor) é o nível mais alto entre os que entraram, e G.niveis diz a parte
// dele em cada andar, em % (o último é o chefe). Se alguém mais forte chega depois, eles sobem ali mesmo (sobe). `np` é quantos entraram: em dois ou em
// três, os monstros batem mais e pagam mais XP e ouro (G.party, uma lista por gente, sozinho primeiro).
// Regras em dungeon.json (o mesmo arquivo vai para o servidor: servidor/dungeon.sql). Aqui fica só o que se vê e se clica.
//  · zonas 'dg0' a 'dg11': os andares 21 a 32 do mundo, vazios até alguém entrar (povoa)
//  · dungeon de teste (contas do menu DEV, servidor/dev-dungeon.sql): `testes()` lista todas as deste arquivo e `testar` abre a entrada de uma delas ao lado
//    do herói, no mapa em que ele estiver. A party vê e entra junto. `teste` na entrada e na corrida: não paga nada
//  · desenha: a entrada no cenário, o baú e o que falta neles · tique: painel, botão e janela · servidor: o `dg` de cada sincronização
const RPDungeon=window.RPDungeon=(()=>{
 const G=/* @json dungeon.json */null,T=32,COR=['','#f3fbff','#56adff','#ff636c','#ffd24a'],GRAU=['','Branco','Azul','Vermelho','Premier']
 // Nome e cor de cada raridade (as cores são as das peças).
 const RAR=['','Dungeon Comum','Dungeon Incomum','Dungeon Rara','Dungeon Épica'],CORRAR=['','#c2c7d1','#6cd39c','#65b2ff','#be95fa'],rarDe=o=>o?.rar||1
 const ARTE=typeof LATERAL_ENTRADAS==='object'?LATERAL_ENTRADAS:{},img={}
 // Mapa de quest (quests.json) usa os mesmos andares reservados, com bichos, cenas e nomes próprios: quests.js cuida do que é só dela.
 // `w`: nesta entrada veio um dos mundos das rupturas (dungeon.json → visita), com nome, cenas e chefe dele. O resto é de dungeon: grau por andar, saque e baú.
 const visitas=[],visita=w=>visitas[w]??=(()=>{const v=G.visita.mundos[w],q=RPQuests.G.mapas[v.mapaQuest];return {nome:q.nome,tema:q.tema,cenas:q.cenas,especies:v.especies,premier:v.premier,mundo:Object.keys(RPRuptura.G.mundos).find(k=>RPRuptura.G.mundos[k].mapaQuest===v.mapaQuest)}})()
 const mapaDe=(id,w)=>w!=null&&G.mapas[id]&&G.visita.mundos[w]?visita(w):G.mapas[id]||window.RPQuests?.G.mapas[id]||window.RPRuptura?.mapaDe(id)
 let entrada=null,corrida=null,pedindo=false,indo=null,aberto=null,saindo=0,avisada=''
 const L=G.linhas,meio=n=>L[n]+2
 // A mesma regra do mundo inteiro (pedido do dono, 25/12/2026): a ponta direita avança, a esquerda volta.
 const PASSAGENS=[0,1,2].flatMap(n=>[{x:63,y0:L[n],para:[3,meio(n+1)]},{x:0,y0:L[n+1],para:[60,meio(n)]}])
 for(let v=0;v<G.vagas;v++)Lateral.zonas['dg'+v]={passo:4,chegada:[3,meio(0)],vagas:[],passagens:PASSAGENS,faixas:L.map((y0,n)=>({y0,x0:0,x1:63,cena:'',nome:'Andar '+(n+1)}))}
 // Andares que entram no mundo depois dos mapas (montaMundo, em game.js).
 const andares=Array.from({length:G.vagas},(_,v)=>({key:'dg'+v,name:'Dungeon',area:'',level:'',floor:'Dungeon',hint:''}))
 const zona=i=>i>=G.area&&i<G.area+G.vagas?Frontier.special[i]:null
 const aqui=()=>zona(Frontier.huntAt(p)?.id)
 const andar=o=>{const z=zona(Frontier.huntAt(o)?.id);return z?L.indexOf(Lateral.faixa(z,o).y0):-1}
 // Quantos elites restam por andar e se o Premier vive: quem conta é o servidor, que vê o andar inteiro.
 const vivos=n=>corrida?.vivos?.[n]??0,premierCaiu=()=>corrida?.premier===false
 const mm=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
 const erros={fechada:'A entrada já fechou.',longe:'Chegue mais perto da entrada.',longe_bau:'Chegue mais perto do baú.',ja_foi:'Este herói já explorou esta dungeon. Espere a próxima entrada abrir.',cheias:'Todas as dungeons estão ocupadas. Tente de novo em instantes.',offline:'Sem conexão com o servidor.',acabou:'A dungeon acabou.',sem_permissao:'O servidor só aceita isso da conta do dono.',dentro:'Saia daqui primeiro: a entrada só abre numa hunt ou na cidade.',casa:'Saia de casa primeiro: a entrada só abre numa hunt ou na cidade.',premier:'O chefe ainda guarda o baú.',vazio:'Você já abriu este baú.',fora:'A dungeon acabou.',nivel:'As dungeons abrem no nível '+G.nivelMin+'.'}
 // Cenas do tema: galeria nos três primeiros andares, covil no último. Cada andar é mais escuro e quente que o de cima.
 const TINTA=[null,'#d8d0e6','#c9a8a4',null]
 function cena(z,M){const tema=M.tema,f=Lateral.zonas[z.key].faixas,C=LateralCenas.CENAS,g='dg_'+tema;if(M.cenas){f.forEach((a,n)=>{a.cena=M.cenas[n];a.tinta=null});return f.map(a=>LateralCenas.carrega(a.cena))}f.forEach((a,n)=>{const k=g+(n===3?2:1);a.cena=C[k]?k:tema+(n===3?2:1);a.tinta=TINTA[n]});return f.map(a=>LateralCenas.carrega(a.cena))}
 const nivelDe=(nv,i)=>Math.round(nv*G.niveis[i%100===75?4:Math.floor(i%100/25)]/100) // igual a dungeon_nivel (servidor/dungeon-raridade.sql)
 // Quanto o golpe do chefe passa do normal de um Premier: G.danoPremier traz o do nível mínimo e o de 30 níveis acima em diante.
 const golpePremier=nv=>{const [a,b]=G.danoPremier;return a+(b-a)*clamp((nv-G.nivelMin)/30,0,1)}
 // Premier que é chefe de verdade (cfg.boss) não recebe o grau de elites.js: a vida e o golpe do Premier entram aqui. No banco ele tem 1,25 vez a vida da
 // ficha, como todo bicho; na tela, chefe tem 1,4 (Ecos.balance).
 function chefePremier(b,nv,f){b.hp=Math.round(b.hp*5.5*1.25/1.4);b.dmg=Math.round(b.dmg*2.6*(b.golpe=f*golpePremier(nv))*(G.visita.golpe||1));Object.assign(b,G.visita.golpes);b.title=b.name;return b}
 const forca=np=>1+G.party.dano[clamp(np||1,1,G.party.max)-1]/100 // o dano a mais da party: só dano, a vida é a mesma
 const doNivel=(nv,np,rar)=>(id,i)=>{
  const b=Frontier.noNivel(id,nivelDe(nv,i)),fim=i%100===75,E=fim&&rar===4?G.chefeEpico:null,f=forca(np)*(E?.dano||1)
  if(E)b.hp=Math.round(b.hp*E.vida) // igual a dungeon_vida (servidor/dungeon-raridade.sql)
  if(fim&&b.boss)return chefePremier(b,nv,f)
  b.dmg=Math.round(b.dmg*(b.golpe=f*(fim?golpePremier(nv):1)));return b
 }
 // Chegou mais alguém: o andar inteiro passa a bater como pede o número de gente e, se ela for a mais alta, vai para o nível dela, sem mudar de lugar nem
 // de fração de vida.
 function sobe(v,nv,np,rar){const z=Frontier.special[G.area+v];z.level=String(nv);z.noNivel=doNivel(nv,np,rar);Frontier.renivelar(z);graus(z,rar)}
 const graus=(z,g)=>{for(const m of Frontier.everyMob())if(m.cfg.zone===z.id)Elites.assign(m,g&&m.index%100===75?4:g)}
 function povoa(v,mapa,nv,w,np,rar=1){
  const z=Frontier.special[G.area+v],M=mapaDe(mapa,w)
  z.name=M.nome;z.floor=M.quest?'Ruptura':'Dungeon';z.level=String(M.nivel||nv||G.nivelMin);z.tema=M.tema
  z.noNivel=M.evento?(id,i)=>RPRuptura.noNivel(id,i,nv):!M.quest&&nv?doNivel(nv,np,rar):null
  z.spawns=M.monstros?M.monstros.map(([i,k,x,y])=>[G.indice+v*100+i,k,x,y+z.base,Math.floor(i/25),86400]):G.lugares.map(([i,x,y])=>{const n=Math.floor(i/25),e=M.especies[n];return [G.indice+v*100+i,i===75?M.premier:e[i%25%e.length],x,y+z.base,n,86400]})
  z.kinds=[...new Set(z.spawns.map(s=>s[1]))];cena(z,M)
  Lateral.zonas[z.key].faixas.forEach((f,n)=>{f.nome=M.faixas?M.faixas[n]:'Andar '+(n+1)+' · '+(n===3?'Covil do chefe':rar===4?'Premier':'Elite '+GRAU[rar])})
  Frontier.repovoar(z)
  // O grau é fixo: já aparece antes de o servidor confirmar cada um.
  graus(z,M.quest?0:rar)
  if(M.evento)RPRuptura.adormece(z)
 }
 // Vai para a posição que o servidor já gravou. A sincronização seguinte só confirma.
 function vai(x,y,nome){Frontier.travel([Math.floor(x/T),Math.floor(y/T)],nome,true)}
 // Entra no andar que o servidor reservou: da entrada da dungeon ou da Cartógrafa (quests.js).
 function abre(d){const M=mapaDe(d.mapa,d.w),n=M.monstros?[0,1,2,3].map(a=>M.monstros.filter(q=>Math.floor(q[0]/25)===a).length):[8,8,8,4];corrida={...d,bau:!!d.teste,premier:!M.evento,vivos:M.evento?[0,0,0,0]:n};entrada=null;povoa(d.v,d.mapa,d.nv,d.w,d.np,rarDe(d));vai(d.x,d.y,M.nome)}
 // `muda`: troca de lugar que segura os pedidos de posição até acabar (RPWorld.passa), para quem sai da cidade.
 async function pede(acao,mais,muda){
  if(pedindo)return null;pedindo=true
  try{const q={acao,...mais},r=await(muda?RPWorld.passa('dungeon',q,muda):RPWorld.doing('dungeon',q));if(r.erro){notify(erros[r.erro]||'Não foi possível agora.');return null}return r}
  catch(e){notify('Sem resposta do servidor. Tente de novo.');return null}
  finally{pedindo=false}
 }
 async function entrar(){
  const T=entrada?.teste;fecha();const r=T?await pede('entrar',{teste:true,v:entrada.v},r=>abre(r.dungeon)):await pede('entrar');if(!r)return
  const d=r.dungeon;if(!T)abre(d)
  log('Você desceu para '+mapaDe(d.mapa,d.w).nome+'. '+RAR[rarDe(d)]+'.','bad')
 }
 async function sair(){
  if(casaFaltaDg())return
  const r=await pede('sair');if(!r)return
  corrida=null;saindo=worldTime+3;vai(r.x,r.y,Frontier.huntAt({gy:Math.floor(r.y/T)})?.name||'Praça Central')
 }
 // ---------- dungeon de teste ----------
 // Todas as de dungeon.json, sem repetir a que abre em mais de um mapa, e os mundos das rupturas que vêm nas dungeons.
 function testes(){
  const l=[],vistas=new Set()
  for(const id in G.mapas){const m=G.mapas[id],k=m.nome+'/'+m.premier;if(!vistas.has(k)){vistas.add(k);l.push({mapa:+id,nome:m.nome,premier:m.premier})}}
  G.visita.mundos.forEach((_,mundo)=>{const m=visita(mundo);l.push({mundo,nome:m.nome,premier:m.premier})})
  return l
 }
 async function testar(q){
  if(!p||p.dead)return false
  if(Frontier.huntAt(p)?.room||window.RPGvg?.active()){notify(erros.dentro);return false}
  const r=await pede('testar',{...(q.mundo!=null?{mundo:q.mundo}:{mapa:q.mapa}),raridade:q.raridade||1,lado:p.flip?-1:1});if(!r)return false
  servidor(r);return true
 }
 const casaFaltaDg=()=>{const s=rpEmBatalha();if(s)notify('Em batalha: espere '+s+' s sem levar golpe para sair');return s}
 async function bau(){
  const r=await pede('bau');if(!r)return
  if(corrida)corrida.bau=true
  const b=r.bau,nomes=(b.itens||[]).map(id=>rupteryaRPG.items.find(i=>i.id===id)?.name||RPJoias.nome(id))
  float(lugarBau().x,lugarBau().y-34,'+'+b.ouro+' ouro','#ffe398');window.RPSom?.fx?.('ouro',.9)
  notify('Baú do Premier: '+[...nomes,b.ouro.toLocaleString('pt-BR')+' de ouro','20 de Poeira Estelar'].join(', '))
  log('Baú do Premier: '+[...nomes,b.ouro.toLocaleString('pt-BR')+' de ouro','20 de Poeira Estelar'].join(', '),'good')
  window.rupteryaRPG.received?.({...b,criatura:M()?.premier},p)
 }
 const M=()=>corrida?mapaDe(corrida.mapa,corrida.w):null,daQuest=()=>!!M()?.quest,doEvento=()=>!!M()?.evento
 // Quem cuida do que é só daquele mapa: a Ruptura Ativa (rupturas.js) ou as quests.
 const casa=()=>doEvento()?RPRuptura:RPQuests
 // ---------- sincronização ----------
 function servidor(r){
  const z=Frontier.huntAt(p),dg=r.dg
  if(zona(z?.id)){
   entrada=null
   if(dg?.fora){if(!saindo||worldTime>saindo){saindo=worldTime+5;notify(daQuest()?'A ruptura fechou.':'A dungeon acabou.');corrida=null;pede('sair').then(q=>q&&vai(q.x,q.y,'Praça Central'))}return}
   if(dg&&'v' in dg){if(!corrida||corrida.v!==dg.v||corrida.mapa!==dg.mapa||corrida.w!==dg.w||!z.spawns.length){corrida={...dg};if(z.id===G.area+dg.v)povoa(dg.v,dg.mapa,dg.nv,dg.w,dg.np,rarDe(dg))}else{const {nv,np}=corrida;Object.assign(corrida,dg);if((dg.nv!==nv||dg.np!==np)&&!mapaDe(dg.mapa,dg.w).quest)sobe(dg.v,dg.nv,dg.np,rarDe(dg))}if(dg.ev)RPRuptura.servidor(dg)}
   return
  }
  corrida=null;const M=dg?.teste?mapaDe(dg.mapa,dg.w):G.mapas[z?.id]&&mapaDe(z.id,dg?.w)
  if(!M||!dg||!('j' in dg)){entrada=null;return}
  if(!entrada||entrada.j!==dg.j||entrada.mapa!==z.id){
   entrada={...dg,mapa:z.id,M}
   const k=z.id+'/'+dg.j
   // A de teste diz a linha em que abriu (`y`), e não o trecho: ela cabe em qualquer mapa.
   if(dg.teste){entrada.f=1+Lateral.zonas[z.key].faixas.indexOf(Lateral.faixa(z,{gy:z.base+dg.y}));if(avisada!==k){avisada=k;notify(RAR[rarDe(dg)]+' de teste aberta aqui: '+M.nome);log(RAR[rarDe(dg)]+' de teste aberta em '+Lateral.zonas[z.key].faixas[entrada.f-1].nome+': '+M.nome+'. Ela não dá prêmio.','')}return}
   if(!dg.foi&&avisada!==k){avisada=k;const f=Lateral.zonas[z.key].faixas[dg.f-1];notify(RAR[rarDe(dg)]+' aberta em '+f.nome+': '+M.nome);log(RAR[rarDe(dg)]+' aberta em '+f.nome+': '+M.nome+'. Os monstros vêm no nível do mais alto da party.','good')}
  }else Object.assign(entrada,dg,{mapa:z.id}) // na de teste, `mapa` do servidor diz qual dungeon é, e não onde ela abriu
 }
 // ---------- desenho ----------
 function imagem(k){const a=ARTE[k];if(!a)return null;if(!img[k]){img[k]=new Image();img[k].src=a.src}return img[k].complete&&img[k].naturalWidth?img[k]:null}
 // A entrada de um mundo é a própria ruptura, aberta no meio da caçada: a mesma arte da praça (rupturas-arte.js), solta no ar.
 function fenda(c,x,yh,k,t){
  const A=RUPTURAS_ARTE[k];if(!A)return;img[k]??=Object.assign(new Image(),{src:A.src});if(!img[k].naturalWidth)return
  const y=yh+14,s=Math.round(Math.sin(t*1.7)*2);c.save();c.globalAlpha=.34;c.fillStyle='#0c0814';c.beginPath();c.ellipse(x,y+1,24,5,0,0,7);c.fill();c.restore()
  c.drawImage(img[k],Math.floor(t*9)%A.n*A.w,0,A.w,A.h,x-(A.w>>1),y-6-A.h+s,A.w,A.h);if(!entrada.foi)brilho(c,x,y-6-(A.h>>1)+s,70,RPRuptura.G.mundos[k].luz,t)
 }
 const xEntrada=()=>entrada.x*T+16
 function brilho(c,x,y,r,cor,t){const g=c.createRadialGradient(x,y,2,x,y,r);g.addColorStop(0,cor);g.addColorStop(1,'transparent');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.34+.12*Math.sin(t*2.1);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
 function placa(c,x,y,a,b,cor){c.font='12px Jersey,monospace';c.textAlign='center';c.lineWidth=2;c.strokeStyle='#1a1210';c.strokeText(a,x,y);c.fillStyle=cor;c.fillText(a,x,y);if(b){c.strokeText(b,x,y+10);c.fillStyle='#e8d9bd';c.fillText(b,x,y+10)}}
 // Em cima da entrada: a raridade na cor dela, o nome e quanto falta para fechar. Quem passa sabe o que o espera antes de entrar.
 function letreiro(c,x,y){
  const r=rarDe(entrada),cor=entrada.foi?'#b8ab98':CORRAR[r]
  placa(c,x,y-11,RAR[r]+(entrada.teste?' de teste':''),'',cor);placa(c,x,y,entrada.M.nome,entrada.foi?'Já explorada':'Fecha em '+mm(entrada.fim-agora()),entrada.foi?'#b8ab98':'#ffd98a')
 }
 function desenha(c,z,f,x0,yh,cx,cy,vw,vh,t){
  if(entrada&&entrada.mapa===z.id&&Lateral.zonas[z.key].faixas[entrada.f-1]===f){
   const x=x0+xEntrada();if(x+90<cx||x-90>cx+vw)return
   if(entrada.M.mundo){fenda(c,Math.round(x),yh,entrada.M.mundo,t);letreiro(c,Math.round(x),yh-82);return}
   const A=ARTE[entrada.M.porta],i=imagem(entrada.M.porta),y=yh+17 // o pé entra no chão: a copa e a cruz cabem na tela deitada
   if(i){const X=Math.round(x-A.w/2),q=Math.floor(t*8)%A.n;c.drawImage(i,q*A.w,0,A.w,A.h,X,y-A.h,A.w,A.h);if(A.luz&&!entrada.foi)brilho(c,X+A.luz[0],y-A.h+A.luz[1],A.luz[2],A.luz[3],t)}
   else{c.fillStyle='#120c12';c.beginPath();c.ellipse(x,y-26,30,34,0,Math.PI,0);c.rect(x-30,y-26,60,26);c.fill();brilho(c,x,y-24,46,'#c98a3a',t)}
   letreiro(c,Math.round(x),yh-70)
  }else if(corrida&&zona(z.id)&&daQuest())casa().desenha(c,z,Lateral.zonas[z.key].faixas.indexOf(f),x0,cx,vw,t)
  else if(corrida&&zona(z.id)&&f===Lateral.zonas[z.key].faixas[3]&&premierCaiu()){
   const l=lugarBau(),A=ARTE.bau,i=imagem('bau'),q=corrida.bau?1:0
   if(i)c.drawImage(i,q*A.w,0,A.w,A.h,Math.round(l.x-A.w/2),l.y-A.h,A.w,A.h)
   else{c.fillStyle='#6b3f22';c.fillRect(l.x-16,l.y-20,32,20);c.fillStyle='#ffd573';c.fillRect(l.x-16,l.y-13,32,2);c.fillRect(l.x-2,l.y-15,4,6)}
   if(!corrida.bau){brilho(c,l.x,l.y-12,40,'#ffcf5a',t);placa(c,l.x,l.y-34+Math.round(Math.sin(t*3)*2),'Baú do Premier','','#ffe08a')}
  }
 }
 // O canto do baú na arte do covil. O servidor confere a distância (servidor/sempre-para-a-direita.sql).
 const lugarBau=()=>{const z=aqui()||Frontier.special[G.area];return {x:1700,y:(z.base+L[3])*T+30}}
 // Para o mapa (M): a entrada aberta ou o baú à espera, em px do mundo.
 const marca=z=>entrada&&!entrada.foi&&entrada.mapa===z.id?{x:xEntrada(),y:(z.base+Lateral.zonas[z.key].faixas[entrada.f-1].y0)*T,nome:RAR[rarDe(entrada)]+' · '+entrada.M.nome}:corrida&&zona(z.id)&&!daQuest()&&premierCaiu()&&!corrida.bau?{...lugarBau(),nome:'Baú do Premier'}:null
 let relogio=0;const agora=()=>Date.now()+relogio
 // ---------- clique e janela ----------
 function alvo(o){
  naPorta=noAlvo(o);return naPorta||!!window.RPRuptura?.alvoDaPraca(o)
 }
 let naPorta=false // o último toque caiu na entrada de uma dungeon (na praça também há a porta da Ruptura Ativa)
 function noAlvo(o){
  if(entrada&&Frontier.huntAt(p)?.id===entrada.mapa&&!entrada.foi){const z=Frontier.huntAt(p),f=Lateral.zonas[z.key].faixas[entrada.f-1],yh=(z.base+f.y0)*T;return Lateral.faixa(z,p)===f&&Math.abs(o.x-xEntrada())<52&&o.y>yh-96&&o.y<yh+26}
  if(daQuest())return casa().alvo(o)
  if(corrida&&!corrida.bau&&andar(p)===3&&premierCaiu()){const l=lugarBau();return Math.abs(o.x-l.x)<26&&o.y>l.y-34&&o.y<l.y+10}
  return false
 }
 const pertoEntrada=()=>{if(!entrada||entrada.foi||!p||p.dead)return false;const z=Frontier.huntAt(p);return z?.id===entrada.mapa&&Lateral.faixa(z,p)===Lateral.zonas[z.key].faixas[entrada.f-1]&&Math.abs(p.gx-entrada.x)<=2&&p.gy-z.base-Lateral.faixa(z,p).y0<=3}
 const pertoBau=()=>corrida&&!daQuest()&&!corrida.bau&&andar(p)===3&&premierCaiu()&&Math.abs(p.x-lugarBau().x)<=80
 function clique(){
  if(!corrida&&Frontier.town(p)&&!naPorta)return RPRuptura.clique()
  if(daQuest()){const q=casa().ponto();if(!q)return;if(q.perto)return q.acao();indo={ate:worldTime+20,x:q.gx};Frontier.routeStep(center(q.gx,q.gy));return}
  if(pertoEntrada())return janela();if(pertoBau())return bau()
  const z=Frontier.huntAt(p),q=entrada?center(entrada.x,z.base+Lateral.faixa(z,p).y0+1):center(Math.floor(lugarBau().x/T),z.base+L[3]+1)
  indo={ate:worldTime+20,x:q.gx};Frontier.routeStep(q)
 }
 // Descer só com o andar limpo (o servidor confere). Subir é livre.
 function barra(o){
  const n=andar(o);if(n<0||n>2||o.gx!==63)return false
  if(doEvento()){if(RPRuptura.passa(n))return false;notify(RPRuptura.porque(n,vivos));return true}
  const q=vivos(n);if(!q)return false
  notify(daQuest()?(q===1?'Falta 1 inimigo para a passagem abrir':'Faltam '+q+' inimigos para a passagem abrir'):q===1?'Falta 1 elite neste andar para a descida abrir':'Faltam '+q+' elites neste andar para a descida abrir');return true
 }
 // A seta do chão fica apagada enquanto a passagem do andar não abre (lateral.js).
 const fechada=(z,f)=>{const n=zona(z.id)&&corrida?Lateral.zonas[z.key].faixas.indexOf(f):-1;return n>=0&&n<3&&(doEvento()?!RPRuptura.passa(n):vivos(n)>0)}
 const deParty=n=>Object.fromEntries(['dano','xp','ouro'].map(k=>[k,Math.round(G.party[k][n-1])])),DOIS=deParty(2),TRES=deParty(3)
 const el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e}
 function fecha(){aberto?.close();aberto=null}
 function janela(){
  if(aberto||!entrada||entrada.foi)return
  const M=entrada.M,d=el('dialog');d.id='rp-dg-janela';d.dataset.tema=M.tema;d.setAttribute('aria-label',M.nome)
  const nome=id=>MOB_TYPES[id]?.name||id
  const rar=rarDe(entrada),topo=el('header','');d.style.setProperty('--rar',CORRAR[rar]);topo.append(el('small','',RAR[rar]+(entrada.teste?' de teste':'')),el('h2','',M.nome),el('span','',window.RPWorld?.party?.()?'No nível do mais alto da party':'No seu nível: '+(entrada.teste?Math.max(p.level,G.nivelMin):p.level)));d.append(topo)
  const lista=el('ol','');for(let n=0;n<4;n++){const li=el('li','');li.style.setProperty('--g',COR[n===3?4:rar]);const quem=n===3?[M.premier]:[...new Set(M.especies[n])];li.append(el('i',''),el('b','',n===3?(rar===4?'Fundo · Chefe Premier':'Fundo · Chefe'):'Andar '+(n+1)+' · '+(rar===4?'Premier':'Elite '+GRAU[rar])),el('span','',quem.map(nome).join(', ')));lista.append(li)}
  d.append(lista)
  const loot=el('ul','dg-loot');for(const t of entrada.teste?['Não dá prêmio, XP nem ouro, e não conta para quest','Em dois, os monstros batem '+DOIS.dano+'% mais; em três, '+TRES.dano+'%','Quem está na sua party vê a entrada e vai junto','Os monstros não renascem. A descida abre com o andar limpo','Dá para repetir: abra outra pelo menu Dev']:['Saque e XP ×1,5, com o dobro da chance de peça rara','Em dois: '+DOIS.dano+'% mais dano dos monstros, '+DOIS.xp+'% mais XP e '+DOIS.ouro+'% mais ouro','Em três: '+TRES.dano+'% mais dano dos monstros, '+TRES.xp+'% mais XP e '+TRES.ouro+'% mais ouro','Baú do Premier: uma peça da sua classe, Rara ou melhor','Lendário e Mítico: só do chefe e do baú dele','Os monstros não renascem. A descida abre com o andar limpo','Uma ida por entrada, '+G.duracaoMin+' min. Quem está na sua party entra na mesma'])loot.append(el('li','',t));d.append(loot)
  const pe=el('footer',''),vai=el('button','dg-vai','Entrar'),nao=el('button','','Agora não'),r=el('small','','');vai.type=nao.type='button';vai.onclick=entrar;nao.onclick=fecha;pe.append(r,nao,vai);d.append(pe)
  d.onclose=()=>{d.remove();if(aberto===d)aberto=null};d.onclick=e=>{if(e.target===d)fecha()};d.conta=r
  document.body.append(d);aberto=d;d.showModal();vai.focus({preventScroll:true});d.scrollTop=0;conta()
 }
 const conta=()=>{if(aberto)aberto.conta.textContent='A entrada fecha em '+mm(entrada?entrada.fim-agora():0)}
 // ---------- painel ----------
 const botao=el('button','');botao.id='rp-dg';botao.type='button';botao.hidden=true;botao.onclick=()=>botao.acao?.()
 const painel=el('aside','');painel.id='rp-dg-info';painel.hidden=true;painel.setAttribute('aria-live','polite')
 document.querySelector('.arena-panel').append(botao,painel)
 let desenhado='';const prazo=()=>doEvento()?RPRuptura.relogio(corrida.fim):corrida.fim
 function tique(){
  if(typeof ready==='undefined'||!ready||!p||typeof Frontier==='undefined')return
  if(entrada&&agora()>=entrada.fim)entrada=null
  const z=aqui();let txt='',ac=null
  if(pertoEntrada()){txt='ENTRAR NA DUNGEON';ac=janela;if(indo){indo=null;janela()}}
  else if(pertoBau()){txt='ABRIR O BAÚ';ac=bau;if(indo){indo=null;bau()}}
  else if(!z&&window.RPRuptura?.podeEntrar()){txt='ENTRAR NA RUPTURA?';ac=RPRuptura.janela}
  else if(z&&daQuest()){const q=casa().ponto();if(q?.perto){txt=q.rotulo;ac=q.acao;if(indo){indo=null;q.acao()}}else if(casa().vencida()){txt='VOLTAR À CIDADE';ac=sair}}
  else if(z&&premierCaiu()){txt='VOLTAR AO MAPA';ac=sair}
  if(indo&&(worldTime>indo.ate||!path.length&&!p.step&&p.gx!==indo.x))indo=null
  if(aberto){if(!entrada||p.dead||!pertoEntrada())fecha();else conta()}
  if(botao.hidden!==!txt)botao.hidden=!txt;if(txt&&botao.textContent!==txt)botao.textContent=txt;botao.acao=ac
  const n=z&&corrida?andar(p):-1;const some=n<0||n===3&&(daQuest()||M()?.mundo)&&!premierCaiu()&&document.body.classList.contains('rp-com-chefe');if(painel.hidden!==some)painel.hidden=some // a barra do chefe já diz o nome dele e como escapar: nada fica em cima dela
  if(n<0){desenhado='';return}
  const q=vivos(n),k=[n,q,Math.ceil((prazo()-agora())/1000),premierCaiu(),corrida.bau,corrida.solto,daQuest()&&casa().objetivo(n,vivos)].join('/');if(k===desenhado)return;desenhado=k
  const pips=el('span','dg-pips');for(let a=0;a<4;a++){const i=el('i',a===n?'aqui':doEvento()?RPRuptura.limpo(a)?'limpo':'':vivos(a)?'':'limpo');i.style.setProperty('--g',COR[daQuest()?a+1:a===3?4:rarDe(corrida)]);i.title=daQuest()?M().faixas[a]:a===3?'Covil do chefe':'Andar '+(a+1);pips.append(i)}
  if(daQuest()){const [txt,ok]=casa().objetivo(n,vivos);painel.replaceChildren(el('b','',M().faixas[n]),pips,el('span','dg-estado'+(ok?' livre':''),txt),el('time','',mm(prazo()-agora())));return}
  const estado=n===3?(premierCaiu()?(corrida.teste?'Vencida · sem prêmio':corrida.bau?'Dungeon vencida':'O baú abriu!'):'Derrote o chefe'):q?(q===1?'Falta 1 elite':'Faltam '+q+' elites'):'Descida aberta →'
  painel.style.setProperty('--rar',CORRAR[rarDe(corrida)]);painel.replaceChildren(el('small','dg-rar',RAR[rarDe(corrida)]),el('b','',n===3?'Covil':'Andar '+(n+1)),pips,el('span','dg-estado'+(q?'':' livre'),estado),el('time','',mm(corrida.fim-agora())))
 }
 setInterval(tique,200)
 window.addEventListener('rp-hunt-travel',()=>{indo=null;fecha()})
 // Sopro grave que sai da entrada aberta (audio.js → fontes).
 const sons=(z,f)=>entrada&&!entrada.foi&&entrada.mapa===z.id&&Lateral.zonas[z.key].faixas[entrada.f-1]===f?[['dg',xEntrada(),380,.9]]:[]
 return {G,RAR,CORRAR,andares,zona,fechada,abre,testes,testar,nome:(id,w)=>mapaDe(id,w)?.nome,agora,daQuest,sons,marca,alvo,clique,barra,desenha,servidor:r=>{if(r.agora)relogio=r.agora-Date.now();servidor(r)},estado:()=>({entrada,corrida,andar:p?andar(p):-1}),janela,entrar,sair,bau,povoa,vivos}
})();
