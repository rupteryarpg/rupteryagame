# Muralhas Vivas: pedra cor de vinho coberta de raiz carmim, que respira. No primeiro trecho, neblina rosada e torres com gárgulas; no
# segundo, luz violeta e os olhos de Kharveth, que piscam e acompanham. O chão é de laje cinza-azulada, para os monstros aparecerem.
from ceus import *
VIN=pal('140810 26101c 3c1a28 562636 743648 944c5a b46c74 d49a98');CAR=pal('1c0810 3c0e1a 641624 8e2230 b83440 dc5650 f48a70');TRA=pal('180a10 381420 5a2430 7a363c 984c4c b46c64 d49c8c');P_LAJ=pal('262c3a 383f50 4c5668 626e80 788698 90a0b0 acbac4 ccd6da');CRO=pal('160c16 281422 3e1e2e 582a3a 743a48 92505a b46e70 d49a90')
PED=pal('1c2030 303648 485062 626c7e 7e8a9a 9ca8b4 bcc6cc dee4e4');OSSO=pal('2a1e26 54444a 84746e b0a08e d6c8ac f0e6cc fffaf0');IR=pal('2c1a0c 6a3c10 a8701c dca838 f8dc70 fffac0');BR=pal('4a2c34 8a6468 bc9c94 dcc8b4 f2e8d4 fffcf0')
LAGO='14060e 260a16 3e1020 5a1a2c 7a2a3a 9e4a50 c88078 f0c0b0'.split();EST=dict(p=LAGO,e=['f0c0b0','c88078'],v=[3,5],b='ffd8c8',r=64,k=.6);SEI=pal('241420 40242e 5e3840 7e5054 a07270 c8a09a')
_SP={}
def pose(k,arq,an='idle',q=0,vira_=0):
    """um quadro cru de um herói ou monstro do jogo, em 1:1"""
    if (k,arq) not in _SP:
        t=open(WEB+'/'+arq,encoding='utf8').read();m=re.search(r'"?\b'+k+r'"?:\{"?w"?:',t);_SP[k,arq]=json.JSONDecoder().raw_decode(t[m.start()+m.group(0).index('{'):])[0]
    u=_SP[k,arq];s=np.array(Image.open(io.BytesIO(base64.b64decode(u['anims'][an]['src'].split(',')[1]))).convert('RGBA'));w=u['w'];h=u['anims'][an].get('h') or s.shape[0];a=s[:h,q*w:(q+1)*w].copy();a[...,3]=np.where(a[...,3]>127,255,0);a=recorta(a);return vira(a) if vira_ else a
KIT,PAC,ADI,ARC,CLE,MON='sprites-kits.js','sprites-packs.js','sprites-additions.js','sprites-arch.js','sprites-clerig.js','sprites-monk.js'
def gargula(seed,p,q=0,v=0,f=1.):a=pose('w_gargoyle',PAC,'idle',q,v);a=petrifica(a,p,seed,5,CRO[4:]) if f==1 else contorna(amplia(a,f,p,seed,contorno=False),'0e0610');return a
def torre(w,h,seed,p,raiz=CAR,fenda=None,ruina=0,torta=0.,tranca=TRA):
    """torre redonda vista de perto: ameias comidas, cornija com sombra, o pé que engrossa e as raízes que sobem por ela.
       ruina: 1 ou -1 arranca o canto de cima desse lado; torta: quanto pende (px por px). h inclui as ameias. Devolve (peça, veias)"""
    M=26;W=w+2*M;H=h+4;yy,xx=grade(W,H);c=W/2+(H-yy)*torta;u0=xx-c;cab=int(h*.21)+4;l=np.where(yy<cab,w*.56,w*.455*(1+.40*np.clip((yy-H*.52)/(H*.48),0,1)**1.5));d=np.floor((u0+w)/(w/5.0)).astype(int);R=random.Random(seed);al=np.array([R.choice((0,0,1,5,11)) for _ in range(24)]);am=(d%2==0);topo=np.where(am,3+al[np.clip(d,0,23)]+u0*.02,14+(ruido(W,2,5,2,seed+1)[0]-.5)*4);m=(np.abs(u0)<l+(ruido(W,H,7,7,seed+2)-.5)*3)&(yy>=topo)
    if ruina:m&=~((u0*ruina>w*.10)&(yy<h*.52-(np.abs(u0)-w*.1)*-.55+(ruido(W,H,9,9,seed+3)-.5)*16)&(yy<h*.62))
    a=alvenaria(m,seed+5,p,(9,14),(16,34),.24,5.,0,.04);u=u0/np.maximum(1,l);g=.44+.76*np.cos((u+.42)*1.18)+(fbm(W,H,50,40,seed+6,3)-.5)*.5-.26*np.clip(yy/H-.3,0,1);g=np.where((yy>=cab)&(yy<cab+7+2*np.sin(u0*.8)),g*.50,g);g=np.where((yy>=cab-5)&(yy<cab-1),g*1.28,g);g=np.floor((np.clip(g,.18,1.45)+(bay(H,W)-.5)*.06)*13)/13;a[...,:3]=np.clip(a[...,:3]*g[...,None],0,255);b=m&~np.roll(m,1,0);a[b,:3]=np.clip(a[b,:3]*1.35+10,0,255)
    if fenda:
        for fx,fy in ((-.10,.42),(.26,.62)):X=int(W/2+fx*w+(H-fy*h)*torta);Y=int(fy*h);a[Y-1:Y+13,X-2:X+4,:3]=p[0];a[Y:Y+12,X:X+2,:3]=pal(fenda)[0]
    cortina_de_raiz(a,m,np.where(m.any(0),m.argmax(0),H),seed+11,tranca,.36,(8,44));V=[];raizes_na_parede(a,m,seed+13,raiz,4 if h>70 else 2,(min(44,int(h*.4)),int(h*.72)+4),(2.4,5.2) if h>70 else (1.6,3.),V);a=contorna(a,'0e0610')[1:-1,1:-1];ys=np.where((a[...,3]>0).any(1))[0];xs=np.where((a[...,3]>0).any(0))[0];return recorta(a),[[(x-xs[0],y-ys[0],r) for x,y,r in P] for P in V]
def estatua(k,arq,an,q,seed,v=0,p=PED,racha=4,lasca=0,musgo=CRO[3:],ini=.10):return petrifica(pose(k,arq,an,q,v),p,seed,racha,musgo,lasca,ini)
def acende_veias(c,L,cores,resp=.85):
    """o brilho das raízes das peças de perto, numa camada só que respira. L=[(peça, veias, x, dy)]"""
    o=vazio(LARG,150);Y=138
    for a,V,x,dy in L:
        h,w=a.shape[:2];b=brilho_das_veias(w,h,V,cores);b[a[...,3]==0]=0;X=int(x)+MARGEM-w//2;y=Y+dy-h;pulsos(c,V,int(x)-w//2,dy-h,1,0,cores,seed=int(abs(x)));s=o[max(0,y):y+h,max(0,X):X+w];q=b[max(0,-y):max(0,-y)+s.shape[0],max(0,-X):max(0,-X)+s.shape[1]];z=q[...,3]>0;s[z]=q[z]
    n=vazio(LARG*2,150);n[:,:LARG]=o;c.op('c','veias',1,-Y,0,.9,resp,0);c.im['veias']=np.roll(o,0,1)
def camada_viva(c,nome,w,h,seed,p,f,y,cor_,n,torres,brechas,alto,raizes,cobre=.55,fenda=None,brilho='8e2230 dc5650 f48a70 ffd0a0',resp=.85,**k):
    """um pano da muralha com o brilho das veias numa segunda imagem, que respira"""
    a,m,tp=muralha(w,h,seed,p,torres,brechas,alto,fenda=fenda,**k);cortina_de_raiz(a,m,tp,seed+21,TRA,cobre,ciclo=True);V=[];raizes_na_parede(a,m,seed+23,CAR,raizes,veias=V);a=indexa(nevoa(a,cor_,n),40);c.camada(nome,a,f,y);b=brilho_das_veias(w,h,V,brilho);b=b*(m[...,None]);b[...,:3]=nevoa(b,cor_,n*.5)[...,:3];c.camada(nome+'_brilho',b,f,y,0,.9,resp);pulsos(c,V,0,y,f,w,'b83440 f48a70 ffd0a0 fff4d8',seed=seed);return m,tp
def chao_de_laje(c,seed,lado,fixo_,laje=P_LAJ,cro=CRO,vin=VIN,terra_='1c2030 2a2f40 3c4354 525a6a 6a7484 84909c a4aeb6',longe=('b07c80',.26)):
    cam=chao_calmo(c,seed,laje,cro[:7],20,longe=longe,tam=36,centro=84+BARRA,meia=58,solta=14,mistura=pal(terra_),poucas=.08,var=.6,gasto=.18,junta=.95,irreg=.65,fixa=fixo_,folhas=[junco(8+i*2,seed+i,cro[2:],None,6+i,11+i) for i in range(3)]);trinca(c.terra,seed+5,laje,40,cam,(16,60));corte(c.terra,172+BARRA,vin[:6],'0a0610',seed+7);y=BARRA+176;c.terra[y:]=indexa(c.terra[y:],14);return cam
def raizes_no_chao(c,cam,seed,n,p=CAR):
    """raízes carmim que saem das beiras e entram pela laje, finas para não esconder o monstro"""
    r=random.Random(seed);o=c.terra;H,W=o.shape[:2]
    for i in range(n):
        cima=r.random()<.55;x=r.randrange(60,W-60);col=np.where(cam[:,x])[0]
        if not len(col):continue
        y=(col[0]-4 if cima else min(col[-1]+4,166+BARRA));a=(1.2 if cima else -1.2)+(r.random()-.5)*1.6;P=[(x,y,r.uniform(1.6,2.6))];L=r.randrange(4,9)
        for j in range(L):a+=(r.random()-.5)*.9;x+=math.cos(a)*9;y+=math.sin(a)*4.4;P.append((x,y,max(.7,P[0][2]*(1-j/L))))
        t=vazio(W,H);tubo(t,curva(P),p,seed+i,fios=2);m=t[...,3]>0;s=np.roll(m,(2,1),(0,1))&~m;o[s,:3]=(o[s,:3]*.6).astype(np.uint8);o[m]=t[m]
def muralhas1():
    c=Palco('muralhas1','7e5058','0a0610');c.vaos=[272,976,1648];AR='b07c80';c.camada('ceu',firmamento('1a1020 281826 3a2230 50303c 6a424a 86585c a4746e c29488 dcb4a4',711,1.5,.06),.02,-292);NU=pal('6a444c 86585c a4746e c08e84 dab0a2')
    c.camada('nuvens',corre_nuvem(1024,110,713,ar(NU,'7a5058',.2),5,(240,400),(44,84),luz=(.1,.9)),.05,-190,8.0);c.op('n',.10,-130,130,'#d8a090',.30,18,719,64,.46,1);c.camada('farrapos',cirros(1024,80,715,pal('86585c a4746e c29488'),.42,(200,10)),.06,-116,-5);a,m,tp=muralha(1024,130,721,VIN,[(150,70,30),(560,88,36)],[(330,90,.8),(760,150,.95)],.44,((7,11),(14,28)));c.camada('longe',calma(nevoa(a,AR,.68),10),.11,-124);c.nevoa(.16,-70,70,'d0a49a',.32,5,3)
    camada_viva(c,'meio',1408,150,731,VIN,.30,-146,'8a5860',.40,[(210,96,30),(760,112,38),(1180,88,22)],[(480,100,.95),(970,70,.65)],.52,13,.55,'f0b070',bloco=((11,17),(22,44)));c.nevoa(.40,-52,60,'c89890',.32,-7,9)
    # escombros e árvores de raiz entre a muralha e a trilha
    m=vazio(1408,120);r=random.Random(741)
    for x,w,h in ((90,180,40),(420,240,50),(1010,260,54)):base(m,monte(w,h,743+x,VIN,None,18),x,122,True)
    for x,h in ((250,100),(860,112),(1230,92)):q=vazio(90,120);galhos(q,45,118,-1.57,h*.42,6.5,CAR,745+x,4,.62);base(m,q,x,121,True)
    c.camada('perto',indexa(nevoa(m,'5a3038',.24),24),.55,-114);cam=chao_de_laje(c,751,1,PASSA(1,86,50));raizes_no_chao(c,cam,753,24)
    # o lago escuro, com a torre e a gárgula do outro lado
    lago_=Rio([(386,-7),(440,-29),(540,-37),(660,-36),(760,-29),(812,-8)],[(386,-5),(440,2),(540,7),(660,8),(760,3),(812,-7)],761,(3.4,2.4));atras=vazio(LARG,HOR+28);g=c.grupo();lon,y0=beira_longe(lago_.W,lago_.yt,765,VIN,CRO,SEI,alt=(5,10),campo=9,fios=.4,pontas=40,pedra=True);cola(atras,lon,lago_.xa+MARGEM,HOR+y0);t1,V1=torre(80,84,767,VIN,fenda='f0b070',ruina=1);gg=gargula(769,PED,2);pr=torre(64,26,770,VIN)[0]
    for a,x in ((t1,694),(crava(gg,pr,8),560)):g.poe(a,x,-33);base(atras,a,x+MARGEM,HOR-33)
    c.fixo('margem',lon,lago_.xa,y0)
    for q in ((440,-14,8),(500,-24,7),(612,-12,9),(752,-14,8)):lago_.pedra(*q)
    LG=dict(p='12040a 24060f 3e0a1a 5e1026 821a32 ac2c3e dc5c54 f8b09a'.split(),e=['f8b09a','dc5c54'],v=[5,8],b='ffe0d0',r=6,k=.8);lago_.mapa(atras,0,LG,mistura='3e0a1a',m_f=.40,fundo=1.6,raso=2.4,longe=1.8,agita=.75);c.mapas.append(lago_.p);c.op('a',0);pedras_do_rio(c,lago_,VIN,CRO[4:]);l2=Rio([(1734,-6),(1780,-24),(1860,-30),(1950,-26),(1992,-7)],[(1734,-5),(1780,1),(1860,5),(1950,2),(1992,-6)],763,(3.0,2.2));lon,y0=beira_longe(l2.W,l2.yt,766,VIN,CRO,SEI,alt=(5,9),campo=8,fios=.4,pontas=36,pedra=True);c.fixo('margem2',lon,l2.xa,y0);[l2.pedra(*q) for q in ((1790,-12,7),(1930,-14,8))];l2.mapa(atras,0,dict(LG),mistura='3e0a1a',m_f=.40,fundo=1.6,raso=2.4,longe=1.8,agita=.75);c.mapas.append(l2.p);c.op('a',1);pedras_do_rio(c,l2,VIN,CRO[4:],'pedras2')
    yb,cr=nossa_margem(c,[lago_,l2],1751,SEI,elevacoes=[(x,l,y*1.4) for x,l,y in ((60,60,-14),(272,84,-20),(976,84,-21),(1200,110,-16),(1480,60,-12),(1636,70,-20))],limiar=-5,lasca=(VIN[1:],13,CRO[3:]),tam=(3,7));c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.grupo(),yb,cr,[junco(9+i*2,750+i,CRO[2:],None,6,13) for i in range(3)],1759,(12,26));c.manchas(-40,210,'d8a8a0',.26,13,45,48,.48,1);c.manchas(4,164,'1c0c1c',.34,-20,47,64,.46,0)
    p=c.poe;ga=c.grupo();g2=c.grupo();E=estatua;mt=lambda w,h,s_,t_=15:monte(w,h,s_,VIN,CRO[4:],t_);BZ=lambda x,dy=12:braseiro(c,x,dy,'v',.8,46,cor=lambda a:troca(a,VIN,.02,.95))
    def planta_(k,x,dy,v=0):a=peca(k);a=tinge_cor(a,IR[1:],.30,.55,.3) if 'Spike' in k else a;a=vira(a) if v else a;g2.poe(a,x,dy,raiz(a,2.6,3,11,.80,.02));c.sombra(a,x,dy)
    # chegada, fechada por uma torre
    t2,V2=torre(104,110,771,VIN,torta=.06);p(t2,-84,12);p(mt(84,30,773),-30,17);p(E('glad',KIT,'idle',3,775),58,12);p(E('w_minotaur',PAC,'idle',0,777),146,11);BZ(368);p(E('viking',KIT,'idle',2,779,0),846,12);p(E('arch',ARC,'attack',9,781),886,14);planta_('curse_Eye_plant_shadow1_1',812,9)
    # marco: a torre das gárgulas, com raízes grossas
    t3,V3=torre(122,108,783,VIN,fenda='f0b070');assenta_largo(c,1204,11,104,8);p(t3,1204,11);tb=torre(76,44,786,VIN);tc=torre(70,36,788,VIN,torta=.05);p(crava(gargula(785,PED,0,0),tb[0],12),1092,11);p(crava(gargula(787,PED,3,1),tc[0],14),1314,13);p(mt(110,24,789),1160,15);BZ(1352)
    # marco: o colosso petrificado
    p(E('huge',PAC,'attack',1,791,0,PED,9),1494,11);p(mt(100,20,793,13),1506,14);p(E('skel',ADI,'walk',2,795,1),1764,12);p(E('w_centaur',PAC,'idle',0,797),1834,12);planta_('curse_Eye_plant_shadow1_2',1896,9);planta_('curse_Spike_plant_shadow1_3',1948,10)
    for x in (2016,2096):a=tubo_osso(66 if x<2050 else 58,x);p(a if x<2050 else vira(a),x,10)
    c.fecha();G=c.grupo();barreira(c,G,[(mt(96,46,801,17),-78,44,None),(mt(70,34,803),-58,88,None),(mt(100,44,805,17),-88,150,None)]);c.im['plano']=c.plano;ordena(c,ga,g2,G);acende_veias(c,[(t3,V3,1204,11),(t1,V1,694,-33),(t2,V2,-84,12)],'8e2230 dc5650 f48a70 ffd0a0')
    fim(c,yb,1761,pal('0a0610 180c16 2a1220 441c2e 5e2a3c'),'e0b4a8',20,['f48a70','b83440','641624'],pal('0a0610 180a14 2c101e 46182a 64243a'));c.op('e','bando',14,-94,'#1a0a14',9);c.op('e','bando',23,-72,'#3a1a26',8)
    c.sons=[['rio',560,260,.25],['rio',1860,220,.2],['fogo',368,120,.35],['fogo',1352,120,.35],['vento',1024,1400,.35]];return enxuga(c)
def tubo_osso(h,seed):
    """presa curva fincada na pedra"""
    w=36;o=vazio(w,h+4);tubo(o,[(9,h+2,5.6),(6,h*.70,5.0),(8,h*.40,4.0),(15,h*.17,2.7),(27,4,1.1)],OSSO,seed,casca=.35,fios=3);base(o,monte(30,13,seed,VIN,CRO[4:],9),11,h+4);return contorna(o,'140810')
def fim(c,yb,s1,rp,cor_,n,br,alto_,x=lambda x:True):
    relva_viva(c,s1,CRO[1:],yb,x,40,15,(3,9),.48,2.4);c.op('h',c.FG);c.op('l',c.LZ);c.nevoa(.9,-36,48,cor_,.24,7,s1+1);ex=[(troca(vira(tubo_osso(40,3)) if i else tubo_osso(36,5),rp),q,-4) for i,q in enumerate((410,1260))];c.camada('rodape',rodape(1700,s1+2,rp,dens=.7,extra=ex),1.2,142,frente=True);raizes_no_alto(c,1408,s1+4,alto_);c.nevoa(1.05,10,160,cor_,.24,26,s1+3,frente=True);c.solta('brasa',n+18,br,-100,150);c.solta('folha',14,[(br[0],br[1]),(br[1],br[2])],-90,150);c.solta('poeira',20,['f0d0c4','c89890'],-112,130)
# ---------- segundo trecho: os olhos de Kharveth ----------
VIF=pal('0e0816 1e1028 321a3a 4a284e 663860 865076 b07a98 d8b0c4');CAF=pal('180818 340e28 561838 7c264a a63a58 cc5e70 f0a098');TRF=pal('120a18 2c1630 482644 643a58 82566c 9e7484 c09eaa');P_LAF=pal('20243c 30365a 424c76 566490 6c7ca6 869abc a6b8d2 cad8ea');CRF=pal('100a1a 1e1230 321c46 4a2a5c 643c74 845890 a882b0 ccb0d0');PEF=pal('1a1c34 2c3052 444c72 5e6a90 7c8aac 9eaeca c2cee2 e6ecf6');OSF=pal('221a30 48405c 766c88 a298ac ccc4cc eae4e4 fefcfc')
IV=pal('1a0a2c 3a1668 6a2cae a050e0 d090fa f6e0ff')
def femur(h,seed,p=OSSO,r=2.4):
    """osso comprido de pé, com os nós nas pontas"""
    w=16;o=vazio(w,h);yy,xx=grade(w,h);c=7.5+1.2*math.sin(seed);l=r+.8*np.abs(yy/h*2-1)**2;m=(np.abs(xx-c)<l)&(yy>3)&(yy<h-3)
    for y in (4,h-5):
        for s in (-1,1):m|=np.hypot(xx-c-s*2.6,yy-y+(1 if s>0 else 0))<3.5
    t=.70-.13*(xx-c)+(fbm(w,h,5,12,seed,2)-.5)*.34;o[m]=cheia(w,h,p,t)[m];return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def portao_de_osso(W,H,seed,p,raiz,muro):
    """o portão de Kharveth: duas presas que se cruzam no alto, crânio na ponta e grade de fêmures amarrada com raiz, sempre fechada"""
    o=vazio(W,H);cx=W/2;r=random.Random(seed);yy,xx=grade(W,H);d=np.abs(xx-cx)/(W*.34);v=(d**2.2*.80+.24<yy/H)&(d<1);o[v]=cheia(W,H,muro,.10+.18*yy/H+(fbm(W,H,12,16,seed,2)-.5)*.2)[v]
    n=9
    for k in range(n):
        x=cx+(k-(n-1)/2)*W*.066;y0=int(H*(.26+.80*(abs(x-cx)/(W*.34))**2.2*.92))+r.randrange(0,6);h=H-y0
        if h>18:q=femur(h,seed+k,p,2.2+.5*r.random());base(o,q,x,H)
    for y,s in ((.58,1),(.78,2)): # amarras
        P=[(cx-W*.33,H*y+r.uniform(-3,3),2.2),(cx-W*.12,H*y+r.uniform(-4,4),2.8),(cx+W*.10,H*y+r.uniform(-4,4),2.8),(cx+W*.33,H*y+r.uniform(-3,3),2.2)];raizona(o,P,raiz,seed+s,fios=3)
    for s in (-1,1): # as presas, com anéis de osso
        P=[(cx+s*W*.44,H+4,11),(cx+s*W*.455,H*.66,10.5),(cx+s*W*.40,H*.36,8.6),(cx+s*W*.25,H*.15,6.4),(cx+s*W*.02,H*.03,3.0)];t=vazio(W,H);tubo(t,curva(P),p,seed+s,casca=.42,fios=4);projeta(o,t[...,3]>0,4,5,.45);cola(o,t,0,0)
        for q in (.18,.34,.50,.64):C=curva(P,12);x,y,g=C[int(q*len(C))];z=(np.abs((xx-x)*.25*s+(yy-y))<1.7)&(np.abs(xx-x)<g+1.5);o[z]=cheia(W,H,raiz,.5)[z]
        raizona(o,[(cx+s*W*.47,H+2,4.6),(cx+s*W*.41,H*.80,3.6),(cx+s*W*.46,H*.58,2.6),(cx+s*W*.38,H*.42,1.6)],raiz,seed+9+s,fios=3)
    c=amplia(peca('dead_Scull_door_shadow1')[:26],1.5,p,seed+20,detalhe=.10,suave=.5);base(o,c,cx,int(H*.40));return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def pano_perto(w,h,seed,olhos=(),raizes=6,cobre=.45,p=VIF,raiz=CAF,brechas=None):
    """pedaço da muralha na altura de quem anda, com as pontas caídas. olhos=[(x, y, larg, alt)]: buracos em que mora um olho"""
    a,m,tp=muralha(w,h,seed,p,[],brechas or [(2,46,1.),(w-2,46,1.)],.86,((11,17),(20,42)),ciclo=False);yy,xx=grade(w,h);t=np.where(m.any(0),m.argmax(0),h);livre=np.ones(w,bool)
    for x,y,W,H in olhos:livre&=np.abs(np.arange(w)-x)>W*.52
    k=a.copy();cortina_de_raiz(k,m,t,seed+11,TRF,cobre,(10,56));a[:,livre]=k[:,livre];V=[];b=m.copy()
    for x,y,W,H in olhos: # a pedra se enruga em volta do olho
        d=np.hypot((xx-x)/(W*.62+8),(yy-y)/(H*.62+10));z=m&(d<1.55);dob=np.sin(d*22+(fbm(w,h,10,8,seed+3,2)-.5)*5);k_=1+.26*dob*np.clip(1.55-d,0,1)-.30*np.clip(1.2-d,0,1);a[z,:3]=np.clip(a[z,:3]*k_[z][:,None],0,255).astype(np.uint8);b&=d>1.02
    raizes_na_parede(a,b,seed+13,raiz,raizes,(40,int(h*.8)),(2.4,5.2),V);return contorna(a,'%02x%02x%02x'%tuple(p[0]))[1:-1,1:-1],V
def muralhas2():
    c=Palco('muralhas2','6a5c9c','080614');c.vaos=[304,944,1712];AR='9084bc';c.camada('ceu',firmamento('080614 100c26 1c163e 2c2458 42387a 5e529c 8074b8 a69cd2 d0c8ea',811,1.5,.06),.02,-292);c.camada('estrelas',estrelas(1024,190,813,60,'4a408a 8a80c8 d8d0f4 ffffff'),.02,-292);NU=pal('3a3268 544a88 7266a8 9a90c8 c8c0e6')
    c.camada('nuvens',corre_nuvem(1024,110,815,ar(NU,'42387a',.2),5,(240,400),(44,84),luz=(-.2,-.95)),.05,-190,-8.0);c.op('n',.10,-130,130,'#9a8ae0',.30,-18,819,64,.46,1);c.camada('farrapos',cirros(1024,90,817,pal('5e529c 8074b8 a69cd2'),.44,(180,9)),.06,-122,5)
    a,m,tp=muralha(1024,130,821,VIF,[(230,80,32),(820,92,36)],[(480,150,.95),(1000,60,.6)],.44,((7,11),(14,28)));c.camada('longe',calma(nevoa(a,AR,.66),10),.11,-124);c.nevoa(.16,-70,70,'b0a4d8',.30,-5,3)
    # a muralha do meio tem olhos que acompanham quem passa
    F=.30;a,m,tp=muralha(1408,150,831,VIF,[(150,96,30),(700,116,36),(1230,92,24)],[(430,100,.95),(960,64,.6)],.56,((11,17),(22,44)));k=a.copy();cortina_de_raiz(k,m,tp,852,TRF,.45,ciclo=True);OL=[(150,74,54,28,3),(560,96,44,24,5),(700,66,62,32,7),(1060,98,40,22,9),(1230,80,54,28,11)];yy,xx=grade(1408,150);li=np.ones(1408,bool)
    for x,y,W,H,s_ in OL:li&=np.abs(np.arange(1408)-x)>W*.6
    a[:,li]=k[:,li];V=[];raizes_na_parede(a,m,833,CAF,11,veias=V);a=nevoa(a,'5a4c84',.38);ir=vazio(1408,40);G=[];L=[];s=c.peca;fz=lambda q:nevoa(q,'5a4c84',.20);HX=[]
    for x,y,W,H,s_ in OL:
        e,i=olho(W,H,s_,IR,BR);a[((xx-x)/(W/2+1))**2+((yy-y)/(H/2+1))**2<1]=0;G.append([s(fz(e)),x-W//2,y-H//2-142]);HX.append((fz(i),x,y));w=W+12;h=H+12;P=[fz(q) for q in np.split(palpebras(W,H,0,s_+5,VIF,1.,6,(1,.55,.12,0,.12,.55)),6,1)];L.append((P,x-w//2,y-h//2-142,w,h,s_))
    c.op('p',F,1408,G);y0=min(y for _,x,y in HX)-20;ir=vazio(1408,max(y for _,x,y in HX)+20-y0)
    for i,x,y in HX:cola(ir,i,x-i.shape[1]//2,y-y0-i.shape[0]//2)
    c.camada('iris',ir,F,y0-142,0,1,0,8);c.camada('meio',indexa(a,40),F,-142);b=brilho_das_veias(1408,150,V,'7c264a cc5e70 f0a098 ffd8d0');b=b*(m[...,None]);b[...,:3]=nevoa(b,'5a4c84',.2)[...,:3];c.camada('meio_brilho',b,F,-142,0,.9,.85);pulsos(c,V,0,-142,F,1408,'a63a58 f0a098 ffd8d0 ffffff',seed=841);c.op('p',F,1408,[[s(P[0]),x,y] for P,x,y,w,h,s_ in L])
    for j,(P,x,y,w,h,s_) in enumerate(L):
        z=vazio(2048,h);[cola(z,q,k_*w,0) for k_,q in enumerate(P[1:])];i_=s(z)
        if len(c.pecas[i_])<4:c.pecas[i_].append(2048//w)
        c.op('q',F,1408,[[i_,57+j*9,x,y,9,j*17]])
    c.nevoa(.40,-52,60,'a094cc',.30,7,9);m=vazio(1408,120);r=random.Random(841)
    for x,w,h in ((60,200,46),(380,180,36),(820,260,60),(1180,170,40)):base(m,monte(w,h,843+x,VIF,None,17),x,122,True)
    for x,h in ((240,96),(600,110),(1020,88),(1330,104)):q=vazio(90,120);galhos(q,45,118,-1.57,h*.42,6.5,CAF,845+x,4,.62);base(m,q,x,121,True)
    c.camada('perto',nevoa(m,'34284e',.24),.55,-114)
    cam=chao_de_laje(c,851,-1,PASSA(-1,86,50)+FIM(86),P_LAF,CRF,VIF,'1a1c34 2a2c48 3c4060 525878 6a7292 8690ae a6b0ca',('8074b8',.26));raizes_no_chao(c,cam,853,24,CAF);espalha(c,cam,[tom(peca('dead_Bones_shadow1_%d'%k),(.86,.86,1.05)) for k in (2,1,5)],855,10,k=.7)
    yb,cr=nossa_margem(c,[],1851,None,elevacoes=[(x,l,y*1.4) for x,l,y in ((40,50,-12),(304,84,-20),(640,190,-13),(944,84,-21),(1240,170,-14),(1560,90,-13),(1712,84,-20),(1880,60,-14))],limiar=-5,lasca=(VIF[1:],13,CRF[3:]));c.fixo('chao',c.terra,-MARGEM,-BARRA);crista(c,c.grupo(),yb,cr,[junco(9+i*2,850+i,CRF[2:],None,6,13) for i in range(3)],1859,(9,22));c.manchas(-40,210,'8a7ae0',.28,-13,45,48,.48,1);c.manchas(4,164,'120a24',.34,20,47,64,.46,0)
    p=c.poe;ga=c.grupo();g2=c.grupo();PP=[];FX=[]
    def E(*a,**k):return estatua(*a,p=PEF,musgo=CRF[3:],**k)
    def planta_(k,x,dy,v=0):a=tom(peca(k),(.90,.86,1.1));a=vira(a) if v else a;g2.poe(a,x,dy,raiz(a,2.6,3,11,.80,.02));c.sombra(a,x,dy)
    # marco: o grande olho de Kharveth
    W,H=132,64;w,h=440,122;X=640;Y=12;a,V=pano_perto(w,h,861,[(220,52,W,H)]);assenta_largo(c,X,Y,214,9);p(a,X,Y);FX.append((a,V,X,Y));OE=(X,Y-h+52,W,H);q=pano_perto(330,104,863,[(56,58,46,26),(276,64,38,22)],5);assenta_largo(c,1240,12,158,9);p(q[0],1240,12);FX.append((q[0],q[1],1240,12))
    pt=portao_de_osso(176,112,865,OSF,CAF,VIF);p(pt,1240,14);p(monte(90,22,867,VIF,CRF[4:],13),1160,16);p(monte(80,20,869,VIF,CRF[4:],12),1322,16);cinz=lambda a:troca(a,VIF,.02,.98)
    for x in (1120,1366):braseiro(c,x,12,'m',.85,50,cor=cinz)
    for x in (2047-2016,2047-2096):a=tubo_osso(66 if x>0 else 58,2047-x);a=tom(a,(.90,.88,1.08));p(vira(a) if x>0 else a,x,10)
    # o jardim das estátuas
    p(E('viking',KIT,'idle',2,871),132,11);p(E('skel',ADI,'idle',1,873,ini=.30),190,11);planta_('curse_Eye_plant_shadow1_2',406,9);p(E('mage',ADI,'idle',2,875,ini=.2),846,13);p(E('huge',PAC,'idle',0,877,racha=9),1486,11);p(E('w_minotaur',PAC,'attack',1,879,1),1572,12);p(E('dwarf',PAC,'idle',1,881,1),1632,14);p(E('clerig',CLE,'idle',0,883,ini=.34),1822,12);planta_('curse_Spike_plant_shadow1_2',1444,14,1)
    ig=peca('irisGod');ig=tom(ig,(.86,.80,1.05),'1e1030',.3);p(ig,1912,14);braseiro(c,1034,12,'m',.8,46,cor=cinz);planta_('curse_Spike_plant_shadow1_1',2004,10)
    c.fecha();G=c.grupo();rq=lambda w,h,s_,t_=18:monte(w,h,s_,VIF,CRF[4:],t_);t9,V9=torre(116,110,891,VIF,CAF,ruina=-1,torta=-.10,tranca=TRF);barreira(c,G,[(t9,2126,20,None),(rq(110,56,893),2088,44,None),(rq(90,44,895),2100,96,None),(rq(120,54,897),2150,146,None),(rq(60,30,899,13),2076,150,None)]);c.im['plano']=c.plano;ordena(c,ga,g2,G);acende_veias(c,FX+[(t9,V9,2126,20)],'7c264a cc5e70 f0a098 ffd8d0');x,y,W,H=OE;pa=poe_olho(c,x,y,W,H,901,IR,BR,VIF,anda=17,per=11.);pisca(c,pa,96,10,20);olho_de_luz(c,x,y,70,'f8dc70');c.FG and None
    for x,y,W,H,s_,d in ((1240-165+56,12-104+58,46,26,903,5),(1240-165+276,12-104+64,38,22,905,4)):pa=poe_olho(c,x,y,W,H,s_,IR,BR,VIF,anda=d,per=9.+d);pisca(c,pa,70+s_%7*4,10,s_%50)
    fim(c,yb,1861,pal('06040e 120a20 221436 38224e 503468'),'b4a8e0',20,['d090fa','6a2cae','3a1668'],pal('06040e 120a20 241438 3a2050 543068'),lambda x:x<2040);c.op('e','bando',15,-94,'#0a0618',9);c.solta('vagalume',14,[('a050e0','f6e0ff'),('6a5cc8','d8d0ff')],-80,130);c.op('e','olhos',5.3,0,'#f8dc70',420,-34,2.6);c.op('e','olhos',7.1,0,'#f8dc70',1010,-26,2.2)
    c.sons=[['fogo',1120,130,.35],['fogo',1366,130,.35],['fogo',1034,120,.3],['vento',1024,1400,.45]];return enxuga(c)
CENAS=['muralhas1','muralhas2']
if __name__=='__main__': roda_vivo('muralhas',[globals()[k] for k in CENAS],'Arte dos dois trechos das Muralhas Vivas, feita com peças do atlas, sprites do jogo virados pedra e pincéis próprios.')
