# Mar sem Fundo (quest do nível 40, 24/12/2026): um mar guardado dentro de outro. Anda-se no leito, com a luz descendo de uma superfície que ninguém viu.
# 1: a mata de algas e o que os barcos deixaram cair. 2: o navio inteiro que pousou de lado. 3: a ossada do primeiro leviatã, onde o filho dele mora.
from mundos import *
import dungeon_nerethis as DN,pecas as PC
ARE=pal('1a3044 2c4a5a 4a6a70 748e88 a0ac96 c4c4a6 e0d8b8 f6f0d8')         # areia do fundo, clara e quente no meio do azul
ROC=pal('08121f 10233a 1c3a56 2e5674 4a7a94 74a0b0 a4c4c8 d6e8e0')         # rocha azul
ALG=pal('04181c 0a3030 125048 24785c 4aa470 88cc80 c8eca0')                # alga
COR=[pal('2c0c24 5c1c40 98305c d05870 f49488 ffd0b4'),pal('30140c 6c3014 ac5a20 e08c3c f8c470 fff0b8'),pal('1c1240 3c2478 6844b4 9c74dc ccb0f4 f4e8ff')] # coral
OSS=pal('1c2c3c 40586a 6c8894 9cb4b4 c8d8cc e8f0e0 fbfff4')
MA=pal('10101a 261c22 44302c 684a3a 8a6a4c ae9068 d0b88c')                 # madeira do naufrágio
FERR=pal('141018 34242a 5e3c34 8c5c40 b88858 dcb888')
AGU=pal('58c8e4 9ce8f0 dcfcf8')
CEU=firmamento('04122c 082448 0e4070 186898 2c94b8 58bcd0 9ce0dc',5,.9,.05,1024,292)
def raios(seed,n=9,w=1024,h=292):
    """raios de luz que descem da superfície e se perdem; em degraus de transparência"""
    r=random.Random(seed);o=vazio(w,h);yy,xx=grade(w,h);T=np.zeros((h,w))
    for k in range(n):
        x0=r.uniform(0,w);l=r.uniform(12,46);inc=r.uniform(.24,.40);s=r.uniform(.5,1.)
        for d in (-w,0,w):e=np.clip(1-np.abs(xx-x0-d+yy*inc)/(l*(1+yy/h*.8)),0,1)**.8;T=np.maximum(T,e*s)
    T*=np.clip(1-yy/h*1.02,0,1)**.9;q=np.floor(T*6+(bay(h,w)-.5)*.5)/6;o[...,:3]=pal('bcf0e8')[0];o[...,3]=(np.clip(q,0,1)*128).astype(np.uint8);return o
def kelp(h,seed,p=ALG,n=5):
    """moita de algas compridas: fitas que ondulam, com folhas dos dois lados e um bojo em cada nó"""
    r=random.Random(seed);W=int(n*17+44);o=vazio(W,h+4);L=sorted(((r.uniform(.6,1.),i) for i in range(n)))
    for q,(k,i) in enumerate(L):
        x=22+i*17+r.uniform(-5,5);a=r.uniform(3,7);f=r.uniform(.045,.07);fa=r.uniform(0,6);H=h*k;c=2+int(q>n*.45);C_=[]
        for y in range(int(H)):C_.append((x+a*math.sin(y*f+fa)*(y/H)**.6+(y/H)*r.uniform(-.1,.1),h+2-y))
        for y in range(8,int(H)-4,7):
            X,Y=C_[y]
            for s in (-1,1):
                l=r.uniform(7,13)*(1-.55*y/H)
                if (y//7+(s>0))%2:continue
                for d in range(int(l)):
                    u=d/l;g=int(round(2.6*math.sin(math.pi*min(1,u*1.1+.05))));cx,cy=int(X+s*d),int(Y-d*.62+4*u*u)
                    for e in range(-g//2,g//2+1):
                        if 0<=cx<W and 0<=cy+e<h+4:o[cy+e,cx]=[*p[min(6,c+(2 if e<=-g//2 else 1 if e<1 else 0))],255]
        for y,(X,Y) in enumerate(C_):
            for d in (-1,0,1):
                if 0<=int(X)+d<W and 0<=Y<h+4:o[Y,int(X)+d]=[*p[(c+2,c+1,c-1)[d+1]],255]
    return contorna(o,'03141a')
def coral(w,h,seed,cor_=0):
    """coral em galhos: cada galho engrossa na ponta e termina em pontinhos claros"""
    r=random.Random(seed);p=COR[cor_%3];W,H=w+20,h+12;b=Barro(W,H)
    def ramo(x,y,a,l,g,k):
        X,Y=x+math.cos(a)*l,y+math.sin(a)*l;b.tubo([(x,y,g),((x+X)/2+r.uniform(-3,3),(y+Y)/2,g*.92),(X,Y,g*.90)],k=2,z=r.uniform(-3,3));b.bola(X,Y,g*1.05,g*1.05,k=1)
        if k and Y>8:
            for q in range(r.choice((2,2,3))):ramo(X,Y,a+r.uniform(-.75,.75),l*r.uniform(.62,.86),g*.80,k-1)
    for q in range(3):ramo(W/2+(q-1)*w*.16,H,-math.pi/2+(q-1)*.42+r.uniform(-.1,.1),h*.36,4.6,3)
    a=b.pinta([p],seed,amb=.2,dif=.74,mancha=.10,limpo=3,pont=0);z=a[...,3]>0;t=z&~np.roll(z,2,0)&(ruido(W,H,3,3,seed)>.45);a[t,:3]=p[5];return recorta(contorna(a,'06101c')[:H])
def leque(R,seed,cor_=2):
    """gorgônia: leque de renda, com as veias que se abrem do pé"""
    p=COR[cor_%3];W,H=int(R*2.1)+6,int(R*1.35)+4;o=vazio(W,H);yy,xx=grade(W,H);c=W/2;dx,dy=xx-c,H-2-yy;a=np.arctan2(dy,dx);d=np.hypot(dx,dy*1.0)/(R*(1+.10*np.sin(a*7+seed)));m=(d<1)&(dy>=0)&(a>.22)&(a<2.92);v=(np.abs(((a*15+np.sin(d*9)*.6)%1)-.5)>.30)|(np.abs((d*R/6+np.sin(a*20)*.3)%1-.5)>.36)|(d<.12);m&=v|(d>.95);o[m]=tinta(np.clip(.44+.40*d-.10*(dx/R)+(fbm(W,H,8,8,seed,2)-.5)*.3,.05,.98),p,.1)[m];z=(np.abs(dx)<2.6)&(dy<R*.2);o[z]=[*p[2],255];return recorta(contorna(o,'06101c'))
def esponja(h,seed,cor_=1):
    """esponjas em tubo, abertas em cima"""
    r=random.Random(seed);p=COR[cor_%3];W=int(h*1.2)+18;b=Barro(W,h+4);T_=[]
    for q in range(4):x=W*(.2+.2*q)+r.uniform(-3,3);l=h*r.uniform(.5,.96);g=r.uniform(5.,8.);b.tubo([(x*.6+W*.2,h+4,g*.8),(x,h-l*.5,g*.95),(x+r.uniform(-4,4),h-l+5,g*1.1)],k=3,z=q%2*3,anel=(7,1.));T_.append((x,h-l+4,g))
    a=b.pinta([p],seed,amb=.2,dif=.72,mancha=.10,limpo=4,pont=0)
    yy,xx=grade(W,h+4)
    for x,y,g in T_:
        ys=np.where(a[:,int(np.clip(x,0,W-1)),3]>0)[0]
        if len(ys):z=((xx-x)/(g*.7))**2+((yy-ys[0]-3)/2.6)**2<1;z&=a[...,3]>0;a[z,:3]=p[0]
    return recorta(contorna(a,'06101c'))
def ancora(h=112,seed=3):
    """âncora de navio gigante cravada de lado, com ferrugem e craca"""
    W=int(h*.9);b=Barro(W,h+4);c=W/2;b.tubo([(c,18,5),(c,h-14,7)],k=2);b.tubo([(c-h*.24,26,4.2),(c+h*.24,24,4.2)],z=2,k=2);b.bola(c-h*.24,26,6,6,rz=6,z=2);b.bola(c+h*.24,24,6,6,rz=6,z=2);b.tubo([(c-h*.38,h*.62,3),(c-h*.32,h*.80,6.4),(c,h-8,8.4),(c+h*.32,h*.80,6.4),(c+h*.38,h*.62,3)],k=4)
    for q in (-1,1):b.chapa(forma(W,h+4,[(c+q*h*.41,h*.54),(c+q*h*.24,h*.66),(c+q*h*.34,h*.76)],seed,.8,8),z=2,esp=6,chanfro=3)
    b.bola(c,10,9,9,rz=5);b.fura(c,10,4.6,4.6,seed=seed);a=b.pinta([FERR],seed,amb=.18,dif=.72,mancha=.24,limpo=3);PC.hera(a,seed+3,ALG[1:],.25,(3,14),cheia=.7);a=nd.rotate(contorna(a,'080c14'),-19,order=0,reshape=True);a[...,3]=np.where(a[...,3]>127,255,0);a=recorta(a);return a[:int(a.shape[0]*.86)]
def navio(seed=5,W=430,H=176):
    """o navio que pousou de lado: casco de tábua com o rombo, costelas à mostra, convés inclinado e o mastro partido com a vela em farrapo"""
    b=Barro(W,H);m=forma(W,H,[(14,74),(60,92),(150,100),(270,98),(350,84),(410,54),(418,62),(398,120),(360,176),(70,176),(34,140)],seed,2,16);yy,xx=b.yy,b.xx;b.une(26*np.sqrt(np.clip(1-((yy-128)/62)**2,0,1))+4,m)
    q=silhueta(W,H,lambda u:.0,seed);v=((yy-(96+9*np.sin((xx-14)/404*math.pi)-.0*xx))/8.6);b.soma(np.where(m,-2.2*((v%1)<.16),0))
    for a_,c_,rx,ry in ((190,138,44,24),(306,132,20,14)):b.fura(a_,c_,rx,ry,seed=seed+a_,fundo=5)
    b.tubo([(14,74,4),(60,91,4),(150,99,4),(270,97,4),(350,83,4),(412,54,4)],z=24,k=1)
    b.tubo([(206,98,6.4),(196,50,5.6),(182,8,4.6)],z=2);b.tubo([(134,34,3),(190,30,3.6),(242,20,2.6)],z=5);b.tubo([(340,86,4.6),(356,60,4),(362,44,3.4)],z=2)
    a=b.pinta([MA],seed,amb=.16,dif=.72,mancha=.24,limpo=3);z=b.vao&(a[...,3]==0);a[z]=[*pal('06101c')[0],255]
    for k in range(7):
        x=152+k*13;s=np.abs(xx-x-6*np.sin((yy-114)/50*3))<2.0;s&=z;a[s,:3]=MA[3+(k%2)]
    ve=forma(W,H,[(136,36),(240,24),(236,58),(214,82),(200,64),(176,90),(156,70),(140,80)],seed+7,3,9);d=((xx-136)/11.)%1;z=ve&(a[...,3]==0);a[z]=tinta(np.clip(.52-.26*d-.0016*(yy-30)*1.6+(fbm(W,H,14,14,seed+8,2)-.5)*.3,.05,.95),pal('24404e 40626c 688c8c 98b4a8 c8d8c0'),.1)[z]
    for k in range(5):x=60+k*66;s=(np.abs(xx-x)<1.4)&(yy>84+k%2*4)&(yy<101)&(xx<356);a[s]=[*MA[5],255]
    s=(np.abs(yy-(83+8*np.sin((xx-14)/404*math.pi)))<1.4)&(xx>46)&(xx<336)&(ruido(W,H,30,4,seed)>.3);a[s]=[*MA[5],255]
    PC.hera(a,seed+9,ALG[1:],.42,(4,22),cheia=.8);return recorta(contorna(a,'060e18'))
def medusa(R,seed,n=6,p=None):
    """água-viva: o sino abre e fecha e as fitas seguem atrasadas. n quadros"""
    p=COR[seed%3] if p is None else p;L=[];W,H=int(R*2.6)+6,int(R*4.2);yy,xx=grade(W,H);c=W/2
    for k in range(n):
        u=k/n*2*math.pi;ab=1+.14*math.sin(u);o=vazio(W,H);rx,ry=R*ab,R*(.92-.12*math.sin(u));y0=R*1.05
        for j in range(5):
            x0=c+(j-2)*rx*.36;l=H-y0-4-abs(j-2)*R*.4
            for y in range(int(l)):
                X=x0+math.sin(y*.17-u+j*1.3)*(1+y*.05)-(x0-c)*.25*y/l;w_=1 if j%2 else 2
                for d in range(w_):
                    if 0<=int(X)+d<W and (y/l<.7 or y%3):o[int(y0+y),int(X)+d]=[*p[3 if (y//4)%3 else 4],255]
        X=(xx-c)/rx;Y=(yy-y0)/ry;m=(X*X+Y*Y<1)&(yy<y0+2.6*np.sin((xx-c)/rx*9)*.8);t=.60-.22*X-.34*Y*-.2+.26*np.exp(-((X+.35)**2+(Y+.6)**2)/.06)-.24*(Y>-.2)+.12*np.cos(X*8);o[m]=tinta(np.clip(t,.08,.98),p,.1)[m];L.append(contorna(o,'081828')[1:-1,1:-1])
    return np.concatenate(L,1),n
def cardume(w,h,seed,n,cor_='0e4070',f=.3):
    """peixes pequenos nadando juntos, ao longe"""
    r=random.Random(seed);o=vazio(w,h)
    for _ in range(n):
        x,y=r.randrange(w-12),int(h/2+r.gauss(0,h*.2));y=min(h-5,max(1,y));p=pal('2a7898 5cb4c8 b0e8e4')
        for dx,dy,k in ((0,0,1),(1,0,2),(2,0,2),(3,0,1),(4,0,1),(1,1,0),(2,1,0),(3,1,0),(6,-1,0),(6,1,0),(5,0,0)):o[y+dy,x+dx]=[*p[k],255]
    return nevoa(o,cor_,f)
def longe_(seed,cor_,f):
    """serras do fundo do mar, com a mata de algas e o vulto de um navio"""
    o=vazio(1024,210);r=random.Random(seed)
    for x,w,h in ((90,240,120),(330,200,84),(560,260,150),(800,180,96),(980,220,130)):base(o,HA.agulhao(w,h,seed+x,ROC,ALG[2:],.7,3,1.3,folga=70),x,212,True)
    for k in range(16):base(o,troca(kelp(r.randrange(50,120),seed+k,n=3),ALG),r.randrange(1024),212,True)
    return indexa(nevoa(o,cor_,f),16)
def meio_(seed,cor_,f,w=1408,nav=None):
    o=vazio(w,180);r=random.Random(seed)
    for k,x in enumerate(range(30,w,96)):base(o,(kelp(r.randrange(80,150),seed+k),rocha_mar(r.randrange(80,130),r.randrange(34,70),seed+k),coral(60,54,seed+k,k),kelp(r.randrange(60,120),seed+k,n=4))[k%4],x+r.randrange(-24,24),182,True)
    return indexa(nevoa(o,cor_,f),18)
def rocha_mar(w,h,seed,crav=1):
    a=monte(w,h,seed,ROC,ALG[2:],14)
    if crav:
        r=random.Random(seed);ys,xs=np.where((a[...,3]>0)&~np.roll(a[...,3]>0,3,0))
        for _ in range(3):
            if len(ys):q=r.randrange(len(ys));e=(esponja(16,seed+_,_),coral(24,20,seed+_,_+1))[_%2];t=vazio(a.shape[1]+40,a.shape[0]+24);cola(t,e,int(xs[q]+20-e.shape[1]/2),int(ys[q]+24-e.shape[0]+4));cola(t,a,20,24);a=recorta(t);ys,xs=np.where((a[...,3]>0)&~np.roll(a[...,3]>0,3,0))
    return a
def costelas(L,seed,alto=140):
    """as costelas do primeiro leviatã: arcos de osso que saem da areia aos pares. L=[(x, altura)]"""
    W=max(x for x,_ in L)+90;H=alto+10;b=Barro(W,H)
    for i,(x,h) in enumerate(L):
        for q,z in ((1,-6),(-1,6)):b.tubo([(x-10*q,H+4,7.4),(x-22*q,H-h*.5,6.6),(x-6*q,H-h*.92,5.2),(x+20,H-h,3.4)],z=z,k=1,fio=1.2,seed=seed+i)
    b.tubo([(8,H-L[0][1]*.94,7)]+[(x+18,H-h+1,8.4) for x,h in L]+[(W-6,H-L[-1][1]*.7,5)],z=8,k=3,anel=(15,3.2));a=b.pinta([OSS],seed,amb=.2,dif=.74,mancha=.14,limpo=3);PC.hera(a,seed+3,ALG[1:],.26,(4,18),cheia=.7);return recorta(contorna(a,'0a1420')[:H])
def cranio(seed=7,f=1.):
    """o crânio do primeiro leviatã, de queixo aberto, mais alto que uma casa"""
    W,H=236,140;b=Barro(W,H);b.bola(166,54,58,46,rz=34,k=8);b.tubo([(150,58,34),(96,70,24),(40,84,15),(14,92,8)],k=10,ach=.8);b.tubo([(188,86,16),(150,122,13),(96,128,10),(44,126,7)],z=-4,k=5);b.cava(150,44,19,16,22,-.2);b.cava(64,70,9,5,10);b.cava(196,58,14,20,14)
    for k in range(9):x=30+k*12.5;y=94-.02*(x-90)+k*.4;b.tubo([(x,y-4,4.2),(x-2,y+9+(k%3)*2.4,1.2)],z=9,k=1)
    for k in range(6):x=58+k*15;b.tubo([(x,124,3.8),(x-2,113-(k%2)*3,1.1)],z=5,k=1)
    b.pedra(seed,30,2.4,fino=.5,junta=1.2)
    for P_ in ([(190,16,9),(214,4,6),(232,4,2)],[(206,32,8),(226,28,5),(235,34,2)]):b.tubo(P_,z=6,k=4)
    a=b.pinta([OSS],seed,amb=.17,dif=.76,mancha=.16,limpo=4);yy,xx=grade(W,H);z=(((xx-150)*.98+(yy-44)*-.2)/13)**2+((yy-44)/10.5)**2<1;a[z&(a[...,3]>0),:3]=pal('061020')[0];trinca(a,seed+3,OSS,9,comp=(10,30));PC.hera(a,seed+5,ALG[1:],.22,(4,20),cheia=.7);return recorta(contorna(a,'0a1420'))
def cena(chave,seed,elev):
    piso=terra_solta(seed+60,ARE,amb=.50,dif=.44,mancha=.14,onda_=2.6,passo=17,grao=.05,fraco=.42);H,W=piso.shape[:2];Y=np.broadcast_to(funduras(H,.34,.54)[:,None],(H,W));yy,xx=grade(W,H)
    a=fbm(W,H,46,18,seed+70,2);b_=fbm(W,H,40,16,seed+71,2);z=(np.minimum(np.abs(a-.5),np.abs(b_-.5))<.020)&(calmaria(seed=seed+72,fraco=.2)>.34)&(piso[...,3]>0);z=nd.binary_dilation(z);piso[z,:3]=np.clip(piso[z,:3].astype(float)*1.10+np.array([8,16,14]),0,255).astype(np.uint8)
    c=abre(chave,'04122c','08182a',CEU,[('*longe',longe_(3,'2c94b8',.62),.18,-206),('n',.24,-60,56,'58bcd0',.24,-4,39),('*meio',meio_(7,'1c749c',.44),.36,-176),('n',.44,-36,42,'4cb0c8',.20,10,47)],piso,ARE,seed,elev,'d8f8e8',ARE[3:7]);return c
def comum(c,seed,X=None):
    r=random.Random(seed)
    def extra(q,k,w):return (coral(18,14,seed+k,k),esponja(15,seed+k,k+1),leque(11,seed+k,k+2))[k//3%3]
    beira(c,seed,ROC,48,(lambda x:X-150<x<X+150) if X else (lambda x:False),(12,24),extra)
PT=pal('03080f 06121e 0c2030 163448 24506a 5ca4b4')
def rod(seed):r=random.Random(seed);return (PT,[((troca(kelp(r.randrange(34,46),seed+k,n=6),PT),troca(coral(70,30,seed+k,0),PT),pedregulho(110,32,seed+k,PT))[(k+seed)%3],x,12) for k,x in enumerate((110,430,790,1120,1500))])
def acaba(c,seed,bol,sons):
    c.camada('*luz',raios(91),.12,-292,.6,.95);return fecha(c,sons,rod(seed),'2c94b8','9ce0dc','d8f8e8 9ce0dc',[('poeira',50,['d8f8e8','9ce0dc','ffffff'],-112,150),('brasa',26,['dcfcf8','9ce8f0'],-112,150)],('04122c','bcf4ec'))
def vivos(c,L):
    M=[];
    for x,y,R,k in L:a,n=medusa(R,k);M.append([a,n,x,y,5,(x*.17)%6])
    if M:c.quadros(M)
def algas(c,g,L):
    for x,dy,h,s in L:c.poe(kelp(h,s),x,dy)
def mar1():
    c=cena('mar1',21,[(-80,90,-7),(560,140,-6),(1180,130,-6),(1700,120,-6),(2090,80,-7)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,116)
    p(kelp(150,31,n=6),300,9);p(rocha_mar(130,64,33),420,10);p(coral(70,60,35,0),500,14);p(ancora(),640,12);p(leque(34,37,2),742,13);p(kelp(120,39),820,9);p(esponja(44,41,1),900,14)
    p(HA.agulhao(120,150,43,ROC,ALG[2:],.7,3,1.3),1080,8);p(coral(84,70,45,1),1170,14);p(leque(28,47,0),1000,14);p(DN.casco_virado(150,54,5),1330,14);p(recorta(C.barril(5)),1424,17);p(kelp(140,49,n=6),1480,9)
    p(rocha_mar(150,80,51),1660,9);p(esponja(38,53,2),1750,14);p(coral(60,50,55,2),1580,15);p(kelp(110,57),1850,9);saidas(c,140);arruma(c);vivos(c,((560,-52,13,0),(960,-40,17,2),(1260,-60,11,1),(1780,-46,14,0)));c.LZ+=[[640,-20,110,'#2c94b8'],[1080,-40,120,'#2c94b8'],[960,-70,60,'#9c74dc']]
    return acaba(c,7,None,[['vento',1024,1500,.3],['agua',1080,900,.5]])
def mar2():
    c=cena('mar2',47,[(-80,90,-7),(420,120,-6),(980,220,-5),(1640,120,-6),(2090,80,-7)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,216)
    p(navio(),960,10);p(rocha_mar(110,50,61),700,11);p(coral(66,56,63,1),770,15);p(kelp(130,65),610,9);p(leque(30,67,0),1190,15);p(esponja(40,69,0),1240,15);p(recorta(C.barril(7)),1150,18);p(recorta(C.caixote(7)),1118,19);p(recorta(C.caixote(9)),850,18)
    p(rocha_mar(140,90,71),300,9);p(coral(76,66,73,2),400,14);p(kelp(150,75,n=6),1340,9);p(leque(38,77,1),1430,13);p(HA.agulhao(130,130,79,ROC,ALG[2:],.6,3,1.3),1610,8);p(coral(80,64,81,0),1710,14);p(kelp(120,83),1820,9);p(esponja(44,85,1),1900,14);saidas(c,240);arruma(c);vivos(c,((520,-46,15,1),(1280,-54,18,2),(1500,-36,11,0),(1760,-60,13,1)));c.LZ+=[[960,-30,190,'#2c94b8'],[1280,-90,70,'#9c74dc']]
    return acaba(c,17,None,[['vento',1024,1500,.3],['agua',960,900,.5]])
def mar3():
    X=1250;c=cena('mar3',73,[(-80,90,-7),(440,120,-6),(X,240,-4),(1780,100,-6),(2090,80,-7)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,316,X)
    p(cranio(),X-176,14);p(costelas([(40,104),(96,122),(154,128),(212,118),(268,98)],91),X+120,12);p(coral(60,46,93,0),X-10,15);p(leque(26,95,2),X-306,15)
    p(kelp(150,97,n=6),260,9);p(rocha_mar(150,86,99),420,9);p(esponja(46,101,2),520,14);p(coral(80,66,103,1),610,14);p(HA.agulhao(110,120,105,ROC,ALG[2:],.6,3,1.3),760,8);p(kelp(120,107),860,9);p(leque(34,109,0),690,15)
    p(kelp(130,111),1640,9);p(rocha_mar(140,70,113),1760,10);p(coral(70,60,115,2),1850,14);p(esponja(40,117,0),1930,14);saidas(c,340,(-1,));p(HA.agulhao(170,150,119,ROC,ALG[2:],.6,3,1.3),2090,10);arruma(c);vivos(c,((350,-50,14,2),(940,-44,17,0),(1560,-58,13,1),(1700,-40,10,2)))
    c.LZ+=[[X,-40,200,'#2c94b8'],[X,34,190,'#2c94b8',.24],[X-168,-70,70,'#9ce8f0']];return acaba(c,27,None,[['vento',1024,1500,.3],['agua',X,900,.6]])
if __name__=='__main__':roda_vivo('mar',[mar1,mar2,mar3],'Mar sem Fundo (quest do nível 40).')
