#!/usr/bin/env python3
"""Tirano do Vale, chefe da quest Pegadas Enormes: um tiranossauro velho como a mata dele. A arte de partida é a do T-Rex do evento (sprites-dinos.js, do pacote
do dono); aqui ele vira outro bicho: couro de ardósia, crista de placas de osso da nuca à cauda, chifre no focinho, musgo e samambaia crescendo nas costas.
Placa, chifre e musgo andam com o contorno das costas: a distância é medida do focinho para trás, então cada um fica no seu lugar em toda pose.
  python3 arte/tirano.py [folha.png]"""
import base64,io,re
from chefe_kit import *
K_=open(os.path.join(AQUI,'..','sprites-dinos.js'),encoding='utf8').read();REX=json.JSONDecoder().raw_decode(K_[K_.index('{'):])[0]['d_rex']
FO,FC,FB,FCX=48,30,14,REX['ax']                                                      # folga: em cima, na frente e atrás
W,H=REX['w']+FC+FB,REX['foot']+FO+6;CX,PE=FCX+FB,REX['foot']+FO
def tira(an):
    a=np.array(Image.open(io.BytesIO(base64.b64decode(REX['anims'][an]['src'].split(',')[1]))).convert('RGBA'));w,h=REX['anims'][an]['w'],REX['anims'][an]['h'];L=[]
    for i in range(REX['anims'][an]['n']):q=vazio(W,H);cola(q,a[:,i*w:i*w+w],FB,FO);L.append(q)
    return L
COURO=pal('0a0c18 141a2c 1e283e 2a3852 3a4c68 4c6280 627c98 86a2b4');BARRIGA=pal('2e3444 4c5058 6e6e68 94907c b8b094 dcd4b4');OSSO_=pal('2a2430 5c5054 948474 c8b894 ece0bc fffce8');MUS=pal('12281c 1e4426 32642c 50883a 7cb048 b4d864')
VELHA={'210b1b':COURO[0],'331223':COURO[1],'4b1d2c':pal('1a243a')[0],'602535':COURO[2],'832633':COURO[3],'a92e37':COURO[4],'cd393b':COURO[5],'e04b45':pal('566c8c')[0],'f06255':COURO[7],'7d4245':BARRIGA[1],'9f5e50':BARRIGA[2],'be7b5c':BARRIGA[3],'d68f6b':BARRIGA[4],'eea97a':pal('ccc4a4')[0],'f9c68d':BARRIGA[5]}
def volume(o):
    """o meio-tom do couro em três planos que seguem as costas: aceso em cima, cheio no meio e mais fundo embaixo"""
    m=o[...,3]>0;t=np.where(m.any(0),m.argmax(0),H);t=nd.minimum_filter1d(nd.gaussian_filter1d(t.astype(float),3),5);d=np.arange(H)[:,None]-t[None];z=m&(o[...,:3]==COURO[5]).all(-1);o[z&(d<16),:3]=pal('586e90')[0];o[z&(d>31),:3]=pal('425676')[0];return o
def pinta_couro(a):
    o=a.copy();m=a[...,3]>0;px=a[m][:,:3].astype(int);k=np.array([[int(q[i:i+2],16) for i in (0,2,4)] for q in VELHA]);v=np.array(list(VELHA.values()));d=((px[:,None]-k[None])**2).sum(2);i=d.argmin(1);r=v[i].copy()
    guarda=(d.min(1)>500)&~((px[:,0]>px[:,1]*1.6)&(px[:,0]<200));r[guarda]=px[guarda];o[m,:3]=r;return volume(o)
def contorno_do_alto(a):
    """o contorno de fora, do focinho para trás pelas costas até a ponta da cauda"""
    m=nd.binary_fill_holes(a[...,3]>0);l,n=nd.label(m,np.ones((3,3)));m=l==1+int(np.argmax(nd.sum(m,l,range(1,n+1))));ys,xs=np.where(m)
    V=[(-1,0),(-1,-1),(0,-1),(1,-1),(1,0),(1,1),(0,1),(-1,1)]                       # anti-horário a partir de cima: subindo pela direita, vai para a esquerda pelas costas
    k=int(np.argmax(ys==ys.min()));y,x=ys[k],xs[k];y0,x0=y,x;d=2;P=[(x,y)]
    for _ in range(4000):
        for j in range(8):
            q=(d+6+j)%8;dy,dx=V[q]
            if m[y+dy,x+dx]:break
        y+=dy;x+=dx;d=q
        if (y,x)==(y0,x0):break
        P.append((x,y))
    P=np.array(P,float);i=int(np.argmax(P[:,0]+(P[:,1]<PE-30)*1000-P[:,1]*.0));P=np.roll(P,-i,0);f=int(np.argmin(P[:,0]+(P[:,1]>PE-12)*1000));P=P[:f+1];return nd.gaussian_filter1d(P,2.2,axis=0,mode='nearest'),m
def ao_longo(P,s):
    L=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P,axis=0).T))]);s=min(s,L[-1]-1);x=np.interp(s,L,P[:,0]);y=np.interp(s,L,P[:,1]);a,b=max(0,s-9),min(L[-1],s+9);dx=np.interp(b,L,P[:,0])-np.interp(a,L,P[:,0]);dy=np.interp(b,L,P[:,1])-np.interp(a,L,P[:,1]);q=math.hypot(dx,dy) or 1
    return x,y,-dy/q,dx/q,L[-1]                                                # a normal que sai do corpo
def placa(o,x,y,nx,ny,l,b,p,seed,cai=.30):
    """placa de osso: base larga enterrada no couro, ponta caída para trás"""
    tx,ty=ny,-nx                                                                    # para trás, ao longo das costas
    if tx>0 and abs(nx)<.9:tx,ty=-tx,-ty
    t=vazio(W,H);B=Barro(W,H);B.tubo([(x-nx*4,y-ny*4,b),(x+nx*l*.45+tx*l*.10,y+ny*l*.45+ty*l*.10,b*.72),(x+nx*l+tx*l*cai,y+ny*l+ty*l*cai,.7)],k=1);c=pinta(B,p,seed,cont='0a0812',amb=.30,dif=.72);z=c[...,3]>0;t[z]=c[z];return t
# distância do focinho (px), altura e meia base de cada placa: cresce na cernelha e some na cauda
PLACAS=[(60,9,3.6),(71,13,4.4),(84,17,5.2),(99,20,5.8),(115,21,6.),(131,18,5.6),(146,15,4.8),(159,12,4.),(171,9,3.4),(182,7,2.8),(192,5,2.4)]
def veste(a,t=0.):
    a=pinta_couro(a);P,m=contorno_do_alto(a);tras=vazio(W,H);r=random.Random(11);nm=np.random.RandomState(5).rand(400)
    for i,(s,l,b) in enumerate(PLACAS):x,y,nx,ny,T_=ao_longo(P,s);cola(tras,placa(tras,x,y,nx,ny,l,b,OSSO_[:-1] if i%2 else OSSO_,i),0,0)
    o=tras;cola(o,a,0,0)
    # musgo: desce das costas para dentro do couro, em línguas de comprimento fixo
    s=66.;L=ao_longo(P,1e9)[4]
    while s<min(L-6,196):
        k=int(s/1.0)%400;n=.5+.5*math.sin(s*.21)+.7*nm[k]+.5*math.sin(s*.083+1);x,y,nx,ny,_=ao_longo(P,s);q=int(max(0,n*4.6-1.6))
        for j in range(q):
            X,Y=int(round(x-nx*(j+1))),int(round(y-ny*(j+1)))
            if 0<=X<W and 0<=Y<H and a[Y,X,3]:c=5 if j==0 and n>1.2 else 4 if j<q*.30 else 3 if j<q*.60 else 2 if j<q-1 else 1;o[Y,X,:3]=MUS[c]
        s+=1.
    for i,(s,l) in enumerate(((80,9),(105,11),(119,8),(134,10),(159,7))):           # samambaia: três folhas que balançam
        x,y,nx,ny,_=ao_longo(P,s)
        for g in (-.7,0.,.7):
            an=math.atan2(ny,nx)+g+.12*s_(t,i*.21);X,Y=x-nx,y-ny
            for j in range(l+(2 if g==0 else 0)):
                X+=math.cos(an);Y+=math.sin(an)+.045*j;xi,yi=int(round(X)),int(round(Y))
                if 0<=xi<W-1 and 1<=yi<H-1:
                    o[yi,xi]=[*MUS[5 if j>l*.5 else 4],255]
                    if j%2:o[yi+1,xi]=[*MUS[3],255]
    x,y,nx,ny,_=ao_longo(P,13);cola(o,placa(o,x,y,nx,ny,12,4.4,OSSO_,31,.42),0,0)        # o chifre do focinho, por cima do couro
    return o
def baixa_cauda(a,amp):
    """a cauda desce até o chão: curva suave que cresce para a ponta"""
    o=a.copy();x0=CX-20;b=a.copy();e=int(np.where((a[...,3]>0).any(0))[0][0])
    for x in range(e,x0):
        d=(x0-x)/(x0-e);v=int(round(amp*d*d))
        if v:o[:,x]=0;ys=np.where(b[:,x,3]>0)[0];ys=ys[ys<PE-2];Y=ys+v;k=(Y>=0)&(Y<PE+2);o[Y[k],x]=b[ys[k],x]
    return o
def respira(a,t):
    """parado: o peito enche, a cabeça acompanha atrasada e a cauda balança; cada coluna anda na sua vez, então nada dá tranco e o pé não sai do lugar"""
    o=a.copy()
    for x in range(W):
        u=(x-CX)
        if u<-22:d=min(1,(-22-u)/82.);v=1.3*s_(t,-.02)*(1-d)+5.2*d**1.3*s_(t,-.10-.24*d);yb=PE+2
        elif u<=44:v=(1.3+.9*max(0,u)/44.)*s_(t,-.02-.10*max(0,u+22)/66.);yb=PE-46
        else:v=(2.2+.9*min(1,(u-44)/50.))*s_(t,-.12-.07*min(1,(u-44)/50.));yb=PE-46 if u<62 else PE+2
        v=int(round(v))
        if not v:continue
        c=a[:,x].copy();yb=min(yb,H)
        if v<0:o[:yb+v,x]=c[-v:yb];o[yb+v:yb,x]=c[yb-1] if yb<PE else 0
        else:o[v:yb,x]=c[:yb-v];o[:v,x]=0
    return o
def anims():
    from multiprocessing import Pool
    A={k:tira(k) for k in REX['anims']};i8,a11=A['attack2'][0],A['attack2'][6];p0=A['idle'][0];j=lambda L:[(a,i/len(L)) for i,a in enumerate(L)]
    B=[p0.copy() for _ in range(16)]
    for i in (11,12,13):B[i][:,CX+40:]=A['idle'][i+1][:,CX+40:]
    D=dict(idle=j([respira(b,-i/16) for i,b in enumerate(B)]),walk=j(A['walk']),attack=j(A['attack']),attack2=j(A['rugido']),attack3=j([i8,i8,a11,a11,a11,a11,baixa_cauda(p0,-14),baixa_cauda(p0,52),baixa_cauda(p0,56),baixa_cauda(p0,44),i8,p0]),attack4=j(A['attack2']),hurt=j(A['hurt']),death=j(A['death']))
    with Pool(8) as p:T_=iter(p.starmap(veste,[q for v in D.values() for q in v],4))
    return {k:[next(T_) for _ in v] for k,v in D.items()}
if __name__=='__main__':
    if len(sys.argv)>2:
        A=anims();L=[A['idle'][0],A['walk'][4],A['attack'][3],A['attack'][5],A['attack'][7],A['attack2'][4],A['attack3'][3],A['attack3'][7],A['attack4'][3],A['attack4'][5],A['death'][3],A['death'][7]];S=Image.new('RGB',(W*4,H*3),(104,112,120))
        for i,a in enumerate(L):q=pil(a);S.paste(q,((i%4)*W,(i//4)*H),q)
        S.save(sys.argv[2])
    else:grava('q_tirano',anims(),W,H,CX,PE,olho=(CX+72,PE-104),largura=112,ritmo=((.62,6),(.72,6)),folha=sys.argv[1] if len(sys.argv)>1 else None,alto=122)
