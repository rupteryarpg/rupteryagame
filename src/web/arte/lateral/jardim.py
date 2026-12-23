# Jardim de Pedra, a sala da Medusa: fim de tarde num jardim murado onde tudo virou calcário, menos a buganvília, que cresceu por cima. No fundo, a
# fonte seca com o rosto da górgona; em volta, heróis no último golpe, a árvore das serpentes e um piso em escamas, claro, para ela (verde) aparecer.
from relevo import *
from cnossos import listras,rochedos,muro,capim_da_frente
NOTA='Arte do Jardim de Pedra (Medusa): fonte, rosto, árvore, muro, trepadeira e piso desenhados aqui; as estátuas são heróis do próprio jogo virados pedra.'
CAL=pal('3a363c 5c5656 837a72 a69b8b c5baa4 ddd2ba efe7d1 fcf8ea');CIN=pal('34343c 525258 74736f 97948a b7b2a2 d3ccb8 e9e2ce f8f3e4');SOM=pal('262a30 383e40 4e5450 68695e 847f6c a0977e b8ad92');PIS=pal('8a7868 a59280 bfab90 cfbc9e dccaab e6d7ba efe3ca f9f1de');TER=pal('7a6656 957e66 b09878 c6ae8a d6c19c e2d0ae')
DEN=pal('5a5048 8a7c6a b8a88c dccfb0 f6efd8 fffdf0');FOL=pal('14241f 1f3a2a 2f5634 4a7440 6f9450 9cb468 c8d28c');FLO=pal('5a1238 94205a cc3f80 ee78a8 ffb8d0');LIQ=pal('4a4a40 66685a 858672 a4a48a');SEC=pal('54483a 7a6a4c 9c8a60 bca878 d6c698 ecdfb8');NEG=pal('15161c 20232a 2f3438 434a48 5c645c')
AR='f2dcb0';X0=1232
def buganvilia(w,h,seed,flor=.55,dens=1.):
    """ramo pendente da trepadeira: cipós que caem, folha miúda e cachos de brácteas magenta nas pontas"""
    o=vazio(w,h);r=random.Random(seed);L=[]
    for k in range(int(w/7*dens)+2):
        x=w*(.12+.76*r.random());c=h*(.35+.62*r.random()*math.sin(math.pi*min(.97,max(.03,x/w)))**.5);v=(r.random()-.5)*.5
        for j in range(int(c)):
            v+=(r.random()-.5)*.16;x+=v*.6;X=int(x)
            if 1<=X<w-2:
                o[j,X,:3]=FOL[1];o[j,X,3]=255
                if r.random()<.62:L.append((x+r.uniform(-3,3),j+r.uniform(-1,2),j/c,r.random()))
    L.sort(key=lambda q:q[3])
    for x,y,u,z in L:
        f=r.random()<flor*(.35+.9*u);p=FLO if f else FOL;t=.34+.44*z-.12*u;D=((0,0),(1,0),(0,1),(1,1)) if f else ((0,0),(1,0),(2,1),(1,1))
        for i,(a,b) in enumerate(D):
            X,Y=int(x)+a,int(y)+b
            if 0<=X<w and 0<=Y<h:o[Y,X,:3]=p[max(0,min(len(p)-1,int((t+(.16 if i==0 else -.12 if i==3 else 0))*len(p))))];o[Y,X,3]=255
    return o
def moita_viva(w,h,seed,flor=.45):
    """almofada de trepadeira no alto do muro e da pedra"""
    w0,h0=w,h;w+=28;h+=16;o=vazio(w,h);r=random.Random(seed)
    for k in range(4+w0//10):u=r.random();x=14+w0*(.10+.80*u);R=h0*r.uniform(.24,.46)*(.55+.6*math.sin(math.pi*u));folhagem(o,x,h-3-R*.8-h0*.22*r.random()*math.sin(math.pi*u),R*1.45,R,FOL,seed*5+k,dens=1.,folha=2)
    m=np.argwhere(o[...,3]>0)
    for _ in range(int(w0*h0/22*flor*1.7)):
        y,x=m[r.randrange(len(m))];q=r.randrange(1,4)
        for a,b,k in ((0,0,3),(1,0,2),(0,1,2),(1,1,1),(-1,0,1)):
            if 0<=y+b<h and 0<=x+a<w and r.random()<.9:o[y+b,x+a]=[*FLO[min(4,k+(q==3))],255]
    return recorta(o)
def piso_de_escamas(seed):
    """lajes em escama, a borda redonda de cada uma por cima da seguinte: o jardim dela tem a pele dela. Nenhuma do mesmo tom nem do mesmo gasto"""
    w,h=LARG,CHAO+BARRA;yy,xx=grade(w,h);y=yy-BARRA;X=xx+(fbm(w,h,60,30,seed,2)-.5)*9;Y=y+(fbm(w,h,90,40,seed+1,2)-.5)*8+2.2*np.sin(xx/71.);r=np.random.RandomState(seed);o=vazio(w,h);o[...,3]=255;k=np.full((h,w),-1,int);D=np.zeros((h,w));U=np.zeros((h,w));V=np.zeros((h,w));tom=np.zeros((h,w));sorte=np.zeros((h,w));fil=[];q=-62.
    while q<h-BARRA+30:a=9.5+10.5*min(1,max(0,(q+10)/170.));fil.append((q,a));q+=a*.80
    for i,(y0,a) in reversed(list(enumerate(fil))): # da frente para o fundo: a de trás fica por cima
        L=a*2.05*r.uniform(.97,1.03);ry=a*1.32;f=r.rand()*L;n=int(w/L)+4;c=np.floor((X-f+L*.5*(i%2))/L);cx=(c+.5)*L+f-L*.5*(i%2);ci=(c.astype(int)+2)%n;jx=(r.rand(n)-.5)[ci]*2.6;jy=(r.rand(n)-.5)[ci]*2.6;u=(X-cx-jx)/(L*.535);v=(Y-y0-jy)/ry;d=np.where(v>0,np.hypot(u,v),np.abs(u));m=(d<1)&(v>-.25);D[m]=((1-d)*ry)[m];U[m]=u[m];V[m]=v[m];tom[m]=r.rand(n)[ci][m];sorte[m]=r.rand(n)[ci][m];k[m]=i*97+ci[m]
    N=len(PIS);man=fbm(w,h,160,60,seed+3,3)-.5;t=.62+(tom-.5)*.24+man*.44+(fbm(w,h,10,6,seed+4,2)-.5)*.22-.10*V-.05*U;t=np.where(D<1.9,t+.13,t);t=np.where((D>=1.9)&(D<3.4),t-.07,t);a=np.roll(D,2,0);cai=(k!=np.roll(k,2,0))&(D>3);t=np.where(cai,t-.20,t);cai=(k!=np.roll(k,1,0))&(D>2);t=np.where(cai,t-.16,t);t=np.where(k<0,.2,t);kk=limpa(np.clip(t*N,0,N-1).astype(int));kk=np.where(cai,np.maximum(0,kk-1),kk);o[...,:3]=PIS[kk]
    F=(sorte>.955)|((sorte>.88)&(U*np.cos(tom*40)+V*np.sin(tom*40)>.15));F&=k>=0;s=TER[np.clip(terra(w,h,TER,seed+5,1.2),0,5)];o[F,:3]=s[F]
    for g in (1,2,3):
        z=np.zeros_like(F);z[g:]=~F[:-g];z&=F;o[z,:3]=PIS[0] if g<3 else (o[z,:3]*.86).astype(np.uint8)
    trinca(o,seed+6,PIS[:6],70,(y>4)&(y<166),(10,34));return PC.pisado(o,seed+7,.55),F
def arvore_da_gorgona(w=236,h=232,seed=5):
    """a árvore que olhou para ela: tronco de calcário torcido, galhos secos e serpentes de pedra enroladas neles"""
    s=Relevo(w,h);c=w*.50;r=random.Random(seed);G=[]
    def ga(x,y,a,L,g,n,z):
        P=[(x,y,z,g)]
        for i in range(5):a+=(r.random()-.5)*.62;x+=math.cos(a)*L/5;y+=math.sin(a)*L/5;P.append((x,y,z-i*.4,max(1.2,g*(1-.13*(i+1)))))
        s.fita(P,.95,0,0,junta=2,escama=0);G.append(P)
        if n:
            for k in range(2 if n<3 else 3):j=P[r.choice((3,4,5))];ga(j[0],j[1],a+(k-.5)*r.uniform(.55,1.05)*(1 if k%2 else 1),L*r.uniform(.60,.78),j[3]*.74,n-1,z-2)
    T=[(c-8,h+3,4,22),(c-3,h-26,6,15.5),(c-13,h-58,8,13.5),(c+3,h-88,8,12.5),(c-3,h-108,8,11)]
    for q,x in ((-1,-40),(1,36),(-1,-22),(1,20)):s.fita([(c+q*4,h-22,5,9),(c+x*.6,h-8,3,6.5),(c+x,h+1,1,3.4)],.9)
    s.fita(T,.9,0,0,junta=3);[s.sulco([(c-8+q,h-4),(c-4+q*.7,h-40),(c-11+q*.8,h-70),(c+q*.6,h-104)],3.4,1.5) for q in (-8,-2,5)]
    for a,L,g in ((-2.45,66,8.4),(-1.72,70,7.8),(-.72,70,8.6),(-2.95,52,6.0),(-.12,54,6.2)):ga(c-3,h-106,a,L,g,2,7)
    def cobra(P,g):
        n=len(P);s.fita([(x,y,z,g*(.62+.5*math.sin(math.pi*min(1,.18+i/(n-1.)*.85)))) for i,(x,y,z) in enumerate(P)],1.,0,1,escama=4.4,forca=.13);(x0,y0,z0),(x1,y1,z1)=P[-2:];a=math.atan2(y1-y0,x1-x0);cx,cy=x1+math.cos(a)*g*.6,y1+math.sin(a)*g*.6;s.bola(cx,cy,g*1.6,g*1.0,g,z1+3,1,giro=a,p=2.3);ex,ey=cx+math.cos(a)*g*.3+math.sin(a)*g*.36,cy+math.sin(a)*g*.3-math.cos(a)*g*.36;s.buraco((s.xx-ex)**2+(s.yy-ey)**2<1.9)
    C=[];y=h-10
    for i in range(23):u=i/22.;y=h-10-u*98;C.append((c-7+(13+5*math.sin(u*5))*math.sin(u*17)+4*math.sin(u*3),y,24 if math.cos(u*17)>0 else -4))
    cobra(C+[(c-28,h-124,20),(c-44,h-118,22)],5.6);b=G[0];cobra([(b[1][0]-4,b[1][1]+10,20),(b[2][0]+4,b[2][1]-8,20),(b[3][0]-4,b[3][1]+8,20),(b[4][0]-2,b[4][1]+20,20),(b[4][0]-10,b[4][1]+38,20)],4.6)
    b=G[len(G)//2];cobra([(b[1][0],b[1][1]-9,20),(b[2][0]+3,b[2][1]+8,20),(b[3][0]+2,b[3][1]-7,20),(b[4][0]+8,b[4][1]+6,20),(b[4][0]+16,b[4][1]+28,20)],4.6);o=s.pinta([CIN,CAL],(-.62,-.58,.52),seed=seed,grao=.13);trinca(o,seed+3,CIN,26,comp=(14,50));return contorna(o,'25262c')
def bacia(w=292,h=42,seed=5):
    """a bacia da fonte: borda larga, frente em curva com conchas gravadas, e dentro só barro rachado e folha"""
    s=Relevo(w,h+10);c=w/2.;X=(s.xx-c)/(w/2-2);ry=11.;y0=ry+1;el=lambda e,ry_:X*X/(e*e)+((s.yy-y0)/ry_)**2;fr=(np.abs(X)<.965)&(s.yy>y0)&(s.yy<y0+(h-y0)+ry*.55*np.sqrt(np.clip(1-X*X,0,1))-3);s.poe(30*np.sqrt(np.clip(1-X*X,0,1)),fr,0);g=np.arcsin(np.clip(X,-1,1))*13.4;s.cava(2.6*np.clip(np.cos(g*2*math.pi/2.)*1.3-.1,0,1),fr&(s.yy>y0+13)&(s.yy<h-3));bo=(el(1,ry)<1)|((np.abs(X)<1)&(s.yy>=y0)&(s.yy<y0+7+ry*.8*np.sqrt(np.clip(1-X*X,0,1))*0+ry*np.sqrt(np.clip(1-X*X,0,1))*.0+ry*np.sqrt(np.clip(1-X*X,0,1))-ry*.0-3))
    s.poe(33+6*np.sqrt(np.clip(1-X*X,0,1))*0-np.clip((s.yy-y0-ry*np.sqrt(np.clip(1-X*X,0,1)))*.9,0,9),bo,0);pe=(np.abs(X)<1)&(s.yy>h-5)&(s.yy<h+ry*.5*np.sqrt(np.clip(1-X*X,0,1)));s.poe(34*np.sqrt(np.clip(1-X*X,0,1))+2,pe,0);de=el(.90,ry*.66)<1;s.cava(9,de)
    o=s.pinta([CAL],(-.55,-.62,.55),.9,seed=seed,patina=(LIQ,.05),grao=.10);t=.42+.40*(s.yy-2)/(ry*2)+(fbm(w,h+10,18,7,seed+1,3)-.5)*.5-.12*X;q=cheia(w,h+10,TER,t);o[de]=q[de];trinca(o,seed+2,pal('4a3a34 5a4840 7a6656 957e66 b09878 c6ae8a'),18,de,(6,22));trinca(o,seed+4,CAL,9,fr,(10,24));return contorna(recorta(o),'25262c')
def heroi_de_pedra(k,arq,an,q,seed,v=0,racha=5,p=CAL,verde=1):
    a=petrifica(pose(k,arq,an,q,v),p,seed,racha,None,0,.16);h,w=a.shape[:2]
    if verde:trepadeira(a,seed+3,FOL,3,(8,int(h*.6)),FLO[2:])
    return a
def jardim1():
    c=Palco('jardim1','ecd4a4','2a2420');c.LZ=[];AZ='5c8c98 7aa29c a0b898 ccca9a ecd49c fae0b0 fff0d0'
    c.camada('ceu',firmamento(AZ,1111,1.6,.05),.02,-292);NU=pal('b09a86 d0b48e ecd0a0 fce8c0 fffae6');c.camada('altas',listras(1024,140,1113,pal('a8b49a d8cc9c f6e0ae'),13,(120,330),(3,8)),.05,-262,3.0);c.camada('nuvens',corre_nuvem(1024,100,1115,NU,5,(180,330),(44,84),luz=(-.75,-.45)),.07,-128,5.0)
    so=sol_nascente(20,pal('fbe0a0 fdeab4 fff4cc fffbe4 ffffff'));s=vazio(1024,120);cola(s,so,250,18);c.camada('sol',s,.03,-124)
    c.camada('serra',rochedos(1024,92,1121,[(60,240,.70,.2),(250,200,.94,0),(430,230,.60,.6),(620,210,.86,.1),(800,250,.64,.8),(960,190,.94,.3)],p=pal('8a8a8a a09c92 b6b09c cac2a8 dcd2b2 ecdfbe f6eacc fdf4dc fffae8'),cor_='ecd8ae',f=.44,df=.10),.11,-80);c.nevoa(.16,-56,56,'fff0c8',.40,4,1123)
    # ciprestes e oliveiras de pedra do outro lado do muro
    P=lambda k:troca(PC.R(k),CIN[1:],.02,.96);m=vazio(1408,150);r=random.Random(1131);L=[]
    for x,k,f in ((60,'cipreste_alto',1),(112,'cipreste',1),(300,'oliveira',1.2),(470,'cipreste_alto',1.05),(520,'cipreste_medio',1),(720,'oliveira2',1.2),(900,'cipreste',1.1),(944,'cipreste_alto',1),(1130,'oliveira',1.15),(1290,'cipreste_alto',1.05),(1340,'cipreste',1)):a=P(k);a=amplia(a,f,CIN[1:],x,contorno=False) if f!=1 else a;base(m,nevoa(a,AR,.40),x,149,True)
    c.camada('mata',indexa(m,40),.42,-140);c.nevoa(.5,-52,50,'fff0c8',.34,-5,1133)
    c.terra,F=piso_de_escamas(1141);T=c.terra;yy,xx=grade(LARG,CHAO+BARRA);y=yy-BARRA;x=xx-MARGEM
    # sombra comprida do muro e das árvores, vinda da esquerda
    corte(c.terra,172+BARRA,pal('3a3230 54463e 6e5c4e 8a7460 a68e74 c0a888'),'2a2420',1147);yb,cr=nossa_margem(c,[],2141,None,elevacoes=[(x_,50,-4) for x_ in (520,760,980,1480)],limiar=-9);y_=BARRA+176;c.terra[y_:]=indexa(c.terra[y_:],14)
    # muro do jardim
    X=np.arange(LARG)-MARGEM;ln=linha(LARG,40,1151,3)-.5;d_=np.array([(230,-90),(400,-84),(430,-62),(500,-60),(580,-54),(630,-40),(700,-24),(760,-34),(812,-56),(930,-60),(1040,-70),(1424,-70),(1470,-56),(1530,-30),(1580,-42),(1650,-78),(1830,-94)]);topo=np.interp(X,d_[:,0],d_[:,1])+ln*12+(linha(LARG,9,1153,2)-.5)*5;Yp,Xp=np.mgrid[0:ALT,0:LARG].astype(float);Yp-=HOR;Xp-=MARGEM;m=(Yp>=topo[None])&(Yp<6);a=alvenaria(m,1155,CAL,(13,19),(28,60),.10,3.4,0,.02);a=PC.pisado(np.where(m[...,None],a,0).astype(np.uint8),1156,.45,-34,60) if 0 else a;w_=a[...,:3].astype(float);me_=nd.uniform_filter(w_,(15,41,0));a[...,:3]=np.clip(me_+(w_-me_)*.66,0,255);a[~m]=0;k=1-.24*np.clip((Yp+26)/28.,0,1)+(fbm(LARG,ALT,120,60,1157,3)-.5)*.30-.06;k=np.floor((k+(bay(ALT,LARG)-.5)*.05)*14)/14;a[...,:3]=np.clip(a[...,:3]*k[...,None],0,255)
    z=m&(Yp<topo[None]+7+1.5*ruido(LARG,ALT,14,5,1159));q=(topo<-42);z&=q[None];t=.84-.055*(Yp-topo[None])+(fbm(LARG,ALT,18,5,1161,2)-.5)*.36;t=np.where(np.abs(((Xp+3*np.sin(Xp*.05))/31.)%1-.5)>.475,.2,t);a[z]=cheia(LARG,ALT,CAL,t)[z];z=m&(Yp>=topo[None]+7)&(Yp<topo[None]+11)&q[None];a[z,:3]=(a[z,:3]*.62).astype(np.uint8);b=m&~np.roll(m,1,0);a[b,:3]=CAL[2];trinca(a,1163,CAL,30);c.plano=a
    p=c.poe
    for x_,f_ in ((300,1.9),(352,1.4),(1716,1.5),(1768,2.0)):a_=amplia(PC.R('cipreste_alto'),f_,CIN[1:],x_,detalhe=.14,contorno=False);a_=nevoa(a_ if x_%3 else vira(a_),AR,.26);u=vazio(LARG,ALT);base(u,a_,x_+MARGEM,HOR+2);z=(u[...,3]>0)&(c.plano[...,3]==0);c.plano[z]=u[z]
    # nichos com vasos e pilastras
    for x_,sd in ((470,1),(900,3),(1516,5)):nicho(c.plano,x_-17+MARGEM,HOR-58,34,50,CAL,CIN[:4],sd);p(PC.luz_(PC.R('vasos'),(1.0,.98,.95),(6,6,8),.5),x_,-9,False)
    # marco: o rosto da górgona e a bacia seca
    M,ol,bo=rosto_de_medusa([CAL,DEN],patina=(LIQ,.02),contorno='25262c',luz=(-.60,-.58,.54));ys=np.where((M[...,3]>0).any(1))[0];h=ys[-1]+1;baixo=M.shape[0]-1-ys[-1];M=M[:h];dy=0
    vj=forma(LARG,ALT,[(X0-178+MARGEM,HOR+8),(X0-172+MARGEM,HOR-70),(X0-120+MARGEM,HOR-134),(X0-40+MARGEM,HOR-168),(X0+44+MARGEM,HOR-170),(X0+124+MARGEM,HOR-132),(X0+174+MARGEM,HOR-66),(X0+180+MARGEM,HOR+8)],1165,5,18)&(Yp<6);roc=rocha(vj,1167,SOM,34,.80,volume=.8,desce=.30);cola(c.plano,roc,0,0);mm=np.zeros((ALT,LARG),bool);w=M.shape[1];mm[HOR+dy-h:HOR+dy,X0-w//2+MARGEM:X0-w//2+MARGEM+w]=M[...,3]>0;projeta(c.plano,mm,6,8,.55,7);p(M,X0,dy,False);ol=[(X0+a_,b_+baixo+dy+1) for a_,b_ in ol];assenta_largo(c,X0,20,150,10,.66);B=PC.gasta(bacia(),1169,(6,15));p(B,X0,22,False)
    for x_,sd in ((1068,7),(1398,9)):q=pedestal(44,40,sd,CAL);e=PC.R('leao');p(q,x_,15)
    for x_,v in ((1068,0),(1398,1)):u=vaso_grande(x_);p(u if not v else vira(u),x_,-22,False)
    # a árvore e os heróis no último golpe
    AV=arvore_da_gorgona();assenta_largo(c,660,13,74,8,.66);p(AV,660,14);p(arvore_da_gorgona(196,186,11),1590,13)
    for k_ in ((('viking',KIT,'throw',2,31,0),470,15),(('glad',KIT,'attack3',1,33,0),556,15),(('arch',ARC,'attack',6,35,0),796,15),(('mage',ADI,'attack',6,37,0),880,16),(('monk',MON,'attack',1,39,0),966,15),(('dwarf',PAC,'attack',1,41,1),1470,16),(('clerig',CLE,'attack',3,43,1),1540,15),(('huge',PAC,'attack',1,45,1),1664,14)):
        (n_,ar_,an_,q_,sd_,v_),x_,dy_=k_
        try:p(heroi_de_pedra(n_,ar_,an_,q_,sd_,v_),x_,dy_)
        except Exception as e:print('pose',n_,e)
    mt=lambda w_,h_,sd,t_=12:monte(w_,h_,sd,CAL,None,t_)
    for x_,w_,h_,sd in ((720,64,16,51),(1012,46,11,53),(1440,50,13,55)):p(mt(w_,h_,sd),x_,14)
    p(PC.bloco(36,20,57,CAL,10),746,17);p(PC.bloco(28,16,59,CAL,-12),1426,18);c.fecha();po_no_pe(c,TER,1961,(0,5),28,.62,.24)
    pin=lambda q,sd:alvenaria(q,sd,CAL,(12,18),(22,46),.20,3.0,0,.02);quina(c,-1,398,1171,pin,[(0,6),(14,34),(34,76),(52,116),(70,170),(84,226)],(.92,.62),topo=[(0,-84),(30,-96),(80,-112),(150,-126)]);quina(c,1,1660,1173,pin,[(0,6),(16,36),(38,80),(58,122),(74,170),(90,226)],(.84,.56),topo=[(0,-82),(30,-94),(80,-112),(150,-128)])
    def cip(e,sd,k):a_=amplia(PC.R('cipreste_alto' if sd%2 else 'cipreste'),e,CIN,sd,detalhe=.14,suave=.5,contorno=False);trinca(a_,sd,CIN,5,comp=(8,26));a_=vira(a_) if sd%3 else a_;return escuro(contorna(a_,'25262c'),k)
    assenta_na_borda(c,[(cip(1.25,1,1.0),374,42),(cip(1.7,2,.92),346,96),(cip(2.15,3,.78),312,160),(cip(1.35,4,.98),1688,42),(cip(1.8,5,.86),1718,98),(cip(2.2,6,.72),1754,162),(vaso_grande(5),396,30),(vaso_grande(7),1666,32),(PC.bloco(40,24,71,CAL,-10),368,76),(PC.bloco(48,28,73,CAL,8),340,136),(PC.bloco(44,24,75,CAL,12),1700,78),(PC.bloco(50,30,77,CAL,-8),1728,140)])
    # luz do fim da tarde em faixas, e a sombra do muro na frente
    c.fixo('chao',c.terra,-MARGEM,-BARRA);c.im['plano']=c.plano;ga=c.grupo();gb=c.grupo();gd=c.grupo()
    # trepadeira viva: almofadas no alto, ramos que pendem e balançam
    r=random.Random(1181)
    for x_,w_,h_,yb_ in ((300,70,30,-86),(372,60,26,-80),(446,56,24,-66),(556,64,24,-62),(846,60,24,-60),(934,66,26,-62),(1016,50,22,-68),(1098,60,24,-92),(1376,64,26,-88),(1452,54,24,-60),(1500,44,20,-58),(1640,60,26,-72),(1712,70,30,-86),(1770,64,28,-90)):a_=moita_viva(w_,h_,x_);gb.poe(a_,x_,yb_+6,raiz(a_,1.8,3,8,.95,.05))
    for x_,y_,w_,h_ in ((318,-92,34,76),(352,-84,30,98),(384,-82,26,54),(432,-70,28,46),(508,-66,34,40),(576,-64,30,54),(838,-62,32,44),(922,-66,36,56),(1000,-72,28,48),(1078,-100,34,62),(1104,-96,26,44),(1366,-96,34,70),(1392,-90,28,50),(1468,-64,30,46),(1646,-76,32,62),(1690,-88,34,92),(1738,-94,30,70),(1112,-150,30,58),(1352,-150,34,62),(462,-62,28,40),(540,-58,26,36),(800,-54,28,38),(882,-60,30,44),(960,-62,26,40),(1040,-68,28,46),(1440,-68,28,48),(1600,-52,26,40),(402,-84,26,56)):a_=buganvilia(w_,h_,x_*3);gd.pendura(a_,x_,y_,penduro(a_,3.0,4,6))
    for x_,y_ in ((604,14),(702,15),(1176,24),(1304,24),(1054,17),(1412,17)):a_=moita_viva(40,20,x_*7,.5);gb.poe(a_,x_,y_,raiz(a_,1.8,3,6,.95,.05))
    ordena(c,ga,gb,gd);relva_viva(c,1191,SEC,yb,lambda q:380<q<1668 and not 1092<q<1372,32,14,(3,8),.40,2.4)
    c.op('l',[[int(x_),int(y_),13,'#c8ff6a'] for x_,y_ in ol]+[[X0,30,140,'#ffe0a0',.4]]);c.manchas(0,168,'56546c',.27,30,1193,64,.49,0);c.manchas(0,168,'ffdf94',.13,-16,1195,48,.54,1);c.camada('raio',raios(1024,250,1197,'fff0c0',7,.62),.10,-250,0,.17,.6,8)
    # primeiro plano: mãos de pedra, vaso caído e a trepadeira escura
    ne=lambda a_:troca(a_,NEG,0,.92);ex=[(ne(mt(140,24,61)),240,3),(ne(pose('glad',KIT,'attack2',3)),300,16),(ne(mt(120,20,63)),900,3),(ne(vaso_grande(3)),960,10),(ne(mt(150,26,65)),1430,3),(ne(pose('viking',KIT,'attack2',3)),1380,18)];c.camada('rodape',rodape(1700,1199,NEG,50,.8,ex),1.2,142,frente=True);capim_da_frente(c,1205,pal('15161c 20232a 2f3438 434a48 5c645c'));gf=c.grupo(1.15,1408,True,1)
    for i,(x_,w_,h_) in enumerate(((470,64,60),(528,50,40),(700,60,52),(1000,70,66),(1060,46,42))):a_=buganvilia(w_,h_,1201+i,.4,1.3);a_=tom(a_,(.42,.42,.52));gf.pendura(a_,x_,-8,penduro(a_,3.6,4,6))
    c.nevoa(1.05,20,140,'ffe6b4',.12,18,1203,frente=True);c.solta('folha',20,[('cc3f80','ffb8d0'),('94205a','ee78a8'),('9c8a60','ecdfb8')],-90,154);c.solta('borboleta',5,[['ee78a8','5a1238'],['fff0c0','7a6a4c']],-50,120);c.solta('poeira',40,['fff6d8','f6dca0'],-112,140);c.op('e','bando',15,-94,'#6a6058',6,'a')
    c.sons=[['vento',1024,1400,.45],['fonte',1232,120,.12]];enxuga(c);recorte_da_sala(c);return c
def vaso_grande(seed,h=46):
    """ânfora de jardim em pedra, com a boca larga e asas"""
    w=46;s=Relevo(w,h);c=w/2.;y=s.yy;l=np.interp(y,[0,3,6,12,22,32,38,41,h],[13,14,9.5,10.5,15.5,11,6,8,9.5]);X=s.xx-c;s.poe(l*np.sqrt(np.clip(1-(X/l)**2,0,1)),np.abs(X)<l);[s.fita([(c+q*9,8,2),(c+q*17,10,2.2),(c+q*17,19,2.2),(c+q*13,23,1.8)],1.,4) for q in (-1,1)]
    for yy_ in (6,15,38):s.cava(-1.6,np.abs(y-yy_)<1.2)
    o=s.pinta([CAL],(-.60,-.58,.54),seed=seed);trinca(o,seed,CAL,3,comp=(6,18));return contorna(o,'25262c')
if __name__=='__main__':roda_vivo('jardim',[jardim1],NOTA)
