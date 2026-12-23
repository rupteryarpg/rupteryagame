# Cursed, o cemitério de Morvane. Alameda das Velas: crepúsculo roxo e carmim com o sol baixo à direita; portão de ferro, árvore dos
# lampiões, capela de vitral aceso e os dois anjos do fim. Fundo do Cemitério: noite azul-petróleo com a lua à esquerda; campanário
# afundado no lago, árvore de raiz gigante e o rei esqueleto, cuja mão fecha o caminho. Cada um tem o seu piso: calçada de pedra solta com
# lápides deitadas e folha seca; terra molhada com degraus de pedra musgosa e poças que espelham a lua.
from ceus import *
import pecas as PC, dungeon_cursed as DC
from cnossos import Noite, capim_da_frente
P_CAP=pal('0e0b1e 1a1632 2a2348 3d3460 524878 6c6292 8e84b0 b6aed0'); P_TEL=pal('0d0a1c 17122c 251d40 372b56 4c3c6c 685486'); P_FER=pal('0a0816 151128 28213f 423860 6a5c88 a898c0')
P_TRO=pal('120a14 221222 381f30 502f40 6b4250 8c5c60 b88880'); P_PED1=pal('1c1634 2c2548 3e3662 524a7a 685f90 8278a8 9e95be bcb3d4'); P_ROS=pal('1f152e 332440 4a3454 634868 7d5f7e 987894 b494aa ceb2c0')
P_REL=pal('170c22 280f2a 3e1530 561c38 72263e 923444 b44c4a d0705c'); LF=pal('3c1228 681a2e 982a36 c4463e e67048 faa462'); CERA=pal('5e4048 9a7466 ceac88 f0dab0 fff6de'); P_COL=pal('2c1a3c 3e2350 543062 6e4074 8c5484')
VID=[pal('5a0f2a 9c1a3c e03a4c ff8a74'),pal('32145a 6428a0 a052d8 e4a4ff'),pal('7a3410 c8701e f8b040 ffe896'),pal('10425e 1c789a 42b8cc b0f6f0'),pal('6a1a4c b03472 f068a0 ffb8cc')]
OS=pal('17182c 2a2f48 46506c 6e7e90 9cb0b0 c8d8cc eef8e8')
LAPIDES=['dead_Grave_shadow1_%d'%i for i in range(1,11)]
# ---------- pedra, ferro e vidro ----------
def ogiva(xx,yy,x0,a,mola,pe,k=1.7):
    """arco quebrado de meia largura a: reto do pé até a mola e em ponta daí para cima (a ponta fica 1,55 a acima da mola)"""
    X=np.abs(xx-x0);R=k*a;d=np.clip(mola-yy,0,None);return (yy<pe)&(X<a)&((X+R-a)**2+d**2<R*R)
def pinta(o,m,p,t,pont=.16):
    h,w=m.shape;o[m]=cheia(w,h,p,t,None,pont)[m]
def vitral(w,h,seed):
    """janela de duas lancetas e um óculo: medalhões com chama, fundo em losangos e barra colorida, com o chumbo entre os vidros.
       Devolve a janela com a moldura de pedra e a máscara do vidro"""
    o=vazio(w,h);yy,xx=grade(w,h);cx=(w-1)/2;a=w/2-1;m=ogiva(xx,yy,cx,a,1.55*a+1,h);pinta(o,m,P_CAP,.66-.10*(xx-cx)/a+(fbm(w,h,8,6,seed,2)-.5)*.3-.2*(~ogiva(xx,yy,cx,a-3,1.55*a+1,h-2)&(xx<cx)));b=m&~nd.binary_erosion(np.pad(m,1))[1:-1,1:-1];o[b,:3]=P_CAP[0]
    G=np.zeros((h,w),bool);fam=np.zeros((h,w),int);br=np.zeros((h,w));ch=np.zeros((h,w),bool);n=ruido(w,h,4,4,seed+1);l=(a-5.5)/2
    for s in (-1,1):
        x0=cx+s*(l+1.6);v=ogiva(xx,yy,x0,l,1.55*l+h*.30,h-4);d=nd.distance_transform_edt(np.pad(v,1))[1:-1,1:-1];G|=v;X=xx-x0;fam[v]=1;br[v]=(.42+.30*n)[v];los=((X+yy).round()%8<1)|((X-yy).round()%8<1);ch|=v&los&(d>2.6)
        z=v&(d<=2.6);fam[z]=np.where((yy//6+(s>0))%2,2,0)[z];br[z]=.72;ch|=v&(d>2.6)&(d<=3.4)
        for k in range(4):
            y0=h*.30+1.0*l+k*(2.1*l+2);r=np.hypot(X,yy-y0);q=v&(r<l-1.4);fam[q]=(3,4,0,3)[(k+seed)%4];br[q]=(.55+.25*n)[q];ch|=v&(r>=l-1.4)&(r<l-.5);q=v&(np.abs(X)<1.9*np.clip(1-(y0+2.5-yy)/7,0,1)**.7)&(yy>y0-5)&(yy<y0+3);fam[q]=2;br[q]=.97
    r=np.hypot(xx-cx,yy-h*.20);q=r<l*.86;G|=q;fam[q]=2;br[q]=(.6+.3*n)[q];ch|=q&(r>l*.40)&(r<l*.40+1);z=q&(r>l*.40);fam[z]=0;ang=np.arctan2(yy-h*.20,xx-cx);ch|=z&(np.abs(((ang/6.2832*8)%1)-.5)>.42)
    lu=np.clip(br+.18*(1-np.hypot((xx-cx)/a,(yy-h*.55)/(h*.6)))-.05,0,.999)
    for k,p in enumerate(VID):z=G&(fam==k);o[z,:3]=p[np.clip(lu*4+(bay(h,w)-.5)*.5,0,3).astype(int)][z]
    o[ch&G,:3]=pal('200c26')[0];return o,G
def rosacea(R,seed):
    """rosácea de doze pétalas com aro de aduelas"""
    w=2*R+13;o=vazio(w,w);yy,xx=grade(w,w);c=(w-1)/2;r=np.hypot(xx-c,yy-c);an=(np.arctan2(yy-c,xx-c)/6.2832)%1;m=r<R+6;pinta(o,m,P_CAP,.60+.16*((np.floor(an*20)%2)-.5)-.14*(yy-c)/R+(fbm(w,w,7,7,seed,2)-.5)*.25);o[m&(r>R+5),:3]=P_CAP[0];o[m&(r<R+1)&(r>=R),:3]=P_CAP[0];o[m&(np.abs(((an*20)%1)-.5)>.45)&(r>R+1),:3]=P_CAP[1]
    G=np.zeros((w,w),bool);k=np.floor(an*12).astype(int);f=np.abs((an*12)%1-.5);n=ruido(w,w,4,4,seed+1);L=2.6*f*r*.5236/1.0
    def poe(z,F,b):
        for i,p in enumerate(VID):q=z&(F==i);o[q,:3]=p[np.clip((b+.3*(n-.5))*4,0,3).astype(int)][q]
        G[z]=True
    s=r<R*.17;poe(s,np.full((w,w),2),np.full((w,w),.95));z=(r>R*.24)&(r<R*.62)&(f<.36-.10*(r<R*.36));poe(z,np.where(k%2,0,1),.80-.5*np.abs(r/R-.44))
    for j in range(12):
        q=(j+.5)/12*6.2832;d=np.hypot(xx-c-math.cos(q)*R*.79,yy-c-math.sin(q)*R*.79);z=d<R*.145;poe(z,np.full((w,w),2 if j%2 else 3),.85-.05*d)
    return o,G
def telha(m,seed,p):
    """ardósia em fiadas, com lascas fora do lugar e falhas"""
    H,W=m.shape;yy,xx=grade(W,H);Y=yy+(fbm(W,H,90,40,seed,2)-.5)*9;i=np.floor(Y/7).astype(int);X=xx+(i%2)*5.5+(np.random.RandomState(seed).rand(400)[i%400]*3);k=np.floor(X/11).astype(int);r=np.random.RandomState(seed+1).rand(997)[(i*131+k*17)%997];v=(Y/7)%1;u=(X/11)%1;t=.52+(r-.5)*.34-.30*(v>.80)+.16*(v<.16)-.22*(u<.10)+(fbm(W,H,80,60,seed+2,3)-.5)*.5;t=np.where(r>.965,.06,t);o=vazio(W,H);o[m]=cheia(W,H,p,t,None,.12)[m];return o
def contraforte(o,x,w,h,seed,p=P_CAP,agulha_=38):
    """contraforte com ressalto e pináculo; escurece a parede do lado de lá da luz"""
    H,W=o.shape[:2];yy,xx=grade(W,H);B=H-1;u=np.abs(xx-x);y=B-yy;l=np.where(y<h*.56,w/2,np.where(y<h*.56+7,w/2-(y-h*.56)*.45,w/2-3.2));m=(u<l)&(y<=h);t=y-h;pin=(t>0)&(t<agulha_)&(u<np.where(t<9,w/2-1.5,(w/2-4)*np.clip(1-(t-9)/(agulha_-9.),0,1)**.8+.7))|(np.abs(t-9)<1.6)&(u<w/2);m|=pin;projeta(o,m,-6,3,.62,5);a=alvenaria(m,seed,p,(8,12),(9,17),.2,1.4,0,.02);k=1+.26*np.clip((xx-x)/(w/2),-1,1);k=np.where((y>h*.56)&(y<h*.56+7),1.5,k);a[...,:3]=np.clip(a[...,:3]*k[...,None],0,255);a=contorna(a,'%02x%02x%02x'%tuple(p[0]))[1:-1,1:-1];z=a[...,3]>0;o[z]=a[z];return m
def capela(seed=5):
    """a capela gótica de lado: nave com quatro vitrais acesos entre contrafortes, telhado de ardósia que sai pelo alto e a torre com o portal,
       a rosácea e a sineira. Pé na última linha. Devolve (peça, [(vitral, x, y do pé)])"""
    W,H=556,262;B=H-1;o=vazio(W,H);yy,xx=grade(W,H);y=B-yy;p=P_CAP
    m=quebra(poligono(W,H,[(36,B-100),(430,B-100),(412,B-214),(74,B-214)]),seed,2.2,18);t=telha(m,seed+1,P_TEL);o[m]=t[m];z=m&(y>206);o[z,:3]=P_TEL[-1]
    f=m&(np.hypot((xx-190)/34.,(y-150)/22.)+(fbm(W,H,14,12,seed+2,3)-.5)*.9<1);o[f,:3]=pal('120a1c')[0];q=f&((xx.astype(int)%17<3)|(np.abs((y-xx*.0)%26)<2));o[q]=cheia(W,H,P_TRO,.45)[q] # rombo com os caibros
    m=(xx>=38)&(xx<432)&(y<=104);a=alvenaria(m,seed+3,p,(9,14),(16,34),.22,3.4,0,.03);k=np.clip(1.20-.30*(1-y/104.)+(fbm(W,H,90,50,seed+4,3)-.5)*.5,.4,1.3);a[...,:3]=np.clip(a[...,:3]*(np.floor(k*12+(bay(H,W)-.5)*.6)/12)[...,None],0,255);o[m]=a[m]
    z=m&(y<12);pinta(o,z,p,.44+.02*y+(fbm(W,H,12,5,seed+5,2)-.5)*.3);o[m&(np.abs(y-12)<1),:3]=p[5];z=(xx>=34)&(xx<434)&(y>=97)&(y<106);pinta(o,z,p,.80-.06*(105-y)+(fbm(W,H,16,4,seed+6,2)-.5)*.3);z=m&(y>=90)&(y<97)&(xx%13<6);pinta(o,z,p,.60-.05*(97-y));z=m&(y>=84)&(y<97)&(xx%13>=6);o[z,:3]=(o[z,:3]*.62).astype(np.uint8)
    V=[]
    for i,x in enumerate((88,184,280,376)):
        v,g=vitral(46,72,seed+7+i);X=x-23;Y=B-94;s=np.zeros((H,W),bool);s[Y:Y+72,X:X+46]=v[...,3]>0;projeta(o,s,-3,3,.6,3);cola(o,v,X,Y);pinta(o,(np.abs(xx-x)<26)&(y>=18)&(y<23),p,.82-.1*(22-y)/4);o[(np.abs(xx-x)<26)&(y>=15)&(y<18),:3]=p[1];q=v.copy();q[~g]=0;V.append((q,x-W//2,B-22-H+1))
    for i,x in enumerate((40,136,232,328)):contraforte(o,x,24,108,seed+20+i,agulha_=(34,52,30,46)[i])
    # torre
    m=(xx>=426)&(xx<550);a=alvenaria(m,seed+31,p,(10,15),(16,34),.22,3.0,0,.03);k=np.clip(.98+.36*((xx-426)/124.)-.22*np.clip(1-y/60.,0,1)+(fbm(W,H,80,60,seed+32,3)-.5)*.5,.4,1.35);a[...,:3]=np.clip(a[...,:3]*(np.floor(k*12+(bay(H,W)-.5)*.6)/12)[...,None],0,255);projeta(o,m,-9,0,.55,7);o[m]=a[m]
    for y0 in (70,134,212):z=(xx>=422)&(xx<554)&(y>=y0)&(y<y0+6);pinta(o,z,p,.84-.09*(y0+6-y)+(fbm(W,H,14,4,seed+y0,2)-.5)*.3);z=m&(y>=y0-4)&(y<y0);o[z,:3]=(o[z,:3]*.55).astype(np.uint8)
    for s in (-1,1): # sineira
        v=ogiva(xx,yy,488+s*22,14,B-178,B-146);e=nd.binary_dilation(v,iterations=3)&~v;pinta(o,e,p,.74);o[v]=0;q=v&((y.astype(int)%9)<4);pinta(o,q,P_TEL,.55-.05*(y%9))
    P=488
    for k,a_ in enumerate((33,28,23)):
        v=ogiva(xx,yy,P,a_,B-16-(38-a_)*.0-20,B-12);an=np.arctan2(B-36-yy,np.abs(xx-P)+.1);pinta(o,v,p,(.74,.40,.62)[k]+.12*((np.floor(an*7+k)%2)-.5)-.10*(xx<P)+(fbm(W,H,7,7,seed+40+k,2)-.5)*.2);b=v&~nd.binary_erosion(v,iterations=1);o[b,:3]=p[0]
    v=ogiva(xx,yy,P,18.5,B-36,B-12);porta(o,v,pal('140a18 26121e 44202a 653238 88483e aa6a52'),P_FER,ripas=6,sombra_=7);z=v&(y<15);o[z,:3]=pal('ffb050')[0]
    ro,g=rosacea(21,seed+51);w=ro.shape[0];cola(o,ro,P-w//2,B-100-w//2);q=ro.copy();q[~g]=0;V.append((q,P-W//2,B-100+w//2-H+1))
    for x in (430,547):contraforte(o,x,24,128,seed+60+x,agulha_=60)
    for i,(l,h_) in enumerate(((60,4),(53,8),(46,12))): # degraus
        z=(np.abs(xx-P)<l)&(y<h_)&(y>=h_-4);pinta(o,z,p,.60+.30*(y>=h_-1.5)+(fbm(W,H,12,3,seed+70+i,2)-.5)*.35)
    o=PC.tambores(PC.gasta(o,seed+83,(8,19)),seed+85,0,None,[(28,60),(122,150),(218,246),(314,342),(414,450),(530,556)],(9,18));PC.hera(o,seed+81,LF[:5],.52,(6,58),onde=(xx<150)|(xx>505)&(y<140));o=contorna(o,'0a0716')[1:,1:-1];return PC.recorte_de_sol(o,'ffb07c',(1,-1),.72,2),V
def barra_de_ferro(o,P,r=1.4,seed=1):tubo(o,P,P_FER,seed,casca=.15,fios=1)
def portao(seed=3):
    """o portão de Morvane: dois pilares de pedra com vigias aladas, o arco de ferro com volutas e a caveira no meio, uma folha fechada e outra entreaberta"""
    W,H=300,168;B=H-1;o=vazio(W,H);yy,xx=grade(W,H);y=B-yy;R=random.Random(seed);F=vazio(W,H);C=W/2
    arc=lambda x,e=0:B-84-e-34*(1-((x-C)/88.)**2)
    for e,r in ((0,2.0),(13,1.6)):barra_de_ferro(F,[(x,arc(x,e)+R.uniform(-.6,.6),r) for x in range(int(C)-88,int(C)+89,11)],seed=seed+e)
    for k in range(-6,7): # volutas entre as duas barras
        if abs(k)<1:continue
        x=C+k*13.2;yc=arc(x,6.5);P=[(x+math.cos(q*.7+(k>0)*3.14)*(4.8-q*.45),yc+math.sin(q*.7)*(4.8-q*.45)*(1 if k%2 else -1),1.) for q in range(10)];barra_de_ferro(F,P,seed=k+9)
    for k in range(-5,6):x=C+k*16;yt=arc(x,13);barra_de_ferro(F,[(x,yt+2,1.3),(x+R.uniform(-.6,.6),yt-9-3*(k%2),.7)],seed=k)
    def folha_(x0,x1,n,h0,h1,seed_,fecha=1.):
        L=[x0+(x1-x0)*i/(n-1.) for i in range(n)]
        for i,x in enumerate(L):
            h=h0+(h1-h0)*i/(n-1.);P=[(x+R.choice((-.6,0,.6)),B-3-(h-3)*j/6.,1.25) for j in range(7)];barra_de_ferro(F,P,seed=seed_+i);X,Y=int(round(P[-1][0])),int(B-h)
            for j in range(7):l=(1,2,3,2,1,1,1)[j]-1;F[max(0,Y-7+j),X-l:X+l+1]=[*P_FER[4 if j<3 else 3],255]
        for q in (.10,.46,.86):barra_de_ferro(F,[(x0+(x1-x0)*j/5.,B-3-(h0+(h1-h0)*j/5.)*q+R.uniform(-.7,.7),1.7) for j in range(6)],seed=seed_+int(q*99))
        for i in range(n-1):
            x=(L[i]+L[i+1])/2;h=h0+(h1-h0)*(i+.5)/(n-1.);r=abs(L[1]-L[0])*.42
            if r>2.4:barra_de_ferro(F,[(x+math.cos(q*.8)*r,B-3-h*.28+math.sin(q*.8)*r,.9) for q in range(9)],seed=i)
    folha_(66,C-3,10,58,76,seed+11);folha_(234,C+42,9,58,70,seed+31)
    m=np.hypot(xx-C,yy-arc(C,5))<15;pinta(F,m,P_FER,.58-.02*(xx-C)-.02*(yy-arc(C,5)));z=m&(np.hypot(xx-C,yy-arc(C,5))<12);F[z,:3]=P_FER[0];ca=amplia(peca('dead_Bones_shadow1_2'),1.35,OS,seed,detalhe=.06,suave=.4);cola(F,ca,int(C-ca.shape[1]/2),int(arc(C,5)-ca.shape[0]/2))
    cola(o,contorna(PC.tambores(F,seed+73,0,None,[(i,i+9) for i in range(60,238,9)],(19,30)),'07050f')[1:-1,1:-1],0,0)
    for s in (-1,1):
        x=C+s*108;m=(np.abs(xx-x)<19+(y<9)*3)&(y<86);a=alvenaria(m,seed+41+s,P_CAP,(10,15),(14,26),.25,2.4,0,.03);k=1+.24*np.clip((xx-x)/19.,-1,1)-.25*np.clip(1-y/40.,0,1);a[...,:3]=np.clip(a[...,:3]*k[...,None],0,255);z=(np.abs(xx-x)<24)&(y>=80)&(y<88);pinta(a,z,P_CAP,.80-.06*(88-y)+(fbm(W,H,9,4,seed,2)-.5)*.3);z=(np.abs(xx-x)<14)&(y>=88)&(y<92);pinta(a,z,P_CAP,.55)
        a=PC.gasta(contorna(a,'0a0716')[1:-1,1:-1],seed+51+s,(5,12));cola(o,a,0,0);v=tom(peca('watcher')[:42],(1.0,.92,1.05),'140e28',.25);base(o,v if s<0 else vira(v),int(x),B-88);PC.hera(o,seed+61+s,LF[:5],.60,(5,34),onde=np.abs(xx-x)<26)
    return PC.recorte_de_sol(recorta(o),'ffb07c',(1,-1),.66,1)
def pontas(o,seed,n,sep=22):
    """pontas de galho: pontos do desenho com quase nada em volta, espalhados"""
    m=o[...,3]>0;v=nd.uniform_filter(m.astype(float),7);ys,xs=np.where(m&(v<.20)&(v>0));r=random.Random(seed);L=[]
    for i in r.sample(range(len(xs)),len(xs)):
        if len(L)>=n:break
        if all(abs(xs[i]-a)+abs(ys[i]-b)>sep for a,b in L):L.append((int(xs[i]),int(ys[i])))
    return L
def rebrota(o,L,seed,p=LF,r=(8,15)):
    """tufos de folha vermelha que ainda resistem nas pontas dos galhos"""
    R=random.Random(seed)
    for i,(x,y) in enumerate(L):q=R.uniform(*r);folhagem(o,x,y,q,q*.62,p,seed+i,luz=(.6,-.8),dens=.9,folha=3)
def arvore_dos_lampioes(seed=7):
    """árvore morta enorme: tronco torcido com um oratório no oco, raízes que sobem o chão, dois braços que cruzam a tela e galhada que sai pelo alto"""
    W,H=476,262;B=H;o=vazio(W,H);R=random.Random(seed);p=P_TRO
    G=lambda P,s,**k:tubo(o,curva(P),p,s,casca=.62,luz=.35,**k)
    for x,y,a,q,rr,s in ((150,B-112,-2.0,52,6,3),(110,B-112,-1.4,44,5,5),(74,B-100,-1.6,24,3,7),(322,B-126,-1.4,54,6,9),(366,B-116,-1.7,44,5,11),(404,B-98,-1.5,22,3,13),(236,B-190,-1.9,60,8,15),(258,B-206,-1.0,56,7,17),(222,B-150,-2.3,58,7,19),(242,B-146,-.9,60,7,21)):galhos(o,x,y,a,q,rr,p,seed+s,4,.6)
    rebrota(o,[q for q in pontas(o,seed+71,34) if 44<q[0]<432],seed+73)
    for s,(x,a,b) in enumerate(((-30,-92,2),(-22,-62,4),(-34,-128,-2),(14,40,5),(26,78,3),(32,120,0),(-6,-24,6),(24,146,-2))):q=abs(a);G([(236+x*.55,B-38-abs(x)*.3,13),(236+x*.9+a*.28,B-20,10),(236+a*.72,B-9,6.4),(236+a,B+b,3.2)],seed+41+s)
    G([(230,B+4,46),(233,B-22,34),(236,B-52,27),(232,B-84,27),(228,B-112,20),(232,B-150,16),(244,B-196,12),(252,B-240,8),(248,B-270,6)],seed+61)
    G([(228,B-66,24),(212,B-92,21),(188,B-108,16.5),(152,B-116,12.5),(110,B-113,8.6),(70,B-101,5),(48,B-86,2)],seed+33);G([(238,B-70,24),(256,B-100,20),(286,B-119,16),(326,B-126,12),(368,B-118,8.4),(402,B-102,5),(428,B-84,2)],seed+35)
    yy,xx=grade(W,H);v=quebra(np.hypot((xx-236)/13.,(yy-B+46)/19.)<1,seed,2.4,9);e=nd.binary_dilation(v,iterations=3)&~v;o[e,:3]=np.clip(o[e,:3]*.7+p[5]*.35,0,255);o[v,:3]=pal('2a0e18')[0];q=v&(yy>B-44);o[q]=cheia(W,H,pal('4a1a1c 7a3420 b8622c f0a048'),.2+.6*np.clip((yy-B+46)/16,0,1)+(ruido(W,H,5,4,3)-.5)*.3)[q];base(o,amplia(peca('dead_Bones_shadow1_2'),1.05,CERA,3,detalhe=.05,suave=.3),236,B-30)
    for x,y,c_ in ((222,B-32,9),(228,B-29,15),(242,B-29,12),(250,B-32,18),(214,B-68,8)): # cera que escorre do oco
        for j in range(c_):X=int(x+math.sin(j*.5)*.8);o[y+j,X:X+(3 if j<c_*.6 else 2),:3]=CERA[3 if j%4 else 4];o[y+j,X+(2 if j<c_*.6 else 1),:3]=CERA[2]
    o=contorna(o,'0a0612')[1:-1,1:-1];return PC.recorte_de_sol(o,'ff9c74',(1,-1),.62,2)
def sentinela(k,f,seed,p,alto=57):
    """anjo encapuzado de pedra, colossal, sobre um bloco baixo"""
    a=amplia(peca(k)[:alto],f,p,seed,detalhe=.10,suave=.5);trinca(a,seed+1,p,7,comp=(10,34));w=int(a.shape[1]*1.12);h=20;b=vazio(w+10,h);yy,xx=grade(w+10,h);m=np.abs(xx-(w+9)/2)<w/2-(yy<6)*0+(yy>=h-6)*3;b[m]=alvenaria(np.ones((h,w+10),bool),seed+3,p,(9,12),(16,28),.2,1.5,0,.02)[m];z=m&(yy<5);b[z]=cheia(w+10,h,p,.86-.05*yy)[z];b=PC.gasta(contorna(b,'0a0716'),seed+5,(6,14));o=vazio(b.shape[1],a.shape[0]+b.shape[0]-5);base(o,b,o.shape[1]//2,o.shape[0]);base(o,a,o.shape[1]//2,a.shape[0]);return o
# ---------- chão da alameda ----------
def campo_piso(seed,trilha,L,fixa=(),k=18.):
    """distância até a beira do piso (negativo = dentro): trilha que serpenteia e largos que se fundem nela"""
    H=CHAO+BARRA;yy,xx=grade(LARG,H);yy-=BARRA;xx-=MARGEM;c=trilha[0]+(linha(LARG,190,seed,3)-.5)*2*trilha[2];m=trilha[1]*(.72+.6*linha(LARG,110,seed+1,3))
    for x0,x1,ce,me in fixa:x=np.arange(LARG);u=onda(1-np.maximum(x0-x,x-x1)/150);c=c*(1-u)+(ce-BARRA)*u;m=m*(1-u)+me*u
    d=np.abs(yy-c)-m
    for x,y,rx,ry in L:e=(np.hypot((xx-x)/rx,(yy-y)/ry)-1)*ry;h=np.clip(.5+.5*(d-e)/k,0,1);d=d*(1-h)+e*h-k*h*(1-h)
    return d
def calcada(D,seed,p,p2,junta_,tam=(15,30),solta=13,falta=.035,luz=(.8,-.9),base_=None):
    """calçamento velho de pedra solta: cada pedra é abaulada, tem o seu tom e pega luz de um lado. O piso acaba pedra por pedra no meio do mato"""
    h,w=D.shape;I,d,dx,dy,L_,H_,_,n=PC._seixos(w,h,seed,lambda y:tam[0]+(tam[1]-tam[0])*min(1,max(0,(y-BARRA)/165.)),.54,3,3.4);r=np.random.RandomState(seed+3);e=nd.mean(D,I,np.arange(n));tem=(np.nan_to_num(e,nan=99)+(r.rand(n)-.5)*2*solta<0)&(r.rand(n)>falta);T=tem[I];tn=r.rand(n)[I];rosa=(r.rand(n)<.26)[I];gr=ruido(w,h,4,3,seed+5)-.5;man=fbm(w,h,150,50,seed+4,3)-.5
    l=(dx/L_-.5)*luz[0]+(dy/H_-.5)*luz[1];t=.50+(tn-.5)*.24+man*.46+gr*.12+.07*np.minimum(d,4)/4;t=np.where((d<2.6)&(l>.12),t+.17,t);t=np.where((d<2.6)&(l<-.14),t-.14,t);t=np.where((ruido(w,h,7,5,seed+6)>.86)&(d>3),t-.12,t);o=base_.copy();N=len(p);k=np.clip(t*N,1,N-1).astype(int);o[T,:3]=np.where(rosa[...,None],p2[k],p[k])[T];j=T&(d<.95);o[j,:3]=junta_[np.where(ruido(w,h,9,6,seed+7)>.55,1,0)][j]
    ant=np.zeros((h,w),bool)
    for q in range(1,5):u=np.zeros_like(T);u[q:]=T[:-q];z=~T&u&~ant;o[z,:3]=p[0] if q<2 else (o[z,:3]*.66).astype(np.uint8);ant|=z
    return o,T
def lapide_deitada(w,h,seed,p,cruz=1,racha=1):
    """lápide de caminho, vista deitada: moldura gravada, cruz ou caveira, letras gastas e um canto que se foi"""
    H=h+5;o=vazio(w+4,H);yy,xx=grade(w+4,H);v=yy/h;in_=(1-np.clip(v,0,1))*w*.05;X=xx-2-in_;L=w-2*in_;u=X/np.maximum(1,L);m=(u>=0)&(u<=1)&(yy<h);m=quebra(np.pad(m,3),seed,1.3,6)[3:-3,3:-3];r=random.Random(seed);cx,cy=r.choice((.02,.98)),r.choice((0,1.))
    if racha:m&=np.hypot((u-cx)*w/(h*1.1),(v-cy)*1.1)>r.uniform(.2,.5)
    n=(fbm(w+4,H,16,7,seed+1,3)-.5)*.5;t=.62+n-.10*v;ed=np.minimum(np.minimum(u,1-u)*w*.55,np.minimum(yy,h-1-yy));t=np.where((ed>2.2)&(ed<3.4),t-.26,np.where((ed>=3.4)&(ed<4.4),t+.10,t));gv=np.zeros_like(m);q=(v-.5)*h
    if cruz:gv|=(np.abs((u-.24)*w)<h*.36)&(np.abs(q)<1.3)|(np.abs((u-.20)*w)<1.9)&(np.abs(q)<h*.27)
    for k in range(3):gv|=(np.abs(q-(k-1)*h*.20)<.8)&(u>.42)&(u<.86-.1*(k==2))&(ruido(w+4,H,4,2,seed+k+3)>.36)
    t=np.where(gv&(ed>4.4),t-.34,t);t=np.where(np.roll(gv,1,0)&~gv&(ed>4.4),t+.12,t);o[m]=cheia(w+4,H,p,t,None,.12)[m];pe=np.where(m.any(0),H-1-m[::-1].argmax(0),-9);f=(yy>pe[None])&(yy<=pe[None]+3)&(pe[None]>h*.5);o[f]=cheia(w+4,H,p,.24-.04*(yy-pe[None]))[f];trinca(o,seed+9,p,1+w//50,comp=(8,20));return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def crava_lapides(c,L,p,seed,mus=None):
    """assenta as lápides no piso, com a junta escura e a sombra do lado de cá. L=[(x,y,larg,alt,cruz)]"""
    for i,(x,y,w,h,cz) in enumerate(L):
        a=lapide_deitada(w,h,seed+i*7,p,cz);H,W=a.shape[:2];X=x-W//2+MARGEM;Y=y-H//2+BARRA;s=c.terra[Y-2:Y+H+3,X-3:X+W+3];b=nd.binary_dilation(np.pad(a[...,3]>0,((2,3),(3,3))),iterations=2);s[b,:3]=(s[b,:3]*.52).astype(np.uint8);cola(c.terra,a,X,Y)
        if mus is not None:z=c.terra[Y:Y+H,X:X+W];q=(a[...,3]>0)&(fbm(W,H,9,5,seed+i,2)>.66);z[q]=cheia(W,H,mus,.3+.5*ruido(W,H,3,3,seed+i))[q]
def folhas_no_chao(c,L,seed,p=LF,dens=1.):
    """folha seca amontoada: montes com miolo cheio e folha solta em volta. L=[(x,y,rx,ry)]"""
    r=random.Random(seed);o=c.terra;SH=(((0,0),(1,0),(0,1)),((0,0),(1,0),(2,0),(1,1)),((0,0),(-1,1),(0,1)),((0,0),(1,0)),((0,0),(1,-1),(1,0)))
    for x,y,rx,ry in L:
        P=[]
        for _ in range(int(rx*ry*.34*dens)):a=r.random()*6.283;q=r.random()**.62*1.12;P.append((y+math.sin(a)*q*ry,x+math.cos(a)*q*rx,q,math.sin(a)*q,r.random()))
        P.sort()
        for Y,X,q,v,z in P:
            X=int(X)+MARGEM;Y=int(Y)+BARRA;k=max(0,min(len(p)-1,int((.52-.30*v+.42*(z-.5))*len(p))))
            for dx,dy in r.choice(SH):
                a,b=X+dx,Y+dy
                if 0<=a<LARG and 0<=b<o.shape[0]-1 and o[b,a,3]:
                    o[b,a,:3]=p[k]
                    if o[b+1,a,3] and z>.5:o[b+1,a,:3]=(o[b+1,a,:3]*.62).astype(np.uint8)
def cera_no_chao(c,L,seed):
    """poça de cera com tocos de vela acesos. L=[(x,y,larg,n)]"""
    r=random.Random(seed)
    for i,(x,y,w,n) in enumerate(L):
        W=w+8;H=max(8,w//3)+4;yy,xx=grade(W,H);m=quebra(((xx-W/2)/(w/2))**2+((yy-H/2)/(H/2-2))**2<1,seed+i,2.2,6);a=vazio(W,H);t=.72-.05*(yy-H/2)+(fbm(W,H,6,3,seed+i,2)-.5)*.4;a[m]=cheia(W,H,CERA,t)[m];b=m&~np.roll(m,-1,0);a[b,:3]=CERA[1];X=x-W//2+MARGEM;Y=y-H//2+BARRA;q=nd.binary_dilation(m)&~m;s=c.terra[Y:Y+H,X:X+W];s[q,:3]=(s[q,:3]*.62).astype(np.uint8);cola(c.terra,a,X,Y)
        for k in range(n):
            u=x+int((k-(n-1)/2)*w/(n+.6))+r.randrange(-1,2);h=r.randrange(5,11);v=vazio(5,h);v[:,1:4]=[*CERA[3],255];v[:,3,:3]=CERA[2];v[0,1:4,:3]=CERA[4];v[1:1+h//2,1,:3]=CERA[4];d=y+r.randrange(-2,3);X=u-2+MARGEM;cola(c.terra,v,X,d-h+BARRA);c.FG.append([u,d-h,.17,'v',22 if k==n//2 else 0])
        c.acende(x,y-6,64,'ffb050',.55,.62,None,0)
def ar_no_fundo(c,cor_,f,alcance=62.,ini=18):
    """o chão perto do horizonte já pega a cor do ar"""
    H=c.terra.shape[0];yy=np.arange(H)[:,None]-BARRA;q=np.clip(1-(yy+ini)/alcance,0,1)**1.3*f;q=(np.floor((q+(bay(H,LARG)-.5)*.045)*18+.5)/18)[...,None];q=np.clip(q,0,1);c.terra[...,:3]=(c.terra[...,:3]*(1-q)+pal(cor_)[0]*q).astype(np.uint8)
def derrama(c,V,x,dy,y0=14,comp=92,torto=-.34,abre=.5,f=.55):
    """a luz que atravessa o vitral cai no chão na forma dele: a janela deitada, inclinada e aberta em leque, em degraus de força"""
    T=c.terra;H=T.shape[0]
    for a,vx,_ in V:
        h,w=a.shape[:2]
        if h<60:continue
        for j in range(comp):
            u=j/comp;l=w*(.80+abre*u);cx=x+vx+j*torto;Y=int(dy+y0+j)+BARRA;s=min(h-1,int(h-1-u*(h-1)));X0=int(cx-l/2);xs=np.arange(int(l));sx=np.clip((xs/l*w).astype(int),0,w-1);r=a[s,sx];k=(1-u*.72)*f;B=BAYER[Y%4,(xs+X0)%4];q=np.floor(k*7+(B-.5)*.9+.5)/7;X=X0+xs+MARGEM;v=(r[:,3]>0)&(X>=0)&(X<LARG);X=X[v];g=T[Y,X,:3].astype(float);T[Y,X,:3]=np.clip(g*(1-q[v,None]*.35)+r[v,:3]*q[v,None]*.78,0,255)
def horizonte_de_torres(w,h,seed,p,cor_,f,n=7,alto=(26,64)):
    """vila ao longe: agulhas de igreja, telhados e ciprestes em silhueta sobre a colina. Repete na largura"""
    r=random.Random(seed);o=vazio(w,h);yy=np.arange(h)[:,None];b=h-14-(linha(w,170,seed,3,True)-.4)*18;m=yy>=b;x=np.arange(w)
    for i in range(n*3):
        cx=int((i+r.random()*.8)*w/(n*3));A=r.uniform(*alto)*(1 if i%3==0 else .5);l=r.uniform(5,9) if i%3==0 else r.uniform(9,20);d=np.abs((x-cx+w//2)%w-w//2);y0=b[cx%w]
        m|=(d<l)&(yy>=y0-A*.5)|(d<l*np.clip((yy-(y0-A))/(A*.5),0,1))&(yy>=y0-A)&(yy<y0)
    for i in range(16):cx=r.randrange(w);A=r.uniform(12,30);d=np.abs((x-cx+w//2)%w-w//2);y0=b[cx%w];m|=(d<4.5*np.sin(np.pi*np.clip((yy-(y0-A))/A,0,1))**.6)&(yy>=y0-A)&(yy<=y0+2)
    t=.72-.55*(yy-b)/30+(fbm(w,h,40,10,seed+1,3,True)-.5)*.4;return nevoa(tinta(np.clip(np.broadcast_to(t,(h,w)),0,.99),p,.3,m),cor_,f)
# ---------- o que serve aos dois trechos ----------
_V={}
def arv(k):
    """árvore do atlas; as secas perdem a beira cortada reto da folha original"""
    if k not in _V:_V[k]=desquadra(peca(k),len(k)*7+3) if k in ('dead','dead2','thorn') else peca(k)
    return _V[k]
def fila(c,nome,w,seed,cor_,f,lista,n,grupos,alt,p_col,fracao,y,desce,desvio,lapides=0,seg=64,gira=0):
    """fileira de árvores ao longe que responde ao vento, com a colina e as lápides paradas na frente"""
    h=alt+20;m=np.roll(indexa(mata(w,h,seed,cor_,f,[arv(k) for k in lista],n,grupos,.42,desce),24),gira,1);c.faixa(nome,m,fracao,y,[int(h*.80),6,desvio,2,13],seg);g=vazio(w,h);cola(g,colina(w,34,seed+3,p_col,.78),0,h-34);r=random.Random(seed+5)
    for i in range(lapides):base(g,nevoa(peca(r.choice(LAPIDES)),cor_,f+.05),r.randrange(w),h-24+r.randrange(12),True)
    c.camada(nome+'_chao',indexa(g,24),fracao,y)
def funde(dst,src,x,y):
    """cola respeitando a transparência (sol, halo da lua)"""
    h,w=src.shape[:2];s=dst[y:y+h,x:x+w];a=src[:s.shape[0],:s.shape[1],3:].astype(float)/255;s[...,:3]=(s[...,:3]*(1-a)+src[:s.shape[0],:s.shape[1],:3]*a).round()
def vela_(c,x,dy,f=.8,raio=26,k='v'):
    """maço de velas derretidas, nunca igual ao vizinho: de quatro a sete, de alturas soltas, na mesma poça de cera"""
    r=random.Random(int(x)*7+3);n=r.randrange(3,7);w=n*5+8;H=26;a=vazio(w,H);yy,xx=grade(w,H);m=(((xx-w/2)/(w/2-1))**2+((yy-H+4)/3.4)**2<1)&(yy<H-1);a[m]=cheia(w,H,CERA,.62-.10*(yy-H+4))[m];L=[]
    for i in sorted(range(n),key=lambda i:abs(i-n/2)):
        u=int(4+i*5+r.randrange(-1,2));h=int(r.uniform(6,19)*(1-.25*abs(i-n/2)/n));b=H-4+r.randrange(-1,2);g=2+(r.random()<.35);a[b-h:b,u:u+g+1]=[*CERA[3],255];a[b-h:b,u+g,:3]=CERA[2];a[b-h:b-h+2,u:u+g+1,:3]=CERA[4];a[b-h+2:b-h//2,u,:3]=CERA[4]
        if r.random()<.6:q=r.randrange(3,max(4,h-2));a[b-h+1:b-h+1+q,u-1]=[*CERA[2],255]
        L.append((u+g/2.,b-h))
    a[...,:3]=(a[...,:3]*[.86,.74,.70]).astype(np.uint8);a=contorna(a,'2a1220');c.poe(a,x,dy)
    for i,(u,v) in enumerate(L):c.FG.append([int(x-w//2+u),int(dy-H+v),.2,k,raio if i==0 else 0])
    c.acende(x,dy-12,84,'ffb050' if k=='v' else '3fe0d0',f,.85,None,.75)
def pendente(c,x,y,h,g=None,f=.9):
    """lampião na corrente que balança preso no galho"""
    a,pf,l=DC.lanterna_corrente(h);(g or c.gb).pendura(a,x,y,pf,0,l);c.acende(x,y+h+6,104,'ffc060',f,.9,None,.62)
def almas(c,L):
    fa=fantasma('0');fb=fantasma('1');ff=fogo_fatuo();T=dict(f=(ff,'#4aa8e8',38),a=(fa,'#3fe0d0',34),b=(fb,'#b060f0',34));r=random.Random(len(L)*7);c.alma([(T[k][0],2,x,y,dx,6,13+r.random()*5,T[k][1],T[k][2]) for k,x,y,dx in L])
def fonte(c,x,dy):
    """fonte dos anjos: a água da bacia é viva e pinga da estátua. Devolve o que põe a água no lugar certo da fila"""
    fo=peca('font').copy();q=fo[...,:3].astype(int);m=(q[...,1]>q[...,0]+22)&(np.abs(q[...,2]-q[...,1])<34)&(np.arange(90)[:,None]>48);m=nd.binary_closing(m,iterations=1)&(fo[...,3]>0);fo[m]=0;c.poe(PC.recorte_de_sol(fo,'ffb07c',(1,-1),.5,1),x,dy);ys,xs=np.where(m);y0,x0=ys.min(),xs.min()
    ag=Rio.da_mascara(m[y0:ys.max()+1,x0:xs.max()+1],x-43+x0,dy-90+y0,1043);ag.mapa(vazio(LARG,HOR+28),0,dict(p='1b2f4c 24435c 2d5369 38697c 4c8894 6cb0b0 a0d4cc e4fff4'.split(),e=['e4fff4','a0d4cc'],v=[4,7],b='e4fff4'),fundo=2.2,raso=1.0,rasura=3,longe=0,beira_forte=.35);c.mapas.append(ag.p);n=len(c.mapas)-1
    return lambda:(c.op('a',n),c.op('g',[[x-23,dy-71,dy-23],[x+23,dy-71,dy-23],[x-15,dy-45,dy-18],[x+14,dy-45,dy-17]],'#a0d4cc'))
def frente(c,seed,rp,folhas_p,ex=(),dens=1.0,n=2,gira=0):
    """moldura: capim alto que balança e silhuetas na beira de baixo, galho escuro no alto"""
    c.camada('rodape',rodape(1700,seed,rp,dens=dens,extra=[(troca(a,rp,0,.9),x,y) for a,x,y in ex]),1.2,142,frente=True);capim_da_frente(c,seed+3,rp);c.camada('alto',np.roll(alto_escuro(1408,74,seed+5,rp[:4],(lambda o,x,y,s:folhagem(o,x,y,11,7,folhas_p,s,folha=3)) if folhas_p is not None else None,n),gira,1),1.15,topo=True,frente=True)
# ---------- trecho 1 ----------
def cursed1():
    c=Noite('cursed1','8c5484','0a0816',sx=-.55,sy=.30,k=(.60,.56,.70),amb=(.84,.79,.92));c.vaos=[336,912,1712];SX=322
    s=firmamento('16122e 221840 342056 4c2a66 6a3672 8e4676 b85a78 de7a78 f6a486',7,1.35,.06);funde(s,sol_nascente(43,pal('d8566a ec7070 f89a78 fcc090 ffe2b4')),SX-73,250-73);funde(s,PC.listras(1024,70,11,pal('6a3672 a04c78 e88478'),12,(70,230),(2,5)),0,196);c.camada('ceu',s,.03,-292)
    c.camada('nuvens',corre_nuvem(1024,96,13,ar(pal('2c1c4a 4a2a62 743c76 a8527e e07c7c'),'4c2a66',.1),5,(220,380),(40,76),luz=(.35,.9)),.05,-206,3.2);c.camada('torres',horizonte_de_torres(1024,100,21,pal('2e1c44 4a2c58 6a3c68 8a4e74'),'c06c80',.50),.10,-88);c.nevoa(.16,-62,46,'e8988c',.30,3,3)
    fila(c,'meio',1024,31,'8a4c7a',.62,['oak','dead','redtree','dead2','birch','dead'],10,4,108,pal('4e2e60 643a6a 7c4874 945880'),.24,-116,30,1.6,10);c.nevoa(.34,-54,48,'c07c90',.40,4.5,5)
    fila(c,'perto',1408,37,'4a2a56',.44,['dead','redtree','dead2','dead'],6,3,126,pal('2a1a40 3a2450 4c3058 623c66'),.5,-136,14,2.4,26);c.nevoa(.62,-40,44,'a06c90',.34,-6,8)
    # chão: a calçada abre em largo no portão, na árvore, na capela e nos anjos
    H=CHAO+BARRA;rv=aquieta(vazio(LARG,H)+255,1);k=relva(LARG,H,P_REL,41,.35);rv[...,:3]=P_REL[k];rv=aquieta(rv,256,3);D=campo_piso(43,(88,22,24),[(118,78,176,72),(610,88,176,66),(1318,58,306,98),(1990,82,176,72)],PASSA(1,88,48)+((0,60,88+BARRA,52),));c.terra,T=calcada(D,45,P_PED1,P_ROS,P_REL[:2],base_=rv);c.terra=PC.pisado(c.terra,47,.30)
    crava_lapides(c,[(214,120,80,25,1),(424,72,66,20,1),(520,138,88,27,0),(742,96,76,23,1),(872,64,60,18,0),(1010,122,84,26,1),(1156,150,90,28,1),(1496,132,86,27,0),(1604,84,70,21,1),(1790,118,82,25,1),(1900,62,62,18,0)],P_PED1,51,P_REL[2:])
    corte(c.terra,172+BARRA,P_CAP[:6],'0a0816',53)
    yb,cr=nossa_margem(c,[],1041,None,elevacoes=[(-70,70,-14),(336,84,-20),(610,120,-9),(912,84,-20),(1500,60,-8),(1712,84,-20),(1960,110,-10),(2140,60,-14)],limiar=-6);ar_no_fundo(c,'a8647e',.34)
    folhas_no_chao(c,[(20,24,60,10),(300,152,70,12),(420,22,80,10),(560,24,90,13),(700,30,80,12),(640,154,110,13),(800,150,60,10),(1000,26,60,9),(1070,156,90,12),(1430,150,70,9),(1130,18,70,7),(1262,20,60,6),(1390,17,50,7),(1470,20,40,6),(1650,30,70,10),(1600,156,90,12),(1840,30,60,9),(1960,152,110,13),(2130,60,40,12)],55);luz_na_crista(c,yb,'ff9c84',.55)
    E=c.em
    # chegada: o portão
    E(portao(),118,10,.5);c.acende(118,-60,150,'ff9c74',.20,.8,None,0)
    for x in (10,226):l=peca('votive');c.poe(contorna(l,'0a0716'),x,-44,False);c.LZ+=[[x,-55,34,'#ffd84a'],[x,14,40,'#ffb84a',.36]];c.acende(x,-54,110,'ffc060',.85,.9,None,.6)
    for i in range(4):E(PC.tambores(PC.gasta(tom(peca('rail' if i%3 else 'ruinrail'),(1.05,.9,1.1)),i+5,(5,11)),i+7,0,None,[(k,k+8) for k in range(0,32,8)],(14,22)),-26-i*32,6,.4)
    vela_(c,58,14);vela_(c,176,15);E(peca(LAPIDES[2]),266,9,.6)
    # marco: a árvore dos lampiões
    AX=626;t_=arvore_dos_lampioes();E(t_,AX,16,.34);
    for dx,y,h in ((-180,-90,26),(-138,-100,12),(-100,-104,40),(-62,-98,20),(66,-108,34),(108,-112,14),(142,-104,42),(178,-90,22)):pendente(c,AX+dx,y,h)
    for dx,dy in ((-78,15),(-34,19),(38,19),(88,16)):vela_(c,AX+dx,dy,.7)
    c.acende(AX,-24,90,'ff9a40',1.0,.9,None,.9);c.LZ+=[[AX,-22,26,'#ff9a3a'],[AX,20,44,'#ff9a3a',.36]];E(peca(LAPIDES[7]),438,9,.6);agua_=fonte(c,790,11)
    # marco: a capela
    CX=1318;cp,V=capela();assenta_largo(c,CX,12,276,9);c.poe(cp,CX,12,False)
    for a,vx,_ in V:c.LZ.append([CX+vx,_+12-36,46 if a.shape[0]>60 else 34,'#e86ab0' if a.shape[0]>60 else '#ffc070'])
    for dx in (170,250):vela_(c,CX+dx,15,.8)
    c.acende(CX+210,-14,90,'ffb050',.8,.9,None,.8);sa=peca('sarc');E(sa,1022,10,.6);vela_(c,1050,13,.6);E(peca('raven'),1100,13,.6);E(peca('vault'),1240,16,.5);E(peca(LAPIDES[0]),1398,15,.6);E(peca('fallen'),1444,16,.5)
    # fim: os dois anjos guardam a passagem
    PA=np.concatenate([P_CAP[:1],P_CAP[2:],pal('d6ccdf')]);a1=sentinela('angel',1.8,61,PA);a2=sentinela('angel2',1.8,63,PA);sol_=lambda a:PC.recorte_de_sol(a,'ffb07c',(1,-1),.66,2)
    for a,x in ((a1,1876),(a2,2050)):assenta_largo(c,x,11,44,7);E(sol_(a),x,11,.5)
    for x in (1826,1930,2008):vela_(c,x,15,.7)
    for x in (1964,2140):E(tom(peca('rail'),(1.05,.9,1.1)),x,4,.4);E(tom(peca('ruinrail'),(1.05,.9,1.1)),x+32 if x<2000 else x+30,4,.4)
    for k,x,d in ((1,1640,8),(4,1560,16),(5,1806,8)):E(peca(LAPIDES[k]),x,d,.6)
    cera_no_chao(c,[(54,158,22,3),(286,26,16,2),(470,32,18,2),(704,156,24,3),(840,28,14,1),(1000,156,20,2),(1480,30,20,2),(1660,154,22,3),(1868,156,18,2),(2010,158,24,3)],65)
    c.fecha();PC.deita_sombras(c);c.anoitece(230,120);derrama(c,V,CX,12,8,100,-.36,.7,.95);sombra_da_frente(c.terra,-BARRA,.34);c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.ga,yb,cr,[junco(9+i*2,1090+i,P_REL[2:],None,6,14) for i in range(3)],1091,(8,18));c.manchas(4,164,'ff9c80',.17,9,45,64,.50);c.manchas(4,164,'160c28',.34,-20,47,64,.46,0)
    agua_();c.im['plano']=c.plano;ordena(c,c.ga,c.gb,c.gc);relva_viva(c,1051,P_REL[1:],yb,lambda x:not(1040<x<1600 or 20<x<220 or 760<x<830),46,16,(4,10),.5,2.4)
    almas(c,[('f',-40,-22,40),('a',300,2,56),('b',470,4,46),('f',700,-24,56),('a',900,2,50),('f',1010,-26,60),('b',1660,4,60),('a',1760,3,50),('f',1960,-30,56),('b',2110,2,40)])
    c.op('h',c.FG);c.op('l',c.LZ);c.nevoa(.94,-40,54,'d08c9c',.26,12,11,frente=True);LB=peca(LAPIDES[1]);frente(c,71,pal('0a0716 140d24 221634 341f42 4c2a4c'),None,((LB,360,10),(peca('rail'),388,14),(peca('ruinrail'),420,14),(peca(LAPIDES[9]),1130,8),(peca('fallen'),1460,10)),n=1,gira=141);c.nevoa(1.04,16,150,'b87c98',.21,28,12,frente=True)
    c.solta('vagalume',22,[['ffc84a','fff4b0'],['ff8a5a','ffd8a0']],-70,150);c.solta('folha',34,[['982a36','e67048'],['c4463e','faa462'],['681a2e','b83c40']],-90,152);c.solta('poeira',16,['ffd8b0','e8a0a0'],-100,130)
    c.op('e','bando',17,-96,'#1a0f2a',9);c.op('e','olhos',14,'#ffb060',430,-30,3.4)
    c.sons=[['fogo',AX,200,.45],['fonte',790,170,.6],['fogo',118,140,.3],['fogo',1528,190,.4],['fogo',1960,170,.35],['vento',1024,1400,.5]];return enxuga(c)
# ---------- peças da noite ----------
P_NOI=pal('0a1020 131c32 1f2e48 2f4660 456079 638094 90aab2 c6d8d0');P_MN=pal('0b1422 122034 1b3046 294459 3b5b6c 557982 7e9f9b aec8b4');P_TER=pal('181526 252136 35324b 474764 5a5d7b 71788f 8f98a9 b6c0c6');P_CAS=pal('0a0f1c 141a2a 22283a 343a4e 4a5164 68707e 98a29e');SEI2=pal('17203a 2a3c56 44607a 6484a0 90aec0 c4d8d8')
def lua(R,p):
    n=R*2+1;yy,xx=np.mgrid[-R:R+1,-R:R+1];m=xx*xx+yy*yy<=R*R;t=.80-.20*(yy*.7-xx*.5)/R+(fbm(n,n,26,22,4,3)-.5)*.95;i=limpa(np.clip(t*len(p),0,len(p)-1).astype(int),5);W=int(R*3.6)|1;y2,x2=grade(W,W);d=np.hypot(x2-W//2,y2-W//2)/R;o=vazio(W,W);o[...,:3]=p[1];o[...,3]=degrau_alfa(np.clip(1-(d-1)/.8,0,1)**2*.7,bay(W,W),(0,26,56,90,124));o[o[...,3]==0]=0;a=W//2-R;s=o[a:a+n,a:a+n];s[m,:3]=p[i[m]];s[m,3]=255;return o
def campanario(seed=5):
    """a torre do sino que o lago engoliu: fiadas de pedra, vão aberto onde o sino ainda balança, agulha partida. Tomba para a esquerda"""
    W,H=150,250;B=H-1;o=vazio(W,H);yy,xx=grade(W,H);y=B-yy;c=84;p=P_NOI;l=38-y*.03;m=(np.abs(xx-c)<l)&(y<186);t=np.abs(xx-c)<np.where(y<186,0,(l+3)*np.clip(1-(y-186)/92.,0,1));tel=t&(y>=186)&(y<246-(xx-c)*.8+(ruido(W,H,6,6,seed)-.5)*16);a=alvenaria(m,seed+1,p,(9,13),(13,26),.26,2.6,0,.05);k=np.clip(1.34-.46*(xx-c+38)/76.+(fbm(W,H,50,50,seed+2,3)-.5)*.5,.45,1.35);a[...,:3]=np.clip(a[...,:3]*(np.floor(k*12+(bay(H,W)-.5)*.6)/12)[...,None],0,255);o[m]=a[m];te=telha(tel,seed+3,P_CAS);o[tel]=te[tel]
    for y0 in (36,98,182):z=(np.abs(xx-c)<l+4)&(y>=y0)&(y<y0+7);pinta(o,z,p,.84-.09*(y0+7-y)-.004*(xx-c)+(fbm(W,H,12,4,seed+y0,2)-.5)*.35);z=m&(y>=y0-4)&(y<y0);o[z,:3]=(o[z,:3]*.55).astype(np.uint8)
    for x0,a_,mo,pe,fu in ((c,19,66,43,1),(c-14,8,150,122,1),(c+14,8,150,122,1),(c-3,8,22,6,0)):
        v=ogiva(xx,yy,x0,a_,B-mo,B-pe);e=nd.binary_dilation(v,iterations=3)&~v;an=np.arctan2(B-mo-yy,xx-x0);pinta(o,e,p,.72+.14*((np.floor(an*5)%2)-.5)-.006*(xx-x0));b=nd.binary_dilation(v)&~v;o[b,:3]=p[0]
        if fu:o[v]=0
        else:o[v]=cheia(W,H,pal('081420 0e2a38 1a5058 3a9a90'),.1+.8*np.clip((yy-(B-mo))/22,0,1))[v]
    trinca(o,seed+5,p,8,comp=(12,40));PC.hera(o,seed+7,P_MN[1:],.50,(4,30));m=o[...,3]>0;z=m&(y<20+8*ruido(W,2,7,2,seed+9)[0]);o[z,:3]=np.clip(o[z,:3]*.7+P_MN[3]*.28,0,255);o=contorna(maior(o,1),'070b16')[1:-1,1:-1];d=(y[:,0]*.13).astype(int)
    for j in range(H):o[j]=np.roll(o[j],-int(d[j]),0)
    return PC.recorte_de_sol(o,'d8ecd4',(-1,-1),.72,2),int(-B*0)
def sino():
    """sino de bronze esverdeado, com o badalo"""
    w,h=23,26;o=vazio(w,h);yy,xx=grade(w,h);c=11;l=np.where(yy<5,1.6,np.where(yy<20,4+4.4*np.clip((yy-5)/15,0,1)**1.8+.6,10));m=(np.abs(xx-c)<=l)&(yy<23);t=.62-.05*(xx-c)-.02*yy+(ruido(w,h,4,4,3)-.5)*.3;t=np.where(np.abs(yy-19)<1,t-.25,np.where(yy>=20,t+.12,t));o[m]=cheia(w,h,pal('0c1a1c 1e3432 3a564a 648060 a0b482 e0e8b0'),t)[m];o[22:26,10:13]=[*pal('2a3c38')[0],255];return contorna(o,'070b16')
def arvore_de_raiz(seed=9):
    """árvore que as enxurradas descarnaram: o tronco começa acima da cabeça do herói e desce em raízes arqueadas, grossas como gente; por baixo dá para ver o lago"""
    W,H=400,262;B=H;o=vazio(W,H);p=P_CAS;C=200;E=ar(p,'1c3044',.45)
    G=lambda P,q,s,**k:tubo(o,curva(P),q,s,casca=.66,luz=-.35,**k)
    for s,(a,b,h) in enumerate(((-84,-12,52),(-42,-14,60),(30,-14,60),(70,-12,54),(112,-10,44))):G([(C+a*.18,B-78,11),(C+a*.55,B-h-12,9),(C+a*.92,B-34+b*.4,6),(C+a,B+b,3.4)],E,seed+s)
    for s,(x,y,a,q,rr) in enumerate(((180,B-206,-2.0,60,10),(222,B-200,-1.1,62,10),(196,B-236,-1.7,40,9),(176,B-176,-2.3,44,7),(228,B-168,-.9,44,7))):galhos(o,x,y,a,q,rr,p,seed+21+s*3,4,.6)
    G([(C,B-60,20),(C-2,B-80,31),(C+2,B-104,31),(C-5,B-134,27),(C+4,B-168,25),(C-4,B-206,22),(C-2,B-246,16)],p,seed+61)
    for s,(a,b,h,r0) in enumerate(((-150,-2,40,12),(-112,4,58,14),(146,-1,42,12),(106,5,58,14),(-66,8,66,13),(62,8,66,13),(-24,10,58,11),(27,9,56,10))):q=1 if a>0 else -1;G([(C+a*.13,B-98,r0+3),(C+a*.42,B-h-22,r0+1),(C+a*.76,B-h*.72-4,r0*.78),(C+a*.95,B-18+b,r0*.52),(C+a+q*8,B+b,2.6)],p,seed+41+s)
    yy,xx=grade(W,H);r=random.Random(seed) # nó do tronco e musgo do lado da lua
    for x,y,a,b in ((C-7,B-112,8,11),(C+12,B-86,6,8)):d=np.hypot((xx-x)/a,(yy-y)/b);v=d<.62;e=(d>=.62)&(d<1);o[v,:3]=p[0];o[e,:3]=np.clip(o[e,:3]*1.2+10,0,255)
    m=o[...,3]>0;z=m&~np.roll(m,1,0);z|=np.roll(z,1,0)&m;z|=np.roll(z,2,0)&m;z&=(fbm(W,H,26,20,seed+71,3)>.50)&(yy>B-150);o[z]=cheia(W,H,P_MN[2:],.35+.5*ruido(W,H,3,3,seed+73))[z];return PC.recorte_de_sol(contorna(o,'060a14')[1:-1,1:-1],'cfe6d2',(-1,-1),.62,2)
def ruina_gotica(seed=81,p=P_NOI):
    """o que sobrou da nave velha: um pano de parede com a janela vazia de pinázio partido, contraforte de um lado e o outro lado desabado"""
    W,H=160,186;B=H-1;o=vazio(W,H);yy,xx=grade(W,H);y=B-yy;c=80;x=np.arange(W);topo=np.where(x<70,172-(70-x)*.25,172-(x-70)*1.32)+(linha(W,15,seed,3)-.5)*20+(np.random.RandomState(seed).rand(W//11+2)[x//11]-.5)*11;m=(xx>22)&(xx<150)&(y<np.maximum(20,topo)[None]);a=alvenaria(m,seed+1,p,(10,15),(16,32),.26,3.2,0,.05);k=np.clip(1.20-.42*(xx-22)/128.-.20*np.clip(1-y/70.,0,1)+(fbm(W,H,70,50,seed+2,3)-.5)*.6,.45,1.4);a[...,:3]=np.clip(a[...,:3]*(np.floor(k*12+(bay(H,W)-.5)*.6)/12)[...,None],0,255);o[m]=a[m];b=m&(~np.roll(m,1,0)|~np.roll(m,2,0));pinta(o,b,p,.80+(ruido(W,H,5,3,seed+3)-.5)*.3)
    v=ogiva(xx,yy,c,29,B-64,B-20);e=nd.binary_dilation(v,iterations=6)&~v&m;an=np.arctan2(B-64-yy,xx-c);pinta(o,e,p,.70+.18*((np.floor(an*6)%2)-.5)-.003*(xx-c)+(ruido(W,H,6,5,seed+4)-.5)*.2);b=nd.binary_dilation(v)&~v&m;o[b,:3]=p[0];z=m&(np.abs(xx-c)<36)&(y>=14)&(y<20);pinta(o,z,p,.86-.1*(19-y)/5);z=m&(np.abs(xx-c)<36)&(y>=10)&(y<14);o[z,:3]=(o[z,:3]*.5).astype(np.uint8)
    q=v&((np.abs(xx-c)<2.4)&(y<78)|(np.abs(np.hypot(xx-c,y-88)-10.5)<2)&(xx<c+4)|(np.abs(np.hypot(xx-c+14.5,(y-62))-14)<1.8)&(y>62)&(xx<c));o[v&~q]=0;pinta(o,q,p,.62-.05*(xx-c)*.3+(ruido(W,H,5,5,seed+5)-.5)*.3);contraforte(o,24,26,128,seed+7,p,34);trinca(o,seed+9,p,9,comp=(12,40));PC.hera(o,seed+11,P_MN[1:],.46,(5,40));return contorna(maior(PC.gasta(o,seed+13,(9,19)),1),'070b16')
def dedo(o,J,r,p,seed):
    """dedo de esqueleto: falanges que afinam no meio, nó em cada junta e unha na ponta. J=[(x,y)...] do nó da mão à ponta"""
    n=len(J)-1
    for i in range(n):
        (a,b),(c,d)=J[i],J[i+1];k=r*(1-.17*i);tubo(o,[(a,b,k*1.10),(a+(c-a)*.22,b+(d-b)*.22,k*.74),(a+(c-a)*.55,b+(d-b)*.55,k*.62),(a+(c-a)*.82,b+(d-b)*.82,k*.70),(c,d,k*(.98 if i<n-1 else .30))],p[1:],seed+i*3,casca=.22,fios=2)
    H,W=o.shape[:2];yy,xx=grade(W,H)
    for i,(x,y) in enumerate(J[:-1]):
        k=r*(.92-.13*i);d=np.hypot((xx-x)/k,(yy-y)/(k*.92));m=d<1;t=.60-.20*(xx-x)/k-.28*(yy-y)/k+(ruido(W,H,4,4,seed+i)-.5)*.2;o[m]=cheia(W,H,p,np.clip(t,.15,.98))[m];e=m&(d>.84)&((yy-y)>-k*.2);o[e,:3]=p[0]
OSS=pal('14142a 2c3048 4c5268 7c8290 b0b6b0 dcdfc8 f8f6e0')
def mao_do_rei(seed=11):
    """a mão que fecha o caminho: vem de fora da tela pela direita e crava quatro dedos na terra. Devolve [(peça, x, y do pé)] do fundo para a frente"""
    L=[]
    for i,(y,x0,r) in enumerate(((38,2066,11.),(80,2054,12.4),(124,2056,12.6),(166,2070,11.6))):
        o=vazio(180,104);B=100;dedo(o,[(166,B-46-6*(i%2)),(114,B-72+4*(i%2)),(60,B-64+5*(i==3)),(28,B-32),(9,B)],r,OSS,seed+i*11);o=contorna(o,'0a0a1a')[1:-1,1:-1];q=PC.recorte_de_sol(o,'f4fbe4',(-1,-1),.5,1);L.append((q,x0+82,y+2))
    return L
def degraus(c,L,seed,p=P_NOI,mus=P_MN):
    """degraus baixos de pedra comida que cruzam o caminho: cada pedra tem o seu tamanho e afundou do seu jeito; tampo com musgo, face na sombra. L=[(x0,x1,y,arco)]"""
    T=c.terra
    for q,(x0,x1,y,ar_) in enumerate(L):
        r=random.Random(seed+q*13);x=x0;S=[]
        while x<x1:
            w=r.randrange(24,58);u=(x+w/2-x0)/(x1-x0)
            if r.random()>.13:S.append((int(x),int(y+ar_*math.sin(u*3.14)+r.uniform(-2,2)),w,r.randrange(9999)))
            x+=w+r.randrange(-2,3)
        for x,yb,w,s in S:
            h=r.randrange(11,16);e=r.randrange(7,11);W=w+8;H=h+e+6;yy,xx=grade(W,H);m=quebra((np.abs(xx-W/2)<w/2-np.clip(3-(yy-2),0,3)*.8)&(yy>=2)&(yy<h+e),s,1.6,6);top=m&(yy<h+(ruido(W,2,7,2,s)[0]-.5)*2.5);t=.64+(r.random()-.5)*.16+(fbm(W,H,10,5,s+1,2)-.5)*.42-.10*(xx/W);a=vazio(W,H);a[m]=cheia(W,H,p,.26+(fbm(W,H,8,6,s+2,2)-.5)*.26-.03*(yy-h))[m];a[top]=cheia(W,H,p,t)[top];b=top&~np.roll(top,1,0);a[b,:3]=p[-2];b=top&~np.roll(top,-1,0);a[b,:3]=p[5];g=top&(fbm(W,H,9,5,s+3,3)>.50);a[g]=cheia(W,H,mus,.40+.45*ruido(W,H,3,3,s+4))[g];trinca(a,s+5,p,1,comp=(6,14));a=contorna(a,'0a0f1c');X=x-4+MARGEM;Y=yb-h+BARRA
            sh=T[Y+4:Y+H+5,max(0,X-2):X+W+4];z=nd.binary_dilation(np.pad(a[4:,:,3]>0,((0,5),(2,2)))[:sh.shape[0],:sh.shape[1]],iterations=2);sh[z,:3]=(sh[z,:3]*.62).astype(np.uint8);cola(T,a,X,Y)
def cursed2():
    c=Noite('cursed2','0c1626','080b16',sx=.52,sy=.28,k=(.58,.62,.74),amb=(.76,.80,.90));c.vaos=[336,1392,1744];MX=196
    s=firmamento('0a1020 0e182c 14243c 1c3650 2a4e68 41707e 64928e 90b0a0 b8ccb0',17,1.45,.06);e_=estrelas(1024,170,19,70,'2a4a66 5a8090 b8d4d0 ffffff');s2=s.copy();m=e_[...,3]>200;s[:170][m]=e_[m];lu=lua(46,pal('9cb8a8 bcd2b8 dce6c8 f0f4dc fdfff0'));funde(s,lu,MX-lu.shape[1]//2,212-lu.shape[0]//2);c.camada('ceu',s,.03,-292)
    c.camada('nuvens',corre_nuvem(1024,100,21,ar(pal('16263e 223c56 385c70 5e8890 a4c4b4'),'1c3650',.1),6,(200,360),(36,70),luz=(-.3,-.9)),.05,-196,2.8);c.camada('torres',horizonte_de_torres(1024,96,61,pal('16283c 223c50 345666 4a727a'),'5c8890',.46,8,(24,70)),.10,-84);c.nevoa(.16,-60,44,'9cc4b8',.30,-3,13)
    fila(c,'meio',1024,131,'3c6474',.60,['dead','dead2','oak','dead','thorn'],9,4,108,pal('1c3246 28465a 3a606e 527c82'),.24,-116,30,1.6,12);c.nevoa(.34,-54,48,'8cbcb8',.38,4.5,15)
    fila(c,'perto',1408,137,'1c3248',.42,['dead2','dead','thorn'],6,3,126,pal('101c30 182a40 264058 3a5c70'),.5,-136,14,2.4,24);c.nevoa(.62,-40,44,'78a8ae',.32,-6,18)
    cam=clareiras(143,[(60,84,150,72),(560,62,170,86),(880,66,150,80),(1160,72,180,86),(1560,74,110,74),(1930,82,170,86)],(90,17,30),17,.08,PASSA(-1,88,48)+FIM(92));chao_calmo(c,145,P_TER,P_MN,26,longe=('5c8890',.30),cam_=cam,tipo='terra')
    H=CHAO+BARRA;w_=cam&(ruido(LARG,H,26,2.6,147)>.80)&(fbm(LARG,H,90,30,149,3)>.50);c.terra[w_,:3]=np.clip(c.terra[w_,:3]*.6+pal('8cb0ac')[0]*.34,0,255).astype(np.uint8) # a terra molhada pega a lua em riscos
    corte(c.terra,172+BARRA,P_NOI[:6],'080b16',151);degraus(c,[(214,398,40,-5),(236,430,60,-4),(262,470,81,4),(680,850,136,6),(1290,1480,104,-5),(1268,1452,125,-3),(1300,1500,147,4),(1690,1900,140,7)],153)
    espalha(c,cam,[tom(peca('dead_Bones_shadow1_%d'%k),(.80,.90,.98)) for k in (2,1,5,13)],155,12,k=.7)
    # o lago da lua, com o campanário dentro
    lg=Rio([(474,-22),(510,-37),(620,-46),(780,-50),(900,-46),(970,-36),(1002,-22)],[(474,-21),(506,-4),(600,6),(740,10),(880,7),(966,-4),(1002,-21)],1701,(3,2.4));atras=vazio(LARG,HOR+28);g=c.grupo()
    def longe_(a,x,d=4,perfil=None):y=int(lg.yt[int(x)-lg.xa]-11-d);g.poe(a,x,y,perfil);base(atras,a,x+MARGEM,HOR+y)
    NT=lambda a:tom(a,(.86,.98,1.06),'0c1830',.30)
    for x,k in ((556,'dead_Tree_shadow1_1'),(836,'dead_Tree_shadow1_2'),(930,'dead_Tree_shadow1_1')):a=NT(peca('dusk_'+k));longe_(a,x,3,raiz(a,1.8,3,10,.78,.02))
    for x,k in ((602,4),(786,7),(880,2)):longe_(NT(peca(LAPIDES[k])),x,1)
    lon,y0=beira_longe(lg.W,lg.yt,1711,P_NOI[:7],P_MN,SEI2,alt=(5,10),campo=11,fios=.7,pontas=40);cola(atras,lon,lg.xa+MARGEM,HOR+y0);c.fixo('margem',lon,lg.xa,y0);TX=694;tw,_=campanario();base(atras,tw,TX+MARGEM,HOR-34)
    lg.pedras=[(TX,-14,39,4.4,.8),(548,-12,8,3.4,1),(628,-24,6,2.6,1),(806,-12,9,3.8,1),(860,-26,6,2.6,1),(934,-16,8,3.4,1)];AG=dict(p='091426 0f2036 14304a 1c465a 2a6068 418080 6fa79a a8ccb4 dcefd0 f8fce4'.split(),e=['c8e4d0','6fa79a'],v=[4,7],b='dcefd0',l=[.03,MX+26,1024,15,'f4f6dc'],k=.75,r=46)
    lg.mapa(atras,0,AG,ceu_=pal('8aa8a0 547c8c 34587a 22406a 162a4c 0e1c38'),mistura='0c1c34',m_f=.36,fundo=1.4,raso=2.6,agita=.8,beira_forte=.8);c.mapas.append(lg.p);c.op('a',0)
    class S:pedras=[q for q in lg.pedras if q[0]!=TX]
    pedras_do_rio(c,S,P_NOI[1:],P_MN[3:]);c.fixo('torre',indexa(tw,60),TX-tw.shape[1]//2,-13-tw.shape[0]);g=c.grupo();si=sino();g.pendura(si,TX-3,-13-94,[0,26,4.2,5,0]);c.LZ.append([TX-4,-30,26,'#3fe0c0'])
    yb,cr=nossa_margem(c,[lg],1741,SEI2,elevacoes=[(-70,70,-12),(180,60,-9),(336,84,-20),(1250,50,-8),(1392,84,-20),(1590,60,-8),(1744,84,-20),(1960,90,-10),(2140,50,-12)],limiar=-6);luz_na_crista(c,yb,'b4d4c0',.45)
    PO=dict(p='0c1830 142a42 20425a 326274 528a90 88b4a8 c4dcc0 f8fce4'.split(),e=['f8fce4','c4dcc0'],v=[2,4],b='f8fce4',r=60,k=.42,l=[.03,MX+26,1024,17,'fbffe8']);poca(c,[(110,122,58,12),(520,112,56,12),(1050,126,62,13),(1240,66,42,9),(1590,122,58,12)],181,PO,pal('b8ccb0 7ea69a 4a7884 2a4e68 1c3650'),'14243c')
    E=c.em;p=P_NOI;lu_=lambda a,f=.6,e=2:PC.recorte_de_sol(a,'d8ecd4',(-1,-1),f,e)
    # chegada: um dos anjos caiu
    a1=sentinela('angel2',1.8,63,p);pe=PC.quebra_topo(a1,65,62,1,p[3:],.7);E(lu_(pe),-3,11,.5);to=recorta(a1[:66]);to=recorta(np.rot90(to,-1));to=to[:, :];E(lu_(to[:int(to.shape[0]*.84)]),66,15,.4)
    cz=amplia(peca('dead_Grave_shadow1_14'),2.6,p,67,detalhe=.12,suave=.5);trinca(cz,69,p,5,comp=(12,30));PC.hera(cz,71,P_MN[1:],.5,(3,20));mt=lambda w,h,s_,t_=16:monte(w,h,s_,P_NOI,P_MN[3:],t_)
    for a,x,d in ((NT(peca(LAPIDES[7])),136,6),(NT(peca(LAPIDES[2])),232,7)):E(a,x,d,.6)
    c.poe(mt(140,30,73),190,12);c.poe(lu_(cz),190,-10,False);PC.sombra_longa(c,cz,190,4,c.sx,c.sy,c.k,.5)
    for k,x,d,v in ((0,150,3,0),(4,176,14,0),(8,222,12,1)):a=NT(peca(LAPIDES[k]));E(vira(a) if v else a,x,d,.5)
    vela_(c,196,17,.8);lampiao(c,c.gb,440,8,cor=NT);c.acende(452,-46,120,'ffc060',.9,.9,None,.6)
    # marco: a árvore de raiz, com a alma presa embaixo
    RX=1160;ra=arvore_de_raiz();assenta_largo(c,RX,12,150,9);E(ra,RX,14,.3);so=em_quadros(['soul']+['soul%d'%i for i in range(1,6)]);c.acende(RX,-12,120,'6ee0a0',.85,.8,None,.9);sk=NT(peca('skulls'));c.poe(sk,RX-40,15);c.poe(NT(peca('dead_Bones_shadow1_7')),RX+44,16);vela_(c,RX-86,18,.7);vela_(c,RX+90,18,.7);E(NT(peca(LAPIDES[1])),1326,8,.6)
    # marco: a ruína da capela velha
    ru=ruina_gotica();assenta_largo(c,1566,13,70,8);E(lu_(ru),1566,15,.4);c.poe(mt(64,20,85,12),1600,17);c.poe(mt(38,13,87,10),1548,18);braseiro(c,1484,12);c.acende(1484,-46,120,'3fe0d0',.7,.9,None,.6);tp=NT(peca('dusk_dead_Thorn_plant_shadow1_1'));c.vivo(tp,1618,12,raiz(tp,1.6,3,12,.9,0),c.gb,.4)
    # fim: o rei
    KX=1954;rei=vira(PC.cresce(peca('dead_Lich_shadow1'),1.7,3,12,.05,'0c0a18'))[:124];au=PC.familias(rei)==1;ou=PC.luz_(rei,(1.0,.94,.74),(6,4,0),1.05);rei=PC.luz_(rei,(.80,.92,1.0),(2,6,14),.86);rei[au]=ou[au];trinca(rei,91,OSS,8,comp=(10,30));assenta_largo(c,KX,10,150,10);c.poe(lu_(rei,.5,1),KX,8,False)
    for w,h,x,d,s_ in ((120,26,1868,15,93),(150,24,1950,18,95),(130,34,2060,16,97),(80,16,1910,20,99)):c.poe(mt(w,h,s_,14),x,d)
    c.LZ+=[[KX-15,-46,15,'#3fe0d0'],[KX+15,-46,15,'#3fe0d0']];c.acende(KX,-46,110,'3fe0d0',.12,.8,None,.5)
    for x in (1846,1898,1992,2032):vela_(c,x,19,.7)
    c.fecha();G=[]
    for a,x,y in mao_do_rei():PC.sombra_longa(c,a,x,y,.2,.14,(.55,.58,.70),.5);G.append((a,x,y,None))
    for w,h,x,y,s_ in ((110,60,2160,40,101),(90,40,2168,96,103),(100,46,2166,150,105)):G.append((mt(w,h,s_,17),x,y,None))
    PC.deita_sombras(c);bar=c.grupo();barreira(c,bar,G);c.fecha();c.anoitece(230,110);sombra_da_frente(c.terra,-BARRA,.34);i=next(i for i,o in enumerate(c.f) if o[0]=='a' and o[1]==1);oc=c.f[i:];del c.f[i:];c.fixo('chao',c.terra,-MARGEM,-BARRA);c.f+=oc
    crista(c,c.ga,yb,cr,[junco(9+i*2,1790+i,P_MN[2:],None,6,14) for i in range(3)],1791,(8,18));r=random.Random(47);jj=[junco(18+i*3,1750+i,P_MN[2:],pal('2a2438 5a4a5c'),6+i%3) for i in range(5)]
    for k in range(18):x=r.choice((r.randrange(486,560),r.randrange(860,1000)));a=jj[r.randrange(5)];c.gb.poe(a,x,int(yb[x+MARGEM])+4,raiz(a,3,4,5,1))
    c.manchas(4,164,'9cc8c0',.16,-9,45,64,.50);c.manchas(4,164,'060a1a',.34,20,47,64,.46,0);c.im['plano']=c.plano;ordena(c,c.ga,c.gb,c.gc,bar);c.quadros([(so,6,RX,12,7)]);c.LZ+=[[RX,-18,40,'#6ee0a0'],[RX,14,46,'#6ee0a0',.36]]
    relva_viva(c,1761,P_MN[1:],yb,lambda x:x<2030 and not(1060<x<1260),44,16,(4,10),.5,2.4);almas(c,[('f',-60,-22,36),('a',250,3,52),('f',420,-26,50),('a',560,-18,60),('b',640,-10,50),('a',800,-14,70),('f',890,-24,60),('a',1020,3,46),('b',1300,3,54),('f',1440,-30,44),('a',1690,3,58),('f',1790,-28,46)])
    c.op('h',c.FG);c.op('l',c.LZ);c.nevoa(.94,-40,54,'8cb8b8',.26,-12,21,frente=True);LB=peca(LAPIDES[9]);frente(c,171,pal('060a14 0d1524 16243a 22384e 32505e'),None,((LB,420,8),(peca(LAPIDES[5]),940,10),(peca('ruinrail'),1300,14),(peca('rail'),1332,14)));c.nevoa(1.04,16,150,'88b0b8',.19,-28,22,frente=True)
    c.solta('vagalume',34,[['50eecf','bafffa'],['d5f824','fffd70'],['50c8ee','d8f8ff']],-80,150);c.solta('folha',8,[['2e3a5e','5f798e'],['432944','7d5876']],-60,152);c.op('e','bando',19,-98,'#080a16',9);c.op('e','peixe',11,14,['#1c3a50','#a8ccb4','#e4f4dc'],0);c.op('e','estrela',26,-104,'#dcefd0')
    c.sons=[['rio',740,320,.3],['fogo',RX,130,.3],['fogo',1484,140,.35],['fogo',KX,170,.35],['fogo',440,90,.2],['vento',1024,1400,.55]];return enxuga(c)
if __name__=='__main__': roda_vivo('cursed',[f for k,f in list(globals().items()) if k in ('cursed1','cursed2')],'Arte dos dois trechos de Cursed, feita com os objetos do atlas do jogo e pincéis próprios.')
