# Ruínas de Cnossos: três trechos da mesma pedra bege, cada um com o seu sol. 1: tarde no Pátio das Estátuas. 2: fim de tarde dourado no
# Templo Partido. 3: noite de lua no Labirinto de Astério. As peças em pé são as do mapa antigo (pecas.py); o resto é desenhado aqui.
from pecas import *
def ar(p,cor_,f):return (p*(1-f)+pal(cor_)[0]*f).round().astype(np.uint8)
def soltas(w,h,seed,p,n,lar=(90,230),alt=(26,70),luz=(-.45,-.8)):
    """nuvens inteiras e poucas: a bolinha que se solta do corpo sai, senão a fileira vira colar de contas"""
    r=random.Random(seed);o=vazio(w,h)
    for k in range(n):
        W=r.randrange(*lar);H=r.randrange(*alt);c=cumulo(W,int(H*1.25),seed*3+k,p,luz,n=int(W/5),chato=.55,teto=.72);l,q=nd.label(c[...,3]>0)
        if q>1:s=nd.sum(c[...,3]>0,l,range(1,q+1));c[l!=int(np.argmax(s))+1]=0
        c=recorta(c)[:h];cola(o,c,int((k+r.random()*.6)*w/n),int(r.random()*(h-c.shape[0])),True)
    return o
def bancos(w,h,seed,p,n,lar=(120,260),alt=(26,60),luz=(-.45,-.8)):
    r=random.Random(seed);o=vazio(w,h)
    for k in range(n):W=r.randrange(*lar);H=r.randrange(*alt);cola(o,cumulo(W,H,seed*5+k,p,luz,n=int(W/7)),int((k+r.random()*.5)*w/n),h-H+r.randrange(0,8),True)
    return o
class Sitio(Palco):
    """trecho das ruínas: guarda para que lado o sol joga a sombra e põe cada peça com a sombra comprida dela"""
    def __init__(s,*a,sx=.62,sy=.30,k=(.68,.64,.74),luz=None):super().__init__(*a);s.sx=sx;s.sy=sy;s.k=k;s.luz=luz or (lambda a:a);s.ga=s.grupo();s.gb=s.grupo();s.gc=s.grupo();s.ocup=[]
    def em(s,a,x,dy=8,comp=1.0,crua=0):
        """peça parada"""
        a=a if crua else s.luz(a);s.poe(a,x,dy,False);s.ocup.append((x,a.shape[1]/2+5,dy)) if dy>11 else None
        if comp:sombra_longa(s,a,x,dy,s.sx,s.sy,s.k,comp)
        s.contato(a,x,dy)
    def contato(s,a,x,dy,k=.70):
        l=(a[-5:,:,3]>0).any(0).nonzero()[0]
        if len(l):sombra(s.chao,x+MARGEM-a.shape[1]//2+(l.min()+l.max())/2+2,dy,max(5,(l.max()-l.min())*.56),max(2,min(6,(l.max()-l.min())*.09)),k)
    def vivo(s,a,x,dy,pf,g=None,comp=1.0):
        """peça que o vento mexe"""
        a=s.luz(a);(g or s.ga).poe(a,x,dy,pf)
        if comp:sombra_longa(s,a,x,dy,s.sx,s.sy,s.k,comp)
        s.contato(a,x,dy)
    def cipreste(s,k,x,dy=6,v=0,desvio=2.8,g=None):a=R(k);a=vira(a) if v else a;s.vivo(a,x,dy,raiz(a,desvio,4,11,.90,.0),g)
    def oliveira(s,k,x,dy=7,v=0,g=None):a=R(k);a=vira(a) if v else a;s.vivo(a,x,dy,raiz(a,2.8,4,8,.56,.0),g)
    def moita(s,x,dy,sd=1,g=None,r=9,p=None):a=arbusto(r,sd,p);s.vivo(a,x,dy,raiz(a,1.5,2,6,.92,.05),g or s.gb,.8)
def arbusto(r,seed,p=None):
    """moita baixa das ruínas: miolo escuro, folha cinza-verde e uns fios secos cor de ocre"""
    p=HERA if p is None else p;R_=random.Random(seed);w=int(r*3.4)+6;h=int(r*2.1)+6;o=vazio(w,h)
    for k in range(4+r//4):x=w/2+(R_.random()-.5)*r*1.7;q=r*(.55+.35*R_.random());folhagem(o,x,h-q*.62-1,q,q*.74,p,seed*7+k,dens=1.0,folha=2)
    for k in range(int(r*.9)):
        x=int(w/2+(R_.random()-.5)*r*2.6);a=R_.randrange(3,int(r*1.1)+4);s=R_.choice((-1,0,1))
        for j in range(a):
            X=x+s*(j//3);Y=h-1-j
            if 0<=X<w and 0<=Y<h:o[Y,X,:3]=OCRE[min(4,1+int(3.6*j/a))];o[Y,X,3]=255
    o[-1:,:][o[-1:,:,3]>0]=[*p[0],255];return recorta(o)
def passagem(c,lado):
    """o caminho segue para o trecho vizinho entre dois postes da escadaria antiga, com ânforas ao pé. As mesmas medidas nas duas pontas"""
    X=ponta(lado);p=hera(R('poste'),5,q=.40);E=lambda a:a if lado>0 else vira(a)
    c.em(E(muro(108,24,881,topo=lambda u:1-.5*u)),X(1996),9);c.em(E(p),X(2078),20);c.em(E(R('vasos')),X(2054),20);c.moita(X(2100),21,7,r=8)
    q=c.luz(E(encurta(p,18,40)));c.gc.poe(q,X(2066),166);sombra_longa(c,q,X(2066),166,c.sx,c.sy,c.k,.7);c.contato(q,X(2066),166);c.moita(X(2090),168,9,c.gc,8)
def fecho(c,lado,seed,tipo='rocha'):
    """fim da linha, sempre depois da última casa. rocha: o rochedo desce até a frente · arcada: um pedaço da arcada desabou no caminho ·
       jardim: a sebe tomou conta"""
    X=(lambda x:2047-x) if lado<0 else (lambda x:x);r=random.Random(seed);E=(lambda a:a) if lado>0 else vira
    if tipo=='rocha':L=[(R('rochas'),2136,34),(R('caida'),2098,62),(cresce(R('rochas'),1.25,seed),2172,96),(R('blocos'),2106,112),(R('rochas'),2142,146),(R('toco'),2100,158)]
    elif tipo=='arcada':
        L=[(muro(120,84,seed,topo=lambda u:.22+.78*u,p=CLARA,capa=CAPA,alt=(12,17),larg=(20,42)),2152,14),(cresce(R('caida'),1.15,3),2108,66),(R('toco2'),2182,74)]
        for k,(x,y,w,h,g) in enumerate(((2118,30,44,22,-8),(2168,40,52,26,6),(2096,48,30,16,14),(2150,62,58,28,-14),(2112,90,46,24,9),(2166,98,60,32,-5),(2094,108,30,18,-20),(2136,124,56,28,12),(2182,132,50,30,-9),(2104,146,42,24,-6),(2152,160,62,32,8),(2106,174,34,20,18))):L.append((bloco(w,h,seed+k,gira=g),x,y))
    else:
        L=[(R('oliveira2'),2154,24),(R('toco2'),2096,72)]
        for k,(x,y,w,h) in enumerate(((2120,34,78,44),(2172,56,96,58),(2112,88,70,42),(2166,104,104,64),(2102,136,72,44),(2160,152,110,66),(2106,172,76,42))):a=sebe(w,h,seed+k,SEBE,(None,'a03468 d05a90 f09cc0 ffe0ec','c8ccd4 e4e8ec ffffff ffffff')[k%3]);a=c.luz(a);x+=0;c.gc.poe(a,X(x),y,raiz(a,2.0,3,8,.95,.0));c.contato(a,X(x),y);sombra_longa(c,a,X(x),y,c.sx,c.sy,c.k,.6)
    for a,x,y in L:
        a=c.luz(E(a));(c.gc if y>20 else c.gb).poe(a,X(x),y);c.contato(a,X(x),y);sombra_longa(c,a,X(x),y,c.sx,c.sy,c.k,.6)
    c.gc.o[3].sort(key=lambda q:q[2]+c.pecas[q[0]][0].shape[0])
    if tipo!='jardim':
        for k in range(9):x=2088+r.randrange(0,90);c.moita(X(x),r.randrange(30,176),seed+k,c.gc,r.randrange(6,11))
SEBE=pal('0e1e16 16301e 224628 33603a 4c8046 6ea256 9cc474 cfe4a0')
CLARA=pal('6a5a50 8c7a6a ab9883 c2b098 d4c4aa e2d5bc efe5ce faf4e4')
P_CERO=pal('6a5a34 84703c 9c8646 b59e56 ccb86c e0d08a')
def final(c,yb,seed,mato,rod,man=('4a4058',.32),n=104,sol=('ffe8a0',.13),folhas=(('5d6a38','9aa257'),('7a8544','bcbf78')),po=('fff6dc','f0d898')):
    """capim, sombra de nuvem, poeira e a beira escura da frente"""
    miudos(c,seed,mato,yb,lambda x:not any(abs(x-a)<l for a,l,_ in c.ocup),n=n,alto=16,alt=(2,8),dens=.8);f=c.f;cp=f.pop(next(i for i,o in enumerate(f) if o[0]=='f' and o[1]=='capim'));f.insert(next(i for i,o in enumerate(f) if o[0]=='i' and o[1]=='plano'),cp);f.append(f.pop(next(i for i,o in enumerate(f) if o is c.gc.o)))
    if c.FG:c.op('h',c.FG)
    if c.LZ:c.op('l',c.LZ)
    if man:c.manchas(4,164,man[0],man[1],15,seed+3,64,.50,0)
    if sol:c.manchas(4,164,sol[0],sol[1],2.5,seed+7,64,.54)
    c.camada('rodape',rodape_ruina(1700,seed+5,rod),1.2,130,frente=True);capim_da_frente(c,seed+15,rod);c.solta('folha',14,[list(q) for q in folhas],-60,152);c.solta('poeira',44,list(po),-100,140)
def capim_da_frente(c,seed,p,rep=1700,q=(5,9)):
    """touceiras altas do primeiro plano, em grupos com respiro, que o vento dobra na frente de todos"""
    g=c.grupo(1.2,rep,True);r=random.Random(seed);T=[junco(r.randrange(30,50),seed+i,p[:-1],None,9,46) for i in range(5)];T=[(a,raiz(a,4.2,4,5,.95,0)) for a in T];x=0
    while x<rep-60:
        for k in range(r.randrange(*q)):a,pf=T[r.randrange(5)];g.poe(a,x+k*r.randrange(11,17),190,pf)
        x+=r.randrange(170,320)
def galhos_do_alto(c,L,p,seed,rep=1500,flor=None):
    """galho que entra pelo alto da tela e balança: emoldura a cena sem cobrir ninguém. L=[(x,largura,altura,lado)]"""
    g=c.grupo(1.15,rep,True,1)
    for i,(x,w,h,l) in enumerate(L):
        a=ramo(w,h,seed+i*3,p,lado=l)
        if flor:
            C=pal(flor);r=random.Random(seed+i);m=np.argwhere(a[...,3]>0)
            for _ in range(int(w*h/60)):
                y,x_=m[r.randrange(len(m))]
                for dx,dy,k in ((0,0,3),(1,0,2),(-1,0,2),(0,1,1),(0,-1,2),(1,1,1)):
                    if 0<=y+dy<h and 0<=x_+dx<w:a[y+dy,x_+dx]=[*C[k],255]
        a=contorna(a,'%02x%02x%02x'%tuple((p[0]*.6).astype(int)));g.pendura(a,x,-6,[4,a.shape[0],3.4,4,7])
@guarda
def rodape_ruina(w,seed,p,h=60):
    """primeiro plano escuro: moitas altas e baixas, pedra quebrada e capim, em grupos com respiro entre eles. Repete na largura"""
    r=random.Random(seed);o=vazio(w*2,h);G=[]
    for k in range(6):
        x=int((k+.15+r.random()*.6)*w/6);G.append(x)
        for i in range(r.randrange(2,5)):
            a=arbusto(r.randrange(9,22),seed+k*7+i,p[1:]);d=r.randrange(-60,60)
            for q in (0,w):base(o,a,x+d+q,h+1)
        W=r.randrange(40,96);H=r.randrange(10,24);a=rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*(.72+.25*math.sin(u*9+k)),seed+k,2.4,9),seed+k,p[:-1],13,.75,desce=.5);d=r.randrange(-90,90)
        for q in (0,w):base(o,a,x+d+q,h+2)
    o=dobra(o,w);c=capim(w,h-8,seed+1,p[1:],1.2,(6,h-26),.7,110);cola(o,c,0,8,atras=True);return o
P_CINZENTO=pal('5a5452 7e7672 968e88 aaa29a bcb4aa ccc4b8 dcd4c8 ece6da');P_BARRO=pal('4a2620 703a2e 8e5040 a8664e bc8066 cea084 dec0a4 eedcc4');MEANDRO_COR=(pal('b8a88c d0c0a2 e4d6b8 f2e8d0'),pal('1c3a4c 2c5266 3c6a7e 588898'),pal('7a4a2a 9c6838 bc8a4c d8ae6c'))
P_LAJE1=pal('75644f a08d78 b8a791 c7b9a2 d3c7b0 dfd4be eae1cd f6f0e0');AREIA1=pal('6a5842 84704f 9d875f b39b70 c4ad82 d2bd95 dfcda8 ecdfc0')
def cnossos1():
    c=Sitio('cnossos1','8ab2cc','3a2e2a');c.vaos=[336,1072,1712];AR='d8ccb6'
    c.camada('ceu',ceu(1024,300,'3a6ea8 4a80b6 5c94c4 76a8ce 96bcd2 bcd0cc e2dcbe fae6b6',5,.07,.12,2.1),.02,-292)
    NU=pal('9a8ca0 c0aab0 e2cdbc f8e8cc fffaea');c.camada('altas',soltas(1024,130,7,ar(NU,'a8c4d4',.30),5),.05,-240,3.0);c.camada('nuvens',bancos(1024,104,9,NU,5,(180,320),(50,98)),.08,-124,2.2)
    c.camada('serra',rochedos(1024,104,23,[(40,260,.66,.2),(210,200,.92,0),(380,240,.60,.6),(560,220,.84,.1),(740,260,.62,.8),(910,210,.96,.3)],p=pal('6c7494 7f86a4 959ab4 aaacc0 bebcc8 d0cace e0d6d0 ece2d2 f6eedc'),cor_='c6d2da',f=.34,df=.10),.10,-86)
    c.camada('rochedo1',rochedos(1024,124,31,[(90,190,.74,.2),(230,150,.95,0),(400,110,.42,.8),(560,200,.84,.1),(690,150,.60,.7),(860,170,.90,.3),(990,120,.48,1)],mato=HERA[1:5],cor_=AR,f=.52,df=.14),.22,-112);c.nevoa(.3,-52,44,'f0e4c8',.40,4,3)
    m=rochedos(1408,96,47,[(120,150,.62,.4),(260,110,.40,1),(640,190,.80,.2),(790,130,.50,.9),(1090,160,.66,.3),(1210,110,.42,1)],mato=HERA[1:6],cor_=AR,f=.26,df=.10)
    for x,k in ((400,fuste(.9,2)),(436,fuste(.8,3,quebrada=14)),(472,fuste(1,4)),(960,muro(70,58,49,topo=lambda u:.3+.7*min(1,u*2.2),verde=None)),(1330,fuste(.9,6,quebrada=10))):base(m,nevoa(k,AR,.30),x,94,True)
    c.camada('perto',m,.46,-82);g=c.grupo(.46,1408)
    for x,k in ((336,'cipreste'),(350,'cipreste_medio'),(540,'cipreste'),(884,'cipreste_medio'),(904,'cipreste'),(1010,'cipreste'),(1300,'cipreste_medio')):a=nevoa(R(k),AR,.30);g.poe(a,x,12,raiz(a,2.0,3,11,.9,0))
    c.nevoa(.6,-40,40,'f4e8cc',.24,-5,5)
    c.terra,T=pavimento(LARG,CHAO+BARRA,111,P_LAJE1,AREIA1,centro=92+BARRA,meia=52,solta=24,fixa=PASSA(1,92,46)+((0,MARGEM-6,92+BARRA,-30),),abre=((650,70),));rachado(c.terra,T,115,150);corte(c.terra,170+BARRA,PAREDAO[:7],'3a2e2a',116)
    yb,cr=nossa_margem(c,[],1111,elevacoes=[(-90,60,-16),(150,60,-12),(336,84,-19),(640,150,-8),(1072,84,-20),(1300,90,-11),(1712,86,-19),(1900,60,-10),(2120,60,-14)],limiar=-6,lasca=(PAREDAO[1:],9,HERA[2:]))
    A=cresce(R('atena'),1.38,3)
    c.em(R('rochas'),-66,10);c.cipreste('cipreste_medio',-10,6);c.em(R('arco'),84,9);c.cipreste('cipreste_alto',186,6);c.em(R('blocos'),240,13);c.moita(214,13,3)
    # marco: a escadaria com o altar no alto e as duas Atenas gigantes
    c.em(R('altar'),650,-34,0);c.em(fuste(.72,3),596,-32,0);c.em(fuste(.72,9,quebrada=12),706,-32,0);c.em(muro(66,38,131,topo=lambda u:.7+.3*u),562,8);c.em(muro(66,38,137,topo=lambda u:1-.35*u),738,8);c.em(hera(gasta(R('escadao'),7,(8,16)),9,q=.52,comp=(4,24)),650,16,0);c.em(cresce(R('blocos'),.62,3),690,2,0)
    c.em(A,474,16);c.em(vira(A),826,16);c.em(R('leao'),566,24);c.em(vira(R('leao')),734,24);c.cipreste('cipreste_medio',906,6);c.em(fuste(.8,5,quebrada=6),950,8);c.moita(610,20,5);c.moita(700,21,8);c.moita(420,13,11,r=11);c.moita(980,12,13)
    # marco: a cabeça colossal caída debaixo da oliveira
    c.oliveira('oliveira',1200,8);c.em(cresce(R('cabeca'),1.5,5),1292,18);c.em(R('filosofo'),1406,9);c.em(fuste(1.0,8,'coluna_alta'),1474,8);c.em(fuste(1.0,11,quebrada=22),1528,9);c.em(R('caida'),1588,15);c.moita(1236,18,15,r=11);c.moita(1352,18,17);c.moita(1500,12,19)
    c.cipreste('cipreste_alto',1842,6);c.em(R('filosofo')[:, ::-1],1896,10);c.moita(1866,14,21);c.em(R('toco'),1934,14)
    c.fecha();passagem(c,1);fecho(c,-1,901);deita_sombras(c);c.fecha();c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.ga,yb,cr,[junco(8+i*2,1190+i,P_CERO,None,6,14) for i in range(3)],1191,(7,17));c.im['plano']=c.plano;ordena(c,c.ga,c.gb,c.gc)
    final(c,yb,1151,P_CERO,pal('241d22 382c2a 4c3f30 61553a 7c7048'));c.op('e','bando',14,-92,'#4a4250',7,'a');c.op('e','bando',23,-70,'#7a6a70',6,'a')
    c.sons=[['vento',1024,1400,.5]];return c
P_LAJE2=pal('4a3e44 74626a 94807c ac9688 c2aa94 d4bc9e e6d0ae fbeac4');AREIA2=pal('503a32 6e5040 8c6a4c a6825a bd996a d0ae7c e2c594 f4deae')
def cnossos2():
    LZ_=lambda a:recorte_de_sol(luz_(a,(.94,.80,.72),(8,0,14),1.0,1.10),'ffe49a',(1,-1),.86,2)
    c=Sitio('cnossos2','e8a860','2c2026',sx=-.10,sy=.62,k=(.66,.58,.66),luz=LZ_);c.vaos=[336,656,1456];AR='f0c078'
    s=ceu(1024,300,'62548a 80648e a8748a cc8a7c e8a66c f6c06a fcd880 fff0b0',25,.07,.12,1.9);cola(s,listras(1024,120,26,pal('b06a7c d88a72 f8b870'),15,(70,240),(2,6)),0,166);cola(s,listras(1024,70,28,pal('e09a5c f8c06a ffe08c'),10,(60,180),(2,4)),0,214);c.camada('ceu',s,.02,-292)
    sol=vazio(92,92);yy,xx=np.mgrid[-46:46,-46:46]+.5;d=np.hypot(xx,yy);sol[d<44]=[*pal('ffe9a0')[0],255];sol[d<38]=[*pal('fff6cc')[0],255];sol[d<30]=[*pal('fffef0')[0],255];o=vazio(1024,120);cola(o,sol,470,16);c.camada('sol',o,.03,-124)
    NU=pal('8a5a70 b87468 e09a62 f8c878 fff2c0');c.camada('altas',listras(1024,130,27,pal('7c5c88 a8708a d08c84'),13,(110,330),(3,10)),.05,-262,3.0);c.camada('nuvens',bancos(1024,84,29,NU,5,(170,300),(36,74),(.1,-.9)),.08,-104,2.2)
    h1=colina(1024,60,31,pal('b88a70 c69a74 d6ac78 e6c084'),.72,210);c.camada('morros',h1,.12,-52)
    m=vazio(1408,110);cola(m,colina(1408,46,33,pal('7a5c50 8c6c54 a07e58 b49260'),.66,240),0,64)
    r=random.Random(35);S=lambda a,f:nevoa(luz_(a,(.62,.50,.46),(20,8,16),.8),'e8b070',f)
    c.camada('morros2',m,.26,-78);g=c.grupo(.26,1408)
    for k in range(17):x=int(k*83+r.randrange(-30,30));a=S(R(r.choice(('cipreste','cipreste','cipreste_medio','oliveira'))),.44);g.poe(a,x,r.randrange(0,16),raiz(a,1.8,3,11,.9,0))
    P=vazio(1408,120)
    for x,a in ((130,fuste(1.05,2,'coluna_alta')),(176,fuste(1.05,4,'coluna_alta')),(222,fuste(1,7,'coluna_alta',quebrada=20)),(700,R('arco')),(760,fuste(.9,3,quebrada=8)),(1080,fuste(1,12)),(1120,fuste(1.05,14,quebrada=26))):base(P,S(a,.22),x,116,True)
    v=S(muro(96,16,37,entulho=0,verde=None,capeado=1),.22);cola(P,v,122,14)
    c.camada('perto',P,.48,-104);g=c.grupo(.48,1408)
    for x,k in ((60,'oliveira'),(340,'cipreste_medio'),(372,'cipreste'),(560,'oliveira2'),(880,'cipreste_medio'),(960,'oliveira'),(1240,'cipreste'),(1270,'cipreste_medio'),(1340,'oliveira2')):a=S(R(k),.20);g.poe(a,x,14,raiz(a,2.2,3,9,.6 if 'oli' in k else .9,0))
    c.nevoa(.6,-46,46,'ffe0a0',.30,-5,25)
    c.terra,T=pavimento(LARG,CHAO+BARRA,211,P_LAJE2,AREIA2,centro=92+BARRA,meia=50,solta=26,falta=.08,fixa=PASSA(1,92,46)+PASSA(-1,92,46),abre=((1056,120),));assenta_mosaico(c,1056,96,luz_(mosaico(150,46,43),(.98,.88,.84),(10,4,14),.80),5,.66);rachado(c.terra,T,215,170,'4a3438');corte(c.terra,170+BARRA,ar(PAREDAO[:7],'5a3a3a',.3),'2c2026',216)
    yb,cr=nossa_margem(c,[],2111,elevacoes=[(-90,60,-12),(120,60,-10),(336,84,-19),(656,84,-19),(1056,170,-6),(1456,84,-19),(1680,110,-10),(1950,60,-10),(2120,60,-14)],limiar=-6,lasca=(ar(PAREDAO[1:],'7a4a40',.25),9,HERA[2:]))
    c.oliveira('oliveira2',210,8,1);c.em(R('toco2'),262,12)
    c.em(fuste(1,21,quebrada=30),428,8);c.oliveira('oliveira',500,8);c.em(R('caida'),566,15);c.moita(462,13,31,r=10)
    # marco: o templo de frontão partido, com a colunata que caiu dos dois lados
    T_,cai=templo_partido();c.em(fuste(.96,22,'coluna_alta'),800,12);c.em(fuste(.96,24,'coluna_alta',quebrada=34),850,13);c.em(fuste(1.0,26,'coluna_alta'),900,14);c.em(vira(fuste(.96,28,'coluna_alta',quebrada=12)),1214,14);c.em(fuste(1.,30,'coluna_alta',quebrada=52),1268,13)
    c.cipreste('cipreste_alto',944,16,0,g=c.gb);c.cipreste('cipreste_alto',1170,16,1,g=c.gb);c.em(T_,1056,30);c.em(cai,1192,32);c.em(R('caida')[:, ::-1],1318,16);c.em(R('blocos'),1240,24);c.moita(976,32,33);c.moita(1140,33,35);c.em(R('vasos'),1000,34);c.moita(826,18,37);c.moita(1374,14,39)
    c.em(R('filosofo'),1350,9)
    # a colunata de pé, com o resto da arquitrave
    c.em(luz_(muro(120,15,237,capeado=1,entulho=0,verde=HERA),(1.05,1,.95)),1606,-78,0)
    for x,sd,q in ((1560,41,0),(1606,43,0),(1652,45,0),(1702,47,24)):c.em(fuste(1.04,sd,'coluna_alta',quebrada=q),x,10)
    c.em(cresce(R('cabeca'),1.0,7),1770,15);c.oliveira('oliveira',1850,8,1);c.moita(1734,14,43);c.moita(1810,14,45)
    c.fecha();passagem(c,-1);passagem(c,1);deita_sombras(c);c.fecha();c.fixo('chao',c.terra,-MARGEM,-BARRA);PM=ar(P_CERO,'a06040',.22);crista(c,c.ga,yb,cr,[junco(8+i*2,1290+i,PM,None,6,14) for i in range(3)],1291,(7,17));c.im['plano']=c.plano;ordena(c,c.ga,c.gb,c.gc)
    final(c,yb,2151,PM,pal('241820 38242a 4e3430 664a38 846646'),('4a2440',.30),sol=('ffb048',.15),folhas=(('8a7038','d8b860'),('6a6a38','c0a858')),po=('fff0c0','ffd080'));galhos_do_alto(c,((60,130,74,1),(560,96,54,-1),(1010,140,82,1)),pal('241c1c 3a3026 524630 6c5e3a 8c7c4a b8a266'),2171);c.camada('raio',raios(1024,250,45,'ffe8a8',6,.5),.10,-250,0,.16,.6,7);c.op('e','bando',15,-90,'#5a3a48',7,'a')
    c.sons=[['vento',1024,1400,.45]];return c
# ---------- noite do labirinto ----------
class Noite(Sitio):
    """a pedra é a mesma do dia; quem dá a cor é a lua (amb) e cada tocha, somadas ponto a ponto e assadas na arte"""
    def __init__(s,*a,amb=(.40,.49,.76),**k):super().__init__(*a,**k);s.amb=amb;s.fontes=[];s.brilho=[];s.pend=[]
    def acende(s,x,y,r,c='ffb25a',f=1.,z=.85,halo=None,chao_=.7):
        s.fontes.append((x,y,r,c,f,z))
        if chao_:s.fontes.append((x,14,r*1.05,c,f*chao_,.42))
        if halo:s.brilho.append([int(x),int(y),int(halo),'#'+c])
    def vivo(s,a,x,dy,pf,g=None,comp=1.0):s.pend.append((a,x,dy,pf,g or s.ga));s.contato(a,x,dy)
    def pendura(s,a,x,y,pf,g=None):s.pend.append((a,x,y+a.shape[0],pf,g or s.gb))
    def banha(s,a,x0,y0,**k):
        h,w=a.shape[:2];return ilumina(a,campo(w,h,s.fontes,s.amb,x0,y0),**{'tinge':.04,'teto':1.16,'pont':.40,'degraus':14,**k})
    def anoitece(s,cores=84,piso_=72):
        for a,x,dy,pf,g in s.pend:h,w=a.shape[:2];g.poe(indexa(s.banha(a,x-w//2,dy-h),30),x,dy,pf)
        s.terra=indexa(s.banha(s.terra,-MARGEM,-BARRA),piso_);y=BARRA+172;s.terra[y:]=indexa(s.terra[y:],16);s.plano=indexa(s.banha(s.plano,-MARGEM,-HOR),cores)
def fecha_vao(a,m,tipo,seed=3):
    """tapa o vão de um arco: 0 porta de bronze de duas folhas, 1 pedra empilhada, 2 grade de ferro com o escuro atrás"""
    if tipo==0:return porta(a,m,pal('1c1a18 302a22 4a3f2e 66583c 86744c a89468'),pal('4a2e18 7a4c22 ac7a32 d8a84c f8dc90'),seed,7)
    ys,xs=np.where(m);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;h=y1-y0;w=x1-x0;q=m[y0:y1,x0:x1];r=a[y0:y1,x0:x1];cima=np.cumsum(q,0)
    if tipo==1:b=alvenaria(np.ones((h,w),bool),seed,TIJOLO,(9,13),(14,26),.3,3.4,0,.06);b[...,:3]=(b[...,:3]*np.where(cima<=9,.42,.72)[...,None]).astype(np.uint8);r[q]=b[q];return a
    r[q,:3]=pal('0e0c12')[0];f=pal('1c1a1e 38343a 5c5658 8a827c')
    for x in range(4,w-2,9):r[:,x:x+3][q[:,x:x+3]]=[*f[1],255];z=q[:,x];r[z,x,:3]=f[3]
    for y in (int(h*.40),int(h*.76)):z=q[y];r[y:y+3,z,:3]=f[1];r[y,z,:3]=f[3];r[y+2,z,:3]=f[0]
    return a
def portal_cego(k,tipo,seed):
    """arco do mapa antigo com o vão fechado"""
    a=R(k).copy();h,w=a.shape[:2]
    if k=='arcao':m=(luma(a)<47)&(a[...,3]>0);l,n=nd.label(m);t=nd.sum(m,l,range(1,n+1));m=nd.binary_fill_holes(nd.binary_opening(l==int(np.argmax(t))+1,iterations=2));m&=np.arange(h)[:,None]<93
    else:m=nd.binary_fill_holes(nd.binary_closing(np.pad(a[...,3]>0,((0,1),(0,0)),constant_values=True),iterations=1))[:-1]&~(a[...,3]>0);m&=(np.arange(w)[None]>20)&(np.arange(w)[None]<w-22);m=nd.binary_dilation(m)&((a[...,3]==0)|(luma(a)<60));a[m,3]=255
    a=fecha_vao(a,m,tipo,seed)
    if k=='arcao':gasta_faixa(a,94,None,seed+3) # degrau pisado
    return a
def chifres(w,h,seed,p=CAPA,faixa_=0):
    """os chifres sagrados de Cnossos em pedra: um bloco com duas pontas curvas que abrem e voltam para dentro. faixa_: cinta de ouro no bloco"""
    o=vazio(w,h);b=max(6,int(h*.26));r0=w*.135
    for s in (-1,1):
        X=lambda u:w/2+s*w*u;tubo(o,curva([(X(.20),h-b*.7,r0),(X(.315),h-b*1.5,r0*.95),(X(.385),h*.42,r0*.70),(X(.370),h*.18,r0*.40),(X(.300),1.5,r0*.12)]),p[1:],seed+s,casca=.34,luz=-.30)
    yy,xx=np.mgrid[0:h,0:w].astype(float);m=(yy>=h-b)&(np.abs(xx-(w-1)/2)<w/2-1-(yy<h-b+2)*1.5);m=quebra(np.pad(m,3),seed,1.2,7)[3:-3,3:-3];t=.66-.26*(xx/w)-.16*((yy-h+b)/b)+(fbm(w,h,16,8,seed+1,3)-.5)*.5+.18*(yy<h-b+2)-.24*(yy>h-3);o[m]=tinta(np.clip(t,.03,.99),p,.15)[m]
    if faixa_:z=m&(np.abs(yy-h+b*.52)<1.6);o[z]=tinta(np.clip(.55+(ruido(w,h,7,3,seed+4)-.5)*.6,.03,.99),pal('5a3a1e 8a5a2a c08a3c e8b850 fff0a8'),.15)[z]
    trinca(o,seed+2,p,3,comp=(8,24));o=contorna(maior(o,1),'241c22');hera(o,seed+3,HERA,.56,(2,9),onde=np.arange(o.shape[0])[:,None]>h*.55);return o
def labrys(h=116,seed=3):
    """o machado duplo no mastro: lâminas de bronze com o fio aceso e o desenho gravado"""
    w=92;o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);cx=(w-1)/2;cy=33.;X=xx-cx;Y=yy-cy;BZ=pal('2a1c16 4c3220 74502c 9c7238 c49a4c e6c878 fbeeb4');MA=pal('1e1614 3a2a22 5c4432 80624a a48462');ST=CAPA
    a=np.abs(X);meia=10+22*np.clip((a-4)/38.,0,1)**1.5;fio=40-7*(np.abs(Y)/32.)**2.2*0+5*(1-(np.abs(Y)/32.)**2);m=(a>3)&(a<fio)&(np.abs(Y)<meia);m=quebra(m,seed,1.1,7)
    t=.52-.16*(X/40)-.12*(Y/30)+(fbm(w,h,14,10,seed+1,3)-.5)*.4;t=np.where(fio-a<3,t+.34,t);t=np.where((fio-a>=3)&(fio-a<4.4),t-.24,t);g=(np.abs(a-20)<1)&(np.abs(Y)<meia-4)|(np.abs(np.hypot(a-28,Y)-5.5)<.9);t=np.where(g,t-.28,t);o[m]=tinta(np.clip(t,.03,.99),BZ,.14)[m]
    q=(a<=3.2)&(yy>4)&(yy<h-14);t=.62-.13*X+(ruido(w,h,3,20,seed+2)-.5)*.4;t=np.where((yy%17<2),t-.2,t);o[q]=tinta(np.clip(t,.03,.99),MA,.14)[q];q=(a<=6)&(np.abs(Y)<9)|((a+np.abs(yy-5)*1.2)<6);t=.66-.05*X-.02*Y;o[q]=tinta(np.clip(t,.03,.99),BZ,.12)[q]
    for y0,y1,l in ((h-16,h-10,15),(h-10,h-4,21),(h-4,h,26)):q=(yy>=y0)&(yy<y1)&(a<=l);t=.66-.012*X*1.2-.10*((yy-y0)/(y1-y0))+(fbm(w,h,9,5,seed+4,2)-.5)*.4+.16*((yy-y0)<1);o[q]=tinta(np.clip(t,.03,.99),ST,.14)[q]
    o=contorna(o,'1c1416');hera(o,seed+5,HERA,.62,(2,8),onde=(np.arange(h+2)[:,None]>h-18));return o
def tocha(c,x,y,f=1.,tam=.62,g=None):
    """tocha de ferro presa no muro"""
    a=vazio(13,24);p=pal('17121a 332a30 5a4c4a 8c7868');yy,xx=np.mgrid[0:24,0:13].astype(float)
    for j in range(12):X=6+round(.10*j);a[8+j,X-1:X+2,:3]=pal('5a3a24 7e5432 3a2418')[[0,1,2]];a[8+j,X-1:X+2,3]=255
    a[5:9,3:10,:3]=p[1];a[5,3:10,:3]=p[3];a[8,4:9,:3]=p[0];a[5:9,3:10,3]=255;a[17:20,2:11,:3]=p[1];a[17,2:11,:3]=p[2];a[17:20,2:11,3]=255;a=contorna(a,'120e14');c.poe(a,x,y+14,False);c.FG.append([x,y-6,tam,'v',0]);c.acende(x,y-10,128,f=1.05*f,halo=58,chao_=.62)
def chamas_longe(n=6,cor_=('b8401a','ff8a2a','ffd25a','fff4c0')):
    """fogo miúdo para as tochas das camadas de trás"""
    w,h=7,11;o=vazio(w*n,h);P=[pal(q)[0] for q in cor_]
    for q in range(n):
        f=q/n*6.2832
        for j in range(9):
            u=j/9.;l=(1-u)*(2.8+.5*math.sin(f+j));x=3+math.sin(f*1+u*4)*u*1.6
            for i in range(w):
                d=abs(i-x)
                if d<=l:k=3 if (d<l*.35 and u<.35) else 2 if (d<l*.6 and u<.6) else 1 if d<l*.85 else 0;o[h-1-j,q*w+i]=[*P[k],255]
    return o
@guarda
def labirinto_longe(w,h,seed,cor_,f,n,alt,arcos=6):
    """muralhas do labirinto umas atrás das outras: pedaços de muro de alturas e comprimentos soltos, com rasgos, torreões, arcos escuros e a
       crista acesa pela lua. Cada fila de trás é mais alta e mais perdida na noite. Repete na largura"""
    o=vazio(w,h);yy=np.arange(h)[:,None]
    for i in range(n):
        k=(n-1-i)/max(1,n-1);H=alt[0]+(alt[1]-alt[0])*k;R_=random.Random(seed+i*7);b=np.zeros(w);X=R_.randrange(30)
        while X<w-10:
            l=R_.randrange(60,170);a=H*R_.choice((1,.94,.84,.70,.56,1.06));u=np.linspace(0,1,l);e=np.minimum(1,np.minimum(u,1-u)*l/R_.choice((3,9,22)))**.7;s=a*e*(1-R_.random()*.35*np.clip(u*1.6-.7,0,1));z=slice(X,min(w,X+l));b[z]=np.maximum(b[z],s[:z.stop-X]);X+=l+R_.choice((-26,-14,4,16,30))
        b=np.maximum(b,H*.30*(.7+.6*linha(w,70,seed+i,3,True)))+(linha(w,8,seed+i+1,3,True)-.5)*7;m=yy>=h-b;m=quebra(np.concatenate([m,m],1),seed+i+2,2.4,8);a=alvenaria(m,seed+i*3,TIJOLO,(10,15),(18,38),.24,3.2)[:,w//2:w//2+w].copy();a=np.concatenate([a[:,w-w//2:],a[:,:w-w//2]],1);m=a[...,3]>0;k_=1-.45*np.clip((yy-(h-b)[None])/np.maximum(30,b)[None],0,1);a[...,:3]=(a[...,:3]*np.floor(k_*10+.5)[...,None]/10).astype(np.uint8)
        luz_l=linha(w,60,seed+i+5,3,True)>.40;t=m&~np.roll(m,3,0)&luz_l[None];t[:3]=m[:3];a[t]=np.array([*CAPA[5],255],np.uint8);t2=m&~np.roll(m,1,0)&luz_l[None];a[t2]=np.array([*CAPA[7],255],np.uint8)
        for j in range(arcos-i*2):
            cx=int((j+.5+R_.random()*.5)*w/(arcos-i*2))%w;l=R_.randrange(9,15);A=min(b[cx]*.72,R_.uniform(.40,.58)*H)
            if A<20:continue
            d=np.abs((np.arange(w)-cx+w//2)%w-w//2)[None];v=(d<l)&(yy>h-A+l*(1-np.sqrt(np.clip(1-(d/l)**2,0,1))))&m;e=nd.binary_dilation(v,iterations=3)&m&~v;a[e,:3]=CAPA[4];a[v,:3]=pal('120e18')[0]
        for j in range(2+(i==0)):cx=R_.randrange(w);base(a,chifres(R_.choice((26,34,40)),R_.choice((18,24,28)),seed+j+i),cx,int(h-b[cx])+4,True)
        cola(o,nevoa(luz_(a,(.44,.52,.80),(4,8,22),.7),cor_,f*(.55+.45*k)),0,0)
    return o
def fim_do_labirinto(c):
    """beco sem saída: a muralha dobra e vem até a frente, com a crista clara, hera e pedra caída no pé"""
    W=230;H=HOR+CHAO;P=[(0,-86),(14,-90),(60,-128),(120,-178),(230,-250),(230,230),(110,230),(92,196),(66,150),(44,104),(24,58),(8,24),(0,8)];m=forma(W,H,[(x+2,y+HOR) for x,y in P],373,4,12,4);a=alvenaria(m,375,TIJOLO,(12,18),(20,42),.24,3.4,0,.05);yy,xx=np.mgrid[0:H,0:W].astype(float);d=nd.distance_transform_edt(m);k=.66+.34*np.clip(xx/120.,0,1)-.24*np.clip((yy-HOR-20)/200.,0,1);k=np.floor((k+(bay(H,W)-.5)*.06)*14)/14;a[m,:3]=(a[m,:3]*k[m][:,None]).astype(np.uint8)
    topo=np.where(m.any(0),m.argmax(0),H);z=m&(yy-topo[None]<9+2*ruido(W,2,9,2,377)[0]);t=.84-.06*(yy-topo[None])+(ruido(W,H,16,4,379)-.5)*.4;a[z]=tinta(np.clip(t,.05,.99),CAPA[1:],.12)[z];z2=m&(yy-topo[None]>=9)&(yy-topo[None]<12);a[z2,:3]=(a[z2,:3]*.5).astype(np.uint8);a=contorna(a,'2e2322')[1:-1,1:-1];hera(a,381,HERA,.42,(6,60))
    x=2044+MARGEM;u=vazio(LARG,H);cola(u,a,x,0);mm=u[...,3]>0;ch=c.chao;projeta(ch,mm[HOR:],-10,4,.5,9);z=mm[HOR:];ch[z]=u[HOR:][z];z=mm[:HOR];c.plano[:HOR][z]=u[:HOR][z];c.plano[HOR:][mm[HOR:HOR+28]]=0
    r=random.Random(5)
    for y in range(20,176,13):q=r.randrange(9,20);X=2050+(y*.46)+r.randrange(-8,10);s=rocha(silhueta(q*2,int(q*1.2),lambda v:math.sin(math.pi*min(1,max(0,v)))**.45*.9,y,1.6,6),y,CAPA[:7] if r.random()<.5 else TIJOLO,max(8,q),.8,volume=.9,desce=.5);sombra(ch,X+MARGEM,y+1,q,3,.6);base(ch,s,int(X)+MARGEM,y+3)
def cnossos3():
    c=Noite('cnossos3','141c3c','0c0e1c',sx=.5,sy=.26,k=(.66,.68,.80));c.vaos=[368,1008,1648];AR='26345e'
    s=ceu(1024,300,'0a0e24 0e1430 131c40 1a2752 24366a 324a80 486694 6c8aaa',35,.05,.12,1.7);r=random.Random(5)
    for _ in range(150):x=r.randrange(1024);y=r.randrange(150,262);q=r.random();s[y,x,:3]=pal('e8f0ff' if q>.8 else '93a6d0' if q>.4 else '5c70a0')[0]
    R_=31;yy,xx=np.mgrid[-R_-14:R_+15,-R_-14:R_+15];d=np.hypot(xx,yy);n=R_*2+29;lu=vazio(n,n);t=.80-.20*(xx+yy*.6)/R_+(fbm(n,n,20,17,4,3)-.5)*.8;p=pal('8ea4c8 b0c2dc d0dcec e8f0f8 fbfdff');h=(d<R_+13)&(np.clip(1-(d-R_)/13.,0,1)*.55>bay(n,n));lu[h]=[*pal('3e5888')[0],255];m=d<=R_;lu[m,:3]=p[limpa(np.clip(t*5,0,4).astype(int),5)[m]];lu[m,3]=255;cola(s,lu,210-n//2,208-n//2);c.camada('ceu',s,.02,-292)
    NU=pal('1c2850 2a3c6c 40588a 6c88b0 a8c0d8');n_=nuvens(1024,74,39,NU,6);cola(n_,listras(1024,74,37,pal('22305e 324678 4e6a9c'),12,(60,220),(2,5)),0,0,atras=True);c.camada('nuvens',n_,.05,-122,3.6);c.camada('serra',serra(1024,70,41,pal('1a2650 22325e 2c406e 3a5280'),alt=.86,esc=140,pe=('30467a',.4)),.09,-60)
    c.camada('muros1',labirinto_longe(1024,112,43,AR,.62,3,(34,94),8),.20,-100);fg=chamas_longe();c.quadros([(fg,6,x,y,9,x%6) for x,y in ((96,-44),(260,-58),(430,-36),(610,-62),(790,-46),(930,-34))],.20,1024);c.nevoa(.28,-56,50,'4a68a8',.32,4,33)
    c.camada('muros2',labirinto_longe(1408,104,47,'1a264c',.36,2,(38,82),7),.46,-88);c.quadros([(fg,6,x,y,10,x%5) for x,y in ((140,-34),(388,-48),(700,-30),(930,-52),(1210,-38))],.46,1408);g=c.grupo(.46,1408)
    for x,k in ((250,'cipreste'),(278,'cipreste_medio'),(560,'cipreste'),(1060,'cipreste_medio'),(1086,'cipreste'),(1340,'cipreste')):a=nevoa(luz_(R(k),(.36,.46,.62),(2,6,18),.7),'1a264c',.30);g.poe(a,x,10,raiz(a,2.0,3,11,.9,0))
    c.nevoa(.6,-42,42,'5474b4',.24,-5,35)
    c.terra,T=ladrilho_palacio(LARG,CHAO+BARRA,311,[(P_LAJE1,.5),(P_CINZENTO,.5),(P_BARRO,.10)],AREIA1,MEANDRO_COR,fixa=((-140,60),(560,810),(1190,1466),(1780,1960)));c.terra=pisado(c.terra,331,.35);assenta_mosaico(c,1328,96,mosaico(140,43,53),5);rachado(c.terra,T,315,170);corte(c.terra,170+BARRA,PAREDAO[:7],'1a1424',316)
    yb,cr=nossa_margem(c,[],3111,elevacoes=[(-90,60,-10),(120,60,-8),(368,84,-17),(690,200,-5),(1008,84,-17),(1328,200,-5),(1648,84,-17),(1900,120,-5)],limiar=-6,lasca=(TIJOLO,8,HERA[1:]))
    M=lambda L,h,s,f=None,**k:muro(L,h,s,topo=f,alt=(11,16),larg=(18,38),capeado=.8,queda_=.5,**k)
    c.cipreste('cipreste_medio',128,4);c.cipreste('cipreste',92,4);c.em(M(110,80,331,lambda u:min(1,.5+u*1.6)*(1-.78*max(0,u-.52)*2)),236,8,0);c.em(M(120,86,333,lambda u:1-.66*max(0,u-.45)*1.8),-88,8,0);c.em(chifres(44,28,13),216,-70,0);tocha(c,206,-34);tocha(c,-98,-36)
    # muralha 1: portais cegos e o machado duplo
    c.em(M(214,82,341,lambda u:.35+.65*min(1,u*3.2)),566,8,0);c.em(M(168,82,343,lambda u:1-.6*max(0,u-.68)*3),842,8,0);c.em(M(84,62,347),704,7,0);c.em(chifres(46,30,3),620,-71,0);c.em(portal_cego('arco',1,5),536,10);c.em(portal_cego('arco',2,7),856,10);c.em(labrys(),692,15,0,1);tocha(c,626,-34);tocha(c,758,-34)
    # marco: a porta de Astério, com os dois guardas de pedra
    c.em(M(150,84,351,lambda u:.4+.6*min(1,u*2.4)),1160,8,0);c.em(M(150,84,353,lambda u:1-.62*max(0,u-.6)*2.5),1496,8,0);c.em(portal_cego('arcao',0,9),1328,12,0);
    for x,h_,s in ((1300,30,3),(1312,46,5),(1322,24,7),(1346,38,9),(1357,26,11)):a=cipo(h_,s,HERA,.55);c.pendura(a,x,-78+abs(x-1328)//4,penduro(a,2.4,4,0)) # o mato já desce pela porta
    G=de_pedra(monstro('w_minotaur'),f=1.42,dx=12);c.em(G,1210,17);c.em(vira(G),1446,17);c.em(chifres(54,34,5),1122,-73,0);c.em(chifres(54,34,7),1536,-73,0);tocha(c,1262,-38,1.1);tocha(c,1394,-38,1.1)
    # fim: os chifres sagrados e o muro que atravessa o caminho
    c.em(M(330,86,361,lambda u:.45+.55*min(1,u*3)),1890,8,0);c.em(chifres(118,84,11,CAPA[:7],1),1858,18);c.em(portal_cego('arco',1,13),2016,10);tocha(c,1768,-34,.8);tocha(c,1948,-36,.8);c.em(R('vasos'),1784,18);c.em(R('altar'),1858,24)
    for x,dy,k in ((452,13,3),(604,14,5),(790,14,7),(1092,13,9),(1290,16,11),(1372,16,13),(1580,13,15),(1730,13,17),(1960,15,19),(286,13,21),(170,13,23)):c.moita(x,dy,k)
    c.em(R('toco2'),930,12);c.em(R('blocos'),1560,14)
    c.fecha();passagem(c,-1);deita_sombras(c);c.fecha();c.acende(110,30,150,'8fb0ff',.10,.5,None,0)
    fim_do_labirinto(c);c.anoitece();c.fixo('chao',c.terra,-MARGEM,-BARRA);c.im['plano']=c.plano;ordena(c,c.ga,c.gb,c.gc);PN=ar(P_CERO,'26386c',.66)
    final(c,yb,3151,PN,pal('080a16 10142a 1a2242 28345c 3a4a78'),('060a24',.30),sol=('7fa4f0',.07),folhas=(('2f4a5a','5f86a0'),('3a4c6a','7890b8')),po=('b8ccf4','ffd890'));c.op('l',c.brilho);c.nevoa(1.0,-18,58,'6a88c8',.28,13,37);c.nevoa(1.06,60,100,'6a88c8',.05,-13,39,frente=True)
    c.solta('vagalume',24,[['d8e860','fdffb0'],['7fb0ff','e0f0ff']],-70,140);c.op('e','bando',17,-94,'#0a0c1c',11);c.op('e','estrela',26,-108,'#dce8ff');c.op('e','olhos',14,'#ffb060',856,-30,3.2)
    c.sons=[['fogo',692,170,.35],['fogo',1328,180,.4],['fogo',1858,170,.35],['vento',1024,1400,.4]];return c
if __name__=='__main__':roda_vivo('cnossos',[cnossos1,cnossos2,cnossos3],'Arte dos três trechos das Ruínas de Cnossos, feita com as peças do próprio mapa antigo.')
