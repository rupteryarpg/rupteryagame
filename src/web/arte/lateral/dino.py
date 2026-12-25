# Vale da Caldeira: o mundo dos dinossauros. Quatro trechos: dino1 o acampamento, dino2 a mata das cachoeiras, dino3 o cemitério de ossos e
# dino4 a caldeira. O cenário de partida é o do pacote do dono (vale-rubro.png, já no pixel do jogo): vulcão, mesas, cachoeira, palmeiras,
# bromélias e a ossada saem de lá, recortados. O que precisa ser maior que um herói (palmeira alta, barraca, arco de osso, ninho) é desenhado
# aqui, na mesma paleta. Estas cenas não sabem nada do evento: servem para qualquer mapa de dinossauros.
import os,tempfile
if not os.path.exists(os.environ.get('RP_HELL','/home/claude/work/gandalf-hell/GandalfHardcore Hell Asset Pack 32x32')):      # vorgath.py abre a folha do pacote pago só para existir; daqui nada dela é usado
    from PIL import Image as _I
    os.environ['RP_HELL']=tempfile.mkdtemp();_I.new('RGBA',(1024,1024)).save(os.environ['RP_HELL']+'/GandalfHardcore Hell Tiles 32x32.png')
from ruptura import *
from vida import *
import dungeon as D
VR=np.array(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vale-rubro.png')).convert('RGBA'))
FOLHA=pal('10201e 1c3c34 2c5a36 487e2e 74a42a a8c832 e2e24a');FOLHAS=pal('0e1e24 163438 225048 34703e 588c3c 86a848 b8c860');CASCA=pal('1c1218 38221e 5a3826 80522e aa763c d0a050');ROCHA=pal('181c26 2c2e36 48443f 6a5c48 90785a b89c70 dcc494')
TERRA=pal('5a3a2c 7a5038 9a6a44 b48050 c8945e daa86e e8bc84');RELVA=pal('24381e 36521f 4e6e26 6a8a2e 8aa43a acbc4c ccd068');SEIXO=pal('4a4238 6e6250 90836c b0a488 ccc2a4 e4dcc2')
# ───── recortes do pacote ─────
def corta_(P,m=None,fio=False):
    """recorte por contorno, em px do vale-rubro"""
    H,W=VR.shape[:2];z=poligono(W,H,P)
    if m is not None:z&=m
    o=VR.copy();o[~z]=0;o=recorta(o);return contorna(o,'10181e') if fio else o
_r=VR[...,:3].astype(int);AR_=(_r[...,0]>=_r[...,1]-4)&((_r*[.3,.59,.11]).sum(-1)>138)&(np.arange(VR.shape[0])[:,None]<50)                     # o céu do quadro
QUENTE=(_r[...,0]>214)&(_r[...,1]<176)&(_r[...,2]<96)
def vulcao_do_vale():
    z=poligono(*VR.shape[1::-1],[(266,40),(290,29),(312,17),(314,8),(320,1),(322,0),(395,0),(395,2),(378,9),(352,12),(334,15),(352,28),(378,38),(378,48),(266,48)]);z&=~AR_|QUENTE;z&=(_r[...,0]>=_r[...,1]-14)|(np.arange(VR.shape[0])[:,None]>33)
    l,n=nd.label(z,np.ones((3,3)));t=nd.sum(z,l,range(1,n+1));z=l==1+int(np.argmax(t));z=nd.binary_closing(z,iterations=1);yy,xx=grade(*VR.shape[1::-1]);fim=np.clip((395-xx)/34.,0,1);z&=~((yy<13)&(xx>326)&((yy<1.5+5*(linha(VR.shape[1],8,5,2)-.2)[None])|((ruido(*VR.shape[1::-1],7,5,9)>fim+.25))));o=VR.copy();o[~z]=0;return maior(recorta(o),1)
def mata_do_vale():
    """pedaços da mata azulada do quadro, cada um com a beira de cima e dos lados em copas: nada acaba em linha reta"""
    H,W=VR.shape[:2];yy,xx=grade(W,H);teal=(_r[...,1]>_r[...,0]+4)&(_r[...,2]>_r[...,0]-6);L=[]
    for k,(x0,x1,y0,y1) in enumerate(((236,306,40,82),(292,356,42,80),(330,372,40,72),(262,340,44,82))):
        w=x1-x0;t=linha(W,9,31+k,2);u=np.clip((xx-x0)/w,0,1);topo=y0+(1-np.sin(np.pi*u)**.45)*26+(t[None]-.5)*9;z=(xx>=x0)&(xx<x1)&(yy>topo)&(yy<y1);o=VR.copy();n=z&~teal
        if n.any():i=nd.distance_transform_edt(~(teal&z),return_distances=False,return_indices=True);o[n]=o[i[0][n],i[1][n]]
        o[~z]=0;o[z,3]=255;L.append(recorta(o))
    return L
def mesa(k):
    """as mesas de pedra azuladas do quadro"""
    H,W=VR.shape[:2];P=[[(200,50),(200,15),(203,13),(206,14),(209,12),(212,14),(218,14),(219,22),(221,28),(222,50)],[(248,50),(248,26),(249,19),(254,21),(254,32),(257,38),(258,31),(260,26),(262,31),(264,38),(266,50)],[(383,42),(384,31),(384,21),(388,20),(396,21),(397,28),(399,42)]][k];z=poligono(W,H,P)&~AR_;o=VR.copy();o[~z]=0;return recorta(o)
def fossil(seed=7,seco=False):
    """a ossada comprida das rupturas com a caveira do quadro no lugar da cabeça"""
    a=dinossauro(seed);w=a.shape[1];q=vira(cranio_do_vale());c=a.copy();c[:,w-66:]=0;o=vazio(w+14,a.shape[0]+8);cola(o,c,0,8);cola(o,q,w-66-4,2);return recorta(seca(o) if seco else o)
def seca(a):
    """sem verde: o musgo vira cinza de vulcão"""
    q=a[...,:3].astype(int);m=(a[...,3]>0)&(q[...,1]>=q[...,0]-2)&(q[...,1]>q[...,2]+6);o=a.copy();l=(q*[.3,.59,.11]).sum(-1)/255;P=pal('1c1416 342424 54382e 7a5440 a07658');o[m,:3]=P[np.clip(l*7,0,4).astype(int)][m];return o
PALM_B=[(62,50),(66,44),(76,38),(78,35),(90,36),(108,35),(112,37),(108,41),(114,44),(121,52),(118,54),(110,51),(108,61),(103,59),(97,52),(96,58),(98,78),(86,79),(87,56),(82,52),(77,59),(74,57),(75,50),(64,51)]
PALM_C=[(339,61),(345,56),(348,53),(358,54),(367,53),(373,58),(366,60),(370,67),(365,67),(360,62),(360,70),(362,79),(351,79),(354,64),(350,62),(345,69),(341,70),(345,62)]
FETO=[[(8,60),(10,48),(14,43),(24,44),(33,47),(46,48),(51,57),(47,60),(41,70),(37,69),(30,66),(22,70),(12,70)],[(50,73),(58,70),(66,71),(72,75),(68,82),(52,83)],[(118,76),(126,66),(130,61),(140,62),(151,67),(147,72),(156,75),(152,82),(122,83)],[(252,73),(262,66),(268,68),(276,66),(284,68),(293,73),(286,77),(290,83),(256,83)],[(306,75),(316,70),(326,71),(336,74),(334,82),(310,84)],[(408,84),(414,76),(420,72),(430,71),(440,76),(442,84),(430,87),(414,87)]]
BROM=[[(1,71),(8,66),(12,62),(16,62),(20,65),(28,67),(27,73),(22,79),(7,79),(3,75)],[(98,81),(104,74),(110,75),(118,80),(114,85),(102,85)],[(248,79),(257,75),(266,77),(262,85),(252,85)],[(352,78),(360,75),(370,78),(366,85),(354,85)],[(474,72),(480,66),(492,67),(494,74),(486,79),(476,77)]]
PEDRAS=[[(20,82),(24,77),(32,76),(37,81),(36,87),(24,87)],[(34,85),(37,82),(43,82),(45,86),(43,88),(35,88)],[(63,87),(66,83),(72,83),(74,87)],[(155,84),(158,80),(164,80),(167,84),(165,87),(157,87)],[(326,83),(331,79),(338,80),(342,86),(328,87)],[(453,84),(457,78),(466,77),(470,82),(469,87),(454,87)]]
OSSADA=[(374,64),(380,58),(392,52),(400,46),(410,42),(420,40),(432,41),(438,43),(445,45),(455,48),(470,53),(485,60),(495,66),(495,87),(476,87),(440,87),(420,88),(400,88),(385,85),(383,78),(391,77),(400,71),(396,68),(386,73),(376,70)]
CACHOEIRA=[(97,18),(103,17),(108,14),(100,11),(98,8),(106,6),(112,8),(116,4),(128,2),(135,8),(140,8),(146,3),(152,6),(158,1),(174,0),(186,9),(186,14),(197,18),(194,26),(203,31),(207,36),(211,39),(212,50),(224,50),(236,51),(237,60),(243,62),(245,70),(246,86),(97,87)]
P_=lambda L:[corta_(q) for q in L]
FETOS=P_(FETO);BROMS=P_(BROM);PEDS=P_(PEDRAS)
def arcada(P,n=10):
    """passa uma curva lisa pelos pontos (x,y,raio)"""
    from scipy.interpolate import CubicSpline
    q=np.array(P,float);d=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))];c=CubicSpline(d,q);return [tuple(v) for v in c(np.linspace(0,d[-1],n*len(P)))]
def palmeira(h,seed,p=FOLHA,tr=CASCA,n=9,L=None,inc=0.,raio=None,escuro_=0.):
    """palmeira alta do vale: tronco de anéis e folhas serradas em arco, com a nervura acesa. Devolve (peça inteira, só a copa, só o tronco)"""
    r=random.Random(seed);L=L or h*.56;W=int(L*2.3)+24;H=int(h+L*.75)+10;o=vazio(W,H);cx=W/2+inc*h*.5;cy=H-h;R0=raio or max(4.,h*.062);yy,xx=grade(W,H)
    t=vazio(W,H);bx=W/2-inc*h*.4;P=[(bx-1,H+2,R0*1.6),(bx,H-h*.10,R0*1.12),(bx+(cx-bx)*.45,H-h*.5,R0*.92),(cx,cy+2,R0*.80)];tubo(t,P,tr,seed,casca=.35,fios=3)
    m=t[...,3]>0;an=((yy+3*np.sin((xx-cx)/R0*1.2)*-1)%(5.2))<1.3;z=m&an;t[z,:3]=(t[z,:3]*.62).astype(np.uint8);z=m&np.roll(an,1,0)&~an;t[z,:3]=np.clip(t[z,:3]*1.16+6,0,255).astype(np.uint8)
    F=[]
    for k in range(n):
        u=(k-(n-1)/2)/((n-1)/2);a=-math.pi/2+math.copysign(abs(u)**.8,u)*1.95+(.22 if k==(n-1)/2 else 0)+r.uniform(-.10,.10);F.append((abs(k-(n-1)/2)%2,a,L*r.uniform(.86,1.08)*(.72+.28*abs(u))))
    F.sort(key=lambda q:q[0])
    c=vazio(W,H)
    def folha_(a,l,claro):
        dx,dy=math.cos(a),math.sin(a);X,Y=cx,cy;vx,vy=dx,dy*1.05;N=int(l);pts=[]
        for i in range(N):
            u=i/N;X+=vx;Y+=vy;vy+=.025*(1+1.3*u)*(60./max(34,L));q=math.hypot(vx,vy);vx/=q;vy/=q;pts.append((X,Y,vx,vy,u))
        o_=vazio(W,H);T=np.full((H,W),-1.)
        for i,(x,y,vx,vy,u) in enumerate(pts):
            la=l*.30*math.sin(math.pi*min(1,.12+u*.92))**.8;dente=(i%5)/5.;la*=1-.55*dente
            for s_ in (1,-1):
                nx,ny=-vy*s_,vx*s_
                if ny<-.25:q_=.45                                                             # do lado de cima a folha é curta
                else:q_=1.
                M=max(2,int(la*q_));gx=nx*.86+vx*.50;gy=ny*.86+vy*.50+.30
                for j in range(M):
                    v=j/M;x1=int(round(x+gx*j));y1=int(round(y+gy*j))
                    if 0<=x1<W and 0<=y1<H:T[y1,x1]=max(T[y1,x1],(.86 if q_<1 else .74)-.50*v+(.16 if dente<.3 else -.10 if dente>.7 else 0)-(0 if claro else .24)+.06*vx*-1)
        z=T>=0;z=nd.binary_closing(z,iterations=1);T=np.where(z&(T<0),.40,T);o_[z]=tinta(np.clip(T-escuro_,.03,.98),p,.0)[z]
        for x,y,vx,vy,u in pts[2:-2]:
            X_,Y_=int(round(x)),int(round(y))
            if 0<=X_<W and 0<=Y_<H and claro:o_[Y_,X_,:3]=p[5 if u<.7 else 4];o_[Y_,X_,3]=255
        b=nd.binary_dilation(z)&~z;o_[b]=[*p[0],255];cola(c,o_,0,0)
    for q,a,l in F:folha_(a,l,q<1)
    for k in range(3):x=int(cx+(k-1)*R0*.8);y=int(cy+3+abs(k-1)*-1);z=np.hypot(xx-x,yy-y)<2.6;c[z]=[*tr[3],255];z=np.hypot(xx-x+.6,yy-y+.8)<1.2;c[z,:3]=tr[5]
    a=t.copy();cola(a,c,0,0);return a,c,t
def poe_palmeira(c,g,x,dy,h,seed,desvio=2.6,sombra_=True,**k):
    """a copa balança, o tronco fica"""
    a,cp,t=palmeira(h,seed,**k);ys=np.where((a[...,3]>0).any(1))[0][0];xs=np.where((a[...,3]>0).any(0))[0];x0,x1=xs[0],xs[-1]+1;W=a.shape[1];T=t[ys:,x0:x1];C_=cp[ys:,x0:x1];H=T.shape[0]
    X=x+(x0+x1)/2-W/2;c.poe(recorta(T),x+(np.where((T[-6:,:,3]>0).any(0))[0].mean()+x0-W/2)*0+((np.where((T[...,3]>0).any(0))[0][[0,-1]].mean())+x0-W/2),dy,sombra_)
    yb=np.where((C_[...,3]>0).any(1))[0][-1]+1;C2=C_[:yb];g.poe(C2,X,dy-(H-yb),[int(yb*.55),2,desvio,3,0])
def barraca_de_lona(w,h,seed,p,cordas=True):
    """barraca de campanha vista de frente e de lado: duas águas de lona, costura, abertura escura e estacas"""
    W=w+26;H=h+8;o=vazio(W,H);yy,xx=grade(W,H);x0=13;topo=(x0+w*.34,4);topo2=(x0+w*.84,7);A=(x0,H-3);B=(x0+w*.60,H-3);C_=(x0+w,H-7)
    lado_=poligono(W,H,[topo,topo2,C_,B]);fr=poligono(W,H,[topo,A,B]);n=(fbm(W,H,16,22,seed,2)-.5)
    t=.66-.30*(yy-4)/h+.22*np.sin((xx-topo[0]-(yy-4)*.62)*.42)*.34+n*.34;t=np.where(np.abs((yy-4)/h-.74)<.018,t-.25,t);o[lado_]=tinta(np.clip(t,.05,.97),p,.06)[lado_]
    u=(xx-topo[0])/np.maximum(1,(yy-3)*.62);t=.52-.16*(yy-4)/h+n*.30-.10*(u>0);o[fr]=tinta(np.clip(t,.05,.95),p,.06)[fr]
    ab=poligono(W,H,[(topo[0]+1,14),(topo[0]-w*.13,H-3),(topo[0]+w*.12,H-3)]);o[ab]=tinta(np.clip(.5-.5*(yy-10)/h+n*.2,.02,.9),pal('0e0a10 1a1216 2a1c1c 3c2a26'),.1)[ab];e=nd.binary_dilation(ab,iterations=2)&~ab&fr;o[e,:3]=p[-1];e=nd.binary_dilation(ab)&~ab&fr;o[e,:3]=p[1]
    for a,b in ((topo,A),(topo,B),(topo,topo2),(topo2,C_)):
        N=int(math.dist(a,b))
        for i in range(N):X=int(a[0]+(b[0]-a[0])*i/N);Y=int(a[1]+(b[1]-a[1])*i/N);o[Y,X]=[*p[-1],255]
    o=contorna(o,'140e12')
    VI=pal('241612 4a2e20 7a5030 a87a48')
    for x,y in ((topo[0]+1,0),(topo2[0]+1,3)):o[int(y):int(y)+6,int(x)]=[*VI[3],255];o[int(y):int(y)+6,int(x)+1]=[*VI[1],255]
    if cordas:
        for a,b in ((A,(A[0]-9,H-1)),(C_,(C_[0]+9,H-4))):
            a=(topo[0] if a is A else topo2[0],20)
            for i in range(26):u=i/25;X=int((a[0]+(b[0]-a[0])*u));Y=int(a[1]-12+(b[1]-a[1]+12)*u);o[Y,X]=[*pal('c8b48c')[0],255] if o[Y,X,3]==0 else o[Y,X]
    return recorta(o)
def arco_de_ossos(seed=5,h=150,meia=74):
    """dois ossos enormes cravados no chão que se cruzam no alto, com a caveira do pacote pendurada: o portal do vale"""
    W=meia*2+60;H=h+24;o=vazio(W,H);c=W/2
    for s_ in (-1,1):
        tubo(o,arcada([(c+s_*meia,H+2,10),(c+s_*(meia+3),H-h*.30,9),(c+s_*(meia-14),H-h*.62,7.6),(c+s_*(meia-46),H-h*.88,5.6),(c-s_*6,H-h*1.04,2.0)]),OSSO,seed+s_,casca=.42,fios=3)
    for s_ in (-1,1):                                                       # as amarras, no meio do osso naquela altura
        for k in range(3 if h>120 else 2):
            y=H-20-k*30;l=np.nonzero(o[y,:,3])[0];l=l[l<c] if s_<0 else l[l>=c]
            if len(l)<4:continue
            x=(l.min()+l.max())/2;m=(l.max()-l.min())/2+2.5;tubo(o,[(x-m,y+3,2.6),(x+m,y-2,2.6)],pal('2a1a14 4e3222 7a5434 a87c4c'),seed+k,casca=.3,fios=1)
    o=contorna(o,'1a1420');trinca(o,seed+9,OSSO,5,comp=(8,20));return o
def cranio_do_vale(vira_=False):
    a=corta_([(374,64),(380,58),(392,52),(400,46),(410,42),(420,41),(426,46),(427,58),(424,68),(414,75),(404,82),(396,87),(385,85),(383,78),(391,77),(400,71),(396,68),(386,73),(376,70)]);return vira(a) if vira_ else a
def costelas(n,h,seed,passo=26):
    """a caixa das costelas de um gigante, saindo do chão: arcos que o herói atravessa por baixo"""
    W=int(n*passo+h*.7);H=h+12;o=vazio(W,H)
    for k in range(n):
        x=16+k*passo;al=h*(.62+.38*math.sin(math.pi*(k+.8)/(n+.6)));tubo(o,arcada([(x,H+2,5.4),(x-9,H-al*.42,5.),(x+2,H-al*.80,4.2),(x+al*.34,H-al*1.0,2.0)]),OSSO if k%2 else OSSO[:6],seed+k,casca=.42,fios=2)
    return recorta(contorna(o,'1a1420'))
# ───── o vale ao longe ─────
CEU_V='8a78b0 a088b4 b898b8 c8a4b8 d8acb0 e4b4a4 f0bc98 f8c890 fcd890 fde898'
def ao_fundo(c,seed,ceu_=CEU_V,ar_='58b0b0',vx=520,mata_f=.0,sol=True):
    cu=firmamento(ceu_,seed,1.25,.05,1024,292);c.camada('*ceu' if ceu_==CEU_V else 'ceu',cu,.05,-292)
    c.camada('*nuvens',cirros(1408,120,7,pal('e8b8a8 f4cc9c fde4a8'),.40,(170,9)),.08,-250,-4,.75);V_=vulcao_do_vale()
    m=vazio(1024,150);V2=V_.copy();h=V2.shape[0];n=(bay(*V2.shape[:2])<np.clip((np.arange(h)[:,None]-h+12)/12.,0,1));V2[n]=0;base(m,V2,vx,104);sr=serra(1024,96,71,pal('3c8890 4c9ca0 60b0b0 7cc4bc 9cd4c8'),alt=.55,esc=90,inclina=.10);z=sr[...,3]>0;cola(m,sr,0,54);c.camada('vulcao%d'%vx,indexa(m,48),.10,-150)
    A_=mata_do_vale();L=vazio(1200,112);r=random.Random(seed)
    for k in range(9):a=mesa(k%3) if k%2==0 else recorta(HA.agulhao(r.randrange(22,40),r.randrange(44,66),seed+k*3,pal('1c4a58 2c6470 448088 609c9c 84b8b0 a8d0c4'),pal('2c7468 449480 68b098')));a=nevoa(a,'68aeb0',.30);base(L,a,int((k+.5+r.uniform(-.3,.3))*1200/9),92,True)
    for k in range(17):a=A_[(k*3+seed)%4];a=vira(a) if (k+seed)%2 else a;cola(L,a,int(k*1200/17)+r.randrange(-12,12)-20,112-a.shape[0]+(5 if k%3==1 else -3),True)
    y=np.arange(112)[:,None];f=np.clip((y-84)/28.,0,1)+(bay(112,1200)-.5)*.2;q=(np.floor(np.clip(f,0,.999)*5)/5*.8)[...,None];L[...,:3]=np.where(L[...,3:]>0,L[...,:3]*(1-q)+pal('4aa0a0')[0]*q,0).astype(np.uint8)
    c.camada('*mata',indexa(L,64),.20,-104);c.nevoa(.24,-40,40,'9ce0d8',.34,-7,seed+3)
def perto(c,seed,p=FOLHAS,ar_='1e5458',f=.34,alto=(60,128),n=11,tira=lambda x:True):
    """palmeiras em silhueta azulada entre a mata e quem anda"""
    m=vazio(1500,190);r=random.Random(seed)
    for k in range(n):
        x=int((k+.5+r.uniform(-.3,.3))*1500/n);h=r.randrange(*alto)
        if tira(x):base(m,nevoa(palmeira(h,seed+k,p,CASCA,7+k%3,inc=r.uniform(-.14,.14))[0],ar_,f+.1*(k%2)),x,190,True)
    for k in range(26):a=FETOS[r.randrange(6)];base(m,nevoa(a if k%2 else vira(a),ar_,f*.8),r.randrange(1500),190+r.randrange(0,8),True)
    c.camada('perto',indexa(m,48),.42,-176);c.nevoa(.5,-34,40,'8cd4c4',.24,14,seed+5)
def chao_do_vale(c,seed,L,elev,p_cam=TERRA,p_mato=RELVA,moitas=34,lages=(),fixa=()):
    cam=chao_calmo(c,seed,p_cam,p_mato,moitas,longe=('b8c878',.22),tipo='terra',cam_=clareiras(seed,L,(88,46,16),16,.12,fixa))
    for i,(x,y,w,h) in enumerate(lages):a=lajedo(w,h,seed+i*3,SEIXO,p_mato[2:]);sombra(c.terra,x+MARGEM+2,y+BARRA-3,w*.52,5,.78);base(c.terra,a,x+MARGEM,y+BARRA)
    espalha(c,cam,[pedra_solta(12,7,3,ROCHA),pedra_solta(9,5,5,ROCHA),pedra_solta(16,8,7,ROCHA)],seed+7,22,k=.75);corte(c.terra,170+BARRA,ROCHA[:6],'141014',seed+9)
    yb,cr=nossa_margem(c,[],seed+11,None,elevacoes=elev,limiar=-5,lasca=(ROCHA,10,p_mato[2:]));luz_na_crista(c,yb,'f0e890',.4);sombra_da_frente(c.terra,-BARRA,.26,128,44);c.yb=yb;return cam
def beira_verde(c,seed,n=46,livre=lambda x:True,flor=.30):
    """a linha de trás do chão: samambaia, bromélia e pedra do pacote, sem deixar reta"""
    r=random.Random(seed);usa=0
    for k in range(n):
        X=int(-130+(k+r.uniform(.1,.9))*2310/n);q=r.random()
        if not livre(X):c.poe(vira(PEDS[k%6]) if k%2 else PEDS[k%6],X,r.randrange(3,7),False);continue
        a=BROMS[r.randrange(5)] if q<flor*.7 else PEDS[r.randrange(6)] if q<flor*.7+.22 else FETOS[r.randrange(6)];c.poe(vira(a) if r.random()<.5 else a,X,r.randrange(3,10),False)
def frente_do_vale(c,seed):
    """primeiro plano: a fileira de folhas da beira de baixo do pacote"""
    a=VR[170:198,:].copy();m=(_r[170:198].sum(-1)<400);y=np.arange(28)[:,None];z=(a[...,1].astype(int)>a[...,0].astype(int)-30)&(_r[170:198][...,0]<190);top=np.array([int(4+7*q) for q in linha(495,14,seed,2,True)]);z&=y>=top[None];z|=y>18;a[~z]=0
    R_=vazio(990,34);cola(R_,a,0,6);cola(R_,vira(a),495,6);R_[...,:3]=(R_[...,:3]*.62).astype(np.uint8);c.camada('rodape',indexa(R_,40),1.12,146,0,1,frente=True)
def termina(c,seed,g,G,sons,po=('f0e0a0','ffffff'),folhas=(('8aa43a','ccd068'),('d8542c','f0904c'))):
    c.fecha();sombra_do_pe(c);c.im['plano']=c.plano;ordena(c,g,G);relva_viva(c,seed,RELVA[1:],c.yb,lambda x:-120<x<2170,40,18,(4,11),.50,2.8);c.op('l',c.LZ);c.nevoa(.95,-34,46,'d8f0d0',.12,-9,seed+1);c.manchas(4,164,'fff0a8',.12,3,41,64,.55);frente_do_vale(c,seed)
    c.nevoa(1.05,30,130,'fff4d0',.07,18,seed+2,frente=True);c.solta('folha',18,list(folhas),-90,150);c.solta('poeira',20,list(po),-100,140);c.sons=sons;return enxuga(c)
def bandeirola(w,cai,seed,cores):
    """cordão de bandeirinhas entre dois mastros"""
    o=vazio(w,cai+16);xx=np.arange(w);y=(4*cai*(xx/w)*(1-xx/w)).astype(int);o[y,xx]=[*pal('5a4630')[0],255]
    for k,x in enumerate(range(6,w-6,13)):
        q=pal(cores[k%len(cores)])
        for j in range(9):l=int((9-j)*.5);o[y[x]+1+j,x-l:x+l+1]=[*q[0 if j>5 else 1 if (x+j)%5 else 2],255]
    return contorna(o,'1a1210')
def fogueira(c,x,dy,seed=5):
    a=entulho(44,14,seed,ROCHA[1:],(7,12),9);o=vazio(50,22);tora(o,8,18,36,8,3.2,CASCA,seed);tora(o,42,18,14,8,3.2,CASCA,seed+1);base(o,a,25,22);c.poe(recorta(o),x,dy);c.FG.append([x,dy-13,1.15,'v',70]);c.LZ.append([x,dy+6,96,'#ff9a3a',.40]);c.LZ.append([x,dy-22,70,'#ff9a3a'])
def dino1():
    """acampamento: o lugar de espera. Barracas, fogueira, caixotes, paliçada e o arco de ossos por onde se entra no vale"""
    c=Palco('dino1','8a78b0','141014');ao_fundo(c,5);perto(c,61,n=9);chao_do_vale(c,131,[(170,96,190,60),(640,92,260,66),(1130,96,240,62),(1640,92,250,60),(1980,92,150,48)],[(-70,100,-10),(330,80,-13),(860,110,-10),(1420,90,-12),(1960,120,-9)],lages=((250,120,60,15),(520,58,70,16),(900,132,64,15),(1300,60,72,17),(1560,126,66,16),(1800,64,58,14)),fixa=((1700,2192,88+BARRA,54),))
    g=c.grupo();G=c.grupo();p=c.poe;c.fixo('chao',c.terra,-MARGEM,-BARRA);p1='3a1c18 6a2e22 a04a2c c8703c e89c58 f8c888';p2='1a2a30 2a4a50 3e7070 5c9890 88bcac c0dcc8';p3='3c3020 6a5836 988050 c0a870 dcc894 f2e6c0'
    beira_verde(c,133,44)
    # paliçada: estacas de pontas desiguais, com um vão por onde se vê a mata
    r=random.Random(9)
    for a,b in ((-140,120),(1010,1190),(1470,1640),(1760,1880)):
        x=a
        while x<b:h=r.randrange(44,66);o=vazio(16,h+6);tubo(o,[(8,h+8,5.2),(8+r.uniform(-1,1),h*.5,5.),(8+r.uniform(-1.6,1.6),8,4.4),(8,1,.6)],CASCA,int(x)+500,casca=.5,fios=3);p(recorta(contorna(o,'140e12')),x,7+r.randrange(0,3),False);x+=r.randrange(9,12)
        for y in (20,38):
            o=vazio(b-a+6,12);tubo(o,[(2,6,2.2),((b-a)/2,7,2.2),(b-a+3,5,2.2)],CASCA[:5],a+y,casca=.4,fios=2);p(recorta(o),(a+b)//2,8-y,False)
    poe_palmeira(c,g,196,9,132,11,inc=.10);poe_palmeira(c,g,1262,8,150,13,n=10,inc=-.08);poe_palmeira(c,g,1706,8,118,15,inc=.12);poe_palmeira(c,g,968,7,104,17,inc=-.10)
    p(barraca_de_lona(112,66,3,pal(p1)),372,15);p(barraca_de_lona(96,58,5,pal(p3)),520,12);p(vira(barraca_de_lona(118,70,7,pal(p2))),846,15);p(vira(barraca_de_lona(92,56,9,pal(p1))),1398,13)
    fogueira(c,668,24);p(D.cadeia(1) if hasattr(D,'cadeia') else PEDS[0],612,28) if False else None
    for x,dy,s_ in ((610,30,3),(730,30,5)):o=vazio(54,18);tora(o,4,11,50,10,5.4,CASCA,s_);p(recorta(contorna(o,'140e12')),x,dy)
    peca_=lambda a:a if isinstance(a,np.ndarray) else recorta(a.o)
    for x,dy,a in ((448,20,C.caixote(3)),(470,24,C.barril(5)),(300,20,C.caixote(7,30,24)),(318,25,C.saco(9)),(920,20,C.barril(11)),(942,24,C.caixote(13)),(1326,20,C.saco(15)),(1306,18,C.caixote(17,28,24)),(1480,17,C.barril(19)),(118,18,C.caixote(21))):p(peca_(a),x,dy)
    # ossos trazidos do vale e o mapa de caça
    p(cranio_do_vale(),1092,15);p(peca_(C.mural(7)),1570,12)
    for x,h in ((770,86),(1218,92)):p(estaca_torta(h,int(x),CASCA,pal('4a3c30 6a5a44 a08c68 d0bc90'),2),x,10)
    g.pendura(bandeirola(440,26,3,('a04a2c c8703c e89c58','3e7070 5c9890 88bcac','988050 c0a870 f2e6c0')),994,-80,[0,30,2.2,3,0])
    # o arco de ossos: a entrada do vale
    A_=arco_de_ossos(5,96,74);assenta_largo(c,1974,10,104,8);p(A_,1974,14);q=cranio_do_vale();c.fixo('caveira',contorna(q,'1a1420'),1974-q.shape[1]//2,14-A_.shape[0]-6)
    for x in (1872,2076):
        o=vazio(20,64);tubo(o,[(10,66,3.6),(10,34,3.2),(10,12,3.0)],CASCA,x,casca=.4,fios=2);tubo(o,[(4,14,2.4),(10,17,3.4),(16,14,2.4)],CASCA[:5],x+1,casca=.3,fios=1);c.poe(recorta(contorna(o,'140e12')),x,15);c.FG.append([x,-37,.7,'v',56]);c.LZ+=[[x,20,60,'#ff9a3a',.34],[x,-44,46,'#ff9a3a']]
    p(FETOS[0],2120,14);p(BROMS[0],1846,14);p(BROMS[4],560,9);p(vira(BROMS[0]),1052,11)
    return termina(c,1,g,G,[['vento',1024,1500,.5],['fogueira',668,260,.6]])
def dino2():
    """a mata das cachoeiras"""
    c=Palco('dino2','8a78b0','141014');ao_fundo(c,17,vx=300);perto(c,71,n=12,alto=(76,140));chao_do_vale(c,231,[(150,96,180,58),(560,92,230,64),(1050,100,280,70),(1560,92,230,62),(1960,94,170,52)],[(-60,90,-14),(260,90,-20),(560,60,-10),(1020,60,-4),(1480,90,-16),(1800,100,-19),(2110,70,-12)],lages=((330,70,66,16),(720,128,80,18),(980,52,60,13),(1330,126,70,16),(1700,64,76,17)),fixa=((-144,220,88+BARRA,50),(1840,2192,88+BARRA,50)))
    g=c.grupo();G=c.grupo();p=c.poe;c.fixo('chao',c.terra,-MARGEM,-BARRA)
    # as quedas: o paredão do pacote, em pé e espelhado, com a água correndo
    F_=corta_(CACHOEIRA,~AR_);X=1024;h,w=F_.shape[:2]
    def agua(a,n=8):
        q=a[...,:3].astype(int);m=(a[...,3]>0)&(q[...,2]>150)&(q[...,1]>130)&(q[...,0]<q[...,2]-8);m&=np.arange(a.shape[0])[:,None]>26;m=nd.binary_opening(m,np.ones((3,1)));Q=[]
        for i in range(n):
            o=vazio(a.shape[1],a.shape[0]);H=a.shape[0]
            for x in range(a.shape[1]):
                ys=np.where(m[:,x])[0]
                if len(ys)>5:v=a[ys,x,:3].copy();o[ys,x,:3]=np.roll(v,int(round(i*len(ys)/n*(1 if len(ys)<16 else round(len(ys)/16)/len(ys)*16))) if False else i*2,0);o[ys,x,3]=255
            Q.append(o)
        return np.concatenate(Q,1)
    a=np.concatenate([vira(F_),F_],1);assenta_largo(c,X,4,150,8);c.fixo('paredao',a,X-w,10-h);c.quadros([(agua(a[:,:w]),8,X-w//2,10,14),(agua(a[:,w:]),8,X+w//2,10,14)])
    P2=falesia(150,132,83,ROCHA,RELVA[1:],None,4);p(P2,X-226,9);P3=falesia(124,104,85,ROCHA,RELVA[1:],None,4);p(P3,X+232,9)
    beira_verde(c,233,52,lambda x:not 860<x<1200);r=random.Random(3)
    for k in range(12):x=X-150+k*27;p(PEDS[k%6] if k%3 else FETOS[(k*2)%6],x+r.randrange(-6,6),12+(k%3)*2,False)
    for x,dy,h_,s_,i_ in ((110,8,170,21,.10),(330,7,140,23,-.12),(520,9,188,25,.06),(1420,8,176,27,-.08),(1600,7,136,29,.14),(1830,9,182,31,-.10),(2050,7,150,33,.08)):poe_palmeira(c,g,x,dy,h_,s_,inc=i_,n=9+s_%3)
    p(B.tronco_caido(150,58,5,CASCA,RELVA[1:]),690,18);p(corta_(PALM_B),420,12);p(corta_(PALM_C),1730,12);p(vira(corta_(PALM_B)),1320,13)
    for x,w_,h_,s_ in ((232,60,34,3),(1518,70,38,5),(1936,56,30,7)):p(rocha_modelada(w_,h_,[(10,h_,h_*.6),(w_*.45,h_*.6,h_*.7),(w_-10,h_,h_*.6)],s_,ROCHA,16,5,.6),x,12)
    for x,k in ((190,0),(470,4),(1240,0),(1660,4),(1990,0)):p(BROMS[k] if x%4 else vira(BROMS[k]),x,14)
    c.LZ+=[[X-70,-20,90,'#7ce0e8',.35],[X+70,-20,90,'#7ce0e8',.35]];c.solta('borboleta',5,[('f0904c','fce0a0'),('7ce0e8','ffffff')],-70,60)
    return termina(c,2,g,G,[['queda',X,420,.6],['vento',1024,1500,.4]])
def dino3():
    """o cemitério de ossos: a caveira do pacote, costelas de gigante e os ninhos"""
    c=Palco('dino3','8a78b0','141014');ao_fundo(c,29,vx=700);perto(c,81,n=8,alto=(60,112));T3=pal('5a4034 7c5c46 9c7a5c b89672 ceb08a e0c8a4 f0dec0');chao_do_vale(c,331,[(160,96,200,60),(620,92,270,66),(1100,98,280,70),(1600,92,260,64),(1970,94,160,52)],[(-60,90,-12),(280,100,-15),(760,100,-13),(1180,90,-9),(1560,100,-15),(1960,90,-12)],T3,RELVA,26,lages=((420,128,66,16),(880,62,72,16),(1290,132,66,15),(1740,62,70,16)),fixa=((-144,220,88+BARRA,50),(1840,2192,88+BARRA,50)))
    g=c.grupo();G=c.grupo();p=c.poe;c.fixo('chao',c.terra,-MARGEM,-BARRA);beira_verde(c,333,44,flor=.2)
    p(costelas(6,142,5,30),420,13);p(costelas(5,118,9,28),1420,13);p(fossil(7),1010,17);p(vira(corta_(OSSADA)),700,15);p(corta_(OSSADA),1720,15);p(vira(cranio_do_vale()),1220,20)
    GAL=pal('1c1416 3a2620 5e4030 84603e ac8450 d0ac6c');OV=pal('5a3c34 8a6250 b88c6c dcb890 f4e0b8 fff8e0');MO=pal('8c2a20 b8402c d86a40')
    for x,s_ in ((184,3),(1572,5),(1930,7)):
        na,nb=ninho(112,40,s_,GAL);nn=na.copy()
        for k in range(3):base(nn,ovo(20,27,s_*7+k,OV,MO,k==1),34+k*21,27+(k%2)*2)
        cola(nn,nb,0,0);assenta_largo(c,x,12,60,7);p(nn,x,18)
    for x,dy,h_,s_,i_ in ((70,8,128,41,.12),(560,7,108,43,-.10),(860,8,150,45,.08),(1310,7,120,47,-.12),(1840,8,140,49,.10),(2100,8,126,51,-.08)):poe_palmeira(c,g,x,dy,h_,s_,inc=i_)
    for x,k in ((300,1),(800,4),(1120,2),(1500,0),(1660,3)):p(BROMS[k],x,13)
    for k,(x,dy) in enumerate(((560,22),(930,24),(1330,24),(1840,20),(320,22))):p(tom(ossada_solta(2+k),(1,.96,.86)),x,dy)
    return termina(c,3,g,G,[['vento',1024,1500,.7]],('f0e0c0','ffffff'))
def dino4():
    """a caldeira: chão de cinza, pedra negra com lava e o ninho do T-Rex. O meio fica livre para a luta"""
    CE='3a2034 54283c 743444 98444a b85a4c d4764e e89454 f4b05c fac86c fce088';c=Palco('dino4','3a2034','0c080a');cu=firmamento(CE,43,1.25,.06,1024,292);c.camada('ceu',cu,.05,-292);c.camada('nuvens',cirros(1408,130,47,pal('6a3440 8c444a b05c50'),.52,(190,12)),.09,-260,-9,.8)
    a,_=V.vulcao_vivo(5);m=vazio(1300,a.shape[0]+8);base(m,indexa(a,60),650,a.shape[0]+8);VY=-a.shape[0]+36;PL=V.pluma(420,190,5);yy,xx=grade(420,190);e=np.minimum(np.minimum(xx,419-xx)/70.,yy/36.)+(fbm(420,190,26,20,9,3)-.5)*.9;PL[e<.32]=0;PL=maior(PL,2);c.camada('fumo',(lambda q:(base(q,PL,680,196),q)[1])(vazio(1300,196)),.12,VY-150,0,.9);c.camada('vulcao',m,.12,VY)
    M4=vazio(1200,112);r=random.Random(7);BA=pal('140c12 281a20 40282a 5e3a34 82524a a87060')
    for k in range(10):h_=r.randrange(38,96);w=r.randrange(44,96);base(M4,nevoa(V.pico(w,h_,60+k,BA,4,None) if k%2 else V.basalto(w,h_,60+k,BA),'7a3c40',.34),int((k+.5)*120),112,True)
    c.camada('picos',indexa(M4,40),.24,-100);c.nevoa(.3,-46,44,'d8704c',.26,-10,45)
    m=vazio(1500,170)
    for k in range(8):base(m,nevoa(palmeira(r.randrange(70,124),90+k,pal('120c10 241618 3a2220 523026 6e4230 8c5a3c a87850'),pal('140c0e 281a18 402a22 5c3e2e 7a5640 987052'),6,L=36+k*2,inc=r.uniform(-.2,.2))[0],'5a2c34',.20),int((k+.5+r.uniform(-.3,.3))*188),170,True)
    c.camada('queimadas',indexa(m,40),.42,-158);c.nevoa(.5,-34,40,'c85c40',.22,12,49)
    T4=pal('2c2024 40302e 584238 70564a 886c5c a08474 b89e8c');R4=pal('1c1618 2c2220 40322a 564436 6e5a44 887256 a48e6c');RN=pal('120e14 221c24 383038 50464c 6c6064 8c8080 b0a4a0')
    cam=chao_calmo(c,431,T4,R4,16,longe=('b86048',.24),tipo='terra',cam_=clareiras(431,[(160,96,200,62),(640,96,300,72),(1080,98,360,78),(1560,96,300,70),(1960,94,170,54)],(88,56,12),16,.06,((-144,220,88+BARRA,52),)))
    P=facetas(LARG,CHAO+BARRA,433,46,.5)[1];yy,xx=grade(LARG,CHAO+BARRA);viva=fbm(LARG,CHAO+BARRA,120,50,435,3)>.56;q=(yy-BARRA>8)&(yy-BARRA<168)&viva;z=q&(P<2.4);c.terra[z,:3]=pal('8c2412')[0];z=q&(P<1.5);c.terra[z,:3]=pal('f07828')[0];z=q&(P<.8);c.terra[z,:3]=pal('ffd060')[0];z=q&(P>=2.4)&(P<5)&(bay(CHAO+BARRA,LARG)<.5);c.terra[z,:3]=(c.terra[z,:3]*.7+pal('8c2412')[0]*.3).astype(np.uint8)
    espalha(c,cam,[pedra_solta(12,7,3,RN),pedra_solta(16,8,7,RN)],437,26,k=.7);corte(c.terra,170+BARRA,RN[:6],'0c080a',439);yb,cr=nossa_margem(c,[],441,None,elevacoes=[(-60,90,-13),(260,90,-15),(700,80,-8),(1350,80,-8),(1760,110,-16),(2060,90,-14)],limiar=-5,lasca=(RN,11,pal('5a2418 8c3a20 c85c2c f08a3c')));luz_na_crista(c,yb,'f8a860',.45);sombra_da_frente(c.terra,-BARRA,.32,128,44);c.yb=yb;c.fixo('chao',c.terra,-MARGEM,-BARRA)
    g=c.grupo();G=c.grupo();p=c.poe;r=random.Random(11)
    for k in range(50):
        X=int(-130+(k+r.uniform(.1,.9))*2310/50);w=int(16+36*r.random()**1.6);centro=760<X<1420;w=min(w,26) if centro else w;p(pedregulho(w,int(w*r.uniform(.34,.5))+4,450+k*3,RN,None,max(7,w*.4),3.6),X,r.randrange(3,10),False)
    CR=pal('8c2c10 c8501c f08434 ffc860 ffe8a0')
    for x,w,h_,s_,dy in ((-60,150,150,5,9),(250,120,128,7,9),(1690,140,150,9,9),(2070,150,166,11,9)):p(V.pico(w,h_,s_,RN,4,CR),x,dy)
    for x,h_,s_ in ((420,104,13),(1540,112,15),(1880,92,17)):p(V.basalto(84,h_,s_,RN),x,12)
    p(costelas(5,112,21,28),590,13);p(vira(seca(corta_(OSSADA))),1470,15);p(seca(cranio_do_vale()),330,18)
    # o ninho do T-Rex, com o ovo que ficou inteiro
    GAL=pal('140e10 2a1c1a 463026 664a34 8c6a48 b4905c');na,nb=ninho(210,66,23,GAL,boca=.30);nn=na.copy();K=pal('4a2c30 7a4c40 b07c58 dcb488 f4e2bc fffaea');MO=pal('7c1c1c a82c24 cc4c34')
    for k,(x,rc) in enumerate(((62,1),(104,0),(146,1))):base(nn,ovo(34,44,31+k,K,MO,rc),x,43)
    cola(nn,nb,0,0);assenta_largo(c,1830,14,116,9);p(nn,1830,17)
    for x,dy,h_ in ((120,8,120),(730,7,96),(1385,7,104),(1985,8,126)):t_,cp,tt=palmeira(h_,int(x),pal('140c0e 2a1a18 44281e 623a26 845230 a86e3c c89454'),pal('140c0e 281a18 402a22 5c3e2e 7a5640 987052'),6,L=h_*.34);p(recorta(t_),x,dy)
    c.LZ+=[[x,y,q,'#e8541c',.34] for x,y,q in ((180,20,120),(560,120,110),(980,40,130),(1290,130,120),(1660,30,130),(1960,110,110))]+[[-60,-60,110,'#e8541c'],[250,-50,90,'#e8541c'],[1690,-60,110,'#e8541c'],[2070,-70,120,'#e8541c']]
    c.fecha();sombra_do_pe(c);c.im['plano']=c.plano;ordena(c,g,G);c.op('l',c.LZ);c.nevoa(.95,-34,46,'e88858',.14,-10,451);c.manchas(4,164,'ff9a50',.12,4,41,64,.55)
    RP=pal('08060a 141016 241a20 3a2a2c 6a4030');c.camada('rodape',rodape_de(1700,48,453,RP,[(pedregulho(120,38,455,RN,None,18),160,10),(pedregulho(84,28,457,RN),520,8),(pedregulho(130,42,459,RN,None,18),900,12),(pedregulho(96,34,461,RN),1290,10),(pedregulho(110,36,463,RN,None,16),1560,10)]),1.12,142,0,1,frente=True)
    c.nevoa(1.05,20,150,'d8704c',.09,20,465,frente=True);c.solta('brasa',64,['ffe8a0','f08434','c8501c'],-112,150);c.solta('poeira',36,['a89890','6c6064','d8c8bc'],-112,150);c.sons=[['lava',1024,1500,.6],['vento',1024,1500,.4]];return enxuga(c)
def entrada():
    """o vale dentro da ruptura da fonte, na praça: a mesma boca, a mesma beira que faísca e o anel de pedra na frente (cidade.py), com o cenário
    do pacote do outro lado. Devolve (folha, quadros, linha do pé em px a partir do horizonte)"""
    import cidade as C
    W,H=C.W_R,C.H_R;_,_,B=C.ruptura_quadros();m,_=C.fenda();a,_=C.anel();S=a.shape[0];_,_,_,(_,cy)=C.bacia();h=C.bacia()[0].shape[0];wy=19-h+cy;my=wy+12-S/2;lim=int(wy+2-(my-H/2))
    V=np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vale-rubro.png')).convert('RGB'));o=vazio(W,H);o[...,:3]=V[2:2+H,293:293+W];o[...,3]=255;o[~m]=0
    d=nd.distance_transform_edt(m);b=bay(H,W);z=m&(d<5)&(b<.62-d*.11);o[z,:3]=C.RUP[3]
    y0,x0=int(S/2)-H//2,S//2-W//2;an=a[y0:y0+H,x0:x0+W,3]>0;o[an]=0;qs=[]
    for q in range(6):
        f=o.copy();e=B[:,q*W:q*W+W];z=e[...,3]>0;f[z]=e[z];f[lim:]=0;qs.append(f)
    return np.concatenate(qs,1),6,int(my+H/2)
def poe_entrada():
    """grava a boca da praça no arquivo do jogo, ao lado das cenas: python3 dino.py entrada"""
    from cena import uri
    f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../lateral-arte-dino.js');t=open(f).read();i,j=t.index('{'),t.rindex('}')+1;v=json.loads(t[i:j]);a,n,pe=entrada()
    v['entrada']=dict(src=uri(a),w=a.shape[1]//n,h=a.shape[0],n=n,pe=pe);open(f,'w').write(t[:i]+json.dumps(v,separators=(',',':'))+t[j:]);return a,n,pe
CENAS=['dino1','dino2','dino3','dino4']
NOTA='Vale da Caldeira, o mundo dos dinossauros: acampamento, mata das cachoeiras, cemitério de ossos e caldeira. Recortes do cenário do pacote do dono e peças desenhadas na mesma paleta.'
if __name__=='__main__':
    if sys.argv[1:]!=['entrada']:roda_vivo('dino',[globals()[k] for k in CENAS],NOTA)
    poe_entrada()
