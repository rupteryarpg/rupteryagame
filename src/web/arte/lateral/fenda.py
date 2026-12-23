# Trono da Fenda, sala do Arauto da Fenda: o lugar onde o mundo rachou. O céu se partiu como vidro atrás do trono de pedra negra; torres e
# muros do castelo sobem e caem devagar dentro do rasgo, presos por correntes gigantes. É rasgo no céu e na rocha, não portal.
# O demônio é vermelho de asa preta: atrás dele fica o clarão lilás, e o piso é violeta acinzentado, sem laranja (a cor do aviso do golpe).
from colosso import *
PED=pal('06050b 110d1a 1d172c 2d2442 41355a 5c4c78 8472a0 b8a6d0');LAJ=pal('2a2738 393548 4a465a 5b566c 6d687e 827d94 9b96ac bcb8ca');VAZ=pal('0c051a 1a0a36 30125c 50208c 7a3cbc aa68e4 d6a2fb f6e6ff');CAS=pal('120d1c 241c32 3a304c 554868 726386 968aa8 c2b8ce');COR=pal('08070d 191721 302e3c 4e4b5e 747186 a4a2b2 dcdae6')
LIL='c08af4';ARF='343a5a'
def caco(tipo,seed,ang=0.,f=1.):
    """pedaço do castelo arrancado: torre, muro com janela, arco partido ou lance de escada. Alvenaria de verdade, virada no ar"""
    W,H=int(84*f),int(108*f);r=random.Random(seed);m=np.zeros((H,W),bool);yy,xx=grade(W,H);c=W/2;v=np.zeros((H,W),bool)
    if tipo=='torre':
        l=W*.27;m|=(np.abs(xx-c)<l)&(yy>H*.20)&(yy<H*.86+7*np.sin(xx*.5+seed)+(xx-c)*.3);m|=(np.abs(xx-c)<l*1.28)&(yy>H*.13)&(yy<H*.26);m&=~((yy<H*.18)&(((xx-c+100)//max(4,W*.075)).astype(int)%2==0));v|=(np.abs(xx-c-l*.2)<W*.045)&(np.abs(yy-H*.46)<H*.075)
    elif tipo=='muro':
        m|=(np.abs(xx-c)<W*.44)&(yy>H*.26+6*np.sin(xx*.23+seed)+np.abs(xx-c)*.22)&(yy<H*.80-5*np.sin(xx*.31+seed)-np.abs(xx-c)*.3);v|=(np.abs(xx-c)<W*.10)&(yy>H*.44)&(yy<H*.68)|(np.hypot(xx-c,(yy-H*.44)*.8)<W*.10)
    elif tipo=='arco':
        d=np.hypot(xx-c,yy-H*.62);m|=(d<W*.44)&(d>W*.25)&(yy<H*.62)&(xx<c+W*.26+5*np.sin(yy*.4));m|=(np.abs(xx-(c-W*.345))<W*.105)&(yy>=H*.60)&(yy<H*.88+4*np.sin(xx*.7))
    elif tipo=='escada':
        for k in range(6):m|=(xx>W*.10+k*W*.12)&(xx<W*.90)&(yy>H*.70-k*H*.085)&(yy<H*.80-abs(k-3)*2)
    else:m|=(np.abs(xx-c)<W*.24)&(np.abs(yy-H*.5)<H*.15)
    m=quebra(m,seed,2.6*f,8);o=alvenaria(m,seed+1,CAS,(5*f+1,8*f+1),(8*f,17*f),torto=.8,falta=.02);d=nd.distance_transform_edt(m);z=m&(yy>H*.55)&(d<4+5*ruido(W,H,9,9,seed+3));o[z,:3]=(o[z,:3]*.55).astype(np.uint8)
    if v.any():w=v&m;o[w,:3]=CAS[0];b=w&~np.roll(w,2,1)&~np.roll(w,-2,0);b=w&np.roll(~w,1,1);o[b,:3]=pal('8a5cc8')[0]
    a=np.array(Image.fromarray(np.pad(o,((14,14),(14,14),(0,0)))).rotate(ang,Image.NEAREST)) if ang else o;a=recorta(a);l=sol_(a);return contorna(l,'0a0612')
def sol_(a):
    """luz do rasgo: vem de trás e de cima; a beira acende em lilás"""
    return beira_acesa(beira_acesa(a,'d0a0ff',(0,-1),.75,2),'8c58cc',(1,0),.55,1)
def eixo(y):return np.interp(-np.asarray(y,float),[0,40,90,150,270],[0,-10,8,-4,20])
def meia_(y):return np.interp(-np.asarray(y,float),[-8,0,16,46,90,130,190,270],[30,58,92,132,166,190,216,242])
def rasgo(seed=5,W=560,H=278,n=6):
    """o céu partido: contorno em lascas, vazio que escorre para dentro em n quadros e a beira em brasa lilás. Devolve (quadros da metade esquerda, da direita, beira)"""
    r=random.Random(seed);L=[];R=[];z0=H-10
    for lado,Q in ((-1,L),(1,R)):
        y=8.;k=0
        while y>-H-30:a=(r.uniform(8,30) if k%2 else -r.uniform(4,20))*(.5+min(1,-y/70));Q.append((float(eixo(y)+lado*(meia_(y)+a)),y));y-=r.uniform(9,30)*(.8+min(1.1,max(0,-y/130)));k+=1
    m=poligono(W,H,[(x+W/2,y+z0) for x,y in L]+[(x+W/2,y+z0) for x,y in R[::-1]]);m[:,:3]=m[:,-3:]=False;yy,xx=grade(W,H)
    VI=[]
    for k in range(17): # lascas de céu que ficaram soltas perto da beira
        y=r.uniform(-H*.92,-34);s=r.choice((-1,1));x=float(eixo(y)+s*meia_(y)*r.uniform(.66,.92));a=r.uniform(0,6.28);t=r.uniform(6,17);VI.append(poligono(W,H,[(x+W/2+math.cos(a+q)*t*e,y+z0+math.sin(a+q)*t*e*1.6) for q,e in ((0,1.),(2.2,.8),(3.9,1.15))]))
    d=nd.distance_transform_edt(m);Y=yy-z0;wx=(fbm(W,H,60,60,seed+1,3)-.5)*60;wy=(fbm(W,H,50,70,seed+2,3)-.5)*70;P=66;G=np.random.RandomState(seed+3).rand(11,64);G2=np.random.RandomState(seed+4).rand(11*2,64);big=fbm(W,H,110,110,seed+6,3);A=vazio(W//2*n,H);B_=vazio(W//2*n,H);R_=random.Random(seed+8);ES=[(R_.randrange(W),R_.randrange(H),R_.random()) for _ in range(260)];X=(xx-W/2-eixo(Y))
    for q in range(n):
        f=(yy+wy+np.abs(X)*.40+q*P/n)/P*11;e=nd.map_coordinates(G,[f,(X+wx)/19+20],order=1,mode='wrap')*.62+nd.map_coordinates(G2,[f*2,(X+wx)/8.+9],order=1,mode='wrap')*.38
        t=.08+.42*np.exp(-d/9.)+(e-.42)*.50+(big-.5)*.42+.90*np.exp(-((Y+30)/64.)**2)*np.exp(-(X/150.)**2);k=limpa(np.clip(np.floor(np.clip(t,0,.999)*8+(bay(H,W)-.5)*.10),0,7).astype(int));a=vazio(W,H);a[m,:3]=VAZ[k[m]];a[m,3]=255
        for x,y,z in ES:
            if m[y,x] and k[y,x]<3 and d[y,x]>5 and (z<.72 or (q+int(z*60))%n<3):a[y,x,:3]=pal('e6ccff' if z<.5 else 'ffffff')[0]
        for j,v in enumerate(VI): # cada lasca é um pedaço de vidro: um lado claro, a quina acesa
            v=v&m;l=(xx-np.where(v.any(),xx[v].mean() if v.any() else 0,0))*.7+(yy-(yy[v].mean() if v.any() else 0))*.4;a[v,:3]=pal('2d314e 4a4f7a 7c78b4 b4a4e4')[np.clip((1.9-l/7.).astype(int),0,3)][v];b=v&~nd.binary_erosion(v);a[b,:3]=pal('d8c0ff')[0];b&=l>0;a[b,:3]=pal('6a58a8')[0]
        cola(A,a[:,:W//2],q*(W//2),0);cola(B_,a[:,W//2:],q*(W//2),0)
    # beira: fio quase branco com falhas e, por fora, o clarão em degraus
    B=vazio(W+140,H);M=np.pad(m,((0,0),(70,70)));D=nd.distance_transform_edt(~M);yy,xx=grade(W+140,H);I=np.clip(1-D/68.,0,1)**1.5*(.60+.40*yy/H);z=~M;B[z,:3]=pal('8c4ad0')[0];B[...,3]=np.where(z,degrau_alfa(I,bay(H,W+140),(0,34,72,112,156,205)),0);z=(D>0)&(D<=1.5)&(ruido(W+140,H,20,16,seed+9)>.22);B[z]=[*pal('f8ecff')[0],255];z=(D>1.5)&(D<=2.6)&(ruido(W+140,H,12,12,seed+10)>.40);B[z]=[*pal('b47af0')[0],255];B[B[...,3]==0]=0;return A,B_,B
def fendas_no_ceu(w,h,seed,L,cor_,vidro):
    """rachaduras de vidro no céu. L=[(x, y, ângulo, comprimento)]; entre duas delas a lasca fica um tom mais clara"""
    o=vazio(w,h);r=random.Random(seed);c=pal(cor_)
    def risca(x,y,a,n,g):
        P=[(x,y)]
        while n>0:
            t=r.uniform(8,26);a2=a+r.uniform(-.55,.55);x2,y2=x+math.cos(a2)*t,y+math.sin(a2)*t
            for i in range(int(t)+1):
                X,Y=int(x+(x2-x)*i/t),int(y+(y2-y)*i/t)
                if 0<=X<w and 0<=Y<h:
                    o[Y,X]=[*c[min(len(c)-1,g)],255]
                    if g>1 and X+1<w:o[Y,X+1]=[*c[g-1],255]
            if r.random()<.42 and g>0:risca(x2,y2,a+r.choice((-1,1))*r.uniform(.6,1.2),n*.42,g-1)
            x,y=x2,y2;n-=t;P.append((x,y));g=max(0,g-(1 if n<30 else 0))
        return P
    for x,y,a,n in L:
        A=risca(x,y,a,n,2);b=a+r.uniform(.22,.40);C=risca(x,y,b,n*.8,1);z=poligono(w,h,A[:4]+C[:4][::-1])&(o[...,3]==0);o[z]=[*pal(vidro)[0],70]
    return o
def trono(seed=7):
    """trono de pedra negra, partido: devolve (assento com o encosto quebrado, a metade de cima solta, linha do horizonte na peça)"""
    W,H,z0,cx=280,210,178,140;P=lambda *L:poligono(W,H,[(cx+x,z0+y) for x,y in L]);b=Barro(W,H);ENC=[(-40,-4),(-37,-42),(-39,-68),(-32,-92),(-22,-76),(-13,-92),(0,-138),(13,-92),(22,-76),(32,-92),(39,-68),(37,-42),(40,-4)];E=P(*ENC);b.chapa(E,z=0,esp=11,chanfro=7);D=P((-25,-22),(-23,-58),(-12,-74),(0,-102),(12,-74),(23,-58),(25,-22));b.soma(-7*np.clip(nd.distance_transform_edt(D)/4,0,1));b.chapa(P((-3,-52),(-6,-68),(0,-88),(6,-68),(3,-52)),z=6,esp=5,chanfro=3)
    for s in (-1,1):
        q=lambda *L:[(cx+s*x,z0+y,r) for x,y,r in L];b.tubo(q((56,2,13),(66,-34,11),(71,-68,8),(62,-98,5),(46,-116,1)),z=3,ach=.85,k=3);b.tubo(q((88,8,11),(100,-18,8),(103,-42,5),(96,-62,1)),z=2,ach=.8,k=3)
        L=[(29,-4),(29,-34),(34,-41),(53,-41),(58,-34),(58,-4)];b.chapa(P(*[(s*x,y) for x,y in L]),z=17,esp=8,chanfro=5);b.chapa(P(*[(s*x,y) for x,y in ((26,-39),(30,-46),(57,-46),(61,-39))]),z=20,esp=7,chanfro=3,incl=(0,.25));b.bola(cx+s*43.5,z0-23,8.5,9,8,z=22,k=1);b.bola(cx+s*43.5,z0-15,5,6,6,z=22,k=2)
    b.chapa(P((-30,-28),(30,-28),(33,-19),(-33,-19)),z=22,esp=4,chanfro=3,incl=(0,.28));b.chapa(P((-32,-20),(32,-20),(30,-2),(-30,-2)),z=24,esp=5,chanfro=3)
    for a,l,y in ((26,78,-3),(34,112,11)):b.chapa(P((-l+8,y-3),(l-8,y-3),(l,y+6),(-l,y+6)),z=a,esp=4,chanfro=2.5,incl=(0,.30));b.chapa(P((-l,y+5),(l,y+5),(l-3,y+17),(-l+4,y+17)),z=a+2,esp=5,chanfro=3)
    b.beira(seed,2.4,9).pedra(seed+1,30,3.6,1.2,.45,2.4);o=b.pinta(PED,seed+2,amb=.09,dif=.62,mancha=.12,alcance=20);trinca(o,seed+3,PED,14,comp=(14,40))
    for s in (-1,1): # olhos das caveiras dos braços
        for q in (-1,1):x,y=int(cx+s*43.5+q*3.2),z0-24;o[y:y+4,x-1:x+2,:3]=PED[0];o[y+1:y+3,x,:3]=pal(LIL)[0]
    yy,xx=grade(W,H);u=xx-cx;q=-50+u*.46+(linha(W,13,seed+4,3)-.5)[None]*22;c=(yy-z0<q)&(np.abs(u)<41)&E;topo=vazio(W,H);topo[c]=o[c];o[c]=0;m=E&~c;f=m&(yy-z0-q<4);o[f]=cheia(W,H,PED,.66+(ruido(W,H,5,4,seed+5)-.5)*.5)[f];g=c&(q-(yy-z0)<4);topo[g]=cheia(W,H,VAZ[3:7],.45+(ruido(W,H,5,4,seed+6)-.5)*.6)[g]
    t=np.array(Image.fromarray(topo).rotate(-11,Image.NEAREST,center=(cx,z0-80)));luz=lambda a:beira_acesa(beira_acesa(beira_acesa(a,'c890ff',(-1,0),.8,2,seed=1),'c890ff',(1,0),.8,2,seed=2),'ecd0ff',(0,-1),.7,1,seed=4);return luz(o),luz(t),z0
def piso_rachado(c,seed,cx=1250,cy=-84):
    """o chão que partiu com o céu: placas em volta do trono, fendas que correm em raio; calmo onde se luta"""
    W,H=LARG,CHAO+BARRA;Y=funduras(H,.34,.54);y0=float(np.interp(BARRA,np.arange(H),Y))-190.;r=np.random.RandomState(seed);S=[];R=70.
    while R<1500:
        d=min(112.,.40*R+22);n=max(5,int(math.pi*2*R/(d*1.15)));o_=r.rand()*6.28
        for k in range(n):
            a=o_+k*6.283/n+(r.rand()-.5)*.5*6.283/n;q=R+(r.rand()-.5)*d*.6
            if math.sin(a)*q>-40:S.append((cx+MARGEM+math.cos(a)*q,y0+math.sin(a)*q))
        R+=d*.86
    P=np.array(S);yy,xx=grade(W,H);V=np.broadcast_to(Y[:,None],(H,W));wx=(fbm(W,H,34,16,seed+1,3)-.5)*22;wy=(fbm(W,H,34,16,seed+2,3)-.5)*20;d,i=cKDTree(P).query(np.stack([(xx+wx).ravel(),(V+wy).ravel()],1),k=2);d=d.reshape(H,W,2);i=i.reshape(H,W,2)[...,0];f=d[...,1]-d[...,0];n=len(P);dx=xx-P[i,0];dy=V-P[i,1];a=r.rand(n)*6.28;g=.4+.6*r.rand(n)
    Z=(dx*np.cos(a)[i]+dy*np.sin(a)[i])/100*g[i]*8+(r.rand(n)[i]-.5)*6+(fbm(W,H,20,8,seed+5,3)-.5)*3.4-3.6*np.exp(-f/2.);q=calmaria(seed=seed+6,fraco=.34);o=pinta_piso(Z,LAJ,seed,amb=.53,dif=.46,forca=q,mancha=.10,tom=(r.rand(n)[i]-.5)*.10,junta=(f<1.5)&(ruido(W,H,40,20,seed+7)>.22))
    D=np.hypot(xx-MARGEM-cx,(yy-BARRA-10)*2.2);z=(f<1.5)&(D<330)&(yy-BARRA<74)&(fbm(W,H,30,14,seed+8,2)>.40);o[z,:3]=VAZ[np.clip(6-(D[z]/80).astype(int),3,6)];v=nd.binary_dilation(z,iterations=1)&~z;o[v,:3]=(o[v,:3]*.7+VAZ[4]*.3).astype(np.uint8);c.terra=o;c.brasa=z;return f
def portao(w,h,seed):
    """resto da muralha com a grade de ferro baixada: por aqui ninguém sai"""
    m=silhueta(w,h,lambda u:.98-.10*abs(math.sin(u*9))-.16*(u>.8)*(u-.8)*5,seed,5,13);m[:,:4]=False;m[:,-9:]=False;m=quebra(m,seed+1,8,17);yy,xx=grade(w,h);c=w*.52;v=(np.abs(xx-c)<w*.27)&(yy>h*.52)|(np.hypot(xx-c,(yy-h*.52)*.72)<w*.27);v=quebra(v,seed+2,3.4,12);o=alvenaria(m,seed,CAS[:6],(9,15),(13,30),torto=4.6);projeta(o,~v&m,0,0,1);e=nd.distance_transform_edt(~v);z=m&~v&(e<9);o[z,:3]=np.clip(o[z,:3]*1.28,0,255).astype(np.uint8);z=m&~v&(np.abs(e-9.5)<1);o[z,:3]=CAS[0];o[v]=[*pal('120a22')[0],255];n=fbm(w,h,40,30,seed+3,3);z=v&(n+.5*(yy/h-.5)>.52);o[z,:3]=pal('2a1748')[0]
    r=random.Random(seed+5);x=c-w*.27+4;k_=0
    while x<c+w*.27-3: # barras tortas, de espaço desigual; duas foram arrancadas pela metade
        a=r.uniform(-7,7);b_=r.uniform(.7,1.8);X=x+a*np.sin(np.pi*np.clip(yy/h,0,1)*b_)+r.uniform(-1,1);ate=h*(r.uniform(.55,.74) if k_ in (2,5) else 2);k_+=1
        for q0,q in ((0,2),(1,4),(2,3),(3,1)):z=v&(np.abs(xx-np.round(X)-q0)<.5)&(yy<ate);o[z,:3]=COR[q]
        x+=r.uniform(9,15)
    y=h*.33
    while y<h:
        a=r.choice((-1,1))*r.uniform(.07,.15)
        for q0,q in ((0,4),(1,3),(2,2),(3,1)):z=v&(np.abs(yy-np.round(y+a*(xx-c)+2.4*np.sin(xx/8.+y))-q0)<.5);o[z,:3]=COR[q]
        y+=r.uniform(17,30)
    return contorna(sol_(o),'0a0612')
def fenda1():
    c=Sala('fenda1','160a2a','0a0714');s=firmamento('05050c 0b0c18 141628 1f2239 2d314e 404666 5a6084 8087a8',11,1.1,.07);c.camada('ceu',s,.02,-292);NU=pal('0a0b16 151727 23263c 353a56 4e5476 7c80a4');c.camada('nuvens',corre_nuvem(1024,150,13,NU,6,(260,420),(60,112),luz=(.3,.9),chato=.9),.05,-280,-30)
    c.camada('fendas',fendas_no_ceu(1024,292,15,[(330,150,-2.6,190),(300,120,-1.9,150),(330,170,2.9,150),(520,130,-.5,190),(500,160,.15,170),(560,90,-1.1,120),(120,60,.5,120)],'5a4a94 a070e0 ecd4ff','8a7ac0'),.06,-292,0,1,.55)
    LG=vazio(1024,190)
    for x,t,s_,a,f,y in ((70,'torre',21,-14,.9,0),(150,'muro',23,-6,1.,6),(236,'torre',25,-8,1.1,0),(560,'torre',27,12,1.,0),(640,'muro',29,8,1.,4),(730,'torre',31,18,1.2,0),(830,'arco',33,6,1.,6)):base(LG,caco(t,s_,a,f),x,186+y,True)
    base(LG,rocha_modelada(300,60,[(20,60,34),(110,60,44),(210,60,40),(290,60,30)],35,PED,20,6,.6),140,190);base(LG,rocha_modelada(330,56,[(20,56,30),(120,56,40),(230,56,38),(310,56,26)],37,PED,20,6,.6),720,190);c.camada('longe',indexa(nevoa(LG,ARF,.52),18),.12,-176);c.nevoa(.2,-76,70,'6a70a0',.26,-9,39)
    m=vazio(1200,230);MR=ar(PED,'2c3050',.30)
    for k,(x,w,h,t) in enumerate(((60,150,190,40),(190,130,140,46),(320,110,96,40),(430,90,60,26),(860,100,72,-28),(960,120,120,-44),(1090,150,190,-46))):base(m,rocha_modelada(w+60,h,[(30+w*.5,h,w*.40),(30+w*.5+t*.2,h*.55,w*.27),(30+w*.5+t*.6,h*.22,w*.14),(30+w*.5+t,3,w*.03)],41+k*3,MR,24,7,.6),x,230)
    c.camada('meio',indexa(sol_(m),30),.34,-206);c.camada('farrapos',cirros(1200,120,48,pal('3a3f60 565c84 8288b0'),.44,(150,10)),.40,-120,56,.55);c.nevoa(.44,-54,58,'6a6aa4',.26,30,47)
    # o rasgo e o que cai dentro dele
    QE,QD,BR=rasgo();X=1250;c.quadros([(QE,6,X-140,4,9),(QD,6,X+140,4,9)]);c.fixo('beira_rasgo',BR,X-BR.shape[1]//2,4-BR.shape[0]+0);CC=[caco('torre',61,-24,.62),caco('muro',63,17,.56),caco('arco',65,-12,.6),caco('bloco',67,30,.7),caco('torre',69,158,.5),caco('escada',71,-20,.55),caco('bloco',73,-14,.5),caco('muro',75,-40,.42)]
    c.op('d',[[c.peca(a),X+x-a.shape[1]//2,-300,4,P,q,z] for a,x,P,q,z in ((CC[0],-92,36,.52,4),(CC[1],104,43,.70,5),(CC[3],40,29,.35,3),(CC[4],150,49,.10,4),(CC[6],-140,32,.88,3),(CC[7],-52,54,.62,5),(CC[5],72,40,.18,4),(CC[3],-116,31,.15,3))])
    v=cheia(128,300,pal('0a0714 0e0819 130a22 1a0d30 221040'),np.linspace(.98,.0,300)[:,None]+(fbm(128,300,40,60,79,3)-.5)*.25,None,.3);r=random.Random(80)
    for _ in range(34):v[r.randrange(300),r.randrange(128),:3]=pal('b48af0' if r.random()<.6 else 'f0e0ff')[0]
    c.fixo('vazio',v,DIR-128,-20)
    f=piso_rachado(c,81);corte(c.terra,170+BARRA,PED[:6],'0a0714',83);yb,cr=nossa_margem(c,[],85,None,elevacoes=[(330,70,-12),(560,90,-9),(820,80,-6),(1010,70,-13),(1500,80,-13)],limiar=-5,lasca=(PED,12,PED[4:]));luz_na_crista(c,yb,'c8a0f4',.5);sombra_da_frente(c.terra,-BARRA,.32,128,44);beira_do_vazio(c,yb,1,87,PED,1712)
    # marco: o trono e as correntes
    T,TP,z0=trono();p=c.poe;c.solo();sombra_do_pe(c,T,X,T.shape[0]-z0,fundo=12);KS=[]
    for x0,y0,x1,y1,b_,s_ in ((640,-2,1128,-126,26,91),(1008,-8,1170,-214,8,93),(1506,-8,1346,-232,8,95),(1690,-6,1376,-122,20,97)):a,x,y=correntao(x0,y0,x1,y1,b_,COR,s_,(27,15),3.2);u=(np.arange(a.shape[1])+x-x0)/(x1-x0);k=np.clip((u-.62)/.38,0,1)[None,:,None];k=np.round(k*6)/6*.72;a[...,:3]=(a[...,:3]*(1-k)+VAZ[6]*k).astype(np.uint8);KS.append((sol_(a),x,y))
    g=c.grupo()
    for a,x,y in KS:g.o[3].append([c.peca(a,[a.shape[0],0,1.6,3,0]),x,y])
    i_=np.where((T[...,3]>0).any(1))[0];c.cola_fixo('trono',T,X,T.shape[0]-z0);TP_=recorta(TP);ys,xs=np.where(TP[...,3]>0);c.op('b',2.2,6.4,.2,[['p',1,0,[[c.peca(TP_),X-140+int(xs.min())+9,int(ys.min())-z0-7]]]])
    for a,x,y in ((rocha_modelada(64,64,[(32,64,24),(30,34,17),(36,12,9),(40,2,2)],101,PED,18,5),1004,12),(rocha_modelada(60,58,[(30,58,22),(32,30,15),(24,10,8),(20,2,2)],103,PED,18,5),1508,12),(rocha_modelada(56,52,[(28,52,21),(26,28,14),(32,8,7)],105,PED,17,5),636,10),(entulho(108,32,107,PED,dif=.52,amb=.12),1100,21),(entulho(98,30,109,PED,dif=.52,amb=.12),1402,22),(pedregulho(70,20,111,PED),900,12),(pedregulho(54,17,117,PED,None,14),1168,35),(pedregulho(44,13,119,PED,None,12),1346,36),(pedregulho(26,9,121,PED,None,9),1250,38),(entulho(76,26,113,CAS[:6]),744,12),(entulho(64,22,114,CAS[:6]),500,11),(luz_(elmo(3,1.),(.8,.76,1.)),812,12),(luz_(espada(48,5,16),(.8,.76,1.)),560,10),(luz_(espada(42,7,-20),(.8,.76,1.)),1580,12)):p(sol_(a),x,y)
    beirada_de_pedras(c,116,PED,26,livre=lambda x:not 1130<x<1370)
    c.fecha();sombra_do_pe(c);c.pecas_fixas()
    # pedaços que pairam por perto e as duas pontas
    for k,(t,x,y,a,f_,am,per) in enumerate((('bloco',930,-60,20,.8,3.,6.),('torre',820,-86,-16,.7,3.4,7.6),('bloco',1580,-66,-24,.8,3.,5.6),('arco',1644,-92,14,.8,3.6,8.),('bloco',1050,-104,40,.5,2.4,4.8),('bloco',1748,40,10,.9,3.4,6.6),('muro',1776,-30,-20,.8,3.8,7.2),('bloco',1764,120,-30,.7,3.,5.4))):flutua(c,caco(t,121+k*3,a,f_),x,y,am,per,k*.17)
    G=c.grupo();barreira(c,G,[(portao(150,236,151),296,14,None),(entulho(96,28,161,CAS[:6]),322,24,None),(entulho(122,46,153,CAS[:7]),300,58,None),(entulho(104,40,155,CAS[:6]),286,94,None),(entulho(130,52,157,CAS[:7]),292,134,None),(entulho(124,44,159,CAS[:6]),300,176,None)])
    c.LZ+=[[X,-34,130,'#6a30b4'],[X-40,-90,90,'#6a34b4'],[X+50,-90,90,'#6a34b4'],[X,26,170,'#6a3ab0',.32],[X-170,14,80,'#5a30a0',.35],[X+170,14,80,'#5a30a0',.35]];c.manchas(-2,176,'100a26',.23,-52,161,64,.48,0);c.manchas(-110,280,'8a58d8',.08,40,162,32,.56);c.camada('po_rasteiro',rajadas(1024,176,164,'cbb8f0',.28),1.,0,74,.18);c.op('l',c.LZ)
    rl=raio(150,120,163,pal('8c4ee0 c890ff f0dcff ffffff'),'22123e 3c2268 6a40a4 a878e0');rl2=raio(120,110,165,pal('8c4ee0 c890ff f0dcff ffffff'),'22123e 3c2268 6a40a4 a878e0');i=next(i for i,o in enumerate(c.f) if o[0]=='c' and o[1]=='longe');nf=len(c.f);relampago(c,rl,150,84,.05,1024,150,-14,10,7);relampago(c,rl2,120,117,.05,1024,470,-20,10,60);A=c.f[nf:];del c.f[nf:];c.f[i:i]=A
    RP=pal('07050d 130e1e 211934 382b54 7a5ca8');c.camada('rodape',rodape_de(1700,48,171,RP,[(pedregulho(110,38,173,PED,None,18),140,10),(caco('muro',175,-12,.7),236,14),(pedregulho(84,28,177,PED),690,8),(caco('torre',179,80,.7),770,14),(pedregulho(130,42,181,PED,None,18),1190,12),(luz_(espada(46,9,20),(.7,.7,.9)),1280,12),(pedregulho(80,26,183,PED),1540,8)]),1.2,132,frente=True)
    c.nevoa(1.05,14,160,'8a5cc8',.12,-16,185,frente=True);c.nevoa(1.0,-96,110,'b088ec',.12,12,187,frente=True);c.solta('brasa',60,['f6e6ff','c08af4','7a3cbc'],-112,150);c.solta('poeira',46,['d6c2f0','a890d0','ffffff'],-112,150);c.sons=[['vento',1024,1500,.7],['vento',1250,420,.6]];return enxuga(c)
CENAS=['fenda1']
if __name__=='__main__':roda_vivo('fenda',[globals()[k] for k in CENAS],'Trono da Fenda, sala do Arauto da Fenda: tudo desenhado aqui.')
