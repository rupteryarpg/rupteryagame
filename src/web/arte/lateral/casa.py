# Casa do jogador: salão de aventureiro à noite. É a primeira tela do jogo.  python3 casa.py  desenha e grava lateral-arte.js.
# Da esquerda para a direita: porta, forja (Ferreiro), janela para o vale (Alquimista), canto violeta (Encantadora), lareira com o crânio do
# dragão, parede da caça (Casa de Caça) e escada. Luz só de fonte desenhada: fogo, forja, lampiões, magia e a lua que entra pela janela.
# Medidas: x=0 é a coluna 24 e x=512, o fim da 39. O nome de cada morador fica entre y=-51 e y=-39: ali a parede é calma e escura.
import pincel,cena,vida,dungeon,pecas
M=264;W=512+2*M;PORAO=392 # a sala tem 16 colunas; a arte passa 264 px de cada lado, para encher a tela mais larga
for m_ in (pincel,cena,vida,dungeon,pecas):m_.MARGEM=M;m_.LARG=W
from pecas import *
NOG=pal('0e080c 1a0f12 29171a 3b2220 512f26 6b4030 87553a a67048 c8925c');CAR=pal('140b0e 26151a 3e2420 5a3626 78492e 96613a b47e4a d0a060 ecc888')
PED=pal('0f0c14 1b1720 2b2530 3e3640 554b52 6f6464 8c807a ab9e90 cabfaa');REB=pal('1e1418 2c1e20 3a2a2a 493732 58453b 675345 786250');PISO=pal('150c0e 22140f 34201a 483022 5b3f2c 6d4e38 806046 967558')
FER=pal('0b0b12 171822 272a36 3c4150 586070 7c8794 a9b4bc dfe6e4');OURO=pal('3a2416 6a4420 a8742c dcae4c f8dc88');OSSO=pal('1a1218 382a30 5c4846 846e5c ab977b cdbd99 eadeba fbf6dc');CHIF=pal('140d10 2b1e1d 48352c 6b523f 927757 b99c74 dcc69c');TOR=pal('10090c 1e1210 321e18 482b20 60402c 7a5238 966a48 b48860')
VIO=pal('120a1e 20122f 341c4a 4c2a68 683c8a 8654a8 a878c6');VINHO=pal('1a0a10 2c1018 441822 5e2430 7a3440 965052');MARE=pal('0e1a26 162a38 20404e 2f5a66 47787e')
FOGO=pal('5a0c1a 8b1120 c81f14 f0400c ff6a10 ff960c ffc424 ffe872 fffbd0');NOITE=pal('0d1230 131b42 1b2958 273d72 3a5a8e 5880aa 86abc2 b8d2d4')
VERDE=pal('14200f 24341a 3a4e26 56683a 7a8a4c a8b06c');LILAS=pal('20142c 3a2a50 5c4880 8470ae b4a4d6');PIMENTA=pal('2a0a0c 581214 8c1e18 c03a22 e86a3a')
JAN=(201,80,-62,29,-16) # janela: meio, meia largura, linha em que o arco nasce, altura do arco, peitoril
tora=lambda o,L,p,s,**k:raizona(o,MP(L),p,s,**k)
def grade(h,y0):yy,xx=np.mgrid[0:h,0:W].astype(float);return xx-M,yy+y0
def multiplica(o,m,k):o[m,:3]=(o[m,:3]*(k[m][:,None] if isinstance(k,np.ndarray) else k)).astype(np.uint8)
# ---------- madeira ----------
def tabuas(x,y,s,seed,larg=(11,25),comp=(60,130),torto=1.4,var=.15,fio=.17,mancha=.34):
    """tábuas que vêm da parede para a frente, abrindo com a perspectiva (s = escala em cada ponto): larguras diferentes, veio, nó, prego e topo.
       Devolve a claridade (0 a 1), o número de cada tábua e a distância até a beira dela"""
    h,w=x.shape;r=np.random.RandomState(seed);u=256+(x-256)/s+(fbm(w,h,70,110,seed,2)-.5)*torto*2;e=[-900.]
    while e[-1]<1500:e.append(e[-1]+r.uniform(*larg)*(1.35 if r.rand()<.2 else 1))
    e=np.array(e);i=np.clip(np.searchsorted(e,u,side='right')-1,0,len(e)-2);f=(u-e[i])*s;l=(e[i+1]-e[i])*s;n=len(e);L=r.uniform(comp[0],comp[1],n)[i];v=y+900+(r.rand(n)*400)[i];j=np.floor(v/L);dv=v-j*L
    k=(i*131+j.astype(int)*17)%997;tom=r.rand(997)[k];G=r.rand(210,420);b=(u-e[i])*.62+k*7.3;g=.6*nd.map_coordinates(G,[v/34+k,b],order=1,mode='wrap')+.4*nd.map_coordinates(G[::-1],[v/12+k,b*1.9],order=1,mode='wrap')
    t=.52+(tom-.5)*2*var+(g-.5)*2*fio+(fbm(w,h,150,60,seed+3,3)-.5)*mancha*2;q=r.rand(997)[k];c=np.hypot((f-l*(.3+.4*q))/1.7,(dv-L*(.25+.5*r.rand(997)[k]))/3.6);no=(q>.70)&(c<2.4);t=np.where(no,t-.24*(c<1.15)+.06*(c>=1.15),t)
    pr=(dv>3)&(dv<4.6)&((np.abs(f-3.4)<.8)|(np.abs(l-f-3.4)<.8));t=np.where(pr,.10,t);t=np.where((f>=1)&(f<2.2),t+.07,t);t=np.where(l-f<1.8,t-.09,t);t=np.where((dv>=1)&(dv<2.2),t+.08,t);return np.where((f<1.)|(dv<1.),.06+.10*tom,t),i,np.minimum(f,l-f)
def espada(L=78):
    """espada larga deitada, ponta para a direita"""
    o=vazio(L,13);yy,xx=np.mgrid[0:13,0:L].astype(float);y=yy-6;p=np.clip((L-1-xx)/9.,0,1);m=(xx>13)&(np.abs(y)<=3.1*p**.8);o[m]=tinta(np.where(y<-.4,.86,np.where(y<.6,.50,.62))-.10*(np.abs(y)>2)+(ruido(L,13,5,9,3)-.5)*.2,FER,.1)[m]
    m=(np.abs(xx-12)<1.6)&(np.abs(y)<6);o[m]=tinta(.75-y*.06,OURO,.1)[m];m=(xx>=3)&(xx<11)&(np.abs(y)<1.7);o[m]=tinta(np.where(xx.astype(int)%3==0,.25,.62)-y*.1,NOG,0)[m];m=np.hypot(xx-2,y)<2.6;o[m]=tinta(.8-y*.12,OURO,0)[m];return contorna(o,'0b0810')
def brasao(w,h,seed):
    """escudo de quarteis vinho e azul, orla de ferro e sol de ouro, com pancada e risco de luta"""
    yy,xx=np.mgrid[0:h,0:w].astype(float);X=np.abs(xx-(w-1)/2)/(w/2);v=yy/h;b=np.where(v<.42,1.,np.sqrt(np.clip(1-((v-.42)/.58)**2,0,1)));m=quebra(np.pad((X<b*.99)&(v>.02+.05*(1-X)**2),3),seed,1.0,7)[3:-3,3:-3];d=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1];lu=.60-.30*(xx/w)-.16*v+(fbm(w,h,7,7,seed,2)-.5)*.30;o=vazio(w,h);q=(xx<w/2)^(yy<h*.44)
    o[m]=np.where(q[...,None],tinta(np.clip(lu,.05,.95),VINHO,.12),tinta(np.clip(lu,.05,.95),MARE,.12))[m];e=m&(d<3.2);o[e]=tinta(np.clip(lu+.22-.2*(d<1.5),.05,.98),FER,.1)[e];X_=xx-(w-1)/2;Y_=yy-h*.44;a=np.arctan2(Y_,X_);R_=np.hypot(X_,Y_);s=m&(R_<w*.17+w*.13*np.maximum(0,np.cos(a*8))**2)&(d>3);o[s]=tinta(np.clip(lu+.25,.1,.99),OURO,.1)[s];trinca(o,seed+1,FER,5,comp=(6,16));return contorna(o,'0b0810')
# ---------- o crânio do dragão ----------
def cranio(k=.80):
    """crânio de dragão de perfil, olhando para o meio da sala: focinho comprido, presas, órbita e dois chifres para trás, o da frente com a ponta partida"""
    w,h=124,54;ox,oy=4,8;yy,xx=np.mgrid[0:h,0:w].astype(float);o=vazio(w,h);P=lambda L:[(x*k+ox,y*k+oy) for x,y in L]
    def osso(L,seed,cristas=(),gordo=7.,claro=0.):
        m=forma(w,h,P(L),seed,.7,6);d=np.clip(nd.distance_transform_edt(m)/gordo,0,1);Z=np.sqrt(d*(2-d))*gordo*.8
        for x,y,rx,ry,z,a in cristas:X=xx-x*k-ox;Y=yy-y*k-oy;Z=Z+z*np.exp(-((X*math.cos(a)+Y*math.sin(a))/rx)**2-((-X*math.sin(a)+Y*math.cos(a))/ry)**2)
        gy,gx=np.gradient(nd.gaussian_filter(np.where(m,Z,0),.7));n=np.sqrt(gx*gx+gy*gy+1);t=.20+claro+.66*np.clip((gx*.36+gy*.70+.58)/n,0,1)+(fbm(w,h,6,4,seed+1,2)-.5)*.16+(fbm(w,h,22,14,seed+2,2)-.5)*.18
        q=vazio(w,h);q[m]=tinta(np.clip(t,.06,.98),OSSO,.12)[m];trinca(q,seed+3,OSSO,5,comp=(6,16));return contorna(q,'120b10')[1:-1,1:-1]
    def chifre(L,seed,esc=1.,corta=None):
        t=vazio(w,h);C=curva([(x*k+ox,y*k+oy,r) for x,y,r in L]);tubo(t,C,CHIF,seed,casca=.35,fios=3)
        for i in range(3,len(C)-2,3): # anéis de crescimento
            (x0,y0,r0),(x1,y1,_)=C[i][:3],C[i+1][:3];l=math.hypot(x1-x0,y1-y0) or 1;a=((xx-x0)*(x1-x0)+(yy-y0)*(y1-y0))/l;z=(np.abs(a+.06*((xx-x0)**2+(yy-y0)**2)**.5)<.7)&(np.hypot(xx-x0,yy-y0)<r0+.4)&(t[...,3]>0);multiplica(t,z,.60)
        if corta:z=(xx-corta)+(yy-oy)*.4+(ruido(w,h,3,3,seed)-.5)*5>0;t[z]=0;b=(t[...,3]>0)&nd.binary_dilation(z,iterations=2);t[b,:3]=OSSO[6]
        if esc!=1:t=escuro(t,esc)
        cola(o,t,0,0)
    def dente(x,y,c,s=1,inc=.0,l0=1.7):
        x=x*k+ox;y=y*k+oy
        for j in range(int(c)):
            l=l0*(1-j/c);X=x+inc*j;Y=int(y+s*j);a,b=int(round(X-l)),int(round(X+l))
            for q in range(a,b+1):o[Y,q,:3]=OSSO[7 if q<=X else 5] if j<c-1 else OSSO[6];o[Y,q,3]=255
            o[Y,b+1,:3]=OSSO[1];o[Y,b+1,3]=255
            if o[Y,a-1,3]==0:o[Y,a-1,:3]=OSSO[0];o[Y,a-1,3]=255
    chifre([(70,9,4.4),(83,3,4.4),(99,1,3.2),(114,6,1.4)],41,.58);chifre([(86,33,2.6),(97,36,2.2),(108,43,.9)],43,.8);chifre([(88,21,3.2),(101,21,2.6),(114,28,.9)],45,.9)
    cola(o,osso([(86,36),(83,45),(68,47),(46,46),(26,45),(12,43),(5,38),(12,39),(30,41),(50,41),(66,39),(78,33)],47,((50,43,30,2,1.6,0),),5.,-.12),0,0)
    for x,y,c in ((9,39,6),(15,40,4),(21,41,5),(28,41,4),(35,42,5),(42,42,4),(49,42,4)):dente(x,y,c,-1,-.1,1.4)
    q=osso([(3,25),(5,18),(11,14),(20,15),(32,16),(43,13),(52,7),(63,4),(75,6),(85,13),(91,22),(92,31),(87,38),(80,37),(73,33),(62,33),(52,32),(42,33),(28,32),(14,32),(6,31)],49,((57,8,12,2.6,4.6,-.16),(62,29,17,2.6,3.4,.05),(26,18,14,2.4,2.2,.05),(24,28,16,2.6,2.4,0),(80,14,7,3,2.6,.7)),8.,.02)
    for x,y,rx,ry,a in ((62,18.5,8.2,5.6,-.22),(47,22,4.6,2.8,.25),(11,21.5,3.6,2.2,-.5),(78,24,3.8,6.2,-.25)): # órbita, janela da face, narina e têmpora
        X=xx-x*k-ox;Y=yy-y*k-oy;c,s=math.cos(a),math.sin(a);u=(X*c+Y*s)/(rx*k);v=(-X*s+Y*c)/(ry*k);d=u*u+v*v;z=d<1;q[z,:3]=np.where(((v<.1)|(d<.5))[z][:,None],pal('0c0609')[0],OSSO[1]);b=(d>=1)&(d<1.55)&(v>.1)&(q[...,3]>0);q[b,:3]=OSSO[7];b=(d>=1)&(d<1.5)&(v<-.45)&(q[...,3]>0);q[b,:3]=OSSO[3]
    cola(o,q,0,0)
    for x,y,c in ((7,31,10),(13,32,6),(19,32,8),(25,32,5),(31,32,7),(37,33,5),(43,33,6),(49,32,4)):dente(x,y,c,1,.12)
    chifre([(76,10,5.4),(89,8,5.2),(104,10,4.),(116,19,2.6),(121,30,1)],51,1.,113*k+ox);return contorna(o,'0d080c')
# ---------- fogo ----------
def fogo(w,h,n,seed,linguas,forte=1.0):
    """fogo em n quadros que se repetem sem emenda: línguas que sobem, dobram e soltam fagulha. linguas=[(x -1 a 1, altura 0 a 1, largura, voltas por ciclo)]"""
    r=np.random.RandomState(seed);P=n*3;N=ruido(w,P,4.2,7,seed);N2=np.roll(N,P//2,0);u=np.abs(np.arange(P)/P*2-1)[:,None];N=N*(1-u)+N2*u;fa=r.rand(len(linguas),3)*6.283;yy,xx=np.mgrid[0:h,0:w].astype(float);al=(h-1-yy)/h;o=vazio(w*n,h)
    fg=[(r.uniform(.2,.8),r.rand(),r.uniform(2,5),r.rand()*6.28) for _ in range(9)]
    for q in range(n):
        a=6.2832*q/n;F=np.full((h,w),-1.)
        for (x,H,l,k),(f1,f2,f3) in zip(linguas,fa):
            A=H*(.84+.16*math.sin(a*k+f1));c=(w-1)/2+x*w/2+al*(3.2*np.sin(a*k+f2-al*5.)+1.6*np.sin(a*2+f3-al*9.));z=np.clip(1-al/A,0,1);L=l*w/2*(z**.75)*(1-.35*np.exp(-al*14));F=np.maximum(F,np.where(z>0,(1-np.abs(xx-c)/np.maximum(.4,L))*(.35+.65*z),-1.))
        v=F*1.05*forte+(N[(yy.astype(int)+q*3)%P,xx.astype(int)]-.5)*.62*np.clip(al*2.2+.12,0,1);k=np.clip(v*len(FOGO)*1.15,-1,len(FOGO)-1).astype(int);m=(v>.05)&(xx>0)&(xx<w-1);im=vazio(w,h);im[m,:3]=FOGO[np.clip(k,0,len(FOGO)-1)[m]];im[m,3]=255
        for x,f,amp,g in fg:
            z=(q/n+f)%1;X_=int(w*x+amp*math.sin(z*7+g));Y_=int(h*(.62-z*.62))
            if 0<X_<w-1 and 0<=Y_<h:im[Y_,X_,:3]=FOGO[6 if z<.6 else 4];im[Y_,X_,3]=255
        cola(o,im,q*w,0)
    return o
# ---------- panos, ervas e vidros ----------
def clarao(w,h,n,seed,cor_,dens=.34):
    """o fogo dançando na laje: manchas de luz em pontilhado que crescem e somem, n quadros sem emenda"""
    A,B_=fbm(w,h,13,5,seed,2),fbm(w,h,9,4,seed+5,2);yy,xx=np.mgrid[0:h,0:w].astype(float);e=np.clip(1.15-np.hypot((xx-w/2)/(w/2),(yy-h*.2)/(h*.8)),0,1);L=[];q_=pal(cor_)
    for q in range(n):
        a=6.2832*q/n;v=(.5+.5*np.sin(a+A*14)*.7+.5*np.sin(a*2+B_*17)*.3)*e*dens*2;o=vazio(w,h)
        for k,c in enumerate(q_):z=v>(bay(h,w)*.62+.28+k*.16);o[z,:3]=c;o[z,3]=255
        L.append(o)
    return np.concatenate(L,1)
def cortina(w,h,p,seed,lado=1,laco=.60,ouro=OURO):
    """cortina pesada, presa por um laço do lado da parede; dobras compridas e barra dourada"""
    yy,xx=np.mgrid[0:h,0:w].astype(float);v=yy/(h-1);g=np.where(v<laco,1-.50*(v/laco)**1.7,.50+.30*np.clip((v-laco)/(1-laco),0,1)**.6)*(w-1);u=xx if lado>0 else w-1-xx;q=u/np.maximum(1,g);m=(q<=1)&(yy<h-1-2*np.abs(np.sin(q*9)));db=np.sin(q*13+seed+v*1.6)*.24+np.sin(q*29+seed)*.08+(ruido(w,h,4,34,seed)-.5)*.2;t=.54+db-.16*v-.14*(np.abs(v-laco)<.06)
    o=vazio(w,h);o[m]=tinta(np.clip(t,.04,.97),p,.12)[m];z=m&((q>.90)|(yy>h-6)&(yy<h-3));o[z]=tinta(np.clip(.45+db,.05,.9),ouro,.1)[z];z=m&(np.abs(yy-h*laco-(q-.5)*3)<1.7);o[z]=tinta(np.clip(.70+db*.6,.1,.98),ouro,0)[z];return contorna(o,'0b060c')
def ervas(w,h,seed,p,flor=None):
    """molho de erva de cabeça para baixo: barbante, talos que abrem e folhas na ponta"""
    o=vazio(w,h);r=random.Random(seed);c=w/2
    for j in range(7):o[j,int(c),:3]=CAR[6-j%3];o[j,int(c),3]=255
    F=[]
    for i in range(9):
        a=(i-4)/4.;x=c;l=h*(.72+.24*r.random())
        for j in range(int(l)):
            u=j/l;X=int(c+a*w*.40*u**1.3+math.sin(u*4+i)*.6);Y=6+j
            if Y<h-1 and 0<=X<w:
                o[Y,X,:3]=p[2 if i%2 else 1];o[Y,X,3]=255
                if u>.25 and j%3==i%3:F.append((X,Y,u,a))
    r.shuffle(F)
    for X,Y,u,a in F:
        q=flor if flor is not None and u>.55 else p;k=min(len(q)-1,int((.30+.55*r.random()-.12*a)*len(q)))
        s=1 if a>0 else -1 if a<0 else r.choice((-1,1))
        for dx,dy in ((0,0),(s,1),(2*s,2),(s,0),(-s,1)):
            if 0<=X+dx<w and 0<=Y+dy<h:o[Y+dy,X+dx,:3]=q[max(0,k-(dx!=s*dy))];o[Y+dy,X+dx,3]=255
    o[7:10,int(c)-2:int(c)+3,:3]=CAR[5];o[7:10,int(c)-2:int(c)+3,3]=255;return contorna(o,'0c0a0e')
def frasco(P,cor_,nivel,vidro='9cc8d0'):
    """vidro de alquimia: P = meia largura de cada linha, de cima para baixo; o líquido acende por dentro"""
    h=len(P);w=int(max(P)*2+3);o=vazio(w,h);c=w//2;q=rampa(cor_[0],cor_[1],5)
    for y,l in enumerate(P):
        for x in range(-int(l),int(l)+1):
            u=x/max(1,l);cr=pal('6a4a30')[0] if y<2 else (q[min(4,max(0,int(2.6-u*1.6+(y>h*.75)*1.2)))] if y>=nivel else pal('2c4658' if u>-.2 else '46687a')[0]);o[y,c+x,:3]=cr;o[y,c+x,3]=255
        if y>2 and l>1:o[y,c-int(l)+1,:3]=pal(vidro)[0] if y%5 else pal('e8fbff')[0]
    return contorna(o,'0c0c14')
FR=dict(bojo=(1,1,1,1,1,2,4,5,6,6,6,6,5,4),alto=(1,1,1,1,2,3,3,3,3,3,3,3,3,3,3),pote=(3,3,2,4,5,5,5,5,5,5,4),gota=(1,1,1,1,1,1,2,3,4,5,5,4))
# ---------- lá fora ----------
def pinheiro(h,seed,p,gordo=.30):
    """pinheiro à noite: andares de galho caído, cada um mais largo, com a lua na beira"""
    w=int(h*gordo*2)+8;o=vazio(w,h);r=random.Random(seed);c=w/2;y=3.
    for j in range(h-4,h):o[j,int(c)-1:int(c)+1,:3]=p[0];o[j,int(c)-1:int(c)+1,3]=255
    o[0:4,int(c),:3]=p[2];o[0:4,int(c),3]=255
    while y<h-3:
        L=(y/h)**.9*h*gordo*r.uniform(.72,1.08)+1.2
        for x in range(-int(L)-1,int(L)+2):
            u=abs(x)/(L+1);a=y+u*u*h*.045+u*2.2+r.random()*1.4;g=int(2+(1-u)*3.4)
            for j in range(-1,g):
                Y=int(a+j);X=int(c+x)
                if 0<=Y<h and 0<=X<w:o[Y,X,:3]=p[min(len(p)-1,max(0,(3 if j<0 and x>-L*.2 else 2 if j<1 else 1 if j<2 else 0)-(x<-L*.3)))];o[Y,X,3]=255
        y+=r.uniform(2.6,4.4)*(.7+y/h*.6)
    return o
def castelo():
    """castelo no morro do vale, com janelas acesas"""
    o=vazio(58,46);p=pal('081024 0c1732 16284e 7ea4cc')
    for x,w,y in ((4,8,20),(11,14,26),(24,10,12),(33,12,24),(44,7,17)):
        o[y:46,x:x+w,:3]=p[1];o[y:46,x:x+w,3]=255;o[y:46,x+w-2:x+w,:3]=p[2];o[y:46,x+w-1,:3]=p[3];o[y:46,x,:3]=p[0]
        if w<11: # torre: telhado em ponta
            for j in range(w+3):l=(j+1)*(w/2+1.4)/(w+3);a=int(round(x+w/2-l));b=int(round(x+w/2+l));o[y-w-3+j,a:b,:3]=p[0];o[y-w-3+j,b-1:b,:3]=p[3];o[y-w-3+j,a:b,3]=255
        else:
            for k in range(x,x+w,3):o[y-2:y,k:k+2,:3]=p[1];o[y-2:y,k:k+2,3]=255
    for x,y in ((7,27),(28,19),(17,33),(38,30),(47,24),(29,34)):o[y:y+3,x:x+2,:3]=pal('f0a848')[0];o[y:y+2,x:x+2,:3]=pal('ffdc88')[0]
    return o
def vale(c):
    """o que se vê pela janela, em seis planos. A câmera anda e cada um fica um pouco para trás; a posição vale para a casa vista do meio da sala"""
    w=512;de=lambda x,f:x+130-121*(1-f);yy,xx=np.mgrid[0:98,0:w].astype(float);lx=de(199,.86);ly=30.;d=np.hypot(xx-lx,yy-ly)
    s=tinta(np.clip(.10+.66*(yy/72)**1.15+.40*np.exp(-d/21)+(fbm(w,98,120,10,11,3,True)-.5)*.14,0,.99),NOITE,.5);r=random.Random(5)
    for _ in range(74):
        x,y=r.randrange(w),r.randrange(60)
        if abs(x-lx)>18 or abs(y-ly)>18:
            s[y,x,:3]=pal(r.choice(('86abc2','b8d2d4','eef6f0')))[0]
            if r.random()<.14 and 0<y and 0<x<w-1:s[y-1:y+2,x,:3]=pal('86abc2')[0];s[y,x-1:x+2,:3]=pal('86abc2')[0];s[y,x,:3]=pal('fbfff4')[0]
    q=d<9.6;t=.80-((xx-lx)*.020+(yy-ly)*.022)-.34*(fbm(w,98,6,6,13,2)>.60);s[q]=tinta(np.clip(t,.05,.99),pal('8fa6b4 b4c4c4 d6dccc f0eedc fdfbec'),.15)[q];c.camada('ceu',s,.86,-106)
    c.camada('nuvens',listras(w,46,17,pal('263c70 3c5a8e 6488b0'),9,(60,170),(2,4)),.87,-98,4.5)
    c.camada('longe',serra(w,44,31,pal('182650 203266 2c457e 3b5992 5274aa'),.92,118,90,neve=pal('46669a 7090ba a2c0d8 d4e8f0'),neve_em=.46,pe=('3a5a8e',.74)),.89,-70)
    c.nevoa(.9,-50,26,'6c94bc',.34,5,3)
    # morro do meio: a crista fica escura atrás do nome do Alquimista; o castelo, à direita dele
    p=pal('0d1a36 12233f 182e4c 213d5e');f=.93;x=np.arange(w);a=lerp([(0,34),(de(110,f),30),(de(140,f),33),(de(162,f),34),(de(184,f),46),(de(236,f),47),(de(258,f),38),(de(300,f),32),(w,34)],x)+(linha(w,26,19,3,True)-.5)*6;h=94;o=vazio(w,h);yy=np.arange(h)[:,None];m=yy>=h-a;o[m]=tinta(np.clip(.52-(yy-(h-a))/70.+(fbm(w,h,20,7,21,3,True)-.5)*.7,.02,.98),p,.2)[m];base(o,castelo(),de(151,f),h-28)
    for i in range(170):
        X=r.randrange(w);z=r.random();H=r.randrange(6,13);b=int(h-a[X]+2+z*z*30);t=pinheiro(H,i,p[:3] if z<.5 else p,.24);base(o,t,X,b+2)
    c.camada('meio',o,f,-102);c.nevoa(.94,-34,20,'4a709c',.30,-4,7)
    p=pal('060c1a 0a1526 10213a 1b3652');f=.965;o=vazio(w,84)
    for i,(x,H) in enumerate(((112,60),(127,66),(139,38),(150,20),(165,22),(184,27),(199,20),(214,25),(231,22),(246,30),(259,42),(271,60),(286,74),(98,60),(304,66),(-20,60),(20,70),(60,66),(340,60),(370,66))):base(o,pinheiro(H,71+i,p,.27),de(x,f),84,True)
    c.faixa('mata',o,f,-92,[80,4,3.2,4,8],32)
# ---------- a sala ----------
def forro(p):
    """teto visto de baixo: tábuas que abrem para a frente, caibros e duas toras atravessadas. Só aparece inteiro com o celular em pé"""
    H=HOR-98;x,y=grade(H,-HOR);s=(90-y)/188.;t,_,_=tabuas(x,y,s,501,(12,22),(50,110),2.0,.16,.22);k=np.clip(1-(-98-y)/360.,.6,1);p[:H]=tinta(np.clip(t*.92,.02,.98),NOG,.12);multiplica(p[:H],np.ones((H,W),bool),np.floor(k*14)/14)
    for i,x0 in enumerate((-230,-150,-62,20,104,186,262,344,424,505,590,672,752)):a=lambda y:256+(x0-256)*(90-y)/188.+3*math.sin(y*.05+i);tora(p,[(a(-96),-96,5),(a(-150),-150,6.2),(a(-205),-205,7.4),(a(-270),-270,9)],NOG[:8],503+i*3)
    for y0,r0,sd in ((-146,9.5,551),(-206,13,561)):tora(p,[(-280,y0+3,r0),(-120,y0-2,r0*1.05),(60,y0+3,r0),(256,y0-3,r0*1.08),(450,y0+2,r0),(620,y0-2,r0*1.05),(790,y0+3,r0)],CAR[:8],sd,casca=.7)
def parede(p):
    """pedra embaixo, reboco escuro em cima, caído aqui e ali"""
    x,y=grade(ALT,-HOR);a=alvenaria(np.ones((ALT,W),bool),601,PED,(10,16),(16,36),.2,2.6,0,0);n=fbm(W,ALT,46,30,603,4)-.5;b=(y<-18+n*40)&~((fbm(W,ALT,60,40,605,3)>.67)&(y>-100));t=.46+(fbm(W,ALT,90,60,607,3)-.5)*.80+(fbm(W,ALT,10,5,609,2)-.5)*.26
    a[b]=tinta(np.clip(t,.03,.97),REB,.12)[b];e=b&~np.roll(b,-1,0);a[e,:3]=REB[5];z=~b&(np.roll(b,1,0)|np.roll(b,2,0)|np.roll(b,3,0));multiplica(a,z,.55);trinca(a,611,REB,34,b,(10,34));p[a[...,3]>0]=a[a[...,3]>0];p[~pe_parede(np.ones((ALT,W),bool),613,4,3)]=0
def janela(p):
    """vão largo em arco abatido, com a moldura e os montantes em galho torto; o vão fica furado e o vale aparece atrás"""
    cx,l,mola,arc,pei=JAN;x,y=grade(ALT,-HOR);v=(np.abs(x-cx)<l)&(y<pei)&(((x-cx)/l)**2+(np.minimum(0,y-mola)/arc)**2<1);v=espessura(p,v,621,6,.34,.62);p[v]=0
    E=[(cx-l-1,pei+3,5),(cx-l-1,mola+14,4.6),(cx-l,mola,4.6)]+[(cx-l*math.cos(a),mola-arc*math.sin(a),4.6) for a in (.45,.85,1.25,1.57,1.89,2.29,2.69)]+[(cx+l,mola,4.6),(cx+l+1,mola+14,4.6),(cx+l+1,pei+3,5)];tora(p,E,CAR,623)
    for i,(X,d) in enumerate(((cx-29,-1),(cx+27,1))): # montante que se abre em dois galhos no arco
        tora(p,[(X,pei,2.4),(X+d*1.5,-40,2.),(X,mola-2,2.2)],CAR,625+i,sombra_=False)
        tora(p,[(X,mola-1,2.),(X+d*8,mola-11,1.7),(X+d*20,mola-19,1.4)],CAR,629+i*2,sombra_=False);tora(p,[(X,mola-1,2.),(X-d*2,mola-14,1.6),(X-d*1,mola-27,1.4)],CAR,633+i,sombra_=False)
    tora(p,[(cx-l,mola+1,1.6),(cx-29,mola-1,1.5),(cx+27,mola,1.5),(cx+l,mola+1,1.6)],CAR,635,sombra_=False);contraluz(p,p[...,3]==0,'8fb4e4',.62,1.4)
    q=alvenaria(np.ones((9,l*2+22),bool),637,PED,(9,10),(22,46),.2,1.2);q=gasta(q,639,(8,20));multiplica(q,np.arange(9)[:,None]+q[...,0]*0>5,.7);q[:2,:,:3]=np.clip(q[:2,:,:3]*1.2+14,0,255).astype(np.uint8);na_parede(p,contorna(q,'0b080e'),cx-l-12+M,pei-1+HOR,0,5,.45)
def lareira(p):
    """a peça grande da sala: boca de pedra, cornija de carvalho e a coifa que sobe até o telhado, com o crânio do dragão"""
    x,y=grade(ALT,-HOR);m=forma(W,ALT,MP([(362,-56),(454,-56),(449,-76),(437,-104),(432,-150),(434,-262),(382,-262),(384,-150),(379,-104),(367,-76)]),641,3,14);a=alvenaria(m,643,PED,(9,15),(13,30),.22,3.2);projeta(p,m,7,8,.42,7);cola(p,a,0,0);b=m&~nd.binary_erosion(m);p[b,:3]=PED[0]
    m=forma(W,ALT,MP([(366,-54),(450,-54),(449,-20),(452,8),(364,8),(367,-20)]),645,2,12);a=alvenaria(m,647,PED,(8,13),(10,20),.22,2.6);projeta(p,m,6,3,.45,5);cola(p,a,0,0);b=m&~nd.binary_erosion(m);p[b,:3]=PED[0]
    v,f=arco(408,25,-26,-45,9,W,ALT);aduelas(p,v,f,PED,649,8,10);d=np.hypot((x-408)/27.,(y+2)/44.);g=tinta(np.clip(.95-d*.80+(fbm(W,ALT,6,5,651,2)-.5)*.35,.02,.99),pal('0a0509 1a0a0c 35100e 5e1c10 943012 cc5418'),.5);p[v]=g[v];z=v&(y>6);p[z,:3]=PED[1]
    for s in (-1,1):tora(p,[(408+s*42,-58,4.6),(408+s*41,-48,4.2),(408+s*36,-41,3)],CAR,653+s,casca=.35) # mísulas
    q=vazio(124,10);k=np.ones((9,122),bool);k=quebra(np.pad(k,3),657,1.6,9)[3:-3,3:-3];yy=np.arange(9)[:,None];t=.60+.30*(yy<2)-.30*(yy>6)+(fbm(122,9,26,2.2,659,3)-.5)*.6;q[:9,:122][k]=tinta(np.clip(t,.05,.98),CAR,.12)[k];na_parede(p,contorna(gasta(q,661,(9,22)),'0c070a'),346+M,-59+HOR,3,6,.42)
    a=recorta(cranio());na_parede(p,a,409-a.shape[1]//2+M,-53-a.shape[0]+HOR,5,6,.40)
    for i,(xx,yy,c_,r) in enumerate(((397,4,30,4),(414,5,34,4.4),(406,-1,32,3.6))):tora(p,[(xx-c_/2,yy,r),(xx,yy-1.5,r),(xx+c_/2,yy+.5,r)],pal('0b0607 170c0b 2a1410 47200f 7a3410 c25a18'),663+i,sombra_=False)
def forja(p):
    """fornalha de pedra com a coifa de ferro batido e a chaminé; o fole e o monte de carvão do lado"""
    m=forma(W,ALT,MP([(-42,-22),(38,-22),(42,-6),(41,10),(-46,10),(-46,-8)]),671,2,12);projeta(p,m,6,3,.45,5);cola(p,alvenaria(m,673,PED,(8,13),(12,24),.24,2.6),0,0);b=m&~nd.binary_erosion(m);p[b,:3]=PED[0]
    m=forma(W,ALT,MP([(-19,-98),(13,-98),(12,-180),(14,-262),(-20,-262),(-18,-180)]),675,2,14);projeta(p,m,7,4,.45,7);cola(p,alvenaria(m,677,PED,(9,14),(11,20),.22,2.6),0,0)
    m=forma(W,ALT,MP([(-50,-54),(46,-54),(43,-60),(30,-78),(16,-101),(-22,-101),(-36,-78),(-47,-60)]),679,1.6,14);x,y=grade(ALT,-HOR);t=.46-.0045*(x+2)+(fbm(W,ALT,14,12,681,3)-.5)*.55+(ruido(W,ALT,5,4,683)-.5)*.16-.14*np.clip((-60-y)/40,0,1);t=np.where(y>-59,t+.20,t);ch=np.abs((x+2)/(1+np.clip((-54-y)/90,0,1)*-.9))
    for q in (17,36):t=np.where(np.abs(ch-q)<.9,t-.24,t);t=np.where((np.abs(ch-q-3)<1.2)&((y%9)<2.2),t+.26,t) # emendas com rebite
    projeta(p,m,5,9,.40,7);p[m]=tinta(np.clip(t,.04,.97),FER,.14)[m];p[m&~nd.binary_erosion(m),:3]=FER[0];g=forma(W,ALT,MP([(-34,-20),(-22,-27),(-4,-29),(16,-27),(30,-20),(30,-17),(-34,-17)]),685,2,6);t=.35+(ruido(W,ALT,3.4,3,687)-.5)*1.3;p[g]=tinta(np.clip(t,.02,.98),pal('12090c 2c0f0e 641a10 b03a12 f07a1c ffc850'),.2)[g]
def escada(p):
    """sobe para a direita até o andar de cima; embaixo dela, no escuro, a adega"""
    x,y=grade(ALT,-HOR);m=(x>522)&(x<668)&(y<6)&(y>-(x-522)*.86-4);t,_,_=tabuas(x*1.7,y*.4,np.ones_like(x),691,(12,19),(200,300),1.2,.12,.2);projeta(p,m,-6,3,.5,5);p[m]=tinta(np.clip(t*.62,.03,.7),NOG,.12)[m]
    v,f=arco(606,27,-24,-52,8,W,ALT);p[v]=PED[0][[0,1,2]].tolist()+[255];z=nd.binary_dilation(v,iterations=3)&~v&m;p[z]=tinta(np.clip(.55+(ruido(W,ALT,5,9,693)-.5)*.5,0,.99),CAR,.1)[z]
    for i in range(13): # degraus
        a,b=522+i*11,-(i+1)*9.4
        d=vazio(20,12);t=.62+(fbm(20,12,9,2,695+i,2)-.5)*.6;t[:2]+=.24;t[5:]-=.34;d[:5]=tinta(np.clip(t,.05,.98),CAR,.1)[:5];d[5:,3:16]=tinta(np.clip(t-.12,.05,.6),NOG,.1)[5:,3:16];cola(p,contorna(d,'0c070a')[:12],a-4+M,int(b)-1+HOR)
    for i in range(0,13,2):a,b=527+i*11,-(i+1)*9.4;tora(p,[(a,b,1.6),(a+.5,b-12,1.3),(a,b-24,1.6)],CAR,697+i,sombra_=False)
    tora(p,[(520,-34,2.8),(566,-74,2.5),(610,-110,2.8),(664,-158,2.8)],CAR,711);g=forma(W,ALT,MP([(622,-100),(690,-100),(712,-152),(640,-156)]),713,2,12);q=tinta(np.clip(.95-np.hypot((x-664)/52.,(y+118)/44.)*.8+(fbm(W,ALT,9,8,715,2)-.5)*.3,.02,.99),pal('1a0e10 3a1f18 6a3c22 a86a32 e0a450 f8d488'),.4);p[g]=q[g]
    for i in range(3):tora(p,[(622+i*2,-98-i*17,3),(660,-97-i*18,3),(694+i*8,-98-i*17,3)],CAR,717+i) if i!=1 else None
def porta(p):
    """porta de carvalho em arco, com ferragem batida: a saída para o vale"""
    x,y=grade(ALT,-HOR);v,f=arco(-158,27,-50,-78,7,W,ALT);aduelas(p,v,f,PED,731,10,12);t,_,_=tabuas(x*1.5,y*.3,np.ones_like(x),733,(12,18),(300,400),1.0,.14,.24);p[v]=tinta(np.clip(t*.80-.16*(np.abs(x+158)>23),.04,.9),CAR,.12)[v]
    for y0 in (-58,-34,-12):
        z=v&(np.abs(y-y0-1.5*np.sin(x*.16))<2.3*np.clip((-132-x)/40.+.2,.25,1));p[z]=tinta(np.clip(.52+.2*(y<y0)-.25*(y>y0+1)+(ruido(W,ALT,4,3,735)-.5)*.3,.05,.95),FER,.1)[z]
    z=np.abs(np.hypot(x+141,y+28)-4)<1.1;p[z&v,:3]=OURO[3]
def toras(p):
    """pilares, mãos-francesas e o frechal: troncos inteiros, cada um com a sua curva"""
    B=lambda L,s,**k:tora(p,L,TOR,s,**{'casca':.6,**k})
    B([(-280,-97,8),(-190,-99,8.4),(-100,-96,8)],741);B([(-110,-98,8.2),(0,-95,8),(118,-98,8.4)],743);B([(106,-97,8.2),(200,-100,8.6),(300,-97,8)],745);B([(284,-98,8),(400,-95,8),(520,-98,8.4)],747);B([(506,-97,8.4),(640,-99,8),(790,-96,8.4)],749)
def pilares(p):
    B=lambda L,s,**k:tora(p,L,TOR,s,**{'casca':.6,**k});F=pal('0d0a0e 1f1c24 3a3840 66666c 9a9c9c')
    for x,s,mf in ((-104,751,(-1,1)),(112,761,(-1,)),(292,771,()),(512,781,(-1,)),(700,791,(-1,1)),(-222,797,(1,))):
        for k in mf:B([(x+k*3,-52,4.2),(x+k*9,-74,4.4),(x+k*24,-90,4),(x+k*36,-97,3.4)],s+k)
        B([(x-1,8,10.5),(x,-2,8.4),(x+1.5,-40,7.4),(x-.5,-76,7.2),(x+.5,-104,8)],s)
        for y0 in (-30,-84): # cinta de ferro
            for d in range(-8,9):
                X_=int(x+d)+M;Y_=int(y0+HOR+(d*d)*.03);k=p[Y_-2:Y_+3,X_,3]>0;c_=F[np.clip(np.array([3,4,3,2,0])-(d>3)-(d<-6),0,4)];p[Y_-2:Y_+3,X_,:3][k]=c_[k]
def coisas(p,c):
    """o que está pendurado e encostado: em cada canto, a história de um morador"""
    e=espada();E=vazio(W,ALT)
    for g in (38,142):a=deita(e,g);na_parede(p,a,78-a.shape[1]//2+M,-73-a.shape[0]//2+HOR,3,4,.5)
    na_parede(p,brasao(33,37,811),78-17+M,-92+HOR,4,5,.42)
    # mapa da caça, com a rota em vermelho e a adaga que prende
    w,h=50,36;m=quebra(np.pad(np.ones((h-4,w-4),bool),5),821,2.4,6)[3:-3,3:-3];t=.62+(fbm(w,h,12,9,823,3)-.5)*.55-.20*(np.arange(w)/w);a=vazio(w,h);a[m]=tinta(np.clip(t,.05,.95),pal('221511 3a271c 553d29 6f5338 886a48 9e805a'),.14)[m];L=np.abs(fbm(w,h,16,12,825,2)-.5)<.026;a[L&m,:3]=pal('2c1a12')[0];r=random.Random(7)
    for X_,Y_ in ((10,10),(15,12),(12,15),(33,24),(38,22)):
        for j in range(5):a[Y_+j,X_-j//2:X_+j//2+1,:3]=pal('2c1a12')[0]
    for i in range(0,30):
        X_=8+i;Y_=int(26-9*math.sin(i*.13)+.12*i)
        if i%3<2:a[Y_:Y_+2,X_,:3]=pal('b01c14')[0]
    for i in range(-3,4):a[min(h-3,max(2,22+i)),38+i,:3]=pal('b82a1c')[0];a[min(h-3,max(2,22+i)),38-i,:3]=pal('b82a1c')[0]
    na_parede(p,deita(contorna(a,'140c0c'),3),455+M,-92+HOR,3,4,.5)
    tora(p,[(495,8,1.7),(497,-12,1.6),(500,-37,1.5)],CAR,831);a=vazio(23,17);yy,xx=np.mgrid[0:17,0:23].astype(float);X=np.abs(xx-11);m=(X>1)&(X<10.5-.05*(yy-8)**2)&(np.abs(yy-8)<2.2+X*.62);tt=.52+.30*(X>8)-.02*(xx-11)-.03*(yy-8)+(ruido(23,17,4,3,833)-.5)*.3;a[m]=tinta(np.clip(tt,.05,.98),FER,.1)[m];na_parede(p,deita(contorna(a,'0b0810'),-6),487+M,-40+HOR,2,3,.5)
    P=lambda a,x,dy:base(p,a,x+M,HOR+dy)
    pb=lambda a:troca(a,CAR,.02,.92)
    for a,x,dy in ((peca('ctBarrel'),-84,7),(pb(peca('ctCrate')),-60,8),(peca('ctLogs'),-196,8),(peca('ctLogs'),-214,9),(vira(peca('ctLogs')),-205,-7),(peca('ctUrn'),272,8),(peca('ctBarrel'),597,7),(peca('ctBarrel'),621,8),(peca('ctTall'),735,7),(peca('ctChest'),672,9),(peca('ctPitcher2'),692,9),(peca('ctCrate'),757,9)):P(a,x,dy)
    for x,a in ((252,frasco(FR['alto'],('123a5a','58c8ff'),6)),(262,frasco(FR['bojo'],('4a1450','e070f0'),7)),(273,frasco(FR['pote'],('5a3a08','ffc040'),5)),(243,frasco(FR['gota'],('0c4a30','70f0a0'),6))):c.acesa(a,x,-16)
def porao(H,x,y):
    """a adega embaixo do assoalho, para quem joga com o celular em pé: arcos de pedra, barris deitados e caixas, tudo na penumbra"""
    o=alvenaria(np.ones((H,W),bool),881,PED[:7],(9,14),(14,28),.24,3.,0,.02);v=np.zeros((H,W),bool);r=random.Random(883)
    for i,cx in enumerate(range(-226,800,122)):
        cx+=r.randrange(-7,8);l=46+r.randrange(-4,6);u=((x-cx)/l)**2+(np.minimum(0,y-262)/52.)**2;q=(u<1)&(y>205);e=(u<1.42)&~q&(np.abs(x-cx)<l*1.19);an=np.floor(np.arctan2(262-y,x-cx)*l/11.);tm=np.random.RandomState(885+i).rand(99)[np.abs(an.astype(int))%99];o[e]=tinta(np.clip(.52+(tm-.5)*.5-.5*((np.arctan2(262-y,x-cx)*l/11.)%1<.12)+(ruido(W,H,4,4,887)-.5)*.3,.03,.97),PED[1:7],.12)[e];v|=q
    f=alvenaria(np.ones((H,W),bool),889,PED[:5],(8,12),(12,24),.2,2.6);o[v]=(f[v]*[.62,.62,.62,1]).astype(np.uint8);z=v&~np.roll(v,5,1)|v&~np.roll(v,6,0);multiplica(o,z,.45);A=np.zeros((H,W),bool)
    G=[cresce(peca('ctBarrel'),q,891+i) for i,q in enumerate((1.5,1.25,1.0))]+[cresce(peca('ctCrate'),1.2,895),peca('ctPitcher'),peca('ctPitcher2')]
    for i,cx in enumerate(range(-226,800,122)): # em cada arco, um grupo diferente
        for k,dx,dy in (((0,-22,0),(1,12,3),(4,34,5)),((3,-20,0),(2,-20,-34),(0,20,2)),((1,-26,0),(1,4,2),(5,28,4),(2,-10,8)),((0,14,0),(4,-16,4),(5,-28,6)))[i%4]:base(o,vira(G[k]) if i%3==1 else G[k],cx+dx+M,332+dy+BARRA)
    fd=(np.floor(np.clip((y-312)/70.+(bay(H,W)-.5)*.2,0,.999)*7)/7)[...,None];tp=np.clip((y-170)/16.,.35,1)[...,None];o[...,:3]=(o[...,:3]*tp*(1-fd)+pal('0b070b')[0]*fd).astype(np.uint8);return o
def chao_():
    """assoalho largo e gasto, laje perto do fogo, o tapete grande e, embaixo, a ponta das tábuas sobre os barrotes"""
    H=PORAO+BARRA;x,y=grade(H,-BARRA);s=(y+400)/400.;t,i,bd=tabuas(x,y,s,851);g=np.clip(1-np.hypot((x-256)/330.,(y-84)/92.),0,1);t=t*(1-.30*g)+.60*.30*g+.05*g;o=tinta(np.clip(t,.03,.97),PISO,.12)
    # laje: soleira da lareira e da forja, com a pedra solta entrando na madeira
    k=lajes(W,H,21,PED[1:8],853,(.9,1.),.60,.7,1.0,.3,1.1);pd=forma(W,H,[(q+M,v+BARRA) for q,v in ((352,-6),(466,-6),(470,14),(452,33),(410,41),(368,34),(348,16))],855,5,15)|forma(W,H,[(q+M,v+BARRA) for q,v in ((-70,-6),(56,-6),(62,14),(40,34),(-6,41),(-52,34),(-76,14))],857,5,15);o[pd]=np.concatenate([(PED[1:8][k]*.74).astype(np.uint8),np.full((H,W,1),255,np.uint8)],2)[pd];e=pd&~nd.binary_erosion(pd,iterations=1);o[e,:3]=PED[0];z=nd.binary_dilation(pd,iterations=2)&~pd;multiplica(o,z,.62)
    # tapete
    X0,Y0,hw,hy=260,106,112,37;S=s/((Y0+400)/400.);a=(x-X0+(y-Y0)*.05)/(hw*S)+(fbm(W,H,26,18,861,2)-.5)*.05;b=(y-Y0)/hy+(fbm(W,H,34,60,863,3)-.5)*.24;A,B_=np.abs(a),np.abs(b);tp=(A<1)&(B_<1);tr=(fbm(W,H,30,16,865,3)-.5)*.86;lu=.55+tr*.6+.05*((y.astype(int)%2)*2-1)+(ruido(W,H,3,2,867)-.5)*.16
    R_=np.hypot(a*1.62,b);an=np.arctan2(b,a*1.62);q=((an*8/6.2832+.5)%1-.5)*6.2832/8*R_;sol=(R_<.14)|(np.abs(R_-.215)<.022)|((R_>.25)&(R_<.50)&(np.abs(q)<.070*(1-(R_-.25)/.25)))|(np.abs(R_-.56)<.026)|(np.abs(R_-.635)<.012);canto=np.abs(np.hypot((A-.86)*1.62,B_-.72)-.40);can=(A<.86)&(B_<.72)&((canto<.028)|(np.hypot((A-.86)*1.62,B_-.72)<.15))
    los=(np.abs((a*9+.5)%1-.5)*1.3+np.abs((b*3.4+.5)%1-.5)<.15)&(A<.82)&(B_<.66)&(R_>.70)&(canto>.06);fx=(np.abs(A-.86)<.010)|(np.abs(B_-.72)<.026);orla=(A>.86)|(B_>.72);zz=np.where(B_>.72,np.abs((B_-.72)/.28-.26-.5*np.abs(((a*19)%1)*2-1))<.13,np.abs((A-.86)/.14-.26-.5*np.abs(((b*5.5)%1)*2-1))<.13)&orla
    T=np.where(orla[...,None],tinta(np.clip(lu,.05,.95),MARE,.10),tinta(np.clip(lu-.02,.05,.95),VINHO,.10));z=(sol|can|los|fx|zz)&(tr<.22);T[z]=tinta(np.clip(lu*.80+.10,.05,.74),OURO,.10)[z];puido=(tr>.27)&(ruido(W,H,3,2,868)>.45);T[puido&tp]=tinta(np.clip(lu,.1,.9),pal('4a2a30 62383a 7a4c46 926a58'),.12)[puido&tp]
    multiplica(o,np.roll(np.roll(tp,3,0),2,1)&~tp,.55);r=random.Random(869)
    for y0 in range(int(Y0-hy)+BARRA,int(Y0+hy)+BARRA): # franja
        q=np.where(tp[y0])[0]
        if len(q) and y0%2==0:
            for sd,x0 in ((-1,q[0]),(1,q[-1])):
                for j in range(r.randrange(3,7)):o[y0+(j>3),x0+sd*j,:3]=pal('8a7050' if j<3 else '6a5440')[0]
    o[tp]=T[tp];e=tp&~nd.binary_erosion(tp);o[e,:3]=pal('120c12')[0]
    # a frente do assoalho: ponta de tábua, barrote e a pedra do alicerce
    r=np.random.RandomState(871);L=(163+r.rand(400)*5)[np.minimum(399,i[BARRA+163])][None];z=y>=L;o[z]=porao(H,x,y)[z]
    for q in range(-250,776,61):
        X_=q+r.randint(-6,7);d=np.hypot(x-X_,(y-181)*1.05);k=d<9.5;an=.45+.18*np.cos(d*2.1)+(ruido(W,H,4,4,875)-.5)*.3-.25*(d>8.2);o[k]=tinta(np.clip(an,.04,.95),NOG,.1)[k];o[(d>=9.5)&(d<10.8),:3]=NOG[0]
    z=(y>=L)&(y<L+6);tt=.50+.20*(y<L+1.4)+(ruido(W,H,3,3,877)-.5)*.5-.28*(bd<1.2);o[z]=tinta(np.clip(tt,.04,.95),CAR[:7],.12)[z];z=(y>=L+6)&(y<L+10);multiplica(o,z,.5);o[y<-3]=0;return o,tp
def luar(x,y):
    """0 a 1: os três vidros da janela deitados no chão, para a esquerda"""
    v=np.zeros(x.shape);
    for a,b in ((126,168),(178,224),(234,276)):u=x+(y-4)*.52;v=np.maximum(v,np.clip(np.minimum(u-a,b-u)/3.,0,1))
    return v*np.clip((y-2)/8.,0,1)*np.clip((104-y)/40.,0,1)
def fole(n=8):
    """fole de couro que enche e esvazia"""
    L=[]
    for q in range(n):
        k=.5+.5*math.cos(6.2832*q/n);o=vazio(40,34);h=9+k*11;yy,xx=np.mgrid[0:34,0:40].astype(float);u=xx/30.;a=h*np.sqrt(np.clip(1-(1-np.clip(u,0,1))**2,0,1))*np.where(xx<31,1,0)*np.clip((34-xx)/9.,0,1)**.4;m=(np.abs(yy-24+a*.42)<a*.55)&(xx<31)&(xx>1);t=.50+.26*np.cos((yy-24+a*.42)/np.maximum(1,a)*13)-.1*u;o[m]=tinta(np.clip(t,.05,.95),pal('1a0c0c 34180f 562a18 7c4224 a4623a'),.1)[m]
        for s in (0,1):y0=24-a*(.42+.55*(1 if s==0 else -1));z=(np.abs(yy-y0)<1.4)&(xx<33)&(xx>0);o[z]=tinta(np.clip(.6-.2*s+(ruido(40,34,9,2,3)-.5)*.3,.05,.95),CAR,0)[z]
        z=(xx>=30)&(np.abs(yy-24+a*.0-2)<1.6);o[z,:3]=FER[4];o[z,3]=255;L.append(contorna(o,'0c070a'))
    return np.concatenate(L,1)
def circulo(n=10,R=15):
    """círculo de magia que gira: oito voltas iguais, então um oitavo de giro já fecha o ciclo"""
    L=[];w=R*2+5
    for q in range(n):
        a0=q/n*math.pi/4;o=vazio(w,w);yy,xx=np.mgrid[0:w,0:w].astype(float);X=xx-R-2;Y=yy-R-2;d=np.hypot(X,Y);a=np.arctan2(Y,X)+a0;m=np.abs(d-R)<.62;o[m,:3]=pal('b48cf4')[0];o[m,3]=255;m=np.abs(d-R*.74)<.5;o[m,:3]=pal('7a4ed0')[0];o[m,3]=255
        s=np.minimum(np.abs(np.abs((X*math.cos(a0)-Y*math.sin(a0)))-R*.50),np.abs(np.abs(X*math.sin(a0)+Y*math.cos(a0))-R*.50));m=(s<.5)&(d<R*.72);o[m,:3]=pal('8c60e0')[0];o[m,3]=255;m=(np.abs(d-R*.87)<1.2)&(np.cos(a*8)>.80);o[m,:3]=pal('e6d4ff')[0];o[m,3]=255;m=d<1.6;o[m,:3]=pal('f4ecff')[0];o[m,3]=255;L.append(o)
    return np.concatenate(L,1)
def gato(n=12):
    """gato sentado de costas no peitoril, olhando a lua. Devolve o corpo e o rabo, que pende e balança (n quadros)"""
    G=pal('07060c 100e18 1e1f30 3c4668 8cacd6');o=vazio(21,25);yy,xx=np.mgrid[0:25,0:21].astype(float);X=xx-10;c=lambda x,y,rx,ry:((xx-x)/rx)**2+((yy-y)/ry)**2<1
    m=c(10,18.5,8.2,7.4)|c(10,12,5.6,5.)|c(10,7.4,5.8,4.5)
    for s in (-1,1):m|=(np.abs(X-s*3.8)<2.3*np.clip((yy-.2)/5,0,1))&(yy<6.5)
    o[m]=G[1].tolist()+[255];i=nd.binary_erosion(m);o[m&~i,:3]=G[0];z=m&~np.roll(m,1,0)&(yy<14)|m&~np.roll(m,-1,1);o[z,:3]=G[4];z=i&(np.roll(m&~np.roll(m,-1,1),-1,1));o[z,:3]=G[3];z=i&c(12,18,4,5);o[z,:3]=G[2];L=[]
    for q in range(n):
        a=6.2832*q/n;t=vazio(26,20)
        for j in range(34):u=j/33.;x=13+3*math.sin(u*2.2)+u*u*7*math.sin(a-u*1.6)-2*u;y=1+u*15-3.4*max(0,u-.72)/.28;r=1.7-.5*u;y0,x0=np.mgrid[0:20,0:26];k=(x0-x)**2+(y0-y)**2<r*r;t[k]=G[1].tolist()+[255]
        k=t[...,3]>0;e=k&~np.roll(k,1,1);t[e,:3]=G[3];L.append(contorna(t,'0a0810'))
    return o,np.concatenate(L,1)
def runa(k,cor_):
    """letra de luz de 5 x 7 px"""
    D=(('..X..','.X.X.','X...X','..X..','..X..','.X.X.','X...X'),('X...X','X..X.','X.X..','XX...','X.X..','X..X.','X...X'),('..X..','..XX.','..X.X','..XX.','.XX..','X.X..','..X..'),('.XXX.','X...X','..X..','.XXX.','..X..','X...X','.XXX.'),('X....','XX...','X.X.X','X..XX','X...X','X...X','X...X'))[k];o=vazio(7,9)
    for y,l in enumerate(D):
        for x,q in enumerate(l):
            if q=='X':o[y+1,x+1,:3]=pal(cor_)[0];o[y+1,x+1,3]=255
    return o
def lampiao_(h,seed=0):
    """lampião de ferro na corrente: balança e leva a luz junto"""
    k=corrente(h,pal('0b0a10 2a2830 585660 9a989c'));l=peca('pn_lamp')[13:42,25:41];o=vazio(18,h+28);base(o,k,9,h+2);cola(o,l,1,h-1);return o,[2,o.shape[0],3.4+seed*.3,5,0],[9,h+17,52,'#ffb450']
def cadeira(B):
    """cadeira de espaldar alto vista de trás, com a manta jogada: silhueta do primeiro plano"""
    o=vazio(64,92);T=lambda L,s,**k:tubo(o,curva(L),B[1:],s,**{'casca':.5,**k})
    for y,r in ((22,3.6),(38,2.6),(52,2.6)):T([(12,y+2,r),(32,y-4,r+.8),(52,y+2,r)],931+y)
    for x in (22,32,42):T([(x,22,1.8),(x+.5,40,1.5),(x,64,1.8)],941+x)
    for x in (10,54):T([(x,92,3.6),(x,60,3.4),(x+(1 if x<30 else -1)*-1,14,3.2)],951+x);T([(x+(1 if x<30 else -1)*-1,12,4.2),(x+(1 if x<30 else -1)*-1,7,3.6)],953+x)
    T([(6,66,4.6),(32,64,5),(58,66,4.6)],961);m=forma(64,92,[(26,13),(52,15),(55,40),(52,62),(44,56),(36,64),(27,50)],963,1.2,7);yy,xx=np.mgrid[0:92,0:64].astype(float);tt=.42+.22*np.sin(xx*.55+yy*.05)+(fbm(64,92,7,12,965,2)-.5)*.4;o[m]=tinta(np.clip(tt,.05,.95),pal('0c060a 170a10 241018 341822'),.12)[m];return recorte_de_sol(recorta(o),'9a5228',(-1,-1),.75,2)
def primeiro_plano(c):
    """na frente de tudo, nos cantos: barril, jarro, cadeira e pilar em silhueta, com o fio de luz do fogo. Nada disso passa da linha dos pés"""
    B=pal('060408 0b070b 130c10 1e1316 2e1d1c 442a22')
    g=c.grupo(1.16,0,True);de=lambda x:x+150.8-1.4
    def sil(a,f,s,d=1,fim=.80):return recorte_de_sol(troca(cresce(a,f,s),B,.02,fim),'9a5228',(d,-1),.75,2)
    b=sil(peca('ctBarrel'),2.0,911);k=cadeira(B);j=sil(peca('ctPitcher'),1.5,915)
    for a,X_,y_ in ((b,-34,214),(j,2,206),(k,560,216),(b,622,214)):g.poe(a,de(X_),y_)
    for X_,s in ((-172,921),(690,923)):
        a=vazio(44,480);tubo(a,curva([(22,478,17),(22,440,14),(23,300,12.5),(21,150,12),(22,2,13)]),B,s,casca=.7);g.poe(recorta(a),de(X_),214)
    c.solta('poeira',34,['ffe9b0','f0c878','fff6d8'],-96,140)
def casa():
    c=Dg('casa','0d090e','0b070b',(.49,.42,.50));c.LZ=[];c.terra,tp=chao_();vale(c);p=vazio(W,ALT);parede(p);toras(p);forro(p);janela(p);porta(p);forja(p);escada(p)
    # canto da Encantadora: nicho de pano escuro
    n=forma(W,ALT,MP([(300,-90),(366,-90),(368,-40),(366,6),(301,6),(299,-40)]),931,1.5,14);x,y=grade(ALT,-HOR);t=.30+(np.sin((x-300)*.42+np.sin(y*.05))*.10)+(fbm(W,ALT,16,40,933,2)-.5)*.30-.12*(np.abs(x-333)<16);p[n]=tinta(np.clip(t,.03,.8),VIO,.12)[n];tora(p,[(296,-91,2.2),(332,-92,1.9),(372,-90,2.2)],OURO,935)
    lareira(p);pilares(p);coisas(p,c);c.plano=p
    # fontes
    for q in ((-4,-28,120,'ff7430',.84,.9),(-4,18,130,'ff8438',.50,.46),(408,-16,150,'ff9038',.82,.95),(408,-66,70,'ff9c48',.42,.8),(408,40,210,'ff9c4c',.46,.50),(201,-44,130,'5c86e4',.46,.8),(333,-74,58,'9a5cff',.85,.9),(336,14,70,'8a50f0',.25,.4),(262,-22,40,'58d8b0',.35,.8),(664,-120,90,'ffb860',.7,.9),(256,-190,330,'c8804c',.50,.6),(150,-122,104,'ffbe6c',.85,.9),(372,-122,104,'ffbe6c',.85,.9),(150,268,130,'ffa050',1.2,.8),(452,262,120,'ffa050',1.1,.8),(-90,268,120,'ffa050',1.0,.8)):c.fontes.append(q)
    LP=((32,14,0),(292,12,1),(512,13,0),(-124,16,1),(628,10,0))
    for X_,h,s in LP:c.fontes+=[(X_,-66,74,'ffbe6c',.72,.9),(X_,16,78,'ffb060',.34,.42)]
    # luz assada: chão com o luar dos vidros e a sombra da parede; parede com as pontas no escuro
    H=c.terra.shape[0];x,y=grade(H,-BARRA);L=campo(W,H,[(a,b,r,q,f*(.80 if b<170 else 1),z) for a,b,r,q,f,z in c.fontes],(.86,.76,.80),-M,-BARRA);L=np.where((y>165)[...,None],L*np.array([.62,.60,.64]),L);L+=luar(x,y)[...,None]*np.array([.30,.48,.80]);L*=(np.clip(.52+(y-1)/26.,.52,1)*np.clip(1.12-np.abs(x-256)/900.-np.where(y<166,np.clip((y-128)/150.,0,1)*.30,.28),.3,1))[...,None];ch=indexa(ilumina(c.terra,L),72);ch=aquieta(ch,58);ch[BARRA+176:]=aquieta(indexa(ch[BARRA+176:],34),44);c.terra=ch
    q=c.banha(p,-M,-HOR);x,y=grade(ALT,-HOR);k=np.clip(1-(np.abs(x-256)-300)/330.,.25,1)*np.clip(1-(-104-y)/460.,.62,1);k=np.floor((k+(bay(ALT,W)-.5)*.05)*16)/16;multiplica(q,q[...,3]>0,k);q=aquieta(indexa(q,112),40);a=HOR-112;q[:a]=indexa(aquieta(q[:a],256,3),40);cola(q,indexa(c.vivo,40),0,0);c.plano=q
    c.fixo('chao',ch,-M,-BARRA);c.fixo('plano',q,-M,-HOR)
    # ---------- o que se mexe ----------
    lit=lambda a,x,y:indexa(c.banha(a,int(x-a.shape[1]//2),int(y)),24)
    c.quadros([(fogo(50,46,12,5,((-.56,.46,.40,2),(-.26,.80,.42,1),(.06,1.0,.46,2),(.34,.72,.40,1),(.60,.44,.36,3))),12,408,6,11),(fogo(52,26,12,9,((-.60,.5,.36,1),(-.24,.85,.38,2),(.12,1.0,.40,1),(.48,.7,.38,3)),.95),12,-3,-20,11,3)])
    c.quadros([(clarao(236,66,8,943,'8c5634 a46a40',.35),8,404,92,9),(clarao(210,54,8,949,'7a4630 94583a',.35),8,4,84,8,3),(clarao(92,30,12,941,'a4623c b87848 cc9458',.30),12,409,39,11),(clarao(100,26,12,947,'8a4a2c a85e34 c47c44',.30),12,-6,37,10,5)])
    f=fole();c.quadros([(indexa(c.banha(f,-62,-34),20),8,-62,2,5)])
    g=c.grupo()
    for a,X_,y_,s in ((cortina(23,86,VINHO,3,1),121,-94,1),(cortina(22,92,VIO,5,1),307,-90,1),(cortina(20,92,VIO,9,-1),360,-90,-1)):a=lit(a,X_,y_);g.pendura(a,X_,y_,[14,a.shape[0],5.0,6,7])
    for a,X_,y_ in ((ervas(19,32,21,VERDE),243,-90),(ervas(15,25,27,VERDE,PIMENTA),259,-86),(ervas(17,28,23,VERDE,LILAS),273,-80)):a=lit(a,X_,y_);g.pendura(a,X_,y_,penduro(a,2.8,4,0))
    a,r=gato();base(c.plano,a,171+M,HOR-16);c.quadros([(r,12,174,1,6)]) # à direita do depot (depot.py), que fica no x 145
    c.quadros([(circulo(),10,333,-59,7)])
    for i,(X_,y_,k,cr) in enumerate(((313,-70,0,'d8b4ff'),(353,-76,1,'b48cf4'),(320,-56,2,'8ce0ff'),(349,-58,3,'e6c4ff'),(333,-93,4,'b48cf4'))):o=[];a=runa(k,cr);c.op('b',3,3.1+i*.6,i*.23,[['p',1,0,[[c.peca(a,None,[3,4,11,'#a060ff']),X_-3,y_-4]]]],2,4.3+i*.5)
    for X_,h,s in LP:a,pf,l=lampiao_(h,s);g.pendura(a,X_,-93,pf,luz=l)
    for X_,Y_,s in ((150,-142,1),(372,-142,0),(150,214,0),(452,208,1),(-90,214,0)):a,pf,l=lampiao_(10,s);g.pendura(a,X_,Y_,pf,luz=l)
    c.op('v',[[196,-22,34,5,'#7ce0a0',4,8,2],[226,-16,30,4,'#e08cf0',4,7,2],[-85,-24,44,7,'#a8b4bc',6,12,2]])
    c.op('l',[[408,-14,74,'#ff8a2a'],[409,-30,124,'#ff7a24',.8],[408,22,96,'#ff8030',.40],[406,40,168,'#ff7a28',.44],[-3,-28,56,'#ff7020'],[-2,-34,100,'#ff6a1c',.8],[-3,18,66,'#ff7828',.4],[-4,34,134,'#ff7024',.44],[333,-74,30,'#8a50ff'],[399,-82,7,'#ff7a20'],[417,-82,7,'#ff7a20'],[262,-24,20,'#58d8b0']]+[[X_,14,46,'#ffb050',.36] for X_,h,s in LP])
    yy,xx=np.mgrid[0:200,0:W].astype(float);v=np.zeros((200,W))
    for a,b in ((124,168),(178,224),(234,278)):u=(xx-130)+(yy-46)*.52;v=np.maximum(v,np.clip(np.minimum(u-a,b-u)/5.,0,1)*np.clip((yy-62)/12.,0,1)*np.clip((176-yy)/60.,0,1))
    o=vazio(W,200);o[v>bay(200,W)*.9+.08]=np.append(pal('6c9cff')[0],255);c.camada('luar',o,1,-60,0,.15,.6)
    primeiro_plano(c);c.op('e','olhos',9,'#ffb84a',286,276,2.6);c.op('e','bando',17,-86,'#0b1430',10);return c # o som da lareira e da forja fica na faixa, em lateral.js
def grava(c):
    im=c.exporta();v=dict(arte={},cenas={'casa':dict(fundo='#'+c.fundo,baixo='#'+c.baixo,vida=dict(sons=c.sons,vaos=[]),arte={n:(uri if n in ('folha','dados') else uri_)(a) for n,a in im.items()})})
    open(WEB+'/lateral-arte.js','w',encoding='utf8').write('// Casa do jogador na visão lateral. Gerado por arte/lateral/casa.py. Não editar à mão.\nconst LATERAL_CASA='+json.dumps(v,separators=(',',':'))+';\n');L=v['cenas']['casa']['arte'];print(sum(map(len,L.values()))//1024,'KB',{k:len(u)//1024 for k,u in L.items()})
if __name__=='__main__':grava(casa())
