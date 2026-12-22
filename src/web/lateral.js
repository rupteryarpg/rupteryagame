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
 const VAGAS=[["inf_condenado",26,9],["inf_condenado",19,10],["inf_condenado",9,10],["inf_condenado",16,8],["inf_condenado",13,12],["inf_condenado",22,12],["inf_condenado",22,8],["inf_diabrete",34,9],["inf_diabrete",38,12],["inf_diabrete",30,10],["inf_diabrete",44,8],["inf_diabrete",40,9],["inf_diabrete",42,12],["inf_cranio",57,8],["inf_cranio",56,12],["inf_cranio",53,9],["inf_cranio",47,10],["inf_cranio",51,12],["inf_olho",19,36],["inf_olho",23,32],["inf_olho",7,36],["inf_olho",17,33],["inf_olho",14,36],["inf_olho",11,34],["inf_ardente",37,34],["inf_ardente",31,36],["inf_ardente",42,34],["inf_ardente",29,32],["inf_ardente",25,35],["inf_ardente",34,32],["inf_ardente",44,36],["inf_anciao",54,33],["inf_anciao",59,32],["inf_anciao",50,33],["inf_anciao",59,36],["inf_anciao",46,33]]
 const ZONAS={
  // Casa do jogador: base inicial, zona segura. Os moradores ficam na linha do fundo, cada um com a própria mesa (já vem na arte deles).
  inicial:{passo:1,chegada:[32,24],faixas:[{y0:21,x0:24,x1:39,cena:'casa',nome:'Casa'}],portas:[],vagas:[],
   moradores:[{id:'w_blacksmith',x:26},{id:'w_alchemist',x:30},{id:'w_enchanter',x:34},{id:'w_hunt',x:38,arte:'huge'}],
   portais:[]},
  // Vorgath (130–180): dois trechos ligados por portal. A chegada fica na ponta esquerda do primeiro.
  hades:{passo:4,chegada:[3,10],faixas:[{y0:8,x0:0,x1:63,cena:0,nome:'Portões de Vorgath'},{y0:32,x0:0,x1:63,cena:1,nome:'Campos de Lava'}],
   portas:[[0,10,'inicial',32,24],[63,10,'hades',2,34],[0,34,'hades',61,10]],
   portais:[{x:0,y:10,k:'ptCidade'},{x:63,y:10,k:'ptHades'},{x:0,y:34,k:'ptHades'}],
   vagas:VAGAS.map(([k,x,y])=>({k:'rpg_'+k,x,y,count:1,radius:0,seconds:30}))}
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
   doors:Z.portas,spawns:Z.vagas,ground:Array(3072).fill(Z.passo),fires:[],point:Z.chegada,homes:[]}}
 api.niveis=levels=>levels.map(api.nivel)
 // Moradores da casa: cada comerciante ganha um ponto de referência (como a antiga loja) para o clique e para os testes.
 api.moradores=hosts=>{const Z=ZONAS.inicial,y=Z.faixas[0].y0
  for(const m of Z.moradores){const h=hosts.find(h=>h.id===m.id);if(h){h.x=m.x;h.y=y;h.rua=false;h.building={id:'lt-'+m.id,x:m.x,y,w:0,h:0,lateral:true}}}}
 // Clique ou aproximação: devolve o morador (ou o portal da caça) perto do ponto.
 api.alvo=(o,z,hosts)=>{const Z=de(z);if(!Z?.moradores)return null
  const yh=(z.base+Z.faixas[0].y0)*T
  for(const m of Z.moradores){const x=m.x*T+16;if(abs(o.x-x)<=46&&o.y>=yh-60&&o.y<=yh+34)return hosts.find(h=>h.id===m.id)}
  return null}
 // Portais desenhados na ordem dos personagens (game.js → render), com a arte temática do jogo (portais-art.js, 6 quadros por portal).
 api.portais=special=>special.flatMap(z=>(de(z)?.portais||[]).map(q=>({gx:q.x,gy:q.y+z.base,k:q.k,lateral:true})))
 api.portal=(c,o)=>{const im=img[o.k];if(!api.ok||!im)return
  const w=im.width/6,f=floor(performance.now()/130)%6;c.drawImage(im,f*w,0,w,im.height,round(o.x-w/2),round(o.y+12-im.height),w,im.height)}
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
  const yh=(z.base+f.y0)*T,n=f.cena+1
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
  // Depois das pontas do mapa, rocha fechada.
  const e0=f.x0*T,e1=(f.x1+1)*T;c.fillStyle='#131116'
  if(cx<e0)c.fillRect(cx,cy,e0-cx,vh);if(cx+vw>e1)c.fillRect(e1,cy,cx+vw-e1,vh)
  const q=floor(t*8)%5
  for(const [x,y] of LATERAL_DADOS.quedas[f.cena])c.drawImage(img.lava,q*32,0,32,128,f.x0*T+x,py+y,32,128)
  const g=floor(t*10)
  for(const [i,[x,y]] of LATERAL_DADOS.fogos[f.cena].entries())c.drawImage(img.fogo,((g+i*2)%6)*32,0,32,32,f.x0*T+x-16,py+y-32,32,32)
 }
 function casa(c,z,f,cx,cy,vw,vh,t){
  const Z=de(z),yh=(z.base+f.y0)*T,x0=(f.x0+f.x1+1)*T/2-320
  c.fillStyle='#181820';c.fillRect(cx,cy,vw,vh)
  c.drawImage(img.casaParede,x0,yh-96)
  c.drawImage(img.casaChao,x0,yh)
  for(const m of Z.moradores){const id=m.arte||m.id;if(!imgs[id]?.idle)continue
   sprite(c,{id,x:m.x*T+16,y:yh+22,flip:!!m.flip,phase:m.x*.37},t)}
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
   else{c.drawImage(img['chao'+(f.cena+1)],0,yh);c.drawImage(img['parede'+(f.cena+1)],0,yh-122)}}
  c.restore()}
 api.nome=(z,o)=>api.faixa(z,o).nome
 return api
})();
function drawPortal(c,o){if(o.lateral)Lateral.portal(c,o)}
