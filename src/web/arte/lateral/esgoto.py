# Galerias do Esgoto, debaixo da cidade, em dois trechos. 1: galeria de tijolo com arcos de grade, canal verde-azulado, canos de cobre, tochas e luz
# de rua que entra pelos bueiros. 2: o Poço da Roda, com a roda d'água, a cabeça de pedra que despeja o rio, comportas e poças de slime acesas.
# Lugar fechado: a luz é a das fontes desenhadas (dungeon.py). Barril, caixote, estaca, ralo e a cabeça são do mapa antigo.
from pecas import *
PD=pal('1b1e20 34382f 4e5146 696b5c 848470 9f9c84 bab49a d8d0b4');TJ=pal('1f1715 3b2d26 57432f 735a40 8f7351 a98d66 c2a67e dcc6a0');COBRE=pal('24120c 4e2616 7c3e1e a95c2a cd8240 e8ae66 f8dca0');FERRO=pal('0c1116 1e272a 36423f 566459 7e8c7a b0baa0')
MUSGO=pal('14241a 203c22 32582a 4c7834 709a42 9cbc58 c8d880');LAMA=pal('1c1a16 2e2c22 40402e 54543a 6a6a48 848258 a09c70 bcb68a');RG=pal('1a1312 32251f 4c3a2c 6a523c 88704e a48c66 c0aa84')
AGUA_ES=dict(est=dict(p='06161e 0a2630 0e3a42 145454 1e7468 34967e 62bc9c 9adcb8 d2f6d4 f2fff0'.split(),e=['eafff0','9adcb8'],v=[13,22],b='d8ffe4',r=36,k=1.0),ceu_=pal('3a6a58 24504a 163a3c 0c2830 071a22'),mistura='0a2a2e',m_f=.34,fundo=1.4,raso=3.4,rasura=6,longe=2.0)
ESP_=pal('0e4a48 1e7468 3a9c86 72c8a8 b4ecc8 f0fff0');TOCHA='ff9a42';RUA='cfeadc'
es=lambda x,y,w,h,P:solta('esgotos','galerias',x,y,w,h,P,cru=1,casca=-1)
_ES=dict(barril=lambda:es(174,146,22,28,((177,151),(181,148),(188,148),(192,151),(194,155),(192,158),(192,171),(177,171),(177,158),(176,155))),
 caixa=lambda:es(844,208,26,30,((846,211),(867,211),(867,235),(846,235))),estaca=lambda:es(476,234,18,26,((480,239),(482,238),(489,238),(491,239),(491,243),(489,244),(489,257),(481,257),(481,244),(479,243))),
 ralo=lambda:es(150,220,40,24,((153,232),(157,227),(162,224),(178,224),(183,227),(186,232),(183,237),(178,241),(162,241),(157,237))),
 cabeca=lambda:es(448,48,146,92,((451,50),(473,50),(474,56),(567,56),(567,50),(590,50),(590,56),(588,58),(588,138),(556,138),(556,122),(552,108),(545,118),(534,124),(533,112),(520,110),(508,112),(508,124),(497,118),(489,108),(486,122),(486,138),(453,138),(453,58),(451,56))))
_eg={}
def E_(k,claro=1.0):
    if k not in _eg:_eg[k]=_ES[k]()
    a=_eg[k].copy();a[...,:3]=np.clip(a[...,:3]*claro,0,255).astype(np.uint8);return a
def limpo(p,k):return np.clip(p.astype(float)*k,0,255).astype(np.uint8)
def parede(m,seed):
    """tijolo miúdo com fiadas de pedra e escorrido de água, mais escuro e verde no pé"""
    H,W=m.shape;a=alvenaria(m,seed,TJ,(8,11),(13,25),.26,2.6,0,0);b=alvenaria(m,seed+3,PD,(11,16),(20,40),.20,2.8,0,0);yy=np.arange(H)[:,None];f=(fbm(W,H,90,34,seed+5,3)>.60)|(yy>HOR-52+7*(linha(W,30,seed+6,3)-.5)*2);a[f&m]=b[f&m]
    e=np.clip((ruido(W,H,9,90,seed+7)-.62)*3,0,1)*np.clip((yy-HOR+130)/60.,0,1);k=1-np.floor((e+(bay(H,W)-.5)*.2)*5)/5*.40;a[m,:3]=(a[m,:3]*np.broadcast_to(k,(H,W))[m][:,None]).astype(np.uint8);z=m&(fbm(W,H,30,18,seed+8,3)+np.clip((yy-HOR+70)/90.,-.3,.35)>.76);t=.2+.6*ruido(W,H,3,3,seed+9);v=tinta(t,MUSGO[:6],.3);o=a.copy();o[z,:3]=(a[z,:3]*.45+v[z,:3]*.55).astype(np.uint8);return o
def pilar_(h,w,seed,p=PD):
    """pilastra de pedra em blocos, com capa e base, como as do mapa antigo"""
    W=w+10;o=vazio(W,h);m=np.zeros((h,W),bool);m[9:h-10,5:5+w]=True;o=alvenaria(m,seed,p,(12,17),(w-2,w+9),.16,1.4,0,0);xx=np.arange(W)[None];k=1.10-.42*np.clip((xx-5)/w,0,1);o[...,:3]=np.clip(o[...,:3]*k[...,None],0,255).astype(np.uint8)
    for y0,y1,l in ((0,6,0),(6,10,2),(h-11,h-7,2),(h-7,h,0)):
        t=.78-.10*(np.arange(y0,y1)-y0)[:,None]-.24*(xx[:,l:W-l]/W)+(ruido(W-2*l,y1-y0,8,4,seed+y0)-.5)*.3;t[0]+=.1;t[-1]-=.26;o[y0:y1,l:W-l]=tinta(np.clip(t,.03,.99),p,.12)
    return contorna(o,'0e1012')
def cano(o,P,r,seed,p=COBRE,flange=44):
    """cano de cobre com luvas parafusadas e azinhavre. P em px da imagem"""
    Q=[(x,y,r) for x,y in P];t=vazio(o.shape[1],o.shape[0]);tubo(t,Q,p[1:],seed,luz=-.30,casca=.12,fios=2);m=t[...,3]>0;H,W=m.shape;z=m&(fbm(W,H,16,12,seed+2,3)>.66);t[z]=tinta(.3+.5*ruido(W,H,4,3,seed+3),pal('16302e 24504a 3a786a 62a48c'),.3)[z]
    for (x0,y0),(x1,y1) in zip(P,P[1:]):
        L=math.hypot(x1-x0,y1-y0);n=max(1,int(L/flange));dx,dy=(x1-x0)/max(1,L),(y1-y0)/max(1,L)
        for k in range(n+1):
            x=x0+(x1-x0)*k/n;y=y0+(y1-y0)*k/n
            for s in range(-3,4):
                for q in range(int(-r-3),int(r+4)):
                    X,Y=int(round(x+dx*s-dy*q)),int(round(y+dy*s+dx*q))
                    if 0<=X<W and 0<=Y<H:u=(q+r+3)/(2*r+6.);t[Y,X]=[*p[max(1,min(6,int(5.6-4.6*u-(abs(s)>2))))],255]
            for q in (-r-1,r):
                X,Y=int(round(x-dy*q)),int(round(y+dx*q))
                if 0<=X<W and 0<=Y<H:t[Y,X,:3]=p[6]
    t=contorna(t,'140a08')[1:-1,1:-1];projeta(o,t[...,3]>0,4,5,.5,3);cola(o,t,0,0)
def grade_(o,m,seed,passo=8):
    """vão escuro com barras de ferro; um resto de luz da água sobe do fundo"""
    ys,xs=np.where(m);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;h=y1-y0;w=x1-x0;q=m[y0:y1,x0:x1];r=o[y0:y1,x0:x1];yy,xx=np.mgrid[0:h,0:w].astype(float);t=.06+.50*(yy/h)**1.6+(fbm(w,h,12,9,seed,2)-.5)*.3;f=tinta(np.clip(t,.01,.99),pal('07100f 0b1c1c 10302e 1a4a44 2c6e60'),.3);r[q]=f[q]
    for x in range(3,w-1,passo):r[:,x:x+3][q[:,x:x+3]]=[*FERRO[1],255];z=q[:,x];r[z,x,:3]=FERRO[4]
    for a in (.36,.74):y=int(h*a);z=q[y];r[y:y+3,z,:3]=FERRO[2];r[y,z,:3]=FERRO[5];r[y+2,z,:3]=FERRO[0]
def bocal(c,o,cx,meia,mola,topo,pe,seed,q=1.,cheia=1):
    """arco de pedra com grade, de onde a água cai no canal. Coordenadas em px do mapa"""
    m,f=arco(cx,meia,mola,topo,pe);aduelas(o,m,f,PD,seed,11,13,.04,ate=pe+1);grade_(o,m,seed);X=cx+MARGEM;Y=pe+HOR;s=o[Y:Y+5,X-meia-6:X+meia+7];t=.74-.13*np.arange(5)[:,None]+(ruido(s.shape[1],5,9,3,seed)-.5)*.3;s[:]=tinta(np.clip(np.broadcast_to(t,s.shape[:2]),.05,.99),PD,.12);s[4,:,:3]=PD[0]
    if cheia:
        y1=int(c.rio.yt[min(c.rio.W-1,max(0,cx-c.rio.xa))])+7;w=int(meia*2*q*.82);a=queda(w,y1-pe+2,seed+5,ESP_,8,topo=3,larga=1.08,fios=(2.3,20),espuma=.72);c.quedas.append((a,8,cx,y1+9,11,seed%7));c.rio.queda(cx,w,y1,.75);c.vapor.append([cx,y1-2,20,5,'#a8dcc0',4,8,3])
    c.luz(cx,pe+4,62,'4ad8b0',.42)
def canal(c,seed,topo,baixo,morros,pedras=()):
    c.rio=Rio(topo,baixo,seed,(.9,1.1),morros=morros,rampa=52);c.campo_=6;c.agua=AGUA_ES;c.leito=None
    for q in pedras:c.rio.pedra(*q)
    for x in range(c.rio.xa+40,c.rio.xb-20,140):c.luz(x,-20,130,'2cb898',.34,.8)
    return c.rio
def pe_na_agua(c,m,folga=2):
    """a parede desce até a linha da água"""
    H,W=m.shape;yt=np.full(W,-30.);a=c.rio.xa+MARGEM;i,j=max(0,-a),min(c.rio.W,W-a);yt[a+i:a+j]=c.rio.yt[i:j];return m&(np.arange(H)[:,None]<HOR+yt[None]+folga)
def rombo(m,x,meia,seed):
    """abre a parede de alto a baixo em volta de um vão; tijolo a tijolo na beira"""
    H,W=m.shape;yy=np.arange(H)[:,None];xx=np.arange(W)[None]-MARGEM;l=meia+16*(ruido(9,H,9,26,seed)[:,:1]-.5)+10*np.clip((HOR-70-yy)/60.,-.4,1.2);d=np.abs(xx-x)<l;d=quebra(d,seed+1,5,9);return m&~d
def meio_fio(c,yb,seed,p=PD,onde=None,h=8):
    """beira do canal: blocos claros de comprimento solto, com junta e capa acesa"""
    r=random.Random(seed);x=0;o=c.terra
    while x<LARG:
        w=r.randrange(13,30);t0=.60+(r.random()-.5)*.3;dy=r.randrange(-1,2);falta=r.random()<.10
        for X in range(x,min(LARG,x+w-1)):
            if falta or (onde is not None and not onde(X-MARGEM)):continue
            y=int(round(yb[X]))+BARRA+dy;e=h+(1 if (X-x)<2 or (x+w-X)<4 else 0)*-1
            for j in range(e):
                if 0<=y+j<o.shape[0]:t=t0+.26*(j<1)-.03*j-.30*(j>=e-1)-.10*((x+w-1-X)<3)+(BAYER[j%4,X%4]-.5)*.14+(NZ_[(j*3)%64,X%2336]-.5)*.30;o[y+j,X]=[*p[max(1,min(7,int(t*8)))],255]
            if 0<=y+e<o.shape[0]:o[y+e,X,:3]=(o[y+e,X,:3]*.5).astype(np.uint8)
        x+=w
NZ_=ruido(2336,64,6,4,991)
def corrente_deitada(w,sag,seed=1):
    """corrente frouxa entre duas estacas"""
    h=sag+7;o=vazio(w,h)
    for x in range(w):
        u=x/(w-1.);y=int(round(1+4*sag*u*(1-u)));k=x%7
        if k<4:
            for dy,c in ((0,4),(1,1) if k in (1,2) else (1,3),(2,2)):o[y+dy,x]=[*FERRO[c],255]
        else:o[y+1,x]=[*FERRO[3],255];o[y+2,x]=[*FERRO[1],255]
    return contorna(o,'080c0e')
def balaustre_(c,g,xs,dy=2,seed=3):
    """estacas com corrente na beira do canal; a corrente balança"""
    e=E_('estaca',1.5);r=random.Random(seed);P=[]
    for i,x in enumerate(xs):a=e if i%3 else e[2:];a=vira(a) if i%2 else a;c.poe(a,x,dy+i%2,True,.6);P.append((x,dy+i%2-a.shape[0]+7))
    for (a,ya),(b,yb) in zip(P,P[1:]):
        if b-a>90 or r.random()<.12:continue
        k=corrente_deitada(b-a-7,r.randrange(5,10));g.append((k,a+4,min(ya,yb)-1,[0,k.shape[0],1.6,3,0]))
def tocha_(c,x,y,f=1.):
    a=vazio(15,20);a[7:11,4:11,:3]=FERRO[2];a[7,4:11,:3]=FERRO[5];a[7:11,4:11,3]=255
    for j in range(8):l=max(0,3-j//2);a[11+j,7-l:8+l,:3]=FERRO[1 if j%2 else 2];a[11+j,7-l:8+l,3]=255
    c.acesa(contorna(a,'0a0c0e'),x,y+13);c.FG.append([x,y,.64,'v',0]);c.luz(x,y-8,134,TOCHA,1.05*f,.9,54,.7)
def valvula(R=13,n=6,seed=3):
    """registro verde de seis raios, em quadros"""
    p=pal('0a1a18 1a4a42 2a9781 56c4a0 a0f0c4 e8fff0');W=R*2+7;o=vazio(W*n,W);yy,xx=np.mgrid[0:W,0:W].astype(float);X=xx-W/2+.5;Y=yy-W/2+.5;d=np.hypot(X,Y)
    for q in range(n):
        a=np.arctan2(Y,X)+math.pi/3*q/n;ra=np.abs(((a/(math.pi/3)+.5)%1)-.5)*math.pi/3*d<1.5;m=(np.abs(d-R)<2.2)|(ra&(d<R))|(d<4);t=.60-.30*(X+Y)/R*.7+.2*(d<2)-.2*(np.abs(d-R)>1.4);f=vazio(W,W);f[m]=tinta(np.clip(t,.03,.99),p,.1)[m];cola(o,contorna(f,'060e0e')[1:-1,1:-1],q*W,0)
    return o
@guarda
def galeria_longe(w,h,seed,cor_,f,n,meia,mola,topo,p):
    """galeria ao fundo: arcos de tijolo, pilastras e, por trás, o breu com um resto de luz da água. Repete na largura"""
    m=np.ones((h,w*2),bool);yy,xx=np.mgrid[0:h,0:w*2].astype(float);R_=np.random.RandomState(seed)
    for i in range(n*2):
        cx=(i%n+.5)*w/n+(i//n)*w;a=meia*(.84+.3*np.random.RandomState(seed+i%n).rand());X=np.abs(xx-cx);m&=~(np.where(yy>=h-mola,X<a,(np.hypot(X,(h-mola-yy)*a/(topo-mola))<a)))
    o=alvenaria(m,seed,p,(8,11),(14,28),.2,2.2);d=nd.distance_transform_edt(m);z=m&(d<8);o[z,:3]=np.where((((yy*.8+xx*.7)%10)<1)[z][:,None],p[1],p[min(len(p)-1,6)]);z=m&(d<1.6);o[z,:3]=p[-1];o=o[:,:w];
    for i in range(n):base(o,pilar_(mola+18,12,seed+i),int(i*w/n),h,True)
    b=vazio(w,h);t=.10+.55*np.clip((yy[:,:w]-h*.45)/(h*.55),0,1)+(fbm(w,h,60,20,seed+9,3,True)-.5)*.5;b[:]=tinta(np.clip(t,.01,.99),pal('060d10 0a181a 0f2826 183e38 26584c'),.4);cola(b,o,0,0);return nevoa(b,cor_,f)
@guarda
def rodape_galeria(w,h,seed,p):
    o=vazio(w,h);r=random.Random(seed)
    for k in range(9):x=int((k+r.random()*.5)*w/9);W=r.randrange(50,120);H=r.randrange(9,22);base(o,rocha(silhueta(W,H,lambda u:math.sin(math.pi*min(1,max(0,u)))**.5*(.7+.25*math.sin(u*13+k)),seed+k,3,9),seed+k,p,12,.75),x,h+2,True)
    for x,k in ((300,'barril'),(328,'caixa'),(900,'barril'),(1240,'caixa'),(1266,'barril')):base(o,troca(E_(k),p,0,.95),x,h+8,True)
    c=capim(w,h-8,seed+1,pal('07100c 0c1c12 14301a 1e4824'),.8,(5,h-24),.7,90);cola(o,c,0,8,atras=True);return o
@guarda
def cipo_do_teto(w,h,seed):
    """abóbada escura do primeiro plano com raízes e limo pendurados"""
    a=abobada(w,h,seed,pal('050809 0a0f10 121919 1c2624 2a3631 3c4a40'),4,6,27);m=a[...,3]>0;pelos(a,m,pal('0a120c 14241a 24401f 3a6228'),seed+1,int(w/16),(4,18));return a
def fundo_comum(c,s):
    c.camada('*ceu',ceu(1024,300,'04080a 060d10 0a1618 0e2222 143230 1e4640 2c5c50 3c7060',6,.10,.5,1.3),.03,-292);c.camada('*arcos1',galeria_longe(1024,250,s+1,'1c4a42',.62,7,48,46,96,TJ[:7]),.16,-250);c.nevoa(.26,-84,80,'4ab090',.20,4,3)
    c.camada('*arcos2',galeria_longe(1408,262,s+3,'0c2422',.40,6,88,40,112,TJ[:7]),.44,-258);fg=E_CH();c.quadros([(fg,6,x,y,10,x%5) for x,y in ((118,-58),(588,-60),(1056,-58),(1290,-56))],.44,1408);c.nevoa(.55,-50,50,'5ac0a0',.24,6,7)
def E_CH():
    from cnossos import chamas_longe
    return chamas_longe()
RASA=pal('0c2628 17484a 2a736c 57ac94 b8f0d4')
def chao_(c,seed,umido,buraco,pocas,tam):
    """calçamento pequeno e gasto: tijolo aparecendo nos buracos, água nas juntas e poças rasas"""
    c.terra,_=paralelepipedo(LARG,CHAO+BARRA,seed,PD,TJ,LAMA,RASA,umido=umido,buraco=buraco,musgo=MUSGO,corte_=tam);c.terra=pisado(pisado(c.terra,seed+41,.58),seed+43,.55,-22,46)
    yy,xx=np.mgrid[0:CHAO+BARRA,0:LARG].astype(float) # nos vãos o piso sobe até o arco: a sombra do arco deitada nele, as poças e o contraste menor dizem que é chão
    for v in c.vaos:
        X=(xx-v-MARGEM)/92;Y=(yy-BARRA+44);s=(np.abs(X)<1)&(Y>0)&(Y<34*np.sqrt(np.clip(1-X*X,0,1))+6*(ruido(LARG,CHAO+BARRA,22,9,seed+int(v))-.5));k=np.where(Y<14,.50,.68);d=s&((Y<24)|(bay(CHAO+BARRA,LARG)>.35));c.terra[d,:3]=(c.terra[d,:3]*k[d][:,None]).astype(np.uint8)
    pocas=list(pocas)+[(v+dx,dy,rx,ry) for v in c.vaos for dx,dy,rx,ry in ((-44,-8,34,5),(38,4,44,6),(6,22,26,4))]
    pocas_rasas(c,pocas,RASA,seed+31);corte(c.terra,170+BARRA,TJ[:6],'060a0c',seed+27)
def ralos(c,L):
    a=E_('ralo',1.7)
    for x,y in L:X=x-a.shape[1]//2+MARGEM;Y=y-a.shape[0]//2+BARRA;sombra(c.terra,x+MARGEM,y+BARRA,20,11,.6);cola(c.terra,a,X,Y)
FIM_=lambda m,s:parede(m,s)
class Gal(Dg):
    def __init__(s,*a):super().__init__(*a);s.LZ=[];s.PC=[]
def fim_de_cena(c,s,extra=()):
    g=c.grupo()
    for a,x,y,pf,*l in c.PC:g.o[3].append([c.peca(c.banha(a,int(x),int(y)),pf,l[0] if l else None),int(x),int(y)])
    c.manchas(-52,196,'48b89c',.07,3,s+9,64,.55) # reflexo da água dançando no piso
    c.op('h',c.FG);c.op('l',c.LZ+c.brilho);c.nevoa(1.0,-20,44,'7ad8b4',.12,6,s+3);c.camada('*rodape',rodape_galeria(1700,48,61,pal('05090a 0a1112 131c1b 1e2a27 2c3a33')),1.2,142,frente=True);c.camada('*alto',cipo_do_teto(1412,58,71),1.15,topo=True,frente=True)
    g=c.grupo(1.15,1412,True,1);r=random.Random(73);K=[corrente(h,pal('06090b 141c1e 2a3634 4a5a50'),gancho=i%2) for i,h in enumerate((24,40,54,32))];V=[cipo(h,i,pal('07100c 122416 24441f 3e6c2c 5c8c3a'),.45) for i,h in enumerate((26,40,52,34))]
    for i in range(14):a=(V if i%3 else K)[i%4];g.pendura(a,int((i+r.random()*.7)*101),r.randrange(2,14),penduro(a,2.8,4,0))
def lascas_do_rombo(c,xs,seed):
    """entulho baixo ao pé dos rombos, dos dois lados do vão, que fica livre no meio"""
    r=random.Random(seed)
    for x in xs:
        for s in (-1,1):
            for k in range(3):w=r.randrange(18,44);h=r.randrange(9,20);c.poe(rocha(silhueta(w,h,lambda u:math.sin(math.pi*min(1,max(0,u)))**.6*.9,seed+k,2,8),seed+k+int(x),TJ if k%2 else PD,11,.8,musgo=MUSGO[2:],volume=.8,desce=.4),x+s*(88+k*15+r.randrange(6)),8+k%2*3)
def desmoronado(c,lado,seed):
    """ponta fechada: o teto da galeria caiu. Rocha, blocos com reboco e uma grade torta descem da parede até a frente, em pedras inteiras"""
    X=(lambda x:x) if lado>0 else (lambda x:2047-x);E=(lambda a:a) if lado>0 else vira;r=random.Random(seed);L=[]
    m=forma(210,300,[(210,30),(150,40),(112,70),(86,120),(70,176),(40,214),(20,262),(14,299),(210,299)],seed,7,18);a=rocha(m,seed+1,ROX,27,.9,volume=.8,desce=.30,mist=.5,musgo=MUSGO[2:]);a[np.arange(300)[:,None]>288-12*ruido(210,2,17,2,seed+3)[0]]=0;c.poe(E(a),X(2150),14,False)
    for y in range(9,186,12):
        for k in range(3):q=r.randrange(18,38)+k*4;x=2078+k*34+int(y*.06)+r.randrange(-9,9);g=PD if r.random()<.42 else ROX;s=rocha(silhueta(q*2,int(q*1.25),lambda v:math.sin(math.pi*min(1,max(0,v)))**.42*.92,seed+y+k,2.4,9),seed+y+k,g,max(12,q*.8),.85,volume=.9,desce=.5,musgo=MUSGO[2:] if k%2 else None);L.append((y+r.randrange(-3,4),x,s))
    b=vazio(56,64);G=pal('0c1012 1c2426 343f3e 55625a 84917c')
    for x in range(4,52,9):tubo(b,[(x,62,1.7),(x+7,4,1.6)],G,x)
    for y in (14,44):tubo(b,[(2,y+4,1.8),(54,y-1,1.8)],G,y)
    L.append((92,2098,deita(b,18)))
    for y,x,s in sorted(L,key=lambda q:q[0]):
        s=E(s);sombra(c.chao[-CHAO:],X(x)+MARGEM+2,y+1,s.shape[1]*.5,5,.55)
        if y<25:c.poe(s,X(x),y+2,False)
        else:base(c.terra,s,X(x)+MARGEM,y+3+BARRA)
def esgoto1():
    c=Gal('esgoto1','060d10','06090b',(.48,.46,.42));c.vaos=[336,976,1712];fundo_comum(c,41);chao_(c,1141,.34,.22,((92,140,46,9),(430,66,38,6),(790,128,60,11),(1130,150,34,7),(1404,78,48,8),(1800,146,56,10),(2010,70,34,6)),1.66);ralos(c,((180,104),(640,132),(1240,96),(1540,140),(1900,110)))
    mo=[(336,88,-46),(976,88,-46),(1712,88,-46)];rio=canal(c,1521,[(-144,-38),(400,-38),(1024,-39),(1600,-38),(2192,-38)],[(-144,-7),(400,-7),(1024,-6),(1600,-7),(2192,-7)],mo)
    m=pe_na_agua(c,np.ones((ALT,LARG),bool))
    for i,x in enumerate(c.vaos):m=rombo(m,x,104,1531+i*5)
    p=parede(m,1541);trinca(p,1543,TJ,44)
    for x,w in ((-40,20),(118,20),(236,18),(446,20),(566,22),(698,22),(828,20),(1088,20),(1226,22),(1462,22),(1602,20),(1828,20),(1960,22),(2098,20)):
        a=pilar_(230,w,1551+x);b=vazio(LARG,ALT);base(b,a,x+MARGEM,HOR-34);projeta(p,b[...,3]>0,6,6,.5,5);cola(p,b,0,0)
    # canos de cobre: correm pela parede, descem e pingam
    P=lambda L:[(x+MARGEM,y+HOR) for x,y in L]
    cano(p,P([(-150,-88),(96,-88),(96,-150)]),7,1561);cano(p,P([(470,-96),(816,-96)]),6,1563);cano(p,P([(1106,-60),(1106,-92),(1300,-92),(1300,-150)]),7,1565);cano(p,P([(1400,-150),(1400,-92),(1580,-92),(1580,-58)]),7,1567);cano(p,P([(1850,-90),(2200,-90)]),7,1569)
    bocal(c,p,506,30,-70,-98,-52,1571);bocal(c,p,632,40,-68,-106,-50,1573,1.);bocal(c,p,764,30,-70,-98,-52,1575);bocal(c,p,176,26,-70,-94,-52,1577);bocal(c,p,1894,30,-70,-98,-52,1579);bocal(c,p,2030,28,-70,-96,-52,1581);bocal(c,p,1158,22,-68,-88,-52,1583,cheia=0);bocal(c,p,1530,22,-68,-88,-52,1585,cheia=0)
    # marco: a boca do cano mestre
    yy,xx=np.mgrid[0:ALT,0:LARG].astype(float);cx,cy,R_=1346,-68,33;d=np.hypot(xx-MARGEM-cx,yy-HOR-cy);z=(d<R_+12)&(p[...,3]>0);aro=z&(d>=R_);t=.62-.24*((xx-MARGEM-cx)+(yy-HOR-cy))/(R_*1.6)+(fbm(LARG,ALT,14,12,1591,2)-.5)*.4;an=np.arctan2(yy-HOR-cy,xx-MARGEM-cx);j=np.abs(((an/6.2832*18)%1)-.5)>.46;t=np.where(j|(d>R_+10.6),.08,np.where(d<R_+2,t+.2,t));projeta(p,d<R_+12,6,8,.45,5);p[aro]=tinta(np.clip(t,.03,.99),PD,.14)[aro];grade_(p,(d<R_)&(yy<HOR-42),1593,9);hera(p,1595,MUSGO,.40,(4,26),onde=(d>R_+8)&(d<R_+15)&(yy<HOR-84))
    q=queda(56,34,1597,ESP_,8,topo=3,larga=1.10,fios=(2.6,24),espuma=1.0);c.quedas.append((q,8,cx,-18,11));rio.queda(cx,60,-30,1.0);c.vapor+=[[cx-22,-30,30,7,'#b8ecd0',5,9,3],[cx+20,-30,34,7,'#b8ecd0',5,8,3]];c.luz(cx,-30,120,'5ae8c0',.6)
    hera(p,1601,MUSGO,.60,(4,30),onde=(yy<HOR-60)&(ruido(LARG,ALT,60,40,1603)>.55));c.fundos.append(('muro',p,-MARGEM,-HOR))
    for x in (118,566,698,1226,1462,1960):tocha_t=(x,-66);c.T_=getattr(c,'T_',[])+[tocha_t]
    yb,cr=nossa_margem(c,[rio],1611,None,rampa=46,relevo=.5,limiar=-12);meio_fio(c,yb,1613)
    r=random.Random(5);ba=lambda L:balaustre_(c,c.PC,L);ba([-20,30,82,134,186,232]);ba([452,504,560,616,672,726,782,838,880]);ba([1080,1134,1188,1244]);ba([1450,1504,1558,1606]);ba([1826,1880,1934,1988])
    B=lambda k,x,dy,v=0,f=1.55:c.poe(vira(E_(k,f)) if v else E_(k,f),x,dy)
    for x,dy in ((60,13),(80,17),(868,14),(1100,14),(1616,15),(1828,16)):B('barril',x,dy,x%2)
    for x,dy in ((40,15),(890,18),(1122,18),(1594,18)):B('caixa',x,dy,x%3==0)
    c.poe(E_('barril',1.5)[:16],890,-4,False);c.poe(escuro(peca('dead_Bones_shadow1_7'),.62),470,13);c.poe(escuro(peca('dead_Bones_shadow1_3'),.62),1260,14);c.poe(escuro(peca('skulls'),.62),1520,14);lascas_do_rombo(c,c.vaos,1621);c.fecha()
    # luz de rua: o bueiro em cima da chegada e outros dois ao longo da galeria
    c.luz(30,-120,200,RUA,.75,1.1);c.luz(40,60,150,RUA,.50,.5);c.luz(700,70,130,RUA,.30,.5);c.luz(1470,70,130,RUA,.30,.5)
    for x,y in c.T_:tocha_(c,x,y)
    desmoronado(c,-1,1631);passagem_g(c,1);c.acaba(72,44,teto=1.5)
    c.camada('feixe',feixes(1641,[(-70,-262,44,.36,350),(-20,-262,24,.36,330),(600,-262,26,.30,380),(1380,-262,28,.30,380)],RUA),1,-HOR,0,.13,.5);fim_de_cena(c,71)
    c.op('g',[[x,-88,int(rio.yt[x-rio.xa])+r.randrange(10,28)] for x in (96,520,600,740,800,1106,1240,1580,1900,2060)]+[[x,-112,r.randrange(20,150)] for x in range(80,2000,171)],'#a8ecc8',frente=True)
    c.solta('poeira',16,['cfeadc','ffd890'],-104,130);c.solta('brasa',8,['ffd35a','ff9a3a','8a3a1a'],-90,20,frente=False);c.op('e','olhos',9,'#ff5a3a',1158,-58,3.4);c.op('e','bando',17,-88,'#050a0a',11);c.op('e','peixe',9,12,['#1a4a44','#9adcb8','#eafff0'],0)
    c.sons=[['rio',560,520,.5],['queda',632,230,.4],['queda',1346,300,.75],['rio',1500,360,.45],['rio',2000,300,.45],['rio',80,300,.4],['fogo',566,110,.3],['fogo',698,110,.3],['fogo',1226,110,.3],['fogo',1462,110,.3]];return c
def passagem_g(c,lado):
    """a galeria segue: um pilarete com tigela de fogo atrás e um toco na frente, iguais nas duas pontas"""
    X=ponta(lado);a=pilar_(46,13,881);c.poe(a,X(2078),18);c.poe(pilar_(30,13,883),X(2066),30,False) if 0 else None;b=vazio(19,9);yy,xx=np.mgrid[0:9,0:19].astype(float);m=(np.abs(xx-9)<9*np.sqrt(np.clip(1-(yy/9.)**2,0,1)));b[m]=tinta(np.clip(.7-.4*(xx-9)/9-.05*yy,.03,.99),COBRE,.1)[m];c.poe(contorna(b,'140a08'),X(2078),18-45,False);c.FG.append([X(2078),18-52,.62,'v',0]);c.luz(X(2078),-40,120,TOCHA,.9,.9,50,.7);c.fecha()
# ---------- o Poço da Roda ----------
MADR=pal('1c100c 38211a 583524 7c4e30 a06a3e c48c54 e0b27a');ROX=pal('1a1412 2e231f 473830 62503f 7c6850 988264 b49e7c d0bc98')
SL_V=pal('1a3a0a 2c5a0e 458612 68b41c 98dc30 c8f662 f0ffb0');SL_A=pal('0a2648 104472 1a6aa6 2c98d0 50c4e8 92e8f8 e0fdff')
def roda_dagua(R=47,n=8,seed=3):
    """a roda d'água do mapa antigo em n quadros: aro duplo, doze raios, pás com cunha e cubo de ferro; o último quadro emenda no primeiro"""
    W=R*2+18;o=vazio(W*n,W);yy,xx=np.mgrid[0:W,0:W].astype(float);X=xx-W/2+.5;Y=yy-W/2+.5;d=np.hypot(X,Y);nz=(fbm(W,W,7,7,seed,2)-.5)*.34;T=12;pas=6.28318/T
    for q in range(n):
        a=np.arctan2(Y,X)+pas*q/n;u=((a/pas+.5)%1)-.5;l=u*pas*d;t=.56-.30*(X*.55+Y*.75)/R+nz;raio=(np.abs(l)<2.1)&(d<R-3)&(d>6);aro=(np.abs(d-R+7)<3.0)|(np.abs(d-R*.46)<2.0);pa=(np.abs(l)<4.8)&(d>R-11)&(d<R+6);cubo=d<8;m=raio|aro|pa|cubo
        k=t+.10*(l<0)*raio-.10*(l>0)*raio;k=np.where(aro,t+.10*(d<R-7)-.06,k);jun=aro&(np.abs(((a/pas+.02)%1)-.5)>.47);k=np.where(jun,.12,k);k=np.where(pa,t+.16-.24*(np.abs(l)>3.6)+.12*(d>R+4),k);f=vazio(W,W);f[m]=tinta(np.clip(k,.03,.99),MADR,.12)[m]
        for z,p_ in ((cubo&(d>=4.5),FERRO),(cubo&(d<4.5),COBRE)):f[z]=tinta(np.clip(t+.1,.03,.99),p_,.1)[z]
        z=pa&(np.abs(d-R+3)<1.2)&(np.abs(l)<1.2);f[z,:3]=COBRE[5];cola(o,contorna(f,'120a08')[1:-1,1:-1],q*W,0)
    return o
def comporta(w=58,h=78,aberta=14,seed=5):
    """comporta: moldura de pedra, chapa de ferro meio erguida e o fuso; por baixo dela sai a água"""
    o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);z=np.ones((h,w),bool);b=(xx>=10)&(xx<w-10)&(yy>=16);a=alvenaria(z,seed,PD,(11,15),(12,20),.2,1.6);o[~b]=a[~b];d=b&(yy>=h-aberta);o[d]=tinta(np.clip(.08+.4*(yy-h+aberta)/aberta,.01,.99),pal('07100f 0b1c1c 10302e 1a4a44 2c6e60'),.3)[d]
    c=b&(yy<h-aberta);t=.46-.20*(xx/w)+(ruido(w,h,2.4,20,seed+1)-.5)*.3+(fbm(w,h,16,16,seed+2,2)-.5)*.3;t=np.where((yy.astype(int)%17)<3,t+.18,t);t=np.where((yy.astype(int)%17)==3,t-.24,t);t=np.where(np.abs(xx-w/2)<3,t+.12,t);t=np.where(yy>h-aberta-3,t-.2,t);o[c]=tinta(np.clip(t,.03,.99),FERRO,.14)[c];f=c&(fbm(w,h,10,14,seed+3,3)>.60);o[f]=tinta(np.clip(t+.05,.03,.99),pal('241008 4a2410 7a421c a86830 cc9450'),.2)[f];g=c&((yy.astype(int)%17)==1)&((xx.astype(int)%9)==2);o[g,:3]=FERRO[5]
    return contorna(o,'0a0c0c')
def tabuado(c,x0,x1,seed):
    """a ponte de madeira por cima do canal: quatro lances de tábuas curtas, que crescem para a frente e nunca emendam na mesma linha, vigas nas
       bordas de trás e da frente, cinta de ferro dos lados, pregos, uma ou outra tábua faltando com a água lá embaixo"""
    w=x1-x0;yb=BARRA-3;L=[34,41,48,55];r=random.Random(seed);o=c.terra;X0=x0+MARGEM;cen=w/2.;tot=sum(L);y=0
    for s in (-1,1): # sombra da ponte na pedra dos dois lados
        q=o[yb:yb+tot,(X0-9 if s<0 else X0+w):(X0 if s<0 else X0+w+9),:3];q[:]=(q*.55).astype(np.uint8)
    fora=lambda yy_:int(round(9*(1-yy_/tot)))
    for i,h in enumerate(L):
        x=-r.randrange(0,9);esc=.80+.42*i/3
        while x<w:
            l=int(r.randrange(9,16)*esc);t0=.66+(r.random()-.5)*.24;g=ruido(l+2,h,2.4,20,seed+x*3+i*97);falta=False;d=r.randrange(0,3);e=r.randrange(0,2)
            for j in range(h):
                f_=fora(y+j)
                for k in range(l):
                    X=x+k
                    if not f_<=X<w-f_:continue
                    if falta or j<d and i and r.random()<.0:u=.10+.25*(NZ_[(y+j)%64,(X*2)%2336]-.3);v=pal('050c0e 0a1c20 103236 1c5450')[max(0,min(3,int(u*6)))]
                    else:
                        t_=t0+(g[j,k]-.5)*.34+.10*(k==0)-.26*(k>=l-1)+.16*(j<1)-.30*(j>=h-2)-.05*(3-i)*.6;t_=t_-.12 if j==h-3 else t_;v=MADR[max(0,min(6,int(t_*7)))]
                    o[yb+y+j,X0+X]=[*v,255]
            if not falta:
                for j in (4,h-7):
                    X=x+l//2
                    if fora(y+j)+3<X<w-fora(y+j)-3:o[yb+y+j:yb+y+j+2,X0+X:X0+X+2,:3]=MADR[1];o[yb+y+j,X0+X,:3]=FERRO[4]
            x+=l
        y+=h
    for j in range(tot): # cintas de ferro dos lados, acompanhando a perspectiva
        f_=fora(j)
        for k in range(6):
            t_=.62-.11*k+(NZ_[j%64,k*7]-.5)*.3
            for X,m in ((X0+f_+k-1,0),(X0+w-f_-6+k,0)):o[yb+j,X]=[*FERRO[max(0,min(5,int(t_*6)))],255]
        if j%23==11:
            for X in (X0+f_+1,X0+w-f_-4):o[yb+j:yb+j+2,X:X+2,:3]=COBRE[5]
    v=o[yb+tot:yb+tot+11,X0:X0+w];H,W=v.shape[:2];yy=np.arange(H)[:,None];t_=.50-.045*yy+(ruido(W,H,30,2.4,seed+5)-.5)*.4+.22*(yy<1);v[:]=tinta(np.clip(np.broadcast_to(t_,(H,W)),.02,.99),MADR,.12) # viga da frente: a ponte tem grossura
    v=o[yb+tot+11:yb+tot+24,X0:X0+w,:3];v[:]=(v*.35).astype(np.uint8)
def poca_slime(c,x,y,rx,ry,p,seed):
    """poça de slime acesa: fundo escuro, borda grossa e um clarão que respira"""
    w=rx*2+22;h=ry*2+14;yy,xx=np.mgrid[0:h,0:w].astype(float);m=quebra(((xx-w/2)/rx)**2+((yy-h/2)/ry)**2<1,seed,5,13);r=random.Random(seed)
    for k in range(5):a=r.random()*6.28;q=1.15+r.random()*.4;R_=r.uniform(2,5);m|=((xx-w/2-math.cos(a)*rx*q)/R_)**2+((yy-h/2-math.sin(a)*ry*q)/(R_*.55))**2<1
    X=x-w//2;Y=y-h//2;s=c.terra[Y+BARRA:Y+BARRA+h,X+MARGEM:X+MARGEM+w];b=nd.binary_dilation(m,iterations=2)&~m;s[b,:3]=(s[b,:3]*.5).astype(np.uint8);H=['%02x%02x%02x'%tuple(q) for q in p];A=Rio.da_mascara(m,X,Y,seed);A.mapa(vazio(LARG,HOR+28),0,dict(p=[H[0],H[1],H[2],H[2],H[3],H[3],H[4],H[5]],e=[H[6],H[5]],v=[2,4],b=H[6],k=.8),tons=8,fundo=2.0,raso=2.6,rasura=3,longe=.4,beira_forte=.9,agita=.7);co='#'+H[4];c.SL.append((A.p,[x,y,int(rx*1.7),co,.46],[x,y-6,int(ry*2.2+16),co]));c.luz(x,y,rx*2.4,H[4],.62,.5);c.BO+=[[x+k*rx*.4,y-1,16+k*3,1.5,'#'+H[5],3,7+k,1] for k in (-1,0.2,1.1)]
def parede2(m,seed):
    """rocha morena da galeria velha com remendos de tijolo"""
    H,W=m.shape;a=rocha(m,seed,ROX,20,.95,contorno=False,volume=.4,desce=.2,mist=.5);b=parede(m,seed+5);x=np.arange(W)[None];f=(fbm(W,H,130,80,seed+7,3)>.50);d=nd.distance_transform_edt(~f);o=a.copy();o[f&m]=b[f&m];z=m&(d>0)&(d<4);o[z,:3]=(o[z,:3]*.55).astype(np.uint8);z=m&(fbm(W,H,26,20,seed+9,3)>.64);v=tinta(.2+.6*ruido(W,H,3,3,seed+11),MUSGO[:6],.3);o[z,:3]=(o[z,:3]*.5+v[z,:3]*.5).astype(np.uint8);return o
def esgoto2():
    c=Gal('esgoto2','040b12','04070b',(.27,.41,.52));c.SL=[];c.BO=[];c.vaos=[368,1008,1680];fundo_comum(c,41);chao_(c,2141,.56,.17,((96,82,40,8),(420,150,50,9),(620,88,34,6),(964,150,44,8),(1010,58,40,6),(1300,104,60,11),(1410,152,38,7),(1690,74,44,8),(1716,150,48,9),(2040,140,44,9)),2.05);ralos(c,((560,126),(1130,100)))
    mo=[(368,88,-46),(1008,88,-46),(1680,88,-46)];rio=canal(c,2521,[(-144,-38),(500,-39),(690,-42),(1100,-39),(1345,-34),(1600,-39),(2192,-38)],[(-144,-7),(500,-6),(690,-3),(1100,-7),(1345,-1),(1600,-7),(2192,-7)],mo,((770,-20,8,2.6),(600,-16,7,2.4),(1236,-16,9,3),(1462,-14,8,3),(1880,-22,8,2.6)))
    tabuado(c,1240,1452,2527);m=pe_na_agua(c,np.ones((ALT,LARG),bool))
    for i,x in enumerate(c.vaos):m=rombo(m,x,104,2531+i*5)
    p=parede2(m,2541);trinca(p,2543,ROX,40)
    for x,w in ((-60,20),(100,20),(500,20),(888,20),(1130,20),(1812,20),(2010,20)):a=pilar_(230,w,2551+x);b=vazio(LARG,ALT);base(b,a,x+MARGEM,HOR-34);projeta(p,b[...,3]>0,6,6,.5,5);cola(p,b,0,0)
    P=lambda L:[(x+MARGEM,y+HOR) for x,y in L]
    cano(p,P([(-150,-94),(230,-94),(230,-66)]),7,2561);cano(p,P([(888,-90),(746,-90),(746,-104)]),7,2563);cano(p,P([(1540,-150),(1540,-86),(1586,-86)]),6,2565);cano(p,P([(1790,-96),(2200,-96)]),7,2567)
    bocal(c,p,20,30,-68,-96,-52,2571);bocal(c,p,170,26,-70,-92,-52,2573,cheia=0)
    # marco: as comportas, dos dois lados da roda e no fim
    for x,ab in ((560,16),(836,12),(1900,18)):
        a=comporta(aberta=ab,seed=x);b=vazio(LARG,ALT);base(b,a,x+MARGEM,HOR-34);projeta(p,b[...,3]>0,6,6,.45,5);cola(p,b,0,0);w=34;y1=int(rio.yt[x-rio.xa])+8;q=queda(w,ab+10,x,ESP_,8,topo=2,larga=1.2,fios=(2.4,18),espuma=.9);c.quedas.append((q,8,x,y1+6,12,x%7));rio.queda(x,w+6,y1,.8);c.luz(x,-40,70,'4ad8b0',.45);c.vapor.append([x,-24,22,6,'#a8dcc0',4,8,3])
    # marco: a cabeça de pedra que despeja o rio
    k=cresce(E_('cabeca',1.7),1.12,7,13,.03,None);b=vazio(LARG,ALT);base(b,k,1345+MARGEM,HOR-30);projeta(p,b[...,3]>0,8,8,.4,7);cola(p,b,0,0);yy,xx=np.mgrid[0:ALT,0:LARG].astype(float);z=(np.abs(xx-MARGEM-1345)<19)&(yy>HOR-62)&(yy<HOR-28);p[z&(luma(p)<70),:3]=pal('081416')[0];hera(p,2595,MUSGO,.44,(4,30),onde=(np.abs(xx-MARGEM-1345)>60)&(np.abs(xx-MARGEM-1345)<96)&(yy<HOR-100))
    q=queda(31,52,2597,ESP_,8,topo=3,larga=1.35,fios=(2.6,28),espuma=1.2);c.quedas.append((q,8,1345,-6,12));rio.queda(1345,52,-14,1.0);c.vapor+=[[1345+d_,-12,34,9,'#b8ecd0',5,9+abs(d_)%3,4] for d_ in (-30,-8,14,34)];c.luz(1345,-34,150,'5ae8c0',.75);c.luz(1345,20,170,'5ae8c0',.35,.45)
    hera(p,2601,MUSGO,.62,(4,30),onde=(yy<HOR-64)&(ruido(LARG,ALT,60,40,2603)>.55));c.fundos.append(('muro',p,-MARGEM,-HOR))
    # poças de slime
    for x,y,rx,ry,pl,sd in ((236,128,40,9,SL_V,3),(520,58,34,7,SL_A,5),(700,126,58,12,SL_V,7),(880,72,30,7,SL_V,9),(1160,136,44,10,SL_A,11),(1520,68,36,8,SL_V,13),(1540,140,40,9,SL_A,15),(1846,118,54,12,SL_V,17),(1980,64,34,8,SL_A,19)):poca_slime(c,x,y,rx,ry,pl,sd)
    yb,cr=nossa_margem(c,[rio],2611,None,rampa=46,relevo=.5,limiar=-12);meio_fio(c,yb,2613,onde=lambda x:not 1236<x<1456)
    ba=lambda L:balaustre_(c,c.PC,L);ba([-20,34,88,140,196,250]);ba([484,536,588]);ba([800,852,902]);ba([1120,1172,1224]);ba([1240,1292,1345,1398,1452]);ba([1500,1552]);ba([1800,1854,1908,1962,2010])
    B=lambda k,x,dy,v=0,f=1.55:c.poe(vira(E_(k,f)) if v else E_(k,f),x,dy)
    for x,dy in ((150,14),(900,16),(1124,14),(1560,15)):B('barril',x,dy,x%2)
    for x,dy in ((174,16),(1534,18),(1790,14)):B('caixa',x,dy,x%3==0)
    c.poe(escuro(peca('dead_Bones_shadow1_7'),.7),640,13);c.poe(escuro(peca('dead_Bones_shadow1_3'),.7),1930,14);lascas_do_rombo(c,c.vaos,2621);c.fecha()
    # a roda: gira no meio do canal, com o eixo apoiado numa estaca e a calha que a empurra
    def roda():
        R_=roda_dagua();n=8;W=R_.shape[1]//n;H=78+0;a=np.concatenate([ilumina(R_[:H,q*W:(q+1)*W],campo(W,H,c.fontes,c.amb,690-W//2,-108),tinge=.05,teto=1.5) for q in range(n)],1);b=recorta(a) if 0 else a
        c.quadros([(b,n,690,-108+H,9)]);e=vazio(26,60);tubo(e,[(13,62,5),(13,34,4.4),(13,6,4)],MADR,5);e[2:12,5:21][e[2:12,5:21,3]==0]=[*FERRO[2],255];e=contorna(e,'120a08');e=indexa(c.banha(e,677,-62),24);c.fixo('eixo',e,676,-64)
        c.quadros([(linha_dagua(112,81,falha=.2),2,690,-29,2.6),(linha_dagua(92,87,falha=.4),2,690,-25,1.9,1)]);cq=queda(13,20,2701,ESP_,8,topo=3,larga=1.3,fios=(2,16),espuma=.8);c.quadros([(cq,8,742,-82,12)])
    c.antes.append(roda);rio.queda(690,86,-28,.55);c.luz(690,-56,118,'ffdca8',.95,1.0);c.luz(690,40,150,RUA,.34,.5)
    for x,y in ((100,-66),(500,-66),(888,-66),(1130,-66),(1812,-66)):tocha_(c,x,y,.95)
    desmoronado(c,1,2631);passagem_g(c,-1);c.acaba(72,44,teto=1.5);c.camada('feixe',feixes(2641,[(700,-262,40,.02,300),(662,-262,18,.02,290)],RUA),1,-HOR,0,.14,.5)
    for A,l1,l2 in c.SL:c.mapas.append(A);c.op('a',len(c.mapas)-1);c.LZ+=[l1,l2]
    V=valvula();c.quadros([(V,6,560,-88,3),(V,6,836,-88,3,2),(V,6,1900,-88,3,4),(V,6,190,-76,2)]);
    for x in (560,836,1900):c.LZ.append([x,-104,26,'#4ae0b0'])
    c.LZ+=[[1345-21,-90,15,'#ff8a30'],[1345+21,-90,15,'#ff8a30'],[1345,-112,20,'#ffb850']];c.op('v',c.BO);fim_de_cena(c,81);r=random.Random(7)
    c.op('g',[[x,-88,int(rio.yt[x-rio.xa])+r.randrange(10,28)] for x in (60,200,620,780,930,1180,1500,1840,2060)]+[[x,-112,r.randrange(20,150)] for x in range(80,2000,143)],'#a8ecc8',frente=True)
    c.solta('vagalume',16,[['98dc30','f0ffb0'],['50c4e8','e0fdff']],-60,150);c.solta('poeira',12,['c8f662','92e8f8'],-104,130);c.op('e','olhos',11,'#c8f662',170,-62,3.2);c.op('e','bando',19,-90,'#050a0a',11)
    c.sons=[['queda',1345,340,.9],['queda',690,260,.5],['rio',560,240,.45],['rio',860,200,.4],['rio',60,300,.45],['rio',1900,300,.5],['fogo',100,110,.3],['fogo',1130,110,.3]];return c
if __name__=='__main__':roda_vivo('esgoto',[esgoto1,esgoto2],'Arte dos dois trechos das Galerias do Esgoto: tijolo, canos, canal e luz desenhados aqui; a cabeça de pedra, barris e caixotes são do mapa antigo.')
