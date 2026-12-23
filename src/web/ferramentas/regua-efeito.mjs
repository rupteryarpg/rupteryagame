// Régua dos efeitos: mede um efeito como ele sai no jogo e compara com os da biblioteca pixelfx (o padrão que o dono escolheu em 23/12/2026).
//   node ferramentas/regua-efeito.mjs [nomes ou prefixos...]   mede efeitos da lista do jogo (sem nome: só os nossos, os de rupterya/)
//   node ferramentas/regua-efeito.mjs --calibra                refaz docs/regua-efeito.json com todos os efeitos originais da biblioteca
// `!` marca o que saiu da faixa em que ficam 9 de cada 10 efeitos da biblioteca. Fora da faixa mostra onde olhar; quem decide é a folha de prova.
//  claro    % dos pixels desenhados que chegam perto do branco no quadro mais forte (miolo e fio branco-quente)
//  chapado  % ocupada pela maior mancha de uma cor só (o padrão é linha e luz, não massa de tinta)
//  brilho   % da área que é luz suave em volta do desenho
//  tons     quantas cores cheias há no quadro mais forte
//  ataque   em que parte da duração vem o pico, em % (rápido para bater, devagar para sumir)
//  miudo    % de pixels sem nenhum vizinho visível (faísca é bom, ruído não)
//  sobra    % do pico que ainda está na tela no último quadro (efeito de um golpe termina limpo)
//  emenda   laço: diferença entre o último e o primeiro quadro, contra a diferença normal entre dois quadros
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {LISTA} from '../arte/efeitos-lista.mjs'
import {quadros} from '../arte/efeitos-assa.mjs'
const ARQ=new URL('../../../docs/regua-efeito.json',import.meta.url),LIB=new URL('../arte/pixelfx/src/fx/',import.meta.url),args=process.argv.slice(2)
const junta=q=>{const P=[q.tras,q.frente].filter(Boolean);if(!P.length)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const v of P){x0=Math.min(x0,v.ox);y0=Math.min(y0,v.oy);x1=Math.max(x1,v.ox+v.l);y1=Math.max(y1,v.oy+v.al)}
 const w=x1-x0,h=y1-y0,p=new Uint8ClampedArray(w*h*4);for(const v of P)for(let y=0;y<v.al;y++)for(let x=0;x<v.l;x++){const i=(y*v.l+x)*4,o=((y+v.oy-y0)*w+x+v.ox-x0)*4;if(v.p[i+3]>p[o+3])for(let k=0;k<4;k++)p[o+k]=v.p[i+k]}return {w,h,p,x0,y0}}
const peso=f=>{if(!f)return 0;let s=0;for(let i=0;i<f.p.length;i+=4)s+=f.p[i+3]*(Math.max(f.p[i],f.p[i+1],f.p[i+2])+40);return s/75000}
const difere=(a,b)=>{const x0=Math.min(a.x0,b.x0),y0=Math.min(a.y0,b.y0),x1=Math.max(a.x0+a.w,b.x0+b.w),y1=Math.max(a.y0+a.h,b.y0+b.h);let s=0;const v=(f,x,y,k)=>{x-=f.x0;y-=f.y0;return x<0||y<0||x>=f.w||y>=f.h?0:f.p[(y*f.w+x)*4+k]*f.p[(y*f.w+x)*4+3]/255};for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2)for(let k=0;k<3;k++)s+=Math.abs(v(a,x,y,k)-v(b,x,y,k));return s}
export function mede(e,mod){
 const loop=!!mod.meta.loop,Q=[...quadros(e,mod)].map(junta),P=Q.map(peso);let pico=0;for(let i=1;i<P.length;i++)if(P[i]>P[pico])pico=i;const f=Q[pico];if(!f)return null
 const {w,h,p}=f,n=w*h,cor=new Int32Array(n).fill(-1);let cheio=0,suave=0,claro=0;const tons=new Set()
 for(let i=0;i<n;i++){const a=p[i*4+3];if(a>200){cheio++;const [r,g,b]=[p[i*4],p[i*4+1],p[i*4+2]];cor[i]=r>>3<<10|g>>3<<5|b>>3;tons.add(cor[i]);if(Math.min(r,g,b)>196)claro++}else if(a>10)suave++}
 const vis=new Uint8Array(n);let maior=0,solto=0;for(let i=0;i<n;i++)if(cor[i]>=0){const x=i%w,y=i/w|0;let viz=0;for(let j=-1;j<2;j++)for(let k=-1;k<2;k++)if((j||k)&&x+k>=0&&x+k<w&&y+j>=0&&y+j<h&&p[(i+j*w+k)*4+3]>90)viz++;if(!viz)solto++
  if(!vis[i]){const pilha=[i];vis[i]=1;let t=0;while(pilha.length){const q=pilha.pop();t++;const a=q%w;for(const v of [a?q-1:-1,a<w-1?q+1:-1,q-w,q+w])if(v>=0&&v<n&&!vis[v]&&cor[v]===cor[i]){vis[v]=1;pilha.push(v)}}maior=Math.max(maior,t)}}
 const base=Math.max(24,cheio),r={claro:100*claro/base,chapado:100*maior/base,brilho:100*suave/Math.max(1,suave+cheio),tons:tons.size,miudo:100*solto/base}
 if(!loop){r.ataque=100*pico/Math.max(1,Q.length-1);r.sobra=100*P[P.length-1]/P[pico]}
 else if(Q.length>3&&Q[0]&&Q[Q.length-1]){const d=Q.slice(1).map((q,i)=>q&&Q[i]?difere(q,Q[i]):0).sort((a,b)=>a-b);r.emenda=difere(Q[Q.length-1],Q[0])/Math.max(1,d[Math.floor(d.length*.75)])}
 r.largura=w;r.altura=h;return r
}
const abre=fx=>import(new URL(fx+'.js',LIB).href)
// O que conta contra: acima da faixa em `chapado`, `sobra`, `emenda`, `miudo`, `ataque`; abaixo em `claro`, `brilho`, `tons`.
const PIOR={chapado:1,sobra:1,emenda:1,miudo:1,ataque:1,claro:-1,brilho:-1,tons:-1}
if(args.includes('--calibra')){
 const {default:todos}=await import('../arte/pixelfx/src/fx/index.js').then(m=>({default:m.default||m})),ids=readFileSync(new URL('../arte/pixelfx/docs/CATALOG.md',import.meta.url),'utf8').match(/`[a-z]+\/[a-z0-9-]+`/g).map(s=>s.slice(1,-1)).filter((x,i,l)=>l.indexOf(x)===i&&!x.startsWith('rupterya/')&&existsSync(new URL(x+'.js',LIB)))
 const S={golpe:{},laco:{}};let n=0;for(const id of ids){const mod=await abre(id),r=mede({fx:id,r:3},mod);if(!r)continue;n++;const s=S[mod.meta.loop?'laco':'golpe'];for(const k in PIOR)if(r[k]!==undefined)(s[k]??=[]).push(r[k])}
 const faixa=l=>{l.sort((a,b)=>a-b);const q=p=>+l[Math.min(l.length-1,Math.round(p*(l.length-1)))].toFixed(1);return [q(.05),q(.5),q(.95)]}
 const o={fonte:'pixelfx (MIT): '+n+' efeitos originais; menor, meio e maior de 9 em cada 10',...Object.fromEntries(Object.entries(S).map(([t,s])=>[t,Object.fromEntries(Object.entries(s).map(([k,l])=>[k,faixa(l)]))]))}
 writeFileSync(ARQ,JSON.stringify(o,null,1)+'\n');console.log(JSON.stringify(o));process.exit(0)}
const R=JSON.parse(readFileSync(ARQ,'utf8')),nomes=Object.keys(LISTA).filter(n=>args.length?args.some(f=>n===f||n.startsWith(f+'-')):LISTA[n].fx.startsWith('rupterya/'))
console.log('faixa golpe '+Object.entries(R.golpe).map(([k,v])=>k+' '+(PIOR[k]>0?'≤'+v[2]:'≥'+v[0])).join(' · '));console.log('faixa laço  '+Object.entries(R.laco).map(([k,v])=>k+' '+(PIOR[k]>0?'≤'+v[2]:'≥'+v[0])).join(' · '))
let fora=0;for(const n of nomes){const mod=await abre(LISTA[n].fx),r=mede({r:3,...LISTA[n],passos:undefined},mod);if(!r){console.log(n.padEnd(16),'vazio');fora++;continue}
 const f=R[mod.meta.loop?'laco':'golpe'],ruim=[];const txt=Object.keys(PIOR).filter(k=>r[k]!==undefined&&!(k==='sobra'&&LISTA[n].ate)).map(k=>{const v=r[k],x=PIOR[k]>0?v>f[k][2]*1.02+.1:v<f[k][0]*.98-.1;if(x)ruim.push(k);return k+' '+(v>=10?Math.round(v):v.toFixed(1))+(x?'!':'')});if(ruim.length)fora++
 console.log(n.padEnd(16),(r.largura+'×'+r.altura).padEnd(9),txt.join(' · '))}
console.log(nomes.length+' efeitos, '+fora+' com algo fora da faixa')
