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
    anel_=(d>=meia)&(d<meia+e);an=np.where(yy<ym,np.floor((np.arctan2(ym-yy,xx-c)/math.pi)*11),20+np.floor((yy-ym)/13)+40*(xx>c)).astype(int);tn=r.rand(120)[an%120];t=.58+(tn-.5)*.34-.015*(xx-c)*.5-.008*(yy-H/2)+(fbm(W,H,7,6,seed,3)-.5)*.4-.02*(d-meia);f=np.where(yy<ym,((np.arctan2(ym-yy,xx-c)/math.pi)*11)%1,((yy-ym)/13)%1);t=np.where((f<.07)|(f>.95),t-.32,t);o[anel_]=tinta(np.clip(t,.04,.97),p,.1)[anel_]
    for q in (-1,1):z=(np.abs(xx-c-q*(meia+e*.5))<e*.72)&(yy>=ym-4)&(yy<ym+3);o[z]=tinta(np.clip(.80-.08*(yy-ym+4)-.01*q*(xx-c),.05,.98),p,.1)[z];z=(np.abs(xx-c-q*(meia+e*.5))<e*.78)&(yy>=H-10);o[z]=tinta(np.clip(.72-.05*(yy-H+10)-.01*(xx-c),.05,.98),p,.1)[z]
    M=MUNDOS[k];w2=int(meia*2+4);cu=firmamento(M[0],seed,.9,.05,256,alto+10)[:,:w2+8];q=vazio(w2,alto);q[:]=cu[-alto:,4:4+w2];v=vista(k,240,130,seed+200);v=v[:,(240-w2)//2:(240-w2)//2+w2];cola(q,v,0,alto-v.shape[0]-22);ch=pal(M[2]);y2=np.arange(alto)[:,None]+0*q[...,0].astype(int);z=y2>=alto-22;n=(fbm(w2,alto,14,6,seed+3,3)-.5)*.5;q[z]=tinta(np.clip(.52+n+(y2-alto+22)*.004,.05,.95),ch,.1)[z]
    x0=int(c-w2/2)+1;S=vazio(W,H);cola(S,q,x0,H-alto);o[vao]=S[vao];s=nd.distance_transform_edt(np.pad(vao,((1,0),(1,1)),mode='constant'))[1:,1:-1]
    o[vao,:3]=(o[vao,:3]*.72).astype(np.uint8);z=vao&(s<7);o[z,:3]=(o[z,:3]*.55).astype(np.uint8);z=vao&(s>=7)&(s<13);o[z,:3]=(o[z,:3]*.80).astype(np.uint8)              # a sombra do arco: o vão é fundo
    n=max(5,int(meia*2/13));L=[c-meia+(i+.5)*meia*2/n for i in range(n)]                          # a grade de ferro baixada, com ponta em cima do chão
    for y in range(int(ym-meia*.45),H-14,26):z=vao&(np.abs(yy-y)<2.2);o[z]=tinta(np.clip(.52-.18*(yy-y),.05,.9),AÇO,.0)[z];z=vao&(yy>=y+3)&(yy<y+4);o[z,:3]=AÇO[0]
    for x in L:
        z=vao&(np.abs(xx-x)<2.1-1.6*np.clip((yy-(H-9))/7,0,1))&(yy<H-2);o[z]=tinta(np.clip(.60-.20*(xx-x),.05,.95),AÇO,.0)[z];z=vao&(xx>=x+2.6)&(xx<x+3.6)&(yy<H-6);o[z,:3]=(o[z,:3]*.5).astype(np.uint8)
        for y in range(int(ym-meia*.45),H-14,26):z=vao&(np.hypot(xx-x,yy-y)<2.6);o[z]=tinta(np.clip(.78-.13*(xx-x+yy-y),.05,.97),BZ,.0)[z]
    kx=(X<8)&(yy<e+4);o[kx]=tinta(np.clip(.8-.03*(xx-c)-.03*yy,.1,.98),BZ,.1)[kx];o[...,3]=np.where(vao|anel_|(o[...,3]>0),255,0);return contorna(gasta(o,seed+5,(10,26)),'180c14')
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
def cena(chave,seed,elev):
    piso=terra_solta(seed+60,AR_,amb=.52,dif=.44,mancha=.15,onda_=3.4,passo=15,grao=.07,fraco=.46);C2=fbm(LARG,CHAO+BARRA,46,14,seed+66,3)
    p_=piso[...,3]>0;z=p_&(C2>.70)&(calmaria(seed=seed+67,fraco=.3)>.62);z=nd.median_filter(z,5);piso[z,:3]=(piso[z,:3]*np.array([.86,.80,.82])).astype(np.uint8)
    return abre(chave,'1c0c20','1a0c10',CEU,[('*nuvens',corre_nuvem(1024,90,15,NUV,4,(160,320),(26,54),luz=(.6,-.6)),.07,-196,1.4),('*longe',indexa(troca(GV.anel_de_arcos(1024,96,1201,GV.AR,.0),pal('3a1a2a 5c2c34 84463e a8664c c88c60 e4b47c'),.04,.98),12),.18,-150),('n',.24,-46,42,'eca858',.24,-5,39),
        ('*meio',plateia_de_sombras(1241,'a0443a',.22),.36,-76),('n',.44,-30,34,'f0b468',.20,12,47)],piso,AR_,seed,elev,'fcdc98',AR_[3:7])
def comum(c,seed,X=None):beira(c,seed,TR,46,(lambda x:X-130<x<X+130) if X else (lambda x:False),(12,24))
def ar_():return [('poeira',46,['fcdc90','eca858','f4dcae'],-112,150),('brasa',16,['fcdc90','f0a45c','c84c40'],-112,150)]
PT=pal('0c0608 180c10 2a161a 40242a 5c3436 a0604a')
def rod(seed):
    r=random.Random(seed);L=[]
    for k,x in enumerate((130,430,800,1190,1540)):L.append((pedregulho(r.randrange(80,126),r.randrange(26,36),seed+k,PT),x,11))
    for k,x in enumerate((186,848,1586)):L.append((lamina(58,seed+k,PT,(14,-12,18)[k]),x,14))
    return (PT,L)
def arena1():
    c=cena('arena1',21,[(-80,90,-7),(620,150,-6),(1260,150,-6),(2090,80,-7)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,116);r=random.Random(7)
    for i,(x,k) in enumerate(((330,'gelo'),(640,'selva'),(980,'alem'),(1330,'brasa'),(1690,'templo'))):
        w=(200,190,210,200,190)[i];p(muro(w,(72,84,78,70,86)[i],31+i,1),x,6);p(porta_do_mundo(k,41+i,(42,46,40,46,43)[i],(98,106,92,104,100)[i]),x,9);M=MUNDOS[k][0].split();c.LZ+=[[x,-40,96,'#'+M[3]],[x,30,90,'#'+M[3],.34]]
        pedras_no_pe(p,x+(-58 if i%2 else 60),50,51+i,TR,14,(12,24),3)
    p(AT.lancas(5,3),484,15);p(AT.escudo(12,AT.CAR,5,2),520,18);p(AT.boneco(3),810,16);p(AT.escudo(11,AT.AZ_,6,1),1140,17);p(AT.lancas(4,9),1172,15);p(AT.boneco(7)[:, ::-1],1510,17);p(AT.alvo(15,5),1552,16);p(grade_(66,52,61),190,14);p(recorta(C.barril(5)),236,17);p(AT.lancas(5,15),1862,15);p(lamina(74,3,inc=9),1820,14)
    saidas(c,140);arruma(c);c.quadros([(bandeira_(71+i,PN if i%2 else GV.OCR,h),8,x,y,8,i*3) for i,(x,y,h) in enumerate(((436,4,96),(872,4,90),(1230,4,100),(1602,4,94)))])
    return fecha(c,[['vento',1024,1500,.5]],rod(7),'eca858','fcdc90','f4dcae d2a470',ar_(),('140810','fcd890'))
def arena2():
    c=cena('arena2',47,[(-80,90,-7),(480,140,-6),(1100,170,-6),(1660,120,-6),(2090,80,-7)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,216)
    p(muro(300,64,81),560,6);p(campeao('glad',KIT,'idle',0,83),470,13);p(campeao('w_minotaur',PAC,'attack',2,85),640,13);p(muro(360,78,87,1),1120,6);p(petrifica(pose('huge',PAC,'idle',2),BZ,89,5,None,0,.06),1120,13);p(campeao('viking',KIT,'idle',2,91,v=1),986,13);p(campeao('w_centaur',PAC,'idle',4,93,v=1),1262,13);p(muro(240,60,95),1700,6);p(campeao('arch',ARC,'attack',6,97),1640,13);p(campeao('monk',MON,'guarda',3,99,v=1),1766,13)
    p(grade_(90,66,101,7),260,12);p(grade_(62,48,103,5),334,15);p(lamina(92,5,inc=-14),800,12);p(lamina(64,7,inc=20),842,15);p(recorta(espada(44,9,8)),776,17);pedras_no_pe(p,806,100,105,TR,16,(14,26),4)
    p(recorta(elmo(3,1.1)),730,18);p(AT.escudo(13,AT.CAR,9,2),540,17);p(grade_(80,58,107,6),1440,12);p(recorta(C.barril(9)),1496,16);p(recorta(C.caixote(9)),1524,17);p(lamina(80,9,inc=8),1880,12);p(AT.escudo(12,AT.AZ_,17,2),1910,17);p(recorta(elmo(7,1.1)),1386,18);saidas(c,240);arruma(c)
    c.quadros([(bandeira_(81+i,(PN,GV.OCR,VAZ)[i%3],h),8,x,y,8,i*3) for i,(x,y,h) in enumerate(((406,4,104),(716,4,96),(904,4,110),(1340,4,104),(1564,4,96),(1840,4,104)))])
    c.LZ+=[[1120,-40,150,'#c8703a'],[800,-20,90,'#a05030']];return fecha(c,[['vento',1024,1500,.5]],rod(17),'eca858','fcdc90','f4dcae d2a470',ar_(),('140810','fcd890'))
def arena3():
    X=1250;c=cena('arena3',73,[(-80,90,-7),(420,120,-6),(X,200,-5),(1760,110,-6),(2090,80,-7)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,316,X)
    p(muro(560,70,111),X,6);p(GV.tribuna(),X,9);p(lamina(150,11,inc=16),X-150,12);p(lamina(150,13,inc=-16),X+150,12);p(porta_do_mundo('cripta',113,38,92),X-232,9);p(porta_do_mundo('alem',115,38,92),X+232,9)
    p(muro(260,60,117,1),330,6);p(GV.portao_do_time(BZ[1:7],119),330,9);p(campeao('mage',ADI,'attack',5,121),180,13);p(campeao('w_golem',PAC,'attack',6,123),560,13);p(AT.lancas(5,21),450,15);p(grade_(84,60,125,6),720,12);p(lamina(88,15,inc=-10),820,12);pedras_no_pe(p,830,90,127,TR,16,(14,26),4)
    p(muro(240,72,129,1),1740,6);p(campeao('dwarf',PAC,'idle',3,131),1690,13);p(campeao('clerig',CLE,'attack',5,133,v=1),1800,13);p(AT.boneco(11),1600,16);p(AT.escudo(13,AT.CAR,9,2),1636,18);p(AT.lancas(4,25),1920,15);saidas(c,340,(-1,));p(muro(150,96,135,1),2090,10);arruma(c)
    c.quadros([(bandeira_(91+i,(PN,VAZ)[i%2],h),8,x,y,8,i*3) for i,(x,y,h) in enumerate(((X-300,4,112),(X+300,4,112),(262,4,104),(400,4,96),(640,4,104),(1870,4,104)))])
    c.LZ+=[[X,-60,170,'#d08840'],[X,34,180,'#c87038',.26],[X-232,-20,80,'#c8745c'],[X+232,-20,80,'#8c3ca4']];return fecha(c,[['vento',1024,1500,.5]],rod(26),'eca858','fcdc90','f4dcae d2a470',ar_(),('140810','fcd890'))
if __name__=='__main__':roda_vivo('arena',[arena1,arena2,arena3],'Arena Entre Mundos (quest do nível 35).')
