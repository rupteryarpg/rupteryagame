# Teatro sem Céu (quest do nível 25, 24/12/2026): um palco sem fim boiando no escuro. Quem entra vira elenco, e a música não para.
# 1: a coxia, com o que os espetáculos deixaram. 2: a plateia, com os camarotes cheios de máscaras. 3: o palco grande, com o órgão do Maestro.
from mundos import *
VEL=pal('14040c 300a18 541224 7c1c30 a42e3c cc4c4c ec8068 fcc0a0')      # veludo vermelho
OUR=pal('24100a 542a10 8a5018 c08428 e8b84c fce08c fffcd8')             # ouro velho
MAD=pal('140a0c 2a1614 44241c 603628 7e4c36 9c684a bc8c66 dcb890')      # tábua do palco
MF=pal('0a0610 160e1c 241829 36263a 4c364c 684c60 8a6a78')              # madeira no escuro
AZ=pal('0a0818 161030 281c50 443078 6c50a4 9c80cc d0b8ec f8f0ff')       # a luz fria do fundo
MAR_=pal('3a2c34 6c5850 a08c78 ccbc9c ecdfc0 fffbec')                    # marfim: máscara, tecla e papel
CEU=firmamento('04030a 080614 100a22 1c1034 2c184a 40225c 542c68',5,.9,.05,1024,292)
def cortina(w,h,seed,p=VEL,passo=15,barra=1,abre=0,fr=1):
    """pano de boca: dobras fundas que não repetem, barra de ouro com franja. abre: quanto a beira recolhe para o lado (1 ou -1), presa por um cordão"""
    o=vazio(w,h);yy,xx=grade(w,h);v=yy/h;r=np.random.RandomState(seed);j=(fbm(w,h,60,120,seed,2)-.5)*9
    if abre:k=np.where(v<.62,.42+.58*np.clip(1-v/.62,0,1)**1.3,.42+.20*np.clip((v-.62)/.38,0,1)**.7);X=(xx if abre>0 else w-1-xx)/np.maximum(.05,k);m=X<w-1
    else:X=xx+0.;m=np.ones((h,w),bool)
    n=int(w/passo)+4;L=np.cumsum(r.uniform(.6,1.45,n)*passo);i=np.searchsorted(L,X+j);i=np.clip(i,0,n-1);a=np.where(i>0,L[np.maximum(0,i-1)],0);u=np.clip((X+j-a)/(L[i]-a),0,1);f=(r.rand(n)[i]-.5)*.12
    t=.20+.50*np.sin(np.pi*np.clip(u*1.12,0,1))**1.2+f-.16*v+.10*(fbm(w,h,9,30,seed+3,2)-.5)-.18*np.exp(-yy/16)
    if abre:t=t-.30*np.exp(-((v-.62)/.045)**2)
    o[m]=tinta(np.clip(t,.03,.97),p,.12)[m]
    if barra:
        b=m&(yy>h-15-2*np.sin(u*3.14))&(yy<=h-6);o[b]=tinta(np.clip(t*1.1+.18,.1,.98),OUR,.1)[b];z=m&(yy>h-7);o[z]=tinta(np.clip(.34+.5*((X.astype(int)%3)==0)+.1*np.sin(u*3.14),.1,.9),OUR,.0)[z];o[z&((X.astype(int)%6)==5)&(yy>h-3)]=0
    if abre:z=m&(np.abs(v-.62)<.018);o[z]=tinta(np.clip(.5+.4*np.sin(X*.9),.1,.95),OUR,.0)[z]
    return contorna(o,'0a0208') if fr else o
def no_varao(a,cabo=150):
    """a cortina presa em argolas num varão de ouro, com os cabos que sobem para o escuro: em tela alta ela não acaba no ar"""
    h,w=a.shape[:2];o=vazio(w+22,h+cabo);yy,xx=grade(w+22,h+cabo);cola(o,a,11,cabo);Y=cabo+1
    for x in (w*.18+11,w*.82+11):
        for i in range(cabo):X=int(x);o[i,X]=[*OUR[2 if (i//3)%2 else 1],255];o[i,X+1]=[*pal('0a0208')[0],255]
    z=(np.abs(yy-Y)<3.4)&(xx>4)&(xx<w+18);o[z]=tinta(np.clip(.62-.16*(yy-Y)+.05*np.sin(xx*.4),.05,.97),OUR,.0)[z]
    for x in (5,w+16):z=np.hypot(xx-x,yy-Y)<5.4;o[z]=tinta(np.clip(.70-.09*(xx-x+yy-Y),.05,.98),OUR,.0)[z]
    for x in range(18,w+8,16):z=(np.abs(np.hypot(xx-x,(yy-Y-2)*.8)-5)<1.2);o[z]=tinta(np.clip(.6-.10*(yy-Y),.1,.95),OUR,.0)[z]
    return contorna(o,'0a0208')
def bambolina(w,h,seed,p=VEL,n=5):
    """a sanefa do alto: gomos de veludo que caem em curva, com franja de ouro"""
    o=vazio(w,h);yy,xx=grade(w,h);l=w/n
    for k in range(n):
        x0=k*l;u=np.clip((xx-x0)/l,0,1);y1=h*.42+(h*.52)*np.sin(np.pi*u)**.8;m=(xx>=x0)&(xx<x0+l)&(yy<y1);d=np.abs(((yy-(h*.52)*np.sin(np.pi*u)**.8*.7)/6.5)%2-1);t=.24+.40*d+.14*np.sin(np.pi*u)-.2*np.exp(-yy/10)+(ruido(w,h,8,8,seed+k)-.5)*.1;o[m]=tinta(np.clip(t,.03,.96),p,.12)[m];z=m&(yy>y1-7);o[z]=tinta(np.clip(.4+.4*((xx.astype(int)%3)==0),.1,.95),OUR,.0)[z]
    for k in range(n+1):x=min(w-7,max(6,k*l));z=(np.hypot(xx-x,(yy-6)*.8)<5);o[z]=tinta(np.clip(.8-.08*(xx-x+yy-6),.1,.98),OUR,.1)[z]
    return contorna(o,'0a0208')
def mascara(s,seed,ri=1,p=MAR_,partida=0):
    """máscara de teatro: a que ri ou a que chora, com os olhos vazios"""
    W,H=int(46*s),int(56*s);b=Barro(W,H);c=W/2;b.bola(c,H*.42,W*.44,H*.38,rz=15*s);b.bola(c,H*.66,W*.30,H*.28,rz=14*s,k=8);b.tubo([(c,H*.32,3*s),(c,H*.50,4.4*s)],z=12*s,k=4);g=-1 if ri else 1
    for q in (-1,1):b.tubo([(c+q*W*.10,H*(.25+.02*g),2.*s),(c+q*W*.25,H*(.22-.03*g),2.4*s),(c+q*W*.36,H*(.30+.03*g),1.6*s)],z=9*s,k=3);b.fura(c+q*W*.21,H*.38,W*.12,H*.055,ang=q*.22*g,seed=seed,fundo=4*s)
    X=(b.xx-c)/(W*.27);y=H*(.68 if ri else .78)+g*H*.10*(1-X*X)*-1*(1 if ri else 1);m=(np.abs(X)<1)&(np.abs(b.yy-y)<H*.055*np.sqrt(np.clip(1-X*X,0,1))+.6);b.fura(0,0,1,1,m=m,fundo=4*s)
    a=b.pinta([p],seed,amb=.26,dif=.66,mancha=.06,limpo=5,pont=0,contorno=True,parede=2);z=(a[...,3]==0)&(b.Z>-50);a[z]=[8,5,14,255]
    if partida:yy,xx=grade(W,H);a[(xx-c)*partida>2+3*np.sin(yy*.5)+(yy-H*.5)*.2]=0;a=contorna(a,'0a0610')
    return recorta(a)
def _r(o,x0,y0,x1,y1,t,p):x0,y0,x1,y1=[int(round(q)) for q in (x0,y0,x1,y1)];s=o[max(0,y0):y1,max(0,x0):x1];s[:]=tinta(np.clip(t[max(0,y0):y1,max(0,x0):x1],.03,.97),p,.1)
def camarotes(seed,n=3,W0=92,cheio=1):
    """dois andares de camarote: arco de ouro, parapeito gordo com moldura, cortina recolhida e, no escuro, máscaras que assistem"""
    W,H=n*W0+36,236;o=vazio(W,H);yy,xx=grade(W,H);r=random.Random(seed);g=(fbm(W,H,30,60,seed,3)-.5)*.3;_r(o,8,6,W-8,H,.30+g-.10*(((xx-18)%W0)<3),MF);LZ=[]
    for j,y0 in enumerate((14,122)):
        for i in range(n):
            x=18+W0*i+W0/2;a=W0*.38;X=(xx-x)/a;topo=y0+26-22*np.sqrt(np.clip(1-X*X,0,1));m=(np.abs(X)<1)&(yy>topo)&(yy<y0+66);o[m]=tinta(np.clip(.10+.30*np.exp(-((yy-y0-60)/26)**2),.03,.6),VEL[:5],.2)[m]
            e=nd.binary_dilation(m,iterations=4)&~m&(yy<y0+66);o[e]=tinta(np.clip(.62-.02*(xx-x)*.4-.01*(yy-y0-20)+(ruido(W,H,5,5,seed)-.5)*.2,.1,.95),OUR,.1)[e]
            for q in (-1,1):k=recorta(cortina(int(a*.62),58,seed+i*3+j+(q>0),abre=1 if q<0 else -1,barra=0,fr=0,passo=8));z=vazio(W,H);cola(z,k,int(x-a) if q<0 else int(x+a-k.shape[1]),y0+7);w_=(z[...,3]>0)&m;o[w_]=z[w_]
            for t_ in range(r.choice((1,2,2)) if cheio else 0):u=mascara(r.uniform(.42,.52),seed+i*7+t_,r.random()<.5,partida=0);u=u.copy();u[...,:3]=(u[...,:3]*.74+np.array(VEL[1])*.26).astype(np.uint8);cola(o,u,int(x-16+t_*20-u.shape[1]/2+r.randrange(-3,4)),y0+36+r.randrange(0,6))
            # parapeito barrigudo
            for q in range(-int(W0*.46),int(W0*.46)):
                b=4*math.sqrt(max(0,1-(q/(W0*.47))**2));Y=int(y0+58+b*.5);X_=int(x+q);h_=30
                for d in range(h_):
                    t_=.80 if d<3 else .52-.35*(d/h_)+.10*math.sin(d*.5)-.0032*q;P_=OUR if d<4 or d>h_-5 or abs(abs(q)-W0*.24)<1.2 or (abs(q)<W0*.24 and d in(8,22)) else VEL;t_+=.16*((int(X_*.5)+d)%5==0) if P_ is OUR else 0;o[Y+d,X_]=[*P_[int(min(.98,max(.03,t_))*len(P_))],255]
            LZ.append((x-W/2,y0+40-H,54,'#c86a3c'))
        for i in range(n+1):
            x=18+W0*i;z=(np.abs(xx-x)<5)&(yy>y0-8)&(yy<y0+100);o[z]=tinta(np.clip(.60-.09*(xx-x)+.12*(((yy-y0)%22)<2)-.12*(((yy-y0)%22)>19)+g,.05,.95),OUR,.1)[z]
    for y in (4,112,214):z=(yy>=y)&(yy<y+9)&(xx>4)&(xx<W-4);o[z]=tinta(np.clip(.78-.07*(yy-y)+.10*(((xx+y)%9)<2)+g,.05,.97),OUR,.1)[z]
    o=contorna(gasta(recorta(o),seed+5,(12,30)),'0a0610');return o,LZ
LAC=pal('06060c 11101c 1e1c32 302e50 525680 8c98c0 d4e0f4')               # laca preta
def piano_partido(seed=5):
    """piano de cauda tombado: tampa erguida, teclas de marfim, três cordas soltas"""
    W,H=150,104;b=Barro(W,H);m=forma(W,H,[(10,56),(96,50),(140,60),(142,74),(110,80),(12,78)],seed,1.4,9);b.chapa(m,z=0,esp=9,chanfro=5);t=forma(W,H,[(26,54),(60,8),(128,14),(140,40),(98,51)],seed+1,1.4,9);b.chapa(t,z=-9,esp=5,chanfro=3,incl=(.05,-.08))
    for P_ in ([(22,76,5),(20,98,3.6)],[(92,78,5),(96,98,3.6)],[(132,72,4.6),(136,96,3.4)]):b.tubo(P_,z=-4,k=2)
    a=b.pinta([LAC],seed,amb=.12,dif=.66,mancha=.06,limpo=5,pont=0);yy,xx=grade(W,H)
    z=(yy>=62)&(yy<72)&(xx>12)&(xx<94);a[z]=tinta(np.where((xx%5).astype(int)==0,.12,.84-.02*(yy-62)),MAR_,.0)[z];z&=(yy<67)&(((xx//5).astype(int)%7)!=2)&(((xx//5).astype(int)%7)!=6)&((xx%5)>2);a[z]=[*MF[0],255]
    for k in range(9):x=44+k*9;y0,y1=20+k,51;[a.__setitem__((slice(y,y+1),int(x+(y-y0)*.25)),[*OUR[4 if k%3 else 5],255]) for y in range(y0,y1) if 0<=int(x+(y-y0)*.25)<W]
    e=(yy>=72)&(yy<74)&(xx>12)&(xx<94);a[e]=[*OUR[3],255];return recorta(contorna(a,'06040a'))
def harpa(seed=3,h=132):
    """harpa de ouro mais alta que gente"""
    W=100;b=Barro(W,h+8);b.tubo([(18,h,7),(16,h*.5,5.4),(20,14,6.4)],k=3,anel=(9,1.2));b.tubo([(20,14,6),(36,6,5.6),(56,20,5),(74,14,5.4),(84,24,6)],k=4);b.tubo([(84,24,6),(74,h*.5,7),(48,h*.86,9),(24,h-4,10)],k=4);b.bola(28,h,22,7,rz=8,k=4);b.bola(20,10,9,9,rz=9,k=3);a=b.pinta([OUR],seed,amb=.2,dif=.74,mancha=.08,limpo=4,pont=.05)
    for k in range(11):
        x=24+k*4.6;y0=int(16+6*math.sin(k*.7)+k*.5);y1=int(h-8-(k*k)*.86)
        for y in range(max(0,y0),max(0,y1)):
            if a[y,int(x),3]==0:a[y,int(x)]=[*MAR_[4 if k%3 else 5],255]
    return recorta(contorna(a,'1a0c06'))
def tambor(seed=1,s=1.):
    W,H=int(64*s),int(58*s);o=vazio(W,H);yy,xx=grade(W,H);c=W/2;ry=9*s;l=c-3;m=(np.abs(xx-c)<l)&(yy>ry)&(yy<H-2-ry+ry*np.sqrt(np.clip(1-((xx-c)/l)**2,0,1)));o[m]=tinta(np.clip(.62-.55*(xx-c)/l*.6-.1*np.abs(((xx+yy*.9)%(18*s))-9*s)/9,.05,.95),VEL,.1)[m]
    for q in (0,1):Z=(np.abs((((xx+(yy if q else -yy)*.9)%(18*s))-9*s))<1.1)&m;o[Z]=[*OUR[4],255]
    z=((xx-c)/l)**2+((yy-ry)/ry)**2<1;o[z]=tinta(np.clip(.82-.12*(xx-c)/l+.05*(yy-ry)/ry,.1,.98),MAR_,.1)[z]
    for y in (ry,H-2-ry):e=(np.abs(yy-y-ry*np.sqrt(np.clip(1-((xx-c)/l)**2,0,1)))<2.2*s)&(np.abs(xx-c)<l);o[e]=tinta(np.clip(.8-.4*(xx-c)/l*.6,.1,.98),OUR,.1)[e]
    return recorta(contorna(o,'0a0610'))
def orgao(seed=9):
    """o órgão do Maestro: três torres de tubos de ouro, cada tubo com a boca escura, sobre um balcão entalhado com quatro teclados"""
    W,H=330,250;o=vazio(W,H);yy,xx=grade(W,H);c=W/2;g=(fbm(W,H,20,20,seed,3)-.5)*.2
    def tubo_(x,l,y0,y1):
        m=(np.abs(xx-x)<l)&(yy>=y0-l*.55)&(yy<y1);m&=((yy>=y0)|(((xx-x)/l)**2+((yy-y0)/(l*.55))**2<1));u=(xx-x)/l;t=.52+.40*np.exp(-((u+.35)/.30)**2)-.30*np.clip(u,0,1)-.12*(np.abs(u)>.82)-.10*(yy-y0)/max(1,y1-y0)+g;o[m]=tinta(np.clip(t,.04,.98),OUR,.06)[m];k=((xx-x)/l)**2+((yy-y0)/(l*.5))**2<.72;o[k]=[*OUR[0],255]
        yb=y1-l*3.;b=(np.abs(u)<.62)&(yy>yb-l*1.5*(1-u*u))&(yy<yb+1.4);o[b]=[*OUR[0],255];b=(np.abs(u)<.7)&(np.abs(yy-yb-2)<1);o[b]=[*OUR[5],255];e=(np.abs(np.abs(u)-1)<.14)&m;o[e,:3]=OUR[0]
    corpo=(yy>186)&(np.abs(xx-c)<128);o[corpo]=tinta(np.clip(.34-.12*((xx//22).astype(int)%2)+g-.12*(yy-186)/64,.05,.9),MAD[:6],.1)[corpo];L=[]
    for k in range(-13,14):
        a=abs(k);torre=a in(0,1,2,8,9,10,11);x=c+k*11.6;y0=(50+a*12) if a<3 else (74+abs(a-9.5)*10) if a in(8,9,10,11) else (150-abs(a-5)*7 if a<8 else 132+(a-12)*12);L.append((torre,x,5.8 if torre else 5.,y0,204 if torre else 198))
    for q in sorted(L,key=lambda q:q[0]):tubo_(*q[1:])
    for y,l,h_ in ((200,156,10),(240,142,10)):
        z=(np.abs(xx-c)<l)&(yy>=y)&(yy<y+h_);o[z]=tinta(np.clip(.80-.05*(yy-y)+.12*np.sin(xx*.42)*(yy>y+3)*(yy<y+h_-3)+g,.05,.97),OUR,.1)[z];e=z&((yy<y+1.5)|(yy>=y+h_-1.5));o[e,:3]=OUR[1]
    for q in (-1,1):m=forma(W,H,[(c+q*112,206),(c+q*152,206),(c+q*140,226),(c+q*152,250),(c+q*112,250)],seed+q,1.4,10);o[m]=tinta(np.clip(.50-.12*q*(xx-c-q*132)/18+.10*(((yy-206)%11)<2)+g,.05,.95),MAD,.1)[m]
    for k in range(4):y=212+k*7;l=64+k*5;z=(np.abs(xx-c)<l)&(yy>=y)&(yy<y+5);o[z]=tinta(np.where((xx.astype(int)%4)==0,.12,.86-.06*(yy-y)),MAR_,.0)[z];z&=(yy<y+3)&((xx.astype(int)//4%7)!=2)&((xx.astype(int)//4%7)!=6)&((xx.astype(int)%4)>1);o[z,:3]=MF[0]
    for q in (-1,1):z=recorta(mascara(.62,seed+2+q,int(q>0)));cola(o,z,int(c+q*132-z.shape[1]/2),196)
    M=mascara(.8,seed,1);cola(o,M,int(c-M.shape[1]/2),166);return recorta(contorna(o,'0a0610'))
def refletor(seed=1):
    """refletor de lata pendurado, virado para o palco"""
    W=44;b=Barro(W,46);b.tubo([(16,10,8),(26,30,13)],k=3);b.tubo([(16,0,1.6),(16,10,2.4)],k=2);a=b.pinta([MF],seed,amb=.24,dif=.70,limpo=4,pont=0);yy,xx=grade(W,46);z=(((xx-29)*math.cos(1.1)+(yy-34)*math.sin(1.1))/4.6)**2+((-(xx-29)*math.sin(1.1)+(yy-34)*math.cos(1.1))/12.6)**2<1;a[z]=tinta(np.clip(1-np.hypot(xx-29,yy-34)/18,.2,.99),pal('a8602c e8a848 fcdc88 fffbe0'),.1)[z];return recorta(contorna(a,'06040a'))
def facho(w0,w1,h,cor_,seed,incl=0,f=70):
    """facho do refletor em degraus de transparência"""
    W=int(w1+abs(incl)+8);yy,xx=grade(W,h);v=yy/h;c=(W/2-incl/2)+incl*v;l=(w0+(w1-w0)*v)/2;d=np.abs(xx-c)/np.maximum(1,l);i=np.clip(1-d,0,1)**.55*(1-.62*v);o=vazio(W,h);o[...,:3]=pal(cor_)[0];q=np.floor(i*5+(bay(h,W)-.5)*.5)/5;o[...,3]=(np.clip(q,0,1)*f).astype(np.uint8);return o
def tablado(seed,p=MAD):
    """chão de tábuas que correm para a frente, do ponto de fuga: tábua larga, prego, veio e marca de roda"""
    W,H=LARG,CHAO+BARRA;yy,xx=grade(W,H);v=(yy+46)/(H+46);cx=W/2;X=(xx-cx)/(.44+.72*v)+cx;r=np.random.RandomState(seed);L=np.cumsum(r.uniform(17,30,160))-600;i=np.clip(np.searchsorted(L,X),1,159);a=L[i-1];u=(X-a)/(L[i]-a);D=r.rand(160)[i]*140;Y=funduras(H,.34,.54)[:,None]+0*xx;s=((Y+D)/ (74+r.rand(160)[i]*60));q=np.floor(s).astype(int);fs=s-q;to=(np.random.RandomState(seed+1).rand(160,40)[i,np.clip(q,0,39)]-.5)*.17
    n=fbm(W,H,6,60,seed+2,3);veio=(nd.map_coordinates(ruido(700,H,3,60,seed+3),[yy,(X*1.0)%699],order=1)-.5)*.13;F=calmaria(seed=seed+6,fraco=.40);t=.47+to*F+veio*F+(fbm(W,H,170,60,seed+4,3)-.5)*.26-.05*(u>.86)+.06*(u<.10)
    j=(u<.055)|(u>.965);t=np.where(j,t-.30*(.55+.45*F),t);z=(fs<.022)&(q>0);t=np.where(z,t-.26*F,t);t=np.where((fs>.022)&(fs<.045)&(q>0),t+.07*F,t);o=vazio(W,H);k=np.clip((t*len(p)+(bay(H,W)-.5)*.35),0,len(p)-1).astype(int);o[...,:3]=p[limpa(k,3)];o[...,3]=255;o[-1]=o[-1]
    pr=(np.abs(fs-.06)*(74)<1.1)&((np.abs(u-.2)<.05)|(np.abs(u-.8)<.05))&(q>0)&(F>.45);o[pr,:3]=p[1];return o
def partitura(seed,n=4):
    """folha de música que voa, em n quadros de virada"""
    L=[]
    for k in range(n):
        o=vazio(20,18);yy,xx=grade(20,18);w=(8,5,2.4,5)[k%4];sk=(0,.25,.1,-.25)[k%4];m=(np.abs(xx-10-sk*(yy-9))<w)&(np.abs(yy-9)<7);o[m]=tinta(np.clip(.86-.03*(xx-8)-.2*(k%4==1),.1,.98),MAR_,.0)[m]
        if w>3:
            for y in (5,8,11):z=m&(yy==y)&(np.abs(xx-10-sk*(yy-9))<w-1.5);o[z,:3]=MAR_[2]
            for a,b in ((8,5),(11,8),(9,11)):
                if m[b,min(19,a)]:o[b:b+2,a:a+2,:3]=MF[1]
        L.append(contorna(o,'2a1c20')[1:-1,1:-1])
    return np.concatenate(L,1),n
def longe_(seed,cor_,f):
    """camarotes que sobem no escuro, andar sobre andar, e cortinas sem teto"""
    o=vazio(1024,250);a,_=camarotes(seed,3,cheio=0);b=recorta(cortina(120,256,seed+1));p=lambda q,x:base(o,q,x,252,True);p(a,190);p(b,400);p(vira(a),620);p(recorta(cortina(96,256,seed+2)),820);p(recorta(cortina(110,256,seed+3)),1000);return indexa(nevoa(o,cor_,f),16)
def arcos_longe(seed,cor_,f,w=1408):
    o=vazio(w,170);r=random.Random(seed)
    for k,x in enumerate(range(40,w,176)):base(o,(cadeiras(116,seed+k),tambor(k,1.),harpa(3+k,104),cadeiras(96,seed+k))[k%4],x+r.randrange(-20,20),172,True)
    return indexa(nevoa(o,cor_,f),14)
def cadeiras(w,seed):
    """três fileiras de cadeiras de veludo viradas para o palco, algumas ocupadas por máscaras"""
    H=74;o=vazio(w,H);r=random.Random(seed);yy,xx=grade(w,H)
    for j,(y,s) in enumerate(((24,.74),(40,.86),(58,1.))):
        l=17*s
        for i in range(int(w/(l+3))+1):
            x=(j%2)*l*.5+i*(l+3)+3;h_=19*s
            if x+l>w-2:continue
            if r.random()<.10:continue
            if r.random()<.22:u=mascara(.42*s,seed+i+j*9,r.random()<.5);cola(o,u,int(x+l/2-u.shape[1]/2),int(y-h_-11*s))
            m=(np.abs(xx-x-l/2)<l/2)&(yy>y-h_+3*((xx-x-l/2)/(l/2))**2*s)&(yy<y+10*s);o[m]=tinta(np.clip(.60-.018*(xx-x-l/2)-.022*(yy-y+h_)+(ruido(w,H,4,4,seed+i)-.5)*.1,.05,.95),VEL,.1)[m];e=m&~nd.binary_erosion(m);o[e,:3]=OUR[3 if j else 2];z=m&(yy>y-1)&(yy<y+1);o[z,:3]=VEL[1]
    return recorta(contorna(o,'0a0208'))
def cena(chave,seed,elev):
    return abre(chave,'04030a','08050c',CEU,[('*longe',longe_(3,'1c1034',.60),.16,-250),('n',.22,-60,60,'40225c',.40,-5,39),('*meio',arcos_longe(7,'281640',.46),.36,-172),('n',.44,-34,40,'542c68',.30,12,47)],tablado(seed+60),MAD,seed,elev,'e8b84c',MAD[2:6])
def folhas_(c,L):
    a,n=partitura(3);c.quadros([[a,n,x,y,3+(x%3),(x*.13)%4] for x,y in L])
def comum(c,seed):
    r=random.Random(seed)
    for k in range(30):
        x=-120+k*76+r.randrange(-14,14);q=k%5
        a=(recorta(C.caixote(seed+k,22,18)),tambor(k,.42),bloquinho(seed+k),bloquinho(seed+k+9),recorta(mascara(.40,seed+k,k%2)))[q];c.poe(a,x,r.randrange(3,8),False)
def bloquinho(seed):
    """pilha de tábuas e panos velhos"""
    r=random.Random(seed);w=r.randrange(30,58);o=vazio(w,16)
    for y in (12,8,4):C.viga(o,r.randrange(0,6),y,w-r.randrange(1,8),y+r.uniform(-1,1),2.2,seed+y,MAD)
    return recorta(contorna(o,'0a0610'))
def ribalta(c,xs):
    """as luzes da ribalta: conchas de lata com chama, na beira do fundo"""
    for x in xs:
        o=vazio(20,12);yy,xx=grade(20,12);m=((xx-10)/9.)**2+((yy-11)/9.)**2<1;o[m]=tinta(np.clip(.7-.05*(xx-10)-.05*(yy-4),.05,.97),OUR,.1)[m];z=((xx-10)/4.)**2+((yy-9)/5.)**2<1;o[z]=tinta(np.clip(1-np.hypot(xx-10,yy-8)/7,.2,.99),pal('c06a24 f4b048 fff0b0 ffffff'),.0)[z];c.poe(recorta(contorna(o,'1a0c06')),x,12);c.LZ+=[[x,2,40,'#e89a48'],[x,24,60,'#b86a34',.30]]
def ar_():return [('poeira',50,['fce08c','ecdfc0','ffffff'],-112,150),('brasa',12,['fce08c','e8b84c'],-112,150)]
PT=pal('060408 0e0912 1a101c 281a2c 3c2838 6c4840')
def encostos(n,seed):
    """uma fileira só da plateia, de costas para quem joga: encosto redondo com um fio de luz em cima e, aqui e ali, uma cabeça"""
    r=random.Random(seed);W=n*25+8;o=vazio(W,40);yy,xx=grade(W,40)
    for i in range(n):
        x=4+i*25+12;y=16+r.choice((0,0,1,2))
        if r.random()<.35:z=((xx-x)/6.5)**2+((yy-y+5)/8.)**2<1;o[z]=tinta(np.clip(.52-.05*(xx-x)-.05*(yy-y+5),.05,.95),PT,.1)[z]
        m=(np.abs(xx-x)<11.4)&(yy>y+5*(np.abs(xx-x)/11.4)**3);o[m]=tinta(np.clip(.36-.012*(xx-x)-.016*(yy-y),.03,.8),PT,.1)[m];e=m&~np.roll(m,2,0)&(np.abs(xx-x)<9);o[e,:3]=PT[5]
    return recorta(contorna(o,'060408'))
def rod(seed):return (PT,[(encostos(5+k%3,seed+k),x,14) for k,x in enumerate((130,560,930,1290,1580))])
def luz_de_palco(c,L):
    """L=[(x, y do refletor, x do chão, largura, cor)]: o refletor, o facho e a roda de luz no chão"""
    for i,(x,y,xc,w,cor_) in enumerate(L):
        a=refletor(i+1);c.poe(a if xc>=x else vira(a),x,y,False);F_=facho(14,w,168,cor_,i,(xc-x),62);c.im['facho%d'%i]=F_;c.op('i','facho%d'%i,int((x+xc)/2-F_.shape[1]/2),y-6);c.LZ+=[[xc,34,w*.62,'#'+cor_,.42]]
def teatro1():
    c=cena('teatro1',21,[(-80,90,-5),(700,140,-4),(1500,140,-4),(2090,80,-5)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,116)
    p(no_varao(cortina(150,176,31,abre=1)),176,9);p(harpa(3),330,12);p(piano_partido(),520,13);p(no_varao(cortina(190,184,33,passo=17)),800,8);p(tambor(3,1.1),706,15);p(tambor(5,.8),748,18)
    p(mascara(2.0,41,1),1010,12);p(mascara(1.5,43,0),1084,15);p(no_varao(cortina(130,180,35,abre=-1)),1250,9);p(vira(harpa(5,112)),1380,12);p(recorta(C.caixote(5,40,34)),1462,14);p(recorta(C.caixote(7,30,26)),1498,17);p(tambor(9,1.3),1600,14)
    p(no_varao(cortina(170,178,37,passo=16)),1790,8);p(mascara(1.2,45,1),1690,16);saidas(c,140);arruma(c);luz_de_palco(c,[(430,-112,520,150,'fcdc9c'),(1130,-114,1030,160,'d0b8ec'),(1660,-112,1600,130,'fcdc9c')]);folhas_(c,((250,-60),(640,-80),(930,-50),(1180,-84),(1440,-62),(1730,-88)))
    ribalta(c,(620,920,1320,1530));return fecha(c,[['vento',1024,1500,.3]],rod(7),'542c68','684c8c','8a6a78 684c60',ar_(),('04020a','fce0a0'))
def teatro2():
    c=cena('teatro2',47,[(-80,90,-5),(480,140,-4),(1040,160,-4),(1640,130,-4),(2090,80,-5)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,216)
    a,L=camarotes(51,3);p(a,520,8);c.LZ+=[[520+q,y,r,k] for q,y,r,k in L];b,L=camarotes(53,3);p(vira(b),1430,8);c.LZ+=[[1430-q,y,r,k] for q,y,r,k in L]
    p(no_varao(cortina(110,186,55,abre=1)),304,9);p(cadeiras(128,57),930,12);p(cadeiras(104,59),1090,14);p(no_varao(cortina(110,186,61,abre=-1)),1216,9);p(cadeiras(120,63),760,14);p(no_varao(cortina(130,186,65,passo=14)),1720,9);p(cadeiras(110,67),1852,13);p(tambor(11,.9),226,15);saidas(c,240);arruma(c)
    luz_de_palco(c,[(700,-114,820,150,'d0b8ec'),(1160,-112,1010,170,'fcdc9c'),(1800,-112,1860,130,'fcdc9c')]);folhas_(c,((240,-70),(880,-86),(1040,-56),(1300,-90),(1660,-60),(1950,-84)))
    for x,y,s,ri,am,per,f in ((960,-88,1.1,1,4.,7.2,0),(1080,-74,.9,0,3.4,6.4,1.4)):flutua(c,mascara(s,int(x),ri),x,y,am,per,f)
    return fecha(c,[['vento',1024,1500,.3]],rod(17),'542c68','684c8c','8a6a78 684c60',ar_(),('04020a','fce0a0'))
def teatro3():
    X=1250;c=cena('teatro3',73,[(-80,90,-5),(400,130,-4),(X,190,-3),(1760,110,-4),(2090,80,-5)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,316)
    p(orgao(),X,9);p(no_varao(cortina(160,200,71,abre=1)),X-250,8);p(no_varao(cortina(160,200,73,abre=-1)),X+250,8);p(tambor(13,1.2),X-206,16);p(vira(harpa(7,120)),X+206,15);p(mascara(1.7,75,0),X-330,14)
    p(no_varao(cortina(200,184,77,passo=18)),300,8);p(piano_partido(7),520,13);p(mascara(2.2,79,1),700,13);p(tambor(15,.9),764,16);p(no_varao(cortina(120,184,81,passo=13)),860,9);p(cadeiras(130,83),1690,13);p(no_varao(cortina(150,184,85,abre=1)),1850,8);p(harpa(9,110),1960,12);saidas(c,340,(-1,));p(no_varao(cortina(160,190,87)),2090,14);arruma(c)
    B_=no_varao(bambolina(520,52,91));c.im['sanefa']=B_;c.op('i','sanefa',X-271,-298);luz_de_palco(c,[(980,-110,1130,170,'fcdc9c'),(1500,-110,1370,170,'d0b8ec'),(620,-112,700,130,'fcdc9c')]);folhas_(c,((420,-80),(780,-60),(1060,-86),(1440,-80),(1620,-64),(1780,-88)));ribalta(c,(420,620,1600))
    for x,y,s,ri,am,per,f in ((1060,-70,1.,0,4.,7.2,0),(1446,-62,1.1,1,3.4,6.4,1.4)):flutua(c,mascara(s,int(x),ri),x,y,am,per,f)
    c.LZ+=[[X,-90,170,'#b87c34'],[X,30,190,'#b87c34',.26]];return fecha(c,[['vento',1024,1500,.3]],rod(27),'542c68','684c8c','8a6a78 684c60',ar_(),('04020a','fce0a0'))
if __name__=='__main__':roda_vivo('teatro',[teatro1,teatro2,teatro3],'Teatro sem Céu (quest do nível 25).')
