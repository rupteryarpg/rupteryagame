"""Os que não cabem no esqueleto de quatro patas: aves (asa de pena da fênix), asa de couro, chama, olho, gosma e serpente."""
import math
from pixel import *
import fenix as X, bichos as B
from fichas import FICHAS
W,H=56,52; BX,BY=30,29; CH=45
sen=lambda t:math.sin(2*math.pi*t)
# ── Aves ──
AVES=dict(
 corvo=dict(asa=dict(cor=('NNnnb','Nnbcg','N'),tam=1.0),forca=1.05,sobe=1,corpo='cbnN',cauda=('Nnbc',2.6,3),pata='1',
  cabeca=["..bbb......",".bcccb.....","bccccbb....","bccAkbb44..","nbccbb44442","nnbbbb333..",".nnnnn.....","..nnn......"],pisca={(3,3):'b',(4,3):'b'},cab=(-3.6,-5.4)),
 coruja=dict(asa=dict(cor=('MmmTT','MmTtL','m'),tam=1.08),forca=.9,sobe=1.25,corpo='CLtT',cauda=('mTtL',2.2,2),pata='Y',gordo=1.35,
  cabeca=["M.........","mT..mm....",".mTTTTTm..","mTTTLLLLm.","TTtLCCCCL.","TTLCYYYCo.","TTLCYkYCoo","mTLCYYYCAo","mTtLCCCCo.",".mTtLLLL.."],
  pisca={(i,j):'L' for i in (4,5,6) for j in (5,6)}|{(i,7):'T' for i in (4,5,6)},cab=(-3.8,-6.6)))
def ave(id,t,pisca=False):
    S=AVES[id]; T=Tela(W,H); f=S['forca']; g=lambda v,d=0:X.ciclo(v,(t-d)%8); med=lambda v:sum(v)/8; mx=lambda v,d=0:med(v)+(g(v,d)-med(v))*f
    y=BY-mx(X.SOBE)*S['sobe']; x=BX; inc=mx([8,6,0,-6,-8,-4,2,6],.6); go=S.get('gordo',1); c=S['corpo']
    a=(mx(X.BRACO),mx(X.MAO),mx(X.ABRE),mx(X.COMP)); s=(x-.5,y-2.2)
    X.asa(T,(x+2.6,y-2.4),*a,True,S['asa']['cor'],S['asa']['tam'])
    # cauda em leque: três penas, cada uma sente a subida do corpo com atraso
    r=anda((x,y),200+inc*.6,5.6); tc,tw,tn=S['cauda']
    for j in range(-tn//2,tn//2+1):
        d=200+inc*.5+j*13+5*(mx(X.SOBE,1.6)-mx(X.SOBE,.8)); p=anda(r,d,3.6); T.traco([r,p,anda(p,d+3*(mx(X.SOBE,2.4)-mx(X.SOBE,1.4)),4)],[2.2,tw,tw*.8],lambda u,q,j=j:tc[0] if u<.3 else tc[1] if u<.62 else tc[2 if j<1 else 3] if u<.86 else tc[3])
    T.traco([(x+1.5,y-1.5),(x-1,y+.6),anda((x,y),200+inc*.6,6.5)],[6.2*go,5.8*go,2.4],lambda u,q:c[0] if q<-.55 and u<.45 else c[1] if q<-.1 else c[2] if q<.5 else c[3])
    if id=='coruja':
        for (i,j) in ((1,1),(-1,2),(2,3),(-3,2),(0,4)): T.p(x+i,y+j-1,'T')
    pe=(x+4.2,y-4.6); T.traco([(x+1,y-1),pe],[4.8*go,3.8*go],lambda u,q:c[1] if q>-.2 else c[2])
    k=.5*(mx(X.SOBE,1)-mx(X.SOBE,0))
    for dx in (0,2.2): T.traco([(x-1+dx,y+2.6*go),(x-3+dx-k*.4,y+4.6*go)],[1.1,1.1],lambda u,q:S['pata'])
    hx,hy=round(pe[0]+S['cab'][0]),round(pe[1]+S['cab'][1]+.5*(mx(X.SOBE)-mx(X.SOBE,.7)))
    T.limpa().carimbo(S['cabeca'],hx,hy)
    if pisca:
        for (i,j),q in S['pisca'].items(): T.p(hx+i,hy+j,q)
    if S.get('leva'): S['leva'](T,x,y,hx,hy,t)   # o que a ave carrega
    A=Tela(W,H); X.asa(A,s,*a,False,S['asa']['cor'],S['asa']['tam'])
    for (i,j) in list(A.d):
        for di,dj in ((1,0),(0,1),(1,1)):
            u=(i+di,j+dj)
            if u in T.d and u not in A.d and T.d[u] in c: T.d[u]=c[3]
    T.cola(A); return T.limpa(fica='kWCMeRAY').img()
# ── Asa de couro: três dedos e a pele recortada entre eles ──
def couro(T,s,b,m,ab,tam,cor,longe=False,vira=False):
    e=lambda a:(180-a+14 if longe else a) if not vira else 180-a
    p=anda(s,e(b),6*tam); L=9.6*tam*(.86 if longe else 1)
    d=[anda(p,e(m-8),L*1.02),anda(p,e(m+34*ab),L),anda(p,e(m+74*ab),L*.86)]; fim=(s[0]+(2.4 if (longe or vira) else -2.4)*tam,s[1]+4*tam)
    def vao(u,v,q=.34):
        x,y=(u[0]+v[0])/2,(u[1]+v[1])/2; return (x+(p[0]-x)*q,y+(p[1]-y)*q)
    pts=[s,p,d[0],vao(d[0],d[1]),d[1],vao(d[1],d[2]),d[2],vao(d[2],fim,.2),fim]
    T.poli(pts,lambda x,y:cor[1] if math.dist((x,y),p)<L*.5 else cor[2])
    for q in d[1:]: T.traco([p,q],[1.1,.9],lambda f,k:cor[0])
    T.traco([p,d[0]],[1.6,1],lambda f,k:cor[3] if f<.75 else cor[0]); T.traco([s,p],[2.6,1.8],lambda f,k:cor[3] if k*(-1 if longe or vira else 1)>-.2 else cor[0])
    T.p(p[0],p[1]-1,cor[4])
CAB_MORCEGO=["ff.........","fSf..ff....","fSSf.fSf...",".fSSffSf...",".ffFFFff...","fFFFFFFFf..","fFFFFWkFFf.","fFFFFkkFFp8","DfFFFFFFpp.",".DffkkkkW..","..DDffff..."]
def morcego(t,pisca=False):
    T=Tela(W,H); g=lambda v,d=0:X.ciclo(v,(t-d)%8); y=BY-g(X.SOBE)*1.15; x=BX-1
    b,m,ab=g([112,126,150,176,202,206,172,132]),g([108,126,156,190,232,244,216,158]),g([.95,1.05,1.2,1.15,.85,.6,.55,.75]); k=.5*(g(X.SOBE,1.2)-g(X.SOBE,.2))
    couro(T,(x+1.8,y-2.2),b,m,ab,1,('d','d','D','D','f'),longe=True)
    r=(x-4.6,y+2.2); T.traco([(x-2,y+.8),r,(r[0]-2.6,r[1]+1.2-k)],[3.4,2.2,.8],lambda f,u:'f' if u<.2 else 'D')
    for q in (0,2): T.traco([(x-1.6+q,y+3),(x-2.6+q-.5*k,y+5.4)],[1.3,1],lambda f,u:'D' if f<.6 else 'g')
    T.traco([(x-2.6,y+.6),(x+2.4,y-1)],[6.4,6.8],lambda f,u:'F' if u<-.5 else 'f' if u<.35 else 'S' if f>.35 and u>.55 else 'D')
    hx,hy=round(x+.6),round(y-8.6+.6*(g(X.SOBE)-g(X.SOBE,.7))); T.limpa().carimbo(CAB_MORCEGO,hx,hy)
    if pisca:
        for (i,j),c in {(5,6):'F',(6,6):'F',(5,7):'d',(6,7):'d'}.items(): T.p(hx+i,hy+j,c)
    A=Tela(W,H); couro(A,(x-1,y-2),b,m,ab,1.08,('d','D','f','f','p'))
    for (i,j) in list(A.d):
        for u in ((i+1,j),(i,j+1)):
            if u in T.d and u not in A.d and T.d[u] in 'Ff': T.d[u]='D'
    T.cola(A); return T.img()
# ── Chama ──
def fogo(i,n=16,pisca=False):
    T=Tela(W,H); t=i/n; y0=BY+5+1.6*sen(t); x0=BX-2
    alt=lambda q:0
    for camada,(k,ton) in enumerate(((1,'u'),(.8,'U'),(.6,'q'),(.4,'Q'))):
        for j in range(26):
            u=j/25                                        # 0 base, 1 ponta
            r=(6.9*math.sqrt(max(0,1-((u-.27)/.29)**2)) if u<.27 else 6.9*(1-((u-.27)/.73))**1.15*(1+.16*sen(2*t-u*1.5)))*k
            r=max(0,r-(camada>0)*.2); hh=(20-camada*3.4)
            x=x0+(2.6*sen(t-u*.75)+1.1*sen(2*t-u*1.4))*u**1.25-1.2*u; y=y0+1.2-camada*.7-u*hh
            if r>=.4:
                for xx in range(round(x-r),round(x+r)+1): T.p(xx,y,ton)
    for q,(f,dx) in enumerate(((0,-5.4),(.38,4.6),(.7,-1.6))):   # fagulhas que se soltam
        u=(t+f)%1; x=x0+dx*(1-.4*u)+1.6*sen(t+f*2); y=y0-12-u*10
        if .06<u<.9: T.p(x,y,'Q' if u<.5 else 'U'); (u<.45 and T.p(x,y+1,'U'))
    b=round(.8*sen(t-.12)); X0,Y0=round(x0+.8*sen(t-.1))-3,round(y0)-6+b
    T.carimbo(["Wx","xx","xx","..",".."] if not pisca else ["qq","qq","xx","..",".."],X0+4,Y0); T.p(X0+5,Y0+4,"x"); T.p(X0+6,Y0+4,"x")
    return T.img()
# ── Olho ──
def olho(i,n=16,pisca=0):
    T=Tela(W,H); t=i/n; g=lambda v:X.ciclo(v,(t*16)%8); y=BY-3+1.3*sen(t)-.55*g(X.SOBE); x=BX-2
    for v in (False,True): couro(T,(x+(5.4 if v else -5.4),y-3),g([116,128,150,172,196,200,172,134]),g([110,126,154,186,226,238,214,158]),g([.95,1.05,1.2,1.15,.85,.6,.55,.75]),.74,('x','I','i','x','J'),vira=v)
    for q,(dx,l,f) in enumerate(((-4.4,3,.05),(-2,3.6,.12),(.8,3.8,.2),(3.4,3,.27))):   # nervos: cada elo atrasa um pouco mais
        p=[(x+dx,y+4.6)]
        for e in range(3): p.append((p[-1][0]-.5+1.5*sen(t-f-.16*e)*(.5+.4*e),p[-1][1]+l*(1-.12*e)-.5*sen(t-.2-.1*e)))
        T.traco(p,[2.6,2.2,1.6,.9],lambda u,k:'x' if k>.35 else 'I' if u<.4 else 'i' if u<.8 else 'H')
    T.bola((x,y),7.6,lambda u,v:'W' if v<-.35 and u<.35 and u>-.6 else 'C' if u*.4+v<.28 else 'L' if u*.4+v<.62 else 't')
    for a,l in ((150,3),(196,3.4),(232,2.6)):
        p=anda((x,y),a,7); T.traco([p,anda(p,a+168,l*.6),anda(p,a+186,l)],[.9,.9,.9],lambda u,k:'e' if u<.7 else '6')
    ix,iy=x+2.6,y+.3
    T.bola((ix,iy),4.1,lambda u,v:'v' if u*u+v*v>.62 else 'R' if v<.1 else 'e',4.3); T.bola((ix+.4,iy),1.5,'k',2.6); T.p(ix-1.4,iy-2.2,'W'); T.p(ix-.4,iy-2.2,'W'); T.p(ix-1.4,iy-1.2,'W')
    # pálpebra de carne: fecha de cima e de baixo
    f=[.0,.55,1][pisca]
    def pal(u,v):
        c=-.98+f*1.12; b=.84-f*.62
        if v<c-.12*u*u: return 'H' if v<c-.32 else 'i'
        if v>b: return 'i' if v<b+.14 else 'I'
    T.bola((x,y),7.9,pal)
    if pisca==2: T.traco([(x-6.6,y+.9),(x+1,y+1.9),(x+7,y+.7)],[1,1,1],lambda u,k:'x')
    return T.img()
# ── Gosma: o volume não muda; achata, estica no salto e a moeda de dentro chega depois ──
def gosma(ach,alto,moeda=(0,0),pisca=False,inc=0):
    """ach: 1 em repouso, menor = achatada, maior = esticada. alto: px do chão."""
    T=Tela(W,H); ry=6.6*ach; rx=9/math.sqrt(ach) if ach>1 else 9/ach**.8; cx=BX-3; base=CH-alto
    for j in range(math.ceil(ry*2)+1):
        v=j/(ry*2); y=base-j-1                     # base chata, topo redondo
        if v>1: continue
        r=rx*(1-max(0,(v-.16)/.84)**1.9)**.5 if v>.16 else rx*(.9+.1*(v/.16))
        o=inc*v*2.4
        for x in range(round(cx+o-r),round(cx+o+r)):
            u=(x+.5-cx-o)/r; T.p(x,y,'J' if v>.8 and u<.4 or u<-.72 and v>.3 else 'i' if v<.13 or u>.86 else 'H' if v<.32 or u>.62 else 'h')
    mx_,my=cx-2.8+moeda[0]+inc,base-ry*.75+moeda[1]
    T.bola((mx_,my),2.5,lambda u,v:'y' if v<-.3 else 'Y' if u<.45 else 'o',2.6); T.p(mx_-.5,my-.5,'o'); T.p(mx_-.5,my+.5,'o')
    ey=round(base-ry*1.02); ex=round(cx-.4+inc*1.4)
    for d in (0,4):
        if pisca: T.p(ex+d,ey,'I'); T.p(ex+d+1,ey,'I')
        else:
            for a in (0,1):
                for b in (0,1): T.p(ex+d+a,ey-1+b,'k')
            T.p(ex+d,ey-1,'W')
    T.p(ex+2,ey+2,'I'); T.p(ex+3,ey+2,'I')
    q=round(base-ry*1.72); T.p(cx-3+inc*3,q,'j'); T.p(cx-2+inc*3,q,'j'); T.p(cx-4+inc*3,q+1,'j')
    return T.img()
PULO=[(.8,0),(1.16,1.6),(1.24,5),(1.08,7.6),(1.0,7.4),(1.12,4.2),(.74,0),(.9,0)]
def gosma_anda(i,f=1):
    a,h=PULO[i]; a1,h1=PULO[(i-1)%8]; return gosma(1+(a-1)*f,h*f,(-.6*f,(h1-h)*-.22*f),inc=[-.2,.4,.6,.3,0,-.3,-.4,-.3][i]*f)
def gosma_parada(i,pisca=False):
    t=i/12; return gosma(1+.07*sen(t),0,(.5*sen(t-.2),.6*sen(t-.3)),pisca,.12*sen(t/2-.1))
# ── Serpente ──
def cabeca_cobra(T,x,y,pisca,lingua):
    hx,hy=round(x)-3,round(y)-3
    T.carimbo(["..JJJJ...",".JJJJJJ..","hJJeyJJJ.","hhJkkJJJJ","HhhJJJJkJ",".HyyyyyY.","..oYYYo.."],hx,hy)
    if pisca:
        for (i,j),c in {(3,2):'J',(4,2):'J',(3,3):'i',(4,3):'i'}.items(): T.p(hx+i,hy+j,c)
    if lingua: T.p(hx+9,hy+5,'e'); T.p(hx+10,hy+5,'e'); T.p(hx+11,hy+(4 if lingua==1 else 6),'e')
pele=lambda f,k:'Y' if k>.62 else ('J' if k<-.5 else 'h' if k<.1 else 'H') if int(f*13)%3 else ('Y' if k<-.4 else 'A' if k<.2 else 'o')
def serpente_anda(i,n=8,a=1):
    T=Tela(W,H); t=i/n; p=[]
    for j in range(30):   # onda que corre da cabeça para a cauda; a ponta segue por último
        u=j/29; x=BX-20+u*21; e=min(1,u*2.2)*(1 if u<.8 else 1-(u-.8)/.2*.7); p.append((x,CH-2.2-2.9*a*(.5+.5*sen(u*1.55-t))*e))
    q=p[-1]; bal=.9*sen(t-.1); n1=(q[0]+3.6,q[1]-2.6); n2=(n1[0]+1.2+bal*.5,n1[1]-5); p+=[n1,n2,(n2[0]+1.4,n2[1]-3.4)]
    T.traco(p,[.9,2,3,3.8,4.4,4.6,4.4,4],pele); T.limpa(fica='kWAYo'); cabeca_cobra(T,p[-1][0]+2.4,p[-1][1]-1.2+.5*sen(t-.2),False,0)
    return T.img()
def serpente_parada(i,pisca=False,bote=0):
    T=Tela(W,H); t=i/12; b=[0,0,0,1,1,1,1,1,1,0,0,0][i%12]*(not bote); w=sen(t/2)
    T.traco([(BX-13,CH-4.4-1.4*sen(t)),(BX-11,CH-2.6),(BX-7,CH-1.8),(BX,CH-1.8)],[.9,1.8,2.6,3.4],pele)
    # duas voltas de corpo
    for (cx,cy,rx) in ((BX-3,CH-2.6,8.6),(BX-3.6,CH-6.2,6)):
        T.traco([(cx-rx,cy),(cx-rx*.5,cy+.9),(cx+rx*.5,cy+.9),(cx+rx,cy)],[4,4.8,4.8,4],pele)
    s=(BX-1.6,CH-8.6); n1=(s[0]+3.6-bote*.6,s[1]-3.4+b); n2=(n1[0]-1.4+w*.8+bote*2.4,n1[1]-4.4); c=(n2[0]+1.6+w*.5+bote*2.6,n2[1]-3+bote*1.4)
    T.traco([s,n1,n2,c],[4.4,4.6,4.4,3.8],pele); T.limpa(fica='kWAYo'); cabeca_cobra(T,c[0]+2.4,c[1]-1,pisca,0 if bote else (1 if i in (8,14) else 2 if i in (9,15) else 0))
    return T.img()
def dragao(i,pisca=False): return B.voa(FICHAS['dragao'],i,pisca=pisca)
voo=lambda f,ax=BX,foot=BY,n=16:{'ax':ax,'foot':foot,'voa':1,'anims':{'voo':[f(i,False) for i in range(n)],'voo_pisca':[f(i,True) for i in range(n)]}}
FAZ={'corvo':lambda:voo(lambda i,p:ave('corvo',i/2,p)),'coruja':lambda:voo(lambda i,p:ave('coruja',i/2,p)),'morcego':lambda:voo(lambda i,p:morcego(i/2,p),BX-1),
 'fogo':lambda:voo(lambda i,p:fogo(i,pisca=p),BX-2),'olho':lambda:voo(lambda i,p:olho(i,pisca=2 if p else 0),BX-2),
 'gosma':lambda:{'ax':BX-3,'foot':CH,'anims':{'corre':[gosma_anda(i) for i in range(8)],'trote':[gosma_anda(i,.6) for i in range(8)],'parado':[gosma_parada(i,i==22) for i in range(24)],'salto':[gosma_anda(i,1.25) for i in range(8)]}},
 'serpente':lambda:{'ax':BX-3,'foot':CH,'anims':{'corre':[serpente_anda(i) for i in range(8)],'trote':[serpente_anda(i,a=.7) for i in range(8)],'parado':[serpente_parada(i,i==22) for i in range(24)],'salto':[serpente_parada(0,bote=b) for b in (-.8,-1,.8,1.3,1,.6,.2,0)]}}}
