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
def lua(R,p,seed,crat=9,gasta_=0):
    """lua cheia com mares e crateras. gasta_: quanto a sombra come do lado direito"""
    M=int(R*1.02)+2;o=vazio(M*2,M*2);yy,xx=grade(M*2,M*2);x,y=(xx-M+.5)/R,(yy-M+.5)/R;d=np.hypot(x,y);m=d<1;t=.72-.16*x-.12*y+(fbm(M*2,M*2,R*.5,R*.5,seed,3)-.5)*.7-.18*np.clip((d-.7)/.3,0,1);r=random.Random(seed)
    for _ in range(crat):
        a,q=r.uniform(0,6.28),r.uniform(0,.8);cx,cy,k=q*math.cos(a),q*math.sin(a),r.uniform(.06,.17);e=np.hypot(x-cx,y-cy)/k;t=np.where(e<1,t-.16+.10*(x-cx+y-cy)/k,t);t=np.where((e>=1)&(e<1.25)&(x-cx+y-cy>0),t+.12,t)
    if gasta_:t=t-np.clip((np.hypot(x+gasta_,y+.1)-1.)*3,0,.9)
    k=limpa(np.clip(t*len(p),0,len(p)-1).astype(int),3);o[m,:3]=p[k[m]];o[m,3]=255;return o
def halo_da_lua(R,cor_,f=70):
    W=int(R*4);yy,xx=grade(W,W);d=np.hypot(xx-W/2,yy-W/2)/R;i=np.clip(1-(d-1)/1.,0,1)**1.7*(d>.98);q=np.floor(i*5+(bay(W,W)-.5)*.7)/5;o=vazio(W,W);o[...,:3]=pal(cor_)[0];o[...,3]=(np.clip(q,0,1)*f).astype(np.uint8);return o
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
def ED(seed):
    """globo de latão com os aros das duas luas, em pé num tripé"""
    W,H=74,92;b=Barro(W,H);b.tubo([(37,48,3.4),(37,60,3),(16,92,2.6)],k=1);b.tubo([(37,48,3.4),(37,60,3),(58,92,2.6)],k=1);b.tubo([(37,48,3.4),(38,90,2.6)],z=3,k=1);b.bola(37,36,13,13,rz=13);yy,xx=b.yy,b.xx
    for R,e,a in ((29,.30,.5),(33,.16,-.4)):X=(xx-37)*math.cos(a)+(yy-36)*math.sin(a);Y=-(xx-37)*math.sin(a)+(yy-36)*math.cos(a);d=np.hypot(X/R,Y/(R*e));b.une(np.where(Y>0,16.,-6.),np.abs(d-1)<(.075 if e>.2 else .11))
    b.bola(60,20,4.6,4.6,z=14);b.bola(10,46,5.4,5.4,z=14,mat=1);return recorta(contorna(b.pinta([BRO,FG],seed,amb=.2,dif=.76,limpo=3,pont=0),'0a0812'))
def luneta_caida(seed=3):
    """a luneta grande que caiu do tripé: três canos de latão, um dentro do outro, com aro em cada emenda e a lente partida"""
    W,H=170,60;o=vazio(W,H);yy,xx=grade(W,H);c=H/2
    for x0,x1,l in ((10,56,9),(52,106,13),(100,150,17)):
        m=(xx>=x0)&(xx<x1)&(np.abs(yy-c)<l);u=(yy-c)/l;t=.60-.52*u*.8+.30*np.exp(-((u+.45)/.18)**2)-.20*(u>.7)+(fbm(W,H,14,4,seed,2)-.5)*.2;o[m]=tinta(np.clip(t,.04,.98),BRO,.08)[m]
        for x in (x0+1,x1-5):m=(xx>=x)&(xx<x+5)&(np.abs(yy-c)<l+2.4);u=(yy-c)/(l+2.4);o[m]=tinta(np.clip(.74-.5*u-.12*((xx-x)>3),.05,.99),BRO,.05)[m]
    m=((xx-151)/5.)**2+((yy-c)/18.)**2<1;o[m]=tinta(np.clip(.4+.4*(yy<c)-.03*(xx-151),.05,.95),pal('10142c 28386c 5a7cb4 a8d0ec f4fcff'),.1)[m];trinca(o,seed+1,BRO,3,comp=(8,20));PC.hera(o,seed+3,PR_[1:6],.2,(3,10),cheia=.7);o=nd.rotate(contorna(o,'0a0812'),17,order=0,reshape=True);o[...,3]=np.where(o[...,3]>127,255,0);o=recorta(o);return o[:int(o.shape[0]*.90)]
NV=pal('223058 3c5080 6884b0 98b2d2 c0d6ea e0eef8 fafeff')              # neve na sombra e na luz
GEL=pal('1c3c6c 34649c 5c98c4 94cce0 dcf6fc')
CL=lambda a,k,s=(0,0,0):PC.luz_(a,k,s,1.)
def CL_p(p,k,s=(0,0,0)):return np.clip(p.astype(float)*np.array(k)+np.array(s),0,255).astype(np.uint8)
def velha(a,seed,f=.38,q=.66,n=6):return desgasta(a,seed,f,n,PR_[1:7],q)
def ceu_de(cores,seed,L,n=240):
    """o céu do trecho com as luas dele. L=[(peça, halo, x, y)]"""
    o=ceu(1024,300,cores,seed,.07,.12,1.7);s=estrelas(1024,300,seed+7,n,'5a68a8 8ca0d4 d4e4fc ffffff',(110,-.12,70));cola(o,s,0,0)
    for a,h,x,y in L:
        z=vazio(1024,300);cola(z,h,int(x-h.shape[1]/2),int(y-h.shape[0]/2));al=z[...,3:4]/255.;o[...,:3]=(o[...,:3]*(1-al)+z[...,:3]*al).astype(np.uint8);cola(o,a,int(x-a.shape[1]/2),int(y-a.shape[0]/2))
    return o
def sinal(a,cx,cy,w,tipo,cor_):
    """o que os antigos riscaram: lua cheia, minguante, as duas, a onda, a estrela ou nada"""
    h,W=a.shape[:2];yy,xx=grade(W,h);d=np.hypot(xx-cx,yy-cy);v=a[...,3]>0;p=PR_[6] if cor_=='prata' else FG[4]
    z={'cheia':np.abs(d-w)<1.2,'minguante':(d<w)&(np.hypot(xx-cx-w*.55,yy-cy+w*.1)>w*.86),'duas':(np.abs(d-w)<1.1)|(np.hypot(xx-cx-w*.9,yy-cy-w*1.5)<w*.55),'onda':(np.abs(yy-cy-3*np.sin((xx-cx)*.5))<1.)&(np.abs(xx-cx)<w*1.3)|(np.abs(yy-cy-6-3*np.sin((xx-cx)*.5+1))<1.)&(np.abs(xx-cx)<w),'estrela':((np.abs(xx-cx)<1)|(np.abs(yy-cy)<1))&(d<w*1.2)|(d<w*.35)}.get(tipo)
    if z is None:return a
    z&=v&(ruido(W,h,4,4,int(cx)+7)>.22);s=np.roll(np.roll(z,1,0),1,1)&~z&v;a[s,:3]=ROC[1];a[z,:3]=p;return a
def menir(h,seed,forma_='agulha',tipo='cheia',cor_='prata'):
    """pedra em pé, cada uma lascada do seu jeito: agulha torta, laje larga, dedo curvado, a furada e a partida"""
    r=random.Random(seed);k={'agulha':.34,'laje':.74,'dedo':.42,'furada':.66,'partida':.50}[forma_];w=int(h*k);W=w+16;b=Barro(W,h+4);c=W/2
    P={'agulha':[(8,h+4),(12,h*.5),(c-w*.18,h*.12),(c+w*.06,2),(c+w*.30,h*.16),(W-12,h*.55),(W-7,h+4)],'laje':[(7,h+4),(10,h*.30),(c-w*.30,h*.06),(c+w*.10,3),(c+w*.42,h*.14),(W-8,h*.5),(W-7,h+4)],
       'dedo':[(6,h+4),(9,h*.62),(c-w*.36,h*.34),(c-w*.10,h*.12),(c+w*.34,3),(c+w*.46,h*.14),(c+w*.22,h*.36),(W-9,h*.66),(W-7,h+4)],'furada':[(7,h+4),(9,h*.42),(c-w*.36,h*.12),(c,3),(c+w*.38,h*.12),(W-8,h*.44),(W-7,h+4)],'partida':[(7,h+4),(10,h*.36),(c-w*.24,h*.20),(c-w*.02,h*.32),(c+w*.14,h*.12),(c+w*.40,h*.30),(W-8,h*.6),(W-7,h+4)]}[forma_]
    b.chapa(forma(W,h+4,P,seed,2,11),esp=13,chanfro=8)
    if forma_=='furada':b.fura(c,h*.34,w*.22,h*.15,seed=seed)
    b.pedra(seed,h*.15,2.4,fino=.62,junta=1.2);a=b.pinta([ROC],seed,amb=.17,dif=.74,mancha=.22)
    if forma_=='furada':a[(b.vao if hasattr(b,'vao') else np.zeros(a.shape[:2],bool))]=0
    a=sinal(a,c,h*(.62 if forma_=='furada' else .44),max(4,w*.20),tipo,cor_);return velha(BO_pe(recorta(contorna(a,'060a1c')[:h+3]),seed),seed,.44,.62,9)
def BO_pe(a,seed,alto=6):
    import bosque as BO
    return BO.pe_solto(a,seed,alto)
def portico(w,h,seed):
    """duas pedras em pé e a terceira deitada em cima: a porta dos antigos"""
    W=w+50;b=Barro(W,h+4);c=W/2
    for q,l in ((-1,24),(1,28)):x=c+q*(w/2-6);b.chapa(forma(W,h+4,[(x-l*.55,h+4),(x-l*.46,h*.5),(x-l*.40,h*.20),(x+l*.42,h*.20),(x+l*.50,h*.55),(x+l*.58,h+4)],seed+q,2,11),esp=13,chanfro=8)
    b.chapa(forma(W,h+4,[(6,h*.24),(10,h*.05),(c-20,3),(c+30,8),(W-8,4),(W-5,h*.22),(c+20,h*.27),(c-26,h*.25)],seed+5,2,12),z=6,esp=14,chanfro=8);b.pedra(seed,h*.16,2.4,fino=.62,junta=1.2);a=b.pinta([ROC],seed,amb=.16,dif=.76,mancha=.18);a=sinal(a,c-10,h*.14,7,'duas','prata');a=sinal(a,c-w/2+4,h*.5,5,'onda','prata');a=sinal(a,c+w/2-6,h*.56,5,'minguante','fogo');return velha(BO_pe(recorta(contorna(a,'060a1c')[:h+3]),seed),seed,.44,.56,14)
def pegadas(c,L,seed):
    """rastro de lobo na neve: quatro dedos e a almofada, em pares desencontrados. L=[(x, y, quantas, passo, subida)]"""
    T=c.terra;r=random.Random(seed)
    for x,y,n,ps,sb in L:
        for i in range(n):
            X=int(x+i*ps+r.uniform(-2,2))+MARGEM;Y=int(y+i*sb+(5 if i%2 else -4))+BARRA
            for dx,dy in ((0,0),(1,0),(2,0),(0,1),(1,1),(2,1),(3,-2),(5,0),(5,1),(3,3)):
                if 0<Y+dy<T.shape[0]-1 and 0<X+dx<LARG:T[Y+dy,X+dx,:3]=(T[Y+dy,X+dx,:3]*.50).astype(np.uint8);T[Y+dy+1,X+dx,:3]=np.clip(T[Y+dy+1,X+dx,:3]*1.06+4,0,255).astype(np.uint8)
def galho_caido(seed,w=46):
    r=random.Random(seed);o=vazio(w,22);P=[(2,16,1.8),(w*.4,13+r.uniform(-2,2),1.5),(w*.75,9,1.1),(w-2,6,.6)];tubo(o,P,TRO,seed,casca=.3,fios=1)
    for x,y,dx,dy in ((w*.35,13,8,-8),(w*.55,11,7,6),(w*.7,9,6,-7)):tubo(o,[(x,y,1.),(x+dx,y+dy,.5)],TRO,seed+1,casca=.2,fios=1)
    o=contorna(o,'060a1c');z=(np.roll(o[...,3]>0,1,0)==0)&(o[...,3]>0)&(ruido(o.shape[1],o.shape[0],5,3,seed)>.4);o[z,:3]=NV[5];return recorta(o)
def do_monte(seed):
    """o que a noite largou: pedra com neve em cima, galho, pinha, osso e lasca de menir"""
    r=random.Random(seed);L=[galho_caido(seed+k,r.randrange(26,46)) for k in range(3)]+cacos(seed,ROC,5,(10,20))
    for k in range(4):
        a=recorta(pedregulho(r.randrange(12,24),r.randrange(8,13),seed+k*3,ROC,None,7,3.));z=(a[...,3]>0)&(nd.distance_transform_edt(a[...,3]>0)<4)&(np.arange(a.shape[0])[:,None]<a.shape[0]*.45);a[z,:3]=NV[5];L.append(a)
    return L+[tom(recorta(peca('dead_Bones_shadow1_%d'%k)),(.82,.88,1.05),'14204a',.25) for k in (2,5)]
def monte_nevado(c,seed,L,trilha,ar_,elev,luz,fundo_,neve=.52,p=CH,relva_=None,gelo=(),lajes=(),nv=NV):
    """caminho de terra batida, relva de prata em volta, a neve nos baixios e pedra chata aflorando"""
    m=PR_[:7] if relva_ is None else relva_;cam=chao_calmo(c,seed,p,m,34,longe=ar_,tipo='terra',cam_=clareiras(seed,L,trilha,20,.16),mistura=CL_p(p,(.80,.82,.94)));H=CHAO+BARRA;yy=np.arange(H)[:,None]-BARRA
    n=fbm(LARG,H,120,30,seed+13,3)+(fbm(LARG,H,13,6,seed+15,2)-.5)*.085+.10*np.clip(1-(yy+6)/40.,0,1)+.12*np.clip((yy-120)/40.,0,1);z=n>1-neve+.06;w_=((linha(H,11,seed+17,2)-.5)*34).astype(int);z=np.stack([np.roll(q_,w_[i]) for i,q_ in enumerate(z)]);l_,k_=nd.label(nd.median_filter(z,9));t=nd.sum(np.ones_like(z),l_,np.arange(k_+1));z=(l_>0)&(t[l_]>700);mancha_de(c.terra,z,nv[1:],seed+14,3,.58);b_=z&~np.roll(z,-1,0);c.terra[b_,:3]=nv[2];b_=z&~np.roll(z,-2,0)&~b_;c.terra[b_,:3]=nv[3];c.neve=z   # a beira de baixo mostra a grossura da neve
    for q,(x,y,w,h) in enumerate(lajes):a=desgasta(lajedo(w,h,seed+q*7,ROC[:7],m),seed+q,.40,3,nv[2:],.60);sombra(c.terra,x+MARGEM,y+BARRA,w*.52,4,.62);base(c.terra,a,x+MARGEM,y+BARRA)
    if gelo:pocas_rasas(c,gelo,GEL,seed+3)
    margem_de(c,seed+700,ROC,elev,nv[1:] if neve>.4 else m,fundo_,luz=luz);return cam
def fundo_das_luas(c,seed,AR,s,f,L=lambda a:a,nuv=None):
    """a lua, nuvens finas, duas serras, a mata de pinheiros em três filas e a névoa entre elas"""
    r=random.Random(seed);c.camada('ceu',s,.02,-300);c.camada('nuvens',indexa(L(listras(1024,120,seed+9,ar(NV[1:5],AR,.45) if nuv is None else nuv,16,(110,330),(3,9))),12),.05,-250,3.);c.camada('bancos',indexa(L(bancos(1024,90,seed+5,ar(NV[1:6],AR,.55),5,(170,320),(32,70))),14),.08,-150,2.)
    c.camada('serra',L(rochedos(1024,120,seed+23,[(80,260,.70,.2),(280,190,.96,0),(470,240,.60,.6),(650,220,.86,.1),(830,250,.64,.8),(980,200,1.,.3)],p=ROC,mato=NV[2:],cor_=AR,f=f[0],df=.10)),.11,-126)
    for q,(w,n,h0,h1,fr,y,fo) in enumerate(((1100,46,34,66,.18,-92,f[1]),(1250,34,54,98,.29,-118,f[2]))):
        o=vazio(w,140)
        for k in range(n):base(o,pinheiro(r.randrange(h0,h1),seed+k*3+q),r.randrange(w),142,True)
        if q:
            for x in (180,700,1010):base(o,menir(r.randrange(50,80),seed+x,('agulha','dedo','laje')[x%3],None),x,142,True)
        c.camada('mata%d'%q,L(indexa(nevoa(o,AR,fo),14)),fr,y-22);c.nevoa(fr+.05,-52+q*8,48,AR,.34-.06*q,(-5,7)[q],seed+39+q)
    g=c.grupo(.50,1408)
    for k in range(19):
        x=int((k+r.uniform(.15,.85))*1408/19);q=k%5;a=L(indexa(nevoa((pinheiro(r.randrange(96,160),seed+k*7) if q in (0,2,3) else recorta(monte(r.randrange(80,150),r.randrange(24,46),seed+k*7,ROC,NV[2:],13)) if q==1 else B.moita(r.randrange(40,80),r.randrange(14,24),seed+k,PR_[:7])),AR,f[3]),14));g.poe(a,x,14,raiz(a,2.4,3,9,.92,0) if q!=1 else [a.shape[0],0,0,3,0])
    c.nevoa(.62,-38,38,AR,.22,-5,seed+45)
def pinhal(c,L):
    """pinheiros que balançam a ponta, cada um numa altura. L=[(x, dy, altura, semente)]"""
    for x,dy,h,s in L:a=pinheiro(h,s);c.vivo(a,x,dy,raiz(a,2.6,4,10,.90,.0),c.ga if dy<13 else c.gb,.9)
def tufos(c,L,p=None):
    for x,dy,k in L:a=B.moita(22+k%5*6,10+k%4*2,k,PR_[:7] if p is None else p);c.vivo(a,x,dy,raiz(a,1.6,2,6,.92,.05),c.gb,.7)
def lanterna_de_pedra(c,x,dy,seed,cor_='ffc060',f=.8,k='v'):
    """lanterna de pedra dos antigos, com neve no chapéu e fogo dentro"""
    W=34;H=52;b=Barro(W,H+4);b.chapa(forma(W,H+4,[(12,H+4),(13,30),(21,30),(22,H+4)],seed,1,8),esp=8,chanfro=4);b.chapa(forma(W,H+4,[(7,32),(8,26),(26,26),(27,32)],seed+1,1,8),z=3,esp=9,chanfro=3);b.chapa(forma(W,H+4,[(10,27),(10,13),(24,13),(24,27)],seed+2,1,8),z=1,esp=8,chanfro=3);b.chapa(forma(W,H+4,[(3,14),(9,7),(17,2),(25,7),(31,14)],seed+3,1,8),z=4,esp=9,chanfro=4);a=b.pinta([ROC],seed,amb=.2,dif=.74,mancha=.16);yy,xx=grade(W,H+4);z=(np.abs(xx-17)<4.6)&(yy>16)&(yy<25);a[z]=tinta(np.clip(1-np.hypot(xx-17,yy-21)/8,.2,.99),pal('a84c18 e89838 fcd870 fffce0') if k=='v' else pal('184a8c 3c94d8 98dcf8 f4ffff'),.1)[z];t=(np.arange(H+4)[:,None]<9)&(a[...,3]>0)&(ruido(W,H+4,6,3,seed)>.24);a[t,:3]=NV[5];c.em(recorta(contorna(a,'060a1c')[:H+3]),x,dy);c.acende(x,dy-32,118,cor_,f,.9,34,.8)
def saida_das_luas(c,x,seed,lado,k='v',cor_='ffc060'):
    """a passagem: duas pedras em pé, uma lanterna e o pinheiro novo"""
    v=(lambda a:a) if lado>0 else vira;c.em(v(menir(104,seed,'dedo','duas')),x,14);c.em(menir(58,seed+3,'partida','onda'),x-lado*46,19);lanterna_de_pedra(c,x+lado*34,20,seed,cor_,.7,k);pinhal(c,((x-lado*22,18,64,seed+5),));tufos(c,((x+lado*14,22,seed+7),(x-lado*66,20,seed+9)))
def acaba_luas(c,seed,mato,noite,rod_,sombra_,sol,po,alto,folhas_=None,estrelas_=26):
    assenta_tudo(c,seed,mato,(110,84));moldura(c,seed+3,mato,rod_,sombra_,sol,n=90,po=po,folhas=folhas_,noite=noite);c.op('l',c.brilho);cintila(c,seed,estrelas_,'d4e4fc ffffff fcb45c',-292,-100,.02)
PT=pal('02040e 060a1c 0c1430 162248 283a68 48608c')
PRATA=pal('5a6c98 8ca0c0 b8cade dceaf4 ffffff')
def luas1():
    """o pinheiral de prata: só a lua fria no céu, neve funda e as pedras dos antigos, nenhuma igual à outra"""
    AR='6c88b8';c=Noite('luas1','4a6494','0a1028',sx=.56,sy=.30,k=(.58,.64,.80),amb=(.82,.90,1.06));L=lambda a:CL(a,(.84,.92,1.04),(0,2,8))
    s=ceu_de('0a1238 141e50 22306c 344888 4c66a0 6c88b8 94acd0 c0d2e8',5,[(lua(40,PRATA,5),halo_da_lua(40,'c8dcfc',90),512,226)]);fundo_das_luas(c,201,AR,s,(.62,.50,.36,.20),L)
    monte_nevado(c,411,[(140,96,190,52),(560,88,240,56),(1080,100,270,60),(1600,90,250,56),(2000,98,160,50)],(94,32,42),(AR,.30),[(-70,70,-15),(240,110,-19),(620,60,-12),(1000,140,-21),(1400,60,-13),(1720,110,-20),(2140,60,-13)],'f0f8ff','0a1028',.56,gelo=((330,128,56,9),(1330,64,44,8),(1840,130,60,10)),lajes=((820,56,100,24),(1180,134,120,28),(1560,50,86,20)))
    pegadas(c,((60,96,17,17,.4),(700,120,15,17,-1.4),(1420,100,18,17,.3)),415);espalha(c,np.ones(c.terra.shape[:2],bool),do_monte(31),33,50,k=.74);E=c.em;saida_das_luas(c,18,3,-1,'a','8cc8ff')
    E(portico(120,132,43),1000,14);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),1000,170,45,ROC,20,(12,24),5)
    for x,dy,h,sd,fo,t in ((400,14,118,41,'agulha','cheia'),(462,19,66,42,'laje','minguante'),(700,13,96,47,'furada','onda'),(1216,16,84,48,'partida','estrela'),(1480,14,128,49,'dedo','duas'),(1548,20,58,50,'agulha','nada'),(1780,15,92,51,'laje','cheia')):E(menir(h,sd,fo,t),x,dy)
    E(velha(recorta(PC.deita(menir(84,53,'agulha','cheia'),78)),53),600,20);E(recorta(monte(150,54,55,ROC,NV[2:],14)),1640,10);E(recorta(monte(120,42,57,ROC,NV[2:],13)),860,12);E(garra(82,57),1340,13)
    pinhal(c,((150,8,168,31),(196,12,112,32),(300,9,140,33),(560,8,176,34),(640,11,104,35),(790,9,156,36),(1130,8,150,37),(1280,8,172,38),(1410,12,100,39),(1590,8,164,40),(1700,12,118,61),(1870,8,176,62),(1936,12,120,63)))
    lanterna_de_pedra(c,520,20,71,'8cc8ff',.8,'a');lanterna_de_pedra(c,920,20,73,'8cc8ff',.7,'a');lanterna_de_pedra(c,1090,21,75,'8cc8ff',.7,'a');lanterna_de_pedra(c,1840,20,77,'8cc8ff',.8,'a')
    tufos(c,((90,20,1),(250,22,3),(350,20,5),(660,22,7),(750,20,9),(960,24,11),(1170,20,13),(1250,22,15),(1440,20,17),(1610,20,19),(1740,22,21),(1900,20,23)));saida_das_luas(c,2030,4,1,'a','8cc8ff')
    acaba_luas(c,1190,PR_[:7],(.72,.80,1.0),PT,('0a1440',.26),('e8f4ff',.18),('ffffff','cce0ec'),((300,120,60,1),(720,110,56,1)));c.op('e','bando',12,-92,'#4a6090',7,'a');c.sons=[['vento',1024,1500,.6]];return enxuga(c)
def luas2():
    """o observatório: as duas luas juntas, a sombra lilás de um lado e o calor da outra chegando"""
    AR='8c78b0';c=Noite('luas2','5c4c84','100c20',sx=-.50,sy=.29,k=(.60,.56,.76),amb=(.86,.76,1.0));L=lambda a:CL(a,(.92,.82,.98),(8,0,6))
    s=ceu_de('100a34 201650 38246c 56388c 7a50a0 a470b0 cc98b8 ecc4bc',25,[(lua(30,PRATA,5),halo_da_lua(30,'c8d4fc',80),330,216),(lua(44,FG[1:],11,13),halo_da_lua(44,'f8a060',90),660,232)]);fundo_das_luas(c,301,AR,s,(.62,.50,.36,.20),L,ar(pal('8c5c98 c4849c f0b8a0'),AR,.2))
    monte_nevado(c,511,[(160,92,200,52),(600,100,250,58),(1060,94,300,66),(1560,98,260,58),(1980,92,160,50)],(94,34,38),(AR,.30),[(-70,70,-15),(200,90,-18),(520,60,-12),(1060,190,-21),(1480,60,-12),(1760,110,-19),(2140,60,-13)],'ffe0c8','100c20',.42,p=CL_p(CH,(1.06,.98,1.0),(8,0,0)),relva_=ar(PR_[:7],'5a3c84',.24),gelo=((420,126,54,9),(1450,60,46,8),(1700,132,56,10)),lajes=((760,130,110,26),(1300,136,100,24),(1880,52,92,22)),nv=ar(NV,'c890b0',.16))
    pegadas(c,((120,104,16,17,-.8),(900,112,18,17,.3),(1600,92,16,17,.9)),515);espalha(c,np.ones(c.terra.shape[:2],bool),do_monte(41),43,50,k=.74);E=c.em;saida_das_luas(c,18,5,-1)
    E(velha(observatorio(),81,.36,.62,8),1060,13);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),1060,190,83,ROC,20,(12,24),5);M=lambda w,h,sd,f:velha(beirada(PC.muro(w,h,sd,p=ROC[1:],capa=ROC[2:],topo=f,verde=NV[2:]),sd),sd+3,.36,.5);E(M(190,70,85,lambda u:.3+.7*u),900,4);E(M(180,60,87,lambda u:1-.6*u),1220,4)
    E(velha(ED(5),89,.40,.7),1240,19);E(recorta(PC.luz_(C.banco(),(.72,.76,1.),(6,8,20),.9)),950,21);E(velha(luneta_caida(),91,.42,.64),560,18);E(menir(88,71,'furada','minguante','fogo'),420,14);E(menir(112,75,'agulha','duas'),1640,14);E(menir(60,76,'partida','nada'),1700,19);E(recorta(monte(160,60,73,ROC,NV[2:],15)),700,11);E(recorta(monte(130,46,63,ROC,NV[2:],13)),1370,12);E(recorta(C.barril(5)),846,21);E(recorta(C.caixote(7)),1316,21)
    pinhal(c,((130,8,150,61),(260,8,172,62),(318,12,110,63),(480,9,130,64),(620,8,160,65),(800,8,150,66),(1460,8,172,67),(1520,12,120,68),(1790,8,166,69),(1860,12,116,70),(1950,9,150,71)))
    for x,dy,sd in ((980,20,93),(1144,20,95),(360,20,97),(1580,20,99),(1760,20,101)):lanterna_de_pedra(c,x,dy,sd,'ffc060',.85)
    c.acende(1060,-120,150,'ffb860',.36,.9,60,0)
    tufos(c,((90,20,1),(210,22,3),(460,20,5),(640,20,7),(760,22,9),(890,22,11),(1200,24,13),(1290,20,15),(1420,20,17),(1600,22,19),(1720,22,21),(1900,20,23)),ar(PR_[:7],'5a3c84',.24));saida_das_luas(c,2032,6,1)
    acaba_luas(c,2190,ar(PR_[:7],'5a3c84',.24),(.84,.72,.96),PT,('1c0c38',.26),('ffc890',.15),('ffe8dc','c8b4e0'),((300,110,56,-1),(620,90,46,1)));c.sons=[['vento',1024,1500,.6]];return enxuga(c)
def luas3():
    """a colina das garras: a lua de fogo tomou o céu e a neve ficou cor de brasa"""
    X=1250;AR='8c3c4c';c=Noite('luas3','5c2438','120610',sx=.44,sy=.26,k=(.60,.50,.58),amb=(.92,.62,.72));L=lambda a:CL(a,(.96,.62,.68),(10,0,4))
    s=ceu_de('18061c 2e0c2a 4c1636 702440 983848 c0544c e08058 f8bc80',35,[(lua(62,FG[1:],11,15),halo_da_lua(62,'ff9058',110),512,214)],150);fundo_das_luas(c,401,AR,s,(.62,.50,.36,.20),L,pal('5c1c34 8c3440 c45c4c'))
    monte_nevado(c,611,[(160,96,200,54),(640,92,260,58),(X,96,330,68),(1760,98,250,56),(2040,94,120,46)],(94,34,36),(AR,.28),[(-70,70,-15),(240,100,-19),(640,70,-13),(900,60,-18),(1600,70,-13),(1820,110,-20),(2140,60,-13)],'ffb890','120610',.40,p=CL_p(CH,(1.10,.86,.88),(10,0,0)),relva_=ar(PR_[:7],'5c2040',.36),gelo=((360,128,54,9),(1640,132,56,9)),lajes=((520,54,100,24),(860,134,110,26),(1840,52,96,22)),nv=ar(NV,'f09078',.22))
    livre=lambda x:not X-240<x<X+240;pegadas(c,((80,100,18,17,-.3),(520,112,20,17,-.6),(1560,96,18,17,.5)),615);espalha(c,np.ones(c.terra.shape[:2],bool),do_monte(51),53,42,k=.74,livre=livre);E=c.em;saida_das_luas(c,18,7,-1)
    E(recorta(monte(350,70,81,ROC,NV[2:],18)),X,9)
    for x,h,sd,l,dy in ((X-206,144,83,1,14),(X-140,108,84,1,18),(X+206,144,85,-1,14),(X+140,108,86,-1,18)):E(velha(garra(h,sd,l),sd,.36,.62),x,dy)
    E(menir(124,87,'laje','minguante','fogo'),X,2);c.acende(X,-70,190,'ff7838',.60,.9,64,.9);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),X,210,89,ROC,22,(12,24),6)
    for x,dy,h,sd,fo,t,k in ((400,14,104,99,'dedo','minguante','fogo'),(462,19,60,101,'partida','estrela','fogo'),(760,14,84,103,'furada','onda','fogo'),(1700,14,116,105,'agulha','duas','fogo'),(1764,20,62,107,'laje','cheia','fogo')):E(menir(h,sd,fo,t,k),x,dy)
    E(recorta(monte(130,50,109,ROC,NV[2:],13)),880,12);E(recorta(monte(160,74,111,ROC,NV[2:],15)),2000,10)
    for x,dy,q in ((560,20,3),(690,22,5),(1540,21,7),(1880,21,9)):E(ossos_(q),x,dy)
    pinhal(c,((130,8,150,121),(230,8,172,122),(290,12,116,123),(620,8,164,124),(830,12,108,125),(940,8,150,126),(1590,8,170,127),(1650,12,112,128),(1850,8,160,129),(1930,12,120,130)))
    for x in (X-96,X+96):braseiro(c,x,20,'v',.95,50);c.acende(x,-36,180,'ff8a40',.62,.9,60,.9)
    for x,dy,sd in ((350,20,131),(700,20,133),(1600,20,135),(1820,20,137)):lanterna_de_pedra(c,x,dy,sd,'ff9850',.85)
    tufos(c,((90,20,1),(190,22,3),(320,20,5),(500,20,7),(590,22,9),(800,20,11),(920,20,13),(1560,22,15),(1670,20,17),(1740,22,19),(1910,20,21)),ar(PR_[:7],'5c2040',.36));saida_das_luas(c,2056,8,1)
    acaba_luas(c,3190,ar(PR_[:7],'5c2040',.36),(.86,.52,.62),PT,('20081c',.28),('ff9860',.12),('ffd0a8','e88878'),((300,110,54,1),(560,90,46,-1)),None,16);c.solta('brasa',22,['ffc080','f07838'],-112,150);c.sons=[['vento',1024,1500,.7],['fogo',X,280,.35]];return enxuga(c)
def ossos_(seed):return tom(recorta(peca('dead_Bones_shadow1_%d'%((2,5)[seed%2]))),(.90,.84,.92),'2a1430',.3)
if __name__=='__main__':roda_vivo('luas',[luas1,luas2,luas3],'Noite de Duas Luas (quest do nível 45).')
