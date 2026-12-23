"""Laços que a régua reprovou (docs/REGUA-DE-ARTE.md, `laco`): parado de só duas poses, volta que salta e golpe sem quadro de meio.
Demônio Pequeno e Monstro de Sangue: parado de 8 quadros, sem quadro repetido, feito do próprio desenho (cada linha sobe e desce um pouco depois da
de baixo). Sátiro Esmeralda: a respiração vai e volta. Ferreiro: quadro de meio entre o martelo na bigorna e o martelo no alto.
Uso: python3 lacos.py [--grava]   sem --grava só faz a folha /tmp/lacos.png e mostra os números da régua."""
import sys,os,json,io,base64,math
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));W=os.path.join(AQUI,'..','..');sys.path.insert(0,os.path.join(W,'ferramentas'))
import regua as R
pi=math.pi
def abre(an,w):im=Image.open(io.BytesIO(base64.b64decode(an['src'].split(',')[1]))).convert('RGBA');return [np.asarray(im.crop((i*w,0,(i+1)*w,im.height))) for i in range(an['n'])]
def fecha(fs):
    S=Image.new('RGBA',(sum(f.shape[1] for f in fs),fs[0].shape[0]));x=0
    for f in fs:S.paste(Image.fromarray(f),(x,0));x+=f.shape[1]
    b=io.BytesIO();S.save(b,'WEBP',lossless=True,quality=100,method=6,exact=True);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def passa(f,d):
    """Leva cada ponto d[y,x] linhas para baixo (inteiro). Quando a peça estica, o vão repete o ponto de cima; quando encolhe, a linha some."""
    H,L=f.shape[:2];o=np.zeros_like(f)
    for x in np.where(f[...,3].any(0))[0]:
        ys=np.where(f[:,x,3])[0];ant=None
        for y in ys:
            Y=y+d[y,x]
            if ant is not None and y-ant[0]==1 and Y-ant[1]==2:o[Y-1,x]=f[ant[0],x]
            if 0<=Y<H:o[Y,x]=f[y,x]
            ant=(y,Y)
    return o
def move(f,dy,dx=None):
    Y,X=np.mgrid[:f.shape[0],:f.shape[1]];o=passa(f,np.floor(dy(X,Y)+.5).astype(int))
    if dx is None:return o
    return passa(o.transpose(1,0,2),np.floor(dx(X,Y)+.5).astype(int).T).transpose(1,0,2)
def caixa(f):ys,xs=np.where(f[...,3]);return xs.min(),ys.min(),xs.max()+1,ys.max()+1
def demonio(a,_):
    x0,y0,x1,y1=caixa(a);H=y1-y0;o=[]
    for i in range(8):
        t=2*pi*i/8                                                          # paira: a cabeça puxa, o cutelo vem atrás; o rabo (à esquerda) balança
        alt=lambda X,Y:1.35*np.sin(t-1.5*np.clip((Y-y0)/H,0,1));rabo=lambda X,Y:np.where((X<x0+11)&(Y>y0+H*.45),1.4*np.sin(t-2.2)*np.clip((x0+11-X)/8,0,1),0)
        o.append(move(a,lambda X,Y:alt(X,Y)+rabo(X,Y)))
    return o
def sangue(a,_):
    x0,y0,x1,y1=caixa(a);H=y1-y0;cx=(x0+x1)/2;o=[]
    for i in range(8):
        t=2*pi*i/8;r=.5-.5*math.cos(t)                                      # respira: o lombo afunda, o pé fica; as garras fecham depois
        o.append(move(a,lambda X,Y:np.clip((y1-4-Y)/(H-4),0,1)*2.6*r+np.where((np.abs(X-cx)>9)&(Y>y0+H*.5)&(Y<y1-3),1.1*np.sin(t-1.3),0),lambda X,Y:np.where(Y>y0+H*.55,np.sign(X-cx)*np.clip((np.abs(X-cx)-7)/6,0,1)*1.2*np.sin(t-.5),0)))
    return o
def satiro(a,_,amp=2.4,cabeca=.34,quadril=.56):
    """Respira: ombro e cabeça sobem em ondas, do quadril para cima, e o pé fica. O sátiro tem 75 px e aparece com 40: 2 px aqui são 1 no jogo."""
    x0,y0,x1,y1=caixa(a);H=y1-y0;o=[]
    for i in range(8):
        t=2*pi*i/8;h=lambda Y:np.clip((y0+H*quadril-Y)/(H*(quadril-cabeca)),0,1)
        o.append(move(a,lambda X,Y:-amp*h(Y)*(.5-.5*np.cos(t-1.0*np.clip((y0+H*quadril-Y)/(H*quadril),0,1))),lambda X,Y:np.where(Y<y0+H*cabeca,.75*np.sin(t-1.5),0)))
    return o
def escala2(a):
    H,L=a.shape[:2];c=(a[...,0].astype(np.int64)<<24)|(a[...,1].astype(np.int64)<<16)|(a[...,2].astype(np.int64)<<8)|a[...,3];c=np.where(a[...,3]>0,c,0)
    P=np.pad(c,1);B,D,F,G=P[:-2,1:-1],P[1:-1,:-2],P[1:-1,2:],P[2:,1:-1];o=np.repeat(np.repeat(c,2,0),2,1);ok=(B!=G)&(D!=F)
    for y,x,q,v in ((0,0,D==B,D),(0,1,B==F,F),(1,0,D==G,D),(1,1,G==F,F)):o[y::2,x::2]=np.where(ok&q,v,c)
    return np.dstack([o>>24&255,o>>16&255,o>>8&255,o&255]).astype(np.uint8)
def gira(f,cx,cy,graus,dx=0,dy=0):
    """Gira em torno de (cx,cy) no sentido do relógio sem borrar: amplia 8x por regra de pixel, gira e lê o centro de cada ponto."""
    g=escala2(escala2(escala2(f)));H,L=f.shape[:2];Y,X=np.mgrid[:H,:L];r=math.radians(-graus);u,v=X+.5-cx-dx,Y+.5-cy-dy
    sx=((u*math.cos(r)-v*math.sin(r)+cx)*8).astype(int);sy=((u*math.sin(r)+v*math.cos(r)+cy)*8).astype(int);ok=(sx>=0)&(sy>=0)&(sx<L*8)&(sy<H*8);o=np.zeros_like(f);o[ok]=g[sy[ok],sx[ok]];return o
def ferreiro(q,_):
    """Entre o descanso (último) e o martelo no alto (primeiro) entra o braço no meio do caminho: antebraço e martelo do último quadro girados no cotovelo."""
    fim=q[-1];H,L=fim.shape[:2];Y,X=np.mgrid[:H,:L];ate=np.full(H,-1)
    for y,x in zip(range(47,60),(51,51,50,50,50,51,51,50,50,49,47,46,46)):ate[y]=x
    braco=(fim[...,3]>0)&(X<=ate[Y])&(X>=30)&((X>=37)|(Y<=59));so=np.where(braco[...,None],fim,0).astype(np.uint8);corpo=np.where(braco[...,None],0,fim).astype(np.uint8)
    c=np.pad(corpo[...,3]>0,1);toca=(c[1:-1,2:]|c[1:-1,:-2]|c[2:,1:-1]|c[:-2,1:-1])&braco&(X>=48);corpo[toca]=(19,19,19,255)       # o corpo ganha contorno onde estava o braço
    v=gira(so,51,53,58,0,-3);m=v[...,3]>0;corpo[m]=v[m];return q+[corpo]
def folha(linhas,arq,S=5,fundo=(74,58,56)):
    T=[]
    for nome,fs in linhas:
        bb=[caixa(f) for f in fs];x0,y0,x1,y1=min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb)
        r=Image.new('RGBA',((x1-x0+3)*len(fs)*S,(y1-y0+2)*S),fundo+(255,))
        for i,f in enumerate(fs):r.alpha_composite(Image.fromarray(f[y0:y1,x0:x1]).resize(((x1-x0)*S,(y1-y0)*S),Image.NEAREST),(i*(x1-x0+3)*S,S))
        T.append(r)
    o=Image.new('RGB',(max(r.width for r in T),sum(r.height+4 for r in T)),(20,20,24));y=0
    for r in T:o.paste(r.convert('RGB'),(0,y));y+=r.height+4
    o.save(arq);return o.size
def mede(nome,fs):
    m=R.laco([Image.fromarray(f) for f in fs]);j={k:v for k,v in R.julga('laco',m,R.le()).items() if v};print('%-14s'%nome,m,'FORA '+str(j) if j else 'dentro');return m
if __name__=='__main__':
    grava='--grava' in sys.argv;prova=[]
    for arq,ini,lista in (('olymp.js','out.restored={',(('tiny',demonio),('blood',sangue))),('sprites-additions.js','',(('w_satyr1',satiro),('w_satyr3',satiro),('w_blacksmith',ferreiro)))):
        c=os.path.join(W,arq);s=open(c,encoding='utf8').read()
        for id,faz in lista:
            p=s.index('"%s":{'%id,s.index(ini) if ini else 0)+len(id)+3;k,fim=json.JSONDecoder().raw_decode(s[p:]);an=k['anims']['idle'];a=abre(an,k['w']);mede(id+' antes',a)
            if an['n']==8:print(id,'já está com o laço novo');continue
            n=faz(a if faz is ferreiro else a[0],k);mede(id+' agora',n);prova+=[(id,a),(id,n)]
            if grava:an['n']=len(n);an['src']=fecha(n);s=s[:p]+json.dumps(k,separators=(',',':'),ensure_ascii=False)+s[p+fim:]
        if grava:open(c,'w',encoding='utf8').write(s)
    if prova:print(folha(prova,'/tmp/lacos.png'))
