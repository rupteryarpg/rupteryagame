# Relicário Partido: o salão azul e ouro que a terra engoliu. Mármore, frisos dourados, vitrais acesos por cristal, areia que escorre do teto.
from dungeon import *
NOTA='Arte da dungeon Relicário Partido (Altheon): mármore, vitrais e cristais desenhados aqui; disco solar, asas, piras e estandartes do atlas do jogo.'
AZ=pal('080d22 0f1836 17264e 20386c 2e5090 4870b0 769ace b2ceec');OURO=pal('2c160e 5a3012 8e5c1a c08c2c e8bc4c ffe88c fffbd8');MAR=pal('1a2038 303c5a 505f80 7a8caa a8bad0 d2e0ee f6fbff');TERRA=pal('100e18 1c1824 2c2532 403642 584a50 74625e 94806e b6a288')
CRI=pal('0a2a48 14507a 2484ac 4cbcd6 96e8f0 e4fffc');GEMA=pal('071c3c 0c3462 125490 1e80b8 3cb0d8 78dcf0 bcf6fa f4ffff');PISO=pal('141c34 202c4a 2f3e60 43557a 5c7094 7a8fae 9cb0c8 c0d2e2');MUS=pal('12302e 1c4a42 2c6a58 48907a 78b89a')
SOL='ffe2a0';CR='7fe0f0';NEV='7fa4e0'
def friso(o,y,h,p,seed,x0=0,x1=None,falha=.34,motivo=1,so=None):
    """barra dourada com desenho repetido e trechos arrancados. y em px do horizonte"""
    H,W=o.shape[:2];x1=x1 or W;yy,xx=np.mgrid[0:h,0:x1-x0].astype(float);t=.62-.34*(yy/h)+(fbm(x1-x0,h,40,9,seed,2)-.5)*.5;t[:1]+=.22;t[-1:]-=.34;t[2:3]-=.22;t[-3:-2]-=.18;u=xx%18
    if motivo==1:q=(np.abs(u-9)+np.abs(yy-h/2+.5)*1.3<4.2);t=np.where(q,t+.26,t);t=np.where((np.abs(np.abs(u-9)+np.abs(yy-h/2+.5)*1.3-4.7)<.7),t-.30,t)
    elif motivo==2:q=((yy>2)&(yy<h-3))&(((u<2)|((yy.astype(int)==3)&(u<12))|((u>10)&(u<12)&(yy<h-4))|((yy.astype(int)==h-5)&(u>5)&(u<12))));t=np.where(q,t+.24,t-.06)
    a=tinta(np.clip(t,.02,.99),p,.15);m=quebra(fbm(x1-x0,h,60,30,seed+3,3)>falha,seed+5,2,8);a[~m]=0;Y=y+HOR;s=o[Y:Y+h,x0:x1];z=m&(s[...,3]>0)
    if so is not None:z&=so[Y:Y+h,x0:x1]
    d=o[Y+h:Y+h+4,x0:x1];k=z[-1][None]&(d[...,3]>0);d[k,:3]=(d[k,:3]*.62).astype(np.uint8);s[z]=a[z]
def painel(m,seed):
    """parede de mármore azul em placas grandes, com veio claro"""
    H,W=m.shape;o=alvenaria(m,seed,AZ,(24,33),(38,78),.10,1.6,0,0);v=np.abs(fbm(W,H,60,34,seed+21,4,g=.6)-.5);z=m&(v<.010)&(ruido(W,H,30,30,seed+22)>.42)&(o[...,:3].sum(-1)>70);o[z,:3]=np.clip(o[z,:3]*1.35+14,0,255).astype(np.uint8);return o
def ladrilho(w,h,seed,p,linhas,torto=1.2):
    """lajes de mármore em fileiras que crescem para a frente. linhas: altura de cada fileira. Devolve o índice de cor, a máscara das juntas, o número de cada placa e a posição (0 a 1) dentro dela"""
    r=np.random.RandomState(seed);yy,xx=np.mgrid[0:h,0:w].astype(float);yy2=yy+(ruido(w,h,40,20,seed)-.5)*torto;k=np.zeros((h,w));J=np.zeros((h,w),bool);I=np.zeros((h,w),int);U=np.zeros((2,h,w));y=0;n=len(p)
    for q,l in enumerate(linhas):
        z=(yy2>=y)&(yy2<y+l);x=[-l*2.*r.rand()]
        while x[-1]<w+l*3:x.append(x[-1]+l*r.uniform(1.9,2.7))
        x=np.array(x);c=np.clip(np.searchsorted(x,xx[z]+(yy2[z]-y)*.12)-1,0,len(x)-2);dx=xx[z]+(yy2[z]-y)*.12-x[c];L=(x[1:]-x[:-1])[c];dy=yy2[z]-y;tom=(r.rand(len(x))-.5)[c]*1.5+((c+q)%2)*.9-.4;v=n*.46+tom;v=np.where(dy<1.4,v+1.2,v);v=np.where(l-dy<1.8,v-1.1,v);v=np.where(L-dx<1.6,v-.8,v);j=(dx<1)|(dy<.8);k[z]=v;J[z]=j;I[z]=q*4000+c;U[0][z]=dx/L;U[1][z]=dy/l;y+=l
    k=k+(fbm(w,h,50,16,seed+1,3)-.5)*3.0+(ruido(w,h,6,3,seed+2)-.5)*.9;return np.where(J,.4,np.maximum(1,k)).clip(0,n-1).astype(int),J,I,U
def falhas(o,J,I,U,seed,y,q=.10,meia=.15,poupa=None):
    """placas que faltam ou quebraram: a terra aparece na forma da placa, funda, com a espessura da placa de cima, caco solto e musgo nas juntas em volta.
       q: parte do piso sem placa · meia: parte com placa quebrada na diagonal · poupa: máscara do que fica inteiro"""
    H,W=J.shape;r=np.random.RandomState(seed);f=fbm(W,H,84,30,seed+2,3,g=.6)+.12*np.clip((y-150)/24.,0,1);n=I.max()+1;ar=np.bincount(I.ravel(),minlength=n);F=np.bincount(I.ravel(),f.ravel(),n)/np.maximum(1,ar)+(r.rand(n)-.5)*.10
    if poupa is not None:F-=np.bincount(I.ravel(),poupa.ravel().astype(float),n)/np.maximum(1,ar)
    od=np.argsort(-F);ac=np.cumsum(ar[od])/ar.sum();fa=np.zeros(n,bool);fa[od[ac<q]]=True;me=np.zeros(n,bool);me[od[(ac>=q)&(ac<q+meia)]]=True;an=r.rand(n)*6.283;d=((U[0]-.5)*np.cos(an)[I]+(U[1]-.5)*np.sin(an)[I])+(ruido(W,H,5,4,seed+3)-.5)*.34
    m=fa[I]|(me[I]&(d>(r.rand(n)*.34-.06)[I]));m=quebra(m,seed+5,1.6,5);m=nd.median_filter(m,3);T=(TERRA*.66+pal('16244a')[0]*.34).astype(np.uint8);t=T[np.clip(terra(W,H,TERRA,seed,.8)-1,0,7)]
    mu=(fbm(W,H,46,20,seed+7,3)>.56)&nd.binary_dilation(m,iterations=9)&~m;z=mu&nd.binary_dilation(J,iterations=1)&(ruido(W,H,4,3,seed+8)>.34);o[z,:3]=MUS[np.clip((1.2+3.2*ruido(W,H,3,2,seed+9)).astype(int),0,4)][z] # musgo na junta
    o[m,:3]=t[m]
    for k_,c in ((3,.52),(2,None),(1,None)): # a espessura da placa de cima e a sombra dela no buraco
        z=m&~np.roll(m,k_,0)
        if c:o[z,:3]=(o[z,:3]*c).astype(np.uint8)
        else:o[z,:3]=PISO[1 if k_==1 else 0]
    z=m&~np.roll(m,1,1);o[z,:3]=(o[z,:3]*.6).astype(np.uint8);b=~m&np.roll(m,1,0)&(ruido(W,H,6,3,seed+11)>.22);o[b,:3]=PISO[6];b=~m&np.roll(m,-1,0);o[b,:3]=(o[b,:3]*.8).astype(np.uint8)
    ys,xs=np.where(nd.binary_erosion(m,iterations=3)&(np.arange(H)[:,None]>8)&(np.arange(H)[:,None]<H-8))
    for i in r.permutation(len(ys))[:int(len(ys)*.011)]: # cacos de mármore
        a=r.randint(3,8);h=r.randint(2,4);c=r.randint(3,6);X=int(xs[i]);Y_=int(ys[i]);e=r.randint(0,2)
        for j in range(h):x0=X+(j*e);o[Y_+j,x0:x0+a-j,:3]=PISO[min(7,c+1) if j==0 else c-1]
        o[Y_+h,X:X+a,:3]=T[0]
def salao(c,seed,yb=-28,mosaico=(),inteiro=()):
    """piso de mármore com filetes de ouro, rachado, com terra que entrou pelas brechas"""
    H=CHAO+BARRA;L_=[9,10,11,12,13,14,16,17,18,20,21,23,24,26,27,29];k,J,I,U=ladrilho(LARG,H,seed,PISO,L_);o=vazio(LARG,H);o[...,:3]=PISO[k];o[...,3]=255;Y=np.cumsum([0]+L_);yy,xx=np.mgrid[0:H,0:LARG]
    for i in (6,12): # filetes
        y=Y[i];z=(np.abs(yy-y-(ruido(LARG,H,40,20,seed)-.5)*-1.2)<1.6)&(fbm(LARG,H,70,30,seed+3+i,3)>.40);o[z]=tinta(.45+.45*ruido(LARG,H,9,3,seed+4),OURO[1:6],.2)[z]
    for x,y,a in mosaico: # disco solar deitado, meio gasto
        q=np.repeat(a,3,0)[::5];h,w=q.shape[:2];X=int(x+MARGEM-w//2);Y0=int(y+BARRA-h//2);g=(fbm(w,h,24,12,seed+7,3)>.38)&(q[...,3]>0);s=o[Y0:Y0+h,X:X+w];s[g,:3]=(s[g,:3]*.42+q[g,:3]*.58).astype(np.uint8)
    falhas(o,J,I,U,seed+9,yy-BARRA,poupa=sum((((xx-MARGEM-x)/(a.shape[1]*.56))**2+((yy-BARRA-y)/(a.shape[0]*.36))**2<1).astype(int) for x,y,a in mosaico if x in inteiro) if inteiro else None);trinca(o,seed+13,PISO,70,comp=(18,60))
    c.terra=o;corte(c.terra,170+BARRA,TERRA[:6],'0a0a14',seed+15);y=np.arange(H)[:,None]-BARRA;l=yb+(linha(LARG,40,seed+17,3)-.5)*4;f=np.clip((4-y)/(4-yb),0,1)+(bay(H,LARG)-.5)*.16;q=(np.floor(np.clip(f,0,1)*6)/6*.60)[...,None];c.terra[...,:3]=np.where(y[...,None]<6,(c.terra[...,:3]*(1-q)+pal('16264e')[0]*q),c.terra[...,:3]).astype(np.uint8);c.terra[y<l]=0
def vitral(w,h,seed,tema=0,quebrado=.06):
    """janela alta em arco com chumbo e vidro aceso: losango alado (0), sol (1) ou folhas de luz (2). Devolve a janela, a cor lisa e a máscara"""
    yy,xx=np.mgrid[0:h,0:w].astype(float);cx=(w-1)/2;X=(xx-cx)/(w/2);R=w/2.;topo=(yy>=R*1.25)|((np.abs(xx-cx)/R)**1.9+((R*1.25-yy)/(R*1.25))**2<=1);m=topo;r=np.random.RandomState(seed);cy=h*.40;Y=(yy-cy)/(w/2.);d=np.hypot(X,Y);an=np.arctan2(Y,X)
    VID=[pal(c) for c in ('123a86 1f5cb4 3a8ad8 8cc8f4','0e6a94 1c9cc0 58d4e4 c0f8f8','8a5418 c88a24 f4c84c fff2a8','6a3a8a 9a62b8 cc9ce0 f0d8fa','dce8f4 f0f8ff ffffff ffffff','2a4aa0 3c6ac8 6a9cec b8d8fc')]
    if tema==0:
        los=np.abs(X)/.34+np.abs(Y)/.62;asa=(np.abs(X)>.20)&(np.abs(X)<.96)&(Y>-.62+np.abs(X)*.10)&(Y<.20-np.abs(X)*.55+.10*np.sin(np.abs(X)*14));k=np.where(los<1,1,np.where(asa,2,np.where(d>1.35,5,0)));sub=np.where(los<1,np.floor(los*2)+2*(X>0)+4*(Y>0),np.where(asa,np.floor((Y+np.abs(X)*.6+1)*7),np.floor((an+3.2)*2.2)+np.floor(d*2.1)*9))
    elif tema==1:k=np.where(d<.30,2,np.where(d<.92,np.where(np.floor((an+3.1416)/(math.pi/8))%2==0,2,0),np.where(d<1.06,4,5)));sub=np.where(d<.30,0,np.where(d<.92,np.floor((an+3.1416)/(math.pi/8)),np.floor((an+3.2)*2.5)+np.floor(d*2.3)*11))
    else:f=np.abs(X)*1.1+.12*np.sin(yy/7.);k=np.where(np.abs(X)<.10,2,np.where(np.floor((yy/h*7+f*1.4))%2==0,1,3));sub=np.floor(yy/h*7+f*1.4)*4+(X>0)
    id_=(k*97+sub).astype(int);ch=np.zeros((h,w),bool);ch[:,1:]|=id_[:,1:]!=id_[:,:-1];ch[1:]|=id_[1:]!=id_[:-1];ch|=(yy.astype(int)%int(h/3.6)==0);tom=r.rand(9999)[id_%9999];t=(.40+.40*tom if tema else np.where((k==1)|(k==2),.62+.34*tom,.06+.42*tom))+(fbm(w,h,9,12,seed+1,2)-.5)*.35+.16*(1-yy/h);o=vazio(w,h);liso=np.zeros((h,w,3),np.uint8)
    for i,P in enumerate(VID):z=m&(k==i);o[z,:3]=P[np.clip(t*4,0,3).astype(int)][z];liso[z]=P[2]
    o[m,3]=255;fu=m&(r.rand(9999)[(id_*7+3)%9999]<quebrado);o[fu,:3]=pal('0a1228')[0];liso[fu]=0;o[ch&m,:3]=pal('0c1020')[0];return o,liso,m
def poe_vitral(c,o,x,y,w,h,seed,tema=0,quebrado=.06,f=.9,chao_=1.):
    """encaixa o vitral na parede, com moldura de ouro, e deita a cor dele no piso. (x,y) = meio e topo em px do mapa"""
    a,liso,m=vitral(w,h,seed,tema,quebrado);X=int(x-w//2+MARGEM);Y=int(y+HOR);M=np.zeros(o.shape[:2],bool);M[Y:Y+h,X:X+w]=m;d=nd.distance_transform_edt(~M[Y-16:Y+h+16,X-16:X+w+16]);yy,xx=np.mgrid[0:h+32,0:w+32].astype(float);z=(d>0)&(d<=5.4);t=.50-.10*(xx-w/2)/w*2+.25*(d<1.6)-.28*(d>4.2)+(fbm(w+32,h+32,8,8,seed,2)-.5)*.4;t=np.where(((yy//11)%2==0)&(d>1.6)&(d<4.2),t+.10,t);s=o[Y-16:Y+h+16,X-16:X+w+16];projeta(s,z|(d==0),3,5,.5,3);s[z]=tinta(np.clip(t,.02,.99),OURO,.15)[z];s[(d==0)]=0;cola(c.vivo,a,X,Y);c.vaos_.append(M)
    c.luz(x,y+h*.45,h*1.5,'8cc8f4',f,.9,int(h*.55))
    if chao_: # a mancha colorida inclinada no chão
        H=CHAO+BARRA;ch=c.terra
        for j in range(74):
            v=j/74.;q=liso[min(h-1,int(h*(.12+.80*v)))];l=int(w*(1.0+.5*v));xs=(np.arange(l)*w/l).astype(int);X2=int(x+26+j*.55-l//2+MARGEM);Y2=12+j+BARRA;s=ch[Y2,X2:X2+l,:3].astype(float);k=(q[xs].sum(-1)>0)&m[min(h-1,int(h*(.12+.80*v)))][xs];b=BAYER[j%4,(np.arange(l)+X2)%4];g=k&(b<(.62*chao_*(1-v*.65)));s[g]=np.clip(s[g]*.62+q[xs][g]*.42+8,0,255);ch[Y2,X2:X2+l,:3]=s.astype(np.uint8)
def coluna_caida(w,r,seed,lado=1):
    """fuste tombado: caneluras deitadas, tambores separados e o corte redondo numa ponta"""
    h=r*2+4;o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);v=(yy-h/2+.5)/r;fim=w-10-7*ruido(2,h,2,4,seed)[:,:1]-6*np.sin(yy*.5);m=(np.abs(v)<=1)&(xx>r*.55)&(xx<fim);t=.80-.62*(v*.5+.5)+(fbm(w,h,30,3,seed+1,2)-.5)*.3;t=np.where((np.floor((np.arcsin(np.clip(v,-1,1))+1.6)*5.2)%2)==0,t-.13,t+.04);j=(xx-6*np.sqrt(np.clip(1-v*v,0,1)))%46<1.4;t=np.where(j,t-.34,t);o[m]=tinta(np.clip(t,.02,.99),MAR,.15)[m]
    d=np.hypot((xx-r*.6)/(r*.52),v);f=d<=1;u=.66-.10*(xx-r*.6)/r+(fbm(w,h,8,8,seed+3,2)-.5)*.3-.22*(np.abs(d-.72)<.08);o[f]=tinta(np.clip(u,.02,.99),MAR,.15)[f];o=contorna(o,'141a2e');return o if lado>0 else vira(o)
def cristais(w,h,seed,p=CRI,n=6):
    """moita de cristais: agulhas facetadas que abrem em leque"""
    o=vazio(w,h);r=random.Random(seed);L=sorted([(r.random(),i) for i in range(n)])
    for z,i in L:
        a=(i-(n-1)/2)/n*1.5+(r.random()-.5)*.2;c=h*(.52+.46*r.random())*(1-abs(a)*.35);l=w*.07*(1.1+r.random()*.8);bx=w/2+(i-(n-1)/2)*w*.10;yy,xx=np.mgrid[0:h,0:w].astype(float);dx=math.sin(a);dy=-math.cos(a);s=(xx-bx)*dx+(yy-h+1)*dy;q=(xx-bx)*-dy+(yy-h+1)*dx;la=np.where(s<c*.74,l*(.62+.38*s/(c*.74)),l*np.clip((c-s)/(c*.26),0,1));m=(s>-3)&(s<c)&(np.abs(q)<=la);t=np.where(q<-la*.30,.86,np.where(q<la*.36,.56,.24))+.16*(s/c)-.10+(fbm(w,h,6,12,seed+i,2)-.5)*.22;t=np.where(np.abs(q+la*.30)<.6,t+.18,t);u=vazio(w,h);u[m]=tinta(np.clip(t,.02,.99),p,.12)[m];cola(o,contorna(u,'08182c')[1:-1,1:-1],0,0)
    return o
def poe_cristal(c,L):
    for x,dy,w,h,s in L:c.acesa(cristais(w,h,s),x,dy);c.luz(x,dy-h*.5,h*2.1,CR,.85,.85,int(h*.62),.55)
@guarda
def colunata(w,h,seed,cor_,f,n,r,janela,topo):
    """salão ao longe: colunas altas e, entre elas, janelas acesas. Repete na largura"""
    o=vazio(w,h);R=random.Random(seed);yy,xx=np.mgrid[0:h,0:w].astype(float);L=w/n;m=np.ones((h,w),bool);t=.42+(fbm(w,h,60,40,seed,3,True)-.5)*.5-.2*(yy/h);o[...]=tinta(t,AZ[1:5],.3)
    ou=o.copy()
    for i in range(n):
        cx=int((i+.5)*L)
        if janela:
            a,_,mm=vitral(janela,topo-34,seed+i*3,i%3,.10);a=a.copy();cola(o,a,cx-janela//2,h-topo,True)
    o=nevoa(o,cor_,f*.86)
    q=vazio(w,h)
    for i in range(n):base(q,pilar(topo+44,r,MAR,seed+i,canal=3,anel=58 if i%2 else 0),int(i*L),h+2,True)
    y=h-topo-24
    if y>0:z=(yy<y)|((yy>=y)&(yy<y+10));q[z]=tinta(.5+.3*(yy<y+2)-.2*(yy>y+7)+(fbm(w,h,50,20,seed+5,2,True)-.5)*.4,AZ[1:6],.2)[z];z=(yy>=y+3)&(yy<y+6);q[z]=tinta(.5+(fbm(w,h,30,9,seed+6,2,True)-.5)*.6,OURO[1:5],.2)[z]
    q=nevoa(q,cor_,f);cola(o,q,0,0);return o
@guarda
def ruina_perto(w,h,seed,cor_,f):
    """colunas grandes, montes de entulho e cristais, já na penumbra. Repete na largura"""
    o=vazio(w,h);r=random.Random(seed)
    for i in range(5):x=int((i+.2+r.random()*.4)*w/5);base(o,pilar(h+10 if i%3 else 120,17,MAR,seed+i,quebrado=0 if i%3 else 1,canal=4,anel=70),x,h+4,True)
    for i in range(6):W=r.randrange(110,230);H=r.randrange(18,46);x=int((i+r.random()*.6)*w/6);base(o,rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.6*(.75+.25*math.sin(u*9+i)),seed+i,4,12),seed+i,TERRA,14,.75),x,h+3,True)
    o=nevoa(o,cor_,f)
    for i in range(6):x=r.randrange(w);base(o,nevoa(cristais(30,r.randrange(20,34),seed+i),cor_,f*.5),x,h-r.randrange(2,14),True)
    return o
def fundo_comum(c):
    c.camada('*ceu',ceu(1024,300,'05081a 080d28 0c163a 122250 1a3468 285088 4274a8 6a9cc4',6,.10,.5,1.3),.03,-292);c.camada('*salao',colunata(1024,250,41,'284a86',.62,8,7,46,132),.13,-250)
    c.camada('*raios',raios(1024,250,43,'cfe4ff',6,.5),.20,-250,0,.13,.6,6);c.nevoa(.26,-90,90,NEV,.20,3,3);c.camada('*ruina',ruina_perto(1408,250,53,'0f1c44',.46),.42,-244);c.nevoa(.55,-50,50,NEV,.26,5,7)
def monte(w,h,seed):
    """terra e placas de mármore que desabaram do teto"""
    o=vazio(w,h+6);m=silhueta(w,h,lambda u:math.sin(math.pi*min(1,max(0,u)))**.75*(.80+.20*math.sin(u*8+seed)),seed,4,14);a=terra_parede(m,seed,TERRA,None,11);cola(o,a,0,6);r=random.Random(seed)
    for i in range(int(w/16)):
        x=r.randrange(8,w-20);ys=np.where(o[:,x,3]>0)[0]
        if len(ys)<6:continue
        W=r.randrange(10,26);H=r.randrange(7,14);b=rocha(silhueta(W,H,lambda u:.78+.18*math.sin(u*7+i) if .05<u<.95 else .3,seed+i,1.2,6),seed+i,MAR if r.random()<.7 else AZ[1:],12,.8,volume=.8,desce=.5);cola(o,b,x-W//2,int(ys[0]+r.random()*len(ys)*.55)-3)
    return o
def asa_ouro(f=1.5,seed=3):
    """asa dourada, feita da asa do anjo do templo"""
    a=peca('olWing');q=a[2:62,0:52].copy();q[52:,40:]=0;return amplia(maior(q),f,OURO,seed,detalhe=.12,suave=.5)
def areia(h,seed,w=5):return queda(w,h,seed,pal('5a4a3a 7a664e 9a8464 baa480 d8c69c f0e2bc fff6dc'),8,topo=2,larga=1.3,fios=(1.4,16),espuma=.5)
def so_cristal(k):
    """o cristal do atlas sem a relva e a sombra do pé"""
    a=peca('fly_Crystael%d'%k).copy();r,g,b=[a[...,i].astype(int) for i in range(3)];a[(b<r+22)|(b<80)|(g>b+16)]=0;return contorna(maior(a,1),'0c2c44')
def lascas(c,L,cor_=CR):
    """pedaços de cristal que flutuam, cada um no seu compasso. L=[(x,y,peça,altura,período)]"""
    for i,(x,y,a,am,per) in enumerate(L):c.op('b',am,per,i*.37,[['p',1,0,[[c.peca(a,None,[a.shape[1]//2,a.shape[0]//2,int(max(a.shape)*.9),'#'+cor_]),int(x)-a.shape[1]//2,int(y)-a.shape[0]//2]]]])
@guarda
def rodape_mar(w,h,seed,p):
    o=vazio(w,h);r=random.Random(seed)
    for k in range(9):x=int((k+r.random()*.5)*w/9);W=r.randrange(50,130);H=r.randrange(10,24);base(o,rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*(.7+.25*math.sin(u*13+k)),seed+k,3,9),seed+k,p,12,.75),x,h+2,True)
    for x,q in ((330,1),(1120,-1)):base(o,troca(pilar(44,9,MAR,x,quebrado=q,canal=4),p,0,.9),x,h+8,True)
    for x in (610,1430):base(o,troca(cristais(30,26,x),pal('0a1428 12284a 1e4a74 3478a0'),0,1),x,h-2,True)
    return o
def frente_comum(c):
    c.camada('*rodape',rodape_mar(1700,48,61,pal('060918 0b1026 131b3a 1e2a52 30406e')),1.2,142,frente=True)
    a=abobada(1410,58,71,pal('060918 0a1024 111a38 1a284e 263a68 3a5486'),3,8,42);H,W=a.shape[:2];m=a[...,3]>0;fim=np.where(m.any(0),H-1-m[::-1].argmax(0),-1);d=fim[None]-np.arange(H)[:,None];tem=nd.median_filter((fbm(W,H,70,200,75,2,True)>.40)&(ruido(W,H,13,200,79)>.10),(1,5));ouro=pal('1c1012 3c220e 6e4818 a4762e d8ac50 f8e09a');dn=(np.arange(W)%7)[None]<4;t=np.select([d==0,d==1,d==2,d==3,d==4,d==5],[0,2,3+dn*1,3,5,0],-1);z=m&tem&(t>=0)&(np.arange(H)[:,None]>3);a[z,:3]=ouro[t][z];c.camada('*alto',a,1.15,topo=True,frente=True)
    g=c.grupo(1.15,1410,True,1);r=random.Random(73);K=[corrente(h,pal('120c10 3c220e 7a521c b48a38'),gancho=0) for h in (24,38,52)]
    for i in range(7):a=K[i%3];g.pendura(a,int((i+r.random()*.7)*201),r.randrange(-4,4),penduro(a,2.6,4,0))
FIM=lambda m,s:painel(m,s)
class Sala(Dg):
    def __init__(s,*a):super().__init__(*a);s.vaos_=[]
def dg_altheon1():
    c=Sala('dg_altheon1','060a1c','080a14',(.42,.46,.60));c.LZ=[];fundo_comum(c);sol=peca('olSeal');salao(c,1241,mosaico=((1190,86,sol),))
    a=painel(pe_parede(np.ones((ALT,LARG),bool),1259),1261);trinca(a,1263,AZ,46,comp=(20,70));v=np.zeros((ALT,LARG),bool)
    AR=[arco(352,78,-50,-112),arco(1010,96,-44,-112),arco(1846,76,-50,-112)]
    for i,(m,f) in enumerate(AR):aduelas(a,m,f,MAR,1271+i*5,13,15,.25 if i==1 else 0,chave=OURO);v|=m
    rombo=vaos([[(1086,14),(1070,-60),(1098,-96),(1150,-112),(1206,-94),(1236,-58),(1226,-20),(1248,14)],[(1444,14),(1430,-40),(1450,-88),(1500,-108),(1556,-96),(1584,-52),(1574,14)]],1277,9,15);v|=rombo
    for y,h,mo in ((-128,11,1),(-206,9,2),(-14,8,2)):friso(a,y,h,OURO,1279+y,motivo=mo)
    livre=espessura(a,v,1281,12);a[livre]=0;contraluz(a,livre,'6a9ad8',.42,1.5);b=vazio(LARG,ALT)
    for q,x,dy in ((pilar(130,10,MAR,11,canal=4),318,-14),(pilar(66,10,MAR,12,quebrado=1,canal=4),400,-13),(pilar(150,11,MAR,13,canal=4,anel=60),968,-14),(peca('olPyre'),1034,-13),(monte(110,30,14),1190,-10),(pilar(90,10,MAR,15,quebrado=-1,canal=4),1500,-13),(monte(90,22,16),1546,-10),(troca(peca('ctAngel'),MAR,.05,1),1846,-13)):base(b,q,x+MARGEM,HOR+dy)
    b=nevoa(b,'14285a',.34);cola(b,a,0,0);p=c.plano=b
    # chegada: escadaria de mármore com sol
    ceu_=forma(LARG,ALT,MP([(-170,-280),(116,-280),(140,-190),(160,-120),(172,-60),(174,8),(-170,8)]),1291,3,16);esp=espessura(p,ceu_,1293,12);yy,xx=np.mgrid[0:ALT,0:LARG].astype(float);d=np.hypot((xx-MARGEM+70)/230.,(yy-HOR+170)/200.);u=tinta(np.clip(1.05-d*.92+(fbm(LARG,ALT,46,40,1295,3)-.5)*.24,0,.99),pal('0a1228 14204a 26406e 4a6a90 84968e c4b47c f0d88c fff2c0 fffdf0'),.55);p[esp]=u[esp];escada_parede(p,[(176-i*22,-8-i*13) for i in range(15)],MAR,1297,5,4,lambda m,s:alvenaria(m,s,AZ[1:],(11,15),(20,40)))
    for x,h,q,an in ((206,152,0,60),(262,152,0,0),(442,152,0,60),(890,152,0,60),(1262,70,1,0),(1412,152,0,60),(1610,96,-1,0),(1752,152,0,60),(1940,152,0,60)):base(p,pilar(h,10,MAR,1301+x,quebrado=q,canal=4,anel=an),x+MARGEM,HOR+8)
    # o disco solar partido, marco da galeria, e os vitrais
    s_=sol.copy();h,w=s_.shape[:2];Y,X=np.mgrid[0:h,0:w].astype(float);g=(X-w*.62-(Y-h*.4)*.3+(ruido(w,h,8,8,5)-.5)*14>0)&(Y<h*.52);ped=s_.copy();ped[~g]=0;s_[g]=0;s_=troca(s_,OURO,.0,1);trinca(s_,7,OURO,14,comp=(16,50));na_parede(p,s_[:, :],1336-w//2+MARGEM,HOR-118,4,6,.45)
    poe_vitral(c,p,530,-104,50,84,1311,2,.10);poe_vitral(c,p,664,-112,66,96,1313,0,.03,1.0);poe_vitral(c,p,798,-104,50,84,1315,1,.16)
    tun,f=arco(2134,78,-42,-94,14);aduelas(p,tun,f,MAR,1323,13,14,.08,chave=OURO);es=espessura(p,tun,1325,14);p[es]=breu(es,'060a1c','1c5a80')[es]
    P=c.poe;P(coluna_caida(150,13,1331),1150,12);P(troca(recorta(ped),OURO,0,1),1300,12);P(monte(120,34,1333),1470,11);P(monte(80,20,1335),1236,11);P(monte(64,16,1337),560,12);P(peca('olStandard'),612,7);P(peca('olStandard'),716,7);P(coluna_caida(86,10,1339,-1),1690,13);P(monte(70,18,1341),1980,12)
    c.fecha();musgo_em(p,1343,MUS,.60,(1,5))
    for x,dy in ((240,11),(470,11),(866,11),(1776,11)):P_=peca('olPyre');c.poe(P_,x,dy);c.FG.append([x,dy-P_.shape[0]+4,.8,'a',34]);c.luz(x,dy-34,96,CR,.7,.9,None,.6)
    c.fecha();poe_cristal(c,[(930,11,40,38,5),(1206,12,30,26,7),(1560,12,44,42,9),(1590,13,24,20,11),(2016,12,34,30,13),(330,10,20,16,15)])
    c.luz(-60,-150,300,'ffd27a',1.5,.95);c.luz(90,-30,210,'ffcf74',.85);c.luz(130,30,200,'ffcf74',.75,.45);c.luz(1336,-60,120,SOL,.35)
    encosta(c,-1,1351,FIM);descida(c,1353,MAR,AZ[1:],'060a1c','1c6a90',borda=MAR[1:],junta=21,tam=(5,9),liso=.55)
    c.acaba();c.camada('feixe',feixes(1355,[(-130,-250,34,.80,260),(-86,-262,48,.70,285),(-24,-262,24,.62,275)],'fff2c0'),1,-HOR,0,.24,.4);c.camada('feixe2',feixes(1357,[(520,-60,40,.55,110),(652,-66,54,.55,120),(790,-60,38,.55,110)],'cfe8ff'),1,-HOR,0,.13,.5)
    q1=areia(116,1361);q2=areia(110,1363,4);c.quadros([(q1,8,1176,4,12),(q2,8,1508,4,12,3),(q2,8,1230,6,12,5)]);g=c.grupo()
    for x,y,s in ((400,-110,3),(1700,-112,5),(1896,-112,7)):e=estandarte(26,68,AZ[1:],s,OURO,2,OURO);g.pendura(e,x,y,[5,e.shape[0],2.2,3,6])
    L1=[so_cristal(k) for k in (4,3,8)];lascas(c,[(926,-54,L1[0],3,4.6),(956,-72,L1[1],4,5.8),(1566,-58,L1[2],3,5.2),(1540,-74,L1[1],4,6.4)])
    c.op('h',c.FG);c.op('l',c.LZ+c.brilho+[[2150,66,76,'#1c6a90']]);c.nevoa(1.0,-14,54,NEV,.13,6,23);frente_comum(c);jamba(c,1365,FIM,tinge='4a90c0')
    c.solta('poeira',34,['ffe2a0','fffbd8','bcf6fa'],-108,130);c.op('e','bando',27,-88,'#0a1024',10)
    c.sons=[['vento',60,440,.35],['fogo',470,110,.2],['fogo',866,110,.2],['vento',1300,600,.2]]
    return c
def gema(n=8,W=112,H=112):
    """o cristal do relicário em n quadros: um reflexo atravessa as facetas e a rachadura respira"""
    P=dict(a=(55,2),l=(14,36),r=(98,31),L=(22,80),R=(90,83),b=(53,110),i=(40,42),j=(70,39),I=(43,82),J=(72,85));F=[('ali',.58),('aij',.90),('ajr',.40),('liIL',.46),('ijJI',.70),('jrRJ',.28),('LIb',.33),('IJb',.52),('JRb',.17)]
    yy,xx=np.mgrid[0:H,0:W].astype(float);T=np.full((H,W),-1.);fi=np.zeros((H,W),int)
    for k,(q,t) in enumerate(F):m=poligono(W,H,[P[c] for c in q]);T[m]=t;fi[m]=k+1
    lasca=((xx-98)*.8+(31-yy)*.5+(ruido(W,H,6,6,3)-.5)*8>-12)&(yy<46)&(xx>82);T[lasca]=-1;M=T>=0;est=ruido(W*2,H,5,60,7);u=np.clip((xx+yy*.55).astype(int),0,W*2-1);tx=(est[yy.astype(int),u]-.5)*.34+(fbm(W,H,22,22,9,3)-.5)*.30;q=np.zeros((H,W),bool);q[:,1:]|=fi[:,1:]!=fi[:,:-1];q[1:]|=fi[1:]!=fi[:-1];q&=M&nd.binary_erosion(M,iterations=1);ra=np.zeros((H,W),bool);r=random.Random(11)
    for x,y,a,c in ((74,16,1.9,62),(52,60,2.4,34),(58,48,.9,30),(44,82,1.4,20)):
        for i in range(c):a+=(r.random()-.5)*.75;x+=math.cos(a)*1.05;y+=math.sin(a)*1.05;ra[max(0,min(H-1,int(y))),max(0,min(W-1,int(x)))]=True
    ra&=M;ra2=nd.binary_dilation(ra,iterations=1)&M&~ra;o=vazio(W*n,H)
    for k in range(n):
        s=.5+.5*math.sin(k/n*6.2832);p=-30+(k/n)*210;t=T+tx+.36*np.exp(-((xx+yy*.55-p)/8.)**2)+.05*s;f=vazio(W,H);f[M]=tinta(np.clip(t,.02,.99),GEMA,.14)[M];f[q,:3]=GEMA[6];f[ra2,:3]=GEMA[1] if s<.5 else GEMA[2];f[ra,:3]=GEMA[7] if s>.3 else GEMA[6];cola(o,contorna(f,'061428')[1:-1,1:-1],k*W,0)
    return o
def garra(P,r0,seed,W=220,H=140):
    """garra de ouro que segura o cristal"""
    o=vazio(W,H);tubo(o,curva([(x,y,r) for x,y,r in P]),OURO[1:],seed,casca=.22);return o
def dg_altheon2():
    c=Sala('dg_altheon2','050818','070912',(.34,.39,.56));c.LZ=[];fundo_comum(c);sol=peca('olSeal');salao(c,2241,mosaico=((1350,92,sol),(700,96,sol)),inteiro=(1350,))
    a=painel(pe_parede(np.ones((ALT,LARG),bool),2259),2261);trinca(a,2263,AZ,60,comp=(20,70));v=np.zeros((ALT,LARG),bool);AR=[arco(420,96,-52,-150),arco(640,96,-52,-150),arco(970,120,-52,-160)]
    for i,(m,f) in enumerate(AR):aduelas(a,m,f,MAR,2271+i*5,14,16,.22 if i==2 else 0,chave=OURO);v|=m
    v|=vaos([[(1040,14),(1070,-50),(1082,-110),(1124,-146),(1150,-104),(1136,-50),(1120,14)]],2277,9,15)
    for y,h,mo in ((-134,11,1),(-212,9,2),(-14,8,2)):friso(a,y,h,OURO,2279+y,motivo=mo)
    livre=espessura(a,v,2281,13);a[livre]=0;contraluz(a,livre,'5a8ad0',.42,1.5);b=vazio(LARG,ALT)
    for q,x,dy in ((pilar(150,11,MAR,11,canal=4,anel=60),372,-14),(monte(110,26,14),470,-10),(troca(peca('ctAngel'),MAR,.05,1),640,-13),(pilar(80,10,MAR,12,quebrado=1,canal=4),916,-14),(pilar(150,11,MAR,13,canal=4),1010,-14),(monte(90,24,16),1080,-10)):base(b,q,x+MARGEM,HOR+dy)
    b=nevoa(b,'10224e',.36);cola(b,a,0,0);p=c.plano=b;yy,xx=np.mgrid[0:ALT,0:LARG].astype(float)
    # chegada: escadaria de frente
    m,f=arco(70,60,-46,-108,8);aduelas(p,m,f,MAR,2291,13,14,chave=OURO);es=espessura(p,m,2293,9);u=tinta(np.clip(.98-np.hypot((xx-MARGEM-70)/76.,(yy-HOR+112)/72.)*.85+(fbm(LARG,ALT,20,16,2295,3)-.5)*.2,0,.99),pal('0a1228 16264e 34507c 6a7c8c b09c6c e8c87c fff0b8'),.5);p[es]=u[es];e=vazio(LARG,ALT);escada_frente(e,70,8,-86,52,31,11,MAR,2297,.60,1.0,.62);e[~(m&(nd.distance_transform_edt(m)>3))]=0;cola(p,e,0,0)
    # ábside do relicário: concha azul com raios de ouro
    m,f=arco(1350,150,-34,-182,8);aduelas(p,m,f,MAR,2301,16,18,.03,chave=OURO);an=(np.arctan2(-(yy-HOR+34),xx-MARGEM-1350)+3.1416)/3.1416*22;g=np.abs(an-np.floor(an)-.5)*2;t=.34+.30*(g-.5)-.22*np.clip(-(yy-HOR+10)/190.,0,1)+(fbm(LARG,ALT,40,30,2303,3)-.5)*.4;co=tinta(np.clip(t,.02,.99),AZ[:6],.25);p[m]=co[m];z=m&(g<.10)&(yy<HOR-34)&(fbm(LARG,ALT,50,40,2305,3)>.40);p[z]=tinta(.45+.4*ruido(LARG,ALT,9,9,2307),OURO[1:5],.2)[z];z=m&(nd.distance_transform_edt(m)<9);p[z,:3]=(p[z,:3]*.5).astype(np.uint8);friso(p,-34,9,OURO,2309,1200+MARGEM,1500+MARGEM,.30,1,m)
    m2,f=arco(1706,48,-42,-88,8);aduelas(p,m2,f,MAR,2311,12,13,chave=OURO);g_=tinta(.10+.55*np.clip((yy-HOR+84)/94.,0,1)+(fbm(LARG,ALT,14,12,2313,2)-.5)*.3,AZ[:5],.4);p[m2]=g_[m2]
    for x,h,R,q in ((310,190,12,0),(530,190,12,0),(748,190,12,0),(1180,190,12,0),(1520,190,12,0),(1640,152,10,0),(1772,152,10,0),(2010,152,10,0),(182,152,10,0),(838,84,12,1)):base(p,pilar(h,R,MAR,2321+x,canal=4,anel=62 if x!=838 else 0,quebrado=q),x+MARGEM,HOR+8)
    poe_vitral(c,p,1884,-106,56,88,2331,0,.08,.8);poe_vitral(c,p,232,-100,36,72,2333,2,.14,.6)
    # o relicário: asas de ouro, garras e o cristal rachado
    P=c.poe;A=asa_ouro(1.62,3);na_parede(p,A,1350-52-A.shape[1]+34+MARGEM,HOR-8-A.shape[0]-4,6,6,.45);A2=vira(A).copy();h_,w_=A2.shape[:2];Y,X=np.mgrid[0:h_,0:w_].astype(float);A2[(X>w_*.60+(ruido(w_,h_,8,8,5)-.5)*16)&(Y<h_*.50)]=0;na_parede(p,A2,1350+52-34+MARGEM,HOR-8-A.shape[0]-4,6,6,.45)
    P(monte(120,24,2341),1236,11);P(monte(104,20,2343),1472,11)
    for i,(w,y) in enumerate(((214,13),(180,5),(146,-3))): # degraus do altar
        d=vazio(w+4,12);yy2,xx2=np.mgrid[0:12,0:w+4].astype(float);mm=(xx2>1)&(xx2<w+2)&(yy2<11);t=.60-.0012*xx2+.24*(yy2<3)-.26*(yy2>8)+(fbm(w+4,12,14,5,2345+i,2)-.5)*.4;d[mm]=tinta(np.clip(t,.02,.99),MAR,.15)[mm];z=mm&(yy2>=5)&(yy2<8)&(fbm(w+4,12,40,12,2349+i,2)>.36);d[z]=tinta(.5+.4*ruido(w+4,12,6,3,2351+i),OURO[1:6],.2)[z];P(contorna(d,'141a2e'),1350,y)
    def tampo(w,h): # mármore com filete de ouro e losango no meio
        yy,xx=np.mgrid[0:h,0:w].astype(float);u=np.abs(xx-(w-1)/2);t=.70-.12*(1-yy/h)+(fbm(w,h,26,10,2361,3)-.5)*.40-.0012*xx;o=tinta(np.clip(t,.04,.99),MAR,.2);q=np.minimum(w/2-9-u-(1-yy/23.)*5,np.minimum(yy-3,19-yy));z=((q>=0)&(q<1.6))|(np.abs(u/15.+np.abs(yy-11)/6.5-1)<.12);o[z]=tinta(.45+.45*ruido(w,h,8,4,2363),OURO[1:6],.2)[z];return o
    def frisa(w,h):
        yy,xx=np.mgrid[0:h,0:w].astype(float);o=tinta(np.clip(.50+(fbm(w,h,20,8,2365,2)-.5)*.4,.04,.99),MAR,.2);z=(yy>=25)&(yy<28);o[z]=tinta(.35+.5*((xx.astype(int)%9)<5)*np.ones((h,1))*.6+.2*ruido(w,h,5,3,2367),OURO[1:6],.2)[z];return o
    estrado(c,1700,92,2369,tampo,frisa,'141a2e')
    P(coluna_caida(130,13,2353),560,13);P(monte(110,26,2355),900,12);P(monte(70,18,2357),1600,12);P(peca('olStandard'),1828,8);P(peca('olStandard'),1940,8);c.fecha();musgo_em(p,2359,MUS,.62,(1,5))
    for x,dy in ((282,12),(1212,14),(1490,14),(1660,12),(1752,12)):P_=peca('olPyre');c.poe(P_,x,dy);c.FG.append([x,dy-P_.shape[0]+4,.8,'a' if x<1600 else 'v',34]);c.luz(x,dy-34,90,CR if x<1600 else 'ffc060',.6,.9,None,.6)
    c.fecha();poe_cristal(c,[(1262,13,46,46,5),(1440,14,50,52,7),(1418,16,26,24,9),(1290,16,24,22,11),(960,12,36,32,13),(500,12,30,26,15),(2050,12,38,34,17)])
    c.luz(1350,-58,360,CR,1.05,.72,130);c.luz(1350,26,330,CR,.75,.34);c.luz(70,-80,170,'ffd27a',1.0,.9);c.luz(80,16,150,'ffd27a',.6,.45);c.luz(1706,-24,90,'ffd27a',.7)
    encosta(c,-1,2371,FIM);encosta(c,1,2373,FIM);c.acaba();c.camada('raio',radiais(2375,1350,-58,46,240,22,'bcf6fa'),1,-HOR,0,.16,.6)
    c.quadros([(gema(),8,1350,0,7)]);g=c.grupo()
    for i,(Q,sd) in enumerate((([(70,136,8),(44,118,7),(36,92,5.5),(50,70,3.6),(60,62,1.6)],1),([(150,136,8),(176,118,7),(184,92,5.5),(170,70,3.6),(160,62,1.6)],2),([(110,138,7),(104,122,6),(108,106,4),(112,96,1.6)],3))):o=garra(Q,0,2381+i);ys=np.where(o.any((1,2)))[0];xs=np.where(o.any((0,2)))[0];g.poe(contorna(recorta(o),'1c0e08'),1350-110+(xs[0]+xs[-1])//2,9-(140-ys[-1]))
    L1=[so_cristal(k) for k in (4,3,3,8,9)];lascas(c,[(1284,-92,L1[0],4,4.6),(1418,-98,L1[4],5,5.6),(1438,-70,L1[1],3,4.1),(1262,-62,L1[3],4,6.1),(1300,-30,L1[2],3,5.0),(1406,-28,L1[4],3,5.3),(1230,-96,L1[2],5,6.8),(1470,-104,L1[2],5,7.2)])
    for x,y,s in ((530,-122,3),(748,-122,5),(1580,-116,7)):e=estandarte(28,72,AZ[1:],s,OURO,2,OURO);g.pendura(e,x,y,[5,e.shape[0],2.2,3,6])
    q1=areia(140,2391);q2=areia(126,2393,4);c.quadros([(q1,8,930,6,12),(q2,8,1096,4,12,3),(q2,8,476,2,12,5)]);c.op('h',c.FG);c.op('l',c.LZ+c.brilho);c.nevoa(1.0,-14,54,'8ad0e8',.15,6,23);frente_comum(c)
    c.solta('poeira',36,['bcf6fa','f4ffff','ffe2a0'],-108,130);c.solta('brasa',12,['f4ffff','78dcf0','1e80b8'],-100,30,frente=False)
    c.sons=[['fonte',1350,340,.4],['vento',70,420,.25],['vento',800,600,.2],['fogo',1706,120,.25]]
    return c
CENAS=[dg_altheon1,dg_altheon2]
