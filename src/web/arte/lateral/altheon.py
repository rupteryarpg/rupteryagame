# Altheon: jardins no céu. Pedra creme e relva turquesa das ilhas do jogo, nuvens gordas, ilhas com cascata ao longe.
import sys
from vida import *
P_PEDRA=pal('47403e 6d645e 8a8276 a99e8f bdb7a6 d1cdbb e4dfc8 f4f1dc')
P_LAJE=pal('8f8676 a99f8d bbb29d cbc3ad d6cfba e0dac6 e9e5d2 f3f0df')
P_AREIA=pal('a2947c b9ac92 cbbfa4 d9cfb5 e3dbc3 ebe5d0 f3efdc')
P_MATO=pal('1d4a50 2c6266 3f7d7c 4f9490 5da79f 73bda8 95d9b0 c9f5bf')
P_NUVEM=pal('7fa9cf a3c6e0 c4dfee e0f0f6 f8fdff')
P_AGUA=pal('2a7f9e 3f9dba 4bacc4 6cc6d6 9de2e6 d9fbf6')
CRIST=pal('24465a 34627a 4487a0 5fb6c6 7fe0de c4fff0')
def ar(p,cor,f): return (p*(1-f)+pal(cor)[0]*f).round().astype(np.uint8)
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
def musga(a,seed,p=P_MATO[3:],q=.5):
    """trepadeira e musgo nas quinas de cima"""
    H,W=a.shape[:2];m=a[...,3]>0;topo=m&~np.roll(m,1,0);topo[0]=m[0];r=random.Random(seed);n=ruido(W,H,16,40,seed)
    for y,x in zip(*np.where(topo)):
        if n[y,x]<q:continue
        for j in range(int(2+r.random()**3*22)):
            if y+j<H and m[y+j,x]: a[y+j,x,:3]=p[max(0,len(p)-1-j//2-(r.random()<.4))]
    return a
OURO=pal('5a3a1e 8a5a2a c08a3c e8b850 fff0a8');AZUL_=pal('0e2036 173250 214868 2f6288 4a86aa 7ab4d0')
def templo():
    """o templo azul e ouro, de porta fechada. Perde parte do fuste e dos degraus para caber inteiro na tela"""
    a=peca('olTemple').copy();h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w];z=(xx>=95)&(xx<165)&(yy>=60)&(yy<142);r,g,b=[a[...,i].astype(int) for i in range(3)];m=z&(g>r+25)&(b>r+25);m=nd.binary_fill_holes(nd.binary_closing(m,iterations=3))&z
    c=lambda q:encurta(encurta(encurta(q,144,158),92,104),50,60);a=c(a);m=c(m);return porta(a,m,AZUL_,OURO,sombra_=5)
def santuario(k='ctShrine'):
    a=peca(k)[:134].copy();m=np.zeros(a.shape[:2],bool);m[83:115,77:98]=True;c=lambda q:encurta(encurta(q,92,100),25,37);a=c(a);m=c(m);return maior(porta(a,m,pal('3a3430 565048 726a5e 8e8676 aaa28e c8c0aa'),OURO))
def estandarte():
    """coluna com o estandarte solto: o pano vira peça à parte e balança"""
    a=crua('olStandard');b=crua('olColumn');h=min(a.shape[0],b.shape[0]);w=min(a.shape[1],b.shape[1]);a=a[-h:,:w];b=b[-h:,:w];d=(np.abs(a[...,:3].astype(int)-b[...,:3]).sum(-1)>40)&(a[...,3]>0);d=nd.binary_opening(nd.binary_fill_holes(d),iterations=1);pano=a.copy();pano[~d]=0
    ys=np.where(d.any(1))[0];xs=np.where(d.any(0))[0];return b,pano[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1],int(ys[0]),int(xs[0])
def quedas_do_ceu(cor,f,x0=108,x1=138,alt=150):
    """as cascatas dos Céus do jogo (6 quadros), só a água, para cair da beira das ilhas"""
    a,K=atlas();x,y,w,h=K['olFalls'][:4];L=[]
    for q in range(6):
        o=a[y+q*176+14:y+q*176+14+alt,x+x0:x+x1].copy();c=o[...,:3].astype(int);m=(o[...,3]>60)&(c[...,2]>c[...,0]+28);o[~m]=0;o[...,3]=np.where(m&(o[...,3]>(bay(alt,x1-x0)*190+40)),255,0);w=x1-x0
        for k in range(w):o[:int(round(5*abs((k-(w-1)/2)/(w/2))**3)),k]=0
        L.append(nevoa(o,cor,f))
    return np.concatenate(L,1)
def ilhas_vivas(c,f,rep,L,seed,cor,n,pr=P_PEDRA):
    """ilhas que sobem e descem devagar, com árvore ao vento e cascata correndo. L=[(x, y do topo, larg, alt, [(peça, posição)], cascata 0..1 ou 0)]"""
    qd=quedas_do_ceu(cor,n);qf=quedas_do_ceu(cor,n,155,171);s=c.peca
    for i,(x,y,W,H,ks,q) in enumerate(L):
        a=nevoa(ilha(W,H,seed+i*7,pr,P_MATO),cor,n);ops=[];P=[];g=[]
        for k,px in ks:t=nevoa(peca(k),cor,n);h,w=t.shape[:2];(g if 'Tree' in k or 'Bush' in k else P).append([s(t,raiz(t,1.8,2,9,.74,.03) if 'Tree' in k else None),x+int(W*px)-w//2,y+11-h])
        ops=[['p',f,rep,P+g+[[s(a),x,y]]]]
        if q:b=qd if W>150 else qf;w=b.shape[1]//6;ops.append(['q',f,rep,[[c.peca_q(b,6),6,x+int(W*q)-w//2,y+6,6.7,i*2]]])
        c.op('b',2.2+i%3*.8,9.5+i*2.3,i*.37,ops)
def beira(c,seed,lomb,rec,p_nuvem):
    """a beira de trás da ilha: lombadas com rocha e tufos, e recortes por onde se vê o vazio, com nuvem passando embaixo"""
    for i,(x,l,y) in enumerate(rec):a=recorta(cumulo(2*l+110,64,seed+i*3,p_nuvem,n=24,teto=.8));c.op('b',1.6,9+i*2,i*.4,[['p',1,0,[[c.peca(a),x-a.shape[1]//2,y+24-a.shape[0]]]]],3,31+i*5)
    yb,cr=nossa_margem(c,[],seed,elevacoes=[(x,l,y*1.45) for x,l,y in lomb]+list(rec),limiar=-5,lasca=(P_PEDRA[1:],11,P_MATO[2:]))
    for i,(x,l,y) in enumerate(rec):xs=[k for k in range(max(0,x-l-22+MARGEM),min(LARG,x+l+22+MARGEM)) if yb[k]>3];seixos(c.terra,xs,[yb[k]+BARRA for k in xs],seed+40+i,P_PEDRA,(3,8),.12)
    c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.grupo(),yb,cr,[junco(9+i*2,seed+60+i,P_MATO[2:],None,6,14) for i in range(3)],seed+71);return yb
def passagem(c,lado,g):
    """a laje passa entre duas colunas baixas e segue pela ilha"""
    X=ponta(lado);a=musga(coluna(52,0,3),71,q=.55);b=musga(coluna(40,0,5),72,q=.5);g.poe(a if lado>0 else vira(a),X(2086),44);c.sombra(a,X(2086),44);b_=b[:30];g.poe(b_ if lado>0 else vira(b_),X(2068),162)
    for x,y in ((2110,48),(2066,46)):q=peca('fly_Bush2_1');g.poe(q,X(x),y,raiz(q,1.6,2,7,.85,.05))
    c.poe(balaustre(5),X(1990),25,False);c.poe(balaustre(4),X(2160),8,False)
def fonte(c,x,dy,seed):
    """fonte de mármore: a bacia do jogo na pedra clara, água viva e quatro fios que caem da estátua"""
    f0=peca('font');fo=f0.copy();q=f0[...,:3].astype(int);m=(q[...,1]>q[...,0]+22)&(np.abs(q[...,2]-q[...,1])<34)&(np.arange(90)[:,None]>48);m=nd.binary_closing(m,iterations=1)&(f0[...,3]>0);fo=troca(f0,pal('5a5450 7d746a 9c9486 bab2a2 d3cdbb e6e0cc f6f2e0'),.04,1);fo[m]=0;c.poe(fo,x,dy);ys,xs=np.where(m);y0,x0=ys.min(),xs.min()
    ag=Rio.da_mascara(m[y0:ys.max()+1,x0:xs.max()+1],x-43+x0,dy-90+y0,seed);ag.mapa(vazio(LARG,HOR+28),0,dict(p='1f6a88 2a7f9e 3f9dba 4bacc4 6cc6d6 9de2e6 d9fbf6 ffffff'.split(),e=['ffffff','d9fbf6'],v=[5,8],b='ffffff'),fundo=2.4,raso=1.2,rasura=3,longe=0,beira_forte=.4);c.mapas.append(ag.p)
    n=6;W=70;H=40;o=vazio(W*n,H);p=pal('6cc6d6 9de2e6 d9fbf6 ffffff')
    for k in range(n):
        for s,al,v in ((-1,27,0),(1,27,3),(-1,17,2),(1,17,5)):
            for j in range(44):
                u=j/43;X=int(round(35+s*(6+al*u)));Y=int(round(6-9*u*(1-u)*2.2+30*u*u*(1.0 if al>20 else .86)));t=(u*3.2-(k+v)/n)%1
                if 0<=Y<H and t<.72:o[Y,k*W+X,:3]=p[3 if t<.2 else 2 if t<.45 else 1];o[Y,k*W+X,3]=255
    return [(o,n,x,dy-14,10)],len(c.mapas)-1
def arv(c,g,k,x,dy,desvio=2.8,preso=.74,v=0):a=peca(k);a=vira(a) if v else a;g.poe(a,x,dy,raiz(a,desvio,4,9,preso,.03));c.sombra(a,x,dy)
def comum(c,ceu_,nuv,seed,ar_,luz):
    c.camada('ceu',ceu(1024,300,ceu_,seed,.05,.6,1.15),.02,-292);c.camada('altas',soltas(1024,150,seed+3,ar(P_NUVEM if nuv is None else nuv,ar_,.35),6),.05,-250,3.4);c.camada('luz',raios(1024,250,seed+5,luz,6,.5),.07,-250,0,.20,.6,7)
def altheon1():
    c=Palco('altheon1','4a86c0','6d8f9c');c.vaos=[336,1072,1712];comum(c,'3a6fb4 4a86c4 5f9bd0 78b0da 95c5e2 b3d8ea cfe9f0 e6f5f2',None,11,'9cc8e4','fff8d8')
    c.camada('nuvens',bancos(1024,96,5,P_NUVEM,5,(170,300),(50,92)),.08,-100,2.6)
    ilhas_vivas(c,.13,1024,[(40,-92,150,70,[('fly_Trees3_4',.3),('fly_Ruins_grass_shadow3',.68)],.5),(400,-104,104,52,[('fly_Trees3_1',.5)],0),(660,-80,186,80,[('fly_Ruins_grass_shadow4',.32),('fly_Trees3_3',.72)],.58)],21,'a9d2e8',.45)
    c.camada('mar1',bancos(1024,54,15,ar(P_NUVEM,'d6ecf4',.2),7,(180,320),(26,52)),.20,-40,-3.2)
    ilhas_vivas(c,.34,1408,[(180,-74,200,74,[('fly_Trees3_2',.22),('fly_Ruins_grass_shadow4',.55),('fly_Bush1_1',.8)],.38),(900,-70,226,78,[('fly_Ruins_grass_shadow3',.3),('fly_Trees3_3',.7)],.5)],41,'c4e2ea',.30,pal('857a68 a39678 bfb294 d3c9ab e4dcc2 f1ecd6 fbf8ea'))
    c.camada('mar2',bancos(1408,46,25,P_NUVEM,9,(170,320),(22,46)),.52,-32,4)
    c.terra,_=chao(LARG,CHAO+BARRA,441,P_LAJE,P_MATO,tam=30,centro=84+BARRA,meia=42,solta=14,mistura=P_AREIA,var=.55,gasto=.16,junta=.8,irreg=.55,fixa=PASSA(1,88,42));corte(c.terra,170+BARRA,P_PEDRA[:7],'6d8f9c',46);yb=beira(c,1441,[(-90,50,-13),(70,70,-18),(336,84,-20),(650,70,-14),(880,86,-17),(1072,84,-22),(1260,50,-9),(1712,88,-21),(1870,50,-15),(2110,46,-16)],[(480,40,17),(1990,34,16)],P_NUVEM);c.manchas(4,164,'1d4a50',.24,11,45,64,.50,0)
    p=c.poe;ga=c.grupo();g=c.grupo();A=lambda *a,**k:arv(c,ga,*a,**k);pb=lambda k,x,dy,d=1.8:(g.poe(peca(k),x,dy,raiz(peca(k),d,3,7,.9,.03)),c.sombra(peca(k),x,dy));cr=lambda k,x,dy:(p(peca(k),x,dy),c.LZ.append([x,dy-26,24,'#5fd0e0']))
    A('fly_Tree2_1',-74,4);A('fly_Tree1_1',14,5);p(peca('fly_Rock_grass_shadow2'),88,7);pb('fly_Plant3_1',136,7);p(coluna(94),196,7);p(musga(coluna(66,1,3),5),242,7)
    p(balaustre(5),480,27,False);pb('fly_Bush1_1',540,9);A('fly_Tree1_2',584,5);cr('fly_Crystael5',634,8);pb('fly_Plant1_1',676,6,2.4);pb('fly_Bush2_1',772,8)
    # marco: a árvore do cristal, com as pedras girando em volta, atrás de um monte de relva
    ot=em_quadros(['olTree']+['olTree%d'%i for i in range(1,6)]);c.quadros([(ot[:-26],6,884,4,7)]);p(rocha(silhueta(132,30,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*.86,5,4,20),63,P_PEDRA,20,musgo=P_MATO[3:]),884,9);cr('fly_Crystael6',812,9);cr('fly_Crystael7',962,8);c.LZ.append([886,-92,42,'#7fe0de'])
    oq=em_quadros(['olOracle']+['olOracle%d'%i for i in range(1,6)]);c.sombra(oq[:,:oq.shape[1]//6],728,7)
    jt,ia=fonte(c,1196,10,1443);c.op('a',ia)
    # marco: o templo, com estandartes ao vento
    p(templo(),1424,26);co,pa,py,px=estandarte();ch,cw=co.shape[:2]
    for x in (1268,1580):p(co,x,20);g.pendura(pa,x-cw//2+px+pa.shape[1]//2,20-ch+py,[1,pa.shape[0],2.2,3,5])
    braseiro(c,1306,28,'c',.8,44,'olPyre');braseiro(c,1542,28,'c',.8,44,'olPyre')
    A('fly_Tree2_1',1836,5);p(peca('fly_Rock_grass_shadow3'),1804,8);pb('fly_Plant3_1',1900,7);pb('fly_Bush1_1',1932,8);A('fly_Tree1_1',2056,5);A('fly_Trees3_2',2168,5)
    c.fecha();passagem(c,1,g2:=c.grupo());c.fecha();c.im['plano']=c.plano;ordena(c,ga,g,g2);c.quadros([(oq,6,728,7,6)]+jt);final(c,yb,1451,471,pal('174048 225459 2f6a6b 45857f 6aa893'),['f8fdff','c9f5bf','ffffff'],13)
    c.sons=[['fonte',1196,190,.7],['fogo',1306,110,.3],['fogo',1542,110,.3],['queda',560,300,.18],['queda',1880,300,.18],['vento',1024,1400,.55]]
    return c
def final(c,yb,s1,s2,p_rod,cores,n):
    miudos(c,s1,P_MATO,yb,n=80,alto=18,alt=(3,10),dens=1.0);c.op('h',c.FG);c.op('l',c.LZ);c.nevoa(.9,-34,44,'f4fbff',.22,8,s1);c.camada('rodape',rodape(1700,s2,p_rod,dens=1.2),1.2,142,frente=True);c.nevoa(1.05,60,100,'f0f8ff',.10,13,s1+1,frente=True)
    P=[[a,b] for a,b in (cores if isinstance(cores[0],(list,tuple)) else [(q,q) for q in cores])];c.solta('folha',n+15,P,-70,152);c.solta('poeira',14,['ffffff','fff4c8'],-100,120);c.op('e','bando',12,-88,'#ffffff',7,'a');c.op('e','bando',19,-70,'#5a7a94',6,'a')
def altheon2():
    c=Palco('altheon2','7d74b8','8a7f94');NU=pal('8d7fb8 b79cc8 dcb8cf f6d6cf fff3de');c.vaos=[336,976,1584];comum(c,'5d63ac 7a74b8 9a86c2 bb9bc8 d8b0c6 efc6bf fbdcb8 fff0cc',NU,31,'c9a4c4','ffe8c0')
    c.camada('nuvens',bancos(1024,104,35,NU,5,(170,300),(54,100)),.08,-108,2.6)
    ilhas_vivas(c,.13,1024,[(20,-86,166,78,[('fly_Trees3_3',.5)],.26),(360,-98,120,60,[('fly_Trees3_4',.5)],.6),(680,-76,190,80,[('fly_Ruins_grass_shadow4',.3),('fly_Trees3_2',.72)],.5)],61,'dcb2c8',.46)
    c.camada('mar1',bancos(1024,54,45,ar(NU,'f0cfd0',.2),7,(180,320),(26,52)),.20,-40,-3.2)
    ilhas_vivas(c,.34,1408,[(300,-76,232,78,[('fly_Trees3_3',.2),('fly_Ruins_grass_shadow3',.6)],.42),(980,-72,190,70,[('fly_Ruins_grass_shadow4',.3),('fly_Trees3_2',.74)],.56)],71,'e0b8c8',.22,pal('6d6072 8a7a84 a9979a c3b2ae d9cac0 ebdfd2 f8f2e6'))
    c.camada('mar2',bancos(1408,46,55,NU,9,(170,320),(22,46)),.52,-32,4)
    c.terra,_=chao(LARG,CHAO+BARRA,541,ar(P_LAJE,'c99aa8',.12),P_MATO,tam=26,centro=82+BARRA,meia=38,solta=20,mistura=ar(P_AREIA,'c99aa8',.12),poucas=.36,var=.6,gasto=.2,junta=.8,irreg=.6,fixa=PASSA(-1,88,42)+FIM(84));corte(c.terra,170+BARRA,P_PEDRA[:7],'8a7f94',56);yb=beira(c,1541,[(-60,40,-14),(180,60,-15),(336,84,-20),(700,90,-17),(976,84,-22),(1170,90,-15),(1440,60,-12),(1584,84,-21),(1760,50,-12),(1990,60,-16),(2140,50,-20)],[(57,34,16),(548,38,17)],NU);c.manchas(4,164,'1d3a50',.24,11,55,64,.50,0)
    p=c.poe;ga=c.grupo();g=c.grupo();A=lambda *a,**k:arv(c,ga,*a,**k);pb=lambda k,x,dy,d=1.8:(g.poe(peca(k),x,dy,raiz(peca(k),d,3,7,.9,.03)),c.sombra(peca(k),x,dy));cr=lambda k,x,dy:(p(peca(k),x,dy),c.LZ.append([x,dy-26,24,'#5fd0e0']))
    A('fly_Trees3_2',-116,5);A('fly_Tree1_1',2,5);pb('fly_Plant1_1',150,6,2.4);p(musga(coluna(88,1,7),8),212,7)
    A('fly_Trees3_2',446,6);p(balaustre(5),548,27,False);p(peca('fly_Rock_grass_shadow3'),494,10);pb('fly_Bush1_1',610,9)
    # marco: a árvore rosa do cristal
    af=np.array(folha('ceus-arte.js','arvores'));af[...,3]=np.where(af[...,3]>140,255,0);L=[af[320:480,i*160:(i+1)*160] for i in range(6)];m=np.any([a[...,3]>0 for a in L],0);ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0];ro=np.concatenate([a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1] for a in L],1)
    c.quadros([(ro[:-26],6,704,4,7)]);p(rocha(silhueta(136,30,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*.86,7,4,20),65,P_PEDRA,20,musgo=P_MATO[3:]),704,9);c.LZ.append([706,-92,42,'#7fe0de']);pb('fly_Plant3_1',802,7);p(musga(coluna(94,0),11),852,7);cr('fly_Crystael1',876,8)
    # marco: o dragão antigo, pousado atrás da pedra
    ga.poe(peca('fly_Dragon_small')[:-24],1162,0);p(rocha(silhueta(176,40,lambda u:math.sin(math.pi*min(1,max(0,u)))**.45*.86,5,4,20),63,P_PEDRA,22,musgo=P_MATO[3:]),1162,9)
    cr('fly_Crystael5',1276,8);p(musga(coluna(94,1,9),12),1316,7);braseiro(c,1356,11,'c',.8,44,'olPyre');p(peca('fly_Ruins_grass_shadow1'),1420,7);pb('fly_Plant2_1',1480,7)
    an=encurta(peca('olWing'),88,104);p(an,1748,16);p(santuario(),1894,22);pb('fly_Plant3_1',1812,8);pb('fly_Plant3_1',1980,7);A('fly_Tree1_1',2052,5);A('fly_Tree2_2',2150,4)
    c.fecha();passagem(c,-1,g2:=c.grupo());c.fecha();c.im['plano']=c.plano;ordena(c,ga,g,g2)
    # o fim do mapa: a colunata caiu por cima do caminho e o mato tomou conta
    bu=peca('fly_Bush1_1');b2=peca('fly_Bush2_1');rq=lambda a:raiz(a,1.6,2,7,.88,.05)
    barreira(c,c.grupo(),[(peca('fly_Rock_grass_shadow2'),2130,34,None),(musga(coluna(58,1,5),21),2100,62,None),(peca('fly_Ruins_grass_shadow3'),2152,108,None),(peca('fly_Ruins_grass_shadow4'),2112,134,None),(bu,2092,84,rq(bu)),(b2,2176,60,rq(b2)),(bu,2096,152,rq(bu)),(b2,2150,166,rq(b2)),(peca('fly_Rock_grass_shadow3'),2182,142,None),(bu,2136,176,rq(bu))])
    final(c,yb,1551,571,pal('2a3f58 34586a 43737a 5b8f88 86b096'),[('f7b8dc','ffe0ee'),('ff9ccc','ffd0e4'),('fff3de','ffffff')],17)
    c.sons=[['fogo',1356,110,.3],['queda',430,300,.18],['queda',1240,300,.18],['vento',1024,1400,.6]]
    return c
if __name__=='__main__': roda_vivo('altheon',[altheon1,altheon2],'Arte dos dois trechos de Altheon, feita com os objetos do atlas do jogo e a folha de árvores dos Céus.')
