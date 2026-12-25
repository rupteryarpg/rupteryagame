# Teatro sem Céu (quest do nível 25, 24/12/2026): um palco sem fim boiando no escuro. Quem entra vira elenco, e a música não para.
# 1: a coxia, com o que os espetáculos deixaram. 2: a plateia, com os camarotes cheios de máscaras. 3: o palco grande, com o órgão do Maestro.
from mundos import *
import nerethis as NE,cursed as CU,jardim as JA,dungeon_cursed as DC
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
    o=contorna(recorta(o),'0a0610');return o,LZ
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
    for q in (-1,1):u=(xx-c-q*132)/19;m=(np.abs(u)<1)&(yy>208);o[m]=tinta(np.clip(.52-.26*u+.12*(((yy-208)%13)<2)-.10*(((yy-208)%13)>11)+g,.05,.95),MAD,.1)[m];z=(np.abs(u)<1.14)&((yy>206)&(yy<212)|(yy>242));o[z]=tinta(np.clip(.70-.24*u-.05*((yy-206)%36)+g,.05,.95),OUR,.1)[z]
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
    """três fileiras de poltronas de veludo, de costas inclinadas, cada uma com braço, assento e pé de ferro: umas tortas, outras rasgadas, algumas com máscara"""
    H=80;o=vazio(w,H);r=random.Random(seed);yy,xx=grade(w,H);MO=pal('1c0c10 3c1a18 6c3420 9c5830 c88c4c')
    for j,(y,s) in enumerate(((26,.76),(46,.88),(68,1.))):
        l=17*s;P_=np.clip(VEL.astype(float)*(.66,.84,1.)[j],0,255).astype(np.uint8)
        for i in range(int(w/(l+6))+1):
            x=(j%2)*l*.55+i*(l+6)+3+r.uniform(-1.5,1.5);h_=20*s*r.uniform(.92,1.06);tor=r.choice((0,0,0,.10,-.12,.05));cx=x+l/2
            if x+l>w-3 or (r.random()<.16 and j==0):continue   # só falta poltrona na fileira de trás: sem a da frente, a de trás ficaria no ar
            if r.random()<.20:u=mascara(.40*s,seed+i+j*9,r.random()<.5);cola(o,u,int(cx-u.shape[1]/2),int(y-h_-10*s))
            X=xx-cx-tor*(y-yy);g=(fbm(w,H,7,7,seed+i*3+j,2)-.5)*.34
            for q in (-1,1):p=(np.abs(xx-cx-q*l*.40)<1.3)&(yy>=y)&(yy<y+9*s);o[p]=tinta(np.clip(.5-.2*(xx-cx-q*l*.40),.1,.9),MO,.05)[p]                       # pé de ferro
            v=yy-(y-h_);m=(np.abs(X)<l*.5-1.2*np.exp(-v/2.5))&(v>2.6*(X/(l*.5))**2)&(yy<y+1);o[m]=tinta(np.clip(.58-.018*X-.018*v+.10*np.cos(X/(l*.5)*3.1)+g,.05,.93),P_,.1)[m];e=m&~nd.binary_erosion(m,iterations=1);o[e,:3]=MO[3 if j>1 else 2]
            for bx,by in ((-.22,.34),(.22,.34),(0,.58)):z=np.hypot(X-bx*l,v-by*h_)<1.1;o[z&m,:3]=P_[1]                                                          # botões do capitonê
            a_=(np.abs(xx-cx)<l*.5+1)&(yy>=y-1)&(yy<y+4.4*s);o[a_]=tinta(np.clip(.70-.14*(yy-y+1)-.014*(xx-cx)+g,.05,.95),P_,.1)[a_];z=a_&(yy>=y+3.4*s);o[z,:3]=P_[0]                   # assento
            for q in (-1,1):b=(np.abs(xx-cx-q*(l*.5+.6))<1.7)&(yy>y-7*s)&(yy<y+3*s);o[b]=tinta(np.clip(.72-.06*(yy-y+7*s)-.1*(xx-cx-q*l*.5),.08,.95),MO,.05)[b]           # braço de madeira
            if r.random()<.28:x1=cx+r.uniform(-l*.2,l*.2);z=(np.abs(xx-x1-(yy-y+h_*.5)*.4)<1.5*np.clip(1-np.abs(yy-y+h_*.45)/(h_*.3),0,1))&m;o[z,:3]=MAR_[3]                    # rasgo com o forro aparecendo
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
PE=pal('120e18 221a2c 3a2e42 54445a 705e72 907c8a b4a0a4 dccabe')      # laje do teatro, roxa e gasta
PO_=pal('140e14 281a20 40302e 5e483e 7c624e 9a7e62 b89c78 dac4a0')     # pó e terra que entraram
TEA=pal('08161c 0e262c 183a3c 245250 387068 58907e 90bc9c')             # o mato que tomou o teatro
ROSA=pal('3c0a1c 70142c a42a40 d85060 fca098')
CL=lambda a,k,s=(0,0,0):PC.luz_(a,k,s,1.)
def roseira(a):
    """a buganvília do Jardim de Pedra vira roseira: folha verde-azul no escuro e flor carmim"""
    v=a[...,:3].astype(int);f=(v[...,0]>v[...,1]+30)&(a[...,3]>0);o=a.copy();k=np.clip((v@np.array([.3,.59,.11])/255*1.25*7).astype(int),0,6);o[...,:3]=TEA[k];q=np.clip((v@np.array([.3,.59,.11])/215*5).astype(int),0,4);o[f,:3]=ROSA[q[f]];return o
def moita_de_rosa(w,h,s,flor=.4):return roseira(JA.moita_viva(w,h,s,flor))
def ramo(w,h,s,flor=.5):return roseira(JA.buganvilia(w,h,s,flor))
def velha(a,seed,f=.42,q=.64,n=6,limo=1):return desgasta(a,seed,f,n,TEA[1:] if limo else None,q)
def rasga(a,seed,f=.5):
    """pano velho: a barra desfiada, furos de traça e o desbotado do pó"""
    a=a.copy();h,w=a.shape[:2];yy,xx=grade(w,h);n=linha(w,17,seed,3);m=yy>h-2-f*46*np.clip(n-.35,0,1)-3*(ruido(w,1,2,1,seed+1)[0]);a[m]=0;z=(fbm(w,h,13,17,seed+3,3)>.735)&(yy>h*.45);a[z]=0;b=(np.roll(z,1,0)|np.roll(m,-2,0))&(a[...,3]>0);a[b,:3]=(a[b,:3]*.6).astype(np.uint8);d=(fbm(w,h,30,50,seed+5,3)>.56)&(a[...,3]>0);a[d,:3]=np.clip(a[d,:3]*.90+np.array([12,10,12]),0,255).astype(np.uint8);return a
def lustre(h,R,seed):
    """lustre de ferro e ouro na corrente, com as velas em roda. Devolve (peça, onde ficam as chamas)"""
    W=R*2+16;H=h+34;o=vazio(W,H);k=PC.corrente(h,OUR[1:5]) if hasattr(PC,'corrente') else None;yy,xx=grade(W,H);c=W/2
    for i in range(h):x=int(c);o[i,x-1:x+2]=[*OUR[3 if (i//4)%2 else 1],255];o[i,x-1,:3]=OUR[2]
    for q in (-1,1):
        for i in range(24):X=c+q*i/24*R*.86;Y=h-16+i*.92;o[int(Y),int(X)]=[*OUR[3],255];o[int(Y)+1,int(X)]=[*OUR[1],255]
    d=((xx-c)/R)**2+((yy-h-10)/(R*.26))**2;m=(d<1)&(d>.60);o[m]=tinta(np.clip(.60-.25*(xx-c)/R-.02*(yy-h-10)+.14*(((xx).astype(int)%7)<2),.05,.95),OUR,.1)[m];V=[]
    for i in range(7):
        a=i/7*6.283+.3;X=c+R*.90*math.cos(a);Y=h+10+R*.23*math.sin(a);z=(np.abs(xx-X)<1.6)&(yy<Y)&(yy>Y-8);o[z]=[*MAR_[4],255];z&=xx>X;o[z,:3]=MAR_[2];V.append((X-W/2,Y-9))
    return contorna(o,'0a0610'),V
def tapete(c,L,seed,y=92,meia=19):
    """a passadeira do teatro: veludo com barra de ouro, rasgada em pedaços, com furo, dobra e pó por cima. L=[(x0,x1)]"""
    T=c.terra;H=T.shape[0];yy,xx=grade(LARG,H);X=xx-MARGEM;Y=yy-BARRA;cv=y+(linha(LARG,300,seed,2)-.5)*16;e=Y-cv[None];n=fbm(LARG,H,26,12,seed+1,3);n2=fbm(LARG,H,9,6,seed+2,2);m=np.zeros((H,LARG),bool)
    for x0,x1 in L:m|=(X>x0+(n-.5)*70+(n2-.5)*16)&(X<x1+(n-.5)*70+(n2-.5)*16)
    m&=np.abs(e)<meia+(n2-.5)*2.4;m&=~(fbm(LARG,H,30,13,seed+4,3)>.70);m&=~((np.abs(e)>meia-6)&(n>.63));m=nd.binary_opening(m,iterations=1)
    dob=.5+.5*np.sin(X*.115+3.2*np.sin(X*.021+seed)+e*.05);t=.40+.20*dob**2-.10*(dob<.12)+(fbm(LARG,H,60,16,seed+5,3)-.5)*.42+(ruido(LARG,H,3,2,seed+6)-.5)*.08;u=np.abs(e)/meia;P=np.clip(VEL.astype(float)*.90,0,255).astype(np.uint8);T[m]=tinta(np.clip(t,.05,.80),P,.12)[m]
    b=m&(u>.72)&(u<.90);T[b]=tinta(np.clip(t*.9+.10,.05,.86),OUR,.1)[b];d=((X+e*0)%34)-17;l=m&(np.abs(np.abs(d)/9+np.abs(e)/7-1)<.17)&(n>.40);T[l]=tinta(np.clip(t*.9+.06,.05,.80),OUR,.1)[l];l=m&(np.abs(d)/9+np.abs(e)/7<.34)&(n>.40);T[l,:3]=OUR[3]
    s=np.roll(m,3,0)&~m;T[s,:3]=(T[s,:3]*.50).astype(np.uint8);s=np.roll(m,1,0)&~m;T[s,:3]=OUR[0];k=m&~np.roll(m,1,0);T[k,:3]=np.clip(T[k,:3]*1.25+14,0,255).astype(np.uint8);z=m&(fbm(LARG,H,46,18,seed+8,3)>.60);T[z,:3]=(T[z,:3]*.72+np.array(PO_[4])*.28).astype(np.uint8);return m
def papel(seed):
    """folha de partitura caída no chão, vista de cima, com a ponta virada"""
    r=random.Random(seed);W,H=22,13;o=vazio(W,H);yy,xx=grade(W,H);a=r.uniform(-.5,.5);x=(xx-11)+(yy-6.5)*a*1.6;y=(yy-6.5)+(xx-11)*a*.28;m=(np.abs(x)<7.4)&(np.abs(y)<4.4);o[m]=tinta(np.clip(.80-.02*x+.03*y,.1,.98),MAR_,.05)[m]
    for q in (-2,0,2):z=m&(np.abs(y-q)<.5)&(np.abs(x)<5.6);o[z,:3]=MAR_[2]
    for k in range(3):z=(np.hypot(x-r.uniform(-4,4),y-r.choice((-2,0,2)))<1.1)&m;o[z,:3]=MF[1]
    return recorta(contorna(o,'2a1c24'))
def do_palco(seed):
    """o que sobrou do último espetáculo: partituras, pétalas, máscara pequena, tábua solta e pedaço de reboco"""
    r=random.Random(seed);L=[papel(seed+k) for k in range(4)]+[deitada(mascara(.46,seed+k,k%2),seed+k,.72,.12) for k in (1,2)]+cacos(seed,PE,5,(10,20))+[recorta(PC.deita(recorta(B_[:, :26]),r.choice((62,-70,80)))) for B_ in (bloquinho(seed),)]
    p=vazio(16,8)
    for _ in range(9):x,y=r.randrange(15),r.randrange(7);p[y,x:x+2]=[*ROSA[r.randrange(1,5)],255]
    return L+[p,p[:, ::-1]]
def piso_do_teatro(c,seed,tapetes,abre=(),tabuas=(),meia=54,falta=.07):
    T=piso_de(c,seed,PE,PO_,meia,92,26,abre,falta,TEA,.40);c.terra=PC.pisado(c.terra,seed+51,.40);m=tapete(c,tapetes,seed+31)
    if tabuas:NE.estrado_na_areia(c,tabuas,seed+41,MAD[:7])
    return T,m
def fundo_do_teatro(c,seed,AR,s,f,L=lambda a:a,luz='ffb868',vivos=True):
    """o escuro sem teto, a boca de cena em ruína, camarotes sobre camarotes, lustres e panos que balançam, e a plateia vazia, cada um mais perto da cor do ar"""
    r=random.Random(seed);c.camada('ceu',indexa(s,40),.02,-300);n=PC.nuvens(1024,120,seed,ar(PE,AR,.55)[1:6],5) if hasattr(PC,'nuvens') else None
    if n is not None:c.camada('fumo',indexa(n,14),.06,-250,3.)
    o=vazio(1024,240)
    for x,q in ((20,0),(330,1),(690,2)):
        w=300;yy,xx=grade(w,240);cx=w/2;h_=(210,170,226)[q];d=((xx-cx)/118.)**2+(np.minimum(0,yy-(240-h_*.56))/(h_*.40))**2;m=(np.abs(xx-cx)<142)&(yy>240-h_+18*np.abs((xx-cx)/142)**2*3)&~(d<1);m&=~((fbm(w,240,60,50,seed+q,3)>.60)&(yy<150));a=alvenaria(m,seed+q,PE,(12,18),(24,44),.2,2.4,0,.03);base(o,a,x+w/2,242,True)
    c.camada('boca',L(indexa(nevoa(o,AR,f[0]),12)),.09,-236)
    fv=[]
    g=c.grupo(.17,1240)
    for x,h,R in ((90,90,26),(430,130,34),(800,70,24),(1090,120,30)):a,V=lustre(h,R,seed+x);g.pendura(L(indexa(nevoa(a,AR,f[0]*.9),10)),x,-300,[0,a.shape[0],2.6,4,0]);fv+=[(x+u,-300+v) for u,v in V[::2]]
    ch=CN.chamas_longe();c.quadros([(ch,6,int(x),int(y),9,(x*.7)%6) for x,y in fv],.17,1240)
    o=vazio(1200,236)
    for x,q,sd in ((150,3,1),(560,2,2),(900,3,3)):a,_=camarotes(seed+sd,q,cheio=0);a=velha(a,seed+sd,.4,.66,5);a=a.copy();h,w=a.shape[:2];z=(fbm(w,h,50,60,seed+sd+7,3)>.66)&(np.arange(h)[:,None]<h*.55);a[z]=0;base(o,a if sd%2 else vira(a),x,238,True)
    c.camada('camarotes',L(indexa(nevoa(o,AR,f[1]),18)),.24,-228);c.nevoa(.27,-70,64,AR,.34,-5,seed+39)
    g=c.grupo(.36,1330)
    for k,(x,w,h) in enumerate(((80,90,190),(360,60,150),(610,120,210),(900,70,170),(1160,100,200))):a=rasga(recorta(cortina(w,h,seed+k*3,abre=(0,1,0,-1,0)[k],barra=0)),seed+k,.9);g.pendura(L(indexa(nevoa(a,AR,f[2]),12)),x,-300,[0,h,3.4,4,0])
    c.nevoa(.42,-46,44,AR,.26,7,seed+41);g=c.grupo(.50,1408)
    for k in range(15):
        x=int((k+r.uniform(.2,.8))*1408/15);q=(0,3,1,4,2,3,0,4)[k%8]
        a=(lambda:cadeiras(r.randrange(90,136),seed+k),lambda:harpa(seed+k,104),lambda:tambor(k,.9),lambda:moita_de_rosa(r.randrange(60,120),r.randrange(24,48),seed+k,.25),lambda:PC.muro(r.randrange(70,130),r.randrange(34,70),seed+k,p=PE[1:],capa=PE[2:],verde=TEA))[q]();a=L(indexa(nevoa(recorta(a),AR,f[3]),14));g.poe(a,x,14,raiz(a,2.,3,8,.8,0) if q==3 else [a.shape[0],0,0,3,0])
    c.nevoa(.62,-38,38,AR,.20,-5,seed+45)
def lampada(c,x,dy,h,k=0,f=.85):
    """castiçal de pé: haste de ouro torcida com três velas"""
    W=34;o=vazio(W,h);yy,xx=grade(W,h);cx=17
    z=(np.abs(xx-cx)<1.7+.7*np.sin(yy*.7))&(yy>12);o[z]=tinta(np.clip(.62-.2*(xx-cx),.05,.95),OUR,.05)[z];z=(np.abs(xx-cx)<9*np.clip((yy-h+8)/8,0,1)+1)&(yy>h-8);o[z]=tinta(np.clip(.66-.05*(xx-cx)-.03*(yy-h+8),.05,.95),OUR,.05)[z];V=[]
    for q in (-1,0,1):
        X=cx+q*11;Y=14-(q==0)*5
        for i in range(12):u=i/11;px=cx+q*11*u;py=22-(8)*u**2;o[int(py),int(px)]=[*OUR[4],255];o[int(py)+1,int(px)]=[*OUR[2],255]
        z=(np.abs(xx-X)<3.4)&(np.abs(yy-Y-1)<1.4);o[z,:3]=OUR[4];o[z,3]=255;z=(np.abs(xx-X)<1.6)&(yy<Y)&(yy>Y-8);o[z]=[*MAR_[4],255];V.append((X-cx,Y-9))
    a=contorna(o,'0a0610');c.em(a,x,dy)
    for i,(u,v) in enumerate(V):c.FG.append([int(x+u),int(dy-h+v),.2,'v',26 if i==1 else 0])
    c.acende(x,dy-h+6,126,'ffb050',f,.9,40,.8)
def saida_do_teatro(c,x,seed,lado):
    """a passagem: um pilar de madeira escura com capitel de ouro, o pano recolhido nele e a máscara que olha quem passa"""
    H=170;W=40;o=vazio(W,H);yy,xx=grade(W,H);u=(xx-20)/12.;m=(np.abs(u)<1)&(yy>10);o[m]=tinta(np.clip(.50-.24*u-.12*(np.abs(((xx-8)%6)-3)<1)+(fbm(W,H,8,30,seed,2)-.5)*.3,.05,.95),MAD,.1)[m]
    for y,h,l in ((0,8,18),(8,6,14),(60,4,14),(150,6,15),(156,14,18)):z=(np.abs(xx-20)<l)&(yy>=y)&(yy<y+h);o[z]=tinta(np.clip(.72-.3*(xx-20)/l-.05*(yy-y),.05,.95),OUR,.1)[z]
    v=(lambda a:a) if lado>0 else vira;c.em(velha(contorna(o,'0a0610'),seed,.42,.62),x,14);q=rasga(recorta(cortina(74,150,seed+3,abre=-1 if lado>0 else 1)),seed+5,.5);c.pendura(no_varao(q,60),x-lado*36,-206,[60,210,2.4,4,0]);c.em(velha(recorta(mascara(.9,seed+7,seed%2)),seed+9,.4,.7),x,-70,0,0);vela_=CU.vela_;vela_(c,x+lado*24,20);c.vivo(moita_de_rosa(44,18,seed+11),x-lado*24,19,[18,2,1.6,2,6],c.gb)
def panos(c,L):
    """panos de boca que descem do escuro, cada um rasgado do seu jeito, e respiram"""
    for x,w,h,seed,ab,y in L:a=no_varao(rasga(cortina(w,h,seed,abre=ab,passo=13+seed%5),seed+1,.7),120);H=a.shape[0];c.pendura(a,x,y,[120,H,2.6,4,0])
def rosas(c,L):
    for x,dy,w,h,s in L:a=moita_de_rosa(w,h,s);c.vivo(a,x,dy,[a.shape[0],2,1.6,2,6],c.ga if dy<14 else c.gb,.7)
def acaba_teatro(c,seed,mato,noite,rod_,sombra_,sol,po,alto,folhas_):
    assenta_tudo(c,seed,mato,(110,84));moldura(c,seed+3,mato,rod_,sombra_,sol,n=70,po=po,folhas=folhas_,noite=noite);c.op('l',c.brilho);r=random.Random(seed)
    g=c.grupo(1.15,1500);
    for x,w,h in alto:a=PC.luz_(ramo(w,h,seed+x,.30),(.30,.30,.40),(2,2,6),.8);g.pendura(indexa(a,10),int(x*1.15),-300,[0,h,3.,4,5])
    g_=g.o if hasattr(g,'o') else None
    c.solta('brasa',10,['fce08c','e8b84c'],-112,150)
def teatro1():
    """a coxia: noite azul lá atrás, castiçais acesos e o que os espetáculos deixaram no chão"""
    AR='4a3c70';c=Noite('teatro1','2a2046','0c0812',sx=.46,sy=.28,k=(.62,.58,.72),amb=(.70,.68,.92));L=lambda a:CL(a,(.80,.80,1.0),(2,0,10))
    s=ceu(1024,300,'0a0818 120e28 1e1840 2e2458 40326c 54427c 6c568c 846a98',5,.07,.12,1.7);fundo_do_teatro(c,201,AR,s,(.62,.46,.34,.20),L)
    T,m=piso_do_teatro(c,411,((-160,420),(560,1130),(1260,1700),(1850,2300)),abre=((520,60),(1250,70)),tabuas=((760,1060,128,3),(1560,1800,24,3)));margem_de(c,1111,PE,[(-70,70,-14),(180,80,-19),(560,70,-11),(860,100,-19),(1300,70,-12),(1640,110,-19),(2140,60,-13)],TEA,'0c0812',luz='ffd8a0')
    espalha(c,np.ones(c.terra.shape[:2],bool),do_palco(31),33,52,k=.74);E=c.em;saida_do_teatro(c,24,3,-1)
    M=lambda w,h,sd,f:velha(beirada(PC.muro(w,h,sd,p=PE[1:],capa=PE[2:],topo=f,verde=TEA),sd),sd+3,.5);E(M(190,78,81,lambda u:1-.6*u),190,2);E(M(150,66,83,lambda u:.35+.65*abs(math.sin(u*4))),860,2);E(M(200,84,85,lambda u:.5+.5*(u>.35)),1640,2)
    panos(c,((168,120,150,31,0,-306),(980,150,170,33,1,-306),(1420,110,150,35,0,-306),(1780,130,160,37,-1,-306)))
    E(velha(harpa(3,138),5,.46,.60),300,16);E(velha(piano_partido(),7,.5,.62),540,18);E(velha(tambor(3,1.1),9,.5,.66),700,20);E(velha(tambor(5,.8),11,.5,.66),742,23);a=velha(cresce(mascara(2.1,41,1),1.,13) if 0 else recorta(nd.rotate(mascara(2.1,41,1),11,order=0,reshape=True)),13,.46,.62,8);a[...,3]=np.where(a[...,3]>127,255,0);E(recorta(a)[:-14],1100,20);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),1100,84,15,PE,24,(12,22),4)
    E(velha(mascara(1.3,43,0),17,.44,.64),1186,24);E(velha(vira(harpa(5,112)),19,.46,.60),1330,15);E(recorta(C.caixote(5,40,34)),1450,19);E(recorta(C.caixote(7,30,26)),1488,23);E(velha(tambor(9,1.3),21,.5,.64),1560,20);E(velha(mascara(1.1,45,1),23,.44,.64),1720,22);E(velha(cadeiras(110,47),25,.4,.68),1880,17)
    for x,dy,h in ((420,18,92),(800,19,86),(1240,18,96),(1650,20,88),(1960,17,90)):lampada(c,x,dy,h)
    for x,dy in ((250,24),(620,24),(1040,26),(1400,24),(1810,24)):CU.vela_(c,x,dy)
    rosas(c,((120,20,54,22,3),(240,10,90,34,5),(470,20,50,20,7),(650,12,70,28,9),(900,10,110,40,11),(990,22,48,20,13),(1270,20,56,24,15),(1390,12,64,30,17),(1600,10,100,40,19),(1770,20,54,22,21),(1920,20,60,24,23)));saida_do_teatro(c,2030,4,1)
    acaba_teatro(c,1190,ar(TEA,'2a2458',.35),(.66,.62,.92),PT,('0c0820',.30),('ffcc80',.12),('fce08c','c8b4e4'),((120,90,64),(560,70,50),(1010,96,70)),(('6a2438','c04c60'),('ccbc9c','fffbec')));folhas_(c,((250,-70),(640,-96),(1180,-96),(1730,-92)));c.sons=[['vento',1024,1500,.3],['fogo',800,200,.25],['fogo',1650,200,.25]];return enxuga(c)
def teatro2():
    """a plateia: luz de vela por todo lado, camarotes em ruína e as máscaras que ainda assistem"""
    AR='7c4048';c=Noite('teatro2','4c2430','120810',sx=-.46,sy=.28,k=(.62,.56,.60),amb=(.94,.78,.76));L=lambda a:CL(a,(.96,.80,.76),(8,0,0))
    s=ceu(1024,300,'16080e 28101a 401a26 5c2834 783a40 94504a b06c58 c88c6c',25,.07,.12,1.7);fundo_do_teatro(c,301,AR,s,(.62,.46,.34,.20),L)
    T,m=piso_do_teatro(c,511,((-160,300),(420,860),(1000,1560),(1700,2300)),abre=((700,70),(1500,60)),tabuas=((160,400,26,3),(1220,1480,130,3)),meia=58);margem_de(c,2111,PE,[(-70,70,-14),(300,90,-18),(760,70,-12),(1120,110,-20),(1560,70,-12),(1860,90,-19),(2140,60,-13)],TEA,'120810',luz='ffd090')
    espalha(c,np.ones(c.terra.shape[:2],bool),do_palco(41),43,52,k=.74);E=c.em;saida_do_teatro(c,24,5,-1)
    a,_=camarotes(51,3);E(velha(a,51,.46,.60,9),500,12);b,_=camarotes(53,2);b=velha(b,53,.46,.60,9);h,w=b.shape[:2];yy,xx=grade(w,h);b[yy<(xx-w*.35)*.9+(linha(w,20,5,3)-.5)*30]=0;E(vira(recorta(b)),1420,12);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),1350,150,55,PE,18,(14,30),7)
    for x,w,sd,dy in ((800,120,57,18),(940,110,59,21),(1090,120,63,18),(1700,126,67,18),(1840,100,69,21),(230,100,73,20)):E(velha(cadeiras(w,sd),sd,.44,.64,5),x,dy)
    M=lambda w,h,sd,f:velha(beirada(PC.muro(w,h,sd,p=PE[1:],capa=PE[2:],topo=f,verde=TEA),sd),sd+3,.5);E(M(210,86,91,lambda u:.5+.5*abs(math.sin(u*3))),960,0);E(M(170,72,93,lambda u:1-.55*u),1760,2)
    panos(c,((330,96,128,55,1,-306),(740,96,128,61,-1,-306),(1216,120,118,65,0,-306),(1930,110,124,67,1,-306)));E(velha(tambor(11,.9),27,.5,.64),640,24);E(velha(mascara(1.2,73,1),29,.44,.62),1190,23);E(velha(piano_partido(9),31,.5,.62),1560,20)
    for x,dy,h in ((130,18,88),(700,18,94),(1010,16,90),(1304,19,92),(1640,18,90),(1960,17,88)):lampada(c,x,dy,h,0,.7)
    for x,dy in ((380,24),(560,25),(870,26),(1470,24),(1780,26)):CU.vela_(c,x,dy)
    rosas(c,((90,20,50,20,33),(300,12,90,36,35),(600,18,60,24,37),(740,10,80,34,39),(1040,10,110,44,41),(1150,20,50,22,43),(1330,18,70,26,45),(1620,12,70,28,47),(1890,14,80,32,49)));saida_do_teatro(c,2032,6,1)
    acaba_teatro(c,2190,ar(TEA,'5a2430',.30),(.86,.62,.64),PT,('200810',.28),('ffc070',.14),('fce08c','ffd8b0'),((210,80,56),(700,90,66),(1080,70,48)),(('6a2438','c04c60'),('ccbc9c','fffbec')))
    for x,y,s_,ri,am,per,f in ((900,-110,.8,1,4.,7.2,0),(1100,-118,.7,0,3.4,6.4,1.4)):flutua(c,velha(mascara(s_,int(x),ri),x,.4,.8,4,0),x,y+46,am,per,f)
    folhas_(c,((240,-90),(880,-70),(1300,-100),(1660,-80)));c.sons=[['vento',1024,1500,.3],['fogo',700,200,.25],['fogo',1270,200,.25]];return enxuga(c)
def teatro3():
    """o palco grande: a casa às escuras, dois fachos frios e o órgão aceso de velas"""
    X=1250;AR='2c2450';c=Noite('teatro3','1a1434','080610',sx=.42,sy=.26,k=(.60,.58,.76),amb=(.56,.52,.80));L=lambda a:CL(a,(.58,.54,.82),(0,0,12))
    s=ceu(1024,300,'060412 0c0820 161032 221a46 302658 3e3268 504076 645088',35,.07,.12,1.7);fundo_do_teatro(c,401,AR,s,(.64,.48,.36,.20),L)
    T,m=piso_do_teatro(c,611,((-160,380),(560,940),(1010,1500),(1660,2300)),abre=((X,210),(640,60)),tabuas=((300,560,128,3),(1560,1780,26,3)),meia=62);margem_de(c,3111,PE,[(-70,70,-14),(240,100,-20),(660,80,-13),(900,60,-18),(1620,70,-13),(1860,90,-20),(2140,60,-13)],TEA,'080610')
    livre=lambda x:not X-250<x<X+250;espalha(c,np.ones(c.terra.shape[:2],bool),do_palco(51),53,46,k=.74,livre=livre);E=c.em;saida_do_teatro(c,24,7,-1)
    M=lambda w,h,sd,f:velha(beirada(PC.muro(w,h,sd,p=PE[1:],capa=PE[2:],topo=f,verde=TEA),sd),sd+3,.5);E(M(170,92,111,lambda u:.3+.7*u),X-240,6);E(M(170,92,113,lambda u:1-.7*u),X+240,6);E(velha(orgao(),115,.40,.64,9),X,14);E(M(210,80,117,lambda u:.5+.5*abs(math.sin(u*4))),420,2);E(M(180,70,119,lambda u:1-.5*u),1800,2)
    panos(c,((X-216,130,190,71,1,-318),(X+216,130,190,73,-1,-318),(230,130,160,77,0,-306),(848,120,160,81,0,-306),(1900,130,160,85,1,-306)))
    E(velha(piano_partido(7),121,.5,.62),540,19);a=recorta(nd.rotate(mascara(2.2,79,0),-13,order=0,reshape=True));a[...,3]=np.where(a[...,3]>127,255,0);E(velha(a,123,.46,.62,8)[:-14],710,20);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),710,84,125,PE,24,(12,22),4);E(velha(tambor(15,1.),127,.5,.64),640,24);E(velha(harpa(7,130),129,.46,.60),350,16);E(velha(cadeiras(130,83),131,.44,.64),1640,19);E(velha(vira(harpa(9,112)),133,.46,.60),1780,16);E(velha(tambor(17,1.2),135,.5,.64),1850,21)
    for x,dy,h,f in ((X-172,20,100,.95),(X+172,20,100,.95),(138,17,90,.8),(460,18,88,.75),(940,18,92,.8),(1556,18,92,.8),(1960,17,88,.75)):lampada(c,x,dy,h,0,f)
    for x,dy in ((X-120,24),(X+120,24),(600,24),(1700,24)):CU.vela_(c,x,dy)
    c.acende(X,-90,190,'d8a050',.42,.9,70,.7);c.fontes+=[(1080,60,130,'b8a8f0',.34,.6),(1420,60,130,'b8a8f0',.34,.6),(560,50,110,'b8a8f0',.30,.6)]
    rosas(c,((100,20,56,22,51),(260,12,90,36,53),(400,10,100,40,55),(760,14,70,28,57),(930,18,60,24,59),(X-300,16,60,26,61),(X+300,16,60,26,63),(1720,13,80,32,65),(1900,14,80,30,67)));saida_do_teatro(c,2050,8,1)
    acaba_teatro(c,3190,ar(TEA,'201a50',.50),(.44,.42,.76),PT,('080618',.30),('d0b8ec',.08),('fce08c','b8a8e0'),((110,80,58),(620,90,60)),(('5a1c34','a84058'),('b0a4c0','ece4f4')))
    for i,(x,y,xc,w,k) in enumerate(((990,-112,1090,170,'d0b8ec'),(1500,-112,1410,170,'d0b8ec'),(500,-112,560,140,'d0b8ec'))):F_=facho(14,w,168,k,i,(xc-x),46);c.im['facho%d'%i]=F_;c.op('i','facho%d'%i,int((x+xc)/2-F_.shape[1]/2),y-6)
    for x,y,s_,ri,am,per,f in ((1010,-104,.9,0,4.,7.2,0),(1490,-100,.9,1,3.4,6.4,1.4)):flutua(c,velha(mascara(s_,int(x),ri),x,.4,.8,4,0),x,y+46,am,per,f)
    folhas_(c,((420,-96),(780,-80),(1440,-120),(1640,-90)));c.sons=[['vento',1024,1500,.3],['fogo',X,320,.35]];return enxuga(c)
if __name__=='__main__':roda_vivo('teatro',[teatro1,teatro2,teatro3],'Teatro sem Céu (quest do nível 25).')
