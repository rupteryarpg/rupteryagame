from elfo import *
import cv2
from math import sin as S,cos as C,pi
def gira(a,ang,piv=(0,-12)):
    """gira o desenho (antes do contorno) em torno do quadril e assenta no chão"""
    M=cv2.getRotationMatrix2D((piv[0]+AX,piv[1]+FOOT),-ang,1);b=cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_NEAREST)
    ys=np.nonzero(b.any(1))[0];b=np.roll(b,FOOT-1-ys.max(),0);return b
class F:
    def __init__(s,fx=None,flash=False,giro=0,dx=0,dy=0,**kw):
        a,P=frame(**kw)
        if giro:a=gira(a,giro)
        if dx or dy:a=np.roll(np.roll(a,dy,0),dx,1)
        s.P=P;s.a=finish(a)
        if flash:s.a[s.a>0]=ID['W']
        if fx:fx(s.a,P)
def pf(a,x,y,c):
    X=int(round(x))+AX;Y=int(round(y))+FOOT
    if 0<=X<W and 0<=Y<H and a[Y,X]==0:a[Y,X]=ID[c]
def idle():
    o=[]
    for i in range(12):
        j=i%6;b=[0,0,1,1,1,0][j]
        o.append(F(bob=b,cabelo=[0,-.3,-.7,-1,-.7,-.3][j],arco=(9,-21+(j in(2,3))*0),mao=(3,-20),eye='closed' if i==9 else 'open'))
    return o
def walk():
    o=[]
    def foot(p):
        p%=1
        return (lerp(7,-6,p/.5),0) if p<.5 else (lerp(-6,7,(p-.5)/.5),round(3*S(pi*(p-.5)/.5)))
    for i in range(8):
        p=i/8;n=foot(p);f=foot(p+.5);b=[1,1,0,-1,1,1,0,-1][i]
        kn=lambda q:2.2 if q[1]>0 else 0
        o.append(F(bob=b,ux=1,hx=.6,pernas=((round(f[0]),f[1],kn(f)),(round(n[0]),n[1],kn(n))),
          cabelo=-2.4+.9*S(4*pi*p),arco=(10+1.2*C(2*pi*p),-21),ang=10+3*C(2*pi*p),mao=(2.2-2.6*C(2*pi*p),-19.5)))
    return o
def mira(t,ang=0,g=(14,-27),rec=13.):
    th=math.radians(ang);fr=np.array([C(th),S(th)]);g=np.array(g,float);m=g-fr*(3+rec*t);return dict(arco=tuple(g),ang=ang,puxa=t,mao=tuple(m),baixo=False)
def attack():
    o=[];A=o.append;P=dict(pernas=((-5,0,0),(4,0,0)))
    A(F(bob=1,arco=(11,-23),ang=5,mao=(4,-22)))                                 # ergue o arco
    A(F(**P,**mira(.0),flecha=True,hx=.5))                                      # encaixa a flecha
    A(F(**P,**mira(.5),flecha=True,ux=-.6,hx=.8,cabelo=-.5))                    # puxa
    A(F(**P,**mira(1),flecha=True,ux=-1,hx=1,cabelo=-1))                        # corda cheia
    A(F(**P,**mira(1),flecha=True,ux=-1,hx=1,cabelo=-1,eye='open'))
    def solta(a,P_):                                                            # rastro da flecha saindo
        for k in range(9):pf(a,24+k*2,-27,'W' if k<5 else 'w')
    A(F(**P,arco=(15,-27),ang=0,mao=(-3,-27),baixo=False,ux=0,hx=.6,cabelo=1.2,fx=solta))
    A(F(**P,arco=(14,-27),ang=3,mao=(-2,-26),baixo=False,ux=0,cabelo=.6))
    A(F(bob=1,arco=(11,-23),ang=6,mao=(2,-21)))
    return o
def alto():                                                                     # salva para o céu (chuva de flechas)
    o=[];A=o.append;P=dict(pernas=((-6,0,0),(4,0,0)));an=-52;g=(9,-35)
    A(F(bob=1,arco=(11,-25),ang=-10,mao=(4,-22)))
    A(F(**P,**mira(.1,-30,(10,-31)),flecha=True,hy=-.5,hx=-.5))
    A(F(**P,**mira(.55,an,g,12),flecha=True,ux=-1,hx=-1,hy=-1,cabelo=.8))
    A(F(**P,**mira(1,an,g,12),flecha=True,ux=-1.5,hx=-1.5,hy=-1,cabelo=1.4,bob=1))
    A(F(**P,**mira(1,an,g,12),flecha=True,ux=-1.5,hx=-1.5,hy=-1,cabelo=1.4,bob=1))
    def solta(a,P_):
        for k in range(8):pf(a,17+k*1.3,-45-k*1.7,'W' if k<4 else 'w')
    A(F(**P,arco=(10,-35),ang=an,mao=(0,-25),baixo=False,ux=-.5,hx=-1,hy=-1,cabelo=-.6,fx=solta))
    A(F(**P,arco=(10,-34),ang=an+6,mao=(1,-24),baixo=False,hx=-.6,hy=-.5,cabelo=-.3))
    A(F(bob=1,arco=(11,-25),ang=-8,mao=(3,-21)))
    return o
def salto():                                                                    # salto para trás
    o=[];A=o.append
    A(F(bob=3,pernas=((-5,0,2.5),(4,0,2.5)),arco=(10,-20),mao=(3,-18),cabelo=-.6,hx=.6))        # agacha
    A(F(dy=-5,dx=-1,pernas=((-1,2,-2),(6,3,2.5)),arco=(12,-24),ang=20,mao=(5,-22),cabelo=3,hx=1,quadril=-1))
    A(F(dy=-8,dx=-2,pernas=((0,4,-2.5),(7,5,2)),arco=(13,-25),ang=26,mao=(6,-23),cabelo=4.5,hx=1.4,quadril=-1.5))
    A(F(dy=-6,dx=-2,pernas=((-2,2,-1.5),(7,4,1.5)),arco=(13,-24),ang=22,mao=(6,-22),cabelo=4,hx=1.2,quadril=-1))
    A(F(bob=3,pernas=((-7,0,1),(5,0,3)),arco=(11,-20),ang=14,mao=(4,-18),cabelo=1.5,hx=1))     # pousa
    A(F(bob=1,pernas=((-5,0,0),(4,0,0)),arco=(10,-21),mao=(3,-20),cabelo=-.4))
    return o
REC=dict(bob=1,ux=-3,hx=-1.4,eye='hurt',arco=(8,-23),ang=-6,mao=(1,-23),cabelo=3,pernas=((-5,0,0),(5,1,1)),quadril=1)
def hurt():
    return [F(flash=True,**REC),F(**REC),F(**{**REC,'ux':-2,'cabelo':1.6}),F(bob=1,ux=-1,cabelo=.6)]
def death():
    o=[F(flash=True,**REC),F(**{**REC,'bob':2})]
    cai=dict(eye='closed',pernas=((-4,0,0),(3,0,0)),arco=(8,-20),ang=30,mao=(4,-19))
    o.append(F(**{**cai,'eye':'hurt','pernas':((-6,0,1),(4,1,2))},giro=-20,cabelo=3,dx=-1))
    o.append(F(**cai,giro=-46,cabelo=3.5,dx=-1))
    o.append(F(**cai,giro=-72,cabelo=3.5,dx=1))
    for c,y in ((4,-1),(3.4,0),(3,0),(3,0),(3,0)):o.append(F(**cai,giro=-90,cabelo=c,dx=4,dy=y))
    return o
ANIMS=dict(idle=idle,walk=walk,attack=attack,alto=alto,salto=salto,hurt=hurt,death=death)
def folha(fr,s,path,crop=(14,18,104,90)):
    ims=[]
    for f in fr:
        im=img(f.a).convert('RGBA');o=Image.new('RGBA',im.size,(112,128,116,255));o.alpha_composite(im);o=o.crop(crop);ims.append(o.resize((o.width*s,o.height*s),0))
    n=len(ims);o=Image.new('RGBA',(n*(ims[0].width+3),ims[0].height),(50,50,50,255))
    for i,im in enumerate(ims):o.paste(im,(i*(im.width+3),0))
    o.save(path)
if __name__=='__main__':
    import sys
    for k in sys.argv[1:] or ANIMS:folha(ANIMS[k](),4 if len(ANIMS[k]())>8 else 5,f'/tmp/e_{k}.png')
