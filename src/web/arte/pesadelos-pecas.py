#!/usr/bin/env python3
# Peças das mecânicas dos três chefes de pesadelo (mecanicas-pesadelos.js), feitas com a arte dos próprios mapas do dono: a madeira do portão e da
# placa, o cobre da caldeira, o ferro do cano, o gancho, o vagonete e a engrenagem do Matadouro. Lê as folhas em ../lateral-arte-rx-*.js e escreve ../pesadelos-arte.js.
# Uso, em src/web: python3 arte/pesadelos-pecas.py [prova.png]       (precisa de Pillow com webp e numpy)
import base64,io,json,re,sys,math
from pathlib import Path
import numpy as np
from PIL import Image
RAIZ=Path(__file__).resolve().parent.parent
def folha(k):
    s=(RAIZ/f'lateral-arte-rx-{k}.js').read_text();m=re.search(r'"?folha"?\s*:\s*"?(?:data:image/webp;base64,)?([A-Za-z0-9+/=]{2000,})',s);return np.array(Image.open(io.BytesIO(base64.b64decode(m[1]))).convert('RGBA'))
S=folha('serra');hexa=lambda h:[int(h[i:i+2],16) for i in (1,3,5)];rng=np.random.default_rng(11)
def corta(x0,y0,x1,y1):
    a=S[y0:y1,x0:x1].copy();a[...,3]=np.where(a[...,3]>127,255,0);a[a[...,3]==0]=0;return a
def apara(a):
    ys=np.flatnonzero(a[...,3].any(1));xs=np.flatnonzero(a[...,3].any(0));return a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
def contorno(a,cor=(20,14,16)):
    h,w=a.shape[:2];o=np.zeros((h+2,w+2,4),np.uint8);o[1:-1,1:-1]=a;c=o[...,3]>0;v=np.zeros_like(c)
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):v|=np.roll(c,(dy,dx),(0,1))
    o[v&~c]=[*cor,255];return o
def cola(d,s,x,y):
    h,w=s.shape[:2];ya,xa=max(0,y),max(0,x);yb,xb=min(d.shape[0],y+h),min(d.shape[1],x+w);r=d[ya:yb,xa:xb];q=s[ya-y:yb-y,xa-x:xb-x];m=q[...,3]>0;r[m]=q[m]
def luz(a,k,mais=0):a=a.copy();a[...,:3]=np.clip(a[...,:3].astype(float)*np.asarray(k)+mais,0,255);return a
vazio=lambda w,h:np.zeros((h,w,4),np.uint8)
def paleta(a,n=6):
    """n tons do escuro ao claro tirados da própria textura."""
    q=a[a[...,3]>0][:,:3].astype(float);l=q@[.3,.59,.11];o=np.argsort(l);return [q[o[int((i+.5)/n*len(o))-3:int((i+.5)/n*len(o))+4]].mean(0) for i in range(n)]
P={}
# ── texturas: tábua do portão, cobre da caldeira, bronze da engrenagem, ferro do cano
PO=[np.array(hexa(v),float) for v in('#3a1c0c','#6a3a16','#9a5e22','#c98a34','#edbb58','#fff0a8')];BRO=apara(corta(0,205,44,250));FER=apara(corta(58,1240,112,1276));PB,PF=paleta(luz(BRO,1.25,6)),paleta(luz(FER,1.4,10))
B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
PM=[np.array(hexa(v),float) for v in('#2e1a14','#4a2b1d','#6b4128','#8d5a34','#ad7846','#cf9c62')]
def veio(comp,larg,luz_,semente=0):
    """Tábua com veio no sentido do comprimento: 6 tons da madeira do portão, sem ruído solto."""
    g=math.sin(comp*.55+semente*2.1+math.sin(comp*.17+semente)*1.6+larg*1.9);return PM[int(np.clip(2.35+luz_+(.75 if g>.72 else -.75 if g<-.8 else 0),0,5))]

# ── Timão: roda de oito punhos num cavalete de tábua, com aro e cubo de bronze. Seis quadros fazem um oitavo de volta.
def roda(ang,R=17):
    n=2*24+1;a=vazio(n,n);c=24
    for y in range(n):
        for x in range(n):
            dx,dy=x-c,y-c;r=math.hypot(dx,dy);t=math.atan2(dy,dx)-ang;k=round(t/(math.pi/4));L=(-dx*.55-dy*.84)/max(r,1);d=abs(math.sin(t-k*math.pi/4))*r;sombra=1+.34*(-dx*.55-dy*.84)/max(r,1);cor=None
            u,v=dx*math.cos(-ang)-dy*math.sin(-ang),dx*math.sin(-ang)+dy*math.cos(-ang)
            if r<=5.6:cor=np.array(PO[int(np.clip(2.6+(L*2.4 if r>2.6 else -L*1.8+.9),0,5))])
            elif abs(r-R)<=2.6:
                borda=(r-R)*L;cor=veio(t*R,r,1.35*L+(.9 if borda>1.1 else -1.1 if borda<-1.1 else 0),int((t+9)/(math.pi/4)))
                if d<1.6:cor=np.array(PO[int(np.clip(2.6+2*L,0,5))])
            elif r<R and d<=1.35:cor=veio(r,0,.5*L+(.7 if (dx*math.sin(t+ang)-dy*math.cos(t+ang))*0+math.sin(t-k*math.pi/4)*(1 if math.cos(t+ang)<0 else -1)>.02 else -.5),k)
            elif R<r<=22.8 and d<=(2.1 if 19.6<r<22.2 else 1.2):cor=veio(r,0,1.2*L+.5,k+3)
            if cor is not None:a[y,x]=[*np.clip(cor,0,255).astype(np.uint8),255]
    return a
def cavalete():
    a=vazio(50,34)
    for s in(-1,1):# pernas abertas
        for y in range(34):
            cx=25+s*(3+y*.42)
            for x in range(int(cx-2),int(cx+3)):
                q=x-int(cx-2);a[y,x]=[*veio(y,0,(1.2 if q==0 else -1.6 if q==4 else -.2)-.02*y,s+2).astype(np.uint8),255]
    for y in range(22,27):
        for x in range(12,39):a[y,x]=[*veio(x,y,1.4 if y==22 else -1.8 if y==26 else 0,5).astype(np.uint8),255]
    for x in(16,34):a[24,x]=[*np.array(PB[4],np.uint8),255]
    return a
for q in range(6):
    o=vazio(51,60);cola(o,contorno(luz(cavalete(),.86)),0,24);cola(o,contorno(roda(q*math.pi/24)),0,0);P[f'timao-{q}']=apara(o) if 0 else o

# ── Tonel de óleo: o corpo da caldeira, sem a janela e sem o registro, com aro de ferro e o óleo aceso à mostra. Aberto, deitado.
PC=paleta(luz(corta(905,0,975,96)[:,9:47],1.3,6))
def tonel(alto=38,boca=True):
    o=vazio(36,alto+6);cx=17.5
    for y in range(6,alto+5):
        q=(y-6)/(alto-2);meia=13.2+2.6*math.sin(math.pi*q)
        for x in range(36):
            u=(x-cx)/meia
            if abs(u)>1:continue
            ad=math.asin(np.clip(u,-1,1))/math.pi*7+20.5;junta=ad%1<.16;L=1.55-abs(u+.38)*2.7-(1.1 if u>.72 else 0)
            aro=next((k for k in(1,int(alto*.44),alto-6) if 0<=y-6-k<4),None)
            if aro is not None:c=PF[int(np.clip(3.1+L*1.15+(1.1 if y-6-aro==0 else -1.4 if y-6-aro==3 else 0),0,5))]
            else:c=PC[int(np.clip(2.5+L-(1.5 if junta else 0)+(.55 if math.sin(int(ad)*5.1+y*.31)>.8 else 0),0,5))]
            o[y,x]=[*np.asarray(c).astype(np.uint8),255]
    Y,X=np.mgrid[0:alto+6,0:36].astype(float);e=((X-cx)/13.4)**2+((Y-6)/4.7)**2;f=((X-cx)/10.4)**2+((Y-6)/2.9)**2;oleo=[hexa(v) for v in('#2a0a06','#6a1a08','#c04408','#ff8a1e','#ffd878')]
    for y,x in zip(*np.where((e<=1)&(Y<12))):o[y,x]=[*np.asarray(PF[int(np.clip(3.4-(x-cx)*.1-(y-6)*.34,0,5))]).astype(np.uint8),255]
    for y,x in zip(*np.where(f<=1)):o[y,x]=[*oleo[int(np.clip(3.7-1.1*((x-cx+3)/6)**2-1.1*abs(y-6.4)+.6*math.sin(x*1.3),0,4))],255]
    for x0,n in((9,9),(10,12),(22,7),(23,5)):# óleo que escorreu, já em brasa
        for y in range(9,9+n):o[y,x0]=[*oleo[3 if y<8+n*.6 else 2],255]
    return o
em_pe=tonel();P['tonel']=contorno(em_pe)
d=np.rot90(em_pe,1).copy();d=luz(d,np.interp(np.arange(d.shape[0]),[0,6,14,26,d.shape[0]-1],[1.5,1.35,1.05,.8,.5])[:,None,None]);P['tonel-deitado']=contorno(d)

# ── Guincho: poste de ferro com a engrenagem do mapa e a alavanca; e a carga, o vagonete de minério pendurado no gancho.
eng=apara(corta(0,205,44,250));cano=apara(corta(58,1240,112,1276))
def poste(alto):
    o=vazio(46,56)
    for y in range(20,55):
        for x in range(17,29):
            q=x-17;k=[.5,.8,1.25,1.3,1.1,1.,.95,.85,.75,.66,.55,.42][q];o[y,x]=[*np.clip(np.array(PF[int(np.clip(2.9+(.8 if (x*3+y*7)%23==0 else 0),0,5))])*k,0,255).astype(np.uint8),255]
    for y0,e,d_ in((18,14,32),(36,15,31),(50,11,35)):
        for y in range(y0,y0+4):
            for x in range(e,d_):o[y,x]=[*np.clip(np.array(PF[int(np.clip(3.9-(x-e)*.13,0,5))])*(1.2 if y==y0 else .62 if y==y0+3 else 1),0,255).astype(np.uint8),255]
        for x in(e+2,d_-3):o[y0+1,x]=[*np.array(PB[5],np.uint8),255]
    g=eng[::1];g=g[2:-2,2:-2];cola(o,contorno(luz(g,.95)),23-(g.shape[1]+2)//2,38-(g.shape[0]+2)//2) if 0 else None
    # alavanca: gira no alto do poste; punho vermelho
    ang=math.radians(-128 if alto else -20);x0,y0=23,20
    for i in np.arange(0,24,.5):
        for k in np.arange(-1.5,1.6,.5):
            x=int(round(x0+math.cos(ang)*i-math.sin(ang)*k));y=int(round(y0+math.sin(ang)*i+math.cos(ang)*k))
            if 0<=x<46 and 0<=y<56:o[y,x]=[*np.clip(np.array(PF[4 if k<0 else 2]),0,255).astype(np.uint8),255] if i<16 else [*hexa('#e8503a' if k<-.4 else '#b0281e' if k<1 else '#6e1414'),255]
    for y in range(-4,5):
        for x in range(-4,5):
            if x*x+y*y<=17:o[y0+y,x0+x]=[*np.asarray(PO[int(np.clip(2.6-(x*.55+y*.84)/4*(2.4 if x*x+y*y>4 else -1.6),0,5))]).astype(np.uint8),255]
    return o
P['alavanca']=contorno(poste(1));P['alavanca-puxada']=contorno(poste(0))
v=corta(114,1238,160,1275);v[:,:0]=0;v[-14:,:6]=0;v=apara(v);P['vagonete']=contorno(luz(v,1.18,6))
g=corta(772,0,800,74);gan=apara(g);P['gancho']=contorno(luz(gan[-46:],1.15,6)) if 0 else contorno(luz(gan,1.15,6))
cor_=gan[:34];cw=np.flatnonzero(cor_[...,3].any(0));elo=luz(cor_[2:26,cw[0]:cw[-1]+1],1.15,6);P['corrente']=elo
# ── folha
W=sum(p.shape[1]+1 for p in P.values());H=max(p.shape[0] for p in P.values());f=vazio(W,H);x=0;onde={}
for k,p_ in P.items():f[:p_.shape[0],x:x+p_.shape[1]]=p_;onde[k]=[x,0,p_.shape[1],p_.shape[0]];x+=p_.shape[1]+1
b=io.BytesIO();Image.fromarray(f).save(b,'WEBP',lossless=True,quality=100,method=6)
(RAIZ/'pesadelos-arte.js').write_text('// Peças das mecânicas dos chefes de pesadelo: timão, tonel, guincho e carga. Gerado por arte/pesadelos-pecas.py. Não editar à mão.\nconst PESADELOS_ARTE='+json.dumps({'p':onde,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()},separators=(',',':'))+'\n')
print({k:v[2:] for k,v in onde.items()},len(b.getvalue()),'bytes')
if len(sys.argv)>1:
    fundo=Image.new('RGBA',(W,H+6),(64,58,74,255));fundo.alpha_composite(Image.fromarray(f),(0,3));fundo.resize((W*4,(H+6)*4),0).save(sys.argv[1])
