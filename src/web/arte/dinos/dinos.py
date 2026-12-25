#!/usr/bin/env python3
"""Dinossauros da Ruptura Ativa: raptor, tricerátops, dilofossauro, T-Rex, o filhote (pet) e o ovo.
  python3 arte/dinos/dinos.py [pasta-de-folhas]     grava sprites-dinos.js (dinosKit) e, com a pasta, as folhas para olhar
A arte de partida é o pacote que o dono mandou (Rupterya-Dinossauros). Ela fica fora do repositório: aponte DINOS_ORIGINAL para a pasta arte/ dele.
Cada pose é passada para o pixel do jogo (1 px de arte = 1 px de jogo): paleta única por bicho, cor que ocupa mais do pixel, pé sempre no mesmo lugar.
A caminhada é montada osso a osso (as juntas são as do passos.js do pacote). O tronco só anda em pixels inteiros, para não tremer.
No olho só existe a piscada."""
import os,sys,json,math,base64,io
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
AQUI=os.path.dirname(os.path.abspath(__file__));A=os.environ.get('DINOS_ORIGINAL','/mnt/project-files/rupterya/evento-dinossauros/original/arte')
# altura do bicho parado, em px do jogo; o herói tem de 43 a 45
ALTO=dict(rex=122,raptor=52,trik=58,dilo=56,filhote=26,ovo=28)
_F={}
def fonte(f):
    if f not in _F:_F[f]=np.asarray(Image.open(os.path.join(A,f+'.png')).convert('RGBA')).astype(np.float32)
    return _F[f]
AT=json.load(open(os.path.join(A,'atlas.json')));MV=json.load(open(os.path.join(A,'movimentos.json')))['folhas'];Q=AT['quadros']
esc=lambda k:ALTO[k]/Q[k][0]['h']
# ───── recorte e redução ─────
def recorte(folha,q,folga=6):
    img=fonte(folha);H,W=img.shape[:2];x0,y0=q['x']-folga,q['y']-folga;x1,y1=q['x']+q['w']+folga,q['y']+q['h']+folga
    o=np.zeros((y1-y0,x1-x0,4),np.float32);a,b=max(0,y0),max(0,x0);c,d=min(H,y1),min(W,x1);o[a-y0:c-y0,b-x0:d-x0]=img[a:c,b:d]
    m=o[...,3]>140;lb,n=nd.label(m,np.ones((3,3)))
    if n>1:t=nd.sum(m,lb,range(1,n+1));m=lb==1+int(np.argmax(t))
    o[~m]=0;o[m,3]=255
    return o,q['cx']+folga,q['cy']+folga
def paleta(quadros,k,seed=1,it=16):
    px=np.concatenate([o[o[...,3]>0][:,:3] for o in quadros]);r=np.random.RandomState(seed);px=px[r.permutation(len(px))[:24000]].astype(np.float32)
    c=[px[0]];d=((px-c[0])**2).sum(1)
    for _ in range(k-1):i=int(np.argmax(d*(.3+r.rand(len(px)))));c.append(px[i]);d=np.minimum(d,((px-px[i])**2).sum(1))
    c=np.array(c)
    for _ in range(it):
        l=((px[:,None]-c[None])**2).sum(2).argmin(1)
        for j in range(k):
            m=l==j
            if m.any():c[j]=px[m].mean(0)
    return c[np.argsort(c.sum(1))]
def reduz(o,cx,cy,e,pal,W,H,ax,foot,sig=.42):
    """o vira um quadro W x H com (cx,cy) em (ax,foot). Vence a cor que ocupa mais do pixel novo."""
    m=o[...,3]>127;L=np.full(o.shape[:2],-1);px=o[...,:3][m];L[m]=((px[:,None]-pal[None])**2*np.array([.9,1.2,.8])).sum(2).argmin(1)
    xs=cx+(np.arange(W)-ax)/e;ys=cy+(np.arange(H)-foot)/e;g=np.meshgrid(ys,xs,indexing='ij');s=sig/e
    vot=np.zeros((len(pal)+1,H,W),np.float32)
    for k in range(-1,len(pal)):vot[k+1]=nd.map_coordinates(nd.gaussian_filter((L==k).astype(np.float32),s,mode='nearest' if k<0 else 'constant'),g,order=1,cval=1 if k<0 else 0)
    vot[1:3]*=1.25;al=vot[0]<.5;v=vot[1:].argmax(0);out=np.zeros((H,W,4),np.uint8);out[al,:3]=pal[v[al]].round();out[al,3]=255
    lb,n=nd.label(al,np.ones((3,3)))                                              # farelo de até 3 px some
    if n>1:
        t=nd.sum(al,lb,range(1,n+1))
        for i,a in enumerate(t):
            if a<4:out[lb==i+1]=0
    return out
# ───── esqueleto (portado do passos.js do pacote): peças do recorte parado, olhando para a esquerda ─────
def P(*v):return [(v[i],v[i+1]) for i in range(0,len(v),2)]
OSSOS={
 'rex':dict(passo=158,alto=29,peso=6,solo=189,corpo=P(0,0,336,0,336,119,218,119,204,116,188,123,166,132,151,132,129,124,119,122,117,127,109,127,104,124,0,124),pernas=[dict(a=(190,91),b=(182,124),c=(218,153),base=177,desvio=4,
   coxa=P(160,91,164,82,174,74,191,68,205,72,214,84,217,102,210,114,205,121,201,131,196,139,183,141,168,135,161,123),canela=P(172,117,181,113,202,114,215,122,219,134,235,141,235,157,223,164,209,161,202,154,180,147,168,136),
   pe=P(195,190,177,190,177,169,202,167,205,155,212,145,221,142,229,146,238,157,250,179,250,190))]),
 'raptor':dict(passo=139,alto=28,peso=5,solo=178,corpo=P(0,0,296,0,296,123,161,123,143,120,115,122,102,121,90,125,86,154,0,154),pernas=[dict(a=(136,99),b=(132,121),c=(158,145),base=123,desvio=5,
   coxa=P(117,104,119,93,128,86,139,84,148,91,153,103,151,114,147,122,143,130,133,134,122,129,117,121),canela=P(125,119,135,114,149,121,171,141,168,150,152,149,145,142,128,135,121,129),
   pe=P(128,179,128,160,147,159,150,148,155,141,161,138,166,142,169,152,178,167,178,179))]),
 'dilo':dict(passo=127,alto=24,peso=5,solo=176,corpo=P(0,0,282,0,282,122,161,122,135,119,112,119,99,114,87,117,85,145,0,145),pernas=[dict(a=(130,101),b=(127,125),c=(150,144),base=119,desvio=4,
   coxa=P(112,106,115,99,122,92,131,89,139,92,145,102,145,112,141,121,138,129,132,135,120,134,114,126),canela=P(118,120,130,116,141,122,160,140,159,151,146,153,138,143,120,137,114,131),
   pe=P(125,178,125,160,140,159,143,150,146,142,151,139,156,142,159,151,169,166,169,178))]),
 'filhote':dict(passo=103,alto=15,peso=4,solo=142,corpo=P(0,0,224,0,224,111,153,111,142,116,124,120,108,119,94,114,83,112,0,113),pernas=[dict(a=(137,99),b=(133,113),c=(149,127),base=124,desvio=3,
   coxa=P(119,99,124,91,133,86,143,87,151,94,153,105,146,116,140,121,132,123,120,118),canela=P(123,110,136,103,149,109,163,123,159,130,144,133,131,126,121,118),pe=P(118,144,118,126,131,126,139,124,150,121,157,121,169,129,169,144))]),
 'trik':dict(passo=102,alto=16,peso=3,solo=174,corpo=P(0,0,307,0,307,134,250,125,232,123,210,136,189,143,122,143,113,138,91,130,78,127,58,140,0,140),pernas=[dict(a=(222,101),b=(219,130),c=(240,152),base=221,desvio=3,
   coxa=P(200,103,204,92,211,83,224,79,239,84,248,96,248,116,242,131,231,142,220,144,208,140,201,134),canela=P(208,120,225,113,239,121,254,137,260,155,246,162,225,160,215,145,205,137),pe=P(215,175,215,159,220,154,223,147,234,142,247,142,254,146,262,158,262,175)),
   dict(a=(141,119),b=(152,137),c=(149,154),base=136,desvio=3,frente=True,coxa=P(125,113,132,107,142,104,154,107,163,116,169,131,167,143,159,149,145,148,132,141,125,131),canela=P(139,128,149,121,161,122,168,128,170,145,159,162,139,161,131,154),
   pe=P(121,175,121,160,129,155,134,150,145,144,158,144,166,146,165,160,166,175))])}
# o corpo da investida do T-Rex vem da folha de ataques: a cabeça baixa
RUSH=dict(f=15,origem=(192,64),destino=(190,91),s=.96,corpo=P(0,0,352,0,352,92,236,92,226,88,209,91,183,101,169,105,146,104,138,106,136,111,0,111))
sat=lambda v:max(0,min(1,v))
BX,BY=70,90                                                                     # folga do quadro de montagem, em px do original
class Tela:
    def __init__(s,w,h):s.a=np.zeros((h+BY+30,w+2*BX,4),np.float32)
    def cola(s,b):m=b[...,3]>127;s.a[m]=b[m]
_pc={}
def peca(img,chave,poly):
    if chave not in _pc:
        m=Image.new('L',(img.shape[1]*2,img.shape[0]*2),0);ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in poly],fill=255,outline=255);m=np.asarray(m.resize((img.shape[1],img.shape[0]),Image.BOX))>110
        o=img.copy();o[~m]=0;_pc[chave]=o
    return _pc[chave]
def afim(b,M,forma):
    """M leva o ponto da peça ao ponto da tela (sem a folga); amostra pelo inverso"""
    a,b_,c,d,e,f=M;D=a*e-b_*d;H,W=forma[:2];yy,xx=np.mgrid[0:H,0:W];X=xx-BX-c;Y=yy-BY-f;sx=(e*X-b_*Y)/D;sy=(-d*X+a*Y)/D
    ix=np.rint(sx).astype(int);iy=np.rint(sy).astype(int);ok=(ix>=0)&(iy>=0)&(ix<b.shape[1])&(iy<b.shape[0]);o=np.zeros((H,W,4),np.float32);o[ok]=b[iy[ok],ix[ok]];return o
def mul(M,N):a,b,c,d,e,f=M;g,h,i,j,k,l=N;return (a*g+b*j,a*h+b*k,a*i+b*l+c,d*g+e*j,d*h+e*k,d*i+e*l+f)
T=lambda x,y:(1,0,x,0,1,y)
def R(t):c,s=math.cos(t),math.sin(t);return (c,-s,0,s,c,0)
S=lambda x,y:(x,0,0,0,y,0)
def compasso(k,modo):
    r=OSSOS[k]
    if modo=='rush':return (306,.22,21,6) if k=='trik' else (254,.35,35,11)
    if modo=='run':return (154,.41,18,6) if k=='filhote' else (176,.45,35,9)
    return (r['passo'],.64 if k=='trik' else .56,r['alto'],r['peso'])
def pegada(k,modo,f,r,fundo):
    passo,apoio,alto,_=compasso(k,modo);fr=r.get('frente');u=(f+(.5 if fundo else 0)+(.24 if fr else 0))%1
    if k=='trik' and modo=='rush':u=(f+(.225 if fundo else 0)+(.51 if fr else 0))%1
    v=sat((u-apoio)/(1-apoio));ar=math.sin(math.pi*v);imp=(1-apoio)*v*(1-v)*(1-2*v)*((.56 if k=='trik' else 1.25) if modo=='rush' else .75)
    x=(u-apoio/2 if u<=apoio else apoio*(.5-v*v*(3-2*v))+imp)*passo;giro=ar*(.10-.27*math.cos(v*math.pi))*(.4 if k=='trik' else .64 if k=='filhote' else 1);folga=abs(math.sin(giro))*(31 if k=='rex' else 21)
    return r['base']+x+(-1 if fundo else 1)*r['desvio'],OSSOS[k]['solo']-(5 if fundo else 0)-alto*ar*ar-folga,giro
def junta(a,c,r):
    x,y=c[0]-a[0],c[1]-a[1];d=max(1,math.hypot(x,y));l1=math.dist(r['a'],r['b']);l2=math.dist(r['b'],r['c']);al=max(1,d/((l1+l2)*.971));p,q=l1*al,l2*al
    u=min(.98*p,max(.13*p,(d*d+p*p-q*q)/(2*d)));h=math.sqrt(max(0,p*p-u*u))*(-1 if r.get('frente') else 1);return a[0]+(x*u-y*h)/d,a[1]+(y*u+x*h)/d
def osso(t,b,o,f,n,alvo):
    dx,dy=f[0]-o[0],f[1]-o[1];x,y=alvo[0]-n[0],alvo[1]-n[1];M=mul(mul(mul(mul(T(*n),R(math.atan2(y,x))),S(math.hypot(x,y)/math.hypot(dx,dy),1)),R(-math.atan2(dy,dx))),T(-o[0],-o[1]));t.cola(afim(b,M,t.a.shape))
def perna(t,k,img,pe,r,fundo,torso,i):
    px=r['c'][0]-(5 if r.get('frente') else 3 if k=='trik' else 9);py=OSSOS[k]['solo'];X,Y,g=pe;A_=torso(r['a'][0]-(r['desvio'] if fundo else 0),r['a'][1]-(3 if fundo else 0));co,si=math.cos(g),math.sin(g)
    C=(X+co*(r['c'][0]-px)-si*(r['c'][1]-py),Y+si*(r['c'][0]-px)+co*(r['c'][1]-py));B=junta(A_,C,r)
    t.cola(afim(peca(img,(k,i,'pe'),r['pe']),mul(mul(T(X,Y),R(g)),T(-px,-py)),t.a.shape));osso(t,peca(img,(k,i,'canela'),r['canela']),r['b'],r['c'],B,C);osso(t,peca(img,(k,i,'coxa'),r['coxa']),r['a'],r['b'],A_,B)
def cru(k):
    q=Q[k][0];o,cx,cy=recorte('dinossauros',q,0);return o
def passo(k,modo,f):
    """um quadro da passada, na escala do original; devolve o quadro e o pivô"""
    d=OSSOS[k];img=cru(k);q=Q[k][0];t=Tela(q['w'],q['h']);e=esc(k);dy=-compasso(k,modo)[3]*(.5-.5*math.cos(4*math.pi*f-.38));dy=round(dy*e)/e;torso=lambda x,y:(x,y+dy)
    for i,r in enumerate(d['pernas']):perna(t,k,img,pegada(k,modo,f,r,True),r,True,torso,i)
    m=t.a[...,3]>127;t.a[m,:3]=t.a[m,:3]*.52+np.array((29,16,46))*.48                       # a pata de trás fica na sombra do corpo
    if modo=='rush' and k=='rex':
        s=RUSH;b,_,_=recorte('ataques',MV['ataques']['quadros'][s['f']],0);t.cola(afim(peca(b,'rush',s['corpo']),mul(mul(T(s['destino'][0],s['destino'][1]+dy),S(s['s'],s['s'])),T(-s['origem'][0],-s['origem'][1])),t.a.shape))
    else:t.cola(afim(peca(img,(k,'corpo'),d['corpo']),T(0,dy),t.a.shape))
    for i,r in enumerate(d['pernas']):perna(t,k,img,pegada(k,modo,f,r,False),r,False,torso,i)
    return t.a,q['cx']+BX,q['cy']+BY
# ───── parado: o peito sobe 1 px, a cauda balança, o pé não sai do lugar ─────
def ondula(a,ax,foot,k,ph,peito,cauda,amp):
    """a: quadro já reduzido, olhando para a direita. peito: linha (acima do pé) onde o corpo sobe; cauda: até que coluna, à esquerda do pivô, ela balança"""
    H,W=a.shape[:2];o=a.copy();s=math.sin(ph);
    if peito:
        y=foot-peito;u=1 if s>.15 else 0
        if u:o[:y-u]=a[u:y];o[y-u:y]=a[y-u:y]
    if amp:
        x0=ax-cauda;b=o.copy()
        esq=int(np.where((a[...,3]>0).any(0))[0][0])
        for x in range(esq,x0):
            d=(x0-x)/max(1,x0-esq);v=int(round(amp*d*d*math.sin(ph-1.1)))
            if v:o[:,x]=0;(o.__setitem__((slice(v,H),x),b[:H-v,x]) if v>0 else o.__setitem__((slice(0,H+v),x),b[-v:,x]))
    return o
def webp(a):b=io.BytesIO();Image.fromarray(a).save(b,'WEBP',lossless=True,quality=100,method=6,exact=False);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
# ───── montagem dos quadros ─────
DIM=dict(rex=(330,214,165,196),raptor=(170,110,85,98),trik=(170,120,85,104),dilo=(170,110,85,98),filhote=(90,60,45,50),ovo=(32,32,16,30))
NOMES=dict(raptor=('golpes',0),trik=('golpes',4),dilo=('golpes',8))
PER=dict(raptor=0,trik=4,dilo=8,rex=12)
def poses(k):
    """as poses inteiras do pacote: p0 parado, at o ataque da folha geral, g/a os golpes, d a queda"""
    e=esc(k);ej=AT['escalaJogo'][k];L={'p0':recorte('dinossauros',Q[k][0])+(e,)}
    if k in('filhote','ovo'):return L
    L['at']=recorte('dinossauros',Q[k][3])+(e,)
    if k=='rex':
        for j in range(16):q=MV['ataques']['quadros'][j];L['a%d'%j]=recorte('ataques',q)+(e*q['escala']/ej,)
    else:
        for j in range(4):q=MV['golpes']['quadros'][NOMES[k][1]+j];L['g%d'%j]=recorte('golpes',q)+(e*q['escala']/ej,)
    for j in range(4):q=MV['derrotas']['quadros'][PER[k]+j];L['d%d'%j]=recorte('derrotas',q)+(e*q['escala']/ej,)
    return L
# olho: colunas à direita do pivô, linhas acima do pé e a cor da pálpebra
OLHO=dict(rex=(67,75,99,105,(168,44,50)),raptor=(30,32,40,41,(59,106,110)),trik=(28,29,26,28,(138,60,56)),dilo=(31,32,42,43,(147,56,90)),filhote=(8,12,18,22,(200,44,52)))
class Bicho:
    def __init__(s,k,cores,passadas):
        s.k=k;s.W,s.H,s.ax,s.foot=DIM[k];s.L=poses(k);s.andar={}
        for nome,(modo,n) in passadas.items():s.andar[nome]=[passo(k,modo,i/n)+(esc(k),) for i in range(n)]
        s.pal=paleta([v[0] for v in s.L.values()]+[q[0] for v in s.andar.values() for q in v[:3]],cores)
        olho=np.array([[250,214,40]],np.float32);s.pal=np.concatenate([s.pal,olho]);s.pal=s.pal[np.argsort(s.pal.sum(1))];s.memo={}
    def q(s,o,cx,cy,e):return reduz(o,cx,cy,e,s.pal,s.W,s.H,s.W-1-s.ax,s.foot)[:,::-1].copy()
    def pose(s,n):
        if n not in s.memo:s.memo[n]=s.q(*s.L[n])
        return s.memo[n]
    def seq(s,t):return [s.pose(n) for n in t.split()]
    def ciclo(s,nome):return [s.q(*v) for v in s.andar[nome]]
    def parado(s,n,peito,cauda,amp,pisca_em):
        a=s.pose('p0');o=[];x0,x1,y0,y1,cor=OLHO[s.k];c=a.astype(int);cx=np.zeros(a.shape[:2],bool);cx[s.foot-y1:s.foot-y0+1,s.ax+x0:s.ax+x1+1]=True
        m=cx&(a[...,3]>0) if s.k=='filhote' else cx&(c[...,0]>120)&(c[...,1]>95)&(c[...,2]<105);cor=s.pal[((s.pal-np.array(cor))**2).sum(1).argmin()]
        for i in range(n):
            b=a
            if i in pisca_em:
                b=a.copy();f=pisca_em[i];ys=np.where(m.any(1))[0];lim=ys[0]+len(ys)*f;fecha=m&(np.arange(s.H)[:,None]<lim);b[fecha,:3]=cor
                if f>=1:u=m&~np.roll(m,-1,0);b[u,:3]=s.pal[0]
            o.append(ondula(b,s.ax,s.foot,s.k,2*math.pi*i/n,peito,cauda,amp))
        return o
# nome no jogo: o bicho, as cores e as animações. Cada palavra de uma sequência é uma pose do pacote; repetir a palavra segura a pose.
def bicho(n):
    if n=='d_rex':
        b=Bicho('rex',26,{'walk':('walk',12),'corre':('rush',8)});return dict(b=b,ritmo=[[.62,6],[.72,6]],width=112,lift=0,anims={'idle':b.parado(16,34,34,4,{12:.6,13:1,14:.6}),'walk':b.ciclo('walk'),
          'attack':b.seq('a0 a0 a1 a1 a2 a2 a3 a3 a0 p0'),'attack2':b.seq('a8 a8 a9 a9 a9 a10 a11 a11 a8 p0'),'rugido':b.seq('a4 a4 a5 a6 a7 a6 a7 a6 a5 p0'),'investida':b.ciclo('corre'),'hurt':b.seq('d0 a5'),'death':b.seq('d0 d0 d1 d1 d2 d2 d3 d3 d3 d3')})
    if n=='d_raptor':
        b=Bicho('raptor',22,{'walk':('run',6)});return dict(b=b,ritmo=[[.56,4],[.48,3]],width=50,lift=0,anims={'idle':b.parado(12,17,14,3,{9:1,10:.6}),'walk':b.ciclo('walk'),'attack':b.seq('g0 g0 g1 g2 g3 g3 g0 p0'),'attack2':b.seq('p0 g0 at at at p0'),'hurt':b.seq('d0 d0'),'death':b.seq('d0 d1 d1 d2 d2 d3 d3 d3')})
    if n=='d_trik':
        b=Bicho('trik',24,{'walk':('walk',6)});return dict(b=b,ritmo=[[.66,4],[.62,4]],width=62,lift=0,anims={'idle':b.parado(12,20,26,2,{8:1,9:.6}),'walk':b.ciclo('walk'),'attack':b.seq('g0 at at at g3 g3 g0 p0'),'attack2':b.seq('g0 g0 g2 g1 at g3 g0 p0'),'hurt':b.seq('d0 d0'),'death':b.seq('d0 d1 d1 d2 d2 d3 d3 d3')})
    b=Bicho('dilo',22,{'walk':('run',7)});return dict(b=b,ritmo=[[.7,5]],width=50,lift=0,anims={'idle':b.parado(12,18,16,3,{9:1,10:.6}),'walk':b.ciclo('walk'),'attack':b.seq('g0 g0 g1 g1 g1 g2 g2 g2 g3 p0'),'hurt':b.seq('d0 d0'),'death':b.seq('d0 d1 d1 d2 d2 d3 d3 d3')})
def faz(n):return pet() if n=='pet' else bicho(n)
def caixa(L):m=np.any([a[...,3]>0 for a in L],0);l=np.where(m.any(1))[0];c=np.where(m.any(0))[0];return c[0],l[0],c[-1]+1,l[-1]+1
def pet():
    """o filhote que nasce do ovo: mesmos nomes de animação dos outros pets (arte/pets)"""
    OSSOS['filhote'].update(passo=132);b=Bicho('filhote',20,{'trote':('walk',6),'corre':('run',6)});par=b.parado(12,9,8,2,{9:1,10:.6});cor=b.ciclo('corre');sal=[]
    for i,alt in ((0,0),(1,5),(2,9),(3,9),(4,5),(5,0),(0,1)):a=np.zeros_like(cor[i]);h=a.shape[0];a[:h-alt]=cor[i][alt:];sal.append(a)
    return b,{'parado':par,'trote':b.ciclo('trote'),'corre':cor,'salto':sal}
def ovo():b=Bicho('ovo',16,{});return b.pose('p0')
if __name__=='__main__':
    from multiprocessing import Pool
    N=['d_rex','d_raptor','d_trik','d_dilo','pet']
    with Pool(5) as p:F=p.map(faz,N,1)
    K=dict(zip(N[:4],F));kit={};fol=sys.argv[1] if len(sys.argv)>1 else None
    if fol:os.makedirs(fol,exist_ok=True)
    for n,v in K.items():
        b=v['b'];x0,y0,x1,y1=caixa([a for L in v['anims'].values() for a in L]);p=v['anims']['idle'][0][...,3]>0;l=np.where(p.any(1))[0];an={}
        for a,L in v['anims'].items():
            f=np.concatenate([q[y0:y1,x0:x1] for q in L],1);an[a]={'n':len(L),'w':int(x1-x0),'h':int(y1-y0),'src':webp(f)}
            if fol:Image.fromarray(f).save(os.path.join(fol,n+'-'+a+'.png'))
        kit[n]={'w':int(x1-x0),'foot':int(b.foot-y0),'ax':int(b.ax-x0),'height':int(b.foot-l[0]),'width':v['width'],'scale':1,'mirror':False,'four':False,'lift':v['lift'],'alto':int(b.foot-l[0]),'anims':an,'ritmo':v['ritmo']}
        print(n,kit[n]['w'],y1-y0,'alto',kit[n]['alto'],'cores',len(b.pal))
    b,P_=F[4];an={};pk={}
    for a,L in P_.items():
        x0,y0,x1,y1=caixa(L);f=np.concatenate([q[y0:y1,x0:x1] for q in L],1);an[a]={'n':len(L),'w':int(x1-x0),'h':int(y1-y0),'dx':int(x0),'dy':int(y0),'src':webp(f)}
        if fol:Image.fromarray(f).save(os.path.join(fol,'pet-'+a+'.png'))
    pk['trex']={'voa':0,'scale':1,'ax':int(b.ax),'foot':int(b.foot),'anims':an};o=ovo();i=webp(o)
    if fol:Image.fromarray(o).save(os.path.join(fol,'ovo.png'))
    dest=os.path.join(AQUI,'..','..','sprites-dinos.js')
    open(dest,'w',encoding='utf8').write('// Dinossauros da Ruptura Ativa: criaturas, o filhote (pet) e o ovo. Gerado por arte/dinos/dinos.py. Não editar à mão.\nconst dinosKit='+json.dumps(kit,separators=(',',':'))+',\n dinosPet='+json.dumps(pk,separators=(',',':'))+',\n dinosOvo='+json.dumps(i)+';\n');print(os.path.getsize(dest)//1024,'KB')
