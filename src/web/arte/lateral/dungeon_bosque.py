# Raízes Profundas: o chão oco debaixo da árvore velha de Sylvaren. Terra, raízes grossas, cogumelos acesos e um fio de água.
from dungeon import *
from bosque import cogumelo,orelhas,samambaia,fl
NOTA='Arte da dungeon Raízes Profundas (Bosque): terra, raízes e cogumelos desenhados aqui; ídolos, pedras e ossos do próprio jogo.'
TERRA=pal('0d0a12 19121d 271b29 372634 493440 5e4549 785a52 937460');RAIZ=pal('120f1c 21172b 33233a 493044 62414d 7d5653 9a7059 b98e66 d8b47c')
PEDRA=pal('12181e 1f2930 303e44 475a5a 647a74 879c8c adc0a6');MUSGO=pal('0c2028 10302f 153f38 1b5440 2a6e48 47904f 74b45c b2dc78')
CHAO_=pal('1b1622 28202b 382c34 4a3b3d 5e4c46 766250 8f7a5e a8936e');SEIXO=pal('1c1a26 34303a 524a4c 746862 988a78 bcb092')
AZUL='14506a 1f86a0 45c4c8 a8f8e0';VERDE='1a5a34 3a9a48 84d860 e0ffa4';AR='1a5450';LZ=lambda k:k.split()[2]
AGUA_=dict(est=dict(p='050b16 07131f 0a2030 0e3442 144c54 1e6c6c 34948a 62c4b0 a8ecd2 e0fff2'.split(),e=['e0fff2','8fe4d0'],v=[14,24],b='c8fff0'),ceu_=pal('256658 1a4c46 123634 0c2426 08171b'),mistura='071c28',m_f=.42,fundo=1.3,raso=3.4,rasura=5,longe=2)
@guarda
def raizame(w,h,seed,p,cor,f,n,r0,arcos=.7,luzes=0):
    """raízes que ligam o teto ao chão, ao longe, com arcos entre elas e pontos de cogumelo. Repete na largura"""
    r=random.Random(seed);b=vazio(w*2,h);X=[(i+r.random()*.5)*w/n for i in range(n)]
    for i,x in enumerate(X):
        R=r.uniform(*r0);P=[(x+r.uniform(-70,70),-14,R*1.15),(x+r.uniform(-34,34),h*.30,R*.80),(x+r.uniform(-12,12),h*.62,R*.66),(x+r.uniform(-8,8),h*.86,R*.95),(x+r.uniform(-26,26),h+8,R*1.7)]
        for k in range(3):s=-1 if k%2 else 1;tubo(b,curva([(x,h*.84,R*.6),(x+s*R*1.3,h*.93,R*.42),(x+s*R*(2.2+k),h+4,2)]),p,seed+i*7+k)
        if r.random()<arcos:
            y=X[(i+1)%n]+(w if i==n-1 else 0);u=h*r.uniform(.12,.34);tubo(b,curva([(x,h*.46,R*.5),(x+(y-x)*.25,u+14,R*.42),(x+(y-x)*.6,u,R*.38),(y,h*.40,R*.46)]),p,seed+i*7+4)
        tubo(b,curva(P),p,seed+i*7+5)
    o=nevoa(dobra(b,w),cor,f)
    for k in range(luzes):
        x=r.randrange(w-3);y=h-r.randrange(4,26);c=pal('6ff0dc' if r.random()<.6 else 'b8f08a')[0];o[y:y+2,x:x+3,:3]=c;o[y:y+2,x:x+3,3]=255;o[y+2:y+5,x+1,:3]=(c*.55).astype(np.uint8);o[y+2:y+5,x+1,3]=255
    return o
@guarda
def teto_raiz(w,h,seed,p,b=16):
    """beira de cima do primeiro plano: torrão e raízes que caem. Repete na largura"""
    l=linha(w,150,seed,4,True);y=b*(.35+1.5*np.clip(l-.18,0,1))+5*(linha(w,14,seed+2,2,True)-.5);o=terra_parede(np.arange(h)[:,None]<y,seed+3,p[:6],None,13);r=random.Random(seed);b2=vazio(w*2,h)
    for k in range(w//44):x=r.randrange(w);R=r.uniform(2,5.5);c=r.randrange(12,h-6);tubo(b2,curva([(x-r.randrange(20,60),-6,R),(x,y[x]*.5,R*.9),(x+r.randrange(-16,16),y[x]+c*.4,R*.6),(x+r.randrange(-22,22),min(h-3,y[x]+c),.7)]),p,seed+k)
    cola(o,dobra(b2,w),0,0);return o
def raizinha(h,seed,p,larg=15):
    """raiz fina pendurada, com fiapos"""
    o=vazio(larg,h);r=random.Random(seed);x=larg/2;tubo(o,curva([(x,-3,1.9),(x+r.uniform(-2,2),h*.4,1.4),(x+r.uniform(-4,4),h*.75,1.0),(x+r.uniform(-4,4),h-2,.6)]),p,seed);ys,xs=np.where(o[...,3]>0)
    for _ in range(int(h/9)):
        i=r.randrange(len(xs));X,Y=float(xs[i]),ys[i];s=r.choice((-1,1))
        for j in range(r.randrange(3,8)):
            X+=s*.55
            if 0<=X<larg and Y+j<h:o[Y+j,int(X),:3]=p[3];o[Y+j,int(X),3]=255
    return o
def gigantes(c,L):
    """cogumelo alto de caule torto, do tamanho de árvore pequena. L=[(x, dy, altura, chapéu, paleta, inclina)]"""
    for x,dy,h,w,cr,inc in L:
        q=pal(cr);W=w+30;o=vazio(W,h+4);cx=W/2;topo=int(w*.40);tubo(o,curva([(cx-inc*.6,h+2,w*.13),(cx-inc*.4,h*.75,w*.085),(cx+inc*.1,topo+16,w*.075),(cx+inc*.3,topo,w*.09)]),pal('1a2430 2f4450 527078 86a8a0 c0dcc4 e8f8dc'),int(x),casca=.45);yy,xx=np.mgrid[0:h+4,0:W].astype(float);cx=cx+inc*.3
        d=((xx-cx)/(w/2))**2+((yy-topo)/(topo-1))**2;m=(d<1)&(yy<topo+3-((xx-cx)/(w/2))**2*4);lam=m&(yy>topo-3-((xx-cx)/(w/2))**2*5);t=.80-.26*(xx-cx)/(w/2)-.42*(yy/topo)+(fbm(W,h+4,9,6,int(x),2)-.5)*.30;o[m]=tinta(np.clip(t,0,.99),np.concatenate([(q[:1]*.55).astype(np.uint8),q]),.22)[m]
        o[lam,:3]=np.where(((xx.astype(int)%3)==0)[lam][:,None],q[1],q[3]);r=random.Random(int(x))
        for _ in range(int(w/7)):
            a=r.uniform(-.75,.75);e=r.uniform(.15,.72);X=int(cx+a*w/2);Y=int(topo-(topo-3)*(1-a*a)**.5*e);s=r.choice((1,2,2,3))
            if m[min(h,Y+1),min(W-1,X)]:o[Y:Y+max(1,s-1),X:X+s,:3]=pal('f4fff0')[0]
        c.acesa(contorna(o,'0a1820'),x,dy);c.luz(x+inc*.3,dy-h+topo+6,w*2.3,LZ(cr),1.25,.8,w*1.1);c.fontes.append((x,dy+4,w*1.5,LZ(cr),.7,.45))
def cogus(c,L):
    """cogumelos acesos no pé da parede. L=[(x,dy,tamanho,azul?)]"""
    for x,dy,s,a in L:k=AZUL if a else VERDE;c.acesa(cogumelo(s,k),x,dy);c.luz(x,dy-10*s,44+34*s,LZ(k),.85,.8,16+9*s);c.fontes.append((x,dy+6,40+26*s,LZ(k),.55,.5))
def prateleiras(c,L,a=True):
    """cogumelos de casca presos numa raiz ou na parede. L=[(x,y,largura)] em px do mapa"""
    k=AZUL if a else VERDE;orelhas(c.vivo,[(x+MARGEM,y+HOR,w) for x,y,w in L],'0e3a50 14506a 1f86a0 45c4c8 a8f8e0' if a else '0e3a2c 1a5a34 3a9a48 84d860 e0ffa4')
    for x,y,w in L:c.luz(x,y+3,26+w*2.2,LZ(k),.75,.8,9+w*.8)
def degraus_raiz(o,P,seed):
    """escada natural: uma raiz grossa desce em diagonal e segura lajes de pedra com musgo. P=[(x do meio, y do piso)] de baixo para cima"""
    H,W=o.shape[:2];x,y=zip(*P);raizona(o,[(x[-1]-40,y[-1]+12,13)]+[(a-6,b+17+2*math.sin(i*2.1),13+1.5*math.sin(i*1.3)) for i,(a,b) in reversed(list(enumerate(P)))]+[(x[0]+30,y[0]+20,17)],RAIZ,seed)
    for i,(a,b) in reversed(list(enumerate(P))):
        w=38+(i*7)%9;s=rocha(silhueta(w,13,lambda u:.80+.10*math.sin(u*9+i) if .03<u<.97 else .2,seed+i,.8,7),seed+i*5,PEDRA,15,.8,volume=.8,desce=.7,musgo=MUSGO[2:]);t=vazio(W,H);cola(t,s,a-w//2,b-2);projeta(o,t[...,3]>0,3,5,.5,3);cola(o,t,0,0)
def fundo_comum(c):
    c.camada('*ceu',ceu(1024,300,'03070b 050d12 08171b 0c2426 123634 1a4c46 256658 3a8268',5,.13,.5,1.3),.03,-292)
    c.camada('*raiz1',raizame(1024,292,11,RAIZ[:7],AR,.70,6,(9,17),.8,10),.12,-286);c.nevoa(.2,-120,118,'2f8a78',.20,3,3)
    c.camada('*raiz2',raizame(1408,288,23,RAIZ[:7],'113c3c',.50,5,(17,30),.6,16),.34,-280);c.nevoa(.42,-52,46,'58b8a0',.26,5,7)
TUNEL=((2048,14),(2050,-34),(2066,-66),(2100,-84),(2150,-88),(2210,-80),(2210,14))
def raizes(p,L,seed,sombra_=True,so=None):
    for i,P in enumerate(L):
        if so is None:raizona(p,MP(P),RAIZ,seed+i*3,sombra_)
        else:t=vazio(LARG,ALT);tubo(t,curva(MP(P)),RAIZ,seed+i*3);z=(t[...,3]>0)&so;projeta(p,z,3,4,.6,3);p[z]=t[z]
def pes(p,L,seed):
    """raízes que se abrem no pé de uma raiz grossa. L=[(x, lado, grossura)]"""
    for i,(x,s,R) in enumerate(L):raizona(p,MP([(x+s*R*.6,-R*1.7,R*.62),(x+s*R*1.7,-R*.72,R*.46),(x+s*R*2.9,-R*.1,R*.30),(x+s*R*4.1,6,1.4)]),RAIZ,seed+i,False)
def corrego(c,seed,topo,baixo,quedas_=()):
    """o fio de água atrás da arcada, com a margem de lá cheia de samambaia e cogumelo"""
    rio=c.rio=Rio(topo,baixo,seed,(2.4,1.8));c.campo_=7;c.mar=beira_longe(rio.W,rio.yt,seed+10,TERRA,MUSGO,SEIXO,alt=(4,9),campo=6,raizes=RAIZ,pontas=0);c.agua=AGUA_;c.leito=(PEDRA,MUSGO[3:]);fe=[samambaia(40+5*i,24+3*i,seed+i*4,MUSGO[1:]) for i in range(3)];r=random.Random(seed)
    for x in range(rio.xa+16,rio.xb-10,58):
        X=x+r.randrange(-20,20);y=rio.yt[X-rio.xa]-19
        if r.random()<.45:k=AZUL if r.random()<.7 else VERDE;s=r.uniform(.7,1.25);c.alem(cogumelo(s,k),X,-2);c.luz(X,y,50,LZ(k),.8,.7,14+8*s)
        else:a=fe[r.randrange(3)];c.alem(a,X,0,raiz(a,2,3,6,1))
    return rio
def frente_comum(c,s,ralo=0):
    """primeiro plano; ralo: teto mais fino e com menos raiz, para não tapar o marco do covil"""
    c.camada('*rodape',rodape(1700,s,pal('06080e 0b141a 11262a 17403c 226048'),dens=1.7),1.2,142,frente=True);P=pal('05060b 0a0a12 120f1a 1b1622 281f2c 372a36')
    if ralo:c.camada('teto',teto_raiz(1408,40,1801,P,10),1.15,topo=True,frente=True)
    else:c.camada('*alto',teto_raiz(1408,58,1701,P,15),1.15,topo=True,frente=True)
    g=c.grupo(1.15,1408,True,1);r=random.Random(1703);L=[raizinha(r.randrange(26,54) if not ralo else r.randrange(20,34),1710+i,pal('07080e 0e0d16 191420 261d2a 372a36')) for i in range(5)]
    for i in range(8 if ralo else 15):a=L[r.randrange(5)];g.pendura(a,int((i+r.random()*.8)*(176 if ralo else 94)),r.randrange(-6,8),penduro(a,2.8,4,0))
def raizes_no_chao(c,L,seed):
    """raízes meio enterradas no piso: só o dorso aparece. L=[[(x,y,raio)...]] em px do mapa"""
    H=CHAO+BARRA
    for i,P in enumerate(L):
        t=vazio(LARG,H);tubo(t,curva([(x+MARGEM,y+BARRA,r) for x,y,r in P]),RAIZ[:8],seed+i,casca=.6);m=t[...,3]>0;d=nd.distance_transform_edt(m);yy=np.arange(H)[:,None];ok=m&(c.terra[...,3]>0)&(fbm(LARG,H,26,14,seed+i+40,3)>.36);projeta(c.terra,ok,2,3,.62,3);c.terra[ok]=t[ok]
def dg_bosque1():
    c=Dg('dg_bosque1','04090d','0a0810',(.40,.43,.52));fundo_comum(c)
    c.terra,_=chao(LARG,CHAO+BARRA,1811,CHAO_,MUSGO,tipo='terra',centro=84+BARRA,meia=46,solta=20,poucas=.22,tufos=.75);corte(c.terra,170+BARRA,TERRA[:6],'0a0810',1816)
    rio=corrego(c,1821,[(190,-31),(300,-34),(460,-31),(640,-35),(900,-33),(1120,-36),(1320,-32),(1500,-34),(1720,-31),(1990,-33)],[(190,-8),(330,-6),(520,-9),(760,-5),(960,-7),(1130,-9),(1340,-6),(1520,-8),(1730,-5),(1990,-8)])
    pen=penhasco(150,84,1831,TERRA,MUSGO[2:],(76,30,24),15);c.fundos.append(('barranco',pen,860,-24-84));PQ=pal('0a3440 0f5058 1a7a78 3aa89c 78d8c0 c0f8e0 f4fff8');q=queda(17,38,1841,PQ,8,topo=4,fios=(2.2,22),espuma=.6);c.quedas=[(q,8,936,-20,11)];rio.queda(936,24,-24,.8);c.vapor=[[930,-24,20,4,'#c8f4e4',4,7,2]]
    for x,y,R in ((300,-20,7),(392,-15,8),(512,-24,6),(806,-14,8),(1010,-22,7),(1070,-14,8),(1380,-22,6),(1490,-14,8),(1756,-20,7),(1900,-14,8)):rio.pedra(x,y,R)
    nossa_margem(c,[rio],1851,SEIXO,rampa=40)
    # a parede de terra e os quatro vãos; o da chegada mostra a luz do dia
    a=terra_parede(pe_parede(np.ones((ALT,LARG),bool),1859),1861,TERRA,PEDRA,17,RAIZ)
    v=vaos([[(214,14),(206,-30),(224,-70),(276,-96),(352,-106),(430,-103),(496,-84),(538,-46),(548,14)],[(770,14),(760,-38),(782,-82),(840,-104),(930,-112),(1030,-106),(1094,-80),(1124,-34),(1116,14)],[(1338,14),(1328,-38),(1350,-78),(1408,-98),(1476,-92),(1526,-58),(1536,14)],[(1700,14),(1694,-44),(1722,-88),(1796,-110),(1876,-105),(1928,-76),(1946,-28),(1942,14)]],1863);tunel=forma(LARG,ALT,MP(TUNEL),1864,5,14)
    livre=espessura(a,v,1865,12);a[livre]=0;contraluz(a,livre,'2f8a7c',.42,1.6);p=c.plano=a
    dia_=forma(LARG,ALT,MP([(-170,-280),(66,-280),(88,-200),(124,-130),(158,-84),(178,-40),(166,8),(40,8),(-60,-40),(-170,-110)]),1867,6,16);esp=espessura(p,dia_,1869,13);yy,xx=np.mgrid[0:ALT,0:LARG].astype(float);d=np.hypot((xx-MARGEM+100)/230.,(yy-HOR+210)/220.);u=tinta(np.clip(1.02-d*.92+(fbm(LARG,ALT,40,40,1871,3)-.5)*.34,0,.99),pal('0a1f1e 10302a 1a4636 2c6242 4c844c 80ac5a b8d070 e8f0a0 fcffd4'),.6);p[esp]=u[esp];DIA=esp.copy()
    r=random.Random(7);M=[]
    for i in range(26):x=r.randrange(-120,2160);y=r.randrange(-262,-120);R=r.uniform(2.2,5);w=r.uniform(-70,70);M.append([(x,y-20,R),(x+w*.3,y+30,R*.9),(x+w*.8,y+70,R*.7),(x+w,y+r.randrange(90,140),1.2)])
    esp2=espessura(p,tunel,1866,15);p[esp2]=breu(esp2,'04080a','1c5a50')[esp2]
    raizes(p,M,1875,so=(p[...,3]>0)&~esp&~tunel);degraus_raiz(p,MP([(150,-6),(124,-23),(97,-40),(70,-57),(43,-75),(16,-92),(-12,-110),(-40,-128),(-68,-146),(-96,-165),(-124,-184)]),1873)
    pes(p,((646,-1,15),(646,1,17),(1660,-1,12),(1660,1,12),(1168,1,9),(214,1,9),(1590,-1,8),(1984,-1,8),(640,-1,9),(656,1,9)),1951)
    raizes(p,([(60,-270,16),(104,-214,15),(146,-150,13),(178,-92,12),(200,-40,13),(216,10,20)],[(560,-270,30),(596,-190,26),(622,-110,23),(636,-50,27),(646,14,40)],[(700,-270,15),(676,-200,13),(700,-140,12),(764,-112,12),(860,-116,11),(960,-120,10),(1060,-114,11),(1126,-70,12),(1150,-10,14),(1168,12,20)],[(1330,-270,20),(1290,-200,18),(1230,-150,16),(1180,-96,13),(1146,-54,10)],[(1300,-270,14),(1330,-180,12),(1394,-116,10),(1470,-108,9),(1540,-76,10),(1572,-28,11),(1590,12,17)],[(1660,-270,24),(1640,-190,20),(1652,-110,18),(1668,-50,20),(1660,14,31)],[(1770,-270,12),(1820,-190,11),(1880,-128,11),(1946,-94,12),(1974,-38,13),(1984,12,21)],[(1900,-270,14),(1960,-190,13),(2024,-120,12),(2092,-98,11),(2160,-104,12),(2230,-150,14)],[(2010,-270,12),(2020,-180,11),(2030,-90,11),(2040,-30,13),(2046,12,20)]),1901)
    apara_pe(p,1955);pes(p,((640,-1,11),(660,1,12),(1652,-1,9),(1672,1,9),(1172,1,7),(1590,-1,6),(1984,1,7),(214,-1,7)),1957)
    for n,x,dy in (('ruina2',1254,8),('ruina3',1212,8),('ruina4',1296,9)):c.poe(peca(n),x,dy) # o ídolo que a terra engoliu
    c.poe(fl('detalhes',32,0,32,32),330,8);c.poe(peca('dead_Bones_shadow1_7'),880,9);c.poe(peca('dead_Bones_shadow1_2'),906,10);c.poe(fl('detalhes',96,0,32,32),1090,9);c.fecha();musgo_em(c.plano,1981,MUSGO[1:],.46,(2,7))
    gigantes(c,[(1838,9,84,60,AZUL,-8),(1786,10,52,38,VERDE,7),(1890,11,40,30,AZUL,5),(420,9,70,48,VERDE,8),(470,10,42,32,AZUL,-5)])
    cogus(c,[(236,9,1.1,1),(256,10,.8,1),(580,10,1.3,1),(716,10,1.5,1),(738,11,.9,1),(1184,10,1.1,0),(1330,10,1.2,1),(1548,10,1.5,1),(1566,11,1.0,1),(1716,10,1.2,0),(1946,11,1.0,1),(2030,13,1.1,1),(2042,16,.7,1),(1230,11,.8,0)])
    prateleiras(c,[(618,-86,17),(606,-72,12),(628,-62,14),(668,-40,15),(1652,-84,16),(1640,-70,12),(1666,-62,13),(1186,-66,12),(1174,-52,14),(1958,-60,13),(1968,-46,11)]);prateleiras(c,[(1246,-150,18),(1230,-164,13),(312,-128,16),(330,-140,12),(1500,-126,14)],False)
    c.luz(1236,-30,110,'a8f08a',.36,.9);c.luz(-70,-150,250,'e8f2a2',1.2,.9);c.luz(60,-40,190,'c8e08a',.7);c.luz(130,20,150,'b8d474',.6,.5)
    raizes_no_chao(c,[[(560,14,9),(520,24,7),(470,30,5),(410,33,3),(370,34,1)],[(680,16,9),(716,30,7),(770,40,5),(830,43,3),(880,42,1)],[(1190,14,7),(1230,28,5.5),(1290,35,4),(1350,36,1)],[(1636,16,8),(1590,28,6),(1530,34,4),(1470,34,1)],[(1000,170,7),(1080,156,6),(1170,150,5),(1260,154,4),(1330,166,1)],[(240,172,6),(320,158,6),(420,154,5),(500,162,1)],[(1700,174,6),(1780,158,6),(1880,152,5),(1960,158,1)]],2011)
    encosta(c,-1,1993,lambda m,s:terra_parede(m,s,TERRA,PEDRA,17,RAIZ));descida(c,1995,TERRA[1:],lambda m,s:terra_parede(m,s,TERRA,PEDRA,15,None),'04080a','1c6a5c',borda=PEDRA[1:],labio=RAIZ)
    c.acaba();c.camada('feixe',feixes(1997,[(-130,-250,30,.72,260),(-84,-260,44,.62,280),(-20,-262,24,.55,270)],'f0f8b0'),1,-HOR,0,.20,.5)
    g=c.grupo();cv=[cipo(h,s,MUSGO[1:8],.5) for h,s in ((30,3),(20,5),(40,8),(26,11))]+[raizinha(h,s,RAIZ[:7]) for h,s in ((34,21),(24,22),(46,23))];r=random.Random(31)
    for x,y in cai_do_vao(livre,[r.randrange(a,b) for a,b in ((226,530),(226,530),(226,530),(226,530),(780,1110),(780,1110),(780,1110),(780,1110),(780,1110),(1345,1520),(1345,1520),(1345,1520),(1710,1935),(1710,1935),(1710,1935))]):a=cv[r.randrange(7)];g.pendura(a,x,y,penduro(a,2.8,4,0))
    sa=[samambaia(44+6*i,26+3*i,s,MUSGO[1:]) for i,s in enumerate((3,5,9))];tu=[junco(9+i*2,70+i,MUSGO[2:],None,6,14) for i in range(4)]
    for x,i in ((196,0),(560,1),(690,2),(1140,0),(1318,1),(1610,2),(1692,0),(1960,1)):g.poe(sa[i],x,10,raiz(sa[i],2.4,4,6,1))
    for k in range(60):x=r.randrange(-20,2040);y=r.choice((r.randrange(12,34),r.randrange(134,168)));a=tu[r.randrange(4)];g.poe(a,x,y,raiz(a,2,3,4,1))
    c.op('l',c.brilho+[[2150,70,80,'#1c6a5a']]);frente_comum(c,1991);jamba(c,1999,lambda m,s:terra_parede(m,s,TERRA,PEDRA,15,RAIZ),tinge='3a9a80')
    c.solta('vagalume',26,[['45c4c8','e0fff2'],['84d860','f4ffd0'],['5fe0c4','d8fff4']],-86,140);c.solta('poeira',12,['a8ecd2','c8e08a'],-104,60)
    c.sons=[['queda',936,170,.4],['rio',380,260,.3],['rio',1000,260,.35],['rio',1440,220,.3],['rio',1830,240,.3],['vento',60,420,.25]]
    return c
SEIVA=pal('0b2a20 11482c 1f7a3a 4cbc4a 98ea62 d8ff96 fcffe0')
def batida(u):
    """tum-tum: 0 em repouso, 1 no golpe"""
    return min(1,math.exp(-((u-.16)/.09)**2)+.72*math.exp(-((u-.44)/.10)**2))
def coracao(n=8,W=164,H=134,esc=.90,luz=None):
    """o coração da raiz em n quadros: seiva acesa presa numa gaiola de raízes, com dois lobos e as artérias no alto. Incha e clareia a cada batida"""
    o=vazio(W*n,H);yy,xx=np.mgrid[0:H,0:W].astype(float);n1=fbm(W,H,20,20,31,3)-.5;n2=fbm(W,H,9,9,33,3)-.5;veia=np.abs(fbm(W,H,30,30,37,3,g=.6)-.5);CX=W/2-2;CY=H*.49
    B=[(-33,-25,33,33),(33,-29,31,31),(-2,8,47,38),(7,34,32,30),(11,54,14,19)]
    F_=[[(-10,-40,7),(-34,-56,6.4),(-60,-40,6.4),(-66,-8,6.6),(-47,24,6),(-22,46,5),(10,72,2.6)],[(-6,-36,6),(-30,-34,5.6),(-42,-14,5),(-34,14,4.6),(-14,38,4),(6,66,2)],[(4,-36,5),(-4,-14,4.6),(-16,6,4.2),(-12,30,3.4),(-4,44,1)],[(10,-38,6),(20,-16,5.4),(12,8,5),(22,30,4.6),(13,66,2.4)],[(12,-42,6),(34,-40,5.4),(46,-18,5),(40,8,4.6),(46,24,3),(44,34,1)],[(14,-46,7),(38,-60,6.4),(62,-42,6.4),(66,-12,6.2),(50,24,5.6),(14,72,2.6)]]
    C_=[[(-66,-18,5),(-36,2,5.6),(0,14,6),(30,40,5),(26,54,2)],[(64,-24,4.6),(36,-6,5),(8,2,4.4),(-20,28,3.8),(-34,34,1.4)],[(-58,-40,3),(-40,-44,3.4),(-22,-26,3),(-24,-8,1)],[(60,2,2.6),(44,-2,2.8),(30,14,2.4),(32,26,1)]]
    for q in range(n):
        g=batida(q/n);s=esc*(1+.055*g);X=(xx-CX)/s;Y=(yy-CY)/s;F=sum(np.exp(-1.25*(((X-a)/r)**2+((Y-b_)/k)**2)) for a,b_,r,k in B)+n1*.08;m=F>.47;d=nd.distance_transform_edt(m);f=vazio(W,H);L=lambda P,k=1.:curva([(CX+x*s,CY+y*s,w*esc*k) for x,y,w in P])
        for P in ([(-6,-30,10),(-14,-56,10),(-18,-90,11)],[(12,-30,9),(24,-58,9),(34,-90,10)],[(2,-34,7),(4,-60,7),(6,-90,8)]):tubo(f,L(P),RAIZ[:8],51+int(P[1][0]),casca=.5)
        t=.16+.50*np.clip(d/(34*s),0,1)+n2*.42+.24*g-.20*(veia<.030)+.12*((veia>=.030)&(veia<.055));f[m]=tinta(np.clip(t,.02,.99),SEIVA,.25)[m];lum=np.clip(.20+.32*g,0,1)
        for i,P in enumerate(F_+C_):
            z=vazio(W,H);tubo(z,L(P),RAIZ[:8],61+i,casca=.55);zz=z[...,3]>0;projeta(f,zz&nd.binary_dilation(m,iterations=2),1,3,.62,3);b_=zz&(nd.distance_transform_edt(zz)<1.9)&nd.binary_dilation(m,iterations=1);z[b_,:3]=np.clip(z[b_,:3]*(1-lum)+SEIVA[3]*lum,0,255).astype(np.uint8);f[zz]=z[zz]
        f=contorna(f,'0c0a14')[1:-1,1:-1]
        if luz:k=np.clip(1-(yy-8)/34.,0,1);k=(np.floor((k+(bay(H,W)-.5)*.22)*6)/6).clip(0,1)[...,None];f[...,:3]=(f[...,:3]*(1-k)+luz(f)[...,:3]*k).astype(np.uint8)
        cola(o,f,q*W,0)
    return o
def no_de_seiva(n=8,W=26,H=22):
    """nó de raiz que acende quando a batida chega nele"""
    o=vazio(W*n,H);yy,xx=np.mgrid[0:H,0:W].astype(float);nz=fbm(W,H,6,5,61,2)-.5
    for q in range(n):
        g=batida(q/n);d=np.hypot((xx-W/2+.5)/(W*.36),(yy-H/2+.5)/(H*.34))+nz*.5;m=d<1.0;t=(1-d)*1.1+g*.55+nz*.4;f=vazio(W,H);f[m]=tinta(np.clip(t,0,.99),np.concatenate([RAIZ[2:4],SEIVA[1:]]),.25)[m];cola(o,contorna(f,'0c0a14')[1:-1,1:-1],q*W,0)
    return o
def dg_bosque2():
    c=Dg('dg_bosque2','03080b','080710',(.30,.34,.43));fundo_comum(c)
    c.terra,_=chao(LARG,CHAO+BARRA,2811,CHAO_,MUSGO,tipo='terra',centro=88+BARRA,meia=54,solta=24,poucas=.30,tufos=.7);corte(c.terra,170+BARRA,TERRA[:6],'080710',2816)
    rio=corrego(c,2821,[(270,-31),(480,-34),(720,-38),(980,-44),(1200,-48),(1420,-47),(1580,-42),(1700,-36)],[(270,-8),(480,-6),(720,-8),(980,-5),(1200,-3),(1420,-4),(1580,-7),(1700,-9)])
    for x,y,R in ((420,-18,7),(600,-22,8),(700,-14,7),(900,-26,8),(1010,-14,9),(1120,-30,7),(1230,-16,8),(1500,-14,9),(1560,-28,7)):rio.pedra(x,y,R)
    nossa_margem(c,[rio],2851,SEIXO,rampa=40)
    a=terra_parede(pe_parede(np.ones((ALT,LARG),bool),2859),2861,TERRA,PEDRA,17,RAIZ)
    v=vaos([[(286,14),(274,-34),(300,-92),(360,-132),(480,-158),(660,-150),(840,-172),(1040,-186),(1260,-196),(1420,-184),(1540,-150),(1616,-100),(1640,-44),(1630,14)]],2863,8,20)
    livre=espessura(a,v,2865,15);a[livre]=0;contraluz(a,livre,'3a9a70',.40,1.6);p=c.plano=a
    dia_=forma(LARG,ALT,MP([(-170,-280),(20,-280),(60,-190),(100,-120),(130,-76),(146,-36),(134,8),(20,8),(-70,-44),(-170,-110)]),2867,6,16);esp=espessura(p,dia_,2869,13);yy,xx=np.mgrid[0:ALT,0:LARG].astype(float);d=np.hypot((xx-MARGEM+110)/210.,(yy-HOR+200)/200.);u=tinta(np.clip(.86-d*.80+(fbm(LARG,ALT,40,40,2871,3)-.5)*.3,0,.99),pal('050f12 0a1c20 10302e 1a4a40 2c6a54 4c9468 86c484'),.6);p[esp]=u[esp]
    alcova=forma(LARG,ALT,MP([(1662,13),(1656,-30),(1672,-62),(1706,-74),(1742,-64),(1760,-32),(1756,13)]),2873,4,12);esp2=espessura(p,alcova,2875,10,.22,.55);p[esp2]=tinta(.30+.45*(fbm(LARG,ALT,16,12,2877,3)-.3)+.2*((yy-HOR+60)/70.),TERRA[:5],.3)[esp2]
    r=random.Random(17);M=[]
    for i in range(20):x=r.choice((r.randrange(-120,260),r.randrange(1640,2160),r.randrange(1640,2160)));y=r.randrange(-262,-110);R=r.uniform(2.2,5);w=r.uniform(-70,70);M.append([(x,y-20,R),(x+w*.3,y+30,R*.9),(x+w*.8,y+70,R*.7),(x+w,y+r.randrange(90,140),1.2)])
    raizes(p,M,2879,so=(p[...,3]>0)&~esp&~esp2);degraus_raiz(p,MP([(118,-6),(92,-23),(65,-40),(38,-57),(11,-75),(-16,-92),(-44,-110),(-72,-128),(-100,-146),(-128,-165)]),2881)
    pes(p,((476,-1,13),(476,1,12),(1610,-1,12),(268,1,9),(1960,-1,12),(1960,1,10)),2951)
    # artérias: raízes que saem do coração e tomam a sala
    ART=[[(1350,-78,12),(1320,-104,15),(1256,-134,16),(1120,-140,15),(980,-126,14),(820,-118,13),(660,-104,13),(560,-76,14),(500,-34,16),(478,14,25)],[(1346,-70,9),(1318,-92,11),(1262,-108,12),(1190,-96,11),(1130,-62,10),(1102,-20,11),(1094,14,16)],[(1354,-78,12),(1384,-106,15),(1444,-138,16),(1520,-150,15),(1580,-110,14),(1606,-54,15),(1612,14,24)],[(1356,-70,9),(1386,-90,11),(1442,-102,11),(1498,-80,10),(1522,-36,10),(1530,14,15)],[(1980,-280,24),(1950,-190,19),(1944,-110,17),(1952,-50,19),(1960,14,30)],[(150,-270,18),(214,-190,15),(256,-110,13),(268,-46,13),(270,12,21)]]
    raizes(p,[[(1338,-96,9),(1335,-122,9.6),(1322,-170,14),(1290,-230,20),(1270,-290,24)],[(1373,-96,8.6),(1378,-122,9),(1394,-170,14),(1440,-230,21),(1470,-290,26)],[(1355,-96,7),(1356,-122,7.2),(1360,-190,13),(1364,-290,20)]]+ART,2901);raizes(p,[[(1340,-34,8),(1304,-12,8),(1264,3,6),(1224,10,3.4),(1196,12,1)],[(1366,-32,8),(1402,-10,8),(1440,5,5.6),(1478,11,3),(1502,13,1)],[(1350,-28,8),(1342,-6,7),(1328,8,4.6),(1308,14,2),(1296,15,.8)]],2941);apara_pe(p,2943);pes(p,((470,-1,9),(486,1,9),(1096,1,7),(1604,-1,9),(1530,-1,6),(1952,-1,10),(1968,1,10),(268,-1,7)),2945)
    def tampo(w,h): # laje de pedra com musgo nas beiras
        a=lajes(w,h,34,PEDRA,2983,ach=.5);a=PEDRA[np.clip(a,1,6)];o=vazio(w,h);o[...,:3]=a;o[...,3]=255;yy,xx=np.mgrid[0:h,0:w];g=(fbm(w,h,15,8,2985,3)+.34*(np.abs(xx-w/2)/w*2)**3+.20*np.clip(1-yy/8.,0,1)>.70);o[g]=tinta(.15+.60*ruido(w,h,2.6,2.6,2987),MUSGO[1:6],.2)[g];return o
    estrado(c,1700,92,2989,tampo,lambda w,h:rocha(np.ones((h,w),bool),2991,PEDRA[:-1],13,.7,contorno=False,volume=0),'0c1216',torto=3.4)
    c.poe(fl('detalhes',32,0,32,32),330,8);c.poe(peca('dead_Bones_shadow1_6'),900,11);c.poe(peca('dead_Bones_shadow1_3'),1010,12);c.poe(peca('dead_Bones_shadow1_9'),770,10);c.poe(peca('dead_Bones_shadow1_10'),800,10);c.fecha();musgo_em(c.plano,2981,MUSGO[1:],.46,(2,7))
    gigantes(c,[(392,10,66,46,AZUL,7),(436,11,40,30,AZUL,-5),(1870,11,58,40,AZUL,-6),(1836,12,36,26,VERDE,4)])
    cogus(c,[(300,10,1.2,1),(322,11,.8,1),(540,10,1.4,1),(562,11,.9,0),(1150,11,1.1,0),(1066,11,.8,0),(1566,11,1.2,0),(1590,12,.8,0),(1672,11,1.0,1),(1748,11,1.3,1),(2000,10,1.4,1),(2022,11,.9,1)]);prateleiras(c,[(470,-60,14),(494,-46,12),(1938,-84,16),(1954,-68,12),(1966,-52,14),(258,-70,13),(270,-56,11)]);prateleiras(c,[(1600,-74,13),(1614,-58,11)],False)
    c.luz(1352,-66,430,'98ea62',1.15,.62);c.luz(1352,-56,190,'d8ff96',.7,.8,132);c.brilho.append([1352,-56,64,'#d8ff96']);c.luz(1352,26,330,'98ea62',.85,.34);c.luz(-80,-150,230,'86c484',.9,.9);c.luz(60,-20,170,'86c484',.5);c.luz(1706,-20,90,'45c4c8',.8,.9)
    raizes_no_chao(c,[[(1216,10,8),(1150,24,7),(1060,32,6),(960,34,4),(880,33,1)],[(1480,12,8),(1530,26,6),(1590,32,4),(1640,32,1)],[(480,16,9),(540,30,7),(620,38,5),(700,38,1)],[(900,172,7),(1000,156,7),(1120,150,6),(1240,154,5),(1340,168,1)],[(1420,174,6),(1520,158,6),(1620,154,5),(1700,164,1)]],3011)
    P_=((-150,-120),(-104,-84),(-70,-36),(-44,2),(-30,24),(-40,66),(-26,108),(-46,150),(-38,186),(-62,230),(-150,230));fim=lambda m,s:terra_parede(m,s,TERRA,PEDRA,17,RAIZ);encosta(c,-1,2993,fim);encosta(c,1,2995,fim)
    c.acaba();g=c.grupo();tras=[raizinha(h,s,RAIZ[:7]) for h,s in ((34,21),(24,22),(46,23))]+[cipo(h,s,MUSGO[1:8],.5) for h,s in ((30,3),(40,8))];r=random.Random(41)
    c.quadros([(coracao(luz=lambda a:c.banha(a,1352-82,12-134)),8,1352,12,6)]);nos=no_de_seiva();c.quadros([(nos,8,x,y,6,-k) for x,y,k in ((1262,-128,1),(1176,-134,1.6),(1100,-130,2.2),(1010,-120,2.8),(900,-112,3.5),(780,-106,4.2),(668,-94,4.9),(566,-66,5.6),(504,-24,6.3),(1240,-112,1.1),(1160,-74,1.8),(1112,-30,2.4),(1448,-144,1),(1530,-138,1.6),(1590,-88,2.2),(1608,-36,2.8),(1450,-98,1.1),(1508,-60,1.7),(1524,-18,2.3))])
    for x,y,k in ((1010,-120,60),(780,-106,50),(566,-66,56),(1112,-30,46),(1590,-88,54),(1508,-60,44)):c.brilho.append([x,y,k,'#4cbc4a'])
    for x,y in cai_do_vao(livre,[r.randrange(300,1620) for _ in range(22)]):a=tras[r.randrange(5)];g.pendura(a,x,y,penduro(a,2.8,4,0))
    sa=[samambaia(44+6*i,26+3*i,s,MUSGO[1:]) for i,s in enumerate((3,5,9))];tu=[junco(9+i*2,70+i,MUSGO[2:],None,6,14) for i in range(4)]
    for x,i in ((250,0),(520,1),(1628,2),(1790,0),(1930,1),(2040,2)):g.poe(sa[i],x,10,raiz(sa[i],2.4,4,6,1))
    for k in range(46):x=r.randrange(-20,2040);y=r.choice((r.randrange(12,34),r.randrange(140,168)));a=tu[r.randrange(4)];g.poe(a,x,y,raiz(a,2,3,4,1))
    c.op('l',c.brilho);frente_comum(c,1991,1);c.nevoa(1.0,-30,60,'6ad89a',.14,-6,19,frente=True)
    c.solta('vagalume',34,[['84d860','f4ffd0'],['98ea62','fcffe0'],['45c4c8','e0fff2']],-96,140);c.solta('poeira',14,['d8ff96','98ea62'],-104,60);c.op('e','olhos',15,'#d8ff96',690,-52,3.4)
    c.sons=[['rio',620,300,.3],['rio',1000,300,.3],['fonte',1352,360,.45],['vento',60,380,.2]]
    return c
CENAS=[dg_bosque1,dg_bosque2]
