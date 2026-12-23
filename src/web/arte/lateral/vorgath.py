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
    c.fixo('chao',c.terra,-MARGEM,-BARRA);c.manchas(-58,222,'e0500c',.30,6,s,48,.50)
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
    c.camada('rodape',rodape(1700,s2,pal('0c080a 170c0f 2a1014 45161a 6a2220'),dens=1.0,extra=[(escuro(t(15,3,2) if i!=1 else t(15,4,2,2),.5),x,y) for i,(x,y) in enumerate(extra)]),1.2,142,frente=True);c.nevoa(1.05,20,146,'a8401c',.30,15,s1+3,frente=True);c.nevoa(1.0,-80,130,'d8702c',.24,10,s1+4,frente=True)
    c.solta('brasa',n+34,['ffd35a','ff9a3a','e0501a'],-110,150);c.solta('poeira',26,['8a6a60','5a3a34','b08a7a'],-110,150);c.op('e','bando',23,-98,'#1a0808',10)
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
    c.terra,_=chao(LARG,CHAO+BARRA,941,pal('120e11 1b161a 261f23 32292d 3f3437 4e4141 60504c 78655e'),pal('17090c 260c10 3e1016 5a1518 7a1e1c 9a2e1e b84824'),tam=24,centro=82+BARRA,meia=40,solta=22,mistura=P_TB,poucas=.30,var=.9,gasto=.5,tufos=.5,fixa=PASSA(-1,88,42));corte(c.terra,170+BARRA,P_ROCHA[:6],'0c080a',96);rc=rachas(c,7,40)
    es=t(15,3,2);e2=t(15,4,2,2);ag=lambda w,h,sd:nevoa(pico(w,h,sd,n=3),'4a1410',.18)
    # o penhasco de onde a lava despenca: um rasgo no alto, sem gruta
    pen=penhasco(250,128,8231,P_ROCHA,P_CROSTA[2:6],(125,48,44),18);h,w=pen.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(float)
    k=np.clip(1-np.abs(np.abs(xx-125)-21)/26.,0,1)*(yy>44)*(.6+.4*yy/h);q_=(np.floor(np.clip(k+(bay(h,w)-.5)*.3,0,.999)*4)/4)[...,None];z=pen[...,3]>0;pen[z,:3]=np.clip(pen[...,:3]*(1+.5*q_)+np.array([70,16,0])*q_,0,255).astype(np.uint8)[z] # clarão da queda na pedra dos lados
    rio,yb,cr=rio_de_lava(c,[(-144,-42),(60,-40),(300,-37),(560,-44),(800,-50),(960,-44),(1100,-38),(1340,-46),(1560,-48),(1720,-40),(1900,-45),(2192,-44)],[(-144,-6),(60,-3),(220,-6),(520,0),(780,6),(920,1),(1200,-3),(1420,4),(1580,3),(1840,-2),(2000,-4),(2192,-6)],8201,[(336,86,-54),(1064,84,-55),(1700,86,-56)],fim=(2074,150),
        pedras=((-40,-20,8),(110,-14,9),(200,-24,6),(500,-14,9),(560,-28,7),(650,-14,8),(700,-26,6),(905,-22,8),(940,-10,7),(1220,-16,8),(1300,-26,7),(1390,-12,9),(1500,-24,8),(1590,-14,7),(1850,-18,8),(1960,-26,7),(2020,-12,8)),quedas=((800,42,-40),),longe=[(ag(90,52,51),-60,2,None),(ag(80,44,52),180,2,None),(ag(110,62,53),540,2,None),(ag(90,50,55),1240,2,None),(ag(110,60,57),1440,2,None),(ag(100,56,59),1930,2,None),(ag(90,50,58),2140,2,None),(es,60,1,raiz(es,1.6,2,7)),(es,630,1,raiz(es,1.6,2,7)),(es,1340,1,raiz(es,1.6,2,7)),(es,1860,1,raiz(es,1.6,2,7)),(pen,800,-24,None)])
    Q=queda(38,-26-10-(int(rio.yt[800-rio.xa]+12)-pen.shape[0]+labio(pen,125)),8233,pal('77101b b61c13 f23b0c fd5011 ff7312 ff9718 ffd342 fff48a'),8,topo=5,fios=(2.8,28),espuma=.9)
    c.quadros([(Q,8,800,-26,11)]);c.op('v',[[782,-44,40,9,'#5a2018',5,10,4],[820,-44,44,10,'#6a2818',5,11,4]]);c.op('e','pedra',9,-120,['#2a1214','#6e2f22','#ffd342','#ff9718'],690,60,-24)
    p=c.poe;g=c.grupo();vq=velas_q();VQ=[];V=lambda x,dy:(VQ.append((vq,6,x,dy,8,x%5)),c.LZ.append([x,dy-44,34,'#ff9a3a']),c.LZ.append([x,dy+4,38,'#ff9a3a',.36]));pe=lambda a,x,dy,d=1.8:(g.poe(a,x,dy,raiz(a,d,3,7,1)),c.sombra(a,x,dy));tr=arv_d()
    p(coluna(94,9),206,8);pe(es,166,8);pe(es,440,8);p(pico(120,86,41),508,8);V(574,9);p(coluna(60,10),628,8);p(t(9,7),690,10);p(t(10,8,2),926,9);pe(tr,962,8,1.4)
    p(coluna(94,11),1176,8);pe(es,1232,8);V(1288,9);pe(tr,1342,8,1.4);p(t(10,7),1390,8);p(ossada(),1506,10);c.LZ+=[[1488,-66,9,'#ff7a2a'],[1500,-65,9,'#ff7a2a']];p(t(13,6,2,3),1830,9);V(1888,9);p(pico(140,94,43),1966,8);p(coluna(80,12),2040,8)
    c.fecha();passagem(c,-1,g2:=c.grupo());c.fecha();final(c,yb,rio,971,rc,c.vaos);c.im['plano']=c.plano;gc=c.grupo();tu=[junco(8+i*2,980+i,P_MT[2:],None,6,13) for i in range(4)];crista(c,gc,yb,cr,tu[:3],983,(9,22));ordena(c,gc,g,g2);c.quadros(VQ);c.LZ+=[[800,-20,80,'#d8480c'],[800,8,90,'#c8400c',.35]]
    fecho(c,yb,985,975,[(420,-16),(1100,-14),(1640,-15)],30,2056);c.sons=[['lavaqueda',800,320,.9],['lava',60,330,.5],['lava',560,260,.5],['lava',1320,330,.6],['lava',1560,240,.5],['lava',2060,330,.6],['fogo',-39,130,.4],['vento',1024,1400,.3]]
    return c
FUMO=fumo();QUADROS=quadros_do_rio(2,RIO2)
if __name__=='__main__': roda_vivo('vorgath',[vorgath1,vorgath2],'Arte dos dois trechos de Vorgath: rocha, lava e chão desenhados aqui; montanhas, colossos, espinhos e montes saem do pacote GandalfHardcore Hell (uso e modificação liberados no jogo; o pacote original não é redistribuído).')
