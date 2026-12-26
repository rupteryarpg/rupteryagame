// Sprite do Arqueiro. Origem no chão, eixo de apoio no centro da célula.
const {sin,cos,PI,round:R,hypot,max,min,sqrt,abs}=Math
const {tela,W,H,ax,foot}=require('./pixel.cjs')
const {pose,ponto}=require('./gestos.cjs')
const queda=require('./queda.cjs')
const P={
 E:"0c3837",F:"155641",G:"217c51",J:"48a660",K:"88c65a",D:"cb4726",A:"90271f",L:"5b1b28",C:"f86731",I:"007767",U:"17c58a",R:"ffe1a7",M:"ca7539",X:"9c4f28",
 'w':'ffffff','i':'c7cfdd','s':'92a1b9','m':'657392','p':'424c6e','u':'2a2f4e','n':'1b1e2e',
 'q':'b4b4b4','a':'f6ca9f','b':'e69c69','c':'bf6f4a','d':'8a4836','r':'5d2c28','l':'391f21',
 'Y':'fff1a8','y':'ffdf74','g':'ffc825','o':'ffa214','O':'ed7614','h':'ac611d','H':'7d3a20',
 'V':'0069aa','B':'0098dc','Z':'00cdf9','T':'164664','v':'177492','t':'1f95a6','z':'58d1ce',
 '@':'11151e','#':'23170f','%':'241110','&':'35240d','!':'19202c'
}
const plus=([x,y],u,v)=>[x+u,y+v]
// Em cada posição, o punho esquerdo determina o centro do arco.
// A mão direita leva a flecha da aljava à corda e recua ao soltar.
function rig(state,i){
 const moving=state==='walk',cast=state==='action',t=2*PI*i/(moving?16:24)
 const lift=cast?[0,0,0,0,1,2,3,4,4,4,5,6,7,8,8,8,8,8,7,6,4,2,1,0][i]:0
 const y=moving?[0,0,1,1,2,2,1,1][i%8]:cast?[1,1,1,2,2,2,2,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1][i]:1+Number(i>=7&&i<18)
 const x=moving?0:cast?-1+R(lift/8):-1
 const neck=[x+2,y-23],head=plus(neck,2,-5),hips=[0,-14+R(y*.65)]
 function leg(k){
   const j=(i+4+8*k)%16,lane=k?2:-2,hip=[lane,hips[1]]
   let sx=lane+(k?1:-1)*(3+R(lift*.3)),sy=-1
   if(moving){
    sx=lane+[6,5,3,2,0,-1,-3,-5,-6,-7,-6,-5,-3,0,3,5][j]+(k?1:-1)
    sy-=[0,0,0,0,0,0,0,0,0,1,2,4,4,4,3,1][j]
   }
   const sole=[sx,sy],toe=moving&&j>=7&&j<12,heel=moving&&(j===15||j===0)
   const ankle=plus(sole,toe?0:-1,-3)
   const knee=[R((lane+ankle[0])/2+(moving?[2,2,2,1,1,1,1,1,1,1,1,1,2,3,3,2][j]:1)),R(-9+y*.55+(sy+1)*.67)]
   return {hip,knee,ankle,sole,heel,toe}
 }
 const legs=[leg(0),leg(1)]
 const swing=moving?sin(t+.54):0
 const nearShoulder=[x-4+R(swing),-22+y],farShoulder=[x+5,-22+y]
 let hand=[16-R(swing),-17+y-R(lift*.875)+R(.55*cos(t)*Number(moving))]
 let free=[x-7+R(4*swing),-12+y-R(1.5*swing*swing+swing)]
 if(cast){
   hand=[16+R(lift*.125),-16-R(lift*.9)]
   free=[[-8,-10],[-9,-11],[-10,-14],[-11,-18],[-11,-22],[-10,-25],[-8,-26],[-4,-24],[1,-21],[6,-20],[10,-21],[9,-21],[7,-22],[4,-23],[2,-23],[1,-23],[1,-23],[-2,-23],[-4,-22],[-6,-20],[-7,-17],[-8,-14],[-8,-11],[-8,-10]][i]
 }
 function elbow(a,b,far){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy)
  const h=min(far?2.6:2.7,sqrt(max(0,(far?6.6:6.05)**2-.25*d*d)))
  return [R(a[0]+.5*dx-dy*h/d),R(a[1]+.5*dy+dx*h/d)]
 }
 let nearElbow=elbow(nearShoulder,free,false),farElbow=elbow(farShoulder,hand,true)
 if(cast)nearElbow=[[-10,-16],[-11,-16],[-12,-17],[-12,-17],[-12,-17],[-12,-19],[-11,-20],[-10,-19],[-6,-17],[-1,-17],[3,-19],[2,-20],[0,-21],[-3,-22],[-5,-22],[-6,-22],[-6,-22],[-8,-23],[-10,-22],[-11,-20],[-11,-17],[-11,-16],[-10,-16],[-10,-16]][i]
 const angle=moving?R(.85*cos(t+.55)):0
 const bent=cast&&i>=10&&i<17
 const tension=bent?R((hand[0]-free[0]-4)/4):0
 const top=plus(hand,-2+angle-tension,-11+R(tension/2))
 const end=plus(hand,(moving?0:-1)-angle-tension,10-R(tension/2))
 const string=bent?free:plus(hand,moving?-1:-2,0)
 return {x,y,t,lift,swing,head,neck,hips,legs,hand,free,nearShoulder,nearElbow,farShoulder,farElbow,top,end,string}
}
function frame(state,i){
 const q=pose(rig,true,state,i),{x:X,y:Y,t,lift,swing,legs,nearShoulder,nearElbow,farShoulder,farElbow,hand,free}=q
 const moving=state==='walk'||state==='start'||state.startsWith('out_'),cast=state==='attack'||state==='alto',blink=q.close||state==='idle'&&i===20
 const {out,p,tile,line,borda}=tela(P,state,i)
 if(state==='death'&&i>=6){
  queda({p,tile,line},true,i)
  borda()
  return {out,points:q}
 }
 function boot({hip,knee,ankle,sole:[a,b],heel,toe},far){
  line(hip,knee,far?'nuupp':'uppmm')
  line(knee,ankle,far?'nupp':'uppm')
  const shade=far?{g:'M',M:'X',X:'d',d:'r',r:'l',c:'d'}:{}
  if(toe)tile(a-2,b-5,['.XMMg','.rXd.','rdd..','rdc..','.dXM.','..rd.'],shade)
  else if(heel)tile(a-3,b-5,['.XMMg','.rXd.','.rdM.','rdXMc','rddXd','rrr..'],shade)
  else tile(a-3,b-5,['dXMMg','rdXX.','.rdX.','.rdX.','rdXMc','rrddd'],shade)
 }
 function scarf(){
  for(let j of [1,0]){
   let len=(moving?19:15)-j*2
   let last=[X,Y-22]
   for(let h=1;h<=len;h++){
    const v=h/len
    const a=X-h,b=Y-22+R(v*((moving?2:6)+j*5-lift*.37)+sin(t*(moving?2:1)-.38*h+.7*j)*v*1.8)
    line(last,[a,b],h===len?'A':j?'DAA':'CDDA')
    last=[a,b]
   }
  }
 }
 scarf()
 // Aljava e empenagem atrás do ombro.
 tile(X-12,Y-30,[
 '...wi....',
 'w..iwi...',
 'iw..is...',
 '.wi..r...',
 '..sr..r..',
 '...r.MgX.',
 '...MggXd.',
 '..XMMddr.',
 '...Xdrdr.',
 '...rdXXdr',
 '....rdXXd',
 '....lrdXd',
 '.....lrdX',
 '......lrd'])
 boot(legs[1],true)
 boot(legs[0],false)
 // A corda fica no plano distante e passa atrás do rosto em plena tensão.
 line(q.top,q.string,'s');line(q.end,q.string,'i')
 function arm(s,e,h,far){
  line(s,e,k=>k<.7?(far?'EFFG':'FGGJ'):'siwi')
  line(e,h,k=>k<.26?(far?'mssi':'siww'):k<.76?(far?'rrdd':'rdXM'):k<.90?'dMg':'cb')
 }
 arm(farShoulder,farElbow,hand,true)
 tile(X+4,Y-23,['.GG.','GJJG','FGGF','MggX','..i.'])
 // O eixo do cinto e a ponta do casaco acompanham as duas pernas.
 for(let j=0;j<6;j++){
   let k=R(j/5*(legs[0].knee[0]+1)*.55)
   let z=X-5-R(j*.42)+k
   let end=X+4+R(j*.3)+R(j/5*(legs[1].knee[0]-3)*.5)
   let center=X+2+R(swing*.7)
   for(let h=z;h<=end;h++){
    if(j>2&&abs(h-center)<=.5*(j-3))continue
    let c=h<z+2?'E':h<z+4?'F':h<center-1?'G':h===center?'F':h===center+1?'E':'F'
    if(j===5)c=h<=z+2?'X':'M'
    if(h===center-1&&j>1)c='g'
    if(j===4&&h===end)c='g'
    p(h,Y-15+j,c)
   }
 }
 tile(X-5,Y-23,[
 '..FFGJGGGF.',
 '.FFGGJJJGF.',
 '.FFGGJJGgdr',
 '.EFGGGGgMdr',
 '.EEFGGgXrF.',
 '..EFgMXrGF.',
 '..EgMXrGFF.',
 '..MXdrGFFE.',
 '.drdrMygdr.',
 '.lrrrModrr.'])
 tile(X-4,Y-25,[
 '...ADDDDDD.',
 '.ADCCCDDDDA',
 'ADDDDDDDDAA',
 '.AAADDDDDA.',
 '....LAAAL..'])
 // Capuz, franja e olhos compartilham a origem do pescoço.
 function face(){
   const tail=R(sin(t*(moving?2:1)-.8)*.9)
   tile(X-8,Y-34+tail,['.....GGF','...FGGFF','..FGGFE.','.FGFE...','FFE.....','E.......'])
   tile(X-4,Y-35,[
   '....GGGGG....',
   '..GGJJJJGGG..',
   '..GJJGGJJGGG.',
   'FGGGGFFGGJKJF',
   'FGGFFGEDDCCDG',
   'EGFFEDCDDDbAE',
   'EFFEADAcbbbcE',
   '.EFEADqIccIb.',
   '..FEADwUabUb.',
   '..EEDcbaaba..',
   '...EArcbaab..',
   '....ELcab....'])
   tile(X-6,Y-29,['ab...','bab..','.cbab','..cc.'])
   if(blink)tile(X+2,Y-28,['babbc','ccaac'])
 }
 face()
 let shoot=cast&&i>=3&&i<=18
 if(!shoot)arm(nearShoulder,nearElbow,free,false)
 tile(nearShoulder[0]-3,Y-24,['..GGGG.','..GJJGG','GGGGGGF','FGGGGFE','MgggFE.','.MXM...'])
 if(shoot)arm(nearShoulder,nearElbow,free,false)
 const [a,b]=hand,[u,v]=free
 function bow(){
  const rot=q.angulo||0
  const v=p=>ponto(hand,[p[0]-a,p[1]-b],rot)
  const h=ponto(hand,[q.top[0]-a,q.top[1]-b],-rot),l=ponto(hand,[q.end[0]-a,q.end[1]-b],-rot)
  for(let [point,sign] of [[h,-1],[l,1]]){
    const [X,Y]=point
    const arc=[point,[X-1,Y-sign],[X,Y-2*sign],[a+2,b+6*sign],[a+2,b+4*sign],[a,b+1*sign]]
    for(let j=1;j<arc.length;j++)line(v(arc[j-1]),v(arc[j]),j===1?'gy':j===4?'Mgo':j===3?'Mog':'Xo')
    p(...v([X,Y]),'y');p(...v([X+1,Y]),'g')
  }
  line(v([a,b-2]),v([a,b+2]),'rdX')
 }
 bow()
 if(cast&&i>=6&&i<=16){
  // A haste desliza por cima do indicador e a cauda fica na mão de tração.
  const n=u,dy=i<10?[15,12,8,3][i-6]:0
  const tip=ponto([n,v],[R(sqrt(361-dy*dy)),dy],i>=10?q.angulo||0:0)
  q.ponta=[tip[0]+1,tip[1]]
  line([n,v],tip,'R')
  tile(n-2,v-1,['ii','rd','wi'])
  tile(tip[0]-1,tip[1]-1,['si.','sww','si.'])
 }
 tile(a-1,b-1,['baa','abc','cbb'])
 tile(u-1,v-1,['.ba','baa','cb.'])
 borda()
 return {out,points:q}
}
module.exports={frame,rig,P,W,H,ax,foot}
