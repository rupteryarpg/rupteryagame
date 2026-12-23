# Bosque de Sylvaren, o Bosque mágico: mata fechada de troncos gigantes, luz verde-limão atravessando a copa.
# Árvores, moitas, pedras, troncos e flores são da folha do próprio bosque; as gigantes usam a paleta dela.
import sys
from vida import *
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
# ---------- peças que balançam ----------
AGUA=dict(p='0a1238 062258 003862 005672 067782 039974 16b897 46d3b5 8ae5ca c8f8e0'.split(),e=['f0fff6','8ae5ca'],v=[15,26],b='b7fbdf')
P_QUEDA=pal('06405e 0b6078 128490 2fae a8'.replace('2fae a8','2faea8')+' 6fd6c0 b4f2dc f4fff8')
def arvore2(L,h,seed,p=P_COPA,tr=P_TRONCO,r0=11):
    """a mesma árvore de `arvore`, em duas peças: tronco (fica parado) e copa (balança)"""
    r=random.Random(seed);w=L+40;o=vazio(w,h);cx=w//2;t=gigante(int(r0*9),int(h*.62),seed,tr,r0,r.uniform(-8,8),5,False);base(o,t,cx,h)
    for s in (-1,1): galhos(o,cx,h*.55,-1.57+s*.75,h*.26,r0*.5,tr,seed+s+3,1)
    P=[(cx,h*.27,L*.34,h*.17),(cx-L*.27,h*.38,L*.20,h*.12),(cx+L*.27,h*.37,L*.20,h*.12),(cx+L*.06,h*.47,L*.26,h*.08)]
    c=massa(w,h,P,seed+9,p,(11,18),1.0);ys=np.where(c[...,3].any(1))[0];return o,c[:ys.max()+1]
def fileira2(w,h,seed,cor,f,n,r0,p=P_TRONCO_S,copa=P_COPA2,topo=70):
    """fila de troncos ao longe: troncos numa imagem, copa (que balança) em outra"""
    r=random.Random(seed);o=vazio(w,h)
    for i in range(n): q=r.uniform(*r0);a=gigante(int(q*7),h-r.randrange(0,8),seed+i,p,q,r.uniform(-14,14),4,False);cola(o,a,int((i+r.random()*.7)*w/n),h-a.shape[0],True)
    L=linha(w,150,seed+3,3,True);P=[(x+w*k,int(topo*(-.20+2.4*max(0,L[x]-.28))),30,topo*.34) for x in range(0,w,30) for k in (0,1)]
    P+=[(x,max(0,y-topo*.5),rx,ry) for x,y,rx,ry in P if y>topo*.5]
    m=massa(w*2,h,P,seed+5,copa,(16,26),.7)[:,w//2:w//2+w];ys=np.where(m[...,3].any(1))[0];return nevoa(o,cor,f),nevoa(m[:ys.max()+3],cor,f)
def copa_solta(w,seed,p,h=64,b=20):
    """copa do primeiro plano sem os cipós (eles são peças à parte)"""
    L=linha(w,170,seed,3,True);P=[(x,int(-22+b*4.6*max(0,L[x]-.28)),26,b*.8) for x in range(0,w,20)]
    d=massa(w*2,h,[(x+w*k,y-6,rx,ry) for x,y,rx,ry in P for k in (0,1)],seed,p,(13,20),.8)[:,w//2:w//2+w].copy();return d
def cipos_da_copa(c,copa,f,seed,p,n,h=(18,46)):
    """cipós pendurados na beira de baixo da copa do primeiro plano"""
    g=c.grupo(f,copa.shape[1],True,alto=1);r=random.Random(seed);L=[cipo(r.randrange(*h),seed+i,p,.4) for i in range(5)]
    for _ in range(n):
        x=r.randrange(copa.shape[1]);ys=np.where(copa[:,x,3]>0)[0]
        if len(ys):a=L[r.randrange(5)];g.pendura(a,x,int(ys[-1])-3,penduro(a,3.2,4,0))
def tronco_caido(w,h,seed,p,musgo):
    """tronco deitado que fecha o caminho, com o corte à mostra e raízes na outra ponta"""
    o=vazio(w,h);r=random.Random(seed)
    for k in range(5):a=-.9+k*.45;tubo(o,[(w-30,h-24,9),(w-14,h-24+16*math.sin(a),5),(w-4,h-24+27*math.sin(a),1.5)],p,seed+k)
    tubo(o,[(16,h-20,17),(w*.5,h-22,18),(w-24,h-24,17)],p,seed+9,casca=.7);yy,xx=np.mgrid[0:h,0:w].astype(float);d=np.hypot((xx-15)/10.,(yy-h+20)/17.);m=d<1;an=.35+.3*np.sin(d*17)+.25*(1-d);o[m]=tinta(an,p[3:],.15)[m];b=m&(d>.88);o[b,:3]=p[1]
    z=(o[...,3]>0)&~m;t_=z&~np.roll(z,5,0);g=nd.median_filter(quebra(t_&(fbm(w,h,16,9,seed+3,2)>.40),seed+4,3,9),3)&z;o[g]=tinta(.35+.6*ruido(w,h,3,3,seed+5),musgo,.25)[g];return o
def passagem(c,lado,g,mo,p_placa,p_musgo,flor):
    """o caminho segue para o trecho vizinho: dois arbustos, a placa e flores. As mesmas medidas nas duas pontas"""
    X=ponta(lado);pl=placa(61,p_placa,p_musgo);pl=pl if lado>0 else vira(pl);pf=raiz(mo,1.3,2,7,.85,.1)
    g.poe(mo,X(1958),8,pf);g.poe(pl,X(2010),9);c.sombra(pl,X(2010),9);g.poe(mo,X(2062),7,pf);g.poe(flor,X(1984),11,raiz(flor,2,3,4,1));g.poe(flor,X(2036),12,raiz(flor,2,3,4,1))
    b=mo[:22];g.poe(b,X(1990),176,raiz(b,1.2,2,7,.95,.1));g.poe(flor,X(2018),177,raiz(flor,2,3,4,1));g.poe(b,X(2098),177,raiz(b,1.2,2,7,.95,.1))
def bosque1():
    c=Palco('bosque1','8fc46a','101c1e');A='a9cf72';c.vaos=[336,1072,1712]
    c.camada('ceu',ceu(1024,300,'4f9a5e 63a95f 7db863 97c768 b2d674 cbe288 e2eda2 f2f6bf',5,.12,.6,1.1),.03,-292)
    t,m=fileira2(1024,300,11,A,.74,9,(6,11),topo=210);c.camada('longe',t,.10,-292);c.faixa('copa1',m,.10,-292,[172,262,1.4,2,14],64)
    c.camada('luz',raios(1024,250,3,'fbf8c0',7),.16,-250,0,.30,.55,5)
    t,m=fileira2(1024,300,21,'5e9a5e',.55,6,(11,17),topo=196);c.camada('meio',t,.24,-292);c.faixa('copa2',m,.24,-292,[170,250,1.8,2,13],64)
    m=moitas(1024,56,31,P_COPA2,'6aa862',.42,9);c.faixa('moitas1',m,.30,-50,[52,8,1.6,2,10],32)
    t,m=fileira2(1408,300,41,'2f6a4c',.36,5,(17,25),topo=186);c.camada('perto',t,.52,-292);c.faixa('copa3',m,.52,-292,[166,240,2.2,3,12],32)
    m=moitas(1408,60,45,P_COPA2,'2f6a4c',.22,11);c.faixa('moitas2',m,.52,-46,[56,8,2,2,10],32)
    # chão, com BARRA linhas a mais em cima para a nossa margem do rio e os morros
    PM=pal('13302f 184641 1b5921 1f6b25 2c7f2a 439c23 5cae2e 7ac131')
    c.terra,_=chao(LARG,CHAO+BARRA,641,P_TERRA,PM,tipo='terra',centro=88+BARRA,meia=34,solta=18,tufos=.7,fixa=PASSA(1,86,36))
    corte(c.terra,170+BARRA,pal('1e1428 31203a 432334 5f3433 713446 8a5a40'),'101c1e',66)
    # o rio de Sylvaren: nasce na cascata do rochedo, passa por trás de dois morros e segue para o trecho vizinho
    rio=Rio([(440,-29),(468,-32),(590,-37),(740,-34),(900,-41),(1060,-38),(1200,-34),(1360,-39),(1520,-45),(1690,-40),(1850,-37),(2000,-40),(2192,-42)],
            [(440,-28),(462,-16),(494,0),(558,7),(680,1),(820,-4),(960,-7),(1200,-4),(1330,1),(1480,5),(1600,-2),(1790,-5),(1960,-3),(2192,-5)],1701,morros=[(1075,86,-46),(1700,86,-47)])
    lon,y0=beira_longe(rio.W,rio.yt,1711,pal('2a1a2a 432334 5f3433 7a4a35 90703e a68247 c9a666'),PM,alt=(6,12),campo=13,raizes=P_TRONCO,pontas=(46,0))
    xi=rio.xa+MARGEM;atras=vazio(LARG,HOR+28)
    # do outro lado: as árvores, moitas e pedras da folha do próprio Sylvaren
    g=c.grupo();r=random.Random(17);vv=[arv(i) for i in range(4)];mo=fl('detalhes',0,0,32,32);pe=fl('detalhes',32,0,32,32);to=fl('detalhes',64,0,32,32)
    def longe_(a,x,d=5,perfil=None):
        y=int(rio.yt[int(x)-rio.xa]-9-d);g.poe(a,x,y,perfil);base(atras,a,x+MARGEM,HOR+y)
    for x,i in ((660,1),(850,3),(945,0),(1200,2),(1330,3),(1465,1),(1580,0),(1828,3),(1935,0),(2050,2),(2150,1)):longe_(vv[i],x,6+i%2*2,raiz(vv[i],2.4,4,9,.74,.05))
    for x,a in ((622,mo),(720,pe),(800,mo),(905,mo),(1170,to),(1255,pe),(1290,mo),(1410,mo),(1525,mo),(1795,to),(1885,mo),(1990,mo),(2100,pe)):longe_(a,x,3,raiz(a,1.2,2,7,.8,.1) if a is mo else None)
    c.fixo('margem',lon,rio.xa,y0);cola(atras,lon,xi,HOR+y0)
    # rochedo da nascente
    PE=pal('1d2630 2a3640 3d4a4e 56635c 74806a 98a07e bcbf96');pen=penhasco(178,112,1731,PE,P_MATO[2:],(92,40,24),15);base(atras,pen,522+MARGEM,HOR-24);c.fixo('rochedo',pen,522-pen.shape[1]//2,-24-pen.shape[0])
    g=c.grupo();cv=[cipo(h,s,P_COPA[2:9],.5) for h,s in ((30,3),(22,5),(38,8))]
    for x,y,i in ((468,-92,0),(484,-104,1),(490,-108,2),(564,-104,2),(576,-98,0),(588,-84,1)):g.pendura(cv[i],x,y,penduro(cv[i],2.6,4,0))
    q=queda(34,24+pen.shape[0]-labio(pen,525-522+pen.shape[1]//2)-17-10,1741,P_QUEDA,8);nq=q.shape[1]//8;base(atras,q[:,:nq],525+MARGEM,HOR-17)
    for x,y,rx in ((474,-12,9),(580,-20,7),(596,-6,8),(692,-22,6),(812,-14,7),(900,-24,8),(926,-14,9),(1222,-22,7),(1398,-28,6),(1508,-12,8),(1588,-26,6),(1836,-20,8),(1905,-28,6),(2042,-14,9),(2092,-26,7)):rio.pedra(x,y,rx)
    rio.queda(525,40,-21);rio.sombras+=[(740,34,1.0),(1530,38,1.0),(1880,40,.6)];rio.calmo+=[(1480,120,.45),(860,80,.35),(1940,110,.4)]
    rio.mapa(atras,0,AGUA,ceu_=pal('d2e68c a9cf72 74b37c 3a8a86 12607c 0a4470'),mistura='06305c',m_f=.38);c.mapas.append(rio.p);c.op('a',len(c.mapas)-1)
    # cascata, pedras no leito e nenúfares
    c.quadros([(q,8,525,-17,11)]);c.op('v',[[516,-22,26,5,'#d8f4ea',5,9,3],[538,-22,30,5,'#d8f4ea',5,8,3]])
    pedras_do_rio(c,rio,PE,P_MATO[3:])
    NN=pal('123a34 1b5c34 2f8a3c 57b03a 8fd44a c4ee6a');FN=pal('fff2a8 e070a8 f8a8cc ffe4f0')
    nenufares(c,rio,[nenufar(3,NN,None,12),nenufar(5,NN,FN,14),nenufar(9,NN,None,9)],23,20,[(1390,1560),(1390,1560),(820,890),(1870,2010)])
    # nossa margem: o chão termina na curva do rio, com seixos e mato caindo na água
    yb,cr=nossa_margem(c,[rio],1751);c.fixo('chao',c.terra,-MARGEM,-BARRA)
    PJ=pal('123a2c 1b5921 2f8a34 57a727 8fcf36 c8ee6a');TB=pal('4a2a1e 8a4f2c');jj=[junco(20+i*3,40+i,PJ,TB,6+i%3) for i in range(5)];tu=[junco(9+i*2,70+i,P_MATO[2:],None,6,14) for i in range(4)];g=c.grupo();crista(c,g,yb,cr,tu[:3],1757)
    r=random.Random(29)
    for k in range(40):
        x=r.choice((r.randrange(560,960),r.randrange(1200,1580),r.randrange(1200,1580),r.randrange(1815,2180)));a=jj[r.randrange(5)]
        if 715<x<775 or 1490<x<1575 or not rio.yb[x-rio.xa]>rio.yt[x-rio.xa]+14:continue
        g.poe(a,x,int(yb[x+MARGEM])+4,raiz(a,3,4,5,1))
    p=c.poe;cp_=[];VM='7a1f2c a8323a d6503f ef8a5a';RX='5a2a6a 8446a0 b56fd0 e3a8f0'
    def arv2(L,h,s,x,dy,**k):
        t,cp=arvore2(L,h,s,**k);p(t,x,dy);cp_.append((cp,x,dy-(h-cp.shape[0])))
    p(gigante(260,268,71,P_TRONCO,34,-10),-60,8);arv2(150,150,201,140,6);p(gigante(240,268,73,P_TRONCO,30,16),744,8);arv2(170,160,203,892,6)
    p(fl('detalhes',32,0,32,32),226,8);p(fl('detalhes',96,0,32,32),632,9);p(cogumelo(1.2,VM),668,9);p(cogumelo(.8,VM),685,10)
    p(fl('detalhes',64,0,32,32),808,9);p(fl('detalhes',32,0,32,32),966,8);p(cogumelo(1.5,RX),1172,9);p(cogumelo(1,RX),1193,10)
    # marco: o ídolo de pedra coberto de cipó
    p(peca('ruina2'),1262,8);p(peca('ruina3'),1212,8);p(peca('ruina4'),1310,9)
    arv2(120,136,205,1402,6,r0=9);p(fl('detalhes',96,0,32,32),1366,9);p(gigante(270,268,79,P_TRONCO,38,-14),1532,8);p(fl('detalhes',64,0,32,32),1604,9);p(cogumelo(1.3,VM),1584,10);arv2(160,154,207,1878,6);arv2(130,140,209,2150,5,r0=10)
    c.fecha();c.im['plano']=c.plano;c.op('i','plano',-MARGEM,-HOR);pl=c.grupo()
    for cp,x,y in cp_:pl.poe(cp,x,y,[int(cp.shape[0]*.98),int(cp.shape[0]*.15),3,4,9])
    # na frente do plano: samambaia, moita e flor, cada uma com o seu balanço
    g=c.grupo();sa=[samambaia(44+6*i,26+3*i,s,P_MATO[1:]) for i,s in enumerate((3,5,9))];fl_=[fl('detalhes',i*32,32,32,32) for i in range(4)];r=random.Random(9)
    for x,i in ((250,0),(600,1),(842,1),(1340,2),(1452,0),(1806,1)):g.poe(sa[i],x,9,raiz(sa[i],2.4,4,6,1))
    for x in (176,862,1470,1842):g.poe(mo,x,8,raiz(mo,1.3,2,7,.85,.1))
    for x in range(-130,2190,34):
        if r.random()<.66 and not 1925<x<2090:a=fl_[r.randrange(4)];g.poe(a,x+r.randrange(-10,10),10+r.randrange(4),raiz(a,2,3,4,1))
    passagem(c,1,g,mo,P_TRONCO,P_MATO[2:],fl_[0])
    # tufos soltos no chão, nas beiras do caminho
    r=random.Random(31)
    for k in range(74):
        x=r.randrange(-120,2180);y=r.choice((r.randrange(14,42),r.randrange(132,168)));a=tu[r.randrange(4)] if r.random()<.7 else fl_[r.randrange(4)];g.poe(a,x,y,raiz(a,2,3,4,1))
    cap,a=segue(capim(LARG,18,612,P_MATO,1.5,(4,13)),np.clip(yb,-6,6)*.8);c.faixa('capim',cap,1,a-10,[cap.shape[0]-1,0,2.4,3,5],32,0,-MARGEM)
    # frente
    c.camada('rodape',rodape(1700,671,pal('0d1a22 10282c 143a30 1b5230 2f7434'),dens=2.2),1.2,142,frente=True)
    alto=copa_solta(1408,681,pal('0f1626 122430 153638 1a4c3c 26683c 3f8a3c'));c.faixa('alto',alto,1.15,None,[0,46,3,4,12],32,frente=True);cipos_da_copa(c,alto,1.15,691,pal('0f1626 153638 1a4c3c 26683c 3f8a3c 63b045'),22)
    c.manchas(4,164,'e6ec7a',.13,1.5,41,64,.55)
    c.solta('folha',15,[['57a727','c0e728'],['9ad927','e4f52d'],['c18321','ffdf44'],['389137','9ad927']],-40,150);c.solta('poeira',12,['f2f6bf','ffffe0'],-104,20);c.solta('borboleta',4,[['f8e070','5a3a1e'],['f49ac0','4a2038'],['9ad8f8','1e3a5a']],-26,60)
    c.op('e','peixe',7,8,['#2f6a8a','#e8f4d8','#dffcf4'],0)
    c.sons=[['queda',525,270,.9],['rio',730,280,.5],['rio',900,200,.5],['rio',1300,240,.5],['rio',1500,240,.45],['rio',1980,330,.5],['vento',1024,1400,.35]]
    return c
def orelhas(o,L,cor='0e3a50 14506a 1f86a0 45c4c8 a8f8e0'):
    """cogumelos de prateleira presos na casca, com o chapéu dos que crescem no chão e sombra embaixo. L=[(x,y,larg)]"""
    p=pal(cor)
    for x,y,w in L:
        h=int(w*.52);yy,xx=np.mgrid[0:h+3,0:w].astype(float);cx=(w-1)/2;m=((xx-cx)/(w/2))**2+((yy-h)/h)**2<=1.02;m&=yy<=h;a=vazio(w,h+3);t=.86-.34*(xx-cx)/(w/2)-.30*(yy/h);a[m]=tinta(t,p[1:],.15)[m];z=m&(yy>=h);a[z,:3]=p[4];z=(yy==h+1)&(np.abs(xx-cx)<w*.32);a[z,:3]=p[0];a[z,3]=255
        s=o[y+h:y+h+6,x-w//2+1:x+w//2];k=s[...,3]>0;s[k,:3]=(s[k,:3]*.55).astype(np.uint8);cola(o,contorna(a,'0a1c28'),x-w//2-1,y-1)
def bosque2():
    c=Palco('bosque2','1b4a58','0a141c');A='3f8a86';c.vaos=[336,976,1712]
    c.camada('ceu',ceu(1024,300,'12283c 163648 1b4a58 226068 2f7a78 479688 6cb498 9ad0a8',15,.12,.6,1.1),.03,-292)
    t,m=fileira2(1024,300,111,A,.72,8,(6,12),P_TRONCO_S,P_AZUL,210);c.camada('longe',t,.10,-292);c.faixa('copa1',m,.10,-292,[172,262,1.4,2,14],64)
    c.camada('luz',raios(1024,250,13,'b6f0d0',6,-.5),.16,-250,0,.20,.6,6)
    t,m=fileira2(1024,300,121,'24606a',.55,6,(12,19),P_TRONCO_S,P_AZUL,196);c.camada('meio',t,.24,-292);c.faixa('copa2',m,.24,-292,[170,250,1.8,2,13],64)
    c.faixa('moitas1',moitas(1024,56,131,P_AZUL,'2a6a70',.36,9),.30,-50,[52,8,1.6,2,10],32);c.nevoa(.4,-46,40,'8fd8c4',.30,5,13)
    t,m=fileira2(1408,300,141,'16384a',.36,5,(18,27),P_TRONCO_S,P_AZUL,186);c.camada('perto',t,.52,-292);c.faixa('copa3',m,.52,-292,[166,240,2.2,3,12],32);c.faixa('moitas2',moitas(1408,60,145,P_AZUL,'16384a',.25,11),.52,-46,[56,8,2,2,10],32)
    MT=pal('0f2632 13363c 17483f 1b5c42 2a7648 4a9450 78b45c b4d878');T2=pal('17142a 281c38 3b2742 523547 6b4650 855a56 a2755f c0946c dbb67e');CP2=pal('10152e 15223a 14343e 17483f 1b5c42 24704a 3a8a4e 5fa858 8cc468 b8dc7c')
    SX=pal('2a2a3a 45404a 6a5c5c 8a7a70 b09c84 d0c098');PR=pal('1b2430 2b3742 3e4c52 566560 72816f 93a083 b6c09a');az=lambda s:cogumelo(s,'14506a 1f86a0 45c4c8 a8f8e0')
    c.terra,_=chao(LARG,CHAO+BARRA,741,pal('2b2433 3a2f3a 4a3b40 5c4a46 72604f 8a765a a28e68 bba87a'),MT,tipo='terra',centro=86+BARRA,meia=32,solta=22,poucas=.34,tufos=.7,fixa=PASSA(-1,86,36)+FIM(86))
    corte(c.terra,170+BARRA,pal('17142a 231c38 33263f 47334a 5e4452 705660'),'0a141c',76)
    AG=dict(p='081026 0a1c34 0e2f4a 13455e 1b5f74 28808c 3fa8a4 72d4c2 b0f2dc e4fff2'.split(),e=['e4fff2','8fe4d0'],v=[12,21],b='c8fff0')
    # o mesmo rio chega do trecho vizinho, passa por três morros e some debaixo da encosta do fim
    rio=Rio([(-144,-41),(40,-37),(240,-38),(480,-36),(640,-40),(830,-37),(1010,-39),(1180,-40),(1330,-42),(1480,-38),(1610,-43),(1790,-41),(1940,-37),(2192,-40)],[(-144,-5),(40,-4),(200,-2),(450,3),(600,1),(780,-5),(1000,-4),(1160,1),(1300,-3),(1460,-5),(1600,2),(1800,-1),(1930,-4),(2192,-5)],2711,morros=[(335,86,-46),(985,86,-46),(1700,86,-48)])
    atras=vazio(LARG,HOR+28);g=c.grupo();mo=troca(fl('detalhes',0,0,32,32),CP2,.05,.95);sa=[samambaia(44+6*i,26+3*i,s,MT[2:]) for i,s in enumerate((23,29,33))];vv=[troca(arv(i),CP2,.02,1) for i in range(4)];brilho=[]
    def longe_(a,x,d=5,perfil=None):
        y=int(rio.yt[int(x)-rio.xa]-9-d);g.poe(a,x,y,perfil);base(atras,a,x+MARGEM,HOR+y);return y
    for x,i in ((-70,0),(50,2),(205,3),(462,2),(600,0),(848,3),(1300,0),(1470,2),(1582,3),(1820,1),(1925,0),(2150,3)):longe_(vv[i],x,6+i%2*2,raiz(vv[i],2.4,4,9,.74,.05))
    for x,e in ((130,1.0),(430,1.2),(556,.9),(842,.8),(872,1.1),(1275,1.0),(1402,1.3),(1428,.9),(1535,1.4),(1795,1.0),(1868,1.2)):brilho.append([x,longe_(az(e),x,3)-int(12*e),int(18+8*e),'#45c4c8'])
    for x in (-10,170,416,534,640,900,1072,1258,1380,1500,1784,1890,1990):longe_(mo,x,3,raiz(mo,1.2,2,7,.8,.1))
    lon,y0=beira_longe(rio.W,rio.yt,2731,pal('1a1428 2b2038 40304a 5a4654 7a6462 988472 b4a484'),MT,SX,alt=(6,12),campo=13,raizes=T2,pontas=0);c.fixo('margem',lon,rio.xa,y0);cola(atras,lon,rio.xa+MARGEM,HOR+y0)
    # o córrego que desce em dois degraus de pedra e entra no rio
    pd=penhasco(176,92,2741,PR,MT[2:],(92,40,30),14);base(atras,pd,1168+MARGEM,HOR-22);c.fixo('degraus',pd,1168-pd.shape[1]//2,-22-pd.shape[0]);QA=pal('0e3a50 165a70 20808c 3aa8a8 7ad8c8 b8f4e0 f0fff8')
    q1=queda(22,22+pd.shape[0]-labio(pd,1170-1168+pd.shape[1]//2,8)-41-10,2751,QA,8,topo=4,fios=(2.4,20),espuma=.55);q2=queda(44,26,2753,QA,8,topo=4,fios=(2.6,20),espuma=.62);la=rocha(silhueta(66,12,lambda u:.55+.35*math.sin(math.pi*u),7,2,9),2755,PR,10,musgo=MT[3:]);base(atras,q2[:,:q2.shape[1]//8],1172+MARGEM,HOR-15)
    c.quadros([(q1,8,1170,-41,11)]);c.fixo('laje',la,1172-33,-52);c.quadros([(q2,8,1172,-15,11,3)]);cv=[cipo(h_,s,CP2[2:9],.5) for h_,s in ((24,3),(17,5),(30,8))];g=c.grupo()
    for x,y,i in ((1122,-88,0),(1134,-94,2),(1206,-96,1),(1218,-90,0),(1230,-80,1)):g.pendura(cv[i],x,y,penduro(cv[i],2.4,4,0))
    ru=peca('ruina35');base(atras,ru,512+MARGEM,HOR-13)
    for x,y,rx,*ry in ((-60,-24,7),(96,-14,8),(150,-26,6),(470,-22,7),(566,-12,8),(620,-26,6),(850,-14,8),(872,-24,6),(1120,-10,8),(1222,-12,9),(1240,-26,6),(1352,-14,7),(1540,-12,8),(1586,-26,6),(1850,-14,8),(1912,-24,7),(478,-13,9,2.2,.62),(504,-9,8,2,.62),(530,-11,9,2.2,.62),(552,-15,7,2,.6)):rio.pedra(x,y,rx,*ry)
    rio.queda(1172,46,-19,.9);rio.sombras+=[(740,70,1.0),(1416,42,1.0)];rio.calmo+=[(512,170,.4),(1500,110,.45),(80,120,.35)]
    rio.mapa(atras,0,AG,ceu_=pal('9ad0a8 5aa698 37808a 1f5a70 123c58 0c2440'),mistura='0a2038',m_f=.40,fundo=1.2);c.mapas.append(rio.p);c.op('a',0);c.op('v',[[1160,-22,20,4,'#c8f4e4',4,7,3],[1184,-22,22,4,'#c8f4e4',4,8,3]])
    class LV:pedras=[q for q in rio.pedras if q[4]==1]
    pedras_do_rio(c,LV,PR,MT[3:]);c.quadros([(q2,8,1172,-15,11,3)]) # a fervura da queda passa por cima da água
    c.fixo('ruina',ru,512-ru.shape[1]//2,-10-ru.shape[0])
    NN=pal('102c38 164a44 24704e 429a58 78c468 b8e888');FN=pal('fff2b8 7a6ad0 a8a0f0 e0dcff');nenufares(c,rio,[nenufar(3,NN,None,12),nenufar(5,NN,FN,14),nenufar(9,NN,None,9)],2761,26,[(1450,1590),(1450,1590),(560,640),(20,180),(1810,1900)])
    yb,cr=nossa_margem(c,[rio],2771,SX);c.fixo('chao',c.terra,-MARGEM,-BARRA)
    PJ=pal('10302e 1b5c42 2f8a4e 5fb060 9ad47a d0f0a0');TB=pal('3a2430 7a5040');jj=[junco(20+i*3,140+i,PJ,TB,6+i%3) for i in range(5)];tu=[junco(9+i*2,170+i,MT[2:],None,6,14) for i in range(4)];g=c.grupo();crista(c,g,yb,cr,tu[:3],2777);r=random.Random(29)
    for k in range(48):
        x=r.choice((r.randrange(-140,220),r.randrange(455,620),r.randrange(820,880),r.randrange(1100,1590),r.randrange(1100,1590),r.randrange(1815,1980)));a=jj[r.randrange(5)]
        if not 1365<x<1465 and rio.yb[x-rio.xa]>rio.yt[x-rio.xa]+14:g.poe(a,x,int(yb[x+MARGEM])+4,raiz(a,3,4,5,1))
    p=c.poe;cp_=[]
    def arv2(L,h,s,x,dy,**k):
        t,cp=arvore2(L,h,s,CP2,T2,**k);p(t,x,dy);cp_.append((cp,x,dy-(h-cp.shape[0])))
    arv2(130,140,219,-104,5,r0=10);arv2(130,140,211,168,6,r0=10)
    # marco: a árvore mais velha do bosque, de tronco inteiro, com cogumelos acesos subindo pela casca
    ga=gigante(360,270,171,T2,52,-8,7);OR=[(150,204,19),(163,196,12),(147,178,13),(216,222,14),(223,206,21),(210,199,12),(219,178,14),(166,232,11),(158,226,16)];orelhas(ga,OR);p(ga,742,7)
    for x,y,w in OR:brilho.append([742-180+x,7-270+y+2,int(10+w*.8),'#45c4c8'])
    for x,e in ((816,1.7),(842,1.0),(668,1.3),(650,.8),(1098,1.2),(1475,.9),(1612,1.3)):p(az(e),x,11);brilho.append([x,11-int(12*e),int(18+9*e),'#45c4c8'])
    p(fl('detalhes',64,0,32,32),890,9);p(fl('detalhes',32,0,32,32),1086,8);p(fl('detalhes',96,0,32,32),1346,9)
    # marco: o grande carvalho e a árvore sobre a ruína
    p(gigante(250,268,175,T2,32,12),1416,8);p(peca('ruina37'),1258,9);p(peca('ruina38'),1304,10);arv2(150,150,215,1880,6);p(gigante(300,268,179,T2,44,-20),2060,8)
    c.fecha();c.im['plano']=c.plano;c.op('i','plano',-MARGEM,-HOR);pl=c.grupo()
    for cp,x,y in cp_:pl.poe(cp,x,y,[int(cp.shape[0]*.98),int(cp.shape[0]*.15),3,4,9])
    ru0=peca('ruina0');pl.poe(ru0,1550,10,[54,6,1.7,3,8]);c.sombra(ru0,1550,10)
    g=c.grupo();fl_=[fl('detalhes',i*32,32,32,32) for i in (1,3)];r=random.Random(19)
    for x,i in ((236,0),(870,1),(1130,2),(1360,0),(1490,1),(1835,2)):g.poe(sa[i],x,9,raiz(sa[i],2.4,4,6,1))
    for x in (452,1236,1796):g.poe(mo,x,8,raiz(mo,1.3,2,7,.85,.1))
    for x in range(-130,1880,40):
        if r.random()<.62 and not -40<x<130:a=fl_[r.randrange(2)];g.poe(a,x+r.randrange(-10,10),10+r.randrange(4),raiz(a,2,3,4,1))
    passagem(c,-1,g,mo,T2,MT[2:],fl_[0])
    tr=tronco_caido(150,58,2791,T2,MT[2:]);B=[(tr,2150,96,None)];r=random.Random(43) # fim do mapa: moitas fechadas e o tronco caído
    for y in range(14,176,11):
        for x in (2088+r.randrange(0,26),2136+r.randrange(0,40)):a=mo if r.random()<.66 else sa[r.randrange(3)];B.append((a,x+(18 if 60<y<104 else 0),y+r.randrange(0,7),raiz(a,1.4,2,7,.88,.1)))
    barreira(c,g,B)
    for k in range(70):x=r.randrange(-120,1880);y=r.choice((r.randrange(14,42),r.randrange(132,168)));a=tu[r.randrange(4)] if r.random()<.75 else fl_[r.randrange(2)];g.poe(a,x,y,raiz(a,2,3,4,1))
    cap,a=segue(capim(LARG,18,712,MT,1.5,(4,13)),np.clip(yb,-6,6)*.8);c.faixa('capim',cap,1,a-10,[cap.shape[0]-1,0,2.4,3,5],32,0,-MARGEM)
    c.op('e','olhos',13,'#e8f58d',640,-58,3.6);c.op('l',brilho)
    c.camada('rodape',rodape(1700,771,pal('08121c 0c1e28 103034 16463c 226248'),dens=2.2),1.2,142,frente=True)
    alto=copa_solta(1408,781,pal('0b1220 0f1e2c 123036 164640 1f6048 347e50'));c.faixa('alto',alto,1.15,None,[0,46,3,4,12],32,frente=True);cipos_da_copa(c,alto,1.15,791,pal('0b1220 123036 164640 1f6048 347e50 5a9a60'),26)
    c.nevoa(1.12,60,96,'8fd8c4',.13,9,17,frente=True);c.nevoa(1.0,-34,46,'a8e8d0',.16,-6,19,frente=True)
    c.manchas(4,164,'9adcc0',.10,1.2,43,64,.56);c.solta('vagalume',30,[['c8e85a','fbff9a'],['5fe0c4','d8fff4'],['b8e040','f4ff8a']],-86,140);c.solta('folha',5,[['1b5c42','5fa858'],['24704a','8cc468']],-30,150)
    c.op('e','peixe',9,8,['#1d5068','#c8f0e0','#dffcf4'],0)
    c.sons=[['queda',1172,220,.55],['rio',60,330,.5],['rio',530,200,.4],['rio',830,160,.35],['rio',1330,240,.45],['rio',1530,200,.45],['rio',1870,220,.4],['vento',1024,1400,.35]]
    return c
if __name__=='__main__': roda_vivo('bosque',[bosque1,bosque2],'Arte dos dois trechos do Bosque de Sylvaren, feita com as folhas do próprio bosque.')
