# Noite de Duas Luas (quest do nível 45, 24/12/2026): onde nunca amanhece. A lua de prata fica; a de fogo vai chegando.
# 1: o pinheiral prateado, com as pedras em pé. 2: o observatório de quem contava as luas. 3: a colina das garras, onde a fera uiva.
from mundos import *
import pecas as PC
PR_=pal('0c1430 182650 2a4076 446298 6c8cb8 9cb8d4 cce0ec f6fcff')         # relva de prata
CH=pal('0e1428 1c2644 303c60 4c5a80 6e7c9e 98a4bc c4cedc eef4f8')          # terra batida, clara de lua
ROC=pal('0a0e20 161e3a 28345a 40507c 6274a0 8c9ec0 bccadc eaf2fa')
FG=pal('3a0c18 7a1c20 c43c28 f07838 fcb45c ffe8a0')                         # a luz da lua de fogo
TRO=pal('08081a 14142e 242648 3a3c66 5a5e8a 868cb0')
PIN=pal('060c20 0e1a38 1a2e58 2c4a7c 4a70a0 7ea2c4 bcd8e8')
BRO=pal('1c1014 3c2220 6c4028 a06c38 d0a050 f0d484 fffce0')                 # latão do telescópio
CEU=firmamento('04061c 0a0e34 141a52 242c70 3a4488 5a60a0 8478ac b890a8',5,.9,.05,1024,292)
def lua(R,p,seed,crat=9,gasta_=0):
    """lua cheia com mares e crateras. gasta_: quanto a sombra come do lado direito"""
    M=int(R*1.02)+2;o=vazio(M*2,M*2);yy,xx=grade(M*2,M*2);x,y=(xx-M+.5)/R,(yy-M+.5)/R;d=np.hypot(x,y);m=d<1;t=.72-.16*x-.12*y+(fbm(M*2,M*2,R*.5,R*.5,seed,3)-.5)*.7-.18*np.clip((d-.7)/.3,0,1);r=random.Random(seed)
    for _ in range(crat):
        a,q=r.uniform(0,6.28),r.uniform(0,.8);cx,cy,k=q*math.cos(a),q*math.sin(a),r.uniform(.06,.17);e=np.hypot(x-cx,y-cy)/k;t=np.where(e<1,t-.16+.10*(x-cx+y-cy)/k,t);t=np.where((e>=1)&(e<1.25)&(x-cx+y-cy>0),t+.12,t)
    if gasta_:t=t-np.clip((np.hypot(x+gasta_,y+.1)-1.)*3,0,.9)
    k=limpa(np.clip(t*len(p),0,len(p)-1).astype(int),3);o[m,:3]=p[k[m]];o[m,3]=255;return o
def halo_da_lua(R,cor_,f=70):
    W=int(R*4);yy,xx=grade(W,W);d=np.hypot(xx-W/2,yy-W/2)/R;i=np.clip(1-(d-1)/1.,0,1)**1.7*(d>.98);q=np.floor(i*5+(bay(W,W)-.5)*.7)/5;o=vazio(W,W);o[...,:3]=pal(cor_)[0];o[...,3]=(np.clip(q,0,1)*f).astype(np.uint8);return o
def ceu_das_luas():
    """as duas luas presas no céu, com o halo de cada uma, no meio das estrelas"""
    o=CEU.copy();s=estrelas(1024,292,7,260,'5a68a8 8ca0d4 d4e4fc ffffff',(110,-.12,70));cola(o,s,0,0)
    def poe(a,h,x,y):
        for q in (-1024,0,1024):
            z=vazio(1024,292);cola(z,h,int(x+q-h.shape[1]/2),int(y-h.shape[0]/2));al=z[...,3:4]/255.;o[...,:3]=(o[...,:3]*(1-al)+z[...,:3]*al).astype(np.uint8);cola(o,a,int(x+q-a.shape[1]/2),int(y-a.shape[0]/2))
    poe(lua(31,pal('5a6c98 8ca0c0 b8cade dceaf4 ffffff'),5),halo_da_lua(31,'a8c4f0',80),300,214);poe(lua(46,FG[1:],11,13),halo_da_lua(46,'f07838',90),700,206);return o
def pinheiro(h,seed,p=PIN,neve=PR_):
    """pinheiro alto em andares de galho que caem, com a luz da lua na ponta de cada um"""
    r=random.Random(seed);W=int(h*.52)+14;o=vazio(W,h+4);yy,xx=grade(W,h+4);c=W/2;z=(np.abs(xx-c)<2+yy/h*2.6)&(yy>h*.2);o[z]=tinta(np.clip(.5-.12*(xx-c),.05,.95),TRO,.1)[z];n=max(6,int(h/13));rr=np.random.RandomState(seed)
    for k in range(n,-1,-1):
        u=(k+.6)/(n+.9);y0=h*.02+u*h*.80;l=(W/2-5)*u**.85*r.uniform(.82,1.08);dy=h/n*1.9*(.55+.5*u);X=(xx-c-r.uniform(-1.5,1.5))/max(3,l);q=np.abs(X);b=y0+dy*(.30+.70*q**.9)+(rr.rand(W)[None,:]-.5)*5;t_=y0+dy*.05+dy*.95*q**1.5*.8;m=(q<1)&(yy>t_)&(yy<b+1)
        t=.34+.26*(-X)*.8+.30*np.clip((b-yy)/dy,0,1)*0+(rr.rand(h+4,W)-.5)*.16-.20*np.clip((yy-t_)/np.maximum(1,b-t_),0,1)+.16*((xx+yy).astype(int)%5<2);o[m]=tinta(np.clip(t,.03,.97),p,.15)[m];e=m&(yy<t_+2.2)&(X<.35);o[e,:3]=neve[5];e=m&(yy<t_+1.2)&(X<-.05);o[e,:3]=neve[6]
    return contorna(recorta(o),'040818')
def pedra_em_pe(h,seed,w=None,runa=1):
    """pedra em pé com o risco das duas luas gravado: a de fogo acende"""
    w=w or int(h*.46);b=Barro(w+12,h+4);c=w/2+6;m=forma(w+12,h+4,[(8,h+4),(9,h*.34),(c-w*.16,3),(c+w*.26,8),(w+2,h*.4),(w+4,h+4)],seed,2,12);b.chapa(m,esp=13,chanfro=8);b.pedra(seed,h*.24,3.,fino=.4,junta=1.4);a=b.pinta([ROC],seed,amb=.16,dif=.76,mancha=.16);yy,xx=grade(w+12,h+4)
    if runa:
        y=h*.42;d=np.hypot(xx-c,yy-y);z=(np.abs(d-w*.20)<1.1);a[z&(a[...,3]>0),:3]=PR_[6];y2=y+w*.52;d=np.hypot(xx-c,yy-y2);z=(d<w*.17)&(np.hypot(xx-c-w*.09,yy-y2)>w*.14)&(a[...,3]>0);a[z,:3]=FG[4];z=(np.abs(xx-c)<.8)&(yy>y2+w*.26)&(yy<y2+w*.7)&(a[...,3]>0);a[z,:3]=FG[3]
    PC.hera(a,seed+5,PR_[1:6],.22,(3,12),cheia=.7);return recorta(contorna(a,'060a1c')[:h+3])
def observatorio(seed=5):
    """a torre do observatório: pedra azul, cúpula de latão aberta e a luneta apontada para a lua de fogo"""
    W,H=190,216;o=vazio(W,H);yy,xx=grade(W,H);c=84.;l=np.where(yy>150,48+(yy-150)*.10,44.);m=(np.abs(xx-c)<l)&(yy>86);a=alvenaria(m,seed,ROC,(10,14),(18,34),.16,2.2,0,.02);u=(xx-c)/l;g=np.clip(1.18-.62*(u+.25)**2-.30*np.clip(u,0,1),.4,1.3);a[...,:3]=np.clip(a[...,:3]*g[...,None],0,255);o[m]=a[m]
    for y in (86,146):z=(np.abs(xx-c)<l+4)&(yy>=y)&(yy<y+7);o[z]=tinta(np.clip(.82-.09*(yy-y)-.22*u,.05,.98),ROC,.1)[z]
    d=((xx-c)/48)**2+((yy-88)/50)**2;m=(d<1)&(yy<88);an=np.abs((xx-c)/np.maximum(1,48*np.sqrt(np.clip(1-((yy-88)/50.)**2,0.01,1))));g=.62-.36*(xx-c)/48-.18*(yy-60)/40+.10*(np.abs(((np.arcsin(np.clip((xx-c)/np.maximum(1,48*np.sqrt(np.clip(1-((yy-88)/50.)**2,.01,1))),-1,1))/math.pi*9)%1)-.5)>.42);o[m]=tinta(np.clip(g+(fbm(W,H,8,8,seed,2)-.5)*.2,.05,.98),BRO,.1)[m]
    f=forma(W,H,[(c+2,40),(c+26,34),(c+40,64),(c+36,88),(c+10,88)],seed,.8,9)&(yy<88);o[f]=tinta(np.clip(.2+.3*(yy-40)/48,.05,.8),pal('0a0a20 161a3c 283060 40488a'),.2)[f];e=nd.binary_dilation(f,iterations=2)&~f&(yy<89);o[e]=tinta(np.clip(.74-.01*(yy-40),.1,.95),BRO,.1)[e]
    b=Barro(W,H);b.tubo([(c+6,78,8),(c+34,50,10),(c+60,26,12)],k=1,anel=(15,1.8));b.tubo([(c+58,28,14),(c+68,18,14)],k=1);b.tubo([(c-6,90,5),(c+8,76,6)],k=2);t=b.pinta([BRO],seed+3,amb=.2,dif=.76,mancha=.08,limpo=4,pont=0);z=t[...,3]>0;o[z]=t[z];z=(((xx-c-73)*.7+(yy-13)*-.7)/3.6)**2+(((xx-c-73)*.7+(yy-13)*.7)/12.5)**2<1;o[z]=tinta(np.clip(.95-np.hypot(xx-c-70,yy-9)/26,.1,.98),FG,.1)[z]
    p=(np.abs(xx-c)<13)&((yy>180)|(np.hypot(xx-c,yy-180)<13));o[p]=tinta(np.clip(.36-.02*(xx-c)-.18*(((xx-c)%7)<1),.05,.9),pal('100c18 241a28 40303a 604a4c 846a60'),.1)[p];e=nd.binary_dilation(p,iterations=4)&~p&(yy<216)&(o[...,3]>0);o[e]=tinta(np.clip(.78-.02*(xx-c)-.006*(yy-170),.05,.98),ROC,.1)[e]
    for x,y in ((c-26,118),(c+26,118),(c,112)):z=(((xx-x)/6.)**2<1)&(yy<y+10)&(yy>y-8*np.sqrt(np.clip(1-((xx-x)/6.)**2,0,1)));o[z]=tinta(np.clip(1-np.hypot(xx-x,yy-y)/16,.2,.98),pal('7a4418 c88430 f8cc64 fffcd0'),.1)[z];e=nd.binary_dilation(z,iterations=2)&~z;o[e,:3]=ROC[1]
    PC.hera(o,seed+7,PR_[1:6],.18,(4,20),cheia=.7);return recorta(contorna(o,'060a1c'))
def garra(h,seed,lado=1):
    """garra de pedra que sai da colina, curvada para o meio, com a ponta gasta de prata"""
    W=int(h*.72);b=Barro(W,h+4);b.tubo([(W*.24,h+6,h*.13),(W*.20,h*.66,h*.115),(W*.36,h*.32,h*.08),(W*.80,6,2)],k=2,fio=2.,seed=seed);b.bola(W*.24,h+4,h*.20,h*.14,rz=h*.1,k=8);b.pedra(seed,h*.2,2.,fino=.4,junta=1.2);a=b.pinta([ROC],seed,amb=.15,dif=.78,mancha=.14);a=recorta(contorna(a,'060a1c')[:h+3]);return a if lado>0 else vira(a)
def relva_de_prata(seed,trilha=(92,34,44)):
    """relva curta que brilha de um lado, com a terra clara do caminho abrindo no meio"""
    c=clareiras(seed,[(-60,60,150,40),(520,96,210,44),(1080,86,230,46),(1640,96,210,44),(2110,70,140,40)],trilha);o=chao_de(c,seed,CH,PR_[:7],'terra',17);return o[0] if isinstance(o,tuple) else o
def longe_(seed,cor_,f):
    o=vazio(1024,210)
    for x,w,h in ((60,240,96),(210,150,60),(500,230,118),(880,230,84),(1000,150,100)):base(o,HA.agulhao(w,h,seed+x,ROC,PR_[2:],.5,3,1.35),x,212,True)
    r=random.Random(seed)
    for k in range(30):base(o,pinheiro(r.randrange(34,66),seed+k),r.randrange(1024),212,True)
    return indexa(nevoa(o,cor_,f),14)
def meio_(seed,cor_,f,w=1408):
    o=vazio(w,180);r=random.Random(seed);x=0
    while x<w:h=r.randrange(74,150);base(o,pinheiro(h,seed+x),x,182,True);x+=r.choice((26,34,40,96))
    return indexa(nevoa(o,cor_,f),14)
def cena(chave,seed,elev):
    return abre(chave,'04061c','080a1c',ceu_das_luas(),[('*longe',longe_(3,'5a60a0',.52),.18,-206),('n',.24,-50,50,'8478ac',.34,-5,39),('*meio',meio_(7,'3a4488',.40),.36,-176),('n',.44,-34,40,'6c78b8',.26,10,47)],relva_de_prata(seed+60),ROC,seed,elev,'d4e4fc',PR_[2:6])
def comum(c,seed,X=None):
    r=random.Random(seed)
    def extra(q,k,w):return B.moita(w+12,q.randrange(9,16),seed+k,PR_[:7])
    beira(c,seed,ROC,52,(lambda x:X-150<x<X+150) if X else (lambda x:False),(12,24),extra)
PT=pal('02040e 060a1c 0c1430 162248 283a68 6c8cb8')
def rod(seed):r=random.Random(seed);return (PT,[((B.moita(130,30,seed+k,PT),pedregulho(110,32,seed+k,PT))[(k+seed)%2],x,11) for k,x in enumerate((120,470,860,1220,1560))])
def acaba(c,seed,sons):
    cintila(c,seed,26,'d4e4fc ffffff fcb45c',-280,-90,.02);relva_viva(c,seed+5,PR_[:7],c.yb,n=30,alto=16,alt=(4,10),frente=False);return fecha(c,sons,rod(seed),'5a60a0','a8c4f0','cce0ec 9cb8d4',[('vagalume',7,[['f07838','ffe8a0'],['a8c4f0','ffffff']],-70,130),('poeira',34,['cce0ec','9cb8d4','fcb45c'],-112,150)],('04061c','a8c4f0'))
def luz_(c,L):
    for x,y,r,k in L:c.LZ+=[[x,y,r,k]]
def luas1():
    c=cena('luas1',21,[(-80,90,-8),(480,140,-8),(1120,130,-9),(1700,120,-8),(2090,80,-9)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,116)
    for x,h,s,dy in ((210,150,31,8),(258,118,32,11),(700,170,33,8),(760,130,34,11),(822,156,35,9),(1280,160,36,8),(1340,124,37,11),(1850,166,38,9),(1910,128,39,11)):p(pinheiro(h,s),x,dy)
    for x,h,s,dy in ((430,92,41,12),(490,70,42,15),(548,84,43,12),(1050,104,44,11),(1112,64,45,15),(1530,78,46,13),(1600,98,47,11)):p(pedra_em_pe(h,s),x,dy)
    p(monte(130,50,51,ROC,PR_[2:],14),940,11);p(monte(110,40,53,ROC,PR_[2:],13),1430,12);p(monte(96,34,55,ROC,PR_[2:],12),1720,13);p(garra(76,57),1190,12);saidas(c,140);arruma(c);luz_(c,((430,-30,60,'#f07838'),(548,-30,60,'#f07838'),(1050,-36,70,'#f07838'),(1600,-34,64,'#f07838')))
    return acaba(c,7,[['vento',1024,1500,.6]])
def luas2():
    c=cena('luas2',47,[(-80,90,-8),(500,120,-8),(1060,180,-7),(1660,120,-8),(2090,80,-9)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,216)
    p(observatorio(),1060,9);MR=PC.luz_(ED(5),(.62,.72,1.0),(6,8,24),.8);p(MR,1236,13);p(recorta(PC.luz_(C.banco(),(.62,.72,1.),(6,8,24),.8)),940,15);p(pinheiro(150,61),880,8);p(pinheiro(116,62),832,11);p(monte(120,44,63,ROC,PR_[2:],13),1330,12)
    for x,h,s,dy in ((250,164,64,8),(310,126,65,11),(1450,168,66,8),(1510,130,67,11),(1810,156,68,9),(1866,120,69,11)):p(pinheiro(h,s),x,dy)
    p(luneta_caida(),560,14);p(pedra_em_pe(80,71),440,12);p(monte(150,60,73,ROC,PR_[2:],15),680,11);p(pedra_em_pe(96,75),1650,11);p(pedra_em_pe(60,76),1702,15);saidas(c,240);arruma(c);luz_(c,((1060,-90,120,'#e0a850'),(1060,20,120,'#c08840'),(1650,-34,64,'#f07838'),(440,-30,56,'#f07838')))
    return acaba(c,17,[['vento',1024,1500,.6]])
def ED(seed):
    """globo de latão com os aros das duas luas, em pé num tripé"""
    W,H=74,92;b=Barro(W,H);b.tubo([(37,60,3),(16,92,2.6)],k=1);b.tubo([(37,60,3),(58,92,2.6)],k=1);b.tubo([(37,58,3),(38,90,2.6)],z=3,k=1);b.bola(37,36,13,13,rz=13);yy,xx=b.yy,b.xx
    for R,e,a in ((29,.30,.5),(33,.16,-.4)):X=(xx-37)*math.cos(a)+(yy-36)*math.sin(a);Y=-(xx-37)*math.sin(a)+(yy-36)*math.cos(a);d=np.hypot(X/R,Y/(R*e));b.une(np.where(Y>0,16.,-6.),np.abs(d-1)<(.075 if e>.2 else .11))
    b.bola(60,20,4.6,4.6,z=14);b.bola(10,46,5.4,5.4,z=14,mat=1);return recorta(contorna(b.pinta([BRO,FG],seed,amb=.2,dif=.76,limpo=3,pont=0),'0a0812'))
def luneta_caida(seed=3):
    """a luneta grande que caiu do tripé: três canos de latão, um dentro do outro, com aro em cada emenda e a lente partida"""
    W,H=170,60;o=vazio(W,H);yy,xx=grade(W,H);c=H/2
    for x0,x1,l in ((10,56,9),(52,106,13),(100,150,17)):
        m=(xx>=x0)&(xx<x1)&(np.abs(yy-c)<l);u=(yy-c)/l;t=.60-.52*u*.8+.30*np.exp(-((u+.45)/.18)**2)-.20*(u>.7)+(fbm(W,H,14,4,seed,2)-.5)*.2;o[m]=tinta(np.clip(t,.04,.98),BRO,.08)[m]
        for x in (x0+1,x1-5):m=(xx>=x)&(xx<x+5)&(np.abs(yy-c)<l+2.4);u=(yy-c)/(l+2.4);o[m]=tinta(np.clip(.74-.5*u-.12*((xx-x)>3),.05,.99),BRO,.05)[m]
    m=((xx-151)/5.)**2+((yy-c)/18.)**2<1;o[m]=tinta(np.clip(.4+.4*(yy<c)-.03*(xx-151),.05,.95),pal('10142c 28386c 5a7cb4 a8d0ec f4fcff'),.1)[m];trinca(o,seed+1,BRO,3,comp=(8,20));PC.hera(o,seed+3,PR_[1:6],.2,(3,10),cheia=.7);o=nd.rotate(contorna(o,'0a0812'),17,order=0,reshape=True);o[...,3]=np.where(o[...,3]>127,255,0);o=recorta(o);return o[:int(o.shape[0]*.90)]
def luas3():
    X=1250;c=cena('luas3',73,[(-80,90,-8),(420,120,-8),(X,240,-10),(1780,110,-8),(2090,80,-9)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,316,X)
    p(monte(330,64,81,ROC,PR_[2:],18),X,10)
    for x,h,s,l,dy in ((X-196,136,83,1,12),(X-132,104,84,1,15),(X+196,136,85,-1,12),(X+132,104,86,-1,15)):p(garra(h,s,l),x,dy)
    p(pedra_em_pe(112,87,64),X,4)
    for x,h,s,dy in ((200,160,91,8),(262,122,92,11),(620,166,93,8),(680,128,94,11),(860,150,95,9),(1600,158,96,8),(1660,120,97,11),(1900,164,98,9)):p(pinheiro(h,s),x,dy)
    p(pedra_em_pe(80,99),400,12);p(pedra_em_pe(62,101),452,15);p(ossos_(5),540,17);p(monte(120,46,103,ROC,PR_[2:],13),780,12);p(pedra_em_pe(90,105),1780,12);p(ossos_(9),1500,17);p(monte(150,70,107,ROC,PR_[2:],15),2090,12);saidas(c,340,(-1,));arruma(c)
    luz_(c,((X,-60,140,'#f07838'),(X,34,170,'#a04838'),(400,-30,56,'#f07838'),(1780,-32,60,'#f07838')));return acaba(c,27,[['vento',1024,1500,.7]])
def ossos_(seed):return PC.luz_(recorta(ossada_solta(3)),(.72,.80,1.05),(8,10,28),.9)
if __name__=='__main__':roda_vivo('luas',[luas1,luas2,luas3],'Noite de Duas Luas (quest do nível 45).')
