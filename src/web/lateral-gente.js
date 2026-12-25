// Moradores que dão vida à cidade: ficam no trabalho deles ou passeiam, sem loja, preço ou missão. Só existem na tela, nada vai ao servidor:
// a posição sai da hora, então todos os jogadores veem cada um no mesmo lugar. Ninguém bloqueia o caminho. Um toque faz a pessoa parar, olhar para
// o herói e mostrar um balão com desenho, sem texto. Folhas: sprites-moradores.js, gerado por arte/moradores/exporta.py com as peças da GandalfHardcore; a gente
// das quests e os balões continuam em sprites-gente.js (arte/gente/exporta.py).
// f: faixa da cidade · x: lugar em px da faixa, ou [de, até] de quem passeia · y: px abaixo do horizonte · pausa: s em cada ponta
const LateralGente=(()=>{
 const T=32,{floor,round,abs,hypot}=Math,PARADO=7,ANDA=14,CICLO=14 // quadros por segundo: parado, os do Cavaleiro (game.js → RPFull.render); andando, os do Arqueiro
 // CICLO: px do mundo que os 8 quadros da andada cobrem. Nestas folhas é um passo só, de 14 px. A velocidade sai dele (24 px por segundo, de passeio), para o pé não escorregar.
 const GENTE=[
  // Quem fica parado fica na linha das casas (y 28); quem passeia anda de y 80 para baixo, para a cabeça dele não cobrir o pé dos outros.
  {id:'florista',f:0,x:872,y:30,balao:'flor',fala:21},{id:'dama',f:0,x:1126,y:30,vira:1,balao:'coracao'},{id:'taverneiro',f:0,x:1662,y:28,vira:1,balao:'caneca',fala:23},
  {id:'camponesa',f:0,x:[296,560],y:110,pausa:7,balao:'pao'},{id:'lenhador',f:0,x:[500,830],y:130,pausa:8,balao:'onda'},
  {id:'fazendeiro',f:0,x:[1110,1400],y:130,pausa:9,balao:'onda'},{id:'fidalgo',f:0,x:[1240,1570],y:92,pausa:7,balao:'reticencia'},
  {id:'lampiao',f:0,x:[1500,1930],y:120,pausa:6,balao:'luz'},
  {id:'vendedora',f:1,x:66,y:28,balao:'flor',fala:19},{id:'pescador',f:1,x:322,y:28,vira:1,balao:'peixe',fala:15},{id:'feirante',f:1,x:618,y:28,vira:1,balao:'pao',fala:13},{id:'lojista',f:1,x:1022,y:30,vira:1,balao:'caixa',fala:17},
  {id:'guarda',f:1,x:1650,y:28,balao:'alerta'},{id:'guarda',f:1,x:1826,y:28,vira:1,balao:'alerta'},
  {id:'viajante',f:1,x:[230,470],y:88,pausa:12,balao:'caixa'},{id:'minerador',f:1,x:[560,1100],y:116,pausa:8,balao:'reticencia'},
  {id:'escudeira',f:1,x:[1330,1600],y:104,pausa:8,balao:'alerta'}]
 const K=genteKit,E=K.escala,M=moradoresKit,EM=M.escala,IM={}
 const folha=(id,src)=>{let i=IM[id];if(!i){i=IM[id]=new Image();i.src=src}return i.complete&&i.width?i:null}
 for(const [n,g] of GENTE.entries()){g.n=n;g.kind='gente';g.anims=M.gente[g.id];g.v=CICLO*ANDA/8;g.espera=0;g.fase=n*7.3}
 // Onde cada um está na hora `h` (s): vai, espera, volta, espera. Quem é tocado para por 3 s e retoma de onde ficou: `espera` soma o tempo parado de fato.
 function anda(g,h){
  if(!Array.isArray(g.x)){g.px=g.x;g.moving=false;g.flip=!!g.vira;return}
  const [a,b]=g.x,d=(b-a)/g.v,volta=2*(d+g.pausa);let t=(((h-g.espera+g.fase)%volta)+volta)%volta
  g.moving=t<d||t>=d+g.pausa&&t<2*d+g.pausa;g.flip=t>=d+g.pausa
  g.andou=(t<d?t:t-d-g.pausa)*g.v
  g.parou=t<d+g.pausa?t-d:t-2*d-g.pausa // há quanto tempo está parado: o fôlego começa do alto, e a cabeça não pula quando o passo acaba
  g.px=t<d?a+t*g.v:t<d+g.pausa?b:t<2*d+g.pausa?b-(t-d-g.pausa)*g.v:a
 }
 const agora=()=>Date.now()/1000
 function lista(o){
  const z=Frontier.huntAt(o),f=Lateral.faixa(z,o),n=Lateral.zonas.inicial.faixas.indexOf(f),h=agora(),out=[]
  // As folhas todas de uma vez, ao entrar: carregadas só na hora do uso, a pessoa sumia por um instante na primeira vez que parava ou andava.
  if(!lista.pronta){lista.pronta=1;for(const g of GENTE)for(const k in g.anims)folha(g.id+k,g.anims[k].src)}
  for(const g of GENTE)if(g.f===n){
   if(g.para>h){g.moving=false;g.flip=o.x<g.x0+g.px}else{if(g.para){g.espera+=h-g.desde;g.para=0}anda(g,h);g.x0=Lateral.origem(f)}
   const x=g.x0+g.px;if(x<camera.x-60||x>camera.x+viewport.width+60)continue
   g.wx=x;g.wy=(z.base+f.y0)*T+g.y;out.push({kind:'gente',g,x,y:g.wy})
  }
  return out
 }
 function desenha(c,o,t){
  const g=o.g,k=g.moving?'anda':'parado',a=g.anims[k],im=folha(g.id+k,a.src);if(!im)return
  // Andando, o quadro segue o chão percorrido desde a saída; parado, o fôlego dos heróis.
  const L=a.q.length,i=a.q[g.moving?floor(g.andou/CICLO*L)%L:floor(g.parou>=0&&!(g.para>agora())?g.parou*PARADO:t*PARADO+g.n*5)%L],x=round(o.x),y=round(o.y)
  c.save();c.imageSmoothingEnabled=false;ellipse(c,x+(g.flip?-a.s[1]:a.s[1]),y,a.s[0],a.s[0]<12?4:5,'#242b2266') // a mesma sombra dos heróis
  c.translate(x,y);if(g.flip)c.scale(-1,1);c.drawImage(im,i*a.w,0,a.w,a.h,a.dx*EM,a.dy*EM,a.w*EM,a.h*EM);c.restore()
  // Balão: ao ser tocado e, de quem tem `fala`, de tempos em tempos.
  const h=agora();if(!(g.para>h||g.fala&&(h+g.n*3)%g.fala<2.2))return
  const B=K.balao,b=folha('balao',B.src);if(b)c.drawImage(b,B.nomes.indexOf(g.balao)*B.w,0,B.w,B.h,x-9,round(y+a.dy*EM-19+Math.sin(t*3)),18,19)
 }
 // [selo gente-das-quests]
 // Uma pessoa parada num lugar, fora da ronda: a Cartógrafa e quem se resgata nas rupturas (quests.js).
 // `andou`: px do mundo já percorridos por quem corre; o quadro segue o chão, como na ronda.
 // As folhas da pessoa vêm todas na primeira vez: carregada só na hora, ela sumia por um instante ao trocar de movimento.
 const prontas=new Set()
 function pinta(c,id,anim,x,y,t,{vira,sombra=true,andou,ciclo}={}){
  if(!prontas.has(id)){prontas.add(id);for(const k in K.gente[id])folha(id+k,K.gente[id][k].src)}
  const a=K.gente[id][anim],im=folha(id+anim,a.src);if(!im)return;const L=a.q.length,i=a.q[floor(andou==null?t*PARADO:andou/ciclo*L)%L];x=round(x);y=round(y)
  c.save();c.imageSmoothingEnabled=false;if(sombra)ellipse(c,x+(vira?-a.s[1]:a.s[1]),y,a.s[0],a.s[0]<12?4:5,'#242b2266')
  c.translate(x,y);if(vira)c.scale(-1,1);c.drawImage(im,i*a.w,0,a.w,a.h,round(a.dx*E),round(a.dy*E),round(a.w*E),round(a.h*E));c.restore()
 }
 // Retrato numa moldura de janela: 1 px do desenho = 2 px da tela, em qualquer tamanho de moldura. A maior mostra a pessoa inteira; as menores, do peito para cima.
 function retrato(c,id,t){
  const a=K.gente[id].parado,im=folha(id+'parado',a.src),n=round(c.clientWidth/2);if(!im||!n)return;if(c.width!==n)c.width=c.height=n;
  const g=c.getContext('2d');g.clearRect(0,0,n,n);g.drawImage(im,a.q[floor(t*PARADO)%a.q.length]*a.w,0,a.w,a.h,round(n/2)-18,n>=a.h?n-a.h:n<24?-1:2,a.w,a.h)
 }
 // [/selo gente-das-quests]
 // Toque: só quando não há serviço no mesmo ponto (game.js → approach pergunta primeiro aos moradores com loja).
 function toca(o){const g=GENTE.find(g=>g.wx!=null&&abs(o.x-g.wx)<=13&&o.y<=g.wy+4&&o.y>=g.wy-44&&hypot(p.x-g.wx,p.y-g.wy)<420&&Lateral.faixa(Frontier.huntAt(p),p)===Lateral.zonas.inicial.faixas[g.f]);if(!g)return false;if(!(g.para>0))g.desde=agora();g.para=agora()+3;return true}
 return {GENTE,lista,desenha,toca,pinta,retrato}
})();
