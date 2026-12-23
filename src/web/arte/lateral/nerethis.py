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
    """a barca do Estige em peças: fundo do casco com o ferro da lanterna, e costado. 24 linhas livres em cima para o ferro"""
    W,H,T=112,76,24;p=pal('0c0a14 1c1420 33232a 4e3636 6e5244 947256 bc9670');xx=np.arange(W);u=(xx-56)/54.;cima=T+np.where(np.abs(u)<=1,27-22*np.abs(u)**2.7,H+0.);tras=cima-6*np.sqrt(np.clip(1-(u*1.12)**2,0,1));fundo=T+27+17*np.sqrt(np.clip(1-u**2,0,1))
    yy=np.arange(H)[:,None];dentro=vazio(W,H);m=(yy>=tras)&(yy<cima+3)&(np.abs(u)<.9);dentro[m]=tinta(.25+.3*ruido(W,H,14,3,5),p[:4],.2)[m];b=m&(yy<tras+2);dentro[b,:3]=p[4];b=m&(yy<tras+1);dentro[b,:3]=p[5]
    for x in (34,56,78): # travessas
        z=(np.abs(xx-x)<3)&(yy>=tras+2)&(yy<cima+1);dentro[z,:3]=p[3];z=(np.abs(xx-x)<3)&(yy>=tras+2)&(yy<tras+4);dentro[z,:3]=p[5];dentro[z,3]=255
    cost=vazio(W,H);m=(yy>=cima)&(yy<fundo)&(np.abs(u)<=1);faixa_=np.floor((yy-cima)/5.);t=.66-.10*faixa_+(ruido(W,H,18,2.2,7)-.5)*.34-.10*np.abs(u);cost[m]=tinta(t,p,.18)[m];z=m&(np.abs((yy-cima)%5)<1)&(yy>cima+2);cost[z,:3]=(cost[z,:3]*.62).astype(np.uint8);z=m&(yy<cima+2);cost[z,:3]=p[5];z=m&(yy<cima+1);cost[z,:3]=p[6]
    for x in (18,37,56,75,94):z=m&(np.abs(xx-x)<1)&(yy>cima+2);cost[z,:3]=p[1]
    tubo(cost,[(107,T+8,1.7),(110,T-4,1.5),(108,T-15,1.4),(101,T-21,1.3),(94,T-19,1.2),(92,T-15,1.0)],pal('140f1c 2a2032 463a4c 6e6070 a898a0'),3,contorno=True,fios=2) # ferro curvo que sai da proa
    return contorna(dentro,'0c0a14'),contorna(cost,'0c0a14')
def poe_barca(c,x,y,deriva=16,per=37.):
    """barca que boia e deriva devagar: barqueiro, remo, lanterna presa no ferro da proa e o reflexo que treme por baixo"""
    dentro,cost=barca();h,w=cost.shape[:2];L0=25+39;lan=vazio(16,21);v=peca('votive')[:16]
    for i in range(5):lan[i,8,:3]=pal('a898a0' if i%2 else '2a2032')[0];lan[i,8,3]=255
    cola(lan,v,0,5);bq=troca(peca('hero11'),pal('0a0c16 141a28 1f2c3c 2e4454 44626e 6a8e92 a8c4bc'),.02,1);remo=vazio(40,66)
    for i in range(64):a=i/63;X=int(6+28*a);remo[i,X:X+2,:3]=pal('33232a')[0];remo[i,X,:3]=pal('947256')[0];remo[i,X:X+2,3]=255
    tudo=vazio(w+10,h+20);cola(tudo,dentro,0,20);cola(tudo,bq,40,20+48-bq.shape[0]);cola(tudo,cost,0,20);cola(tudo,lan,84,20+11);R=reflexo(tudo[:20+L0]);s=c.peca;corte_=cost.copy();corte_[L0:]=0;X=x-w//2;Y=y-L0
    ops=[['p',1,0,[[s(R,[0,40,3,4,5]),X,y]]],['p',1,0,[[s(dentro),X,Y],[s(bq),X+40,Y+48-bq.shape[0]],[s(remo),X+24,Y-6],[s(recorta(corte_)),X+int(np.where(corte_[...,3].any(0))[0][0]),Y+int(np.where(corte_[...,3].any(1))[0][0])],[s(lan,[0,6,2.6,4,0],[8,12,42,'#ffd84a']),X+84,Y+11]]],['q',1,0,[[c.peca_q(linha_dagua(w-6,5),2),2,X+3,y-2,2.2]]]]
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
P_TABUA=pal('100b12 201620 33242a 4a3634 644a40 80624e a08466')
def passarela(c,lado,g,seed,y0=40,y1=130,ini=1862):
    """a trilha continua por cima da lama numa passarela de tábuas, com postes, corda e uma lanterna. Igual nas duas pontas"""
    W=LARG-MARGEM-ini;H=y1-y0+16;o=vazio(W,H);r=random.Random(seed);y=0;P=P_TABUA;fim=[]
    while y<y1-y0:
        a=int(6+5.5*y/(y1-y0)+r.random()*1.6);x0=int(20*r.random()**1.6);x=x0-r.randrange(0,50);fim.append((y,a,x0))
        while x<W:
            L=r.randrange(54,112);k=tinta(.50+.20*(r.random()-.5)+(ruido(L,a,24,2.1,seed+x+y*7)-.5)*.46,P[1:],.15);k[0,:,:3]=np.clip(k[0,:,:3]*1.28,0,255).astype(np.uint8);k[-1,:,:3]=P[0];k[:,-1,:3]=P[0];k[:-1,-2,:3]=P[1]
            for q in (3,L-5):k[max(1,a//3),q,:3]=k[max(1,a//3)+max(1,a//4),q,:3]=P[0]
            if r.random()<.3:z=nd.median_filter(fbm(L,a,9,4,seed+x+3,2)>.60,3);k[z]=tinta(.25+.5*ruido(L,a,3,2,seed+x),P_MUSGO[1:6],.2)[z]
            u=max(x,x0);v=min(W,x+L)
            if v>u:o[y:y+a,u:v]=k[:,u-x:v-x]
            x+=L
        y+=a
    h=min(y,H-9);o[h:]=0;k=tinta(.34+(ruido(W,6,20,2.4,seed+3)-.5)*.4,P,.15);k[0,:,:3]=P[5];k[-1,:,:3]=P[0];o[h:h+6,4:]=k[:,4:] # a face da frente
    for x in range(22,W,44):o[h+1:h+9,x:x+7,:3]=P[2];o[h+1:h+9,x,:3]=P[4];o[h+1:h+9,x+6,:3]=P[0];o[h+1:h+9,x:x+7,3]=255
    if lado<0:o=vira(o)
    X=ponta(lado);xi=(ini if lado>0 else 2048-ini-W)+MARGEM;D=c.chao;som=D[y0+H-10:y0+H-2,xi:xi+W];z=(np.add.outer(np.arange(8),np.arange(W))%2==0)|(np.arange(8)[:,None]<4);som[z&(som[...,3]>0),:3]=(som[z&(som[...,3]>0),:3]*.5).astype(np.uint8);cola(D,o,xi,y0)
    # postes e corda no lado de trás; na frente, só tocos baixos
    po=vazio(9,34);yy,xx=np.mgrid[0:34,0:9];m=(np.abs(xx-4)<2.6);po[m]=tinta(.45+.4*(ruido(9,34,3,12,seed+5)-.5)-.05*(xx-4),P_TABUA[1:],.2)[m];po[:2,2:7,:3]=P_TABUA[6];po[8:10,2:7,:3]=pal('8a7a64')[0];po=contorna(po,'100b12');L=[ini+14+k*62 for k in range(6)]
    cd=vazio(64,14)
    for x in range(64):y=int(round(2+8*(1-((x-31.5)/31.5)**2)));cd[y:y+2,x,:3]=pal('8a7a64')[0] if x%4<2 else pal('5a4c40')[0];cd[y:y+2,x,3]=255
    for a,b in zip(L,L[1:]):g.poe(cd,X((a+b)//2),y0-10)
    for k,x in enumerate(L):
        if k==1:lz=peca('light');g.poe(lz,X(x),y0+6);c.LZ+=[[X(x),y0-30,34,'#ffd84a'],[X(x),y0+12,40,'#ffd84a',.36]]
        else:g.poe(po,X(x),y0+6)
    tc=po[:18]
    for x in L[::2]:g.poe(tc,X(x+20),y1+20)
def cinzento(a):return troca(a,AZUL,.0,.9)
def tentaculo(k):a=peca('curse_Tentacle_plant_shadow1_%d'%k);return a,raiz(a,4.2,5,11,.80,.02)
P_CASC=pal('0a2432 0f3a4c 17586c 23808e 4aa8b0 8ad6d2 d0f6ec f4fffc');SN=pal('1d1620 3a2a34 5a434c 7a5c62 9c7c7c c0a09a')
def peda(n,s=()):
    """as pedras do rio que são só pedra: as de outra peça (serpente, cripta) deixam apenas a espuma"""
    class R:pedras=[q for q in n.pedras if q[0] not in s]
    return R
def chao_de_nerethis(c,rio,seed,lado,p1,p2,**kw):
    yb,cr=nossa_margem(c,[rio],seed,SN,falha=.1,lasca=(P_ROCHA,15,P_MUSGO[3:]));tu=[junco(8+i*2,seed+i,P_MUSGO[2:],None,6,13) for i in range(4)];return yb,cr,tu
def nerethis1():
    c=Palco('nerethis1',BREU,'06080f');comum(c,100);c.im['quadros']=quadros_do_rio(0,RIO0);c.vaos=[336,976,1680]
    c.camada('margem1',paredao(1024,130,5,P_ROCHA,'1c3c4c',.46,84,60,((180,1,90,70),(620,2,90,84),(910,3,80,64))),.30,-160)
    c.nevoa(.36,-92,44,'5a9aa6',.34,4,3)
    m=paredao(1408,150,15,P_ROCHA,'142a38',.28,112,64,((300,7,110,96),(980,9,120,110)))
    for x,k in ((520,'fly_Ruins_grass_shadow3'),(1180,'fly_Ruins_grass_shadow1')): base(m,nevoa(troca(peca(k),AZUL,0,.8),'142a38',.42),x,112,True)
    c.camada('perto',m,.52,-170)
    c.terra,_=chao(LARG,CHAO+BARRA,241,P_LAJE,P_MUSGO,tam=15,centro=84+BARRA,meia=50,solta=15,mistura=P_TERRA,poucas=.30,var=.75,gasto=.4,fixa=PASSA(1,86,42));corte(c.terra,170+BARRA,P_ROCHA[:6],'06080f',26)
    # o Estige: largo, do começo ao fim do trecho, escondido atrás de três lombadas de rocha
    rio=Rio([(-144,-42),(60,-45),(240,-40),(520,-46),(720,-47),(880,-43),(1080,-40),(1300,-44),(1540,-46),(1780,-43),(1960,-41),(2192,-44)],[(-144,-6),(60,-3),(220,-6),(470,-4),(600,4),(740,6),(860,2),(1090,-6),(1240,-6),(1420,-2),(1560,-3),(1800,-3),(2192,-7)],3101,(3.4,2.6),morros=[(345,84,-55),(990,84,-55),(1690,84,-57)])
    atras=vazio(LARG,HOR+28);g=c.grupo()
    def longe_(a,x,d=4,perfil=None):
        y=int(rio.yt[int(x)-rio.xa]-12-d);g.poe(a,x,y,perfil);base(atras,a,x+MARGEM,HOR+y);return y
    for x,s,W,H in ((-70,31,90,60),(150,32,80,56),(480,33,110,72),(856,34,80,54),(1120,35,90,60),(1550,36,100,66),(1870,37,120,78),(2120,38,90,60)):longe_(estalagmite(W,H,s,P_ROCHA),x)
    for x,k in ((228,3),(1470,3),(2010,3)):a,pf=tentaculo(k);longe_(a,x,2,pf)
    for x in (560,1800):a=peca('dead_Dead_tree_shadow1_2');longe_(a,x,3,raiz(a,1.4,3,16,.7,0))
    for x,k in ((60,9),(760,1),(812,4),(1500,10)):longe_(cinzento(peca('dead_Grave_shadow1_%d'%k)),x,1)
    margem_do_estige(c,rio,atras,3111)
    for x,y,rx in ((40,-14,8),(190,-14,9),(214,-24,6),(476,-14,8),(560,-22,7),(836,-14,9),(872,-24,6),(1130,-14,8),(1500,-14,8),(1560,-26,7),(1838,-14,8),(1880,-26,7),(2060,-18,8)):rio.pedra(x,y,rx)
    rio.calmo+=[(710,160,.3)];rio.mapa(atras,0,EST,ceu_=pal('3a7280 1f5464 123c4c 0b2838 071826'),mistura='0a2434',m_f=.44,fundo=1.1,raso=3.6,rasura=6.5,longe=2.6);c.mapas.append(rio.p);c.op('a',0)
    pedras_do_rio(c,rio,PF,P_CAMPO[2:]);clarao(c,[x for x in range(-60,2200,200) if not any(abs(x-v)<110 for v in c.vaos)])
    poe_barca(c,712,-9);yb,cr,tu=chao_de_nerethis(c,rio,3121,1,0,0)
    p=c.poe;g=c.grupo();crista(c,g,yb,cr,tu[:3],3127,(8,20));sg=lambda W,H,s:estalagmite(W,H,s,P_ROCHA)
    p(sg(150,170,11),-80,6);p(sg(90,80,12),24,8);dt=peca('dead_Dead_tree_shadow1_1');g.poe(dt,126,6,raiz(dt,1.8,4,18,.72,0));c.sombra(dt,126,6);lampiao(c,g,218,6)
    p(cinzento(peca('fly_Rock_grass_shadow1')),474,8);T=[tentaculo(k) for k in (1,2,3)];tt=lambda k,x,dy:(g.poe(T[k-1][0],x,dy,T[k-1][1]),c.sombra(T[k-1][0],x,dy))
    tt(2,540,7);p(peca('pier'),586,7);lanterna(c,612,9);p(peca('curse_Bones_shadow1_2'),806,9);p(peca('pier'),836,7);tt(3,872,8)
    # o templo afundado, de porta fechada, guardado pelos anjos
    te=troca(peca('ctShrine2'),AZUL,.0,.86)[:127].copy();m=np.zeros(te.shape[:2],bool);m[83:115,77:98]=True;porta(te,m,AZUL[1:7],AZUL[2:]);te=encurta(maior(te),25,37)
    anjo=encurta(troca(peca('olWing'),AZUL,.12,.93),92,104);p(anjo,1148,6);p(te,1280,9);p(vira(anjo),1412,6);braseiro(c,1209,11);braseiro(c,1353,11)
    lampiao(c,g,1496,6);tt(1,1552,8);p(peca('curse_Bones_shadow1_4'),1786,9);p(cinzento(peca('fly_Ruins_grass_shadow1')),1836,7);p(peca('dead_Grave_shadow1_4'),1896,8);p(peca('dead_Grave_shadow1_10'),1934,6)
    dt2=peca('dead_Dead_tree_shadow1_2');g.poe(dt2,2002,6,raiz(dt2,1.6,3,18,.72,0));c.sombra(dt2,2002,6);p(peca('dead_Grave_shadow1_9'),2056,6);p(peca('dead_Grave_shadow1_1'),2096,8);p(sg(120,104,13),2160,6)
    c.fecha();c.fixo('chao',c.terra,-MARGEM,-BARRA);c.manchas(-58,176,'2fa0b0',.17,5,61,32,.53);c.im['plano']=c.plano;c.op('i','plano',-MARGEM,-HOR);c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is g.o)))
    g=c.grupo();passarela(c,1,g,3131);cap,a=segue(capim(LARG,14,212,P_MUSGO,.8,(3,9)),np.clip(yb,-6,6)*.8);c.faixa('capim',cap,1,a-6,[cap.shape[0]-1,0,2,3,5],32,0,-MARGEM)
    g=c.grupo();r=random.Random(37)
    for k in range(52):x=r.randrange(-120,2180);y=r.choice((r.randrange(12,36),r.randrange(142,168)));a=tu[r.randrange(4)];g.poe(a,x,y,raiz(a,2,3,4,1))
    c.op('h',c.FG);c.op('l',c.LZ);almas(c,[(150,1),(300,0),(440,1),(640,0),(940,1),(1060,0),(1300,1),(1600,0),(1700,1),(1830,0),(2050,1)]);final_de_nerethis(c,rio,271,23,29,6,10,.9)
    c.op('e','bando',21,-84,'#05080e',11);c.op('e','peixe',8,14,['#1a3c4a','#9adcd8','#dffff4'],0)
    c.sons=[['rio',90,330,.5],['rio',660,330,.55],['rio',1300,330,.5],['rio',1540,200,.4],['rio',1980,330,.5],['barco',712,200,.6],['fogo',1209,130,.4],['fogo',1353,130,.4],['vento',1024,1400,.2]]
    return c
def almas(c,L):
    """as almas que esperam a barca vagam na margem, com fogo-fátuo entre elas. L=[(x, 0 alma ou 1 fogo)]"""
    fa=fantasma('0');ff=fogo_fatuo();r=random.Random(len(L)*7);c.alma([((ff,2,x,-20-r.randrange(12),40+r.randrange(24),6,13+r.random()*4,'#4aa8e8',38) if k else (fa,2,x,2+r.randrange(4),44+r.randrange(22),5,15+r.random()*4,'#3fe0d0',34)) for x,k in L])
def final_de_nerethis(c,rio,s,n1,n2,v1,v2,dens):
    """o que passa por cima de todos: névoa, capim da beira, estalactites, gotas e pontos acesos"""
    c.nevoa(.94,-40,40,'7fc4cc',.22,v1,n1);c.camada('rodape',rodape(1700,s,pal('06080f 0c121a 131e27 1d2f36 2c4649'),dens=dens),1.2,142,frente=True)
    c.camada('alto',tetos(1408,60,s+10,pal('06070d 0c0b13 15111b 211925'),'06070d',.0,20,(8,30),10),1.15,topo=True,frente=True);c.nevoa(1.0,40,100,'5a9aa6',.12,v2,n2,frente=True)
    r=random.Random(s);A=[[x,-112,int(rio.yt[x-rio.xa])+r.randrange(12,34)] for x in range(-100,2180,97) if rio.yb[x-rio.xa]>rio.yt[x-rio.xa]+36];c.op('g',A+[[x,-112,r.randrange(20,150)] for x in range(-60,2180,163)],'#9adce0',frente=True)
    c.solta('brasa',9,['93d2d2','54a6b2','2f7a8c'],-90,120);c.solta('poeira',10,['93d2d2','5a9aa6'],-100,120)
def nerethis2():
    c=Palco('nerethis2',BREU,'06080f');comum(c,300);c.im['quadros']=quadros_do_rio(0,RIO0);c.vaos=[368,1008,1616]
    # quedas ao longe, no fundo da gruta, e as duas grandes que caem no rio
    ql=queda(26,120,31,ar(P_CASC,'1b3a48',.45),8,topo=0);c.quadros([(ql,8,150,-46,9),(ql,8,520,-46,9,3),(ql,8,900,-46,9,5)],f=.22,rep=1024)
    c.camada('margem1',paredao(1024,130,45,P_ROCHA,'1c3c4c',.46,86,64,((330,21,100,76),(700,22,80,66))),.30,-160);c.nevoa(.36,-92,44,'5a9aa6',.34,4,13)
    m=paredao(1408,150,55,P_ROCHA,'142a38',.26,112,70,((260,27,130,110),(820,29,120,104),(1190,30,100,90)));c.camada('perto',m,.52,-170)
    c.terra,_=chao(LARG,CHAO+BARRA,341,P_LAJE,P_TERRA,tam=16,centro=82+BARRA,meia=46,solta=20,mistura=P_MUSGO,poucas=.34,var=.75,gasto=.5,fixa=PASSA(-1,86,42));corte(c.terra,170+BARRA,P_ROCHA[:6],'06080f',36)
    rio=Rio([(-144,-44),(40,-41),(240,-42),(480,-44),(640,-47),(860,-46),(1000,-42),(1180,-43),(1400,-48),(1600,-44),(1800,-42),(1960,-44),(2192,-42)],[(-144,-7),(60,-4),(230,-6),(500,-3),(640,4),(800,5),(900,1),(1120,-5),(1280,-1),(1400,4),(1500,1),(1740,-4),(1900,-2),(2192,-6)],3301,(3.4,2.6),morros=[(362,84,-55),(1005,84,-56),(1610,84,-57)],fim=(2074,150))
    atras=vazio(LARG,HOR+28);g=c.grupo()
    def longe_(a,x,d=4,perfil=None):
        y=int(rio.yt[int(x)-rio.xa]-12-d);g.poe(a,x,y,perfil);base(atras,a,x+MARGEM,HOR+y);return y
    for x,s,W,H in ((-60,41,100,66),(190,42,80,56),(500,43,90,60),(880,44,100,70),(1150,45,90,62),(1486,46,90,62),(1760,47,110,72),(2080,48,120,80)):longe_(estalagmite(W,H,s,P_ROCHA),x)
    for x,k in ((90,3),(720,3),(1260,3),(1880,3)):a,pf=tentaculo(k);longe_(a,x,2,pf)
    for x in (820,1722):a=peca('dead_Dead_tree_shadow1_2');longe_(a,x,3,raiz(a,1.4,3,16,.7,0))
    margem_do_estige(c,rio,atras,3311,(8,16))
    q1=queda(58,236,3321,P_CASC,8,topo=0,fios=(2.6,34));q2=queda(34,236,3323,P_CASC,8,topo=0,fios=(2.4,30)) # vêm do teto: no celular em pé vê-se até lá
    base(atras,q1[:,:q1.shape[1]//8],592+MARGEM,HOR-36);base(atras,q2[:,:q2.shape[1]//8],1966+MARGEM,HOR-32)
    rio.queda(592,66,-40).queda(1966,40,-38)
    for x,y,rx in ((-20,-20,8),(150,-14,8),(220,-24,6),(486,-14,8),(530,-24,7),(662,-24,8),(900,-24,6),(1120,-14,8),(1190,-22,7),(1290,-14,8),(1500,-22,7),(1740,-14,8),(1850,-22,8),(2010,-14,8)):rio.pedra(x,y,rx)
    # a serpente do rio sai da água inteira: a cabeça e o arco num lugar, a corcova do rabo mais adiante
    S=troca(peca('oceano12'),P_OSSO);sa_=recorta(S[0:69,0:131]);sb_=recorta(S[99:129,86:166]);rio.pedra(776,-12,13,2.4,.7).pedra(884,-10,28,2.0,.6)
    cr_=encurta(peca('crypt'),108,160)[:100];cr_=troca(cr_,AZUL,0,.86);base(atras,cr_,1400+MARGEM,HOR-38);rio.pedra(1400,-22,74,2.4,.7)
    rio.sombras+=[(1400,80,.8)];rio.mapa(atras,0,EST,ceu_=pal('3a7280 1f5464 123c4c 0b2838 071826'),mistura='0a2434',m_f=.44,fundo=1.1,raso=3.6,rasura=6.5,longe=2.6);c.mapas.append(rio.p);c.op('a',0)
    c.quadros([(q1,8,592,-30,11),(q2,8,1966,-28,11,4)]);c.op('v',[[572,-42,34,6,'#bfeee6',5,8,3],[612,-42,38,6,'#bfeee6',5,9,3],[1966,-38,30,5,'#bfeee6',5,8,3]])
    pedras_do_rio(c,peda(rio,(776,884,1400)),PF,P_CAMPO[2:]);c.fixo('cripta',cr_,1400-cr_.shape[1]//2,-22-cr_.shape[0]);clarao(c,[x for x in range(-60,2200,200) if not any(abs(x-v)<110 for v in c.vaos)])
    s=c.peca
    for a,x,y,f_,am in ((sa_,762,-12,.0,1.2),(sb_,884,-10,.35,1.0)):
        h,w=a.shape[:2];X=x-w//2;c.op('b',am,5.4,f_,[['p',1,0,[[s(reflexo(a,fim=28),[0,24,3,4,5]),X,y]]],['p',1,0,[[s(a),X,y-h]]]])
    yb,cr,tu=chao_de_nerethis(c,rio,3331,-1,0,0);p=c.poe;g=c.grupo();crista(c,g,yb,cr,tu[:3],3337,(8,20));sg=lambda W,H,s_:estalagmite(W,H,s_,P_ROCHA);T=[tentaculo(k) for k in (1,2,3)];tt=lambda k,x,dy:(g.poe(T[k-1][0],x,dy,T[k-1][1]),c.sombra(T[k-1][0],x,dy))
    p(sg(120,104,19),-112,6);tt(3,182,8);tt(1,234,7);lampiao(c,g,464,6);p(peca('curse_Bones_shadow1_2'),520,9);p(cinzento(peca('fly_Rock_grass_shadow2')),660,8)
    dt=peca('dead_Dead_tree_shadow1_1');g.poe(dt,882,6,raiz(dt,1.8,4,18,.72,0));c.sombra(dt,882,6)
    braseiro(c,1100,11);dg=troca(peca('ctDragon'),AZUL,.02,.9);p(rocha(silhueta(104,30,lambda u:math.sin(math.pi*u)**.5*.9,31,3,12),67,P_ROCHA,13,desce=.5),1168,9);p(dg,1168,-3,False);braseiro(c,1236,11)
    p(cinzento(peca('fly_Ruins_grass_shadow1')),1290,6);lanterna(c,1322,9);p(peca('pier'),1464,7);tt(3,1506,8)
    p(rocha(silhueta(196,82,lambda u:math.sin(math.pi*u)**.6*(.78+.2*math.sin(u*9)),5,6,20),65,P_ROCHA,22,desce=.5),1800,8);p(peca('dusk_dead_Lich_shadow1'),1800,12);velas(c,1704,11);velas(c,1894,11);c.LZ+=[[1791,-60,9,'#3fe0d0'],[1809,-60,9,'#3fe0d0']];lampiao(c,g,1930,6);p(sg(90,80,23),2010,6);p(peca('pier'),2062,8)
    c.fecha();c.fixo('chao',c.terra,-MARGEM,-BARRA);c.manchas(-58,176,'2fa0b0',.17,5,61,32,.53);c.im['plano']=c.plano;c.op('i','plano',-MARGEM,-HOR);c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is g.o)))
    g=c.grupo();passarela(c,-1,g,3131);cap,a=segue(capim(LARG,14,312,P_MUSGO,.6,(3,8)),np.clip(yb,-6,6)*.8);cap=apara(cap,-40,LARG-130);c.faixa('capim',cap,1,a-6,[cap.shape[0]-1,0,2,3,5],32,0,-MARGEM)
    g=c.grupo();r=random.Random(39)
    for k in range(48):x=r.randrange(-120,2050);y=r.choice((r.randrange(12,36),r.randrange(142,168)));a=tu[r.randrange(4)];g.poe(a,x,y,raiz(a,2,3,4,1))
    c.op('h',c.FG);c.op('l',c.LZ);almas(c,[(-60,1),(170,0),(330,1),(430,0),(700,1),(930,0),(1050,1),(1250,0),(1580,1),(1680,0),(1880,1),(2040,0)]);final_de_nerethis(c,rio,371,33,39,-6,-9,.7)
    c.op('e','bando',23,-84,'#05080e',11);c.op('e','peixe',9,14,['#1a3c4a','#9adcd8','#dffff4'],0)
    c.sons=[['queda',592,300,.8],['queda',1966,240,.6],['rio',60,330,.5],['rio',760,260,.5],['rio',1300,330,.5],['rio',1830,300,.45],['fogo',1100,130,.4],['fogo',1236,130,.4],['rio',2130,200,.6],['vento',1024,1400,.2]]
    return c
if __name__=='__main__': roda_vivo('nerethis',[nerethis1,nerethis2],'Arte dos dois trechos de Nerethis (margem do Estige), feita com os objetos do atlas do jogo.')
