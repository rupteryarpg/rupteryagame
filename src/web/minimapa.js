// Minimapa: o mapa em volta do jogador, a entrada de dungeon aberta e, em party, só os amigos. Monstros e outros jogadores não aparecem.
// A área inteira é pintada uma vez por mapa (a 1/4 do tamanho) e guardada; depois só se recorta a janela.
// Clicar abre o mapa grande (M). O botão do canto esconde ou mostra, e a escolha fica salva.
(()=>{
'use strict';
const SAVE='rp-minimapa-v1',VW=168,VH=126,GUARDA=.25,ZOOM=1/8;
let fechado=false;try{fechado=localStorage.getItem(SAVE)==='0'}catch{}
const css=document.createElement('style');css.textContent=`
#rp-minimapa{position:absolute;right:14px;bottom:150px;z-index:6;padding:3px;background:linear-gradient(#1b2621,#101714);border:1px solid #a68956;border-radius:4px;box-shadow:0 3px 8px #0009,inset 0 0 0 1px #0d1310;pointer-events:auto;line-height:0}
#rp-minimapa[hidden]{display:none}
#rp-minimapa canvas{display:block;width:168px;height:126px;image-rendering:pixelated;border:1px solid #0b100e;border-radius:2px;cursor:pointer;background:#0d1512}
#rp-minimapa button{all:unset;position:absolute;right:-1px;top:-1px;width:18px;height:16px;display:grid;place-items:center;border:1px solid #a68956;border-radius:0 4px 0 4px;background:#17231e;color:#efe2c2;font:700 12px/1 system-ui;cursor:pointer}
#rp-minimapa button:hover{background:#33463a}
#rp-minimapa.fechado{padding:0;border-color:#8c7447}
#rp-minimapa.fechado canvas{display:none}
#rp-minimapa.fechado button{position:static;width:auto;height:auto;padding:5px 8px;border:0;border-radius:4px;font:600 10px/1 system-ui}
body.rp-touch #rp-minimapa{right:auto;left:12px;bottom:130px;padding:2px}
body.rp-touch #rp-minimapa canvas{width:112px;height:84px}
@media(orientation:landscape) and (max-height:520px){body.rp-touch #rp-minimapa{left:104px;bottom:8px}body.rp-touch #rp-minimapa canvas{width:96px;height:72px}}
`;document.head.append(css);
const box=document.createElement('section');box.id='rp-minimapa';box.hidden=true;box.setAttribute('aria-label','Minimapa');
box.innerHTML='<canvas width="'+VW+'" height="'+VH+'" title="Abrir o mapa (M)"></canvas><button type="button"></button>';
(document.querySelector('.arena-panel')||document.body).append(box);
const tela=box.querySelector('canvas'),g=tela.getContext('2d'),olho=box.querySelector('button');
function estado(){box.classList.toggle('fechado',fechado);olho.textContent=fechado?'Minimapa':'–';olho.title=fechado?'Mostrar o minimapa':'Esconder o minimapa';olho.setAttribute('aria-label',olho.title)}
olho.onclick=()=>{fechado=!fechado;try{localStorage.setItem(SAVE,fechado?'0':'1')}catch{}estado();desenha()};
tela.onclick=()=>{try{toggleMap(true)}catch{}};
estado();

const guardado=new Map();let pedido=null;
const area=()=>{try{return typeof p!=='undefined'&&p&&ready?Frontier.huntAt(p):null}catch{return null}};
const chave=z=>z.room?'sala-'+z.id+'-'+z.key:z.tema?z.key+'-'+z.tema:z.key; // o andar da dungeon troca de tema a cada corrida
// Pinta a área inteira uma vez, um instante depois da entrada, para não pesar na troca de mapa.
function pinta(z){
 const k=chave(z);if(guardado.has(k)||pedido===k)return;pedido=k;
 setTimeout(()=>{
  pedido=null;if(area()!==z)return;
  const m=document.createElement('canvas');m.width=2048*GUARDA;m.height=1536*GUARDA;const c=m.getContext('2d');c.imageSmoothingEnabled=false;c.scale(GUARDA,GUARDA);
  try{if(z.room)Salas.draw(c,z,true);else if(Lateral.de(z)){if(Lateral.mini(c,z,p,worldTime)===false)return}/* arte da cena ainda baixando: tenta de novo no próximo desenho */else window.RPKit.playScene(c,z.key,0,0,2048,1536,p.x,p.y-z.base*32,worldTime,true)}catch{return}
  guardado.set(k,m);desenha()
 },400)
}
window.addEventListener('rp-map-applied',()=>guardado.clear());
function ponto(x,y,cor,r){g.fillStyle='#0b100e';g.fillRect(x-r-1,y-r-1,2*r+3,2*r+3);g.fillStyle=cor;g.fillRect(x-r,y-r,2*r+1,2*r+1)}
function desenha(){
 const z=area();box.hidden=!z;if(!z||fechado)return;
 const redondo=document.body.classList.contains('rp-hud-pc'),w=redondo?VH:VW;
 if(tela.width!==w)tela.width=w;
 pinta(z);const m=guardado.get(chave(z)),lw=w/ZOOM,lh=VH/ZOOM,px=p.x,py=p.y-z.base*32;
 const ox=redondo?px-lw/2:clamp(px-lw/2,0,2048-lw),oy=redondo?py-lh/2:clamp(py-lh/2,0,1536-lh);
 g.imageSmoothingEnabled=false;g.fillStyle='#0d1512';g.fillRect(0,0,w,VH);
 if(m)g.drawImage(m,ox*GUARDA,oy*GUARDA,lw*GUARDA,lh*GUARDA,0,0,w,VH);
 // Quem está fora da janela fica preso na borda (no minimapa redondo, no aro), na direção em que está.
 const marca=(ax,ay,cor,longe,r=1)=>{let x=(ax-ox)*ZOOM,y=(ay-z.base*32-oy)*ZOOM,fora;
  if(redondo){const c=VH/2,d=Math.max(1,Math.hypot(x-c,y-c)/(c-5));fora=d>1;x=c+(x-c)/d;y=c+(y-c)/d}
  else{fora=x<3||y<3||x>VW-4||y>VH-4;x=clamp(x,3,VW-4);y=clamp(y,3,VH-4)}
  ponto(Math.round(x),Math.round(y),fora?longe:cor,fora?r:2)};
 // Amigos da party na mesma área.
 for(const a of window.RPWorld?.grupo?.()||[]){
  if(!a.online||!Number.isFinite(a.x)||!Number.isFinite(a.y))continue;
  let mesma=false;try{mesma=Frontier.huntAt({gy:Math.floor(a.y/32)})===z}catch{}
  if(!mesma)continue;
  marca(a.x,a.y,'#3f9dff','#9fd2ff')
 }
 // Entrada de dungeon aberta neste mapa (ou o baú do Premier à espera), piscando.
 const q=window.RPDungeon?.marca(z);if(q){const cor=worldTime%1<.5?'#c77dff':'#f3dcff';marca(q.x,q.y,cor,cor,2)}
 ponto(Math.round((px-ox)*ZOOM),Math.round((py-oy)*ZOOM),'#fff6d0',2)
}
setInterval(desenha,120);
window.RPMinimapa={desenha};
})();
