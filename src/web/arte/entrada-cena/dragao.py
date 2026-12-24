# O Dragão Ancião em tamanho grande, modelado aqui em volumes: preto, barriga e asas creme e laranja, chifre branco e crista azulada, como o sprite dele.
# Cada parte guarda altura, cor e brilho; a luz é calculada depois, quadro a quadro, com sombra de uma parte sobre a outra.
import numpy as np,cv2,math
from scipy import ndimage as nd
from scipy.spatial import cKDTree
S=3 # pontos de trabalho por pixel de arte
def hexa(s):return np.array([[int(c[i:i+2],16) for i in(0,2,4)] for c in s.split()],float)
def rampa(P,t):P=hexa(P) if isinstance(P,str) else P;t=np.clip(t,0,1)*(len(P)-1);i=np.minimum(t.astype(int),len(P)-2);f=(t-i)[...,None];return P[i]*(1-f)+P[i+1]*f
def curva(P,n=24):
    """Catmull-Rom por pontos de qualquer dimensão"""
    P=np.array(P,float);Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(1,len(Q)-2):
        t=np.linspace(0,1,n,endpoint=False)[:,None];a,b,c,d=Q[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(o+[P[-1:]])
def ruido(h,w,d,seed,o=4):
    r=np.random.RandomState(seed);t=np.zeros((h,w));s=0;a=1.
    for k in range(o):
        e=max(1.5,d/2**k);g=r.rand(int(h/e)+3,int(w/e)+3).astype(np.float32);t+=a*cv2.resize(g,None,fx=e,fy=e,interpolation=cv2.INTER_CUBIC)[:h,:w];s+=a;a*=.55
    return t/s
def escama(a,b,la,lb,seed=1):
    """escamas em telha: (altura 0 na raiz a 1 na ponta, número da escama)"""
    def cel(a,k):
        i=np.floor(a/la);v=b/lb+.5*(i%2);j=np.floor(v);d=np.abs(v-j-.5)*2;return i,j,a/la-i+.55*d*d
    i,j,t=cel(a,0);i2,j2,t2=cel(a-la,0);u=t>1
    # passou da ponta redonda: é a escama da fileira seguinte, que nasce por baixo
    iN=np.where(u,i+1,i);vN=b/lb+.5*(iN%2);jN=np.floor(vN);dN=np.abs(vN-jN-.5)*2;tN=np.where(u,a/la-iN+.55*dN*dN,t);n=(np.sin(iN*12.9898+jN*78.233+seed)*43758.5453)%1
    return np.clip(tN,0,1),n,dN
class Parte:
    def __init__(s,W,H,nome=''):s.nome=nome;s.W,s.H=W,H;s.z=np.full((H,W),-999.,np.float32);s.cor=np.zeros((H,W,3),np.float32);s.br=np.zeros((H,W),np.float32);s.a=np.zeros((H,W),np.float32);s.b=np.zeros((H,W),np.float32);s.v=np.zeros((H,W),np.float32);s.r=np.ones((H,W),np.float32)
    @property
    def m(s):return s.z>-900
    def tubo(s,P,z=0,ach=1.,k=0.,cor='808080',br=.25):
        """volume ao longo da curva [(x,y,raio)]: a = distância percorrida, v = -1..1 de um lado ao outro"""
        C=curva(P,40)*S;L=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(C[:,:2],axis=0).T))]);t=np.arange(0,L[-1],1.);C=np.stack([np.interp(t,L,C[:,i]) for i in range(3)],1);R=C[:,2].max()+2
        x0,x1=max(0,int(C[:,0].min()-R)),min(s.W,int(C[:,0].max()+R)+2);y0,y1=max(0,int(C[:,1].min()-R)),min(s.H,int(C[:,1].max()+R)+2)
        if x1<=x0 or y1<=y0:return s
        yy,xx=np.mgrid[y0:y1,x0:x1].astype(np.float32);J=(slice(y0,y1),slice(x0,x1));d,i=cKDTree(C[:,:2]).query(np.stack([xx.ravel(),yy.ravel()],1),workers=-1);d=d.reshape(xx.shape);i=i.reshape(xx.shape);r=C[i,2]
        T=np.gradient(C[:,:2],axis=0);T/=np.maximum(.01,np.hypot(T[:,0],T[:,1]))[:,None];l=(xx-C[i,0])*-T[i,1]+(yy-C[i,1])*T[i,0];h=z*S+ach*np.sqrt(np.clip(r*r-d*d,0,None));m=d<r;A=s.z[J];tem=A>-900
        if k:q=np.clip(.5+.5*(h-A)/(k*S),0,1);n=np.where(m&tem,A*(1-q)+h*q+k*S*q*(1-q),np.where(m,h,A))
        else:n=np.where(m,np.maximum(h,A),A)
        w=m&(h>A);s.z[J]=n;c=hexa(cor)[0];s.cor[J][w]=c;s.br[J][w]=br;pr=(xx-C[i,0])*T[i,0]+(yy-C[i,1])*T[i,1];s.a[J][w]=((i+pr)/S)[w];s.v[J][w]=np.clip(l/np.maximum(r,.1),-1,1)[w];s.r[J][w]=(r/S)[w];return s
    def bola(s,x,y,rx,ry,rz=None,ang=0,z=0,k=0.,cor=None,br=.25):
        yy,xx=np.mgrid[0:s.H,0:s.W].astype(np.float32)/S;c,q=math.cos(ang),math.sin(ang);X=((xx-x)*c+(yy-y)*q)/rx;Y=(-(xx-x)*q+(yy-y)*c)/ry;d=X*X+Y*Y;h=(z+(rz or min(rx,ry))*np.sqrt(np.clip(1-d,0,1)))*S;m=d<1;A=s.z;tem=A>-900
        if k:u=np.clip(.5+.5*(h-A)/(k*S),0,1);n=np.where(m&tem,A*(1-u)+h*u+k*S*u*(1-u),np.where(m,h,A))
        else:n=np.where(m,np.maximum(h,A),A)
        w=m&(h>A)
        if cor is not None:s.cor[w]=hexa(cor)[0];s.br[w]=br
        n0=w&~tem;s.r[n0]=min(rx,ry);s.z=n.astype(np.float32);return s
    def relevo(s,h,so=None):s.z=np.where(s.m if so is None else s.m&so,s.z+h*S,s.z).astype(np.float32);return s
    def pinta(s,m,c,f=1.,br=None):
        m=m&s.m;f=np.broadcast_to(np.asarray(f,np.float32),m.shape)[m][...,None];c=np.asarray(c,np.float32);c=c[m] if c.ndim==3 else c;s.cor[m]=s.cor[m]*(1-f)+c*f
        if br is not None:s.br[m]=br
        return s
    def recorta(s,P,dentro=True):
        g=np.zeros((s.H,s.W),np.uint8);cv2.fillPoly(g,[np.round(np.array(P)*S).astype(np.int32)],1);s.z=np.where((g>0)==dentro,s.z,-999.).astype(np.float32);return s
def musculo(p,seed,f=2.2,d=26):
    """tira o ar de tubo: volume de músculo e dobra por baixo do couro"""
    n=ruido(p.H,p.W,d*S,seed,3)-.5;r=ruido(p.H,p.W,d*.42*S,seed+7,3)-.5;return p.relevo(n*f*4+np.abs(r)*-f*1.3)
def pele(p,la=5.,lb=5.,forca=.55,seed=1,P='0d0d13 1b1c25 2b2d39 40434f 5a5e6b',meio=.45,cresce=None):
    """couro de escama preta por toda a parte p, seguindo o corpo dela"""
    b=np.arcsin(np.clip(p.v,-1,1))*p.r;n1=ruido(p.H,p.W,26*S,seed);a=p.a+(n1-.5)*8;c=np.ones_like(p.a) if cresce is None else cresce;t,n,d=escama(a/c,b/c,la,lb,seed);p.relevo((t**.8)*forca*c-(d>.86)*.12)
    k=meio+(n-.5)*.30+(n1-.5)*.35+(t-.5)*.16;p.pinta(p.m,rampa(P,k),1.);p.br[p.m]=(.30+.35*n)[p.m];return t,n
def placas(p,lado,passo=13.,P='8a4a2a c47a45 e6ab72 f6d3a0 ffeccb',lim=.10,seed=2,forca=1.7):
    """barriga em placas largas do lado `lado` do tubo"""
    v=p.v*lado;n1=ruido(p.H,p.W,30*S,seed);b=lim+(n1-.5)*.12;m=p.m&(v>b);q=(p.a+(n1-.5)*4+6*(1-v)**2)/passo;f=q-np.floor(q);h=np.where(f<.86,(f/.86)**.7,(1-f)/.14);p.relevo((h-.4)*forca,m);R=((np.sin(np.floor(q)*91.7)*4373.1)%1-.5)*.12
    p.pinta(m,rampa(P,.36+.50*np.clip((v-b)/.7,0,1)*.9+R+(ruido(p.H,p.W,5*S,seed+3,3)-.5)*.30-.30*(f>.84)-.18*(v>.86)),1.,.22);e=p.m&(np.abs(v-b)<.05);p.relevo(-.8,e);p.pinta(e,hexa('3a1f1a')[0],.7);return m
def espinho(D,x,y,ang,l,r,c='d9dde2',z=0,curvo=.25,k=0):
    """cone curvo de osso"""
    dx,dy=math.cos(ang),math.sin(ang);nx,ny=-dy,dx;D.tubo([(x-dx*r*.6,y-dy*r*.6,r),(x+dx*l*.5+nx*l*curvo*.5,y+dy*l*.5+ny*l*curvo*.5,r*.62),(x+dx*l+nx*l*curvo*1.5,y+dy*l+ny*l*curvo*1.5,.5)],z=z,cor=c,br=.55,k=k)
def enterra(p,f=.50,seed=9,g=0.):
    """some com a ponta redonda da raiz: a pele sobe em arco por cima do osso, com sombra em volta"""
    n=(ruido(p.H,p.W,2.4*S,seed,2)-.5)*2.6;q=p.a-p.r*(f+.12*(1-p.v**2)-g*p.v)-n;p.pinta(q<3.2,hexa('15131c')[0],np.clip(1-q/3.2,0,1)*.80);p.z[p.m&(q<0)]=-999;return p
OSSO='5b5a68 8e90a0 c3c8d0 ecf0ee ffffff'
def chifre(p,m=None,passo=4.,P=OSSO,seed=4):
    m=p.m if m is None else m&p.m;L=p.a[m].max();q=p.a/passo+(ruido(p.H,p.W,9*S,seed)-.5)*1.2;f=q-np.floor(q);p.relevo(.55*np.sin(f*np.pi)**.6*np.minimum(1,p.r/4),m);p.pinta(m,rampa(P,.20+.62*np.clip(p.a/L,0,1)+(ruido(p.H,p.W,4*S,seed+1,3)-.5)*.35-.16*(f<.16)),1.,.6)
