# Mar sem Fundo (quest do nível 40, 24/12/2026): um mar guardado dentro de outro. Anda-se no leito, com a luz descendo de uma superfície que ninguém viu.
# 1: a mata de algas e o que os barcos deixaram cair. 2: o navio inteiro que pousou de lado. 3: a ossada do primeiro leviatã, onde o filho dele mora.
from mundos import *
import dungeon_nerethis as DN,nerethis as NE,pecas as PC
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
def topo_(a):
    """os pontos do alto da pedra onde o coral pode nascer: longe das quinas, que são íngremes"""
    ys,xs=np.where((a[...,3]>0)&~np.roll(a[...,3]>0,3,0));w=a.shape[1];q=(xs>w*.27)&(xs<w*.73)&(ys<a.shape[0]*.6);return ys[q],xs[q]
def rocha_mar(w,h,seed,crav=1):
    a=monte(w,h,seed,ROC,ALG[2:],14)
    if crav:
        r=random.Random(seed);ys,xs=topo_(a)
        for _ in range(3):
            if len(ys):q=r.randrange(len(ys));e=(esponja(16,seed+_,_),coral(24,20,seed+_,_+1))[_%2];t=vazio(a.shape[1]+40,a.shape[0]+24);cola(t,e,int(xs[q]+20-e.shape[1]/2),int(ys[q]+24-e.shape[0]+4));cola(t,a,20,24);a=recorta(t);ys,xs=topo_(a)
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
PRA=pal('0c2a34 123e46 1c5650 2a705c 46906c 78b684 b4dca4')                  # capim do mar
PT=pal('03080f 06121e 0c2030 163448 24506a 5ca4b4')
CL=lambda a,k,s=(0,0,0):PC.luz_(a,k,s,1.)
def estrela(R,seed,cor_=0):
    """estrela-do-mar caída na areia, vista de cima"""
    p=COR[cor_%3];W,H=int(R*2.4)+4,int(R*1.5)+4;o=vazio(W,H);yy,xx=grade(W,H);x=xx-W/2;y=(yy-H/2)/.58;a=np.arctan2(y,x)+seed;d=np.hypot(x,y);l=R*(.42+.58*(np.abs(((a/6.283*5)%1)-.5)*2)**1.6);m=d<l;t=.70-.34*d/R-.10*(x+y)/R+.16*(((d*.9).astype(int)%3)==0);o[m]=tinta(np.clip(t,.05,.98),p,.1)[m];return recorta(contorna(o,'16202c'))
def do_mar(seed,escuro=0):
    """o que a maré junta nos cantos: concha, estrela, pedra rolada, osso de peixe e galho de coral"""
    r=random.Random(seed);L=[NE.concha(seed+k) for k in range(5)]+[pedra_solta(r.randrange(9,22),r.randrange(6,11),seed+k,(ROC if k%2 else ARE)[1:],8) for k in range(6)]+[estrela(7,seed,0),estrela(6,seed+2,1),estrela(6,seed+5,2)];L+=[deitada(tom(peca('dead_Bones_shadow1_%d'%k),(.80,.90,.98),'101828',.3),seed+k,.7) for k in (2,5)];return L
def leito(c,seed,L,trilha,ar_,p=ARE,mato=PRA,rede=.0,pedras=()):
    """areia em clareiras e capim do mar em volta, com pedra chata aflorando. rede: a malha de luz da superfície na areia"""
    T=chao_calmo(c,seed,p,mato,34,longe=ar_,tipo='terra',cam_=clareiras(seed,L,trilha,20,.16),mistura=np.clip(p.astype(int)*np.array([.86,.90,.98]),0,255).astype(np.uint8));H,W=c.terra.shape[:2];yy,xx=grade(W,H);Y=np.broadcast_to(funduras(H,.34,.54)[:,None],(H,W))
    g=(fbm(W,H,150,50,seed+2,3)-.5)*90;q=((Y+g+xx*.06)/13.)%1;f=fbm(W,H,120,40,seed+4,3);z=T&(q<.20)&(f>.42);c.terra[z,:3]=(c.terra[z,:3]*.86).astype(np.uint8);z=T&(q>=.20)&(q<.34)&(f>.42);c.terra[z,:3]=np.clip(c.terra[z,:3]*1.07+3,0,255).astype(np.uint8)   # ruga de maré só onde a areia é funda
    if rede:
        a=fbm(W,H,46,18,seed+70,2);b=fbm(W,H,40,16,seed+71,2);z=(np.minimum(np.abs(a-.5),np.abs(b-.5))<.017)&(fbm(W,H,160,60,seed+72,3)>.46);c.terra[z,:3]=np.clip(c.terra[z,:3]*(1+rede*.5)+np.array([20,40,36])*rede,0,255).astype(np.uint8)
    for k,(x,y,w,h) in enumerate(pedras):a=desgasta(lajedo(w,h,seed+k*7,ROC[:7],mato),seed+k,.44,3,mato[1:],.52);sombra(c.terra,x+MARGEM,y+BARRA,w*.52,4,.62);base(c.terra,a,x+MARGEM,y+BARRA)
    return T
def ceu_do_mar(cores,seed,brilho_,n=26):
    """a água vista de baixo: a superfície acesa no alto, com riscos de onda, e o azul que vai fechando"""
    s=firmamento(cores,seed,.9,.05,1024,300);r=random.Random(seed);p=pal(brilho_)
    for k in range(n):
        y=int(4+58*(k/n)**1.4);x=r.randrange(1024);l=r.randrange(20,120)
        for j in range(l):
            Y=y+int(1.6*math.sin(j*.12+k));X=(x+j)%1024
            if 0<=Y<300:s[Y,X,:3]=p[min(len(p)-1,1 if 4<j<l-4 else 0)]
            if 0<=Y+1<300 and l>50 and 8<j<l-8:s[Y+1,X,:3]=p[0]
    return s
def fundo_do_mar(c,seed,AR,s,f,L=lambda a:a,sol=.9,vulto=None):
    """a superfície, a luz que desce, as serras, a mata de algas, os cardumes e o recife de trás, cada um mais perto da cor da água"""
    r=random.Random(seed);c.camada('ceu',indexa(s,40),.02,-300);c.camada('sol',raios(seed+91),.05,-292,.4,sol)
    o=vazio(1024,190)
    for x,w,h in ((90,250,150),(340,210,96),(560,280,176),(820,200,118),(1000,230,150)):base(o,HA.agulhao(w,h,seed+x,ROC,PRA[2:],.6,3,1.3,folga=60),x,192,True)
    if vulto is not None:base(o,vulto,440,150)
    c.camada('serra',L(indexa(nevoa(o,AR,f[0]),14)),.10,-186);c.camada('cardume',cardume(1024,70,seed+3,46,AR,.42),.14,-222,7.)
    o=vazio(1024,170)
    for k in range(20):base(o,kelp(r.randrange(60,150),seed+k,n=3),r.randrange(1024),172,True)
    for k in range(9):base(o,monte(r.randrange(70,150),r.randrange(18,44),seed+k*5,ROC,PRA[2:],12),r.randrange(1024),172,True)
    c.camada('mata',L(indexa(nevoa(o,AR,f[1]),14)),.19,-164);c.nevoa(.24,-60,54,AR,.30,-4,seed+39);c.camada('cardume2',cardume(1200,60,seed+5,30,AR,.22),.27,-190,-11.)
    o=vazio(1200,130)
    for k in range(12):x=int((k+r.uniform(.1,.9))*100);base(o,(rocha_mar(r.randrange(90,170),r.randrange(40,96),seed+k*3),leque(r.randrange(26,44),seed+k,k),coral(r.randrange(60,96),r.randrange(50,80),seed+k,k+1))[(k*2)%3],x,132,True)
    c.camada('recife',L(indexa(nevoa(o,AR,f[2]),18)),.32,-118);c.nevoa(.4,-46,42,AR,.24,7,seed+41)
    g=c.grupo(.50,1408)
    for k in range(17):
        x=int((k+r.uniform(.15,.85))*1408/17);q=k%4
        if q==2:a=L(indexa(nevoa(rocha_mar(r.randrange(70,130),r.randrange(30,64),seed+k*7),AR,f[3]),16));g.poe(a,x,14,[a.shape[0],0,0,3,0])
        else:a=L(indexa(nevoa(kelp(r.randrange(90,190),seed+k*11,n=3+k%3),AR,f[3]),12));g.poe(a,x,14,raiz(a,6.,4,11,.96,.0))
    c.nevoa(.62,-38,38,AR,.18,-5,seed+45)
def vivo_(a,s):
    """coral e esponja: poros, pontas gastas e o pé que some na areia, cada braço num ponto"""
    import bosque as BO
    a=recorta(BO.pe_solto(recorta(a),s,7)).copy();v=a[...,:3].astype(float);l=v.mean(-1,keepdims=True);t=.80+.36*fbm(a.shape[1],a.shape[0],9,9,s,3)[...,None];a[...,:3]=np.clip((l+(v-l)*.80)*t,0,255).astype(np.uint8);return desgasta(a,s,.46,3,PRA[1:],.66)
def poe_alga(c,x,dy,h,s,n=5,p=ALG):a=kelp(h,s,p,n);c.vivo(a,x,dy,raiz(a,6.5,4,10,.97,.0),c.ga if dy<14 else c.gb,.7)
def moitas_do_mar(c,L,p=PRA):
    for x,dy,k in L:a=B.moita(24+k%4*7,12+k%5*2,k,p[:7]);c.vivo(a,x,dy,raiz(a,1.8,2,6,.9,.05),c.gb,.7)
def saida_do_mar(c,x,seed,lado):
    """a passagem: duas costelas de baleia cravadas na areia, com coral no pé"""
    b=Barro(70,130)
    for q,z in ((0,-5),(1,6)):b.tubo([(16+q*14,134,7.5),(8+q*14,84,6.6),(20+q*14,34,5.),(50+q*12,6,2.8)],z=z,k=1,fio=1.4,seed=seed)
    a=b.pinta([OSS],seed,amb=.2,dif=.74,mancha=.16,limpo=3);a=desgasta(recorta(a),seed,.40,4,PRA[1:],.60);a=a if lado>0 else vira(a);c.em(a,x,14);c.em(recorta(coral(44,34,seed+3,0)),x-lado*26,18);c.em(recorta(esponja(22,seed+5,2)),x+lado*22,20);c.em(recorta(leque(16,seed+7,1)),x+lado*40,19)
def bichos(c,L):
    """águas-vivas: cada uma no seu tamanho, na sua altura e no seu ritmo"""
    M=[]
    for x,y,R,k in L:a,n=medusa(R,k);M.append([a,n,x,y,5,(x*.17)%6])
    if M:c.quadros(M)
def algas_do_alto(c,L,seed,p='040b16 071422 0b2030 102c40 163a4e 1e4a5c'):
    """moldura do alto: algas compridas que pendem da superfície, escuras e perto de quem olha. L=[(x, quantas fitas, comprimento)]"""
    g=c.grupo(1.15,1500,True,1);r=random.Random(seed);P=pal(p)
    for x,n,h in L:
        for k in range(n):a=kelp(int(h*r.uniform(.45,1.1)),seed+x+k,P,2+k%2)[::-1];g.pendura(indexa(a,8),int(x*1.15)+int((k-n/2)*26)+r.randrange(-6,7),-r.randrange(2,12),[0,a.shape[0],5.,4,0])
def acaba_mar(c,seed,AR,sombra_,sol,po,noite=None,rod=None,alto=(),luz=.8):
    rod=PT if rod is None else rod;assenta_tudo(c,seed,PRA if noite is None else noite[0]);moldura(c,seed+3,PRA if noite is None else noite[0],rod,sombra_,sol,n=80,po=po,noite=None if noite is None else noite[1])
    if hasattr(c,'brilho'):c.op('l',c.brilho)
    if alto:algas_do_alto(c,alto,seed+9)
    c.camada('luz',raios(seed+5,7),.62,-292,1.2,luz);c.nevoa(1.05,20,140,AR,.12,14,seed+2,frente=True);c.solta('brasa',22,['dcfcf8','9ce8f0'],-112,150)
def mar1():
    """as águas rasas: manhã clara, a luz inteira entrando, e o que os barcos deixaram cair"""
    AR='6cc4cc';c=Sitio('mar1',AR,'123040',sx=.40,sy=.30,k=(.62,.74,.82),luz=lambda a:CL(a,(.96,1.02,1.0),(4,8,8)))
    fundo_do_mar(c,201,AR,ceu_do_mar('dcf8e4 b0ece0 80dcdc 54c4d0 3cacc4 3ca4c0 58b8c8 84d0d0',5,'9ce8e4 f4fff4'),(.66,.52,.38,.22),lambda a:CL(a,(1.05,1.05,1.0),(10,14,12)))
    leito(c,411,[(120,92,190,52),(620,100,260,60),(1120,88,240,56),(1620,100,270,58),(2000,92,150,48)],(94,34,40),(AR,.34),rede=.9,pedras=((330,60,96,24),(870,132,120,30),(1390,54,84,20),(1830,120,104,26)))
    margem_de(c,1111,ROC,[(-70,70,-15),(260,110,-18),(640,60,-11),(900,100,-20),(1320,70,-12),(1640,110,-19),(2140,60,-13)],PRA,'123040',luz='f0fff0')
    espalha(c,np.ones(c.terra.shape[:2],bool),do_mar(31),33,54,k=.74);E=c.em;W_=lambda a,s,q=.6:desgasta(a,s,.40,5,PRA[1:],q);saida_do_mar(c,18,3,-1)
    poe_alga(c,150,6,170,31,6);poe_alga(c,196,10,120,33,4);E(rocha_mar(150,74,35),286,11);E(vivo_(coral(74,62,37,0),74),360,17);poe_alga(c,420,8,96,39,3);E(W_(ancora(126),41),560,15);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),556,86,43,ROC,18,(14,26),4);E(recorta(leque(30,45,2)),638,20);E(recorta(R_('vasos')),476,18)
    poe_alga(c,730,6,186,47,6);poe_alga(c,778,9,140,49,4);E(HA.agulhao(150,190,51,ROC,PRA[2:],.7,3,1.3),900,9);E(rocha_mar(110,44,53),980,16);E(vivo_(esponja(46,55,1),46),846,19);E(vivo_(coral(60,46,57,2),60),1030,20)
    E(W_(DN.casco_virado(176,64,5),59),1230,15);E(recorta(C.barril(5)),1336,21);E(recorta(C.caixote(7)),1140,20);poe_alga(c,1380,7,150,61,5);E(rocha_mar(176,88,63),1560,10);E(vivo_(coral(86,72,65,1),86),1650,17);E(recorta(leque(26,67,0)),1480,20);poe_alga(c,1720,8,176,69,6);poe_alga(c,1764,11,110,71,3);E(rocha_mar(110,52,73),1870,12);E(vivo_(esponja(36,75,2),36),1930,19)
    moitas_do_mar(c,[(x,dy,k) for x,dy,k in ((90,20,1),(240,18,3),(410,20,5),(520,22,7),(680,18,9),(820,22,11),(1080,16,13),(1170,24,15),(1300,24,17),(1430,18,19),(1610,20,21),(1700,20,23),(1820,18,25),(1980,20,27))]);saida_do_mar(c,2032,4,1)
    bichos(c,((480,-52,12,0),(1080,-44,16,2),(1420,-56,10,1),(1800,-48,13,0)));acaba_mar(c,1190,AR,('0a3048',.24),('e8fff0',.20),('f4fff4','bcf0e8'),alto=((300,6,84),(980,5,64)));c.sons=[['vento',1024,1500,.3],['agua',1080,900,.5]];return enxuga(c)
def mar2():
    """o recife do navio: meio da tarde, água azul, e o casco inteiro que pousou de lado"""
    AR='3c84b4';c=Sitio('mar2',AR,'0a1c34',sx=-.46,sy=.30,k=(.54,.62,.78),luz=lambda a:CL(a,(.84,.92,1.02),(0,6,18)))
    L=lambda a:CL(a,(.90,.96,1.02),(0,4,10));fundo_do_mar(c,301,AR,ceu_do_mar('88d4e4 58b4d4 3890c0 2870a8 205c98 205890 2c6ca0 4488b4',25,'6cc4dc c4f0ec'),(.66,.52,.36,.20),L,.8)
    leito(c,511,[(140,96,200,52),(560,88,250,56),(1000,102,300,62),(1500,90,250,56),(1960,96,180,50)],(92,32,42),(AR,.40),p=CL_p(ARE,(.80,.90,1.02),(0,4,14)),mato=CL_p(PRA,(.84,.90,1.10),(0,0,8)),rede=.6,pedras=((250,128,110,28),(700,52,90,22),(1290,60,100,24),(1660,134,120,30)))
    margem_de(c,2111,ROC,[(-70,70,-15),(200,90,-19),(560,70,-12),(980,150,-20),(1460,80,-13),(1740,100,-19),(2140,60,-13)],PRA,'0a1c34',luz='bcecf4')
    espalha(c,np.ones(c.terra.shape[:2],bool),do_mar(41),43,54,k=.74);E=c.em;W_=lambda a,s,q=.6:desgasta(a,s,.44,8,PRA[1:],q);saida_do_mar(c,18,5,-1)
    nv=W_(navio(),81,.55);E(nv,980,14);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),960,330,83,ROC,19,(12,24),5);E(vivo_(coral(80,66,85,0),80),770,20);E(recorta(leque(36,87,2)),1186,21);E(vivo_(esponja(48,89,1),48),1226,22);E(recorta(C.barril(7)),1130,24);E(recorta(C.caixote(9)),850,24);E(recorta(C.caixote(7)),1090,26)
    poe_alga(c,130,6,150,91,5);E(rocha_mar(170,104,93),240,10);E(vivo_(coral(90,74,95,2),90),350,17);poe_alga(c,430,7,186,97,6);poe_alga(c,474,10,130,99,4);E(HA.agulhao(130,150,101,ROC,PRA[2:],.7,3,1.3),590,8);E(vivo_(esponja(38,103,0),38),650,18);poe_alga(c,700,8,110,105,3)
    poe_alga(c,1330,6,180,107,6);poe_alga(c,1372,9,120,109,4);E(rocha_mar(150,70,111),1450,12);E(recorta(leque(42,113,1)),1540,16);E(vivo_(coral(66,58,115,1),66),1596,19);E(HA.agulhao(170,186,117,ROC,PRA[2:],.7,3,1.3),1730,9);E(vivo_(coral(84,60,119,0),84),1820,18);poe_alga(c,1900,7,160,121,5);E(recorta(R_('vasos')),1950,20)
    moitas_do_mar(c,((90,20,1),(170,22,3),(300,20,5),(520,20,7),(660,22,9),(820,24,11),(1040,24,13),(1270,22,15),(1400,20,17),(1500,22,19),(1660,18,21),(1780,22,23),(1870,20,25),(1980,20,27)),CL_p(PRA,(.84,.90,1.10),(0,0,8)));saida_do_mar(c,2036,6,1)
    bichos(c,((540,-54,14,1),(880,-62,11,0),(1280,-51,19,2),(1500,-39,11,0),(1640,-55,13,1)));acaba_mar(c,2190,AR,('041430',.30),('bcf0ff',.14),('d0f4ff','7cc8e0'),alto=((300,6,80),(640,4,60)),luz=.7);c.sons=[['vento',1024,1500,.3],['agua',960,900,.5]];return enxuga(c)
def CL_p(p,k,s=(0,0,0)):return np.clip(p.astype(float)*np.array(k)+np.array(s),0,255).astype(np.uint8)
def R_(k):return PC.R(k)
def mar3():
    """o abismo: a luz de cima quase não chega, e quem ilumina a ossada é o que vive nela"""
    X=1250;AR='1c3c6c';c=Noite('mar3','142a50','040a18',sx=.4,sy=.24,k=(.60,.66,.82),amb=(.52,.66,.92));L=lambda a:CL(a,(.62,.74,1.0),(0,2,14))
    fundo_do_mar(c,401,AR,ceu_do_mar('3c78a8 285c90 1c4478 143260 10284e 122a50 1a3660 284878',35,'3c78a8 7cb8d4',16),(.66,.50,.32,.16),L,.6)
    leito(c,611,[(160,94,200,54),(620,102,260,58),(X,92,330,66),(1780,98,240,56),(2040,92,120,46)],(94,34,38),('2c5080',.30),p=CL_p(ARE,(1.16,1.0,.82),(10,2,0)),mato=CL_p(PRA,(.80,.90,1.16),(0,0,10)),pedras=((420,54,100,24),(840,130,120,30),(1620,50,96,22),(1900,134,110,28)))
    margem_de(c,3111,ROC,[(-70,70,-15),(260,110,-20),(680,80,-13),(960,60,-18),(1560,70,-14),(1840,100,-20),(2140,60,-14)],PRA,'040a18')
    livre=lambda x:not X-240<x<X+240;espalha(c,np.ones(c.terra.shape[:2],bool),do_mar(51),53,46,k=.74,livre=livre);E=c.em;W_=lambda a,s,q=.6:desgasta(a,s,.38,6,PRA[1:],q);saida_do_mar(c,18,7,-1)
    E(W_(cranio(),131,.62),X-170,15);E(W_(costelas([(40,104),(96,122),(154,128),(212,118),(268,98)],91),133,.60),X+130,13);E(recorta(leque(30,95,2)),X-300,21);E(vivo_(coral(50,40,93,0),50),X+290,21);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),X-150,200,135,ROC,19,(12,26),6)
    G=[('4fe8d8',.62),('b48cf4',.62),('ffb070',.62)]
    def aceso(a,x,dy,k,r=110,alto=26):E(a,x,dy);c.acende(x,dy-alto,r,G[k][0],G[k][1],.9,int(r*.30),.8)
    poe_alga(c,130,6,170,97,6);E(rocha_mar(180,100,99),270,10);aceso(vivo_(esponja(50,101,2),50),380,17,1,130);aceso(vivo_(coral(90,76,103,1),90),500,15,2,130,40);poe_alga(c,590,7,150,105,5);E(HA.agulhao(130,160,107,ROC,PRA[2:],.6,3,1.3),720,9);aceso(recorta(leque(38,109,0)),800,17,0,120);poe_alga(c,880,8,130,111,4)
    c.fontes+=[(X-160,92,300,'e8d4a8',.42,.5),(X+180,92,300,'e8d4a8',.42,.5)]   # areia clara e quente na sala: o aviso azul da maré tem de saltar
    aceso(vivo_(coral(44,36,137,2),44),X-250,20,1,110);aceso(vivo_(esponja(34,139,0),34),X+250,21,0,120);c.acende(X-190,-60,170,'4fc8d8',.24,.9,None,.9);c.acende(X+60,-20,200,'4fb0f0',.42,.9,None,1.)
    poe_alga(c,1580,6,170,113,6);E(rocha_mar(160,84,115),1690,11);aceso(vivo_(coral(84,70,117,2),84),1790,16,1,130,36);aceso(vivo_(esponja(46,119,1),46),1880,18,2,120);E(HA.agulhao(160,170,121,ROC,PRA[2:],.6,3,1.3),1980,9)
    moitas_do_mar(c,((90,20,1),(190,20,3),(330,20,5),(440,22,7),(640,20,9),(780,20,11),(930,18,13),(1540,20,15),(1630,20,17),(1740,22,19),(1840,20,21),(1930,20,23)));saida_do_mar(c,2060,8,1)
    bichos(c,((330,-53,15,2),(660,-44,12,0),(980,-55,18,2),(1480,-52,14,1),(1700,-40,11,2)))
    for x,y in ((330,-54),(660,-44),(980,-56),(1480,-53),(1700,-40)):c.brilho.append([x,y+14,54,'#9c8cf4'])
    acaba_mar(c,3190,AR,('020814',.32),('4fe8d8',.07),('9ce8f0','6c9cd8'),noite=(ar(PRA,'14305c',.45),(.50,.62,.92)),rod=pal('030814 08121f 10203a 1a3052 28466e 4a7098'),alto=((500,5,74),),luz=.35);c.sons=[['vento',1024,1500,.3],['agua',X,900,.6]];return enxuga(c)
if __name__=='__main__':roda_vivo('mar',[mar1,mar2,mar3],'Mar sem Fundo (quest do nível 40).')
