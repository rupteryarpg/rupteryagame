# Vorgath: garganta vulcânica. Céu alaranjado e montanhas do pacote GandalfHardcore Hell (licença de uso no jogo; o original
# fica fora do Git, em $RP_HELL), rocha preta com crosta carmim, lava como rio e queda. Nenhuma peça montada em grade.
import sys,os
from vida import *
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
    W,H=250,108;o=vazio(W,H);p=pal('14080b 2a0d11 45121a 6a1a1c 8f2622 b43c28 d8643a');yy,xx=np.mgrid[0:H,0:W].astype(float)
    m=(xx>12)&(xx<142-(yy-6)*1.1+6*ruido(W,H,6,5,seed))&(yy>5)&(yy<25)|(xx>196)&(xx<240)&(yy>5+(240-xx)*0)&(yy<25)&(xx>206+(yy-6)*.6+6*ruido(W,H,6,5,seed+1))
    t=.62-.028*(yy-5)+(fbm(W,H,14,6,seed,3)-.5)*.6;t=np.where((yy<9)|(yy>=21)&(yy<23),t+.14,t);t=np.where((yy>=9)&(yy<10)|((xx-3*np.floor(yy/9))%31<1),.08,t);v=tinta(t,p,.2,m)
    for x in (44,206):
        c=coluna(H-20,x,0,17);base(o,c,x,H)
    cola(o,contorna(v,'0f0b0e'),-1,-1);r=random.Random(seed)
    for x in (24,60,96,226): base(o,pico(16,18,x,n=1),x,8)
    for x,w,h in ((118,44,22),(150,30,15),(84,24,12)): base(o,rocha(silhueta(w,h,lambda u:.62+.3*math.sin(u*5+x),x,2,7),x,p,30,contorno=True),x,H)
    return o
def arv_d(): return recorta(arq('GandalfHardcore The Damned Enemies and NPCs/Tree Damned.png')[0:64,0:64])
def velas_q():
    """o crânio com vela, nos 6 quadros do pacote"""
    a=arq('GandalfHardcore The Damned Enemies and NPCs/Skull with candle.png')[0:64];L=[a[:,i*64:i*64+64] for i in range(6)];m=np.any([q[...,3]>0 for q in L],0);ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0];return np.concatenate([q[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1] for q in L],1)
def fundo_pacote(n,y0,y1): return arq('GandalfHardcore Hell background/'+n+'.png')[y0:y1].copy()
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
    r=random.Random(seed);H,W=c.chao.shape[:2];M=[]
    for _ in range(n):
        x=r.randrange(30,W-60);y=r.randrange(26,150);L=r.randrange(18,64);a=r.choice([0,3.14])+(r.random()-.5)*.7
        for i in range(L):
            a+=(r.random()-.5)*.55;x+=math.cos(a);y+=math.sin(a)*.55;X,Y=int(x),int(y)
            if not(1<X<W-2 and 22<Y<160):break
            g=1-abs(i/L-.5)*2;c.chao[Y,X,:3]=P_LAVA[int(2+4*g)]
            for dx,dy in ((0,1),(1,0),(0,-1)):
                v=c.chao[Y+dy,X+dx];
                if v[0]<160:c.chao[Y+dy,X+dx,:3]=P_LAVA[1 if g>.4 else 0]
            if i==L//2:M.append((X-MARGEM,Y))
    return M
CEU=ceu(1024,300,'8a1c08 a82806 c03606 d04a0a de6212 e87c1e f09a34 f7bd58',5,.07,.5,1.2)
FUMO=None
def fumo():
    r=random.Random(3);o=vazio(1024,170)
    for k in range(8): W=r.randrange(170,380);H=r.randrange(22,50);cola(o,cumulo(W,H,21+k,P_FUMO,luz=(.1,.95),n=int(W/8),chato=.9),int((k+r.random()*.6)*128),int(r.random()*110),True)
    return o
def comum(c,seed):
    c.camada('*ceu',CEU,.03,-300);c.camada('*fumo',FUMO,.05,-250,4.2);
    c.camada('*longe',fundo_pacote('back layer',96,260),.08,-184);c.camada('*meio',fundo_pacote('middle layer',96,270),.15,-190);c.op('n',.15,-150,110,'#c84a18',.20,3,seed,64,.48,1)
PC=pal('140a0c 2a1214 45201c 6e2f22 a84a2a e88a3a');P_MT=pal('17090c 260c10 3a1016 52151a 6e1b1c 8a2520 a83826');P_TB=pal('170f10 251718 351f1e 482926 5e352e 78463a 94604c')
def costela(h,seed,vira_=0):
    """costela gigante fincada no chão: marco de osso da estrada"""
    w=34;o=vazio(w,h+4);tubo(o,[(8,h+2,5.2),(6,h*.72,4.6),(8,h*.42,3.8),(15,h*.18,2.6),(26,5,1.1)],P_OSSO,seed,casca=.35,fios=3);base(o,monte(26,12,seed),10,h+4);return vira(o) if vira_ else o
def braseiro_v(c,x,dy,raio=48):braseiro(c,x,dy,'v',.8,raio,cor=lambda a:troca(a,pal('140a0c 2a1416 45201e 6e302a 9a4634 c87a52'),.02,.95))
def passagem(c,lado,g):
    """a estrada de pedra passa entre braseiros e costelas fincadas e segue"""
    X=ponta(lado);a=costela(66,5);b=costela(58,7,1);E=lambda q:q if lado>0 else vira(q);c.poe(E(a),X(2052),9);c.poe(E(b),X(2122),9);c.poe(E(costela(50,9)),X(2168),8)
    q=troca(peca('brazier')[22:],pal('140a0c 2a1416 45201e 6e302a 9a4634 c87a52'),.02,.95);x=X(2086);g.poe(q,x,44);c.sombra(q,x,44);c.FG.append([x,44-q.shape[0],.8,'v',50]);c.LZ.append([x,49,46,'#ff9a3a',.36]);f=q[:24];g.poe(f,X(2066),164);c.FG.append([X(2066),164-24,.55,'v',36])
def rio_de_lava(c,topo,baixo,seed,morros,fim=None,pedras=(),quedas=(),longe=(),semente_beira=0):
    """o rio de lava com as duas margens de basalto; devolve o rio e a linha do chão"""
    rio=Rio(topo,baixo,seed,(3.4,2.6),morros=morros,fim=fim);g=c.grupo()
    for a,x,d,pf in longe:g.poe(a,x,int(rio.yt[int(x)-rio.xa]-12-d),pf)
    lon,y0=beira_longe(rio.W,rio.yt,seed+11,P_ROCHA,P_MT,PC,alt=(8,15),campo=12,fios=.45,pedra=True,pontas=0);c.fixo('margem',lon,rio.xa,y0)
    for q in pedras:rio.pedra(*q)
    for q in quedas:rio.queda(*q)
    c.mapas.append(mapa_de_lava(rio));c.op('a',len(c.mapas)-1);pedras_do_rio(c,rio,P_ROCHA[:6],P_CROSTA[2:6]);yb,cr=nossa_margem(c,[rio],seed+31,PC,falha=.08,lasca=(P_ROCHA,16,P_CROSTA[2:6]));return rio,yb,cr
def bolhas(c):
    for per,y in ((2.3,0),(3.1,0),(4.7,0)):c.op('e','bolha',per,y,['#d9270e','#ff7312','#77101b','#ffe890'],0)
def final(c,yb,rio,s,rc,vaos):
    c.fixo('chao',c.terra,-MARGEM,-BARRA);c.manchas(-58,222,'e0500c',.36,7,s,48,.48)
    c.op('v',[[v+dx,-46+abs(dx)//12,44,10,cor,5,9+dx%3,3] for v in vaos for dx,cor in ((-62,'#7a3020'),(8,'#94401f'),(66,'#6a2a1c'))])
    for x,y in rc:c.LZ.append([x,y,20,'#ff6a1a',.45])
    c.op('l',[[x,-24,130,'#8a2a08'] for x in range(-60,2220,190) if not any(abs(x-v)<100 for v in vaos)])
def vorgath1():
    c=Palco('vorgath1','8a1c08','0c080a');comum(c,811);c.im['*quadros']=QUADROS;c.vaos=[336,1200,1680]
    c.camada('perto',fundo_pacote('front layer',96,300),.28,-202)
    m=vazio(1408,130)
    for x,w,h,s in ((90,170,96,1),(480,230,120,2),(860,150,80,3),(1160,250,112,4)): base(m,nevoa(agulha(w,h,s*11),'7a2414',.42),x,126,True)
    m1=np.arange(130)[:,None]>=112+(linha(1408,120,8,3,True)-.5)*30;cola(m,nevoa(rocha(m1,9,P_ROCHA,16,musgo=P_CROSTA[2:6],contorno=False),'7a2414',.38),0,0);c.camada('picos',m,.46,-154);c.nevoa(.6,-60,50,'d86a30',.20,5,813)
    c.terra,_=chao(LARG,CHAO+BARRA,841,P_LAJE,P_MT,tam=21,centro=84+BARRA,meia=46,solta=17,mistura=P_TB,var=.8,gasto=.45,tufos=.45,fixa=PASSA(1,88,42));corte(c.terra,170+BARRA,P_ROCHA[:6],'0c080a',86);rc=rachas(c,3,18)
    es=t(15,3,2);e2=t(15,4,2,2);ag=lambda w,h,s:nevoa(pico(w,h,s,n=3),'4a1410',.18)
    rio,yb,cr=rio_de_lava(c,[(-144,-38),(80,-42),(300,-36),(560,-42),(800,-45),(980,-47),(1180,-38),(1400,-43),(1600,-40),(1860,-44),(2192,-42)],[(-144,-6),(60,-3),(240,-6),(520,-3),(720,2),(960,4),(1080,-2),(1300,-4),(1470,1),(1560,-3),(1820,-2),(2192,-6)],8101,[(330,86,-54),(1186,84,-55),(1690,86,-56)],
        pedras=((20,-18,9),(190,-14,8),(480,-22,8),(600,-12,9),(690,-26,6),(880,-24,8),(930,-10,7),(1040,-22,8),(1330,-14,9),(1420,-26,7),(1530,-16,8),(1860,-14,8),(1960,-24,8)),longe=[(ag(80,46,41),40,2,None),(ag(110,62,43),560,2,None),(ag(90,50,45),860,2,None),(ag(100,58,47),1400,2,None),(ag(90,52,49),1950,2,None),(es,210,1,raiz(es,1.6,2,7)),(es,700,1,raiz(es,1.6,2,7)),(es,1060,1,raiz(es,1.6,2,7)),(es,1540,1,raiz(es,1.6,2,7)),(es,1850,1,raiz(es,1.6,2,7))])
    p=c.poe;g=c.grupo();vq=velas_q();V=lambda x,dy:(VQ.append((vq,6,x,dy,8,x%5)),c.LZ.append([x,dy-44,34,'#ff9a3a']),c.LZ.append([x,dy+4,38,'#ff9a3a',.36]));VQ=[];pe=lambda a,x,dy,d=1.8:(g.poe(a,x,dy,raiz(a,d,3,7,1)),c.sombra(a,x,dy));tr=arv_d()
    p(pico(200,100,31,n=5),-76,8);pe(es,62,8);p(coluna(94,3),140,8);p(t(9,8),196,9);p(coluna(64,4),438,9);pe(e2,488,7);V(536,9);p(pico(150,88,32),622,8);pe(tr,712,8,1.4);p(coluna(94,5),762,8)
    # marco: o portão partido, com o rio passando por trás
    p(portao(),962,14);p(t(9,7),836,10);p(t(10,8,2),1090,9);p(coluna(94,7),1292,8);pe(es,1346,8);V(1396,9);p(pico(170,96,34),1484,8);p(coluna(70,8),1584,9);pe(tr,1806,8,1.4);p(t(13,6,2,3),1856,9);p(t(11,7),1904,10);pe(e2,1954,7);V(2006,9)
    c.fecha();passagem(c,1,g2:=c.grupo());c.fecha();final(c,yb,rio,871,rc,c.vaos);c.im['plano']=c.plano;gc=c.grupo();tu=[junco(8+i*2,880+i,P_MT[2:],None,6,13) for i in range(4)];crista(c,gc,yb,cr,tu[:3],883,(9,22));ordena(c,gc,g,g2);c.quadros(VQ)
    fecho(c,yb,885,875,[(240,-16),(900,-14),(1380,-15)],24);c.sons=[['lava',60,340,.5],['lava',620,330,.5],['lava',962,300,.6],['lava',1420,300,.5],['lava',1950,330,.5],['fogo',2086,130,.4],['vento',1024,1400,.3]]
    return c
def fecho(c,yb,s1,s2,extra,n,ate=2300):
    """o que fecha a cena: capim, chamas, luzes, bolhas, cinza, brasas e a beira escura da frente"""
    miudos(c,s1,P_CROSTA[:7],yb,lambda x:x<ate,n=60,alto=14,alt=(2,8),dens=.7,desvio=1.8);c.op('h',c.FG);c.op('l',c.LZ);bolhas(c)
    c.camada('rodape',rodape(1700,s2,pal('0c080a 170c0f 2a1014 45161a 6a2220'),dens=1.0,extra=[(escuro(t(15,3,2) if i!=1 else t(15,4,2,2),.5),x,y) for i,(x,y) in enumerate(extra)]),1.2,142,frente=True);c.nevoa(1.05,6,172,'a8401c',.34,15,s1+3,frente=True);c.nevoa(1.0,-80,130,'d8702c',.24,10,s1+4,frente=True)
    c.solta('brasa',n+44,['ffd35a','ff9a3a','e0501a'],-110,150);c.solta('poeira',26,['8a6a60','5a3a34','b08a7a'],-110,150);c.op('e','bando',23,-98,'#1a0808',10)
def vulcao():
    """o vulcão ao longe: monte parado e, à parte, os veios de lava que descem em 8 quadros"""
    m=vazio(420,170);u=np.arange(420)/419.;h0=np.clip(1-np.abs(u-.5)/.5,0,1)**1.5*168;h0=np.minimum(h0,112+5*np.sin(np.arange(420)*.4))+(linha(420,18,5,3)-.5)*9*(h0>6)
    yy,xx=np.mgrid[0:170,0:420].astype(float);mk=yy>=164-h0;an=(xx-210)/(yy-8+30);G=np.random.RandomState(9).rand(3,200);su=nd.map_coordinates(G,[np.zeros_like(an)+.5+yy*.002,an*26+90],order=1,mode='wrap')*.6+nd.map_coordinates(G,[np.zeros_like(an)+1.5,an*58+90+(ruido(420,170,12,16,4)-.5)*3],order=1,mode='wrap')*.4
    v=tinta(.46-.55*np.tanh(an*2.2)*.5+(su-.5)*1.0+.18*(yy<56)+(fbm(420,170,30,20,3,3)-.5)*.3,P_ROCHA[1:7],.12,mk);n=8;fr=vazio(420*n,170);P=pal('8f2420 b61c13 d9270e f23b0c fd7312 ff9718 ffd342 fff48a')
    for dx,l in ((-14,150),(4,120),(22,146)):
        r=random.Random(dx);x=210.+dx
        for y in range(54,40+l-20):
            x+=(r.random()-.5)*1.7+dx*.018;w=2+int(1.6*r.random()+y/60)
            if y>=169:continue
            for q in range(n):
                k=int(3.6+2.6*math.sin((y*1.0/16-q/n)*6.283+dx)+1.4*math.sin((y/9.-2*q/n)*6.283));X=q*420+int(x);fr[y,X:X+w,:3]=P[max(1,min(7,k))];fr[y,X-1,:3]=fr[y,X+w,:3]=P[max(0,min(2,k-3))];fr[y,X-1:X+w+1,3]=255
    f=lambda a:nevoa(a,'a8401c',.40);g=lambda a:nevoa(a,'e86a20',.22);xs=np.where(np.any([fr[:,q*420:(q+1)*420,3]>0 for q in range(n)],0).any(0))[0];a,b=xs[0],xs[-1]+1;return f(v),g(np.concatenate([fr[50:170,q*420+a:q*420+b] for q in range(n)],1)),int(a)
def vorgath2():
    c=Palco('vorgath2','8a1c08','0c080a');comum(c,821);c.im['*quadros']=QUADROS;c.vaos=[336,1072,1712]
    vm,vf,va=vulcao();s=c.peca;c.op('v',[[622,-130,90,20,'#5a1e14',8,9,8],[610,-128,80,16,'#7a2a18',6,11,6]],.20,1408);c.op('p',.20,1408,[[s(vm),410,-184]]);c.op('q',.20,1408,[[c.peca_q(vf,8),8,410+va,-134,7]])
    m=vazio(1408,140)
    for x,w,h,sd in ((170,150,84,1),(560,190,104,2),(890,130,70,3),(1210,210,110,4)): base(m,nevoa(agulha(w,h,sd*13+4),'6a2014',.36),x,136,True)
    m1=np.arange(140)[:,None]>=126+(linha(1408,120,18,3,True)-.5)*32;cola(m,nevoa(rocha(m1,19,P_ROCHA,16,musgo=P_CROSTA[2:6],contorno=False),'6a2014',.32),0,0);c.camada('picos',m,.50,-164);c.nevoa(.6,-60,50,'d86a30',.22,-5,823)
    c.terra,_=chao(LARG,CHAO+BARRA,941,pal('120e11 1b161a 261f23 32292d 3f3437 4e4141 60504c 78655e'),pal('17090c 260c10 3e1016 5a1518 7a1e1c 9a2e1e b84824'),tam=24,centro=82+BARRA,meia=40,solta=22,mistura=P_TB,poucas=.30,var=.9,gasto=.5,tufos=.5,fixa=PASSA(-1,88,42)+PASSA(1,88,42));corte(c.terra,170+BARRA,P_ROCHA[:6],'0c080a',96);rc=rachas(c,7,40)
    es=t(15,3,2);e2=t(15,4,2,2);ag=lambda w,h,sd:nevoa(pico(w,h,sd,n=3),'4a1410',.18)
    # o penhasco de onde a lava despenca: um rasgo no alto, sem gruta
    pen=penhasco(250,128,8231,P_ROCHA,P_CROSTA[2:6],(125,48,44),18);h,w=pen.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(float)
    k=np.clip(1-np.abs(np.abs(xx-125)-21)/26.,0,1)*(yy>44)*(.6+.4*yy/h);q_=(np.floor(np.clip(k+(bay(h,w)-.5)*.3,0,.999)*4)/4)[...,None];z=pen[...,3]>0;pen[z,:3]=np.clip(pen[...,:3]*(1+.5*q_)+np.array([70,16,0])*q_,0,255).astype(np.uint8)[z] # clarão da queda na pedra dos lados
    rio,yb,cr=rio_de_lava(c,[(-144,-42),(60,-40),(300,-37),(560,-44),(800,-50),(960,-44),(1100,-38),(1340,-46),(1560,-48),(1720,-40),(1900,-45),(2192,-44)],[(-144,-6),(60,-3),(220,-6),(520,0),(780,6),(920,1),(1200,-3),(1420,4),(1580,3),(1840,-2),(2000,-4),(2192,-6)],8201,[(336,86,-54),(1064,84,-55),(1700,86,-56)],
        pedras=((-40,-20,8),(110,-14,9),(200,-24,6),(500,-14,9),(560,-28,7),(650,-14,8),(700,-26,6),(905,-22,8),(940,-10,7),(1220,-16,8),(1300,-26,7),(1390,-12,9),(1500,-24,8),(1590,-14,7),(1850,-18,8),(1960,-26,7),(2020,-12,8)),quedas=((800,42,-40),),longe=[(ag(90,52,51),-60,2,None),(ag(80,44,52),180,2,None),(ag(110,62,53),540,2,None),(ag(90,50,55),1240,2,None),(ag(110,60,57),1440,2,None),(ag(100,56,59),1930,2,None),(ag(90,50,58),2140,2,None),(es,60,1,raiz(es,1.6,2,7)),(es,630,1,raiz(es,1.6,2,7)),(es,1340,1,raiz(es,1.6,2,7)),(es,1860,1,raiz(es,1.6,2,7)),(pen,800,-24,None)])
    Q=queda(38,-26-10-(int(rio.yt[800-rio.xa]+12)-pen.shape[0]+labio(pen,125)),8233,pal('77101b b61c13 f23b0c fd5011 ff7312 ff9718 ffd342 fff48a'),8,topo=5,fios=(2.8,28),espuma=.9)
    c.quadros([(Q,8,800,-26,11)]);c.op('v',[[782,-44,40,9,'#5a2018',5,10,4],[820,-44,44,10,'#6a2818',5,11,4]]);c.op('e','pedra',9,-120,['#2a1214','#6e2f22','#ffd342','#ff9718'],690,60,-24)
    p=c.poe;g=c.grupo();vq=velas_q();VQ=[];V=lambda x,dy:(VQ.append((vq,6,x,dy,8,x%5)),c.LZ.append([x,dy-44,34,'#ff9a3a']),c.LZ.append([x,dy+4,38,'#ff9a3a',.36]));pe=lambda a,x,dy,d=1.8:(g.poe(a,x,dy,raiz(a,d,3,7,1)),c.sombra(a,x,dy));tr=arv_d()
    p(coluna(94,9),206,8);pe(es,166,8);pe(es,440,8);p(pico(120,86,41),508,8);V(574,9);p(coluna(60,10),628,8);p(t(9,7),690,10);p(t(10,8,2),926,9);pe(tr,962,8,1.4)
    p(coluna(94,11),1176,8);pe(es,1232,8);V(1288,9);pe(tr,1342,8,1.4);p(t(10,7),1390,8);p(ossada(),1506,10);c.LZ+=[[1488,-66,9,'#ff7a2a'],[1500,-65,9,'#ff7a2a']];p(t(13,6,2,3),1830,9);V(1888,9);p(pico(140,94,43),1956,8)
    c.fecha();passagem(c,-1,g2:=c.grupo());c.fecha();passagem3(c,1,g2);c.fecha();final(c,yb,rio,971,rc,c.vaos);c.im['plano']=c.plano;gc=c.grupo();tu=[junco(8+i*2,980+i,P_MT[2:],None,6,13) for i in range(4)];crista(c,gc,yb,cr,tu[:3],983,(9,22));ordena(c,gc,g,g2);c.quadros(VQ);c.LZ+=[[800,-20,80,'#d8480c'],[800,8,90,'#c8400c',.35]]
    fecho(c,yb,985,975,[(420,-16),(1100,-14),(1640,-15)],30);c.sons=[['lavaqueda',800,320,.9],['lava',60,330,.5],['lava',560,260,.5],['lava',1320,330,.6],['lava',1560,240,.5],['lava',2000,330,.5],['fogo',-39,130,.4],['fogo',2086,130,.4],['vento',1024,1400,.3]]
    return c
# ---------- o Trono de Hades ----------
P_CINZA=pal('14161a 22252b 32363d 454a52 5a6068 727980 8f969b b4babc');P_PO=pal('16171b 23252a 32353b 44484f 595e65 72777d');P_BAS=pal('0e0d13 1a1922 292833 3a3946 4e4d5a 67666f 87858a aeaaa8');P_MOR=pal('0f0a14 1d1424 2e2034 412d44 583e54 735366 946e7a b8929a')
P_LV=pal('6a1008 a4230a d9480c f57a18 ffab2e ffdc62 fff6b4')
def peca_do_trono():
    """a caveira de chifres do Hades antigo com os pilares dela, tirada da folha de piso. O canto fica em (428,144) da folha"""
    from pecas import solta
    E=[(470,144),(462,147),(454,153),(448,160),(444,168),(442,176),(440,179),(443,186),(445,194),(448,200),(431,198),(428,205),(428,263),(440,264),(470,277),(520,280)];I=[(471,146),(466,152),(462,157),(459,163),(458,170),(459,177),(461,184),(466,191),(472,198),(479,203),(484,204),(485,190),(485,175),(488,173),(492,184),(495,193),(496,181),(495,170),(498,169),(502,182),(506,191),(506,178),(505,166),(508,166),(511,176),(514,185),(515,178),(518,168),(520,160)]
    P=I+[(1041-x,y) for x,y in reversed(I)]+[(1041-x,y) for x,y in E]+list(reversed(E));a=folha('submundo-arte.js','piso2')[144:282,428:614].copy();m=poligono(186,138,[(x-428,y-144) for x,y in P])&(a[...,3]>127);a[~m]=0;a[m,3]=255;return a
def assento():
    """a cadeira de Hades na boca da caveira: encosto alto em ponta, almofada carmim, braços com caveira e o breu em volta"""
    w,h=42,34;o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);cx=(w-1)/2;X=np.abs(xx-cx);o[:]=[*pal('0c060c')[0],255];z=(yy>24)&(ruido(w,h,6,4,3)>.44);o[z,:3]=pal('2a0c10')[0]
    enc=(X<9.5)&(yy>4+X*.55)&(yy<27);t=.44-.022*(xx-cx)+(fbm(w,h,8,8,5,2)-.5)*.26;o[enc]=tinta(np.clip(t,.03,.99),P_BAS,.10)[enc];e=enc&((X>7.6)|(yy<7+X*.55));o[e]=tinta(np.clip(.60-.02*(xx-cx)+(ruido(w,h,4,4,7)-.5)*.3,.03,.99),pal('3a1c12 6e3a1c a8642a d89a48 f8d890'),.1)[e]
    p=(X<5.6)&(yy>9+X*.5)&(yy<20);o[p]=tinta(np.clip(.62-.05*(xx-cx)-.02*(yy-9)-.3*((xx.astype(int)+yy.astype(int)*1)%5==0),.03,.99),pal('3c0a12 6a121c 9c2028 cc4038 f07850'),.1)[p]
    z=(X<11)&(yy>=20)&(yy<24);o[z]=tinta(np.clip(.78-.12*(yy-20)-.02*(xx-cx),.03,.99),pal('3c0a12 6a121c 9c2028 cc4038 f07850'),.1)[z];z=(X<12.5)&(yy>=24)&(yy<30);o[z]=tinta(np.clip(.54-.05*(yy-24)-.02*(xx-cx)-.3*((xx.astype(int)%6)==0),.03,.99),P_BAS,.1)[z]
    for s in (-1,1):
        u=xx-cx-s*13;z=(np.abs(u)<2.4)&(yy>16)&(yy<30);o[z]=tinta(np.clip(.50-.08*u,.03,.99),P_BAS,.1)[z];z=(u*u+(yy-15)**2<9);o[z]=tinta(np.clip(.80-.09*u-.06*(yy-15),.03,.99),P_OSSO,.1)[z]
        for k in (-1,1):o[15,int(cx+s*13+k)+(s>0),:3]=pal('120608')[0]
    z=(yy>=30)&(X<17);o[z]=tinta(np.clip(.62-.10*(yy-30)-.01*(xx-cx),.03,.99),P_BAS,.1)[z];return o
def estrado_do_trono(w,seed):
    """três degraus largos de basalto, gastos, com veio de brasa nas juntas"""
    h=30;o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);X=np.abs(xx-(w-1)/2)
    for i,(y0,y1,l) in enumerate(((0,10,w/2-34),(10,20,w/2-17),(20,30,w/2-1))):
        lb=l-5*(ruido(2,h,2,5,seed+i)[:,:1]);z=(yy>=y0)&(yy<y1)&(X<lb);t=.44+(fbm(w,h,30,7,seed+i,3)-.5)*.6-.14*(xx/w-.5);t=np.where(yy<y0+4,t+.24,t);t=np.where(yy<y0+1,t+.12,t);t=np.where(yy>y1-2,t-.24,t);j=((xx+i*17+3*ruido(w,h,9,5,seed+5))%34<1.2)&(yy>=y0+4);t=np.where(j,.08,t);t=np.where((yy>=y0+4)&(yy<y0+6),t-.12,t);o[z]=tinta(np.clip(t,.03,.99),P_BAS,.14)[z]
    return contorna(o,'08070c')
def ovo(h,seed,p,racha=0):
    """ovo de dragão: casca de escamas, luz fria de cima e o clarão da lava por baixo. racha: brasa nas trincas"""
    w=int(h*.80);W=w+4;H=h+4;yy,xx=np.mgrid[0:H,0:W].astype(float);v=(yy-2)/h;l=w/2*np.sqrt(np.clip(1-((v-.56)/np.where(v<.56,.56,.44))**2,0,1))*(1-.10*np.clip(.5-v,0,1));X=(xx-W/2+.5);m=(np.abs(X)<l)&(v>=0)&(v<=1);u=X/np.maximum(1,l)
    a=np.arcsin(np.clip(u,-1,1));f=v*8.5;k=np.floor(f);g=(a*2.6+(k%2)*.5)%1;e=np.hypot((g-.5)*1.5,(f-k)-.05);t=.60-.30*u*.8-.36*(v-.36)+.20*(e<.42)-.22*((e>.60)&(e<.80))+(fbm(W,H,8,8,seed,2)-.5)*.26;t=np.where((v>.80)&(np.abs(u)<.86),t+.10,t);o=vazio(W,H);o[m]=tinta(np.clip(t,.03,.99),p,.12)[m]
    z=m&(v>.86);o[z,:3]=np.clip(o[z,:3]*.7+pal('d8480c')[0]*.34,0,255).astype(np.uint8)
    if racha:
        r=random.Random(seed)
        for _ in range(racha):
            x=W/2+r.uniform(-3,3);y=h*r.uniform(.10,.3);b=1.5+(r.random()-.5)
            for i in range(int(h*.6)):
                b+=(r.random()-.5)*1.3;x+=math.cos(b);y+=abs(math.sin(b))*.8;X_,Y_=int(x),int(y)
                if 0<X_<W-1 and 0<Y_<H-1 and m[Y_,X_]:
                    o[Y_,X_,:3]=P_LV[5 if i%4 else 6]
                    for d in (-1,1):
                        if m[Y_,X_+d] and o[Y_,X_+d,0]<200:o[Y_,X_+d,:3]=P_LV[1]
    return contorna(o,'0a0a0e')
def galhada(w,h,seed,n,arco_=1.):
    """galhos queimados e ossos trançados em bacia, para a beira do ninho"""
    o=vazio(w,h);r=random.Random(seed);G=pal('0c0a0e 1c181c 302a2c 4a4040 6a5c56 90807a')
    for i in range(n):
        u=r.uniform(.04,.96);l=r.uniform(26,58);x=u*w;y=h*(.44+.40*(1-abs(2*u-1)**2)*arco_)+r.uniform(-7,6);a=(u-.5)*-1.5+r.uniform(-.5,.5);p=P_OSSO if r.random()<.16 else G;q=r.uniform(1.2,2.5);X=lambda s:(x+math.cos(a)*l*s,y+math.sin(a)*l*s*.75-6*math.sin(math.pi*(s+.5))*r.uniform(.4,1.2));tubo(o,[(*X(-.5),q*.5),(*X(-.2),q),(*X(.2),q),(*X(.5),q*.4)],p,seed+i,casca=.4,fios=2)
    return maior(o,2,30)
def ninho():
    """o ninho em três planos: beira de trás com os ovos, um ovo que mexe e a beira da frente"""
    W,H=176,66;V=pal('0e2018 17382a 24583e 3a7e56 62a878 a4d4a0 e0f4c8');B=pal('1c1210 3a2018 643420 96542c c88448 ecc078 fff0c0');R_=pal('200a10 46121a 7a1e22 b03a2c dc7040 f8b878 ffe8c0');t=vazio(W,H);base(t,rocha(silhueta(170,26,lambda u:math.sin(math.pi*min(1,max(0,u)))**.4*.86,5,3,12),63,P_BAS,15,desce=.5),W//2,H);cola(t,galhada(W,48,11,46),0,14);L=[(46,48,30,3,V,0),(74,44,34,5,B,0),(128,46,31,7,V,1),(100,42,36,9,R_,2)]
    for x,y,h,s,p,k in L:base(t,ovo(h,s,p,k),x,y+4)
    f=galhada(W,42,23,40,1.25);meio=ovo(35,13,V,2);c=vazio(30,16);yy,xx=np.mgrid[0:16,0:30].astype(float);m=quebra(((xx-15)/13.)**2+((yy-15)/13.)**2<1,3,3.2,5)&(yy>3);c[m]=tinta(np.clip(.75-.03*np.abs(xx-15)-.02*yy,.03,.99),V,.1)[m];z=m&(((xx-15)/10.)**2+((yy-13)/7.)**2<1)&(yy<11);c[z,:3]=V[0];return t,meio,f,contorna(c,'0a0a0e')
def obelisco(h,seed):
    """marco da passagem para o trono: basalto de quatro lados com runa em brasa e a argola da corrente"""
    w=26;o=vazio(w,h);yy,xx=np.mgrid[0:h,0:w].astype(float);v=yy/h;l=5.4+4.2*v;X=xx-(w-1)/2;m=(np.abs(X)<l)&(yy>=np.abs(X+1)*1.1)&(yy<h-7);t=np.where(X<-1,.66,.34)+(fbm(w,h,7,12,seed,3)-.5)*.5-.12*v;t=np.where(np.abs(X+1)<.8,.84,t);o[m]=tinta(np.clip(t,.03,.99),P_BAS,.14)[m];z=(yy>=h-7)&(np.abs(X)<12-(yy<h-4)*1.5);o[z]=tinta(np.clip(.60-.03*X+.2*(yy<h-6)-.2*(yy>h-2),.03,.99),P_BAS,.1)[z];r=random.Random(seed)
    for k in range(3):
        y=int(h*.30+k*8)
        for dx,dy in r.sample([(-4,0),(-3,1),(-2,2),(-4,2),(-3,3),(-2,4),(-4,4),(-3,0),(-2,1)],5):
            if m[min(h-1,y+dy),int(w/2+dx)]:o[y+dy,int(w/2+dx),:3]=P_LV[4 if dy%2 else 3]
    o=contorna(o,'08070c');trinca(o,seed+3,P_BAS,2,comp=(8,20));return o
def trinca(o,seed,p,n,comp=(14,50)):
    from dungeon import trinca as t_
    t_(o,seed,p,n,comp=comp)
def cadeia_deitada(w,sag,dy=0,p='0c0b10 24222a 45424c 7c7880'):
    """corrente grossa de um ponto a outro, frouxa no meio; dy: quanto a ponta direita fica mais baixa"""
    P=pal(p);ys=[dy*(i/(w-1.))+4*sag*(i/(w-1.))*(1-i/(w-1.)) for i in range(w)];a=int(min(ys));h=int(max(ys))-a+9;o=vazio(w,h);s=0.
    for i in range(1,w):
        s+=math.hypot(1,ys[i]-ys[i-1]);k=s%13;y=int(round(ys[i]-a))+3
        if k<8:
            for d,c in ((-2,3 if k>1.5 else 2),(2,1)):o[y+d,i]=[*P[c],255]
            if k<1.6 or k>6.6:o[y-1:y+2,i]=[*P[2],255]
        else:o[y-1,i]=[*P[3],255];o[y,i]=[*P[2],255];o[y+1,i]=[*P[1],255]
    return contorna(o,'08070c'),a
def passagem3(c,lado,g):
    """de Campos de Lava para o trono: dois obeliscos presos por uma corrente e o braseiro. As mesmas medidas nas duas pontas"""
    X=ponta(lado);E=lambda a:a if lado>0 else vira(a);c.poe(E(obelisco(74,5)),X(2046),9);c.poe(E(obelisco(60,9)),X(2140),9);k,a=cadeia_deitada(88,17,12);g.pendura(E(k),X(2094),-46+a,[0,k.shape[0],1.8,3,0]);c.poe(E(monte(44,15,7)),X(2170),9)
    q=troca(peca('brazier')[22:],pal('140a0c 2a1416 45201e 6e302a 9a4634 c87a52'),.02,.95);x=X(2086);g.poe(q,x,44);c.sombra(q,x,44);c.FG.append([x,44-q.shape[0],.8,'v',50]);c.LZ.append([x,49,46,'#ff9a3a',.36]);f=q[:24];g.poe(f,X(2066),164);c.FG.append([X(2066),164-24,.55,'v',36])
def basalto(w,h,seed,p=None,n=9):
    """colunas de basalto lado a lado, de topo quebrado e tamanhos soltos"""
    p=P_BAS if p is None else p;r=random.Random(seed);o=vazio(w,h);L=[]
    x=-4
    while x<w-6:l=r.randrange(9,19);u=(x+l/2)/w;a=h*(math.sin(math.pi*min(1,max(0,u)))**.55)*(.62+.38*r.random());L.append((a,x,l));x+=l-r.randrange(1,4)
    for a,x,l in sorted(L,key=lambda q:-q[0]):
        a=int(max(6,min(h-1,a)));yy,xx=np.mgrid[0:a,0:l].astype(float);t=np.where(xx<l*.30,.40,np.where(xx<l*.72,.62,.26))+(ruido(l,a,3,18,seed+x+9)-.5)*.34-.26*(yy/h);t=np.where(yy<4-1.6*np.abs(xx/l-.5),.86,t);t=np.where(((yy+x*3)%23)<1,t-.24,t);t=np.where((xx<1)|(xx>=l-1),.05,t);c=vazio(l,a);c[:]=tinta(np.clip(t,.02,.99),p,.14);cola(o,c,x,h-a)
    return contorna(o,'%02x%02x%02x'%tuple(p[0]))
def queda_de_basalto(w,h,seed,l,y):
    """paredão de colunas por onde a lava desce: dos lados elas sobem, no meio um rasgo baixo com o lábio na linha y"""
    p=P_MOR;r=random.Random(seed);o=vazio(w,h);L=[];x=0
    while x<w-6:
        e=r.randrange(8,17);u=(x+e/2)/w;d=abs(x+e/2-w/2);a=h*(math.sin(math.pi*min(1,max(0,u)))**.42)*(.74+.26*r.random())
        if d<l/2+5:a=h-y-r.randrange(0,3)
        elif d<l/2+20:a=max(a,h-y*.35-r.randrange(0,8))
        L.append((min(a,h-1),x,e));x+=e-r.randrange(0,3)
    for a,x,e in sorted(L,key=lambda q:-q[0]):
        a=int(max(6,a));yy,xx=np.mgrid[0:a,0:e].astype(float);qb=(ruido(2,a,2,17,seed+x)[:,:1]>.80);t=np.where(xx<e*.30,.44,np.where(xx<e*.70,.60,.26))+(ruido(e,a,3,20,seed+x+9)-.5)*.36-.22*(yy/h)-.20*qb;t=np.where(yy<5-1.8*np.abs(xx/e-.5),.84,t);t=np.where(((yy+x*5+2*np.sin(xx))%27)<1,t-.22,t);t=np.where((xx<1)|(xx>=e-1),.06,t);c=vazio(e,a);c[:]=tinta(np.clip(t,.02,.99),p,.14);cola(o,c,x,h-a)
    return contorna(o,'%02x%02x%02x'%tuple(p[0]))[1:-1,1:-1]
def ceu_do_trono():
    s=ceu(1024,300,'0c0710 150a18 220e22 34122a 54182c 82262a b8402a e87a3c',9,.08,.12,1.55);yy,xx=np.mgrid[0:300,0:1024].astype(float);X=xx-392;Y=yy-206;d=np.hypot(X,Y);a=np.arctan2(Y,X);r_=ruido(256,4,9,2,7,True)[0][((a+3.1416)/6.2832*255).astype(int)];B=bay(300,1024);z=(d<27+30*r_**2)&(np.clip(1-(d-25)/(30*r_**2+3),0,1)>B);s[z,:3]=pal('c8502a')[0];z=(d<33+9*r_)&(np.clip(1-(d-25)/(11*r_+4),0,1)>B*.8);s[z,:3]=pal('ffb050')[0];z=d<28.6;s[z,:3]=pal('fff2c0')[0];z=np.hypot(X+.8,Y+.8)<26;s[z,:3]=pal('0a060c')[0];return s
def pe_na_lava(a,seed,l):
    """cada coluna entra na lava numa altura própria, com o pé em brasa: o paredão deixa de acabar em linha reta"""
    H,W=a.shape[:2];r=random.Random(seed);n=np.zeros(W,int);x=0
    while x<W:e=r.randrange(7,17);n[x:x+e]=r.choice((0,1,2,4,6,8,3));x+=e
    n[np.abs(np.arange(W)-W/2)<l/2+4]=0;u=np.abs(np.arange(W)-W/2)/(W/2);n=n+np.round(9*np.clip((u-.72)/.28,0,1)**1.5).astype(int);yy=np.arange(H)[:,None];o=a.copy();o[yy>=H-n[None]]=0;m=o[...,3]>0;d=(H-n[None])-1-yy
    for k,c_ in ((0,'fcc060'),(1,'f07a24'),(2,'b83a14'),(3,'6e2010')):z=m&(d==k)&(np.abs(np.arange(W)-W/2)>=l/2+2)[None];o[z,:3]=pal(c_)[0]
    return o
def olhos_do_trono(n=10,W=112,H=26):
    """as brasas dos olhos no lugar dos olhos da peça: o miolo clareia e o aro acende aos poucos, sem salto. Devolve os quadros e o canto dentro do rosto"""
    from dungeon_vorgath import poligono,LAV
    o=vazio(W*n,H);B=bay(H,W);P=(((71,80),(76,81),(88,87),(84,90),(78,88)),((119,80),(114,81),(102,87),(106,90),(112,88)));m=np.zeros((H,W),bool)
    for p in P:m|=poligono(W,H,[(x-40,y-72) for x,y in p])
    d=nd.distance_transform_edt(m);f=nd.distance_transform_edt(~m)
    for q in range(n):
        s=1-abs(2*q/n-1);a=vazio(W,H);a[m]=tinta(np.clip(.44+.10*d+.30*s,.02,.99),LAV[2:],.5)[m];g=~m&(f<=1.5);a[g]=tinta(np.clip(.18+.34*s+0*d,.02,.99),LAV[1:],.6)[g];g=~m&(f>1.5)&(f<=2.6)&(s*.9>B);a[g,:3]=LAV[1];a[g,3]=255;cola(o,a,q*W,0)
    return o,40,72
def vorgath3():
    from pecas import contraforte,rochedos,luz_,cresce,listras
    c=Palco('vorgath3','2a0e1c','0a090d');c.im['*quadros']=QUADROS;c.vaos=[336,976,1712];AR='5a1c2c'
    c.camada('ceu',ceu_do_trono(),.03,-292);c.camada('fumo',listras(1024,190,835,pal('220c18 3c1622 5e2028 8a2e2a'),24,(110,380),(4,14)),.05,-262,4.2)
    lg=rochedos(1024,120,31,[(70,170,.60,.2),(230,150,.92,0),(420,150,.52,.8),(600,200,.86,.1),(760,120,.58,.9),(900,180,.96,.3)],p=P_MOR,cor_='561a26',f=.70,df=.12);c.camada('longe',lg,.14,-106)
    LV=pal('7a2018 a8301a d85420 f08a34 fcc060 fff0a8');q1=queda(13,70,41,LV,8,topo=2,larga=1.1,fios=(2.4,30),veloz=1,espuma=.6);q2=queda(8,46,43,LV,8,topo=2,larga=1.1,fios=(2.2,26),veloz=1,espuma=.5);tl=lambda x:-106+int((lg[:,x-4:x+5,3].min(1)>0).argmax())+5 # a lava nasce no alto de cada rochedo
    c.quadros([(q1,8,224,tl(224)+70,8),(q2,8,424,tl(424)+46,8,3),(q1,8,612,tl(612)+70,8,5),(q2,8,930,tl(930)+46,8,2)],.14,1024);c.op('n',.15,-130,110,'#b83a1c',.18,3,833,64,.48,1)
    m=vazio(1408,150)
    for x,w,h,s in ((110,150,92,1),(420,200,126,2),(700,120,70,3),(930,170,104,4),(1230,190,132,5)):base(m,nevoa(basalto(w,h,s*11,P_MOR),'3a1220',.34),x,148,True)
    c.camada('basaltos',m,.44,-134);g=c.grupo(.44,1408);C=lambda a:nevoa(a,'3a1220',.26)
    tp=lambda x:-134+int((m[:,x,3]>0).argmax())+6 # cada corrente sai do topo de uma coluna e chega no de outra
    for x0,x1,s in ((146,352,26),(488,672,22),(730,872,18),(984,1168,26)):k,a=cadeia_deitada(x1-x0,s,tp(x1)-tp(x0));g.pendura(C(k),(x0+x1)//2,tp(x0)+a-3,[0,k.shape[0],2.0,3,0])
    c.nevoa(.6,-60,50,'c04828',.22,5,835)
    from pecas import basalto_de_cima,pisado,gasta
    c.terra,_,br=basalto_de_cima(LARG,CHAO+BARRA,1041,P_CINZA,P_PO,P_LAVA[1:],centro=88+BARRA,meia=66,solta=20,falta=.04,fixa=PASSA(-1,88,46)+FIM(86));q_=c.terra[br];c.terra=pisado(c.terra,1043,.55,cores=40);c.terra[br]=q_;corte(c.terra,170+BARRA,P_BAS[:6],'0a090d',1046);l_,n_=nd.label(nd.binary_dilation(br,iterations=5));rc=[(int(x)-MARGEM,int(y)-BARRA) for y,x in nd.center_of_mass(br,l_,range(1,n_+1))] # luz só onde há brasa na junta
    ag=lambda w,h,s:nevoa(basalto(w,h,s,P_MOR),'2c1018',.14);es=t(15,3,2)
    global P_ROCHA,P_CROSTA,P_MT;guarda_=(P_ROCHA,P_CROSTA,P_MT);P_ROCHA=P_BAS;P_CROSTA=pal('100e14 1c1a22 2a2832 3a3743 4e4a56 66616c 837d86 a49ea4');P_MT=pal('121016 1c1a20 28262d 37343c 48454c 5c595f 747076')
    try:rio,yb,cr=rio_de_lava(c,[(-144,-42),(100,-40),(420,-46),(700,-42),(960,-40),(1180,-50),(1345,-46),(1510,-50),(1760,-40),(2000,-44),(2192,-42)],[(-144,-6),(100,-4),(420,2),(700,-4),(960,-4),(1180,4),(1345,-6),(1510,4),(1760,-3),(2000,0),(2192,-5)],8301,[(330,86,-54),(976,84,-55),(1700,86,-56)],pedras=((-30,-20,8),(130,-14,8),(210,-26,7),(470,-14,9),(560,-28,7),(820,-14,8),(880,-26,6),(1110,-16,8),(1260,-24,7),(1430,-24,7),(1590,-16,8),(1840,-18,8),(1930,-28,7),(2040,-14,9)),
        quedas=((500,34,-36),(1186,40,-38),(1504,40,-38)),longe=[(ag(90,60,51),-60,2,None),(ag(80,52,52),190,2,None),(ag(80,54,54),700,2,None),(ag(80,50,55),850,2,None),(ag(76,60,57),1594,2,None),(ag(100,60,59),1900,2,None),(ag(120,80,58),2100,2,None)])
    finally:P_ROCHA,P_CROSTA,P_MT=guarda_
    g=c.f[-1] if 0 else None
    # os paredões de onde a lava cai: um atrás do ninho e um de cada lado do trono
    Q=[]
    for x,w,h,s,l in ((500,170,118,61,30),(1186,150,132,63,36),(1504,150,132,65,36)):
        pen=queda_de_basalto(w,h,8331+s,l,26);H,W=pen.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(float);k=np.clip(1-np.abs(np.abs(xx-W/2)-l*.55)/24.,0,1)*(yy>26);q_=(np.floor(np.clip(k+(bay(H,W)-.5)*.3,0,.999)*4)/4)[...,None];z=pen[...,3]>0;pen[z,:3]=np.clip(pen[...,:3]*(1+.4*q_)+np.array([84,22,4])*q_,0,255).astype(np.uint8)[z];y=int(rio.yt[x-rio.xa])+10;pen=pe_na_lava(pen,8351+s,l);c.fixo('queda%d'%x,pen,x-W//2,y-H);lb=labio(pen,W//2,9);q=queda(l,H-lb+6,8333+s,P_LV,8,topo=5,fios=(2.8,28),veloz=1,espuma=.85);Q.append((q,8,x,y+8,11,s%7));c.op('v',[[x-14,y-6,40,8,'#4a1c20',5,10,4],[x+16,y-6,44,9,'#5a2422',5,11,4]])
    c.quadros(Q);i=next(i for i,o in enumerate(c.f) if o[0]=='i' and o[1]=='margem')
    p=c.poe;g=c.grupo();vq=velas_q();VQ=[];V=lambda x,dy:(VQ.append((vq,6,x,dy,8,x%5)),c.LZ.append([x,dy-44,34,'#ff9a3a']),c.LZ.append([x,dy+4,38,'#ff9a3a',.36]));tr=luz_(arv_d(),(.7,.66,.8),(6,4,12),.6);pe=lambda a,x,dy,d=1.8:(g.poe(a,x,dy,raiz(a,d,3,7,1)),c.sombra(a,x,dy))
    p(basalto(90,62,71),214,8);pe(es,176,8);p(basalto(70,50,73),440,8);V(478,10)
    # marco: o ninho com os ovos de dragão
    n1,meio,n2,casca_=ninho();p(n1,640,14);p(costela(64,5),558,10);p(costela(56,9,1),728,10);pe(tr,806,8,1.4);p(basalto(80,66,75),872,8);p(casca_,722,16);p(recorta(casca_[:, :14]),574,17)
    # marco: o trono
    T_=peca_do_trono();vz=138-int(np.where(T_[...,3].any(1))[0].max())-1;T_=T_[:138-vz];p(basalto(110,96,77),1240,6);p(basalto(110,96,79),1450,6);p(T_,1345,14-vz);p(gasta(estrado_do_trono(276,81),83,(8,18)),1345,42,True,.5);br=lambda x,dy,r=50:(braseiro(c,x,dy,'v',.8,r,cor=lambda a:troca(a,P_BAS,.02,.95)));br(1196,30);br(1494,30);p(basalto(70,44,83),1092,9);V(1130,11);V(1562,11);p(obelisco(62,13),1612,9)
    p(basalto(110,80,85),1850,8);pe(es,1806,8);p(obelisco(70,15),1930,9);V(1974,10);p(basalto(130,104,87),2050,8)
    c.fecha();passagem3(c,-1,g2:=c.grupo());c.fecha();final(c,yb,rio,1071,rc,c.vaos);c.im['plano']=c.plano;gc=c.grupo();tu=[junco(8+i*2,1080+i,P_PO,None,6,13) for i in range(4)];crista(c,gc,yb,cr,tu[:3],1083,(9,22));ordena(c,gc,g,g2);c.quadros(VQ)
    # o que vive no trono e no ninho: brasa dos olhos, assento, correntes frouxas e o ovo que treme
    ox,oy=1345-93,14-138;q,X0,Y0=olhos_do_trono();c.fixo('assento',indexa_(assento(),24),1345-21,oy+(268-144)-34+2);c.quadros([(q,10,ox+(425-428)+X0+56,oy+(136-144)+Y0+26,7)]);gk=c.grupo()
    for x0,x1,y,d,s in ((1146,1262,-34,-30,16),(1428,1544,-64,30,16)):k,a=cadeia_deitada(x1-x0,s,d);gk.pendura(k,(x0+x1)//2,y+min(0,0)+a,[0,k.shape[0],2.2,3,0])
    for x in (1146,1544):c.fixo('marco%d'%x,obelisco(58,x),x-14,-50)
    f=lambda a,x,y:['p',1,0,[[c.peca(a),int(x-a.shape[1]//2),int(y-a.shape[0])]]];c.op('b',.7,1.9,.1,[f(meio,652,6)],1,.9);c.fixo('beira',recorta(n2),640-n2.shape[1]//2+int(np.where(n2[...,3].any(0))[0][0]),14-42+int(np.where(n2[...,3].any(1))[0][0])+4)
    c.LZ+=[[1310,-46,16,'#ff5a1a'],[1380,-46,16,'#ff5a1a'],[1345,-74,20,'#ff8a2a'],[1345,-2,40,'#ff6a1a'],[640,-14,64,'#ff7a2a'],[640,12,70,'#e8500c',.35]]+[[x,-20,76,'#d8480c'] for x in (500,1186,1504)]+[[x,10,84,'#c8400c',.35] for x in (500,1186,1504)]
    fecho3(c,yb,1085,1075);c.sons=[['lavaqueda',500,260,.6],['lavaqueda',1186,280,.7],['lavaqueda',1504,280,.7],['lava',60,300,.45],['lava',760,240,.45],['lava',1900,330,.55],['fogo',-39,130,.4],['fogo',1345,200,.4],['vento',1024,1400,.35]];return c
def indexa_(a,n):
    from dungeon import indexa
    return indexa(a,n)
def fecho3(c,yb,s1,s2):
    """fim do mapa e o que passa por cima de todos: colunas de basalto e correntes atravessam o caminho"""
    k,a=cadeia_deitada(120,30,60);b=basalto(110,96,91);b2=basalto(130,84,93);b3=basalto(100,60,95);barreira(c,c.grupo(),[(b,2136,40,None),(b3,2106,84,None),(b2,2160,124,None),(monte3(120,40,97),2126,152,None),(b3[:, ::-1],2170,176,None),(monte3(90,30,99),2102,178,None)]);g=c.grupo();g.pendura(k,2130,-34+a,[0,k.shape[0],2.2,3,0])
    miudos(c,s1,P_PO,yb,lambda x:x<2070,n=54,alto=14,alt=(2,8),dens=.6,desvio=1.8);c.op('h',c.FG);c.op('l',c.LZ);bolhas(c);c.camada('rodape',rodape(1700,s2,pal('08070b 121016 1e1b23 2f2b35 454049'),dens=.9,extra=[(troca(basalto(90,34,x),pal('08070b 121016 1e1b23 2f2b35 454049'),0,1),x,8) for x in (260,880,1420)]),1.2,142,frente=True);c.nevoa(1.05,6,172,'8a3a34',.20,15,s1+3,frente=True);c.nevoa(1.0,-80,130,'b04a38',.20,10,s1+4,frente=True)
    c.solta('brasa',60,['ffe28a','ff8a3a','c83a1a'],-110,150);c.solta('poeira',40,['9a94a0','5a5664','c8c0c4'],-110,150);c.op('e','bando',19,-98,'#08050c',10)
def monte3(w,h,seed):return rocha(silhueta(w,h,lambda u:(.45+.45*math.sin(math.pi*u*2.3+seed)**2)*math.sin(math.pi*min(1,max(0,u)))**.5,seed,4,12),seed,P_BAS,14)
FUMO=fumo();QUADROS=quadros_do_rio(2,RIO2)
if __name__=='__main__': roda_vivo('vorgath',[vorgath1,vorgath2,vorgath3],'Arte dos três trechos de Vorgath: rocha, lava e chão desenhados aqui; o trono é o do Hades antigo; montanhas, colossos, espinhos e montes saem do pacote GandalfHardcore Hell (uso e modificação liberados no jogo; o pacote original não é redistribuído).')
