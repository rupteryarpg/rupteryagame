"""Os pets da lista de 29/12/2026 (30 pets do Incomum ao Raro). Mesmo pixel, paleta e movimento dos outros: ficha para quem é de quatro patas,
desenho próprio para o resto. Todos de perfil, com um olho só; no olho, só a piscada."""
import math
from pixel import *
import fenix as X, bichos as B, soltos as S
W,H=56,52; CH=45; BX=27
sen=lambda t:math.sin(2*math.pi*t)
# ── Capivara Real: tronco de barril, perna curta, focinho quadrado e nada de pressa. Coroa e manto de quem manda sem levantar. ──
CAPIVARA=dict(h=8,c=5.8,corpo=(9.2,9.8,8.8),pelo='tTmM',barriga='m',perna='TmM',perna2='MMB',pe='M',pe2='B',cab=(.8,-10.8),pesc=(3.4,7),pw=(8.8,7.6),passo=6.6,alto=2.2,bob=.6,dobra=.35,
 rabo=dict(w=[1.8,1.2],el=.6,ang=(196,190),ang2=(196,190),ang3=(196,190),mexe=.2),rabocor='mMM',manto=dict(q=.3,qs=-.5,w=6,l=6.4,cor='eRvYAo'),
 orelha=dict(l=2.2,w=2.8,cor='mMM',cor2='MBB',b=(1.4,4.2),dx=1.6,a=0),orang=118,
 cabeca=["..y.y.y.....","..YYYYY.....","..AeAeA.....",
         "..tttttttt..",".tTTTTTTTttt","tTTTmmTTTTTm","TTTTWkTTTTBm","TTTTkkTTTTmm","mTTTTTTTTmmm","mmTTTTTTmMMM",".mmmTTTmmmm.","...mmmmmmm.."],
 pisca={(4,6):'m',(5,6):'m',(4,7):'M',(5,7):'M'})
# ── Baú Mímico: o baú do jogo (madeira e ouro) com dente, língua e pé de garra. A tampa é a boca; parado muito tempo, ele se disfarça. ──
def giro(T,o,ang,u0,u1,v0,v1,f):
    """Peça rígida girada: f(u,v) devolve a letra; u para a frente, v para cima, a partir de `o`."""
    a=math.radians(ang); c,s=math.cos(a),math.sin(a); P=[(o[0]+u*c-v*s*-1*-1,o[1]-u*s-v*c) for u in (u0,u1) for v in (v0,v1)]
    for y in range(math.floor(min(p[1] for p in P))-1,math.ceil(max(p[1] for p in P))+2):
        for x in range(math.floor(min(p[0] for p in P))-1,math.ceil(max(p[0] for p in P))+2):
            dx,dy=x+.5-o[0],o[1]-(y+.5); u,v=dx*c+dy*s,-dx*s+dy*c
            if u0<=u<u1 and v0<=v<v1:
                t=f(int(math.floor(u)),int(math.floor(v)))
                if t: T.p(x,y,t)
TAMPA=["....AYYAAAAAAAYYA...",
       "..mYtTttttttttYtTY..",
       ".mMATTTTTTTTTTATTA..",
       ".MMATTTTTTTTTTATTAm.",
       "mMMATTTTTTTTTTATTTA.",
       "mMMAmmmmmmmmmmAmmmA.",
       "AooYyYAAAAAAAAYyYAAA"]
CAIXA=["AooYyYAAAAAAAAYyYAAA",
       "mMMATTTTTTTTTTATTTA.",
       "mMMAmmmmmmmmmmAmmmA.",
       "mMMATTTTTTTTTTATTTA.",
       "MBMoMMMMMMMMMMoMMMo.",
       "ooooAAoooooooooAAooo"]
def mimico(ab=0,alto=0,pes=((-7,0),(4.5,0),(-4,0),(7.5,0)),inc=0,lingua=(0,0),pisca=False,disfarce=0,espia=False,fora=1,pula_moeda=0):
    """ab: abertura da tampa em graus. alto: px do chão. pes: tras perto, frente perto, tras longe, frente longe (x, altura). lingua: atraso da ponta."""
    T=Tela(W,H); perna=3.6*max(0,1-disfarce); x0=BX-11; base=CH-alto-perna
    if disfarce<1:
        for k,(dx,h) in enumerate((pes[2],pes[3],pes[0],pes[1])):
            l=k<2; q=(BX-1+(-5.6 if k in(0,2) else 5.8)+(1.6 if l else 0),base-1.4); pe=(BX-1+dx,CH-h)
            T.traco([q,((q[0]+pe[0])/2+(.8 if k in(0,2) else -.4),(q[1]+pe[1])/2),(pe[0],pe[1]-1.2)],[2.6,2,1.6],lambda f,u:'B' if l else ('T' if u>.3 else 'm'))
            x,y=round(pe[0]-1),round(pe[1])-1
            for i in range(4): T.p(x+i,y,('o' if l else 'Y') if i==3 else 'A' if i==1 and not l else 'M' if l else 'm')
            T.p(x+1,y-1,'M' if l else 'T'); T.p(x+2,y-1,'M' if l else 'm')
    o=(x0,base)                                   # canto de baixo, atrás
    giro(T,o,inc,0,20,0,6,lambda u,v:CAIXA[5-v][u] if CAIXA[5-v][u]!='.' else None)
    a=math.radians(inc); topo=lambda u,v:(o[0]+u*math.cos(a)-v*math.sin(a),o[1]-u*math.sin(a)-v*math.cos(a))
    d=topo(0,6)
    if ab>3:
        L=Tela(W,H); b=math.radians(inc+ab); r=lambda u:(d[0]+u*math.cos(b),d[1]-u*math.sin(b))
        L.poli([topo(0,6),r(0),r(18.4),topo(18.4,6)],lambda x,y:'M' if x<x0+5 else 'V' if x>x0+7 else 'K')
        # ouro lá dentro
        for i,(u,v,c) in enumerate(() if ab<25 else ((5,0,'o'),(6,0,'A'),(7,0,'Y'),(8,0,'A'),(9,0,'Y'),(10,0,'A'),(11,0,'o'),(7,1,'Y'),(8,1,'y'),(9,1,'A'))):
            p=topo(u,6+v+.5)
            if (int(p[0]),int(p[1])) in L.d: L.p(p[0],p[1],c)
        T.cola(L)
        # dentes: os de cima descem da tampa, os de baixo sobem da caixa
        for u in (9,13,16):
            p=topo(u,6.4); T.p(p[0],p[1],'W'); 
            if ab>20 and u!=9: p=topo(u,7.4); T.p(p[0],p[1],'W')
        for u in (8,11,15,18):
            p=(d[0]+u*math.cos(b)+.6*math.sin(b),d[1]-u*math.sin(b)+.6*math.cos(b)); T.p(p[0],p[1],'W')
            if ab>15 and u!=8: T.p(p[0],p[1]+1,'W')
    if pula_moeda:
        p=topo(15+pula_moeda*.7,9+pula_moeda); T.p(p[0],p[1],'y'); T.p(p[0]+1,p[1],'Y'); T.p(p[0],p[1]+1,'A'); T.p(p[0]+1,p[1]+1,'o')
    giro(T,d,inc+ab,0,20,0,7,lambda u,v:TAMPA[6-v][u] if TAMPA[6-v][u]!='.' else None)
    # olho, na madeira da tampa, e o fecho
    e=math.radians(inc+ab); lo=lambda u,v:(d[0]+u*math.cos(e)-v*math.sin(e),d[1]-u*math.sin(e)-v*math.cos(e))
    ex,ey=lo(10.6,5); ex,ey=int(ex),int(ey)
    if disfarce<.6 or espia:
        if pisca: 
            for (i,j),c in {(0,0):'T',(1,0):'T',(0,1):'M',(1,1):'M'}.items(): T.p(ex+i,ey+j,c)
        else:
            for (i,j),c in {(0,0):'W',(1,0):'k',(0,1):'k',(1,1):'k'}.items(): T.p(ex+i,ey+j,c)
    if ab<=3:
        fx,fy=topo(10,7.4); fx,fy=int(fx),int(fy)
        for (i,j),c in {(-1,0):'Y',(0,0):'y',(1,0):'Y',(-1,1):'A',(0,1):'k',(1,1):'A',(0,2):'o'}.items(): T.p(fx+i,fy+j,c)
    if ab>3 and fora:
        p=[topo(12,6.6),topo(17,7),topo(20.2,5.4-lingua[1]*.3),(topo(20.6,2)[0]+lingua[0],topo(20.6,2.6)[1]+lingua[1])]
        T.traco(p,[2,2.8,2.8,1.8],lambda f,u:'6' if u>.25 and f>.3 else 'e' if u>-.45 else 'R')
    return T.img()
def mimico_anda(i,f=1):
    ab=[8,20,30,33,26,12,4,4][i]; h=[0,1.4,4,5.4,4.6,1.8,0,0][i]*f; inc=[-2,3,7,5,0,-5,-4,-2][i]*f
    t=[(-7,0),(-8.4,0),(-9,2.4),(-7.6,4),(-6,3.4),(-5,1),(-5.4,0),(-6.2,0)][i]; d=[(4.5,0),(6,1.6),(8,4),(9,4.6),(8.4,2.6),(6.6,0),(5.4,0),(4.8,0)][i]
    m=lambda p,q:(q[0]+(p[0]-q[0])*f,p[1]*f); pt=m(t,(-6.5,0)); pd=m(d,(5,0))
    return mimico(ab*(.55+.45*f),h,(pt,pd,(pt[0]+2.6,pt[1]*.8),(pd[0]+2.6,pd[1]*.85)),inc,([.4,-.6,-1.6,-2,-1,.6,1.4,1][i]*f,[0,1.4,2,-.6,-2.4,-1.6,1,.6][i]*f))
def mimico_trote(i):
    t=i/8; b=.8*(.5+.5*sen(2*t)); P=lambda f,x:(x+2.4*sen(t+f),max(0,2.2*sen(t+f+.25)))
    return mimico(17+4*sen(2*t),b,(P(0,-6.2),P(.5,5.2),P(.5,-3.8),P(0,7.8)),1.6*sen(t),(.6*sen(t-.2),.8*sen(2*t-.2)))
def mimico_parado(i,pisca=False):
    t=i/12; return mimico(18+4*sen(t),0,((-6.2,0),(5.2,0),(-3.8,0),(7.8,0)),0,(.5*sen(t-.25),.9*sen(t-.3)),pisca)
def mimico_disfarca(i,pisca=False):
    # fecha a tampa e encolhe as pernas; de vez em quando abre uma fresta e espia
    ab=[0]*12+[0,5,8,9,9,9,9,9,8,5,0,0]
    return mimico(ab[i],0,disfarce=1,espia=13<=i<=21,fora=0,pisca=pisca)
def mimico_salta(i):
    a,h=[(4,0),(2,0),(28,2.6),(40,5.6),(36,5),(14,2),(2,0),(8,0)][i]; inc=[0,-3,6,8,2,-4,-3,0][i]
    return mimico(a,h,((-6.4-(1.6 if 1<i<5 else 0),h*.8),(5.4+(1.4 if 1<i<5 else 0),h*.9),(-4-(1.2 if 1<i<5 else 0),h*.7),(8+(1 if 1<i<5 else 0),h*.8)),inc,([0,.4,-1.4,-2,-.6,1,1.2,.4][i],[0,.6,2,0,-2.4,-1.4,1,.4][i]),pula_moeda=[0,0,1,4,5,3,0,0][i])
# ── Arara de Kharveth: asa de três faixas (vermelho, amarelo, azul) e cauda comprida que chega depois. ──
CAB_ARARA=["..eee.....",".eeeeee...","6eeeWWWCC.","eeeWkkWCCC","eeeWkkWCCCk","ReeeWWWkCCk",".Reeee.kk.k","..RRR...k.."]
def arara(t,pisca=False):
    T=Tela(W,H); g=lambda v,d=0:X.ciclo(v,(t-d)%8); med=lambda v:sum(v)/8; mx=lambda v,d=0:med(v)+(g(v,d)-med(v))*1.02
    x=S.BX+1; y=S.BY-mx(X.SOBE)*1.05; inc=mx([8,6,0,-6,-8,-4,2,6],.6); cor=(('RvouX','eRYUu','v')); a=(mx(X.BRACO),mx(X.MAO),mx(X.ABRE),mx(X.COMP))
    X.asa(T,(x+2.6,y-2.4),*a,True,cor,1.04)
    # cauda: três plumas compridas; cada elo sente a subida do corpo um pouco mais tarde
    r=anda((x,y),200+inc*.6,5.4)
    for j,(ab,l,tons) in enumerate(((-9,2.9,'RRuX'),(9,2.8,'RouU'),(0,3.9,'eRUu'))):
        p=[r]
        for k in range(4): p.append(anda(p[-1],203+inc*.4+ab*(1-.12*k)+(3+3.2*k)*(mx(X.SOBE,1.4+.7*k)-mx(X.SOBE,.6+.7*k))*1.5,l))
        T.traco(p,[2.4,2.2,2.2,2,1],lambda f,q,c=tons:c[min(3,int(f*4))])
    T.traco([(x+1.5,y-1.5),(x-1,y+.6),anda((x,y),200+inc*.6,6.5)],[6.8,6.2,2.4],lambda u,q:'6' if q<-.6 and u<.4 else 'e' if q<.15 else 'R' if q<.6 else 'v')
    pe=(x+4.2,y-4.6); T.traco([(x+1,y-1),pe],[5.2,4.6],lambda u,q:'e' if q>-.2 else 'R')
    k=.5*(mx(X.SOBE,1)-mx(X.SOBE,0))
    for dx in (0,2.2): T.traco([(x-1+dx,y+2.9),(x-3+dx-k*.4,y+4.9)],[1.1,1.1],lambda u,q:'1')
    hx,hy=round(pe[0]-3.8),round(pe[1]-5+.5*(mx(X.SOBE)-mx(X.SOBE,.7))); T.limpa(fica='kWCMeR6').carimbo(CAB_ARARA,hx,hy)
    if pisca:
        for (i,j),q in {(4,3):'W',(5,3):'W',(4,4):'g',(5,4):'g'}.items(): T.p(hx+i,hy+j,q)
    A=Tela(W,H); X.asa(A,(x-.5,y-2.2),*a,False,cor,1.04)
    for (i,j) in list(A.d):
        for di,dj in ((1,0),(0,1),(1,1)):
            u=(i+di,j+dj)
            if u in T.d and u not in A.d and T.d[u] in 'e6R': T.d[u]='v'
    T.cola(A); return T.limpa(fica='kWCMeRAY').img()
def quatro(f): return {'ax':B.BX,'foot':B.CH,'anims':{'corre':[B.corre(f,i) for i in range(8)],'trote':[B.trote(f,i) for i in range(8)],'parado':[B.parado(f,i,pisca=i==22) for i in range(24)],'senta':[B.senta(f,i,pisca=i==22) for i in range(24)],'salto':[B.salto(f,i) for i in range(8)]}}
FAZ={'capivara':lambda:quatro(CAPIVARA),
 'mimico':lambda:{'ax':BX,'foot':CH,'anims':{'corre':[mimico_anda(i) for i in range(8)],'trote':[mimico_trote(i) for i in range(8)],'parado':[mimico_parado(i,i==22) for i in range(24)],'senta':[mimico_disfarca(i,i in(17,)) for i in range(24)],'salto':[mimico_salta(i) for i in range(8)]}},
 'arara':lambda:S.voo(lambda i,p:arara(i/2,p),S.BX+1)}
