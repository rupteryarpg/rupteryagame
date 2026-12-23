# Cripta do Ocaso, a sala do Cavaleiro sem Cabeça. A capela dos reis cavaleiros abriu para um pôr do sol que não acaba: a rosácea quebrada faz de
# auréola para a estátua sem cabeça, e o sol baixo está preso no lugar do rosto que falta. A roda de luz cai no chão, onde a luta acontece.
from relevo import *
NOTA='Arte da Cripta do Ocaso (Cavaleiro sem Cabeça): cantaria, rosácea, túmulos e estátua desenhados aqui; velas e folhas secas do atlas do jogo.'
PD=pal('1c1a28 2d2b3c 454252 625a66 81747a a28e84 c4ac94 e4cfae');CL=pal('2b2836 494454 6c626e 8e8082 b29f92 d2bfa2 ebd9b6 fcf0d0');MT=pal('241a1c 463028 74503a a47a4c d0a868 f0d898');NEG=pal('0c0b14 161522 232233 353247 4a4459')
PISO=pal('453f46 5d5557 756b66 8c8074 a39583 b9a98e cebd9f e3d3b3');TERRA=pal('3a3440 4e4650 64595e 7a6d6c 90817a a6958a');SECO=pal('2c2430 4a3a3c 6c5444 90704e b4925e d6b67a');VINHO=pal('1c0e18 3a1624 621f2c 8c2f34 b44c40 d87a58');OURO=pal('4a2c1a 7e5226 b8843a e2b45a fce49a')
AR='f0b670';RD=pal('2a2028 473338 6a4a42 8f6a50 b48c60 d6b27a f0d8a0 fff2cc');X0,Y0=1240,-82 # centro da rosácea e do sol
R=Relevo
def castical(seed,h=46):
    """castiçal de ferro de três braços, com velas gastas. Devolve a peça e as pontas das velas"""
    w=38;o=vazio(w,h+4);p=NEG+np.array([10,10,14],np.uint8);r=random.Random(seed);tubo(o,[(19,h+3,1.6),(19,12,1.4)],p,seed,fios=1);[tubo(o,[(19,h-9,1.3),(19+q*7,h-3,1.2),(19+q*10,h+3,1.4)],p,seed,fios=1) for q in (-1,1)];[tubo(o,curva([(19,22,1.3),(19+q*8,23,1.2),(19+q*12,17,1.2),(19+q*12,14,1.4)]),p,seed,fios=1) for q in (-1,1)];V=[]
    for x,y in ((7,14),(19,11),(31,14)):
        a=r.randrange(5,9);o[y-1:y+1,x-3:x+4]=[*p[3],255];o[y-a:y-1,x-1:x+2,:3]=pal('e8dcc0')[0];o[y-a:y-1,x+1,:3]=pal('a8967c')[0];o[y-a:y-1,x-1:x+2,3]=255;V.append((x-19,y-a-h-4))
    return contorna(o,'08070e'),V
def horizonte(w,h,seed,p,cor_,f,n,alt):
    """a cidade dos mortos ao longe: morros com torres, cúpulas e agulhas de mausoléu. Repete na largura"""
    o=vazio(w,h);b=colina(w,h,seed,p[1:5],.52,230);m=b[...,3]>0;topo=np.where(m.any(0),m.argmax(0),h);r=random.Random(seed)
    for i in range(n):
        x=int((i+.2+.6*r.random())*w/n);y=int(topo[x])+4;l=r.randrange(7,17);a=r.randrange(*alt);t=r.randrange(3);W=l*2+9;H=a+l*3;q=vazio(W,H);yy,xx=grade(W,H);c=W//2;X=np.abs(xx-c);z=(X<l)&(yy>=H-a)
        if t==0:z|=(yy<H-a)&(yy>H-a-l*2.4)&(X<(yy-(H-a-l*2.4))*.42)
        elif t==1:z|=(yy<H-a+1)&(np.hypot(X,(yy-H+a)*1.05)<l*.86)|((X<1)&(yy<H-a)&(yy>H-a-l*1.6))
        else:z|=(yy<H-a)&(yy>H-a-5)&((xx.astype(int)-c)%6<3)&(X<l)
        z|=(X<l+2)&(np.abs(yy-H+a)<1.6);z&=~((X<l*.30)&(yy>H-a*.62)&(yy<H-a*.62+l*.9+X*.8-2));t_=.62-.30*(xx-c)/l-.28*(yy-H+a)/a+(fbm(W,H,7,9,seed+i,2)-.5)*.4;q[z]=cheia(W,H,p,t_)[z];base(o,q,x,y+3,True)
    cola(o,b,0,0);return nevoa(o,cor_,f)
def rosacea(R_=126,seed=3):
    """a rosácea de pedra, vista contra o sol: aro duplo, doze raios, ogivas entre eles e um rosário de círculos. O lado de cima à direita caiu.
       Devolve (peça, vão por onde se vê o céu, contorno do aro)"""
    W=R_*2+20;c=W/2.;s=Relevo(W,W);xx,yy=s.xx-c,s.yy-c;d=np.hypot(xx,yy);a=np.arctan2(yy,xx);r=random.Random(seed);P=lambda q,g:(c+q*math.cos(g),c+q*math.sin(g))
    roda=lambda q,g,z=0.:s.fita([(*P(q,k),g) for k in np.linspace(0,2*math.pi,40)],1.,z)
    for i in range(12):
        g=i*math.pi/6+.26;fora=-1.42<((g+math.pi)%(2*math.pi)-math.pi)<-.18;fim=R_*.80 if not fora else R_*r.uniform(.28,.46)
        s.fita([(*P(28,g),4.6),(*P(R_*.45,g),3.4),(*P(fim,g),3.6)],1.,2);s.bola(*P(R_*.42,g),5.2,5.2,5,3)
        h=g+math.pi/12;fh=-1.30<((h+math.pi)%(2*math.pi)-math.pi)<-.20
        if not fh: # ogiva e círculo entre dois raios
            e=math.pi/12*.80;s.fita([(*P(R_*.62,h-e),2.5),(*P(R_*.74,h-e*.62),2.6),(*P(R_*.80,h),2.8),(*P(R_*.74,h+e*.62),2.6),(*P(R_*.62,h+e),2.5)],1.,1);x,y=P(R_*.66,h);s.fita([(x+7.6*math.cos(k),y+7.6*math.sin(k),2.1) for k in np.linspace(0,2*math.pi,14)],1.,0)
    roda(27,4.6,4);roda(R_*.835,5.2,3);roda(R_*.90,3.2,1)
    cai=(a>-1.40)&(a<-.22+(ruido(W,W,14,14,seed)-.5)*.3)&(d>R_*.50);s.corta(cai);o=s.pinta([RD],(-.2,-.75,.6),1.05,seed=seed,meio=.46);l=d<R_*.885;vao=l&(o[...,3]==0);vao|=cai&(d<R_+4)
    m=(o[...,3]>0)&nd.binary_dilation(vao,iterations=1);d2=nd.distance_transform_edt(~vao);q=(o[...,3]>0)&(d2<=2.2);f=np.clip(1.25-d/(R_*1.15),.25,1);o[q,:3]=(o[q,:3]*(1-.78*f[q][:,None])+pal('ffd890')[0]*.78*f[q][:,None]).astype(np.uint8);trinca(o,seed+5,PD,10,comp=(8,26))
    # vidro que sobrou nos encaixes
    lab,n=nd.label(vao&(d>30));V=vazio(W,W);CV=[pal('6a2414 b04a1c e8842c ffc85a fff0b0'),pal('4a0f1c 8a1e2a c83c3c f07a58 ffc8a0'),pal('12384a 1f6474 3e9aa0 84ccc0 d8f4e4'),pal('5a3a12 9a6c1e d8a83a fbdc7c fff8d0')];k=0
    for i in range(1,n+1):
        z=lab==i;t=z.sum()
        if t<30 or t>1600:continue
        ys,xs=np.where(z);g=math.atan2(ys.mean()-c,xs.mean()-c)
        if -1.5<g<-.1 or r.random()<.16 or np.hypot(ys.mean()-c,xs.mean()-c)<R_*.60:continue
        falta=(fbm(W,W,15,15,seed+i,2)>(.40 if t<300 else .52));zz=z&~falta;p=CV[(i*5+k)%4];k+=1;u=.40+.45*np.clip(1-d/R_,0,1)+(fbm(W,W,7,7,seed+i*3,2)-.5)*.5;V[zz]=cheia(W,W,p,u)[zz];ch=zz&((np.abs(((xx*math.cos(g*2)+yy*math.sin(g*2))/9)%1-.5)<.055)|(np.abs(((-xx*math.sin(g*2)+yy*math.cos(g*2))/11)%1-.5)<.05));V[ch]=[*NEG[1],255];b=zz&nd.binary_dilation(z&falta);V[b]=[*p[-1],255]
    q=V[...,3]>0;o[q]=V[q];return o,vao&~q,(c,c)
def feixe(h,seed,p,q=0,e=1.):
    """pilar gótico: três fustes juntos, capitel de folhas e base facetada"""
    w=int(46*e);o=vazio(w,h);a=pilar(h-3,int(5*e),p,seed+1,0,1,0,34);b=pilar(h-3,int(5*e),p,seed+2,0,1,0,34);c=pilar(h,int(8*e),p,seed,0,1,0,34)
    base(o,a,int(12*e),h);base(o,b,int(34*e),h);base(o,c,int(23*e),h)
    o=PC.tambores(np.pad(o,((0,0),(1,1),(0,0))),seed+5,14,h-14,[(1,int(18*e)),(int(18*e),int(29*e)),(int(29*e),w+2)],(9,19))
    if q:o=quebra_(o,seed,q)
    o[...,:3]=np.where((o[...,3]>0)[...,None],o[...,:3],0);return recorta(o)
def quebra_(o,seed,y):
    from pecas import quebra_topo
    return quebra_topo(o,seed,y,1 if seed%2 else -1,CL[3:])
PILARES=(396,531,674,818,952,1100,1380,1534,1672)
def piso_de_tumulos(seed):
    """o chão da cripta é feito das lápides dos cavaleiros: lajes grandes, gastas, algumas com espada, cruz ou escudo quase apagados; onde uma falta
       aparece a terra seca"""
    w,h=LARG,CHAO+BARRA;yy,xx=grade(w,h);y=yy-BARRA;X=X0+(xx-MARGEM-X0)/(1+.00125*np.clip(y,-20,230))+(fbm(w,h,46,26,seed+21,2)-.5)*7;B=np.array(PILARES);i_=np.searchsorted(B,X);R_=np.random.RandomState(seed+22);Y=y+(fbm(w,h,70,34,seed+23,3)-.5)*13+R_.uniform(-9,9,len(B)+2)[i_]+(X-np.r_[B[0]-130,B,B[-1]+130][i_])*R_.uniform(-.05,.05,len(B)+2)[i_]
    alt=lambda q:10.5+13*min(1,max(0,q/165.));I,d,dx,dy,L_,H_,n=fiadas_xy(X+i_*3000,Y,seed,alt,(1.35,3.3)) if 0 else fiadas_xy(X,Y,seed,alt,(1.35,3.3));I=I*(len(B)+2)+i_;n=n*(len(B)+2)+1;dv=np.min(np.abs(X[...,None]-B),-1);faixa_p=dv<4.2;I=np.where(faixa_p,n+(y/9.).astype(int)*20+np.argmin(np.abs(X[...,None]-B),-1),I);n=int(I.max())+1
    d=np.where(faixa_p,np.minimum(4.2-dv,np.abs((y/9.)%1-.5)*-9+4.5),np.minimum(d,dv-4.2));r=np.random.RandomState(seed);tom=r.rand(n)[I];sorte=r.rand(n)[I];q=fbm(w,h,44,20,seed+3,3);man=fbm(w,h,150,56,seed+4,3)-.5;N=len(PISO)
    t=.57+(tom-.5)*.17+man*.52+.05*faixa_p+(fbm(w,h,11,6,seed+5,2)-.5)*.26;t=np.where(dy<2,t+.10,t);t=np.where(H_-dy<2.2,t-.13,t);t=np.where(L_-dx<2,t-.07,t);t=np.where(dx<1.8,t+.04,t)
    u=dx/L_-.5;v=dy/H_-.5;g=~faixa_p&(sorte<.13)&(np.minimum(dx,L_-dx)>6)&(np.minimum(dy,H_-dy)>2.6);es=((np.abs(v)<.055)&(np.abs(u)<.36))|((np.abs(u+.18)<.018)&(np.abs(v)<.25))|((np.abs(u+.34)<.02)&(np.abs(v)<.10));g2=~faixa_p&(sorte>=.13)&(sorte<.21);cz=((np.abs(v)<.05)&(np.abs(u)<.30))|((np.abs(u+.10)<.016)&(np.abs(v)<.32));bo=(np.abs(np.minimum(dx,L_-dx)-5)<.8)|(np.abs(np.minimum(dy,H_-dy)-3.4)<.7);gr=(g&es)|(g2&cz)|(~faixa_p&(sorte<.21)&bo&(np.minimum(dx,L_-dx)>4)&(np.minimum(dy,H_-dy)>2.6));ap=ruido(w,h,8,5,seed+6)>.40
    t=np.where(gr&ap,t-.15,t);t=np.where(np.roll(gr&ap,1,0)&~gr,t+.07,t);k=np.clip(t*N,1,N-1).astype(int);k=limpa(k);o=vazio(w,h);o[...,3]=255;o[...,:3]=PISO[k];j=d<.9;o[j,:3]=PISO[0];z=j&(ruido(w,h,20,8,seed+7)>.5);o[z,:3]=PISO[1]
    F=np.bincount(I.ravel(),q.ravel(),n)/np.maximum(1,np.bincount(I.ravel(),minlength=n));falta=(F>np.quantile(F[I][BARRA:h-60],.925))[I];canto=((dx/L_+dy/H_)<.55*r.rand(n)[I])&(r.rand(n)[I]<.16);falta=nd.median_filter((falta|canto).astype(np.uint8),3)>0;s=TERRA[np.clip(terra(w,h,TERRA,seed+8,1.6),0,5)];o[falta,:3]=s[falta]
    for k_ in range(1,5):
        a=np.zeros_like(falta);a[k_:]=~falta[:-k_];z=falta&a;o[z,:3]=PISO[1 if k_==1 else 0] if k_<3 else (o[z,:3]*.86).astype(np.uint8)
    return PC.pisado(o,seed+9,.60),falta
def luz_da_roda(W,H,cx,seed=5):
    """a rosácea deitada no chão pela luz: quanto o sol acende cada ponto (0 a 1), com os raios na sombra e, no meio, o vulto da estátua. y=0 é o horizonte"""
    yy,xx=grade(W,H);h=yy/.70;k=1+.0016*yy;X=(xx-cx)/k;Y=h+Y0;d=np.hypot(X,Y);a=np.arctan2(-Y,X);R_=112.;g=np.abs((((a-.26)/(math.pi/6))+.5)%1-.5)*(math.pi/6)*d;L=np.clip((R_-d)/7.,0,1);L*=np.where((d>31)&(d<R_*.80),np.clip((g-1.6)/3.0,0,1),1);L*=1-.75*np.clip(1-np.abs(d-R_*.835)/5.,0,1);L*=1-.6*np.clip(1-np.abs(d-27)/4.,0,1)
    return L
def sombra_da_estatua(E,W,H,cx,xe,k=.70):
    m=E[...,3]>0;h,w=m.shape;yy,xx=grade(W,H);sy=np.round(h-1-(yy-10)/k).astype(int);sx=np.round((xx-cx)/(1+.0016*yy)+w/2+xe).astype(int);v=(sy>=0)&(sy<h)&(sx>=0)&(sx<w)&(yy>=10);o=np.zeros((H,W),bool);o[v]=m[sy[v],sx[v]];return o
def ocaso1():
    c=Palco('ocaso1','c8885c','14121c');g=c.grupo;c.camada('ceu',firmamento('34324e 4a3f5c 6e5268 9a6466 c87e5c e8a058 f8c26c fcdc90 fff2c4',911,1.7,.05),.02,-292)
    NU=pal('6a5066 9a6668 d08860 f4b468 ffe4a4');c.camada('altas',PC.listras(1024,150,913,pal('6c5268 a06a68 d4905e f8c474'),15,(120,340),(3,9)),.05,-262,3.4);c.camada('nuvens',corre_nuvem(1024,96,915,NU,5,(200,360),(40,72),luz=(.1,.9),teto=.8),.07,-128,2.6)
    # o sol preso na rosácea: anda quase junto com a parede, para nunca sair do lugar do rosto
    S=sol_nascente(24,pal('f8b050 fccc6c ffe08c fff0b4 fffbe0 ffffff'));gs=c.grupo(.94,4096);fs=.94;gs.poe(S,258+(X0-258+130)*fs+4,Y0+S.shape[0]//2);RA=raios_do_sol(1024,300,int((258+(X0-258+130)*fs+4)%1024),300+Y0-8,26,917,'fff0b0',26,250,.40,96);c.camada('raios',RA,fs,-292,0,1,.55)
    c.camada('longe',horizonte(1024,96,921,pal('7a5a5c 94706a ae8a78 c8a486 e0be96 f4d8ac'),AR,.52,9,(16,40)),.12,-84);c.nevoa(.16,-56,56,'ffdc9c',.44,4,3)
    c.camada('meio',horizonte(1408,110,931,pal('4a3a48 665058 846a68 a48676 c4a484 e0c498'),'d89a68',.34,8,(20,46)),.34,-84);c.nevoa(.5,-46,50,'fcd494',.40,-6,7)
    # chão
    c.terra,falta=piso_de_tumulos(941);yy,xx=grade(LARG,CHAO+BARRA);E,(nx,ny)=cavaleiro_colossal([pal('12111c 1e1d2c 2e2d40 434157 5e5a6e 7f7884 a89c98 d8c8a8'),MT],.90,meio=.40,luz=(-.12,-.80,.42));E=E[:-8]
    L=vazio(LARG,1);li=luz_da_roda(LARG,CHAO,X0+MARGEM);so=sombra_da_estatua(E,LARG,CHAO,X0+MARGEM,0);li=np.where(so,0,li);dd=np.hypot(xx[BARRA:]-X0-MARGEM,(yy[BARRA:]-BARRA)-(-Y0)*.70);li=np.where(dd<15,1,li);li*=np.clip((150-(yy[BARRA:]-BARRA))/26.,0,1)
    # janelas de luz mais fracas, dos arcos, inclinadas para a frente
    for ax,m in ((462,40),(600,52),(748,52),(888,40),(1466,46),(1604,56)):
        y=yy[BARRA:]-BARRA;k=(np.abs(xx[BARRA:]-MARGEM-ax-(ax-X0)*y*.0011)<m*(1+.0018*y))&(y<96+(ruido(LARG,CHAO,14,9,ax)-.5)*10);li=np.maximum(li,np.where(k,.46*np.clip((112-y)/60.,0,1),0))
    li=np.floor(np.clip(li+(bay(CHAO,LARG)-.5)*.10,0,1)*6+.5)/6;T=c.terra[BARRA:];q=(li*.30)[...,None];T[...,:3]=np.clip(T[...,:3]*(1-.10*(1-li))[...,None]*(1+q*.55)+pal('ffce80')[0]*q*.34,0,255)
    corte(c.terra,172+BARRA,PD[:6],'14121c',947);yb,cr=nossa_margem(c,[],1941,None,elevacoes=[(x,40,-5) for x in (536,676,820,960,1536)],limiar=-9);y=BARRA+176;c.terra[y:]=indexa(c.terra[y:],14)
    W2=vazio(2048,CHAO);z=li>.5;W2[:,:,:3]=pal('ffd888')[0];al=np.where(li>.62,72,np.where(li>.40,40,0)).astype(np.uint8);W2[...,3]=0;W2[:,130:130+1684,3]=al[:,MARGEM:MARGEM+1684] # luz que respira por cima do chão
    W2[W2[...,3]==0]=0
    # parede: a arcada, o pano da rosácea e o que caiu
    p=np.zeros((ALT,LARG),bool);Y,X=np.mgrid[0:ALT,0:LARG].astype(float);Y-=HOR;X-=MARGEM;x=np.arange(LARG)-MARGEM;ln=(linha(LARG,34,951,3)-.5);topo=np.full(LARG,-128.)+ln*34;d_=np.array([(250,-250),(330,-236),(396,-206),(440,-150),(520,-136),(700,-118),(742,-52),(800,-66),(850,-132),(960,-150),(1060,-168),(1092,-214),(1120,-236),(1180,-252),(1240,-246),(1284,-214),(1330,-150),(1372,-96),(1400,-104),(1440,-140),(1520,-128),(1580,-70),(1640,-104),(1690,-170),(1760,-226),(1830,-250)]);topo=np.interp(x,d_[:,0],d_[:,1])+ln*22+(linha(LARG,9,953,2)-.5)*9
    m=(Y>=topo[None])&(Y<7);A=[];v=np.zeros_like(m)
    for ax,me,mo,to in ((462,50,-44,-106),(600,62,-40,-112),(748,62,-40,-112),(888,50,-44,-106),(1016,46,-42,-98),(1466,56,-42,-108),(1604,62,-40,-112)):q,f=arco(ax,me,mo,to,7);A.append((q,f));v|=q
    RO,vr,(rc,_)=rosacea();n=RO.shape[0];oy=int(HOR+Y0-rc);ox=int(X0+MARGEM-rc);disco=np.hypot(X-X0,Y-Y0)<116;m&=~disco
    a=alvenaria(m,955,PD,(12,18),(22,46),.20,3.2,0,.03);trinca(a,957,PD,46);k=1-.20*np.clip((-Y-90)/120.,0,1)+(fbm(LARG,ALT,130,90,959,3)-.5)*.34-.22*np.clip((Y+22)/28.,0,1);k=np.floor((k+(bay(ALT,LARG)-.5)*.05)*14)/14;a[...,:3]=np.clip(a[...,:3]*k[...,None],0,255);b=m&~np.roll(m,1,0);a[b,:3]=np.clip(a[b,:3]*1.4+18,0,255)
    for i,(q,f) in enumerate(A):aduelas(a,q,f,CL,961+i*5,11,14,.05 if i%2 else .0)
    l=espessura(a,v&m,971,10,.40,.80);a[v&(a[...,3]>0)&l]=0;a[l]=0;contraluz(a,l&(Y<4),'ffd890',.62,2.2)
    am=np.zeros_like(m);d=np.hypot(X-X0,Y-Y0);an=np.arctan2(Y-Y0,X-X0);z=(d>=111)&(d<128+2*(ruido(LARG,ALT,7,7,973)-.5))&(Y<7)&~((an>-1.40)&(an<-.16));gn=(an/(2*math.pi)*52)%1;t=.62-.10*np.sign(X-X0)*0+(np.random.RandomState(5).rand(60)[np.floor(an/(2*math.pi)*52).astype(int)%52]-.5)*.3-.16*(Y-Y0)/128.+(fbm(LARG,ALT,7,6,975,2)-.5)*.34;t=np.where((np.minimum(gn,1-gn)*15<.9)|(d>126.4),.06,t);t=np.where(d<113.4,t+.16,t);a[z]=cheia(LARG,ALT,CL,t)[z]
    s=slice(oy,min(ALT,oy+n));r_=RO[:ALT-oy].copy();r_[(np.arange(r_.shape[0])+oy-HOR)>=6]=0;cola(a,r_,ox,oy);c.plano=a
    # mainel e rendilhado em dois dos vãos; o arco do meio caiu
    for ax,me,mo in ((888,50,-44),(462,50,-44)):
        q=Relevo(me*2,118);q.fita([(me,118,3.4),(me,54,3.2)],1.,2);q.fita([(me,58,2.6),(me-me*.28,34,2.6),(me-me*.62,48,2.6)],1.);q.fita([(me,58,2.6),(me+me*.28,34,2.6),(me+me*.62,48,2.6)],1.);q.fita([(me+11*math.cos(g_),28+11*math.sin(g_),2.4) for g_ in np.linspace(0,6.283,14)],1.,0);r_=q.pinta([PD],meio=.42,seed=ax);dv=nd.distance_transform_edt(~(r_[...,3]==0));zz=(r_[...,3]>0)&(dv<1.6);r_[zz,:3]=np.clip(r_[zz,:3]*.45+pal('ffd890')[0]*.5,0,255);cola(a,r_,ax-me+MARGEM,HOR-112+0,atras=True)
    P=c.poe
    for px,h,sd,q in ((396,176,3,0),(531,150,5,0),(674,132,7,0),(818,146,9,0),(952,156,11,0),(1100,210,13,0),(1380,132,17,30),(1534,146,19,0),(1672,190,21,0)):P(feixe(h,sd,PD,q),px,9)
    # reis deitados
    pt=(pal('2c3034 474c48 6a6c58 8c8a66 b0a87c'),.03);tb=[(464,1,1,'espada',0),(602,2,0,'escudo',0),(748,3,1,'machado',0),(890,4,1,'espada',1),(1016,6,1,'escudo',0),(1470,7,0,'espada',0),(1606,8,1,'escudo',0)]
    for tx,sd,co,ar_,ab in tb:P(jacente([PD,CL],sd*13+5,coroa=co,arma=ar_,aberto=ab,patina=pt,W=108 if sd in (1,4,6) else 118),tx,14,True,.55)
    # marco: a estátua, com entulho no pé, contra a luz
    m=E[...,3]>0;xx_=np.arange(E.shape[1])[None]-E.shape[1]/2-nx;esq=recorte_de_sol_(E,'ffe6a4',1);dir_=recorte_de_sol_(E,'ffe6a4',-1);E2=np.where((xx_<0)[...,None],esq,dir_);assenta_largo(c,X0,12,98,9,.55);P(E2,X0,11,False);mt=lambda w,h,sd,t_=13:monte(w,h,sd,PD,None,t_);P(mt(86,20,977),1158,14);P(mt(60,15,979,10),1212,16);P(mt(98,24,981),1316,15);P(mt(54,14,983,10),1266,17);P(PC.bloco(40,22,985,CL,-8),1352,18);P(PC.bloco(28,17,987,CL,14),1122,18);P(mt(80,18,989),742,16);P(PC.bloco(34,20,991,CL,9),700,19);P(PC.bloco(26,15,993,CL,-14),1560,17)
    for x_,dy in ((533,15),(817,15),(1096,18),(1384,18),(1535,15)):
        a_,V_=castical(x_);P(a_,x_,dy);c.LZ.append([x_,dy+4,34,'#6ab8e8',.34])
        for i,(u,v_) in enumerate(V_):c.FG.append([x_+u,dy+v_+1,.34,'a',26 if i==1 else 0])
    c.fecha();po_no_pe(c,TERRA,1961,(1,7),26,.60);fecha_as_pontas(c);c.fixo('chao',c.terra,-MARGEM,-BARRA);c.im['luz']=W2;c.op('c','luz',1,0,0,1,.55,0);c.manchas(2,166,'33283c',.34,30,991,64,.48,0);c.manchas(2,150,'ffd080',.17,-16,993,48,.52,1)
    ga=c.grupo();gb=c.grupo();c.im['plano']=c.plano
    for x_,y_,h_,sd,p_,sg in ((531,-118,62,3,VINHO,1),(674,-108,70,5,VINHO,2),(952,-122,64,9,VINHO,1),(1100,-124,80,11,VINHO,3),(1380,-92,58,13,VINHO,3),(1534,-116,66,15,VINHO,2)):e=pano(estandarte(27,h_,p_,sd,OURO,sg,MT),sd);gb.pendura(e,x_,y_,[4,e.shape[0],3.4,4,5])
    ordena(c,ga,gb);folha=lambda k:[junco(8+i*2,k+i,SECO,None,7,14) for i in range(4)]
    relva_viva(c,995,SECO,yb,lambda q:380<q<1668 and not 1120<q<1370,34,15,(3,9),.42,2.4);c.op('h',c.FG);c.op('l',c.LZ+[[X0,Y0,74,'#ffd070'],[X0,60,120,'#ffb860',.5]])
    frente(c);c.sons=[['vento',1024,1400,.5],['fogo',676,140,.2],['fogo',1398,140,.2]];enxuga(c);recorte_da_sala(c);return c
def recorte_de_sol_(a,cor_,lado):return PC.recorte_de_sol(a,cor_,(lado,-1),.78,2)
def fecha_as_pontas(c):
    """de um lado, a parede da capela com o contraforte; do outro, a abóbada que desabou na passagem"""
    pin=lambda m,s:alvenaria(m,s,PD,(13,19),(22,44),.24,3.6,0,.04);quina(c,-1,398,1003,pin,[(0,6),(14,34),(34,76),(52,116),(70,170),(84,226)],topo=[(0,-168),(20,-196),(50,-236),(80,-262)]);quina(c,1,1658,1005,pin,[(0,6),(16,36),(38,80),(58,122),(74,170),(90,226)],topo=[(0,-140),(22,-170),(52,-214),(90,-256)]);L=[]
    for i,(x,y,e) in enumerate(((372,42,1.05),(346,92,1.25),(318,152,1.5),(284,222,1.8))):k=(.92,.78,.60,.40)[i];L+=[(escuro(feixe(HOR+y-2,1051+i,PD,0,e),k),x,y),(escuro(feixe(HOR+y-2,1061+i,PD,0,e),k*.92),2064-x+(4,2,0,0)[i],y)]
    for i,(x,y,w,h,g) in enumerate(((392,30,30,16,14),(370,66,44,24,-9),(344,120,52,30,12),(330,176,58,34,-6),(1672,34,34,18,20),(1694,70,50,28,8),(1722,124,58,34,-12),(1744,180,66,38,7),(1666,50,24,14,-18))):L.append((PC.bloco(w,h,1011+i*3,CL if i%3 else PD,g),x,y))
    assenta_na_borda(c,L);
def frente(c):
    """primeiro plano: nervura partida no alto e a beira escura de baixo, com espadas fincadas"""
    al=abobada(1410,58,1021,NEG,2,6,44,1.6);xa=np.arange(1410);fx=np.clip(np.minimum(xa-430,760-xa)/60.,0,1)+np.clip(np.minimum(xa-900,1230-xa)/60.,0,1);al[np.arange(58)[:,None]>58*fx[None]-6+5*ruido(1410,58,20,9,1023)]=0;c.camada('alto',al,1.15,frente=True,topo=True)
    def espada(h,sd,inc):
        o=vazio(40,h);tubo(o,[(20+inc*h*.5,h,2.2),(20,13,2.0)],NEG,sd,fios=2);tubo(o,[(11-inc*6,15,1.7),(29-inc*6,12+inc*8,1.7)],NEG,sd,fios=1);tubo(o,[(20-inc*2,12,1.6),(20-inc*7,2,2.0)],NEG,sd,fios=1);return recorta(o)
    ex=[(espada(44,3,.10),300,2),(espada(38,5,-.14),344,4),(espada(42,7,.06),1010,2)]+[(troca(jacente([PD,CL],31,coroa=0),NEG,0,.9),760,22)]+[(monte(w,h,1031+x,NEG,None,12),x,3) for x,w,h in ((290,120,24),(720,150,20),(1020,110,22),(1400,150,26))];c.camada('rodape',rodape(1700,1035,NEG,50,.75,ex),1.2,142,frente=True)
    c.nevoa(1.05,20,140,'f4b870',.12,20,1041,frente=True);c.solta('folha',16,[('8c2f34','d87a58'),('90704e','d6b67a')],-90,152);c.solta('brasa',12,['e8f8ff','8accf0','3a6a9a'],-40,60);c.solta('poeira',40,['ffecb8','f8cc80'],-112,140);c.op('e','bando',13,-92,'#3a2a3c',7,'a')
if __name__=='__main__':roda_vivo('ocaso',[ocaso1],NOTA)
