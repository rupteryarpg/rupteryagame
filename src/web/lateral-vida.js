// Vida dos cenários de lado: vento, plantas, água, névoa, fogo, luz, almas, folhas e acontecimentos.
// lateral-cenas.js cuida da ordem; aqui fica o desenho de cada tipo. Dados e arte vêm de arte/lateral/vida.py.
//  Vento: uma rajada anda pela tela (a conta de bosque-vento.js) e cada planta responde quando ela passa.
//  Poses: o que balança vira poses prontas em canvas. Cada tufo anda 1 px na sua vez, então o vento corre pela copa.
//  Água: paleta fechada com corrente, beira rasa, espuma, reflexo tremido, brilhos e anéis; só na área visível.
const LateralVida=(()=>{
 const {floor,round,ceil,max,min,sin,cos,abs,sign,tanh,hypot,PI}=Math,TAU=2*PI
 const h=n=>{n=sin(n*127.1)*43758.5453;return n-floor(n)},mod=(v,n)=>(v%n+n)%n
 const leve=()=>window.rpGraficosAtual?.()==='leve'
 const tela=(w,h,l)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',l?{willReadFrequently:true}:{});g.imageSmoothingEnabled=false;return g}
 const cor32=c=>{c=parseInt(c,16);return (255<<24|(c&255)<<16|c&65280|c>>16)>>>0}
 const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
 // ---- vento ----
 const pulso=(a,d)=>a>0&&a<d?sin(PI*a/d)**2:0
 const rajada=(x,t)=>{const q=t-x/238;return .83*pulso(mod(q+89.6,9),3.1)+.39*pulso(mod(q+85.6,9),2.45)}
 const vento=(x,t,p)=>{const f=TAU*(t-x/238)/9;return tanh(.37*(.92*sin(3*f+p)+.31*sin(5*f+1.7*p)+.18*sin(2*f+.7*p)+.15+2.25*rajada(x,t)))}
 // Ruído em manchas de dx × dy que se repete em w × h (potências de 2), de 0 a 255.
 function ruido(w,hh,dx,dy,s){const X=w/dx,Y=hh/dy,o=new Uint8Array(w*hh),g=Array.from({length:X*Y},(_,i)=>h(i+s*97.3)),f=u=>u*u*(3-2*u)
  for(let y=0,i=0;y<hh;y++)for(let x=0;x<w;x++,i++){const p=floor(x/dx),q=floor(y/dy),u=f(x/dx-p),v=f(y/dy-q),r=(p+1)%X,d=q*X,e=(q+1)%Y*X
   o[i]=255.9*((g[d+p]*(1-u)+g[d+r]*u)*(1-v)+(g[e+p]*(1-u)+g[e+r]*u)*v)}
  return o}
 const NT=ruido(256,256,8,8,5),NA=ruido(256,64,16,4,11),NB=ruido(256,64,8,2,23),NC=ruido(256,64,64,16,31),SEN=Int8Array.from({length:256},(_,i)=>round(127*sin(i*TAU/256)))
 // ---- poses ----
 // p=[y preso, y solto, desvio em px, poses de cada lado, tufo em px (0 = peça dura)]. Preso abaixo do solto: raiz; acima: pendurado.
 // Pose grande fica em canvas próprio e faixa comprida em pedaços de 512 px: o navegador só segura o que aparece na tela.
 let gasto=0
 function poses(im,sx,sy,w,hh,p,volta){
  const [ya,yb,a,n0,c]=p,n=leve()?ceil(n0/2):n0,m=volta?0:ceil(abs(a)),W=w+2*m,y0=ya>yb?0:ya,R=ya>yb?min(hh,ya):hh-ya,N=2*n+1,e=c?8/c:0,L=volta?512:W,junto=!volta&&W*R<9e3,C=[]
  const g=tela(w,R,1);g.drawImage(im,sx,sy+y0,w,R,0,0,w,R);const s=new Uint32Array(g.getImageData(0,0,w,R).data.buffer);let J=junto&&tela(W,R*N)
  for(let q=-n;q<=n;q++){const I=(J||g).createImageData(W,R),d=new Uint32Array(I.data.buffer);let k=0
   for(let j=0;j<R;j++){let u=min(1,max(0,(ya-y0-j)/(ya-yb)));u=a*u*u*(3-2*u)*q/n
    for(let i=0;i<W;i++,k++){let x=i-m-floor(u+(c?NT[(j*e&255)<<8|(i-m)*e&255]/256:.5));if(volta)x=mod(x,w);if(x>=0&&x<w)d[k]=s[j*w+x]}}
   if(J)J.putImageData(I,0,(q+n)*R);else for(let x=0;x<W;x+=L){const o=tela(min(L,W-x),R);o.putImageData(I,-x,0);C.push(o.canvas)}}
  gasto+=W*R*N*4
  return {C,J:J&&J.canvas,k:ceil(W/L),n,m,W,R,y0,a,ya,yb}}
 // Muda no máximo uma pose por vez e só quando passa do meio: nada treme.
 const passa=(q,v)=>abs(v-q)>.62?q+sign(v-q):q
 // Imagem grande parada vira ladrilhos de 512 × 144 (sem os vazios), pelo mesmo motivo.
 function fatia(im){const L=[],w=im.width,hh=im.height;for(let y=hh;y>0;y-=144)for(let x=0;x<w;x+=512){const a=min(512,w-x),y0=max(0,y-144),b=y-y0,g=tela(a,b,1);g.drawImage(im,x,y0,a,b,0,0,a,b)
   const d=new Uint32Array(g.getImageData(0,0,a,b).data.buffer);if(!d.some(v=>v>>>24))continue;const o=tela(a,b);o.drawImage(g.canvas,0,0);L.push([o.canvas,x,y0,a,b])}
  return L}
 function ladrilha(c,K,n,X,Y,V){const L=(K.L??={})[n]??=fatia(K.im[n]);for(const [i,x,y,w,hh] of L)if(X+x<V.cx+V.vw&&X+x+w>V.cx&&Y+y<V.cy+V.vh&&Y+y+hh>V.cy)c.drawImage(i,X+x,Y+y)}
 // Peças da folha: [x, y, larg, alt, perfil?, [luz x, y, raio, cor]?]
 function peca(K,i){const [x,y,w,hh,p,l]=K.D.s[i];return K.S[i]??={x,y,w,h:hh,l,o:p?poses(K.folha,x,y,w,hh,p):null}}
 function carimba(c,K,S,X,Y,q,f){const o=S.o
  if(f){c.save();c.translate(2*X+S.w,0);c.scale(-1,1);q=-q}
  if(!o)c.drawImage(K.folha,S.x,S.y,S.w,S.h,X,Y,S.w,S.h)
  else{q=max(-o.n,min(o.n,q))+o.n;const r=S.h-o.R;if(r>0){const z=o.y0?0:o.R;c.drawImage(K.folha,S.x,S.y+z,S.w,r,X,Y+z,S.w,r)}
   if(o.J)c.drawImage(o.J,0,q*o.R,o.W,o.R,X-o.m,Y+o.y0,o.W,o.R);else c.drawImage(o.C[q],X-o.m,Y+o.y0)}
  if(f)c.restore()}
 // Posição na tela de algo da camada de fração f; rep: largura em que a camada se repete (0 = uma vez só).
 function cada(V,f,rep,x,w,fn){let X=(f===1?V.x0:V.cx-V.rel*f)+x;if(rep)X=V.cx-w+mod(X-V.cx+w,rep)
  for(;X<V.cx+V.vw;X+=rep||1e9)if(X+w>V.cx)fn(round(X))}
 const T={}
 T.p=(c,K,o,V)=>{const [,f,rep,L,alto]=o,Q=o.q??=[]
  L.forEach(([s,x,y,inv],i)=>{const S=peca(K,s);cada(V,f,rep,x,S.w,X=>{const n=S.o?.n||0
   if(n&&V.pulsa)Q[i]=Q[i]===undefined?round(vento(X,V.t,x*1.7)*n):passa(Q[i],vento(X,V.t,x*1.7)*n)
   const q=Q[i]||0,Y=(alto?V.cy:V.yh+V.oy)+y;carimba(c,K,S,X,Y,q,inv)
   if(S.l){const [lx,ly,r,cor]=S.l,O=S.o,u=O?min(1,max(0,(O.ya-ly)/(O.ya-O.yb))):0,d=O?round(O.a*u*u*(3-2*u)*q/O.n):0;V.luz.push([X+(inv?S.w-lx-d:lx+d),Y+ly,r,cor,x])}})})}
 // Faixa comprida que balança em pedaços de `seg` px (divide 512): copa, moita, capim. [img, f, y (nulo = alto da tela), perfil, seg, deriva, x]
 T.f=(c,K,o,V)=>{const [,n,f,y,p,seg,der=0,x0=0]=o,im=K.im[n],w=im.width,P=o.p??=poses(im,0,0,w,im.height,p,1),Q=o.q??=[],Y=y===null?V.cy:V.yh+y,r=im.height-P.R,rep=f===1?0:w,d=f===1?x0:V.t*der
  if(r>0){const z=P.y0?0:P.R,k=n+'_p';if(!K.im[k]){const g=tela(w,r);g.drawImage(im,0,z,w,r,0,0,w,r);K.im[k]=g.canvas}cada(V,f,rep,d,w,X=>ladrilha(c,K,k,X,Y+z,V))}
  if(Y+P.y0<V.cy+V.vh&&Y+P.y0+P.R>V.cy)for(let i=0;i*seg<w;i++){const u=i*seg,l=min(seg,w-u);cada(V,f,rep,d+u,l,X=>{
   if(V.pulsa){const v=vento(X,V.t,i*.8)*P.n;Q[i]=Q[i]===undefined?round(v):passa(Q[i],v)}
   c.drawImage(P.C[((Q[i]||0)+P.n)*P.k+(u>>9)],u&511,0,l,P.R,X,Y+P.y0,l,P.R)})}}
 // Quadros lado a lado na folha. [f, rep, [[peça do 1º quadro, quadros, x, y, por segundo, atraso]]]
 T.q=(c,K,o,V)=>{const [,f,rep,L]=o;for(const [s,n,x,y,r,a=0] of L){const [sx,sy,w,hh]=K.D.s[s];cada(V,f,rep,x,w,X=>c.drawImage(K.folha,sx+(floor(V.t*r+a)%n)*w,sy,w,hh,X,V.yh+y+V.oy,w,hh))}}
 // Grupo que boia ou flutua: [altura, período, fase, [desenhos], deriva de lado, período dela]
 T.b=(c,K,o,V)=>{const y=V.oy,x=V.x0;if(!V.fixo){V.oy+=round(o[1]*sin(TAU*(V.t/o[2]+o[3])));if(o[5])V.x0+=round(o[5]*sin(TAU*V.t/o[6]))}for(const s of o[4])T[s[0]](c,K,s,V);V.oy=y;V.x0=x}
 // ---- água ----
 // K.D.a: [x, y, larg, alt, x no mapa, y no mapa, estilo]. Mapa (imagem _agua): vermelho = tom (0 fora d'água), verde = espuma, azul = agitação.
 // Reflexo (imagem _refl): o que está em pé atrás, já virado e escurecido. Estilo: {p: paleta, e: [espuma...], v: [px/s, px/s], b: cor do brilho}
 const CURVA=Int16Array.from({length:1024},(_,i)=>{const s=(i-512)/128;return round(16*(s<-1.1?-1.5:s<.55?s*.75:s<.95?.6+(s-.55)*3:s<1.5?2.2:3))})
 const i32=L=>Int32Array.from(L,c=>cor32(c)|0)
 function abreAgua(K,a){const [x,y,w,hh,mx,my,e]=a,n=w*hh,le=im=>{const g=tela(w,hh,1);g.drawImage(im,mx,my,w,hh,0,0,w,hh);return g.getImageData(0,0,w,hh).data}
  const m=le(K.im.agua),A={x,y,w,h:hh,e,T:new Uint8Array(n),F:new Uint8Array(n),B:new Uint8Array(n),Y:new Uint8Array(w),R:new Int32Array(le(K.im.refl).buffer),P:i32(e.p),E:i32(e.e),g:e.b?cor32(e.b)|0:0,an:[],br:[],q:-1,I:new Int16Array(hh).fill(w),J:new Int16Array(hh)}
  for(let i=0;i<n;i++){if(m[4*i]){const x=i%w,y=(i-x)/w;A.I[y]=min(A.I[y],x);A.J[y]=x+1}A.T[i]=m[4*i];A.F[i]=m[4*i+1];A.B[i]=m[4*i+2]}
  for(let i=0;i<w;i++){let j=0;while(j<hh&&!A.T[j*w+i])j++;A.Y[i]=min(j,hh-1)}
  const q=K.im.quadros||K.im['*quadros'];if(e.q&&q){if(!K.Q){const g=tela(128,1536,1);g.drawImage(q,0,0);const d=g.getImageData(0,0,128,1536).data;K.Q=new Uint8Array(196608);for(let i=0;i<196608;i++)K.Q[i]=d[4*i]+8>>4}A.Q=K.Q}
  return A}
 const molha=(A,x,y)=>x>=0&&y>=0&&x<A.w&&y<A.h&&A.T[y*A.w+x]>0
 const anela=(A,x,y,s,t)=>{if(A.an.length<20&&molha(A,round(x),round(y)))A.an.push([round(x),round(y),t,s])}
 const ANT=new Int16Array(4096)
 // Um quadro d'água. s: encontro de duas correntes de manchas; a crista acesa é a beira de cima de cada onda.
 function corre(A,xa,n,s1,s2,s3,ond,k,rf,cr,Q,qf){const {w,h:H,T:M,F,B,Y,R,P,E,I,J,b:buf}=A,np=P.length-1,ne=E.length-1;ANT.fill(999)
  for(let y=0;y<H;y++){const by=(y&3)<<2,fim=min(n,J[y]-xa);for(let z=max(0,I[y]-xa),x=xa+z,o=y*n+z;z<fim;x++,z++,o++){const i=y*w+x|0,m=M[i];if(m===0){buf[o]=0;ANT[z]=999;continue}
   const yl=y-Y[x]+64|0,a=NA[(yl&63)<<8|x+y-s1&255],b=NB[(yl+23&63)<<8|x-s2&255],g=B[i],c=NC[(yl+9&63)<<8|x-s3&255],d=SEN[x*7+yl*26-ond&255]
   const s=((a+b-255)*(g+(c>>1))>>7)+(d>>3),f=F[i],ac=s>cr&&ANT[z]<=cr;ANT[z]=s
   if(f>0){const q=f+(a>>1)-(b>>2)+(d>>3);if(q>214){buf[o]=E[q>240?0:ne];continue}}
   const u=s*2+512;let v=m+k*CURVA[u<0?0:u>1023?1023:u]+(BAY[by|x&3]>>1)>>4;if(ac)v+=2;if(Q&&c>88)v+=Q[qf|(yl&127)<<7|x-s1&127]*(c>150?2:1)>>1;v=v<0?0:v>np?np:v
   if(s<rf){const r=R[i+(d*(g+30)>>13)+(b-128>>6)|0];if(r<0){buf[o]=s<rf-46?r:(r>>1&0x7f7f7f)+(P[v]>>1&0x7f7f7f)|0xff000000;continue}}
   buf[o]=P[v]}}}
 // Lava: os quadros do Hades antigo, em dois lençóis que se misturam para a repetição de 128 px sumir. Tom 4 = neutro.
 function ferve(A,xa,n,s1,s2,Q,q1,q2){const {w,h:H,T:M,F,Y,P,E,I,J,b:buf}=A,np=P.length-1
  for(let y=0;y<H;y++)for(let z=max(0,I[y]-xa),x=xa+z,o=y*n+z,fim=min(n,J[y]-xa);z<fim;x++,z++,o++){const i=y*w+x|0,m=M[i];if(m===0){buf[o]=0;continue}
   const yl=y-Y[x]+64|0,c=NC[(yl&63)<<8|x-(s1>>1)&255],g=c<96?0:c>160?64:c-96,v=(Q[q1|(yl&127)<<7|x-s1&127]*g+Q[q2|(yl+53&127)<<7|x-s2+71&127]*(64-g)>>6)+(m+(NA[(yl&63)<<8|x-s2&255]>>4)>>4)-4
   buf[o]=F[i]+(NB[(yl&63)<<8|x-s2&255]>>1)>200?E[0]:P[v<0?0:v>np?np:v]}}
 function pinta(A,xa,n,t,V){const {h:H,Y,P,e,b:buf}=A,[v1,v2]=e.v,s2=floor(t*v2),ond=floor(t*46),np=P.length-1,qf=floor(t*10)%12
  if(e.f)ferve(A,xa,n,floor(t*v1),s2,A.Q,qf<<14,(qf+5)%12<<14);else corre(A,xa,n,floor(t*v1),s2,floor(t*v1*.35),ond,e.k??1,e.r??40,e.c??70,A.Q,qf<<14)
  const gota=(x,y,c)=>{x=round(x);y=round(y);if(x>=xa&&x<xa+n&&molha(A,x,y))buf[y*n+x-xa]=c}
  // Brilhos: traços que nascem, correm com a água e somem; às vezes viram estrela.
  if(A.g){if(A.br.length<n/34){const x=xa+floor(h(t*7.3+A.br.length)*n),y=floor(h(t*3.1+A.br.length*5)*H);if(molha(A,x-4,y)&&molha(A,x+4,y))A.br.push([x,y,t,.6+h(x+t)*.9,1+h(y+t)*3])}
   A.br=A.br.filter(g=>t-g[2]<g[3]&&t>=g[2]);for(const [x,y,t0,l,r] of A.br){const v=sin((t-t0)/l*PI),q=round(v*r),X=x+(t-t0)*v1*.6;for(let j=-q;j<=q;j++)gota(X+j,y,abs(j)===q&&q?P[np-1]:A.g);if(r>3.2&&v>.85){gota(X,y-1,P[np]);gota(X,y+1,P[np])}}}
  A.an=A.an.filter(r=>t-r[2]<1.5*r[3]);for(const [x,y,t0,s] of A.an)for(let j=0;j<2;j++){const q=(t-t0-.26*j)/(1.4*s);if(q<0||q>=1)continue;const r=(1-(1-q)**1.6)*13*s+1,l=ceil(r*6.3)
   for(let z=0;z<l;z++){const u=z/l*TAU;if(cos(u*3+x+j)+.56*sin(u*5+y)>=-.98+1.45*q)gota(x+cos(u)*r,y+sin(u)*r*.4,P[max(0,np-floor(q*4))])}}
  // A lua na água: um traço por linha, mais largo perto de nós, que treme e falha.
  if(e.l){const [f,x,rep,l,cor]=e.l,X=round(mod(x-V.rel*f,rep)+V.cx-V.x0-A.x),c1=cor32(cor)|0,q=floor(t*5),y0=Y[min(A.w-1,max(0,X))]
   for(let p=1;y0+p<H;p++){const n1=h(p*3.7+q*.31+floor(q/3+p*.4)),r=round((l+p*.2)*(.25+.85*n1));if(n1<.2)continue;const c=X+round(2.4*sin(p*.8-t*2.1)+1.6*sin(p*.37+t*1.3))
    for(let i=-r;i<=r;i++)gota(c+i,y0+p,abs(i)>r-2?P[np-1]:c1);if(n1>.55)for(const s of [-1,1])for(let i=0;i<2+n1*4;i++)gota(c+s*(r+3+floor(9*h(p+s+q*.2))+i),y0+p,P[np-1])}}
 }
 T.a=(c,K,o,V)=>{const A=(K.A??=[])[o[1]]??=abreAgua(K,K.D.a[o[1]]),X=V.x0+A.x,Y=V.yh+A.y+V.oy
  let xa=max(0,V.cx-X),xb=min(A.w,V.cx+V.vw-X);if(xb<=xa)return
  const q=floor(V.t*(leve()?6:12));if(q!==A.q||xa<A.xa||xb>A.xb){A.q=q;xa=max(0,floor(xa)-30);xb=min(A.w,ceil(xb)+30);const n=xb-xa
   if(!A.c||A.n!==n){A.c=tela(n,A.h);A.i=A.c.createImageData(n,A.h);A.b=new Int32Array(A.i.data.buffer);A.n=n}
   if(xa!==A.xa)A.b.fill(0);A.xa=xa;A.xb=xb;pinta(A,xa,n,V.t,V);A.c.putImageData(A.i,0,0)}
  c.drawImage(A.c.canvas,X+A.xa,Y)}
 // Anel onde algo cai: procura a água naquele ponto do mundo.
 const pinga=(K,V,X,Y,s=.8)=>{for(const A of K.A||[])if(A&&molha(A,round(X-V.x0-A.x),round(Y-V.yh-A.y))){anela(A,X-V.x0-A.x,Y-V.yh-A.y,s,V.t);return true}return false}
 // ---- luz, fogo e névoa ----
 const guarda={},pronto=(k,f)=>guarda[k]??=f()
 // Halo em anéis pontilhados, no lugar de um degradê liso. a: achatamento (luz no chão).
 const halo=(cor,r,a=1)=>pronto(cor+r+'_'+a,()=>{const H=max(2,round(r*a)),g=tela(r*2,H*2);g.fillStyle=cor
  for(let y=0;y<H*2;y++)for(let x=0;x<r*2;x++){const d=hypot((x-r+.5)/r,(y-H+.5)/H),v=(1-d)**1.5*7+BAY[(y&3)<<2|x&3]/16-.5;if(v>=1&&d<1){g.globalAlpha=floor(v)*.066;g.fillRect(x,y,1,1)}}
  return g.canvas})
 function acende(c,X,Y,r,cor,s,t,V,a){r+=round(1.4*sin(t*2.6+s)+.8*sin(t*6.7+s*3));if(X+r<V.cx||X-r>V.cx+V.vw)return;const i=halo(cor,r,a);c.globalAlpha=.8+.12*sin(t*2.3+s)+.08*sin(t*7.1+s*3);c.drawImage(i,round(X)-r,round(Y)-(i.height>>1))}
 // Luzes: [x, y, raio, cor, achatamento]. As das lanternas que balançam chegam por V.luz e acendem aqui.
 T.l=(c,K,o,V)=>{c.globalCompositeOperation='lighter';for(const [x,y,r,cor,a] of o[1]||[])acende(c,V.x0+x,V.yh+y+V.oy,r,cor,x,V.t,V,a)
  for(const [X,Y,r,cor,s] of V.luz)acende(c,X,Y,r,cor,s,V.t,V);V.luz.length=0;c.globalAlpha=1;c.globalCompositeOperation='source-over'}
 // Chamas das caves (submundo.js) em 16 quadros prontos. [x, y do pé, tamanho, cor, raio da luz]
 const BRASA={v:['8b1120','dd2410','ff4a0c','ff7811','ffa10b','ffca24','fff18c','fffddb'],a:['243058','264e8d','2578b7','52bddb','6decf2','80fff9','acfff6','effff7'],c:['0f4a4e','137a74','1fae9c','3fe0d0','7cf5dc','b4ffe8','dcfff4','f6fffc'],m:['3a1458','6a2a8e','9a48c4','c878ea','e6a8ff','f4ccff','fbe6ff','ffffff'],g:['16401e','2a7a2c','4fae3a','84d850','b4f06a','d8ff98','f0ffcc','ffffff']},HALO={v:'#ff9a3a',a:'#4aa8e8',c:'#3fe0d0',m:'#b060f0',g:'#7ce060'}
 const chama=(r,k)=>pronto('f'+r+k,()=>{const e=r<.35?1.75:1,w=round(14*r)+7|1,H=ceil(21*r*e)+2,g=tela(w*16,H),m=w>>1
  for(let q=0;q<16;q++){const f=q*TAU/16;for(let i=0;i<4;i++){const l=r*(6.4-i*1.5),a=round(r*e*(17-3*i+sin(f*2+i)*2.6));if(l<.3)break
   for(let j=0;j<a;j++){const z=j/a,u=round((sin(f*2-z*5)+sin(z*7+f))*z*2.4*r),v=round(l*(1-z)*(.85+.15*sin(z*8+f)));g.fillStyle='#'+BRASA[k][i*2+(z<.75?1:0)];g.fillRect(q*w+m+u-v,H-1-j,2*v+1,1)}}}
  return {c:g.canvas,w,h:H}})
 T.h=(c,K,o,V)=>{for(const [x,y,r,k,l] of o[1]){const F=chama(r,k),X=V.x0+x,Y=V.yh+y+V.oy;if(X+40<V.cx||X-40>V.cx+V.vw)continue
   c.drawImage(F.c,(floor(V.t*11+x)&15)*F.w,0,F.w,F.h,X-(F.w>>1),Y-F.h+1,F.w,F.h);if(l)V.luz.push([X,Y-round(r*8),l,HALO[k],x])
   if(r>.6)for(let i=0;i<3;i++){const s=mod(V.t*.6+x*.178+i/3,1);c.fillStyle='#'+BRASA[k][s<.6?5:3];c.fillRect(round(X+4*r*sin(V.t*3+i*2)),round(Y-r*(12+s*24)),1,s<.5?2:1)}}}
 // Névoa em dois lençóis que se cruzam. [f, y, altura, cor, transparência, px/s, semente, malha, corte, soma?]
 // Malha e corte menores viram manchas de sol ou sombra de nuvem no chão; soma: luz em vez de tinta.
 const lencol=(cor,H,s,m,k)=>pronto('n'+cor+H+s+m,()=>{const g=tela(512,H),a=ruido(512,64,m,m>>2,s),b=ruido(512,64,m>>1,max(2,m>>3),s+3),d=ruido(512,64,max(8,m>>2),max(2,m>>4),s+7);g.fillStyle=cor
  for(let y=0;y<H;y++)for(let x=0;x<512;x++){const i=(floor(y*64/H)&63)<<9|x,v=(.5*a[i]+.32*b[i]+.18*d[i])/255,z=(v-k)*min(1,sin(PI*(y+.5)/H)*1.6),l=m<128?2*min(2,floor(z*17+BAY[(y&3)<<2|x&3]/16)):floor(z*13+BAY[(y&3)<<2|x&3]/16);if(l>0){g.globalAlpha=min(1,l*.25);g.fillRect(x,y,1,1)}}
  return g.canvas})
 T.n=(c,K,o,V)=>{const [,f,y,H,cor,al,v,s,m=128,k=.36,som]=o;if(som)c.globalCompositeOperation='lighter';for(let i=0;i<2;i++){const N=lencol(cor,H,s+i*13,m,k),w=512,z=i?-.55:1;let X=(f===1?V.x0:V.cx-V.rel*f)+V.t*v*z+i*211+(m<128?7*sin(V.t*.6+i*2)+9*rajada(200+i*300,V.t):0);X=V.cx-w+mod(X-V.cx+w,w)
   c.globalAlpha=al*(.84+.16*sin(V.t*.5+i*2+s));for(;X<V.cx+V.vw;X+=w)c.drawImage(N,round(X),V.yh+y+V.oy+(m<128?0:round(2*sin(V.t*.37+i*3+s))))}c.globalAlpha=1;c.globalCompositeOperation='source-over'}
 // Fumaça e vapor: bolas pontilhadas que sobem, abrem e somem. [x, y, altura, abertura, cor, bolas, px/s, raio]
 const bola=(cor,r)=>pronto('b'+cor+r,()=>{const g=tela(r*2,r*2);g.fillStyle=cor;for(let y=0;y<r*2;y++)for(let x=0;x<r*2;x++){const q=hypot(x-r+.5,(y-r+.5)*1.12)/r,n=NT[(y*6&255)<<8|x*6+r*31&255]/255-.5;if(q+n*.5<.62||q+n*.5<1&&BAY[(y&3)<<2|x&3]/16>(q+n*.5-.62)*2.6)g.fillRect(x,y,1,1)}return g.canvas})
 T.v=(c,K,o,V)=>{const [,L,f=1,rep=0]=o;for(const [x,y,H,ab,cor,n,vel,r0=3] of L)cada(V,f,rep,x-H,2*H,X=>{X+=H
   for(let i=0;i<n;i++){const u=mod(V.t*vel/H+i/n,1),r=round(r0+u*ab),d=sin(PI*min(1,u*1.05+.06));if(d<.08)continue
    const e=X+sin(V.t*.8+i*2.4)*u*5+u*u*ab*1.6;c.globalAlpha=round(d*6)/6*.5;c.drawImage(bola(cor,r),round(e)-r,round(V.yh+y+V.oy-u*H)-r)}c.globalAlpha=1})}
 // Almas e fogo-fátuo do Cursed: passeiam em volta do lugar. [peça, quadros, x, y, dx, dy, período, cor da luz, raio]
 T.z=(c,K,o,V)=>{for(const [s,n,x,y,dx,dy,per,cor,r] of o[1]){const [sx,sy,w,hh]=K.D.s[s],a=TAU*V.t/per+x,X=V.x0+x+dx*sin(a)+dx*.3*sin(2.3*a),Y=V.yh+y+dy*sin(a*1.7+x)+2*sin(V.t*1.9+x);if(X+60<V.cx||X-60>V.cx+V.vw)continue
   V.luz.push([X,Y-hh*.45,r,cor,x]);const inv=cos(a)<0,i=floor(V.t*4+x)%n;c.save();c.globalAlpha=.74+.16*sin(V.t*2+x);c.translate(round(X),round(Y)-hh);if(inv)c.scale(-1,1);c.drawImage(K.folha,sx+i*w,sy,w,hh,-(w>>1),0,w,hh);c.restore()}}
 // ---- soltas no ar ----
 // Cada uma mora num pedaço do mundo que se repete: a câmera anda e elas ficam onde estão.
 const FOLHA=[[[-2,0,4,1],[-1,-1,3,1]],[[-1,-1,2,2],[1,0,1,1]],[[0,-2,1,4],[1,-1,1,2]],[[-1,0,2,2],[0,-1,2,1]]]
 const SOLTA={
  // Cai, vai com o vento, pousa e some. Na água faz anel e desce com a corrente.
  folha(c,K,V,i,W,o){const P=8+h(i)*7,k=floor((V.t+h(i+.5)*P)/P),u=(V.t+h(i+.5)*P)-k*P,s=i+k*.37,vy=17+h(s+.1)*9,y1=o[4]+h(s+.7)*(o[5]-o[4]),H=95+h(s+.2)*50,tf=H/vy,q=min(u,tf),X=V.casa(h(s+.3)*W+q*(9+h(s)*9)+rajada(200,V.t)*8+7*sin(q*2+i),W)
   let Y=y1-H+q*vy+2*sin(q*3.1+i),f=floor(q*5+i)&3,al=1,xx=X
   if(u>tf){const r=u-tf;if(r>2.4)return;al=r>1.6?.45:1;f=0;if(o.p?.[i]!==k){(o.p??=[])[i]=k;o.m??=[];o.m[i]=pinga(K,V,X,V.yh+Y,.7)}if(o.m?.[i])xx+=r*9}
   const cr=o[3][i%o[3].length],xq=round(xx),yq=round(V.yh+Y);c.globalAlpha=al;FOLHA[f].forEach(([a,b,l,m],j)=>{c.fillStyle=cr[j];c.fillRect(xq+a,yq+b,l,m)})},
  vagalume(c,K,V,i,W,o){const s=h(i+.7),t=V.t*(.5+s*.6),b=max(0,sin(t*2.2+i*2.1)*.64+.36);if(b<.06)return;const X=round(V.casa(h(i+.3)*W+cos(i+t)*15+5*sin(1.75*t),W)),Y=round(V.yh+o[4]+h(i+.5)*(o[5]-o[4])+9*sin(t*1.42+i)),cr=o[3][i%o[3].length],r=s>.55?15:10
   c.globalCompositeOperation='lighter';c.globalAlpha=b;c.drawImage(halo(cr[0],r),X-r,Y-r);if(b>.4)c.drawImage(halo(cr[0],5),X-5,Y-5);c.globalCompositeOperation='source-over';c.globalAlpha=min(1,b*1.6);c.fillStyle=cr[1];c.fillRect(X,Y,1+(s>.4),1+(s>.75));if(b>.9&&s>.5){c.globalAlpha=.7;c.fillRect(X-2,Y,5,1);c.fillRect(X,Y-2,1,5)}},
  brasa(c,K,V,i,W,o){const P=4+h(i)*4,k=floor(V.t/P+h(i+.5)),u=V.t/P+h(i+.5)-k,s=i+k*.37,X=V.casa(h(s+.3)*W+u*30+6*sin(u*9+i),W),Y=o[5]-u*(o[5]-o[4])*(.5+h(s)*.5);c.globalAlpha=min(1,(1-u)*2.2,u*8);c.fillStyle=o[3][min(2,floor(u*3))];const z=u<.6&&i%3===0?2:1;c.fillRect(round(X),round(V.yh+Y),z,z);if(i%2){c.globalAlpha*=.45;c.fillRect(round(X)-1,round(V.yh+Y)+z,1,2)}},
  // Borboleta: voa em volta das flores, bate asa e às vezes para.
  borboleta(c,K,V,i,W,o){const t=V.t*(.5+h(i)*.3)+i*9,X=round(V.casa(h(i+.3)*W+26*sin(t*.7)+11*sin(t*1.9+i),W)),Y=round(V.yh+o[4]+h(i+.5)*(o[5]-o[4])+7*sin(t*1.3)+3*abs(sin(t*4))),a=sin(t*.31)>.72?0:floor(V.t*9+i)&1,cr=o[3][i%o[3].length];c.fillStyle=cr[0];if(a){c.fillRect(X-1,Y-2,1,3);c.fillRect(X+1,Y-2,1,3)}else{c.fillRect(X-2,Y-1,2,2);c.fillRect(X+1,Y-1,2,2)}c.fillStyle=cr[1];c.fillRect(X,Y-1,1,3)},
  // Poeira e cinza: descem devagar e só aparecem quando pegam a luz.
  poeira(c,K,V,i,W,o){const v=2+h(i)*4,Y=o[4]+mod(h(i+.5)*(o[5]-o[4])+V.t*v*(i%3?1:-.6),o[5]-o[4]),b=.5+.5*sin(V.t*(.5+h(i+.2))+i*2);if(b<.12)return;c.globalAlpha=b*.8;c.fillStyle=o[3][i%o[3].length];c.fillRect(round(V.casa(h(i+.3)*W+V.t*(2+h(i+.9)*4)+5*sin(V.t*.5+i),W)),round(V.yh+Y),1,1)}}
 // [tipo, quantas a cada 640 px, cores, y mais alto, y mais baixo]
 T.s=(c,K,o,V)=>{const W=max(640,V.vw+80),n=round(o[2]*W/640*(leve()?.6:1));V.casa=(x,W)=>V.cx-40+mod(V.x0+x-V.cx+40,W);for(let i=0;i<n;i++)SOLTA[o[1]](c,K,V,i+1,W,o);c.globalAlpha=1}
 // Gotas do teto: [x, y de onde cai, y onde bate]
 T.g=(c,K,o,V)=>{for(const [x,y0,y1] of o[1]){const X=V.x0+x;if(X<V.cx||X>V.cx+V.vw)continue;const P=2.6+h(x)*3.5,k=floor(V.t/P+h(x+.5)),u=(V.t/P+h(x+.5)-k)*P,q=u-.7,d=140*max(0,q)**2
   c.fillStyle=o[2];if(q<0){if(u>.25)c.fillRect(X,V.yh+y0,1,1+(u>.5))}
   else if(y0+d<y1)c.fillRect(X,round(V.yh+y0+d),1,3)
   else{if(o.k?.[x]!==k){(o.k??={})[x]=k;pinga(K,V,X,V.yh+y1,.8);(o.b??={})[x]=V.t}const r=V.t-(o.b?.[x]||0);if(r<.28)for(const s of [-1,0,1])c.fillRect(round(X+s*(2+r*14)),round(V.yh+y1-1-(s?22:34)*r*(1-r/.28)*2.2),1,1)}}}
 // ---- de vez em quando ----
 // [tipo, período em s, y, cores...]. O sorteio sai do número da volta: ninguém guarda nada.
 // Bicho que voa ao longe, em três quadros de asa: m = morcego, a = ave.
 const VOA={m:['X.........X|XX.......XX|XXX.X.X.XXX|.XXXXXXXXX.|...XXXXX...|.....X.....','...........|....X.X....|XXXXXXXXXXX|XXXXXXXXXXX|X..X.X.X..X|...........','....X.X....|...XXXXX...|.XXXXXXXXX.|XXX.XXX.XXX|XX...X...XX|X.........X'],
  a:['X.......X|XX.....XX|.XX...XX.|..XXXXX..|....XX...','.........|XXX...XXX|.XXXXXXX.|....XX...|.........','.........|...XXX...|.XXXXXXX.|XX..XX.XX|X.......X']}
 const bicho=(k,cor)=>pronto('v'+k+cor,()=>{const L=VOA[k].map(q=>q.split('|')),w=L[0][0].length,g=tela(w*3,6);g.fillStyle=cor;L.forEach((q,i)=>q.forEach((l,y)=>[...l].forEach((p,x)=>p==='X'&&g.fillRect(i*w+x,y,1,1))));return g.canvas})
 const EVENTO={
  bando(c,K,V,o,u,k){const f=u/11,B=bicho(o[6]||'m',o[4]),w=B.width/3;if(f>1)return;const s=h(k)<.5?1:-1,n=3+floor(h(k+.2)*4);for(let i=0;i<n;i++){const X=V.cx+(s>0?f*(V.vw+200)-150:V.vw+150-f*(V.vw+200))-s*(i*21+9*sin(i*5)),Y=V.yh+o[3]+h(k+.4)*16+abs(i-1.5)*6+6*sin(u*1.7+i*1.9),q=[0,1,2,1][floor(V.t*(o[5]||9)+i*1.7)&3];c.drawImage(B,q*w,0,w,6,round(X),round(Y),w,6)}},
  peixe(c,K,V,o,u,k){const A=K.A?.[o[5]||0];if(!A||u>1)return;const x=round(V.cx-V.x0-A.x+V.vw*(.15+h(k)*.7)),y=(A.Y[x]||0)+o[3];if(!molha(A,x,y)||!molha(A,x+20,y))return;const X=V.x0+A.x+x+u*22,Y=V.yh+A.y+y-60*u*(1-u),r=u<.3?1:u<.7?0:-1
   if(o.k!==k){o.k=k;o.z=0;anela(A,x,y,.8,V.t)}if(u>.93&&!o.z){o.z=1;anela(A,x+22,y,1.1,V.t)}c.fillStyle=o[4][0];c.fillRect(round(X)-3,round(Y),6,2);c.fillRect(round(X)-5,round(Y)+r-(r>0?0:0),2,2);c.fillRect(round(X)+2,round(Y)-r,2,2);c.fillStyle=o[4][1];c.fillRect(round(X)-2,round(Y)+1,4,1);c.fillStyle=o[4][2];for(let i=0;i<4;i++)if(u<.35)c.fillRect(round(X-u*22+(i-1.5)*u*22),round(V.yh+A.y+y-26*u*(1-u*2.6)-i%2*2),1,1)},
  bolha(c,K,V,o,u,k){const A=K.A?.[o[5]||0];if(!A||u>1.5)return;const x=round(V.cx-V.x0-A.x+V.vw*h(k+.1)),y=(A.Y[x]||0)+4+floor(h(k+.6)*(A.h-14));if(!molha(A,x-6,y)||!molha(A,x+6,y))return;const X=V.x0+A.x+x,Y=V.yh+A.y+y,r=min(5,1+u*4.4)
   if(u<1){for(let j=0;j<=r;j++){const l=round((r*r-j*j)**.5*1.15);c.fillStyle=o[4][j<1?0:j>r-2?2:1];c.fillRect(X-l,Y-j,2*l+1,1)}c.fillStyle=o[4][3];c.fillRect(X-2,Y-round(r)+1,2,1)}
   else{if(o.k!==k){o.k=k;anela(A,x,y,1.2,V.t)}const q=u-1;c.fillStyle=o[4][3];for(let i=0;i<7;i++)c.fillRect(round(X+(i-3)*(2+q*13)),round(Y-(16+i%3*7)*q*(1-q*1.9)*3),1+(i%2),1+(i%2))}},
  estrela(c,K,V,o,u,k){if(u>.8)return;const X=V.cx+V.vw*(.15+.6*h(k)),Y=V.yh+o[3]+h(k+.3)*20;for(let i=0;i<16;i++){c.globalAlpha=(1-i/16)*sin(PI*u/.8);c.fillStyle=o[4];c.fillRect(round(X+u*150-i*2),round(Y+u*48-i*.64),2,1)}c.globalAlpha=1},
  // Dois olhos no escuro: abrem, piscam e somem. [.., .., cor, x, y, duração]
  olhos(c,K,V,o,u){const [,,,cor,x,y,d]=o;if(u>d)return;const a=min(1,u*4,(d-u)*4),p=abs(u-d*.45)<.09||abs(u-d*.6)<.07?0:1;if(!p)return;c.fillStyle=cor;c.globalAlpha=a;for(const s of [-1,1]){c.fillRect(V.x0+x+s*4-1,V.yh+y,2,2);c.fillRect(V.x0+x+s*4-(s>0?0:1),V.yh+y-1,1,1)}c.globalAlpha=1},
  // Rocha que se solta e cai na lava, com respingo.
  pedra(c,K,V,o,u,k){const X=round(V.x0+o[5]+h(k)*o[6]),y=o[3]+180*u*u;if(y<o[7]){c.fillStyle=o[4][0];c.fillRect(X-2,V.yh+round(y),5,4);c.fillStyle=o[4][1];c.fillRect(X-1,V.yh+round(y),3,1);o.z=0}else{if(!o.z){o.z=V.t;pinga(K,V,X,V.yh+o[7]+2,1.4)}const q=V.t-o.z;if(q<.7)for(let i=0;i<9;i++){c.fillStyle=o[4][2+i%2];c.fillRect(round(X+(i-4)*(1+q*14)),round(V.yh+o[7]-(30+i%4*9)*q*(1-q*1.5)*2),2,2)}}}}
 T.e=(c,K,o,V)=>{const P=o[2],k=floor(V.t/P),a=h(k*1.7+P)*P*.35;const u=V.t-k*P-a;if(u>=0)EVENTO[o[1]](c,K,V,o,u,k)}
 return {T,mod,tela,ladrilha,get gasto(){return gasto},zera(){gasto=0}}
})();
