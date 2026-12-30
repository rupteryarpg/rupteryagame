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
 let k=clamp((u-.15)*1.31,0,1),w=27*k,h=(12+3*Math.sin(4*frame))*k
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
function sky(){
 g.drawImage(imgs.scene,0,-48,544,354)
 box(0,-48,544,204,game.eclipse?'#39052255':'#08092251')
 for(let j=0;j<97;j++){
  let x=j*79%543,y=100-(j*129+anim*3)%144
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
 const m=motion(),t=game.t%25,d=game.death||0,team=firstSeal(),f=anim
 const hue=game.eclipse?'#ff5c73':'#42ffdf'
 sky()
 g.save();g.beginPath();g.rect(0,-48,544,204);g.clip()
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
   let k=counts(team)[j]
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
