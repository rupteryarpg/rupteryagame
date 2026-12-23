# Peças das Ruínas de Cnossos, das Galerias do Esgoto e do Hades antigos, tiradas das folhas de piso do próprio jogo
# (ruinas-arte.js, esgotos-arte.js, submundo-arte.js). Lá cada objeto já vem de frente e com contorno escuro fechado: a água do
# balde de tinta entra pela beira da caixa, para no contorno e o que sobra é a peça, no tamanho de pixel do herói.
from dungeon import *
_L={}
def _folha(arq,nome):
    if (arq,nome) not in _L:_L[arq,nome]=folha(arq+'-arte.js',nome)
    return _L[arq,nome]
def luma(a):return (a[...,:3]*[.3,.59,.11]).sum(-1)
def solta(arq,nome,x,y,w,h,P=None,T=96,fura=(),fresta=3,fios=1,junto=0,tira=(),cru=0,casca=0,verde=0):
    """recorta o objeto que está em (x,y,w,h) da folha. P: contorno em px da folha, quando há outra peça encostada. T: claridade a partir
       da qual o ponto é chão. fura: pontos (x,y) da folha de onde a água também entra (vão de arco). fresta: a água só passa por abertura
       desta largura, senão ela entra pelas falhas do contorno. fios: corta as rachaduras do piso que encostam na peça.
       tira: polígonos que saem. cru: fica com tudo o que está dentro de P, e casca descasca até tantas camadas de piso claro que sobraram na
       beira, parando no contorno (verde=1: em planta, sai só o que é bege)"""
    a=_folha(arq,nome)[y:y+h,x:x+w].copy();m=np.ones((h,w),bool) if P is None else poligono(w,h,[(px-x,py-y) for px,py in P])
    for t in tira:m&=~poligono(w,h,[(px-x,py-y) for px,py in t])
    if cru:
        o=m&(a[...,3]>127);c=a[...,:3].astype(int);claro=(c[...,0]>c[...,1]+2)&(luma(a)>=62) if verde else luma(a)>=80
        for _ in range(casca or 3):o&=~(claro&~nd.binary_erosion(o,border_value=0))
    else:
        g=fresta+1;livre=np.pad((luma(a)>=T)|~m|(a[...,3]<128),g,constant_values=True);E=np.ones((fresta,fresta));l,n=nd.label(nd.binary_erosion(livre,E,border_value=1));fora=l==l[0,0]
        for px,py in fura:
            k=l[py-y+g,px-x+g]
            if k:fora|=l==k
        fora=nd.binary_dilation(fora,E)&livre;fora=nd.binary_dilation(fora,iterations=1)&livre;o=~fora[g:-g,g:-g]&m
    if fios:c=nd.binary_opening(o,np.ones((2,2)),iterations=fios);o&=nd.binary_dilation(c,iterations=1)
    l,n=nd.label(o)
    if n>1:
        t=nd.sum(o,l,range(1,n+1));k=t.max();o=np.isin(l,[i+1 for i in range(n) if t[i]>=k*(junto or .999)])
    a[~o]=0;a[o,3]=255;return recorta(a)
ru=lambda n,*a,**k:solta('ruinas','piso%d'%n,*a,**k) # 0 Átrio do Sol, 1 Pátio das Estátuas, 2 Templo Partido, 3 Labirinto de Astério
_R=dict(
 atena=lambda:ru(3,370,136,50,86),
 cabeca=lambda:ru(2,729,595,76,62),
 coluna=lambda:ru(2,468,601,34,81),
 coluna_alta=lambda:ru(0,306,98,42,98,P=((312,102),(339,102),(340,110),(336,114),(335,119),(335,168),(334,172),(339,175),(340,183),(341,184),(341,192),(311,192),(311,184),(312,183),(313,176),(317,172),(317,122),(316,118),(312,112)),cru=1),
 cipreste=lambda:ru(1,920,602,40,87),
 cipreste_medio=lambda:ru(1,334,94,40,90,P=((353,94),(358,104),(362,118),(368,136),(371,156),(370,172),(362,181),(360,186),(344,186),(344,180),(336,170),(334,156),(338,130),(346,108))),
 cipreste_alto=lambda:ru(2,396,134,56,136,P=((419,136),(425,136),(428,145),(430,153),(434,155),(436,165),(439,180),(442,186),(444,195),(444,205),(447,215),(449,220),(448,228),(447,238),(445,246),(441,252),(434,254),(431,257),(435,262),(436,267),(413,267),(416,262),(418,255),(410,254),(404,246),(400,240),(399,228),(399,222),(402,215),(406,206),(407,196),(404,190),(404,182),(408,172),(411,158),(414,152),(417,143)),cru=1,casca=9,verde=1),
 oliveira=lambda:ru(0,228,488,106,96,P=((231,532),(233,518),(244,512),(250,500),(270,494),(292,494),(302,499),(308,507),(314,506),(321,513),(327,520),(329,532),(325,543),(318,552),(300,552),(296,562),(306,568),(314,580),(246,582),(252,568),(268,558),(262,552),(246,556),(233,545))),
 oliveira2=lambda:ru(2,224,366,96,95,P=((226,412),(232,395),(246,378),(264,376),(270,384),(284,372),(296,382),(304,381),(310,392),(316,402),(316,424),(302,430),(290,430),(290,444),(302,458),(240,460),(246,444),(258,440),(256,430),(238,434),(227,424))),
 leao=lambda:ru(0,408,524,64,58,P=((410,581),(410,557),(417,555),(418,549),(415,545),(414,539),(418,533),(424,528),(434,527),(441,533),(446,543),(458,543),(466,549),(470,558),(472,582))),
 filosofo=lambda:ru(1,292,472,46,88,P=((306,477),(310,475),(317,475),(321,478),(322,484),(321,490),(325,491),(330,499),(333,508),(332,516),(331,530),(329,545),(331,549),(334,551),(334,558),(295,558),(295,551),(299,548),(300,545),(300,520),(297,511),(298,503),(301,494),(307,492),(309,489),(308,482)),cru=1,casca=1),
 escada=lambda:ru(1,140,219,90,62,P=((142,221),(156,221),(156,231),(214,231),(214,221),(228,221),(228,279),(142,279)),cru=1,casca=-1),
 escadao=lambda:ru(1,458,219,126,62,P=((460,221),(474,221),(474,231),(569,231),(569,221),(582,221),(582,279),(460,279)),cru=1,casca=-1),
 poste=lambda:ru(1,140,219,18,62,P=((142,221),(156,221),(156,231),(154,235),(154,268),(156,268),(156,279),(142,279),(142,268),(144,268),(144,235),(142,231)),cru=1,casca=-1),
 altar=lambda:ru(0,76,314,56,42,P=((81,325),(83,319),(98,319),(112,319),(122,319),(126,325),(125,330),(122,332),(121,344),(126,348),(126,353),(86,353),(86,349),(90,345),(90,341),(86,337),(85,331),(81,330)),cru=1),
 vasos=lambda:ru(0,62,332,30,30,P=((65,337),(67,335),(74,335),(77,343),(84,344),(87,350),(84,357),(70,358),(65,353)),cru=1),
 toco=lambda:ru(1,202,554,60,51),
 toco2=lambda:ru(1,411,514,46,39),
 caida=lambda:ru(1,763,572,64,36),
 arco=lambda:ru(1,58,264,106,103,P=((100,271),(119,271),(120,275),(128,278),(138,284),(145,288),(157,288),(158,297),(156,300),(156,308),(159,310),(159,315),(156,320),(155,350),(158,353),(158,365),(131,365),(131,357),(133,351),(134,340),(134,318),(131,313),(129,305),(125,299),(119,294),(112,292),(104,292),(96,295),(91,301),(89,309),(88,316),(86,320),(86,350),(90,354),(91,365),(61,365),(61,356),(64,350),(65,320),(61,315),(61,309),(64,307),(64,299),(62,296),(62,288),(74,288),(82,281),(92,276),(99,275)),cru=1),
 arcao=lambda:ru(3,458,8,124,120,P=((509,12),(531,12),(532,18),(543,21),(556,28),(561,32),(575,32),(576,42),(573,45),(574,55),(577,56),(577,64),(575,70),(574,90),(574,107),(577,109),(577,126),(463,126),(463,110),(467,107),(467,92),(467,72),(463,64),(463,56),(466,54),(466,42),(463,38),(463,32),(483,32),(492,24),(503,19),(508,17)),cru=1),
 templo=lambda:ru(2,428,102,186,178,P=((511,107),(531,107),(532,112),(533,118),(545,121),(560,126),(580,133),(600,141),(605,145),(605,153),(602,157),(595,161),(595,172),(592,178),(591,186),(589,190),(589,231),(592,232),(592,236),(595,240),(597,247),(599,252),(601,260),(607,262),(609,266),(609,278),(433,278),(433,267),(436,263),(440,261),(441,254),(444,248),(446,240),(449,234),(451,231),(451,190),(450,186),(449,178),(447,172),(447,162),(441,158),(438,152),(437,146),(441,143),(460,134),(480,127),(500,120),(509,117),(510,112)),cru=1),
 rochas=lambda:ru(2,624,150,108,76,P=((676,153),(690,153),(699,158),(701,167),(710,169),(714,186),(714,189),(722,190),(728,200),(725,206),(722,212),(723,222),(705,223),(697,217),(690,214),(680,216),(673,223),(668,227),(655,224),(640,223),(632,218),(631,200),(635,191),(643,189),(644,176),(656,163),(664,164),(669,161)),cru=1,casca=5),
 blocos=lambda:ru(0,128,624,64,56,P=((134,646),(135,640),(166,631),(174,634),(176,641),(176,648),(182,653),(184,662),(184,668),(172,672),(170,679),(150,679),(148,669),(133,668),(132,655),(139,655)),cru=1),
 moita=lambda:ru(1,254,166,36,30,P=((257,190),(255,180),(266,170),(276,171),(280,178),(288,182),(286,190),(276,194),(262,193)),cru=1))
_G={}
def R(k):
    """peça das ruínas pelo nome, cópia nova"""
    if k not in _G:
        a=_R[k]()
        for y0,y1 in GASTO.get(k,()):gasta_faixa(a,y0,y1,len(k)*7+abs(y0))
        _G[k]=a
    return _G[k].copy()
GASTO={'atena':((-15,None),),'leao':((-22,None),),'altar':((0,15),(-10,None)),'filosofo':((-12,None),)} # pedestais: a quina que as mãos e a chuva comeram
def gasta_faixa(a,y0,y1,seed,passo=(6,14)):
    """como gasta(), só numa faixa de linhas da peça e sem abrir buraco nela"""
    s=a[y0:y1];o=s.copy();r=random.Random(seed);x=d=0
    while x<a.shape[1]:
        l=r.randrange(*passo);d=r.choice([q for q in (-1,0,1) if q!=d]);q=s[:,x:x+l]
        if d>0:o[1:,x:x+l]=q[:-1]
        elif d<0:o[:-1,x:x+l]=q[1:]
        x+=l
    a[y0:y1]=o;return a
# ---------- luz e tamanho ----------
def beirada(a,cor_='2a2028',T=78):
    """fecha com 1 px escuro só onde a beira da peça ficou clara"""
    h,w=a.shape[:2];b=np.pad(a,((1,1),(1,1),(0,0)));m=b[...,3]>127;cl=m&(luma(b)>=T);d=np.zeros_like(m);d[1:]|=cl[:-1];d[:-1]|=cl[1:];d[:,1:]|=cl[:,:-1];d[:,:-1]|=cl[:,1:];z=d&~m;b[z,:3]=pal(cor_)[0];b[z,3]=255;return recorta(b)
def familias(a):
    """0 pedra, 1 ouro e bronze, 2 folha: a cor de cada ponto continua na família dele quando a peça cresce"""
    c=a[...,:3].astype(float)/255;mx=c.max(-1);mn=c.min(-1);s=(mx-mn)/np.maximum(mx,.01);r,g,b=c[...,0],c[...,1],c[...,2];return np.where((s>.46)&(r>g)&(mx>.30),1,np.where((g>r*1.02)&(g>b*1.12)&(mx>.18),2,0))
def tons(px,n):
    """n tons, do escuro ao claro, tirados dos pontos dados"""
    if len(px)<4:return np.repeat(px[:1] if len(px) else np.zeros((1,3)),n,0).astype(float)
    p=px[np.argsort((px*[.3,.59,.11]).sum(-1))].astype(float);return np.array([q.mean(0) for q in np.array_split(p,n)])
def cresce(a,f,seed=1,n=11,grao=.05,contorno='241c22',fy=None):
    """a peça maior com o pixel do mesmo tamanho: a claridade cresce lisa, volta a ter fio e é repintada com as cores da própria peça"""
    h,w=a.shape[:2];H,W=int(round(h*(fy or f))),int(round(w*f));m=a[...,3]>127;i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);L=(luma(a)/255.)[i[0],i[1]];F=familias(a)[i[0],i[1]];z=(H/h,W/w)
    zo=lambda q,o:nd.zoom(q,z,order=o,mode='nearest',grid_mode=True)[:H,:W]
    G=zo(L,3);G=G+.55*(G-nd.gaussian_filter(G,1.3))+(fbm(W,H,5,4,seed,2)-.5)*grao*2;M=zo(nd.gaussian_filter(m.astype(float),.45),3)+(fbm(W,H,6,6,seed+3,2)-.5)*.10>.5
    P=np.array([zo(nd.gaussian_filter((F==k).astype(float),.5),1) for k in range(3)]);K=P.argmax(0);o=vazio(W,H)
    for k in range(3):
        px=a[m&(familias(a)==k)][:,:3]
        if len(px)<6:continue
        t=tons(px,n);l=(t*[.3,.59,.11]).sum(-1)/255;zc=M&(K==k);o[zc,:3]=t[np.abs(G[zc][:,None]-l[None]).argmin(1)].round()
    o[M,3]=255;return contorna(o,contorno) if contorno else o
def luz_(a,mult=(1,1,1),soma=(0,0,0),sat=1.,gama=1.,n=0):
    """a mesma peça na luz da cena: cor do sol (mult), cor do ar (soma, 0 a 255), saturação e contraste. n: fecha em n cores"""
    v=a[...,:3].astype(float)/255;l=(v*[.3,.59,.11]).sum(-1)[...,None];v=np.clip(l+(v-l)*sat,0,1)**gama*np.array(mult)+np.array(soma)/255.;o=a.copy();o[...,:3]=np.clip(v*255,0,255).round();o[a[...,3]<128]=0
    if n:from dungeon import indexa;o=indexa(o,n)
    return o
def sol_de_lado(a,cor_='ffd890',f=.34,lado=-1,esp=3,sombra_k=.78):
    """beira acesa do lado do sol e o outro lado na sombra, em degraus"""
    m=a[...,3]>127;h,w=m.shape;xx=np.arange(w)[None];e=np.where(m.any(1),m.argmax(1),0)[:,None];d=np.where(m.any(1),w-1-m[:,::-1].argmax(1),0)[:,None];u=(xx-e)/np.maximum(1,d-e);u=u if lado<0 else 1-u;o=a.astype(float);c=pal(cor_)[0].astype(float)
    k=1-np.floor(np.clip((u-.52)/.48+(bay(h,w)-.5)*.3,0,.999)*4)/4*(1-sombra_k);o[...,:3]*=k[...,None];q=m&(np.roll(~m,esp if lado<0 else -esp,1)|(xx-e<esp if lado<0 else d-xx<esp))&(luma(a)>70);o[q,:3]=o[q,:3]*(1-f)+c*f;r=a.copy();r[...,:3]=np.clip(o[...,:3],0,255);r[~m]=0;return r
def recorte_de_sol(a,cor_='ffe6a0',de=(1,-1),f=.80,esp=2,so_claro=0):
    """contraluz: a beira virada para o sol perde o contorno escuro e acende, um pouco menos a cada px para dentro. de: para que lado o sol está"""
    m=a[...,3]>127;h,w=m.shape;o=a.astype(float);c=pal(cor_)[0].astype(float);P=np.pad(m,esp+1);n=fbm(w,h,16,16,w+h,2);dentro=np.zeros((h,w))
    for k in range(1,esp+1):
        for dx,dy in ((de[0]*k,0),(0,de[1]*k),(de[0]*k,de[1]*k)):
            if (dx,dy)==(0,0):continue
            v=P[esp+1+dy:esp+1+dy+h,esp+1+dx:esp+1+dx+w];dentro=np.maximum(dentro,np.where(m&~v,1-(k-1)/esp,0))
    z=dentro*(n>.34)*f;o[...,:3]=o[...,:3]*(1-z[...,None])+c*z[...,None];r=a.copy();r[...,:3]=np.clip(o[...,:3],0,255);r[~m]=0;return r
def listras(w,h,seed,p,n=14,lar=(40,190),alt=(2,6)):
    """nuvens finas e compridas de fim de dia: manchas chapadas de borda nítida, em dois ou três tons. Repete na largura"""
    r=random.Random(seed);o=vazio(w,h)
    for k in range(n):
        L=r.randrange(*lar);A=r.randrange(*alt);H=A*2+6;yy,xx=np.mgrid[0:H,0:L].astype(float);u=xx/(L-1.);e=A*np.sin(np.pi*u)**.6*(.55+.9*linha(L,L*.22,seed+k*3,3));y=yy-H/2-(linha(L,L*.5,seed+k*5,2)-.5)*4;m=(y>-e*.8)&(y<e*.45);t=np.where(y<-e*.25,.85,np.where(y<e*.12,.5,.15));c=vazio(L,H);q=m&(np.sin(np.pi*u)>.05);c[q]=p[np.clip((t*len(p)).astype(int),0,len(p)-1)][q].repeat(1,0) if 0 else np.concatenate([p[np.clip((t*len(p)).astype(int),0,len(p)-1)],np.full((H,L,1),255,np.uint8)],2)[q];cola(o,c,int((k+r.random())*w/n),int(r.random()**1.0*(h-H)),True)
    return o
def sombra_longa(c,img,x,dy,sx=.62,sy=.30,k=(.66,.62,.74),comp=1.0,borda=1):
    """a silhueta da peça deitada no chão, do lado contrário do sol. sx e sy: quanto anda para o lado e para a frente a cada px de altura"""
    m=img[...,3]>127;h,w=m.shape;o=c.terra;H,W=o.shape[:2];ys,xs=np.where(m);alt=(h-1-ys)*comp;X0=x-w//2+MARGEM;Y=(BARRA+dy-1+alt*sy);X=X0+xs+alt*sx;S=np.zeros((H,W),bool)
    for e in (0,.5):
        a=np.clip(np.round(X+e*sx).astype(int),0,W-1);b=np.round(Y+e*sy).astype(int);v=(b>=BARRA+dy-2)&(b<H)&(X>0)&(X<W-1);S[b[v],a[v]]=True
    S=nd.binary_closing(S,iterations=2);S=nd.binary_opening(S,np.ones((2,2)));c.sombras=getattr(c,'sombras',np.zeros((H,W),bool))|S;c.sombra_k=k
def deita_sombras(c):
    """assa todas as sombras compridas de uma vez: onde duas se cruzam não escurece duas vezes; a beira sai em pontilhado"""
    if getattr(c,'sombras',None) is None:return
    S=c.sombras;H,W=S.shape;f=nd.uniform_filter(S.astype(float),3);z=(f>.62)|((f>.28)&(np.add.outer(np.arange(H),np.arange(W))%2==0));z&=c.terra[...,3]>0;c.terra[z,:3]=(c.terra[z,:3]*np.array(c.sombra_k)).astype(np.uint8);c.sombras=None
# ---------- pincéis das ruínas ----------
PAREDAO=pal('2f2629 43363a 574849 6c5a55 836e60 9c856e b69d7f d0b794 e6d2ae');TIJOLO=pal('3a2c2a 55433c 6f5a4c 86705c 9b846c b09a7e c4b092 d8c8a8');CAPA=pal('5a4a44 7d6a5a a2917c b8a78e c9baa0 d6c9b0 e6dbc2 f6efdc')
HERA=pal('1f2a20 2f3d28 44522f 5d6a38 7a8544 9aa257 bcbf78');OCRE=pal('4a3420 6e4c26 94682c b98a3a d8ae58')
def pavimento(w,h,seed,p,areia,tam=42,ach=.50,centro=88,meia=48,solta=20,falta=.05,lasca=.16,persp=(.46,1.12),mancha=2.4,var=1.1,fixa=(),abre=(),miolo=None,fundo=3.2,fora=0,mato=0,junta=.34):
    """lajes de forma livre, menores ao longe. Na beira o piso acaba pedra por pedra: onde falta laje aparece a areia, mais funda, com a
       grossura da pedra de cima. fixa: [(x0,x1,centro,meia)] · abre: [(x,meia largura)] onde as lajes chegam até o fundo ·
       miolo(xx,yy): cor extra por cima da laje (mosaico) · fundo: px de sombra da beira · fora=1: a areia fica no meio e as lajes, em volta · mato=1: no lugar da areia, relva · junta: parte das juntas que é funda"""
    r=np.random.RandomState(seed);pts=[];y=-tam*.4
    while y<h+tam:
        s=tam*(persp[0]+(persp[1]-persp[0])*min(1,max(0,(y-BARRA)/(h-BARRA-46))));x=-tam*r.rand()*2
        while x<w+tam:pts.append((x+(r.rand()-.5)*s*.55,y+(r.rand()-.5)*s*ach*.55));x+=s*(.70+.66*r.rand())
        y+=s*ach*.90
    P=np.array(pts);n=len(P);yy,xx=np.mgrid[0:h,0:w].astype(float);wx=(fbm(w,h,15,9,seed+4,2)-.5)*5;wy=(fbm(w,h,15,9,seed+5,2)-.5)*3;d,i=cKDTree(P/[1,ach]).query(np.stack([(xx+wx).ravel(),((yy+wy)/ach).ravel()],1),k=2);d=d.reshape(h,w,2);i=i.reshape(h,w,2)[...,0];f=d[...,1]-d[...,0]
    c=centro+(linha(w,230,seed+6,3)-.5)*40;m=meia+(linha(w,140,seed+7,3)-.5)*30
    for x0,x1,ce,me in fixa:x=np.arange(w);u=np.clip(1-np.maximum(x0-x,x-x1)/150,0,1);u=u*u*(3-2*u);c=c*(1-u)+ce*u;m=m*(1-u)+me*u
    X=np.clip(P[:,0].astype(int),0,w-1);e=np.abs(P[:,1]-c[X])-m[X]
    for x0,l in abre:e=np.where((P[:,1]<c[X])&(np.abs(P[:,0]-x0-MARGEM)<l*(.75+.5*r.rand(n))),np.minimum(e,-solta*.6),e)
    if fora:e=-e
    tem=(e+(r.rand(n)-.5)*2*solta<0)&(r.rand(n)>falta);T=tem[i]
    # laje quebrada: um canto dela some
    a=r.rand(n)*6.283;q=((xx-P[i,0])*np.cos(a)[i]+(yy-P[i,1])/ach*np.sin(a)[i])/tam+(ruido(w,h,6,5,seed+8)-.5)*.3;T&=~((r.rand(n)<lasca+.5*(np.abs(e)<solta*.8))[i]&(q>.16));T=nd.median_filter(T,3)
    N=len(p);dy=(yy-P[i,1])/(tam*ach);dx=(xx-P[i,0])/tam;t=N*.55+((r.rand(n)-.5)*2*var)[i]+(fbm(w,h,120,46,seed+9,3)-.5)*mancha*1.6+(ruido(w,h,7,4,seed+10)-.5)*.9
    b=f<3.6;l=-(dx*.7+dy*1.1);t=np.where(b&(l>.12),t+.85,t);t=np.where(b&(l<-.16),t-.75,t);t=np.where(ruido(w,h,5,3,seed+11)>.90,t-1.1,t);t=np.where(f<1.45,np.where(ruido(w,h,26,12,seed+12)<junta,.95,1.9),np.maximum(2.05,t));K=np.clip(t,0,N-1).astype(int);o=vazio(w,h);o[...,3]=255;o[...,:3]=p[K]
    if miolo is not None:miolo(o,T,f)
    s=relva(w,h,areia,seed+13,1.0) if mato else terra(w,h,areia,seed+13,1.3);A=areia[np.clip(s,0,len(areia)-1)];o[~T,:3]=A[~T]
    # a grossura da laje de cima e a sombra dela na areia; do outro lado, areia que subiu na pedra
    g=~T;ant=np.zeros((h,w),bool)
    for k in range(1,int(fundo)+3):
        u=np.zeros_like(T);u[k:]=T[:-k];z=g&u&~ant
        if k<=2:o[z,:3]=p[1 if k==1 else 0]
        else:o[z,:3]=(o[z,:3]*.72).astype(np.uint8)
        ant|=z
    u=np.zeros_like(T);u[:,2:]=T[:,:-2];z=g&u&~ant;o[z,:3]=(o[z,:3]*.80).astype(np.uint8);u=np.zeros_like(T);u[:-1]=T[1:];z=T&~np.roll(T,1,0);o[z&(ruido(w,h,8,4,seed+14)>.25),:3]=p[-1]
    return o,T
def rachado(o,T,seed,n,cor_='4b3a34',claro=None,comp=(8,26)):
    """riscos escuros e curtos no piso, como os do mapa antigo"""
    r=random.Random(seed);H,W=T.shape;c=pal(cor_)[0]
    for _ in range(n):
        x=r.randrange(6,W-6);y=r.randrange(BARRA+8,H-60)
        if not T[y,x]:continue
        a=r.choice((.4,.9,2.4,2.8))+(r.random()-.5)*.6;c_=r.randrange(*comp)
        for i in range(c_):
            if i%5==0:a+=(r.random()-.5)*1.5
            x+=math.cos(a);y+=math.sin(a)*.55;X,Y=int(x),int(y)
            if not(2<X<W-3 and BARRA<Y<H-56) or not T[Y,X]:break
            o[Y,X,:3]=c
            if i<c_*.35:o[Y,X+1,:3]=c
            if claro is not None and r.random()<.5:o[min(H-1,Y+1),X,:3]=pal(claro)[0]
def hera(a,seed,p=HERA,q=.5,comp=(4,22),onde=None,cheia=1.0):
    """hera que nasce nas quinas de cima e cai pela pedra em cachos de folhinhas"""
    H,W=a.shape[:2];m=a[...,3]>127;t=m&~np.roll(m,1,0);t[0]=m[0];r=random.Random(seed);n=ruido(W,H,22,40,seed)
    if onde is not None:t&=onde
    for y,x in sorted(zip(*np.where(t))):
        if n[y,x]<q or r.random()>.62*cheia:continue
        c=int(comp[0]+(comp[1]-comp[0])*r.random()**2*(n[y,x]-q)/(1-q)*1.6);X=x+0.
        for j in range(-1,c):
            X+=(r.random()-.5)*1.1;k=r.random();L=[(0,0),(1,0)] if k<.5 else [(0,0),(-1,0),(0,1)] if k<.8 else [(0,0)];v=min(len(p)-1,max(0,int((.72-.55*j/max(1,c)+(r.random()-.5)*.35)*len(p))))
            for dx,dy in L:
                u,b=int(X)+dx,y+j+dy
                if 0<=u<W and 0<=b<H and (m[b,u] or (j<1 and b>=0)):a[b,u,:3]=p[v];a[b,u,3]=255
    return a
def muro(L,h,seed,p=TIJOLO,capa=CAPA,topo=None,queda_=.7,capeado=.62,verde=HERA,alt=(9,14),larg=(15,33),entulho=1,cheia=1.0):
    """muro de arrimo em ruína: fiadas de pedra, alto comido pedra a pedra, capeamento claro só em alguns trechos, hera e entulho no pé.
       topo(u) 0 a 1: quanto do muro ainda está em pé"""
    W=L+30;H=h+14;r=np.random.RandomState(seed);R_=random.Random(seed);xx=np.arange(W);u=(xx-15)/max(1,L);t=np.array([topo(min(1,max(0,v))) for v in u]) if topo else np.ones(W);t=t*(1-.16*np.clip((linha(W,46,seed+1,3)-.45)*3,0,1)*queda_);t=np.where((u<0)|(u>1),0,t)
    b=r.randint(9,17,W);k=np.cumsum(np.arange(W)%13==0);de=r.rand(k.max()+2)[k];al=h*np.clip(t,0,1);al=np.where(al<h-3,al-queda_*9*de,al);yy=np.arange(H)[:,None];m=(yy>=H-3-al)&(al>5);m=quebra(m,seed+3,2.2,7);m[:H-4-h]=False;m&=yy<H-2-2.4*ruido(W,2,8,2,seed+5)[0]
    o=alvenaria(m,seed+4,p,alt,larg,.22,3.0,0,.03);k=1-np.clip((yy-(H-h))/h,0,1)*.26;k=np.where(H-3-yy<8,k*.78,k);k=np.floor((k+(bay(H,W)-.5)*.06)*14)/14;o[m,:3]=(o[m,:3]*np.broadcast_to(k,(H,W))[m][:,None]).astype(np.uint8);e=m&~np.roll(m,1,0);o[e|np.roll(e,1,0)&m]=np.clip(o[e|np.roll(e,1,0)&m]*[1.22,1.2,1.16,1],0,255).astype(np.uint8)
    x=15
    while x<L+10: # capeamento: lajes claras, cada uma um pouco fora do lugar, só onde o muro ainda está inteiro
        w=r.randint(17,37);z=al[min(W-1,x):min(W,x+w)]
        if len(z)>8 and z.min()>=h*.93 and r.rand()<capeado:
            e=9+r.randint(0,3);q=np.ones((e,w),bool);q=quebra(np.pad(q,3),seed+x,1.4,6)[3:-3,3:-3];v=np.arange(e)[:,None]/e;c=vazio(w,e);tt=.80-.42*v+(fbm(w,e,9,4,seed+x,2)-.5)*.40-.10*np.arange(w)/w;c[q]=tinta(np.clip(np.broadcast_to(tt,(e,w)),.05,.99),capa[1:],.12)[q];c=contorna(c,'3a2c2a')
            if r.rand()<.4:c=deita(c,r.choice((-2,2,3)))
            cola(o,c,x+r.randint(-1,2),int(H-3-h-4+r.randint(0,3)))
        x+=w+r.randint(0,3)
    o=contorna(o,'2e2322')[1:-1,1:-1]
    if entulho: # pedras que caíram, no pé e debaixo das falhas
        for _ in range(int(L/26*entulho)+2):
            x=R_.randrange(8,W-10);q=R_.randrange(5,12);s_=rocha(silhueta(q*2,int(q*1.2),lambda v:math.sin(math.pi*min(1,max(0,v)))**.45*.9,R_.randrange(999),1.2,6),R_.randrange(999),CAPA[:7] if R_.random()<.4 else p,max(7,q),.8,volume=.9,desce=.5);base(o,s_,x,H-R_.randrange(0,3))
    if verde is not None:hera(o,seed+9,verde,.46,(3,int(h*.62)),cheia=cheia)
    return recorta(o)
def quebra_topo(a,seed,y,lado=1,claro=None,inc=.8):
    """parte a peça na diagonal a partir da linha y, com a fratura clara"""
    h,w=a.shape[:2];xx=np.arange(w);l=(a[...,3]>0).any(0).nonzero()[0];u=(xx-l.min())/max(1,l.max()-l.min());c=y+(u if lado>0 else 1-u)*inc*w*.6+(ruido(w,2,4,2,seed)[0]-.5)*7;yy=np.arange(h)[:,None];o=a.copy();o[yy<c]=0;m=o[...,3]>0;b=m&(~np.roll(m,1,0)|~np.roll(m,2,0)|~np.roll(m,3,0));b[0]=False;t=.75+.3*(ruido(w,h,4,3,seed+1)-.5);q=tinta(np.clip(t,0,.99),CAPA[3:] if claro is None else claro,.2);o[b]=q[b];return contorna(maior(o,1),'2a2028')
def gasta(a,seed,passo=(7,21),forca=1):
    """degrau e quina pisados por séculos: cada trecho curto da peça sobe ou desce 1 px, sempre diferente do vizinho, e a linha comprida deixa de existir"""
    h,w=a.shape[:2];o=a.copy();r=random.Random(seed);x=0;d=0
    while x<w:
        l=r.randrange(*passo);d=r.choice([q for q in (-1,0,1) if q!=d])
        if d:o[:,x:x+l]=np.roll(a[:,x:x+l],d*forca,0);o[(0 if d>0 else h-1),x:x+l]=0
        x+=l
    return o
def tambores(a,seed,y0=0,y1=None,fatias=None,passo=(8,17)):
    """pedras empilhadas que saíram do prumo: cada tambor de coluna, ou fiada de pilar, vai 1 px para um lado, diferente do de baixo. fatias=[(x0,x1)]"""
    o=a.copy();y1=a.shape[0] if y1 is None else y1
    for i,(x0,x1) in enumerate(fatias or [(0,a.shape[1])]):s=a[y0:y1,x0:x1];o[y0:y1,x0:x1]=gasta(s.transpose(1,0,2),seed+i*7,passo).transpose(1,0,2)
    return o
def ferida(a,seed,n,p=None,raio=(4,11)):
    """lascas grandes arrancadas da beira de cima e das quinas"""
    p=CAPA if p is None else p;o=a.copy();h,w=a.shape[:2];r=random.Random(seed);m=a[...,3]>0;b=m&~nd.binary_erosion(m);ys,xs=np.where(b);yy,xx=np.mgrid[0:h,0:w]
    for _ in range(n):
        i=r.randrange(len(xs));R_=r.uniform(*raio);z=quebra(np.pad(((xx-xs[i])/R_)**2+((yy-ys[i])/(R_*.7))**2<1,3),seed+i,2,5)[3:-3,3:-3];o[z]=0;e=nd.binary_dilation(z,iterations=2)&(o[...,3]>0);o[e]=tinta(.30+.5*ruido(w,h,4,3,seed+i),p,.2)[e]
    return o
def fuste(alt=1.0,seed=1,tipo='coluna',quebrada=0,trinca_=2,verde=.62,inclina=0,luz=None):
    """coluna canelada do mapa antigo em altura própria, com rachadura, hera e topo partido. Nenhuma sai igual à outra"""
    a=R(tipo);h=a.shape[0];y0,y1=(18,60) if tipo=='coluna' else (24,70);n=int(round(h*(alt-1)))
    if n<0:k=min(-n,y1-y0-6);a=encurta(a,y0+3+seed%5,y0+3+seed%5+k)
    elif n>0:
        m=a[y0:y1];a=np.concatenate([a[:y0]]+[m]*(n//len(m))+[m[:n%len(m)]]+[a[y0:]],0)
    if seed%2 and tipo=='coluna_alta':a=vira(a)
    H,W=a.shape[:2];t=(fbm(W,H,14,24,seed,3)-.5)*.5;k=1+np.floor((t+(bay(H,W)-.5)*.05)*9)/9;v=a[...,3]>0;a[v,:3]=np.clip(a[v,:3]*k[v][:,None],0,255).astype(np.uint8);trinca(a,seed+3,CAPA,trinca_,comp=(12,34))
    a=tambores(np.pad(a,((0,0),(1,1),(0,0))),seed+9,15,a.shape[0]-13,None,(12,23))
    if quebrada:a=quebra_topo(a,seed+5,quebrada,1 if seed%2 else -1)
    if verde:hera(a,seed+7,HERA,verde,(3,18))
    if inclina:a=deita(a,inclina)
    return a
def deita(a,graus):
    """gira a peça poucos graus sem borrar"""
    i=Image.fromarray(a,'RGBA').rotate(graus,Image.NEAREST,expand=True);o=np.array(i);o[...,3]=np.where(o[...,3]>127,255,0);return recorta(o)
def ramo(w,h,seed,p,tr=None,lado=1,folhas=1.0):
    """galho de oliveira que entra pelo alto da tela: pau torto que afina, raminhos para baixo e para os lados e folha fina em cachos cheios"""
    o=vazio(w,h);r=random.Random(seed);tr=pal('1c1512 2e231c 4a382a 6b523c') if tr is None else tr;P=[(0,2,5.2)];x,y,a=0.,2.,.10
    while x<w*.80 and len(P)<9:a=max(-.15,min(.55,a+(r.random()-.42)*.40));x+=w*.12*math.cos(a);y+=w*.12*math.sin(a);P.append((x,min(h*.42,y),max(1.,5.2*(1-x/w)**1.2)))
    R_=[]
    for i,(x,y,l) in enumerate(P[1:]): # raminhos: mais compridos perto do tronco
        for k in range(2+(i%2)):b=r.choice((r.uniform(.5,1.7),r.uniform(.9,2.0),r.uniform(-.2,.5)));c=r.uniform(.5,1)*(h-y)*(.95-.45*i/len(P));R_.append((x+r.uniform(-4,4),y,b,c))
    for x,y,b,c in R_:tubo(o,[(x,y,1.5),(x+math.cos(b)*c*.5,y+math.sin(b)*c*.45,1.1),(x+math.cos(b)*c*.85,min(h-3,y+math.sin(b)*c),.7)],tr,seed,contorno=False)
    tubo(o,P,tr,seed,casca=.4,fios=3);F=[]
    for x,y,b,c in R_+[(q[0],q[1],r.uniform(-.3,.6),14) for q in P[2:]]:
        for j in range(int(c*1.15)):
            u=j/(c*1.15);X=x+math.cos(b)*c*.9*u+r.uniform(-4,4);Y=y+math.sin(b)*c*u+r.uniform(-3,3)
            if r.random()<folhas:F.append((X,Y,b+r.uniform(-1.3,1.3),r.uniform(4,7.4),r.random()))
    F.sort(key=lambda q:q[4])
    for X,Y,b,c,z in F:
        for j in range(int(c)):
            e=1.5*math.sin(math.pi*min(1,(j+.6)/c))
            for s in (0,1):
                u=int(X+math.cos(b)*j-math.sin(b)*s*e*.7);v=int(Y+math.sin(b)*j+math.cos(b)*s*e*.7)
                if 0<=u<w and 0<=v<h:o[v,u,:3]=p[min(len(p)-1,int((.12+.56*z+.26*(s==0)-.14*(v/h))*len(p)))];o[v,u,3]=255
    return o if lado>0 else vira(o)
def contraforte(w,h,seed,p=PAREDAO,mato=None,capa=1,luz=-1):
    """um bico do rochedo do mapa antigo: estrias em pé que abrem para baixo, patamares, topo claro e torto, um lado no sol e o outro na sombra"""
    r=random.Random(seed);u=np.arange(w)/(w-1);n1=linha(w,w*.34,seed,3,g=.6);n2=linha(w,13,seed+1,3,g=.6);a=np.sin(np.pi*np.clip(u,0,1))**.42*(.62+.62*n1)*h+(n2-.5)*h*.16
    for _ in range(2+w//60):c=r.uniform(.12,.88);l=r.uniform(.03,.08);a-=h*r.uniform(.10,.30)*np.clip(1-np.abs(u-c)/l,0,1)**.8 # fendas
    a=np.where(a>h*.9,h*.9+(a-h*.9)*.3,a);a=np.minimum(a,h-1);a[0]=a[-1]=0;H,W=h,w;yy=np.arange(H)[:,None];m=yy>=H-a;topo=np.where(m.any(0),m.argmax(0),H)[None];prof=(yy-topo).astype(float);al=np.maximum(16,a)[None]
    x=np.arange(W)[None]+(fbm(W,H,26,40,seed+3,2)-.5)*16+(np.arange(W)[None]-W/2)*-.22*np.clip(prof/al,0,1);G=np.random.RandomState(seed).rand(400);f=lambda e,s:(lambda q:(lambda i,v:G[i%400]*(1-v)+G[(i+1)%400]*v)(np.floor(q).astype(int),(q-np.floor(q))**1.6))(x/e+s)
    e=f(11,90)*.62+f(4.2,190)*.38;d=1-np.abs(2*e-1);t=.50+(e-.5)*1.05+.20*d-.30*np.clip(prof/al,0,1)+(fbm(W,H,70,46,seed+5,3)-.5)*.5
    for k in range(1,4): # patamar curto: degrau que pega sol, com sombra embaixo
        y=al*(k*.24+.16*(linha(W,w*.3,seed+k*17,2)-.5)*2)+6*(ruido(W,2,7,2,seed+k*7)[:1]-.5);b=np.abs(prof-y);z=(ruido(W,H,24,60,seed+k*9)>.60);t=np.where((b<1.6)&z,t+.20,t);t=np.where((prof>y+1.6)&(prof<y+6)&z,t-.16,t)
    lado=(u[None]-.5)*luz;t=t+np.clip(-lado,-.5,.5)*-.0+np.clip(lado*1.0,-.34,.30)
    if capa:g=3+7*ruido(W,2,16,2,seed+11)[:1]+4*(ruido(W,2,5,2,seed+12)[:1]-.5);t=np.where(prof<g,.93+.2*(ruido(W,H,6,4,seed+13)-.5)-.02*prof,t);t=np.where((prof>=g)&(prof<g+4),t-.22,t)
    n=len(p);k=limpa(np.clip(t*n,0,n-1).astype(int));o=vazio(W,H);o[m,:3]=p[k[m]];o[m,3]=255;b=m&~nd.binary_erosion(np.pad(m,1,mode='edge'))[1:-1,1:-1];o[b,:3]=p[0]
    if mato is not None:
        for _ in range(int(w/26)):
            q=r.randrange(4,w-4);R_=r.randrange(3,8);k_=int(topo[0,q]) if r.random()<.6 else int(topo[0,q]+a[q]*r.uniform(.2,.5))
            if a[q]>h*.35 and k_<h-6:g=vazio(R_*3+4,R_*2+4);folhagem(g,R_*1.5+2,R_+2,R_*1.3,R_,mato,r.randrange(999),dens=1.0,folha=2);cola(o,g,q-R_*3//2,k_-R_-1)
    return o
def rochedos(w,h,seed,L,p=PAREDAO,mato=None,cor_=None,f=.5,df=.0):
    """fileira de contrafortes, dos de trás para os da frente. L=[(centro, largura, altura 0 a 1, plano 0 = fundo a 1 = frente)]. cor_ e f: névoa
       do plano de trás; df: quanto ela cai até o da frente. Repete na largura"""
    o=vazio(w,h);base(o,vazio(2,2),0,0)
    for i,(c,l,al,z) in enumerate(sorted(L,key=lambda q:q[3])):
        a=contraforte(int(l),int(h*al),seed+i*13,p,mato)
        if cor_:a=nevoa(a,cor_,f-df*z)
        base(o,a,c,h+int(4*z),True)
    return o
def bloco(w,h,seed,p=CAPA,gira=0):
    """pedra lavrada que caiu: tampo claro, face da frente, quina lascada e um resto de moldura"""
    W=w+8;H=h+8;yy,xx=np.mgrid[0:H,0:W].astype(float);t_=max(4,int(h*.32));m=(xx>=4)&(xx<4+w)&(yy>=4)&(yy<4+h);m=quebra(m,seed,2.0,7);r=random.Random(seed);qx=4+r.choice((0,w));qy=4+r.choice((0,h));m&=((xx-qx)**2+((yy-qy)*1.3)**2>(min(w,h)*r.uniform(.3,.6))**2);n=(fbm(W,H,14,8,seed+1,3)-.5)*.5;t=np.where(yy<4+t_,.84,.52)-.16*(xx-4)/w+n;t=np.where(np.abs(yy-4-t_)<.8,t+.12,t);t=np.where((yy>4+h*.62)&(yy<4+h*.62+1.6),t-.24,t);t=np.where((yy>4+h*.62+1.6)&(yy<4+h*.62+3),t+.10,t);o=vazio(W,H);o[m]=tinta(np.clip(t,.03,.99),p,.14)[m];o=contorna(maior(o,1),'2e2322');trinca(o,seed+3,p,2,comp=(8,20));return deita(o,gira) if gira else o
def sebe(w,h,seed,p,flor=None,tam=(8,14)):
    """moita alta de jardim: copa redonda em tufos, base na sombra e flor nas pontas claras"""
    r=random.Random(seed);M=22;W=w+2*M;H=h+M+4;P=[(M+w*(.20+.60*r.random()),M+h*(.34+.20*r.random()),w*.17,h*.20) for _ in range(3)]+[(M+w*.5,M+h*.62,w*.36,h*.26),(M+w*(.24 if seed%2 else .76),M+h*.74,w*.20,h*.18)];o=massa(W,H,P,seed,p,tam,.85,.04);yy=np.arange(H)[:,None];k=1-np.floor(np.clip(((yy-M)/h-.40)*1.4+(bay(H,W)-.5)*.2,0,.999)*5)/5*.46;o[...,:3]=(o[...,:3]*k[...,None]).astype(np.uint8);o[yy>M+h-3*ruido(W,2,9,2,seed+3)[0][None]]=0
    if flor is not None:
        C=pal(flor);L=luma(o)
        for _ in range(int(w*h/120)):
            x=r.randrange(3,W-4);y=r.randrange(2,int(M+h*.72))
            if o[y,x,3] and L[y,x]>70:
                for dx,dy,q in ((0,0,3),(1,0,2),(-1,0,2),(0,1,1),(0,-1,2)):
                    if o[y+dy,x+dx,3]:o[y+dy,x+dx,:3]=C[q]
    return contorna(maior(recorta(o),1),'0c1a14')
def guirlanda(w,cai,seed,p,flor,fita=None):
    """cordão de louro com flores pendurado entre duas pontas. Devolve a peça e a linha onde ele prende"""
    r=random.Random(seed);C=pal(flor);H=cai+34;o=vazio(w+16,H);fio=lambda u:8+cai*(1-(2*u-1)**2)
    if fita is not None:
        F=pal(fita)
        for x0,s in ((8,1),(w+7,-1)):
            for j in range(20):
                for d in range(-2,3):x=x0+s*int(1.5+1.6*math.sin(j*.42))+d;y=8+j;o[y,x]=[*F[3 if d<0 else 2 if d<2 else 1],255] if j<18+d%2*2 else o[y,x]
    F_=[]
    for i in range(int(w/2.3)): # folhas de louro aos pares, saindo do cordão
        u=(i+.5)/(w/2.3);g=1+.45*math.sin(u*3.1416)
        for s in (-1,1):F_.append((8+u*w,fio(u),(r.uniform(.5,1.0) if s>0 else r.uniform(-1.0,-.5))*1.2,r.uniform(3.4,5.6)*g,s,(1 if u<.5 else -1)))
    r.shuffle(F_)
    for x,y,an,l,s,d in sorted(F_,key=lambda q:-q[4]):
        for j in range(int(l)+1):
            X=int(round(x+d*j*math.cos(an)));Y=int(round(y+j*math.sin(an)));k=(.62 if s<0 else .34)+.28*j/l+r.uniform(-.10,.10);c=p[max(0,min(len(p)-1,int(k*len(p))))]
            if 0<=X<o.shape[1] and 0<=Y<H:
                o[Y,X]=[*c,255]
                if 0<j<l-1 and Y+1<H:o[Y+1,X]=[*p[max(0,int(k*len(p))-1)],255]
    for i in range(int(w/11)):
        u=(i+.5+r.uniform(-.2,.2))/(w/11);x=int(8+u*w);y=int(fio(u)+r.randrange(-2,3));c=C if i%3 else pal('b8863a dca84c f4d278 fff2b4')
        for dx,dy,q in ((0,0,3),(1,0,2),(-1,0,2),(0,1,1),(0,-1,2),(1,1,1),(-1,-1,2)):o[y+dy,x+dx]=[*c[q],255]
    return contorna(o,'141c14')[1:-1,1:-1],8
def mosaico(rx,ry,seed,agua=0,gasto=.40):
    """o sol de mosaico do mapa antigo deitado no chão: aro de pedra morena, anel cinza e o sol de 16 raios. agua=1: o mesmo sol no fundo da fonte"""
    W=rx*2+4;H=ry*2+4;yy,xx=np.mgrid[0:H,0:W].astype(float);X=(xx-W/2+.5)/rx;Y=(yy-H/2+.5)/ry;r=np.hypot(X,Y);an=(np.arctan2(Y,X)/6.2832)%1;R_=np.random.RandomState(seed);o=vazio(W,H)
    AR_=pal('6e5040 8f6a4c a87f58 bb9068 cca47a dcb88e');CZ=pal('5e4e48 7c6a60 978276 ae988a c2ae9e d4c4b2');BR=pal('5c3a30 7a4c3a 95603f ad7450 bf8a60');OU=pal('8a6434 b08444 cca056 e2bc70');AG=pal('1f4c56 2c6670 3f8088 569a9c 72b4ae 98cec2')
    if agua:BR,OU=AG[:5],AG[2:]
    n1=(fbm(W,H,9,5,seed,2)-.5);n2=(fbm(W,H,60,20,seed+1,3)-.5)
    def anel(a,b,p,pedras,k0=.55,j=1):
        z=(r<b)&(r>=a);q=an*pedras+.03*np.sin(an*50);i=np.floor(q).astype(int)%pedras;f=q-np.floor(q);L=np.hypot(X*rx,Y*ry)/np.maximum(.01,r)*6.2832*r/pedras;jn=np.minimum(f,1-f)*L<.8;t=k0+(R_.rand(pedras)[i]-.5)*.34+n1*.4+n2*.8-.10*Y;t=np.where(jn&(j>0),.10,t);t=np.where(b-r<1.2/ry,t-.22,t);t=np.where(r-a<1.0/ry,t+.14,t);o[z]=tinta(np.clip(t,.02,.99),p,.14)[z]
    if not agua:anel(.765,1.0,AR_,26);anel(.735,.765,pal('b89c78 d8c096 ecd8ac'),60,.7,0);anel(.56,.735,CZ,22,.62)
    d=.56 if not agua else 1.0;z=r<d;u=r/d;t=.42+n1*.5+n2*.9;c=tinta(np.clip(t,.02,.99),BR,.2);k=((an*16)%1-.5)*2;raio=(u<.74)&(u>.26)&(np.abs(k)<(.62*(1-(u-.26)/.60)+.06));g=raio|((u>.80)&(u<.845))|((u>.89)&(u<.925))|(u<.17);tg=.62+n1*.6+n2*.6-.30*(np.abs(k)>.45*(1-(u-.26)/.60))*raio;cg=tinta(np.clip(tg,.02,.99),OU,.15);c=np.where(g[...,None],cg,c);c[(u>=.17)&(u<.23),:3]=BR[0];c[(u>.965),:3]=BR[0];o[z]=c[z]
    if gasto:o[(fbm(W,H,20,9,seed+7,3,g=.65)>1-gasto*.62)|((r>.93)&(fbm(W,H,9,5,seed+8,2)>.62))]=0
    return o
def assenta_mosaico(c,x,y,a,seed=3,f=.86):
    """mistura o mosaico com as lajes: onde ele gastou aparece a pedra, e uma sombra fina em volta o põe dentro do piso"""
    h,w=a.shape[:2];X=x-w//2+MARGEM;Y=y-h//2+BARRA;s=c.terra[Y:Y+h,X:X+w];m=a[...,3]>0;d=nd.binary_dilation(m)&~m;s[d,:3]=(s[d,:3]*.70).astype(np.uint8);v=nd.median_filter((fbm(w,h,11,6,seed,2)>.5+(f-1)*-.0-.5*f+.12).astype(np.uint8),3)>0;z=m&v;s[z,:3]=(a[z,:3]*.92+s[z,:3]*.08).astype(np.uint8)
def templo_partido(porta_=None,ferro='5a3a1e 8a5a2a c08a3c e8b850 fff0a8',corta=((92,106),(153,161))):
    """o templo grande do mapa antigo: porta fechada, frontão rachado de alto a baixo, com o lado direito cedendo, e um pedaço que caiu"""
    a=R('templo');h,w=a.shape[:2];a[74:148]=tambores(a[74:148],31,0,74,[(8,66),(111,w-8)],(9,17));m=np.zeros((h,w),bool);m[81:144,67:110]=True;a=porta(a,m,pal('1e1a1a 332a26 4c4034 655640 80704e 9c8c64') if porta_ is None else porta_,pal(ferro),7);W=w+8;H=h+8;o=vazio(W,H);cola(o,a,2,6);yy,xx=np.mgrid[0:H,0:W].astype(float)
    P=[(118,0),(112,14),(121,24),(110,38),(119,50),(108,62),(114,80)];ys=np.arange(H);cx=np.interp(ys,[q[1] for q in P],[q[0] for q in P])+(ruido(W,H,2,3,5)[:,0]-.5)*3;D=(xx>cx[:,None])&(yy<78);q=o.copy();q[~D]=0;vao_=D&(o[...,3]>0)&(xx<cx[:,None]+6);o[D]=0;t=vazio(W,H);cola(t,q,3,5);o[vao_,:3]=pal('1c1418')[0];o[vao_,3]=255;cola(o,t,0,0)
    can=(xx-160)-(yy-54)*.7+(ruido(W,H,9,9,7)-.5)*14>0;z=can&(yy<64)&(xx>146);cai=o.copy();cai[~z]=0;o[z]=0;b=(o[...,3]>0)&nd.binary_dilation(z,iterations=2);o[b]=tinta(.6+.35*ruido(W,H,4,3,9),CAPA[2:],.2)[b]
    m=o[...,3]>0;e=nd.binary_dilation(vao_&(o[...,:3].sum(-1)<90),iterations=1)&m&(o[...,:3].sum(-1)>=90)&(xx<cx[:,None]+4);o[e,:3]=np.clip(o[e,:3]*1.15+14,0,255).astype(np.uint8);trinca(o,11,CAPA,9,comp=(14,44))
    for y0,y1 in sorted(corta,reverse=True):o=encurta(o,y0+6,y1+6)
    o=hera(gasta(o,33,(8,19)),35,HERA,.58,(4,26));return recorta(o),recorta(cai)
def monstro(chave,quadro=0,anim='idle'):
    """figura de um monstro do jogo (sprites-packs.js), para virar estátua"""
    import base64,io
    t=open(WEB+'/sprites-packs.js',encoding='utf8').read();i=t.index('"%s":{'%chave);j=t.index('"%s":{"n"'%anim,i);n=int(re.match(r'"%s":\{"n":(\d+)'%anim,t[j:]).group(1));m=re.compile(r'data:image/\w+;base64,([A-Za-z0-9+/=]+)').search(t,j);a=np.array(Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA'));w=a.shape[1]//n;a=a[:,quadro*w:(quadro+1)*w].copy();a[...,3]=np.where(a[...,3]>140,255,0);return recorta(a)
def de_pedra(a,p=CAPA,f=1.5,seed=3,musgo=HERA,chao_=(88,17),dx=0):
    """vira estátua: perde a cor, ganha a pedra, cresce e sobe num pedestal com musgo"""
    b=troca(a,p,.02,1);b=cresce(b,f,seed,9,.05,'241c22');trinca(b,seed+1,p,5,comp=(8,26));w,h=chao_;W=max(w+4,b.shape[1])+2*abs(dx);o=vazio(W,b.shape[0]+h-3);yy,xx=np.mgrid[0:h,0:w].astype(float);t=.60-.16*yy/h-.16*(xx/w)+(fbm(w,h,16,7,seed+2,3)-.5)*.5;t=np.where((yy<2)|((yy>=5)&(yy<6)),t+.24,t);t=np.where((yy==4)|(yy>h-3),t-.30,t);q=vazio(w,h);q[:]=tinta(np.clip(t,.03,.99),p,.15);q[5:h-3,[0,1,-1,-2]]=0;q=ferida(gasta(np.pad(q,((1,1),(0,0),(0,0))),seed+7,(6,15)),seed+8,5,p,(3,7));trinca(q,seed+9,p,3,comp=(6,16));base(o,contorna(q,'241c22'),W//2,o.shape[0]+1);base(o,b,W//2+dx,b.shape[0]);
    if musgo is not None:hera(o,seed+5,musgo,.60,(2,12))
    return o
# ---------- três pisos que não são laje quebrada ----------
def _fiadas(w,h,seed,altura,razao,onda=(2.6,83.),torto=(7,5),funda=0):
    """divide o chão em fiadas que crescem para a frente, cada uma com pedras de largura solta. altura(y): altura da fiada; razao=(menor,maior) largura por
       altura; funda: px que o chão cede em ondas largas (fiada reta lê como parede; a que afunda e sobe lê como rua velha).
       Devolve número da pedra, distância até a beira (canto redondo), dx, dy, larg, alt, a fiada e quantas pedras há"""
    r=np.random.RandomState(seed);yy,xx=np.mgrid[0:h,0:w].astype(float);Y=yy+onda[0]*np.sin(xx/onda[1]+seed)+(fbm(w,h,62,22,seed+1,3)-.5)*torto[0]+((fbm(w,h,96,74,seed+31,2)-.5)*2*funda if funda else 0);X=xx+(fbm(w,h,15,9,seed+2,2)-.5)*torto[1]+((fbm(w,h,120,60,seed+37,2)-.5)*funda*1.6 if funda else 0);fy=[-34.]
    while fy[-1]<h+34:fy.append(fy[-1]+altura(fy[-1])*r.uniform(.84,1.18))
    fy=np.array(fy);li=np.clip(np.searchsorted(fy,Y)-1,0,len(fy)-2);H_=(fy[1:]-fy[:-1])[li];dy=Y-fy[li];I=np.zeros((h,w),int);dx=np.zeros((h,w));L_=np.ones((h,w));b=0
    for q in range(len(fy)-1):
        z=li==q
        if not z.any():continue
        a=fy[q+1]-fy[q];fx=[-r.rand()*40-34]
        while fx[-1]<w+60:fx.append(fx[-1]+a*r.uniform(*razao))
        fx=np.array(fx);c=np.clip(np.searchsorted(fx,X[z])-1,0,len(fx)-2);I[z]=b+c;dx[z]=X[z]-fx[c];L_[z]=(fx[1:]-fx[:-1])[c];b+=len(fx)
    c=np.clip(H_*.42,1.2,5);qx=np.minimum(dx,L_-dx);qy=np.minimum(dy,H_-dy);d=np.where((qx<c)&(qy<c),c-np.hypot(c-qx,c-qy),np.minimum(qx,qy));return I,d,dx,dy,L_,H_,li,b+1
def _seixos(w,h,seed,tam,ach=.50,relaxa=2,torto=3.):
    """pedras pequenas sem fiada, encaixadas umas nas outras: mesmas medidas que _fiadas devolve"""
    r=np.random.RandomState(seed);pts=[];y=-20.
    while y<h+24:
        s=tam(y);x=-s*r.rand()*2
        while x<w+20:pts.append((x+(r.rand()-.5)*s*.5,y+(r.rand()-.5)*s*ach*.6));x+=s*r.uniform(.72,1.34)
        y+=s*ach*.90
    P=np.array(pts)
    for _ in range(relaxa):
        gy,gx=np.mgrid[-16:h+20:2,-16:w+16:2].astype(float);G=np.stack([gx.ravel(),gy.ravel()/ach],1);_q,i=cKDTree(P/[1,ach]).query(G);n=np.maximum(1,np.bincount(i,minlength=len(P)));tem=np.bincount(i,minlength=len(P))>0;P[tem,0]=(np.bincount(i,G[:,0],len(P))/n)[tem];P[tem,1]=(np.bincount(i,G[:,1]*ach,len(P))/n)[tem]
    yy,xx=np.mgrid[0:h,0:w].astype(float);X=xx+(fbm(w,h,9,6,seed+4,2)-.5)*torto;Y=yy+(fbm(w,h,9,6,seed+5,2)-.5)*torto*.6;d,i=cKDTree(P/[1,ach]).query(np.stack([X.ravel(),(Y/ach).ravel()],1),k=2);i=i.reshape(h,w,2)[...,0];f=(d[:,1]-d[:,0]).reshape(h,w);n=len(P);mn=nd.minimum(yy,i,np.arange(n));mx=nd.maximum(yy,i,np.arange(n));nx=nd.minimum(xx,i,np.arange(n));xx1=nd.maximum(xx,i,np.arange(n));H_=np.maximum(3,(mx-mn+1))[i];L_=np.maximum(3,(xx1-nx+1))[i]
    return i,f*.5,xx-nx[i],yy-mn[i],L_,H_,i,n
def paralelepipedo(w,h,seed,p,tijolo,lama,agua,umido=.44,buraco=.20,musgo=None,falta=.045,corte_=1.95,funda=13):
    """calçamento de paralelepípedo pequeno e gasto: pedra abaulada, uma ou outra afundada, buracos por onde aparece o tijolo de baixo, água nas juntas e no
       lugar das pedras que faltam. corte_: tamanho da pedra solta, sem fiada · 0: em fiadas que cederam (lê mais como parede)"""
    alt=lambda y:5.2+6.2*min(1,max(0,(y-BARRA)/165.));I,d,dx,dy,L_,H_,li,n=_seixos(w,h,seed,lambda y:alt(y)*corte_,relaxa=3) if corte_ else _fiadas(w,h,seed,alt,(1.35,2.40),funda=funda);r=np.random.RandomState(seed+3);N=len(p);tom=r.rand(n)[I];sorte=r.rand(n)[I];yy=np.arange(h)[:,None];perto=np.clip((yy-BARRA)/165.,0,1)
    man=fbm(w,h,130,44,seed+4,3)-.5;t=.54+(tom-.5)*(.24+.18*perto)+man*.56+.11*np.minimum(d,3.5)/3.5+(ruido(w,h,4,3,seed+5)-.5)*(.10+.12*perto);t=np.where(dy<1.9,t+.11+.06*perto,t);t=np.where(H_-dy<2.0,t-.13,t);t=np.where(L_-dx<1.8,t-.07,t);t=np.where(sorte<.10,t-.17,t)
    j=d<.66+.058*H_;o=vazio(w,h);o[...,3]=255;o[...,:3]=p[np.clip(t*N,1,N-1).astype(int)];ag=fbm(w,h,74,26,seed+6,3)>1-umido;g=ruido(w,h,7,2.4,seed+7);o[j,:3]=p[0];z=j&~ag&(ruido(w,h,9,6,seed+8)>.52);o[z,:3]=lama[1]
    z=j&ag;o[z]=tinta(np.clip(.16+.62*g,.02,.99),agua,.2)[z];z=j&ag&(g>.80);o[z,:3]=agua[-1]
    f=(sorte>1-falta)&~j;o[f]=tinta(np.clip(.20+.5*g-.12*(dy<2.4),.02,.99),agua,.2)[f];z=f&(H_-dy<1.9);o[z,:3]=agua[-2] # pedra que falta: poça do tamanho dela
    # buraco grande: a camada de cima se foi e o tijolo, em fiada reta e mais baixo, aparece com a grossura das pedras em volta
    B=fbm(w,h,96,30,seed+9,4,g=.6)+(r.rand(n)[I]-.5)*.05;F=np.bincount(I.ravel(),B.ravel(),n)/np.maximum(1,np.bincount(I.ravel(),minlength=n));q=np.quantile(F[I][BARRA+8:h-40],1-buraco);b=(F>q)[I]&(yy>BARRA+5);b=nd.binary_opening(b,iterations=2)
    Ib,db,xb,yb,Lb,Hb,_,nb=_fiadas(w,h,seed+11,lambda y:4.6+3.6*min(1,max(0,(y-BARRA)/165.)),(2.1,3.0),(2.0,61.),(6,4));tb=.50+(r.rand(nb)[Ib]-.5)*.40+man*.4+(ruido(w,h,4,3,seed+12)-.5)*.2;tb=np.where(yb<1.3,tb+.14,tb);tb=np.where(Hb-yb<1.4,tb-.14,tb);v=vazio(w,h);v[...,3]=255;v[...,:3]=(tijolo[np.clip(tb*len(tijolo),1,len(tijolo)-1).astype(int)]*.90).astype(np.uint8);jb=db<.85;v[jb,:3]=tijolo[0];z=jb&ag;v[z,:3]=agua[1];o[b]=v[b]
    for k in range(1,5):
        u=np.zeros_like(b);u[k:]=~b[:-k];z=b&u
        if k<=2:o[z&(k==1),:3]=p[2];o[z&(k==2),:3]=p[0]
        else:o[z,:3]=(o[z,:3]*.84).astype(np.uint8)
    z=~b&np.roll(b,1,0);o[z,:3]=p[min(N-1,5)]
    if musgo is not None:q=fbm(w,h,56,20,seed+13,3);z=nd.binary_dilation(j,iterations=1)&(q>.68)&(ruido(w,h,3,3,seed+14)>.36)|j&(q>.60)&(ruido(w,h,5,3,seed+16)>.45);o[z,:3]=musgo[np.clip((1.2+3.6*ruido(w,h,4,3,seed+15)).astype(int),0,len(musgo)-3)][z]
    return o,~b
def pocas_rasas(c,L,p,seed=1):
    """lâmina d'água por cima das pedras: elas continuam no fundo, com reflexo em riscos, menisco claro na beira de baixo e pedra molhada em volta.
       L=[(x,y,rx,ry)] em px do mapa"""
    for i,(x,y,rx,ry) in enumerate(L):
        w=rx*2+34;h=ry*2+18;yy,xx=np.mgrid[0:h,0:w].astype(float);X=x-w//2+MARGEM;Y=y-h//2+BARRA;s=c.terra[Y:Y+h,X:X+w];w=s.shape[1];xx=xx[:,:w];yy=yy[:,:w];q_=np.random.RandomState(seed*7+i);m=np.zeros((h,w),bool)
        for a_ in range(3):ex=(a_-1)*rx*.52+q_.uniform(-.1,.1)*rx;ey=q_.uniform(-.40,.40)*ry;f_=q_.uniform(.42,.66);m|=((xx-rx-17-ex)/(rx*f_))**2+((yy-h/2-ey)/(ry*(f_+.12)))**2+(fbm(w,h,17,5,seed+i*3,3)-.5)*1.7<1
        m=nd.binary_opening(m,iterations=1);l_,n=nd.label(m)
        if n>1:t=nd.sum(m,l_,range(1,n+1));m=np.isin(l_,[k+1 for k in range(n) if t[k]>40])
        d=nd.distance_transform_edt(m);a=np.clip(.46+.09*np.minimum(d,4),0,.80)[...,None];t=.34+.30*(1-yy/h)+(fbm(w,h,26,2.2,seed+i,3)-.5)*.55;cor_=tinta(np.clip(t,.02,.99),p,.2)[...,:3].astype(float);v=s[...,:3]*(1-a)*.85+cor_*a;s[m,:3]=np.clip(v,0,255)[m]
        b=nd.binary_dilation(m,iterations=3)&~m;s[b,:3]=(s[b,:3]*.66).astype(np.uint8);r=m&(d<1.6);cima=yy<h/2;z=r&~cima&(ruido(w,h,11,3,seed+i)>.28);s[z,:3]=p[-2];z=r&cima;s[z,:3]=p[0];q=ruido(w,h,17,1.4,seed+i+5);z=m&(d>2)&(q>.76);s[z,:3]=p[-2];z=m&(d>3)&(q>.87);s[z,:3]=p[-1]
MEANDRO=['########','#......#','#.####.#','#.#..#.#','#.##.#.#','#....#.#','######.#']
def ladrilho_palacio(w,h,seed,tipos,terra_,faixa_,falta=.055,lasca=.17,fixa=()):
    """piso de palácio: ladrilhos quadrados grandes em xadrez de tons, gastos, com canto lascado e fora de nível, e uma faixa de meandro em cada borda. As
       fiadas cedem com o chão, sem linha reta longa. Peça que falta mostra a terra na forma do ladrilho. tipos=[(paleta, chance)]: os dois primeiros
       fazem o xadrez, os outros são raros e levam um losango · faixa_=(fundo, desenho, filete) · fixa=[(x0,x1)]: onde a borda do piso fica inteira"""
    r=np.random.RandomState(seed);yy,xx=np.mgrid[0:h,0:w].astype(float);onda=2.3*np.sin(np.arange(w)/97.+seed)+(linha(w,64,seed+17,3)-.5)*8;YY=yy-onda[None]
    R=[(2,'l',10),(12,'m',8),(20,'l',15),(35,'l',17),(52,'l',19),(71,'l',21),(92,'l',23),(115,'l',25),(140,'m',15),(155,'l',21)];o=vazio(w,h);o[...,3]=255;T=np.zeros((h,w),bool);s=terra(w,h,terra_,seed+13,1.3);o[...,:3]=terra_[np.clip(s,0,len(terra_)-1)];man=fbm(w,h,140,50,seed+1,3)-.5;g1=ruido(w,h,5,3,seed+2)-.5;g2=ruido(w,h,3.4,2.6,seed+4)-.5;q=fbm(w,h,30,13,seed+3,3);gasto=fbm(w,h,26,12,seed+5,3)
    for k,(y0,tipo,a) in enumerate(R):
        Y0=y0+BARRA
        if tipo=='l':
            L=a*1.92;x=-r.rand()*L;i=0
            while x<w+4:
                ex=r.uniform(-1.2,1.2);ey=r.uniform(-1.2,1.2);sk=r.uniform(-.034,.034);borda=.42 if k==0 else .34 if k==len(R)-1 else 0;xm=x+L/2-MARGEM;u=max([0]+[min(1,max(0,1-max(a_-xm,xm-b_)/60)) for a_,b_ in fixa]);some=r.rand()<falta+borda*(1-u);X0=int(max(0,x-4));X1=int(min(w,x+L+5));Ya=max(0,int(Y0-9));Yb=int(min(h,Y0+a+10))
                if not some and X1>X0:
                    V=slice(Ya,Yb),slice(X0,X1);X=xx[V]-x-ex-(YY[V]-Y0)*.10;Y=YY[V]-Y0-ey-(X-L/2)*sk;Xd=L-1.2-X;Yd=a-1.-Y;gg=g2[V];m=(X>gg*1.3)&(Xd>gg*1.3)&(Y>gg*.8)&(Yd>gg*.9)
                    for cu in (X,Xd):
                        for cv in (Y,Yd):
                            if r.rand()<lasca:f=r.uniform(.25,1)**1.6;m&=(cu/(a*f*r.uniform(.8,1.7))+cv/(a*f*r.uniform(.45,.95)))>1+gg*.7
                            else:m&=(cu+cv*1.5)>1.6+gg*1.6
                    if r.rand()<.10:an=r.rand()*6.283;m&=((X-L/2)*.55*math.cos(an)+(Y-a/2)*math.sin(an)+gg*2.6)<a*r.uniform(.08,.36) # quebrado ao meio
                    sorte=r.rand();ac=0;P=tipos[(i+k)%2][0];raro=0
                    for p_,ch in tipos[2:]:
                        ac+=ch
                        if sorte<ac:P=p_;raro=1;break
                    N=len(P);fundo=r.rand()<.12;t=.56+(r.rand()-.5)*.17+man[V]*.46+g1[V]*.15-.05*(X/L-.5)-.09*fundo;t=np.where(gasto[V]>.62,t+.07,t);t=np.where(Y<1.5,t+(.13 if not fundo else -.20),t);t=np.where(X<1.3,t+(.07 if not fundo else -.10),t);t=np.where(Yd<1.9,t-.15,t);t=np.where(Xd<1.7,t-.10,t);S=o[V];S[m,:3]=P[np.clip(t*N,1,N-1).astype(int)][m]
                    if raro and a>14:
                        lo=np.abs(X-L/2)/(L*.30)+np.abs(Y-a/2)/(a*.32);z=m&(lo<1)&(gasto[V]<.60);C=faixa_[0];S[z,:3]=C[np.clip((t[z]+.06)*len(C),0,len(C)-1).astype(int)];z=m&(lo<.5)&(gasto[V]<.58);C=faixa_[1];S[z,:3]=C[np.clip(t[z]*len(C),0,len(C)-1).astype(int)]
                    T[V]|=m
                x+=L;i+=1
        else: # faixa de meandro em pedaços: cada trecho curto sobe ou desce 1 px e alguns sumiram
            esc=2 if a>=14 else 1;U=8*3 if esc==1 else 32;H7=7*esc;x=0
            while x<w:
                l=int(r.randint(11,22));dy_=int(r.choice((-1,0,0,1)));some=q[min(h-1,Y0+3),min(w-1,x)]>.56 or r.rand()<.07;X1=min(w,x+l)
                if not some:
                    for X in range(x,X1):
                        cai=int(round(onda[X]));beira=(X==x or X==X1-1)
                        for y in range(a):
                            Yp=Y0+y+dy_+cai
                            if not 0<=Yp<h or (beira and r.rand()<.4) or q[Yp,X]>.64:continue
                            v=(y-(a-H7)//2)//esc;c_=faixa_[2] if y in (0,a-1) else (faixa_[1] if 0<=v<7 and MEANDRO[v][int((X%U)/U*8)]=='#' else faixa_[0]);t=.58+man[Yp,X]*.5+g1[Yp,X]*.26-.10*(y>=a-2);o[Yp,X,:3]=c_[max(0,min(len(c_)-1,int(t*len(c_))))];T[Yp,X]=True
                x=X1
    ant=np.zeros((h,w),bool);G=~T;larga=nd.uniform_filter(G.astype(float),5)>.34;P=tipos[0][0] # grossura do ladrilho de cima e a sombra dele na terra
    for k in range(1,5):
        u=np.zeros_like(T);u[k:]=T[:-k];z=G&u&~ant&larga;o[z,:3]=P[1 if k==1 else 0] if k<=2 else (o[z,:3]*.72).astype(np.uint8);ant|=z
    z=G&~larga;o[z,:3]=(P[1]*.92).astype(np.uint8);return o,T
def basalto_de_cima(w,h,seed,p,po,brasa=None,centro=88,meia=66,solta=18,falta=.03,tam=(12.,27.),ach=.52,sobe=5,fixa=(),acesas=.10):
    """topo das colunas de basalto, de 5 a 7 lados, cada uma na sua altura: a da frente mostra a face e a de trás leva sombra. Em poucas juntas ainda corre
       brasa. Na beira as colunas acabam uma a uma na cinza. Devolve o piso, a máscara e a máscara da brasa"""
    r=np.random.RandomState(seed);pts=[];y=-20.
    while y<h+30:
        s=tam[0]+(tam[1]-tam[0])*min(1,max(0,(y-BARRA+20)/190.));x=-s*r.rand()*2
        while x<w+s:pts.append((x+(r.rand()-.5)*s*.5,y+(r.rand()-.5)*s*ach*.7,s));x+=s*r.uniform(.78,1.24)
        y+=s*ach*.866
    P=np.array(pts);gy,gx=np.mgrid[-16:h+28:2,-20:w+20:2].astype(float);G=np.stack([gx.ravel(),gy.ravel()/ach],1)
    for _ in range(11): # cada coluna anda para o meio da sua célula: hexágonos com um defeito aqui e ali, como no basalto de verdade
        _,i=cKDTree(P[:,:2]/[1,ach]).query(G);n=np.maximum(1,np.bincount(i,minlength=len(P)));cx=np.bincount(i,G[:,0],len(P))/n;cy=np.bincount(i,G[:,1]*ach,len(P))/n;tem=np.bincount(i,minlength=len(P))>0;P[tem,0]=cx[tem];P[tem,1]=cy[tem]
    n=len(P);yy,xx=np.mgrid[0:h+sobe+1,0:w].astype(float);d,i=cKDTree(P[:,:2]/[1,ach]).query(np.stack([xx.ravel(),(yy/ach).ravel()],1),k=2);d=d.reshape(h+sobe+1,w,2);i=i.reshape(h+sobe+1,w,2);f=(d[...,1]-d[...,0]);viz=i[...,1];i=i[...,0]
    c=centro+(linha(w,230,seed+6,3)-.5)*36;m=meia+(linha(w,140,seed+7,3)-.5)*26
    for x0,x1,ce,me in fixa:x=np.arange(w);u=np.clip(1-np.maximum(x0-x,x-x1)/150,0,1);u=u*u*(3-2*u);c=c*(1-u)+ce*u;m=m*(1-u)+me*u
    X=np.clip(P[:,0].astype(int),0,w-1);e=np.abs(P[:,1]-c[X])-m[X];tem=(e+(r.rand(n)-.5)*2*solta<0)&(r.rand(n)>falta);al=np.clip(np.round(1.6+(fbm(w,h+40,90,34,seed+8,3)[np.clip(P[:,1].astype(int),0,h+39),X]-.5)*7+(r.rand(n)-.5)*2.6),0,sobe).astype(int);al[~tem]=-9
    o=vazio(w,h);o[...,3]=255;s_=terra(w,h,po,seed+13,1.4);o[...,:3]=po[np.clip(s_,0,len(po)-1)];T=np.zeros((h,w),bool);feito=np.zeros((h,w),bool);N=len(p);tom=r.rand(n);man=fbm(w,h,130,46,seed+9,3)-.5;gr=ruido(w,h,4,3,seed+10)-.5
    for k in range(sobe,-1,-1): # da coluna mais à frente para trás
        I=i[k:k+h];F=f[k:k+h];A=al[I];z=(A>=k)&~feito;topo_=z&(A==k);lado=z&(A>k);cx=(xx[:h]-P[I,0])/P[I,2];cy=(yy[k:k+h]-P[I,1])/(P[I,2]*ach);L=-(cx*.75+cy*1.0);t=.50+(tom[I]-.5)*.22+man*.44+gr*.15+.035*(A-2)+.10*L;bo=F<3.0;t=np.where(bo&(L>.10),t+.20,t);t=np.where(bo&(L<-.12),t-.10,t);t=np.where(F<1.25,.10,t);o[topo_,:3]=p[np.clip(t*N,0,N-1).astype(int)][topo_];tl=.20+(tom[I]-.5)*.10+gr*.12-.05*(A-k)*.2+.07*(cx<-.1);o[lado,:3]=p[np.clip(tl*N,0,N-1).astype(int)][lado];feito|=z;T|=z
    G=~T;ant=np.zeros((h,w),bool)
    for k in range(1,6):u=np.zeros_like(T);u[k:]=T[:-k];z=G&u&~ant;o[z,:3]=(p[1 if k<3 else 2]*(1.0 if k<3 else .8)).astype(np.uint8) if k<4 else (o[z,:3]*.7).astype(np.uint8);ant|=z
    br=np.zeros((h,w),bool)
    if brasa is not None:
        Q=fbm(w,h,70,30,seed+11,3);z=(f[:h]<1.5)&(Q>np.quantile(Q,1-acesas))&T&(al[i[:h]]<=2)&(yy[:h]>BARRA+16)&(yy[:h]<BARRA+158)&(fbm(w,h,14,9,seed+12,2)>.40);k=np.clip((ruido(w,h,9,6,seed+14)*3.4+1.4).astype(int),1,len(brasa)-2);o[z,:3]=brasa[k][z];br=z;v=nd.binary_dilation(z,iterations=1)&~z&T;o[v,:3]=np.clip(o[v,:3]*.72+brasa[1]*.34,0,255).astype(np.uint8)
    return o,T,br
def pisado(o,seed,k=.5,centro=92,meia=62,cores=0):
    """onde todo mundo passa a junta entope e a pedra alisa: na faixa do caminho o contraste cai em manchas largas, sem borrar nenhum pixel. Chão quieto no
       meio e pedra marcada nas beiras, para o monstro saltar aos olhos. k = quanto cai no miolo da mancha"""
    H,W=o.shape[:2];yy=np.arange(H)[:,None]-BARRA;c=centro+(linha(W,210,seed,3)-.5)*34;g=np.clip((1-np.abs(yy-c[None])/meia)*1.9,0,1)*np.clip((fbm(W,H,150,44,seed+1,3)-.26)*3.4,0,1);g=np.floor(np.clip(g+(bay(H,W)-.5)*.16,0,.999)*5)/4*k;q=o[...,:3].astype(float);m=nd.uniform_filter(q,(17,31,0));o=o.copy();o[...,:3]=np.clip(m+(q-m)*(1-g[...,None]),0,255).astype(np.uint8);return indexa(o,cores) if cores else o
