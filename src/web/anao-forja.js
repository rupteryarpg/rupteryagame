// Anão Guerreiro. Mesmas regras, alcance e tempos de arts.js.
// Texturas otimizadas de PVFX Foundry 1.0 (CC0) e do próprio anão.
// @include anao-folhas.js
;(()=>{
const ForjaAtlas={"ground-slam":{"w":128,"h":64,"px":64,"py":44,"n":19,"cols":8},"rock-shatter":{"w":64,"h":56,"px":30,"py":44,"n":18,"cols":8},"lava-burst":{"w":64,"h":72,"px":32,"py":62,"n":23,"cols":8},"forge-sparks":{"w":68,"h":56,"px":34,"py":42,"n":14,"cols":8},"landing-dust":{"w":88,"h":46,"px":44,"py":40,"n":12,"cols":8},"clash-sparks":{"w":64,"h":64,"px":32,"py":32,"n":10,"cols":8},"earth-spike":{"w":128,"h":64,"px":62,"py":54,"n":22,"cols":8},"fissure":{"w":112,"h":40,"px":8,"py":27,"n":21,"cols":8}};
// Coordenadas do mundo em px. Tempo desde o início do gesto em segundos.
// Desenho apenas. O servidor e arts.js continuam donos dos acertos.
function criarForja(A){
 const atlas=ForjaAtlas, PI=Math.PI, rnd=Math.round,cl=x=>Math.max(0,Math.min(1,x))
 function fx(c,k,x,y,t,fps=32,s=1,start=0){
  let q=atlas[k],n=Math.floor(t*fps)+start
  if(t<0||n>=q.n)return
  c.drawImage(A[k],n%q.cols*q.w,Math.floor(n/q.cols)*q.h,q.w,q.h,rnd(x-s*q.px),rnd(y-s*q.py),rnd(q.w*s),rnd(q.h*s))
 }
 function pixel(c,x,y,color,w=1,h=1){c.fillStyle=color;c.fillRect(rnd(x),rnd(y),w,h)}
 function line(c,x,y,a,b,color,w){
  let l=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)))
  for(let i=0;i<=l;i++)pixel(c,x+(a-x)*i/l-(w>>1),y+(b-y)*i/l-(w>>1),color,w,w)
 }
 function fist(c,x,y){
  const p=['..####..','.hsssm#.','#swshhm#','#mssmmm#','#hmsmdm#','.mdmdd#.','..####..']
  const colors={'#':'#17192e',w:'#fff',s:'#d5dfeb',h:'#99a9c5',m:'#637391',d:'#38435c'}
  p.forEach((s,j)=>[...s].forEach((k,i)=>{if(colors[k])pixel(c,x+i-4,y+j-3,colors[k])}))
 }
 function arm(c,x,y,X,Y){
  line(c,x,y,X,Y,'#17162b',6);line(c,x,y,X,Y,'#5d6e8f',4);line(c,x,y-1,X,Y-1,'#bbc9de',2);fist(c,X,Y)
 }
 function rock(c,x,y,a,s=1){
  c.save();c.translate(rnd(x),rnd(y));c.rotate(a);c.scale(s,s)
  c.drawImage(A.bloco,-12,-11);c.restore()
 }
 // Lâmina da pose de repouso, com cabo articulado.
 function axe(c,x,y,angle,len,trail){
  if(trail>0){
   for(let j=0;j<56;j++){
    const a=angle-trail*j/56,r=len+8,cs=Math.cos(a),sn=Math.sin(a)
    for(let k=0;k<6*(1-j/56);k++)pixel(c,x+(r-k)*cs,y+(r-k)*sn,k<1?'#fff8d2':k<3?'#ffc351':'#dc6131',2,2)
   }
  }
  c.save();c.translate(x,y);c.rotate(angle)
  pixel(c,-10,-2,'#1b1725',len+11,5);pixel(c,-9,-1,'#934932',len+9,3)
  pixel(c,-9,-1,'#dc8953',len+9,1);pixel(c,-11,-2,'#c9d6e4',3,5)
  c.translate(len,0);c.rotate(PI-.49)
  c.drawImage(A.gestos,640,0,25,30,-12,-15,25,30)
  c.restore();fist(c,x,y)
 }
 function blend(t,nodes){
  let i=1;while(i<nodes.length-1&&t>nodes[i][0])i++
  let a=nodes[i-1],b=nodes[i],z=cl((t-a[0])/(b[0]-a[0]))
  return a.slice(1).map((v,j)=>v+(b[j+1]-v)*z)
 }
 // [tempo, punho x/y a partir dos pés, ângulo, extensão, rastro]
 const J=[[0,9,-10,.1,24,0],[.10,7,-22,-2,24,0],[.215,2,-30,-2.3,25,0],[.284,8,-24,-1.24,26,.83],[.336,10,-12,.53,16,2.4],[.433,10,-11,.47,16,0],[.53,10,-12,.39,16,0],[.63,10,-19,-.8,22,0],[.75,8,-24,-1.9,23,0],[.84,7,-22,-2.55,25,0]]
 function pose(c,k,t,x,y,flip){
  if(t<0||t>=({e:.39,r:.43,f:.84}[k]||0))return false
  c.save();c.imageSmoothingEnabled=false
  let air=cl((t-.072)/.264),dy=k==='f'?-88*air*(1-air):0
  c.translate(rnd(x),rnd(y+dy));c.scale((flip?-1:1)*.8125,.8125)
  const body=n=>c.drawImage(A.gestos,n*128,0,128,96,-62,-73,128,96)
  if(k==='e'){
   const low=t<.081||t>.166&&t<.254
   c.save();c.scale(-1,1);c.drawImage(A[low?'attack':'idle'],low?640:0,0,128,96,-66,-73,128,96);c.restore()
   const [ax,ay]=blend(t,[[0,16,-5],[.07,19,-12],[.115,15,-41],[.14,10,-47],[.17,24,-23],[.20,26,-13],[.26,19,-14],[.39,9,-19]])
   arm(c,9,low?-14:-22,ax,ay)
  }else{
   let [hx,hy,angle,l,tr]=blend(t,J)
   const low=k==='f'?(t<.074||t>=.325&&t<.62):t<.11
   if(k==='r'){hx=8;hy=low?-11:-19;angle=-1.23;l=25;tr=0}
   const behind=angle < -1.79
   if(behind)axe(c,hx,hy,angle,l,tr)
   body(low?1:0)
   if(low){
    line(c,-9,-14,12,-6,'#45212a',5);line(c,-9,-15,10,-8,'#713427',3)
   }
   arm(c,-6,low?-14:-18,hx,hy)
   if(!behind)axe(c,hx,hy,angle,l,tr)
   if(angle>-.96)fist(c,hx+6*Math.cos(angle),hy+6*Math.sin(angle))
  }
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
   c.drawImage(A.gestos,384,0,128,96,-50,-59,104,78);c.restore()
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
