// Sprite da Clériga. Origem no chão, eixo de apoio no centro da célula.
const {sin,cos,PI,round:R,hypot,max,min,sqrt,abs}=Math
const {tela,W,H,ax,foot}=require('./pixel.cjs')
const {pose,ponto}=require('./gestos.cjs')
const bota=require('./botas.cjs')
const queda=require('./queda.cjs')
const P={
 'w':'ffffff','i':'c7cfdd','s':'92a1b9','m':'657392','p':'424c6e','u':'2a2f4e','n':'1b1e2e',
 'q':'b4b4b4','a':'f6ca9f','b':'e69c69','c':'bf6f4a','d':'8a4836','r':'5d2c28','l':'391f21',
 'Y':'fff1a8','y':'ffdf74','g':'ffc825','o':'ffa214','O':'ed7614','h':'ac611d','H':'7d3a20',
 'V':'0069aa','B':'0098dc','Z':'00cdf9','T':'164664','v':'177492','t':'1f95a6','z':'58d1ce',
 '@':'11151e','#':'23170f','%':'241110','&':'35240d','!':'19202c'
}
const plus=([x,y],u,v)=>[x+u,y+v]
function rig(state,i){
 const moving=state==='walk',cast=state==='action',t=2*PI*i/(state==='idle'?24:16)
 const castY=[0,1,1,2,2,1,0,-1,-1,-1,-1,0,0,0,0,0]
 const lift=cast?[0,0,1,2,3,4,6,7,8,8,8,7,5,3,1,0][i]:0
 const y=moving?[1,0,0,0,0,1,1,1][i%8]:cast?castY[i]:Number(i>=8&&i<18)
 const x=cast?R(lift*.14):0
 const neck=[x+2,y-24],head=plus(neck,1,-6),hips=[0,-15+y]
 // Três quartos. Cada perna tem a própria pista, com apoios separados em profundidade.
 function leg(k){
  let j=(i+4+8*k)%16
  const lane=k?2:-1,hip=[lane,-15+y]
  let sx=lane+(k?4:-5),sy=-1
  if(moving){
   const path=[6,4.5,3,1.5,0,-1.5,-3,-4.5,-6,-6.5,-6,-4.5,-2,1,3.5,5.5]
   sx=lane+R(path[j]+(k?1:-1))
   sy-= [0,0,0,0,0,0,0,0,0,1,2,3,4,4,3,1][j]
  }
  const sole=[sx,sy],toe=moving&&j>=7&&j<12,heel=moving&&(j===15||j===0)
  const ankle=plus(sole,!moving&&!k?1:toe?0:-1,-3)
  const knee=[R((hip[0]+ankle[0])/2+(moving?[2,2,2,1,1,1,1,1,1,1,1,1,2,3,3,2][j]:1)),R(-9+y*.5+(sy+1)*.7)]
  return {hip,knee,ankle,sole,heel,toe}
 }
 const legs=[leg(0),leg(1)]
 const swing=moving?cos(t-.10):0
 const nearShoulder=[x-4+R(swing),-24+y],farShoulder=[x+5,-24+y]
 const hand=[x+13-R(swing)+R(lift*.15),-17+y-R(lift*1.15)+R(.6*sin(t)*Number(moving))]
 const free=[x-7+R(4*swing)+R(lift*1.35),-13+y-R(1.4*swing*swing+swing)-R(lift*.9)]
 function elbow(a,b,far){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy),h=min(far?3.1:2.65,sqrt(max(0,6.35**2-.25*d*d)))
  return [R(a[0]+.5*dx-dy*h/d),R(a[1]+.5*dy+dx*h/d)]
 }
 let nearElbow=elbow(nearShoulder,free,false),farElbow=elbow(farShoulder,hand,true)
 if(cast)nearElbow=[-7+R(lift*.68),-18+y+R(lift*.15)]
 return {x,y,t,lift,swing,head,neck,hips,legs,hand,free,nearShoulder,nearElbow,farShoulder,farElbow}
}
function frame(state,i){
 const q=pose(rig,false,state,i),{x:X,y:Y,t,lift,swing,legs,nearShoulder,nearElbow,farShoulder,farElbow,hand,free}=q
 const moving=state==='walk'||state==='start'||state.startsWith('out_'),cast=state==='heal'||state==='miracle',blink=q.close||state==='idle'&&i===20
 const {out,p,tile,line,borda}=tela(P,state,i)
 if(state==='death'&&i>=6){
  queda({p,tile,line},false,i)
  borda()
  return {out,points:q}
 }
 function boot(leg,far){
  const {hip,knee,ankle}=leg
  line(hip,knee,far?'uupp':'upmms')
  line(knee,ankle,far?'nupp':'upmms')
  bota(tile,'clerig',leg,far,!moving&&state!=='salto')
 }
 function hair(){
  // O coque sustenta a trança. A ponta acompanha a cabeça com atraso.
  let last=[X-2,Y-29]
  for(let j=0;j<5;j++){
   const a=X-4-j*(moving?3:2),b=Y-28+R((moving?1.75:2.15)*j+(.15+.22*j)*sin(t*(moving?2:1)-j*.67))-R(lift*j/9)
   line(last,[a,b],'goOh')
   if(j>0)tile(a-2,b-1,j%2?['.yggo','yggoO','ogoH.','.hh..']:['.ygg.','yggoO','gooh.','.Oh..'])
   last=[a,b]
  }
  const [a,b]=last
  tile(a-4,b,['..vZt.','.Zvtv.','..Tvtt','..g..v','.ygO..','goO...','oH....'])
 }
 hair()
 // Painel de tecido atrás da perna com uma fenda na frente.
 let billow=moving?R(1.3*sin(t*2-1)):0
 for(let j=0;j<10;j++){
  const x=-4-R(j*(moving?.78:.45))+R(billow*j/8)
  tile(x,Y-17+j,[j===9?'oghspp':'siimppuu'])
 }
 boot(legs[1],true)
 line(farShoulder,farElbow,'mpms')
 tile(X+4,Y-25,['.ii.','iwwi','iiis','sssm','ogo.'])
 line(farElbow,hand,u=>u<.55?'issm':u<.75?'ogg':'bac')
 // Fundo do cetro, preso ao centro da mão, com a cruz na mesma coluna da haste.
 let [a,b]=hand
 const cruz=q.cruz=ponto(hand,[0,-7],q.angulo||0)
 if(q.angulo){
  const base=ponto(hand,[0,12],q.angulo)
  line(cruz,base,'oh')
  tile(base[0]-1,base[1],['ogo'])
 }else tile(a-1,b-6,Array.from({length:19},(_,j)=>j===0||j===18?'ogo':j===2?'gyo':'.oh'))
 tile(cruz[0]-3,cruz[1]-3,['...y...','..ygy..','.gvZvo.','ygZwwgo','.gvBvo.','..ogo..','...o...'])
 boot(legs[0],false)
 // A barra acompanha o avanço de cada coxa, sem apagar a divisão no meio.
 for(let j=0;j<10;j++){
  const w=j/9,forward=moving?R(w*(legs[0].knee[0]-legs[0].hip[0])*.8):0
  const rear=moving?R(w*(legs[1].knee[0]-legs[1].hip[0])*.72):0
  const a=X-4-R(w*(moving?3:2))+forward,b=max(X+5,X+4+R(w*2)+rear)
  const mid=X+2+R(w*swing*1.2)
  for(let k=a;k<=b;k++){
   if(j>=4&&abs(k-mid)<(j-3)*.4){p(k,Y-16+j,k>mid?'p':'u');continue}
   let col=k===a?'m':k<=a+2?'s':k<mid-2?'i':k<mid?'w':k===mid?'s':k===b?'m':'i'
   if(j>=8)col=j===9?(k===a?'h':'o'):(k===a?'m':'y')
   p(k,Y-16+j-(j>=5&&k<a+2&&moving?1:0),col)
  }
 }
 tile(X+1+R(swing*.6),Y-16,['gvvg','gztg','gttg','gvzg','gttg','gvvg','.gg.'])
 // Túnica ajustada em três quartos. O cinto fica entre o tórax e o quadril.
 tile(X-4,Y-25,[
 '...mbcaa..',
 '..imicbggi.',
 '.swiiwZBiw.',
 '.mwiwtBwwi.',
 '.msiwwwwis.',
 '.pmsiiwism.',
 '..pmiiismp.',
 '..rdrogord.',
 '..drdygdr..'])
 // Rosto em três quartos. A sombra acompanha a franja. Um pixel de nariz
 // acima dos dois degraus que fecham o queixo.
 function head(){
  tile(X-5,Y-36,[
   '...gyyyygo...',
   '..gyYyygggo..',
   '.gyYygooyggo.',
   'gyyyohbboygo.',
   'yggohbaaaboo.',
   'ggohbaaaaaah.',
   'goaahbaaaaah.',
   'oHachaaaaaa..',
   'Ohbagaaaaaa..',
   'hhoohbaaaa...',
   '.hOogHdaa....'])
  // O olho distante é mais estreito. Só os cílios e as íris piscam.
  tile(X+1,Y-31,blink?['aaaaa','aaaaa','rraar']:['lraar','iVaaV','wBaaB'])
  tile(X+1,Y-25,['dcb'])
  if(!blink)p(X,Y-31,'r')
  p(X+4,Y-28,'b')
  tile(X-6,Y-34,['w...','iw..','.iwg','.ogv'])
  tile(X-3,Y-42,['.gyyyygg.','g.......g','.ogggggo.'])
 }
 head()
 line(nearShoulder,nearElbow,'msii')
 line(nearElbow,plus(free,0,-1),'pmssp')
 line(nearElbow,free,u=>u<.48?'siww':u<.7?'ogy':'cba')
 tile(nearShoulder[0]-3,Y-26,['..iggi.','.iwwwig','iwwwwii','siwiism','msismp.','.ogg...'])
 tile(free[0]-1,free[1]-1,['.ba','baa','cb.'])
 tile(a-1,b-1,['baa','aba','cbb'])
 borda()
 if(cast&&i>=5&&i<15){
   let r=[1,2,3,4,5,6,7,9,10,11][i-5]
   for(let k=0;k<8;k++){
    let u=a+R(r*cos(k*PI/4)),v=b-7+R(r*sin(k*PI/4))
    if(u>X+7&&v>-47&&v<-14&&(abs(u-a)>1||v<b-1))p(u,v,k%2?'Z':'Y')
   }
   if(i>5&&i<12)tile(a-2,b-9,['..Y..','.YwY.','YwwwY','.YwY.','..Y..'])
 }
 return {out,points:q}
}
module.exports={frame,rig,P,W,H,ax,foot}
