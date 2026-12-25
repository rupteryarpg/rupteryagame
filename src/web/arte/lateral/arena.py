# Arena Entre Mundos (quest do nível 35, 24/12/2026): um coliseu costurado com pedaços de muitas arenas. Quem perde fica.
# 1: o corredor dos portais, por onde chega gente de todo mundo. 2: o pátio dos vencidos, com as estátuas de quem um dia ganhou. 3: a areia do campeão.
from mundos import *
import gvg as GV,atrio as AT
from muralhas import pose,KIT,PAC,ADI,ARC,CLE,MON
AR_=pal('4a2418 6c3a26 8a5238 a66c48 be885a d2a470 e4c08c f4dcae')        # areia vermelha
TR=pal('241418 402830 5e4044 7e5c58 a07c6c c0a084 dcc4a0 f4e6c4')          # a pedra do coliseu
BZ=pal('1c100c 3e2012 6a3a1a 985c26 c4883a e4b85c f8e498 fffbd8')          # bronze das estátuas
AÇO=pal('10121a 262c3a 444e60 6a7888 98a8b4 c8d4d8 f4faf8')
PN=pal('1c0810 401018 6c1c24 9c2e30 c84c40 ec8468')                        # pano
VAZ=pal('140a20 2c1840 4c2c68 7848a0 b080dc e4c8ff')                       # a luz da emenda
CEU=firmamento('1c0c20 3c162c 6c2832 a0443a cc6e42 eca858 fcdc90',5,.95,.05,1024,292)
NUV=pal('5c2434 943c3c c86848 f0a45c fcdc98')
def porta_do_mundo(k,seed,meia=44,alto=100,p=TR,escuro_=0):
    """arco de pedra que dá para outro mundo: aduelas gastas, a grade de ferro baixada e, atrás dela, o céu e o chão de lá"""
    e=15;W=int(meia*2+e*2+16);H=alto+e+8;o=vazio(W,H);yy,xx=grade(W,H);c=W/2-.5;ym=e+meia+2;X=np.abs(xx-c);d=np.where(yy<ym,np.hypot(xx-c,yy-ym),X);vao=(d<meia);r=np.random.RandomState(seed)
    anel_=(d>=meia)&(d<meia+e);an=np.where(yy<ym,np.floor((np.arctan2(ym-yy,xx-c)/math.pi)*11),20+np.floor((yy-ym)/13)+40*(xx>c)).astype(int);tn=r.rand(120)[an%120];t=.58+(tn-.5)*.34-.015*(xx-c)*.22-.008*(yy-H/2)+(fbm(W,H,7,6,seed,3)-.5)*.4-.02*(d-meia);f=np.where(yy<ym,((np.arctan2(ym-yy,xx-c)/math.pi)*11)%1,((yy-ym)/13)%1);t=np.where((f<.07)|(f>.95),t-.32,t);o[anel_]=tinta(np.clip(t,.04,.97),p,.1)[anel_]
    for q in (-1,1):z=(np.abs(xx-c-q*(meia+e*.5))<e*.72)&(yy>=ym-4)&(yy<ym+3);o[z]=tinta(np.clip(.80-.08*(yy-ym+4)-.01*q*(xx-c),.05,.98),p,.1)[z];z=(np.abs(xx-c-q*(meia+e*.5))<e*.78)&(yy>=H-10);o[z]=tinta(np.clip(.72-.05*(yy-H+10)-.01*(xx-c),.05,.98),p,.1)[z]
    M=MUNDOS[k];w2=int(meia*2+4);cu=firmamento(M[0],seed,.9,.05,256,alto+10)[:,:w2+8];q=vazio(w2,alto);q[:]=cu[-alto:,4:4+w2];v=vista(k,240,130,seed+200);v=v[:,(240-w2)//2:(240-w2)//2+w2];cola(q,v,0,alto-v.shape[0]-22);ch=pal(M[2]);y2=np.arange(alto)[:,None]+0*q[...,0].astype(int);z=y2>=alto-22;n=(fbm(w2,alto,14,6,seed+3,3)-.5)*.5;q[z]=tinta(np.clip(.52+n+(y2-alto+22)*.004,.05,.95),ch,.1)[z]
    x0=int(c-w2/2)+1;S=vazio(W,H);cola(S,q,x0,H-alto);o[vao]=S[vao];s=nd.distance_transform_edt(np.pad(vao,((1,0),(1,1)),mode='constant'))[1:,1:-1]
    o[vao,:3]=(o[vao,:3]*.72).astype(np.uint8);z=vao&(s<7);o[z,:3]=(o[z,:3]*.55).astype(np.uint8);z=vao&(s>=7)&(s<13);o[z,:3]=(o[z,:3]*.80).astype(np.uint8)              # a sombra do arco: o vão é fundo
    n=max(5,int(meia*2/13));L=[c-meia+(i+.5)*meia*2/n for i in range(n)]                          # a grade de ferro baixada, com ponta em cima do chão
    for y in range(int(ym-meia*.45),H-14,26):z=vao&(np.abs(yy-y)<2.2);o[z]=tinta(np.clip(.52-.18*(yy-y),.05,.9),AÇO,.0)[z];z=vao&(yy>=y+3)&(yy<y+4);o[z,:3]=AÇO[0]
    for x in L:
        z=vao&(np.abs(xx-x)<2.1-1.6*np.clip((yy-(H-9))/7,0,1))&(yy<H-2);o[z]=tinta(np.clip(.60-.20*(xx-x),.05,.95),AÇO,.0)[z];z=vao&(xx>=x+2.6)&(xx<x+3.6)&(yy<H-6);o[z,:3]=(o[z,:3]*.5).astype(np.uint8)
        for y in range(int(ym-meia*.45),H-14,26):z=vao&(np.hypot(xx-x,yy-y)<2.6);o[z]=tinta(np.clip(.78-.13*(xx-x+yy-y),.05,.97),BZ,.0)[z]
    kx=(X<8)&(yy<e+4);o[kx]=tinta(np.clip(.8-.03*(xx-c)-.03*yy,.1,.98),BZ,.1)[kx];o[...,3]=np.where(vao|anel_|(o[...,3]>0),255,0);return contorna(o,'180c14')
def campeao(k,arq,an,q,seed,nome=0,v=0,racha=2,f=1.):
    """estátua de bronze de quem já ganhou, no pedestal com a coroa de louros gravada"""
    for t in (an,'run','move','idle'):
        try:a=pose(k,arq,t,q,v);break
        except KeyError:pass
    a=petrifica(a,BZ,seed,racha,None,0,.06);b=pedestal(max(38,min(72,int(a.shape[1]*.62))),26,seed,TR,BZ[2:]);return crava(a,b,3)
def grade_(w,h,seed,n=6):
    """jaula de ferro encostada, com a porta aberta"""
    o=vazio(w,h);yy,xx=grade(w,h);z=(yy>5)&(yy<h-6);o[z&(np.abs(yy-h/2)>0)]=0
    f=(yy>=6)&(yy<h-6)&(xx>3)&(xx<w-3);o[f]=tinta(np.clip(.14+.10*(yy/h),.03,.4),pal('0e080c 1c1016 2c1a20 402830'),.2)[f]
    for i in range(n+1):x=4+i*(w-9)/n;z=(np.abs(xx-x)<1.7)&(yy>3)&(yy<h-3);o[z]=tinta(np.clip(.66-.2*(xx-x),.05,.95),AÇO,.0)[z]
    for y in (3,h*.40,h-7):z=(np.abs(yy-y)<2.6)&(xx>1)&(xx<w-2);o[z]=tinta(np.clip(.74-.14*(yy-y)-.10*(((xx+3)%((w-9)/n))<1.4),.05,.95),AÇO,.1)[z]
    return recorta(contorna(o,'100a10'))
def lamina(h,seed,p=AÇO,inc=0):
    """espada de gigante cravada na areia: fio aceso, sulco no meio e o cabo de bronze"""
    W=int(h*.44);b=Barro(W,h+6);c=W/2;l=h*.075;b.chapa(forma(W,h+6,[(c-l,h*.26),(c+l,h*.26),(c+l*1.05,h+6),(c-l*1.05,h+6)],seed,.8,14),esp=6,chanfro=l*.9,pot=1.);b.tubo([(c,h*.26,3.4),(c,h*.06,3.)],z=2,k=1,mat=1,anel=(4,1.4));b.bola(c,h*.035+2,5.4,5.4,rz=6,z=2,mat=1);b.tubo([(c-h*.17,h*.235,2.6),(c,h*.262,4.2),(c+h*.17,h*.235,2.6)],z=3,k=1,mat=1)
    a=b.pinta([p,BZ],seed,amb=.2,dif=.76,mancha=.10,limpo=4,pont=0);yy,xx=grade(W,h+6);z=(np.abs(xx-c)<1.2)&(yy>h*.32)&(a[...,3]>0);a[z,:3]=p[2]
    a=contorna(a,'100a10')
    if inc:a=nd.rotate(a,inc,order=0,reshape=True);a[...,3]=np.where(a[...,3]>127,255,0);a=recorta(a);a=a[:int(a.shape[0]*.90)]
    return recorta(a)
def muro(w,h,seed,falha=.0):
    """o muro do pódio: blocos avermelhados, cornija clara e argolas de bronze"""
    m=silhueta(w,h,lambda u:1. if not falha else .72+.28*math.sin(u*7+seed)**2,seed,2,30);a=alvenaria(m,seed,TR,(11,16),(22,44),.16,2.2,0,.02);yy,xx=grade(w,h);z=m&(yy<6)&(a[...,3]>0)
    if not falha:a[z]=tinta(np.clip(.84-.07*yy+(ruido(w,h,9,4,seed)-.5)*.3,.05,.98),TR,.1)[z];z=m&(yy>=6)&(yy<9);a[z,:3]=(a[z,:3]*.55).astype(np.uint8)
    return contorna(a,'180c14')
def plateia_de_sombras(seed,cor_,f,w=1536):
    """arquibancada cheia de gente que não está mais aqui: vultos num tom só"""
    a,V=GV.plateia(w,64,[12+j*13.5 for j in range(4)],13,seed,823,(lambda x:5.*np.clip((x-823)/(w/2),-1,1)**2),GV.AR,.0,196,.22,.0);return indexa(nevoa(troca(a,pal('2a1424 48202c 6c3434 8c4c3e ac6a4c c88c60'),.05,.98),cor_,f),12)
def bandeira_(seed,p=PN,h=70):return GV.bandeirao(38,24,h,seed,p,8)
# ---------- montagem (segunda mão, 25/12/2026): o pátio de areia do Átrio, no meio de um coliseu gasto ----------
LJ=pal('4a3230 6c4c44 8c685a a88470 c09e84 d2b698 e4ccac f4e4c8')            # lajota do coliseu
AS=pal('5a3626 7a4c32 9a6642 b47e52 c89464 d8aa7a e6c294 f4dcb4')            # areia pisada
CS=pal('4c3a22 6c5228 8c6e34 aa8c44 c8ae60 e0cc88')                          # capim seco
OL=pal('1c2420 2e3a2a 465234 606a3e 7e864c a2a462 c4c284')                   # oliveira e hera
PRO=pal('0e0a10 1a1218 2a1c20 40292a 5c3c34')                                # primeiro plano
def ferrugem(w,h,seed,n=6):return desgasta(luz_(grade_(w,h,seed,n),(.80,.68,.60),(8,2,0),.9),seed+9,.60,3)
def velha(a,seed,q=.62,f=.34,tr=4):return desgasta(a,seed,f,tr,OL,q)
def osso_(k):return tom(recorta(peca(('dead_Bones_shadow1_2','dead_Bones_shadow1_5','curse_Bones_shadow1_10')[k%3])),(.96,.88,.78),'3a2420',.2)
def flecha(seed):
    o=vazio(26,9);r=random.Random(seed);y=4;[o.__setitem__((int(y+(x-13)*.12*r.choice((1,1))),x),[*pal('8a6034')[0],255]) for x in range(4,22)]
    for d in (-1,0,1):o[y+d,22:25]=[*AÇO[5],255]
    for x in (3,5):o[y-2:y+2,x]=[*PN[3],255]
    return recorta(contorna(o,'2a1a18'))
def lanca_caida(seed):return recorta(PC.deita(recorta(lamina(40,seed)),(76,-68,84)[seed%3]))
def destroços(seed):
    """o que a luta deixou na areia: flecha, espada, elmo, osso, lasca de escudo"""
    L=[flecha(seed),flecha(seed+1),flecha(seed+2),lanca_caida(seed),recorta(elmo(seed,.66))[:-3],deitada(AT.escudo(11,AT.CAR,seed,2),seed),deitada(AT.escudo(11,AT.AZ_,seed+2,1),seed+3),osso_(0),osso_(1),osso_(2)];return L+cacos(seed+5,TR,6,(10,18))+[recorta(pedregulho(w,h,seed+w,TR,None,7,3.)) for w,h in ((13,7),(17,8),(10,6))]
def areia_de(c,seed,abre=(),falta=.04,mistura=.36,meia=54,centro=90):
    """areia no meio e lajota velha nas beiras, com capim onde ninguém pisa e o rastro de quem lutou"""
    c.terra,T=pavimento(LARG,CHAO+BARRA,seed,LJ,AS,centro=centro+BARRA,meia=meia,solta=24,falta=falta,abre=(),fora=1,lasca=.24)
    AT.riscos_de_areia(c.terra,T,seed+3);H=CHAO+BARRA;yy,xx=grade(LARG,H);r=random.Random(seed+5)
    M=np.zeros((H,LARG),bool)
    for _ in range(9):X=r.randrange(0,LARG);Y=r.randrange(26,150)+BARRA;a=r.uniform(60,150);b=r.uniform(12,26);M|=((xx-X)/a)**2+((yy-Y)/b)**2+(fbm(LARG,H,34,14,seed+7,3)-.5)*1.7<1
    z=M&~T;c.terra[z,:3]=(c.terra[z,:3]*np.array([.86,.80,.80])).astype(np.uint8)                        # areia molhada e mais escura
    m=T&(fbm(LARG,H,60,18,seed+61,3)>1-mistura);m=nd.median_filter(m,5);q=relva(LARG,H,CS,seed+63,.4);c.terra[m,:3]=CS[np.clip(q,0,len(CS)-1)][m];franja(c.terra,~m,CS,seed+65,(2,6),.45);return T
def fundo_de_coliseu(c,seed,AR,s,nuv,f,L=lambda a:a,vivos=1):
    """a serra, o aqueduto, o anel de fora em ruína, a arquibancada vazia e o muro de trás com ciprestes"""
    c.camada('ceu',s,.02,-292);c.camada('altas',nuv[0],.05,-256,3.0);c.camada('nuvens',nuv[1],.08,-150,2.2)
    c.camada('serra',L(rochedos(1024,90,seed+23,[(70,250,.62,.2),(260,190,.90,0),(440,240,.56,.6),(620,210,.80,.1),(810,250,.60,.8),(970,190,.92,.3)],p=pal('5a3a44 74505a 8c6664 a68070 bc9a7e d0b490 e2cca4 f0e0bc'),cor_=AR,f=.46,df=.10)),.11,-96)
    q,_=aqueduto(620,84,seed+3,TR,58,14);o=vazio(1024,100);base(o,q,330,100);base(o,nevoa(vira(aqueduto(260,60,seed+5,TR,46,12)[0]),AR,.2),860,100);c.camada('aqueduto',L(indexa(nevoa(o,AR,f[0]),12)),.17,-92);c.nevoa(.20,-56,46,AR,.34,-5,seed+39)
    c.camada('anel',L(indexa(nevoa(troca(GV.anel_de_arcos(1024,104,seed+7,GV.AR,.0),TR,.10,.98),AR,f[1]),16)),.27,-104);c.nevoa(.34,-44,40,AR,.24,7,seed+41)
    a,V=GV.plateia(1408,58,[8+j*11.5 for j in range(4)],11,seed+9,700,(lambda x:9.*np.cos(x/1408*2*math.pi)),GV.AR,.0,150,.80,.0);m=troca(a,TR,.12,.92);yy,xx=grade(1408,58);m[(fbm(1408,58,120,60,seed+11,3,True)>.60)&(yy<34)]=0
    for x,k in ((180,'coluna_alta'),(214,'coluna'),(690,'coluna_alta'),(1010,'coluna'),(1046,'coluna_alta')):base(m,troca(PC.fuste(.62,x%7,k,quebrada=(0,14)[x%2]),TR,.1,.95),x,58)
    c.camada('arquibancada',L(indexa(nevoa(m,AR,f[2]),18)),.46,-62);g=c.grupo(.46,1408)
    for x,k in ((60,'cipreste'),(96,'cipreste_medio'),(420,'cipreste'),(560,'oliveira'),(880,'cipreste_medio'),(910,'cipreste'),(1200,'oliveira2'),(1330,'cipreste')):a=L(indexa(nevoa(troca(R(k),OL,.05,.95),AR,f[2]+.04),12));g.poe(a,x,12,raiz(a,2.2,3,9,.6 if 'oli' in k else .9,0))
    c.nevoa(.6,-38,38,AR,.24,-5,seed+45)
def R(k):return PC.R(k)
def pavilhao(c,L,k=.9):
    """estandartes presos no alto do muro, batendo no vento. L=[(x, y, altura, paleta, signo)]"""
    for i,(x,y,h,p,s) in enumerate(L):AT.bandeira(c,x,y,h,61+i*2,p,s)
def saida_da_arena(c,x,seed,lado):
    """a passagem: dois postes de lanças com elmos em cima e um escudo tombado"""
    v=lambda a:a if lado>0 else vira(a);c.em(v(velha(PC.fuste(.62,seed,quebrada=18),seed,.5)),x,14);c.em(v(AT.lancas(4,seed)),x+lado*36,17);c.em(AT.escudo(11,(AT.CAR,AT.AZ_)[seed%2],seed,2),x+lado*16,22);c.moita(x+lado*58,20,seed+3,p=OL,r=10);c.moita(x-lado*16,20,seed+5,p=OL,r=8)
def arena1():
    LZ=lambda a:luz_(a,(1.02,.98,.92),(6,2,0),.96,1.);c=Sitio('arena1','dcae74','3a241e',sx=-.62,sy=.28,k=(.70,.62,.68),luz=LZ);AR='ecc490'
    s=ceu(1024,300,'4a7090 6a8c9c 92a49c b8b498 d8c08e eccc8c f8dc9c fcecbc',5,.07,.12,1.7);N1=pal('a07c78 c8a084 e8c89c f8e4bc fff6dc');fundo_de_coliseu(c,1201,AR,s,(soltas(1024,120,7,ar(N1,'c0b49c',.3),5),bancos(1024,100,9,N1,5,(180,320),(44,86))),(.56,.40,.24))
    T=areia_de(c,411);yb,cr=margem_de(c,1111,TR,[(-70,70,-15),(180,60,-11),(500,90,-20),(820,60,-13),(1160,90,-19),(1500,60,-14),(1880,100,-19),(2140,60,-13)],OL,'3a241e',luz='fff0c0')
    espalha(c,T,destroços(31),33,34,dentro=False,k=.74);espalha(c,T,cacos(37,TR,6)+[osso_(3)],35,16,k=.74)
    E=c.em;saida_da_arena(c,20,3,-1)
    for i,(x,k,m_,al,dy) in enumerate(((300,'gelo',38,92,9),(650,'selva',48,112,12),(980,'alem',36,84,7),(1310,'brasa',44,104,12),(1690,'templo',42,98,10))):
        w=(150,220,140,190,210)[i];pa=(pal('26303c 3c4c5c 566c7c 7490a0 98b4bc bcd2d2 dce8e2 f4faf2'),TR,pal('201a30 342c4a 4e4468 6c6288 8e84a8 b0a8c4 d2cce0 f0ecf6'),pal('1e1214 34201e 52332c 74493a 966650 b88a6c d8b490 f2dcb8'),pal('4a3c30 6a5a46 8c7a60 ac9a7c c6b698 dccfb4 ece4d0 faf6ea'))[i]
        E(velha(PC.muro(w,(58,76,50,70,64)[i],31+i,p=pa[1:],capa=pa[1:],topo=(lambda u:.35+.65*min(1,u*2.4),lambda u:1-.35*abs(math.sin(u*5)),lambda u:.5+.5*(u<.7),lambda u:1-.6*max(0,u-.6)*2.4,lambda u:.55+.45*abs(math.sin(u*4)))[i],verde=OL),51+i,.70),x,dy-6);E(velha(porta_do_mundo(k,41+i,m_,al,pa),61+i,.52),x,dy+4);M=MUNDOS[k][0].split();c.LZ+=[[x,-36,80,'#'+M[3]],[x,26,76,'#'+M[3],.30]]
        for j,(dx,q) in enumerate(((-m_-18,1),(m_+22,2),(m_+4,3))[:2+i%2]):E(recorta(PC.bloco(20+q*4,12+q*2,71+i*5+j,pa[:7],(-12,8,18)[j])),x+dx,dy+10+j*4)
    E(AT.lancas(5,3),462,20);E(AT.escudo(12,AT.CAR,5,2),500,23);E(AT.boneco(3),820,18);E(AT.escudo(11,AT.AZ_,6,1),846,24);E(velha(lamina(66,3,inc=9),5,.7),1100,18);E(AT.alvo(15,5),1160,17);E(ferrugem(66,52,61),1500,16);E(recorta(C.barril(5)),1546,20);E(AT.boneco(7)[:, ::-1],1430,20);E(AT.lancas(4,9),1884,16);E(velha(petrifica(pose('viking',KIT,'idle',2,1),BZ,9,5,None,0,.06),7,.7),1940,13)
    pavilhao(c,((560,-64,44,AT.CAR,2),(746,-56,38,AT.AZ_,1),(1234,-58,42,AT.CAR,1),(1380,-32,32,AT.CAR,2),(1600,-30,30,AT.AZ_,2),(1782,-48,36,AT.CAR,1)))
    c.oliveira('oliveira',156,10);c.cipreste('cipreste_medio',900,2)
    for x,dy,k in ((96,18,3),(240,18,5),(412,16,7),(560,22,9),(740,24,11),(1050,14,13),(1240,20,15),(1380,24,17),(1600,18,19),(1790,18,21),(1840,12,23),(1990,16,25)):c.moita(x,dy,k,p=OL,r=8+k%5)
    saida_da_arena(c,2030,4,1);assenta_tudo(c,1190,CS);moldura(c,1151,CS,PRO,('5a3038',.26),('ffe0a0',.14),po=('fff0cc','f0cc94'),folhas=(('6a6a38','b4b066'),('8a6a34','d0ac62')));galhos(c,((260,120,60,1),(600,96,50,-1),(920,110,60,1)),pal('141210 242418 383c24 525632 6c7040 929254'),2171);c.op('e','bando',14,-92,'#7a5a54',7,'a')
    c.sons=[['vento',1024,1500,.5]];return enxuga(c)
def arena2():
    c=Noite('arena2','8a4a5c','140c16',sx=.55,sy=.30,k=(.62,.58,.70),amb=(.86,.76,.84));AR='c0707a';L=lambda a:luz_(a,(.86,.72,.80),(6,0,8),1.)
    s=ceu(1024,300,'2a1e48 40285a 5c3468 7e4270 a45472 cc6e70 ec9474 fcc48c',25,.07,.12,1.7);cola(s,listras(1024,110,26,pal('6a3a68 a85472 e08874'),14,(70,240),(2,6)),0,176);so=sol_nascente(34,pal('f08a6c f8a87c fcc894 ffe2b0 fff4d0'));cola(s,so,300,206)
    N1=pal('4a2a58 7c3e68 b45a70 e88a78 fcc494');fundo_de_coliseu(c,1301,AR,s,(listras(1024,120,27,pal('4a2c5c 7c4068 b05c70'),13,(110,330),(3,9)),bancos(1024,90,29,N1,5,(170,300),(36,74),(.2,-.9))),(.60,.44,.26),L)
    T=areia_de(c,511);yb,cr=margem_de(c,2111,TR,[(-70,70,-15),(240,100,-19),(620,60,-12),(860,90,-20),(1300,60,-13),(1500,90,-20),(1900,90,-18),(2140,60,-13)],OL,'140c16',luz='ffb88c')
    espalha(c,T,destroços(41),43,34,dentro=False,k=.74);espalha(c,T,cacos(47,TR,6)+[osso_(3)],45,16,k=.74)
    # os vencidos: os campeões de bronze em cima dos seus pedestais, cada um numa altura, e o maior deles no meio
    E=c.em;saida_da_arena(c,20,5,-1);W=lambda w,h,sd,f:velha(PC.muro(w,h,sd,p=TR[1:],capa=LJ[1:],topo=f,verde=OL),sd+3,.70);B=lambda a,sd,q=.70:velha(a,sd,q,.40,5)
    E(W(230,62,81,lambda u:.45+.55*min(1,u*2.2)),560,4);E(B(campeao('glad',KIT,'idle',0,83),5),470,15);E(B(campeao('w_minotaur',PAC,'attack',2,85),7),622,17)
    E(W(120,40,83,lambda u:1-.6*u),760,-8);E(W(170,82,87,lambda u:.6+.4*abs(math.sin(u*4))),1030,2);E(W(150,66,89,lambda u:1-.5*max(0,u-.4)*1.6),1210,3);E(B(petrifica(pose('huge',PAC,'idle',2),BZ,89,5,None,0,.06),9,.62),1120,19);E(B(campeao('viking',KIT,'idle',2,91,v=1),11),974,18);E(B(campeao('w_centaur',PAC,'idle',4,93,v=1),13),1268,18)
    E(W(180,56,95,lambda u:.4+.6*(abs(u-.5)*2)),1700,4);E(B(campeao('arch',ARC,'attack',6,97),15),1630,16);E(B(campeao('monk',MON,'guarda',3,99,v=1),17),1780,16);E(recorta(PC.deita(B(campeao('dwarf',PAC,'idle',3,131),19),78)),1870,24)
    E(ferrugem(90,66,101,7),250,16);E(ferrugem(62,48,103,5),330,20);E(velha(lamina(92,5,inc=-14),21,.7),796,16);E(velha(lamina(64,7,inc=20),23,.7),838,20);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),806,96,105,TR,24,(14,26),4);E(ferrugem(80,58,107,6),1430,14);E(recorta(C.barril(9)),1488,20);E(recorta(C.caixote(9)),1514,23);E(velha(lamina(80,9,inc=8),25,.7),1950,12);E(AT.escudo(12,AT.AZ_,17,2),1978,18);E(AT.escudo(13,AT.CAR,9,2),540,22)
    for x,y in ((400,-24),(700,-30),(1376,-26),(1560,-28)):CN.tocha(c,x,y,.9) if 0 else None
    for x in (396,712,906,1362,1566,1712):braseiro(c,x,16,'v',.75,40);c.acende(x,-34,120,'ffa050',.62,.9,50,.8)
    pavilhao(c,((512,-56,44,AT.CAR,1),(1010,-74,46,AT.AZ_,2),(1216,-58,40,AT.CAR,2),(1660,-34,32,AT.AZ_,1)))
    c.cipreste('cipreste_alto',160,8);c.oliveira('oliveira2',1330,0);c.cipreste('cipreste_medio',884,-4)
    for x,dy,k in ((96,18,3),(200,20,5),(300,24,7),(430,20,9),(660,22,11),(746,12,13),(920,20,15),(1066,24,17),(1186,24,19),(1330,14,21),(1580,20,23),(1720,22,25),(1920,16,27),(2000,20,29)):c.moita(x,dy,k,p=OL,r=8+k%5)
    PNt=ar(CS,'6a3a50',.40);saida_da_arena(c,2050,6,1);assenta_tudo(c,2190,PNt,(120,84));moldura(c,2151,PNt,pal('0c0812 1a1020 2c1a30 442642 603a54'),('200c28',.32),('ff9470',.12),po=('ffc8a0','e88a78'),folhas=(('5a3a4a','a06a70'),('6a4a3a','b88a68')),noite=(.72,.56,.72));c.op('l',c.brilho)
    galhos(c,((110,120,64,-1),(360,90,46,1),(880,100,56,-1)),pal('0e0a12 1c1420 30202e 4a3040 624252 88606a'),2271);c.solta('brasa',16,['ffc080','f07838'],-112,150);c.op('e','bando',17,-94,'#1c1020',9);c.sons=[['vento',1024,1500,.5],['fogo',906,200,.3],['fogo',1362,200,.3]];return enxuga(c)
def arena3():
    X=1250;c=Noite('arena3','1c2448','0c0a14',sx=.5,sy=.26,k=(.66,.66,.80),amb=(.50,.54,.78));AR='3a3c6c';L=lambda a:luz_(a,(.50,.54,.86),(2,2,16),.9)
    s=ceu(1024,300,'0a0c24 10122e 191c40 262a58 383a72 504e88 6c669a 8c82a8',35,.05,.12,1.7);r=random.Random(5)
    for _ in range(170):x=r.randrange(1024);y=r.randrange(150,270);q=r.random();s[y,x,:3]=pal('fff4e0' if q>.8 else 'a4a0d4' if q>.4 else '5c5c90')[0]
    fundo_de_coliseu(c,1401,AR,s,(listras(1024,110,37,pal('26285a 3a3a74 58548c'),12,(80,240),(2,6)),nuvens(1024,84,39,pal('20224e 303268 484a84 6e6ca4 a8a0c8'),6)),(.60,.40,.22),L);fg=CN.chamas_longe();c.quadros([(fg,6,x,y,9,x%6) for x,y in ((120,-44),(330,-52),(520,-40),(760,-50),(930,-42))],.27,1024);c.quadros([(fg,6,x,y,10,x%5) for x,y in ((240,-34),(520,-26),(800,-36),(1110,-30),(1300,-34))],.46,1408)
    T=areia_de(c,611,mistura=.30,meia=60);yb,cr=margem_de(c,3111,TR,[(-70,70,-16),(260,110,-19),(650,60,-13),(860,80,-19),(1640,80,-16),(1900,90,-19),(2140,60,-13)],OL,'0c0a14')
    livre=lambda x:not X-240<x<X+240;espalha(c,T,destroços(51),53,26,dentro=False,k=.74,livre=livre);espalha(c,T,cacos(57,TR,6)+[osso_(3)],55,14,k=.74,livre=livre)
    # a areia do campeão: a tribuna no meio do muro partido, as duas espadas de gigante e os braseiros
    E=c.em;saida_da_arena(c,20,7,-1);W=lambda w,h,sd,f:velha(PC.muro(w,h,sd,p=TR[1:],capa=LJ[1:],topo=f,verde=OL),sd+3,.68)
    E(W(210,78,111,lambda u:.35+.65*min(1,u*1.8)),X-190,4);E(W(210,78,113,lambda u:1-.65*max(0,u-.45)*1.8),X+190,4);E(velha(GV.tribuna(),115,.62,.26,6),X,12);E(velha(lamina(150,11,inc=16),117,.7),X-140,17);E(velha(lamina(150,13,inc=-16),119,.7),X+140,17);E(velha(porta_do_mundo('cripta',113,34,82),121,.55),X-236,11);E(velha(porta_do_mundo('alem',115,34,82),123,.55),X+236,11)
    E(W(230,58,117,lambda u:.5+.5*abs(math.sin(u*4))),330,-2);E(velha(GV.portao_do_time(BZ[1:7],119,reta=1),125,.55,.30,7),330,11);E(velha(campeao('mage',ADI,'attack',5,121),127,.72),190,16);E(velha(campeao('w_golem',PAC,'attack',6,123),129,.72),520,18);E(AT.lancas(5,21),440,20);E(ferrugem(84,60,125,6),700,14);E(velha(lamina(88,15,inc=-10),131,.7),806,10);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),822,86,127,TR,18,(14,26),4)
    E(W(190,62,129,lambda u:1-.45*u),1760,0);E(velha(campeao('dwarf',PAC,'idle',3,131),133,.72),1700,16);E(velha(campeao('clerig',CLE,'attack',5,133,v=1),135,.72),1810,17);E(AT.boneco(11),1600,20);E(AT.escudo(13,AT.CAR,9,2),1632,24);E(AT.lancas(4,25),1920,16);E(W(180,96,135,lambda u:.3+.7*u),2110,8)
    for x in (X-98,X+98):braseiro(c,x,20,'v',.95,50);c.acende(x,-36,190,'ff9a48',.66,.9,64,.9)
    for x in (254,406,590,880,1560,1866):braseiro(c,x,16,'v',.7,40);c.acende(x,-34,130,'ffa050',.60,.9,46,.8)
    pavilhao(c,((330,-72,34,AT.AZ_,2),(1740,-52,38,AT.AZ_,1)))
    c.cipreste('cipreste_alto',130,8);c.cipreste('cipreste_medio',900,0);c.oliveira('oliveira',1990,6)
    for x,dy,k in ((86,18,3),(224,22,5),(470,16,7),(620,18,9),(760,16,11),(930,16,13),(980,20,15),(1540,18,17),(1660,24,19),(1850,22,21),(1950,18,23)):c.moita(x,dy,k,p=OL,r=8+k%5)
    PNt=ar(CS,'2a2c60',.62);assenta_tudo(c,3190,PNt,(120,84));moldura(c,3151,PNt,pal('080814 10101e 1c1c34 2c2c50 40406c'),('08081e',.30),('ff9a50',.08),po=('c8c0f0','ffcc98'),folhas=(('3a3a5a','7470a0'),('5a4048','a07870')),noite=(.42,.46,.76));c.op('l',c.brilho)
    galhos(c,((700,100,54,-1),(1000,90,48,1)),pal('08081a 101226 1c203c 2c3056 40446e 5c608c'),2371);c.solta('brasa',22,['ffc080','f07838'],-112,150);c.op('e','estrela',26,-108,'#fff0dc');c.sons=[['vento',1024,1500,.45],['fogo',X,300,.4],['fogo',330,200,.3]];return enxuga(c)
if __name__=='__main__':roda_vivo('arena',[arena1,arena2,arena3],'Arena Entre Mundos (quest do nível 35).')
