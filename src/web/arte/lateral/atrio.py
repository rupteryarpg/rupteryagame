# Átrio do Sol, em dois trechos. 1: manhã na arcada clara dos Arcos do Átrio, com o mar por trás, pátio de treino de areia, armas e estandartes.
# 2: meio-dia no Átrio do Sol, com a fonte grande, a escadaria e o templo na colina. Peças do mapa antigo em pecas.py e a montagem de cnossos.py.
from cnossos import *
AZ_=pal('0e1c38 17305a 21467e 2f62a4 4a86c4 7ab0dc');CAR=pal('2c0c14 541420 86202a b43434 d85c48 f09468');OU_=pal('5a3a1e 8a5a2a c08a3c e8b850 fff0a8');MASTRO=pal('2a1c16 4a3426 6e5038 946e4a b8905e')
MARE=pal('2c6c96 3a80a6 4c96b4 66aec2 8cc8ce b8e0da e2f4ea')
@guarda
def mar(w,h,seed,p,n=6):
    """mar ao longe em n quadros: faixas deitadas que andam, mais claras perto do horizonte, com brilho de sol em riscos"""
    o=vazio(w*n,h);yy=np.arange(h)[:,None]/h;A=[ruido(w,h,38,1.5,seed+k,True) for k in range(3)];B=ruido(w,h,9,1.1,seed+9,True)
    for q in range(n):
        f=q/n;t=.66-.52*yy;s=sum(np.roll(a,int(round(w*f*(1 if k%2 else -1)))*0+int(round(9*math.sin(6.2832*(f+k/3.)))),1)*(.5+.5*math.cos(6.2832*(f+k/3.))) for k,a in enumerate(A))/1.5;t=t+(s-.5)*.62;b=(np.roll(B,int(6*math.sin(6.2832*f)),1)+.25*math.sin(6.2832*f)*(np.arange(w)%7<3)>.86-.10*(1-yy));t=np.where(b,.97,t);o[:,q*w:(q+1)*w]=tinta(np.clip(t,.02,.99),p,.35)
    return o
def vela_de_barco(s=1.,seed=1,pano=CAR):
    """galera ao longe: casco curvo com popa e proa erguidas, remos, vela inflada com faixas claras e um sol, verga, cordas e flâmula"""
    w,h=int(56*s),int(48*s);o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);X=(xx+.5)/s-28;Y=(yy+.5)/s;R_=ruido(w,h,7,1.6,seed);VELA_=pal('9a8468 c4ae8a e2d2ae f6ecd0 fffaea')
    u=X/24;alto=36.5-9*np.clip(-u-.55,0,1)**1.25*2.6-6*np.clip(u-.6,0,1)**1.3*2.4;baixo=43.5-4.6*u**2-2.5*np.clip(np.abs(u)-.75,0,1);c=(np.abs(u)<1)&(Y>alto)&(Y<baixo)
    t=.62-.42*(Y-alto)/7+(R_-.5)*.26;o[c]=tinta(np.clip(t,.03,.99),MASTRO,.15)[c];b=c&(Y<alto+1.3);o[b]=tinta(np.clip(.86-.10*u,.1,.99),OU_,.1)[b]
    for k in range(-5,6): # remos: sobem da água, inclinados para trás
        l=(np.abs(X-(k*3.4-(Y-39)*.55))<.55)&(Y>38.5)&(Y<45.5);o[l]=[*MASTRO[4],255]
    o[(np.abs(X-1)<.6)&(Y>3)&(Y<37)]=[*MASTRO[1],255]
    v_=(Y-8)/21;meia=14.5+1.9*np.sin(np.pi*np.clip(v_,0,1))-1.2*v_;x_=(X-1.8)/meia;base_=29-3.2*(1-x_**2);v=(np.abs(x_)<1)&(Y>8+.8*x_**2)&(Y<base_)   # pano inflado: laterais abertas e barra em arco
    t=.74-.30*np.clip(x_*.8+.25,-.4,1.2)-.16*np.abs(v_-.45)+.10*(np.abs((x_*5)%1-.5)<.12)*-1+(R_-.5)*.12;faixa=(v_>.70)&(v_<.86)|(v_<.10)
    o[v]=np.where(faixa[...,None],tinta(np.clip(t+.10,.05,.99),VELA_,.1),tinta(np.clip(t,.05,.99),pano,.1))[v];d=np.hypot(X-2.2,(Y-16.6)*1.05);r=v&(d<4.1);o[r]=tinta(np.clip(.95-.10*d-.05*(X-2),.1,.99),OU_,.1)[r]
    an=np.arctan2(Y-16.6,X-2.2);q=v&(d>=4.1)&(d<6.4)&(np.cos(an*8)>.35);o[q]=tinta(np.full((h,w),.72),OU_,.1)[q]
    y=(np.abs(Y-7.6-.02*X)<.8)&(np.abs(X-1.8)<16);o[y]=[*MASTRO[2],255]
    for x0,y0,x1,y1 in ((1,5,-22,33),(1,5,22,33)): # cordas
        for k in range(int(40*s)):
            f=k/(40*s);a,b_=int((x0+(x1-x0)*f+28)*s),int((y0+(y1-y0)*f)*s)
            if 0<=a<w and 0<=b_<h and not o[b_,a,3]:o[b_,a]=[*MASTRO[3],150]
    p=(X>1)&(X<9)&(np.abs(Y-3.4-.7*np.sin(X*.9))<1.3-(X-1)*.10);o[p]=[*pano[3],255];return o
def arcada(c,x0,n,seed,vao=66,pe=22,mola=-44,alto=-104,cai=(),pano=None):
    """arcada clara de n vãos a partir de x0: pilares, aduelas, cornija com dentes e o alto comido pelo tempo. cai: vãos cujo arco desabou.
       Devolve os meios dos vãos e dos pilares"""
    L=n*vao+(n+1)*pe;W=L+40;H=150;yy,xx=np.mgrid[0:H,0:W].astype(float);Y=yy-H;X=xx-20;m=(X>=0)&(X<L)&(Y>=alto)&(Y<8);V=np.zeros((H,W),bool);F=[]
    for i in range(n):
        cx=pe+vao/2+i*(vao+pe);r=vao/2;v=(np.abs(X-cx)<r)&(Y>=mola)|(np.hypot(X-cx,(Y-mola)*1.04)<r)&(Y<mola);V|=v;F.append((cx,v))
    topo=alto+np.zeros(W);R_=np.random.RandomState(seed);topo=topo+17*np.clip((linha(W,34,seed,3)-.50)*6,0,1)+(linha(W,6,seed+1,2)-.5)*4
    for i in cai:
        cx=pe+vao/2+i*(vao+pe);u=np.abs(np.arange(W)-20-cx)/(vao/2+pe*.45);topo=np.where(u<1,np.maximum(topo,mola+6-26*u**2.2-10*(linha(W,13,seed+i,2)-.5)),topo)
    m&=Y>=topo[None]
    if 0 in cai or True: # as pontas da arcada acabam em pedra solta
        for s in (0,1):u=(np.arange(W)-20) if s==0 else (L+20-np.arange(W));m&=~((u[None]<(9*ruido(W,H,7,12,seed+5+s)[:, :]))&(Y<mola+10))
    m=quebra(m,seed+3,1.5,8);M=m&~V;o=alvenaria(M,seed+7,CLARA,(12,17),(20,42),.14,1.8,0,.01)
    for i,(cx,v) in enumerate(F): # aduelas
        d=nd.distance_transform_edt(~v);an=np.arctan2(np.maximum(0,mola-Y),np.abs(X-cx)+.01);z=M&(d>0)&(d<=11+1.6*(ruido(W,H,6,6,seed+i)-.5))&(Y<mola+2);k=np.floor(an/(math.pi/2)*5.5);f=(an/(math.pi/2)*5.5)%1;t=.66+(R_.rand(40)[(k+(X>cx)*9+i*3).astype(int)%40]-.5)*.30-.10*np.sign(X-cx)+(fbm(W,H,7,6,seed+i+20,2)-.5)*.34;t=np.where((np.minimum(f,1-f)*17<1.0)|(d>10),.08,t);t=np.where(d<2,t+.14,t);o[z]=tinta(np.clip(t,.02,.99),CAPA,.12)[z];z=M&(d<=1.4)&(d>0);o[z,:3]=CAPA[1]
        q=vazio(15,22);y2,x2=np.mgrid[0:22,0:15].astype(float);kq=(np.abs(x2-7)<4.4+(21-y2)*.12);q[kq]=tinta(np.clip(.78-.03*y2-.03*(x2-7),.1,.99),CAPA[1:],.1)[kq]
        if i not in cai:cola(o,contorna(q,'5a4a44'),int(20+cx-8),int(H+mola-vao/2-20))
    for i in range(n+1): # imposta: o friso do pé do arco
        a=20+i*(vao+pe)-3;b=a+pe+6;z=M&(xx>=a)&(xx<b)&(Y>=mola-1)&(Y<mola+6);t=.80-.09*(Y-mola)+(ruido(W,H,9,4,seed+i+40)-.5)*.3;o[z]=tinta(np.clip(t,.05,.99),CAPA,.12)[z];z2=(xx>=a)&(xx<b)&(Y>=mola-1)&(Y<mola+6)&V&((xx<a+3)|(xx>=b-3));o[z2]=tinta(np.clip(t-.1,.05,.99),CAPA,.12)[z2]
    z=M&(Y<alto+15)&(Y>=alto+9);den=((xx.astype(int)//5)%2==0);o[z&den,:3]=CAPA[5];o[z&~den,:3]=CAPA[1];z=M&(Y<alto+9);t=.86-.05*(Y-alto)+(ruido(W,H,14,4,seed+60)-.5)*.3;o[z]=tinta(np.clip(t,.05,.99),CAPA[1:],.12)[z]
    b=M&nd.binary_dilation((~m)&(Y<-20),iterations=2);o[b]=tinta(.62+.36*ruido(W,H,5,4,seed+61),CAPA[2:],.2)[b];k=1-.20*np.clip((X-(X//(vao+pe))*(vao+pe)-pe*.55)/pe,0,1)*(X%(vao+pe)<pe);o[M,:3]=(o[M,:3]*k[M][:,None]).astype(np.uint8);trinca(o,seed+63,CAPA,int(n*2.2),comp=(12,40));q=vao+pe;o=gasta(tambores(o,seed+71,H+mola+7,H,[(20+i*q-6,20+i*q+pe+6) for i in range(n+1)],(9,18)),seed+73,(9,21));o=contorna(o,'3a2e30');hera(o,seed+65,HERA,.60,(4,34),cheia=.9);return o,x0-20-1,[x0+cx for cx,_ in F],[x0+pe/2+i*(vao+pe) for i in range(n+1)]
def poe_arcada(c,x0,n,seed,**k):
    a,x,V,P=arcada(c,x0,n,seed,**k);h,w=a.shape[:2];c.em(a,x+w//2,1+0*h);return V,P
def bandeira(c,x,y,h,seed,p,signo,g=None,w=26):
    """estandarte com o pano ondulado: a beira faz curva, não régua"""
    e=np.pad(estandarte(w,h,p,seed,OU_,signo,MASTRO),((0,0),(3,3),(0,0)));q=e.copy()
    for j in range(6,e.shape[0]):e[j]=np.roll(q[j],int(round((1.1+1.1*min(1,j/h))*math.sin(j/5.6+seed))),0)
    (g or c.gb).pendura(c.luz(e),x,y,[4,e.shape[0],2.8,4,5])
def lancas(n=5,seed=3):
    """cavalete de lanças com dois escudos encostados"""
    w,h=66,74;o=vazio(w,h);r=random.Random(seed);M_=MASTRO
    for x in (9,55):tubo(o,[(x-3,h+1,2.4),(x,h-28,2.0),(x+2,h-46,1.8)],M_,seed+x);tubo(o,[(x+5,h+1,2.2),(x+1,h-26,1.8)],M_,seed+x+1)
    for i in range(n):
        x=15+i*36/(n-1.);t=r.uniform(-3,3);tubo(o,[(x+t*.6,h-3,1.3),(x-t,13+r.randrange(6),1.2)],pal('3a2418 6a4428 96683c c09458'),seed+i,contorno=True);X=int(x-t);y=int(8+r.randrange(4));F=pal('4a5264 7e8a9c b8c4d0 f0f6fa')
        for j in range(11):
            l=[0,1,1,2,2,2,1,1,1,0,0][j]
            for d in range(-l,l+1):
                if 0<=y-4+j<h and 0<=X+d<w:o[y-4+j,X+d,:3]=F[2 if d<0 else 1 if d>0 else 3];o[y-4+j,X+d,3]=255
    for y in (h-45,h-20):o[y:y+3,6:60,:3]=M_[3];o[y,6:60,:3]=M_[4];o[y+2,6:60,:3]=M_[1];o[y:y+3,6:60,3]=255
    return contorna(o,'1e1614')
def escudo(R_,p,seed,emblema=1):
    """escudo redondo encostado, com aro de bronze e emblema"""
    w=R_*2+4;h=R_*2+6;yy,xx=np.mgrid[0:h,0:w].astype(float);X=(xx-w/2+.5)/(R_*.88);Y=(yy-h/2+.5)/R_;d=np.hypot(X,Y);o=vazio(w,h);m=d<=1;t=.62-.26*(X*.7+Y*.7)+(fbm(w,h,9,9,seed,2)-.5)*.3;o[m]=tinta(np.clip(t,.03,.99),p,.15)[m];z=m&(d>.80);o[z]=tinta(np.clip(t+.08-.25*(d>.94),.03,.99),OU_,.12)[z]
    if emblema==1:e=(np.abs(np.hypot(X,Y*1.0)-.42)<.09)|(d<.14)
    elif emblema==2:an=np.arctan2(Y,X);e=(d<.66)&(d>.16)&(np.abs(((an/6.2832*8)%1)-.5)<.20*(1.1-d))|(d<.18)
    else:e=(np.abs(X)<.10)&(np.abs(Y)<.62)|((np.abs(Y+.18)<.10)&(np.abs(X)<.5))
    e&=m&(d<.78);o[e]=tinta(np.clip(t+.18,.03,.99),OU_[1:],.12)[e];return contorna(o,'1e1614')
def alvo(R_=17,seed=3):
    """alvo de palha no cavalete, com anéis pintados e flechas"""
    w=R_*2+16;h=R_*2+30;o=vazio(w,h);cx=w/2;cy=R_+4;tubo(o,[(cx-R_*.7,h+1,2.2),(cx-3,cy,1.8)],MASTRO,seed);tubo(o,[(cx+R_*.7,h+1,2.2),(cx+3,cy,1.8)],MASTRO,seed+1);tubo(o,[(cx+2,h-6,1.8),(cx,cy+R_,1.8)],MASTRO,seed+2);yy,xx=np.mgrid[0:h,0:w].astype(float);d=np.hypot((xx-cx)/.92,yy-cy)/R_;an=np.arctan2(yy-cy,xx-cx);pa=pal('5a4224 82622e ac8840 cfae5c eace84 fbeab4');m=d<=1;t=.56-.18*((xx-cx)+(yy-cy))/R_*.7+(ruido(w,h,2.4,3,seed)-.5)*.5+.10*np.sin(d*34);o[m]=tinta(np.clip(t,.03,.99),pa,.15)[m]
    for a,b,p in ((.62,.80,CAR[1:]),(.30,.46,CAR[1:]),(0,.16,OU_)):z=m&(d>=a)&(d<b)&(ruido(w,h,4,4,seed+a*9)>.14);o[z]=tinta(np.clip(t+.05,.03,.99),p,.15)[z]
    r=random.Random(seed)
    for k in range(3):
        a=r.random()*6.28;q=r.random()*.6*R_;x=int(cx+math.cos(a)*q);y=int(cy+math.sin(a)*q)
        for j in range(9):
            if 0<=x+j<w and 0<=y-j//2<h:o[y-j//2,x+j,:3]=pal('f4ead0' if j>5 else '8a6238')[0];o[y-j//2,x+j,3]=255
    return contorna(o,'1e1614')
def boneco(seed=3):
    """boneco de treino: poste com saco de palha, elmo amassado e escudo"""
    w,h=52,66;o=vazio(w,h);tubo(o,[(25,h+1,3),(26,12,2.6)],MASTRO,seed);tubo(o,[(5,30,2.2),(47,27,2.0)],MASTRO,seed+1);pa=pal('4a3420 705030 987244 bc9660 dcbc84 f0dcac');yy,xx=np.mgrid[0:h,0:w].astype(float);d=((xx-26)/10.5)**2+((yy-38)/14.)**2;m=quebra(np.pad(d<1,3),seed,1.4,6)[3:-3,3:-3];t=.60-.24*(xx-26)/11-.14*(yy-38)/14+(ruido(w,h,3,5,seed)-.5)*.5;o[m]=tinta(np.clip(t,.03,.99),pa,.15)[m]
    for y in (31,44):o[y:y+2,16:37][m[y:y+2,16:37]]=[*pal('3a2418')[0],255]
    d=((xx-26)/7.5)**2+((yy-15)/8.5)**2;m=d<1;F=pal('3a4254 5e6a80 8a98ac bcc8d4 eef4f8');t=.66-.34*(xx-26)/8-.14*(yy-15)/8+(fbm(w,h,6,6,seed+4,2)-.5)*.3;o[m]=tinta(np.clip(t,.03,.99),F,.12)[m];z=m&(np.abs(yy-15)<1.2)&(xx>22);o[z,:3]=pal('141016')[0];z=m&(np.abs(xx-30)<1)&(yy>14);o[z,:3]=pal('141016')[0]
    for j in range(9):X=26-j;Y=6-int(3*math.sin(j/9.*3))+j//3;o[max(0,Y-2):Y+2,X,:3]=CAR[3 if j%2 else 4];o[max(0,Y-2):Y+2,X,3]=255
    o=contorna(maior(o,1),'1e1614');e=escudo(9,CAR,seed+5,1);cola(o,e,0,24);return o
P_LAJE3=pal('6c6470 9c94a0 b8b2b8 cdc8c8 dcd8d2 e8e5dc f3f0e6 fdfcf4');AREIA3=pal('8a6c52 a68564 c09c76 d2b089 dfc19c eacfac f3ddbf fbebd4')
P_CERO2=pal('5a6034 74803e 929a50 b0b266 cccb84 e4e2a8')
def atrio1():
    LZ_=lambda a:luz_(a,(1.02,1.02,1.04),(4,6,12),.92,.94)
    c=Sitio('atrio1','b4dae0','4a3c3a',sx=-.70,sy=.26,k=(.70,.72,.84),luz=LZ_);c.vaos=[336,1072,1712];AR='dcecec'
    c.camada('ceu',ceu(1024,300,'62a8d4 7cbadc 9acce2 b8dce4 d4e8e2 ecebda fae6cc ffdcc0',45,.07,.12,1.7),.02,-292);NU=pal('a8b8d0 c8d0dc e6e2e0 f8f0e4 ffffff');c.camada('altas',soltas(1024,130,47,NU,6,(100,260),(16,40),(.6,-.7)),.04,-240,3.0);c.camada('nuvens',bancos(1024,70,49,NU,5,(170,300),(30,62),(.6,-.7)),.07,-104,2.0)
    # o mar da manhã: ilhas, galeras que derivam e o brilho da água
    PI=pal('6888a8 7e9cb8 92acc2 a6bcca b8cad2 cad6d8 dce2de eceee4 faf6ea');s=rochedos(1024,58,51,[(90,250,.62,.2),(180,150,.92,0),(300,120,.40,.8),(610,120,.36,.3),(850,210,.80,0),(960,150,.48,.6)],p=PI,cor_='c8dfe6',f=.40,df=.10);c.camada('ilhas',s,.08,-76);M=mar(256,34,53,MARE);c.quadros([(M,6,x+128,2,3.2,x//256) for x in (0,256,512,768)],.13,1024)
    b1=nevoa(vela_de_barco(1.0,3),AR,.30);b2=nevoa(vela_de_barco(.7,5,AZ_),AR,.42);c.op('b',1.2,5.2,.1,[['p',.13,1024,[[c.peca(b1),300,-62]]]],26,64.);c.op('b',.9,4.4,.6,[['p',.13,1024,[[c.peca(b2),720,-52]]]],-18,53.);c.nevoa(.16,-44,34,'f4f4e8',.34,3,53)
    # terraço da frente do mar: ciprestes e colunas claras
    m=vazio(1408,96);cola(m,colina(1408,38,57,pal('8a9a7a 9cab86 b2bd98 c8ceac'),.6,230),0,58)
    for x,k in ((210,fuste(.9,62)),(248,fuste(.9,63,quebrada=14)),(900,fuste(.85,64)),(940,fuste(.85,65)),(980,fuste(.85,66,quebrada=20))):base(m,nevoa(LZ_(k),AR,.34),x,94,True)
    c.camada('terraco',nevoa(m,AR,.10),.46,-76);g=c.grupo(.46,1408)
    for x,k in ((110,'cipreste'),(140,'cipreste_medio'),(420,'oliveira'),(620,'cipreste_medio'),(650,'cipreste'),(1120,'oliveira2'),(1290,'cipreste')):a=nevoa(LZ_(R(k)),AR,.32);g.poe(a,x,14,raiz(a,2.2,3,9,.6 if 'oli' in k else .9,0))
    c.nevoa(.6,-40,40,'fff6e4',.24,5,55)
    # chão: pátio de areia riscada, com as lajes só na beira
    c.terra,T=pavimento(LARG,CHAO+BARRA,411,P_LAJE3,AREIA3,centro=92+BARRA,meia=52,solta=16,falta=.02,fixa=PASSA(1,92,46),fora=1);riscos_de_areia(c.terra,T,413);corte(c.terra,170+BARRA,PAREDAO[:7],'4a3c3a',416)
    yb,cr=nossa_margem(c,[],4111,elevacoes=[(-90,60,-10),(140,90,-5),(336,84,-16),(700,240,-4),(1072,84,-16),(1390,230,-4),(1712,84,-16),(1960,120,-6),(2140,50,-10)],limiar=-6,lasca=(TIJOLO[2:],8,HERA[2:]))
    V1,P1=poe_arcada(c,-20,2,421,cai=());V2,P2=poe_arcada(c,430,6,431,cai=(4,));V3,P3=poe_arcada(c,1166,3,441,cai=(0,));V4,P4=poe_arcada(c,1806,2,451,cai=(1,))
    for i,(x,p,s) in enumerate(((V1[0],AZ_,2),(V1[1],CAR,1),(V2[0],CAR,2),(V2[1],AZ_,1),(V2[3],CAR,1),(V2[5],AZ_,2),(V3[1],CAR,2),(V3[2],AZ_,1),(V4[0],CAR,1))):bandeira(c,x,-78,44+i%3*5,461+i*2,p,s)
    c.em(lancas(5,3),470,16);c.em(escudo(12,CAR,5,2),512,18);c.em(escudo(11,AZ_,6,1),428,17);c.em(alvo(17,3),730,15);c.em(alvo(15,5),782,17);c.em(boneco(3),900,16);c.em(boneco(7)[:, ::-1],960,18)
    c.em(R('leao'),1210,20);c.em(R('atena'),1300,14);c.em(lancas(4,9),1390,15);c.em(alvo(17,11),1530,15);c.em(boneco(13),1590,16);c.em(R('vasos'),1262,18);c.em(R('altar'),1462,16)
    c.em(lancas(5,15),1860,16);c.em(escudo(12,AZ_,17,2),1822,18);c.em(R('vasos'),1920,17);c.em(R('altar'),110,16);c.em(R('vasos'),146,18);c.em(escudo(11,CAR,19,1),66,17)
    for x,dy,k in ((20,14,3),(196,14,5),(560,14,7),(850,14,9),(1010,13,11),(1170,13,13),(1430,15,15),(1640,13,17),(1960,14,19)):c.moita(x,dy,k)
    c.fecha();passagem_atrio(c,1);fecho(c,-1,903,'arcada');deita_sombras(c);c.fecha();c.fixo('chao',c.terra,-MARGEM,-BARRA);c.im['plano']=c.plano;ordena(c,c.ga,c.gb,c.gc)
    final(c,yb,4151,P_CERO2,pal('1e2430 303a40 465248 62704e 86905c'),('4a5a78',.28),sol=('fff0c0',.12),folhas=(('5d8a48','a8c470'),('e8a0b0','ffd8dc')),po=('ffffff','fff0d0'));c.op('e','bando',11,-88,'#ffffff',6,'a');c.op('e','bando',19,-64,'#6a7a90',6,'a')
    c.sons=[['vento',1024,1400,.55],['rio',1024,1400,.14]];return c
def passagem_atrio(c,lado):
    """o caminho segue para o outro pátio entre duas colunas claras presas por uma guirlanda de louro, com um canteiro florido. Mesmas medidas nas
       duas pontas; nada dos postes e ânforas de Cnossos"""
    X=ponta(lado);E=lambda a:a if lado>0 else vira(a);M=lambda a:luz_(a,(1.04,1.04,1.04),(8,8,10),.80)
    c.em(E(muro(150,17,885,topo=lambda u:.8+.2*min(1,u*3),p=CLARA,capa=CAPA,verde=RELVA[1:],capeado=1,alt=(12,17),larg=(22,40),entulho=0)),X(2094),9)
    for x,r,s in ((2036,8,3),(2062,10,5),(2092,9,7),(2122,11,9),(2152,9,11)):p=vaso_flor(s,('a03468 d05a90 f09cc0 ffe0ec','c8ccd4 e4e8ec ffffff ffffff')[s%4==3],r)[1];c.vivo(p,X(x),-5,raiz(p,1.8,3,6,.95,0),c.gb,0)
    for x,s,q in ((2052,91,0),(2136,93,0)):c.em(E(M(fuste(.98,s,verde=.70,quebrada=q))),X(x),16)
    g,l=guirlanda(78,15,95,RELVA[1:],'a03468 d05a90 f09cc0 ffe0ec','14305a 21467e 3a70b0 6aa0d8');c.gb.pendura(c.luz(g),X(2094),-60,[l,g.shape[0],2.2,3,5]);a,p=vaso_flor(97,'a03468 d05a90 f09cc0 ffe0ec',9);a=luz_(cresce(a,1.15,3),(.96,.98,1),(4,4,4),.86);v=vazio(max(a.shape[1],p.shape[1])+2,a.shape[0]+p.shape[0]-6);base(v,a,v.shape[1]//2,v.shape[0]);cola(v,p,(v.shape[1]-p.shape[1])//2,0);v=c.luz(v);c.gc.poe(v,X(2070),166,raiz(v,1.6,3,6,.42,0));c.contato(a,X(2070),166);sombra_longa(c,v,X(2070),166,c.sx,c.sy,c.k,.7)
def riscos_de_areia(o,T,seed):
    """areia penteada pelo rastelo e pisada: linhas curvas de sombra e luz, e pegadas"""
    H,W=T.shape;yy,xx=np.mgrid[0:H,0:W].astype(float);y=yy+7*np.sin(xx/90.+seed)+4*np.sin(xx/37.)+(fbm(W,H,60,20,seed,2)-.5)*14;l=(y%6.);v=(fbm(W,H,110,30,seed+1,3)>.50)&~T&(yy>BARRA+14)&(yy<H-52);z=v&(l<1);o[z,:3]=(o[z,:3]*.88).astype(np.uint8);z=v&(l>=1)&(l<2);o[z,:3]=np.minimum(255,o[z,:3]*1.05+3).astype(np.uint8);r=random.Random(seed)
    for _ in range(46):
        x=r.randrange(20,W-60);y0=r.randrange(BARRA+30,H-60);s=r.choice((-1,1))
        for k in range(r.randrange(3,8)):
            X=x+s*k*11;Y=y0+(k%2)*4
            if 2<X<W-8 and Y<H-3 and not T[Y,X]:o[Y,X:X+5,:3]=(o[Y,X:X+5,:3]*.76).astype(np.uint8);o[Y+1,X+1:X+4,:3]=(o[Y+1,X+1:X+4,:3]*.84).astype(np.uint8);o[Y-1,X+1:X+5,:3]=np.minimum(255,o[Y-1,X+1:X+5,:3]*1.05+4).astype(np.uint8)
# ---------- meio-dia ----------
MARM=pal('5e6472 868c98 a8adb4 c6cacc dcdfdc ecede6 f8f8f0 ffffff');RELVA=pal('24402c 32562f 456f36 5c8a40 78a44c 98bc60 bcd47c e0eaa4')
def degraus_redondos(o,cx,cy,rx,ry,h,p,seed,k=0.):
    """tambor baixo visto de lado e um pouco de cima: tampo oval e a parede da frente"""
    H,W=o.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(float);X=(xx-cx)/rx;Y=(yy-cy)/ry;t_=X*X+Y*Y<=1;f=(np.abs(X)<=1)&(yy>cy)&(yy<=cy+ry*np.sqrt(np.clip(1-X*X,0,1))+h)&~t_;n=(fbm(W,H,18,7,seed,3)-.5)*.42;t=.60-.34*X+n+k;b=yy-(cy+ry*np.sqrt(np.clip(1-X*X,0,1)));t=np.where(b<1.4,t+.20,t);t=np.where(b>h-1.6,t-.26,t);o[f]=tinta(np.clip(t,.03,.99),p,.14)[f];o[f,3]=255;t=.80-.10*X+n*.8+k;o[t_]=tinta(np.clip(t,.03,.99),p,.14)[t_];o[t_,3]=255;return t_,f,b
def fonte_do_sol(seed=3,n=8):
    """a fonte grande: bacia redonda com faixa de mosaico, duas taças e o sol de bronze no alto. Devolve a pedra, a máscara da água, o canto dela,
       e os fios que caem, em quadros"""
    W,H=256,128;cx,cy=128,H-31;o=vazio(W,H);yy,xx=np.mgrid[0:H,0:W].astype(float);degraus_redondos(o,cx,cy+9,116,13,8,MARM,seed);T,f,b=degraus_redondos(o,cx,cy,104,13,16,MARM,seed+1)
    X=(xx-cx)/104.;an=np.arcsin(np.clip(X,-1,1))*20;z=f&(b>=4)&(b<12);q=np.floor(an);t=.45+(np.random.RandomState(5).rand(99)[(q+50).astype(int)%99]-.5)*.5+(ruido(W,H,3,3,7)-.5)*.3-.25*X;o[z]=tinta(np.clip(t,.03,.99),pal('1c4450 2c6470 40868c 62a8a4 98ccbc'),.1)[z];lo=np.abs((an%1)-.5)*2+np.abs(b-8)/4.;g=z&(lo<.62);o[g]=tinta(np.clip(.62-.3*X+(ruido(W,H,4,3,9)-.5)*.4,.03,.99),OU_,.1)[g];o[f&((np.abs(b-4)<.7)|(np.abs(b-12)<.7)),:3]=MARM[2]
    ag=((xx-cx)/92.)**2+((yy-cy)/9.2)**2<=1;e=nd.binary_dilation(ag)&~ag;o[e,:3]=MARM[1];o[ag]=0
    p=vazio(W,H);
    for y0,y1,l0,l1 in ((cy-22,cy+3,9,13),(cy-44,cy-28,5,8)):
        for y in range(y0,y1):u=(y-y0)/(y1-y0);l=l0+(l1-l0)*u**2.2;x=np.arange(int(cx-l),int(cx+l)+1);t=.66-.36*(x-cx)/l+(ruido(len(x),2,2.4,2,y//5)[0]-.5)*.2;p[y,x]=tinta(np.clip(t,.03,.99)[None],MARM,0)[0]
    def taca(y,rx,ry,h):
        X=(xx-cx)/rx;u=(yy-y)/h;m=(yy>=y)&(yy<=y+h)&(np.abs(X)<=np.sqrt(np.clip(1-u*u,0,1))*.98+.02);t=.62-.34*X-.30*u+(fbm(W,H,14,6,seed+int(y),3)-.5)*.4+.10*(np.floor(np.arcsin(np.clip(X,-1,1))*7)%2);p[m]=tinta(np.clip(t,.03,.99),MARM,.12)[m];t_=X*X+((yy-y)/ry)**2<=1;p[t_]=tinta(np.clip(.86-.1*X,.03,.99),MARM,.1)[t_];a=((xx-cx)/(rx-4))**2+((yy-y)/(ry-1.8))**2<=1;p[a]=tinta(np.clip(.55+.3*X*-1+(ruido(W,H,9,1.6,seed+int(y)+1)-.5)*.6,.03,.99),pal('2a7f9e 3f9dba 6cc6d6 9de2e6 d9fbf6'),.2)[a]
    taca(cy-30,37,6,12);taca(cy-49,18,3.6,8)
    d=np.hypot(xx-cx,yy-(cy-69));an=np.arctan2(yy-(cy-69),xx-cx);raio=(d<17.5-6.5*np.abs(((an/6.2832*12)%1)-.5)*2)&(d>8);m=raio|(d<=9.5)|((np.abs(xx-cx)<2.4)&(yy>cy-62)&(yy<cy-48));t=.62-.20*((xx-cx)+(yy-cy+69))/14+(fbm(W,H,6,6,seed+9,2)-.5)*.3-.18*(np.abs(d-9)<1);p[m]=tinta(np.clip(t,.03,.99),pal('5a3416 8e5a20 bf8630 e4b448 f8dc84 fff6c8'),.12)[m];p=contorna(p,'4a4a58')[1:-1,1:-1];cola(o,p,0,0);o=contorna(o,'4a4a58')[1:-1,1:-1];ag&=o[...,3]==0
    # fios d'água: da taça de cima para a do meio, da do meio para a bacia, e quatro jatos que saem da beira
    F=vazio(W*n,H);P=pal('5cb8cc 8cd8e2 c4f2f2 ffffff');r=random.Random(seed)
    def fio(x,y0,x1,y1,arco_,fase,larga=1,dens=.74):
        L=max(6,int(abs(y1-y0)+abs(x1-x)*.7+arco_))
        for j in range(L):
            u=j/(L-1.);X_=x+(x1-x)*u;Y_=y0+(y1-y0)*u*u-arco_*4*u*(1-u)*.5
            for k in range(n):
                t=(u*L/13.-(k/n+fase))%1
                if t<dens:
                    for l in range(larga):
                        a,b_=int(round(X_))+l,int(round(Y_))
                        if 0<=a<W and 0<=b_<H:F[b_,k*W+a]=[*P[3 if t<.16 else 2 if t<.40 else 1 if t<.62 else 0],255]
    for i in range(-3,4):fio(cx+i*5.4,cy-46+3*(1-(i/3.4)**2),cx+i*6.6,cy-28+4*(1-(i/3.6)**2),0,r.random(),1)
    for i in range(-7,8):fio(cx+i*4.9,cy-26+5.4*(1-(i/7.6)**2),cx+i*6.0,cy+1+5*(1-(i/7.8)**2),0,r.random(),2 if i%2 else 1)
    for s in (-1,1):fio(cx+s*88,cy-1,cx+s*46,cy+2,34,r.random(),2);fio(cx+s*70,cy+7,cx+s*30,cy+5,28,r.random(),2)
    for k in range(n): # respingos
        q=random.Random(seed+k*7)
        for _ in range(38):x=cx+q.choice((q.uniform(-46,46),q.choice((-46,46,-30,30))+q.uniform(-6,6)));y=cy+q.uniform(-3,6);F[int(y),k*W+int(x)]=[*P[q.choice((2,3))],255]
    ys,xs=np.where(ag);return o,ag[ys.min():ys.max()+1,xs.min():xs.max()+1],(int(xs.min()),int(ys.min())),F,(cx,cy)
def poe_fonte(c,x,dy):
    o,ag,(ax,ay),F,(cx,cy)=fonte_do_sol();h,w=o.shape[:2];X=x-w//2;Y=dy-h;c.em(o,x,dy);r=Rio.da_mascara(ag,X+ax,Y+ay,71);r.jatos=[(x-46,18,dy-h+cy,.5),(x+46,18,dy-h+cy,.5)];r.mapa(vazio(LARG,HOR+28),0,dict(p='1a6480 24789a 3392ae 4aacc0 6cc6d2 98e0e2 ccf6f0 ffffff'.split(),e=['ffffff','ccf6f0'],v=[5,8],b='ffffff'),fundo=2.6,raso=1.4,rasura=4,longe=.4,beira_forte=.4);c.mapas.append(r.p);c.op('a',len(c.mapas)-1);return [(F,8,x,dy,11)]
def templinho(cols=8,seed=3,alto=34):
    """templo inteiro visto de longe, no alto da colina: degraus, colunas, dentes e frontão com o sol de ouro"""
    vao=13;W=cols*vao+22;H=alto+38;o=vazio(W,H);yy,xx=np.mgrid[0:H,0:W].astype(float);X=np.abs(xx-(W-1)/2)
    for i,(y,l) in enumerate(((H-3,W/2-1),(H-6,W/2-4),(H-9,W/2-7))):z=(yy>=y)&(yy<y+3)&(X<=l);o[z]=tinta(np.clip(.80-.16*(yy-y)-.0016*xx,.03,.99),MARM,.1)[z]
    y1=H-9;y0=y1-alto;z=(yy>=y0)&(yy<y1)&(X<W/2-13);o[z]=tinta(np.clip(.14+.10*(yy-y0)/alto+(ruido(W,H,7,9,seed)-.5)*.1,.03,.99),MARM[:5],.2)[z]
    for i in range(cols):
        x=11+i*vao+vao/2;d=xx-x;z=(np.abs(d)<=3.2)&(yy>=y0)&(yy<y1);t=.78-.11*d+.06*((xx.astype(int))%2);o[z]=tinta(np.clip(t,.03,.99),MARM,.05)[z];z=(np.abs(d)<=5)&((yy>=y0)&(yy<y0+3)|(yy>=y1-2)&(yy<y1));o[z]=tinta(np.clip(.84-.05*d,.03,.99),MARM,.05)[z]
    z=(yy>=y0-8)&(yy<y0)&(X<W/2-7);t=np.where(yy<y0-5,.88,np.where((yy<y0-3)&((xx.astype(int)//3)%2==0),.40,.70));o[z]=tinta(np.clip(t-.0012*xx,.03,.99),MARM,.05)[z]
    b=y0-8;hp=b-1;m=(yy<b)&(yy>=b-(1-X/(W/2-4))*hp)&(X<W/2-4);t=.62-.0015*xx;fr=(1-X/(W/2-4))*hp-(b-yy);t=np.where(fr<3,.92,t);t=np.where((fr>=3)&(fr<4.4),.34,t);o[m]=tinta(np.clip(t,.03,.99),MARM,.08)[m];d=np.hypot(xx-(W-1)/2,(yy-b+7));g=m&(d<5.2);o[g]=tinta(np.clip(.8-.10*(d>3.4)*2,.03,.99),OU_,.1)[g];return contorna(o,'6a7484')
def vaso_flor(seed,cor_=('a03468 d05a90 f09cc0 ffe0ec'),r=9):
    """ânfora de barro com flor que transborda; devolve o vaso e a planta, que balança"""
    a=vazio(18,20);yy,xx=np.mgrid[0:20,0:18].astype(float);u=yy/19;l=3.2+4.2*np.sin(np.pi*np.clip(u*.92+.10,0,1))**1.2;l=np.where(yy<3,5.4,l);m=np.abs(xx-8.5)<l;t=.66-.40*(xx-8.5)/8-.10*u+(ruido(18,20,5,4,seed)-.5)*.3;t=np.where((np.abs(yy-9)<1.3),t-.28,t);a[m]=tinta(np.clip(t,.03,.99),pal('4a2018 743020 a04a2c c86c3c e49a60 f8cc98'),.12)[m];p=arbusto(r,seed,RELVA[1:]);R_=random.Random(seed);H,W=p.shape[:2];C=pal(cor_)
    for _ in range(int(r*3.2)):
        x=R_.randrange(2,W-3);y=R_.randrange(1,H-2)
        if p[y,x,3]:
            for dx,dy,k in ((0,0,3),(1,0,2),(-1,0,2),(0,1,1),(0,-1,2)):
                if 0<=y+dy<H and p[y+dy,x+dx,3]:p[y+dy,x+dx,:3]=C[k]
    return contorna(a,'2a1814'),p
def atrio2():
    LZ_=lambda a:luz_(a,(1.05,1.04,1.02),(8,8,8),1.02,.90)
    c=Sitio('atrio2','78b8e4','3a3a34',sx=.16,sy=.13,k=(.66,.70,.80),luz=LZ_);c.vaos=[336,976,1712];AR='c4deea'
    c.camada('ceu',ceu(1024,300,'2664b8 3074c6 4088d4 589ee0 7ab6e8 a2ceee c8e4f2 e8f4f0',55,.06,.12,1.7),.02,-292);NU=pal('8aa8d0 b0c8e4 d6e4f0 f2f6f8 ffffff');c.camada('altas',soltas(1024,150,57,ar(NU,'8abce6',.20),5,(120,260),(30,66),(-.1,-.95)),.05,-250,3.4);c.camada('nuvens',bancos(1024,124,59,NU,5,(200,340),(64,118),(-.15,-.95)),.08,-128,2.4)
    PI=pal('4a78a0 5c8ab0 7098ba 86a8c2 9cb8ca b2c6d0 c6d4d6 dce4dc f0f2e6');c.camada('serra',rochedos(1024,84,61,[(80,240,.60,.2),(240,210,.88,0),(420,200,.56,.7),(600,240,.80,.1),(790,190,.52,.8),(930,230,.94,.2)],p=PI,mato=pal('3e6a5a 52806a 6a967a 88ae8c'),cor_='a4ccea',f=.46,df=.14),.12,-66)
    # a colina sagrada, com o templo no alto, a escada em zigue-zague e os ciprestes
    w=1408;h=168;yy,xx=np.mgrid[0:h,0:w].astype(float);u=np.abs(np.arange(w)-704.);pr=h-(16+10*linha(w,90,63,3,True)+ (41*np.clip(1-np.maximum(0,u-120)/210.,0,1)**1.15)+5*(linha(w,18,64,3,True)-.5));m=yy>=pr[None];co=escarpa(m,65,pal('5c5a50 78746a 948e7c b0a890 c8bfa4 dcd4b8 eee8d0'),4,9,.4);v=m&((yy-pr[None])<7+16*fbm(w,h,60,30,66,3))|m&(fbm(w,h,44,18,67,3,True)>.60);co[v,:3]=RELVA[2:7][np.clip((fbm(w,h,16,6,68,3)*5.4-.4).astype(int),0,4)][v]
    for k in range(5):y0=h-14-k*10;d=1 if k%2 else -1;x0=704-44*d+k*3*d;tubo(co,[(x0,y0,1.6),(x0+88*d-k*6*d,y0-10,1.6)],pal('8a8474 c8c0aa ece6d2 fffdf0'),k,contorno=False)
    co=nevoa(co,AR,.30);te=nevoa(templinho(10),AR,.14);base(co,te,704,int(pr[704])+3);c.camada('colina',co,.30,-141);g=c.grupo(.30,1408)
    for x,k in ((520,'cipreste'),(548,'cipreste_medio'),(590,'cipreste'),(822,'cipreste_medio'),(858,'cipreste'),(900,'oliveira2'),(440,'oliveira'),(80,'cipreste'),(112,'cipreste_medio'),(260,'oliveira'),(1150,'cipreste'),(1300,'oliveira2')):a=nevoa(LZ_(R(k)),AR,.36);y=int(pr[x])-141+9;a=a[:int(a.shape[0]*.88)];g.poe(a,x,y-4,raiz(a,1.8,3,9,.6 if 'oli' in k else .9,0))
    m2=vazio(1408,70);cola(m2,nevoa(colina(1408,40,69,RELVA[2:],.62,190),AR,.14),0,30);c.camada('jardim',m2,.52,-52);g=c.grupo(.52,1408)
    for x,k in ((60,'oliveira'),(330,'cipreste'),(362,'cipreste_medio'),(394,'cipreste'),(760,'oliveira2'),(1010,'cipreste_medio'),(1044,'cipreste'),(1230,'oliveira')):a=nevoa(LZ_(R(k)),AR,.18);g.poe(a,x,12,raiz(a,2.2,3,9,.6 if 'oli' in k else .9,0))
    c.terra,T=pavimento(LARG,CHAO+BARRA,511,MARM,RELVA,tam=46,centro=92+BARRA,meia=54,solta=20,falta=.04,lasca=.08,fixa=PASSA(-1,92,46)+FIM(92),abre=((640,120),(1344,140)),mato=1);assenta_mosaico(c,640,74,mosaico(176,56,73),5);rachado(c.terra,T,515,60,'7a7a80');corte(c.terra,170+BARRA,PAREDAO[:7],'3a3a34',516)
    yb,cr=nossa_margem(c,[],5111,elevacoes=[(-90,60,-10),(150,80,-8),(336,84,-18),(640,150,-3),(976,84,-18),(1344,220,-4),(1712,84,-18),(1960,120,-9),(2140,50,-14)],limiar=-6,lasca=(MARM[1:],7,RELVA[3:]))
    # marco: a fonte do sol
    fio=poe_fonte(c,640,15);c.LZ.append([640,-85,30,'#fff0a0'])
    c.em(R('atena'),470,12);c.em(vira(R('atena')),808,12);c.cipreste('cipreste_medio',440,6);c.cipreste('cipreste_medio',842,6)
    # marco: a escadaria larga com a colunata no alto
    e=vazio(LARG,ALT);escada_frente(e,1344,10,-46,122,88,8,MARM,75,1.,.86,.55,1.2);es=hera(ferida(gasta(recorta(e),77,(7,17)),78,9,MARM[2:],(4,9)),79,RELVA[1:],.50,(4,30),cheia=.8)
    for x,sd,q in ((1206,81,0),(1246,83,0),(1442,85,0),(1482,87,16)):c.em(fuste(.90,sd,quebrada=q),x,-40,0)
    c.em(muro(120,46,541,topo=lambda u:.62+.38*min(1,u*2),p=MARM[:7],capa=MARM,verde=RELVA[1:],alt=(12,16),larg=(20,40)),1200,8);c.em(muro(120,46,543,topo=lambda u:1-.36*max(0,u-.5)*2,p=MARM[:7],capa=MARM,verde=RELVA[1:],alt=(12,16),larg=(20,40)),1488,8);c.em(es,1344,12,0,1);c.em(cresce(R('blocos'),.7,3),1420,-6,0);c.em(cresce(R('toco2'),.7,5),1282,-18,0);c.em(R('leao'),1206,18);c.em(vira(R('leao')),1482,18)
    for x,dy,sd,co_ in ((1262,-42,3,0),(1426,-42,5,1),(1160,14,7,1),(1530,14,9,0),(560,18,11,1),(720,18,13,0),(210,14,15,1),(1840,14,17,0),(900,13,19,0)):
        a,p=vaso_flor(sd,('a03468 d05a90 f09cc0 ffe0ec','b84820 e87838 fcb060 ffecc0')[co_]);c.em(a,x,dy,.6);c.vivo(p,x,dy-14,raiz(p,1.8,3,6,.95,0),c.gb,0)
    c.oliveira('oliveira',1890,9);c.em(R('filosofo'),1814,10);c.em(R('toco'),1954,14);c.cipreste('cipreste_alto',2030,8);c.cipreste('cipreste',160,6);c.oliveira('oliveira2',210,9,1);c.em(R('altar'),1088,14);c.em(R('vasos'),1122,16);c.em(R('caida'),1580,15)
    for x,dy,k in ((502,13,3),(776,13,5),(1060,13,9),(1600,13,11),(1772,13,13),(1860,14,15),(1990,14,17),(120,14,19)):c.moita(x,dy,k,p=RELVA[1:])
    c.fecha();passagem_atrio(c,-1);c.verde=RELVA[1:];fecho(c,1,905,'jardim');deita_sombras(c);c.fecha();c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.ga,yb,cr,[junco(9+i*2,1590+i,RELVA[2:],None,6,14) for i in range(3)],1591,(6,14));c.im['plano']=c.plano;ordena(c,c.ga,c.gb);c.f.append(c.f.pop(next(i for i,q in enumerate(c.f) if q[0]=='a')));c.quadros(fio);c.f.append(c.f.pop(next(i for i,q in enumerate(c.f) if q is c.gc.o)))
    final(c,yb,5151,RELVA[1:],pal('142820 1e3a28 2c5230 3f6c38 5c8a46'),('1e3a58',.30),sol=('ffffc0',.11),folhas=(('d05a90','ffe0ec'),('5c8a40','bcd47c'),('f09cc0','ffffff')),po=('ffffff','fff6c0'));galhos_do_alto(c,((150,118,64,1),(980,104,58,-1)),pal('16301c 24522a 36743a 54964a 7cb65e b0d884'),5171,1700,'a02c68 d04c90 f088bc ffdcec');c.solta('borboleta',5,[['ffffff','4a5a7a'],['ffc850','5a3a1e'],['f49ac0','4a2038']],-40,70);c.op('e','bando',10,-94,'#ffffff',7,'a');c.op('e','bando',21,-76,'#e8f0f8',6,'a')
    c.sons=[['fonte',640,260,.8],['vento',1024,1400,.4]];return c
if __name__=='__main__':roda_vivo('atrio',[atrio1,atrio2],'Arte dos dois trechos do Átrio do Sol, feita com as peças do próprio mapa antigo.')
