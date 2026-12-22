# Cursed: cemitério no crepúsculo. Roxo, carmim e azul-petróleo do atlas do jogo, lua grande e lampiões amarelos.
import sys
from cena import *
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
def cripta():
    a=peca('crypt').copy();h,w=a.shape[:2];r,g,b=[a[...,i].astype(int) for i in range(3)];yy,xx=np.mgrid[0:h,0:w]
    m=(a[...,3]>0)&(np.abs(xx-w/2)<30)&(yy>74)&(yy<h-8)&((b-g>45)&(r>60)|(b>150)&(b-g>30));m=nd.binary_fill_holes(nd.binary_closing(m,iterations=5));m&=(np.abs(xx-w/2)<26)&(yy>76)
    f=np.clip((yy-84)/60,0,1);p=pal('0a0a18 0e0e20 15142b 1d1a36');k=np.clip((f*4+(bay(h,w)-.5)).astype(int),0,3);a[m,:3]=p[k[m]];return a

LUZ='c5ab24'
def cursed1():
    c=Cena('cursed1',NOITE,'0b0b18',1)
    s=ceu(1024,300,'13142b 1a1936 231f46 32275a 47326c 63407a 85507f a9647f cc8482 e6a78c',7,.05,.6,1.5);cola(s,lua(27),352,176)
    c.camada('ceu',s,.03,-292)
    c.camada('nuvens',nuvens(1400,64,5,pal('38295a 51366e 74497f a0647f c98a88 e8b79c'),6)[:, :],.06,-84,1.6)
    c.camada('longe',serra(1200,80,21,pal('4a3569 59407a 704e86 8a5f8f a8769a'),alt=.92,esc=130,pe=('8b5c8c',.3)),.10,-70)
    m=mata(1500,120,31,'6a4a7c',.70,['birch','oak','sapling','birch','redtree','dead'],15,5,.42,34);g=colina(1500,30,3,pal('4a3666 563f72 634a7e 755889'),.8);cola(m,g,0,90)
    cola(m,nevoa(peca('gate'),'6a4a7c',.7),900,18)
    c.camada('meio',m,.24,-112)
    c.camada('bruma1',bruma(1200,26,3,'9a6f98',.6),.34,-30,2.5,.5)
    m=mata(1900,140,37,'472f62',.45,['birch','dead','dead2','redtree','oak','elm'],8,4,.30,14);g=colina(1900,34,9,pal('2a2046 33274f 412f5a 523b6b'),.75);cola(m,g,0,106)
    r=random.Random(5)
    for i in range(34):
        x=r.randrange(1900);k=r.choice(LAPIDES);base(m,nevoa(peca(k),'472f62',.5),x,116+r.randrange(12),True)
    c.camada('perto',m,.5,-132)
    c.camada('bruma2',bruma(1300,22,8,'7f5a8c',.55),.62,-19,-3,.42)
    c.chao,cam=chao(LARG,CHAO,41,P_LAJE,P_MATO,tam=19,centro=86,meia=38,solta=17,mistura=P_TERRA,abertura=[(420+MARGEM,26,60),(1060+MARGEM,40,64)],var=.8,gasto=.3)
    corte(c.chao,170,P_ROCHA[:6],'0b0b18',6)
    p=c.poe
    p(peca('dead'),-90);p(peca('redtree'),-20,5);p(peca('birch'),70,2);p(peca('rock'),30,8)
    for x,k in ((130,LAPIDES[0]),(170,LAPIDES[2]),(212,LAPIDES[5])): p(peca(k),x,6)
    # portão do cemitério, com a grade dos dois lados
    for i in range(6): p(peca('rail' if i%4!=2 else 'ruinrail'),260+i*32-0,3,False)
    p(peca('pier'),250,5);p(peca('gate'),420,6);
    for i in range(7): p(peca('rail' if i!=4 else 'ruinrail'),516+i*32,3,False)
    p(peca('watcher'),740,6);p(peca('raven'),600,8)
    p(peca('oak'),610,1);p(peca('dead2'),330,0)
    p(peca('thorn'),860,2);p(peca('fallen'),900,8);p(peca('angel'),952,5);p(encurta(cripta(),104,132),1060,8);p(peca('angel2'),1168,5)
    p(peca('brazier'),985,9);p(peca('brazier'),1135,9);p(peca('candles'),1010,10);p(peca('candles'),1112,10)
    p(peca('redtree'),1290,3);p(peca('sarc'),1218,7);p(peca('bramble'),1250,9)
    for x,k,d in ((1350,1,5),(1392,3,8),(1432,6,5),(1476,8,8),(1520,2,5)): p(peca(LAPIDES[k]),x,d)
    p(peca('lamp'),1410,6);p(peca('birch'),1500,1);p(peca('font'),1640,9);p(peca('dead'),1745,2);p(peca('vault'),1560,8);p(peca('candles'),1708,10)
    c.fecha(capim(LARG,22,12,P_MATO,1.1,(3,11)))
    c.rodape=rodape(1700,71,pal('0d0c1c 17132b 241a3a 38234a 5a2c4c'))
    entrada(c,1,51,P_ROCHA,p_frente=pal('0f0f20 171730 211e3d 2f2a50 433b66 5b5080 766a99'),musgo=pal('3a2142 632a48 a84452'),p_dentro=pal('0a0a16 10101f 17162b 201c38 2a2446'))
    c.vida=dict(luzes=[[374,-30,34,'#ffd84a'],[466,-30,34,'#ffd84a'],[985,-48,40,'#3fe0d0'],[1135,-48,40,'#3fe0d0'],[1010,-6,24,'#ffc060'],[1112,-6,24,'#ffc060'],[1419,-42,40,'#ffd84a'],[1708,-6,24,'#ffc060']],solta=dict(tipo='folha',n=14,cores=['#a84452','#da6a61','#6e4c78']))
    return c
def cursed2():
    c=Cena('cursed2','10142a','090b16',2);AR2='3c5575'
    s=ceu(1024,300,'10142a 141a36 1a2445 223256 2c4468 3b5a7a 53768c 78979a a8b9a4',17,.05,.6,1.5);cola(s,lua(27),352,176)
    c.camada('ceu',s,.03,-292)
    c.camada('nuvens',nuvens(1400,60,15,pal('1f2b4c 2c3f63 40587a 5f7d92 8fa8a8 c3ceb6'),6),.06,-80,1.4)
    c.camada('longe',serra(1200,84,61,pal('2b3f62 36506f 466680 5f8292 86a3a4'),alt=.95,esc=110,pe=('5a7d90',.3)),.10,-74)
    m=mata(1500,120,131,AR2,.68,['dead','dead2','oak','spruce','thorn','dead'],16,5,.42,30);g=colina(1500,30,13,pal('2a3f5e 34506c 42637a 547889'),.8);cola(m,g,0,90)
    c.camada('meio',m,.24,-112)
    c.camada('bruma1',bruma(1200,28,13,'7fa3ac',.7),.34,-32,2.5,.45)
    m=mata(1900,140,137,'243a58',.45,['dead','dead2','thorn','birch','oak'],8,4,.34,14);g=colina(1900,34,19,pal('16203a 1d2b48 283b58 36506a'),.75);cola(m,g,0,106)
    r=random.Random(8)
    for i in range(26):
        k=r.choice(LAPIDES+['dusk_dead_Ruin_shadow1_3','dusk_dead_Bones_shadow1_9','dusk_dead_Bones_shadow1_10']);base(m,nevoa(peca(k),'243a58',.5),r.randrange(1900),118+r.randrange(12),True)
    c.camada('perto',m,.5,-132)
    c.camada('bruma2',bruma(1300,24,18,'5f8696',.6),.62,-20,-3,.42)
    c.chao,cam=chao(LARG,CHAO,141,pal('121629 1a2036 232b44 2e3851 3b475f 4b5970 627287 8293a0'),P_MATO2,tam=20,centro=84,meia=34,solta=19,mistura=pal('161427 221c33 2f2740 3d334e 4f425e 635673 7f7390'),poucas=.42,var=.8,gasto=.4)
    corte(c.chao,170,pal('10142a 182038 232d4a 31405e 445672'),'090b16',16)
    l=lago(560,30,5,pal('0f2436 143344 1d4756 2a6068 418080 6fa79a'),(250,'cfe0c0'));cola(c.plano,l,560+MARGEM,HOR-24);
    p=c.poe;D='dusk_dead_'
    p(peca('dead2'),250,1);p(peca('thorn'),330,3);p(peca(D+'Broken_tree_shadow1_1'),300,9)
    p(peca(D+'Dead_tree_shadow1_1'),392,8)
    for x,k,d in ((430,3,6),(470,7,8),(512,1,5)): p(peca(LAPIDES[k]),x,d)
    p(peca('lamp'),545,6);p(peca('rockS'),585,8)
    # beira do lago: capim, pedras e uma cruz caída
    p(peca('fallen'),705,6);p(peca('rockS'),770,5);p(peca('pebble'),800,6);p(peca('raven'),850,5);p(peca('rock'),1090,6);p(peca('stump'),960,7)
    p(peca('spruce'),1030,4)
    # a árvore morta gigante: marco do trecho
    g=vazio(420,300);raiz=[(-70,14),(-44,18),(58,16),(92,12)]
    tubo(g,[(210,296,34),(205,240,25),(214,170,22),(206,100,19)],P_TRONCO2,3,casca=.6)
    for dx,rr in raiz: tubo(g,[(210+dx*.25,262,rr*.8),(210+dx*.6,284,rr*.5),(210+dx*1.1,298,3)],P_TRONCO2,40+dx)
    for x,y,a,q,rr,sd in ((206,120,-2.5,74,13,3),(212,110,-.75,80,14,9),(206,96,-1.75,70,12,14),(214,160,-.2,60,9,21),(203,170,-2.95,58,9,33)): galhos(g,x,y,a,q,rr,P_TRONCO2,sd,5)
    yy,xx=np.mgrid[0:300,0:420];oco=((xx-207)/9)**2+((yy-222)/17)**2<1;g[oco,:3]=pal('0b0b18')[0]
    p(g,1240,10);p(peca('candles'),1196,11);p(peca('candles'),1292,11);p(peca('skulls'),1222,12)
    p(peca(D+'Pile_sculls_shadow1'),1350,8)
    # ruína tomada pelos espinhos e o rei soterrado
    p(peca(D+'Ruin_shadow1_1'),1450,6);p(peca(D+'Thorn_plant_shadow1_1'),1520,7);p(peca('brazier'),1400,8)
    p(rocha(silhueta(196,82,lambda u:math.sin(math.pi*u)**.6*(.78+.2*math.sin(u*9)),6,6,20),66,pal('10142a 192140 252f50 344464 4a5e7c 677d95'),22,desce=.5),1640,8);p(peca(D+'Lich_shadow1'),1640,12)
    p(peca('dead'),1745,1);p(peca(D+'Ruin_shadow1_2'),1770,8);p(peca('brazier'),1552,9)
    for x,k,d in ((1840,2,7),(1880,9,5)): p(peca(LAPIDES[k]),x,d)
    c.fecha(capim(LARG,22,112,P_MATO2,1.1,(3,11)))
    c.rodape=rodape(1700,171,pal('0a0d1a 111729 19233a 25344e 3a5068'))
    PR=pal('10142a 192140 252f50 344464 4a5e7c 677d95 8fa3b0 bccac9')
    entrada(c,-1,53,PR,p_frente=pal('0c1020 121830 1b2440 283552 3a4a68 526480 6f8398'),musgo=pal('1c2b44 31485c 5c7f86'),p_dentro=pal('090b16 0d1120 121829 192033 212a40'))
    entrada(c,1,57,PR,fechada=True,musgo=pal('1c2b44 31485c 5c7f86'))
    p(peca('dead2'),2050,-70,False);p(peca('thorn'),2150,-84,False);p(peca(D+'Thorn_plant_shadow1_2'),1950,-26,False);p(peca(D+'Pile_sculls_shadow1'),1890,10);p(peca('candles'),1846,11)
    a=peca(D+'Thorn_plant_shadow1_1');c.frente.append((a,2092,70))
    c.fecha()
    c.vida=dict(luzes=[[554,-42,40,'#ffd84a'],[1196,-8,24,'#ffc060'],[1292,-8,24,'#ffc060'],[1846,-8,24,'#ffc060'],[1400,-48,40,'#3fe0d0'],[1552,-48,40,'#3fe0d0']],solta=dict(tipo='vagalume',n=16,cores=['#9ff0d8','#e8f0a0']))
    return c
LAPIDES=[]
def _lap():
    _,K=atlas();LAPIDES.extend([k for k in K if k.startswith('dead_Grave_shadow1')] or [k for k in K if re.match(r'dead_Grav.*1_\d+$',k)])
_lap()
if __name__=='__main__': roda('cursed',[cursed1,cursed2],'Arte dos dois trechos de Cursed, feita com os objetos do atlas do jogo.')
