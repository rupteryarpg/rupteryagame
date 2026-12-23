# Átrio de Bronze, a sala do Minotauro: o coração do labirinto. Tudo é fechado e pesado: muralha de blocos sem fiada, galerias que se afastam em
# perspectiva de verdade (cada moldura anda numa fração da câmera), colunas que afinam para baixo, engrenagens e a máscara de touro que tranca a porta.
from relevo import *
import dungeon_vorgath as DV
NOTA='Arte do Átrio de Bronze (Minotauro): muralha ciclópica, porta, máscara, engrenagens e piso do labirinto desenhados aqui; os relevos da porta saem do próprio Minotauro do jogo.'
PED=pal('0b1014 141d22 202c31 2f3f43 435558 5b7070 7a8f8a a2b3a6');BZ=pal('120d0c 281a14 453021 684a30 8f6a42 b48e5c d6b886 f2e2bc');MF=pal('2a201a 54443a 847260 b4a286 d8caa8 f0e6c8 fffaea');OU=pal('2e1c10 5e4020 947038 c49c54 e8cc8c fbf0c8');VD=pal('0e2020 183836 28544e 3e766c 5c9c8c 8ac0ac bce0cc')
SAN=pal('12080a 260e10 421718 642422 8a3a2e b05c42');PIS=pal('10171b 1b262a 2a383c 3c4c4f 50625f 67796f 829286 a4b09e');FER=pal('0a0b0e 16191e 262b32 3b424a 58616a 808a90');BRA=pal('4a0f08 9a2408 e0560c ff9420 ffd05c fff6c8');NEG=pal('05070a 0a0f13 121a1f 1c272c 2a383c')
FOGO='ff9a40';X0=1232
def galeria(c,x,meia,mola,topo,seed,fim='tocha',k=4):
    """uma galeria do labirinto vista pela boca: quatro molduras, cada uma mais longe, menor e mais escura, que andam com a câmera em frações
       diferentes e se alinham quando o herói para na frente. (x) = meio da boca em px do mapa"""
    VY=-34.;F=(.93,.86,.80,.75)[:k]
    for i in reversed(range(k)):
        s=(.80,.64,.50,.39)[i];ant=(1.,.80,.64,.50)[i];f=F[i];W=int(2*(meia*ant+(1-f)*300+8));H=int(16-(VY+(topo-VY)*ant));yy,xx=grade(W,H);Y=yy-H+8;X=np.abs(xx-W/2+.5);me=meia*s;mo=VY+(mola-VY)*s;to=VY+(topo-VY)*s;pe=VY+(4-VY)*s;v=(Y<pe)&(X<me)&(Y>to+(mo-to)*np.clip(X/me,0,1)**1.25);v=quebra(v,seed+i,1.3,8);par=~v&(Y<pe);a=ciclopica(np.ones((H,W),bool),seed+i*3,PED,int(30*s)+7,.8);luz_=(.62,.46,.34,.26)[i];d=nd.distance_transform_edt(~v)
        g=luz_*(1+.9*np.clip(1-d/(26*s),0,1));a[...,:3]=np.clip(a[...,:3]*g[...,None]*np.array([1.12,1.0,.90]),0,255);ch=(Y>=pe);t=.36*luz_+.30*np.clip((Y-pe)/(40*s),0,1)*luz_+(fbm(W,H,16,4,seed+i+9,2)-.5)*.22;a[ch]=cheia(W,H,PIS,t+.10)[ch];b=par&(d<=1.7);a[b,:3]=np.clip(a[b,:3]*.5+pal(FOGO)[0]*(.50,.42,.36,.34)[i],0,255);a[v]=0
        if i==k-1:
            z=v;u=np.clip(1-np.hypot(X/(me*1.1),(Y-VY-2)/(me*1.3)),0,1);fu=cheia(W,H,pal('0a0a0c 1c100e 44200f 86400f d07c22 ffc860'),(.10+.72*u if fim=='tocha' else .06+.16*u)+(fbm(W,H,7,9,seed+30,2)-.5)*.14);a[z]=fu[z]
        a=indexa(a,20);g_=c.grupo(f,6000);g_.poe(a,258+(x-258+130)*f,8-0)
    return VY
def coluna_minoica(h,seed,r=11,p=None):
    """coluna do palácio: mais larga em cima que embaixo, pano de barro vermelho, capitel de almofada e cintas de bronze"""
    p=SAN if p is None else p;w=r*2+24;s=Relevo(w,h);cx=w/2.;X=s.xx-cx;v=s.yy/h;l=r*(1.10-.34*v);m=(np.abs(X)<l)&(s.yy>16)&(s.yy<h-8);s.poe(l*np.sqrt(np.clip(1-(X/l)**2,0,1)),m,0);s.bola(cx,14,r+7,7,8,8,1,p=2.4);z=(np.abs(X)<r+10)&(s.yy<8);s.poe(np.full((h,w),15.)-np.abs(X)*.12,z,1);z=(np.abs(X)<r+3)&(s.yy>=h-8);s.poe(np.full((h,w),12.)-(s.yy-h+8)*.4,z,2)
    for y in (24,h*.55,h-15):z=(np.abs(X)<r*(1.10-.34*y/h)+1.6)&(np.abs(s.yy-y)<2.2);s.poe(r*np.sqrt(np.clip(1-(X/(r*1.3))**2,0,1))+4,z,1)
    return s.pinta([p,BZ,PED],seed=seed,patina=(VD,-.04),grao=.09,contorno='070607')
def porta_ciclopica(W=276,H=262,seed=7):
    """as duas folhas de bronze: molduras com rebites, meandros e, em cada painel, um relevo do labirinto"""
    s=Relevo(W,H);X,Y=s.xx,s.yy;c=W/2.;s.poe(np.full((H,W),4.),np.ones((H,W),bool));u=np.abs(X-c);pw=(W/2-14)/2.;r=random.Random(seed);T=pose('w_minotaur',PAC,'idle',0);TA=pose('w_minotaur',PAC,'attack',1)
    for y in range(H-6,-60,-58):
        for q in (-1,1):
            for j in (0,1):
                x=c+q*(8+pw*(j+.5));z=(np.abs(X-x)<pw/2-3)&(np.abs(Y-(y-27))<24);s.cava(3.5,z);bo=(np.abs(X-x)<pw/2-1)&(np.abs(Y-(y-27))<26)&~z;s.cava(-2.4,bo);k=r.randrange(4)
                if k==0: # espiral
                    C=[(x+(1.5+i*1.05)*math.cos(i*.62),y-27+(1.5+i*1.05)*math.sin(i*.62)*.95,1.9) for i in range(20)];s.fita(C,1.1,1)
                elif k==1:
                    for g in (6,12,18):s.fita([(x-g*1.05,y-27+g,1.5),(x-g*1.05,y-27-g,1.5),(x+g*1.05,y-27-g,1.5),(x+g*1.05,y-27+g,1.5)][(g//6)%2:],1.2,1)
                else:
                    a=T if k==2 else TA;a=vira(a) if q>0 else a;a=a[:46];h_,w_=a.shape[:2];m=a[...,3]>0;d=np.minimum(nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1],5);xx=int(x-w_/2);yy=int(y-4-h_)
                    for a0 in (0,):
                        ya,xa=max(0,yy),max(0,xx);S=(slice(ya,yy+h_),slice(xa,xx+w_))
                        if yy+h_>0:Z=np.zeros((H,W));M_=np.zeros((H,W),bool);Z[S]=(d*1.5+2+luma_(a)/60.)[ya-yy:,xa-xx:];M_[S]=m[ya-yy:,xa-xx:];s.poe(Z,M_&(np.abs(X-x)<pw/2-3))
    s.poe(np.full((H,W),9.)-np.abs(u-3)*.5,u<7,0);s.cava(9,u<.9)
    for y in range(H-8,0,-14):
        for q in (-1,1):s.bola(c+q*4.4,y,1.7,1.7,2,9,1);s.bola(c+q*(W/2-5),y,2,2,2.4,6,1)
    return s.pinta([BZ,OU],(-.45,-.70,.55),.95,seed=seed,patina=(VD,.30),grao=.08,meio=.42)
def piso_do_labirinto(seed):
    """lajes ciclópicas escuras e, no meio da sala, o labirinto inteiro riscado em anéis; por toda parte, os sulcos do casco que ciscou ali"""
    w,h=LARG,CHAO+BARRA;yy,xx=grade(w,h);y=yy-BARRA;x=xx-MARGEM;I,d,dx,dy,L_,H_,_,n=PC._seixos(w,h,seed,lambda q:26+26*min(1,max(0,(q-BARRA)/165.)),.46,3,5.);r=np.random.RandomState(seed);tom=r.rand(n)[I];N=len(PIS);u=dx/L_-.5;v=dy/H_-.5;t=.50+(tom-.5)*.16+(fbm(w,h,150,56,seed+1,3)-.5)*.50+(fbm(w,h,10,6,seed+2,2)-.5)*.24-(u*.3+v*.6)*.10;b=d<2.4;t=np.where(b&(v<-.1),t+.09,t);t=np.where(b&(v>.14),t-.12,t);k=limpa(np.clip(t*(N-1)+1,1,N-1).astype(int));o=vazio(w,h);o[...,3]=255;o[...,:3]=PIS[k];j=d<.8;o[j,:3]=PIS[0];z=j&(ruido(w,h,18,8,seed+3)>.46);o[z,:3]=PIS[1]
    o=PC.pisado(o,seed+4,.50);X=(x-X0)/214.;Y=(y-80)/72.;rr=np.hypot(X,Y);a=np.arctan2(Y,X);nz=(fbm(w,h,16,8,seed+5,2)-.5)*.018;q=(rr+nz)*7.;i=np.floor(q);f=q-i;par=(np.abs(f-.5)>.5-.5*np.clip(.16+.0*rr,0,1))&(q>.8)&(q<7.08);R_=np.random.RandomState(seed+6);ab=R_.uniform(-3.1,3.1,12);ii=np.round(q).astype(int).clip(0,11);da=np.abs((a-ab[ii]+math.pi)%(2*math.pi)-math.pi);par&=da>.10/np.maximum(.15,rr)*.9
    for k_ in range(1,7): # paredes curtas que fecham os corredores
        g=ab[k_]+.55;L_2=np.abs((a-g+math.pi)%(2*math.pi)-math.pi)*rr;par|=(L_2<.020)&(q>k_)&(q<k_+1)
    par&=fbm(w,h,28,14,seed+7,3)>.36;so=np.roll(par,1,0)&~par;OX=pal('1c1512 3a261a 5e3d22 82592e');s=OX[np.clip((1.2+2.6*fbm(w,h,20,10,seed+8,3)).astype(int),0,3)];o[par,:3]=s[par];o[so,:3]=np.clip(o[so,:3]*1.16+5,0,255)
    R2=random.Random(seed+9) # sulcos de casco
    for _ in range(34):
        cx=R2.randrange(410,1650);cy=R2.randrange(18,158);an=R2.uniform(-.5,.5);cp=R2.randrange(14,34)
        for e in (-2.2,2.2):
            P=[(cx+i*math.cos(an)+MARGEM,cy+e+i*math.sin(an)*.5+BARRA+math.sin(i*.12)*1.2) for i in range(cp)]
            for i,(a_,b_) in enumerate(P):
                A,B=int(a_),int(b_);g=2 if i<cp*.55 else 1
                if 0<=A<w and 1<B<h-2:o[B:B+g,A,:3]=(o[B:B+g,A,:3]*.60).astype(np.uint8);o[B+g,A,:3]=np.clip(o[B+g,A,:3]*1.18+4,0,255)
        A,B=int(cx+MARGEM),int(cy+BARRA);o[B-3:B+4,A-2:A+3,:3]=(o[B-3:B+4,A-2:A+3,:3]*.72).astype(np.uint8)
    return o
def azinhavre(G,n,S,seed):
    """o verde do bronze velho, preso nos dentes: gira junto com a roda"""
    w=G.shape[1]//n;yy,xx=grade(w,w);X=xx-w/2+.5;Y=yy-w/2+.5;d=np.hypot(X,Y);v=fbm(80,80,11,11,seed+3,3);L=luma_(G)/255.;o=G.copy()
    for q in range(n):a=(np.arctan2(Y,X)+2*math.pi/S*q/n)%(2*math.pi/S);f=v[np.clip(d,0,79).astype(int),np.clip(a/(2*math.pi/S)*79,0,79).astype(int)];s=slice(q*w,(q+1)*w);z=((f>.52)&(d>w*.30)|(f>.60)&(d<w*.16))&(G[:,s,3]>0)&(L[:,s]>.10);o[:,s,:3]=np.where(z[...,None],VD[np.clip(L[:,s]*1.25*len(VD),0,len(VD)-1).astype(int)],o[:,s,:3])
    return o
def grade_caida(c,lado,x0,seed):
    """a grade de bronze que caiu atrás de quem entrou: barras em perspectiva do fundo até a frente, com o corredor escuro do outro lado"""
    H=HOR+CHAO;W=300;yy,xx=grade(W,H);e=(W-1-xx) if lado<0 else xx;y=yy-HOR;E=[0,14,36,58,78,98];F=[8,38,82,126,176,230];r=random.Random(seed);pe=np.interp(e,E,F);m=(y<pe)&(e>-1);o=vazio(W,H);t=.10+.34*np.exp(-((e-46)/34.)**2-((y+4-e*.4)/62.)**2)+(fbm(W,H,26,18,seed,3)-.5)*.16;o[m]=cheia(W,H,pal('050709 0c1114 161f23 24312f 3c3a2a 6e4a26 a86a30'),t)[m]
    S=lambda q:(float(np.interp(q,np.linspace(0,1,6),E)),float(np.interp(q,np.linspace(0,1,6),F)))
    def barra(z,t,p):k=np.clip(t,.03,.99);o[z]=cheia(W,H,p,k)[z];b=nd.binary_dilation(z)&~z&m;o[b,:3]=pal('050709')[0]
    for h in (26,66,106,146,186,226): # travessas: sobem na direção de quem olha
        q=np.interp(e,E,np.linspace(0,1,6));yc=pe-h*(1+1.10*q);g=1.6+2.2*q;z=(np.abs(y-yc)<g)&(e<98);barra(z,.42-.30*(y-yc)/g+(ruido(W,H,9,4,seed+h)-.5)*.3,BZ)
    n=10
    for k in range(n):
        q=k/(n-1.);ex,ey=S(q*.985);g=1.9+3.2*q;pt=9+9*q;am=r.choice((-1,1))*r.uniform(1.,2.6)*(1+1.4*q) if k in (2,3,4,6,7) else 1.2;ex=ex+am*np.exp(-((y-ey+72*(1+q))/(26+22*q))**2)*2.2+1.3*np.sin(y/(9.+4*q)+k*1.9);l=np.where(y>ey-pt,g*np.clip((ey-y)/pt,0,1),g);z=(np.abs(e-ex)<l)&(y<ey);u=((e-ex)/g)*(1 if lado<0 else 1);barra(z,.43+.40*(-u)-.10*np.clip((y-40)/150.,0,1)+(fbm(W,H,5,22,seed+k,2)-.5)*.34,BZ);v=z&(fbm(W,H,12,26,seed+k+30,3)>.56);o[v]=cheia(W,H,VD,.52-.34*u)[v]
        for h in (26,66,106,146,186,226):yc=ey-h*(1+1.10*q);z=np.hypot(e-ex,y-yc)<g*1.25+.8;o[z]=cheia(W,H,BZ,.60-.24*(e-ex)/g-.22*(y-yc)/g)[z]
    omb=(e>=94)&m|((e<7)&(y<9));q=ciclopica(omb,seed+50,PED,44,.86,1.,.5,.22);q[...,:3]=(q[...,:3]*np.where(e<7,1.05,.62)[...,None]).astype(np.uint8);o[omb]=q[omb];b=omb&(np.abs(e-94)<1.2);o[b,:3]=PED[6];X=(x0-W if lado<0 else x0)+MARGEM;u=vazio(LARG,H);cola(u,o,X,0);mm=u[...,3]>0;T=c.terra[BARRA:];projeta(T,mm[HOR:],9*-lado,5,.55,11);z=mm[HOR:];T[z]=u[HOR:][z];z=mm[:HOR];c.plano[:HOR][z]=u[:HOR][z];c.plano[HOR:][mm[HOR:HOR+28]]=0
def argola(R_=14,g=2.8):
    s=Relevo(R_*2+10,R_*2+10);c=R_+5;s.fita([(c+R_*math.cos(k),c+R_*math.sin(k),g) for k in np.linspace(0,2*math.pi,26)],1.,4);return s.pinta([OU],contorno='0a0708',seed=5)
def braseiro_de_touro(seed=1):
    """bacia de bronze em três patas com cabeças de touro"""
    s=Relevo(50,54);c=25.;[s.fita([(c+q*15,20,3),(c+q*17,36,2.4),(c+q*13,46,2.2),(c+q*17,53,2.8)],1.,4) for q in (-1,0,1)];s.fita([(c-13,43,1.6),(c,45,1.6),(c+13,43,1.6)],1.,3);s.bola(c,17,20,12,14,8,p=2.3);s.corta(s.yy<8);z=(np.abs(s.xx-c)<20)&(np.abs(s.yy-9.5)<2.4);s.poe(np.full((54,50),20.),z,1);[s.bola(c+q*17,18,4.4,5,5,16,1) for q in (-1,1)];[s.fita([(c+q*14,13,1.5),(c+q*20,12,1.3),(c+q*23,8,.8)],1,18,1) for q in (-1,1)];return s.pinta([BZ,OU],seed=seed,patina=(VD,.26),meio=.42,contorno='0a0708')
def bronze1():
    c=Dg('bronze1','070b0e','05070a',(.56,.65,.70));c.LZ=[];c.camada('breu',ceu(256,300,'05070a 080c10 0c1216 121a1e',3,.05,.5),.05,-292)
    GA=[(560,52,-52,-122,31),(828,58,-54,-128,41),(1590,44,-52,-114,51)]
    for x,me,mo,to,sd in GA:galeria(c,x,me,mo,to,sd,'tocha' if sd!=41 else 'breu')
    c.nevoa(.86,-30,44,'c87838',.22,4,5);c.terra=piso_do_labirinto(1041);corte(c.terra,172+BARRA,PED[:6],'05070a',1047);Y,X=np.mgrid[0:ALT,0:LARG].astype(float);Y-=HOR;X-=MARGEM;c.terra[:BARRA-2]=0
    m=np.ones((ALT,LARG),bool);m&=Y<6;v=np.zeros_like(m)
    for x,me,mo,to,sd in GA:u=np.abs(X-x);v|=quebra((Y<8)&(u<me)&(Y>to+(mo-to)*np.clip(u/me,0,1)**1.25),sd,1.6,10)
    c.terra[BARRA-2:BARRA+4]=np.where(v[HOR-2:HOR+4,:,None],0,c.terra[BARRA-2:BARRA+4]);a=ciclopica(m,1051,PED,40,.78);trinca(a,1053,PED,40)
    # pedra clara em volta das galerias e o friso de bronze
    for x,me,mo,to,sd in GA:
        d=nd.distance_transform_edt(~v)*(np.abs(X-x)<me+30);z=(d>0)&(d<12)&(Y<6);an=np.floor((Y*.9+np.abs(X-x)*.5)/15.);t=.62+(np.random.RandomState(sd).rand(60)[(an.astype(int)+(X>x)*7)%60]-.5)*.28+(fbm(LARG,ALT,8,7,sd+2,2)-.5)*.34;t=np.where((np.abs(((Y*.9+np.abs(X-x)*.5)/15.)%1-.5)>.46)|(d>10.8),.05,t);t=np.where(d<2,t+.14,t);a[z]=cheia(LARG,ALT,PED,t)[z]
    fr=(Y>-150)&(Y<-132)&(np.abs(X-X0)>150);t=.50-.02*(Y+141)**2*.2+(fbm(LARG,ALT,30,8,1055,3)-.5)*.5+.22*((np.abs(((X/22)%1)-.5)<.24)^(np.abs(Y+141)<3));a[fr]=cheia(LARG,ALT,BZ,t*.8)[fr];z=(np.abs(Y+151)<1.2)|(np.abs(Y+131)<1.2);a[z&(np.abs(X-X0)>150),:3]=PED[0]
    a[v]=0;espessura(a,v&(Y<6),1057,8,.34,.70) if 0 else None;P=c.plano=a
    # marco: a porta com a máscara
    PO=porta_ciclopica();h,w=PO.shape[:2];ox=X0-w//2+MARGEM;oy=HOR+6-h;co=vazio(LARG,ALT);z=(np.abs(X-X0)<w/2+20)&(Y<7);k=ciclopica(z,1061,PED,52,.9,1.0,.5,.22);k[...,:3]=np.clip(k[...,:3]*1.16,0,255);cola(P,k,0,0);so=(np.abs(X-X0)>=w/2+20)&(np.abs(X-X0)<w/2+30)&(Y<7);P[so,:3]=(P[so,:3]*.5).astype(np.uint8);cola(P,PO,ox,oy);z=(np.abs(np.abs(X-X0)-w/2-1)<2)&(Y<7);P[z,:3]=PED[0];z=(np.abs(np.abs(X-X0)-w/2+3)<4)&(Y<7);P[z,:3]=(P[z,:3]*.62).astype(np.uint8)
    M,ol,ve=mascara_de_touro([BZ,MF,OU],patina=(VD,.20));ys=np.where((M[...,3]>0).any(1))[0];M=M[:ys[-1]+1];baixo=174-ys[-1]-1;dy=8;ol=[(X0+x,y+baixo+dy) for x,y in ol];ve=[(X0+x,y+baixo+dy) for x,y in ve];mm=np.zeros((ALT,LARG),bool);h,w=M.shape[:2];mm[HOR+dy-h:HOR+dy,X0-w//2+MARGEM:X0-w//2+MARGEM+w]=M[...,3]>0;projeta(P,mm,7,10,.42,9)
    for x,h_,sd in ((470,170,3),(650,170,5),(740,170,7),(916,170,9),(1516,170,11),(1656,170,13)):c.poe(coluna_minoica(h_,sd),x,9)
    c.poe(M,X0,dy,False);
    for x,f in ((444,.75),(694,.85),(972,1.0),(1084,.62),(1380,.62),(1462,1.0)):
        b=braseiro_de_touro(x);dy_=16 if x in (972,1462) else 13;c.poe(b,x,dy_);c.FG.append([x,dy_-45,1.05,'v',0]);c.luz(x,dy_-52,140,'ffa860',f*.72,.95,50,.60)
    mt=lambda w_,h_,sd,t_=13:monte(w_,h_,sd,PED,None,t_)
    for x,w_,h_,sd,dy_ in ((512,60,14,61,14),(780,70,16,63,13),(1010,56,13,65,14),(1330,50,11,67,14),(1552,66,20,69,15),(1626,60,24,71,14)):c.poe(mt(w_,h_,sd),x,dy_)
    c.poe(peca('skulls'),520,16)
    c.luz(X0,-40,130,'ffb070',.50,.85,None,.4);c.luz(X0,64,270,'ffd2a0',.40,.44);[c.luz(x,-30,90,FOGO,.35,.9) for x in (560,1590)]
    pin=lambda q,sd:ciclopica(q,sd,PED,46,.82,1.,.5,.2);c.fecha();Y,X=np.mgrid[0:ALT,0:LARG].astype(float);Y-=HOR;X-=MARGEM
    for x,y,R_ in ((1064,-80,40),(1008,-44,24),(1404,-82,40),(1458,-46,24)):q=np.hypot(X-x-3,Y-y-4)<R_+7+2*(ruido(LARG,ALT,9,9,x)-.5);P[q,:3]=(P[q,:3]*.42).astype(np.uint8)
    po_no_pe(c,PIS,1961,(0,5),30,.44,.30);grade_caida(c,-1,404,1081);grade_caida(c,1,1660,1091);[c.luz(x,y-50,120,'ffa860',.26,.9) for x,y in ((384,30),(1680,30))];
    c.acaba(84,64);g=c.grupo();gq=[]
    # engrenagens presas na parede
    for x,y,R_,T_,S_,sd,vel,rev in ((1064,-80,40,16,4,81,3.2,0),(1008,-44,24,10,5,83,4.0,1),(1404,-82,40,16,4,85,3.2,1),(1458,-46,24,10,5,87,4.0,0)):
        n=8;G=azinhavre(DV.engrenagem(R_,T_,S_,BZ,sd,n),n,S_,sd);w_=G.shape[1]//n;q=[G[:,i*w_:(i+1)*w_] for i in range(n)];q=q[::-1] if rev else q;G=np.concatenate([c.banha(k_,x-w_//2,y-w_//2,tinge=.05) for k_ in q],1);gq.append((indexa(G,28),n,x,y+w_//2,vel,0))
    c.quadros(gq)
    ar=argola();c.grupo().pendura(ar,X0,ve[0][1]+6,[4,ar.shape[0],3.2,4,0])
    OL=vazio(26*8,14);yy,xx=grade(26,14)
    for q in range(8):
        for sgn in (0,):z=(np.abs(xx-12.5)<9.4)&(np.abs(yy-6.5)<4.2*(1-((xx-12.5)/9.4)**2)+.3);t=.86-.075*np.hypot(xx-12.5,(yy-6.5)*1.5)+.10*math.sin(q*math.pi/4)+(ruido(26,14,4,3,91+q)-.5)*.16;f=vazio(26,14);f[z]=cheia(26,14,BRA,t)[z];cola(OL,f,q*26,0)
    c.quadros([(OL,8,ol[0][0],ol[0][1]+7,7),(vira(OL) if 0 else OL,8,ol[1][0],ol[1][1]+7,7,3)]);VP='3c4c50 5e7274 879a98 b0c0bb d6e0da'
    for (x,y),s_ in zip(ve,(-1,1)):c.quadros([(jato(88,76,44-s_*34,12,s_*44,40,12,VP,8,1.6,9.5,93+s_,14),12,x+s_*34,y-12+76,9)])
    c.op('v',[[1010,-116,60,14,'#8fa3a2',6,16,4],[1454,-118,60,14,'#8fa3a2',6,16,4],[640,-120,50,12,'#6f8486',5,13,3]])
    # correntes com lamparina
    K=pal('0a0b0e 262b32 58616a a0a8a8')
    for x,h_ in ((694,46),(1064,30),(1404,34),(1560,40)):k_=corrente(h_,K,gancho=1);g.pendura(c.banha(k_,x,-150),x,-124,penduro(k_,3.0,4,0))
    c.op('h',c.FG);c.op('l',c.LZ+c.brilho+[[int(x),int(y),22,'#ff8a2a'] for x,y in ol]+[[X0,40,150,'#ff8a3a',.40],[560,-26,40,'#ff9a40'],[1590,-26,36,'#ff9a40']])
    c.manchas(-60,226,'ff9a48',.20,17,95,48,.49,1);c.manchas(2,164,'020608',.42,-24,97,64,.48,0);c.nevoa(1.0,6,60,'8aa0a0',.16,11,99);c.op('e','olhos',9,0,'#ffb04a',828,-34,3.4)
    rd=[(troca(coluna_minoica(60,3),NEG,0,.9)[:, ::-1],380,6),(troca(mt(150,26,101),NEG,0,.9),690,3),(troca(np.rot90(coluna_minoica(110,5)).copy(),NEG,0,.9),1060,10),(troca(mt(120,20,103),NEG,0,.9),1440,3)];w_=1700;o=vazio(w_,50);[base(o,a_,x_,50+d_,True) for a_,x_,d_ in rd];q_=fbm(w_,50,60,20,105,3,True)*22-4;cola(o,cheia(w_,50,NEG,.35,np.arange(50)[:,None]>50-q_[0][None]),0,0,atras=True);c.camada('rodape',o,1.2,142,frente=True)
    ga=c.grupo(1.15,1410,True,1);r=random.Random(109);KK=[corrente(h_,pal('05070a 10171b 1e2a2f 3a484c'),gancho=i%2) for i,h_ in enumerate((26,44,60,34))]
    for i in range(8):a_=KK[i%4];ga.pendura(a_,int((i+r.random()*.7)*176),r.randrange(-6,2),penduro(a_,3.0,4,0))
    c.nevoa(1.05,40,120,'8aa0a0',.10,-12,111,frente=True);c.solta('brasa',26,['ffd05c','ff8a2a','9a2408'],-104,150);c.solta('poeira',26,['ffd8a0','8aa0a0'],-110,140);c.sons=[['fogo',694,130,.35],['fogo',972,150,.4],['fogo',1462,150,.4],['lava',1232,220,.2]];enxuga(c);recorte_da_sala(c);return c
if __name__=='__main__':roda_vivo('bronze',[bronze1],NOTA)
