// Cenários da visão lateral: um registro por chave de cena (vorgath1, cursed1, ...), desenhado por lateral.js.
//  CENAS[chave] = {fundo, baixo, camadas, chao, plano, frente, rodape, alto, vida} · arte em lateral-arte-<mapa>.js, gerada por arte/lateral/<mapa>.py
//   camadas: [imagem, fração da câmera, topo em relação ao horizonte, deriva em px/s, transparência], do fundo para a frente
//   chao: o piso (do horizonte para baixo) · plano: o que fica em pé atrás de quem anda · frente: pedras que passam por cima do herói
//   rodape: capim escuro na beira de baixo · alto: copa ou raízes na beira de cima
//   vida: {luzes:[[x,y,raio,cor]], fogos:[[imagem,quadros,x,y,ritmo]], solta:{tipo,n,cores}}
// Imagens com MARGEM px a mais de cada lado: depois da ponta o cenário continua, sem parede nem corte.
// Cada cena só baixa a sua arte quando o herói chega nela (carrega).
const LateralCenas=(()=>{
 const CENAS={},ARTE={},img={},pedido={},halos={},{floor,round,max,min,sin,cos,abs}=Math
 const MARGEM=144,ALTURA=260,FOLGA=130
 for(const m of [LATERAL_VORGATH,LATERAL_CURSED,LATERAL_ALTHEON,LATERAL_NERETHIS,LATERAL_BOSQUE]){Object.assign(CENAS,m.cenas);Object.assign(ARTE,m.arte)}
 const usa=C=>[...C.camadas.map(l=>l[0]),C.chao,C.plano,C.rodape,C.alto,...C.frente.map(f=>f[0]),...(C.vida.fogos||[]).map(f=>f[0])].filter(Boolean)
 const api={CENAS}
 // Baixa e decodifica a arte da cena uma vez. Enquanto não chega, desenha só a cor do fundo.
 api.carrega=k=>pedido[k]||(pedido[k]=CENAS[k]?Promise.all([...new Set(usa(CENAS[k]))].map(async n=>{if(img[n])return;const i=new Image();i.src=ARTE[n];await i.decode();img[n]=i})).then(()=>{CENAS[k].pronta=true}).catch(e=>{delete pedido[k];console.error('Cena',k,e)}):Promise.resolve())
 // Halo em três anéis pontilhados, no lugar de um degradê liso.
 function halo(cor,r){const k=cor+r;if(halos[k])return halos[k]
  const c=document.createElement('canvas');c.width=c.height=r*2;const g=c.getContext('2d');g.fillStyle=cor
  for(let y=0;y<r*2;y++)for(let x=0;x<r*2;x++){const d=Math.hypot(x-r+.5,(y-r+.5)*1.12)/r,p=((x&1)+(y&1)*2+((x>>1)+(y>>1)&1)*4)/8*.16;const a=d+p<.34?.34:d+p<.62?.20:d+p<.96?.09:0;if(a){g.globalAlpha=a;g.fillRect(x,y,1,1)}}
  return halos[k]=c}
 function repete(c,i,x,y,cx,vw){const w=i.width;for(x=cx+((x-cx)%w+w)%w-w;x<cx+vw;x+=w)if(x+w>cx)c.drawImage(i,round(x),y)}
 // x0: começo da faixa no mundo; yh: linha do horizonte. Tudo por trás dos personagens.
 api.fundo=(c,k,x0,yh,cx,cy,vw,vh,t)=>{const C=CENAS[k];c.fillStyle=C?.fundo||'#131116';c.fillRect(cx,cy,vw,vh);if(!C)return
  if(!C.pronta){api.carrega(k);c.fillStyle=C.baixo;c.fillRect(cx,yh,vw,max(0,cy+vh-yh));return}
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
  for(const [n,x,y] of C.frente){const i=img[n],X=x0+x;if(X<cx+vw&&X+i.width>cx)c.drawImage(i,X,yh+y)}
  if(C.rodape)repete(c,img[C.rodape],cx-rel*1.2,yh+142,cx,vw)
  if(C.alto)repete(c,img[C.alto],cx-rel*1.15,cy,cx,vw)
  solta(c,C,x0,cx,cy,vw,vh,t)}
 api.mini=(c,k,x0,yh)=>{const C=CENAS[k];if(!C?.pronta){api.carrega(k);return false}c.save();c.beginPath();c.rect(x0,yh-110,2048,280);c.clip();c.fillStyle=C.fundo;c.fillRect(x0,yh-110,2048,110);c.drawImage(img[C.chao],x0-MARGEM,yh);c.drawImage(img[C.plano],x0-MARGEM,yh-ALTURA);c.restore();return true}
 return api
})();
