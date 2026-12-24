// Moradores que dão vida à cidade: ficam no trabalho deles ou passeiam, sem loja, preço ou missão. Só existem na tela, nada vai ao servidor:
// a posição sai da hora, então todos os jogadores veem cada um no mesmo lugar. Ninguém bloqueia o caminho. Um toque faz a pessoa parar, olhar para
// o herói e mostrar um balão com desenho, sem texto. Folhas: sprites-gente.js, gerado por arte/gente/exporta.py.
// f: faixa da cidade · x: lugar em px da faixa, ou [de, até] de quem passeia · y: px abaixo do horizonte · v: px por segundo · pausa: s em cada ponta
const LateralGente=(()=>{
 const T=32,{floor,round,abs,hypot,max}=Math,CICLO=19.9 // px do mundo que um ciclo de passos cobre; quem dá passo menor traz o seu em `ciclo`, ou o pé escorrega
 const GENTE=[
  {id:'bardo',f:0,x:1126,y:30,vira:1,balao:'nota',fala:9},{id:'taverneiro',f:0,x:1706,y:26,vira:1,balao:'caneca',fala:23},{id:'gato',f:0,x:846,y:30,vira:1,balao:'reticencia'},
  {id:'varredor',f:0,x:[866,980],y:62,v:17,ciclo:20.9,pausa:9,balao:'reticencia'},{id:'cogumelo',f:0,x:[296,560],y:110,v:16,ciclo:19.9,pausa:5,balao:'flor'},
  {id:'crianca',f:0,x:[884,1290],y:126,v:26,ciclo:19.9,pausa:2,balao:'coracao'},{id:'samurai',f:0,x:[1240,1570],y:92,v:27,ciclo:32.8,pausa:7,balao:'onda'},
  {id:'marujo',f:0,x:[560,800],y:140,v:28,ciclo:31.8,pausa:8,balao:'onda'},{id:'robo',f:0,x:[1470,1930],y:64,v:15,ciclo:18.9,pausa:6,balao:'luz'},
  {id:'golem',f:1,x:64,y:26,balao:'flor',fala:19},{id:'sapo',f:1,x:330,y:28,balao:'peixe',fala:15},{id:'feirante',f:1,x:612,y:24,balao:'pao',fala:13},{id:'alien',f:1,x:1040,y:28,balao:'caixa',fala:17},{id:'guarda',f:1,x:1612,y:28,balao:'alerta'},{id:'guarda',f:1,x:1868,y:28,vira:1,balao:'alerta'},
  {id:'mercador',f:1,x:[230,470],y:84,v:18,ciclo:29.9,pausa:12,balao:'caixa'},{id:'lagarto',f:1,x:[360,1150],y:112,v:24,pausa:5,balao:'reticencia'},
  {id:'tratadora',junto:1,f:1,x:[1330,1600],y:132,v:24,ciclo:31.8,pausa:8,balao:'coracao'},
  // O filhote sai depois dela, dos dois lados: ela vira, passa por ele e ele vai atrás. O relógio é um só.
  {id:'tri',junto:1,f:1,x:[1362,1568],y:136,v:24,pausa:10.667,atraso:3.08,ciclo:13.7,balao:'coracao'}]
 const K=genteKit,E=K.escala,IM={}
 const folha=(id,src)=>{let i=IM[id];if(!i){i=IM[id]=new Image();i.src=src}return i.complete&&i.width?i:null}
 for(const [n,g] of GENTE.entries()){g.n=n;g.kind='gente';g.anims=K.gente[g.id];g.espera=0;g.fase=(g.junto?20:n)*7.3}
 // Onde cada um está na hora `h` (s): vai, espera, volta, espera. Quem é tocado para por 3 s e retoma de onde ficou: `espera` soma o tempo parado de fato.
 function anda(g,h){
  if(!Array.isArray(g.x)){g.px=g.x;g.moving=false;g.flip=!!g.vira;return}
  const [a,b]=g.x,d=(b-a)/g.v,volta=2*(d+g.pausa);let t=(((h-g.espera+g.fase-(g.atraso||0))%volta)+volta)%volta
  g.moving=t<d||t>=d+g.pausa&&t<2*d+g.pausa;g.flip=t>=d+g.pausa
  g.px=t<d?a+t*g.v:t<d+g.pausa?b:t<2*d+g.pausa?b-(t-d-g.pausa)*g.v:a
 }
 const agora=()=>Date.now()/1000
 function lista(o){
  const z=Frontier.huntAt(o),f=Lateral.faixa(z,o),n=Lateral.zonas.inicial.faixas.indexOf(f),h=agora(),out=[]
  for(const g of GENTE)if(g.f===n){
   if(g.para>h){g.moving=false;g.flip=o.x<g.x0+g.px}else{if(g.para){g.espera+=h-g.desde;g.para=0}anda(g,h);g.x0=Lateral.origem(f)}
   const x=g.x0+g.px;if(x<camera.x-60||x>camera.x+viewport.width+60)continue
   g.wx=x;g.wy=(z.base+f.y0)*T+g.y;out.push({kind:'gente',g,x,y:g.wy})
  }
  return out
 }
 function desenha(c,o,t){
  const g=o.g,k=g.moving?'anda':g.anims.parado?'parado':'faz',a=g.anims[g.moving?'anda':g.para&&g.anims.parado?'parado':g.anims.faz?'faz':k],im=folha(g.id+k,a.src);if(!im)return
  // Andando, o quadro segue o chão percorrido; parado, 8 por segundo.
  const L=a.q.length,i=a.q[g.moving?floor(((g.flip?-g.px:g.px)/(g.ciclo||CICLO)*L%L+L)%L):floor(t*8+g.n*5)%L],x=round(o.x),y=round(o.y)
  c.save();c.imageSmoothingEnabled=false;const largo=a.s[0]>16;c.fillStyle=largo?'#10171e60':'#10171e40';c.beginPath();c.ellipse(x+(g.flip?-a.s[1]:a.s[1]),y+(largo?1:0),Math.max(11,a.s[0]+(largo?6:2)),largo?5:3.5,0,0,2*Math.PI);c.fill();if(largo){c.beginPath();c.ellipse(x+(g.flip?-a.s[1]:a.s[1]),y,a.s[0]-1,2.5,0,0,2*Math.PI);c.fill()} // bicho pesado: a sombra passa do corpo
  c.translate(x,y);if(g.flip)c.scale(-1,1);c.drawImage(im,i*a.w,0,a.w,a.h,round(a.dx*E),round(a.dy*E),round(a.w*E),round(a.h*E));c.restore()
  // Balão: ao ser tocado e, de quem tem `fala`, de tempos em tempos.
  const h=agora();if(!(g.para>h||g.fala&&(h+g.n*3)%g.fala<2.2))return
  const B=K.balao,b=folha('balao',B.src);if(b)c.drawImage(b,B.nomes.indexOf(g.balao)*B.w,0,B.w,B.h,x-9,round(y+a.dy*E-19+Math.sin(t*3)),18,19)
 }
 // Uma pessoa parada num lugar, fora da ronda: a Cartógrafa e quem se resgata nas rupturas (quests.js).
 // `andou`: px do mundo já percorridos por quem corre; o quadro segue o chão, como na ronda.
 function pinta(c,id,anim,x,y,t,{vira,sombra=true,andou,ciclo=CICLO}={}){
  const a=K.gente[id][anim],im=folha(id+anim,a.src);if(!im)return;const L=a.q.length,i=a.q[floor(andou==null?t*8:andou/ciclo*L)%L];x=round(x);y=round(y)
  c.save();c.imageSmoothingEnabled=false;if(sombra){c.fillStyle='#10171e40';c.beginPath();c.ellipse(x+(vira?-a.s[1]:a.s[1]),y,max(11,a.s[0]+2),3.5,0,0,2*Math.PI);c.fill()}
  c.translate(x,y);if(vira)c.scale(-1,1);c.drawImage(im,i*a.w,0,a.w,a.h,round(a.dx*E),round(a.dy*E),round(a.w*E),round(a.h*E));c.restore()
 }
 // Retrato numa moldura de janela: 1 px do desenho = 2 px da tela, em qualquer tamanho de moldura. A maior mostra a pessoa inteira; as menores, do peito para cima.
 function retrato(c,id,t){
  const a=K.gente[id].parado,im=folha(id+'parado',a.src),n=round(c.clientWidth/2);if(!im||!n)return;if(c.width!==n)c.width=c.height=n;
  const g=c.getContext('2d');g.clearRect(0,0,n,n);g.drawImage(im,a.q[floor(t*8)%a.q.length]*a.w,0,a.w,a.h,round(n/2)-18,n>=a.h?n-a.h:n<24?-1:2,a.w,a.h)
 }
 // Toque: só quando não há serviço no mesmo ponto (game.js → approach pergunta primeiro aos moradores com loja).
 function toca(o){const g=GENTE.find(g=>g.wx!=null&&abs(o.x-g.wx)<=13&&o.y<=g.wy+4&&o.y>=g.wy-44&&hypot(p.x-g.wx,p.y-g.wy)<420&&Lateral.faixa(Frontier.huntAt(p),p)===Lateral.zonas.inicial.faixas[g.f]);if(!g)return false;for(const q of GENTE)if(q===g||q.junto&&q.junto===g.junto){if(!(q.para>0))q.desde=agora();q.para=agora()+3}return true}
 return {GENTE,lista,desenha,toca,pinta,retrato}
})();
