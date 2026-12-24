import sys,json
from figuras import *
import covil_login as V
import random as rd
# ---------- raio: forma e tinta da biblioteca pixelfx (lightning/_lib.js: zigzag, bowed, stroke), portadas daqui para a grade da cena ----------
VOLT=hexa('120a33 2a1b78 2550d0 3f8cff 7cc8ff c8f0ff ffffff')
def zigzag(R,x0,y0,x1,y1,jag=.32,forks=.35,w=1.,prof=0):
    L=math.hypot(x1-x0,y1-y0);P=[(x0,y0),(x1,y1)];off=L*jag;o=[]
    while len(P)<2+L/3:
        n=[P[0]]
        for (ax,ay),(bx,by) in zip(P,P[1:]):l=math.hypot(bx-ax,by-ay) or 1;q=R.uniform(-off,off);n+=[((ax+bx)/2-(by-ay)/l*q,(ay+by)/2+(bx-ax)/l*q),(bx,by)]
        P=n;off*=.52
    o.append((P,w))
    if prof<2:
        for i in range(2,len(P)-3):
            if R.random()<forks/(1+prof)/max(4,len(P)/6):(ax,ay),(bx,by)=P[i],P[min(len(P)-1,i+3)];a=math.atan2(by-ay,bx-ax)+R.choice((-1,1))*R.uniform(.35,.9);l=(L-i/len(P)*L)*R.uniform(.25,.55);o+=zigzag(R,ax,ay,ax+math.cos(a)*l,ay+math.sin(a)*l,jag*1.1,forks,w*.55,prof+1)
    return o
def arco(R,x0,y0,x1,y1,bow,jag=.2,forks=.4):
    L=math.hypot(x1-x0,y1-y0) or 1;mx=(x0+x1)/2-(y1-y0)/L*bow+R.uniform(-2,2);my=(y0+y1)/2+(x1-x0)/L*bow;a=zigzag(R,x0,y0,mx,my,jag,forks);b=zigzag(R,mx,my,x1,y1,jag,forks);return [(a[0][0]+b[0][0][1:],1.)]+a[1:]+b[1:]
def risca(G,b,s=1.,topo=1.):
    """grade de níveis: 1 halo fundo, 2 halo, 3 corpo, 4 corpo claro, 5 miolo branco"""
    H,W=G.shape
    def carimbo(x,y,r,n):
        a,c=max(0,int(x-r-1)),min(W,int(x+r+2));d,e=max(0,int(y-r-1)),min(H,int(y+r+2))
        if c<=a or e<=d:return
        yy,xx=np.mgrid[d:e,a:c];m=(xx+.5-x)**2+(yy+.5-y)**2<=max(r,.5)**2+.05;G[d:e,a:c][m]=np.maximum(G[d:e,a:c][m],n)
    for P,w in b:
        tr=w>=1;rs=[(4.2,1),(2.9,2),(1.9,3),(1.2,4),(.7,5)] if tr else [(1.9,1),(1.2,2),(.7,4 if w>.5 else 3)]
        for (ax,ay),(bx,by) in zip(P,P[1:]):
            l=max(1.,math.hypot(bx-ax,by-ay))
            for d in np.arange(0,l,.6):
                for r,n in rs:carimbo(ax+(bx-ax)*d/l,ay+(by-ay)*d/l,r*s,n)
def bayer(H,W):return np.tile(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.,(H//4+1,W//4+1))[:H,:W]
def clarao(c,x,y,r,f,cor=(90,170,255)):
    """luz em degraus pontilhados, para não virar névoa lisa"""
    H,W=c.shape[:2];yy,xx=np.mgrid[0:H,0:W];d=np.hypot(xx-x,yy-y)/r;t=np.clip(1-d,0,1)**1.7*f;t=np.floor(t*7+bayer(H,W)*.9)/7;c+=(255-c)*np.clip(t,0,1)[...,None]*(np.array(cor)/255.)
def pedra(w,h,seed,p,luz=None):
    a=V.pedregulho(w,h,seed,p,None,max(8,w*.22),5.);return a
def cenario(W,H,hz,brasa,lava,seed):return V.covil(W,H,hz,brasa,seed,lava).astype(np.float32)
CONF=dict(
 deitada=dict(W=800,H=520,hz=414,brasa=(520,380),lava=((338,12,196),(566,15,440),(684,10,440)),drag=((170,-72),1/3),mago=((92,232),.295),anao=((-6,284),.318),imp=(398,352),seed=3,
   atras=((236,452,190,30,5),(400,456,230,58,12),(590,454,250,74,21)),ouro=((560,512,120,26,8),(660,520,170,48,11),(276,494,62,13,14)),pedras=((470,540,150,34),(660,536,190,40))),
 empe=dict(W=400,H=720,hz=300,brasa=(215,262),lava=((128,9,170),(268,11,190),(346,8,120)),drag=((52,-25),.62/3),mago=((-5,166),.222),anao=((-8,262),.24),imp=(195,254),seed=9,
   atras=((112,330,120,24,5),(210,332,120,40,12),(296,334,130,52,21)),ouro=((300,372,150,40,8),(128,368,64,13,14)),pedras=()))
FORCA=(.50,.68,.84,1.) ;RITMO=(3,2,1,1,2,3,2,1,0,2)
def monta(nome):
    C=CONF[nome];W,H=C['W'],C['H'];R=rd.Random(C['seed'])
    F=pickle.load(open(TMP+'/dragao-F.pkl','rb'));esc=C['drag'][1]
    D=Fig(lin(compoe(F,1.))*.88,lin(F['cor']),F['N'],F['oc'],F['br'],F['M'],C['drag'][0],esc,*((.62,1) if esc>.3 else (.45,2)))
    pm,em=C['mago'];M=heroi(recorte.MAGO,recorte.MAGO_FURO,(1110,10,1668,915),True,pm,em,.80,(1240,122));A=heroi(recorte.ANAO,(),(0,140,482,890),False,*C['anao'],.80)
    FL=[(60,152),(48,122),(42,92),(52,62),(66,82),(72,40),(92,12),(98,48),(118,30),(142,2),(138,46),(160,34),(176,20),(166,62),(150,92),(132,122),(119,152)];im_=recorte.carrega(pixel.SRC);mf=np.zeros(im_.shape[:2],np.uint8);cv2.fillPoly(mf,[np.array(FL,np.int32)],1);mf=mf[0:153,30:190]>0;fl=im_[0:153,30:190];ea=C['anao'][1];T=Fig(lin(fl)*1.15,lin(fl)*0,np.dstack([np.zeros(mf.shape),np.zeros(mf.shape),np.ones(mf.shape)]).astype(np.float32),np.ones(mf.shape,np.float32),np.zeros(mf.shape,np.float32),mf,(C['anao'][0][0]+30*ea,C['anao'][0][1]-140*ea),ea,.6);az_t=np.zeros((T.h,T.w,3),np.float32)
    def laje(PL,cx,vira,pos,ec,f):
        x0,y0,x1,y1=cx;g_=np.zeros(im_.shape[:2],np.uint8);cv2.fillPoly(g_,[np.array(PL,np.int32)],1);b_=im_[y0:y1,x0:x1].copy();mm=g_[y0:y1,x0:x1]>0
        for _ in range(2):b_=cv2.bilateralFilter(b_,7,34,4)
        N_=relevo_pintura(b_,mm);L_=lin(b_);n_=ruido(1,mm.shape[1],46,int(cx[0])%97,3)[0]*46+ruido(1,mm.shape[1],15,7,2)[0]*16-22;mm=mm&(np.arange(mm.shape[0])[:,None]<mm.shape[0]-n_) # pé quebrado, nunca reto
        if vira:L_,N_,mm=L_[:,::-1],N_[:,::-1]*np.array([-1,1,1.]),mm[:,::-1]
        return Fig(L_*f,(L_*.5).astype(np.float32),N_.astype(np.float32),np.ones(mm.shape,np.float32),np.full(mm.shape,.15,np.float32),mm,pos,ec)
    ax,ay=C['anao'][0];LA=laje([(0,800),(40,803),(108,824),(170,852),(222,874),(300,886),(420,896),(470,905),(520,941),(0,941)],(0,790,530,941),False,(ax,ay+(790-140)*ea),ea,.55)
    LM=laje([(1130,941),(1180,925),(1240,915),(1316,906),(1400,886),(1480,868),(1542,858),(1560,870),(1552,905),(1500,941)],(1120,850,1570,941),True,(pm[0]+(1668-1570)*em,pm[1]+(850-10)*em),em,.55)
    orb=(pm[0]+(1668-1240)*em,pm[1]+(122-10)*em);imp=C['imp'];k=em/.295;mei=((orb[0]*.5+imp[0]*.5),(orb[1]*.5+imp[1]*.5))
    Lh=[(orb[0]+4,orb[1],20*k,78*k,1.5),(mei[0],mei[1],26*k,95*k,1.15),(imp[0],imp[1],30*k,80*k,.8)];Ld=[(orb[0],orb[1],30*k,70*k,.55),(mei[0],mei[1],26*k,64*k,.75),(imp[0]-12*k,imp[1],20*k,56*k,.40)]
    az={f:f.acende(Lh if f is not D else Ld) for f in (D,M,A,LA,LM)};az[T]=az_t
    fundo=cenario(W,H,C['hz'],C['brasa'],C['lava'],C['seed'])
    P=lambda s,cor,f:V.ar(s,cor,f);ouro,atras=[[(V.ouro(w,h,q),x,y) for x,y,w,h,q in C[z]] for z in('ouro','atras')];ped=[(V.rochedo(w,h,31+7*i,P(V.BAS,'07060d',.58)),x,y) for i,(x,y,w,h) in enumerate(C['pedras'])]
    def poe(c,a,x,y,mul=1.,som=None):
        h,w=a.shape[:2];x0,y0,x1,y1=max(0,x),max(0,y),min(W,x+w),min(H,y+h)
        if x1<=x0 or y1<=y0:return
        q=a[y0-y:y1-y,x0-x:x1-x];m=q[...,3]>127;v=q[...,:3].astype(np.float32)*mul
        if som is not None:v=np.clip(v+som[y0:y1,x0:x1]*v.mean(-1,keepdims=True)/90.,0,255)
        c[y0:y1,x0:x1][m]=v[m]
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    def sombra(c,x,y,rx,ry,f):c*=1-f*np.clip(1.25-np.hypot((xx-x)/rx,(yy-y)/ry),0,1)[...,None]
    chao=np.clip((yy-C['hz'])/30,0,1)
    # azul que o raio joga no covil: forte no chão e nas quinas perto dele
    g=np.zeros((H,W),np.float32)
    for x,y,r,f in((orb[0],orb[1],120*k,.8),(mei[0],mei[1],130*k,.9),(imp[0],imp[1],110*k,.8)):g+=f/(1+(np.hypot(xx-x,(yy-y)*.85)/(r*.55))**2)
    def quadro(n,raio=None):
        I=FORCA[n];c=fundo.copy();v=c.mean(-1,keepdims=True);q=np.floor(np.clip(g*I,0,1.2)*9+bayer(H,W))/9;c=np.clip(c*(1-.25*q[...,None])+q[...,None]*(v*.9+7)*np.array([.35,.85,1.9])*(.55+.45*chao[...,None]),0,255);S=(np.clip(g*I,0,1.)[...,None]*np.array([22,58,120]))
        for f,x0 in((D,None),):
            s=f.esc*3;sombra(c,f.pos[0]+(430-170)*3*f.esc,f.pos[1]+(505+76)*3*f.esc,120*s,20*s,.75);sombra(c,f.pos[0]+(640-170)*3*f.esc,f.pos[1]+(505+76)*3*f.esc,170*s,24*s,.8)
        def fig(f):
            q=f.cor(az[f]*I);x,y=map(round,f.pos);x0,y0,x1,y1=max(0,x),max(0,y),min(W,x+f.w),min(H,y+f.h);m=f.M[y0-y:y1-y,x0-x:x1-x];e=nd.binary_dilation(np.pad(f.M,1))[1:-1,1:-1]
            # contorno escuro de 1 px por fora, como nos sprites
            E=np.pad(f.M,1);E=nd.binary_dilation(E)&~E;Y,X=np.where(E);Y=Y+y-1;X=X+x-1;b=(X>=0)&(X<W)&(Y>=0)&(Y<H);c[Y[b],X[b]]=c[Y[b],X[b]]*.28;c[y0:y1,x0:x1][m]=q[y0-y:y1-y,x0-x:x1-x][m]
        monte=lambda a,x,y:(sombra(c,x+a.shape[1]/2,y-2,a.shape[1]*.56,7,.8),poe(c,a,x,y-a.shape[0],np.array([1.,.93,.80],np.float32),S*.28))
        for z in atras:monte(*z)
        def pe(f,sem):
            # pedrinhas soltas onde a laje encontra o chão
            q=rd.Random(sem)
            for i in range(11):w=int(q.uniform(12,32)*k);h=max(4,int(w*q.uniform(.34,.52)));x=int(f.pos[0]+f.w*(i+q.uniform(.1,.9))/11-w/2);y=int(f.pos[1]+f.h+q.uniform(-3,3)*k);a=V.rochedo(w,h,sem+i*3,V.ar(V.BAS,'262a48',.30));sombra(c,x+w/2,y,w*.62,3*k,.6);poe(c,a,x,y-a.shape[0],1.,S*.9)
        fig(D)
        for z in ouro:monte(*z)
        sombra(c,M.pos[0]+M.w*.5,M.pos[1]+M.h*.97,M.w*.62,16*k,.6)
        sombra(c,LM.pos[0]+LM.w*.5,LM.pos[1]+LM.h,LM.w*.66,10*k,.35);fig(LM);pe(LM,41)
        if raio is not None:pinta_raio(c,raio)
        fig(M);sombra(c,A.pos[0]+A.w*.5,A.pos[1]+A.h*.93,A.w*.7,18*k,.6);clarao(c,T.pos[0]+T.w*.45,T.pos[1]+T.h*.6,46*k,.42,(255,140,60));fig(T);fig(LA);pe(LA,57);fig(A)
        if raio is not None:orbe(c,raio)
        for a,x,y in ped:poe(c,a,x,y-a.shape[0],1.,S)
        return c
    def pinta_raio(c,n):
        q=rd.Random(100+n*17+C['seed']);G=np.zeros((H,W),np.uint8);risca(G,arco(q,orb[0]+3*k,orb[1],imp[0],imp[1],q.uniform(.12,.22)*math.hypot(imp[0]-orb[0],imp[1]-orb[1]),0.15,.75),max(.72,k*.95));
        if n%3!=1:risca(G,[(P,.6*w) for P,w in arco(q,orb[0]+3*k,orb[1],imp[0]+q.uniform(-4,2),imp[1]+q.uniform(2,16)*k,q.uniform(.2,.34)*math.hypot(imp[0]-orb[0],imp[1]-orb[1]),.13,.25)],.9*k)
        for _ in range(5):a=q.uniform(0,6.283);l=q.uniform(14,40)*k;risca(G,zigzag(q,imp[0],imp[1],imp[0]+math.cos(a)*l*.8,imp[1]+math.sin(a)*l,.3,.3,.5),.9)
        I=FORCA[RITMO[n]];clarao(c,imp[0],imp[1],(34+12*I)*k,.75*I);
        B=bayer(H,W);h1=(G==1)&(B<.62);h2=G==2
        c[h1]=c[h1]*.45+VOLT[2]*.55;c[h2]=c[h2]*.2+VOLT[3]*.8
        for lv,cc in((3,VOLT[4]),(4,VOLT[5]),(5,VOLT[6])):c[G==lv]=cc
        # impacto: estrela de miolo branco e faíscas
        r=(4.2+3.2*I)*k;d=np.hypot(xx-imp[0],yy-imp[1]);an=np.arctan2(yy-imp[1],xx-imp[0]);e=r*(1+.75*np.maximum(0,np.cos(an*4+n*1.3))**6+.4*np.maximum(0,np.cos(an*3-n))**8)
        for m,cc in((d<e*1.7,VOLT[3]),(d<e*1.25,VOLT[4]),(d<e*.95,VOLT[5]),(d<e*.62,VOLT[6])):c[m]=cc
        for _ in range(13):
            a=q.uniform(2.0,4.9) if q.random()<.6 else q.uniform(0,6.28);l=q.uniform(12,52)*k;x,y=imp[0]+math.cos(a)*l,imp[1]+math.sin(a)*l+l*l*.004
            for j in range(q.choice((1,2,3))):
                X,Y=int(x-math.cos(a)*j),int(y-math.sin(a)*j)
                if 0<=X<W and 0<=Y<H:c[Y,X]=VOLT[6-min(3,j*2)]
    def orbe(c,n):
        q=rd.Random(500+n*13);I=FORCA[RITMO[n]];x,y=orb;clarao(c,x,y,(26+10*I)*k,.62*I);G=np.zeros((H,W),np.uint8)
        for _ in range(3):a=q.uniform(0,6.283);b=a+q.uniform(1.2,2.6);r=q.uniform(11,17)*k;risca(G,zigzag(q,x+math.cos(a)*r,y+math.sin(a)*r*.8,x+math.cos(b)*r,y+math.sin(b)*r*.8,.35,.2,.5),.8)
        for lv,cc in((2,VOLT[3]),(3,VOLT[4]),(4,VOLT[5])):c[G==lv]=cc
        d=np.hypot(xx-x,(yy-y)*1.05);r=(3.6+2.*I)*k
        for m,cc in((d<r*1.5,VOLT[4]),(d<r*1.15,VOLT[5]),(d<r*.8,VOLT[6])):c[m]=cc
    return C,quadro
def paleta(L,n):
    """uma paleta só para todos os quadros: nada de pontilhado novo, cor vizinha vira a mesma cor"""
    a=np.concatenate([x[::2,::2].reshape(-1,3) for x in L]).astype(np.uint8);R=np.random.RandomState(1);a=a[R.permutation(len(a))[:180000]];W=int(len(a)**.5);im=Image.fromarray(a[:W*W].reshape(W,W,3));p=im.quantize(n,method=Image.Quantize.MEDIANCUT,kmeans=3,dither=Image.Dither.NONE);return p
def exporta(nome,saida,cores=200):
    C,q=monta(nome);W,H=C['W'],C['H'];nu=[q(n) for n in range(4)];ra=[q(RITMO[n],n) for n in range(len(RITMO))];p=paleta(nu+ra,cores);Q=lambda c:np.asarray(Image.fromarray(c.astype(np.uint8)).quantize(palette=p,dither=Image.Dither.NONE).convert('RGB'))
    nu=[Q(c) for c in nu];ra=[Q(c) for c in ra];base_=nu[1];tira=np.zeros((H*4,W,4),np.uint8)
    ordem=[3,2,1,0] # a primeira célula é a do primeiro quadro: quem pede menos movimento vê esta, parada
    for i,n in enumerate(ordem):d=(nu[n]!=base_).any(-1);tira[i*H:i*H+H][d]=np.dstack([nu[n],np.full((H,W),255,np.uint8)])[d]
    D=[(ra[i]!=nu[RITMO[i]]).any(-1) for i in range(len(ra))];T=np.any(D,0);ys,xs=np.where(T);x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1;h,w=y1-y0,x1-x0;fx=np.zeros((h*len(ra),w,4),np.uint8)
    for i,(c,d) in enumerate(zip(ra,D)):s=d[y0:y1,x0:x1];fx[i*h:i*h+h][s]=np.dstack([c[y0:y1,x0:x1],np.full((h,w),255,np.uint8)])[s]
    os.makedirs(saida,exist_ok=True)
    for n,a in(('',base_),('-luz',tira),('-raio',fx)):f=f'{saida}/login-{nome}{n}.webp';Image.fromarray(a).save(f,lossless=True,quality=100,method=6);print(f,a.shape,os.path.getsize(f)//1024,'KB')
    json.dump(dict(W=W,H=H,raio=[int(x0),int(y0),int(w),int(h)],ritmo=RITMO),open(f'{TMP}/login-{nome}.json','w'));print([int(x0),int(y0),int(w),int(h)]);np.savez_compressed(f'{TMP}/q-{nome}.npz',*ra)
if __name__=='__main__':from lugar import SAIDA;exporta(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else SAIDA)
