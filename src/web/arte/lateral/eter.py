# Jardins do Éter: a hora azul e, depois dela, a noite do eclipse. Relva turquesa e areia branca do mapa antigo, ilhas ligadas por
# pontes de tábua, flores e cristais acesos. O segundo trecho é uma ponte de mármore sobre o vazio.
from ceus import *
CR=pal('0c2c5a 124a86 1c6cb0 2f94c8 56bcd8 94e0ec dcfaff');CV=pal('1c0f3e 3a1f78 6238b4 8f5ce0 bb8cf6 dfc0ff f8ecff');FO=pal('0c2632 143e4c 1c5a60 317c7a 5aa694 94ceb0')
P_AREIA=pal('7f90b4 98a8c6 b0bed4 c4d0de d4dee6 e2e9ea eff3ee fcfdf8');P_MATO=pal('12384c 1a5060 256a76 35868c 4aa09e 68bcae 92dabe ccf8d8')
P_PEDRA=pal('2e3056 46486c 636688 8486a2 a6a9bc c6c9d2 e2e4e2 f8f9f0');MAD=pal('24161c 3c2428 583634 7a4c3c 9c6a4c bc8c62 d8b080');CORDA=pal('3a2c34 6e5a50 a89070 d0b890')
TR=pal('1e1830 33284a 4f3e60 705874 94788a baa0a4 dcc8c0');COPA=pal('123a5c 1a5678 267896 3c9cb2 64c0c6 9ce0d8 d8f8ec');COPV=pal('241c5c 3a2e86 5648ae 7a6cd0 a294e6 c8bef6 ecE8ff'.lower())
P_AGUA='0c1c4c 123070 1c4c92 2c74b4 48a2cc 7accde b6ecee f0ffff'.split()
def relva_dos_ceus(a):return veste(a,COPA,P_MATO[1:])
def comum(c,ceu_,s,curva):c.camada('ceu',ceu(1024,300,ceu_,s,.05,.6,curva),.02,-292)
def pedrinhas(c,cam,s,n,**k):espalha(c,cam,[tom(miudeza(i),(.92,.95,1.0)) for i in (0,1,2,3,5,6,7)],s,n,**k)
def lapide(a):return tom(a,(.86,.90,1.02),'2a3060',.35)
def flor(c,g,h,s_,x,dy,abre=.35,P=CR,L='56bcd8',f=FO):
    """planta uma flor de cristal com o halo dela, que balança de leve"""
    a=flor_de_cristal(h,s_,P,f,abre);g.poe(a,x,dy,raiz(a,1.6,3,0,.95,.0),0,[a.shape[1]//2,int(h*.30),int(h*.66),'#'+L]);c.sombra(a,x,dy);olho_de_luz(c,x,dy+4,int(h*.62),L,.36)
def ramo_de_cristal(p):
    return lambda o,x,y,s:cola(o,DA.cristais(20,18,s,p,3)[::-1],x-10,y-3)
def eter1():
    c=Palco('eter1','8cc8dc','6aa0cc');c.vaos=[272,1008,1680];AR='7eb6d8';c.camada('ceu',firmamento('050820 080c30 0d1444 142060 1e3482 2f54a4 4a80c2 72aed6 a2d6e2 cdf0ea',11,2.0,.05),.02,-292)
    c.camada('estrelas',estrelas(1024,240,13,190,'6a86c8 9ab8e8 d8ecff ffffff',(150,.5,30)),.02,-292);cintila(c,15,9,'8ab0e8 ffffff',-250,-62);c.camada('abismo',abismo('a2d6e2 86bcdc 6a9ed0 5080bc 3c64a4 2c4a8a',17),.02,0)
    NU=pal('2c3c84 4460a4 6c92c6 a4cce0 def6f2');c.camada('altas',corre_nuvem(1024,150,21,ar(NU,'2f4a98',.45),5,(120,260),(20,52)),.05,-236,3.0);c.camada('nuvens',corre_nuvem(1024,110,27,NU,4,(230,380),(64,106)),.08,-108,2.4);V=relva_dos_ceus
    arquipelago(c,.13,1024,[([(60,-80,120,52,[('fly_Trees3_4',.36)],.64),(300,-70,92,44,[('fly_Ruins_grass_shadow4',.5)],0)],[(0,1,12)]),([(690,-86,150,58,[('fly_Trees3_1',.26),('fly_Ruins_grass_shadow3',.62)],.44)],[])],31,AR,.58,P_PEDRA,P_MATO,MAD,CORDA,None,None,V,14)
    c.camada('mar1',corre_nuvem(1024,54,35,ar(NU,'b8dcea',.3),6,(220,360),(28,52)),.20,-42,-3.0)
    arquipelago(c,.34,1408,[([(90,-62,190,76,[('fly_Trees3_4',.22),('fly_Ruins_grass_shadow4',.56),(cristal_grande(30,36,5,CR,4),.82)],.40),(470,-72,130,62,[('fly_Trees3_4',.44)],0)],[(0,1,16)]),([(1000,-64,184,74,[('fly_Ruins_grass_shadow3',.34),(cristal_grande(28,32,9,CV,4),.74)],.56)],[])],51,'8cc4dc',.30,P_PEDRA,P_MATO,MAD,CORDA,None,(CV,3),V,20);c.camada('mar2',corre_nuvem(1408,46,55,NU,7,(220,360),(24,46)),.52,-32,3.6);c.op('c','mar1',.25,34,-3.0,1,0,0);c.op('c','nuvens',.12,232,2.4,1,0,0)
    # chão de areia branca: uma praia no lago, uma clareira no jardim das flores e outra no pé da guardiã, ligadas por um caminho que serpenteia
    cam=chao_calmo(c,441,P_AREIA,P_MATO,28,longe=('a2d6e2',.36),tipo='terra',cam_=clareiras(441,[(60,96,130,48),(590,24,170,72),(640,96,190,40),(1250,72,170,64),(1640,104,130,40),(1850,64,120,56)],(92,34,20),17,.10,PASSA(1,86,46)));pedrinhas(c,cam,445,24);fundo_da_ilha(c,447,P_PEDRA[:7],relva_=P_MATO)
    # o lago do éter, com a ilha de cristal por cima
    lago_=Rio([(402,-6),(450,-30),(540,-37),(640,-36),(730,-30),(776,-8)],[(402,-5),(450,2),(540,5),(640,6),(730,3),(776,-7)],461,(3.0,2.2));atras=vazio(LARG,HOR+28);g=c.grupo();il=ilha2(196,78,463,P_PEDRA,P_MATO,9,1.1,(CR,6));base(atras,il,590+MARGEM,HOR-40);SX=pal('46486c 7c7f9c b2b6c6 d8dce0 eef0ea ffffff')
    lon,y0=beira_longe(lago_.W,lago_.yt,465,P_PEDRA,P_MATO,SX,alt=(5,11),campo=11,fios=.6,pontas=40);c.fixo('margem',lon,lago_.xa,y0);cola(atras,lon,lago_.xa+MARGEM,HOR+y0);lago_.queda(560,26,-30).queda(634,12,-28);lago_.forca=.7
    for q in ((474,-14,8),(516,-20,6),(700,-16,8),(735,-10,6)):lago_.pedra(*q)
    lago_.mapa(atras,0,dict(p=P_AGUA,e=['ffffff','b6ecee'],v=[5,8],b='ffffff',r=52,k=.55),ceu_=pal('b6ecee 7accde 48a2cc 2c74b4 1c4c92'),mistura='123070',m_f=.22,fundo=2.2,raso=2.2,longe=1.6,agita=.7,beira_forte=.8);c.mapas.append(lago_.p);c.op('a',0);pedras_do_rio(c,lago_,P_PEDRA[1:],P_MATO[3:])
    q1=queda(24,62,467,pal('1c4c92 2c74b4 48a2cc 7accde b6ecee f0ffff'),8,topo=2,fios=(2.2,22));q2=queda(10,58,469,pal('1c4c92 2c74b4 48a2cc 7accde b6ecee f0ffff'),8,topo=2,fios=(1.8,18),espuma=.7);c.quadros([(q1,8,560,-22,11),(q2,8,634,-20,11,3)]);ly=tom(em_quadros(['lily','lily1','lily2','lily3','lily4','lily5']),(.95,.95,1.1));c.quadros([(ly,6,492,6,5),(ly,6,676,7,5,3)])
    s=c.peca;ops=[['p',1,0,[[s(il),492,-118]]]];tp,co=arvore_grande('fly_Trees3_3',1.0,TR,COPV,471);ops[0][3][:0]=[[s(tp),510,-118+12-tp.shape[0]],[s(co,[int(co.shape[0]*.5),0,2.2,3,9]),510,-118+12-co.shape[0]]];cg=cristal_grande(34,40,473,CR,5);ops[0][3].insert(0,[s(cg),606,-118+10-cg.shape[0]]);c.op('b',1.0,8.6,.1,ops);olho_de_luz(c,590,-52,54,'56bcd8');olho_de_luz(c,626,-124,30,'94e0ec')
    yb,cr=nossa_margem(c,[lago_],1441,SX,elevacoes=[(x,l,y*1.4) for x,l,y in ((60,60,-16),(272,84,-20),(900,40,-13),(1008,84,-21),(1240,110,-14),(1480,60,-12),(1680,86,-20),(1870,60,-14))]+[(1390,30,15)],limiar=-5,lasca=(P_PEDRA[1:],11,P_MATO[2:]),tam=(3,7))
    luz_na_crista(c,yb,'ccf8d8');beira_do_vazio(c,yb,-1,1443,P_PEDRA);c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.grupo(),yb,cr,[junco(9+i*2,460+i,P_MATO[2:],None,7,14) for i in range(3)],1449,(9,20));c.manchas(4,164,'12384c',.22,11,45,64,.50,0)
    p=c.poe;ga=c.grupo();g=c.grupo();pb=lambda k,x,dy,d=1.8:(g.poe(a:=V(peca(k)) if isinstance(k,str) else k,x,dy,raiz(a,d,3,7,.9,.03)),c.sombra(a,x,dy));fl=lambda *a,**k:flor(c,g,*a,**k);VI=dict(P=CV,L='8f5ce0')
    def cr_(w,h,s_,x,dy,P=CR,L='56bcd8'):a=cristal_grande(w,h,s_,P,6 if w>50 else 4,(P_PEDRA,P_MATO[3:]));p(a,x,dy);olho_de_luz(c,x,dy-h//2,int(h*.8),L);olho_de_luz(c,x,dy+4,int(h*.7),L,.36)
    A1=arvore_grande('fly_Tree1_2',1.2,TR,COPA,481);A2=arvore_grande('fly_Trees3_3',1.45,TR,COPV,483);A3=arvore_grande('fly_Tree1_1',1.12,TR,COPA,485)
    # chegada
    cr_(54,64,489,18,8);planta(c,ga,A1,96,7);p(lapide(peca('fly_Ruins_grass_shadow3')),158,8);fl(48,491,368,10,.5);fl(34,493,808,9,.4,**VI);planta(c,ga,A2,872,6);pb('fly_Bush1_1',918,8)
    # marco: o jardim das flores gigantes, em volta do arco partido
    p(lapide(coluna_(92,3)),1212,9);p(lapide(peca('fly_Ruins_grass_shadow2')),1278,8);p(lapide(coluna_(50,4,1)),1392,8);fl(100,495,1146,10,1.);fl(66,497,1238,14,.7,**VI);fl(86,499,1338,11,.85);fl(38,501,1188,17,.35);fl(44,503,1296,18,.55,**VI)
    cr_(80,94,505,1478,10,CV,'8f5ce0');p(lapide(peca('fly_Ruins_grass_shadow1')),1560,7)
    # marco: a guardiã de asas, com a relva subindo pelo pedestal
    an=trepadeira(lapide(peca('olWing')),509,P_MATO[1:],9,(8,30));p(an,1840,12);planta(c,ga,A3,1948,6);pb('fly_Plant3_1',1774,9);fl(50,511,1888,14,.5);p(lapide(coluna_(50,6,1)),2004,8);fl(36,513,2036,10,.4,**VI)
    c.fecha();c.im['plano']=c.plano;ordena(c,ga,g);relva_viva(c,1451,P_MATO,yb,lambda x:x>0);c.op('l',c.LZ);c.nevoa(.9,-34,44,'d8f4f8',.20,8,1453);PF_=pal('0a1a38 0e2c56 164476 226498');fr=lambda w,h,s_:troca(cristal_grande(w,h,s_,CR,4),PF_)
    c.camada('rodape',rodape(1700,1455,pal('0a1c34 10304a 184a60 246a78 3a8c8e'),dens=.9,extra=[(fr(40,44,1457),420,2),(fr(30,34,1459),1230,0)]),1.2,142,frente=True);c.camada('alto',alto_escuro(1408,74,1463,pal('0a0e2a 121c44 1a2c5c 264078'),ramo_de_cristal(pal('0c1c44 163a74 2058a0 3c86c8')),3),1.15,topo=True,frente=True);c.nevoa(1.05,60,100,'d8f4ff',.10,12,1461,frente=True)
    c.solta('vagalume',15,[('56bcd8','f0ffff'),('8f5ce0','f8ecff')],-80,120);c.solta('folha',9,[('9ce0d8','d8f8ec'),('a294e6','ece8ff')],-70,150);c.solta('poeira',20,['ffffff','b6ecee'],-110,130);c.op('e','estrela',13,-108,'#e8f8ff');c.op('e','bando',17,-88,'#c8e4f4',7,'a')
    c.sons=[['queda',560,280,.55],['fonte',640,170,.4],['queda',1180,300,.14],['vento',1024,1400,.5]];return enxuga(c)
def coluna_(h,seed,quebrada=0):return pilar(h,9,P_PEDRA,seed,quebrado=quebrada,canal=4)
# ---------- segundo trecho: a noite ----------
P_MARM=pal('151a40 232c62 384684 5566a4 7587bc 98aad0 bfcee6 e8f1fb');P_MATON=pal('0a1c3a 10304e 174a64 236878 338a8e 4eaca2 7cd0b8 baf2d4');P_ROCN=pal('12143a 20245a 343a7a 505a98 727eb4 98a6cc c0cee4 e6eef8');COPN=pal('0c2450 143c70 1e5c90 2e84ac 50b0c4 86dad4 ccfae8');OUROE=pal('2c1a24 5c3426 94602c c8963c f0cc64 fff0b0 fffdf0')
def noite(a,f=.0):return tom(a,(.62-f*.2,.72-f*.2,.98-f*.15),'141a4c',.42)
def eter2():
    c=Palco('eter2','284a94','1a3070');c.vaos=[336,1072,1744];AR='2c54a0';c.camada('ceu',firmamento('02030c 04051a 070a28 0b113c 111b54 192a70 24408e 3860aa 5a8cc4 8cc0dc',111,1.9,.05),.02,-292)
    c.camada('estrelas',estrelas(1024,292,113,270,'5a74c0 8aa8e4 cfe4ff ffffff',(190,.62,38)),.02,-292);cintila(c,115,16,'7aa0e8 ffffff',-280,-46)
    au=aurora(1024,150,117,'9affd8 58e8d0 3cb0e0 6a78dc a860d0 b458b8',.84,.34,1.15,6);c.camada('aurora',au,.03,-176,1.6,1,.45,14);au2=aurora(1408,120,119,'7af0e0 48c4e4 5c84e0 9a64d4 c05cc0',.84,.36,.9,5);c.camada('aurora2',au2,.045,-128,-2.2,1,.6,20)
    e1,e2=eclipse(37,121,'04050f 080a20 0d1132 141a48','b8642e f0a850 ffe0a0 fffdf0','fffdf0 ffe8b0 b8e4f0 6aa4e8 4866c8',2.4);W=e1.shape[0]
    for n,a,re in (('coroa',e1,.45),('eclipse',e2,0)):q=vazio(1024,W);q[:,int(236-W/2):int(236-W/2)+W]=a;c.camada(n,q,.03,-68-W//2,0,1,re)
    ab=np.tile(abismo('0c1848 0a1440 0b1644 102058 18306e 244a8c',117),(1,4,1));cola(ab,estrelas(1024,400,118,260,'2c4c94 5a7cc4 a8c4ee ffffff'),0,0);c.camada('abismo',ab,.02,0);NU=pal('0c1442 162660 244480 3c6ca4 7ab0d4');c.camada('nuvens',corre_nuvem(1024,64,125,NU,4,(240,380),(40,62),luz=(-.2,-.95)),.08,-54,2.0);V=lambda a:noite(veste(a,COPN,P_MATON[1:]))
    arquipelago(c,.13,1024,[([(40,-46,120,56,[('fly_Trees3_1',.3),('fly_Ruins_grass_shadow4',.7)],.6)],[]),([(520,-52,140,58,[('fly_Ruins_grass_shadow3',.34)],.5),(780,-44,104,50,[('fly_Trees3_1',.5)],0)],[(0,1,12)])],131,AR,.54,P_ROCN,P_MATON,MAD,CORDA,None,(CR,3),V,14)
    c.camada('mar1',corre_nuvem(1024,46,135,ar(NU,'3c6ca4',.25),6,(220,360),(24,44),luz=(-.2,-.95)),.20,-30,-3.0)
    # aqueduto em ruína que ainda derrama no vazio
    aq,ya=aqueduto(470,130,137,P_ROCN,musgo=P_MATON[1:]);aq=calma(nevoa(aq,AR,.50),11);m=vazio(1408,130);cola(m,aq,400,0);r=random.Random(139)
    for x in (120,1180,1290):base(m,indexa(nevoa(pilar(r.randrange(60,84),8,P_ROCN,x,quebrado=r.choice((1,-1)),canal=4),AR,.46),12),x,132)
    il=indexa(nevoa(ilha2(190,72,141,P_ROCN,P_MATON,cristal=(CV,4)),AR,.28),22);c.camada('perto',m,.34,-72);c.op('b',2.0,11,.3,[['p',.34,1408,[[c.peca(il),1010,-46]]]]);qa=queda(18,110,143,ar(pal('16306c 24549c 3c84c0 6cb8dc aae4f0 f0ffff'),AR,.12),8,topo=2,fios=(2.2,26));x0=400+470-52;c.quadros([(qa,8,x0,ya-72+108,11)],.34,1408);c.op('v',[[x0,20,34,8,'#9adcf0',5,9,4]],.34,1408)
    c.camada('mar2',corre_nuvem(1408,40,145,NU,7,(220,360),(20,38),luz=(-.2,-.95)),.52,-22,3.6);c.op('c','mar1',.25,60,-3.0,1,0,0);c.op('c','nuvens',.12,262,2.4,.55,0,0)
    # chão: dois lances da ponte inteiros e, entre eles, as placas que se soltaram e boiam no vazio. Atrás fica o barranco de relva que segura
    # o templo e a máquina. As frestas caem nas divisas das casas do jogo: quem para tem sempre pedra embaixo do pé
    PN=pal('5c6ca0 7282b4 8898c4 9cacd0 b0bedc c4d0e6 d8e2f0 ecf4fa');cam=chao_calmo(c,541,PN,P_MATON,18,longe=('3c68b0',.30),tipo='terra',centro=130+BARRA,meia=20,solta=10,poucas=0.);H=CHAO+BARRA;yy=np.arange(H)[:,None]-BARRA;xx=np.arange(LARG)[None]-MARGEM
    VAO=((420,944),(1258,2200));cols=np.zeros(LARG,bool)
    for a,b in VAO:cols|=(xx[0]>a)&(xx[0]<b)
    fundo_da_ilha(c,547,P_ROCN[:7],y0=28,ponta=(8,26),relva_=P_MATON,cols=cols);LP=pal('222c5c 3c4a80 5a6ca2 7688ba 92a4ce aebfdf cad8ec e8f1fb');YS=[40,66,98,130,163];L_=[53,14,18,23,29,36,44,52,60];dk=tabuleiro(LARG,H,549,LP,L_,P_MATON[1:],.03,pal('0a0e2c')[0]);tx=aquieta(indexa(tabuleiro(LARG,H,557,LP,[92,48,64,120],P_MATON[1:],0.),9),256,3);z=(dk[...,:3]==LP[1]).all(-1);tx[z,:3]=(tx[z,:3]*.80).astype(np.uint8);r=random.Random(569);voa=[]
    for q in despedaca(tx,reparte(438,934,YS,549,(3,5),.55),551,LP,frente=150,mato=P_MATON[1:])+despedaca(tx,reparte(1270,2030,YS,563,(3,5),.55),565,LP,frente=150,mato=P_MATON[1:]):
        if q[4][0]<=3 and q[4][1]==1 and r.random()<(.7 if q[3]==3 else .4):voa.append(q)
        else:cola(c.terra,q[0],q[1]+MARGEM,q[2]+BARRA)
    tor=(ruido(LARG,H,16,12,551)-.5)*26+(ruido(LARG,H,70,60,552)-.5)*30;D=[(-200,452),(912,1290)];md=np.zeros((H,LARG),bool)
    for a,b in D:md|=(xx+tor>a)&(xx+tor<b)
    md&=(yy>=-8);c.terra[md]=dk[md];z=md&~nd.binary_erosion(md,iterations=2)&(yy>-6)&(yy<160);c.terra[z,:3]=P_MARM[1];c.terra[(yy<-7)&(((xx>-200)&(xx<446))|((xx>920)&(xx<1284)))]=0;an=c.terra.copy()
    for a,b in D:frente_da_ponte(c,a+(6 if a>0 else 0),b-8,553+b,P_MARM,P_MATON[1:])
    z=~md&(yy>=150)&cols[None];c.terra[z]=an[z];sombra_da_frente(c.terra,-BARRA,.26);voa=[(sombra_da_frente(a,y,.26),x,y,*q) for a,x,y,*q in voa]
    yb,cr=nossa_margem(c,[],1541,elevacoes=[(560,60,-17),(690,90,-21),(850,40,-14),(1370,60,-16),(1490,100,-22),(1744,86,-18),(1930,60,-15)],limiar=-5,lasca=(P_ROCN[1:],11,P_MATON[2:]));luz_na_crista(c,yb,'7cd0b8',.45);beira_do_vazio(c,yb,1,1543,P_ROCN)
    c.op('n',.45,30,156,'#3cb8d0',.26,16,571,64,.49,1);c.op('n',.62,34,152,'#7a5cd8',.26,-13,577,64,.52,1);c.op('n',.30,170,190,'#5c7ce8',.15,9,579,64,.50,1)
    ac=arcos(344,170,555,P_MARM,cor_='1c3680');s=c.peca;c.op('p',1,0,[[s(ac),x,214] for x in (-236,108)]+[[s(ac[:,:344]),926,214]]);c.fixo('chao',c.terra,-MARGEM,-BARRA)
    for i,(a,x,y,*_) in enumerate(voa):c.op('b',1.4,5.5+(i*37%30)/10,(i*.37)%1,[['p',1,0,[[s(a),x,y]]]])
    for i,(x,y,w) in enumerate(((478,186,34),(604,196,20),(742,190,46),(870,194,26),(1330,192,30),(1462,198,52),(1604,188,22),(1756,196,40),(1886,190,26),(1986,194,34),(2050,146,30),(2064,108,20),(2054,74,26))):a=ilha2(w,int(w*.62)+8,641+i*5,P_ROCN,P_MATON,4,1.0,(CR if i%2 else CV,2) if w>30 else None);c.op('b',2.6,6.5+(i*29%30)/10,(i*.29)%1,[['p',1,0,[[s(a),x-a.shape[1]//2,y-10]]]])
    crista(c,c.grupo(),yb,cr,[junco(9+i*2,560+i,P_MATON[2:],None,7,14) for i in range(3)],1549,(13,30));c.manchas(4,164,'0a1440',.19,15,55,64,.50,0)
    p=c.poe;ga=c.grupo();g=c.grupo();pb=lambda k,x,dy,d=1.8:(g.poe(a:=V(peca(k)) if isinstance(k,str) else k,x,dy,raiz(a,d,3,7,.9,.03)),c.sombra(a,x,dy));VI=dict(P=CV,L='8f5ce0');fl=lambda *a,**k:flor(c,g,*a,**k)
    def cr_(w,h,s_,x,dy,P=CR,L='56bcd8'):a=cristal_grande(w,h,s_,P,6 if w>50 else 4,(P_ROCN,P_MATON[3:]));p(a,x,dy);olho_de_luz(c,x,dy-h//2,int(h*.85),L);olho_de_luz(c,x,dy+4,int(h*.8),L,.36)
    # murada da ponte, com cristais acesos no alto de alguns pilares
    for a,b,sd in ((-144,446,561),(922,1284,567)):
        o,xs=parapeito(b-a,sd,P_MARM,P_MATON[1:],27,falha=.24);p(o,(a+b)//2,7,False)
        for i,x in enumerate(xs):
            if i%3!=1:h=(17,22,14)[i%3];q=cristal_grande(12,h,sd+i,CR if i%2 else CV,3);p(q,a+x,-18,False);olho_de_luz(c,a+x,-28,26,'56bcd8' if i%2 else '8f5ce0');olho_de_luz(c,a+x,8,24,'56bcd8' if i%2 else '8f5ce0',.36)
    col=lambda h,s_,q=0:pilar(h,9,P_MARM,s_,quebrado=q,canal=4);TN=pal('0e0f2e 1c1e4c 30346a 4c5288 6e76a6 949cc4 c0c8e2');A1=arvore_grande('fly_Tree1_2',1.2,TN,COPN,571);A2=arvore_grande('fly_Tree1_1',1.12,TN,pal('1c1650 342a80 5044ae 7468d2 a098ea c8c4fa f0eeff'),573)
    # marco: o templo redondo partido
    planta(c,ga,A1,512,7);assenta_largo(c,690,11,92,8);p(tolo_partido(176,108,575,P_MARM,P_MATON[1:]),690,11);cr_(24,34,577,664,-2,CR);fl(56,579,592,14,.6);fl(42,581,792,13,.45,**VI);p(col(46,583,1),846,8);pb('fly_Plant3_1',880,8)
    # marco: a máquina do eclipse
    ea=esfera_armilar(42,20,OUROE,pal('8a5a3c e0a860 ffe8a8 fffdf0'),pal('05060f 0c1030 1c2456 3a4a8a'));p(pedestal(74,30,585,P_MARM,OUROE),1490,12);c.quadros([(ea,20,1490,-15,5)]);olho_de_luz(c,1490,-62,60,'ffd890');olho_de_luz(c,1490,16,56,'ffd890',.36);fl(62,587,1414,13,.7);fl(44,589,1560,13,.5,**VI);cr_(46,62,591,1346,9,CV,'8f5ce0');p(col(80,593),1622,8)
    planta(c,ga,A2,1888,7);cr_(74,88,595,1982,10);p(noite(peca('fly_Ruins_grass_shadow4')),2036,12)
    c.fecha();c.im['plano']=c.plano;ordena(c,ga,g);f_=c.f.pop(next(i for i,o in enumerate(c.f) if o[0]=='q' and o[1]==1 and o[3][0][1]==20));c.f.append(f_);relva_viva(c,1551,P_MATON,yb,lambda x:460<x<900 or 1310<x<2050,40,dens=.42,frente=False);c.op('l',c.LZ);c.nevoa(.9,-30,44,'8ab8f0',.18,8,1553);PF_=pal('070e2c 0c2048 143c6a 20588c');fr=lambda w,h,s_:troca(cristal_grande(w,h,s_,CR,4),PF_)
    c.camada('rodape',rodape(1700,1555,pal('050a24 0a1838 12304e 1c4a62 2a6a78'),dens=.8,extra=[(fr(40,42,1557),300,2),(fr(30,32,1559),1050,0)]),1.2,142,frente=True);c.camada('alto',alto_escuro(1408,74,1563,pal('04061a 0a1030 121c48 1c2c62'),ramo_de_cristal(pal('0a1438 122c5e 1c4a84 3274ae')),2),1.15,topo=True,frente=True);c.nevoa(1.05,60,100,'8ab0f0',.10,12,1561,frente=True)
    c.solta('vagalume',22,[('56bcd8','f0ffff'),('8f5ce0','f8ecff'),('6af0c8','f0fff8')],-90,120);c.solta('poeira',22,['ffffff','8ab8f0','b6ecee'],-112,130);c.op('e','estrela',7,-110,'#e8f8ff');c.op('e','estrela',11.5,-100,'#c8dcff')
    c.sons=[['vento',1024,1400,.55],['fonte',664,150,.25],['queda',900,300,.16]];return enxuga(c)
CENAS=['eter1','eter2']
if __name__=='__main__': roda_vivo('eter',[eter1,eter2],'Arte dos dois trechos dos Jardins do Éter, feita com os objetos dos Céus do jogo e pincéis próprios.')
