// Dungeons. Uma entrada abre num lugar sorteado de cada hunt (o servidor escolhe lugar e hora) e leva a um andar só do jogador, ou da
// party dele. Quatro andares, sempre da esquerda para a direita: Elite Branco, Azul, Vermelho e, no fundo, o Premier e um baú.
// Abre no nível G.nivelMin. Cada herói enfrenta os monstros no nível com que entrou (`nv`, do servidor), somado ao degrau do andar (G.degraus; o
// último é o Premier). Numa party, cada um luta no seu: a vida do monstro é uma fração, a mesma para todos.
// Regras em dungeon.json (o mesmo arquivo vai para o servidor: servidor/dungeon.sql). Aqui fica só o que se vê e se clica.
//  · zonas 'dg0' a 'dg11': os andares 21 a 32 do mundo, vazios até alguém entrar (povoa)
//  · dungeon de teste (contas do menu DEV, servidor/dev-dungeon.sql): `testes()` lista todas as deste arquivo e `testar` abre a entrada de uma delas ao lado
//    do herói, no mapa em que ele estiver. A party vê e entra junto. `teste` na entrada e na corrida: não paga nada, e o baú só mostra a abertura
//  · desenha: a entrada no cenário, o baú e o que falta neles · tique: painel, botão e janela · servidor: o `dg` de cada sincronização
const RPDungeon=window.RPDungeon=(()=>{
 const G=/* @json dungeon.json */null,T=32,GRAU=['','Branco','Azul','Vermelho','Premier'],COR=['','#f3fbff','#56adff','#ff636c','#ffd24a']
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
 const erros={fechada:'A entrada já fechou.',longe:'Chegue mais perto da entrada.',longe_bau:'Chegue mais perto do baú.',ja_foi:'Este herói já explorou esta dungeon. Espere a próxima entrada abrir.',cheias:'Todas as dungeons estão ocupadas. Tente de novo em instantes.',offline:'Sem conexão com o servidor.',acabou:'A dungeon acabou.',sem_permissao:'O servidor só aceita isso da conta do dono.',dentro:'Saia daqui primeiro: a entrada só abre numa hunt ou na cidade.',casa:'Saia de casa primeiro: a entrada só abre numa hunt ou na cidade.',premier:'O Premier ainda guarda o baú.',vazio:'Você já abriu este baú.',fora:'A dungeon acabou.',nivel:'As dungeons abrem no nível '+G.nivelMin+'.'}
 // Cenas do tema: galeria nos três primeiros andares, covil no último. Cada andar é mais escuro e quente que o de cima.
 const TINTA=[null,'#d8d0e6','#c9a8a4',null]
 function cena(z,M){const tema=M.tema,f=Lateral.zonas[z.key].faixas,C=LateralCenas.CENAS,g='dg_'+tema;if(M.cenas){f.forEach((a,n)=>{a.cena=M.cenas[n];a.tinta=null});return f.map(a=>LateralCenas.carrega(a.cena))}f.forEach((a,n)=>{const k=g+(n===3?2:1);a.cena=C[k]?k:tema+(n===3?2:1);a.tinta=TINTA[n]});return f.map(a=>LateralCenas.carrega(a.cena))}
 const degrau=i=>G.degraus[i%100===75?4:Math.floor(i%100/25)]
 // Quanto o golpe do Premier passa do normal de um Elite do grau dele: G.danoPremier traz o do nível mínimo e o de 30 níveis acima em diante.
 const golpePremier=nv=>{const [a,b]=G.danoPremier;return a+(b-a)*clamp((nv-G.nivelMin)/30,0,1)}
 // Premier que é chefe de verdade (cfg.boss) não recebe o grau de elites.js: a vida e o golpe do Premier entram aqui. No banco ele tem 1,25 vez a vida da
 // ficha, como todo bicho; na tela, chefe tem 1,4 (Ecos.balance).
 function chefePremier(b,nv){b.hp=Math.round(b.hp*5.5*1.25/1.4);b.dmg=Math.round(b.dmg*2.6*(b.golpe=golpePremier(nv))*(G.visita.golpe||1));Object.assign(b,G.visita.golpes);b.title=b.name;return b}
 function povoa(v,mapa,nv,w){
  const z=Frontier.special[G.area+v],M=mapaDe(mapa,w)
  z.name=M.nome;z.floor=M.quest?'Ruptura':'Dungeon';z.level=String(M.nivel||nv||G.nivelMin);z.tema=M.tema
  z.noNivel=M.evento?(id,i)=>RPRuptura.noNivel(id,i,nv):!M.quest&&nv?(id,i)=>{const b=Frontier.noNivel(id,nv+degrau(i));if(i%100===75&&b.boss)return chefePremier(b,nv);if(i%100===75)b.dmg=Math.round(b.dmg*(b.golpe=golpePremier(nv)));return b}:null
  z.spawns=M.monstros?M.monstros.map(([i,k,x,y])=>[G.indice+v*100+i,k,x,y+z.base,Math.floor(i/25),86400]):G.lugares.map(([i,x,y])=>{const n=Math.floor(i/25),e=M.especies[n];return [G.indice+v*100+i,i===75?M.premier:e[i%25%e.length],x,y+z.base,n,86400]})
  z.kinds=[...new Set(z.spawns.map(s=>s[1]))];cena(z,M)
  Lateral.zonas[z.key].faixas.forEach((f,n)=>{f.nome=M.faixas?M.faixas[n]:'Andar '+(n+1)+' · '+(n===3?'Covil do Premier':'Elite '+GRAU[n+1])})
  Frontier.repovoar(z)
  // O grau é fixo por andar: já aparece antes de o servidor confirmar cada um.
  for(const m of Frontier.everyMob())if(m.cfg.zone===z.id)Elites.assign(m,M.quest?0:grau(m.index))
  if(M.evento)RPRuptura.adormece(z)
 }
 const grau=i=>i%100===75?4:Math.min(3,1+Math.floor(i%100/25))
 // Vai para a posição que o servidor já gravou. A sincronização seguinte só confirma.
 function vai(x,y,nome){Frontier.travel([Math.floor(x/T),Math.floor(y/T)],nome,true)}
 // Entra no andar que o servidor reservou: da entrada da dungeon ou da Cartógrafa (quests.js).
 function abre(d){const M=mapaDe(d.mapa,d.w),n=M.monstros?[0,1,2,3].map(a=>M.monstros.filter(q=>Math.floor(q[0]/25)===a).length):[8,8,8,4];corrida={...d,bau:!!d.teste,premier:!M.evento,vivos:M.evento?[0,0,0,0]:n};entrada=null;povoa(d.v,d.mapa,d.nv,d.w);vai(d.x,d.y,M.nome)}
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
  log('Você desceu para '+mapaDe(d.mapa,d.w).nome+'. Todos aqui são elite.','bad')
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
  const r=await pede('testar',{...(q.mundo!=null?{mundo:q.mundo}:{mapa:q.mapa}),lado:p.flip?-1:1});if(!r)return false
  servidor(r);return true
 }
 const casaFaltaDg=()=>{const s=rpEmBatalha();if(s)notify('Em batalha: espere '+s+' s sem levar golpe para sair');return s}
 async function bau(){
  const run=corrida;if(!run||run.pedindoBau||abrindo())return
  if(run.teste)return mostraBau(run)
  // Enquanto a resposta não chega, o baú segue fechado na tela, mesmo que a sincronização já o dê como aberto.
  run.pedindoBau=true;const criatura=M()?.premier,r=await pede('bau');run.pedindoBau=false;if(!r)return
  run.bau=true;const b=r.bau,g=RPBauPremier.G.graus[b.grauBau]?b.grauBau:-1;run.abre={t:performance.now(),g}
  await espera(ESTOURA);revela(b,RPBauPremier.nome(g),criatura)
 }
 // A tampa sobe em pouco menos de um segundo (bau-premier.js); os prêmios saem quando a luz estoura.
 const ESTOURA=1140,espera=ms=>new Promise(k=>setTimeout(k,ms)),abrindo=()=>!!corrida?.abre&&performance.now()-corrida.abre.t<2400
 // O que veio já está na mochila: aqui cada nome sobe do baú, do mais comum ao mais raro, com tempo para o aviso das peças raras.
 async function revela(b,titulo,criatura){
  const l=lugarBau(),de=id=>Armory.book.get(id),nome=id=>de(id)?.name||RPJoias.nome(id),rank=id=>{const i=de(id);return i?.pet?9:i?.slot?i.rank+3:i?.rank||0},itens=[...b.itens||[]].sort((x,y)=>rank(x)-rank(y))
  const conta=new Map();for(const id of [...itens].reverse())conta.set(id,(conta.get(id)||0)+1)
  const nomes=[...conta].map(([id,n])=>(n>1?n+' × ':'')+nome(id)),fim=[b.ouro.toLocaleString('pt-BR')+' de ouro','20 de Poeira Estelar']
  float(l.x,l.y-34,'+'+b.ouro+' ouro','#ffe398');window.RPSom?.fx?.('ouro',.9)
  notify(titulo+': '+[...nomes.slice(0,3),...nomes.length>3?['mais '+(nomes.length-3)+(nomes.length>4?' itens':' item')]:[],...fim].join(', '))
  log(titulo+': '+[...nomes,...fim].join(', '),'good')
  const recebe=o=>window.rupteryaRPG.received?.({...b,itens:[],perdidos:[],depot:[],criatura,...o},l)
  for(const id of itens){
   const i=de(id);await espera(i?.slot&&i.rank>=4?1250:i?.rank>=3?650:300)
   recebe({itens:[id]});if(i?.slot)float(l.x,l.y-72,i.name,Armory.rarities[i.rank]?.color||'#ffe8bd')
  }
  if(b.perdidos?.length||b.depot?.length)recebe({perdidos:b.perdidos||[],depot:b.depot||[]})
 }
 // Dungeon de teste: abre um grau por toque, na ordem, só para ver. Nada é pedido ao servidor e nada é pago.
 function mostraBau(run){
  const D=RPBauPremier.G.graus,g=(run.visto||0)%D.length;run.visto=(run.visto||0)+1;run.abre={t:performance.now(),g}
  setTimeout(()=>{if(run!==corrida)return;window.RPSom?.fx?.('ouro',.9);notify(RPBauPremier.nome(g)+' · só para ver: valeria '+D[g].sorteios+(D[g].sorteios===1?' sorteio':' sorteios')+' de peça e de joia')},ESTOURA)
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
   if(dg&&'v' in dg){if(!corrida||corrida.v!==dg.v||corrida.mapa!==dg.mapa||corrida.w!==dg.w||!z.spawns.length){corrida={...dg};if(z.id===G.area+dg.v)povoa(dg.v,dg.mapa,dg.nv,dg.w)}else Object.assign(corrida,dg);if(dg.ev)RPRuptura.servidor(dg)}
   return
  }
  corrida=null;const M=dg?.teste?mapaDe(dg.mapa,dg.w):G.mapas[z?.id]&&mapaDe(z.id,dg?.w)
  if(!M||!dg||!('j' in dg)){entrada=null;return}
  if(!entrada||entrada.j!==dg.j||entrada.mapa!==z.id){
   entrada={...dg,mapa:z.id,M}
   const k=z.id+'/'+dg.j
   // A de teste diz a linha em que abriu (`y`), e não o trecho: ela cabe em qualquer mapa.
   if(dg.teste){entrada.f=1+Lateral.zonas[z.key].faixas.indexOf(Lateral.faixa(z,{gy:z.base+dg.y}));if(avisada!==k){avisada=k;notify('Dungeon de teste aberta aqui: '+M.nome);log('Dungeon de teste aberta em '+Lateral.zonas[z.key].faixas[entrada.f-1].nome+': '+M.nome+'. Ela não dá prêmio.','')}return}
   if(!dg.foi&&avisada!==k){avisada=k;const f=Lateral.zonas[z.key].faixas[dg.f-1];notify('Uma dungeon se abriu em '+f.nome+': '+M.nome);log('Dungeon aberta em '+f.nome+': '+M.nome+'. Os monstros vêm no seu nível.','good')}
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
 function desenha(c,z,f,x0,yh,cx,cy,vw,vh,t){
  if(entrada&&entrada.mapa===z.id&&Lateral.zonas[z.key].faixas[entrada.f-1]===f){
   const x=x0+xEntrada();if(x+90<cx||x-90>cx+vw)return
   if(entrada.M.mundo){fenda(c,Math.round(x),yh,entrada.M.mundo,t);placa(c,Math.round(x),yh-82,entrada.M.nome,entrada.foi?'Já explorada':(entrada.teste?'Dungeon de teste · fecha em ':'Dungeon · fecha em ')+mm(entrada.fim-agora()),entrada.foi?'#b8ab98':'#ffd98a');return}
   const A=ARTE[entrada.M.porta],i=imagem(entrada.M.porta),y=yh+17 // o pé entra no chão: a copa e a cruz cabem na tela deitada
   if(i){const X=Math.round(x-A.w/2),q=Math.floor(t*8)%A.n;c.drawImage(i,q*A.w,0,A.w,A.h,X,y-A.h,A.w,A.h);if(A.luz&&!entrada.foi)brilho(c,X+A.luz[0],y-A.h+A.luz[1],A.luz[2],A.luz[3],t)}
   else{c.fillStyle='#120c12';c.beginPath();c.ellipse(x,y-26,30,34,0,Math.PI,0);c.rect(x-30,y-26,60,26);c.fill();brilho(c,x,y-24,46,'#c98a3a',t)}
   placa(c,Math.round(x),yh-70,entrada.M.nome,entrada.foi?'Já explorada':(entrada.teste?'Dungeon de teste · fecha em ':'Dungeon · fecha em ')+mm(entrada.fim-agora()),entrada.foi?'#b8ab98':'#ffd98a')
  }else if(corrida&&zona(z.id)&&daQuest())casa().desenha(c,z,Lateral.zonas[z.key].faixas.indexOf(f),x0,cx,vw,t)
  else if(corrida&&zona(z.id)&&f===Lateral.zonas[z.key].faixas[3]&&premierCaiu()){
   // Voltou à dungeon com o baú já aberto: não se sabe mais o grau, e ele fica na luz do Comum.
   const l=lugarBau(),a=corrida.abre,aberto=a||corrida.bau&&!corrida.teste&&!corrida.pedindoBau,dt=a?(performance.now()-a.t)/1000:99
   RPBauPremier.desenha(c,l.x,l.y,aberto?Math.max(0,a?.g??0):-1,dt,t)
   if(!aberto)placa(c,l.x,l.y-42+Math.round(Math.sin(t*3)*2),'Baú do Premier','','#ffe08a')
   else if(a?.g>=0&&dt>.82&&dt<6)placa(c,l.x,l.y-64,RPBauPremier.nome(a.g),'',RPBauPremier.cores[a.g][0])
  }
 }
 // O canto do baú na arte do covil. O servidor confere a distância (servidor/sempre-para-a-direita.sql).
 const lugarBau=()=>{const z=aqui()||Frontier.special[G.area];return {x:1700,y:(z.base+L[3])*T+30}}
 // Para o mapa (M): a entrada aberta ou o baú à espera, em px do mundo.
 const marca=z=>entrada&&!entrada.foi&&entrada.mapa===z.id?{x:xEntrada(),y:(z.base+Lateral.zonas[z.key].faixas[entrada.f-1].y0)*T,nome:'Dungeon · '+entrada.M.nome}:corrida&&zona(z.id)&&!daQuest()&&premierCaiu()&&!corrida.bau?{...lugarBau(),nome:'Baú do Premier'}:null
 let relogio=0;const agora=()=>Date.now()+relogio
 // ---------- clique e janela ----------
 function alvo(o){
  naPorta=noAlvo(o);return naPorta||!!window.RPRuptura?.alvoDaPraca(o)
 }
 let naPorta=false // o último toque caiu na entrada de uma dungeon (na praça também há a porta da Ruptura Ativa)
 function noAlvo(o){
  if(entrada&&Frontier.huntAt(p)?.id===entrada.mapa&&!entrada.foi){const z=Frontier.huntAt(p),f=Lateral.zonas[z.key].faixas[entrada.f-1],yh=(z.base+f.y0)*T;return Lateral.faixa(z,p)===f&&Math.abs(o.x-xEntrada())<52&&o.y>yh-96&&o.y<yh+26}
  if(daQuest())return casa().alvo(o)
  if(temBau()&&andar(p)===3){const l=lugarBau();return Math.abs(o.x-l.x)<26&&o.y>l.y-40&&o.y<l.y+10}
  return false
 }
 const pertoEntrada=()=>{if(!entrada||entrada.foi||!p||p.dead)return false;const z=Frontier.huntAt(p);return z?.id===entrada.mapa&&Lateral.faixa(z,p)===Lateral.zonas[z.key].faixas[entrada.f-1]&&Math.abs(p.gx-entrada.x)<=2&&p.gy-z.base-Lateral.faixa(z,p).y0<=3}
 // Há baú para abrir: o que ainda não paguei ou, na dungeon de teste, sempre (só a abertura).
 const temBau=()=>!!corrida&&!daQuest()&&premierCaiu()&&!corrida.pedindoBau&&(!!corrida.teste||!corrida.bau)
 const pertoBau=()=>temBau()&&andar(p)===3&&Math.abs(p.x-lugarBau().x)<=80&&!abrindo()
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
 const el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e}
 function fecha(){aberto?.close();aberto=null}
 function janela(){
  if(aberto||!entrada||entrada.foi)return
  const M=entrada.M,d=el('dialog');d.id='rp-dg-janela';d.dataset.tema=M.tema;d.setAttribute('aria-label',M.nome)
  const nome=id=>MOB_TYPES[id]?.name||id
  const topo=el('header','');topo.append(el('small','',entrada.teste?'Dungeon de teste':'Dungeon'),el('h2','',M.nome),el('span','','No seu nível: '+(entrada.teste?Math.max(p.level,G.nivelMin):p.level)));d.append(topo)
  const lista=el('ol','');for(let n=0;n<4;n++){const li=el('li','');li.style.setProperty('--g',COR[n+1]);const quem=n===3?[M.premier]:[...new Set(M.especies[n])];li.append(el('i',''),el('b','',n===3?'Fundo · Premier':'Andar '+(n+1)+' · Elite '+GRAU[n+1]),el('span','',quem.map(nome).join(', ')));lista.append(li)}
  d.append(lista)
  const loot=el('ul','dg-loot');for(const t of entrada.teste?['Não dá prêmio, XP nem ouro, e não conta para quest','Quem está na sua party vê a entrada e vai junto','Os monstros não renascem. A descida abre com o andar limpo','Dá para repetir: abra outra pelo menu Dev']:['Saque e XP ×1,5, com o dobro da chance de peça rara','Baú do Premier, do Comum ao Épico: até '+Math.max(...RPBauPremier.G.graus.map(g=>g.sorteios))+' peças da sua classe, Raras ou melhores','Lendário e Mítico: só do Premier e do baú dele','Os monstros não renascem. A descida abre com o andar limpo','Uma ida por entrada, '+G.duracaoMin+' min. Quem está na sua party entra na mesma'])loot.append(el('li','',t));d.append(loot)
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
  else if(pertoBau()&&(indo||!(corrida.visto>=RPBauPremier.G.graus.length))){txt='ABRIR O BAÚ';ac=bau;if(indo){indo=null;bau()}}
  else if(!z&&window.RPRuptura?.podeEntrar()){txt='ENTRAR NA RUPTURA?';ac=RPRuptura.janela}
  else if(z&&daQuest()){const q=casa().ponto();if(q?.perto){txt=q.rotulo;ac=q.acao;if(indo){indo=null;q.acao()}}else if(casa().vencida()){txt='VOLTAR À CIDADE';ac=sair}}
  else if(z&&premierCaiu()){txt='VOLTAR AO MAPA';ac=sair}
  if(indo&&(worldTime>indo.ate||!path.length&&!p.step&&p.gx!==indo.x))indo=null
  if(aberto){if(!entrada||p.dead||!pertoEntrada())fecha();else conta()}
  if(botao.hidden!==!txt)botao.hidden=!txt;if(txt&&botao.textContent!==txt)botao.textContent=txt;botao.acao=ac
  const n=z&&corrida?andar(p):-1;const some=n<0||n===3&&(daQuest()||M()?.mundo)&&!premierCaiu()&&document.body.classList.contains('rp-com-chefe');if(painel.hidden!==some)painel.hidden=some // a barra do chefe já diz o nome dele e como escapar: nada fica em cima dela
  if(n<0){desenhado='';return}
  const q=vivos(n),k=[n,q,Math.ceil((prazo()-agora())/1000),premierCaiu(),corrida.bau,corrida.solto,daQuest()&&casa().objetivo(n,vivos)].join('/');if(k===desenhado)return;desenhado=k
  const pips=el('span','dg-pips');for(let a=0;a<4;a++){const i=el('i',a===n?'aqui':doEvento()?RPRuptura.limpo(a)?'limpo':'':vivos(a)?'':'limpo');i.style.setProperty('--g',COR[a+1]);i.title=daQuest()?M().faixas[a]:a===3?'Covil do Premier':'Andar '+(a+1);pips.append(i)}
  if(daQuest()){const [txt,ok]=casa().objetivo(n,vivos);painel.replaceChildren(el('b','',M().faixas[n]),pips,el('span','dg-estado'+(ok?' livre':''),txt),el('time','',mm(prazo()-agora())));return}
  const estado=n===3?(premierCaiu()?(corrida.teste?'Vencida · sem prêmio':corrida.bau?'Dungeon vencida':'O baú abriu!'):'Derrote o Premier'):q?(q===1?'Falta 1 elite':'Faltam '+q+' elites'):'Descida aberta →'
  painel.replaceChildren(el('b','',n===3?'Covil':'Andar '+(n+1)),pips,el('span','dg-estado'+(q?'':' livre'),estado),el('time','',mm(corrida.fim-agora())))
 }
 setInterval(tique,200)
 window.addEventListener('rp-hunt-travel',()=>{indo=null;fecha()})
 // Sopro grave que sai da entrada aberta (audio.js → fontes).
 const sons=(z,f)=>entrada&&!entrada.foi&&entrada.mapa===z.id&&Lateral.zonas[z.key].faixas[entrada.f-1]===f?[['dg',xEntrada(),380,.9]]:[]
 return {G,andares,zona,fechada,abre,testes,testar,nome:(id,w)=>mapaDe(id,w)?.nome,agora,daQuest,sons,marca,alvo,clique,barra,desenha,servidor:r=>{if(r.agora)relogio=r.agora-Date.now();servidor(r)},estado:()=>({entrada,corrida,andar:p?andar(p):-1}),janela,entrar,sair,bau,povoa,vivos}
})();
