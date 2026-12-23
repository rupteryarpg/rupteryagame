# Cursed: cemitério no crepúsculo. Roxo, carmim e azul-petróleo do atlas do jogo, lua grande e lampiões amarelos.
import sys
from vida import *
NOITE='13142b';AR='6a4a7c'
P_PEDRA=pal('13142b 1b1e39 292a47 3a3d60 4d5377 666e97 8e99be b7c6ce')
P_ROCHA=pal('131428 1e1c36 2d2848 40365d 574a74 756591 9d8cb2 c6b6cf')
P_LAJE=pal('1a1830 25223d 302c4a 3b3657 474264 555073 676284 827c9b')
P_MATO=pal('17142b 231a37 351d3f 4a2242 632a48 84344c a84452 cf6a60')
P_MATO2=pal('151530 1b2140 242c4e 2e3a5e 3a4b6c 4a5f7c 5f798e 86a0a4')
P_TRONCO2=pal('0f1226 1a1c38 282a4c 383a60 4c4c74 666488 8a86a0')
P_TERRA=pal('1c1530 2b1e3c 3a2745 49314e 5a3d59 6e4c66 87627a')
P_TRONCO=pal('141328 221931 30233e 432944 55213d 61415e 7d5876')
def lua(R=44):
    n=R*2+1;yy,xx=np.mgrid[-R:R+1,-R:R+1];m=xx*xx+yy*yy<=R*R;p=pal('b98aa6 d9b3b4 f0d4bf fbead0 fff8e6')
    t=.78-.22*(xx+yy*.6)/R+(fbm(n,n,22,18,4,3)-.5)*.9;i=limpa(np.clip(t*5,0,4).astype(int),5);o=vazio(n,n);o[m,:3]=p[i[m]];o[m,3]=255;return o
P_FERRO=pal('0f1024 1b1e39 2c3154 454c78 6a74a4 a6b0d4')
def cripta():
    """a cripta com a porta de madeira e ferro fechada"""
    a=peca('crypt').copy();h,w=a.shape[:2];r,g,b=[a[...,i].astype(int) for i in range(3)];yy,xx=np.mgrid[0:h,0:w]
    m=(a[...,3]>0)&(np.abs(xx-w/2)<30)&(yy>74)&(yy<h-8)&((b-g>45)&(r>60)|(b>150)&(b-g>30));m=nd.binary_fill_holes(nd.binary_closing(m,iterations=5));m&=(np.abs(xx-w/2)<26)&(yy>76)
    return porta(a,m,pal('120e20 1e1830 2e2444 40325a 554472 6e5c8c'),P_FERRO,ripas=6,sombra_=5)
_V={}
def arv(k):
    """árvore do atlas; as secas perdem a beira cortada reto da folha original"""
    if k not in _V:_V[k]=desquadra(peca(k),len(k)*7+3) if k in ('dead','dead2','thorn') else peca(k)
    return _V[k]
def planta_arv(c,g,k,x,dy,desvio=3,preso=.72,vira_=0):
    a=vira(arv(k)) if vira_ else arv(k);g.poe(a,x,dy,raiz(a,desvio,4,9,preso,.04));c.sombra(a,x,dy)
def longe(c,w,seed,cor,f,lista,n,grupos,alt,pal_colina,fracao,y,nome,desce,desvio,lapides=0,extras=(),seg=64):
    """uma fileira de árvores ao longe que responde ao vento, com a colina e as lápides paradas na frente"""
    h=alt+20;m=mata(w,h,seed,cor,f,[arv(k) for k in lista],n,grupos,.42,desce);c.faixa(nome,m,fracao,y,[int(h*.80),6,desvio,2,13],seg)
    g=vazio(w,h);cola(g,colina(w,34,seed+3,pal_colina,.78),0,h-34);r=random.Random(seed+5)
    for i in range(lapides):base(g,nevoa(peca(r.choice(LAPIDES+list(extras))),cor,f+.05),r.randrange(w),h-24+r.randrange(12),True)
    c.camada(nome+'_chao',g,fracao,y)
def grade_torta(L,queda_,n=0):
    """a cerca de ferro em perspectiva: cada coluna desce `queda_` px, para a grade vir do fundo até a beira do caminho"""
    r=peca('rail');s=np.concatenate([r]*(L//32+2),1)[:,n:n+L];return segue(s,queda_*np.arange(L))
def passagem(c,lado,g):
    """abertura na cerca do cemitério: a grade vem do fundo até a beira do caminho, dois pilares com lampião, e o caminho segue"""
    X=ponta(lado);pi=peca('pier');v=peca('votive');pl=vazio(25,74);base(pl,pi[11:],12,74);cola(pl,v,5,11);E=lambda a:a if lado>0 else vira(a)
    for k in range(7):c.poe(peca('rail') if k%5!=3 else peca('ruinrail'),X(1912+k*32),3,False)
    gr,_=grade_torta(44,-1);x=2096;g.poe(E(gr),X(x+22)+(0 if lado>0 else 1),40);g.poe(E(pl),X(2086),44);c.sombra(pl,X(2086),44);g.poe(E(pl[40:]),X(2064),150);c.LZ+=[[X(2086),-8,34,'#ffd84a'],[X(2086),50,46,'#ffd84a',.36]]
def ar_do_cursed(c,s,cor1,cor2,a1=.29,a2=.27):
    """as duas camadas de névoa do cemitério antigo, por cima de todos, uma mais rápida que a outra"""
    c.nevoa(1.0,2,154,cor1,a1,9.5,s,frente=True);c.nevoa(1.0,-74,126,cor2,a2,17,s+1,frente=True)
def cursed1():
    c=Palco('cursed1',NOITE,'0b0b18');c.vaos=[326,914,1728]
    s=ceu(1024,300,'13142b 1a1936 231f46 32275a 47326c 63407a 85507f a9647f cc8482 e6a78c',7,.05,.6,1.5);cola(s,lua(27),352,176);c.camada('ceu',s,.03,-292)
    c.camada('nuvens',nuvens(1024,64,5,pal('38295a 51366e 74497f a0647f c98a88 e8b79c'),5),.06,-84,3.2)
    c.camada('longe',serra(1024,80,21,pal('4a3569 59407a 704e86 8a5f8f a8769a'),alt=.92,esc=130,pe=('8b5c8c',.3)),.10,-70)
    longe(c,1024,31,'6a4a7c',.70,['birch','oak','sapling','birch','redtree','dead'],12,5,108,pal('4a3666 563f72 634a7e 755889'),.24,-116,'meio',34,1.6);c.nevoa(.34,-52,46,'b088b0',.42,4.5,3)
    longe(c,1408,37,'472f62',.45,['birch','dead','dead2','redtree','oak','elm'],7,4,124,pal('2a2046 33274f 412f5a 523b6b'),.5,-134,'perto',14,2.2,26);c.nevoa(.62,-40,44,'9a74a6',.34,-6,8)
    c.terra,_=chao(LARG,CHAO+BARRA,41,P_LAJE,P_MATO,tam=19,centro=86+BARRA,meia=38,solta=17,mistura=P_TERRA,var=.8,gasto=.3,fixa=PASSA(1,88,40));corte(c.terra,170+BARRA,P_ROCHA[:6],'0b0b18',6);yb,_=nossa_margem(c,[],1041);c.fixo('chao',c.terra,-MARGEM,-BARRA)
    p=c.poe;ga=c.grupo();g=c.grupo();A=lambda *a,**k:planta_arv(c,ga,*a,**k)
    A('dead',-92,3);A('redtree',-18,5);A('birch',84,2);A('dead2',470,0);A('oak',716,1);A('thorn',1056,2,vira_=1);A('redtree',1398,3);A('birch',1494,1);A('dead',1866,2);A('elm',1968,2);A('birch',2130,2,vira_=1)
    p(peca('rock'),24,8)
    for x,k in ((142,0),(184,2),(226,5)):p(peca(LAPIDES[k]),x,6)
    # portão do cemitério, de grade fechada, com a cerca dos dois lados
    for i in range(2):p(peca('rail' if i else 'ruinrail'),442+i*32,3,False)
    for i in range(4):p(peca('rail'),512+i*32,4,False)
    p(peca('pier'),422,5);p(peca('gate'),560,6);c.LZ+=[[512,-32,32,'#ffd84a'],[609,-32,32,'#ffd84a'],[512,9,38,'#ffd84a',.36],[609,9,38,'#ffd84a',.36]]
    for i in range(5):p(peca('rail' if i!=3 else 'ruinrail'),656+i*32,3,False)
    p(peca('raven'),744,8);p(peca('watcher'),808,6)
    # marco: o mausoléu dos anjos
    p(peca('fallen'),1034,8);p(peca('angel'),1086,5);p(encurta(cripta(),104,132),1194,8);p(peca('angel2'),1302,5);braseiro(c,1119,9);braseiro(c,1269,9);velas(c,1144,10);velas(c,1246,10);c.LZ.append([1194,-65,14,'#b080ff'])
    p(peca('sarc'),1350,7);bm=peca('bramble');g.poe(bm,1384,9,raiz(bm,1.6,2,6,.85,.05))
    for x,k,d in ((1452,1,5),(1490,6,5),(1546,8,8)):p(peca(LAPIDES[k]),x,d)
    lampiao(c,g,1520,6)
    # fonte dos anjos: a água da bacia é viva e pinga da estátua
    fo=peca('font').copy();q=fo[...,:3].astype(int);m=(q[...,1]>q[...,0]+22)&(np.abs(q[...,2]-q[...,1])<34)&(np.arange(90)[:,None]>48);m=nd.binary_closing(m,iterations=1)&(fo[...,3]>0);fo[m]=0;p(fo,1602,9);ys,xs=np.where(m);y0,x0=ys.min(),xs.min()
    ag=Rio.da_mascara(m[y0:ys.max()+1,x0:xs.max()+1],1602-43+x0,9-90+y0,1043);ag.mapa(vazio(LARG,HOR+28),0,dict(p='1b2f4c 24435c 2d5369 38697c 4c8894 6cb0b0 a0d4cc e4fff4'.split(),e=['e4fff4','a0d4cc'],v=[4,7],b='e4fff4'),fundo=2.2,raso=1.0,rasura=3,longe=0,beira_forte=.35);c.mapas.append(ag.p);c.op('a',0)
    p(peca('vault'),1846,8);velas(c,1896,10);p(peca(LAPIDES[3]),1808,6)
    c.fecha();passagem(c,1,c_:=c.grupo());c.fecha();c.im['plano']=c.plano;ordena(c,ga,g,c_)
    c.op('g',[[1579,-62,-14],[1625,-62,-14],[1587,-36,-9],[1616,-36,-8]],'#a0d4cc')
    miudos(c,1051,P_MATO,yb,(),lambda x:abs(x-1602)>44)
    # almas entre os túmulos e fogo-fátuo, no passo do cemitério antigo
    fa=fantasma('0');fb=fantasma('1');ff=fogo_fatuo();AZ='#4aa8e8';VE='#3fe0d0';RO='#b060f0'
    c.alma([(ff,2,-40,-22,40,6,15,AZ,38),(fa,2,196,2,52,5,16,VE,34),(ff,2,330,-26,44,7,13,AZ,38),(fb,2,470,4,46,5,18,RO,34),(ff,2,560,-20,56,8,14,AZ,38),(fa,2,700,2,54,5,17,VE,34),(ff,2,900,-24,60,7,15,AZ,38),(fa,2,1010,3,40,5,15,VE,34),(ff,2,1230,-40,74,9,16,AZ,38),(fb,2,1450,4,60,5,18,RO,34),(ff,2,1700,-26,56,8,13,AZ,38),(fa,2,1800,3,54,5,16,VE,34),(fb,2,1950,2,44,5,17,RO,34),(ff,2,2120,-24,40,7,14,AZ,38)])
    c.op('h',c.FG);c.op('l',c.LZ);c.camada('rodape',rodape(1700,71,pal('0d0c1c 17132b 241a3a 38234a 5a2c4c')),1.2,142,frente=True);ar_do_cursed(c,11,'a890c8','c8a0c0')
    c.solta('vagalume',28,[['d5f824','fffd70'],['50eecf','bafffa']],-70,150);c.solta('folha',20,[['84344c','da6a61'],['a84452','f0907a'],['6e4c78','a884b0'],['5a2742','c05060']],-30,152)
    c.op('e','bando',17,-100,'#0d0c1c',9);c.op('e','olhos',14,'#ffb060',470,-26,3.4)
    c.sons=[['fogo',1194,170,.5],['fonte',1602,170,.6],['fogo',560,120,.2],['fogo',1520,100,.2],['fogo',2068,120,.25],['vento',1024,1400,.5]]
    return c
def ordena(c,ga,*gs):
    """árvores (ga), depois o plano parado e, por cima dele, os outros grupos, na ordem"""
    c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is ga.o)));c.op('i','plano',-MARGEM,-HOR)
    for g in gs:c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is g.o)))
def miudos(c,seed,p,yb,pecas=(),onde=lambda x:True):
    """capim e flores que respondem ao vento: a fileira do pé das peças e tufos soltos no chão"""
    cap,a=segue(capim(LARG,22,seed,p,1.1,(3,11)),np.clip(yb,-6,6)*.8);c.faixa('capim',cap,1,a-13,[cap.shape[0]-1,2,2.4,3,5],32,0,-MARGEM);g=c.grupo();r=random.Random(seed);T=[junco(9+i*2,seed+i,p[2:],None,6,14) for i in range(4)];F=[peca(k) for k in pecas]
    for k in range(66):
        x=r.randrange(-130,2180);y=r.choice((r.randrange(12,40),r.randrange(136,168)));a=T[r.randrange(4)] if r.random()<.76 or not F else F[r.randrange(len(F))]
        if onde(x):g.poe(a,x,y,raiz(a,2.2,3,4,1))
def cursed2():
    c=Palco('cursed2','10142a','090b16');c.vaos=[340,1388,1736];AR2='3c5575';D='dusk_dead_'
    s=ceu(1024,300,'10142a 141a36 1a2445 223256 2c4468 3b5a7a 53768c 78979a a8b9a4',17,.05,.6,1.5);cola(s,lua(27),352,176);c.camada('ceu',s,.03,-292)
    c.camada('nuvens',nuvens(1024,60,15,pal('1f2b4c 2c3f63 40587a 5f7d92 8fa8a8 c3ceb6'),5),.06,-80,2.8)
    c.camada('longe',serra(1024,84,61,pal('2b3f62 36506f 466680 5f8292 86a3a4'),alt=.95,esc=110,pe=('5a7d90',.3)),.10,-74)
    longe(c,1024,131,AR2,.68,['dead','dead2','oak','spruce','thorn','dead'],12,5,108,pal('2a3f5e 34506c 42637a 547889'),.24,-116,'meio',30,1.6);c.nevoa(.34,-54,48,'9ac0c4',.40,4.5,13)
    longe(c,1408,137,'243a58',.45,['dead','dead2','thorn','birch','oak'],7,4,124,pal('16203a 1d2b48 283b58 36506a'),.5,-134,'perto',14,2.2,20,(D+'Ruin_shadow1_3',D+'Bones_shadow1_9',D+'Bones_shadow1_10'));c.nevoa(.62,-40,44,'7aa4b0',.34,-6,18)
    c.terra,_=chao(LARG,CHAO+BARRA,141,pal('121629 1a2036 232b44 2e3851 3b475f 4b5970 627287 8293a0'),P_MATO2,tam=20,centro=84+BARRA,meia=34,solta=19,mistura=pal('161427 221c33 2f2740 3d334e 4f425e 635673 7f7390'),poucas=.42,var=.8,gasto=.4,fixa=PASSA(-1,88,40)+FIM(86));corte(c.terra,170+BARRA,pal('10142a 182038 232d4a 31405e 445672'),'090b16',16)
    # o lago da lua
    lg=Rio([(500,-22),(534,-35),(640,-42),(800,-45),(960,-42),(1060,-34),(1092,-22)],[(500,-21),(530,-6),(620,3),(760,6),(900,4),(1010,0),(1066,-10),(1092,-21)],1701,(3,2.4));atras=vazio(LARG,HOR+28);g=c.grupo()
    def longe_(a,x,d=4,perfil=None):
        y=int(lg.yt[int(x)-lg.xa]-11-d);g.poe(a,x,y,perfil);base(atras,a,x+MARGEM,HOR+y)
    for x,k in ((590,'spruce'),(700,D+'Dead_tree_shadow1_2'),(880,D+'Dead_tree_shadow1_1'),(1000,'spruce')):a=peca(k);longe_(a,x,3,raiz(a,1.8,3,10,.78,.02))
    for x,k in ((640,4),(760,7),(940,2)):longe_(peca(LAPIDES[k]),x,1)
    lon,y0=beira_longe(lg.W,lg.yt,1711,pal('10142a 182038 232d4a 31405e 445672 5c7088'),P_MATO2,pal('192140 2c3858 46587a 62789a 8298b4 a8bcc8'),alt=(5,10),campo=11,fios=.8,pontas=40);cola(atras,lon,lg.xa+MARGEM,HOR+y0);c.fixo('margem',lon,lg.xa,y0)
    PR=pal('10142a 192140 252f50 344464 4a5e7c 677d95 8fa3b0');lg.pedras=[(560,-12,8,3.4,1),(676,-26,6,2.6,1),(812,-10,9,3.8,1),(844,-20,6,2.6,1),(980,-16,8,3.4,1)]
    lg.mapa(atras,0,dict(p='091426 0f2036 14304a 1c465a 2a6068 418080 6fa79a a8ccb4 dcefd0 f8fce4'.split(),e=['c8e4d0','6fa79a'],v=[4,7],b='dcefd0',l=[.03,379,1024,11,'f4f6dc'],k=.75,r=46),ceu_=pal('8aa8a0 547c8c 34587a 22406a 162a4c 0e1c38'),mistura='0c1c34',m_f=.40,fundo=1.4,raso=2.6,agita=.8,beira_forte=.8);c.mapas.append(lg.p);c.op('a',0);pedras_do_rio(c,lg,PR,P_MATO2[3:])
    yb,_=nossa_margem(c,[lg],1741,pal('192140 2c3858 46587a 62789a 8298b4 a8bcc8'));c.fixo('chao',c.terra,-MARGEM,-BARRA)
    g=c.grupo();r=random.Random(47);jj=[junco(18+i*3,1750+i,P_MATO2[2:],pal('2a2438 5a4a5c'),6+i%3) for i in range(5)]
    for k in range(20):x=r.randrange(520,1080);a=jj[r.randrange(5)];g.poe(a,x,int(yb[x+MARGEM])+4,raiz(a,3,4,5,1))
    p=c.poe;ga=c.grupo();g=c.grupo();A=lambda *a,**k:planta_arv(c,ga,*a,**k)
    A('dead2',-100,1);A('thorn',44,3,vira_=1);A('dead',190,2);A('spruce',1016,4);A('dead',2036,1);A('dead2',2140,3,vira_=1)
    for x,k in ((122,1),(160,9),(232,3)):p(peca(LAPIDES[k]),x,6)
    dt=peca(D+'Dead_tree_shadow1_1');g.poe(dt,452,8,raiz(dt,1.8,4,18,.72,0));c.sombra(dt,452,8);lampiao(c,g,498,6);p(peca(LAPIDES[7]),426,6)
    p(peca('fallen'),648,7);p(peca('rockS'),716,6);p(peca('raven'),770,8);p(peca('stump'),905,8);p(peca('rock'),1050,7)
    # a árvore morta gigante, de tronco inteiro: os galhos rangem, o tronco não
    a=vazio(420,300);tubo(a,[(210,296,34),(205,240,25),(214,170,22),(206,100,19)],P_TRONCO2,3,casca=.6)
    for dx,rr in ((-70,14),(-44,18),(58,16),(92,12)):tubo(a,[(210+dx*.25,262,rr*.8),(210+dx*.6,284,rr*.5),(210+dx*1.1,298,3)],P_TRONCO2,40+dx)
    for x,y,an,q,rr,sd in ((206,120,-2.5,74,13,3),(212,110,-.75,80,14,9),(206,96,-1.75,70,12,14),(203,170,-2.95,58,9,33)):galhos(a,x,y,an,q,rr,P_TRONCO2,sd,5)
    c.sombra(a,1166,10);ga.poe(a,1166,10,[196,10,2.6,3,22]);velas(c,1124,11);velas(c,1216,11);p(peca('skulls'),1148,12);p(peca(D+'Pile_sculls_shadow1'),1262,8)
    # ruína tomada pelos espinhos, com o túmulo das almas aceso
    p(peca(D+'Ruin_shadow1_1'),1528,6);tp=peca(D+'Thorn_plant_shadow1_1');ga.poe(tp,1598,7,raiz(tp,1.6,3,12,.9,0));so=em_quadros(['soul']+['soul%d'%i for i in range(1,6)]);braseiro(c,1490,9)
    # o rei soterrado
    p(rocha(silhueta(196,82,lambda u:math.sin(math.pi*u)**.6*(.78+.2*math.sin(u*9)),6,6,20),66,PR[:6],22,desce=.5),1914,8);p(peca(D+'Lich_shadow1'),1914,12);velas(c,1820,11);velas(c,2008,11);c.LZ+=[[1905,-60,9,'#3fe0d0'],[1923,-60,9,'#3fe0d0']]
    c.fecha();passagem(c,-1,c_:=c.grupo());c.fecha();c.im['plano']=c.plano;ordena(c,ga,g,c_);c.quadros([(so,6,1586,10,7)]);c.sombra(so[:,:so.shape[1]//6],1586,10);c.LZ+=[[1586,-20,34,'#6ee070'],[1586,12,38,'#6ee070',.36]]
    miudos(c,1761,P_MATO2,yb)
    # o fim do mapa: a cerca atravessa o caminho, fechada, com túmulos e espinheiros
    gr,_=grade_torta(132,1,5);tq=peca(D+'Thorn_plant_shadow1_2');tr_=peca(D+'Thorn_plant_shadow1_4');pf=lambda a:raiz(a,1.4,2,9,.95,0)
    barreira(c,c.grupo(),[(peca('pier'),2064,9,None),(gr,2136,8+132,None),(peca(LAPIDES[1]),2098,84,None),(peca(LAPIDES[6]),2078,128,None),(peca(LAPIDES[9]),2126,146,None),(tr_,2112,100,pf(tr_)),(tq,2152,166,pf(tq)),(tr_,2092,170,pf(tr_)),(peca(LAPIDES[4]),2168,60,None)])
    fa=fantasma('0');fb=fantasma('1');ff=fogo_fatuo();AZ='#4aa8e8';VE='#3fe0d0';RO='#b060f0'
    c.alma([(ff,2,-90,-22,36,6,14,AZ,38),(fa,2,96,3,52,5,16,VE,34),(ff,2,270,-26,50,7,13,AZ,38),(fb,2,400,3,50,5,18,RO,34),(ff,2,640,-24,60,6,15,AZ,38),(fa,2,850,-16,86,5,19,VE,34),(ff,2,1040,-26,46,7,14,AZ,38),(fb,2,1330,3,54,5,17,RO,34),(ff,2,1440,-34,44,8,13,AZ,38),(fa,2,1700,3,58,6,16,VE,34),(ff,2,1790,-28,46,7,15,AZ,38),(fb,2,1990,4,40,5,18,RO,34),(ff,2,2080,-22,34,6,14,AZ,38)])
    c.op('h',c.FG);c.op('l',c.LZ);c.camada('rodape',rodape(1700,171,pal('0a0d1a 111729 19233a 25344e 3a5068')),1.2,142,frente=True);ar_do_cursed(c,21,'8aa8ce','a8c8d8')
    c.solta('vagalume',34,[['50eecf','bafffa'],['d5f824','fffd70'],['50c8ee','d8f8ff']],-80,150);c.solta('folha',7,[['2e3a5e','5f798e'],['432944','7d5876']],-30,152)
    c.op('e','bando',19,-98,'#080a16',9);c.op('e','peixe',11,14,['#1c3a50','#a8ccb4','#e4f4dc'],0);c.op('e','estrela',26,-104,'#dcefd0')
    c.sons=[['rio',790,320,.3],['fogo',1166,130,.35],['fogo',1530,140,.4],['fogo',1914,150,.35],['fogo',-20,120,.25],['fogo',498,90,.2],['vento',1024,1400,.55]]
    return c
LAPIDES=[]
def _lap():
    _,K=atlas();LAPIDES.extend([k for k in K if k.startswith('dead_Grave_shadow1')] or [k for k in K if re.match(r'dead_Grav.*1_\d+$',k)])
_lap()
if __name__=='__main__': roda_vivo('cursed',[cursed1,cursed2],'Arte dos dois trechos de Cursed, feita com os objetos do atlas do jogo.')
