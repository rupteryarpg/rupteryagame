# Peças da Loja (vitrine.js), no relevo da casa (relevo.py): o selo do VIP (medalha com a coroa) e o caixote coberto de quem ainda vai chegar.
# 60 × 60 px cada, uma ao lado da outra; o jogo mostra em 2x (na página) ou em 1x (na prateleira).
# E a estante: a parede de tábuas (64 × 48, repete) e a prateleira (64 × 14, repete na largura), mostradas em 2x.
# Uso: python3 arte/ui/vitrine.py [pasta da prévia]  → grava arte/entrada/vitrine-pecas.webp, vitrine-parede.webp e vitrine-tabua.webp
import os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
import relevo;from relevo import *
SAI=os.path.join(AQUI,'..','entrada');PREV=sys.argv[1] if len(sys.argv)>1 else None;N=60
# O veludo é a lousa roxa das runas, mais quente; a lona é o carmim com trama.
for n,s in {'veludo':'0d0716 1a0d2b 2a1546 3c1f63 512c82 6b3fa3 8f63c6 bd97e6','lona':'14060b 2c0b14 491220 681a2b 8a2636 ac3c42 cc6455 eaa27c'}.items(): RAMPA[n]=relevo._r(s);MATS.append(n)
P=lambda a,r,cx=29.5,cy=30: (cx+np.cos(np.radians(a))*r,cy+np.sin(np.radians(a))*r)
def selo():
 b=Relevo(N,N)
 # Fita: duas pontas de carmim saindo de baixo da medalha, com o corte em V.
 for s in(-1,1): X=lambda x: 29.5+s*x;b.poligono([(X(5),40),(X(18),36),(X(24),55),(X(17.4),52.4),(X(12.4),58.4)],'carmim',alt=2.6,c=2,base=0);b.traco([(X(9.6),44),(X(15.4),55)],.8,.8,'ouro',base=2,k=.8)
 # Medalha: aro dentado de ouro, fio, campo de veludo.
 b.disco(29.5,28,25,'ouro',base=2,k=.06);[b.disco(*P(a,25,cy=28),2.4,'ouro',base=2.4,k=.9) for a in range(0,360,20)]
 b.anel(29.5,28,20.4,24.6,'ouro',base=4,k=1.2);b.disco(29.5,28,20.6,'ferro',base=3,k=0,modo='poe');b.disco(29.5,28,19.6,'veludo',base=2.4,k=.1,modo='poe')
 [b.disco(*P(a,22.5,cy=28),1.75,m,base=7,k=.9,modo='poe') for a,m in((0,'rubi'),(60,'safira'),(120,'rubi'),(180,'safira'),(240,'rubi'),(300,'safira'))]
 # Raios no veludo, baixos, para a coroa não ficar sobre um fundo liso.
 for a in range(0,360,30):
  p,q=P(a+15,9,cy=28),P(a+15,18,cy=28);d,_=b.dist(p,q);r=(d<=.7)&(b.M==MATS.index('veludo'));b.B[r]+=.13
 # Coroa: cinco pontas, a do meio mais alta, com o aro de joias.
 b.poligono([(15.6,35),(12.8,19.6),(20,27),(22.4,14.8),(26.2,25),(29.5,10),(32.8,25),(36.6,14.8),(39,27),(46.2,19.6),(43.4,35)],'ouro',alt=4.6,c=2.8,base=5,modo='poe')
 for x,y,r in((13,19.4,2.2),(22.6,14.6,2.2),(29.5,10.4,3),(36.4,14.6,2.2),(46,19.4,2.2)): b.disco(x,y,r,'ouro',base=8.4,k=1,modo='poe')
 b.disco(29.5,10.4,1.8,'rubi',base=11,k=.8,modo='poe')
 b.chapa(14.6,34,30,7,'ouro',alt=11,c=1.6);b.traco([(15.6,34),(43.4,34)],.8,.8,'ouro',base=11.6,k=.8);b.traco([(15.6,40),(43.4,40)],.8,.8,'ouro',base=11.6,k=.8)
 for x,m,r in((19.4,'safira',1.7),(24.4,'esmeralda',1.5),(29.5,'rubi',2.3),(34.6,'esmeralda',1.5),(39.6,'safira',1.7)): b.disco(x,37,r,m,base=13,k=.9,modo='poe')
 b.poligono([(29.5,21.4),(32.2,26.4),(29.5,31.4),(26.8,26.4)],'rubi',alt=3.4,c=2.2,base=9.6)
 return b.pinta(ruido=.05,amb=.5,forca=.75,semente=5)
def caixote():
 b=Relevo(N,N)
 # Tábuas do caixote, com o vão entre elas, cantoneiras de ferro e os pregos.
 b.chapa(8,27,44,29,'madeira',alt=2.4,c=.6)
 for y in(34,41.4,48.8): d,_=b.dist((8,y),(52,y));r=(d<=.7)&(b.M>=0);b.H[r]-=2;b.B[r]-=.16
 for x in(8,45): b.chapa(x,27,7,29,'madeira',alt=5,c=1.4,modo='max')
 for x in(7,46):
  for y in(50.6,): b.chapa(x,y,7.6,6,'ferro',alt=7,c=1.2);b.rebite(x+3.4,y+2.6,'ferro',7)
 [b.rebite(x,y,'ferro',5) for x in(11.4,48.4) for y in(38,45.4)]
 # A lona por cima: barrada, com dobras que caem, e a corda amarrada com nó.
 barra=[(4.4,40),(9,35.6),(14,41.6),(19.6,37),(25,43),(30.6,38),(36,43.4),(41,37.4),(46,41.4),(50.6,36),(55.6,40)]
 b.poligono([(8,18),(15,10.4),(28,7),(43,9.6),(51.6,17.6)]+barra[::-1],'lona',alt=5,c=4,base=5)
 for (x,y),t in zip(barra[1::2],(3,-1,.6,-2,2)): # sulcos das dobras: da borda para o alto
  l=b.curva((x,y+1),(x+t,y-9),(29.5+(x-29.5)*.62,13),n=12)
  for u,v in zip(l,l[1:]): d,_=b.dist(u,v);r=(d<=1)&(b.M==MATS.index('lona'));b.H[r]-=1.5;b.B[r]-=.05
 for (x,y) in barra[2:-1:2]: b.traco(b.curva((x,y-1.4),(x+.6,y-10),(29.5+(x-29.5)*.66,14.6),n=10),1.5,.7,'lona',base=8.6,k=.7)
 b.traco(barra,.85,.85,'ouro',base=9.6,k=.8)
 b.traco(b.curva((6.4,27.4),(29.5,34.6),(53.4,27.4),n=16),1.35,1.35,'osso',base=10.6,k=1);[b.disco(x,y,2.5,'osso',base=12,k=1) for x,y in((29.5,31),)]
 for s in(-1,1): b.traco(b.curva((29.5,31),(29.5+s*8,24.6),(29.5+s*8.4,31.4),n=10),1.1,1.1,'osso',base=12.4,k=1);b.traco(b.curva((29.5,31),(29.5+s*3,36),(29.5+s*4.6,39.4),n=8),1,.8,'osso',base=12,k=1)
 return b.pinta(ruido=.12,amb=.6,forca=.75,semente=9)
# Veios: riscos ao longo da tábua, com nós. Tudo dá a volta na borda para repetir sem emenda.
def veios(b,rnd,x0,y0,w,h,deitada,nos):
 for _ in range(int((w*h)**.5*1.1)):
  k=rnd.randint(4,14 if deitada else 20);v=rnd.uniform(-.09,.07);x,y=x0+rnd.randint(w),y0+rnd.randint(h)
  for i in range(k):
   X,Y=((x+i)%b.w,y) if deitada else (x,(y+i)%b.h)
   if x0<=X<x0+w or deitada: b.B[Y,X]+=v
 for _ in range(nos): x,y=x0+2+rnd.randint(max(1,w-4)),y0+3+rnd.randint(max(1,h-6));r=np.hypot((b.X-x)*(1 if deitada else 1.5),(b.Y-y)*(1.5 if deitada else 1));b.B[r<1.2]-=.2;b.B[(r>=1.6)&(r<2.5)]-=.08
def parede():
 b=Relevo(64,48);rnd=np.random.RandomState(11);x=0
 for k,w in enumerate((11,9,12,10,9,13)):
  b.M[:,x:x+w]=MATS.index('madeira');b.H[:,x:x+w]=2+rnd.uniform(-.2,.2);b.B[:,x:x+w]=-.25+rnd.uniform(-.045,.045);b.B[:,x]-=.16;b.B[:,x+w-1]-=.07;b.B[:,x+1]+=.04;veios(b,rnd,x+1,0,w-2,48,False,k%2);x+=w
 return b.pinta(contorno=False,forca=.2,amb=.2)
def tabua():
 b=Relevo(64,14);rnd=np.random.RandomState(4);M=MATS.index('madeira');b.M[:]=M;b.H[:]=2
 b.B[0:2]=.2;b.B[2:9]=-.02;b.B[9]=-.12;b.B[10]=-.34;veios(b,rnd,0,2,64,7,True,0);b.B[2]+=.08
 o=np.array(b.pinta(contorno=False,forca=.2,amb=.2));o[11:]=(5,4,8,0);o[11,:,3]=190;o[12,:,3]=120;o[13,:,3]=60;o[10,:,:3]=(5,4,8);return Image.fromarray(o)
PECAS=[selo(),caixote()]
o=Image.new('RGBA',(N*len(PECAS),N))
for k,im in enumerate(PECAS): o.paste(im,(k*N,0))
o.save(os.path.join(SAI,'vitrine-pecas.webp'),lossless=True,quality=100,method=6)
W,T=parede(),tabua();W.convert('RGB').save(os.path.join(SAI,'vitrine-parede.webp'),lossless=True,quality=100,method=6);T.save(os.path.join(SAI,'vitrine-tabua.webp'),lossless=True,quality=100,method=6)
if PREV:
 e=Image.new('RGBA',(192,96));[e.paste(W,(x,y)) for x in(0,64,128) for y in(0,48)];[e.alpha_composite(T,(x,70)) for x in(0,64,128)];[e.alpha_composite(q,(20+k*76,11)) for k,q in enumerate(PECAS)];amplia(e,5).save(os.path.join(PREV,'estante.png'))
 r=Image.open(os.path.join(SAI,'runas-grandes.webp')).convert('RGBA').crop((0,0,240,60));t=Image.new('RGBA',(360,60));t.paste(o,(0,0));t.paste(r,(120,0));amplia(t,5,(34,31,44)).save(os.path.join(PREV,'vitrine.png'))
print('vitrine-pecas',o.size,[len(p.getcolors(4096)) for p in PECAS])
