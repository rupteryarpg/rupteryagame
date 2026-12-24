#!/usr/bin/env python3
"""Rei Gosma, chefe da quest Gosma de Outro Mundo: um monte de gosma que engoliu um rei inteiro e ficou com a coroa.
  python3 arte/rei_gosma.py [folha.png]
O corpo é a mesma gosma do mapa (lateral/gosma.py): escura no miolo, acesa na beira fina, com o que ele engoliu boiando devagar lá dentro."""
from chefe_kit import *
from colosso import elmo,espada
W,H,CX,PE=236,252,118,238
G=pal('04120c 0a2a1a 124a28 1e7034 3c9a3c 74c444 b4e858 ecfca0');OU=pal('2a1406 5a300c 96601a d09a34 f0c85c fcea9c fffbe0');RB=pal('2a0614 6c1028 b4283c ec6464 ffc0b0');SF=pal('06203a 0c4c78 2890c8 78d4f0 e0fcff')
OSS=pal('2a1e26 6c5a54 a89880 dccfa8 fff6dc');yy,xx=grade(W,H)
def coroa_(seed=3):
    """coroa de cinco pontas com pedras, vista um pouco de baixo"""
    w,h=92,58;b=Barro(w,h);c=w/2;Y,X=b.yy,b.xx-c;R=38.;u=X/R;cur=5*(1-np.clip(np.abs(u),0,1)**2);aro=(np.abs(u)<1)&(Y>34+cur)&(Y<49+cur);b.une(20*np.sqrt(np.clip(1-u*u,0,1)),aro)
    for x,a in ((-31,22),(-16,29),(0,34),(16,29),(31,22)):v=x/R;y0=36+5*(1-v*v);f=np.clip((y0-Y)/a,0,1);m=(np.abs(X-x*(1+.10*f))<8.4*(1-f)**.85+1)&(Y<=y0+2)&(Y>y0-a);b.une(20*math.sqrt(1-v*v)+1-3*np.abs(X-x)/8,m);b.bola(c+x*1.10,y0-a,3.6,3.6,rz=5,z=20*math.sqrt(1-v*v),mat=1 if x else 2)
    for x in (-26,0,26):v=x/R;b.bola(c+x,41.5+5*(1-v*v),4.6,5.2,rz=5,z=20*math.sqrt(1-v*v),mat=2 if x else 1)
    return recorta(pinta(b,[OU,RB,SF],seed,amb=.22,dif=.74,cont='1a0a04'))
def caveira_real():
    b=Barro(34,36);b.bola(17,14,12,11.5,rz=10);b.bola(17,24,7.6,6,rz=8,k=5);b.cava(12,16,3.6,4.2,9);b.cava(22,16,3.6,4.2,9);b.cava(17,21,1.8,2.4,6);o=pinta(b,[OSS],5,amb=.24)
    for x in (12,14,16,18,20,22):o[27:30,x]=[*OSS[0],255]
    return recorta(o)
CO=coroa_();DENTRO=[(caveira_real(),-34,-46,0.),(recorta(gira(espada(52,5,0),52)),24,-40,1.4),(recorta(elmo(3,1.05)),52,-22,2.6),(recorta(peca('dead_Bones_shadow1_2') if False else elmo(9,.8)),-60,-20,4.1)]
def quadro(t=0.,esm=0.,sobe=0.,boca=0.,pisca=1.,derrete=0.,coroa=0.,ang=0.,incha=0.,luz=0.,bravo=0.):
    """esm: quanto o corpo achata (+) ou estica (-) · sobe: altura do pulo · boca: 0 fechada a 1 escancarada · derrete: 0 a 1 · coroa: quanto ela pula · incha: a barriga cheia antes de cuspir"""
    o=vazio(W,H);p0=PE-sobe;A=1-derrete;l=(80+incha*8)*(1+.15*esm+.26*derrete);h=max(16,(124+incha*8)*(1-.20*esm)*(1-.86*derrete));b=Barro(W,H)
    b.bola(CX,p0-h*.34,l,h*.42,rz=34,k=16);b.bola(CX-3+2*s_(t),p0-h*.62,l*.70,h*.40,rz=34,k=20);b.bola(CX+2*s_(t,.2),p0-h*.84,l*.40,h*.20,rz=26,k=18)
    for k in range(9):                                                                                    # a barra: línguas que escorrem e voltam
        u=(k+.5)/9*2-1;x=CX+u*l*1.02;r=(11+5*abs(math.sin(k*2.3)))*(1+.10*s_(t,k*.21));b.bola(x,p0-3,r*1.15,max(4,(9+4*math.sin(k*1.7)+3*s_(t,k*.33))*(1-.35*derrete)),rz=16,k=9)
    if sobe>4:                                                                                            # no ar, a barra pinga
        for k in range(4):x=CX+(k-1.5)*l*.42;b.tubo([(x,p0-6,8),(x+2*s_(t,k*.3),p0+min(sobe,18)*.45,4),(x,p0+min(sobe,24)*(.6+.2*math.sin(k)),4.6)],z=6,k=6)
    # dobras que descem pela frente, sem furar a silhueta
    for k,(x,y,q) in enumerate(((-.62,.62,.34),(.66,.58,.30),(.30,.86,.30),(-.26,.90,.24))):
        if derrete<.5:X=CX+x*l*.8;Y=p0-h*y;b.tubo([(X,Y,5.4),(X+x*7,Y+h*q*.55,4.2),(X+x*10,Y+h*(q+.05*s_(t,k*.27)),7.)],z=30-abs(x)*10,k=6)
    T=np.concatenate([G,G[-1:]]);c=b.pinta(T[:7],7,amb=.22,dif=.60,mancha=.03,grao=0,cav=.10,limpo=5,suave=1.6,contorno=False,pont=0,alcance=12);al=c[...,3]>0;al[PE+1 if sobe<=0 else H:]=False;c[~al]=0;d=nd.distance_transform_edt(np.pad(al,1))[1:-1,1:-1]
    # o que ele engoliu, visto através da gosma
    if derrete<.55:
        for a,x,y,f in DENTRO:
            X=CX+x*l/80+3*s_(t,f*.16);Y=p0+y*h/124+2.4*s_(t,f*.16+.25);u=vazio(W,H);poe(u,gira(a,6*s_(t,f*.16)),X,Y);z=(u[...,3]>0)&al&(d>7);e=nd.binary_dilation(z,iterations=1)&~z&al;c[e,:3]=G[1];c[z,:3]=np.clip(u[z,:3]*.50+G[3]*.62,0,255).astype(np.uint8)
    z=al&(d<4.2)&(yy>p0-h*.72);c[z,:3]=G[5];z=al&(d<2.);c[z,:3]=G[5 if luz<.5 else 6];hl=al&(b.t>.79)&(d>3.4);hl=nd.binary_opening(hl,iterations=1);c[hl,:3]=G[7]
    r=random.Random(11)
    for k in range(13):                                                                                    # bolhas que sobem devagar
        x=CX+r.uniform(-.8,.8)*l*.86;v=(r.random()+t*(1 if k%3 else 2))%1;y=p0-8-v*h*.78;R=r.choice((2.2,3.1,4.2));q=np.hypot(xx-x-2*math.sin(v*9+k),yy-y);z=(q<R)&al&(d>R+3);
        if z.sum()>R*R*2.6:c[z,:3]=G[3];e=z&(q>=R-1.1);c[e,:3]=G[5];e=z&(q<R-1.)&(xx-x+yy-y<-R*.5);c[e,:3]=G[7]
    # rosto: dois olhos acesos, fundos, e a boca com fios de gosma
    if derrete<.62:
        fy=p0-h*(.66-.06*bravo)
        for k in (-1,1):
            ex=CX+11+k*22;w,hh=9.2,8.6*(1-.22*bravo);q=((xx-ex)/(w+3.4))**2+((yy-fy)/(hh+3.4))**2<1;c[q&al,:3]=G[1];ab=max(.0,pisca)
            if ab>.12:
                m=((xx-ex)/w)**2+((yy-fy)/(hh*ab))**2<1
                if bravo:m&=(yy-fy)>-hh*.62+(-k)*(xx-ex)*.42*-1*bravo
                m&=al;t_=np.clip(3.2+(luz>.5)*1.-(yy-fy)/hh*1.2,1,6).astype(int);YL=pal('5a3004 a86810 e8a818 fcd848 fff4a0 fffff0 ffffff');c[m,:3]=YL[t_][m];z=m&(np.hypot((xx-ex-1.5)/2.6,(yy-fy)/(hh*.8*ab+.6))<1);c[z,:3]=(20,14,4);z=m&(np.hypot(xx-ex+3,yy-fy+hh*.34*ab)<1.5);c[z,:3]=(255,255,255)
            else:m=(np.abs(yy-fy-1)<1.3)&(np.abs(xx-ex)<w)&al;c[m,:3]=G[0]
        my=fy+h*.17+3+boca*5;mw=26+boca*7;mh=3.2+boca*20;X=(xx-CX-11)/mw;cur=-(5-3*boca)*(1-X*X);m=(np.abs(X)<1)&(np.abs(yy-my-cur*-.6)<mh*np.sqrt(np.clip(1-X*X,0,1)))&al;e=nd.binary_dilation(m,iterations=2)&~m&al;c[e,:3]=G[2];c[m,:3]=G[0]
        z=m&(yy>my+mh*.35);c[z,:3]=G[1]
        if boca>.12:
            for k,x in enumerate((-.66,-.30,.12,.50,.78)):
                Xf=CX+11+x*mw;z=m&(np.abs(xx-Xf-1.2*np.sin((yy-my)*.3+k))<(1.2+.9*np.abs((yy-my)/max(1,mh))**1.5*2));c[z,:3]=G[4]
            z=m&(yy<my-mh*.5+2*np.sin(xx*.7))&(boca>.3);c[z,:3]=G[4]
            if luz>.2:z=m&(((xx-CX-11)/(mw*.6))**2+((yy-my-2)/(mh*.6))**2<luz);c[z,:3]=G[6];z=m&(((xx-CX-11)/(mw*.36))**2+((yy-my-2)/(mh*.36))**2<luz);c[z,:3]=G[7]
    o=contorna(c,'030e0a')[1:-1,1:-1]
    cy=p0-h*(1.0 if derrete<.7 else .9)-12-coroa+derrete*4;a=gira(CO,-9+ang+3*s_(t,.1));z=vazio(W,H);poe(z,a,CX-4+2*s_(t,.2)+derrete*26,min(cy,PE-a.shape[0]/2-1));m=z[...,3]>0;o[m]=z[m]
    if coroa<6 and derrete<.12:                                                                            # a gosma segura o aro por cima
        y1=cy+a.shape[0]/2-8;onda=y1+3*np.sin(xx*.35)+2.5*np.sin(xx*.8+1)+8*np.clip((np.abs(xx-CX+4)-24)/14,0,1)**2;m=(np.abs(xx-CX+4)<38)&(yy>onda)&(yy<y1+22)&al&(o[...,3]>0);o[m,:3]=c[m,:3]   # a própria gosma por cima do aro, com a luz dela
        z=m&(yy<onda+2.6);o[z,:3]=G[6];z=m&(yy>=onda+2.6)&(yy<onda+4.8)&(d>3);o[z,:3]=G[5]
        aro=m&np.roll(~m,1,0);o[aro,:3]=G[0]
    return o
def anims():
    A_={};pisca={7:.5,8:.05,9:.55};A_['idle']=[quadro(i/12,.22*s_(i/12),pisca=pisca.get(i,1.)) for i in range(12)]
    A_['attack']=[quadro(i/10,e,u,pisca=1.,coroa=c,ang=g,bravo=1.) for i,(e,u,c,g) in enumerate(((.35,0,0,0),(.75,0,0,-3),(1.05,0,0,-4),(1.12,0,0,-4),(-.75,14,3,4),(-.62,30,12,8),(-.3,34,18,10),(1.25,0,16,2),(.70,0,4,-5),(.20,0,0,0)))]
    A_['attack2']=[quadro(i/10,e,0,b,1.,incha=n,luz=l,bravo=1.) for i,(e,b,n,l) in enumerate(((-.1,0,.2,0),(-.2,0,.5,0),(-.3,.05,.8,.1),(-.3,.10,1.,.3),(-.25,.16,1.15,.5),(-.2,.22,1.2,.7),(.25,.9,.7,1.),(.45,1.,.2,1.),(.25,.7,0,.5),(.1,.2,0,0)))]
    A_['hurt']=[quadro(.1,.45,0,.25,.0,ang=8,coroa=5),quadro(.2,.15,0,.10,.4,ang=3,coroa=2)]
    A_['death']=[quadro(.1+i*.05,.2*(1-i/9),0,.5*(1-i/5) if i<5 else 0,1. if i<2 else .3,derrete=(i/9)**.8,coroa=max(0,10-abs(i-2)*6),ang=-min(i,7)*2.6+(i>6)*4) for i in range(10)];return A_
if __name__=='__main__':grava('q_gosma',anims(),W,H,CX,PE,olho=(CX+24,PE-52),largura=120,ritmo=((.55,7),(.55,6)),folha=sys.argv[1] if len(sys.argv)>1 else None)
