"""Corpo dos moradores da cidade: pernas, braços, panos e cabeças, no pixel e na paleta dos heróis (arte/pets/pixel.py).
Todos olham para a direita. BX: meio do corpo; CH: linha do chão. Uma pose P traz o tempo (t de 0 a 1), o balanço do tronco (b, em px),
a cabeça que chega um quadro depois (h), o pano solto (ar), a mão livre (balanco) e os pés."""
import math,os,sys
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.join(AQUI,'..','pets')]
from pixel import *
W,H,BX,CH=78,62,36,55
onda=lambda t,f=0:math.sin(2*math.pi*(t-f))
class Pose:
    """modo: parado, anda ou faz (o trabalho de cada um). Quem anda dá um passo de `passo` px por pé apoiado."""
    def __init__(s,modo,i,n,passo=8.4,alto=2.6,abre=2.6,pisca=()):
        s.modo,s.i,s.n,s.t=modo,i,n,i/n; s.pisca=i in pisca
        k=i%12   # respiro: cada parte se mexe num quadro diferente (mão, pano solto, tronco, cabeça), então nenhum quadro repete o outro
        if modo=='anda':
            B=[1,1,0,0,1,1,0,0]; s.b=B[i%8]; s.h=B[(i-1)%8]-s.b; s.ar=[0,1,1,1,0,1,1,1][i%8]; s.balanco=onda(s.t); s.pes=[s.pe(0,passo,alto),s.pe(.5,passo,alto)]
        else:
            B=[0,0,1,1,2,2,2,2,1,1,0,0]; s.b=B[k]; s.h=B[k-1]-s.b; s.ar=[0,0,0,0,1,1,1,2,2,2,1,1][k]; s.balanco=.45 if 1<=k<6 else 0; s.pes=[(-abre,0),(abre,0)]
    def pe(s,fase,passo,alto,apoio=.55):
        u=(s.t-fase)%1
        if u<apoio: return (passo*(.5-u/apoio),0)
        v=(u-apoio)/(1-apoio); q=v*v*(3-2*v); return (passo*(q-.5),-alto*math.sin(math.pi*v)**.8)
def junta(a,b,l1,l2,lado):
    """cotovelo ou joelho entre a e b; lado 1 dobra para a frente, -1 para trás"""
    d=min(math.dist(a,b),l1+l2-.05); d=max(d,abs(l1-l2)+.1); g=math.atan2(b[1]-a[1],b[0]-a[0]); c=math.acos(max(-1,min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))))
    return (a[0]+l1*math.cos(g-lado*c),a[1]+l1*math.sin(g-lado*c))
def perna(T,q,pe,r,bota,larg=(4.2,3.6,3),l=(5,5),sola=4,cano=2):
    """r: três tons do pano (sombra, meio, luz); bota: (sombra, meio). pe: sola, no chão."""
    tn=(pe[0]-.6,pe[1]-1.6); j=junta(q,tn,l[0],l[1],1)
    T.traco([q,j,tn],list(larg),lambda f,k:r[0] if k>.35 else r[2] if k<-.45 and f<.6 else r[1])
    x,y=round(tn[0]-1.4),round(pe[1])
    for c in range(cano+1):
        for i in range(3): T.p(x+i,y-2-c,bota[1] if i else bota[0])
    for i in range(sola): T.p(x+i,y-1,bota[0] if i==0 else bota[1])
    T.p(x+3,y-2,bota[1])
def braco(T,o,m,r,pele,larg=(3.8,3.4,2.8),l=(4.6,4.4),lado=-1,mao=2):
    j=junta(o,m,l[0],l[1],lado)
    T.traco([o,j,m],list(larg),lambda f,k:r[0] if k>.3 else r[2] if k<-.4 and f<.7 else r[1])
    x,y=round(m[0]-mao/2),round(m[1]-mao/2)
    for i in range(mao):
        for h in range(mao): T.p(x+i,y+h,pele[1] if (i,h)!=(0,mao-1) else pele[0])
def pano(T,perfil,r,dobras=(),de=.42,barra=None):
    """Roupa do corpo por linhas: perfil [(y,esquerda,direita)...] de cima para baixo; r: quatro tons, do escuro ao claro. dobras: 0 a 1 na largura."""
    y0,y1=perfil[0][0],perfil[-1][0]
    for (ya,a0,b0),(yb,a1,b1) in zip(perfil,perfil[1:]):
        for y in range(round(ya),round(yb)):
            f=(y+.5-ya)/max(.01,yb-ya); xe=a0+(a1-a0)*f; xd=b0+(b1-b0)*f; F=(y+.5-y0)/(y1-y0); L,R=round(xe),round(xd)
            for x in range(L,R):
                u=(x+.5-L)/max(1,R-L); i=0 if u<.15 else 1 if u<.42 or u>.93 else 3 if .5<u<.86 and F<.4 else 2
                if F>de:
                    for d in dobras:
                        if abs(x+.5-L-d*(R-L)-(F-de)*(d-.5)*2)<.55: i=max(0,i-1 if u>.4 else 0)
                if barra and y>=round(yb)-1 and yb==y1: T.p(x,y,barra[0] if u<.3 else barra[1]); continue
                T.p(x,y,r[i])
PELES={'clara':'TtLC','media':'mTtL','escura':'BMmT','verde':'IiHh'}
def pescoco(T,P,o,c,x=0):
    """a cabeça que ainda não desceu não solta do corpo"""
    if P.h<0:
        for i in range(-1,4): T.p(BX+x+i,o[1]-1,c)
def rosto(T,x,y,pele,P,olho='k',barba=None):
    """Rosto de três quartos, 9 x 9, canto de cima à esquerda em (x,y). Dois olhos de 1 x 2; a piscada é a única coisa que mexe neles."""
    s,m,l,c=PELES[pele]
    T.carimbo(['..%s%s%s%s%s..'%(l,l,l,l,l),'.'+m+l*7,m+l*8,m+l*8,m*2+l*7,m*2+l*7,s+m*2+l*6,'.'+s+m*2+l*4,'...'+s+m*3+'.'],x,y)
    T.p(x+8,y+5,l); T.p(x+9,y+5,m)                 # nariz
    for ox in (4,7):
        if P.pisca: T.p(x+ox,y+4,s); T.p(x+ox,y+3,m)
        else: T.p(x+ox,y+3,'k'); T.p(x+ox,y+4,olho)
    if not barba: T.p(x+6,y+7,s)
