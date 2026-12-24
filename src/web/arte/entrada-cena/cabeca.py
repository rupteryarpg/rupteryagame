from dragao import *
def monta(nova,D,X0,Y0,PELE,partes,ox=0,oy=0):
    """cabeça de perfil, boca aberta para o herói. Focinho em (304, 262), nuca em (416, 232)"""
    q=lambda P:D([(x+ox,y+oy,r) for x,y,r in P]);o_=lambda x,y:(x+ox-X0,y+oy-Y0)
    # chifre de lá e crista
    c=nova('chifre-la');c.tubo(q([(398,214,8),(424,190,7),(446,158,4.6),(452,132,.8)]),z=2,cor='c3c8d0',br=.5);chifre(c,passo=6,P='34343f 5b5a68 8e90a0 b8bdc8 d8dde2')
    # interior da boca
    b=nova('boca');P=[o_(322,264),o_(352,258),o_(392,246),o_(404,256),o_(392,286),o_(356,322),o_(340,320),o_(345,306),o_(343,292),o_(334,277)];g=np.zeros((b.H,b.W),np.uint8);cv2.fillPoly(g,[np.round(np.array(P)*S).astype(np.int32)],1);m=g>0;b.z=np.where(m,-6*S,b.z).astype(np.float32);yy,xx=np.mgrid[0:b.H,0:b.W]/S;b.pinta(m,rampa('140306 360810 6c1218 b02c24 d8582c',.05+.85*np.clip((402+ox-X0-xx)/80,0,1)*.6+(ruido(b.H,b.W,6*S,71)-.5)*.4),1.,.3)
    l=nova('lingua');l.tubo(q([(392,268,8),(368,286,7.6),(346,294,6),(328,286,3.8),(316,290,1.8),(310,298,.8)]),z=2,cor='b8433f',br=.6);l.relevo(-1.2*(np.abs(l.v)<.16),l.m);l.pinta(l.m,rampa('4a1016 842028 be3c40 ea8878',.32+.55*np.clip(-l.v*.5+.5,0,1)+(ruido(l.H,l.W,4*S,72)-.5)*.35),1.)
    d=nova('dentes-baixo')
    for x,y,t,r in((331,318,22,4.),(340,313,8,2.4),(347,309,12,3),(356,303,7,2.2),(363,298,10,2.7),(372,291,7,2.2),(380,284,8,2.3)):d.tubo(q([(x,y+3,r),(x-2.4,y-t*.45,r*.74),(x-1.2,y-t,.4)]),z=8,cor='f3ead2',br=.6)
    d.pinta(d.m,rampa('5e3f2c b08a5c ead7ae fffdf0',.25+.75*np.clip(d.a/11,0,1)),1.)
    e=nova('barbas')
    for x,y,a,t,r in((330,328,2.05,24,4.2),(343,328,1.85,18,3.8),(358,320,1.62,16,3.6),(376,308,1.35,18,3.8),(394,292,1.0,22,4.4)):espinho(e,*o_(x,y),a,t,r,z=2,curvo=-.24)
    chifre(e,passo=40,P='3a3a46 6c6c7a a4a8b4 dcdfe0 ffffff')
    j=nova('queixo');j.tubo(q([(408,254,19),(390,280,15),(364,307,11),(342,322,9.6),(329,322,6.4)]),z=6,k=6);j.bola(*o_(331,321),8,7,9,z=7,k=5,cor='2a2c36');musculo(j,77,.7,12);pele(j,4.2,4.4,.5,73,PELE,.44);placas(j,-1,8,lim=.22,seed=74,forca=.9)
    # crânio: focinho seco, ponte funda, sobrancelha pesada
    c=nova('cranio');c.tubo(q([(420,236,27),(394,232,25),(368,241,16.5),(343,250,11.6),(322,254,11),(309,256,9)]),z=8,k=8);c.bola(*o_(392,250),25,19,22,.35,z=10,k=7,cor='2a2c36');c.bola(*o_(313,249),10.5,8.5,10,-.35,z=13,k=5,cor='2a2c36');c.bola(*o_(404,258),15,12,14,.2,z=18,k=6,cor='2a2c36');c.tubo(q([(309,263,4.4),(322,266,4.2),(336,262,3.6),(356,257,4.4),(376,251,5),(396,245,6.6)]),z=18,k=3,cor='2a2c36')
    c.bola(*o_(394,212),17,11,12,-.62,z=12,k=8,cor='2a2c36');c.bola(*o_(408,221),13,8.5,10,-.3,z=14,k=7,cor='2a2c36');c.tubo(q([(334,242,4.4),(350,236,5.4),(364,231,6)]),z=17,k=4,cor='2a2c36');musculo(c,78,.9,13)
    t,n=pele(c,4.4,4.8,.5,75,PELE,.46,None);yy,xx=np.mgrid[0:c.H,0:c.W]/S;X,Y=xx+X0-ox,yy+Y0-oy
    c.pinta((np.hypot((X-330)/40,(Y-246)/12)<1),hexa('5a5860')[0],.30);f=np.interp(X,[306,322,336,356,376,398],[266,269,264.6,260.5,255,250]);z=(np.abs(Y-f+1)<1.3)&(X>307)&(X<398);c.relevo(-1.6,z);c.pinta(z,hexa('30161a')[0],.8)
    z=((X-311)/4.2)**2+((Y-246.5-(X-311)*.45)/2.3)**2<1;c.relevo(-4,z);c.pinta(z,hexa('040406')[0],1.,.05)
    # rugas de raiva entre a narina e o olho
    for i in range(6):x=324+i*6.2;u=(X-x)+(Y-(247-i*2.1))*.55;w=(Y-(247-i*2.1));z=np.exp(-(u/1.15)**2)*(np.abs(w)<8.5-i*.4);c.relevo(-1.9*z);c.pinta(z>.55,hexa('08080c')[0],.75);c.relevo(1.1*np.exp(-((u-2.6)/1.2)**2)*(np.abs(w)<8))
    # olho em brasa no fundo da órbita
    z=((X-372)*.94+(Y-239)*-.34)**2/90+((X-372)*.34+(Y-239)*.94)**2/26<1;c.relevo(-5,z);c.pinta(z,hexa('060508')[0],1.,.1);u=((X-370)*.94+(Y-240)*-.34);w=((X-370)*.34+(Y-240)*.94);z=(u/6.4)**2+(w/3.2)**2<1;c.pinta(z,rampa('c2180c ff5a1c ffc04a fff6c0',1-np.sqrt(np.clip((u/6.4)**2+(w/3.2)**2,0,1))),1.,.9);z=(np.abs(u+1)<.8)&(np.abs(w)<2.7);c.pinta(z,hexa('140405')[0],1.)
    c=nova('sobrancelha');c.tubo(q([(346,239,3),(358,233,5),(374,226,6.6),(394,218,8.6),(410,215,7)]),z=30,k=4,cor='2a2c36');musculo(c,79,.6,10);pele(c,4,4.4,.5,76,PELE,.60)
    d=nova('dentes-cima')
    for x,y,t,r in((310,266,15,3.4),(319,268,27,5),(329,266,9,2.6),(336,264,17,3.6),(346,261,8,2.4),(353,260,13,3.1),(362,257,7,2.2),(369,256,11,2.8),(379,253,8,2.3),(387,250,6,2)):d.tubo(q([(x,y-3,r),(x+.4,y+t*.45,r*.74),(x+3.2,y+t,.4)]),z=22,cor='f3ead2',br=.65)
    d.pinta(d.m,rampa('5e3f2c b08a5c ead7ae fffdf0',.30+.75*np.clip(d.a/11,0,1)),1.)
    # espinhos do focinho e da face
    e=nova('espinhos-face')
    for x,y,a,t,r in((319,242,-1.95,20,4.6),(333,238,-1.8,12,3.2),(346,233,-1.7,10,3),(404,266,.75,22,4.4),(413,254,.35,30,5.4),(418,238,.0,27,5)):espinho(e,*o_(x,y),a,t,r,z=22,curvo=.12)
    chifre(e,passo=40,P='4a4a56 7c7c8a b0b4bf e0e4e6 ffffff');enterra(e,.62,21)
    c=nova('chifre-ca');c.tubo(q([(386,212,10),(406,196,9.4),(436,174,7.4),(462,142,4.6),(472,108,.8)]),z=24,cor='ecf0ee',br=.6);chifre(c,passo=6.5);enterra(c,1.0,22,.42)
    c=nova('chifre-menor');c.tubo(q([(400,220,6.5),(424,212,5.6),(448,200,3.6),(464,182,.7)]),z=22,cor='ecf0ee',br=.6);chifre(c,passo=5.5);enterra(c,.9,23,.25)
