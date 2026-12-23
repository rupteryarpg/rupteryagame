# Dungeons da visão lateral: cinco temas, cada um com Galeria (dg_<tema>1) e Covil (dg_<tema>2), mais as entradas e o baú.
#  python3 dungeon.py bosque             desenha as duas cenas do tema e grava lateral-arte-dg-bosque.js
#  python3 dungeon.py bosque dg_bosque2  só uma delas; a outra fica como está no arquivo
#  python3 dungeon.py entradas           as cinco bocas e o baú, em lateral-arte-entradas.js
# Aqui ficam os pincéis de interior e a luz; o desenho de cada tema está em dungeon_<tema>.py. Interior é fechado: a parede da
# frente é uma arcada (de raiz, tijolo, mármore ou rocha) e a profundidade aparece pelos vãos, com água ou lava viva atrás.
# Nada depende de céu: `ilumina` escurece tudo e devolve a cor só em volta das fontes que existem na cena.
import importlib
from vida import *
from PIL import ImageDraw
TEMAS=('bosque','cursed','altheon','nerethis','vorgath')
ALT=HOR+28 # altura do plano: do alto da tela em pé até 28 px abaixo do horizonte
def guarda(fn):
    """lembra em /tmp o resultado de um desenho caro (camada que se repete) enquanto a função, os pincéis e os números não mudam"""
    import inspect,functools
    @functools.wraps(fn)
    def f(*a,**k):
        h=hashlib.md5((inspect.getsource(fn)+repr([(v.tobytes() if isinstance(v,np.ndarray) else v) for v in a])+repr(sorted(k.items()))).encode()).hexdigest();q='/tmp/dg-guarda/%s-%s.npy'%(fn.__name__,h);os.makedirs('/tmp/dg-guarda',exist_ok=True)
        if os.path.exists(q):return np.load(q)
        o=fn(*a,**k);np.save(q,o);return o
    return f
# ---------- formas ----------
def curva(P,n=9):
    """linha suave que passa pelos pontos (x,y,raio)"""
    P=[tuple(map(float,p)) for p in P];Q=[P[0]]+P+[P[-1]];o=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=[np.array(Q[i+k]) for k in (-1,0,1,2)]
        for j in range(n):t=j/n;v=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3);v[-1]=max(.6,v[-1]) if len(v)>2 else v[-1];o.append(tuple(v))
    return o+[P[-1]]
def tela(w=LARG,h=ALT):return vazio(w,h)
def forma(w,h,P,seed=None,a=5,d=16,n=8,reta=False):
    """máscara de contorno suave, quebrada por ruído; P em px da imagem"""
    Q=P if reta else [q[:2] for q in curva([(x,y) for x,y in P]+[P[0]],n)];m=poligono(w,h,Q);return m if seed is None else quebra(m,seed,a,d)
def projeta(dst,m,dx=4,dy=6,k=.5,borda=5):
    """sombra que uma peça joga no que está atrás: a mesma silhueta deslocada, com a beira em pontilhado"""
    H,W=m.shape;s=np.zeros((H,W),bool);s[max(0,dy):H+min(0,dy),max(0,dx):W+min(0,dx)]=m[max(0,-dy):H-max(0,dy),max(0,-dx):W-max(0,dx)]
    f=nd.uniform_filter(s.astype(float),borda)*(1.0)+(bay(H,W)-.5)*.5;z=(f>.5)&(dst[...,3]>0);dst[z,:3]=(dst[z,:3]*k).astype(np.uint8)
def raizona(o,P,p,seed,sombra_=True,**k):
    """raiz grossa que segue a curva, com a sombra dela no que está atrás"""
    t=vazio(o.shape[1],o.shape[0]);k.setdefault('casca',.6);tubo(t,curva(P),p,seed,**k);m=t[...,3]>0
    if sombra_:projeta(o,m,5,6,.5)
    cola(o,t,0,0);return m
def pelos(o,m,p,seed,n,comp=(5,20),onde=None):
    """raízes finas que saem da beira de baixo de uma forma"""
    H,W=m.shape;b=m&~np.roll(m,-1,0);b[-1]=False
    if onde is not None:b&=onde
    ys,xs=np.where(b);r=random.Random(seed)
    if len(xs)==0:return
    for _ in range(n):
        i=r.randrange(len(xs));x=float(xs[i]);y=ys[i];c=r.randrange(*comp);v=(r.random()-.5)*.5
        for j in range(c):
            v+=(r.random()-.5)*.22;x+=v;X=int(x);Y=y+j-1
            if 0<=X<W-1 and 0<=Y<H:
                o[Y,X,:3]=p[max(1,min(len(p)-1,int(len(p)*.62*(1-j/c))+1))];o[Y,X,3]=255
                if j<c*.35:o[Y,X+1,:3]=p[1];o[Y,X+1,3]=255
# ---------- luz ----------
def indexa(a,n,peso=.5):
    """fecha a imagem em n cores, sem pontilhado: o arquivo encolhe e as manchas ficam limpas. Cada cor vota pela raiz de quantas vezes
       aparece: a madeira de um barril ou o vidro de um vitral não somem no meio da pedra"""
    m=a[...,3]>127;o=np.zeros_like(a);o[...,3]=np.where(m,255,0)
    if not m.any():return o
    px=a[m][:,:3].astype(np.uint32);c,i,k=np.unique(px[:,0]<<16|px[:,1]<<8|px[:,2],return_inverse=True,return_counts=True);C=np.stack([c>>16,c>>8&255,c&255],1).astype(np.uint8)
    if len(C)<=n:o[m,:3]=C[i];return o
    r=np.repeat(C,np.maximum(1,(k**peso).astype(int)),0);q=Image.fromarray(r[None],'RGB').quantize(n,method=Image.Quantize.MEDIANCUT,kmeans=3,dither=Image.Dither.NONE);P=np.array(q.getpalette()[:n*3],np.uint8).reshape(-1,3);o[m,:3]=P[cKDTree(P.astype(float)*[.8,1.1,.7]).query(C.astype(float)*[.8,1.1,.7])[1]][i];return o
def aquieta(a,lim=70,r=3):
    """no escuro o grão não aparece, mas pesa no arquivo: ali cada ponto vira o tom do meio da vizinhança"""
    C,i=np.unique(a[...,:3].reshape(-1,3),axis=0,return_inverse=True);i=i.reshape(a.shape[:2]);t=np.argsort(C.astype(int)@np.array([3,6,1]));k=np.empty(len(C),int);k[t]=np.arange(len(C));f=nd.median_filter(k[i],size=r,mode='nearest');z=(a[...,3]>0)&(a[...,:3].max(-1)<lim)&(nd.minimum_filter(a[...,3],r)>0);o=a.copy();o[z,:3]=C[t][f[z]];return o
def cor(c):return pal(c)[0].astype(float)/255
def campo(w,h,fontes,amb,x0=0,y0=0,passo=2):
    """soma das luzes em cada ponto. fontes=[(x,y,raio,cor,força[,achata])] em px do mapa e do horizonte; amb = cor da penumbra"""
    yy,xx=np.mgrid[0:h:passo,0:w:passo].astype(np.float32);L=np.ones(yy.shape+(3,),np.float32)*np.array(amb,np.float32)
    for x,y,r,c,f,*z in fontes:
        z=z[0] if z else .8;a=max(0,int((x-x0-r)//passo));b=min(yy.shape[1],int((x-x0+r)//passo)+2)
        if b<=a:continue
        d=((xx[:,a:b]-(x-x0))/r)**2+((yy[:,a:b]-(y-y0))/(r*z))**2;L[:,a:b]+=(np.clip(1-d,0,1)**1.7*f)[...,None]*(cor(c) if isinstance(c,str) else np.array(c))
    return np.repeat(np.repeat(L,passo,0),passo,1)[:h,:w]
def ilumina(a,L,degraus=12,pont=.55,teto=1.55,tinge=.10):
    """a cor da peça vezes a luz do lugar, em degraus pontilhados; tinge: quanto da luz aparece como cor por cima"""
    h,w=a.shape[:2];q=np.floor(np.clip(L,0,teto)*degraus+(bay(h,w)[...,None]-.5)*pont+.5)/degraus;o=a.copy();v=a[...,:3]*q+np.clip(q-.35,0,1.2)*tinge*255*.35;o[...,:3]=np.clip(v,0,255);o[a[...,3]<128]=0;return o
def contraluz(a,vao,c,f=.6,esp=2,lado=None):
    """a beira da parede em volta do vão pega a luz que vem de trás"""
    d=nd.distance_transform_edt(~vao);h,w=vao.shape;z=(a[...,3]>0)&(d>0)&(d<=esp+(bay(h,w)-.5)*1.4)
    if lado is not None:z&=lado
    a[z,:3]=np.clip(a[z,:3]*(1-f)+pal(c)[0]*f,0,255).astype(np.uint8)
def espessura(a,vao,seed,larg=11,fundo=.30,ini=.66):
    """grossura da parede do lado de dentro do vão: a pedra continua para trás e escurece. Pinta dentro de `vao` e devolve o vão que sobra"""
    h,w=vao.shape;d=nd.distance_transform_edt(vao);l=larg*(.55+.9*fbm(w,h,24,24,seed,2));z=vao&(d<l);i=nd.distance_transform_edt(vao,return_distances=False,return_indices=True)
    # espelha a textura da parede para dentro do vão
    yy,xx=np.mgrid[0:h,0:w];sy=np.clip(2*i[0]-yy,0,h-1);sx=np.clip(2*i[1]-xx,0,w-1);k=ini+(fundo-ini)*np.clip(d/l,0,1);k=np.round(k*8+(bay(h,w)-.5)*.6)/8;src=a[sy,sx];ok=z&(src[...,3]>0);o=a.copy();o[ok,:3]=(src[ok,:3]*k[ok][:,None]).astype(np.uint8);o[ok,3]=255;a[:]=o;return vao&~ok
# ---------- paredes ----------
def terra_parede(m,seed,p,pedra=None,est=17,fios=None):
    """barranco visto de lado: camadas tortas de terra, torrões, pedras presas e raízes finas"""
    H,W=m.shape;yy,xx=np.mgrid[0:H,0:W].astype(float);w1=(fbm(W,H,90,60,seed,3)-.5)*46+(fbm(W,H,18,12,seed+1,2)-.5)*9;v=(yy+w1)/est;c=np.floor(v);f=v-c;r=np.random.RandomState(seed);tom=r.rand(400)[(c.astype(int)+100)%400]
    t=.44+(tom-.5)*.24+(fbm(W,H,130,80,seed+3,3)-.5)*.9+(fbm(W,H,9,6,seed+4,2)-.5)*.42+.10*(1-f);n=len(p);b=(f<.10)&(ruido(W,H,16,5,seed+5)>.42);t=np.where(b,t-.20,t);t=np.where((f>=.10)&(f<.19)&(ruido(W,H,16,5,seed+5)>.42),t+.12,t)
    tr=ruido(W,H,7,5,seed+6);t=np.where((tr>.80),t+.13,t);t=np.where(np.roll(tr>.80,2,0)&~(tr>.80),t-.15,t)
    k=limpa(np.clip(t*n,0,n-1).astype(int));o=vazio(W,H);o[m,:3]=p[k[m]];o[m,3]=255
    if pedra is not None:
        rr=random.Random(seed+7)
        for _ in range(int(m.sum()/1500)):
            x=rr.randrange(W);y=rr.randrange(H)
            if not m[y,x]:continue
            R=rr.randrange(4,12);w_=R*2+3;h_=int(R*1.5)+3;Y,X=np.mgrid[0:h_,0:w_].astype(float);mm=quebra(((X-w_/2+.5)/(R+.3))**2+((Y-h_/2+.5)/(R*.72))**2<1,rr.randrange(9999),1.4,5);s=rocha(mm,rr.randrange(9999),pedra[:-1] if rr.random()<.7 else pedra,max(7,R*1.25),.8,volume=.9,desce=.6)
            c=h_*(.60+.25*rr.random())+(ruido(w_,2,4,2,rr.randrange(9999))[0]-.5)*3;s[np.arange(h_)[:,None]>c]=0;z=vazio(W,H);cola(z,s,x-R,y-R);q=(z[...,3]>0)&m;o[q]=z[q]
            b=q&~np.roll(q,-1,0);b=np.roll(b,1,0)&m;o[b,:3]=p[1]
    if fios is not None:pelos(o,m&(ruido(W,H,30,30,seed+8)>.5),fios,seed+9,int(m.sum()/2600),(6,26))
    return o
def alvenaria(m,seed,p,alt=(11,17),larg=(17,40),gasto=.16,torto=2.2,junta=.0,falta=.03):
    """parede de pedra talhada: fiadas de altura desigual, pedras de tamanho solto, quina lascada, manchas grandes. p do escuro ao claro"""
    H,W=m.shape;r=np.random.RandomState(seed);yy,xx=np.mgrid[0:H,0:W].astype(float);wy=(fbm(W,H,110,40,seed,2)-.5)*torto*3+(fbm(W,H,12,9,seed+1,2)-.5)*torto;wx=(fbm(W,H,12,9,seed+2,2)-.5)*torto;Y=yy+wy;X=xx+wx
    fy=[-20.]
    while fy[-1]<H+30:fy.append(fy[-1]+r.uniform(*alt))
    fy=np.array(fy);li=np.clip(np.searchsorted(fy,Y)-1,0,len(fy)-2);dy=Y-fy[li];ah=fy[li+1]-fy[li];id_=np.zeros((H,W),int);dx=np.zeros((H,W));aw=np.zeros((H,W));base_=0
    for q in range(len(fy)-1):
        z=li==q
        if not z.any():continue
        fx=[-40.*r.rand()-10]
        while fx[-1]<W+50:fx.append(fx[-1]+r.uniform(*larg)*(1.25 if r.rand()<.2 else 1))
        fx=np.array(fx);ci=np.clip(np.searchsorted(fx,X[z])-1,0,len(fx)-2);id_[z]=base_+ci;dx[z]=X[z]-fx[ci];aw[z]=(fx[1:]-fx[:-1])[ci];base_+=len(fx)
    tom=r.rand(base_+1)[id_];lasca=r.rand(base_+1)[id_];bx=np.minimum(dx,aw-dx);by=np.minimum(dy,ah-dy);q=np.minimum(bx,by)+.35*np.maximum(0,3.2-np.hypot(np.minimum(bx,3.2)-3.2,np.minimum(by,3.2)-3.2))*0
    canto=np.hypot(np.maximum(0,2.6-bx),np.maximum(0,2.6-by))>2.55;j=(np.minimum(bx,by)<1.0)|canto;n=len(p)
    t=.50+(tom-.5)*.30+(fbm(W,H,120,90,seed+3,3)-.5)*.72+(fbm(W,H,7,5,seed+4,2)-.5)*.34;t=np.where((dy<2.4)&~j,t+.15,t);t=np.where((ah-dy<2.6)&~j,t-.15,t);t=np.where((dx<2.2)&~j,t+.07,t);t=np.where((aw-dx<2.4)&~j,t-.10,t)
    t=np.where((ruido(W,H,6,4,seed+5)<gasto*1.6),t-.13,t);k=np.clip(t*(n-1)+1,1,n-1).astype(int);k=limpa(k);k=np.where(j,np.where(ruido(W,H,5,5,seed+6)<.25+junta,1,0),k);k=np.where(lasca<falta,np.minimum(k,1)*(dy>3),k)
    o=vazio(W,H);o[m,:3]=p[k.astype(int)[m]];o[m,3]=255;return o
def trinca(o,seed,p,n,m=None,comp=(14,50)):
    """rachaduras finas com a beira clara de um lado"""
    r=random.Random(seed);H,W=o.shape[:2]
    for _ in range(n):
        x=r.randrange(4,W-4);y=r.randrange(4,H-4)
        if o[y,x,3]==0 or (m is not None and not m[y,x]):continue
        a=r.choice((1.57,1.57,.5,2.6))+(r.random()-.5)*.6;c=r.randrange(*comp)
        for i in range(c):
            a+=(r.random()-.5)*.8;x+=math.cos(a)*.9;y+=math.sin(a)*.9;X,Y=int(x),int(y)
            if not(1<X<W-2 and 1<Y<H-2) or o[Y,X,3]==0:break
            o[Y,X,:3]=p[0]
            if i<c*.6 and r.random()<.7:o[Y,X+1,:3]=p[min(len(p)-1,5)] if o[Y,X+1,3] else 0
            if r.random()<.09 and i<c*.7:
                bx,by,b=x,y,a+r.choice((-.9,.9))
                for q in range(int(c*.3)):
                    b+=(r.random()-.5)*.7;bx+=math.cos(b);by+=math.sin(b);U,V=int(bx),int(by)
                    if 1<U<W-2 and 1<V<H-2 and o[V,U,3]:o[V,U,:3]=p[0]
def musgo_em(o,seed,p,q=.45,prof=(2,8),onde=None):
    """musgo que desce das quinas viradas para cima"""
    H,W=o.shape[:2];m=o[...,3]>0;t=m&~np.roll(m,1,0);t[0]=False
    if onde is not None:t&=onde
    l=ruido(W,H,34,34,seed);g=(prof[0]+(prof[1]-prof[0])*ruido(W,1,6,1,seed+1)[0]).astype(int)
    for y,x in zip(*np.where(t)):
        if l[y,x]<q:continue
        for j in range(g[x]):
            if y+j<H and m[y+j,x]:o[y+j,x,:3]=p[max(0,len(p)-1-(j*len(p))//max(1,g[x]))]
# ---------- cantaria ----------
def arco(cx,meia,mola,topo,pe=16,w=LARG,h=ALT):
    """vão em arco. cx, mola e topo em px do mapa; topo-mola igual à meia largura = redondo, maior = ogiva. Devolve a máscara e a ficha dele"""
    H=float(mola-topo);r=(H*H+meia*meia)/(2.*meia);yy,xx=np.mgrid[0:h,0:w].astype(float);X=np.abs(xx-MARGEM-cx);Y=yy-HOR;dy=np.clip(mola-Y,0,None);m=np.where(Y>=mola,X<meia,(dy<H)&(X<np.sqrt(np.maximum(0,r*r-dy*dy))-(r-meia)))&(Y<pe);return m,(cx,meia,mola,topo,r)
def aduelas(o,m,ficha,p,seed,esp=12,pedra=14,falta=0,ate=8,chave=None):
    """anel de pedras em volta do vão: em leque no arco, em quinas nos lados. falta: chance de a pedra ter caído; chave: paleta da pedra do meio"""
    cx,meia,mola,topo,r=ficha;h,w=m.shape;a=max(0,int(cx-meia-esp*2+MARGEM));b=min(w,int(cx+meia+esp*2+MARGEM));M=m[:,a:b];d=nd.distance_transform_edt(~M);yy,xx=np.mgrid[0:h,a:b].astype(float);X=xx-MARGEM-cx;Y=yy-HOR;th=np.arctan2(np.maximum(0,mola-Y),np.abs(X)+(r-meia));tm=math.atan2(mola-topo,max(.01,r-meia));n=max(2,int(round(tm*r/pedra)));s=np.sign(X)
    i=np.where(Y<mola,np.minimum(n-1,np.floor(th/tm*n)),-1-np.floor((Y-mola)/(pedra*.86)));f=np.where(Y<mola,(th/tm*n)%1,((Y-mola)/(pedra*.86))%1);kv=(i==n-1)&(Y<mola);f=np.where(kv,.5,f);id_=(i+40)*2+(s>0)*(~kv);R=np.random.RandomState(seed);tom=R.rand(400)[id_.astype(int)%400];cai=R.rand(400)[(id_.astype(int)+7)%400]
    e=np.where(kv,esp*1.35,esp*(1+.22*((i.astype(int)%2)==0)*(Y>=mola)));z=(d>0)&(d<=e+(ruido(b-a,h,6,6,seed+1)-.5)*1.6)&(Y<ate)&(cai>=falta);l=pedra*np.where(Y<mola,1,.86);bx=np.minimum(f,1-f)*l;bx=np.where(kv,9,bx);j=(bx<.8)|(d>e-1.1)
    t=.56+(tom-.5)*.26+(fbm(b-a,h,7,6,seed+2,2)-.5)*.40-.12*(X/meia)*.5;t=np.where(d<2.2,t+.16,t);t=np.where(d>e-2.8,t-.12,t);t=np.where((f*l<2.4)&(Y<mola),t+.10*(s<0)-.08*(s>0),t);q=np.clip(t*(len(p)-1)+1,1,len(p)-1).astype(int);q=np.where(j,0,q);O=o[:,a:b]
    P=p[q]
    if chave is not None:P=np.where((kv)[...,None],chave[np.clip(q,0,len(chave)-1)],P)
    O[z,:3]=P[z];O[z,3]=255;return z
def pilar(h,r,p,seed,quebrado=0,capitel=1,canal=0,anel=0,base_=1,w=None):
    """coluna redonda: fuste liso ou canelado, capitel e base em degraus. quebrado: topo partido na diagonal (1 ou -1)"""
    w=w or int(r*2+22);o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);cx=(w-1)/2;X=xx-cx;n=len(p);nz=(fbm(w,h,9,16,seed,3)-.5)*.34+(fbm(w,h,40,60,seed+1,2)-.5)*.34
    m=np.abs(X)<=r;t=.60-.50*(X/r)-.16*(np.abs(X)>r-2)+nz
    if canal:t=t-.13*((xx.astype(int)-int(cx-r))%canal==0)+.07*((xx.astype(int)-int(cx-r))%canal==1)
    ju=(yy%34<1.0+ruido(w,h,6,6,seed+4)*.8);t=np.where(ju,t-.22,t);t=np.where(np.roll(ju,1,0)&~ju,t+.10,t)
    if anel:q=(yy%anel)<4;m=m|(q&(np.abs(X)<=r+2));t=np.where(q,.64-.44*(X/r)+nz*.6+.10*((yy%anel)<1),t)
    def faixa(a,b,l,k=0.):
        z=(yy>=a)&(yy<b)&(np.abs(X)<=l);u=.66-.40*(X/l)+k+.18*((yy-a)<1.2)-.20*((b-yy)<1.5)+nz*.7;return z,u
    if capitel and not quebrado:
        for a,b,l,k in ((0,5,r+8,.06),(5,9,r+5,-.10),(9,12,r+3,.0)):z,u=faixa(a,b,l,k);m=m|z;t=np.where(z,u,t)
    if base_:
        for a,b,l,k in ((h-6,h,r+8,.02),(h-10,h-6,r+5,-.06),(h-13,h-10,r+3,.04)):z,u=faixa(a,b,l,k);m=m|z;t=np.where(z,u,t)
    if quebrado:c=6+(X*quebrado+r)*.75+(ruido(w,2,4,2,seed+5)[0]-.5)*7;m&=yy>c;t=np.where(m&(yy<c+2.5),t+.24,t)
    k=limpa(np.clip(t*(n-1)+1,1,n-1).astype(int));o[m,:3]=p[k[m]];o[m,3]=255;return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def nicho(o,x,y,w,h,p,dentro,seed,arco_=1):
    """buraco raso na parede, com quina clara embaixo e sombra em cima; (x,y) = canto de cima, na imagem"""
    H,W=o.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(float);cx=(w-1)/2;m=np.ones((h,w),bool)
    if arco_:m=(yy>=w/2*.8)|(((xx-cx)/(w/2))**2+((yy-w/2*.8)/(w/2*.8))**2<=1)
    m=quebra(np.pad(m,3),seed,1.2,6)[3:-3,3:-3];z=vazio(w,h);t=.10+.55*(yy/h)+.22*(xx/w)-.1+(fbm(w,h,7,7,seed+1,2)-.5)*.4;z[m]=tinta(np.clip(t,0,.99),dentro,.3)[m];b=m&~np.roll(m,1,0);b[0]=m[0];z[b,:3]=p[0];cola(o,z,x,y)
    q=nd.binary_dilation(np.pad(m,2),iterations=1)&~np.pad(m,2);Q=vazio(w+4,h+4);Q[q,:3]=p[1];Q[q,3]=255;l=q&(np.arange(h+4)[:,None]>h);Q[l,:3]=p[min(len(p)-1,6)];cola(o,Q,x-2,y-2);return m
def ossario(w,h,seed,p,dentro):
    """parede de caveiras: fiadas de crânios com fêmures de topo entre elas, tudo encaixado"""
    o=vazio(w,h);o[...,:3]=dentro[1];o[...,3]=255;r=random.Random(seed);C=[caveira(p,0),caveira(p,1),vira(caveira(p,0)),vira(caveira(p,1))];y=-4;k=0
    while y<h+4:
        if k%3==2: # pontas de fêmur
            x=-3
            while x<w+4:
                R=r.choice((3,3,4));Y,X=np.mgrid[0:R*2+1,0:R*2+1].astype(float);d=np.hypot(X-R,Y-R);m=d<=R;a=vazio(R*2+1,R*2+1);t=.78-.30*(X-R)/R-.28*(Y-R)/R-.5*(d<R*.35)+(r.random()-.5)*.2;a[m]=tinta(np.clip(t,0,.99),p,.2)[m];a=contorna(a,'%02x%02x%02x'%tuple(p[0]));cola(o,a,x,y+r.randrange(-1,2));x+=R*2
            y+=7
        else:
            x=-6+(k%2)*5
            while x<w+6:
                a=C[r.randrange(4)];a=escuro(a,r.choice((.62,.74,.84,.92,1)));cola(o,a,x,y+r.randrange(-1,2));x+=r.choice((10,10,11,12))
            y+=10
        k+=1
    return o
# ---------- peças de masmorra ----------
def corrente(h,p,elo=7,gancho=None):
    """corrente pendurada, elo de frente e elo de lado. p do escuro ao claro (4 tons)"""
    o=vazio(9,h);y=0;f=True
    while y<h:
        if f:
            for j in range(min(elo,h-y)):
                for x in ((2,3,4,5,6) if j in (0,elo-1) else (2,6)):
                    c=3 if (x<4 or j==0) and j<elo-1 else 1;o[y+j,x,:3]=p[c];o[y+j,x,3]=255
                    if j in (0,elo-1) and x in (2,6):o[y+j,x,3]=0
                for x in (3,5):
                    if 0<j<elo-1:o[y+j,x,:3]=p[2 if x==3 else 0];o[y+j,x,3]=255 if x==3 or j in (1,elo-2) else 0
            y+=elo-2
        else:
            for j in range(min(elo-1,h-y)):o[y+j,4,:3]=p[3 if j<3 else 2];o[y+j,4,3]=255;o[y+j,5,:3]=p[1];o[y+j,5,3]=255
            y+=elo-3
        f=not f
    if gancho:
        o=np.concatenate([o,vazio(9,11)],0);H=o.shape[0]
        for x,y in ((4,0),(4,1),(4,2),(5,3),(6,4),(7,5),(7,6),(6,7),(5,8),(4,8),(3,8),(2,7),(1,6)):o[H-11+y,x,:3]=p[3 if x>4 else 2];o[H-11+y,x,3]=255;o[H-10+y,x,:3]=p[1];o[H-10+y,x,3]=255
    return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def estandarte(w,h,p,seed,ouro=None,signo=1,mastro=None):
    """pano pendurado e puído: dobras, barra, emblema e a ponta em farrapos. p do escuro ao claro; ouro: paleta da barra e do emblema"""
    o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);n=ruido(w,2,3.2,2,seed)[0];b=h*(.80+.20*ruido(w,2,5,2,seed+1)[0])-5*(np.abs(np.arange(w)-w/2)<2);m=(yy<b)&(xx>0)&(xx<w-1);m&=~((fbm(w,h,7,9,seed+2,2)>.66)&(yy>h*.45));dob=np.sin(xx/w*9.5+seed+yy/40.)*.16+(n-.5)*.24;t=.50+dob-.20*(yy/h)+(fbm(w,h,5,12,seed+3,2)-.5)*.24;o[m]=tinta(np.clip(t,0,.99),p,.15)[m]
    if ouro is not None:
        z=m&(((yy>=3)&(yy<5))|(np.abs(xx-3)<.6)|(np.abs(xx-(w-4))<.6));o[z]=tinta(np.clip(.55+dob,0,.99),ouro,.1)[z];cx=(w-1)/2;cy=h*.40;R=w*.26;X=np.abs(xx-cx);Y=yy-cy
        g=(np.abs(np.hypot(xx-cx,Y)-R)<1.1) if signo==1 else (np.abs(X/R+np.abs(Y)/(R*1.5)-1)<.16)|((X<1)&(np.abs(Y)<R*.9)) if signo==2 else ((X<1.2)&(np.abs(Y)<R*1.5))|((np.abs(Y+R*.4)<1.2)&(X<R))
        g&=m;o[g]=tinta(np.clip(.60+dob,0,.99),ouro,.1)[g]
    o=contorna(o,'%02x%02x%02x'%tuple(p[0]))
    if mastro is not None:
        a=vazio(w+10,o.shape[0]+3);cola(a,o,4,3);a[1:4,1:-1,:3]=mastro[2];a[1,1:-1,:3]=mastro[4];a[3,1:-1,:3]=mastro[0];a[1:4,1:-1,3]=255
        for x in (0,1,w+8,w+9):a[0:5,x,:3]=mastro[4 if x in (0,w+8) else 1];a[0:5,x,3]=255
        return a
    return o
def teia(w,h,seed,c='8e99be',c2='4d5377',lado=1):
    """teia de canto: fios que saem da quina e arcos caídos entre eles"""
    o=vazio(w,h);r=random.Random(seed);A=[.04+i*(1.50/5) for i in range(6)];L=[(.75+.25*r.random()) for _ in A];im=Image.new('L',(w,h),0);d=ImageDraw.Draw(im)
    pt=lambda a,q:(math.cos(a)*w*q,math.sin(a)*h*q)
    for a,l in zip(A,L):d.line([(0,0),pt(a,l)],fill=2)
    for k in range(1,6):
        q=k/6.*(.8+.25*r.random())
        for i in range(5):
            if r.random()<.16 and k>2:continue
            a,b=pt(A[i],min(q,L[i])),pt(A[i+1],min(q,L[i+1]));m=((a[0]+b[0])/2*.90,(a[1]+b[1])/2*.90+1);d.line([a,m,b],fill=1)
    v=np.array(im);o[v==1,:3]=pal(c2)[0];o[v==2,:3]=pal(c)[0];o[v>0,3]=255;return o if lado>0 else vira(o)
def escada_parede(o,P,p,seed,laje=5,sai=3,corpo=None,piso=None,base_y=6,alt=(9,13),larg=(14,28)):
    """escada de cantaria encostada na parede, de perfil: P=[(x da quina, y do piso)] de baixo para cima, em px do mapa, subindo para a esquerda.
       Cada degrau é uma laje que avança um pouco; embaixo delas, parede de pedra na sombra. corpo: outro jeito de encher o miolo"""
    H,W=o.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(float);X=xx-MARGEM;Y=yy-HOR;m=np.zeros((H,W),bool);esq=P[-1][0]-60;l=np.zeros((H,W),bool);bor=np.zeros((H,W),bool);r=random.Random(seed)
    for i,(x,y) in enumerate(P):m|=(X<x)&(Y>=y)&(X>esq)
    m&=Y<base_y+(ruido(W,2,16,2,seed)[0]-.5)*3;t=vazio(W,H);c=corpo(m,seed) if corpo else alvenaria(m,seed,p,alt,larg);prof=np.full((H,W),99.)
    for i,(x,y) in enumerate(P):x2=P[i+1][0] if i+1<len(P) else esq;z=(X<=x+1)&(X>x2-3);prof=np.where(z,np.minimum(prof,Y-y),prof)
    k=np.clip(.94-.50*np.clip((prof-2)/52.,0,1)-.34*np.exp(-np.maximum(0,prof-laje)/3.2),0,1);k=np.floor((k+(bay(H,W)-.5)*.06)*12)/12;c[m,:3]=(c[m,:3]*k[m][:,None]).astype(np.uint8);cola(t,c,0,0);q=piso if piso is not None else p
    for i,(x,y) in reversed(list(enumerate(P))): # as lajes do piso
        x2=P[i+1][0] if i+1<len(P) else esq;w=int(x-x2+sai+5);a=np.arange(w);h=laje;tt=.74+(fbm(w,h,9,3,seed+i,2)-.5)*.5-.10*np.arange(h)[:,None]/h;tt[0]+=.16;tt[-1]-=.32;tt[:,-1]-=.18;L_=tinta(np.clip(tt,.05,.99),q[1:],.15);g=(ruido(w,2,6,2,seed+i+50)[0]>.72)&(a>4)&(a<w-3);L_[0,g]=0;L_[:, -1][[0,-1]]=0
        L_=contorna(L_,'%02x%02x%02x'%tuple(p[0]))[1:,1:];cola(t,L_,int(x2-5+MARGEM),int(y+HOR-1))
    M=t[...,3]>0;projeta(o,M,4,5,.5,3);cola(o,t,0,0);return M
def escada_frente(o,cx,y0,y1,l0,l1,n,p,seed,k0=1.,k1=.25,espelho=.6,gasto=1.6):
    """escada vista de frente, dentro de um vão: do pé largo (y0) ao fundo estreito (y1), em px do mapa. espelho: quanto de cada degrau é a face
       em pé (.6 = sobe para longe; .3 = desce para longe). k0 e k1: luz no começo e no fim"""
    H,W=o.shape[:2]
    for i in reversed(range(n)):
        a=i/n;b=y0+(y1-y0)*a;t=y0+(y1-y0)*(i+1)/n;l=l0+(l1-l0)*a;h=max(2,int(round(b-t)));w=int(l*2);k=k0+(k1-k0)*(i/max(1,n-1));yy=np.arange(h)[:,None];e=int(round(h*espelho));q=.50+(fbm(w,h,16,6,seed+i,2)-.5)*.5+(ruido(w,h,3,2,seed+i+30)-.5)*.2;q=np.where(yy<h-e,q+.24,q-.06);q=np.where(yy==h-e,q+.30,q);q=np.where(yy==h-1,q-.24,q);ju=(np.arange(w)+i*13+(ruido(w,2,5,2,seed+i+60)[0]*3).astype(int))%27==0;q=np.where(ju[None]&(yy>=h-e),q-.3,q)
        c=vazio(w,h);c[...,:3]=p[np.clip(q*(len(p)-1)+1,1,len(p)-1).astype(int)];c[...,3]=255;c[...,:3]=(c[...,:3]*k).astype(np.uint8);bo=(ruido(2,h,2,3,seed+i+90)[:,0]*gasto).astype(int)
        for y in range(h):c[y,:bo[y]]=0;c[y,w-bo[y]:]=0
        cola(o,c,int(round(cx-l))+MARGEM,int(round(t))+HOR)
def caveira(p,k=0):
    """caveira de nicho, 11 x 11 px, virada de leve para um lado"""
    L=['...33333...','..3444433..','.344444433.','.344444433.','.310340133.','.300430033.','.33440433..','..344433...','..3232323..','..1313131..','...........'] if k==0 else ['..33333....','.3444433...','344444433..','344444433..','304310433..','300300433..','3444344332.','.34443332..','.32323.....','.1313......','...........']
    o=vazio(11,11)
    for y,l in enumerate(L):
        for x,c in enumerate(l):
            if c!='.':o[y,x,:3]=p[int(c)];o[y,x,3]=255
    return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def amplia(a,f,p,seed,detalhe=.16,pont=.20,suave=.7,contorno=True,ini=0,fim=1):
    """refaz uma peça em tamanho maior sem engordar o pixel: a luz é ampliada lisa e repintada na paleta, com grão e contorno de 1 px"""
    h,w=a.shape[:2];H,W=int(h*f),int(w*f);m=a[...,3]>127;l=(a[...,:3]*[.3,.59,.11]).sum(-1)/255.;lo,hi=np.percentile(l[m],[1,99]);l=np.clip((l-lo)/max(.01,hi-lo),0,1)
    # a cor de dentro escorre para fora antes de ampliar, para a beira não escurecer
    i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);l=l[i[0],i[1]];g=nd.gaussian_filter(l,suave*.5);L=nd.zoom(g,(H/h,W/w),order=3,mode='nearest')[:H,:W];M=nd.zoom(nd.gaussian_filter(m.astype(float),suave),(H/h,W/w),order=3,mode='nearest')[:H,:W]+(fbm(W,H,5,5,seed+3,2)-.5)*.22>.5
    t=ini+(fim-ini)*L+(fbm(W,H,6,5,seed,2)-.5)*detalhe*1.6+(fbm(W,H,34,26,seed+1,2)-.5)*detalhe*1.4;k=np.clip(t*len(p)+(bay(H,W)-.5)*pont,0,len(p)-1).astype(int);k=limpa(k);o=vazio(W,H);o[M,:3]=p[k[M]];o[M,3]=255;return contorna(o,'%02x%02x%02x'%tuple(p[0])) if contorno else o
# ---------- lugar do baú ----------
def estrado(c,x,w,seed,topo,frente,cor_,y0=12,h=23,e=7,torto=1.4,inset=6,acende_=1.18):
    """plataforma baixa vista um pouco de cima, no chão: o jogo põe o pé do baú em y=30, no meio do tampo. topo(largura,altura) e
       frente(largura,altura) devolvem a textura; cor_ é o contorno"""
    W=w+16;H=h+e+8;yy,xx=np.mgrid[0:H,0:W].astype(float);u=np.abs(xx-(W-1)/2);tp=quebra((u<w/2-inset*(1-yy/h))&(yy<h+1)&(yy>=1),seed,torto,9)&(yy<h+3);fim=np.where(tp.any(0),H-1-tp[::-1].argmax(0),-1);d=yy-fim[None];fr=(fim[None]>=0)&(d>0)&(d<=e-(ruido(W,2,7,2,seed+1)[0]>.62)*1);o=vazio(W,H);t=topo(W,H);f=frente(W,H);o[tp]=t[tp];o[fr]=f[fr]
    b=tp&(d>-1);o[b,:3]=np.minimum(255,o[b,:3]*acende_+10).astype(np.uint8);b=fr&(d<=1);o[b,:3]=(o[b,:3]*.62).astype(np.uint8);X=x-W//2+MARGEM;Y=y0+BARRA;sombra(c.terra,x+MARGEM,Y+h+e,w*.56,5,.5);cola(c.terra,contorna(o,cor_),X-1,Y-1)
# ---------- pontas do trecho ----------
def encosta(c,lado,seed,pinta,P=((-150,-120),(-104,-84),(-70,-36),(-44,2),(-30,24),(-40,66),(-26,108),(-46,150),(-38,186),(-62,230),(-150,230)),frente=None,pe=None):
    """fecha a faixa depois da última casa: a parede do fundo dobra e vem até a frente. pinta(mascara, semente) devolve a pedra.
       lado=-1 é a ponta esquerda. frente: silhueta escura do primeiro plano, no mesmo formato de P"""
    W=220;H=HOR+CHAO;m=forma(W,H,[(x+150,y+HOR) for x,y in P],seed,7,18);m[:,:4]|=m[:,4:5];a=pinta(m,seed);d=nd.distance_transform_edt(m)
    if lado>0:a=vira(a);m=m[:,::-1]
    x=(-150 if lado<0 else 2048-70)+MARGEM;s=vazio(W,H);u=vazio(LARG,H);cola(u,a,x,0);mm=u[...,3]>0;ch=c.chao[-CHAO:]
    projeta(ch,mm[HOR:],10*(-lado),4,.45,9);z=mm[HOR:];ch[z]=u[HOR:][z];z=mm[:HOR];c.plano[:HOR][z]=u[:HOR][z];c.plano[HOR:][mm[HOR:HOR+28]]=0
    return mm
POCO=((2050,40),(2057,16),(2082,4),(2128,-1),(2200,-4),(2200,158),(2150,152),(2106,140),(2072,114),(2053,78))
def clarao_fundo(xx,yy,r=135):
    """0 a 1: o resto de luz que sobe do fundo da descida, no canto direito do trecho"""
    return np.clip(1-np.hypot((xx-2204)/r,(yy-52)/(r*.78)),0,1)
def breu(m,escuro_,brilho,seed=77):
    """escuro de dentro do túnel da descida, na mesma conta de luz do poço"""
    yy,xx=np.mgrid[0:ALT,0:LARG].astype(float);p=rampa(escuro_,brilho,9);return tinta(np.clip(clarao_fundo(xx-MARGEM,yy-HOR)*.75+(fbm(LARG,ALT,20,14,seed,3)-.5)*.16,0,.99),p,.5)
def descida(c,seed,p_deg,p_muro,escuro_='05080c',brilho='1c5a50',P=POCO,n=6,larg=25,desce=12,x0=2055,incl=.16,k=.80,borda=None,tam=(5,9),liso=.75,labio=None,junta=0):
    """buraco no fim do trecho com degraus que descem para a direita, depois da última casa: cada piso fica mais baixo e mais escuro,
       e a parede de trás do poço aparece por cima dele. brilho: luz que vem do fundo · borda: paleta das pedras da beira ·
       labio: paleta de uma raiz ou viga na quina de cada degrau · junta: distância entre as pedras do piso (0 = piso inteiro)"""
    H=CHAO+BARRA;X0=2030+MARGEM;W=LARG-X0;yy,xx=np.mgrid[0:H,0:W].astype(float);yy-=BARRA;xx=xx+X0-MARGEM;bur=forma(LARG,H,[(x+MARGEM,y+BARRA) for x,y in P],seed,4,13)[:,X0:];esc=pal(escuro_)[0].astype(float);tor=(fbm(W,H,10,14,seed+1,2)-.5)*5
    u=(xx-x0-incl*(yy-60)+tor)/larg;i=np.clip(np.floor(u),0,99);q=(u-np.floor(u))*larg;topo=3+desce*(i+1)+(ruido(W,H,9,9,seed+3)-.5)*3;d=yy-topo;m_=len(p_deg)
    t=.58+(fbm(W,H,9,13,seed+2,3)-.5)*liso+(ruido(W,H,5,3,seed+4)-.5)*.28-.40*np.exp(-q/4.5);t=np.where(q>larg-4,t+.26,t);t=np.where(q>larg-1.4,.10,t)
    if junta:jj=np.abs(((yy+i*9+(ruido(W,H,12,12,seed+8)-.5)*6)%junta)-1)<1;t=np.where(jj&(q<larg-1.4),t-.34,t);t=np.where(np.roll(jj,1,0)&~jj,t+.12,t)
    g=limpa(np.clip(t*(m_-1)+1,1,m_-1).astype(int));cd=p_deg[g].astype(float);mu=(rocha(np.ones((H,W),bool),seed+5,p_muro,13,contorno=False,volume=0) if not callable(p_muro) else p_muro(np.ones((H,W),bool),seed+5))[...,:3].astype(float)
    if labio is not None:
        z=vazio(W,H)
        for e in range(n):
            L_=[(x0+larg*(e+1)+incl*(y-60)-1.5+1.6*math.sin(y*.07+e*2)-(X0-MARGEM),y+BARRA,3.0+.5*math.sin(y*.11+e)) for y in range(int(desce*(e+1))+1,170,9)];tubo(z,L_,labio,seed+e,casca=.5)
        r=(z[...,3]>0)&(d>-2);cd[r]=z[r][:,:3]
    glo=clarao_fundo(xx,yy);cb=cor(brilho);f=k**(np.clip(i,0,20)+.2);f=np.where((d>=0)&(d<3),f*.66,f);L=np.repeat(f[...,None],3,2)*(1-.25*np.clip((xx-2100)/90,0,1))[...,None]+(np.clip(glo*1.7-.2,0,1.3)[...,None]*cb*1.6)
    L=np.floor(np.clip(L+((bay(H,W)-.5)*.06)[...,None],0,1.35)*16)/16;v=np.clip(cd*L,0,255);tr=breu(None,escuro_,brilho)[HOR-BARRA:HOR+28,X0:,:3].astype(float);tr=np.concatenate([tr,np.repeat(tr[-1:],H-tr.shape[0],0)],0)
    w=np.clip(1+d/15.,0,1);w=np.floor((w+(bay(H,W)-.5)*.2)*5)/5;v=np.where((d<0)[...,None],tr*(1-w[...,None])+np.clip(mu*L*.62,0,255)*w[...,None],v)
    o=c.terra[:,X0:];o[bur,:3]=np.clip(v,0,255)[bur].astype(np.uint8);o[bur,3]=255;c.plano[HOR-6:HOR+28,X0:][bur[BARRA-6:BARRA+28]]=0
    # sombra no chão em volta e pedras na beira
    dd=nd.distance_transform_edt(~bur);kk=1-np.floor((np.clip(1-dd/20.,0,1)*.42+(bay(H,W)-.5)*.10)*8)/8;m=~bur&(o[...,3]>0);o[m,:3]=np.clip(o[m,:3]*np.clip(kk,0,1)[m][:,None],0,255).astype(np.uint8)
    if borda is not None:
        b=nd.binary_dilation(bur,iterations=2)&~bur;ys,xs=np.where(b);z=(ys-BARRA>9)&(xs+X0-MARGEM<2176);ys=ys[z];xs=xs[z];R=random.Random(seed+7);P_=[]
        for a in R.sample(range(len(xs)),len(xs)):
            if all((xs[a]-x)**2+((ys[a]-y)*1.3)**2>tam[1]*tam[0]*.9 for x,y in P_):P_.append((xs[a],ys[a]))
        for x,y in sorted(P_,key=lambda q:q[1]):
            r_=R.uniform(*tam);w_=int(r_*1.7)+3;h_=int(r_*1.15)+3;s_=rocha(silhueta(w_,h_,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*.93,R.randrange(9999),1,6),R.randrange(9999),borda,max(6,r_),.8,volume=.9,desce=.6);sombra(c.terra[:],x+X0+1,y+1,w_*.55,3,.6);base(c.terra,s_,x+X0,y+3)
    r=np.zeros((H,LARG),bool);r[:,X0:]=bur;c.poco=r;return r
def abobada(w,h,seed,p,arcos=3,alto=9,fundo=46,vira_=2.4):
    """primeiro plano do teto: nervuras de pedra que descem em pendentes entre um arco e outro. Repete na largura"""
    x=np.arange(w);r=random.Random(seed);L=w/arcos;u=np.abs(((x/L)%1)*2-1);y=alto+(fundo-alto)*u**(vira_*2.2)+(linha(w,40,seed,3,True)-.5)*7+3*np.where(u>.93,1,0);m=np.arange(h)[:,None]<y;big=alvenaria(np.concatenate([m,m],1),seed+1,p,(9,14),(14,30))[:,w//2:w//2+w].copy();big=np.concatenate([big[:,w-w//2:],big[:,:w-w//2]],1);big[~m]=0;b=m&(~np.roll(m,-1,0)|~np.roll(m,-2,0));big[b,:3]=p[min(len(p)-1,3)];return big
JAMBA=((2196,-70),(2172,-20),(2164,30),(2150,78),(2140,120),(2116,158),(2098,196),(2092,232),(2200,232))
def jamba(c,seed,pinta,P=JAMBA,k=.34,tinge=None):
    """massa escura na frente, na ponta direita: passa por cima de quem entra na descida. pinta(mascara, semente) devolve a pedra"""
    W=130;H=HOR+CHAO;m=forma(W,H,[(x-2070,y+HOR) for x,y in P],seed,6,15);a=pinta(m,seed);a[...,:3]=(a[...,:3]*k).astype(np.uint8)
    if tinge:b=m&~np.roll(m,1,1);b|=np.roll(b,1,1)&m;a[b,:3]=np.clip(a[b,:3]*1.5+pal(tinge)[0]*.22,0,255).astype(np.uint8)
    ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0];a=indexa(a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1],20);c.fixo('jamba',a,2070+int(xs[0]),int(ys[0])-HOR,frente=True)
# ---------- palco de interior ----------
def dobra(b,w):
    """imagem com o dobro da largura dobrada sobre si mesma: o que passa da borda volta do outro lado (camada que se repete)"""
    o=b[:,:w].copy();cola(o,b[:,w:2*w],0,0,atras=True);return o
class Dg(Palco):
    """Palco fechado. Guarda as fontes de luz para banhar parede e chão no fim e põe tudo na ordem: fundo, margem, água, chão, parede.
       fontes: [(x,y,raio,cor,força,achata)] assadas na arte · brilho: [[x,y,raio,'#cor',achata]] halo que respira no jogo"""
    def __init__(s,chave,fundo,baixo,amb):super().__init__(chave,fundo,baixo);s.amb=amb;s.fontes=[];s.brilho=[];s.T=[];s.rio=None;s.mar=None;s.agua=None;s.fundos=[];s.quedas=[];s.vapor=[];s.leito=None;s.nagua=[];s.antes=[];s.vivo=vazio(LARG,ALT)
    def luz(s,x,y,r,c,f=1.,z=.8,halo=None,chao_=0):
        """fonte de verdade: assa na parede e, com halo, também respira no jogo; chao_: a poça de luz no piso"""
        s.fontes.append((x,y,r,c,f,z))
        if halo:s.brilho.append([int(x),int(y),int(halo),'#'+c])
        if chao_:s.fontes.append((x,8,r*.9,c,f*chao_,.42))
    def poe(s,a,x,dy=3,sombra_=True,k=.6):l=np.where((a[...,3]>127).any(1))[0];super().poe(a[:l[-1]+1],x,dy,sombra_,k) # sem linhas vazias no pé
    def acesa(s,a,x,dy=3):
        """peça que tem luz própria: entra depois do banho de luz, com a cor inteira"""
        base(s.vivo,a,x+MARGEM,HOR+dy)
    def mergulha(s,nome,a,x,y,reflete=.62,cor_='08222e',fim=26,sobe=0):
        """peça meio afundada: entra depois da água, com o reflexo que treme embaixo e a espuma em volta do que fura a linha. (x,y) = meio e linha d'água em px do mapa"""
        a=a.copy();h,w=a.shape[:2];c=(h-1-2.2*ruido(w,2,6,2,len(nome)+w)[0]);a[np.arange(h)[:,None]>c]=0;s.nagua.append((nome,recorta(a),int(x),int(y),reflete,cor_,fim))
    def molhadas(s,**k):
        for n,(nome,a,x,y,f,c_,fim) in enumerate(s.nagua):
            h,w=a.shape[:2];X=x-w//2;a=indexa(s.banha(a,X,y-h,**k),32);R=reflexo(a,c_,f,fim,11+n,.80)
            if (R[...,3]>0).any():s.grupo().o[3].append([s.peca(R,[0,R.shape[0],3,4,5]),X,y-1])
            s.fixo(nome,a,X,y-h);m=(a[-4:,:,3]>0).any(0);l,q=nd.label(nd.binary_closing(np.pad(m,4),iterations=3)[4:-4])
            for i in range(1,q+1):
                xs=np.where(l==i)[0];L=max(16,int((xs[-1]-xs[0]+1)*1.12)+10);s.quadros([(linha_dagua(L,61+n*5+i,falha=.24),2,X+(xs[0]+xs[-1])//2,y+1,2.4),(linha_dagua(L+14,67+n*5+i,falha=.55),2,X+(xs[0]+xs[-1])//2,y+5,1.7,1)])
    def alem(s,a,x,dy=2,perfil=None):
        """peça na margem de lá do rio"""
        s.T.append((a,int(x),int(s.rio.yt[min(s.rio.W-1,max(0,int(x)-s.rio.xa))]-s.campo_+dy),perfil))
    def banha(s,a,x0,y0,**k):h,w=a.shape[:2];return ilumina(a,campo(w,h,s.fontes,s.amb,x0,y0),**k)
    def acaba(s,cores=80,piso=64,**k):
        if s.rio is not None:
            atras=vazio(LARG,ALT)
            for n,a,x,y in s.fundos:a=indexa(s.banha(a,x,y,**k),40);cola(atras,a,x+MARGEM,HOR+y);s.fixo(n,a,x,y)
            g=s.grupo()
            for a,x,y,pf in s.T:g.poe(a,x,y,pf);base(atras,a,x+MARGEM,HOR+y)
            if s.mar:a,y0=s.mar;a=indexa(s.banha(a,s.rio.xa,y0,**k),48);cola(atras,a,s.rio.xa+MARGEM,HOR+y0);s.fixo('margem',a,s.rio.xa,y0)
            for q in s.quedas:base(atras,q[0][:,:q[0].shape[1]//q[1]],q[2]+MARGEM,HOR+q[3])
            if s.agua['est'].get('f'):mapa_de_lava(s.rio,s.agua['est'])
            else:s.rio.mapa(atras,0,**s.agua)
            s.mapas.append(s.rio.p);s.op('a',len(s.mapas)-1);s.molhadas(**k)
            for f in s.antes:f() # o que fica por cima da água e por trás da parede
            if s.quedas:s.quadros(s.quedas)
            if s.vapor:s.op('v',s.vapor)
            if s.leito:pedras_do_rio(s,s.rio,*s.leito)
        # o que só aparece com o celular em pé (alto da parede e corte da terra) escurece e perde o grão: é mais da metade do peso
        ch=indexa(s.banha(s.terra,-MARGEM,-BARRA,**k),piso);y=BARRA+172;ch=aquieta(ch,82);ch[y:]=indexa(aquieta(ch[y:],256,5),14);s.fixo('chao',ch,-MARGEM,-BARRA)
        p=s.banha(s.plano,-MARGEM,-HOR,**k);y=HOR-122;f=np.clip((y-np.arange(y))/120.,0,1)[:,None]+(bay(y,LARG)-.5)*.12;f=1-np.floor(np.clip(f,0,1)*9)/9*.62;p[:y,:,:3]=(p[:y,:,:3]*f[...,None]).astype(np.uint8);p=aquieta(indexa(p,cores),82);p[:y]=aquieta(indexa(p[:y],26),256,5);v=indexa(s.vivo,48);v[:y]=escuro(v[:y],.7);cola(p,v,0,0);s.plano=p;s.fixo('plano',p,-MARGEM,-HOR)
def peca_crua(k):
    """peça do atlas sem aparar a sobra, para quadros de animação que precisam do mesmo tamanho"""
    a,K=atlas();x,y,w,h=K[k][:4];d=K[k][4] if len(K[k])>4 else 1;o=a[y:y+h*d,x:x+w*d].copy();o[...,3]=np.where(o[...,3]>140,255,0);return o
def quadros_iguais(L):
    """junta quadros do mesmo tamanho lado a lado, aparados pela caixa que serve a todos"""
    m=np.zeros(L[0].shape[:2],bool)
    for a in L:m|=a[...,3]>0
    ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0];return np.concatenate([a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1] for a in L],1)
def tinge_cor(a,p,de,ate,sat=.25):
    """troca só os pontos de uma família de cor (matiz entre de e ate, 0 a 1) pela paleta p, pela claridade"""
    f=a[...,:3].astype(float)/255;mx=f.max(-1);mn=f.min(-1);d=np.maximum(1e-6,mx-mn);r,g,b=[f[...,i] for i in range(3)];h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6;z=(a[...,3]>0)&(d/np.maximum(mx,.01)>sat)&(h>=de)&(h<=ate);o=a.copy();o[z,:3]=p[np.clip((mx[z]*len(p)).astype(int),0,len(p)-1)];return o
def recorte(arq,nome,x,y,w,h,P,chao_=None):
    """tira um objeto de uma folha de chão pelo contorno P. chao_: (r,g,b,folga) da cor do piso, que sai quando encosta na beira"""
    a=folha(arq,nome)[y:y+h,x:x+w].copy();m=poligono(w,h,P)&(a[...,3]>140)
    if chao_:
        d=np.abs(a[...,:3].astype(int)-np.array(chao_[:3])).max(-1)<chao_[3];b=m&~nd.binary_erosion(m,iterations=1,border_value=0);l,n=nd.label(m&d);m&=~(np.isin(l,np.unique(l[b&d]))&d)
    a[~m]=0;a[m,3]=255;return maior(a,1)
def na_parede(o,a,x,y,dx=3,dy=4,k=.5):
    """prega uma peça na parede com a sombra dela; (x,y) = canto, na imagem"""
    t=vazio(o.shape[1],o.shape[0]);cola(t,a,x,y);projeta(o,t[...,3]>0,dx,dy,k,3);cola(o,t,0,0)
MP=lambda L:[(q[0]+MARGEM,q[1]+HOR)+tuple(q[2:]) for q in L] # do mapa para a imagem do plano
def pe_parede(m,seed,y=6,v=5):
    """a parede acaba numa linha torta um pouco abaixo do horizonte, para o chão encostar nela sem corte reto"""
    H,W=m.shape;return m&(np.arange(H)[:,None]<HOR+y+(linha(W,34,seed,4,False,.6)-.5)*2*v)
def apara_pe(p,seed,y=10,v=4.5):
    """o que desce da parede para o chão acaba em linha torta, não na borda da imagem"""
    H,W=p.shape[:2];p[np.arange(H)[:,None]>HOR+y+(linha(W,15,seed,3,False,.6)-.5)*2*v]=0
def feixes(seed,L,cor_,alt=ALT):
    """raios de luz que entram por um buraco: L=[(x no alto, y no alto, largura, inclinação, comprimento)] em px do mapa. Para usar como camada de fração 1"""
    o=vazio(LARG,alt);yy,xx=np.mgrid[0:alt,0:LARG].astype(float);xx-=130;yy-=HOR;B=bay(alt,LARG)
    for i,(x,y,w,inc,c) in enumerate(L):
        u=(yy-y)/c;d=xx-(x+(yy-y)*inc);l=w*(.7+.8*np.clip(u,0,1))/2;m=(u>0)&(np.abs(d)<l)&(np.clip((1-u)*1.5,0,1)*(1-(np.abs(d)/l)**3)>B*.9+.05);o[m,:3]=pal(cor_)[0];o[m,3]=255
    return o
def radiais(seed,cx,cy,r0,r1,n,cor_,larg=.42,alt=ALT):
    """raios que saem de um ponto, para usar como camada de fração 1 que respira"""
    o=vazio(LARG,alt);yy,xx=np.mgrid[0:alt,0:LARG].astype(float);X=xx-130-cx;Y=(yy-HOR-cy);d=np.hypot(X,Y);a=(np.arctan2(Y,X)+3.1416)/6.2832*n;r=np.random.RandomState(seed);k=np.floor(a).astype(int)%n;f=np.abs(a-np.floor(a)-.5)*2;l=(larg*(.5+r.rand(n)))[k];c=(r1*(.6+.5*r.rand(n)))[k];m=(d>r0)&(d<c)&(f<l)&(np.clip((1-d/c)*1.4,0,1)*(1-(f/l)**2)>bay(alt,LARG)*.9+.05);o[m,:3]=pal(cor_)[0];o[m,3]=255;return o
def cai_do_vao(v,xs,folga=2):
    """altura do teto do vão em cada x (px do mapa); devolve [(x,y)] onde há vão"""
    o=[]
    for x in xs:
        c=np.where(v[:,int(x)+MARGEM])[0]
        if len(c):o.append((int(x),int(c[0])-HOR-folga))
    return o
def vaos(P,seed,a=6,d=17):
    """máscara dos vãos da arcada; P=[polígono em px do mapa]"""
    v=np.zeros((ALT,LARG),bool)
    for i,q in enumerate(P):v|=forma(LARG,ALT,MP(q),seed+i*3,a,d)
    return v
# ---------- gravação ----------
def uri_(a):
    """webp sem perdas; o esforço 3 dá o mesmo tamanho do 6 nestas imagens, em um terço do tempo"""
    b=io.BytesIO();pil(a).save(b,'WEBP',lossless=True,quality=70,method=3,exact=False);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def le_arte(arq):
    """o objeto gravado num lateral-arte-*.js (a linha que começa com const)"""
    try:l=next(l for l in open(arq,encoding='utf8') if l.startswith('const '));return json.loads(l[l.index('{'):l.rindex('}')+1])
    except Exception:return dict(arte={},cenas={})
def grava_dg(tema,palcos,nota):
    """como vida.grava_mapa, para lateral-arte-dg-<tema>.js: troca só as cenas dadas. `arte` do tema: imagens que servem às duas cenas (nome com *).
       Os quadros da lava são os mesmos do mapa de cima: em vez de baixar outra vez, o arquivo aponta para eles"""
    N='LATERAL_DG_'+tema.upper();arq=WEB+'/lateral-arte-dg-'+tema+'.js';v=le_arte(arq);arte,cenas=v['arte'],v['cenas'];cima=le_arte(WEB+'/lateral-arte-'+tema+'.js')['arte'];leve=lambda n,a:uri(a) if n in ('agua','refl','folha') else uri_(a)
    for p in palcos:
        im=p.exporta();arte.update({n[1:]:leve(n[1:],a) for n,a in im.items() if n[0]=='*'})
        cenas[p.chave]=dict(fundo='#'+p.fundo,baixo='#'+p.baixo,vida=dict(sons=p.sons,vaos=p.vaos),arte={n:leve(n,a) for n,a in im.items() if n[0]!='*'})
    fio=''
    if any('*quadros' in p.im for p in palcos) or 'quadros' in arte or cima.get('quadros'):
        if cima.get('quadros') and tema=='vorgath':arte.pop('quadros',None);fio='%s.arte.quadros=LATERAL_%s.arte.quadros;\n'%(N,tema.upper())
    open(arq,'w',encoding='utf8').write('// '+nota+' Gerado por arte/lateral/dungeon.py '+tema+'. Não editar à mão.\nconst '+N+'='+json.dumps(dict(arte=arte,cenas=dict(sorted(cenas.items()))),separators=(',',':'))+';\n'+fio)
    L=dict(arte);L.update({k[-1]+'_'+n:u for k,c in cenas.items() for n,u in c['arte'].items()});print(os.path.basename(arq),round(os.path.getsize(arq)/1000),'KB',{k:len(u)//1000 for k,u in L.items() if len(u)>2000})
if __name__=='__main__':
    q=sys.argv[1:]
    if not q:sys.exit(__doc__ or 'Uso: python3 dungeon.py <%s|entradas> [cena...]'%'|'.join(TEMAS))
    if q[0]=='entradas':importlib.import_module('dungeon_entradas').grava(q[1:])
    else:M=importlib.import_module('dungeon_'+q[0]);grava_dg(q[0],[f() for f in M.CENAS if not q[1:] or f.__name__ in q[1:]],M.NOTA)
