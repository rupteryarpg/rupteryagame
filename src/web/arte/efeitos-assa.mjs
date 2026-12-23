// Um efeito da lista vira folha de quadros. Roda igual no Node (conferência, régua) e no Worker do jogo (efeitos-forno.js).
// Cada quadro sai recortado; `f` são os da frente, `t` os de trás do personagem: [x na folha, y na folha, largura, altura, x e y a partir do ponto de apoio].
import {createFrame,clearFrame,createFx,composite,PAL,stockActor,painterFor,hex} from './pixelfx/src/core/index.js'
export const TIQUE=20 // o relógio dos efeitos no jogo anda de 20 em 20 ms; `r` é quantos tiques dura cada quadro
const paleta=c=>c===undefined?undefined:typeof c==='string'?PAL[c]:c
// Efeito feito para o boneco da biblioteca: aqui ele recebe a silhueta sem as cores do corpo e só desenha o que é dele (chama, faísca, contorno).
// `corpo:'vazio'` na lista tira também a silhueta; `corpo:'solto'` usa a silhueta só para achar os pontos (braço, cabeça, pé) e não a pinta nem contorna. `alt` é a altura de quem veste o efeito (o boneco tem 40 px): a silhueta cresce com ele e o pixel não.
export const BONECO=40
const corpo=(vazio,alt)=>{
 const a=stockActor(2),k=alt/a.h,w=Math.round(a.w*k),h=Math.round(a.h*k),data=new Uint8Array(w*h)
 if(!vazio)for(let y=0;y<h;y++)for(let x=0;x<w;x++)data[y*w+x]=a.mask.data[Math.min(a.h-1,Math.floor(y/k))*a.w+Math.min(a.w-1,Math.floor(x/k))]
 return {...a,mask:{...a.mask,w,h,data},pixels:new Uint32Array(w*h),x:-Math.floor(w/2),y:-h,w,h,head:[0,-h],chest:[0,Math.round(a.chest[1]*k)],...(a.eyes?{eyes:a.eyes.map(([x,y])=>[Math.floor(x*k),Math.floor(y*k)])}:{})}
}
// Instantes desenhados: [segundo do efeito, tiques na tela]. `passos` muda o ritmo no caminho: [até que segundo, tiques por quadro, velocidade].
export function tempos(e,m){const de=e.de||0,ate=e.ate??m.duration,passos=e.passos||[[ate,e.r||2]],l=[];let t=de;for(const [fim,r,vel=1] of passos)while(t<Math.min(fim,ate)-1e-6){l.push([t,r]);t+=r*vel*TIQUE/1000}return l}
function borda(f,E=8){const {w,h,light:L}=f;for(let y=0;y<h;y++){const ey=Math.min(y,h-1-y);for(let x=0;x<w;x++){const e=Math.min(ey,x,w-1-x);if(e>=E){x=w-1-E;continue}const i=y*w+x,l=L[i];if(!(l&0xffffff))continue;const u=(e+.5)/E,k=u*u*(3-2*u);L[i]=(l&0xff000000)|Math.round((l&255)*k)|Math.round((l>>>8&255)*k)<<8|Math.round((l>>>16&255)*k)<<16}}}
export function* quadros(e,mod){
 const m={fps:30,loop:false,duration:1,options:{},...mod.meta},[W,H]=m.size,alt=e.alt||BONECO,M=(e.margem||0)+Math.max(0,alt-BONECO),[OX,OY]=m.origin,[px,py]=e.pivo||[0,0],o={...(e.o||{})}
 // O apoio fica em (0,0); girar o efeito (`graus`) é girar em volta dele, com os pixels redesenhados na grade.
 const ang=(e.graus||0)*Math.PI/180,cs=Math.cos(ang),sn=Math.sin(ang);let X0=-OX-px-M,Y0=-OY-py-M,X1=W-OX-px+M,Y1=H-OY-py+M
 if(ang){const q=[[X0,Y0],[X1,Y0],[X0,Y1],[X1,Y1]].map(([x,y])=>[x*cs-y*sn,x*sn+y*cs]),xs=q.map(v=>v[0]),ys=q.map(v=>v[1]);X0=Math.floor(Math.min(...xs));X1=Math.ceil(Math.max(...xs));Y0=Math.floor(Math.min(...ys));Y1=Math.ceil(Math.max(...ys))}
 const w=X1-X0,h=Y1-Y0,a=createFrame(w,h,X0,Y0),b=createFrame(w,h,X0,Y0),saida=new Uint8ClampedArray(w*h*4)
 for(const k of Object.keys(o))if(typeof o[k]==='string'&&PAL[o[k]])o[k]=PAL[o[k]]
 if(e.cores!==undefined)o.palette=paleta(e.cores);if(e.semente!==undefined)o.seed=e.semente;if(m.actor&&!o.actor)o.actor=corpo(e.corpo==='vazio',alt)
 const inst=createFx(mod,{x:-(px*cs-py*sn),y:-(px*sn+py*cs),angle:ang,light:e.luz??1,...o}),dois=!!mod.drawBack&&!e.junto
 if(e.corpo==='solto')for(const q of [a,b]){const P=painterFor(q);P.mask=P.outline=()=>{}}
 const recorta=f=>{composite(f,saida,null);let x0=w,y0=h,x1=-1,y1=-1;for(let y=0,i=3;y<h;y++)for(let x=0;x<w;x++,i+=4)if(saida[i]>10){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return 0;const l=x1-x0+1,al=y1-y0+1,p=new Uint8ClampedArray(l*al*4);for(let j=0;j<al;j++)p.set(saida.subarray(((y0+j)*w+x0)*4,((y0+j)*w+x0+l)*4),j*l*4);return {l,al,ox:x0+X0,oy:y0+Y0,p}}
 // Efeito tingido (Eco de um chefe): o brilho também muda de cor, mesmo onde o efeito acende uma luz de cor fixa.
 const T=e.tinta&&hex(paleta(e.cores)[Math.floor(paleta(e.cores).length*.62)]),tinge=f=>{if(!T)return;const L=f.light;for(let i=0;i<L.length;i++){const l=L[i];if(!(l&0xffffff))continue;const k=Math.max(l&255,l>>>8&255,l>>>16&255)/255;L[i]=(l&0xff000000)|Math.round((T&255)*k)|Math.round((T>>>8&255)*k)<<8|Math.round((T>>>16&255)*k)<<16}}
 let t=0
 for(const [at,r] of tempos(e,m)){while(t<at-1e-6){const s=Math.min(1/60,at-t);inst.update(s);t+=s}
  clearFrame(a);let tras=0;if(dois){clearFrame(b);inst.draw(b,'back');tinge(b);borda(b);tras=recorta(b);inst.draw(a,'front')}else inst.draw(a);tinge(a);borda(a);yield {r,frente:recorta(a),tras}}
}
// Nome de variante: `efeito%tinta~altura@graus`, por exemplo pyro-arde~80 (num monstro de 80 px), aco-corte@45, pyro-meteoro%gelo (no Eco do dragão).
export function variante(lista,nome,tintas={}){const [,base,cor,alt,graus]=/^([^~@%]+)(?:%([a-z]+))?(?:~(\d+))?(?:@(-?\d+))?$/.exec(nome),e=lista[base];return {...e,...(cor?{cores:tintas[cor],tinta:true}:{}),...(alt?{alt:+alt}:{}),...(graus?{graus:+graus}:{})}}
export function assa(e,mod){
 const f=[],t=[],pecas=[];for(const q of quadros(e,mod)){for(const [lista,v] of [[f,q.frente],[t,q.tras]]){if(!v){lista.push(0);continue}const r=[0,0,v.l,v.al,v.ox,v.oy];lista.push(r);pecas.push([r,v.p])}}
 // Prateleiras: do mais alto ao mais baixo, até 1024 px de largura (ou a do maior quadro).
 pecas.sort((a,b)=>b[0][3]-a[0][3]);const L=Math.max(1024,...pecas.map(x=>x[0][2]));let x=0,y=0,alt=0,w=1;for(const [r] of pecas){if(x+r[2]>L){x=0;y+=alt;alt=0}r[0]=x;r[1]=y;x+=r[2];w=Math.max(w,x);alt=Math.max(alt,r[3])}
 const h=Math.max(1,y+alt),buf=new Uint8ClampedArray(w*h*4);for(const [r,p] of pecas)for(let j=0;j<r[3];j++)buf.set(p.subarray(j*r[2]*4,(j+1)*r[2]*4),((r[1]+j)*w+r[0])*4)
 return {w,h,buf,f,t:t.some(Boolean)?t:0}
}
