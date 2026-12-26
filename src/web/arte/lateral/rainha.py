# Salão da Rainha, a sala da chefe do inferno (a mulher sobre o crânio, do pacote Hell): atrás dela, um arco de chifres com o pano carmim da
# coroa caindo dos dois lados, muralha de caveiras, velas e a lava que desce no meio. O piso é pedra fria e lisa, cinza-ardósia: o vermelho
# fica para ela e o laranja para o aviso do golpe. Pincéis de colosso.py, vorgath.py e fundo.py.
from colosso import *
import vorgath as VG,fundo as FU
from ceus import corre_nuvem,espalha,enxuga
P_AR=pal('14151b 22242d 343843 4b505d 666c7a 858b98 a8adb8 ccd0d8');P_PN=pal('16040a 300812 520e1c 78182a a2283a c84450 e6786c');P_OU=pal('3a200c 6e4418 a87428 dcae4c fbe08e')
def cortina(w,h,seed,lado=1):
    """o pano da coroa dela em tamanho de salão: pregas fundas, barra de ouro e a ponta em farrapos; preso num canto, abre para baixo"""
    o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);v=yy/h;u=xx/(w-1.) if lado>0 else 1-xx/(w-1.);l=.30+.70*v**1.15;b=h*(.88+.035*np.sin(u*9+seed)+.07*ruido(w,2,8,2,seed+1)[0]);x=u/np.maximum(.05,l);m=(x<1)&(yy<b);do=np.sin(x*17+seed+1.2*np.sin(v*3.1))*.5+np.sin(x*37+seed*2)*.18
    t=.44+.36*do-.10*x+(fbm(w,h,10,26,seed+2,3)-.5)*.30-.16*v;o[m]=tinta(np.clip(t,.03,.97),P_PN,.14)[m];z=m&(yy>b-9)&(yy<b-3);o[z]=tinta(np.clip(.55+.40*do,.05,.97),P_OU,.1)[z];z=m&(x>.955);o[z]=tinta(np.clip(.60+.3*np.sin(yy*.5),.05,.97),P_OU,.1)[z];fr=m&(yy>b-3)&((xx.astype(int)+seed)%3==0);o[fr]=0;return contorna(o,'100308')
def chifre(h,seed,vira_=0):
    """chifre colossal em anéis: sai do chão grosso e fecha o arco por cima dela"""
    w=int(h*.80);o=vazio(w,h+6);P=pal('140c0e 2c1c1c 4a3230 6e4e46 947062 bc9a80 dcc4a4 f4e8cc');tubo(o,[(w*.16,h+6,h*.105),(w*.09,h*.74,h*.096),(w*.13,h*.44,h*.078),(w*.32,h*.18,h*.054),(w*.62,h*.055,h*.030),(w*.96,h*.045,h*.006)],P,seed,casca=.35,fios=3)
    yy,xx=np.mgrid[0:h+6,0:w].astype(float);an=((yy*1.0+np.abs(xx-w*.16)*.55)%13);z=(o[...,3]>0)&(an<2)&(yy>h*.10);o[z,:3]=(o[z,:3]*.66).astype(np.uint8);z=(o[...,3]>0)&(an>=2)&(an<3.2)&(yy>h*.10);o[z,:3]=np.clip(o[z,:3]*1.22,0,255).astype(np.uint8);o=contorna(o,'140c0e');return vira(o) if vira_ else o
def piso_da_rainha(c,seed):
    """lajes largas de ardósia, gastas no miolo, com os anéis de um círculo lavrado em volta do lugar dela"""
    W,H=LARG,CHAO+BARRA;P,i,f,dx,dy=celulas_do_piso(W,H,seed,96,.30,.95);r=np.random.RandomState(seed+3);n=len(P);yy,xx=np.mgrid[0:H,0:W].astype(float);X=(xx-MARGEM-1040)/300.;Y=(yy-BARRA-88)/80.;R=np.hypot(X,Y);Z=(r.rand(n)[i]-.5)*4+(fbm(W,H,26,10,seed+7,3)-.5)*3-3*np.exp(-f/1.9)
    for a,l in ((1.0,.020),(.90,.012),(.52,.022)):Z=Z-3.4*np.exp(-((R-a)/l)**2)
    an=np.arctan2(Y,X);ru=(np.abs(R-.95)<.034)&(np.abs(((an*18/6.283)%1)-.5)<.16)&(ruido(W,H,7,3,seed+9)>.35);Z=Z-2.6*ru
    q=calmaria(seed=seed+8,fraco=.34);c.terra=pinta_piso(Z,P_AR,seed,amb=.46,dif=.46,forca=q,mancha=.12,tom=(r.rand(n)[i]-.5)*.07,junta=(f<1.0)&(ruido(W,H,30,14,seed+9)>.30));return f
def rainha1():
    from dungeon import indexa,aquieta
    c=Sala('rainha1','3a0e18','0a0709');c.im['quadros']=quadros_do_rio(2,RIO2);p=c.poe
    s=ceu(1024,300,'0c0508 1c080e 380e18 5c1822 86282a b4402e dc6c3c f4a458',29,.10,.14,1.0);c.camada('ceu',s,.02,-300);c.camada('fumo',corre_nuvem(1024,150,31,pal('180a0e 30141a 501e22 7c2e28 b04a34'),6,(240,420),(50,96),luz=(.05,.95),chato=.9),.04,-262,16)
    m=vazio(1024,190)
    for x,w,h,s_,v in ((120,300,150,3,((60,26,92),(150,34,112),(240,26,90))),(470,330,170,5,((66,28,96),(165,38,130),(264,28,96))),(840,320,152,7,((64,28,92),(160,34,114),(256,28,92)))):base(m,nevoa(FU.parede_de_cranios(w,h,s_*11,v),'7a2424',.50),x,189,True)
    c.camada('longe',aquieta(indexa(m,34),256,3),.14,-178);c.nevoa(.2,-110,110,'e86a3a',.28,5,43)
    # a lava que desce por trás dela
    LV=pal('6a1008 a4230a d9480c f57a18 ffab2e ffdc62 fff6b4');m=vazio(1200,300);pr=VG.queda_de_basalto(330,250,61,46,40);cola(m,nevoa(pr,'4a1420',.18),418-165,44);[cola(m,nevoa(VG.basalto(w,h,s_,VG.P_MOR),'4a1420',.24),x,294-h) for x,w,h,s_ in ((60,150,170,63),(640,170,190,65),(930,160,150,67))];c.camada('meio',aquieta(indexa(beira_acesa(m,'ff8a40',(1,0),.4,1),40),256,3),.34,-290)
    c.quadros([(queda(46,190,71,LV,8,topo=5,larga=1.12,fios=(2.8,34),veloz=1,espuma=.9),8,418,-2,9)],.34,1200);c.nevoa(.4,-84,90,'ff7a3c',.26,6,61)
    piso_da_rainha(c,81);corte(c.terra,170+BARRA,P_AR[:6],'0a0709',83)
    lago_=Rio([(520,-22),(640,-34),(820,-42),(1040,-46),(1250,-48),(1480,-44),(1620,-36),(1730,-24)],[(520,-18),(640,-12),(820,-8),(1040,-5),(1250,-4),(1480,-7),(1620,-12),(1730,-19)],85,(9.,3.2));lon,y0=beira_longe(lago_.W,lago_.yt,87,VG.P_MOR,pal('140e14 241a22 382a34 504048 6e5a62'),None,alt=(6,14),campo=8,fios=0,pedra=True,pontas=60);c.fixo('margem',tingida(lon,'ff8a30',.5,lon.shape[0]-30,lon.shape[0]),lago_.xa,y0)
    c.mapas.append(mapa_de_lava(lago_,dict(LAVA,v=[14,24])));c.op('a',0);yb,cr=nossa_margem(c,[lago_],89,P_AR[2:],falha=.10,elevacoes=[(330,90,-14),(1740,60,-12)],limiar=-6,lasca=(P_AR,13,P_AR[3:]),tam=(3,7));sombra_da_frente(c.terra,-BARRA,.30,130,44)
    # marco: o arco de chifres e o pano da coroa
    X=1232;c.solo();mc=lambda w,h,s_,g=():FU.monte_de_cranios(w,h,s_,FU.P_OSC,g)
    p(cortina(150,232,91,1),X-250,8,False);p(cortina(150,232,93,-1),X+250,8,False);p(chifre(196,95),X-128,12);p(chifre(196,97,1),X+128,12);p(chifre(140,99),X-216,14);p(chifre(140,101,1),X+216,14)
    for w,h,s_,x,y,g in ((170,54,103,X-262,16,((60,48,2.4),)),(180,58,105,X+262,16,((116,52,2.6),)),(120,34,107,X-150,19,()),(120,34,109,X+150,19,())):p(mc(w,h,s_,g),x,y,False)
    # paredes do ossário dos dois lados, por onde a sala fecha
    p(FU.parede_de_cranios(260,236,111,((58,30,110),(146,40,146),(220,24,96))),548,10);p(FU.parede_de_cranios(230,230,113,((60,32,120),(158,40,140))),1674,10);p(mc(110,30,115),470,16);p(mc(120,32,117),664,16);p(mc(120,30,119),1590,17);p(cortina(96,190,121,1),804,9,False)
    beirada_de_pedras(c,123,P_AR,20,livre=lambda x:x<900 or x>1560);c.fecha();sombra_do_pe(c);c.pecas_fixas()
    vq=VG.velas_q();VQ=[]
    for x,y in ((720,18),(880,17),(1060,22),(1404,22),(1560,18),(430,20)):VQ.append((vq,6,x,y,8,x%5));c.LZ+=[[x,y-44,34,'#ff9a3a'],[x,y+4,38,'#ff9a3a',.36]]
    c.quadros(VQ);G=c.grupo();qb=lambda w,h,s_:VG.basalto(w,h,s_,P_AR);T=lambda s_,l:cortina(150,240,s_,l)
    G.poe(T(131,1),330,-30).poe(T(133,-1),1742,-30);barreira(c,G,[(qb(150,150,135),292,12,None),(mc(110,60,137),290,62,None),(qb(110,92,139),272,112,None),(mc(120,56,141),282,168,None),(qb(160,160,143),1756,12,None),(mc(120,62,145),1760,62,None),(qb(116,96,147),1776,114,None),(mc(120,56,149),1770,170,None)])
    c.LZ+=[[x,-18,84,'#c8440c'] for x in (780,940,1100,1364,1520)]+[[X,-90,110,'#d8501c'],[X,10,90,'#a83a10',.30]];c.manchas(-2,176,'14121a',.22,-30,151,64,.48,0);c.manchas(-122,140,'ff7a3a',.11,26,152,32,.54)
    for per,y in ((2.3,0),(3.4,0)):c.op('e','bolha',per,y,['#d9270e','#ff7312','#77101b','#ffe890'],0)
    c.op('h',c.FG);c.op('l',c.LZ);RP=pal('070508 100c11 1c161d 2c232d 4a3a46');c.camada('rodape',rodape_de(1700,54,153,RP,[(mc(110,38,155),170,8),(mc(150,40,157),720,10),(qb(80,36,159),1180,8),(mc(130,38,161),1500,10)]),1.2,130,frente=True)
    c.camada('alto',VG.alto_de_correntes(1500,80,163,RP,[(120,330,36,-12),(820,400,26,14)]),1.15,topo=True,frente=True);c.nevoa(1.05,8,166,'8a4a54',.07,12,165,frente=True);c.nevoa(1.0,-90,130,'ff8a50',.10,8,167,frente=True)
    c.solta('brasa',70,['ffe28a','ff8a3a','c83a1a'],-112,150);c.solta('poeira',40,['c8c0c4','8a8290','ece4e8'],-112,150);c.sons=[['lavaqueda',X,460,.6],['lava',1232,420,.5],['lava',800,260,.4],['fogo',1040,500,.3],['vento',1024,1200,.3]];return enxuga(c,170)
if __name__=='__main__':roda_vivo('rainha',[rainha1],'Salão da Rainha, sala da chefe do inferno: desenhado aqui; os crânios com vela saem do pacote GandalfHardcore Hell, modificados (uso liberado no jogo; o original não é redistribuído).')
