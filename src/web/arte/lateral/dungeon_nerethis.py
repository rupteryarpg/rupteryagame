# Poço dos Afogados: a gruta debaixo do Estige. Rocha malva molhada, água ciana viva atrás, madeira podre, correntes, estátuas e barcos afundados.
from dungeon import *
from nerethis import tetos,colunas,estalagmite,barca
NOTA='Arte da dungeon Poço dos Afogados (Nerethis): rocha, água, madeira e correntes desenhadas aqui; sereias, ossada, âncora e barco do atlas do jogo.'
ROC=pal('0d0b13 1a1420 2a1f2b 3e2d39 583f4a 7a565d a47876 cba096');FUN=pal('070a12 0e1420 172231 233446 34495c 4d6676 73909a a4bfc0');LAJE=pal('0f131d 191f2a 242c38 313b48 414e5c 56666f 70838a 93a6a8');LIMO=pal('0c1a1e 12282a 1a3a38 265048 38705e 5a9a7c 90c8a0')
MAD=pal('120c12 23171b 3a282a 573d36 775644 9a7454 c09a70');MADQ=pal('1a0d0c 341a14 583020 844c2e b07244 d49c62 ecc48c');COB=pal('0a0f16 1c2832 3a4c58 688490');CORDA=pal('1c1614 4a3a2a 7c6440 b09462');PED=pal('0c1620 182a38 284456 406478 648c9c 96b8bc d0e4dc');OSSO=pal('0e1418 202c32 3e4e52 6c7e78 a0ac98 d4d8bc f4f4dc')
AGUA_=dict(est=dict(p='040b14 061826 092838 0d3e50 14596a 1f7c8a 40a4ae 7ad2d2 bcf2e8 f0fffa'.split(),e=['eafff8','86d6d2'],v=[10,18],b='dffff4',r=34,k=.95),ceu_=pal('3c8c98 1f5c6c 113c4e 0a2838 071826'),mistura='08222e',m_f=.40,fundo=1.2,raso=3.8,rasura=6.5,longe=2.4)
CI='5fd8e0';LAMP='ffd070';NEV='5aa8b8';ESP=pal('14505e 1f7c8a 40a4ae 7ad2d2 b4eee6 e6fffa')
@guarda
def fundo_gruta(w,h,seed,cor_,f,n,grossa,estala=20):
    """gruta ao longe: colunas do teto ao chão, estalactites e pedras na linha da água. Repete na largura"""
    o=colunas(w,h,seed,FUN,cor_,f,n,grossa);t=tetos(w,int(h*.62),seed+5,FUN,cor_,f+.04,estala,(30,110),int(h*.26));cola(o,t,0,0);r=random.Random(seed)
    for i in range(n+2):W=r.randrange(60,150);H=r.randrange(30,90);base(o,nevoa(estalagmite(W,H,seed+i*3,FUN),cor_,f-.03),int((i+r.random()*.6)*w/(n+2)),h+4,True)
    return o
@guarda
def naufragio(w,h,seed,cor_,f):
    """no meio da gruta: mastros quebrados com vela em farrapo, estacas e rocha. Repete na largura"""
    o=vazio(w,h);r=random.Random(seed)
    for i in range(5):W=r.randrange(90,170);H=r.randrange(60,140);base(o,estalagmite(W,H,seed+i*3,ROC),int((i+r.random()*.5)*w/5),h+4,True)
    for x,a,H in ((250,-.10,190),(860,.16,160)):
        b=vazio(150,h);tubo(b,[(75,h+4,4.5),(75+a*H*.5,h-H*.5,3.6),(75+a*H,h-H,2.4)],MAD,seed+x);
        for q,l in ((.55,44),(.82,30)):X=75+a*H*q;Y=h-H*q;tubo(b,[(X-l,Y+l*a+3,1.6),(X,Y,2.3),(X+l*.9,Y-l*a-1,1.4)],MAD,seed+x+7)
        for q,l in ((.55,40),(.82,26)): # pano rasgado
            X=int(75+a*H*q);Y=int(h-H*q);c=vazio(l*2,40);yy,xx=np.mgrid[0:40,0:l*2].astype(float);m=(yy<(16+22*ruido(l*2,2,7,2,seed+x)[0]))&(fbm(l*2,40,9,9,seed+x+1,2)<.64);t=.5+.22*np.sin(xx/6.+yy/14.)-.25*yy/40;c[m]=tinta(np.clip(t,.02,.99),pal('1c2a34 30424c 4c6068 74888a a0b0a8'),.2)[m];cola(b,c,X-l,Y+3)
        cola(o,b,x-75,0,True)
    for i in range(9):x=r.randrange(w);H=r.randrange(22,56);b=vazio(16,H);tubo(b,[(8,H+2,3.4),(8+r.uniform(-3,3),0,2.8)],MAD,seed+i);base(o,b,x,h+2,True)
    return nevoa(o,cor_,f)
QD=None
def fundo_comum(c):
    global QD
    c.camada('*ceu',ceu(1024,300,'03060c 050a14 07121f 0a1e2e 0e3040 145060 22747e 3e9aa0',6,.12,.5,1.3),.03,-292);c.camada('*gruta1',fundo_gruta(1024,250,41,'1d5a68',.68,6,(10,24)),.13,-250)
    if QD is None:QD=[queda(w,150,81+w,pal('1d5a68 2a7280 3f8f9a 5cacb4 86ccce b4e6e2'),8,topo=2,larga=1.05,fios=(2.4,36),espuma=.5) for w in (22,12)]
    c.quadros([(QD[0],8,180,-24,10),(QD[1],8,520,-24,10,3),(QD[1],8,840,-24,10,5)],.13,1024);c.nevoa(.24,-86,80,NEV,.30,4,3)
    c.camada('*gruta2',naufragio(1408,240,53,'10303e',.46),.42,-236);c.nevoa(.55,-54,46,'7fc8d0',.26,6,7)
def rio_do_poco(c,seed,topo,baixo,pedras=()):
    rio=c.rio=Rio(topo,baixo,seed,(3.2,2.2));c.campo_=8;c.agua=AGUA_;c.leito=(ROC[1:],LIMO[2:]);lon,y0=beira_longe(rio.W,rio.yt,seed+10,ROC,LIMO,pal('1a1420 34262f 523d47 74565c 98787a bc9c96'),alt=(7,15),campo=7,fios=.35,pontas=0);l=lon.copy()
    for X in range(rio.W): # clarão da água no pé da rocha
        b=int(rio.yt[X]-y0)
        for j in range(12):
            y=b-j
            if 0<=y<l.shape[0] and l[y,X,3] and (j/12.+BAYER[y%4,X%4]*.35)<.62:l[y,X,:3]=(l[y,X,:3]*.6+pal('58c0c8')[0]*.4).astype(np.uint8)
    c.mar=(l,y0)
    for q in pedras:rio.pedra(*q)
    for x in range(rio.xa+60,rio.xb-40,150):c.luz(x,-24,150,'2f9cac',.55,.9)
    return rio
def tabuas(w,seed,p=MADQ,fundo=13,frente=5):
    """passarela vista um pouco de cima: tábuas atravessadas, uma a uma, com veio, pregos e falhas; a beira da frente mostra a grossura"""
    H=fundo+frente+2;o=vazio(w,H);r=random.Random(seed);x=1
    while x<w-6:
        l=min(w-2-x,r.randrange(7,13));y0=r.randrange(0,3);e=frente-r.randrange(0,2);t0=.50+(r.random()-.5)*.26
        if r.random()>.06:
            yy,xx=np.mgrid[0:H,0:l].astype(float);t=t0+(ruido(l,H,2.0,11,seed+x)-.5)*.44-.12*(1-yy/fundo);t=np.where(xx<1,t+.14,t);t=np.where(xx>=l-1,t-.18,t);t=np.where((yy>=fundo-1)&(yy<fundo),t+.22,t);t=np.where(yy>=fundo,.26+(ruido(l,H,2,3,seed+x+3)-.5)*.3-.04*(yy-fundo),t);m=(yy>=y0)&(yy<fundo+e);a=vazio(l,H);a[m]=tinta(np.clip(t,.03,.99),p,.15)[m]
            for y in (y0+2,fundo-3):a[y,l//2,:3]=p[0]
            cola(o,a,x,0)
        x+=l+(r.random()<.35)
    return contorna(o,'0c080e')
def ponte_de_corda(w,barriga,seed,p=MADQ):
    """ponte pênsil velha: tábuas com falhas, uma pendurada, corrimão de corda dos dois lados e limo escorrendo. O tablado nasce na linha 20"""
    r=random.Random(seed);H=barriga+44;u=np.arange(w)/(w-1.);y=20+4*barriga*u*(1-u);o=vazio(w,H);t=vazio(w,H);L=lambda a,X,Y,c:(a.__setitem__((int(Y),int(X),slice(0,3)),c),a.__setitem__((int(Y),int(X),3),255)) if 0<=X<w and 0<=Y<H else None
    for X in range(w): # corrimão de trás
        L(o,X,y[X]-15+2*u[X]*(1-u[X])*8,CORDA[2 if (X//2)%2 else 1])
        if X%15==5:
            for j in range(int(y[X]-14+2*u[X]*(1-u[X])*8),int(y[X])+1):L(o,X,j,CORDA[1])
    X=1
    while X<w-6:
        l=r.randrange(5,8);q=r.random();Y=int(round(y[min(w-1,X+l//2)]))
        if q>.11:
            c=r.choice((2,3,3,4));t[Y:Y+5,X:X+l]=(*p[c],255);t[Y,X:X+l,:3]=p[min(6,c+2)];t[Y+4:Y+6,X:X+l]=(*p[1],255);t[Y+1:Y+4,X+l-1,:3]=p[c-1]
            if r.random()<.6:t[Y+2,X+1:X+l-2,:3]=p[c-1]
        elif q>.05:t[Y+2:Y+13,X+1:X+4]=(*p[2],255);t[Y+2:Y+13,X+1,:3]=p[4]
        X+=l+1
    t=contorna(t,'0c080e')[1:-1,1:-1];cola(o,t,0,0)
    for X in range(w): # corda da frente, por baixo das tábuas e o corrimão
        L(o,X,y[X]+5,CORDA[1]);Y=y[X]-11+4*u[X]*(1-u[X])*5;L(o,X,Y,CORDA[3 if (X//2)%2 else 2]);L(o,X,Y+1,CORDA[0])
        if X%15==12:
            for j in range(int(Y)+1,int(y[X])+6):L(o,X,j,CORDA[2 if j%3 else 3])
        if r.random()<.10:
            for j in range(r.randrange(3,11)):L(o,X,y[X]+6+j,LIMO[max(2,6-j//2)])
    return o
def estaca(h,seed,p=MAD,corda=1,r=3.6):
    """poste torto fincado na água ou no chão, com corda enrolada e limo no pé"""
    w=18;o=vazio(w,h);R=random.Random(seed);tubo(o,[(9,h+2,r+.6),(9+R.uniform(-1.5,1.5),h*.5,r),(9+R.uniform(-2.5,2.5),1.5,r-.3)],p,seed,casca=.7);m=o[...,3]>0
    if corda:
        y=int(h*.22)
        for j in range(5):
            xs=np.where(m[y+j])[0]
            if len(xs):o[y+j,xs[0]-1:xs[-1]+2,:3]=CORDA[(2,3,1,3,1)[j]];o[y+j,xs[0]-1:xs[-1]+2,3]=255
    z=m&(np.arange(h)[:,None]>h-10+5*ruido(w,h,3,9,seed)[0]);o[z]=tinta(.2+.6*ruido(w,h,3,4,seed+1),LIMO[1:6],.2)[z];return contorna(o,'0c080e')
def corda_caida(x0,y0,x1,y1,barriga,p=CORDA):
    """corda frouxa entre dois postes; devolve a peça e o canto"""
    w=int(x1-x0)+3;ys=[y0+(y1-y0)*i/(w-1)+barriga*4*(i/(w-1))*(1-i/(w-1)) for i in range(w)];a=int(min(ys))-1;h=int(max(ys))-a+4;o=vazio(w,h)
    for i,y in enumerate(ys):Y=int(y-a);o[Y,i,:3]=p[3 if (i//2)%2 else 2];o[Y+1,i,:3]=p[1];o[Y:Y+2,i,3]=255
    return o,int(x0)-1,a
def cais(c,x0,x1,seed,dy=6,passo=62,g=None):
    """passarela de madeira na beira da água, com postes e corda de um a outro"""
    w=x1-x0;c.poe(tabuas(w,seed),(x0+x1)//2,dy+5,True,.5);r=random.Random(seed);P=[]
    for i,x in enumerate(range(x0+4,x1,passo)):h=r.randrange(30,40);e=estaca(h,seed+i);c.poe(e,x,dy+6);P.append((x,dy+6-h+8))
    for x in range(x0+34,x1-10,passo):c.poe(estaca(r.randrange(20,27),seed+x,corda=0,r=2.8),x,dy-9,False)
    for (a,b),(d,e) in zip(P,P[1:]):
        if r.random()<.85:o,X,Y=corda_caida(a+3,b,d-3,e,r.randrange(5,10));g.append((o,X,Y,[0,max(3,o.shape[0]),2.0,3,0]))
def casco_virado(w=112,h=43,seed=3,p=MADQ):
    """barco de borco: quilha no alto, tabuado que corre da proa à popa, borda grossa embaixo, rombo, craca e limo"""
    W=w+6;H=h+4;yy,xx=np.mgrid[0:H,0:W].astype(float);u=(xx-3)/w;s=np.clip(np.abs(2*u-1.04)/1.04,0,1);alto=np.maximum(1,(h-10)*np.clip(1-s**3.0,0,1)**.60);borda=h-5-5*s**3;v=(borda-yy)/alto;dentro=(u>=0)&(u<=1);m=(v>=0)&(v<=1)&dentro;k=np.floor(v*6);f=v*6-k;r=np.random.RandomState(seed);jun=np.abs(u-r.rand(8)[np.clip(k,0,7).astype(int)]*.8-.1)*w<.6;o=vazio(W,H)
    t=.26+.40*np.clip(v,0,1)-.16*(u-.40)+(ruido(W,H,22,1.9,seed+1)-.5)*.30+(r.rand(8)[np.clip(k,0,7).astype(int)]-.5)*.14;t=np.where((f*alto/6<1)|jun,.06,t);t=np.where((f*alto/6>=1)&(f*alto/6<2),t+.10,t);o[m]=tinta(np.clip(t,.03,.99),p[:6],.15)[m]
    q=dentro&(yy>=borda-alto-3)&(yy<borda-alto+1)&(u>.10)&(u<.93);t=.74-.14*(yy-borda+alto+3)+(ruido(W,H,9,3,seed+2)-.5)*.2;o[q]=tinta(np.clip(t,.03,.99),p,.15)[q]
    q=dentro&(yy>=borda-1)&(yy<borda+3);t=.70-.15*(yy-borda+1)+(ruido(W,H,12,3,seed+3)-.5)*.24;o[q]=tinta(np.clip(t,.03,.99),p,.15)[q];q=dentro&(yy>=borda+3)&(yy<h);o[q]=(*pal('0a0810')[0],255)
    q=quebra(((u-.66)*w/11.)**2+((yy-h*.60)/6.5)**2<1,seed+7,3.0,5)&m;e=nd.binary_dilation(q)&~q&m;o[e,:3]=p[5];o[q,:3]=pal('0a0810')[0];R=random.Random(seed) # rombo com lasca
    for _ in range(24):
        x=R.randrange(6,W-6);y=R.randrange(6,h-8)
        if o[y,x,3] and not q[y,x]:o[y,x:x+2,:3]=pal('9ab4a8')[0];o[y+1,x:x+2,:3]=pal('48605c')[0]
    z=(o[...,3]>0)&(yy>h-7+9*ruido(W,2,7,2,seed)[0]);o[z]=tinta(.10+.55*ruido(W,H,2.4,4,seed+1),LIMO[1:6],.2)[z];return contorna(o,'0c080e')
def gaiola(seed=3):
    """gaiola de ferro com ossos dentro, para pendurar"""
    w,h=34,58;o=vazio(w,h);p=COB;f=caveira(OSSO,0)
    base(o,peca('dead_Bones_shadow1_3')[-12:],w//2+1,h-6);cola(o,f,w//2-6,h-26)
    for y,a in ((12,11),(h-7,13),(32,13)):
        for k in range(-a,a+1):Y=y+int(round(2.2*(1-(k/a)**2)**.5));o[Y,w//2+k,:3]=p[3 if k<0 else 2];o[Y,w//2+k,3]=255;o[Y+1,w//2+k,:3]=p[1];o[Y+1,w//2+k,3]=255
    for k in (-13,-8,-3,3,8,13):
        for y in range(12,h-5):X=w//2+int(round(k*min(1,.80+.2*(y-12)/12.)));o[y,X,:3]=p[3 if k<4 else 2];o[y,X,3]=255
    for i in range(12):
        for s in (-1,1):X=w//2+int(s*11*(i/11.)**.6);o[i+1,X,:3]=p[3 if s<0 else 2];o[i+1,X,3]=255
    return contorna(o,'070b10')
def cadeia(h,peca_=None):
    k=corrente(h,COB)
    if peca_ is None:return k
    w=max(k.shape[1],peca_.shape[1]);o=vazio(w,h+peca_.shape[0]-3);base(o,k,w//2,h+1);cola(o,peca_,(w-peca_.shape[1])//2,h-3);return o
def lanterna_no_poste(c,g,x,dy,h=46):
    """poste com braço e a lanterna que balança"""
    e=estaca(h,x,corda=0);o=vazio(34,h+2);cola(o,e,0,0);tubo(o,[(8,6,2.0),(18,4,1.8),(26,6,1.4)],MAD,x);c.poe(contorna(maior(o),'0c080e'),x+8,dy);l=vazio(12,20);v=peca('votive');cola(l,corrente(8,COB)[:, 1:],0,0);cola(l,v,(12-v.shape[1])//2,5);g.append((l,x+20-6+2,dy-h+6,[0,14,2.4,4,0],[6,12,38,'#ffd84a']));c.luz(x+22,dy-h+18,110,LAMP,.85,.9,None,.6)
def limo_na_parede(p,seed):musgo_em(p,seed,LIMO[1:],.42,(2,9))
def rocha_molhada(m,seed,tam=24):
    """paredão de rocha malva com fios de água que brilham"""
    H,W=m.shape;o=rocha(m,seed,ROC,tam,.8,volume=.6,desce=.18,contorno=False);v=ruido(W,H,3,60,seed+3);z=m&(v>.80)&(ruido(W,H,60,80,seed+4)>.5)&(ruido(W,H,4,7,seed+5)>.35);o[z,:3]=np.clip(o[z,:3]*.72+pal('4aa8b0')[0]*.30,0,255).astype(np.uint8);return o
@guarda
def rodape_poco(w,h,seed,p):
    o=vazio(w,h);r=random.Random(seed)
    for k in range(8):W=r.randrange(50,130);H=r.randrange(14,34);base(o,estalagmite(W,H,seed+k,p),int((k+r.random()*.5)*w/8),h+2,True)
    for x in (180,560,610,1260):b=vazio(18,r.randrange(24,40));tubo(b,[(9,b.shape[0]+2,4),(9+r.uniform(-4,4),1,3.4)],p,x);base(o,b,x,h,True)
    base(o,troca(peca('oceano0'),p,0,.9),900,h+12,True);return o
def frente_comum(c,s=1):
    c.camada('*rodape',rodape_poco(1700,48,61,pal('05070d 0a0f18 111b26 1b2c38 2c4650')),1.2,142,frente=True);c.camada('*alto',tetos(1408,62,71,pal('05060c 0b0a12 14111b 211a27 32262f'),'05060c',.0,20,(16,54),10),1.15,topo=True,frente=True)
    g=c.grupo(1.15,1408,True,1);r=random.Random(73);K=[corrente(h,pal('05070c 121a22 26343e 44586'+'2'),gancho=i%2) for i,h in enumerate((26,40,54,32))]
    for i in range(8):a=K[i%4];g.pendura(a,int((i+r.random()*.7)*176),r.randrange(-4,4),penduro(a,2.8,4,0))
FIM=lambda m,s:rocha_molhada(m,s)
def piso(c,seed):
    c.terra,_=chao(LARG,CHAO+BARRA,seed,LAJE,LIMO,tam=17,centro=84+BARRA,meia=56,solta=17,mistura=pal('140f18 1f1822 2b212b 3a2d37 4c3b45 624e56 80686c'),poucas=.26,var=.8,gasto=.4,tufos=.35);corte(c.terra,170+BARRA,ROC[:6],'05070d',seed+5)
def pocas(c,L):
    """poças rasas no chão: fundo escuro, beira acesa e um risco de luz. L=[(x,y,rx,ry,semente)]"""
    H=CHAO+BARRA
    for x,y,rx,ry,s in L:
        w=rx*2+20;h=ry*2+12;yy,xx=np.mgrid[0:h,0:w].astype(float);m=quebra(((xx-w/2)/rx)**2+((yy-h/2)/ry)**2<1,s,4,12);d=nd.distance_transform_edt(m);t=.16+.34*(1-yy/h)+(fbm(w,h,20,2.4,s,2)-.5)*.7+.25*np.exp(-d/1.4);a=vazio(w,h);a[m]=tinta(np.clip(t,.02,.99),pal('071420 0b2433 113a4a 1b5666 2f7c88 5cb0b4 a6e0da'),.2)[m];X=x-w//2+MARGEM;Y=y-h//2+BARRA;b=nd.binary_dilation(m,iterations=2)&~m;s_=c.terra[Y:Y+h,X:X+w];s_[b,:3]=(s_[b,:3]*.62).astype(np.uint8);cola(c.terra,a,X,Y)
def dg_nerethis1():
    c=Dg('dg_nerethis1','04070e','05070d',(.40,.45,.54));c.LZ=[];fundo_comum(c);piso(c,1341);pocas(c,((250,120,52,8,3),(620,62,44,6,5),(900,136,60,9,7),(1240,84,50,7,9),(1530,118,56,8,11),(1800,58,40,6,13)))
    rio=rio_do_poco(c,1421,[(150,-44),(330,-50),(560,-54),(800,-48),(1010,-46),(1260,-52),(1480,-55),(1700,-49),(1900,-46),(2010,-44)],[(150,-10),(330,-5),(560,-3),(800,-7),(1010,-6),(1260,-3),(1480,-2),(1700,-6),(1900,-5),(2010,-9)],((300,-16,8),(362,-36,6),(690,-18,8),(760,-34,7),(1100,-16,9),(1430,-14,8),(1590,-36,7),(1670,-16,8),(1880,-20,7)))
    # dentro da água: a sereia afundada, o barco virado e o que restou de um casco
    se=troca(peca('oceano31')[:92],PED,.02,.98);c.mergulha('sereia',se,1476,-20);ca=casco_virado();c.mergulha('casco',ca[:-8],392,-24);na=troca(peca('oceano27')[:60],MAD,.05,1);c.mergulha('nau',na,884,-22)
    c.leito=None;nossa_margem(c,[rio],1451,pal('1a1420 34262f 523d47 74565c 98787a bc9c96'),rampa=40)
    # paredão com a arcada natural
    a=rocha_molhada(pe_parede(np.ones((ALT,LARG),bool),1459),1461)
    v=vaos([[(196,14),(188,-40),(214,-84),(276,-110),(372,-116),(452,-104),(498,-72),(512,-28),(504,14)],[(598,14),(590,-46),(622,-92),(700,-112),(800,-118),(900,-114),(972,-90),(1002,-40),(994,14)],[(1090,14),(1082,-44),(1110,-86),(1170,-104),(1232,-96),(1262,-56),(1256,14)],[(1346,14),(1338,-50),(1366,-98),(1440,-122),(1530,-120),(1604,-94),(1634,-44),(1626,14)],[(1742,14),(1734,-40),(1762,-82),(1826,-102),(1896,-94),(1938,-58),(1946,14)]],1463,8,19)
    livre=espessura(a,v,1465,14,.26,.62);a[livre]=0;contraluz(a,livre,'5fd0d8',.50,1.9);p=c.plano=a;yy,xx=np.mgrid[0:ALT,0:LARG].astype(float)
    # chegada: degraus de rocha molhada, luz pálida e um fio de água que desce com eles
    ce=forma(LARG,ALT,MP([(-170,-280),(96,-280),(118,-190),(140,-120),(152,-60),(150,8),(-170,8)]),1467,7,18);esp=espessura(p,ce,1469,14);d=np.hypot((xx-MARGEM+80)/220.,(yy-HOR+180)/200.);u=tinta(np.clip(.98-d*.92+(fbm(LARG,ALT,46,40,1471,3)-.5)*.26,0,.99),pal('061019 0a1e2a 10343f 1c5660 38828a 68b0b2 a6dcd6 dff8ee'),.55);p[esp]=u[esp];escada_parede(p,[(150-i*22,-8-i*13) for i in range(14)],ROC[1:],1473,5,4,lambda m,s:rocha_molhada(m,s,18),ROC[1:])
    tun=forma(LARG,ALT,MP([(2046,14),(2050,-40),(2070,-74),(2112,-94),(2160,-98),(2210,-88),(2210,14)]),1475,6,14);es=espessura(p,tun,1477,15);p[es]=breu(es,'04070e','1c6a78')[es]
    limo_na_parede(p,1479);r=random.Random(3)
    for x,y in cai_do_vao(livre,[r.randrange(200,1940) for _ in range(46)],-1): # estalactites da arcada
        e=vazio(20,44);l=r.randrange(12,38);tubo(e,[(10,-3,r.uniform(4,7)),(10+r.uniform(-1,1),l*.5,r.uniform(2,3.4)),(10,l,.7)],ROC,x,casca=.5);cola(p,e,x-10+MARGEM,y+HOR-3)
    # o fundo do poço antigo: anel de pedra no teto, de onde cai o fio de água
    for q in (0,1):
        w=150;h=40;m=np.zeros((ALT,LARG),bool);m[HOR-128:HOR-128+h,790-w//2+MARGEM:790+w//2+MARGEM]=True;m&=((xx-MARGEM-790)/(w/2.))**2*.0+np.abs(xx-MARGEM-790)/(w/2.)<1-((yy-HOR+128)/h)*.10;
    g_=alvenaria(m,1481,PED[:6],(11,14),(16,28));arc=(yy-HOR+128)>h-7-6*(1-((xx-MARGEM-790)/(w/2.))**2);g_[m&arc,:3]=(g_[m&arc,:3]*.45).astype(np.uint8);projeta(p,m,4,8,.5,5);p[m]=g_[m];musgo_em(p,1483,LIMO[2:],.30,(3,10),(np.abs(xx-MARGEM-790)<78)&(yy<HOR-90))
    PC=[];P=c.poe;sg=lambda W,H,s:estalagmite(W,H,s,ROC)
    P(sg(80,62,11),560,9);P(sg(60,46,12),1046,10);P(sg(70,54,14),1690,9);P(sg(44,30,15),1960,11);P(troca(peca('oceano0'),COB,.1,1),1062,13);P(peca('ctBarrel'),536,11);P(peca('ctBarrel'),1330,12);P(peca('ctCrate'),1357,12);P(peca('oceano13'),232,11);P(peca('oceano18'),1232,12);P(troca(peca('oceano2'),pal('0b1016 161f27 25323a 36464a 485b5c 5f7370'),0,1),1712,11);P(troca(peca('oceano17'),OSSO,0,1),1120,13);P(peca('dead_Bones_shadow1_7'),1900,12);P(peca('oceano10'),660,13)
    cais(c,250,470,1491,7,54,PC);cais(c,1380,1600,1493,7,54,PC);cais(c,1760,1920,1495,7,52,PC);lanterna_no_poste(c,PC,610,9);lanterna_no_poste(c,PC,1010,10,50);lanterna_no_poste(c,PC,1292,10,48);lanterna_no_poste(c,PC,1640,9)
    c.antes.append(lambda:c.op('b',1.3,5.4,.2,[['p',1,0,[[c.peca(c.banha(ponte_de_corda(204,15,1487),1072,-70)),1072,-70]]]]))
    c.fecha();c.luz(1172,-60,120,'bff4f0',.55,.9);c.luz(-70,-160,290,'a6dcd6',1.3,.95);c.luz(60,-40,210,'8cc8c8',.95);c.luz(120,30,170,'8cc8c8',.45,.45);c.luz(790,-60,150,'bff4f0',.8,1.1,70,.6)
    encosta(c,-1,1501,FIM);descida(c,1503,PED,ROC,'04070e','247c8c',borda=ROC[1:],junta=19,tam=(6,11));c.acaba()
    c.camada('feixe',feixes(1505,[(-120,-250,34,.80,260),(-80,-262,46,.70,285),(760,-100,26,.02,120),(800,-100,40,-.04,126)],'c8f4ee'),1,-HOR,0,.17,.4)
    q1=queda(7,96,1507,ESP,8,topo=2,larga=1.4,fios=(1.6,18),espuma=.8);q2=queda(16,160,1509,ESP,8,topo=3,larga=1.1,fios=(2.2,22),espuma=.8);c.quadros([(q1,8,792,-18,12),(q2,8,2106,60,12)]);c.op('v',[[786,-24,18,5,'#c8f4ee',4,7,2],[2098,52,20,5,'#8ccfd4',4,7,3]])
    g=c.grupo()
    for a,x,y,pf,*l in PC:g.o[3].append([c.peca(a,pf,l[0] if l else None),int(x),int(y)])
    ga=cadeia(34,gaiola());g.pendura(ga,1846,-110,[0,ga.shape[0],3.0,4,0]);bal=cadeia(40,peca('ctBarrel')[:20]);
    for x,h in ((460,60),(640,44),(940,72),(1404,50),(1590,80),(1776,50)):k=corrente(h,COB,gancho=1 if h<70 else None);g.pendura(k,x,-116,[0,k.shape[0],2.8,4,0])
    barril=troca(peca('ctBarrel'),MAD,.05,1)[:22];c.op('b',1.6,4.2,.3,[['p',1,0,[[c.peca(barril),700,-40]]]],5,19.);c.op('b',1.2,3.7,.7,[['p',1,0,[[c.peca(peca('ctPlanks')[:12]),1216,-20]]]],7,23.)
    c.op('h',c.FG) if c.FG else None;c.op('l',c.LZ+c.brilho+[[2150,66,80,'#1c6a78']]);c.nevoa(1.0,-22,40,'8ccfd4',.12,6,23);frente_comum(c);jamba(c,1511,FIM,tinge='3a9aa8')
    r=random.Random(5);c.op('g',[[x,-112,int(rio.yt[x-rio.xa])+r.randrange(12,34)] for x in range(210,1960,83)]+[[x,-112,r.randrange(20,150)] for x in range(80,2000,151)],'#a8e4e6',frente=True)
    c.solta('brasa',10,['bcf2e8','40a4ae','1f7c8a'],-90,120);c.solta('poeira',10,['93d2d2','bcf2e8'],-100,120);c.op('e','peixe',8,14,['#1a3c4a','#9adcd8','#dffff4'],0);c.op('e','bando',21,-88,'#04070c',11);c.op('e','olhos',17,'#7ff0dc',1846,-40,3.2)
    c.sons=[['rio',340,320,.5],['queda',792,190,.35],['rio',860,280,.45],['rio',1180,240,.4],['rio',1480,320,.5],['rio',1840,260,.45],['queda',2106,200,.45],['vento',60,420,.2]]
    return c
def leviata():
    """a ossada do leviatã em três pedaços: cabeça e pescoço arqueado, uma corcova e a ponta da cauda"""
    a=peca('oceano12');k=a[:74,:132].copy();k[60:,:60]=0;A=amplia(maior(k),1.56,OSSO,7,detalhe=.10,suave=.5);B=amplia(maior(a[92:,28:146][::-1]),1.2,OSSO,9,detalhe=.10,suave=.5);return A,B
def dg_nerethis2():
    c=Dg('dg_nerethis2','03060c','04060c',(.32,.38,.50));c.LZ=[];fundo_comum(c);piso(c,2341);pocas(c,((420,128,58,8,3),(700,70,46,6,5),(980,120,64,9,7),(1260,66,50,7,9),(1560,132,56,8,11),(1880,64,40,6,13)))
    rio=rio_do_poco(c,2421,[(160,-42),(420,-52),(760,-60),(1040,-64),(1320,-66),(1560,-60),(1720,-46)],[(160,-10),(420,-4),(760,-2),(1040,-4),(1320,0),(1560,-3),(1720,-10)],((330,-16,8),(520,-36,7),(720,-18,9),(900,-44,7),(1060,-16,8),(1640,-20,9)))
    A,B=leviata();c.mergulha('leviata',A,1206+A.shape[1]//2,-14);c.mergulha('corcova',B,1436+B.shape[1]//2,-26);se=troca(peca('oceano32')[:78],PED,.02,.98);c.mergulha('sereia',se,640,-22)
    c.leito=None;nossa_margem(c,[rio],2451,pal('1a1420 34262f 523d47 74565c 98787a bc9c96'),rampa=40)
    a=rocha_molhada(pe_parede(np.ones((ALT,LARG),bool),2459),2461)
    v=vaos([[(206,14),(194,-44),(214,-96),(280,-134),(420,-160),(620,-176),(860,-182),(1120,-196),(1360,-200),(1500,-184),(1600,-146),(1650,-90),(1660,-34),(1646,14)]],2463,9,22);livre=espessura(a,v,2465,17,.26,.62);a[livre]=0;contraluz(a,livre,'4cc0cc',.46,1.9);p=c.plano=a;yy,xx=np.mgrid[0:ALT,0:LARG].astype(float)
    m=forma(LARG,ALT,MP([(4,10),(0,-46),(16,-86),(56,-108),(98,-104),(130,-78),(140,-36),(134,10)]),2467,5,15);es=espessura(p,m,2469,11);u=tinta(np.clip(.95-np.hypot((xx-MARGEM-70)/80.,(yy-HOR+112)/74.)*.85+(fbm(LARG,ALT,20,16,2471,3)-.5)*.2,0,.99),pal('050f16 0a202c 123a48 24606c 4a9094 8cc8c4'),.5);p[es]=u[es];e=vazio(LARG,ALT);escada_frente(e,70,9,-86,54,30,11,LAJE,2473,.60,.95,.60,2.4);e[~(m&(nd.distance_transform_edt(m)>3))]=0;cola(p,e,0,0)
    al=forma(LARG,ALT,MP([(1664,13),(1656,-30),(1672,-64),(1708,-78),(1746,-66),(1764,-32),(1758,13)]),2475,5,13);e2=espessura(p,al,2477,11,.22,.55);p[e2]=tinta(.22+.5*(fbm(LARG,ALT,16,12,2479,3)-.3)+.2*((yy-HOR+60)/70.),FUN[:5],.3)[e2];limo_na_parede(p,2481);r=random.Random(3)
    for x,y in cai_do_vao(livre,[r.randrange(220,1640) for _ in range(40)],-1):e=vazio(24,64);l=r.randrange(18,58);tubo(e,[(12,-3,r.uniform(5,9)),(12+r.uniform(-1,1),l*.5,r.uniform(2.4,4.4)),(12,l,.7)],ROC,x,casca=.5);cola(p,e,x-12+MARGEM,y+HOR-3)
    PC=[];P=c.poe;sg=lambda W,H,s:estalagmite(W,H,s,ROC)
    P(sg(110,120,11),238,9);P(sg(60,46,12),470,10);P(sg(70,40,13),1010,11);P(sg(96,96,14),1626,9);P(sg(44,30,15),1960,11);P(sg(130,110,16),2000,9);P(casco_virado(),884,12);P(troca(peca('oceano0'),COB,.1,1),1090,13);P(peca('ctBarrel'),1796,12);P(peca('ctBarrel'),1822,13);P(peca('ctCrate'),1850,12);P(troca(peca('oceano17'),OSSO,0,1),540,13);P(peca('dead_Bones_shadow1_7'),1150,12);P(peca('dead_Bones_shadow1_3'),1480,13);P(peca('oceano1'),1900,11);P(peca('oceano13'),330,12);P(peca('oceano33'),812,13)
    def tampo(w,h): # tábuas velhas, uma ao lado da outra, com pregos e veio
        r=np.random.RandomState(2493);xs=[0]
        while xs[-1]<w:xs.append(xs[-1]+r.randint(9,15))
        xs=np.array(xs);yy,xx=np.mgrid[0:h,0:w].astype(float);X=np.clip(xx+(xx-w/2)*(1-yy/23.)*.10,0,w-1);k=np.searchsorted(xs,X,side='right')-1;d=X-xs[k];t=.50+(r.rand(len(xs))[k]-.5)*.30+(ruido(w,h,2.4,16,2495)-.5)*.5-.10*(1-yy/h);t=np.where(d<1,.06,t);t=np.where((d>=1)&(d<2),t+.12,t);o=tinta(np.clip(t,.03,.99),MAD[1:],.15)
        for a,b_ in zip(xs,xs[1:]):
            for y in (4,18):
                if a+4<w:o[y,int(a+(b_-a)/2),:3]=MAD[0]
        return o
    estrado(c,1700,94,2497,tampo,lambda w,h:tampo(w,h)[::-1]//2+np.array([0,0,0,128],np.uint8),'0c080e',torto=2.0)
    cais(c,1220,1470,2491,8,56,PC);lanterna_no_poste(c,PC,740,11,50);lanterna_no_poste(c,PC,1752,12,46);c.fecha();c.luz(70,-80,160,'8cc8c4',.8,.9);c.luz(1330,-46,330,CI,.62,.75,120);c.luz(1330,26,320,CI,.70,.34);c.luz(1540,-40,150,CI,.5,.8,70)
    encosta(c,-1,2501,FIM);encosta(c,1,2503,FIM);c.acaba();q1=queda(9,150,2507,ESP,8,topo=2,larga=1.4,fios=(1.8,20),espuma=.8);q2=queda(26,150,2509,ESP,8,topo=2,larga=1.1,fios=(2.4,26),espuma=.9);c.quadros([(q1,8,460,-30,12),(q2,8,1006,-42,12,3),(q1,8,1606,-26,12,5)]);c.op('v',[[448,-34,18,5,'#c8f4ee',4,7,2],[992,-46,24,6,'#c8f4ee',5,8,3],[1022,-46,22,6,'#c8f4ee',4,8,3]]);rio.jatos
    g=c.grupo()
    for a,x,y,pf,*l in PC:g.o[3].append([c.peca(a,pf,l[0] if l else None),int(x),int(y)])
    ga=cadeia(30,gaiola());g.pendura(ga,340,-116,[0,ga.shape[0],3.0,4,0]);g.pendura(vira(ga),1130,-122,[0,ga.shape[0],3.0,4,0])
    for x,h in ((560,64),(800,52),(930,88),(1240,34),(1400,40),(1500,70),(1590,58)):k=corrente(h,COB,gancho=1 if h<70 else None);g.pendura(k,x,-118,[0,k.shape[0],2.8,4,0])
    barril=troca(peca('ctBarrel'),MAD,.05,1)[:22];c.op('b',1.6,4.2,.3,[['p',1,0,[[c.peca(barril),520,-34]]]],5,19.)
    ff=fogo_fatuo();c.alma([(fantasma('0'),2,760,-22,60,6,27,'#3fc8c0',44),(fantasma('0'),2,980,-30,46,6,33,'#3fc8c0',44),(ff,2,1140,-26,40,6,22,'#4aa8e8',34),(ff,2,420,-24,40,5,25,'#4aa8e8',34),(fantasma('0'),2,1560,-24,36,5,29,'#3fc8c0',44)])
    c.op('l',c.LZ+c.brilho+[[1233,-64,17,'#8ff4ff'],[1233,-64,8,'#e6fffa']]);c.nevoa(1.0,-20,42,'7fd0d8',.14,6,23);frente_comum(c);r=random.Random(5);c.op('g',[[x,-112,int(rio.yt[x-rio.xa])+r.randrange(12,40)] for x in range(230,1650,79)]+[[x,-112,r.randrange(20,150)] for x in range(80,2000,151)],'#a8e4e6',frente=True)
    c.nevoa(1.05,60,100,'5aa0ac',.08,-9,29,frente=True);c.solta('brasa',16,['bcf2e8','5fd8e0','1f7c8a'],-96,100);c.solta('poeira',10,['93d2d2','bcf2e8'],-100,120);c.op('e','peixe',7,16,['#1a3c4a','#9adcd8','#dffff4'],0)
    c.sons=[['rio',400,380,.45],['queda',1006,280,.5],['rio',860,320,.4],['rio',1330,380,.55],['queda',460,170,.3],['vento',70,420,.2]]
    return c
CENAS=[dg_nerethis1,dg_nerethis2]
