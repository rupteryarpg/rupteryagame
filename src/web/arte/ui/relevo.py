# Relevo em pixel art: cada peça é um mapa de altura com materiais (ferro, ouro, pedra, couro, joia). A luz vem de cima e da esquerda
# e vira uma rampa curta de cores, com contorno escuro de 1 px. 1 pixel daqui = 1 pixel de arte (o jogo mostra em 2x). Usado por ferro.py.
import numpy as np
from PIL import Image
def _r(s): return np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()],float)
RAMPA={ # do escuro ao claro
 'ferro':_r('07080d 11121a 1c1e29 2a2d3b 3b4052 545a6e 7a8194 b4bac6'),
 'aco':_r('0d0f18 1f2433 3a4256 5d677d 8791a4 b3bccb dfe5ec ffffff'),
 'ouro':_r('190c07 3a1f0f 663a16 96601f c68c30 e9b851 fbdd84 fff5c8'),
 'bronze':_r('150a08 2f1810 52301b 7a4c26 a3703a c99a58 e6c48a fbeac4'),
 'pedra':_r('0b090c 151216 201b20 2d272b 3c3538 4f4748 675d5a 85796f'),
 'couro':_r('0b080b 141015 1c161c 251c22 30242a 3d2e33 4c3a3c 5f4a48'),
 'carmim':_r('12050a 26080f 3f0c17 5c1220 7e1c2a a83236 d0604e f0a184'),
 'rubi':_r('22030a 50081a 8a0f24 c81f34 f0503f ff8d68 ffc9a4 fff2e0'),
 'safira':_r('06092a 0c1a5c 12369a 1f63d6 3f9bf2 7fccff c3ecff f4fdff'),
 'esmeralda':_r('04180f 0a3a22 0f6638 1f9c4e 55cf66 a0f08c d8ffc4 f8fff0'),
 'verde':_r('08160d 10291a 1a4028 285c38 3f7d4c 66a56a a4d298 e2f4cc'),
 'violeta':_r('0f0818 22113a 3a1d60 552d8a 7546b4 9e70da cba8f6 f0e0ff'),
 'osso':_r('1a1410 3a2f26 63533f 8f7c5c b8a57e dac9a0 f1e6c6 fffbea'),
 'madeira':_r('130a08 26130e 3d2016 57301f 74452b 94603b b98353 dcae7c'),
}
MATS=list(RAMPA)
class Relevo:
 def __init__(s,w,h):
  s.w,s.h=w,h;s.H=np.zeros((h,w));s.M=np.full((h,w),-1);s.B=np.zeros((h,w)) # altura, material, brilho extra
  s.Y,s.X=np.mgrid[0:h,0:w].astype(float)
 def _poe(s,dentro,alt,mat,modo='max',brilho=0):
  if modo=='max': dentro=dentro&((alt>s.H)|(s.M<0))
  s.H=np.where(dentro,alt,s.H);s.M=np.where(dentro,MATS.index(mat),s.M);s.B=np.where(dentro,brilho,s.B)
 def dist(s,p,q):
  (ax,ay),(bx,by)=p,q;vx,vy=bx-ax,by-ay;L=vx*vx+vy*vy or 1e-9;t=np.clip(((s.X-ax)*vx+(s.Y-ay)*vy)/L,0,1);return np.hypot(s.X-ax-t*vx,s.Y-ay-t*vy),t
 # Traço roliço por uma lista de pontos, com raio r0 no começo e r1 no fim (garra, filigrana, corda).
 def traco(s,pts,r0,r1=None,mat='ouro',base=0,k=1,modo='max',brilho=0,perfil='roliço',raio=None):
  # `raio`: função de 0 a 1 que multiplica r0 (folha, pena, lâmina).
  r1=r0 if r1 is None else r1;L=[0]
  for a,b in zip(pts,pts[1:]): L.append(L[-1]+np.hypot(b[0]-a[0],b[1]-a[1]))
  T=L[-1] or 1;melhor=np.full((s.h,s.w),-1e9);den=np.zeros((s.h,s.w),bool)
  for i,(a,b) in enumerate(zip(pts,pts[1:])):
   d,t=s.dist(a,b);u=(L[i]+t*(L[i+1]-L[i]))/T;r=r0*raio(u) if raio else r0+(r1-r0)*u;ok=d<=r
   z=np.sqrt(np.maximum(0,r*r-d*d)) if perfil=='roliço' else np.maximum(0,r-d)
   melhor=np.where(ok,np.maximum(melhor,base+k*z),melhor);den|=ok
  s._poe(den,melhor,mat,modo,brilho)
 def curva(s,p0,p1,p2,p3=None,n=14):
  o=[]
  for i in range(n+1):
   t=i/n;q=1-t
   o.append(tuple(q*q*a+2*q*t*b+t*t*c for a,b,c in zip(p0,p1,p2)) if p3 is None else tuple(q**3*a+3*q*q*t*b+3*q*t*t*c+t**3*d for a,b,c,d in zip(p0,p1,p2,p3)))
  return o
 def disco(s,cx,cy,r,mat='ouro',base=0,k=1,modo='max',ry=None,brilho=0):
  ry=ry or r;d=((s.X-cx)/r)**2+((s.Y-cy)/ry)**2;s._poe(d<=1,base+k*r*np.sqrt(np.maximum(0,1-d)),mat,modo,brilho)
 # Anel de perfil roliço entre r0 e r1.
 def anel(s,cx,cy,r0,r1,mat='ferro',base=0,k=1,modo='max',de=None,ate=None):
  d=np.hypot(s.X-cx,s.Y-cy);m=(r0+r1)/2;e=(r1-r0)/2;ok=abs(d-m)<=e
  if de is not None:
   a=np.degrees(np.arctan2(s.Y-cy,s.X-cx))%360;ok&=((a-de)%360)<=((ate-de)%360)
  s._poe(ok,base+k*np.sqrt(np.maximum(0,e*e-(d-m)**2)),mat,modo)
 # Chapa: retângulo com quina chanfrada de `c` px.
 def chapa(s,x,y,w,h,mat='ferro',alt=3,c=2,corte=0,modo='poe'):
  X,Y=s.X-x,s.Y-y;d=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y))
  if corte: d=np.minimum(d,np.minimum(np.minimum(X+Y,(w-1-X)+Y),np.minimum(X+(h-1-Y),(w-1-X)+(h-1-Y)))/1.4142-corte/1.4142)
  s._poe(d>=0,alt*np.minimum(1,(d+1)/(c+1)) if c else np.full_like(d,alt),mat,modo)
 def poligono(s,pts,mat='ferro',alt=3,c=1.5,modo='max',base=0):
  den=np.zeros((s.h,s.w),bool);n=len(pts);j=n-1
  for i in range(n):
   (xi,yi),(xj,yj)=pts[i],pts[j];cruza=((yi>s.Y)!=(yj>s.Y));den^=cruza&(s.X<(xj-xi)*(s.Y-yi)/((yj-yi) or 1e-9)+xi);j=i
  d=np.full((s.h,s.w),1e9)
  for a,b in zip(pts,pts[1:]+pts[:1]): d=np.minimum(d,s.dist(a,b)[0])
  den|=d<.45;s._poe(den,base+alt*np.minimum(1,(d+.6)/(c+.6)),mat,modo)
 def fura(s,ok): s.M=np.where(ok,-1,s.M);s.H=np.where(ok,0,s.H)
 def fura_disco(s,cx,cy,r): s.fura(np.hypot(s.X-cx,s.Y-cy)<=r)
 def rebite(s,x,y,mat='ouro',base=3): s.disco(x,y,1.5,mat,base,1)
 # `ruido` risca o material (0 a 1); `amb` escurece as frestas.
 def pinta(s,luz=(-.52,-.72,.62),ruido=.0,amb=.55,contorno=True,semente=3,forca=1.0,cor_contorno=(5,4,8)):
  H=np.pad(s.H,2,'edge');gx=(H[2:-2,3:-1]-H[2:-2,1:-3])/2;gy=(H[3:-1,2:-2]-H[1:-3,2:-2])/2
  nz=1/np.sqrt(gx*gx*forca**2+gy*gy*forca**2+1);lx,ly,lz=np.array(luz)/np.linalg.norm(luz);S=(-gx*forca*lx-gy*forca*ly+lz)*nz
  # fresta: vizinhança mais alta que o ponto
  viz=sum(H[2+j:s.h+2+j,2+i:s.w+2+i] for j in(-1,0,1) for i in(-1,0,1))/9;viz2=sum(H[2+j:s.h+2+j,2+i:s.w+2+i] for j in(-2,0,2) for i in(-2,0,2))/9
  oc=np.clip((viz+viz2)/2-s.H,0,3)*amb;R=np.random.RandomState(semente)
  v=.12+.62*np.clip(S,0,1)+.34*np.clip(S-.72,0,1)*2.4-oc*.22+s.B
  if ruido:
   n=R.rand(s.h,s.w);risco=np.repeat(R.rand(s.h,(s.w+5)//6+1),6,axis=1)[:,:s.w];v+=(n-.5)*ruido*.5+(risco-.5)*ruido*.6
  o=np.zeros((s.h,s.w,4),np.uint8)
  for i,m in enumerate(MATS):
   ok=s.M==i
   if ok.any():
    P=RAMPA[m];o[ok,:3]=P[np.clip((v[ok]*(len(P)-.2)).astype(int),0,len(P)-1)];o[ok,3]=255
  if contorno:
   a=s.M>=0;p=np.pad(a,1);fora=(~a)&(p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:]);o[fora]=(*cor_contorno,255)
  return Image.fromarray(o)
def cola(base,im,x,y): base.alpha_composite(im,(x,y));return base
def espelha(im): return im.transpose(Image.FLIP_LEFT_RIGHT)
def amplia(im,n=4,fundo=(52,46,58)):
 b=Image.new('RGBA',im.size,(*fundo,255));b.alpha_composite(im.convert('RGBA'));return b.resize((im.width*n,im.height*n),Image.NEAREST)
