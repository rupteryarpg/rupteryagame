"""Ícones de item com volume: cada peça é montada em 8x com altura e material, iluminada de cima e da esquerda, reduzida a 32 px com 6 tons
por material, sombra de contato entre as partes e contorno escuro da folha original. A régua (ferramentas/regua.py item) dá os limites.
Os desenhos ficam em refeitos.py."""
import numpy as np
from PIL import Image
S=8;N=32*S;Y,X=np.mgrid[:N,:N];X=(X+.5)/S;Y=(Y+.5)/S
hx=lambda s:np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()],np.uint8)
FORA=np.array([14,9,28],np.uint8)
R={k:hx(v) for k,v in {
 'madeira':'2b1410 4a2415 6e3a1e 96592c c08a48 e8c07c','couro':'2a1210 4a2218 6f3a24 965634 bd7d4c e0b07a','ouro':'412010 6e3a12 a8661d db9e41 f6c45a ffeec3',
 'aco':'2b2636 4a4458 746a7a 928a98 b9b3c0 eceaf2','ferro':'1c1a26 34323f 504e5e 6e6c7e 9290a2 c4c3d2','prata':'2a3048 485878 7488a8 9fb4cc cbdcea ffffff','bronze':'2e140c 5a2a12 8a4a1e b8712f dca055 f8dca0',
 'papel':'5c3a28 94684a c79f74 e2c69a f3e2c0 fffaea','osso':'3a2428 6b4c48 9c7c6c c4a88c e4d0ae fdf4dc','pedra':'221c2e 3c3448 5a5068 7a7088 9c94a6 c8c2ce',
 'verde':'0c2416 184828 2a6e38 4a9a48 86c860 d2f0a0','couro_verde':'10221a 1c3c2a 2e5c3a 4a7e4c 76a466 b4d09a','jade':'0c2624 164440 24706a 3ca08c 7ed0b4 dcf8ea','floresta':'0e1e10 1c3a1a 32602a 54883c 88b45a cce69c',
 'azul':'0c1638 16306a 2456a8 3e88d8 80c0f4 e0f6ff','gelo':'142a4c 24548a 3e8cc4 74c0e8 b4e8fa f8ffff','noite':'0c0c24 1a1c48 2e3476 4c56a4 8088d0 c8ccf4','rubro':'2a0610 5c0e1a 98181e d23a26 f4803e ffd08c','rubi':'2a0414 5e0a24 a01434 d8324a f87a78 ffd4c8',
 'carmim':'22060e 480c18 781622 a82c30 d45a4e f4a890','brasa':'2e0a06 701a08 b83a0c ee7418 ffb83c fff4a8','roxo':'1a0c34 361a62 5a2e96 8650c8 b88aec ecd6ff','sombra':'0e0a1c 201634 382652 56407a 8068a8 baa6d8','magenta':'260624 581048 962478 d04aac f48ed4 ffdcf4',
 'sol':'4a1c06 8c4a0c d08a18 f8c23a ffe882 fffbe0','luz':'8a5a18 d09a30 f8d060 ffec9c fffad6 ffffff','bambu':'2a2a0e 4e5218 7a8228 a6b040 d0d66c f2f2b0','creme':'4a3026 7c5a44 ae8a68 d4b890 f0deb8 fffbe8','celeste':'1a2a54 34589a 5c90cc 94c6ee cceafc ffffff',
 'terra':'20120c 3c2416 5c3a22 805634 a87c50 d2b084'}.items()}
class Peca:
    def __init__(s):s.z=np.full((N,N),-99.);s.m=np.zeros((N,N),int);s.p=np.zeros((N,N),int);s.t=np.zeros((N,N));s.br=np.zeros((N,N));s.mats=[];s.n=0;s.fixo=np.zeros((N,N),bool)
    def poe(s,mask,z,mat,tom=0,brilho=.0,parte=None,luz=False):
        """mask e z (altura em px) na grade grande; tom soma no claro-escuro; brilho é o reflexo; parte igual não ganha sombra de contato; luz=True não recebe sombra."""
        if mat not in s.mats:s.mats.append(mat)
        if parte is None:s.n+=1;parte=s.n
        z=np.broadcast_to(np.asarray(z,float),(N,N));q=mask&(z>s.z);s.z[q]=z[q];s.m[q]=s.mats.index(mat);s.p[q]=parte;s.t[q]=np.broadcast_to(np.asarray(tom,float),(N,N))[q];s.br[q]=brilho;s.fixo[q]=luz;return parte
    def imagem(s,contorno=True):
        ch=s.z>-90;z=np.where(ch,s.z,0)
        def d(eixo):
            a=np.roll(z,-1,eixo)-z;b=z-np.roll(z,1,eixo);pa=(np.roll(s.p,-1,eixo)==s.p);pb=(np.roll(s.p,1,eixo)==s.p);return np.where(pa&pb,(a+b)/2,np.where(pa,a,np.where(pb,b,0)))*S
        gx,gy=np.clip(d(1),-3,3),np.clip(d(0),-3,3);nn=np.sqrt(gx**2+gy**2+1);nx,ny,nz=-gx/nn,-gy/nn,1/nn
        dif=np.maximum(0,-.50*nx-.62*ny+.60*nz);h=np.maximum(0,-.29*nx-.36*ny+.89*nz);v=.10+.86*dif+s.br*h**22+s.t
        # sombra de contato: a parte de trás escurece perto da que está na frente
        for dy,dx,k in ((-5,-5,.20),(-3,-6,.12),(-6,-3,.12),(4,4,.06)):
            zz=np.roll(np.roll(z,-dy,0),-dx,1);pp=np.roll(np.roll(s.p,-dy,0),-dx,1);v=v-k*((pp!=s.p)&(zz>z+.35)&~s.fixo)
        B=lambda a:a.reshape(32,S,32,S).transpose(0,2,1,3).reshape(32,32,S*S);cob=B(ch).mean(-1);al=cob>=.5;P=B(s.p);V=B(v);M=B(s.m);Z=B(z);C=B(ch)
        o=np.zeros((32,32,4),np.uint8);part=np.zeros((32,32),int);tom=np.zeros((32,32),int);zm=np.full((32,32),-99.);mt=np.zeros((32,32),int)
        for y in range(32):
            for x in range(32):
                if not al[y,x]:continue
                c=C[y,x];q=np.bincount(P[y,x][c]).argmax();k=c&(P[y,x]==q);part[y,x]=q;mt[y,x]=np.bincount(M[y,x][k]).argmax();tom[y,x]=int(np.clip(np.floor(V[y,x][k].mean()*6),0,5));zm[y,x]=Z[y,x][k].mean()
        # linha interna: 1 ponto mais escuro onde uma parte passa por baixo de outra
        for y in range(32):
            for x in range(32):
                if al[y,x] and any(0<=y+i<32 and 0<=x+j<32 and al[y+i,x+j] and part[y+i,x+j]!=part[y,x] and zm[y+i,x+j]>zm[y,x]+.6 for i,j in ((0,1),(1,0),(0,-1),(-1,0))):tom[y,x]=max(0,tom[y,x]-1)
        # ponto perdido entra no tom dos vizinhos da mesma parte
        t2=tom.copy()
        for y in range(1,31):
            for x in range(1,31):
                if not al[y,x]:continue
                viz=[tom[y+i,x+j] for i,j in ((0,1),(1,0),(0,-1),(-1,0)) if al[y+i,x+j] and part[y+i,x+j]==part[y,x]]
                if len(viz)>=3 and all(abs(a-tom[y,x])>=2 for a in viz):t2[y,x]=int(round((np.median(viz)+tom[y,x])/2))
        for y in range(32):
            for x in range(32):
                if al[y,x]:o[y,x,:3]=R[s.mats[mt[y,x]]][t2[y,x]];o[y,x,3]=255
        if contorno:
            Q=np.pad(al,1);f=~al&(Q[:-2,1:-1]|Q[2:,1:-1]|Q[1:-1,:-2]|Q[1:-1,2:]);o[f,:3]=FORA;o[f,3]=255
        return Image.fromarray(o)
# --- formas (coordenadas em px do ícone) -------------------------------------------------------------------------------
def eixo(a,b):
    """Coordenadas ao longo (0 a L) e através do segmento a-b."""
    (ax,ay),(bx,by)=a,b;L=np.hypot(bx-ax,by-ay);ux,uy=(bx-ax)/L,(by-ay)/L;dx,dy=X-ax,Y-ay;return dx*ux+dy*uy,-dx*uy+dy*ux,L
def cano(a,b,r0,r1=None):
    """Cilindro (ou cone cortado) de a até b: máscara, altura, ao longo, através."""
    r1=r0 if r1 is None else r1;u,w,L=eixo(a,b);r=r0+(r1-r0)*np.clip(u/L,0,1);m=(u>=0)&(u<=L)&(np.abs(w)<=r);return m,np.sqrt(np.maximum(0,r*r-w*w)),u,w
def bola(cx,cy,r,ry=None):
    ry=ry or r;q=((X-cx)/r)**2+((Y-cy)/ry)**2;return q<=1,np.sqrt(np.maximum(0,1-q))*min(r,ry)
def anel(cx,cy,r,g,ry=None):
    """Aro de raio r e grossura g (metade)."""
    ry=ry or r;k=np.hypot((X-cx)/r,(Y-cy)/ry);w=(k-1)*min(r,ry);return np.abs(w)<=g,np.sqrt(np.maximum(0,g*g-w*w))
def poli(pts):
    """Polígono: máscara e distância até a borda (para chanfro)."""
    m=np.zeros((N,N),bool);d=np.full((N,N),99.);n=len(pts)
    for i in range(n):
        (x0,y0),(x1,y1)=pts[i],pts[(i+1)%n];c=((y0>Y)!=(y1>Y))&(X<(x1-x0)*(Y-y0)/((y1-y0) or 1e-9)+x0);m^=c
        L=max(1e-9,(x1-x0)**2+(y1-y0)**2);t=np.clip(((X-x0)*(x1-x0)+(Y-y0)*(y1-y0))/L,0,1);d=np.minimum(d,np.hypot(X-x0-t*(x1-x0),Y-y0-t*(y1-y0)))
    return m,np.where(m,d,0)
chanfro=lambda d,larg,alt:np.minimum(d/larg,1)*alt
