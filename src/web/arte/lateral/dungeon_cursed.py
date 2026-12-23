# Catacumbas de Morvane: debaixo do cemitério. Cantaria azul-arroxeada, nichos de caveira, velas quentes e fogo ciano, névoa rente ao chão.
from dungeon import *
NOTA='Arte da dungeon Catacumbas de Morvane (Cursed): cantaria, arcos e ossário desenhados aqui; túmulos, estátuas, velas e almas do atlas do jogo.'
PED=pal('0b0c1c 13152a 1d2040 2b2f52 3d4268 535a82 6f789e 98a4c0');CLA=pal('0e1022 191c36 272b4e 383e66 4e5680 6a739c 8d98ba b9c4d6');DEN=pal('04050c 080915 0f1022 181a32 24274a')
OSSO=pal('1c1828 3a3448 5e566c 8c8292 bcb0ac e2d8c4 faf4e2');LAJE=pal('10122a 1a1d38 282c48 383e5c 4a5272 60698a 7c86a4');TERRA=pal('1a1222 281c30 382a40 4a3850 5e4a62 755f76 8f7a8c');ESC=pal('0e1022 1c1f3a 2b3052 3c4368 525a80 7079a0 9aa6c4 c6d2e0')
MUS=pal('12142c 1b2340 243358 2e4668 3c5e7a 5a8494');VELA='ffb050';FOGO='3fe0d0';NEV='7f8cc4'
@guarda
def arcada(w,h,seed,p,cor_,f,n,meia,mola,topo,luz=3,col=5):
    """arcada ao longe: parede de pedra com arcos, colunas entre eles e uma ou outra vela. Repete na largura. mola e topo contados do pé"""
    b=vazio(w*2,h);r=random.Random(seed);m=np.ones((h,w*2),bool);yy,xx=np.mgrid[0:h,0:w*2].astype(float);Q=[]
    for i in range(n*2):
        cx=(i%n+.5)*w/n+(i//n)*w;a=meia*(.9+.2*np.random.RandomState(seed+i%n).rand());H=float(topo-mola);R=(H*H+a*a)/(2*a);X=np.abs(xx-cx);dy=np.clip((h-mola)-yy,0,None);v=np.where(yy>=h-mola,X<a,(dy<H)&(X<np.sqrt(np.maximum(0,R*R-dy*dy))-(R-a)));m&=~v;Q.append((cx,a))
    o=alvenaria(m,seed,p,(9,14),(14,32));d=nd.distance_transform_edt(m);z=m&(d<7);o[z,:3]=np.where((((yy*.8+xx*.6)%11)<1)[z][:,None],p[1],p[min(len(p)-1,5)]);z=m&(d<1.6);o[z,:3]=p[min(len(p)-1,6)]
    o=o[:,:w]
    for i in range(n):
        x=i*w/n;base(o,pilar(mola+16,col,p,seed+i),int(x),h,True)
    o=nevoa(o,cor_,f)
    for k in range(luz):
        i=r.randrange(n);x=int(i*w/n+r.choice((-1,1))*r.randrange(12,20))%w;y=h-r.randrange(18,mola);c=pal('ffd27a ff9a3c a8582c')
        for dx,dy,q in ((0,0,0),(0,-1,0),(0,-2,1),(0,1,1),(-1,0,1),(1,0,1),(0,3,2),(0,4,2)):
            if 0<=y+dy<h:o[y+dy,(x+dx)%w,:3]=c[q];o[y+dy,(x+dx)%w,3]=255
    return o
def fundo_comum(c):
    c.camada('*ceu',ceu(1024,300,'04050c 070814 0b0d1e 11142c 191e3e 232b54 303a6c 3e4a80',6,.10,.5,1.3),.03,-292)
    c.camada('*arcos1',arcada(1024,250,41,PED[:7],'2a3468',.70,8,46,54,100,7,5),.14,-250);c.nevoa(.24,-96,96,NEV,.22,3,3)
    c.camada('*arcos2',arcada(1400,262,53,PED[:7],'161a3c',.46,6,86,46,112,6,9),.40,-258);c.nevoa(.55,-52,50,NEV,.34,5,7)
def velinhas(c,x,dy,raio=26,f=.85,k='v'):
    velas(c,x,dy,k,raio,0);c.luz(x,dy-12,86,VELA if k=='v' else FOGO,f,.85,None,.75)
def braseiro_(c,x,dy,f=1.):braseiro(c,x,dy,'c',.8,46);c.luz(x,dy-46,130,FOGO,f,.9,None,.7)
def lanterna_corrente(h,p=None):
    """lanterna de vidro na ponta da corrente; devolve a peça, o perfil do balanço e o lugar da luz"""
    k=corrente(h,pal('0b0c1c 2b2f52 535a82 98a4c0'));l=peca('votive');w=max(k.shape[1],l.shape[1]);o=vazio(w,h+l.shape[0]-1);base(o,k,w//2,h+1);cola(o,l,(w-l.shape[1])//2,h-1);return o,[0,o.shape[0],2.6,4,0],[w//2,h+6,34,'#ffd84a']
def ossos_no_chao(c,L):
    for n,x,dy in L:c.poe(peca(n),x,dy)
def nichos(o,x0,y0,nx,ny,seed,dx=25,dy=26,falha=.2):
    """fileiras de nichos com caveira, osso ou vela apagada. (x0,y0) em px do mapa"""
    r=random.Random(seed)
    for j in range(ny):
        for i in range(nx):
            x=x0+i*dx+r.randrange(-1,2)+MARGEM;y=y0+j*dy+HOR+(i%2);nicho(o,x,y,18,19,PED,DEN,seed+i+j*9)
            if r.random()<falha:cola(o,escuro(peca('dead_Bones_shadow1_%d'%r.choice((1,5,13))),.7)[-10:,:16],x+2,y+8);continue
            a=caveira(OSSO,r.randrange(2));a=vira(a) if r.random()<.5 else a;cola(o,escuro(a,r.choice((.7,.8,.92,1))),x+3,y+6)
def almas(c,L):
    a=fantasma('0');c.alma([(a,2,x,y,dx,5,per,'#3fc8c0',40) for x,y,dx,per in L])
@guarda
def rodape_cripta(w,h,seed,p):
    """primeiro plano escuro: entulho, grade torta, caveiras e uma vela apagada. Repete na largura"""
    o=vazio(w,h);r=random.Random(seed)
    for k in range(9):x=int((k+r.random()*.5)*w/9);W=r.randrange(50,120);H=r.randrange(10,24);base(o,rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*(.7+.25*math.sin(u*13+k)),seed+k,3,9),seed+k,p,12,.75),x,h+2,True)
    for x in (260,292,324,1010,1042):base(o,troca(peca('ruinrail' if x in (324,1010) else 'rail'),p,0,.8),x,h+6,True)
    for x in (120,540,1180,1500):base(o,troca(caveira(OSSO,x%2),p,.1,1),x,h-r.randrange(8,16),True)
    return o
def frente_comum(c,s,alto=46):
    c.camada('*rodape',rodape_cripta(1700,48,61,pal('05060d 0a0b18 121429 1b1e3a 282c50')),1.2,142,frente=True)
    c.camada('*alto',abobada(1410,60,71,pal('05060d 090a17 101226 181b36 23274a 32375e'),3,9,alto),1.15,topo=True,frente=True)
    g=c.grupo(1.15,1410,True,1);r=random.Random(73);K=[corrente(h,pal('05060d 12142a 23274a 3c4268'),gancho=i%2) for i,h in enumerate((24,38,52,30))]
    for i in range(9):a=K[i%4];g.pendura(a,int((i+r.random()*.7)*157),r.randrange(-4,4),penduro(a,2.6,4,0))
    T=[teia(52,44,80+i,'5a628c','2c3154') for i in range(3)]
    for i,x in enumerate((470,940,1410)):g.pendura(T[i] if i%2 else vira(T[i]),x-442 if i%2 else x-24,8)
def piso(c,seed,yb=-28,**k):
    """o chão da galeria continua por trás dos arcos e some na penumbra"""
    c.terra,_=chao(LARG,CHAO+BARRA,seed,LAJE,TERRA,tam=20,centro=84+BARRA,meia=58,solta=15,mistura=TERRA,poucas=.20,var=.85,gasto=.4,tufos=.10,**k);corte(c.terra,170+BARRA,PED[:6],'070812',seed+5);H=CHAO+BARRA;yy=np.arange(H)[:,None]-BARRA;l=yb+(linha(LARG,40,seed+7,3)-.5)*5;f=np.clip((4-yy)/(4-yb),0,1)+(bay(H,LARG)-.5)*.16;q=(np.floor(np.clip(f,0,1)*6)/6*.62)[...,None];c.terra[...,:3]=np.where(yy[...,None]<6,(c.terra[...,:3]*(1-q)+pal('181d44')[0]*q),c.terra[...,:3]).astype(np.uint8);c.terra[yy<l]=0
FIM=lambda m,s:alvenaria(m,s,PED,falta=.08,torto=3)
DEG=[(172-i*21,-8-i*13) for i in range(15)]
CARM=pal('160a1c 2c1030 4c1c46 742c5a a04464 c86a6c');OURO=pal('3a2416 6a4420 a8742c dcae4c')
def vela_nicho(c,L):
    """vela acesa dentro de nicho ou na quina da pedra. L=[(x,y)] em px do mapa, y = pé"""
    for x,y in L:
        a=vazio(5,8);a[2:,1:4,:3]=pal('d8c89c')[0];a[2:,3,:3]=pal('9a7e64')[0];a[2:,1:4,3]=255;a[5:,0:5,:3]=pal('b8a684')[0];a[6:,0:5,3]=255;c.acesa(a,x,y);c.FG.append([x,y-6,.2,'v',16]);c.luz(x,y-6,52,VELA,.75)
def dg_cursed1():
    c=Dg('dg_cursed1','05060e','070812',(.40,.42,.56));c.LZ=[];fundo_comum(c);piso(c,1141)
    a=alvenaria(pe_parede(np.ones((ALT,LARG),bool),1159),1161,PED);trinca(a,1163,PED,46)
    # arcos abertos: cada um com a sua ficha para as aduelas
    AR=[arco(318,84,-46,-112),arco(762,74,-46,-108),arco(944,74,-46,-108),arco(1290,94,-40,-106),arco(1822,80,-46,-110)];v=np.zeros((ALT,LARG),bool)
    for i,(m,f) in enumerate(AR):aduelas(a,m,f,CLA,1171+i*5,12,14,.30 if i==3 else .0);v|=m
    caiu=forma(LARG,ALT,MP([(1330,-60),(1350,-104),(1392,-124),(1420,-96),(1402,-50),(1372,-20)]),1177,5,12);v|=caiu;livre=espessura(a,v,1179,11);a[livre]=0;contraluz(a,livre,'5a6ab0',.40,1.5)
    # o que existe atrás dos arcos, no mesmo chão
    b=vazio(LARG,ALT)
    for n,x,dy in (('vault',300,-12),('dead_Grave_shadow1_1',362,-14),('sarc',724,-12),('urn',780,-11),('dead_Grave_shadow1_9',806,-13),('coffin',986,-11),('dead_Grave_shadow1_14',930,-13),('watcher',1262,-13),('dead_Grave_shadow1_12',1332,-12),('vault',1836,-13)):base(b,troca(peca(n),PED,.02,.92),x+MARGEM,HOR+dy)
    b=nevoa(b,'181d44',.34);cola(b,a,0,0);p=c.plano=b
    # chegada: a luz da lua desce pela escada
    luar=forma(LARG,ALT,MP([(-170,-280),(112,-280),(136,-190),(156,-120),(168,-60),(170,8),(-170,8)]),1181,3,16);esp=espessura(p,luar,1183,12);yy,xx=np.mgrid[0:ALT,0:LARG].astype(float);d=np.hypot((xx-MARGEM+110)/230.,(yy-HOR+210)/230.);u=tinta(np.clip(1.0-d*.90+(fbm(LARG,ALT,46,40,1185,3)-.5)*.26,0,.99),pal('080a18 0f1328 1a2142 2a3664 425490 6c84bc a4bce0 dcebf6'),.55);p[esp]=u[esp];escada_parede(p,DEG,ESC,1187)
    # ossário e nicho do anjo: arcos cegos
    m,f=arco(1556,106,-34,-104,8);aduelas(p,m,f,CLA,1191,13,15);o=ossario(216,112,1193,OSSO,DEN);t=vazio(LARG,ALT);cola(t,o,1448+MARGEM,HOR-104);p[m]=t[m];z=m&(nd.distance_transform_edt(m)<5);p[z,:3]=(p[z,:3]*.45).astype(np.uint8)
    m,f=arco(1118,42,-60,-106,8);aduelas(p,m,f,CLA,1195,11,13);g_=tinta(.12+.5*np.clip((yy-HOR+100)/110.,0,1)+(fbm(LARG,ALT,10,10,1197,2)-.5)*.3,DEN,.4);p[m]=g_[m]
    nichos(p,442,-92,8,3,1199);nichos(p,1672,-96,3,3,1201,23,27);nichos(p,1036,-90,1,3,1203);nichos(p,1182,-90,1,2,1205);nichos(p,440,-196,9,2,1207);nichos(p,1240,-196,8,2,1209);nichos(p,1960,-200,7,2,1211)
    for x,h in ((200,150),(410,150),(662,150),(853,140),(1042,150),(1420,150),(1716,150),(1928,150)):base(p,pilar(h,9,CLA,1213+x),x+MARGEM,HOR+7);
    for x,y,l in ((234,-104,1),(400,-104,-1),(688,-100,1),(1384,-104,-1),(1744,-104,1),(1900,-104,-1),(1076,-104,1)):t=teia(40,34,1219+x,'6f789e','343a60',l);cola(p,t,x-(0 if l>0 else 40)+MARGEM,HOR+y)
    musgo_em(p,1221,MUS,.62,(1,5))
    tun,f=arco(2134,78,-42,-94,14);aduelas(p,tun,f,CLA,1223,13,14,.10);es=espessura(p,tun,1225,14);p[es]=breu(es,'05060e','22405e')[es]
    # peças em pé
    P=c.poe;an=encurta(peca('angel'),52,80);P(troca(an,CLA,.04,1),1118,5);P(peca('sarc'),470,7);P(peca('sarc'),640,7);P(peca('altar'),1556,9);P(peca('dead_Pile_sculls_shadow1'),1470,10);P(peca('skulls'),1622,10)
    en=lambda W,H,s:rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.6*(.75+.25*math.sin(u*11+s)),s,3,9),s,CLA,13,.75,desce=.4);P(en(120,34,5),1366,10);P(en(46,16,6),1432,12);P(en(38,14,8),1300,11)
    ossos_no_chao(c,(('dead_Bones_shadow1_3',590,11),('dead_Bones_shadow1_7',884,11),('dead_Bones_shadow1_1',1000,12),('dead_Bones_shadow1_6',1760,11),('dead_Bones_shadow1_15',250,12)))
    for x,dy,q in ((520,11,.8),(556,12,.8),(1086,11,.9),(1150,11,.9),(1512,13,.8),(1602,13,.8),(1690,11,.8),(210,11,.7),(1946,11,.8)):velinhas(c,x,dy,26,q)
    vela_nicho(c,((456,-62),(531,-36),(581,-88),(631,-62),(1690,-68),(1713,-42),(1046,-42),(1192,-68)))
    braseiro_(c,690,10,.8);braseiro_(c,1016,10,.8);c.fecha()
    c.luz(-90,-170,280,'a4bce0',1.15,.95);c.luz(70,-30,190,'8aa4d8',.55);c.luz(120,30,170,'8aa4d8',.45,.45)
    encosta(c,-1,1231,FIM);descida(c,1233,ESC,PED,'05060e','2a4c70',borda=CLA[1:],junta=17,tam=(5,8))
    c.acaba();c.camada('feixe',feixes(1235,[(-130,-250,30,.80,260),(-90,-262,42,.70,280),(-30,-262,22,.62,270)],'c8dcf4'),1,-HOR,0,.17,.4)
    g=c.grupo()
    for x,h in ((318,30),(762,26),(944,34),(1822,28)):o,pf,l=lanterna_corrente(h);g.pendura(o,x,-(112 if x in (318,1822) else 108)+2,pf,luz=l);c.fontes.append((x,-60,80,VELA,.5))
    for x,y,s,k in ((590,-104,3,3),(232,-100,5,3),(1454,-104,7,3),(1660,-104,9,3),(1968,-104,11,3)):
        if k:e=estandarte(24,62,CARM,s,OURO,1+s%3,PED);g.pendura(e,x,y,[4,e.shape[0],2.2,3,6])
    almas(c,((880,-14,60,23),(1330,-20,44,29),(1810,-12,40,26)))
    c.op('h',c.FG);c.op('l',c.LZ+c.brilho+[[2150,66,70,'#22405e']]);c.nevoa(1.0,-16,58,NEV,.20,7,23)
    frente_comum(c,1);c.nevoa(1.06,60,100,NEV,.07,-9,29,frente=True);jamba(c,1241,FIM,tinge='4a6a9a')
    c.solta('poeira',16,['c6d2e0','ffd27a'],-104,120);c.op('e','bando',19,-86,'#070812',11);c.op('e','olhos',14,'#7ff0dc',1290,-40,3.2)
    c.sons=[['vento',60,420,.3],['fogo',690,120,.35],['fogo',1016,120,.35],['fogo',1556,150,.25],['vento',1300,500,.2]]
    return c
def anjo_partido():
    """o anjo de Morvane, colossal: asa direita quebrada, rachaduras e lágrimas escuras. Devolve o anjo e o pedaço de asa caído"""
    A=amplia(peca('olWing')[:66],1.78,CLA,3,detalhe=.10,suave=.55);h,w=A.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(float);c=w/2;q=(ruido(w,h,9,9,5)-.5)*13;fora=(xx>c+44+(yy-40)*.35+q)&(yy<80)|(xx<c-92+q)&(yy<34)|(((xx-c-10)/9.)**2+((yy-3)/7.)**2<1+q*.05)
    asa=A.copy();asa[~((xx>c+44+(yy-40)*.35+q)&(yy<80))]=0;A[fora]=0;m=A[...,3]>0;b=m&nd.binary_dilation(fora,iterations=2);A[b,:3]=CLA[1];b2=m&nd.binary_dilation(b,iterations=1)&~b;A[b2,:3]=np.minimum(255,A[b2,:3]*1.25+12).astype(np.uint8);trinca(A,9,CLA,16,comp=(12,44))
    for x,y,n in ((-7,24,17),(6,24,23)): # lágrimas
        X=c+x
        for j in range(n):A[int(y+j),int(X):int(X)+(2 if j<n*.6 else 1),:3]=CLA[0 if j%5 else 1];X+=.12*math.sin(j*.7)
    return A,recorta(np.rot90(asa,1))
def dg_cursed2():
    c=Dg('dg_cursed2','04050c','060710',(.33,.36,.52));c.LZ=[];fundo_comum(c);piso(c,2141)
    a=alvenaria(pe_parede(np.ones((ALT,LARG),bool),2159),2161,PED);trinca(a,2163,PED,60);v=np.zeros((ALT,LARG),bool)
    AR=[arco(446,112,-48,-150),arco(706,112,-48,-150),arco(966,112,-48,-150)]
    for i,(m,f) in enumerate(AR):aduelas(a,m,f,CLA,2171+i*5,14,17,.06 if i==1 else 0);v|=m
    livre=espessura(a,v,2179,13);a[livre]=0;contraluz(a,livre,'4a5aa0',.40,1.5);b=vazio(LARG,ALT)
    for n,x,dy in (('coffin',380,-12),('sarc',512,-12),('watcher',640,-13),('dead_Grave_shadow1_12',772,-13),('dead_Grave_shadow1_1',898,-14),('watcher',1034,-13)):base(b,troca(peca(n),PED,.02,.90),x+MARGEM,HOR+dy)
    b=nevoa(b,'141940',.36);cola(b,a,0,0);p=c.plano=b
    # chegada: escada de frente dentro de um arco, com o resto de luz da galeria no alto
    m,f=arco(70,58,-46,-108,8);aduelas(p,m,f,CLA,2191,13,14);es=espessura(p,m,2193,9);yy,xx=np.mgrid[0:ALT,0:LARG].astype(float);u=tinta(np.clip(.95-np.hypot((xx-MARGEM-70)/74.,(yy-HOR+112)/70.)*.85+(fbm(LARG,ALT,20,16,2195,3)-.5)*.2,0,.99),pal('070917 0f1430 1c2650 33467e 5c78b4 9ab4dc'),.5);p[es]=u[es];esc_=vazio(LARG,ALT);escada_frente(esc_,70,8,-86,50,30,11,ESC,2197,.62,.95,.62);esc_[~(m&(nd.distance_transform_edt(m)>3))]=0;cola(p,esc_,0,0)
    # ábside: arco cego enorme, nervuras e o anjo na frente
    m,f=arco(1350,146,-30,-176,8);aduelas(p,m,f,CLA,2201,16,18,.04);g_=alvenaria(m,2203,DEN,(13,18),(20,40));p[m]=g_[m]
    for x in (1264,1306,1394,1436):base(p,escuro(pilar(190,5,PED[:6],2205+x,base_=0),.72),x+MARGEM,HOR+4)
    z=m&(nd.distance_transform_edt(m)<9);p[z,:3]=(p[z,:3]*.5).astype(np.uint8);m2,f=arco(1706,46,-40,-84,8);aduelas(p,m2,f,CLA,2207,12,13);g_=tinta(.10+.5*np.clip((yy-HOR+80)/90.,0,1)+(fbm(LARG,ALT,10,10,2209,2)-.5)*.3,DEN,.4);p[m2]=g_[m2]
    nichos(p,1806,-94,8,3,2211,25,27);nichos(p,146,-92,4,3,2213);nichos(p,1116,-94,3,3,2215,24,27);nichos(p,1530,-94,4,3,2217,24,27);nichos(p,1120,-200,16,2,2219);nichos(p,-100,-200,12,2,2221)
    for x,h,R in ((318,176,12),(576,176,12),(836,176,12),(1096,176,12),(1190,176,10),(1512,176,10),(1636,150,9),(1776,150,9),(2030,150,9)):base(p,pilar(h,R,CLA,2223+x),x+MARGEM,HOR+8)
    for x,y,l in ((336,-104,1),(556,-108,-1),(596,-104,1),(1076,-106,-1),(1656,-80,1),(1796,-106,1),(12,-106,1)):t=teia(44,38,2229+x,'6f789e','343a60',l);cola(p,t,x-(0 if l>0 else 44)+MARGEM,HOR+y)
    A,asa=anjo_partido();P=c.poe;A=tingida(A,FOGO,.22,30,116);na_parede(p,A,1350-A.shape[1]//2+MARGEM,HOR+6-A.shape[0],7,6,.4)
    en=lambda W,H,s:rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.6*(.75+.25*math.sin(u*11+s)),s,3,9),s,CLA,13,.75,desce=.4)
    P(en(84,20,5),1268,10);P(en(96,24,6),1440,11);P(asa,1470,12);P(en(44,14,8),1498,14);al=peca('altar').copy();al[:18]=0;al=recorta(al);P(al,1350,13);P(peca('dead_Pile_sculls_shadow1'),1224,11);P(peca('skulls'),1392,14);P(peca('skulls'),1316,15)
    ossos_no_chao(c,(('dead_Bones_shadow1_6',470,11),('dead_Bones_shadow1_7',760,11),('dead_Bones_shadow1_3',1120,12),('dead_Bones_shadow1_15',1560,12),('dead_Bones_shadow1_1',980,12),('dead_Bones_shadow1_12',1880,11)))
    def tampo(w,h): # tampa de túmulo gasta, com moldura entalhada
        yy,xx=np.mgrid[0:h,0:w].astype(float);u=np.abs(xx-(w-1)/2);t=.62-.10*(1-yy/h)+(fbm(w,h,22,10,2233,3)-.5)*.5-.0015*xx;q=np.minimum(w/2-9-u-(1-yy/23.)*5,np.minimum(yy-3,19-yy));t=np.where((q>=0)&(q<1.2),t-.30,t);t=np.where((q>=1.2)&(q<2.2),t+.16,t);o=tinta(np.clip(t,.04,.99),CLA[1:],.2);trinca(o,2235,CLA,2,comp=(14,30));return o
    estrado(c,1700,90,2237,tampo,lambda w,h:alvenaria(np.ones((h,w),bool),2239,CLA,(30,31),(16,30)),'0b0c1c')
    for x,dy,q in ((300,12,.7),(596,12,.8),(816,12,.8),(1176,12,.7),(1536,12,.7),(1668,13,.8),(1748,13,.8),(1980,12,.8),(142,12,.7)):velinhas(c,x,dy,26,q)
    braseiro_(c,1246,12,.8);braseiro_(c,1454,12,.8);c.fecha();
    c.FG.append([1350,-20,2.1,'c',0]);c.luz(1350,-14,250,FOGO,.82,.80,96);c.luz(1350,24,300,FOGO,.62,.34);c.luz(70,-80,150,'9ab4dc',.8,.9);c.luz(1706,-24,80,VELA,.7)
    vela_nicho(c,((203,-46),(1141,-20),(1579,-46),(1832,-46),(1908,-72),(1983,-20)))
    encosta(c,-1,2235,FIM);encosta(c,1,2237,FIM);c.acaba();g=c.grupo()
    for x,h in ((446,44),(706,34),(966,48)):o,pf,l=lanterna_corrente(h);g.pendura(o,x,-118,pf,luz=l)
    for x,y,s in ((1158,-112,3),(1544,-112,5),(576,-104,7),(836,-104,9),(1856,-112,11)):e=estandarte(26,66,CARM,s,OURO,1+s%3,PED);g.pendura(e,x,y,[4,e.shape[0],2.2,3,6])
    almas(c,((520,-14,70,25),(900,-20,60,31),(1500,-50,36,27)));c.op('h',c.FG);c.op('l',c.LZ+c.brilho);c.nevoa(1.0,-16,60,'6fb0c0',.22,6,23)
    frente_comum(c,1);c.nevoa(1.06,60,100,'6f9cc0',.08,-9,29,frente=True);c.solta('brasa',14,['b4ffe8','3fe0d0','137a74'],-96,60,frente=False);c.solta('poeira',14,['b4ffe8','c6d2e0'],-104,120);c.op('e','bando',23,-88,'#060710',11)
    c.sons=[['fogo',1350,340,.6],['vento',70,420,.25],['vento',800,600,.2]]
    return c
CENAS=[dg_cursed1,dg_cursed2]
