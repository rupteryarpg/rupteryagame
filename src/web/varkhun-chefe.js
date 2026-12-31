// O Varkhun na tela: o modelo, as poses e as luzes do pacote que o dono mandou (30/12/2026), só adaptados ao tamanho das casas do jogo. Não redesenhar: a arte é dele.
// Entrada: `estado`, preenchido por varkhun.js com o que o servidor mandou. Saída: fundo(), o céu com o chefe num quadro de 544×204, refeito poucas vezes por
// segundo (o modelo tem 273 mil pontos), e ataques(), o que ele joga no chão, por cima da cena. y=160 do desenho dele é a primeira linha do chão.
const VarkhunChefe=(()=>{
'use strict'
const lim=(n,a,b)=>Math.max(a,Math.min(n,b)),pi=Math.PI,tau=pi*2,round=Math.round,X=x=>16+x*32,Y=y=>176+y*32
const imgs={},campo={},LARG=544,ALTO=204,LADO=336 // a tela dele vai de 336 px antes da arena a 336 px depois, como o cenário
let g=null,anim=0,cleanView=false,pedido=null,pronto=false
const game={mode:'play',t:0,eclipse:false,changed:1e6,echoFired:false,round:0,seq:0,skill:'front',selos:[0,0],death:0,lastPose:null,entry:null,teams:[{locked:false,unsealed:null,marks:[]}]}
function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(round(x),round(y),round(w),round(h))}
function line(ax,ay,bx,by,c,w=1){
 g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(round(ax)+.5,round(ay)+.5);g.lineTo(round(bx)+.5,round(by)+.5);g.stroke()
}
function gem(x,y,h,c){for(let i=-h;i<=h;i++){let r=h-Math.abs(i);box(x-r,y+i,2*r+1,1,c)}}
function light(x,y,r,color,a=1){
 g.save();g.globalAlpha=a;g.globalCompositeOperation='lighter'
 const gr=g.createRadialGradient(x,y,1,x,y,r)
 gr.addColorStop(0,color);gr.addColorStop(1,color+'00')
 g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
}
function vfx(id,x,y,u,z=1){
 let f=VARKHUN_ARTE.fx[id],n=Math.min(Math.floor(u*f.n),f.n-1)
 if(n<0||!imgs[id])return
 g.drawImage(imgs[id],n%f.cols*f.w,Math.floor(n/f.cols)*f.h,f.w,f.h,Math.round(x-f.px*z),Math.round(y-f.py*z),Math.round(f.w*z),Math.round(f.h*z))
}
// Projeção do modelo de pontos (motor do pacote dele, sem mudança no desenho): cada osso tem o próprio sistema de coordenadas.
const Vark=(()=>{
 const R=Math.PI/180,{cos,sin,round,abs,min,max,floor}=Math
 const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
 function rot(y,p,r){
  let a=cos(y*R),b=sin(y*R),c=cos(p*R),d=sin(p*R),e=cos(r*R),f=sin(r*R)
  return [a*e,b*d*e-c*f,b*c*e+d*f, a*f,b*d*f+c*e,b*c*f-d*e, -b,d*a,c*a]
 }
 function mv(q,[x,y,z]){return [x*q[0]+y*q[1]+z*q[2],x*q[3]+y*q[4]+z*q[5],x*q[6]+y*q[7]+z*q[8]]}
 function cross(p,q){
  let a=[]
  for(let i=0;i<9;i+=3)for(let j=0;j<3;j++)a.push(p[i]*q[j]+p[i+1]*q[j+3]+p[i+2]*q[j+6])
  return a
 }
 function bone(org,mat=rot(0,0,0),pivot=[0,0,0]){
  const v=mv(mat,pivot)
  return {org:org.map((x,i)=>x-v[i]),mat}
 }
 const apply=(b,v)=>plus(b.org,mv(b.mat,v))
 const focal=790
 function project(b,loc){
  const [x,y,z]=apply(b,loc),scale=focal/(focal-z)
  return [272+x*scale,55+y*scale]
 }
 function rig(k){
  let {tx,ty,tz,yaw,pitch,bank,flex,drag,open,flare,release,eye,wind}=k
  const body=bone([0,0,0]),face=bone([tx,ty,tz],rot(yaw,pitch,bank))
  const parts={mantle:body,fur:body},crowns=[],gaze=[],ends=[],brow=[]
  for(let i=0;i<2;i++){
   let d=i*2-1
   // Each half is hinged high up. The crown stays on the brow.
   const jaw=parts['m'+i]=bone(apply(face,[d*(30*open+91*release),-13+release*32,1]),cross(face.mat,rot(d*open*9,0,-d*(4*open+19*release))),[0,-13,1])
   gaze.push(project(jaw,[d*18.9,2.4,32]));brow.push(project(jaw,[0,-19,34]))
   // Antler roots stay on the temporal ridges. Inertia is limited to the outer branches.
   const base=[d*31,-37,-12]
   const anchor=apply(face,[base[0]+d*(open*14+release*49),base[1]+release*61,base[2]])
   let rm=rot(yaw*.84+drag, pitch*.91, bank*.72+d*(1.61+flex+1.7*open)+release*d*18)
   const branch=parts['h'+i]=bone(anchor,rm,base)
   const city=apply(branch,[d*128,-53,-8])
   city[1]+=eye-release*136
   let realm=parts['i'+i]=bone(city,rot(yaw*.6,pitch*.45,bank*.55+d*(flex*.58+1.3)))
   crowns.push(project(realm,[0,0,3]))
   ends.push(project(branch,[d*226,-62,-10]))
  }
  parts.crown=bone(apply(face,[0,-43-open*10-release*100,21]),cross(face.mat,rot(0,0,release*22)),[0,-43,21])
  let [x,y]=project(face,[0,0,27])
  return {x,y,parts,brow,gaze,crowns,ends,gap:open,lost:release,k}
 }
 const W=544,H=204,n=W*H,pix=new Float32Array(n*4),zbuf=new Float32Array(n),dat={}
 let ready=false,cache,ctx,img,lastKey='',rgb
 const memo=new Uint32Array(2*64**3)
 function prepare(){
  if(ready)return
  for(const [key,raw] of Object.entries(campo)){
   const dst=new Float32Array(raw.length/5*8)
   for(let i=0,j=0;i<raw.length;i+=5,j+=8){
    const x=dst[j]=raw[i]/32,y=dst[j+1]=raw[i+1]/32
    dst[j+2]=raw[i+2]/32
    dst[j+3]=raw[i+3]&255;dst[j+4]=raw[i+3]>>>8&255;dst[j+5]=raw[i+4]&255
    if(key==='fur'){
     let s=abs(x),upper=min(1,max(0,(101-y)/93)),d=x>0?1:-1
     dst[j+6]=upper*max(0,1-s/107)
     dst[j+7]=upper*max(0,min(1,(s-40)/70))*(.7+.38*cos(s*.1+y*.18))*d
    }else dst[j+6]=raw[i+4]>>>8
   }
   dat[key]=dst
  }
  cache=document.createElement('canvas');cache.width=W;cache.height=H
  ctx=cache.getContext('2d');img=ctx.createImageData(W,H);rgb=new Uint32Array(img.data.buffer);ready=true
 }
 function material(r,g,b,red){
  r=min(255,r);g=min(255,g);b=min(255,b)
  const k=(r>>2)*4096+(g>>2)*64+(b>>2)+(red?262144:0)
  let v=memo[k]
  if(v)return v
  let best=2e7
  for(const c of VARKHUN_ARTE.pal){
   let d=(r-c[0])**2+(g-c[1])**2+(b-c[2])**2
   if(d<best){v=c[0]*65536+c[1]*256+c[2];best=d}
  }
  if(red)v=rose.get(v)??v
  return memo[k]=0xff000000|((v&255)<<16)|(v&65280)|(v>>16)
 }
 function raster(m,red=false){
  prepare()
  const key=Object.values(m.k).join(',')+red
  if(key===lastKey)return cache
  lastKey=key;zbuf.fill(-1e6);pix.fill(0)
  const k=m.k
  // Restrict the neck movement to the inner collar. The heavy outer mane settles in place between hits.
  const flow=Math.abs(k.wind)<.48?0:Math.sign(k.wind)*(Math.abs(k.wind)-.48)
  for(let name of ['mantle','fur','h0','h1','i0','i1','m0','m1','crown']){
   const {org:[ox,oy,oz],mat:[aa,ab,ac,ba,bb,bc,ca,cb,cc]}=m.parts[name]
   const a=dat[name],isM=name[0]==='m'&&name.length===2,isH=name[0]==='h',isF=name==='fur'
   const side=name[1]==='1'?1:-1
   const illum=isM?1-.21*k.open+.1*k.flare-side*k.yaw*.003:isH?1-side*k.yaw*.003+max(0,k.flare)*.12:name[0]==='i'?1+.22*max(0,k.flare):1
   const bias=isM?300:isH?90:name[0]==='i'?180:name==='crown'?400:isF?-70:-180
   for(let i=0;i<a.length;i+=8){
    let x=a[i],y=a[i+1],z=a[i+2]
    if(isF){
     x+=a[i+6]*k.tx*.46+a[i+7]*flow*.8
     y+=a[i+6]*(k.ty*.38-k.pitch*.05)+abs(a[i+7])*flow
    }
    let dz=ca*x+cb*y+cc*z+oz,sc=focal/(focal-dz)
    let u=floor(272+(aa*x+ab*y+ac*z+ox)*sc),v=floor(103+(ba*x+bb*y+bc*z+oy)*sc)
    if(u<0||v<0||u>=W||v>=H)continue
    let q=u+W*v,p=q*4,depth=dz+bias,delta=depth-zbuf[q]
    if(delta< -7)continue
    if(delta>7)pix[p]=pix[p+1]=pix[p+2]=pix[p+3]=0
    if(delta>0)zbuf[q]=depth
    let br=isM&&a[i+6]?illum*(1-k.blink):illum
    pix[p]+=a[i+3]*br;pix[p+1]+=a[i+4]*br;pix[p+2]+=a[i+5]*br;pix[p+3]++
   }
  }
  for(let j=0,i=0;j<n;j++,i+=4){
   let cnt=pix[i+3]
   if(!cnt){rgb[j]=0;continue}
   const outline=cnt<=4&&(!pix[i-1]||!pix[i+7]||!pix[i+W*4+3]||!pix[i-W*4+3])
   rgb[j]=outline?0xff1b0708:material(pix[i]/cnt,pix[i+1]/cnt,pix[i+2]/cnt,red)
  }
  for(let j=W+1;j<n-W-1;j++)if(!rgb[j]&&rgb[j-1]&&rgb[j+1]&&rgb[j-W]&&rgb[j+W])rgb[j]=rgb[j-1]
  ctx.putImageData(img,0,0);return cache
 }
 return {rig,raster,prepare}
})()
const S=(a,b,t)=>{let u=lim((t-a)/(b-a),0,1);return u*u*(3-2*u)}
const mix=(a,b,t)=>a+(b-a)*t
// Authored poses. Time, yaw, pitch, roll, neck position, branch sweep, seal aperture, emission, island lift.
const scorePose={
 idle:[
 [0,0,0,0,0,0,0,0,0,0,0],
 [.8,0,1.5,0,0,-.7,-2,-.1,0,0,-.55],
 [1.28,-9,-2,-1,-3,.2,1,1,0,0,0],
 [1.94,-11,-4,-1.2,-5,.7,3,1.2,0,0,.35],
 [2.55,-10,-3,-1,-4,.6,2,1,0,0,.2],
 [3.5,-1,1,0,0,-.5,-2,0,0,0,-.7],
 [4.26,0,1.6,0,0,-.6,-2,0,0,0,-.5],
 [4.84,6,-1,1,3,0,1,.7,0,0,.4],
 [5.46,7,-2,.8,3,.3,2,.9,0,0,0],
 [6.7,0,0,0,0,0,0,0,0,0,0]],
 throw:[
 [2.68,0,0,0,0,0,0,0,0,0,0],
 [3.26,-8,-6,-2,-4,1,-10,2,0,.15,.4],
 [3.83,-24,7,-4.8,-13,1,-27,4,0,.78,-4],
 [3.97,-25,10,-5,-14,0,-28,4.5,0,1,-6],
 [4.14,-10,3,-1,-6,-3,10,2,0,.62,-8],
 [4.43,20,-2,4.2,11,0,15,4.8,0,.9,-5],
 [4.57,23,2,5,13,0,9,4.6,0,.65,-3],
 [4.86,11,12,2.6,6,-3,-15,1.8,0,.23,1],
 [5.06,6,11,1,4,-3,-20,1,0,.08,1],
 [5.25,-2,-12,-1,-1,-3,19,5.5,0,.38,2],
 [5.36,-3,-13,-1.2,-2,-2,14,7.6,0,.15,.7],
 [5.81,-1,1.5,0,-1,-1,-3,0,0,0,-1],
 [6.48,0,0,0,0,0,0,0,0,0,0]],
 eye:[
 [6.48,0,0,0,0,0,0,0,0,0,0],
 [6.97,4,-8,1.6,2,1,1,2,0,.2,.4],
 [7.28,5,-11,1.8,2,0,-9,3,.055,.45,.8],
 [7.93,0,16,0,0,-6,-25,1,.72,.6,-2],
 [8.25,0,20,0,0,-7,-32,.2,1,.86,-3],
 [8.42,0,19,0,0,-7,-33,.25,1,1,-3],
 [8.68,0,-11,0,0,-4,42,4,1,.84,1],
 [8.76,0,-12,0,0,-4,43,6,1,1,2],
 [8.92,0,4,0,0,-2,10,4.6,1,.3,.5],
 [9.08,0,7,0,0,-4,-4,1.2,.98,.15,-1]],
 quiet:[
 [9.08,0,7,0,0,-4,-4,1.2,.98,.15,-1],
 [9.49,0,-2,0,0,0,6,1,.52,.05,0],
 [9.95,0,-1,0,0,1,0,.6,0,0,.25],
 [10.25,0,0,0,0,0,0,0,0,0,0]],
 echo:[
 [9.08,0,7,0,0,-4,-4,1.2,.98,.15,-1],
 [9.52,13,5,3,8,-1,-12,3,.86,.29,-2],
 [9.92,12,14,3.6,7,-4,-22,3.5,1,.9,-3],
 [10.18,-5,-9,-1,-4,-4,39,4.1,1,1,0],
 [10.26,-7,-12,-2,-6,-4,42,6,1,.95,1],
 [10.53,-4,5,-1,-3,-4,0,3,.91,.25,.5],
 [10.85,0,0,0,0,-1,-7,.6,.34,.06,0],
 [11.13,0,-4,0,0,0,0,1,0,.13,0]],
 fall:[
 [10.25,0,0,0,0,0,0,0,0,0,0],
 [10.76,0,-7,0,0,1,1,2.4,0,.07,1],
 [11.13,0,-4,0,0,0,0,1,0,.13,0],
 [11.74,0,24,0,0,-6,-38,-1,0,.46,-6],
 [11.97,0,27,0,0,-8,-44,-1,0,.87,-8],
 [12.11,0,26,0,0,-8,-43,0,0,1,-8],
 [12.35,0,-20,0,0,-7,28,10,0,1,2],
 [12.44,0,-21,0,0,-7,24,13,0,.73,2],
 [12.65,0,-12,0,0,-4,13,6,0,.36,-1],
 [12.86,0,-13,0,0,-3,8,7,0,.13,.4],
 [13.63,0,0,0,0,0,0,0,0,0,0]],
 strain:[
 [13.63,0,0,0,0,0,0,0,0,0,0],
 [14.32,-8,-5,1,-4,0,0,2,.06,.07,0],
 [14.86,-15,2,2,-9,-2,-7,3,.11,.23,1],
 [15.59,-9,-3,1,-6,0,4,2,.15,.05,.5],
 [16.52,8,-2,-1,7,-1,0,2,.12,.14,1],
 [17.31,12,4,-2,9,-2,-12,1.6,.08,.17,0],
 [18.74,0,-5,0,0,1,3,1,.14,.14,.5],
 [19.6,0,-2,0,0,0,2,1,.12,.04,.2],
 [20.54,0,0,0,0,0,0,0,0,0,0]],
 freed:[
 [19.6,0,0,0,0,0,0,0,.45,.16,1],
 [19.89,0,13,0,0,-4,-19,.7,.94,.87,-5],
 [20.21,0,12,0,0,-4,-17,1,1,.18,-3],
 [20.85,0,-6,0,0,1,12,3.4,.95,.13,.25],
 [21.93,0,-8,0,0,1,15,4,.89,.02,1.5],
 [23.39,0,-5,0,0,1,8,3,.95,.16,1],
 [24.28,0,4,0,0,-2,-7,.5,.58,.05,-1.2],
 [24.89,0,0,0,0,0,0,0,0,0,0]],
 death:[
 [0,0,0,0,0,0,0,0,0,0,0],
 [.35,0,17,0,0,-7,-24,1,.72,.53,-5],
 [.68,0,21,0,0,-6,-24,1,1,.75,-5],
 [1.26,0,-6,0,0,0,9,5,1,.46,-8],
 [2.4,0,-15,0,0,0,3,10,1,.15,-10]]
}
const axes=['yaw','pitch','bank','tx','ty','tz','flex','open','flare','eye']
function keyPose(seq,t){
 const frames=scorePose[seq],i=lim(frames.findIndex(f=>f[0]>t)-1,0,frames.length-2)
 if(t>=frames.at(-1)[0])return frames.at(-1).slice(1)
 const b=frames[i],c=frames[i+1],a=frames[i-1]||b,d=frames[i+2]||c
 const dt=c[0]-b[0],u=lim((t-b[0])/dt,0,1)
 function slope(l,m,r,j){
  let q=(r[j]-m[j])/(r[0]-m[0]||1),p=(m[j]-l[j])/(m[0]-l[0]||1)
  return p*q>0?2*p*q/(p+q):0
 }
 return axes.map((_,j)=>{
  j++
  return mix(b[j],c[j],u*u*(3-2*u))+dt*u*(1-u)*((1-u)*slope(a,b,c,j)-u*slope(b,c,d,j))
 })
}
const blendPose=(a,b,f)=>a.map((x,i)=>mix(x,b[i],f))
function sequence(t,echo,team){
 if(t<2.68){
  let h=keyPose('idle',t)
  return blendPose(h,keyPose('throw',2.68),S(1.82,2.68,t))
 }
 if(t<6.48)return keyPose('throw',t)
 if(t<9.08)return keyPose('eye',t)
 if(t<(echo?11.13:10.25))return keyPose(echo?'echo':'quiet',t)
 if(t<13.63)return keyPose('fall',t)
 const struggle=keyPose('strain',t)
 if(!team.locked||!team.unsealed)return struggle
 const q=Math.max(0,t-team.unsealed)
 const steady=[0,0,0,0,0,0,0,.45,.16,1]
 const tug=Math.sin(q*11.7)*Math.exp(-q*2.5)
 let freed=blendPose(struggle,steady,S(0,.5,q))
 freed[1]+=24*tug;freed[4]-=6*tug;freed[6]+=4*tug;freed[7]+=.25*tug
 if(t<19.6)return freed
 return blendPose(freed,keyPose('freed',t),S(19.6,19.92,t))
}
function motion(sec){
 const t=sec??game.t%25,tm=game.teams[0],d=game.death||0
 const idle=(game.mode==='ready'||game.t===0)&&sec===undefined
 const time=idle?anim%6.7:t
 const echo=game.echoFired||game.eclipse&&game.seq<=4
 const calc=v=>{
  if(idle)return keyPose('idle',v)
  let h=sequence(v,echo,tm)
  if(game.entry!=null&&game.t<.85)return blendPose(keyPose('idle',game.entry),h,S(0,.85,v))
  return h
 }
 let path=calc(time),before=calc(Math.max(0,time-.08)),tail=calc(Math.max(0,time-.18))
 let k=Object.fromEntries(axes.map((key,i)=>[key,path[i]]))
 k.drag=lim((before[0]-k.yaw)*.24,-3,3)
 k.wind=lim((tail[1]-k.pitch)*.11+(k.flex-tail[6])*.11,-3,4)
 k.release=0
 k.blink=idle?S(2.08,2.17,time)*(1-S(2.19,2.31,time)):S(5.27,5.34,t)*(1-S(5.36,5.48,t))
 if(d>0){
  let dst=keyPose('death',d),src=game.lastPose?.k||k
  for(let [i,ax] of axes.entries())k[ax]=mix(src[ax],dst[i],S(0,.34,d))
  k.release=S(.66,2.6,d);k.wind=mix(k.wind,2,S(0,.6,d));k.blink=0
 }
 return Vark.rig(k)
}
function spark(x,y,n,c='#fffcd9',bright='#ffffff'){
 gem(x,y,Math.max(1,Math.floor(n*.55)),c)
 box(x-n,y,n*2+1,1,c);box(x,y-n*1.42,1,n*2.84+1,c)
 if(n>=3)gem(x,y,Math.floor(n*.31),bright)
}
function coil(x,y,r,clock,color){
 let prev=null
 for(let i=0;i<39;i++){
  let a=i/39*5+clock,u=2+Math.sin(i/39*pi)*2
  let h=x+r*Math.cos(a),v=y+r*Math.sin(a)
  if(prev)line(prev.x,prev.y,h,v,color,round(u*.46))
  prev={x:h,y:v}
 }
}
function ether(x,y,u,hue,clock){
 if(u<.035)return
 const a=Math.pow(u,.78),rw=32*a,rh=41*a
 g.save()
 let frame=Math.floor(clock*20)/20
 light(x,y,84*a,hue,.51)
 for(let i=0;i<3;i++)coil(x,y,(30+i*5)*a,frame*(i%2?-3:2)+i*3,i===0?'#f6d4ff':i===1?hue:'#8656f6')
 for(let j=-Math.ceil(rh);j<=rh;j++){
  let half=rw*Math.sqrt(Math.max(0,1-(j/rh)**2))
  if(half<1)continue
  box(x-half,y+j,2*half+1,1,'#170d31')
  if(half>3)box(x-half+2,y+j,2*half-3,1,'#08071a')
 }
 for(let i=0;i<100;i++){
  let k=(i*.283+frame*.32)%1,b=i*2.31+k*2.3,rad=(1-k)
  box(x+rad*rw*Math.cos(b),y+rad*rh*Math.sin(b),1+(i%5===0),1,i%5?'#8b5dd2':hue)
 }
 let k=lim((u-.15)*1.31,0,1),w=27*k,h=(12+3*Math.sin(4*frame))*k
 for(let i=-round(w);i<=round(w);i++){
   let e=h*(1-(i/w)**2)
   if(e>0){
    box(x+i,y-e-2,1,e*2+5,hue)
    box(x+i,y-e,1,e*2+1,'#fff6db')
   }
 }
 let gx=x+Math.sin(frame*2.8)*3*k
 gem(gx,y,round(k*14),hue)
 for(let i=0;i<k*16;i++)for(let j of [-1,1]){
  let e=round((1-i/(k*16))*5*k)
  box(gx-e,y+i*j,2*e+1,1,'#180629')
 }
 if(k>.44){spark(gx-4,y-6,2,'#fffde7');light(x,y,28,hue,.43)}
 for(let j of [-1,1]){
  spark(x+rw*j*.86,y,round(3*a),hue)
  spark(x,y+rh*j,round(5*a),hue)
 }
 g.restore()
}
function fissure(x0,y0,x1,y1,f,seed,c,w=1){
 let last=[x0,y0],n=20
 for(let i=1;i<=n;i++){
  let r=i/n
  let off=Math.sin(i*718+seed+Math.floor(f*12)*3.27)*Math.sin(r*pi)*6
  let x=mix(x0,x1,r)+off,y=mix(y0,y1,r)+off*.8
  line(...last,x,y,c,w);last=[x,y]
 }
}
// O céu é o do cenário (lateral-arte-varkhun.js): 24 px de folga de cada lado para ele andar menos que a câmera.
function sky(){
 const im=LateralCenas.imagem('varkhun','horizonte');if(im)g.drawImage(im,24-recuo,im.height-208,LARG+2*LADO,ALTO,-LADO,-48,LARG+2*LADO,ALTO)
 if(game.eclipse)box(-LADO,-48,LARG+2*LADO,ALTO,'#39052255')
 for(let j=0;j<160;j++){
  let x=j*79%(LARG+2*LADO)-LADO,y=100-(j*129+anim*3)%144
  let v=Math.sin(j+anim*(1+j%3))
  if(v>.22)box(x,y,1,1,'#a1b7f8')
  if(v>.96&&j%3===2)spark(x,y,2,'#e3ebff')
 }
}
const rose=new Map(Object.entries({
 '08071b':'0b0413','130e28':'1d081e','20143a':'320d2e','292052':'49143b','353173':'63204a','51408c':'8a2956','7444a4':'b53961','a361bf':'d84a66','d18dea':'fd8477','ecade2':'ffba90',
 '16345c':'65214b','226393':'a3274a','289db4':'ef435b','31e8cf':'ff784b','69ffdf':'ffcc61','befff5':'fff8b9'
}).map(([a,b])=>[parseInt(a,16),parseInt(b,16)]))
function boss(){
 const m=motion(),t=game.t%25,d=game.death||0,team=game.teams[0],f=anim
 const hue=game.eclipse?'#ff5c73':'#42ffdf'
 sky()
 g.save();g.beginPath();g.rect(-LADO,-48,LARG+2*LADO,204);g.clip()
 const cut=S(1.1,2.65,d)
 let sx=0,sy=0
 let picture=cut>=1?null:Vark.raster(m,game.eclipse)
 const red=game.eclipse
 for(const [x] of m.crowns){
  light(x,4,114,red?'#d53365':'#2a84ca',(.51+.05*Math.sin(f*2))*(1-cut))
  light(x,15,85,red?'#af3d21':'#563d9b',.48*(1-cut))
 }
 if(!cut)g.drawImage(picture,sx,sy,544,204,0,-48,544,204)
 else if(cut<1){
  for(let row=0;row<204;row+=6)for(let col=0;col<544;col+=8){
   let k=Math.sin(col*9.4+row*41.1),a=S(.5+.23*k,1,cut),u=Math.pow(cut,1.6)
   let dx=round(mix(col,272,u)+k*44*u),dy=round(mix(row,106,u)+Math.cos(row+col*2)*54*u)
   if(a>=1)continue
   g.globalAlpha=1-a
   g.drawImage(picture,sx+col,sy+row,8,6,dx,dy-48,8,6)
  }
  g.globalAlpha=1
 }
 // Light inside the two stolen lands follows their spires.
 for(let [j,pt] of m.crowns.entries()){
  let [x,y]=pt
  if(d>1.8)continue
  let q=S(3.02+.18*j,4.05+.31*j,t)*(1-S(4.18+.3*j,4.6+.27*j,t))
  let col=team.locked&&['anchor','open'].includes(game.skill)?'#ffe494':j?'#cc73ff':'#6cfeff'
  light(x,y-10,26+q*26,col,.13+(cleanView?.09:.63)*q+.1*Math.sin(f*3+2*j))
  if(q>.12&&!cleanView){
   coil(x,y,33-14*q,f*5,col)
   spark(x,y-5,round(q*9),col)
   for(let l=0;l<13;l++){
    let u=(f*1.3+l*.237)%1
    gem(x+Math.sin(15*l)*34*(1-u),y+Math.cos(15*l)*28*(1-u),1,col)
   }
  }
  if(!d&&game.skill==='anchor'){
   let k=game.selos[j]
   if(k>0||team.locked)light(x,y,30,'#ffa834',k/9)
  }
 }
 if(!cleanView)for(let j=0;j<80;j++){
  let u=(f*.37+j*.161)%1,sign=j%2?-1:1
  let x=272+sign*((j*11.23%201)+42+Math.sin(8*u+j)*6),y=163-u*79+12*Math.sin(j)
  if(d>2)continue
  if(j%13===0&&u>.3&&u<.48)spark(x,y,2,hue)
  else box(x,y,j%7===2?2:1,1,j%3?'#b777e8':hue)
 }
 let head=m.x,hy=m.y
 if(m.gap<.38&&d<1){
  let u=1-S(.08,.38,m.gap)
  for(let [x,y] of m.gaze){
   let intensity=u*(1-m.k.blink)
   light(x,y,9+7*m.k.flare,hue,intensity*(.37+.16*Math.sin(f*2.3)+(cleanView?.04:.25)*m.k.flare))
   if(intensity>.38)box(x-1,y-.5,3,1,'#fffdeb')
  }
  let [x,y]=m.brow[0]
  light(x,y,27,hue,u*(.3+.1*Math.sin(4*f)+.22*m.k.flare))
  if(u>.45)spark(x,y,game.eclipse||game.skill==='breath'?5:3,hue)
 }
 if(m.gap>.02&&d<2.8)ether(head,hy+5,m.gap*(1-S(1.85,2.79,d)),team.locked&&t>=19.6?'#ffcf61':hue,f)
 if(!cleanView&&!d&&t>=10.26&&t<=12.67){
  // Energy runs down the branches to the edge of the platform.
  let arc=S(11.2,12.23,t)*(1-S(12.36,12.6,t))
  for(let j=0;j<2;j++){
    let [u,v]=m.ends[j],sign=j*2-1
    if(arc>.02){
     light(u,v,21+arc*17,hue,.46*arc)
     if(t>12.1){
       const y1=mix(v,155,S(12.1,12.35,t)),x1=mix(u,272+sign*176,S(12.1,12.35,t))
       fissure(u,v,x1,y1,f,j,'#6332ce',4)
       fissure(u,v,x1,y1,f,j,hue,2)
     }
    }
  }
  const a=S(10.26,12.36,t)*(1-S(12.37,12.67,t))
  for(let k of [-1,1]){
   let x=272+k*(255-170*a)
   fissure(x,-48,x-k*29,156,f,k,'#7415bc',5)
   fissure(x,-48,x-k*29,156,f,k,'#ec9aff',2)
   light(x,57,59,'#9921ff',a*.52)
  }
 }
 if(!cleanView&&game.eclipse&&game.changed<game.t&&game.t-game.changed<1.2){
  let a=(game.t-game.changed)/1.2
  for(let k=0;k<4;k++)coil(272,50,17+a*117+k*4,f*2+k,'#ff9d78')
  light(272,50,163,'#ff6e54',.76*(1-a))
 }
 if(d>0){
  if(d>.4&&d<1.35)vfx('shatter',272,59,(d-.4)/.95,2.6)
  if(d>=1.68&&d<2.88)vfx('void-implosion',272,55,(d-1.68)/1.2,2.43)
  if(d>2.56&&d<3.52){
   let c=1-S(2.63,3.52,d)
   spark(272,55,round(30*c),hue);light(272,55,90*c,hue,c)
  }
  if(d>2.48)for(let i=0;i<41;i++){
   let u=(d-2.48)*(1+i%7*.25)
   let x=272+Math.cos(i*2.14)*u*71,y=55+Math.sin(i*2.14)*58*u
   gem(x,y,1+(i%2),i%2?hue:'#ffe099')
  }
 }
 g.restore()
}
function attacks(){
 const t=game.t%25,m=motion(),tm=game.teams[0],f=anim,hue=game.eclipse?'#ff6180':'#5bffe9'
 if(t>=4.08&&t<5.25){
  let marks=tm.marks.slice().sort((a,b)=>a.x-b.x)
  for(let i=0;i<marks.length;i++){
   const q=marks[i],j=i%2,x1=X(q.x),y1=Y(q.y)
   const start=[4.1,4.43,4.65][i],z=(t-start)/(5.25-start)
   const [x0,y0]=motion(start).crowns[j]
   if(z<0)continue
   for(let k=15;k>=0;k--){
    const a=Math.max(0,z-k*.009),x=mix(x0,x1,a)+Math.sin(a*pi)*(j?-25:25),y=mix(y0,y1,a*a)-31*Math.sin(pi*a)
    if(k)gem(x,y,Math.ceil((16-k)/3),k>10?'#793ab0':k>4?'#d363ff':'#ffdc9c')
    else{
     light(x,y,30,'#ac44ff',.66);gem(x,y,9,'#41183f');gem(x,y,7,'#9359bd');gem(x-1,y-2,5,'#ffcca2');spark(x,y,3)
    }
   }
  }
 }
 let when=game.echoFired&&t>=10?10.25:8.75
 if(t>when-.27&&t<when+.47){
  const h=S(when-.26,when,t),b=S(when+.05,when+.47,t)
  let x=m.x,y=m.y+5
  for(let i=0;i<17;i++)if(((i+2+game.round*2)%5<3)===(when===8.75)){
   let tx=X(i),ty=Y(0)
   let dest=mix(x,tx,h),v=mix(y,ty,h)
   fissure(mix(x,tx,b),mix(y,ty,b),dest,v,f,i,'#53197d',7)
   fissure(mix(x,tx,b),mix(y,ty,b),dest,v,f,i,hue,3)
   fissure(mix(x,tx,b),mix(y,ty,b),dest,v,f,i,'#fff5d6',1)
  }
  if(b<.1){light(x,y,45,hue,.86);spark(x,y,15,hue)}
 }
 if(game.skill==='anchor'||game.skill==='open'&&tm.locked&&t<20.42){
  for(let j=0;j<2;j++){
   let k=game.selos[j],x=j?416:128,y=Y(2)
   let [u,v]=m.crowns[j]
   let col=tm.locked?'#ffe690':k===5?'#5cffeb':'#be70e9'
   if(tm.locked){
    fissure(x,y,u,v,f,7+j,'#ffaa65',4)
    fissure(x,y,u,v,f,7+j,'#fffac4',1)
    light(u,v,32,'#ffb447',.7)
   }else for(let n=1;n<=31;n++){
    let a=n/31
    let xx=mix(u,x,a)+Math.sin(a*pi)*17*(j?1:-1)
    let yy=mix(v,y,a)
    gem(xx,yy,3,'#201137');gem(xx,yy,2,n>31-k*6?col:'#9060b4');gem(xx,yy,1,'#12112d')
   }
  }
 }
}

// ───── Carregar: a arena, os efeitos e o modelo, só quando a batalha existe ─────
const abre=src=>new Promise((ok,nao)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>nao(Error('imagem do Varkhun'));i.src=src})
function desempacota(im){
 const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0)
 const px=x.getImageData(0,0,c.width,c.height).data,n=VARKHUN_ARTE.partes.reduce((s,q)=>s+q[1],0),b=i=>px[Math.floor(i/3)*4+i%3]
 const soma=[0,0,0];let parte=0,de=0,raw=new Int16Array(VARKHUN_ARTE.partes[0][1]*5)
 for(let i=0;i<n;i++){
  if(i-de>=VARKHUN_ARTE.partes[parte][1]){campo[VARKHUN_ARTE.partes[parte][0]]=raw;de=i;parte++;raw=new Int16Array(VARKHUN_ARTE.partes[parte][1]*5)}
  const o=(i-de)*5
  for(let k=0;k<3;k++){soma[k]=(soma[k]+b(n*k+i)+b(n*(k+3)+i)*256)&65535;raw[o+k]=soma[k]}
  raw[o+3]=b(n*6+i)|b(n*7+i)<<8;raw[o+4]=b(n*8+i)|b(n*9+i)<<8
 }
 campo[VARKHUN_ARTE.partes[parte][0]]=raw
}
function carrega(){
 LateralCenas.carrega('varkhun')
 return pedido??=(async()=>{
  await Promise.all(Object.entries(VARKHUN_ARTE.fx).map(async([k,f])=>{imgs[k]=await abre(f.src)}))
  desempacota(await abre(VARKHUN_ARTE.modelo));pronto=true
 })().catch(e=>{pedido=null;throw e})
}
// Quanto custa um quadro decide quantos por segundo: até 30 no computador; no celular, só o que ele aguenta, para a luta não travar.
let quadro=null,q2=null,feitoEm=-1,custo=8,recuo=0
// `anda`: quanto a câmera saiu do meio da arena.
function fundo(t,anda=0){
 if(!quadro){quadro=document.createElement('canvas');quadro.width=LARG+2*LADO;quadro.height=ALTO;q2=quadro.getContext('2d')}
 const passo=lim(custo*4.5,33,160)
 if(!pronto||performance.now()-feitoEm<passo)return quadro
 const t0=performance.now();feitoEm=t0;anim=t;g=q2;g.imageSmoothingEnabled=false;recuo=Math.round(lim(anda*.15,-24,24));g.save();g.translate(LADO,48)
 try{boss()}finally{g.restore()}
 custo+=(performance.now()-t0-custo)*.2
 return quadro
}
// No chão: o que ele lança. `c` já está com a origem no canto do desenho dele.
function ataques(c,t){if(!pronto)return;g=c;anim=t;g.imageSmoothingEnabled=false;attacks()}
function efeito(c,id,x,y,u,z){g=c;vfx(id,x,y,u,z)}
function com(c,fn){g=c;fn({box,line,gem,light,spark,coil,fissure})}
return {estado:game,carrega,pronto:()=>pronto&&!!LateralCenas.imagem('varkhun','horizonte'),recuo:()=>recuo,LADO,fundo,ataques,efeito,com,pose:()=>motion(),custo:()=>custo,X,Y,S}
})();
