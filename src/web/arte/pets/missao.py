"""Os três pets da missão do nível 10: a lebre (vida), a mariposa (mana) e o camaleão (dano). Mais simples que os que caem, no mesmo pixel."""
import math
from pixel import *
import fenix as X, bichos as B
W,H=56,52; CH=45; BX=27
sen=lambda t:math.sin(2*math.pi*t)
mistura=lambda a,b,f:tuple(x+(y-x)*f for x,y in zip(a,b))
# ── Lebre: anda aos pulos, com as duas patas de trás juntas. Orelha e rabo chegam depois do corpo. ──
CAB_LEBRE=["..llWW...",".lWWWWW..","lWWWWWWW.","gWWkWWWWW","gWWkkWWSS","glWWWWWWp",".glWWWWl.","..gllll.."]
def lebre(q,o,pt,pd,orel,cab=(0,0),pisca=False,nariz=0,rab=0,longe=1.4):
    """q, o: quadril e ombro (x, altura do chão). pt, pd: pata de trás e da frente. orel: ângulos da raiz e da ponta da orelha."""
    T=Tela(W,H); P=lambda a:(BX+a[0],CH-a[1]); Q,O=P(q),P(o)
    T.bola((Q[0]-4.6,Q[1]-1.2+rab),2.4,lambda u,v:'W' if v<.2 and u<.5 else 'l')
    def tras(dx,l):
        pe=(BX+pt[0]+dx,CH-pt[1]); j=(Q[0]+2.6+dx,Q[1]+1.6); c=('c','b') if l else ('l','g')
        T.traco([(Q[0]+dx,Q[1]+.6),j,(pe[0]-1.6,pe[1]-1.4)],[5,3.6,2],lambda f,k:c[0] if k<.3 else c[1])
        T.traco([(pe[0]-2,pe[1]-1),(pe[0]+2.6,pe[1]-1)],[2,1.8],lambda f,k:c[0] if f<.8 or l else 'W')
    def frente(dx,l):
        pe=(BX+pd[0]+dx,CH-pd[1]); T.traco([(O[0]-.4+dx,O[1]+1.4),((O[0]+pe[0]+dx)/2-.3,(O[1]+pe[1])/2+.4),(pe[0],pe[1]-1)],[2.8,2.2,1.9],lambda f,k:('c' if k<.3 else 'b') if l else ('l' if k<.35 else 'g') if f<.8 else 'W')
    tras(longe,True); frente(longe+.2,True)
    m=((Q[0]+O[0])/2,(Q[1]+O[1])/2-.9)
    T.traco([Q,m,O],[8.6,8,6.2],lambda f,k:'W' if k<-.2 else 'l' if k<.5 else 'g')
    T.bola((Q[0]+.4,Q[1]+.8),4.1,lambda u,v:'W' if v<-.35 and u<.5 else 'l' if v<.45 and u<.72 else 'g')
    tras(0,False); frente(0,False)
    hx,hy=round(O[0]+cab[0])-1,round(O[1]+cab[1])-8; T.traco([(O[0]-.4,O[1]-.6),(hx+3,hy+5)],[5.6,5],lambda f,k:'W' if k<.1 else 'l')
    def orelha(b,a,l):
        p=anda(b,a[0],4); e=anda(p,a[1],4.4); T.traco([b,p,e],[2.4,3,1.3],lambda f,k:('c' if k<.2 else 'g') if l else ('S' if k>.05 and .12<f<.85 else 'l' if f>.9 else 'W'))
    orelha((hx+4,hy+1.4),(orel[0]-14,orel[1]-16),True); T.limpa(fica='kSpR').carimbo(CAB_LEBRE,hx,hy)
    if pisca: T.p(hx+3,hy+3,'W'); T.p(hx+3,hy+4,'c'); T.p(hx+4,hy+4,'c')
    if nariz: T.p(hx+8,hy+4,'p'); T.p(hx+7,hy+4,'W')
    orelha((hx+2.6,hy+1.6),orel,False); return T.img()
QUIETA=((-3.6,5),(3,6.2),(-1.6,0),(3.6,0),(116,124))
PULA=[((-3.4,4.4),(3.4,5),(-.6,0),(4.2,0),(122,140)),((-3.8,6.8),(4.4,9),(-4.6,0),(6,4.2),(140,162)),((-4.4,9.8),(5,12.2),(-8.6,3.4),(8,8.2),(152,172)),((-4.4,11.6),(5.2,12.2),(-8.8,6.8),(8.8,7.6),(146,160)),
 ((-4,11.2),(5,9.8),(-6,7),(8,3.4),(122,128)),((-3.2,9.4),(4.4,6.8),(-1.6,4.6),(5.8,0),(102,96)),((-3,6.8),(3.8,5.8),(1.2,.8),(3.8,0),(98,86)),((-3.2,4.8),(3.4,5),(.6,0),(3.8,0),(108,108))]
def lebre_anda(i,f=1):
    p=PULA[i%8]; a=[mistura(QUIETA[k],p[k],f if k!=4 else min(1,f*1.1)) for k in range(5)]; return lebre(*a,cab=(0,[.4,.8,.3,-.4,-.6,0,.8,.8][i%8]*f),rab=[-.5,.6,1.4,.6,-.8,-1.4,-.6,0][i%8]*f)
def lebre_parada(i,pisca=False):
    b=[0,0,0,1,1,1,1,1,1,0,0,0][i%12]; o=[0,0,0,0,0,0,0,0,-16,-6,4,0,0,0,0,0,0,0,0,0,0,0,0,0][i]
    q=((-3.6,5+b*.4),(3,6.2+b*.6),(-1.6,0),(3.6,0),(114+o*.4+3*b,120+o+7*sen(i/12-.2))); return lebre(*q,pisca=pisca,nariz=i%4==1 and i<14,rab=.4*sen(i/6))
def lebre_senta(i,pisca=False):
    b=[0,0,0,1,1,1,1,1,1,0,0,0][i%12]; o=[0]*5+[-10,-14,-4,6,2]+[0]*14   # em pé nas patas de trás, escutando
    return lebre((-2.2,4.6),(1.4,10.8+b*.7),(-.4,0),(4.6,6+b*.7+.5*sen(i/6)),(100+o[i]*.4,96+o[i]+6*sen(i/12-.2)),pisca=pisca,nariz=i%4==1,rab=.3,longe=1)
def lebre_salta(i):
    a=[(-.8,0),(-1.4,0),(3,3.4),(6,6.2),(6.4,6.2),(3.4,3),(-1,0),(-.3,0)][i]; d,h=a; o=[0,14,34,20,-6,-22,-10,0][i]
    return lebre((-3.6,5+d),(3,6.4+d*1.05),(-2-(1.6 if 1<i<5 else 0),h*.8),(4.2+(1.2 if 1<i<5 else 0),h*.9),(118+o*.6,126+o),rab=[0,.6,1.2,.4,-.6,-1.2,-.4,0][i])
# ── Mariposa: duas asas de cada lado; a ponta e a asa de trás chegam depois. ──
FI=[68,80,70,34,-24,-42,-30,30]   # as duas asas passam depressa pelo meio, onde ficam finas
DENTRO=[(0,-.05),(.42,-.44),(.86,-.62),(1.02,-.5),(.92,-.1),(.66,.28),(.34,.44),(0,.4)]
TRAS=[(0,.1),(.4,.2),(.78,.5),(.9,.9),(.72,1.24),(.36,1.26),(.06,.9)]
CAB_MARIPOSA=["..WWl...",".WWWWWl.","WWWkWWW.","lWWkkWW.","llWWWWl.",".gllll.."]
def mariposa(t,pisca=False):
    T=Tela(W,H); g=lambda v,d=0:X.ciclo(v,(t-d)%8); y=29-g(X.SOBE,.2)*1.25; x=BX+1; y1=29-g(X.SOBE,.9)*1.25
    def asa(forma,L,c,d,longe,cor):
        s=(x-.6+(2 if longe else 0),y-2-(.6 if longe else 0)); r=[]
        for (u,v) in forma:
            f=math.radians(g(FI,d+.9*u)*(1.04 if longe else 1)); r.append((s[0]-v*c-u*L*.2,s[1]-u*L*math.sin(f)+v*1.6+(0 if longe else 1.4*u*math.cos(f))))
        T.poli(r,lambda a,b:cor[1]); n=len(r); cen=(sum(p[0] for p in r)/n,sum(p[1] for p in r)/n)
        dentro=[(cen[0]+(p[0]-cen[0])*.62,cen[1]+(p[1]-cen[1])*.62) for p in r]; T.poli(dentro,lambda a,b:cor[2])
        T.traco([r[0],r[1],r[2]],[1.3,1.2,1],lambda f,k:cor[3])
        for p in r[2:-1]: T.p(p[0],p[1],cor[0])
        return cen
    longe=('X','X','u','u'); perto=('X','u','U','q')
    asa(TRAS,12,9.5,.7,True,longe); asa(DENTRO,17,11,0,True,longe)
    # corpo: abdome em gomos, que balança atrasado
    r=(x-3.6,y1+1.6); T.traco([(x-1,y+.2),r,(r[0]-3.6,r[1]+1.6+(y1-y)*.7)],[4.6,4,1.6],lambda f,k:('l' if k<-.1 else 'c') if int(f*7)%2 else ('u' if k<-.1 else 'X'))
    T.bola((x+.6,y-.4),3.4,lambda u,v:'W' if v<.1 and u<.6 else 'l' if v<.6 else 'g')
    hx,hy=round(x+1.8),round(y-4.6+.5*(y1-y)); T.carimbo(CAB_MARIPOSA,hx,hy)
    if pisca: T.p(hx+3,hy+2,'W'); T.p(hx+3,hy+3,'c'); T.p(hx+4,hy+3,'c')
    for k,(dx,c) in enumerate(((3.6,'c'),(2,'Q'))):   # antenas de pluma, com atraso
        a=66+16*k+7*(g(X.SOBE,1.2)-g(X.SOBE,.2)); b=(hx+dx,hy+.4); p=anda(b,a,3.2); e=anda(p,a-34,3); T.traco([b,p,e],[1,1,1],lambda f,u:c)
        if k: T.p(p[0]-1,p[1],c); T.p(e[0]-1,e[1]-1,c)
    cb=asa(TRAS,12.6,10,.6,False,perto); ca=asa(DENTRO,18,11.6,-.1,False,perto)
    f=g(FI,.4)
    if abs(f)>26:   # olho desenhado na asa, só quando ela está aberta para quem vê
        a,b=round(ca[0]),round(ca[1]); T.p(a,b,'y'); T.p(a-1,b,'Y'); T.p(a,b+1,'X'); T.p(a-1,b+1,'X'); T.p(cb[0],cb[1],'Q')
    return T.img()
# ── Camaleão: o esqueleto dos quatro patas, baixo e arqueado, com a cauda em caracol. Muda de cor com o herói. ──
def camaleao(cor):
    a,b,c,d,e=cor   # luz, corpo, sombra, fundo, listra
    t=lambda l:l.translate(str.maketrans('1234',a+b+c+d))
    cab=["..11.......",".1222......",".12222.....","1222222....","222CCC22...","32CCkWC22..","32CCkkC222.","432CCC22222","43322222CCC",".4333CCCCC.","..443CC...."]
    return dict(h=7.4,c=4.6,corpo=(5,8.4,5.6),pelo=a+b+c+d,barriga='C',perna=b+c+d,perna2=c+d+d,pe=c,pe2=d,grossa=.86,cab=(2.6,-9.4),pesc=(2.6,7),pw=(6,5.6),passo=5.8,alto=2.8,bob=.7,dobra=.35,mancha=[(.1,-.55,e+e+e),(.36,-.8,e+e+e+e),(.64,-.75,e+e+e+e),(.92,-.5,e+e)],
     rabo=dict(w=[3.8,3.2,2.6,2.2,2,1.8,1.6],el=2.5,ang=(178,192,222,268,318,8,62),ang2=(180,196,228,274,324,14,68),mexe=.3),rabocor=b+c+d+c,
     cabeca=[t(l) for l in cab],pisca={(4,5):'C',(5,5):'C',(4,6):c,(5,6):c},boca={(8,8):'e',(9,8):'e',(10,8):'e'})
FISICO,MAGICO=camaleao('YAorV'),camaleao('pFfDd')
def camaleao_anims():
    r={}
    for s,f in (('',FISICO),('_m',MAGICO)):
        r.update({'corre'+s:[B.corre(f,i) for i in range(8)],'trote'+s:[B.trote(f,i) for i in range(8)],'parado'+s:[B.parado(f,i,pisca=i==22) for i in range(24)],'salto'+s:[B.salto(f,i) for i in range(8)]})
    return r
FAZ={'lebre':lambda:{'ax':BX,'foot':CH,'anims':{'corre':[lebre_anda(i) for i in range(8)],'trote':[lebre_anda(i,.62) for i in range(8)],'parado':[lebre_parada(i,i==22) for i in range(24)],'senta':[lebre_senta(i,i==22) for i in range(24)],'salto':[lebre_salta(i) for i in range(8)]}},
 'mariposa':lambda:{'ax':BX+1,'foot':29,'voa':1,'anims':{'voo':[mariposa(i/2) for i in range(16)],'voo_pisca':[mariposa(i/2,True) for i in range(16)]}},
 'camaleao':lambda:{'ax':BX,'foot':CH,'anims':camaleao_anims()}}
