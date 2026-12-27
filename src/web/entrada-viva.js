// A Ruptura. O cenário tem sua própria cadência. Cada herói usa a folha de
// repouso do jogo, com o mesmo pivô para todos os quadros de sua sequência.
;(()=>{
'use strict'
const LACO=12,W=1670,H=940,TAU=Math.PI*2
const fundo='arte/entrada/viva-ruptura.webp'
// nome, posição do pivô no chão, ampliação inteira, ciclos por laço, fase, raio da sombra
const grupo=[
 ['mage',194,704,5,12,0,77],['dwarf',458,715,5,7,3,98],
 ['glad',1215,708,7,5,11,103],['clerig',1488,699,6,3,4,78]
]
const alea=i=>{const f=Math.sin(i*317.41+90)*372.78;return f-Math.floor(f)}
const fr=x=>x-Math.floor(x),sat=x=>Math.max(0,Math.min(1,x))
const arred=Math.round
async function monta(tela,op={}){
 const mapa=new Image()
 mapa.src=fundo
 const pronto=mapa.decode()
 const g=tela.getContext('2d',{alpha:false})
 if(!g)throw Error('Canvas 2D indisponível')
 // O cliente carrega as classes em paralelo com a entrada.
 const folhas=grupo.map(async ([id,x,y,z,voltas,fase,r])=>{
   const a=RAW[id],an=a?.anims?.idle
   let im=imgs[id]?.idle
   if(!im?.naturalWidth&&an?.src){
     im=new Image();im.src=an.src;await im.decode()
   }
   if(!an||an.h<2||!im?.naturalWidth||im.naturalWidth!==an.n*a.w)throw Error('Folha pendente: '+id)
   return {id,x,y,z,voltas,fase,r,im,w:a.w,h:an.h,n:an.n,ax:a.ax??a.w/2,pe:a.foot}
 })
 const [herois]=await Promise.all([Promise.all(folhas),pronto])
 let q,t
 const onda=(v,k=0)=>Math.sin(q*v+k)
 function bloco(x,y,w,h,cor,a=1){
   if(a<=0)return
   g.globalAlpha=sat(a);g.fillStyle=cor;g.fillRect(arred(x),arred(y),w,h)
 }
 function luz(x,y,r,cor,a){
   if(a<=0)return
   const l=g.createRadialGradient(x,y,0,x,y,r)
   l.addColorStop(0,cor);l.addColorStop(.44,cor+'70');l.addColorStop(1,cor+'00')
   g.globalCompositeOperation='lighter';bloco(x-r,y-r,2*r,2*r,l,a);g.globalCompositeOperation='source-over'
 }
 function estrela(x,y,r,cor,a){
   if(a<.08)return
   const k=arred(a*r)
   bloco(x-k,y-1,2*k+1,3,cor,a);bloco(x-1,y-k,3,k*2+1,cor,a)
   bloco(x-2,y-2,5,5,'#fffdeb',a)
 }
 function heroi(h){
   const {x,y,z,r,im,w,ax,pe}=h
   const f=(Math.floor(t*h.voltas*h.n)+h.fase)%h.n
   // O livro, a barba, a capa e a espada já estão desenhados em cada pose.
   // Os quatro originais olham para fora da fenda.
   for(let j=0;j<5;j++){
     const l=arred(r*Math.sqrt(1-j*j/25))
     bloco(x-l,y+j*3-6,l*2,3,'#08091e',.56-j*.046)
     if(j)bloco(x-l,y-j*3-6,l*2,3,'#08091e',.56-j*.046)
   }
   g.save();g.globalAlpha=1;g.translate(x,y);g.scale(-1,1)
   g.drawImage(im,f*w,0,w,h.h,-ax*z,-pe*z,w*z,h.h*z)
   g.restore()
   return f
 }
 function agua(x,y,w,h,n,vel,quente){
   for(let i=0;i<n;i++){
     const p=fr(alea(i+63)+t*(vel+i%4)),x1=x+Math.floor(alea(i)*w/3)*3
     bloco(x1,y+Math.floor(p*h/3)*3,i%3?3:5,4+i%13,quente?'#fff391':'#a2faff',Math.sin(p*Math.PI)*.8)
   }
 }
 function chama(x,y,tam,k){
   luz(x,y-tam*.45,tam*1.8,'#ff680a',.33+.12*onda(17,k))
   for(let i=0;i<32;i++){
     const p=fr(alea(i+k)+t*(13+i%7)),s=2+arred(tam*.22*(1-p))
     const dx=(alea(i+147)-.5)*tam*(1-.65*p)+tam*.13*onda(6,p*6)
     bloco(x+dx-s/2,y-tam*p-s/2,s,s,p<.36?'#fff99d':p<.68?'#ffb20d':'#ff7010',1-p*p)
   }
   for(let i=0;i<9;i++){
     const p=fr(alea(i+k)+t*(5+i%3))
     bloco(x+(alea(i+39)-.5)*tam+16*onda(3,i),y-p*tam*2,3,4,'#ffd445',Math.sin(p*Math.PI))
   }
 }
 function ambiente(){
   for(let i=0;i<54;i++){
     const x=450+alea(i+37)*707,y=alea(i)*243,s=Math.pow(.5+.5*onda(i%5+2,i),6)
     if(i%6)bloco(x,y,2,2,'#ddf9ff',s)
     else estrela(x,y,6,'#78dfff',s)
   }
   luz(430,79,99,'#357eff',.24+.08*onda(2))
   for(let j=0;j<2;j++){
     let p=fr(t+.77-.5*j)*13
     for(let i=0;i<23;i++){
       const a=p-i*.017
       if(a>0&&a<1)bloco(1064-233*j-195*a,17+68*a,4,2,'#ddfbff',(1-i/23)*Math.sin(Math.PI*a))
     }
   }
   agua(413,283,34,92,30,16,false);agua(431,393,39,198,46,10,false)
   agua(1443,398,29,78,21,5,true);agua(1625,372,10,54,9,6,true)
   agua(1404,506,13,45,11,5,true)
   for(const a of [[305,225,16,8],[466,247,15,5],[101,384,19,6],[91,764,57,9]])chama(...a)
   luz(792,867,205,'#009cff',.38+.18*onda(3)+.05*onda(7))
   for(let j=0;j<55;j++){
     const p=fr(t*(2+j%4)+alea(j+13)),x=658+alea(j+11)*319+12*onda(3,j),y=940-p*(115+alea(j+51)*192)
     if(j%7)bloco(x,y,3,3+j%4,'#9affff',Math.sin(Math.PI*p))
     else estrela(x,y,8,'#47eaff',Math.sin(Math.PI*p))
   }
 }
 // Correntes de fogo em blocos de 4 px. A frente da rajada chega depois do clarão.
 function dragao(){
   const seg=t*LACO
   const carga=sat((seg-2.8)/1.3)*sat((7.1-seg)/1.2)
   luz(1247,208,42,'#ff4105',.4+.6*carga+.2*onda(5))
   luz(1236,284,108,'#ff4c03',.24+.54*carga+.08*onda(16))
   for(let i=0;i<24;i++){
     const p=fr(t*(5+i%3)+alea(i))
     bloco(1236-99*p,281+alea(i+12)*26+25*p-73*p*p,3,3,'#ffb026',(1-p)*(.4+carga))
   }
   if(seg<3.85||seg>7.3)return 0
   for(let i=0;i<10;i++){
     const a=seg-i*.068,b=sat((a-3.85)*2.5)*sat((6.5-a)*1.7)
     luz(1234-i*22,286+i*12,52+i*4,'#fa4a01',b*.26)
   }
   const cores=['#ce3406','#fb5305','#ff8710','#ffaf0f','#ffe33c','#fff695','#ffffde']
   for(let i=0;i<57;i++){
     const s=i/56,a=seg-s*.62,f=sat((a-3.85)*2.5)*sat((6.5-a)*1.7)
     if(!f)continue
     const meio=arred(71+30*s-4*s*s+(1+2.7*s)*onda(38,-s*15))
     for(let j=-15;j<=15;j++){
       const v=1-Math.abs(j)/((4+7*s)*(1-s**3)+.3)+(.22+s*.19)*onda(43,-i*.54+j*.53)+.13*onda(59,j+i*.22)-.56*s-.79*(1-f)
       if(v>-.21)bloco(1236-i*4,(meio+j)*4,4,4,cores[Math.min(6,Math.floor((v+.21)*5.7))],f*sat((v+.21)*6))
     }
   }
   for(let i=0;i<69;i++){
     const p=fr(alea(i+10)+t*(16+i%6)),a=seg-p*.78
     const e=sat((a-3.85)*3)*sat((6.45-a)*1.7)
     bloco(1220-218*p,296+107*p+(alea(i+6)-.5)*p*123-30*p*p,3+i%5,3,'#ffd155',e*(1-p*p))
   }
   return sat((seg-4.1)*2)*sat((6.55-seg)*2)
 }
 function magia(x,y,ouro){
   const cor=ouro?'#ffb726':'#47beff',centro=ouro?'#fff48f':'#bdffff'
   const fase=ouro?4:0
   luz(x,y,72,cor,.45+.14*onda(6,fase))
   luz(x,y,24,centro,.52+.16*onda(6,fase))
   estrela(x,y,12,centro,.68+.29*onda(6,fase))
   for(let i=0;i<22;i++){
     const p=fr(t*(5+i%4)+alea(i+fase)),a=Math.sin(p*Math.PI)
     const xx=x+arred((12+p*23)*onda(4+i%3,i+fase+6*p)/3)*3,yy=y-3*arred(31*p)
     if(i%6===0)estrela(xx,yy,6,centro,a)
     else bloco(xx,yy,3,4,cor,a)
   }
 }
 function desenha(seg){
   t=fr(seg/LACO);q=t*TAU
   const w=tela.width,h=tela.height
   g.setTransform(w/W,0,0,h/H,0,0);g.globalAlpha=1;g.imageSmoothingEnabled=true
   g.drawImage(mapa,0,0,W,H)
   g.imageSmoothingEnabled=false
   ambiente()
   const fogo=dragao()
   const [m,,,c]=herois.map(heroi)
   magia(275,555+[0,0,1,2,2,1][m]*5,false)
   const altura=c>=8&&c<18?6:0
   magia(1410,555+altura,true)
   luz(1208,485,168,'#ff7509',fogo*.25)
   luz(1479,456+altura,55,'#ffd449',.32+.13*onda(4))
 }
 desenha.css=()=>{};desenha.vira=async r=>{op.retrato=r};desenha.solta=()=>{}
 return desenha
}
// Ciclo de vida do login. Sem vídeo baixado e sem relógio rodando durante a partida.
function liga(){
 const janela=document.getElementById('gate-access'),capa=document.getElementById('rp-cover')
 if(!janela||!capa)return
 const pausa=matchMedia('(prefers-reduced-motion: reduce)')
 let tela,cena,quadro=0,inicio=0,ultimo=-1,espera=0,tentativas=0
 const ativa=()=>janela.open&&!capa.hidden&&!document.hidden&&!pausa.matches&&!navigator.connection?.saveData
 function tamanho(){
   const w=Math.min(W,Math.max(2,arred(tela.getBoundingClientRect().width*Math.min(2,devicePixelRatio||1))))
   tela.width=w;tela.height=arred(w*H/W)
   ultimo=-1
 }
 function roda(agora){
   quadro=0
   if(!ativa()||!cena)return
   const passo=Math.floor((agora-inicio)*24/1000)
   if(passo!==ultimo){cena(passo/24);ultimo=passo}
   quadro=requestAnimationFrame(roda)
 }
 function solta(){
   clearTimeout(espera);cancelAnimationFrame(quadro);quadro=0
   tela?.remove();tela=null;cena=null
 }
 async function confere(){
   if(!ativa()){solta();return}
   if(tela)return
   const nova=document.createElement('canvas')
   nova.className='gate-viva';nova.setAttribute('aria-hidden','true')
   janela.prepend(nova);tela=nova
   try{
     const desenha=await monta(nova)
     if(tela!==nova)return
     if(!ativa()){solta();return}
     cena=desenha;tentativas=0;tamanho();inicio=performance.now()
     roda(inicio);nova.classList.add('pronta')
   }catch(e){
     if(tela!==nova)return
     solta()
     if(ativa()&&++tentativas<=12)espera=setTimeout(confere,500)
     else console.info('Entrada estática',e.message)
   }
 }
 const olho=new MutationObserver(confere)
 olho.observe(janela,{attributes:true,attributeFilter:['open']})
 olho.observe(capa,{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('visibilitychange',confere)
 pausa.addEventListener('change',confere)
 addEventListener('resize',()=>{if(cena)tamanho()})
 // Inicia com os módulos já avaliados, sem esperar o download do bestiário.
 if(document.readyState==='complete')confere()
 else document.addEventListener('DOMContentLoaded',confere,{once:true})
}
window.EntradaViva={monta,LACO}
liga()
})()
