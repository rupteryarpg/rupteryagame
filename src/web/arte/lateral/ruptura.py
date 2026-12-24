# Rupturas das quests (24/12/2026): o lado de dentro de um rasgo entre mundos. A história do dono: o multiverso partiu e os pedaços foram juntados
# num reino só. Aqui a emenda aparece: o céu é uma vidraça de céus de mundos diferentes e o chão é uma colcha de placas de cada lugar, com a
# costura acesa. ruptura1 é a passagem (cripta, selva, templo e máquina, lado a lado); ruptura2 é o coração, com o rasgo aberto no fundo.
from colosso import *
import fenda as F,bosque as B,cursed as K,altheon as A,nerethis as N,cidade as C,ocaso as O,vorgath as V,harpias as HA,jardim as J
from ceus import flutua,cristal_grande,relva_viva
from pecas import bloco
COST=pal('1a0a36 50208c 8a4ad0 c08af4 e4ccfc f6ecff')
# mundo: céu, silhueta ao longe, chão
MUNDOS=dict(cripta=('1a0d1c 33162c 5c2438 96404a c8745c eab088','2a1628','241c2e 352a40 473a52 5c4c66 75637e 8f7c96 ab98b0 c8b6ca'),
 selva=('0c2a2a 164a42 2c7458 5aa060 a4c86c ecf0a0','0e3230','16241c 223828 345036 4a6a44 658654 85a268 a8bf80 cfdc9e'),
 templo=('16305a 285088 4a7cb4 82aed4 bcdaea f4f0e0','33507c','382e34 544648 74625a 988674 b8a68a d2c2a0 e6dabc f6eed8'),
 alem=('120a34 2a1458 542484 8c3ca4 cc68b8 f6b0d0','1c1048','1e1c34 2c2a4a 3e3c62 52527c 6a6c98 8688b2 a6a8cc cacce6'),
 gelo=('08183a 103262 24608e 4a96b0 8cd0cc dcf8ec','12305a','142c44 1f4260 305e80 47809e 659fb8 8abfd0 b4dce4 e0f6f6'),
 brasa=('200c10 481614 862a1a c8542a f0943e fcd486','3a1414','241a1a 382624 503630 6c4a3e 8a6250 a87e64 c69e80 e2c2a2'))
PEDRA={k:pal(v[2])[:7] for k,v in MUNDOS.items()};MATA=pal('16301c 24482a 38683a 568c48 82b058 b6d272')
def ao_ar(a,cor_,f,n=20):return indexa(nevoa(a,cor_,f),n)
def planeta(R,seed,p,anel=None):
    """bola de gás: faixas tortas, sombra de um lado e, se houver, o anel que passa pela frente"""
    M=int(R*(2.1 if anel else 1.1))+2;W,H=M*2,int(R*2.2)+4;yy,xx=grade(W,H);x,y=(xx-M)/R,(yy-H/2)/R;d=np.hypot(x,y);b=(ruido(W,H,30,5,seed)-.5)*.5+.16*np.sin(y*11+(fbm(W,H,20,20,seed+1,2)-.5)*3);t=.66-.34*x-.30*(y)*-.6+b*.5-.30*np.clip(d-.62,0,1);o=vazio(W,H);m=d<1;o[m]=tinta(np.clip(t,.04,.97),p,.10)[m]
    if anel is not None:
        q=pal(anel);u=(xx-M)*math.cos(-.32)+(yy-H/2)*math.sin(-.32);v=-(xx-M)*math.sin(-.32)+(yy-H/2)*math.cos(-.32);e=np.hypot(u/R,v/R*4.6);z=(e>1.35)&(e<1.98)&((v>0)|~m)&~((e>1.62)&(e<1.68));o[z,:3]=q[np.clip(((e-1.35)/.63*len(q)).astype(int),0,len(q)-1)][z];o[z,3]=255
    return recorta(o)
def COPA_DA_AGULHA():
    from ceus import arvore_grande
    a=arvore_grande("fly_Tree1_1",.8,pal("241a1e 3c2a2a 5c4238 86644c b08c64"),MATA,481);t=a[0].copy();cola(t,a[1],0,0);return recorta(t)
def vista(k,w,h,seed):
    """o que se vê de cada mundo, em pé no horizonte (o pé da imagem): três ou quatro tons e já na cor do ar de lá"""
    o=vazio(w,h);c=w//2;p=pal(MUNDOS[k][0]);ar_='%02x%02x%02x'%tuple(p[3]);r=random.Random(seed)
    if k=='cripta':
        base(o,ao_ar(planeta(17,seed,pal('8a4a48 b87058 e09c70 f6cc98 fff0cc')),ar_,.0),c+r.choice((-44,48)),h-92)
        a=O.horizonte(480,104,seed,pal('1e101e 3a1c30 5c2c40 86484c b0705c d89c74'),ar_,.16,8,(20,52));base(o,a[:,120:120+w] if a.shape[1]>w+120 else a,c,h+6)
    elif k=='selva':
        for x,l,H,a in ((-66,58,70,1),(4,74,104,1),(70,50,82,0)):
            q=HA.calma(ao_ar(HA.agulhao(l,H,seed+x,pal('122420 1e3a2e 305440 4c7452 70966a 9cba86 ccdca4'),MATA),ar_,.22),14);base(o,q,c+x,h+6,True)
            if a:base(o,ao_ar(COPA_DA_AGULHA(),ar_,.24,12),c+x-4,h+6-q.shape[0]+int((q[...,3]>0)[:,q.shape[1]//2].argmax())+9,True)
    elif k=='templo':
        a=A.cidade(512,150,seed,pal('3c5684 5c7aa8 8aa6c8 b6cce0 dce6ee fbf6ea'),pal('1e4a94 2c66b4 4a8cd0 84bcec'),pal('8a5a2a b8863a e0b858 ffe08a ffe08a fff0c0'),ar_,.20,((176,30,62,'t'),(214,36,104,'c'),(262,24,78,'p'),(304,44,88,'c'),(350,22,58,'r')),.2);base(o,a[:,256-w//2:256-w//2+w],c,h+8)
    elif k=='alem':
        base(o,planeta(24,seed,pal('4a2470 7a3a98 b45cb4 e48cc0 fcc8d8'),'8a5cb0 c08cd0 f0c0e0 fff0f4'),c-30,h-66);base(o,planeta(7,seed+4,pal('2a5a8a 58a0c0 a0e4e8 e8ffff')),c+38,h-98)
        a=A.cidade(512,130,seed+3,pal('1a1040 30206a 503494 7c50bc b080dc e8c0f8'),pal('2a6a8a 40a0b0 70dcd0 c0fff0'),pal('60f0e0 60f0e0 a0fff0 a0fff0 e0fff8 ffffff'),ar_,.10,((178,26,58,'p'),(214,30,92,'c'),(252,20,70,'p'),(300,34,76,'c'),(338,22,102,'p')),.0,0);base(o,a[:,256-w//2:256-w//2+w],c,h+8)
    elif k=='gelo':
        RG=pal('10264a 1c4270 306a98 5494b8 86bcd0 b8dce0');NE=pal('9cc8dc c0e2ea def4f4 f4fffc')
        for x,l,H,t in ((-62,84,74,-14),(66,92,86,18),(2,104,112,-10)):base(o,ao_ar(rocha_modelada(l+40,H,[(20+l*.5,H+6,l*.46),(20+l*.5+t*.2,H*.60,l*.30),(20+l*.5+t*.5,H*.28,l*.15),(20+l*.5+t,3,l*.03)],seed+x,RG,34,10,.6,NE,(),.40),ar_,.14,14),c+x,h+8)
    else:
        a,_=V.vulcao_vivo(seed);a=a[:,500-w//2:500-w//2+w];f=ao_ar(V.pluma(230,150,seed),'%02x%02x%02x'%tuple(p[2]),.20);base(o,f,c+22,h-78);base(o,ao_ar(a,ar_,.06,26),c,h+2)
    return o
def vidraca(w,h,seed,ordem,torto=15):
    """o céu remendado: faixas de céu lado a lado, cada uma com a vista de um mundo, e a emenda em zigue-zague acesa entre elas. Repete na largura"""
    n=len(ordem);r=np.random.RandomState(seed);yy,xx=grade(w,h);X=(np.arange(n)+(r.rand(n)-.5)*.22)*w/n;o=vazio(w,h);S=[]
    for q in range(n):                                                     # a emenda: trechos retos que viram de repente, como vidro trincado
        ks=[-20];
        while ks[-1]<h+20:ks.append(ks[-1]+r.randint(16,46))
        v=(r.rand(len(ks))-.5)*2*torto;v[1::2]=np.abs(v[1::2]);v[::2]=-np.abs(v[::2]);S.append(X[q]+np.interp(np.arange(h),ks,v)+(linha(h,5,seed+q,2)-.5)*2.4)
    for q,k in enumerate(ordem):
        a,b=S[q][:,None],S[(q+1)%n][:,None]+(w if q==n-1 else 0);c=int((X[q]+(X[q+1] if q<n-1 else X[0]+w))/2);p=pal(MUNDOS[k][0]);L=int(b.max()-a.min())+8
        s_=ceu(w,h,' '.join('%02x%02x%02x'%tuple(t) for u,v in zip(p,p[1:]) for t in (u,(u.astype(int)+v)//2))+' '+'%02x%02x%02x'%tuple(p[-1]),seed+q*7,.06,.22)
        if k=='gelo':                                                      # aurora em fitas chapadas
            for j,(c_,g) in enumerate((('5cc8b0',.55),('58b8d0',.50),('8aa8f0',.45))):y=h-128+j*19+11*np.sin(xx/19+j*2);e=(yy-y)/15.;z=(e>0)&(e<1);g_=np.where(e<.45,g,g*.5);s_[z,:3]=(s_[z,:3]*(1-g_[z][:,None])+pal(c_)[0]*g_[z][:,None]).astype(np.uint8)
        V_=vista(k,min(w,L+30),h,seed+31*q+5);z=np.concatenate([s_]*3,1);base(z,V_,c+w,h)
        for v in (0,w,w*2):m=(xx+v-w>=a)&(xx+v-w<b);o[m]=z[:,v:v+w][m]
    d=np.min([np.abs(xx-s_[:,None]-k) for s_ in S for k in (-w,0,w)],0);o[...,3]=255
    for lim,c_,f in ((11,2,.30),(6,3,.50)):z=d<lim+2.5*(ruido(w,h,9,12,seed+8)-.5);o[z,:3]=(o[z,:3]*(1-f)+COST[c_]*f).astype(np.uint8)
    z=d<2.3;o[z,:3]=COST[4];z=(d<1.2)&(ruido(w,h,18,18,seed+10)>.24);o[z,:3]=COST[5];return indexa(o,120)
def piso_de_mundos(c,seed,donos,brilho=.5):
    """chão de placas, cada uma do mundo do lugar dela; onde dois mundos se encontram a junta acende. donos=[(até que x, mundo)]"""
    W,H=LARG,CHAO+BARRA;Y=funduras(H,.34,.54);r=np.random.RandomState(seed);S=[];y=-60.
    while y<float(Y[-1])+90:
        x=-60.+r.rand()*60
        while x<W+90:S.append((x+(r.rand()-.5)*34,y+(r.rand()-.5)*30));x+=r.uniform(52,96)
        y+=r.uniform(44,62)
    P=np.array(S);yy,xx=grade(W,H);V=np.broadcast_to(Y[:,None],(H,W));wx=(fbm(W,H,34,16,seed+1,3)-.5)*20;wy=(fbm(W,H,34,16,seed+2,3)-.5)*18
    d,i=cKDTree(P).query(np.stack([(xx+wx).ravel(),(V+wy).ravel()],1),k=2);d=d.reshape(H,W,2);i=i.reshape(H,W,2);f=d[...,1]-d[...,0];n=len(P)
    lim=[x+MARGEM for x,_ in donos];nomes=[k for _,k in donos];dono=np.searchsorted(lim,P[:,0]+(r.rand(n)-.5)*150).clip(0,len(donos)-1);dx=xx-P[i[...,0],0];dy=V-P[i[...,0],1];a=r.rand(n)*6.28
    Z=(dx*np.cos(a)[i[...,0]]+dy*np.sin(a)[i[...,0]])/100*5+(r.rand(n)[i[...,0]]-.5)*5+(fbm(W,H,20,8,seed+5,3)-.5)*3.6-3.4*np.exp(-f/2.);q=calmaria(seed=seed+6,fraco=.34);o=vazio(W,H);J=(f<1.5)&(ruido(W,H,40,20,seed+7)>.16)
    for k,nome in enumerate(nomes):m=dono[i[...,0]]==k;o[m]=pinta_piso(Z,pal(MUNDOS[nome][2]),seed+k,amb=.50,dif=.44,forca=q,mancha=.11,tom=(r.rand(n)[i[...,0]]-.5)*.11,junta=J)[m]
    g=dono[i[...,0]]!=dono[i[...,1]];sel=[nomes[j]=='selva' for j in range(len(nomes))];mato=np.array(sel)[dono[i[...,0]]]                # a selva traz relva por cima da pedra
    if mato.any():G=pal('1c3a24 2c5230 42703a 5e8e46 86ac5a b4cc7c');t=np.asarray(relva(W,H,G,seed+13,.6)).clip(0,5);so=sum((np.roll(t,q,e)==t).astype(int) for q in (1,-1) for e in (0,1))==0;t=np.where(so,limpa(t),t);so=sum((np.roll(t,q,e)==t).astype(int) for q in (1,-1) for e in (0,1))==0;t=np.where(so,nd.median_filter(t,3),t);z=mato&(fbm(W,H,34,14,seed+14,3)>.47)&(f>2.4);o[z,:3]=G[t[z]]
    z=g&(f<2.4);o[z,:3]=COST[4];z=g&(f<1.2);o[z,:3]=COST[5];z=g&(f>=2.4)&(f<6.5)&(bay(H,W)<brilho);o[z,:3]=(o[z,:3]*.45+COST[3]*.55).astype(np.uint8);z=g&(f>=6.5)&(f<13)&(bay(H,W)<brilho*.5);o[z,:3]=(o[z,:3]*.7+COST[2]*.3).astype(np.uint8)
    for _ in (0,1):                                                         # ponto sem nenhum vizinho parecido vira a cor de quem está em volta
        a=o[...,:3].astype(int);ig=sum((np.abs(np.roll(a,(dy,dx),(0,1))-a).max(-1)<=24).astype(int) for dy in (-1,0,1) for dx in (-1,0,1) if dx or dy);so=(ig==0)&mato;o[so,:3]=np.roll(o,1,1)[so,:3]
    c.terra=indexa(o,120);c.brasa=z;return f
LILAS=pal('241046 4a1e8e 7a3cd8 a874ff d0a8ff f4e4ff');PEC=pal('1a1424 2e2440 483a60 685684 9080aa bcb0cc');PEB=pal('1c1236 34205a 563a8a 7e5cb8 a88cdc')
GELO=pal('0c2a4a 1c5480 3c8cb8 78c4dc b8ecf4 f4ffff');PEG=(pal('22384c 3a566e 5a7c94 84a6ba b4d0dc e4f4f8'),pal('9cc4d8 bcdce8 d8eef4 f0fafc ffffff'))
def cacho(w,h,seed,n=5,p=LILAS,pe=(PEC,PEB)):
    """cristais da emenda, em leque, nascendo de uma pedra: é o que cresce onde ela cedeu"""
    return recorta(cristal_grande(w,h,seed,p,n,pe))
def cristal_so(h,seed,p=LILAS,grosso=1.,parte=0.):
    """um cristal só, alto; com `parte`, falta a ponta (em fração da altura) e o corte fica claro"""
    a=recorta(C.cristais2(int(h*1.05*grosso),h,seed,p,1))
    if parte:
        H,W=a.shape[:2];X=np.arange(W);y=H*parte+np.abs((X*.9+seed*3)%13-6.5)*.8+X*.30;yy=np.arange(H)[:,None];m=a[...,3]>0;a[yy<y[None]]=0;z=m&(yy>=y[None])&(yy<y[None]+3);a[z,:3]=p[-1];a=contorna(recorta(a),'%02x%02x%02x'%tuple((p[0]*.6).astype(int)))
    return recorta(a)
def cristal_caido(l,seed,p=LILAS):return recorta(np.rot90(cristal_so(l,seed,p),-1).copy())
def lasca_solta(h,seed,p=LILAS,gira=0.):
    """lasca de cristal com duas pontas, para o que boia"""
    W=int(h*.9)+6;H=h+4;yy,xx=grade(W,H);c,q=math.cos(gira),math.sin(gira);X=(xx-W/2)*c+(yy-H/2)*q;Y=-(xx-W/2)*q+(yy-H/2)*c;l=h*.20;la=l*np.clip(np.where(Y<-h*.12,(Y+h*.5)/(h*.38),(h*.5-Y)/(h*.62)),0,1);m=np.abs(X)<=la;t=np.where(X<-la*.30,.84,np.where(X<la*.34,.58,.26))-.14*Y/h;t=np.where(np.abs(X+la*.30)<.6,t+.2,t);o=vazio(W,H);o[m]=tinta(np.clip(t,.03,.98),p,.08)[m];return recorta(contorna(o,'%02x%02x%02x'%tuple((p[0]*.6).astype(int))))
def pedras_no_pe(p_,x,larg,seed,p,dy,tam=(14,30),n=None):
    """blocos lavrados que caíram em volta do pé da peça: cada um com topo, face e quina"""
    r=random.Random(seed);n=n or max(3,int(larg/26))
    for k in range(n):w=r.randrange(*tam);p_(bloco(w,int(w*r.uniform(.46,.62)),seed+k*7,p[:7],r.choice((-16,-9,-5,6,11,15))),x+(k+.5+r.uniform(-.3,.3)-n/2.)*larg/n,dy+r.randrange(0,6))
def mato_no_pe(c,x,dy,larg,seed,p=MATA):
    """samambaia, capim e pedra cobrindo o pé de ponta a ponta: nada em pé acaba em linha reta"""
    r=random.Random(seed);n=max(3,int(round(larg/11)))
    for k in range(n):
        X=x+(k+.5-n/2.)*larg/n+r.uniform(-2,2);a=B.samambaia(r.randrange(22,32),r.randrange(11,17),seed+k,p[1:]) if k%2==seed%2 else capim(18,13,seed+k*5,p[1:],1.7,(5,11),.6,12)
        if not a[...,3].any():a=B.samambaia(26,13,seed+k,p[1:])
        c.poe(recorta(a),X,dy+1+(k*2)%3,False)
    c.poe(pedregulho(r.randrange(12,20),r.randrange(7,10),seed+3,PEDRA['selva'],None,8,3.4),x+larg*.5*r.choice((-1,1)),dy+4)
OSSO=pal('2a2230 4e4048 7a6860 a8947c d0bc98 ecdcb8 fff6de')
def dinossauro(seed=5):
    """a ossada de um bicho enorme, tombado de lado e meio engolido pela relva: crânio de dentes na frente, o arco da espinha e as costelas"""
    W,H=248,112;o=vazio(W,H);E=[(196-k*13.,34+26*((k-6)/7.)**2-6*math.sin(k*.9)*.4) for k in range(13)]
    for k in range(3,11):                                                  # costelas de trás, na sombra
        x,y=E[k];L=(74-abs(k-6)*7);tubo(o,[(x+3,y+3,2.6),(x-9,y+L*.36,2.6),(x-8,y+L*.72,2.1),(x+2,y+L,1.2)],OSSO[:4],seed+k,casca=.3,fios=2)
    tubo(o,[(x,y,5.4-abs(k-5)*.34) for k,(x,y) in enumerate(E)]+[(26,78,2.6),(8,94,1.4)],OSSO,seed+30,casca=.45,fios=3)
    for k,(x,y) in enumerate(E):tubo(o,[(x,y-2,3.0),(x-3,y-11+abs(k-5)*.7,1.6)],OSSO,seed+40+k,casca=.3,fios=1)
    for k in range(2,12):                                                  # costelas da frente; duas partidas
        x,y=E[k];L=(82-abs(k-6)*8)*(.46 if k in (4,9) else 1);tubo(o,[(x,y+2,3.4),(x-15,y+L*.34,3.3),(x-15,y+L*.70,2.7),(x-3,y+L,1.3 if k not in (4,9) else 2.4)],OSSO,seed+50+k,casca=.4,fios=2)
    # crânio: testa alta com a crista do olho, focinho comprido e a queixada aberta; a luz sai do volume da própria forma
    yy,xx=grade(W,H);cr=poligono(W,H,[(186,34),(192,24),(202,21),(208,26),(216,27),(230,33),(243,39),(248,46),(247,56),(241,61),(222,60),(206,63),(199,69),(190,66),(186,52)]);ma=poligono(W,H,[(190,67),(198,71),(210,75),(228,81),(242,84),(246,89),(240,94),(222,92),(204,86),(192,77)])
    def vol(m,s=3.2):b=nd.gaussian_filter(m.astype(float),s);gy,gx=np.gradient(b);return .60+(gx*2.4+gy*3.4)+(fbm(W,H,10,8,seed+7,2)-.5)*.26
    for m,k in ((ma,-.10),(cr,0.)):b=nd.binary_dilation(m)&~m;o[b]=[*OSSO[0],255];o[m]=tinta(np.clip(vol(m)+k,.08,.97),OSSO,.08)[m]
    b=poligono(W,H,[(197,31),(207,27),(216,31),(213,34),(200,36)]);o[b]=tinta(np.clip(.90-.05*(yy-28),.1,.97),OSSO,.0)[b]                          # crista em cima do olho
    for P in ([(200,37),(212,35),(214,43),(207,49),(199,46)],[(219,40),(229,43),(226,52),(218,50)],[(238,44),(243,46),(241,49),(236,48)],[(190,42),(195,40),(196,54),(191,56)]):z=poligono(W,H,P);o[z]=[*pal('120c1a')[0],255];z=nd.binary_dilation(z)&~z&cr&(np.roll(z,-1,0)|np.roll(z,-1,1));o[z,:3]=OSSO[6]
    for k in range(9):
        x=209+k*4.1;y=60.4-.04*k;h_=(9,6,10,7,11,6,9,7,5)[k];z=(np.abs(xx-x-(yy-y)*.10)<(1-(yy-y)/h_)*2.1)&(yy>=y)&(yy<y+h_);o[nd.binary_dilation(z)&(o[...,3]==0)]=[*OSSO[0],255];o[z]=[*OSSO[6 if k%2 else 5],255]
        x=207+k*4.;y=74.5+k*1.25;h_=(6,8,5,8,6,7,5,6,4)[k];z=(np.abs(xx-x)<(1-(y-yy)/h_)*1.9)&(yy<=y)&(yy>y-h_);o[nd.binary_dilation(z)&(o[...,3]==0)]=[*OSSO[0],255];o[z]=[*OSSO[5 if k%2 else 6],255]
    o=contorna(o,'1a1420');trinca(o,seed+9,OSSO,6,comp=(6,14));return recorta(o)
def ilhota(w,h,seed,mundo,peca_=None,x=None,fio=True):
    """pedaço de mundo que paira: rocha embaixo, o chão do lugar em cima e o que ficou de pé"""
    p=pal(MUNDOS[mundo][2]);R=rocha_modelada(w,h,[(w*.5,4,w*.46),(w*.5,h*.34,w*.34),(w*.54,h*.66,w*.18),(w*.5,h-4,3)],seed,pal('120d1c 241c32 3a304c 554868 726386 968aa8'),14,5,.6);a=int(peca_.shape[0]) if peca_ is not None else 6;o=vazio(w,h+a);cola(o,R,0,a)
    # a beira de cima nunca é reta: ondula e cai nas pontas, como terra arrancada
    d=(linha(w,13,seed+9,2)*7+7*np.abs((np.arange(w)-w/2)/(w*.46))**3).astype(int);t=np.argmax(o[...,3]>0,0)
    for X in range(w):o[t[X]:t[X]+d[X],X]=0
    al=o[...,3]>0;t=np.argmax(al,0)
    for X in range(w):
        if al[:,X].any():
            for k in range(5+(X*7+seed)%4):
                if t[X]+k<h+a and al[t[X]+k,X]:o[t[X]+k,X,:3]=p[6-min(4,k) if (X+k)%5 else 4-min(3,k//2)]
    if peca_ is not None:X=int(x if x is not None else w*.5);u=vazio(w,h+a);base(u,peca_,X,int(t[max(0,min(w-1,X))])+3);u2=o.copy();cola(u,u2,0,0);o=u
    return contorna(o,'0a0612') if fio else o
def fundo(c,ordem,seed):
    """céu remendado e, ao longe, pedaços de mundo que pairam na névoa"""
    c.camada('ceu',vidraca(1024,292,seed,ordem),.16,-292)
    LG=vazio(1024,200);E=random.Random(seed+3)
    for k,(x,y,w,h,m) in enumerate(((120,52,104,50,'cripta'),(410,88,70,34,'selva'),(660,46,96,46,'templo'),(900,80,60,30,'gelo'))):cola(LG,nevoa(ilhota(w,h,seed+31+k,m),MUNDOS[m][1],.46),x-w//2,y-h//2-10,True)
    c.camada('longe',indexa(LG,26),.24,-206,-3);c.nevoa(.3,-46,42,'5a4a90',.26,-9,39)
def longe_perto(c,seed):
    m=vazio(1200,230);MR=ar(F.PED,'3a2c60',.26)
    for k,(x,w,h,t) in enumerate(((60,150,64,30),(330,110,40,-20),(600,150,58,-34),(860,100,36,26),(1080,150,66,-30))):base(m,recorta(rocha_modelada(w+60,h+26,[(30+w*.5,h+26,w*.42),(30+w*.5+t*.2,26+h*.58,w*.26),(30+w*.5+t*.6,26+h*.24,w*.14),(30+w*.5+t,16,w*.05)],seed+41+k*3,MR,24,7,.6)),x+60,230)
    r=random.Random(seed+9)
    for x in (214,742,1000):base(m,cacho(34,r.randrange(28,40),seed+x,3),x,229)
    c.camada('meio',indexa(F.sol_(m),34),.34,-206);c.nevoa(.44,-34,38,'7a5cc0',.22,30,47)
def pe(c,a,x,dy=3,sombra_=True):c.poe(a,x,dy,sombra_)
def fim(c,seed,corte_=True):
    RP=pal('07050d 130e1e 211934 382b54 6a4c9c');c.camada('rodape',rodape_de(1700,48,seed+171,RP,[(pedregulho(110,38,seed+173,F.PED,None,18),140,10),(cacho(60,40,seed+3,4),300,10),(pedregulho(84,28,seed+177,F.PED),690,8),(cacho(80,46,seed+4,4),860,12),(pedregulho(130,42,seed+181,F.PED,None,18),1190,12),(cristal_caido(46,seed+5),1420,8),(pedregulho(96,34,seed+183,F.PED),1600,10)]),1.12,142,0,1,frente=True)
    c.nevoa(1.05,14,160,'8a5cc8',.10,-16,185,frente=True);c.nevoa(1.0,-96,110,'b088ec',.10,12,187,frente=True);c.solta('brasa',54,['f6e6ff','c08af4','7ce8ff'],-112,150);c.solta('poeira',40,['d6c2f0','a890d0','ffffff'],-112,150)
class Passagem(Sala):
    """a cena vai de ponta a ponta do andar: o herói entra por um lado e sai pelo outro"""
    def solo(s):s.im['chao']=s.terra;s.op('i','chao',-MARGEM,-BARRA)
    def pecas_fixas(s):a=s.plano;y=int((a[...,3]>0).any(1).argmax());s.im['plano']=a[y:];s.op('i','plano',-MARGEM,y-HOR)
def pontas(c,seed,lados=(-1,1)):
    """as duas saídas: cristais dos dois lados do caminho, cada um de um jeito, com a emenda acesa no chão entre eles"""
    for s_ in lados:
        x=(lambda q:q) if s_<0 else (lambda q:2048-q);v=lambda a:recorta(a if s_<0 else vira(a))
        c.poe(v(cacho(92,128,seed+3+(s_>0)*40,6)),x(-34),9);c.poe(v(cristal_so(70,seed+7+(s_>0)*4,parte=.24)),x(40),13);c.poe(pedregulho(34,13,seed+9,F.PED,None,10),x(42),16);c.poe(v(cristal_caido(34,seed+11)),x(74),17)
        c.LZ+=[[x(-10),0,120,'#6a34b4'],[x(0),70,150,'#5a30a0',.3],[x(-6),140,120,'#5a30a0',.3]]
def beira_dos_mundos(c,seed,donos,n=46,baixa=lambda x:False):
    """a linha do horizonte de ponta a ponta: pedra de cada mundo no lugar dele; onde se luta com o chefe, só pedra baixa e rachadura acesa"""
    r=random.Random(seed);de=lambda x:next(k for a,k in donos if x<a)
    for k in range(n):
        X=int(-120+(k+r.uniform(.15,.85))*2290/n);w=int(14+30*r.random()**1.7);b=baixa(X);w=min(w,24) if b else w;c.poe(pedregulho(w,min(12,int(w*.42)+4) if b else int(w*r.uniform(.32,.50))+4,seed+k*3,PEDRA[de(X)],None,max(7,w*.4),3.4),X,r.randrange(3,7) if b else r.randrange(1,6) if k%2 else r.randrange(5,13),False)
        if b and k%2:c.poe(cristal_caido(16,seed+k) if k%4==1 else recorta(cristal_grande(18,13,seed+k,LILAS,3)),X+r.randrange(12,20),r.randrange(3,7),False)
def comeca(chave,ordem,seed,donos,elev,brilho=.5):
    c=Passagem(chave,'160a2a','0a0714');fundo(c,ordem,seed);longe_perto(c,seed);piso_de_mundos(c,seed+60,donos,brilho);corte(c.terra,170+BARRA,F.PED[:6],'0a0714',seed+62)
    yb,cr=nossa_margem(c,[],seed+64,None,elevacoes=elev,limiar=-5,lasca=(F.PED,12,F.PED[4:]));luz_na_crista(c,yb,'c8a0f4',.4);sombra_da_frente(c.terra,-BARRA,.32,128,44);c.yb=yb;return c
def acaba(c,seed,sons):
    c.manchas(-2,176,'100a26',.20,-52,161,64,.48,0);c.manchas(-110,280,'8a58d8',.04,40,162,32,.56);c.camada('po_rasteiro',rajadas(1024,176,164,'cbb8f0',.26),1.,0,74,.16);fim(c,seed);c.sons=sons;return enxuga(c)
ACO='0c1322 1a2740 2f4464 4c688a 7494ac a4c0c8 d6eae8';FAI='3a1420 7a2430 b8443a e07c48 f4b868'
def cargueiro(seed=5):
    """a nave que caiu de outro mundo: cargueiro de bico fincado no chão, com a cauda para o alto. O costado rasgou e a costura cresceu por dentro"""
    W,H=262,150;o=vazio(W,H);yy,xx=grade(W,H);ax,ay=30.,H+4.;bx,by=196.,56.;L=math.hypot(bx-ax,by-ay);ux,uy=(bx-ax)/L,(by-ay)/L;S=(xx-ax)*ux+(yy-ay)*uy;Q=(xx-ax)*-uy+(yy-ay)*ux
    raio=np.interp(S,[0,30,70,120,L-16,L],[7,20,31,33,28,24]);q=Q/raio
    met=lambda t,p,z,po=.12:tinta(np.clip(t,.03,.98),pal(p),po,z)
    # aletas da cauda, atrás e na frente
    def aleta(pts,k,tom_=0.):
        m=poligono(W,H,pts);t=.58+tom_-.10*np.sin((xx+yy)/17.)+(ruido(W,H,9,7,seed+k)-.5)*.30;e=m&~nd.binary_erosion(m,iterations=2);t=np.where(e&(np.roll(m,1,0)^m),.95,np.where(e,t+.16,t));o[m]=met(t,FAI,m)[m];b=nd.binary_dilation(m)&~m;o[b]=[*pal('0a0e1a')[0],255]
    P=lambda s,r:(ax+ux*s-uy*r,ay+uy*s+ux*r)
    aleta([P(L-58,20),P(L-14,24),P(L+22,66),P(L-6,62)],1,-.18)
    # bocal: anéis escuros e o fundo apagado
    z=(S>L-4)&(S<L+16)&(np.abs(Q)<18+(S-L)*.42);t=.50-.42*Q/24+.22*(((S-L)%6)<2)-.10*(((S-L)%6)>4);o[z]=met(t,'0a0c14 1a1e2c 30384c 50607a 7c90a4',z)[z]
    e=((S-L-15)/4.6)**2+(Q/25.)**2<1;o[e]=met(.30-.25*Q/25+.2*(np.abs(((S-L-15)/4.6)**2+(Q/25.)**2-.86)<.13),'06070e 10131f 22283a 46546c 8ca0b0',e)[e]
    casco=(S>0)&(S<=L)&(np.abs(q)<1);t=.60-.36*q-.10*q*q+(fbm(W,H,34,14,seed,3)-.5)*.26+(ruido(W,H,4,4,seed+8)-.5)*.10;t=np.where(np.abs(q+.52)<.10,t+.20,t);t=np.where(q>.72,t-.14,t)
    # chapas: juntas em volta do casco e ao comprido, com a quina acesa
    arco=S+7*np.sqrt(np.clip(1-q*q,0,1))
    for s in (38,62,88,112,134,154):t=np.where(np.abs(arco-s)<.7,t-.34,np.where(np.abs(arco-s-1.5)<.8,t+.17,t))
    for j,(a,b) in enumerate(((38,88),(62,134),(112,170))):k=(-.18,.30,-.02)[j];t=np.where((np.abs(q-k)<.022)&(arco>a)&(arco<b),t-.28,t)
    o[casco]=met(t,ACO,casco)[casco]
    f=casco&(arco>140)&(arco<152);o[f]=met(t+.02,FAI,f)[f];f=casco&(arco>97)&(arco<101);o[f]=met(t,FAI,f)[f]
    # cravos
    for s in (41,65,91,115,137):
        for k in np.linspace(-.8,.8,8):x,y=P(s-7*math.sqrt(1-k*k),k*float(np.interp(s,[0,30,70,120,L-16,L],[7,20,31,33,28,24])));z=np.hypot(xx-x,yy-y)<.9;o[z&casco]=[*pal('d6eae8')[0],255]
    # vigias redondas: apagadas, uma ainda pisca na cor da ruptura
    for i,s in enumerate((70,88,106,124)):
        x,y=P(s,-11);r=5.2;d=np.hypot(xx-x,yy-y);z=d<r+2;o[z]=met(.62-.05*(xx-x)-.06*(yy-y),ACO,z)[z];z=d<r;o[z]=met(.55-.07*(xx-x)-.08*(yy-y),'090b18 141a34 24305a 3e5688' if i!=2 else '2a1050 6a34b4 b088f8 f2e6ff',z,.2)[z];z=np.hypot(xx-x+1.8,yy-y+2)<1.1;o[z]=[*pal('d8f0f8')[0],255]
    # rombo no costado: beira rasgada, cavernas do casco por dentro e a costura que cresceu ali
    x,y=P(58,12);n=(ruido(W,H,7,7,seed+3)-.5)*.7;d=np.sqrt(((S-60)/21.)**2+((Q-11)/13.)**2)+n;z=casco&(d<1);bd=casco&(d>=1)&(d<1.22);o[bd]=met(.86-.3*q+(ruido(W,H,3,3,seed+4)-.5)*.5,ACO,bd)[bd];bb=nd.binary_dilation(z)&~z&casco;o[bb]=[*pal('0a0e1a')[0],255]
    o[z]=met(.42-.3*d+(fbm(W,H,9,9,seed+5,2)-.5)*.3,'05060c 0e1220 1c2234 303a54',z)[z];cav=z&(np.abs(((S-42)%11)-5)<1.3)&(d<.92);o[cav]=met(.55-.03*(Q-11),'1c2234 3a4866 6a80a0',cav)[cav]
    a=C.cristais2(30,30,seed+6,pal('241046 4a1e8e 7a3cd8 a874ff d0a8ff f4e4ff'),4);u=vazio(W,H);base(u,recorta(a),x+3,y+12);k=(u[...,3]>0)&nd.binary_dilation(z,iterations=5);o[k]=u[k]
    aleta([P(L-66,-20),P(L-20,-27),P(L+16,-70),P(L-14,-68)],2,.06);aleta([P(L-50,-3),P(L-18,1),P(L+8,9),P(L-10,12)],3,.10)
    o=contorna(o,'0a0e1a');trinca(o,seed+2,pal(ACO),7,comp=(8,22));return o
def relva_da_selva(c,seed,a,b):relva_viva(c,seed,MATA,c.yb,lambda x:a<x<b,26,18,(5,12),.62,2.6,34)
def ruptura1():
    D=[(560,'cripta'),(1050,'selva'),(1560,'templo'),(9999,'alem')];c=comeca('ruptura1',['cripta','selva','templo','alem','brasa'],21,D,[(-80,90,-8),(70,60,-11),(330,70,-9),(760,90,-7),(1200,80,-7),(1640,80,-9),(1930,100,-8),(2110,70,-10)])
    p=lambda a,x,dy:c.poe(recorta(a),x,dy);c.solo();relva_da_selva(c,131,548,1056);beira_dos_mundos(c,116,D)
    # cripta: a parede com a janela e o pilar partido, com os blocos que caíram
    p(K.ruina_gotica(117),296,6);pedras_no_pe(p,290,150,23,K.P_NOI,12,(18,34),6);p(O.feixe(112,9,K.P_NOI[1:],34),444,10);pedras_no_pe(p,452,58,41,K.P_NOI,14,(14,24),3);p(cacho(48,44,6,4),150,11)
    # selva: os cogumelos, com samambaia, capim e pedra no pé
    AZC,VIC='1a2a5a 2c4a8c 4a7ac0 7ab4e0 b8e4f4 f0fcff','3a1a5a 6a2e8c a050b8 d084d4 f0bce8 fff0fa'
    for x,dy,h,w,k,q,inc in ((790,10,128,108,3,AZC,9),(716,15,78,60,5,VIC,-6),(858,19,52,40,7,AZC,6),(664,21,40,30,9,VIC,5)):a,l=B.cogumelao(h,w,k,q,inc);p(a,x,dy);mato_no_pe(c,x,dy,max(26,w*.55),k*7)
    p(cristal_so(84,11),968,11);p(pedregulho(46,15,13,F.PED,None,11),970,14);p(cristal_caido(36,17),1008,15)
    # templo: três colunas de pé e as pedras do entablamento no chão
    MAR=pal(MUNDOS['templo'][2])
    for x,dy,h,r_,sd,q in ((1190,8,150,13,3,1),(1286,11,96,13,5,-1),(1382,8,176,13,7,0),(1236,20,40,11,9,1)):p(A.coluna(h,r_,MAR,sd,q),x,dy)
    pedras_no_pe(p,1318,150,17,MAR,16,(22,42),6);p(cacho(66,58,13),1498,9)
    # além: o cargueiro de bico no chão, com a terra que ele levantou
    p(cargueiro(),1792,11)
    for k,(x,w,h,dy) in enumerate(((1706,70,26,14),(1752,52,18,17),(1802,86,24,16),(1866,40,14,15))):p(pedregulho(w,h,61+k*3,PEDRA['alem'],None,13),x,dy)
    p(cacho(40,34,27,3),1842,18)
    for x,w,h,dy,m in ((1030,30,13,5,'templo'),(1072,40,16,7,'templo')):p(pedregulho(w,h,x,PEDRA[m][:7],None,11),x,dy)
    mato_no_pe(c,618,8,56,105);pontas(c,140);c.fecha();sombra_do_pe(c);c.pecas_fixas()
    # o que paira por cima: as colunas que caíram para o céu e pedaços de cada lugar
    for x,y,a,am,per,f_ in ((1140,-190,A.coluna(92,12,MAR,21,-1)[::-1],3.4,7.4,0),(1300,-214,A.coluna(70,11,MAR,23,1)[::-1],3.,6.2,1.3),(560,-150,ilhota(84,54,25,'cripta'),3.6,8.,.6),(960,-166,ilhota(96,58,27,'selva'),3.4,7.2,2.1),(1590,-172,ilhota(80,50,29,'gelo'),3.8,6.8,3.),(1960,-160,ilhota(70,46,31,'brasa'),3.2,7.8,1.7),(90,-186,ilhota(58,40,33,'templo'),3.,6.6,4.)):flutua(c,a,x,y,am,per,f_)
    c.LZ+=[[150,-24,70,'#7a3cd8'],[968,-40,80,'#7a3cd8'],[1498,-28,80,'#7a3cd8'],[790,-90,90,'#4a7ac0'],[716,-52,60,'#a050b8'],[1742,-22,80,'#8a4ae0']]
    return acaba(c,1,[['vento',1024,1500,.6],['vento',980,420,.5]])
def ruptura2():
    D=[(420,'templo'),(820,'selva'),(1130,'cripta'),(1400,'alem'),(1720,'brasa'),(9999,'gelo')];c=comeca('ruptura2',['templo','selva','cripta','alem','brasa','gelo'],43,D,[(-80,90,-9),(100,80,-10),(330,70,-12),(560,90,-9),(820,80,-6),(1150,46,-6),(1226,40,-4),(1306,52,-6),(1384,40,-5),(1700,80,-11),(1930,100,-9),(2110,80,-11)],.46)
    # o coração: o rasgo aberto até o alto e o que ele arrancou de cada mundo girando na frente
    X=1250;QE,QD,BR=F.rasgo(9);QE,QD=[np.dstack([(q[...,:3]*.95).astype(np.uint8),q[...,3]]) for q in (QE,QD)];c.quadros([(QE,6,X-140,4,9),(QD,6,X+140,4,9)]);c.fixo('beira_rasgo',BR,X-BR.shape[1]//2,4-BR.shape[0])
    MAR=pal(MUNDOS['templo'][2]);PC=[A.coluna(60,9,MAR,21,-1)[::-1],F.caco('muro',63,17,.5),ilhota(48,34,25,'selva'),F.caco('torre',69,158,.46),ilhota(40,30,27,'gelo'),lasca_solta(32,9,gira=.35),lasca_solta(22,11,gira=-.5)]
    c.op('d',[[c.peca(a),X+x-a.shape[1]//2,-300,4,P,q,z] for a,x,P,q,z in ((PC[0],-96,38,.52,4),(PC[1],104,43,.70,5),(PC[2],36,29,.35,3),(PC[3],150,49,.10,4),(PC[4],-146,32,.88,3),(PC[5],-44,24,.62,5),(PC[4],72,40,.18,4),(PC[6],-116,31,.15,3))])
    p=lambda a,x,dy:c.poe(recorta(a),x,dy);c.solo();relva_da_selva(c,231,408,826);beira_dos_mundos(c,216,D,58,lambda x:1090<x<1410)
    # ao lado do rasgo, dois leques altos e um cristal tombado; na frente dele, só pedra baixa
    p(cacho(108,150,51,6),X-212,9);p(vira(cacho(96,132,53,6)),X+208,9);p(cristal_caido(44,59),X-128,14);p(cristal_so(58,61,parte=.3),X+136,13);p(pedregulho(30,11,63,F.PED,None,10),X+137,16)
    # templo: a cabeça de pedra e a coluna que tombou
    p(B.idolo(92,122,7,MAR,MATA),246,12);pedras_no_pe(p,250,120,31,MAR,16,(20,36),5);p(np.rot90(A.coluna(138,13,MAR,33,0),-1).copy(),366,18)
    for x,w,dy in ((312,26,21),(352,18,22),(398,30,21)):p(pedregulho(w,int(w*.36)+2,x,MAR[:7],None,9,3.4),x,dy)
    mato_no_pe(c,424,18,34,79);p(A.coluna(44,13,MAR,35,1),116,12)
    # selva: a ossada do dinossauro na relva alta
    p(dinossauro(),618,17);mato_no_pe(c,560,17,150,71);mato_no_pe(c,700,16,60,77)
    for x,dy in ((500,14),(748,13)):p(pedregulho(34,15,x,PEDRA['selva'],None,11),x,dy)
    # cripta: dois pilares, um partido, e a lápide
    p(O.feixe(156,7,K.P_NOI[1:],0),902,8);p(O.feixe(84,11,K.P_NOI[1:],26),978,11);pedras_no_pe(p,944,96,43,K.P_NOI,14,(16,30),4)
    # brasa: colunas de basalto com o fogo no pé
    BA=pal('0c0a10 1c161c 332a30 50444a 6e6064 948488');a=V.basalto(140,118,5,BA);H=a.shape[0];yy=np.arange(H)[:,None];k=np.clip((yy-H+26)/26.,0,1)*(a[...,3]>0);k=(np.floor((k+(bay(*a.shape[:2])-.5)*.2)*5)/5).clip(0,1)*.62;a[...,:3]=(a[...,:3]*(1-k[...,None])+pal('e8641c')[0]*k[...,None]).astype(np.uint8);p(a,1580,10)
    for x,w,h,dy in ((1520,58,20,13),(1566,46,15,16),(1612,64,22,13),(1654,38,15,17),(1492,24,10,18)):p(pedregulho(w,h,x,PEDRA['brasa'][:6],None,11),x,dy)
    # gelo: as agulhas e a neve no pé
    p(cacho(84,124,31,6,GELO,PEG),1842,9);p(cristal_so(66,13,GELO),1922,12);p(rocha_modelada(60,18,[(6,16,9),(28,12,11),(54,16,8)],15,PEG[0],12,4,.7,PEG[1],(),.5),1922,16);p(cristal_caido(34,19,GELO),1764,16)
    pontas(c,240);c.fecha();sombra_do_pe(c);c.pecas_fixas()
    for x,y,a,am,per,f_ in ((830,-186,ilhota(92,56,71,'selva'),3.4,7.2,0),(520,-204,ilhota(70,46,73,'templo'),3.,6.4,1.1),(1640,-190,ilhota(88,54,75,'brasa'),3.6,7.8,2.),(1960,-170,ilhota(76,48,77,'gelo'),3.2,6.8,3.2),(180,-190,ilhota(80,50,79,'alem'),3.4,7.6,.7),(1040,-226,ilhota(46,32,81,'cripta'),2.6,5.6,2.6)):flutua(c,a,x,y,am,per,f_)
    c.LZ+=[[X,-34,130,'#6a30b4'],[X-40,-90,90,'#6a34b4'],[X+50,-90,90,'#6a34b4'],[X,26,170,'#6a3ab0',.32],[X-170,14,80,'#5a30a0',.35],[X+170,14,80,'#5a30a0',.35],[1580,-8,90,'#e8641c'],[1842,-50,90,'#3c8cb8']]
    return acaba(c,2,[['vento',1024,1500,.7],['vento',1250,420,.7]])
def ruptura3():
    """o primeiro trecho depois da caverna: cripta, gelo, mata e brasa. Nada daqui volta nos outros dois"""
    D=[(480,'cripta'),(1000,'gelo'),(1500,'selva'),(9999,'brasa')];c=comeca('ruptura3',['cripta','gelo','selva','brasa','alem'],67,D,[(-80,90,-9),(90,70,-8),(360,80,-10),(720,110,-8),(1230,90,-11),(1420,60,-7),(1730,100,-10),(2110,80,-9)],.48)
    p=lambda a,x,dy:c.poe(recorta(a),x,dy);c.solo();relva_da_selva(c,331,990,1506);beira_dos_mundos(c,316,D)
    # cripta: o guarda de pedra que perdeu a cabeça, com o elmo caído ao lado
    CR=pal('1a1424 2e2838 4a4258 6a6078 8c8298 b0a8b8 d4ccd8');p(V.guarda_de_pedra(150,31,CR),262,9);p(V.elmo_caido(46,5,CR),344,17);pedras_no_pe(p,262,116,51,PEDRA['cripta'],15,(16,30),5);p(cacho(44,40,8,4),428,12)
    # gelo: o arco que a neve cobriu, com pingentes; por baixo dele se vê o céu de lá
    RG=pal('10264a 1c4270 306a98 5494b8 86bcd0 b8dce0 e4f6f6');a=rocha_modelada(214,140,[(30,146,28),(27,92,22),(47,46,17),(93,22,15),(144,30,16),(175,66,20),(184,146,29)],5,RG,30,8,.62,PEG[1],(),.40);v=a[...,3]>0;r=random.Random(7)
    for x in range(66,152,7):
        ys=np.where(v[:80,x])[0]
        if len(ys) and r.random()<.8:
            h_=r.randrange(5,16)
            for k in range(h_):l=(1-k/h_)*2.2;y=int(ys[-1])+1+k;xa,xb=int(round(x-l)),int(round(x+l))+1;a[y,xa:xb,:3]=GELO[4 if k<h_*.6 else 5];a[y,xa:xb,3]=255;a[y,xa,:3]=GELO[5];a[y,xb-1,:3]=GELO[3]
    p(contorna(a,'0c1c38'),738,8)
    for x,w,h,dy in ((640,70,18,14),(700,34,11,17),(820,54,15,15),(866,36,12,17)):p(rocha_modelada(w,h,[(6,h-1,h*.5),(w*.45,h*.62,h*.62),(w-7,h-1,h*.5)],x,PEG[0],12,4,.7,PEG[1],(),.5),x,dy)
    p(cristal_so(72,21,GELO),934,11);p(rocha_modelada(54,17,[(6,15,8),(26,11,10),(48,15,7)],23,PEG[0],12,4,.7,PEG[1],(),.5),935,15);p(cristal_caido(30,23,GELO),560,15)
    # mata: a árvore velha e o tronco que caiu
    TR=pal('1c1220 36202c 5a3636 80503e a8744e cc9c68 e8c890');p(B.gigante(200,282,7,TR,26,8,6),1232,13);mato_no_pe(c,1232,13,130,87);p(B.tronco_caido(140,58,5,TR,MATA),1398,20);mato_no_pe(c,1380,20,120,93)
    # brasa: agulhas de rocha com a crosta quente e lascas de cristal escuro
    BR_=pal('140a0c 2a1412 4a221a 743624 a04e2c c8743c')
    for x,w,h,sd,dy in ((1716,120,132,5,10),(1832,64,78,9,13)):p(V.pico(w,h,sd,BR_,4,pal('8c2c10 c8501c f08434 ffc860 ffe8a0')),x,dy)
    for x,w,h,dy in ((1664,50,17,15),(1722,60,20,17),(1782,40,14,16),(1838,56,18,18)):p(pedregulho(w,h,x,PEDRA['brasa'][:6],None,11),x,dy)
    p(cristal_so(60,31,parte=.26),1576,12);p(pedregulho(30,11,33,PEDRA['brasa'][:6],None,10),1578,16)
    for x,w,h,dy,m in ((1880,30,14,6,'brasa'),(1918,40,17,8,'brasa'),(498,36,15,7,'gelo'),(890,40,15,7,'gelo'),(1010,30,14,6,'selva'),(1074,34,15,7,'selva')):p(pedregulho(w,h,x,PEDRA[m][:7],None,11),x,dy)
    mato_no_pe(c,1024,9,40,101);pontas(c,340);c.fecha();sombra_do_pe(c);c.pecas_fixas()
    for x,y,a,am,per,f_ in ((480,-176,ilhota(88,54,91,'gelo'),3.4,7.4,0),(960,-190,ilhota(74,46,93,'cripta'),3.2,6.6,1.4),(1490,-168,ilhota(92,56,95,'brasa'),3.6,7.8,2.2),(1960,-184,ilhota(70,46,97,'selva'),3.,6.8,3.1),(100,-196,ilhota(56,38,99,'alem'),2.8,6.2,.8)):flutua(c,a,x,y,am,per,f_)
    c.LZ+=[[428,-22,70,'#7a3cd8'],[738,-60,120,'#3c8cb8'],[934,-34,70,'#3c8cb8'],[1716,-30,110,'#d8541c'],[1832,-16,70,'#d8541c'],[1576,-26,60,'#7a3cd8']]
    return acaba(c,3,[['vento',1024,1500,.6],['vento',738,420,.6]])
CENAS=['ruptura1','ruptura2','ruptura3']
if __name__=='__main__':roda_vivo('ruptura',[globals()[k] for k in CENAS],'Rupturas das quests: o céu e o chão remendados com pedaços de cada mundo. Tudo desenhado aqui.')
