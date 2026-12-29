"""Pets de quatro patas: um esqueleto só (o do filhote, com o mesmo atraso de cabeça, orelha e cauda) e uma ficha de medidas, cores e cabeça para cada bicho."""
import math
from pixel import *
from filhote import onda,pe_corrida
import fenix as X
W,H=56,52; CH=45; BX=27
def perna(T,q,pe,tras,longe,S):
    k=S['h']/10; l1,l2=((4.2,4.4) if tras else (3.9,4.1)); l1*=k; l2*=k
    tn=(pe[0]-(.6 if tras else .2),pe[1]-1.4); d=min(math.dist(q,tn),l1+l2-.05); d=max(d,abs(l1-l2)+.1)
    a=math.atan2(tn[1]-q[1],tn[0]-q[0]); c=math.acos(max(-1,min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))))
    j=(q[0]+l1*math.cos(a-c if tras else a+c),q[1]+l1*math.sin(a-c if tras else a+c))
    l,m,s=S['perna2'] if longe else S['perna']; g=S.get('grossa',1)
    T.traco([q,j,tn],[(4.6 if tras else 3.8)*g,3*g,2.1*g],lambda f,u:l if u*(1 if not tras else 1)>.35 and f<.55 else s if u<-.45 else (S.get('meia') if S.get('meia') and f>.62 and not longe else m))
    x,y=round(tn[0]-.8),round(pe[1])-1; p=S.get('pe',m); p2=S.get('pe2',s)
    if S.get('casco'):
        for i in range(2 if g<1.2 else 3): T.p(x+i,y,p2 if longe else p); T.p(x+i,y-1,p2 if longe else p) if g>=1.2 else None
    else:
        for i in range(3): T.p(x+i,y,(s if longe else p) if i<2 else p2)
        for i in range(2): T.p(x+i,y-1,s if longe else p)
def rabo(T,b,ang,S):
    t=S['rabo']; c=S['rabocor']; el=t.get('el',2.5); p=[b]
    for a in ang: p.append(anda(p[-1],a+t.get('gira',0),el))
    T.traco(p,t['w'],lambda f,k:(c[3] if len(c)>3 and f>t.get('ponta',.72) else c[0] if k>.3 else c[1] if k>-.4 else c[2]))
    if t.get('tufo'):
        e=p[-1]; a=ang[-1]+t.get('gira',0); T.traco([anda(e,a,-.8),anda(e,a,1.4),anda(e,a,3.4)],[1.6,3.4,1],lambda u,k:t['tufo'][0] if k>.1 else t['tufo'][1])
    if t.get('cobra'):
        e=p[-1]; x,y=round(e[0])-2,round(e[1])-2; T.carimbo(["JJJ.","JkhJ","hhhe"] if S.get('_f',0)%4 else ["JJJ.","JkhJ","hhh."],x,y)
def orelha(T,b,ang,longe,S):
    o=S.get('orelha')
    if not o: return
    l,w,c=o['l'],o['w'],(o['cor2'] if longe else o['cor'])
    p=anda(b,ang,l*.5); f=anda(p,ang+8,l*.5)
    T.traco([b,p,f],[w,w*.8,.9],lambda u,k:c[1] if k>.15 and u<.75 else c[2] if u>.8 else c[0])
def corpo(T,quad,omb,arco,S):
    w=S['corpo']; c=S['pelo']; meio=((quad[0]+omb[0])/2,(quad[1]+omb[1])/2+.1-arco)
    tom=lambda f,k:c[0] if k<-.8 and .15<f<.85 else c[1] if k<-.25 else c[2] if k<.42 else (S['barriga'] if S.get('barriga') and .15<f else c[3])
    T.traco([quad,meio,omb],[w[0],w[1],w[2]],tom); T.limpa()
    if S.get('la'):   # lã: cachos em volta da silhueta
        for i in range(5):
            q=i/4; x=quad[0]-2.6+(omb[0]-quad[0]+4.4)*q; y=quad[1]+(omb[1]-quad[1])*q-w[1]*.36-arco*(1-abs(2*q-1))+(1.6 if i in(0,4) else 0)
            T.bola((x,y),2.5,lambda u,v:c[0] if v<-.2 and u<.4 else c[1] if v<.45 else c[2])
        for i in range(4):
            q=i/3; x=quad[0]-1.6+(omb[0]-quad[0]+2.6)*q; y=quad[1]+(omb[1]-quad[1])*q+w[1]*.14-arco*.6
            T.bola((x,y),2.4,lambda u,v:c[0] if v<-.5 and u<.2 else c[1] if v<.1 else c[2] if v<.6 else c[3])
            T.p(x+1,y+1,c[3]); T.p(x+1,y,c[3])
    if S.get('crista'):   # cerdas do lombo
        for i in range(S['crista'][1]):
            q=.15+.85*i/(S['crista'][1]-1); x=quad[0]+(omb[0]-quad[0])*q; y=quad[1]+(omb[1]-quad[1])*q-w[1]*.5-arco*(1-abs(2*q-1))-(.5 if q>.6 else 0)
            T.p(x,y,S['crista'][0][0]); T.p(x-1,y-1,S['crista'][0][1])
    for (q,v,t) in S.get('mancha',()):
        x=quad[0]+(omb[0]-quad[0])*q; y=quad[1]+(omb[1]-quad[1])*q+v*w[1]*.5-arco*(1-abs(2*q-1)); 
        for i,cc in enumerate(t): T.p(x,y+i,cc)
    if S.get('casca'):
        cx,cy=(quad[0]+omb[0])/2,(quad[1]+omb[1])/2+1.6; k=S['casca']
        T.bola((cx,cy),8.4,lambda u,v:None if v>.12 else k[0] if v<-.72 and u<.35 else k[1] if u<.25 and v<-.2 else k[2] if u<.7 else k[3],8.6)
        for (x0,y0,x1,y1) in ((-3,-7,-4,1),(3,-7,4,1),(-8,-3,8,-3)): T.traco([(cx+x0,cy+y0),(cx+x1,cy+y1)],[1,1],lambda f,u:k[4])
        for (dx,dy) in ((-6,-5),(-1,-6),(5,-5),(-6,-1),(0,-1),(5,-1)): T.p(cx+dx,cy+dy,k[0]); T.p(cx+dx+1,cy+dy,k[0])
        for x in range(-8,9): T.p(cx+x,cy+1,k[4] if x<4 else k[2]); 
        for x in range(-7,8): T.p(cx+x,cy+2,k[3])
def manto(T,quad,omb,arco,S,sentado=False):
    """Pano no lombo, por cima da coxa: cai reto, com barra de ouro em toda a volta."""
    m=S['manto']; c=m['cor']; q0=m['qs'] if sentado else m['q']; w=S['corpo'][1]; f=lambda q,v:(quad[0]+(omb[0]-quad[0])*q,quad[1]+(omb[1]-quad[1])*q-w*.5-arco*(1-abs(2*min(1,max(0,q))-1))+v)
    a=round(f(q0,0)[0]); b=a+m['w']
    for x in range(a,b+1):
        y=round(f((x+.5-quad[0])/(omb[0]-quad[0]),0)[1]); n=round(m['l'])-(1 if x in(a,b) else 0)
        for k in range(n+1): T.p(x,y+k,c[4] if x in(a,b) else (c[3] if (x-a)%2 else c[5]) if k==n else c[0] if k==0 else c[2] if x==b-1 or k==n-1 else c[1])
def desenha(S,quad,omb,pes,cab,ang_or,ang_rabo,pisca=False,sentado=False,arco=0,asa=None,boca=False):
    # tronco, lombo e face: peças próprias de um bicho (carapaça, carga, tromba); quem não tem fica como sempre foi
    T=Tela(W,H)
    if asa is not None: asas(T,quad,omb,asa,S,True)
    (S.get('caudafn') or rabo)(T,(quad[0]-S['corpo'][0]*.36,quad[1]-1.4),ang_rabo,S)
    perna(T,(quad[0]+1.4,quad[1]+.8),pes[1],True,True,S); perna(T,(omb[0]+1.2,omb[1]+1),pes[3],False,True,S)
    if S.get('casca'):
        perna(T,(quad[0]+.2,quad[1]+1),pes[0],True,False,S); perna(T,(omb[0]+.2,omb[1]+1.4),pes[2],False,False,S)
    elif S.get('tronco'): S['tronco'](T,quad,omb,arco,S)
    else: corpo(T,quad,omb,arco,S)
    if not S.get('casca'): perna(T,(quad[0]+.2,quad[1]+1),pes[0],True,False,S); perna(T,(omb[0]+.2,omb[1]+1.4),pes[2],False,False,S)
    c=S['pelo']
    if sentado and not S.get('casca'): T.traco([(quad[0]-.4,quad[1]+.6),(quad[0]+1.8,quad[1]+2.4)],[S['corpo'][0]*.86,4],lambda f,k:c[1] if k<.2 else c[2])
    if S.get('manto'): manto(T,quad,omb,arco,S,sentado)
    if S.get('lombo'): S['lombo'](T,quad,omb,arco,S,sentado)
    hx,hy=round(cab[0]),round(cab[1]); px,py=S['pesc']; pw=S.get('pw',(6.2,5)); pc=S.get('pcor',c)
    if S.get('juba'):
        j=S['juba']; jx,jy=hx+j['c'][0],hy+j['c'][1]; v=arco
        for i in range(11):
            a=i/11*360; e=(jx+(j['r']-1.2)*math.cos(math.radians(a)),jy+(j['r']-.8)*math.sin(math.radians(a))); T.bola(e,2.2,j['cor'][2] if 20<a<200 else j['cor'][1])
        T.traco([omb,(jx,jy)],[7,j['r']*2-1],lambda f,k:j['cor'][1] if k<.2 else j['cor'][2])
        T.bola((jx,jy),j['r'],lambda u,w:j['cor'][0] if w<-.55 and u<.4 else j['cor'][1] if w<.35 else j['cor'][2])
    else:
        T.traco([omb,(hx+px,hy+py)],list(pw),lambda f,k:pc[1] if k<-.3 else pc[2] if k<.4 else pc[3])
    if S.get('casca'): corpo(T,quad,omb,arco,S)
    if S.get('crina'):   # crina ao longo do pescoço, com o mesmo atraso da orelha
        r=S['crina']; d=(ang_or-112)/20
        for q in (0,.25,.5,.75,1):
            x=omb[0]-2.4+(hx+1.6-omb[0]+1.6)*q; y=omb[1]-3+(hy+1.8-omb[1]+3)*q
            T.traco([(x+1,y-.6),(x-1.6-d,y+.8+d*.3),(x-3-d*1.6,y+2.6)],[2.6,2.2,.8],lambda f,k:r[0] if k<0 else r[1])
    if S.get('orelha'): orelha(T,(hx+S['orelha']['b'][0]+S['orelha'].get('dx',2),hy+S['orelha']['b'][1]-.4),ang_or-14+S['orelha'].get('a',0),True,S)
    T.carimbo(S['cabeca'],hx+S.get('hx',0),hy+S.get('hy',0))
    if boca and S.get('boca'):
        for (i,j),cc in S['boca'].items(): T.p(hx+i,hy+j,cc)
    if pisca:
        for (i,j),cc in S['pisca'].items(): T.p(hx+i,hy+j,cc)
    if S.get('orelha'): orelha(T,(hx+S['orelha']['b'][0],hy+S['orelha']['b'][1]),ang_or+S['orelha'].get('a',0),False,S)
    if S.get('face'): S['face'](T,hx,hy,ang_or,S)
    if S.get('coleira'):
        t=S.get('colq',.5); cx,cy=omb[0]*(1-t)+(hx+px)*t,omb[1]*(1-t)+(hy+py)*t; a=math.atan2(hy+py-omb[1],hx+px-omb[0])+math.pi/2; ux,uy=math.cos(a),math.sin(a); k=S['coleira']
        T.traco([(cx-ux*2.7,cy-uy*2.7),(cx+ux*2.7,cy+uy*2.7)],[1.7,1.7],lambda f,q:k[0] if f<.45 else k[1])
    if asa is not None: asas(T,quad,omb,asa,S,False)
    return T.img()
def asas(T,quad,omb,t,S,longe):
    g=lambda v:X.ciclo(v,t%8); a=S['asa']; s=(omb[0]-2.4+(3 if longe else 0),omb[1]-2.6)
    if a.get('fechada') and t is None: return
    f=a.get('forca',1); med=lambda v:sum(v)/8; mx=lambda v:med(v)+(g(v)-med(v))*f
    if a.get('couro'):
        import soltos as Z; k=a['couro']; Z.couro(T,s,mx(X.BRACO)+4,mx(X.MAO)-6,mx(X.ABRE),a['tam'],k if not longe else (k[0],k[3],k[1],k[0],k[4]),longe); return
    X.asa(T,s,mx(X.BRACO),mx(X.MAO),mx(X.ABRE),mx(X.COMP),longe,a['cor'],a.get('tam',.9))
# ── Movimentos ──
def corre(S,i,n=8):
    t=i/n; h=S['h']; c=S['c']; b=S.get('bob',1); ps=S.get('passo',9.5)
    est=onda(t,.22); bob=1.5*b*onda(t,.30); inc=1.3*b*onda(t,.05); g=S.get('dobra',1)
    quad=(BX-c-est*.45*g,CH-h-bob*.7+inc*.9); omb=(BX+c-.6+est*.45*g,CH-h-.2-bob-inc*.9)
    al=S.get('alto',3.4); P=lambda f,x,a:pe_corrida2(t,f,x,ps,a)
    pes=[P(0,quad[0]+.4,al),P(.10,quad[0]+1.6,al-.4),P(.52,omb[0]+.6,al+.2),P(.42,omb[0]+1.8,al-.2)]
    at=lambda d:1.5*b*onda(t-d,.30)+1.1*b*onda(t-d,.05)
    cab=(omb[0]+S['cab'][0]+est*.5*g,omb[1]+S['cab'][1]+at(0)-at(.09)*.8)
    v=lambda d:math.cos(2*math.pi*(t-d-.25)); r=S['rabo'].get('ang',(150,146,136,120)); m=S['rabo'].get('mexe',1)
    return desenha(S,quad,omb,pes,cab,S.get('orang',128)+20*v(.12),[r[k]+(16+6*k)*m*v(.05+.09*k) for k in range(len(r))],arco=(.9-.9*est)*g)
def pe_corrida2(t,f,x,p,a,ap=.42):
    q=pe_corrida(t,f,x,p,a,ap); return (q[0],q[1]-34+CH)
def trote(S,i,n=8):
    t=i/n; h=S['h']; c=S['c']; bob=.9*onda(2*t,.1)*S.get('bob',1); p=S.get('passo',9.5)*.65
    quad=(BX-c,CH-h+.2-bob*.8); omb=(BX+c-1,CH-h-.4-bob); a=S.get('alto',3.4)*.75
    P=lambda f,x,al:pe_corrida2(t,f,x,p,al,.52)
    pes=[P(0,quad[0]+.2,a),P(.5,quad[0]+1.6,a-.2),P(.5,omb[0]+.6,a+.3),P(0,omb[0]+2,a)]
    cab=(omb[0]+S['cab'][0]-.1,omb[1]+S['cab'][1]-.5*onda(2*t,.25)+bob*.4); w=lambda d:onda(2*t,.1+d)
    r=S['rabo'].get('ang2',S['rabo'].get('ang',(136,128,116,104))); m=S['rabo'].get('mexe',1)
    return desenha(S,quad,omb,pes,cab,S.get('orang',128)-8+9*w(.2),[r[k]+(6+4*k)*m*w(.1+.11*k) for k in range(len(r))])
def parado(S,i,n=12,pisca=False):
    t=i/n; h=S['h']; c=S['c']; b=[0,0,0,1,1,1,1,1,1,0,0,0][i%12]; ba=[0,0,0,0,1,1,1,1,1,1,0,0][i%12]; S=dict(S,_f=i)
    quad=(BX-c+.2,CH-h+.4+b*.5); omb=(BX+c-1.2,CH-h-.4+b)
    pes=[(quad[0]-1.4,CH),(quad[0]+2.2,CH),(omb[0]-.2,CH),(omb[0]+3,CH)]
    cab=(omb[0]+S['cab'][0]-.2,CH-h-.4+S['cab'][1]+b); w=lambda d:math.sin(2*math.pi*(S['rabo'].get('vezes',1)*t-d))
    r=S['rabo'].get('ang2',S['rabo'].get('ang',(128,112,100,88))); m=S['rabo'].get('mexe',1)
    return desenha(S,quad,omb,pes,cab,S.get('orang',128)-14-(6 if ba else 0),[r[k]+(4+5*k)*m*w(.12*k) for k in range(len(r))],pisca=pisca)
def senta(S,i,n=12,pisca=False):
    t=i/n; h=S['h']; b=[0,0,0,1,1,1,1,1,1,0,0,0][i%12]; w=lambda d:math.sin(2*math.pi*(S['rabo'].get('vezes',1)*t-d)); S=dict(S,_f=i)
    quad=(BX-3.4,CH-4.4*S['corpo'][0]/6.4); omb=(BX+2.2,CH-h+b)
    r=S['rabo'].get('ang3',(172,160,140,118)); m=S['rabo'].get('mexe',1)
    return desenha(S,quad,omb,[(quad[0]+3.4,CH),(quad[0]+4.6,CH),(omb[0]+.9,CH),(omb[0]+3,CH)],(omb[0]+S['cab'][0]-.4,CH-h+S['cab'][1]-.4+b),S.get('orang',128)-14-(5 if b else 0),[r[k]+(6+5*k)*m*w(.12*k) for k in range(len(r))],pisca=pisca,sentado=True)
def salto(S,i):
    """Age (passiva) e reage: encolhe, salta e cai mole; cabeça e cauda chegam depois."""
    p=[-1,-1.6,2.6,4.2,3.4,1,-1.2,-.3][i]; h=S['h']; c=S['c']; o=[10,24,30,8,-10,-16,6,0][i]
    quad=(BX-c,CH-h-p*.9); omb=(BX+c-1.2,CH-h-.4-p-(1 if 1<i<4 else 0)); f=max(0,p)*.85
    pes=[(quad[0]-.8-(1.2 if 1<i<5 else 0),CH-f),(quad[0]+2.2-(1 if 1<i<5 else 0),CH-f),(omb[0]+.6+(1 if 1<i<5 else 0),CH-f*1.15),(omb[0]+3.2+(1 if 1<i<5 else 0),CH-f*1.15)]
    r=S['rabo'].get('ang2',S['rabo'].get('ang',(128,112,100,88)))
    return desenha(S,quad,omb,pes,(omb[0]+S['cab'][0]+.2,omb[1]+S['cab'][1]+[1,1.4,.6,-.4,-.6,0,1,.3][i]),S.get('orang',128)-10+o,[r[k]+o*(.4+.25*k) for k in range(len(r))],boca=1<i<6)
def voa(S,i,n=16,pisca=False):
    """Grifo e Pégaso: o corpo sobe quando a asa empurra; patas recolhidas remam de leve, com atraso."""
    t=i/2; g=lambda v,d=0:X.ciclo(v,(t-d)%8); a=S['asa'].get('sobe',.8); y=g(X.SOBE)*a; y1=g(X.SOBE,1)*a; h=S['h']; c=S['c']
    quad=(BX-c+.4,CH-h-6-y1*.9+1.4); omb=(BX+c-1.2,CH-h-6.6-y); k=g(X.SOBE,1.4)*a
    pes=[(quad[0]-4.2-k*.5,quad[1]+h*.72+k*.4),(quad[0]-2-k*.4,quad[1]+h*.78+k*.3),(omb[0]+2+k*.4,omb[1]+h*.66-k*.3),(omb[0]+4.6+k*.3,omb[1]+h*.6-k*.3)]
    r=S['rabo'].get('ang',(150,146,136,120)); m=S['rabo'].get('mexe',1)
    return desenha(S,quad,omb,pes,(omb[0]+S['cab'][0]+.4,omb[1]+S['cab'][1]+(y-y1)*.7),S.get('orang',128)+4*k,[r[j]+(3+3*j)*m*g(X.SOBE,1.6+.7*j)*.9 for j in range(len(r))],pisca=pisca,asa=t)
