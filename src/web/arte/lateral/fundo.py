# Profundezas de Vorgath (andar 8, 180-220): o que há embaixo do Trono de Hades. Três trechos, cada um com a sua luz:
# fundo1 Ossário dos Condenados (gruta de osso, vela e lava funda), fundo2 Bosque da Chama Azul (árvores queimadas, fogo de enxofre) e
# fundo3 Cozinha do Diabo (fornalha, caldeirões e correntes). Usa os pincéis de vorgath.py; do pacote Hell ($RP_HELL, fora do Git) vêm
# o esqueleto do pergaminho, os crânios com vela, a árvore dos condenados e o caldeirão, refeitos no tamanho da cena.
from vorgath import *
import vorgath as VG
P_OSC=pal('1a1014 33222a 553c3e 7e6054 a88a6e cdb292 ead8b8');P_PED=pal('1c1518 2e2429 43363c 5b4b50 756367 907d7e ab9896 c4b2ac');P_POE=pal('3c3034 544448 6e5c5c 887470 a28e84 bba89a d2c2b0')
P_RO4=pal('0d080b 190f14 2a1a20 3e272d 57383c 74504e 94705f b89478')
MEM='GandalfHardcore The Damned Enemies and NPCs/Memento Mori Skeleton.png'
def cranio_grande(f,seed,p=None):
    """o crânio do pacote (o que queima), sem a chama, em cor de osso"""
    from dungeon import amplia
    a=arq('GandalfHardcore The Damned Enemies and NPCs/Burning Skull blue.png')[0:64,0:64];R,G,B_=[a[...,i].astype(int) for i in range(3)];m=(a[...,3]>0)&(B_>R+34);a=a.copy();a[m]=0;a=maior(recorta(a),1);a=troca(a,P_OSC,0,1) if f==1 else amplia(a,f,P_OSC if p is None else p,seed,.10,.16,.5);return a
def monte_de_cranios(w,h,seed,p=P_OSC,grande=()):
    """caveiras empilhadas: as de trás escuras, as da frente na luz. grande=[(x,y do pé,fator)] crava crânios do tamanho de um homem"""
    from dungeon import caveira
    r=random.Random(seed);C=[caveira(p,0),caveira(p,1)];C+=[vira(q) for q in C];o=vazio(w,h);u=np.arange(w)/(w-1.);a=(h-9)*np.sin(np.pi*u)**.62*(.80+.28*linha(w,30,seed,3));L=[];dentro=np.arange(h)[:,None]>=h-a+4;o[dentro]=[*p[0],255]
    for x in range(-2,w-6,2): # o miolo cheio até o chão: nenhum buraco por onde se veja o fundo
        for _ in range(1+int(a[min(w-1,max(0,x+5))]/26)):L.append((h-r.random()**.9*a[min(w-1,max(0,x+5))],x))
    for x in range(-1,w-8,7):L.append((h-a[min(w-1,x+5)],x))
    for y,x in sorted(L):
        f=.50+.50*min(1,(y-(h-a.max()))/max(1,a.max()));q=escuro(C[r.randrange(4)],min(1,f*r.uniform(.84,1.08)));cola(o,q,x,int(y)-9)
    for x,y,f in grande:g=cranio_grande(f/2.,seed+x,p);base(o,g if x<w/2 else vira(g),x,y)
    return contorna(o,'0d080b')
def parede_de_cranios(w,h,seed,vaos,p=P_RO4,osso=P_OSC):
    """muralha do ossário: pedra talhada com arcos cegos cheios de caveira até o alto e a crista em ruína. vaos=[(x do meio, meia largura, altura)]"""
    from dungeon import alvenaria,ossario,musgo_em
    yy,xx=np.mgrid[0:h,0:w].astype(float);cr=14+20*linha(w,46,seed,3)+(linha(w,9,seed+1,2)-.5)*9;b=np.minimum(xx,w-1-xx);cr2=cr+np.clip(30-b,0,30)*2.4*(.6+.8*ruido(w,h,8,8,seed+2));m=(yy>=cr2);v=np.zeros((h,w),bool)
    for x,l,a in vaos:R=a-l*1.15;dy=np.clip((h-R)-yy,0,None);v|=(np.abs(xx-x)<l*np.sqrt(np.clip(1-(dy/(l*1.35))**2,0,1)))&(yy>h-a-l*.4)
    o=alvenaria(m&~v,seed+3,p[1:],(13,20),(24,46),.24,4.,.06,.02);os_=ossario(w,h,seed+4,osso,p);d=nd.distance_transform_edt(v);k=np.clip(.40+.60*np.clip(d/16.,0,1),0,1)*np.clip(.72+.40*(yy/h),0,1.05);z=v&m;o[z]=os_[z];o[z,:3]=np.clip(o[z,:3]*k[z][:,None],0,255).astype(np.uint8)
    for x,l,a in vaos: # aduelas claras em volta do arco
        q=nd.binary_dilation(v&(np.abs(xx-x)<l+4),iterations=7)&~v&m;an=np.arctan2(yy-(h-a+l),xx-x);t=.62+.22*((np.floor(an*l/9)%2)-.5)-.25*(xx-x)/(l+8)*.5+(ruido(w,h,5,5,seed+int(x))-.5)*.3;j=(np.abs((an*l/9)%1-.5)>.44)&(yy<h-a+l)|((yy%13<1)&(yy>=h-a+l));o[q]=tinta(np.clip(np.where(j,.12,t),.03,.97),p[2:],.14)[q]
    musgo_em(o,seed+6,P_POE[2:],.34,(1,5));trinca(o,seed+7,p,int(w/40),comp=(12,40));return contorna(o,'0d080b')
def altar_do_tempo(seed):
    """o esqueleto do pergaminho e da ampulheta, do pacote, do tamanho de uma casa, debruçado num altar de pedra"""
    from dungeon import amplia,alvenaria
    a=arq(MEM)[0:96,0:128];ys,xs=np.where(a[...,3]>0);a=a[ys.min():ys.max()+1,xs.min():xs.max()+1];o=amplia(a,1.10,P_OSC,seed,.08,.16,.5);h,w=o.shape[:2]
    H=20;W=w+36;t=vazio(W,h+H-6);yy,xx=np.mgrid[0:H,0:W].astype(float);m=(np.abs(xx-W/2)<W/2-3-(yy<8)*0-np.where(yy>7,7,0)+np.where(yy>H-9,6,0));q=alvenaria(m,seed+1,P_RO4[2:],(11,14),(26,50),.2,2.,.05,0);z=m&(yy<7);q[z]=tinta(np.clip(.78-.05*yy-.0016*xx+(ruido(W,H,9,3,seed+2)-.5)*.3,.05,.97),P_RO4[2:],.14)[z];z=m&(yy>=7)&(yy<10);q[z,:3]=(q[z,:3]*.55).astype(np.uint8);cola(t,contorna(q,'0d080b')[:H],0,h-6);cola(t,o,18,0);return t
def ampulheta_viva():
    """areia que cai na ampulheta: só a diferença entre os quadros do pacote não aparece no tamanho novo; aqui um fio claro"""
    n=6;o=vazio(5*n,16)
    for q in range(n):
        for y in range(16):
            if (y+q*3)%5<3:o[y,q*5+2,:3]=pal('f8dc94')[0] if (y+q)%4 else pal('fff4c8')[0];o[y,q*5+2,3]=255
    return o
def gaiola(h,seed):
    """gaiola de ferro na ponta da corrente, com os ossos de quem ficou"""
    from dungeon import corrente
    g=peca('cage') if 'cage' in atlas()[1] else None
    w=40;o=vazio(w,h);k=corrente(h-58,pal('0b090d 26222a 504a52 928c90'));cola(o,k,w//2-5,0);y0=h-60;yy,xx=np.mgrid[0:h,0:w].astype(float);X=xx-w/2+.5
    for x in (-15,-9,-3,3,9,15):tubo(o,[(w/2+x*.35,y0+6,1.5),(w/2+x,y0+15,1.5),(w/2+x*1.05,h-5,1.5)],P_FER,seed+x,casca=.2,fios=1)
    for y,l in ((y0+15,17),(h-26,18),(h-5,18)):z=(np.abs(X)<l)&(np.abs(yy-y)<2);o[z]=tinta(np.clip(.6-.16*(yy-y)-.012*X,.05,.97),P_FER,.1)[z]
    from dungeon import caveira
    b=vazio(w,h);cola(b,caveira(P_OSC,1),12,h-17);tubo(b,[(8,h-7,1.6),(30,h-8,1.6)],P_OSC,seed,casca=.2);tubo(b,[(24,h-20,1.4),(29,h-7,1.4)],P_OSC,seed+1,casca=.2);cola(o,b,0,0,atras=True);return contorna(o,'0b090d')
def velas_do_cranio(c):
    """devolve (põe, lista): crânios com vela do pacote, vivos, com a luz no chão"""
    vq=velas_q();VQ=[]
    def V(x,dy):VQ.append((vq,6,x,dy,8,x%5));c.LZ.append([x,dy-44,34,'#ff9a3a']);c.LZ.append([x,dy+4,38,'#ff9a3a',.36]);c.sombra(vq[:,:vq.shape[1]//6],x,dy)
    return V,VQ
def fundo1():
    import ceus as CE,nerethis as NE
    from dungeon import indexa,caveira
    from pecas import gasta,deita
    c=Palco('fundo1','3c121a','0b0709');c.im['*quadros']=QUADROS;AR='5e1e24';p=c.poe;REP=1408
    c.camada('ceu',CE.firmamento('0b0609 1c0c12 34121a 541c22 7c2c2a a84634 cc6c44 e8a068',1823,1.25,.05),.03,-292)
    # a gruta: boca de luz ao longe, teto de pontas, colunas que ligam tudo
    c.camada('teto1',indexa(NE.tetos(1024,230,1831,P_RO4[1:],'7a2c2c',.42,22,(26,96),54),20),.08,-292);c.camada('colunas1',indexa(NE.colunas(1024,250,1833,P_RO4[1:],'7a2c2c',.46,6,(12,26)),20),.12,-256);c.nevoa(.16,-110,90,'e07a44',.26,4,1835)
    LV=pal('7a2018 a8301a d85420 f08a34 fcc060 fff0a8');q1=queda(12,86,1841,LV,8,topo=2,larga=1.1,fios=(2.4,30),veloz=1,espuma=.6);c.quadros([(q1,8,250,-70,8),(q1,8,640,-76,8,4),(q1,8,905,-66,8,2)],.16,1024)
    m=vazio(REP,160)
    for x,w,h,s,v in ((180,330,120,51,((70,26,74),(165,30,84),(262,26,72))),(700,300,104,53,((80,26,66),(214,28,72))),(1150,340,126,55,((72,28,80),(170,32,92),(272,26,74)))):base(m,nevoa(parede_de_cranios(w,h,s,v),AR,.40),x,158,True)
    c.camada('ossario',indexa(m,40),.40,-140);c.nevoa(.5,-62,60,'c8583a',.24,-5,1837)
    T,ped_=estrada_de_cinza(LARG,CHAO+BARRA,1851,P_PED,P_POE,PASSA(-1,88,52)+PASSA(1,88,52),mostra=.62);c.terra=T;ossos=[troca(recorta(peca('dead_Bones_shadow1_%d'%k)),P_OSC[1:],0,1) for k in (1,2,5)]*2+[caveira(P_OSC[:6],0),caveira(P_OSC[:6],1)]*2;ossos=[contorna(a,'2a1e22')[:int(a.shape[0]*k)] for a,k in zip(ossos,(.9,.8,.7,1,.8,.6,.62,.8,.7,1))];CE.espalha(c,~ped_,ossos,1857,34,(16,168));corte(T,172+BARRA,P_RO4[:6],'0b0709',1846);longe_no_ar(T,'6a2a28',.34);CE.sombra_da_frente(T,-BARRA,.30)
    SX=pal('2a1014 5a1e18 9a3a1c dc6a28 f8a850');MT=pal('180e12 281a1f 3a272c 4f383c 684c4c 82655e 9c7e70');CR=pal('3a2428 5c4240 836654 a88c70 cbb090')
    ag=lambda w,h,sd:nevoa(pico(w,h,sd,P_RO4,3,CR),'4e1a20',.18);mc=lambda w,h,s,g=():monte_de_cranios(w,h,s,P_OSC,g)
    rio,yb,cr=rio_novo(c,[(-144,-42),(80,-40),(260,-34),(420,-36),(560,-44),(760,-46),(960,-38),(1072,-34),(1200,-38),(1400,-46),(1560,-44),(1712,-34),(1860,-40),(2192,-42)],[(-144,-8),(80,-6),(260,-9),(420,-7),(560,0),(760,2),(960,-6),(1072,-8),(1200,-6),(1400,1),(1560,0),(1712,-8),(1860,-4),(2192,-6)],8401,[(336,88,-54),(1072,86,-55),(1712,86,-56)],P_RO4,MT,SX,CR,
        pedras=((-40,-22,8),(140,-18,8),(480,-22,8),(620,-26,7),(1260,-20,8),(1470,-24,7),(1880,-20,8),(1990,-26,7)),longe=[(nevoa(mc(110,40,61),AR,.22),-30,2,None),(ag(90,54,63),210,2,None),(nevoa(mc(120,46,65),AR,.22),500,2,None),(ag(80,50,67),930,2,None),(nevoa(mc(130,44,69),AR,.22),1270,2,None),(ag(96,56,71),1590,2,None),(nevoa(mc(110,38,73),AR,.22),1930,2,None)],alt=(8,15),fios=.05)
    CE.luz_na_crista(c,yb,'f0a060',.42);g=c.grupo();g2=c.grupo();V,VQ=velas_do_cranio(c);BL=lambda w,h,s,gi=0:contorna(bloco_(w,h,s,P_RO4[1:],gi),'0d080b')
    # marco: a muralha do ossário, com as velas ao pé
    sombra_larga(c,150,12,150,8);p(parede_de_cranios(300,232,1871,((62,32,112),(150,38,146),(240,31,108))),130,11);p(mc(120,34,75),14,16);p(mc(96,26,77),258,15);V(66,19);V(190,18);p(BL(24,15,5,8),112,22)
    # o monte de caveiras com a árvore
    p(mc(190,66,79,((52,60,2.6),(132,64,3.0))),500,11);V(596,14);p(mc(70,20,81),420,15)
    # marco: o altar do tempo
    XA=800;sombra_larga(c,XA,15,150,9);alt_=altar_do_tempo(1881);p(alt_,XA,15);p(mc(92,28,83),XA-120,17);p(mc(110,30,85,((60,27,2.0),)),XA+122,18);V(XA-88,23);V(XA+84,22);braseiro(c,XA-176,14,'v',.8,50,cor=lambda a:troca(a,P_FER,.02,.95));braseiro(c,XA+190,14,'v',.8,50,cor=lambda a:troca(a,P_FER,.02,.95))
    # marco: a segunda muralha, com o portal para o bosque
    sombra_larga(c,1400,12,170,8);p(parede_de_cranios(380,220,1891,((60,30,104),(150,36,132),(246,36,140),(328,28,98))),1392,11);p(mc(130,40,87,((84,36,2.4),)),1256,16);p(mc(120,32,89),1536,16);V(1330,18);V(1452,18);p(BL(30,18,7,-9),1392,22)
    p(mc(150,56,91,((92,50,2.6),)),1886,11);V(1816,14);p(ag(84,74,93),1962,8);p(mc(80,24,95),1960,15)
    for x,h in ((332-96,150),(690,128),(1012,140),(1612,150),(1770,120)):g.pendura(gaiola(h,x),x,-176,[0,h,2.6,3,0])
    for x0,x1,y,d,b in ((250,440,-120,40,16),(960,1230,-96,-34,20),(1590,1800,-104,30,18)):k,A,M=corrente_gigante(x1-x0,b,d,x0,P_FER);g.pendura(k,(x0+x1)//2,y+A,[0,k.shape[0],1.4,3,0])
    c.fecha();passagem3(c,-1,g2);c.fecha();corredor_de_costelas(c,1,g2,lambda w,h,s:mc(w,h+6,s));c.fecha();c.im['plano']=c.plano;c.fixo('chao',c.terra,-MARGEM,-BARRA)
    c.manchas(-40,210,'ffa860',.12,14,1865,64,.56,1);c.manchas(4,168,'160a10',.22,-18,1867,64,.55,0);gc=c.grupo();tu=[junco(7+i*2,1880+i,pal('1c1216 32221f 54402f 7e6446 a88e66'),None,6,13) for i in range(4)];crista(c,gc,yb,cr,tu[:3],1883,(16,38));ordena(c,gc,g,g2);c.quadros(VQ)
    c.LZ+=[[x,-60,70,'#c8501c'] for x in (150,1400)]+[[XA,-40,84,'#d8702a']];miudos(c,1885,pal('1a1014 2c1e20 463432 66504a 8a7262'),yb,lambda x:x<2300,n=40,alto=13,alt=(2,7),dens=.34,desvio=1.8);c.op('h',c.FG);c.op('l',c.LZ);bolhas(c)
    ES=pal('070508 100a0d 1c1217 2a1c22 3e2c32');c.camada('rodape',rodape(1700,1875,ES,dens=.10,extra=[(troca(mc(230,30,3),ES,0,1),260,6),(troca(mc(140,38,5),ES,0,1),360,8),(troca(mc(280,28,7),ES,0,1),980,6),(troca(mc(120,34,9),ES,0,1),1100,8),(troca(mc(170,28,11),ES,0,1),1480,6)]),1.2,142,frente=True);c.camada('alto',beiral(REP,70,1877,ES,[(120,90,34),(520,60,22),(900,96,38),(1240,60,20)]),1.15,topo=True,frente=True)
    c.nevoa(1.05,6,172,'a04a34',.12,14,1888,frente=True);c.nevoa(1.0,-84,130,'d0643a',.18,10,1889,frente=True);c.solta('brasa',46,['ffe28a','ff9a3a','c83a1a'],-110,150);c.solta('poeira',44,['c8b49e','8a7262','e8d8c0'],-110,150);c.op('e','bando',19,-98,'#12060a',10);c.op('e','pedra',11,-120,['#1a1014','#74504e','#ffd342','#ff9718'],560,80,-24)
    c.sons=[['lava',60,300,.4],['lava',560,300,.45],['lava',1430,300,.45],['lava',1950,330,.4],['fogo',-39,130,.4],['fogo',XA,240,.45],['fogo',2084,130,.4],['vento',1024,1400,.55]];return CE.enxuga(c)
# ---------- Bosque da Chama Azul ----------
P_AZ=pal('061026 0c2c5e 1450a4 2c84e4 64bcff b4e6ff f2fcff');AZUL=dict(p='040a1c 08183c 0c2658 103a7c 1452a4 1a6ccc 2688e8 48a8fa 80caff b8e6ff eefaff'.split(),e=['eefaff','80caff'],v=[9,15],f=1,q=1)
P_CARV=pal('07080d 10131c 1c212e 2c3344 424b60 5e6a82 8492a8 aebccc');P_CZA=pal('20242e 2f3542 434b5b 5b6576 768292 96a2b0 b8c4ce d8e2e8');P_PLZ=pal('151822 252a38 393f50 4f576a 687286 858fa2 a5aebe c6cedA'.lower())
def fogo_azul():
    """labareda azul do pacote, 6 quadros"""
    a=np.array(Image.open(B+'Blue fire sheet.png').convert('RGBA'));a[...,3]=np.where(a[...,3]>120,255,0);a[a[...,3]==0]=0;return a
def arvore_queimada(w,h,seed,p,inc=0.,prof=4,r0=None):
    """tronco em carvão, sem folha, galho quebrado em ângulo"""
    o=vazio(w,h);r=random.Random(seed);r0=r0 or h*.052;tubo(o,[(w*.5,h+2,r0*1.7),(w*.5+inc*.1,h*.86,r0*1.1),(w*.5+inc*.4,h*.60,r0*.92)],p,seed,casca=.8,fios=5)
    for s,b in ((-1,.8),(1,1.)):tubo(o,[(w*.5,h*.94,r0*.9),(w*.5+s*r0*1.6*b,h*.975,r0*.6),(w*.5+s*r0*3.0*b,h+1,1.4)],p,seed+3+s,casca=.7)
    galhos(o,w*.5+inc*.4,h*.61,-1.5708+inc/float(h)*1.4,h*.27,r0*.88,p,seed+7,prof,.62);trinca(o,seed+9,p,3,comp=(8,24));return o
def condenada_colossal(seed,f=2.0):
    """a árvore dos condenados do pacote refeita do tamanho de uma torre, com as cores dela; devolve a peça e as pontas onde o fogo pega"""
    from pecas import cresce
    a=recorta(arv_d());o=cresce(a,f,seed,11,.05,'06070c');h,w=o.shape[:2];o=tingida(o,'2c84e4',.20,int(h*.30),int(h*.95))
    L=o[...,:3].astype(float).mean(-1);yy=np.arange(h)[:,None];z=(o[...,3]>0)&(L<44)&(yy>h*.48)&(yy<h-4)&(ruido(w,h,4,9,seed+2)>.60);z=nd.binary_opening(z,iterations=1);o[z,:3]=P_AZ[4];d=nd.binary_dilation(z,iterations=1)&(o[...,3]>0)&~z;o[d,:3]=P_AZ[2]
    return o,[(int(x*f),int(y*f)) for x,y in ((30,2),(13,9),(4,22),(40,15))]
def tronco_oco(seed):
    """toco gigante aberto por dentro: a casca em cordões e o fogo de enxofre no oco"""
    from bosque import colosso,pe_solto
    a=colosso(260,190,seed,P_CARV,54,9,.80,.6,claro=1.1,breu_=.42,nos=2);h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(float);cr=26+18*linha(w,14,seed,3)+(np.abs(xx-w/2)/7.)*0;z=yy<cr;a[z]=0
    b=quebra(((xx-w/2-4)/21.)**2+((yy-h+58)/42.)**2<1,seed+3,4,9)&(a[...,3]>0);d=nd.distance_transform_edt(b);t=np.clip(.18+.70*(yy-(h-100))/92.+(fbm(w,h,9,13,seed+4,3)-.5)*.5-.16*(d<4),.02,.99);a[b]=tinta(t,P_AZ,.3)[b];e=nd.binary_dilation(b,iterations=3)&~b&(a[...,3]>0);a[e,:3]=np.clip(a[e,:3]*.6+P_AZ[3]*.5,0,255).astype(np.uint8);return pe_solto(a,seed+5,10)
def cristal_de_enxofre(w,h,seed):
    """agulhas de enxofre azulado que nascem da fumarola"""
    import ceus as CE
    return CE.cristais2(w,h,seed,P_AZ[1:],7)
def fundo2():
    import ceus as CE
    from dungeon import indexa
    c=Palco('fundo2','0c1a38','05070d');c.im['*quadros']=QUADROS;AR='1c3c66';p=c.poe;REP=1408;D_='GandalfHardcore Hell background dark/'
    c.camada('ceu',CE.firmamento('04060e 081020 0e1c38 16305a 20487e 326a9e 5894b8 94c0cc',2823,1.22,.05),.03,-292);c.camada('fumo',CE.corre_nuvem(1024,100,2825,pal('0a1224 14233e 21385c 34547c 5480a0'),5,(240,420),(30,58),luz=(.0,.95)),.05,-214,6.0)
    c.camada('longe',troca(arq(D_+'middle layer.png')[96:270].copy(),pal('16305a 1c3a68 244676 2e5686'),0,1),.10,-160);c.nevoa(.12,-96,70,'5894c8',.30,4,2827)
    def mata(w,h,L,p_,cor_,f,s):
        o=vazio(w,h)
        for i,(x,H,inc) in enumerate(L):base(o,nevoa(arvore_queimada(int(H*1.1),H,s+i*7,p_,inc,3),cor_,f),x,h-r_.randrange(0,5),True)
        return o
    r_=random.Random(2829);c.camada('mata1',indexa(mata(1024,150,[(60,120,8),(150,92,-6),(300,134,-10),(410,100,6),(560,126,8),(640,88,-4),(790,138,-8),(900,104,8),(985,84,4)],P_CARV,'1c3c66',.58,2831),18),.22,-146);c.nevoa(.28,-80,70,'3c78b0',.30,-5,2833)
    c.camada('mata2',indexa(mata(REP,190,[(90,166,10),(260,120,-8),(470,176,-12),(640,128,8),(860,170,12),(1010,120,-6),(1210,180,-10),(1340,130,8)],P_CARV,'142c50',.34,2841),26),.42,-176)
    LF=[(int(x),-34-int(y),.55,'a',26) for x,y in ()]
    T,pla,br=crosta_de_basalto(LARG,CHAO+BARRA,2851,P_PLZ,pal('12151e 1f2430 2e3544 414a5c 586276 727d90'),pal('030816 081a40 0c3274 1656ae 3090ec 74c8ff d8f4ff'),PASSA(-1,88,58)+PASSA(1,88,58),acesas=.46);c.terra=T
    # a brasa das frestas também é azul: o clarão laranja do pincel vira azul
    z=(T[...,0].astype(int)>T[...,2].astype(int)+8);q=T[z].astype(int);T[z,0],T[z,2]=np.clip(q[:,2]*.8,0,255).astype(np.uint8),np.clip(q[:,0]*1.0,0,255).astype(np.uint8);corte(T,172+BARRA,P_CARV[:6],'05070d',2846);longe_no_ar(T,'2c4c74',.36);CE.sombra_da_frente(T,-BARRA,.30)
    SX=pal('0a1a3a 143468 2458a0 4a90d8 98d4ff');MT=pal('0c0f17 161b26 232a38 343d4e 4a5466 667084 848ea0');CR=pal('1c2638 2c3a50 44546c 64768c 8c9cb0')
    ag=lambda w,h,sd:nevoa(pico(w,h,sd,P_CARV,3,CR),'16305a',.24);RC=lambda w,h,s:contorna(rocha(silhueta(w,h,lambda u:(.52+.42*math.sin(math.pi*u*2.3+s)**2)*math.sin(math.pi*min(1,max(0,u)))**.45,s,4,12),s,P_CARV,15,.8,musgo=CR,volume=.7,desce=.45),'06070c')
    rio=Rio([(-144,-42),(80,-38),(300,-36),(520,-46),(760,-50),(900,-42),(1040,-36),(1240,-44),(1440,-50),(1640,-40),(1860,-38),(2192,-42)],[(-144,-7),(80,-6),(300,-8),(520,1),(760,6),(900,-3),(1040,-8),(1240,0),(1440,5),(1640,-5),(1860,-7),(2192,-6)],8501,(3.4,2.6),morros=[(336,84,-54),(1040,86,-55),(1712,84,-56)]);g=c.grupo()
    for a,x in ((ag(96,56,61),-40),(ag(80,44,63),200),(ag(100,60,65),620),(ag(84,48,67),940),(ag(110,58,69),1320),(ag(90,50,71),1560),(ag(100,54,73),1960)):g.poe(a,x,int(rio.yt[int(x)-rio.xa]-14),None)
    lon,y0=beira_longe(rio.W,rio.yt,8512,P_CARV,MT,SX,alt=(8,15),campo=12,fios=.05,pedra=True,pontas=0);c.fixo('margem',lon,rio.xa,y0)
    for q in ((-40,-22,8),(150,-18,8),(470,-22,9),(700,-20,8),(860,-26,7),(1180,-20,8),(1380,-22,9),(1520,-14,8),(1900,-20,8),(2000,-26,7)):rio.pedra(*q)
    c.mapas.append(mapa_de_lava(rio,AZUL,crosta=.60));c.op('a',0);pedras_do_rio(c,rio,P_CARV[:6],CR);yb,cr=nossa_margem(c,[rio],8531,SX,falha=.08,lasca=(P_CARV,16,CR));CE.luz_na_crista(c,yb,'64bcff',.46)
    g=c.grupo();g2=c.grupo();FQ=[];fz=fogo_azul();F=lambda x,dy,n=1:(FQ.append((fz,6,x,dy,9,x%6)),c.LZ.append([x,dy-12,36*n,'#4aa8ff']),c.LZ.append([x,dy+4,34*n,'#4aa8ff',.36]))
    aq=lambda w,h,s,i=0,pr=4:arvore_queimada(w,h,s,P_CARV,i,pr)
    p(aq(150,190,81,10),60,10);p(RC(110,30,83),40,14);F(118,14);p(aq(120,150,85,-8),236,8);p(RC(70,20,87),236,13)
    # marco: a condenada colossal, com fogo nas pontas
    XC=560;sombra_larga(c,XC,14,110,9);cc,PT=condenada_colossal(2871);H,W=cc.shape[:2];p(cc,XC,14);p(RC(120,34,89),XC-70,17);p(RC(100,26,91),XC+74,18);x0=XC-W//2;y0_=14-H
    for x,y in PT:FQ.append((fz,6,x0+x,y0_+y+7,9,x%6));c.LZ.append([x0+x,y0_+y-6,20,'#2c74c8'])
    c.LZ+=[[XC,-14,40,'#1c5cb0']];F(XC-118,19);F(XC+122,20)
    p(aq(140,176,93,-12),808,9);p(RC(80,24,95),800,14);p(cristal_de_enxofre(60,44,97),880,13);c.LZ.append([880,-8,40,'#4aa8ff'])
    # marco: o toco oco
    XT=1290;sombra_larga(c,XT,15,150,10);p(tronco_oco(2881),XT,16);c.LZ+=[[XT+4,-34,60,'#64bcff'],[XT+4,14,70,'#2c84e4',.36]];F(XT+4,-2,1.4);p(RC(110,30,99),XT-138,16);p(RC(90,24,101),XT+140,17);p(cristal_de_enxofre(54,38,103),XT+196,14)
    p(aq(150,186,105,12),1560,9);p(aq(110,140,107,-6),1640,8);p(RC(100,28,109),1590,14);F(1500,16)
    p(cristal_de_enxofre(70,54,111),1846,13);c.LZ.append([1846,-14,44,'#4aa8ff']);p(aq(140,170,113,-10),1930,9);p(RC(90,26,115),1910,15);F(1790,18)
    c.op('v',[[x,-14,70,16,co,7,12,5] for x,co in ((880,'#2c4c74'),(XT+4,'#34567e'),(1846,'#2c4c74'))])
    c.fecha();MCR=lambda w,h,s:monte_de_cranios(w,h+6,s,P_OSC);corredor_de_costelas(c,-1,g2,MCR);c.fecha();torres_da_fornalha(c,1,g2);c.fecha();c.im['plano']=c.plano;c.fixo('chao',c.terra,-MARGEM,-BARRA)
    l_,n_=nd.label(nd.binary_dilation(br,iterations=6));ce=nd.center_of_mass(br,l_,range(1,n_+1));r=random.Random(5);r.shuffle(ce);c.LZ+=[[int(x)-MARGEM,int(y)-BARRA,28,'#2c84e4',.5] for y,x in ce if y-BARRA<168][:36]
    c.manchas(-40,212,'4aa0ff',.12,11,2865,64,.56,1);c.manchas(4,168,'04060e',.24,-18,2867,64,.55,0);gc=c.grupo();tu=[junco(7+i*2,2880+i,pal('0c1018 18202e 2a3648 445470 6c84a4'),None,6,13) for i in range(4)];crista(c,gc,yb,cr,tu[:3],2883,(12,30));ordena(c,gc,g,g2);c.quadros(FQ)
    miudos(c,2885,pal('0c1018 18202c 2a3444 445062 64748a'),yb,lambda x:x<2300,n=60,alto=15,alt=(2,9),dens=.5,desvio=2.4);c.op('h',c.FG);c.op('l',c.LZ)
    for per,y in ((2.3,0),(3.1,0),(4.7,0)):c.op('e','bolha',per,y,['#1a6ccc','#80caff','#08183c','#eefaff'],0)
    ES=pal('030408 080b12 10141e 1a202c 283040');gl=lambda w,h,s:troca(aq(w,h,s,8,3),ES,0,1);c.camada('rodape',rodape(1700,2875,ES,dens=.30,extra=[(troca(RC(230,30,3),ES,0,1),260,6),(gl(60,46,5),330,8),(troca(RC(260,26,7),ES,0,1),960,6),(gl(50,40,9),1080,8),(troca(RC(170,28,11),ES,0,1),1480,6)]),1.2,142,frente=True)
    alt=vazio(REP,90)
    for x,s,k in ((40,1,1),(520,3,-1),(980,5,1)):t=vazio(300,90);galhos(t,0 if k>0 else 299,2,.18 if k>0 else 2.96,80,3.6,ES,2890+s,4,.5);cola(alt,t,x,0,True)
    c.camada('alto',alt,1.15,topo=True,frente=True);c.nevoa(1.05,6,172,'3a78b8',.14,12,2888,frente=True);c.nevoa(1.0,-84,130,'5aa0e0',.18,9,2889,frente=True);c.solta('brasa',56,['e8faff','74c8ff','2c84e4'],-110,150);c.solta('folha',30,[('5e6a82','2c3344'),('424b60','1c212e')],-110,150);c.op('e','bando',21,-98,'#05070d',10)
    c.sons=[['lava',60,300,.35],['lava',740,320,.45],['lava',1440,320,.45],['lava',1950,320,.35],['fogo',XC,260,.55],['fogo',XT,240,.55],['fogo',2084,150,.4],['vento',1024,1400,.6]];return CE.enxuga(c)
# ---------- Cozinha do Diabo ----------
P_FEQ=pal('090708 151110 26201d 3b332e 554a42 766759 9a8872 c4b092');P_TIJ=pal('140809 29100f 451b16 65291e 863c28 a85434 c87848 e8a86c')
def caldeirao_colossal(f=3.4):
    """o caldeirão do pacote do tamanho de uma casa, com o caldo de lava na boca. Devolve a peça e a caixa da boca (x0,x1,y)"""
    from dungeon import amplia
    a=recorta(arq('GandalfHardcore The Damned Enemies and NPCs/The Devil.png')[448:560,0:96]);o=amplia(a,f,P_FEQ,2951,.12,.16,.55);h,w=o.shape[:2];o=tingida(o,'f0601c',.42,int(h*.52),h);ys,xs=np.where(o[...,3]>0);y=int(ys.min());b=int(5*f)
    yy,xx=np.mgrid[0:h,0:w].astype(float);l=(np.where(o[y+3,:,3]>0)[0]);x0,x1=int(l.min()),int(l.max());cx=(x0+x1)/2.;z=((xx-cx)/((x1-x0)/2.-4))**2+((yy-y-7)/7.)**2<1;t=.62+(fbm(w,h,22,5,2953,3)-.5)*.9;o[z]=tinta(np.clip(t,.05,.99),P_LAVA[2:],.3)[z];e=nd.binary_dilation(z,iterations=2)&~z&(o[...,3]>0);o[e,:3]=P_LAVA[1];return o,(x0,x1,y+7)
def fogueira_larga(w,h,n,seed):
    """fogo de lenha embaixo do caldeirão: línguas largas que dançam, em n quadros"""
    o=vazio(w*n,h);K=pal('7d1409 c8340c f0701c ffa838 ffdc70 fff6bc');yy,xx=np.mgrid[0:h,0:w].astype(float);A=ruido(w,h*2,7,13,seed,True)
    for q in range(n):
        d=(yy+q*(2*h)/n).astype(int)%(2*h);t=A[d,xx.astype(int)];u=(h-yy)/h;b=np.sqrt(np.clip(1-((xx-w/2)/(w/2.))**2,0,1));v=t*1.25+.62*b-u*1.35;m=v>.34;f=o[:,q*w:(q+1)*w];f[m]=tinta(np.clip((v-.30)*1.25,0,.99),K,.3)[m]
    return o
def forno(w,h,seed):
    """boca de fornalha em arco de tijolo queimado, com grade de ferro e o fogo por trás"""
    from dungeon import alvenaria
    W=w+34;H=h+22;yy,xx=np.mgrid[0:H,0:W].astype(float);cx=(W-1)/2;Y=yy-22;v=((np.abs(xx-cx)<w/2)&(Y>=w*.42))|(((xx-cx)/(w/2.))**2+((Y-w*.42)/(w*.42))**2<=1);m=(((np.abs(xx-cx)<W/2-1)&(yy>=W*.36))|(((xx-cx)/(W/2.-1))**2+((yy-W*.40)/(W*.40))**2<=1));o=alvenaria(m&~v,seed,P_TIJ[:7],(7,10),(14,22),.24,2.,.1,.05)
    t=.16+.86*(Y/h)-.26*np.abs(xx-cx)/w+(fbm(W,H,8,16,seed+1,3)-.5)*.6;o[v]=tinta(np.clip(t,.02,.99),P_LAVA,.3)[v]
    for x in range(int(cx-w/2)+5,int(cx+w/2)-2,10):z=v[:,x:x+3];o[:,x:x+3][z]=[*P_FER[2],255];o[v[:,x],x,:3]=P_FER[4]
    for k in (.40,.72):y=int(22+h*k);o[y:y+3][v[y:y+3]]=[*P_FER[1],255];o[y][v[y]]=[*P_FER[4],255]
    e=nd.binary_dilation(v,iterations=5)&~v&m;o[e,:3]=np.clip(o[e,:3]*.7+pal('f0641e')[0]*.34,0,255).astype(np.uint8);return contorna(o,'0c0708')
def parede_da_cozinha(w,h,seed):
    """muro de tijolo preto de fuligem, com contraforte, trave de ferro e o alto comido"""
    from dungeon import alvenaria,musgo_em
    yy,xx=np.mgrid[0:h,0:w].astype(float);cr=10+22*linha(w,54,seed,3)+(linha(w,10,seed+1,2)-.5)*10;b=np.minimum(xx,w-1-xx);cr=cr+np.clip(26-b,0,26)*2.6;m=yy>=cr;a=alvenaria(m,seed+3,P_TIJ[:6],(8,12),(18,30),.26,2.6,.1,.03);k=.62+.36*(yy/h)+(fbm(w,h,60,60,seed+5,3)-.5)*.5
    for x in range(34,w-20,86):z=np.abs(xx-x)<11;k=np.where(z,k*(1.22-.03*(xx-x)),k);k=np.where((xx-x>11)&(xx-x<17),k*.6,k)
    k=np.floor((np.clip(k,.25,1.25)+(bay(h,w)-.5)*.06)*13)/13;a[m,:3]=np.clip(a[m,:3]*k[m][:,None],0,255).astype(np.uint8)
    for y in (int(h*.34),int(h*.72)):z=m&(np.abs(yy-y-(fbm(w,h,80,9,seed+7,2)-.5)*3)<4);t=.56-.07*(yy-y)+(ruido(w,h,9,3,seed+8)-.5)*.3;a[z]=tinta(np.clip(t,.05,.97),P_FER,.14)[z]
    return contorna(a,'0c0708')
def gancho_de_ferro(h,seed,osso=1):
    """corrente com gancho de açougue; osso=1 pendura uma costela"""
    from dungeon import corrente
    k=corrente(h,pal('0b090d 26222a 504a52 928c90'));o=vazio(34,h+30);cola(o,k,13,0);tubo(o,[(17,h-2,2.),(17,h+8,2.2),(13,h+15,2.2),(8,h+13,1.8),(7,h+8,1.)],P_FER,seed,casca=.2,fios=1)
    if osso:t=vazio(34,h+30);[tubo(t,[(8+i*4,h+12+i,1.7),(14+i*4,h+18+i,1.7),(12+i*4,h+27,1.2)],P_OSC,seed+i,casca=.3) for i in range(3)];tubo(t,[(5,h+12,2.),(26,h+15,2.)],P_OSC,seed+9,casca=.3);cola(o,t,0,0,atras=False)
    return contorna(o,'0b090d')
def torres_da_fornalha(c,lado,g):
    """passagem do bosque para a cozinha: duas chaminés baixas de tijolo com a boca acesa e o braseiro no meio. As mesmas medidas nas duas pontas"""
    X=ponta(lado);E=lambda a:a if lado>0 else vira(a)
    for h,x,s,dy in ((112,2040,5,10),(92,2122,7,9),(74,2178,9,8)):
        w=int(h*.40);m=np.zeros((h,w+12),bool);m[:,6:-6]=True;m[:7]=True;m[-9:]=True;from dungeon import alvenaria
        a=alvenaria(m,s*31,P_TIJ[:7],(8,11),(14,22),.24,2.,.1,.03);yy,xx=np.mgrid[0:h,0:w+12].astype(float);z=m&(xx>w*.72);a[z,:3]=(a[z,:3]*.66).astype(np.uint8);b=(np.abs(xx-w/2-6)<w*.20)&(yy>h*.44)&(yy<h*.44+w*.62);a[b]=tinta(np.clip(.2+.9*(yy-h*.44)/(w*.62),.02,.99),P_LAVA,.3)[b];c.poe(E(contorna(a,'0c0708')),X(x),dy);c.LZ.append([X(x),dy-int(h*.42),26,'#ff7a1c']);c.FG.append([X(x),dy-h+2,.5,'v',30])
    q=troca(peca('brazier')[22:],P_FER,.02,.95);x=X(2084);g.poe(q,x,44);c.sombra(q,x,44);c.FG.append([x,44-q.shape[0],.8,'v',50]);c.LZ.append([x,49,46,'#ff9a3a',.36]);f=q[:24];g.poe(f,X(2066),164);c.FG.append([X(2066),164-24,.55,'v',36])
def fundo3():
    import ceus as CE,dungeon_vorgath as DV
    from dungeon import indexa,corrente
    from pecas import gasta,basalto_de_cima,pisado
    c=Palco('fundo3','6a2010','0b0707');c.im['*quadros']=QUADROS;AR='7a2c14';p=c.poe;REP=1408
    c.camada('ceu',CE.firmamento('120706 280c0a 481610 702416 9c3a1c c85a24 ec8a3c fcc46c',3823,1.20,.05),.03,-292);c.camada('fumo',CE.corre_nuvem(1024,110,3825,pal('1c0c0a 341612 542218 7a341e a85024'),6,(260,420),(36,64),luz=(.0,.95)),.05,-226,8.0)
    c.camada('forjas',indexa(DV.forja_longe(1024,220,3831,'8a3218',.44),26),.14,-196);c.nevoa(.2,-90,80,'f07a30',.30,5,3833)
    m=vazio(REP,170)
    for x,w,h,s in ((180,320,124,51),(690,300,108,53),(1160,340,132,55)):base(m,nevoa(parede_da_cozinha(w,h,s),AR,.42),x,168,True)
    for x,w,h,s in ((110,30,40,3),(240,34,46,5),(690,34,44,7),(1090,34,48,9),(1220,30,42,11)):base(m,nevoa(forno(w,h,s),AR,.24),x,162,True)
    c.camada('paredes',indexa(m,48),.42,-150);E1=nevoa(DV.engrenagem(34,16,8,P_FER,3841),AR,.34);E2=nevoa(DV.engrenagem(22,16,8,P_FER,3843),AR,.34);c.quadros([(E1,8,440,-40,7),(E2,8,494,-28,7,4),(E1,8,930,-46,6)],.42,REP);c.nevoa(.5,-62,60,'e86a2c',.22,-5,3837)
    c.terra,_,br=basalto_de_cima(LARG,CHAO+BARRA,3851,pal('1a1513 2a221f 3d332f 534742 6c5f58 877970 a4968a c2b6a8'),pal('1c1412 2e221e 443430 5e4a42 7a6256 987e6e'),P_LAVA[1:],centro=88+BARRA,meia=74,solta=14,falta=.03,fixa=PASSA(-1,88,52)+PASSA(1,88,60));q_=c.terra[br];c.terra=pisado(c.terra,3853,.5,cores=44);c.terra[br]=q_;T=c.terra;corte(T,172+BARRA,P_FEQ[:6],'0b0707',3846);longe_no_ar(T,'8a3a1c',.32);CE.sombra_da_frente(T,-BARRA,.30)
    SX=pal('2a1410 5a2416 9a401c dc6e28 f8ac50');MT=pal('140c0a 241713 38251f 52382e 6c4c3e 886454 a4806c');CR=pal('3a1c14 5e2c1c 86402a b0603c d88c58')
    P_R5=pal('0f0908 1c1210 2e1f1b 443029 5e453a 7c5e4e 9c7c66 c0a084');RC=lambda w,h,s:contorna(rocha(silhueta(w,h,lambda u:(.52+.42*math.sin(math.pi*u*2.3+s)**2)*math.sin(math.pi*min(1,max(0,u)))**.45,s,4,12),s,P_R5,15,.8,musgo=CR,volume=.7,desce=.45),'0b0707');BR=lambda a,f=.30:tingida(a,'f0641e',f,a.shape[0]*.35,a.shape[0]);ag=lambda w,h,sd:nevoa(pico(w,h,sd,P_R5,3,CR),'6a2814',.22)
    rio,yb,cr=rio_novo(c,[(-144,-42),(80,-40),(240,-44),(420,-52),(640,-48),(800,-38),(1000,-42),(1180,-50),(1380,-44),(1560,-50),(1760,-46),(1960,-40),(2192,-42)],[(-144,-6),(80,-4),(240,0),(420,8),(640,4),(800,-7),(1000,-2),(1180,6),(1380,0),(1560,7),(1760,2),(1960,-5),(2192,-6)],8601,[(800,88,-54),(2000,80,-54)],P_R5,MT,SX,CR,
        pedras=((-40,-20,8),(140,-18,8),(330,-18,9),(560,-24,8),(930,-20,8),(1090,-16,9),(1300,-24,7),(1660,-20,9),(1860,-22,8)),quedas=((432,16,-34),(1560,18,-34)),longe=[(ag(90,50,61),-40,2,None),(ag(90,48,63),210,2,None),(ag(80,42,65),700,2,None),(ag(96,54,67),1000,2,None),(ag(90,46,69),1360,2,None),(ag(90,50,71),1830,2,None)],alt=(8,15),fios=.05)
    CE.luz_na_crista(c,yb,'ff9a4a',.46);g=c.grupo();g2=c.grupo();V,VQ=velas_do_cranio(c);Q=[]
    # marco: a parede dos fornos
    XF=212;sombra_larga(c,XF,13,150,9);p(BR(parede_da_cozinha(290,214,3871),.20),XF,11);[(p(forno(w,h,s),x,13,False),c.LZ.append([x,-26,60,'#ff7a1c']),c.LZ.append([x,20,58,'#e8500c',.36])) for x,w,h,s in ((XF-84,44,58,13),(XF,52,70,15),(XF+84,44,58,17))];p(BR(RC(90,24,73)),XF-150,16);p(BR(RC(80,22,75)),XF+148,16)
    cad=DV.cadinho();c.op('p',1,0,[[c.peca(cad,[0,cad.shape[0],1.6,3,0]),432-81,-190]]);Q.append((DV.lavaqueda(12,44,3881),8,432,-24,10))
    p(monte_de_cranios(120,34,77),610,14);p(BR(RC(100,28,79)),540,13)
    # marco: o caldeirão colossal, na fogueira
    XK=1010;sombra_larga(c,XK,18,150,11);k,(x0,x1,yk)=caldeirao_colossal(2.55);H,W=k.shape[:2];Y=8;p(k,XK,Y,False);bx=XK-W//2;c.LZ+=[[XK,Y-H+yk,100,'#ff8a2a'],[XK,16,110,'#e8500c',.36],[XK,0,70,'#ff7a1c']]
    for a,x,dy in ((BR(RC(74,26,81),.5),XK-86,17),(BR(RC(74,26,83),.5),XK+88,17)):p(a,x,dy,False)
    lenha=vazio(170,22)
    for i,(xa,ya,xb,yb_,r) in enumerate(((6,18,96,10,5),(70,9,164,18,5),(24,20,140,19,5.5),(40,12,120,8,4))):tubo(lenha,[(xa,ya,r),(xb,yb_,r)],pal('0c0706 20100c 3a1d14 5a3020 7e4a2e a87048'),3890+i,casca=.7,fios=4)
    p(contorna(lenha,'0b0707'),XK,21,False);FQ_=fogueira_larga(150,40,8,3895)
    c.op('v',[[XK,Y-H+yk-10,120,30,'#5a2a1c',9,12,9],[XK+30,Y-H+yk-6,100,26,'#7a3820',7,15,7],[432,-26,30,8,'#ffb060',4,10,2]])
    # marco: a segunda cozinha, com mesa de carniceiro e a segunda queda
    XM=1400;p(BR(parede_da_cozinha(200,206,3901),.18),XM,10);p(forno(54,72,19),XM,12,False);c.LZ+=[[XM,-30,66,'#ff7a1c'],[XM,20,60,'#e8500c',.36]];p(BR(RC(70,22,85)),XM-104,15);p(monte_de_cranios(100,30,87),XM+104,15)
    c.op('p',1,0,[[c.peca(cad,[0,cad.shape[0],1.6,3,0]),1560-81,-190]]);Q.append((DV.lavaqueda(12,44,3883),8,1560,-24,10,3))
    XG=1770;E3=DV.engrenagem(46,24,8,DV.BRZ,3911);E4=DV.engrenagem(27,16,8,P_FER,3913);tr=vazio(LARG,1) if 0 else None;p(BR(parede_da_cozinha(180,170,3915),.18),XG,9);Q+=[(E3,8,XG-24,-2,7),(E4,8,XG+48,-6,7,4)];p(BR(RC(150,26,89)),XG,14,False)
    for x,h,o_ in ((60,84,1),(330,70,0),(520,96,1),(660,78,0),(850,110,1),(1166,104,1),(1290,80,0),(1500,96,1),(1660,84,1),(1880,100,0)):q=gancho_de_ferro(h,x,o_);g.pendura(q,x,-150,[0,q.shape[0],2.8,4,0])
    for x0,x1,y,d,b in ((XK-190,XK-60,-104,30,14),(XK+60,XK+190,-74,-30,14)):q,A,M=corrente_gigante(x1-x0,b,d,x0,P_FER);g.pendura(q,(x0+x1)//2,y+A,[0,q.shape[0],1.2,3,0])
    V(706,14);V(1210,14);V(1936,14)
    c.fecha();torres_da_fornalha(c,-1,g2);c.fecha()
    b=basalto(110,96,91);fim=[(parede_da_cozinha(150,150,3921),2150,30,None),(BR(RC(120,60,93)),2110,64,None),(BR(RC(130,70,95)),2160,112,None),(BR(RC(120,54,97)),2126,152,None),(BR(RC(110,50,99)),2172,176,None)];barreira(c,c.grupo(),fim)
    c.im['plano']=c.plano;c.fixo('chao',c.terra,-MARGEM,-BARRA);l_,n_=nd.label(nd.binary_dilation(br,iterations=5));c.LZ+=[[int(x)-MARGEM,int(y)-BARRA,20,'#ff6a1a',.45] for y,x in nd.center_of_mass(br,l_,range(1,n_+1)) if y-BARRA<168][:40]
    c.manchas(-40,212,'ff7a2c',.13,12,3865,64,.56,1);c.manchas(4,168,'140806',.22,-18,3867,64,.55,0);gc=c.grupo();tu=[junco(7+i*2,3880+i,pal('1a0e0a 2e1a14 4a2c20 6e4630 9a6a48'),None,6,13) for i in range(4)];crista(c,gc,yb,cr,tu[:3],3883,(18,40));ordena(c,gc,g,g2)
    c.quadros([(FQ_,8,XK,16,11)]+Q);c.quadros(VQ);bo=[(x,-1) for x in ()]
    miudos(c,3885,pal('1a100c 2c1c16 443026 604838 80644e'),yb,lambda x:x<2060,n=30,alto=12,alt=(2,6),dens=.26,desvio=1.6);c.op('h',c.FG);c.op('l',c.LZ);bolhas(c)
    ES=pal('070404 100909 1c1110 2a1b18 3e2a24');c.camada('rodape',rodape(1700,3875,ES,dens=.08,extra=[(troca(RC(230,30,3),ES,0,1),260,6),(troca(DV.bigorna(70,34,5,0),ES,0,1),340,8),(troca(monte_de_cranios(240,28,7),ES,0,1),960,6),(troca(RC(170,28,11),ES,0,1),1480,6)]),1.2,142,frente=True);c.camada('alto',alto_de_correntes(REP,70,3887,ES,[(90,300,34,-14),(760,380,22,16)]),1.15,topo=True,frente=True)
    c.nevoa(1.05,6,172,'b85a2c',.12,14,3888,frente=True);c.nevoa(1.0,-84,130,'e87a34',.20,10,3889,frente=True);c.solta('brasa',80,['ffe28a','ff9a3a','e0501a'],-110,150);c.solta('poeira',30,['8a6a58','5a3a2c','c8a088'],-110,150)
    c.sons=[['lavaqueda',432,240,.6],['lavaqueda',1560,240,.6],['fogo',XF,260,.55],['fogo',XK,330,.7],['fogo',XM,200,.45],['lava',620,280,.45],['lava',1200,280,.45],['lava',1950,320,.4],['fogo',-37,130,.35],['vento',1024,1400,.3]];return CE.enxuga(c)
def bloco_(w,h,s,p,gi):
    from pecas import bloco
    return bloco(w,h,s,p,gi)
if __name__=='__main__':roda_vivo('fundo',[fundo1,fundo2,fundo3],'Arte dos três trechos das Profundezas de Vorgath: gruta, ossário, bosque queimado e fornalha desenhados aqui; o esqueleto do pergaminho, os crânios com vela, a árvore dos condenados e o caldeirão saem do pacote GandalfHardcore Hell, modificados (uso e modificação liberados no jogo; o pacote original não é redistribuído).')
