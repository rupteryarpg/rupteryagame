// A local coordinate system for each bone. Projection happens after composition.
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
  for(const [key,enc] of Object.entries(asset.field.packed)){
   const b=atob(enc),a=new Uint8Array(b.length)
   for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i)
   const raw=new Int16Array(a.buffer),dst=new Float32Array(raw.length/5*8)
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
  for(const c of asset.field.pal){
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
