"""O que os chefes das quests têm em comum: esculpir em barro com a luz do jogo, juntar as partes e gravar em sprites-quests.js sem mexer nos outros.
Cada chefe tem o seu script (olho.py, rei_gosma.py, colosso_partido.py, maestro.py, campeao.py, leviata.py, fera.py, tirano.py) e o seu desenho: aqui não há corpo pronto.
Cor em planos limpos, sem pontilhado, como o Minotauro e o Grifo: cada material tem de cinco a oito tons. No olho só existe a piscada."""
import os,sys,json,math,random,fcntl
AQUI=os.path.dirname(os.path.abspath(__file__));LT=os.path.join(AQUI,'lateral');sys.path[:0]=[LT]
os.environ.setdefault('RP_HELL',os.environ.get('RP_HELL',''))
from colosso import *
from cena import uri
DEST=os.path.join(AQUI,'..','sprites-quests.js')
def s_(t,f=0.):return math.sin(6.283*(t+f))
def pinta(b,P,seed=7,cont='08040e',**k):
    """barro em planos limpos, com contorno de 1 px"""
    q=dict(amb=.20,dif=.76,mancha=.03,grao=.0,alcance=14,contorno=False,pont=0,limpo=5,suave=1.1);q.update(k);o=b.pinta(P if isinstance(P,list) else [P],seed,**q);return contorna(o,cont)[1:-1,1:-1] if cont else o
def gira(a,g,cx=None,cy=None):
    """gira a peça em graus em volta do próprio meio, sem criar cor nova; devolve no tamanho que couber"""
    if abs(g)<.6:return a
    o=nd.rotate(a,g,order=0,reshape=True);o[...,3]=np.where(o[...,3]>127,255,0);o[o[...,3]==0]=0;return o
def poe(o,a,x,y):cola(o,a,int(round(x-a.shape[1]/2)),int(round(y-a.shape[0]/2)))
def escurece(a,f,c=(8,4,14)):o=a.copy();m=o[...,3]>0;o[m,:3]=(o[m,:3]*f+np.array(c)*(1-f)).astype(np.uint8);return o
def some(q,f,seed,cores,cx,cy,tinta_=(36,18,64),raio=150.):
    """desfaz em cacos de luz: f de 0 a 1"""
    H,W=q.shape[:2];yy,xx=grade(W,H);n=fbm(W,H,20,20,seed,3);d=np.hypot(xx-cx,yy-cy);z=(n+d/raio)>1.30-f*.72;q=q.copy();q[z]=0;e=nd.binary_dilation(z,iterations=2)&(q[...,3]>0);q[e,:3]=cores;g=(q[...,3]>0)&~e;q[g,:3]=(q[g,:3]*(1-.45*f)+np.array(tinta_)*.45*f).astype(np.uint8);return q
def grava(chave,AN,W,H,CX,PE,olho=None,largura=86,lift=0,ritmo=((.55,7),(.55,7)),ncores=190,folha=None,espelha=False,alto=None):
    """indexa todos os quadros numa paleta só, recorta igual (o centro e o pé não andam) e troca só este chefe no arquivo do jogo"""
    tudo=np.concatenate([np.concatenate(v,1) for v in AN.values()],1);cores=indexa(tudo,ncores);x=0;kit={}
    for k,v in AN.items():
        n=len(v);kit[k]=[cores[:,x+i*W:x+i*W+W] for i in range(n)];x+=n*W
        for a,b in zip(v,kit[k]):b[...,3]=a[...,3]
    m=np.any([a[...,3]>0 for v in kit.values() for a in v],0);l=np.where(m.any(1))[0];c=np.where(m.any(0))[0];X0,X1,Y0,Y1=c[0],c[-1]+1,l[0],l[-1]+1
    q0=kit['idle'][0];al=np.where((q0[...,3]>0).any(1))[0];topo=al[0] if alto is None else PE-alto;out={}
    for k,v in kit.items():out[k]={'n':len(v),'w':int(X1-X0),'h':int(Y1-Y0),'src':uri(np.concatenate([a[Y0:Y1,X0:X1] for a in v],1))}
    d={'w':int(X1-X0),'foot':int(PE-Y0),'ax':int(CX-X0),'height':int(PE-topo),'width':largura,'scale':1,'mirror':bool(espelha),'four':False,'lift':lift,'alto':int(PE-topo),'anims':out,'ritmo':[list(q) for q in ritmo]}
    if olho:d['olho']=[int(olho[0]-CX),int(PE-olho[1]+lift)]
    trava=open('/tmp/sprites-quests.trava','w');fcntl.flock(trava,fcntl.LOCK_EX)                          # dois scripts podem gravar juntos
    t=open(DEST,encoding='utf8').read();K=json.JSONDecoder().raw_decode(t[t.index('{'):])[0];K[chave]=d
    open(DEST,'w',encoding='utf8').write('// Chefes das quests. Gerado por arte/olho.py e pelos scripts que usam arte/chefe_kit.py. Não editar à mão.\nconst questsKit='+json.dumps(K,separators=(',',':'))+';\n')
    print(chave,{k:(v if not isinstance(v,dict) else {a:b['n'] for a,b in v.items()}) for k,v in d.items()},sum(len(v['src']) for v in out.values())//1024,'KB')
    if folha:
        w=int(X1-X0);h=int(Y1-Y0);S=Image.new('RGBA',(w*12,h*len(kit)),(104,92,120,255))
        for j,v in enumerate(kit.values()):
            for i,a in enumerate(v):S.alpha_composite(pil(a[Y0:Y1,X0:X1]),(i*w,j*h))
        S.convert('RGB').save(folha)
def junta2(x,y,a,b,l1,l2):
    """ombro em (x,y), ângulo do braço e do antebraço em graus (0 aponta para a direita, 90 para baixo): devolve cotovelo e punho"""
    a,b=math.radians(a),math.radians(b);cx,cy=x+math.cos(a)*l1,y+math.sin(a)*l1;return (cx,cy),(cx+math.cos(b)*l2,cy+math.sin(b)*l2)
def poligono(o,P,p,t,seed=3,a=1.,d=9,cont='08040e',onde=None):
    """pano ou chapa chata: máscara de contorno suave com o tom dado (número ou matriz), em planos limpos"""
    h,w=o.shape[:2];m=forma(w,h,P,seed,a,d);m=m if onde is None else m&onde;k=np.clip(np.floor(np.clip(t+0*o[...,0].astype(float),0,.999)*len(p)),0,len(p)-1).astype(int);z=vazio(w,h);z[m,:3]=p[limpa(k,3)[m]];z[m,3]=255
    if cont:z=contorna(z,cont)[1:-1,1:-1]
    m=z[...,3]>0;o[m]=z[m];return m
def arco_de_luz(o,cx,cy,R,a0,a1,p,esp=16.):
    """o rastro de um golpe: lua de luz, fio branco por fora e a rampa por dentro. Ângulos em graus; o fim é a ponta mais nova"""
    h,w=o.shape[:2];Y,X=grade(w,h);dx,dy=X-cx,Y-cy;an=np.degrees(np.arctan2(dy,dx));u=(an-a0)%360 if a1>a0 else (a0-an)%360;u=u/abs(a1-a0);r=np.hypot(dx,dy);e=esp*np.clip(u,0,1)**.8*np.clip((1-u)*9,0,1)**.5;m=(u>=0)&(u<=1)&(r<R)&(r>R-e);k=np.clip((r-(R-e))/np.maximum(1,e)*len(p),0,len(p)-1).astype(int);o[m,:3]=p[k[m]];o[m,3]=255
