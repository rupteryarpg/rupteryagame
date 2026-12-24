"""Gente das quests: a Cartógrafa (praça da cidade) e quem se resgata nas rupturas, mais a gaiola de cristal. Quem chama é exporta.py.
A Cartógrafa e o Aprendiz usam a mesma capa azul-noite de forro laranja: dá para ver que são do mesmo ofício."""
from corpo import *
from moradores import base
CAPA='Nnbc'
def lasca(T,x,y,t,g=1):
    """Lasca de ruptura que flutua: cristal lapidado, claro de cima e da esquerda."""
    y=y+1.4*onda(t); T.carimbo(['..z..','.zqF.','zqqFF','zqqFD','.qFD.','..D..'] if g else ['.z.','zqF','qFD','.D.'],round(x)-2,round(y)-3)
    k=int(t*24)%12
    if k in(3,4): T.p(round(x)-1,round(y)-2,'W'); T.p(round(x),round(y)-3,'W')
    for i,(dx,dy) in enumerate(((-5,2),(4,-4),(5,3))):   # faíscas soltas em volta
        if (k+i*4)%12<3: T.p(round(x)+dx,round(y)+dy,'zFF'[i])
def tubo(T,a,b,capa='Y'):
    """tubo de couro com um mapa enrolado: tampas de latão e a ponta do papel"""
    T.traco([a,b],[4.6,4.6],lambda f,k:'M' if k>.45 else 'T' if k<-.45 else 'm')
    ux,uy=(b[0]-a[0])/math.dist(a,b),(b[1]-a[1])/math.dist(a,b)
    for f in (.12,.62):
        c=(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)
        for i in (-2,-1,0,1,2): T.p(c[0]-uy*i,c[1]+ux*i,capa if i<1 else 'o')
    T.bola((b[0]+ux*1.2,b[1]+uy*1.2),2.3,lambda u,v:'W' if u<-.2 and v<.2 else 'C' if v<.4 else 'a'); T.p(b[0]+ux*1.5,b[1]+uy*1.5,'T')
def cartografa(P):
    """Cartógrafa das rupturas: capuz, óculos de latão na testa, dois tubos de mapa cruzados nas costas e o mapa aberto na mão, com uma lasca de ruptura flutuando em cima."""
    T=Tela(W,H); q,o,b=base(P); faz=P.modo=='faz'; ar=P.ar
    tubo(T,(BX-2,q[1]+1+b*.2),(BX-13,o[1]-5+b*.4)); tubo(T,(BX-9,q[1]-1+b*.2),(BX-5,o[1]-12+b*.4))
    perna(T,(q[0]+1.6,q[1]),(BX+1.8+P.pes[1][0],CH+P.pes[1][1]),'BMm','BM',cano=3); perna(T,(q[0]-1.4,q[1]),(BX-1.4+P.pes[0][0],CH+P.pes[0][1]),'BMm','BM',cano=3)
    # capa por trás, aberta na frente; o forro laranja aparece na barra
    T.poli([(BX-6,o[1]),(BX+4,o[1]),(BX+4,q[1]+3),(BX-9-ar*.7,q[1]+6),(BX-9-ar*.5,q[1]+3)],lambda x,y:'N' if x<BX-6 or (x+y)%7==0 and y>q[1]-3 else 'n' if x<BX-2 else 'b')
    for x in range(round(BX-9-ar*.6),BX+3): T.p(x,q[1]+5-(x-BX+9)//5,'r' if x<BX-4 else 'o')
    pano(T,[(o[1],BX-2,BX+5),(q[1]-1,BX-3,BX+4),(q[1]+4,BX-3,BX+6)],'aLCC',(.45,))
    for x in range(-3,5): T.p(BX+x,q[1]-1,'M' if x!=2 else 'Y'); T.p(BX+x,q[1]-2,'M' if x!=2 else 'Y')
    for i in range(9): T.p(BX+4-i//3,o[1]+1+i,'M'); T.p(BX+3-i//3,o[1]+1+i,'M')            # tira do tubo atravessada no peito
    # mapa aberto, seguro pelas duas mãos
    mx,my=BX+7,q[1]-8+(1 if faz else 0)-ar//2
    for j in range(11):
        for i in range(14):
            y=my+j+(1 if i in(0,13) else 0)-(i-6)//6; c='a' if i in(0,13) else 'L' if i in(1,2,12) else 'C'
            if j in(0,10): c='a' if i%5 else 'T'
            T.p(mx+i-2,y,c)
    for i,j,c in ((1,3,'T'),(2,3,'T'),(3,4,'e'),(4,4,'e'),(5,5,'e'),(6,5,'e'),(7,4,'e'),(3,7,'T'),(4,7,'T'),(5,8,'T'),(8,7,'T'),(9,7,'T'),(9,8,'T'),(1,6,'T')): T.p(mx+i,my+j-(i-4)//6,c)
    T.carimbo(['F.F','.F.','F.F'],mx+7,my+1)                                                       # a ruptura marcada no mapa
    if faz:                                                                                           # a pena risca a rota
        k=P.i%24; px=mx+3+min(k,20)*.28; py=my+5+1.2*math.sin(k*.9)
        braco(T,(o[0]+3,o[1]+2),(px+1,py+2),'Nnb','mT',larg=(4,3.4,2.6)); T.traco([(px,py),(px+4,py-8)],[1,2.8],lambda f,u:'B' if f<.14 else 'W')
    else: braco(T,(o[0]+3,o[1]+2),(mx+1,my+10),'Nnb','mT',larg=(4,3.4,2.6))
    braco(T,(o[0]-4,o[1]+2),(mx-1,my+8),'Nnb','MT',larg=(4.2,3.6,2.8),l=(6,6)); T.p(mx-2,my+8,'m')
    # cabeça com capuz
    pescoco(T,P,o,'m'); hx,hy=BX-4,o[1]-9+P.h
    rosto(T,hx,hy,'escura',P,'q'); T.p(hx+6,hy+7,'V')
    T.carimbo(['....nbbbb...','..nnbbbbbb..','.Nnnbbbbbbbo','.Nnnbbbbbbbo','NNnnb.......','NNnn........','NNnn........','NNnn........','.Nnnb.......','.NNnnb......','..NNnnbb....'],hx-3,hy-4)
    T.carimbo(['WWWW','WWW.','WW..','W...'],hx+1,hy+1); T.p(hx+1,hy+5,'W')                                 # mecha branca
    T.carimbo(['oYYoYYo','YzqYzqY','oYYoYYo'],hx+1,hy-3)                                              # óculos de latão na testa
    T.p(hx+8,hy-2,'o'); T.traco([(hx-3,hy+8),(hx-7-ar*.5,hy+11+ar*.3)],[2.6,1],lambda f,k:'r' if k>0 else 'o')
    lasca(T,mx+6,my-7,P.t if P.modo!='anda' else P.t)
    return T
def aprendiz(P):
    """Aprendiz: cabelo ruivo espetado, a capa curta da Cartógrafa, uma bolsa grande demais e o mapa enrolado. Em 'faz' está preso: mãos na gaiola, encolhido."""
    T=Tela(W,H); q,o,b=base(P,8); o=(o[0],o[1]+1); preso=P.modo=='faz'; ar=P.ar; tr=(1 if preso and P.i%8 in(5,6) else 0)
    if not preso: tubo(T,(BX-1,q[1]+1),(BX-9,o[1]-4+b*.4),'A')
    perna(T,(q[0]+1.6,q[1]),(BX+1.8+P.pes[1][0],CH+P.pes[1][1]),'xIi','BM',l=(4,4),larg=(4,3.4,2.8)); perna(T,(q[0]-1.4,q[1]),(BX-1.2+P.pes[0][0],CH+P.pes[0][1]),'xIi','Mm',l=(4,4),larg=(4,3.4,2.8))
    pano(T,[(o[1],BX-4,BX+4),(q[1],BX-4,BX+4),(q[1]+2,BX-4,BX+5)],'aLCW',(.5,))
    T.poli([(BX-5,o[1]),(BX+2,o[1]),(BX-1,q[1]-1),(BX-7-ar*.6,q[1]+2)],lambda x,y:'N' if x<BX-4 else 'n' if x<BX-2 else 'b')
    for x in range(round(BX-7-ar*.5),BX-1): T.p(x,q[1]+1-(x-BX+7)//4,'o' if x>BX-5 else 'r')
    for x in range(-4,5): T.p(BX+x,q[1]-1,'M' if x!=2 else 'Y')
    T.carimbo(['MmmmT','MmTmT','MmYmT','MMmmm','.MMM.'],BX+1,q[1]-1)                                   # bolsa
    for i in range(8): T.p(BX-2+i//2,o[1]+1+i,'M')
    if preso:
        braco(T,(o[0]-3,o[1]+2),(BX+6,o[1]+2+tr),'nbc','tL',larg=(3.6,3.2,2.6)); braco(T,(o[0]+2,o[1]+2),(BX+8,o[1]+5+tr),'nbc','tL',larg=(3.6,3.2,2.6))
    else:
        braco(T,(o[0]-3,o[1]+2),(BX-5+1.2*P.balanco,q[1]),'nbc','tL',larg=(3.6,3.2,2.6))
        m=(BX+8,q[1]-4-ar//2); T.traco([(m[0]-4,m[1]+2),(m[0]+5,m[1]-3)],[3.4,3.4],lambda f,k:'a' if k>.4 else 'W' if k<-.3 else 'C'); T.p(m[0]+5,m[1]-3,'T'); T.p(m[0],m[1],'e')
        braco(T,(o[0]+3,o[1]+2),m,'nbc','tL',larg=(3.6,3.2,2.6))
    pescoco(T,P,o,'t'); hx,hy=BX-4+(tr if preso else 0),o[1]-9+P.h
    rosto(T,hx,hy,'clara',P,'i'); T.p(hx+6,hy+7,'V'); T.p(hx+5,hy+6,'r'); T.p(hx+3,hy+6,'t')
    T.carimbo(['....o..A..o..','.r.ooAoAAoA..','..roooAooAAo.','.rrooooAooooA','rrooooooooo.o','.rroo........','rroo.........','.rro.........','..ro.........'],hx-2,hy-5)
    return T
def gaiola(i,frente,n=8):
    """Gaiola de cristal da ruptura, 44 x 54: as lascas de trás e as da frente vêm separadas, para o preso ficar no meio. A luz corre de lasca em lasca."""
    T=Tela(W,H); X,Y=BX+1,CH
    L=[(-15,-34,5.4,-2),(-8,-41,5,-1),(6,-42,5,1),(14,-35,5.2,2)] if not frente else [(-17,-25,5.6,-3),(-9,-13,5.4,-1),(0,-9,5,0),(9,-14,5.2,1),(17,-26,5.6,3)]
    for k,(x,h,l,incl) in enumerate(L):
        a=(X+x,Y-(2 if abs(x)>12 else 0)+(2 if frente else -3)); p1=(X+x*.92+incl,a[1]+h); g=(i-k*2-(0 if frente else 1))%n
        def tom(px,py,a=a,p1=p1,l=l,g=g):
            f=(a[1]-py)/(a[1]-p1[1]); u=(px-(a[0]+(p1[0]-a[0])*f))/(l*.5)
            brilha=abs(f-g/(n-1))<.13
            if u<-.45: return 'S' if brilha else 'p'
            if u<.05: return 'W' if brilha else 'F'
            if u<.5: return 'p' if brilha else 'f'
            return 'D'
        T.poli([(a[0]-l*.5,a[1]),(a[0]-l*.56,a[1]+h*.3),(p1[0]-l*.22,p1[1]+5),(p1[0],p1[1]),(p1[0]+l*.3,p1[1]+6),(a[0]+l*.5,a[1]+h*.35),(a[0]+l*.5,a[1])],tom)
    for x in range(-19,20):                                                                       # pé de cristal quebrado em volta
        y=Y+(1+2.2*math.sqrt(max(0,1-(x/19.5)**2)) if frente else -1-3*math.sqrt(max(0,1-(x/19.5)**2)))
        c='F' if (x*7+3)%5<2 else 'f' if (x*3)%4 else 'p'; T.p(X+x,y,c); T.p(X+x,y+1,'D')
        if (x*5+2)%9==0: T.p(X+x,y-1,'p'); T.p(X+x,y-2,'S')
    return T
QUESTS=dict(cartografa=cartografa,aprendiz=aprendiz)
