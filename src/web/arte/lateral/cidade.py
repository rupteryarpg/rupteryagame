# A cidade, em dois trechos no fim da tarde. 1: a praça, com a ruptura presa num anel de pedra no meio da fonte, a igreja, as lojas dos moradores
# e a taverna. 2: a rua do mercado, a Casa de Caça e o portão das caçadas. Gente e coisas de mundos diferentes moram juntas: ossos e bichos de
# outro tempo, um disco caído que virou loja, um robô que carrega o lampião. Montagem e luz de cnossos.py (Noite); pincéis novos aqui embaixo.
from atrio import *
import cursed as CU
import colosso as CO
from ceus import pedra_solta,cheia,grade,corre_nuvem,firmamento,ilha2,olho_de_luz,tom
_alv=alvenaria
def alvenaria(*a,**k):
    """parede da cidade: nenhuma pedra faltando, que de longe vira um retângulo preto"""
    k['falta']=0;return _alv(*a,**k)

PED=pal('2e2630 4c4046 6a5a58 88756a a6907c c0aa8e d8c4a2 ecdcba faf0d6');REB=pal('5a4444 7c6254 9e8068 bc9e7e d4ba94 e6d0a8 f4e4c2 fcf4dc')
VIGA=pal('1c1116 301e1c 482e24 63402c 80563a 9e704a bc8e60');CHUMBO=pal('14121c 262636 3e4254 5e6678 8892a0 b8c0c6')
T_VER=pal('34101a 561a22 80282a a83c30 c85838 e07e4a f0a868');T_AZU=pal('101830 1a2a4c 28406a 3a5a8a 5478a6 7c9ec2 aec8dc');T_ROX=pal('1c1030 301c50 482e72 644696 8666b4 aa8ed0 d0bcea')
T_VRD=pal('0e2024 163436 224c48 34685a 4e866e 74a688 a4c8a8');T_OCR=pal('341c14 543020 7c4a28 a46a34 c48c46 dcb064 f0d494')
VIDRO=pal('4a2410 8a4414 c8741c f0a834 fcd468 fff2b4');ESCURO=pal('0c0a12')[0];OURO=pal('4a2c16 7e4e1e b4802c deb048 f6d878 fff4b8')
FLOR=[pal('8a1c3c c83c58 f07c80 ffc4b8'),pal('6a3410 c87020 f8b040 ffe898'),pal('3a2a7a 6450b8 9c8ce0 d8d0f8')]
CONT='1a1018'
# ---------- telhado e parede ----------
def telhado(m,seed,p,h0=5.,h1=8.,larg=9.,musgo=0.,cai=0.):
    """telhas em escama numa máscara: fiadas que crescem do alto para o beiral, cada telha no seu tom, com a barriga acesa e a sombra da de cima.
       cai: quanto o meio do telhado cedeu, em px"""
    H,W=m.shape;yy,xx=grade(W,H);ys=np.where(m.any(1))[0];y0,y1=ys[0],ys[-1]+1;xs=np.where(m.any(0))[0];cx=(xs[0]+xs[-1])/2;lx=max(1,(xs[-1]-xs[0])/2)
    Y=yy-cai*(1-((xx-cx)/lx)**2)+(fbm(W,H,60,40,seed,2)-.5)*5;F=[float(y0)-14]
    while F[-1]<y1+12:u=np.clip((F[-1]-y0)/(y1-y0),0,1);F.append(F[-1]+h0+(h1-h0)*u)
    F=np.array(F);i=np.clip(np.searchsorted(F,Y)-1,0,len(F)-2);hh=(F[1:]-F[:-1])[i];v=(Y-F[i])/hh;r=np.random.RandomState(seed);X=xx+(i%2)*larg/2+r.rand(len(F))[i]*2.2;k=np.floor(X/larg);u=X/larg-k;q=r.rand(1999)[((i*137+k*31)%1999).astype(int)]
    c=1-.42*(2*u-1)**2;t=.50+(q-.5)*.30+(fbm(W,H,46,30,seed+2,3)-.5)*.55;t=t+.14*(v<.24)*(u<.75)-.08*(u>.74)-.07*(v>c-.22);t=np.where((v>c)|(u<.09),t*.30+.02,t);t=np.where(q>.972,.14+.3*v,t)
    o=vazio(W,H);o[m]=tinta(np.clip(t,.02,.98),p,.12)[m]
    if musgo:z=m&(fbm(W,H,26,14,seed+5,3)>1-musgo)&(v<c);o[z]=tinta(np.clip(t,.05,.95),T_VRD[1:],.12)[z]
    return o
def cumeeira(o,x0,x1,y,seed,p,r=3.4,cai=0.):
    """fileira de telhas de cano no alto, uma por cima da outra"""
    r_=random.Random(seed);x=x0;c=(x0+x1)/2;l=(x1-x0)/2
    while x<x1:
        w=r_.randrange(7,11);Y=y+cai*(1-((x-c)/l)**2)
        for j in range(int(r*2)+1):
            for a in range(w):
                X=int(x+a);y_=int(Y-r+j+(a>w-3)*0)
                if 0<=X<o.shape[1] and 0<=y_<o.shape[0]:t=.80-j/(r*2+1)*.62-(a<1)*.4+(r_.random()-.5)*.06;o[y_,X]=[*p[int(np.clip(t,.03,.98)*len(p))],255]
        x+=w-1
def viga(o,x0,y0,x1,y1,e,seed,p=VIGA,sombra_=1):
    """viga lavrada à mão: grossura e prumo variam 1 px, veio ao longo, quina de cima acesa. e: meia grossura"""
    H,W=o.shape[:2];L=max(2,int(math.hypot(x1-x0,y1-y0)));yy,xx=grade(W,H);dx,dy=(x1-x0)/L,(y1-y0)/L;a=(xx-x0)*dx+(yy-y0)*dy;d=-(xx-x0)*dy+(yy-y0)*dx;n=linha(L+40,17,seed,3)-.5;n2=linha(L+40,9,seed+9,2)-.5;ai=np.clip(a+10,0,L+39).astype(int);d=d-n[ai]*2.4;m=(np.abs(d)<=e+n2[ai]*1.1)&(a>=0)&(a<=L)
    if sombra_:projeta(o,m,2,3,.62,3)
    G=np.random.RandomState(seed).rand(24,90);g=nd.map_coordinates(G,[a/17+3,d*.9+20],order=1,mode='wrap');l=np.clip(-(d*-dy*.5+d*dx*.9)/e,-1,1)
    t=.48+(g-.5)*.62+.20*l;o[m]=tinta(np.clip(t,.04,.97),p,.12)[m];z=m&~nd.binary_erosion(m)&(l<.2);o[z,:3]=p[0];return m
def reboco(m,seed,p=REB,pedra=PED,cai=.30):
    """parede caiada: manchas largas, pó que escorreu e pedaços caídos onde aparece a pedra"""
    H,W=m.shape;o=vazio(W,H);t=.62+(fbm(W,H,54,40,seed,3)-.5)*.62+(fbm(W,H,7,16,seed+1,2)-.5)*.16;yy,_=grade(W,H);ys=np.where(m.any(1))[0];t-=.18*np.clip((yy-ys[0]-(ys[-1]-ys[0])*.62)/(ys[-1]-ys[0])/.38,0,1);o[m]=tinta(np.clip(t,.04,.97),p,.14)[m]
    if cai:
        q=m&(fbm(W,H,24,17,seed+3,3,g=.6)>1-cai);a=alvenaria(np.ones((H,W),bool),seed+4,pedra[:7],(7,10),(10,19),.2,1.4);o[q]=a[q];e=q&~np.roll(q,1,0);o[e,:3]=(o[e,:3]*.62).astype(np.uint8);e=m&~q&np.roll(q,1,0);o[e,:3]=p[6]
    return o
# ---------- vãos ----------
def janela(o,x,y,w,h,seed,L=None,aceso=1.,arco_=1,folhas=None,flor=None,moldura=VIGA,forte=.8):
    """janela de vidrinhos em losango acesa por dentro, com moldura, peitoril, folhas de madeira e canteiro. (x,y) = meio e linha do peitoril"""
    H,W=o.shape[:2];yy,xx=grade(W,H);X=xx-x;Y=yy-y;top=-h+(np.abs(X)/(w/2))**2.2*(4.5 if arco_ else 0);g=(np.abs(X)<=w/2)&(Y<0)&(Y>=top);f=nd.binary_dilation(g,iterations=2)&(Y<1);projeta(o,f,2,3,.60,3);o[f]=tinta(np.clip(.56-.12*X/w+(ruido(W,H,4,9,seed)-.5)*.5,.05,.95),moldura,.1)[f]
    d=np.hypot(X/(w*.62),(Y+h*.42)/(h*.66));t=np.clip(1.02-d*.62,0,1)*aceso+(fbm(W,H,6,6,seed+1,2)-.5)*.26;o[g]=tinta(np.clip(t,.03,.99),VIDRO,.25)[g] if aceso>.3 else tinta(np.clip(.34-.3*(Y+h)/h+.3*(np.abs(X+Y*.5)<2),.03,.9),T_AZU[:5],.2)[g]
    z=g&((np.abs((X+Y*.8)%7)<1)|(np.abs((X-Y*.8)%7)<1));o[z,:3]=(o[z,:3]*.55).astype(np.uint8);z=g&(np.abs(X)<1);o[z,:3]=moldura[1];z=g&(np.abs(Y+h*.55)<.8);o[z,:3]=moldura[1];z=g&(Y<top+2);o[z,:3]=(o[z,:3]*.6).astype(np.uint8)
    if folhas is not None:
        for s in (-1,1):
            q=(X*s>w/2+2)&(X*s<=w/2+2+max(5,w*.42))&(Y<0)&(Y>=-h+1);projeta(o,q,2,3,.62,3);t=.55+.14*(np.floor(X*s/2.7)%2)+(ruido(W,H,3,12,seed+s)-.5)*.35-.12*s;t=np.where((np.abs(Y+3.5)<1)|(np.abs(Y+h-4.5)<1),t-.26,t);o[q]=tinta(np.clip(t,.04,.96),folhas,.1)[q];e=q&~nd.binary_erosion(q);o[e,:3]=folhas[0]
    q=(np.abs(X)<=w/2+4)&(Y>=0)&(Y<3);o[q]=tinta(np.clip(.82-.24*Y+(ruido(W,H,7,3,seed+4)-.5)*.3,.05,.98),moldura,.1)[q]
    if flor is not None:
        q=(np.abs(X)<=w/2+3)&(Y>=2)&(Y<7);projeta(o,q,2,3,.6,3);o[q]=tinta(np.clip(.52-.05*Y+(ruido(W,H,9,3,seed+5)-.5)*.4,.05,.95),moldura,.1)[q];r=random.Random(seed)
        for _ in range(int(w*3.2)):
            a=int(x+r.uniform(-w/2-4,w/2+4));b=int(y+r.uniform(-4,5)+abs(a-x)*.10);c=T_VRD[r.choice((2,3,4,5))] if r.random()<.62 else flor[r.choice((1,2,2,3))]
            for dx,dy in ((0,0),(1,0),(0,1)) if r.random()<.7 else ((0,0),):
                if 0<=a+dx<W and 0<=b+dy<H:o[b+dy,a+dx]=[*c,255]
    if L is not None and aceso>.3:L.append((x,y-h/2,max(34,w*2.1),'ffb458',forte*aceso))
def porta_(o,x,y,w,h,seed,p=VIGA,L=None,ferro=CHUMBO,visor=1,degrau=PED,aberta=0,tipo=''):
    """porta de tábuas em arco, com batente de pedra, cintas de ferro, argola, visor aceso e degrau gasto. (x,y) = meio e soleira"""
    H,W=o.shape[:2];yy,xx=grade(W,H);X=xx-x;Y=yy-y;topo=-h+w/2;g=(np.abs(X)<=w/2)&(Y<0)&((Y>=topo)|(np.hypot(X,(Y-topo)*1.05)<w/2));g&=(g.sum(1)>=7)[:,None];d=nd.distance_transform_edt(~g);b=(d>0)&(d<=6)&(Y<0);an=np.where(Y<topo,np.abs(np.arctan2(X,topo-Y))*w/2,w*.785+(Y-topo))/9+.5;k=np.floor(an);r=np.random.RandomState(seed).rand(99)      # contada do alto para os dois lados
    t=.62+(r[(k*2+(X>0)*(k>0)+40).astype(int)%99]-.5)*.32-.10*X/w-.14*(d>4.6)+(fbm(W,H,5,5,seed,2)-.5)*.3;t=np.where((an-k)<.12,.10,t);projeta(o,b|g,3,4,.6,4);o[b]=tinta(np.clip(t,.03,.98),degrau,.12)[b]
    if aberta:interior(o,g,X,Y,w,h,seed,aberta)
    else:
        q=np.floor((X+w/2)/4.6);t=.50+(r[(q+7).astype(int)%99]-.5)*.30+(ruido(W,H,3,15,seed+1)-.5)*.42-.12*X/w;t=np.where(((X+w/2)/4.6-q)<.2,.06,t);t=np.where(d<0,t,t);e=nd.distance_transform_edt(g);t=np.where(e<2.2,t-.24,t)
        if tipo=='almofada':   # moldura de madeira com quadros rebaixados
            fu=((X+w/2)/w*2)%1;fv=((Y+h)/h*3)%1;du=np.minimum(fu,1-fu)*w/2;dv=np.minimum(fv,1-fv)*h/3;k=np.round(np.minimum(du,dv),3);t=np.where(k<2,.66-.1*X/w+(ruido(W,H,6,6,seed+1)-.5)*.2,np.where(k<3,np.where((fu<.5)==(du<=dv),.10,.16),np.where(k<4,.72,.44+(ruido(W,H,3,12,seed+2)-.5)*.3)));t=np.where(e<1.6,.12,t)
        if tipo=='z':
            for y0,y1 in ((-h*.20,-h*.20),(-h*.68,-h*.68),(-h*.24,-h*.64)):k=Y-(y0+(y1-y0)*(X+w/2)/w);t=np.where((np.abs(k)<2.4)&(e>1),.80-.12*k,np.where((k>=2.4)&(k<3.6)&(e>1),.08,t))
        o[g]=tinta(np.clip(t,.03,.96),p,.12)[g]
        for c in (-h*.24,-h*.66) if not tipo else ():z=g&(np.abs(Y-c)<1.6)&(e>1);o[z]=tinta(np.clip(.62-.3*(Y-c)/1.6-.2*((X.astype(int)%6)==0),.05,.95),ferro,.05)[z]
        z=np.hypot(X-w*.28,Y+h*.40);q=(np.abs(z-2.2)<.9);o[q]=[*OURO[3],255]
        if visor:z=(np.abs(X)<=w*.17)&(Y>-h*.88)&(Y<-h*.70);o[z]=tinta(np.full((H,W),.82),VIDRO,.3)[z];z=z&(X.astype(int)%3==0);o[z,:3]=VIGA[0]
    q=(np.abs(X)<=w/2+8)&(Y>=0)&(Y<4);o[q]=tinta(np.clip(.86-.17*Y+(ruido(W,H,8,3,seed+6)-.5)*.3,.04,.99),degrau,.1)[q]
    if L is not None:L.append((x,y-h*.5,46 if aberta else 30,'ffb458',.95 if aberta else .35))
def interior(o,g,X,Y,w,h,seed,tipo):
    """o que se vê pela porta aberta: parede de tábuas ao fundo, chão que foge, lamparina acesa e a mobília da casa. tipo: 'taverna' ou 'caca'"""
    H,W=o.shape[:2];ch=-h*.27;pw=w*.30;tt=-h*.86;Q=pal('140a0e 2a120e 4a2112 74391a a8622a d8983f fbd07c');lu=np.hypot(X/(w*.62),(Y+h*.62)/(h*.60))
    # sala em perspectiva: parede do fundo menor, laterais na sombra, chão claro que abre para a porta
    f=np.clip((Y-ch)/-ch,0,1);u=pw+(w*.5-pw)*f;fd=(np.abs(X)<pw)&(Y<ch);la=(np.abs(X)>=pw)&(Y<ch+(np.abs(X)-pw)/np.maximum(1,w*.5-pw)*-ch);pi=~fd&~la
    t=.72-.40*lu+(ruido(W,H,3,18,seed+21)-.5)*.14;t=np.where(np.abs((((X+w)/4.4)%1))<.2,t-.15,t)
    tl=.27-.10*(np.abs(X)-pw)/np.maximum(1,w*.5-pw)-.08*(X>0)+(ruido(W,H,2,14,seed+23)-.5)*.10;tl=np.where(np.abs((Y+h*.5)/(1+(np.abs(X)-pw)/(w*.5))/7.%1)<.14,tl-.10,tl)
    tp=.66-.34*np.abs(X)/w-.10*f+(ruido(W,H,9,2,seed+22)-.5)*.16;tp=np.where(np.abs((X/np.maximum(1,u)*3.)%1)<.13,tp-.26,tp)
    t=np.where(fd,t,np.where(la,tl,tp));t=np.where((np.abs(np.abs(X)-pw)<.7)&(Y<ch),.06,t);t=np.where((np.abs(Y-ch)<.7)&(np.abs(X)<pw),.05,t);t=np.where(Y<tt,np.minimum(t,.10+.1*(np.abs(X/6.)%1<.4)),t);o[g]=tinta(np.clip(t,.03,.97),Q,.10)[g]
    def bota(m,k):o[m&g]=tinta(np.full((H,W),k),Q,.0)[m&g]
    lx=w*.02;ly=-h*.74;bota((np.abs(X-lx)<.6)&(Y<ly),.10);z=np.abs(X-lx)+np.abs(Y-ly-2)<4.2;bota(z,.30);z=np.hypot(X-lx,Y-ly-2)<2.2;o[z&g]=[255,244,190,255]
    if tipo=='caca':  # suporte com lanças e um escudo na parede; mesa com mapa
        for i,x in enumerate((-w*.25,-w*.13)):bota((np.abs(X-x)<.8)&(Y<ch+3)&(Y>-h*(.62+.05*i)),.14);bota((np.abs(X-x)+np.abs(Y+h*(.64+.05*i))*.6<2.2),.62)
        z=np.hypot(X-w*.17,Y+h*.52);bota(z<5.4,.16);bota(z<4,.50);bota(z<1.5,.86)
        bota((X>w*.02)&(X<w*.46)&(np.abs(Y-ch+5)<1.3),.18);bota((np.abs(X-w*.10)<1)&(Y>ch-5)&(Y<ch+5),.12);bota((X>w*.12)&(X<w*.34)&(np.abs(Y-ch+6.6)<.8),.92)
    else:  # balcão com canecas, prateleira de garrafas e um banco
        bota((X>-w*.28)&(X<w*.26)&(np.abs(Y+h*.50)<.8),.10)
        for i,x in enumerate(np.arange(-w*.24,w*.24,2.9)):bota((np.abs(X-x)<1)&(Y<-h*.50)&(Y>-h*(.58+.03*(i%2))),(.86,.30,.62,.20)[i%4])
        z=(X>-w*.46)&(X<w*.12)&(Y>ch-8)&(Y<ch+2);bota(z,.36);bota(z&(np.abs((X+w)%4.4)<1),.14);bota(z&(Y>ch+.5),.12);bota((X>-w*.48)&(X<w*.14)&(np.abs(Y-ch+9)<1.2),.66)
        for x in (-w*.30,-w*.06):bota((np.abs(X-x)<1.8)&(Y<ch-10)&(Y>ch-14),.88)
        bota((np.abs(X-w*.30)<3.4)&(np.abs(Y-ch-2)<.9),.60);bota((np.abs(np.abs(X-w*.30)-2.4)<.7)&(Y>ch+2)&(Y<ch+7),.12)
def toldo(w,h,seed,p1,p2,larg=9,barra=5,fundo=.0):
    """toldo de lona listrada, com barriga entre as varas e barra em bicos. Devolve só o pano"""
    H=h+barra+6;o=vazio(w,H);yy,xx=grade(w,H);u=xx/(w-1.);v=yy/h;fuga=1-.10*(1-np.clip(v,0,1));X=(xx-w/2)/fuga+w/2;k=np.floor(X/larg);f=X/larg-k;yb=h+2.2*np.sin(np.pi*((u*3)%1))-2;m=(yy>=2+1.4*np.sin(np.pi*u*3))&(yy<yb)&(X>=0)&(X<w);ba=(yy>=yb)&(yy<yb+barra*np.sqrt(np.clip(1-(2*f-1)**2,0,1)))&(X>=0)&(X<w)
    t=.74-.34*v+.10*np.sin(f*6.28)+(fbm(w,H,16,9,seed,2)-.5)*.34;t=np.where(ba,.50-.1*(yy-yb)/barra,t);z=(k%2==0)
    for q,p in ((z,p1),(~z,p2)):o[(m|ba)&q]=tinta(np.clip(t,.04,.98),p,.12)[(m|ba)&q]
    e=m&(yy>=yb-1);o[e,:3]=(o[e,:3]*.66).astype(np.uint8);return contorna(o,CONT)
def placa_de_loja(signo,seed,p=VIGA):
    """tábua pendurada num braço de ferro, com o ofício recortado em ouro velho"""
    W,H=40,40;o=vazio(W,H);yy,xx=grade(W,H);o[4:6,3:36]=[*CHUMBO[3],255];o[4,3:36]=[*CHUMBO[4],255];q=np.abs(np.hypot(xx-4,yy-16)-11)<1;q&=(xx>4)&(yy<16);o[q]=[*CHUMBO[2],255]
    for x in (13,30):
        for y in range(6,11):o[y,x]=[*CHUMBO[4 if y%2 else 1],255]
    m=quebra(np.pad((np.abs(xx-21.5)<13)&(np.abs(yy-23)<12)&(np.abs(xx-21.5)+np.abs(yy-23)<21),3),seed,.8,7)[3:-3,3:-3];t=.52+(ruido(W,H,14,3,seed)-.5)*.5-.012*(yy-23);o[m]=tinta(np.clip(t,.05,.95),p,.1)[m];e=m&~nd.binary_erosion(m,iterations=1);o[e,:3]=OURO[2];X=xx-21.5;Y=yy-23
    if signo=='bigorna':s=(np.abs(Y+3.6)<2.3)&(X>-5)&(X<8.5)|(X<=-5)&(X>-11)&(Y>-6)&(Y<-1.4+(X+5)*.75)|(np.abs(X-1.5)<2.6)&(Y>-2)&(Y<3)|(np.abs(Y-4.4)<2)&(np.abs(X-1.5)<6.6)
    elif signo=='frasco':s=(np.hypot(X,Y-2.5)<5.6)|(np.abs(X)<2)&(Y>-9)&(Y<0)|(np.abs(X)<3.4)&(np.abs(Y+8.4)<1)
    elif signo=='estrela':a=np.arctan2(X,-Y);r_=np.hypot(X,Y);s=r_<9.4*(.42+.58*np.abs(np.cos(a*2))**3)
    elif signo=='caneca':s=(np.abs(X+1)<5)&(np.abs(Y-1)<6)|((np.abs(np.hypot(X-5,Y-1)-3.4)<1.1)&(X>4))|(np.hypot(X+1,(Y+6)*1.6)<5)
    elif signo=='alvo':r_=np.hypot(X,Y);s=(r_<2)|(np.abs(r_-5)<1.1)|(np.abs(r_-8.4)<.9)
    else:s=(np.abs(X)<1.4)&(np.abs(Y)<8)|(np.abs(Y+2)<1.4)&(np.abs(X)<5)
    s&=nd.binary_erosion(m);o[s]=tinta(np.clip(.80-.03*(X+Y)*1.2,.1,.98),OURO,.1)[s];return contorna(o,CONT)
# ---------- casas ----------
from scipy.spatial import cKDTree
class Casa:
    """fachada de frente. x conta do canto esquerdo da parede, y da soleira para cima (negativo). luzes: (x do meio, y, raio, cor, força)"""
    def __init__(s,w,seed,parede=52,beira=12,teto=52,folga=16):
        s.w=w;s.seed=seed;s.MX=beira+folga;s.W=w+2*s.MX;s.H=parede+teto+90;s.y0=s.H-10;s.o=vazio(s.W,s.H);s.parede=parede;s.L=[];s.beira=beira
    def X(s,x):return x+s.MX
    def Y(s,y):return y+s.y0
    def ret(s,x0,x1,y0,y1):yy,xx=grade(s.W,s.H);return (xx>=s.X(x0))&(xx<s.X(x1))&(yy>=s.Y(y0))&(yy<s.Y(y1))
    def pol(s,P,seed=None,a=1.4,d=11):return forma(s.W,s.H,[(s.X(x),s.Y(y)) for x,y in P],seed,a,d,reta=True)
    def muro(s,x0,x1,y0,y1,p=PED,alt=(8,12),larg=(12,25),seed=0):
        m=quebra(s.ret(x0,x1,y0,y1),s.seed+seed,1.2,9);z=s.ret(-99,s.w+99,y1-5,y1+4);m=np.where(z,s.ret(x0,x1,y0,y1),m);a=alvenaria(m,s.seed+seed+1,p,alt,larg,.2,1.8);s.o[m]=a[m];b=m&~nd.binary_erosion(m);s.o[b,:3]=p[0];return m
    def cal(s,x0,x1,y0,y1,cai=.30,p=REB,seed=0):m=s.ret(x0,x1,y0,y1);a=reboco(m,s.seed+seed+11,p,cai=cai);s.o[m]=a[m];return m
    def v(s,x0,y0,x1,y1,e=2.6,k=0):viga(s.o,s.X(x0),s.Y(y0),s.X(x1),s.Y(y1),e,abs(s.seed+k+int(x0*3+y0*7+x1)))
    def enxaimel(s,x0,x1,y0,y1,passo=30,cruz=(),k=0,e=2.5,em=None):
        """esteios, barrotes e escoras; cruz: quais panos levam escora em X (1), para um lado (2) ou para o outro (3). em: onde fica cada esteio, para ladear porta e janela"""
        n=max(1,round((x1-x0)/passo));xs=list(em) if em else [x0+(x1-x0)*i/n for i in range(n+1)];n=len(xs)-1
        for i,t in enumerate(cruz):
            if t and i<n:
                a,b=xs[i]+2,xs[i+1]-2
                if t in (1,2):s.v(a,y1-2,b,y0+2,1.9,k+i)
                if t in (1,3):s.v(a,y0+2,b,y1-2,1.9,k+i+5)
        for i,x in enumerate(xs):s.v(x,y0,x,y1,e,k+i+20)
        s.v(x0-1,y0+1,x1+1,y0+1,e,k+40);s.v(x0-1,y1-1,x1+1,y1-1,e,k+41);return xs
    def teto_largo(s,x0,x1,yb,alto,p,recuo=16,cai=3.,musgo=.24,h=(4.6,7.6),k=0):
        """água de telhado virada para a rua: beiral que abre, cumeeira cedida no meio, tábua do beiral e a sombra dela na parede"""
        yy,xx=grade(s.W,s.H);u=np.clip((s.Y(yb)-yy)/alto,0,1);a=s.X(x0)-s.beira+(recuo+s.beira)*u**.82;b=s.X(x1)+s.beira-(recuo+s.beira)*u**.82;c=(s.X(x0)+s.X(x1))/2;l=(x1-x0)/2;top=s.Y(yb-alto)+cai*(1-((xx-c)/l)**2);bx=s.Y(yb)+2.0*((xx-c)/(l+s.beira))**2*1.2;m=(xx>=a)&(xx<=b)&(yy>=top)&(yy<bx);m=quebra(m,s.seed+k+31,.9,8)
        f=nd.binary_dilation(m,iterations=1)&(yy>=bx-1)&(yy<bx+3)&(xx>=a)&(xx<=b);projeta(s.o,m|f,5,11,.52,5);t=telhado(m,s.seed+k+33,p,*h,musgo=musgo,cai=cai);s.o[m]=t[m];s.o[f]=tinta(np.clip(.40-.2*(yy-bx)/3,.05,.9),VIGA,.1)[f];cumeeira(s.o,s.X(x0)+recuo-3,s.X(x1)-recuo+3,s.Y(yb-alto)+1,s.seed+k+35,p,3.2,cai);s.contorno(m|f);return m
    def oitao(s,x0,x1,yb,alto,p,k=0,cai=.24,vigas=1,aba=9,pedra=None):
        """empena de frente para a rua: triângulo de parede com as duas águas do telhado vistas de topo"""
        c=(x0+x1)/2;m=s.pol([(x0,yb),(x1,yb),(c,yb-alto)]);a=reboco(m,s.seed+k+51,cai=cai) if pedra is None else alvenaria(m,s.seed+k+51,pedra,(9,13),(14,28),.2,1.8);s.o[m]=a[m]
        if vigas:
            s.v(c,yb-alto+6,c,yb,2.4,k+3);s.v(x0+2,yb-1,x1-2,yb-1,2.6,k+4);h=yb-alto*.46;l=(x1-x0)/2*.54;s.v(c-l,h,c+l,h,2.2,k+5);s.v(c-l*1.4,yb-2,c-3,h+1,1.8,k+6);s.v(c+l*1.4,yb-2,c+3,h+1,1.8,k+7)
        yy,xx=grade(s.W,s.H);e=np.zeros_like(m)
        for d in (-1,1):
            X=(xx-s.X(c))*d;L=(x1-x0)/2+aba;Al=alto*(1+aba/((x1-x0)/2));y=s.Y(yb-alto-5)+X*Al/L+4.0*np.sin(np.pi*np.clip(X/L,0,1))*.9;z=(X>=-1)&(X<=L)&(yy>=y-5)&(yy<y+4);z=quebra(z,s.seed+k+d,.8,7);e|=z
        projeta(s.o,e,3,7,.54,4);t=telhado(e,s.seed+k+61,p,4.4,4.8,7.,musgo=.2);s.o[e]=t[e];y=np.zeros_like(xx)
        for d in (-1,1):X=(xx-s.X(c))*d;L=(x1-x0)/2+aba;Al=alto*(1+aba/((x1-x0)/2));y=s.Y(yb-alto-5)+X*Al/L+4.0*np.sin(np.pi*np.clip(X/L,0,1))*.9;z=(X>=-1)&(X<=L)&(yy>=y+3)&(yy<y+6)&(yy>y0_(s,yb,alto));s.o[z]=tinta(np.clip(.62-.2*(yy-y-3)/3+(ruido(s.W,s.H,9,9,s.seed+k)-.5)*.4,.05,.95),VIGA,.1)[z]
        s.contorno(e);return m
    def contorno(s,m):
        b=nd.binary_dilation(m)&~m;z=b&(s.o[...,3]>0);s.o[z,:3]=(s.o[z,:3]*.42).astype(np.uint8)
    def chamine(s,x,yb,alto,w=14,k=0,p=PED):
        """chaminé de pedra que nasce do telhado, com o chapéu; guarda a boca em s.fumo"""
        m=s.ret(x-w/2,x+w/2,yb-alto,yb);a=alvenaria(m,s.seed+k+71,p,(6,9),(7,13),.2,1.2);t=vazio(s.W,s.H);t[m]=a[m];q=s.ret(x-w/2-2,x+w/2+2,yb-alto-3,yb-alto+2);yy,xx=grade(s.W,s.H);t[q]=tinta(np.clip(.8-.14*(yy-s.Y(yb-alto-3))-.02*(xx-s.X(x)),.05,.98),p,.1)[q];z=s.ret(x+w/2-4,x+w/2+2,yb-alto-3,yb);z&=t[...,3]>0;t[z,:3]=(t[z,:3]*.74).astype(np.uint8);t=contorna(t,CONT)[1:-1,1:-1];z=t[...,3]>0;s.o[z]=t[z];s.fumo=(x-s.w/2,yb-alto-4)
    def janela(s,x,y,w=15,h=19,k=0,**q):janela(s.o,s.X(x),s.Y(y),w,h,s.seed+k+int(x),s.L,**q)
    def porta(s,x,w=24,h=45,k=0,y=0,**q):porta_(s.o,s.X(x),s.Y(y),w,h,s.seed+k+int(x),L=s.L,**q)
    def placa(s,signo,x,y,k=0):s.placas=getattr(s,'placas',[])+[(placa_de_loja(signo,s.seed+k),s.X(x),s.Y(y))] # entra por cima da hera, em pronta()
    def prega(s,a,x,y,dx=3,dy=5,k=.55):na_parede(s.o,a,int(s.X(x)-a.shape[1]/2),int(s.Y(y)-a.shape[0]),dx,dy,k)
    def pronta(s,verde=.0):
        """fecha com contorno e devolve (peça, luzes em relação ao meio e à soleira). Sem `gasta`: as tiras de 1 px que envelhecem uma ruína partem porta e janela ao meio"""
        o=s.o
        if verde:hera(o,s.seed+91,T_VRD[1:],verde,(4,26),cheia=.8)
        for a,x,y in getattr(s,'placas',()):na_parede(o,a,x,y,3,5,.55)
        o=contorna(o,CONT);h,w=o.shape[:2];return o,[(x-s.W/2,y-s.y0,r,c,f) for x,y,r,c,f in s.L],h-1-s.y0
def y0_(s,yb,alto):return s.Y(yb-alto-9)
# ---------- a ruptura e a fonte ----------
RUP=pal('241046 4a1e8e 7a3cd8 a874ff 7ce8ff d8fbff');W_R,H_R=62,86
def fenda(k=0.,W=W_R,H=H_R,seed=5):
    """contorno da ruptura: rasgo alto de beira quebrada. k abre ou fecha a boca, em px"""
    yy,xx=grade(W,H);n=(linha(H,9,seed,3,g=.7)-.5)*13;m=(linha(H,5,seed+1,2)-.5)*7;v=(np.arange(H)-H/2)/(H/2-2);l=np.clip(1-np.abs(v)**2.1,0,1)**.75*(W/2-8)+k;X=xx-W/2-n[:,None]*.6-np.where(xx>W/2,m[:,None],-np.roll(m,13)[:,None])
    return (np.abs(X)<l[:,None])&(np.abs(v)[:,None]<1),l
def mundo(i,W=W_R,H=H_R):
    """o que se vê pela ruptura: 0 selva de dinossauro, 1 cidade de outro planeta, 2 deserto com pirâmides, 3 gelo e auroras"""
    yy,xx=grade(W,H);C=[('16423e 2c6e54 6aa860 c0d06a f8e890','0a2220 123a2c 1e5a38 34803e'),('0e0a34 2a1660 5a2a98 a848b8 f088b8','07061e 14103e 26206a 3e3aa0'),('8a3a1c c8662c ec9c44 fcd078 fff0b8','4a1c14 74301a a44e24 cc7a34'),('0a1c44 163a70 2a6a9c 5cb0c4 c4f0e8','0a1a34 1c3a5c 3e6c8e 86b4c8')][i];o=tinta(np.clip(yy/H*.95+(fbm(W,H,30,8,31+i,3)-.5)*.24,0,.99),pal(C[0]),.5);q=pal(C[1]);P=lambda m,c:o.__setitem__(m,[*c,255])
    b=H*.60
    if i==0: # vulcão, copas e o pescoço comprido
        z=(yy>b-34+np.abs(xx-50)*1.1)&(yy<b+10)&(yy>b-26+(np.abs(xx-50)<6)*2);o[z]=tinta(np.clip(.62-(xx-50)/46+(fbm(W,H,5,16,9,2)-.5)*.5,.05,.95),pal('123a36 1c4c42 2a6450 44805c'),.3)[z];P((np.hypot(xx-50,yy-b+30)<5)&(fbm(W,H,5,5,3,2)>.4),pal('f8a040')[0])
        t=vazio(W,H);tubo(t,[(8,b+22,9),(20,b+8,8),(27,b-6,3.4),(30,b-20,2.6),(36,b-27,2.4),(42,b-26,2.2)],q[:4],3,casca=.2);cola(o,t,0,0)
        for x,r in ((4,12),(20,10),(46,14),(62,11),(74,13)):folhagem(o,x,b+16+x%5,r,9,pal('0c2a20 164430 246a3c 3e8c46 74b45a'),x)
    elif i==1: # duas luas e agulhas acesas
        for x,y,r,c in ((52,26,9,'f8d0e8'),(27,20,5.6,'a8f0ff')):z=np.hypot(xx-x,yy-y)<r;o[z]=tinta(np.clip(.9-((xx-x)+(yy-y))/r*.3,.1,.99),rampa('8a4a9a',c,5),.2)[z]
        r=random.Random(4)
        for x,h_,w in ((10,30,7),(22,48,6),(33,24,9),(44,56,7),(55,34,8),(66,42,6)):
            z=(np.abs(xx-x)<w/2*np.clip((yy-(b+14-h_))/12,.15,1))&(yy>b+14-h_);o[z]=tinta(np.clip(.6-(xx-x)/w*.9,.05,.95),q,.1)[z]
            for _ in range(9):a,c=x+r.randrange(-2,3),int(b+14-r.random()*h_*.7);o[c,min(W-1,a)]=[*pal(r.choice(('78f0ff','f8f0a0','ff80d0')))[0],255]
    elif i==2:
        z=np.hypot(xx-20,yy-30)<8;P(z,pal('fff8dc')[0])
        for x,h_ in ((52,32),(26,20)):z=(yy>b+8-h_+np.abs(xx-x)*.8)&(yy<b+10);o[z]=tinta(np.where(xx<x+(yy-b)*.1,.85,.25)-.02*(yy%4<1)*8,q,.05)[z]
    else:
        for k in range(3):y=20+k*9+7*np.sin(xx/11+k*2);z=(yy>y)&(yy<y+7)&(bay(H,W)<.55-(yy-y)/14);o[z]=[*pal(('7cf0c0','58d8d0','a0b8ff')[k])[0],255]
        for x,h_ in ((14,30),(36,44),(60,34)):z=(yy>b+10-h_+np.abs(xx-x)*1.5)&(yy<b+14);o[z]=tinta(np.where(xx<x-(yy%5-2)*.6,.9,.35),q,.1)[z]
    z=yy>b+9+3*np.sin(xx/9+i);o[z]=tinta(np.clip(.55-(yy-b-9)/44+(fbm(W,H,12,5,41+i,2)-.5)*.5,.03,.97),q,.2)[z];return o
def ruptura_quadros():
    """(mundos que se revezam, beira que faísca). O mundo troca em pontilhado; a beira anda em 6 quadros"""
    M=[mundo(i) for i in range(4)];m,_=fenda();d=nd.distance_transform_edt(m);b=bay(H_R,W_R);L=[]
    for i in range(4):
        for f in (0,0,0,.33,.67):o=np.where((b<f)[...,None],M[(i+1)%4],M[i]).copy();o[~m]=0;z=m&(d<5)&(b<.62-d*.11);o[z,:3]=RUP[3];L.append(o)
    B=[]
    for q in range(6):
        n,l=fenda(1.1*math.sin(q/6*6.283),seed=5);e=nd.binary_dilation(m|n,iterations=1)&~nd.binary_erosion(m&n,iterations=1);g=nd.binary_dilation(m|n,iterations=4)&~m;o=vazio(W_R,H_R);z=g&(b>.55)&(ruido(W_R,H_R,6,6,61+q)>.42);o[z]=[*RUP[2],255];o[e]=[*RUP[4],255];z=e&(ruido(W_R,H_R,5,7,71+q)>.52);o[z]=[*RUP[5],255];z=nd.binary_dilation(e)&~e&~m;o[z]=[*RUP[3],255];r=random.Random(81+q)
        for _ in range(5): # raios que escapam
            a=r.randrange(14,H_R-14);xs=np.where(e[a])[0]
            if len(xs):
                s=r.choice((-1,1));x=xs[0] if s<0 else xs[-1];y=a
                for _ in range(r.randrange(4,9)):
                    x+=s;y+=r.choice((-1,0,0,1))
                    if 0<=x<W_R and 0<=y<H_R:o[y,x]=[*RUP[r.choice((4,5))],255]
        B.append(o)
    return np.concatenate(L,1),len(L),np.concatenate(B,1)
def anel(R=46,esp=13,seed=9):
    """anel de pedra lavrada que segura a ruptura: aduelas com runas, partido no alto à direita. Devolve a peça e as pedras que ficaram no ar"""
    S=2*R+30;c=S/2;o=vazio(S,S);yy,xx=grade(S,S);d=np.hypot(xx-c,(yy-c));a=np.arctan2(yy-c,xx-c);dr=d+(fbm(S,S,14,14,seed,2)-.5)*3;m=(dr<R)&(dr>R-esp);n=15;k=np.floor((a+math.pi)/6.2832*n);f=(a+math.pi)/6.2832*n-k;r=np.random.RandomState(seed).rand(n+1);foi=(a>-1.12)&(a<-.36)
    t=.52+(r[k.astype(int)%n]-.5)*.24-.34*((xx-c)+(yy-c)*1.2)/(R*2.2)*1.1+(fbm(S,S,8,8,seed+1,3)-.5)*.42;t=np.where(R-dr<2.4,t+.20,t);t=np.where(dr<R-esp+2.6,t-.20,t);t=np.where(np.minimum(f,1-f)*6.2832*R/n<1.1,.05,t);z=m&~foi;o[z]=tinta(np.clip(t,.03,.98),PED,.12)[z]
    for i in range(n): # runa em cada pedra
        an=(i+.5)/n*6.2832-math.pi
        if -1.2<an<-.3:continue
        X=c+math.cos(an)*(R-esp/2);Y=c+math.sin(an)*(R-esp/2);rr=random.Random(seed+i);P=[(X+rr.uniform(-3,3),Y+rr.uniform(-3,3)) for _ in range(4)]
        for (x0,y0),(x1,y1) in zip(P,P[1:]):
            for j in range(7):x,y=int(x0+(x1-x0)*j/6),int(y0+(y1-y0)*j/6);o[y,x,:3]=RUP[4 if i%4 else 3];o[y+1,x,:3]=(o[y+1,x,:3]*.6).astype(np.uint8)
    z=o[...,3]>0;b=z&nd.binary_dilation((~z)&foi&(d<R+2),iterations=2);o[b]=tinta(.7+.3*ruido(S,S,4,4,3),PED,.2)[b];trinca(o,seed+2,PED,9,comp=(8,20));o=contorna(o,CONT);hera(o,seed+3,T_VRD[1:],.35,(3,13),cheia=.7);F=[]
    for an,rr,w,h in ((-1.02,R-4,15,12),(-.70,R+2,18,14),(-.40,R-3,12,11),(-.90,R+17,8,7),(-.50,R+18,6,6)):F.append((contorna(bloco(w,h,int(90+rr*7+w),p=PED[1:],gira=int(an*40)),CONT),math.cos(an)*rr,math.sin(an)*rr))
    return o,F
def bacia(seed=3):
    """a bacia redonda da praça: pedra morena, orla de azulejo e degrau largo. Devolve pedra, máscara da água e o canto dela"""
    W,H=236,64;cx,cy=118,H-32;o=vazio(W,H);yy,xx=grade(W,H);degraus_redondos(o,cx,cy+10,114,13,8,PED[1:],seed);T,f,b=degraus_redondos(o,cx,cy,100,12.5,17,PED[1:],seed+1);X=(xx-cx)/100.;an=np.arcsin(np.clip(X,-1,1))*16;k=np.floor(an);r=np.random.RandomState(5).rand(99);z=f&(b>=4)&(b<13);t=.50+(r[(k+50).astype(int)%99]-.5)*.5+(ruido(W,H,3,3,7)-.5)*.3-.25*X;o[z]=tinta(np.clip(t,.03,.99),T_AZU[1:],.1)[z];lo=np.abs((an%1)-.5)*2+np.abs(b-8.5)/4.6;g=z&(lo<.64);o[g]=tinta(np.clip(.6-.3*X+(ruido(W,H,4,3,9)-.5)*.4,.03,.99),OURO,.1)[g];o[f&((np.abs(b-4)<.7)|(np.abs(b-13)<.7)),:3]=PED[2]
    rr=random.Random(seed+4);x=0   # pedra gasta: a borda sobe e desce 1 px de laje em laje, nunca uma linha corrida
    while x<W:
        n=rr.randint(6,15);d=rr.choice((-1,0,0,1))
        if d:o[1:-1,x:x+n]=np.roll(o,d,0)[1:-1,x:x+n]
        x+=n
    ag=((xx-cx)/88.)**2+((yy-cy)/8.8)**2<=1;e=nd.binary_dilation(ag)&~ag;o[e,:3]=PED[1];o[ag]=0;o=contorna(o,CONT)[1:-1,1:-1];ag&=o[...,3]==0;ys,xs=np.where(ag);return o,ag[ys.min():ys.max()+1,xs.min():xs.max()+1],(int(xs.min()),int(ys.min())),(cx,cy)
# ---------- as casas da praça ----------
def torre_redonda(w,h,seed,p=PED,p_t=T_ROX,cone=64,aba=9,k=0,folga=16):
    """torre redonda com telhado em cone: a pedra e as telhas escurecem para o lado de lá. Devolve (Casa com o desenho, linha do beiral)"""
    s=Casa(w,seed,parede=h,beira=aba,teto=cone+16,folga=folga);m=s.ret(0,w,-h,3);a=alvenaria(m,seed+1,p,(8,12),(11,22),.2,1.6);yy,xx=grade(s.W,s.H);u=(xx-s.X(w/2))/(w/2);l=np.clip(1.08-.42*np.clip(u+.15,0,1)**1.4-.16*np.clip(-u-.55,0,1),.4,1.1);s.o[m]=a[m];s.o[m,:3]=np.clip(s.o[m,:3]*l[m][:,None],0,255).astype(np.uint8)
    for y in (-h+4,-h*.48):z=s.ret(-2,w+2,y,y+5);s.o[z]=tinta(np.clip(.78-.34*np.clip(u,0,1)-.12*(yy-s.Y(y))/5+(ruido(s.W,s.H,8,4,seed+2)-.5)*.3,.05,.98),p,.1)[z];z=s.ret(0,w,y+5,y+7);s.o[z,:3]=(s.o[z,:3]*.6).astype(np.uint8)
    c=s.X(w/2);t=np.clip((s.Y(-h+3)-yy)/cone,0,1);L=(w/2+aba)*(1-t)**1.18+1.2;b=s.Y(-h+3)+3.4*np.sqrt(np.clip(1-((xx-c)/(w/2+aba))**2,0,1));m=(np.abs(xx-c)<=L)&(yy<=b)&(yy>s.Y(-h+3)-cone);projeta(s.o,m,4,9,.5,5);q=telhado(m,seed+3,p_t,4.,7.4,8.,musgo=.14);s.o[m]=q[m];v=(xx-c)/np.maximum(1,L);l=np.clip(1.14-.62*np.clip(v+.1,0,1)-.22*np.clip(-v-.6,0,1),.36,1.15);s.o[m,:3]=np.clip(s.o[m,:3]*l[m][:,None],0,255).astype(np.uint8);z=m&(yy>b-2);s.o[z]=[*VIGA[1],255];s.contorno(m);return s
def cristal(h,seed,p=RUP[1:],w=None):
    w=w or int(h*.6);o=cristais2(w+16,h+8,seed,p,4);return recorta(o)
from ceus import cristais2
def casa_da_encantadora(seed=61):
    """torre de telhado roxo: janela de estrela, varanda e cristais que nasceram na pedra"""
    s=torre_redonda(74,84,seed,cone=70,folga=28);s.porta(37,25,47,p=pal('140c20 281838 40285a 5c3e7c 7c5a9e 9c7cbc'));s.janela(9,-18,7,20,aceso=.95);s.janela(65,-18,7,20,aceso=.95)
    yy,xx=grade(s.W,s.H);X=xx-s.X(37);Y=yy-s.Y(-67);r_=np.hypot(X,Y);z=r_<10.5;projeta(s.o,z,2,3,.6,3);s.o[z]=tinta(np.clip(.7-.03*(X+Y),.05,.98),PED,.1)[z];z=r_<8.4;s.o[z]=tinta(np.clip(.95-r_*.06,.05,.99),pal('3a1466 6a2cae a45cf0 dcaaff fff0ff'),.2)[z];a=np.arctan2(X,-Y);e=z&(r_<8.4*(.40+.60*np.abs(np.cos(a*2.5))**2.4))&(r_>1.6);s.o[z&~e,:3]=(s.o[z&~e,:3]*.45).astype(np.uint8);s.L.append((s.X(37),s.Y(-67),46,'b878ff',.75))
    s.placa('estrela',66,-60);return s
def casa_do_alquimista(seed=47):
    """a botica: estufa de vidro no telhado, frascos na vitrine e o alambique de cobre soltando vapor"""
    s=Casa(138,seed,parede=54,teto=66);s.muro(0,138,-15,2,alt=(9,10));s.cal(0,138,-58,-15,p=pal('4a5046 667058 88906e a8ac86 c6c6a0 dedcb8 f0ecd0 fbf8e4'));s.enxaimel(0,138,-58,-14,em=(0,34,76,138));s.teto_largo(0,138,-56,46,T_VRD,k=2,musgo=.34)
    # estufa: meia laranja de vidro com planta de outro mundo por dentro
    yy,xx=grade(s.W,s.H);cx,cy=s.X(92),s.Y(-88);X=(xx-cx)/25;Y=(yy-cy)/27;m=(X*X+Y*Y<1)&(yy<=cy)|(np.abs(xx-cx)<25)&(yy>cy)&(yy<cy+9);projeta(s.o,m,4,6,.55,4);g=tinta(np.clip(.60-.36*X-.22*Y+(fbm(s.W,s.H,10,10,seed,2)-.5)*.4,.03,.98),pal('123236 1e5450 34806c 5cae8c a0dcb0'),.25);s.o[m]=g[m]
    for x,r,c in ((-10,11,0),(6,13,1),(15,8,2)):t=vazio(s.W,s.H);folhagem(t,cx+x,cy-6+c*2,r,10,(pal('2a0c3a 5a1e6a 9a3c94 dc78c0 ffc0e4'),pal('0c2e24 1a5a38 389050 7cc864 d0f09c'),pal('4a1a0c 9a3c14 e07828 ffc060 fff0b0'))[c],seed+c);z=(t[...,3]>0)&m;s.o[z]=t[z]
    for d in (-.66,-.24,.24,.66):z=m&(np.abs(X-d*np.sqrt(np.clip(1-np.clip(Y,-1,0)**2,0,1)))<.035);s.o[z]=[*OURO[3 if d<0 else 2],255]
    z=m&((np.abs(Y+.45)<.03)|(np.abs(yy-cy)<1.2)|(yy>cy+6));s.o[z]=tinta(np.clip(.7-.3*X,.05,.95),OURO,.1)[z];b=nd.binary_dilation(m)&~m;s.o[b]=[*OURO[0],255];z=m&((np.abs(X*1.0+Y*.7+.92)<.035)&(Y<-.30)&(Y>-.78)|(np.abs(X*1.0+Y*.7+.76)<.03)&(Y<-.34)&(Y>-.60));s.o[z]=[214,250,226,255]
    s.porta(55,25,47,p=T_VRD[:6],tipo='almofada');s.janela(17,-15,18,23,arco_=0)
    # vitrine: prateleira de frascos acesos
    q=s.ret(82,132,-42,-14);projeta(s.o,q,2,3,.6,3);s.o[q]=tinta(np.clip(.6+(ruido(s.W,s.H,9,3,seed)-.5)*.4,.05,.95),VIGA,.1)[q];q=s.ret(85,129,-39,-16);s.o[q]=tinta(np.clip(.95-np.hypot((xx-s.X(107))/34,(yy-s.Y(-28))/18)*.6,.05,.98),pal('2a1810 5a3018 9c5c24 dca044 fcd880'),.3)[q];z=s.ret(85,129,-28,-26);s.o[z]=[*VIGA[2],255]
    C=(('1c6a4a','a8ffc8'),('8a1c3c','ffa8a0'),('2a4ab8','b8dcff'),('8a5a10','fff098'),('6a2a9a','f0b8ff'),('1c7a8a','b0fff4'))
    for i in range(6):
        for y in (-28,-16):
            if (i*7+int(-y))%5!=1:v=CASA_FR(('bojo','alto','pote','gota')[(i+y//12)%4],C[(i*2-y)%6]);v=v[-11 if y==-28 else -10:];cola(s.o,v,int(s.X(86+i*7.3)),int(s.Y(y)-v.shape[0]))
    s.L.append((s.X(107),s.Y(-28),70,'ffc070',.9));s.placa('frasco',128,-62);s.chamine(16,-88,24,12);return s
def CASA_FR(tipo,c):
    P=dict(bojo=(1,1,1,1,2,3,3,3,3,2),alto=(1,1,1,2,2,2,2,2,2,2,2),pote=(2,2,1,3,3,3,3,3),gota=(1,1,1,1,1,2,3,3,2))[tipo];h=len(P);w=9;o=vazio(w,h);q=rampa(c[0],c[1],5)
    for y,l in enumerate(P):
        for x in range(-l,l+1):o[y,4+x]=[*(VIGA[5] if y<1 else q[min(4,max(0,int(3-x*.8-(y<h*.4)*1.5)))]),255]
    return contorna(o,'20141a')[1:-1]
def forja(seed=71):
    """a forja aberta para a rua: três esteios de pedra, telhado de ocre, fornalha acesa e o canto de uma asa de metal de outro mundo como coifa"""
    s=Casa(168,seed,parede=58,teto=52);m=s.ret(6,162,-58,2);yy,xx=grade(s.W,s.H);a=alvenaria(m,seed+1,pal('16101a 261c28 3a2c36 524048 6c565a 886e6c'),(8,12),(13,26),.2,1.8);s.o[m]=a[m]
    # fornalha com boca em arco
    f=s.pol([(62,2),(62,-34),(70,-46),(80,-62),(108,-62),(118,-46),(126,-34),(126,2)],seed+3);projeta(s.o,f,6,4,.5,5);a=alvenaria(f,seed+4,PED[:8],(8,12),(11,21),.22,2.);s.o[f]=a[f];b=f&~nd.binary_erosion(f);s.o[b,:3]=PED[0]
    c=s.pol([(66,-40),(72,-54),(82,-66),(106,-66),(116,-54),(122,-40)],seed+5);t=.66-.012*(xx-s.X(80))-.010*(yy-s.Y(-54))+(fbm(s.W,s.H,18,9,seed+6,3)-.5)*.5;projeta(s.o,c,4,5,.5,4);s.o[c]=tinta(np.clip(t,.04,.98),pal('1a2430 2c3e4c 46606e 6a8a94 9cb8bc d4e8e4'),.12)[c];z=c&((np.abs((xx-s.X(94))/np.maximum(.2,1-(s.Y(-40)-yy)/70)/9%1-.5)<.06)|(np.abs(yy-s.Y(-47))<.8));s.o[z,:3]=(s.o[z,:3]*.55).astype(np.uint8)
    X=xx-s.X(94);Y=yy-s.Y(-7);topo=-20;v=(np.abs(X)<20)&(Y<0)&((Y>=topo)|(np.hypot(X,(Y-topo)*1.25)<20));d=nd.distance_transform_edt(~v);e=(d>0)&(d<=6)&(Y<3)&f;an=np.where(Y<topo,np.arctan2(topo-Y,X)*20,np.where(X>0,-(Y-topo),62.8+(Y-topo)));k=np.floor(an/8);r_=np.random.RandomState(seed+8).rand(99)
    t=.60+(r_[(k+40).astype(int)%99]-.5)*.34-.14*(d>4.4)-.12*X/20+.10*(Y<topo)+(fbm(s.W,s.H,5,5,seed+8,2)-.5)*.34;t=np.where((an/8-k)<.13,.08,t);projeta(s.o,e|v,3,4,.55,4);s.o[e]=tinta(np.clip(t,.03,.98),pal('1a1214 3a2422 5e3a2c 8a5a3c b88858 deb884'),.1)[e]
    u=np.clip(-Y/36.,0,1);t=.62-.74*u-.010*np.abs(X)+(ruido(s.W,s.H,7,4,seed+7)-.5)*.16;t=np.where((np.floor((Y+(np.floor(X/9)%2)*3)/6)*6+0*X==0)|(np.abs((Y%7))<1),t-.14,t);s.o[v]=tinta(np.clip(t,.02,.96),pal('0c080e 1a0c10 34120f 5c1e10 8c3412'),.12)[v]
    # brasas: pedaços soltos, cada um com o topo aceso
    rr=random.Random(seed+12)
    for i in range(34):
        bx=rr.uniform(-17,17);by=-1.5-rr.random()**1.6*8*(1-abs(bx)/26);q=rr.uniform(1.8,3.4);z=v&((X-bx)**2/q**2+(Y-by)**2/(q*.72)**2<1);s.o[z]=tinta(np.clip(.52-.22*(Y-by)/q+rr.uniform(-.22,.34),.03,.99),pal('1c0c10 4a1410 8e2410 d2500e ff8c1e ffc64a fff0a0'),.05)[z];z&=(Y-by>q*.35);s.o[z]=[*pal('2a0e10')[0],255]
    for gx in (-14,-7,0,7,14):z=v&(np.abs(X-gx)<1)&(Y>-6);s.o[z]=[*CHUMBO[1],255];z=v&(X-gx>-1.1)&(X-gx<0)&(Y>-6);s.o[z]=[*CHUMBO[3],255]
    z=v&(np.abs(Y+6)<1);s.o[z]=[*CHUMBO[2],255];s.L.append((s.X(94),s.Y(-14),120,'ff8c3c',1.25));s.boca=(94-s.w/2,-10)
    # espadas numa trave de madeira: lâmina com fio e vinco, guarda, cabo e pomo
    z=s.ret(9,57,-47,-43);projeta(s.o,z,2,3,.6,3);s.o[z]=tinta(np.clip(.62-.12*(yy-s.Y(-47))+(ruido(s.W,s.H,9,3,seed+13)-.5)*.4,.05,.95),VIGA,.1)[z]
    for i,x in enumerate((16,27,38,49)):
        L=(27,22,30,20)[i];l=(2.4,3.2,2.2,3.0)[i];x0=s.X(x);D=np.abs(xx-x0);z=(D<=l)&(yy>=s.Y(-41))&(yy<s.Y(-41+L));z&=(s.Y(-41+L)-yy)>D*1.5;projeta(s.o,z,2,2,.6,2);s.o[z]=tinta(np.where(xx<x0-.5,.80,np.where(xx<x0+.6,.30,.52))-.16*(yy-s.Y(-41))/L,pal('1e2432 363f54 56627a 7c8aa0 a6b4c6 ccd8e2'),.05)[z]
        z=(D<=l+3)&(yy>=s.Y(-43))&(yy<s.Y(-41));s.o[z]=tinta(np.clip(.8-.12*(xx-x0),.1,.95),OURO,.05)[z];z=(D<=1.2)&(yy>=s.Y(-50))&(yy<s.Y(-43));s.o[z]=tinta(np.where((yy.astype(int)%2)==0,.7,.3),T_VER if i%2 else VIGA,.05)[z];z=np.hypot(xx-x0,yy-s.Y(-51))<2;s.o[z]=[*OURO[3],255]
    e_=escudo(9,T_AZU[1:],seed+9,2);s.prega(e_,143,-26);s.prega(escudo(7,T_VER[1:],seed+10,1),153,-14)
    for x in (4,58,132,164):s.muro(x-5,x+5,-58,2,PED,(9,13),(12,14),x);s.v(x,-56,x+(9 if x<100 else -9),-44,2.,x+3)
    s.v(-2,-57,170,-57,3.2,1);s.teto_largo(0,168,-56,44,T_OCR,k=2,musgo=.26,cai=4);s.chamine(94,-84,34,24);s.placa('bigorna',160,-62);return s
def taverna(seed=11):
    s=Casa(156,seed,parede=98,teto=58);s.muro(0,156,-18,2,alt=(10,11));s.cal(0,156,-54,-18);s.enxaimel(0,156,-54,-17,em=(0,53,103,156));s.cal(-6,162,-98,-56,seed=3);s.enxaimel(-6,162,-98,-57,k=5,em=(-6,12,50,78,106,144,162),cruz=(2,0,0,0,0,3));s.teto_largo(-6,162,-96,54,T_VER);s.chamine(126,-134,30)
    s.porta(78,30,48,aberta='taverna');s.janela(31,-16,24,25);s.janela(125,-16,24,25)
    for i,x in enumerate((31,64,92,125)):s.janela(x,-66,15,21,flor=FLOR[i%3] if i in(0,3) else None,folhas=T_VRD if i in (0,3) else None)
    s.placa('alvo',156,-100) # o mestre da Casa de Caça atende na porta desde 25/12/2026
    return s
def igreja(seed=83):
    """a igreja: nave de pedra clara com rosácea e portal, e a torre do sino ao lado"""
    P=pal('343040 524c5c 767080 9a94a0 bcb4b8 d8d0cc ece6dc faf6ec');s=Casa(196,seed,parede=74,teto=92);yy,xx=grade(s.W,s.H)
    s.muro(8,60,-128,3,P,(10,14),(13,26),1);n=s.muro(56,190,-66,3,P,(10,14),(15,30),2)
    s.oitao(58,188,-64,78,T_AZU,vigas=0,aba=10,pedra=P)
    for x in (62,93,153,184):CU.contraforte(s.o[:s.y0+3],int(s.X(x)),12,52 if x in(62,184) else 60,seed+x,P,18 if x in (93,153) else 0)
    ro=CU.rosacea(17,seed+3);ro=ro[0] if isinstance(ro,tuple) else ro;s.prega(ro,123,-60);s.L.append((s.X(123),s.Y(-76),84,'d890ff',.9))
    s.porta(123,34,50,degrau=P,p=pal('1c1018 3a1c20 5c2c28 80402e a86440 cc8c58'))
    for x in (77,169):v=CU.vitral(16,34,seed+x);v=v[0] if isinstance(v,tuple) else v;s.prega(v,x,-14);s.L.append((s.X(x),s.Y(-30),56,'ffb878',.7))
    # torre do sino
    for y in (-52,-92,-126):z=s.ret(5,63,y,y+5);projeta(s.o,z,2,4,.6,3);s.o[z]=tinta(np.clip(.84-.05*(yy-s.Y(y))-.0045*(xx-s.X(5))+(ruido(s.W,s.H,9,4,seed)-.5)*.3,.05,.98),P,.1)[z]
    X=(xx-s.X(34))/13;v=(np.abs(X)<1)&(yy<s.Y(-94))&(yy>s.Y(-104)-13*np.sqrt(np.clip(1-X*X,0,1)));s.o[v]=tinta(np.clip(.2+.3*(yy-s.Y(-120))/30,.05,.9),pal('14101e 241e34 3a3250'),.3)[v];e=nd.binary_dilation(v,iterations=3)&~v&(yy<s.Y(-93));s.o[e]=tinta(np.clip(.75-.2*X+(ruido(s.W,s.H,5,5,seed+1)-.5)*.4,.05,.98),P,.1)[e];s.sino=(34-s.w/2,-116)
    s.janela(34,-60,13,24,aceso=.9,moldura=P[1:]);s.janela(34,-16,12,22,aceso=.8,moldura=P[1:]);u=np.clip((s.Y(-126)-yy)/62,0,1);m=(np.abs(xx-s.X(34))<33*(1-u)**1.1)&(yy<s.Y(-125))&(yy>s.Y(-188));t=telhado(m,seed+9,T_AZU,4.4,7.,8.,musgo=.1);s.o[m]=t[m];z=m&(xx>s.X(37));s.o[z,:3]=(s.o[z,:3]*.72).astype(np.uint8);s.contorno(m);return s
# ---------- mobília da rua ----------
def lampiao_da_rua(h=78,seed=3,braco=1):
    """poste de ferro com voluta. Devolve o poste e onde a lanterna pendura, contando do meio e do pé"""
    o=vazio(46,h+4);yy,xx=grade(46,h+4);c=16;m=(np.abs(xx-c)<1.7+(yy>h-10)*1.2+(yy>h-4)*1.8)&(yy>8);o[m]=tinta(np.clip(.62-.24*(xx-c),.05,.95),CHUMBO,.05)[m]
    for y in (20,h-24,h-11):z=(np.abs(xx-c)<3.4)&(np.abs(yy-y)<1.4);o[z]=[*CHUMBO[4],255]
    z=(np.abs(yy-12)<1.2)&(xx>=c)&(xx<c+17);o[z]=[*CHUMBO[3],255];z=(np.abs(np.hypot(xx-c-3,yy-25)-12)<.9)&(xx>c+1)&(yy<22);o[z]=[*CHUMBO[3],255];z=(np.hypot(xx-c,yy-6)<3.2);o[z]=tinta(np.clip(.8-.1*(xx-c+yy-6),.05,.95),OURO,.1)[z];return contorna(o if braco>0 else vira(o),CONT),(c+17-23)*braco,-(h-10)
def lanterna_():
    o=vazio(13,20);yy,xx=grade(13,20);o[0:4,6]=[*CHUMBO[3],255];z=(yy>=4)&(yy<7)&(np.abs(xx-6)<yy-1);o[z]=[*CHUMBO[3],255];z=(yy>=7)&(yy<15)&(np.abs(xx-6)<4.2);o[z]=tinta(np.clip(1.05-np.hypot((xx-6)/7,(yy-11)/9),.1,.99),VIDRO,.2)[z];z=(yy>=7)&(yy<15)&((np.abs(xx-6)>=3.2)&(np.abs(xx-6)<4.6)|(xx==6)&(yy%4==0));o[z]=[*CHUMBO[1],255];z=(yy>=15)&(yy<18)&(np.abs(xx-6)<18-yy+2);o[z]=[*CHUMBO[2],255];return contorna(o,CONT)
def barril(seed,w=20,h=25,p=VIGA,deitado=0):
    o=vazio(w,h);yy,xx=grade(w,h);v=(yy-h/2)/(h/2);l=(w/2-1)*(1-.20*v*v);u=(xx-w/2+.5)/l;m=np.abs(u)<=1;k=np.floor((np.arcsin(np.clip(u,-1,1))+1.6)*3.2);r=np.random.RandomState(seed).rand(20);t=.62-.36*np.clip(u,-.4,1)+(r[k.astype(int)]-.5)*.2+(ruido(w,h,3,9,seed)-.5)*.3;o[m]=tinta(np.clip(t,.03,.97),p,.1)[m]
    for y in (h*.17,h*.80):z=m&(np.abs(yy-y)<1.5);o[z]=tinta(np.clip(.72-.4*u,.05,.95),CHUMBO,.05)[z]
    z=(yy<3)&m;o[z]=tinta(np.clip(.8-.2*u,.05,.95),p,.1)[z];return contorna(o,CONT)
def caixote(seed,w=26,h=22,p=VIGA,carga=None):
    o=vazio(w,h+10);yy,xx=grade(w,h+10);Y=yy-10;m=(Y>=0);t=.56+.16*(np.floor(Y/5.5)%2)+(ruido(w,h+10,11,2.2,seed)-.5)*.4-.006*xx;t=np.where((Y%5.5)<1,.10,t);o[m]=tinta(np.clip(t,.03,.97),p,.1)[m]
    for x in (0,w-4):z=m&(xx>=x)&(xx<x+4);o[z]=tinta(np.clip(.72-.05*(xx-x)+(ruido(w,h+10,3,9,seed+1)-.5)*.3,.05,.95),p,.1)[z]
    if carga is not None: # frutas, peixe, rolo de pano: bolinhas em cor
        r=random.Random(seed)
        for _ in range(int(w*.9)):
            x=r.uniform(3,w-4);y=9-r.random()*5*(1-((x-w/2)/(w/2))**2)-1;c=pal(r.choice(carga));z=np.hypot(xx-x,yy-y)<2.9;o[z]=tinta(np.clip(.72-.13*((xx-x)+(yy-y)),.05,.97),c,.05)[z];e=z&(np.hypot(xx-x,yy-y)>2.2)&(yy>y);o[e,:3]=c[0]
    return contorna(o,CONT)
FRUTA=['6a1018 b42a28 e8604a ffb090','6a4a0c c08a1c f0c848 fff0a0','1c4a1c 3c8a34 80c058 d4f0a0'];PEIXE=['1c3448 3c6a88 88b4c4 e0f4f4','48304c 7c5478 c090b0 f4d8e4'];ESTRANHA=['2a0c4a 6a2cae b878ff f0d8ff','0c3a4a 1c8a98 6ce0e0 e0ffff','4a4a10 9aa020 d8e84c ffffc0']
def saco(seed,w=20,h=20,p=None):
    p=pal('3a2a20 5e4630 866a48 ac8e64 ccb288 e8d6ae') if p is None else p;o=vazio(w,h);yy,xx=grade(w,h);v=yy/h;l=(w/2-1)*np.where(v<.24,.44+.5*np.abs(v-.18),np.clip(.52+1.0*(v-.24),0,1)**.6);u=(xx-w/2+.5)/np.maximum(1,l);m=np.abs(u)<=1;t=.62-.3*u*.8-.2*(v-.5)+(ruido(w,h,4,7,seed)-.5)*.4;t=np.where(np.abs(v-.22)<.045,.12,t);o[m]=tinta(np.clip(t,.03,.97),p,.12)[m];return contorna(o,CONT)
def poco(seed=5):
    """poço de pedra com telhadinho, roldana e balde"""
    s=Casa(46,seed,parede=20,beira=6,teto=30);yy,xx=grade(s.W,s.H);m=s.ret(0,46,-20,3);a=alvenaria(m,seed,PED,(6,8),(8,15),.2,1.2);u=(xx-s.X(23))/23;s.o[m]=a[m];s.o[m,:3]=(s.o[m,:3]*np.clip(1.05-.4*np.clip(u,0,1),0,1)[m][:,None]).astype(np.uint8);z=((xx-s.X(23))/25)**2+((yy-s.Y(-20))/5)**2<1;s.o[z]=tinta(np.clip(.82-.1*u,.05,.98),PED,.1)[z];z=((xx-s.X(23))/19)**2+((yy-s.Y(-20))/3.2)**2<1;s.o[z]=[*pal('0a1420')[0],255]
    for x in (4,42):s.v(x,-20,x,-62,2.,x)
    s.v(4,-50,42,-50,1.6,3);z=s.ret(22,24,-50,-32);s.o[z]=[*pal('b89a68')[0],255];b=barril(3,12,12);cola(s.o,b,int(s.X(17)),int(s.Y(-34)));s.teto_largo(2,44,-58,22,T_VER,recuo=6,cai=1.5,h=(4.,5.4),k=2);hera(s.o,seed+91,T_VRD[1:],.2,(4,26),cheia=.8);cola(s.o,b,int(s.X(17)),int(s.Y(-34)));return s
def banco(w=54,seed=3):
    o=vazio(w,26);s=PED;yy,xx=grade(w,26)
    for x in (6,w-13):z=(xx>=x)&(xx<x+7)&(yy>=11);o[z]=tinta(np.clip(.6-.06*(xx-x)+(ruido(w,26,4,4,seed)-.5)*.3,.05,.95),PED,.1)[z]
    for y,e in ((8,4),(0,3)):z=(yy>=y)&(yy<y+e);t=.7-.14*(yy-y)+(ruido(w,26,15,2,seed+y)-.5)*.5;o[z]=tinta(np.clip(t,.05,.97),VIGA,.1)[z]
    for x in (8,w-11):z=(xx>=x)&(xx<x+3)&(yy<9);o[z]=[*CHUMBO[2],255]
    return contorna(o,CONT)
def mural(seed=7):
    """quadro de avisos com papéis pregados"""
    s=Casa(60,seed,parede=50,beira=5,teto=16);s.v(4,-46,4,3,2.2,1);s.v(56,-46,56,3,2.2,2);m=s.ret(2,58,-44,-14);a=vazio(s.W,s.H);yy,xx=grade(s.W,s.H);t=.44+(ruido(s.W,s.H,17,2.4,seed)-.5)*.5-.2*(((yy-s.Y(-44))%7.5)<1);s.o[m]=tinta(np.clip(t,.03,.95),VIGA,.1)[m];s.v(1,-45,59,-45,2.,5);s.v(1,-13,59,-13,2.,6);r=random.Random(seed)
    for x,y,w,h in ((8,-40,13,16),(24,-38,11,13),(39,-41,14,18),(26,-22,12,8),(9,-22,12,7)):
        z=s.ret(x,x+w,y,y+h);projeta(s.o,z,1,2,.6,3);s.o[z]=tinta(np.clip(.74+(ruido(s.W,s.H,6,6,seed+x)-.5)*.4,.05,.98),pal('9a7c50 c4a878 e0cc9c f4e8c4 fffbe4'),.1)[z]
        for j in range(3,h-2,3):
            l=r.randrange(4,w-3);s.o[int(s.Y(y+j)),int(s.X(x+2)):int(s.X(x+2+l)),:3]=pal('7a5a40')[0]
        s.o[int(s.Y(y+1)),int(s.X(x+w//2)),:3]=T_VER[4]
    s.teto_largo(0,60,-44,14,T_AZU,recuo=5,cai=1,h=(4,5),k=2);return s
def arco_da_rua(seed=5):
    """o arco que liga a praça à rua do mercado: dois pés de pedra, arco baixo e telhadinho"""
    s=Casa(150,seed,parede=92,teto=40);yy,xx=grade(s.W,s.H);c=s.X(75);m=s.ret(0,150,-92,3);r=43;v=(np.abs(xx-c)<r)&(yy>s.Y(-44))|(np.hypot(xx-c,(yy-s.Y(-44))*1.02)<r)&(yy<=s.Y(-44));m&=~v;a=alvenaria(m,seed+1,PED,(10,14),(14,28),.2,1.8);s.o[m]=a[m];d=nd.distance_transform_edt(~v);an=np.arctan2(np.maximum(0,s.Y(-44)-yy),xx-c);k=np.floor(an*r/12);f=an*r/12-k;rr=np.random.RandomState(seed).rand(40);z=m&(d>0)&(d<=11)&(yy<s.Y(-42));t=.68+(rr[k.astype(int)%40]-.5)*.3-.2*(xx-c)/r*.5+(fbm(s.W,s.H,6,6,seed,2)-.5)*.3;t=np.where((f<.10)|(d>10),.06,t);t=np.where(d<2,t+.12,t);s.o[z]=tinta(np.clip(t,.03,.98),PED[1:],.1)[z];z=m&(d<=1.3);s.o[z,:3]=PED[0];espessura(s.o,v,seed+5,6,.30,.52)
    for x0,x1 in ((-3,36),(114,153)):z=s.ret(x0,x1,-46,-41);s.o[z]=tinta(np.clip(.8-.07*(yy-s.Y(-46)),.05,.97),PED,.1)[z]
    s.teto_largo(0,150,-90,30,T_VER,recuo=12,cai=2,k=2,musgo=.3);return s
# ---------- bicho e coisa de outros mundos ----------
P_DINO=pal('14201e 24383a 3a5650 587864 7e9a72 aab884 d8d8a8');P_LISTRA=pal('0e1618 182a30 283e42 3c564e 566e58 748862 9ca27a');P_CHI=pal('4a3a30 847058 bca884 ecdeb8 fffae0');P_SELA=pal('2c0e18 5a1c28 8c2e34 bc5040 e48a58')
def escamas(W,H,seed,tam=5.):
    """pele de placas miúdas: cada célula com a sua altura e o sulco escuro em volta. Devolve (altura, sulco)"""
    r=np.random.RandomState(seed);n=int(W*H/tam**2*1.15);P=np.stack([r.rand(n)*W,r.rand(n)*H],1);yy,xx=grade(W,H);d,i=cKDTree(P).query(np.stack([xx.ravel(),yy.ravel()*1.25/1.25],1),k=2);d=d.reshape(H,W,2);return np.clip(1-d[...,0]/tam,0,1)+.4*r.rand(n)[i[:,0]].reshape(H,W),(d[...,1]-d[...,0])<1.1
def triceratops(seed=5):
    """bicho de carga de outro tempo, de perfil para a direita: corpo, cabeça (peça à parte, que balança) e o lugar dela. Do tamanho de uma carroça"""
    W,H=150,92;b=CO.Barro(W,H);UN=pal('3a2c28 6a5444 9c8264 c8b08a ecdcb8')
    def pata(x,perto):
        z=6 if perto else -8;k=1. if perto else .86;tr=x<50
        if tr:b.bola(x+1,56,16*k,17*k,13,.25,z,5);b.tubo([(x+4,62,10.5*k),(x+9,70,7.6*k),(x+3,78,6.4*k),(x+2,85,7.2*k)],z+1,1,4)
        else:b.bola(x,55,12*k,15*k,11,-.1,z,5);b.tubo([(x-1,62,8.6*k),(x-5,70,7*k),(x-1,78,6*k),(x+1,85,6.8*k)],z+1,1,4)
        b.bola(x+3,87,9.6*k,4.8,7,0,z+2,2)
        for i,u in enumerate((-4.6,.6,5.6)):b.bola(x+4+u*k,89,2.5,2.5,3.4,0,z+6,0,2)
    for x in (34,92):pata(x,0)
    b.bola(62,44,43,23,24,.05);b.bola(30,46,22,21,21,0,0,8);b.bola(92,46,19,20,20,0,0,8);b.bola(62,56,34,12,16,0,3,6);b.tubo([(20,44,14),(6,54,8),(-5,68,4),(-11,77,2)],0,1,8)
    for x in (22,82):pata(x,1)
    for i,x in enumerate(range(10,100,9)):b.bola(x,24+((x-58)/46.)**2*11,3.6,2.8,4,0,10,0,1)      # placas do dorso
    al,su=escamas(W,H,seed+3,5.2);yy,xx=grade(W,H);gr=np.clip((62-yy)/30,.25,1);b.soma((al*1.5-1.3*su)*gr)
    for x0,y0,x1,y1 in ((40,60,46,70),(72,58,70,68),(104,40,100,54)):       # dobra de pele atrás da perna e no pescoço
        for u in np.linspace(0,1,14):b.cava(x0+(x1-x0)*u,y0+(y1-y0)*u,1.6,1.6,2.2)
    corpo=b.pinta([P_DINO,P_LISTRA,UN,P_CHI],seed,grao=.04,desce=.20)
    m=(corpo[...,3]>0)&(np.abs(xx-58)<19+.1*yy)&(yy<54+3*np.sin(xx/4));t=.62-.012*(xx-58)-.008*(yy-30)+(fbm(W,H,9,14,seed,2)-.5)*.4;projeta(corpo,m,2,4,.6,3);corpo[m]=tinta(np.clip(t,.04,.97),P_SELA,.12)[m];z=m&((yy>49+3*np.sin(xx/4))|(np.abs(np.abs(xx-58)-16-.1*yy)<1.4)|(np.hypot(xx-58,yy-38)<5)&(np.hypot(xx-58,yy-38)>2.6));corpo[z]=tinta(np.clip(t+.2,.1,.98),OURO,.1)[z]
    for x in range(40,78,3):  # franja da manta
        for j in range(4):
            y=int(54+3*math.sin(x/4))+j
            if corpo[min(H-1,y),x,3]:corpo[y,x]=[*OURO[3 if j<2 else 2],255]
    for x0 in (45,70):
        k=xx-x0-.10*(yy-54)*(1 if x0>58 else -1);z=(corpo[...,3]>0)&(np.abs(k)<1.6)&(yy>50)&(yy<72);corpo[z]=tinta(np.where(k<-.5,.66,.34),VIGA,.0)[z];z&=np.abs(yy-60)<1.5;corpo[z]=[*OURO[3],255]
    # carga: dois sacos deitados, um rolo de pano e a corda em cruz que prende tudo
    for x,y,w,h,q in ((38,8,22,20,3),(60,6,22,20,5)):a=saco(q,w,h);cola(corpo,a,x,max(0,y))
    r_=np.abs(yy-9)<4.6;z=r_&(xx>42)&(xx<78);corpo[z]=tinta(np.clip(.86-.10*(yy-5)+(ruido(W,H,12,2,seed)-.5)*.2-.3*((xx.astype(int)%12)<2),.05,.97),T_AZU,.1)[z];z=np.hypot(xx-78,yy-9)<4.6;corpo[z]=tinta(np.where(np.abs(np.hypot(xx-78,yy-9)-2.6)<.8,.25,.8),T_AZU,.05)[z]
    for (x0,y0),(x1,y1) in (((44,27),(58,5)),((58,5),(72,27)),((60,27),(52,5)),((58,27),(68,5))):
        for u in np.linspace(0,1,60):x=int(x0+(x1-x0)*u);y=int(y0+(y1-y0)*u);corpo[y,x]=[*pal('e4c890' if int(u*20)%2 else 'a07848')[0],255];corpo[min(H-1,y+1),x,:3]=pal('4a3020')[0]
    h=CO.Barro(86,74);h.bola(34,30,23,24,7,-.3,-4);h.bola(50,42,17,13,13,.25,2,4);h.tubo([(56,44,11),(68,50,8),(77,56,5)],3,1,6);h.tubo([(72,54,4),(78,60,3),(76,65,1.6)],5,1,2,1);h.tubo([(52,54,6),(62,60,5),(71,62,3)],1,1,3);h.tubo([(48,30,3.6),(62,20,2.8),(76,16,1)],9,1,1,1);h.tubo([(42,30,3.2),(54,16,2.4),(66,8,.9)],2,1,1,1);h.tubo([(68,46,2.8),(74,40,2),(78,34,.8)],8,1,1,1)
    for k in range(7):a=-2.9+k*.42;h.bola(34+24*math.cos(a),30+24*math.sin(a)*1.02,3.6,3.6,4,0,-3,0,1)
    al,su=escamas(86,74,seed+4,4.4);yy,xx=grade(86,74);h.soma((al*1.3-1.1*su)*(h.mat==0)*np.where(xx>58,.5,1));c=h.pinta([P_DINO,P_CHI],seed+1,grao=.04);x,y=55,38;c[y-2:y+2,x-2:x+3]=[*pal('140e10')[0],255];c[y-1,x-1:x+1,:3]=pal('f0b040')[0];c[y-1,x+1,:3]=pal('fff4c0')[0];c[y-3,x-3:x+4]=[*P_DINO[1],255]
    for u in np.linspace(0,1,40):  # linha da boca, com o canto virado para baixo, e a narina
        a=int(56+20*u);d=int(57.5-1.5*math.sin(u*2.6)+2.6*u);
        if c[d,a,3]:c[d,a,:3]=P_DINO[0];c[d+1,a,:3]=P_DINO[4]
    c[47:49,71:73,:3]=P_DINO[0];return contorna(corpo,CONT),contorna(c,CONT)
P_DISCO=pal('121a26 263446 40566a 648094 90acb8 bcd4d8 ecfaf6')
CONT_D=pal('18141e')[0]
def rampa_do_disco():
    """prancha de metal que desce da porta até a rua"""
    o=vazio(46,17);yy,xx=grade(46,17);f=yy/16.;m=(np.abs(xx-23)<11+10*f);t=.72-.2*f-.012*(xx-23)-.34*((yy%4)<1);o[m]=tinta(np.clip(t,.05,.95),P_DISCO,.1)[m];z=m&(np.abs(xx-23)>9+10*f);o[z]=tinta(np.clip(.9-.3*f,.1,.95),OURO,.1)[z];return contorna(o,CONT)
def disco(seed=9):
    """o disco que caiu e virou loja: casco de metal enterrado de lado, cúpula de vidro, toldo e porta aberta no costado"""
    W,H=236,120;o=vazio(W,H);yy,xx=grade(W,H);c,q=math.cos(-.13),math.sin(-.13);X=(xx-118)*c+(yy-74)*q;Y=-(xx-118)*q+(yy-74)*c;b=np.abs(X/108)**2.3+np.abs(Y/np.where(Y<0,28,38))**2<1;cu=(X/40)**2+((Y+20)/34)**2<1;cu&=Y<-16
    t=.54-.0027*X-.0075*Y+(fbm(W,H,30,12,seed,3)-.5)*.30+(ruido(W,H,5,3,seed+8)-.5)*.14-.20*(fbm(W,H,20,26,seed+6,3)>.60);g=tinta(np.clip(.7-.012*X+.012*(Y+20)+(fbm(W,H,14,14,seed+1,2)-.5)*.2,.03,.98),pal('0c2a30 14505a 2c8a8c 64c4b4 b4f0d4 f0fff4'),.2);o[cu]=g[cu]
    for d in (-.6,0,.6):z=cu&(np.abs(X/40-d*np.sqrt(np.clip(1-((Y+20)/34)**2,0,1)))<.035);o[z]=[*P_DISCO[3],255]
    z=cu&(np.hypot(X+17,Y+39)<5);o[z]=[*pal('f8fffc')[0],255];t=np.where(np.abs(Y+1)<3,t-.30,t);t=np.where(np.abs(Y+5)<1.2,t+.22,t);an_=(np.arcsin(np.clip(X/108,-1,1))*7)%1-.5;t=np.where((np.abs(an_)<.022)&(Y>4),t-.3,np.where((np.abs(an_-.045)<.022)&(Y>4),t+.18,t));t=np.where((np.abs(an_)<.022)&(Y<-7),t-.16,t);t=np.where((np.abs(an_-.12)<.03)&(np.abs(Y%11-5)<1)&(Y>5),t+.26,t);t=np.maximum(t,.15);o[b]=tinta(np.clip(t,.03,.98),P_DISCO,.12)[b]
    for i in range(9): # luzes da borda, metade queimada
        a=-1.25+i*.31;x=118+107*math.sin(a)*c-(-1)*q*-1;y=74+107*math.sin(a)*q-1;z=(np.hypot(xx-x,yy-y)<3.2);o[z]=[*(pal('80ffd8')[0] if i%3 else pal('28404c')[0]),255]
    # remendos: chapa de outro metal, com rebite, presa no casco e na mesma inclinação
    for x,y,w,h,k in ((-60,14,30,15,1),(66,4,26,13,2)):
        z=(np.abs(X-x)<w/2)&(np.abs(Y-y)<h/2)&b;projeta(o,z,1,2,.62,2);o[z]=tinta(np.clip(.58-.02*(Y-y)-.006*(X-x)+(ruido(W,H,7,3,seed+k)-.5)*.42,.05,.92),pal('2a1a1c 4c2e28 74462f 9c6a40 c49458'),.12)[z];q=nd.binary_dilation(z)&~z&b;o[q]=[*CONT_D,255]
        for i in np.arange(-w/2+3,w/2-1,6):
            for j in (-h/2+2.4,h/2-2.4):q=np.hypot(X-x-i,Y-y-j)<1.1;o[q&z]=[*pal('ecd090')[0],255]
    # porta: boca em arco com batente grosso; dentro, a luz quente, a prateleira e um balcão
    dx,base_=X-8,Y-30;v=(np.abs(dx)<14)&(base_<12)&(base_>-19)|(np.hypot(dx,(base_+19)*1.1)<14);v&=nd.binary_dilation(b,iterations=3);bt=nd.binary_dilation(v,iterations=4)&nd.binary_dilation(b,iterations=4)&~v;projeta(o,bt|v,2,3,.6,3);o[bt]=tinta(np.clip(.70-.022*dx-.012*base_+(ruido(W,H,4,4,seed+5)-.5)*.3,.05,.95),P_DISCO,.1)[bt];q=nd.binary_dilation(bt)&~bt&~v&b;o[q]=[*CONT_D,255];q=nd.binary_dilation(v)&bt;o[q]=[*CONT_D,255]
    o[v]=tinta(np.clip(.80-np.hypot(dx/18,(base_+4)/22)*.62+(fbm(W,H,6,6,seed+4,2)-.5)*.2,.05,.97),pal('4a2010 8a4418 c87a24 f0b040 ffe08c fff4cc'),.12)[v]
    for y in (-19,-11,-3):q=v&(np.abs(base_-y)<1.1);o[q]=[*pal('5a2c14')[0],255];q=v&(base_<y-1)&(base_>y-5)&((dx+20)%5<3);o[q]=tinta(np.clip(((dx+20)//5%4)/3,.1,.95),pal('2a6a6a 7a3a7a 3a7a4a b04a3a'),.0)[q]
    q=v&(base_>3);o[q]=tinta(np.clip(.6-.05*(base_-3)-.2*((dx%6)<1),.05,.9),VIGA,.1)[q]
    CO_=quebra(b|cu,seed,.8,9)|v|bt;o[~CO_]=0;o=contorna(o,CONT);trinca(o,seed+2,P_DISCO,6,comp=(8,22));hera(o,seed+3,T_VRD[1:],.16,(4,18),cheia=.8);return o
# ---------- longe ----------
def recuada(a,cor_,f,sat=.8):
    """a peça vista de longe: perde contraste e vai para a cor do ar"""
    return nevoa(luz_(a,(1,1,1),(0,0,0),sat,.9),cor_,f)
@guarda
def telhados_de_tras(w,h,seed,cor_,f,vaos_=()):
    """as casas da rua de trás: telhado, empena e chaminé por cima dos vizinhos, em alturas soltas. vaos_: (x, meia largura) onde se vê o longe. Repete na largura"""
    r=random.Random(seed);T=[T_VER,T_AZU,T_OCR,T_VRD,T_ROX,T_VER,T_AZU,T_OCR];P=[]
    for i in range(8):
        q=(66,78,60,92)[i%4];s=Casa((96,70,120,58,104,84,64,132)[i],seed+i*7,parede=q,teto=70);W=s.w;s.cal(0,W,-q,2,cai=.2);s.enxaimel(0,W,-q,-q+34,24,((1,0,0,3,2),(0,2,3),(3,1,0,0,2,2),(1,1))[i%4],2);s.enxaimel(0,W,-q+34,2,28,(0,)*3,9)
        if i%2:s.oitao(0,W,-q,W*(.7+.2*(i%3)/2),T[i]);s.janela(W/2,-q-W*.10,15,18,k=77,aceso=.9 if i%4==1 else 0)
        else:s.teto_largo(0,W,-q+2,(40,54,34,48)[i//2],T[i],k=3);s.chamine(W*(.75 if i%4 else .22),-q-30,24)
        for x in range(16,W-10,26):s.janela(x,-q+26,11,16,k=x,aceso=.95 if r.random()<.62 else 0)
        P.append(s.pronta(.2)[0])
    o=vazio(w,h);x=0;k=0
    while x<w-50:
        v=next((q for q in vaos_ if abs(x-q[0])<q[1]),None)
        if v:x=v[0]+v[1];continue
        a=P[(k*3+seed)%8];y=h+r.randrange(4,52);base(o,vira(a) if r.random()<.5 else a,x+a.shape[1]//2,y,True);x+=int(a.shape[1]*r.uniform(.60,.92));k+=1
    return recuada(o,cor_,f)
def dobra_vazia(w,h):return vazio(w,h)
def castelo_longe(p,luz_j='ffd078'):
    """o castelo no alto da cidade: torreões de alturas soltas, muralha e janelas acesas"""
    W,H=230,120;o=vazio(W,H);yy,xx=grade(W,H);r=random.Random(5)
    def torre(x,l,y,cone,t0=.6):
        m=(np.abs(xx-x)<l)&(yy>y);t=t0-.36*(xx-x)/l+(fbm(W,H,8,6,int(x),2)-.5)*.3;o[m]=tinta(np.clip(t,.03,.97),p,.15)[m];z=(np.abs(xx-x)<l+2)&(yy>=y)&(yy<y+4);o[z]=tinta(np.clip(t+.14,.03,.97),p,.1)[z]
        if cone:z=(np.abs(xx-x)<(l+3)*(1-(y-yy)/cone))&(yy<y)&(yy>y-cone);o[z]=tinta(np.clip(.34-.30*(xx-x)/l,.02,.7),p,.1)[z]
        else:z=(np.abs(xx-x)<l+2)&(yy<y)&(yy>y-4)&((xx-x+100)//4%2==0);o[z]=tinta(np.clip(t+.1,.03,.97),p,.1)[z]
    for a in ((60,40,78,0),(150,46,72,0),(108,26,50,0),(30,9,64,24),(84,10,42,30),(132,11,34,36),(108,7,22,26),(176,10,52,28),(204,8,74,22),(62,6,60,16)):torre(*a)
    for _ in range(46):
        x,y=r.randrange(12,218),r.randrange(30,112)
        if o[y,x,3] and o[y-6,x,3] and o[y,x-2,3] and o[y,x+3,3]:o[y:y+3,x:x+2]=[*pal(luz_j)[0],255]
    return o
def foguete_longe(p):
    """nave de outro mundo, de pé entre os telhados como mais uma torre"""
    W,H=50,118;o=vazio(W,H);yy,xx=grade(W,H);x=25;v=(yy-6)/96.;l=np.where(v<.34,11*np.sqrt(np.clip(v/.34,0,1)),11-2.6*np.clip((v-.6)/.4,0,1));m=(np.abs(xx-x)<l)&(yy>6)&(yy<102);t=.66-.42*(xx-x)/11;t=np.where((np.abs(yy-40)<1.5)|(np.abs(yy-76)<1.5),t-.24,t);o[m]=tinta(np.clip(t,.03,.98),p,.12)[m]
    for s in (-1,1):z=((xx-x)*s>7)&((xx-x)*s<7+(yy-78)*.42)&(yy>78)&(yy<114);o[z]=tinta(np.clip(.44-.2*s-.004*(yy-90),.05,.8),p,.1)[z]
    z=np.hypot(xx-x+1,yy-30)<4;o[z]=[*pal('9cf4e4')[0],255];z=(np.abs(xx-x)<6)&(yy>=102)&(yy<108);o[z]=[*p[0],255];return o
def moinho_longe(p):
    W,H=60,86;o=vazio(W,H);yy,xx=grade(W,H);m=(np.abs(xx-30)<8+(yy-34)*.12)&(yy>34);o[m]=tinta(np.clip(.62-.05*(xx-30),.05,.95),p,.12)[m];z=(np.abs(xx-30)<(yy-20)*.75)&(yy>20)&(yy<=34);o[z]=tinta(np.clip(.4-.04*(xx-30),.03,.8),p,.1)[z];return o
def pas(p,n=8):
    """as pás do moinho em n quadros de um quarto de volta"""
    S=60;o=vazio(S*n,S);yy,xx=grade(S,S)
    for q in range(n):
        for k in range(4):
            a=(q/n+k)*math.pi/2;X=(xx-30)*math.cos(a)+(yy-30)*math.sin(a);Y=-(xx-30)*math.sin(a)+(yy-30)*math.cos(a);z=(X>1)&(X<28)&(np.abs(Y)<.8);v=(X>8)&(X<28)&(Y>0)&(Y<7);t=vazio(S,S);t[v]=tinta(np.clip(.8-.1*((X.astype(int)%6)<1)*4-.03*Y,.05,.95),p,.1)[v];t[z]=[*p[1],255];w=t[...,3]>0;o[:,q*S:(q+1)*S][w]=t[w]
    return o
def pescoco_longe(p,seed=3):
    """o bicho comprido que come as copas por trás das casas: pescoço e cabeça"""
    o=vazio(110,120);tubo(o,[(20,124,17),(30,96,13),(42,66,9.5),(56,38,7.5),(70,22,6.5),(80,18,6)],p,seed,casca=.35,contorno=False);tubo(o,[(76,18,7),(88,20,6.4),(99,25,4)],p,seed+1,casca=.2,contorno=False);o[16:18,87:90,:3]=p[0];return contorna(o,'2a3440')
def rasgo_no_ceu(h,seed):
    """ruptura longe, no céu: fenda torta e escura, com estrela por dentro e a beira acesa, como a do anel da fonte"""
    w=int(h*.62)+20;H=h+10;o=vazio(w,H);yy,xx=grade(w,H);r=np.random.RandomState(seed);n=max(5,int(h/13));py=np.linspace(4,H-5,n+1);py[1:-1]+=r.uniform(-.38,.38,n-1)*h/n;q=np.cumsum(r.choice((-1,1),n+1,p=(.5,.5))*r.uniform(.02,.10,n+1)*h);px=w/2+q-np.linspace(q[0],q[-1],n+1);px=np.clip(px,w*.24,w*.76);v=(np.arange(H)-H/2)/(h/2);m=np.interp(np.arange(H),py,px);l=np.clip(1-np.abs(v)**1.7,0,1)*h*.075+1
    e=np.interp(np.arange(H),py,r.uniform(.6,1.25,n+1));d=np.interp(np.arange(H),py,r.uniform(.6,1.25,n+1));dist=np.maximum(m[:,None]-xx-(l*e)[:,None],xx-m[:,None]-(l*d)[:,None]);ok=np.abs(v)[:,None]<1;b=bay(H,w);A=pal('8468c0 b48cf4 dcf4ff')
    for t,q,k in ((7,0,.22),(4,0,.5),(2.2,1,.8),(1.1,2,1.1)):z=ok&(dist<t*np.clip(1.15-np.abs(v)[:,None],0,1))&(b<k);o[z]=[*A[q],255]
    z=ok&(dist<-.4);t=.42-.5*np.clip(-dist/9,0,1)+(fbm(w,H,9,14,seed,3)-.5)*.7;o[z]=tinta(np.clip(t,.03,.97),pal('140a30 22104a 3a1c74 6434ac a464e4'),.25)[z];z&=(r.rand(H,w)<.035)&(dist<-1.6);o[z]=[*pal('f4ecff')[0],255];return o
# ---------- chão da praça ----------
P_RUA=pal('3c2e30 604e48 84705e a48e74 bea88a d4c2a0 e8dab8 f8f0d4');P_RUA2=pal('402a2a 68483e 8e6650 ae8464 c8a07c dcbc94 eed6ae faecca');RELV=pal('1c3226 2a4a2c 40663a 5c8442 80a24e a6bc62 cdd488')
def calcamento(seed,verdes,p=P_RUA,p2=P_RUA2):
    """a rua toda calçada, com canteiros de relva: verdes=[(x,y,rx,ry)]. Devolve o chão e a máscara da pedra"""
    H=CHAO+BARRA;yy,xx=grade(LARG,H);yy-=BARRA;xx-=MARGEM;D=np.full((H,LARG),-40.)
    for x,y,rx,ry in verdes:D=np.maximum(D,(1-np.hypot((xx-x)/rx,(yy-y)/ry)+(fbm(LARG,H,30,14,seed+int(x)%97,2)-.5)*.7)*ry)
    D=np.maximum(D,3-yy) # rente às casas o piso acaba em relva
    rv=vazio(LARG,H);k=relva(LARG,H,RELV,seed+1,.4);rv[...,:3]=RELV[k];rv[...,3]=255;return CU.calcada(D,seed,p,p2,RELV[:2],tam=(13,27),solta=9,falta=.012,luz=(-.8,-.9),base_=rv)
P_LAJE=pal('5c4a40 84705c a69278 c2ae90 d6c4a4 e6d6b6 f2e6c8 fcf4dc')
def avenida(o,seed,centro=94,meia=34,vaga=22,larguras=(),corta=()):
    """o meio da rua em lajes grandes e claras, gastas de tanto passar gente; a beira entra pelo calçamento miúdo, laje por laje. corta: (x, meia) onde ela some"""
    D=CU.campo_piso(seed,(centro,meia,vaga),list(larguras));xx=np.arange(LARG)-MARGEM
    D=D+(fbm(D.shape[1],D.shape[0],30,14,seed+4,2)-.5)*26     # a beira gasta entra e sai: nunca uma linha reta
    for x,m in corta:D=np.maximum(D,(m-np.abs(xx-x))[None]*.5)
    a,T=CU.calcada(D,seed+1,P_LAJE,P_RUA2,P_RUA[1:3],tam=(18,32),solta=8,falta=.05,luz=(-.8,-.9),base_=o);o[...]=a;return T
def quieta(o,k,y0=BARRA+4,seed=3):
    """o piso perde contraste sem perder o desenho: a junta clareia e a pedra alisa, para quem anda em cima saltar aos olhos"""
    q=o[...,:3].astype(float);m=nd.uniform_filter(q,(9,17,1));n=(m+(q-m)*(1-k)).astype(np.uint8);o[y0:,:,:3]=n[y0:];return o
def roda_da_praca(o,cx,cy,seed,raios=((116,140),(140,166),(166,188)),k=.37,p=(PED,P_RUA2,PED)):
    """anéis de laje em volta da fonte, com as juntas abrindo do meio para fora e frestas por onde passa a luz da ruptura"""
    H,W=o.shape[:2];yy,xx=grade(W,H);X=xx-cx-MARGEM;Y=(yy-BARRA-cy)/k;d=np.hypot(X,Y)+(fbm(W,H,40,20,seed,2)-.5)*5;a=(np.arctan2(Y,X)/6.2832)%1;r=np.random.RandomState(seed);n_=fbm(W,H,9,5,seed+1,3)-.5;m_=fbm(W,H,120,40,seed+2,3)-.5
    for i,(r0,r1) in enumerate(raios):
        n=(26,30,40)[i];z=(d>=r0)&(d<r1)&(yy>BARRA+3);q=a*n+i*.37;c=np.floor(q);f=q-c;tn=r.rand(n+3)[(c.astype(int))%n];dj=np.minimum(f,1-f)*6.2832*d/n;dr=np.minimum(d-r0,r1-d);t=.52+(tn-.5)*.24+n_*.30+m_*.4;t=np.where(d-r0<2.4,t+.05,t);t=np.where(r1-d<3,t-.10,t);lu=-X/np.maximum(1,d)*.5-Y/np.maximum(1,d)*.5;t=np.where((dr<4)&(lu>0),t+.08,t);j=(dj<1.3)|(dr<1.6);t=np.where(j,.10,t);o[z]=tinta(np.clip(t,.02,.98),p[i],.12)[z]
    z=(d>=raios[1][0]+7)&(d<raios[1][1]-7)&(yy>BARRA+3)&(np.abs((a*30+.37)%1-.5)<.16);o[z]=tinta(np.clip(.45+n_*.6,.05,.95),T_AZU[1:],.1)[z];rr=random.Random(seed);L=[]
    for g in range(9):
        an=rr.uniform(.15,2.99);x=cx+math.cos(an)*96;y=cy+math.sin(an)*96*k;l=rr.randrange(26,86)
        for j in range(l):
            x+=math.cos(an)*1.0+rr.uniform(-.8,.8);y+=math.sin(an)*k*1.0+rr.uniform(-.5,.5);u=int(x+MARGEM);v=int(y+BARRA)
            if 0<=u<W and BARRA+3<v<H:
                o[v,u,:3]=RUP[4 if j<l*.5 else 3 if j<l*.8 else 2]
                if v+1<H:o[v+1,u,:3]=(o[v+1,u,:3]*.55).astype(np.uint8)
        L.append((x,y))
    return L
# ---------- a praça ----------
class Cidade(Noite):
    """trecho da cidade no fim da tarde: casas com luz própria, lampiões que balançam e a fila de coisas na rua"""
    def casa(s,q,x,dy=9,verde=.3,comp=.42,fumo='c8b8c0'):
        """assenta uma Casa com o meio em x e traz as luzes dela para o ar e para o chão da frente"""
        a,L,pe=q.pronta(verde);s.em(a,x,dy+pe,comp)
        for lx,ly,r,c_,f in L:
            s.acende(x+lx,ly+dy,r,c_,f,.95,None,0)
            if ly>-62:s.fontes.append((x+lx+6,dy+20,r*.92,c_,f*.62,.46))
        if fumo and hasattr(q,'fumo'):s.FM.append([int(x+q.fumo[0]),int(q.fumo[1]+dy),44,16,'#'+fumo,7,9,5])
        return q
    def lampiao(s,x,dy=12,h=78,lado=1):
        p,gx,gy=lampiao_da_rua(h,3,lado);s.em(p,x,dy,.5);l=lanterna_();s.pend_luz.append((l,x+gx,dy+gy+1));s.acende(x+gx,dy+gy+12,74,'ffbc68',.62,.95,None,.62);s.LZ+=[[x+gx,dy+gy+13,28,'#ffc060'],[x+gx,dy+16,42,'#ffb050',.34]]
    def __init__(s,*a,**k):super().__init__(*a,**k);s.FM=[];s.pend_luz=[];s.FI=[];s.PF=[]
    def arvore(s,x,dy,seed,cor_=0,**k):
        t,q=arvore_da_praca(seed,cor_,**k);s.em(t,x,dy,.5);s.vivo(q,x,dy-1,raiz(q,2.4,4,9,.62,.0),s.gb,.5)
def barriga_de_nuvem(o,seed,p):
    """rói a base da nuvem em bolas de tamanhos soltos e escurece a beira nova"""
    H,W=o.shape[:2];r=random.Random(seed);x=0;d=np.zeros(W)
    while x<W:
        l=r.randrange(12,38);a=r.uniform(2,7);b=r.uniform(0,9);u=(np.arange(l)+.5)/l*2-1;n=min(l,W-x);d[x:x+n]=(b+a*(1-np.sqrt(np.clip(1-u*u,0,1))))[:n];x+=l
    m=o[...,3]>0;tem=m.any(0);fim=np.where(tem,H-1-np.argmax(m[::-1],0),-1);yy=np.arange(H)[:,None];alto=m.sum(0);d=np.minimum(d,alto*.4).astype(int);novo=fim-d;o[(yy>novo[None])&tem[None]]=0;z=(o[...,3]>0)&(yy>novo[None]-3);o[z,:3]=p[0];z=(o[...,3]>0)&(yy>novo[None]-7)&(yy<=novo[None]-3)&(bay(H,W)<.5);o[z,:3]=p[0];return o
def ceu_da_cidade(c,seed,rasgos,longe):
    """fim de tarde claro: azul no alto, pêssego no horizonte, nuvens acesas por baixo e as rupturas lá longe"""
    e=firmamento('24386c 34508a 4c6ea2 6e94b4 9ab8bc c8ccb4 ecd4a4 fcca92 fcb884',seed,1.15,.06);
    for x,y,h,sd in rasgos:q=rasgo_no_ceu(h,sd);base(e,q,x,y+q.shape[0]//2,True)
    c.camada('ceu',e,.03,-292);N=pal('7a7ea6 a0a0bc d0b8b8 f0ccaa ffe6b8');c.camada('altas',soltas(1024,120,seed+3,ar(N,'8aa8bc',.25),5,(120,260),(18,44),(-.6,.4)),.045,-250,2.6);c.camada('nuvens',barriga_de_nuvem(corre_nuvem(1024,92,seed+5,N,5,(200,380),(38,74),luz=(-.7,.5)),seed+6,N),.07,-150,2.0)
    c.nevoa(.12,-60,44,'fcd4a0',.34,2.5,seed)
    Q=pal('5c6a92 7280a2 8e9cb0 b0b4b8 d2c8b8 ecd8b8');h=170;w=1408;m=vazio(w,h);cola(m,colina(w,46,seed+7,pal('6a7a90 8292a0 9ca8ac b8bcb0'),.6,230),0,h-46)
    for tipo,x,dy in longe:
        a=dict(castelo=lambda:castelo_longe(Q),foguete=lambda:foguete_longe(Q),moinho=lambda:moinho_longe(Q),torre=lambda:recuada(torre_redonda(40,90,seed+x,cone=50).pronta()[0],'c0bcb8',.62),cogumelo=lambda:recuada(cogumelo_longe(),'c0bcb8',.45))[tipo]();base(m,a,x,h-26+dy,True)
        if tipo=='moinho':c.moinhos=getattr(c,'moinhos',[])+[(x,dy)]
    c.camada('longe',indexa(m,60),.26,-146)
    for x,dy in getattr(c,'moinhos',[]):c.quadros([(pas(Q),8,x,-146+h-26+dy-86+24+30,6)],.26,1408)
    c.nevoa(.34,-58,44,'f4d8b4',.32,-4,seed+9)
def cogumelo_longe():
    from bosque import cogumelao
    a=cogumelao(110,96,5,'3a1440 6a2468 a83c80 dc6c90 ffb4a8 ffe8d8');return a[0] if isinstance(a,tuple) else a
from bosque import cogumelao
def beira_viva(c,yb,seed,p=None):
    """a linha onde o gramado encontra as casas do fundo: capim em toda a volta, moita e pedra a cada passo, e folhas soltas no gramado"""
    p=p or pal('1e2a1c 2e4224 45602e 627e3a 86a04c b4c46c');o=c.terra;H,W=o.shape[:2];r=random.Random(seed);topo=np.round(yb).astype(int)+BARRA
    # folhas no gramado: risquinhos de 2 e 3 px, claros e escuros, só onde o chão é verde
    q=o[...,:3].astype(int);v=(o[...,3]>0)&(q[...,1]>q[...,0]+4)&(q[...,1]>q[...,2]+14)&(np.arange(H)[:,None]<BARRA+44)
    ys,xs=np.where(v)
    for i in r.sample(range(len(xs)),min(len(xs),len(xs)//9)):
        x,y=xs[i],ys[i];k=r.random();d=r.choice((-1,0,1))
        for j in range(r.choice((2,2,3))):
            a,b=x+(d if j>1 else 0),y-j
            if 0<=a<W and 0<=b<H and v[b,a]:o[b,a,:3]=np.clip(o[b,a,:3].astype(float)*(1.24+.10*j if k<.62 else .72),0,255)
    # moitas e pedras, em grupos de tamanhos soltos
    x=r.randrange(10,30)
    while x<W-20:
        k=r.random();y=topo[x]
        if k<.42:
            R=r.uniform(6,12);folhagem(o,x,y-R*.25,R,R*.62,p[r.choice((0,0,1)):],seed+x)
            if r.random()<.5:folhagem(o,x+int(R*1.1),y,R*.6,R*.42,p,seed+x+1)
        elif k<.68:
            a=contorna(pedra_solta(r.randrange(13,24),r.randrange(9,14),seed+x,PED[1:]),'2a2430');cola(o,a,x-a.shape[1]//2,y-a.shape[0]+5)
        elif k<.80:
            for _ in range(r.randrange(3,7)):
                a=x+r.randrange(-8,9);h_=r.randrange(7,13);cor=T_VER[4] if x%3 else pal('e8c8f0')[0]
                for j in range(h_):
                    if 0<=a<W:o[y-j+2,a]=[*p[2 if j<h_/2 else 3],255]
                for i,j in ((0,0),(1,0),(-1,0),(0,-1)):
                    if 0<=a+i<W:o[y-h_+2+j,a+i]=[*cor,255]
        x+=r.randrange(16,46)
    for sd,al,de in ((1,(5,13),1.5),(2,(2,5),1.8)):   # capim: tufos altos e a franja miúda que nunca falha
        g=capim(W,16,seed+sd,p,de,al,.6,30 if sd==1 else 400);
        if sd==2:
            for a in range(0,W,2):
                for j in range(r.randrange(1,4)):g[15-j,a]=[*p[1+j],255]
        yy,xx=np.where(g[...,3]>0);b=topo[xx]+yy-13;k=(b>=0)&(b<H);o[b[k],xx[k]]=g[yy[k],xx[k]]
def fundo_de_casas(c,seed,bicho=(),vaos_=()):
    """a rua de trás, com o bicho comprido passando a cabeça por cima dos telhados"""
    for x,y,v in bicho:
        a=recuada(pescoco_longe(P_DINO[1:],5),'d8ccc0',.42);a=vira(a) if v else a;c.op('b',2.4,9.,.2,[['p',.5,1408,[[c.peca(a),int(x)-a.shape[1]//2,int(y)-a.shape[0]]]]],7,11.)
    c.camada('tras',indexa(telhados_de_tras(1408,150,seed,'dcc6bc',.52,vaos_),110),.56,-134);c.nevoa(.66,-44,48,'f0d0b0',.26,5,seed+3)
def fonte_da_ruptura(c,x,dy):
    """o marco da cidade: a ruptura presa no anel de pedra, no meio da fonte"""
    o,ag,(ax,ay),(cx,cy)=bacia();h,w=o.shape[:2];X=x-w//2;Y=dy-h;c.em(o,x,dy,.5);wy=Y+cy
    r=Rio.da_mascara(ag,X+ax,Y+ay,71);r.mapa(vazio(LARG,HOR+28),0,dict(p='1a3a6a 24548a 3078a4 48a0bc 74c8d4 a8e8e8 d8fcf8 ffffff'.split(),e=['ffffff','ccf6f0'],v=[5,8],b='ffffff'),fundo=2.6,raso=1.4,rasura=4,longe=.4,beira_forte=.4);c.mapas.append(r.p)
    a,F=anel();a=indexa(c.banha(a,x-a.shape[1]//2,wy-a.shape[0]+18),40);S=a.shape[0];b=wy+12;my=b-S/2;corta=int(S/2+(wy+3-my));a[corta:]=0;M,n,B=ruptura_quadros()
    def depois():
        c.op('a',len(c.mapas)-1);y=int(my+H_R/2);M_=M.copy();B_=B.copy();lim=int(wy+2-(my-H_R/2));M_[lim:]=0;B_[lim:]=0;c.quadros([(M_,n,x,y,1.4)]);c.fixo('anel',a,x-S//2,int(my-S/2));c.quadros([(B_,6,x,y,9)])
        for i,(f,fx,fy) in enumerate(F):f=indexa(c.banha(f,int(x+fx),int(my+fy)),14);c.op('b',1.8,3.4+i*.7,i*.21,[['p',1,0,[[c.peca(f),int(x+fx-f.shape[1]/2),int(my+fy-f.shape[0]/2)]]]])
        c.quadros([(linha_dagua(74,61,falha=.2),2,x,wy+4,2.4),(linha_dagua(92,67,falha=.5),2,x,wy+7,1.7,1),(linha_dagua(58,83,falha=.0),2,x,wy+2,3.1)])
    c.acende(x,my,150,'8a6cff',.55,.9,None,0);c.fontes.append((x,dy+16,170,'8a7cff',.42,.40));c.LZ+=[[x,int(my),62,'#8a70ff'],[x,dy+14,96,'#7c6cff',.30]];c.solta('vagalume',7,[['a884f0','e8f4ff'],['7ce8ff','ffffff']],-90,60);return depois
def entorta_sombras(c,seed):
    """a sombra das casas acaba em telhado, chaminé e folha, nunca numa linha corrida: cada coluna sobe ou desce conforme o que a faz"""
    S=getattr(c,'sombras',None)
    if S is None:return
    H,W=S.shape;d=(linha(W,46,seed,3)-.5)*20+(linha(W,9,seed+1,2,g=.7)-.5)*9;d=np.round(d).astype(int);yy=np.clip(np.arange(H)[:,None]+d[None],0,H-1);T=np.take_along_axis(S,yy,0);T[:BARRA+3]=S[:BARRA+3];c.sombras=T
def mastro(h,seed=1):
    """vara de madeira com bola de ouro, para prender varal"""
    o=vazio(12,h+4);viga(o,6,4,6,h+3,1.7,seed,VIGA,0);yy,xx=grade(12,h+4);z=np.hypot(xx-6,yy-3.4)<2.8;o[z]=tinta(np.clip(.9-.14*(xx-4)-.10*(yy-1),.1,.98),OURO,.1)[z];return contorna(o,CONT)
def fecha_cidade(c,yb,cr,seed,depois=(),mancha=.24):
    """assa luz e sombra, põe tudo na ordem e acaba a frente"""
    c.fecha();entorta_sombras(c,seed);deita_sombras(c);c.anoitece(150,110);CE.sombra_da_frente(c.terra,-BARRA,.40);c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.ga,yb,cr,[junco(7+i*2,seed+i,RELV[2:],None,6,12) for i in range(3)],seed+1,(9,22),1.8);c.im['plano']=c.plano;ordena(c,c.ga,c.gb,c.gc)
    for f in depois:f()
    g=c.grupo()
    for a,x,y in sorted(c.FI,key=lambda q:q[2]):g.poe(indexa(c.banha(a,x-a.shape[1]//2,y-a.shape[0]),32),x,y)
    for l,x,y in c.pend_luz:g.pendura(l,x,y,penduro(l,1.8,3))
    if c.FM:c.op('v',c.FM)
    if c.FG:c.op('h',c.FG)
    c.op('l',c.LZ);c.manchas(4,164,'2a2450',mancha,16,seed+5,64,.50,0);c.manchas(4,164,'ffd49a',.08,-4,seed+7,64,.54)
    c.solta('folha',8,[['c85838','f0a868'],['8ea862','d4e08c'],['f07c80','ffd8d0']],-70,150);c.solta('poeira',26,['fff0c8','ffd8a8'],-100,140)
import ceus as CE
# ---------- planta, bandeira e beira ----------
P_CER=[pal('5a1c3c 8e3058 c4587c e88ca4 fcc0c8 ffe8e4'),pal('1a3c2c 2a5c34 447c3c 6a9e48 9cc05c d4dc8c'),pal('6a2410 a44418 d8742c f4a848 fcd47c fff0b4')]
def arvore_da_praca(seed,cor_=0,h=104,r=30,canteiro=1):
    """árvore redonda de praça no canteiro de pedra: tronco torto, copa em tufos com vãos. Devolve (canteiro e tronco, copa)"""
    w=r*2+44;t=vazio(w,h);c=w/2;R_=random.Random(seed);inc=R_.uniform(-6,6);tubo(t,[(c-inc*.4,h+2,5),(c+inc*.3,h*.72,4),(c-inc*.2,h*.5,3.4),(c+inc,h*.3,2.4)],VIGA,seed);tubo(t,[(c,h*.60,2.6),(c-r*.5,h*.38,1.7)],VIGA,seed+1);tubo(t,[(c,h*.55,2.6),(c+r*.55,h*.36,1.7)],VIGA,seed+2);k=vazio(w,h);p=P_CER[cor_]
    for i in range(11):a=i/11*6.283+R_.random();q=R_.uniform(.35,.95);folhagem(k,c+math.cos(a)*r*q*1.05,h*.34+math.sin(a)*r*q*.62,r*.46,r*.36,p,seed+i,luz=(-.6,-.8))
    folhagem(k,c-2,h*.30,r*.72,r*.50,p,seed+20,luz=(-.6,-.8));k=contorna(k,CONT)[1:-1,1:-1]
    if canteiro:
        yy,xx=grade(w,h);m=(np.abs(xx-c)<19)&(yy>=h-10);q=tinta(np.clip(.66-.014*(xx-c)-.03*(yy-h+10)+(ruido(w,h,8,5,seed)-.5)*.3-.4*((np.abs((xx-c)%10-5)>4.4)&(yy>h-6)),.05,.97),PED,.1);t[m]=q[m];r_=random.Random(seed)
        for _ in range(46):
            x=int(c+r_.uniform(-17,17));y=int(h-11-r_.random()*5);col=RELV[r_.choice((2,3,4,5))] if r_.random()<.72 else FLOR[(seed+cor_)%3][r_.choice((1,2,3))];t[y:y+2,x]=[*col,255]
    return contorna(t,CONT),k
def varal(w,cai,seed,cores=(T_VER,T_OCR,T_AZU,T_ROX)):
    """cordão de bandeirinhas entre duas casas"""
    h=cai+18;o=vazio(w,h);r=random.Random(seed);u=np.arange(w)/(w-1.);y=3+cai*4*u*(1-u)+(u*(cai*.0))
    for x in range(w):o[int(y[x]),x]=[*VIGA[2],255]
    k=0
    for x in range(6,w-10,13):
        p=cores[k%len(cores)];k+=1;Y=int(y[min(w-1,x+4)])
        for j in range(11):
            l=max(0,int(4.6*(1-j/11.)))
            for d in range(-l,l+1):
                X=x+4+d+(j//5)*(1 if k%2 else 0)
                if 0<=X<w and Y+1+j<h:o[Y+1+j,X]=[*p[4 if d<0 else 3 if j<6 else 2],255]
    return contorna(o,'2a1c24')
def flamula(h,seed,p,w=22,signo=1):return pano(np.pad(estandarte(w,h,p,seed,OURO,signo,VIGA),((0,0),(3,3),(0,0))),seed)
from relevo import pano
def fim_da_rua(c,lado,seed):
    """a rua acaba no muro da cidade: ele dobra e vem até a frente, com carroça, barris e canteiro no pé. Sempre depois da última casa"""
    X=(lambda x:x) if lado<0 else (lambda x:2047-x);E=(lambda a:a) if lado<0 else vira;r=random.Random(seed);L=[]
    for k,(x,y,w,h) in enumerate(((-56,14,92,104),(-70,44,70,108),(-86,82,66,116),(-104,126,64,128),(-124,176,60,144))):L.append((muro(w,h,seed+k,topo=lambda u:.86+.14*((u*w//9)%2),p=PED[:8],capa=PED[1:],verde=T_VRD[1:],capeado=.9,alt=(9,13),larg=(14,28),entulho=0),x,y))
    L+=[(barril(seed+1),-22,40),(caixote(seed+2,30,24),-34,62),(saco(seed+3),-20,72),(barril(seed+4,22,28),-46,100),(caixote(seed+5,28,22,carga=FRUTA),-40,136),(saco(seed+6,24,22),-66,152),(barril(seed+7),-72,172)]
    for a,x,y in L:
        a=E(a);c.FI.append((a,X(x),y));c.contato(a,X(x),y);sombra_longa(c,a,X(x),y,c.sx,c.sy,c.k,.4)
def cidade1():
    c=Cidade('cidade1','6e94b4','1c1620',sx=.46,sy=.24,k=(.66,.60,.70),amb=(.93,.85,.86));c.vaos=[]
    ceu_da_cidade(c,45,[(250,120,96,3),(700,86,60,9),(880,150,40,12)],[('castelo',470,-6),('foguete',226,4),('moinho',800,2),('cogumelo',1010,4),('torre',1260,0),('torre',60,4)])
    fundo_de_casas(c,5,[],((330,70),(610,90),(960,60),(1240,64)))
    c.terra,T=calcamento(43,[(30,2,60,18),(330,4,56,18),(570,2,40,14),(812,4,74,24),(1236,2,46,16),(1500,2,30,12),(1764,2,60,16),(1980,4,50,16),(120,174,150,14),(700,176,160,12),(1420,176,190,13),(1980,174,120,15)]);avenida(c.terra,61,corta=((1040,150),));roda_da_praca(c.terra,1040,-2,47);c.terra=quieta(PC_pisado(c.terra,49,.50,centro=92,meia=70),.40);corte(c.terra,172+BARRA,PED[:6],'1c1620',53);yb,cr=nossa_margem(c,[],1041,None,elevacoes=[(800,70,-8),(1960,60,-5)],limiar=-6);CU.ar_no_fundo(c,'dcb8a0',.20);beira_viva(c,yb,301)
    # poente: a igreja e a botica
    ig=c.casa(igreja(),196);c.sino=(196+ig.sino[0],ig.sino[1]+9);c.casa(casa_do_alquimista(),470);c.casa(casa_da_encantadora(),682)
    c.arvore(48,13,3,0,h=108,r=30);c.arvore(346,12,5,1,h=100,r=27);c.lampiao(300,14);c.lampiao(578,14);c.em(caixote(5,24,20,carga=ESTRANHA),560,17);c.em(barril(3),392,15)
    for h_,x,sd in ((26,650,3),(18,724,5),(22,738,7)):c.em(cristal(h_,sd),x,15)
    # meio: a ruptura, com espaço em volta
    c.em(poco().pronta()[0],806,14);c.arvore(868,11,9,0,h=96,r=25);c.lampiao(912,13);c.lampiao(1164,13,lado=-1);d=fonte_da_ruptura(c,1040,19);c.em(mural().pronta()[0],1226,13);c.em(banco(44,5),612,19)
    # nascente: a forja, a taverna e a saída
    fj=c.casa(forja(),1372);c.FG+=[[1371,1,.72,'v',0],[1393,1,.80,'v',0],[1382,2,1.08,'v',40]];c.casa(taverna(),1626);c.lampiao(1500,14);c.em(barril(11),1486,16);c.em(caixote(17,28,22),1534,15)
    b,h=triceratops();c.em(b,1794,15,.5);c.dino=(h,1794+9,15)
    B=Casa(98,23,parede=52,teto=56);B.muro(0,98,-16,2,alt=(9,10));B.cal(0,98,-58,-16);B.enxaimel(0,98,-58,-15,em=(0,28,70,98),cruz=(2,0,3));B.teto_largo(0,98,-56,50,T_AZU,k=2);B.chamine(24,-92,26);B.porta(49,25,47,p=T_AZU[:6],tipo='z');B.janela(14,-18,15,20,flor=FLOR[0]);B.janela(84,-18,15,20,flor=FLOR[1]);c.casa(B,1968)
    c.casa(arco_da_rua(),2110,9,.4);c.lampiao(1902,14)
    for x0,x1,y,cai,sd in ((276,404,-74,16,3),(713,836,-80,12,5),(1456,1546,-72,12,7)):v=varal(x1-x0,cai,sd);c.pendura(v,(x0+x1)//2,y,[2,v.shape[0],1.6,3,14],c.gc)
    fim_da_rua(c,-1,801)
    def extras():
        s_=CU.sino();s_=indexa(luz_(s_,(1.2,1.0,.8)),14);g=c.grupo();g.pendura(s_,c.sino[0],c.sino[1]-14,penduro(s_,2.0,3));h,x,dy=c.dino;h=indexa(c.banha(h,x-6,dy-92),32);c.op('b',1.6,3.6,.0,[['p',1,0,[[c.peca(h),int(x),int(dy-94)]]]],1,5.2)
    fecha_cidade(c,yb,cr,1090,(d,extras),.32);c.solta('folha',11,[('f2b2da','fff2fa'),('e0904a','ffd08a')],-100,152);c.op('e','bando',13,-94,'#fff4ec',6,'a');c.nevoa(1.0,34,120,'ffe4c0',.07,-9,71);frente_da_rua(c,1101);c.sons=[['fonte',1040,300,.7],['fogo',1382,190,.5],['fogo',1626,130,.25],['vento',1024,1400,.25]];return CE.enxuga(c)
# ---------- mercado, casa de caça e portão ----------
def pendurado(tipo,seed=0):
    """mercadoria pendurada no fundo da barraca, de 7 a 11 px de largura"""
    o=vazio(13,22);yy,xx=grade(13,22);X=xx-6;r=random.Random(seed);o[0:5,6]=[*pal('a08458')[0],255]
    if tipo=='alho':
        for i,(x,y) in enumerate(((5,6),(8,7),(5,10),(8,11),(6,14),(8,15),(6,18))):z=np.hypot(xx-x,yy-y)<2.1;o[z]=tinta(np.clip(.85-.16*(xx-x)-.14*(yy-y),.1,.98),pal('6a5a60 a89498 d8c8c0 f8f0e4'),.0)[z]
    elif tipo=='linguica':
        for x,y0 in ((3,5),(6,4),(9,5)):
            for k in range(3):z=(np.abs(xx-x)<1.4)&(np.abs(yy-y0-3-k*5)<2.3);o[z]=tinta(np.where(xx<x,.85,np.where(xx==x,.55,.25)),pal('3a1014 7a2420 b0402c d87048'),.0)[z]
    elif tipo=='erva':folhagem(o,6,12,5,7,pal('122a1c 1e4a2a 347a3a 62aa4c a0d070'),seed);o[5:7,4:9]=[*OURO[3],255]
    elif tipo=='peixe':
        for x,y in ((3,6),(9,8)):z=(np.abs(xx-x)<2.6*np.sin(np.clip((yy-y+1)/12.,0,1)*3.14)**.6)&(yy>=y)&(yy<y+11);o[z]=tinta(np.where(xx<x,.9,np.where(xx==x,.6,.3)),pal('24384e 4a6c88 8cb0c4 d8ecf0'),.0)[z];o[y+11,x-1]=o[y+11,x+1]=o[y+12,x-2]=o[y+12,x+2]=[*pal('4a6c88')[0],255];o[y+2,x]=[20,16,24,255]
    elif tipo=='pano':
        for k,p in enumerate((T_VER,T_OCR,T_VRD)):z=(np.abs(xx-2-k*4)<2)&(yy>3)&(yy<17+k%2*3);o[z]=tinta(np.where((xx-2-k*4)<0,.85,.5)-.02*yy,p,.1)[z]
    return contorna(o,'140e16')
def barraca(w,seed,p1,p2,carga,alto=66,extra=(),pende=(),telha=None):
    """barraca de feira: quatro varas, toldo listrado, balcão de tábua com caixas inclinadas cheias. Devolve a peça"""
    s=Casa(w,seed,parede=alto,beira=8,teto=44 if telha is not None else 26);yy,xx=grade(s.W,s.H);m=s.ret(6,w-6,-alto,-20);s.o[m]=tinta(np.clip(.5-.3*(s.Y(-20)-yy)/alto+(ruido(s.W,s.H,9,20,seed)-.5)*.4,.03,.9),pal('140e16 241a24 3a2a30 54403c'),.2)[m]
    for i,q in enumerate(pende):x=s.X(w*(i+.5)/len(pende));na_parede(s.o,pendurado(q,seed+i),int(x-7),int(s.Y(-alto+8)),2,3,.6)
    for x in (5,w-5):s.v(x,-alto+4,x,2,1.6,x)
    m=s.ret(0,w,-22,2);t=.50+.14*(np.floor((xx-s.X(0))/7)%2)+(ruido(s.W,s.H,3,14,seed)-.5)*.42;t=np.where(((xx-s.X(0))%7)<1,.08,t);s.o[m]=tinta(np.clip(t,.03,.96),VIGA,.1)[m];z=s.ret(-3,w+3,-26,-21);s.o[z]=tinta(np.clip(.85-.09*(yy-s.Y(-26))+(ruido(s.W,s.H,14,2,seed+1)-.5)*.3,.05,.98),VIGA,.1)[z]
    n=max(2,int(w/30));l=(w-4)/n
    for i in range(n):na_parede(s.o,caixote(seed+i,int(l),9,carga=carga[i%len(carga)]),int(s.X(1+i*l)),int(s.Y(-29)),0,3,.6)
    for a,x,y in extra:s.prega(a,x,y)
    if telha is not None:s.teto_largo(-2,w+2,-alto+10,26,telha,recuo=9,cai=1.5,h=(4.,5.4),k=2,musgo=.2);return s
    a=toldo(w+18,18,seed,p1,p2);na_parede(s.o,a,int(s.X(-10)),int(s.Y(-alto-8)),0,9,.55);return s
def casa_de_caca(seed=97):
    """a Casa de Caça: salão de toras com a caveira de dragão na empena, galhadas, peles e a varanda larga"""
    T_=pal('180e10 2c1a18 462a20 623e2a 80563a 9e724c bc9264');s=Casa(186,seed,parede=62,teto=74);yy,xx=grade(s.W,s.H);s.muro(0,186,-10,3)
    for i in range(7):y=-10-i*7.6;viga(s.o,s.X(-4),s.Y(y-3.4),s.X(190),s.Y(y-3.4),3.9,seed+i,T_,0)
    for x in (0,58,128,186):
        for i in range(0,7,1):y=-10-i*7.6;z=np.hypot(xx-s.X(x),yy-s.Y(y-3.4))<4.4;s.o[z]=tinta(np.clip(.7-.06*np.hypot(xx-s.X(x)+1,yy-s.Y(y-4))*2+.2*((np.hypot(xx-s.X(x),yy-s.Y(y-3.4))%2)<1),.05,.95),T_,.1)[z]
    s.teto_largo(0,186,-60,40,T_OCR,k=2,musgo=.34,recuo=10);s.oitao(46,140,-58,66,T_OCR,k=6,cai=0,vigas=0,aba=12,pedra=None);m=s.pol([(52,-58),(134,-58),(93,-118)]);q=vazio(s.W,s.H)
    for i in range(8):viga(q,s.X(40),s.Y(-61-i*7.6),s.X(146),s.Y(-61-i*7.6),3.9,seed+20+i,T_,0)
    z=m&(q[...,3]>0)&(np.abs(xx-s.X(93))<(yy-s.Y(-118))*.66);s.o[z]=q[z]
    s.porta(93,36,48,p=pal('1c1018 3a1c20 5c2c28 80402e a86440 cc8c58'),aberta='caca');s.janela(29,-17,22,22);s.janela(157,-17,22,22);k=cranio_de_dragao();s.prega(k,93,-58);s.placa('alvo',176,-62)
    for x in (62,124):s.prega(galhada(seed+x),x,-34)
    s.chamine(166,-86,26);return s
def cranio_de_dragao():
    """caveira de dragão de frente para a esquerda, feita no barro, para pregar na empena"""
    P=pal('241418 4a322e 725644 9c7e60 c4a883 e2cfa6 f6ecca');b=CO.Barro(74,46);b.bola(46,20,15,12,10,.1);b.tubo([(40,22,10),(24,27,7),(8,31,4.6)],0,1,6);b.tubo([(44,30,6),(28,36,4),(14,38,2.6)],-3,1,3);b.tubo([(54,12,4.4),(64,6,3),(72,8,1.2)],1,1,1,0,(4,1.2));b.tubo([(56,22,4),(66,22,2.8),(73,28,1)],3,1,1,0,(4,1.2));b.cava(42,18,4.6,3.6,12);b.cava(12,28,2.2,1.6,7);b.cava(52,24,3,4,7)
    a=b.pinta([P],7,grao=.05)
    for x,l in ((10,4),(15,6),(20,4),(25,6),(31,4)):
        for j in range(l):a[33+j-(x>18),x:x+max(1,2-j//3)]=[*P[6 if j<l-1 else 4],255]
    yy,xx=grade(74,46);z=((xx-42)/4.6)**2+((yy-18)/3.4)**2<1;a[z]=[*pal('120a10')[0],255];return contorna(a,CONT)
def galhada(seed):
    o=vazio(26,20);p=pal('3a2618 6a4a2e 9a744a c8a474 ecd2a4')
    for s_ in (-1,1):tubo(o,[(13,17,2),(13+s_*6,11,1.6),(13+s_*9,3,.8)],p,seed,contorno=False);tubo(o,[(13+s_*5,12,1.4),(13+s_*11,10,.8)],p,seed+1,contorno=False)
    return contorna(o,CONT)
def portao_das_cacadas(seed=111):
    """o portão da cidade: duas torres com ameias, arco alto com a grade erguida e, do outro lado, os lugares de caça"""
    P=pal('28222c 443a42 64565a 847370 a49288 c2b0a0 dccdb8 f2e8d2');s=Casa(268,seed,parede=112,beira=10,teto=70);yy,xx=grade(s.W,s.H);s.muro(56,212,-104,3,P,(11,16),(16,34),1)
    for x0,x1 in ((0,62),(206,268)):
        m=s.muro(x0,x1,-128,3,P,(11,16),(14,30),int(x0)+3);u=(xx-s.X((x0+x1)/2))/31;s.o[m,:3]=np.clip(s.o[m,:3]*np.clip((1.20 if x0<9 else 1.04)-.40*np.clip(u+.1,0,1)-.14*np.clip(-u-.6,0,1),.4,1.2)[m][:,None],0,255).astype(np.uint8);projeta(s.o,m,5,3,.6,4) if x0<9 else None
        for y in (-100,-54):z=s.ret(x0-3,x1+3,y,y+6);s.o[z]=tinta(np.clip(.78-.25*np.clip(u,0,1)-.05*(yy-s.Y(y))+(ruido(s.W,s.H,9,4,seed)-.5)*.3,.05,.98),P,.1)[z];z=s.ret(x0,x1,y+6,y+9);s.o[z,:3]=(s.o[z,:3]*.6).astype(np.uint8)
        for k in range(5):z=s.ret(x0-2+k*14,x0+6+k*14,-140,-127);s.o[z]=tinta(np.clip(.66-.25*np.clip(u,0,1)+(ruido(s.W,s.H,7,5,seed+k)-.5)*.4,.05,.95),P,.1)[z]
        s.janela((x0+x1)/2,-64,9,22,aceso=.95,moldura=P[1:],forte=.6)
    for k in range(9):z=s.ret(61+k*17,71+k*17,-114,-103);s.o[z]=tinta(np.clip(.62+(ruido(s.W,s.H,7,5,seed+k)-.5)*.4,.05,.95),P,.1)[z]
    c=s.X(134);r=47;mola=s.Y(-44);v=(np.abs(xx-c)<r)&(yy>=mola)&(yy<s.Y(2))|(np.hypot(xx-c,yy-mola)<r)&(yy<mola);d=nd.distance_transform_edt(~v);an=np.arctan2(np.maximum(0,mola-yy),xx-c);k=np.floor(an*r/14);f=an*r/14-k;rr=np.random.RandomState(seed).rand(40);z=(d>0)&(d<=13)&(yy<s.Y(1));t=.66+(rr[(k.astype(int)+(yy>mola)*((yy-mola)//12).astype(int)+((xx>c)*7))%40]-.5)*.3-.12*np.clip((xx-c)/r,-.1,1)-.12*(xx<c)+(fbm(s.W,s.H,6,6,seed,2)-.5)*.42;t=np.where(((f<.08)&(yy<mola))|((yy>=mola)&(((yy-mola)%12)<1))|(d>12),.06,t);t=np.where(d<2,t+.12,t);s.o[z]=tinta(np.clip(t,.03,.98),P,.1)[z]
    # do outro lado: o vale das caçadas ao entardecer, em planos
    V=vazio(s.W,s.H);Y=(yy-s.Y(-92))/94.;V[...]=tinta(np.clip(Y*1.25+(fbm(s.W,s.H,40,9,seed+3,3)-.5)*.2,0,.99),pal('3a5a8a 6a94ac a8c4b4 ecd8a0 fcc888 f8ac74'),.5)
    for a,b_,p,q in ((-62,20,'8aa0b4',5),(-46,14,'5c7e88',9),(-31,8,'3c6456',13),(-17,6,'34583c',17)):
        lin=s.Y(a)+(linha(s.W,26 if q<12 else 40,seed+q,3)-.5)*b_*2;z=yy>lin[None];V[z]=tinta(np.clip(.74-(yy-lin[None])/46+(fbm(s.W,s.H,7,4,seed+q,2)-.5)*.34,.05,.96),rampa('1c2c34',p,5),.12)[z]
    # a estrada desce do arco em curva, larga aqui e um fio lá longe, com mata dos dois lados
    f=np.clip((yy-s.Y(-30))/31.,0,1);meio=c+4+15*np.sin(f*4.4+.5)*(1-f)**.8;larg=1.3+13*f**1.9+40*np.clip((f-.70)/.30,0,1)**1.6;z=(np.abs(xx-meio)<larg)&(yy>s.Y(-30));V[z]=tinta(np.clip(.74-.22*np.abs(xx-meio)/larg-.1*(xx>meio)+(ruido(s.W,s.H,5,2,seed)-.5)*.5-.12*(1-f),.05,.95),P_RUA[2:7],.12)[z];k=yy-s.Y(-9);fila=np.floor(k/4.5);z&=(k>0)&(((k%4.5)<1)|(((xx+fila*7+np.abs(xx-c)*.1)%(11+3*fila))<1));V[z]=[*P_RUA[2],255];z=(np.abs(np.abs(xx-meio)-larg-.6)<.9)&(yy>s.Y(-28));V[z]=[*pal('24382a')[0],255]
    for x,y,rr_ in ((-40,-17,7),(-31,-13,6),(-44,-5,10),(39,-18,7),(30,-14,5),(43,-6,10),(-21,-22,3.4),(19,-23,3.4),(8,-27,2.4)):t=vazio(s.W,s.H);folhagem(t,c+x,s.Y(y)-rr_*.5,rr_,rr_*.9,pal('142418 24402a 3a6438 5e8c44 98b45a'),int(x*7+y));z=t[...,3]>0;V[z]=t[z]
    s.o[v]=V[v];e=espessura(s.o,v,seed+5,9,.34,.6);s.L.append((c,s.Y(-24),96,'ffc890',.34))
    # grade erguida: barras de ferro escuro com fio claro à esquerda, travessa e ponta de lança, sempre dentro do vão
    fe=pal('10141c 1e2632 3a4656 8496a8 d6e2ea');lim=s.Y(-66);k=(xx-c+100)%10
    b=e&(yy<lim)&(k<3);s.o[b]=[*fe[1],255];z=b&(k<1);s.o[z]=[*fe[3],255];b=e&(yy<lim)&(np.abs(yy-s.Y(-75))<1.6);s.o[b]=[*fe[1],255];z=b&(yy<s.Y(-75)-.5);s.o[z]=[*fe[3],255]
    for x in range(-40,41,10):
        for j in range(7):
            y=int(lim+j);l=max(0,3-j//2)
            for q in range(int(c+x+1-l),int(c+x+1+l)):
                if e[y,q]:s.o[y,q]=[*fe[4 if q<c+x+1 else 2],255]
    z=v&(yy>=s.Y(0));s.o[z]=tinta(np.clip(.78-.12*(yy-s.Y(0))+(ruido(s.W,s.H,9,3,seed+41)-.5)*.3,.1,.96),P,.1)[z]      # soleira de pedra gasta
    for x in (53,215):      # tochas: haste de madeira, cesto e braço de ferro
        a=vazio(15,26);a[8:24,6:9]=np.array([[*q,255] for q in pal('8a5a34 6a4026 3a2016')],np.uint8)[None];a[6:10,3:12]=[*CHUMBO[2],255];a[6,3:12]=[*CHUMBO[4],255];a[9,4:11]=[*CHUMBO[0],255];a[4:6,3]=a[4:6,11]=a[4:6,7]=[*CHUMBO[3],255];a[16:19,2:13]=[*CHUMBO[2],255];a[16,2:13]=[*CHUMBO[4],255];s.prega(contorna(a,'120e14'),x,-18,2,3)
    s.prega(brasao_da_cidade(),134,-80,0,3);
    for x,p,q in ((31,T_VER,1),(237,T_AZU,2)):s.prega(flamula(46,seed+x,p,24,q),x,-9)
    return s
def brasao_da_cidade():
    """escudo com o rasgo no meio"""
    a=vazio(30,32);yy,xx=grade(30,32);X=np.abs(xx-14.5)/14;m=(X<1)&(yy<14)|(X<np.sqrt(np.clip(1-((yy-14)/17)**2,0,1)))&(yy>=14);a[m]=tinta(np.clip(.7-.03*(xx-15)-.012*(yy-16),.1,.95),T_AZU[1:],.1)[m];e=m&~nd.binary_erosion(m,iterations=2);a[e]=tinta(np.clip(.7-.02*(xx+yy-30),.1,.98),OURO,.1)[e];z=(np.abs(xx-14.5-2.4*np.sin(yy*.9))<3.4*np.sqrt(np.clip(1-((yy-15)/10)**2,0,1)));a[z]=[*RUP[4],255];z=(np.abs(xx-14.5-2.4*np.sin(yy*.9))<1.6*np.sqrt(np.clip(1-((yy-15)/9)**2,0,1)));a[z]=[*RUP[5],255];return contorna(a,CONT)
def frente_da_rua(c,seed):
    """primeiro plano: só o capim escuro na beira de baixo"""
    capim_da_frente(c,seed+15,pal('1a2420 24362a 385038 507048 74905a'))
def cidade2():
    c=Cidade('cidade2','6e94b4','1c1620',sx=.46,sy=.24,k=(.66,.60,.70),amb=(.93,.85,.86));c.vaos=[]
    ceu_da_cidade(c,145,[(150,96,70,15),(620,140,46,17),(900,100,88,19)],[('castelo',210,-6),('cogumelo',440,6),('torre',640,2),('foguete',830,4),('moinho',1180,0),('torre',1330,4)])
    fundo_de_casas(c,17,[(960,20,1)],((230,56),(560,60),(960,84)))
    c.terra,T=calcamento(143,[(210,3,60,14),(640,2,50,13),(980,4,96,22),(1240,2,40,14),(1560,3,44,16),(160,176,150,13),(860,176,170,12),(1500,176,150,13)]);avenida(c.terra,161,corta=());c.terra=quieta(PC_pisado(c.terra,149,.50,centro=92,meia=70),.38);corte(c.terra,172+BARRA,PED[:6],'1c1620',153);yb,cr=nossa_margem(c,[],2041,None,elevacoes=[(980,90,-8)],limiar=-6);CU.ar_no_fundo(c,'dcb8a0',.20);beira_viva(c,yb,401)
    c.casa(arco_da_rua(7),-60,9,.4);c.lampiao(40,14)
    # rua do mercado: casas atrás, barracas na frente
    A=Casa(132,131,parede=92,teto=56);A.muro(0,132,-18,2,alt=(10,11));A.cal(0,132,-54,-18,p=pal('4a3c4a 6c5a62 907a7c b09a94 ccb8aa e2d2c0 f2e6d4 fcf6ea'));A.enxaimel(0,132,-54,-17,em=(0,45,90,132));A.cal(-4,136,-92,-55,seed=3);A.enxaimel(-4,136,-92,-56,k=5,em=(-4,46,86,136));A.teto_largo(-4,136,-90,52,T_ROX);A.porta(111,25,47,p=T_VER[:6],visor=0,tipo='almofada')
    for i,x in enumerate((21,66,111)):A.janela(x,-64,15,20,flor=FLOR[i])
    c.casa(A,150);c.casa(barraca(84,141,T_VER,REB[2:],[FRUTA,FRUTA,PEIXE],pende=('alho','erva','linguica')),128,17,0)
    c.casa(barraca(74,143,T_AZU,REB[2:],[PEIXE,PEIXE],pende=('peixe','peixe','peixe'),telha=T_OCR),268,16,0);c.arvore(338,12,151,2,h=100,r=27)
    G=Casa(112,133,parede=54,teto=70);G.muro(0,112,-54,2,alt=(9,13));G.oitao(0,112,-54,76,T_VRD);G.porta(28,28,46,tipo='z');G.janela(80,-16,26,22,arco_=0,folhas=T_VRD);G.janela(56,-66,17,22,flor=FLOR[1]);c.casa(G,438);c.casa(barraca(78,145,T_ROX,T_OCR[2:],[ESTRANHA,ESTRANHA,FRUTA],pende=('pano','erva','pano')),540,17,0);c.lampiao(604,14)
    D=Casa(120,135,parede=56,teto=58);D.muro(0,120,-17,2,alt=(10,11));D.cal(0,120,-56,-17);D.enxaimel(0,120,-56,-16,em=(0,39,81,120),cruz=(2,0,3));D.teto_largo(0,120,-54,48,T_VER,k=2);D.chamine(96,-88,26);D.porta(60,26,47,p=T_VRD[:6]);D.janela(20,-18,14,20,folhas=T_AZU,flor=FLOR[2]);D.janela(100,-18,14,20,folhas=T_AZU,flor=FLOR[2]);c.casa(D,706)
    # o disco caído virou loja
    ds=disco();ds=ds[:-6];na_parede(ds,toldo(52,13,7,T_VRD,REB[2:]),100,49,0,6,.6);c.em(ds,980,14,.5);c.em(rampa_do_disco(),991,22,.1);c.acende(988,6,64,'ffb858',.55,.9,None,.8);c.acende(960,-70,70,'70ffd8',.14,.9,None,0);c.LZ+=[[940,-64,40,'#7cf4d8'],[980,20,46,'#ffb050',.34]]
    
    for x,dy,a in ((868,16,monte_de_terra(60,16,3)),(1090,17,monte_de_terra(74,18,5)),(920,18,caixote(8,24,20,carga=ESTRANHA)),(1040,18,barril(21))):c.em(a,x,dy,.4)
    c.lampiao(1130,14,lado=-1);c.em(mastro(78,3),862,14)
    # a Casa de Caça
    c.casa(casa_de_caca(),1270);c.em(mural(9).pronta()[0],1420,13);c.arvore(1502,12,157,1,h=96,r=26)
    for x,sd in ((1158,33),):c.em(alvo(15,sd),x,15)
    # o portão
    c.casa(portao_das_cacadas(),1740);
    for x in (1659,1821):c.FG.append([x,-31,.62,'v',0]);c.acende(x,-38,128,f=1.05,halo=58,chao_=.62)
    c.lampiao(1560,14);c.lampiao(1926,14,lado=-1);E=Casa(92,137,parede=54,teto=54);E.muro(0,92,-58,2);E.teto_largo(0,92,-56,48,T_AZU,k=2);E.porta(28,26,47,p=pal('1c1018 3a1c20 5c2c28 80402e a86440 cc8c58'),visor=0,tipo='almofada');E.janela(68,-16,24,20,arco_=0,flor=FLOR[2]);c.casa(E,2000);c.em(barril(23),1944,17);c.em(caixote(25,26,22),1536,17)
    for x0,x1,y,cai,sd in ((330,396,-68,8,15),(604,658,-68,7,17),(758,862,-74,13,19)):v=varal(x1-x0,cai,sd);c.pendura(v,(x0+x1)//2,y,[2,v.shape[0],1.6,3,14],c.gc)
    fim_da_rua(c,1,811);fecha_cidade(c,yb,cr,2090,());c.solta('folha',8,[('e0904a','ffd08a'),('8cb45a','d0e08c')],-100,152);c.op('e','bando',17,-92,'#fff4ec',6,'a');frente_da_rua(c,2101);c.sons=[['fogo',1659,150,.3],['fogo',1821,150,.3],['vento',1740,500,.5],['vento',600,900,.2]];return CE.enxuga(c)
def monte_de_terra(w,h,seed):
    """terra revirada onde o disco cravou, com relva por cima"""
    o=vazio(w,h);yy,xx=grade(w,h);u=(xx-w/2)/(w/2);m=quebra(np.pad(yy>h-1-(h-3)*np.sqrt(np.clip(1-u*u,0,1))*(.75+.25*np.sin(xx/5)),3),seed,1.6,8)[3:-3,3:-3];t=.6-.35*yy/h-.2*u+(fbm(w,h,6,4,seed,2)-.5)*.6;o[m]=tinta(np.clip(t,.03,.97),pal('1e1618 3a2a24 5a4232 7c6044 a08460 c4aa80'),.15)[m];z=m&(fbm(w,h,8,4,seed+1,2)>.52)&(yy<h*.6);o[z]=tinta(np.clip(t+.15,.05,.97),RELV[1:],.15)[z];return contorna(o,CONT)
from pecas import pisado as PC_pisado
if __name__=='__main__':roda_vivo('cidade',[cidade1,cidade2],'Arte da cidade: a praça e a rua do mercado.')
