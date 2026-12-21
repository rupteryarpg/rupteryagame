// Title screen. Draw every layer on a low-resolution grid. No filtered sprites.
function makeSky(canvas, logo) {
  const g = canvas.getContext('2d', {alpha:false})
  const {floor,round,min,max,abs,sin,cos,PI}=Math
  const quiet=matchMedia('(prefers-reduced-motion: reduce)')
  const sky=document.createElement('canvas')
  const c=sky.getContext('2d')
  let w,h,mid,seed=3117,scale,base,front,stage=false,stars=[],falls=[],effects=[],loop=0,prev=-1
  const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
  const dice=n=>floor(rand()*n)
  const rect=(x,y,b,d,t,ctx=c)=>{ctx.fillStyle=t;ctx.fillRect(round(x),round(y),round(b),round(d))}
  function line(x,y,u,v,t,ctx=c) {
    const n=max(1,Math.ceil(max(abs(x-u),abs(y-v))))
    for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,1,1,t,ctx)
  }
  function oval(x,y,rx,ry,t) {
    ry=max(1,round(ry))
    for(let j=-ry;j<=ry;j++){
      const r=round(rx*Math.sqrt(1-(j/ry)**2))
      rect(x-r,y+j,r*2+1,1,t)
    }
  }
  function mix(a,b,k){
    const v=[16,8,0].map(n=>round(((a>>n)&255)*(1-k)+((b>>n)&255)*k))
    return 'rgb('+v.join(',')+')'
  }
  function title() {
    // Original bitmap lettering, including stepped serifs and hammered gold edges.
    const f=logo.getContext('2d'),mask=document.createElement('canvas')
    mask.width=logo.width;mask.height=logo.height
    const m=mask.getContext('2d')
    const letters={
      R:['ffffc','3c01e','3c00f','3c00f','3c00f','3c01e','3fffc','3df00','3cf80','3c7c0','3c3e0','3c1f0','3c0f8','3c07c','ff03f'],
      U:['ff0ff','3c03c','3c03c','3c03c','3c03c','3c03c','3c03c','3c03c','3c03c','3c03c','3c03c','3c03c','1e078','0fff0','03fc0'],
      P:['ffffc','3c01e','3c00f','3c00f','3c00f','3c00f','3c01e','3fffc','3c000','3c000','3c000','3c000','3c000','3c000','ff000'],
      T:['fffff','fffff','c0f03','80f01','00f00','00f00','00f00','00f00','00f00','00f00','00f00','00f00','00f00','00f00','03fc0'],
      E:['ffffe','3fffe','3c006','3c002','3c000','3c080','3c180','3ff80','3c180','3c080','3c000','3c001','3c003','3ffff','fffff'],
      Y:['ff0ff','3c03c','1e078','1e078','0f0f0','078f0','03de0','03fc0','01f80','00f00','00f00','00f00','00f00','00f00','03fc0'],
      A:['00f00','00f00','01f80','01f80','03fc0','03bc0','079e0','071e0','0e0f0','0fff0','1fff8','1c078','3803c','3803c','fe07f']
    }
    const offsets=[6,36,61,86,111,136,161,181]
    for(const [i,ch] of [...'RUPTERYA'].entries()){
      const cap=i===0||i===7,W=cap?29:22,H=cap?33:26
      for(let y=0;y<H;y++){
        const bits=parseInt(letters[ch][floor(y*15/H)],16)
        for(let x=0;x<W;x++)if(bits&(1<<(19-floor(x*20/W))))m.fillRect(offsets[i]+x,round(22-H/2)+y,1,1)
      }
    }
    const pix=m.getImageData(0,0,216,49).data
    const ink=(x,y)=>pix[(216*y+x)*4+3]
    for(let y=1;y<46;y++)for(let x=2;x<214;x++){
      if(!ink(x,y))continue
      rect(x-2,y-2,5,9,'#090b23',f)
    }
    for(let y=1;y<46;y++)for(let x=2;x<214;x++){
      if(ink(x,y)){rect(x-1,y+1,3,4,'#4b232c',f);rect(x-1,y-1,3,4,'#873d27',f)}
    }
    for(let y=1;y<46;y++)for(let x=2;x<214;x++){
      if(!ink(x,y))continue
      const top=!ink(x,y-1),bottom=!ink(x,y+1),right=!ink(x+1,y),left=!ink(x-1,y)
      const shade=y<13?'#fff4b4':y<18?'#ffe68d':y<21?'#ffd16b':y<24?'#e89038':y<29?'#f3a740':'#ffc85e'
      const t=top?'#fffce1':bottom?'#af5428':left?'#fff1a1':right?'#bc632a':shade
      rect(x,y,1,1,t,f)
    }
    for(const [x,y] of [[11,6],[77,9],[112,9],[151,20],[196,7],[50,34]]){
      rect(x-3,y,7,1,'#fffbd1',f);rect(x,y-3,1,7,'#fffbd1',f);rect(x-1,y-1,3,3,'#fff',f)
    }
  }
  title()
  // The editor owns the atlas. Use exactly the same decor as the maps.
  function prop(id,x,y,z=1,flip=false,ctx=c) {
    if(!stage)return
    ctx.save();ctx.translate(round(x),round(y));ctx.scale(z,z)
    window.RPKit.decor(ctx,id,0,0,flip)
    ctx.restore()
  }
  function clouds(x,y,r,palette) {
    const row=[]
    for(let i=0;i<14;i++){
      const a=(i-7)*r*.26
      row.push([x+a,y+abs(a)*.2,r*(.25+rand()*.5)])
    }
    for(let l=0;l<3;l++)for(const [u,v,s] of row)
      oval(u,v+l*2,s*1.32,s*.76,palette[l])
    for(let j=0;j<6;j++)rect(x-r*(rand()+.5),y+dice(8),dice(r*2)+1,1,palette[1])
  }
  function streak(x,y,u,v,t) {
    const n=10,points=[]
    for(let j=0;j<=n;j++)points.push([x+(u-x)*j/n,y+(v-y)*j/n+(j&&j<n?dice(7)-3:0)])
    for(let j=0;j<n;j++)line(...points[j],...points[j+1],t)
  }
  function skybox(){
    const blue=[0x0b112d,0x102151,0x1a4079,0x246ba3,0x3798c4,0x72cbdb,0xffd995,0x5b5386]
    const red=[0x150d2a,0x261333,0x52183f,0x882343,0xc4383b,0xf96635,0xffcc72,0x954665]
    for(let y=0;y<h;y++){
      const k=min(6.99,7*y/(h*.86)),i=floor(k),b=k-i
      const grad=c.createLinearGradient(0,0,w,0)
      const left=mix(blue[i],blue[i+1],b),right=mix(red[i],red[i+1],b)
      grad.addColorStop(.03,left);grad.addColorStop(.49,mix(0x101437,0xe78168,max(0,(k-2.4)/5)))
      grad.addColorStop(.97,right);rect(0,y,w,1,grad)
    }
    for(let i=0;i<w*1.06;i++){
      const x=dice(w),y=dice(h*.64),bright=x<mid?'#91efff':'#ffb292'
      if(i%17===0)stars.push([x,y,i])
      else rect(x,y,1,1,i%7?'#ffe5ec4a':bright)
    }
    const light=round(h*.69)
    oval(mid,light,w*.22,9,'#ffa867');oval(mid,light,w*.158,5,'#ffd485');oval(mid,light,w*.066,3,'#fff2c3')
    for(const side of [-1,1]){
      const d=side>0
      const mx=mid+side*w*.35, my=base-79*scale
      const color=d?'#ff613b':'#9bedfa'
      oval(mx,my,37*scale,37*scale,d?'#ff64351c':'#a9fffa20')
      oval(mx,my,32*scale,32*scale,d?'#ff82502b':'#a9fffa28')
      oval(mx,my,28*scale,28*scale,d?'#fc4c30':color)
      oval(mx,my-1,26*scale,26*scale,d?'#ff983b':'#d6ffff')
      if(d)oval(mx+3*scale,my-3*scale,24*scale,24*scale,'#36122e')
      else oval(mx+8*scale,my-6*scale,24*scale,24*scale,'#193e76')
      for(let i=0;i<24;i++){
        let x=mx+(dice(110)-55)*scale,y=my+(dice(48)-20)*scale
        rect(x,y,dice(18)+3,1,d?'#ff69784a':'#72cdff57')
      }
      const far=d?['#fa6140','#bf3345','#85233f']:['#7cdafa','#4da1e0','#3166a6']
      for(let j=0;j<8;j++)clouds(mid+side*(w*.22+dice(w*.33)),base-scale*(4+dice(51)),(5+dice(13))*scale,far)
      for(let layer=0;layer<3;layer++){
        const tint=d?['#a9374c','#742444','#4e183a'][layer]:['#4675b4','#374f8c','#292e66'][layer]
        let height=0
        for(let i=0;i<=w/2;i++){
          const x=mid+side*i,amt=i/mid
          height=max(-6,min(9,height+dice(5)-2))
          const peak=.4+.45*sin(i*.089+layer*2)+.2*sin(i*.366+1)
          const y=light+6+layer*12-amt*scale*(64*peak+14+height)
          rect(x,y,1,h-y,tint)
          if(rand()<.2)rect(x,y,1,dice(6),d?'#ff864455':'#c3feff66')
        }
      }
      for(let j=0;j<7;j++){
        const x=mid+side*(w*(.065+j*.071)+dice(6)),y=light+6+dice(11)
        clouds(x,y,10+dice(10),d?['#ff995e','#f65948','#a92f4d']:['#fde9b7','#9addf4','#4f8dd5'])
      }
      for(let i=0;i<3;i++)streak(mid+side*(i+1)*w*.053,base+10+i*4,mid,light-1+i*2,d?'#ffce68':'#cfffff')
    }
  }
  function rift(){
    const u=round(h*.69)
    for(let j=0;j<9;j++) {
      const x1=mid+(dice(40)-20)*scale
      const x2=mid+(dice(75)-38)*scale
      streak(x2,u-10-dice(20),x1,u-6,'#fff2b244')
    }
    for(let j=0;j<25;j++){
      const t=j/25, y=u-j*1.2;
      const w=round(11*(1-t)**3)
      rect(mid-w,y,w*2+1,2,j<10?'#fff3a5':'#ffeda7aa')
      if(j<12)rect(mid-round(w/2),y,w+1,1,'#fffee8')
    }
    rect(mid-10,u-9,21,1,'#fff8b4');rect(mid-3,u-9,6,1,'#ffffff')
  }
  function citadel(x,y,z){
    const block=(u,v,l,k,t)=>rect(x+u*z,y+v*z,max(l*z,1),max(k*z,1),t)
    function tower(u,b,tw,th){
      const top=-b-th,edge=u-tw/2
      block(edge,top,tw,th,'#1b112e')
      block(edge,top,tw*.38,th,'#401a39')
      block(edge,top,1,th,'#a43944')
      for(let j=0;j<tw*1.85;j++){
        const width=max(1,tw*(1-j/(tw*1.85))*.63)
        block(u-width,top-j,width*2,1.2,'#160e2a')
        block(u-width,top-j,width*.58,1.2,'#55203f')
      }
      block(u,top-tw*1.85-5,1,7,'#130d27')
      block(edge-1,top,tw+2,2,'#7b2d46')
      for(let i=0;i<2;i++)for(let j=0;j<floor(th/10);j++){
        const left=edge+tw*(i?.63:.23)
        block(left,top+4+j*10,1.7,4,j%3===2?'#ab3c3a':'#f85c27')
        if(j%3!==2)block(left,top+5+j*10,1,2,'#ffcf57')
      }
    }
    for(const t of [[-54,0,9,23],[-43,0,10,37],[-35,0,8,30],[49,0,13,28],[39,0,12,43],[24,0,9,56],[-26,0,13,50],[0,1,18,59],[-13,0,11,45],[13,0,11,46]])tower(...t)
    block(-40,-18,80,19,'#26142e')
    for(let i=-40;i<40;i+=4)block(i,-21,2,4,'#210d23')
    for(let i=-37;i<40;i+=5)block(i,-12,1,7,'#ed472a')
    prop('deathArch',x,y+2*z,.52*z)
  }
  function island(x,y,r,hot,small=false) {
    const pal=hot?['#22132e','#411a36','#67233b','#9d333c','#de4a32','#ff9430']:['#171e42','#26345e','#3b5281','#627ca0','#328682','#91d877']
    for(let i=-r;i<=r;i++){
      const ratio=abs(i)/r
      const depth=r*(1-ratio*.72)*(.83+.16*cos(i*.43)+.09*sin(i*1.4)) +dice(3)
      const u=x+i
      const shade=floor(1.5+sin(i*.4)*.9+sin(i*.15)+rand()*.42)
      rect(u,y,1,depth,pal[0])
      rect(u,y,1,depth*.8,pal[max(0,min(shade,3))])
      rect(u,y,1,dice(5)+1,pal[3])
      const lip=dice(3)
      rect(u,y-lip,1,dice(4)+lip,pal[4])
      rect(u,y-lip,1,1,pal[5])
      if(i%7===0&&rand()>.35)rect(u,y+depth+3+dice(9),2,3,pal[1])
    }
    if(small)return
    for(const n of [-1,1]){
      const a=round(x+n*r*(hot?.63:.69))
      const wide=max(4,floor(r*.14))
      rect(a-wide/2,y-1,wide,2,hot?'#ffde51':'#dbffff')
      falls.push([round(a-wide/2),y,wide,hot])
    }
    if(hot){
      citadel(x,y,scale)
      prop('curse_Rock_eyes_shadow1_1',x-r*.7,y+3,.34*scale)
      prop('curse_Jaws_plant_shadow1_1',x+r*.76,y+1,.29*scale)
    }else{
      prop('olColumn',x-r*.87,y,.48*scale)
      prop('olColumn',x+r*.86,y,.37*scale)
      prop('olTemple',x,y,.39*scale)
      prop('fly_Tree1_1',x-r*.73,y+1,.37*scale)
      prop('fly_Trees3_2',x+r*.76,y+1,.32*scale)
      prop('olBroken',x+r*.59,y+1,.44*scale)
    }
  }
  function ledge(){
    const y=front
    for(let i=0;i<24;i++){
      const u=dice(w),v=y+5+dice(24)
      clouds(u,v,13+dice(22),u<mid?['#518bcc','#375c9b','#2e3875']:['#cc4145','#8a3350','#632350'])
    }
    for(const n of [-1,1]){
      const hot=n>0,x=mid+n*(w*.44)
      for(let i=0;i<w*.45;i+=6){
        const u=mid+n*(w*.18+i)
        const peak=y+9-Math.pow(i/w,1.3)*h*.32+dice(8)
        rect(u-3,peak,9,h,hot?'#241127':'#142141')
        rect(u-3,peak,7,3,hot?'#652239':'#305078')
        rect(u-2,peak,4,1,hot?'#e5572a':'#5ca9be')
      }
      for(let i=round(w*.259);i<mid;i++){
        const u=mid+n*i
        const v=y+7-floor((i/w-.26)*34)-floor(1.6*cos(i*.42)+.9*cos(i*.9))
        rect(u,v,1,h-v,hot?'#21142c':'#102041')
        rect(u,v,1,2,hot?'#923239':'#316593')
        if(i%5===0||i%3===0)rect(u,v-1,1,1,hot?'#ff7940':'#69abd2')
      }
      prop(hot?'curse_Jaws_plant_shadow1_1':'fly_Tree1_1',x,y+4,.55*scale,hot)
      prop(hot?'curse_Rock_eyes_shadow1_1':'olBroken',mid+n*w*.34,y+6,.65*scale)
    }
    // Ruined stone overlook with individual slabs and two opposing rim lights.
    let start=round(min(38,w*.144))
    for(let j=0;j<h-y+7;j++){
      const b=start+floor(j*.55)+floor(j/5)*3
      rect(mid-b,y+j,b*2,1,j%7===6?'#241e37':'#504057')
      for(let i=-b;i<b;i++){
        const t=(i+floor(j/7)*9+510)%17
        if(t===0||j%7===6)rect(mid+i,y+j,1,1,'#19172e')
        else if(j%7===0)rect(mid+i,y+j,1,1,i<0?'#859eb6':'#c88374')
        else if(rand()<.23)rect(mid+i,y+j,1,1,rand()<.5?'#393253':'#5b4a5e')
      }
      rect(mid-b,y+j,2,1,'#65ceeb');rect(mid+b,y+j,2,1,'#ff7540')
    }
    // Shaded chunks of cliff on the two sides of the lookout
    for(const n of [-1,1]){
      let drift=0
      const cool=n<0
      const tones=cool?['#0c1025','#141e3d','#223459','#2f577d','#5c98ba']:['#150e23','#25152d','#431a32','#67213b','#cb4332']
      for(let k=0;k<2;k++){
        let i=0
        while(i<mid-start-11){
          const chunk=dice(8)+5, top=front+5+round((1-(i/mid))*11)+dice(6)+k*10+round(cos(i*.1)*2)
          const dy=dice(3)-1
          for(let j=0;j<chunk;j++){
            const x=n<0?i+j:w-1-i-j
            const y=top+round(dy*j*.4)+floor(abs(j-chunk/2)*.35)
            const hh=dice(4)+2
            rect(x,y,1,h-y,tones[0])
            rect(x,y,1,hh+3,tones[k?1:2])
            rect(x,y,1,1,tones[k?2:4])
            if(j===chunk-1)rect(x,y,1,hh+5,tones[0])
            else if(j%4===0)rect(x,y+1,1,dice(2)+1,tones[3])
          }
          i+=chunk-1
        }
      }
    }
    oval(mid,y+6,18,3,'#1d182fc9')
  }
  function resize(){
    if(!canvas.clientWidth||!canvas.clientHeight)return
    const ratio=canvas.clientWidth/canvas.clientHeight
    h=round(min(470,max(250,228/ratio))); w=2*round(h*ratio/2);mid=w/2
    canvas.width=sky.width=w;canvas.height=sky.height=h
    g.imageSmoothingEnabled=c.imageSmoothingEnabled=false
    seed=51492;scale=min(1.18,w/465)
    base=round(h*(ratio<.95?.595:.555));front=round(h*.874)
    stars=[];falls=[];effects=[]
    skybox();rift()
    for(const n of [-1,1]){
      const hot=n>0
      const x=round(w*(hot?.826:.174))
      island(x,base,round(scale*73),hot)
      island(round(mid+n*w*.212),base+round(26*scale),round(scale*13),hot,true)
      island(round(mid+n*w*.392),base+round(44*scale),round(scale*21),hot,true)
      for(let i=0;i<78;i++)effects.push([dice(w*.47)*n,dice(h*.5),i])
    }
    ledge()
    prev=-1;paint(0)
  }
  function paint(ms){
    const tick=quiet.matches?0:floor(ms/90)
    if(tick===prev)return
    prev=tick;g.drawImage(sky,0,0)
    for(const [x,y,i] of stars){
      const phase=(tick+i*2)%43
      if(phase<5){rect(x-1,y,3,1,'#ffdca9',g);rect(x,y-2,1,5,'#fff5cb',g)}
      else rect(x,y,1,1,phase<21?'#fffce3':'#acd2ff8c',g)
    }
    for(const [x,y,size,hot]of falls){
      const ramp=hot?['#9a263e','#e54422','#fd8023','#ffd94f']:['#1a669f','#25aada','#5fe3ee','#d3ffff']
      for(let i=0;i<size;i++){
        const dy=round((abs(x-mid)>w*.37?33:57)*scale+(i*13%7)+sin(i*3)*3)
        const drift=(tick*(hot?1:3)+i*47)%dy
        rect(x+i,y+1,1,dy,ramp[(i*7%5)%3],g)
        rect(x+i,y+1,1,(i*17%7)+3,ramp[3],g)
        rect(x+i,y+drift,1,min(6,dy-drift),ramp[2+i%2],g)
        rect(x+i,y+dy,1,4,ramp[1]+'6e',g)
      }
    }
    for(const [dx,dy,i]of effects){
      const x=mid+dx+3*sin((dy+tick)*.14),y=front+16-(dy+tick*(.4+(i%8)*.1))%(h*.48)
      if(abs(dx)<18||i%11===tick%11)continue
      rect(x,y,1,i%5===0?2:1,dx>0?['#ffcf5d','#ff763c','#ffa45a'][i%3]:['#9aeffc','#8bcbfc','#e7fdff'][i%3],g)
    }
    if(stage)drawCharacter(g,'knight',mid,front+6,round(min(44,h*.153)),ms)
  }
  function frame(ms){
    loop=0
    if(!canvas.clientWidth||document.hidden||dialog.open)return
    if(canvas.getBoundingClientRect().bottom>0)paint(ms)
    if(!quiet.matches)loop=requestAnimationFrame(frame)
  }
  const run=()=>{if(!loop)loop=requestAnimationFrame(frame)}
  const observe=new ResizeObserver(()=>{resize();run()});observe.observe(canvas)
  document.addEventListener('visibilitychange',run)
  quiet.addEventListener('change',run)
  resize();run()
  return {ready(){stage=true;resize();run()},run}
}
