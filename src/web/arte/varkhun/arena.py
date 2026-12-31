# A arena do Varkhun no padrão dos nossos mapas de lado (31/12/2026, pedido do dono: "não ficou parecido com os nossos").
# Chão, beira, marcos e frente saem das peças que o jogo já usa (Teatro sem Céu, Arena Entre Mundos e Noite de Duas Luas), na luz daqui; o céu, o sol
# preto e as ilhas são da pintura dele (01-Varkhun/recursos/arena.png). Grava ../../lateral-arte-varkhun.js, no formato de lateral-cenas.js.
# x 0 é a primeira casa da arena e y 0 é o horizonte. Uso: python3 arte/varkhun/arena.py <arena.png do pacote> [pasta para as provas]
import sys,os,re,io,json,math,base64
import numpy as np
from PIL import Image
from scipy import ndimage as nd
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');PROVA=sys.argv[2] if len(sys.argv)>2 else None
E0,LARG,CEU,FOLGA=-336,1216,408,24                      # a cena vai de -336 a 880: cobre a tela larga; o céu tem 24 px a mais de cada lado para a paralaxe
BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
def modulo(n):
    s=open(os.path.join(WEB,'lateral-arte-%s.js'%n),encoding='utf8').read();return json.JSONDecoder().raw_decode(s[s.index('{',s.index('const LATERAL')):])[0]['cenas']
def abre(u):return np.asarray(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')).astype(float)
def dados(u):return json.loads(bytes(c for c in Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').tobytes() if c))
def ruido(w,h,dx,dy,seed,n=3):
    r=np.random.default_rng(seed);o=np.zeros((h,w));f=1.;t=0
    for k in range(n):
        a,b=max(2,int(h/max(1,dy/2**k))+3),max(2,int(w/max(1,dx/2**k))+3);g=np.asarray(Image.fromarray((r.random((a,b))*255).astype(np.uint8)).resize((int(b*max(1,dx/2**k)),int(a*max(1,dy/2**k))),Image.BICUBIC)).astype(float)/255;o+=f*g[:h,:w];t+=f;f*=.5
    return o/t
def degraus(v,n,forca=1.):y,x=np.indices(v.shape[:2]);return np.floor(v*n+.5+BAY[y%4,x%4]*forca)/n
def lum(a):return a[...,0]*.3+a[...,1]*.59+a[...,2]*.11
def luz(a,m,ganho=1.,sat=1.):
    """a peça pega a luz daqui: matriz de cor simples, sem mexer no desenho"""
    v=a[...,:3];l=lum(v)[...,None];v=(l+(v-l)*sat)*np.array(m)*ganho;o=a.copy();o[...,:3]=np.clip(v,0,255);return o
def poe(o,a,x,y):
    H,W=o.shape[:2];h,w=a.shape[:2];x0,y0=max(0,x),max(0,y);x1,y1=min(W,x+w),min(H,y+h)
    if x1<=x0 or y1<=y0:return
    s=a[y0-y:y1-y,x0-x:x1-x];k=s[...,3:]/255;d=o[y0:y1,x0:x1];d[...,:3]=d[...,:3]*(1-k)+s[...,:3]*k;d[...,3:]=np.maximum(d[...,3:],s[...,3:])
OP,SOL,LUAS=modulo('rx-opera'),modulo('rx-sol'),modulo('rx-luas')
FRIO=(.80,.84,1.16)
# ───── Céu: a pintura dele no meio e, dos lados, o horizonte dos nossos mapas na mesma cor ─────
def ceu(arq):
    dele=np.asarray(Image.open(arq).convert('RGB')).astype(float)[:204];W=LARG+2*FOLGA;o=np.zeros((CEU,W,3));cx=-E0+FOLGA;yb=CEU-4-204       # a pintura acaba 4 px acima do horizonte
    def casa(p,ref):                                       # leva média e contraste de cada faixa de altura para os da pintura dele
        q=p.copy();n=len(p)
        for c in range(3):
            m=nd.gaussian_filter1d(p[...,c].mean(1),26,mode='nearest');s=nd.gaussian_filter1d(p[...,c].std(1),26,mode='nearest')+4;M=nd.gaussian_filter1d(ref[...,c].mean(1),26,mode='nearest');S=nd.gaussian_filter1d(ref[...,c].std(1),26,mode='nearest')
            q[...,c]=(p[...,c]-m[:,None])*np.clip(S/s,.6,1.25)[:,None]+M[:,None]
        return np.clip(q,0,255)
    ref=np.concatenate([dele[:,:170],dele[:,374:]],1)
    # dos lados, um horizonte só: a ponte e as ruínas da cachoeira, com a bruma do alto que os nossos mapas têm
    H=abre(LUAS['rx_luas2']['arte']['horizonte'])[-204:,:,:3];L=-E0+FOLGA+90
    def lado(x0):
        a=H[:,x0:x0+L];q=casa(a,ref);l=lum(q)[...,None];q=l+(q-l)*.86;return q*np.interp(np.arange(204),[0,70,203],[.80,.95,.98])[:,None,None]
    o[yb:yb+204,:L]=lado(268);o[yb:yb+204,W-L:]=lado(758)
    # a pintura dele se desfaz na bruma pela beira das nuvens, sem corte reto
    Y,X=np.indices((204,544));n=(ruido(544,204,46,26,5)-.5)*2.1;k=np.minimum(X,543-X)/46.+n*.62;m=(k>.5)&((X>3)&(X<540));o[yb:yb+204,cx:cx+544][m]=dele[m]
    o[yb+204:]=o[yb+203]
    # Acima da pintura (celular em pé): o céu continua virado, some na bruma e escurece, como nos nossos mapas.
    S=yb;base=nd.gaussian_filter1d(np.median(o[yb:yb+30],0),90,axis=0,mode='nearest');t=((S-np.arange(S))/S)[:,None]
    n=degraus(ruido(W,S,110,15,21)-.5,8,.8);bruma=base[None]*(1-.70*t[...,None]**1.05)*(1+.62*n*(1-.6*t))[...,None]
    esp=o[yb:yb+S][::-1];esp=np.concatenate([np.repeat(esp[:1],S-len(esp),0),esp]) if len(esp)<S else esp
    d=S-np.arange(S);f=np.clip(1.1-d/30.,0,1)[:,None]+(ruido(W,S,40,14,23)-.5)*.9*(d[:,None]<34);y,x=np.indices((S,W));f=np.clip(f+BAY[y%4,x%4]*.5,0,1);f=(np.floor(f*5)/5)[...,None]
    o[:S]=bruma*(1-f)+esp*f*.94
    r=np.random.default_rng(8)
    for _ in range(170):x,y=r.integers(0,W),r.integers(0,S);o[y,x]=o[y,x]*.4+np.array([150,170,235])*(.35+.5*r.random())
    y,x=np.indices((CEU,W));o[:S+2]=np.round((o[:S+2]+BAY[y%4,x%4][:S+2,:,None]*7)/6)*6
    o[S:]=chapa(o[S:]);return np.clip(o,0,255)
def chapa(v,tons=112,sat=.80):
    """A pintura tem quase uma cor por ponto; os fundos do jogo têm pouco mais de cem, em placas. Aqui ela ganha a mesma conta, sem mudar o desenho."""
    l=lum(v)[...,None];v=np.clip(l+(v-l)*sat,0,255)
    for _ in range(2):                                      # placa: cada ponto junta com o vizinho quase igual, sem passar por cima de traço
        for e,q in ((1,1),(0,1),(1,-1),(0,-1)):b=np.roll(v,q,e);m=np.abs(b-v).max(-1)<11;v[m]=b[m]
    im=Image.fromarray(v.astype(np.uint8));p=im.quantize(tons,method=Image.MEDIANCUT,kmeans=2,dither=Image.NONE)
    i=np.asarray(p);n=np.stack([np.roll(i,(a,b),(0,1)) for a in(-1,0,1) for b in(-1,0,1) if a or b]);so=(n==i).sum(0)==0;j=np.where(so,n[3],i)      # ponto sozinho entra na placa do lado
    pal=np.array(p.getpalette()[:tons*3]).reshape(-1,3);return pal[np.minimum(j,len(pal)-1)].astype(float)
# ───── Chão: a laje gasta do Teatro sem Céu, na cor da noite daqui, com o eclipse gravado e a Ruptura acesa nas rachaduras ─────
PE=60                                                       # a imagem do chão começa 60 px acima do horizonte, como nos outros mapas
def chao():
    a=abre(OP['rx_opera2']['arte']['chao'])[:,470:470+LARG].copy();H=a.shape[0];V=a[...,3]>0;Y,X=np.indices((H,LARG));x=X+E0;y=Y-PE
    v=luz(a,(.80,.88,1.08),1.0,.80)[...,:3]
    # manchas largas: umas pedras puxam para o azul, outras para o violeta, e o pó junta em placas
    m=degraus(ruido(LARG,H,150,34,31),7,.7)-.5;v*=(1+m[...,None]*np.array([-.30,.16,.10]));m=degraus(ruido(LARG,H,110,26,37),6,.7)-.5;v*=1+.34*m[...,None]
    r=lum(a);fundo=nd.gaussian_filter(np.where(V,r,0),4)/np.maximum(nd.gaussian_filter(V.astype(float),4),.05);racha=V&(r<fundo-9)&(y>6)&(y<158)
    # o sol preto bate de trás: poça de luz fria no meio, em degraus; e a sombra do Varkhun no pé dele
    p=np.exp(-(((x-272)/250.)**2+((y-52)/70.)**2));v*=(1+degraus(p,8,.8)[...,None]*np.array([.16,.34,.40]))
    s=np.clip(1-np.hypot((x-272)/215.,(y+4)/30.),0,1);v*=(1-.62*np.clip(degraus(s*1.5,6,.8),0,1))[...,None]
    # eclipse gravado na laje: dois anéis e a coroa, gasto onde se pisa
    g=np.zeros((H,LARG));d=np.hypot((x-272)/168.,(y-84)/57.);an=np.arctan2((y-84)/57.,(x-272)/168.)
    esp=lambda q,w:np.abs(d-q)*57<w
    g[esp(1.,.8)|esp(.93,.6)|esp(.50,.8)]=1
    for k in range(24):                                     # raios em ponta, um longo e um curto
        t=k*math.tau/24;q=np.abs((an-t+math.pi)%math.tau-math.pi);fim=.88 if k%2==0 else .72;b=np.clip((fim-d)/(fim-.54),0,1);w=.085*b;g[(d>.54)&(d<fim)&(np.abs(q-w)*d*100<1.1)]=1
    fica=ruido(LARG,H,26,12,41)>.44;g=(g>0)&fica&V&~racha;e=np.roll(g,1,0)&~g&V
    v[g]*=.70;v[e]=v[e]*1.16+6
    # rachadura acesa: só as fendas que já existem na laje, perto dele; some com a distância, em pontilhado
    viva,forca=fendas(r,fundo,V)
    perto,(iy,ix)=nd.distance_transform_edt(~viva,return_indices=True);fz=forca[iy,ix];h=V&~viva&(perto<11);z=np.clip((1-perto/11.)*.56*fz+BAY[Y%4,X%4]*.14,0,.5);z=np.floor(z*8)/8;v[h]+=(np.array([112,54,188])-v[h]*.34)*z[h][:,None]
    b=V&~viva&(np.roll(viva,1,0)|np.roll(viva,1,1));v[b]=v[b]*.45                                     # a quina da fenda, no escuro
    v[viva]=np.array([112,58,186]);k=viva&(forca>.34);v[k]=np.array([164,96,240]);k=viva&(forca>.60);v[k]=np.array([206,166,255]);k=viva&(forca>.86);v[k]=np.array([196,244,255])
    # fora das 17 casas ninguém pisa: a luz cai
    f=np.clip((np.maximum(-x,x-544)-14)/300.,0,1);v*=(1-.55*degraus(f,9,.9))[...,None]
    o=a.copy();o[...,:3]=np.clip(v,0,255);return o,V
def fendas(r,fundo,V):
    """a Ruptura acesa: saem do pé dele e procuram, na laje, as rachaduras que já estavam lá (caminho de menor custo)"""
    import heapq
    x0,x1,y0,y1=-E0-40,-E0+584,PE+8,PE+150;c=1+np.clip((r-(fundo-14))[y0:y1,x0:x1],0,40)*.55+ruido(x1-x0,y1-y0,18,9,47)*7;H,W=c.shape;viva=np.zeros(r.shape,bool);forca=np.zeros(r.shape)
    for (sx,ex,ey,f0) in ((262,150,70,1.),(286,398,58,1.),(238,64,44,.9),(306,486,40,.9),(272,236,118,.95),(280,330,104,.85),(150,96,104,.42),(398,452,92,.42),(236,206,146,.4),(330,372,138,.36)):
        a=(4 if f0>.8 else {150:70,398:58,236:118,330:104}[sx]-8,sx+40);b=(ey-8,ex+40);D=np.full((H,W),1e9);D[a]=0;Q=[(0.,a)];pai={}
        while Q:
            d,p=heapq.heappop(Q)
            if p==b:break
            if d>D[p]:continue
            for dy,dx,w in ((0,1,1),(0,-1,1),(1,0,1.35),(-1,0,1.35),(1,1,1.5),(1,-1,1.5),(-1,1,1.5),(-1,-1,1.5)):
                q=(p[0]+dy,p[1]+dx)
                if 0<=q[0]<H and 0<=q[1]<W and d+w*c[q]<D[q]:D[q]=d+w*c[q];pai[q]=p;heapq.heappush(Q,(D[q],q))
        L=[b]
        while L[-1]!=a:L.append(pai[L[-1]])
        L=L[::-1];n=len(L)
        for i,(y,x) in enumerate(L):
            u=i/n;f=f0*(1-u**1.6*.86);Y,X=y0+y,x0+x
            if not V[Y,X] or (u>.62 and (i*7+x)%11<3):continue
            viva[Y,X]=True;forca[Y,X]=max(forca[Y,X],f)
            if f>.55 and i%9<7:viva[Y+1,X]=True;forca[Y+1,X]=max(forca[Y+1,X],f*.6)
    return viva,forca
# ───── Peças ─────
class Folha:
    def __init__(s):s.L=[];s.x=s.y=s.h=0;s.im=np.zeros((900,2048,4))
    def __call__(s,a,q=None):
        h,w=a.shape[:2]
        if s.x+w+2>2048:s.x=0;s.y+=s.h+2;s.h=0
        s.im[s.y:s.y+h,s.x:s.x+w]=a;s.L.append([s.x,s.y,w,h,None,q]);s.x+=w+2;s.h=max(s.h,h);return len(s.L)-1
def peca(C,k,i):
    A=C[k]['arte'];D=dados(A['dados'])['s'][i];return abre(A['folha'])[D[1]:D[1]+D[3],D[0]:D[0]+D[2]]
def tiras(C,k,i,n):A=C[k]['arte'];D=dados(A['dados'])['s'][i];return abre(A['folha'])[D[1]:D[1]+D[3],D[0]:D[0]+D[2]*n],D[2]
def monta(arq):
    sky=ceu(arq);ch,_=chao();F=Folha();atras,beira,frente=[],[],[];LZ=[]
    S=lambda i,g=1.,k='rx_sol4':luz(peca(SOL,k,i),(.70,.77,1.10),g*.90,.50)
    L=lambda i,g=1.,k='rx_luas4':luz(peca(LUAS,k,i),(.86,.92,1.10),g,.92)
    R=lambda i,g=1.,k='rx_opera2':luz(peca(OP,k,i),(.80,.90,1.14),g,.80)
    pc={}
    def id_(n,f):
        if n not in pc:a=f();pc[n]=(F(a),a.shape[1],a.shape[0])
        return pc[n]
    def pe(lst,n,f,x,y,vira=0):                             # x do meio e y do pé
        i,w,h=id_(n,f);lst.append([i,int(x-w/2),int(y-h),vira])
    # Marcos no pé do fundo: poucos, um diferente do outro, longe do meio, que é dele
    pe(atras,'coluna',lambda:S(9),-22,6);pe(atras,'coluna2',lambda:S(12),62,4,1);pe(atras,'entulho',lambda:S(14),-112,8);pe(atras,'cristal',lambda:L(14),24,9);pe(atras,'balcao',lambda:R(9),-226,8)
    pe(atras,'arvore',lambda:luz(peca(LUAS,'rx_luas4',9),(.9,.95,1.05)),574,7,1);pe(atras,'cristal2',lambda:L(6,1.12),500,8,1);pe(atras,'coluna3',lambda:S(12,.96),664,6);pe(atras,'entulho',lambda:S(14),738,9,1);pe(atras,'arco',lambda:L(42),812,8)
    # Beira: pedra e cristal miúdos de ponta a ponta, mais baixos no meio, para o pé dele nascer do chão
    r=np.random.default_rng(12);miudo=[('m18',lambda:S(18)),('s16',lambda:luz(peca(LUAS,'rx_luas4',18),(.9,.95,1.05))),('m22',lambda:S(22)),('s20',lambda:luz(peca(LUAS,'rx_luas4',20),(.9,.95,1.05))),('c17',lambda:L(17)),('c19',lambda:L(19)),('c23',lambda:L(23)),('c24',lambda:L(24))]
    x=E0+6;ant=-1
    while x<E0+LARG:
        k=int(r.integers(0,8));k=(k+1)%8 if k==ant else k;ant=k;n,f=miudo[k];pe(beira,n,f,x,int(r.integers(4,11)),int(r.integers(0,2)));x+=int(r.integers(40,104)) if not 100<x<444 else int(r.integers(30,58))
    # Fim da arena dos lados: ruína caída no chão, onde não se pisa
    lados=[]
    pe(lados,'entulho',lambda:S(14),-58,62);pe(lados,'c23',lambda:L(23),-24,84,1);pe(lados,'braco',lambda:S(16),-76,122,1);pe(lados,'m26',lambda:S(26),-30,141)
    pe(lados,'cristal',lambda:L(14),592,58);pe(lados,'m18',lambda:S(18),566,79,1);pe(lados,'entulho',lambda:S(14),610,118,1);pe(lados,'c17',lambda:L(17),568,137)
    # Frente: as mesmas silhuetas escuras que fecham os nossos mapas
    fr=[('f28',lambda:luz(peca(SOL,'rx_sol4',36),(.72,.76,1.12),.8,.5)),('f25',lambda:luz(peca(LUAS,'rx_luas4',28),(.9,.9,1.1),.85)),('f33',lambda:luz(peca(SOL,'rx_sol4',33),(.72,.76,1.12),.8,.5)),('f32',lambda:luz(peca(LUAS,'rx_luas4',32),(.8,.85,1.1),.8)),('f38',lambda:luz(peca(LUAS,'rx_luas4',38),(.9,.9,1.1),.85))]
    x=E0+20;q=0
    while x<E0+LARG:n,f=fr[q%5];pe(frente,n,f,x,214+int(r.integers(0,9)),q%2);q+=1;x+=int(r.integers(112,190))
    # Os cristais e a árvore acendem
    for i,x,y,v in atras+lados+beira:
        n=next(k for k,p in pc.items() if p[0]==i);w,h=pc[n][1:]
        if n in('cristal','cristal2'):LZ.append([x+w//2,y+h//2,44,'#8a5cff',.8])
        if n=='arvore':LZ.append([x+w//2-6,y+h//2,40,'#4ab4ff',.8])
    LZ+=[[272,10,150,'#5a3ac8',.30],[120,26,80,'#6a34b4',.34],[424,26,80,'#6a34b4',.34]]
    m=[['n',1,-74,92,'#7a62d8',.20,9,51,64,.45,1],['p',1,0,atras],['i','chao',E0,-PE],['p',1,0,beira],['p',1,0,lados],['n',1,-2,172,'#0c0a22',.20,-10,61,66,.50,0],['l',LZ],['n',1,-30,70,'#9a86f0',.13,-12,71,52,.50,1]]
    g=[['p',1,0,frente],['s','poeira',26,['#cfe6ff','#a890ff','#eadede'],-112,150],['s','brasa',20,['#d8fbff','#a874ff','#5a30a0'],-100,150]]
    dados_=dict(f=[['i','horizonte',E0-FOLGA,-CEU+0]],m=m,g=g,a=[],s=F.L);f=F.im[:F.y+F.h+1];f=f[:,:max(q[0]+q[2] for q in F.L)+1]
    return dict(horizonte=sky,chao=ch,folha=f),dados_
def web(a):
    o=io.BytesIO();Image.fromarray(np.clip(a+.5,0,255).astype(np.uint8)).save(o,'WEBP',lossless=True,quality=int(os.environ.get('Q','100')),method=6);return 'data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode()
def grava(I,D):
    t=json.dumps(D,separators=(',',':')).encode();h=math.ceil(len(t)/768);b=io.BytesIO();Image.frombytes('RGB',(256,h),t+bytes(768*h-len(t))).save(b,'PNG',optimize=True)
    A={k:web(v) for k,v in I.items()};A['dados']='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
    d={'arte':{},'cenas':{'varkhun':{'fundo':'#050514','baixo':'#07060f','solta':1,'arte':A,'vida':{'sons':[],'vaos':[]}}}}
    open(os.path.join(WEB,'lateral-arte-varkhun.js'),'w',encoding='utf8').write('// Arena do Varkhun: peças dos nossos mapas com o céu da pintura do dono. Gerado por arte/varkhun/arena.py. Não editar à mão.\nconst LATERAL_VARKHUN='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n');print({k:len(v)//1024 for k,v in A.items()},'KB')
if __name__=='__main__':
    I,D=monta(sys.argv[1]);grava(I,D)
    if PROVA:
        os.makedirs(PROVA,exist_ok=True)
        for k,v in I.items():Image.fromarray(np.clip(v+.5,0,255).astype(np.uint8)).save(os.path.join(PROVA,k+'.png'))
        c=np.zeros((CEU+230,LARG,4));c[...,3]=255;c[:CEU,:,:3]=I['horizonte'][:,FOLGA:FOLGA+LARG];c[CEU:]=[7,6,15,255]
        def P(L):
            for i,x,y,v in L:q=D['s'][i];a=I['folha'][q[1]:q[1]+q[3],q[0]:q[0]+q[2]];poe(c,a[:,::-1] if v else a,x-E0,y+CEU)
        P(D['m'][1][3]);poe(c,I['chao'],0,CEU-PE);P(D['m'][3][3]);P(D['m'][4][3]);P(D['g'][0][3])
        Image.fromarray(np.clip(c,0,255).astype(np.uint8)).convert('RGB').save(os.path.join(PROVA,'junto.png'))
