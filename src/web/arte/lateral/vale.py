# Vale dos Dinossauros (quest do nível 15, 24/12/2026): a mesma arte do Vale da Caldeira (dino.py), em outra hora e em outro canto. Aqui é de manhã, acabou de
# chover e a mata é fechada: árvores que não cabem na tela, névoa no chão e os pescoçudos andando ao longe. 1: a clareira das pegadas, com o acampamento da
# Caçadora desfeito. 2: os ninhos. 3: a toca do Tirano, com a boca da caverna atrás dele.
from dino import *
from mundos import saidas
from ruptura import Barro,pedras_no_pe
import bosque as BO, pecas as PC
CEU_M='447f8a 5a9894 78ac9c 98c0a4 b4d0aa ccdcb0 dce4b8 e8e8c4';AR='7cb4a4';AR2='a4d0b0'
LAMA=pal('2c241c 42362a 5c4a38 76604a 90785c ac9472 c8b08c');MATO=pal('10281c 1c4024 2c5a2c 44782f 64963a 90b44c c0d46c');TRONCO=pal('1a1614 32261e 4c3a2a 6a5138 8c6c48 b0905f d0b480');POCA=pal('1e2420 303a30 4c5c4c 74887a a4bca4 dcecd0')
PEDRA=pal('1a2022 303a38 4a564e 687664 88967c a8b498 ccd4b8')
def pescocudo(L,seed,p,passo=0.,come=0.):
    """um pescoçudo de lado, de corpo inteiro. L: do focinho à ponta da cauda. passo: em que ponto da passada; come: cabeça lá no alto (0) ou na copa baixa (1)"""
    H=int(L*.72);W=int(L*1.06);b=Barro(W,H);x=lambda u:W*.02+u*L;y=lambda v:H-3-v*L;r=L/200.
    for i,(u,f) in enumerate(((.40,.5),(.60,0.))):                                                # as pernas de lá, na sombra
        a=.035*math.sin(2*math.pi*(passo+f));b.tubo([(x(u),y(.20),9*r),(x(u+a*.5),y(.10),6.4*r),(x(u+a),y(.0),6.6*r)],k=2,z=-10,mat=1)
    b.bola(x(.50),y(.255),38*r,20*r,rz=17*r);b.bola(x(.40),y(.25),20*r,17*r,rz=14*r,k=8*r);b.bola(x(.60),y(.245),20*r,18*r,rz=14*r,k=8*r)
    b.tubo([(x(.62),y(.27),15*r),(x(.72),y(.25),9*r),(x(.84),y(.19),4.6*r),(x(.98),y(.15+.03*math.sin(seed)),1.3*r)],k=6*r)
    q=.60-.16*come;b.tubo([(x(.36),y(.27),14*r),(x(.27),y(.36),9.4*r),(x(.19),y(.40+q*.22),7*r),(x(.13),y(.10+q*.88),5.4*r),(x(.085),y(q+.005),4.8*r)],k=7*r)
    b.bola(x(.070),y(q+.012),8*r,5.4*r,rz=5*r,k=2*r);b.bola(x(.040),y(q-.002),6*r,3.8*r,rz=4*r,k=2*r)
    for u,f in ((.37,0.),(.635,.5)):a=.035*math.sin(2*math.pi*(passo+f));b.tubo([(x(u),y(.22),11*r),(x(u+a*.5),y(.11),7.6*r),(x(u+a),y(.0),8*r)],k=4*r,z=6)
    return recorta(b.pinta([p,(p*.80).astype(int)],seed,amb=.30,dif=.62,mancha=.10,grao=.03,limpo=4,pont=.1))
def ao_longe(c,seed,manada,vx=520):
    """a manhã do vale: céu claro, serra na névoa, a manada e duas fileiras de árvores"""
    c.camada('*ceu',firmamento(CEU_M,5,1.15,.05,1024,292),.05,-292);c.camada('*nuvens',cirros(1408,120,7,pal('a8c8b4 c8dcb8 e4ecd0'),.46,(170,12)),.08,-262,-4,.7)
    m=vazio(1300,170);sr=serra(1300,110,71,pal('5c9c98 6cac a0'.replace('ac a0','aca0')+' 80bcac 98ccb8 b4dcc4'),alt=.72,esc=120,inclina=.12);cola(m,sr,0,60);c.camada('*serra',indexa(m,24),.10,-150)
    m=vazio(1400,190)
    for x,L,s_,pa,co,f in manada:a=pescocudo(L,s_,pal('2c5450 3c6c60 508470 6c9c80 8cb490 b0ccA4'.lower()),pa,co);a=vira(a) if s_%2 else a;base(m,nevoa(a,'94c0a4',f*.72),x,186-int(20*f))
    c.camada('manada%d'%seed,indexa(m,48),.16,-150,1.6)
    A_=mata_do_vale();L_=vazio(1200,84);r=random.Random(seed)
    for k in range(19):a=A_[(k*3+seed)%4];a=vira(a) if (k+seed)%2 else a;a=a[:int(a.shape[0]*.8)];cola(L_,nevoa(a,'78b09c',.34),int(k*1200/19)+r.randrange(-12,12)-20,84-a.shape[0]+r.randrange(0,16),True)
    y=np.arange(84)[:,None];f=np.clip((y-46)/38.,0,1)+(bay(84,1200)-.5)*.2;q=(np.floor(np.clip(f,0,.999)*5)/5*.85)[...,None];L_[...,:3]=np.where(L_[...,3:]>0,L_[...,:3]*(1-q)+pal('a0ccb0')[0]*q,0).astype(np.uint8)
    c.camada('*mata',indexa(L_,48),.22,-72);c.nevoa(.26,-48,52,'dcf4dc',.46,-7,seed+3)
def arvoredo(c,seed,n=5,vaos=(),r0=(9,17)):
    """a fileira do meio: troncos altos que saem pelo alto da tela, na névoa, com samambaia no pé"""
    m=vazio(1560,292);r=random.Random(seed)
    for k in range(n*2):
        x=int((k+.5+r.uniform(-.3,.3))*1560/(n*2))
        if any(a<x<b for a,b in vaos):continue
        R=r.uniform(*r0)*(1. if k%2 else .62);f=.42 if k%2 else .60;w=int(R*7)
        a=BO.colosso(w,292,seed+k*3,TRONCO,R,cordoes=5,nos=1,torce=.3,topo=.86,musgo=MATO[1:],q=.66);base(m,nevoa(a,AR if k%2 else AR2,f),x,292)
    for k in range(34):a=FETOS[r.randrange(6)];base(m,nevoa(a if k%2 else vira(a),AR,.36),r.randrange(1560),292+r.randrange(0,8),True)
    c.camada('arvoredo',indexa(m,48),.42,-278);c.nevoa(.5,-40,48,'d0ecd0',.34,12,seed+5)
def agua_parada(v,z,seed):
    """água de chuva na lama: funda e escura no meio, com o céu claro deitado nela em riscos curtos e a beira de baixo acesa"""
    H,W=z.shape;d=nd.distance_transform_edt(z);u=np.clip(d/max(4.,d.max()*.55),0,1);r=fbm(W,H,26,3,seed+3,3);t=.62-.34*u+(r-.5)*.36;v[z]=tinta(np.clip(t,.04,.80),POCA,.18)[z][...,:3]
    q=z&(d>2)&(fbm(W,H,30,2.2,seed+9,2)>.66);v[q]=POCA[4];q&=fbm(W,H,14,2,seed+11,2)>.60;v[q]=POCA[5];b=z&~np.roll(z,1,0);v[b]=POCA[0];b=z&~np.roll(z,-1,0);v[b]=POCA[4]
def pe_de_tres_dedos(c,x,y,s,seed,vai=1,agua=True):
    """pegada de três dedos afundada na lama: beira levantada, parede escura, a marca da unha na ponta e a água da chuva no fundo"""
    T_=c.terra;W=int(s*2.8);H=int(s*1.6);yy,xx=grade(W,H);cx,cy=W*.36,H*.5;X=xx-cx;Y=(yy-cy)/.54;d=np.full((H,W),9.)
    for a in (-.60,0.,.60):
        l=s*(1.05 if a==0 else .90);u=np.clip((X*math.cos(a)+Y*math.sin(a))/l,0,1);q=np.hypot(X-u*l*math.cos(a),Y-u*l*math.sin(a))/(s*(.29-.10*u-.13*np.clip(u-.82,0,1)/.18));d=np.minimum(d,q)
    d=np.minimum(d,np.hypot(X/(s*.44),Y/(s*.50)));d+=(fbm(W,H,7,5,seed,2)-.5)*.30
    if vai<0:d=d[:,::-1];cx=W-cx
    x0,y0=int(x+MARGEM-cx),int(y+BARRA-cy);S=T_[y0:y0+H,x0:x0+W];ok=S[...,3]>0;v=S[...,:3].astype(float)
    e=(d>=1)&(d<1.55);v[e]=v[e]*.80+np.array(LAMA[5])*.20;cima=np.roll(d<1,-2,0)&(d>=1);v[cima]=v[cima]*.6+np.array(LAMA[6])*.4;baixo=np.roll(d<1,2,0)&(d>=1);v[baixo]=v[baixo]*.45+np.array(LAMA[6])*.55
    f=d<1;v[f]=v[f]*.50;v[f&(~np.roll(f,2,0)|~np.roll(f,3,0))]*=.62
    if agua:agua_parada(v,(d<.72)&np.roll(d<.9,3,0),seed)
    S[...,:3]=np.where(ok[...,None],np.clip(v,0,255),S[...,:3]).astype(np.uint8)
def trilha_de_pegadas(c,P,s,seed,vai=1):
    for i,(x,y) in enumerate(P):pe_de_tres_dedos(c,x,y+(9 if i%2 else -9),s,seed+i*3,vai)
def poca(c,x,y,a,b,seed):
    x0,x1=int(x+MARGEM-a*1.5),int(x+MARGEM+a*1.5);y0,y1=int(y+BARRA-b*1.7),int(y+BARRA+b*1.7);w,h=x1-x0,y1-y0;yy,xx=grade(w,h);d=((xx-w/2)/a)**2+((yy-h/2)/b)**2+(fbm(w,h,24,9,seed,3)-.5)*1.9;S=c.terra[y0:y1,x0:x1];ok=S[...,3]>0;v=S[...,:3].astype(float)
    e=(d>=1)&(d<1.6);v[e]*=.80;e=(d>=1)&(d<1.22);v[e]*=.80;agua_parada(v,d<1,seed);S[...,:3]=np.where(ok[...,None],v,S[...,:3]).astype(np.uint8)
def chao_molhado(c,seed,L,elev,fixa=()):
    cam=chao_calmo(c,seed,LAMA,MATO[1:],30,longe=('a8c8a0',.24),tipo='terra',cam_=clareiras(seed,L,(88,48,16),16,.10,fixa));espalha(c,cam,[pedra_solta(12,7,3,PEDRA),pedra_solta(9,5,5,PEDRA),pedra_solta(16,8,7,PEDRA)],seed+7,20,k=.75);corte(c.terra,170+BARRA,PEDRA[:6],'0c1412',seed+9)
    yb,cr=nossa_margem(c,[],seed+11,None,elevacoes=elev,limiar=-5,lasca=(PEDRA,10,MATO[3:]));luz_na_crista(c,yb,'e8f4b0',.42);sombra_da_frente(c.terra,-BARRA,.30,128,44);c.yb=yb;return cam
def samambaias(c,g,seed,n=46,livre=lambda x:True):
    """a linha de trás: samambaia de todo tamanho, pedra com musgo e bromélia aqui e ali"""
    r=random.Random(seed)
    for k in range(n):
        X=int(-130+(k+r.uniform(.1,.9))*2310/n);q=r.random()
        if not livre(X):c.poe(vira(PEDS[k%6]) if k%2 else PEDS[k%6],X,r.randrange(3,7),False);continue
        a=PC.luz_(BO.samambaia(r.randrange(46,78),r.randrange(28,50),seed+k,MATO[1:]),(1,1,1)) if q<.42 else PEDS[r.randrange(6)] if q<.58 else BROMS[r.randrange(5)] if q<.66 else FETOS[r.randrange(6)];a=vira(a) if r.random()<.5 else a;dy=r.randrange(3,10)
        if q<.42 or q>=.66:h=a.shape[0];g.poe(a,X,dy,[h,2,3.4,3,0])                                        # a folhagem balança; a pedra e a flor ficam
        else:c.poe(a,X,dy,False)
def tronco_vivo(c,g,x,dy,R,seed,cipos=2):
    """árvore que não cabe na tela, com cipó balançando"""
    a=BO.colosso(int(R*6.4),320,seed,TRONCO,R,cordoes=8,nos=3,musgo=MATO[1:],q=.52);c.poe(a,x,dy);r=random.Random(seed)
    for k in range(cipos):
        h=r.randrange(70,150);o=vazio(14,h);xs=[7+2.4*math.sin(i*.07+k) for i in range(h)]
        for i in range(h):
            X=int(xs[i]);o[i,X]=[*MATO[2],255];o[i,X+1]=[*MATO[0],255]
            if i%7==k%7:s_=1 if (i//7)%2 else -1;o[i,X+s_*2]=[*MATO[4],255];o[i,X+s_*3]=[*MATO[4],255];o[min(h-1,i+1),X+s_*2]=[*MATO[3],255]
        g.pendura(o,x+int(R*r.uniform(-1.9,1.9)),-292,[0,h,3.2,3,0])
def acaba_vale(c,seed,g,G,sons,livre=lambda x:True):
    c.fecha();sombra_do_pe(c);c.im['plano']=c.plano;ordena(c,g,G);relva_viva(c,seed,MATO[2:],c.yb,lambda x:-120<x<2170 and livre(x),110,20,(4,14),.60,3.6);c.op('l',c.LZ);c.nevoa(.95,-34,54,'e8f8e0',.20,-9,seed+1);c.manchas(4,164,'123024',.20,11,45,64,.50,0);c.manchas(4,164,'f4ffb8',.15,5,41,64,.55);frente_do_vale(c,seed)
    c.nevoa(1.05,20,140,'e0f4dc',.10,18,seed+2,frente=True);c.solta('folha',12,[('64963a','c0d46c'),('8c6c48','d0b480')],-90,150);c.solta('poeira',26,['e8fcd8','ffffff'],-120,140);c.sons=sons;return enxuga(c)
def abre_vale(k,seed,manada,elev,trilha,arv=5,vaos=(),fixa=()):
    c=Palco(k,'84b8a4','0c1412');ao_longe(c,seed,manada);arvoredo(c,seed+61,arv,vaos);chao_molhado(c,seed+131,trilha,elev,fixa);return c,c.grupo(),c.grupo()
def barraca_caida(seed):
    """a barraca da Caçadora depois do pisão: lona rasgada e murcha, um mastro partido em pé"""
    a=barraca_de_lona(104,60,seed,pal('1c2a1c 34482c 54683c 7c8c54 a8b074 d8d8a4'),False);h,w=a.shape[:2];o=vazio(w,h);yy,xx=grade(w,h);t=xx/w;q=.42+.30*np.abs(t-.30)+.08*np.sin(xx*.21);Y=h-(h-yy)/np.clip(q,.2,1)
    iy=np.rint(Y).astype(int);ok=(iy>=0)&(iy<h);o[ok]=a[iy[ok],xx.astype(int)[ok]];r=random.Random(seed)
    for k in range(3):                                                                                 # três rasgos: os dedos
        x0=w*(.44+.12*k);z=(np.abs(xx-(x0+(yy-h*.6)*.35))<2.6-np.abs(yy-h*.72)/12.)&(o[...,3]>0);o[z,:3]=pal('10140e')[0]
    m=vazio(w+10,h+34);tubo(m,[(w*.36,h+34,3.),(w*.33,h*.55,2.8),(w*.30,14,2.2)],CASCA,seed,casca=.4,fios=2);cola(m,o,4,34);return recorta(contorna(m,'10140e'))
def vale1():
    """a clareira das pegadas"""
    c,g,G=abre_vale('vale1',5,[(300,250,3,.1,.0,.30),(640,190,4,.4,.6,.46),(1090,220,7,.7,.2,.38)],[(-70,100,-10),(330,80,-13),(860,110,-8),(1420,90,-12),(1960,120,-9)],[(170,96,190,60),(640,92,260,66),(1130,96,250,64),(1640,92,250,60),(1980,92,150,48)],vaos=((330,560),))
    trilha_de_pegadas(c,[(430+i*168,92+int(10*math.sin(i*1.3))) for i in range(8)],44,31);poca(c,300,120,64,13,51);poca(c,1890,112,58,12,53);c.fixo('chao',c.terra,-MARGEM,-BARRA);p=c.poe
    samambaias(c,g,133,44);saidas(c,140)
    tronco_vivo(c,g,214,8,34,11);tronco_vivo(c,g,1010,7,27,13);tronco_vivo(c,g,1790,8,38,15)
    for x,dy,h_,s_,i_ in ((420,8,116,17,.10),(1220,8,132,19,-.10),(1560,7,104,23,.12)):poe_palmeira(c,g,x,dy,h_,s_,inc=i_,p=FOLHAS if s_%2 else FOLHA)
    p(barraca_caida(3),740,17);peca_=lambda a:a if isinstance(a,np.ndarray) else recorta(a.o);p(peca_(C.caixote(3)),836,20);p(peca_(C.barril(5)),646,19);p(peca_(C.saco(9)),862,25);p(estaca_torta(70,7,CASCA,pal('4a3c30 6a5a44 a08c68 d0bc90'),2),610,12)
    p(BO.tronco_caido(150,58,5,TRONCO,MATO[1:]),1420,16);p(corta_(PALM_B),560,10);p(rocha_modelada(84,48,[(24,48,22),(42,34,26),(62,48,20)],5,PEDRA,16,5,.6),1640,12);p(fossil(11),1096+34,12)
    for x,k in ((330,0),(930,4),(1310,0),(1700,3)):p(BROMS[k],x,13)
    c.LZ+=[[1290,-60,120,'#e8ffc0',.30],[500,-50,110,'#e8ffc0',.26]];return acaba_vale(c,1,g,G,[['vento',1024,1500,.4]],lambda x:not(690<x<795 or 815<x<878 or 1345<x<1495 or 1600<x<1682))
def ninho_cheio(w,h,s_,n,parte=None):
    GAL=pal('16140e 302a1a 50462a 746840 9c905c c4bc84');OV=pal('38504c 5c8078 88aca0 b8d4c0 e0f0dc fcfff4');MO=pal('3c6858 5c8c70 88b088');na,nb=ninho(w,h,s_,GAL);nn=vazio(na.shape[1],na.shape[0]+14);cola(nn,na,0,14)
    for k in range(n):base(nn,ovo(22,30,s_*7+k,OV,MO,k==parte),int(w*.27+k*w*.46/max(1,n-1)),h*.56+(k%2)*2+14)
    cola(nn,nb,0,14);return nn
def vale2():
    """os ninhos: montes de galho no meio da samambaia, com casca por todo lado"""
    c,g,G=abre_vale('vale2',17,[(420,170,5,.2,.8,.46),(880,280,8,.6,.1,.26)],[(-60,90,-14),(260,90,-16),(620,80,-9),(1100,140,-14),(1560,90,-10),(1960,110,-14)],[(150,96,180,58),(560,92,230,64),(1060,98,280,68),(1560,92,240,62),(1960,94,170,52)],vaos=((700,1000),))
    poca(c,820,118,70,13,61);poca(c,1400,110,54,11,63);trilha_de_pegadas(c,[(1740+i*130,96) for i in range(3)],38,71);trilha_de_pegadas(c,[(180+i*70,112) for i in range(4)],17,81);c.fixo('chao',c.terra,-MARGEM,-BARRA);p=c.poe
    samambaias(c,g,233,50,lambda x:not any(abs(x-q)<64 for q in (560,1100,1500)));saidas(c,240)
    tronco_vivo(c,g,330,8,30,21);tronco_vivo(c,g,1310,7,36,25);tronco_vivo(c,g,1960,8,28,27)
    for x,w,h,s_,n,pa,dy in ((560,128,46,3,4,1,17),(1100,176,58,5,5,3,19),(1500,116,42,7,3,None,17)):assenta_largo(c,x,12,w*.56,8);p(ninho_cheio(w,h,s_,n,pa),x,dy)
    OV=pal('38504c 5c8078 88aca0 b8d4c0 e0f0dc fcfff4');MO=pal('3c6858 5c8c70 88b088')
    for k,(x,dy) in enumerate(((690,24),(960,27),(1226,25),(1622,23))):q=ovo(26,32,41+k,OV,MO,1);p(recorta(q[int(q.shape[0]*.42):]),x,dy)
    for x,dy,h_,s_,i_ in ((110,8,140,41,.12),(820,8,124,43,-.10),(1690,8,146,47,.08),(1830,7,110,49,-.12)):poe_palmeira(c,g,x,dy,h_,s_,inc=i_,p=FOLHAS if s_%4==1 else FOLHA)
    p(rocha_modelada(104,60,[(32,60,28),(52,40,32),(74,60,28)],9,PEDRA,16,5,.6),1408,11);p(BO.tronco_caido(140,54,9,TRONCO,MATO[1:]),930-10,12)
    for x,k in ((250,0),(470,3),(1010,4),(1590,0),(1880,2)):p(BROMS[k],x,13)
    c.solta('borboleta',5,[('e8f8a0','ffffff'),('f0904c','fce0a0')],-70,60);c.LZ+=[[850,-60,130,'#e8ffc0',.32]];return acaba_vale(c,2,g,G,[['vento',1024,1500,.3]],lambda x:not(478<x<642 or 1355<x<1560))
def boca_da_toca(seed=5,w=430,h=196):
    """o paredão com a caverna do Tirano: arco escuro, três riscos de garra de cada lado e musgo que pende"""
    a=falesia(w,h,seed,PEDRA,MATO[2:],None,2);H,W=a.shape[:2];yy,xx=grade(W,H);cx=W*.50;hb=H*.62;n=(fbm(W,H,22,22,seed+3,3)-.5)*.30;d=np.hypot((xx-cx)/(W*.20),np.minimum(0,(yy-(H-hb*.50)))/(hb*.50))+n;z=(d<1)&(a[...,3]>0);v=np.clip(1-d,0,1)
    B_=pal('0a0e10 141c1a 22302a 34463a 4c6050');t=np.clip(.92-v*1.5+(fbm(W,H,14,14,seed+7,3)-.5)*.45,.02,.95);a[z]=tinta(t,B_,.16)[z];m=a[...,3]>0;e=(d>=1)&(d<1.08)&m;a[e,:3]=np.clip(a[e,:3].astype(float)*.66,0,255);e=(d>=1.08)&(d<1.16)&m&(yy<H-hb*.35);a[e,:3]=np.clip(a[e,:3].astype(float)*1.20+10,0,255)
    for s_ in (-1,1):
        for k in range(3):
            P=[(cx+s_*(W*.265+k*12)+s_*i*.26,H-hb*(.80-.05*k)+i,2.3*math.sin(math.pi*min(1,(i+4)/50))) for i in range(48)]
            for X_,Y_,l in P:
                X_,Y_,l=int(X_),int(Y_),max(0,int(round(l)))
                if 0<=Y_<H:q=np.zeros(W,bool);q[X_-l:X_+l+1]=True;q&=a[Y_,:,3]>0;a[Y_,q,:3]=PEDRA[0];q=np.zeros(W,bool);q[X_+l+1:X_+l+2]=True;q&=a[Y_,:,3]>0;a[Y_,q,:3]=PEDRA[6]
    r=random.Random(seed)
    for k in range(26):
        x=int(cx+r.uniform(-.24,.24)*W);ys=np.where(z[:,x])[0]
        if len(ys):l=r.randrange(8,34);y0=ys[0]-4
        else:continue
        for i in range(l):
            if 0<=y0+i<H:a[y0+i,x]=[*MATO[4 if i<l*.4 else 3],255];a[y0+i,min(W-1,x+1)]=[*MATO[1],255]
    return a
def vale3():
    """a toca do Tirano"""
    X=1024;c,g,G=abre_vale('vale3',29,[(200,210,9,.3,.3,.36),(1240,180,6,.5,.5,.46)],[(-60,100,-14),(300,90,-12),(1024,200,-6),(1720,90,-12),(2010,110,-14)],[(160,96,200,60),(640,94,300,68),(1100,98,360,74),(1600,94,290,66),(1970,94,160,52)],vaos=((560,1010),))
    poca(c,420,122,60,12,91);poca(c,1650,120,72,13,93);trilha_de_pegadas(c,[(610+i*190,96) for i in range(5)],50,95,-1);c.fixo('chao',c.terra,-MARGEM,-BARRA);p=c.poe
    a=boca_da_toca();samambaias(c,g,333,44,lambda x:abs(x-X)>250);assenta_largo(c,X,5,230,9);p(a,X,9);pedras_no_pe(p,X-150,120,165,PEDRA,12,(14,30),5);pedras_no_pe(p,X+132,110,167,PEDRA,12,(14,30),4);saidas(c,340,(-1,))
    tronco_vivo(c,g,190,8,36,41);tronco_vivo(c,g,1470,8,32,43);tronco_vivo(c,g,1900,8,38,45)
    p(costelas(5,132,5,29),470,13);p(vira(costelas(4,104,9,27)),1330-20,14);p(cranio_do_vale(),700,19);p(vira(cranio_do_vale()),1220,24);p(vira(fossil(7)),1680,14)
    for k,(x,dy) in enumerate(((610,24),(806,27),(1296,28),(1560,24),(330,22))):p(ossada_solta(2+k),x,dy)
    for x,dy,h_,s_,i_ in ((330,8,130,51,.12),(660,7,104,53,-.12),(1600,8,120,55,.10),(2060,8,134,57,-.08)):poe_palmeira(c,g,x,dy,h_,s_,inc=i_,p=FOLHAS if s_%4==3 else FOLHA)
    for x,k in ((250,1),(570,4),(1420,2),(1790,0)):p(BROMS[k],x,13)
    c.LZ+=[[X-300,-70,140,'#e8ffc0',.28],[X+330,-70,140,'#e8ffc0',.28]];return acaba_vale(c,3,g,G,[['vento',1024,1500,.5]],lambda x:not(672<x<730 or 805<x<1250))
if __name__=='__main__':roda_vivo('vale',[vale1,vale2,vale3],'Vale dos Dinossauros (quest do nível 15): a arte do Vale da Caldeira (dino.py) de manhã, na mata fechada.')
