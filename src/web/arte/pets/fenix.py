"""Fênix: o tempo e o caminho das asas foram medidos quadro a quadro na fênix que o Guthierre aprovou; o desenho é nosso."""
import math
from pixel import *
W,H=48,48; BX,BY=26,27           # peito em repouso
# 8 poses do voo. braço, mão (atrasa), abertura das penas, comprimento, altura do corpo
BRACO=[108,122,148,176,203,206,168,128]
MAO  =[122,142,172,204,236,252,238,186]
ABRE =[.75,.95,1.15,1.1,.8,.5,.45,.6]
COMP =[1,1.02,1.05,1.05,.98,.86,.8,.92]
SOBE =[-1.6,-2,-1,1.4,2.4,2.4,1.4,0]   # corpo sobe quando a asa empurra o ar
def asa(T,s,b,m,ab,cp,longe,cor=('vrOoo','rOAYy','O'),tam=1):
    """s ombro. Penas do braço (4) e da mão (4), da de dentro para a de fora; a cobertura escura vai por cima."""
    esp=lambda a:180-a+14 if longe else a
    k=(.84 if longe else .97)*cp*tam; sinal=-1 if longe else 1
    pulso=anda(s,esp(b),5.6*k); ponta=anda(pulso,esp(m),4*k)
    tons=cor[0] if longe else cor[1]
    ent=lambda u,v,q:(u[0]+(v[0]-u[0])*q,u[1]+(v[1]-u[1])*q)
    P=[(ent(s,pulso,q),b+(m-b)*.5*q+(80-26*q)*ab,(8.4+2.2*q)) for q in (.05,.35,.65,.95)]
    P+=[(ent(pulso,ponta,q),m+(50-52*q)*ab,(10.4-.5*i)) for i,q in enumerate((.1,.45,.75,1))]
    n=len(P)
    for i,(r,a,l) in enumerate(P):
        a=esp(a); l*=k; meio=anda(r,a,l*.55); fim=anda(meio,a+sinal*10,l*.45)
        T.traco([r,meio,fim],[3,3.4,2.8,1.1],lambda f,q:tons[1] if f<.42 else tons[2] if f<.68 else tons[3] if f<.92 else tons[4])
        if i%2==0: T.traco([anda(r,a,l*.35),meio,anda(fim,a,-1.4)],[.9,.9],lambda f,q:tons[0] if f<.35 else tons[1] if f<.75 else tons[2])
    T.traco([s,pulso,ponta],[2.8,2.6,1.6],lambda f,q:tons[0] if q*sinal<.25 else tons[1])
    if not longe: T.traco([anda(s,esp(b)-90,1.1),anda(pulso,esp(b)-90,1.1),anda(ponta,esp(m)-90,.7)],[1,1],lambda f,q:cor[2])
CABECA=dict(normal=[
 "yy.........",
 ".AYy.yY....",
 "...AYYYA...",
 "yYYAYYYoo..",
 ".AAYYYkWo..",
 "...oYYkoCC.",
 "...Ooooo.a."],)
PISCA={(6,4):'o',(7,4):'o',(6,5):'s',(7,5):'s'}
def corpo(T,x,y,inc,pisca=False):
    # inc: quanto o corpo aponta para cima (graus). Peito claro, dorso vermelho.
    rabo=anda((x,y),200+inc*.6,6.5)
    T.traco([(x+1.5,y-1.5),(x-1,y+.6),rabo],[6.2,5.8,2.4],lambda f,q:'Y' if q<-.45 and f<.5 else 'A' if q<-.1 and f<.6 else 'O' if q<.5 else 'r')
    pesc=(x+4.2,y-4.6); T.traco([(x+1,y-1),pesc],[4.8,3.6],lambda f,q:'Y' if q>.35 else 'o' if q>-.2 else 'O')
    return rabo,pesc
def cauda(T,r,ang,esp):
    # três plumas: cada elo segue o de antes com atraso
    for j,(d,l,tons) in enumerate(((-13,3.1,'rOAY'),(15,3.0,'rOoA'),(0,3.9,'OAYy'))):
        p=[r]
        for i,a in enumerate(ang): p.append(anda(p[-1],a+d*(.5+.5*i/3),l))
        T.traco(p,[2.2,1.8,2.2,2.6,1.2],lambda f,q,t=tons:t[min(3,int(f*4))])
def quadro(t,n=8,forca=1,pisca=False,planar=0):
    """t em poses (0 a 8). forca: tamanho da batida. planar: 0 a 1 mistura a asa aberta parada."""
    T=Tela(W,H); g=lambda v,d=0:ciclo(v,(t-d)%8)
    mx=lambda v,alvo,d=0:(g(v,d)*(1-planar)+alvo*planar)
    med=lambda v:sum(v)/8
    f=lambda v,alvo,d=0:mx([med(v)+(q-med(v))*forca for q in v],alvo,d)
    y=BY-f(SOBE,0); x=BX
    inc=f([8,6,0,-6,-8,-4,2,6],0,.6)
    b,m,ab,cp=f(BRACO,158),f(MAO,176,.0),f(ABRE,1),f(COMP,1.05)
    s=(x-.5,y-2.2)
    asa(T,(x+2.6,y-2.4),b,m,ab,cp,True)
    # a cauda sente a subida do corpo 1 pose depois, e cada elo mais 0,7
    ang=[200+inc*.4-9*forca*(1-planar)*(ciclo(SOBE,(t-1-.7*i-1)%8)-ciclo(SOBE,(t-1-.7*i+1)%8))*(.5+.35*i)*-.55+3*i for i in range(4)]
    rabo=anda((x,y),200+inc*.6,5.5); cauda(T,rabo,ang,0)
    _,pe=corpo(T,x,y,inc)
    for dx in (0,2.2): T.traco([(x-1+dx,y+2.6),(x-3+dx,y+4.4)],[1.1,1.1],lambda f,q:'a' if f<.6 else 'm')
    lin=CABECA['normal']; hx,hy=round(pe[0]-4.6),round(pe[1]-4.6)
    T.limpa().carimbo(lin,hx,hy)
    if pisca:
        for (i,j),c in PISCA.items(): T.p(hx+i,hy+j,c)
    A=Tela(W,H); asa(A,s,b,m,ab,cp,False)
    # sombra da asa no corpo: separa as duas massas
    for (i,j) in list(A.d):
        for di,dj in ((1,0),(0,1),(1,1)):
            u=(i+di,j+dj)
            if u in T.d and u not in A.d and T.d[u] not in 'kWCa': T.d[u]='r' if u[0]<x-6 else 's' if T.d[u] in 'YAyo' else 'v'
    T.cola(A)
    return T.limpa().img()

def pluma(i):
    """A pena que cai da asa até o herói: balança de um lado para o outro enquanto desce."""
    T=Tela(16,16); a=[62,40,14,-14,-34,-14,14,40][i]; c=(8,8); r=anda(c,a+180,5); f=anda(c,a+10,5.4)
    T.traco([r,c,f],[1.2,3.4,3.2,1],lambda u,q:'O' if u<.3 else ('A' if q>0 else 'o') if u<.6 else ('Y' if q>-.2 else 'A') if u<.9 else 'y')
    T.traco([r,anda(c,a,2)],[.9,.9],lambda u,q:'C')
    return T.img()
