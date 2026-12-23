# Nerethis: a margem do Estige. Caverna quase sem cor, rio ciano que ilumina de trás, rocha malva do piso original.
import sys
from vida import *
BREU='080b14'
P_LAJE=pal('10131d 1a1e29 232834 2d3440 38414d 46515c 58656e 74838a')
P_MUSGO=pal('0e141d 141d27 1b2932 23373e 2e484c 3f5f5d 5a7f76 86a796')
P_TERRA=pal('140f18 1f1822 2b212b 382b34 48373f 5d474d 7a5f62')
P_ROCHA=pal('0f0c14 1d1620 2f222d 46323d 63464f 855f64 ab7f7e d0a59b')
P_AGUA=pal('0b2230 12384a 1d5468 2f7a8c 54a6b2 93d2d2 d3f2e6')
P_OSSO=pal('1a1a26 34343e 5a5a5e 8a8780 bcb6a4 ece4cc')
AZUL=pal('0f1420 1a2232 283448 3b4b60 54687c 768c9b a2b5bb d4dfdc')
P_FRENTE=pal('0a0810 150f18 221821 33242d 49333c 634850 85666a');P_DENTRO=pal('05070d 0b0d16 14121c 1e1822 2b212b')
def ar(p,cor,f): return (p*(1-f)+pal(cor)[0]*f).round().astype(np.uint8)
def tetos(w,h,seed,p,cor,f,n=26,comp=(20,90),corpo=60):
    """teto de caverna com estalactites. Repete na largura"""
    r=random.Random(seed);b=corpo+(linha(w,120,seed,4,True)-.5)*corpo*.9;b0=b.mean()
    for _ in range(n):
        x=r.randrange(w);c=r.randrange(*comp);l=r.randrange(6,20);d=np.abs((np.arange(w)-x+w//2)%w-w//2);b=np.maximum(b,np.where(d<l,b0*.7+c*np.clip(1-d/l,0,1)**1.3,0))
    yy=np.arange(h)[:,None];m=yy<b;o=escarpa(m[::-1],seed,p,3,7,.2,False)[::-1];return nevoa(o,cor,f)
def colunas(w,h,seed,p,cor,f,n=7,grossa=(14,34)):
    """colunas de rocha que ligam o chão ao teto"""
    r=random.Random(seed);m=np.zeros((h,w),bool);yy=np.arange(h)[:,None]
    for i in range(n):
        x=(i+r.random()*.7)*w/n;g=r.randrange(*grossa);a=g*(.55+1.3*(np.abs(yy/h-.45)*1.7)**2.2)+(ruido(9,h,9,14,seed+i)[:,:1]-.5)*g*.6
        d=np.abs((np.arange(w)-x+w//2)%w-w//2);m|=d<a
    return nevoa(escarpa(m,seed,p,0,6,.0,False),cor,f)
def estalagmite(w,h,seed,p):
    u=np.arange(w)/(w-1);r=random.Random(seed);a=np.zeros(w)
    for k in range(5): c=.12+.76*r.random();l=.10+.13*r.random();a=np.maximum(a,h*(.35+.62*r.random())*np.clip(1-np.abs(u-c)/l,0,1)**1.4)
    a=np.maximum(a,h*.16*np.sin(np.pi*u)**.5);a[0]=a[-1]=0;return escarpa(np.arange(h)[:,None]>=h-a,seed,p,3,6,.5)
def barco():
    """a barca parada, com a lanterna na proa"""
    o=vazio(96,60);p=pal('0f0d18 1c1622 33252b 4d3835 6b5043 8d7058');xx=np.arange(96);prof=40+np.round(9*np.sin(np.pi*np.clip((xx-6)/84,0,1))**.6);borda=36-np.round(16*np.abs((xx-48)/44)**3.2);yy=np.arange(60)[:,None]
    m=(yy>=borda)&(yy<prof+4)&(xx>4)&(xx<92);t=.75-(yy-borda)/22+(ruido(96,60,24,2.4,3)-.5)*.5;o[m]=tinta(t,p,.2)[m];b=m&(yy<borda+2);o[b,:3]=p[5]
    for y in range(6,24):o[y,86,:3]=p[2];o[y,86,3]=255
    for x in range(80,87):o[6,x,:3]=p[3];o[6,x,3]=255
    o=contorna(o,'0f0d18');cola(o,peca('votive')[:14],74,8);return o
EST=dict(p='040b14 071826 0a2636 0e3c4e 15586a 23808e 4aa8b0 86d6d2 c2f2e6 f2fffa'.split(),e=['eafff8','86d6d2'],v=[9,17],b='dffff4',q=1,r=30,k=.9)
P_CAMPO=pal('0c1018 141a24 1c2732 263742 335058 4a7276 74a09c');PF=pal('0d0a12 19131d 281d28 3b2a37 54404a 74585e 9a7876')
def comum(c,seed=0):
    s=ceu(1024,300,'05070d 080b14 0b111c 0f1926 142533 1b3645 26505f 3a7280',seed+3,.10,.35,1.25);c.camada('ceu',s,.03,-292)
    c.camada('teto1',tetos(1024,250,seed+11,P_ROCHA,'10202e',.72,26,(150,235),150),.08,-300)
    c.camada('colunas1',colunas(1024,260,seed+21,AZUL,'1f4453',.62,6,(8,20)),.12,-250)
    c.op('n',.12,-190,150,'#4aa0b0',.13,2,51+seed,64,.50,1) # o clarão do rio passeia na parede do fundo
def paredao(w,h,seed,p,cor,f,base_,var,lista=()):
    """rocha do meio da gruta, por trás do rio, puxada para a cor do ar"""
    m=np.arange(h)[:,None]>=base_+(linha(w,90,seed,4,True)-.5)*var;o=nevoa(escarpa(m,seed+3,p,4,8,.6),cor,f)
    for x,sd,W,H in lista: base(o,nevoa(estalagmite(W,H,sd,p),cor,f+.03),x,base_+18,True)
    return o
def clarao(c,xs,y=-26,r=120,cor='#1c5a6c'): c.op('l',[[x,y,r,cor] for x in xs])
def barca():
    """a barca do Estige em peças: fundo do casco, costado, reflexo e lanterna"""
    W,H=112,52;p=pal('0c0a14 1c1420 33232a 4e3636 6e5244 947256 bc9670');xx=np.arange(W);u=(xx-56)/54.;cima=np.where(np.abs(u)<=1,27-22*np.abs(u)**2.7,H+0.);tras=cima-6*np.sqrt(np.clip(1-(u*1.12)**2,0,1));fundo=27+17*np.sqrt(np.clip(1-u**2,0,1))
    yy=np.arange(H)[:,None];dentro=vazio(W,H);m=(yy>=tras)&(yy<cima+3)&(np.abs(u)<.9);dentro[m]=tinta(.25+.3*ruido(W,H,14,3,5),p[:4],.2)[m];b=m&(yy<tras+2);dentro[b,:3]=p[4];b=m&(yy<tras+1);dentro[b,:3]=p[5]
    for x in (34,56,78): # travessas
        z=(np.abs(xx-x)<3)&(yy>=tras+2)&(yy<cima+1);dentro[z,:3]=p[3];z=(np.abs(xx-x)<3)&(yy>=tras+2)&(yy<tras+4);dentro[z,:3]=p[5];dentro[z,3]=255
    cost=vazio(W,H);m=(yy>=cima)&(yy<fundo)&(np.abs(u)<=1);faixa_=np.floor((yy-cima)/5.);t=.66-.10*faixa_+(ruido(W,H,18,2.2,7)-.5)*.34-.10*np.abs(u);cost[m]=tinta(t,p,.18)[m];z=m&(np.abs((yy-cima)%5)<1)&(yy>cima+2);cost[z,:3]=(cost[z,:3]*.62).astype(np.uint8);z=m&(yy<cima+2);cost[z,:3]=p[5];z=m&(yy<cima+1);cost[z,:3]=p[6]
    for x in (18,37,56,75,94):z=m&(np.abs(xx-x)<1)&(yy>cima+2);cost[z,:3]=p[1]
    # ferro da lanterna, preso na proa
    for i in range(26):
        a=i/25;x=int(round(104+5*math.sin(a*1.5)-13*a**2.2));y=int(round(9-17*math.sin(a*1.75)+2*a));y=max(0,y+9)
        dentro[y:y+2,x:x+2,:3]=p[1];dentro[y,x,:3]=p[4];dentro[y:y+2,x:x+2,3]=255
    return contorna(dentro,'0c0a14'),contorna(cost,'0c0a14')
def poe_barca(c,x,y,deriva=16,per=37.):
    """barca que boia e deriva devagar: barqueiro, remo, lanterna presa na proa e o reflexo que treme por baixo"""
    dentro,cost=barca();h,w=cost.shape[:2];lan=vazio(16,22);v=peca('votive')[:17]
    for i in range(6):lan[i,8,:3]=pal('6e5244')[0] if i%2 else pal('33232a')[0];lan[i,8,3]=255
    cola(lan,v,0,5);alma=peca('spirit00');remo=vazio(40,64)
    for i in range(62):a=i/61;X=int(6+28*a);remo[i,X:X+2,:3]=pal('33232a')[0];remo[i,X,:3]=pal('947256')[0];remo[i,X:X+2,3]=255
    tudo=vazio(w+30,h+34);cola(tudo,dentro,0,34);cola(tudo,alma,38,34+27-alma.shape[0]);cola(tudo,remo,18,6);cola(tudo,cost,0,34);cola(tudo,lan,84,19);linhad=34+38;S=tudo[:linhad][::-1];k=np.arange(S.shape[0])[:,None]/S.shape[0]
    R=S.copy();R[...,:3]=(S[...,:3]*.42+pal('0a2c3c')[0]*.58);R[(S[...,3]<128)|(k*1.25+(fbm(S.shape[1],S.shape[0],16,2.4,5,2)-.5)*1.1>.72)]=0;R=R[:46]
    s=c.peca;corte_=cost.copy();corte_[39:]=0;esp=vazio(w,5)
    for X in range(6,w-8):
        if (X*7)%11>3:esp[1+(X%3==0),X,:3]=pal('c2f2e6')[0];esp[1+(X%3==0),X,3]=255
    X=x-w//2;Y=y-39;ops=[['p',1,0,[[s(R,[0,40,3,4,5]),X,y]]],['p',1,0,[[s(dentro),X,Y]]],['z',[[c.peca_q(np.concatenate([alma,peca('spirit01')],1),2),2,x-w//2+50,Y+28,0,0,9,'#3fc8c0',26]]],
        ['p',1,0,[[s(remo),X+24,Y-28],[s(corte_),X,Y],[s(lan,[0,8,2.6,4,0],[8,13,40,'#ffd84a']),X+84,Y-14]]],['q',1,0,[[c.peca_q(np.concatenate([esp,np.roll(esp,3,1)],1),2),2,X,y-3,2.2]]]]
    c.op('b',1.1,4.6,.2,ops,deriva,per)
def margem_do_estige(c,rio,atras,seed,alt=(9,17)):
    """rocha malva do outro lado, com o clarão do rio no pé"""
    lon,y0=beira_longe(rio.W,rio.yt,seed,P_ROCHA,P_CAMPO,pal('1d1620 3a2a34 5a434c 7a5c62 9c7c7c c0a09a'),alt=alt,campo=12,fios=.35,pontas=30)
    l=lon.copy()
    for X in range(rio.W): # clarão coluna a coluna, porque a linha d'água é curva
        b=int(rio.yt[X]-y0)
        for j in range(12):
            y=b-j
            if 0<=y<l.shape[0] and l[y,X,3] and (j/12.+BAYER[y%4,X%4]*.35)<.62:l[y,X,:3]=(l[y,X,:3]*.62+pal('4aa8b0')[0]*.38).astype(np.uint8)
    cola(atras,l,rio.xa+MARGEM,HOR+y0);c.fixo('margem',l,rio.xa,y0);return l
VAO_N=dict(chao_=((206,16),(216,90),(238,206)),jamba=((354,-24),(330,-8),(316,30),(300,78),(286,130),(270,190),(262,224)))
def gruta_alagada(c,lado,seed):
    """a boca do rio na ponta do trecho: depois da última casa o chão some debaixo da água viva"""
    entrada(c,lado,seed,P_ROCHA,p_frente=P_FRENTE,p_dentro=P_DENTRO,escuro_='05070d',tam=30,**VAO_N)
    W=BOCA_L;H=HOR+CHAO;v=quebra(poligono(W,H,[(x,y+HOR) for x,y in ((206,4),(224,-14),(354,-20))]+[(W,H),(238,H)]+[(x,y+HOR) for x,y in ((238,206),(216,90),(206,16))]),seed+3,5,22);v[:HOR-22]=False
    if lado<0:v=v[:,::-1]
    x=LARG-W if lado>0 else 0;ys=np.where(v.any(1))[0];xs=np.where(v.any(0))[0];m=v[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
    c.plano[:HOR,x:x+W][v[:HOR]]=0;c.plano[HOR:,x:x+W][v[HOR:HOR+28]]=0;c.chao[:,x:x+W][v[HOR:]]=0
    b=nd.binary_dilation(v,iterations=2)&~v
    for alvo,z in ((c.chao[:,x:x+W],b[HOR:]),(c.plano[:HOR,x:x+W],b[:HOR])):
        z=z&(alvo[...,3]>0);alvo[z,:3]=pal('63464f')[0]
    g=Rio.da_mascara(m,x-MARGEM+int(xs[0]),int(ys[0])-HOR,seed+11);g.mapa(vazio(LARG,HOR+28),0,EST,fundo=1.4,raso=3.4,rasura=5,longe=0,m_f=.3);c.mapas.append(g.p);return len(c.mapas)-1
def cinzento(a):return troca(a,AZUL,.0,.9)
def tentaculo(k):a=peca('curse_Tentacle_plant_shadow1_%d'%k);return a,raiz(a,4.2,5,11,.80,.02)
def nerethis1():
    c=Palco('nerethis1',BREU,'06080f');comum(c,100);c.im['quadros']=quadros_do_rio(0,RIO0)
    c.camada('margem1',paredao(1024,130,5,P_ROCHA,'1c3c4c',.46,84,60,((180,1,90,70),(620,2,90,84),(910,3,80,64))),.30,-160)
    c.nevoa(.36,-92,44,'5a9aa6',.34,4,3)
    m=paredao(1408,150,15,P_ROCHA,'142a38',.28,112,64,((300,7,110,96),(980,9,120,110)))
    for x,k in ((520,'fly_Ruins_grass_shadow3'),(1180,'fly_Ruins_grass_shadow1')): base(m,nevoa(troca(peca(k),AZUL,0,.8),'142a38',.42),x,112,True)
    c.camada('perto',m,.52,-170)
    c.terra,_=chao(LARG,CHAO+BARRA,241,P_LAJE,P_MUSGO,tam=15,centro=84+BARRA,meia=52,solta=15,mistura=P_TERRA,poucas=.30,var=.75,gasto=.4);corte(c.terra,170+BARRA,P_ROCHA[:6],'06080f',26)
    # o Estige: largo, do começo ao fim do trecho; entra na gruta alagada à direita
    rio=Rio([(-144,-44),(60,-47),(240,-42),(480,-50),(700,-52),(900,-46),(1080,-42),(1300,-48),(1520,-52),(1760,-46),(2030,-44)],[(-144,-6),(60,-3),(220,-8),(420,-6),(560,3),(720,5),(860,0),(1040,-8),(1220,-8),(1400,-3),(1600,-5),(1800,-4),(2030,-8)],3101,(3.6,2.6))
    atras=vazio(LARG,HOR+28);g=c.grupo()
    def longe_(a,x,d=4,perfil=None):
        y=int(rio.yt[int(x)-rio.xa]-12-d);g.poe(a,x,y,perfil);base(atras,a,x+MARGEM,HOR+y);return y
    for x,s,W,H in ((-60,31,90,60),(170,32,70,50),(405,33,110,72),(905,34,90,58),(1290,35,120,76),(1610,36,80,56),(1850,37,120,80)):longe_(estalagmite(W,H,s,P_ROCHA),x)
    for x,k in ((330,3),(1110,3),(1455,3)):a,pf=tentaculo(k);longe_(a,x,2,pf)
    for x in (560,1530):a=peca('dead_Dead_tree_shadow1_2');longe_(a,x,3,raiz(a,1.4,3,16,.7,0))
    for x,k in ((250,9),(700,1),(760,4),(1380,10)):longe_(cinzento(peca('dead_Grave_shadow1_%d'%k)),x,1)
    margem_do_estige(c,rio,atras,3111)
    for x,y,rx in ((150,-14,9),(186,-24,7),(350,-12,8),(470,-20,8),(845,-10,9),(872,-22,6),(1010,-20,8),(1250,-14,9),(1330,-26,7),(1500,-12,8),(1660,-18,9),(1700,-30,6)):rio.pedra(x,y,rx)
    rio.calmo+=[(660,150,.3)];rio.mapa(atras,0,EST,ceu_=pal('3a7280 1f5464 123c4c 0b2838 071826'),mistura='0a2434',m_f=.44,fundo=1.1,raso=3.6,rasura=6.5,longe=2.6);c.mapas.append(rio.p);c.op('a',0)
    pedras_do_rio(c,rio,PF,P_CAMPO[2:]);clarao(c,range(-40,2100,230))
    # fogo-fátuo por cima do rio e a barca
    fat=np.concatenate([peca('spirit20')[:,:14],vazio(1,1)[:0]],1) if False else None;f0,f1=peca('spirit20'),peca('spirit21');h=max(f0.shape[0],f1.shape[0]);w=max(f0.shape[1],f1.shape[1]);ff=vazio(w*2,h);base(ff,f0,w//2,h);base(ff,f1,w+w//2,h)
    c.alma([(ff,2,300,-26,46,5,23,'#4aa8e8',34),(ff,2,980,-28,60,6,29,'#4aa8e8',34),(ff,2,1560,-24,54,5,26,'#4aa8e8',34)])
    poe_barca(c,668,-10)
    yb=nossa_margem(c,[rio],3121,pal('1d1620 3a2a34 5a434c 7a5c62 9c7c7c c0a09a'),falha=.1)
    p=c.poe;g=c.grupo();sg=lambda W,H,s:estalagmite(W,H,s,P_ROCHA)
    p(sg(150,170,11),-80,6);p(sg(90,80,12),30,8);dt=peca('dead_Dead_tree_shadow1_1');g.poe(dt,130,6,raiz(dt,1.8,4,18,.72,0));c.sombra(dt,130,6)
    lampiao(c,g,238,6);p(peca('dead_Grave_shadow1_9'),282,6);p(peca('dead_Grave_shadow1_1'),322,8);p(peca('dead_Grave_shadow1_17'),362,5)
    p(cinzento(peca('fly_Rock_grass_shadow1')),428,8);T=[tentaculo(k) for k in (1,2,3)];tt=lambda k,x,dy:(g.poe(T[k-1][0],x,dy,T[k-1][1]),c.sombra(T[k-1][0],x,dy))
    tt(2,486,7);p(peca('pier'),536,7);p(peca('pier'),800,7);lanterna(c,566,9);p(peca('curse_Bones_shadow1_2'),752,9);tt(3,846,8)
    # o templo afundado, guardado pelos anjos
    anjo=encurta(troca(peca('olWing'),AZUL,.12,.93),92,104);p(anjo,960,6);p(encurta(maior(troca(peca('ctShrine2'),AZUL,.0,.86)[:127]),25,37),1090,9);p(vira(anjo),1222,6);braseiro(c,1020,11);braseiro(c,1164,11)
    p(sg(120,104,13),1340,6);lampiao(c,g,1420,6);tt(1,1486,8)
    p(cinzento(peca('fly_Ruins_grass_shadow1')),1580,7);p(peca('dead_Grave_shadow1_4'),1640,8);p(peca('dead_Grave_shadow1_10'),1680,6);p(peca('curse_Bones_shadow1_4'),1712,9)
    dt2=peca('dead_Dead_tree_shadow1_2');g.poe(dt2,1770,6,raiz(dt2,1.6,3,18,.72,0));c.sombra(dt2,1770,6)
    c.fecha();n=gruta_alagada(c,1,251);c.f.insert([o[0] for o in c.f].index('a')+1,['a',n])
    c.fixo('chao',c.terra,-MARGEM,-BARRA);c.im['plano']=c.plano;c.op('i','plano',-MARGEM,-HOR);c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is g.o)))
    cap,a=segue(capim(LARG,14,212,P_MUSGO,.8,(3,9)),np.minimum(yb,6)*.8);cap=apara(cap,40,LARG-330);c.faixa('capim',cap,1,a-6,[cap.shape[0]-1,0,2,3,5],32,0,-MARGEM)
    tu=[junco(8+i*2,270+i,P_MUSGO[2:],None,6,13) for i in range(4)];g=c.grupo();r=random.Random(37)
    for k in range(46):x=r.randrange(30,1950);y=r.choice((r.randrange(12,40),r.randrange(136,168)));a=tu[r.randrange(4)];g.poe(a,x,y,raiz(a,2,3,4,1))
    c.op('h',c.FG);c.op('l',c.LZ+[[2010,60,90,'#2f7a8c']])
    c.nevoa(.94,-40,40,'7fc4cc',.22,6,23);c.camada('rodape',rodape(1700,271,pal('06080f 0c121a 131e27 1d2f36 2c4649'),dens=.9),1.2,142,frente=True)
    c.camada('alto',tetos(1408,60,281,pal('06070d 0c0b13 15111b 211925'),'06070d',.0,22,(14,56),10),1.15,topo=True,frente=True)
    c.nevoa(1.0,40,100,'5a9aa6',.12,10,29,frente=True)
    r=random.Random(5);c.op('g',[[x,-112,int(rio.yt[x-rio.xa])+r.randrange(12,34)] for x in range(60,1900,97)]+[[x,-112,r.randrange(20,150)] for x in range(110,1900,173)],'#9adce0',frente=True)
    c.solta('brasa',9,['93d2d2','54a6b2','2f7a8c'],-90,120);c.solta('poeira',10,['93d2d2','5a9aa6'],-100,120)
    c.op('e','bando',21,-84,'#05080e',11);c.op('e','peixe',8,14,['#1a3c4a','#9adcd8','#dffff4'],0);c.op('e','olhos',17,'#7ff0dc',1985,-40,3.2)
    c.sons=[['rio',120,420,.5],['rio',560,420,.5],['rio',1080,460,.5],['rio',1600,420,.5],['barco',668,190,.6],['fogo',1020,130,.4],['fogo',1164,130,.4],['rio',2020,220,.7],['vento',1024,1400,.2]]
    return c
def nerethis2():
    c=Cena('nerethis2',BREU,'06080f',2);comum(c,300)
    r=lago(1400,40,17,P_AGUA);r[...,3]=255;c.camada('rio',r,.20,-36)
    c.camada('quedas',quedas(1500,270,4,((150,34),(470,64),(860,26),(1190,46)),'3a7280'),.22,-272)
    m1=np.arange(120)[:,None]>=92+(linha(1500,80,45,4,True)-.5)*74;c.camada('margem',nevoa(escarpa(m1,48,P_ROCHA,4,8,.6),'1c3c4c',.42),.34,-92)
    c.camada('bruma1',bruma(1200,30,13,'5a9aa6',.7),.42,-30,3,.4)
    m1=np.arange(150)[:,None]>=130+(linha(1900,130,55,4,True)-.5)*90;m=nevoa(escarpa(m1,58,P_ROCHA,4,9,.6),'142a38',.22)
    for x in (300,1010,1500): base(m,nevoa(estalagmite(130,120,x,P_ROCHA),'142a38',.35),x,142,True)
    c.camada('perto',m,.55,-138)
    c.chao,_=chao(LARG,CHAO,341,P_LAJE,P_TERRA,tam=16,centro=80,meia=46,solta=20,mistura=P_MUSGO,poucas=.34,var=.75,gasto=.5)
    corte(c.chao,170,P_ROCHA[:6],'06080f',36)
    # marco: a cripta que afundou no rio
    cr=encurta(peca('crypt'),108,160)[:112];cr=troca(cr,AZUL,0,.86);base(c.plano,cr,1345+MARGEM,HOR-8);cola(c.plano,lago(420,22,45,P_AGUA),1140+MARGEM,HOR-16)
    p=c.poe
    p(peca('curse_Tentacle_plant_shadow1_1'),270,7);p(peca('lamp'),350,6);p(estalagmite(130,150,21,P_ROCHA),440,6);p(peca('curse_Bones_shadow1_2'),516,9)
    # a serpente do rio, só ossos; o dragão de pedra; o rei soterrado
    p(troca(peca('oceano12'),P_OSSO),600,8);p(troca(peca('fly_Rock_grass_shadow2'),AZUL,0,.8),682,8);p(peca('dead_Dead_tree_shadow1_1'),750,6)
    p(peca('brazier'),826,11);p(troca(peca('ctDragon'),AZUL,.02,.9),900,8);p(peca('brazier'),974,11)
    p(troca(peca('fly_Ruins_grass_shadow1'),AZUL,0,.9),1070,6);p(peca('curse_Tentacle_plant_shadow1_3'),1130,8)
    for x in (1190,1500): p(peca('pier'),x,6)
    p(peca('light'),1260,9);p(peca('curse_Tentacle_plant_shadow1_3'),1452,8)
    p(rocha(silhueta(196,82,lambda u:math.sin(math.pi*u)**.6*(.78+.2*math.sin(u*9)),5,6,20),65,P_ROCHA,22,desce=.5),1640,8);p(peca('dusk_dead_Lich_shadow1'),1640,12);p(peca('candles'),1556,11);p(peca('candles'),1722,11)
    p(estalagmite(110,120,23,P_ROCHA),1790,6);p(peca('lamp'),1862,6)
    c.fecha(capim(LARG,14,312,P_MUSGO,.5,(3,8)))
    c.rodape=rodape(1700,371,pal('06080f 0c121a 131e27 1d2f36 2c4649'),dens=.7)
    c.alto=tetos(1500,60,381,pal('06070d 0c0b13 15111b 211925'),'06070d',.0,24,(14,56),10)
    entrada(c,-1,353,P_ROCHA,p_frente=P_FRENTE,p_dentro=P_DENTRO,escuro_='05070d',tam=30,agua=P_AGUA,chao_=((160,16),(190,90),(226,206)),jamba=((354,-24),(322,-8),(304,30),(284,78),(266,130),(248,190),(240,224)))
    entrada(c,1,357,P_ROCHA,fechada=((0,10),(30,-24),(70,-58),(110,-92),(150,-104),(200,-150),(262,-190),(354,-250)),tam=30)
    c.vida=dict(luzes=[[359,-42,40,'#ffd84a'],[1871,-42,40,'#ffd84a'],[1260,-28,26,'#ffd84a'],[826,-48,40,'#3fe0d0'],[974,-48,40,'#3fe0d0'],[1556,-8,24,'#ffc060'],[1722,-8,24,'#ffc060'],[58,60,90,'#2f7a8c']],solta=dict(tipo='brasa',n=14,cores=['#54a6b2','#93d2d2','#2f7a8c']))
    return c
if __name__=='__main__': roda_vivo('nerethis',[nerethis1,nerethis2],'Arte dos dois trechos de Nerethis (margem do Estige), feita com os objetos do atlas do jogo.')
