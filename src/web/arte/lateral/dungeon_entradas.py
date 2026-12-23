# As cinco bocas de dungeon que aparecem nos mapas de cima e o baú. Cada boca é uma peça avulsa de 150 x 135 px em 6 quadros (8 por segundo):
# a linha do horizonte passa PE px acima da última linha, e o que está abaixo dela assenta no chão. Uso: python3 dungeon.py entradas
from dungeon import *
from bosque import cogumelo,orelhas,P_COPA,P_MATO,samambaia
import dungeon_bosque as B,dungeon_cursed as C,dungeon_altheon as A,dungeon_nerethis as N,dungeon_vorgath as V
W=150;H=145;PE=17;CW=MARGEM+W+60;Q=6;TAU=6.283185
nova=lambda:vazio(CW,ALT)
MPE=lambda L:[(q[0]+MARGEM,q[1]+HOR)+tuple(q[2:]) for q in L]
def apara_(o):return o[HOR+PE-H:HOR+PE,MARGEM:MARGEM+W].copy()
baixa=lambda L,k=.92:[(q[0],q[1]*k if q[1]<0 else q[1])+tuple(q[2:]) for q in L]
def fm(P,seed=None,a=4,d=12,reta=False):return forma(CW,ALT,MPE(P),seed,a,d,reta=reta)
def xy():yy,xx=np.mgrid[0:ALT,0:CW].astype(float);return xx-MARGEM,yy-HOR
def bem(o,a,x,dy):base(o,a,x+MARGEM,HOR+dy)
def tunel(o,w,cx,vy,n,escuro_,cor_,f,seed,p,junta=0,torto=0,fim=.24):
    """túnel que desce: a mesma boca repetida cada vez menor e mais baixa, até um resto de luz no fundo, na altura da soleira.
       (cx,vy) = para onde tudo converge · p: paleta da parede de dentro · junta: pedras por anel (0 = rocha ou raiz) · f: força da luz do fundo"""
    X,Y=xy();ys,xs=np.mgrid[0:ALT,0:CW].astype(float);L=[w];nz=(fbm(CW,ALT,7,7,seed,2)-.5)*torto
    for k in range(1,n+1):
        s=1-(1-fim)*(k/n)**.85;sx=np.clip(cx+(X-cx)/s+nz/s+MARGEM,0,CW-1).round().astype(int);sy=np.clip(vy+(Y-vy)/s+nz/s*.7+HOR,0,ALT-1).round().astype(int);L.append(w[sy,sx]&L[-1])
    an=np.arctan2(Y-vy,X-cx);gr=fbm(CW,ALT,6,5,seed+3,2);cl=pal(cor_)[0].astype(float);es=pal(escuro_)[0].astype(float)
    for k in range(n+1):
        m=L[k]&~(L[k+1] if k<n else np.zeros_like(w));u=k/n;d=nd.distance_transform_edt(L[k])
        if k==n:q=np.hypot((X-cx)/9.,(Y-vy+3)/9.);t=np.clip(1.30-q*.42,.35,1)*f;t=np.floor((t+(bay(ALT,CW)-.5)*.16)*8)/8;o[m,:3]=(es*(1-t[m][:,None])+np.minimum(255,cl*1.12+46)*t[m][:,None]).clip(0,255).astype(np.uint8);break
        t=.40+(gr-.5)*.75-.22*(d<2)+.16*((d>=2)&(d<3.2))
        if junta:t=np.where((((an*junta/6.2832+.5*(k%2))%1)*np.maximum(6,np.hypot(X-cx,Y-vy))*6.2832/junta<1.1),t-.34,t)
        c=p[np.clip(t*(len(p)-1)+1,0,len(p)-1).astype(int)].astype(float);bx=np.clip((Y-(vy-46))/46.,0,1);kk=.50*(1-u)*(1. if k==0 else .72)+.10;lu=(u**1.1*1.25+.10)*(.42+.58*bx)*f;lu=np.floor((lu+(bay(ALT,CW)-.5)*.10)*10)/10;v=c*kk+cl*lu[...,None]*(.55+.45*t[...,None]);o[m,:3]=np.clip(v[m],0,255).astype(np.uint8);b_=m&(d<1.05);o[b_,:3]=(o[b_,:3]*.35).astype(np.uint8)
    return L
def degraus(o,w,cx,y0,l0,l1,H_,p,seed,k0,k1,cor_,f):
    """os primeiros degraus, vistos de cima: cada um mais fino, mais estreito e mais escuro, até sumirem na luz do fundo. H_: altura de cada um na tela"""
    y=y0;n=len(H_)
    for i,h in enumerate(H_):
        a=i/max(1,n-1);l=int(round(l0+(l1-l0)*a));W_=l*2;k=k0+(k1-k0)*a;g=np.arange(h)[:,None];t=.52+(fbm(W_,max(2,h),13,5,seed+i,2)[:h]-.5)*.5;t=np.where(g==0,t+.10,t);t=np.where(g==h-1,t+.34,t) if h>1 else t+.1;j=((np.arange(W_)+i*11)%19==0)[None]&(g>0);t=np.where(j,t-.3,t);c=p[np.clip(t*(len(p)-1)+1,1,len(p)-1).astype(int)].astype(float)*k;c=c*(1-a*f*.35)+pal(cor_)[0]*(a**1.5)*f*.42;c[:1]=c[:1]*(.45 if i else 1);r=vazio(W_,h);r[...,:3]=np.clip(c,0,255);r[...,3]=255;e=vazio(CW,ALT);cola(e,r,cx-l+MARGEM,y-h+HOR);m=(e[...,3]>0)&w;o[m]=e[m];y-=h
def chao_sombra(o,x0,x1,y=2,h=7,a=92):
    """sombra de contato no chão, meio transparente"""
    X,Y=xy();cx=(x0+x1)/2;l=(x1-x0)/2;d=((X-cx)/l)**2+((Y-y)/h)**2;m=(o[...,3]==0)&(d<1)&(Y>-3)&((d<.7)|((X+Y)%2==0));o[m]=(8,8,16,a)
def assenta(o,p,ped,seed,L,vao,h=12,dens=1.6,n=9,musgo=None):
    """o pé no chão do mapa: a terra come a base em dentes, a sombra de contato escorre e, na frente, pedra solta e tufos em alturas diferentes.
       A peça nunca termina numa linha. p: capim do mapa · ped: paleta da pedra solta · L=[(x0,x1)] onde nasce capim · vao=(x0,x1): soleira, mais limpa"""
    X,Y=xy();r=np.random.RandomState(seed);so=(X[0]>vao[0])&(X[0]<vao[1]);e=ruido(CW,2,11,2,seed)[0]*4.2+ruido(CW,2,3.2,2,seed+1)[0]*2.8-1.6;e=np.clip(np.where(so,e*.45,e).round(),0,5);o[(Y>11-e[None])]=0
    fr=[] # pedra solta: longe da soleira, meio enterrada, cada uma com a sua sombra
    for i in range(n):
        a=r.randint(6,16);x=r.choice((r.uniform(L[0][0]+8,vao[0]-3),r.uniform(vao[1]+3,L[-1][1]-8)));fr.append((int(12+r.randint(-1,5)),x,rocha(silhueta(a,max(4,int(a*(.42+.2*r.rand()))),lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*.95,seed+i,1,5),seed+i,ped,max(8,a),.8,musgo=musgo,volume=.8,desce=.5)))
    for y,x,a in sorted(fr,key=lambda q:q[0]):
        z=(np.abs(X-x)<a.shape[1]/2+.5)&(Y>=y-1)&(Y<y+1)&(o[...,3]!=255);o[z]=(6,6,14,150);bem(o,a,x,y)
    c=o[...,3]==255
    for k,al in ((5,34),(4,58),(3,92),(2,124),(1,150)):z=np.roll(c,k,0)&~c&(Y>3)&((np.roll(c,(k,1),(0,1))&np.roll(c,(k,-1),(0,1)))|(k<3));o[z&(o[...,3]<al)]=(6,6,14,al)
    d=((X-W/2)/(W/2-3))**2+((Y-8)/9.)**2;o[(o[...,3]==0)&(d<1)&(Y>-1)&((d<.62)|((X+Y)%2==0))]=(8,8,16,64);i=0;T=[]
    for x0,x1 in L:
        x=x0
        while x<x1:
            l=r.randint(11,23);T.append((int(np.clip(12+r.randint(-4,6),8,PE)),x,l,i));x+=l*(.45+.5*r.rand());i+=1
    for y,x,l,i in sorted(T):
        g=int(h*(.72+.5*r.rand()));c=capim(l,g,seed+40+i,p,dens,(3,g-1));k=np.minimum(np.arange(l),l-1-np.arange(l))/6.;c[:,r.rand(l)>k+.25]=0;q=(ruido(l,2,3,2,seed+70+i)[0]*3.2).astype(int);c[np.arange(g)[:,None]>=g-q[None]]=0;cola(o,c,x+MARGEM,HOR+y-g)
def balanca(a,u):
    """peça pendurada: a ponta de baixo anda u px"""
    h=a.shape[0];o=np.zeros_like(a)
    for j in range(h):o[j]=np.roll(a[j],int(round(u*(j/h)**1.6)),0)
    return o
def chaminha(o,x,y,q,r=1.,k='v'):
    """chama de vela em 6 quadros, na mesma paleta das chamas do jogo"""
    P=pal('8b1120 dd2410 ff7811 ffca24 fff18c fffddb') if k=='v' else pal('0f4a4e 1fae9c 3fe0d0 7cf5dc b4ffe8 f6fffc');f=q*TAU/Q;h=int(round((6.4+1.3*math.sin(f+x))*r))
    for j in range(h):
        z=j/h;u=round(1.0*math.sin(f*1.0-z*4+x)*z*r);v=max(0,int(round((2.1*r)*(1-z)*(.9+.1*math.sin(z*8+f)))));c=min(5,int((1-z)*4.2)+1)
        for i in range(-v,v+1):o[y-j+HOR,x+u+i+MARGEM]=(*P[max(0,c-(1 if abs(i)==v and v else 0))],255)
def subir(o,L,q,cores):
    """pontos que sobem (esporo, brasa, poeira). L=[(x,y de onde sai,altura,fase,abertura)]"""
    for i,(x,y,h,f,a) in enumerate(L):
        u=(q/Q+f)%1;X=int(round(x+a*math.sin(u*6.28+i)));Y=int(round(y-h*u));c=pal(cores[min(len(cores)-1,int(u*len(cores)))])[0]
        if u<.92:
            o[Y+HOR,X+MARGEM]=(*c,255)
            if u<.45 and i%2==0:o[Y+HOR,X+1+MARGEM]=(*c,255)
def acende_borda(o,v,cor_,f,esp=2):
    """a quina do vão pega a luz de dentro: um fio cheio e outro mais fraco por fora"""
    d=nd.distance_transform_edt(~v);c=pal(cor_)[0].astype(float)
    for a,b_,k in ((0,1,f),(1,1.5,f*.45)):z=(d>a)&(d<=b_)&(o[...,3]==255);o[z,:3]=np.clip(o[z,:3]*(1-k)+c*k,0,255).astype(np.uint8)
def boca_bosque():
    """tronco gigante oco, partido no alto, com raízes abertas: por dentro, raízes que descem até uma luz azul-esverdeada"""
    T=pal('1a1226 2b1c34 40283a 5a3742 754846 935f4c b07c5a cc9f70 e6c690');o=nova();X,Y=xy()
    for i,P in enumerate(([(50,-34,17),(34,-14,13),(20,-1,8),(9,6,4),(3,9,1.2)],[(100,-34,17),(116,-14,13),(130,-1,8),(141,6,4),(147,9,1.2)],[(56,-28,14),(44,-6,11),(33,7,6),(24,11,2)],[(95,-28,14),(107,-6,11),(118,7,6),(128,11,2)])):tubo(o,curva(MPE(P)),T,11+i,casca=.6)
    tubo(o,curva(MPE([(75,10,45),(75,-16,39),(74,-48,33),(73,-86,30),(71,-140,29)])),T,21,casca=.62)
    top=-104-20*np.abs(np.sin(X/8.5+.6))-12*ruido(CW,2,5,2,23)[0]*1.0+.10*np.abs(X-72);corta=(Y<top)&(np.abs(X-72)<60);o[corta]=0;m=o[...,3]>0;b=m&~np.roll(m,1,0)&(Y<-80);o[b,:3]=T[8];b=np.roll(b,1,0)&m;o[b,:3]=T[7]
    v=fm([(56,10),(50,-14),(52,-42),(61,-62),(74,-71),(88,-64),(98,-44),(100,-16),(95,10)],31,2.4,9);oco=v.copy();li=nd.binary_dilation(v,iterations=3)&~v&(o[...,3]>0);o[li,:3]=T[np.clip((5.4-.05*(X-75)+(ruido(CW,ALT,3,9,33)-.5)*4)[li].astype(int),2,8)];w=espessura(o,v,35,9,.20,.60)
    orelhas(o,[(x+MARGEM,y+HOR,l) for x,y,l in ((45,-60,16),(41,-46,12),(47,-34,10),(105,-52,15),(108,-38,11))]);musgo_em(o,37,P_MATO[1:],.36,(3,9),(np.abs(X-75)>8)|(Y<-74))
    for cx,cy,rx,ry,s in ((44,-112,22,13,1),(26,-104,15,10,2),(101,-114,20,12,3),(120,-106,14,9,4),(70,-120,14,8,5)):
        if s in (2,4):tubo(o,curva(MPE([(75+(cx-75)*.5,-92,4),(75+(cx-75)*.8,-101,2.6),(cx,cy+3,1.4)])),T,41+s)
    for cx,cy,rx,ry,s in ((44,-112,22,13,1),(26,-104,15,10,2),(101,-114,20,12,3),(120,-106,14,9,4),(70,-119,15,8,5)):folhagem(o,cx+MARGEM,cy+HOR,rx,ry,P_COPA[1:10],51+s)
    for x,dy,s in ((20,9,1.25),(8,10,.8),(33,11,.75),(122,10,1.35),(137,10,.9)):bem(o,cogumelo(s,'14506a 1f86a0 45c4c8 a8f8e0'),x,dy)
    sa=samambaia(40,22,3,P_MATO[1:]);bem(o,sa,44,12);bem(o,vira(sa),108,12);bem(o,rocha(silhueta(24,11,lambda u:math.sin(math.pi*u)**.5*.9,5,1,6),7,pal('1b2430 2b3742 3e4c52 566560 72816f 93a083'),9,.8,musgo=P_MATO[3:]),62,12)
    CV=[cipo(h,s,P_COPA[2:9],.5) for h,s in ((24,3),(16,5),(31,8),(19,11))];F=[]
    for q in range(Q):
        s=.5+.5*math.sin(q/Q*TAU);f=o.copy();tunel(f,w,75,2,4,'04060c','3fb8b0',.80+.20*s,61,T[:7],0,3.4);degraus(f,w,75,12,21,8,(5,4,3,2,2),T[1:],63,.92,.30,'3fc4b8',.7+.3*s);acende_borda(f,w,'2f9c98',.30+.10*s,1.6)
        for (x,y),a,k in zip(((60,-60),(68,-68),(86,-65),(94,-54)),CV,range(4)):cola(f,balanca(a,1.5*math.sin(q/Q*TAU+k*1.4)),x-4+MARGEM,y+HOR)
        subir(f,((70,-10,40,0,4),(80,-14,36,.35,5),(76,-6,46,.68,4),(22,-6,22,.2,3),(126,-8,24,.6,3)),q,('e0fff2','8ff0dc','45c4c8','1f86a0'))
        for x,y in ((20,-6),(122,-7),(137,0)): # o chapéu dos cogumelos respira
            if s>.6:z=(np.hypot(X-x,(Y-y)*1.2)<9)&(f[...,1]>150)&(f[...,2]>150);f[z,:3]=np.clip(f[z,:3]*1.0+18,0,255).astype(np.uint8)
        assenta(f,P_MATO[1:],pal('1b2430 2b3742 3e4c52 566560 72816f 93a083'),71,((-4,55),(95,152)),(57,95),13,1.8,6,P_MATO[3:]);F.append(f)
    return F,(52,-68,46,74),(75,-22,54,'#45c4c8')
def boca_cursed():
    """cripta tombada: frontão de pedra, porta arrombada e a escada que desce entre velas"""
    P=C.PED;K=C.CLA;o=nova();X,Y=xy();m=fm([(27,8),(27,-58),(75,-86),(123,-58),(123,8)],3,1.4,14,True);a=alvenaria(m,5,P,(9,13),(14,30),torto=1.6);o[m]=a[m];trinca(o,7,P,9)
    v,f_=arco(75,23,-32,-60,14,CW,ALT);aduelas(o,v,f_,K,9,9,11,.0,8)
    for s in (-1,1): # lajes do telhado, a da direita quebrada
        q=fm([(75,-102),(75,-88),(75+s*60,-49),(75+s*66,-58)],11+s,1.2,12,True);q&=~((X>112)&(Y<-60+ruido(CW,ALT,5,5,13)*0+(X-112)*.2)&(s>0)&(X+Y*.0>116+5*ruido(CW,ALT,4,7,15)));al=np.abs(X-75)*.665;d=Y-(-102+al);t=.66-.030*np.maximum(0,d)-.10*(s>0)+(fbm(CW,ALT,10,8,17+s,3)-.5)*.5;t=np.where(d<2.6,t+.22,t);t=np.where((np.abs(X-75).astype(int)%19)<1,t-.34,t);projeta(o,q,2,6,.5,3);o[q]=tinta(np.clip(t,.03,.99),K[1:],.18)[q];b=q&~nd.binary_erosion(q,iterations=1);o[b,:3]=K[0]
    bem(o,contorna(maior(peca('cross')[:18]),'0b0c1c'),75,-95);z=nova();nicho(z,75-10+MARGEM,-83+HOR,20,18,P,C.DEN,19);cola(o,z,0,0);cola(o,caveira(C.OSSO,0),75-6+MARGEM,-78+HOR)
    for x in (33,117):base(o,pilar(62,5,K,21+x,w=22),x+MARGEM,HOR+8)
    w=espessura(o,v,23,6,.26,.6);cola(o,teia(17,15,25,'8d98ba','3d4268'),53+MARGEM,-55+HOR,);pt=pal('120c14 251720 3d2830 5a3c3e 795650 98735e')
    def porta(w_,h_,s):
        yy,xx=np.mgrid[0:h_,0:w_].astype(float);t=.52+(ruido(w_,h_,3,30,s)-.5)*.5-.12*(xx/w_);t=np.where(xx.astype(int)%7==0,.08,t);p=vazio(w_,h_);p[...]=tinta(np.clip(t,.03,.99),pt,.15)
        for y in (int(h_*.18),int(h_*.66)):p[y:y+4,:,:3]=P[3];p[y,:,:3]=P[6];p[y+3,:,:3]=P[1];p[y+1,2::6,:3]=P[7]
        return p
    d=porta(26,52,31);pe=vazio(13,66) # folha esquerda, aberta para dentro
    for x in range(12):c=d[:,int(x*25/11)];k=int(round(x*.55));pe[4+k:56+k,x]=c
    M=w.copy();t=nova();cola(t,pe,53+MARGEM,-49+HOR);t[~M]=0;t[...,:3]=(t[...,:3]*.72).astype(np.uint8);PO=t
    cai=np.rot90(porta(24,46,33))[:, :];cx=vazio(cai.shape[1]+14,cai.shape[0]) # folha direita, caída no chão, deitada
    for y in range(cai.shape[0]):cx[y,int((cai.shape[0]-y)*.5):int((cai.shape[0]-y)*.5)+cai.shape[1]]=cai[y]
    cx=contorna(cx[::2],'0b0c1c');bem(o,cx,122,11)
    en=lambda a,b,s:rocha(silhueta(a,b,lambda u:math.sin(math.pi*min(1,max(0,u)))**.6*(.75+.25*math.sin(u*11+s)),s,2,7),s,K,10,.75,desce=.4);bem(o,en(40,15,5),20,10);bem(o,en(26,10,7),101,12)
    ve=peca('candles').copy();R,G,BB=[ve[...,i].astype(int) for i in range(3)];z=(R>215)&(BB<130)&(R-BB>90);ve[z]=0;hv,wv=ve.shape[:2]
    for x,dy in ((16,7),(134,2)):bem(o,ve,x,dy)
    bem(o,peca('skulls'),48,12);o[:,:]=np.where((nd.label(nd.binary_dilation(o[...,3]>0,iterations=1))[0]==np.bincount(nd.label(nd.binary_dilation(o[...,3]>0,iterations=1))[0].ravel())[1:].argmax()+1)[...,None],o,0);musgo_em(o,41,C.MUS,.55,(1,4));F=[]
    for q in range(Q):
        s=.5+.5*math.sin(q/Q*TAU);f=o.copy();tunel(f,w,75,2,4,'05060e','38c0c0',.76+.22*s,43,C.PED,15);degraus(f,w,75,12,22,8,(5,4,3,2,2),C.ESC,45,.92,.28,'3fd8cc',.66+.3*s);cola(f,PO,0,0);acende_borda(f,w,'2f8a98',.26+.10*s,1.5)
        for x,dy in ((16,7),(134,2)):
            for i,(u,y) in enumerate(((2,13),(8,8),(12,15),(17,11))):chaminha(f,x-wv//2+u,dy-hv+y-1,(q+i*2)%Q,.72)
        for x,y,r in ((16,-4,24),(134,-9,24)): # a vela esquenta a pedra
            d=np.hypot(X-x,(Y-y)*1.1)/r;k=np.floor((np.clip(1-d,0,1)*(.34+.10*s)+(bay(ALT,CW)-.5)*.10)*8)/8;z=(k>0)&(f[...,3]==255)&~w;f[z,:3]=np.clip(f[z,:3]*(1+k[z][:,None]*.4)+np.array([255,150,60])*k[z][:,None]*.30,0,255).astype(np.uint8)
        subir(f,((70,-10,34,.1,3),(82,-14,36,.55,4)),q,('dcfff4','7cf5dc','1fae9c'));assenta(f,pal('17142b 231a37 351d3f 4a2242 632a48 84344c a84452'),K,47,((-2,50),(100,152)),(54,98),11,1.4,11);F.append(f)
    return F,(53,-60,46,68),(76,-20,50,'#3fe0d0')
def en_(a_,b_,s):return rocha(silhueta(a_,b_,lambda u:.8+.15*math.sin(u*9+s) if .06<u<.94 else .3,s,1.2,6),s,A.MAR,10,.8,desce=.5)
def boca_altheon():
    """pórtico azul e ouro partido: metade do frontão caiu, a escada de mármore desce para uma luz dourada"""
    M=A.MAR;Z=A.AZ;U=A.OURO;R=pal('1d4a50 2c6266 3f7d7c 4f9490 5da79f 73bda8 95d9b0 c9f5bf');o=nova();X,Y=xy()
    m=fm([(26,6),(26,-78),(84,-78),(98,-70),(110,-74),(120,-54),(125,-36),(124,6)],3,4,10);m&=(X>27)|(Y>-76);a=alvenaria(m,5,Z,(17,24),(24,46),.1,1.4,0,.02);o[m]=a[m];b=m&~nd.binary_erosion(m,iterations=1);o[b,:3]=Z[0];b=m&(nd.distance_transform_edt(m)<3)&~b&(X>84);o[b,:3]=Z[6]
    v,f_=arco(75,23,-36,-64,14,CW,ALT);aduelas(o,v,f_,M,7,9,11,0,6,chave=U)
    for x,h,q in ((25,82,0),(45,82,0),(109,56,-1)):base(o,pilar(h,7,M,9+x,quebrado=q,canal=3,w=32,anel=0),x+MARGEM,HOR+4)
    # entablamento e o pedaço de frontão que sobrou
    e=fm([(9,-77),(9,-90),(90,-90),(97,-85),(92,-81),(94,-77)],11,1.4,7,True);t=.62-.004*(X-10)+.22*(Y<-88.5)-.26*(Y>-79)+(fbm(CW,ALT,16,6,13,2)-.5)*.4;fz=e&(Y>=-87)&(Y<-80);projeta(o,e,3,5,.5,3);o[e]=tinta(np.clip(t,.03,.99),M,.18)[e];t=.60+(fbm(CW,ALT,16,6,15,2)-.5)*.5-.05*(Y+87);g=np.abs((X%12)-6)+np.abs(Y+83.5)*1.4<4;t=np.where(g,t+.26,t-.04);o[fz]=tinta(np.clip(t,.05,.99),U,.15)[fz]
    fr=fm([(7,-89),(7,-94),(66,-115),(82,-110),(78,-103),(88,-98),(86,-89)],17,1.6,8,True);d=nd.distance_transform_edt(fr);t=.66-.004*X+.18*(d<2)-.1*(d>4)+(fbm(CW,ALT,12,8,19,2)-.5)*.4;o[fr]=tinta(np.clip(t,.03,.99),M,.18)[fr];ti=fr&(d>4.4);t=.40+(fbm(CW,ALT,12,9,21,2)-.5)*.5;o[ti]=tinta(np.clip(t,.05,.99),Z[1:6],.2)[ti];g=ti&(np.abs(X-58)/4.6+np.abs(Y+98)/6.6<1);o[g]=tinta(np.clip(.75-.09*(X-58),.05,.99),A.GEMA[2:],.1)[g]
    for s in (-1,1):g=ti&(np.abs(Y+98+(X-58)*s*.12+1)<3.2-np.abs(X-58-s*11)*.18)&(np.abs(X-58-s*11)<8);o[g]=tinta(np.clip(.72-.06*(Y+98),.05,.99),U[1:],.15)[g]
    for D_ in (e|fr,):b=nd.binary_dilation(D_)&~D_&(Y<-72);o[b&(o[...,3]==0)]=(*M[0],255)
    for i,(x0,x1,y) in enumerate(((10,140,2),(4,146,7))): # soco de mármore
        q=(X>=x0+2*ruido(CW,ALT,3,3,23)[:, :]*1)&(X<x1)&(Y>=y)&(Y<y+5)&(np.abs(X-75)>21);t=.66-.002*X+.22*(Y<y+1)-.24*(Y>y+3)-.3*((X.astype(int)+i*13)%27<1)+(fbm(CW,ALT,9,5,25+i,2)-.5)*.4;o[q]=tinta(np.clip(t,.03,.99),M,.18)[q];b=nd.binary_dilation(q)&~q&(Y>0)&(np.abs(X-75)>22);o[b&(o[...,3]==0)]=(*M[0],255)
    w=espessura(o,v,27,6,.34,.68);bem(o,en_(26,16,9),126,3);bem(o,A.coluna_caida(44,8,29),124,11);bem(o,A.cristais(26,24,31),14,10);bem(o,A.cristais(20,20,33),139,6);en=lambda a_,b_,s:rocha(silhueta(a_,b_,lambda u:.8+.15*math.sin(u*9+s) if .06<u<.94 else .3,s,1.2,6),s,M,10,.8,desce=.5);bem(o,en(20,10,5),98,11);bem(o,en(14,8,6),88,12);bem(o,en(12,7,8),40,12);musgo_em(o,35,R[2:],.44,(2,8));F=[]
    for q in range(Q):
        s=.5+.5*math.sin(q/Q*TAU);f=o.copy();tunel(f,w,75,2,4,'0c0c18','f8b038',.84+.16*s,37,pal('1a1420 3a2a2c 6a4e40 9a7852 c8a468 ecd08c'),15);degraus(f,w,75,12,22,8,(5,4,3,2,2),M,39,.90,.40,'ffd27a',.8+.2*s);acende_borda(f,w,'ffcf74',.42+.12*s,2)
        for i,(x,y) in enumerate(((30,-83),(58,-83),(82,-84),(75,-67),(56,-98))): # brilho que corre no ouro
            if (q+i*2)%Q==0:
                for dx,dy in ((0,0),(1,0),(-1,0),(0,1),(0,-1),(2,0),(-2,0),(0,2),(0,-2)):
                    if f[y+dy+HOR,x+dx+MARGEM,3]==255:f[y+dy+HOR,x+dx+MARGEM,:3]=U[6] if abs(dx)+abs(dy)<2 else U[5]
        subir(f,((68,-8,44,0,4),(80,-12,40,.4,4),(74,-4,50,.7,5)),q,('fffbd8','ffe88c','c08c2c'));assenta(f,R[:7],M,41,((-4,60),(92,154)),(58,93),15,2.3,9,R[2:]);F.append(f)
    return F,(53,-64,46,72),(75,-22,56,'#ffcf74')
def boca_nerethis():
    """boca de gruta que pinga: rocha malva, estalactites, fios de água na beira e a luz ciana funda"""
    R=N.ROC;o=nova();X,Y=xy();m=fm(baixa([(4,13),(5,-6),(12,-40),(34,-84),(58,-106),(84,-111),(108,-97),(130,-62),(143,-20),(147,13)]),3,5,15)&(Y<11+(ruido(CW,2,9,2,4)[0]-.5)*5);a=rocha(m,5,R,21,.8,volume=.8,desce=.35,musgo=N.LIMO[2:]);o[m]=a[m]
    fi=m&(ruido(CW,ALT,3,60,7)>.80)&(ruido(CW,ALT,4,7,9)>.35);o[fi,:3]=np.clip(o[fi,:3]*.7+pal('4aa8b0')[0]*.32,0,255).astype(np.uint8)
    v=fm(baixa([(47,12),(42,-18),(48,-46),(62,-63),(78,-67),(94,-60),(106,-42),(110,-16),(104,12)],.94),11,3.4,11)&(Y<12);w=espessura(o,v,13,11,.22,.58);topo=[(x,int(np.where(w[:,x+MARGEM])[0][0])-HOR) for x in range(46,108) if w[:,x+MARGEM].any()]
    es=nova();r=random.Random(5)
    for x,y in topo[3:-3:7]:l=r.randrange(8,21);tubo(es,MPE([(x,y-5,r.uniform(3,4.6)),(x+r.uniform(-.6,.6),y+l*.5,r.uniform(1.6,2.4)),(x,y+l,.6)]),R,x,casca=.5)
    for a_,b_,s,x,dy in ((44,40,5,8,11),(34,26,7,140,11),(26,18,9,34,12),(24,16,11,116,12)):bem(o,estalagmite_(a_,b_,s),x,dy)
    bem(o,estalagmite_(20,24,15),126,12);bem(o,estalagmite_(14,15,17),104,12);AG=[queda(l,h,17+l,N.ESP,Q,topo=1,larga=1.2,fios=(1.5,14),espuma=.55) for l,h in ((5,54),(3,58),(7,48))];F=[]
    for q in range(Q):
        s=.5+.5*math.sin(q/Q*TAU);f=o.copy();tunel(f,w,77,2,4,'050a12','3cc0cc',.80+.18*s,19,R[:7],0,4.);degraus(f,w,77,9,24,9,(4,3,3,2,2),N.LAJE,21,.86,.34,'5fd8e0',.8+.2*s);acende_borda(f,w,'4cc0cc',.40+.12*s,2)
        po=w&(((X-77)/29.)**2+((Y-10)/4.2)**2<1);t=.45+.3*np.sin(X/5.+q/Q*TAU+Y)+(fbm(CW,ALT,12,2.4,23,2)-.5)*.5;f[po]=tinta(np.clip(t,.03,.99),pal('0b2433 14506a 2a8c9c 5fc4c8 b4eee6'),.2)[po]
        for g,(x,y) in zip(AG,((58,8),(98,8),(84,9))):
            wq=g.shape[1]//Q;z=nova();bem(z,g[:,q*wq:(q+1)*wq],x,y);k=(z[...,3]>0)&w;f[k]=z[k]
        cola(f,es,0,0)
        for i,(x,y) in enumerate(((52,-40),(70,-46),(90,-44),(104,-26))): # gota que cresce na ponta e cai
            u=(q/Q+i*.27)%1;yy=y+(0 if u<.3 else int(52*((u-.3)/.7)**2))
            if yy<8:f[yy+HOR:yy+HOR+(1 if u<.3 else 3),x+MARGEM]=(*pal('c8f4ee')[0],255)
        subir(f,((72,-6,30,.2,4),(86,-10,34,.6,4)),q,('bcf2e8','40a4ae','1f7c8a'));assenta(f,pal('0e141d 1b2932 2e484c 3f5f5d 5a7f76 86a796'),R,25,((-2,48),(103,152)),(52,102),11,1.4,12,N.LIMO[2:]);F.append(f)
    return F,(48,-62,58,70),(77,-20,58,'#4cc8d4')
def estalagmite_(a,b,s):return N.estalagmite(a,b,s,N.ROC)
def boca_vorgath():
    """garganta de rocha preta com dentes de pedra e brasa no fundo"""
    R=V.ROC;K=V.CRO;o=nova();X,Y=xy()
    pt=[(3,13),(5,-10),(10,-42),(17,-30),(25,-78),(33,-66),(43,-96),(54,-84),(66,-113),(80,-94),(93,-105),(104,-78),(114,-88),(123,-54),(132,-62),(142,-20),(147,13)];m=quebra(poligono(CW,ALT,MPE(baixa(pt,.915))),3,3.4,9)&(Y<11+(ruido(CW,2,9,2,4)[0]-.5)*5);a=rocha(m,5,R,17,1.15,volume=.8,desce=.35,musgo=K[2:7]);o[m]=a[m]
    v=fm(baixa([(42,12),(35,-14),(42,-42),(58,-58),(76,-62),(94,-56),(109,-40),(116,-14),(109,12)],.94),11,3.2,10)&(Y<12);w=espessura(o,v,13,11,.26,.60);de=nova();r=random.Random(7);D=pal('140b0c 2e1a1a 553230 84544a b5836c dcb494 f6dcc0')
    for x,l,g in ((47,15,4.2),(56,22,5.0),(67,17,4.4),(77,25,5.4),(87,18,4.6),(97,22,5.0),(106,13,4.0)):y=[int(np.where(w[:,x+MARGEM])[0][0])-HOR][0];tubo(de,curva(MPE([(x,y-6,g),(x+(75-x)*.03,y+l*.45,g*.66),(x+(75-x)*.08,y+l,.6)])),D,x,casca=.4)
    for x,l,g in ((41,17,4.6),(50,12,4.0),(103,13,4.0),(111,18,4.6)):tubo(de,curva(MPE([(x,13,g),(x+(75-x)*.05,12-l*.5,g*.7),(x+(75-x)*.10,12-l,.6)])),D,x+9,casca=.4)
    br=nova();r=random.Random(9)
    for x,y,c,a_ in ((20,-38,30,1.2),(30,-58,26,1.9),(124,-32,28,2.0),(116,-61,22,1.2),(60,-73,22,.6),(94,-71,24,2.4)): # veios de brasa na rocha
        for i in range(c):
            a_+=(r.random()-.5)*.7;x+=math.cos(a_)*.9;y+=math.sin(a_)*.9;g=1-abs(i/c-.5)*2;XX=int(x)+MARGEM;YY=int(y)+HOR
            if o[YY,XX,3] and not v[YY,XX]:br[YY,XX]=(*V.LAV[int(2+3.6*g)],255)
    mo=lambda a_,b_,s:rocha(silhueta(a_,b_,lambda u:math.sin(math.pi*min(1,max(0,u)))**.6*(.75+.25*math.sin(u*11+s)),s,2,8),s,R,10,.8,musgo=K[2:7]);bem(o,mo(46,18,5),12,12);bem(o,mo(38,15,7),140,12);bem(o,peca('dead_Bones_shadow1_2'),30,13);bem(o,peca('dead_Bones_shadow1_1'),124,13);F=[]
    for q in range(Q):
        s=.5+.5*math.sin(q/Q*TAU);f=o.copy();tunel(f,w,75,2,4,'0c0406','ff7a1c',.84+.18*s,19,R[:7],0,4.);degraus(f,w,75,11,29,10,(5,4,3,2,2),V.LAJE,21,.80,.34,'ff7a1c',.85+.15*s);acende_borda(f,w,'ff7a26',.50+.14*s,2.2);cola(f,br,0,0)
        if s>.5:z=br[...,3]>0;f[z,:3]=np.clip(f[z,:3]*1.0+np.array([20,34,10]),0,255).astype(np.uint8)
        cola(f,de,0,0);z=(de[...,3]>0)&(Y>-52);k=np.clip((Y+52)/60.,0,1)*(.30+.10*s);k=np.floor((k+(bay(ALT,CW)-.5)*.12)*8)/8;f[z,:3]=np.clip(f[z,:3]*(1-k[z][:,None]*.4)+np.array([255,110,30])*k[z][:,None]*.42,0,255).astype(np.uint8)
        subir(f,((62,-4,58,0,5),(74,-8,64,.22,6),(86,-4,56,.45,5),(70,-10,70,.62,7),(92,-6,60,.82,5)),q,('fff6b4','ffdc62','ff7a18','b02a0a'));assenta(f,pal('17090c 2b0e12 45121a 6e1b1c 8f2420 b23a22'),R,25,((-2,42),(108,152)),(45,105),10,1.2,12,K[2:7]);F.append(f)
    return F,(42,-52,66,60),(75,-18,62,'#ff7a26')
def bau():
    """o cofre das Galerias do Esgoto (as mesmas madeiras e ferragens), refeito de frente em 1 px, fechado e aberto com ouro aceso"""
    P=pal('210f13 47221c 7d3620 95401c b8602c da8724');O_=pal('5a3410 b66d2c f4b334 ffd968 fff4b8');W_,H_=44,36;L=[]
    def madeira(o,x0,y0,x1,y1,s,k=0.):
        h=y1-y0;w=x1-x0;yy,xx=np.mgrid[0:h,0:w].astype(float);t=.56-.20*yy/h+(ruido(w,h,12,1.6,s)-.5)*.36+k;t=np.where(yy.astype(int)%6==5,.12,t);o[y0:y1,x0:x1]=tinta(np.clip(t,.04,.99),P[1:],.12)
    def ferro(o,x0,y0,x1,y1):
        o[y0:y1,x0:x1,:3]=O_[2];o[y0:y1,x0:x1,3]=255;o[y0:y1,x0,:3]=O_[3];o[y0,x0:x1,:3]=O_[4];o[y1-1,x0:x1,:3]=O_[1];o[y0:y1,x1-1,:3]=O_[1]
        for y in range(y0+2,y1-2,5):o[y,(x0+x1)//2,:3]=O_[0]
    # fechado
    o=vazio(W_,H_);madeira(o,3,18,41,34,3);yy,xx=np.mgrid[0:H_,0:W_].astype(float);tp=(yy>=17-12*np.sqrt(np.clip(1-((xx-21.5)/19.6)**4,0,1)))&(yy<18)&(xx>=2)&(xx<42);t=.78-.045*(yy-5)+(ruido(W_,H_,13,1.8,5)-.5)*.34;o[tp]=tinta(np.clip(t,.06,.99),P[1:],.12)[tp]
    for x0 in (6,33):ferro(o,x0,19,x0+5,34);z=tp&(xx>=x0)&(xx<x0+5);o[z,:3]=O_[2];o[z&(xx==x0),:3]=O_[3];o[z&(xx==x0+4),:3]=O_[1]
    o[17:19,2:42,:3]=O_[1];o[17,2:42,:3]=O_[3];o[17:19,2:42,3]=255;ferro(o,3,31,41,34);ferro(o,17,14,27,25);o[18:22,21:23,:3]=P[0];o[17:20,20:24,:3]=P[0];L.append(contorna(o,'160a0c')[1:-1,1:-1])
    # aberto: a tampa para trás, o ouro aceso e o clarão
    o=vazio(W_,H_);
    tm=(yy>=2)&(yy<14)&(xx>=3+(14-yy)*.12)&(xx<41-(14-yy)*.12);t=.34-.02*(yy-2)+(ruido(W_,H_,13,1.8,7)-.5)*.3;o[tm]=tinta(np.clip(t,.04,.99),P[:5],.12)[tm]
    for x0 in (6,33):z=tm&(xx>=x0)&(xx<x0+5);o[z,:3]=O_[1];o[z&(xx==x0),:3]=O_[2]
    z=tm&(yy<4);o[z,:3]=O_[2];o[z&(yy<3),:3]=O_[3];madeira(o,3,18,41,34,3,.04);o[14:18,4:40,:3]=P[0];o[14:18,4:40,3]=255;r=random.Random(5)
    for i in range(46): # moedas
        x=r.randrange(5,37);y=int(17-5.2*math.sin(math.pi*(x-3)/38)*r.random()**.6);c=r.choice((2,3,3,4));o[y:y+2,x:x+3]=(*O_[c],255);o[y,x:x+2]=(*O_[min(4,c+1)],255)
    for x,y,c in ((12,12,'78dcf0'),(29,11,'ff7a8a'),(22,10,'a8f08a')):o[y:y+3,x:x+3]=(*pal(c)[0],255);o[y,x]=(255,255,255,255);o[y+2,x+2,:3]=(pal(c)[0]*.6).astype(np.uint8)
    for x0 in (6,33):ferro(o,x0,19,x0+5,34)
    o[17:19,2:42,:3]=O_[1];o[17,2:42,:3]=O_[4];o[17:19,2:42,3]=255;ferro(o,3,31,41,34);ferro(o,18,19,26,25);o[20:23,21:23,:3]=P[0]
    for x,y in ((9,6),(36,3),(21,2),(30,7)): # estrelas
        o[y,x-1:x+2]=(*O_[4],255);o[y-1:y+2,x]=(*O_[4],255);o[y,x]=(255,255,255,255)
    m=o[...,3]==255;q=contorna(np.where(m[...,None],o,0).astype(np.uint8),'160a0c')[1:-1,1:-1];z=q[...,3]==0;q[z]=o[z];L.append(q);return L
# O jogo põe a última linha PE px abaixo do horizonte e mostra 116 px acima dele em tela deitada: saem 10 linhas do miolo reto (vão ou tronco), para o alto caber.
TIRA=dict(bosque=((-86,5),(-27,5)),cursed=((-30,10),),altheon=((-30,10),),nerethis=(),vorgath=())
BOCAS=dict(bosque=boca_bosque,cursed=boca_cursed,altheon=boca_altheon,nerethis=boca_nerethis,vorgath=boca_vorgath)
def com_sombra(a):
    H,W=a.shape[:2];o=np.zeros_like(a);o[:-1]=a[1:];yy,xx=np.mgrid[0:H,0:W];z=(o[...,3]==0)&(yy>=H-3)&(np.abs(xx-W/2+.5)<W/2-1-(yy-H+3)*1.5);o[z]=(8,6,12,120);return o
def grava(so=()):
    arq=WEB+'/lateral-arte-entradas.js';d={}
    try:t=open(arq,encoding='utf8').read();d=json.loads(t[t.index('{'):t.rindex('}')+1])
    except Exception:pass
    for k,f in BOCAS.items():
        if so and k not in so:continue
        F,b,l=f();T=[(y+H-PE,q) for y,q in TIRA[k]];va=H-135-sum(q for _,q in T);r=lambda v:v+H-PE-va-sum(min(q,max(0,v+H-PE-t)) for t,q in T);L=[] # va: linhas vazias do alto
        for q in F:
            q=apara_(q)
            for t,n in sorted(T,reverse=True):q=encurta(q,t,t+n)
            assert not q[:va,:,3].any();L.append(q[va:])
        a=np.concatenate(L,1);op=a[...,3]==255;c=indexa(a,72);a[op]=c[op];d[k]=dict(src=uri(a),w=W,h=L[0].shape[0],n=Q,pe=PE,boca=[b[0],r(b[1]),b[2],r(b[1]+b[3])-r(b[1])],luz=[l[0],r(l[1]),l[2],l[3]]);grava_png(a,k)
    if not so or 'bau' in so:L=[com_sombra(q) for q in bau()];a=np.concatenate(L,1);d['bau']=dict(src=uri(a),w=L[0].shape[1],h=L[0].shape[0],n=2,pe=2);grava_png(a,'bau')
    open(arq,'w',encoding='utf8').write('// Bocas de dungeon para os mapas de cima e o baú do Covil, desenhadas com a rocha, a cantaria e as plantas dos próprios mapas.\\n// Gerado por arte/lateral/dungeon.py entradas. Não editar à mão. n quadros lado a lado; pe = linhas que ficam abaixo do horizonte; boca e luz em px dentro do quadro.\\nconst LATERAL_ENTRADAS='.replace('\\n','\n')+json.dumps({k:d[k] for k in (*BOCAS,'bau') if k in d},separators=(',',':'))+';\n');print(os.path.basename(arq),os.path.getsize(arq)//1024,'KB',{k:len(v['src'])//1024 for k,v in d.items()})
def grava_png(a,k):
    p='/home/claude/work/dungeon/'
    if os.path.isdir(p):pil(a).save(p+'e-'+k+'.png')
