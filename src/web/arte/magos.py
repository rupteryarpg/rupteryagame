"""Efeitos do Pyromancer e do Arcanista, desenhados por código para Rupterya. Arte original.
Cada classe tem um jeito próprio de desenhar:
  Pyromancer  campo de ruído que sobe e se desmancha, em faixas de cor quente. Nada simétrico.
  Arcanista   polígonos facetados de borda dura, vazio estrelado e runas. Nada arredondado.
Uso: python3 magos.py  → grava ../magos-art.js e mostra as folhas em /tmp/magos-*.png
"""
import numpy as np,math,io,base64,json,sys
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,binary_dilation
S,C,pi=math.sin,math.cos,math.pi
def hsh(*a):
    v=S(sum(x*k for x,k in zip(a,(127.1,311.7,74.7,19.3)))+3.1)*43758.5453;return v-math.floor(v)
def clamp(v,a=0.,b=1.):return max(a,min(b,v))
def sai(t):t=clamp(t);return 1-(1-t)**3
def entra(t):t=clamp(t);return t*t*t
def hexa(h):return tuple(int(h[i:i+2],16) for i in(0,2,4))
# ───────────── ruído ─────────────
_G=np.random.default_rng(7).random((64,64))
def ruido(x,y):
    x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=x-x0;fy=y-y0;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
    g=lambda i,j:_G[j%64,i%64]
    return (g(x0,y0)*(1-fx)+g(x0+1,y0)*fx)*(1-fy)+(g(x0,y0+1)*(1-fx)+g(x0+1,y0+1)*fx)*fy
def fbm(x,y):return ruido(x,y)*.55+ruido(x*2.1+9,y*2.1+4)*.3+ruido(x*4.3+3,y*4.3+17)*.15
def grade(w,h,ax,ay):
    yy,xx=np.mgrid[0:h,0:w];return (xx-ax).astype(float),(yy-ay).astype(float)
# ───────────── pintura: rampas longas com pontilhado ordenado ─────────────
BAYER=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16
def trama(h,w,dx=0,dy=0):return np.tile(BAYER,(h//4+2,w//4+2))[dy%4:dy%4+h,dx%4:dx%4+w]
def rampa(t):return np.array([hexa(c) for c in t.split()],float)
R_FOGO=rampa('1c0710 3b0b16 651118 8f1b18 b92d15 de4513 f5641a ff8622 ffa730 ffc748 ffe277 fff3b4 ffffff')
R_FUMO=rampa('120c15 1e1520 2b1f2c 3a2b39 4c3a47 614c56 7a636a 957c7e')
R_ARC=rampa('0a0618 160c34 271356 3c1d7e 5529a8 7139d2 8f55f0 ae7dff cba6ff e6d0ff fbf4ff ffffff')
R_CIANO=rampa('041420 07283d 0c4463 13688f 1d92bd 35bfe4 74e2fb b2f4ff e2fdff ffffff')
R_ROSA=rampa('1b0626 3a0c4c 651675 97249b c63fc0 ea6ee0 ffa3f0 ffd3fa ffffff')
def tonalizar(v,R,w,h,forca=.95,ox=0,oy=0):
    """valor 0..1 → cor da rampa; a trama troca de tom aos poucos, como sombreado feito à mão"""
    n=len(R)-1;k=np.floor(np.clip(v,0,1)*n+.5+(trama(h,w,ox,oy)-.5)*forca).astype(int);return R[np.clip(k,0,n)]
def halo(rgb,a,luz,cor,sig,ganho,teto,w,h):
    """brilho em degraus pontilhados em volta do que emite luz"""
    g=np.clip(gaussian_filter(luz,sig)*ganho,0,teto);n=6;g=np.floor(g/teto*n+trama(h,w)*.9)/n*teto;g=np.where(a>0,0,np.clip(g,0,teto))
    rgb[a<=0]=hexa(cor);return np.maximum(a,g)
# ───────────── PYROMANCER ─────────────
FOGO,FUMO='fogo','fumo'
class Tela:
    def __init__(s,w,h,ax,ay):s.w,s.h,s.ax,s.ay=w,h,ax,ay;s.X,s.Y=grade(w,h,ax,ay);s.o=np.zeros((h,w,4));s.luz=np.zeros((h,w));s.fumo=np.zeros((h,w),bool);s.Fu=np.zeros((h,w))
    def faixa(s,I,pal,al=1.):
        if pal==FUMO:
            # relevo: a fumaça recebe luz de cima e guarda sombra embaixo
            rel=np.clip((gaussian_filter(I,1.2)-np.roll(gaussian_filter(I,1.2),-3,axis=0))*1.6,-.35,.35);m=I>=.30
            v=.10+np.clip((I-.30)/.75,0,1)*.62+rel;s.o[m,:3]=tonalizar(v,R_FUMO,s.w,s.h)[m];falha=(I<.42)&(trama(s.h,s.w)>np.clip((I-.30)/.12,0,1)*.9+.1)
            s.o[m,3]=np.maximum(s.o[m,3],.86*al);s.o[m&falha,3]=0;s.fumo|=m&~falha;s.Fu=np.where(m,v,s.Fu);return
        m=I>=.16;v=np.clip((I-.16)/1.22,0,1)**.92;s.o[m,:3]=tonalizar(v,R_FOGO,s.w,s.h)[m];s.o[m,3]=al;s.fumo&=~m;s.luz=np.where(m,np.maximum(s.luz*.4,np.clip((I-.30)*1.1,0,1)),s.luz)
    def ponto(s,x,y,cor,a=1.,luz=0.):
        u,v=int(round(x))+s.ax,int(round(y))+s.ay
        if 0<=u<s.w and 0<=v<s.h:s.o[v,u]=(*hexa(cor),a);s.luz[v,u]=max(s.luz[v,u],luz);s.fumo[v,u]=False
    def brasa(s,x,y,t,g=1):
        """fagulha que esfria: t 0 nasce, 1 apaga"""
        if not 0<=t<1:return
        c=('ffffff','fff3b4','ffe277','ffc748','ff8622','de4513','8f1b18','3b0b16')[min(7,int(t*8))];s.ponto(x,y,c,1,1.6*(1-t))
        if g>1 and t<.6:s.ponto(x+1,y,c,1,1.2*(1-t));s.ponto(x,y+1,('ffe277','ffc748','ff8622','de4513')[min(3,int(t*6))],1,.8)
    def fim(s):
        rgb=s.o[...,:3];a=s.o[...,3].copy()
        # o fogo acende a fumaça vizinha por baixo
        if s.fumo.any():
            q=np.clip(gaussian_filter(s.luz,5)*2.6,0,1);k=np.floor(q*4+trama(s.h,s.w)*.9)/4;k=np.clip(k,0,1)*.80;m=s.fumo
            quente=tonalizar(np.clip(s.Fu*.55+q*.35,0,1),R_FOGO,s.w,s.h);rgb[m]=(rgb*(1-k[...,None])+quente*k[...,None])[m]
        a=halo(rgb,a,s.luz,'ff5a14',4.2,1.15,.40,s.w,s.h)
        o=np.dstack([rgb,np.clip(a,0,1)*255]);return Image.fromarray(np.clip(o+.5,0,255).astype(np.uint8),'RGBA')
def lingua(X,Y,x0,y0,alt,larg,t,seed,vento=0.):
    """chama que sobe de (x0,y0): base larga, ponta que chicoteia"""
    v=(y0-Y)/max(alt,1);sway=np.clip(v,0,1.2)**1.5*(larg*.9*np.sin(t*2*pi+v*4+seed*2.1)+vento*alt)
    u=(X-x0-sway)/np.maximum(larg*(1-np.clip(v,0,1)**1.35)*(1.0+.25*np.sin(v*7+seed)),.6)
    I=1.30*(1-np.abs(u)**1.7)*np.clip(1-np.clip(v,0,1.4)**1.5*.80,0,1)-np.clip(.12-v,0,1)*4.2
    return np.where((v>-.14)&(v<1.08)&(np.abs(u)<1.4),I,-1.)
def p_brasa():        # ataque básico: labareda curta
    fr=[];N=6;W,H,ax,ay=52,26,38,13
    for f in range(N):
        T=Tela(W,H,ax,ay);X,Y=T.X,T.Y;t=f/N
        u=-X/30.;wd=7.2*np.clip(1-np.clip(u,0,1),0,1)**.7
        n=fbm(X*.16+t*6.0,Y*.20+3);bal=np.clip(u,0,1)*3.5*np.sin(X*.22+t*2*pi)
        I=1.25-np.hypot(np.where(X>0,X/9.,X/34.),(Y-bal)/np.maximum(wd,.8))*1.05+(n-.5)*1.0*np.clip(u*1.6+.25,0,1.2)
        I=np.where(X>9,-1,I);T.faixa(I,FOGO)
        for k in range(5):
            q=(t+hsh(k,2))%1;T.brasa(-12-26*q,(hsh(k,3)-.5)*15,.15+q*.85)
        fr.append(T.fim())
    return fr,(W,H,ax,ay,60)
def p_cometa():       # Q: bola pesada, cauda que rasga em fiapos
    fr=[];N=8;W,H,ax,ay=116,60,86,30
    for f in range(N):
        T=Tela(W,H,ax,ay);X,Y=T.X,T.Y;t=f/N;per=lambda a:(a+t)%1
        u=np.clip((-X)/80.,0,1.2);n=ruido(X*.10+t*64*.25,Y*.16+5)*.6+ruido(X*.21+t*64*.5,Y*.30+31)*.4
        F=fbm(X*.07+t*16,Y*.11+20)*1.25-np.abs(Y-5*np.sin(X*.07))/24-.30*np.abs(u-.62)*2.2;T.faixa(np.where(X<-14,F,-1),FUMO,.7)
        I=np.full(X.shape,-1.)
        for k,(y0,amp,comp,l) in enumerate(((0,3.5,1.,11.),(-8,4.5,.72,6.2),(8,4.,.80,6.8),(-3,6.,.92,5.),(4,5.5,.60,5.4))):
            q=u/comp;eixo=y0*(1-q*.35)+amp*np.sin(X*.085+t*2*pi+k*1.7)*q
            I=np.maximum(I,1.34-np.abs(Y-eixo)/(l*np.clip(1-q,0,1)**.8+.35)-q*.62)
        I=I-.9*np.clip((X-4)/8,0,2)+(n-.5)*(.35+1.05*u)
        a=np.arctan2(Y,X);onda=(ruido(a*2.2+9+3*C(2*pi*t),a*0+3*S(2*pi*t)+20)-.5)
        B=1.78-np.hypot((X-1)/1.05,Y)/(16.5+5*onda)*1.60
        # manchas frias que correm na superfície, mais fortes na borda
        B-=.75*np.clip(ruido(X*.19+3*S(2*pi*t)+30,Y*.19+3*C(2*pi*t)+7)-.55,0,1)*np.clip(np.hypot(X-4,Y+4)/9,0,1.6)
        I=np.maximum(I,B);T.faixa(I,FOGO)
        for k in range(10):
            q=(t+hsh(k,5))%1;T.brasa(-8-70*q,(hsh(k,6)-.5)*(22+20*q),q*.95,2 if k%3==0 else 1)
        fr.append(T.fim())
    return fr,(W,H,ax,ay,55)
def p_explosao():     # impacto: estouro torto que vira fumaça
    fr=[];N=17;W,H,ax,ay=136,132,68,84
    lob=[(0,-4,1.),(-18,-2,.72),(17,-9,.82),(-8,-24,.84),(13,-30,.64),(-23,-20,.50),(27,-22,.46),(5,9,.54),(-14,9,.42)]
    for f in range(N):
        T=Tela(W,H,ax,ay);X,Y=T.X,T.Y;t=f/(N-1);g=sai(t*2.7);frio=clamp((t-.12)/.46);sob=30*t*t
        A=np.arctan2(Y+6,X);R=np.hypot(X,Y+6)
        if f>=3:
            F=np.full(X.shape,-1.)
            for k,(x,y,q) in enumerate(lob):
                rr=(21+15*t)*q*g;F=np.maximum(F,1.12-np.hypot(X-x*1.25*g,Y-y*1.3*g+sob*1.5)/max(rr,1)*.9)
            F+=(fbm(X*.085,Y*.085+t*4)-.5)*1.25-clamp((t-.60)/.40)**1.4*1.25;T.faixa(F,FUMO)
        I=np.full(X.shape,-1.)
        if f<3:                                           # clarão em pontas desiguais
            pontas=np.clip(ruido(A*3.3+40,A*0+f*3.1)*ruido(A*7.4+11,A*0+f)*1.9,0,1)**2.1*3.4
            I=1.9-R/(np.minimum((9+8*f)*(.62+pontas),30))
        if f>=1:
            J=np.full(X.shape,-1.)
            for k,(x,y,q) in enumerate(lob):
                rr=24*q*g;J=np.maximum(J,1.70-np.hypot(X-x*g,(Y-y*g+sob)*1.04)/max(rr,1)*1.15)
            det=fbm(X*.11+3,Y*.11+t*6)-.5;fio=np.abs(fbm(X*.075+50,Y*.075+t*5)-.5)*2
            J+=det*(.55+.9*frio)-frio*1.05-clamp((t-.5)/.3)*.9-frio*np.clip(fio*2.6-.35,0,1.3);I=np.maximum(I,J)
        T.faixa(I,FOGO)
        for k in range(8):                                # línguas atiradas para fora, cada uma de um tamanho
            a=-pi/2+(k-3.5)*.46+hsh(k,9)*.4;d=sai(t*1.9)*(34+30*hsh(k,8));q=clamp(t*1.6-.05)
            if 0<q<.95:
                for i in range(int(15*(1-q))+2):
                    x,y=C(a)*(d-i*1.5),S(a)*(d-i*1.5)+26*q*q-4;T.brasa(x,y,clamp(q*.7+i*.035),2)
        for k in range(24):
            a=hsh(k,1)*2*pi;d=(18+54*hsh(k,2))*sai(t*1.4);q=t*1.1+hsh(k,3)*.15
            T.brasa(C(a)*d,S(a)*d*.8-8-34*t*hsh(k,4)+12*t*t,q,2 if k%4==0 else 1)
        fr.append(T.fim())
    return fr,(W,H,ax,ay,55)
def p_sopro():        # R: baforada em leque, presa à mão
    fr=[];N=18;W,H,ax,ay=212,188,14,94
    for f in range(N):
        T=Tela(W,H,ax,ay);X,Y=T.X,T.Y;t=f/(N-1)
        L=178*sai((f+1)/7.);ini=178*entra((t-.45)/.50)
        u=np.clip(X/178.,0,1.1);meia=7+74*u**1.05;v=Y/meia
        nn=fbm(X*.045-t*9,Y*.055+8);fil=fbm(X*.018-t*5,Y*.13+2)
        corpo=1.40-np.abs(v)**2.2*.95-(u**1.4)*.50+(nn-.5)*(.85+1.1*u)+(fil-.5)*1.15
        ponta=np.clip((L-X)/(20+24*u),-1,1);base=np.clip((X-ini)/(26),-1,1)
        I=corpo-np.where(ponta<1,(1-ponta)*.95,0)-np.where(base<1,(1-base)*.9,0)
        I=np.where(X<-3,-1,I)
        if f>=5:
            F=.95-np.abs(v)*.85+(fbm(X*.04-t*3,Y*.05+t*4+30)-.5)*1.4-np.abs(X-(ini*.5+L*.62))/95-clamp((t-.7)/.3)*.9
            T.faixa(np.where(X>30,F-.12,-1),FUMO,.75)
        T.faixa(I,FOGO)
        for k in range(26):
            q=(t*1.7-hsh(k,1)*.75)
            if 0<q<1:
                d=30+165*sai(q);a=(hsh(k,2)-.5)*1.15;T.brasa(d*C(a),d*S(a)-10*q,q,2 if k%3==0 else 1)
        fr.append(T.fim())
    return fr,(W,H,ax,ay,55)
def p_lingua():       # fogo que fica no chão: três línguas, sem anel nem mancha redonda
    fr=[];N=12;W,H,ax,ay=48,56,24,46
    for f in range(N):
        T=Tela(W,H,ax,ay);X,Y=T.X,T.Y;t=f/N;I=np.full(X.shape,-1.)
        for k,(x,y,h,l) in enumerate(((-11,1,21,5.5),(9,3,25,6.),(-1,-1,35,7.5),(15,0,13,3.6),(-17,3,11,3.2))):
            hh=h*(1+.22*S(t*2*pi+k*1.9)+.10*S(t*4*pi+k));I=np.maximum(I,lingua(X,Y,x,y,hh,l,t+k*.21,k))
        I+=(fbm(X*.17,Y*.13+t*0+f*.55)-.5)*.75*np.clip((2-Y)/26,0,1)
        T.faixa(I,FOGO)
        for k in range(5):
            q=(t+hsh(k,7))%1;T.brasa((hsh(k,8)-.5)*30+3*S(q*7+k),-10-32*q,.1+q*.9)
        fr.append(T.fim())
    return fr,(W,H,ax,ay,75)
def p_queima():       # alvo pegando fogo
    fr=[];N=8;W,H,ax,ay=38,44,19,36
    for f in range(N):
        T=Tela(W,H,ax,ay);X,Y=T.X,T.Y;t=f/N;I=np.full(X.shape,-1.)
        for k,(x,y,h,l) in enumerate(((-9,0,17,3.6),(8,-6,20,3.8),(-2,-12,18,3.4),(4,2,12,3.))):
            q=(t+k*.27)%1;I=np.maximum(I,lingua(X,Y,x,y-5*q,h*S(pi*clamp(q*1.05))**.6,l,t+k*.3,k)-.18)
        I+=(fbm(X*.2,Y*.16+f*.8)-.5)*.5;T.faixa(I,FOGO)
        for k in range(3):
            q=(t+hsh(k,4))%1;T.brasa((hsh(k,5)-.5)*22,-8-24*q,q)
        fr.append(T.fim())
    return fr,(W,H,ax,ay,80)
def p_jato():         # E: o corpo some num redemoinho de fogo que sobe
    fr=[];N=15;W,H,ax,ay=92,132,46,120
    for f in range(N):
        T=Tela(W,H,ax,ay);X,Y=T.X,T.Y;t=f/(N-1);v=np.clip(-Y/108.,-.06,1.2)
        topo=1.10*sai((f+1.4)/5.);pe=entra((t-.36)/.64)*1.2;n=fbm(X*.10+t*3,Y*.075+t*10);ab=6+19*np.clip(v,0,2)**.8
        corte=np.clip((v-topo)/.14+1,0,2)*.8+np.clip((pe-v)/.16+.2,0,2)*.8
        if t>.3:
            F=1.0-np.abs(X)/(22+10*t)+(fbm(X*.08,Y*.07+t*8+11)-.5)*1.4-np.abs(v-.15-t*.8)*1.5-clamp((t-.72)/.28)*.9;T.faixa(F,FUMO,.8)
        tras=np.full(X.shape,-1.);frente=np.full(X.shape,-1.)
        for k in range(3):                                # três fitas: a de trás é escura
            fase=v*7.6-t*14+k*2.094;x=np.sin(fase)*ab;z=np.cos(fase);l=(10.5-5*v)*(.72+.28*z)*(1-.35*t)
            J=1.36-(np.abs(X-x)/np.maximum(l,.8))**1.4+(n-.5)*1.1-corte
            J=np.where(J>0,J*(.50+.50*np.clip(z*1.6+.35,0,1)),J);tras=np.maximum(tras,np.where(z<0,J,-1));frente=np.maximum(frente,np.where(z>=0,J,-1))
        mio=1.05-np.abs(X-3*np.sin(v*6-t*9))/(6.5*(1-v*.5))-corte+(n-.5)*.9
        for I in(tras,mio*.85,frente):T.faixa(np.where(v>=-.03-.02*np.abs(X)/10,I,-1),FOGO)
        for k in range(18):
            q=t*1.35-hsh(k,1)*.4
            if 0<q<1:a=q*9+k;T.brasa(C(a)*(16+14*q),-104*q*(.5+.6*hsh(k,2)),q,2 if k%3==0 else 1)
        fr.append(T.fim())
    return fr,(W,H,ax,ay,52)
def p_mao():          # conjuração: o fogo é sugado para o cajado
    fr=[];N=8;W,H,ax,ay=56,56,28,28
    for f in range(N):
        T=Tela(W,H,ax,ay);X,Y=T.X,T.Y;t=f/(N-1);I=np.full(X.shape,-1.)
        for k in range(4):
            q=clamp(t*1.5-k*.10)
            if 0<q<1:
                for i in range(9):
                    z=clamp(q-i*.035);a=k*1.9+z*3.2+.4;r=24*(1-z)**.8;x,y=C(a)*r,S(a)*r*.85
                    I=np.maximum(I,1.15-np.hypot(X-x,Y-y)/(5.2-i*.42))
        nuc=9*S(pi*clamp(t*1.05))**.8;I=np.maximum(I,1.5-np.hypot(X,Y+2*np.abs(X)/9)/max(nuc,.6))
        I=np.maximum(I,lingua(X,Y,0,3,24*S(pi*t),6,t,2)-.12);I+=(fbm(X*.2,Y*.2+f)-.5)*.55;T.faixa(I,FOGO);fr.append(T.fim())
    return fr,(W,H,ax,ay,45)
def p_fenix():        # F: fênix vista de cima, voando para a direita
    fr=[];N=10;W,H,ax,ay=176,168,96,84
    for f in range(N):
        T=Tela(W,H,ax,ay);X,Y=T.X,T.Y;t=f/N;bat=S(t*2*pi);I=np.full(X.shape,-1.)
        def pena(x,y,a,L,w,forca=1.25,onda=0.,fase=0.):
            dx,dy=X-x,Y-y;u=(dx*C(a)+dy*S(a))/L;p=-dx*S(a)+dy*C(a);p=p-onda*np.clip(u,0,1.2)**1.4*np.sin(u*6-t*2*pi+fase)
            k=w*np.clip(np.sin(np.clip(u*.92+.10,0,1)*pi),0,1)**.55+.35
            return np.where((u>-.04)&(u<1.04),forca*(1-(np.abs(p)/k)**1.7)-np.clip(u-.55,0,1)*.85,-1.)
        # cauda: cinco fitas longas
        for k in range(5):
            b=(k-2)*.17;I=np.maximum(I,pena(-14,(k-2)*2.4,pi+b,(72 if k==2 else 60-abs(k-2)*7),4.6-abs(k-2)*.5,1.12,7,k*1.3))
        # asas: três fileiras de penas, com a batida fechando e abrindo
        for sd in(-1,1):
            abre=.16*bat
            for fila,(n,L0,L1,w,fo) in enumerate(((10,40,58,4.6,1.02),(9,26,38,4.4,1.22),(7,14,20,4.2,1.42))):
                for i in range(n):
                    q=i/(n-1);bx=12-6*q+14*S(q*pi*.9)-5*bat*q;by=sd*(6+42*q*(1-.10*abs(bat)));an=sd*(pi-(.15+1.12*q+abre*q))
                    I=np.maximum(I,pena(bx,by,an if True else 0,(L0+(L1-L0)*S(pi*(.25+.6*q))),w,fo,2.2,i+fila))
            # osso da asa, claro
            for i in range(20):
                q=i/19;bx=13-6*q+14*S(q*pi*.9)-5*bat*q;by=sd*(4+44*q*(1-.10*abs(bat)));I=np.maximum(I,1.36-np.hypot(X-bx,Y-by)/(4.6-1.8*q))
        I+=(fbm(X*.10+t*6,Y*.10)-.5)*.62*np.clip(np.hypot(X-12,Y)/46,.15,1.1)
        I=np.maximum(I,1.62-np.hypot((X-8)/23.,Y/8.6)*1.05)                     # corpo
        I=np.maximum(I,1.60-np.hypot((X-34)/10.,Y/6.2)*.95)                     # cabeça
        bico=(X>41)&(X<54)&(np.abs(Y)<=(54-X)*.30);I=np.where(bico,.98,I)
        for s_,a in((-1,2.72),(0,pi),(1,-2.72)):I=np.maximum(I,pena(32,s_*2,a,17,2.2,1.2,2.0,s_))   # penacho
        T.faixa(I,FOGO)
        for sd in(-1,1):
            for d in(0,1):T.ponto(36+d,sd*3,'1c0710')
        for k in range(20):
            q=(t+hsh(k,1))%1;T.brasa(-16-62*q+10*hsh(k,6),(hsh(k,2)-.5)*(50+60*q),q*.95,2 if k%3==0 else 1)
        fr.append(T.fim())
    return fr,(W,H,ax,ay,62)

# ───────────── ARCANISTA ─────────────
V=dict(vazio='0b0718',noite='1a0f3a',indigo='2f1a6b',roxo='5528a8',violeta='8443e0',lilas='b57bff',rosa='e3bcff',luz='fbf3ff',ciano='5fe8ff',cianof='1f86b8',branco='ffffff')
V={k:hexa(v) for k,v in V.items()}
RUNAS=["10001 01010 00100 01110 00100 01010 10001","00100 01110 10101 00100 00100 01010 10001","11111 10000 10110 10010 11110 00010 00011","00100 01010 10001 11111 00100 00100 01110","10001 11011 10101 10001 00100 01010 00100","10001 10001 01010 01110 00100 10101 01110","10100 10100 11111 00101 00101 11101 00001","00100 00100 11111 01010 01010 10001 10001"]
T3={('roxo','violeta','rosa'):(R_ARC,1.),('cianof','ciano','luz'):(R_CIANO,1.),('indigo','roxo','lilas'):(R_ARC,.72),('indigo','roxo','violeta'):(R_ARC,.60),('noite','indigo','violeta'):(R_ARC,.46)}
class Papel:
    """cristais calculados por pixel: facetas, luz interna, planos de clivagem e borda acesa"""
    def __init__(s,w,h,ax,ay):s.w,s.h,s.ax,s.ay=w,h,ax,ay;s.X,s.Y=grade(w,h,ax,ay);s.rgb=np.zeros((h,w,3));s.a=np.zeros((h,w));s.luz=np.zeros((h,w))
    def por(s,m,cor,luz=0.,a=1.):s.rgb[m]=cor[m] if getattr(cor,'ndim',1)==3 else cor;s.a[m]=a;s.luz[m]=luz[m] if hasattr(luz,'ndim') and getattr(luz,'ndim',0)==2 else luz
    def mascara(s,ps):
        L=Image.new('L',(s.w,s.h),0);ImageDraw.Draw(L).polygon([(p[0]+s.ax,p[1]+s.ay) for p in ps],fill=255);return np.array(L)>0
    def pol(s,ps,c,a=255):
        m=s.mascara(ps);R=R_CIANO if 'ciano' in c else R_ARC;base=dict(vazio=.02,noite=.07,indigo=.20,roxo=.38,violeta=.52,lilas=.66,rosa=.80,luz=.92,branco=1.,ciano=.62,cianof=.36)[c]
        ys=np.array([p[1] for p in ps]);g=(s.Y-ys.min())/max(1,ys.max()-ys.min());s.por(m,tonalizar(base+.14*(.5-g),R,s.w,s.h),max(0,base-.35)*1.2)
    def lin(s,p,q,c,w=1):
        n=int(max(1,abs(q[0]-p[0]),abs(q[1]-p[1])))
        for i in range(n+1):s.pt(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n,c)
    def pt(s,x,y,c):
        u,v=int(round(x))+s.ax,int(round(y))+s.ay
        if 0<=u<s.w and 0<=v<s.h:s.rgb[v,u]=V[c];s.a[v,u]=1;s.luz[v,u]=dict(ciano=.9,luz=1.,branco=1.4,lilas=.6,cianof=.3).get(c,0)
    def runa(s,x,y,k,c='ciano',sombra='noite'):
        for j,l in enumerate(RUNAS[k%8].split()):
            for i,b in enumerate(l):
                if b=='1':s.pt(x-1+i,y-2+j,sombra)
        for j,l in enumerate(RUNAS[k%8].split()):
            for i,b in enumerate(l):
                if b=='1':s.pt(x-2+i,y-3+j,'branco' if j<2 and c in('ciano','luz') else c)
    def brilho(s,x,y,r,c='luz'):
        for i in range(-r,r+1):s.pt(x+i,y,'branco' if abs(i)<r*.5 else 'luz' if abs(i)<r*.8 else 'lilas');s.pt(x,y+i,'branco' if abs(i)<r*.5 else 'luz' if abs(i)<r*.8 else 'lilas')
    def raio(s,x,y,a,L,w,R=None,al=1.):
        """lâmina de luz: miolo branco que escurece para a borda e para a ponta"""
        R=R_ARC if R is None else R;u=(s.X-x)*C(a)+(s.Y-y)*S(a);v=-(s.X-x)*S(a)+(s.Y-y)*C(a);k=np.clip(u/max(L,1),0,1);lg=w*(1-k)**.8*np.clip(u/3+.6,0,1)
        m=(u>=-1)&(u<=L)&(np.abs(v)<=lg+.4);val=1.12-np.abs(v)/(lg+.6)*.72-k*.28;s.por(m,tonalizar(val,R,s.w,s.h),np.clip(val-.2,0,1)*1.2*al)
    def cristal(s,x,y,a,L,W,giro=0.,cauda=.42,tons=('roxo','violeta','rosa'),borda='noite'):
        R,ganho=T3[tons];dx,dy=s.X-x,s.Y-y;u=dx*C(a)+dy*S(a);v=-dx*S(a)+dy*C(a);b=L*cauda
        mini=W<4.6                                           # lasca: ponta comprida dos dois lados, contorno fino
        if mini:b=max(b,L*.62);pu,pw=[-b,-b*.12,L*.22,L],[0,W*.92,W*.92,0]
        else:pu,pw=[-b,-b*.7,L*.50,L],[0,W*.76,W,0]
        half=np.interp(u,pu,pw);half=np.where((u<-b)|(u>L),-9,half)
        m=np.abs(v)<=half+.25;ex=1.0 if mini else 1.5;fora=(np.interp(u,[pu[0]-ex,pu[1],pu[2],pu[3]+ex],pw,left=-9,right=-9)+(.75 if mini else 1.2)>=np.abs(v))&~m
        s.por(fora,np.array(R[2] if mini else R[1]),0)
        if not m.any():return
        lado=1 if (-S(a)*-.5+C(a)*-.86)>0 else -1            # lado voltado para a luz (cima, esquerda)
        q=np.where(half>0,v*lado/np.maximum(half,.5),0);g=.30*S(giro);k=u/max(L,1)
        fac=np.where(q>g+.30,.46,np.where(q>g-.26,.60,.22))  # iluminada, central, sombra
        val=fac+.30*np.clip(k,-.4,1)-.06*(q<0)+(.06 if mini else 0)
        val+=.13*np.exp(-((k-.12)/.34)**2)*np.exp(-((q-g)/.42)**2)                                    # luz presa no miolo
        fase=giro*1.7+L;val+=np.where(np.sin(u*.50+v*.95+fase)>.86,.10 if not mini else 0,0)*(q>g-.9);val-=np.where(np.sin(u*.33-v*.80+fase*1.3)>.90,.12 if not mini else 0,0)     # clivagem
        val=np.where(np.abs(q-(g+.30))<.9/np.maximum(half,1),val+.16,val);val=np.where(np.abs(q-(g-.26))<.8/np.maximum(half,1),val-.10,val)  # arestas
        s.por(m,tonalizar(val*ganho,R,s.w,s.h,.85),np.clip(val*ganho-.45,0,1)*.9)
        rim=m&(v*lado>half-1.05)&(k>(.30 if mini else -.10));s.por(rim,tonalizar(np.where(k>.55,1.,np.where(k>.2,.86,.72))*ganho+0*u,R,s.w,s.h,.4),.7*ganho)
        reb=m&(-v*lado>half-1.05)&(k>-.30)&(k<.70)                                                     # rebote ciano ou rosa na sombra
        if W>=4.6:s.por(reb,tonalizar((.40+.24*k)*ganho,R_ROSA if R is R_CIANO else R_CIANO,s.w,s.h,.6),.35)
        if W>=4:
            t=(u>L*.50)&(u<L*.78)&(np.abs(q-(g+.12))<.75/np.maximum(half,1))&m;s.por(t,np.array(R[-1]),1.2)
    @property
    def im(s):
        a=halo(s.rgb,s.a.copy(),s.luz,'7a2dff',3.8,1.15,.38,s.w,s.h);return Image.fromarray(np.clip(np.dstack([s.rgb,a*255])+.5,0,255).astype(np.uint8),'RGBA')
def arte(N,m,fn):
    fr=[]
    for f in range(N):
        c=Papel(*m[:4]);fn(c,f,f/(N-1),f/N);fr.append(c.im)
    return fr,m
def a_estilhaco():    # ataque básico
    def q(c,f,t,u):
        for k in range(4):
            z=(u+k/4)%1;x=-9-19*z;y=(hsh(k,1)-.5)*9;l=3.4*(1-z);c.pol([(x+l,y),(x,y+1.4),(x-l,y),(x,y-1.4)],'violeta' if z<.5 else 'indigo')
        c.cristal(2,0,0,11,4.2,u*2*pi);c.pt(9-(f%3)*4,-1,'branco')
    return arte(6,(46,20,30,10,60),q)
def a_lanca():        # Q: lança de prisma com dois satélites em hélice
    def q(c,f,t,u):
        for k in range(7):                                # esteira: lascas que se afinam
            z=(u+k/7)%1;x=-16-50*z;y=(hsh(k,2)-.5)*(8+16*z);l=8*(1-z)+1.5
            c.pol([(x+l,y),(x,y+1.8*(1-z)+.4),(x-l*1.3,y),(x,y-1.8*(1-z)-.4)],('lilas','violeta','roxo','indigo')[min(3,int(z*4))])
        S2=[]
        for k in(0,1):
            a=u*2*pi+k*pi;S2.append((S(a),-4-9*k*0+2*C(a),15*C(a)))
        for z,x,y in S2:
            if z<0:c.cristal(x-4,y,0,7,2.6,a,tons=('indigo','roxo','violeta'))
        c.cristal(0,0,0,33,6.6,u*2*pi,cauda=.62)
        c.cristal(-13,0,pi,11,4.,u*2*pi+1,cauda=.2,tons=('indigo','roxo','lilas'))
        for z,x,y in S2:
            if z>=0:c.cristal(x,y,0,8.5,3.2,a,tons=('cianof','ciano','luz'))
        c.brilho(30-((f*9)%38),-2,3+(f%2))
    return arte(8,(112,44,74,22,55),q)
def a_quebra():       # impacto: o prisma se parte
    def q(c,f,t,u):
        if f<3:
            L=[18,44,30][f];w=[5,6,3][f]
            for a,k in((-.35,1.),(pi-.35,.8),(1.15,.62),(1.15+pi,.7),(-1.25,.45),(2.0,.4)):
                c.raio(0,0,a,L*k,w*1.5,R_CIANO if k<.5 else None)
        if f>=1:
            d=sai((f)/8.)
            for k in range(17):
                a=k*2.399+.3;r=d*(7+46*hsh(k,1)**.8);L=(15-10*hsh(k,2))*(1-entra(t)*.75);W=(4.4-1.8*hsh(k,3))*(1-entra(t)*.6)
                if f>7 and hsh(k,4)<(t-.55)*2.3:continue
                tom=('cianof','ciano','luz') if k%5==2 else ('roxo','violeta','rosa') if f<8 else ('indigo','roxo','lilas')
                c.cristal(C(a)*r,S(a)*r+12*t*t,a+t*(3 if k%2 else -3)*(.4+hsh(k,5)),L*.62,W,f*.9+k,tons=tom)
            for k in range(16):
                a=hsh(k,7)*2*pi;r=d*(14+42*hsh(k,8))
                if hsh(k,9)>t*1.05:c.pt(C(a)*r,S(a)*r+10*t*t,'luz' if k%3 else 'ciano')
        if 3<=f<=10:c.runa(-2,-3-16*(f-3)/8,5,'ciano' if f<8 else 'cianof')
    return arte(13,(116,112,58,56,50),q)
def _espinhos(desenho,seed):
    def q(c,f,t,u):
        cresce=[.22,.66,1.10,1.04,1.,1.,1.,1.,1.,1.,1.][f] if f<11 else 1.;quebra=clamp((f-12)/7.)
        if f<4:                                           # terra rachada em cunhas
            for k in range(6):
                s_=1 if k%2 else -1;d=(5+6*f)*(.6+.6*hsh(k,seed));c.pol([(s_*d,3-2*hsh(k,3)),(s_*(d+7),1-9*hsh(k,4)*(f+1)/3),(s_*(d+3),5)],'noite')
        if f<16:
            for k in range(7):
                s_=1 if k%2 else -1;px,py=s_*4*hsh(k,seed),3.;al=clamp((f+1)/4.)*(1-clamp((f-10)/6.))
                for n in range(int((7+9*hsh(k,seed,2))*al)):
                    px+=s_*(1.4+1.2*hsh(k,n));py+=(hsh(k,n,seed)-.47)*3.4
                    if py<15:c.pt(px,py,'noite');c.pt(px,py-1,'luz' if n<3 else 'lilas' if f<9 else 'violeta')
        for i,(x,y,a,L,W,ci) in enumerate(desenho):
            at=clamp(cresce*1.0-(i%3)*.06*(f<3),0,1.2)
            if quebra>0:
                for k in range(5):
                    if hsh(i,k,seed)<quebra*1.15-.1:continue
                    z=(k+.4)/5;px,py=x+C(a)*L*z,y+S(a)*L*z;c.cristal(px+(hsh(k,i)-.5)*30*quebra,py+46*quebra*quebra-13*quebra,a+quebra*4*(hsh(i,k)-.5),6.2,2.9,k+f,tons=('indigo','roxo','lilas') if quebra>.45 else ('roxo','violeta','rosa'))
                continue
            LL=L*at;c.cristal(x+C(a)*LL*.36,y+S(a)*LL*.36,a,LL*.66,W*min(1,.5+at*.5),i*1.3+.7,cauda=.56,tons=('cianof','ciano','luz') if ci else ('roxo','violeta','rosa'))
        if 3<=f<12:
            i=(f*2+seed)%len(desenho);x,y,a,L,W,ci=desenho[i];c.brilho(x+C(a)*L*.8,y+S(a)*L*.8,2+f%3)
        if f in(1,2):
            for k in range(8):c.pt((hsh(k,f)-.5)*54,-hsh(k,8)*60*f/2,'luz')
    return arte(20,(104,128,52,110,58),q)
def a_espinho_a():return _espinhos([(-13,-1,-2.18,40,6.,0),(15,-2,-.86,44,6.4,0),(-5,1,-1.82,62,8.,0),(8,2,-1.24,56,7.4,1),(1,4,-1.60,86,10.,0),(-17,4,-2.55,24,4.6,1),(20,5,-.55,22,4.4,0)],1)
def a_espinho_b():return _espinhos([(11,-1,-1.02,50,7.,0),(-11,-1,-2.02,48,6.6,1),(3,2,-1.42,74,9.,0),(-6,4,-1.86,38,6.,0),(17,4,-.62,27,4.8,1)],2)
def a_rasgo():        # F: o ar se rasga e mostra o vazio
    W,H,ax,ay=136,164,68,112;X,Y=grade(W,H,ax,ay);fr=[];N=22
    for f in range(N):
        t=f/(N-1);ab=[.02,.06,.16,.52,.92,1.10,1.02][f] if f<7 else 1+.05*S(f*1.1)
        if f>=N-3:ab=[.62,.25,.05][f-(N-3)]
        alt=[14,40,66][f] if f<3 else 72;c=Papel(W,H,ax,ay);cy=-38
        v=(Y-cy)/alt;larg=27*ab*np.clip(1-np.abs(v)**1.5,0,1)
        # bordas em zigue-zague, diferentes de cada lado
        def zig(s_):                                      # rasgão: pontas de tamanho e espaçamento irregulares
            ys=[-90];k=0
            while ys[-1]<90:ys.append(ys[-1]+5+13*hsh(k,s_));k+=1
            va=[(1 if i%2 else -1)*(.35+1.35*hsh(i,s_,3))*(1+.25*S(f*.5+i*2)) for i in range(len(ys))]
            return np.interp(Y-cy,ys,va)
        e1=-larg+zig(1)*4.8*min(1,ab*1.4)*(np.abs(v)<1);e2=larg+zig(2)*4.8*min(1,ab*1.4)*(np.abs(v)<1)
        dentro=(X>e1)&(X<e2)&(np.abs(v)<1);borda=(X>e1-4.4)&(X<e2+4.4)&(np.abs(v)<1.03)&~dentro
        r_=np.hypot(X*1.5,Y-cy);gi=np.arctan2(Y-cy,X*1.5);braco=.5+.5*np.sin(gi*2+r_*.10-t*9)
        neb=fbm(X*.05+t*1.2+np.sin(Y*.06)*.5,Y*.05-t*2.0);perto=np.minimum(X-e1,e2-X)
        val=.03+.34*np.clip(neb-.36,0,1)*1.6+.20*braco*np.clip(1-r_/75,0,1)+.62*np.exp(-np.clip(perto,0,99)/3.4)
        c.por(borda,np.array(R_ARC[1]),0)
        b2=(X>e1-3.2)&(X<e2+3.2)&(np.abs(v)<1.02)&~dentro;c.por(b2,tonalizar(.62+.2*np.sin(Y*.4+f)+0*X,R_ARC,W,H),.7)
        b3=(X>e1-1.6)&(X<e2+1.6)&(np.abs(v)<1.01)&~dentro;c.por(b3,np.array(R_ARC[-1]),1.5)
        c.por(dentro,tonalizar(val,R_ARC,W,H,1.1),np.clip(val-.55,0,1)*.5)
        ro=dentro&(neb>.60)&(braco>.55);c.por(ro,tonalizar(val*.95+.06,R_ROSA,W,H,1.1),.15)
        dz=lambda x,y:0<=int(x)+ax<W and 0<=int(y)+ay<H and dentro[int(y)+ay,int(x)+ax]
        for k in range(26):                               # estrelas que escorrem para o fundo
            x=(hsh(k,1)-.5)*52;y=cy+((hsh(k,2)+t*.35*(1+hsh(k,3)))%1-.5)*136
            if dz(x,y):
                g=int(f*.5+k)%7;c.pt(x,y,'ciano' if k%4==0 else 'luz')
                if g==0 and dz(x-2,y) and dz(x+2,y):c.brilho(x,y,2)
        for k in range(13):                               # lascas do mundo sugadas para dentro
            z=(t*1.8+hsh(k,4))%1
            if not .12<t<.90:continue
            a=k*2.4;r=(64)*(1-z)**.8+5;x,y=C(a+z*1.3)*r,cy+S(a+z*1.3)*r*1.05
            if dz(x,y):continue
            c.cristal(x,y,a+pi+z*1.6,6.5*(1-z*.5),2.7,k+f*.6,tons=('cianof','ciano','luz') if k%4==1 else ('roxo','violeta','rosa'))
        if 4<f<N-3:
            for k in range(4):
                a=-.9+k*1.75;x,y=C(a)*(46+3*S(f*.5+k)),cy+S(a)*58+2*S(f*.4+k*2);c.runa(x,y,k+f//6,'ciano' if (f//2+k)%4 else 'luz')
        fr.append(c.im)
    return fr,(W,H,ax,ay,70)
def a_fecha():        # o rasgo fecha num estalo: risco vertical que abre em lâminas
    def q(c,f,t,u):
        L=[78,74,60,40,22,10][f] if f<6 else 0
        if L:
            w=[6,13,10,6,4,2.5][f];h=[20,80,64,40,22,9][f];w2=[4,8,6,4,2.6,1.6][f]
            for a,l in((.06,h),(pi+.09,h),(-.62,h*.55),(pi-.55,h*.48),(.75,h*.40),(pi+.70,h*.52)):c.raio(0,0,a,l,w2*(1 if l==h else .7),None if l==h else R_ROSA)
            c.raio(0,0,-pi/2,L,w);c.raio(0,0,pi/2,L*.62,w)
        if f>=1:
            d=sai(f/7.)
            for k in range(16):
                a=k*2.399;r=d*(26+46*hsh(k,1))
                if f>5 and hsh(k,3)<(t-.5)*2.3:continue
                c.cristal(C(a)*r,S(a)*r*.86+14*t*t,a+t*2*(1 if k%2 else -1),(11-5*hsh(k,2))*(1-.6*entra(t)),3.8*(1-.5*t),k+f,tons=('cianof','ciano','luz') if k%4==0 else ('roxo','violeta','rosa') if f<7 else ('indigo','roxo','lilas'))
    return arte(11,(168,168,84,92,48),q)
def _fatias(volta):   # E: o corpo se parte em fatias de luz
    def q(c,f,t,u):
        z=1-t if volta else t
        for k in range(11):
            x=-15+k*3;h=(16,25,31,40,48,52,49,42,33,27,15)[k];at=clamp(.10+z*1.75-hsh(k,2)*.65);y0=2-58*entra(at)*(1 if k%2 else .55)+(18*at if k%3==0 else 0);hh=h*(1-at)**.7
            if hh<1.5:continue
            w=2.6*(1-.5*at);tom=('luz','rosa','lilas','violeta')[min(3,int((at+hsh(k,9)*.35)*3.6))]
            xi=round(x);m=(c.X>=xi-1)&(c.X<=xi+(1 if w>1.8 else 0))&(c.Y<=y0)&(c.Y>=y0-hh);v=(y0-c.Y)/max(hh,1);val=.98-.62*at-.42*(1-v)+np.where(c.X==xi-1,.12,-.06)
            m&=trama(c.h,c.w)<.25+v*1.6;c.por(m,tonalizar(val,R_CIANO if k%5==2 else R_ARC,c.w,c.h),np.clip(val,0,1)*.9);c.pt(xi,y0-hh,'branco' if at<.6 else 'luz')
            if at>.2:c.pol([(x,y0+9*at),(x+1,y0+4),(x,y0+3),(x-1,y0+4)],'ciano' if k%4==1 else 'lilas')
        for k in range(6):
            if .1<z<.85:c.runa((hsh(k,5)-.5)*44,-8-56*clamp(z*1.1-hsh(k,6)*.2),k,'ciano' if k%2 else 'lilas')
    return arte(13,(60,108,30,94,42),q)
def a_some():return _fatias(False)
def a_surge():return _fatias(True)
def _guarda(frente):  # três prismas girando em volta do corpo
    def q(c,f,t,u):
        for k in range(3):
            a=u*2*pi/3+k*2*pi/3;z=S(a)
            if (z>=0)!=frente:continue
            x,y=27*C(a),9*z-20+2*S(u*2*pi+k);e=.82+.18*z
            c.cristal(x,y+3*e,-pi/2,15*e,5.6*e,a*2,cauda=.80,tons=('roxo','violeta','rosa') if frente else ('noite','indigo','violeta'))
            if frente:c.runa(x,y+1,k+2,'ciano',sombra='roxo')
    return arte(12,(76,64,38,46,70),q)
def a_guarda_tras():return _guarda(False)
def a_guarda_frente():return _guarda(True)
def a_mao():          # conjuração: três lascas fecham um triângulo na ponta do cajado
    def q(c,f,t,u):
        d=22*(1-sai(t*1.6));g=t*2.2
        if t<.72:
            P=[(C(g+k*2.094-pi/2)*(d+6),S(g+k*2.094-pi/2)*(d+6)) for k in range(3)]
            if t>.15:
                for k in range(3):c.lin(P[k],P[(k+1)%3],'violeta' if t<.4 else 'lilas')
            for k,(x,y) in enumerate(P):c.cristal(x,y,g+k*2.094-pi/2,7,2.8,f+k,tons=('cianof','ciano','luz') if k==0 else ('roxo','violeta','rosa'))
        if .45<t<.95:
            L=20*S(pi*(t-.45)/.5)
            for k in range(3):c.raio(0,0,k*2.094-pi/2,L,4.2);c.raio(0,0,k*2.094+pi/2,L*.45,2.6,R_CIANO)       # estouro de três pontas
        c.pt(0,0,'branco')
    return arte(9,(56,56,28,28,42),q)
def a_runa():         # runa solta, que troca de forma
    def q(c,f,t,u):
        y=1.5*S(u*2*pi);k=f//3;c.runa(0,y,k,'luz' if f%3==0 else 'ciano')
        if f%3==0:c.pt(-5,y,'lilas');c.pt(5,y,'lilas');c.pt(0,y-6,'lilas')
    return arte(12,(16,18,8,9,90),q)

# ───────────── ícones das habilidades, 48 px ─────────────
def icone(classe,k):
    im=Image.new('RGBA',(48,48),(0,0,0,255));d=ImageDraw.Draw(im);X,Y=grade(48,48,24,24)
    if classe=='pyro':
        o=np.zeros((48,48,4));n=fbm(X*.09+k*7,Y*.09+3);f=np.array(hexa('1b0a10'))[None,None]+(np.array(hexa('5c1018'))-np.array(hexa('1b0a10')))[None,None]*np.round(np.clip((Y+26)/52+(n-.5)*.8,0,1)*4)[...,None]/4
        o[...,:3]=f;o[...,3]=255;im=Image.fromarray(o.astype(np.uint8),'RGBA')
        fr,m,esc,dx,dy,rot={0:(p_brasa()[0][2],p_brasa()[1],1,6,0,-35),1:(p_cometa()[0][1],p_cometa()[1],.62,6,-2,-40),2:(p_jato()[0][5],p_jato()[1],.36,0,20,0),3:(p_sopro()[0][8],p_sopro()[1],.24,-20,0,0),4:(p_fenix()[0][3],p_fenix()[1],.29,0,-1,90)}[k]
    else:
        for y in range(48):
            for x in range(48):
                q=((x*2+y)//9+(x-y*2)//13)%3;im.putpixel((x,y),(*V[('vazio','noite','indigo')[q if (x+y)%48<40 else 0]],255))
        fr,m,esc,dx,dy,rot={0:(a_estilhaco()[0][1],a_estilhaco()[1],1,4,0,-35),1:(a_lanca()[0][0],a_lanca()[1],.70,4,0,-40),2:(a_some()[0][3],a_some()[1],.78,0,21,0),3:(a_espinho_a()[0][5],a_espinho_a()[1],.42,0,19,0),4:(a_rasgo()[0][9],a_rasgo()[1],.33,0,12,0)}[k]
    w,h,ax,ay,_=m;G=Image.new('RGBA',(400,400),(0,0,0,0));G.alpha_composite(fr,(200-ax,200-ay))
    if rot:G=G.rotate(rot,Image.NEAREST,center=(200,200))
    t=int(400*esc);G=G.resize((t,t),Image.BOX if esc<.5 else Image.NEAREST);a=np.array(G);a[...,3]=np.where(a[...,3]>110,255,0);G=Image.fromarray(a)
    im.alpha_composite(G.crop((t//2-24-dx,t//2-24-dy,t//2+24-dx,t//2+24-dy)));return im
PYRO={'pyro-brasa':p_brasa,'pyro-cometa':p_cometa,'pyro-explosao':p_explosao,'pyro-sopro':p_sopro,'pyro-lingua':p_lingua,'pyro-queima':p_queima,'pyro-jato':p_jato,'pyro-mao':p_mao,'pyro-fenix':p_fenix}
ARCANO={'arc-estilhaco':a_estilhaco,'arc-lanca':a_lanca,'arc-quebra':a_quebra,'arc-espinho-a':a_espinho_a,'arc-espinho-b':a_espinho_b,'arc-rasgo':a_rasgo,'arc-fecha':a_fecha,'arc-some':a_some,'arc-surge':a_surge,'arc-guarda-tras':a_guarda_tras,'arc-guarda-frente':a_guarda_frente,'arc-mao':a_mao,'arc-runa':a_runa}
def webp(im):
    b=io.BytesIO();im.save(b,'WEBP',lossless=True,quality=100,method=6,exact=False);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def exportar(saida):
    out={}
    for n,fn in {**PYRO,**ARCANO}.items():
        fr,(w,h,ax,ay,ms)=fn();col=max(1,min(len(fr),1536//w));F=Image.new('RGBA',(col*w,-(-len(fr)//col)*h),(0,0,0,0));xy=[]
        for i,f in enumerate(fr):p=((i%col)*w,(i//col)*h);F.paste(f,p);xy.append(p)
        out[n]=dict(w=w,h=h,ax=ax,ay=ay,ms=ms,n=len(fr),xy=xy,src=webp(F))
    I=Image.new('RGBA',(240,96))
    for j,c in enumerate(('mage','pyro')):
        for k in range(5):I.paste(icone(c,k),(k*48,j*48))
    t=json.dumps(out,separators=(',',':'))
    open(saida,'w').write('// Efeitos do Pyromancer e do Arcanista, gerados por arte/magos.py. Arte original. Não edite à mão.\n// Mesmo formato de OL.magic: quadro, âncora, duração por quadro e posições na folha.\nconst MAGOS='+t+';\n// Ícones 48 px: linha 0 Arcanista, linha 1 Pyromancer; colunas ataque, Q, E, R, F.\nconst MAGOS_ICONES="'+webp(I)+'";\n')
    I.resize((960,384),0).save('/tmp/icones.png');print({k:len(v['src']) for k,v in out.items()},len(t))
if __name__=='__main__':
    import os;exportar(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','magos-art.js'))
