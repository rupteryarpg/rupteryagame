// Cenários da visão lateral: um registro por chave de cena (bosque1, cursed2...), desenhado por lateral.js.
//  CENAS[chave] = {fundo, baixo: cores do céu e do pé da tela · arte: imagens do trecho (as dos dois trechos ficam em `arte` do mapa) · vida: {sons, vaos}}
//   sons: [[tipo, x, raio, volume]] que audio.js toca · vaos: [x] dos lugares livres (150 px) para as entradas de dungeon
//  A imagem `dados` guarda {f: atrás dos heróis, g: na frente, s: peças da folha, a: águas}: listas de desenhos na ordem em que saem.
//   c camada que se repete · i imagem fixa · p peças ao vento · f faixa ao vento · q quadros · b grupo que boia · a água · n névoa · l luz
//   h chama · v fumaça · z alma · s soltas no ar · g gota · e de vez em quando. Os números de cada um: arte/lateral/vida.py, que os escreve.
//  Medidas em px, do começo da faixa e da linha do horizonte. Arte em lateral-arte-<mapa>.js, gerada por arte/lateral/<mapa>.py.
const LateralCenas=(()=>{
 const CENAS={},img={},pedido={},K={},{floor,round,max,sin,cos}=Math,FOLGA=130,{T,mod,tela,ladrilha,prepara}=LateralVida
 let fila=Promise.resolve(),vista_
 for(const [m,v] of Object.entries({vorgath:LATERAL_VORGATH,cursed:LATERAL_CURSED,altheon:LATERAL_ALTHEON,nerethis:LATERAL_NERETHIS,bosque:LATERAL_BOSQUE,dg_bosque:LATERAL_DG_BOSQUE,dg_cursed:LATERAL_DG_CURSED,dg_altheon:LATERAL_DG_ALTHEON,dg_nerethis:LATERAL_DG_NERETHIS,dg_vorgath:LATERAL_DG_VORGATH}))for(const k in v.cenas)CENAS[k]={...v.cenas[k],mapa:m,comum:v.arte}
 const api={CENAS}
 const baixa=async src=>{const i=new Image();i.src=src;await i.decode();return i}
 // Os números da cena vêm escritos nos pixels de uma imagem pequena.
 function ler(i){const g=tela(i.width,i.height,1);g.drawImage(i,0,0);const d=g.getImageData(0,0,i.width,i.height).data;let s='';for(let n=0;n<d.length;n++)if((n&3)<3&&d[n])s+=String.fromCharCode(d[n]);return s}
 // Aceita também arte: [nomes], com as imagens todas em `arte` do mapa (mapa_nome para as que têm *).
 async function abre(k){const C=CENAS[k],A=C.comum,im={},L=Array.isArray(C.arte)?C.arte.map(n=>[n,A[n[0]==='*'?C.mapa+'_'+n.slice(1):k+'_'+n]]):Object.entries(C.arte).concat(Object.keys(A).map(n=>['*'+n,A[n]]))
  await Promise.all(L.map(async([n,s])=>{im[n]=img[s]??=await baixa(s)}))
  const s={im,folha:im.folha,D:JSON.parse(ler(im.dados)),S:[]};let t=performance.now()
  // Um trecho por vez, em fatias: longas para o que está na tela, curtas para o vizinho, que fica pronto enquanto se joga.
  await (fila=fila.then(async()=>{for(const _ of prepara(s))if(performance.now()-t>(vista_===k?24:5)){await new Promise(r=>setTimeout(r));t=performance.now()}}));K[k]=s;C.pronta=true}
 // Baixa e decodifica a arte da cena uma vez. Enquanto não chega, desenha só a cor do fundo.
 api.carrega=k=>pedido[k]||(pedido[k]=CENAS[k]?abre(k).catch(e=>{delete pedido[k];console.error('Cena',k,e)}):Promise.resolve())
 // Desenhos parados: [c, imagem, fração da câmera, y (nulo = alto da tela), px/s, transparência, respira, vaivém] e [i, imagem, x, y].
 T.c=(c,k,[,n,f,y,der,al,resp,vai],V)=>{const w=k.im[n].width;c.globalAlpha=al*(resp?1-resp*(.5+.5*sin(V.t*.42)*cos(V.t*.17)):1);for(let X=V.cx+mod(-V.rel*f+V.t*der+(vai?vai*sin(V.t*.23):0),w)-w;X<V.cx+V.vw;X+=w)ladrilha(c,k,n,round(X),y===null?V.cy:V.yh+y,V);c.globalAlpha=1}
 T.i=(c,k,[,n,x,y],V)=>ladrilha(c,k,n,V.x0+x,V.yh+y,V)
 // Desenha uma lista. s: {im, folha, D, S}; x0: começo da faixa no mundo; yh: linha do horizonte. O vento troca de pose 12 vezes por segundo.
 const vista=(L,x0,yh,cx,cy,vw,vh,t)=>{const q=floor(t*12),V={x0,yh,cx,cy,vw,vh,t,rel:cx-x0+FOLGA,oy:0,luz:[],pulsa:q!==L.q};L.q=q;return V}
 api.lista=(c,s,L,...v)=>{const V=vista(L,...v);for(const o of L)T[o[0]](c,s,o,V)}
 // Tudo por trás dos personagens. O que foi montado para outro mapa é solto na chegada.
 api.fundo=(c,k,x0,yh,cx,cy,vw,vh,t)=>{const C=CENAS[k],s=K[k];vista_=k;c.fillStyle=C?.fundo||'#131116';c.fillRect(cx,cy,vw,vh);if(!C)return
  const y=C.pronta?223:0;c.fillStyle=C.baixo;c.fillRect(cx,yh+y,vw,max(0,cy+vh-yh-y));if(!C.pronta){api.carrega(k);return}
  s.t=t;for(const o in K)if(CENAS[o].mapa!==C.mapa){delete K[o];delete pedido[o];CENAS[o].pronta=false}
  api.lista(c,s,s.D.f,x0,yh,cx,cy,vw,vh,t)}
 // Por cima dos personagens.
 api.frente=(c,k,...v)=>{if(CENAS[k]?.pronta)api.lista(c,K[k],K[k].D.g,...v)}
 // Miniatura para o mapa: só o que está preso na faixa.
 api.mini=(c,k,x0,yh)=>{const C=CENAS[k],s=K[k];if(!C?.pronta){api.carrega(k);return false}c.save();c.beginPath();c.rect(x0,yh-110,2048,280);c.clip();c.fillStyle=C.fundo;c.fillRect(x0,yh-110,2048,150)
  const V={...vista([],x0,yh,x0,yh-110,2048,280,s.t||1),fixo:1};for(const o of s.D.f)if('iab'.includes(o[0])||'pfq'.includes(o[0])&&o[o[0]==='f'?2:1]===1)T[o[0]](c,s,o,V);c.restore();return true}
 return api
})();
