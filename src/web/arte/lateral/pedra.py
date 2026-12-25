# Cidade de Pedra (quest do nível 20, 24/12/2026): uma cidade inteira que parou no meio de um dia comum. Casa, árvore, cão e gente são de pedra.
# 1: a rua, com todo mundo no gesto em que ficou. 2: a praça da igreja, onde uns correram. 3: a oficina do gigante, que alguém deixou pela metade.
from mundos import *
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
    o=vazio(w,h);yy,xx=grade(w,h);t=.50-.10*xx/w+(fbm(w,h,14,9,seed,3)-.5)*.4;T=yy<h*.26;t=np.where(T,t+.32,t);t=np.where((yy>=h*.26)&(yy<h*.26+2),t+.2,t);t=np.where((((xx+seed*3)%13)<1.4)&(yy<h*.26+7)&(yy>h*.26),t-.32,t);o[:]=tinta(np.clip(t,.04,.97),PR,.1);o=recorta(entorta(np.pad(o,((3,3),(3,3),(0,0))),seed,1.4,1.2,15,15));trinca(o,seed+3,PR,2,comp=(6,18));return contorna(o,'141a1e')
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
def cena(chave,seed,elev):
    D_=np.zeros((CHAO+BARRA,LARG),bool);piso,_,_=lajes_do_mundo(seed+60,PR[1:],(26,46),(22,32),amb=.50,dif=.40,mancha=.14,junta=1.2,tons=.16)
    return abre(chave,'2a3a48','12181c',CEU,[('*nuvens',corre_nuvem(1024,90,15,NUV,5,(150,300),(30,60),luz=(.5,-.7)),.07,-190,1.6),('*longe',torres_longe(3,'c4c8a8',.56),.18,-206),('n',.24,-44,44,'e6dcb4',.34,-5,39),
        ('*meio',longe_(7,'94a69e',.34),.36,-194),('n',.44,-34,38,'d8d4b0',.22,14,47)],piso,PR,seed,elev,'fcf4d0',pal('2e383c 48565a 64767a 839598'))
def poeira_():return [('poeira',44,['f8f0d0','c4c8a8','ffffff'],-112,150),('poeira',18,['e4ece6','a4b4b4'],-60,150)]
def rod(L):return (pal('0a0e12 141a20 242e36 3a4a54 7c8c90'),L)
PRETO=pal('0a0e12 141a20 242e36 3a4a54 566870 7c8c90')
def comum(c,p,seed,X=None):beira(c,seed,PR,52,(lambda x:X-150<x<X+150) if X else (lambda x:False),(12,26))
def arvore_(seed,h=112,r=34):t,k=C.arvore_da_praca(seed,seed%3,h,r);o=vazio(max(t.shape[1],k.shape[1]),max(t.shape[0],k.shape[0]));cola(o,t,0,0);cola(o,k,0,0);return de_pedra(o,seed,P,8)
def pedra1():
    c=cena('pedra1',21,[(-80,90,-8),(500,140,-6),(1100,130,-7),(1660,120,-7),(2090,80,-9)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,p,116)
    p(casa(C.taverna(),31),470,8);p(arvore_(3),280,10);p(de_pedra(C.barril(3),33),386,15);p(de_pedra(C.barril(5),35),404,18);p(de_pedra(C.banco(),37),300,17)
    p(casa(C.casa_da_encantadora(),39),1070,8);p(de_pedra(C.lampiao_da_rua()[0],41),760,14);p(arvore_(5,96,28),900,11);p(de_pedra(C.caixote(5),43),1160,15);p(de_pedra(C.saco(5),45),1184,18)
    p(casa(C.casa_do_alquimista(),47),1640,8);p(de_pedra(C.mural(),49),1420,11);p(de_pedra(C.lampiao_da_rua(74,5)[0],51),1830,14);p(arvore_(8,104,30),1300,10)
    for a,x,dy in ((morador('taverneiro',3,61),520,20),(morador('bardo',5,63,1),570,23),(morador('crianca',4,65),812,24),(morador('gato',2,67),842,26),(morador('tratadora',3,69,1),1122,24),(gente('arch',ARC,'walk',3,71),1452,20),(morador('mercador',2,73,1),1498,21),(morador('varredor',4,75),1756,23),(gente('dwarf',PAC,'idle',1,77),348,23)):p(a,x,dy)
    p(bloco_de_obra(40,24,5),1930,13);p(bloco_de_obra(28,18,7),1958,17);saidas(c,140);arruma(c)
    return fecha(c,[['vento',1024,1500,.5]],rod([(pedregulho(110,32,161,PRETO),160,9),(pedregulho(80,24,163,PRETO),700,8),(pedregulho(120,36,165,PRETO),1250,10),(pedregulho(90,26,167,PRETO),1560,8)]),'e6dcb4','f8f0d0','ece6ca c4c8a8',poeira_(),('0c1418','fff4c8'))
def pedra2():
    c=cena('pedra2',47,[(-80,90,-8),(420,130,-7),(980,150,-6),(1600,130,-7),(2090,80,-9)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,p,216)
    p(casa(C.igreja(),81),980,7);p(de_pedra(C.poco(),83),620,13);p(arvore_(11,108,32),780,10);p(arvore_(13,100,30),1200,10)
    p(casa(C.barraca(84,141,C.T_VER,C.REB[2:],[C.FRUTA,C.FRUTA,C.PEIXE],pende=('alho','erva','linguica')),91),322,12);p(casa(C.barraca(74,143,C.T_AZU,C.REB[2:],[C.PEIXE,C.PEIXE],pende=('peixe','peixe','peixe'),telha=C.T_OCR),93),440,13)
    p(casa(C.arco_da_rua(),95),1620,8);p(de_pedra(C.caixote(9),97),536,16);p(de_pedra(C.barril(11),99),1390,15);p(de_pedra(C.lampiao_da_rua(78,9)[0],101),1440,14);p(bloco_de_obra(46,26,11),1500,13);p(bloco_de_obra(30,18,13),1476,17)
    for a,x,dy in ((gente('w_centaur',PAC,'walk',2,103),1322,22),(gente('monk',MON,'walk',2,105,1),700,23),(gente('clerig',CLE,'walk',4,107,1),872,24),(morador('feirante',3,109),392,22),(gente('dwarf',PAC,'walk',1,111,1),1118,24),(morador('guarda',5,113),250,19),(gente('arch',ARC,'attack',6,115),1780,20),(morador('crianca',9,117,1),668,26),(morador('samurai',3,119),1690,21)):p(a,x,dy)
    p(bloco_de_obra(38,22,15),1880,13);saidas(c,240);arruma(c)
    return fecha(c,[['vento',1024,1500,.5]],rod([(pedregulho(100,30,171,PRETO),420,9),(pedregulho(120,36,173,PRETO),1010,10),(pedregulho(84,26,175,PRETO),1480,8)]),'e6dcb4','f8f0d0','ece6ca c4c8a8',poeira_(),('0c1418','fff4c8'))
def pedra3():
    X=1250;c=cena('pedra3',73,[(-80,90,-8),(300,120,-7),(780,100,-7),(X,170,-5),(1700,110,-7),(2090,80,-9)]);p=lambda a,x,dy:c.poe(recorta(a),x,dy);comum(c,p,316,X)
    p(gigante_inacabado(),X,10);p(andaime(64,168,5),X-104,12);p(andaime(56,122,7),X+104,13);p(emenda(mao_de_pedra(5,1.),121,4),X-216,12);pedras_no_pe(p,X-216,64,125,PG,14,(12,24),5)
    p(colosso_deitado(),X+224,15);pedras_no_pe(p,X+226,130,123,PG,18,(14,28),5)
    for i,(x,w,h,dy) in enumerate(((180,60,34,10),(226,44,26,14),(204,38,22,8),(360,70,40,9),(420,40,24,15),(600,56,32,10),(1760,64,36,10),(1810,44,26,15),(1786,36,22,7),(1900,52,30,11))):
        p(bloco_de_obra(w,h,130+i),x,dy)
    p(bloco_de_obra(44,24,150),188,-22);p(bloco_de_obra(50,28,152),372,-28);p(andaime(52,96,9),520,11);p(arvore_(17,100,28),760,10);p(casa(C.torre_redonda(44,96,9,cone=58),153),860,8)
    for a,x,dy in ((gente('dwarf',PAC,'attack',2,155),470,18),(gente('viking',KIT,'attack3',1,157),648,18),(gente('w_cyclops',PAC,'idle',0,159,1),1690,17)):p(a,x,dy)
    saidas(c,340,(-1,));p(casa(C.torre_redonda(56,110,13,cone=64),161),2060,9);arruma(c);c.LZ+=[[X,-90,150,'#c89838'],[X,34,170,'#a87c2c',.26],[X-216,-20,70,'#a87c2c']]
    return fecha(c,[['vento',1024,1500,.5]],rod([(pedregulho(110,34,181,PRETO),110,10),(pedregulho(90,26,183,PRETO),680,8),(pedregulho(100,30,185,PRETO),1560,9)]),'e6dcb4','f8f0d0','ece6ca c4c8a8',poeira_()+[('brasa',14,['fce48c','e8b440'],-112,150)],('0c1418','fff4c8'))
if __name__=='__main__':roda_vivo('pedra',[pedra1,pedra2,pedra3],'Cidade de Pedra (quest do nível 20).')
