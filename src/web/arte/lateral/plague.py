# Plague (andar 7, 120-150): dois trechos só do zumbi que explode e das moscas (pedido do dono, 25/12/2026). plague1 Vila Empesteada: casas
# pregadas, poço envenenado, carroça de sacos e o espantalho de máscara de bico sob um sol amarelo doente. plague2 Ninho das Moscas: o charco,
# colmeias de barro que pingam, casulos acesos e a ossada onde elas nascem. Tudo desenhado aqui, com os pincéis dos outros mapas.
import sys,os
from vida import *
import ceus as CE,cidade as CD,bosque as BQ
from pecas import luz_,deita,gasta,bloco
from dungeon import indexa,amplia,caveira,corrente,teia
P_MAD=pal('100c08 211a10 38301c 524628 6e5f38 8c7a4a ac9862 cab882');P_PED2=pal('12130e 23251a 383b2a 50543c 6b6f50 888b66 a8a982 c8c8a2');P_LAMA=pal('1a180e 2a2716 3d3920 524d2c 69623a 817a4c 9c9464 b8b080');P_LOD=pal('14140c 242414 38381e 4e4d2a 656236 7d7844 989058')
P_PUS=pal('2a2408 5a4a0c 8e7a10 c4ae1c ecd83c fbf08a fffcd8');P_VEN=pal('0c1a08 1a3a0c 306014 4e8e1c 7cbe2c b4e44c e4fa94 fbffdc');P_OSSO2=pal('1a1810 3c3622 645c3c 90865c b8ae80 dcd4aa f4f0d2');P_FERR=pal('0c0b09 1c1914 322c24 4c4336 6a5c48 8c7a60 b0a080')
P_CARNE=pal('12100a 262013 423820 62542f 847343 a6935c c6b47c e2d4a4');P_LARVA=pal('3a3418 625830 8c8048 b0a468 cec48e e4dcb4 f6f2d8');VENENO=dict(p='101c08 1c3610 2c541a 447a24 66a030 94c848 c8ec7c f4ffd0'.split(),e=['f4ffd0','c8ec7c'],v=[4,6],b='f0ffc0',k=.7)
def pe_no_chao(c):
    """c.poe sem a sobra vazia embaixo da peça"""
    return lambda a,x,dy=3,*z:c.poe(a[:int(np.where((a[...,3]>0).any(1))[0].max())+1],x,dy,*z)
AR1='a09a48';ESC=pal('080806 11110b 1d1d12 2c2c1b 3e3d26')
def moscas(n,W,H,quadros_,seed):
    """nuvem de mosquinhas em volta do que apodrece: 1 px de corpo e o borrão da asa, em laço"""
    o=vazio(W*quadros_,H);r=random.Random(seed);L=[(r.random()*6.28,r.uniform(.25,1),r.uniform(.25,1),r.choice((1,1,2,-1)),r.random()*6.28) for _ in range(n)]
    for q in range(quadros_):
        for a,rx,ry,v,b in L:
            t=a+v*q/quadros_*6.283;x=int(W/2+math.cos(t)*rx*(W/2-4)+math.sin(t*2+b)*3);y=int(H/2+math.sin(t+b)*ry*(H/2-3))
            if 1<x<W-2 and 1<y<H-1:o[y,q*W+x]=[16,16,10,255];o[y-1,q*W+x+(1 if q%2 else -1)]=[206,204,160,255];o[y,q*W+x+1]=[34,32,18,255]
    return o
def doente(a,m=(.92,.94,.66),s=(4,8,-2),sat=.62,g=.94):return luz_(a,m,s,sat,g)
def casa_empesteada(w,seed,tipo,telha,inc=0.,rombo=True):
    """casa da vila com a peste: porta e janelas pregadas, o X vermelho na porta, telhado com rombo. Devolve a peça e onde ficou a soleira"""
    s=CD.Casa(w,seed,parede=56,teto=62);s.muro(0,w,-14,2,alt=(8,10));s.cal(0,w,-58,-14,cai=.46);s.enxaimel(0,w,-58,-13,28,(1,0,2,3)[:max(1,w//30)],2)
    if tipo:s.oitao(0,w,-58,w*.62,telha)
    else:s.teto_largo(0,w,-56,46,telha,k=2,musgo=.40);s.chamine(w*.76,-92,22)
    xp=int(w*.34);s.porta(xp,24,44);xj=int(w*.74);s.janela(xj,-20,18,20,aceso=0)
    if tipo:s.janela(w/2,-70,14,16,aceso=.0)
    o=s.o;X=s.X;Y=s.Y
    # tábuas pregadas por cima
    for x,y,l in ((xj,-24,30),(xj,-34,28),(xp,-16,34),(xp,-30,32)):d=random.Random(seed+x+int(y)).uniform(-4,4);CD.viga(o,X(x-l/2),Y(y+d),X(x+l/2),Y(y-d),3.0,seed+x+int(y),P_MAD[1:7])
    # o X da peste, tinta que escorreu
    yy,xx=np.mgrid[0:o.shape[0],0:o.shape[1]].astype(float);a=xx-X(xp);b=yy-Y(-24);z=((np.abs(a-b)<2.3)|(np.abs(a+b)<2.3))&(np.abs(a)<11)&(np.abs(b)<13)&(ruido(o.shape[1],o.shape[0],3,3,seed)>.22)&(o[...,3]>0);tn=vazio(o.shape[1],o.shape[0]);tn[z]=(168,30,24,255)
    for x in (-8,3,9):q=(np.abs(a-x)<.8)&(b>8)&(b<15+abs(x)*.6);tn[q&(o[...,3]>0)]=(132,20,20,255)
    p=s.pronta(.2);p=p[0] if isinstance(p,tuple) else p
    d=doente(p);H,W=d.shape[:2];h0,w0=o.shape[:2]
    # `pronta` pode aparar a peça: a tinta entra pelo deslocamento achado na soleira
    ys,xs=np.where(o[...,3]>0);ys2,xs2=np.where(p[...,3]>0);dy,dx=ys2.max()-ys.max(),xs2.max()-xs.max();ty,tx=np.where(tn[...,3]>0)
    for u,v in zip(ty+dy,tx+dx):
        if 0<=u<H and 0<=v<W and d[u,v,3]:d[u,v,:3]=tn[u-dy,v-dx,:3]
    if rombo:
        q=quebra(((np.mgrid[:H,:W][1]-W*.62)/(W*.15))**2+((np.mgrid[:H,:W][0]-H*.20)/(H*.10))**2<1,seed+7,3,8);e=nd.binary_dilation(q,iterations=2)&~q&(d[...,3]>0);z=q&(d[...,3]>0);d[z,:3]=pal('14140c')[0];d[e,:3]=(d[e,:3]*.55).astype(np.uint8)
        for k in range(3):x=int(W*.62+(k-1)*W*.08);z=q&(np.abs(np.mgrid[:H,:W][1]-x)<1.6);d[z,:3]=P_MAD[3]
    return deita(d,inc) if inc else d
def poco_venenoso(seed=5):
    s=CD.poco(seed);p=s.pronta(.2);p=p[0] if isinstance(p,tuple) else p;return doente(p,(.84,.92,.62))
def carroca(seed):
    """a carroça da coleta: estrado de tábua, duas rodas e os sacos amarrados que ninguém quis enterrar"""
    from vorgath import roda_partida
    W,H=150,74;o=vazio(W,H);
    for i,(x,y,l,h_) in enumerate(((38,30,40,17),(74,27,44,19),(104,31,38,16),(56,17,42,16),(88,15,40,16))):
        yy,xx=np.mgrid[0:H,0:W].astype(float);u=(xx-x)/(l/2.);v=(yy-y-4)/(h_/2.);am=1-.16*np.exp(-((np.abs(u)-.5)/.09)**2);m=(np.abs(u)**2.1+np.abs(v/am)**2.0<1);do=np.sin((np.abs(u)-.5)*9*np.sign(v+.01)+yy*.9);t=.62-.30*v-.12*u+.13*do+(fbm(W,H,8,6,seed+i,3)-.5)*.42;t=np.where(np.abs(np.abs(u)-.5)<.05,.06,t);c=vazio(W,H);c[m]=tinta(np.clip(t,.04,.97),pal('26231a 474230 6a6448 8e8764 b0a984 d0caa6'),.14)[m];cola(o,contorna(c,'14140c')[:H,:W],0,0)
    CD.viga(o,12,44,140,42,4.2,seed+11,P_MAD);CD.viga(o,16,52,136,51,2.8,seed+12,P_MAD);CD.viga(o,20,28,20,46,2.4,seed+13,P_MAD);CD.viga(o,134,26,134,46,2.4,seed+14,P_MAD);CD.viga(o,140,44,149,58,2.4,seed+15,P_MAD)
    r1=doente(roda_partida(17,seed),(.9,.95,.8),(6,8,0),.7);r2=doente(vira(roda_partida(17,seed+4)),(.9,.95,.8),(6,8,0),.7);t=vazio(W,H+4);cola(t,contorna(o,'14140c')[:H,:W],0,0);base(t,r1,44,H+3);base(t,r2,108,H+3);return t
def espantalho(seed):
    """o vigia da quarentena: capa preta, chapéu largo e a máscara de bico com lentes acesas, num poste"""
    W,H=84,118;o=vazio(W,H);tubo(o,[(42,H,3.6),(41,40,3.0)],P_MAD,seed,casca=.7);tubo(o,[(10,50,2.6),(42,46,3.0),(75,52,2.4)],P_MAD,seed+1,casca=.6)
    yy,xx=np.mgrid[0:H,0:W].astype(float);X=xx-41;C=pal('07080a 11131a 1c2028 2a303a 3c4450 566070');n=(linha(W,7,seed+2,2)-.5)*16
    m=(np.abs(X)<9+(yy-38)*.36+2.2*np.sin(yy*.21))&(yy>36)&(yy<100+n);t=.46+.20*np.sin(X*.52+yy*.03)-.012*X-.10*((yy-38)/60)+(fbm(W,H,8,22,seed+3,3)-.5)*.4;o[m]=tinta(np.clip(t,.03,.97),C,.14)[m]
    for s_ in (-1,1):z=(np.abs(xx-(42+s_*17))<15)&(yy>43+np.abs(X)*.10)&(yy<58+np.abs(X)*.34+(linha(W,5,seed+5,2)-.5)*9);o[z]=tinta(np.clip(.44+.16*np.sin(xx*.7)-.10*s_+(ruido(W,H,4,9,seed+4)-.5)*.3,.03,.97),C,.14)[z]
    L_=pal('1c140c 3e2e1a 64502e 8c7446 b09a68 d2c094');ca=((xx-41)/11.)**2+((yy-30)/12.)**2<1;o[ca]=tinta(np.clip(.60-.045*(xx-41)-.022*(yy-30)+(ruido(W,H,4,4,seed+6)-.5)*.24,.05,.97),L_,.12)[ca];b_=nd.binary_dilation(ca)&~ca;o[b_]=[*pal('07080a')[0],255]
    tubo(o,[(44,33,7.6),(56,37,5.8),(67,44,3.4),(75,53,1.0)],L_,seed+7,casca=.25,fios=2)
    for x,y in ((36,28),(47,28)):z=((xx-x)/4.4)**2+((yy-y)/4.4)**2<1;o[z]=[*pal('1c140c')[0],255];z=((xx-x)/2.9)**2+((yy-y)/2.9)**2<1;o[z]=[*pal('b8d840')[0],255];o[y-1,x-1,:3]=o[y-1,x,:3]=pal('fbffdc')[0]
    ab=((xx-41)/24.)**2+((yy-19)/3.8)**2<1;co=(np.abs(xx-41)<11-.10*(19-yy))&(yy>2)&(yy<=19);z=ab|co;o[z]=tinta(np.clip(.52-.015*(xx-41)-.06*(yy-18)*ab+(ruido(W,H,6,4,seed+8)-.5)*.24,.03,.97),C,.12)[z];z=co&(yy>13)&(yy<17);o[z,:3]=pal('6a1a18')[0];return contorna(o,'060708')
def cerca(w,seed,alt=26):
    """cerca de quarentena: estacas tortas em ponta e travessa caída"""
    o=vazio(w,alt+8);r=random.Random(seed);x=5
    while x<w-5:
        h=alt*r.uniform(.72,1.05);i=r.uniform(-2.5,2.5);tubo(o,[(x,alt+8,2.4),(x+i*.6,alt+8-h*.6,2.4),(x+i,alt+8-h,.7)],P_MAD,seed+x,casca=.7,fios=2);x+=r.randrange(8,14)
    CD.viga(o,2,alt-8+r.uniform(-2,2),w-3,alt-6+r.uniform(-3,3),1.8,seed+1,P_MAD);return contorna(o,'14120a')
def monte_de_lama(w,h,seed,p=P_LAMA):
    from vorgath import monte_de_cinza
    return troca(monte_de_cinza(w,h,seed),p,0,1)
def arvore_doente(w,h,seed,inc=0.,prof=4,p=None,pus=1):
    """árvore seca de galho torto com nódulos de pus que brilham"""
    from fundo import arvore_queimada
    p=pal('0e0d08 1e1c10 34301c 4e482a 6a623c 888052 a69e6e c4be92') if p is None else p;o=arvore_queimada(w,h,seed,p,inc,prof);r=random.Random(seed);ys,xs=np.where(o[...,3]>0)
    if pus:
        for _ in range(int(h/11)):
            i=r.randrange(len(ys));y,x=ys[i],xs[i];R=r.choice((2,3,3,4))
            if h*.22<y<h*.86:Y,X=np.mgrid[-R:R+1,-R:R+1].astype(float);m=X*X+Y*Y<=R*R+.5;b=vazio(2*R+1,2*R+1);b[m]=tinta(np.clip(.62-.16*(X+Y)/R,.05,.97),P_PUS,.1)[m];cola(o,contorna(b,'2a2408'),x-R-1,y-R-1)
    return o
def chao_de_lama(c,seed,mostra,ped,lama,fixas):
    from vorgath import estrada_de_cinza,longe_no_ar
    T,pe=estrada_de_cinza(LARG,CHAO+BARRA,seed,ped,lama,fixas,mostra=mostra);c.terra=T;return pe
def rio_de_veneno(c,topo,baixo,seed,morros,pedras=(),quedas=(),longe=(),ceu_='e8e08c b8b85c 7a8a3c 3e5820 1c2c10',mist='26380e',est=VENENO,roc=P_PED2,mato=None,seixo=None):
    rio=Rio(topo,baixo,seed,(3.4,2.6),morros=morros);g=c.grupo()
    for a,x,d,pf in longe:g.poe(a,x,int(rio.yt[int(x)-rio.xa]-12-d),pf)
    atras=vazio(LARG,HOR+28);lon,y0=beira_longe(rio.W,rio.yt,seed+11,roc,P_LOD if mato is None else mato,P_OSSO2[1:6] if seixo is None else seixo,alt=(7,13),campo=12,fios=.8,pedra=True,pontas=20);c.fixo('margem',lon,rio.xa,y0);cola(atras,lon,rio.xa+MARGEM,y0+HOR)
    for q in pedras:rio.pedra(*q)
    for q in quedas:rio.queda(*q)
    rio.mapa(atras,0,est,ceu_=pal(ceu_),mistura=mist,m_f=.40,fundo=1.6);c.mapas.append(rio.p);c.op('a',len(c.mapas)-1);pedras_do_rio(c,rio,roc[:6],P_LOD[2:7]);yb,cr=nossa_margem(c,[rio],seed+31,P_OSSO2[1:6],falha=.12,lasca=(roc,16,P_LOD[2:7]));return rio,yb,cr
def pocas_de_pus(c,L,seed):CE.poca(c,L,seed,dict(p='1a2408 2e4210 486418 688a22 94b434 c2d85c e8f4a0 fdffe0'.split(),e=['fdffe0','c2d85c'],v=[2,4],b='f4ffc0',r=60,k=.42),pal('e4e08c b0b458 74843a 465c20 263410'),'2e3e10')
def pontas_(c,lado,g):
    """a passagem entre os dois trechos: duas estacas com caveira, a cerca partida e o fogo verde. As mesmas medidas nas duas pontas"""
    X=ponta(lado);E=lambda a:a if lado>0 else vira(a)
    for x,h,s in ((2050,64,3),(2132,54,5)):o=vazio(26,h+10);tubo(o,[(13,h+10,3.4),(12,20,2.6),(13,9,2.0)],P_MAD,s,casca=.7);cola(o,caveira(P_OSSO2[:6],s%2),7,2);c.poe(E(contorna(o,'14120a')),X(x),9)
    c.poe(E(cerca(60,41)),X(2100),8);c.poe(E(monte_de_lama(110,18,43)),X(2150),12,False)
    q=troca(peca('brazier')[22:],P_FERR,.02,.95);x=X(2084);g.poe(q,x,44);c.sombra(q,x,44);c.FG.append([x,44-q.shape[0],.8,'g',50]);c.LZ.append([x,49,46,'#9ce060',.36]);f=q[:24];g.poe(f,X(2066),164);c.FG.append([X(2066),164-24,.55,'g',36])
def plague1():
    from vorgath import sombra_larga,longe_no_ar
    c=Palco('plague1','8a8640','0a0a06');c.vaos=[];p=pe_no_chao(c);REP=1408
    s=CE.firmamento('2c2c14 46461e 64622a 868238 a8a048 c8be60 e0d882 f0eab0 f8f6d4',4823,1.14,.06);yy,xx=np.mgrid[0:300,0:1024].astype(float);d=np.hypot(xx-620,yy-216)/27.;B_=bay(300,1024);I=np.clip(1-(d-1)/1.9,0,1)**1.6*.6;q=(np.floor((I+(B_-.5)*.10)*9)/9)[...,None];s[...,:3]=(s[...,:3]*(1-np.clip(q,0,1))+pal('fbf6c4')[0]*np.clip(q,0,1)).astype(np.uint8);z=d<1;s[z,:3]=pal('fffce4')[0];c.camada('ceu',s,.03,-292)
    c.camada('nuvens',CE.corre_nuvem(1024,110,4825,pal('4a4a22 6a6830 8c8840 b0a856 d0c878 e8e4a8'),6,(220,400),(34,62),luz=(.15,.9)),.05,-212,5.0)
    # a vila ao longe e os telhados de trás, na névoa amarela
    from cursed import horizonte_de_torres
    c.camada('longe',indexa(horizonte_de_torres(1024,120,4831,pal('3a3a1c 4a4a24 5c5a2c 706c36'),AR1,.42,7,(40,86)),16),.12,-118);c.nevoa(.2,-88,70,'e0d880',.34,5,4833)
    m=vazio(REP,190);r=random.Random(4835)
    for i,(x,w,t) in enumerate(((90,96,0),(300,70,1),(520,110,0),(760,84,1),(980,100,0),(1210,72,1))):base(m,nevoa(casa_empesteada(w,4840+i*7,t,(CD.T_OCR,CD.T_VER,CD.T_AZU)[i%3],0,True),AR1,.52),x,188+r.randrange(-3,2),True)
    for x,h,i in ((200,150,6),(420,120,-6),(660,160,8),(880,130,-8),(1110,150,6),(1330,140,-6)):base(m,nevoa(arvore_doente(h,h,4860+x,i,3,pus=0),AR1,.44),x,189,True)
    c.camada('vila',indexa(m,48),.42,-172);c.nevoa(.5,-64,60,'e8dc80',.30,-5,4837)
    pe=chao_de_lama(c,4851,.44,P_PED2,P_LAMA,PASSA(1,88,50));T=c.terra;os_=[troca(recorta(peca('dead_Bones_shadow1_%d'%k)),P_OSSO2[1:],0,1) for k in (1,2)]+[caveira(P_OSSO2[:6],0)];os_=[contorna(a,'2a2816')[:int(a.shape[0]*k)] for a,k in zip(os_,(.8,.7,.62))];CE.espalha(c,~pe,os_,4857,9,(18,166));corte(T,172+BARRA,P_PED2[:6],'0a0a06',4846);longe_no_ar(T,'b0a850',.34);CE.sombra_da_frente(T,-BARRA,.30)
    ad=lambda w,h,s_,i=0,pr=4:arvore_doente(w,h,s_,i,pr)
    rio,yb,cr=rio_de_veneno(c,[(-144,-36),(200,-34),(420,-38),(560,-46),(760,-48),(960,-38),(1180,-34),(1420,-36),(1640,-46),(1840,-48),(2060,-40),(2192,-40)],[(-144,-12),(200,-12),(420,-7),(560,2),(760,4),(960,-7),(1180,-12),(1420,-9),(1640,1),(1840,3),(2060,-6),(2192,-7)],8701,[(210,220,-52),(1240,230,-52)],
        pedras=((520,-20,8),(690,-14,9),(850,-24,7),(1600,-20,8),(1760,-16,9),(1930,-22,8)),longe=[(nevoa(monte_de_lama(150,26,61),AR1,.2),500,-2,None),(nevoa(ad(90,92,63,-6,3),AR1,.24),640,2,None),(nevoa(monte_de_lama(130,22,65),AR1,.2),860,-2,None),(nevoa(ad(84,86,67,6,3),AR1,.24),1680,2,None),(nevoa(monte_de_lama(160,26,69),AR1,.2),1880,-2,None)])
    CE.luz_na_crista(c,yb,'f4ec9a',.40);g=c.grupo();g2=c.grupo();MQ=[];mo=lambda x,dy,n=9,w=56,h=36:MQ.append((moscas(n,w,h,10,int(x)),10,x,dy,10))
    # marco: as duas casas pregadas
    sombra_larga(c,96,12,96,8);p(casa_empesteada(128,4901,0,CD.T_OCR),96,10);p(monte_de_lama(150,20,71),88,15,False);sombra_larga(c,262,12,72,8);p(casa_empesteada(88,4903,1,CD.T_VER,3.0),262,11);p(monte_de_lama(110,18,73),266,16,False);p(cerca(84,75),358,13);p(ad(140,180,77,-10),-34,9)
    # o poço, com o balde verde
    XP=448;p(poco_venenoso(),XP,13);c.LZ+=[[XP,-8,20,'#6a9c2c'],[XP,14,34,'#6a9c2c',.36]];mo(XP,-18,8,50,30);p(monte_de_lama(90,14,79),XP-6,17,False)
    # marco: a carroça da coleta
    XC=690;sombra_larga(c,XC,14,80,8);p(carroca(4911),XC,14);mo(XC,-16,16,120,46);mo(XC+20,-30,10,80,40);p(monte_de_lama(150,18,81),XC-6,18,False);p(bloco_(24,15,5),XC+92,17)
    # marco: o vigia da quarentena
    XE=900;p(espantalho(4921),XE,12);c.LZ+=[[XE+1,12-118+28,15,'#a8c840']];p(monte_de_lama(80,16,83),XE,15,False);p(cerca(96,85),XE-70,11);p(cerca(110,87),XE+84,12);c.FG.append([XE+44,-20,.0,'g',0]) if 0 else None
    # a segunda rua: casa grande e a árvore dos sacos
    sombra_larga(c,1130,12,110,8);p(casa_empesteada(146,4931,0,CD.T_AZU),1130,10);p(monte_de_lama(170,20,89),1124,15,False);sombra_larga(c,1322,12,78,8);p(casa_empesteada(94,4933,1,CD.T_OCR,-3.0),1322,11);p(cerca(70,91),1236,14);mo(1290,-8,8)
    XA=1486;p(ad(170,200,93,12),XA,10);p(monte_de_lama(130,20,95),XA,14,False)
    for x,h,s_ in ((XA-46,72,3),(XA+30,92,5),(XA+62,64,7)):
        k=corrente(h-34,P_FERR[[0,2,4,6]]);o=vazio(26,h);cola(o,k,9,0);YY,XX=np.mgrid[0:h,0:26].astype(float);m_=(((XX-13)/9.5)**2+((YY-h+18)/17.)**2<1);o[m_]=tinta(np.clip(.60-.03*(XX-13)-.016*(YY-h+18)+(fbm(26,h,6,9,s_,3)-.5)*.5-.3*(np.abs((YY+XX*.4)%9-1)<1),.04,.97),pal('26231a 474230 6a6448 8e8764 b0a984 d0caa6'),.14)[m_];g.pendura(contorna(o,'14140c'),x,-150,[0,h,2.6,4,0])
    mo(XA,-50,14,120,60)
    # a igreja em ruína no fim da rua
    from cursed import ruina_gotica
    XR=1730;sombra_larga(c,XR,13,90,8);p(doente(ruina_gotica(4941,P_PED2),(1.,1.,.8),(4,6,0),.8),XR,13);p(monte_de_lama(150,20,97),XR,17,False);braseiro(c,XR-104,14,'g',.8,50,cor=lambda a:troca(a,P_FERR,.02,.95));braseiro(c,XR+110,14,'g',.8,50,cor=lambda a:troca(a,P_FERR,.02,.95));p(ad(130,160,99,-8),1916,9);p(cerca(90,101),1960,12)
    c.op('v',[[XR-104,-34,60,14,'#7a8a3a',6,12,5],[XR+110,-34,60,14,'#7a8a3a',6,13,5],[196,-104,50,10,'#6a6834',5,10,4]])
    c.fecha();pontas_(c,1,g2);c.fecha();c.im['plano']=c.plano;c.fixo('chao',c.terra,-MARGEM,-BARRA);pocas_de_pus(c,[(330,122,58,11),(596,64,42,8),(840,130,62,12),(1060,78,46,9),(1420,126,60,11),(1620,70,44,8),(1880,118,56,11)],4865)
    c.manchas(-40,210,'fff4a0',.12,14,4867,64,.56,1);c.manchas(4,168,'1c1c0c',.24,-20,4869,64,.55,0);gc=c.grupo();MT=pal('24240f 3c3c1a 5c5a28 827c3c a8a058');tu=[junco(8+i*3,4880+i,MT,P_MAD[2:6] if i==3 else None,7,15) for i in range(4)];crista(c,gc,yb,cr,tu,4883,(7,16));ordena(c,gc,g,g2);c.quadros(MQ)
    miudos(c,4885,pal('26260f 40401c 605e2a 86803e a89e5a'),yb,lambda x:x<2300,n=80,alto=18,alt=(3,11),dens=.9,desvio=2.4);c.op('h',c.FG);c.op('l',c.LZ);[c.op('e','bolha',pr,y,['#66a030','#c8ec7c','#2c541a','#f4ffd0'],0) for pr,y in ((3.1,0),(4.7,0))]
    g3=lambda w,h,s_:troca(ad(w,h,s_,8,3),ESC,0,1);c.camada('rodape',rodape(1700,4875,ESC,dens=.9,extra=[(troca(cerca(120,3),ESC,0,1),240,6),(g3(56,44,5),340,8),(troca(cerca(140,7),ESC,0,1),980,6),(troca(carroca(9),ESC,0,1)[34:],1420,8)]),1.2,142,frente=True)
    alt=vazio(REP,90)
    for x,k in ((60,1),(620,-1),(1060,1)):t=vazio(240,90);galhos(t,0 if k>0 else 239,2,.20 if k>0 else 2.94,64,3.2,ESC,4890+x,4,.55);cola(alt,t,x,0,True)
    c.camada('alto',alt,1.15,topo=True,frente=True);c.nevoa(1.05,4,174,'d8d070',.15,16,4888,frente=True);c.nevoa(1.0,-84,130,'e8e08c',.18,10,4889,frente=True);c.solta('folha',26,[('8c8040','5c5628'),('6e6632','3e3a1c')],-110,152);c.solta('poeira',60,['e8f060','b4c83c','fbffb0'],-110,150);c.op('e','bando',17,-98,'#1c1c0e',10)
    c.sons=[['rio',620,300,.35],['rio',1760,300,.35],['fogo',XR-104,130,.4],['fogo',XR+110,130,.4],['fogo',2084,130,.4],['vento',1024,1400,.5]];return CE.enxuga(c)
def bloco_(w,h,s,gi=0):return contorna(bloco(w,h,s,P_PED2[1:],gi),'12130e')
def colmeia(w,h,seed,furos=9,aceso=1.):
    """torre de barro mastigado: gomos empilhados, favos abertos com o lodo aceso por dentro e o pus que escorre. Devolve a peça e os furos"""
    yy,xx=np.mgrid[0:h,0:w].astype(float);cx=(w-1)/2.;v=yy/h;r=random.Random(seed);l=(w*.47)*(.30+.72*v**.72)*(1+.10*np.sin(v*19+seed)+.05*np.sin(v*41));wob=5*np.sin(v*6+seed);X=xx-cx-wob;m=(np.abs(X)<l+(fbm(w,h,9,9,seed+1,2)-.5)*7)&(yy>3)
    z=np.sqrt(np.clip(1-(X/np.maximum(1,l))**2,0,1))*26+4.2*np.abs(np.sin(v*19*.5+seed))+(fbm(w,h,11,8,seed+2,3)-.5)*9;F=[]
    for k in range(furos):
        y=h*(.14+.72*(k+.5)/furos+r.uniform(-.03,.03));L=float(l[int(min(h-1,y)),0]);x=cx+wob[int(min(h-1,y)),0]+r.uniform(-.62,.62)*L;R=r.uniform(4,8)*(.7+.5*y/h);d=np.hypot((xx-x),(yy-y)*1.12);z=np.where(d<R*1.7,z-(1-np.clip((d-R)/(R*.7),0,1))*14,z);F.append((int(x),int(y),R))
    o=BQ.relevo(z,m,P_CARNE,seed+3,forca=.9,grao=.18,ao=.05)
    for x,y,R in F:
        d=np.hypot(xx-x,(yy-y)*1.12);f=(d<R)&m;t=np.clip(.16+.74*aceso*(1-d/R)+.2*(yy-y)/R,.02,.99);o[f]=tinta(t,P_PUS,.25)[f];b=(d>=R)&(d<R+1.6)&m;o[b,:3]=np.where((yy<y)[b][:,None],P_CARNE[1],P_CARNE[6])
        n=r.randrange(5,int(8+R*3));g_=(np.abs(xx-x-1.6*np.sin(yy*.3))<1.5-(yy-y-R)/n*.9)&(yy>y+R-1)&(yy<y+R+n)&m;o[g_]=tinta(np.clip(.78-.06*(xx-x),.05,.97),P_PUS,.1)[g_]
    return BQ.pe_solto(contorna(o,'14100a'),seed+5,7),F
def casulo(h,seed):
    """ovo de mosca: pele de cera fina, veias e a larva escura enrolada dentro, clara só onde a luz atravessa"""
    w=int(h*.74);W=w+4;H=h+4;yy,xx=np.mgrid[0:H,0:W].astype(float);X=(xx-W/2+.5)/(w/2.);Y=(yy-H/2)/(h/2.);m=X*X*(1+.25*Y)+Y*Y<1;d=np.sqrt(np.clip(1-X*X-Y*Y,0,1));t=.20+.46*d-.22*X-.20*Y+(fbm(W,H,6,6,seed,3)-.5)*.30;t=t+.10*(np.abs(np.sin(X*5+Y*2.4+seed))>.95);o=vazio(W,H);o[m]=tinta(np.clip(t,.04,.93),P_LARVA,.16)[m]
    # a larva: um C que engorda para a cabeça, com gomos
    a=np.arctan2(Y-.08,X-.06);R=np.hypot(X-.06,Y-.08);k=(a+2.5)/4.2;l=m&(k>0)&(k<1)&(np.abs(R-.44)<.08+.10*np.clip(k,0,1));g=((k*9)%1)<.22;q=.62-.16*g;o[l,:3]=np.clip(o[l,:3]*q[l][:,None]+np.array([22,14,0]),0,255).astype(np.uint8);z=m&(((X+.36)/.13)**2+((Y+.50)/.10)**2<1);o[z,:3]=P_LARVA[6];return contorna(o,'221e0c')
def ninhada(w,h,seed,n=9):
    """casulos grudados uns nos outros, dos pequenos da beira aos grandes do meio"""
    o=vazio(w,h);r=random.Random(seed);L=[]
    for i in range(n):u=(i+.5)/n;a=math.sin(math.pi*u);L.append((r.random()*.4+.6*(1-a),u*w+r.uniform(-4,4),int((h-6)*(.34+.62*a*r.uniform(.8,1)))))
    for q,x,a in sorted(L):base(o,casulo(max(10,a),seed+int(x)),int(np.clip(x,8,w-9)),h-int((1-q)*3))
    return o
def rainha_morta(seed):
    """a carapaça da mosca-mãe, do tamanho de uma casa, tombada de lado: o abdome em gomos aberto, a cabeça de olhos fundos e a asa rasgada"""
    W,H=300,132;o=vazio(W,H);yy,xx=np.mgrid[0:H,0:W].astype(float)
    # asa rasgada, atrás
    a=vazio(W,H);u=(xx-150)*.86+(yy-70)*.5;v=-(xx-150)*.5+(yy-70)*.86;m=((u+66)/84.)**2+((v+30)/27.)**2<1;m&=~((fbm(W,H,14,14,seed+1,3)>.62)&(xx<140));ve=(np.abs(((np.arctan2(v+22,u-10))*7)%1-.5)>.44);t=.52+(fbm(W,H,30,20,seed+2,3)-.5)*.4+.22*ve;a[m]=tinta(np.clip(t,.05,.97),pal('3a3a1e 5c5c30 80804a a4a468 c8c890 e6e6bc'),.16)[m];b=(bay(H,W)>.72)&m&~ve;a[b]=0;cola(o,contorna(a,'1c1c10')[:H,:W],0,0)
    P=pal('08080a 121418 1e2426 2c3838 3e504a 58705c 84986c bcc890')
    # abdome: gomos com a borda acesa, um deles aberto com os casulos dentro
    for k in range(6):
        x=214-k*21;r_=46-abs(k-1.6)*6.2;y=H-r_*.86;m=((xx-x)/(r_*.62))**2+((yy-y)/r_)**2<1;d=np.sqrt(np.clip(1-((xx-x)/(r_*.62))**2-((yy-y)/r_)**2,0,1));t=.14+.56*d-.10*(xx-x)/r_+.26*((((xx-x)/(r_*.62))<-.52))+(fbm(W,H,8,10,seed+5+k,3)-.5)*.34;c=vazio(W,H);c[m]=tinta(np.clip(t,.03,.97),P,.14)[m];cola(o,contorna(c,'0a0a08')[:H,:W],0,0)
    f=quebra(((xx-190)/26.)**2+((yy-H+40)/25.)**2<1,seed+9,4,9)&(o[...,3]>0);o[f,:3]=pal('14140a')[0];n=ninhada(60,40,seed+11,7);t=vazio(W,H);cola(t,n,161,H-58);z=f&(t[...,3]>0);o[z]=t[z];e=nd.binary_dilation(f,iterations=2)&~f&(o[...,3]>0);o[e,:3]=P[6]
    # tórax e cabeça
    for x,y,rx,ry,s_ in ((96,H-36,34,34,31),(52,H-29,27,27,33)):m=((xx-x)/rx)**2+((yy-y)/ry)**2<1;d=np.sqrt(np.clip(1-((xx-x)/rx)**2-((yy-y)/ry)**2,0,1));t=.12+.58*d-.14*(xx-x)/rx-.10*(yy-y)/ry+(fbm(W,H,7,7,seed+s_,3)-.5)*.36;c=vazio(W,H);c[m]=tinta(np.clip(t,.03,.97),P,.14)[m];cola(o,contorna(c,'0a0a08')[:H,:W],0,0)
    for x,y,rx,ry in ((38,H-38,12,15),(64,H-41,9,12)):m=((xx-x)/rx)**2+((yy-y)/ry)**2<1;fa=((np.floor((xx+(np.floor(yy/3)%2)*1.5)/3)+np.floor(yy/3))%3);t=.30+.26*(1-((xx-x)/rx)**2-((yy-y)/ry)**2)-.16*(xx-x)/rx+.10*fa;o[m]=tinta(np.clip(t,.05,.97),pal('240a08 4a1410 7a221a a83c26 d06a34 f0a858'),.10)[m];b=nd.binary_dilation(m,iterations=1)&~m;o[b,:3]=P[0]
    tubo(o,[(34,H-16,4.6),(22,H-9,3.6),(12,H-3,2.0)],P,seed+41,casca=.3,fios=2)
    for x0,x1,x2,y1 in ((84,66,58,52),(104,98,112,46),(124,136,150,56)):tubo(o,[(x0,H-40,4.),(x1,H-y1-30,3.2),(x2,H-26,2.4),(x2+5,H,1.2)],P,seed+x0,casca=.4,fios=2)
    return contorna(o,'0a0a08')
def plague2():
    from vorgath import sombra_larga,longe_no_ar
    import dino as DN
    c=Palco('plague2','3e4a1c','070805');c.vaos=[];p=pe_no_chao(c);REP=1408;AR='6a7a34'
    c.camada('ceu',CE.firmamento('0e120a 1a2210 2c3816 445220 607030 849244 a8b45c ccd482 e8ecb4',5823,1.20,.05),.03,-292);c.camada('nuvens',CE.corre_nuvem(1024,110,5825,pal('1c2410 303c1a 4a5826 687638 8c9a50 b4be74'),6,(240,420),(36,64),luz=(.1,.95)),.05,-216,6.0)
    r=random.Random(5829);m=vazio(1024,170)
    for x,w,h,s in ((90,60,120,3),(270,44,88,5),(420,70,146,7),(600,48,96,9),(770,66,134,11),(940,46,92,13)):base(m,nevoa(colmeia(w,h,s,6,.9)[0],AR,.62),x,168,True)
    c.camada('torres',indexa(m,24),.16,-150);c.nevoa(.24,-90,74,'c4d06a',.34,5,5833);m=vazio(REP,200)
    for x,h,i in ((70,160,8),(340,140,-8),(560,176,10),(800,150,-8),(1040,170,8),(1300,150,-8)):base(m,nevoa(arvore_doente(h,h,5860+x,i,3,pus=0),AR,.44),x,199,True)
    for x,w,h,s in ((210,64,110,21),(690,74,128,23),(1180,66,116,25)):base(m,nevoa(colmeia(w,h,s,7,1.)[0],AR,.40),x,199,True)
    c.camada('mata',indexa(m,44),.42,-182);c.nevoa(.5,-64,60,'c0cc60',.28,-5,5837)
    pe=chao_de_lama(c,5851,.30,pal('10120c 1e2216 323826 4a5038 646a4c 80845f 9e9e78 bcba96'),pal('16180c 262a16 383e22 4e5430 666c40 808652 9ca068 b8ba84'),PASSA(-1,88,50)+FIM(86));T=c.terra;os_=[troca(recorta(peca('dead_Bones_shadow1_%d'%k)),P_OSSO2[1:],0,1) for k in (1,2,5)]+[caveira(P_OSSO2[:6],0),caveira(P_OSSO2[:6],1)];os_=[contorna(a,'22240f')[:int(a.shape[0]*k)] for a,k in zip(os_,(.8,.7,.8,.62,.8))];CE.espalha(c,~pe,os_,5857,20,(18,166));corte(T,172+BARRA,P_PED2[:6],'070805',5846);longe_no_ar(T,'7c8a3c',.34);CE.sombra_da_frente(T,-BARRA,.32)
    ad=lambda w,h,s_,i=0,pr=4:arvore_doente(w,h,s_,i,pr);CO=lambda w,h,s,f=9:colmeia(w,h,s,f)
    rio,yb,cr=rio_de_veneno(c,[(-144,-40),(120,-40),(360,-48),(560,-44),(760,-36),(960,-44),(1160,-50),(1360,-46),(1560,-38),(1760,-44),(1980,-50),(2192,-46)],[(-144,-7),(120,-5),(360,5),(560,1),(760,-9),(960,1),(1160,6),(1360,3),(1560,-7),(1760,1),(1980,5),(2192,0)],8801,[(760,70,-52),(1560,70,-52)],
        pedras=((-40,-20,8),(180,-18,8),(330,-14,9),(520,-22,8),(920,-20,8),(1120,-16,9),(1320,-24,7),(1720,-20,8),(1900,-16,9),(2040,-24,8)),longe=[(nevoa(monte_de_lama(150,26,61),AR,.2),60,-2,None),(nevoa(ad(90,96,63,-6,3),AR,.24),240,2,None),(nevoa(ninhada(70,34,65,7),AR,.2),560,2,None),(nevoa(ad(84,86,67,6,3),AR,.24),940,2,None),(nevoa(ninhada(80,38,69,8),AR,.2),1420,2,None),(nevoa(monte_de_lama(160,26,71),AR,.2),1720,-2,None),(nevoa(ad(94,100,73,6,3),AR,.24),1900,2,None)],ceu_='c4cc78 8c9c48 5a7030 304a1c 18280e',mist='1c300c')
    CE.luz_na_crista(c,yb,'dce884',.40);g=c.grupo();g2=c.grupo();MQ=[];mo=lambda x,dy,n=9,w=56,h=36:MQ.append((moscas(n,w,h,10,int(x)),10,x,dy,10));LB=lambda x,dy,a,F,w:[c.LZ.append([x-w//2+fx,dy-a.shape[0]+fy,int(R*2.4),'#c4ae1c']) for fx,fy,R in F[::2]]
    # marco: a colmeia-mãe, de onde o pus cai no charco
    XK=250;a,F=CO(150,220,5901,12);sombra_larga(c,XK,14,100,9);p(a,XK,14);LB(XK,14,a,F,a.shape[1]);p(ninhada(96,44,5903,8),XK-92,16);p(ninhada(74,34,5905,6),XK+88,17);c.LZ+=[[XK-92,-6,40,'#8a7e24'],[XK+88,-2,34,'#8a7e24']];mo(XK,-60,18,150,70);mo(XK-60,-20,10,90,44);p(ad(140,176,75,10),70,9)
    PUSQ=pal('5a4a0c 8e7a10 c4ae1c ecd83c fbf08a fffcd8')
    # os casulos do caminho
    p(ad(130,160,77,-10),470,9);p(ninhada(110,40,5907,9),560,15);c.LZ.append([560,-4,40,'#8a7e24']);p(ad(110,130,79,8),660,8)
    # marco: a mosca-mãe morta
    XM=880;sombra_larga(c,XM,16,160,10);p(rainha_morta(5911),XM,16);c.LZ+=[[XM+40,-22,44,'#a8922c'],[XM-100,-20,22,'#a04a24']];mo(XM,-40,20,200,70);mo(XM+50,-18,12,90,40);p(monte_de_lama(220,20,81),XM-10,21,False)
    # marco: a ossada com casulos
    XO=1330;co=doente(DN.costelas(6,124,5921,30),(1.,1.,.76),(2,4,-4),.8);sombra_larga(c,XO,14,130,9);p(co,XO,13);p(ninhada(130,48,5923,10),XO-16,17);c.LZ+=[[XO-16,-8,50,'#8a7e24']];mo(XO,-34,14,140,56);p(monte_de_lama(180,20,83),XO,20,False)
    a,F=CO(96,160,5931,8);p(a,1120,12);LB(1120,12,a,F,a.shape[1]);a,F=CO(120,190,5933,10);p(a,1680,13);LB(1680,13,a,F,a.shape[1]);p(ninhada(84,38,5935,7),1600,16);p(ninhada(70,30,5937,6),1764,17);c.LZ+=[[1600,-4,34,'#8a7e24'],[1764,0,30,'#8a7e24']];mo(1680,-60,14,120,60)
    p(ad(140,180,85,-12),1880,9);p(ninhada(90,40,5939,8),1950,15);c.LZ.append([1950,-4,34,'#8a7e24'])
    for x,h in ((60,60),(470,80),(690,52),(1010,70),(1240,58),(1500,84),(1850,70)):
        o=vazio(30,h+34);tubo(o,[(15,0,1.0),(14,h,1.4)],pal('5c5c30 a4a468 e6e6bc'),h,casca=.2,fios=1);b=casulo(30,h);cola(o,b,2,h);g.pendura(o,x,-170,[0,o.shape[0],3.2,4,0]);c.LZ.append([x,-170+h+16,20,'#8a7e24'])
    c.fecha();pontas_(c,-1,g2);c.fecha();barreira(c,c.grupo(),[(CO(110,170,5951,8)[0],2140,34,None),(ninhada(100,46,5953,8),2110,72,None),(CO(90,120,5955,6)[0],2164,118,None),(monte_de_lama(150,40,91),2130,150,None),(ninhada(90,44,5957,7),2166,176,None)])
    c.im['plano']=c.plano;c.fixo('chao',c.terra,-MARGEM,-BARRA);pocas_de_pus(c,[(160,120,58,11),(420,74,46,9),(700,128,64,12),(1010,76,44,8),(1240,124,60,12),(1500,70,42,8),(1760,122,62,12),(1960,80,40,8)],5865)
    c.manchas(-40,210,'e8f080',.11,12,5867,64,.56,1);c.manchas(4,168,'0c1006',.26,-18,5869,64,.55,0);gc=c.grupo();MT=pal('1a200c 2e3816 4a5624 6c7a38 94a254');tu=[junco(9+i*3,5880+i,MT,P_MAD[2:6] if i>1 else None,7,15) for i in range(4)];crista(c,gc,yb,cr,tu,5883,(6,14));ordena(c,gc,g,g2);c.quadros(MQ)
    miudos(c,5885,pal('1a200c 2c3616 48542a 687640 8c9a58'),yb,lambda x:x<2060,n=90,alto=18,alt=(3,12),dens=.9,desvio=2.4);c.op('h',c.FG);c.op('l',c.LZ);[c.op('e','bolha',pr,y,['#66a030','#c8ec7c','#2c541a','#f4ffd0'],0) for pr,y in ((2.1,0),(3.1,0),(4.7,0))]
    c.camada('rodape',rodape(1700,5875,ESC,dens=1.0,extra=[(troca(ninhada(130,40,3,8),ESC,0,1),260,6),(troca(CO(50,60,5,4)[0],ESC,0,1),380,8),(troca(ninhada(150,36,7,9),ESC,0,1),980,6),(troca(CO(44,52,9,4)[0],ESC,0,1),1440,8)]),1.2,142,frente=True)
    alt=vazio(REP,96)
    for x,k in ((20,1),(560,-1),(980,1)):t=vazio(240,96);galhos(t,0 if k>0 else 239,2,.20 if k>0 else 2.94,64,3.2,ESC,5890+x,4,.55);cola(alt,t,x,0,True);cola(alt,teia(90,60,5893+x,'8c9a58','4a5624') if k>0 else vira(teia(90,60,5893+x,'8c9a58','4a5624')),x+(30 if k>0 else 120),8,True)
    c.camada('alto',alt,1.15,topo=True,frente=True);c.nevoa(1.05,4,174,'b4c458',.16,14,5888,frente=True);c.nevoa(1.0,-84,130,'c4d06a',.20,9,5889,frente=True);c.solta('vagalume',22,['ecd83c','c8ec7c'],-100,140);c.solta('poeira',60,['e8f060','b4c83c','fbffb0'],-110,150);c.op('e','bando',17,-98,'#10140a',10)
    c.sons=[['rio',340,320,.4],['rio',1120,320,.4],['rio',1950,330,.4],['fogo',-37,130,.35],['vento',1024,1400,.45]];return CE.enxuga(c)
if __name__=='__main__':roda_vivo('plague',[plague1,plague2],'Arte dos dois trechos de Plague: vila empesteada e ninho das moscas, desenhados aqui.')
