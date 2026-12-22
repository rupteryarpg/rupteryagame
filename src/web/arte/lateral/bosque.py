# Bosque de Sylvaren, o Bosque mágico: mata fechada de troncos gigantes, luz verde-limão atravessando a copa.
# Árvores, moitas, pedras, troncos e flores são da folha do próprio bosque; as gigantes usam a paleta dela.
import sys
from cena import *
P_COPA=pal('1e1936 2a1f47 152d37 184641 146044 1f7a39 389137 57a727 7ac131 9ad927 c0e728 e4f52d')
P_COPA2=pal('17182f 1d2a40 173c46 18534a 1d6b4c 2f8450 4c9c52 75b85a a5d46c')
P_TRONCO=pal('1e1428 31203a 432334 5f3433 713446 864437 995232 b36c3b d88e51')
P_TRONCO_S=pal('17142a 231c38 33263f 47334a 5e4452 7a5a5c 97786a')
P_MATO=pal('13302f 184641 1b5921 196c1e 258221 439c23 64b82d 89d937')
P_TERRA=pal('4b3929 5a4530 654e30 795e38 90703e a68247 b58f52 c9a666')
P_PEDRA=pal('2a3037 3d4448 53585a 6b6d63 868671 a4a184 c4bf9b')
P_AZUL=pal('10203a 17324c 1f4a5e 2a6670 46898a 79b3a4 b6dcc0')
_F={}
def fl(nome,x,y,w,h):
    if nome not in _F:_F[nome]=folha('bosque-vento-arte.js',nome)
    a=_F[nome][y:y+h,x:x+w].copy();a[...,3]=np.where(a[...,3]>140,255,0);return recorta(a)
def arv(i): return fl('arvores',i*40 if False else (0,79,0,0)[i],0,79 if i<2 else 80,96) if i<2 else fl('extras',(0,80)[i-2],0,80,96)
def det(i,j=0): return fl('detalhes',i*32,j*32,32,32)
def gigante(w,h,seed,p,r0=30,inclina=0,raizes=5,galhos_=True):
    """tronco que atravessa a tela inteira: raízes grossas no pé, casca em fios, musgo do lado da luz"""
    r=random.Random(seed);o=vazio(w,h);cx=w//2
    for i in range(raizes):
        s=-1 if i%2 else 1;d=r0*(.55+1.25*(i+1)/raizes)*(.8+.4*r.random());z=.55+.45*r.random()
        tubo(o,[(cx+s*r0*.25,h-r0*2.0,r0*.40),(cx+s*r0*.72,h-r0*1.05*z,r0*.32),(cx+s*r0*1.02,h-r0*.52*z,r0*.24),(cx+s*(r0+d*.38),h-r0*.22,r0*.15),(cx+s*(r0+d*.75),h-r0*.09,r0*.08),(cx+s*(r0+d),h-1,1.4)],p,seed+i)
    tubo(o,[(cx,h-4,r0*1.12),(cx+1,h-r0*.8,r0*.98),(cx+3,h-r0*2,r0*.84),(cx+inclina*.4,h*.45,r0*.74),(cx+inclina,-6,r0*.68)],p,seed+20,casca=.62)
    if galhos_:
        for k in range(2):
            y=h*(.12+.22*r.random());s=1 if k else -1;galhos(o,cx+inclina*.7+s*r0*.5,y,(-.35 if s>0 else -2.8),54,r0*.26,p,seed+k*5,3)
    m=o[...,3]>0;n=fbm(w,h,16,30,seed+31,2);yy,xx=np.mgrid[0:h,0:w];esq=m&~np.roll(m,5,1);g=m&(n>.70)&(xx<cx+r0*.1)|esq&(n>.50);g=nd.median_filter(quebra(g,seed+35,7,11),3)&m;t=.12+.75*ruido(w,h,2.6,4.5,seed+33)-.25*(np.roll(g,-2,0)<g)+.3*(np.roll(g,2,0)<g);v=tinta(t,P_MATO[1:7],.25);o[g]=v[g]
    return o
def arvore(L,h,seed,p=P_COPA,tr=P_TRONCO,r0=11):
    """árvore adulta do bosque: tronco com raízes e copa larga nas cores da folha original"""
    r=random.Random(seed);w=L+40;o=vazio(w,h);cx=w//2;t=gigante(int(r0*9),int(h*.62),seed,tr,r0,r.uniform(-8,8),5,False);base(o,t,cx,h)
    for s in (-1,1): galhos(o,cx,h*.55,-1.57+s*.75,h*.26,r0*.5,tr,seed+s+3,1)
    P=[(cx,h*.27,L*.34,h*.17),(cx-L*.27,h*.38,L*.20,h*.12),(cx+L*.27,h*.37,L*.20,h*.12),(cx+L*.06,h*.47,L*.26,h*.08)]
    cola(o,massa(w,h,P,seed+9,p,(11,18),1.0),0,0);return o
def cogumelo(s,cor,p=None):
    c=pal(cor);h=int(16*s);w=int(18*s);o=vazio(w,h+2);yy,xx=np.mgrid[0:h+2,0:w].astype(float);cx=w/2-.5;m=np.abs(xx-cx)<(1.6*s)*(1+.5*yy/h);m&=yy>h*.4;o[m,:3]=pal('d9c9a4')[0];o[m&(xx>cx+.4*s),:3]=pal('a08a74')[0];o[m,3]=255
    d=((xx-cx)/(w/2-1))**2+((yy-h*.5)/(h*.5))**2;m=(d<1)&(yy<h*.55);t=.75-.35*(xx-cx)/(w/2)-.5*(yy/(h*.55))+.2;o[m,:3]=c[np.clip((t*len(c)).astype(int),0,len(c)-1)[m]];o[m,3]=255
    r=random.Random(int(s*10))
    for _ in range(int(4*s)):
        x=r.randrange(2,w-3);y=r.randrange(1,max(2,int(h*.45)))
        if m[y,x]and m[y,x+1]:o[y,x:x+2,:3]=pal('fff4d8')[0]
    return contorna(o,'1e1428')
def samambaia(w,h,seed,p):
    o=vazio(w,h);r=random.Random(seed)
    for k in range(9):
        a=-1.57+(k-4)*.30+(r.random()-.5)*.15;L=h*(.75+.25*r.random());x=w/2;y=h-1.
        for i in range(int(L)):
            t=i/L;a+=(.035 if a>-1.57 else -.035)*t*1.4;x+=math.cos(a);y+=math.sin(a);f=(1-t)*4+1
            for s in (-1,1):
                for j in range(int(f)):
                    X=int(x+s*j*abs(math.sin(a))+j*.3*math.cos(a));Y=int(y+j*.5+abs(math.cos(a))*s*j*.7)
                    if 0<=X<w and 0<=Y<h and i%2==0:o[Y,X,:3]=p[min(len(p)-1,int((.35+.55*(1-abs(t-.6))+(.1 if s<0 else -.1))*len(p)))];o[Y,X,3]=255
    return o
def copa_alta(w,seed,p,h=64,b=20):
    """copa pendente na beira de cima da tela, com cipós"""
    r=random.Random(seed);L=linha(w,170,seed,3,True);o=vazio(w,h)
    P=[(x,int(-22+b*4.6*max(0,L[x]-.28)),26,b*.8) for x in range(0,w,20)]
    d=vazio(w*2,h);x2=[(x+w*k,y-6,rx,ry) for x,y,rx,ry in P for k in (0,1)];cola(d,massa(w*2,h,x2,seed,p,(13,20),.8),0,0);o=d[:,w//2:w//2+w].copy()
    for _ in range(w//70):
        x=r.randrange(w);l=r.randrange(12,38);c=p[1]
        y0=np.where(o[:,x,3]>0)[0];y0=y0[-1] if len(y0) else 0
        for j in range(l):
            X=(x+int(math.sin(j*.18+x)*1.6))%w
            if y0+j<h:o[y0+j,X,:3]=c;o[y0+j,X,3]=255
            if j%5==2 and y0+j+1<h:o[y0+j:y0+j+2,(X+(1 if j%10>5 else -1))%w,:3]=p[min(4,len(p)-1)];o[y0+j:y0+j+2,(X+(1 if j%10>5 else -1))%w,3]=255
    return o
def fileira(w,h,seed,cor,f,n,r0,p=P_TRONCO_S,copa=P_COPA2,topo=70):
    """fila de troncos ao longe com a copa fechando em cima"""
    r=random.Random(seed);o=vazio(w,h)
    for i in range(n): q=r.uniform(*r0);a=gigante(int(q*7),h-r.randrange(0,8),seed+i,p,q,r.uniform(-14,14),4,False);cola(o,a,int((i+r.random()*.7)*w/n),h-a.shape[0],True)
    L=linha(w,150,seed+3,3,True);P=[(x+w*k,int(topo*(-.20+2.4*max(0,L[x]-.28))),30,topo*.34) for x in range(0,w,30) for k in (0,1)]
    P+=[(x,max(0,y-topo*.5),rx,ry) for x,y,rx,ry in P if y>topo*.5]
    m=massa(w*2,h,P,seed+5,copa,(16,26),.7)[:,w//2:w//2+w];cola(o,m,0,0);return nevoa(o,cor,f)
def moitas(w,h,seed,p,cor=None,f=0,n=12):
    r=random.Random(seed);d=vazio(w*2,h);P=[(int((k+r.random()*.6)*w/n),h-6,r.randrange(24,52),r.randrange(9,20)) for k in range(n)];d=massa(w*2,h,[(x+w*k,y,a,b) for x,y,a,b in P for k in (0,1)],seed,p,(10,17),.9)[:,w//2:w//2+w].copy();return nevoa(d,cor,f) if cor else d
def raiz_boca(c,lado,seed):
    """raízes gigantes que abraçam a descida, por cima da rocha e na frente de quem entra"""
    W=354;x=LARG-W if lado>0 else 0;H=HOR+CHAO;o=vazio(W,H);f=vazio(W,H);T=P_TRONCO
    tubo(o,[(300,-20,60),(286,HOR-150,54),(262,HOR-96,40),(214,HOR-84,24),(160,HOR-62,15),(126,HOR-20,10),(96,HOR+10,4)],T,seed,casca=.8)
    tubo(o,[(340,HOR-170,34),(330,HOR-100,26),(290,HOR-80,16),(246,HOR-70,9),(222,HOR-44,5),(216,HOR-22,2)],T,seed+1)
    tubo(o,[(262,HOR-130,20),(200,HOR-120,15),(130,HOR-84,11),(76,HOR-40,8),(40,HOR+8,3)],T,seed+2)
    tubo(f,[(354,HOR-60,30),(322,HOR-24,25),(300,HOR+34,19),(286,HOR+96,15),(258,HOR+150,11),(230,HOR+196,6)],T,seed+3,casca=.8)
    tubo(f,[(354,HOR+60,34),(330,HOR+120,26),(300,HOR+180,18),(262,HOR+222,8)],T,seed+4,casca=.8)
    for a,sd in ((o,1),(f,2)):
        m=a[...,3]>0;n=fbm(W,H,20,14,seed+sd,3);topo=m&~np.roll(m,6,0);g=topo&(n>.42);v=tinta(.3+.6*ruido(W,H,4,3,seed+7),P_MATO[1:],.3);a[g]=v[g]
    f=escuro(f,.6)
    if lado<0:o,f=vira(o),vira(f)
    cola(c.plano,o[:HOR+28],x,0);cola(c.chao,o[HOR:],x,0);ys,xs=np.where(f[...,3]>0);c.frente.append((recorta(f),int(x+xs.min()-MARGEM),int(ys.min()-HOR)))
VAO=dict(chao_=((132,18),(168,90),(214,206)))
def bosque1():
    c=Cena('bosque1','8fc46a','101c1e',1);A='a9cf72'
    c.camada('ceu',ceu(1024,300,'4f9a5e 63a95f 7db863 97c768 b2d674 cbe288 e2eda2 f2f6bf',5,.12,.6,1.1),.03,-292)
    c.camada('longe',fileira(1300,300,11,A,.74,11,(6,11),topo=210),.10,-292)
    c.camada('luz',raios(1300,250,3,'fbf8c0',9),.16,-250,0,.26)
    c.camada('meio',fileira(1500,300,21,'5e9a5e',.55,8,(11,17),topo=196),.24,-292)
    m=vazio(1500,56);cola(m,moitas(1500,56,31,P_COPA2,'6aa862',.42,13),0,0);c.camada('moitas1',m,.30,-50)
    m=fileira(1900,300,41,'2f6a4c',.36,6,(17,25),topo=186);cola(m,moitas(1900,60,45,P_COPA2,'2f6a4c',.22,14),0,246);c.camada('perto',m,.52,-292)
    c.chao,_=chao(LARG,CHAO,641,P_TERRA,pal('13302f 184641 1b5921 1f6b25 2c7f2a 439c23 5cae2e 7ac131'),tipo='terra',centro=86,meia=34,solta=18,tufos=.7)
    corte(c.chao,170,pal('1e1428 31203a 432334 5f3433 713446 8a5a40'),'101c1e',66)
    for x,al,s in ((500,250,9),(1330,190,10)): # riacho na beira do caminho
        l=lago(al*2,24,s,pal('0d2b4a 12456a 1d6684 2f8f98 5fbfa6 b8ecc0'));cola(c.plano,l,x-al+MARGEM,HOR-19)
    p=c.poe
    p(gigante(260,268,71,P_TRONCO,34,-10),-60,8);p(det(0),40,8) if False else None
    p(arvore(150,150,201),140,6);p(fl('detalhes',0,0,32,32),176,8);p(fl('detalhes',32,0,32,32),232,8);p(samambaia(44,26,3,P_MATO[1:]),284,8)
    p(fl('detalhes',96,0,32,32),392,9);p(cogumelo(1.2,'7a1f2c a8323a d6503f ef8a5a'),424,9);p(cogumelo(.8,'7a1f2c a8323a d6503f ef8a5a'),440,10)
    p(gigante(240,268,73,P_TRONCO,30,16),660,8);p(fl('detalhes',64,0,32,32),590,9);p(samambaia(50,30,5,P_MATO[1:]),724,9);p(fl('detalhes',0,0,32,32),754,8)
    p(arvore(170,160,203),880,6);p(fl('detalhes',32,0,32,32),985,8);p(cogumelo(1.5,'5a2a6a 8446a0 b56fd0 e3a8f0'),1022,9);p(cogumelo(1,'5a2a6a 8446a0 b56fd0 e3a8f0'),1044,10)
    # marco: o ídolo de pedra coberto de cipó
    p(peca('ruina2'),1130,8);p(peca('ruina3'),1080,8);p(peca('ruina4'),1178,9);p(samambaia(44,26,9,P_MATO[1:]),1212,9)
    p(arvore(120,136,205,r0=9),1260,6);p(fl('detalhes',96,0,32,32),1300,9);p(fl('detalhes',0,0,32,32),1440,8)
    p(gigante(270,268,79,P_TRONCO,38,-14),1540,8);p(fl('detalhes',64,0,32,32),1630,9);p(cogumelo(1.3,'7a1f2c a8323a d6503f ef8a5a'),1612,10)
    p(arvore(160,154,207),1745,6);p(samambaia(50,30,13,P_MATO[1:]),1780,9)
    fl_=[fl('detalhes',i*32,32,32,32) for i in range(4)];r=random.Random(9)
    for x in range(20,1840,38):
        if r.random()<.62:p(fl_[r.randrange(4)],x+r.randrange(-10,10),10+r.randrange(4),False)
    c.fecha(capim(LARG,22,612,P_MATO,1.5,(4,14)))
    c.rodape=rodape(1700,671,pal('0d1a22 10282c 143a30 1b5230 2f7434'),dens=2.2)
    c.alto=copa_alta(1700,681,pal('0f1626 122430 153638 1a4c3c 26683c 3f8a3c'))
    entrada(c,1,651,P_PEDRA,p_frente=ar_(P_PEDRA),p_dentro=pal('0c1218 111a1f 19242a 232f33 2f3a3a'),escuro_='0a1016',tam=28,musgo=P_MATO[2:],**VAO);raiz_boca(c,1,655)
    c.vida=dict(luzes=[],solta=dict(tipo='folha',n=16,cores=['#9ad927','#e4f52d','#57a727','#f2f6bf']))
    return c
def ar_(p): return (p*.62).astype(np.uint8)
def bosque2():
    c=Cena('bosque2','1b4a58','0a141c',2);A='3f8a86'
    c.camada('ceu',ceu(1024,300,'12283c 163648 1b4a58 226068 2f7a78 479688 6cb498 9ad0a8',15,.12,.6,1.1),.03,-292)
    c.camada('longe',fileira(1300,300,111,A,.72,10,(6,12),P_TRONCO_S,P_AZUL,210),.10,-292)
    c.camada('luz',raios(1300,250,13,'b6f0d0',7,-.5),.16,-250,0,.16)
    c.camada('meio',fileira(1500,300,121,'24606a',.55,8,(12,19),P_TRONCO_S,P_AZUL,196),.24,-292)
    c.camada('moitas1',moitas(1500,56,131,P_AZUL,'2a6a70',.36,13),.30,-50)
    c.camada('bruma1',bruma(1200,28,133,'7fc8b0',.6),.40,-30,3,.30)
    m=fileira(1900,300,141,'16384a',.36,6,(18,27),P_TRONCO_S,P_AZUL,186);cola(m,moitas(1900,60,145,P_AZUL,'16384a',.25,14),0,246);c.camada('perto',m,.52,-292)
    MT=pal('0f2632 13363c 17483f 1b5c42 2a7648 4a9450 78b45c b4d878')
    c.chao,_=chao(LARG,CHAO,741,pal('2b2433 3a2f3a 4a3b40 5c4a46 72604f 8a765a a28e68 bba87a'),MT,tipo='terra',centro=84,meia=32,solta=22,poucas=.34,tufos=.7)
    corte(c.chao,170,pal('17142a 231c38 33263f 47334a 5e4452 705660'),'0a141c',76)
    cola(c.plano,lago(460,26,19,pal('0b2038 0f3550 185470 2a8090 5fc0b0 c8f8d8')),1010+MARGEM,HOR-21)
    T2=pal('17142a 281c38 3b2742 523547 6b4650 855a56 a2755f c0946c dbb67e');CP2=pal('10152e 15223a 14343e 17483f 1b5c42 24704a 3a8a4e 5fa858 8cc468 b8dc7c');p=c.poe;az=lambda s:cogumelo(s,'14506a 1f86a0 45c4c8 a8f8e0')
    p(arvore(130,140,211,CP2,T2,10),285,6);p(peca('ruina35'),370,8);p(az(1.1),426,10);p(az(.8),444,11);p(samambaia(50,30,23,MT[2:]),470,9)
    # marco: a árvore oca, com luz dentro
    g=gigante(360,270,171,T2,52,-8,7);yy,xx=np.mgrid[0:270,0:360].astype(float);d=((xx-182)/21)**2+(np.maximum(0,214-yy)/34)**2+(np.maximum(0,yy-214)/52)**2;m=quebra((d<1)&(yy<266),7,7,16);b=nd.binary_dilation(m,iterations=5)&~m&(g[...,3]>0);g[b,:3]=T2[0];t=np.clip((yy-190)/76,0,1)*.9+(bay(270,360)-.5)*.16;v=tinta(t,pal('070d14 0a141c 0d1c26 122a34'),0);g[m]=v[m]
    p(g,640,10);p(az(1.7),700,11);p(az(1.0),726,12);p(az(1.3),574,11);p(az(.8),556,12)
    p(arvore(160,154,213,CP2,T2),826,6);p(fl('detalhes',64,0,32,32),868,9);p(peca('ruina1'),930,9);p(samambaia(46,28,29,MT[2:]),978,9)
    p(fl('detalhes',32,0,32,32),1030,8);p(az(1.2),1090,10);p(fl('detalhes',96,0,32,32),1330,9);p(az(.9),1440,11)
    # marco: o grande carvalho sobre a ruína
    p(gigante(250,268,175,T2,32,12),1400,8);p(peca('ruina0'),1560,10);p(peca('ruina37'),1650,9);p(peca('ruina38'),1700,10);p(az(1.5),1610,12)
    p(arvore(150,150,215,CP2,T2),1775,6);p(samambaia(50,30,33,MT[2:]),1830,9)
    p(gigante(300,268,179,T2,44,-20),1980,8)
    fl_=[fl('detalhes',i*32,32,32,32) for i in (1,3)];r=random.Random(19)
    for x in range(250,1900,46):
        if r.random()<.6:p(fl_[r.randrange(2)],x+r.randrange(-10,10),10+r.randrange(4),False)
    c.fecha(capim(LARG,22,712,MT,1.5,(4,14)))
    c.rodape=rodape(1700,771,pal('08121c 0c1e28 103034 16463c 226248'),dens=2.2)
    c.alto=copa_alta(1700,781,pal('0b1220 0f1e2c 123036 164640 1f6048 347e50'))
    PR=pal('1b2430 2b3742 3e4c52 566560 72816f 93a083 b6c09a')
    entrada(c,-1,751,PR,p_frente=ar_(PR),p_dentro=pal('0a1016 0e171d 162228 1f2d32 2a3a3c'),escuro_='080e14',tam=28,musgo=MT[2:],**VAO);raiz_boca(c,-1,755)
    entrada(c,1,757,PR,fechada=((60,10),(100,-10),(140,-22),(190,-30),(230,-52),(280,-66),(354,-74)),tam=26,musgo=MT[2:])
    base(c.plano,arvore(130,120,217,CP2,T2,9),2110+MARGEM,HOR-44);base(c.plano,samambaia(50,30,43,MT[2:]),2062+MARGEM,HOR-34)
    c.vida=dict(luzes=[[700,-14,34,'#45c4c8'],[574,-10,28,'#45c4c8'],[426,-8,26,'#45c4c8'],[1090,-8,26,'#45c4c8'],[1610,-10,30,'#45c4c8']],solta=dict(tipo='vagalume',n=22,cores=['#e4f58d','#a8f8e0','#c0e728']))
    return c
if __name__=='__main__': roda('bosque',[bosque1,bosque2],'Arte dos dois trechos do Bosque de Sylvaren, feita com as folhas do próprio bosque.')
