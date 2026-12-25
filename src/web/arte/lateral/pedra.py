# Cidade de Pedra (quest do nível 20, 24/12/2026): uma cidade inteira que parou no meio de um dia comum. Casa, árvore, cão e gente são de pedra.
# 1: a rua, com todo mundo no gesto em que ficou. 2: a praça da igreja, onde uns correram. 3: a oficina do gigante, que alguém deixou pela metade.
from mundos import *
import bosque as BO_
import json,io,base64,re
import jardim as JD
from muralhas import pose,KIT,PAC,ADI,ARC,CLE,MON
P=pal('1a2028 2c3640 465460 647480 8696a0 a8b6bc ccd6d6 eef2ec')          # a pedra das casas
PG=pal('242428 3c3c40 5c5c5e 7e7e7c a2a29c c4c4ba e2e2d6 fafaf0')         # a pedra da gente, mais clara e mais quente: é o que se vê primeiro
PR=pal('1c2226 2e383c 48565a 64767a 839598 a4b4b4 c6d2ce e4ece6')         # a pedra do chão
OC=pal('3a2008 74460e b87a1c e8b440 fce48c fffbe0')                       # o fio de luz nas emendas do que já se mexeu
CEU=firmamento('2a3a48 40566a 667e8a 94a69e c4c8a8 e6dcb4 f8f0d0',5,.95,.05,1024,292)
NUV=pal('7c8c8c a4b0a4 ccd0b8 ece6ca fcf8e4')
def de_pedra(a,seed,p=P,racha=6,musgo=None):
    a=a.pronta() if hasattr(a,'pronta') else a;a=a[0] if isinstance(a,tuple) else a;return petrifica(recorta(a),p,seed,racha,musgo)
def casa(s,seed,p=P):return de_pedra(s,seed,p,14)
def gente(k,arq,an,q,seed,v=0):
    for t in (an,'run','move'):
        try:return petrifica(pose(k,arq,t,q,v),PG,seed,3)
        except KeyError:pass
_GE={}
def morador(nome,q,seed,v=0,an='parado'):
    """um morador da cidade do jogo, no meio do gesto, virado pedra"""
    if not _GE:t=open(WEB+'/sprites-gente.js',encoding='utf8').read();_GE.update(json.JSONDecoder().raw_decode(t[t.index('{',t.index('genteKit')):])[0]['gente'])
    g=_GE[nome];u=g.get(an) or next(b for b in g.values() if isinstance(b,dict) and 'src' in b);s=np.array(Image.open(io.BytesIO(base64.b64decode(u['src'].split(',')[1]))).convert('RGBA'));w=u['w'];a=s[:u['h'],(q*w)%s.shape[1]:(q*w)%s.shape[1]+w].copy();a[...,3]=np.where(a[...,3]>127,255,0);a=recorta(a);return petrifica(vira(a) if v else a,PG,seed,3)
def emenda(a,seed,n=3):
    """fios de luz de ouro correndo pelas rachaduras: a peça que já se mexeu uma vez"""
    o=a.copy();h,w=o.shape[:2];r=random.Random(seed);m=nd.binary_erosion(o[...,3]>0,iterations=3);ys,xs=np.where(m)
    for _ in range(n):
        k=r.randrange(len(ys));x,y=float(xs[k]),float(ys[k]);a_=r.uniform(0,6.28)
        for i in range(r.randrange(14,34)):
            X,Y=int(x),int(y)
            if not(0<=X<w and 0<=Y<h and m[Y,X]):break
            o[Y,X,:3]=OC[4 if i%5 else 5]
            for dx,dy in ((1,0),(0,1)):
                if X+dx<w and Y+dy<h and m[Y+dy,X+dx]:o[Y+dy,X+dx,:3]=OC[2]
            a_+=r.uniform(-.7,.7);x+=math.cos(a_)*1.2;y+=math.sin(a_)*1.2
    return o
def colosso_deitado(seed=7,f=3.7):
    """o elmo de outro colosso, tombado e meio enterrado"""
    import colosso as K
    b=K.elmo(seed,f,PG);b=nd.median_filter(nd.rotate(np.pad(b,((4,4),(4,4),(0,0))),13,order=0,reshape=True),size=(3,3,1));b[...,3]=np.where(b[...,3]>127,255,0);b[b[...,3]==0]=0
    trinca(b,seed+1,PG,7,comp=(12,34));b=contorna(recorta(b),'1a1a1e');return recorta(b[:int(b.shape[0]*.88)])
def mao_de_pedra(seed=5,s=1.):
    """mão colossal que sai do chão, com os dedos meio dobrados"""
    W,H=int(120*s),int(112*s);b=Barro(W,H);z=lambda *q:[(x*s,y*s,r*s) for x,y,r in q]
    b.tubo(z((60,118,22),(60,92,21),(58,74,24)),k=4);b.bola(58*s,68*s,29*s,24*s,rz=17*s,k=7,z=4)
    for P_ in (z((36,64,9),(28,42,8),(26,24,7),(32,12,6)),z((50,54,9),(46,30,8.4),(46,14,7.4),(52,4,6)),z((66,54,9),(68,30,8.4),(70,15,7.4),(76,6,6)),z((82,62,8.4),(88,42,7.6),(91,28,6.6),(96,20,5.4)),z((34,82,9.4),(16,74,8.4),(6,62,7.),(6,52,6.))):
        b.tubo(P_,z=7*s,k=3)
        for x,y,r in P_[1:3]:b.bola(x,y,r*1.06,r*.7,rz=r*1.1,z=8*s,k=2)
    b.pedra(seed,15*s,3.,fino=.4,junta=1.6);return recorta(b.pinta([PG],seed,amb=.18,dif=.76,mancha=.16)[:H-1])
def bloco_de_obra(w,h,seed):
    """bloco lavrado de pedreira: tampo claro, face com marca de cunha"""
    o=vazio(w,h);yy,xx=grade(w,h);t=.50-.10*xx/w+(fbm(w,h,14,9,seed,3)-.5)*.4;T=yy<h*.26;t=np.where(T,t+.32,t);t=np.where((yy>=h*.26)&(yy<h*.26+2),t+.2,t);t=np.where((((xx+seed*3)%13)<1.4)&(yy<h*.26+7)&(yy>h*.26),t-.32,t);o[:]=tinta(np.clip(t,.04,.97),PR,.1);o=recorta(entorta(np.pad(o,((3,3),(3,3),(0,0))),seed,1.4,1.2,15,15));trinca(o,seed+3,PR,2,comp=(6,18));z=(fbm(w+6,h+6,7,5,seed+11,3)>.62)[:o.shape[0],:o.shape[1]]&(o[...,3]>0) if o.shape[0]<=h+6 and o.shape[1]<=w+6 else np.zeros(o.shape[:2],bool);o[z,:3]=(o[z,:3]*.74).astype(np.uint8);q=np.roll(z,1,0)&~z&(o[...,3]>0);o[q,:3]=np.clip(o[q,:3]*1.18+8,0,255).astype(np.uint8);return BO_.pe_solto(contorna(o,'141a1e'),seed,4)
def andaime(w,h,seed):
    """andaime de vigas que também virou pedra: dois prumos, travessas e tábuas"""
    o=vazio(w,h);c=lambda x0,y0,x1,y1,e:C.viga(o,x0,y0,x1,y1,e,seed+int(x0+y1));r=random.Random(seed)
    for y in range(h-8,14,-44):c(2,y-3,w-3,max(6,y-46),1.6)
    for x in (7,w-8):c(x+r.uniform(-2,2),2,x,h,3.)
    for y in range(h-44,8,-44):c(0,y,w-1,y+r.uniform(-1,1),2.6);c(3,y-4,w-4,y-4,2.)
    return de_pedra(contorna(o,'141a1e'),seed,P,4)
def gigante_inacabado(seed=9,f=1.14):
    """a estátua que ficou no meio: com os pés ainda presos no bloco, o corpo lavrado, sem a cabeça. As emendas já acenderam"""
    a=pose('huge',PAC,'idle',0);h,w=a.shape[:2];yy,xx=grade(w,h);t=a.copy();t[(yy<h*.30)&(np.abs(xx-w*.62)<w*.22)]=0;t[yy<h*.24]=0;t=maior(t,2,30);t=amplia(t,f,PG,seed,detalhe=.13,suave=.6);H,W=t.shape[:2]
    B=vazio(W+60,H+8);cola(B,t,30,0);W2,h2=W+60,34;m=silhueta(W2,h2,lambda u:(.62+.34*(1-abs(2*u-1))**.5+.08*math.sin(u*17+1)) if .02<u<.98 else 0,seed+3,4,16);q=rocha(m,seed+5,PR,26,.6,volume=.6);cola(B,contorna(q,'141a1e')[1:-1,1:-1],0,H+8-h2);trinca(B,seed+7,PG,8,comp=(14,44));return emenda(recorta(B),seed+9,11)
def longe_(seed,cor_,f,w=1408):return indexa(nevoa(troca(C.telhados_de_tras(w,210,seed,'8c9c9c',.1),P,.12,.92),cor_,f),14)
def torres_longe(seed,cor_,f):
    o=vazio(1024,210);p=lambda a,x:base(o,a,x,212,True);G_=lambda a:de_pedra(a,seed,P,4)
    p(G_(C.castelo_longe(C.PED)),300);p(G_(C.torre_redonda(40,110,seed,cone=54)),640);p(G_(C.torre_redonda(30,86,seed+3,cone=46)),720);p(G_(C.moinho_longe(C.PED)),900);p(G_(C.torre_redonda(34,72,seed+5,cone=44)),60)
    return indexa(nevoa(o,cor_,f),12)
def arvore_(seed,h=112,r=34):t,k=C.arvore_da_praca(seed,seed%3,h,r);o=vazio(max(t.shape[1],k.shape[1]),max(t.shape[0],k.shape[0]));cola(o,t,0,0);cola(o,k,0,0);return de_pedra(o,seed,P,8)
# ---------- montagem (segunda mão, 25/12/2026): a rua de Cnossos virada cidade parada ----------
LJ=pal('454c52 646e72 818c8c 98a29e aeb6ae c2c6b8 d6d6c6 ecead8')            # laje: a pedra da cidade, gasta de sol
TE=pal('41372f 5a4c3e 756450 8f7c62 a79476 bda98a d1be9e e4d4b8')            # terra debaixo da laje
CS=pal('54502c 6e683a 8a834a a69c5c bfb272 d8cb92')                          # capim seco
HV=pal('1e2a22 2e3e2c 465434 64703f 838c4c a4a864 c6c486')                   # hera: a única coisa viva daqui
TJ=pal('2e3438 434d52 5a666a 748082 8f9a98 abb3ac c8cabe e2e0d0')            # o barranco
def viva(a,seed,q=.56,comp=(4,20)):
    """a peça de pedra que a hera já tomou pelas quinas"""
    return hera(np.pad(a,((3,0),(2,2),(0,0))),seed,HV,q,comp)
def corvo(seed,v=0):a=petrifica(peca('raven'),PG,seed,2);return vira(a) if v else a
def folha_de_pedra(seed):
    o=vazio(9,6);r=random.Random(seed);yy,xx=grade(9,6);m=((xx-4)/4.2)**2+((yy-3-(xx-4)*.2*r.choice((-1,1)))/2.1)**2<1;o[m]=tinta(np.clip(.62-.10*(yy-2)+(ruido(9,6,3,3,seed)-.5)*.4,.1,.95),PR,.0)[m];o[m&(np.abs(yy-3)<.6),:3]=PR[2];return recorta(contorna(o,'2a3438'))
def tomba(a,g,seed):return recorta(PC.deita(a,g))
def miudezas_(seed,P_=PR):return cacos(seed,P_,5)+[folha_de_pedra(seed+k) for k in range(4)]+[recorta(pedregulho(w,h,seed+w,P_,None,7,3.)) for w,h in ((13,7),(17,8),(10,6))]
def rua(c,seed,AR,ceu_,nuv,far,f=(.50,.36,.24),L=lambda a:a):
    """do céu até o quintal da casa de trás: sete planos, com névoa entre eles"""
    c.camada('ceu',ceu_,.02,-292);c.camada('altas',nuv[0],.05,-256,3.0);c.camada('nuvens',nuv[1],.08,-138,2.2)
    c.camada('serra',rochedos(1024,96,seed+23,[(60,250,.66,.2),(240,190,.92,0),(420,240,.58,.6),(610,210,.82,.1),(800,250,.62,.8),(960,190,.94,.3)],p=far,cor_=AR,f=.34,df=.10),.11,-84)
    c.camada('torres',L(torres_longe(seed+3,AR,f[0])),.17,-206);c.nevoa(.22,-56,50,AR,.34,-5,seed+39)
    c.camada('casas2',L(longe_(seed+7,AR,f[1],1024)),.28,-194);c.nevoa(.36,-44,42,AR,.26,7,seed+41)
    m=longe_(seed+11,AR,f[2],1408);
    for x,sd in ((250,3),(700,5),(1180,8)):base(m,indexa(nevoa(arvore_(sd,104,32),AR,f[2]),14),x,m.shape[0],True)
    c.camada('casas1',L(m),.46,-190)
    g=c.grupo(.46,1408);r=random.Random(seed)
    for k in range(11):x=int(k*128+r.randrange(-30,30));a=L(indexa(nevoa(arbusto(r.randrange(9,15),seed+k,HV),AR,f[2]+.06),9));g.poe(a,x,r.randrange(0,9),raiz(a,1.8,3,7,.95,0))
    c.nevoa(.6,-40,42,AR,.24,-5,seed+45)
def poe_gente(c,L):
    for a,x,dy in L:c.em(viva(a,int(x)%97+dy,.34,(3,9)),x,dy)
def portico(c,x,seed,lado=1):
    """a passagem para o trecho vizinho: dois marcos de rua, um deles tombado, tomados de hera"""
    v=lambda a:a if lado>0 else vira(a);c.em(viva(v(de_pedra(C.lampiao_da_rua(78,seed)[0],seed)),seed,.40,(6,30)),x,14);c.em(v(bloco_de_obra(44,24,seed+1)),x+lado*34,17);c.em(v(bloco_de_obra(30,18,seed+2)),x+lado*12,24);c.moita(x+lado*22,25,seed+3,p=HV,r=11);c.moita(x-lado*14,18,seed+4,p=HV,r=8)
def pedra1():
    c=Sitio('pedra1','a9bdbc','2c2c2c',sx=.60,sy=.30,k=(.66,.66,.78));AR='c9cdb8'
    s=ceu(1024,300,'486a80 5e8290 7c9ca0 9cb4aa bcc8ae d8d6b2 eee2b8 faf0cc',5,.07,.12,1.9);N1=pal('8c9a9c b2bcae d6d6bc f2ebcc fffae4');rua(c,21,AR,s,(soltas(1024,130,7,ar(N1,'a4b8b4',.3),5),bancos(1024,104,9,N1,5,(180,320),(46,92))),pal('6a7a84 7e8c90 94a09c aab2a6 bfc4b0 d2d3ba e2e0c6 f0ebd2'))
    T=piso_de(c,111,LJ,TE,50,94,28,((455,66),(1070,64),(1640,80)),.06,CS,.44);PC.rachado(c.terra,T,115,150,'3a4246')
    c.terra=PC.pisado(c.terra,131,.45);yb,cr=margem_de(c,1111,TJ,[(-70,70,-16),(270,60,-13),(760,96,-20),(1260,70,-17),(1440,50,-10),(1880,90,-19),(2140,60,-14)],HV,'2c2c2c',luz='fbf2d0')
    espalha(c,T,miudezas_(31),33,30,k=.76);espalha(c,T,miudezas_(37),35,22,dentro=False,k=.76)
    E=c.em;pocas_rasas(c,[(1290,132,46,9),(200,146,40,8)],pal('2e4450 48646e 6c8a90 98b2ae c8d6c4 f0f2dc'),3)
    portico(c,28,61,-1);E(arvore_(3),250,3);E(de_pedra(C.banco(),37),292,14);E(casa(C.taverna(),31),466,11);E(viva(de_pedra(C.barril(3),33),5,.5),372,18);E(de_pedra(C.barril(5),35),392,23);E(tomba(de_pedra(C.barril(9),36),74,3),348,27)
    E(viva(de_pedra(C.lampiao_da_rua()[0],41),7,.45,(6,26)),716,-4);E(arvore_(5,96,28),864,-6);E(viva(PC.muro(118,34,71,p=TJ[1:],capa=PR[1:],topo=lambda u:.55+.45*abs(math.sin(u*4.2)),verde=HV),9),792,-3)
    E(casa(C.casa_da_encantadora(),39),1070,11);E(de_pedra(C.caixote(5),43),1164,18);E(de_pedra(C.saco(5),45),1190,22)
    E(viva(de_pedra(C.mural(),49),11,.5),1398,6);E(arvore_(8,104,30),1296,-4);E(casa(C.casa_do_alquimista(),47),1640,11);E(viva(de_pedra(C.lampiao_da_rua(74,5)[0],51),13,.45,(6,26)),1836,-2);E(viva(PC.muro(130,38,73,p=TJ[1:],capa=PR[1:],topo=lambda u:1-.62*u,verde=HV),15),1902,-4)
    poe_gente(c,[(morador('taverneiro',3,61),540,24),(morador('bardo',5,63,1),592,29),(morador('crianca',4,65),838,20),(morador('gato',2,67),872,24),(morador('tratadora',3,69,1),1128,27),(gente('arch',ARC,'walk',3,71),1452,20),(morador('mercador',2,73,1),1500,22),(morador('varredor',4,75),1752,28),(gente('dwarf',PAC,'idle',1,77),200,22)])
    E(tomba(gente('viking',KIT,'attack2',1,79),82,5),960,30,.3)
    for x,dy,sd in ((330,20,3),(610,20,5),(690,10,7),(940,6,9),(1000,20,11),(1230,14,13),(1330,12,15),(1560,22,17),(1722,24,19),(1960,10,21),(130,16,23)):c.moita(x,dy,sd,p=HV,r=8+sd%5)
    for x,sd in ((690,81),(1223,83)):c.em(corvo(sd,sd%4==1),x,12)
    portico(c,2030,67,1);assenta_tudo(c,1190,CS);moldura(c,1151,CS,pal('14171a 23282a 363c36 4c5244 686a50'),('2c3440',.30),('fff0c0',.13),po=('fff8e0','d8d6b8'),folhas=(('5a6438','a4a864'),('6e683a','bfb272')))
    galhos(c,((230,120,60,1),(700,90,48,-1),(900,130,64,1)),pal('121716 1d2623 2c382f 40503a 5a6846 7c8654'),2171);c.op('e','bando',16,-92,'#5a6468',7,'a');c.sons=[['vento',1024,1500,.5]];return enxuga(c)
def pedra2():
    LZ=lambda a:recorte_de_sol(luz_(a,(.96,.86,.82),(10,2,8),1.0,1.04),'ffdf9c',(1,-1),.72,2)
    c=Sitio('pedra2','d8a478','2c2428',sx=-.16,sy=.56,k=(.66,.60,.70),luz=LZ);AR='e6bc94'
    s=ceu(1024,300,'4c5478 6c6a8a 947e92 bc9490 d8ac88 ecc890 f8dca4 fff0c4',25,.07,.12,1.8);cola(s,listras(1024,110,26,pal('9a7c8c c89a88 ecbc88'),14,(70,240),(2,6)),0,170);so=sol_nascente(30,pal('f6c890 fad8a0 fee8b8 fff4d4 fffbe8'));cola(s,so,560,196)
    N1=pal('8c7484 b48c88 dcb08c f4d09c fff0cc');rua(c,47,AR,s,(listras(1024,130,27,pal('7c6c84 a48490 cc9c8c'),13,(110,330),(3,9)),bancos(1024,90,29,N1,5,(170,300),(38,80),(.1,-.9))),pal('7c6c7c 90787e a88a80 bc9c84 ceae8a dcc094 e8d0a0 f4e2b8'),(.56,.44,.34),lambda a:luz_(a,(1.0,.88,.80),(6,0,0),1.05))
    T=piso_de(c,211,ar(LJ,'c89070',.16),ar(TE,'a06848',.16),56,92,26,((980,150),(330,70),(1620,70)),.07,ar(CS,'b07038',.14),.40);PC.rachado(c.terra,T,215,150,'4a4042')
    yb,cr=margem_de(c,2111,ar(TJ,'8a5a4a',.18),[(-70,70,-16),(160,50,-10),(480,90,-20),(740,60,-14),(1260,86,-20),(1480,60,-12),(1850,96,-19),(2140,60,-14)],ar(HV,'a07040',.12),'2c2428',luz='ffe4ac')
    c.terra=PC.pisado(c.terra,231,.32)
    espalha(c,T,miudezas_(41,ar(PR,'b07860',.30)),43,26,k=.76,livre=lambda x:not 900<x<1060);espalha(c,T,miudezas_(47,ar(PR,'b07860',.30)),45,22,dentro=False,k=.76);pocas_rasas(c,[(420,138,44,9),(1500,128,48,9)],pal('4a3c50 7c5a66 b07c74 dca480 f6cc98 fff0c8'),5)
    E=c.em;portico(c,28,63,-1);E(casa(C.igreja(),81),980,12)
    E(casa(C.barraca(84,141,C.T_VER,C.REB[2:],[C.FRUTA,C.FRUTA,C.PEIXE],pende=('alho','erva','linguica')),91),300,15);E(casa(C.barraca(74,143,C.T_AZU,C.REB[2:],[C.PEIXE,C.PEIXE],pende=('peixe','peixe','peixe'),telha=C.T_OCR),93),398,19);E(viva(de_pedra(C.caixote(9),97),21,.5),470,22);E(tomba(de_pedra(C.barril(9),98),-80,3),508,26)
    E(viva(PC.muro(150,40,75,p=TJ[1:],capa=PR[1:],topo=lambda u:.95-.55*u,verde=HV),17),566,-6);E(de_pedra(C.poco(),83),690,17);E(arvore_(11,108,32),786,-2);E(arvore_(13,100,30),1190,-6)
    E(viva(de_pedra(C.barril(11),99),23,.5),1508,20);E(viva(de_pedra(C.lampiao_da_rua(78,9)[0],101),25,.42,(6,28)),1384,2);E(viva(PC.muro(96,30,77,p=TJ[1:],capa=PR[1:],topo=lambda u:.4+.6*u,verde=HV),19),1290,-8);E(bloco_de_obra(46,26,11),1452,16);E(bloco_de_obra(30,18,13),1412,24)
    E(viva(casa(C.arco_da_rua(),95),27,.52,(4,26)),1630,10);E(arvore_(17,96,28),1850,-6);E(viva(PC.muro(120,36,79,p=TJ[1:],capa=PR[1:],topo=lambda u:.5+.5*u,verde=HV),29),1930,-4)
    poe_gente(c,[(gente('w_centaur',PAC,'walk',2,103),1290,28),(gente('monk',MON,'walk',2,105,1),742,24),(gente('clerig',CLE,'walk',4,107,1),884,28),(morador('feirante',3,109),350,27),(gente('dwarf',PAC,'walk',1,111,1),1128,27),(morador('guarda',5,113),224,23),(gente('arch',ARC,'attack',6,115),1806,22),(morador('crianca',9,117,1),650,26),(morador('samurai',3,119),1742,26)])
    for x,dy,sd in ((150,14,3),(260,26,5),(540,14,7),(630,10,9),(830,22,11),(1090,22,13),(1240,10,15),(1480,14,17),(1560,20,19),(1700,14,21),(1800,8,23),(1980,14,25)):c.moita(x,dy,sd,p=ar(HV,'a07040',.14),r=8+sd%5)
    c.em(LZ(corvo(85,1)),852,12)
    MA=ar(CS,'b06a38',.24);portico(c,2030,69,1);assenta_tudo(c,2190,MA);moldura(c,2151,MA,pal('1a1418 2e2226 463630 604c38 806844'),('4a2c40',.28),('ffc060',.14),po=('fff0c8','ffd898'),folhas=(('7a5a30','d0a058'),('6a6038','b8a058')))
    galhos(c,((160,120,64,-1),(520,96,48,1),(790,110,60,-1)),pal('1a1416 2a2222 403630 5c4c36 7c683e a48c50'),2271);c.camada('raio',raios(1024,250,45,'ffe4b0',6,.5),.10,-250,0,.15,.6,7);c.op('e','bando',15,-90,'#6a4a50',7,'a');c.sons=[['vento',1024,1500,.5]];return enxuga(c)
def pedra3():
    X=1250;c=Noite('pedra3','1c2a44','0c1018',sx=.5,sy=.26,k=(.66,.68,.80),amb=(.46,.55,.78));AR='2c3e64'
    s=ceu(1024,300,'0a1020 0e162e 141f40 1c2b54 28406c 3a5880 567696 80a0aa',35,.05,.12,1.7);r=random.Random(5)
    for _ in range(150):x=r.randrange(1024);y=r.randrange(150,262);q=r.random();s[y,x,:3]=pal('e8f0ff' if q>.8 else '93a6d0' if q>.4 else '5c70a0')[0]
    lu=vazio(76,76);yy,xx=np.mgrid[-38:38,-38:38]+.5;d=np.hypot(xx,yy);h=(d<37)&(np.clip(1-(d-25)/12.,0,1)*.5>bay(76,76));lu[h]=[*pal('3e5888')[0],255];m=d<=25;t=.80-.2*(xx+yy*.6)/25+(fbm(76,76,18,15,4,3)-.5)*.8;lu[m,:3]=pal('8ea4c8 b0c2dc d0dcec e8f0f8 fbfdff')[limpa(np.clip(t*5,0,4).astype(int),5)[m]];lu[m,3]=255;cola(s,lu,690,176)
    NU=pal('1c2850 2a3c6c 40588a 6c88b0 a8c0d8');noite_=lambda a:indexa(nevoa(luz_(a,(.40,.50,.74),(4,8,20),.8),AR,.0),16)
    rua(c,73,AR,s,(listras(1024,110,37,pal('22305e 324678 4e6a9c'),12,(80,240),(2,6)),nuvens(1024,84,39,NU,6)),pal('1a2650 22325e 2c406e 3a5280 48608c 5a7298 6c84a4 8098b0'),(.70,.58,.46),lambda a:luz_(a,(.46,.54,.74),(4,8,18),.80))
    T=piso_de(c,311,LJ,TE,60,94,24,((X,210),(360,80),(1760,90)),.05,CS,.36);c.terra=pisado(c.terra,331,.55);PC.rachado(c.terra,T,315,150,'2e383e')
    yb,cr=margem_de(c,3111,TJ,[(-70,70,-17),(210,96,-20),(620,60,-12),(840,90,-19),(1560,70,-14),(1920,110,-19)],HV,'0c1018')
    livre=lambda x:not X-230<x<X+230;espalha(c,T,miudezas_(51),53,22,k=.76,livre=livre);espalha(c,T,miudezas_(57),55,20,dentro=False,k=.76,livre=livre)
    E=c.em;portico(c,28,65,-1);G='ffc860'
    # a oficina do gigante: blocos de pedreira empilhados, andaime e a estátua que alguém deixou pela metade
    E(gigante_inacabado(),X,12);c.acende(X,-60,170,G,.17,.9,120,2.2);E(andaime(64,168,5),X-104,14,.5);E(andaime(56,122,7),X+104,15,.5)
    E(emenda(desgasta(mao_de_pedra(5,1.),35,.34,5,HV,.66),121,4),X-226,14);c.acende(X-226,-40,84,G,.20,.8,56,1.2);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),X-226,72,125,PG,20,(12,24),5)
    E(desgasta(colosso_deitado(),31,.40,7,HV,.58),X+234,18);pedras_no_pe(lambda a,x,dy:E(recorta(a),x,dy,.4),X+236,130,123,PG,24,(14,28),5)
    for i,(x,w,h,dy) in enumerate(((150,60,34,-6),(196,44,26,2),(172,38,22,-24),(330,70,40,10),(396,40,24,18),(350,48,26,-14),(596,56,32,14),(640,34,20,22),(1720,64,36,10),(1772,44,26,18),(1746,36,22,-12),(1930,52,30,-8),(1970,34,20,4))):E(viva(bloco_de_obra(w,h,130+i),41+i,.62,(3,10)),x,dy,.5)
    E(andaime(52,96,9),500,12,.5);E(arvore_(17,100,28),742,8);E(casa(C.torre_redonda(44,96,9,cone=58),153),856,-4);E(viva(PC.muro(130,38,81,p=TJ[1:],capa=PR[1:],topo=lambda u:.4+.6*abs(math.sin(u*3.4)),verde=HV),33),1600,-4)
    poe_gente(c,[(gente('dwarf',PAC,'attack',2,155),452,22),(gente('viking',KIT,'attack3',1,157),682,24),(gente('w_cyclops',PAC,'idle',0,159,1),1664,18)])
    for x,sd in ((536,3),(1806,5)):E(de_pedra(C.lampiao_da_rua(78,sd)[0],sd+101),x,16);c.acende(x+10,-52,120,'ffb850',.55,.9,44,1.0)
    for x,dy,sd in ((100,8,3),(260,12,5),(440,14,7),(570,18,9),(720,18,11),(900,10,13),(960,16,15),(1540,12,17),(1650,8,19),(1850,14,21),(1990,12,23)):c.moita(x,dy,sd,p=HV,r=8+sd%5)
    E(casa(C.torre_redonda(56,110,13,cone=64),161),2070,8);PN=ar(CS,'2a4070',.58);assenta_tudo(c,3190,PN,(96,84));moldura(c,3151,PN,pal('080c16 101828 1a2640 28385a 3a4e78'),('060a24',.30),('7fa4f0',.07),po=('b8ccf4','ffe0a0'),folhas=(('2f4a5a','5f86a0'),('3a4c6a','7890b8')),noite=(.42,.52,.80))
    c.op('l',c.brilho);galhos(c,((770,120,66,1),),pal('080c18 0e1628 182440 24365a 344a74 4a6490'),2371);c.nevoa(1.0,-18,58,'6a88c8',.24,13,37);c.solta('brasa',16,['ffe8a0','e8b440'],-112,150);c.op('e','estrela',26,-108,'#dce8ff');c.op('e','bando',17,-94,'#0a0c1c',11);c.sons=[['vento',1024,1500,.5]];return enxuga(c)
if __name__=='__main__':roda_vivo('pedra',[pedra1,pedra2,pedra3],'Cidade de Pedra (quest do nível 20).')
