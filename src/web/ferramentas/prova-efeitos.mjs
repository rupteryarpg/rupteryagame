// Prova dos efeitos da lista, quadro por quadro, sem abrir o jogo: node ferramentas/prova-efeitos.mjs <saida.png> [nomes ou prefixos...] [--q=8] [--luta] [--claro]
// Cada fileira é um efeito em instantes seguidos, no tamanho do jogo, com o herói de medida em pé no ponto de apoio e uma cruz nesse ponto.
import {writeFileSync} from 'node:fs'
import {LISTA} from '../arte/efeitos-lista.mjs'
import {quadros,tempos} from '../arte/efeitos-assa.mjs'
import {canvas} from '../arte/pixelfx/tools/lib/fxlib.mjs'
import {createFrame,painterFor,drawActor,stockActor,composite} from '../arte/pixelfx/src/core/index.js'
const args=process.argv.slice(2),op=Object.fromEntries(args.filter(a=>a.startsWith('--')).map(a=>a.slice(2).split('='))),[saida,...filtro]=args.filter(a=>!a.startsWith('--')),N=+(op.q||8)
const nomes=Object.keys(LISTA).filter(n=>!filtro.length||filtro.some(f=>n===f||n.startsWith(f+'-')||f.endsWith('*')&&n.startsWith(f.slice(0,-1))))
const linhas=[];for(const n of nomes){const e=LISTA[n],mod=await import('../arte/pixelfx/src/fx/'+e.fx+'.js'),T=tempos(e,{duration:1,...mod.meta}),Q=[...quadros(e,mod)];let fim=Q.length;while(fim>1&&!Q[fim-1].frente&&!Q[fim-1].tras)fim--
 let x0=-16,y0=-44,x1=16,y1=6;for(const q of Q)for(const v of [q.frente,q.tras])if(v){x0=Math.min(x0,v.ox);y0=Math.min(y0,v.oy);x1=Math.max(x1,v.ox+v.l);y1=Math.max(y1,v.oy+v.al)}
 linhas.push({n,e,Q,T,fim,x0:Math.floor(x0)-2,y0:Math.floor(y0)-2,w:Math.ceil(x1-x0)+4,h:Math.ceil(y1-y0)+4,pico:e.pico!==undefined?e.pico-(e.de||0):null})}
const W=Math.max(...linhas.map(l=>l.w*N+(N-1)*3)),H=linhas.reduce((s,l)=>s+l.h+12,0),o=canvas(W,H,[14,12,18,255])
const chao=op.claro!==undefined?[196,190,204,255]:[58,54,68,255],ceu=op.claro!==undefined?[222,196,196,255]:[32,30,44,255],A=stockActor(2),bf=createFrame(A.w,A.h);painterFor(bf).place(-A.x,-A.y);drawActor(painterFor(bf).place(-A.x,-A.y),A);const boneco=composite(bf,new Uint8ClampedArray(A.w*A.h*4),null);for(let i=3;i<boneco.length;i+=4)boneco[i]=boneco[i]?150:0
let y=0;for(const l of linhas){o.text(l.n.toUpperCase()+'  '+l.e.fx.toUpperCase()+'  '+l.fim+' Q  '+(l.T[l.fim-1][0]+l.T[l.fim-1][1]*.02-(l.e.de||0)).toFixed(2)+' S'+(l.pico!==null?'  PICO '+l.pico.toFixed(2):''),2,y+2,1,[230,224,240],'big')
 const corpo=l.e.pivo?[-l.e.pivo[0],-l.e.pivo[1]]:[0,0]
 for(let k=0;k<N;k++){const i=Math.min(l.fim-1,Math.round(k*(l.fim-1)/Math.max(1,N-1))),X=k*(l.w+3),Y=y+11,ox=X-l.x0,oy=Y-l.y0,piso=oy+corpo[1]
  o.rect(X,Y,l.w,l.h,ceu);if(piso<Y+l.h)o.rect(X,Math.max(Y,piso-10),l.w,Y+l.h-Math.max(Y,piso-10),chao)
  const q=l.Q[i];const cola=v=>v&&o.paste(v.p,v.l,v.al,ox+Math.round(v.ox),oy+Math.round(v.oy));cola(q.tras);if(op.semboneco===undefined)o.paste(boneco,A.w,A.h,ox+corpo[0]+A.x,piso+A.y);cola(q.frente);o.rect(ox-2,oy,5,1,[255,60,120,255]);o.rect(ox,oy-2,1,5,[255,60,120,255])}
 y+=l.h+12}
writeFileSync(saida,o.png());console.log(linhas.length,'efeitos',W+'x'+H)
