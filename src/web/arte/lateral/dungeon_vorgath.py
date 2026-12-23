# Forja do Abismo: debaixo dos Campos de Lava. Rocha preta com crosta carmim, chapas de ferro, rios de lava atrás, correntes, bigornas e brasa.
from dungeon import *
NOTA='Arte da dungeon Forja do Abismo (Vorgath): rocha, ferro, engrenagens e lava desenhados aqui; o rosto da fornalha, os dragões e os quadros da lava são das cavernas do Hades do próprio jogo.'
ROC=pal('0c080b 181014 261a1d 392428 502e2e 6e3c36 93533f c07a50');CRO=pal('17090c 2b0e12 45121a 6e1b1c 8f2420 b23a22 d6622a f0963c');FER=pal('0b090d 17141a 26222a 38333c 504a52 6e6870 928c90 beb8b6');BRZ=pal('1a0c0c 38190f 5e2e14 8e4e1e c07a30 e8b058 ffe09a')
LAJE=pal('110d11 1c171b 2a2428 3a3237 4c4248 61555a 786a6c 948482');LAV=pal('4a0a0a 7d1409 b02a0a dc4c0c f57a18 ffab2e ffdc62 fff6b4');FUL=pal('120709 220c0c 3a120e 5a1c12 7e2c16');LUZ='ff7a26';CEU_='ffae58';NEV='b8421a'
AGUA_=dict(est=LAVA)
PEC={}
def demonio():
    e=((45,9),(41,15),(35,22),(33,32),(34,42),(38,52),(46,60),(55,66),(58,60),(59,42),(63,36),(68,52),(70,40),(73,33),(79,52),(80,36),(83,32),(89,48),(95,23));o_=((38,12),(30,18),(22,26),(18,35),(16,46),(18,57),(24,67),(31,77),(40,87),(49,96),(57,103),(60,110),(61,120),(62,128),(70,134))
    return recorte('submundo-arte.js','piso2',425,136,190,145,list(e)+[(190-x,y) for x,y in reversed(e)]+[(190-x,y) for x,y in o_]+[(120,136),(70,136)]+list(reversed(o_)))[:134]
def dragao():return maior(recorta(recorte('submundo-arte.js','piso2',790,345,195,80,((148,3),(151,10),(160,12),(170,2),(172,9),(175,4),(178,12),(186,17),(195,24),(195,34),(186,31),(180,33),(179,42),(184,50),(191,58),(191,66),(181,73),(181,77),(139,77),(139,68),(138,60),(146,55),(150,48),(147,42),(150,35),(146,32),(134,34),(126,28),(126,20),(140,15),(147,10)))))
def pilar_ferro():return recorta(recorte('submundo-arte.js','piso2',325,95,40,62,((9,4),(35,4),(35,16),(31,18),(31,45),(36,48),(36,60),(9,60),(9,48),(14,44),(14,18),(9,14))))
def chapa(m,seed,p=FER,ferrugem=.30):
    """parede de chapas de ferro rebitadas: metal escovado na horizontal, junta funda e ferrugem que escorre das juntas"""
    H,W=m.shape;r=np.random.RandomState(seed);yy,xx=np.mgrid[0:H,0:W].astype(float);fy=[-r.uniform(4,20)]
    while fy[-1]<H+40:fy.append(fy[-1]+r.uniform(24,38))
    fy=np.array(fy);li=np.clip(np.searchsorted(fy,yy[:,0])-1,0,len(fy)-2);dy=yy-fy[li][:,None];ah=(fy[li+1]-fy[li])[:,None];dx=np.zeros((H,W));aw=np.zeros((H,W));tom=np.zeros((H,W))
    for q in np.unique(li):
        z=np.where(li==q)[0];fx=[-r.uniform(10,50)]
        while fx[-1]<W+70:fx.append(fx[-1]+r.uniform(36,70))
        fx=np.array(fx);c=np.clip(np.searchsorted(fx,xx[0])-1,0,len(fx)-2);dx[z]=xx[0]-fx[c];aw[z]=(fx[c+1]-fx[c]);tom[z]=r.rand(len(fx))[c]
    bx=np.minimum(dx,aw-dx);by=np.minimum(dy,ah-dy);b=np.minimum(bx,by);t=.44+(tom-.5)*.20+(ruido(W,H,46,1.7,seed+1)-.5)*.16+(fbm(W,H,90,70,seed+2,3)-.5)*.34-.10*(dy/ah);t=np.where((dy<2.2),t+.24,t);t=np.where(ah-dy<2.4,t-.16,t);t=np.where(aw-dx<2,t-.10,t);k=np.clip(t*(len(p)-1)+1,1,len(p)-1).astype(int);j=b<1;k=np.where(j,0,k);o=vazio(W,H);o[m,:3]=p[k[m]];o[m,3]=255
    f=(fbm(W,H,14,34,seed+3,3)>1-ferrugem-.22*np.exp(-dy/9.))&m&~j;R=pal('1c0c0c 3a1810 5c2818 7e3c22 a85c32 c88048');o[f,:3]=R[np.clip(k-1,0,5)][f];g=((np.abs(bx-4)<1)&(np.abs(((dy+2)%9)-4)<1))|((np.abs(by-4)<1)&(np.abs(((dx+2)%11)-4)<1));g&=m&(b>2)
    o[g,:3]=p[min(len(p)-1,6)];g2=np.roll(np.roll(g,1,0),1,1)&~g&m;o[g2,:3]=p[1];return o
def rasgo(p,P,seed,ferro=True,larg=13):
    """a rocha se abre e mostra a parede de chapas: borda torta, com a sombra da pedra por cima"""
    v=forma(LARG,ALT,MP(P),seed,8,17)&(np.arange(ALT)[:,None]<HOR+6);a=chapa(v,seed+1);l=espessura(p,v,seed+2,larg,.34,.72);d=nd.distance_transform_edt(l);k=np.floor((np.clip(.52+d/26.,0,1)+(bay(ALT,LARG)-.5)*.08)*12)/12;p[l]=a[l];p[l,:3]=(p[l,:3]*k[l][:,None]).astype(np.uint8);return l
def rocha_preta(m,seed,tam=24):return rocha(m,seed,ROC,tam,.8,volume=.7,desce=.2,contorno=False)
NEG=pal('060508 0f0c11 1a161c 29242b 3c363f 565059 7c747b b0a6a4')
def bigorna(w,h,seed,quente=1,p=NEG):
    """bigorna de gigante, de lado: chifre à esquerda, mesa, cintura e pé. quente: lingote em brasa na mesa, com o clarão dele no aço"""
    C=[(.0,.13),(.05,.07),(.12,.03),(.22,0),(1,0),(1,.27),(.88,.31),(.78,.38),(.71,.48),(.69,.58),(.73,.67),(.85,.74),(.89,.79),(.89,1),(.17,1),(.17,.79),(.21,.74),(.34,.67),(.38,.58),(.36,.48),(.30,.40),(.21,.33),(.11,.26),(.04,.20)];W=w+4;H=h+16;m=poligono(W,H,[(x*w+2,y*h+14) for x,y in C]);yy,xx=np.mgrid[0:H,0:W].astype(float);u=(xx-2)/w;v=(yy-14)/h;n=(fbm(W,H,13,8,seed,3)-.5)*.42+(ruido(W,H,16,1.7,seed+1)-.5)*.14
    t=np.select([v<.085,v<.115,v<.30,v<.67,v<.79,v<.83],[.84,.16,.56-.14*u,.34-.55*np.abs(u-.50),.50-.18*np.abs(u-.5),.76],.40-.16*(u-.5))+n;t=np.where((v>=.27)&(v<.33)&(u>.2),t-.22,t);t=np.where((u<.22)&(v>.04)&(v<.13),t+.16,t);o=vazio(W,H);o[m]=tinta(np.clip(t,.03,.99),p,.16)[m]
    if quente:
        d=np.hypot(xx-2-w*.60,(yy-12)*1.25)/(w*.62);g=np.clip(1-d,0,1)**1.3*np.where(v<.10,1.,np.where(v<.30,.62,np.where(v<.67,.12,.46)));g=np.floor((g+(bay(H,W)-.5)*.10)*9)/9;z=m&(g>0);o[z,:3]=np.clip(o[z,:3]*(1+g[z][:,None]*.3)+np.array([255,116,28])*g[z][:,None]*.62,0,255).astype(np.uint8)
        e=m&~np.roll(m,1,1);o[e,:3]=np.clip(o[e,:3]*.6+np.array([196,72,20])*.5,0,255).astype(np.uint8)
    o=contorna(o,'060508')
    if quente:
        X=int(w*.42);L=int(w*.38);z=np.zeros(o.shape[:2],bool);z[6:15,X:X+L]=True;z=quebra(z,seed+5,1.2,8);yy,xx=np.mgrid[0:o.shape[0],0:o.shape[1]].astype(float);t=.95-.055*(yy-6)-.35*np.abs((xx-X)/L-.5)+(fbm(o.shape[1],o.shape[0],8,4,seed+6,2)-.5)*.3;o[z]=tinta(np.clip(t,.03,.99),LAV[2:],.2)[z];b=nd.binary_dilation(z)&~z&(o[...,3]==0);o[b,:3]=LAV[0];o[b,3]=255
    return o
def martelo(w=54,h=44,seed=3,corda=60):
    """martelo de forja pendurado por duas correntes"""
    c=corrente(corda,pal('0b090d 26222a 504a52 928c90'));o=vazio(w,corda+h-4);cola(o,c,8,0);cola(o,c,w-17,0);m=np.zeros((h,w),bool);m[6:h-14,3:w-3]=True;m[h-14:h-1,9:w-9]=True;yy,xx=np.mgrid[0:h,0:w].astype(float);t=.60-.30*(xx/w)-.18*(yy/h)+(fbm(w,h,12,8,seed,3)-.5)*.5;t=np.where((yy<9),t+.2,t);t=np.where((yy>=h-16)&(yy<h-13),.1,t);t=np.where(yy>h-4,.86,t);t=np.where((yy>=12)&(yy<15),t-.25,t);a=vazio(w,h);a[m]=tinta(np.clip(t,.03,.99),FER,.18)[m];z=m&(yy>=16)&(yy<24);a[z]=tinta(np.clip(t+.05,.03,.99),BRZ,.18)[z];cola(o,contorna(a,'070508')[1:-1,1:-1],0,corda-4);return o
def engrenagem(R,T,S,p,seed,n=8):
    """roda dentada em n quadros; o último emenda no primeiro. T dentes, S raios (T múltiplo de S)"""
    W=R*2+8;o=vazio(W*n,W);yy,xx=np.mgrid[0:W,0:W].astype(float);X=xx-W/2+.5;Y=yy-W/2+.5;d=np.hypot(X,Y);nz=(fbm(W,W,9,9,seed,2)-.5)*.35
    for q in range(n):
        a=np.arctan2(Y,X)+2*math.pi/S*q/n;den=np.abs(((a*T/6.2832)%1)-.5)*2;m=d<R-5+6*(den<.52+.10*(R-d)/6);aro=(d>R*.62)|(d<R*.27);rai=np.abs(((a*S/6.2832+.5)%1)-.5)*6.2832/S*d<3.2;m&=aro|rai;m&=d>R*.09;t=.50-.34*(X*.5+Y*.7)/R+nz+.16*((d>R*.62)&(d<R*.67))-.20*((d>R*.78)&(d<R*.82))+.14*((d<R*.27)&(d>R*.22))-.1*(rai&~aro);f=vazio(W,W);f[m]=tinta(np.clip(t,.03,.99),p,.16)[m];cola(o,contorna(f,'070508')[1:-1,1:-1],q*W,0)
    return o
def boca_de_forno(c,o,x,y,w,h,seed,f=1.):
    """porta de fornalha: arco de ferro com grade e o fogo atrás. (x,y) = meio e topo em px do mapa"""
    X=int(x-w//2+MARGEM);Y=int(y+HOR);yy,xx=np.mgrid[0:h,0:w].astype(float);cx=(w-1)/2;m=(yy>=w*.42)|(((xx-cx)/(w/2))**2+((yy-w*.42)/(w*.42))**2<=1);a=vazio(w,h);t=.12+.85*(yy/h)-.30*np.abs(xx-cx)/w+(fbm(w,h,7,14,seed,3)-.5)*.6;a[m]=tinta(np.clip(t,.02,.99),LAV,.3)[m]
    for k in range(5,w-2,8):a[:,k:k+3][m[:,k:k+3]]=np.array([*FER[2],255],np.uint8);z=m[:,k];a[z,k,:3]=FER[4]
    for k in (int(h*.42),int(h*.74)):z=m[k];a[k:k+3,z,:3]=FER[2];a[k,z,:3]=FER[5]
    M=np.zeros(o.shape[:2],bool);M[Y:Y+h,X:X+w]=m;B=o[Y-14:Y+h+10,X-14:X+w+14];d=nd.distance_transform_edt(~M[Y-14:Y+h+10,X-14:X+w+14]);H2,W2=d.shape;gy,gx=np.mgrid[0:H2,0:W2].astype(float);z=(d>0)&(d<=6.5);t=.52-.12*(gx/W2-.5)*2+.22*(d<2)-.22*(d>5.2)+(fbm(W2,H2,9,7,seed+1,2)-.5)*.4;projeta(B,z|(d==0),4,5,.5,3);B[z]=tinta(np.clip(t,.03,.99),FER,.18)[z];r=z&(d>3)&(d<5)&((gy.astype(int)%9)<2)&((gx.astype(int)%9)<2);B[r,:3]=FER[7];cola(c.vivo,a,X,Y);c.luz(x,y+h*.6,h*2.6,LUZ,1.0*f,.85,int(h*.8),.8)
def lavaqueda(w,h,seed,n=8):return queda(w,h,seed,pal('6a1008 a4230a d9480c f57a18 ffab2e ffdc62 fff6b4'),n,topo=3,larga=1.15,fios=(2.8,34),veloz=1,espuma=.75)
def cadinho(w=74,h=46,corda=70):
    """caldeirão de ferro tombado, preso por correntes, com a lava saindo pelo bico"""
    o=vazio(w+10,h+corda);yy,xx=np.mgrid[0:h,0:w].astype(float);inc=(xx-w/2)*.16;y=yy-inc-4;u=np.clip((y-6)/(h-16),0,1);hw=(w/2-5)*(1-.32*u**2);m=(np.abs(xx-w/2)<hw)&(y>6)&(y<h-10-3*np.cos((xx-w/2)/w*3));t=.56-.38*(xx-w/2)/w-.18*u+(fbm(w,h,12,9,3,3)-.5)*.5;a=vazio(w,h);a[m]=tinta(np.clip(t,.03,.99),FER,.18)[m];z=m&(np.abs(y-h*.42)<2.6);a[z]=tinta(np.clip(t+.08,.03,.99),BRZ,.18)[z];bo=((xx-w/2)/(w/2-3))**2+((y-7)/5.)**2<1;a[bo]=tinta(np.clip(.9-.25*np.abs(xx-w/2)/w*2+(fbm(w,h,9,3,5,2)-.5)*.4,.03,.99),LAV[3:],.2)[bo];b=bo&~nd.binary_erosion(bo,iterations=2);a[b,:3]=FER[5]
    k=corrente(corda+6,pal('0b090d 26222a 504a52 928c90'));cola(o,k,4,0);cola(o,k,w-10,int(4));cola(o,contorna(a,'070508')[1:-1,1:-1],4,corda-4);return o
@guarda
def forja_longe(w,h,seed,cor_,f):
    """fornalhas e chaminés ao longe, com bocas acesas, vigas e correntes. Repete na largura"""
    o=vazio(w,h);r=random.Random(seed)
    for i in range(6):W=r.randrange(110,220);H=r.randrange(60,130);base(o,rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*(.7+.3*math.sin(u*9+i)),seed+i,6,14),seed+i,ROC,18,1.1),int((i+r.random()*.5)*w/6),h+4,True)
    for i in range(7):
        W=r.randrange(34,62);H=r.randrange(110,200);x=int((i+.2+r.random()*.5)*w/7);m=silhueta(W,H,lambda u:.98 if .22<u<.78 else .62 if .06<u<.94 else .4,seed+i,1.2,9);a=chapa(m,seed+i,ROC);base(o,a,x,h+4,True)
        for k in range(2):
            b=vazio(12,9);b[...,:3]=LAV[6];b[1:-1,1:-1,:3]=LAV[7];b[...,3]=255;b[:2,[0,1,-1,-2]]=0;base(o,b,x+r.randrange(-6,7),h-24-k*34,True)
    o=nevoa(o,cor_,f);return o
@guarda
def forja_perto(w,h,seed,cor_,f):
    """vigas, roldanas, correntes e colunas de rocha no meio do caminho. Repete na largura"""
    o=vazio(w,h);r=random.Random(seed)
    for i in range(5):
        R=r.randrange(16,30);yy=np.arange(h)[:,None];x=int((i+r.random()*.5)*w/5);hw=R*(.7+1.0*(np.abs(yy/h-.45)*1.7)**2)+(ruido(9,h,9,16,seed+i)[:,:1]-.5)*R*.7;c=vazio(140,h);m=np.abs(np.arange(140)-70)<hw;c=rocha(m,seed+i,ROC,18,1.1);cola(o,c,x-70,0,True)
    for x,y,l in ((120,h-150,420),(760,h-132,380)):
        b=vazio(l,16);m=np.ones((16,l),bool);m[5:11]=False;b=chapa(np.ones((16,l),bool),seed+x,FER,.6);k=((np.arange(l)[None]+np.arange(16)[:,None]*2)%32<4)|((np.arange(l)[None]-np.arange(16)[:,None]*2)%32<4);v=(np.arange(16)[:,None]>3)&(np.arange(16)[:,None]<12)&~k;b[v]=0;cola(o,b,x,y,True)
        for q in range(4):cola(o,corrente(r.randrange(26,80),pal('0b090d 26222a 504a52 928c90'),gancho=q%2),x+30+q*l//4,y+14,True)
    for x,R in ((330,30),(1010,40),(1250,22)):cola(o,engrenagem(R,16,8,BRZ,seed+x,1),x,h-104-R,True)
    return nevoa(o,cor_,f)
QF=None
def fundo_comum(c):
    global QF
    c.im['*quadros']=quadros_do_rio(2,RIO2);c.camada('*ceu',ceu(1024,300,'070304 120506 230808 3a0c0a 5c160a 86280c b4460e d8701c',6,.12,.5,1.3),.03,-292);c.camada('*forja1',forja_longe(1024,240,41,'7a2a10',.66),.13,-232)
    if QF is None:QF=[queda(w,130,81+w,pal('7a2a10 9c3a12 c05414 dc7a24 f0a444 f8c874'),8,topo=2,larga=1.05,fios=(2.6,34),veloz=1,espuma=.4) for w in (20,10)]
    c.quadros([(QF[0],8,300,-22,8),(QF[1],8,690,-22,8,3),(QF[1],8,960,-22,8,5)],.13,1024);c.nevoa(.24,-90,86,NEV,.34,4,3);c.camada('*forja2',forja_perto(1408,250,53,'2a0c0a',.40),.42,-242);c.nevoa(.55,-54,48,'e0641e',.24,6,7)
def rio_de_lava(c,seed,topo,baixo,pedras=()):
    rio=c.rio=Rio(topo,baixo,seed,(5.5,3.4));c.campo_=8;c.agua=AGUA_;lon,y0=beira_longe(rio.W,rio.yt,seed+10,ROC,CRO[:6],None,alt=(7,16),campo=7,fios=.5,pedra=True,pontas=0);l=lon.copy()
    for X in range(rio.W):
        b=int(rio.yt[X]-y0)
        for j in range(14):
            y=b-j
            if 0<=y<l.shape[0] and l[y,X,3] and (j/14.+BAYER[y%4,X%4]*.35)<.66:l[y,X,:3]=(l[y,X,:3]*.5+LAV[4 if j<4 else 3]*.5).astype(np.uint8)
    c.mar=(l,y0)
    for q in pedras:rio.pedra(*q)
    for x in range(rio.xa+50,rio.xb-30,130):c.luz(x,-22,170,LUZ,.62,.95)
    return rio
def rochedo(R,seed):
    """rochedo no meio da lava: bicos de alturas diferentes, o pé em brasa e a beira de baixo torta"""
    r=random.Random(seed);w=int(R*2.7);h=int(R*(1.35+.55*r.random()));P=[(.5+(r.random()-.5)*.26,.96,.36)]+[(.16+.68*r.random(),.42+.36*r.random(),.17+.12*r.random()) for _ in range(2+(R>14))];m=silhueta(w,h,lambda u:max([.20*math.sin(math.pi*min(1,max(0,u)))**.5]+[q*max(0,1-abs(u-c)/l)**.85 for c,q,l in P]),seed,max(1.,R*.09),6);yy=np.arange(h)[:,None];m&=yy<h-1-2.6*ruido(w,2,5,2,seed+3)[0];a=rocha(m,seed,ROC,max(7,R*.62),1.1,volume=.8,desce=.5)
    fim=np.where(m.any(0),h-1-m[::-1].argmax(0),-1);d=fim[None]-yy;k=np.clip(1-d/(3.5+R*.26),0,1)*m;t=k+(bay(h,w)-.5)*.30;z=m&(t>.42);a[z,:3]=LAV[np.clip((t*7.2-1.2).astype(int),1,6)][z];return a
def pedras_quentes(c,L):
    """rochedos no leito da lava. L=[(x,y,rx)]"""
    for i,(x,y,R) in enumerate(L):c.fundos_.append((rochedo(R+3 if R<13 else R,int(x)%97+i),x,y+1))
def rachas(c,seed,n=26,y=(30,160)):
    """veios de brasa no calçamento"""
    r=random.Random(seed);H,W=c.terra.shape[:2];o=c.brasa
    for _ in range(n):
        x=r.randrange(130,W-260);y_=r.randrange(*y)+BARRA;L=r.randrange(18,64);a=r.choice([0,3.14])+(r.random()-.5)*.7
        for i in range(L):
            a+=(r.random()-.5)*.55;x+=math.cos(a);y_+=math.sin(a)*.55;X,Y=int(x),int(y_)
            if not(1<X<W-2 and y[0]-8<Y-BARRA<y[1]+8):break
            g=1-abs(i/L-.5)*2;o[Y,X,:3]=LAV[int(2+4*g)];o[Y,X,3]=255
            for dx,dy in ((0,1),(1,0),(0,-1)):
                if o[Y+dy,X+dx,3]==0:o[Y+dy,X+dx,:3]=LAV[1 if g>.4 else 0];o[Y+dy,X+dx,3]=255
def grelha(c,x,y,w,h,seed):
    """grade de ferro no piso, com o clarão da lava por baixo"""
    yy,xx=np.mgrid[0:h,0:w].astype(float);t=.36+.45*(fbm(w,h,24,9,seed,3)-.2)-.2*np.abs(yy/h-.5);a=tinta(np.clip(t,.02,.80),LAV,.3);b=vazio(w,h);u=xx+(yy-h/2)*.0
    q=((u.astype(int)%10)<4)|((yy.astype(int)%8)<3);b[q]=tinta(np.clip(.44+.20*((u.astype(int)%10)==0)-.16*((u.astype(int)%10)==3)+.18*((yy.astype(int)%8)==0)-.12*((yy.astype(int)%8)==2)+(fbm(w,h,12,7,seed+1,2)-.5)*.4,.05,.99),FER,.15)[q];B=(yy<4)|(yy>=h-4)|(xx<5)|(xx>=w-5);b[B]=tinta(np.clip(.52+.22*((yy<1)|(xx<1))-.22*((yy>=h-1)|(yy==3))+(fbm(w,h,12,7,seed+2,2)-.5)*.4,.05,.99),FER,.15)[B];X=x-w//2+MARGEM;Y=y-h//2+BARRA;s=c.terra[Y:Y+h,X:X+w];s[...]=np.where(b[...,3:]>0,b,s);v=b[...,3]==0;s[v,:3]=FER[0];o=c.brasa[Y:Y+h,X:X+w];o[v]=a[v];s2=c.terra[Y+h:Y+h+3,X:X+w,:3];s2[...]=(s2*.5).astype(np.uint8);c.luz(x,y,w*.95,LUZ,.62,.62);c.brilho.append([x,y,int(w*.5),'#ff6a1a',.45])
@guarda
def rodape_forja(w,h,seed,p):
    o=vazio(w,h);r=random.Random(seed)
    for k in range(9):W=r.randrange(50,130);H=r.randrange(10,26);base(o,rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*(.7+.25*math.sin(u*13+k)),seed+k,3,9),seed+k,p,12,.8),int((k+r.random()*.5)*w/9),h+2,True)
    base(o,troca(bigorna(58,32,3,0),p,0,.9),420,h+6,True);base(o,troca(engrenagem(24,16,8,FER,5,1),p,0,.9),1100,h+22,True);return o
class Forja(Dg):
    def __init__(s,*a):super().__init__(*a);s.fundos_=[];s.brasa=vazio(LARG,CHAO+BARRA);s.LZ=[]
    def molhadas(s,**k):
        """pedras do leito e a brasa do piso não passam pelo banho de luz"""
        o=vazio(LARG,ALT)
        for a,x,y in s.fundos_:base(o,a,x+MARGEM,HOR+y+2)
        if (o[...,3]>0).any():ys=np.where(o[...,3].any(1))[0];xs=np.where(o[...,3].any(0))[0];s.fixo('pedras',indexa(s.banha(o,-MARGEM,-HOR,**k),24)[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1],int(xs[0])-MARGEM,int(ys[0])-HOR)
        super().molhadas(**k)
def frente_comum(c):
    c.camada('*rodape',rodape_forja(1700,48,61,pal('070406 100a0d 1e1115 30191c 4a2624')),1.2,142,frente=True);l=linha(1408,120,71,4,True);y=9+30*np.clip(l-.30,0,1)**1.2*1.6+7*(linha(1408,16,73,2,True)-.5);m=np.arange(58)[:,None]<y;a=rocha(np.concatenate([m,m],1),75,pal('070406 0e080b 180f12 26171a 3a2224 5a322e'),19,.8,contorno=False)[:,704:704+1408];b=vazio(1408,58);cola(b,a,-704,0);cola(b,a,704,0);b[~m]=0;e=m&(~np.roll(m,-1,0)|~np.roll(m,-2,0));b[e,:3]=pal('4a1a14')[0];c.camada('*alto',b,1.15,topo=True,frente=True)
    g=c.grupo(1.15,1408,True,1);r=random.Random(77);K=[corrente(h,pal('070507 1a1418 38282a 6a4a42'),gancho=i%2) for i,h in enumerate((28,44,60,36,52))]
    for i in range(11):a=K[i%5];g.pendura(a,int((i+r.random()*.7)*128),r.randrange(-4,4),penduro(a,2.8,4,0))
FIM=lambda m,s:rocha_preta(m,s)
def piso(c,seed):
    c.terra,_=chao(LARG,CHAO+BARRA,seed,LAJE,pal('17090c 260c10 3a1016 52151a 6e1b1c 8a2520 a83826'),tam=22,centro=84+BARRA,meia=58,solta=16,mistura=pal('170f10 251718 351f1e 482926 5e352e 78463a 94604c'),poucas=.22,var=.85,gasto=.45,tufos=.30);corte(c.terra,170+BARRA,ROC[:6],'070406',seed+5)
def acaba(c,**k):
    f=c.fixo
    def fixo(nome,img,x=0,y=None,frente=False):
        if nome=='chao':img=img.copy();cola(img,c.brasa,0,0)
        return f(nome,img,x,y,frente)
    c.fixo=fixo;c.acaba(**k);c.fixo=f
def torre_de_ferro(p,x,h,w,seed,tubo_=1):
    """contraforte de chapas com cano ao lado, do chão ao teto"""
    m=np.zeros((ALT,LARG),bool);m[HOR-h:HOR+8,x-w//2+MARGEM:x+w//2+MARGEM]=True;m|=np.pad(m[:,6:],((0,0),(0,6)))&(np.arange(ALT)[:,None]>HOR-12);m|=np.pad(m[:,:-6],((0,0),(6,0)))&(np.arange(ALT)[:,None]>HOR-12);a=chapa(m,seed);yy,xx=np.mgrid[0:ALT,0:LARG].astype(float);u=(xx-MARGEM-x)/(w/2.);k=np.clip(1.06-.42*np.clip(u,-1,1)-.10*(np.abs(u)>.86),0,1.3);k=np.floor((k+(bay(ALT,LARG)-.5)*.08)*12)/12;a[m,:3]=np.clip(a[m,:3]*k[m][:,None],0,255).astype(np.uint8);projeta(p,m,6,6,.45,5);cola(p,a,0,0);b=m&~nd.binary_erosion(m,iterations=1,border_value=1);p[b,:3]=FER[0]
    if tubo_:t=vazio(LARG,ALT);X=x+tubo_*(w//2+9);tubo(t,[(X+MARGEM,HOR+8,6),(X+MARGEM,HOR-60,6),(X+MARGEM,-4,6)],FER,seed+3,casca=.25);z=t[...,3]>0;q=((yy.astype(int)%46)<5)&(np.abs(xx-MARGEM-X)<9)&(yy<HOR+6);t[q]=tinta(np.clip(.62-.05*(xx-MARGEM-X)-.10*((yy.astype(int)%46)>3),.05,.99),BRZ,.15)[q];projeta(p,t[...,3]>0,4,5,.5,3);cola(p,contorna(t,'070508')[1:-1,1:-1],0,0)
def dg_vorgath1():
    c=Forja('dg_vorgath1','070304','070406',(.40,.38,.42));fundo_comum(c);piso(c,1441);rachas(c,1443,30);rio=rio_de_lava(c,1521,[(150,-36),(280,-40),(380,-52),(480,-38),(720,-44),(860,-58),(980,-50),(1060,-38),(1320,-42),(1420,-56),(1530,-40),(1750,-40),(1840,-52),(1930,-38),(2010,-36)],[(150,-12),(280,-14),(390,0),(490,-10),(720,-12),(850,-1),(940,-2),(1050,-12),(1320,-12),(1440,2),(1540,-10),(1750,-12),(1850,1),(1940,-10),(2010,-12)])
    for x,y,R in ((268,-24,9),(330,-36,20),(440,-16,11),(760,-26,12),(812,-42,8),(1000,-20,22),(1350,-24,10),(1400,-40,9),(1500,-26,24),(1780,-22,10),(1896,-30,20)):rio.pedra(x,y,R*1.12,R*.30,.9);pedras_quentes(c,[(x,y,R)])
    rio.queda(927,14,-27,.8)
    nossa_margem(c,[rio],1551,None,rampa=40,relevo=.6)
    a=rocha_preta(pe_parede(np.ones((ALT,LARG),bool),1559),1561)
    v=vaos([[(204,14),(196,-40),(222,-84),(288,-108),(380,-114),(460,-102),(508,-68),(520,-26),(510,14)],[(712,14),(704,-46),(738,-94),(820,-114),(930,-118),(1020,-104),(1060,-64),(1066,-22),(1056,14)],[(1306,14),(1298,-46),(1328,-92),(1400,-112),(1480,-108),(1544,-80),(1562,-34),(1552,14)],[(1738,14),(1730,-42),(1760,-84),(1826,-106),(1892,-98),(1936,-62),(1946,-22),(1940,14)]],1563,8,19);livre=espessura(a,v,1565,14,.30,.70);a[livre]=0;contraluz(a,livre,'ff8a2c',.55,2.1);p=c.plano=a;yy,xx=np.mgrid[0:ALT,0:LARG].astype(float)
    ce=forma(LARG,ALT,MP([(-170,-280),(100,-280),(124,-190),(146,-120),(160,-60),(160,8),(-170,8)]),1567,7,18);esp=espessura(p,ce,1569,14);d=np.hypot((xx-MARGEM+70)/230.,(yy-HOR+170)/200.);u=tinta(np.clip(1.0-d*.92+(fbm(LARG,ALT,46,40,1571,3)-.5)*.26,0,.99),pal('0c0506 1e0a0a 3c120c 66200c 963a10 c85e18 ee9030 fbc060'),.55);p[esp]=u[esp];escada_parede(p,[(162-i*22,-8-i*13) for i in range(15)],LAJE,1573,5,4,lambda m,s:alvenaria(m,s,ROC,(12,17),(18,38),falta=.05),LAJE[1:])
    tun=forma(LARG,ALT,MP([(2046,14),(2048,-44),(2072,-80),(2114,-96),(2160,-98),(2210,-88),(2210,14)]),1575,6,14);es=espessura(p,tun,1577,15);p[es]=breu(es,'070304','c8480e')[es];musgo_em(p,1579,CRO[2:7],.50,(2,6))
    for i,P in enumerate(([(546,12),(538,-40),(552,-92),(590,-128),(650,-134),(696,-104),(700,-50),(694,12)],[(1104,12),(1096,-50),(1112,-108),(1160,-140),(1216,-136),(1256,-100),(1262,-44),(1252,12)],[(1592,12),(1586,-44),(1600,-92),(1644,-120),(1694,-104),(1716,-60),(1712,12)])):rasgo(p,P,1581+i*3)
    boca_de_forno(c,p,574,-58,38,52,1591);boca_de_forno(c,p,1654,-66,44,60,1593);torre_de_ferro(p,1084,250,26,1597,-1);torre_de_ferro(p,1990,250,30,1601,-1)
    P=c.poe;bg=bigorna(122,66,3);t=vazio(LARG,ALT);base(t,bg,1182+MARGEM,HOR+10);projeta(p,t[...,3]>0,7,5,.42,5);c.acesa(bg,1182,10);sombra(c.chao,1184+MARGEM,12,62,7,.5);P(dragao(),1584,10,k=.5);P(vira(dragao()),1732,11,k=.5);P(pilar_ferro(),548,8);P(pilar_ferro(),700,8);mo=lambda W,H,s:rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.6*(.75+.25*math.sin(u*11+s)),s,3,9),s,ROC,13,.8,musgo=CRO[2:7]);P(mo(90,26,5),236,10);P(mo(70,20,7),1106,11);P(mo(110,30,9),1328,10);P(mo(60,18,11),1940,11);P(bigorna(40,24,5,0),640,11);P(peca('dead_Bones_shadow1_7'),860,11);P(peca('dead_Bones_shadow1_3'),1420,12);P(peca('ctBarrel'),672,12);c.fecha()
    for x,y,w,s in ((900,96,110,3),(1470,118,96,5),(420,120,92,7)):grelha(c,x,y,w,36,s)
    c.luz(1194,-58,150,CEU_,.85,.85,46,.6);c.luz(-60,-150,300,CEU_,1.35,.95);c.luz(80,-30,210,CEU_,.7);c.luz(130,30,190,CEU_,.55,.45);c.luz(880,-40,180,CEU_,.7,1.,70,.6)
    encosta(c,-1,1611,FIM);descida(c,1613,LAJE,ROC,'070304','d8500e',borda=ROC[1:],junta=19,tam=(6,11));acaba(c);c.camada('feixe',feixes(1615,[(-130,-250,34,.80,260),(-86,-262,48,.70,285)],'ffc880'),1,-HOR,0,.16,.4)
    g=c.grupo();cad=cadinho();c.op('p',1,0,[[c.peca(cad,[0,cad.shape[0],1.6,3,0]),846,-184]]);qd=lavaqueda(12,40,1617);c.quadros([(qd,8,927,-24,10)]);E1=engrenagem(35,16,8,BRZ,1619);E2=engrenagem(23,16,8,FER,1621);c.quadros([(E1,8,640,-52+36,9),(E2,8,694,-34+20,9,4)])
    mt=martelo(56,44,1623,74);c.op('b',5,3.4,0,[['p',1,0,[[c.peca(mt),1196-28,-172]]]])
    for x,h in ((250,58),(330,40),(486,70),(760,64),(1010,50),(1346,72),(1430,46),(1524,60),(1770,54),(1860,72)):k=corrente(h,pal('0b090d 26222a 504a52 928c90'),gancho=1 if h<60 else None);g.pendura(k,x,-116,[0,k.shape[0],2.6,4,0])
    c.op('v',[[1200,-66,40,8,'#5a3a34',5,12,3],[574,-60,46,8,'#3a2826',4,9,3],[928,-26,26,6,'#ffb060',4,10,2]]);c.op('h',[[574,-10,.7,'v',0],[1654,-10,.9,'v',0]]);c.op('l',c.brilho+[[2150,66,96,'#c8480e']]);c.nevoa(1.0,-20,50,'c04a1c',.13,7,23);frente_comum(c);jamba(c,1625,FIM,tinge='c04a18')
    c.solta('brasa',30,['ffdc62','ff7a18','b02a0a'],-110,150);c.solta('poeira',10,['c06a48','ffab2e'],-100,130);c.op('e','pedra',9,-118,['#2a1a1d','#73352f','#ffab2e','#f57a18'],760,260,-24);c.op('e','bolha',4,0,['#fff6b4','#ff9718','#d9270e','#ffd342'],0)
    c.sons=[['lava',360,300,.5],['lava',760,260,.5],['lavaqueda',928,240,.5],['lava',1430,280,.5],['lava',1840,260,.45],['fogo',574,140,.4],['fogo',1654,140,.4],['vento',60,420,.2]]
    return c
def garganta_do_demonio(D,n=8):
    """o fogo dentro da boca e a lava que escorre por cima do lábio, em n quadros"""
    W,H=66,62;o=vazio(W*n,H);X0,Y0=64,98;s=D[...,:3].astype(int).sum(-1);boca=np.zeros((H,W),bool);z=poligono(D.shape[1],D.shape[0],((72,101),(118,101),(121,116),(118,131),(72,131),(69,116)))&(s<74)&(D[...,3]>0);h=min(H,D.shape[0]-Y0);boca[:h]=z[Y0:Y0+h,X0:X0+W];boca=nd.binary_closing(boca,iterations=1);yy,xx=np.mgrid[0:H,0:W].astype(float);G=ruido(W,64,5,9,5);G2=ruido(W,64,9,14,7);G=G*(.5+.5*np.cos(np.arange(64)/64.*6.2832)[:,None])+np.roll(G,32,0)*(.5-.5*np.cos(np.arange(64)/64.*6.2832)[:,None]);q2=lavaqueda(32,18,31,n);w2=q2.shape[1]//n
    for q in range(n):
        g=G[(yy.astype(int)+q*8)%64,xx.astype(int)];t=.10+.030*yy+(g-.5)*.62-.012*np.abs(xx-W/2)+.06*math.sin(q/n*6.28);f=vazio(W,H);f[boca]=tinta(np.clip(t,.02,.99),LAV,.3)[boca];cola(f,q2[:,q*w2:(q+1)*w2],(W-w2)//2,20);cola(o,f,q*W,0)
    return o,X0,Y0
def olhos_do_demonio(n=8,W=112,H=26):
    """as brasas dos olhos: respiram fora do compasso da boca. Devolve os quadros e o canto dentro do rosto"""
    o=vazio(W*n,H);P=(((71,80),(76,81),(88,87),(84,90),(78,88)),((119,80),(114,81),(102,87),(106,90),(112,88)))
    for q in range(n):
        s=.5+.5*math.sin(q/n*6.2832)
        for k,p in enumerate(P):
            m=poligono(W,H,[(x-40,y-72) for x,y in p]);f=vazio(W,H);d=nd.distance_transform_edt(m);t=.46+.20*d/2.+.26*s;f[m]=tinta(np.clip(t,.02,.99),LAV[2:],.15)[m];g=nd.binary_dilation(m,iterations=1+(s>.6))&~m;f[g,:3]=LAV[2 if s>.4 else 1];f[g,3]=255;cola(o,f,q*W,0)
    return o,40,72
def dg_vorgath2():
    c=Forja('dg_vorgath2','060203','060305',(.33,.31,.37));fundo_comum(c);piso(c,2441);rachas(c,2443,44);rio=rio_de_lava(c,2521,[(190,-36),(320,-42),(480,-56),(620,-46),(800,-54),(960,-64),(1100,-52),(1200,-40)],[(190,-12),(320,-12),(480,1),(620,-9),(800,-3),(960,2),(1100,-8),(1200,-14)])
    for x,y,R in ((300,-24,10),(400,-34,22),(560,-22,12),(690,-28,16),(860,-44,10),(920,-22,24),(1060,-26,12)):rio.pedra(x,y,R*1.12,R*.30,.9);pedras_quentes(c,[(x,y,R)])
    rio.queda(760,20,-37,.9);rio.queda(1086,11,-31,.8)
    nossa_margem(c,[rio],2551,None,rampa=40,relevo=.6);a=rocha_preta(pe_parede(np.ones((ALT,LARG),bool),2559),2561)
    v=vaos([[(246,14),(236,-44),(262,-96),(340,-134),(470,-156),(640,-166),(820,-176),(960,-168),(1080,-140),(1140,-96),(1160,-40),(1150,14)]],2563,9,22);livre=espessura(a,v,2565,17,.30,.70);a[livre]=0;contraluz(a,livre,'ff8a2c',.55,2.1);p=c.plano=a;yy,xx=np.mgrid[0:ALT,0:LARG].astype(float)
    m=forma(LARG,ALT,MP([(6,10),(2,-46),(18,-86),(58,-108),(98,-104),(130,-78),(140,-36),(134,10)]),2567,5,15);es=espessura(p,m,2569,11);u=tinta(np.clip(.92-np.hypot((xx-MARGEM-70)/80.,(yy-HOR+112)/74.)*.85+(fbm(LARG,ALT,20,16,2571,3)-.5)*.2,0,.99),pal('0c0406 220a0a 48140c 802a0c c0560e ec9234'),.5);p[es]=u[es];e=vazio(LARG,ALT);escada_frente(e,72,9,-86,54,31,11,LAJE,2573,.60,.98,.60,2.0);e[~(m&(nd.distance_transform_edt(m)>3))]=0;cola(p,e,0,0)
    # o corpo da fornalha: paredão de chapas dentro da rocha, chaminés e canos
    rasgo(p,[(1172,12),(1160,-70),(1176,-150),(1230,-206),(1310,-232),(1390,-232),(1470,-206),(1524,-150),(1540,-70),(1528,12)],2581,larg=16);al=forma(LARG,ALT,MP([(1662,13),(1654,-32),(1670,-68),(1708,-82),(1748,-68),(1766,-32),(1760,13)]),2583,5,13);e2=espessura(p,al,2585,12,.24,.55);p[e2]=tinta(.24+.5*(fbm(LARG,ALT,16,12,2587,3)-.3)+.2*((yy-HOR+60)/70.),ROC[:5],.3)[e2]
    for x,s,R in ((1206,1,15),(1494,-1,15),(1244,1,9),(1456,-1,9)): # canos que saem da fornalha e somem no teto
        t=vazio(LARG,ALT);tubo(t,curva(MP([(x+s*66,-30,R),(x+s*30,-44,R),(x+s*4,-78,R),(x,-130,R),(x,-280,R)])),FER,2591+x,casca=.28);q=(t[...,3]>0)&((yy.astype(int)%52)<6)&(yy<HOR-90);t[q]=tinta(np.clip(.62-.4*(xx-MARGEM-x)/R*.5-.12*((yy.astype(int)%52)>4),.05,.99),BRZ,.15)[q];t[np.arange(ALT)[:,None].repeat(LARG,1)>HOR-8]=0;projeta(p,t[...,3]>0,6,7,.45,5);cola(p,contorna(t,'070508')[1:-1,1:-1],0,0)
    boca_de_forno(c,p,1200,-40,30,44,2595,.7);boca_de_forno(c,p,1500,-40,30,44,2597,.7);torre_de_ferro(p,1590,250,30,2599,1);torre_de_ferro(p,1930,250,30,2601,-1);musgo_em(p,2603,CRO[2:7],.50,(2,6))
    D=demonio();dx=1350-95;dy=10-D.shape[0];na_parede(p,D,dx+MARGEM,dy+HOR,8,8,.4);P=c.poe;mo=lambda W,H,s:rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.6*(.75+.25*math.sin(u*11+s)),s,3,9),s,ROC,13,.8,musgo=CRO[2:7])
    def tampo(w,h): # chapa de ferro com moldura e rebites
        yy,xx=np.mgrid[0:h,0:w].astype(float);u=np.abs(xx-(w-1)/2);t=.46-.10*(1-yy/h)+(ruido(w,h,30,1.8,2615)-.5)*.20+(fbm(w,h,26,12,2617,3)-.5)*.34;q=np.minimum(w/2-4-u-(1-yy/23.)*6,np.minimum(yy-1,22-yy));t=np.where((q>=4)&(q<5),t-.24,t);t=np.where(q<4,t+.12,t);g=(q>=1)&(q<3)&((xx.astype(int)%9)<2);t=np.where(g,.92,t);return tinta(np.clip(t,.03,.99),FER,.18)
    estrado(c,1700,94,2619,tampo,lambda w,h:chapa(np.ones((h,w),bool),2621),'070508')
    P(mo(84,26,5),1270,12);P(mo(84,26,6),1430,12);P(dragao(),1130,12,k=.5);P(vira(dragao()),1572,12,k=.5);P(pilar_ferro(),1650,9);P(pilar_ferro(),1756,9);P(escuro(peca('dead_Pile_sculls_shadow1'),.72),1250,13);P(peca('skulls'),1440,14);P(mo(120,34,7),210,10);P(mo(70,20,9),560,12);P(mo(96,28,11),1860,11);P(bigorna(76,44,5,0),1846,13);P(peca('dead_Bones_shadow1_6'),720,12);P(peca('dead_Bones_shadow1_9'),860,11);P(peca('dead_Bones_shadow1_10'),892,11);P(peca('dead_Bones_shadow1_12'),1036,12);c.fecha()
    po=vazio(130,14);y2,x2=np.mgrid[0:14,0:130].astype(float);mm=quebra(((x2-65)/54.)**2+((y2-5)/4.4)**2<1,2611,2.4,12);po[mm]=tinta(np.clip(.62+(fbm(130,14,22,4,2613,3)-.5)*.9+.3*(1-np.abs(x2-65)/65),.02,.99),LAV,.3)[mm];b_=nd.binary_dilation(mm,iterations=1)&~mm;po[b_,:3]=LAV[0];po[b_,3]=255;cola(c.brasa,po,1350-65+MARGEM,BARRA-1) # poça rente à boca: acaba antes da primeira casa
    for x,y,w,s in ((540,112,110,3),(980,124,96,5),(1560,118,104,7)):grelha(c,x,y,w,34,s)
    c.luz(1350,-10,330,LUZ,1.0,.80,110);c.luz(1350,26,330,LUZ,.80,.34);c.luz(72,-80,170,CEU_,.9,.9);c.luz(1650,-58,120,CEU_,.95,.95);c.luz(1756,-58,120,CEU_,.95,.95);c.luz(1702,28,130,CEU_,.75,.42);encosta(c,-1,2621,FIM);encosta(c,1,2623,FIM);acaba(c)
    q,X0,Y0=garganta_do_demonio(D);c.quadros([(q,8,dx+X0+33,dy+Y0+62,9)]);q,X0,Y0=olhos_do_demonio();c.quadros([(q,8,dx+X0+56,dy+Y0+26,6)]);g=c.grupo()
    for x,h in ((300,64),(420,48),(540,80),(660,52),(780,70),(910,44),(1030,84),(1110,56),(1660,40),(1800,60)):k=corrente(h,pal('0b090d 26222a 504a52 928c90'),gancho=1 if h<62 else None);g.pendura(k,x,-118,[0,k.shape[0],2.6,4,0])
    qd=lavaqueda(16,118,2625);qe=lavaqueda(9,110,2627);c.quadros([(qd,8,760,-34,10),(qe,8,1086,-28,10,3)]);E1=engrenagem(28,16,8,BRZ,2629);c.quadros([(E1,8,1610,-74+28,8),(E1,8,1900,-60+28,8,4)])
    c.op('v',[[1206,-96,40,10,'#4a2c28',5,11,4],[1494,-96,40,10,'#4a2c28',5,12,4],[752,-38,26,6,'#ffb060',4,10,2],[1350,-16,54,12,'#6a2a18',5,14,3]]);c.op('h',[[1200,-8,.7,'v',0],[1500,-8,.7,'v',0],[1254,-4,.8,'v',40],[1446,-4,.8,'v',40],[1650,-46,.9,'v',44],[1756,-46,.9,'v',44]])
    c.op('l',c.brilho+[[dx+80,dy+86,20,'#ff6a1a'],[dx+110,dy+86,20,'#ff6a1a'],[760,-34,60,'#ffae58'],[1086,-28,44,'#ffae58']]);c.nevoa(1.0,-20,54,'c04a1c',.18,7,23);frente_comum(c);c.nevoa(1.05,60,100,'8a2c14',.10,-9,29,frente=True)
    c.solta('brasa',44,['ffdc62','ff7a18','b02a0a'],-112,150);c.solta('poeira',10,['c06a48','ffab2e'],-100,130);c.op('e','pedra',7,-118,['#2a1a1d','#73352f','#ffab2e','#f57a18'],360,560,-22);c.op('e','bolha',3.4,0,['#fff6b4','#ff9718','#d9270e','#ffd342'],0)
    c.sons=[['lava',420,340,.5],['lavaqueda',760,280,.55],['lava',900,300,.5],['lavaqueda',1086,200,.35],['fogo',1350,380,.7],['fogo',1702,150,.3],['vento',72,420,.2]]
    return c
CENAS=[dg_vorgath1,dg_vorgath2]
