# Vorgath: garganta vulcânica. Céu alaranjado e montanhas do pacote GandalfHardcore Hell (licença de uso no jogo; o original
# fica fora do Git, em $RP_HELL), rocha preta com crosta carmim, lava como rio e queda. Nenhuma peça montada em grade.
import sys,os
from cena import *
B=os.environ.get('RP_HELL','/home/claude/work/gandalf-hell/GandalfHardcore Hell Asset Pack 32x32')+'/'
def arq(n): a=np.array(Image.open(B+n).convert('RGBA'));a[...,3]=np.where(a[...,3]>120,255,0);return a
TIL=arq('GandalfHardcore Hell Tiles 32x32.png')
def t(c,r,w=1,h=1): return recorta(TIL[r*32:(r+h)*32,c*32:(c+w)*32].copy())
P_ROCHA=pal('0f0b0e 1b1317 2a1a1d 3d2225 552a2b 73352f 97483a c06a48')
P_CROSTA=pal('17090c 2b0e12 45121a 6e1b1c 8f2420 b23a22 d6622a f0963c')
P_LAJE=pal('141014 1f1a1e 2b2428 383034 463c3f 564a4a 6a5a56 82706a')
P_LAVA=pal('4a0a0a 7d1409 b02a0a dc4c0c f57a18 ffab2e ffdc62 fff6b4')
P_FUMO=pal('5a1c14 7a2814 9c3a16 bf5418 dc7a28')
P_FR=pal('0a0709 130c0f 1f1215 2e181a 42201f 5a2a26 74382e')
P_OSSO=pal('2a1a1a 5a4038 8f6f58 c0a27c e6d2a8')
def monte(w,h,seed): return rocha(silhueta(w,h,lambda u:(.45+.45*math.sin(math.pi*u*2.3+seed)**2)*math.sin(math.pi*u)**.5,seed,5,12),seed,P_ROCHA,14,musgo=P_CROSTA[2:6])
def ossada():
    """o esqueleto colossal do pacote, soterrado até a cintura"""
    a=recorta(arq('GandalfHardcore The Damned Enemies and NPCs/Memento Mori Skeleton.png')[0:96,0:128]);a=troca(a,pal('140c0c 2a1a16 4a3226 6e4e38 94714e bb9a6c'),0,1);h,w=a.shape[:2];o=vazio(w+60,h+14);cola(o,a,30,0);base(o,monte(w+56,44,5),w//2+30,h+14);base(o,monte(60,24,8),34,h+14);return o
def portao(seed=5):
    """o portão de Vorgath: dois pilares grossos, a verga partida e os pedaços dela no chão"""
    W,H=250,124;o=vazio(W,H);p=pal('14080b 2a0d11 45121a 6a1a1c 8f2622 b43c28 d8643a');yy,xx=np.mgrid[0:H,0:W].astype(float)
    m=(xx>12)&(xx<142-(yy-6)*1.1+6*ruido(W,H,6,5,seed))&(yy>5)&(yy<25)|(xx>196)&(xx<240)&(yy>5+(240-xx)*0)&(yy<25)&(xx>206+(yy-6)*.6+6*ruido(W,H,6,5,seed+1))
    t=.62-.028*(yy-5)+(fbm(W,H,14,6,seed,3)-.5)*.6;t=np.where((yy<9)|(yy>=21)&(yy<23),t+.14,t);t=np.where((yy>=9)&(yy<10)|((xx-3*np.floor(yy/9))%31<1),.08,t);v=tinta(t,p,.2,m)
    for x in (44,206):
        c=coluna(H-20,x,0,17);base(o,c,x,H)
    cola(o,contorna(v,'0f0b0e'),-1,-1);r=random.Random(seed)
    for x in (24,60,96,226): base(o,pico(16,18,x,n=1),x,8)
    for x,w,h in ((118,44,22),(150,30,15),(84,24,12)): base(o,rocha(silhueta(w,h,lambda u:.62+.3*math.sin(u*5+x),x,2,7),x,p,30,contorno=True),x,H)
    return o
def arv_d(): return recorta(arq('GandalfHardcore The Damned Enemies and NPCs/Tree Damned.png')[0:64,0:64])
def vela(): return recorta(arq('GandalfHardcore The Damned Enemies and NPCs/Skull with candle.png')[0:64,0:64])
def fundo_pacote(n,y0,y1): return arq('GandalfHardcore Hell background/'+n+'.png')[y0:y1].copy()
def queda(w,h,seed):
    """queda de lava: fios grossos que correm, borda escura"""
    yy=np.arange(h)[:,None];xx=np.arange(w);o=vazio(w*6,h) # 6 quadros
    G=np.random.RandomState(seed).rand(h//12+4,w)
    for q in range(6):
        g=nd.map_coordinates(np.tile(G[:12],(6,1)),[(yy/9.-q*2)%12+12+0*xx,(xx*.42+.0*yy)%w],order=1,mode='wrap');b=np.abs(xx-(w-1)/2)/(w/2);v=.62+(g-.5)*1.0-.42*b**2.2;a=tinta(v,P_LAVA,.25)
        lar=w/2-1.5-2.2*ruido(2,h,2,16,seed+3)[:,:1];a[np.abs(xx-(w-1)/2)>lar,3]=0;cola(o,a,q*w,0)
    return o
def rio_lava(w,h,seed): 
    yy=np.arange(h)[:,None]/h;v=.50+.20*(1-yy)+(fbm(w,h,46,3,seed,3)-.5)*1.1;o=tinta(v,P_LAVA,.35);pl=fbm(w,h,40,5,seed+7,3)>.64;o[pl]=tinta(.15+.5*ruido(w,h,9,3,seed+8),P_ROCHA[:4],.2)[pl]
    fim=np.minimum(np.arange(w),w-1-np.arange(w));o[fim<14*ruido(w,h,20,3,seed+6)+2,3]=0;return o
def pico(w,h,seed,p=P_ROCHA,n=4,musgo=P_CROSTA[2:7]):
    """agulhas de rocha com crosta carmim"""
    r=random.Random(seed);u=np.arange(w)/(w-1);a=h*.20*np.sin(np.pi*u)**.5
    for k in range(n): c=.14+.72*(k+r.random()*.8)/n;l=.10+.12*r.random();a=np.maximum(a,h*(.42+.56*r.random())*np.clip(1-np.abs(u-c)/l*(1+.25*np.sign(u-c)),0,1)**1.4)
    a=a+(linha(w,9,seed+2,2)-.5)*12*(a>4);a[0]=a[-1]=0;return rocha(np.arange(h)[:,None]>=h-a,seed,p,13,1.5,musgo=musgo,desce=.45,volume=.6)
def agulha(w,h,seed,p=P_ROCHA):
    """agulhas distantes: silhueta em pontas, luz de um lado, sem desenho de pedra"""
    r=random.Random(seed);u=np.arange(w)/(w-1);a=h*.18*np.sin(np.pi*u)**.5
    for k in range(6): c=.10+.80*(k+r.random()*.8)/6;l=.05+.10*r.random();a=np.maximum(a,h*(.35+.62*r.random())*np.clip(1-np.abs(u-c)/l*(1+.3*np.sign(u-c)),0,1)**1.25)
    a=a+(linha(w,7,seed+2,2)-.5)*8*(a>4);a[0]=a[-1]=0;return escarpa(np.arange(h)[:,None]>=h-a,seed,p,2,7,.35,False)
def coluna(h,seed,quebrada=1,r0=13):
    """pilar carmim partido, solto na terra: fuste com anéis, topo lascado, pé enterrado em pedra"""
    w=64;o=vazio(w,h);p=pal('14080b 2a0d11 45121a 6a1a1c 8f2622 b43c28 d8643a');x=np.arange(w)-32;yy=np.arange(h)[:,None]
    m=(np.abs(x)<=r0)&(yy<h-6);k=.70-.62*(x+r0)/(2*r0)+(ruido(w,h,3,26,seed)-.5)*.34+(ruido(w,h,8,6,seed+1)-.5)*.2;an=(yy%46<4)&(np.abs(x)<=r0+2)&(yy<h-6);m=m|an;k=np.where(an,k+.16,k);k=np.where((yy%46==4)|(yy%46==45),k-.25,k)
    o=tinta(k,p,.25,m)
    if quebrada:
        c=10+(x+r0)*(.8 if seed%2 else -.8)+(0 if seed%2 else 2*r0*.8)+4*np.random.RandomState(seed).rand(w);o[yy<c,3]=0;m2=o[...,3]>0;b=m2&(~np.roll(m2,1,0)|~np.roll(m2,2,0));o[b,:3]=p[6]
    o=contorna(o,'0f0b0e');q=rocha(silhueta(62,20,lambda u:math.sin(math.pi*u)**.5*.8,seed+4,3,9),seed+5,P_ROCHA,11,musgo=P_CROSTA[2:6]);z=vazio(66,h+4);cola(z,o,0,0);base(z,q,33,h+4);return z
def rachas(c,seed,n=26):
    """veios de lava no calçamento: rachadura fina com miolo aceso"""
    r=random.Random(seed);H,W=c.chao.shape[:2]
    for _ in range(n):
        x=r.randrange(60,W-420);y=r.randrange(26,150);L=r.randrange(18,64);a=r.choice([0,3.14])+(r.random()-.5)*.7
        for i in range(L):
            a+=(r.random()-.5)*.55;x+=math.cos(a);y+=math.sin(a)*.55;X,Y=int(x),int(y)
            if not(1<X<W-2 and 22<Y<160):break
            g=1-abs(i/L-.5)*2;c.chao[Y,X,:3]=P_LAVA[int(2+4*g)]
            for dx,dy in ((0,1),(1,0),(0,-1)):
                v=c.chao[Y+dy,X+dx];
                if v[0]<160:c.chao[Y+dy,X+dx,:3]=P_LAVA[1 if g>.4 else 0]
def comum(c,sol=False):
    c.camada('*ceu',CEU,.03,-300);c.camada('*fumo',FUMO,.05,-250,1.6)
    c.camada('*longe',fundo_pacote('back layer',96,260),.08,-150);c.camada('*meio',fundo_pacote('middle layer',96,270),.15,-152)
CEU=ceu(1024,300,'8a1c08 a82806 c03606 d04a0a de6212 e87c1e f09a34 f7bd58',5,.07,.5,1.2)
FUMO=None
def fumo():
    r=random.Random(3);o=vazio(1300,170)
    for k in range(8): W=r.randrange(170,380);H=r.randrange(22,50);cola(o,cumulo(W,H,21+k,P_FUMO,luz=(.1,.95),n=int(W/8),chato=.9),int((k+r.random()*.6)*162),int(r.random()*110),True)
    return o
def vorgath1():
    c=Cena('vorgath1','8a1c08','0c080a',1);comum(c)
    c.camada('perto',np.concatenate([vazio(1024,0),fundo_pacote('front layer',96,300)],0),.28,-170)
    m=vazio(1900,130)
    for x,w,h,s in ((90,170,96,1),(520,230,120,2),(980,150,80,3),(1300,260,112,4),(1700,140,90,5)): base(m,nevoa(agulha(w,h,s*11),'7a2414',.42),x,126,True)
    m1=np.arange(130)[:,None]>=112+(linha(1900,120,8,3,True)-.5)*30;cola(m,nevoa(rocha(m1,9,P_ROCHA,16,musgo=P_CROSTA[2:6],contorno=False),'7a2414',.38),0,0);c.camada('picos',m,.46,-118)
    c.chao,_=chao(LARG,CHAO,841,P_LAJE,pal('17090c 260c10 3a1016 52151a 6e1b1c 8a2520 a83826'),tam=21,centro=84,meia=46,solta=17,mistura=pal('170f10 251718 351f1e 482926 5e352e 78463a 94604c'),var=.8,gasto=.45,tufos=.45)
    corte(c.chao,170,P_ROCHA[:6],'0c080a',86);rachas(c,3,16)
    p=c.poe
    p(pico(200,200,31,n=5),-70,8);p(t(15,3,2),70,8);p(coluna(118,3),150,8);p(t(9,8),205,9);p(t(10,8,2),250,8);p(coluna(74,4),318,9)
    p(t(15,4,2,2),400,7);p(vela(),452,9);p(pico(150,96,32),540,8);p(arv_d(),640,8);p(coluna(124,5),710,8)
    # marco: o portão partido
    p(portao(),960,9);p(t(9,7),812,10);p(t(10,8,2),1112,9)
    p(coluna(122,7),1210,8);p(t(15,3,2),1280,8);p(vela(),1322,9);p(pico(170,110,34),1430,8);p(coluna(80,8),1540,9);p(arv_d(),1610,8);p(t(13,6,2,3),1700,9);p(t(11,7),1770,10);p(t(15,4,2,2),1826,7)
    c.fecha(capim(LARG,14,812,P_CROSTA[:7],.7,(2,8)))
    c.rodape=rodape(1700,871,pal('0c080a 170c0f 2a1014 45161a 6a2220'),dens=1.0,extra=[(escuro(t(15,3,2),.5),240,-16),(escuro(t(15,4,2,2),.45),900,-14),(escuro(t(15,3,2),.5),1380,-15)])
    garganta(c,1,851)
    c.vida=dict(luzes=[[452,-26,26,'#ff9a3a'],[1322,-26,26,'#ff9a3a'],[2110,-20,70,'#8a2408']],solta=dict(tipo='brasa',n=18,cores=['#ff9a3a','#ffd35a','#e0501a']))
    return c
def garganta(c,lado,seed,**kw):
    """garganta de rocha preta com lava correndo lá dentro"""
    fundo=pal('1a0708 330b0a 5a120a 8a1f0a b8380c e86416')
    entrada(c,lado,seed,P_ROCHA,p_frente=P_FR,p_dentro=pal('14080a 240c0d 3d110e 5c1a10 84280f'),escuro_='100608',musgo=P_CROSTA[2:7],tam=30,dentes=14,
        topo=((0,8),(18,-40),(44,-52),(62,-108),(96,-124),(128,-196),(180,-206),(236,-250),(354,-259)),vao=((124,18),(122,-34),(146,-58),(150,-88),(196,-100),(232,-86),(280,-104),(354,-92)),chao_=((124,18),(156,90),(208,206)),**kw)
    W=354;x=LARG-W if lado>0 else 0;s=(lambda v:v) if lado>0 else (lambda v:W-v)
    # brilho de brasa que vem do fundo da caverna, com pedras em silhueta; nada de lava onde se pisa
    H=HOR+CHAO;yy,xx=np.mgrid[0:H,0:W].astype(float);d=np.hypot((xx-322)/150,(yy-HOR+18)/74);v=1-d+(fbm(W,H,26,14,seed+2,3)-.5)*.22;q=pal('100608 1a0808 2a0b09 40100b 5e180c 85260e b23c12 dc6420')
    a=tinta(v,q,.5);a[...,3]=np.where(v>0,255,0);sil=yy>HOR-10-16*np.abs(ruido(W,H,17,400,seed+4)-.3)-10*ruido(W,H,6,400,seed+5);a[sil&(yy<HOR+6)&(v<.93),:3]=pal('100608')[0]
    if lado<0:a=vira(a)
    for alvo,b in ((c.chao[:,x:x+W],a[HOR:]),(c.plano[:HOR,x:x+W],a[:HOR])):
        z=(b[...,3]>0)&(alvo[...,3]>0)&(np.abs(alvo[...,:3].astype(int)-pal('100608')[0].astype(int)).sum(-1)<4);alvo[z]=b[z]
def vorgath2():
    c=Cena('vorgath2','8a1c08','0c080a',2);comum(c)
    # o vulcão e o lago de lava
    m=vazio(1500,170);u=np.arange(420)/419.;h0=np.clip(1-np.abs(u-.5)/.5,0,1)**1.5*168;h0=np.minimum(h0,112+5*np.sin(np.arange(420)*.4))+(linha(420,18,5,3)-.5)*9*(h0>6)
    yy,xx=np.mgrid[0:170,0:420].astype(float);mk=yy>=164-h0;an=(xx-210)/(yy-8+30);G=np.random.RandomState(9).rand(3,200);su=nd.map_coordinates(G,[np.zeros_like(an)+.5+yy*.002,an*26+90],order=1,mode='wrap')*.6+nd.map_coordinates(G,[np.zeros_like(an)+1.5,an*58+90+(ruido(420,170,12,16,4)-.5)*3],order=1,mode='wrap')*.4
    v=tinta(.46-.55*np.tanh(an*2.2)*.5+(su-.5)*1.0+.18*(yy<56)+(fbm(420,170,30,20,3,3)-.5)*.3,P_ROCHA[1:7],.12,mk)
    for dx,l in ((-14,150),(4,120),(22,146)):
        r=random.Random(dx);x=210.+dx
        for y in range(54,40+l-20):
            x+=(r.random()-.5)*1.7+dx*.018;w=2+int(1.6*r.random()+y/60)
            if y<169:v[y,int(x):int(x)+w,:3]=P_LAVA[4 if r.random()<.6 else 5];v[y,int(x)-1,:3]=P_LAVA[2];v[y,int(x)+w,:3]=P_LAVA[2]
    base(m,nevoa(v,'a8401c',.40),620,168,True)
    c.camada('vulcao',m,.20,-156)
    l=rio_lava(1500,34,5);l[...,3]=255;c.camada('lago',nevoa(l,'d85a18',.12),.32,-30)
    m=vazio(1900,140)
    for x,w,h,s in ((200,150,84,1),(760,190,104,2),(1180,130,70,3),(1560,220,110,4)): base(m,nevoa(agulha(w,h,s*13+4),'6a2014',.36),x,136,True)
    m1=np.arange(140)[:,None]>=126+(linha(1900,120,18,3,True)-.5)*32;cola(m,nevoa(rocha(m1,19,P_ROCHA,16,musgo=P_CROSTA[2:6],contorno=False),'6a2014',.32),0,0);c.camada('picos',m,.50,-126)
    c.chao,_=chao(LARG,CHAO,941,pal('120e11 1b161a 261f23 32292d 3f3437 4e4141 60504c 78655e'),pal('17090c 260c10 3e1016 5a1518 7a1e1c 9a2e1e b84824'),tam=24,centro=82,meia=40,solta=22,mistura=pal('170f10 251718 351f1e 482926 5e352e 78463a 94604c'),poucas=.30,var=.9,gasto=.5,tufos=.5)
    corte(c.chao,170,P_ROCHA[:6],'0c080a',96);rachas(c,7,46)
    for x,al in ((560,210),(1500,230)): cola(c.plano,rio_lava(al*2,26,x),x-al+MARGEM,HOR-21)
    # queda de lava saindo do penhasco
    Q=queda(26,82,3);W,H=300,170;pts=[(0,170),(8,140),(30,120),(44,84),(62,92),(80,40),(96,8),(118,-20),(140,30),(160,44),(182,2),(204,-20),(226,40),(240,70),(262,76),(276,120),(296,146),(300,170)]
    mk=quebra(poligono(W,H,pts),9,6,16);pen=rocha(mk,17,P_ROCHA,20,1.25,musgo=P_CROSTA[2:7],desce=.45,volume=.7,mist=.7)
    yy,xx=np.mgrid[0:H,0:W].astype(float);fu=quebra(((xx-150)/19)**2+((yy-88)/15)**2<1,5,3,8);d=nd.distance_transform_edt(fu);pen[fu,:3]=pal('100608')[0];z=fu&(d>5)&(yy>84);pen[z,:3]=P_LAVA[3];bo=nd.binary_dilation(fu,iterations=2)&~fu;pen[bo,:3]=P_LAVA[1]
    for dx in (-1,1): # clarão da queda na pedra dos lados
        z=mk&~fu&(np.abs(xx-150-dx*16)<5+3*ruido(W,H,3,14,8))&(yy>92);pen[z,:3]=np.clip(pen[z,:3]*[1.35,.95,.85]+[34,6,0],0,255).astype(np.uint8)
    p=c.poe
    p(coluna(112,9),270,8);p(t(15,3,2),330,8);p(t(9,8),372,9);p(pico(120,90,41),420,8);p(vela(),478,9);p(t(9,7),540,8);p(t(11,7),620,8);p(coluna(64,10),700,8)
    p(arv_d(),770,8);p(t(15,4,2,2),826,7)
    p(pen,1010,9);p(t(10,8,2),900,9);p(t(9,7),1110,10)
    p(vela(),1160,9);p(coluna(120,11),1220,8);p(t(15,3,2),1288,8);p(arv_d(),1370,8);p(t(10,7),1440,8);p(t(11,7),1560,8);p(t(13,6,2,3),1650,9);p(vela(),1712,9)
    p(ossada(),1800,9);p(t(15,4,2,2),1880,7);p(pico(150,120,43),1960,8)
    c.fecha(capim(LARG,14,912,P_CROSTA[:7],.7,(2,8)))
    poca=contorna(rio_lava(150,20,71),'2a0d11');cola(c.chao,poca,935+MARGEM,-2)
    c.rodape=rodape(1700,971,pal('0c080a 170c0f 2a1014 45161a 6a2220'),dens=1.0,extra=[(escuro(t(15,3,2),.5),420,-16),(escuro(t(15,4,2,2),.45),1100,-14)])
    garganta(c,-1,953)
    entrada(c,1,957,P_ROCHA,fechada=((30,10),(60,-40),(90,-50),(120,-104),(160,-90),(200,-150),(250,-170),(300,-240),(354,-255)),tam=28,musgo=P_CROSTA[2:7])
    c.fogos_=[('queda',Q,6,1010,8,9)]
    c.vida=dict(luzes=[[478,-26,26,'#ff9a3a'],[1160,-26,26,'#ff9a3a'],[1712,-26,26,'#ff9a3a'],[1010,-6,60,'#dc4c0c'],[560,-12,90,'#b02a0a'],[1500,-12,90,'#b02a0a'],[-62,-20,70,'#8a2408']],solta=dict(tipo='brasa',n=26,cores=['#ff9a3a','#ffd35a','#e0501a']))
    return c
FUMO=fumo()
if __name__=='__main__': roda('vorgath',[vorgath1,vorgath2],'Arte dos dois trechos de Vorgath: rocha, lava e chão desenhados aqui; montanhas, colossos, espinhos e montes saem do pacote GandalfHardcore Hell (uso e modificação liberados no jogo; o pacote original não é redistribuído).')
