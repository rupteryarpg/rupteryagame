# Altheon: jardins no céu. Pedra creme e relva turquesa das ilhas do jogo, nuvens gordas, ilhas com cascata ao longe.
import sys
from cena import *
P_PEDRA=pal('47403e 6d645e 8a8276 a99e8f bdb7a6 d1cdbb e4dfc8 f4f1dc')
P_LAJE=pal('8f8676 a99f8d bbb29d cbc3ad d6cfba e0dac6 e9e5d2 f3f0df')
P_AREIA=pal('a2947c b9ac92 cbbfa4 d9cfb5 e3dbc3 ebe5d0 f3efdc')
P_MATO=pal('1d4a50 2c6266 3f7d7c 4f9490 5da79f 73bda8 95d9b0 c9f5bf')
P_NUVEM=pal('7fa9cf a3c6e0 c4dfee e0f0f6 f8fdff')
P_AGUA=pal('2a7f9e 3f9dba 4bacc4 6cc6d6 9de2e6 d9fbf6')
CRIST=pal('24465a 34627a 4487a0 5fb6c6 7fe0de c4fff0')
def ar(p,cor,f): return (p*(1-f)+pal(cor)[0]*f).round().astype(np.uint8)
def sem_brilho(k,cor,x0,x1,y0,y1):
    """a porta do templo perde o brilho de portal e vira vão escuro"""
    a=peca(k).copy();h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w];z=(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1);r,g,b=[a[...,i].astype(int) for i in range(3)]
    m=z&(g>r+25)&(b>r+25);m=nd.binary_fill_holes(nd.binary_closing(m,iterations=3))&z;p=pal(cor);t=np.clip((yy-y0)/(y1-y0),0,1)*.9+(bay(h,w)-.5)*.2;a[m,:3]=p[np.clip((t*len(p)).astype(int),0,len(p)-1)[m]];return a
def ilhas(w,h,seed,lista,cor,f,pr=P_PEDRA):
    """ilhas ao longe, com árvore, ruína e cascata. lista=[(x,y,larg,alt,[peças],cascata)]"""
    o=vazio(w,h)
    for i,(x,y,W,H,ks,q) in enumerate(lista):
        a=ilha(W,H,seed+i*7,pr,P_MATO)
        if q:
            l=max(5,W//14);u=int(W*q);c=h-y-8;yy=np.arange(c)[:,None];t=.55+(ruido(l,c,2.6,30,seed+i)-.5)*.9-.0*yy;f1=tinta(t,P_AGUA,.3);b=ruido(l,c,2.2,12,seed+i+5)<np.clip((yy/c-.45)*1.5,0,1);f1[b,3]=0;cola(o,f1,x+u,y+10,True)
        cola(o,a,x,y,True)
        for j,(k,px) in enumerate(ks): base(o,peca(k) if isinstance(k,str) else k,x+int(W*px),y+11,True)
        if q: cola(o,f1[:14],x+u,y+6,True)
    return nevoa(o,cor,f)
def bancos(w,h,seed,p,n,lar=(120,260),alt=(26,60)):
    r=random.Random(seed);o=vazio(w,h)
    for k in range(n):
        W=r.randrange(*lar);H=r.randrange(*alt);cola(o,cumulo(W,H,seed*5+k,p,n=int(W/7)),int((k+r.random()*.5)*w/n),h-H+r.randrange(0,8),True)
    return o
def soltas(w,h,seed,p,n):
    r=random.Random(seed);o=vazio(w,h)
    for k in range(n):
        W=r.randrange(90,230);H=r.randrange(26,70);cola(o,cumulo(W,H,seed*3+k,p,n=int(W/7)),int((k+r.random()*.6)*w/n),int(r.random()*(h-H)),True)
    return o
def balaustre(n):
    """murada baixa de mármore, com falhas"""
    a=vazio(n*16,26);p=pal('3f4452 6a7281 98a6b1 b9cad4 d7e7ef ecf8fc');r=random.Random(n)
    for i in range(n):
        if r.random()<.16:continue
        x=i*16
        for y in range(6,22):
            l=2+round(1.5*math.sin((y-6)/15*math.pi));a[y,x+8-l:x+8+l,:3]=p[3];a[y,x+8-l,:3]=p[5];a[y,x+8+l-1,:3]=p[1];a[y,x+8-l:x+8+l,3]=255
        a[2:6,x:x+16,:3]=p[4];a[2,x:x+16,:3]=p[5];a[5,x:x+16,:3]=p[2];a[2:6,x:x+16,3]=255;a[22:26,x:x+16,:3]=p[3];a[22,x:x+16,:3]=p[5];a[25,x:x+16,:3]=p[1];a[22:26,x:x+16,3]=255
    return contorna(a,'3f4452')
def coluna(h,quebrada=0,seed=1):
    """coluna canelada; quebrada corta o topo em diagonal"""
    w=30;o=vazio(w,h);p=pal('3f4452 606774 7b8592 a7b8c4 cce0eb ecf8fc ffffff');xx=np.arange(w);
    def anel(y0,y1,l,c=.0):
        for x in range(15-l,15+l):
            t=.86-.75*((x-15+l)/(2*l))+c;o[y0:y1,x,:3]=p[min(6,max(0,int(t*7)))];o[y0:y1,x,3]=255
        o[y0,15-l:15+l,:3]=p[6];o[y1-1,15-l:15+l,:3]=p[1]
    for x in range(6,24):
        t=.92-.8*((x-6)/18);k=int(t*6)-(1 if x%4==1 else 0)+(1 if x%4==3 else 0);o[:,x,:3]=p[min(6,max(1,k))];o[:,x,3]=255
    if quebrada:
        r=np.random.RandomState(seed);c=(xx-6)*.9*(1 if seed%2 else -1)+(8 if seed%2 else 24)+r.randint(-3,4,w);o[np.arange(h)[:,None]<c,3]=0
        m=o[...,3]>0;b=m&~np.roll(m,1,0);b[0]=False;o[b,:3]=p[5]
    else: anel(0,6,14);anel(6,11,11,-.1)
    anel(h-12,h-7,11);anel(h-7,h,14,-.05);return contorna(o,'2c3340')
def arco(seed=3):
    """arco de mármore partido: dois pilares, meia volta de pedras, um pedaço caído"""
    W,H=140,98;R0,R1=33,51;CY=55;o=vazio(W,H);p=pal('3f4452 5d6775 7b8592 a0b1bd c3d6e1 e4f3f9 ffffff');M=W//2;RM=(R0+R1)/2;E=(R1-R0)/2
    yy,xx=np.mgrid[0:H,0:W].astype(float);dx=xx-M;dy=yy-CY;d=np.hypot(dx,dy);ang=np.degrees(np.arctan2(-dy,dx));m=(d<R1)&(d>R0)&(dy<=0);m|=(np.abs(np.abs(dx)-RM)<E)&(dy>0)
    m&=~((ang>28)&(ang<58)&(dy<=0));m=quebra(m,seed,1.3,7);k=np.where(dy<=0,np.floor(ang/13),np.floor(dy/13)+100*(dx>0)+50)
    borda=(k!=np.roll(k,1,0))|(k!=np.roll(k,1,1));r=np.random.RandomState(seed);tom=r.rand(400)[(k.astype(int)+60)%400]
    t=.62-.20*np.where(dy>0,(np.abs(dx)-RM)/E*np.sign(dx),dx/R1)-.12*np.where(dy<=0,np.clip((RM-d)/E,-1,1),0)+(tom-.5)*.24+(fbm(W,H,7,5,seed,2)-.5)*.35
    o=tinta(t,p,.2,m);o[m&borda,:3]=p[1];b=m&np.roll(borda,1,0)&~borda;o[b,:3]=p[5]
    for cx in (M-int(RM),M+int(RM)):
        for y0,l in ((CY-2,12),(CY+4,10),(H-12,12),(H-6,14)):
            o[y0:y0+6,cx-l:cx+l,:3]=p[4];o[y0,cx-l:cx+l,:3]=p[6];o[y0+5,cx-l:cx+l,:3]=p[1];o[y0:y0+6,cx+l-5:cx+l,:3]=p[2];o[y0:y0+6,cx-l:cx+l,3]=255
    return contorna(o,'2c3340')
def musga(a,seed,p=P_MATO[3:],q=.5):
    """trepadeira e musgo nas quinas de cima"""
    H,W=a.shape[:2];m=a[...,3]>0;topo=m&~np.roll(m,1,0);topo[0]=m[0];r=random.Random(seed);n=ruido(W,H,16,40,seed)
    for y,x in zip(*np.where(topo)):
        if n[y,x]<q:continue
        for j in range(int(2+r.random()**3*22)):
            if y+j<H and m[y+j,x]: a[y+j,x,:3]=p[max(0,len(p)-1-j//2-(r.random()<.4))]
    return a
def escadaria(c,lado,seed,p=P_PEDRA):
    """fim do trecho no Altheon: arco partido no alto de uma escadaria, com o céu do outro lado. Sem caverna."""
    W=354;H=HOR+CHAO;x=LARG-W if lado>0 else 0;yy,xx=np.mgrid[0:H,0:W].astype(float);o=vazio(W,H)
    # patamar: degraus largos que sobem para fora da tela, com a face da frente em sombra
    N=6;D=9;pr=pal('5d544f 7a7067 988c7e b3aa98 cbc3af dfd8c3 efead6 fbf8ea')
    for i in range(N): # cada degrau é um tampo que sobe D px; na frente aparece a parede do degrau
        lasca=np.where(ruido(2,H,2,13,seed+i)[:,:1]>.78,3*ruido(2,H,2,4,seed+i+40)[:,:1],0);bordo=np.floor(178+i*28+(yy-HOR)*.05+lasca)
        cima=HOR+8-D*(i+1);frente_=HOR+176-D*(i+1);dentro=xx>=bordo
        t=.80-.04*(i%2)+(ruido(W,H,40,7,seed+i*3)-.5)*.34;k=tinta(t,pr,.25);u=(yy-cima)/24+i*.37;junta=np.floor(u)!=np.floor((yy-1-cima)/24+i*.37);k[junta,:3]=pr[4]
        m=dentro&(yy>=cima)&(yy<frente_);o[m]=k[m]
        b=m&(xx<bordo+4);o[b,:3]=pr[2];b=m&(xx>=bordo+4)&(xx<bordo+6);o[b,:3]=pr[7];b=m&(xx<bordo+1);o[b,:3]=pr[0];b=m&(yy<cima+2);o[b,:3]=pr[7]
        g=dentro&(yy>=frente_)&(yy<H);t=.40-.05*(i%2)+(ruido(W,H,6,5,seed+i)-.5)*.34;w=tinta(t,pr,.25);fi=np.floor((yy-frente_)/11);j2=(np.floor((yy-frente_)/11)!=np.floor((yy-1-frente_)/11))|(np.floor((xx+fi*13)/26)!=np.floor((xx-1+fi*13)/26));w[j2,:3]=pr[1];o[g]=w[g]
        b=g&(yy<frente_+3);o[b,:3]=pr[7];b=g&(yy>=frente_+3)&(yy<frente_+5);o[b,:3]=pr[1];b=g&(xx<bordo+1);o[b,:3]=pr[0]
        z=m&(xx>=bordo+6)&(fbm(W,H,18,12,seed+50+i,2)>.70);o[z]=tinta(.35+.5*ruido(W,H,4,3,seed+60),P_MATO,.3)[z] # relva nas juntas
    if lado<0:o=vira(o)
    r=c.plano[HOR:,x:x+W];r[o[HOR:HOR+28,:,3]>0]=0
    a=musga(arco(seed),seed);col=musga(coluna(118,1,seed),seed+1,q=.55);s=lambda v:v if lado>0 else W-v
    base(c.plano,a,x+s(272),HOR-6);cola(c.plano,o[:HOR],x,0);cola(c.chao,o[HOR:],x,0)
    for k,u,v in ((col,140,8),(musga(coluna(60,1,seed+1),seed+2,q=.55),100,9)): base(c.plano,k,x+s(u),HOR+v)
    # coluna da frente e blocos caídos: passam por cima de quem sobe
    f=musga(coluna(190,1,seed+3),seed+4,q=.5);f=f if lado>0 else vira(f);c.frente.append((f,x+s(318)-16-MARGEM,14))
    q=rocha(silhueta(90,46,lambda u:math.sin(math.pi*u)**.5*.9,seed,4,14),seed+8,P_PEDRA,18,musgo=P_MATO[3:]);c.frente.append((q,x+s(300)-45-MARGEM,152))
def comum(c,ceu_,nuv,seed,ar_):
    c.camada('ceu',ceu(1024,300,ceu_,seed,.05,.6,1.15),.02,-292)
    c.camada('altas',soltas(1300,150,seed+3,ar(P_NUVEM if nuv is None else nuv,ar_,.35),7),.05,-250,1.5)
def altheon1():
    c=Cena('altheon1','4a86c0','6d8f9c',1)
    comum(c,'3a6fb4 4a86c4 5f9bd0 78b0da 95c5e2 b3d8ea cfe9f0 e6f5f2',None,11,'9cc8e4')
    c.camada('nuvens',bancos(1400,96,5,P_NUVEM,6,(170,330),(50,92)),.08,-100,1)
    c.camada('ilhas1',ilhas(1500,150,21,[(60,46,150,70,[('fly_Trees3_4',.3),('fly_Ruins_grass_shadow3',.68)],.5),(560,22,110,56,[('fly_Tree1_3',.5)],0),(860,58,190,84,[('fly_Ruins_grass_shadow2',.35),('fly_Trees3_1',.75)],.62),(1260,30,100,50,[('fly_Tree2_3',.45)],.3)],'a9d2e8',.45),.13,-132)
    c.camada('mar1',bancos(1500,54,15,ar(P_NUVEM,'d6ecf4',.2),9,(180,340),(26,52)),.20,-40,-1.6)
    c.camada('ilhas2',ilhas(1800,170,41,[(240,86,200,74,[('fly_Tree2_1',.2),('olColumn',.46),('olBroken',.6),('fly_Tree1_2',.82)],.36),(1120,90,230,78,[('fly_Ruins_grass_shadow1',.3),('fly_Tree1_1',.7)],.52)],'c4e2ea',.32,pal('857a68 a39678 bfb294 d3c9ab e4dcc2 f1ecd6 fbf8ea')),.34,-158)
    c.camada('mar2',bancos(1700,46,25,P_NUVEM,11,(170,320),(22,46)),.52,-32,2)
    c.chao,_=chao(LARG,CHAO,441,P_LAJE,P_MATO,tam=30,centro=84,meia=42,solta=14,mistura=P_AREIA,var=.55,gasto=.16,junta=.8,irreg=.55)
    corte(c.chao,170,P_PEDRA[:7],'6d8f9c',46)
    p=c.poe
    p(peca('fly_Tree2_1'),-70,4);p(peca('fly_Tree1_1'),10,5);p(peca('fly_Rock_grass_shadow1'),90,7);p(peca('fly_Plant3_1'),140,7);p(coluna(120),200,7);p(musga(coluna(84,1,3),5),262,7)
    p(balaustre(6),330,6,False);p(peca('fly_Bush1_1'),392,8)
    p(peca('fly_Tree1_2'),450,5);p(peca('fly_Crystael5'),510,8);p(peca('fly_Plant1_1'),560,6);p(peca('olOracle'),630,7);p(peca('fly_Bush2_1'),672,8)
    # marco: a árvore do cristal
    p(peca('olTree'),800,9);p(peca('fly_Crystael6'),716,8);p(peca('fly_Crystael7'),882,8)
    p(balaustre(7),980,6,False);p(peca('fly_Plant2_1'),1052,7)
    # marco: o templo
    p(coluna(100),1106,7);p(encurta(sem_brilho('olTemple','141c30 1a2740 22344f 2c4562',95,165,60,142),106,132),1270,9);p(coluna(100),1434,7);p(peca('olPyre'),1160,12);p(peca('olPyre'),1380,12)
    p(peca('fly_Tree2_1'),1500,5);p(peca('fly_Rock_grass_shadow2'),1550,8);p(peca('fly_Plant3_1'),1590,7);p(balaustre(5),1660,6,False);p(peca('fly_Tree1_1'),1760,5);p(peca('fly_Bush1_1'),1822,8)
    c.fecha(capim(LARG,18,412,P_MATO,1.0,(3,10)))
    c.rodape=rodape(1700,471,pal('174048 225459 2f6a6b 45857f 6aa893'),dens=1.2)
    escadaria(c,1,451)
    c.vida=dict(luzes=[[800,-104,38,'#7fe0de'],[510,-26,26,'#5fb6c6'],[1160,-28,26,'#ffc060'],[1380,-28,26,'#ffc060']],solta=dict(tipo='petala',n=12,cores=['#f8fdff','#c9f5bf','#ffffff']))
    return c
def altheon2():
    c=Cena('altheon2','7d74b8','8a7f94',2);NU=pal('8d7fb8 b79cc8 dcb8cf f6d6cf fff3de');A2='c9a4c4'
    comum(c,'5d63ac 7a74b8 9a86c2 bb9bc8 d8b0c6 efc6bf fbdcb8 fff0cc',NU,31,'c9a4c4')
    c.camada('nuvens',bancos(1400,104,35,NU,6,(170,330),(54,100)),.08,-108,1)
    c.camada('ilhas1',ilhas(1500,160,61,[(30,60,170,80,[('fly_Ruins_grass_shadow1',.5)],.24),(480,40,120,64,[('fly_Trees3_2',.5)],.62),(900,24,90,44,[('fly_Trees3_1',.5)],0),(1140,66,200,80,[('fly_Ruins_grass_shadow2',.3),('fly_Tree1_2',.72)],.5)],'dcb2c8',.48),.13,-140)
    c.camada('mar1',bancos(1500,54,45,ar(NU,'f0cfd0',.2),9,(180,340),(26,52)),.20,-40,-1.6)
    c.camada('ilhas2',ilhas(1800,180,71,[(420,94,240,78,[('fly_Tree2_2',.16),('olWing',.48),('fly_Tree1_2',.8)],.3),(1330,98,190,70,[('olColumn',.24),('olBroken',.44),('fly_Tree1_1',.74)],.58)],'e0b8c8',.22,pal('6d6072 8a7a84 a9979a c3b2ae d9cac0 ebdfd2 f8f2e6')),.34,-168)
    c.camada('mar2',bancos(1700,46,55,NU,11,(170,320),(22,46)),.52,-32,2)
    c.chao,_=chao(LARG,CHAO,541,ar(P_LAJE,'c99aa8',.12),P_MATO,tam=26,centro=82,meia=38,solta=20,mistura=ar(P_AREIA,'c99aa8',.12),poucas=.36,var=.6,gasto=.2,junta=.8,irreg=.6)
    corte(c.chao,170,P_PEDRA[:7],'8a7f94',56)
    ros=np.array(folha('ceus-arte.js','arvores'));ros[...,3]=np.where(ros[...,3]>140,255,0);rosa=recorta(ros[320:480,0:160])
    p=c.poe
    p(peca('fly_Plant1_1'),280,6);p(musga(coluna(110,1,7),8),340,7);p(peca('fly_Trees3_2'),410,6);p(peca('fly_Rock_grass_shadow3'),462,8);p(balaustre(6),540,6,False)
    p(rosa,680,9);p(peca('fly_Bush1_1'),600,8);p(peca('fly_Plant3_1'),776,7)
    p(musga(coluna(140,0),11),838,7);p(peca('fly_Crystael1'),880,8)
    # marco: o dragão antigo sobre a pedra
    p(rocha(silhueta(170,30,lambda u:math.sin(math.pi*min(1,max(0,u)))**.45*.86,5,4,20),63,P_PEDRA,22,musgo=P_MATO[3:]),1010,9);p(peca('fly_Dragon_small'),1012,1,False)
    p(peca('fly_Crystael5'),1118,8);p(musga(coluna(140,1,9),12),1160,7);p(peca('olPyre'),1202,11)
    p(peca('fly_Ruins_grass_shadow1'),1280,7);p(peca('fly_Plant2_1'),1346,7);p(peca('olWing'),1420,7)
    # marco: o templo suspenso, tomado pela trepadeira
    p(peca('ctShrine'),1590,8);p(peca('fly_Plant3_1'),1492,7);p(peca('fly_Plant3_1'),1690,7)
    p(peca('fly_Trees3_2'),1740,5);p(peca('fly_Rock_grass_shadow2'),1794,8);p(peca('fly_Tree1_1'),1850,5);p(peca('fly_Tree2_2'),1930,4);p(peca('fly_Bush2_1'),1900,8)
    c.fecha(capim(LARG,18,512,P_MATO,1.0,(3,10)))
    c.rodape=rodape(1700,571,pal('2a3f58 34586a 43737a 5b8f88 86b096'),dens=1.2)
    escadaria(c,-1,553)
    entrada(c,1,557,P_PEDRA,fechada=((40,10),(90,-14),(130,-30),(176,-34),(214,-62),(262,-74),(354,-90)),tam=30,musgo=P_MATO[3:])
    base(c.plano,peca('fly_Tree1_1'),2120+MARGEM,HOR-66);base(c.plano,musga(coluna(90,1,5),21),2060+MARGEM,HOR-46)
    c.vida=dict(luzes=[[680,-104,38,'#7fe0de'],[880,-26,26,'#5fb6c6'],[1118,-26,26,'#5fb6c6'],[1202,-28,26,'#ffc060']],solta=dict(tipo='petala',n=16,cores=['#f7b8dc','#ffe0ee','#fff3de']))
    return c
if __name__=='__main__': roda('altheon',[altheon1,altheon2],'Arte dos dois trechos de Altheon, feita com os objetos do atlas do jogo e a folha de árvores dos Céus.')
