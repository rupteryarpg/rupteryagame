# Mundo de Gosma (quest do nível 10, 24/12/2026): tudo aqui já foi engolido uma vez. 1: a boca do esgoto, onde a gosma cai de um cano partido para cá.
# 2: o campo das bolhas, com o que a gosma engoliu parado lá dentro. 3: a sala do Rei Gosma, em volta da coroa afundada.
from mundos import *
G=pal('04120c 0a2a1a 124a28 1e7034 3c9a3c 74c444 b4e858 ecfca0')           # a gosma: do fundo ao brilho
GA=pal('06121c 0c2c3c 14505c 1e7c7c 3cac98 7cd8b0 c0f4cc f4fff0')          # a gosma fria, azulada
PM=pal('10181a 1c2a2a 2e4240 45605a 5f7e72 80a08c a6c0a4 ccdcbc')          # pedra molhada
TIJ=pal('141a1c 24302e 3a4a42 55685a 748a72 98aa8a c0ccaa e0e8c8')
FER=pal('0e0c10 221a1c 40302c 684a38 946a48 bc9260 dcc08c')
CEU=firmamento('04100e 08201c 0e3428 175038 2a7444 54984c 90bc58 c8dc7c',5,.92,.05,1024,292)
def geleia(b,p,seed,forte=1.,bolhas=10,m=None):
    """pinta um Barro como gosma: corpo escuro no meio e aceso na beira de baixo, brilho branco em cima e bolhas presas"""
    p=np.concatenate([p,p[-1:]]) if len(p)<8 else p;o=b.pinta(p[:7],seed,amb=.24,dif=.58,mancha=.10,grao=.02,cav=.10,limpo=5,suave=1.6,contorno=False,pont=0,alcance=10);al=o[...,3]>0;h,w=al.shape
    d=nd.distance_transform_edt(np.pad(al,1))[1:-1,1:-1];yy,xx=grade(w,h);G_=np.gradient(nd.gaussian_filter(b.Z*(b.Z>-50),2.))
    z=al&(d<4.5)&(np.roll(al,5,0)&~np.roll(al,-6,0)|(d<2.2)&(yy>h*.35));o[z,:3]=p[5]                                                          # a luz atravessa a beira fina
    hl=al&(b.t>.80)&(d>3);hl=nd.binary_opening(hl,iterations=1);o[hl,:3]=p[7]
    r=random.Random(seed+3);ys,xs=np.where(al&(d>8))
    for _ in range(bolhas if len(ys) else 0):
        k=r.randrange(len(ys));x,y=xs[k],ys[k];R=r.choice((2.3,2.3,3.3,4.4,5.4));q=np.hypot(xx-x,yy-y);z=(q<R)&al;o[z,:3]=p[2 if R>4 else 3];z=(q<R)&(q>=R-1.05)&al;o[z,:3]=p[5];z=(q<R-1.05)&(xx-x+yy-y<-R*.55)&al;o[z,:3]=p[7]
    return contorna(o,'%02x%02x%02x'%tuple((p[0]*.8).astype(int)))
def roi_o_pe(o,p,seed):
    """o pé não é uma linha: cada trecho para num ponto, e perde o brilho"""
    h_,w_=o.shape[:2];n=ruido(w_,1,9,1,seed+9)[0]*3+ruido(w_,1,3,1,seed+11)[0]*2
    for x in range(w_):
        ys=np.where(o[:,x,3]>0)[0]
        if len(ys) and ys[-1]>h_-9:y=ys[-1]+1-int(round(n[x]));o[y:,x]=0;o[max(0,y-5):y,x,:3]=p[2 if y-3>ys[0] else 1];o[max(0,y-2):y,x,:3]=p[1]
    return o
def monte_de_gosma(w,h,seed,p=G,pontas=4,bolhas=8):
    """monte que escorre: massas que se fundem, línguas que descem pelo pé e fios que sobem e pendem de volta"""
    r=random.Random(seed);M=int(w*.12)+12;W,H=w+M*2,h+16;b=Barro(W,H);t=[];n=4+w//50
    for i in range(n):
        u=(i+.5)/n;a=math.sin(math.pi*u)**.8*r.uniform(.72,1.);R=w/n*r.uniform(.8,1.05);x=min(W-M-R*.8,max(M+R*.8,M+w*u));b.bola(x,H-h*a*.30,R,h*a*.62+4,rz=15,k=12);t.append((x,H-h*a*.88))
    for i in range(pontas+w//60):x=M+w*(i+.5+r.uniform(-.3,.3))/(pontas+w//60);b.bola(x,H-3,w*.045+6,r.uniform(5,9),rz=7,k=8)
    if h>=40:
        for (x0,y0),(x1,y1) in zip(t,t[1:]):                                 # fios grossos que ligam um alto ao outro
            if r.random()<.55:b.tubo([(x0,y0+3,4.5),((x0+x1)/2,min(y0,y1)-r.uniform(2,9),2.4),(x1,y1+3,4.5)],k=5,z=5)
        for x,y in t:                                                        # dobra que escorre pela frente
            if r.random()<.8:l=r.uniform(.3,.62)*h;b.tubo([(x-4,y+5,5.),(x+r.uniform(-5,5),y+l*.6,4.),(x+r.uniform(-6,6),y+l,6.4)],z=11,k=4)
    return roi_o_pe(recorta(geleia(b,p,seed,bolhas=bolhas)[:H-3]),p,seed)
def fio_de_gosma(h,seed,p=G,larg=9.):
    """coluna de gosma que liga o chão ao alto, fina no meio, com um nó que desce"""
    r=random.Random(seed);W=int(larg*5+16);b=Barro(W,h+4);c=W/2;b.tubo([(c+r.uniform(-4,4),-4,larg*1.7),(c+2,h*.22,larg*.62),(c-3,h*.55,larg*.42),(c+1,h*.80,larg*.80),(c,h+4,larg*2.1)],ach=.9)
    b.bola(c-1,h*r.uniform(.36,.5),larg*.9,larg*1.2,rz=larg,k=6);b.bola(c,h+3,larg*2.4,larg*.9,rz=8,k=8);return recorta(geleia(b,p,seed,bolhas=4))
def bolha(R,seed,dentro=None,p=G,n=1):
    """bolha grande com uma coisa presa: a parede é um fio, o miolo tinge o que está dentro. Devolve um quadro"""
    M=int(R)+4;o=vazio(M*2,M*2);yy,xx=grade(M*2,M*2);x,y=xx-M+.5,yy-M+.5;d=np.hypot(x,y*1.03)/R;m=d<1;t=.30+.34*np.clip((d-.62)/.38,0,1)**1.6-.20*(x+y)/R*.5*(d<.9);k=np.clip(t*6.4,1,5).astype(int);k=limpa(k,5)
    o[m,:3]=p[k[m]];o[m,3]=255
    if dentro is not None:
        a=dentro.copy();a[...,:3]=(a[...,:3]*.62+p[4]*.38).astype(np.uint8);u=vazio(M*2,M*2);cola(u,a,M-a.shape[1]//2,M-a.shape[0]//2+2);z=(u[...,3]>0)&(d<.93);e=nd.binary_dilation(z)&~z&m;o[e,:3]=p[1];o[z,:3]=u[z,:3]
    z=(np.abs(d-.955)<1.1/R)&m;o[z,:3]=p[6];z=m&(d>.80)&(d<.90)&(x<0)&(y<0)&(np.abs(x-y)<R*.62);o[z,:3]=p[7];z=np.hypot(x-R*.42,y-R*.48)<R*.09;o[z,:3]=p[6];return recorta(contorna(o,'%02x%02x%02x'%tuple((p[0]*.8).astype(int))))
def cano(seed=5,W=170,H=150):
    """boca de esgoto do outro mundo: anel de aduelas saindo de uma parede quebrada, com o fundo escuro. Devolve (peça, x e y do lábio)"""
    m=silhueta(W,H,lambda u:(.70+.24*math.sin(u*5+1)) if .04<u<.96 else .4,seed,5,14);o=vazio(W,H);a,_=K.muro_de_pedra(W,H,seed) if hasattr(K,'muro_de_pedra') else (rocha(m,seed,PM,17,.62,volume=.4,musgo=G[3:7]),0);o=a;yy,xx=grade(W,H);cx,cy,R=W*.52,H*.50,40.
    d=np.hypot(xx-cx,(yy-cy)*1.02);an=np.arctan2(yy-cy,xx-cx);anel_=(d<R+13)&(d>=R);j=(np.abs(((an/6.283*16)%1)-.5)>.455);t=.62-.22*((xx-cx)+(yy-cy))/R*.6+(ruido(W,H,7,7,seed+3)-.5)*.3-.34*j-.18*(d>R+11);o[anel_]=tinta(np.clip(t,.04,.97),TIJ,.1)[anel_]
    b=(np.abs(d-R)<1)|(np.abs(d-R-13)<1);o[b&(o[...,3]>0)]=[*TIJ[0],255];z=d<R;t=.10+.34*np.clip((d-R*.45)/(R*.55),0,1)*(yy>cy-10)+.10*((an*7+d*.3).astype(int)%2==0);o[z]=tinta(np.clip(t,.02,.9),PM[:6],.1)[z]
    for k in range(-2,3):                                                    # grade de ferro, com duas barras arrancadas
        if k in (0,1):z=(np.abs(xx-cx-k*15)<2.2)&(d<R)&(yy<cy-R*.55+k*7)
        else:z=(np.abs(xx-cx-k*15)<2.2)&(d<R)
        o[z]=tinta(np.clip(.66-.16*(xx-cx-k*15),.05,.95),FER,.0)[z];e=nd.binary_dilation(z)&~z&(d<R);o[e,:3]=PM[0]
    return o,cx,cy+R*.80
def jorro(w,h,seed,p=G,n=8):
    """a gosma que cai do cano: grossa e lenta, em n quadros"""
    return queda(w,h,seed,p,n,3.,8,1.25,(4.6,40),1,1.3)
def poca_de_gosma(c,seed,L,p=G):
    """gosma no chão: lisa, com a beira acesa, um brilho comprido e bolhas"""
    T=c.terra;m=manchas_no_chao(T,seed,L);m=nd.median_filter(m,5);H,W=m.shape;d=nd.distance_transform_edt(m);yy,xx=grade(W,H);t=.46+(fbm(W,H,40,9,seed+1,3)-.5)*.5-.10*np.clip(d/10,0,1);k=limpa(np.clip(t*6,1,4).astype(int),5);T[m,:3]=p[k[m]]
    s=nd.binary_dilation(m,iterations=2)&~m&(T[...,3]>0);T[s,:3]=(T[s,:3]*.55).astype(np.uint8);b=m&(d<1.6);T[b,:3]=p[5];z=m&(d>=1.6)&(d<2.8);T[z,:3]=p[2];z=m&(np.roll(m,3,0))&(~np.roll(m,5,0));T[z,:3]=p[6]
    h=m&(d>5)&(fbm(W,H,34,4,seed+4,2)>.66);T[h,:3]=p[6];r=random.Random(seed);ys,xs=np.where(m&(d>5))
    for _ in range(len(L)*5 if len(ys) else 0):
        q=r.randrange(len(ys));x,y=xs[q],ys[q];R=r.choice((1.5,2.4,3.4));e=np.hypot(xx[max(0,y-6):y+7,max(0,x-6):x+7]-x,(yy[max(0,y-6):y+7,max(0,x-6):x+7]-y)*1.5);J=T[max(0,y-6):y+7,max(0,x-6):x+7];J[(e<R)][:]=0;z=e<R;J[z,:3]=p[5];z=np.abs(e-R)<.7;J[z,:3]=p[6];J[(e<.8),:3]=p[7]
    return m
def ponte_de_gosma(w,h,seed,p=G):
    """arco de gosma entre dois montes, com pingos que pendem dele"""
    r=random.Random(seed);b=Barro(w+20,h+14);C=[(8,h+14,17),(w*.10,h*.55,11),(w*.32,10,7.5),(w*.62,12,8.),(w*.92,h*.5,11),(w+12,h+14,18)];b.tubo(C,ach=.9)
    for k in range(6):u=.2+.11*k+r.uniform(-.02,.02);y=10+abs(u-.48)**2*h*2.4;l=r.uniform(.14,.42)*h;x=w*u;b.tubo([(x,y,5.),(x+1,y+l*.6,2.),(x,y+l,3.6)],k=4,ach=.9);b.bola(x,y+l,3.8,5,rz=4,k=2)
    return recorta(geleia(b,p,seed,bolhas=3)[:h+13])
def longe_(seed,cor_,f,lar=1024,L=()):
    """montes redondos ao longe, um atrás do outro, com fios de gosma entre eles"""
    o=vazio(lar,210)
    for k,(x,w,h) in enumerate(L):base(o,indexa(nevoa(ponte_de_gosma(w,h,seed+k*3,GA if k%3==2 else G) if w>240 else monte_de_gosma(w,h,seed+k*3,GA if k%3==2 else G,0,6),cor_,f),16),x,212,True)
    return o
def coroa_afundada(seed=7,W=280,H=150):
    """a coroa de um rei gigante, tombada e meio engolida: aro de ouro com pedras, cinco pontas (uma partida) e a gosma que escorre por cima"""
    OU=pal('2a1406 5a300c 96601a d09a34 f0c85c fcea9c fffbe0');b=Barro(W,H);cx,cy=W/2,H-34;yy,xx=b.yy,b.xx;an=-.10;X=(xx-cx)*math.cos(an)+(yy-cy)*math.sin(an);Y=-(xx-cx)*math.sin(an)+(yy-cy)*math.cos(an);u=X/118.
    curva_=14*(1-np.clip(np.abs(u),0,1)**2);aro=(np.abs(u)<1)&(Y>-30+curva_)&(Y<34+curva_);b.une(30*np.sqrt(np.clip(1-u*u,0,1)),aro)
    for i,x in enumerate((-96,-50,0,50,96)):
        alto=(56,78,92,78,30)[i];l=22;v=x/118.;c0=14*(1-v*v);y0=-28+c0;f=np.clip((y0-Y)/alto,0,1);m=(np.abs(X-x*(1+.10*f))<l*(1-f)**.8+1.5)&(Y<=y0+2)&(Y>y0-alto);
        if i==4:m&=Y>y0-alto+6+6*np.abs(((X*.5)%6)-3)/3
        b.une(30*math.sqrt(1-v*v)+2-6*np.abs(X-x)/l,m)
        if i<4:b.bola(cx+(x*1.10)*math.cos(an)-(y0-alto)*math.sin(an),cy+(x*1.10)*math.sin(an)+(y0-alto)*math.cos(an),7,7,rz=8,z=30*math.sqrt(1-v*v),mat=0)
    for x in (-84,-42,0,42,84):v=x/118.;c0=14*(1-v*v);px,py=cx+x*math.cos(an)-(2+c0)*math.sin(an),cy+x*math.sin(an)+(2+c0)*math.cos(an);b.bola(px,py,9,11,rz=9,z=30*math.sqrt(1-v*v)-1,mat=1 if x%84 else 2)
    for q in (-26,26):z=(np.abs(Y-q-curva_)<3)&(np.abs(u)<1);b.Z=np.where(z&(b.Z>-50),b.Z+3,b.Z)
    a=b.pinta([OU,pal('2a0614 5c0e24 a01e34 dc4450 fc9c90 ffe4d4'),pal('06203a 0c4470 1c7cb0 4cbce0 a8ecf8 f4ffff')],seed,amb=.20,dif=.70,mancha=.12,limpo=5,pont=0,alcance=14);a=contorna(a,'120804')
    # a gosma que escorre: tampa o pé e desce por duas pontas
    g=Barro(W,H+10);
    for x,l in ((38,34),(70,40),(128,46),(190,42),(240,36)):g.bola(x,H+4,l,26,rz=16,k=12)
    for P in ([(113,62,3),(110,82,8),(114,102,13),(108,132,26)],[(205,74,3),(208,92,8),(203,110,12),(210,134,24)],[(50,92,3),(46,108,9),(44,130,20)]):g.tubo([(x,y,r) for x,y,r in P],k=9,z=20)
    s=geleia(g,G,seed+3,bolhas=16);o=vazio(W,H+10);cola(o,a,0,0);cola(o,s,0,0);return roi_o_pe(recorta(o[:H+4]),G,seed)
def osso_na_gosma(seed):return recorta(ossada_solta(1+seed%3))
def barril_(seed):return recorta(C.barril(seed,20,25))
def cena(chave,seed,elev,L_longe,L_meio):
    piso,_,_=lajes_do_mundo(seed+60,PM[1:],(30,58),(26,40),amb=.46,dif=.44,mancha=.16,junta=1.3,tons=.14)
    return abre(chave,'08201c','040c0a',CEU,[('*longe',longe_(3,'5c9c58',.42,1024,((90,190,74),(330,250,112),(560,170,92),(800,270,126),(980,130,54))),.24,-206,-2),('n',.3,-46,42,'a8e078',.26,-9,39),
        ('meio',longe_(seed+7,'2a7050',.34,1200,L_meio),.36,-208),('n',.44,-34,38,'8ad468',.20,30,47)],piso,PM,seed,elev,'c8f08c',G[3:7])
def solto_():return [('brasa',34,['ecfca0','b4e858','74c444'],-112,150),('poeira',30,['c8f08c','90bc58','ffffff'],-112,150)]
def gosma1():
    c=cena('gosma1',21,[(-80,90,-8),(360,120,-9),(820,90,-7),(1300,100,-9),(1700,80,-8),(2080,80,-10)],None,((80,150,70),(420,190,96),(760,130,60),(1050,170,84)))
    p=lambda a,x,dy:c.poe(recorta(a),x,dy);beira(c,116,PM,48)
    a,lx,ly=cano(5);X=420;p(a,X,8);JO=(jorro(48,int(a.shape[0]-ly)+6,9),8,X+lx-a.shape[1]/2,17,7);poca_de_gosma(c,31,[(X+6,26,86,20),(X-40,44,40,12),(1010,120,70,16),(1560,40,60,13),(1660,136,60,14),(140,130,46,12)])
    p(monte_de_gosma(96,34,41),X-84,14);p(monte_de_gosma(70,26,43,GA),X+92,15)
    p(fio_de_gosma(300,11,larg=8.),760,10);p(fio_de_gosma(300,13,GA,6.),812,14);p(monte_de_gosma(60,20,45),700,15)
    p(O.feixe(130,7,TIJ,30),1040,9);pedras_no_pe(p,1048,90,23,TIJ,14,(16,30),5);p(monte_de_gosma(64,40,47),1086,13)
    p(K.ruina_gotica(117),1400,8);pedras_no_pe(p,1392,140,29,PM,13,(18,32),6);p(monte_de_gosma(104,46,49),1470,14);p(barril_(3),1530,16)
    p(monte_de_gosma(140,64,51,GA),1760,12);pedras_no_pe(p,1760,140,151,PM,13,(12,26),4);p(barril_(7),1850,17);saidas(c,140);arruma(c);c.quadros([JO])
    for x,y,R,q,am,per,f in ((620,-80,24,barril_(5),4.,7.4,0),(930,-66,17,None,3.,6.2,1.3),(1230,-78,29,osso_na_gosma(1),4.,8.,.6),(1640,-84,20,recorta(C.saco(5)),3.6,7.,2.1),(230,-86,18,None,3.4,6.6,3.)):flutua(c,bolha(R,int(x),q,GA if R<20 else G),x,y,am,per,f)
    c.LZ+=[[X,-20,120,'#5cb040'],[X,30,120,'#3c9a3c',.32],[782,-60,90,'#3cac60'],[1470,-20,90,'#5cb040'],[1760,-30,110,'#2c9c8c']]
    return fecha(c,[['vento',1024,1500,.4],['agua',X,520,.7]],(pal('030a08 08180f 102a18 1c4626 4c8c40'),[(monte_de_gosma(120,34,61,G[:7],0),140,12),(pedregulho(96,30,63,PM),640,8),(monte_de_gosma(90,28,65,G[:7],0),900,10),(pedregulho(120,38,67,PM),1230,10),(monte_de_gosma(110,34,69,G[:7],0),1500,10)]),'5cb040','90d860','b4e858 74c444',solto_(),('04120c','b4e858'))
def gosma2():
    c=cena('gosma2',47,[(-80,90,-9),(260,90,-8),(700,110,-9),(1180,130,-8),(1640,90,-9),(2090,80,-9)],None,((140,170,82),(520,130,64),(840,200,100),(1120,120,58)))
    p=lambda a,x,dy:c.poe(recorta(a),x,dy);beira(c,216,PM,48);poca_de_gosma(c,33,[(300,34,70,15),(620,128,80,16),(1180,30,120,19),(1120,150,60,12),(1500,120,56,13),(1880,60,54,12)])
    p(monte_de_gosma(180,84,71),300,10);pedras_no_pe(p,300,180,153,PM,12,(12,26),5);p(monte_de_gosma(70,30,73,GA),412,15);p(cacho(40,38,6,4),196,12)
    p(fio_de_gosma(300,21,GA,9.),640,9);p(fio_de_gosma(300,23,G,6.),700,13);p(fio_de_gosma(300,25,GA,5.),590,13)
    p(A.coluna(118,13,TIJ,3,1),900,9);p(A.coluna(52,13,TIJ,5,-1),960,13);pedras_no_pe(p,930,110,17,TIJ,15,(18,32),5);p(monte_de_gosma(56,30,75),872,14)
    p(monte_de_gosma(220,58,77,GA),1190,12);pedras_no_pe(p,1190,220,155,PM,14,(12,26),6);p(barril_(11),1300,17);p(recorta(C.caixote(3)),1090,16)
    p(fio_de_gosma(300,27,G,8.),1520,10);p(monte_de_gosma(120,72,79),1700,11);p(monte_de_gosma(80,36,81,GA),1780,14);saidas(c,240);arruma(c)
    CV=recorta(C.caveira_(7)) if hasattr(C,'caveira_') else osso_na_gosma(2)
    for x,y,R,q,am,per,f in ((470,-72,33,recorta(elmo(3,1.3)),4.,8.,0),(800,-84,22,barril_(9),3.6,6.8,1.1),(1060,-78,30,CV,4.2,7.6,2.),(1360,-66,40,recorta(espada(56,5,40)),4.4,8.6,.5),(1610,-70,18,None,3.,6.,2.8),(1880,-78,27,recorta(C.caixote(9)),3.8,7.4,1.7),(130,-88,20,None,3.2,6.4,.9)):flutua(c,bolha(R,int(x),q,GA if int(x)%3==0 else G),x,y,am,per,f)
    c.LZ+=[[300,-40,130,'#5cb040'],[640,-70,100,'#2c9c8c'],[1190,-20,150,'#2c9c8c'],[1520,-70,80,'#5cb040'],[1700,-40,110,'#5cb040']]
    return fecha(c,[['vento',1024,1500,.4],['agua',1190,520,.5]],(pal('030a08 08180f 102a18 1c4626 4c8c40'),[(monte_de_gosma(130,38,83,G[:7],0),220,12),(pedregulho(90,28,85,PM),560,8),(monte_de_gosma(100,30,87,G[:7],0),1010,10),(monte_de_gosma(84,28,89,G[:7],0),1440,9)]),'5cb040','90d860','b4e858 74c444',solto_(),('04120c','b4e858'))
def gosma3():
    c=cena('gosma3',73,[(-80,90,-9),(200,80,-9),(640,90,-8),(1250,150,-5),(1760,90,-9),(2090,80,-10)],None,((60,130,64),(360,180,90),(700,150,72),(1000,210,106)))
    p=lambda a,x,dy:c.poe(recorta(a),x,dy);beira(c,316,PM,50,lambda x:1090<x<1410);X=1250;poca_de_gosma(c,35,[(X,18,190,15),(260,36,80,14),(700,150,90,12),(1720,40,74,14),(1900,140,60,12)])
    p(coroa_afundada(),X,14);pedras_no_pe(p,X,250,163,PM,15,(12,26),7);c.LZ+=[[X,-60,150,'#a8a030'],[X,30,190,'#5cb040',.30]]
    p(fio_de_gosma(300,31,G,11.),X-218,10);p(fio_de_gosma(300,33,GA,9.),X+214,11);p(monte_de_gosma(74,28,91),X-176,15);p(monte_de_gosma(66,24,93,GA),X+168,15)
    p(monte_de_gosma(150,92,95,GA),270,10);pedras_no_pe(p,270,150,157,PM,12,(12,26),4);p(barril_(13),360,16);p(O.feixe(150,11,TIJ,0),560,8);p(O.feixe(96,13,TIJ,26),640,11);pedras_no_pe(p,600,110,31,TIJ,14,(16,30),5);p(monte_de_gosma(60,34,97),600,15)
    p(monte_de_gosma(100,44,99),830,13);p(A.coluna(134,13,TIJ,7,-1),1640,9);pedras_no_pe(p,1660,100,33,TIJ,15,(18,30),4);p(monte_de_gosma(130,70,101),1790,11);pedras_no_pe(p,1790,130,159,PM,13,(12,26),4);saidas(c,340,(-1,));p(monte_de_gosma(170,130,103,GA),2090,14);pedras_no_pe(p,2060,120,161,PM,16,(12,26),4);arruma(c)
    for x,y,R,q,am,per,f in ((450,-82,24,osso_na_gosma(3),3.8,7.4,0),(960,-74,30,recorta(elmo(9,1.2)),4.2,8.2,1.4),(1500,-84,22,barril_(15),3.6,6.8,2.2),(1880,-74,32,recorta(espada(48,9,-35)),4.,7.8,.7)):flutua(c,bolha(R,int(x),q,GA if int(x)%3==0 else G),x,y,am,per,f)
    c.LZ+=[[270,-40,120,'#2c9c8c'],[830,-20,80,'#5cb040'],[1790,-30,110,'#5cb040']]
    return fecha(c,[['vento',1024,1500,.4],['agua',X,620,.6]],(pal('030a08 08180f 102a18 1c4626 4c8c40'),[(pedregulho(110,34,105,PM),120,10),(monte_de_gosma(120,34,107,G[:7],0),520,12),(pedregulho(90,28,109,PM),1500,8)]),'5cb040','90d860','b4e858 74c444',solto_(),('04120c','b4e858'))
if __name__=='__main__':roda_vivo('gosma',[gosma1,gosma2,gosma3],'Mundo de Gosma (quest do nível 10).')
