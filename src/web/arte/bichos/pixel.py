"""Desenho pixel a pixel: mapas de texto + paleta própria, com volume nos tubos e contorno escuro."""
import numpy as np, math
from PIL import Image
# A paleta do jogo: os monstros dos pacotes e o elfo usam só estas 64 cores (ENDESGA 64).
E64=set('''ff0040 131313 1b1b1b 272727 3d3d3d 5d5d5d 858585 b4b4b4 ffffff c7cfdd 92a1b9 657392 424c6e 2a2f4e 1a1932 0e071b
1c121c 391f21 5d2c28 8a4836 bf6f4a e69c69 f6ca9f f9e6cf edab50 e07438 c64524 8e251d ff5000 ed7614 ffa214 ffc825
ffeb57 d3fc7e 99e65f 5ac54f 33984b 1e6f50 134c4c 0c2e44 00396d 0069aa 0098dc 00cdf9 0cf1ff 94fdff fdd2ed f389f5
db3ffd 7a09fa 3003d9 0c0293 03193f 3b1443 622461 93388f ca52c9 c85086 f68187 f5555d ea323c c42430 891e2b 571c27'''.split())
class Paleta:
    """cores de um bicho: chave de uma letra (para os mapas) → hex"""
    def __init__(s,d):
        s.PAL={'K':'131313',**d};s.CH=['.']+list(s.PAL);s.ID={c:i for i,c in enumerate(s.CH)}
        fora=[c for c,v in s.PAL.items() if v.lower() not in E64];assert not fora,'cores fora da paleta do jogo: '+str(fora)
        s.RGB=np.array([[0,0,0,0]]+[[int(s.PAL[c][i:i+2],16) for i in (0,2,4)]+[255] for c in s.CH[1:]],np.uint8)
ATUAL=[None]
def cores(d):
    p=Paleta(d);ATUAL[0]=p;return p
class Tela:
    def __init__(s,W=112,H=96,AX=56,FOOT=84,pal=None):
        s.pal=pal or ATUAL[0];s.ID=s.pal.ID
        s.W,s.H,s.AX,s.FOOT=W,H,AX,FOOT;s.a=np.zeros((H,W),np.uint8)
        YY,XX=np.mgrid[0:H,0:W];s.PX=XX-AX+.5;s.PY=YY-FOOT+.5
    def put(s,x,y,c):
        x=math.floor(x+.5)+s.AX;y=math.floor(y+.5)+s.FOOT
        if 0<=x<s.W and 0<=y<s.H:s.a[y,x]=s.ID[c]
    def mapa(s,rows,x,y,flip=False):
        for j,r in enumerate(rows):
            if flip:r=r[::-1]
            for i,c in enumerate(r):
                if c not in '. ':s.put(x+i,y+j,c)
    def camada(s):return Tela(s.W,s.H,s.AX,s.FOOT,s.pal)
    def cola(s,o,linha='K'):
        m=o.a>0
        if linha:
            r=anel(m)&(s.a>0);s.a[r]=s.ID[linha]
        s.a[m]=o.a[m]
    def dentro(s,pts):
        m=np.zeros((s.H,s.W),bool);n=len(pts);PX,PY=s.PX,s.PY
        for i in range(n):
            x1,y1=pts[i];x2,y2=pts[(i+1)%n]
            if y1!=y2:m^=((y1>PY)!=(y2>PY))&(PX<(x2-x1)*(PY-y1)/(y2-y1)+x1)
        return m
    def poli(s,pts,c):m=s.dentro(pts);s.a[m]=s.ID[c];return m
    def tubo(s,p,q,w0,w1,tons,lado=None):
        p=np.array(p,float);q=np.array(q,float);d=q-p;L=np.hypot(*d)+1e-6;d/=L;n=np.array([-d[1],d[0]])
        if n[1]<0 or (abs(n[1])<1e-6 and n[0]>0):n=-n
        m=s.dentro([p-n*w0/2,q-n*w1/2,q+n*w1/2,p+n*w0/2])
        k=((s.PX-p[0])*n[0]+(s.PY-p[1])*n[1]);al=np.clip(((s.PX-p[0])*d[0]+(s.PY-p[1])*d[1])/L,0,1);w=w0+(w1-w0)*al;k=k/(w/2+1e-6)
        s.a[m]=s.ID[tons[1] if len(tons)>1 else tons[0]]
        s.a[m&(k<-.35)]=s.ID[tons[0]]
        if len(tons)>2:s.a[m&(k>.45)]=s.ID[tons[2]]
        return m
    def esfera(s,cx,cy,rx,ry,tons,cortes=(.6,.25,-.1,-.45),rot=0.,clip=None,so_vazio=False):
        c,si=math.cos(rot),math.sin(rot);dx=s.PX-cx;dy=s.PY-cy;u=(dx*c+dy*si)/rx;v=(-dx*si+dy*c)/ry
        r2=u*u+v*v;m=r2<=1
        if clip is not None:m&=clip
        if so_vazio:m&=s.a==0
        nx=u*c-v*si;ny=u*si+v*c;nz=np.sqrt(np.clip(1-r2,0,1));d=nx*LUZ[0]+ny*LUZ[1]+nz*LUZ[2]
        t=np.full(m.shape,len(tons)-1)
        for i,k in enumerate(cortes[:len(tons)-1]):t[(d>k)&(t==len(tons)-1)]=i
        for i,tom in enumerate(tons):s.a[m&(t==i)]=s.ID[tom]
        return m
    def linha(s,pts,c):
        for i in range(len(pts)-1):
            p=np.array(pts[i],float);q=np.array(pts[i+1],float);n=int(max(abs(q-p).max(),1))*2
            for k in range(n+1):x,y=p+(q-p)*k/n;s.put(x,y,c)
    def contorno(s,c='K'):
        r=anel(s.a>0);s.a[r]=s.ID[c];return s
    def rgba(s):return s.pal.RGB[s.a]
    def tinge(s,c):s.a[s.a>0]=s.ID[c]
LUZ=np.array([-.5,-.72,.48]);LUZ/=np.linalg.norm(LUZ)
def finaliza(t,giro=0,piv=(0,-10),dx=0,dy=0,flash=None):
    """gira o desenho (antes do contorno) e assenta no chão; depois contorno preto e, se pedido, clarão"""
    import cv2
    if giro:
        M=cv2.getRotationMatrix2D((piv[0]+t.AX,piv[1]+t.FOOT),-giro,1);t.a=cv2.warpAffine(t.a,M,(t.W,t.H),flags=cv2.INTER_NEAREST)
        ys=np.nonzero(t.a.any(1))[0];t.a=np.roll(t.a,t.FOOT-1-ys.max(),0)
    if dx or dy:t.a=np.roll(np.roll(t.a,dy,0),dx,1)
    t.contorno()
    if flash:t.tinge(flash)
    return t
def anel(m):
    r=np.zeros_like(m);r[1:]|=m[:-1];r[:-1]|=m[1:];r[:,1:]|=m[:,:-1];r[:,:-1]|=m[:,1:];return r&~m
def img(a):return Image.fromarray(a if a.ndim==3 else ATUAL[0].RGB[a])
def folha(quadros,s,path,fundo=(112,128,116),crop=None,grade=False):
    ims=[]
    for f in quadros:
        im=Image.fromarray(f.rgba() if isinstance(f,Tela) else f).convert('RGBA');o=Image.new('RGBA',im.size,fundo+(255,));o.alpha_composite(im)
        if crop:o=o.crop(crop)
        ims.append(o.resize((o.width*s,o.height*s),0))
    o=Image.new('RGBA',(len(ims)*(ims[0].width+3),ims[0].height),(50,50,50,255))
    for i,im in enumerate(ims):o.paste(im,(i*(im.width+3),0))
    o.save(path)
