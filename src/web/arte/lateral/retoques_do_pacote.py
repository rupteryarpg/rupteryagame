#!/usr/bin/env python3
"""Retoques nos cenários dos pacotes do dono (rupturas, dinossauros e as três dungeons), sem mexer no desenho dele:
  python3 -I retoques_do_pacote.py <pasta com lateral-arte-*.js do pacote> <pasta de saída> [mapa ...]
1. Alto: a imagem `horizonte` vinha espelhada para cima da linha 134; no celular em pé a paisagem aparecia de cabeça para baixo. Dali para cima
   entra a cor do próprio céu ou teto, com nuvem baixa, escurecendo até a cor de fundo da cena.
2. Vida: fogo, líquido e tanque pintados parados ganham quadros feitos dos próprios pixels (ANIMA). A chama balança a partir do pé, o líquido desce em faixas
   de luz e o tanque solta bolhas. Cada item: (peça, tipo, x, y, w, h na peça, força, cor quando a luz da peça é outra).
3. Sons de perto (SONS), chão mais claro onde o chefe sumia (CLARO) e marco repetido que saiu da mesma tela (MUDA)."""
import base64,io,json,math,os,re,sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
F,L,B='fogo','liquido','bolha'
ANIMA={
 'rx_gosma1':[(10,L,30,36,56,41,1),(13,L,38,47,76,53,1),(11,L,46,70,56,49,1)],
 'rx_gosma3':[(11,L,14,30,60,54,1),(10,B,0,0,112,119,1),(13,B,0,0,93,99,1)],
 'rx_gosma4':[(9,L,36,56,50,40,1),(12,L,20,36,36,28,1)],
 'rx_ambar1':[(9,L,0,12,83,63,.8),(12,L,0,14,106,88,.8)],
 'rx_ambar2':[(10,L,48,38,96,80,1),(13,L,40,30,76,64,1)],
 'rx_ambar3':[(14,L,0,8,66,46,.8)],
 'rx_ambar4':[(11,F,14,58,13,17,1),(11,F,104,58,13,17,1)],
 'rx_pedra4':[(10,F,40,48,34,27,.7),(13,F,46,54,36,29,.7),(11,F,34,0,56,39,1),(11,F,4,58,19,17,1),(11,F,102,58,19,17,1)],
 'rx_sol3':[(11,F,70,36,28,22,.7)],
 'rx_sol4':[(10,F,13,0,48,31,1),(13,F,15,0,50,34,1)],
 'ruptura4':[(9,F,46,0,12,12,1,'#ffb040'),(9,F,26,25,9,13,1,'#ffb040'),(9,F,69,44,7,10,1,'#ffb040'),(12,F,62,0,12,16,1,'#ffb040'),(12,F,34,33,10,16,1,'#ffb040'),(12,F,90,60,8,11,1,'#ffb040')],
 'ruptura2':[(11,F,19,17,26,27,1),(11,F,150,5,26,28,1)],
 'dino1':[(11,F,62,72,20,29,.8)],
 'dino2':[(11,L,50,22,66,80,.8,'#60b8f0')],
 'dino4':[(9,L,12,40,66,54,.8,'#ff6020')],
 'dg_enseada3':[(12,L,44,14,50,64,1),(17,L,36,12,42,56,1)],
 'dg_enseada4':[(16,L,44,14,50,70,1),(10,L,40,14,44,64,1)],
 'dg_nox2':[(15,L,52,40,52,52,1),(19,B,0,0,66,90,1)],
 'dg_nox3':[(17,B,0,0,82,112,1),(21,B,0,0,72,100,1),(25,B,0,0,74,104,1)],
 'dg_nox4':[(24,B,0,0,76,104,1),(18,B,0,0,82,112,1),(20,L,14,84,40,40,1),(17,L,52,40,52,56,1)]}
SONS={'rx_gosma1':[['queda',568,170,.3],['queda',927,190,.35],['queda',1884,190,.35]],'rx_gosma3':[['queda',965,150,.3]],'rx_gosma4':[['queda',97,170,.3]],
 'rx_ambar2':[['queda',471,190,.35],['queda',1874,170,.3]],'rx_ambar4':[['fogo',1250,150,.3]],
 'rx_pedra4':[['fogo',632,170,.35],['fogo',1249,200,.4],['fogo',2053,170,.35]],'rx_sol3':[['fogo',1011,160,.35]],'rx_sol4':[['fogo',608,170,.4],['fogo',2033,170,.4]],
 'ruptura2':[['fogo',1384,140,.25],['fogo',1515,140,.25]]}
CLARO={'rx_luas4':1.3}
# (cena, peça, x de hoje): x novo
MUDA={('ruptura4',14,1247):1700,('ruptura3',15,1132):1560}
def abre(u):return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))
def fecha(im):b=io.BytesIO();im.save(b,'WEBP',lossless=True,quality=100,method=6);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def le(u):
    d=abre(u).convert('RGBA').tobytes();return json.loads(''.join(chr(c) for i,c in enumerate(d) if i&3<3 and c))
def grava(J):
    t=json.dumps(J,separators=(',',':'),ensure_ascii=True).encode();n=math.ceil(len(t)/3);w=256;h=math.ceil(n/w);d=bytearray(w*h*4)
    for i,c in enumerate(t):d[i//3*4+i%3]=c
    for i in range(3,len(d),4):d[i]=255
    b=io.BytesIO();Image.frombytes('RGBA',(w,h),bytes(d)).save(b,'PNG',optimize=True);return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
def suave(a,s,eixo):
    """Borrão que dá a volta: a camada se repete para os lados."""
    n=a.shape[eixo];q=np.fft.rfftfreq(n);g=np.exp(-2*(np.pi*q*s)**2);f=np.fft.rfft(a,axis=eixo);return np.fft.irfft(f*g.reshape([-1 if i==eixo else 1 for i in range(a.ndim)]),n,axis=eixo)
def espelho(a):
    H=len(a);return min(range(100,170),key=lambda y:np.abs(a[y-1::-1][:40]-a[y:y+40]).mean())
def alto(im,fundo):
    a=np.asarray(im.convert('RGB')).astype(float);S=espelho(a);H,W=a.shape[:2];cor=np.array([int(fundo[i:i+2],16) for i in(1,3,5)],float)
    base=suave(np.median(a[S:S+14],axis=0),46,0)                                         # a cor do céu ou do teto em cada coluna
    r=np.random.default_rng(S*W);n=sum(k*suave(suave(r.standard_normal((S,W)),sx,1),sy,0)/np.std(suave(suave(r.standard_normal((S,W)),sx,1),sy,0)) for sx,sy,k in((34,4.5,1),(13,2.4,.5)))
    n=np.clip(n/1.3,-1.6,1.6);n=np.round(n*1.6)/1.6                                      # nuvem em degraus, como as do pacote
    h=(S-np.arange(S))/S;t=h[:,None,None];esc=1-.62*np.clip(t*1.15,0,1)**1.25
    ceu=base[None]*esc*(1+.075*n[...,None]*(1-t*.75));m=np.clip((t-.55)/.45,0,1)**1.4;ceu=ceu*(1-m)+cor*m
    # Nada do espelho fica. As copas e torres cortadas ali somem na bruma nos 10 px de baixo, que só aparecem com a tela em pé.
    N=10;o=a.copy();o[:S]=ceu;k=(np.arange(N)+.5)/N;k=(k*k*(3-2*k))[:,None,None];o[S:S+N]=a[S:S+N]*k+ceu[S-1][None]*(1-k)
    y,x=np.mgrid[0:S+N,0:W];r=np.concatenate([np.ones(S),1-k[:,0,0]])[:,None,None];q=o[:S+N]+BAY[y%4,x%4][...,None]*7*r;q=np.round(q/6)*6;o[:S+N]=np.where(r>.05,q,o[:S+N])
    return Image.fromarray(np.clip(o,0,255).astype(np.uint8))
def hsv(a):
    a=a[...,:3].astype(float)/255;mx=a.max(-1);d=mx-a.min(-1);e=np.maximum(d,1e-6);r,g,b=a[...,0],a[...,1],a[...,2]
    return np.where(mx==r,((g-b)/e)%6,np.where(mx==g,(b-r)/e+2,(r-g)/e+4))*60,np.where(mx>0,d/np.maximum(mx,1e-6),0),mx
def aceso(a,tipo,luz):
    """Pixels do fogo ou do líquido: a cor da luz da peça, viva e clara, mais o miolo quase branco colado nela."""
    h,s,v=hsv(a);c=np.array([[[int(luz[i:i+2],16) for i in(1,3,5)]]]);H=hsv(c)[0][0,0]
    if tipo==F and 250<H<330:m=(np.abs((h-292+180)%360-180)<38)&(v>.55)
    elif tipo==F:m=((h<52)|(h>352))&(s>.5)&(v>.72)&(a[...,0]>185)
    elif H<30:m=((h<52)|(h>350))&(s>.7)&(v>.7)
    elif 190<H<215:m=(h>185)&(h<225)&(s>.12)&(v>.5)
    elif 60<H<100:m=(h>58)&(h<100)&(s>.55)&(v>.42)
    elif 160<H<215:m=(h>150)&(h<215)&(s>.4)&(v>.55)
    else:m=(h>18)&(h<56)&(s>.68)&(v>.66)
    m&=a[...,3]>127;branco=(v>.8)&(s<.55)&(a[...,3]>127)
    for _ in range(4):p=np.pad(m,1);m|=branco&(p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:])
    return m
def junta(m,mi):
    """Só as manchas de `mi` pixels ou mais."""
    H,W=m.shape;v=np.zeros((H,W),bool);o=np.zeros((H,W),bool)
    for y,x in zip(*np.nonzero(m)):
        if v[y,x]:continue
        P=[(y,x)];v[y,x]=1;L_=[]
        while P:
            a,b=P.pop();L_.append((a,b))
            for c,d in((a+1,b),(a-1,b),(a,b+1),(a,b-1),(a+1,b+1),(a-1,b-1),(a+1,b-1),(a-1,b+1)):
                if 0<=c<H and 0<=d<W and m[c,d] and not v[c,d]:v[c,d]=1;P.append((c,d))
        if len(L_)>=mi:
            for a,b in L_:o[a,b]=1
    return o
def chama(P,cx,cy,w,h,k,luz):
    """8 quadros da chama. Aberta, sai da peça e balança solta; dentro da fornalha, a boca escura fica no lugar e o fogo mexe só ali."""
    R=P[cy:cy+h,cx:cx+w].copy();m=junta(aceso(R,F,luz),14);n=8;dentro=k<1;M=3
    yy=np.nonzero(m.any(1))[0];pe=yy[-1];alt=max(6,pe-yy[0]+1);Q=[]
    escuro=np.zeros(4,int)
    if dentro:c=R[m][:,:3].astype(float);u=c@[.3,.59,.11];escuro=np.array([*(np.median(c[u<=np.percentile(u,18)],0)*.86),255]).astype(int)   # a brasa do fundo
    if dentro:permite=np.pad(m,1);permite=permite[1:-1,1:-1]|permite[:-2,1:-1]|permite[1:-1,:-2]|permite[1:-1,2:]
    for i in range(n):
        f=2*math.pi*i/n;S=np.zeros((h+M,w+2*M,4),np.uint8);Y,X=np.mgrid[0:h+M,0:w+2*M];Y=Y-M;X=X-M;r=np.clip((pe-Y)/alt,0,1.4)
        sy=1+(.13 if not dentro else .08)*np.sin(f+X*.35)*r;sX=X-(np.round((2.6*k*alt/30+.6)*r**1.2*np.sin(f+r*4.6)+.9*min(1,alt/20)*r*np.sin(2*f+r*8+1)))
        sY=np.round(pe-(pe-Y)/sy).astype(int);sX=sX.astype(int);ok=(sX>=0)&(sX<w)&(sY>=0)&(sY<h)&(Y<=pe);ok[ok]=m[sY[ok],sX[ok]];S[ok]=R[sY[ok],sX[ok]]
        if dentro:
            z=S[M:,M:M+w];fora=~permite;z[fora]=0;S[:M]=0;S[:,:M]=0;S[:,M+w:]=0
        Q.append(S)
    P[cy:cy+h,cx:cx+w][m]=escuro;return Q,cx-M,cy-M,9
def corre(P,cx,cy,w,h,k,luz):
    """12 quadros do líquido descendo: faixas claras e escuras da própria cor."""
    R=P[cy:cy+h,cx:cx+w];m=junta(aceso(R,L,luz),10);n=12;Q=[];c=R[...,:3].astype(float);lum=c@[.3,.59,.11];v=lum[m];cl=np.median(c[m][v>=np.percentile(v,88)],0);es=np.median(c[m][v<=np.percentile(v,25)],0)
    r=np.random.default_rng(w*h);jx=r.random(w)*2.2;jx=np.repeat(jx[::2],2)[:w];Y,X=np.mgrid[0:h,0:w]
    for i in range(n):
        y=Y-2*i;q=np.sin(2*np.pi*y/24+jx[X]*1.3)+.7*np.sin(2*np.pi*y/12+jx[X]*2.1+1)        # 24 px em 12 quadros: o laço fecha
        o=c.copy();a=q>.75;b=q<-1.0;o[a]=o[a]*(1-.55*k)+cl*.55*k;o[b]=o[b]*(1-.4*k)+es*.4*k
        S=np.zeros((h,w,4),np.uint8);S[m]=np.concatenate([o[m],np.full((m.sum(),1),255)],1).round().astype(np.uint8);Q.append(S)
    return Q,cx,cy,12
def bolhas(P,cx,cy,w,h,k,luz):
    """12 quadros de bolhas subindo no tanque, só onde há líquido."""
    R=P[cy:cy+h,cx:cx+w];m=junta(aceso(R,L,luz),60);ys,xs=np.nonzero(m);x0,x1,y0,y1=np.percentile(xs,4),np.percentile(xs,96),ys.min(),ys.max();cl=np.percentile(R[m][:,:3],97,axis=0)
    r=np.random.default_rng(w*7+h);C=[(x0+(x1-x0)*(i+.5)/7+r.uniform(-2,2),r.uniform(0,24),r.integers(1,3),r.uniform(0,6)) for i in range(7)];Q=[]
    for i in range(12):
        S=np.zeros((h,w,4),np.uint8)
        for x,f,t,z in C:
            for y in np.arange(y1+f-2*i,y0,-24):
                X=int(round(x+1.2*math.sin(y*.3+z)));y_=int(round(y))
                for a in range(t):
                    for b in range(t):
                        if 0<=y_+a<h and 0<=X+b<w and m[y_+a,X+b]:S[y_+a,X+b]=[*cl.astype(int),235]
        Q.append(S)
    return Q,cx,cy,8
FAZ={F:chama,L:corre,B:bolhas}
def anima(cena,C):
    J=le(C['arte']['dados']);S=J['s']
    for o in J['f']:
        if o[0]=='p' and o[1]==1:
            for q in o[3]:
                n=MUDA.get((cena,q[0],q[1]))
                if n is not None:q[1]=n
    if cena in ANIMA:
        folha=np.array(abre(C['arte']['folha']).convert('RGBA'));linhas=[];y=folha.shape[0]+1;W=max(folha.shape[1],1024);novos={}
        for peca,tipo,cx,cy,w,h,k,*luz in ANIMA[cena]:
            sx,sy,sw,sh=S[peca][:4];w=min(w,sw-cx);h=min(h,sh-cy);P=folha[sy:sy+sh,sx:sx+sw];Q,dx,dy,fps=FAZ[tipo](P,cx,cy,w,h,k,luz[0] if luz else S[peca][5][3]);folha[sy:sy+sh,sx:sx+sw]=P
            t=np.concatenate(Q).reshape(len(Q),*Q[0].shape);a=np.nonzero(t[...,3].any(0).any(1))[0];b=np.nonzero(t[...,3].any(0).any(0))[0];t=t[:,a[0]:a[-1]+1,b[0]:b[-1]+1];dx+=b[0];dy+=a[0]
            novos.setdefault(peca,[]).append((t,int(dx),int(dy),fps))
        for i in range(len(J['f'])-1,-1,-1):
            o=J['f'][i]
            if o[0]!='p' or o[1]!=1:continue
            Lq=[]
            for q in o[3]:
                for t,dx,dy,fps in novos.get(q[0],[]):
                    inv=len(q)>3 and q[3];n,h,w=t.shape[:3];id_=len(S);linhas.append(np.concatenate([f[:,::-1] if inv else f for f in t],1));S.append([0,y,w,h,None,None]);y+=h+1
                    Lq.append([id_,n,q[1]+(S[q[0]][2]-dx-w if inv else dx),q[2]+dy,fps,(q[1]//7)%n])
            if Lq:J['f'].insert(i+1,['q',1,0,Lq])
        W=max(W,*(l.shape[1] for l in linhas));G=np.zeros((y,W,4),np.uint8);G[:folha.shape[0],:folha.shape[1]]=folha;yy=folha.shape[0]+1
        for l in linhas:G[yy:yy+l.shape[0],:l.shape[1]]=l;yy+=l.shape[0]+1
        G[G[...,3]==0]=0;C['arte']['folha']=fecha(Image.fromarray(G))
    C['arte']['dados']=grava(J)
def faz(a):
    f,sai=a;s=open(f,encoding='utf8').read();i=s.index('{',re.search(r'const LATERAL_\w+\s*=\s*\{',s).end()-1);j=s.rindex('}')+1;M=json.loads(s[i:j])
    for k,C in M['cenas'].items():
        A=C['arte'];A['horizonte']=fecha(alto(abre(A['horizonte']),C['fundo']));anima(k,C);C['vida']['sons']=SONS.get(k,[])+C['vida']['sons']
        if k in CLARO:
            c=np.asarray(abre(A['chao']).convert('RGBA')).astype(float).copy();c[...,:3]=255*(c[...,:3]/255)**(1/CLARO[k]);A['chao']=fecha(Image.fromarray(np.clip(c,0,255).astype(np.uint8)))
    t=s[:i]+json.dumps(M,separators=(',',':'),ensure_ascii=False)+s[j:];n=os.path.basename(f);open(os.path.join(sai,n),'w',encoding='utf8').write(t);return n,len(s),len(t)
if __name__=='__main__':
    ent,sai,*so=sys.argv[1:];L_=[os.path.join(ent,n) for n in sorted(os.listdir(ent)) if n.startswith('lateral-arte-') and (not so or n[13:-3] in so)]
    with ProcessPoolExecutor() as P:
        for r in P.map(faz,[(f,sai) for f in L_]):print(*r)
