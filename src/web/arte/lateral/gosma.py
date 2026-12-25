# Mundo de Gosma (quest do nível 10, 24/12/2026): tudo aqui já foi engolido uma vez. 1: a boca do esgoto, onde a gosma cai de um cano partido para cá.
# 2: o campo das bolhas, com o que a gosma engoliu parado lá dentro. 3: a sala do Rei Gosma, em volta da coroa afundada.
from mundos import *
import esgoto as EG,dungeon_cursed as DC,bosque as BO
from ceus import Rio
from arena import lamina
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
def coroa_velha():
    """a coroa depois de anos no brejo: ouro escurecido nas baixadas, riscos, pancadas e limo; o brilho só sobra no fio das pontas"""
    a=coroa_afundada();h,w=a.shape[:2];v=a[...,:3].astype(int);o=(v[...,0]>v[...,1])&(v[...,1]>v[...,2]+16)&(a[...,3]>0);n=fbm(w,h,34,26,117,3);k=np.where(n>.56,.60,np.where(n>.47,.76,.90));k=np.where(v.sum(-1)>560,np.maximum(k,.84),k);a[o,:3]=np.clip(a[o,:3]*np.stack([k*.94,k*.86,k*.80],-1)[o],0,255).astype(np.uint8);yy,xx=grade(w,h);r=random.Random(119)
    for _ in range(16):
        x,y=r.randrange(20,w-20),r.randrange(14,h-40);l=r.randrange(8,26);s=r.choice((-1,1))*r.uniform(.3,1.1)
        for j in range(l):
            X,Y=int(x+j),int(y+j*s)
            if 0<=Y<h-1 and X<w and o[Y,X]:a[Y,X,:3]=(a[Y,X,:3]*.55).astype(np.uint8);a[Y+1,X,:3]=np.clip(a[Y+1,X,:3]*1.25,0,255) if o[Y+1,X] else a[Y+1,X,:3]
    trinca(a,121,pal('2a1406 5a300c 96601a d09a34 f0c85c fcea9c'),7,comp=(8,24));hera(a,123,LIM[1:],.40,(4,22));return recorta(a)
def osso_na_gosma(seed):return recorta(ossada_solta(1+seed%3))
def barril_(seed):return recorta(C.barril(seed,20,25))
BAR=pal('14140e 26261a 3c3a26 565234 706a46 90865a b2a678 d0c698')     # barro ensopado
LIM=pal('0c1c10 183218 284c22 3c682e 58883c 82aa50 b4cc76')              # limo e capim
CL=lambda a,k,s=(0,0,0):PC.luz_(a,k,s,1.)
def CL_p(p,k,s=(0,0,0)):return np.clip(p.astype(float)*np.array(k)+np.array(s),0,255).astype(np.uint8)
def velha(a,seed,f=.42,q=.60,n=6):return desgasta(a,seed,f,n,LIM[1:],q)
def suja(a,seed,n=26):
    """a gosma leva junto o que toca: folha, caco e areia presos nela, e a parte de baixo turva de barro"""
    a=recorta(a).copy();h,w=a.shape[:2];m=a[...,3]>0;d=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1];yy,xx=grade(w,h);r=random.Random(seed);t=np.clip((yy-h*.62)/(h*.38),0,1)*.34*(fbm(w,h,20,12,seed,3)>.42);t=np.floor(t*5)/5;a[...,:3]=(a[...,:3]*(1-t[...,None])+np.array(BAR[2])*t[...,None]).astype(np.uint8)
    k=np.round((1+(fbm(w,h,26,16,seed+1,3)-.5)*.55)*8)/8;z=m&(d>2);a[z,:3]=np.clip(a[z,:3]*k[z][:,None],0,255).astype(np.uint8);ys,xs=np.where(m&(d>5))
    for _ in range(int(n*w*h/9000)+3 if len(ys) else 0):
        q=r.randrange(len(ys));x,y=xs[q],ys[q];p=(BAR,PM,LIM)[r.randrange(3)]
        for dx,dy,c_ in ((0,0,4),(1,0,3),(0,1,2),(1,1,1),(2,1,1))[:r.choice((2,4,5))]:
            if 0<=y+dy<h and 0<=x+dx<w and m[y+dy,x+dx]:a[y+dy,x+dx,:3]=p[c_]
    return recorta(BO.pe_solto(a,seed+5,5))
def brejo(c,seed,abre=(),falta=.10,meia=50,mato=LIM,barro=BAR,p=None,mistura=.42):
    """laje molhada que afunda no barro, com limo nas beiras e água rasa nas baixadas"""
    T=piso_de(c,seed,PM if p is None else p,barro,meia,92,28,abre,falta,mato,mistura);H=CHAO+BARRA;m=~T&(fbm(LARG,H,70,22,seed+71,3)>.60);c.terra[m,:3]=(c.terra[m,:3]*np.array([.74,.82,.80])).astype(np.uint8);z=T&(fbm(LARG,H,40,16,seed+73,3)>.64);v=mato[np.clip((fbm(LARG,H,14,7,seed+74,2)*5+.6).astype(int),0,5)];c.terra[z,:3]=(c.terra[z,:3]*.62+v[z]*.38).astype(np.uint8);lis=aquieta(c.terra,256,3);c.terra[~T]=lis[~T];c.terra=PC.pisado(PC.pisado(c.terra,seed+41,.62),seed+43,.45,-22,46);return T
def poca_viva(c,x,y,rx,ry,p,seed,luz=.62):
    """poça de gosma acesa: fundo escuro, beira grossa, o clarão em volta e as bolhas que estouram"""
    w=rx*2+22;h=ry*2+14;yy,xx=np.mgrid[0:h,0:w].astype(float);m=quebra(((xx-w/2)/rx)**2+((yy-h/2)/ry)**2<1,seed,5,13);r=random.Random(seed)
    for k in range(5):q_=r.random()*6.28;q=1.15+r.random()*.4;R_=r.uniform(2,5);m|=((xx-w/2-math.cos(q_)*rx*q)/R_)**2+((yy-h/2-math.sin(q_)*ry*q)/(R_*.55))**2<1
    X=x-w//2;Y=y-h//2;s=c.terra[Y+BARRA:Y+BARRA+h,X+MARGEM:X+MARGEM+w];b=nd.binary_dilation(m,iterations=2)&~m;s[b,:3]=(s[b,:3]*.5).astype(np.uint8);H=['%02x%02x%02x'%tuple(q) for q in p];A=Rio.da_mascara(m,X,Y,seed);A.mapa(vazio(LARG,HOR+28),0,dict(p=[H[0],H[1],H[2],H[2],H[3],H[3],H[4],H[5]],e=[H[6],H[5]],v=[2,4],b=H[6],k=.8),tons=8,fundo=2.0,raso=2.6,rasura=3,longe=.4,beira_forte=.9,agita=.7)
    co='#'+H[4];c.SL.append(A.p);c.brilho+=[[x,y,int(rx*1.4),co,.40]];c.fontes.append((x,y,rx*2.4,H[4],luz,.5));c.BO+=[[x+k*rx*.4,y-1,16+k*3,1.5,'#'+H[5],3,7+k,1] for k in (-1,0.2,1.1)]
SV=pal('12300c 285810 448018 66ac24 98d838 c8f468 f0ffb0');SA=pal('0a2c30 104c50 1a7470 2ca090 58d0b0 9cf0d0 e4fff0');SO=pal('30240a 584410 8c7018 bc9c28 e4cc48 fcec88 fffcd0')
def fundo_de_gosma(c,seed,AR,s,f,L=lambda a:a,p1=G,p2=GA):
    """nuvens baixas, arcos de esgoto que ficaram de pé, montes que escorrem e fios que pendem do alto, cada fileira mais perto da cor do ar"""
    r=random.Random(seed);c.camada('ceu',indexa(s,40),.02,-300);c.camada('nuvens',indexa(L(bancos(1024,110,seed+9,ar(PM[2:],AR,.62),5,(180,340),(40,82))),14),.06,-214,3.)
    c.camada('arcos',L(indexa(nevoa(arcos_quebrados(1024,240,seed+11,TIJ,((130,230,190,.72),(420,190,150,.70),(660,250,214,.74),(910,180,164,.70)),LIM[1:]),AR,f[0]),14)),.10,-232)
    o=vazio(1100,170)
    for k,(x,w,h) in enumerate(((90,210,88),(300,150,60),(520,250,120),(760,170,70),(960,230,104))):base(o,suja(monte_de_gosma(w,h,seed+k*3,p2 if k%3==2 else p1,0,5),seed+k),x,172,True)
    for k in range(20):base(o,junco(r.randrange(20,44),seed+k,LIM,None,7,20),r.randrange(1100),172,True)
    c.camada('montes',L(indexa(nevoa(o,AR,f[1]),16)),.18,-164);c.nevoa(.22,-60,56,AR,.32,-4,seed+39);g=c.grupo(.27,1300)
    for k,(x,h) in enumerate(((60,190),(240,150),(290,210),(600,170),(840,220),(900,140),(1160,190))):a=fio_de_gosma(h,seed+k,p1 if k%3 else p2,5.+k%3*2);a=pinga(a[int(a.shape[0]*.5):][::-1],22);g.pendura(L(indexa(nevoa(a,AR,f[2]+.08),10)),x,-300,[0,a.shape[0],2.6,4,0])
    o=vazio(1250,150)
    for k in range(11):
        x=int((k+r.uniform(.15,.85))*1250/11);q=k%4;a=(lambda:PC.muro(r.randrange(80,170),r.randrange(50,110),seed+k,p=PM[1:],capa=PM[2:],verde=LIM,topo=lambda u:.4+.6*abs(math.sin(u*4+k))),lambda:monte_de_gosma(r.randrange(90,150),r.randrange(40,74),seed+k,p2,2,4),lambda:PC.fuste(.62,seed+k,quebrada=16),lambda:arbusto(r.randrange(14,24),seed+k,LIM))[q]();base(o,recorta(a),x,152,True)
    c.camada('ruinas',L(indexa(nevoa(o,AR,f[2]),18)),.36,-140);c.nevoa(.42,-46,42,AR,.26,7,seed+41);g=c.grupo(.52,1408)
    for k in range(20):
        x=int((k+r.uniform(.15,.85))*1408/20);q=k%5
        if q in (0,2,3):a=L(indexa(nevoa(junco(r.randrange(38,78),seed+k*7,LIM,OC_ if q==2 else None,11,34),AR,f[3]),12));g.poe(a,x,14,raiz(a,3.4,3,8,.92,0))
        else:a=(suja(monte_de_gosma(r.randrange(60,130),r.randrange(24,56),seed+k*7,p1 if q==1 else p2),k) if q==1 else pedregulho(r.randrange(40,90),r.randrange(18,34),seed+k*7,PM));a=L(indexa(nevoa(recorta(a),AR,f[3]),16));g.poe(a,x,14,[a.shape[0],0,0,3,0])
    c.nevoa(.64,-38,38,AR,.18,-5,seed+45)
OC_=pal('3a2412 6a4420 a07038 d0a464')
def juncal(c,L,p=LIM):
    """touceiras altas de junco, que o vento deita"""
    for x,dy,h,s in L:a=junco(h,s,p,OC_ if s%2 else None,11,int(h*.6)+10);c.vivo(a,x,dy,raiz(a,3.6,3,8,.92,.0),c.ga if dy<13 else c.gb,.7)
def moitas_(c,L,p=LIM):
    for x,dy,k in L:c.moita(x,dy,k,p=p,r=8+k%6)
def poe_gosma(c,x,dy,w,h,s,p=G,luz=None,**k):
    """monte de gosma no caminho: o dorso treme devagar, o pé fica preso no barro"""
    a=suja(monte_de_gosma(w,h,s,p,**k),s);c.vivo(a,x,dy,[a.shape[0],0,1.6,3,0],c.gb,.8);c.fontes.append((x,dy-h*.4,w*.9+30,luz or '%02x%02x%02x'%tuple(p[4]),.30,.8))
def lampiao(c,x,dy,h=84,f=.85,cor_='ffc060'):
    """lampião de rua torto, de ferro, com a luz de quem passou antes"""
    b=vazio(30,h);tubo(b,[(9,h,2.4),(8,h*.5,2.),(10,16,1.8),(17,8,1.6),(22,12,1.4)],FER,x,casca=.2,fios=1);l=peca('votive');cola(b,l,22-l.shape[1]//2,12);a=contorna(b,'0c0a0c');c.em(a,x,dy);c.acende(x+7,dy-h+22,128,cor_,f,.9,40,.8)
def saida_da_gosma(c,x,seed,lado):
    """a passagem: um pilar de tijolo do esgoto, com a gosma por cima, lampião e junco no pé"""
    v=(lambda a:a) if lado>0 else vira;a=velha(EG.pilar_(118,26,seed,TIJ),seed,.44,.52);h,w=a.shape[:2];o=vazio(w+34,h+16);cola(o,a,17,16);b=Barro(w+34,h+16);cx=(w+34)/2;b.bola(cx,18,w*.62,13,rz=10,k=6)
    for q,l in ((-13,40),(-2,22),(9,58)):b.tubo([(cx+q,20,5.4),(cx+q+1,20+l*.6,3.2),(cx+q,20+l,4.6)],z=6,k=4)
    cola(o,suja(geleia(b,G,seed,bolhas=5),seed),0,0) if 0 else cola(o,geleia(b,G,seed,bolhas=5),0,0);c.em(v(recorta(o)),x,15);c.em(recorta(pedregulho(34,18,seed+3,PM)),x-lado*30,20);lampiao(c,x+lado*36,18,78,.8);juncal(c,((x-lado*46,17,40,seed+5),));c.moita(x+lado*18,21,seed+7,p=LIM,r=9)
def tralha(seed):
    """o que a gosma cuspiu: caco de tijolo, osso, elmo amassado, tábua e folha"""
    L=cacos(seed,TIJ,4,(9,18))+cacos(seed+9,PM,3,(9,18))+[deitada(elmo(seed,.7),seed,.7),recorta(PC.deita(recorta(lamina(34,seed)),76))];L+=[tom(recorta(peca('dead_Bones_shadow1_%d'%k)),(.90,.94,.74),'24301c',.22) for k in (2,5)];o=vazio(30,8);C.viga(o,1,4,28,5,2.,seed,pal('140e16 2a1c18 453026 634a34 826848 a38a62'));return L+[contorna(o,'140e10')]
def pinga(a,n=16):
    """a ponta de baixo do fio afina até virar gota, em vez de acabar num corte"""
    a=recorta(a).copy();h=a.shape[0];n=min(n,h-2);xx=np.arange(a.shape[1])
    for k in range(n):
        q=np.where(a[h-n+k,:,3]>0)[0]
        if len(q):u=(k+1)/n;w=len(q)*(1-u)**.8 if u<.7 else (2.6 if .74<u<.95 else 1.2);a[h-n+k,np.abs(xx-(q[0]+q[-1])/2)>max(.6,w/2)]=0
    return a
def cipos_do_alto(c,L,seed,noite):
    """moldura do alto: cipó e fios de gosma que pendem perto de quem olha"""
    g=c.grupo(1.15,1500,True,1);r=random.Random(seed);P=CL_p(LIM,(.34,.40,.36))
    for x,n,h,*_ in L:
        for k in range(7):
            q=k%3;a=fio_de_gosma(int(h*r.uniform(.5,1.)),seed+x+k,CL_p(G,(.42,.46,.42)),3.6) if q==1 else cipo(int(h*r.uniform(.5,1.2)),seed+x+k,P,.5);a=PC.luz_(a,noite,(0,0,0),1.);a=pinga(a[int(a.shape[0]*.45):][::-1]) if q==1 else a;g.pendura(indexa(recorta(a),8),int(x*1.15)+(k-3)*17+r.randrange(-6,7),-r.randrange(2,10),[0,a.shape[0],3.4,4,0])
def acaba_gosma(c,seed,mato,noite,rod_,sombra_,sol,po,alto,folhas_):
    def aguas():
        for A in c.SL:c.mapas.append(A);c.op('a',len(c.mapas)-1)
    assenta_tudo(c,seed,mato,(110,84),(aguas,));moldura(c,seed+3,mato,rod_,sombra_,sol,n=90,po=po,folhas=folhas_,noite=noite);c.op('v',c.BO);c.op('l',c.brilho);cipos_do_alto(c,alto,seed+9,noite);c.solta('brasa',14,['ecfca0','b4e858'],-112,150)
PT=pal('06100c 0c1c12 163020 24482c 3a683a 6c9450')
def gosma1():
    """a boca do esgoto: manhã abafada, o cano partido por onde a gosma entrou e o brejo que ela fez"""
    AR='b4bc80';c=Noite('gosma1','a0ac74','1c2414',sx=-.50,sy=.30,k=(.60,.62,.56),amb=(.96,1.0,.88));c.SL=[];c.BO=[];L=lambda a:CL(a,(.98,1.0,.90),(4,4,0))
    s=ceu(1024,300,'4c7058 648864 84a070 a4b87c c0c888 d4d494 e4deA0 f0e8b8'.lower(),5,.07,.12,1.7);cola(s,listras(1024,90,26,pal('8ca470 b4c084 dcd8a0'),12,(70,240),(2,6)),0,170);fundo_de_gosma(c,201,AR,s,(.62,.46,.34,.20),L)
    brejo(c,411,abre=((400,80),(1430,70)));margem_de(c,1111,PM,[(-70,70,-14),(160,70,-11),(420,120,-20),(800,60,-12),(1060,100,-19),(1420,90,-13),(1740,110,-20),(2140,60,-13)],LIM,'1c2414',luz='f0f4b0');pocas_rasas(c,((250,120,50,8),(860,60,40,7),(1330,130,56,9),(1900,96,44,8)),pal('24382c 40604c 64886c 94b088 dcE8b8'.lower()),5)
    for x,y,rx,ry,p,sd in ((420,46,86,15,SV,3),(610,128,40,9,SV,5),(1010,96,56,11,SV,7),(1240,58,30,7,SA,9),(1600,120,58,12,SV,11),(1800,54,34,7,SA,13),(110,96,34,8,SV,15)):poca_viva(c,x,y,rx,ry,p,sd,.40)
    espalha(c,np.ones(c.terra.shape[:2],bool),tralha(31),33,52,k=.74);E=c.em;saida_da_gosma(c,18,3,-1);X=420
    a,lx,ly=cano(5);W_=a.shape[1];E(velha(a,51,.36,.56,8),X,10);JO=(jorro(48,int(a.shape[0]-ly)+10,9),8,X+lx-W_/2,20,7);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),X,200,53,TIJ,20,(12,26),6)
    M=lambda w,h,sd,f,p=TIJ:velha(beirada(PC.muro(w,h,sd,p=p,capa=PM[2:],topo=f,verde=LIM),sd),sd+3,.5);E(M(180,74,81,lambda u:1-.7*u),600,2);E(M(150,60,83,lambda u:.3+.7*abs(math.sin(u*3)),PM[1:]),960,2);E(velha(K.ruina_gotica(117),55,.40,.56,7),1400,12);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),1390,150,57,PM,19,(14,28),6);E(M(190,82,85,lambda u:.4+.6*u),1760,0)
    poe_gosma(c,X-92,17,96,36,41);poe_gosma(c,X+100,18,74,28,43,GA);poe_gosma(c,700,12,120,58,45);poe_gosma(c,1070,16,84,38,47);poe_gosma(c,1500,15,118,50,49);poe_gosma(c,1690,12,150,72,51,GA);poe_gosma(c,1880,17,80,32,53)
    E(velha(O.feixe(130,7,TIJ,30),59,.44,.56),1180,13);E(barril_(3),1560,20);E(recorta(C.caixote(7)),860,19);E(barril_(7),1820,21);E(velha(lamina(76,5,inc=14),61,.6),716,8)
    for x,dy in ((230,18),(790,18),(1290,18),(1960,18)):lampiao(c,x,dy,82+x%9,.55)
    juncal(c,((100,8,58,3),(250,10,66,5),(560,14,48,7),(650,9,70,8),(840,8,62,9),(1000,14,44,11),(1140,9,64,12),(1250,9,56,13),(1330,14,46,15),(1600,9,66,17),(1840,9,58,19),(1930,14,46,20)));moitas_(c,((70,20,1),(320,20,3),(540,22,5),(760,20,7),(930,20,9),(1120,22,11),(1310,20,13),(1460,22,15),(1640,22,17),(1790,20,19),(1990,20,21)));saida_da_gosma(c,2030,4,1);c.antes_=0
    acaba_gosma(c,1190,LIM,(.86,.92,.74),PT,('28381c',.26),('f8f8b0',.16),('f4f0b8','c8dc80'),((330,120,60,1),(680,100,46,-1)),(('4c6a28','a0b850'),('7a6a30','c0ac5c')));c.quadros([JO]);c.f.insert(next(i for i,o in enumerate(c.f) if o[0]=='i' and o[1]=='plano')+1,c.f.pop());c.sons=[['vento',1024,1500,.4],['agua',X,520,.7]];return enxuga(c)
def gosma2():
    """o campo das bolhas: noite fria, o verde-água aceso no chão e as colunas de gosma que ligam o brejo ao alto"""
    AR='2c6468';c=Noite('gosma2','164048','06141a',sx=.44,sy=.28,k=(.60,.70,.74),amb=(.56,.76,.80));c.SL=[];c.BO=[];L=lambda a:CL(a,(.60,.78,.80),(0,6,10))
    s=ceu(1024,300,'04121c 08222e 0e3842 185054 2a6c68 44887c 68a690 98c4a4',25,.07,.12,1.7);r=random.Random(5)
    for _ in range(90):x=r.randrange(1024);y=r.randrange(140,250);s[y,x,:3]=pal('dcf4dc' if r.random()>.7 else '5c9c94')[0]
    fundo_de_gosma(c,301,AR,s,(.62,.46,.34,.20),L,GA,G)
    brejo(c,511,abre=((720,70),(1500,80)),meia=54);margem_de(c,2111,PM,[(-70,70,-14),(280,120,-20),(640,60,-12),(920,90,-18),(1200,120,-21),(1560,60,-13),(1720,100,-19),(2140,60,-13)],LIM,'06141a',luz='a0e8c8');pocas_rasas(c,((180,70,44,8),(560,126,52,8),(1420,74,48,8),(1960,120,46,8)),pal('0c2c34 185054 2c7470 58a090 b0e4c8'),7)
    for x,y,rx,ry,p,sd in ((300,54,70,13,SA,3),(470,132,46,10,SV,5),(700,84,40,9,SA,7),(1000,132,60,12,SA,9),(1190,48,96,15,SA,11),(1340,128,38,9,SV,13),(1570,96,56,11,SV,15),(1800,60,44,9,SA,17),(1880,134,48,10,SA,19)):poca_viva(c,x,y,rx,ry,p,sd,.70)
    espalha(c,np.ones(c.terra.shape[:2],bool),tralha(41),43,52,k=.74);E=c.em;saida_da_gosma(c,18,5,-1);M=lambda w,h,sd,f,p=TIJ:velha(beirada(PC.muro(w,h,sd,p=p,capa=PM[2:],topo=f,verde=LIM),sd),sd+3,.5)
    E(M(190,80,91,lambda u:.3+.7*u,PM[1:]),560,0);E(M(170,70,93,lambda u:1-.6*u),1420,2);E(M(150,60,95,lambda u:.4+.6*abs(math.sin(u*4)),PM[1:]),1900,2)
    E(velha(A.coluna(134,13,TIJ,3,1),63,.44,.56),880,13);E(velha(A.coluna(60,13,TIJ,5,-1),65,.44,.56),946,18);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),915,140,67,TIJ,21,(14,30),6)
    poe_gosma(c,300,12,200,96,71,GA);poe_gosma(c,424,17,84,34,73);poe_gosma(c,1190,13,240,72,77,GA);poe_gosma(c,1050,18,80,32,75);poe_gosma(c,1680,12,140,82,79);poe_gosma(c,1780,17,90,38,81,GA)
    for x,lr,p,sd in ((716,7.,G,23),(1520,8.,G,27),(1590,5.,GA,29)):a=recorta(BO.pe_solto(fio_de_gosma(304,sd,p,lr),sd,6));c.vivo(a,x,13,[a.shape[0]-20,24,2.2,4,0],c.ga,.6);c.acende(x,-40,120,'58d0b0' if p is GA else 'a0d850',.40,.9,None,.6)
    E(barril_(11),1310,21);E(recorta(C.caixote(3)),1090,22);E(velha(lamina(90,7,inc=-16),69,.6),330,6);E(velha(cresce(elmo(3,1.5),1.,3) if 0 else elmo(3,1.6),71,.5,.6),500,20);E(velha(O.feixe(120,9,TIJ,-26),73,.44,.56),1860,14)
    for x,dy in ((150,18),(800,18),(1360,18),(1960,18)):lampiao(c,x,dy,84,.8)
    juncal(c,((96,8,60,3),(200,9,70,5),(470,9,58,7),(600,13,48,8),(780,9,66,9),(1000,9,60,11),(1330,9,64,13),(1470,13,48,15),(1620,13,44,16),(1740,8,68,17),(1840,9,58,19),(1990,9,62,21)));moitas_(c,((70,20,1),(230,22,3),(390,20,5),(540,22,7),(740,20,9),(860,22,11),(1010,22,13),(1240,22,15),(1400,20,17),(1550,20,19),(1730,22,21),(1890,20,23)));saida_da_gosma(c,2032,6,1)
    N=ar(LIM,'0c3c48',.42);acaba_gosma(c,2190,N,(.50,.70,.74),pal('040c10 081a20 103038 1c4a50 306c6c 5c9c90'),('04141c',.30),('80f0c8',.10),('b0ecd0','58a8a0'),((110,110,56,-1),(540,90,44,1),(900,100,52,-1)),(('1c4a44','5c9c84'),('2c5c4c','88bc94')))
    c.sons=[['vento',1024,1500,.4],['agua',1190,520,.5]];return enxuga(c)
def gosma3():
    """a sala do Rei Gosma: fim de tarde doente, cor de ouro velho, em volta da coroa que afundou"""
    X=1250;AR='8c7c40';c=Noite('gosma3','5c5028','14120a',sx=-.42,sy=.26,k=(.62,.60,.54),amb=(.84,.78,.58));c.SL=[];c.BO=[];L=lambda a:CL(a,(.82,.76,.54),(6,2,0))
    s=ceu(1024,300,'241e10 3a3018 584820 78622a 988038 b89c4c d4b868 ecd490',35,.07,.12,1.7);cola(s,listras(1024,100,26,pal('8c742c b89848 e4c470'),12,(70,240),(2,6)),0,176);fundo_de_gosma(c,401,AR,s,(.62,.46,.34,.20),L)
    brejo(c,611,abre=((X,200),(640,60)),meia=60,mistura=.34);margem_de(c,3111,PM,[(-70,70,-14),(240,110,-20),(640,70,-12),(880,70,-18),(1620,70,-13),(1800,110,-20),(2140,60,-13)],LIM,'14120a',luz='ffe890');pocas_rasas(c,((160,120,46,8),(560,70,44,7),(1560,130,50,8),(1960,72,44,8)),pal('2c2c18 4c4a24 747038 a89c54 ecdc94'),9)
    for x,y,rx,ry,p,sd in ((270,58,60,12,SO,5),(560,134,50,10,SO,7),(1820,64,46,9,SO,11),(1930,134,46,10,SO,13)):poca_viva(c,x,y,rx,ry,p,sd,.45)   # no meio da sala não há poça: ali poça é golpe do Rei Gosma
    livre=lambda x:not X-240<x<X+240;espalha(c,np.ones(c.terra.shape[:2],bool),tralha(51),53,46,k=.74,livre=livre);E=c.em;saida_da_gosma(c,18,7,-1);M=lambda w,h,sd,f,p=TIJ:velha(beirada(PC.muro(w,h,sd,p=p,capa=PM[2:],topo=f,verde=LIM),sd),sd+3,.5)
    E(M(190,96,111,lambda u:.25+.75*u),X-230,6);E(M(190,96,113,lambda u:1-.75*u),X+230,6);a=coroa_velha();E(a,X,16);c.acende(X,-70,190,'ffd860',.20,.9,70,.9);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),X,280,117,PM,22,(12,26),8)
    for x,lr,p,sd in ((X-226,10.,G,31),(X+222,8.,GA,33)):a=recorta(BO.pe_solto(fio_de_gosma(304,sd,p,lr),sd,6));c.vivo(a,x,14,[a.shape[0]-20,24,2.2,4,0],c.gb,.6);c.acende(x,-30,120,'a0d850',.36,.9,None,.6)
    poe_gosma(c,X-176,19,84,32,91);poe_gosma(c,X+172,19,76,28,93,GA);poe_gosma(c,270,12,170,100,95,GA);poe_gosma(c,610,16,76,36,97);poe_gosma(c,820,13,116,50,99);poe_gosma(c,1790,12,150,82,101)
    E(M(180,76,121,lambda u:.4+.6*abs(math.sin(u*3)),PM[1:]),500,0);E(M(160,66,123,lambda u:1-.5*u),1880,2);E(velha(O.feixe(150,11,TIJ,0),125,.44,.56),560,13);E(velha(O.feixe(96,13,TIJ,26),127,.44,.56),660,16);E(barril_(13),380,20);E(velha(A.coluna(140,13,TIJ,7,-1),129,.44,.56),1620,13);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),1640,110,131,TIJ,20,(14,28),5);E(velha(lamina(96,9,inc=12),133,.6),296,5);E(velha(elmo(9,1.5),135,.5,.6),900,20)
    for x,dy in ((150,18),(450,18),(930,18),(1540,18),(1970,18)):lampiao(c,x,dy,84,.7)
    juncal(c,((96,8,58,3),(180,9,66,5),(400,9,60,7),(700,9,64,9),(760,13,48,10),(900,9,58,11),(1570,9,60,13),(1700,13,46,15),(1890,9,66,17),(1960,9,56,19)));moitas_(c,((70,20,1),(340,22,3),(480,20,5),(640,22,7),(760,20,9),(960,20,11),(1520,20,13),(1660,22,15),(1850,22,17),(1940,20,19)));saida_da_gosma(c,2056,8,1)
    N=ar(LIM,'5c4c20',.32);acaba_gosma(c,3190,N,(.80,.72,.50),PT,('1c180c',.28),('ffe07c',.12),('fff0b0','d8c060'),((280,110,54,1),(560,90,46,-1)),(('5a5020','b8a448'),('6a4c20','c08c44')));c.sons=[['vento',1024,1500,.4],['agua',X,620,.6]];return enxuga(c)
if __name__=='__main__':roda_vivo('gosma',[gosma1,gosma2,gosma3],'Mundo de Gosma (quest do nível 10).')
