# Cume dos Ventos, sala do Grifo Real: o topo de uma montanha acima das nuvens, ventania e luz fria de manhã. O ninho gigante de troncos e
# ossos fica entre dois picos em forma de garra; estandartes de quem tentou antes, penas do tamanho do herói e um mar de nuvens que corre.
# O grifo é marrom de cabeça branca: atrás dele o ar é claro, a madeira do ninho puxa para o cinza frio e o piso é ardósia cinza e morna, sem azul (que é a cor do aviso do golpe).
from colosso import *
ROC=pal('10121d 1f2330 323747 484e60 60677a 7c8494 9aa1ab bfc4c8');NEV=pal('8890ae b0b8cc d2d8e2 ececea fdf9ee');ARD=pal('45434c 5a5760 6f6b71 847f82 989291 aca5a0 c2bbb2 dcd6ca')
TOR=pal('1a1517 302627 4c3d38 6c594d 8d7763 ae977a ceb898 eadcc0');TOE=pal('110e12 211a1c 362a2a 503f3a 6e5a4e 8e7966 b09c84');BET=pal('242229 524e57 878286 b8b2ad dcd7cb f8f4e8');OSB=pal('2a2530 594f58 8d8180 bab0a3 dcd4c3 f4eedd fffdf3')
PEN=pal('24120f 48241a 763d22 a45e30 ca8c53 e9c189 fcefd0');PEB=pal('2c2b38 5e6070 949aa6 c6cace eaeae6 ffffff');AR='a8c2d4'
MAS=pal('17131a 33282c 54423e 7a6250 a08468 c6aa86')
def garra(lado,seed):
    """pico em forma de garra, curvado para dentro, com esporões no pé e neve nos degraus. Devolve a peça já virada"""
    W,H=212,236;P=[(70,H,60),(66,H-46,49),(72,H-88,37),(94,H-122,25),(130,H-138,14),(160,H-124,7),(172,H-102,1.5)];E=[[(126,H+4,34),(142,H-34,22),(166,H-60,11),(186,H-66,1.5)],[(24,H+4,26),(18,H-40,17),(24,H-74,9),(38,H-96,1.5)]]
    a=rocha_modelada(W,H,P,seed,ROC,30,8.5,.60,NEV,E,.42,luz=(-.45,-.72,.53) if lado>0 else (.45,-.72,.53),amb=.13,dif=.76);trinca(a,seed+3,ROC,9,comp=(16,50));return a if lado>0 else vira(a)
def ovo_real(w,h,seed):
    """um ovo só, do tamanho de dois heróis, com a casca já trincada"""
    b=Barro(w+4,h+4);yy,xx=b.yy,b.xx;v=(yy-h*.58)/(h*.5);l=w/2*(1-.16*np.clip(-v,0,1));X=(xx-w/2-1)/l;V=np.where(v<0,v/1.14,v*1.18);d=X*X+V*V;b.une(24*np.sqrt(np.clip(1-d,0,1)),d<1);b.soma((fbm(w+4,h+4,16,14,seed,2)-.5)*1.4);a=b.pinta(pal('3c3336 77675f ab9882 d2c2a2 ebdfc0 faf3da fffdf0'),seed,amb=.16,dif=.86,mancha=.05,grao=.03,suave=1.2);n=fbm(w+4,h+4,9,7,seed+1,2);t=b.t;z=(a[...,3]>0)&(n>.60)&(d<.92);a[z]=tinta(np.clip(t*.92,.02,.98),pal('4a2c20 7e4c2a ac7438 d09c54 ecc886'),.1)[z];z=(a[...,3]>0)&(np.abs(n-.60)<.012)&(d<.92);a[z,:3]=(a[z,:3]*.8).astype(np.uint8);trinca(a,seed+3,pal('2a1c1c 4a3430 7a6050 a89078 d8c8a8 fff8e4'),5,comp=(12,30));return a
def ninho_real(w=380,h=84,seed=7):
    """toras inteiras, galhos brancos e ossos empilhados em volta de uma cova forrada de palha; as beiras sobem para os lados. Devolve a peça e a linha do pé"""
    W,H=w+110,h+96;cx=W/2;by=H-8;yb=by-h+22;o=vazio(W,H);r=random.Random(seed);yy,xx=grade(W,H);X=(xx-cx)/(w/2-12);SO=24.;e=X**2+((yy-yb+SO*X*X)/15.)**2<1;PA=[TOR,TOR,TOE,TOR,BET,TOE,TOR]
    def aro(a0,a1,n,rx,ry,rr,s,solta=2.):
        for k in range(n):a=a0+(a1-a0)*(k+r.uniform(-.2,.2))/n;b=a+(a1-a0)/n*r.uniform(1.25,2.1);f=lambda q:(cx+math.cos(q)*rx,yb+math.sin(q)*ry-SO*math.cos(q)**2+r.uniform(-solta,solta));p,q=f(a),f(b);tora(o,*p,*q,r.uniform(*rr),PA[r.randrange(7)],s+k,r.uniform(-4,4),(1,2))
    aro(math.pi*1.01,math.pi*1.97,13,w/2-4,17,(3.6,7),100,4.);o[e]=cheia(W,H,TOE[:5],.40-.5*(yy-yb+SO*X*X+15)/30+(fbm(W,H,12,5,seed,2)-.5)*.6)[e];PL=pal('2e2320 4a3a30 6e5844 947a5c b89e78 d8c49c')
    for _ in range(130):a=r.uniform(-.95,.95);x=cx+a*(w/2-20);y=yb-SO*a*a+r.uniform(-5,12)*math.sqrt(1-a*a);q=r.uniform(-.9,.9);l=r.uniform(6,17);graveto(o,x,y,x+math.cos(q)*l,y+math.sin(q)*l*.6-a*l*.5,r.uniform(-3,3),1.,PL,r.randrange(1,5))
    ov=ovo_real(62,72,seed+9);X0,Y0=int(cx+8-ov.shape[1]/2),int(yb+13-ov.shape[0]);cola(o,ov,X0,Y0)
    for _ in range(70):a=r.uniform(-.24,.28);x=cx+a*w/2;y=yb+r.uniform(4,15);q=r.uniform(-.7,.7);l=r.uniform(7,16);graveto(o,x-l/2,y,x+math.cos(q)*l/2,y+math.sin(q)*l*.5,r.uniform(-3,3),1.,PL,r.randrange(1,6))
    # corpo: da base para a beira, cada tora com a sombra na de baixo
    N=46
    for k in range(N):
        v=1-k/(N-1.);u=r.uniform(-.90,.90) if k%4 else r.choice((-1,1))*r.uniform(.70,.98);lar=1-.40*v**1.5;x=cx+u*(w/2)*lar;y=yb+(17*math.sqrt(max(0,1-u*u))-SO*u*u)*(1-v)+(v*(h-30)+8*v);L=r.uniform(46,128)*(1-.20*abs(u));a=-u*(.24+.40*(1-v))+(r.gauss(0,.30) if r.random()<.72 else r.choice((-1,1))*r.uniform(.6,1.15));R=r.uniform(3.6,6.4) if k%3 else r.uniform(7,11)
        tora(o,x-math.cos(a)*L/2,y-math.sin(a)*L/2,x+math.cos(a)*L/2,y+math.sin(a)*L/2,R,PA[r.randrange(7)],200+k*7,r.uniform(-7,7),(1 if r.random()<.6 else 2,1 if r.random()<.5 else 2))
        if k%5==2:q=r.uniform(-.6,.6)+(0 if r.random()<.5 else 1.);l=r.uniform(30,58);x2,y2=x+r.uniform(-40,40),y+r.uniform(-7,5);osso(o,x2-math.cos(q)*l/2,y2-math.sin(q)*l/2,x2+math.cos(q)*l/2,y2+math.sin(q)*l/2,r.uniform(3,4.8),OSB,k,r.uniform(-8,8))
    aro(math.pi*.02,math.pi*.98,9,w/2+2,19,(4.4,9.4),500,5.)
    for k in range(26): # pontas soltas para todo lado: ninho, não casco de barco
        u=r.uniform(-1,1);v=r.random();x=cx+u*(w/2)*(1-.30*v);y=yb+(17*math.sqrt(max(0,1-u*u))-SO*u*u)*(1-v)+v*(h-28);a=r.uniform(-1.3,1.3)-u*.6;l=r.uniform(16,40);tora(o,x,y,x+math.cos(a)*l*(1 if u>0 else -1),y-abs(math.sin(a))*l*(.9 if r.random()<.7 else -.6),r.uniform(1.8,3.4),PA[r.randrange(7)],560+k,r.uniform(-5,5),(0,2))
    for k,(u,a,l,R) in enumerate(((-1.0,2.5,56,5.4),(-.90,2.1,46,4.4),(1.0,.60,60,5.6),(.90,1.05,44,4.2),(-.52,2.0,34,3.4),(.62,1.1,38,3.6))):x,y=cx+u*w*.48,yb+12-SO*u*u;tora(o,x,y,x+math.cos(a)*l,y-math.sin(a)*l,R,PA[k%6],700+k*5,r.uniform(-5,5),(0,2))
    for k,(u,s) in enumerate(((-.74,1),(-.60,1),(.44,-1),(.58,-1),(.71,-1))):x,y=cx+u*w*.5,yb+16-SO*u*u;osso(o,x,y+12,x+s*16,y-40+k%2*9,3.5,OSB,k+40,s*-9,0) # costelas em pé na beira
    return aquieta(indexa(o,40),86,3),by # no escuro entre as toras o fio da casca some: menos ruído, mesma forma
def fera(s,seed,p=OSB):
    """caveira de bicho de chifre, meio enterrada"""
    b=Barro(int(74*s),int(48*s));q=lambda *L:[(x*s,y*s,r*s) for x,y,r in L];b.bola(44*s,24*s,15*s,13*s,11*s);b.tubo(q((40,26,11),(24,33,8),(9,38,5)),k=5*s);b.tubo(q((50,14,5),(62,6,4),(70,14,2.4),(68,22,.8)),z=4*s,mat=1,anel=(4*s,1.4));b.tubo(q((40,12,5),(38,2,3.4),(26,2,2),(20,8,.7)),z=5*s,mat=1,anel=(4*s,1.4));b.fura(36*s,24*s,4.6*s,4*s,0,seed);b.fura(13*s,35*s,2.6*s,1.7*s,-.3,seed+1);a=b.pinta([p,pal('17131a 33282c 54423e 7a6250 a08468 c6aa86')],seed,alcance=9,parede=0);a[b.vao]=[*pal('17121c')[0],255];return recorta(a)
def mastro(h,seed,inc,neve=NEV):
    """lança fincada num monte de pedra, torta do vento"""
    w=int(abs(inc)+44);o=vazio(w,h+4);x0=w/2-inc/2;tubo(o,[(x0,h+2,2.5),(x0+inc*.45,h*.5,2.2),(x0+inc,11,1.7)],MAS,seed,fios=3);X=int(round(x0+inc))
    for y,l in ((1,0),(2,0),(3,1),(4,1),(5,2),(6,2),(7,2),(8,1),(9,1)):
        for d in range(-l,l+1):o[y,X+d]=[*ACO[5 if d<0 else 4 if d==0 else 2],255]
    o=contorna(o,'100d12')[1:-1,1:-1];a=pedregulho(34,13,seed+5,ROC,neve,9,3);base(o,a,int(x0),h+4);return o,X-w//2
def piso_do_cume(c,seed):
    """rocha viva: placas que mergulham para o mesmo lado, camadas finas e poucas fendas compridas; arranhões de garra e neve só nas beiras"""
    W,H=LARG,CHAO+BARRA;P,i,f,dx,dy=celulas_do_piso(W,H,seed,96,.34,.9);r=np.random.RandomState(seed+3);n=len(P);a=.35+(r.rand(n)-.5)*.9;g=.5+.5*r.rand(n);v=(-dx*np.sin(a)[i]*.9+dy*np.cos(a)[i]+(fbm(W,H,46,20,seed+5,3)-.5)*30)/11.;cam=np.abs((v%1)-.5)*2;Z=(dx*np.cos(a)[i]+dy*np.sin(a)[i])/96*g[i]*7+(r.rand(n)[i]-.5)*5+cam*1.7*(fbm(W,H,90,30,seed+6,3)>.44)+(fbm(W,H,18,8,seed+7,3)-.5)*3.2-3.4*np.exp(-f/1.8)
    q=calmaria(seed=seed+8,fraco=.32);o=pinta_piso(Z,ARD,seed,amb=.47,dif=.46,forca=q,mancha=.10,tom=(r.rand(n)[i]-.5)*.08,junta=(f<1.0)&(ruido(W,H,34,16,seed+9)>.34));R=random.Random(seed+11)
    for x,y,l,s in ((900,118,46,1),(1096,72,58,-1),(1190,136,52,1),(1392,96,60,1),(1530,60,40,-1),(700,60,40,1)): # três garras de cada vez
        for k in range(3):
            for j in range(l):
                u=j/l;X=int(x+MARGEM+j*s+k*5);Y=int(y+BARRA+k*7-8*math.sin(u*2.2)+u*9);e=1 if u<.12 or u>.8 else 2
                o[Y:Y+e,X,:3]=ARD[1];o[Y+e,X,:3]=ARD[6] if (j+k)%7 else ARD[5]
    m=fbm(W,H,130,30,seed+13,3);y_=np.arange(H)[:,None]-BARRA;m=m+.34*np.clip(1-(y_+6)/26.,0,1)+.30*np.clip((y_-138)/24.,0,1)>.75;l_,n_=nd.label(nd.median_filter(m,9));tm=nd.sum(np.ones_like(m),l_,np.arange(n_+1));m=(l_>0)&(tm[l_]>900);c.neve=m;c.terra=mancha_de(o,m,NEV[1:],seed+14,2,.70);return f
def cume1():
    c=Sala('cume1','b6cdd8','a9bfd2');s=firmamento('1c3c66 2c5886 4a7eaa 78a6c4 a8c8d4 d2e2dc f0eed6 fbf0cc',11,1.15,.05);yy,xx=grade(1024,300);d=np.hypot(xx-292,(yy-236)*1.0);B=bay(300,1024)
    a=np.clip(1-d/170.,0,1)**1.5+(fbm(1024,300,150,12,13,3,True)-.5)*.10*(d<190);a=np.clip(np.floor(a*7+(B-.5)*.35+.5)/7,0,1)[...,None]*.86;s[...,:3]=(s[...,:3]*(1-a)+pal('fff7de')[0]*a).astype(np.uint8)
    s[d<17,:3]=pal('fffef6')[0];c.camada('ceu',s,.02,-292);c.camada('cirros',cirros(1024,150,15,pal('9dbdd0 c4d8de e6ece4'),.42,(260,9)),.03,-276,44);c.camada('serra',serra(1024,96,17,pal('6e90b2 84a4c0 9dbace b8cfda'),.8,120,120,pal('b4cbd8 d2e0e4 eef0ea'),.44,pe=('c6d8de',.55)),.06,-92)
    NU=pal('86a0c0 a9bfd4 cbd9e4 e8edee fffbf0');NL=ar(NU,'c8dae2',.45);c.camada('mar0',corre_nuvem(1024,56,19,NL,7,(200,340),(26,48)),.10,-58,24)
    m=vazio(1024,300);g1=rocha_modelada(330,300,[(120,300,96),(112,200,74),(124,110,52),(166,46,32),(226,24,17),(268,48,7),(282,84,1.5)],21,ROC,46,12,.55,NEV,[[(236,300,60),(262,220,34),(298,172,16),(318,166,2)]],.42);g2=rocha_modelada(300,250,[(110,250,86),(104,160,64),(118,86,42),(158,36,24),(206,30,11),(236,56,2)],23,ROC,42,11,.55,NEV,(),.42);cola(m,g1,60,0);cola(m,vira(g2),590,50);base(m,rocha_modelada(110,170,[(56,170,40),(52,90,26),(60,30,12),(66,4,3)],25,ROC,28,8,.6,NEV,(),.42),24,300);c.camada('picos',indexa(nevoa(m,AR,.56),24),.17,-262);c.camada('mar1',corre_nuvem(1024,84,27,NU,6,(240,400),(44,76)),.26,-54,58)
    m=vazio(1300,170)
    for k,(x,w,h) in enumerate(((110,170,132),(300,120,84),(436,90,54),(980,130,76),(1130,190,128))):base(m,rocha_modelada(w,h,[(w*.5,h,w*.42),(w*.47,h*.55,w*.30),(w*.55,h*.2,w*.16),(w*.60,3,w*.05)],31+k*3,ROC,26,7,.6,NEV,(),.42),x,170)
    c.camada('penhas',indexa(nevoa(m,'93adc4',.36),28),.42,-140);c.camada('mar2',corre_nuvem(1408,92,37,NU,6,(280,460),(56,84)),.58,-44,104)
    for n_,f_,y,v in (('mar2',.66,44,112),('mar1',.5,112,76),('mar2',.74,150,124),('mar1',.6,238,84)):c.op('c',n_,f_,y,v,1,0,0)
    f=piso_do_cume(c,41);corte(c.terra,170+BARRA,ROC[:7],'a9bfd2',43);yb,cr=nossa_margem(c,[],45,None,elevacoes=[(430,60,-10),(640,90,-13),(860,60,-7),(1010,80,-18),(1500,90,-19),(1700,90,-22)],limiar=-5,lasca=(ROC[1:],13,NEV[1:]));luz_na_crista(c,yb,'fff8e4',.6);sombra_da_frente(c.terra,-BARRA,.26,130,44);beira_do_vazio(c,yb,-1,47,ROC,346)
    # marco: as duas garras e o ninho
    p=c.poe;A=garra(1,51);D=garra(-1,57);na,by=ninho_real();na=nevoa(na,'8c9fb6',np.linspace(.10,.30,na.shape[0]));c.solo();c.cola_fixo('garra_e',A,1010,15);c.cola_fixo('garra_d',D,1490,16);c.fixo('ninho',na,1250-na.shape[1]//2,9-by)
    for a,x,y in ((A,1010,15),(D,1490,16),(na[:by+3],1250,12)):sombra_do_pe(c,a,x,y,fundo=11)
    for a,x,y in ((pedregulho(130,30,61,ROC,NEV,18),1086,17),(pedregulho(110,26,63,ROC,NEV,17),1420,18),(pedregulho(70,18,65,ROC,NEV),930,14),(pedregulho(84,20,67,ROC,NEV),1590,13),(fera(1.,3),1170,20),(vira(fera(.8,5)),1354,21),(elmo(7,.9),1296,19),(espada(40,9,24),1118,18),(pedregulho(110,34,69,ROC,NEV,18),742,9),(pedregulho(56,18,71,ROC,NEV),560,9),(espada(44,11,-16),610,10),(elmo(11,.85),648,12)):p(a,x,y)
    MT=[]
    for x,h,s_,inc,y in ((462,84,81,9,9),(700,96,83,-7,8),(842,74,85,10,9),(1584,92,87,8,11),(1676,64,89,-5,9)):a,X=mastro(h,s_,inc);p(a,x,y);MT.append((x+X,y-h+12))
    beirada_de_pedras(c,60,ROC,30,NEV,livre=lambda x:not 1090<x<1410);c.fecha();sombra_do_pe(c);c.pecas_fixas();VM=pal('2a0c14 5a161e 8e2a28 bc4a38 de7c58 f6b890');AZ=pal('10182e 1e2f54 33507e 5078a4 82a6c4 bcd4de');CR=pal('4a3e3a 7e6e60 b0a088 d6c8aa f0e6cc fffaea');OU=pal('3a2410 6e4818 a87628 d6a640 f2d070 fff0b8');BF=[bandeira(w,h,8,91+k,q,rasgo=1.1,onda_=3.4) for k,(w,h,q) in enumerate(((78,22,VM),(88,26,AZ),(66,20,CR),(84,24,VM),(60,20,OU)))];c.quadros([(b,8,x+b.shape[1]//16-1,y+b.shape[0]-5,17,k*3) for k,(b,(x,y)) in enumerate(zip(BF,MT))])
    g=c.grupo()
    for k,(h,x,y,q,inc,ba) in enumerate(((48,958,16,PEN,.42,3.5),(42,1140,9,PEB,.34,0),(52,1372,11,PEN,.46,3.5),(40,1462,20,PEB,.40,0),(46,1560,12,PEN,.36,4),(44,792,12,PEN,.44,3),(38,520,11,PEB,.38,0),(40,1052,-66,PEN,.5,3))):a=penona(h,101+k,q,inc,barras=ba);g.poe(a,x,y,raiz(a,3.6,4,0,.96,0)) if y>0 else g.poe(a,x,y,raiz(a,3.6,4,0,.96,0));c.sombra(a,x,y) if y>0 else 0
    na_=c.grupo();[na_.poe(a,x,y,raiz(a,3.2,4,0,.96,0)) for a,x,y in ((penona(44,131,PEN,.45,barras=3),1112,-52),(penona(40,133,PEB,.36),1330,-56),(penona(46,135,PEN,.40,barras=3.5),1404,-50))]
    # ponta direita: o costão do pico fecha a passagem
    G=c.grupo();CO=lambda w,h,s_,v=0:rocha_modelada(w,h,[(w*.55,h,w*.46),(w*.52,h*.62,w*.36),(w*.60,h*.28,w*.22),(w*.66,4,w*.08)],s_,ROC,30,8,.6,NEV,(),.42);barreira(c,G,[(CO(230,250,141),1786,16,None),(CO(130,110,143),1742,58,None),(CO(130,96,145),1770,108,None),(CO(150,80,147),1776,160,None),(pedregulho(90,40,149,ROC,NEV,18),1716,170,None),(pedregulho(74,34,151,ROC,NEV,17),352,14,None),(pedregulho(60,24,153,ROC,NEV,15),330,88,None),(pedregulho(84,34,155,ROC,NEV,17),338,166,None)])
    c.nevoa(.95,-22,62,'ffffff',.24,86,161);c.manchas(-2,176,'232a44',.23,96,163,64,.48,0);c.camada('neve_rasteira',rajadas(1024,176,164,'f6f5ee',.30),1.,0,170,.20);c.op('l',c.LZ);RP=pal('0b0e18 161b28 262d3e 3e485c 8a96aa');c.camada('rodape',rodape_de(1700,46,165,RP,[(pedregulho(120,40,167,ROC,NEV,18),160,10),(penona(40,169,PEB,.5),236,6),(pedregulho(90,28,171,ROC,NEV,16),720,8),(pedregulho(140,44,173,ROC,NEV,18),1180,12),(penona(36,175,PEN,.4),1270,6),(pedregulho(80,26,177,ROC,NEV,15),1540,8)]),1.2,132,frente=True)
    c.camada('fiapos',riscos_de_vento(1024,250,181,'ffffff f6f8f6 e2ecf2',44,(18,70),2.2),1.08,-110,230,.62,frente=True);c.nevoa(1.05,20,150,'f8fbff',.13,120,183,frente=True);c.nevoa(1.0,-112,110,'ffffff',.16,96,185,frente=True);c.op('c','mar1',1.06,184,120,1,0,0,frente=True);c.op('c','mar2',1.12,226,150,1,0,0,frente=True)
    c.solta('folha',26,[('e9c189','fcefd0'),('ffffff','eaeae6'),('a45e30','ca8c53')],-96,150);c.solta('poeira',54,['ffffff','eef4f8'],-112,150);c.op('e','bando',9,-92,'#46566e',8,'a');c.sons=[['vento',1024,1500,1.0],['vento',1250,400,.6]];return enxuga(c)
CENAS=['cume1']
if __name__=='__main__':roda_vivo('cume',[globals()[k] for k in CENAS],'Cume dos Ventos, sala do Grifo Real: tudo desenhado aqui.')
