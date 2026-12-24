# O covil: basalto em tubos, quedas de lava e chão de cinza do mesmo gerador da sala do Dragão Ancião (arte/lateral/caldeira.py), em tom de noite.
import sys,os,io,re,base64
from lugar import LATERAL as L,ARTE,TMP
sys.path.insert(0,L);_d=os.getcwd();os.chdir(L)
from caldeira import *
import caldeira as K
os.chdir(_d)
import numpy as np
def ar_(a,cor,f):o=a.copy().astype(float);o[...,:3]=o[...,:3]*(1-f)+np.array(cor)*f;return o.astype(np.uint8)
def poe(c,a,x,y):
    H,W=c.shape[:2];h,w=a.shape[:2];x0,y0=max(0,x),max(0,y);x1,y1=min(W,x+w),min(H,y+h)
    if x1>x0 and y1>y0:q=a[y0-y:y1-y,x0-x:x1-x];m=q[...,3]>127;c[y0:y1,x0:x1][m]=q[...,:3][m]
def _lava():
    import glob
    # os quadros da queda de lava moram na folha da Caldeira que já está no jogo
    t=open(os.path.join(ARTE,'..','lateral-arte-caldeira.js'),encoding='utf8').read();f=io.BytesIO(max((base64.b64decode(b) for b in re.findall(r'data:image/webp;base64,([A-Za-z0-9+/=]+)',t)),key=lambda b:np.prod(Image.open(io.BytesIO(b)).size)))
    a=np.asarray(Image.open(f).convert('RGBA')).copy();return [recorta(a[0:156,x:x+44].copy()) for x in(488,538,589)]
def covil(W,H,hz,brasa,semente=3,lava=()):
    """hz = linha do horizonte; brasa = (x, y) do clarão"""
    c=np.zeros((H,W,3),np.uint8);yy,xx=np.mgrid[0:H,0:W].astype(float);d=np.hypot((xx-brasa[0])/1.25,yy-brasa[1]);n=fbm(W,H,90,50,semente,4)
    t=np.clip(1-d/330,0,1)**1.5+(n-.5)*.26;p=pal('0a0a16 100e1e 1b1226 2e1628 4a1a24 6e2420 98381c c45a20');c[:]=p[limpa(np.clip(np.floor(np.clip(t,0,.999)*len(p)+(bay(H,W)-.5)*.55),0,len(p)-1).astype(int))]
    luz=lambda x:max(0.,1-abs(x-brasa[0])/300.)
    # três planos de colunas: longe no clarão, meio na penumbra, perto quase preto
    a=orgao(W+40,hz,semente+1,ar(BAS,'5a2226',.42),(9,17),lambda u:.16+.34*abs(math.sin(u*5.1+semente))*(.35+.65*(1-luz(u*W))),quente=AR);poe(c,ar_(a,(52,20,34),.38),-20,0)
    for x,w,h in lava:
        q=_lava()[int(x)%3];k=np.array(Image.fromarray(q).resize((w,q.shape[0]),Image.NEAREST)) if w<q.shape[1]*.6 else q;n_=k.shape[0];y=hz-n_
        poe(c,k,x,y)
        while y>hz-h:y-=n_-26;poe(c,k[:n_-14],x,y)
        g=np.exp(-((xx-x-w/2)/34)**2)*np.exp(-np.clip(hz-h-yy,0,None)/20)*(yy<hz);k=(g[...,None]*(bay(H,W)[...,None]*.5+.6)*.42);c[:]=(c*(1-k)+np.array([200,74,26])*k).astype(np.uint8)
    a=orgao(W+60,int(hz*.86),semente+4,ar(BAS,'1c1230',.50),(14,27),lambda u:.05+.95*np.clip(luz(u*W)*1.25-.05,0,1)**.8+.06*math.sin(u*31),quente=AR);poe(c,ar_(a,(20,14,34),.42),-30,int(hz*.16))
    a=orgao(W+60,int(hz*.62),semente+8,ar(BAS,'0c0a18',.45),(16,30),pe=lambda u:.30+.46*abs(math.sin(u*7.3+1))*(1-.55*luz(u*W)),quente='7a2c1c');poe(c,ar_(a,(10,9,20),.55),-30,-6)
    # chão de cinza com placas rachadas, claro no clarão e escuro nas pontas
    h=H-hz;yy2=np.arange(h)[:,None]/h
    P,i,f,dx,dy=celulas_do_piso(W,h,semente+11,74,.45,.95,.30,.95) if False else (None,)*5
    z=fbm(W,h,60,16,semente+12,5)*9+fbm(W,h,14,4,semente+13,3)*3;pp,ii,ff=celulas(W,h,semente+14,58,.34,.5);z=z-4.2*np.exp(-(ff/1.6)**2);gy,gx=np.gradient(z);t=.30+gx*.12-gy*.16+(fbm(W,h,120,40,semente+15,3)-.5)*.34-.12*yy2;gl=np.exp(-((np.arange(W)[None]-brasa[0])/210.)**2)*np.exp(-yy2*2.0);t=t+gl*.22
    p=pal('0b0a12 14121c 201c28 2f2934 433a42 5c4e50 7c6a62 9c8876');k=limpa(np.clip(np.floor(np.clip(t,0,.999)*len(p)+(bay(h,W)-.5)*.22),0,len(p)-1).astype(int));k=np.where(ff<.9,np.minimum(k,1),k);g=p[k].astype(float);w=(gl*(.35+.8*bay(h,W)))[...,None]*.55;g=g*(1-w)+g*np.array([1.7,.80,.45])*w;c[hz:]=np.clip(g,0,255).astype(np.uint8)
    # a beira do chão com pedras soltas, para o fundo não acabar em linha reta
    r=random.Random(semente)
    for q in range(int(W/26)):x=r.randrange(-10,W);w=r.randrange(16,46);poe(c,ar_(pedregulho(w,int(w*r.uniform(.35,.55))+3,semente+q*3,ar(BAS,'241820',.45),None,max(7,w*.4),3.4),(26,16,26),.35-.25*luz(x)),x,hz-int(w*.34)+r.randrange(0,5))
    return c
def ouro(w,h,seed):
    """monte de moedas com luz contínua: moeda por moeda, a de cima tapa a de baixo"""
    r=np.random.RandomState(seed);H=h+int(h*.35)+3;o=vazio(w,H);u=np.linspace(-1,1,w);topo=(H-4)*(1-np.clip(1-np.abs(u)**1.7,0,1)*(.80+.20*np.sin(u*5+seed))*(.9+.2*linha(w,18,seed,3)));p=OURO;L=[]
    for _ in range(int(w*h/3.6)):
        x=r.randint(2,w-3);b=H-3-(abs(u[x])**3)*2;y=topo[x]+(b-topo[x])*r.rand()**.8
        if y<b:L.append((y,x,r.rand()))
    for _ in range(max(6,w//9)):x=2+int((w-5)*(r.rand()**2.2 if r.rand()<.5 else 1-r.rand()**2.2));L.append((H-3-r.rand()*3,x,r.rand()))
    for y,x,z in sorted(L):
        y=int(y);d=(topo[min(w-1,x+5)]-topo[max(0,x-5)])/10.;t=.46-d*.22+(z-.5)*.5-.30*(y-topo[x])/max(6,H-topo[x]);k=int(np.clip(t*7,1,5))+(z>.95);l=1+(z>.35)+(z>.8)
        for j,(e,q) in enumerate(((l-1,1),(l,0),(l,-1),(l-1,-2))):
            for X in range(x-e,x+e+1):
                if 0<=X<w and 0<=y+j<H:o[y+j,X]=[*p[int(np.clip(k+q,0,6))],255]
    return o
def rochedo(w,h,seed,p):
    """pedra de primeiro plano: planos quebrados, topo irregular e pé escuro"""
    b=Barro(w,h+8);r=random.Random(seed)
    for i in range(max(2,w//30)):q=(i+.5+r.uniform(-.3,.3))/max(2,w//30);R=w/max(2,w//30)*r.uniform(.7,1.1);b.bola(w*q,h+8,R,h*r.uniform(.6,1.02),h*.5,k=8,pot=3.2)
    b.beira(seed+1,3.5,9).pedra(seed,max(10,w*.12),9.,1.1,.45,3.);return b.pinta(p,seed,desce=.5,amb=.08,dif=.95)[:h]
if __name__=='__main__':
    c=covil(800,520,414,(470,372),3,((388,10,150),(562,14,190),(640,8,120)));Image.fromarray(c).save(TMP+'/covil.png');Image.fromarray(c).crop((0,120,640,520)).resize((1600,1000),0).save(TMP+'/covil2.png')

