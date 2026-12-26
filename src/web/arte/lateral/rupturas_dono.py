"""Mapas das quests do 10 ao 45: os sete mundos que o dono mandou em 25/12/2026 (Rupterya-Codigo-Leve.zip, pasta cenas/), quatro trechos cada um.
A arte é dele e fica como veio; aqui só entram os retoques que a revisão pediu, um por função, para ficar no padrão dos nossos mapas.
Desde 26/12/2026 os arquivos lateral-arte-rx-*.js do jogo são os do pacote Rupturas_Compacto, com retoques_do_pacote.py: este script refaz a arte anterior.
Uso: python3 -I arte/lateral/rupturas_dono.py <pasta cenas do pacote> [mundos]      gera ../../lateral-arte-rx-<mundo>.js"""
import sys,os,re,json,base64,io
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
MUNDOS='gosma ambar pedra opera sol mar luas'.split()
class Cena:
    def __init__(s,d): s.d=d;s.arte=d['arte'];s.mudou={}
    def img(s,n):
        if n not in s.mudou: s.mudou[n]=np.asarray(Image.open(io.BytesIO(base64.b64decode(s.arte[n].split(',')[1]))).convert('RGBA')).astype(float)
        return s.mudou[n]
    def dados(s):
        a=np.asarray(Image.open(io.BytesIO(base64.b64decode(s.arte['dados'].split(',')[1]))).convert('RGBA')).reshape(-1,4)[:,:3].reshape(-1);return json.loads(bytes(a[a>0].tolist()).decode('latin1'))
    def grava_dados(s,D):
        b=json.dumps(D,separators=(',',':'),ensure_ascii=True).encode();w=128;h=-(-len(b)//(3*w));a=np.zeros((h*w*3,),np.uint8);a[:len(b)]=list(b);o=np.full((h*w,4),255,np.uint8);o[:,:3]=a.reshape(-1,3)
        f=io.BytesIO();Image.fromarray(o.reshape(h,w,4),'RGBA').save(f,'PNG',optimize=True);s.arte['dados']='data:image/png;base64,'+base64.b64encode(f.getvalue()).decode()
    def fecha(s):
        for n,a in s.mudou.items():
            f=io.BytesIO();Image.fromarray(np.clip(a+.5,0,255).astype(np.uint8),'RGBA').save(f,'WEBP',lossless=True,**(dict(quality=10,method=0) if 'RAPIDO' in os.environ else dict(quality=100,method=6)));s.arte[n]='data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
def ruido(h,w,passo,semente):
    r=np.random.default_rng(semente).random((h//passo+3,w//passo+3));return np.asarray(Image.fromarray((r*255).astype(np.uint8)).resize((w+2*passo,h+2*passo),Image.BICUBIC)).astype(float)[passo:passo+h,passo:passo+w]/255
def cobre(c,x0,x1,de,y0=92,borda=26,semente=1,y1=999):
    """Troca um pedaço do chão (px da imagem) por outro do mesmo chão, a partir da coluna `de`, com a emenda serrilhada em pedaços de 2 px."""
    a=c.img('chao');h=a.shape[0];w=x1-x0;X=np.arange(w)[None,:];d=np.minimum(X,w-1-X)/borda+(ruido(h,w,14,semente)-.5)*1.3;m=(d>.5)&(np.arange(h)[:,None]>=y0)&(np.arange(h)[:,None]<=y1)
    o=a[:,x0:x1].copy();n=a[:,de:de+w];o[m]=n[m];a[:,x0:x1]=o
def sem_neve(c,luz=1.05):
    """Manchas brancas e lisas (vieram do chão do Cume): no lugar entra o próprio chão, um pouco mais claro."""
    a=c.img('chao');v=a[...,:3];m=(v.min(2)>np.interp(np.arange(a.shape[0]),[205,222,268],[192,158,112])[:,None])&(v.max(2)-v.min(2)<26)&(a[...,3]>0);m[:95]=False
    g=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(7)))>0;falta=g.copy();W=a.shape[1];o=a.copy()
    for sobe in (0,46,74,-38):
        L=np.clip(np.arange(a.shape[0])-sobe,0,a.shape[0]-1)
        for d in (331,-331,517,-517,743,-743,911,-911,170,-170):
            X=np.arange(W)+d;ok=(X>130)&(X<W-130);X=np.clip(X,0,W-1);b=a[L][:,X];pode=falta&ok[None,:]&~g[L][:,X]&(b[...,3]>0)&(b[...,:3].min(2)>np.interp(np.arange(a.shape[0]),[205,240],[104,50])[:,None]);o[pode]=b[pode]*np.array([luz,luz,luz,1]);falta&=~pode
    a[:]=o;return falta.sum()
def sem_morros(c):
    """Os morros cinzentos meio transparentes acabavam em corte reto na frente do fundo (Mar, trechos 1 a 3)."""
    D=c.dados();D['f']=[o for o in D['f'] if o[:2]!=['c','margem']];c.grava_dados(D);c.arte.pop('margem')
def tampa(c):      # a comporta de madeira lia como um retângulo no chão
    cobre(c,1110,1436,1640,y0=116,semente=3);a=c.img('chao');h=a.shape[0];w=236;o=a[:,1174:1410].copy();n=a[:,926:926+w];X=np.arange(w)[None,:];Y=np.arange(h)[:,None]
    m=(np.minimum(np.minimum(X,w-1-X)/10,(128-Y)/8)+(ruido(h,w,10,5)-.5)*1.6>.5)&(Y>=88);m[:112,26:82]=False;m[:100,146:154]=False;m[84:114,216:]=False;o[m]=n[m];a[:,1174:1410]=o      # o ralo e o poste ficam
def remenda(c,m,passos):
    """Cada ponto da máscara vira o chão (ou o vazio) de `passos` adiante, no primeiro lugar que não está na máscara."""
    a=c.img('chao');h,w=m.shape;falta=m.copy();o=a.copy()
    for dx,dy in passos:
        X=np.arange(w)+dx;Y=np.arange(h)+dy;ok=((X>=0)&(X<w))[None,:]&((Y>=0)&(Y<h))[:,None];X=np.clip(X,0,w-1);Y=np.clip(Y,0,h-1);pode=falta&ok&~m[Y][:,X];o[pode]=a[Y][:,X][pode];falta&=~pode
    a[:]=o
def caixa(c,*R):
    m=np.zeros(c.img('chao').shape[:2],bool)
    for x0,x1,y0,y1 in R:m[y0:y1,max(0,x0):x1]=True
    return m
def incha(m,n):return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(n)))>0
def topo(c,n='ceu'):
    """Celular em pé: o alto da pintura acabava numa faixa escura de corte reto. Agora a cor do alto do céu sobe e escurece aos poucos, sem repetir figura."""
    a=c.img(n);L=np.arange(41);k=np.ones(81)/81;l=np.median(a[41:46,:,:3],0);l=np.stack([np.convolve(np.pad(l[:,i],40,'wrap'),k,'valid') for i in range(3)],1);r=ruido(41,a.shape[1],10,4)
    m=((40-L)[:,None]/5+(r-.5)*1.2>.45)[...,None];g=np.interp(L,[4,40],[.06,1])[:,None]*(1+(ruido(41,a.shape[1],3,9)-.5)*.16);a[:41,:,:3]=np.where(m,l[None],a[41][None,:,:3])*g[...,None]
def sem_retalho(c):
    """Celular em pé: os trapos do alto acabavam em topo reto, soltos no céu."""
    b=c.img('recorte');n,_=ndimage.label(b[...,3]>0,np.ones((3,3)))
    for j,o in enumerate(ndimage.find_objects(n)):
        if o[0].start==0 and o[0].stop<=32:b[n==j+1]=0
def topo_ceu(c,n='vale'):
    """No Vale o céu pintado já está atrás: a mata do fundo se desfaz em pontilhado."""
    a=c.img(n);h=74;r=ruido(h,a.shape[1],22,8)*.55+np.indices((h,a.shape[1])).sum(0)%2*.12+.17;f=np.interp(np.arange(h),[41,h-1],[0,1])[:,None];a[:h][...,3]=np.where(f>r,a[:h][...,3],0)
def sem_brilho(c):D=c.dados();D['f']=[o for o in D['f'] if o[0]!='q'];c.grava_dados(D)      # o brilho de água, laranja, sobre chão seco
def palmeiras(c):D=c.dados();[o.__setitem__(5,1) for o in D['f'] if o[:2]==['c','mata']];c.grava_dados(D)      # opacas
def ilhas(m,junta=1):
    n,_=ndimage.label(incha(m,2*junta+1) if junta>1 else m,np.ones((3,3)));n=np.where(m,n,0);return [n==i for i in np.unique(n) if i]
def preenche(c,m):
    """Mancha pequena no chão: entra o pedaço do próprio chão cuja beira casa melhor com a do lugar, com a cor acertada."""
    a=c.img('chao');H,W=m.shape;r=np.random.default_rng(7);fora=incha(m,3)
    for o in ilhas(m,4):
        y,x=np.where(o);v=incha(o,9)&~fora&(a[...,3]>0);vy,vx=np.where(v);D=[(d,q) for d in (-410,410,-820,820) for q in (0,)]+[(int(p),int(q)) for p,q in zip(r.integers(-420,420,700),r.integers(-7,8,700)) if abs(p)>x.max()-x.min()+6];melhor=None
        for dx,dy in D:
            if vx.min()+dx<131 or vx.max()+dx>W-132 or vy.max()+dy>=H or fora[vy+dy,vx+dx].any() or (a[y+dy,x+dx,3]<255).any() or (a[vy+dy,vx+dx,3]<255).any():continue
            e=a[vy,vx,:3]-a[vy+dy,vx+dx,:3];t=np.median(e,0);n=np.abs(e-t).mean()+np.abs(t).max()*.12
            if melhor is None or n<melhor[0]:melhor=(n,dx,dy,t)
        if melhor:_,dx,dy,t=melhor;a[y,x,:3]=a[y+dy,x+dx,:3]+t
OURO,OURO_ESCURO,TINTA=(236,190,92),(176,118,48),(16,10,20)
def cortinas(c,*X):
    """As cortinas estavam soltas no horizonte: cada uma ganha a vara de ouro, com dois pés. As partituras, retas como ícone de tela, deitam no chão."""
    a=c.img('chao');v=a[...,:3];J=caixa(c,*[(x+90,x+250,t+13,150) for x,t in X]);papel=J&(v[...,0]>150)&(v[...,0]-v[...,2]>50)&(v[...,1]-v[...,2]>14);barra=v[...,0]>218;papel=ndimage.binary_closing(papel&~barra,np.ones((3,3)))&J&~barra
    F=[]
    for o in ilhas(papel):
        y,x=np.where(o)
        if x.max()-x.min()==12 and y.max()-y.min()==6 and o.sum()>84:F.append((x.min(),y.min(),a[y.min():y.max()+1,x.min():x.max()+1,:3].copy()))
    preenche(c,papel)
    for x,y,f in F:
        for n,l in enumerate((0,1,2,3,6)):a[y+1+n,x+4-n:x+17-n,:3]=f[l]
        a[y+6,x:x+14,:3]*=.62;a[y+2:y+6,x+17-np.arange(1,5),:3]*=.62
    for x,t in X:
        X0=x+130;pe=t+27
        a[t-3:t+1,X0-3:X0+55]=[*TINTA,255];a[t-2,X0-3:X0+55,:3]=OURO;a[t-1,X0-3:X0+55,:3]=OURO_ESCURO;a[t+1,X0:X0+52,:3]*=.6
        for q in range(X0+3,X0+52,9):a[t-2:t+2,q:q+2]=[*OURO,255]
        for q in (X0-4,X0+52):
            a[t-7:pe+2,q-1:q+5]=[*TINTA,255];a[t-6:pe,q,:3]=OURO;a[t-6:pe,q+1:q+4,:3]=OURO_ESCURO;a[t-6:pe,q+3,:3]=(112,70,34);a[t-6,q:q+4,:3]=OURO;a[t-3:t+1,q:q+4,:3]=OURO;a[t-3,q:q+4,:3]=TINTA
            a[pe-2:pe+2,q-2:q+6]=[*TINTA,255];a[pe-1,q-1:q+5,:3]=OURO;a[pe,q-1:q+5,:3]=OURO_ESCURO
def opera2(c):q=c.img('chao')[118:130,188:206,:3];q[q[...,0]>218]*=.86;cortinas(c,(5,92),(791,87),(1575,93))      # a partitura clara demais não era vista como papel
def postes(c,*X):
    """O tronco cravado no coral era um retângulo de alto e pé retos: o alto lasca, a madeira ganha veio e o pé entra nas pedras."""
    a=c.img('chao')
    for n,x in enumerate(X):
        X0=x+131;X1=X0+11;y,_=np.where((np.abs(a[60:114,X0+1:X0+8,:3]-(86,48,66)).max(2)<3)&(a[60:114,X0+1:X0+8,3]>0));t,b=y.min()+60,y.max()+60;r=np.random.default_rng(x)
        corte=np.roll([5,3,1,0,1,3,2,4,6,5,7,6],n%2)+r.integers(0,2,12);dentro=a[t:b+1,X0:X1+1]
        for i,q in enumerate(range(X0,X1+1)):
            a[t-1:t+corte[i],q,3]=0;z=t+corte[i];a[z,q]=[*TINTA,255];a[z+1,q]=[132,84,88,255] if i<7 else [86,48,66,255]
        for i in (3,5,6,8,10):
            for z in range(t+9+int(r.integers(0,4)),b-3,8):
                k=int(r.integers(3,7));u=a[z:z+k,X0+i,:3];e=np.abs(u-(86,48,66)).max(1)<3;u[e]=(62,33,52);u[~e&(u.max(1)<40)]=(40,24,42)
        for i,(d,l,h) in enumerate(((-3,8,4),(3,9,5),(9,7,4))):
            for u in range(l):
                k=round(h*(1-((u-(l-1)/2)/(l/2))**2)**.5)+1;q=X0+d+u;z=b+2;a[z-k:z+1,q]=[28,24,40,255];a[z-k,q]=[*TINTA,255]
                if k>2:a[z-k+1,q]=[78,73,88,255] if u<l*.6 else [47,43,59,255]
                if k>3:a[z-k+2,q]=[47,43,59,255]
def raizes(c,*R,tinta=False):
    """As raízes eram contas soltas e liam como aranha: as contas se juntam numa raiz só, com luz em cima e sombra embaixo."""
    a=c.img('chao');v=a[...,:3]
    for x0,x1 in R:
        B=caixa(c,(x0+122,min(x1+140,a.shape[1]-2),74,140));M=B&(np.abs(v-(118,118,150)).max(2)<4)&(a[...,3]>0)
        if tinta:      # o piso tem a mesma cor: fica só a conta cercada de tinta
            n,k=ndimage.label(M);preto=v.max(2)<60
            for i in range(1,k+1):
                o=n==i;b=ndimage.binary_dilation(o)&~o;M&=~o|(preto[b].mean()>.5)
        F=(ndimage.binary_closing(M,np.ones((3,3)))|M)&B;n,k=ndimage.label(F,np.ones((3,3)));T=np.bincount(n.ravel());T[0]=0;g=T.argmax();dentro=n==g;resta=[i for i in range(1,k+1) if i!=g and T[i]>1]
        while resta:
            d,(iy,ix)=ndimage.distance_transform_edt(~dentro,return_indices=True);i=min(resta,key=lambda i:d[n==i].min());o=n==i;m=d[o].min();resta.remove(i)
            if m>13:continue
            y,x=[int(q[d[o].argmin()]) for q in np.where(o)];Y,X=int(iy[y,x]),int(ix[y,x])
            for t in np.linspace(0,1,int(m)*2+2):p,q=round(y+(Y-y)*t),round(x+(X-x)*t);o[p:p+2,q:q+2]=True
            dentro|=o
        fura,k=ndimage.label(~dentro);T=np.bincount(fura.ravel());F=dentro|(T[fura]<26);fora=~F;fundo=ndimage.distance_transform_edt(F);g=ruido(*F.shape,5,abs(x0+3));a[F&~M]=[118,118,150,255];veio=F&(fundo>1)&(((np.indices(F.shape)*np.array([5,2])[:,None,None]).sum(0)+(g*16).astype(int))%11<2);a[veio,:3]=(94,93,125);a[F&(fundo>1)&~veio&(g>.68),:3]=(134,134,164);cima=F&~np.roll(F,1,0);baixo=F&~np.roll(F,-1,0)&np.roll(F,1,0);a[cima,:3]=(150,150,178);a[baixo,:3]=(84,83,114);a[incha(F,3)&fora]=[15,11,28,255]
        if tinta:      # lascas de tinta soltas na ponta
            perto=B&(ndimage.distance_transform_edt(~F)<36);perto[np.where(F)[0].max()+5:]=False;n,k=ndimage.label(perto&(v.max(2)<60)&~incha(F,3),np.ones((3,3)));T=np.bincount(n.ravel());m=(n>0)&(T[n]<45)
            if m.any():preenche(c,incha(m,3)&(a[...,3]>0)&~incha(F,3))
        sobra=M&~F;preenche(c,incha(sobra,3)&(a[...,3]>0)&~incha(F,3)) if sobra.any() else None
def divisa(c,*R):
    """A linha clara entre dois pisos lembrava área de golpe: vira sulco escuro."""
    a=c.img('chao');v=a[...,:3];b=np.asarray(Image.fromarray(np.clip(v,0,255).astype(np.uint8)).filter(ImageFilter.MedianFilter(17))).astype(float);d=v.mean(2)-b.mean(2);J=caixa(c,*[(x0+125,x1+135,106,262) for x0,x1 in R]);n,_=ndimage.label(J&(d>26),np.ones((3,3)));T=np.bincount(n.ravel());m=J&(d>11)&incha((n>0)&(T[n]>22),5);v[m]=b[m]*.74
def luas3(c):raizes(c,(-25,91),tinta=True);raizes(c,(515,639),(1030,1168),(1492,1638),(1968,2110));preenche(c,caixa(c,(1686,1719,130,151)))
def luas2(c):raizes(c,(35,158),tinta=True);raizes(c,(502,639),(971,1103),(1505,1637),(2014,2130));divisa(c,(0,370),(690,880),(1170,1400))
def mar2(c):
    sem_morros(c);postes(c,337,542,795,1093,1350,1591,1827);r=np.random.default_rng(4);m=caixa(c)
    for y in range(137,193,4):m[y:y+4,1694:1697+int(r.integers(2,15))]=True
    remenda(c,m,[(-26,0),(-52,0)])
def poeira(c):
    """Ponta de rachadura desenhada por cima do fundo, no ar."""
    a=c.img('chao');n,_=ndimage.label(a[...,3]>0,np.ones((3,3)));T=np.bincount(n.ravel());a[(n>0)&(T[n]<30),3]=0
def pedra2(c):
    a=c.img('chao');a[60:86,604:633,3]=0;a[60:86,1404:1421,3]=0;a[84:95,1409:1425,3]=np.where(a[84:95,1409:1425,0]-a[84:95,1409:1425,2]>25,0,a[84:95,1409:1425,3]);sem_neve(c);remenda(c,caixa(c,(2088,2165,238,262)),[(-90,0),(90,0),(-140,0)]);cobre(c,580,664,490,y0=96,y1=114,borda=9,semente=6);poeira(c);sem_brilho(c)
def pedra4(c):c.img('chao')[64:86,2035:2049,3]=0;poeira(c);sem_brilho(c)
def faz(*F):return lambda c:[f(c) for f in F]
RETOQUES={k:faz(topo) for k in ('rx_%s%d'%(m,i) for m in MUNDOS for i in (1,2,3,4))}
def mais(k,*F):RETOQUES['rx_'+k]=faz(*F,topo)
mais('gosma2',lambda c:divisa(c,(395,510),(860,970),(1380,1540)));mais('gosma3',tampa)
RETOQUES.update(rx_ambar1=topo_ceu,rx_ambar2=faz(topo_ceu,sem_brilho),rx_ambar3=topo_ceu);mais('ambar4',palmeiras)
mais('pedra1',sem_brilho);mais('pedra2',pedra2);mais('pedra3',sem_brilho);mais('pedra4',pedra4)
for k,X in dict(opera1=((304,86),(1067,88),(1759,88)),opera3=((506,89),(1250,87),(1992,92)),opera4=((291,87),(1064,94),(1806,87))).items():mais(k,lambda c,X=X:cortinas(c,*X))
mais('opera2',opera2)
mais('mar1',sem_morros,lambda c:postes(c,356,558,820,1057,1280,1529,1846));mais('mar2',mar2);mais('mar3',sem_morros,lambda c:postes(c,288,604,800,1063,1297,1566,1799));mais('mar4',lambda c:postes(c,332,564,812,1080,1593,1775))
mais('luas1',lambda c:raizes(c,(-1,107),(543,695),(1047,1157),(1488,1611),(1968,2110)));mais('luas2',luas2);mais('luas3',luas3);mais('luas4',lambda c:raizes(c,(17,122),(515,645),(1045,1168),(1532,1655),(1953,2110)))
for k in ('pedra1','pedra2','pedra3','pedra4','mar1','mar2','mar3','mar4','ambar4'):RETOQUES['rx_'+k]=faz(RETOQUES['rx_'+k],sem_retalho)
def salva(origem,m):
    s=open(os.path.join(origem,'lateral-arte-rx-%s.js'%m),encoding='utf8').read();i=s.index('{',s.index('const LATERAL_RX_'));d,_=json.JSONDecoder().raw_decode(s[i:])
    for k,c in d['cenas'].items():
        C=Cena(c);RETOQUES[k](C);C.fecha()
    open(os.path.join(WEB,'lateral-arte-rx-%s.js'%m),'w',encoding='utf8').write('// Mapa do dono (25/12/2026), com os retoques de arte/lateral/rupturas_dono.py. Não editar à mão.\nconst LATERAL_RX_%s=%s;\n'%(m.upper(),json.dumps(d,ensure_ascii=False,separators=(',',':'))))
if __name__=='__main__':
    for m in sys.argv[2:] or MUNDOS: salva(sys.argv[1],m);print(m,os.path.getsize(os.path.join(WEB,'lateral-arte-rx-%s.js'%m))//1024,'KB')
