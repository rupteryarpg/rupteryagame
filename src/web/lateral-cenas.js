// Cenários da visão lateral: um registro por chave de cena (vorgath1, cursed1, ...), desenhado por lateral.js.
//  CENAS[chave] = {fundo, baixo, arte: [nomes das imagens], vida: {sons}} · arte em lateral-arte-<mapa>.js, gerada por arte/lateral/<mapa>.py
const LateralCenas=(()=>{
 const CENAS={},ARTE={},img={},pedido={},halos={},K={},{floor,round,max,min,sin,cos,abs}=Math
 const MARGEM=144,ALTURA=260,FOLGA=130
 for(const [m,v] of Object.entries({vorgath:LATERAL_VORGATH,cursed:LATERAL_CURSED,altheon:LATERAL_ALTHEON,nerethis:LATERAL_NERETHIS,bosque:LATERAL_BOSQUE})){Object.assign(ARTE,v.arte);for(const k in v.cenas)CENAS[k]={...v.cenas[k],mapa:m}}
 const usa=C=>[...C.camadas.map(l=>l[0]),C.chao,C.plano,C.rodape,C.alto,...C.frente.map(f=>f[0]),...(C.vida.fogos||[]).map(f=>f[0])].filter(Boolean)
 const api={CENAS}
 const baixa=async src=>{const i=new Image();i.src=src;await i.decode();return i}
 // Os números da cena vêm escritos nos pixels de uma imagem pequena (_dados).
 function ler(i){const g=LateralVida.tela(i.width,i.height,1);g.drawImage(i,0,0);const d=g.getImageData(0,0,i.width,i.height).data;let s='';for(let n=0;n<d.length;n++)if((n&3)<3&&d[n])s+=String.fromCharCode(d[n]);return s}
 async function abre(k){const C=CENAS[k]
  if(!C.arte){await Promise.all([...new Set(usa(C))].map(async n=>{if(!img[n])img[n]=await baixa(ARTE[n])}));C.pronta=true;return}
  const im={};await Promise.all(C.arte.map(async n=>{const a=n[0]==='*'?C.mapa+'_'+n.slice(1):k+'_'+n;im[n]=img[a]??=await baixa(ARTE[a])}))
  const txt=ler(im.dados);K[k]={im,folha:im.folha,txt,D:JSON.parse(txt),S:[]};C.pronta=true}
 // Baixa e decodifica a arte da cena uma vez. Enquanto não chega, desenha só a cor do fundo.
 api.carrega=k=>pedido[k]||(pedido[k]=CENAS[k]?abre(k).catch(e=>{delete pedido[k];console.error('Cena',k,e)}):Promise.resolve())
 // Halo em três anéis pontilhados, no lugar de um degradê liso.
 function halo(cor,r){const k=cor+r;if(halos[k])return halos[k]
  const c=document.createElement('canvas');c.width=c.height=r*2;const g=c.getContext('2d');g.fillStyle=cor
  for(let y=0;y<r*2;y++)for(let x=0;x<r*2;x++){const d=Math.hypot(x-r+.5,(y-r+.5)*1.12)/r,p=((x&1)+(y&1)*2+((x>>1)+(y>>1)&1)*4)/8*.16;const a=d+p<.34?.34:d+p<.62?.20:d+p<.96?.09:0;if(a){g.globalAlpha=a;g.fillRect(x,y,1,1)}}
  return halos[k]=c}
 function repete(c,i,x,y,cx,vw){const w=i.width;for(x=cx+((x-cx)%w+w)%w-w;x<cx+vw;x+=w)if(x+w>cx)c.drawImage(i,round(x),y)}
 // Desenhos parados: camada que se repete e imagem fixa da faixa.
 const T=LateralVida.T
 T.c=(c,k,[,n,f,y,der,al,resp,vai],V)=>{const w=k.im[n].width;c.globalAlpha=al*(resp?1-resp*(.5+.5*sin(V.t*.42)*cos(V.t*.17)):1);for(let X=V.cx+LateralVida.mod(-V.rel*f+V.t*der+(vai?vai*sin(V.t*.23):0),w)-w;X<V.cx+V.vw;X+=w)LateralVida.ladrilha(c,k,n,round(X),y===null?V.cy:V.yh+y,V);c.globalAlpha=1}
 T.i=(c,k,[,n,x,y],V)=>LateralVida.ladrilha(c,k,n,V.x0+x,V.yh+y,V)
 const vista=(k,x0,yh,cx,cy,vw,vh,t)=>({k,x0,yh,cx,cy,vw,vh,t,rel:cx-x0+FOLGA,oy:0,luz:[]})
 // As poses e a água de cena que ninguém vê há 20 s são soltas.
 function solta_(k,t){for(const o in K)if(o!==k&&K[o].usada&&abs(t-K[o].usada)>20){K[o].D=JSON.parse(K[o].txt);K[o].S=[];K[o].A=null;K[o].usada=0}}
 // x0: começo da faixa no mundo; yh: linha do horizonte. Tudo por trás dos personagens.
 api.fundo=(c,k,x0,yh,cx,cy,vw,vh,t)=>{const C=CENAS[k];c.fillStyle=C?.fundo||'#131116';c.fillRect(cx,cy,vw,vh);if(!C)return
  if(!C.pronta){api.carrega(k);c.fillStyle=C.baixo;c.fillRect(cx,yh,vw,max(0,cy+vh-yh));return}
  if(C.arte){const s=K[k],V=vista(k,x0,yh,cx,cy,vw,vh,t),q=floor(t*12);V.pulsa=q!==s.q;s.q=q;s.usada=t||.01;if(V.pulsa)solta_(k,t)
   c.fillStyle=C.baixo;c.fillRect(cx,yh+223,vw,max(0,cy+vh-yh-223));for(const o of s.D.f)T[o[0]](c,s,o,V);return}
  const rel=cx-x0+FOLGA
  for(const [n,f,y,d,a] of C.camadas){c.globalAlpha=a;repete(c,img[n],cx-rel*f+t*d,yh+y,cx,vw)}
  c.globalAlpha=1;c.fillStyle=C.baixo;const ch=img[C.chao];c.fillRect(cx,yh+ch.height-1,vw,max(0,cy+vh-yh-ch.height+1))
  c.drawImage(ch,x0-MARGEM,yh);c.drawImage(img[C.plano],x0-MARGEM,yh-ALTURA)
  for(const [n,q,x,y,r] of C.vida.fogos||[]){const i=img[n],w=i.width/q,X=x0+x-w/2;if(X<cx+vw&&X+w>cx)c.drawImage(i,(floor(t*r+x)%q)*w,0,w,i.height,round(X),yh+y-i.height,w,i.height)}
  c.globalCompositeOperation='lighter'
  for(const [x,y,r,cor] of C.vida.luzes||[]){const X=x0+x;if(X+r<cx||X-r>cx+vw)continue;c.globalAlpha=.78+.14*sin(t*2.3+x)+.08*sin(t*7.1+x*3);c.drawImage(halo(cor,r),X-r,yh+y-r)}
  c.globalAlpha=1;c.globalCompositeOperation='source-over'}
 // Pontos soltos no ar. A posição sai só do tempo: nada para guardar nem para limpar.
 const h=n=>{n=sin(n*127.1)*43758.5453;return n-floor(n)}
 const SOLTA={
  folha:(c,i,t,W,H,s)=>{const v=9+h(i)*8,x=h(i+.3)*W-t*(6+h(i+.7)*10)+sin(t*1.1+i*2)*12,y=h(i+.5)*H+t*v;return [x,y,floor(t*3+i)%3?2:1,1,.9]},
  brasa:(c,i,t,W,H)=>[h(i+.3)*W+sin(t*.9+i)*9+t*4,h(i+.5)*H-t*(10+h(i)*16),1+(i%4===0),1+(i%4===0),.55+.45*sin(t*6+i*2)],
  vagalume:(c,i,t,W,H)=>[h(i+.3)*W+sin(t*.35+i*3)*26,h(i+.5)*H+sin(t*.5+i*5)*12,1,1,max(0,sin(t*1.3+i*2.1))],
  petala:(c,i,t,W,H)=>[h(i+.3)*W+t*(7+h(i)*9),h(i+.5)*H+t*(4+h(i+.2)*6)+sin(t*1.4+i)*7,1+(floor(t*2+i)&1),1,.9],
  cinza:(c,i,t,W,H)=>[h(i+.3)*W-t*(3+h(i)*5),h(i+.5)*H+t*(5+h(i+.2)*7),1,1,.7]}
 function solta(c,C,x0,cx,cy,vw,vh,t){const s=C.vida.solta;if(!s)return;const f=SOLTA[s.tipo],W=vw+40,H=vh+20,m=(v,n)=>(v%n+n)%n
  for(let i=0;i<s.n;i++){const [x,y,w,a,o]=f(c,i+1,t,W,H);if(o<=.05)continue;c.globalAlpha=min(1,o);c.fillStyle=s.cores[i%s.cores.length];c.fillRect(round(cx+m(x-cx*.9,W)-20),round(cy+m(y,H)-10),w,a)}
  c.globalAlpha=1}
 // Por cima dos personagens.
 api.frente=(c,k,x0,yh,cx,cy,vw,vh,t)=>{const C=CENAS[k];if(!C?.pronta)return;const rel=cx-x0+FOLGA
  if(C.arte){const s=K[k],V=vista(k,x0,yh,cx,cy,vw,vh,t),q=floor(t*12);V.pulsa=q!==s.g;s.g=q;for(const o of s.D.g)T[o[0]](c,s,o,V);return}
  for(const [n,x,y] of C.frente){const i=img[n],X=x0+x;if(X<cx+vw&&X+i.width>cx)c.drawImage(i,X,yh+y)}
  if(C.rodape)repete(c,img[C.rodape],cx-rel*1.2,yh+142,cx,vw)
  if(C.alto)repete(c,img[C.alto],cx-rel*1.15,cy,cx,vw)
  solta(c,C,x0,cx,cy,vw,vh,t)}
 api.mini=(c,k,x0,yh)=>{const C=CENAS[k];if(!C?.pronta){api.carrega(k);return false}c.save();c.beginPath();c.rect(x0,yh-110,2048,280);c.clip();c.fillStyle=C.fundo;c.fillRect(x0,yh-110,2048,110)
  if(C.arte){const s=K[k],V={...vista(k,x0,yh,x0,yh-110,2048,280,s.usada||1),fixo:1};for(const o of s.D.f)if(o[0]==='i'||o[0]==='a'||'pfq'.includes(o[0])&&o['pq'.includes(o[0])?1:2]===1)T[o[0]](c,s,o,V)}
  else{c.drawImage(img[C.chao],x0-MARGEM,yh);c.drawImage(img[C.plano],x0-MARGEM,yh-ALTURA)}c.restore();return true}
 api.memoria=()=>({poses_MB:+(LateralVida.gasto/1048576).toFixed(1),cenas:Object.keys(K)})
 return api
})();
