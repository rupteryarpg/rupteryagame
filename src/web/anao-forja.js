// Anão Guerreiro. Mesmas regras, alcance e tempos de arts.js.
// Texturas otimizadas de PVFX Foundry 1.0 (CC0) e do próprio anão.
// @include anao-folhas.js
;(()=>{
// largura, altura, pivô X e Y, quadros. Oito colunas.
const ForjaAtlas={"ground-slam":[128,64,64,44,19],"rock-shatter":[64,56,30,44,18],"lava-burst":[64,72,32,62,23],"forge-sparks":[68,56,34,42,14],"landing-dust":[88,46,44,40,12],"clash-sparks":[64,64,32,32,10],"earth-spike":[128,64,62,54,22],"fissure":[112,40,8,27,21]};
// Coordenadas do mundo em px. Tempo desde o início do gesto em segundos.
// Desenho apenas. O servidor e arts.js continuam donos dos acertos.
function criarForja(A){
 const atlas=ForjaAtlas, PI=Math.PI, rnd=Math.round,cl=x=>Math.max(0,Math.min(1,x))
 function fx(c,k,x,y,t,fps=32,s=1,start=0){
  let [w,h,px,py,total]=atlas[k],n=Math.floor(t*fps)+start
  if(t<0||n>=total)return
  c.drawImage(A[k],n%8*w,Math.floor(n/8)*h,w,h,rnd(x-s*px),rnd(y-s*py),rnd(w*s),rnd(h*s))
 }
 function pixel(c,x,y,color,w=1,h=1){c.fillStyle=color;c.fillRect(rnd(x),rnd(y),w,h)}
 function rock(c,x,y,a,s=1){
  c.save();c.translate(rnd(x),rnd(y));c.rotate(a);c.scale(s,s)
  c.drawImage(A.bloco,-12,-11);c.restore()
 }
 function blend(t,nodes){
  let i=1;while(i<nodes.length-1&&t>nodes[i][0])i++
  let a=nodes[i-1],b=nodes[i],z=cl((t-a[0])/(b[0]-a[0]))
  return a.slice(1).map((v,j)=>v+(b[j+1]-v)*z)
 }
 // Quadros de 20 ms, 10 por linha. O salto já está desenhado em relação ao chão.
 function pose(c,k,t,x,y,flip){
  const inicio={e:0,r:20,f:42}[k]
  if(inicio==null||t<0||t>=({e:.39,r:.43,f:.84}[k]))return false
  const n=inicio+Math.floor(t*50)
  c.save();c.translate(rnd(x),rnd(y));if(flip)c.scale(-1,1)
  c.drawImage(A.poses,n%10*104,Math.floor(n/10)*96,104,96,-52,-83,104,96)
  c.restore();return true
 }
 function frente(dx,dy){
  const a=[]
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i*dx+j*dy>0)a.push([i*32,j*32])
  return a
 }
 function q(c,t,x,y,dx,dy,ground){
  let s=t-.18
  if(s<0)return
  for(let [u,v] of frente(dx,dy)){
   const X=x+u,Y=y+v
   if(ground){fx(c,'ground-slam',X,Y,s,31,.54);fx(c,'earth-spike',X,Y+2,s,43,.32,1)}
   else{
    fx(c,'clash-sparks',X,Y-11,s,38,.53)
    fx(c,'forge-sparks',X,Y,s,35,.54)
   }
  }
  if(ground)fx(c,'landing-dust',x-6*dx,y-6*dy,s,30,.64)
 }
 const contact=(x,y,s,X,Y)=>.30+Math.hypot(X-x-s*6,Y-y+46)*.0021
 function e(c,t,x,y,s,X,Y,ground){
  const T=contact(x,y,s,X,Y),d=Math.hypot(X-x-s*6,Y-y+46),age=t-T
  if(ground){
   fx(c,'landing-dust',x+s*11,y,t,32,.58)
   fx(c,'ground-slam',X,Y,age,32,.99)
   return
  }
  if(t<.14){
   let [a,b]=blend(t,[[0,16,-6],[.068,19,-17],[.11,14,-40],[.14,6,-46]])
   rock(c,x+s*a,y+b,-s*t*4,.62+.38*cl(t/.08))
  }else if(age<0){
   let u=(t-.14)/(T-.14),h=18+.12*d
   const pt=r=>[x+s*6+(X-x-s*6)*r,y-46+(Y-y+40)*r-h*Math.sin(r*PI)]
   for(let i=1;i<8;i++)if(u>i*.019){
    let [a,b]=pt(u-i*.019);pixel(c,a+(i%3-1)*4,b+Math.sin(i*4)*5,i%2?'#e9c486':'#938578',i<4?3:2,2)
   }
   rock(c,...pt(u),s*(u*PI*1.8-.56))
  }else{
   fx(c,'rock-shatter',X,Y,age,33,1.45,2);fx(c,'clash-sparks',X,Y-9,age,36,.8)
  }
 }
 function armor(c,t,x,y,flip,mask=true){
  if(t<0||t>=4)return
  const a=cl(t/.15)*cl((4-t)/.35)
  c.save();c.globalAlpha*=a
  if(mask&&t>=.43){
   c.save();c.translate(rnd(x),rnd(y));c.scale(flip?-1:1,1);c.globalAlpha*=.72+.17*Math.sin(t*8)
   c.drawImage(A.poses,416,768,104,96,-52,-83,104,96);c.restore()
  }
  for(let i=0;i<13;i++){
   const u=(t*(.92+.15*(i%3))+i*.618)%1,j=i%2?1:-1
   pixel(c,x+j*(10+i%6+Math.sin(u*7+i)*3),y-u*37,i%3===0?'#ffe588':u>.6?'#fa6532':'#ffae2f',1,1+(i%2))
  }
  c.restore()
 }
 function r(c,t,x,y,cells,ground){
  if(ground)fx(c,'ground-slam',x,y,t-.19,33,1.1)
  else fx(c,'forge-sparks',x,y-10,t,29,.88)
  cells.forEach(({x:X,y:Y},i)=>{
   if((Y<y-4)!==ground)return
   fx(c,'lava-burst',X,Y+3,t-.18,30,i%3===0?.79:.63)
  })
 }
 function wave(c,t,x,y,n,i,ground){
  if(ground)fx(c,'ground-slam',x,y,t,38,.49,1)
  else if(n>1&&(n+i)%2===0)fx(c,'earth-spike',x,y+2,t,34,.48,1)
  else fx(c,'lava-burst',x,y+2,t+.09,35,.58+.12*n)
 }
 function f(c,t,x,y,ground){
  if(ground){
   fx(c,'ground-slam',x,y,t,29,1.42)
   for(let i=0;i<8;i++){
    c.save();c.translate(x,y);c.rotate(i*PI/4)
    fx(c,'fissure',0,0,t,42,i%2?1.29:.96)
    c.restore()
   }
  }else{
   fx(c,'rock-shatter',x,y+5,t,33,1.3,2)
   fx(c,'forge-sparks',x,y,t,29,1.2)
  }
 }
 return {pose,q,e,r,f,armor,wave,contact}
}

 const A={},G=criarForja(A),kit=dwarf,base={...kit}
 let ok=false,carregando=false
 // A folha do Q é pequena. As demais só carregam com o anão na cena.
 const rubra=new Image();rubra.src=FORJA_IMAGENS.rubra
 function prepara(){
  if(carregando)return
  carregando=true
  Promise.all(Object.entries(FORJA_IMAGENS).filter(([k])=>k!=='rubra').map(async ([k,src])=>{
   const im=A[k]=new Image();im.src=src;await im.decode()
  })).then(()=>{ok=true}).catch(err=>{carregando=false;console.warn('Mantendo os efeitos originais do anão',err)})
 }
 const emitir=(nome,x,y,life,piso,fn,follow=null)=>{
  window.RPOlympFX.emit(nome,x,y,{life,piso,follow,desenha(c,e,agora){fn(c,agora-e.start)}})
 }
 const duas=(nome,x,y,life,fn)=>{
  for(const piso of [true,false])emitir(nome,x,y,life,piso,(c,t)=>fn(c,t,piso))
 }
 Object.assign(kit,{
  prepara,
  rubra:()=>rubra.complete&&rubra.naturalWidth===1024?rubra:null,
  gesto(c,o,k,t){
   return ok&&G.pose(c,k,t,o.x,o.y,o.flip)
  },
  q(o,d){
   if(!ok)prepara();if(!ok)return base.q(o,d)
   const {x,y}=o,{dx,dy}=d
   duas('an-martelo',x,y,.88,(c,t,piso)=>G.q(c,t,x,y,dx,dy,piso))
  },
  e(o,alvo){
   if(!ok)prepara();if(!ok)return base.e(o,alvo)
   const {x,y}=o,s=o.flip?-1:1,X=alvo.x,Y=alvo.y
   const T=G.contact(x,y,s,X,Y)
   duas('an-pedra',x,y,T+.72,(c,t,piso)=>G.e(c,t,x,y,s,X,Y,piso))
   return T
  },
  r(o,seg,casas){
   if(!ok)prepara();if(!ok)return base.r(o,seg,casas)
   const {x,y}=o
   duas('an-forja',x,y,1.1,(c,t,piso)=>G.r(c,t,x,y,casas,piso))
   emitir('an-brasa',x,y,seg,false,(c,t)=>{
    const m=o.tracked||o
    G.armor(c,t,m.x,m.y,m.flip,!m.moving&&!m.step&&(!m.action||m.action==='idle'||worldTime>=m.actionEnd))
   },o)
  },
  f(o){
   if(!ok)prepara();if(!ok)return base.f(o)
   const {x,y}=o
   duas('an-cratera',x,y,.86,(c,t,piso)=>G.f(c,t-.06,x,y,piso))
  },
  onda(o,cel,n,i){
   if(!ok)prepara();if(!ok)return base.onda(o,cel,n,i)
   const {x,y}=cel
   duas('an-lava',x,y,1,(c,t,piso)=>G.wave(c,t-.2,x,y,n,i,piso))
  }
 })
})()
