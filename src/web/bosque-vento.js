// Bosque ao vento (Bosque v2): chão, árvores, arbustos e flores novos do Bosque mágico.
// Baseado no estudo "Bosque ao vento" (bosque.js): as plantas balançam com o vento, o lago ondula e folhas caem.
// O andar continua com 64 × 48 casas; a arte é de 16 px desenhada em dobro (32 px por casa).
// Dados: bosque-vento-dados.json (gerado por bosque-v2/jogo/gerar.py): tiles do chão, plantas e casas bloqueadas.
// Vento(D, ARTE, nome) cria uma instância: o Bosque (BV) e a cidade nova (CV, em cidade-nova.js) usam o mesmo motor.
//  D.tiles (opcional): tiles do chão em ARTE.terreno (16 × 16 por tile); sem D.tiles, ARTE.terreno já é o chão inteiro (1024 × 768).
//  D.plantas: [folha (0 árvores, 1 extras, 2 detalhes), quadro, x, base, escala, espelhado] em pixels do andar.
function Vento(D,ARTE,nome){
 const TAU=Math.PI*2,{sin,cos,max,min,round,floor,abs}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v))
 const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return g}
 const MW=64,MH=48,AW=1024,AH=768 // casas do andar; pixels da arte (1×)
 let seed=398277
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[floor(rnd()*a.length)]
 const api={ok:false,solidos:D.solidos}
 // Perfis do estudo, em pixels da arte 1×: fim da parte rígida, linha fixa, desvio máximo, resposta da mola.
 const perfis=[[[63,74,2,6.4],[62,72,2.25,7.1]],[[57,66,1.75,6],[59,68,2.25,7.7]],
  [[21,29,1.25,8.3],null,null,null,[27,30,.75,9.4],[25,29,1.25,9],[25,29,1,9.8],[21,29,1.25,8.8]]]
 const aguaCores=[0x101542,0x062258,0x003862,0x005672,0x067782,0x039974,0x16b897]
 const verdes=[0x152d37,0x184641,0x146044,0x1f7a39,0x389137,0x57a727,0x7ac131,0x9ad927,0xc0e728,0xe4f52d,0xfff775]
 const rgb=(a,i)=>(a[i]<<16)|(a[i+1]<<8)|a[i+2]
 let chao=null,chao1=null,folhas=[],aneis=[],brilhos=[],t=0,vento=.56,ultimo=null,acum=.8,proxBrilho=0,proxOnda=1
 const plantas=D.plantas.map(([s,f,x,y,e,flip])=>({s,f,x,y,e,flip:!!flip,phase:0,desvio:0,vel:0,pose:0}))
 const cache=new Map()
 function poses(h,perfil,k){ // k: pixels do jogo por pixel da arte
  const [topo,base,limite]=perfil,n=round(limite*k),lista=[]
  for(let q=-n;q<=n;q++){const partes=[]
   for(let y=0;y<h;y++){const u=clamp((base*k-y)/((base-topo)*k)),dx=Math.sign(q)*round(abs(q)*u*u*(3-2*u))||0,a=partes[partes.length-1]
    if(a&&a.dx===dx)a.h++;else partes.push({y,h:1,dx})}
   lista.push(partes)}
  return {lista,zero:n,limite,frequencia:perfil[3],k}
 }
 function sprite(p){
  const key=p.s+'.'+p.f+'.'+p.e+'.'+p.flip
  if(cache.has(key))return cache.get(key)
  const im=api.img[p.s],w=p.s<2?80:32,h=p.s<2?96:32,cols=p.s<2?2:4,k=2*p.e
  const g=tela(round(w*k),round(h*k))
  if(p.flip){g.translate(g.canvas.width,0);g.scale(-1,1)}
  g.drawImage(im,(p.f%cols)*w,floor(p.f/cols)*h,w,h,0,0,g.canvas.width,g.canvas.height)
  const perfil=perfis[p.s][p.f],v={c:g.canvas,w:g.canvas.width,h:g.canvas.height,art:perfil?poses(g.canvas.height,perfil,k):null}
  cache.set(key,v);return v
 }
 async function abrir(){
  const carregar=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
  const [ter,a,b,d]=await Promise.all(['terreno','arvores','extras','detalhes'].map(n=>carregar(ARTE[n])))
  api.img=[a,b,d]
  chao1=tela(AW,AH)
  if(D.tiles)D.tiles.forEach((n,i)=>chao1.drawImage(ter,(n%16)*16,floor(n/16)*16,16,16,(i%MW)*16,floor(i/MW)*16,16,16))
  else chao1.drawImage(ter,0,0)
  chao=tela(AW*2,AH*2);chao.drawImage(chao1.canvas,0,0,AW*2,AH*2)
  for(const p of plantas){p.phase=range(0,TAU);p.sp=sprite(p)}
  agua();fontes()
  for(let i=0;i<150;i++)passo(1/30)
  api.ok=true
 }
 // ---- água (em pixels da arte; desenhada em dobro) ----
 let idx,pix=[],sup=[],x0=AW,y0=AH,x1=0,y1=0,ondas,img,buf
 function agua(){
  const px=chao1.getImageData(0,0,AW,AH).data
  idx=new Int8Array(AW*AH).fill(-1);const lista=[]
  for(let i=0;i<AW*AH;i++){const k=aguaCores.indexOf(rgb(px,4*i));if(k<0)continue
   const x=i%AW,y=floor(i/AW);idx[i]=k;lista.push(i);x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)}
  if(!lista.length)return
  const ww=x1-x0+1,wh=y1-y0+1;ondas=tela(ww,wh);img=ondas.createImageData(ww,wh);buf=img.data
  sup=lista.filter(i=>molhado(i%AW-5,floor(i/AW))&&molhado(i%AW+5,floor(i/AW))&&molhado(i%AW,floor(i/AW)-4)&&molhado(i%AW,floor(i/AW)+4))
  pix=lista.map(i=>{const x=i%AW,y=floor(i/AW)
   return {x,y,i,d:4*((y-y0)*ww+x-x0),n:idx[i],phi:x*.145+y*.53+sin(x*.09+y*.021)*1.8,psi:y*.32-x*.126,raso:!molhado(x-2,y)||!molhado(x+2,y)||!molhado(x,y-2)||!molhado(x,y+2)}})
 }
 const molhado=(x,y)=>x>=0&&x<AW&&y>=0&&y<AH&&idx[y*AW+x]>=0
 const paleta=[0x101542,0x062258,0x003862,0x005672,0x067782,0x039974,0x16b897,0x46d3b5,0x8ae5ca]
 const em=(i,v)=>idx[i]>=0?idx[i]:v
 const pulso=(a,d)=>a>0&&a<d?sin(Math.PI*a/d)**2:0
 const rajada=x=>{const q=t-x/238;return .83*pulso((q+89.6)%9,3.1)+.39*pulso((q+85.6)%9,2.45)}
 function onda(x,y,s=1){x=round(x);y=round(y);if(aneis.length>=24)aneis.shift();if(molhado(x,y))aneis.push({x,y,a:0,life:1.32*s,s})}
 function pintarAgua(){
  const q=t*.92,forca=.67+.35*vento+.34*rajada(62)*vento
  for(const p of pix){const {i,n,d}=p,a=sin(p.phi-q*2.37),b=cos(p.psi+q*1.72),u=(.72*a+.26*b)*forca,v=(.42*b+.15*a)*forca
   const m=i+(u>0?1:-1),k=i+(v>0?AW:-AW),l=m+k-i,fx=min(.97,abs(u)),fy=min(.92,abs(v))
   const val=(n+(em(m,n)-n)*fx)*(1-fy)+(em(k,n)*(1-fx)+em(l,n)*fx)*fy,crista=.66*a+.45*b+.28*sin(p.x*.275+p.y*.85-q*2.96)
   const c=paleta[clamp(round((.3*n+.7*val)+crista*forca+(crista>1&&n>=3?1:0)-(p.raso?.38:0)),0,8)];buf[d]=c>>16;buf[d+1]=(c>>8)&255;buf[d+2]=c&255;buf[d+3]=255}
  const ww=x1-x0+1
  const gota=(x,y,c)=>{x=round(x);y=round(y);if(!molhado(x,y))return;const d=4*((y-y0)*ww+x-x0);buf[d]=c>>16;buf[d+1]=(c>>8)&255;buf[d+2]=c&255}
  for(const g of brilhos){const v=sin(g.a/g.life*Math.PI),x=round(g.x+g.speed*g.a),y=g.y,r=round(v*g.w),c=v>.9?0xb7fbdf:v>.68?0x5fe1d3:v>.44?0x24baba:0x08878e
   for(let n=-r;n<=r;n++)gota(x+n,y,abs(n)===r?0x14b4ac:c)
   if(g.star&&v>.85){gota(x,y,0xf4fff6);gota(x,y-1,0xa0ffef);gota(x,y+1,0xa0ffef)}}
  for(const r of aneis)for(let j=0;j<2;j++){const n=(r.a-.24*j)/r.life;if(n<0||n>=1)continue
   const rad=(1-(1-n)**1.6)*16*r.s+1,c=n<.26?0xb7fff4:n<.53?0x58dfce:n<.72?0x23b9ba:n<.87?0x0c8b9a:0x046784,cont=round(rad*6.5)
   for(let z=0;z<cont;z++){const arc=z/cont*TAU;if(cos(arc*3+r.x+j)+sin(arc*5+r.y)*.56<-.98+1.45*n)continue;gota(r.x+cos(arc)*rad+n*2,r.y+sin(arc)*rad*.39,c)}}
  ondas.putImageData(img,0,0)
 }
 // ---- folhas ----
 let origens=[]
 function fontes(){
  for(const p of plantas)if(p.s<2){const c=p.sp.c.getContext('2d').getImageData(0,0,p.sp.w,p.sp.h).data
   for(let y=2;y<p.sp.h*.73;y+=2)for(let x=2;x<p.sp.w-2;x+=2){const i=(x+y*p.sp.w)*4;if(c[i+3]&&verdes.indexOf(rgb(c,i))>=4&&rnd()<.09)origens.push([(p.x+x)/2,(p.y-p.sp.h+y)/2])}}
 }
 const tons=[['#66411f','#c18321','#f5c733','#fff698'],['#583317','#b36126','#eb9734','#ffe278'],['#31471c','#72901a','#bbdc31','#edfa74'],['#492f14','#d69219','#ffdf44','#fff8aa'],['#442621','#aa4621','#ff8f2b','#ffdc60']]
 function nova(z){if(folhas.length>=110||!origens.length)return;let [x,y]=pick(origens);const alt=range(48,121)
  folhas.push({x,y:y+alt,z:alt,mass:range(.77,1.23),a:0,vx:range(10,28)*vento+z*4,vy:range(-2,8),vz:range(-5,2),size:range(.87,1.26),rot:range(0,TAU),w:range(2.45,4.8),ph:range(0,TAU),pousou:0,cor:pick(tons),naAgua:false,life:range(7.8,11)})}
 function moverFolha(l,dt){l.a+=dt;const p=l.ph+l.a*l.w,f=vento*(1+rajada(l.x)*1.87)
  if(l.z>0){const giro=sin(p*.63)*13+sin(p*1.19)*6
   l.vx+=(f*(36+8*sin(l.ph)+giro)+14*sin(p*.76)-l.vx)*dt*2.15;l.vy+=((7*cos(p*.65)+sin(p*.28)*6+1-3*f)-l.vy)*dt*2.6
   l.vz+=(-16*l.mass+cos(p)*13+f*(6.2+10*sin(p*.49))-l.vz)*dt*3.75;l.z+=l.vz*dt;l.rot+=dt*(.83*l.w*cos(p*.83)+.75+.54*f)
   if(l.z<=0){l.z=0;l.naAgua=molhado(round(l.x),round(l.y));if(l.naAgua)onda(l.x,l.y,.74)}}
  else{l.pousou+=dt;l.vx=l.naAgua?2:l.vx*Math.exp(-12*dt);l.vy=l.naAgua?.4:0}
  l.x+=l.vx*dt;l.y+=l.vy*dt
  return l.a<l.life&&l.x<AW+7&&l.x>-26&&l.y-l.z<AH+6&&l.pousou<(l.naAgua?1.3:1.04)}
 // ---- tempo ----
 function passo(dt){t+=dt
  for(const o of plantas){const a=o.sp.art;if(!a)continue
   const centro=(o.x+o.sp.w/2)/2,f=TAU*(t-centro/238)/9,brisa=.92*sin(3*f+o.phase)+.31*sin(5*f+1.7*o.phase)+.18*sin(2*f+.7*o.phase)
   const alvo=a.limite*Math.tanh(vento*.66*(brisa+.15+2.25*rajada(centro))),w=a.frequencia,atrito=Math.exp(-w*dt),erro=o.desvio-alvo,imp=o.vel+w*erro
   o.desvio=alvo+(erro+imp*dt)*atrito;o.vel=(o.vel-w*imp*dt)*atrito
   const delta=o.desvio*a.k-o.pose;if(abs(delta)>.58)o.pose=clamp(o.pose+Math.sign(delta),-a.zero,a.zero)}
  const z=rajada(500);acum+=dt*vento*(3*(3.38+6.6*z));while(acum>=1){nova(z);acum--}
  for(let i=folhas.length-1;i>=0;i--)if(!moverFolha(folhas[i],dt))folhas.splice(i,1)
  for(const arr of [brilhos,aneis])for(let i=arr.length-1;i>=0;i--){arr[i].a+=dt;if(arr[i].a>arr[i].life)arr.splice(i,1)}
  if(sup.length&&t>=proxBrilho){const p=pick(sup);brilhos.push({x:p%AW,y:floor(p/AW),a:0,speed:range(.8,3.9),life:range(.54,1.42),w:range(1,3.5),star:rnd()<.27});proxBrilho=t+range(.07,.16)}
  if(sup.length&&t>=proxOnda){const p=pick(sup);onda(p%AW,floor(p/AW),range(.67,1.1));proxOnda=t+range(1.6,3.2)}
 }
 api.passo=agora=>{if(ultimo===null||agora<ultimo)ultimo=agora;let dt=min(.25,agora-ultimo);ultimo=agora
  while(dt>=1/30){passo(1/30);dt-=1/30}ultimo-=dt}
 // ---- desenho, chamado por render() do editor ----
 api.tile=(g,x,y)=>g.drawImage(chao.canvas,x*32,y*32,32,32,x*32,y*32,32,32)
 api.agua=(g,ox,oy,w,h)=>{if(!pix.length)return;if(x0*2-ox>w||y0*2-oy>h||x1*2-ox<0||y1*2-oy<0)return;pintarAgua();g.drawImage(ondas.canvas,x0*2-ox,y0*2-oy,ondas.canvas.width*2,ondas.canvas.height*2)}
 api.plantas=(lista,ox,oy,w,h)=>{for(const p of plantas){const ax=p.x-ox,ay=p.y-oy;if(ax>w+8||ax+p.sp.w<-8||ay<-8||ay-p.sp.h>h+8)continue;lista.push({bv:p,vt:api,ax,ay,z:ay-6})}}
 api.planta=(g,p,ax,ay,px,py,livre)=>{
  const s=p.sp,a=s.art,top=ay-s.h
  let fade=livre&&p.s<2&&py<ay-8&&py>top+12&&px>ax+s.w*.2&&px<ax+s.w*.8
  const alfa=g.globalAlpha
  if(fade)g.globalAlpha=alfa*.42
  if(!a||!p.pose)g.drawImage(s.c,ax,top)
  else for(const q of a.lista[p.pose+a.zero])g.drawImage(s.c,0,q.y,s.w,q.h,ax+q.dx,top+q.y,s.w,q.h)
  g.globalAlpha=alfa
 }
 // Copas por cima de quem está atrás da árvore (o jogo desenha os personagens depois do cenário).
 // atores: [{x,y,vivo}] em pixels do andar. Corpo morto fica todo coberto; vivo atrás da copa fica à mostra pela metade.
 // Árvores e plantas da frente que encostam numa copa escolhida voltam a ser desenhadas por cima dela, na ordem da base.
 let tinta=null
 const caixa=p=>p.s<2?[p.x+8,p.y-p.sp.h+10,p.x+p.sp.w-8,p.y]:[p.x,p.y-p.sp.h,p.x+p.sp.w,p.y]
 const cruza=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]
 function comTinta(g,p,x,y,px,py,cor){
  const s=p.sp;tinta??=tela(1,1)
  if(tinta.canvas.width<s.w+8||tinta.canvas.height<s.h){tinta.canvas.width=s.w+8;tinta.canvas.height=s.h;tinta.imageSmoothingEnabled=false}
  tinta.clearRect(0,0,tinta.canvas.width,tinta.canvas.height);api.planta(tinta,p,4,s.h,px,py,false)
  if(cor){tinta.globalCompositeOperation='source-atop';tinta.fillStyle=cor;tinta.fillRect(0,0,s.w+8,s.h);tinta.globalCompositeOperation='source-over'}
  g.drawImage(tinta.canvas,0,0,s.w+8,s.h,x-4,y-s.h,s.w+8,s.h)
 }
 api.copas=(ox,oy,w,h,atores,px,py,cor)=>{
  const vistas=plantas.filter(p=>!(p.x>ox+w||p.x+p.sp.w<ox||p.y<oy||p.y-p.sp.h>oy+h))
  const sel=new Map()
  for(const p of vistas){if(p.s>=2)continue;const top=p.y-p.sp.h;let atras=false,vivo=false
   for(const a of atores)if(a.y<p.y-6&&a.y>top+14&&a.x>p.x+p.sp.w*.1&&a.x<p.x+p.sp.w*.9){atras=true;if(a.vivo)vivo=true}
   if(atras)sel.set(p,vivo?.5:1)}
  for(let mudou=sel.size>0;mudou;){mudou=false
   for(const q of vistas)if(!sel.has(q))for(const p of sel.keys())if(q.y>p.y&&cruza(caixa(q),caixa(p))){sel.set(q,1);mudou=true;break}}
  return [...sel].sort((a,b)=>a[0].y-b[0].y).map(([p,alfa])=>({y:p.y,desenhar:(g,dx,dy)=>{const a=g.globalAlpha;g.globalAlpha=a*alfa;comTinta(g,p,p.x+dx,p.y+dy,px,py,cor);g.globalAlpha=a}}))}
 api.folhas=(g,ox,oy,w,h)=>{
  for(const l of folhas){const x=round(l.x)*2-ox,y=round(l.y-l.z)*2-oy;if(x<-30||y<-30||x>w+30||y>h+30)continue
   const p=l.ph+l.a*l.w,roll=l.z?cos(p*1.33):.77,sc=l.size,ax=cos(l.rot),ay=sin(l.rot)
   const fade=min(1,l.a*3.3,(l.life-l.a)*1.28,1-l.pousou/(l.naAgua?1.3:1.04));if(fade<=0)continue
   if(l.z>0&&l.z<47){g.globalAlpha=fade*.27*(1-l.z/47);g.fillStyle='#101333';g.fillRect(x-2+round(l.z*.16)*2,round(l.y)*2-oy,8,2)}
   g.globalAlpha=round(clamp(fade)*8)/8
   const len=3.86*sc,larg=(.64+1.62*abs(roll))*sc,tilt=l.z?.62*sin(p*.9):.35
   for(let v=-6;v<=6;v++)for(let u=-6;u<=6;u++){const a=(ax*u+ay*v)/len,b=ay*u-ax*v+tilt*(a*a-.28),borda=larg*(1-Math.pow(abs(a),1.55)),cabo=a<-.66&&a>-1.38&&abs(b+.24)<.59
    if(!cabo&&abs(b)>borda)continue;let n=abs(b)>borda-.54?0:b>.1?2:1;if(abs(b)<.54&&a>-.78)n=roll>-.15?3:2;if(cabo)n=0
    g.fillStyle=l.cor[n];g.fillRect(x+u*2,y+v*2,2,2)}
   g.globalAlpha=1}
 }
 api.pronto=abrir().catch(e=>console.error(nome,e))
 return api
}
const BV=Vento(/* @json bosque-vento-dados.json */null,BV_ARTE,'Bosque ao vento')
