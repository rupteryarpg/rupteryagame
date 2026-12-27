// Sprite da Clériga. Origem no chão, eixo de apoio no centro da célula.
const {sin,cos,PI,round:R,hypot,max,min,sqrt,abs}=Math
const {tela,W,H,ax,foot}=require('./pixel.cjs')
const {pose,ponto}=require('./gestos.cjs')
const queda=require('./queda.cjs')
const P={
 'w':'ffffff','i':'c7cfdd','s':'92a1b9','m':'657392','p':'424c6e','u':'2a2f4e','n':'1b1e2e',
 'q':'b4b4b4','a':'f6ca9f','b':'e69c69','c':'bf6f4a','d':'8a4836','r':'5d2c28','l':'391f21',
 'Y':'fff1a8','y':'ffdf74','g':'ffc825','o':'ffa214','O':'ed7614','h':'ac611d','H':'7d3a20',
 'V':'0069aa','B':'0098dc','Z':'00cdf9','T':'164664','v':'177492','t':'1f95a6','z':'58d1ce',
 '@':'11151e','#':'23170f','%':'241110','&':'35240d','!':'19202c'
}
const plus=([x,y],u,v)=>[x+u,y+v]
// Deslocamentos relativos ao corpo. O ombro conduz, o cotovelo dobra e a
// mão inverte um quadro depois. O braço do cetro segue a passada oposta.
// Cada linha guarda ombro X, cotovelo XY e punho XY dos dois lados e
// a inclinação do cetro em graus. A empunhadura é o eixo da rotação.
const BRACOS=[
 [-4,-6,-18,-3,-13, 5, 6,-18,12,-16,  4],
 [-3,-5,-18, 0,-14, 5, 5,-18,11,-15,  8],
 [-3,-3,-18, 2,-16, 4, 4,-18,10,-15, 10],
 [-2,-1,-18, 4,-18, 4, 3,-18, 9,-15, 12],
 [-2, 0,-19, 5,-20, 4, 2,-18, 9,-15, 14],
 [-2,-1,-19, 5,-21, 4, 3,-18, 9,-15, 13],
 [-3,-2,-18, 4,-19, 4, 4,-18,10,-15, 10],
 [-3,-4,-18, 2,-16, 5, 5,-18,11,-16, 10],
 [-4,-6,-18,-1,-14, 5, 6,-18,12,-17,  3],
 [-4,-8,-19,-4,-14, 5, 8,-19,14,-18, -3],
 [-5,-9,-20,-7,-14, 6, 9,-19,15,-19, -7],
 [-5,-10,-21,-10,-15,6,10,-20,16,-21,-11],
 [-5,-11,-22,-12,-16,6,11,-21,16,-22,-14],
 [-5,-11,-21,-12,-16,6,10,-20,16,-22,-13],
 [-5,-10,-20,-10,-14,6, 9,-19,15,-20, -8],
 [-4,-8,-19,-7,-13, 5, 7,-18,13,-18, -2]
]
function rig(state,i){
 const moving=state==='walk',cast=state==='action',t=2*PI*i/(state==='idle'?24:16)
 const castY=[0,1,1,2,2,1,0,-1,-1,-1,-1,0,0,0,0,0]
 const lift=cast?[0,0,1,2,3,4,6,7,8,8,8,7,5,3,1,0][i]:0
 const y=moving?[0,1,1,0,0,1,1,0][i%8]:cast?castY[i]:[0,1,2,2,2,1][i%6]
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
 if(moving){
  const [s,ex,ey,fx,fy,z,ux,uy,hx,hy,graus]=BRACOS[i]
  const ponto=(a,b)=>[a+x,b+y]
  return {x,y,t,lift,head,neck,hips,legs,nearShoulder:ponto(s,-24),nearElbow:ponto(ex,ey),
   free:ponto(fx,fy),farShoulder:ponto(z,-24),farElbow:ponto(ux,uy),hand:ponto(hx,hy),angulo:graus*PI/180}
 }
 const nearShoulder=[x-4,-24+y],farShoulder=[x+5,-24+y]
 const hand=[x+13+R(lift*.15),-17+y-R(lift*1.15)]
 const free=[x-7+R(lift*1.35),-13+y-R(lift*.9)]
 function elbow(a,b,far){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy),h=min(far?3.1:2.65,sqrt(max(0,6.35**2-.25*d*d)))
  return [R(a[0]+.5*dx-dy*h/d),R(a[1]+.5*dy+dx*h/d)]
 }
 let nearElbow=elbow(nearShoulder,free,false),farElbow=elbow(farShoulder,hand,true)
 if(cast)nearElbow=[-7+R(lift*.68),-18+y+R(lift*.15)]
 return {x,y,t,lift,head,neck,hips,legs,hand,free,nearShoulder,nearElbow,farShoulder,farElbow}
}
function frame(state,i){
 const q=pose(rig,false,state,i)
 if(q.faseFinal!=null)i%=4
 const {x:X,y:Y,t,lift,nearShoulder,nearElbow,farShoulder,farElbow,hand,free}=q
 const moving=state==='walk'||state==='start'||state.startsWith('out_'),cast=state==='heal'||state==='miracle',blink=q.close||state==='idle'&&i===20
 const {out,p,tile,line,borda}=tela(P,state,i)
 if(state==='death'&&i>=6){
  queda({p,tile,line},false,i)
  borda()
  return {out,points:q}
 }
 function hair(){
  // O coque sustenta a trança. A ponta acompanha a cabeça com atraso.
  let last=[X-2,Y-29]
  for(let j=0;j<5;j++){
   const a=X-4-j*(moving?3:2),b=Y-28+R((moving?1.75:2.15)*j+(.15+.22*j)*sin(t*(moving||state==='idle'?2:1)-j*.67))-R(lift*j/9)
   line(last,[a,b],'goOh')
   if(j>0)tile(a-2,b-1,j%2?['.yggo','yggoO','ogoH.','.hh..']:['.ygg.','yggoO','gooh.','.Oh..'])
   last=[a,b]
  }
  const [a,b]=last
  tile(a-4,b,['..vZt.','.Zvtv.','..Tvtt','..g..v','.ygO..','goO...','oH....'])
 }
 hair()
 line(farShoulder,farElbow,'mpms')
 tile(farShoulder[0]-1,Y-25,['.ii.','iwwi','iiis','sssm','ogo.'])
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
 // Quatro apoios como na túnica do Arcanista. As pregas atravessam a
 // frente do tecido enquanto a barra abre e recolhe rente ao chão.
 function vestido(){
  const passos=[
   // borda esquerda, direita, peso, crista de luz, dobra interna
   [-8,7,0, 0, 0],[-8,8,1, 1,.5],[-8,9,1, 3, 1],[-8,8,1, 2, 1],
   [-8,7,0, 0,.5],[-9,7,-1,-1,0],[-10,7,-1,-3,-1],[-9,7,-1,-2,-1]
  ]
  const parando=state==='stop'||state==='stop2'
  const fase=parando?q.faseFinal%8:moving?i%8:0
  const f=parando?(3-i)/4:state==='start'?min(1,(i+1)/3):1
  const [l,r,peso,luz,dobra]=passos[fase]
  const respiro=state==='idle'?[0,0,1,1,0,0][i%6]:0
  const balanco=f*peso,vento=moving||parando?f:0
  const topo=Y-17
  const esq=-9-respiro+R((l+8)*f)-R(lift/5)-R(abs(X)/3)
  const dir=8+respiro+R((r-7)*f)+R(lift/7)
  for(let y=topo;y<0;y++){
   const u=(y-topo)/(-1-topo),sino=u**1.55
   const centro=R(X*(1-u)),a=centro-4+R((esq+4)*sino),b=centro+4+R((dir-4)*sino)
   const prega=centro+R(2-(3+respiro)*sino+f*luz*sino+sin(u*PI)*dobra*f)
   const fundo=centro+R(-1-3*sino+u*dobra*2*f)
   for(let x=a;x<=b;x++){
    // O lado livre levanta primeiro. No centro, a bainha sempre toca o piso.
    const h=(x-esq)/(dir-esq)
    const arrasto=balanco>0?1-h:h
    const fim=-1-Number(h<.09||h>.91)-R(abs(balanco)*max(0,arrasto-.42)*2)
    const barra=fim-y
    if(barra<0)continue
    const d=x-prega
    let c=x===a?'p':x===b?'m':x<=a+2?'m':x<fundo?'s':x===fundo?'m':
     d< -2?'i':d<=0?'w':d<=2?'i':d===3?'s':x<b-1?'i':'s'
    // A luz no vinco perde largura junto à cintura e abre na bainha.
    if(x>fundo&&x<b-1&&u>.3){
     const vinco=centro+R(2+3*sino+f*dobra*u)
     if(x===vinco)c='s'
     if(x===vinco+1&&u>.55)c='w'
     if(x===prega+1&&u>.56)c='w'
     if(x===fundo+1&&u>.55)c='i'
    }
    if(y===topo||y===topo+1)c=x<centro?'m':'s'
    if(barra===1)c=x<a+3||x>=b-1?'o':d>=-2&&d<=1?'Y':'g'
    if(barra===0)c=x<a+3||x>=b-1?'H':d>=-2&&d<=1?'o':'h'
    p(x,y,c)
   }
  }
  // A estola sai do cinto e inclina só na ponta.
  const fita=['gvvg','gztg','gttg','gvzg','gttg','gvvg','.gg.']
  fita.forEach((row,j)=>tile(X+1+R((dobra*f-vento*.5)*j/6),Y-16+j,[row]))
 }
 vestido()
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
  // Entre as mechas, só os dois pixels de pele na coluna X-2.
  tile(X-5,Y-36,[
   '...gyyyygo...',
   '..gyYyygggo..',
   '.gyYygooyggo.',
   'gyyyohbboygo.',
   'yggohbaaaboo.',
   'goohgbaaaaah.',
   'gogagbaaaaah.',
   'oHoboaaaaaa..',
   'Ohyogaaaaaa..',
   'ghOohbaaaa...',
   '.hOogHdaa....'])
  // O olho distante é mais estreito. Só os cílios e as íris piscam.
  tile(X+1,Y-31,blink?['aaaaa','aaaaa','rraar']:['lraar','iVaaV','wBaaB'])
  tile(X+1,Y-25,['dcb'])
  if(!blink)p(X,Y-31,'r')
  p(X+4,Y-28,'b')
  tile(X-6,Y-34,['w...','iw..','.iwg','.ogv'])
  tile(X-3,Y-42-Number(state==='idle'&&i%6===3),['.gyyyygg.','g.......g','.ogggggo.'])
 }
 head()
 // A sombra separa a manga da túnica quando o antebraço cruza o peito.
 const bracoEmPasso=moving||q.faseFinal!=null&&i<3
 if(bracoEmPasso){
  line(nearShoulder,nearElbow,'pmsimp')
  line(nearElbow,free,'pmssmp')
 }
 line(nearShoulder,nearElbow,'msii')
 if(!bracoEmPasso)line(nearElbow,plus(free,0,-1),'pmssp')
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
