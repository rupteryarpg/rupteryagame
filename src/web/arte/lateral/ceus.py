# Pincéis dos quatro mapas altos refeitos em 23/12/2026: Jardins do Éter, Campos das Harpias, Coroa da Aurora e Muralhas Vivas.
# Tudo aqui é desenhado em 1:1 (o herói tem 40 px) e em paleta fechada. Cada mapa tem o seu script (eter.py, harpias.py, coroa.py e
# muralhas.py); o que serve a dois ou mais mora aqui. As peças do atlas entram por `tom` e `veste`, que ajustam a luz e a folhagem ao mapa.
from dungeon import *
import dungeon_altheon as DA
def ar(p,cor_,f): return (p*(1-f)+pal(cor_)[0]*f).round().astype(np.uint8)
def grade(w,h): yy,xx=np.mgrid[0:h,0:w].astype(float);return yy,xx
def onda(u): u=np.clip(u,0,1);return u*u*(3-2*u)
def cheia(w,h,p,t,m=None,pont=.2): return tinta(np.clip(np.broadcast_to(t,(h,w)),.01,.99),p,pont,m)
# ---------- cor das peças do atlas ----------
def tom(a,mul=(1,1,1),sombra=None,fs=.0,luz=None,fl=.0,sat=1.):
    """leva a peça para a luz do mapa: multiplica, puxa o escuro para `sombra` e o claro para `luz`"""
    f=a[...,:3].astype(float);l=(f@[.3,.59,.11])[...,None]/255;f=(l*255+(f-l*255)*sat)*np.array(mul)
    if sombra:k=(1-np.clip(l,0,1))**1.6*fs;f=f*(1-k)+pal(sombra)[0]*k
    if luz:k=np.clip(l,0,1)**1.6*fl;f=f*(1-k)+pal(luz)[0]*k
    o=a.copy();o[...,:3]=np.clip(f,0,255);o[a[...,3]==0]=0;return o
def veste(a,p_folha,p_pe=None,de=.27,ate=.60,sat=.16,pe=.86):
    """troca a cor da folhagem (verde a ciano) pela do mapa; da altura `pe` para baixo é a relva do chão"""
    h=a.shape[0];o=tinge_cor(a,p_folha,de,ate,sat)
    if p_pe is not None:y=int(h*pe);o[y:]=tinge_cor(a[y:],p_pe,de,ate,sat*.7)
    return o
def miudeza(i):
    """miudezas do piso antigo, já separadas: 0 a 7 pedrinhas brancas, 11 a 17 folhas azuis, 13 e 20 a 22 folhas menta, 18 a 26 tufos"""
    global _MI
    try:_MI
    except NameError:
        a,K=atlas();x,y,w,h=K['olBits'][:4];o=a[y:y+h,x:x+w].copy();o[...,3]=np.where(o[...,3]>140,255,0);l,n=nd.label(nd.binary_dilation(o[...,3]>0,iterations=3));_MI=[]
        for k,s in enumerate(nd.find_objects(l)):q=o[s].copy();q[l[s]!=k+1]=0;_MI.append(recorta(q))
    return _MI[i]
# ---------- céu ----------
def estrelas(w,h,seed,n,cores,faixa_=None,teto=1.0):
    """céu estrelado parado. faixa_=(y no meio, inclinação, largura): a poeira clara da Via Láctea. cores do fraco ao forte"""
    r=np.random.RandomState(seed);o=vazio(w,h);p=pal(cores);yy,xx=grade(w,h);d=fbm(w,h,60,40,seed,3,True)
    if faixa_:
        y0,inc,l=faixa_;f=np.exp(-((yy-y0-inc*np.sin(xx/w*6.283)*h*.2)/l)**2)*(.35+.9*fbm(w,h,34,16,seed+1,3,True));z=f+(bay(h,w)-.5)*.34>.60;o[z,:3]=p[0];o[z,3]=110;z=f+(bay(h,w)-.5)*.3>.86;o[z,:3]=p[1];o[z,3]=120
    for i in range(n):
        x=r.randint(w);y=int(h*teto*r.rand()**1.15)
        if d[y,x]<.30:continue
        k=r.rand();c=p[1] if k<.55 else p[2] if k<.86 else p[3];o[y,x,:3]=c;o[y,x,3]=255
        if k>.95:
            for a,b in ((0,1),(1,0),(0,-1),(-1,0)):
                if 0<=y+a<h:o[y+a,(x+b)%w,:3]=p[1];o[y+a,(x+b)%w,3]=255
    return o
def cintila(c,seed,n,cores,y0,y1,f=.02,rep=1024):
    """estrelas grandes que acendem e apagam, cada uma no seu tempo"""
    r=random.Random(seed);p=pal(cores);F=['...|.x.|...','.o.|oxo|.o.','..o..|..x..|oxxxo|..x..|..o..','.o.|oxo|.o.'];S=vazio(7*6,7)
    for q,k in enumerate((0,1,2,1,0,0)):
        L=F[k].split('|');w=len(L)
        for y,l in enumerate(L):
            for x,v in enumerate(l):
                if v!='.':Y=3-w//2+y;X=q*7+3-w//2+x;S[Y,X,:3]=p[-1 if v=='x' else 1];S[Y,X,3]=255
    c.quadros([(S,6,r.randrange(rep),r.randrange(y0,y1),1.6+r.random()*2.2,r.random()*6) for _ in range(n)],f,rep)
def aurora(w,h,seed,cores,base_=.80,sobe=.30,forca=1.0,raio_=5):
    """fita de luz: pé nítido e cortina de raios que some para cima, em degraus de transparência. cores do pé ao alto. Repete na largura"""
    x=np.arange(w);yy=np.arange(h)[:,None];y0=h*base_-h*sobe*.5*(1+np.sin(x/w*12.566+seed))*.8-(linha(w,140,seed,3,True)-.5)*h*sobe
    b=.25+1.25*np.clip(linha(w,raio_*3,seed+1,3,True)*.6+linha(w,90,seed+2,2,True)*.9-.42,0,1);L=h*(.20+.55*linha(w,60,seed+3,2,True));d=y0-yy
    I=np.where(d>=0,np.exp(-d/L),np.exp(d/2.2))*b*forca*onda(yy/(h*.42));p=pal(cores);k=np.clip(np.floor(I*10+(bay(h,w)-.5)*.9),0,9).astype(int);o=vazio(w,h)
    c=np.clip(d/(h*.72)*len(p)+(bay(h,w)-.5)*.8,0,len(p)-1).astype(int);o[...,:3]=p[c];o[...,3]=np.array([0,26,46,64,84,104,122,138,152,164])[k];o[k==0]=0;return o
def degrau_alfa(I,B,niveis=(0,40,80,120,165,210)):
    """intensidade 0..1 vira transparência em degraus pontilhados: brilho sem degradê liso"""
    n=len(niveis)-1;return np.array(niveis)[np.clip(np.floor(I*n+(B-.5)*.8+.5),0,n).astype(int)]
def eclipse(R,seed,p_disco,p_anel,p_coroa,fora=1.9):
    """disco escuro com anel de luz e a coroa em pétalas. Devolve (coroa, disco), do mesmo tamanho"""
    W=int(R*2*fora)+2;yy,xx=grade(W,W);c=(W-1)/2;X=xx-c;Y=yy-c;d=np.hypot(X,Y);a=np.arctan2(Y,X);an=(a+np.pi)/(2*np.pi);n=360;g=linha(n,16,seed,3,True)*.6+linha(n,5,seed+1,2,True)*.4;s=g[(an*n).astype(int)%n];comp=R*(.10+.95*np.clip(s-.22,0,1)**1.5+.22*np.abs(np.cos(a)))
    I=np.clip(1-(d-R)/np.maximum(2,comp),0,1)**1.35*(d>=R-1);p=pal(p_coroa);o=vazio(W,W);k=np.clip((1-I)*len(p),0,len(p)-1).astype(int);o[...,:3]=p[k];o[...,3]=degrau_alfa(I*.95,bay(W,W));o[o[...,3]==0]=0
    D=vazio(W,W);m=d<R;pd=pal(p_disco);t=.30+.34*(X*.5+Y*.6)/R+(fbm(W,W,14,12,seed+3,3)-.5)*.5;D[m]=tinta(np.clip(t,.01,.99),pd,.4)[m];z=(d>=R-1.6)&(d<R+1.3+.8*np.cos(a+2.3));pa=pal(p_anel);kk=np.clip(((np.cos(a+2.36)+1)/2*(len(pa)-1)+.4),0,len(pa)-1).astype(int);D[z,:3]=pa[kk[z]];D[z,3]=255
    bx,by=c-R*.70,c-R*.72;q=np.hypot(xx-bx,yy-by);z=q<2.6;D[z,:3]=pa[-1];D[z,3]=255;z=((np.abs(xx-bx)<.8)&(np.abs(yy-by)<8))|((np.abs(yy-by)<.8)&(np.abs(xx-bx)<8));D[z,:3]=pa[-1];D[z,3]=255;return o,D
def firmamento(cores,seed,curva=1.,faixas=.05,w=1024,h=300):
    """céu em faixas compridas: entre duas cores entra a do meio, para o pontilhado quase não aparecer"""
    p=pal(cores);L=[]
    for a,b in zip(p,p[1:]):L+=[a,((a.astype(int)+b)//2).astype(np.uint8)]
    return ceu(w,h,' '.join('%02x%02x%02x'%tuple(c) for c in L+[p[-1]]),seed,faixas,.42,curva)
def abismo(cores,seed=5,h=400,w=256):
    """o céu que continua embaixo da ilha: só aparece com o celular em pé"""
    return ceu(w,h,cores,seed,.04,.6)
def fundo_da_ilha(c,seed,p,y0=170,ponta=(16,52),relva_=None,cols=None):
    """embaixo do chão a rocha acaba em pontas e o céu aparece por baixo. cols: só nestas colunas (o resto do chão fica como está)"""
    H,W=c.terra.shape[:2];yy=np.arange(H)[:,None]-BARRA;x=np.arange(W);topo=y0+(linha(W,38,seed,3)-.5)*8;r=random.Random(seed);b=ponta[0]*.7+ponta[0]*.8*linha(W,26,seed+1,3,g=.7)
    for _ in range(W//62):cx=r.randrange(W);l=r.randrange(16,52);k=r.uniform(*ponta);b=np.maximum(b,k*np.clip(1-np.abs(x-cx)/l,0,1)**1.15)
    on=np.ones(W,bool) if cols is None else cols;m=(yy>=topo)&(yy<np.minimum(topo+b,H-BARRA-1))&on;a=escarpa(m,seed+2,p,3,7,.7,True);c.terra[(yy>=topo)&on]=0;c.terra[m]=a[m];s=m&(yy<topo+3);c.terra[s,:3]=(c.terra[s,:3]*.55).astype(np.uint8)
    if relva_ is not None:
        for X in range(0,W,2):
            if not on[X]:continue
            y=int(topo[X]+BARRA);l=r.randrange(1,7) if r.random()<.6 else 0
            for j in range(l):
                if y+j<H:c.terra[y+j,X,:3]=relva_[max(0,len(relva_)-3-j//2)];c.terra[y+j,X,3]=255
# ---------- chão ----------
def franja(o,cam,p,seed,alto=(2,6),dens=.62,ate=None,y_max=170+BARRA,sombra_=.80):
    """a relva acaba em pontas sobre o caminho, como no piso antigo: em cima as folhas caem, embaixo sobem"""
    r=random.Random(seed);H,W=cam.shape;n=len(p);cima=cam&~np.roll(cam,1,0);baixo=cam&~np.roll(cam,-1,0);cima[:4]=False;baixo[-4:]=False
    for y,x in zip(*np.where(cima)):
        if y>y_max or r.random()>dens:continue
        l=r.randrange(*alto);l=int(l*(.7+.6*y/H))+1;d=r.choice((-1,0,0,1));c=r.randrange(2,max(3,n-2))
        for j in range(l):
            X=x+(d if j>l*.5 else 0)
            if 0<=X<W and y+j<H:o[y+j,X,:3]=p[min(n-1,c+(j==l-1)*2)]
        if y+l<H and cam[y+l,x]:o[y+l,x,:3]=(o[y+l,x,:3]*sombra_).astype(np.uint8)
    for y,x in zip(*np.where(baixo)):
        if y>y_max or r.random()>dens:continue
        l=int(r.randrange(*alto)*(.8+.7*y/H))+1;d=r.choice((-1,0,0,1));c=r.randrange(2,max(3,n-3))
        for j in range(l):
            X=x+(d if j>l*.5 else 0)
            if 0<=X<W and y-j>=0:o[y-j,X,:3]=p[min(n-1,c+j*3//max(1,l))]
def espalha(c,cam,pecas,seed,n,y=(14,166),dentro=True,k=.72,x=(-130,2180),livre=lambda x:True):
    """miudezas presas no chão (pedrinha, pétala, osso): nada se empilha e cada uma tem a sua sombra"""
    r=random.Random(seed);P=[];H=c.terra.shape[0]
    for _ in range(n*6):
        if len(P)>=n:break
        X=r.randrange(*x)+MARGEM;Y=r.randrange(*y)+BARRA
        if cam[Y,X]!=dentro or not livre(X-MARGEM) or any(abs(X-a)<44 and abs(Y-b)<12 for a,b in P):continue
        P.append((X,Y));a=pecas[r.randrange(len(pecas))];a=vira(a) if r.random()<.5 else a;h,w=a.shape[:2];sombra(c.terra,X+1,Y,w*.52,max(2,h*.16),k);base(c.terra,a,X,Y)
# ---------- ilhas, cristal e pontes ----------
def ilha2(w,h,seed,p_rocha,p_mato,grama=8,ponta=1.0,cristal=None):
    """ilha no céu com tampo ondulado e rocha que desce em pontas; cristal=(paleta, quantos) crava cristais embaixo"""
    u=np.arange(w)/(w-1);r=random.Random(seed);topo=(linha(w,36,seed,3)-.5)*9+6;b=np.sin(np.pi*np.clip(u,0,1))**.8*(h-16)*.34
    for _ in range(5+w//46):cx=.10+.80*r.random();l=.05+.10*r.random();b=np.maximum(b,(h-16)*ponta*(.40+.60*r.random())*math.sin(math.pi*cx)**.7*np.clip(1-np.abs(u-cx)/l,0,1)**1.2)
    b=b+9*np.sin(np.pi*u)**.3;yy=np.arange(h)[:,None];m=(yy>=topo)&(yy<np.minimum(h,topo+b))&(np.sin(np.pi*u)>.05);o=vazio(w,h)
    if cristal:
        for _ in range(cristal[1]):
            x=int(w*(.18+.64*r.random()));W_=r.randrange(14,26);H_=r.randrange(16,30);q=DA.cristais(W_,H_,seed+x,cristal[0],3)[::-1];Y=int(topo[x]+b[x]*.72)-2;cola(o,q,x-W_//2,min(h-H_,Y))
    a=escarpa(m,seed,p_rocha,4,6,.72);cola(o,a,0,0);g=m&(yy<topo+grama*(.45+ruido(w,2,5,2,seed+5)[0]));t=.80-(yy-topo)/grama*.62+(ruido(w,h,5,3,seed+6)-.5)*.5;z=cheia(w,h,p_mato,t,None,.3);o[g]=z[g];bb=m&(yy<topo+1);o[bb,:3]=p_mato[-2]
    rr=random.Random(seed+9)
    for x in range(3,w-3): # capim que cai pela beira e sobe no tampo
        if not m[:,x].any() or rr.random()>.5:continue
        y=int(topo[x]);l=rr.randrange(2,6)
        for j in range(l):
            if 0<=y-j:o[y-j,x,:3]=p_mato[min(len(p_mato)-1,2+j)];o[y-j,x,3]=255
    return o
def ponte_de_tabua(w,desnivel,barriga,seed,p,corda,alto=10):
    """ponte pênsil vista de lado, com tábuas soltas e corrimão de corda. A tábua nasce na linha alto+4 (mais o desnível, se for negativo)"""
    r=random.Random(seed);u=np.arange(w)/(w-1.);y=desnivel*u+4*barriga*u*(1-u);a=int(np.floor(y.min()));y=y-a+alto+4;H=int(y.max())+14;o=vazio(w,H)
    def pt(X,Y,c):
        if 0<=X<w and 0<=Y<H:o[int(Y),int(X),:3]=c;o[int(Y),int(X),3]=255
    for X in range(w):
        Y=y[X]-alto+u[X]*(1-u[X])*10;pt(X,Y,corda[2 if X//2%2 else 1]);pt(X,Y+1,corda[0])
        if X%13==4:
            for j in range(int(Y),int(y[X])+1):pt(X,j,corda[1])
    X=1
    while X<w-4:
        l=r.randrange(4,7);Y=int(round(y[min(w-1,X+l//2)]));q=r.random();c=r.choice((2,3,3,4))
        if q>.09:
            for i in range(l):
                for j in range(4):pt(X+i,Y+j,p[min(len(p)-1,c+2) if j==0 else c if j<3 else 0] if i<l-1 else p[max(0,c-2)])
        elif q>.04:
            for j in range(9):pt(X+1,Y+2+j,p[3]);pt(X+2,Y+2+j,p[1])
        X+=l
    return o,-a
def flor_de_cristal(h,seed,p_cr,p_fo,abre=.35,contorno='0c2430'):
    """a flor de cristal dos portais antigos, redesenhada em pixel fino: folhas longas de cobre verde e pétalas facetadas em volta de um miolo
       aceso. abre: 0 botão fechado, 1 flor aberta"""
    w=int(h*(.62+.42*abre))|1;o=vazio(w,h);cx=w//2;r=random.Random(seed);yy,xx=grade(w,h);n=len(p_cr);L0=h*.62
    for s,ab,t0 in ((-1,.50,.10),(1,.50,.02),(-1,.30,-.06),(1,.32,-.10)):
        L=h*(.40+.14*r.random());tubo(o,curva([(cx,h-2,h*.040),(cx+s*L0*ab*.55,h-L*.46,h*.046),(cx+s*L0*ab*(1.0+.25*r.random()),h-L*(.84+.2*r.random()),.8)]),p_fo,seed+int(ab*50)+s,casca=.3,fios=2)
    tubo(o,[(cx,h-1,h*.042),(cx,h*.52,h*.030)],p_fo,seed+3,casca=.3,fios=2);b0=h*.63;H=h*.61
    def petala(dx,l,al,t,ab):
        v=(b0-yy)/(H*al);X=xx-(cx+dx*L0*(.30*np.sin(np.clip(v,0,1)*1.57)+ab*np.clip(v,0,1)**2.4*1.25));la=L0*l*np.where(v<.42,.50+.50*np.sin(np.clip(v/.42,0,1)*1.57),np.clip((1-v)/.58,0,1)**.72);m=(v>=0)&(v<=1)&(np.abs(X)<=la)&(la>.35);u=X/np.maximum(.6,la);t_=t+.17*(u<-.12)-.15*(u>.38)+.24*v+(ruido(w,h,3,7,seed+int(dx*90)+140)-.5)*.13;q=vazio(w,h);q[m]=cheia(w,h,p_cr,t_,None,.1)[m];e=m&(np.abs(u+.10)<.13)&(v>.08);q[e,:3]=p_cr[min(n-1,int(t*n)+3)];cola(o,contorna(q,'%02x%02x%02x'%tuple(p_cr[0]))[1:-1,1:-1],0,0)
    for q in ((-.62,.17,.92,.16,abre),(.62,.17,.90,.10,abre)):petala(*q)
    if abre>.3: # miolo aceso, com fios
        for dx in (-.10,0,.11):X=cx+dx*L0;y0=b0-H*(.60+.1*r.random());z=(np.abs(xx-X-(b0-yy)*dx*.4)<.8)&(yy>y0)&(yy<b0);o[z,:3]=p_cr[-1];o[z,3]=255;z=np.hypot(xx-X-(b0-y0)*dx*.4,yy-y0)<1.8+h*.008;o[z,:3]=(255,255,244);o[z,3]=255
    for q in ((-.40,.18,1.0,.40,abre*.7),(.40,.18,.97,.26,abre*.7),(-.13,.19,.86-.16*abre,.56,abre*.3),(.16,.18,.82-.16*abre,.40,abre*.3)):petala(*q)
    return contorna(o,contorno)
def cristais2(w,h,seed,p,n=6):
    """moita de cristais altos num quadro folgado, para nenhum sair cortado na lateral"""
    M=int(h*.45);W=w+2*M;o=vazio(W,h);r=random.Random(seed);L=sorted([(r.random(),i) for i in range(n)]);yy,xx=grade(W,h)
    for z,i in L:
        a=(i-(n-1)/2)/n*1.35+(r.random()-.5)*.2;c=h*(.50+.48*r.random())*(1-abs(a)*.30);l=w*.075*(1.1+r.random()*.8);bx=W/2+(i-(n-1)/2)*w*.11;dx=math.sin(a);dy=-math.cos(a);s=(xx-bx)*dx+(yy-h+1)*dy;q=(xx-bx)*-dy+(yy-h+1)*dx;la=np.where(s<c*.74,l*(.62+.38*s/(c*.74)),l*np.clip((c-s)/(c*.26),0,1));m=(s>-3)&(s<c)&(np.abs(q)<=la);t=np.where(q<-la*.30,.86,np.where(q<la*.36,.56,.24))+.16*(s/c)-.10+(fbm(W,h,6,12,seed+i,2)-.5)*.16;t=np.where(np.abs(q+la*.30)<.6,t+.18,t);u=vazio(W,h);u[m]=cheia(W,h,p,t,None,.12)[m];cola(o,contorna(u,'%02x%02x%02x'%tuple((p[0]*.6).astype(int)))[1:-1,1:-1],0,0)
    return o
def cristal_grande(w,h,seed,p,n=5,pe=None):
    """grupo alto de cristais; pe=(paleta da pedra, paleta da relva): nasce de uma pedra, não do ar"""
    o=recorta(DA.cristais(int(w*1.0)|1,h,seed,p,n)) if w>h*1.15 else recorta(cristais2(w,h,seed,p,n))
    w=o.shape[1];h=o.shape[0]
    if pe:
        H=max(9,h//6);q=rocha(silhueta(w+12,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.55*.9,seed+3,2,8),seed+4,pe[0],10,.75,musgo=pe[1],volume=.7);z=vazio(w+12,h+H//2);cola(z,o,6,0);base(z,q,(w+12)//2,h+H//2);o=z
    return o
def olho_de_luz(c,x,y,r,cor_,a=None): c.LZ.append([int(x),int(y),int(r),'#'+cor_]+([a] if a else []))
def flutua(c,a,x,y,am,per,fase=0,perfil=None,luz=None):
    """peça solta no ar que sobe e desce devagar; (x,y) = centro"""
    h,w=a.shape[:2];c.op('b',am,per,fase,[['p',1,0,[[c.peca(a,perfil,luz),int(x)-w//2,int(y)-h//2]]]])
def enche(a,p,seed):
    """fecha os vãos da nuvem: o que fica embaixo do contorno de cima vira corpo na sombra, com a base curva"""
    m=a[...,3]>0;h,w=m.shape
    if not m.any():return a
    yy=np.arange(h)[:,None];tem=m.any(0);top=np.where(tem,m.argmax(0),h);xs=np.where(tem)[0];u=(np.arange(w)-(xs[0]+xs[-1])/2)/max(1,(xs[-1]-xs[0])/2);e=h-1-m[::-1].argmax(0);b=e+np.maximum(0,h-2+(linha(w,14,seed,2)-.5)*5-e)*np.clip(1-np.abs(u)**5,0,1)*np.clip((1-np.abs(u))*9,0,1);z=(yy>=top)&(yy<=b)&tem&~m;n=len(p);k=np.clip(1.35-(yy-top)/h*1.3+(fbm(w,h,16,8,seed+1,2)-.5)*1.6,0,n-1).astype(int);o=a.copy();o[z,:3]=p[limpa(k)[z]];o[z,3]=255;au=np.abs(u)+(ruido(w,h,9,7,seed+5)-.5)*.10;t0=top.min();o[(au>.74)&(yy<t0+(h-t0)*np.clip((au-.74)/.26,0,1)**2*.92)]=0
    al=np.concatenate([[False],(o[...,3]>0).any(0),[False]]);ini=np.where(~al[:-1]&al[1:])[0];fim_=np.where(al[:-1]&~al[1:])[0]
    for i,f in zip(ini,fim_): # cada pedaço acaba redondo, nunca em parede reta
        r=int(min(20+seed%7,(f-i)*.5));
        if r<3:o[:,i:f]=0;continue
        for a_,s_ in ((i,1),(f-1,-1)):
            ys=np.where(o[:,a_+s_*r if 0<=a_+s_*r<w else a_,3])[0]
            if not len(ys):continue
            c=(ys[0]*.42+ys[-1]*.58);hh=max(c-ys[0],ys[-1]-c)+1
            for q in range(r):l=hh*math.sqrt(max(0,1-((r-q)/r)**2));x=a_+s_*q;o[:max(0,int(c-l)),x]=0;o[int(c+l)+1:,x]=0
    R=7 if h>40 else 5;Y,X=np.mgrid[-R:R+1,-R:R+1];al=np.pad(o[...,3]>0,R);al=nd.binary_opening(al,X*X+Y*Y<=R*R+1)[R:-R,R:-R];o[~al]=0;return o # quina de bolota cortada também arredonda
def corre_nuvem(w,h,seed,p,n,lar,alt,luz=(-.45,-.8),chato=.62,teto=1.0):
    """fileira de nuvens gordas de tamanhos soltos, com a beira de cima acesa. Repete na largura"""
    r=random.Random(seed);o=vazio(w,h)
    for k in range(n):
        W=r.randrange(*lar);H=r.randrange(*alt);a=maior(enche(cumulo(W,H,seed*5+k,p,luz=luz,n=int(W/6),chato=chato,teto=teto),p,seed*5+k),1);a=a[:h];cola(o,a,int((k+r.random()*.6)*w/n),int(r.random()*(h-a.shape[0])),True)
    return o
# ---------- pedra e mármore ----------
def monte(w,h,seed,p,musgo=None,tam=14,f=lambda u:math.sin(math.pi*min(1,max(0,u)))**.55*(.82+.16*math.sin(u*9)),rug=4,**k): return rocha(silhueta(w,h,f,seed,rug,14),seed,p,tam,.74,musgo=musgo,volume=k.pop('volume',.7),desce=k.pop('desce',.5),**k)
def pedra_solta(w,h,seed,p,tam=12): return rocha(silhueta(w,h,lambda u:.78+.18*math.sin(u*7+seed) if .05<u<.95 else .3,seed,1.4,6),seed,p,tam,.8,volume=.8,desce=.5)
def rachado(a,seed,p,n,comp=(8,26)): o=a.copy();trinca(o,seed,p,n,comp=comp);return o
def petrifica(a,p,seed,racha=3,musgo=None,lasca=0,ini=.06):
    """criatura ou herói do jogo virado estátua: a luz fica, a cor vira pedra, com rachadura e musgo nas quinas de cima"""
    o=troca(a,p,ini,.98);h,w=o.shape[:2];m=o[...,3]>0;n=fbm(w,h,5,4,seed,2);l=o[...,:3].astype(float)*(.88+.24*n)[...,None];o[...,:3]=np.where(m[...,None],np.clip(l,0,255),0).astype(np.uint8);trinca(o,seed+1,p,racha,comp=(6,18))
    if lasca:
        yy,xx=grade(w,h);z=(xx-w*(.72 if lasca>0 else .28))*lasca-(yy-h*.30)*.5+(ruido(w,h,6,6,seed+2)-.5)*10>0;z&=yy<h*.42;o[z]=0;o=maior(o,1)
    if musgo is not None:musgo_em(o,seed+3,musgo,.52,(1,4))
    return contorna(o,'%02x%02x%02x'%tuple((p[0]*.7).astype(int)))
def pedestal(w,h,seed,p,ouro=None):
    """base de estátua em três degraus, com o entalhe gasto"""
    o=vazio(w,h);yy,xx=grade(w,h);c=(w-1)/2;X=np.abs(xx-c);a=max(3,h//5);m=np.where(yy<a,X<w/2-1,np.where(yy>=h-a-2,X<w/2-1+0*(yy),X<w/2-5));m=np.where(yy>=h-a,X<w/2-.5,m)
    t=.62-.34*(xx-c)/w*1.4+(fbm(w,h,12,8,seed,3)-.5)*.5;t=np.where((yy<1.5)|((yy>=h-a-2)&(yy<h-a)),t+.24,t);t=np.where((yy>=a)&(yy<a+3),t-.24,t);t=np.where(yy>h-2.5,t-.2,t);o[m]=cheia(w,h,p,t)[m]
    if ouro is not None:z=m&(yy>=a-2)&(yy<a)&(ruido(w,h,9,3,seed+4)>.25);o[z]=cheia(w,h,ouro,t+.05)[z]
    o=np.pad(o,((2,2),(2,2),(0,0)));o=recorta(entorta(o,seed+7,.9,.7,13,13));trinca(o,seed+5,p,max(1,w//16),comp=(5,h//2+3));return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def crava(a,b,sobe=2):
    """põe a peça a em cima da peça b (estátua no pedestal, fogo na pira)"""
    h=a.shape[0]+b.shape[0]-sobe;w=max(a.shape[1],b.shape[1]);o=vazio(w,h);base(o,b,w//2,h);base(o,a,w//2,a.shape[0]);return o
def trepadeira(o,seed,p,n,comp=(10,34),flor=None):
    """ramos que descem das quinas de cima da pedra, com folhas miúdas"""
    m=o[...,3]>0;t=m&~np.roll(m,1,0);t[0]=False;ys,xs=np.where(t);r=random.Random(seed);H,W=m.shape
    if not len(xs):return o
    for _ in range(n):
        i=r.randrange(len(xs));x=float(xs[i]);y=ys[i]
        for j in range(r.randrange(*comp)):
            x+=.5*math.sin(j*.3+i);X=int(x);Y=y+j
            if not(1<=X<W-1 and Y<H-1) or not m[Y,X]:break
            o[Y,X,:3]=p[1]
            if r.random()<.6:
                s=r.choice((-1,1));o[Y,X+s,:3]=p[r.randrange(2,len(p))];o[Y,X+s,3]=255
                if r.random()<.4:o[Y+1,X+s,:3]=p[2];o[Y+1,X+s,3]=255
            if flor is not None and r.random()<.07:o[Y:Y+2,X:X+2,:3]=flor[r.randrange(len(flor))];o[Y:Y+2,X:X+2,3]=255
    return o
# ---------- árvores dos Céus ----------
def matiz(a):
    f=a[...,:3].astype(float)/255;mx=f.max(-1);mn=f.min(-1);d=np.maximum(1e-6,mx-mn);r,g,b=[f[...,i] for i in range(3)];return np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6,d/np.maximum(mx,.01)
@guarda
def arvore_grande(k,f,p_tr,p_co,seed,pe=.80,contorno='1c1420',torce=0.):
    """a árvore retorcida dos Céus do jogo refeita em outro tamanho, sem engordar o pixel, com o tronco e a copa em peças separadas.
       torce: quanto o vento deixou a árvore pendida (px por px de altura). Devolve (tronco, copa) do mesmo tamanho, empilhados"""
    a=peca(k);h,s=matiz(a);H,W=a.shape[:2]
    if torce:
        d=np.round((H-1-np.arange(H))**1.25*torce).astype(int);d-=d.min();o=vazio(W+d.max(),H)
        for y in range(H):o[y,d[y]:d[y]+W]=a[y]
        a=o;h,s=matiz(a);W=a.shape[1]
    m=a[...,3]>0;fo=m&(h>=.27)&(h<=.60)&(s>.14);co=fo&(np.arange(H)[:,None]<H*pe);tr=a.copy();tr[fo]=0;l,n=nd.label(nd.binary_dilation(co));cm=nd.center_of_mass(co,l,range(1,n+1)) if n else []
    for k_,q in enumerate(cm):co&=~((l==k_+1)&(q[0]>H*.745)) # relva do pé da árvore não é copa
    c=a.copy();c[~co]=0;z=tr[...,3]>0;l,n=nd.label(z,np.ones((3,3)));t=nd.sum(z,l,range(1,n+1));tr[np.isin(l,[i+1 for i in range(n) if t[i]<max(t)*.25])]=0
    T=amplia(tr,f,p_tr,seed,detalhe=.10,suave=.55,contorno=False) if f!=1 else troca(tr,p_tr);C=amplia(c,f,p_co,seed+1,detalhe=.08,suave=.45,contorno=False) if f!=1 else troca(c,p_co);T=contorna(T,contorno);C=contorna(C,contorno);b=np.where((T[...,3]>0).any(1))[0][-1]+1;return np.stack([T[:b],C[:b]])
def planta(c,ga,par,x,dy,desvio=2.8,preso=.80,vira_=0,gt=None,sombra_=True):
    """põe a árvore em duas peças: o tronco fica, a copa vai com o vento. O pé entra no chão e some na relva"""
    t,co=par
    if vira_:t,co=vira(t),vira(co)
    k=max(4,int(t.shape[0]*.055));t=t[:-k].copy();co=co[:-k];h,w=t.shape[:2];b=(3*ruido(w,2,4,2,w)[0]).astype(int);t[np.arange(h)[:,None]>h-1-b]=0;(gt or ga).poe(t,x,dy);ys=np.where(co[...,3].any(1))[0];y0,y1=int(ys[0]),int(ys[-1])+1;ga.o[3].append([c.peca(co[y0:y1],[int((y1-y0)*preso)+6,0,desvio,4,13]),int(round(x))-w//2,int(dy)-h+y0])
    if sombra_:c.sombra(t,x,dy)
    xs=np.where((t[-9:,:,3]>0).any(0))[0];r=random.Random(int(x));T=getattr(c,'tufos',None)
    if T and len(xs):
        for q in range(4+len(xs)//16):a=T[r.randrange(len(T))];X=int(x-w//2+xs[0]-3+(len(xs)+6)*(q+.2+.6*r.random())/(4+len(xs)//16));(gt or ga).poe(a,X,dy+r.randrange(0,4),raiz(a,1.8,3,4,1))
# ---------- arquipélago ----------
def quedas_de_ilha(cor_,f,p=None,x0=108,x1=138,alt=150):
    """as cascatas dos Céus do jogo (6 quadros), só a água, para cair da beira das ilhas; p repinta a água"""
    a,K=atlas();x,y,w,h=K['olFalls'][:4];L=[]
    for q in range(6):
        o=a[y+q*176+14:y+q*176+14+alt,x+x0:x+x1].copy();c=o[...,:3].astype(int);m=(o[...,3]>60)&(c[...,2]>c[...,0]+28);o[~m]=0;o[...,3]=np.where(m&(o[...,3]>(bay(alt,x1-x0)*190+40)),255,0);w=x1-x0
        for k in range(w):o[:int(round(5*abs((k-(w-1)/2)/(w/2))**3)),k]=0
        if p is not None:o=troca(o,p)
        L.append(nevoa(o,cor_,f))
    return np.concatenate(L,1)
def arquipelago(c,f,rep,G,seed,cor_,n,p_rocha,p_mato,p_mad,p_corda,p_agua=None,cristal=None,vista_=lambda a:a,cores=20):
    """ilhas que boiam ligadas por pontes de tábua. G=[(ilhas, pontes)]: cada grupo sobe e desce junto.
       ilha=(x, y do topo, larg, alt, [(peça ou imagem, posição 0..1)], queda 0..1 ou 0, ponta) · ponte=(da ilha i, para a ilha j, barriga)"""
    qd=quedas_de_ilha(cor_,n,p_agua);qf=quedas_de_ilha(cor_,n,p_agua,155,171);s=c.peca
    for g,(I,B) in enumerate(G):
        A=[];T=[];Q=[];P=[]
        for i,(x,y,W,H,ks,q,*po) in enumerate(I):
            sd=seed+g*31+i*7;a=indexa(nevoa(ilha2(W,H,sd,p_rocha,p_mato,ponta=po[0] if po else 1.,cristal=cristal),cor_,n),cores);A.append([s(a),x,y])
            for k,px in ks:
                t=k if not isinstance(k,str) else vista_(peca(k));t=indexa(nevoa(t,cor_,n),cores);h,w=t.shape[:2];T.append([s(t,raiz(t,1.8,2,9,.74,.03) if isinstance(k,str) and ('Tree' in k or 'Bush' in k) else None),x+int(W*px)-w//2,y+11-h])
            if q:b=qd if W>150 else qf;w=b.shape[1]//6;Q.append([c.peca_q(b,6),6,x+int(W*q)-w//2,y+6,6.7,i*2])
        for i,j,ba in B:
            x0=I[i][0]+I[i][2]-9;x1=I[j][0]+9;y0=I[i][1]+7;y1=I[j][1]+7;b,so=ponte_de_tabua(x1-x0,y1-y0,ba,seed+i*5,p_mad,p_corda);b=nevoa(b,cor_,n);P.append([s(b),x0,y0-14-so])
        c.op('b',2.1+g%3*.7,9.5+g*2.3,g*.37,[['p',f,rep,P+T+A]]+([['q',f,rep,Q]] if Q else []))
# ---------- ponte de mármore ----------
def entorta(a,seed,ay=2.6,ax=1.2,dx=22,dy=30):
    """amassa o desenho de leve: linha comprida de pedra nunca corre reta"""
    h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w];u=np.round((fbm(w,h,dx,dy,seed,2)-.5)*2*ay*1.6).astype(int);v=np.round((fbm(w,h,dy,dx,seed+1,2)-.5)*2*ax*1.6).astype(int);return a[np.clip(yy+u,0,h-1),np.clip(xx+v,0,w-1)]
def tabuleiro(w,h,seed,p,linhas,mato=None,falta=.03,escuro_=None,torto=5.):
    """piso de lajes grandes de mármore que crescem para a frente: placa a placa num tom, quina clara, rachadura, relva na junta e um ou
       outro caco afundado"""
    k,J,I,U=DA.ladrilho(w,h,seed,p,linhas,torto);r=np.random.RandomState(seed);n=I.max()+1;m=len(p);t=.60+(r.rand(n)-.5)[I]*.20+(fbm(w,h,150,46,seed+3,3)-.5)*.62+(ruido(w,h,9,4,seed+13)-.5)*.10;t=np.where(U[1]<.10,t+.14,t);t=np.where(U[1]>.92,t-.14,t);t=np.where(U[0]>.97,t-.10,t);q=aquieta(cheia(w,h,p,t,None,.10),256,3);o=q;ju=J&(ruido(w,h,11,6,seed+4)<.80);o[ju,:3]=p[1]
    f=r.rand(n)[I]<falta;f=nd.median_filter(quebra(f&~J,seed+5,3,8),3);e=escuro_ if escuro_ is not None else p[0];tt=(fbm(w,h,16,8,seed+6,2)*3).astype(int);o[f,:3]=np.stack([p[1],p[2],p[2]])[np.clip(tt,0,2)][f];z=f&~np.roll(f,3,0);o[z,:3]=e;b=~f&np.roll(f,1,0);o[b,:3]=p[-2]
    if mato is not None:z=(nd.binary_dilation(J)|nd.binary_dilation(f)&~f)&(fbm(w,h,70,30,seed+7,3)>.60)&(ruido(w,h,5,3,seed+8)>.34);o[z,:3]=mato[np.clip((1+4*ruido(w,h,3,2,seed+9)).astype(int),0,len(mato)-1)][z]
    o=entorta(o,seed+15);trinca(o,seed+11,p,w//56,comp=(18,56));return o
def reparte(x0,x1,ys,seed,larg=(2,5),dobra_=.30):
    """divide a passarela em placas de tamanhos diferentes, com as divisas nas divisas das casas do jogo (32 px): quem para no meio da casa
       tem sempre pedra embaixo do pé. ys: as divisas de y. Algumas placas pegam duas fileiras. Devolve [(x0, y0, x1, y1, fileira)]"""
    r=random.Random(seed);a=int(math.ceil(x0/32));b=int(x1//32);n=len(ys)-1;oc=[[False]*(b-a) for _ in range(n)];L=[];corte_=[set() for _ in range(n)]
    for f in range(n):
        x=0
        while x<b-a:
            if oc[f][x]:x+=1;continue
            m=1
            while x+m<b-a and not oc[f][x+m]:m+=1
            l=min(m,r.randrange(larg[0],larg[1]+1));l=m if m-l==1 and m<=larg[1]+1 else l
            if f and l>1 and x+l in corte_[f-1] and x+l<b-a:l=l-1 if l>2 else min(m,l+1) # as juntas de duas fileiras não se alinham
            d=2 if f+1<n and l>=3 and r.random()<dobra_ and not any(oc[f+1][x:x+l]) else 1
            for q in range(d):
                for i in range(l):oc[f+q][x+i]=True
                corte_[f+q].add(x+l)
            L.append(((a+x)*32,ys[f],(a+x+l)*32,ys[f+d],f+d-1));x+=l
    return L
def placa_solta(W,h,seed,p,face=7,ponta_=0,mato=None,junta=True,contorno='0a0e2a'):
    """uma laje de mármore que se soltou da ponte: tampo gasto, quina acesa, face quebrada embaixo e canto lascado.
       ponta_: quanto a rocha desce em bico por baixo. O tampo tem W x h; devolve a peça com a face"""
    H=h+face+int(ponta_)+6;w=W+4;yy,xx=grade(w,H);r=random.Random(seed);sl=.12;y=yy-2;u=xx-2-sl*(h-y);u=u+sl*h*.5;j=[r.uniform(-1.6,1.6) for _ in range(4)];m=(u>=j[0]*y/h)&(u<=W-1-j[1]*y/h)&(y>=j[2]*u/W+max(0,-j[2]))&(y<=h-1-max(0,j[3])+j[3]*u/W)
    for cx,cy,q in ((0,0,.45),(W,0,.45),(0,h,.55),(W,h,.55)): # cantos lascados
        if r.random()<q:k=r.uniform(4,min(13,W*.16));m&=(np.abs(u-cx)+np.abs(y-cy)*r.uniform(1.2,2.0))>k
    m=quebra(m,seed+1,1.5,6);m=nd.median_filter(m,3);pe=np.where(m.any(0),H-1-m[::-1].argmax(0),-1)
    U=u/W;t=.60+(r.random()-.5)*.20+(fbm(w,H,90,30,seed+3,3)-.5)*.60+(ruido(w,H,9,4,seed+4)-.5)*.10-.06*(U-.5);J=np.zeros((H,w),bool);n=max(1,int(round(W/52))) if junta else 1
    for i in range(1,n):
        x0=W*i/n+r.uniform(-7,7);J|=(np.abs(u-x0-2.2*np.sin(y*.35+i))<.75)&(ruido(w,H,5,6,seed+20+i)<.86);t=t+(u>x0)*r.uniform(-.09,.09)
    if h>40:y0=h*r.uniform(.44,.58);J|=(np.abs(y-y0-1.6*np.sin(u*.08+seed))<.75)&(ruido(w,H,9,5,seed+31)<.84);t=t+(y>y0)*r.uniform(-.09,.09)
    cima=m&~np.roll(m,1,0);t=np.where(cima,t+.20,t);t=np.where(m&~np.roll(m,1,1),t+.10,t);t=np.where(m&~np.roll(m,-1,1),t-.14,t);o=vazio(w,H);o[m]=aquieta(cheia(w,H,p,t,None,.10),256,3)[m];o[J&m,:3]=p[1];z=m&~np.roll(m,-1,0);o[z,:3]=p[-1]
    c_=(xx-w/2)/(w/2);b=face*(.62+.66*linha(w,11,seed+5,3))+ponta_*np.clip(1-np.abs(xx[0]-w*r.uniform(.35,.65))/(w*.42),0,1)**1.2*(.55+.75*linha(w,7,seed+6,2));f=(pe[None]>=0)&(yy>pe)&(yy<=pe+b);tf=.36+(ruido(w,H,5,13,seed+7)-.5)*.44-.024*(yy-pe[None])-.08*c_;tf=np.where(yy-pe[None]<2,tf-.12,tf);o[f]=cheia(w,H,p[:-2],tf)[f];trinca(o,seed+8,p,W//60,comp=(8,22))
    if mato is not None:
        for x in range(2,w-2):
            if pe[x]>0 and r.random()<.34 and ruido(w,2,17,2,seed+9)[0][x]>.55:
                for q in range(r.randrange(2,8)):
                    if pe[x]+q<H:o[pe[x]+q,x,:3]=mato[max(0,len(mato)-2-q//2)];o[pe[x]+q,x,3]=255
    return contorna(o,contorno)
def despedaca(tex,L,seed,p,folga=(2.5,4.2),face=(6,10),sobe=3,frente=None,faceta=(17,11),mato=None,contorno='121b46'):
    """o tabuleiro da ponte partido em cacos que se afastaram: a borda de cada caco tem quinas, e a junta do piso continua de um para o outro.
       tex: o piso inteiro, na medida do chão · L: divisão de `reparte` · frente: daqui para a frente a rocha desce em bico por baixo.
       A fresta é maior entre as fileiras, para o vazio aparecer além da
       face do caco de trás. Devolve [(peça, x, y do alto, fileira, casas)], em px do mapa, do fundo para a frente"""
    H,W=tex.shape[:2];r=random.Random(seed);x0=min(q[0] for q in L)-26+MARGEM;x1=max(q[2] for q in L)+26+MARGEM;y0=min(q[1] for q in L)-8+BARRA;y1=max(q[3] for q in L)+8+BARRA;x0=max(0,x0);x1=min(W,x1);P=[];I=[];fx,fy=faceta
    for b in range(int((y1-y0)/fy)+2):
        for a in range(int((x1-x0)/fx)+2):X=x0+(a+r.uniform(-.1,1.1))*fx;Y=y0+(b+r.uniform(-.1,1.1))*fy;P.append((X,Y*1.45));I.append(next((k for k,q in enumerate(L) if q[0]<=X-MARGEM<q[2] and q[1]<=Y-BARRA<q[3]),-1))
    yy,xx=np.mgrid[y0:y1,x0:x1].astype(float);k=np.array(I)[cKDTree(np.array(P)).query(np.stack([xx.ravel(),(yy*1.45).ravel()],1))[1]].reshape(yy.shape);S=[]
    for i in sorted(range(len(L)),key=lambda i:(L[i][3],L[i][0])):
        q=L[i];m=k==i;m=nd.distance_transform_edt(np.pad(m,1),sampling=(.60,1.))[1:-1,1:-1]>r.uniform(*folga);m=nd.median_filter(m,3)
        if m.sum()<60:continue
        a,b=np.where(m.any(1))[0][[0,-1]];e,f=np.where(m.any(0))[0][[0,-1]];fa=r.randrange(*face);po=r.randrange(8,24) if frente is not None and q[3]>=frente else 0;m=np.pad(m[a:b+1,e:f+1],((2,fa+po+6),(2,2)));h,w=m.shape;t=vazio(w,h);o=vazio(w,h);cola(t,tex[y0+a-2:y0+a-2+h,x0+e-2:x0+e-2+w],0,0)
        g=1+r.uniform(-.10,.07);al=r.randrange(-sobe,sobe+1);g-=al*.018;o[m]=t[m];o[m,3]=255;o[m,:3]=np.clip(t[m][:,:3]*g,0,255);z=m&(~np.roll(m,1,0)|~np.roll(m,1,1));o[z,:3]=np.clip(o[z,:3]*.72+p[-1]*.28,0,255);z=m&~np.roll(m,-1,1);o[z,:3]=(o[z,:3]*.86).astype(np.uint8);z=m&~np.roll(m,-1,0);o[z,:3]=np.clip(o[z,:3]*.52+p[-2]*.48,0,255)
        pr=np.full((h,w),99);u=(np.arange(w)-w*r.uniform(.35,.65))/(w*.46);lim=fa*(.62+.66*linha(w,11,seed+i,3))+po*np.clip(1-np.abs(u),0,1)**1.2*(.55+.75*linha(w,7,seed+i+3,2))
        for d in range(fa+po+5,0,-1):z=np.roll(m,d,0);z[:d]=False;pr[z]=d
        z=~m&(pr<=lim[None]);tf=.36+(ruido(w,h,8,18,seed+i)-.5)*.34-.024*pr-.06*u[None];tf=np.where(pr<2.5,tf-.08,tf);o[z]=cheia(w,h,p[:-2],tf,None,.1)[z]
        if mato is not None and r.random()<.55:
            n=ruido(w,2,17,2,seed+i+9)[0]
            for x in range(2,w-2):
                if r.random()<.36 and n[x]>.55:
                    ys=np.where(m[:,x])[0]
                    if len(ys):
                        for d in range(r.randrange(2,8)):
                            if ys[-1]+d<h:o[ys[-1]+d,x,:3]=mato[max(0,len(mato)-2-d//2)];o[ys[-1]+d,x,3]=255
        S.append((contorna(o,contorno),int(x0+e-3-MARGEM),int(y0+a-3-BARRA+al),q[4],((q[2]-q[0])//32,round((q[3]-q[1])/32))))
    return S
def balaustre2(h,p,seed):
    """um balaústre de mármore torneado, gasto"""
    w=9;o=vazio(w,h);yy,xx=grade(w,h);u=yy/(h-1);l=1.5+2.4*np.sin(np.clip((u-.16)/.60,0,1)*np.pi)**1.3+1.6*(u<.12)+1.8*(u>.86);X=xx-4;m=np.abs(X)<=l;t=.70-.13*X/1.2*.8+(ruido(w,h,4,5,seed)-.5)*.3;t=np.where((u>.12)&(u<.17),t-.25,t);o[m]=cheia(w,h,p,t)[m];return o
def parapeito(w,seed,p,mato=None,alto=27,passo=(58,86),falha=.16,rombos=(),cristal=None):
    """murada de mármore com pilares, balaústres e trechos caídos. rombos=[(x0,x1)] sem murada. Acompanha uma linha torta: nunca reta.
       cristal: peça posta no alto dos pilares (devolve a posição deles). A base fica na última linha"""
    r=random.Random(seed);H=alto+14;o=vazio(w,H);b0=H-1;xs=[r.randrange(4,30)]
    while xs[-1]<w-20:xs.append(xs[-1]+r.randrange(*passo))
    fora=lambda x:any(a<=x<=b for a,b in rombos);topo=b0-alto+4;B=[balaustre2(alto-11,p,seed+i) for i in range(4)];L=[]
    for a,b in zip(xs,xs[1:]):
        if fora((a+b)/2):continue
        quebrado=r.random()<falha;c0=a+6;c1=b-6 if not quebrado else a+6+int((b-a)*(.25+.35*r.random()))
        for x in range(c0+5,c1-3,11):
            if r.random()<.07:continue
            base(o,B[r.randrange(4)],x,b0-3)
        for y0,y1,k in ((topo,topo+5,.10),(b0-4,b0+1,-.04)):
            W=c1-c0+4;h=y1-y0;yy,xx=grade(W,h);t=.66+k-.30*yy/h+(fbm(W,h,14,5,seed+a+y0,2)-.5)*.42;t[0]+=.12;t[-1]-=.26;m=np.ones((h,W),bool)
            if quebrado:m&=xx<W-3-4*ruido(W,h,3,3,seed+a)[:, :]*1.5-yy
            q=cheia(W,h,p,t,m);cola(o,contorna(q,'%02x%02x%02x'%tuple(p[0]))[:, :],c0-1,y0-1)
        if quebrado: # pedaços no chão
            for _ in range(3):q=pedra_solta(r.randrange(7,14),r.randrange(5,8),seed+a+_,p,9);base(o,q,c1+r.randrange(6,24),b0+1)
    for x in xs:
        if fora(x) or r.random()<falha*.5:continue
        q=vazio(15,alto+6);yy,xx=grade(15,alto+6);X=np.abs(xx-7);m=np.where(yy<4,X<6.5,np.where(yy>alto+1,X<7,X<5));t=.64-.05*(xx-7)+(fbm(15,alto+6,8,9,seed+x,2)-.5)*.4;t=np.where(yy<1.3,t+.2,t);t=np.where((yy>=4)&(yy<6),t-.28,t);q[m]=cheia(15,alto+6,p,t)[m];q=contorna(q,'%02x%02x%02x'%tuple(p[0]));base(o,q,x,b0+1);L.append(x)
    if mato is not None:trepadeira(o,seed+3,mato,w//46,(5,22))
    o,a=segue(o,(linha(w,46,seed+5,3)-.5)*9+(linha(w,11,seed+6,2)-.5)*4.4);return o,L
def frente_da_ponte(c,x0,x1,seed,p,mato=None,y0=157,frisa=None):
    """a beira da frente do tabuleiro: meio-fio claro lascado e, embaixo, a face de pedra que desce para os arcos. x em px do mapa"""
    a=max(0,x0+MARGEM);b=min(LARG,x1+MARGEM);w=b-a;H=c.terra.shape[0];yy=np.arange(H)[:,None]-BARRA;l=y0+(linha(w,34,seed,3)-.5)*6+(ruido(w,2,9,2,seed+1)[0]>.80)*2;m=(yy>=l);f=alvenaria(np.ones((H,w),bool),seed+2,p[:-1],(9,13),(20,44),.2,2.6,0,.02);f=escuro(f,.62);o=c.terra[:,a:b];o[m]=f[m]
    z=m&(yy<l+6);t=.78-.09*(yy-l)+(fbm(w,H,16,5,seed+3,2)-.5)*.4;q=cheia(w,H,p,t,None,.15);o[z]=q[z];s=m&(yy>=l+6)&(yy<l+9);o[s,:3]=(o[s,:3]*.5).astype(np.uint8);z=m&(yy<l+1);o[z,:3]=p[-1];jx=(np.arange(w)+(ruido(w,2,40,2,seed+4)[0]*30).astype(int))%37==0;z=z|(m&(yy<l+6)&jx[None]);o[m&(yy<l+6)&(yy>=l+1)&jx[None],:3]=p[1]
    if frisa is not None:z=m&(yy>=l+12)&(yy<l+15)&(fbm(w,H,40,30,seed+6,3)>.42);o[z]=cheia(w,H,frisa,.5+.4*(ruido(w,H,8,3,seed+7)-.5))[z]
    if mato is not None:
        r=random.Random(seed+8)
        for X in range(w):
            if r.random()<.20 and ruido(w,2,30,2,seed+9)[0][X]>.45:
                Y=int(l[X])+BARRA
                for j in range(r.randrange(3,13)):
                    if Y+j<H:o[Y+j,X,:3]=mato[max(0,len(mato)-2-j//3)]
def arcos(w,h,seed,p,vao=128,pe=44,cor_=None):
    """arcos da ponte embaixo do tabuleiro, só para tela em pé: aduelas claras na beira e pilares que somem na bruma. Repete em vao+pe"""
    yy,xx=grade(w,h);L=vao+pe;u=np.abs(((xx+L/2)%L)-L/2);r=vao/2;y0=10;m=np.where(yy<y0+r,(u/r)**2+((y0+r-yy)/r)**2<1,u<r-(yy-y0-r)*.03);m=quebra(m,seed,2,12);a=alvenaria(~m,seed+1,p,(9,14),(18,38),.2,3.4,0,.02);d=nd.distance_transform_edt(~m);an=np.arctan2(np.maximum(0,y0+r-yy),u+.01);z=(d>0)&(d<11+1.5*(np.floor(an*9)%2))&(yy<y0+r+4);t=.70-.05*d+(ruido(w,h,7,7,seed+3)-.5)*.4-.4*((an*9)%1<.12);a[z]=cheia(w,h,p,t)[z];k=.62-.30*np.clip(yy/h,0,1);k=np.floor((k+(bay(h,w)-.5)*.04)*16)/16;a[...,:3]=(a[...,:3]*k[...,None]).astype(np.uint8)
    if cor_:f=np.clip((yy/h-.35)/.65,0,1);q=(np.floor((f+(bay(h,w)-.5)*.10)*8)/8)[...,None];q=np.clip(q,0,1);a[...,:3]=np.where(a[...,3:]>0,a[...,:3]*(1-q)+pal(cor_)[0]*q,0).astype(np.uint8)
    return a
# ---------- mosaico ----------
def tessela(w,h,seed,lx=4,ly=3):
    """tom de cada pedrinha de um mosaico (-.5 a .5), em fiadas que ondulam de leve e sem junta marcada: de longe é um pano só"""
    yy,xx=np.mgrid[0:h,0:w];l=(yy+(ruido(w,h,40,14,seed)*4).astype(int))//ly;k=(xx+(l*7)%lx+(ruido(w,h,26,9,seed+1)*4).astype(int))//lx;return np.random.RandomState(seed+2).rand(512,1024)[l%512,k%1024]-.5
def caiu(o,z,d,seed,cama,cores):
    """onde as pedrinhas soltaram: a cama de argamassa, funda, com sombra na beira de cima e umas pedrinhas perdidas em volta"""
    H,W=z.shape;ts=tessela(W,H,seed+5);t=.56+(fbm(W,H,14,6,seed,2)-.5)*.5+.34*ts;v=o.copy();o[z]=cheia(W,H,cama,t,None,.05)[z];fica=z&(ts>.36);o[fica]=v[fica];s=z&~fica&~np.roll(z,1,0);o[s,:3]=cama[0];b=~z&np.roll(z,1,0);o[b,:3]=cama[-1];ys,xs=np.where(nd.binary_dilation(z,iterations=9)&~nd.binary_dilation(z,iterations=1));r=random.Random(seed)
    for _ in range(len(xs)//70):i=r.randrange(len(xs));y,x=ys[i],xs[i];o[y:y+2,x:x+2,:3]=r.choice(cores);o[min(H-1,y+2),x:x+2,:3]=cama[0]
def faixa_de_mosaico(o,yc,esp,seed,claro,azul,ouro,cama,rombos=(),passo=30,onde=None):
    """faixa de tesselas embutida no piso: campo azul com a onda de ouro e um ponto claro em cada vale, filete claro e de ouro nas duas
       beiras. yc: linha do meio (y por coluna) · rombos=[(x da coluna, meia largura)]: os poucos lugares em que ela falta · onde: máscara"""
    H,W=o.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(float);d=yy-yc[None];e=esp/2.;b=np.abs(d);ts=tessela(W,H,seed);ga=(fbm(W,H,90,40,seed+3,3)-.5);m=b<e
    if onde is not None:m&=onde
    a=e-3.4;A=a*.66;fa=2*np.pi*xx/passo;q=cheia(W,H,azul,.50+.26*ts+.55*ga,None,.05);z=np.abs(d-A*np.sin(fa))/np.sqrt(1+(A*2*np.pi/passo*np.cos(fa))**2)<1.15;q[z]=cheia(W,H,ouro,.70+.28*ts+.4*ga,None,.05)[z]
    s=np.where(np.floor(xx/passo*2)%2==0,1,-1);X=((xx/passo)%.5-.25)*passo;z=(X/2.3)**2+((d+s*a*.42)/1.5)**2<1;q[z]=cheia(W,H,azul,.86+.2*ts,None,.05)[z]
    z=(b>=e-3.2)&(b<e-2.0);q[z]=cheia(W,H,ouro,.60+.3*ts+.4*ga,None,.05)[z];z=(b>=e-2.0)&(b<e-.9);q[z]=cheia(W,H,claro,.84+.24*ts+.3*ga,None,.05)[z];z=b>=e-.9;q[z,:3]=np.where((d<0)[z][:,None],cama[1],cama[-1]);fa_=z&(ruido(W,H,9,40,seed+7)>.66);q[fa_]=o[fa_];o[m]=q[m] # o rejunte some aqui e ali
    for i,(x,l) in enumerate(rombos):z=((xx-x-3*np.sin(d*.8))/l)**2+(d/(e*1.6))**2+ts*1.1+(fbm(W,H,15,8,seed+40+i,2)-.5)*.8<.95;caiu(o,z&m,d,seed+50+i,cama,[azul[3],azul[2],ouro[4]])
def medalhao(o,cx,cy,rx,ry,seed,claro,azul,ouro,cama,falta=()):
    """o sol no eixo do templo, em mosaico: aro azul com pontos de ouro, dezesseis raios e o disco. Deitado no chão (ry menor que rx)"""
    H,W=o.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(float);X=(xx-cx)/rx;Y=(yy-cy)/ry;r=np.hypot(X,Y);an=np.arctan2(Y,X);ts=tessela(W,H,seed);ga=fbm(W,H,60,30,seed+3,3)-.5;m=r<1;q=cheia(W,H,claro,.80+.20*ts+.5*ga,None,.05)
    n=16;k=np.round(an/(2*np.pi/n));da=np.abs(an-k*2*np.pi/n)*r;comp=np.where(k%2==0,.76,.58);z=(r>.30)&(r<comp)&(da<.074*np.clip(1-(r-.30)/(comp-.30),0,1)**.8+.008);q[z]=cheia(W,H,ouro,.62+.26*ts+.4*ga+.10*(k%2==0),None,.05)[z];z=(r<.30);q[z]=cheia(W,H,azul,.50+.26*ts,None,.05)[z];z=r<.245;q[z]=cheia(W,H,ouro,.74-.16*(X+Y)/.25+.22*ts,None,.05)[z];z=r<.12;q[z]=cheia(W,H,ouro,.90+.12*ts,None,.05)[z]
    z=(r>.80);q[z]=cheia(W,H,azul,.48+.26*ts+.5*ga,None,.05)[z];n=28;k=np.round(an/(2*np.pi/n));da=np.abs(an-k*2*np.pi/n);z=(np.abs(r-.892)<.030)&(da<.052);q[z]=cheia(W,H,ouro,.80+.2*ts,None,.05)[z]
    for a,b,p,t in ((.795,.825,ouro,.62),(.958,.985,ouro,.66)):z=(r>=a)&(r<b);q[z]=cheia(W,H,p,t+.3*ts+.4*ga,None,.05)[z]
    z=r>=.985;q[z,:3]=np.where((Y<0)[z][:,None],cama[0],cama[-1]);o[m]=q[m]
    for i,(a,b,l) in enumerate(falta):z=m&(((X-a)/l)**2+((Y-b)/(l*1.1))**2+ts*1.1+(fbm(W,H,15,8,seed+40+i,2)-.5)*.8<.95);caiu(o,z,Y,seed+50+i,cama,[azul[3],ouro[4],claro[4]])
# ---------- marcos do Éter ----------
def anel3d(o,cx,cy,R,eixo,phi,p,g=2,so=None):
    """aro de metal visto em perspectiva: gira `phi` em torno de um eixo inclinado; so=1 metade da frente, -1 a de trás"""
    n=int(R*7);th=np.arange(n)/n*2*np.pi;x=np.cos(th)*math.cos(phi);y=np.sin(th);z=np.cos(th)*math.sin(phi);c,s=math.cos(eixo),math.sin(eixo);X=(x*c-y*s)*R;Y=(x*s+y*c)*R;H,W=o.shape[:2];k=len(p)
    for i in range(n):
        f=z[i]>=0
        if so is not None and (so>0)!=f:continue
        t=(.62 if f else .26)+.26*(-Y[i]/R)*.6-.18*(X[i]/R)
        for a in range(-g+1,g):
            for b in range(-g+1,g):
                if abs(a)+abs(b)>g:continue
                U=int(round(cx+X[i]))+a;V=int(round(cy+Y[i]))+b
                if 0<=U<W and 0<=V<H:o[V,U,:3]=p[max(0,min(k-1,int((t-.13*(a+b)/g)*k)))];o[V,U,3]=255
def esfera_armilar(R,n,ouro,luz_,noite):
    """a máquina do eclipse: aros de ouro que giram em volta de um sol de cristal, com a lua negra dando a volta. n quadros que se repetem"""
    W=2*R+12;o=vazio(W*n,W);c=W/2-.5;yy,xx=grade(W,W)
    for q in range(n):
        f=vazio(W,W);a=q/n;fi=a*np.pi;lx=math.cos(a*6.2832)*R*.44;lz=math.sin(a*6.2832);A=[(0.0,.0,1.0,3),(.42,fi,.86,2),(-.62,-fi+1.0,.72,2),(1.25,fi+.6,.58,2)]
        for e,ph,r,g in A:anel3d(f,c,c,R*r,e,ph,ouro,g,-1)
        def bola(x,y,r,p,s=.0):
            d=np.hypot(xx-x,yy-y);m=d<r;t=.62-.34*((xx-x)*.6+(yy-y)*.7)/r+s-.18*(d>r-1.4);f[m]=cheia(W,W,p,t,None,.15)[m]
        lua=lambda:bola(c+lx,c+lz*R*.10,R*.15,noite)
        if lz<0:lua()
        bola(c,c,R*.23,luz_,.12)
        if lz>=0:lua()
        for e,ph,r,g in A:anel3d(f,c,c,R*r,e,ph,ouro,g,1)
        cola(o,contorna(f,'1a1026')[1:-1,1:-1],q*W,0)
    return o
def tolo_partido(w,h,seed,p,mato=None,escuro_='141a3c',teto=1):
    """templo redondo de colunas com metade da cúpula caída. A frente é aberta: por dentro só se vê o céu e as colunas de trás"""
    o=vazio(w,h);cx=w/2;base_=h-1;R=w*.40;top=int(h*.40);r=random.Random(seed)
    for k in range(3):W=int(w*(1-.07*(2-k)))-2;H=6;q=vazio(W,H);yy,xx=grade(W,H);t=.66-.24*xx/W+(fbm(W,H,18,5,seed+k,2)-.5)*.42;t[0]+=.2;t[-1]-=.3;q=cheia(W,H,p,t,(xx>ruido(2,H,2,3,seed+k)[:,:1]*4)&(xx<W-1-ruido(2,H,2,3,seed+k+9)[:,:1]*4));base(o,contorna(q,'%02x%02x%02x'%tuple(p[0]))[1:],cx,base_-(2-k)*5+1)
    pe=base_-12
    for a in (-.52,.0,.50):base(o,escuro(pilar(pe-top-6,5,p,seed+int(a*10)+40,canal=0),.55),cx+math.sin(a*2.0)*R*.86,pe-3)
    # entablamento em arco e cúpula
    yy,xx=grade(w,h);X=(xx-cx)/R;cur=top+7*(1-np.clip(np.abs(X),0,1)**2)**.5;m=(np.abs(X)<1.08)&(yy>=cur-10)&(yy<cur+3);t=.60-.26*X+(fbm(w,h,14,6,seed+5,3)-.5)*.5;t=np.where(yy<cur-8,t+.2,t);t=np.where((yy>=cur-3)&(yy<cur-1),t-.24,t);quebra_=(xx>w*.70+(ruido(w,h,7,7,seed+6)-.5)*18+(yy-top)*.5)
    if teto:
        d=np.hypot(X/1.0,(yy-top+2)/(top*.94));z=(d<1)&(yy<cur-9);tz=.62-.34*X-.10*np.abs(np.sin(np.arcsin(np.clip(X/np.maximum(.05,np.sqrt(np.clip(1-((yy-top+2)/(top*.94))**2,0,1))),-1,1))*4))+(fbm(w,h,12,12,seed+7,3)-.5)*.42;tz=np.where(d>.95,tz+.12,tz);z&=~quebra_;o[z]=cheia(w,h,p,tz)[z];dd=z&nd.binary_dilation(quebra_&(d<1),iterations=2);o[dd,:3]=p[2]
    m&=~(quebra_&(xx>w*.80));o[m]=cheia(w,h,p,t)[m];o=contorna(o,'%02x%02x%02x'%tuple(p[0]))[1:-1,1:-1]
    for i,a in enumerate((-.98,-.60,.18,.62,1.0)):
        al=pe-top-2 if i!=3 else int((pe-top)*.55);base(o,pilar(al,6,p,seed+i+50,quebrado=1 if i==3 else 0,canal=3),cx+a*R*.98,pe+2)
    for _ in range(5):q=pedra_solta(r.randrange(10,24),r.randrange(7,13),seed+60+_,p,10);base(o,q,cx+R*(.35+.75*r.random()),base_+1)
    if mato is not None:trepadeira(o,seed+70,mato,w//13,(6,30))
    return o
def aqueduto(w,h,seed,p,vao=74,pe=17,musgo=None):
    """aqueduto de arcos em ruína, visto de longe: o canal em cima, o fim partido à direita"""
    yy,xx=grade(w,h);L=vao+pe;u=np.abs((xx%L)-L/2);r=vao/2;topo=15+(linha(w,60,seed,3)-.5)*7+(linha(w,14,seed+8,2)-.5)*4;a=u<r;furo=a&((yy-topo-16)/(r*1.05)>1-np.sqrt(np.clip(1-(u/r)**2,0,1)));m=(yy>=topo)&~quebra(furo,seed,2,10);fim=w-26-(yy-topo)*.45+(ruido(w,h,9,9,seed+1)-.5)*22;m&=xx<fim;ini=8+(yy*.10)+(ruido(w,h,9,9,seed+2)-.5)*10;m&=xx>ini
    o=alvenaria(m,seed+3,p,(8,12),(14,30),.2,2.2,0,.03);k=1-.42*np.clip((yy-topo)/h,0,1)-.16*(u>r-2)*0;o[...,:3]=(o[...,:3]*k[...,None]).astype(np.uint8);z=m&(yy<topo+3);o[z,:3]=p[-2];z=m&(yy>=topo+9)&(yy<topo+12);o[z,:3]=np.clip(o[z,:3]*1.25,0,255).astype(np.uint8);z=m&(yy>=topo+12)&(yy<topo+14);o[z,:3]=(o[z,:3]*.6).astype(np.uint8)
    if musgo is not None:trepadeira(o,seed+4,musgo,w//22,(6,34))
    return o,int(topo[w-40]+5)
# ---------- marcos das Harpias ----------
def graveto(o,x0,y0,x1,y1,curva_,esp,p,t):
    """um galho seco curvo: fio claro em cima, sombra embaixo"""
    H,W=o.shape[:2];L=max(2,int(math.hypot(x1-x0,y1-y0)));nx,ny=-(y1-y0)/L,(x1-x0)/L;n=len(p)
    for i in range(L+1):
        u=i/L;b=4*u*(1-u)*curva_;x=x0+(x1-x0)*u+nx*b;y=y0+(y1-y0)*u+ny*b;e=esp*(1-.45*abs(u*2-1)**2);a=int(round(e))+1
        for j in range(-1,a+1):
            X=int(round(x));Y=int(round(y-e/2+j))
            if not(0<=X<W and 0<=Y<H):continue
            if j==-1:continue
            c=t+(1 if j==0 else 0 if j<a-1 else -1 if j==a-1 else -2);o[Y,X,:3]=p[max(0,min(n-1,c))];o[Y,X,3]=255
def apara_par(*L):
    """apara várias peças do mesmo tamanho pela caixa que serve a todas"""
    m=np.any([a[...,3]>0 for a in L],0);ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0];return tuple(a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1] for a in L)
def ninho(w,h,seed,p,boca=.26,cheio=1.0,penas=None,dentro=None):
    """ninho gigante de galhos trançados, visto de lado e um pouco de cima. boca: altura da abertura em fração da altura.
       Devolve (parte de trás com o fundo escuro, parte da frente): os ovos entram no meio"""
    r=random.Random(seed);M=16;W=w+2*M;H=h+2*M;cx=W/2;ry=h*boca/2;y0=M+ry+2;R=w/2.;prof=h-ry-3;tr=vazio(W,H);fr=vazio(W,H);yy,xx=grade(W,H);X=(xx-cx)/R
    el=lambda k:(X/k)**2+((yy-y0)/(ry*k))**2<1;d=dentro if dentro is not None else p[:3];tr[el(1.)]=cheia(W,H,d,.55-.45*(yy-y0+ry)/(2*ry)+(fbm(W,H,9,5,seed,2)-.5)*.5)[el(1.)]
    def aro(o,a0,a1,n,k0,k1,t0,t1): # galhos deitados ao longo da beira
        for _ in range(n):
            a=a0+(a1-a0)*r.random();k=k0+(k1-k0)*r.random();l=(.16+.26*r.random())*(1 if r.random()<.85 else 1.7);b=a+l*r.choice((-1,1));x,y=cx+math.cos(a)*R*k,y0+math.sin(a)*ry*k;u,v=cx+math.cos(b)*R*k,y0+math.sin(b)*ry*k;graveto(o,x,y+r.uniform(-1.5,1.5),u,v+r.uniform(-2.5,2.5),r.uniform(-3,3),r.choice((1,1.6,2.2)),p,r.randrange(t0,t1))
    aro(tr,math.pi*1.02,math.pi*1.98,int(w*.34),.95,1.06,2,5)
    # corpo: do pé escuro para a beira clara
    m=(yy>=y0)&(np.abs(X)<1)&(yy<y0+prof*np.sqrt(np.clip(1-np.abs(X)**2.6,0,1))+ry*np.sqrt(np.clip(1-X*X,0,1))*.4);fr[m]=cheia(W,H,p,.10+(fbm(W,H,8,4,seed+1,2)-.5)*.2)[m];N=int(w*h*.085*cheio)
    for i in range(N):
        v=1-(i/N)**.9 if i<N*.8 else r.random()*.45;v=min(1,max(0,v+(r.random()-.5)*.2));u=(r.random()*2-1)*.99;lar=math.sqrt(max(0,1-(v*.93)**2.2));x=cx+u*R*lar;y=y0+ry*math.sqrt(max(0,1-u*u))*(1-v*.5)+v*(prof-ry*.4)*1.0;a=u*-.55*(1-v*.3)*(.5+v)+r.gauss(0,.24)+(r.choice((-1,1))*.8 if r.random()<.10 else 0);l=r.uniform(12,34)*(.7+.5*lar);lz=.30+.36*(1-v)-.16*u+(r.random()-.5)*.34;t=int(max(1,min(len(p)-2,lz*len(p))));dx,dy=math.cos(a)*l/2,math.sin(a)*l/2;graveto(fr,x-dx,y-dy,x+dx,y+dy,r.uniform(-3.5,3.5),r.choice((1.2,1.8,1.8,2.6)),p,t)
    aro(fr,math.pi*.03,math.pi*.97,int(w*.42),.95,1.07,4,len(p)-1)
    for _ in range(int(w*.09)): # pontas que escapam
        s=r.choice((-1,1));u=s*r.uniform(.55,1.0);x=cx+u*R;y=y0+ry*math.sqrt(max(0,1-min(1,u*u)))+r.uniform(-2,prof*.35);a=(-.35-r.random()*.7) if s>0 else math.pi+.35+r.random()*.7;l=r.uniform(8,20);graveto(fr if r.random()<.6 else tr,x,y,x+math.cos(a)*l,y+math.sin(a)*l,r.uniform(-2,2),1.4,p,r.randrange(3,len(p)-1))
    if penas is not None:
        for i in range(max(2,w//44)):
            s=r.choice((-1,1));u=r.uniform(-.96,.96);q=pena(r.randrange(17,27),seed+i,penas);q=q if r.random()<.5 else vira(q);o=fr if r.random()<.7 else tr;cola(o,q,cx+u*R-q.shape[1]//2,y0-ry*math.sqrt(1-u*u)*(1 if o is tr else -.6)-q.shape[0]*r.uniform(.55,.8))
    c='%02x%02x%02x'%tuple(p[0]);tr,fr=[entorta(q,seed+77,min(4.5,1+w*.014),.8,24,40) for q in (tr,fr)];return apara_par(contorna(tr,c)[1:-1,1:-1],contorna(fr,c)[1:-1,1:-1])
def pena(h,seed,p,larg=.25):
    """pena caída ou espetada, inclinada: haste clara, barbas falhadas e a ponta mais escura"""
    w=int(h*.95)|1;o=vazio(w,h);r=random.Random(seed);inc=r.uniform(.22,.70);yy,xx=grade(w,h);v=(h-1-yy)/(h-1);x0=w*.16+inc*(h-1-yy)*.75+np.sin(v*2.6)*h*.05;l=h*larg*np.sin(np.clip(v*1.04-.06,0,1)*np.pi)**.7*.5*(v>.20)+.45;X=xx-x0;m=np.abs(X)<=l;m&=~((((yy+np.abs(X)*1.4).astype(int)+seed)%7==0)&(np.abs(X)>l*.40)&(v>.3));t=.74-.30*(X>0)-.34*np.clip((v-.62)/.38,0,1)-.10*(v<.3);o[m]=cheia(w,h,p,t)[m];z=m&(np.abs(X)<.55);o[z,:3]=p[-1];return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def ovo(w,h,seed,p,manchas,rachado_=0):
    """ovo grande malhado, com a luz de cima e da esquerda"""
    o=vazio(w,h);yy,xx=grade(w,h);v=(yy-h*.56)/(h*.5);l=w/2*(1-.10*np.clip(-v,0,1));X=(xx-(w-1)/2)/l;V=np.where(v<0,v/1.12,v*1.14);d=X*X+V*V;m=d<1;t=.60-.30*X-.26*V-.18*(d>.82)+(fbm(w,h,8,8,seed,2)-.5)*.2;o[m]=cheia(w,h,p,t)[m];z=m&(fbm(w,h,7,6,seed+1,2)>.62);o[z]=cheia(w,h,manchas,t)[z]
    if rachado_:trinca(o,seed+2,p,5,comp=(8,18))
    return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def agulhao(w,h,seed,p,mato,ponta=.55,degraus=3,pe=1.25,folga=14):
    """torre de rocha alta e fina: colunas de pedra, beirais curtos com sombra embaixo e relva que escorre do alto"""
    M=folga;W=w+2*M;yy,xx=grade(W,h);v=yy/h;c=(W-1)/2+(linha(h,60,seed,2)-.5)[:,None]*w*.22;l=w/2*(ponta+(1-ponta)*v**.8)*(.80+.34*(ruido(2,h,2,22,seed+1)[:,:1]))*np.where(v>.9,1+(pe-1)*(v-.9)*4,1);topo=5+7*ruido(W,2,12,2,seed+2)[0]+np.clip(np.abs(xx-c)/l-.5,0,1)*16;R=random.Random(seed);m=(np.abs(xx-c)<l)&(yy>topo);B=[]
    for k in range(degraus):
        y=int(h*(.22+.62*(k+R.random()*.7)/degraus));s=1 if (k+seed)%2 else -1;lx=l[y,0] if l.ndim>1 else l;x=int((c[y,0] if c.ndim>1 else c)+s*float(np.ravel(lx)[0])*R.uniform(.72,.92));a=int(w*R.uniform(.14,.24))+4;B.append((x,y,a));m|=(np.abs(xx-x)/a)**1.6+np.where(yy<y,(y-yy)/3.,(yy-y)/(5.+a*.55))**1.2<1
    m=quebra(m,seed+3,3,9);o=escarpa(m,seed+4,p,5,6,.30);f=ruido(W,h,20,3,seed+6)>.86;z=m&f;o[z,:3]=(o[z,:3]*.7).astype(np.uint8)
    for x,y,a in B: # beiral: quina clara, sombra embaixo, tufo de relva
        d=(np.abs(xx-x)<a*.95)&m;z=d&(np.abs(yy-y+2+(ruido(W,h,6,6,seed+x)-.5)*5)<1);o[z,:3]=np.clip(o[z,:3]*1.35+8,0,255).astype(np.uint8);z=d&(yy>y+3)&(yy<y+7+6*ruido(W,h,5,9,seed+y));o[z,:3]=(o[z,:3]*.60).astype(np.uint8);g=(np.abs(xx-x)<a*.80)&(yy>=y-5)&(yy<y-1+7*ruido(W,2,4,2,seed+y+1)[0])&(ruido(W,h,5,4,seed+a)>.36)&nd.binary_dilation(m,iterations=2);o[g]=cheia(W,h,mato,.35+.5*ruido(W,h,4,3,seed+9+x)-.04*(yy-y))[g]
    q=(4+14*ruido(W,2,7,2,seed+10)[0]**1.6);g=m&(yy<topo+q);o[g]=cheia(W,h,mato,.92-.055*(yy-topo)+(ruido(W,h,3,4,seed+12)-.5)*.5)[g];xs=np.where((o[...,3]>0).any(0))[0];return o[:,xs[0]:xs[-1]+1]
def bandeira(w,h,n,seed,p,signo=None,rasgo=1.0,onda_=5.):
    """pano rasgado que bate no vento, preso à esquerda. n quadros que se repetem"""
    H=int(h+onda_*3)+4;o=vazio((w+3)*n,H);cor0='%02x%02x%02x'%tuple(p[0]);yy,xx=grade(w,h);fim=w*(1-.34*rasgo*ruido(2,h,2,5,seed)[:,:1])-(np.abs(yy-h/2)<h*.13)*w*.16*rasgo;fu=(fbm(w,h,8,6,seed+1,2)>.70)&(xx>w*.4)
    for q in range(n):
        f=vazio(w+3,H)
        for x in range(w):
            u=x/w;a=2*np.pi*(x/(w*.62)-q/n);dy=onda_*u**.7*math.sin(a)+onda_*.35*u*math.sin(2*a+1)+u*u*h*.16;ap=1-.10*u*(1+math.cos(a));l=.52+.30*math.cos(a)*u**.4
            for y in range(h):
                if x>=fim[y,0] or fu[y,x]:continue
                t=l-.14*(y/h)+(.0 if signo is None or not signo[int(y*signo.shape[0]/h),int(x*signo.shape[1]/w)] else .34);Y=int(round(onda_*1.3+2+dy+y*ap));
                if 0<=Y<H:f[Y,x+1,:3]=p[max(0,min(len(p)-1,int(t*len(p))))];f[Y,x+1,3]=255
        cola(o,contorna(f,cor0)[1:-1,1:-1],q*(w+3),0)
    return o
def velas_de_moinho(R,n,seed,mad,pano):
    """as quatro pás do moinho em n quadros (um quarto de volta: o desenho se repete)"""
    W=2*R+6;o=vazio(W*n,W);yy,xx=grade(W,W);c=W/2-.5
    for q in range(n):
        f=vazio(W,W)
        for k in range(4):
            a=(k+q/n)*np.pi/2+.35;co,se=math.cos(a),math.sin(a);u=(xx-c)*co+(yy-c)*se;v=-(xx-c)*se+(yy-c)*co;furo=ruido(120,60,9,7,seed+k*3)[np.clip(v+10,0,59).astype(int),np.clip(u,0,119).astype(int)];l=np.sin(np.clip((u-R*.2)/(R*.8),0,1)*np.pi/2+.2)
            pn=(v>1)&(v<12)&(u>R*.24)&(u<R-2-3*(furo>.5))&(furo<(.74 if k!=2 else .52));t=.60-.05*(v-6)+.12*se-.10*((u.astype(int)%10)<2)+(furo-.5)*.3;f[pn]=cheia(W,W,pano,t)[pn]
            z=((np.abs(v)<1.5)&(u>2)&(u<R))|((np.abs(v-12)<.8)&(u>R*.24)&(u<R-3))|((np.abs((u-R*.24)%(R*.19))<.9)&(v>0)&(v<13)&(u>R*.22)&(u<R-2));t=.55-.14*v*.3+.14*(v<0);f[z]=cheia(W,W,mad,t)[z]
        d=np.hypot(xx-c,yy-c);z=d<5;f[z]=cheia(W,W,mad,.7-.07*(xx-c)-.05*(yy-c))[z];cola(o,contorna(f,'%02x%02x%02x'%tuple(mad[0]))[1:-1,1:-1],q*W,0)
    return o
def moinho(w,h,seed,p,telha,mato=None,janela=None):
    """torre do moinho: pedra em fiadas que afina para cima, telhado de lascas meio caído, porta fechada e janela"""
    o=vazio(w,h);yy,xx=grade(w,h);c=(w-1)/2;top=int(h*.24);v=(yy-top)/(h-top);l=w*(.27+.13*np.clip(v,0,1)**1.2);X=(xx-c)/l;m=(np.abs(X)<1)&(yy>=top)&(yy<h);m=quebra(m,seed,1.6,8);a=alvenaria(m,seed+1,p,(7,11),(12,24),.22,2.4,0,.02);k=np.clip(1.12-.42*(X+.25)**2-.30*np.clip(X,0,1),.35,1.15);k=np.floor((k+(bay(h,w)-.5)*.06)*14)/14;a[...,:3]=np.clip(a[...,:3]*k[...,None],0,255);o[m]=a[m]
    t=(yy<top+5)&(yy>2)&(np.abs(xx-c)<(yy+2)*(w*.36)/(top+5)+2*(ruido(w,h,4,4,seed+2)-.5)*3);t&=~((xx-c>w*.06)&(yy<top*.75)&(fbm(w,h,10,9,seed+3,2)>.50));fi=((yy+((xx/6).astype(int)%2)*2).astype(int)%6);T=.62-.40*(xx-c)/(w*.4)-.26*(fi<1)+.14*(fi==1)+(ruido(w,h,6,5,seed+4)-.5)*.35;o[t]=cheia(w,h,telha,T)[t]
    b=(yy>=h-26)&(np.abs(xx-c+2)<8-np.clip(h-20-yy,0,9)**2*.09);porta(o,b,telha[:5],None,seed+5,3,3);e=nd.binary_dilation(b,iterations=2)&~b&m;o[e]=cheia(w,h,p,.78)[e]
    if janela is not None:z=(np.abs(xx-c-1)<3)&(np.abs(yy-(top+18))<4);o[z,:3]=pal(janela)[0];z=nd.binary_dilation(z)&~z;o[z,:3]=p[0]
    if mato is not None:trepadeira(o,seed+6,mato,7,(8,30));musgo_em(o,seed+7,mato,.5,(1,4))
    return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def chuva(seed,cor_,w=128,h=160,n=10,gotas=30,comp=(7,15)):
    """ladrilho de chuva fina e inclinada em n quadros: cai 2 alturas e anda 1 largura por volta, então emenda sem salto"""
    r=random.Random(seed);p=pal(cor_);o=vazio(w*n,h);G=[(r.randrange(w),r.randrange(h),r.randrange(*comp),r.randrange(len(p))) for _ in range(gotas)]
    for q in range(n):
        for x,y,l,c in G:
            for j in range(l):X=int(x-w*q/n-j*-.40*-1+0)%w;Y=int(y+2*h*q/n+j)%h;o[Y,q*w+X,:3]=p[c];o[Y,q*w+X,3]=255
    return o
def cai_chuva(c,folha_,n,f,ys,por_s,frente,rep=128):c.quadros([(folha_,n,rep//2,y,por_s) for y in ys],f,rep,frente=frente)
def respinga(c,seed,n,cores,y0=12,y1=168,por_s=11):
    """a chuva batendo no chão: a gota salta, abre um anel achatado e some. Cada ponto no seu tempo, e só os da tela são desenhados"""
    p=pal(cores);F=['...........|.....2.....|....232....|.....3.....|...........|...........','...2...2...|....3.3....|.....3.....|....131....|...........|...........','...........|..2.....2..|...3.3.3...|..1.....1..|...13.31...|...........','...........|...........|..12...21..|.1.......1.|..12...21..|...........','...........|..1.....1..|1.........1|1.........1|..1.....1..|...........'];S=vazio(11*9,6);r=random.Random(seed);L=[]
    for q,k in enumerate(F):
        for y,l in enumerate(k.split('|')):
            for x,v in enumerate(l):
                if v!='.':S[y,q*11+x,:3]=p[int(v)-1];S[y,q*11+x,3]=255
    while len(L)<n:x=r.randrange(-130,2180);y=int(y0+(y1-y0)*r.random()**.8);L.append((S,9,x,y,por_s+r.random()*3,r.randrange(9)))
    c.quadros(L)
def raio(w,h,seed,p,cor_nuvem,quadros_=5,vazios=70):
    """relâmpago ao longe: a nuvem acende por trás e o risco aparece em dois quadros. A folha tem a largura toda (2048) para o resto do ciclo ser vazio"""
    o=vazio(2048,h);yy,xx=grade(w,h);r=random.Random(seed);nz=fbm(w,h,26,16,seed,3);luz=np.clip(1-np.hypot((xx-w/2)/(w*.5),(yy-h*.26)/(h*.34)),0,1)*(.45+1.0*nz);B=bay(h,w);pc=pal(cor_nuvem);R=[]
    def risco(x,y,a,c,g):
        for _ in range(c):
            a+=(r.random()-.5)*1.1;a=a*.86+1.57*.14;x+=math.cos(a)*1.4;y+=math.sin(a)*1.4;R.append((x,y,g))
            if g>1 and r.random()<.05:risco(x,y,a+r.choice((-.8,.8)),int(c*.35),1)
    risco(w*.52,h*.20,1.57,int(h*.62),2)
    for q,(f,g) in enumerate(((.55,0),(1.0,2),(.75,1),(.30,0),(.6,0))):
        I=luz*f;k=np.clip(np.floor(I*len(pc)*1.5+(B-.5)*.9),0,len(pc)).astype(int);z=k>0;a=vazio(w,h);a[z,:3]=pc[k[z]-1];a[z,3]=255
        if g:
            for x,y,e in R:
                X,Y=int(x),int(y)
                if 1<=X<w-1 and 0<=Y<h:
                    a[Y,X]=(*p[-1 if g>1 else -2],255)
                    if e>1:
                        a[Y,X+1]=(*p[-2],255)
                        if g>1 and a[Y,X-1,3]==0:a[Y,X-1]=(*p[1],255)
        cola(o,a,q*w,0)
    return o
def relampago(c,folha_,w,n,f,rep,x,y,por_s,atraso=0):
    """n = quadros do ciclo, contando os vazios: os que passam do fim da folha não desenham nada"""
    i=c.peca(folha_)
    if len(c.pecas[i])<4:c.pecas[i].append(2048//w)
    c.op('q',f,rep,[[i,n,int(x)-w//2,int(y)-folha_.shape[0],por_s,atraso]])
def cirros(w,h,seed,p,dens=.5,estica=(210,8)):
    """nuvem rasgada pelo vento, em fiapos compridos. Repete na largura"""
    n=fbm(w,h,estica[0],estica[1],seed,4,True,.55);y=np.arange(h)[:,None]/h;t=(n-(1-dens)*.5-.22)*3.2*np.sin(np.pi*np.clip(y,0.02,.98))**.5;z=t+(bay(h,w)-.5)*.05>.12;o=vazio(w,h);o[z]=cheia(w,h,p,t*1.2,None,.10)[z];return o
def poca(c,L,seed,est,ceu_,mistura,prof=1.4):
    """poças rasas no caminho: espelham o céu e fazem anel com a chuva. L=[(x,y,meia largura,meia altura)]"""
    for i,(x,y,a,b) in enumerate(L):
        w=int(a*2.3);h=int(b*2.5);yy,xx=grade(w,h);m=quebra(((xx-w/2)/a)**2+((yy-h/2)/b)**2<1,seed+i,2.6,12);R=Rio.da_mascara(m,x-w//2,y-h//2,seed+i);R.mapa(vazio(LARG,HOR+28),0,est,ceu_=ceu_,mistura=mistura,m_f=.25,fundo=prof,raso=1.0,rasura=3,longe=.4,beira_forte=.25,agita=.7);c.mapas.append(R.p);T=c.terra;X=x-w//2+MARGEM;Y=y-h//2+BARRA;b_=nd.binary_dilation(np.pad(m,2),iterations=2)&~np.pad(m,2);s=T[Y-2:Y+h+2,X-2:X+w+2];s[b_,:3]=(s[b_,:3]*.66).astype(np.uint8);c.op('a',len(c.mapas)-1)
def cordao_de_penas(w,barriga,seed,penas,corda,cada_=10):
    """corda frouxa com penas penduradas, para balançar inteira"""
    r=random.Random(seed);H=barriga+30;o=vazio(w,H);x=5
    ys=lambda X:3+4*barriga*(X/(w-1))*(1-X/(w-1))
    while x<w-5:q=pena(r.randrange(12,21),seed+x,penas)[::-1];cola(o,q,x-q.shape[1]//2,int(ys(x)));x+=cada_+r.randrange(-3,5)
    for X in range(w):Y=int(ys(X));o[Y,X,:3]=corda[2 if X//2%2 else 1];o[Y+1,X,:3]=corda[0];o[Y:Y+2,X,3]=255
    return o
def estaca_torta(h,seed,p,corda,inc=0.,r=3.2):
    """poste de madeira torto com corda enrolada perto do alto"""
    w=26+int(abs(inc)*2);o=vazio(w,h);c=w/2;tubo(o,[(c-inc,h+2,r+.8),(c-inc*.4,h*.55,r),(c+inc,1.5,r-.6)],p,seed,casca=.7);m=o[...,3]>0;y=int(h*.16)
    for j in range(6):
        xs=np.where(m[y+j])[0]
        if len(xs):o[y+j,xs[0]-1:xs[-1]+2,:3]=corda[(2,3,1,3,1,2)[j]];o[y+j,xs[0]-1:xs[-1]+2,3]=255
    return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def ossada_solta(k): return peca('curse_Bones_shadow1_%d'%k)
# ---------- marcos da Coroa ----------
def coluna_de_ouro(h,r,seed,p,ouro,quebrado=0,canal=4,curta=0):
    """coluna canelada de mármore com capitel e anel da base em ouro, como as da Coroa antiga"""
    a=pilar(h,r,p,seed,quebrado=quebrado,canal=canal);H=a.shape[0];yy=np.arange(H)[:,None];l=(a[...,:3].astype(float)@[.3,.59,.11])/255;z=(a[...,3]>0)&(l>.17)&((yy>H-14)&(yy<=H-8)|((yy>5)&(yy<13)&(not quebrado)));a[z,:3]=ouro[np.clip((l[z]*len(ouro)*1.02).astype(int),0,len(ouro)-1)];return a
def colunela(h,l,seed,p,ouro,quebrada=0):
    """coluna fina de fachada: fuste liso de luz redonda, capitel e base baixos em ouro e mármore"""
    w=l+9;o=vazio(w,h);yy,xx=grade(w,h);c=(w-1)/2;X=xx-c;m=np.abs(X)<=l/2;t=.66-.46*X/l+(fbm(w,h,5,12,seed,2)-.5)*.26-.16*((yy>=8)&(yy<11));m=m&(yy>=4)&(yy<h-4);o[m]=cheia(w,h,p,t)[m]
    for a,b,g,q,k in ((0,2,4,p,.10),(2,5,3,ouro,.06),(5,7,2,ouro,-.14),(h-6,h-4,2,ouro,.0),(h-4,h-2,3,ouro,-.12),(h-2,h,4,p,.0)):
        if quebrada and b<h/2:continue
        z=(np.abs(X)<=l/2+g-.5)&(yy>=a)&(yy<b);o[z]=cheia(w,h,q,.66+k-.40*X/(l+2*g))[z]
    if quebrada:cc=h*.30+X*quebrada*1.1+(ruido(w,2,3,2,seed+5)[0]-.5)*5;o[yy<cc]=0
    return o
def sol_de_ouro(R,n,seed,ouro,raios_=16,centro=None):
    """disco do sol em relevo, com uma onda de luz que dá a volta nos raios (8 quadros = um raio por quadro, sem tranco)"""
    W=int(R*3.3+4)|1;o=vazio(W*n,W);yy,xx=grade(W,W);c=W//2;X=xx-c;Y=yy-c;d=np.hypot(X,Y);a=np.arctan2(Y,X);k=np.round(a/(2*np.pi/raios_)).astype(int)%raios_;da=np.abs((a-np.round(a/(2*np.pi/raios_))*(2*np.pi/raios_)))*d;pc=centro if centro is not None else ouro
    for q in range(n):
        f=vazio(W,W);s=.5+.5*np.cos(2*np.pi*(q/n-k*2/raios_));comp=R*(1.16+.24*(k%2==0)+.24*s);z=(d>R*.96)&(d<comp)&(da<(1.7+.02*R)*np.clip((comp-d)/(comp-R*.9),.12,1)+.3);f[z]=cheia(W,W,ouro,.70-.16*(X+Y)/R*.5+.1*(d<R*1.1))[z]
        l=-(X*.6+Y*.8)/R;t=np.where(d<R*.50,.80+.18*l+.12*(d<R*.26),np.where(d<R*.60,.34+.2*l,np.where(d<R*.80,.62+.28*l-.16*(np.abs((a*8/np.pi)%2-1)<.24),np.where(d<R*.87,.32+.2*l,.66+.34*l))));t=t+.20*np.clip(np.cos(a-2*np.pi*q/n),0,1)**3*((d>R*.60)|(d<R*.44));z=d<R;f[z]=cheia(W,W,ouro,t+(fbm(W,W,6,5,seed,2)-.5)*.12)[z];z=d<R*.44;f[z]=cheia(W,W,pc,.74+.20*l-.10*(d/R)*2+.06*math.cos(2*math.pi*q/n))[z];cola(o,contorna(f,'%02x%02x%02x'%tuple(ouro[0]))[1:-1,1:-1],q*W,0)
    return o
def escadaria(w0,w1,h,n,seed,p,ouro,mato=None,faixa_=None,petalas=None,ladeira=26):
    """escadaria monumental vista de frente: cada degrau tem o piso claro, a quina gasta e o espelho na sombra, e estreita para o alto,
       com muretas inclinadas dos lados. faixa_: paleta do mosaico do meio. A base fica na última linha"""
    W=w0+2*ladeira+8;H=h+12;o=vazio(W,H);cx=W/2;yy,xx=grade(W,H);r=random.Random(seed);tor=(linha(W,56,seed,3)-.5)*4.6+(linha(W,17,seed+7,2)-.5)*1.8;al=np.array([1.35-.7*i/n for i in range(n)]);al=np.cumsum(al)/al.sum();al=np.concatenate([[0],al]);big=(fbm(W,H,60,30,seed+8,3)-.5)*.55
    for i in reversed(range(n)):
        b=H-1-h*al[i]+tor*(1-al[i]*.5);t=H-1-h*al[i+1]+tor*(1-al[i+1]*.5);l=(w0+(w1-w0)*(al[i]+al[i+1])/2)/2;m=(np.abs(xx-cx)<l)&(yy<=b)&(yy>t-1);v=(b-yy)/np.maximum(2,b-t);la=(ruido(W,2,6,2,seed+i+60)[0]>.80)*.16;esp=.50+la[None]
        tt=np.where(v>esp,.86-.13*(1-v),.50-.24*(1-v/np.maximum(.1,esp))-.04)+big+(ruido(W,H,9,3,seed+i)-.5)*.13-.10*(xx-cx)/l;q=(v>esp)&(v<esp+.20);tt=np.where(q,tt+.12,tt);tt=np.where((v<esp)&(v>esp-.22),tt-.12,tt)
        x0=r.randrange(0,60);ju=np.abs((xx-x0-np.floor((xx-x0)/54)*54)-27-14*np.sin(np.floor((xx-x0)/54)*2.4+i))<.7;tt=np.where(ju&(v<esp),tt-.20,tt);o[m]=cheia(W,H,p,tt)[m]
        if faixa_ is not None:
            g=l*.20;ga=fbm(W,H,46,26,seed+95,3)>.41;z=m&(np.abs(xx-cx)<g)&ga;lo=(np.abs(((xx-cx)%14)-7)+np.abs(v-.7)*8<4.5);tz=np.where(v>esp,.60,.26)+.20*lo+big*.6;o[z]=cheia(W,H,faixa_,tz)[z];z=m&(np.abs(np.abs(xx-cx)-g-.5)<1.1)&ga;o[z]=cheia(W,H,ouro,np.where(v>esp,.80,.42)+big*.4)[z]
    for s in (-1,1): # muretas em blocos
        x0=cx+s*(w0/2+ladeira*.40);x1=cx+s*(w1/2+ladeira*.22);u=np.clip((H-1-yy)/h,0,1);X=x0+(x1-x0)*u;g=ladeira*.46*(1-.40*u);m=(np.abs(xx-X)<g)&(yy>10-2*u);t=.58-.24*(xx-X)/g+big+(fbm(W,H,12,16,seed+40+s,3)-.5)*.3;t=np.where(xx-X<-g+2,t+.14,t);t=np.where(xx-X>g-2.4,t-.16,t);bl=((yy+(xx*s*.35)+5*np.sin(yy*.09)).astype(int)%23<1.2);t=np.where(bl,t-.24,t);o[m]=cheia(W,H,p,t)[m]
    if mato is not None:z=(o[...,3]>0)&(fbm(W,H,34,16,seed+51,3)+.10*(np.abs(xx-cx)/(w0/2))>.70)&(ruido(W,H,4,3,seed+52)>.36);o[z]=cheia(W,H,mato,.3+.6*ruido(W,H,3,3,seed+53))[z]
    if petalas is not None:
        for _ in range(w0//5):
            x=r.randrange(8,W-8);y=r.randrange(6,H-2)
            if o[y,x,3]:o[y,x:x+2,:3]=petalas[r.randrange(len(petalas))]
    o=entorta(np.pad(o,((3,3),(3,3),(0,0))),seed+55,1.25,.7,27,24);trinca(o,seed+54,p,w0//26,comp=(8,26));return contorna(recorta(o),'%02x%02x%02x'%tuple(p[0]))
def monte_do_trono(w,h,seed,p,mato,marm,ouro,cor_,f):
    """a Coroa vista de longe: montanha em terraços no céu, com a escadaria que serpenteia até o templo do sol"""
    o=vazio(w,h);yy,xx=grade(w,h);cx=w*.54;b=h-22;x=np.arange(w);alt=np.clip(1-np.abs((x-cx)/(w*.48))**.92,0,1);k=6;deg=(np.floor(alt*k)+np.clip((alt*k-np.floor(alt*k))*3.2,0,1))/k;top=b-(deg*.62+alt*.38)*(b-36)+(linha(w,20,seed,3)-.5)*7;baixo=b+np.sin(np.pi*x/(w-1))**.6*18*(.45+.95*linha(w,20,seed+1,3,g=.7));m=(yy>=top)&(yy<baixo)&(np.sin(np.pi*x/(w-1))>.03);a=escarpa(m,seed+2,p,5,9,.40);cola(o,a,0,0)
    for q in range(1,k): # beira de relva de cada terraço, que dá a volta na montanha
        Y=b-(q/k)*(b-36)*.93+5*np.sin(xx/w*9+q*2)+(linha(w,26,seed+q*3,2)-.5)*6;z=m&(np.abs(yy-Y)<1.5+1.2*ruido(w,2,9,2,seed+q)[0]);s=m&(yy>Y)&(yy<Y+6);o[s,:3]=(o[s,:3]*.80).astype(np.uint8);o[z]=cheia(w,h,mato,.62+.3*(ruido(w,h,5,3,seed+q)-.5))[z]
    g=m&(yy<top+3+4*ruido(w,2,6,2,seed+3)[0]);o[g]=cheia(w,h,mato,.80-.07*(yy-top)+(ruido(w,h,4,3,seed+4)-.5)*.4)[g];ty=int(top[int(cx)])+4;N=900
    for i in range(N): # a escadaria: larga embaixo, um fio lá em cima
        u=i/N;Y=b+2-(b+2-ty)*u**.92;A=w*.30*(1-u)**1.15+3;X=cx+A*math.sin(u*15.5+.6);g=4.2*(1-u)+1.2;e=math.cos(u*15.5+.6);c=marm[6 if e<0 else 5]
        for d in range(int(-g/2),int(g/2)+2):
            Xi,Yi=int(X),int(Y+d)
            if 0<=Xi<w and 0<=Yi<h and o[Yi,Xi,3]:o[Yi,Xi,:3]=c if d<g/2 else marm[2]
            if 0<=Xi<w and 0<=Yi<h and o[Yi,Xi,3] and int(X/3)%2 and d<g/2 and g>2:o[Yi,Xi,:3]=marm[4]
    for i in range(3):o[ty-2-i*2:ty-i*2,int(cx-21+i*3):int(cx+21-i*3),:3]=marm[6-i];o[ty-2-i*2:ty-i*2,int(cx-21+i*3):int(cx+21-i*3),3]=255
    for i in range(6):X=int(cx-15+i*5.6);o[ty-19:ty-6,X:X+2,:3]=marm[6];o[ty-19:ty-6,X+1,:3]=marm[4];o[ty-19:ty-6,X:X+2,3]=255
    o[ty-22:ty-19,int(cx-18):int(cx+18),:3]=ouro[4];o[ty-22:ty-19,int(cx-18):int(cx+18),3]=255;q=((xx-cx)/12)**2+((yy-ty+22)/11)**2<1;q&=yy<ty-22;o[q]=cheia(w,h,ouro,.66-.03*(xx-cx))[q];return nevoa(o,cor_,f)
def templo_do_sol(w,h,seed,az,p,ouro,luz_='ffd890'):
    """o Trono Solar: colunata branca e ouro sobre parede de lápis-lazúli, cúpula com gomos de ouro e o trono aceso no meio.
       Devolve (peça, caixa do vão do trono)"""
    o=vazio(w,h);yy,xx=grade(w,h);cx=w/2-.5;X=np.abs(xx-cx);piso=h-15;tor=(linha(w,60,seed,3)-.5)*2.4;cor_top=int(h*.44)
    # corpo de lápis
    m=(X<w*.41)&(yy>cor_top)&(yy<piso);a=DA.painel(m,seed+1) if 0 else alvenaria(m,seed+1,az,(13,18),(24,46),.08,1.4,0,0);k=1-.34*np.exp(-(yy-cor_top)/9.);a[...,:3]=(a[...,:3]*k[...,None]).astype(np.uint8);o[m]=a[m];r=random.Random(seed)
    for _ in range(46):x=r.randrange(int(w*.1),int(w*.9));y=r.randrange(cor_top+10,piso-4);o[y,x,:3]=ouro[4] if m[y,x] else o[y,x,:3]
    # nicho do trono
    R=w*.105;v=(X<R)&(yy>=cor_top+12)&(yy<piso)&((yy>cor_top+12+R)|(np.hypot(xx-cx,yy-cor_top-12-R)<R));u=np.clip(1-np.hypot((xx-cx)/(R*1.2),(yy-piso+16)/((piso-cor_top)*.8)),0,1);o[v]=cheia(w,h,np.concatenate([az[:2],ouro[1:]]),.10+.92*u,None,.7)[v];e=nd.binary_dilation(v,iterations=3)&~v&(yy<piso);o[e]=cheia(w,h,ouro,.66-.012*(xx-cx))[e]
    for q in range(3):z=(X<R*(.62-.14*q))&(yy>=piso-5*(q+1))&(yy<piso-5*q);o[z]=cheia(w,h,ouro,.66-.30*((yy-piso+5*(q+1))/5.)-.010*(xx-cx))[z] # degraus do trono
    # cúpula
    Rx,Ry=w*.20,cor_top*.80;y0=cor_top-9;d=np.hypot((xx-cx)/Rx,(yy-y0)/Ry);c=(d<1)&(yy<y0+1);s=np.clip((xx-cx)/np.maximum(1,Rx*np.sqrt(np.clip(1-((yy-y0)/Ry)**2,.0001,1))),-1,1);an=np.arcsin(s);go=np.abs((an*3.2/np.pi*2)%1-.5)>.40;t=.60-.34*s-.14*(d>.93)+(fbm(w,h,14,12,seed+3,3)-.5)*.30;o[c]=cheia(w,h,az,t+.10)[c];z=c&go;o[z]=cheia(w,h,ouro,t+.12)[z];z=c&(yy>y0-6);o[z]=cheia(w,h,ouro,t+.10-.05*(yy-y0+6))[z]
    for s_ in (-1,1): # cúpulas menores
        q=np.hypot((xx-cx-s_*w*.315)/(w*.075),(yy-y0)/(Ry*.50));z=(q<1)&(yy<y0+1);t=.58-.36*(xx-cx-s_*w*.315)/(w*.075)+(fbm(w,h,8,8,seed+5+s_,2)-.5)*.3;o[z]=cheia(w,h,az,t+.10)[z];z&=(np.abs(((xx-cx-s_*w*.315)/(w*.075)*2.2)%1-.5)>.38);o[z]=cheia(w,h,ouro,t+.1)[z];Y=int(y0-Ry*.5);X_=int(cx+s_*w*.315);o[max(0,Y-7):Y+1,X_:X_+2,:3]=ouro[5];o[max(0,Y-7):Y+1,X_:X_+2,3]=255
    # entablamento: ouro, azul, ouro
    for a_,b_,pp,k in ((-10,-6,ouro,.12),(-6,3,az,.12),(3,7,ouro,.02),(7,10,p,.0)):z=(X<w*.455-(a_<-8)*3)&(yy>=cor_top+a_+tor)&(yy<cor_top+b_+tor);t=.58+k-.18*(xx-cx)/w-.04*(yy-cor_top-a_)+(fbm(w,h,16,5,seed+7+b_,3)-.5)*.4;o[z]=cheia(w,h,pp,t)[z]
    z=(X<w*.44)&(np.abs(yy-cor_top+1.5-tor)<2.4)&(np.abs((xx-cx)%15-7.5)+np.abs(yy-cor_top+1.5-tor)*1.4<3.4);o[z]=cheia(w,h,ouro,.74)[z]
    for i,k_ in enumerate((-.415,-.315,-.215,-.135,.135,.215,.315,.415)):base(o,contorna(colunela(piso-cor_top-6,int(w*.018)+2,seed+i*3,p,ouro),'%02x%02x%02x'%tuple(az[0])),cx+k_*w+1,piso+2) # colunas
    for k in range(3):W=int(w*(.94+.03*k));H=6;q=vazio(W,H);y_,x_=grade(W,H);t=.70-.20*x_/W+(fbm(W,H,20,5,seed+20+k,2)-.5)*.44;t[0]+=.18;t[-1]-=.32;t=np.where((x_+k*13)%37<1,t-.25,t);q=cheia(W,H,p,t,(x_>ruido(2,H,2,3,seed+k)[:,:1]*4)&(x_<W-1-ruido(2,H,2,3,seed+k+9)[:,:1]*4));q[1:3]=np.where((fbm(W,2,40,8,seed+30+k,2)>.36)[...,None]&(q[1:3,:,3:]>0),cheia(W,2,ouro,.6),q[1:3]) if k==1 else q[1:3];base(o,q,cx,piso+2+k*5+5)
    return contorna(o,'%02x%02x%02x'%tuple((az[0]*.8).astype(int)))[1:-1,1:-1],(int(cx),int(piso-20))
def raios_do_sol(w,h,cx,cy,n,seed,cor_,r0,r1,larg=.42,teto=140):
    """leque de luz que sai do sol, em degraus de transparência; para uma camada que respira. Repete na largura"""
    yy,xx=grade(w,h);X=xx-cx;Y=yy-cy;d=np.hypot(X,Y);a=(np.arctan2(Y,X)+np.pi)/(2*np.pi)*n;r=np.random.RandomState(seed);k=np.floor(a).astype(int)%n;f=np.abs(a-np.floor(a)-.5)*2;l=(larg*(.5+r.rand(n)))[k];c=(r1*(.6+.5*r.rand(n)))[k];I=np.clip((1-d/c)*1.3,0,1)*np.clip(1.25-(f/l)**2,0,1)*(d>r0);o=vazio(w,h);o[...,:3]=pal(cor_)[0];o[...,3]=degrau_alfa(I,bay(h,w),(0,int(teto*.25),int(teto*.5),int(teto*.75),teto));o[o[...,3]==0]=0;return o
def sol_nascente(R,p):
    """o disco do sol em faixas de cor, com a beira macia em degraus"""
    W=int(R*3.4)|1;yy,xx=grade(W,W);d=np.hypot(xx-W//2,yy-W//2)/R;o=vazio(W,W);n=len(p);t=np.clip((1-d)*1.25+.12+(bay(W,W)-.5)*.10,0,.999);o[...,:3]=p[(t*n).astype(int)];o[...,3]=np.where(d<1,255,degrau_alfa(np.clip(1-(d-1)/.62,0,1)**1.6*.9,bay(W,W),(0,30,64,100,140)));o[o[...,3]==0]=0;return o
# ---------- marcos das Muralhas ----------
def muralha(w,h,seed,p,torres=(),brechas=(),alto=.62,bloco=((9,14),(18,38)),ameia=(17,30),ciclo=True,torto=7.,fenda=None,dobra_=1.0):
    """muralha colossal que parece ter crescido ali: pano ondulado com contrafortes que engrossam no pé, torres redondas mais altas, ameias
       tortas e comidas, brechas em V com pedra caída. torres=[(x, largura, quanto sobe)] · brechas=[(x, meia largura, fundo 0..1)].
       Devolve (imagem, máscara, linha do topo)"""
    W=w*2 if ciclo else w;yy,xx=grade(W,h);x=np.arange(W);r=random.Random(seed);n=lambda d,s,o=3:linha(w,d,seed+s,o,ciclo) if not ciclo else np.tile(linha(w,d,seed+s,o,True),2)
    topo=h*(1-alto)+(n(240,1)-.5)*h*.26+(n(34,2)-.5)*5;amb=np.zeros(W,bool);X=0
    while X<w: # ameias: umas inteiras, outras quebradas
        a=r.randrange(*ameia);b=r.randrange(7,12);al=r.uniform(6,13) if r.random()>.22 else r.uniform(0,4);inc=r.uniform(-.12,.12)
        for k in range(2 if ciclo else 1):
            i=np.arange(X+k*w,min(W,X+k*w+a));topo[i]-=al+inc*(i-X-k*w-a/2)
        X+=a+b
    luz_=np.zeros((h,W));L=9999.
    cf=np.abs(((x+n(300,3)*120)%(96))/96.-.5)*2;cf=np.clip((cf-.62)/.38,0,1);luz_+=cf[None]*.10*dobra_
    for tx,tw,ts in torres:
        for k in ((0,w) if ciclo else (0,)):
            c=tx+k;u=(xx-c)/(tw/2.*(1+.16*np.clip((yy-h*.55)/(h*.45),0,1)));m=np.abs(u)<1;t0=h*(1-alto)-ts;i=np.abs(x-c)<tw*.56;am=(np.floor((x-c+tw)/(tw/4.6)).astype(int)%2==0)*9.;topo[i]=np.minimum(topo[i],t0-am[i]*(ruido(W,2,6,2,seed+tx)[0][i]>.22)+(ruido(W,2,5,2,seed+tx+1)[0][i]-.5)*4);luz_=np.where(m&(yy>=t0),(.30-.62*(u*.5+.5)+.10*np.cos(u*2.4)),luz_);z=(yy>t0+11)&(yy<t0+19+3*np.sin(xx*.9))&(np.abs(xx-c)<tw*.56);luz_=np.where(z,luz_-.34,luz_);z=(yy>t0+7)&(yy<=t0+11)&(np.abs(xx-c)<tw*.56);luz_=np.where(z,luz_+.12,luz_)
    for bx,bl,bf in brechas:
        for k in ((0,w) if ciclo else (0,)):u=np.abs(x-bx-k)/bl;i=u<1;topo[i]+=(h-topo[i])*bf*(1-u[i])**.8+(ruido(W,2,7,2,seed+bx)[0][i]-.5)*14
    m=yy>=topo;a=alvenaria(m,seed+5,p,*bloco,.24,torto,0,.035);prof=yy-topo;g=1+luz_+.16*np.exp(-prof/7.)-.46*np.clip(prof/(h*alto*1.05),0,1)**1.2+(fbm(W,h,90,60,seed+7,3)-.5)*.5
    g=np.floor((np.clip(g,.24,1.5)+(bay(h,W)-.5)*.07)*13)/13;a[...,:3]=np.clip(a[...,:3]*g[...,None],0,255);b=m&~np.roll(m,1,0);b[0]=False;a[b,:3]=np.clip(a[b,:3]*1.35+10,0,255)
    if fenda is not None: # seteiras acesas
        for tx,tw,ts in torres:
            for k in ((0,w) if ciclo else (0,)):Y=int(h*(1-alto)-ts+34);X=int(tx+k-tw*.06);a[Y-1:Y+13,X-2:X+4,:3]=p[0];a[Y:Y+12,X:X+2,:3]=pal(fenda)[0]
    if ciclo:a=np.concatenate([a[:,w:w+w//2],a[:,w//2:w]],1);m=np.concatenate([m[:,w:w+w//2],m[:,w//2:w]],1);topo=np.concatenate([topo[w:w+w//2],topo[w//2:w]])
    return a,m,topo
def raizes_na_parede(o,m,seed,p,n,sobe=(40,120),grosso=(2.,5.),veias=None):
    """raízes que sobem do pé da muralha e se abrem em galhos. Com veias=lista, guarda os caminhos, para o brilho que pulsa"""
    H,W=m.shape;r=random.Random(seed)
    for i in range(n):
        x=r.randrange(10,W-10);y=H-1.;g=r.uniform(*grosso);c=r.randrange(*sobe);a=-1.57+(r.random()-.5)*.7;P=[(x,y,g*1.3)];k=0
        while k<c:
            a+=(r.random()-.5)*.9;a=a*.8-1.57*.2;x+=math.cos(a)*7;y+=math.sin(a)*7;k+=7
            if not(3<x<W-3 and 2<y<H) or not m[int(min(H-1,y)),int(x)]:break
            P.append((x,y,max(.7,g*(1-.8*k/c))))
            if r.random()<.34 and k>14:
                s=r.choice((-1,1));Q=[P[-1]];bx,by,b=x,y,a+s*r.uniform(.6,1.1)
                for j in range(r.randrange(2,6)):b+=(r.random()-.5)*.7;bx+=math.cos(b)*6;by+=math.sin(b)*6;Q.append((bx,by,max(.6,P[-1][2]*(.7-.13*j))))
                Q=[q for q in Q if 2<q[0]<W-2 and 1<q[1]<H-1 and m[int(q[1]),int(q[0])]]
                if len(Q)>2:raizona(o,Q,p,seed+i*9+k,fios=2);(veias.append(Q) if veias is not None else 0)
        if len(P)>2:raizona(o,P,p,seed+i,fios=3);(veias.append(P) if veias is not None else 0)
def brilho_das_veias(w,h,V,cores,esp=1):
    """o miolo aceso das raízes, para uma camada que respira por cima da muralha"""
    o=vazio(w,h);p=pal(cores)
    for P in V:
        C=curva(P,8)
        for i,(x,y,r_) in enumerate(C):
            X,Y=int(x),int(y);u=i/max(1,len(C)-1)
            if 1<=X<w-1 and 0<=Y<h:
                c=p[min(len(p)-1,int((1-u)*len(p)))];o[Y,X,:3]=c;o[Y,X,3]=255 if u<.7 else 170
                for dx in (-1,1):
                    if o[Y,X+dx,3]==0:o[Y,X+dx,:3]=p[0];o[Y,X+dx,3]=110
    return o
def olho(W,H,seed,iris,branco,pupila='140810',fenda=.16):
    """globo do olho sem a pálpebra: (esclera, íris). A íris é peça à parte, para andar de um lado para o outro"""
    yy,xx=grade(W,H);cx,cy=(W-1)/2,(H-1)/2;e=vazio(W,H);X=(xx-cx)/(W/2);Y=(yy-cy)/(H/2);d=X*X+Y*Y;t=.86-.42*np.abs(X)**1.6-.34*np.clip(-Y,0,1)-.12*np.clip(Y,0,1)+(fbm(W,H,10,8,seed,2)-.5)*.14;m=d<1.05;e[m]=cheia(W,H,branco,t)[m];r=random.Random(seed)
    for i in range(14): # riscos finos no canto, sem sangue
        s=r.choice((-1,1));x=cx+s*W*.48;y=cy+(r.random()-.5)*H*.6
        for j in range(r.randrange(6,int(W*.22))):
            x-=s;y+=(r.random()-.5)*1.1+(cy-y)*.01;Xi,Yi=int(x),int(y)
            if 0<=Xi<W and 0<=Yi<H and e[Yi,Xi,3]:e[Yi,Xi,:3]=branco[1 if j<8 else 2]
    R=int(H*.44);w=2*R+3;yy,xx=grade(w,w);c=w//2;X=xx-c;Y=yy-c;d=np.hypot(X,Y)/R;a=np.arctan2(Y,X);f=ruido(90,6,2.4,3,seed+3)[np.clip((d*5).astype(int),0,5),((a+np.pi)/(2*np.pi)*89).astype(int)];t=.40+.44*np.sin(np.clip(d,0,1)*2.6)+(f-.5)*.55-.30*(d>.86)-.16*(Y/R<-.35);i=vazio(w,w);m=d<1;i[m]=cheia(w,w,iris,t)[m];z=(np.abs(X)<R*fenda*(1-(Y/(R*.86))**2))&(np.abs(Y)<R*.86);i[z,:3]=pal(pupila)[0];z=np.hypot(X+R*.34,Y+R*.38)<R*.15;i[z,:3]=(255,252,240);z=np.hypot(X-R*.30,Y-R*.34)<R*.08;i[z,:3]=iris[-1];return e,contorna(i,pupila)
def palpebras(W,H,n,seed,p,abertura=1.0,borda=8,seq=(1,)):
    """pálpebra de pedra enrugada em volta do olho, em n quadros de piscada. seq: abertura (0 a 1) de cada quadro"""
    w=W+2*borda;h=H+2*borda;o=vazio(w*len(seq),h);yy,xx=grade(w,h);cx,cy=(w-1)/2,(h-1)/2;X=(xx-cx)/(W/2);nz=(fbm(w,h,9,5,seed,3)-.5)
    for q,s in enumerate(seq):
        s*=abertura;b=H/2*np.sqrt(np.clip(1-np.abs(X)**2.1,0,1));cima=cy-b*s+H*.06*(1-s);baixo=cy+b*(.10+.90*s) if s>.02 else cy+b*.10;ab=(yy>cima)&(yy<baixo)&(np.abs(X)<1);fora=((X/1.0*W/(W+2*borda))**2+((yy-cy)/(H/2+borda))**2+nz*.22)<1;m=fora&~ab;d=np.where(yy<cy,cima-yy,yy-baixo);ru=np.sin(d*1.15+nz*5+X*1.4);t=.46+.20*ru*np.exp(-np.clip(d,0,40)/16.)-.20*X-.16*(yy-cy)/(h/2)+nz*.55;t=np.where(d<2.2,.80-.15*X,t);t=np.where((d>=2.2)&(d<3.6),.16,t);f=vazio(w,h);f[m]=cheia(w,h,p,t)[m];z=ab&(yy<cima+4+2*np.cos(X*2));f[z,:3]=p[0];f[z,3]=np.where((yy<cima+2)|((xx+yy)%2==0),255,0)[z];cola(o,contorna(f,'%02x%02x%02x'%tuple(p[0]))[1:-1,1:-1],q*w,0)
    return o
def poe_olho(c,x,y,W,H,seed,iris,branco,pedra,anda=7,per=9.,pisca=(56,8.),fase=0,luz=None,cor_luz=None):
    """olho vivo preso na parede (fração 1): a íris segue de um lado para o outro e a pálpebra pisca. (x,y) = centro"""
    e,i=olho(W,H,seed,iris,branco);s=c.peca;c.op('p',1,0,[[s(e),int(x)-W//2,int(y)-H//2]]);c.op('b',1.4,per*.77,fase,[['p',1,0,[[s(i),int(x)-i.shape[1]//2,int(y)-i.shape[0]//2]]]],anda,per)
    sq=[.55,.12,0,.12,.55,1];b=8;L=palpebras(W,H,0,seed+5,pedra,1.,b,sq);w=W+2*b;h=H+2*b;f=c.peca_q(L,len(sq));ab=palpebras(W,H,0,seed+5,pedra,1.,b,(1,));return (ab,L,int(x)-w//2,int(y)-h//2,w,h)
def pisca(c,partes,n,por_s,atraso,f=1,rep=0):
    """as pálpebras: a aberta fica parada e, de n em n quadros, a que pisca passa por cima. A folha tem 2048 de largura: o resto do ciclo é vazio"""
    ab,L,x,y,w,h=partes;z=vazio(2048,h);cola(z,L[:, :w*5],0,0);i=c.peca(z)
    if len(c.pecas[i])<4:c.pecas[i].append(2048//w)
    c.op('p',f,rep,[[c.peca(ab),x,y]]);c.op('q',f,rep,[[i,n,x,y,por_s,atraso]])
def cortina_de_raiz(o,m,topo,seed,p,cobre=.55,comp=(12,74),ciclo=False):
    """raízes trançadas que escorrem do alto da pedra, como nas beiras do mapa antigo: cada fio é um cordão com luz e sombra, passa por cima
       e por baixo dos vizinhos e afina até a ponta. Nada de mancha lisa, que pareceria sangue"""
    H,W=m.shape;x=np.arange(W)[None].astype(float);yy=np.arange(H)[:,None];r=np.random.RandomState(seed);n=linha(W,64,seed,3,ciclo);f=np.clip((n-(1-cobre)*.72)*3.4,0,1);prof=np.maximum(0,yy-topo).astype(float);L0=(comp[0]+(comp[1]-comp[0])*linha(W,40,seed+1,3,ciclo))*f;tr=(ruido(W,H,26,18,seed+2,ciclo)-.5)*9;q=np.zeros((H,W),bool);T=np.zeros((H,W));cima=ruido(W,H,13,9,seed+3,ciclo)>.5
    for k,(inc,esp) in enumerate(((.26,5.2),(-.20,6.1))):
        u=(x+inc*prof+tr*(1 if k else -.8)+k*17)/esp;i=np.floor(u).astype(int);per=max(1,int(W/esp)) if ciclo else 9999;i=i%per;v=1-np.abs(2*(u-np.floor(u))-1);l=np.maximum(1,L0*(.45+1.0*r.rand(per+1)[i]));a=prof/l;z=m&(yy>=topo)&(a<1)&(L0>3)&(v>.12+.80*a**2.6);t=.20+.62*v**.8+(r.rand(per+1)[i]-.5)*.34-.26*np.clip(prof/60.,0,1)+(ruido(W,H,3,15,seed+5+k,ciclo)-.5)*.22;novo=z&(~q|cima if k else ~q);T=np.where(novo,t,T);q|=z
    s=np.roll(q,(3,2),(0,1))&m&~q;o[s,:3]=(o[s,:3]*.52).astype(np.uint8);c=np.clip(T*len(p),0,len(p)-1).astype(int);o[q,:3]=p[c[q]];b=q&(~np.roll(q,1,1)|~np.roll(q,-1,1));o[b,:3]=p[0]
    xs=[X for X in range(2,W-2) if L0[X]>16];R=random.Random(seed+9)
    for _ in range(len(xs)//9): # radículas soltas que saem de lado
        X=float(xs[R.randrange(len(xs))]);Y=float(topo[int(X)]+R.random()*L0[int(X)]*.8);d=R.choice((-1,1));g=0.
        for e in range(R.randrange(5,15)):
            g+=(R.random()-.45)*.30;X+=d*math.cos(g)*.9;Y+=.35+abs(math.sin(g))*.8;a_,b_=int(X),int(Y)
            if not(0<=a_<W and 0<=b_<H) or not m[b_,a_]:break
            o[b_,a_,:3]=p[max(1,4-e//4)]
    return q
# ---------- calma: manchas largas e desenho inteiro no lugar de pontinhos ----------
def calma(a,cores=16,r=3): return aquieta(indexa(a,cores),256,r)
def enxuga(c,n=250):
    """última linha de cada trecho: imagem com mais de 256 cores perde a paleta no webp e dobra de peso. Aqui o chão, o plano e a folha de
       peças fecham em n cores (erro médio de 0,05 nível por canal, que o olho não vê)"""
    def poupa(a):al=np.unique(a[...,3]);return indexa(a,n) if set(al.tolist())<={0,255} else a
    for k in ('chao','plano'):c.im[k]=poupa(c.im[k])
    f=c.folha;c.folha=lambda:(lambda a,d:(poupa(a),d))(*f());return c
def clareiras(seed,L,trilha=(86,30,40),solta=16,ilhas=.14,fixa=()):
    """máscara de chão batido que não é estrada: clareiras largas ligadas por uma trilha estreita que serpenteia.
       L=[(x, y, rx, ry)] em px do mapa · trilha=(y do meio, meia largura, quanto sobe e desce) · ilhas: parte com relva por dentro"""
    H=CHAO+BARRA;yy,xx=np.mgrid[0:H,0:LARG].astype(float);yy-=BARRA;xx-=MARGEM;c=trilha[0]+(linha(LARG,170,seed,3)-.5)*2*trilha[2];m=trilha[1]*(.8+.5*linha(LARG,90,seed+1,3));livre=np.zeros(LARG)
    for x0,x1,ce,me in fixa:x=np.arange(LARG);u=onda(1-np.maximum(x0-x,x-x1)/150);c=c*(1-u)+(ce-BARRA)*u;m=m*(1-u)+me*u;livre=np.maximum(livre,u)
    d=np.abs(yy-c)-m
    for x,y,rx,ry in L:e=(np.hypot((xx-x)/rx,(yy-y)/ry)-1)*ry;k=14.;h=np.clip(.5+.5*(d-e)/k,0,1);d=d*(1-h)+e*h-k*h*(1-h) # as manchas se fundem sem bico
    cam=d+(fbm(LARG,H,30,14,seed+3,4,g=.62)-.5)*2*solta<0
    if ilhas:cam&=~((fbm(LARG,H,42,15,seed+4,3)>1-ilhas*(1-livre)-.22)&(d>-26))
    return nd.median_filter(cam,3)
def chao_de(cam,seed,p_cam,p_mato,tipo='lajes',tam=17,mistura=None,**k):
    """chão com a máscara dada (como pincel.chao, que só sabe fazer faixa): terra batida ou laje onde cam, relva no resto, sombra e luz na beira"""
    h,w=cam.shape;k1=terra(w,h,p_cam,seed+1) if tipo=='terra' else lajes(w,h,tam,p_cam,seed+1,**k);k2=relva(w,h,p_mato,seed+2,0);o=vazio(w,h);o[...,3]=255;k=np.where(cam,k1,k2);s1=cam&(~np.roll(cam,1,0)|~np.roll(cam,2,0)|~np.roll(cam,3,0));s1[:3]=False;k=np.where(s1,np.maximum(0,k-2),k);k=np.where(~cam&np.roll(cam,-1,0),np.maximum(0,k-1),k);k=np.where(~cam&np.roll(cam,1,0),np.minimum(len(p_mato)-1,k+3),k)
    o[...,:3]=np.where(cam[...,None],p_cam[np.clip(k,0,len(p_cam)-1)],p_mato[np.clip(k,0,len(p_mato)-1)])
    if mistura is not None:z=cam&(fbm(w,h,70,24,seed+31,3)>.54);o[z,:3]=mistura[np.clip(terra(w,h,mistura,seed+33),0,len(mistura)-1)][z]
    return o,cam
def lajedo(w,h,seed,p,mato,face=6):
    """pedra chata que aflora no chão batido: o tampo claro e gasto, a quina acesa, a face baixa na sombra e capim no pé. Anda-se por cima"""
    H=h+face+4;o=vazio(w,H);yy,xx=grade(w,H);cx=w/2;cy=h/2+1;X=(xx-cx)/(w/2-2);Y=(yy-cy)/(h/2);an=np.arctan2(Y,X);r=np.hypot(X,Y);r=np.maximum(r*.90,(np.abs(X)**3.2+np.abs(Y)**3.2)**(1/3.2));q=np.random.RandomState(seed);B=.86+.13*np.interp((an+np.pi)/(2*np.pi)*9,np.arange(10),(lambda v:np.append(v,v[0]))(q.rand(9)*2-1));m=(r+(fbm(w,H,9,6,seed,2)-.5)*.30<B)&(yy<h+2);m=nd.binary_opening(m,iterations=1)
    pe=np.where(m.any(0),H-1-m[::-1].argmax(0),-1);f=(pe[None]>=0)&(yy>pe)&(yy<=pe+face*(.55+.75*linha(w,13,seed+2,3)))&(yy>cy)
    t=.70+(fbm(w,H,38,12,seed+3,3)-.5)*.55-.10*X+(ruido(w,H,7,3,seed+4)-.5)*.10;t=np.where(m&~np.roll(m,1,0),t+.16,t);t=np.where(m&~np.roll(m,-1,0),.92,t);o[m]=aquieta(cheia(w,H,p,t,None,.10),256,3)[m];tf=.34+(ruido(w,H,5,9,seed+5)-.5)*.42-.05*(yy-pe[None]);o[f]=cheia(w,H,p,tf)[f];trinca(o,seed+6,p,max(1,w//44),comp=(8,20));o=contorna(o,'%02x%02x%02x'%tuple(p[1]))
    if mato is not None:
        r_=random.Random(seed+7)
        for x in range(3,w-2):
            if pe[x]>cy and r_.random()<.42:
                y=int(pe[x]+face*.8)+1
                for j in range(r_.randrange(2,7)):
                    if 0<=y-j<o.shape[0]:o[y-j,x+1,:3]=mato[min(len(mato)-1,1+j)];o[y-j,x+1,3]=255
    return recorta(o)
def chao_calmo(c,seed,p_cam,p_mato,moitas=30,pe=.70,folhas=None,longe=None,cam_=None,**k):
    """chão em manchas largas: a relva acaba em pontas na beira e os tufos são poucos e inteiros. Escurece na frente. Devolve a máscara do
       caminho. cam_: máscara pronta (clareiras), no lugar da faixa"""
    c.terra,cam=chao(LARG,CHAO+BARRA,seed,p_cam,p_mato,tufos=0,**k) if cam_ is None else chao_de(cam_,seed,p_cam,p_mato,**k);lis=aquieta(c.terra,256,3);c.terra[~cam]=lis[~cam]
    if k.get('tipo')=='terra':c.terra[cam]=lis[cam]
    franja(c.terra,cam,p_mato,seed+3,(2,7),.72);r=random.Random(seed+4);T=folhas or [junco(9+i*2,seed+i,p_mato[2:],None,7+i,12+i*2) for i in range(4)];c.tufos=T;P=[]
    for _ in range(moitas*8):
        if len(P)>=moitas:break
        X=r.randrange(20,LARG-20);Y=(r.randrange(14,40) if r.random()<.5 else r.randrange(138,168))+BARRA
        if cam[Y,X] or any(abs(X-a)<50 and abs(Y-b)<14 for a,b in P):continue
        P.append((X,Y));a=T[r.randrange(len(T))];sombra(c.terra,X,Y,a.shape[1]*.5,2.4,.74);base(c.terra,a,X,Y)
    if pe:
        yy=np.arange(c.terra.shape[0])[:,None]-BARRA;f=np.clip((yy-134)/34.,0,1)*(1-pe);f=np.where(cam,f*.5,f);f=1-np.floor((f+(bay(c.terra.shape[0],LARG)-.5)*.05)*16)/16;c.terra[...,:3]=(c.terra[...,:3]*np.clip(f,0,1)[...,None]).astype(np.uint8)
    if longe: # o fundo do chão já pega a cor do ar: quanto mais perto do horizonte, mais perto do céu
        yy=np.arange(c.terra.shape[0])[:,None]-BARRA;f=np.clip(1-(yy+18)/62.,0,1)**1.3*longe[1];q=(np.floor((f+(bay(c.terra.shape[0],LARG)-.5)*.045)*18+.5)/18)[...,None];q=np.clip(q,0,1);c.terra[...,:3]=(c.terra[...,:3]*(1-q)+pal(longe[0])[0]*q).astype(np.uint8)
    return cam
def sombra_da_frente(a,y,k=.28,y0=122,alcance=46.,onde=None):
    """a beira da frente escurece aos poucos e fecha o quadro, como nas referências. y: altura do mapa na primeira linha da peça"""
    h,w=a.shape[:2];f=np.clip((np.arange(h)[:,None]+y-y0)/alcance,0,1)*k;f=1-np.floor((f+(bay(h,w)-.5)*.04)*18)/18;f=np.clip(f,0,1);f=f if onde is None else np.where(onde,f,1.);a[...,:3]=(a[...,:3]*f[...,None]).astype(np.uint8);return a
def luz_na_crista(c,yb,cor_,f=.55,seed=3):
    """fio de luz na beira de trás do chão, com falhas: separa a relva do fundo"""
    n=ruido(LARG,2,17,2,seed)[0];cr=pal(cor_)[0]
    for x in range(LARG):
        y=int(np.ceil(yb[x]))+BARRA
        for j,k in ((0,f),(1,f*.5)):
            if 0<=y+j<c.terra.shape[0] and c.terra[y+j,x,3] and n[x]>.24:c.terra[y+j,x,:3]=(c.terra[y+j,x,:3]*(1-k)+cr*k).astype(np.uint8)
def assenta_largo(c,x,dy,meia,ry=9,k=.62):
    """sombra de peça larga (ninho, templo, muralha): acompanha a peça inteira e assenta o pé no chão"""
    T=c.terra;H=T.shape[0];yy,xx=np.mgrid[0:H,0:LARG].astype(float);d=np.abs(xx-MARGEM-x)/meia;e=(yy-BARRA-dy)/ry;b=np.clip(1-d**6,0,1);z=(e>-1.2)&(e<b*(1+.35*(ruido(LARG,H,24,20,int(x)%97)-.5)))&(d<1);q=z&((e<.45)|(((xx+yy)%2)==0))&(T[...,3]>0);T[q,:3]=(T[q,:3]*k).astype(np.uint8)
def relva_viva(c,seed,p,yb,onde=lambda x:True,n=36,alto=18,alt=(4,11),dens=.55,desvio=2.4,tufo=46,frente=True):
    """capim que responde ao vento, em moitas com respiro entre elas, no pé das peças e solto no chão"""
    cap=capim(LARG,alto,seed,p,dens,alt,.6,tufo);cap[:,yb>30]=0;X=np.arange(LARG)-MARGEM;cap[:,[not onde(x) for x in X]]=0;cap,a=segue(cap,np.where(yb>5,np.minimum(yb,30),np.clip(yb,-6,6)*.8));c.faixa('capim',cap,1,a-alto+9,[cap.shape[0]-1,2,desvio,3,5],32,0,-MARGEM);g=c.grupo();r=random.Random(seed);T=[junco(10+i*2,seed+i,p[1:],None,7,14) for i in range(4)]
    for k in range(n):
        x=r.randrange(-130,2180);y=r.choice((r.randrange(12,34),r.randrange(142,168)));a=T[r.randrange(4)]
        if onde(x) and (frente or y<27):g.poe(a,x,y,raiz(a,desvio,3,4,1))
def alto_escuro(w,h,seed,p,folhas=None,n=4,comp=(46,84)):
    """galhos em silhueta que entram pelo alto da tela, em poucos lugares, para emoldurar. folhas=função(o,x,y,semente). Repete na largura"""
    o=vazio(w*2,h);r=random.Random(seed)
    for i in range(n):
        x=int((i+.15+.6*r.random())*w/n)
        for k in (0,w):
            R=random.Random(seed+i*7);s=R.choice((-1,1));P=[(x+k-s*30,-6,5.5),(x+k,h*.16,4.6),(x+k+s*R.randrange(26,44),h*.34,3.2),(x+k+s*R.randrange(58,92),h*R.uniform(.30,.62),1.2)];tubo(o,curva(P),p,seed+i,fios=3);E=[P[-1],P[-2]]
            for q in range(3):
                b=curva(P)[R.randrange(9,24)];e=(b[0]+s*R.randrange(4,30),b[1]+R.randrange(10,int(h*.42)),1.0);tubo(o,curva([(b[0],b[1],2.2),((b[0]+e[0])/2+R.uniform(-5,5),(b[1]+e[1])/2,1.6),e]),p,seed+i+q,fios=2);E.append(e)
            if folhas:
                for j,(a,b,_) in enumerate(E):folhas(o,int(a),int(b),seed+i*9+j)
    q=o[:,:w].copy();cola(q,o[:,w:],0,0,atras=True);return q
def raizes_no_alto(c,w,seed,p,n=5,comp=(30,66),f=1.15):
    """molhos de raiz que descem do alto da tela e balançam, em poucos lugares, para emoldurar"""
    g=c.grupo(f,w,True,1);r=random.Random(seed)
    for i in range(n):
        W=r.randrange(44,84);H=r.randrange(*comp);o=vazio(W,H)
        for k in range(r.randrange(3,6)):
            x=W*(.2+.6*r.random());L=H*(.45+.52*r.random());P=[(x,-3,r.uniform(1.8,3.6))];a=1.57
            for j in range(4):a+=(r.random()-.5)*.8;P.append((min(W-4,max(3,P[-1][0]+math.cos(a)*L/4)),P[-1][1]+abs(math.sin(a))*L/4+1,max(.7,P[0][2]*(1-(j+1)/4.6))))
            tubo(o,curva(P),p,seed+i*9+k,fios=2)
        o=recorta(o);g.pendura(o,int((i+.15+.6*r.random())*w/n),-2,penduro(o,3.4,4,0))
def falesia(w,h,seed,p,mato,boca=None,degraus=4,beira=(5,15)):
    """penhasco em colunas de pedra, com beirais e a relva escorrendo da borda. boca=(x, largura, y do lábio): por onde a cascata desce"""
    x=np.arange(w);u=x/(w-1);yy,xx=grade(w,h);a=h*np.sin(np.pi*np.clip(u,0,1))**.34*(.84+.10*np.sin(u*11+seed)+.06*np.sin(u*23))+(linha(w,13,seed,3)-.5)*7*(u>.03)*(u<.97)
    if boca:
        c,l,y=boca;q=np.clip(1.7*np.clip(1-np.abs(x-c)/(l*.8),0,1),0,1);a=a*(1-q)+np.minimum(a,h-y)*q
    R=random.Random(seed);m=yy>=h-a;B=[]
    for k in range(degraus):X=int(w*(.08+.84*(k+R.random()*.8)/degraus));Y=int(h-a[min(w-1,X)]*R.uniform(.25,.72));L=int(w*.05+R.random()*w*.07)+7;B.append((X,Y,L));m|=(((xx-X)/L)**2+((yy-Y)/(3+L*.10))**2<1)&(yy>h-a[np.clip(x,0,w-1)]-4)
    m=quebra(m,seed+3,3,12);o=escarpa(m,seed+4,p,5,8,.34);g=1+(fbm(w,h,70,60,seed+5,3)-.5)*.62;g=np.round((g+(bay(h,w)-.5)*.05)*12)/12;o[...,:3]=np.clip(o[...,:3]*g[...,None],0,255);o[~m]=0
    for X,Y,L in B:
        d=(np.abs(xx-X)<L*.94)&m;z=d&(np.abs(yy-Y+2+(ruido(w,h,7,7,seed+X)-.5)*4)<1);o[z,:3]=np.clip(o[z,:3]*1.3+8,0,255).astype(np.uint8);z=d&(yy>Y+2)&(yy<Y+8+5*ruido(w,h,5,9,seed+Y));o[z,:3]=(o[z,:3]*.56).astype(np.uint8);z=(np.abs(xx-X)<L*.7)&(yy>=Y-5)&(yy<Y+1+6*ruido(w,2,5,2,seed+Y+1)[0])&(ruido(w,h,5,4,seed+L)>.30)&nd.binary_dilation(m,iterations=2);o[z]=cheia(w,h,mato,.35+.5*ruido(w,h,4,3,seed+9+X)-.04*(yy-Y))[z]
    top=np.where(m.any(0),m.argmax(0),h);q=beira[0]+(beira[1]-beira[0])*ruido(w,2,6,2,seed+10)[0]**1.5
    if boca:q=np.where(np.abs(x-boca[0])<boca[1]*.62,1.5,q)
    z=m&(yy<top+q);o[z]=cheia(w,h,mato,.92-.05*(yy-top)+(ruido(w,h,4,4,seed+12)-.5)*.45)[z];s=m&(yy>=top+q)&(yy<top+q+3);o[s,:3]=(o[s,:3]*.62).astype(np.uint8);return o
def beira_do_vazio(c,yb,lado,seed,p,x0=None):
    """o fim da ilha numa das pontas: o chão acaba num barranco de pedra e depois dele só há céu. lado=-1 é a esquerda"""
    H=c.terra.shape[0];yy=np.arange(H)[:,None]-BARRA;X=np.arange(LARG)[None]-MARGEM;t=(linha(H,26,seed,3)-.5)*34-np.clip((yy[:,0]-90)/6,0,16)*0;e=(x0 if x0 is not None else (-24 if lado<0 else 2072))+t+np.clip((yy[:,0]-90)/6,0,16)*-lado;d=(X-e[:,None])*-lado;fora=d<0;b=(~fora)&(d<13*(.5+ruido(LARG,H,7,9,seed+2)))&(yy>yb+2)&(yy<172);w=260;a=slice(0,w) if lado<0 else slice(LARG-w,LARG);r=rocha(np.ones((H,w),bool),seed+4,p,10,.75,contorno=False,volume=0);z=b[:,a];c.terra[:,a][z]=r[z];c.terra[fora]=0
def alto_de(a,x):
    """altura (em px, a partir do pé) do que está em pé na coluna x da peça: para plantar árvore e ninho em cima de penhasco"""
    c=np.where(a[:,int(max(0,min(a.shape[1]-1,x))),3]>0)[0];return a.shape[0]-int(c[0]) if len(c) else 0
def pulsos(c,V,x0,y0,f,rep,cores,n=12,por_s=9,seed=5,teto=16):
    """o pulso que corre pela raiz, do pé à ponta: um trecho aceso que sobe, em n quadros. V: caminhos; (x0,y0) = canto da imagem de onde vieram"""
    p=pal(cores);r=random.Random(seed);L=[];M=len(p)-1
    for P in sorted([P for P in V if len(P)>3],key=len,reverse=True)[:teto]:
        C=curva(P,8);xs=[q[0] for q in C];ys=[q[1] for q in C];a=int(min(xs))-3;b=int(max(xs))+4;d=int(min(ys))-3;e=int(max(ys))+4;w,h=b-a,e-d;o=vazio(w*n,h);N=len(C)
        for q in range(n):
            u0=q/(n*.72)*1.25-.12
            for i,(x,y,g) in enumerate(C):
                k=1-abs(i/N-u0)/.13
                if k<=0:continue
                for dx in range(-1,2 if g>1.6 else 1):
                    X=int(x)-a+dx;Y=int(y)-d
                    if 0<=X<w and 0<=Y<h:o[Y,q*w+X,:3]=p[max(0,min(M,int(k*(M+1))-(dx!=0)))];o[Y,q*w+X,3]=255
        if w*n<=2048:L.append((o,n,x0+a+w//2,y0+d+h,por_s,r.randrange(n)))
    c.quadros(L,f,rep)
