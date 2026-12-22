// Visão lateral (side-scroller 60%): o mapa é uma faixa comprida que rola para os lados. O chão ocupa 60% da tela
// e o fundo (paredão, montanhas, céu) os 40% de cima. O herói continua andando por casas (SQM), como no resto do jogo:
// só mudam a forma do mapa (faixas de 5 linhas), a câmera e o desenho do cenário. Servidor, party, PvP e auto farm
// usam as mesmas casas de sempre.
//  · ZONAS: uma entrada por chave de andar. Cada faixa tem a linha do horizonte (y0), as colunas (x0 a x1) e a cena.
//  · nivel(): troca máscara, portas e vagas do andar pelos da faixa antes de syncMaps (game.js).
//  · camera(): horizonte a 40% da tela; em tela baixa (celular deitado) desce junto com o herói.
//  · desenha(): fundo em camadas, paredão, chão, moradores. frente(): o que passa por cima dos heróis.
// Arte em lateral-arte.js, 1 px da arte = 1 px do jogo: o herói (40 px) é a régua. Rocha de 1 casa
// = 32 px, monstro humano do mesmo tamanho. Não ampliar o cenário: em dobro o herói parecia pequeno demais.
const Lateral=(()=>{
 const T=32,LINHAS=5,ALTO=180,VISTA=290,{floor,round,max,min,abs,sin}=Math
 const VAGAS={
  legacy:[["w_rat",40,9],["w_rat",20,11],["w_rat",30,8],["w_rat",48,11],["w_rat",35,12],["w_rat",10,8],["w_rat",44,12],["w_rat",15,11],["w_rat",25,10],["w_rat",44,8],["w_rat",35,8],["w_rat",54,8],["w_rat",54,12],["w_rat",59,10],["w_rat",10,12],["w_rat",50,8],["w_rat",31,12],["w_rat",18,8],["w_rat",26,32],["w_rat",14,33],["w_rat",19,35],["w_rat",12,36],["w_rat",8,32],["w_rat",7,36],["w_rat_gigante",49,34],["w_rat_gigante",53,34],["w_rat_gigante",46,36],["w_rat_gigante",58,32],["w_rat_gigante",42,36],["w_rat_gigante",37,36],["w_rat_gigante",23,35],["w_rat_gigante",35,32],["w_rat_gigante",31,33],["w_rat_gigante",46,32],["w_rat_gigante",57,36],["w_rat_gigante",42,32]],
  bosque:[["liz",15,8],["liz",24,10],["liz",34,9],["liz",39,11],["liz",44,10],["liz",29,8],["liz",18,12],["liz",11,9],["liz",8,12],["liz",30,12],["liz",19,8],["liz",14,12],["liz",26,12],["kob",58,8],["kob",49,9],["kob",53,11],["kob",47,12],["kob",59,12],["liz",15,34],["liz",20,32],["liz",24,33],["liz",11,33],["liz",19,36],["kob",34,33],["kob",32,36],["kob",40,35],["kob",51,36],["kob",29,32],["kob",44,32],["kob",27,36],["kob",57,33],["kob",51,32],["kob",59,36],["kob",46,35],["kob",38,32],["kob",55,36]],
  olimpo:[["w_harpy",9,8],["w_harpy",33,8],["w_harpy",24,9],["w_harpy",39,11],["w_harpy",12,10],["w_harpy",17,12],["w_harpy",29,12],["w_harpy",29,8],["w_harpy",35,11],["w_harpy",19,9],["w_harpy",9,12],["w_satyr",52,10],["w_satyr",55,12],["w_satyr",44,9],["w_satyr",59,9],["w_satyr",46,12],["w_satyr",37,8],["w_satyr",55,8],["w_satyr",26,32],["w_satyr",17,33],["w_satyr",11,34],["w_satyr",8,32],["w_satyr",22,33],["w_satyr",15,36],["w_satyr3",48,33],["w_satyr3",41,33],["w_satyr3",57,34],["w_satyr3",36,34],["w_satyr3",51,35],["w_satyr3",20,36],["w_satyr3",32,34],["w_satyr3",45,35],["w_satyr3",25,36],["w_satyr3",53,32],["w_satyr3",29,36],["w_satyr3",39,36]],
  estige:[["w_skeleton",18,11],["w_skeleton",20,8],["w_skeleton",24,12],["w_skeleton",12,11],["w_skeleton",26,9],["w_skeleton",15,8],["w_skeleton",10,8],["w_skull",42,12],["w_skull",39,8],["w_skull",29,11],["w_skull",33,10],["w_skull",36,12],["w_skull",44,9],["w_watcher",56,8],["w_watcher",48,12],["w_watcher",55,12],["w_watcher",52,8],["w_watcher",48,8],["w_watcher",23,32],["w_watcher",12,32],["w_watcher",21,35],["w_watcher",14,36],["w_orc",27,32],["w_orc",41,33],["w_orc",29,35],["w_orc",36,33],["w_orc",33,36],["w_orc",25,36],["w_orc",44,35],["w_witch",50,33],["w_witch",57,35],["w_witch",52,36],["w_witch",38,36],["w_witch",59,32],["w_witch",54,33],["w_witch",48,36]],
  hades:[["inf_condenado",26,9],["inf_condenado",19,10],["inf_condenado",9,10],["inf_condenado",16,8],["inf_condenado",13,12],["inf_condenado",22,12],["inf_condenado",22,8],["inf_diabrete",34,9],["inf_diabrete",38,12],["inf_diabrete",30,10],["inf_diabrete",44,8],["inf_diabrete",40,9],["inf_diabrete",42,12],["inf_cranio",57,8],["inf_cranio",56,12],["inf_cranio",53,9],["inf_cranio",47,10],["inf_cranio",51,12],["inf_olho",19,36],["inf_olho",23,32],["inf_olho",7,36],["inf_olho",17,33],["inf_olho",14,36],["inf_olho",11,34],["inf_ardente",37,34],["inf_ardente",31,36],["inf_ardente",42,34],["inf_ardente",29,32],["inf_ardente",25,35],["inf_ardente",34,32],["inf_ardente",44,36],["inf_anciao",54,33],["inf_anciao",59,32],["inf_anciao",50,33],["inf_anciao",59,36],["inf_anciao",46,33]]}
 const hunt=(passo,vaga0,cena,nomes,vagas)=>({passo,vaga0,chegada:[3,10],faixas:nomes.map((nome,i)=>({y0:i?32:8,x0:0,x1:63,cena:cena+(i+1),nome})),
  passagens:[{x:63,y0:8,para:[2,34]},{x:0,y0:32,para:[61,10]}],vagas:vagas.map(([k,x,y])=>({k:'rpg_'+k,x,y,count:1,radius:0,seconds:30}))})
 const ZONAS={
  // Casa do jogador: base inicial, zona segura. Os moradores ficam na linha do fundo, cada um com a própria mesa (já vem na arte deles).
  inicial:{passo:1,chegada:[32,24],faixas:[{y0:21,x0:24,x1:39,cena:'casa',nome:'Casa'}],vagas:[],
   moradores:[{id:'w_blacksmith',x:26},{id:'w_alchemist',x:30},{id:'w_enchanter',x:34},{id:'w_hunt',x:38,arte:'huge'}]},
  // Hunts: dois trechos cada, sem portal: andar até o fim da faixa passa para o trecho vizinho. A volta para casa é pelo botão
  // IR PARA CASA. A chegada fica na ponta esquerda do primeiro. `vaga0` é o primeiro índice das vagas no servidor: os mapas
  // vistos de cima continuam com as deles, porque a versão anterior do jogo ainda as usa.
  legacy:hunt(3,15000,'cursed',['Alameda das Velas','Fundo do Cemitério'],VAGAS.legacy),
  bosque:hunt(0,15100,'bosque',['Clareira de Sylvaren','Raízes Antigas'],VAGAS.bosque),
  olimpo:hunt(3,15200,'altheon',['Jardins de Altheon','Templo Suspenso'],VAGAS.olimpo),
  estige:hunt(4,15300,'nerethis',['Margens do Estige','Cripta Submersa'],VAGAS.estige),
  hades:hunt(4,10000,'vorgath',['Portões de Vorgath','Campos de Lava'],VAGAS.hades)
 }
 const img={},api={zonas:ZONAS,linhas:LINHAS}
 api.pronto=Promise.all(Object.entries(LATERAL_ARTE).map(async([k,src])=>{const i=new Image();i.src=src;await i.decode();img[k]=i})).then(()=>{api.ok=true}).catch(e=>console.error('Lateral',e))
 const de=z=>z&&ZONAS[z.key]||null
 api.de=z=>!!de(z)
 // Faixa em que a linha local y (0 a 47) cai; fora de todas, a mais próxima.
 function faixa(z,y){const Z=de(z);return Z.faixas.find(f=>y>=f.y0&&y<f.y0+LINHAS)||Z.faixas.slice().sort((a,b)=>abs(a.y0+2-y)-abs(b.y0+2-y))[0]}
 api.faixa=(z,o)=>faixa(z,(o.gy??floor(o.y/T))-z.base)
 const ocupado=(Z,x,y)=>Z.moradores?.some(m=>y===Z.faixas[0].y0&&abs(x-m.x)<=1)
 const livre=(Z,x,y)=>Z.faixas.some(f=>y>=f.y0&&y<f.y0+LINHAS&&x>=f.x0&&x<=f.x1)&&!ocupado(Z,x,y)
 // Dados do andar no formato que syncMaps espera (os mesmos campos do editor).
 api.nivel=m=>{const Z=ZONAS[m.key];if(!Z)return m
  return {...m,mask:Array.from({length:48},(_,y)=>Array.from({length:64},(_,x)=>livre(Z,x,y)?'0':'1').join('')),
   doors:(Z.passagens||[]).flatMap(q=>Array.from({length:LINHAS},(_,i)=>[q.x,q.y0+i,m.key,...q.para])),spawns:Z.vagas,ground:Array(3072).fill(Z.passo),fires:[],point:Z.chegada,homes:[]}}
 api.niveis=levels=>levels.map(api.nivel)
 // Moradores da casa: cada comerciante ganha um ponto de referência (como a antiga loja) para o clique e para os testes.
 api.moradores=hosts=>{const Z=ZONAS.inicial,y=Z.faixas[0].y0
  for(const m of Z.moradores){const h=hosts.find(h=>h.id===m.id);if(h){h.x=m.x;h.y=y;h.rua=false;h.building={id:'lt-'+m.id,x:m.x,y,w:0,h:0,lateral:true}}}}
 // Clique ou aproximação: devolve o morador perto do ponto.
 api.alvo=(o,z,hosts)=>{const Z=de(z);if(!Z?.moradores)return null
  const yh=(z.base+Z.faixas[0].y0)*T
  for(const m of Z.moradores){const x=m.x*T+16;if(abs(o.x-x)<=46&&o.y>=yh-60&&o.y<=yh+34)return hosts.find(h=>h.id===m.id)}
  return null}
 // Altura do que se vê, em pixels do jogo: mais perto que na visão de cima, para o herói não ficar pequeno.
 // Em tela em pé, garante 9 casas de largura.
 api.escala=(larg,alt,zoom)=>max(VISTA/alt,290/larg)*100/min(180,max(90,zoom))
 // Onde a câmera deve ficar: horizonte a 40% da altura. Se o chão não couber nos 60% de baixo, desce com o herói.
 api.camera=(z,foco,vw,vh)=>{const f=api.faixa(z,foco),yh=(z.base+f.y0)*T,x0=f.x0*T,x1=(f.x1+1)*T
  const cima=yh-round(vh*.4),baixo=yh+LINHAS*T+14-vh
  const y=(baixo<=cima?cima:max(cima,min(baixo,foco.y-round(vh*.64))))+max(0,min(30,foco.y-yh-88)) // nas linhas da frente sobe um pouco: a barra de habilidades não cobre o herói
  // Folga nas pontas: os painéis da tela não cobrem quem está encostado na parede. No celular eles são maiores.
  const m=f.cena==='casa'?(document.body.classList.contains('rp-touch')?180:70):130,a=x0-m,b=x1-vw+m
  const x=a>b?(x0+x1-vw)/2:max(a,min(b,foco.x-vw/2))
  return {x,y,horizonte:yh}}
 const camadas=[['longe',.06,-8],['meio',.14,-4],['perto',.28,0]]
 function inferno(c,z,f,cx,cy,vw,vh,t){
  const yh=(z.base+f.y0)*T,n=Number(f.cena.slice(-1))
  c.fillStyle='#c83e04';c.fillRect(cx,cy,vw,max(0,yh-cy))
  // O céu e as montanhas: a linha 154 da camada fica no horizonte; cada camada anda numa fração da câmera.
  const topo=yh-154
  if(topo>cy){c.fillStyle='#c83e04';c.fillRect(cx,cy,vw,topo-cy)}
  for(let x=floor(cx/1024)*1024;x<cx+vw;x+=1024)c.drawImage(img.ceu,x,topo)
  for(const [k,fr,dy] of camadas){const base=cx*(1-fr);for(let x=base+floor((cx-base)/1024)*1024;x<cx+vw;x+=1024)c.drawImage(img[k],round(x),topo+dy)}
  // Paredão na linha do horizonte e chão (do horizonte para baixo). Abaixo do chão, rocha escura.
  c.fillStyle='#131116';c.fillRect(cx,yh+ALTO-2,vw,max(0,cy+vh-yh-ALTO+2))
  c.drawImage(img['chao'+n],f.x0*T,yh)
  const py=yh-128+6
  c.drawImage(img['parede'+n],f.x0*T,py)
  // Depois das pontas o cenário continua e some no escuro.
  const e0=f.x0*T,e1=(f.x1+1)*T
  for(const [e,s,ax] of [[e0,-1,e0-2048],[e1,1,e1]])if(s<0?cx<e:cx+vw>e){
   c.drawImage(img['chao'+n],ax,yh);c.drawImage(img['parede'+n],ax,py)
   const g=c.createLinearGradient(e,0,e+s*150,0);g.addColorStop(0,'#13111600');g.addColorStop(1,'#131116');c.fillStyle=g
   s<0?c.fillRect(cx,cy,e-cx,vh):c.fillRect(e,cy,cx+vw-e,vh)}
  const q=floor(t*8)%5
  for(const [x,y] of LATERAL_DADOS.quedas[n-1])c.drawImage(img.lava,q*32,0,32,128,f.x0*T+x,py+y,32,128)
  const g=floor(t*10)
  for(const [i,[x,y]] of LATERAL_DADOS.fogos[n-1].entries())c.drawImage(img.fogo,((g+i*2)%6)*32,0,32,32,f.x0*T+x-16,py+y-32,32,32)
 }
 function casa(c,z,f,cx,cy,vw,vh,t){
  const Z=de(z),yh=(z.base+f.y0)*T,x0=(f.x0+f.x1+1)*T/2-320
  c.fillStyle='#181820';c.fillRect(cx,cy,vw,vh)
  c.drawImage(img.casaParede,x0,yh-96)
  c.drawImage(img.casaChao,x0,yh)
  for(const m of Z.moradores){const id=m.arte||m.id;if(!imgs[id]?.idle)continue
   sprite(c,{id,x:m.x*T+16,y:yh+22,flip:!!m.flip,phase:m.x*.37},t);RPArte.morador?.(c,id,m.x*T+16,yh+22,t,m.x*.37,!!m.flip)}
  // Nome de cada morador sobre a cabeça, como as placas das lojas.
  c.font='bold 10px monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1c1410'
  for(const m of Z.moradores){const nome=MOB_TYPES[m.id]?.name;if(!nome)continue
   const x=m.x*T+16,y=yh-42;c.strokeText(nome,x,y);c.fillStyle='#f4db9d';c.fillText(nome,x,y)}
 }
 // Cenário da faixa onde o herói está. O contexto já vem deslocado pela câmera (coordenadas do mundo).
 api.desenha=(c,z,foco,cx,cy,vw,vh,t)=>{if(!api.ok)return
  const f=api.faixa(z,foco);c.save();c.imageSmoothingEnabled=false
  ;(f.cena==='casa'?casa:inferno)(c,z,f,cx,cy,vw,vh,t);c.restore()}
 // Por cima dos personagens: penumbra na borda de baixo, para o chão não acabar seco.
 api.frente=(c,z,foco,cx,cy,vw,vh)=>{if(!api.ok)return
  const f=api.faixa(z,foco),g=c.createLinearGradient(0,cy+vh-36,0,cy+vh)
  g.addColorStop(0,f.cena==='casa'?'#18182000':'#13111600');g.addColorStop(1,f.cena==='casa'?'#181820cc':'#131116cc')
  c.fillStyle=g;c.fillRect(cx,cy+vh-36,vw,36)}
 // Miniatura para o mapa (toque no mapa para caminhar): a faixa inteira, sem a câmera.
 api.mini=(c,z,foco,t)=>{if(!api.ok)return
  c.save();c.translate(0,-z.base*T);c.fillStyle='#131116';c.fillRect(0,z.base*T,2048,1536)
  const Z=de(z);for(const f of Z.faixas){const yh=(z.base+f.y0)*T
   if(f.cena==='casa'){const x0=(f.x0+f.x1+1)*T/2-320;c.drawImage(img.casaParede,x0,yh-96);c.drawImage(img.casaChao,x0,yh)}
   else{c.drawImage(img['chao'+f.cena.slice(-1)],0,yh);c.drawImage(img['parede'+f.cena.slice(-1)],0,yh-122)}}
  c.restore()}
 api.nome=(z,o)=>api.faixa(z,o).nome
 return api
})();
