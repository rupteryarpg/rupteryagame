# Campos das Harpias: terra de penhasco e vento forte. Agulhas de pedra com ninhos no alto, cascatas, árvores de copa laranja
# pendidas pelo vento. No segundo trecho, a tempestade: chuva inclinada, relâmpago ao longe, moinho e o ninho colossal.
from ceus import *
P_MATO=pal('1f4038 2f5840 447448 5f9052 80ae64 a4c878 cce294 f0f8bc');P_CAM=pal('7c7068 988c80 b2a698 c8bdae d9cfc0 e7dfd0 f3eee2 fffcf4');P_ROC=pal('2a2630 3f3842 5a5056 76696a 948680 b2a596 d0c4b0 eee6d2')
LAR=pal('4a2420 7a3a24 a8582a ce7a36 e89c4c f4bc72 fadca2');TRO=pal('1e1618 35262a 54403c 765a4c 9a7a5e bc9c78 dcc29c');GAL=pal('1c1012 341e1a 54301f 784628 9c6234 c08444 dcaa66 f2d298');PEN=pal('2a2430 5a5058 8c8488 c0b8b4 eae4da ffffff');PEB=pal('1c1416 3a2620 5c3c2a 84583a b08458 dcb88a')
CORDA=pal('3a2c26 6e5a44 a88e64 d6bc8c');MAD=pal('1e1418 38262a 5a3e38 7e5a46 a47c58 c8a478');P_AGUA='0c3a56 145a74 1e7e90 38a2a8 6cc6bc a4e0cc d8f4e0 ffffff'.split();P_QU=pal('145a74 1e7e90 38a2a8 6cc6bc a4e0cc d8f4e0 ffffff');EST=dict(p=P_AGUA,e=['ffffff','a4e0cc'],v=[9,16],b='ffffff',r=34,k=.95)
SEI=pal('4a4448 6c6466 8c8480 aca498 ccc4b4 ece6d6')
def verde(a,co=LAR):return veste(a,co,P_MATO[1:])
def limo(a,p=P_MATO):return tinge_cor(a,p[1:],.27,.56,.30)
def ninho_alto(w,h,seed,cor_,f,g=GAL,pe=PEN):a,b=ninho(w,h,seed,g,penas=pe);return indexa(nevoa(junta(a,b),cor_,f),16)
def agulhas(seed,L,p,mato,cor_,f,g=GAL,pe=PEN,copa=None,h=190):
    """agulhas de pedra ao longe. L=[(x, larg, alt, 'n' ninho, 'a' árvore ou '')]. Repete em 1024 px"""
    m=vazio(1024,h)
    for i,(x,w,H,q) in enumerate(L):
        a=calma(nevoa(agulhao(w,H,seed+i,p,mato),cor_,f),14);base(m,a,x,h,True)
        if q=='n':base(m,ninho_alto(int(w*1.05),int(w*.36)+4,seed+30+i,cor_,f-.05,g,pe),x,h-H+15,True)
        elif q=='a':base(m,indexa(nevoa(copa,cor_,f),12),x,h-H+12,True)
    return m
def ramo_de_folhas(p):return lambda o,x,y,s:folhagem(o,x,y,13,8,p,s,folha=4)
def graveta(w,s):
    """uns gravetos caídos do ninho"""
    o=vazio(w,11);r=random.Random(s)
    for k in range(4):y=r.randrange(2,9);graveto(o,r.randrange(1,6),y,w-r.randrange(2,8),min(9,max(2,y+r.randrange(-4,5))),r.uniform(-2,2),1.0,GAL,3+k%3)
    return o
def capinzal(c,seed,p,cor_,f,desvio):
    """morro de capim alto no plano de trás, com o vento correndo por ele"""
    mo=calma(colina(1408,64,seed,ar(p[1:7],cor_,f),.55,190),6);c.camada('morro',mo,.55,-56);yb=64*(1-.55)+(linha(1408,190,seed,3,True,.45)-.5)*64*.55*1.2;cp,a=segue(nevoa(capim(1408,28,seed+2,p[2:7],.62,(6,20),.9,60),cor_,f*.9),yb);c.faixa('capinzal',cp,.55,-56-26+a,[cp.shape[0]-1,0,desvio,4,6],32)
def harpias1():
    c=Palco('harpias1','bfe0cc','8cc4c4');c.vaos=[272,880,1520];AR='a4d2cc';c.camada('ceu',firmamento('174a6c 1f6284 2c7c98 4096a8 62b0b4 8ec8c0 b8dcc8 dfeccc f8f2d2',211,1.5,.05),.02,-292);c.camada('abismo',abismo('dfeccc b8dcc8 8ec8c0 62b0b4 4096a8 2c7c98',213),.02,0)
    P_CI=pal('7cb8bc a6d2cc d2e8da f6faec');c.camada('cirros',cirros(1024,150,215,P_CI[:3],.40,(220,9)),.03,-270,-16);c.camada('cirros2',cirros(1408,60,217,P_CI[1:],.46,(260,8)),.05,-116,-30);NU=pal('84b8bc aad2ce d0e6d8 eef4e2 fffef2');c.camada('nuvens',corre_nuvem(1024,100,219,NU,4,(220,380),(56,98)),.08,-88,-10);T3=verde(peca('fly_Trees3_1'))
    c.camada('agulhas',agulhas(223,[(70,74,136,'n'),(190,34,92,''),(380,58,120,'a'),(610,88,148,'n'),(740,36,88,''),(900,60,112,'a')],P_ROC,P_MATO,'6fa8ac',.40,copa=T3),.12,-172);c.camada('mar1',corre_nuvem(1024,54,231,ar(NU,'c4e2d4',.3),6,(220,360),(28,52)),.18,-30,-14)
    # penhascos do meio, com cascata
    m=vazio(1408,150);F=.30;XS=[]
    for i,(x,W,H,bo) in enumerate(((170,270,96,(130,24,14)),(800,320,108,(190,30,16)),(1190,150,78,None))):
        a=indexa(nevoa(falesia(W,H,241+i,P_ROC,P_MATO[1:],bo),AR,.30),30);base(m,a,x,150,True)
        if bo:XS.append((x-W//2+bo[0],bo[1]-6,H-labio(a,bo[0],8),i))
    for x,k in ((90,'fly_Trees3_3'),(250,'fly_Trees3_4'),(700,'fly_Trees3_4'),(920,'fly_Trees3_3'),(1200,'fly_Trees3_2')):t_=indexa(nevoa(verde(peca(k)),AR,.30),20);col=np.where(m[:,x%1408,3]>0)[0];base(m,t_,x,int(col[0])+9,True)
    c.camada('penhascos',m,F,-138);c.quadros([(queda(w,h,251+i,ar(P_QU,AR,.26),8,topo=2,fios=(2.4,28),espuma=.6),8,x,14,11,i*2) for x,w,h,i in XS],F,1408);c.nevoa(.42,-46,44,'f4faec',.34,-26,9);capinzal(c,261,P_MATO,AR,.18,4.5)
    c.op('c','mar1',.25,226,-14,1,0,0);c.op('c','nuvens',.12,268,-10,1,0,0);TB=pal('6a584a 84705c 9e8a70 b6a286 cab89a dccdb0 ebdfc6 f7efdc')
    # chão: nada de estrada. Clareiras de terra batida que abrem nos ninhos, no lago e na chegada, ligadas por uma trilha estreita, com lajedo aflorando
    cam=chao_calmo(c,271,TB,P_MATO,30,longe=('c8e4d0',.30),tipo='terra',cam_=clareiras(271,[(60,104,150,74),(590,46,220,58),(690,150,110,46),(1090,104,190,92),(1420,58,84,30),(1520,146,120,40),(1810,70,150,66),(1900,150,90,40)],(92,19,30),15,.10,PASSA(1,86,46)))
    for i,(x,y,w,h) in enumerate(((214,60,92,20),(372,122,74,18),(486,44,66,15),(760,96,104,22),(892,140,70,18),(960,62,60,14),(1262,130,96,22),(1382,74,84,18),(1640,62,72,16),(1668,132,62,16),(1960,118,88,20))):a=lajedo(w,h,711+i*3,P_ROC[1:],P_MATO[2:]);sombra(c.terra,x+MARGEM+2,y+BARRA-3,w*.52,5,.74);base(c.terra,a,x+MARGEM,y+BARRA)
    espalha(c,cam,[tom(miudeza(i),(.92,.86,.78)) for i in (0,1,3,5,6,7)],275,18);espalha(c,cam,[pena(18,3,PEN),pena(20,5,PEB),pena(16,9,PEN),pena(19,11,PEB)],276,16,k=.8);espalha(c,cam,[graveta(w,i) for i,w in enumerate((22,28,34,40))],277,22,k=.8);fundo_da_ilha(c,279,P_ROC[:7],relva_=P_MATO)
    # marco: o penhasco da cascata, com um ninho no alto e a árvore pendida
    lago_=Rio([(420,-8),(470,-30),(560,-36),(660,-36),(748,-29),(796,-9)],[(420,-6),(470,1),(560,5),(660,6),(748,2),(796,-8)],281,(3.0,2.4));atras=vazio(LARG,HOR+28);g=c.grupo();pk=falesia(262,104,283,P_ROC,P_MATO[1:],(118,32,16),5,(6,16));X=600;Y=-26;lb=labio(pk,118);lon,y0=beira_longe(lago_.W,lago_.yt,285,P_ROC,P_MATO,SEI,alt=(5,11),campo=11,fios=.6,pontas=40);cola(atras,lon,lago_.xa+MARGEM,HOR+y0);base(atras,pk,X+MARGEM,HOR+Y)
    A5=arvore_grande('fly_Trees3_3',1.0,TRO,LAR,287,torce=.05);PT=lambda dx:Y-alto_de(pk,131+dx);planta(c,g,A5,X+44,PT(44)+9,3.6,sombra_=False);na,nb=ninho(92,34,289,GAL,penas=PEN);g.poe(junta(na,nb),X-72,PT(-72)+14);g.poe(pk,X,Y);c.fixo('margem',lon,lago_.xa,y0);xq=X-131+118;lago_.queda(xq,34,-24)
    for q in ((474,-14,8),(520,-22,7),(690,-24,8),(752,-14,8),(660,-10,6)):lago_.pedra(*q)
    lago_.mapa(atras,0,dict(EST,k=.6,v=[7,12],r=44),ceu_=pal('dfeccc a4e0cc 6cc6bc 38a2a8 1e7e90'),mistura='145a74',m_f=.24,fundo=1.8,raso=2.4,longe=1.8,agita=.75,beira_forte=.8);c.mapas.append(lago_.p);c.op('a',0);pedras_do_rio(c,lago_,P_ROC,P_MATO[3:]);c.quadros([(queda(32,104-lb-2,291,P_QU,8,topo=3,fios=(2.6,30)),8,xq,Y+8,12)]);c.op('v',[[xq-12,-18,30,6,'#e8f8f0',5,8,3],[xq+14,-18,34,6,'#e8f8f0',5,9,3]])
    yb,cr=nossa_margem(c,[lago_],1271,SEI,elevacoes=[(x,l,y*1.4) for x,l,y in ((60,60,-15),(272,84,-20),(880,84,-21),(1090,110,-17),(1360,60,-12),(1520,84,-20),(1760,70,-15),(1940,50,-12))],limiar=-5,lasca=(P_ROC[1:],12,P_MATO[2:]),tam=(3,7));luz_na_crista(c,yb,'f0f8bc');c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.grupo(),yb,cr,[junco(13+i*4,270+i,P_MATO[2:],None,8,18) for i in range(4)],1279,(8,18),3.6);c.manchas(4,164,'1f4038',.24,34,45,64,.50,0)
    p=c.poe;ga=c.grupo();g=c.grupo();cz=lambda k:tom(limo(peca(k)),(.98,.96,.92));mt=lambda w,h,s_,t_=18:monte(w,h,s_,P_ROC,P_MATO[3:],t_)
    B1=arvore_grande('fly_Tree1_1',1.18,TRO,LAR,293,torce=.035);B2=arvore_grande('fly_Trees3_2',1.28,TRO,LAR,295,torce=.03);B3=arvore_grande('fly_Tree1_2',1.12,TRO,LAR,297,torce=.05);B4=arvore_grande('fly_Trees3_3',1.25,TRO,LAR,299,torce=.05)
    p(falesia(170,112,301,P_ROC,P_MATO[1:],None,4),-96,12);planta(c,ga,B1,96,7,3.8);g.poe(verde(peca('fly_Bush1_1'),P_MATO[3:]),160,9,raiz(peca('fly_Bush1_1'),3,3,7,.9,.03));p(cz('fly_Rock_grass_shadow3'),366,8);p(cz('fly_Ruins_grass_shadow4'),398,9)
    # marco: o ninho gigante no monte de pedra
    na,nb=ninho(196,72,309,GAL,penas=PEN);assenta_largo(c,1096,11,130,9);p(mt(250,40,311),1096,11);p(junta(na,nb),1096,-4,False);p(mt(96,24,313,14),1026,13);p(mt(70,20,315,13),1168,14);p(tom(ossada_solta(4),(1,.96,.86)),1222,14)
    planta(c,ga,B2,1304,7,3.8);planta(c,ga,B4,1404,6,3.8);p(cz('fly_Rock_grass_shadow1'),1628,9);p(cz('fly_Ruins_grass_shadow1'),1700,8);na,nb=ninho(88,34,317,GAL,penas=PEN);p(junta(na,nb),1796,10);planta(c,ga,B3,1872,7,3.8)
    for x,h,s_,inc in ((980,70,319,-3),(1240,62,321,4),(1946,66,323,-3),(2052,72,325,3)):p(estaca_torta(h,s_,MAD,CORDA,inc),x,10)
    cd=cordao_de_penas(106,14,327,PEN,CORDA);g.pendura(cd,1999,-52,[0,cd.shape[0],3.4,4,0]);BF=bandeira(54,20,8,329,pal('12302e 1c4c48 2c6c62 4a9484 82c0a8 c4e6cc'),rasgo=.8);c.sons=[['queda',xq,300,.6],['vento',1024,1500,.8],['queda',1250,300,.14]]
    c.fecha();G=c.grupo();barreira(c,G,[(mt(110,56,303),-84,46,None),(mt(84,44,305),-46,84,None),(junta(*ninho(96,38,331,GAL,penas=PEN)),-86,112,None),(mt(104,50,307),-92,158,None)]);c.im['plano']=c.plano;ordena(c,ga,g,G);c.quadros([(BF,8,980+26,-32,11),(BF,8,1240+30,-26,11,3)]);relva_viva(c,1281,P_MATO,yb,lambda x:x>0,44,24,(5,15),.60,3.6);c.op('l',c.LZ);c.nevoa(.9,-40,50,'f8fcf0',.18,40,1283)
    c.camada('rodape',rodape(1700,1285,pal('10282a 1a3c34 2a5640 44744a 6a9656'),dens=1.1),1.2,142,frente=True);c.camada('alto',alto_escuro(1408,70,1289,pal('0c1c20 16302e 22443c 34584a'),ramo_de_folhas(pal('0e2224 183632 26504a 3a6c5c 528870')),2),1.15,topo=True,frente=True);c.nevoa(1.05,40,120,'fbfff4',.12,60,1287,frente=True)
    c.solta('folha',34,[('e89c4c','fadca2'),('ffffff','eae4da'),('b08458','dcb88a'),('f4bc72','fadca2')],-90,152);c.solta('poeira',16,['ffffff','fff4c8'],-110,130);c.op('e','bando',7,-96,'#3a2620',8,'a');c.op('e','bando',11,-70,'#54403c',7,'a');return enxuga(c)
# ---------- segundo trecho: a tempestade ----------
P_MATT=pal('0c1e24 14302e 1e453a 2c5c46 427656 629266 8cb280 c4dcae');P_ARD=pal('1a2028 28313a 39444e 4c5a64 62717a 7c8b92 9eacb0 c8d4d4');P_ROT=pal('0e1016 191d26 282e38 3b434c 525b62 6c767a 8c9694 b8c0b8');GALT=pal('100c0e 221614 3c261c 5a3c28 785438 987048 b89464 dcc090')
LART=pal('1e161a 34221f 56321f 7a4e2a a0703c c49a5c e4c894');TROT=pal('0e0c12 1e1a22 332c34 4c4248 685c5c 887a72 aa9c8c');TEL=pal('14121a 241f2a 3a3038 544648 72605a 968272');PENT=pal('1c1c24 444650 747a82 a4acae d2d8d4 f4f8f4')
def tempo(a,f=1.):return tom(a,(.56,.64,.70),'101820',.42,sat=.82)
def harpias2():
    c=Palco('harpias2','6a807c','2c3c44');c.vaos=[304,912,1616];AR='4a6064';c.camada('ceu',firmamento('06090f 0a1018 111a24 1a2732 283a44 3b5056 54696a 70857e 94a698',311,1.5,.08),.02,-292);c.camada('abismo',abismo('70857e 54696a 3b5056 283a44 1a2732 111a24',313),.02,0)
    NT=pal('0e141d 18212c 26323e 384853 54666e');c.camada('teto',corre_nuvem(1024,150,315,NT,7,(260,420),(70,120),luz=(.1,-.95),chato=.5),.04,-262,-9);CN=('5a6c98 9cb4e0 e4eeff ffffff','1c2834 2e4250 4c6470 7c949c');rl=raio(150,112,317,pal(CN[0]),CN[1]);rl2=raio(120,96,319,pal(CN[0]),CN[1])
    relampago(c,rl,150,96,.05,1024,210,-10,10,7);relampago(c,rl2,120,131,.05,1024,470,-18,10,60);c.camada('nuvens',corre_nuvem(1024,96,321,pal('121a24 1e2a36 2f3e4a 465862 6a7e82'),5,(240,400),(50,88),luz=(.2,-.95),chato=.5),.07,-124,-17);c.camada('farrapos',cirros(1408,60,323,pal('3a4c56 566a70 7a8e8e'),.46,(200,9)),.10,-84,-34)
    c.camada('agulhas',agulhas(323,[(50,66,118,'n'),(200,34,84,''),(400,72,128,'n'),(560,36,92,''),(720,84,116,''),(900,58,106,'n')],P_ROT,P_MATT,'2a3c42',.44,GALT,PENT,h=170),.12,-150);c.nevoa(.2,-74,60,'8a9c98',.26,-30,3)
    m=vazio(1408,140);XS=[]
    for i,(x,W,H,bo) in enumerate(((230,250,94,(120,20,14)),(980,300,106,(170,26,16)),(1330,140,76,None))):
        a=indexa(nevoa(falesia(W,H,341+i,P_ROT,P_MATT[1:],bo),'2f4046',.28),28);base(m,a,x,140,True)
        if bo:XS.append((x-W//2+bo[0],bo[1]-6,H-labio(a,bo[0],8),i))
    c.camada('penhascos',m,.30,-128);pq=ar(pal('24404c 3a606c 5c8890 8cb4b4 bcd8d0 e8f4ec'),'2f4046',.2);c.quadros([(queda(w,h,351+i,pq,8,topo=2,fios=(2.4,28),espuma=.6),8,x,14,13,i*2) for x,w,h,i in XS],.30,1408);c.nevoa(.42,-46,46,'a4b4ae',.24,-44,9)
    CH1=chuva(353,'5c6e78 6c808a 8296a0',128,160,10,24,(6,12));cai_chuva(c,CH1,10,.5,(-112,48),22,False);capinzal(c,361,P_MATT,'2a3a40',.16,5.5)
    c.op('c','nuvens',.20,214,-17,1,0,0);cam=chao_calmo(c,371,P_ARD,P_MATT,32,longe=('70857e',.30),tam=30,centro=84+BARRA,meia=48,solta=18,mistura=pal('1c1a20 2a262c 3a343a 4c4448 605658 786c6a'),poucas=.18,var=.7,gasto=.22,junta=.85,irreg=.65,fixa=PASSA(-1,86,46)+FIM(86));espalha(c,cam,[tempo(pena(14,3,PEN)),pedra_solta(14,8,3,P_ROT),pedra_solta(10,6,5,P_ROT)],377,18,k=.7);fundo_da_ilha(c,379,P_ROT[:7],relva_=P_MATT)
    yb,cr=nossa_margem(c,[],1371,None,elevacoes=[(x,l,y*1.4) for x,l,y in ((40,50,-12),(304,84,-20),(580,110,-19),(912,84,-21),(1240,170,-16),(1616,84,-20),(1850,70,-16),(2010,40,-19))],limiar=-5,lasca=(P_ROT[1:],12,P_MATT[2:]));luz_na_crista(c,yb,'c4dcae',.4);c.fixo('chao',c.terra,-MARGEM,-BARRA)
    poca(c,[(434,106,46,9),(700,74,36,7),(1064,120,52,10),(1290,100,60,11),(1470,66,34,7),(1770,112,50,9)],381,dict(p='141e28 1c2a36 283a46 3a505c 54707a 7c989c b0c8c4 ecf8f4'.split(),e=['ecf8f4','b0c8c4'],v=[3,5],b='ecf8f4',r=60,k=.45),pal('94a698 70857e 54696a 3b5056 283a44'),'1a2732')
    c.manchas(4,164,'0a1418',.28,40,445,64,.47,0);respinga(c,447,150,'5c6e78 8ca4ac d0e0e4')
    crista(c,c.grupo(),yb,cr,[junco(13+i*4,370+i,P_MATT[2:],None,8,18) for i in range(4)],1379,(8,18),4.4);p=c.poe;ga=c.grupo();g=c.grupo();cz=lambda k:tempo(limo(peca(k)));mt=lambda w,h,s_,t_=18:monte(w,h,s_,P_ROT,P_MATT[3:],t_)
    # marco: o moinho
    MD=pal('120e12 241a1c 3c2c2a 5a4438 7a6048 a0845e');VL=velas_de_moinho(49,8,383,MD,pal('26262c 4a4a50 74767a a2a6a4 ccd0c8'));p(mt(176,30,385,16),580,11);p(moinho(94,110,387,P_ROT[1:],TEL,P_MATT[2:],'ffd070'),580,4);hx,hy=580,-64;olho_de_luz(c,581,-62,28,'ffc860')
    # marco: o ninho colossal, com os ovos
    na,nb=ninho(316,78,389,GALT,boca=.30,penas=PENT);OV=pal('24363a 486068 789498 a8c0b8 d2e0d0 f8fcf0');MO=pal('1a282c 2c4044 48605c');nn=na.copy()
    for x,w,h,s_,y in ((84,32,44,5,48),(124,36,50,7,53),(172,38,50,9,55),(220,36,50,11,53),(264,30,42,13,47)):base(nn,ovo(w,h,s_,OV,MO,s_==9),x,y)
    cola(nn,nb,0,0);assenta_largo(c,1240,12,196,10);p(mt(380,40,391,20),1240,12);p(nn,1240,-3,False);p(mt(120,28,393,15),1096,14);p(mt(100,24,395,14),1392,15);p(mt(70,18,397,13),1240,16)
    for k,x in ((2,1060),(4,1440),(7,1176)):p(tempo(ossada_solta(k)),x,16)
    B2=arvore_grande('fly_Tree1_1',1.18,TROT,LART,399,torce=.05);planta(c,ga,B2,1850,7,4.6);p(cz('fly_Ruins_grass_shadow2'),790,9);p(cz('fly_Rock_grass_shadow1'),1728,9);p(cz('fly_Ruins_grass_shadow3'),440,8);E=lambda h,s_,i_:estaca_torta(h,s_,MD,CORDA,i_)
    for x,h,s_,i_ in ((716,76,401,5),(1024,80,403,-5),(1476,80,405,4),(1530,62,407,6),(2047-1946,66,323,3),(2047-2052,72,325,-3)):p(E(h,s_,i_),x,10)
    cd=tempo(cordao_de_penas(106,14,327,PEN,CORDA));g.pendura(cd,2047-1999,-52,[0,cd.shape[0],4.4,4,0])
    # fim do mapa: a encosta desabou
    c.fecha();G=c.grupo();gl=junta(*ninho(150,52,411,GALT,penas=PENT));barreira(c,G,[(falesia(200,116,413,P_ROT,P_MATT[1:],None,4),2144,16,None),(mt(110,62,415),2086,38,None),(gl,2146,66,None),(mt(100,50,417),2098,106,None),(mt(120,56,419),2160,152,None),(mt(60,30,421,13),2076,160,None)]);c.im['plano']=c.plano;ordena(c,ga,g,G);c.quadros([(VL,8,hx,hy+VL.shape[0]//2,9)])
    BR=bandeira(58,22,8,423,pal('1c0c14 38161e 5e2428 8a3a34 b4604a dc9c78'),rasgo=1.1,onda_=6.);BA=bandeira(50,20,8,425,pal('0c1a24 163040 26505c 407a7c 72a89c b4d4c0'),rasgo=1.2,onda_=6.);c.quadros([(BR,8,716+32,-40,14),(BA,8,1024+20,-46,14,3),(BR,8,1476+30,-44,14,5),(BA,8,1530+28,-26,14,1)]);relva_viva(c,1381,P_MATT,yb,lambda x:x<2040,44,24,(5,15),.60,4.4)
    c.op('l',c.LZ);r=random.Random(427);c.op('g',[[r.randrange(-120,2180),-110,r.randrange(8,166)] for _ in range(130)],'#b8ccd0');c.nevoa(.9,-40,54,'9cb0ac',.18,-60,1383);c.camada('rodape',rodape(1700,1385,pal('060c12 0c1a1e 142a2a 20403a 34584a'),dens=1.1),1.2,142,frente=True);c.camada('alto',alto_escuro(1408,70,1389,pal('05090e 0a141a 122226 1c3232'),None,2),1.15,topo=True,frente=True)
    CH2=chuva(429,'8ca0aa a8bcc4 ccdce0',128,160,10,18,(9,18));cai_chuva(c,CH2,10,1.25,(-112,48),24,True);c.nevoa(1.05,20,150,'8ca09c',.16,-70,1387,frente=True);c.solta('folha',26,[('dcb070','f4dcae'),('a4acae','f4f8f4'),('5a3c28','987048')],-90,152);c.op('e','bando',13,-92,'#05080c',8,'a')
    c.sons=[['vento',1024,1500,1.0],['vento',580,300,.5],['queda',300,260,.2],['queda',1000,260,.2]];return enxuga(c)
CENAS=['harpias1','harpias2']
if __name__=='__main__': roda_vivo('harpias',[globals()[k] for k in CENAS],'Arte dos dois trechos dos Campos das Harpias, feita com os objetos dos Céus do jogo e pincéis próprios.')
