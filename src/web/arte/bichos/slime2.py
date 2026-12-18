"""Slime de fantasia: gosma sem rosto, borda irregular, bolhas e brilho; ergue uma coluna para bater."""
from pixel import *
import cv2
PAL=cores({'0':'d3fc7e','1':'99e65f','2':'5ac54f','3':'33984b','4':'1e6f50','5':'134c4c','6':'0c2e44',
 'A':'94fdff','B':'0cf1ff','C':'00cdf9','D':'0098dc','E':'0069aa','F':'00396d','G':'0c2e44'})
ID=PAL.ID
TONS={'verde':['0','1','2','3','4','5','6'],'azul':['A','B','C','D','E','F','G']}
def gota(t,cx,cy,rx,ry,fase,amp=.08,chao=0):
    """máscara de bolha com borda ondulada; base reta no chão"""
    dx=t.PX-cx;dy=t.PY-cy;th=np.arctan2(dy/ry,dx/rx);r=np.hypot(dx/rx,dy/ry)
    w=1+amp*(np.sin(3*th+fase)+.6*np.sin(5*th-1.7*fase+1)+.4*np.sin(2*th+.5*fase+2))
    return (r<=w)&(t.PY<chao)
def sombreia(t,m,tons,brilho=True):
    u=m.astype(np.uint8);d=cv2.distanceTransform(u,cv2.DIST_L2,3)
    h=np.sqrt(d)*1.6;gy,gx=np.gradient(h);n=np.dstack([-gx,-gy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    s=n[...,0]*LUZ[0]+n[...,1]*LUZ[1]+n[...,2]*LUZ[2]-np.clip(t.PY+6,0,9)*.012
    # tons por fatia: quase tudo no verde vivo, sombra só embaixo e na borda
    v=s[m];q=np.percentile(v,[86,40,16,6]) if v.size else [0,0,0,0]
    k=np.full(m.shape,5);k[s>q[3]]=4;k[s>q[2]]=3;k[s>q[1]]=2;k[s>q[0]]=1
    for i,tom in enumerate(tons):t.a[m&(k==i)]=t.ID[tom]
    # base escura onde encosta no chão
    t.a[m&(t.PY>-1.2)]=t.ID[tons[4]]
    return d
BOLHAS=[(-.5,-.3,1.8),(-.05,-.55,1.4),(.38,-.35,1.7),(.6,.05,1.2),(-.3,.2,1.4),(.12,0,1.9),(-.78,0,1.1),(.3,.38,1.1)]
def bolhas(t,m,cx,cy,rx,ry,tons,d,dx=0):
    for n,(bx_,by_,r) in enumerate(BOLHAS):
        x=cx+bx_*rx+dx;y=cy+by_*ry
        X=math.floor(x+.5)+t.AX;Y=math.floor(y+.5)+t.FOOT
        if not(0<=X<t.W and 0<=Y<t.H) or d[Y,X]<r+1.2:continue
        if r>=1.6:   # bolha grande: anel redondo com miolo claro
            for j,row in enumerate([".44.","4224","4214",".44."]):
                for i,c in enumerate(row):
                    if c!='.':t.put(x-1.5+i,y-1.5+j,tons[int(c)])
        elif r>=1.3:   # média: losango
            for i,j in ((0,-1),(-1,0),(1,0),(0,1)):t.put(x+i,y+j,tons[4])
            t.put(x,y,tons[1])
        else:          # pingo escuro com reflexo
            t.put(x,y,tons[4]);t.put(x+1,y,tons[3]);t.put(x,y-1,tons[1])
def frame(cor='verde',larg=1.,alt=1.,dx=0,fase=0.,coluna=0.,inclina=0.,poça=0.,flash=False,amp=.1):
    T=TONS[cor];t=Tela(pal=PAL)
    rx=17*larg*(1+.35*poça);ry=11*alt*(1-.6*poça);cx=dx;cy=-ry*.82
    m=gota(t,cx,cy,rx,ry,fase,amp)
    if coluna>0:   # pseudópode: coluna que sobe da frente e se inclina para o alvo
        H=ry*2.2*coluna;base=(cx+rx*.25,cy);topo=(cx+rx*.25+inclina*H*.55,cy-H)
        for k in range(14):
            u=k/13;x=base[0]+(topo[0]-base[0])*u+math.sin(u*2.4+fase)*1.2;y=base[1]+(topo[1]-base[1])*u;w=7.5-4*u+2.2*(u>.85)
            m|=((t.PX-x)/w)**2+((t.PY-y)/2.4)**2<=1
    sh=sombreia(t,m,T)
    bolhas(t,m,cx,cy,rx,ry,T,sh)
    # brilho molhado no alto à esquerda
    if poça<.7:
        for i,j in ((-.55,-.62),(-.48,-.66),(-.4,-.7),(-.62,-.55),(-.3,-.78)):t.put(cx+i*rx,cy+j*ry*1.05,T[0])
    # gotas escorrendo na base
    return finaliza(t,flash='0' if flash else None)
if __name__=='__main__':
    folha([frame(),frame(fase=1.3,larg=1.06,alt=.94),frame(coluna=.8,inclina=.5,larg=.85,alt=.8),frame(cor='azul',fase=2),frame(poça=.8)],6,'/tmp/slime2.png',crop=(26,44,92,88))
