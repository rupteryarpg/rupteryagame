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
def pendura(T,o,ang,linhas,x0):
    """Carimbo pendurado em `o` (a linha 0 fica no alto), girado inteiro, sem furo."""
    n=len(linhas); giro(T,o,ang,-x0,len(linhas[0])-x0,-n,0,lambda u,v:(lambda q:None if q=='.' else q)(linhas[-1-v][u+x0]))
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
# ── Quatro patas com peça própria. `_g` é o quadro do que gira ou arde sozinho, mais lento em repouso. ──
def meio(quad,omb,q,v=0,arco=0): return (quad[0]+(omb[0]-quad[0])*q,quad[1]+(omb[1]-quad[1])*q+v-arco*(1-abs(2*min(1,max(0,q))-1)))
def cupula(T,c,rx,ry,base,f):
    """Meia casca: f(u,v,x,y) devolve a letra; u de trás (-1) para a frente (1), v de cima (-1) até a base."""
    for y in range(math.floor(c[1]-ry),math.ceil(c[1]+base)):
        for x in range(math.floor(c[0]-rx),math.ceil(c[0]+rx)+1):
            u,v=(x+.5-c[0])/rx,(y+.5-c[1])/ry
            if u*u+min(0,v)**2<=1 and (v<=0 or abs(u)<1-.25*v):
                t=f(u,v,x-round(c[0]),y-round(c[1]))
                if t: T.p(x,y,t)
# Rato Coveiro: a pá nas costas, presa por uma correia
def pa(T,quad,omb,arco,S,sentado):
    a=meio(quad,omb,.95,-1.6,arco); g=152 if not sentado else 128; b=anda(a,g,13.5)
    T.traco([a,b],[1.7,1.7],lambda f,k:'t' if k>0 else 'm')
    c=anda(b,g,1); d=anda(b,g,5.4); T.traco([c,anda(c,g,2.4),d],[4.6,4.6,1.6],lambda f,k:'W' if k>.35 else 'l' if k>-.4 else 'c')
    m=meio(quad,omb,.62,-3,arco); T.traco([(m[0]-.6,m[1]-.6),(m[0]+1.2,m[1]+5)],[1.4,1.4],lambda f,k:'o' if f<.2 else 'M')
def orelhona(T,hx,hy,ang,S):
    o=(ang-S['orang']+14)/16
    for dx,dy,c in ((4.6,.8,'218'),(2,1.6,'368')): p=(hx+dx-o*.7,hy+dy-1.6+abs(o)*.3); T.bola(p,2.9,lambda u,v:c[1] if u*u+v*v<.42 and v<.4 else c[2] if u*u+v*v<.5 and v>0 else ('4' if v<-.4 and c[0]=='3' else c[0]))
RATO=dict(face=orelhona,h=5.4,c=4.6,corpo=(7.2,6.8,5.6),pelo='4321',barriga='4',perna='321',perna2='211',pe='6',pe2='S',grossa=.86,cab=(1.8,-5.6),pesc=(2.6,3.4),pw=(5.4,4.8),passo=7,alto=2.4,bob=1,dobra=1.1,lombo=pa,
 rabo=dict(w=[1.9,1.7,1.5,1.3,1.1,1],el=2.6,ang=(170,162,166,184,200),ang2=(196,190,176,158,150),ang3=(186,184,176,164,150),mexe=.9),rabocor='S68',
 orang=116,
 cabeca=["...3444.....","..344444....",".3444Wk44...","33444kk4444.","23444444444S","2334444444l6",".233444lll..","...333......"],pisca={(5,2):'4',(6,2):'4',(5,3):'2',(6,3):'2'},boca={(7,6):'W'})
# Jacaré do Esgoto: comprido, baixo, focinho cheio de dente
def placas(T,quad,omb,arco,S,sentado):
    for i in range(7):
        x,y=meio(quad,omb,-.12+i*.2,-S['corpo'][1]*.5-.2,arco); T.p(x,y,'J'); T.p(x-1,y,'h'); T.p(x,y+1,'H') if i%2 else None
JACARE=dict(h=4.4,c=6.4,corpo=(6,6.6,5.8),pelo='hHiI',barriga='y',perna='HiI',perna2='IIx',pe='H',pe2='C',grossa=1,cab=(2.6,-5.2),pesc=(1.6,4.4),pw=(5.6,5),passo=5.4,alto=2,bob=.55,dobra=.5,lombo=placas,
 rabo=dict(w=[5.4,4.6,3.6,2.6,1.6,1],el=2.15,ang=(182,184,186,182,172),ang2=(186,188,188,182,170),ang3=(180,182,184,178,166),mexe=.8),rabocor='HiI',
 cabeca=[".hh..........",".hWkh........","HhkkhhJ...hJ.","HhhhhhhhhhhkhJ","iHHhhhhhhhhhhH","iiWHHWHWHWHHW.",".iyyyyyyyyyy..","...iyyyyyy..."],pisca={(2,1):'h',(3,1):'h',(2,2):'I',(3,2):'I'},boca={(6,6):'R',(7,6):'R',(8,6):'R'})
# Ouriço de Sylvaren: meia bola de espinho, com folha e cogumelo do bosque espetados
def espinhos(T,quad,omb,arco,S,sentado):
    c=meio(quad,omb,.42,-.6,arco); c=(c[0],c[1]+(1 if sentado else 0)); b=S.get('_eri',0); rx,ry=9.2,8+b*.4
    for i in range(12):
        a=188-i*13.4; p=(c[0]+rx*.88*math.cos(math.radians(a)),c[1]-ry*.88*math.sin(math.radians(a))); T.traco([p,anda(p,a+10,2.6+b)],[2,.8],lambda f,k:'T' if f<.45 else 'C')
    cupula(T,c,rx,ry,3,lambda u,v,x,y:('a' if (x+2*y)%5==0 and v<.1 else 'T' if (x+2*y)%5==1 else 'm' if u+v*.6<.35 else 'M') if v<.18 else 'M' if (x+y)%3 else 'B')
    x,y=round(c[0])-4,round(c[1]-ry)-1; T.carimbo([".Jh.","JhhH","hHi."],x-1,y); T.carimbo([".R.","ReR","WCW",".C."],x+6,y-2)
OURICO=dict(h=4.6,c=3.8,corpo=(6,6,5.6),pelo='CLtT',barriga='L',perna='tTm',perna2='mMB',pe='L',pe2='C',grossa=.82,cab=(1.4,-6),pesc=(2,4),pw=(5.6,5),passo=4.6,alto=1.8,bob=.8,dobra=.4,lombo=espinhos,
 rabo=dict(w=[1.6,1],el=1.2,ang=(190,190),ang2=(190,190),ang3=(190,190),mexe=.3),rabocor='tTm',
 orelha=dict(l=2.4,w=2.6,cor='tLT',cor2='TmM',b=(2.2,1.6),dx=1.6,a=0),orang=112,
 cabeca=["..LCCL....",".LCCCCC...","LCCWkCCC..","tCCkkCCCCk","tLCCCCCCkk","ttLLCCCC..",".TtLLLL..."],pisca={(3,2):'C',(4,2):'C',(3,3):'t',(4,3):'t'})
# Tatu de Rebite: placa de aço em faixas, com rebite de cobre
def chapa(T,quad,omb,arco,S,sentado):
    c=meio(quad,omb,.46,.4,arco); rx,ry=9.4,8.4
    def cor(u,v,x,y):
        f=(x+30)%4
        if v>.12: return 'b' if f==0 else 'c'
        if f==0: return 'n' if v>-.7 else 'b'
        if f==2 and y in(-2,-6): return 'Y' if y==-6 else 'o'
        return ('W' if v<-.62 and u<.25 else 'l' if v<-.35 and u<.5 else 'g' if u<.55 else 'c')
    cupula(T,c,rx,ry,2.4,cor)
TATU=dict(h=4.8,c=4.8,corpo=(6.4,6.4,6),pelo='tTmM',barriga='T',perna='TmM',perna2='MMB',pe='m',pe2='l',grossa=.95,cab=(3.2,-5.4),pesc=(1.6,3.8),pw=(5,4),passo=5,alto=2,bob=.7,dobra=.35,lombo=chapa,
 rabo=dict(w=[3.4,2.8,2.2,1.6,1],el=2.2,ang=(196,190,184,178),ang2=(200,196,186,176),ang3=(196,190,184,178),mexe=.7),rabocor='lgb',
 orelha=dict(l=4,w=2.2,cor='tST',cor2='mMM',b=(1.8,1.2),dx=1.4,a=4),orang=108,
 cabeca=["..lgg.....",".lWlgg....","tTTWkTT...","mTTkkTTTT.","mTTTTTTTTk",".mmTTTTTm.","..mmmm...."],pisca={(3,2):'T',(4,2):'T',(3,3):'M',(4,3):'M'})
# Burrico da Caravana: orelhão, manta enrolada e saco de carga
def carga(T,quad,omb,arco,S,sentado):
    w=S['corpo'][1]; a=meio(quad,omb,.44,-w*.5,arco); x,y=round(a[0]),round(a[1])
    T.traco([(x+4.4,y-.4),(x+4.4,y+7)],[1.2,1.2],lambda f,k:'M')
    T.carimbo(["TTTTTTTT","TtttttTm","TTTTTTTm","mmmYYmmM","TTTAATTm","TTTTTTmM",".mmmmmM."],x-4,y+1)
    T.carimbo([".CeYCuCeY.","CWeyCUWeyY","CCeYCuCeYu","tLRAtXtRAX",".TvoTXTvo."],x-5,y-4)
BURRICO=dict(h=9.6,c=5.2,corpo=(6.8,6.8,7),pelo='lgcb',barriga='W',perna='gcb',perna2='bbn',pe='n',casco=1,cab=(2.6,-10.4),pesc=(2.2,6),pw=(6.4,4.6),passo=8.6,alto=3,bob=.8,dobra=.6,lombo=carga,
 rabo=dict(w=[1.5,1.4,1.4,1.4],el=2.3,ang=(196,214,232,240),ang2=(212,244,262,268),ang3=(210,246,264,268),mexe=.6,tufo='bn'),rabocor='gcb',crina=('b','n'),
 orelha=dict(l=7.4,w=2.6,cor='gSc',cor2='cbn',b=(2.4,1.4),dx=1.4,a=2),orang=108,
 cabeca=["..bgg......",".bgggg.....","bggWkgg....","cggkkggg...","cgggggggWW.","ccggggWWWWk",".cccgWWWWWl","...ccWWWWl.",".....lll..."],pisca={(3,2):'g',(4,2):'g',(3,3):'b',(4,3):'b'})
# Castor de Basalto: cauda de laje, em blocos de seis lados, e dentão
def laje(T,b,ang,S):
    a=ang[0]; p=[b,anda(b,a,3)]; p+=[anda(p[1],ang[1],4),anda(anda(p[1],ang[1],4),ang[2],4.4)]
    T.traco(p,[3,4.6,7.4,5.8],lambda f,k:None if f>.985 else ('n' if (int(f*9)%3==0 or (int((k+1)*3.2)+int(f*9)//3)%3==0 and f>.3) else 'g' if k>.45 else 'c' if k>-.3 else 'b'))
CASTOR=dict(h=6,c=4.4,corpo=(9.4,8.6,7.2),pelo='TmMB',barriga='T',perna='mMB',perna2='BBK',pe='o',pe2='A',grossa=.95,cab=(1.4,-8.4),pesc=(2.8,5),pw=(7.4,6.4),passo=5.6,alto=2.2,bob=.8,dobra=.6,caudafn=laje,
 rabo=dict(w=[3,3],el=3,ang=(188,184,180),ang2=(196,188,178),ang3=(184,180,174),mexe=.7),rabocor='cbn',
 orelha=dict(l=2.2,w=2.6,cor='mTM',cor2='MBB',b=(2,1.8),dx=1.6,a=0),orang=116,
 cabeca=["..TTTT....",".TTTTTT...","TTTWkTTT..","mTTkkTTTKK","mTTTTTttKK","mmTTttttt.",".mmTttWWt.","..mmm.WW.."],pisca={(3,2):'T',(4,2):'T',(3,3):'M',(4,3):'M'})
# Panda-vermelho: anel na cauda grossa, perna e barriga pretas, máscara branca
def cauda_anel(T,b,ang,S):
    t=S['rabo']; p=[b]
    for a in ang: p.append(anda(p[-1],a,t['el']))
    T.traco(p,t['w'],lambda f,k:('G' if k>.2 else 'r' if k>-.4 else 's') if int(f*9.5)%2==0 else ('C' if k>.2 else 'a' if k>-.4 else 'T') if f<.93 else 'V')
def orelha_panda(T,hx,hy,ang,S):
    o=(ang-S['orang']+14)/16
    for dx,dy,c in ((6.6,1.2,'aV'),(2.2,2,'CV')): p=(hx+dx-o*.6,hy+dy-1.4+abs(o)*.3); T.bola(p,2.3,lambda u,v:c[1] if u*u+(v-.25)**2<.24 else c[0] if v<.4 else 'L')
PANDA=dict(h=6.6,c=4.8,corpo=(7.4,6.6,6.4),pelo='oGrs',barriga='K',perna='nNK',perna2='KKK',pe='K',pe2='b',grossa=1.05,cab=(1,-9),pesc=(3.4,6),pw=(6.4,5.6),passo=7.4,alto=2.6,bob=1,dobra=.9,caudafn=cauda_anel,
 rabo=dict(w=[3,4.6,5.6,5.4,4.2,1.6],el=2.9,ang=(168,166,162,158,154),ang2=(150,140,128,118,112),ang3=(190,182,168,150,132),mexe=.8),rabocor='Grs',
 face=orelha_panda,orang=116,
 cabeca=["...oGGo....","..oGGGGGo..",".oGGGWWGGo.","GGGGWkGGGo.","CrGGkkrCCC.","CCrGrrCCCkk","CCCrCCCCCC.",".sCCCCCCl..","...sCCl...."],pisca={(4,3):'G',(5,3):'G',(4,4):'V',(5,4):'V',(5,2):'W',(6,2):'W'})
# Salamandra de Brasa: pele de carvão, mancha de brasa e crista de fogo baixo
def brasa(T,quad,omb,arco,S,sentado):
    f=S.get('_g',0)
    for i,(q,v) in enumerate(((.02,-1.6),(.3,-2.4),(.58,-1.8),(.86,-2.4),(.16,.6),(.46,.4),(.74,.8))):
        x,y=meio(quad,omb,q,v,arco); c='Y' if (f//2+i)%4==0 else 'A' if i%2 else 'O'; T.p(x,y,c); T.p(x+1,y,'O'); T.p(x,y+1,'R') if i<4 else None
def cauda_brasa(T,b,ang,S):
    t=S['rabo']; p=[b]; f=S.get('_g',0)
    for a in ang: p.append(anda(p[-1],a,t['el']))
    T.traco(p,t['w'],lambda u,k:('A' if (f//2)%2 else 'Y') if u>.93 else 'O' if u>.84 or (int(u*13)%4==1 and k>-.3) else 'n' if k>.3 else 'N' if k>-.5 else '5')
def labareda(T,quad,omb,arco,S,sentado):
    brasa(T,quad,omb,arco,S,sentado); f=S.get('_g',0)   # crista de fogo baixo, do ombro à cauda
    for i,(q,l) in enumerate(((-.16,2.6),(.1,3.8),(.36,4.8),(.62,4.4),(.86,3.2))):
        a=meio(quad,omb,q,-S['corpo'][1]*.42,arco); h=l+[0,.9,1.4,.4][(f+i*3)%4]; o=[-1.6,-2.2,-1.4,-2.6][(f+i)%4]
        T.traco([(a[0]+.6,a[1]+.8),(a[0]+.1,a[1]-h*.45),(a[0]+o,a[1]-h)],[3,2.4,.8],lambda u,k:'Y' if u<.3 and abs(k)<.6 else 'A' if u<.55 and abs(k)<.7 else 'O' if u<.85 else 'R')
SALAMANDRA=dict(h=4.6,c=5.4,corpo=(5.2,5.8,5.4),pelo='bnN5',barriga='O',perna='nN5',perna2='555',pe='N',pe2='O',grossa=.86,cab=(2.6,-5.6),pesc=(1.6,4.2),pw=(5.2,4.8),passo=6.4,alto=2.2,bob=.7,dobra=.9,lombo=labareda,caudafn=cauda_brasa,
 rabo=dict(w=[4.2,3.6,3,2.2,1.6,1],el=2.8,ang=(184,184,178,168,156),ang2=(190,190,182,168,150),ang3=(184,176,156,126,120),mexe=.8),rabocor='nN5',
 cabeca=["..bAAAb...",".bbAWkAb..","bbbAkkAnb.","nbbbAAnnnb","nnnnnnnnnn","NOOOAAOOO.",".NNOOOO..."],pisca={(4,1):'O',(5,1):'O',(4,2):'R',(5,2):'R'},boca={(9,5):'e',(10,5):'e'})
# Macaco de Corda: brinquedo de lata com chave nas costas que não para de girar
def corda(T,quad,omb,arco,S,sentado):
    a=meio(quad,omb,.5,-S['corpo'][1]*.5,arco); x,y=a; f=S.get('_g',0)/8
    for i in range(-3,4):   # colete
        for j in range(0,6):
            p=meio(quad,omb,.6+i*.11,-3+j,arco); T.p(p[0],p[1],'e' if j<1 else 'R' if i<2 else 'v')
    p=meio(quad,omb,.62,0,arco); T.p(p[0],p[1]-1,'Y'); T.p(p[0],p[1]+1,'A')
    g=math.cos(2*math.pi*f); w=max(.6,abs(g)*3.4); x-=1.4
    T.traco([(x,y+1),(x,y-3)],[1.6,1.6],lambda u,k:'o')
    for s in (-1,1):
        c=(x+s*w,y-5); T.bola(c,max(.9,2.3*max(.45,abs(g))),lambda u,v:None if u*u+v*v<.2 and abs(g)>.55 else 'y' if v<-.3 else 'Y' if u<.3 else 'o',2.4)
    T.p(x,y-5,'A'); T.p(x,y-4,'A')
MACACO=dict(h=8,c=3.8,corpo=(6,5.8,6.6),pelo='tTmM',barriga='T',perna='TmM',perna2='MMB',pe='L',pe2='C',grossa=.9,cab=(.2,-9.2),pesc=(3.4,6),pw=(5,4.6),passo=7.6,alto=3,bob=1,dobra=.8,lombo=corda,
 rabo=dict(w=[1.8,1.8,1.7,1.6,1.5,1.4],el=2.7,ang=(176,164,130,84,24),ang2=(170,150,112,60,350),ang3=(180,168,132,80,16),mexe=.8),rabocor='TmM',
 orelha=dict(l=2.4,w=3.6,cor='LtT',cor2='tTm',b=(1,5.6),dx=0,a=62),orang=112,
 cabeca=["....vV....","...eRRv...","...eRRv...","..YYYYYY..",".mTTTTTTm.","mTTLLWkLL.","mTLLLkkLL.","mTLLLLLLLC","mmLCCCCCCC",".mtCMMMMC.","..mtCCCC.."],pisca={(5,5):'L',(6,5):'L',(5,6):'T',(6,6):'T'})
# Cãozinho de Ossos: espinha, costela e caveira; a coleira ficou
def ossada(T,quad,omb,arco,S):
    m=meio(quad,omb,.5,-1.6,arco); T.traco([(quad[0]-1.4,quad[1]-1.4),m,(omb[0]+.6,omb[1]-1.8)],[2.4,2,2.4],lambda f,k:('W' if k<.1 else 'l') if int(f*12)%3 else 'g')
    T.bola((quad[0]-.2,quad[1]),2.9,lambda u,v:None if u*u+v*v<.12 else 'W' if v<-.1 and u<.4 else 'l' if v<.5 else 'g')
    a,b=meio(quad,omb,.46,.8,arco),meio(quad,omb,1.02,.8,arco); T.traco([a,b],[4.4,5],lambda f,k:'N')
    for i in range(4):
        q=.42+i*.2; a=meio(quad,omb,q,-1.2,arco); T.traco([a,(a[0]-1,a[1]+2.6),(a[0]+.2,a[1]+4.8-.4*abs(i-1.5))],[1,1,1],lambda f,k:'W' if f<.4 else 'l' if f<.8 else 'g')
    a,b=meio(quad,omb,.5,3.6,arco),meio(quad,omb,1.04,3.4,arco); T.traco([a,b],[1,1],lambda f,k:'g')
OSSOS=dict(h=8.6,c=4.8,corpo=(5,4,5),pelo='WWlg',perna='WWl',perna2='gcb',pe='W',pe2='l',grossa=.52,cab=(1.4,-8.2),pesc=(2.4,5.4),pw=(2.6,2.6),passo=9.6,alto=3.6,bob=1.1,dobra=1.2,tronco=ossada,coleira=('e','R'),colq=.42,
 rabo=dict(w=[1.6,1.4,1.6,1.4,1.3],el=2.4,ang=(150,140,126,108),ang2=(136,122,106,88),ang3=(160,146,126,104),mexe=1.6,vezes=2),rabocor='WlgW',
 cabeca=["..WWWW.....",".WWWWWW....","WWWkkkWW...","WWkkqkWWWk.","lWkkkkWWWkk","lWWkkWWWWWl",".llWWkWkWkW","...lg......","...lWWWWWl."],pisca={(4,3):'k'})
# Filhote de Mamute: domo na cabeça, pelo comprido em mechas, presa e tromba que chega depois
def franja(T,quad,omb,arco,S,sentado):
    x0,x1=round(quad[0]-4),round(omb[0]+2)
    for k in range(5):
        x=x0+(x1-x0)*k/4; q=(x-quad[0])/(omb[0]-quad[0]); a=meio(quad,omb,q,.4,arco); n=(5.4,4.2,5.8,4.4,5)[k]
        T.traco([a,(a[0]-.6,a[1]+n*.6),(a[0]-1.4,a[1]+n)],[4.6,3.6,1],lambda f,u:'T' if u>.5 and f<.5 else 'm' if u>-.2 else 'M')
def tromba(T,hx,hy,ang,S):
    o=(ang-S.get('orang',112)+14)/30; b=(hx+11.4,hy+7)
    T.traco([(hx+9.6,hy+9.4),(hx+11,hy+13),(hx+14.6,hy+14.4),(hx+18,hy+12)],[2,2,1.8,.9],lambda f,k:'g')
    p=[b,(b[0]+2,b[1]+3.4),(b[0]+1.8-o*1.4,b[1]+7),(b[0]+3-o*2.6,b[1]+10),(b[0]+5.6-o*2,b[1]+10.6-abs(o))]
    T.traco(p,[4.6,3.6,2.8,2.3,1.9],lambda f,k:'m' if int(f*13)%3==2 and f>.2 else 't' if k<-.35 else 'T' if k<.45 else 'm')
    T.traco([(hx+7,hy+9.6),(hx+7.6,hy+13),(hx+11,hy+15),(hx+15,hy+13)],[2.4,2.2,2,1],lambda f,k:'L' if f<.15 else 'W' if k<.2 else 'C')
    e=(hx+2.4-o*1.2,hy+6.6); T.traco([(hx+3.4,hy+5),e,(e[0]-.6-o,e[1]+3.6)],[3.4,4.4,2],lambda f,k:'M' if k<.1 else 'B')
MAMUTE=dict(h=8.6,c=4.6,corpo=(9.6,9.4,9),pelo='TmMB',barriga='M',perna='mMB',perna2='BBK',pe='l',casco=1,grossa=1.3,cab=(-2.4,-12.6),pesc=(5,7.6),pw=(8.6,8.6),passo=6.6,alto=2.2,bob=.6,dobra=.35,lombo=franja,face=tromba,
 rabo=dict(w=[1.6,1.4,1.3],el=2,ang=(214,240,256),ang2=(222,250,262),ang3=(222,250,262),mexe=.8,tufo='MB'),rabocor='mMB',orang=112,
 cabeca=["....atta.....","..attTTTTa...",".atTTTTTTTT..",".tTTTTTTTTTm.","tTTTTTTTTTTT.","TTTTTTTTWkTT.","TTTTTTTTkkTTm","mTTTTTTTTTTTm","mmTTTTTTTTTmm",".mmTTTTTTTmm.","..mmmmmmmmm.."],pisca={(8,5):'T',(9,5):'T',(8,6):'M',(9,6):'M'})
def quatro(f):
    q=lambda m,n,p=None:[m(dict(f,_g=i//3 if p else i),i,**({'pisca':i==22} if p else {})) for i in range(n)]
    return {'ax':B.BX,'foot':B.CH,'anims':{'corre':q(B.corre,8),'trote':q(B.trote,8),'parado':q(B.parado,24,1),'senta':q(B.senta,24,1),'salto':q(B.salto,8)}}
QUATRO=dict(rato=RATO,jacare=JACARE,ourico=OURICO,tatu=TATU,burrico=BURRICO,castor=CASTOR,panda=PANDA,salamandra=SALAMANDRA,macaco=MACACO,ossos=OSSOS,mamute=MAMUTE,capivara=CAPIVARA)
SEM_SENTAR=('jacare','tatu','burrico','salamandra','mamute')
def em_pe(k):
    r=quatro(QUATRO[k])
    if k in SEM_SENTAR: del r['anims']['senta']
    return r
# ── Pernas de casca (caranguejo, escorpião, aranha, escaravelho): duas peças, joelho acima do corpo. ──
gira=lambda o,ang:(lambda u,v,c=math.cos(math.radians(ang)),s=math.sin(math.radians(ang)):(o[0]+u*c-v*s,o[1]-u*s-v*c))
def pata(T,a,pe,sobe,cor,w=(1.9,1.6,1),fora=0):
    j=((a[0]+pe[0])/2+fora,min(a[1],pe[1])-sobe); T.traco([a,j,pe],list(w),lambda f,k:cor[0] if f<.42 else cor[1] if f<.85 else cor[2])
def passo(t,f,x,p,al): return B.pe_corrida2(t,f,x,p,al,.55)
SALTA=[-1,-1.6,2.6,5,5.4,2.6,-1.2,-.3]
def anims(corre,trote,parado,salto,senta=None):
    r={'corre':[corre(i) for i in range(8)],'trote':[trote(i) for i in range(8)],'parado':[parado(i,i==22) for i in range(24)],'salto':[salto(i) for i in range(8)]}
    if senta: r['senta']=[senta(i,i==22) for i in range(24)]
    return r
def olho2(T,x,y,pisca=False,p='T',q='M',w='W',k='k'):
    x,y=round(x),round(y)
    for (i,j),c in ({(0,0):p,(1,0):p,(0,1):q,(1,1):q} if pisca else {(0,0):w,(1,0):k,(0,1):k,(1,1):k}).items(): T.p(x+i,y+j,c)
# ── Caranguejo do Cais: casco largo com craca, um olho no pedúnculo, pinça grande que abre e fecha ──
def caranguejo(t,amp=0,al=0,alto=0,bob=0,ab=14,braco=0,pisca=False,ped=0):
    T=Tela(W,H); y=CH-8.8-alto-bob; x=BX-2
    fora=lambda p,k:(p[0]+(k*alto*.25),p[1]-alto*.8)
    for i,(b,f) in enumerate(((-5,-9.4),(-1,-3),(3,4.6))): pata(T,(x+b+1.6,y+1.6),fora(passo(t,.5*(i%2)+.25,x+f+1.6,amp,al),i-1),2,'vVV')
    def pinca(o,a,ab,tam,c):
        p=anda(o,a,3.2*tam); T.traco([o,anda(o,a,1.4*tam),p],[3.2*tam,5.4*tam,5.4*tam],lambda f,k:c[0] if k>.45 else c[1] if k>-.35 else c[2])
        for s,l in ((1,4.6),(-1,4)): q=anda(p,a+s*(14+ab*.5),1.4*tam); m=anda(q,a+s*(10+ab),l*.55*tam); T.traco([q,m,anda(m,a+s*(ab-22),l*.55*tam)],[3*tam,2.4*tam,1],lambda f,k:c[3] if f>.8 else c[0] if k>.3 else c[1] if k>-.4 else c[2])
    o2=(x+12.6,y+.4-braco*.5); T.traco([(x+7,y+1),(x+10.4,y+2.6),o2],[2.4,2.2,2],lambda f,k:'v'); pinca(o2,34+braco*3,ab*.6,.62,'RvVo')
    e=(x-.4+ped*.8,y-8.4); T.traco([(x+.2,y-4),e],[1.3,1.3],lambda f,k:'v'); T.bola(e,1.5,lambda u,v:'o' if v<.1 else 'r')   # o outro pedúnculo, atrás
    cupula(T,(x,y),9.4,6.2,3.6,lambda u,v,i,j:'A' if v<-.72 and u<.3 else 'o' if v<-.42 and u<.6 else 'O' if v<0 and u<.82 else 'R' if v<.2 else 'L' if v<.42 else 't')
    for q in (-7,-3,1,5): T.p(x+q,y+.4,'v'); T.p(x+q+1,y+.4,'v')
    for i,j in ((-5,-3),(-1,-5),(4,-3)): T.p(x+i,y+j,'y')
    T.carimbo([".Cl.","CbCg","lCgg"],round(x)-7,round(y)-7)                                   # craca do cais
    for i,(b,f) in enumerate(((-6,-11.4),(-2.4,-5.2),(1.4,1.6),(5,7.6))): pata(T,(x+b,y+3),fora(passo(t,.5*(i%2),x+f,amp,al),(i-1.5)),2.6,'oRv',(2.4,2,1))
    e=(x+3.6+ped,y-9); T.traco([(x+3,y-4),e],[1.5,1.3],lambda f,k:'O'); T.bola((e[0]+.3,e[1]-.3),2,lambda u,v:'y' if v<-.4 else 'A'); olho2(T,e[0]-.3,e[1]-1.2,pisca,'A','r')
    o=(x+11.6,y-2.6-braco); T.traco([(x+6.4,y+2.4),(x+11.4,y+2.8),o],[2.8,2.6,2.6],lambda f,k:'O' if k<.2 else 'R'); pinca(o,58+braco*4,ab,.96,'oORy')
    return T.img()
def caranguejo_anims():
    return anims(lambda i:caranguejo(i/8,7,2.4,bob=.8*sen(2*i/8),ab=14+12*sen(i/8),braco=.9*sen(i/8-.15),ped=.5*sen(2*i/8-.2)),lambda i:caranguejo(i/8,4.6,1.8,bob=.5*sen(2*i/8),ab=14+8*sen(i/8),braco=.7*sen(i/8-.15)),
     lambda i,p:caranguejo(0,bob=[0,0,0,-1,-1,-1,-1,-1,-1,0,0,0][i%12],ab=[10]*4+[34,40,8,34,40,8]+[10]*14 and ([10]*4+[30,38,6,6,30,38,6,6]+[10]*12)[i],braco=.9*sen(i/12-.15),pisca=p),
     lambda i:caranguejo(0,alto=max(0,SALTA[i]),bob=min(0,SALTA[i]),ab=[6,4,40,46,40,20,6,10][i],braco=[-.6,-1,1.6,2.2,1.4,.2,-1,0][i]))
# ── Broto Mordedor: botão de flor que morde, num pé de raiz ──
def broto(t,amp=0,al=0,alto=0,bob=0,ab=8,bal=0,pisca=False,folha=0,estica=0):
    T=Tela(W,H); x=BX-3; y=CH-7.6-alto-bob
    pe=lambda f,dx,k:(lambda q:(q[0]+k*alto*.3,q[1]-alto*.75))(passo(t,f,x+dx,amp,al))
    def raiz(b,p,c): T.traco([(x+b,y+2),((x+b+p[0])/2+(p[0]-x)*.16,(y+p[1])/2-.2),(p[0],p[1]-.8),(p[0]+1.6,p[1]-.8)],[3,2.4,1.8,1],lambda f,k:c[0] if k<-.2 else c[1] if k<.5 else c[2])
    raiz(-.6,pe(.5,-3.6,-1),'MBB'); raiz(2.2,pe(0,5,1),'MBB')
    # folhas-braço, atrasadas
    for s,c in ((1,'iII'),(-1,'JhH')):
        a=(24 if s>0 else 158)+folha*s*-1; o=(x+s*2.6,y-1); m=anda(o,a,3.6); T.traco([o,m,anda(m,a-s*26,3.8)],[1.4,4.2,.9],lambda f,k:c[0] if k*s*-1>.1 else c[1] if abs(k)<.85 else c[2])
    T.traco([(x-.4,y+1.6),(x+.2,y-2)],[7.6,6.4],lambda f,k:'J' if k<-.6 else 'h' if k<-.05 else 'H' if k<.6 else 'i')
    raiz(-2.6,pe(0,-6.4,-1.4),'TmM'); raiz(1.4,pe(.5,2,.6),'TmM')
    n=(x+.8+bal*.5,y-5.4-estica*.5); h=(x-1.6+bal,y-9.4-estica); T.traco([(x,y-1.6),n,(h[0]+1.4,h[1]+.4)],[3.6,3,3.4],lambda f,k:'h' if k<0 else 'H')
    inc=8-bal*3; g=gira(h,inc); up=gira(h,inc+ab); lo=gira(h,inc-ab*.7)
    T.poli([g(0,0),up(12.6,.4),g(11,0),lo(11.4,-.4)],'V')
    if ab>12: T.traco([g(3,-.6),g(8,-.9),g(11.6,-.2-ab*.02)],[2,2.4,1.4],lambda f,k:'6' if k<.1 else 'e')
    # pétala de baixo e de cima: a de cima é a testa
    T.poli([lo(-.6,.4),lo(12.6,0),lo(11,-2.8),lo(6.6,-4.6),lo(1.4,-4)],lambda i,j:'A' if (i+j)%5 else 'o')
    T.traco([lo(.6,-3.4),lo(6.4,-3.9),lo(10.8,-2.2)],[1.2,1.2],lambda f,k:'G')
    U=[up(-1,-.4),up(13.8,-.2),up(13.4,1.8),up(10,5.4),up(5,7.4),up(.6,6),up(-1.6,2.6)]
    T.poli(U,lambda i,j:'Y' if (i*2+j)%7 else 'A'); T.traco([up(-.6,5),up(5,6.6),up(9.8,4.8),up(13,1.6)],[1.9,2.2,2,1.4],lambda f,k:'y' if k<.2 else 'Y'); T.traco([up(-.8,.6),up(6,.9),up(12.4,.4)],[1.3,1.3],lambda f,k:'o')
    for u in (4,7.4,10.8): p=up(u,-.8); T.p(p[0],p[1],'C'); p=up(u,-1.7); T.p(p[0],p[1],'C') if ab>12 else None
    for u in (5.6,9): p=lo(u,.7); T.p(p[0],p[1],'C'); p=lo(u,1.5); T.p(p[0],p[1],'C') if ab>12 else None
    # sépalas e o broto no topo
    for a,l,c in ((inc+158,4.6,'hH'),(inc+196,4.4,'Hi'),(inc+118,4,'Jh')): p=anda(h,a,1); T.traco([p,anda(p,a-6,l*.5),anda(p,a-20,l)],[2.4,2.8,.8],lambda f,k:c[0] if k>0 else c[1])
    a=up(2.4,6.6); T.traco([a,(a[0]-.6-bal*.3,a[1]-2),(a[0]+1.2-bal*.8,a[1]-3.8)],[1.1,1.1,1.1],lambda f,k:'J'); e=(a[0]+1.2-bal*.8,a[1]-3.8); T.bola((e[0]+.6,e[1]),1.5,lambda u,v:'j' if v<0 else 'J')
    e=up(6.4,4.4); olho2(T,e[0],e[1],pisca,'Y','r'); return T.img()
def broto_anims():
    bo=[6,14,26,34,26,12,4,4]
    return anims(lambda i:broto(i/8,6,2.6,bob=1.1*sen(2*i/8-.1),ab=bo[i],bal=1.3*sen(i/8-.1),folha=16*sen(2*i/8-.3)),lambda i:broto(i/8,4.2,2,bob=.7*sen(2*i/8-.1),ab=8+3*sen(i/8),bal=.9*sen(i/8-.1),folha=10*sen(2*i/8-.3)),
     lambda i,p:broto(0,bob=[0,0,0,-1,-1,-1,-1,-1,-1,0,0,0][i%12]*.9,ab=([5]*13+[16,30,36,30,3,3]+[5]*5)[i],bal=.8*sen(i/12-.15)+([0]*13+[-.6,-1,.6,1.2,1,.4]+[0]*5)[i],folha=7*sen(i/12-.25),pisca=p),
     lambda i:broto(0,alto=max(0,SALTA[i])*.9,bob=min(0,SALTA[i]),ab=[4,4,30,44,38,10,3,5][i],bal=[-.5,-1.2,.4,1.8,1.6,.4,-.6,0][i],folha=[0,-14,-30,-10,24,34,12,0][i],estica=[0,-.6,.8,1,.4,0,-.8,0][i]))
# ── Escorpião de Vidro: corpo transparente de sal, cauda em arco com o ferrão aceso ──
def escorpiao(t,amp=0,al=0,alto=0,bob=0,cauda=0,ab=12,pisca=False,brilho=0):
    T=Tela(W,H); x=BX-1; y=CH-6-alto-bob; pe=lambda f,dx,k:(lambda q:(q[0]+k*alto*.3,q[1]-alto*.7))(passo(t,f,x+dx,amp,al))
    for i,(b,f) in enumerate(((-3,-7),(3,4.6))): pata(T,(x+b+1,y+.6),pe(.5*(i%2)+.25,f+1.8,i-1),1.6,'XXx',(1.4,1.2,1))
    # cauda: gomos em arco; cada um atrasa mais
    p=[(x-6,y-.4)]
    for k,a in enumerate((158,128,98,66,34,2)): p.append(anda(p[-1],a+cauda*(.4+.35*k)*4,3.1))
    def pinca(o,a,c,tam):
        q=anda(o,a,2.2*tam); T.traco([o,q],[2.4*tam,4.6*tam],lambda f,k:c[0] if k>.1 else c[1])
        for s,l in ((1,3.2),(-1,2.5)): m=anda(q,a+s*(20+ab),l*tam); T.traco([q,m,anda(m,a+s*(ab-26),l*tam)],[2.3*tam,2*tam,1],lambda f,k:c[0] if s>0 else c[1])
    T.traco([(x+4,y),(x+8.4,y-1),(x+9.6,y-4.4)],[1.8,1.6,1.4],lambda f,k:'X'); pinca((x+9.6,y-4.4),68,'uX',.8)
    for k in range(6):
        a,b=p[k],p[k+1]; T.traco([a,b],[3.4-.24*k,3-.24*k],lambda f,q,k=k:'u' if f<.2 else 'W' if q>.5 else 'z' if q>-.1 else 'q' if q>-.6 else 'U')
    e=p[-1]; T.bola(e,2.4,lambda u,v:'W' if v<-.4 and u<.2 else 'Q' if v<.3 else 'q'); T.traco([anda(e,-8+cauda*8,1.4),anda(e,-34+cauda*8,3.8),anda(e,-62+cauda*8,5)],[1.9,1.4,.8],lambda f,k:('j' if brilho else 'J') if f>.35 else 'Q')
    # tronco em placas
    for k,(cx,r,h) in enumerate(((-6,2.6,2.3),(-3.2,3.2,2.9),(0,3.5,3.2),(3.4,3.4,3.1))):
        T.bola((x+cx,y-.2),r,lambda u,v:'W' if v<-.62 and u<.4 else 'z' if v<-.2 else 'q' if v<.35 else 'U' if v<.75 else 'u',h)
        for v in (-1,0,1): T.p(x+cx-r+.6,y+v,'U')
    for i,(b,f) in enumerate(((-4.4,-10),(-1.6,-4.4),(1.4,2),(4,7.6))): pata(T,(x+b,y+1.4),pe(.5*(i%2),f,i-1.5),1.4,'UuX',(1.7,1.4,1),fora=(-1.4,-.8,.8,1.4)[i])
    T.bola((x+6.6,y-1),3.2,lambda u,v:'W' if v<-.55 and u<.3 else 'z' if v<.1 else 'q' if v<.6 else 'U',2.9); olho2(T,x+6.4,y-2.4,pisca,'z','u',w='W')
    T.traco([(x+7,y+1.6),(x+11.6,y+2.8),(x+13.8,y-.4)],[2,1.7,1.6],lambda f,k:'U' if k<.2 else 'u'); pinca((x+13.8,y-.4),48,'zU',1.1)
    return T.img()
def escorpiao_anims():
    return anims(lambda i:escorpiao(i/8,6,2.2,bob=.6*sen(2*i/8),cauda=1.1*sen(i/8-.2),ab=12+10*sen(i/8)),lambda i:escorpiao(i/8,4.2,1.8,bob=.4*sen(2*i/8),cauda=.8*sen(i/8-.2),ab=12+6*sen(i/8)),
     lambda i,p:escorpiao(0,bob=[0,0,0,-1,-1,-1,-1,-1,-1,0,0,0][i%12]*.8,cauda=.8*sen(i/12-.2),ab=([8]*5+[26,8,26,8]+[8]*15)[i],pisca=p,brilho=i in(14,15,16)),
     lambda i:escorpiao(0,alto=max(0,SALTA[i])*.8,bob=min(0,SALTA[i])*.8,cauda=[.8,1.6,.4,-1.8,-2.6,-1.4,.4,.2][i],ab=[6,6,30,36,20,10,6,8][i],brilho=2<i<6))
# ── Aranha do Claustro: o abdome é a rosácea do mosteiro, vidro de cor com risca de chumbo ──
ROSACEA=["....lllll....","..llYYNRRlg..",".lUYYYNRRRFg.",".lUUYYNRRFFg.","lUUUUYNRFFFFg","lUUUNNyNNFFFb","lNNNNyyANNNNb","lhhhNNANNoooc","lhhhhiNsooooc",".ghhiiNssooc.",".giiiiNssssc.","..gciiNsscb..","....bbbbb...."]
def aranha(t,amp=0,al=0,alto=0,bob=0,abd=(0,0),pisca=False,luz=0):
    T=Tela(W,H); x=BX+1; y=CH-8.4-alto-bob; pe=lambda f,dx,k:(lambda q:(q[0]+k*alto*.3,q[1]-alto*.7))(passo(t,f,x+dx,amp,al))
    pt=lambda b,f,s,fo,fa,c,k:pata(T,(x+b,y+1),pe(fa,f,k),s,c,(1.5,1.2,1),fora=fo)
    pt(-1,-9.4,3,-2,.75,'mMM',-1); pt(3.4,8.4,3,1.4,.25,'mMM',1)
    pt(-1.6,-13.6,3.4,-2.6,0,'Aom',-1.4); pt(-.6,-6,4.4,-2,.5,'Aom',-.6)
    T.bola((x,y),3.2,lambda u,v:'g' if v<-.5 and u<.3 else 'c' if v<0 and u<.6 else 'b' if v<.6 else 'n',2.9)
    ax,ay=round(x-13.8+abd[0]),round(y-10+abd[1]); T.traco([(x-1.6,y),(ax+10,ay+9)],[2.4,2.2],lambda f,k:'n'); T.carimbo(ROSACEA,ax,ay)
    for i,(u,v) in enumerate(((2,3),(8,2),(10,4),(10,8),(8,10),(4,9),(2,8),(1,5))):   # o sol passando pela rosácea
        if luz and (i+1==luz or i+1==luz-1): T.p(ax+u,ay+v,'W'); T.p(ax+u+1,ay+v,'W')
    pt(3,12.4,5.2,1.2,.5,'YAo',1.4)
    T.bola((x+5,y),3.5,lambda u,v:'l' if v<-.55 and u<.2 else 'g' if v<-.05 and u<.6 else 'c' if v<.55 else 'b',3.3)
    for d in (0,2.2): T.traco([(x+5.4+d,y+2.8),(x+6+d,y+5)],[1.3,.9],lambda f,k:'b' if f<.5 else 'W')
    olho2(T,x+5.2,y-1.8,pisca,'g','b'); pata(T,(x+2,y+2.6),pe(0,4.8,.6),.2,'Aom',(1.4,1.2,1),fora=.8); return T.img()
def aranha_anims():
    return anims(lambda i:aranha(i/8,4.8,2.6,bob=.6*sen(2*i/8),abd=(.4*sen(i/8),.9*sen(2*i/8-.2))),lambda i:aranha(i/8,3.6,2,bob=.4*sen(2*i/8),abd=(0,.6*sen(2*i/8-.2))),
     lambda i,p:aranha(0,bob=[0,0,0,-1,-1,-1,-1,-1,-1,0,0,0][i%12]*.9,abd=(0,.8*sen(i/12-.2)),pisca=p,luz=max(0,min(8,i-8)) if 8<i<17 else 0),
     lambda i:aranha(0,alto=max(0,SALTA[i])*1.1,bob=min(0,SALTA[i])*1.2,abd=(0,[.4,1,1.4,.2,-1.2,-1.4,.8,.3][i]),luz=[0,0,1,3,5,7,0,0][i]))
# ── Foquinha do Sino: filhote branco que corre de barriga; o sino chega depois ──
def foca(e=0,alto=0,y0=0,nad=0,rab=0,sino=0,cab=(0,0),pisca=False,inc=0):
    """e: 1 encolhida (dorso alto), -1 esticada, deslizando. nad: ângulo da nadadeira. rab: altura da ponta de trás."""
    T=Tela(W,H); b=CH-alto; hip=(BX-7.4+1.8*e,b-3.3); mid=(BX-1.2+.4*e,b-5.2-2.2*max(0,e)+y0); pei=(BX+4.6-.6*e,b-6.6+y0+(1 if e<-.5 else 0)); fim=(BX-12.4+2.6*e,b-2.2-rab)
    for k,(d,c) in enumerate(((22,'gc'),(-10,'lg'))): T.traco([fim,anda(fim,180-d-rab*4,2.4),anda(fim,180-d*1.2-rab*7,5)],[2,3,1.4],lambda f,q:c[0] if f<.7 else c[1])
    n=(pei[0]+1.8,pei[1]+2.8); T.traco([n,anda(n,-66-nad*.6,3),anda(n,-40-nad*.6,5)],[2.6,2.8,1.4],lambda f,k:'c')
    T.traco([fim,hip,mid,pei],[3,6.4,9.8,9],lambda f,k:'W' if k<.12 else 'l' if k<.62 else 'g')
    for q,v in ((-4,-2),(0,-3),(-1.4,.4)): T.p(mid[0]+q,mid[1]+v,'l'); T.p(mid[0]+q+1,mid[1]+v,'l')
    h=(pei[0]+3.4+cab[0],pei[1]-7.4+cab[1]); T.traco([(pei[0]+.4,pei[1]-1),h],[8.6,8.4],lambda f,k:'W' if k<.35 else 'l')
    hx,hy=round(h[0])-4,round(h[1])-5
    T.carimbo(["..WWWWW...",".WWWWWWW..","WWWWWkWW..","WWWWkkWWl.","WWWWWWWWCk","lWWWWWWCCC","lWWSSWWkCl",".llWWWlll."],hx,hy); T.p(hx+4,hy+2,'W' if pisca else 'c')
    if pisca: T.p(hx+5,hy+2,'W'); T.p(hx+4,hy+3,'c'); T.p(hx+5,hy+3,'c')
    else: olho2(T,hx+4,hy+2,False,w='z')
    a,c=(pei[0]-2.6,pei[1]-4.2+cab[1]*.4),(pei[0]+5.2,pei[1]-1.6+cab[1]*.4); T.traco([a,((a[0]+c[0])/2,(a[1]+c[1])/2+.8),c],[1.7,1.7],lambda f,k:'u' if f>.3 else 'U')
    pendura(T,(c[0]-1,c[1]+.6),sino*14,(".Y.","yYA","yYo","AAo",".k."),1)
    n=(pei[0]-.6,pei[1]+2.6); T.traco([n,anda(n,-104-nad,3),anda(n,-84-nad,5.6)],[3.2,3.4,1.6],lambda f,k:'l' if k<.2 and f<.8 else 'g'); return T.img()
def foca_anims():
    E=[1,.7,.1,-.7,-1,-.9,-.3,.5]; Y=[-.4,-1.4,-1.8,-.8,.6,.8,.4,0]
    def corre(i,f=1): return foca(E[i]*f,max(0,[0,.6,1.4,.8,0,0,0,0][i])*f,Y[i]*f,[-24,-4,24,46,52,40,10,-16][i]*f,[0,.6,1.8,2.6,2,.8,0,0][i]*f,[0,1,.8,-.4,-1.4,-1,.4,.8][i]*f,(.4*E[(i-1)%8]*-f,[.6,.2,-.6,-.6,.2,.8,.8,.8][i]*f))
    return anims(corre,lambda i:corre(i,.62),lambda i,p:foca(.15,0,[0,0,0,-1,-1,-1,-1,-1,-1,0,0,0][i%12],3*sen(i/12),([0]*12+[0,1.6,3,3.6,2,3.4,3.6,2,.8,0,0,0])[i],.5*sen(i/12-.2),(0,0),p),
     lambda i:foca([.6,1,.2,-.6,-.7,-.2,.8,.3][i],max(0,SALTA[i])*.8,[.4,1,-1,-1.4,-.8,.4,1.2,.4][i],[-10,-20,30,56,40,0,-16,0][i],[0,0,2,3.4,3,1,0,0][i],[0,.8,1.6,-.6,-1.8,-1,1.2,.2][i],(0,[.4,1,0,-.8,-.4,.4,1,.2][i])))
# ── Sapo do Mangue: roxo de verruga verde, com uma muda de mangue nas costas; anda aos pulos ──
def sapo(alto=0,q=0,estica=0,frente=0,papo=0,muda=0,pisca=False,boca=0):
    """q: inclinação do tronco. estica: 0 perna de trás dobrada, 1 toda aberta. frente: avanço da mão."""
    T=Tela(W,H); b=CH-alto; g=gira((BX-1.6,b-7),12+q); A,Z=g(5,.6),g(-5,-.6)
    def tras(dx,c):
        j=(Z[0]-.6+dx+estica*1.6,Z[1]+2.4-estica*.6); k=(j[0]+4.6-estica*9,j[1]+.4+estica*1.8); p=(j[0]+1-estica*11.6,b-1+estica*alto*.42); p=(p[0],min(p[1],CH-1))
        T.traco([(Z[0]+1+dx,Z[1]),j,k],[5.4,5,3.4],lambda f,u:c[0] if u<-.2 else c[1] if u<.5 else c[2]); T.traco([k,p,(p[0]+4.8-estica*3.4,p[1]+estica*1.6)],[2.6,2.2,1.9],lambda f,u:c[1] if f<.55 else 'J' if c[0]=='F' else 'H')
    def mao(dx,c):
        p=(A[0]+1.8+dx+frente*4,b-1+(alto*.15 if alto>1 else 0)-max(0,frente)*2.4); T.traco([(A[0]-.2+dx,A[1]+2),((A[0]+p[0])/2+.8,(A[1]+p[1])/2+1.4),p,(p[0]+2,p[1])],[2.8,2.3,1.9,1.4],lambda f,u:c[0] if f<.7 else 'J' if c[0]=='f' else 'H')
    tras(1.8,'Ddd'); mao(1.6,'dd')
    m=g(-2.6,5.6); a=96+muda*10; n=anda(m,a,3.4); T.traco([m,n],[1.2,1.2],lambda f,k:'T'); 
    for s,c in ((1,'hH'),(-1,'jJ')): l=anda(n,a+s*-46-muda*8,2); T.traco([n,l,anda(l,a+s*-74-muda*10,2.6)],[1.4,2.6,.8],lambda f,k:c[0] if k*s<.2 else c[1])
    T.traco([Z,g(0,1),A],[9.4,11.6,10.4],lambda f,k:'p' if k<-.78 and .2<f<.7 else 'F' if k<-.42 else 'f' if k<.16 else 'D' if k<.42 else 'j' if f>.3 and k<.72 else 'J' if f>.3 else 'd')
    for u,v in ((-5,3.4),(-2.4,1.6),(-6.6,.8),(.6,3.6),(-3.6,4.6)): p=g(u,v); T.p(p[0],p[1],'j'); T.p(p[0]+1,p[1],'J'); T.p(p[0],p[1]+1,'H')
    # cabeça: boca larga, papo e olho saltado
    c=g(6.4,1.2); T.bola((c[0]-.4,c[1]+2.8+papo*.3),4+papo*.5,lambda u,v:'j' if v<.35 else 'J',2.8+papo*.5)
    T.bola(c,5.4,lambda u,v:None if v>.36 else 'p' if v<-.72 and u<.2 else 'F' if v<-.2 else 'f',4.4); T.traco([(c[0]-1.6,c[1]+1.7),(c[0]+1.4,c[1]+2.2),(c[0]+5,c[1]+1.2)],[1,1],lambda f,k:'d')
    if boca: T.traco([(c[0]+3.6,c[1]+1.6),(c[0]+5.4+boca*2,c[1]+1-boca*.5)],[1.5,1.8],lambda f,k:'6' if f>.6 else 'e')
    e=(c[0]+1,c[1]-4); T.bola(e,2.5,lambda u,v:'p' if v<-.3 else 'F' if v<.5 else 'f'); T.p(e[0]-2,e[1]+1,'f'); olho2(T,e[0]-.6,e[1]-1.2,pisca,'F','d'); T.p(c[0]+4,c[1]-1,'D')
    tras(-.4,'FfD'); mao(0,'fD'); return T.img()
def sapo_anims():
    P=[(0,-4,0,0,0),(1.2,8,.55,.1,.8),(4.8,14,1,.8,-.6),(7.4,6,.95,1,-1),(7.2,-4,.6,.9,-.6),(4,-10,.2,.6,.6),(0,-8,0,.1,1.2),(0,-6,0,0,.4)]
    def pula(i,f=1): a,q,e,m,mu=P[i]; return sapo(a*f,q*f,e*min(1,f*1.1),m*f,0,mu*f)
    return anims(pula,lambda i:pula(i,.62),lambda i,p:sapo(0,[0,0,0,1,1,1,1,1,1,0,0,0][i%12]*1.2,papo=[0,1,2,2,1,0,0,1,2,2,1,0][i%12],muda=.6*sen(i/12-.2),pisca=p,boca=([0]*15+[1.6,3,1.2]+[0]*6)[i]),lambda i:pula(i,1.15))
# ── Escaravelho do Zênite: casco de lápis-lazúli com friso de ouro, empurrando um sol ──
def escaravelho(t,rola=0,amp=0,al=0,alto=0,bob=0,bola=0,asa=0,pisca=False,ant=0,empurra=0):
    T=Tela(W,H); s=(BX+9.6+empurra,CH-7-bola); R=7
    def sol(u,v):
        r=math.hypot(u,v); a=(math.degrees(math.atan2(-v,u))+rola)%45
        if r>.86: return 'A' if v<.1 and u<.6 else 'o'
        if r<.36: return 'W' if v<-.05 and u<.1 else 'y'
        if r<.48: return 'A'
        return ('y' if v<.2 else 'Y') if a<20 else ('A' if v<.35 else 'o')
    x=BX-6.4; y=CH-7.6-alto-bob; pe=lambda f,dx,k:(lambda q:(q[0]+k*alto*.3,q[1]-alto*.7))(passo(t,f,x+dx,amp,al))
    pata(T,(x+3,y+1.6),(s[0]-R*.72,s[1]-R*.62),1,'XXx',(1.8,1.5,1)); pata(T,(x-1,y+2),pe(.75,-3,-1),1.4,'XXx'); T.bola(s,R,sol)
    if asa: 
        for d in (-10,14): p=anda((x-1,y-3),120+d+asa*16,5); T.traco([(x+1,y-3),p,anda(p,150+d,5)],[1.4,4,1.6],lambda f,k:'z' if k>0 else 'q')
    g=gira((x,y),14+asa*4)
    T.traco([g(-5.6,-1.4),g(0,-1.2),g(5,-.8)],[4,6,5],lambda f,k:'X' if k<.3 else 'x')
    def casco(u,v,i,j):
        if v>-.02: return 'Y' if v<.16 else None
        if abs(u-.5)<.09: return 'o' if v<-.8 else 'Y'
        return 'z' if v<-.7 and -.4<u<.1 else 'q' if v<-.45 and u<.3 else 'U' if v<-.2 and u<.5 else 'u' if u>-.8 else 'X'
    for j in range(-9,4):
        for i in range(-12,12):
            dx,dy=x+i+.5-x,y+j+.5-y; a=math.radians(14+asa*6); u,v=dx*math.cos(a)-dy*math.sin(a),dx*math.sin(a)+dy*math.cos(a); u,v=u/7.6,(v+.4)/6.6
            if u*u+min(0,v)**2<=1 and v<.18:
                c=casco(u,v,i,j)
                if c: T.p(x+i,y+j,c)
    for k in (-.45,-.05): p=g(k*7.6,1.6); T.p(p[0],p[1],'A'); T.p(p[0],p[1]-1,'y')
    h=g(8,-.6); T.bola(h,2.9,lambda u,v:'q' if v<-.5 and u<.3 else 'U' if v<.1 else 'u' if v<.7 else 'X'); T.traco([(h[0]+.6,h[1]-1.8),(h[0]+1.2,h[1]-4.4),(h[0]-.4-ant*.6,h[1]-6.4)],[1.8,1.4,1],lambda f,k:'A' if f<.35 else 'Y' if f<.75 else 'y')
    olho2(T,h[0]-.2,h[1]-1.4,pisca,'U','X')
    pata(T,(x+4.4,y+2),(s[0]-R*.9,s[1]+R*.2),1.2,'uUY',(2.2,1.8,1)); pata(T,(x+1,y+2.4),pe(.0,1.4,1),1,'UuY',(2.2,1.8,1)); pata(T,(x-3.6,y+2.4),pe(.5,-6,-1),1.4,'UuY',(2.2,1.8,1)); return T.img()
def escaravelho_anims():
    return anims(lambda i:escaravelho(i/8,rola=90*i/8,amp=6,al=2,bob=.7*sen(2*i/8),ant=.8*sen(2*i/8-.2),empurra=.4*sen(2*i/8)),lambda i:escaravelho(i/8,rola=45*i/8,amp=4.4,al=1.7,bob=.5*sen(2*i/8),ant=.6*sen(2*i/8-.2)),
     lambda i,p:escaravelho(0,bob=[0,0,0,-1,-1,-1,-1,-1,-1,0,0,0][i%12]*.8,ant=.9*sen(i/12-.2),rola=([0]*12+[3,8,12,8,3,-2,-3,-1]+[0]*4)[i],pisca=p),
     lambda i:escaravelho(0,alto=max(0,SALTA[i])*.9,bob=min(0,SALTA[i])*.8,asa=[0,0,.6,1,1,.5,0,0][i],bola=[0,0,0,1.4,2.6,1.6,0,0][i],rola=[0,0,6,16,26,36,44,45][i],ant=[0,-.6,1,1.6,.6,-.8,-1,0][i]))
# ── Os que voam ──
VX,VY=S.BX,S.BY
sobe=lambda t,d=0:X.ciclo(X.SOBE,(t*8-d)%8)            # sobe e desce do corpo, d em poses de atraso
# Fantasminha de Nerethis: manto que vira fumaça e a lanterna do barqueiro, que balança depois dele
def fantasma(i,pisca=False):
    T=Tela(W,H); t=i/16; x=VX; y=VY-1+2.1*sen(t); v=lambda d:1.5*sen(t-d)
    for fa,q in ((.12,1),(.3,0)):   # manto em duas camadas
        p=[(x+.6+q*1.4,y-5),(x-.6+q*1.4,y+1),(x-2.8+q*1.6+.6*v(fa),y+6.4),(x-6.4+q*2+1.5*v(fa+.12),y+10-q*.4),(x-11+q*2.4+2*v(fa+.24),y+11-q+1.8*v(fa+.36))]
        T.traco(p,[11,12.4,10,5.4,1],lambda f,k:(('g' if f<.55 else 'c' if f<.85 else 'b') if q else 'W' if k<.12 and f<.62 else 'l' if k<.55 and f<.72 else 'z' if f<.74 else 'q' if f<.88 else 'U'))
    for k,(dx,fa) in enumerate(((-1.2,.2),(3,.28))):   # barra rasgada
        a=(x+dx-1.6,y+7.4); T.traco([a,(a[0]-.6+.8*v(fa),a[1]+2.6),(a[0]-1.6+1.6*v(fa+.14),a[1]+5.2)],[3.6,2.6,.9],lambda f,u:'l' if f<.35 else 'z' if f<.7 else 'q')
    T.bola((x+1,y-5),5.8,lambda u,w:'W' if u+w*.4<.62 else 'l' if u+w*.4<.95 else 'g',5.7)
    olho2(T,x+3,y-6.4,pisca,'l','c',w='z'); T.p(x+4,y-2.4,'b'); T.p(x+5,y-2.4,'b')
    m=(x+7.4,y+1+.5*v(.08)); T.traco([(x+2.4,y+.4),(x+5.4,y+1.6+.4*v(.06)),m],[3.6,3.2,2.2],lambda f,k:'W' if k<.3 else 'l')
    c=(m[0]+3.4,m[1]-2.6); T.traco([(m[0]-1.4,m[1]+.8),c],[1.1,1.1],lambda f,k:'T')
    pendura(T,c,16*v(.2),("..b..",".bAb.","mjJjm","mjWjm","mJjJm",".mmm.") if i%4<2 else ("..b..",".bAb.","mJjJm","mJWjm","mJJjm",".mmm."),2); return T.img()
# Pombo da Última Carta: a carta lacrada vai no bico e balança com atraso
def carta(T,x,y,hx,hy,t):
    pendura(T,(hx+9.4,hy+6),-10+9*(sobe(t/8,1.6)-sobe(t/8,.6)),("CCCCCCCC","CLCCCCLC","CCLCCLCC","CCCeRCCC","CCCRvCCC","LLLLLLLL"),3)
S.AVES['pombo']=dict(asa=dict(cor=('bbcgg','cglWn','g'),tam=1.02),forca=1.02,sobe=1.05,corpo='Wlgc',cauda=('cgln',2.8,3),pata='6',gordo=1.14,leva=carta,
  cabeca=["..lll.....",".lWlll....","lWlWkll...","llgkkllg..","hllllllAoo","Hhglllg...",".FHhlg....",".fFfg....."],pisca={(3,2):'l',(4,2):'l',(3,3):'b',(4,3):'b'},cab=(-3.4,-5.6))
# Urubu da Peste: cabeça pelada, gola de pena e o frasco verde no pescoço
def frasco(T,x,y,hx,hy,t):
    pendura(T,(hx+3,hy+8.6),14*(sobe(t/8,1.8)-sobe(t/8,.8)),(".m.",".l.","jJh","jhH",".H."),1)
S.AVES['urubu']=dict(asa=dict(cor=('KKBBM','KBMml','B'),tam=1.16),forca=.94,sobe=1.2,corpo='mMBK',cauda=('KBMm',2.6,3),pata='g',gordo=1.12,leva=frasco,
  cabeca=["....666....","...6S666...","...66Wk666.","...86kk66ll","....8666lll","..WWS888.gg","WWlWWS8..g.","lWWlWWl....",".glllgg...."],pisca={(5,2):'6',(6,2):'6',(5,3):'v',(6,3):'v'},cab=(-4.4,-6.8))
# Abelha da Lua: listra de noite e luar, pó de lua que cai
def abelha(i,pisca=False):
    T=Tela(W,H); t=i/16; x=VX; y=VY+1.4*sen(t)+.4*sen(2*t); a=lambda d:sen(t-d)
    def asas(dx,k,c):
        b=[96,128,158,122][(i+k)%4]
        for o,l in ((0,9.6),(34,6.6)): p=anda((x-1+dx,y-3.6),b+o,l*.55); T.traco([(x-1+dx,y-3.4),p,anda(p,b+o+8,l*.45)],[1.6,4.6,2.2],lambda f,u:c[0] if u>.25 else c[1] if u>-.5 else c[2])
    asas(2,0,'qUu')
    for d in (0,2.4): T.traco([(x-1+d,y+2.6),(x-1.8+d-.5*a(.1),y+5.4+.4*a(.15))],[1.2,1],lambda f,k:'n')
    r=[(x-2,y),(x-6,y+2+.4*a(.1)),(x-9.6,y+5+.9*a(.18)),(x-11.6,y+7.4+1.2*a(.24))]
    T.traco(r,[7.4,8.6,6.6,2],lambda f,k:(('y' if k<-.5 else 'C' if k<.2 else 'L') if int(f*6.4)%2 else ('b' if k<-.5 else 'n' if k<.3 else 'N'))); T.p(r[-1][0]-.8,r[-1][1]+1,'W')
    T.bola((x,y-.6),4.6,lambda u,v:'W' if v<-.4 and u<.4 else 'l' if v<.2 else 'g' if v<.65 else 'c',4.3)
    for u,v in ((-3,-3),(1,-4),(-4,0),(-1,1)): T.p(x+u,y+v,'z')
    hx,hy=round(x+2.4),round(y-4.6+.3*a(.08)); T.carimbo(["..bbb..",".bbnnn.","bbbWknn","nnbkknn","nnnnnny",".NnnyyC","..NNNy."],hx,hy); olho2(T,hx+3,hy+2,pisca,'b','N')
    for d,c in ((2,'c'),(4,'g')): p=(hx+d,hy+.4); m=anda(p,72-8*a(.2),2.8); e=anda(m,30-12*a(.28),2.2); T.traco([p,m,e],[1,1,1],lambda f,k:c); T.p(e[0]+.6,e[1],'y'); T.p(e[0]+.6,e[1]-1,'y') if d==4 else None
    asas(0,1,'Wzq')
    for f,dx in ((0,-6),(.36,-1),(.7,-10)):   # pó de lua
        u=(t+f)%1
        if u<.85: T.p(x+dx+1.2*sen(t+f),y+9+u*8,'y' if u<.45 else 'g')
    return T.img()
# Livro Mordente: capa que morde, página que bate como asa, fita que é língua
CAPA=["....DDDDDDDDDDDDDD","...DAAffffffffAAYA","..DAfFFFFFFFFFFfAY",".DfFFfffffffffFFfA","DAAfffffffffffAAAD","dDDDDDDDDDDDDDDDDD"]
MIOLO=["DDDDDDDDDDDDDDDDDD","dYAdddddddddddAYYA","dddddddddddddddddd"]
def livro(i,pisca=False):
    T=Tela(W,H); t=i/16; g=lambda v,d=0:X.ciclo(v,(t*8-d)%8); x=VX; y=VY+1.4-g(X.SOBE)*1.1; inc=6+4*sen(t-.1); ab=([12,10,8,6,6,8,12,18,26,34,38,34,8,4,6,10])[i]
    a=(g(X.BRACO)-4,g(X.MAO),g(X.ABRE)*.9,g(X.COMP)); X.asa(T,(x-3.4,y-3.4),*a,True,('mTtLL','tLCCW','m'),.8)
    o=gira((x-9,y+3.4),inc)((0),0); q=gira(o,inc); cima=gira(q(0,3),inc+ab)
    if ab>5: T.poli([q(1,3),cima(1,0),cima(16.4,0),q(16.4,3)],lambda i,j:'V' if i>x-6 else 'K')
    if ab>16: p=[q(5,3.6),q(12,4.4),q(18,4+.8*sen(2*t)),q(20.4,2.4+1.4*sen(2*t-.2))]; T.traco(p,[1.8,2.4,2.4,1.6],lambda f,k:'e' if k>-.2 else 'R')
    # miolo de baixo: página riscada e a contracapa
    giro(T,o,inc,0,18,-3,3,lambda u,v:MIOLO[-1-v][u] if v<0 and MIOLO[-1-v][u]!='.' else ('d' if u<1 else None if u>16 else 't' if u==16 else 'L' if v%2 else 'C') if v>=0 else None)
    giro(T,q(0,3),inc+ab,0,18,0,2,lambda u,v:'d' if u<1 else None if u>16 else 't' if u==16 else 'C' if v else 'L')
    if ab>7:
        for u in (6,9,12,15): p=cima(u,-.6); T.p(p[0],p[1],'W'); p=cima(u,-1.6); T.p(p[0],p[1],'W') if ab>16 else None
        for u in (7.6,10.6,13.6): p=q(u,3.6); T.p(p[0],p[1],'W'); p=q(u,4.6); T.p(p[0],p[1],'W') if ab>16 else None
    giro(T,cima(0,2),inc+ab,0,18,0,6,lambda u,v:CAPA[5-v][u] if CAPA[5-v][u]!='.' else None)
    e=gira(cima(0,2),inc+ab)(10,4.4); olho2(T,e[0],e[1],pisca,'F','d')
    A=Tela(W,H); X.asa(A,(x-6,y-3),*a,False,('mTtLL','tLCCW','T'),.86)
    for (i_,j) in list(A.d):
        for u in ((i_+1,j),(i_,j+1)):
            if u in T.d and u not in A.d and T.d[u] in 'FfD': T.d[u]='d'
    T.cola(A); return T.img()
# Cavalo-marinho do Recife: corpo em S com anel, barbatana que treme e cauda em caracol
def cavalomarinho(i,pisca=False):
    T=Tela(W,H); t=i/16; x=VX-2; y=VY-2+2*sen(t); v=lambda d:sen(t-d); k=lambda d:.9*v(d)
    # barbatana das costas: treme depressa, em onda
    b=(x-3,y+1+.2*k(.1)); P=[anda(b,150+j*22+7*sen(4*t-j*.22),(5.4,7.4,7.4,5.2)[j]) for j in range(4)]; T.poli([(b[0]+1.6,b[1]-3.4)]+P+[(b[0]+2.4,b[1]+3)],lambda a,c:'q')
    for j,p in enumerate(P): T.traco([(b[0]+1.4,b[1]),p],[1,1],lambda f,u:'U' if f<.6 else 'z')
    p=[(x+1,y-8.4),(x-1,y-4.6),(x-.6+.2*k(.05),y-.4),(x+.2+.3*k(.1),y+3.6),(x-1.6+.5*k(.16),y+7.4),(x-1.4+.8*k(.22),y+11),(x+1.8+k(.28),y+13),(x+5+k(.32),y+11.6),(x+4.6+k(.36),y+8.8),(x+2.4+k(.38),y+9)]
    T.traco(p,[5.6,6.2,8.6,8.2,5,3.8,3,2.4,1.9,1.3],lambda f,u:('L' if u<-.45 and f<.62 else 'Y' if u<-.1 and f<.62 else ('A' if int(f*21)%2 else 'o') if u<.62 else 'G' if int(f*21)%2 else 'r'))
    for q,c in ((.0,'y'),(.33,'y'),(.66,'y')): T.p(x-3.4+q*2,y-3+q*9,c)
    n=(x+1.4,y-.6); T.traco([n,anda(n,-150+16*sen(3*t),2.6),anda(n,-160+20*sen(3*t-.1),4.4)],[1.4,2.8,1.2],lambda f,u:'z' if u<0 else 'q')
    hx,hy=round(x-2.6),round(y-13.4+.3*v(.06)); T.carimbo(["..q.q.q.....","..QqQqQ.....",".oYYYYo.....","oYYYYYYo...o","oYYWkYYYYYYY","oAYkkYYYYYYA","roAYYYAoooor",".rooooo....."],hx,hy); olho2(T,hx+3,hy+4,pisca,'Y','r')
    for f,dx in ((.1,12),(.6,14)):   # bolha
        u=(t+f)%1; a,c=round(x+dx+1.2*sen(t*2+f)),round(y-7-u*8)
        if u<.8: T.p(a,c,'z'); (T.p(a+1,c,'q'),T.p(a,c+1,'q'),T.p(a+1,c+1,'U')) if u<.55 else None
    return T.img()
# Gárgula Filhote: pedra que voa; asa curta de couro duro, musgo no ombro
def musgo(T,quad,omb,arco,S,sentado):
    for q,v,c in ((-.1,-2.6,'h'),(.06,-3,'JhH'),(.22,-3.2,'JhhH'),(.38,-3.2,'hH'),(.56,-3.4,'JhH'),(.72,-3.6,'hi')):
        x,y=meio(quad,omb,q,v,arco)
        for k,l in enumerate(c): T.p(x,y+k,l); T.p(x+1,y+k,l) if k<2 else None
    for q,v in ((.7,.2),(.76,1),(.7,1.8),(.76,2.6)): p=meio(quad,omb,q,v,arco); T.p(p[0],p[1],'2')
GARGULA=dict(h=7.4,c=3.4,corpo=(6.8,7,8),pelo='l43b',barriga='3',perna='43b',perna2='2nn',pe='3',pe2='C',grossa=1.12,cab=(.4,-9.2),pesc=(3.4,6),pw=(7,6),passo=8,alto=3,lombo=musgo,
 rabo=dict(w=[2.6,2.2,1.8,1.4],el=2.8,ang=(196,206,190,160),ang2=(196,206,190,160),mexe=1,tufo='43'),rabocor='43b',
 cabeca=["..C....C...","..CL...CL..","J4CL444CL..","4Jh444444..","lhH444444..","4H4Wk4444..","433kk44443.","3334444423.","b3333333333",".b2WW3W33..","...bb33...."],pisca={(3,5):'4',(4,5):'4',(3,6):'2',(4,6):'2'},boca={(6,9):'R',(7,9):'R'},asa=dict(couro=('N','b','n','c','C'),tam=1,sobe=1))
# Axolote da Ruptura: nada no ar; guelras de pena e pinta acesa de ruptura
def axolote(i,pisca=False):
    T=Tela(W,H); t=i/16; x=VX+1; y=VY+1.3*sen(t-.05); n=9
    p=[(x+4-j*3.1,y+(.2+.36*j)*1.15*sen(t*2-j*.1)*(j>0)+(0 if j<3 else .3*(j-2))) for j in range(n)]
    # nadadeira da cauda, alta e fina
    for s,h in ((-1,4.4),(1,3.6)):
        q=[p[j] for j in range(3,n)]; T.poli([q[0]]+[(a,b+s*h*(.35,.8,1,.9,.4,.1)[j]) for j,(a,b) in enumerate(q)]+[q[-1]]+q[::-1],lambda a,b:'F' if (a+b)%4 else 'f')
    for d,f,c in ((3.4,.5,'8v'),(-6,.1,'8v')): a=(x+d,y+2); g=-70+26*sen(2*t-f); T.traco([a,anda(a,g-50,3),anda(a,g-34,5)],[2,1.8,1.6],lambda u,k:c[0])
    T.traco(p,[7.4,8,7.6,6.4,5,3.8,2.8,1.8,.9],lambda f,k:'S' if k>.55 else '6' if k>-.15 else ('S' if k<-.72 and f>.12 else '6') if k>-.8 and f<.1 else '8' if k<-.45 else '6')
    for j,d in ((1,-1.6),(2,-1),(3,-1.4),(4,-.6)): T.p(p[j][0],p[j][1]+d,'Q' if (i//2+j)%8 else 'W'); T.p(p[j][0]-1,p[j][1]+d,'F')
    for d,f in ((4.4,0),(-4.6,.6)): a=(x+d,y+3); g=-62+28*sen(2*t-f); T.traco([a,anda(a,g-44,3),anda(a,g-28,5.4)],[2.6,2.2,1.8],lambda u,k:'6' if k>-.3 else '8')
    hx,hy=round(x+1),round(y-6)
    def guelra(b,a,l,c):
        m=anda(b,a,l*.55); e=anda(m,a+16,l*.45); T.traco([b,m,e],[2.6,3,1.6],lambda f,k:c[1] if k>.25 or f>.8 else c[0]); T.p(e[0],e[1],'Q')
    o=9*sen(2*t-.3); guelra((hx+5.6,hy+2),96+o*.8,6,'v8')
    T.carimbo(["...SSSSS...","..SS66666..",".S66666666.","S6666Wk6666","66666kk6666","6666666666k","S8vvv66vvv.",".SSSSvvSSS.","..8SSSSS8.."],hx,hy); olho2(T,hx+5,hy+3,pisca,'6','v')
    T.p(hx+3,hy+5,'e'); T.p(hx+4,hy+5,'e')
    for a,l,b in ((104,7,(3.6,1.8)),(138,7,(2,2.8)),(172,6,(1,5))): guelra((hx+b[0],hy+b[1]),a+o,l,'Re')
    return T.img()
# Alienzinho da Ruptura: disco com luz que corre na borda, cúpula de vidro e quem pilota
def alien(i,pisca=False):
    T=Tela(W,H); t=i/16; x=VX; y=VY+3.4+1.6*sen(t); inc=5*sen(t-.12); g=gira((x,y),inc)
    # propulsor
    f=[3.4,4.4,3.8,4.8][i%4]; a=g(0,-3); T.traco([a,(a[0]-.4*sen(t-.1),a[1]+f)],[7,1.6],lambda u,k:'W' if u<.3 and abs(k)<.4 else 'Q' if abs(k)<.6 and u<.7 else 'q' if u<.85 else 'U')
    # cúpula: fundo escuro, piloto e o vidro por cima
    c=g(0,2.2); R=7.6
    T.bola(c,R,lambda u,v:None if v>.1 else 'X' if u*u+v*v>.55 else 'x',R)
    b=g(.4+.5*sen(t-.3),5.4+.4*sen(2*t-.2)); T.traco([(b[0]-.4,b[1]+4.6),b],[4.6,3],lambda u,k:'H')
    T.bola((b[0]+.2,b[1]-1),4.2,lambda u,v:'j' if v<-.5 and u<.3 else 'J' if v<.1 and u<.75 else 'h' if v<.7 else 'H',3.7)
    ex,ey=round(b[0]+.8),round(b[1]-2)
    T.carimbo([["Wkk","kkk","kk."],["JJJ","iii","hh."]][pisca],ex,ey); n=(b[0]-1.4,b[1]-4); T.traco([n,anda(n,112+10*sen(t-.35),2)],[1,1],lambda u,k:'h'); 
    for q in range(20):   # aro do vidro e o brilho
        u=math.radians(180-q*180/19); p=(c[0]+R*math.cos(u),c[1]-R*math.sin(u)); T.p(p[0],p[1],'W' if 5<=q<=8 else 'z' if q<14 else 'q')
    for d in ((-4.4,3),(-4.8,2),(-3.6,4.2)): T.p(c[0]+d[0],c[1]-d[1],'z')
    # disco
    def disco(u,v):
        r=(u/13.4)**2+((v)/(3.4 if v>=0 else 3.6))**2
        if r>1: return None
        if v>=2: return 'W' if u<2 else 'l'
        if v>=1: return 'l' if u<6 else 'g'
        if v==0: return 'g' if u<8 else 'c'
        if v==-1: return None
        return 'c' if v==-2 and u<6 else 'b' if v==-2 else 'n'
    def faixa(u,v):
        if v!=-1 or abs(u)>12.6: return None
        k=(u+12)//4; m=(u+12)%4
        return ('ypQ'[int(k)%3] if (int(k)-i//2)%3 else 'W') if m in(1,2) else 'n'
    giro(T,(x,y),inc,-14,14,-4,4,lambda u,v:disco(u,v) or faixa(u,v)); return T.img()
chao=lambda f,ax=BX:{'ax':ax,'foot':CH,'anims':f()}
FAZ={'fantasma':lambda:S.voo(fantasma),'pombo':lambda:S.voo(lambda i,p:S.ave('pombo',i/2,p)),'urubu':lambda:S.voo(lambda i,p:S.ave('urubu',i/2,p)),'abelha':lambda:S.voo(abelha,VX-2),'livro':lambda:S.voo(livro),
 'cavalomarinho':lambda:S.voo(cavalomarinho),'gargula':lambda:{'ax':B.BX,'foot':B.CH-14,'voa':1,'anims':{'voo':[B.voa(GARGULA,i) for i in range(16)],'voo_pisca':[B.voa(GARGULA,i,pisca=True) for i in range(16)]}},'axolote':lambda:S.voo(axolote,VX-3),'alien':lambda:S.voo(alien),
 'caranguejo':lambda:chao(caranguejo_anims),'broto':lambda:chao(broto_anims),'escorpiao':lambda:chao(escorpiao_anims),'aranha':lambda:chao(aranha_anims),'foca':lambda:chao(foca_anims),'sapo':lambda:chao(sapo_anims),'escaravelho':lambda:chao(escaravelho_anims),
 **{k:(lambda k=k:em_pe(k)) for k in QUATRO},
 'mimico':lambda:{'ax':BX,'foot':CH,'anims':{'corre':[mimico_anda(i) for i in range(8)],'trote':[mimico_trote(i) for i in range(8)],'parado':[mimico_parado(i,i==22) for i in range(24)],'senta':[mimico_disfarca(i,i in(17,)) for i in range(24)],'salto':[mimico_salta(i) for i in range(8)]}},
 'arara':lambda:S.voo(lambda i,p:arara(i/2,p),S.BX+1)}
