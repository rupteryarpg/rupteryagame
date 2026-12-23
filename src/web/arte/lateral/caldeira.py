# Caldeira Ancestral, sala do Dragão Ancião: o fundo de uma cratera. Paredes de basalto em tubos de órgão, coroa de céu vermelho no alto,
# quedas de lava ao longe e o crânio fossilizado de um dragão do tamanho da tela, com o tesouro e as armaduras derretidas aos pés.
# O dragão é preto: atrás dele fica o clarão, e o piso é cinza clara, sem laranja (que é a cor do aviso do golpe).
from colosso import *
from vida import LAVA,RIO2,quadros_do_rio,mapa_de_lava
OSS=pal('1e1216 3e2a2a 654a42 8e6e5a b5957a d4ba98 ecdcba fdf6de');CHI=pal('120c12 281c22 443436 63494a 866a60 a98d7a d0b89c');DEN=pal('3a2620 7a5c48 b89c78 e4d2aa fdf6dc')
BAS=pal('0c080d 18121a 28202a 3a3039 4f444c 685a60 86767a aa9b9a');CIN=pal('2e282c 423b3f 585054 6f6666 857b78 9b918b b2a79f cec4b9')
LV=pal('7a1a0a b0300c dc5410 f58222 ffae3c ffd868 fff6bc');AR='b04a24'
def orgao(w,h,seed,p,larg=(13,25),topo=None,pe=None,junta=(15,38),quente=None,lisa=1.):
    """tubos de basalto: três faces à vista, juntas em alturas soltas, tampo claro. topo(u) e pe(u) em fração da altura; coluna que acaba antes do
       chão pende, com a ponta sextavada na sombra (quente: cor do clarão que vem de baixo)"""
    r=random.Random(seed);o=vazio(w,h);L=[];x=-r.randrange(3,9);topo=topo or (lambda u:0.);pe=pe or (lambda u:1.2)
    while x<w-3:l=r.randrange(*larg);u=min(1,max(0,(x+l/2)/w));L.append((x,l,int(h*topo(u)+r.uniform(-1,1)*l*.55),int(h*pe(u)+r.uniform(-1,1)*l*.9),r.random()));x+=l-r.randrange(1,3)
    for x,l,a,b,z in sorted(L,key=lambda q:q[4]):
        b=min(b,h);n=b-a
        if n<5:continue
        yy,xx=grade(l,n);u=(xx+.5)/l;f1=.27+.10*z;f2=.70+.09*z;t=np.where(u<f1,.47,np.where(u<f2,.63,.25))+(z-.5)*.12+(ruido(l,n,2.4,30,seed+x)-.5)*.20*lisa+(ruido(l,n,30,46,seed+x+3)-.5)*.34
        y=r.uniform(4,junta[1])
        while y<n: # junta: risco escuro com a quina de baixo acesa, um pouco arqueado
            c=y+1.6*((u-.5)*2)**2+(u-.5)*r.uniform(-3,3);t=np.where(np.abs(yy-c)<.7,t-.26,t);t=np.where(np.abs(yy-c-1.4)<.7,t+.11,t);y+=r.uniform(*junta)
        ch=max(2,l*.17);tp=yy<ch*(1.25-np.abs(u-.5)*1.5)+.5;t=np.where(tp&(a>-2),.84+(ruido(l,n,5,3,seed+x+5)-.5)*.2,t);t=np.where((xx<1)|(xx>=l-1),.05,t);c_=vazio(l,n);m=yy>=np.abs(u-.5)*2*ch*.55 if a>-2 else np.ones((n,l),bool)
        if b<h:
            q=n-1-yy;m&=q>=np.abs(u-.5)*2*ch*.8;d=q-np.abs(u-.5)*2*ch*.8;t=np.where(d<ch*.9,.13,t);c_[:]=tinta(np.clip(t,.02,.99),p,.10)
            if quente is not None:z_=(d<ch*2.6)&((d<1.6)|(d/(ch*2.6)+bay(n,l)*.5<.62));c_[z_,:3]=(c_[z_,:3]*.45+pal(quente)[0]*.55).astype(np.uint8)
        else:c_[:]=tinta(np.clip(t,.02,.99),p,.10)
        c_[~m]=0;y=0;d=0;C=vazio(l+4,n)
        while y<n:q=r.randrange(9,21);C[y:y+q,2+d:2+d+l]=c_[y:y+q];y+=q;d=max(-2,min(2,d+r.choice((-1,1)))) # cada tambor sai 1 px do prumo: a aresta não corre reta
        cola(o,C,x-2,a)
    return o
def cranio(seed=5):
    """crânio de dragão de perfil, virado para quem entra. A linha do horizonte fica em z0; os furos deixam ver a lava"""
    W,H,z0=590,268,250;Y=lambda *P:[(x,y+z0,r) for x,y,r in P];b=Barro(W,H)
    b.bola(356,z0-70,78,49,40);b.bola(410,z0-58,44,40,30,k=14);b.tubo(Y((346,-64,43),(264,-63,34),(188,-61,26),(114,-61,20),(66,-62,14),(44,-60,8)),ach=.92,k=16);b.bola(58,z0-60,20,15,14,k=8)
    b.tubo(Y((388,-32,21),(330,-18,16),(250,-9,12),(170,-6,11),(100,-7,10),(58,-13,8),(42,-20,5)),z=-10,k=8);b.bola(376,z0-34,24,24,20,z=4,k=8)
    b.tubo(Y((236,-82,6),(272,-97,12),(318,-102,14),(366,-94,11)),z=28,k=7);b.tubo(Y((258,-44,8),(312,-37,12),(366,-36,14),(400,-48,10)),z=22,k=6);b.tubo(Y((150,-56,5),(206,-50,7),(262,-46,8)),z=17,k=6)
    for x,y,r in ((112,-80,7),(140,-84,8),(172,-88,9),(206,-92,9)):b.bola(x,z0+y,r*1.6,r,r*1.1,z=15,k=5)
    b.soma((fbm(W,H,34,10,seed,3)-.5)*5+(fbm(W,H,9,5,seed+1,2)-.5)*1.6);b.cava(330,z0-122,46,9,5);b.beira(seed+2,1.6,9)
    P=lambda L,x:float(np.interp(x,[q[0] for q in L],[q[1] for q in L]));cima=((48,-50),(66,-49),(114,-43),(188,-37),(264,-31),(330,-24));baixo=((50,-23),(100,-17),(170,-17),(250,-21),(330,-32))
    for x,l,r in ((52,15,4.4),(70,27,6.6),(95,20,5.6),(119,14,4.8),(140,12,4.4),(163,20,6),(188,14,5),(210,11,4.4),(231,14,5),(252,10,4),(270,9,3.8),(287,7,3.2)):y=P(cima,x);b.tubo(Y((x,y-5,r),(x-1,y+l*.5,r*.74),(x+3,y+l,.7)),z=8,mat=2,k=1.2)
    for x,l,r in ((61,15,4.6),(83,18,5.4),(107,13,4.8),(130,11,4.4),(152,9,4),(176,13,4.6),(200,10,4),(222,9,3.8),(243,8,3.4)):y=P(baixo,x);b.tubo(Y((x,y+5,r),(x,y-l*.5,r*.72),(x+2,y-l,.7)),z=-2,mat=2,k=1.2)
    b.tubo(Y((398,-92,24),(446,-101,20),(494,-100,15),(534,-118,10),(560,-152,6),(570,-196,1.4)),z=8,mat=1,anel=(8,2.6));b.tubo(Y((412,-62,17),(458,-63,13),(502,-68,9),(534,-84,4),(546,-100,1)),z=6,mat=1,anel=(7,2.2));b.tubo(Y((402,-33,12),(440,-27,9),(476,-29,5),(498,-39,1)),z=9,mat=1,anel=(6,1.6));b.tubo(Y((330,-108,9),(344,-124,6),(368,-134,1.6)),z=22,mat=1,anel=(5,1.4));b.tubo(Y((92,-78,8),(86,-94,5),(94,-112,1.2)),z=12,mat=1,k=2,anel=(5,1.2))
    b.fura(296,z0-66,24,16,.10,3,fundo=9,borda=4);b.fura(212,z0-66,22,8,.06,5,fundo=5);b.fura(82,z0-68,11,4.6,-.22,7,fundo=5);b.fura(368,z0-66,15,20,.15,9,fundo=8,borda=4)
    o=b.pinta([OSS,CHI,DEN],seed,amb=.13,dif=.80,mancha=.16,parede=4);trinca(o,seed+4,OSS,20,comp=(12,46));o=beira_acesa(o,'ff8a34',(1,1),.72,3,seed=seed);o=beira_acesa(o,'ffd890',(-1,-1),.30,1,seed=seed+3);o=tingida(o,'d8501c',.26,z0-46,z0+12);yy,xx=grade(W,H)
    BO=poligono(W,H,[(56,z0-52),(200,z0-42),(340,z0-28),(384,z0-34),(330,z0-14),(200,z0-10),(100,z0-12),(52,z0-22)]);q=np.clip((xx-70)/260.,0,1);g=cheia(W,H,pal('0e060a 1c0a0e 341012 5a1a14 8c2c16 c4501c f08a34'),.10+.62*q**2.2+(fbm(W,H,16,7,seed+9,3)-.5)*.30);g[~BO]=0
    for x in range(74,330,17): # dentes do lado de lá, na sombra
        for j in range(9):y=int(P(cima,x))+z0+j+4;l=int((9-j)*.32);g[y,x-l+5:x+l+6,:3]=OSS[2 if j<6 else 3];g[y,x-l+5:x+l+6,3]=255
    cola(g,o,0,0);o=g
    F=Barro(W,H);F.tubo(Y((384,-96,20),(424,-120,17),(464,-134,12),(500,-162,8),(514,-204,1.6)),mat=1,anel=(8,2.6));F.tubo(Y((300,-100,8),(306,-120,5),(322,-134,1.4)),mat=1,anel=(5,1.4));f=beira_acesa(escuro(F.pinta([OSS,CHI],seed+7),.62),'e0601e',(1,-1),.8,2);cola(f,o,0,0);return f,z0
def monte_de_ouro(w,h,seed,f=None,b=None):
    """moeda sobre moeda, com a luz do monte inteiro: nenhuma mancha lisa. O pé é redondo e avança b px para a frente"""
    b=b or max(4,int(h*.30));H=h+b;yy,xx=grade(w,H);u=(xx+.5)/w*2-1;D=silhueta(w,h,f or (lambda u:math.sin(math.pi*min(1,max(0,u)))**.75*(.80+.20*math.sin(u*8+seed))),seed,2.2,13);m=np.zeros((H,w),bool);m[:h]=D;m|=(yy>=h-1)&(((yy-h+1)/b)**2+(np.abs(u)*1.02)**2.4<1-.22*(linha(w,11,seed+2,2)[None]-.5));o=vazio(w,H);a=np.where(m.any(0),m.argmax(0),H);s=nd.gaussian_filter1d(a.astype(float),5);g=np.gradient(s)
    t=.50+np.clip(-g*.8,-.3,.3)[None]*-1+(fbm(w,H,26,12,seed,3)-.5)*.55-.34*np.clip((yy-a[None])/H,0,1);o[m]=tinta(np.clip(t-.24,.02,.9),OURO,.3)[m];r=random.Random(seed);n=len(OURO);Q=[];ys,xs=np.where(m)
    for _ in range(int(len(ys)/6.4)):i=r.randrange(len(ys));Q.append((ys[i],xs[i],r.random()))
    for y,x,z in sorted(Q):
        k=t[y,x]+(z-.5)*.46;c=int(max(1,min(n-2,k*n)));l=2 if z<.7 else 3
        for j,(e,q) in enumerate(((l-1,1),(l,0),(l-1,-2))):
            Y=y+j-1
            if 0<=Y<H:
                for X in range(x-e,x+e+1):
                    if 0<=X<w:o[Y,X,:3]=OURO[max(0,min(n-1,c+q+(1 if q==1 and X<x else 0)))];o[Y,X,3]=255
    return recorta(contorna(o,'2a120c'))
def moedas(seed,n=5):
    """moedas perdidas no chão"""
    o=vazio(20,9);r=random.Random(seed)
    for _ in range(n):
        x,y=r.randrange(3,17),r.randrange(2,7);c=r.randrange(2,5)
        for j,(e,q) in enumerate(((1,1),(2,0),(1,-2))):o[y+j-1,x-e:x+e+1,:3]=OURO[max(0,c+q)];o[y+j-1,x-e:x+e+1,3]=255
    return recorta(o)
def derretida(w,h,seed,p=ACO,q=.5):
    """couraça que o sopro do dragão derreteu: o peito cede, os ombros escorrem e o metal empoça"""
    r=random.Random(seed);b=Barro(w,h);b.bola(w/2,h-4,w*.49,4.6,3,pot=2.4);b.bola(w*.5,h*.56,w*.21,h*.36,11,k=3,pot=2.5);b.bola(w*.27,h*.42,w*.15,h*.15,10,-.35,z=4,k=1.5);b.bola(w*.74,h*.50,w*.14,h*.14,9,.5,z=4,k=1.5);b.tubo([(w*.38,h*.24,2.6),(w*.5,h*.29,2.8),(w*.62,h*.23,2.6)],z=9,k=1)
    for k_ in range(7):x=w*(.18+.64*k_/6.)+r.uniform(-2,2);b.tubo([(x,h*.52,2.6),(x+r.uniform(-2,2),h*.76,2.),(x+r.uniform(-4,4),h-4,3.2)],z=5,k=3)
    b.soma((fbm(w,h,8,14,seed,2)-.5)*2.);o=b.pinta(p,seed,amb=.10,dif=.70,mancha=.10,alcance=10);yy,xx=grade(w,h);z=(o[...,3]>0)&(((xx-w*.5)/(w*.10))**2+((yy-h*.235)/(h*.05))**2<1);o[z,:3]=pal('0a0608')[0];z=(o[...,3]>0)&(np.abs(xx-w*.5)<.8)&(yy>h*.34)&(yy<h*.70);o[z,:3]=p[1];return tingida(o,'ff7a2a',.46,h*.62,h)
def lava_fria(c,seed):
    """lava que esfriou em pregas de corda, com cinza por cima: relevo baixo onde se luta, marcado nas beiras"""
    W,H=LARG,CHAO+BARRA;P,i,f,dx,dy=celulas_do_piso(W,H,seed,120,.42,.95);r=np.random.RandomState(seed+3);n=len(P);a=r.rand(n)*1.3-.65+np.where(r.rand(n)<.3,1.2,0);R=70+110*r.rand(n);X=dx*np.cos(a)[i]+dy*np.sin(a)[i];V=-dx*np.sin(a)[i]+dy*np.cos(a)[i];fa=(np.hypot(X+R[i],V)+(fbm(W,H,40,16,seed+5,3)-.5)*26)/9.5;pr=np.abs(np.sin(fa*np.pi))**.6;am=np.clip((fbm(W,H,130,40,seed+6,3)-.40)*5,0,1)*np.clip(f/9,0,1)
    Z=pr*2.6*am+(r.rand(n)[i]-.5)*4+(dx*np.cos(a)[i]+dy*np.sin(a)[i])/120*5+(fbm(W,H,22,9,seed+7,3)-.5)*3-3*np.exp(-f/2.2);q=calmaria(seed=seed+8,fraco=.30);o=pinta_piso(Z,CIN,seed,amb=.50,dif=.46,forca=q,mancha=.13,tom=(r.rand(n)[i]-.5)*.07+np.clip((fbm(W,H,130,30,seed+11,3)-.50)*1.1,-.02,.12),junta=(f<1.0)&(ruido(W,H,30,14,seed+9)>.30))
    c.terra=o;return f
def caldeira1():
    c=Sala('caldeira1','7a2414','0c080c');c.im['quadros']=quadros_do_rio(2,RIO2)
    s=ceu(1024,300,'14060c 220a10 3c1014 641a16 982c18 cc4a1c ee7a2c fcb050',19,.10,.14,1.0);c.camada('ceu',s,.02,-300);FU=pal('1c0c10 341418 561e1c 8a3420 c85c2a');c.camada('fumo',corre_nuvem(1024,150,23,FU,6,(240,420),(56,104),luz=(.05,.95),chato=.9),.04,-270,22)
    # parede do fundo da cratera: baixa no meio, onde se luta, e alta dos lados
    rim=lambda u:.30+.36*np.exp(-((u-.40)/.17)**2)*1.0;lg=orgao(1024,180,31,ar(BAS,'c0502a',.58),(5,11),lambda u:rim(u)-.06*abs(math.sin(u*31)),None,(9,22),lisa=.6);yy=np.arange(180)[:,None];lg=nevoa(lg,'f07a30',np.clip((np.arange(180)-84)/96.,0,1)*.62);lg=indexa(aquieta(indexa(lg,34),256,3),34);c.camada('longe',lg,.10,-176)
    tl=lambda x:-176+int((lg[:,x-5:x+6,3].min(1)>0).argmax());QL=lambda w,h,s_:queda(w,h,s_,pal('b8401a dc6020 f48a34 ffb450 ffd878 fff2b8'),8,topo=2,larga=1.12,fios=(2.4,28),veloz=1,espuma=.5);c.quadros([(QL(w,-4-tl(x),41+k),8,x,-4,8,k*3) for k,(x,w) in enumerate(((150,13),(296,18),(356,8),(470,22),(640,14)))],.10,1024);c.nevoa(.14,-126,130,'ffa648',.34,5,43)
    # paredes do meio: fecham a entrada e abrem na arena
    m=vazio(1200,300);MB=ar(BAS,'6a2416',.34)
    a=orgao(430,270,51,MB,(11,21),lambda u:.02+.46*max(0,(u-.45)/.55)**1.3+.05*math.sin(u*17),None,(13,30));cola(m,a,60,30);a=orgao(440,270,53,MB,(11,21),lambda u:.50-.44*min(1,u/.62)**.9+.05*math.sin(u*19),None,(13,30));cola(m,a,790,30);a=orgao(150,120,55,ar(BAS,'8a3018',.42),(9,16),lambda u:.35+.5*abs(u-.5)*2,None,(10,24));cola(m,a,508,182);m=tingida(m,'d8581e',.34,214,300);c.camada('meio',aquieta(indexa(beira_acesa(m,'ff9440',(1,0),.5,1),40),256,3),.34,-294)
    tm=lambda x:-294+int((m[:,x-8:x+9,3].min(1)>0).argmax());c.quadros([(queda(24,int(-14-max(-250,tm(410)+30)),57,LV,8,topo=4,larga=1.12,fios=(2.8,34),veloz=1,espuma=.8),8,410,-14,9),(queda(30,int(-14-max(-250,tm(892)+20)),59,LV,8,topo=4,larga=1.12,fios=(2.8,34),veloz=1,espuma=.8),8,892,-14,9,3)],.34,1200);c.nevoa(.4,-88,96,'ff8a34',.34,6,61)
    # chão
    f=lava_fria(c,71);corte(c.terra,170+BARRA,BAS[:6],'0c080c',73)
    lago_=Rio([(520,-20),(640,-34),(820,-42),(1000,-46),(1250,-48),(1480,-46),(1620,-38),(1730,-24)],[(520,-16),(640,-9),(820,-4),(1000,0),(1250,2),(1480,-2),(1620,-8),(1730,-18)],75,(9.,3.2));gl=c.grupo();[gl.poe(tingida(nevoa(orgao(w,h,s_,BAS,(9,17),lambda u:.08+.8*abs(u-q)**1.2,None,(10,24)),'7a2a16',.22),'ff8a30',.40,h-26,h),x,int(lago_.yt[x-lago_.xa])-4) for x,w,h,s_,q in ((700,96,44,201,.6),(842,60,30,203,.3),(940,110,52,205,.45),(1520,84,40,207,.5),(1640,100,56,209,.7))];lon,y0=beira_longe(lago_.W,lago_.yt,77,ar(BAS,'7a2a16',.25),ar(BAS[:7],'7a2a16',.2),None,alt=(6,14),campo=8,fios=0,pedra=True,pontas=60);c.fixo('margem',tingida(lon,'ff8a30',.5,lon.shape[0]-30,lon.shape[0]),lago_.xa,y0)
    c.mapas.append(mapa_de_lava(lago_,dict(LAVA,v=[17,28])));c.op('a',0);gp=c.grupo();[gp.poe(tingida(pedregulho(w,h,s_,BAS,None,9),'ff9a34',.75,h*.45,h+2),x,y) for x,y,w,h,s_ in ((716,-14,26,13,211),(806,-24,18,9,213),(884,-14,30,14,215),(966,-26,20,10,217),(1566,-20,28,13,219),(1628,-16,22,10,221))];yb,cr=nossa_margem(c,[lago_],79,pal('2a1a1c 45302e 6a4a40 8e6a58 b28c74 d8b49a'),falha=.10,elevacoes=[(330,90,-14),(1740,60,-12)],limiar=-6,lasca=(BAS,13,CIN[3:]),tam=(3,7));sombra_da_frente(c.terra,-BARRA,.30,130,44)
    # marco: o crânio
    cr_,z0=cranio();X=1262;p=c.poe;MO=monte_de_ouro;c.solo();c.fixo('cranio',cr_,X-cr_.shape[1]//2,-z0);sombra_do_pe(c,cr_[:z0+13],X,13,fundo=11)
    for w,h,s_,x,y in ((200,24,83,1092,18),(130,19,85,1226,20),(214,38,87,1396,20),(92,17,89,1000,17),(120,20,91,1512,18),(70,12,93,900,15),(120,12,95,1316,27),(76,9,97,1160,25),(52,8,103,742,14),(44,6,104,1052,27)):p(MO(w,h,s_),x,y,False)
    p(pedregulho(150,30,81,BAS,tam=17),1590,12);p(pedregulho(110,30,99,BAS,tam=17),560,10);p(pedregulho(60,18,101,BAS),820,11)
    for a,x,y in ((elmo(3,1.1),1030,20),(elmo(5,1.0,OURO),1456,23),(derretida(48,40,7),1150,24),(derretida(44,34,9),1556,18),(derretida(46,38,11),862,17),(espada(46,3,14),1066,17),(espada(54,5,-9),1288,21),(espada(42,7,24),1424,16),(espada(50,9,-18),950,16),(espada(44,11,8,ACO),770,14),(espada(48,13,-14,ACO),688,12),(espada(40,15,20,ACO),612,12),(espada(38,17,-28),1340,28)):p(a,x,y)
    beirada_de_pedras(c,105,BAS,26,livre=lambda x:x<980 or x>1540);c.fecha();sombra_do_pe(c);espalha(c,np.ones(c.terra.shape[:2],bool),[moedas(k,3+k%4) for k in range(7)],107,16,(24,40),k=.8,x=(980,1560));espalha(c,np.ones(c.terra.shape[:2],bool),[moedas(k,2+k%3) for k in range(5)],109,9,(146,164),k=.8,x=(640,1600));c.pecas_fixas()
    brilhinhos(c,[(1040,8),(1072,2),(1110,-2),(1130,10),(1204,12),(1232,6),(1286,16),(1346,0),(1378,-12),(1412,-8),(1440,8),(1490,6),(1520,8),(1006,8),(1318,20),(902,8),(1172,20)])
    # pontas: tubos que pendem do alto e colunas partidas que descem até a frente
    G=c.grupo();qb=lambda w,h,s_:orgao(w,h,s_,BAS,(15,28),lambda u:.10+.55*abs(u-.45)+.10*math.sin(u*23+s_),None,(16,36));T1=orgao(150,250,111,BAS,(14,27),lambda u:-.1,lambda u:.98-.62*u-.08*math.sin(u*20),(16,40),'ff7a2a');T2=orgao(170,250,113,BAS,(14,27),lambda u:-.1,lambda u:.40+.58*u+.08*math.sin(u*17),(16,40),'ff7a2a')
    G.poe(T1,304,-26).poe(T2,1742,-26);barreira(c,G,[(qb(150,150,115),292,12,None),(qb(120,110,117),282,62,None),(qb(110,92,119),272,112,None),(qb(120,84,121),276,168,None),(qb(160,160,123),1756,12,None),(qb(130,116,125),1768,62,None),(qb(116,96,127),1776,114,None),(qb(120,84,129),1774,170,None)])
    for q in ((1296,-66,26,'#ff8a2a'),(1212,-66,16,'#ff7a22'),(1368,-66,20,'#ff7a22')):c.LZ.append(list(q))
    c.LZ+=[[x,-18,96,'#e0500c'] for x in (780,930,1080,1240,1400,1560)]+[[x,8,80,'#a83a10',.30] for x in (820,1000,1180,1360,1540)];c.manchas(-2,176,'1c1216',.22,-34,131,64,.48,0);c.manchas(-122,140,'ff8436',.12,30,132,32,.54);c.camada('cinza_rasteira',rajadas(1024,176,134,'e0d4c6',.28),1.,0,-86,.19);c.op('v',[[720,-20,60,10,'#3a1a18',5,9,4],[1590,-22,66,11,'#3a1a18',5,8,4],[986,-30,54,8,'#4a201a',4,10,3]])
    for per,y in ((2.3,0),(3.4,0)):c.op('e','bolha',per,y,['#d9270e','#ff7312','#77101b','#ffe890'],0)
    c.op('l',c.LZ);RP=pal('080509 120c12 20161e 34262c 6a4038');c.camada('rodape',rodape_de(1700,54,133,RP,[(orgao(90,44,135,BAS,(12,22),lambda u:.1+.7*abs(u-.4)),150,8),(espada(50,17,16),268,14),(orgao(120,50,137,BAS,(12,22),lambda u:.2+.6*abs(u-.6)),700,10),(elmo(19,1.3),800,8),(orgao(80,36,139,BAS,(12,20),lambda u:.1+.6*u),1180,8),(espada(46,21,-22),1262,12),(orgao(110,48,141,BAS,(12,22),lambda u:.7-.6*u),1500,10)]),1.2,130,frente=True)
    al=vazio(1500,90)
    for x,w,s_ in ((548,150,143),):cola(al,troca(orgao(w,90,s_,BAS,(13,24),lambda u:-.1,lambda u:.25+.55*math.sin(math.pi*u)**.8),RP,0,.9),x,0)
    c.camada('alto',al,1.15,topo=True,frente=True);c.nevoa(1.05,8,166,'b8664a',.07,12,149,frente=True);c.nevoa(1.0,-90,130,'ff9a50',.12,8,151,frente=True)
    c.solta('brasa',70,['ffe28a','ff8a3a','c83a1a'],-112,150);c.solta('poeira',60,['d8ccc0','a89a90','f4e8d8'],-112,150);c.sons=[['lavaqueda',1000,420,.6],['lavaqueda',1480,420,.6],['lava',1250,420,.6],['lava',800,260,.45],['vento',1024,1200,.3]];return enxuga(c,170)
CENAS=['caldeira1']
if __name__=='__main__':roda_vivo('caldeira',[globals()[k] for k in CENAS],'Caldeira Ancestral, sala do Dragão Ancião: tudo desenhado aqui; os quadros da lava são das cavernas do Hades do próprio jogo.')
