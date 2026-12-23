# Coroa da Aurora: relva lilás, mármore rosado e ouro sob um céu que vai do roxo ao pêssego. O primeiro trecho é a subida, com a
# escadaria branca e as colunas do sol; o segundo é o Trono Solar, com o sol nascendo atrás do templo e os espelhos d'água.
from ceus import *
P_MATO=pal('2e2a62 444284 5c5aa2 7472b8 8c8cca a6aadc c4caec e8ecfe');P_ROS=pal('94829e ac9ab0 c4b4c2 d8cad0 e8dcdc f2eae6 faf5ee ffffff');MARM=pal('3a3050 6a5c80 988aa8 b8acc0 d2c8d4 e6e0e6 f6f2f2 ffffff');OUC=pal('4a2420 7c441e b4742a dca43e f6cc64 fee89c fffbdc');LAP=pal('0c1240 162060 203488 3050ac 4a78cc 78a8e4 b4d4f4')
P_ROC=pal('2a2238 40364e 5c506a 7a6e8a 9a90a8 b8b0c0 d6d0d8 f2eef0');ROSA=pal('5e2c62 8e4484 bc66a8 de8cc2 f2b2da fcd4ea fff2fa');TRO=pal('2a1a2e 44304a 664a62 8a6a76 ac8c8a ccb0a2 e8d4c4');MAD=pal('2a1a26 46303a 6a4a4c 8e685e b08a74 d0ac8c e8ccaa');CORDA=pal('4a3440 7a6058 b09874 dcc498')
AGUA='16305c 1e5480 2a7ea0 44a8b8 78ccc8 b4e6d8 ecf6e4 ffffff'.split();EST=dict(p=AGUA,e=['ffffff','b4e6d8'],v=[5,9],b='fffbe0',r=46,k=.8);SEI=pal('544860 7c7088 a498ac c8bec8 e4dce0 faf6f2');PET=[('f2b2da','fcd4ea'),('fcd4ea','fff2fa'),('de8cc2','f2b2da')]
def lilas(a,co=ROSA):return veste(a,co,P_MATO[1:])
FOL=pal('2c2a5c 46448a 6664ac 8a8ac8 b0b4e0 d8defa')
def roseira(k='fly_Plant1_1'):
    """o arbusto de rosas do mapa antigo: folha lilás e flor cor-de-rosa"""
    a=peca(k);return tinge_cor(tinge_cor(a,FOL,.27,.555,.16),ROSA,.56,.76,.14)
def marmore(a):return tom(a,(1.0,.95,.98),'4a3a6a',.30)
def pilar_do_sol(h,seed,q=0):
    """pilar de pedra com friso de ouro, como o dos portais antigos; o disco vai solto por cima"""
    w=40;o=vazio(w,h);yy,xx=grade(w,h);c=19.5;X=np.abs(xx-c);AZ=pal('2c3050 4c5478 727ea0 98a6c2 bcc8dc e0e8f2')
    for a,b,l,p,k in ((0,8,18,OUC,.08),(8,12,14,MARM,-.06),(12,h-18,11.5,AZ,.0),(h-18,h-12,16,OUC,.0),(h-12,h,19,MARM,.02)):
        m=(X<l)&(yy>=a)&(yy<b);t=.62+k-.44*(xx-c)/l*.6+(fbm(w,h,9,14,seed+a,3)-.5)*.42;t=np.where(yy<a+1.5,t+.2,t);t=np.where(yy>b-2.2,t-.22,t);o[m]=cheia(w,h,p,t)[m]
    if q:cc=h*.18+(xx[0]-c)*.9*q+(ruido(w,2,4,2,seed+5)[0]-.5)*8;o[yy<cc]=0
    trinca(o,seed+7,MARM,3,comp=(8,20));return contorna(o,'2a2040')
def comum(c,ceu_,s,curva):c.camada('ceu',ceu(1024,300,ceu_,s,.05,.6,curva),.02,-292)
def fecho(c,s1,rp,petalas=26):
    c.op('h',c.FG);c.op('l',c.LZ);c.nevoa(.9,-34,44,'ffe4e0',.20,8,s1+1);c.camada('rodape',rp,1.2,142,frente=True);c.nevoa(1.05,60,100,'ffe8e0',.10,13,s1+2,frente=True);c.solta('folha',petalas,PET,-90,152);c.solta('poeira',26,['fee89c','fffbdc','ffffff'],-112,130);c.solta('brasa',16,['fffbdc','fee89c','f6cc64'],-100,140)
RP=lambda s,**k:rodape(1700,s,pal('1a1444 2c2464 443c8a 6260b0 8a8cd0'),**k)
def ramo_florido(p):return lambda o,x,y,s:folhagem(o,x,y,12,8,p,s,folha=3)
def alto(c,s,n=2):c.camada('alto',alto_escuro(1408,70,s,pal('140e30 241a4a 382a68 503e86'),ramo_florido(pal('2a1a52 46286e 6e3e8c 9c5ca8 c884c0')),n),1.15,topo=True,frente=True)
def poe_sol(c,SD,x,dy,h,s_,R=16,q=0):
    """pilar com o disco do sol girando os raios por cima"""
    a=pilar_do_sol(h,s_,q);c.poe(a,x,dy)
    if not q:o_=sol_de_ouro(R,8,s_,OUC);W=o_.shape[1]//8;SD.append((o_,8,x,dy-h-R//2+2+W//2,7,s_%8));olho_de_luz(c,x,dy-h-R+2,int(R*3.2),'ffd070');olho_de_luz(c,x,dy+6,int(R*2.4),'ffd070',.36)
def ouro_(h,s_,q=0):return contorna(coluna_de_ouro(h,9,s_,MARM,OUC,q),'3a3050')[1:-1,1:-1]
def coroa1():
    c=Palco('coroa1','f8c0a4','c890ac');c.vaos=[240,848,1680];AR='eeaea6';c.camada('ceu',firmamento('160e40 251a58 382870 523c8c 7452a0 9c68aa c684a8 e6a29c fac090 fee2a4',411,1.55,.05),.02,-292);c.camada('abismo',abismo('fac090 e6a29c c684a8 9c68aa 7452a0 523c8c',413),.02,0);c.camada('estrelas',estrelas(1024,150,415,70,'7a62b0 b8a0d8 f0dcf4 ffffff'),.02,-292)
    NU=pal('8a5ea6 b87cae e2a0ac f8caac fff0cc');SX=300;c.camada('raiosol',raios_do_sol(1024,292,SX,236,26,417,'ffe8b0',26,270,.42,120),.03,-292,0,1,.5,8);c.camada('altas',corre_nuvem(1024,150,421,ar(NU,'8a62a8',.35),5,(140,280),(24,58),luz=(.1,.9)),.05,-240,3.2);c.camada('nuvens',corre_nuvem(1024,92,423,NU,4,(240,380),(50,90),luz=(.3,-.8)),.08,-82,2.4)
    mt=monte_do_trono(400,132,425,P_ROC,P_MATO,MARM,OUC,AR,.40);s=c.peca;c.op('b',1.6,13,.2,[['p',.11,1024,[[s(indexa(mt,30)),150,-108]]]])
    V=lilas;arquipelago(c,.15,1024,[([(690,-60,130,54,[('fly_Trees3_1',.3),('fly_Ruins_grass_shadow4',.66)],.6)],[])],431,AR,.50,P_ROC,P_MATO,MAD,CORDA,None,None,V,14);c.camada('mar1',corre_nuvem(1024,50,435,ar(NU,'f8d0b4',.3),6,(220,360),(26,48),luz=(.3,-.8)),.20,-34,-3.0)
    arquipelago(c,.34,1408,[([(70,-52,180,72,[('fly_Trees3_4',.24),(contorna(colunela(46,6,3,MARM,OUC),'3a3050'),.56),(contorna(colunela(40,6,5,MARM,OUC,1),'3a3050'),.70)],.40)],[]),([(640,-58,150,66,[('fly_Trees3_4',.36)],.7),(930,-50,130,62,[('fly_Ruins_grass_shadow3',.5)],0)],[(0,1,14)])],451,'f0b8b0',.28,P_ROC,P_MATO,MAD,CORDA,None,None,V,20);c.camada('mar2',corre_nuvem(1408,44,455,NU,7,(220,360),(22,42),luz=(.3,-.8)),.52,-26,3.6);c.op('c','mar1',.25,50,-3.0,1,0,0);c.op('c','nuvens',.12,240,2.4,1,0,0)
    cam=chao_calmo(c,471,P_ROS,P_MATO,28,longe=('e8a8b0',.28),tam=34,mistura=pal('a08ea4 b8a8b6 ccbec6 dccfd4 e8dede f2eae6 fcf8f2'),var=.45,gasto=.10,junta=.7,irreg=.6,cam_=clareiras(471,[(1160,34,176,76),(1160,96,250,54),(240,92,150,46),(860,60,90,46),(1700,84,170,50)],(88,38,16),15,.10,PASSA(1,86,46)));espalha(c,cam,[tom(miudeza(i),(1.,.95,.97)) for i in (0,1,3,5,6,7)],475,14);fundo_da_ilha(c,479,P_ROC[:7],relva_=P_MATO);r=random.Random(477)
    for _ in range(260):x=r.randrange(40,LARG-40);y=r.randrange(12,168)+BARRA;c.terra[y,x:x+2,:3]=ROSA[r.choice((3,4,5))] # pétalas caídas
    # o tanque dos lótus, de borda de mármore
    lago_=Rio([(404,-7),(450,-28),(540,-34),(640,-33),(716,-27),(758,-8)],[(404,-5),(450,1),(540,5),(640,5),(716,2),(758,-7)],481,(2.6,2.0));atras=vazio(LARG,HOR+28);g=c.grupo();lon,y0=beira_longe(lago_.W,lago_.yt,485,P_ROC,P_MATO,SEI,alt=(5,10),campo=11,fios=.6,pontas=40);cola(atras,lon,lago_.xa+MARGEM,HOR+y0);T1=arvore_grande('fly_Tree1_1',1.0,TRO,ROSA,487);tr,co=T1;planta(c,g,T1,512,-38,2.8,sombra_=False);base(atras,junta(tr,co),512+MARGEM,HOR-38)
    for x,h,q in ((602,62,0),(668,54,0),(700,40,1)):cl=contorna(colunela(h,8,489+x,MARM,OUC,q),'3a3050');g.poe(cl,x,-36);base(atras,cl,x+MARGEM,HOR-36)
    c.fixo('margem',lon,lago_.xa,y0)
    for q in ((452,-14,7),(500,-20,6),(706,-14,8),(660,-22,6)):lago_.pedra(*q)
    lago_.mapa(atras,0,dict(EST,k=.5,r=60),ceu_=pal('fee2a4 fac090 e6a29c 9c8ab0 4a78a0'),mistura='2a5a80',m_f=.20,fundo=2.0,raso=2.2,longe=1.6,agita=.65,beira_forte=.8);c.mapas.append(lago_.p);c.op('a',0);pedras_do_rio(c,lago_,P_ROC,P_MATO[3:]);ly=tinge_cor(em_quadros(['lily','lily1','lily2','lily3','lily4','lily5']),ROSA,.60,.80,.2);c.quadros([(ly,6,548,6,5),(ly,6,640,7,5,3)])
    yb,cr=nossa_margem(c,[lago_],1471,SEI,elevacoes=[(x,l,y*1.4) for x,l,y in ((60,60,-15),(240,84,-20),(848,80,-20),(1160,230,-11),(1490,70,-14),(1680,84,-20),(1880,60,-14))]+[(1408,30,15)],limiar=-5,lasca=(P_ROC[1:],11,P_MATO[2:]),tam=(3,7));luz_na_crista(c,yb,'ffe2c8');beira_do_vazio(c,yb,-1,1443,P_ROC);c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.grupo(),yb,cr,[junco(9+i*2,470+i,P_MATO[2:],None,7,14) for i in range(3)],1479,(9,20));c.manchas(4,164,'ffe8c0',.26,-20,455,48,.49,1);c.manchas(4,164,'2a2660',.25,24,45,64,.48,0)
    p=c.poe;ga=c.grupo();g=c.grupo();pb=lambda a,x,dy,d=1.8:(g.poe(a,x,dy,raiz(a,d,3,7,.9,.03)),c.sombra(a,x,dy));SD=[];sol=lambda *a,**k:poe_sol(c,SD,*a,**k)
    A1=arvore_grande('fly_Tree1_1',1.2,TRO,ROSA,491);A2=arvore_grande('fly_Tree1_2',1.15,TRO,ROSA,493);A3=arvore_grande('fly_Trees3_2',1.2,TRO,ROSA,495);A4=arvore_grande('fly_Trees3_3',1.4,TRO,ROSA,497)
    planta(c,ga,A1,72,7);p(marmore(peca('fly_Ruins_grass_shadow3')),14,9);sol(338,11,64,499);pb(roseira(),378,8,2.2)
    # marco: a Escadaria da Aurora
    es=escadaria(310,184,56,7,503,MARM,OUC,P_MATO[2:],LAP,ROSA[2:]);X=1160
    for dx,h,q in ((-78,56,0),(-50,48,0),(50,48,0),(78,44,1)):p(contorna(colunela(h,7,505+dx,MARM,OUC,q),'3a3050'),X+dx,-47,False)
    assenta_largo(c,X,13,190,9);p(es,X,13);dg=sol_de_ouro(20,8,507,OUC);W=dg.shape[1]//8;olho_de_luz(c,X,-76,74,'ffd888');olho_de_luz(c,X,20,60,'ffd888',.30);planta(c,ga,A2,968,7);planta(c,ga,A3,1366,7);pb(lilas(peca('fly_Bush1_1')),1326,14)
    # pilar partido, com o disco caído na relva
    sol(1002,14,40,509,14,1);dc=sol_de_ouro(15,1,511,OUC);yy,xx=grade(dc.shape[1],dc.shape[0]);dc[yy>dc.shape[0]*.72]=0;p(recorta(dc),1040,16);p(ouro_(88,513),1470,9);p(ouro_(54,515,1),1524,9);p(marmore(peca('fly_Ruins_grass_shadow1')),1562,8);planta(c,ga,A4,1836,7);sol(1912,11,58,517);pb(roseira('fly_Plant1_2'),1782,8,2.0);sol(2030,11,66,519)
    c.fecha();c.im['plano']=c.plano;ordena(c,ga,g);c.quadros(SD+[(dg,8,X,-46+W//2-8,7)]);relva_viva(c,1481,P_MATO,yb,lambda x:x>0,48,18,(4,12),.60,2.8);fecho(c,1481,RP(1483,dens=.9),24);alto(c,1485);c.op('e','bando',12,-92,'#5a3c80',7,'a');c.op('e','bando',19,-74,'#7a4a86',6,'a')
    c.sons=[['fonte',560,260,.5],['vento',1024,1400,.5],['queda',300,260,.12]];return enxuga(c)
# ---------- segundo trecho: o Trono Solar ----------
P_PIS=pal('5a4a78 7c6c98 9e90b2 bcb0c6 d2c8d2 e4dcdc f2ebe4 fffaf0');OPED=pal('3c2a34 6e5048 a07c58 c8a270 e6c88e f6e4b4 fffbe4')
def grifo(f,seed,p,mato=None,q=0):
    """estátua colossal de grifo, tirada do monstro do jogo"""
    a=np.array(Image.open(io.BytesIO(base64.b64decode(_sprite('w_gryphon','sprites-packs.js','idle' if q==0 else 'attack')))).convert('RGBA'));a=a[:, (0 if q==0 else 0)*112:112];a[...,3]=np.where(a[...,3]>127,255,0);a=recorta(a);o=amplia(a,f,p,seed,detalhe=.10,suave=.5,contorno=False);trinca(o,seed+3,p,6,comp=(8,24))
    if mato is not None:musgo_em(o,seed+5,mato,.62,(1,4))
    return contorna(o,'2a2040')
def _sprite(k,arq,pose):
    """quadros crus de uma pose de um monstro do jogo (base64)"""
    t=open(WEB+'/'+arq,encoding='utf8').read();i=t.index('"'+k+'":{');u=json.JSONDecoder().raw_decode(t[i+len(k)+3:])[0];return u['anims'][pose]['src'].split(',')[1]
def espelho(c,atras,g,topo,baixo,seed,luz_,pedras=()):
    """espelho d'água de borda de mármore, com a trilha de luz do sol. Devolve o rio, para a nossa margem acompanhar"""
    BM=pal('3a3050 6a5c80 988aa8 bcb0c4 dcd2da f4f0f2');R=Rio(topo,baixo,seed,(1.6,1.4));lon,y0=beira_longe(R.W,R.yt,seed+2,P_ROC,P_MATO,BM,alt=(3,6),campo=8,fios=.5,pontas=40);cola(atras,lon,R.xa+MARGEM,HOR+y0);c.fixo('margem%d'%seed,lon,R.xa,y0)
    for q in pedras:R.pedra(*q)
    R.calmo+=[((R.xa+R.xb)/2,(R.xb-R.xa),.7)];R.mapa(atras,0,dict(EST,k=.45,r=100,v=[4,7],l=luz_),ceu_=pal('fff8c4 fece78 f0a088 b88098 5a6c98'),mistura='2a5a80',m_f=.26,fundo=1.8,raso=1.6,longe=1.4,escala=2.5,agita=.9,beira_forte=.6);c.mapas.append(R.p);c.op('a',len(c.mapas)-1);return R
def coroa2():
    c=Palco('coroa2','ffdc94','d8987c');c.vaos=[240,720,1712];AR='f8bc88';c.camada('ceu',firmamento('2c2058 46307a 6a4490 9458a0 c070a0 e48c94 f8b07c fece78 ffe896 fff8c4',611,1.35,.05),.02,-292);c.camada('abismo',abismo('ffe896 fece78 f8b07c e48c94 c070a0 9458a0',613),.02,0)
    # o sol fica atrás do templo quando a câmera chega nele
    F=.05;SX=int(258+(1200-128)*F);so=sol_nascente(60,pal('ff9e58 ffb864 ffce76 ffe08c fff0b4 fffce4'));m=vazio(1024,so.shape[0]);m[:,SX-so.shape[1]//2:SX-so.shape[1]//2+so.shape[1]]=so;c.op('n',.08,-124,124,'#ffe0a0',.13,20,627,64,.46,1);c.camada('leque',raios_do_sol(1024,292,SX,204,30,617,'fff2b8',56,360,.40,150),F,-292,0,1,.55,5);c.camada('leque2',raios_do_sol(1024,292,SX,204,20,619,'ffd890',56,290,.5,120),F,-292,0,1,.7,-7);c.camada('sol',m,F,-88-so.shape[0]//2)
    NU=pal('a86a9c d88a9c f8b48c ffd898 fffad0');c.camada('altas',corre_nuvem(1024,150,621,ar(NU,'8a5a98',.35),5,(140,280),(20,46),luz=(0,.95)),.06,-236,3.0);c.camada('nuvens',corre_nuvem(1024,60,623,NU,4,(220,360),(34,58),luz=(0,-.95)),.09,-50,2.4);V=lilas;cl=lambda h,s_,q=0:contorna(colunela(h,6,s_,MARM,OUC,q),'3a3050')
    arquipelago(c,.15,1024,[([(40,-46,120,52,[('fly_Trees3_1',.3),(cl(32,3),.66)],.6)],[]),([(700,-44,120,50,[('fly_Trees3_1',.4)],0)],[])],631,AR,.48,P_ROC,P_MATO,MAD,CORDA,None,None,V,14);c.camada('mar1',corre_nuvem(1024,46,635,ar(NU,'ffd8a0',.3),6,(220,360),(24,44),luz=(0,-.95)),.20,-30,-3.0)
    # colunata em ruína do outro lado do vazio
    m=vazio(1408,110);r=random.Random(641)
    for x,w,h in ((160,240,28),(620,150,22),(1130,260,30)):base(m,falesia(w,h+14,643+x,P_ROC,P_MATO[1:],None,2,(4,9)),x,124,True)
    for x,h,q in ((84,66,0),(122,70,0),(198,40,1),(600,56,0),(648,30,1),(1064,60,0),(1102,64,0),(1140,68,0),(1206,46,1)):base(m,contorna(colunela(h,8,645+x,MARM,OUC,q),'3a3050'),x,96)
    for a,b,y in ((72,136,30),(1052,1154,34)):
        w=b-a;yy,xx=grade(w,9);q=cheia(w,9,MARM,.70-.05*yy+(fbm(w,9,14,5,647+a,2)-.5)*.4,(xx<w-3-4*ruido(2,9,2,3,a)[:,:1]));q[3:5]=np.where(q[3:5,:,3:]>0,cheia(w,2,OUC,.62),q[3:5]);q=entorta(np.pad(q,((3,3),(1,1),(0,0))),649+a,1.4,.4,20,20);base(m,contorna(recorta(q),'3a3050'),(a+b)//2,y)
    c.camada('perto',indexa(nevoa(m,AR,.28),24),.36,-104);c.camada('mar2',corre_nuvem(1408,40,655,NU,7,(220,360),(20,38),luz=(0,-.95)),.52,-22,3.6);c.op('c','mar1',.25,50,-3.0,1,0,0);c.op('c','nuvens',.12,240,2.4,1,0,0)
    # piso de mármore da via do sol
    H=CHAO+BARRA;cam=chao_calmo(c,671,P_ROS,P_MATO,14,longe=('f8c890',.30),tam=30,centro=86+BARRA,meia=60,solta=13,poucas=.06,fixa=PASSA(-1,86,46)+FIM(86));L_=[53,16,20,25,31,38,46,55];pi=tabuleiro(LARG,H,673,pal('8c7ca6 a898bc c0b2ca d2c6d2 e2d8da eee6e2 f8f2ea fffcf4'),L_,P_MATO[2:],.02,None,6.);yy,xx=np.mgrid[0:H,0:LARG].astype(float);Y=np.cumsum([0]+L_);on=(linha(LARG,110,679,3)-.5)*6;tr_=lambda s_:(linha(LARG,15,s_,2)-.5)*3.6+np.repeat(np.random.RandomState(s_).choice((-.8,0,0,.8),LARG//6+1),6)[:LARG]
    # o mosaico do sol: duas faixas inteiras, que falham em três lugares, e o medalhão no eixo do templo
    CA=pal('7c6c98 9484ae a898bc bcaeca cec2d2');AZ=ar(LAP,'a898bc',.24);OU=ar(OUC,'d2c6d2',.18);faixa_de_mosaico(pi,50+BARRA+on+tr_(685),14,677,MARM,AZ,OU,CA,[(MARGEM+470,20),(MARGEM+1610,17)]);faixa_de_mosaico(pi,126+BARRA+on+tr_(687),17,681,MARM,AZ,OU,CA,[(MARGEM+888,24)],34);medalhao(pi,1200+MARGEM,88+BARRA+on[1200+MARGEM],80,46,683,ar(MARM,'c0b2ca',.25),ar(AZ,'a898bc',.12),ar(OU,'d2c6d2',.12),CA,[(.55,.45,.24)])
    cam&=(yy>16+BARRA);c.terra[cam]=sombra_da_frente(pi,-BARRA,.24)[cam];franja(c.terra,cam,P_MATO,687,(2,6),.46);espalha(c,cam,[marmore(pedra_solta(12,7,i,MARM)) for i in (1,2)],689,10);fundo_da_ilha(c,691,P_ROC[:7],relva_=P_MATO)
    for _ in range(220):x=r.randrange(40,LARG-40);y=r.randrange(12,168)+BARRA;c.terra[y,x:x+2,:3]=ROSA[r.choice((3,4,5))]
    # o templo e o espelho d'água que o reflete
    BM=pal('3a3050 6a5c80 988aa8 bcb0c4 dcd2da f4f0f2');FB=lambda s_:bandeira(58,20,8,s_,LAP,rasgo=.5,onda_=5.);esp=Rio([(842,-8),(880,-26),(980,-31),(1420,-31),(1520,-26),(1560,-8)],[(842,-6),(880,3),(980,7),(1200,8),(1420,7),(1520,3),(1560,-7)],693,(1.6,1.4));atras=vazio(LARG,HOR+28);g=c.grupo();lon,y0=beira_longe(esp.W,esp.yt,695,P_ROC,P_MATO,BM,alt=(3,6),campo=8,fios=.5,pontas=40);cola(atras,lon,esp.xa+MARGEM,HOR+y0);tm,(tx,ty)=templo_do_sol(290,78,697,LAP,MARM,OUC);tm=nevoa(tm,'f2b896',.17);TX,TY=1200,-29;base(atras,tm,TX+MARGEM,HOR+TY+3);tr=trepadeira(entorta(np.pad(tm,((3,3),(3,3),(0,0))),699,1.1,.5,34,30),699,P_MATO[2:],9,(8,24),ROSA[3:]);g.poe(tr,TX,TY+3)
    for dx,h,q in ((-196,46,1),(-172,58,0),(176,60,0),(204,40,1)):k_=nevoa(contorna(colunela(h,8,701+dx,MARM,OUC,q),'3a3050'),'f2b896',.15);g.poe(k_,TX+dx,TY+2);base(atras,k_,TX+dx+MARGEM,HOR+TY+2)
    c.fixo('margem',lon,esp.xa,y0);LS=[F,SX,1024,9,'fff6cc'];e2=espelho(c,atras,g,[(318,-7),(356,-24),(470,-28),(600,-24),(640,-7)],[(318,-5),(356,2),(470,5),(600,2),(640,-6)],741,LS,((372,-12,7),(596,-14,7)));e3=espelho(c,atras,g,[(1796,-7),(1836,-24),(1930,-28),(2010,-25),(2060,-22)],[(1796,-5),(1836,2),(1930,5),(2010,4),(2060,2)],743,LS,((1846,-12,7),));esp.calmo+=[(1200,420,.8)];esp.mapa(atras,0,dict(EST,k=.35,r=110,v=[3,5],l=LS),ceu_=pal('fff8c4 fece78 f0a088 b88098 5a6c98'),mistura='2a5a80',m_f=.30,fundo=1.8,raso=1.6,longe=1.4,escala=2.7,agita=.8,beira_forte=.6);c.mapas.append(esp.p);c.op('a',len(c.mapas)-1);dt=sol_de_ouro(9,8,701,OUC);W=dt.shape[1]//8;ox=TX-tr.shape[1]//2+3+tx;oy=TY+3-tr.shape[0]+3+ty;SD=[(dt,8,ox,oy+W//2,7)];olho_de_luz(c,ox,oy,54,'ffe098');olho_de_luz(c,TX,-76,80,'ffd070')
    yb,cr=nossa_margem(c,[esp,e2,e3],1671,BM,elevacoes=[(x,l,y*1.4) for x,l,y in ((40,50,-13),(228,70,-19),(720,72,-19),(1700,76,-20))],limiar=-5,lasca=(P_ROC[1:],11,P_MATO[2:]),tam=(4,8),falha=.05);luz_na_crista(c,yb,'fff0b8',.65);beira_do_vazio(c,yb,1,1643,P_ROC);c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.grupo(),yb,cr,[junco(9+i*2,670+i,P_MATO[2:],None,7,14) for i in range(3)],1679,(13,28));c.manchas(4,164,'ffe8a0',.36,26,45,48,.48,1);c.manchas(4,164,'7a64a4',.31,-32,47,64,.47,0)
    p=c.poe;ga=c.grupo();g2=c.grupo();pb=lambda a,x,dy,d=1.8:(g2.poe(a,x,dy,raiz(a,d,3,7,.9,.03)),c.sombra(a,x,dy));sol=lambda *a,**k:poe_sol(c,SD,*a,**k)
    sol(2047-2030,11,66,519);A1=arvore_grande('fly_Tree1_2',1.15,TRO,ROSA,703);A2=arvore_grande('fly_Tree1_1',1.12,TRO,ROSA,705);planta(c,ga,A1,112,7)
    # marco: os dois grifos guardiões, um de pé e o outro caindo aos pedaços
    p(crava(grifo(1.34,707,OPED,P_MATO[2:]),pedestal(88,24,709,MARM,OUC),3),424,12);p(ouro_(84,711),540,9);p(ouro_(46,713,1),592,9);pb(lilas(peca('fly_Bush1_1')),628,9);sol(866,13,50,719,14)
    planta(c,ga,A2,1574,7);G2=grifo(1.34,715,MARM,P_MATO[2:]);h_,w_=G2.shape[:2];yy,xx=grade(w_,h_);G2[(xx<w_*.42)&(yy+(xx-w_*.2)*.5+(ruido(w_,h_,8,8,7)-.5)*14<h_*.40)]=0;p(vira(crava(maior(G2,1),pedestal(88,24,717,MARM,OUC),3)),1866,12);p(pedra_solta(24,13,729,MARM),1924,16);p(pedra_solta(15,9,731,MARM),1946,20);p(ouro_(78,723),1974,9);p(marmore(peca('fly_Ruins_grass_shadow4')),2024,10);pb(roseira('fly_Plant1_2'),346,10,2.0)
    c.fecha();c.im['plano']=c.plano;ordena(c,ga,g2);c.quadros(SD+[(FB(733),8,540+32,-58,10,1),(FB(735),8,1974-1+32,-52,10,4),(FB(733),8,1376+30,-70,10,2)]);relva_viva(c,1681,P_MATO,yb,lambda x:x<2040,40,18,(4,12),.46,3.0);fecho(c,1681,RP(1683,dens=.55),52);alto(c,1685);c.op('e','bando',13,-96,'#6a3c78',7,'a')
    c.sons=[['fonte',1200,420,.35],['vento',1024,1400,.45]];return enxuga(c)
CENAS=['coroa1','coroa2']
if __name__=='__main__': roda_vivo('coroa',[globals()[k] for k in CENAS],'Arte dos dois trechos da Coroa da Aurora, feita com os objetos dos Céus do jogo e pincéis próprios.')
