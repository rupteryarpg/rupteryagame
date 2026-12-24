# Depot do salão: o baú da conta, encostado na parede entre a bancada da Alquimista e o pilar do Ferreiro.  python3 depot.py  desenha e grava
# depot-arte.js. Mesma receita do baú do Covil (dungeon_entradas.bau): tábuas com veio, cintas de ferro com rebite, latão e contorno escuro,
# com as paletas do salão (casa.py). 1 px da arte = 1 px do jogo; o herói (40 px) é a régua e o baú fechado bate no peito dele.
# Seis quadros lado a lado: fechado, três da tampa subindo, aberto e aberto com o brilho mais forte. A última linha é o pé.
import sys,io,json,base64
from pecas import *
L_,A_=60,58 # largura e altura do quadro; o corpo tem 52 px e a tampa aberta sobe até o alto
MAD=pal('1a0f12 2f1a18 4a2a1f 6a3d28 8a5433 a76c40 c48a54 dcab74');FE=pal('0d0d14 1c1e29 2f3340 484e5d 687182 8f9aa6 c0cbd2');LAT=pal('3a2010 6e431c a8702a dba648 f6d784 fff6cc')
BRI=pal('5a2408 a84a10 e8860f ffbe3a ffe98c fffbe0');VEL=pal('1c0a14 34101e 541a2a 7a2836 a04048')
yy,xx=np.mgrid[0:A_,0:L_].astype(float);MX=(L_-1)/2
X0,X1,Y0,Y1=5,55,33,56 # corpo: colunas X0 a X1, da boca (Y0) ao pé (Y1)
def pinta(o,m,t,p,pt=.14):o[m]=tinta(np.clip(t,.03,.98),p,pt)[m]
def veio(w,h,seed,k=.30):return (ruido(w,h,15,1.5,seed)-.5)*k+(ruido(w,h,4,1.1,seed+1)-.5)*k*.55
def cinta(o,m,x0,x1,claro=0.,seed=7):
    """tira de ferro batido: quina clara de um lado, escura do outro, com rebites de latão"""
    z=m&(xx>=x0)&(xx<x1);t=.46+claro+(ruido(L_,A_,3,3,seed)-.5)*.22-.05*(xx-x0);t=np.where(xx==x0,t+.24,t);t=np.where(xx==x1-1,t-.24,t);pinta(o,z,t,FE,.10);return z
def rebite(o,x,y):
    if o[y,x,3]:o[y,x,:3]=LAT[3];o[y-1,x,:3]=LAT[5] if o[y-1,x,3] else 0;o[y+1,x,:3]=FE[0]
def corpo(o,luz=0.):
    m=(xx>=X0)&(xx<X1)&(yy>=Y0)&(yy<Y1);tab=np.floor((yy-Y0)/7.6);t=.55-.012*(yy-Y0)-.10*np.abs((xx-24)/31.)**2+veio(L_,A_,21)+(np.array([.05,-.04,.02,-.05])[np.clip(tab.astype(int),0,3)])+luz*np.clip(1-(yy-Y0)/9.,0,1)
    f=(yy-Y0)%7.6;t=np.where(f<1,t-.34,t);t=np.where((f>=1)&(f<2),t+.12,t);r=np.random.RandomState(5)
    for x,y in ((21,41),(38,49),(29,36),(17,51)):d=np.hypot((xx-x)/2.6,(yy-y)/1.3);t=np.where(d<1,t-.22,np.where(d<1.7,t+.06,t)) # nós
    pinta(o,m,t,MAD)
    for a,b in ((X0+5,X0+11),(X1-11,X1-5)):
        cinta(o,m,a,b)
        for y in (Y0+5,Y0+12,Y0+19):rebite(o,(a+b)//2,y)
    # cantoneiras de latão no pé, e os pés de ferro
    for s,x in ((1,X0),(-1,X1-1)):
        for j in range(9):
            for i in range(9-j):
                y=Y1-1-i;c=x+s*j
                if i+j<9:o[y,c,:3]=LAT[2] if (i+j)<7 else LAT[1];o[y,c,3]=255
        for j in range(8):o[Y1-9+j+(0),x+s*(0),:3]=LAT[4 if s>0 else 2]
        o[Y1-5,x+s*3,:3]=LAT[5];o[Y1-4,x+s*3,:3]=LAT[0]
    z=m&(yy>=Y1-2);pinta(o,z&(o[...,3]>0)&(xx>=X0+9)&(xx<X1-9),.34+(yy==Y1-2)*.22,FE,.0)
def beira(o,y,claro=0):
    """filete de latão da boca do baú"""
    m=(xx>=X0-1)&(xx<X1+1)&(yy>=y)&(yy<y+3);t=np.where(yy==y,.86,np.where(yy==y+1,.58,.24))+claro+(ruido(L_,A_,7,2,33)-.5)*.16-.10*((xx-20)/36.)**2;pinta(o,m,t,LAT,.0)
def fecho(o,y,solto=False):
    """chapa da fechadura com o escudo do jogo, a argola e o buraco da chave"""
    x=int(MX+.5);c=[(-5,0,11),(-5,1,11),(-5,2,11),(-5,3,11),(-5,4,11),(-4,5,9),(-4,6,9),(-3,7,7),(-2,8,5),(-1,9,3)]
    for a,j,n in c:
        for i in range(n):o[y+j,x+a+i]=(*LAT[3 if j<5 else 2],255)
        o[y+j,x+a,:3]=LAT[4];o[y+j,x+a+n-1,:3]=LAT[1]
    o[y,x-5:x+6,:3]=LAT[5];o[y,x+3:x+6,:3]=LAT[4]
    for a,b in ((0,2),(-1,3),(0,3),(1,3),(0,4),(0,5),(0,6)):o[y+b,x+a,:3]=FE[0]
    for a in (-4,4):o[y+1,x+a,:3]=LAT[0]
    if not solto: # argola do cadeado, por cima da beira
        for a,b in ((-3,-1),(-3,-2),(-2,-3),(-1,-4),(0,-4),(1,-4),(2,-3),(3,-2),(3,-1)):o[y+b,x+a]=(*FE[5 if a<1 else 3],255)
def tampa(o,alto,base_,esc=0.,seed=11,dentro=False):
    """tampa abaulada vista de frente: `alto` px de altura acima de `base_`. dentro: o forro, quando ela já virou"""
    u=np.clip((xx-MX)/((X1-X0)/2.+.6),-1,1);arco_=base_-alto*np.sqrt(np.clip(1-np.abs(u)**5,0,1));m=(yy>=arco_)&(yy<base_)&(np.abs(u)<1)
    v=np.clip((yy-arco_)/max(1.,alto),0,1)
    if dentro:
        t=.52-.34*v+veio(L_,A_,seed,.16);pinta(o,m,t-esc,VEL,.16);b=m&~nd.binary_erosion(m,iterations=3)&(yy<base_-1);pinta(o,b,.62-.3*v-esc+veio(L_,A_,seed+3,.2),MAD)
        for a in range(X0+8,X1-6,8): # capitonê do forro
            for j,y in enumerate(range(int(base_-alto)+6,int(base_)-3,5)):
                x=a+(j%2)*4
                if x<X1-5 and m[y,x] and not b[y,x]:o[y,x,:3]=LAT[2];o[y+1,x,:3]=VEL[0]
        return m
    faixa=np.floor(v*3.2);t=.80-.42*v**1.3+veio(L_,A_,seed)-esc+np.array([.02,-.03,.03,-.02])[np.clip(faixa.astype(int),0,3)];g=(v*3.2)%1.;t=np.where((g<.14)&(v>.2),t-.26,t);t=np.where((g>=.14)&(g<.28)&(v>.2),t+.08,t);t-=.10*np.abs(u)**4
    pinta(o,m,t,MAD)
    for a,b in ((X0+5,X0+11),(X1-11,X1-5)):
        z=m&(xx>=a)&(xx<b);q=.74-.40*v+(ruido(L_,A_,3,3,seed+5)-.5)*.2-esc;q=np.where(xx==a,q+.18,q);q=np.where(xx==b-1,q-.24,q);pinta(o,z,q,FE,.10)
        if alto>9:
            for y in (int(base_-alto*.30),int(base_-alto*.72)):rebite(o,(a+b)//2,y)
    # luar da janela na quina de cima, claridade da forja à esquerda
    top=m&~np.roll(m,1,0);top[0]=0;q=top&(np.abs(u)<.93);o[q,:3]=(o[q,:3]*.45+pal('b9c8e6')[0]*.55*(1-.35*(xx[q]>MX)[:,None])).clip(0,255).astype(np.uint8);return m
def tesouro(o,y,f):
    """o que aparece dentro: um clarão de ouro, um rolo, o punho de uma espada, uma poção e jóias"""
    m=(xx>=X0+2)&(xx<X1-2)&(yy>=y-1)&(yy<Y0+1);d=np.hypot((xx-MX)/27.,(yy-Y0-1)/(8.+3*f));pinta(o,m,1.10*f-d*.62+(ruido(L_,A_,4,3,41)-.5)*.25,BRI,.35)
def coisas_dentro(o):
    # espada em pé, de punho para cima: pomo, punho de couro, guarda e o começo da lâmina
    x=17;o[17:20,x-1:x+3]=(*LAT[3],255);o[17,x:x+2,:3]=LAT[5];o[19,x+1:x+3,:3]=LAT[1]
    for y in range(20,26):o[y,x:x+2]=(*(pal('a5523c') if y%2 else pal('6a2f26'))[0],255);o[y,x+1,:3]=pal('4a1d1a')[0]
    o[26:28,x-4:x+6]=(*LAT[3],255);o[26,x-4:x+4,:3]=LAT[5];o[27,x+3:x+6,:3]=LAT[1];o[28:33,x-1:x+3]=(*FE[5],255);o[28:33,x,:3]=FE[6];o[28:33,x+2,:3]=FE[3]
    # pergaminho enrolado, com a fita vermelha
    P=pal('6a4a2a b0844c dcb980 f4e4b8')
    for i in range(13):
        a=25+i;y=29-i//3
        for j in range(5):o[y-3+j,a]=(*P[(3,3,2,1,0)[j]],255)
    o[25:30,24:26]=(*P[1],255);o[26:29,24,:3]=P[0];o[21:26,38]=(*P[1],255)
    for j in range(5):o[25+j,31,:3]=pal('c8362e')[0];o[25+j,32,:3]=pal('7e1c1c')[0]
    # poção azul de bojo redondo
    G=pal('163a68 2a74ba 58b4ee d8f4ff');o[18:20,43:46]=(*pal('b07c48')[0],255);o[19,43:46,:3]=pal('7a4c28')[0];o[20:23,43:46]=(*G[3],255);o[20:23,45,:3]=G[2]
    d=np.hypot((xx-44)/4.6,(yy-27)/4.4);m=d<1;o[m]=np.append(G[1],255);o[m&(yy<25),:3]=G[2];o[m&((xx-44)+(yy-27)>3.4),:3]=G[0];o[24:27,42]=(*G[3],255);o[24,43]=(*G[3],255)
    r=random.Random(9)
    for i in range(44): # moedas na boca, por cima do que está guardado
        a=r.randrange(X0+3,X1-5);y=int(33-3.4*r.random()*math.sin(math.pi*(a-X0)/50.));c=r.choice((2,3,3,4));o[y:y+2,a:a+3]=(*LAT[c],255);o[y,a:a+2]=(*LAT[min(5,c+1)],255)
    for a,y,c in ((23,31,'ff5a6c'),(38,30,'7cec84'),(11,31,'d79bff')):o[y-1:y+2,a:a+3]=(*pal(c)[0],255);o[y-1,a]=(255,255,255,255);o[y+1,a+2,:3]=(pal(c)[0]*.55).astype(np.uint8)
def quadro(k):
    o=vazio(L_,A_)
    if k==0:tampa(o,16,Y0+1);corpo(o);beira(o,Y0-1);fecho(o,Y0-1)
    elif k<3:
        f=(0,3,7)[k];y=Y0+1-f;b=vazio(L_,A_);z=(xx>=X0+2)&(xx<X1-2)&(yy>=y-1)&(yy<Y0+1);pinta(b,z,1.0-np.abs((xx-MX)/40.)**2*.9+(ruido(L_,A_,5,3,41)-.5)*.3,BRI,.35);cola(o,b,0,0);tampa(o,(0,15,12)[k],y,(0,0,.06)[k]);t=vazio(L_,A_);beira(t,y-2,-.1);cola(o,t,0,0);corpo(o,.10*k);beira(o,Y0-1,.1);fecho(o,Y0-1,True)
    else:
        tampa(o,11 if k==3 else 23,Y0-1,.10 if k==3 else 0,dentro=True) # presa na beira de trás: primeiro baixa, vista de quina; depois em pé
        t=vazio(L_,A_);b=(xx>=X0+1)&(xx<X1-1)&(yy>=Y0-7)&(yy<Y0+1);d=np.hypot((xx-MX)/30.,(yy-Y0-1)/(9.+2*(k==5)));pinta(t,b&(d<1),(1.12 if k==5 else 1.0)-d*.75+(ruido(L_,A_,4,3,41)-.5)*.2,BRI,.4);cola(o,t,0,0)
        if k>3:coisas_dentro(o)
        corpo(o,.16+.06*(k==5));beira(o,Y0-1,.16);fecho(o,Y0-1,True)
    return o
def sombra_no_chao(q):
    H,W_=q.shape[:2];y,x=np.mgrid[0:H,0:W_];z=(q[...,3]==0)&(y>=H-4)&(np.abs(x-W_/2+.5)<W_/2-(y-H+4)*1.6);q[z]=(8,6,12,120);return q
def depot():
    F=[]
    for k in range(6):q=contorna(quadro(k),'120a0e')[1:-1,1:-1];q=np.concatenate([q,np.zeros((2,L_,4),np.uint8)],0);F.append(sombra_no_chao(q))
    return F
if __name__=='__main__':
    F=depot();a=np.concatenate(F,1);op=a[...,3]==255;a[op]=indexa(a,48)[op] if 'indexa' in globals() else a[op];h=a.shape[0]
    b=io.BytesIO();pil(a).save(b,'WEBP',lossless=True,quality=100,method=6)
    s='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
    open(WEB+'/depot-arte.js','w',encoding='utf8').write('// Baú do depot no salão. Gerado por arte/lateral/depot.py. Não editar à mão. n quadros lado a lado; pe = linhas de sombra abaixo do pé.\nconst DEPOT_ARTE='+json.dumps(dict(src=s,w=L_,h=h,n=6,pe=2),separators=(',',':'))+';\n')
    pil(a).save('/tmp/depot.png');print(a.shape,len(s),'bytes',len(np.unique(a[op][:,:3],axis=0)),'cores')
