# Arena da GvG: coliseu cheio, sol a pino, duas guildas. O azul entra pela esquerda e o vermelho pela direita; a estrutura é a mesma dos dois lados
# (justa), mas nada é espelhado: cada pessoa, pedra e bandeira sai de um sorteio próprio. Bases, centro e trilho estão nas medidas do servidor.
from relevo import *
from cnossos import listras
NOTA='Arte da Arena da GvG: coliseu, torcida, bandeiras, areia, bases e trilho desenhados aqui; leões das Ruínas de Cnossos do próprio jogo.'
TRV=pal('4c423e 736459 9a8773 bda88c d6c3a4 e9dabd f7edd4');ARE=pal('8c6a46 a68056 bc9667 ccaa7b d9ba8c e4ca9f eedab4 f7e9cb');AZU=pal('0c1c40 173672 2658ac 4080d8 78b0f4 bcdcff');VER=pal('3a0c12 701c20 aa322e dc5444 f68c72 ffc8b4')
OUR=pal('4a2c14 805420 b88430 e0b04c f6d884 fff6cc');FER=pal('15171c 2a2e36 454c57 687280 98a2ac');MAD=pal('2c1c14 4a3020 6c4a30 8e6844 b08a5c');MAR=pal('4a4248 746a70 a0969a c6bec0 e2dcdc f8f4f0');OCR=pal('3e1c16 62301f 8a4a2e ae6a42 cc9064');NEG=pal('12101a 1e1b2a 2c293c 3e3a52 565272')
XA,XB,XC=336,1712,1040;AR='a8cce4'
PELE=('f0c09a','d89a70','a86a48','7a4a32');CAB=('2a1c18','5a3820','8a6034','c8a060','3a3a44','e8e0d8');NEU=('d8c8a4','b89468','8a7a5c','e8e0cc','9a8a90','6a7a5a','c8a040','7a5a4a')
def pessoa(h,corpo,pele,cab,braco,seed,q=0,n=6,con=True):
    """um torcedor visto de frente, da cintura para cima. braco: 0 baixos, 1 um erguido, 2 os dois, 3 palmas. q de n: pula e agita"""
    u=q/n*2*math.pi;g=h/13.;W=int(13*g)+2;H=int(h*1.42)+2;o=vazio(W,H);c=W/2.-.5;s=(0 if q==0 and n==1 else int(round((1-math.cos(u))*1.15*g)));b=H-1;co=pal(corpo)[0].astype(float);pe=pal(pele)[0].astype(float);ca=pal(cab)[0].astype(float);yy,xx=grade(W,H);Y=yy-(H-h)+s;X=xx-c
    m=(Y>=h*.40)&(np.abs(X)<h*(.27+.10*np.clip((Y-h*.4)/(h*.3),0,1)))&(Y<h+s);t=1.10-.5*np.clip((X+h*.1)/(h*.5),-.3,.8)-.26*np.clip((Y-h*.6)/(h*.5),0,1);o[m,:3]=np.clip(co*t[...,None],0,255)[m];o[m,3]=255
    def br(x0,y0,x1,y1):
        k=max(2,int(math.hypot(x1-x0,y1-y0)*1.5))
        for i in range(k+1):
            a=i/k;x=int(round(c+x0+(x1-x0)*a));y=int(round((H-h)-s+y0+(y1-y0)*a))
            for e in range(max(1,int(round(g*1.4)))):
                if 0<=x+e<W and 0<=y<H:o[y,x+e]=[*(pe if a>.45 else co*.9).astype(np.uint8),255]
    w=h*.30;d=math.sin(u+seed)*h*.17
    if braco in(1,2):br(-w,h*.48,-w-h*.10+d,-h*.06)
    if braco==2:br(w,h*.48,w+h*.10+d,-h*.06)
    if braco==1:br(w,h*.5,w+1,h*.8)
    if braco==3:e=(1+math.cos(u))*h*.13;br(-w,h*.5,-e-1,h*.30);br(w,h*.5,e,h*.30)
    r=h*.205;hd=(X/(r*.92))**2+((Y-h*.22)/r)**2<1.12;t=1.06-.30*np.clip(X/r,-.4,1);o[hd,:3]=np.clip(pe*t[...,None],0,255)[hd];o[hd,3]=255;hc=hd&(Y<h*(.17 if seed%3 else .24));o[hc,:3]=np.clip(ca*t[...,None],0,255)[hc]
    return contorna(o,'%02x%02x%02x'%tuple((co*.22+12).astype(int))) if con else o
def sorte_de_cor(r,u,div,larg=420.):
    """quem torce para quem: azul à esquerda, vermelho à direita, misturado no meio"""
    k=1/(1+math.exp((u-div)/larg*7));q=r.random()
    if q<.60:return ('%02x%02x%02x'%tuple(AZU[r.choice((2,3,3,4))])) if r.random()<k else ('%02x%02x%02x'%tuple(VER[r.choice((2,3,3,4))]))
    return r.choice(NEU)
def plateia(w,h,linhas,tam,seed,div,arco,cor_,f,corredor=170,vazios=.10,vivos=.2,con=True,degrau=TRV):
    """arquibancada em curva: degraus de pedra e gente de verdade em cada um. Devolve a imagem e os lugares dos que se mexem"""
    o=vazio(w,h);r=random.Random(seed);x=np.arange(w);V=[];lin=[y+arco(x) for y in linhas]
    for j,ly in enumerate(lin):
        yy=np.arange(h)[:,None];m=(yy>=ly-1)&(yy<ly+tam*.9);t=.62-.05*(yy-ly)+(fbm(w,h,40,5,seed+j,2)-.5)*.4+.22*(yy-ly<1);o[m]=cheia(w,h,degrau,t)[m];X=r.uniform(-4,4)
        while X<w-2:
            a=(X+j*9)%corredor
            if a<tam*1.1 or r.random()<vazios:X+=tam*.7;continue
            co=sorte_de_cor(r,X,div);y=int(ly[min(w-1,max(0,int(X)))]+tam*.62);b=r.choice((0,0,0,0,1,3,2)) if r.random()<.6 else 0
            if r.random()<vivos and j>0:V.append((int(X),y,co,j))
            else:
                p=pessoa(tam,co,r.choice(PELE),r.choice(CAB),b,r.randrange(9),0,1,con)
                if r.random()<.5:p=vira(p)
                base(o,p,X,y,True)
            X+=tam*r.uniform(.62,.98)
    return nevoa(o,cor_,f),V
def torcida_viva(c,V,tam,f,rep,y0,seed,cor_,k,limite=80):
    """os que pulam, batem palma e agitam o braço"""
    r=random.Random(seed);B={};Q=[];n=6
    for x,y,co,j in (V if len(V)<=limite else r.sample(V,limite)):
        b=r.choice((1,2,2,3));kk=(co,b,r.randrange(2))
        if kk not in B:pe,ca=r.choice(PELE),r.choice(CAB);sd=r.randrange(9);B[kk]=np.concatenate([nevoa(pessoa(tam,co,pe,ca,b,sd,q,n),cor_,k) for q in range(n)],1)
        Q.append((B[kk],n,x,y+y0,r.choice((5,6,7)),r.randrange(n)))
    c.quadros(Q,f,rep)
SIG=np.array([[int(q) for q in l] for l in ('00011000','00011000','00111100','11111111','00111100','00011000','00011000','00011000')])
def bandeirao(w,h,haste,seed,p,n=8,cor_=None,k=0):
    """bandeira grande no mastro, batendo no vento"""
    b=bandeira(w,h,n,seed,p,SIG if seed%2 else None,.35,3.6);bw=b.shape[1]//n;W=bw+5;H=haste;o=vazio(W*n,H)
    for q in range(n):
        f=vazio(W,H);ps=np.round(1.5+2.2*np.arange(H)/H*(1 if seed%2 else -1)+(1.4 if seed%2==0 else 0)).astype(int);f[np.arange(2,H),ps[2:]]=[*MAD[3],255];f[np.arange(2,H),ps[2:]+1]=[*MAD[1],255];f[0:2,ps[0]:ps[0]+2]=[*OUR[4],255];cola(f,b[:,q*bw:(q+1)*bw],3,2);cola(o,f,q*W,0)
    return nevoa(o,cor_,k) if cor_ else o
def anel_de_arcos(w,h,seed,cor_,f):
    """o anel de fora do coliseu, do outro lado da arena: dois andares de arcos, cornija e mastros; um pedaço ruiu e deixa o céu entrar"""
    o=vazio(w,h);yy,xx=grade(w,h);x=xx[0];r=random.Random(seed);cu=8*np.cos(x/w*2*math.pi);al=np.interp(x,[0,110,150,200,250,300,560,600,640,690,1024],[8,8,20,34,46,46,46,30,14,6,8])+(linha(w,9,seed,3,True)-.5)*7+cu;m=yy>=al;a=alvenaria(m,seed+1,TRV,(5,8),(9,20),.12,1.6);k=1-.2*np.clip((yy-al)/60.,0,1);a[...,:3]=(a[...,:3]*k[...,None]).astype(np.uint8)
    for j,(y,hh) in enumerate(((20,20),(50,22))):
        P=25.6;u=((x+j*6)%P-P/2);Yc=y+cu;v=(np.abs(u)<7.6)&(yy<Yc+hh)&((yy>Yc+7)|(np.hypot(u[None],(yy-Yc-7))<7.6))&m&(yy>al+3);d=(np.abs(u)<9.4)&(yy<Yc+hh)&((yy>Yc+7)|(np.hypot(u[None],(yy-Yc-7))<9.6))&m&~v;a[d]=[*TRV[5],255];a[v]=0 if j==0 else [*TRV[0],255];z=m&(np.abs(yy-Yc-hh-1)<1.4);a[z]=[*TRV[6],255];z=m&(np.abs(yy-Yc-hh-3)<1.0);a[z]=[*TRV[1],255]
    b=m&~np.roll(m,1,0);a[b]=[*TRV[6],255];return nevoa(a,cor_,f)
def disco(rx,ry,seed,cor_,simbolo):
    """marca de pedra embutida na areia: aro de travertino, anel esmaltado na cor do time e o símbolo; a areia cobre um pedaço da beira"""
    W=rx*2+6;H=ry*2+6;yy,xx=grade(W,H);X=(xx-W/2+.5)/rx;Y=(yy-H/2+.5)/ry;r=np.hypot(X,Y);a=(np.arctan2(Y,X)/(2*math.pi))%1;R_=np.random.RandomState(seed);o=vazio(W,H);n1=fbm(W,H,9,5,seed,2)-.5;n2=fbm(W,H,50,20,seed+1,3)-.5
    def anel(r0,r1,p,n,k):
        z=(r>=r0)&(r<r1);q=a*n;f=q-np.floor(q);i=np.floor(q).astype(int)%n;L=np.hypot(X*rx,Y*ry)/np.maximum(r,.01)*2*math.pi*r/n;j=(np.minimum(f,1-f)*L<.7)|(r-r0<.8/ry)|(r1-r<.8/ry);t=k+(R_.rand(n)[i]-.5)*.24+n1*.34+n2*.5-.08*Y;t=np.where(j,t-.26,t);o[z]=cheia(W,H,p,t)[z]
    anel(0,.60,TRV[1:],7,.60);anel(.60,.82,cor_,24,.60);anel(.82,1.0,TRV,30,.56);e=simbolo(X/.60,Y/.60)&(r<.58);so=np.roll(e,(1,1),(0,1))&~e&(r<.6);o[so,:3]=(o[so,:3]*.66).astype(np.uint8);o[e]=cheia(W,H,cor_,.62+n1*.4+n2*.5-.1*Y)[e];o[(fbm(W,H,22,10,seed+7,3,g=.65)>.66)|((r>.90)&(fbm(W,H,12,7,seed+8,2)>.60))]=0;return o
def espadas(X,Y):
    """duas espadas cruzadas dentro de um escudo"""
    es=(np.abs(X)<.60)&(Y>-.66)&(Y<.70-1.0*np.abs(X)**1.8);bo=es&~((np.abs(X)<.50)&(Y>-.56)&(Y<.58-1.0*np.abs(X)**1.8));k=np.zeros(X.shape,bool)
    for q in (-1,1):u=(X*q+Y)*.707;v=(-X*q+Y)*.707;k|=(np.abs(v)<.055)&(np.abs(u)<.50)|((np.abs(u-.24)<.045)&(np.abs(v)<.16))
    return bo|(k&es)
def coroa_de_louro(X,Y):
    r=np.hypot(X,Y);a=np.arctan2(X,Y);l=(np.abs(r-.72)<.13*np.abs(np.sin(a*9)))&(np.abs(a)<2.75);s=np.abs(((a/(2*math.pi)*8)%1)-.5)*2;return l|(r<.12+.36*s**1.6)
def areia_da_arena(seed):
    w,h=LARG,CHAO+BARRA;yy,xx=grade(w,h);y=yy-BARRA;k=terra(w,h,ARE,seed,.55);t=k/7.;t=t*.62+.24+(fbm(w,h,170,60,seed+1,3)-.5)*.40;ri=np.sin((y+7*np.sin(xx/83.)+(fbm(w,h,70,40,seed+2,2)-.5)*26)*1.15)*np.clip((fbm(w,h,120,50,seed+3,3)-.48)*5,0,1);t+=ri*.055;o=cheia(w,h,ARE,t,None,.12);f=(y<11+3*ruido(w,2,24,2,seed+4)[0]);o[f,:3]=(o[f,:3]*.80).astype(np.uint8);r=random.Random(seed+5)
    for _ in range(150): # pegadas e arrastos
        X=r.randrange(270,1780)+MARGEM;Y=r.randrange(16,160)+BARRA;l=r.randrange(3,7) if r.random()<.75 else r.randrange(12,34);dy=r.uniform(-.25,.25)
        for i in range(l):
            Yq=int(Y+i*dy);o[Yq,X+i,:3]=(o[Yq,X+i,:3]*.84).astype(np.uint8);o[Yq+1,X+i,:3]=np.clip(o[Yq+1,X+i,:3]*1.07,0,255)
    return PC.pisado(o,seed+6,.45)
def nivela(T):
    """justiça: a claridade do chão é a mesma a igual distância do centro, nos dois lados, para nenhum time enxergar melhor"""
    x=np.arange(LARG);m=2*(XC+MARGEM)-x;ok=(m>=0)&(m<LARG)
    for v in (190,120,90):
        l=nd.uniform_filter1d(np.median(luma_(T[BARRA:BARRA+166].astype(float)),0),v);g=np.ones(LARG);g[ok]=(l[ok]+l[m[ok]])/2/l[ok];T[BARRA:BARRA+176,:,:3]=np.clip(T[BARRA:BARRA+176,:,:3]*np.clip(g,.88,1.12)[None,:,None],0,255)
def trilho(o,seed):
    """dormentes meio enterrados e dois trilhos de ferro gasto, entre 76 e 92 px do horizonte, de x 400 a 1648"""
    r=random.Random(seed);w=o.shape[1];on=(linha(w,120,seed,2)-.5)*3.0;x=0;d=0
    while x<w:l=r.randrange(8,18);d=r.choice([q for q in (-.9,0,.9) if q!=d]);on[x:x+l]+=d;x+=l
    x=400
    while x<1649:
        x+=r.randrange(12,20);X=x+0+MARGEM;y0=BARRA+73+r.randrange(-1,2)+int(round(on[X]));L=r.randrange(5,7);h=r.randrange(20,23)
        if r.random()<.12 or x>1645:continue
        t=.55+(fbm(L,h,3,8,seed+x,2)-.5)*.6-.10*np.arange(L)[None]/L;d=cheia(L,h,MAD,t);d[ruido(L,h,3,4,seed+x+1)>.80,3]=0;m=d[...,3]>0;s=o[y0:y0+h,X:X+L];s[m]=d[m];o[y0+h:y0+h+2,X:X+L,:3]=(o[y0+h:y0+h+2,X:X+L,:3]*.72).astype(np.uint8)
    for yb in (76,89):
        for X in range(398+MARGEM,1651+MARGEM):
            y=BARRA+yb+int(round(on[X]));g=ruido(w,2,30,2,seed+yb)[0][X] if X%1==0 and X==398+MARGEM else None;o[y,X,:3]=FER[4];o[y+1,X,:3]=FER[3];o[y+2,X,:3]=FER[1];o[y+3,X,:3]=(o[y+3,X,:3]*.62).astype(np.uint8)
    f=fbm(w,CHAO+BARRA,20,7,seed+9,3)>.62;return f
def portao_do_time(p,seed,W=132,H=104,reta=0):
    """o portão da guilda: arco com grade descida entre duas torres baixas, com o brasão em cima"""
    m=np.zeros((H,W),bool);yy,xx=grade(W,H);c=W/2.-.5;X=np.abs(xx-c);l=(linha(W,9,seed,2)-.5)*3;tor=(X>34)&(X<62)&(yy>14+l);m|=tor|((X<=34)&(yy>24+l));v=(X<24)&((yy>54)|(np.hypot(X,yy-54)<24));o=alvenaria(m&~v,seed+1,TRV,(9,13),(16,32),.12,1.6,0,.01);k=np.where(tor,1.06-.30*((X-48)/14.)*np.sign(xx-c)*.6-.20*np.abs((X-48)/14.)**2,1.);k=k*(1-.18*np.clip((yy-60)/44.,0,1));o[...,:3]=np.clip(o[...,:3]*k[...,None],0,255)
    d=nd.distance_transform_edt(~v);z=m&(d>0)&(d<9)&(yy<H);an=np.floor(np.arctan2(np.maximum(0,54-yy),xx-c)/math.pi*11).astype(int);t=.72+(np.random.RandomState(seed).rand(24)[an%24]-.5)*.3-.03*d+(fbm(W,H,6,5,seed+2,2)-.5)*.3;o[z]=cheia(W,H,TRV,t)[z];z=m&(d>=9)&(d<10.4);o[z,:3]=TRV[1]
    o[v]=[*pal('17141c')[0],255];u=np.clip((yy-40)/64.,0,1);q=cheia(W,H,pal('100e14 1c1920 2c2830 443c40'),.1+.7*u+(fbm(W,H,8,8,seed+3,2)-.5)*.3);o[v]=q[v]
    for x in range(int(c-22),int(c+24),8):z=v&(np.abs(xx-x)<1.5);o[z,:3]=FER[2];z=v&(np.abs(xx-x+1)<.6);o[z,:3]=FER[4]
    for y in (48,66,84):z=v&(np.abs(yy-y)<1.5);o[z,:3]=FER[2];z=v&(np.abs(yy-y+1)<.6);o[z,:3]=FER[3]
    for x0,x1,y0,e in ((c-64,c-32,12,5),(c+32,c+64,12,5),(c-34,c+34,21,4)):z=(xx>=x0)&(xx<x1)&(yy>=y0+l)&(yy<y0+e+l);t=.86-.10*(yy-y0-l)+(fbm(W,H,14,4,seed+5,2)-.5)*.3;o[z]=cheia(W,H,TRV,t)[z];z=(xx>=x0)&(xx<x1)&(yy>=y0+e+l)&(yy<y0+e+2+l)&m&~v;o[z,:3]=(o[z,:3]*.6).astype(np.uint8)
    for x in (c-61,c-51,c-41,c+37,c+47,c+57):z=(np.abs(xx-x)<3)&(yy>4+l)&(yy<=12+l);o[z]=cheia(W,H,TRV,.74-.05*(xx-x))[z]
    s=((X/12.)**2+((yy-30)/13.)**2<1)|((X<11)&(yy>18)&(yy<30));s2=(X<11.4)&(yy>16)&(yy<42-(X/11.4)**2*9);o[s2]=cheia(W,H,OUR,.60-.02*(xx-c)-.012*(yy-28))[s2];s3=(X<8.8)&(yy>18.6)&(yy<38-(X/8.8)**2*7);o[s3]=cheia(W,H,p,.62-.03*(xx-c)-.015*(yy-28))[s3];z=s3&((X<1.2)&(yy<34)|(np.abs(yy-24)<1.2)&(X<5));o[z,:3]=OUR[5];q=o.copy()
    if reta:o[v&~s2,:3]=TRV[1]                                                                        # a grade e o brasão ficam fora do corte da pedra
    o=PC.gasta(PC.tambores(o,seed+9,30,H-4,[(0,int(c-34)),(int(c-34),int(c+35)),(int(c+35),W)],(8,17)),seed+8,(7,16))
    if reta:z=v|s2;o[z]=q[z]
    o=contorna(o,'2a2228');trinca(o,seed+7,TRV,5,comp=(8,22));return o
def tribuna(seed=3,W=184,H=112):
    """a tribuna de honra, neutra: plataforma, quatro colunas, cobertura de pano branco e ouro e o trono vazio do campeão"""
    o=vazio(W,H);yy,xx=grade(W,H);c=W/2.-.5;X=np.abs(xx-c);m=(X<86)&(yy>66);a=alvenaria(m,seed,TRV,(13,18),(26,50),.10,2.0,0,.0);o[m]=a[m];q=(X>20)&(X<80)&(yy>74)&(yy<104);o[q]=cheia(W,H,OCR,.52+(fbm(W,H,18,9,seed+4,3)-.5)*.9)[q];d=nd.binary_dilation(q,iterations=2)&~q;o[d]=cheia(W,H,TRV,.74-.05*(yy-74)/6.)[d];q2=q&(np.abs(np.abs(X-50)/16.+np.abs(yy-89)/9.-1)<.16);o[q2]=cheia(W,H,OUR,.7)[q2];z=(X<88)&(yy>=62)&(yy<68);o[z]=cheia(W,H,TRV,.88-.09*(yy-62)+(fbm(W,H,14,4,seed+1,2)-.5)*.3)[z];fu=(X<70)&(yy>=20)&(yy<62);o[fu]=cheia(W,H,pal('2c1a24 4a2634 6e3444 8a4a52'),.30+.30*np.sin(xx*.5+np.sin(yy*.08))*.6+.20*(1-X/70.)+(fbm(W,H,8,14,seed+2,2)-.5)*.3)[fu]
    for q in range(3):z=(X<26-q*5)&(yy>=57-q*4)&(yy<62-q*4);o[z]=cheia(W,H,MAR,.80-.16*(yy-57+q*4)/4.-.004*(xx-c))[z]
    th=(X<9)&(yy>26)&(yy<54);o[th]=cheia(W,H,OUR,.66-.04*(xx-c)-.012*(yy-30)+(ruido(W,H,4,4,seed)-.5)*.2)[th];z=(X<6)&(yy>31)&(yy<46);o[z]=cheia(W,H,VER[:4]*0+pal('2a1420 4a2234 6e3448 8e5060'),.6)[z];z=(X<12)&(yy>43)&(yy<47);o[z]=cheia(W,H,OUR,.8-.03*(xx-c))[z];z=(np.hypot(X,yy-25)<5);o[z]=cheia(W,H,OUR,.9-.06*(xx-c)-.05*(yy-22))[z]
    for x in (-74,-38,38,74):base(o,contorna(coluna_de_ouro(50,4,seed+x,MAR,OUR),'3a3038'),c+x+1,64)
    te=(X<84)&(yy>8+X*.05)&(yy<20);o[te]=cheia(W,H,MAR,.80-.03*(yy-8)+(np.abs(((xx-c)/12.)%2-1)<.5)*-.0-.002*(xx-c))[te];li=te&(((xx-c)//14).astype(int)%2==0);o[li]=cheia(W,H,OUR,.72-.03*(yy-8))[li];ba=(yy>=20)&(yy<25+3.4*np.abs(np.sin((xx-c)*math.pi/14.)))&(X<84);o[ba]=cheia(W,H,MAR,.62+.10*np.sin((xx-c)*.45))[ba];z=ba&(((xx-c)//14).astype(int)%2==0);o[z]=cheia(W,H,OUR,.55+.10*np.sin((xx-c)*.45))[z];z=(np.hypot(X,yy-6)<4.6);o[z]=cheia(W,H,OUR,.85-.06*(xx-c)-.06*(yy-4))[z]
    e=(np.hypot((xx-c),(yy-86)*1.0)<13);o[e]=cheia(W,H,OUR,.58-.02*(xx-c)-.02*(yy-86))[e];e2=np.hypot(xx-c,yy-86)<10.4;o[e2]=cheia(W,H,TRV,.66)[e2];k=coroa_de_louro((xx-c)/11.,(yy-86)/11.)&e2;o[k]=cheia(W,H,OUR,.8-.02*(xx-c))[k];return contorna(PC.gasta(o,seed+9,(6,15)),'2a2228')
def gvg1():
    c=Palco('gvg1','8cc0e0','2a2018');c.LZ=[];c.camada('ceu',firmamento('1f58a4 2f70bc 4a8cd0 70acde 98c8e8 bcdff0 dceff4',1211,1.3,.04),.02,-292);so=sol_nascente(17,pal('fff2b0 fffad8 ffffff'));s=vazio(1024,80);cola(s,so,270,10);c.camada('sol',s,.02,-252);NU=pal('86a8c8 a8c6dc cce0ec eaf4f8 ffffff');c.camada('altas',listras(1024,130,1213,pal('8cbade b4d6ea dceef4'),11,(120,320),(3,8)),.04,-262,3.4);c.camada('nuvens',corre_nuvem(1024,100,1215,NU,5,(170,330),(44,84),luz=(-.1,-.95)),.06,-196,3.2)
    arc=lambda A,uc,per:(lambda x:A*np.cos((x-uc)/per*2*math.pi)-A)
    c.camada('anel',indexa(anel_de_arcos(1024,110,1221,AR,.42),40),.12,-128)
    P3,V3=plateia(1024,62,[5+j*7.2 for j in range(6)],6,1223,367,arc(3.,367,1024),AR,.36,120,.08,.10,False);c.camada('longe',indexa(P3,48),.12,-86);c.nevoa(.13,-90,50,'e8f4fa',.20,3,1225)
    P2,V2=plateia(1280,66,[8+j*9.6 for j in range(5)],9,1231,568,arc(4.,568,1280),AR,.20,150,.08,.34);c.camada('meio',indexa(P2,72),.34,-74);torcida_viva(c,V2,9,.34,1280,-74,1233,AR,.20,130)
    P1,V1=plateia(1536,64,[12+j*13.5 for j in range(4)],13,1241,823,arc(5.,823,1536),AR,.06,196,.07,.46);BQ=[]
    r=random.Random(1235)
    for i in range(12): # bandeiras entre a torcida do meio
        u=110+i*88+r.randrange(-20,20);p_=AZU if u<568 else VER;b=bandeirao(26,16,40,1251+i%4,p_,8,AR,.18);BQ.append((b,8,u,-26-r.randrange(0,18),8,r.randrange(8)))
    c.quadros(BQ,.34,1280);c.camada('perto',indexa(P1,90),.62,-56);torcida_viva(c,V1,13,.62,1536,-56,1243,AR,.06,170);BQ=[]
    for i in range(12):
        u=150+i*118+r.randrange(-26,26);p_=AZU if u<823 else VER;b=bandeirao(36,22,56,1261+i%4,p_,8,AR,.05);BQ.append((b,8,u,-12-r.randrange(0,14),8,r.randrange(8)))
    c.quadros(BQ,.62,1536)
    # areia, bases, centro e trilho
    c.terra=areia_da_arena(1271);T=c.terra
    def assenta(a,x,y):
        h,w=a.shape[:2];X=x-w//2+MARGEM;Y=y-h//2+BARRA;s=T[Y:Y+h,X:X+w];m=a[...,3]>0;d=nd.binary_dilation(m)&~m;s[d,:3]=(s[d,:3]*.80).astype(np.uint8);s[m]=a[m]
    assenta(disco(82,61,1273,AZU,espadas),XA,80);assenta(disco(82,61,1275,VER,espadas),XB,80);assenta(disco(100,60,1277,OUR,coroa_de_louro),XC,80);cob=trilho(T,1279);q=areia_da_arena(1281);z=cob&(np.abs(np.arange(LARG)[None]-MARGEM-1024)<640)&(np.arange(CHAO+BARRA)[:,None]>BARRA+70)&(np.arange(CHAO+BARRA)[:,None]<BARRA+98);T[z]=q[z]
    nivela(T);corte(c.terra,172+BARRA,pal('3a2a20 5a4230 7c5c40 9c7852 b89468 ccac80'),'2a2018',1283);yb,cr=nossa_margem(c,[],2241,None,elevacoes=(),limiar=-9);y_=BARRA+176;c.terra[y_:]=indexa(c.terra[y_:],14)
    # o muro do pódio: painéis de mármore de cor entre pilastras, com a grade baixa em cima
    Yp,Xp=np.mgrid[0:ALT,0:LARG].astype(float);Yp-=HOR;Xp-=MARGEM;ln=(linha(LARG,60,1285,3)-.5)*8+(linha(LARG,8,1287,2)-.5)*3+(np.repeat(np.random.RandomState(1288).randint(-1,2,LARG//13+2),13)[:LARG]);al=-38+ln;m=(Yp>=al[None])&(Yp<6);a=alvenaria(m,1289,TRV,(9,12),(18,38),.12,1.6,0,.0);x=126-10;r=random.Random(1291);j=0
    while x<1930:
        L=r.randrange(46,74);p_=(OCR,MAR,OCR,TRV)[r.randrange(4)];z=m&(Xp>x+8)&(Xp<x+L-3)&(Yp>al[None]+11)&(Yp<-3);t=.56+(fbm(LARG,ALT,16,8,1293+j,3)-.5)*.9+.16*(np.abs(ruido(LARG,ALT,30,9,1295+j)-.5)<.03);a[z]=cheia(LARG,ALT,p_,t)[z];d=nd.binary_dilation(z)&~z;a[d&(Yp<al[None]+12),:3]=TRV[0];a[d&(Yp>=-3),:3]=TRV[6];z=m&(Xp>x-1)&(Xp<x+7)&(Yp>al[None]+6);t=.72-.07*(Xp-x-3)+(fbm(LARG,ALT,6,9,1297,2)-.5)*.3;a[z]=cheia(LARG,ALT,TRV,t)[z];x+=L;j+=1
    z=m&(Yp<al[None]+6);a[z]=cheia(LARG,ALT,TRV,.90-.09*(Yp-al[None])+(fbm(LARG,ALT,20,4,1299,2)-.5)*.34)[z];z=m&(Yp>=al[None]+6)&(Yp<al[None]+9);a[z,:3]=(a[z,:3]*.56).astype(np.uint8);z=(Yp>=al[None]-9)&(Yp<al[None])&((np.abs((Xp%9)-4)<.8)|(np.abs(Yp-al[None]+8)<.8));tem=(np.repeat(np.random.RandomState(1300).rand(LARG//23+2),23)[:LARG]>.34)[None];a[z&tem&(np.abs(Xp-XC)>84)]=[*OUR[2],255];y0=HOR-60;a[y0:HOR+2]=PC.gasta(a[y0:HOR+2],1298,(5,15));c.plano=a
    p=c.poe;p(portao_do_time(AZU,1301),XA,8);p(portao_do_time(VER,1303),XB,8);p(tribuna(),XC,8);lu=lambda a_:PC.luz_(a_,(1.02,.98,.92),(4,4,6),.8)
    for x_,v in ((XC-122,0),(XC+122,1)):q=lu(PC.R('leao'));p(PC.gasta(vira(q) if v else q,x_,(6,14)),x_,12)
    for x_,k_,sd in ((640,('huge',PAC,'idle',1),3),(1440,('huge',PAC,'walk',4,1),5)):q=petrifica(pose(*k_),TRV,sd,6,None,0,.12);p(crava(q,pedestal(64,16,sd,TRV,OUR),3),x_,11)
    c.fecha();po_no_pe(c,ARE,1961,(1,9),34,.60);lados(c);c.fixo('chao',c.terra,-MARGEM,-BARRA);c.im['plano']=c.plano;ga=c.grupo();gb=c.grupo()
    for i,x_ in enumerate((XC-196,XC-262,XC-470,XC-560,XA+92,XA-92,XC+196,XC+262,XC+470,XC+560,XB-92,XB+92)):p_=AZU if x_<XC else VER;e=pano(estandarte(24,(40,46,42,50,44,48)[i%6],p_,1311+i,OUR,1+(i%6)%3,OUR),i);gb.pendura(e,x_,-46,[4,e.shape[0],3.0,4,5])
    for x_,k_ in ((XA-44,'a'),(XA+44,'a'),(XB-44,'v'),(XB+44,'v')):c.FG.append([x_,-84,.9,k_,34])
    ordena(c,ga,gb);c.quadros([(bandeirao(38,24,60,1371+i,AZU if x_<XC else VER,8),8,x_,y_,8,i*3) for i,(x_,y_) in enumerate(((250,-104),(206,-148),(160,-196),(1800,-106),(1842,-150),(1890,-198)))]);c.op('h',c.FG);c.op('l',[[XA,80,86,'#4fa3ff',.62],[XB,80,86,'#ff6a55',.62]]);c.manchas(0,168,'6a4c40',.34,30,1321,64,.48,0);c.manchas(0,168,'fff4c8',.18,-16,1323,40,.51,1);c.nevoa(1.0,30,130,'f4e4c0',.18,22,1325)
    frente(c);c.sons=[['vento',1024,1400,.25]];enxuga(c,190);recorte_da_sala(c,112,1936);return c
def lados(c):
    """nas duas pontas o muro do pódio dobra e vem até a frente, com a arquibancada por cima: a arena é fechada"""
    for lado,x,cor_,sd in ((-1,268,AZU,1331),(1,1780,VER,1341)):
        r=random.Random(sd);W=300;H=HOR+CHAO;X0=(x-W if lado<0 else x)+MARGEM;u=vazio(W,H);yy,xx=grade(W,H);e=(W-1-xx) if lado<0 else xx;y=yy-HOR;pe=np.interp(e,[0,14,34,54,74,92,110],[6,36,78,120,166,226,300]);to=np.interp(e,[0,14,34,54,74,92,130,W],[-40,-18,14,48,84,128,226,400]);cume=-88-e*1.02+(linha(W,30,sd+5,3)-.5)[None]*16+(linha(W,7,sd+6,2)-.5)[None]*6;fora=(y<to)&(y>cume);wall=(y>=to)&(y<pe)&(e>0);st=fora&(e>2)
        a=alvenaria(wall,sd,TRV,(11,15),(20,40),.14,2.4,0,.01);k=np.clip(.98-e/210.-.20*np.clip((y-to)/60.,0,1),.3,1.1);a[...,:3]=(a[...,:3]*k[...,None]).astype(np.uint8);z=wall&(y<to+8);a[z]=cheia(W,H,TRV,.86-.06*(y-to)-e*.002+(fbm(W,H,16,8,sd+1,2)-.5)*.3)[z];z=wall&(y>=to+8)&(y<to+12);a[z,:3]=(a[z,:3]*.55).astype(np.uint8);deg=((y-to)/-15.);t=.42+.26*(np.abs(deg-np.floor(deg))<.16)-e*.0012+(fbm(W,H,20,9,sd+2,2)-.5)*.3;q=cheia(W,H,TRV,t);q[...,:3]=(q[...,:3]*.86).astype(np.uint8);u[st]=q[st];z=st&(y<cume+5);u[z]=cheia(W,H,TRV,.84-.07*(y-cume)-e*.002+(fbm(W,H,14,5,sd+7,2)-.5)*.3)[z];z=st&(y>=cume+5)&(y<cume+8);u[z,:3]=(u[z,:3]*.6).astype(np.uint8);u[wall]=a[wall]
        L=[]
        for j in range(17): # fileiras paralelas ao muro, mais altas para fora
            for i in range(27):
                E=6+i*11+r.uniform(-2,2);yb_=float(np.interp(E,[0,14,34,54,74,92,130,W],[-40,-18,14,48,84,128,226,400]))-4-j*17-r.uniform(0,2)
                if E<W-4 and max(-250,-88-E*1.02+15)<yb_<215 and r.random()>.10:L.append((yb_,E))
        for yb_,E in sorted(L):
            co='%02x%02x%02x'%tuple(cor_[r.choice((2,3,3,4))]) if r.random()<.72 else r.choice(NEU);g=pessoa(16,co,r.choice(PELE),r.choice(CAB),r.choice((0,0,1,2,3)),r.randrange(9),0,1);g[...,:3]=np.clip(g[...,:3]*np.clip(1.04-E/300.,.5,1.04),0,255);base(u,g,(W-1-E) if lado<0 else E,int(yb_)+HOR+8)
        u[wall]=np.where(a[wall][:,3:]>0,a[wall],u[wall]);full=vazio(LARG,H);cola(full,u,X0,0);mm=full[...,3]>0;T=c.terra[BARRA:];projeta(T,mm[HOR:],8*-lado,4,.66,11);z=mm[HOR:];T[z]=full[HOR:][z];z=mm[:HOR];c.plano[:HOR][z]=full[:HOR][z];c.plano[HOR:][mm[HOR:HOR+28]]=0
def frente(c):
    """a primeira fila, de costas para a tela: cabeças, braços e bandeiras escuros que pulam na beira de baixo"""
    r=random.Random(1351);n=6;Q=[];B=[]
    for i in range(9):hh=r.choice((25,28,30));B.append(np.concatenate([troca(pessoa(hh,'8a8a9a','c0b0a8','3a3a44',(1,2,3,0,2)[i%5],i,q,n),NEG,0,.86) for q in range(n)],1))
    x=0
    while x<1690:
        if r.random()<.80:a=B[r.randrange(9)];Q.append((a,n,x,190+r.randrange(0,7),r.choice((4,5,6)),r.randrange(n)))
        x+=r.randrange(19,30)
    c.quadros(Q,1.2,1700,True);FB=[troca(bandeirao(44,26,64,1361+i,NEG,8),NEG,.1,.95) for i in range(3)];c.quadros([(FB[i%3],8,x_,198,7,i*3) for i,x_ in enumerate((120,470,830,1190,1520))],1.2,1700,True)
    c.solta('poeira',46,['fff2cc','f0d8a0'],-60,150);c.solta('folha',14,[('4080d8','bcdcff'),('dc5444','ffc8b4'),('e0b04c','fff6cc')],-100,152);c.op('e','bando',14,-104,'#3a4a60',7,'a')
if __name__=='__main__':roda_vivo('gvg',[gvg1],NOTA)
