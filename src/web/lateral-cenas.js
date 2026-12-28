// Cenários da visão lateral: um registro por chave de cena (bosque1, cursed2...), desenhado por lateral.js.
//  CENAS[chave] = {fundo, baixo: cores · arte: imagens do trecho (as que servem aos dois ficam em `arte` do mapa) · vida}
//  vida = {sons: [[tipo, x, raio, volume]] para audio.js, vaos: [x] dos lugares livres para entrada de dungeon}
//  A imagem `dados` guarda {f: atrás dos heróis, g: na frente, s: peças, a: águas}, na ordem em que saem. Cada desenho começa pela letra:
//   c camada · i imagem fixa · p peças ao vento · f faixa ao vento · q quadros · b grupo que boia · a água · n névoa · l luz · h chama
//   v fumaça · z alma · s soltas no ar · g gota · e de vez em quando. Os números de cada um: arte/lateral/vida.py, que gera lateral-arte-<mapa>.js.
const LateralCenas=(()=>{
 const CENAS={},img={},pedido={},K={},{floor,round,ceil,max,sin,cos}=Math,FOLGA=130,{T,mod,tela,ladrilha,prepara,leve}=LateralVida
 let fila=Promise.resolve(),vista_
 for(const [m,v] of Object.entries({casa:LATERAL_CASA,vorgath:LATERAL_VORGATH,fundo:LATERAL_FUNDO,plague:LATERAL_PLAGUE,rainha:LATERAL_RAINHA,cursed:LATERAL_CURSED,altheon:LATERAL_ALTHEON,nerethis:LATERAL_NERETHIS,bosque:LATERAL_BOSQUE,cnossos:LATERAL_CNOSSOS,atrio:LATERAL_ATRIO,esgoto:LATERAL_ESGOTO,eter:LATERAL_ETER,harpias:LATERAL_HARPIAS,coroa:LATERAL_COROA,cais:LATERAL_CAIS,fundicao:LATERAL_FUNDICAO,pomar:LATERAL_POMAR,salinas:LATERAL_SALINAS,mosteiro:LATERAL_MOSTEIRO,caravana:LATERAL_CARAVANA,geleira:LATERAL_GELEIRA,piche:LATERAL_PICHE,teatro:LATERAL_TEATRO,jardimossos:LATERAL_JARDIMOSSOS,estacao:LATERAL_ESTACAO,barragem:LATERAL_BARRAGEM,enxame:LATERAL_ENXAME,mangueolhos:LATERAL_MANGUEOLHOS,arquivo:LATERAL_ARQUIVO,recife:LATERAL_RECIFE,invertida:LATERAL_INVERTIDA,poco:LATERAL_POCO,ossario:LATERAL_OSSARIO,bazar:LATERAL_BAZAR,muralhas:LATERAL_MURALHAS,cume:LATERAL_CUME,ocaso:LATERAL_OCASO,bronze:LATERAL_BRONZE,jardim:LATERAL_JARDIM,caldeira:LATERAL_CALDEIRA,fenda:LATERAL_FENDA,ruptura:LATERAL_RUPTURA,rx_gosma:LATERAL_RX_GOSMA,rx_ambar:LATERAL_RX_AMBAR,rx_pedra:LATERAL_RX_PEDRA,rx_opera:LATERAL_RX_OPERA,rx_sol:LATERAL_RX_SOL,rx_mar:LATERAL_RX_MAR,rx_luas:LATERAL_RX_LUAS,rx_lago:LATERAL_RX_LAGO,rx_tear:LATERAL_RX_TEAR,rx_serra:LATERAL_RX_SERRA,dino:LATERAL_DINO,gvg:LATERAL_GVG,cidade:LATERAL_CIDADE,dg_campanario:LATERAL_DG_CAMPANARIO,dg_enseada:LATERAL_DG_ENSEADA,dg_nox:LATERAL_DG_NOX}))for(const k in v.cenas)CENAS[k]={...v.cenas[k],mapa:m,comum:v.arte}
 // Cena com `e` no fim é a mesma vista no espelho, com a mesma arte (rupturas.json: mundo de um trecho só anda por ele de ida e de volta, e a emenda
 // entre os trechos continua o desenho). Nada é baixado nem montado duas vezes.
 for(const k of ['rx_lago1','rx_tear1','rx_serra1'])if(CENAS[k])CENAS[k+'e']={...CENAS[k],espelho:k,vida:{...CENAS[k].vida,sons:CENAS[k].vida.sons.map(([t,x,...r])=>[t,2048-x,...r])}}
 const de=k=>CENAS[k]?.espelho||k
 // Desenha `fn(cx)` virado em volta do meio da faixa que começa em x0.
 const vira=(c,k,x0,cx,vw,fn)=>{if(!CENAS[k]?.espelho)return fn(cx);const w=2*x0+2048;c.save();c.translate(w,0);c.scale(-1,1);fn(w-cx-vw);c.restore()}
 const api={CENAS}
 const baixa=async src=>{const i=new Image();i.src=src;await i.decode();return i}
 function ler(i){const g=tela(i.width,i.height,1);g.drawImage(i,0,0);const d=g.getImageData(0,0,i.width,i.height).data;let s='';for(let n=0;n<d.length;n++)if((n&3)<3&&d[n])s+=String.fromCharCode(d[n]);return s}
 // As dungeons usam arte: [nomes], com as imagens todas em `arte` do mapa.
 async function abre(k){const C=CENAS[k],A=C.comum,im={},L=Array.isArray(C.arte)?C.arte.map(n=>[n,A[n[0]==='*'?C.mapa+'_'+n.slice(1):k+'_'+n]]):Object.entries(C.arte).concat(Object.keys(A).map(n=>['*'+n,A[n]]))
  await Promise.all(L.map(async([n,s])=>{im[n]=img[s]??=await baixa(s)}))
  const D=JSON.parse(ler(im.dados)),s={im,folha:im.folha,D,S:[]};D.h=D.g.filter(o=>o[0]==='s');D.g=D.g.filter(o=>o[0]!=='s');let t=performance.now()
  // Um trecho por vez, em fatias: longas para o que está na tela, curtas para o vizinho, que fica pronto enquanto se joga.
  await (fila=fila.then(async()=>{for(const _ of prepara(s))if(performance.now()-t>(vista_===k?24:5)){await new Promise(r=>setTimeout(r));t=performance.now()}}));K[k]=s;C.pronta=true}
 // Baixa e decodifica a arte da cena uma vez. Enquanto não chega, desenha só a cor do fundo.
 api.carrega=n=>{const k=de(n);return pedido[k]||(pedido[k]=CENAS[k]?abre(k).catch(e=>{setTimeout(()=>delete pedido[k],2000);console.error('Cena',k,e)}):Promise.resolve())}
 T.c=(c,k,[,n,f,y,der,al,resp,vai],V)=>{const w=k.im[n].width;c.globalAlpha=al*(resp?1-resp*(.5+.5*sin(V.t*.42)*cos(V.t*.17)):1);for(let X=V.cx+mod(-V.rel*f+V.t*der+(vai?vai*sin(V.t*.23):0),w)-w;X<V.cx+V.vw;X+=w)ladrilha(c,k,n,round(X),y===null?V.cy:V.yh+y,V);c.globalAlpha=1}
 T.i=(c,k,[,n,x,y],V)=>ladrilha(c,k,n,V.x0+x,V.yh+y,V)
 // Desenha uma lista. x0: começo da faixa no mundo; yh: linha do horizonte. O vento troca de pose 12 vezes por segundo.
 const vista=(L,x0,yh,cx,cy,vw,vh,t)=>{const q=floor(t*12),V={x0,yh,cx,cy,vw,vh,t,rel:cx-x0+FOLGA,oy:0,luz:[],pulsa:q!==L.q};L.q=q;return V}
 api.lista=(c,s,L,...v)=>{const V=vista(L,...v);for(const o of L)T[o[0]](c,s,o,V)}
 // A cena é montada em 1:1 numa tela à parte e ampliada de uma vez; com a câmera parada, só 24 vezes por segundo (12 no gráfico leve).
 // Pintar cada camada já ampliada, a cada quadro, dobrava o tempo do jogo inteiro sem placa de vídeo.
 const telas=[]
 api.monta=(n,k,c,cx,cy,vw,vh,t,fn)=>{const x=floor(cx),y=floor(cy),w=ceil(vw)+1,h=ceil(vh)+1,z=[k,x,y,floor(t*(leve()?12:24))].join();let B=telas[n];if(B?.canvas.width!==w||B.canvas.height!==h)B=telas[n]=tela(w,h)
  if(B.z!==z){B.z=z;B.setTransform(1,0,0,1,-x,-y);B.clearRect(x,y,w,h);fn(B,x,y,w,h)}
  c.drawImage(B.canvas,x,y)}
 // Tudo por trás dos personagens; `tinta` escurece o cenário. O que foi montado para outro mapa é solto na chegada.
 api.fundo=(c,k,x0,yh,cx,cy,vw,vh,t,tinta)=>{const C=CENAS[k],s=K[de(k)];vista_=de(k);api.monta(0,[k,!s,tinta],c,cx,cy,vw,vh,t,(B,x,y,w,h)=>{B.fillStyle=C?.fundo||'#131116';B.fillRect(x,y,w,h);if(!C)return
  const p=s?223:0;B.fillStyle=C.baixo;B.fillRect(x,yh+p,w,max(0,y+h-yh-p));if(!s){api.carrega(k);return}
  s.t=t;for(const o in K)if(CENAS[o].mapa!==C.mapa){delete K[o];delete pedido[o];CENAS[o].pronta=false}
  vira(B,k,x0,x,w,x=>api.lista(B,s,s.D.f,x0,yh,x,y,w,h,t));if(tinta){B.globalCompositeOperation='multiply';B.fillStyle=tinta;B.fillRect(x,y,w,h);B.globalCompositeOperation='source-over'}})}
 // Por cima dos personagens. O que voa solto vai direto na tela: os vagalumes somam luz ao que está atrás.
 api.frente=(c,k,x0,yh,cx,cy,vw,vh,t)=>{const s=K[de(k)];if(!s)return;api.monta(1,k,c,cx,cy,vw,vh,t,(B,x,y,w,h)=>vira(B,k,x0,x,w,x=>api.lista(B,s,s.D.g,x0,yh,x,y,w,h,t)));vira(c,k,x0,cx,vw,cx=>api.lista(c,s,s.D.h,x0,yh,cx,cy,vw,vh,t))}
 // Miniatura para o mapa: só o que está preso na faixa.
 api.mini=(c,k,x0,yh)=>{const C=CENAS[k],s=K[de(k)];if(!CENAS[de(k)]?.pronta){api.carrega(k);return false}c.save();c.beginPath();c.rect(x0,yh-110,2048,280);c.clip();c.fillStyle=C.fundo;c.fillRect(x0,yh-110,2048,150)
  const V={...vista([],x0,yh,x0,yh-110,2048,280,s.t||1),fixo:1};vira(c,k,x0,x0,2048,()=>{for(const o of s.D.f)if('iab'.includes(o[0])||'pfq'.includes(o[0])&&o[o[0]==='f'?2:1]===1)T[o[0]](c,s,o,V)});c.restore();return true}
 return api
})();
