# Pincéis de cenário da visão lateral: tudo em paleta fechada, luz e sombra em agrupamentos, sem borrão.
# Trabalha com vetores do numpy (RGBA uint8) e sorteio com semente: a mesma semente dá sempre o mesmo desenho.
# Coordenadas: a imagem de um trecho tem LARG px (2048 do mapa + MARGEM de cada lado); HOR é a linha do horizonte.
import json,re,math,os,random
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy import ndimage as nd
MARGEM=144;LARG=2048+2*MARGEM;HOR=260;CHAO=224
WEB=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def fonte(arq):
    """caminho de uma folha: as dos mapas antigos ficam em arte/fontes, fora do site"""
    f=os.path.join(WEB,'arte','fontes',arq);return f if os.path.exists(f) else os.path.join(WEB,arq)
BAYER=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32
def pal(s): return np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()],np.uint8)
def rampa(a,b,n):
    a=pal(a)[0].astype(float);b=pal(b)[0].astype(float);return np.array([a+(b-a)*i/(n-1) for i in range(n)]).round().astype(np.uint8)
def vazio(w,h): return np.zeros((h,w,4),np.uint8)
def pil(a): return Image.fromarray(a,'RGBA')
def bay(h,w): return np.tile(BAYER,(h//4+1,w//4+1))[:h,:w]
# ---------- ruído ----------
def ruido(w,h,dx,dy=None,seed=0,ciclo=False):
    dy=dy or dx;r=np.random.RandomState(abs(int(seed)));nx=int(math.ceil(w/dx));ny=int(h/dy)+3
    g=r.rand(ny,nx+(0 if ciclo else 2))
    x=np.arange(w)*(nx/w if ciclo else 1/dx);y=np.arange(h)/dy
    i=x.astype(int);j=y.astype(int);u=x-i;v=y-j;u=u*u*(3-2*u);v=(v*v*(3-2*v))[:,None];n=g.shape[1]
    a=g[j][:,i%n]*(1-u)+g[j][:,(i+1)%n]*u;b=g[j+1][:,i%n]*(1-u)+g[j+1][:,(i+1)%n]*u
    return a*(1-v)+b*v
def fbm(w,h,dx,dy=None,seed=0,oit=4,ciclo=False,g=.5):
    dy=dy or dx;s=0;a=1;t=0
    for o in range(oit):
        s=s+a*ruido(w,h,max(1.5,dx/2**o),max(1.5,dy/2**o),seed+o*17,ciclo);t+=a;a*=g
    return s/t
def linha(w,d,seed,oit=4,ciclo=False,g=.5):
    s=0;a=1;t=0
    for o in range(oit): s=s+a*ruido(w,2,max(1.5,d/2**o),9,seed+o*31,ciclo)[0];t+=a;a*=g
    return s/t
# ---------- cor ----------
def tinta(t,p,pont=.5,mask=None):
    """valor 0..1 vira cor da paleta; pont é a largura do pontilhado entre dois tons (0 = corte seco)"""
    h,w=t.shape;n=len(p);v=np.clip(t,0,.9999)*n;i=v+(bay(h,w)-.5)*pont;i=np.clip(np.floor(i),0,n-1).astype(int)
    o=np.empty((h,w,4),np.uint8);o[...,:3]=p[i];o[...,3]=255 if mask is None else np.where(mask,255,0);return o
def limpa(i,r=3):
    """junta pixels soltos em manchas (maioria na vizinhança)"""
    return nd.median_filter(i,size=r,mode='nearest')
def nevoa(a,cor,f):
    """afasta: puxa a cor para a do ar. f fixo ou por linha"""
    c=pal(cor)[0].astype(float);o=a.copy();f=np.asarray(f,float)
    if f.ndim==1:f=f[:,None,None]
    o[...,:3]=(a[...,:3]*(1-f)+c*f).round();return o
def troca(a,p,ini=0,fim=1):
    """repinta pela luminosidade numa paleta (mantém o desenho, muda a luz)"""
    l=(a[...,:3]*[.3,.59,.11]).sum(-1)/255;m=a[...,3]>0
    if m.any():
        lo,hi=np.percentile(l[m],[1,99]);l=(l-lo)/max(.01,hi-lo)
    o=a.copy();o[...,:3]=p[np.clip((ini+(fim-ini)*np.clip(l,0,.999))*len(p),0,len(p)-1).astype(int)];return o
def escuro(a,k): o=a.copy();o[...,:3]=(a[...,:3]*k).astype(np.uint8);return o
# ---------- montagem ----------
def cola(dst,src,x,y,ciclo=False,atras=False):
    x=int(round(x));y=int(round(y));h,w=src.shape[:2];H,W=dst.shape[:2]
    if ciclo:
        x%=W
        if x+w>W: cola(dst,src,x-W,y,False,atras)
    x0=max(0,-x);y0=max(0,-y);x1=min(w,W-x);y1=min(h,H-y)
    if x1<=x0 or y1<=y0:return
    s=src[y0:y1,x0:x1];d=dst[y+y0:y+y1,x+x0:x+x1]
    m=s[...,3]>127
    if atras:m&=d[...,3]==0
    d[m]=s[m];d[m,3]=255
def base(dst,src,cx,by,ciclo=False,atras=False): cola(dst,src,cx-src.shape[1]//2,by-src.shape[0],ciclo,atras)
def vira(a): return a[:,::-1]
def recorta(a):
    ys,xs=np.where(a[...,3]>127);return a[ys.min():ys.max()+1,xs.min():xs.max()+1]
def contorna(a,cor,embaixo=True):
    """contorno escuro por fora, 1 px"""
    m=a[...,3]>127;m2=np.pad(m,1);k=np.zeros_like(m2);k[1:]|=m2[:-1];k[:-1]|=m2[1:];k[:,1:]|=m2[:,:-1];k[:,:-1]|=m2[:,1:]
    o=np.pad(a,((1,1),(1,1),(0,0)));b=k&~m2;o[b,:3]=pal(cor)[0];o[b,3]=255;return o
def encurta(a,y0,y1):
    """tira as linhas y0..y1 (miolo de parede ou de coluna): o prédio alto cabe inteiro acima do horizonte"""
    return np.concatenate([a[:y0],a[y1:]],0)
def sombra(chao,cx,y,rx,ry,k=.62):
    """sombra de contato no chão, com a borda pontilhada"""
    H,W=chao.shape[:2];y0,y1=max(0,int(y-ry-1)),min(H,int(y+ry+2));x0,x1=max(0,int(cx-rx-1)),min(W,int(cx+rx+2))
    if y1<=y0 or x1<=x0:return
    yy,xx=np.mgrid[y0:y1,x0:x1];d=((xx-cx)/rx)**2+((yy-y)/ry)**2
    m=(d<.62)|((d<1)&((xx+yy)%2==0));r=chao[y0:y1,x0:x1];m&=r[...,3]>0;r[m,:3]=(r[m,:3]*k).astype(np.uint8)
# ---------- atlas do jogo ----------
_A=None
def atlas():
    global _A
    if _A is None:
        t=open(fonte('editor-atlas.js'),encoding='utf8').read()
        k=json.JSONDecoder().raw_decode(t[t.index('{'):])[0];Image.MAX_IMAGE_PIXELS=None
        import base64,io
        im=Image.open(io.BytesIO(base64.b64decode(re.search(r'data:image/\w+;base64,([A-Za-z0-9+/=]+)',t).group(1)))).convert('RGBA');_A=(np.array(im),k)
    return _A
def peca(k):
    """peça do atlas do jogo; a quinta medida diz quantos pixels da folha há por pixel do mapa antigo (sem ela a peça saía cortada)"""
    a,K=atlas();x,y,w,h=K[k][:4];d=K[k][4] if len(K[k])>4 else 1;o=a[y:y+h*d,x:x+w*d].copy();o[...,3]=np.where(o[...,3]>140,255,0);return recorta(o)
def folha(arq,nome):
    """folha de um arquivo *-arte.js"""
    import base64,io
    t=open(fonte(arq),encoding='utf8').read();m=re.search(r'"?'+nome+r'"?:\s*"data:image/\w+;base64,([A-Za-z0-9+/=]+)"',t)
    return np.array(Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA'))
# ---------- céu ----------
def ceu(w,h,cores,seed=1,faixas=.10,pont=.55,curva=1.0):
    """degraus de cor com nuvens finas esticadas, como céu de 16 bits; cores de cima para baixo. Repete na largura."""
    p=pal(cores);y=(np.arange(h)/h)**curva;t=np.repeat(y[:,None],w,1)
    n=fbm(w,h,150,11,seed,3,True)-.5;t=t+n*faixas*2
    return tinta(t,p,pont)
def cumulo(w,h,seed,p,luz=(-.45,-.8),n=26,chato=.62,teto=1.0):
    """nuvem gorda: bolas com luz de um lado, base reta e escura. p do escuro para o claro.
       teto < 1 abaixa as bolas: sem isso, nuvem baixa e comprida fica com o topo todo na mesma linha"""
    r=random.Random(seed);T=np.full((h,w),-1.0);yy,xx=np.mgrid[0:h,0:w].astype(float);nz=(fbm(w,h,9,7,seed,2)-.5)
    B=[]
    for i in range(n):
        u=r.random();env=math.sin(math.pi*min(.98,max(.02,u)))**.7*(.75+.5*math.sin(u*7+seed))
        rr=h*(.10+.17*r.random())*(.55+env*.7);cx=rr+u*(w-2*rr);alt=r.random()**.8*env*(h*.74)*teto
        B.append((max(rr*1.12+1,h-rr*.7-alt),cx,rr))
    B.sort()
    for cy,cx,rr in B:
        dx=(xx-cx)/(rr*1.18);dy=(yy-cy)/rr;d=dx*dx+dy*dy+nz*.5;m=d<1
        z=np.sqrt(np.clip(1-d,0,1));l=.42+.40*(dx*luz[0]+dy*luz[1])+.16*z+.22*(1-cy/h)-.05
        T=np.where(m,l,T)
    corte=yy>h-3-3*ruido(w,1,14,1,seed+3)[0];T[corte&(yy>h-2)]=-1
    m=T>=0;pe=np.clip((yy-h*chato)/(h*(1-chato)),0,1);T=np.where(m,T-pe*.34,T)
    i=limpa(np.clip((np.clip(T,0,.999)+(bay(h,w)-.5)*.05)*len(p),0,len(p)-1).astype(int));o=vazio(w,h);o[m,:3]=p[i[m]];o[m,3]=255
    return o
# ---------- montanhas ----------
def serra(w,h,seed,p,alt=.8,esc=150,fundo=140,neve=None,neve_em=.62,luz=(-.75,.55),aresta=1.0,pe=None,inclina=.30):
    """relevo de verdade visto de lado: campo de alturas com cristas, luz por face, sem degradê. p do escuro ao claro.
       neve: paleta própria acima de neve_em. Repete na largura."""
    D=fundo;H=0;a=1;tt=0;esc=esc*1.25
    for o in range(5):
        e=max(3,esc/2**o);n=ruido(w,D,e,e*1.5,seed+o*13,True);H=H+a*(1-np.abs(2*n-1))**(1.25 if o<2 else 1);tt+=a;a*=.5*aresta
    H/=tt;z=np.arange(D)/D;env=np.sin(np.pi*np.clip(.12+.88*z,0,1))**.8;big=.45+.75*ruido(w,D,esc*2.3,esc*2,seed+99,True)
    H=np.clip(H*1.25-.2,0,1)*env[:,None]*big;A=h*alt*1.28
    gx=np.roll(H,-1,1)-np.roll(H,1,1);gz=np.gradient(H,axis=0)*2
    s=.5+gx*-luz[0]*A*.17-gz*luz[1]*A*.03+(fbm(w,D,26,60,seed+71,2,True)-.5)*.35
    s=np.clip(s,0,1);out=vazio(w,h);yy=np.arange(h)[:,None];cam=np.full((h,w),-1);nv=np.zeros((h,w),bool)
    for k in range(D-1,-1,-1):
        top=h-(H[k]*A+k*inclina);m=yy>=top;q=s[k]*.92+.05
        cam=np.where(m,(np.clip(q,0,.999)*100).astype(int),cam)
        if neve is not None:
            nn=ruido(w,1,7,1,seed+k//3)[0]*.10;nv=np.where(m,H[k]+nn-.05*(s[k]<.45)>neve_em*H.max(),nv)
    m=cam>=0;cam=limpa(np.where(m,cam,0),3);i=np.clip(cam*len(p)//100,0,len(p)-1);out[m,:3]=p[i[m]]
    if neve is not None:
        nv=nd.median_filter(nv,3);j=np.clip(cam*len(neve)//100,0,len(neve)-1);k=m&nv;out[k,:3]=neve[j[k]]
    out[m,3]=255
    if pe is not None: # névoa no pé: desmancha em pontilhado até a cor do ar
        c=pal(pe[0])[0];f=np.clip((np.arange(h)/h-pe[1])/(1-pe[1]),0,1);t=np.repeat(f[:,None],w,1)+(fbm(w,h,60,8,seed+5,2,True)-.5)*.5
        orig=out.copy();q=np.clip(np.floor((t+(bay(h,w)-.5)*.2)*5)/5,0,1)[...,None];out[...,:3]=np.where(m[...,None],(orig[...,:3]*(1-q)+c*q),0).astype(np.uint8)
    return out
# ---------- rocha ----------
def rocha(mask,seed,p,tam=20,ach=.72,luz=(-.6,-.75),contorno=True,liso=.0,volume=.5,musgo=None,mist=.55,desce=.22):
    """rocha empilhada dentro de uma silhueta: cada pedra tem face clara, face escura e fresta. p do escuro ao claro"""
    H,W=mask.shape;r=np.random.RandomState(seed);pts=[];y=-tam
    while y<H+tam:
        s=tam*ach;x=-tam+r.rand()*tam
        while x<W+tam: pts.append((x+(r.rand()-.5)*tam*.8,y+(r.rand()-.5)*s*.8,.65+.7*r.rand()));x+=tam*(.6+.9*r.rand())
        y+=s*(.75+.4*r.rand())
    P=np.array(pts);yy,xx=np.mgrid[0:H,0:W].astype(float)
    wx=(fbm(W,H,14,14,seed+7,2)-.5)*tam*.5;wy=(fbm(W,H,14,14,seed+8,2)-.5)*tam*.4
    q=np.stack([(xx+wx).ravel(),((yy+wy)/ach).ravel()],1);d,i=cKDTree(P[:,:2]/[1,ach]).query(q,k=5)
    d=d-(P[i,2]-1)*tam*mist;o5=np.argsort(d,1)[:,:2];d=np.take_along_axis(d,o5,1);i=np.take_along_axis(i,o5,1)
    d=d.reshape(H,W,2);i=i.reshape(H,W,2);c=P[i[...,0]];g=c[...,2];dx=(xx+wx-c[...,0])/tam/g;dy=(yy+wy-c[...,1])/(tam*ach)/g;f=(d[...,1]-d[...,0])
    tom=r.rand(len(P))[i[...,0]]
    dist=nd.distance_transform_edt(np.pad(mask,1))[1:-1,1:-1];gm=nd.gaussian_filter(np.pad(mask,8,mode='edge').astype(float),tam*.9)[8:-8,8:-8];gy,gx=np.gradient(gm)
    vol=np.clip(-(gx*luz[0]+gy*luz[1])*tam*1.6,-1,1)
    t=.40+.55*(dx*luz[0]+dy*luz[1])+(tom-.5)*.26+volume*vol*.55+(fbm(W,H,6,5,seed+3,2)-.5)*.30+(fbm(W,H,110,80,seed+13,2)-.5)*.75-desce*(yy/H-.35)
    t=np.where((f<2.1)&(dy<0)&(t>.35),t+.12,t)
    k=limpa(np.clip(t*(len(p)-1)+1,1,len(p)-1).astype(int));k=np.where(f<1.15,np.where((tom>.35)|(f<.6),0,1),k)
    o=vazio(W,H);o[mask,:3]=p[k[mask]];o[mask,3]=255
    if musgo is not None:
        topo=mask&~np.roll(mask,1,0);topo[0]=False;prof=(2+7*ruido(W,1,9,1,seed+41)[0]).astype(int);liga=ruido(W,1,46,1,seed+42)[0]>.32
        ys,xs=np.where(topo)
        for a,b in zip(ys,xs):
            if liga[b]:
                for n in range(prof[b]):
                    if a+n<H and mask[a+n,b]:o[a+n,b,:3]=musgo[max(0,len(musgo)-1-n*len(musgo)//max(1,prof[b]))]
    if contorno:
        b=mask&(dist<=1.0);b[-1]=False;o[b,:3]=p[0]
    return o
def silhueta(w,h,fn,seed,rug=6,d=22):
    """máscara de baixo para cima: fn(u) dá a altura (0..1) na posição u (0..1), quebrada por ruído"""
    u=np.arange(w)/(w-1);a=np.array([fn(x) for x in u])*h+(linha(w,d,seed,3,False,.6)-.5)*2*rug;yy=np.arange(h)[:,None];return yy>=h-a
# ---------- mato ----------
def capim(w,h,seed,p,dens=1.0,alt=(4,12),curva=.5,tufo=22):
    """fileira de folhas de capim com base em h-1. Repete na largura. p do escuro ao claro"""
    r=random.Random(seed);o=vazio(w,h);d=linha(w,tufo,seed,2,True,.5);n=int(w*dens);L=[]
    for _ in range(n):
        x=r.randrange(w);k=max(0,(d[x]-.28)*1.7)
        if r.random()>k*1.25:continue
        L.append((r.random(),x,alt[0]+(alt[1]-alt[0])*r.random()*min(1.2,k*1.2)))
    L.sort()
    for z,x,a in L:
        a=int(min(h-1,a));s=(r.random()-.5)*2*curva
        for j in range(a):
            t=j/max(1,a);xx=int(round(x+s*t*t*a*.8));c=min(len(p)-1,int((.15+.55*t+.35*z)*(len(p)-1)+.5));o[h-1-j,xx%w,:3]=p[c];o[h-1-j,xx%w,3]=255
            if t<.4 and a>6:o[h-1-j,(xx+1)%w,:3]=p[max(0,c-1)];o[h-1-j,(xx+1)%w,3]=255
    return o
# ---------- tronco ----------
def tubo(o,pts,p,seed=0,luz=-.35,casca=.5,contorno=True,fios=6):
    """galho ou tronco: pts=[(x,y,raio)...]; casca em fios ao longo do comprimento. p do escuro ao claro"""
    H,W=o.shape[:2];P=[]
    for (x0,y0,r0),(x1,y1,r1) in zip(pts,pts[1:]):
        n=max(2,int(math.hypot(x1-x0,y1-y0)))
        for i in range(n):
            t=i/n;P.append((x0+(x1-x0)*t,y0+(y1-y0)*t,r0+(r1-r0)*t))
    P=np.array(P)
    # suaviza a linha do meio
    for c in range(3):
        k=min(len(P)//2*2-1,9)
        if k>=3:
            q=np.pad(P[:,c],k//2,mode='edge');P[:,c]=np.convolve(q,np.ones(k)/k,'valid')
    R=P[:,2].max()+3;x0,x1=max(0,int(P[:,0].min()-R)),min(W,int(P[:,0].max()+R)+1);y0,y1=max(0,int(P[:,1].min()-R)),min(H,int(P[:,1].max()+R)+1)
    if x1<=x0 or y1<=y0:return
    yy,xx=np.mgrid[y0:y1,x0:x1];d,i=cKDTree(P[:,:2]).query(np.stack([xx.ravel(),yy.ravel()],1));d=d.reshape(xx.shape);i=i.reshape(xx.shape)
    T=np.gradient(P[:,:2],axis=0);T/=np.maximum(.001,np.hypot(T[:,0],T[:,1]))[:,None]
    lado=(xx-P[i,0])*-T[i,1]+(yy-P[i,1])*T[i,0];rr=np.maximum(.6,P[i,2])
    # casca: fios compridos que seguem o galho; a coordenada em volta do tronco abre nas beiras
    volta=np.arcsin(np.clip(lado/rr,-1,1))*rr/2.1+60;ao=i*1.0;onda=np.sin(i/17+seed)*1.4
    G=np.random.RandomState(abs(int(seed))+5).rand(int(len(P)/6)+12,400)
    f1=nd.map_coordinates(G,[ao/24,(volta+onda)*.55+7],order=1,mode='wrap');f2=nd.map_coordinates(G[::-1],[ao/9,(volta+onda)*1.1+31],order=1,mode='wrap');g=f1*.62+f2*.38
    ux=(xx-P[i,0])/rr;uy=(yy-P[i,1])/rr;l=.46+.40*(ux*luz*2.0+uy*-.35)+(g-.5)*casca*1.5*np.minimum(1,rr/3)
    if R>9:l=np.where(np.abs(f1-.5)<.035,l-.16,l) # frestas da casca
    k=np.clip(l*len(p),0,len(p)-1).astype(int);m=d<=rr
    b=m&(d>rr-1.0)
    if contorno:k=np.where(b&((ux*luz<0)|(rr>2.2)),0,k)
    s=o[y0:y1,x0:x1];s[m,:3]=p[k[m]];s[m,3]=255
def galhos(o,x,y,ang,comp,raio,p,seed,prof=4,abre=.55,cai=.0,r=None):
    """árvore seca: ramifica com ângulo quebrado"""
    r=r or random.Random(seed);pts=[(x,y,raio)];n=4;a=ang
    for i in range(1,n+1):
        a+=(r.random()-.5)*.5+cai*.1;x+=math.cos(a)*comp/n;y+=math.sin(a)*comp/n;pts.append((x,y,max(.6,raio*(1-.42*i/n))))
    tubo(o,pts,p,seed+int(x),fios=4)
    if prof>0:
        for k in range(2+(r.random()<.35)):
            j=pts[r.choice([2,3,4])] if k else pts[-1];galhos(o,j[0],j[1],a+(abre*(1 if k%2 else -1))*(.6+.7*r.random()),comp*(.62+.2*r.random()),max(.6,j[2]*.72),p,seed+k*7+prof,prof-1,abre,cai,r)
# ---------- copa ----------
def folhagem(o,cx,cy,rx,ry,p,seed,luz=(-.5,-.85),dens=1.0,folha=3,base_t=.0):
    """tufo de folhas: miolo escuro, folhinhas claras do lado da luz"""
    H,W=o.shape[:2];x0,x1=max(0,int(cx-rx-4)),min(W,int(cx+rx+5));y0,y1=max(0,int(cy-ry-4)),min(H,int(cy+ry+5))
    if x1<=x0 or y1<=y0:return
    yy,xx=np.mgrid[y0:y1,x0:x1].astype(float);nz=fbm(x1-x0,y1-y0,7,5,seed,2)-.5;dx=(xx-cx)/rx;dy=(yy-cy)/ry;d=dx*dx+dy*dy+nz*.9
    m=d<1;k=np.clip((.18+base_t+.20*(dx*luz[0]+dy*luz[1])+nz*.35)*len(p),0,len(p)-1).astype(int);s=o[y0:y1,x0:x1];s[m,:3]=p[k[m]];s[m,3]=255
    r=random.Random(seed);n=int(rx*ry*.42*dens/(folha/3));F=[]
    for _ in range(n):
        a=r.random()*6.283;q=r.random()**.5*1.02;F.append((math.sin(a)*q,math.cos(a)*q))
    F.sort(key=lambda f:f[0]*-1)
    for v,u in F:
        t=.40+base_t+.42*(u*luz[0]+v*luz[1])+(r.random()-.5)*.30
        if t<.16:continue
        c=int(min(len(p)-1,max(0,t*len(p))));X=int(cx+u*rx);Y=int(cy+v*ry);g=1 if r.random()<.5 else -1
        for i in range(folha+(r.random()<.4)):
            for j in range(2 if 0<i<folha-1 else 1):
                a=X+g*i;b=Y+i//2+j
                if 0<=a<W and 0<=b<H:o[b,a,:3]=p[max(0,c-j)];o[b,a,3]=255
# ---------- chão ----------
def lajes(w,h,tam,p,seed,persp=(.55,1.0),ach=.56,irreg=.75,junta=1.0,gasto=.28,var=1.5):
    """calçamento irregular em perspectiva: pedras menores no fundo. p do escuro ao claro (0 = junta)"""
    r=np.random.RandomState(seed);pts=[];y=-tam
    while y<h+tam:
        s=tam*(persp[0]+(persp[1]-persp[0])*max(0,min(1,y/h)));x=-tam*r.rand()*2
        while x<w+tam: pts.append((x+(r.rand()-.5)*s*irreg,y+(r.rand()-.5)*s*ach*irreg*.9));x+=s*(.7+.75*r.rand())
        y+=s*ach*.95
    P=np.array(pts);yy,xx=np.mgrid[0:h,0:w].astype(float);wx=(ruido(w,h,9,7,seed+4)-.5)*3
    d,i=cKDTree(P/[1,ach]).query(np.stack([(xx+wx).ravel(),(yy/ach).ravel()],1),k=2);d=d.reshape(h,w,2);i=i.reshape(h,w,2)[...,0]
    c=P[i];dy=(yy-c[...,1])/(tam*ach);dx=(xx-c[...,0])/tam;f=d[...,1]-d[...,0];tom=(r.rand(len(P))[i]-.5)*2*var
    n=len(p);k=n*.52+tom+(ruido(w,h,5,3,seed+9)-.5)*1.3+(ruido(w,h,60,24,seed+10)-.5)*2.4
    k=np.where((f<junta*3.2)&(dy<-.12),k+1.3,k);k=np.where((f<junta*3.0)&(dy>.12),k-1.1,k);k=np.where(ruido(w,h,8,4,seed+12)<gasto*.8,k-1,k)
    k=np.where(f<junta*1.35,np.where(ruido(w,h,4,4,seed+2)<.2,2,0.4),np.maximum(1,k));return np.clip(k,0,n-1).astype(int)
def terra(w,h,p,seed,pedrinha=1.0):
    n=len(p);k=n*.5+(fbm(w,h,34,13,seed,3)-.5)*4.6+(ruido(w,h,7,3,seed+3)-.5)*1.6;k=limpa(np.clip(k,1,n-2).astype(int));r=random.Random(seed)
    for _ in range(int(w*h*.006*pedrinha)):
        x=r.randrange(2,w-6);y=r.randrange(2,h-3);s=1+int(2.4*r.random()*(.5+y/h));c=k[y,x]
        k[y,x:x+s+1]=min(n-1,c+2);k[y+1,x:x+s+2]=max(0,c-2)
        if r.random()<.3 and s>1:k[y-1,x+1:x+s]=min(n-1,c+3)
    return k
def relva(w,h,p,seed,tufos=1.0):
    """grama vista de cima e de lado: manchas mais tufos de três folhas, maiores na frente"""
    n=len(p);k=n*.34+(fbm(w,h,46,13,seed,3)-.5)*4.0;k=limpa(np.clip(k,1,n-3).astype(int),5);r=random.Random(seed);viva=fbm(w,h,60,18,seed+6,2)
    for y in range(h):
        g=.6+.9*y/h
        for _ in range(int(w*.075*tufos/g)):
            x=r.randrange(1,w-6);q=viva[y,x]
            if r.random()>(q-.3)*2.6:continue
            a=int(1+3.2*g*r.random());c=min(n-1,k[y,x]+1+int(r.random()*1.3+max(0,q-.5)*4))
            for dx,s,q in ((0,0,a),(1,1,a-1),(-1,-1,a-1)):
                for j in range(max(1,q)):
                    X=x+dx+(s if j>q*.6 else 0)
                    if 0<=y-j and 0<=X<w:k[y-j,X]=min(n-1,c+(j>=q-1)-(dx==1))
            k[y,x-1:x+2]=np.maximum(0,k[y,x-1:x+2]-1) if y+1>=h else k[y,x-1:x+2]
            if y+1<h:k[y+1,x-1:x+2]=np.maximum(0,k[y+1,x-1:x+2]-1)
    return k
def chao(w,h,seed,p_caminho,p_mato,tipo='lajes',tam=17,centro=78,meia=44,solta=16,abertura=None,abaixo=None,escuro_topo=0,mistura=None,poucas=.0,tufos=1.0,fixa=(),**kw):
    """faixa de chão: mato em cima e embaixo, caminho no meio com borda quebrada. Devolve RGBA e a máscara do caminho.
       abertura: [(x,meia largura,até y)] trechos em que o caminho sobe até o fundo (entrada, escada)
       mistura: paleta de terra batida que aparece entre as lajes
       fixa: [(x0,x1,centro,meia)] trechos em que o caminho tem linha e largura certas (a passagem para o trecho vizinho)"""
    k1=lajes(w,h,tam,p_caminho,seed+1,**kw) if tipo=='lajes' else terra(w,h,p_caminho,seed+1);k2=relva(w,h,p_mato,seed+2,tufos)
    yy,xx=np.mgrid[0:h,0:w].astype(float);c=centro+(linha(w,190,seed+5,3,False,.5)-.5)*46;m=meia+(linha(w,120,seed+6,3,False,.5)-.5)*34
    livre=np.zeros(w)
    for x0,x1,ce,me in fixa:
        x=np.arange(w);u=np.clip(1-np.maximum(x0-x,x-x1)/150,0,1);u=u*u*(3-2*u);c=c*(1-u)+ce*u;m=m*(1-u)+me*u;livre=np.maximum(livre,u)
    b=(fbm(w,h,26,13,seed+7,4,g=.62)-.5)*2*solta;d=np.abs(yy-c)-m
    for (ax,al,ay) in (abertura or []):
        d=np.where(yy<ay,np.minimum(d,np.abs(xx-ax)-al*(1+.4*yy/max(1,ay))),d)
    d=d+b;cam=d<0
    if poucas: # ilhas de mato no meio
        cam&=~(fbm(w,h,40,15,seed+8,3)>1-poucas*(1-livre))
    cam=nd.median_filter(cam,3);o=vazio(w,h);o[...,3]=255;k=np.where(cam,k1,k2)
    if mistura is not None:
        z=cam&(fbm(w,h,70,24,seed+31,3)+np.clip(-d/200,-.1,.1)*-1>.54);k3=terra(w,h,mistura,seed+33)
    # luz e sombra na borda: o mato de cima faz sombra no caminho; o de baixo sobe em folhas claras
    s1=cam&(~np.roll(cam,1,0)|~np.roll(cam,2,0)|~np.roll(cam,3,0));s1[:3]=False;lb=~cam&np.roll(cam,-1,0);lc=~cam&np.roll(cam,1,0)
    k=np.where(s1,np.maximum(0,k-2),k);k=np.where(lb,np.maximum(0,k-1),k);k=np.where(lc,np.minimum(len(p_mato)-1,k+3),k)
    o[...,:3]=np.where(cam[...,None],p_caminho[np.clip(k,0,len(p_caminho)-1)],p_mato[np.clip(k,0,len(p_mato)-1)])
    if mistura is not None:o[z,:3]=mistura[np.clip(k3,0,len(mistura)-1)][z]
    r=random.Random(seed+9);ys,xs=np.where(lc)
    for y,x in zip(ys,xs):
        if r.random()<.45:
            a=1+int(r.random()*(2+3*y/h))
            for j in range(a):
                X=x+(j>a*.6)*r.choice([-1,1])
                if y-j>=0 and 0<=X<w:o[y-j,X,:3]=p_mato[min(len(p_mato)-1,len(p_mato)-4+j)]
    return o,cam
def corte(o,y0,p_terra,cor_fim,seed,pedra=None):
    """embaixo do chão: borda de terra com pedras que some no escuro (só aparece em tela em pé)"""
    h,w=o.shape[:2];e=y0+(linha(w,40,seed,3,False,.6)-.5)*9;yy=np.arange(h)[:,None];m=yy>=e
    r=rocha(np.ones((h,w),bool),seed+2,p_terra,15,.7,contorno=False,volume=0);f=np.clip((yy-e-6)/(h-y0-10),0,1)**1.3+(bay(h,w)-.5)*.16;q=(np.floor(np.clip(f,0,.999)*6)/6)[...,None]
    r[...,:3]=(r[...,:3]*(1-q)+pal(cor_fim)[0]*q);o[m]=r[m];s=(yy>=e)&(yy<e+2);o[s,:3]=(o[s,:3]*.45).astype(np.uint8);return o
def grava(o,arq): pil(o).save(arq)
