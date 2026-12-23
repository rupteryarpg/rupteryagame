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
def ar_(p): return (p*.62).astype(np.uint8)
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
def segue(tira_,curva,margem=0):
    """desloca cada coluna de uma tira pela curva (y) dada"""
    h,w=tira_.shape[:2];d=np.round(curva).astype(int);a=int(d.min());H=h+int(d.max())-a;o=vazio(w,H)
    for x in range(w):o[d[x]-a:d[x]-a+h,x]=tira_[:,x]
    return o,a
def penhasco(w,h,seed,p,musgo,boca,tam=15):
    """rochedo por onde a cascata desce: mais alto dos lados, com o lábio baixo no meio. boca=(centro, largura, y do lábio)"""
    c,l,y=boca
    def f(u):
        x=u*w;a=math.sin(math.pi*min(1,max(0,u)))**.42;b=.86+.10*math.sin(u*11+seed)+.06*math.sin(u*23)
        q=max(0,1-abs(x-c)/(l*.72));return a*b*(1-q)+min(a*b,(h-y)/h)*q
    m=quebra(silhueta(w,h,f,seed,3,14),seed+3,3,10);return rocha(m,seed,p,tam,.72,musgo=musgo,volume=.6,desce=.4)
def bosque1():
    c=Palco('bosque1','8fc46a','101c1e');A='a9cf72'
    c.camada('ceu',ceu(1024,300,'4f9a5e 63a95f 7db863 97c768 b2d674 cbe288 e2eda2 f2f6bf',5,.12,.6,1.1),.03,-292)
    t,m=fileira2(1024,300,11,A,.74,9,(6,11),topo=210);c.camada('longe',t,.10,-292);c.faixa('copa1',m,.10,-292,[172,262,1.4,2,14],64)
    c.camada('luz',raios(1024,250,3,'fbf8c0',7),.16,-250,0,.30,.55,5)
    t,m=fileira2(1024,300,21,'5e9a5e',.55,6,(11,17),topo=196);c.camada('meio',t,.24,-292);c.faixa('copa2',m,.24,-292,[170,250,1.8,2,13],64)
    m=moitas(1024,56,31,P_COPA2,'6aa862',.42,9);c.faixa('moitas1',m,.30,-50,[52,8,1.6,2,10],32)
    t,m=fileira2(1408,300,41,'2f6a4c',.36,5,(17,25),topo=186);c.camada('perto',t,.52,-292);c.faixa('copa3',m,.52,-292,[166,240,2.2,3,12],32)
    m=moitas(1408,60,45,P_COPA2,'2f6a4c',.22,11);c.faixa('moitas2',m,.52,-46,[56,8,2,2,10],32)
    # chão, com 34 linhas a mais em cima para a nossa margem do rio
    PM=pal('13302f 184641 1b5921 1f6b25 2c7f2a 439c23 5cae2e 7ac131')
    c.terra,_=chao(LARG,CHAO+BARRA,641,P_TERRA,PM,tipo='terra',centro=88+BARRA,meia=34,solta=18,tufos=.7)
    corte(c.terra,170+BARRA,pal('1e1428 31203a 432334 5f3433 713446 8a5a40'),'101c1e',66)
    # o rio de Sylvaren: nasce na cascata do rochedo, corre para a direita e some debaixo da rocha da entrada
    rio=Rio([(322,-27),(350,-31),(470,-37),(620,-34),(800,-41),(960,-37),(1090,-32),(1240,-39),(1420,-46),(1600,-40),(1780,-36),(1960,-34)],
            [(322,-26),(344,-15),(376,0),(440,7),(560,1),(720,-5),(880,-9),(1010,-6),(1120,-4),(1250,1),(1420,5),(1580,-2),(1760,-6),(1960,-4)],1701)
    lon,y0=beira_longe(rio.W,rio.yt,1711,pal('2a1a2a 432334 5f3433 7a4a35 90703e a68247 c9a666'),PM,alt=(6,12),campo=13,raizes=P_TRONCO)
    xi=rio.xa+MARGEM;atras=vazio(LARG,HOR+28)
    # do outro lado: as árvores, moitas e pedras da folha do próprio Sylvaren
    g=c.grupo();r=random.Random(17);vv=[arv(i) for i in range(4)];mo=fl('detalhes',0,0,32,32);pe=fl('detalhes',32,0,32,32);to=fl('detalhes',64,0,32,32)
    def longe_(a,x,d=5,perfil=None):
        y=int(rio.yt[int(x)-rio.xa]-9-d);g.poe(a,x,y,perfil);base(atras,a,x+MARGEM,HOR+y)
    for x,i in ((560,1),(740,3),(905,0),(1165,2),(1335,3),(1470,1),(1690,0),(1815,3)):longe_(vv[i],x,6+i%2*2,raiz(vv[i],2.4,4,9,.74,.05))
    for x,a in ((500,mo),(618,pe),(690,mo),(820,mo),(990,to),(1035,mo),(1250,pe),(1290,mo),(1400,mo),(1560,mo),(1600,to),(1750,mo)):longe_(a,x,3,raiz(a,1.2,2,7,.8,.1) if a is mo else None)
    c.fixo('margem',lon,rio.xa,y0);cola(atras,lon,xi,HOR+y0)
    # rochedo da nascente
    PE=pal('1d2630 2a3640 3d4a4e 56635c 74806a 98a07e bcbf96');pen=penhasco(178,112,1731,PE,P_MATO[2:],(92,40,24),15);base(atras,pen,404+MARGEM,HOR-24);c.fixo('rochedo',pen,404-pen.shape[1]//2,-24-pen.shape[0])
    g=c.grupo();cv=[cipo(h,s,P_COPA[2:9],.5) for h,s in ((30,3),(22,5),(38,8))]
    for x,y,i in ((350,-92,0),(366,-104,1),(372,-108,2),(446,-104,2),(458,-98,0),(470,-84,1)):g.pendura(cv[i],x,y,penduro(cv[i],2.6,4,0))
    q=queda(34,64,1741,P_QUEDA,8);nq=q.shape[1]//8;base(atras,q[:,:nq],407+MARGEM,HOR-17)
    for x,y,rx in ((352,-12,9),(462,-20,7),(478,-6,8),(610,-22,6),(700,-14,7),(962,-26,8),(985,-14,10),(1008,-28,7),(1026,-12,9),(1048,-22,6),(1330,-28,6),(1510,-12,8),(1660,-26,7)):rio.pedra(x,y,rx)
    rio.queda(407,40,-21);rio.sombras+=[(660,34,1.0),(1540,36,1.0)];rio.calmo+=[(1420,120,.45),(780,90,.35)]
    rio.mapa(atras,0,AGUA,ceu_=pal('d2e68c a9cf72 74b37c 3a8a86 12607c 0a4470'),mistura='06305c',m_f=.38);c.mapas.append(rio.p);c.op('a',len(c.mapas)-1)
    # cascata, pedras no leito e nenúfares
    c.quadros([(q,8,407,-17,11)]);c.op('v',[[398,-22,26,5,'#d8f4ea',5,9,3],[420,-22,30,5,'#d8f4ea',5,8,3]])
    pedras_do_rio(c,rio,PE,P_MATO[3:])
    NN=pal('123a34 1b5c34 2f8a3c 57b03a 8fd44a c4ee6a');FN=pal('fff2a8 e070a8 f8a8cc ffe4f0')
    nenufares(c,rio,[nenufar(3,NN,None,12),nenufar(5,NN,FN,14),nenufar(9,NN,None,9)],23,17,[(1290,1480),(1290,1480),(720,850)])
    # nossa margem: o chão termina na curva do rio, com seixos e mato caindo na água
    yb=nossa_margem(c,[rio],1751);c.fixo('chao',c.terra,-MARGEM,-BARRA)
    # juncos na nossa margem, por trás das árvores da frente
    PJ=pal('123a2c 1b5921 2f8a34 57a727 8fcf36 c8ee6a');TB=pal('4a2a1e 8a4f2c');jj=[junco(20+i*3,40+i,PJ,TB,6+i%3) for i in range(5)];g=c.grupo()
    r=random.Random(29)
    for k in range(34):
        x=r.randrange(470,1850);a=jj[r.randrange(5)]
        if 640<x<690 or 1500<x<1580:continue
        g.poe(a,x,int(yb[x+MARGEM])+4,raiz(a,3,4,5,1))
    p=c.poe;cp_=[]
    def arv2(L,h,s,x,dy,**k):
        t,cp=arvore2(L,h,s,**k);p(t,x,dy);cp_.append((cp,x,dy-(h-cp.shape[0])))
    p(gigante(260,268,71,P_TRONCO,34,-10),-60,8);arv2(150,150,201,140,6);p(gigante(240,268,73,P_TRONCO,30,16),660,8);arv2(170,160,203,880,6)
    p(fl('detalhes',32,0,32,32),232,8);p(fl('detalhes',96,0,32,32),560,9);p(cogumelo(1.2,'7a1f2c a8323a d6503f ef8a5a'),598,9);p(cogumelo(.8,'7a1f2c a8323a d6503f ef8a5a'),614,10)
    p(fl('detalhes',64,0,32,32),718,9);p(fl('detalhes',32,0,32,32),985,8);p(cogumelo(1.5,'5a2a6a 8446a0 b56fd0 e3a8f0'),1022,9);p(cogumelo(1,'5a2a6a 8446a0 b56fd0 e3a8f0'),1044,10)
    # marco: o ídolo de pedra coberto de cipó
    p(peca('ruina2'),1130,8);p(peca('ruina3'),1080,8);p(peca('ruina4'),1178,9)
    arv2(120,136,205,1260,6,r0=9);p(fl('detalhes',96,0,32,32),1330,9);p(gigante(270,268,79,P_TRONCO,38,-14),1540,8);p(fl('detalhes',64,0,32,32),1630,9);p(cogumelo(1.3,'7a1f2c a8323a d6503f ef8a5a'),1612,10);arv2(160,154,207,1745,6)
    c.fecha()
    c.op('i','plano',-MARGEM,-HOR);pl=c.grupo()
    for cp,x,y in cp_:pl.poe(cp,x,y,[int(cp.shape[0]*.98),int(cp.shape[0]*.15),3,4,9])
    # na frente do plano: samambaia, moita e flor, cada uma com o seu balanço
    g=c.grupo();sa=[samambaia(44+6*i,26+3*i,s,P_MATO[1:]) for i,s in enumerate((3,5,9))]
    for x,i in ((284,0),(520,1),(752,1),(1212,2),(1430,0),(1780,1)):g.poe(sa[i],x,9,raiz(sa[i],2.4,4,6,1))
    for x in (176,790,1452,1690):g.poe(mo,x,8,raiz(mo,1.3,2,7,.85,.1))
    fl_=[fl('detalhes',i*32,32,32,32) for i in range(4)];r=random.Random(9)
    for x in range(20,1840,34):
        if r.random()<.66:a=fl_[r.randrange(4)];g.poe(a,x+r.randrange(-10,10),10+r.randrange(4),raiz(a,2,3,4,1))
    # tufos soltos no chão, nas beiras do caminho
    r=random.Random(31);tu=[junco(9+i*2,70+i,P_MATO[2:],None,6,14) for i in range(4)]
    for k in range(64):
        x=r.randrange(30,1850);y=r.choice((r.randrange(14,46),r.randrange(128,168)));a=tu[r.randrange(4)] if r.random()<.7 else fl_[r.randrange(4)];g.poe(a,x,y,raiz(a,2,3,4,1))
    cap,a=segue(capim(LARG,18,612,P_MATO,1.5,(4,13)),np.minimum(yb,6)*.8);cap=apara(cap,-40,LARG-336);c.faixa('capim',cap,1,a-10,[cap.shape[0]-1,0,2.4,3,5],32,0,-MARGEM)
    entrada(c,1,651,P_PEDRA,p_frente=ar_(P_PEDRA),p_dentro=pal('0c1218 111a1f 19242a 232f33 2f3a3a'),escuro_='0a1016',tam=28,musgo=P_MATO[2:],**VAO);raiz_boca(c,1,655)
    # recorta a boca da rocha para desenhar por cima do capim
    c.im['plano']=c.plano
    # frente
    c.camada('rodape',rodape(1700,671,pal('0d1a22 10282c 143a30 1b5230 2f7434'),dens=2.2),1.2,142,frente=True)
    alto=copa_solta(1408,681,pal('0f1626 122430 153638 1a4c3c 26683c 3f8a3c'));c.faixa('alto',alto,1.15,None,[0,46,3,4,12],32,frente=True);cipos_da_copa(c,alto,1.15,691,pal('0f1626 153638 1a4c3c 26683c 3f8a3c 63b045'),22)
    c.manchas(4,164,'e6ec7a',.13,1.5,41,64,.55)
    c.solta('folha',15,[['57a727','c0e728'],['9ad927','e4f52d'],['c18321','ffdf44'],['389137','9ad927']],-40,150);c.solta('poeira',12,['f2f6bf','ffffe0'],-104,20);c.solta('borboleta',4,[['f8e070','5a3a1e'],['f49ac0','4a2038'],['9ad8f8','1e3a5a']],-26,60)
    c.op('e','peixe',7,8,['#2f6a8a','#e8f4d8','#dffcf4'],0)
    c.sons=[['queda',407,260,.9],['rio',620,320,.5],['rio',1010,260,.7],['rio',1420,360,.45],['rio',1760,300,.5],['vento',1024,1400,.35]]
    return c
def bosque2():
    c=Palco('bosque2','1b4a58','0a141c');A='3f8a86'
    c.camada('ceu',ceu(1024,300,'12283c 163648 1b4a58 226068 2f7a78 479688 6cb498 9ad0a8',15,.12,.6,1.1),.03,-292)
    t,m=fileira2(1024,300,111,A,.72,8,(6,12),P_TRONCO_S,P_AZUL,210);c.camada('longe',t,.10,-292);c.faixa('copa1',m,.10,-292,[172,262,1.4,2,14],64)
    c.camada('luz',raios(1024,250,13,'b6f0d0',6,-.5),.16,-250,0,.20,.6,6)
    t,m=fileira2(1024,300,121,'24606a',.55,6,(12,19),P_TRONCO_S,P_AZUL,196);c.camada('meio',t,.24,-292);c.faixa('copa2',m,.24,-292,[170,250,1.8,2,13],64)
    c.faixa('moitas1',moitas(1024,56,131,P_AZUL,'2a6a70',.36,9),.30,-50,[52,8,1.6,2,10],32);c.nevoa(.4,-46,40,'8fd8c4',.30,5,13)
    t,m=fileira2(1408,300,141,'16384a',.36,5,(18,27),P_TRONCO_S,P_AZUL,186);c.camada('perto',t,.52,-292);c.faixa('copa3',m,.52,-292,[166,240,2.2,3,12],32);c.faixa('moitas2',moitas(1408,60,145,P_AZUL,'16384a',.25,11),.52,-46,[56,8,2,2,10],32)
    MT=pal('0f2632 13363c 17483f 1b5c42 2a7648 4a9450 78b45c b4d878');T2=pal('17142a 281c38 3b2742 523547 6b4650 855a56 a2755f c0946c dbb67e');CP2=pal('10152e 15223a 14343e 17483f 1b5c42 24704a 3a8a4e 5fa858 8cc468 b8dc7c')
    SX=pal('2a2a3a 45404a 6a5c5c 8a7a70 b09c84 d0c098');PR=pal('1b2430 2b3742 3e4c52 566560 72816f 93a083 b6c09a');az=lambda s:cogumelo(s,'14506a 1f86a0 45c4c8 a8f8e0')
    c.terra,_=chao(LARG,CHAO+BARRA,741,pal('2b2433 3a2f3a 4a3b40 5c4a46 72604f 8a765a a28e68 bba87a'),MT,tipo='terra',centro=86+BARRA,meia=32,solta=22,poucas=.34,tufos=.7)
    corte(c.terra,170+BARRA,pal('17142a 231c38 33263f 47334a 5e4452 705660'),'0a141c',76)
    AG=dict(p='081026 0a1c34 0e2f4a 13455e 1b5f74 28808c 3fa8a4 72d4c2 b0f2dc e4fff2'.split(),e=['e4fff2','8fe4d0'],v=[12,21],b='c8fff0')
    # a lagoa da ruína, à esquerda, e o rio que sai da gruta e corre para a direita
    lag=Rio([(232,-22),(262,-33),(350,-37),(520,-35),(700,-39),(860,-35),(899,-27)],[(232,-21),(262,-7),(350,2),(520,0),(700,-4),(840,-5),(880,-15),(899,-26)],2701)
    rio=Rio([(905,-28),(935,-35),(1080,-38),(1230,-42),(1400,-38),(1560,-44),(1700,-45),(1850,-38),(1960,-34)],[(905,-27),(930,-14),(970,-3),(1080,1),(1230,-3),(1400,-5),(1560,3),(1700,4),(1850,-3),(1960,-6)],2711)
    atras=vazio(LARG,HOR+28);g=c.grupo();mo=troca(fl('detalhes',0,0,32,32),CP2,.05,.95);sa=[samambaia(44+6*i,26+3*i,s,MT[2:]) for i,s in enumerate((23,29,33))];vv=[troca(arv(i),CP2,.02,1) for i in range(4)];brilho=[]
    def longe_(R,a,x,d=5,perfil=None):
        y=int(R.yt[int(x)-R.xa]-9-d);g.poe(a,x,y,perfil);base(atras,a,x+MARGEM,HOR+y);return y
    for R,s,y in ((lag,2721,0),(rio,2731,0)):
        for x,i in (((282,2),(498,3),(590,0),(770,3),(830,2)) if R is lag else ((1060,3),(1190,0),(1335,2),(1500,3),(1640,1),(1795,0))):longe_(R,vv[i],x,6+i%2*2,raiz(vv[i],2.4,4,9,.74,.05))
        for x,e in (((330,1.0),(470,.8),(545,1.2),(748,1.0),(800,.8)) if R is lag else ((1110,1.2),(1262,.9),(1290,1.3),(1440,1.0),(1580,1.4),(1718,1.0),(1745,1.2))):brilho.append([x,longe_(R,az(e),x,3)-int(12*e),int(18+8*e),'#45c4c8'])
        for x in ((400,520,560,815) if R is lag else (1000,1150,1230,1385,1470,1550,1690,1850)):longe_(R,mo,x,3,raiz(mo,1.2,2,7,.8,.1))
        lon,y0=beira_longe(R.W,R.yt,s,pal('1a1428 2b2038 40304a 5a4654 7a6462 988472 b4a484'),MT,SX,alt=(6,12),campo=13,raizes=T2);c.fixo('margem%d'%s,lon,R.xa,y0);cola(atras,lon,R.xa+MARGEM,HOR+y0)
    # a gruta de onde o rio sai: rochedo com boca baixa e um degrau de água
    gr=penhasco(170,86,2741,PR,MT[2:],(100,34,34),14);h,w=gr.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(float);bo=quebra(((xx-100)/25)**2+(np.maximum(0,h-14-yy)/26)**2<1,2743,3,9)&(yy>h-44);d=nd.distance_transform_edt(bo);gr[bo,:3]=pal('070d14')[0];z=nd.binary_dilation(bo,iterations=3)&~bo&(gr[...,3]>0);gr[z,:3]=(gr[z,:3]*.5).astype(np.uint8)
    base(atras,gr,945+MARGEM,HOR-22);c.fixo('gruta',gr,945-w//2,-22-h);cv=[cipo(h_,s,CP2[2:9],.5) for h_,s in ((24,3),(17,5),(30,8))];g=c.grupo()
    for x,y,i in ((938,-70,0),(948,-73,1),(962,-74,2),(974,-72,0),(985,-68,1),(905,-78,2)):g.pendura(cv[i],x,y,penduro(cv[i],2.4,4,0))
    ru=peca('ruina35');base(atras,ru,392+MARGEM,HOR-13)
    lag.pedras=[(300,-14,7,3),(456,-10,8,3.4),(352,-6,6,2.6),(560,-26,6,2.6),(782,-14,8,3.4),(806,-22,6,2.6)];lag.calmo=[(385,200,.45)]
    for x,y,rx in ((1010,-12,8),(1034,-28,6),(1052,-14,9),(1290,-14,7),(1345,-28,6),(1610,-12,8),(1790,-24,7)):rio.pedra(x,y,rx)
    rio.queda(960,30,-26,.8);rio.sombras+=[(1400,40,1.0)];rio.calmo+=[(1640,130,.5),(1180,80,.35)];ce=pal('9ad0a8 5aa698 37808a 1f5a70 123c58 0c2440')
    AL=dict(AG,v=[-7,-13]);lag.sombras+=[(660,60,1.0)]
    for R in (lag,rio):R.mapa(atras,0,AL if R is lag else AG,ceu_=ce,mistura='0a2038',m_f=.40,fundo=1.2);c.mapas.append(R.p);c.op('a',len(c.mapas)-1)
    q=queda(28,20,2751,pal('0a3048 12506a 1d7a88 3aa8a8 7ad8c8 b8f4e0 f0fff8'),8,topo=5);c.quadros([(q,8,960,-20,11)]);c.op('v',[[956,-24,18,4,'#c8f4e4',4,7,3]])
    pedras_do_rio(c,lag,PR,MT[3:],'pedras1');pedras_do_rio(c,rio,PR,MT[3:],'pedras2')
    # a ruína com árvores fica dentro da lagoa
    c.fixo('ruina',ru,392-ru.shape[1]//2,-11-ru.shape[0])
    NN=pal('102c38 164a44 24704e 429a58 78c468 b8e888');FN=pal('fff2b8 7a6ad0 a8a0f0 e0dcff');nf=[nenufar(3,NN,None,12),nenufar(5,NN,FN,14),nenufar(9,NN,None,9)];nenufares(c,rio,nf,2761,15,[(1560,1760),(1560,1760),(1120,1230)]);nenufares(c,lag,nf,2763,9,[(300,350),(440,560),(780,850)])
    yb=nossa_margem(c,[lag,rio],2771,SX);c.fixo('chao',c.terra,-MARGEM,-BARRA)
    PJ=pal('10302e 1b5c42 2f8a4e 5fb060 9ad47a d0f0a0');TB=pal('3a2430 7a5040');jj=[junco(20+i*3,140+i,PJ,TB,6+i%3) for i in range(5)];g=c.grupo();r=random.Random(29)
    for k in range(36):
        x=r.choice((r.randrange(250,560),r.randrange(760,870),r.randrange(970,1870),r.randrange(970,1870)));a=jj[r.randrange(5)]
        if not(1355<x<1450):g.poe(a,x,int(yb[x+MARGEM])+4,raiz(a,3,4,5,1))
    p=c.poe;cp_=[]
    def arv2(L,h,s,x,dy,**k):
        t,cp=arvore2(L,h,s,CP2,T2,**k);p(t,x,dy);cp_.append((cp,x,dy-(h-cp.shape[0])))
    arv2(130,140,211,196,6,r0=10)
    # marco: a árvore oca, com o breu e dois olhos dentro
    g=gigante(360,270,171,T2,52,-8,7);yy,xx=np.mgrid[0:270,0:360].astype(float);d=((xx-182)/21)**2+(np.maximum(0,214-yy)/34)**2+(np.maximum(0,yy-214)/52)**2;m=quebra((d<1)&(yy<266),7,7,16);b=nd.binary_dilation(m,iterations=5)&~m&(g[...,3]>0);g[b,:3]=T2[0];t=np.clip((yy-190)/76,0,1)*.9+(bay(270,360)-.5)*.16;v=tinta(t,pal('070d14 0a141c 0d1c26 122a34'),0);g[m]=v[m]
    p(g,660,7)
    for x,e in ((722,1.7),(748,1.0),(592,1.3),(574,.8),(1090,1.2),(1460,.9),(1622,1.5)):p(az(e),x,11);brilho.append([x,11-int(12*e),int(18+9*e),'#45c4c8'])
    arv2(160,154,213,846,6);p(fl('detalhes',64,0,32,32),880,9);p(fl('detalhes',32,0,32,32),1030,8);p(fl('detalhes',96,0,32,32),1330,9)
    # marco: o grande carvalho sobre a ruína
    p(gigante(250,268,175,T2,32,12),1402,8);p(peca('ruina37'),1650,9);p(peca('ruina38'),1700,10);arv2(150,150,215,1775,6);p(gigante(300,268,179,T2,44,-20),1990,8)
    c.fecha();entrada(c,-1,751,PR,p_frente=ar_(PR),p_dentro=pal('0a1016 0e171d 162228 1f2d32 2a3a3c'),escuro_='080e14',tam=28,musgo=MT[2:],**VAO);raiz_boca(c,-1,755)
    entrada(c,1,757,PR,fechada=((60,10),(100,-10),(140,-22),(190,-30),(230,-52),(280,-66),(354,-74)),tam=26,musgo=MT[2:])
    t,cp=arvore2(130,120,217,CP2,T2,9);base(c.plano,t,2110+MARGEM,HOR-44);cp_.append((cp,2110,-44-(120-cp.shape[0])))
    c.im['plano']=c.plano;c.op('i','plano',-MARGEM,-HOR);pl=c.grupo()
    for cp,x,y in cp_:pl.poe(cp,x,y,[int(cp.shape[0]*.98),int(cp.shape[0]*.15),3,4,9])
    ru0=peca('ruina0');pl.poe(ru0,1560,10,[54,6,1.7,3,8]);c.sombra(ru0,1560,10)
    g=c.grupo();fl_=[fl('detalhes',i*32,32,32,32) for i in (1,3)];r=random.Random(19)
    for x,i in ((560,0),(800,1),(1000,2),(1250,0),(1500,1),(1835,2),(2062,1)):g.poe(sa[i],x,9 if x<2000 else -34,raiz(sa[i],2.4,4,6,1))
    for x in (470,1180,1690):g.poe(mo,x,8,raiz(mo,1.3,2,7,.85,.1))
    for x in range(250,1860,40):
        if r.random()<.62:a=fl_[r.randrange(2)];g.poe(a,x+r.randrange(-10,10),10+r.randrange(4),raiz(a,2,3,4,1))
    tu=[junco(9+i*2,170+i,MT[2:],None,6,14) for i in range(4)]
    for k in range(64):x=r.randrange(190,1880);y=r.choice((r.randrange(14,46),r.randrange(128,168)));a=tu[r.randrange(4)] if r.random()<.75 else fl_[r.randrange(2)];g.poe(a,x,y,raiz(a,2,3,4,1))
    cap,a=segue(capim(LARG,18,712,MT,1.5,(4,13)),np.minimum(yb,6)*.8);cap=apara(cap,330,LARG-300);c.faixa('capim',cap,1,a-10,[cap.shape[0]-1,0,2.4,3,5],32,0,-MARGEM)
    c.op('e','olhos',13,'#e8f58d',660,-44,3.6);c.op('l',brilho)
    c.camada('rodape',rodape(1700,771,pal('08121c 0c1e28 103034 16463c 226248'),dens=2.2),1.2,142,frente=True)
    alto=copa_solta(1408,781,pal('0b1220 0f1e2c 123036 164640 1f6048 347e50'));c.faixa('alto',alto,1.15,None,[0,46,3,4,12],32,frente=True);cipos_da_copa(c,alto,1.15,791,pal('0b1220 123036 164640 1f6048 347e50 5a9a60'),26)
    c.nevoa(1.12,60,96,'8fd8c4',.13,9,17,frente=True);c.nevoa(1.0,-34,46,'a8e8d0',.16,-6,19,frente=True)
    c.manchas(4,164,'9adcc0',.10,1.2,43,64,.56);c.solta('vagalume',30,[['c8e85a','fbff9a'],['5fe0c4','d8fff4'],['b8e040','f4ff8a']],-86,140);c.solta('folha',5,[['1b5c42','5fa858'],['24704a','8cc468']],-30,150)
    c.op('e','peixe',9,8,['#1d5068','#c8f0e0','#dffcf4'],1)
    c.sons=[['queda',960,200,.55],['rio',1080,220,.5],['rio',1360,300,.45],['rio',1700,340,.5],['rio',385,150,.25],['vento',1024,1400,.35]]
    return c
if __name__=='__main__': roda_vivo('bosque',[bosque1,bosque2],'Arte dos dois trechos do Bosque de Sylvaren, feita com as folhas do próprio bosque.')
