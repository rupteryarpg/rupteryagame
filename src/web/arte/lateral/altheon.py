# Altheon, refeito em 23/12/2026 no padrão dos trechos novos: a cidade suspensa. 1: meio-dia azul nos Jardins, com o templo colossal visto de
# quina, a fonte do grifo e o aqueduto ao longe. 2: fim de tarde lilás e pêssego no Templo Suspenso, com o dragão de pedra enroscado na ruína,
# a árvore de cristal e o espelho d'água. As plantas são as do atlas do jogo; o mármore, o dragão e o chão são desenhados aqui.
import sys
from pecas import *
from ceus import *
from cnossos import Sitio,rodape_ruina,capim_da_frente,soltas
from atrio import degraus_redondos
from bosque import raso,no_chao,pe_solto,sol_no_chao,ao_longe,leve
MAR=pal('3c4258 5e667c 878d9c adb1b4 cfcfc8 e7e2d4 f7f2e2 fffdf2');AZUL=pal('10264a 1a3c6c 285690 3c74ae 5c96c8 88b8dc b8d8ec e0f0f6');OURO=pal('4e301a 805020 b47c2c dcaa40 f4d274 fff0b0');RELVA=pal('173f44 235a56 347668 4c927a 6cb090 94cca4 bce4b6 e4f8d0')
TRO=pal('2c1a1c 4c2e2a 6e4638 926448 b4865c d0aa7a e8d0a0');COPA=pal('163c46 215a5c 307a70 48987e 6cba90 98d8a4 c4f0b8 ecffd8');HERA_=pal('1c4a3c 2c6a4a 44885a 68a86c 98c884 ccE8a8'.lower());FLOR=pal('4a4ca0 7a80d0 b0b8f0 e8ecff')
def beira_acesa(a,cor_,de=(-1,-1),f=.8,esp=2):return recorte_de_sol(a,cor_,de,f,esp)
def hexa(c):return '%02x%02x%02x'%tuple(int(v) for v in c)
# ---------- a cidade ao longe ----------
@guarda
def cidade(w,h,seed,p,az,ou,cor_,f,L,ruina=0.,arcada=1):
    """torres de mármore que saem do mar de nuvens, com cúpula azul, ligadas por passarelas em arco. L=[(x, largura, altura, 'c' cúpula, 'p' ponta,
       't' terraço, 'r' partida)]. Repete na largura"""
    o=vazio(w*2,h);r=random.Random(seed);yy,xx=grade(w*2,h);nz=fbm(w*2,h,26,22,seed,3)-.5
    if arcada: # passarelas, atrás
        S=sorted(L)
        for (x0,a,b,_),(x1,a2,b2,_2) in zip(S,S[1:]):
            if x1-x0>150 or r.random()<ruina:continue
            y=h-min(b,b2)*r.uniform(.45,.62);e=9;v=(xx-x0)%26-13;arc=(yy>y+e)&(yy<y+e+13)&(np.abs(v)>np.sqrt(np.clip(169-(yy-y-e-13)**2,0,169)))
            for k in (0,w):m=(xx>x0+k)&(xx<x1+k)&(((yy>=y)&(yy<y+e))|arc);t=.60-.10*(yy-y)/e+nz*.4+.18*(yy<y+1.5)-.2*(yy>y+e);o[m]=cheia(w*2,h,p,t)[m]
    for i,(x,a,b,q) in enumerate(sorted(L,key=lambda v:-v[2])):
        s=random.Random(seed*3+i);J=[];Y=0;l=a/2.;corpo=[]
        while Y<b:k=min(b-Y,s.uniform(.24,.46)*b);corpo.append((Y,Y+k,l));Y+=k;l*=s.uniform(.74,.90)
        for k in (0,w):
            X=xx-x-k
            for u0,u1,l_ in corpo:
                m=(np.abs(X)<l_)&(h-yy>u0)&(h-yy<=u1);t=.66-.40*X/l_+nz*.45;v=h-yy;t=np.where(u1-v<3.5,t+.20,t);t=np.where((u1-v>=3.5)&(u1-v<6),t-.24,t);jan=(np.abs(((X/l_*2.5)%1)-.5)<.17)&((v-u0)%19>6)&((v-u0)%19<14)&(u1-v>8)&(np.abs(X)<l_*.86);t=np.where(jan,t-.34,t);o[m]=cheia(w*2,h,p,t)[m];c_=(np.abs(X)<l_+2)&(u1-v<2)&(u1-v>=0);o[c_]=cheia(w*2,h,p,.92-.25*X/l_)[c_]
            l_=corpo[-1][2]
            if q=='c':d=np.hypot(X/(l_*1.02),(yy-h+b)/(l_*1.05));m=(d<1)&(yy<h-b);t=.58-.36*X/l_+nz*.3+.10*(np.abs(((np.arcsin(np.clip(X/np.maximum(1,l_*np.sqrt(np.clip(1-((yy-h+b)/(l_*1.05))**2,0.01,1))),-1,1))*3))%1-.5)>.36);o[m]=cheia(w*2,h,az,t)[m];Yt=int(h-b-l_*1.05);o[max(0,Yt-8):Yt+1,int(x+k):int(x+k)+2]=[*ou[4],255]
            elif q=='p':m=(yy<h-b)&(yy>h-b-l_*2.6)&(np.abs(X)<(yy-h+b+l_*2.6)/2.6);o[m]=cheia(w*2,h,az,.60-.5*X/l_+nz*.3)[m]
            elif q=='r':o[(yy<h-b+(X+l_)*.9+7*ruido(w*2,2,6,2,seed+i)[0])&(np.abs(X)<l_+3)]=0
    o=dobra(o,w);yy=np.arange(h)[:,None];fz=np.clip(f+.42*np.clip((yy/h-.45)/.55,0,1),0,.94);q=np.floor((fz+(bay(h,w)-.5)*.05)*16)/16;v=o[...,:3]*(1-q[...,None])+pal(cor_)[0]*q[...,None];o[...,:3]=np.where(o[...,3:]>0,v,0).astype(np.uint8);return indexa(o,24)
def templo_colossal(seed,p,az,ou,W=500,H=300,xc=336,dy=15,q=.86,D=74,n=6,q2=.79,D2=52,n2=5,alt=150,raio=15,partidas=None,lado_=None,comida=(.30,.56),ate2=1.6,mato=None,flor=None,parede='1c2c50 2a4270 3c5a8c 5478a4',sombra2=.40):
    """templo visto de quina e de baixo: a coluna do canto é a mais perto e passa do alto do quadro; a fachada foge para a esquerda e a lateral para a
       direita, cada plano com a sua luz. partidas e lado_: {coluna: quanto ainda está em pé}. comida: trecho do frontão que caiu (0 a 1) ·
       ate2: até que coluna o entablamento da lateral resiste. Devolve (peça, vãos dos estandartes [(x, y do alto, escala)])"""
    o=vazio(W,H);yy,xx=grade(W,H);hz=H-dy;partidas=partidas or {};lado_=lado_ or {};fx=lambda k:xc-D*(1-q**k)/(1-q);lx=lambda k:xc+D2*(1-q2**k)/(1-q2);E=xx<=xc
    S=np.where(E,1-(xc-xx)*(1-q)/D,1-(xx-xc)*(1-q2)/D2);S=np.clip(S,.05,1.);V=(yy-hz)/S;U=np.where(E,np.log(S)/np.log(q),np.log(S)/np.log(q2));fe=n-1+.42;fd=n2-1+.42;den=E&(U<fe)|~E&(U<fd);nz=fbm(W,H,34,20,seed,3)-.5;gr=ruido(W,H,6,4,seed+1)-.5;LU=np.where(E,.70,sombra2)
    top=-(4+alt)
    # degraus
    for j in range(3):
        y1=14-6*j;y0=y1-6;ex=.30-.13*j;m=(E&(U<fe+ex)|~E&(U<fd+ex))&(V<=y1)&(V>y0);t=LU+.02+nz*.5+gr*.16+.24*(V<y0+1.5)-.16*(V>y1-1.6);ju=(np.floor(U*2.3+j*.5)!=np.floor(np.roll(U*2.3+j*.5,1,1)))&(V>y0+1.5);t=np.where(ju,t-.22,t);o[m]=cheia(W,H,p,t)[m]
    # parede de dentro, na sombra, com a porta alta de bronze azul
    PA=pal(parede);m=den&(V<=-4)&(V>top)&(U<np.where(E,fe-.3,min(fd-.3,ate2+.3)));t=.34+.30*(V-top)/alt*.6+nz*.7+np.where(E,.12,-.10);fi=np.floor((V+400)/13.);ju=((V+400)%13<1.0)|(np.abs((U*3.4+.5*(fi%2))%1)<.045);t=np.where(ju,t-.16,t);o[m]=cheia(W,H,PA,t)[m]
    u0,u1=1.86,3.14;m=E&(U>u0)&(U<u1)&(V<=-4)&(V>-104);b=np.minimum(U-u0,u1-U);t=.46+nz*.5-.16*(np.abs(U-(u0+u1)/2)<.02)+.14*(((V+104)%31)<2)-.14*((((V+104)%31)>=2)&(((V+104)%31)<4));o[m]=cheia(W,H,az[:6],t)[m];z=E&(U>u0-.12)&(U<u1+.12)&(V<=-4)&(V>-112)&~m;o[z]=cheia(W,H,ou,.52+nz*.6+.2*(V<-109))[z];z=m&(np.abs(((U-u0)*7)%1-.5)<.13)&(np.abs(((V+104)%31)-16)<2.2);o[z]=cheia(W,H,ou,.62)[z]
    # colunas: as de longe primeiro
    C=[(k,fx(k),q**k,partidas.get(k,1.),0) for k in range(1,n)]+[(k,lx(k),q2**k,lado_.get(k,1.),1) for k in range(1,n2)]+[(0,xc,1.,partidas.get(0,1.),0)]
    for k,x,s,f,l in sorted(C,key=lambda v:v[2]):
        h_=int(round((alt+2)*s*f));R_=max(3,raio*s);a=pilar(h_,R_,p,seed+k*7+l*50,quebrado=(1 if (k+l)%2 else -1) if f<1 else 0,canal=max(3,int(round(5*s))));a=tambores(np.pad(a,((0,0),(1,1),(0,0))),seed+k,10,max(12,a.shape[0]-12),None,(14,26))
        g=(.62 if l else .90) if k else .98;a[...,:3]=np.clip(a[...,:3]*(g*np.array((.93,.97,1.06)) if l else g*np.array((1.02,1.01,.98))),0,255);sm=a[...,3]>0;px=int(round(x))-a.shape[1]//2;py=int(round(hz-4*s))-a.shape[0];t_=vazio(W,H);cola(t_,a,px,py);projeta(o,t_[...,3]>0,6,2,.62,3);cola(o,t_,0,0)
    # entablamento: arquitrave, friso azul com losangos de ouro, cornija
    falta=np.zeros((H,W),bool)
    for k,f in partidas.items():
        if f<1:falta|=E&(np.abs(U-k)<.62+.5*gr)
    caiu_=quebra(falta|(~E&(U>ate2+(V-top)*.012+nz*.5)),seed+5,3,9)
    for a0,a1,pp,k_ in ((0,-9,p,.0),(-9,-20,az,.02),(-20,-27,p,.10)):
        m=den&(V<=top+a0)&(V>top+a1)&~caiu_;d=(top+a0)-V;t=LU+k_+nz*.5+gr*.14+.20*((V-(top+a1))<1.6)-.18*(d<1.4);o[m]=cheia(W,H,pp,t)[m]
        if pp is az:lo=np.abs((U*2.0)%1-.5)*2.4+np.abs(V-(top-14.5))/4.6;z=m&(lo<.78);o[z]=cheia(W,H,ou,LU-.02+nz*.5)[z];z=m&(lo<.34);o[z]=cheia(W,H,az,.92)[z]
    # frontão gasto
    y0=top-27;A=(1/S-1)/max(.01,1/(q**fe)-1);hp=54.;alto_=hp*(1-np.abs(2*A-1))*(A>=0)*(A<=1);m=E&(U<fe+.1)&(V<=y0)&(V>y0-alto_-7);co=(V<y0-alto_+1);t=LU-.10+nz*.55+gr*.1;o[m]=cheia(W,H,az,t)[m];o[m&co]=cheia(W,H,p,LU+.12+nz*.4+.16*(V<y0-alto_-5))[m&co]
    an=np.hypot((A-.5)*3.2,(V-y0+20)/22.);z=m&~co&(np.abs(an-.62)<.10);o[z]=cheia(W,H,ou,.62+nz*.5)[z];z=m&~co&(((np.abs(A-.5)*9.)+np.abs(V-y0+20)/13.)<.8);o[z]=cheia(W,H,ou,.78+nz*.4)[z];z=m&~co&(np.abs(V-y0+17+np.abs(A-.5)*36)<4.5*(1-np.abs(A-.5)*2.6))&(np.abs(A-.5)>.10)&(np.abs(A-.5)<.34);o[z]=cheia(W,H,ou,.55+.2*np.cos(A*160)+nz*.3)[z]
    fo=E&(V<=y0+1)&(A>comida[0]+nz*.22)&(A<comida[1]+nz*.22)&(V<y0-9-26*np.abs((A-(comida[0]+comida[1])/2)/max(.01,(comida[1]-comida[0])/2))**2+nz*16);fo=quebra(fo,seed+9,3,8);o[fo]=0;b=(o[...,3]>0)&nd.binary_dilation(fo,iterations=2);o[b]=cheia(W,H,p,.74+gr*.6)[b]
    o=contorna(gasta(o,seed+11,(9,22)),hexa(p[0]))[1:-1,1:-1];trinca(o,seed+13,p,26,comp=(10,34))
    if mato is not None:hera(o,seed+15,mato,.52,(4,34),cheia=.9);trepadeira(o,seed+17,mato,20,(16,70),flor)
    return o,[(int(fx(k+.5)),int(hz+(top+3)*q**(k+.5)),q**(k+.5)) for k in range(n-1)]
def fonte_do_grifo(seed,p,az,n=8):
    """bacia larga de mármore com a faixa de escamas azuis e, no meio, o grifo sentado no tambor de onde saem quatro bicas. Devolve (pedra, máscara da água,
       canto dela, fios em quadros)"""
    W,H=256,176;cx,cy=128,H-31;o=vazio(W,H);yy,xx=grade(W,H);degraus_redondos(o,cx,cy+9,125,14,8,p,seed);T,f,b=degraus_redondos(o,cx,cy,112,14,17,p,seed+1);X=(xx-cx)/112.;an=np.arcsin(np.clip(X,-1,1))*19;z=f&(b>=3)&(b<14);fl=((b>=8.5).astype(int));u=(an+.5*fl)%1-.5;v=(b-3-5.5*fl)/5.5;d=np.hypot(u*2,v*1.05);t=.46-.24*X+.20*(np.floor(an+.5*fl)%2)+(ruido(W,H,3,3,7)-.5)*.2;o[z]=tinta(np.clip(t,.03,.97),az[1:7],.1)[z];q=z&(d>.80);o[q]=tinta(np.clip(.80-.25*X,.03,.97),p,.1)[q];o[f&((np.abs(b-3)<.6)|(np.abs(b-14)<.6)),:3]=p[2]
    ag=((xx-cx)/99.)**2+((yy-cy)/10.)**2<=1;e=nd.binary_dilation(ag)&~ag;o[e,:3]=p[1];o[ag]=0;t_=vazio(W,H);degraus_redondos(t_,cx,cy-9,35,5.5,12,p,seed+3);yb=cy-9
    for i,s in enumerate((-.72,-.26,.26,.72)): # carrancas das bicas
        x=cx+s*35;y=yb+8;m=np.hypot(xx-x,(yy-y)*.9)<4.4;t_[m]=tinta(np.clip(.70-.09*(xx-x)-.08*(yy-y),.05,.95),OURO,.1)[m];t_[int(y+1):int(y+3),int(x-1):int(x+2),:3]=OURO[0]
    g=cresce(peca('ctAngel'),.98,3);g=troca(g,p,.02,1.);trinca(g,seed+5,p,5,comp=(8,22));musgo_em(g,seed+6,HERA_[1:],.60,(2,7));base(t_,g,cx,yb+3);t_=contorna(t_,hexa(p[0]))[1:-1,1:-1];cola(o,t_,0,0);o=contorna(o,hexa(p[0]))[1:-1,1:-1];ag&=o[...,3]==0
    F=vazio(W*n,H);P=pal('5cb8d8 94dcec d0f6fa ffffff');r=random.Random(seed)
    def fio(x0,y0,x1,y1,arco_,fase,larga=1,dens=.76):
        L=max(6,int(abs(y1-y0)+abs(x1-x0)*.8+arco_))
        for j in range(L):
            u=j/(L-1.);a=x0+(x1-x0)*u;c_=y0+(y1-y0)*u*u-arco_*4*u*(1-u)*.5
            for k in range(n):
                t=(u*L/12.-(k/n+fase))%1
                if t<dens:
                    for l in range(larga):
                        A,B=int(round(a))+l,int(round(c_))
                        if 0<=A<W and 0<=B<H:F[B,k*W+A]=[*P[3 if t<.18 else 2 if t<.44 else 1 if t<.64 else 0],255]
    for s in (-.72,-.26,.26,.72):
        for w_ in range(3):fio(cx+s*35+w_-1,yb+10,cx+s*58+w_*1.4*s,cy+4-2*abs(s),0,r.random(),1,.86)
    for s in (-1,1):fio(cx+s*98,cy-1,cx+s*44,cy+3,40,r.random(),2);fio(cx+s*82,cy+7,cx+s*30,cy+7,30,r.random(),2)
    for k in range(n):
        q=random.Random(seed+k*7)
        for _ in range(40):x=cx+q.choice((-24,-9,9,24,-44,44,-30,30))+q.uniform(-7,7);y=cy+q.uniform(-2,7);F[int(y),k*W+int(x)]=[*P[q.choice((2,3))],255]
    ys,xs=np.where(ag);return o,ag[ys.min():ys.max()+1,xs.min():xs.max()+1],(int(xs.min()),int(ys.min())),F
# ---------- chão ----------
def lajeado(w,h,seed,p,campo_,limiar,mato=None,tam=(30,104),ach=.46,junta=(2.0,4.8),lasca=.34,veio=.62):
    """lajes grandes de mármore, irregulares e gastas, com a relva crescendo nas juntas. Nada de fileira: os centros são sorteados um a um, cada laje com
       o seu tamanho, e as de trás encolhem com a distância. Onde campo_ fica abaixo do limiar no meio da laje, ela falta e a relva abre. Devolve (imagem, máscara)"""
    r=np.random.RandomState(seed);esc=lambda y:.50+.62*np.clip((np.asarray(y,float)-BARRA)/170.,0,1.1);P=np.zeros((0,3))
    for q,n in ((1.,260),(.72,900),(.50,1700),(.34,2600)): # primeiro as grandes; as menores ocupam o que sobrou
        for _ in range(n):
            x=r.uniform(-40,w+40);y=r.uniform(-30,h+30);R=(tam[0]+(tam[1]-tam[0])*q*r.uniform(.82,1.12))*.5*float(esc(y))
            if not len(P) or (np.hypot(P[:,0]-x,(P[:,1]-y)/ach)>(P[:,2]+R)*.93).all():P=np.vstack([P,[x,y,R]])
    n=len(P);yy,xx=grade(w,h);wx=(fbm(w,h,26,15,seed+4,3)-.5)*13;wy=(fbm(w,h,26,15,seed+5,3)-.5)*6;d,i=cKDTree(P[:,:2]/[1,ach]).query(np.stack([(xx+wx).ravel(),((yy+wy)/ach).ravel()],1),k=5);d=d-P[i,2]*.86;o5=np.argsort(d,1)[:,:2];d=np.take_along_axis(d,o5,1).reshape(h,w,2);i=np.take_along_axis(i,o5,1).reshape(h,w,2)[...,0];f=(d[...,1]-d[...,0])*.5
    cx=np.clip(P[:,0].astype(int),0,w-1);cy=np.clip(P[:,1].astype(int),0,h-1);tem=campo_[cy,cx]+r.uniform(-.03,.03,n)>limiar;e=esc(yy);J=np.maximum(1.25,(junta[0]+(junta[1]-junta[0])*fbm(w,h,38,20,seed+6,3))*e*(.8+.4*ruido(w,h,7,4,seed+7)));T=tem[i]&(f>J)
    dx=(xx-P[i,0])/P[i,2];dy=(yy-P[i,1])/(P[i,2]*ach);an=r.uniform(0,6.283,n);cort=dx*np.cos(an)[i]+dy*np.sin(an)[i]+(ruido(w,h,8,5,seed+8)-.5)*.34;T&=~((r.rand(n)<lasca)[i]&(cort>r.uniform(.52,.86,n)[i])) # canto lascado
    T&=~((r.rand(n)<.26)[i]&(np.abs(dx*np.sin(an)[i]-dy*np.cos(an)[i]+(fbm(w,h,20,12,seed+9,3)-.5)*.7)<.045)) # laje que se partiu ao meio
    T=nd.binary_opening(nd.median_filter(T,3),np.ones((3,5)));l_,q_=nd.label(~T);t_=nd.sum(~T,l_,range(1,q_+1));T|=np.isin(l_,[k+1 for k in range(q_) if t_[k]<26]);man=fbm(w,h,190,60,seed+10,3)-.5;gas=fbm(w,h,34,15,seed+11,3);t=.52+((r.rand(n)-.5)*.34)[i]+man*.46+(gas-.5)*.46+(ruido(w,h,5,3,seed+12)-.5)*.10-.05*(dx*.6+dy)
    ang=r.uniform(-.7,.7,n)[i];fase=(xx*np.sin(ang)*.55+yy*np.cos(ang)*1.5)/13.+(fbm(w,h,46,26,seed+13,3)-.5)*7+i*1.7;ve=(np.abs(np.sin(fase))<.075)&(r.rand(n)<veio)[i]&(gas>.36) # veio do mármore
    t=np.where(ve,t-.15,t);furo=(ruido(w,h,4,2.6,seed+14)>.93)&(gas<.56);t=np.where(furo,t-.16,t);t=np.where(np.roll(furo,1,0)&~furo,t+.10,t) # pedra picada pela chuva
    dt=nd.distance_transform_edt(T);cima=T&~np.roll(T,2,0);lad=T&~np.roll(T,2,1);bai=T&~np.roll(T,-2,0);t=np.where(lad,t+.08,t);t=np.where(cima,t+.15,t);t=np.where(bai,t-.17,t);t=np.where((dt<6)&(gas>.54),t-.10,t);m=len(p);o=vazio(w,h);k=limpa(np.clip(t*m,0,m-1).astype(int),3);k=np.where(ve,np.maximum(0,k-1),k);k=np.where(cima|bai|furo,np.clip(t*m,0,m-1).astype(int),k);o[T,:3]=p[k[T]];o[T,3]=255
    if mato is not None: # musgo que sobe da junta para o tampo
        g=T&(dt<3+9*fbm(w,h,24,12,seed+15,3))&(fbm(w,h,60,26,seed+16,3)>.55)&(ruido(w,h,5,3,seed+17)>.34);g=nd.median_filter(g.astype(np.uint8),3)>0;v=tinta(np.clip(.22+.55*ruido(w,h,3,2,seed+18)+.2*(np.roll(g,1,0)<g),.02,.98),mato,.2);o[g]=v[g]
    return o,T
def rosa_de_mosaico(o,T,cx,cy,rx,ry,seed,claro,azul,ouro,cama,falta=()):
    """a única peça azul do piso: rosa de oito pontas dentro de uma onda, em tessela, deitada na frente da fonte. As lajes em volta param nela, e a
       relva e o tempo já levaram uns pedaços. falta=[(x, y, tamanho)], de -1 a 1"""
    H,W=o.shape[:2];yy,xx=grade(W,H);X=(xx-cx+(fbm(W,H,60,30,seed+9,2)-.5)*5)/rx;Y=(yy-cy+(fbm(W,H,60,30,seed+8,2)-.5)*3)/ry;r=np.hypot(X,Y);an=np.arctan2(Y,X);ts=tessela(W,H,seed);ga=fbm(W,H,54,26,seed+3,3)-.5;m=r<1;q=cheia(W,H,claro,.70+.20*ts+.5*ga,None,.05)
    pe=lambda n,g:np.abs(((an/(2*np.pi)*n+g)%1)-.5)*2 # 1 na ponta, 0 entre pontas
    for n,g,ra,b,pp,k in ((8,.0,.62,.25,azul,.62),(8,.5,.70,.24,azul,.36)):z=r<b+(ra-b)*pe(n,g)**1.5;q[z]=cheia(W,H,pp,k+.22*ts+.4*ga+.12*np.sign(np.sin(an*n+g*6.283)),None,.05)[z]
    z=r<.135;q[z]=cheia(W,H,ouro,.66-.12*(X+Y)/.13+.22*ts,None,.05)[z];z=(r>.755)&(r<.955);q[z]=cheia(W,H,azul,.46+.24*ts+.5*ga,None,.05)[z];on=np.abs((r-.855)-.050*np.sin(an*17))<.026;q[on&z]=cheia(W,H,claro,.84+.2*ts+.3*ga,None,.05)[on&z]
    for a_,b_ in ((.735,.762),(.948,.972)):z=(r>=a_)&(r<b_);q[z]=cheia(W,H,ouro,.52+.3*ts+.4*ga,None,.05)[z]
    z=r>=.972;q[z,:3]=np.where((Y<0)[z][:,None],cama[0],cama[-1]);some=(fbm(W,H,30,15,seed+20,3)+.10*(r>.72)>.655);m&=~some;v=o.copy();o[m]=q[m];o[m,3]=255
    for i,(a_,b_,l) in enumerate(falta):z=m&(((X-a_)/l)**2+((Y-b_)/(l*1.2))**2+ts*1.1+(fbm(W,H,15,8,seed+40+i,2)-.5)*.8<.95);caiu(o,z,Y,seed+50+i,cama,[azul[3],ouro[3],claro[4]])
    T|=m;return m
def gramado(w,h,seed,p,flores=(),n=0,canteiro=.52):
    """relva quieta: manchas largas, tufos curtos e poucas flores miúdas em roda"""
    k=relva(w,h,p,seed,.40);o=vazio(w,h);o[...,3]=255;o[...,:3]=p[np.clip(k,0,len(p)-1)];o=aquieta(o,256,3);r=random.Random(seed+1);d=fbm(w,h,70,26,seed+2,3)
    for _ in range(int(w*.55)): # fiapos soltos
        x=r.randrange(2,w-3);y=r.randrange(BARRA-30,h-2);a=r.randrange(2,4+int(3*max(0,y-BARRA)/170.));c=min(len(p)-1,k[y,x]+r.choice((1,2,2)));s=r.choice((-1,0,1))
        for j in range(a):o[y-j,min(w-1,max(0,x+(s if j>1 else 0))),:3]=p[c]
    for _ in range(n):
        x=r.randrange(4,w-5);y=r.randrange(BARRA+6,h-30)
        if d[y,x]<canteiro:continue
        C=flores[r.randrange(len(flores))]
        for i in range(r.randrange(2,6)):
            X=x+r.randrange(-9,10);Y=y+r.randrange(-4,5)
            if 1<X<w-2 and 1<Y<h-2:o[Y,X,:3]=C[2];o[Y,X+1,:3]=C[1];o[Y-1,X,:3]=C[-1];o[Y+1,X,:3]=(o[Y+1,X,:3]*.7).astype(np.uint8)
    return o
def laje_solta(w,h,seed,p,mato):
    """laje de jardim assentada na relva: tampo claro e gasto, canto lascado, capim que fecha a beira"""
    a=lajedo(w,h,seed,p,mato,4);n=fbm(a.shape[1],a.shape[0],14,8,seed+2,3);z=(a[...,3]>0)&(n>.70);a[z,:3]=(a[z,:3]*.88).astype(np.uint8);return a
# ---------- dragão ----------
def serpe(o,pts,p,seed,esc=6.,luz=(-.30,-.62),ventre=None):
    """corpo de dragão em pedra: tubo coberto de escamas em fiadas trocadas, com placas largas no ventre. pts=[(x,y,raio)]"""
    H,W=o.shape[:2];C=np.array(curva(pts,14));Q=[]
    for (x0,y0,r0),(x1,y1,r1) in zip(C,C[1:]):
        n=max(1,int(math.hypot(x1-x0,y1-y0)));Q+=[(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,r0+(r1-r0)*i/n) for i in range(n)]
    P=np.array(Q);R=P[:,2].max()+3;x0,x1=max(0,int(P[:,0].min()-R)),min(W,int(P[:,0].max()+R)+1);y0,y1=max(0,int(P[:,1].min()-R)),min(H,int(P[:,1].max()+R)+1);yy,xx=np.mgrid[y0:y1,x0:x1];d,i=cKDTree(P[:,:2]).query(np.stack([xx.ravel(),yy.ravel()],1));d=d.reshape(xx.shape);i=i.reshape(xx.shape);T=np.gradient(P[:,:2],axis=0);T/=np.maximum(.001,np.hypot(T[:,0],T[:,1]))[:,None];rr=np.maximum(.6,P[i,2]);lado=(xx-P[i,0])*-T[i,1]+(yy-P[i,1])*T[i,0];v=np.clip(lado/rr,-1,1);vo=np.arcsin(v)*rr;e=esc*np.clip(rr/20.,.55,1.15)
    f=i/e;li=np.floor(f);fu=f-li;g=vo/(e*1.15)+.5*(li%2);co=np.floor(g);fv=np.abs(g-co-.5);tom=np.random.RandomState(seed).rand(997)[((li*31+co*17).astype(int))%997];ux=(xx-P[i,0])/rr;uy=(yy-P[i,1])/rr;m=d<=rr;arco_=fu+fv*fv*1.7
    t=.50+.44*(ux*luz[0]*1.4+uy*luz[1]*1.4)+(tom-.5)*.12+.10*(arco_<.34)-.15*((arco_>.84)&(arco_<1.12));bx=uy*1.0+ux*.15;ve=bx>.46;t=np.where(ve,.44+.20*(1-fu)-.26*(bx-.46)-.20*((i%(e*1.5))<1.3)-.10*ux,t);t=np.where(d>rr*.90,t-.10,t);n=len(p);k=np.clip(t*n,0,n-1).astype(int);k=np.where(d>rr-1.,0,k);s=o[y0:y1,x0:x1];s[m,:3]=p[k[m]];s[m,3]=255
_DR=dict(cabeca=((16,62),(16,44),(20,28),(21,12),(27,-2),(62,-2),(75,16),(75,29),(62,25),(54,18),(46,18),(41,25),(40,36),(45,50),(47,62)),asa=((40,34),(60,52),(72,60),(94,42),(99,34),(106,36),(104,41),(142,42),(191,58),(191,62),(142,55),(135,62),(142,82),(158,113),(154,113),(138,96),(122,83),(111,83),(105,95),(101,119),(98,119),(95,100),(84,83),(79,83),(69,95),(66,95),(58,78),(44,62),(40,54)))
def parte_do_dragao(k,f,seed,p):
    a=peca('fly_Dragon_big');h,w=a.shape[:2];m=poligono(w,h,_DR[k]);a[~m]=0;a=recorta(maior(a,1));a=troca(a,p,.03,1.);b=cresce(a,f,seed,10,.05,hexa(p[0]));trinca(b,seed+1,p,5,comp=(8,22));return b
def dragao(seed,p,pc,mato,flor):
    """o dragão de pedra enroscado na ruína: a asa aberta atrás, o corpo que sobe em voltas pela coluna, o pescoço e a cabeça baixa, olhando quem chega"""
    W,H=450,300;cx=225;by=H-16;o=vazio(W,H);pt=lambda L:[(cx+x,by+y,r) for x,y,r in L]
    def poe(a,x,y,k=.6):t=vazio(W,H);base(t,a,cx+x,by+y);projeta(o,t[...,3]>0,5,4,k,4);cola(o,t,0,0)
    col=lambda h,r,s,q=0:tambores(np.pad(pilar(h,r,pc,s,quebrado=q,canal=4),((0,0),(1,1),(0,0))),s,12,h-12,None,(13,24))
    poe(parte_do_dragao('asa',1.55,seed,p),92,-34);poe(escuro(col(118,11,seed+1,1),.80),-150,2);poe(escuro(col(92,11,seed+2,-1),.84),178,4)
    tr=lambda P,s:serpe_(o,pt(P),p,s)
    def serpe_(o,P,p,s):t=vazio(W,H);serpe(t,P,p,s);projeta(o,t[...,3]>0,5,5,.55,5);cola(o,t,0,0)
    # voltas de trás da coluna
    for P,s in (([(120,-24,21),(104,-52,19),(66,-66,17),(48,-72,16)],1),([(118,-62,17),(102,-88,15),(70,-98,14),(54,-104,13)],2),([(112,-98,13),(98,-120,12),(72,-128,11),(60,-134,10)],3)):tr(P,seed+s)
    poe(col(268,14,seed+3),84,4)
    tr([(-66,-34,22),(-40,-62,24),(0,-66,25),(40,-46,25),(84,-26,24),(118,-24,21)],seed+11)
    for P,s in (([(48,-72,16),(60,-66,17),(88,-60,18),(112,-60,17),(118,-64,17)],4),([(54,-104,13),(66,-100,14),(88,-96,14),(108,-96,13),(112,-100,13)],5),([(60,-134,10),(70,-130,11),(88,-128,11),(104,-130,10)],6)):tr(P,seed+s)
    ca=vira(parte_do_dragao('cabeca',1.80,seed+7,p));poe(ca,-72,14,.55)
    tr([(-50,-26,19),(-86,-8,20),(-128,-2,17),(-168,0,12),(-196,-2,7),(-214,-10,2)],seed+13) # a cauda dá a volta pela frente
    for x,y,w,h_,g in ((-20,6,58,26,-7),(150,7,64,30,8),(196,9,40,20,-14),(-190,9,46,22,10),(64,10,40,18,4)):poe(bloco(w,h_,seed+int(x)+300,pc,g),x,y,.6)
    musgo_em(o,seed+17,mato[1:],.50,(2,8));hera(o,seed+18,mato,.62,(3,20),cheia=.8);trepadeira(o,seed+19,mato,9,(14,60),flor);return recorta(o)
# ---------- árvore de cristal ----------
def cristal_vivo(w,h,seed,p,n=8,faces=6):
    """cristal lapidado que gira devagar: n quadros, com a luz passando de face em face"""
    o=vazio((w+4)*n,h+4);yy,xx=grade(w+4,h+4);cx=(w+3)/2;R=w/2.;y1=h*.36;L=np.where(yy<y1,R*np.clip(yy/y1,0,1)**.92,R*np.clip((h-yy)/(h-y1),0,1)**.88);u=(xx-cx)/np.maximum(.5,L);m=(np.abs(u)<=1)&(L>.8);nz=fbm(w+4,h+4,8,14,seed,2)-.5
    for q in range(n):
        fi=q/n*2*np.pi/faces;t=np.zeros((h+4,w+4));bo=np.zeros((h+4,w+4),bool)
        for k in range(-faces,faces):
            a=fi+k*2*np.pi/faces;b=a+2*np.pi/faces;a_,b_=max(a,-np.pi/2),min(b,np.pi/2)
            if b_<=a_:continue
            z=(u>=math.sin(a_))&(u<math.sin(b_));md=(a+b)/2;tt=.50+.42*math.cos(md+.75)+.10*math.cos(md*2+1);t=np.where(z,np.where(yy<y1,tt+.16,tt-.04-.10*(yy-y1)/(h-y1)),t);bo|=z&(np.abs(u-math.sin(a_))*L<.9)&(a>-np.pi/2)
        t=t+nz*.20;t=np.where(bo,t+.26,t);t=np.where(np.abs(yy-y1)<.8,t+.20,t);f=vazio(w+4,h+4);f[m]=cheia(w+4,h+4,p,t,None,.10)[m];cola(o,contorna(f,hexa(p[0]))[1:-1,1:-1],q*(w+4),0)
    return o
def arvore_de_cristal(seed,p_tr,p_co,W=440,H=300):
    """a árvore velha que cresceu em volta do cristal: dois braços trançados que se abrem num aro e tornam a se fechar, e a copa que pende dos lados.
       Devolve (tronco, [copas (peça, x, y)], centro do aro)"""
    o=vazio(W,H);cx=W/2;by=H-15;r=random.Random(seed);pt=lambda L:curva([(cx+x,by+y,q) for x,y,q in L])
    def cord(P,s,k=.55):t=vazio(W,H);tubo(t,pt(P),p_tr,s,casca=.62);projeta(o,t[...,3]>0,4,4,k,4);cola(o,t,0,0)
    for s,L,b in ((-1,150,4),(1,158,2),(-1,104,12),(1,96,13),(-1,52,15),(1,40,16)):cord([(s*10,-34,17),(s*(18+L*.14),-16,15),(s*(26+L*.44),b-9,10),(s*(30+L*.76),b-3,5.5),(s*(34+L),b,1.5)],seed+L)
    V=[]
    for i in range(5):
        for s in (-1,1):e=r.uniform(-9,9);g=r.uniform(8.5,12.5);V.append((r.random(),s,e,g,i))
    for z,s,e,g,i in sorted(V):cord([(s*(4+i*4),8,g*1.35),(s*(14+i*4),-20,g*1.2),(s*(56+e*.8),-52,g),(s*(66+e),-86,g*.92),(s*(46+e*.7),-122,g*.86),(s*(10-e*.5),-148,g*.84),(-s*(28+i*7),-178,g*.76),(-s*(56+i*16),-216,g*.60),(-s*(86+i*20),-262,g*.42)],seed+31+i*2+s)
    for s,x,y in ((-1,-118,-128),(1,126,-122),(-1,-160,-164),(1,168,-170)):cord([(s*60,-88,8),(s*84,-108,6.5),(x*.92,y+10,4),(x,y-6,1.4)],seed+61+int(x)) # galhos de lado
    C=[]
    for i,(x,y,rx,ry) in enumerate(((-132,-136,64,30),(140,-130,62,28),(-176,-186,74,40),(156,-196,74,42),(-66,-226,86,46),(74,-236,88,46),(0,-262,90,40))):
        w=int(rx*2+40);h=int(ry*2+40);m=massa(w,h,[(w/2,h/2,rx*.72,ry*.70),(w*.30,h*.58,rx*.42,ry*.52),(w*.70,h*.56,rx*.42,ry*.54)],seed+71+i,p_co,(9,16),1.0);m=contorna(m,hexa((p_co[0]*.8)));C.append((recorta(m),x,y))
    return o,C,(0,-84)
def poe_copa(c,g,C,x,dy,desvio=2.6):
    for a,dx,y in C:h,w=a.shape[:2];g.o[3].append([c.peca(a,[int(h*.10),h,desvio,4,11]),int(x+dx-w//2),int(dy+y-h//2)])
def assenta_solto(c,x,dy,meia,ry,k,seed):
    """sombra no pé da peça larga, como `assenta_largo`, com a beira torta: a da frente não corre reta em cima da laje clara"""
    T=c.terra;h=T.shape[0];yy,xx=grade(LARG,h);d=np.abs(xx-MARGEM-x)/meia;e=(yy-BARRA-dy)/ry;z=quebra((e>-1.2)&(e<np.clip(1-d**4,0,1))&(d<1),seed,4,13);z&=T[...,3]>0;d_=nd.binary_erosion(z,iterations=1);q=d_|(z&(((xx+yy)%2)==0));T[q,:3]=(T[q,:3]*k).astype(np.uint8)
def pano(w,h,seed,signo):
    """estandarte azul de barra de ouro, com a beira puída: nenhum lado cai a prumo"""
    a=estandarte(w,h,AZUL[1:],seed,OURO,signo);return tambores(np.pad(a,((0,0),(1,1),(0,0))),seed+3,5,a.shape[0]-1,None,(8,18))
def coluna(h,r,p,seed,q=0,canal=4):
    """coluna canelada em tambores que saíram do prumo: nenhum lado corre reto. q: topo partido, para um lado ou para o outro"""
    a=pilar(h,r,p,seed,quebrado=q,canal=canal);return tambores(np.pad(a,((0,0),(1,1),(0,0))),seed+5,3 if q else 12,h-12,None,(13,25))
def passagem(c,lado):
    """a trilha segue entre duas colunas baixas presas por uma guirlanda de flor azul"""
    X=ponta(lado);E=lambda a:a if lado>0 else vira(a)
    for x,h,sd,q in ((2064,60,3,0),(2142,74,5,1)):c.em(E(coluna(h,8,MAR,sd,q,3)),X(x),14)
    g,l=guirlanda(74,13,95,HERA_,'4a4ca0 7a80d0 b0b8f0 e8ecff','14305a 21467e 3a70b0 6aa0d8');c.gb.pendura(c.luz(g),X(2102),-44,[l,g.shape[0],2.2,3,5]);a=c.luz(E(coluna(34,8,MAR,7,1,3)));c.gc.poe(a,X(2078),168);c.contato(a,X(2078),168)

def viga_no_alto(w,h,seed,L,p,mato,flor=None):
    """pedaços de arquitrave quebrada na beira de cima da tela, em contraluz, com hera pendurada. L=[(x0, x1, grossura)]. Repete na largura"""
    o=vazio(w,h);xx=np.arange(w)
    for i,(a,b,e) in enumerate(L):
        u=np.clip(np.minimum(xx-a,b-xx)/16.,0,1);y=(e*(.72+.5*linha(w,30,seed+i,3))+3*(linha(w,7,seed+i+9,2)-.5))*u**.6;m=np.arange(h)[:,None]<y[None];q=alvenaria(m,seed+i*3,p,(9,13),(26,46),.2,2.4,0,.02);z=m&(np.arange(h)[:,None]>y[None]-2.4);q[z,:3]=p[-1];cola(o,q,0,0)
        t=random.Random(seed+i)
        for _ in range(int((b-a)/19)):
            x=t.randrange(a+6,b-6);c=cipo(t.randrange(14,h-14),seed+_*3+i,mato,.62);cola(o,c,x-4,int(y[x])-3)
    return o
def fecho_do_jardim(c,yb,seed,p_mato,rod,alto_,folhas,po,ar_,extra=(),onde=lambda x:True):
    relva_viva(c,seed,p_mato[:-1],yb,onde,26,16,(3,9),.40,2.6);c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is c.gc.o)))
    for q in extra:q()
    if c.FG:c.op('h',c.FG)
    if c.LZ:c.op('l',c.LZ)
    c.nevoa(.95,-40,44,ar_,.14,9,seed+3);c.camada('rodape',rodape_ruina(1700,seed+5,rod),1.2,130,frente=True);capim_da_frente(c,seed+15,rod);c.camada('alto',alto_,1.15,topo=True,frente=True);c.nevoa(1.05,60,100,ar_,.05,13,seed+7,frente=True);c.solta('folha',22,folhas,-80,152);c.solta('poeira',24,po,-110,130)
def poe_chao(c):c.lugar=len(c.f);c.fixo('chao',c.terra,-MARGEM,-BARRA)
def ordem(c,*gs):
    c.fecha();deita_sombras(c);sombra_da_frente(c.terra,-BARRA,.34,126,48.,np.broadcast_to(np.arange(c.terra.shape[0])[:,None]<BARRA+168,c.terra.shape[:2]));ao_longe(c.terra,*c.ar);c.im['plano']=c.plano;c.op('i','plano',-MARGEM,-HOR)
    for g in gs:c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is g.o)))
def flor_do_mapa(c,k,x,dy,d=2.,muda=None,g=None):
    a=roseira(k) if muda and 'Plant1' in k else muda(peca(k)) if muda else peca(k);c.vivo(a,x,dy,raiz(a,d,3,7,.9,.03),g or c.gb,.9)
def jardim_de_tras(seed,ar_,f,p,L,H_,muda=lambda a:a):
    """a encosta do jardim no plano de trás: relva, sebes redondas e árvores do mapa, já na cor do ar. L=[(x, peça, escala)] · H_=[(x, larg, alt)]"""
    m=vazio(1408,150);cola(m,colina(1408,46,seed,p[1:7],.62,200),0,104)
    for i,(x,w,h) in enumerate(H_):base(m,sebe(w,h,seed+i,p[:7],None,(7,12)),x,132,True)
    for i,(x,k) in enumerate(L):a=muda(peca(k));base(m,vira(a) if i%2 else a,x,136,True)
    return indexa(nevoa(m,ar_,f),60)
LAJ=pal('7e90a6 98aaba b0bfcb c4d0d8 d3dde1 e0e7e8 ecf0ee f8faf6')
def altheon1():
    c=Sitio('altheon1','8cc4ea','4a6a7c',sx=.24,sy=.17,k=(.60,.70,.80),luz=lambda a:luz_(a,(1.03,1.03,1.01),(4,6,10),1.03,.95));c.vaos=[336,1072,1712];c.ar=('c6e0ea',.46);AR='c2e0f2';NU=pal('86a8d0 aac6e4 d0e2f2 eef6fa ffffff')
    c.camada('ceu',firmamento('1e58ac 2f70c2 4a8cd2 6ca8de 92c2e8 b6d8f0 d6eaf4 eef6f4',411,1.35,.05),.02,-292);c.camada('abismo',abismo('eef6f4 d6eaf4 b6d8f0 92c2e8 6ca8de 4a8cd2',412),.02,0);c.camada('altas',soltas(1024,130,413,ar(NU,'7ab0e2',.24),5,(120,250),(24,52)),.05,-250,3.4);c.camada('nuvens',corre_nuvem(1024,118,415,NU,4,(240,400),(64,112)),.08,-128,2.6)
    c.camada('cidade',cidade(1024,176,851,pal('5a7aa6 7e9cc0 a0bcd6 c0d6e8 dceaf2 f6fafa'),AZUL[2:],OURO,'cfe6f4',.34,((60,34,104,'c'),(112,20,74,'p'),(156,44,82,'t'),(310,26,62,'c'),(352,40,118,'c'),(398,20,88,'p'),(566,50,76,'t'),(620,30,110,'c'),(672,22,58,'p'),(824,38,90,'c'),(876,24,120,'p'),(922,46,66,'t'))),.13,-168);c.camada('mar1',corre_nuvem(1024,58,417,ar(NU,'d8ecf6',.2),6,(220,360),(30,56)),.19,-36,-3.2)
    # o aqueduto que traz a água da montanha, partido no meio
    PA=pal('6c86aa 8ca6c2 aac0d6 c4d6e4 dae8ee eef4f4 fcfcf8');m=vazio(1408,132);q1,y1=aqueduto(500,122,419,PA,62,15,HERA_[1:]);q2,y2=aqueduto(250,104,421,PA,58,14,HERA_[1:]);cola(m,nevoa(gasta(q1,431,(9,24)),AR,.26),40,10);cola(m,nevoa(gasta(vira(q2),433,(9,24)),AR,.32),900,28);m=indexa(m,40);c.camada('aqueduto',m,.30,-118);qa=nevoa(queda(17,102-y1,423,pal('4a9cc8 74bcdc a4dcec d0f2f6 ffffff'),8,topo=3,fios=(2.2,24),espuma=.6),AR,.16);c.quadros([(qa,8,40+500-52,-10,11)],.30,1408);c.camada('mar2',corre_nuvem(1408,54,425,NU,8,(200,340),(26,52)),.40,-32,3.8)
    c.camada('jardim',jardim_de_tras(427,AR,.30,RELVA,((90,'fly_Trees3_3'),(240,'fly_Tree1_2'),(520,'fly_Trees3_2'),(760,'fly_Tree1_1'),(1010,'fly_Trees3_3'),(1180,'fly_Tree2_1'),(1340,'fly_Tree1_2')),((150,70,34),(330,90,30),(620,80,36),(880,96,34),(1090,70,30),(1280,84,36)),),.54,-126);c.nevoa(.6,-44,40,'f4fbff',.24,6,429);c.op('c','mar1',.25,214,-3.2,1,0,0);c.op('c','nuvens',.12,250,2.6,1,0,0)
    # ---- chão: lajes gastas de mármore com relva nas juntas; o azul só aparece na rosa de mosaico, na frente da fonte
    H=CHAO+BARRA;yy,xx=grade(LARG,H);Y=yy-BARRA;X=xx-MARGEM;ca=fbm(LARG,H,170,56,443,4,g=.58)+.11*np.exp(-((Y-90)/48.)**2)+.16*np.exp(-((X-704)/150.)**2-((Y-24)/34.)**2)+.18*np.exp(-((X-1400)/210.)**2-((Y-30)/40.)**2)+.20*onda((X-1880)/120.)*np.exp(-((Y-90)/40.)**2)-.10*onda((-Y+6)/14.)
    gr=gramado(LARG,H,441,RELVA,(FLOR,pal('b8883a e8c060 fff0b0')),220);LG,M=lajeado(LARG,H,445,LAJ,ca,.455,RELVA[1:6]);RX,RY,XR,YR=128,40,704,80;ro=np.hypot((xx-XR-MARGEM)/(RX+4.),(yy-YR-BARRA)/(RY+2.))<1;M&=~ro;gr[M]=LG[M]
    for k,(v,cor_) in enumerate(((1,LAJ[1]),(2,LAJ[0]))): # a grossura da laje, do lado de cá
        z=~M&np.roll(M,v,0)&~(np.roll(M,v-1,0)&(v>1))&~ro;gr[z,:3]=(cor_*.86).astype(np.uint8)
    s=~M&(np.roll(M,3,0)|np.roll(M,4,0))&~ro;gr[s,:3]=(gr[s,:3]*.72).astype(np.uint8);s=~M&(np.roll(M,2,1)|np.roll(M,1,1))&~ro;gr[s,:3]=(gr[s,:3]*.86).astype(np.uint8)
    MO=rosa_de_mosaico(gr,M,XR+MARGEM,YR+BARRA,RX,RY,451,LAJ,pal('24447e 34609c 4a7cb4 6c9ac8 94b8da bcd4e8'),pal('8a6a34 b8924c d8b86c f0dc9c'),pal('5a6a80 7a8a9c 98a6b2 b4c0c8'),((-.62,.46,.26),(.70,-.38,.22),(.16,.80,.20)))
    larga=nd.binary_opening(~M,np.ones((7,11)));franja(gr,~larga,RELVA,447,(2,6),.60);trinca(gr,453,LAJ,70,M&~MO,(10,30));c.terra=indexa(pisado(gr,449,.38,90,70),80);fundo_da_ilha(c,479,MAR[1:7],168,(30,74),relva_=RELVA)
    yb,cr=nossa_margem(c,[],1441,None,elevacoes=[(-90,50,-15),(70,70,-18),(336,84,-22),(704,150,-10),(1072,84,-23),(1392,220,-8),(1712,88,-22),(1880,60,-15),(2110,46,-16)],limiar=-5,lasca=(MAR[1:7],10,RELVA[2:]));luz_na_crista(c,yb,'f0fbe0',.6);poe_chao(c);crista(c,c.grupo(),yb,cr,[junco(10+i*2,460+i,RELVA[2:],None,7,14) for i in range(3)],471,(7,15));c.manchas(4,164,'1d4a68',.19,18,473,64,.50,0);c.manchas(4,164,'fffbe0',.10,3,475,64,.55)
    # ---- a árvore da entrada
    planta(c,c.ga,arvore_grande('fly_Tree1_1',1.62,TRO,COPA,481),34,9,3.2);c.em(coluna(96,12,MAR,483,1,5),176,12);flor_do_mapa(c,'fly_Plant1_1',214,12,2.4);flor_do_mapa(c,'fly_Bush1_1',126,13);c.em(bloco(46,24,485,MAR[:7],-8),232,17)
    # ---- marco: a fonte do grifo, entre dois mastros de mármore com estandarte
    fo,ag,(ax,ay),fi=fonte_do_grifo(5,MAR,AZUL);h,w=fo.shape[:2];XF=704;assenta_solto(c,XF,15,134,10,.62,489);gasta_faixa(fo,h-47,None,495,(7,16));c.em(fo,XF,17,.8,1);R_=Rio.da_mascara(ag,XF-w//2+ax,17-h+ay,487);R_.jatos=[(XF-44,20,17-31,.5),(XF+44,20,17-31,.5)];R_.mapa(vazio(LARG,HOR+28),0,dict(p='1a5a86 2478a2 3896ba 58b4ce 80d0de aae6ea daf8f6 ffffff'.split(),e=['ffffff','daf8f6'],v=[5,8],b='ffffff'),fundo=2.4,raso=1.4,rasura=4,longe=.4,beira_forte=.4);c.mapas.append(R_.p)
    for x,sd,sg in ((476,491,2),(934,493,1)):
        c.em(coluna(168,13,MAR,sd,0,5),x,14);e=pano(38,88,sd,sg);c.gb.pendura(e,x,-112,[2,e.shape[0],3.4,4,6]);c.em(sebe(52,26,sd+2,RELVA[:7],'4a4ca0 7a80d0 b0b8f0 e8ecff'),x+(26 if x<700 else -26),16)
    # ---- marco: o templo colossal, visto de quina
    te,VA=templo_colossal(811,MAR,AZUL,OURO,partidas={2:.52,4:.80},lado_={2:.62,3:.34,4:.70},mato=HERA_,flor=FLOR);XT=1380;h,w=te.shape[:2];te=beira_acesa(te,'fffdf0',(-1,-1),.5,1);assenta_solto(c,XT,14,240,11,.62,497);gasta_faixa(te,h-36,None,499,(7,16));c.em(te,XT,15,.8,1)
    for i,(x,y,s) in enumerate(VA[:4]):
        if i==1:continue
        e=pano(int(38*s),int(118*s),821+i,1+i%2);c.gb.pendura(e,XT-w//2+x,15-h+y,[2,e.shape[0],3.4,4,5])
    for x,y,w_,h_,g in ((1238,19,40,20,-9),(1292,22,28,15,12),(1560,18,46,24,7),(1604,20,30,16,-14)):c.em(bloco(w_,h_,x,MAR[:7],g),x,y)
    c.em(vira(coluna(62,10,MAR,831,1,4)),1608,13)
    for x in (1206,1530):braseiro(c,x,22,'c',.8,44,'olPyre')
    # ---- marco: a árvore do cristal, com as pedras girando em volta
    ot=em_quadros(['olTree']+['olTree%d'%i for i in range(1,6)]);XC=1880;c.em(rocha(silhueta(150,30,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*.86,5,4,20),63,MAR[1:7],20,musgo=RELVA[3:]),XC,13);c.LZ.append([XC+2,-88,48,'#7fe0de']);c.LZ.append([XC,14,60,'#7fe0de',.3])
    for x,dy,k in ((1808,13,'fly_Crystael5'),(1958,14,'fly_Crystael6')):c.em(peca(k),x,dy);c.LZ.append([x,dy-24,24,'#5fd0e0'])
    for x,dy,k in ((560,19,'fly_Plant3_1'),(850,19,'fly_Plant3_1'),(996,12,'fly_Bush1_1'),(1160,14,'fly_Plant3_1'),(1182,16,'fly_Bush2_1'),(1650,12,'fly_Bush1_1'),(1934,17,'fly_Plant2_1'),(290,12,'fly_Bush2_2'),(2010,13,'fly_Bush1_1')):flor_do_mapa(c,k,x,dy)
    passagem(c,1);ordem(c,c.ga,c.gb);c.quadros([(ot[:-20],6,XC+4,2,7)]);c.op('a',0);c.quadros([(fi,8,XF,17,11)]);AZE=pal('0c1a36 142a4e 1f4068 305a84')
    fecho_do_jardim(c,yb,1451,RELVA[1:],pal('0c2434 143a4a 1f5460 30747a 4a9890 74bca6'),viga_no_alto(1408,64,1461,((520,700,15),(1130,1330,18)),AZE,pal('0c2434 143a4a 1f5460 30747a 4a9890')),[['e8ecff','ffffff'],['98d8a4','ecffd8'],['b0b8f0','e8ecff']],['ffffff','fff8d8'],'f4fbff')
    c.op('e','bando',10,-94,'#ffffff',7,'a');c.op('e','bando',19,-72,'#5a7a9a',6,'a');c.solta('borboleta',4,[['ffffff','4a5a7a'],['7ab8f8','1e3a5a']],-40,70);c.sons=[['fonte',XF,260,.8],['fogo',1206,110,.25],['fogo',1530,110,.25],['queda',330,300,.12],['vento',1024,1400,.5]];return leve(c,dict(chao=(52,10),plano=(64,10),folha=(110,7)))
# ---------- segundo trecho: o fim da tarde ----------
PD=pal('2c2238 45384e 625268 80707e a09094 c0b0a8 deccba f6ead4');PC=pal('3a2e4e 58486c 7a6a8c 9e8ea8 c0b0bc dccccc f2e4da fff6ea');HP=pal('22384e 345466 4c7478 6c987e 94b88c c4d8a8');ROSA=pal('5e2c62 8e4484 bc66a8 de8cc2 f2b2da fcd4ea fff2fa');TRR=pal('2a1a2e 44304a 664a62 8a6a76 ac8c8a ccb0a2 e8d4c4');FLR=pal('a84c88 d880b0 f4b4d4 ffe4f0')
RELT=pal('26304e 364a68 4a6880 648a90 86aa9c acc8a8 d6dfb8 f8f0cc');LAJT=pal('5c4e70 78688a 9684a0 b2a0ac cab8b8 dccec4 eee2d2')
def poca_larga(w,h,seed,L):
    """máscara de água parada: manchas que se fundem, de beira solta. L=[(x, y, rx, ry)]"""
    yy,xx=grade(w,h);d=np.min([np.hypot((xx-x)/a,(yy-y)/b) for x,y,a,b in L],0);return nd.binary_opening(d+(fbm(w,h,30,14,seed,3)-.5)*.42<1,iterations=1)
def roseira(k='fly_Plant1_1'):
    """o arbusto de rosas do mapa: folha na cor da relva da tarde e flor cor-de-rosa"""
    return tinge_cor(tinge_cor(peca(k),RELT[1:7],.27,.555,.16),ROSA,.56,.76,.14)
def ramos_no_alto(w,h,seed,X,p,folhas):
    """galho florido em silhueta na beira de cima. X=[(x, lado)]: os lugares são escolhidos para não cobrir os marcos. Repete na largura"""
    o=vazio(w*2,h)
    for i,(x,s) in enumerate(X):
        for k in (0,w):
            R_=random.Random(seed+i*7);P=[(x+k-s*34,-6,5.5),(x+k,h*.14,4.6),(x+k+s*34,h*.30,3.2),(x+k+s*76,h*R_.uniform(.30,.48),1.2)];tubo(o,curva(P),p,seed+i,fios=3);E=[P[-1][:2],P[-2][:2]]
            for q in range(3):b=curva(P)[R_.randrange(9,24)];e=(b[0]+s*R_.randrange(4,30),b[1]+R_.randrange(8,int(h*.34)));tubo(o,curva([(b[0],b[1],2.2),((b[0]+e[0])/2+R_.uniform(-5,5),(b[1]+e[1])/2,1.6),(e[0],e[1],1.)]),p,seed+i+q,fios=2);E.append(e)
            for j,(a,b) in enumerate(E):folhas(o,int(a),int(b),seed+i*9+j)
    q=o[:,:w].copy();cola(q,o[:,w:],0,0,atras=True);return q
def pilares_do_ceu(w,h,seed,p,cor_,f,L,mato):
    """as colunas gigantes que seguram o jardim suspenso, ao longe, algumas ainda com a arquitrave. L=[(x, raio, altura, partida, arquitrave até x ou 0)]"""
    o=vazio(w*2,h)
    for i,(x,r,a,q,v) in enumerate(L):
        for k in (0,w):
            if v:X0,X1=x+k-r-9,v+k+r+9;m=np.zeros((h,w*2),bool);m[h-a-20:h-a+1,int(X0):int(min(2*w,X1))]=True;m=quebra(m,seed+i,2.2,9);b=alvenaria(m,seed+i+3,p,(8,12),(26,50),.2,2.4,0,.02);cola(o,b,0,0)
            c_=pilar(a,r,p,seed+i*5,quebrado=q,canal=max(4,r//4));base(o,c_,x+k,h)
    o=dobra(o,w);trepadeira(o,seed+9,mato,int(w/30),(14,60));yy=np.arange(h)[:,None];fz=np.clip(f+.40*np.clip((yy/h-.5)/.5,0,1),0,.92);q=np.floor((fz+(bay(h,w)-.5)*.05)*16)/16;o[...,:3]=np.where(o[...,3:]>0,o[...,:3]*(1-q[...,None])+pal(cor_)[0]*q[...,None],0).astype(np.uint8);return indexa(o,36)
def altheon2():
    c=Sitio('altheon2','e8b8b0','6a5a7c',sx=.70,sy=.24,k=(.66,.60,.76),luz=lambda a:luz_(a,(1.05,.95,.96),(6,2,8),.98,1.0));c.vaos=[336,976,1584];c.ar=('dcb0b4',.32);AR='f0c4b8';NU=pal('7a68a8 a884b8 d8a4b8 f8c8b4 fff0cc');cl=lambda a,f=.7,e=2:beira_acesa(a,'ffe4b8',(-1,-1),f,e);rs=lambda a:veste(a,ROSA,RELT[1:]);am=lambda a:tom(a,(1.02,.92,1.0),'4a3a6a',.25)
    c.camada('ceu',firmamento('3a3a84 544a9a 7862ac 9e7eb8 c49cba e4b4b0 f8caa8 ffe2b4 fff4d0',511,1.35,.06),.02,-292);c.camada('abismo',abismo('fff4d0 f8caa8 e4b4b0 c49cba 9e7eb8 7862ac',512),.02,0);c.camada('estrelas',estrelas(1024,110,513,40,'7a72b8 b8b0e0 f0e4f8 ffffff'),.02,-292);c.camada('leque',raios_do_sol(1024,292,130,250,22,515,'fff0c8',30,300,.42,110),.03,-292,0,1,.5,6)
    c.camada('altas',corre_nuvem(1024,150,517,ar(NU,'8a70b0',.3),5,(150,300),(24,56),luz=(-.7,.5)),.05,-244,3.0);c.camada('nuvens',corre_nuvem(1024,104,519,NU,4,(240,400),(56,98),luz=(-.8,-.4)),.08,-104,2.4)
    c.camada('cidade',cidade(1024,170,551,pal('6a5a90 8a76a6 ae96b8 d0b4c0 ecd0c6 fdead4'),pal('5a5a9a 7a78b4 9c98ca c4bcdc'),pal('8a5a4a c08a5a e8b878 fff0c0 fff0c0 fff0c0'),'f0c8bc',.36,((90,40,96,'r'),(146,22,120,'p'),(190,46,60,'r'),(420,34,108,'c'),(466,24,74,'r'),(640,52,70,'r'),(700,28,116,'p'),(748,22,60,'r'),(930,44,98,'r')),.5),.13,-162);c.camada('mar1',corre_nuvem(1024,56,521,ar(NU,'f8d0b8',.25),6,(220,360),(28,54),luz=(-.8,-.4)),.19,-34,-3.0)
    c.camada('pilares',pilares_do_ceu(1408,190,523,pal('5a4a78 7a6890 9c88a4 beaab6 dcc8c4 f4e2d4 fff4e4'),'f0c4b8',.30,((110,20,150,0,232),(232,20,150,0,0),(420,15,84,1,0),(700,24,176,0,0),(790,18,64,-1,0),(1010,19,138,0,1118),(1118,19,138,0,0),(1290,16,98,1,0)),HP),.30,-174);c.camada('mar2',corre_nuvem(1408,54,525,NU,8,(200,340),(26,52),luz=(-.8,-.4)),.40,-32,3.6)
    c.camada('jardim',jardim_de_tras(527,'d8a8b8',.30,RELT,((120,'fly_Trees3_3'),(300,'fly_Tree1_2'),(610,'fly_Trees3_2'),(830,'fly_Tree1_1'),(1080,'fly_Trees3_3'),(1300,'fly_Trees3_2')),((190,80,34),(430,96,30),(720,80,36),(960,90,32),(1190,84,36)),rs),.54,-126);c.nevoa(.6,-44,40,'ffe8dc',.24,6,529);c.op('c','mar1',.25,214,-3.0,1,0,0);c.op('c','nuvens',.12,250,2.4,1,0,0)
    # ---- chão: jardim com lajes soltas, pétalas e o espelho d'água
    H=CHAO+BARRA;c.terra=gramado(LARG,H,541,RELT,(FLR,FLR,pal('8a86c8 b8b4ea f0ecff'),pal('c89858 f0cc88 fff4cc')),1000,.57);c.terra=indexa(pisado(c.terra,549,.40,92,56),72);sol_no_chao(c.terra,547,(1.20,1.08,.96),.56,(2,166),1.4,46);r=random.Random(543);P=[]
    m=poca_larga(440,160,545,((150,64,150,40),(282,84,138,48),(210,104,170,34)));x0,y0=1068,2;M=no_chao(m,x0,y0)
    x=-118
    while x<2090: # duas fiadas de laje que se cruzam, nenhuma igual, com relva entre elas
        for k,(yc,am_) in enumerate(((66+14*math.sin(x/170.),1),(112+12*math.sin(x/140.+2),1))):
            w=r.randrange(56,120);h=int(w*r.uniform(.25,.33));X=x+k*38+r.randrange(-10,10);Y=int(yc+r.randrange(-8,9))
            if r.random()<.90 and not M[min(H-1,max(0,Y-h//2+BARRA)),min(LARG-1,max(0,X+MARGEM))]:P.append((X,Y,w,h))
        x+=r.randrange(88,122)
    for k in range(8):P.append((r.randrange(-100,2060),r.choice((r.randrange(24,40),r.randrange(140,160))),r.randrange(30,60),r.randrange(10,16)))
    for i,(X,Y,w,h) in enumerate(sorted(P,key=lambda q:q[1])):
        if M[min(H-1,Y-h//2+BARRA),min(LARG-1,max(0,X+MARGEM))]:continue
        a=laje_solta(w,h,571+i*3,LAJT,RELT[2:]);sombra(c.terra,X+MARGEM+3,Y+BARRA-3,w*.52,max(3,h*.22),.66);base(c.terra,a,X+MARGEM,Y+BARRA)
    d_=fbm(LARG,H,120,40,555,3)
    for _ in range(620): # pétalas caídas, em montinhos
        x=r.randrange(10,LARG-12);y=r.randrange(8,168)+BARRA
        if d_[y,x]>.47:c.terra[y,x:x+2,:3]=ROSA[r.choice((3,4,5,5))];c.terra[y+1,x:x+2,:3]=(c.terra[y+1,x:x+2,:3]*.74).astype(np.uint8)
    fundo_da_ilha(c,579,PC[1:7],168,(30,74),relva_=RELT)
    yb,cr=nossa_margem(c,[],1541,None,elevacoes=[(-60,50,-16),(170,60,-12),(336,84,-22),(656,180,-9),(976,84,-23),(1280,190,-8),(1584,84,-22),(1850,200,-9),(2140,50,-18)],limiar=-5,lasca=(PC[1:7],10,RELT[2:]));luz_na_crista(c,yb,'fff0c8',.6)
    # ---- a árvore da entrada
    planta(c,c.ga,arvore_grande('fly_Trees3_3',1.75,TRR,ROSA,581),70,9,3.2);c.em(cl(coluna(100,12,PC,583,-1,5)),190,13);c.em(cl(bloco(50,25,585,PC[:7],9)),236,18);flor_do_mapa(c,'fly_Plant1_1',142,14,2.4,rs)
    # ---- marco: a árvore de cristal
    XA=656;tr_,CP,(qx,qy)=arvore_de_cristal(31,TRR,ROSA);tr_=cl(tr_);assenta_largo(c,XA,13,150,8);c.em(tr_,XA,15,.7,1);CR_=cristal_vivo(54,108,41,pal('3a2a6a 6a4aa4 a070d0 d49cea f4c8f8 ffeefc'));c.LZ+=[[XA,qy,78,'#e8a0f0'],[XA,16,84,'#e8a0f0',.32]]
    for x,h,s_,w in ((XA-176,34,3,34),(XA+168,40,5,38),(XA+196,24,7,26)):a=cristal_grande(w,h,s_,pal('3a2a6a 6a4aa4 a070d0 d49cea f4c8f8 ffeefc'),4,(PC[1:7],RELT[3:]));c.em(a,x,16,.6,1);c.LZ.append([x,int(16-h*.6),int(h*.8),'#e8a0f0'])
    # ---- marco: o dragão enroscado, com o espelho d'água na frente
    XD=1262;dr=cl(dragao(21,PD,PC,HP,FLR));assenta_largo(c,XD,14,205,10);c.em(dr,XD,17,.45,1)
    # ---- marco: o templo que a trepadeira tomou
    te,VA=templo_colossal(911,PC,pal('2a2a5a 40407c 5c5a9c 7e7ab8 a49ccc cabedc e8dcec fff4f4'),pal('5a3040 8a5450 b88468 dcb088 f2d4a8 fff0cc'),partidas={0:.78,3:.44},lado_={1:.40,2:.66,3:.30},comida=(.50,.86),ate2=.1,mato=HP,flor=FLR,parede='3a3058 54466e 706088 9080a4',sombra2=.62,alt=112,raio=14);te=vira(te);h,w=te.shape[:2];XT=1912
    ro=vazio(w,h);nx=w-336
    for i,Q in enumerate(([(nx+26,h-6,15),(nx+18,h-52,11),(nx+44,h-96,10),(nx+30,h-140,9),(nx+62,h-176,7),(nx+110,h-196,3)],[(nx-40,h-4,12),(nx-24,h-40,9),(nx-4,h-84,8),(nx-18,h-128,6),(nx+4,h-160,2)],[(nx+128,h-6,11),(nx+118,h-44,8),(nx+146,h-84,7),(nx+132,h-120,4),(nx+168,h-140,1.5)],[(nx+216,h-6,9),(nx+222,h-40,6),(nx+204,h-74,4),(nx+226,h-96,1.4)])):raizona(te,Q,TRR,931+i,fios=3)
    hera(te,937,HP,.40,(5,44),cheia=1.);trepadeira(te,939,HP,34,(18,84),FLR);te=cl(te,.6,2);assenta_largo(c,XT-30,14,230,10);c.em(te,XT,15,.5,1)
    for x,y,w_,h_,g in ((1690,18,40,20,-9),(1734,21,28,15,12),(1860,21,46,22,7),(1996,20,38,19,-12)):c.em(cl(bloco(w_,h_,x,PC[:7],g)),x,y)
    for x,dy,k in ((560,20,'fly_Bush1_1'),(780,20,'fly_Plant1_2'),(446,13,'fly_Bush1_1'),(894,12,'fly_Bush1_2'),(1070,13,'fly_Bush1_1'),(1470,15,'fly_Plant1_2'),(1130,20,'fly_Bush2_1'),(1664,12,'fly_Bush1_1'),(1776,20,'fly_Bush1_1'),(2040,19,'fly_Bush1_2'),(270,12,'fly_Bush1_2')):flor_do_mapa(c,k,x,dy,2.,rs)
    passagem(c,-1)
    # o fim: pedra caída e mato florido fecham a trilha
    BU=rs(peca('fly_Bush1_1'));B2=rs(peca('fly_Bush2_1'));B3=rs(peca('fly_Plant1_1'));L=[]
    for k,(x,y,w_,h_,g) in enumerate(((2118,34,54,26,-8),(2168,46,60,30,7),(2106,70,40,20,16),(2156,82,66,32,-10),(2112,118,52,26,9),(2170,128,64,34,-5),(2122,160,60,30,8),(2180,172,58,30,-9))):L.append((c.luz(cl(bloco(w_,h_,961+k,PC[:7],g))),x,y,None))
    for a,x,y in ((BU,2092,52),(B2,2136,60),(B3,2184,96),(BU,2094,96),(BU,2140,108),(B2,2090,140),(B3,2150,150),(BU,2100,176),(BU,2190,150)):L.append((c.luz(a),x,y,raiz(a,1.8,2,7,.88,.05)))
    barreira(c,c.gc,L)
    # a água por último: reflete o que já está em pé
    c.fecha();at=c.plano.copy()
    for a,dx,y in CP:base(at,a,XA+dx+MARGEM,HOR+15+y+a.shape[0]//2)
    iag=raso(c,m,x0,y0,561,dict(p='3a3a72 4c5490 6478a8 86a0ba acc4c8 d4e0d4 f8f2dc ffffff'.split(),e=['fff4dc','d4e0d4'],v=[2,4],b='fff6d8',r=130,k=.24),pal('fff0c8 f8caa8 d8a4b8 9e7eb8 6a62a8'),'4c5490',atras=at,beira=PC[2:7],fundo=2.0,raso_=1.8,agita=.22,espuma=.28,m_f=.10,escala=.92)
    c.fixo('chao',c.terra,-MARGEM,-BARRA);c.op('a',iag);ND=[nenufar(3,pal('26304e 3a5a6c 588a80 84b490 b8d8a4 e8f0c8'),None,15),nenufar(5,pal('26304e 3a5a6c 588a80 84b490 b8d8a4 e8f0c8'),FLR,17),nenufar(9,pal('26304e 3a5a6c 588a80 84b490 b8d8a4 e8f0c8'),None,12)];r=random.Random(563);g1,g2=c.grupo(),c.grupo();ST=[]
    for k in range(14):
        x=r.randrange(1100,1480);y=r.randrange(24,150)
        if M[y+BARRA-6:y+BARRA+5,x+MARGEM-10:x+MARGEM+11].all():(g1 if k%2 else g2).pendura(ND[r.randrange(3)],x,y,None)
    for k,(x,y,w_) in enumerate(((1136,50,40),(1190,82,54),(1246,60,38),(1296,100,58),(1352,72,44),(1398,112,40),(1236,122,46),(1440,82,38),(1160,112,34))):
        if M[y+BARRA,x+MARGEM]:h_=int(w_*.32);ST.append((laje_solta(w_,h_,581+k*3,LAJT,None),x,y+h_//2+4))
    o=vazio(LARG,CHAO)
    for a,x,y in sorted(ST,key=lambda q:q[2]):base(o,a,x+MARGEM,y)
    if ST:xs=np.where(o[...,3].any(0))[0];ys=np.where(o[...,3].any(1))[0];c.fixo('vau',recorta(o),int(xs[0])-MARGEM,int(ys[0]))
    crista(c,c.grupo(),yb,cr,[junco(10+i*2,560+i,RELT[2:],None,7,14) for i in range(3)],571,(7,15));c.manchas(4,164,'2a2460',.20,18,573,64,.50,0);c.manchas(4,164,'ffe0b0',.10,3,575,64,.55)
    ordem(c,c.ga,c.gb);s=c.peca;c.op('b',2.6,7.5,.1,[['q',1,0,[[c.peca_q(CR_,8),8,XA-29,int(15+qy-56-12),5]]]]);g=c.grupo();poe_copa(c,g,CP,XA,15)
    fecho_do_jardim(c,yb,1551,RELT[1:],pal('1a1640 2a2460 443a84 645aa4 8a7ec0 b8acd8'),ramos_no_alto(1408,76,1561,((500,1),(620,-1),(1120,1),(1290,-1)),pal('140e30 241a4a 382a68 503e86'),lambda o,x,y,s:folhagem(o,x,y,14,9,pal('2a1a52 46286e 6e3e8c 9c5ca8 c884c0'),s,folha=3)),[('f2b2da','fcd4ea'),('fcd4ea','fff2fa'),('de8cc2','f2b2da')],['fff0c8','ffffff'],'ffe8e0',onde=lambda x:x<2060)
    c.solta('folha',14,[('f2b2da','fff2fa'),('de8cc2','fcd4ea')],-100,152);c.solta('brasa',12,['ffe8ff','f4c8f8'],-110,120);c.op('e','bando',12,-90,'#5a3c80',7,'a');c.op('e','bando',20,-70,'#7a4a86',6,'a');c.sons=[['fonte',1280,240,.3],['vento',1024,1400,.55]];return leve(c,dict(chao=(52,10),plano=(64,10),folha=(110,7)))
if __name__=='__main__': roda_vivo('altheon',[altheon1,altheon2],'Arte dos dois trechos de Altheon, feita com os objetos do atlas do jogo e pincéis próprios.')
