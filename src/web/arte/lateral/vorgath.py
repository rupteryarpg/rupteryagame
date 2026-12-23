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
P_LAVA=pal('4a0a0a 7d1409 b02a0a dc4c0c f57a18 ffab2e ffdc62 fff6b4')
P_FUMO=pal('5a1c14 7a2814 9c3a16 bf5418 dc7a28')
P_OSSO=pal('2a1a1a 5a4038 8f6f58 c0a27c e6d2a8')
def monte(w,h,seed): return rocha(silhueta(w,h,lambda u:(.45+.45*math.sin(math.pi*u*2.3+seed)**2)*math.sin(math.pi*u)**.5,seed,5,12),seed,P_ROCHA,14,musgo=P_CROSTA[2:6])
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
def fumo():
    r=random.Random(3);o=vazio(1024,170)
    for k in range(8): W=r.randrange(170,380);H=r.randrange(22,50);cola(o,cumulo(W,H,21+k,P_FUMO,luz=(.1,.95),n=int(W/8),chato=.9),int((k+r.random()*.6)*128),int(r.random()*110),True)
    return o
PC=pal('140a0c 2a1214 45201c 6e2f22 a84a2a e88a3a');P_MT=pal('17090c 260c10 3a1016 52151a 6e1b1c 8a2520 a83826');P_TB=pal('170f10 251718 351f1e 482926 5e352e 78463a 94604c')
def costela(h,seed,vira_=0):
    """costela gigante fincada no chão: marco de osso da estrada"""
    w=34;o=vazio(w,h+4);tubo(o,[(8,h+2,5.2),(6,h*.72,4.6),(8,h*.42,3.8),(15,h*.18,2.6),(26,5,1.1)],P_OSSO,seed,casca=.35,fios=3);base(o,monte(26,12,seed),10,h+4);return vira(o) if vira_ else o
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
    c.fixo('chao',c.terra,-MARGEM,-BARRA);c.manchas(-58,222,'e0500c',.13,7,s,48,.48)
    c.op('v',[[v+dx,-46+abs(dx)//12,44,10,cor,5,9+dx%3,3] for v in vaos for dx,cor in ((-62,'#7a3020'),(8,'#94401f'),(66,'#6a2a1c'))])
    for x,y in rc:c.LZ.append([x,y,20,'#ff6a1a',.45])
    c.op('l',[[x,-24,130,'#8a2a08'] for x in range(-60,2220,190) if not any(abs(x-v)<100 for v in vaos)])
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
# ---------- Portões de Vorgath e Campos de Lava: tintas e pincéis próprios ----------
P_CIN=pal('3e3846 575060 716974 8b8288 a4999a bcaea6 d5c6b4 efe1ca');P_EST=pal('211e28 35313c 4a4551 605a66 777079 8e868d a69da1 c0b6b4');P_POR=pal('0d0910 19121b 291e29 3a2b36 4e3b45 654e55 80666a a48a86');P_GUA=pal('15131b 272530 3c3945 55515d 716b75 8f888e b0a7a7 d4cbc4')
P_FER=pal('0b090d 1a161b 2e272c 473d41 64565a 8a7a76 b8a69a');P_PAN=pal('1a0508 340a10 560f18 7c1a20 a22c2a c4483a de7656');P_OUR=pal('4a2c12 7a4c1c ac7830 dcae54 f8dc94');P_OSS2=pal('1e1418 3c2a2a 64483e 8e6c56 b8967a dcc0a0 f4e4c8')
P_PLA=pal('1f1c2a 363244 504b60 6c677e 888398 a49fb2 bfbac8 d8d4dc');P_CIS=pal('211a24 352b38 4b3f4d 635564 7c6c7a 968691')
class Entalhe:
    """escultura feita de chapas: cada polígono (em centésimos da altura, x a partir do meio) ganha quina acesa em cima e à esquerda e junta escura do
       outro lado. O tamanho muda, o pixel não"""
    def __init__(s,larg,alt,h,seed):s.k=h/100.;s.W=int(larg*s.k)|1;s.H=int(alt*s.k)+3;s.cx=(s.W-1)/2;s.T=np.full((s.H,s.W),-1.);yy,xx=np.mgrid[0:s.H,0:s.W].astype(float);s.X=(xx-s.cx)/s.k;s.Y=yy/s.k;s.seed=seed
    def chapa(s,P,t,gx=-.30,gy=-.10,bis=1.,par=0,junta_=1,onda=0.):
        for e in ((1,-1) if par else (1,)):
            m=poligono(s.W,s.H,[(s.cx+x*e*s.k,y*s.k) for x,y in P])
            if not m.any():continue
            f=np.pad(m,6).astype(float);g=nd.gaussian_filter(f,1.0+.25*s.k);b,a=[q[6:-6,6:-6] for q in np.gradient(g)];x0,x1,y0,y1=s.X[m].min(),s.X[m].max(),s.Y[m].min(),s.Y[m].max();v=t+gx*((s.X-x0)/max(1,x1-x0)-.5)+gy*((s.Y-y0)/max(1,y1-y0)-.5)+bis*(a*.9+b*1.25)*(.8+.25*s.k)
            if onda:v=v+onda*np.sin(s.X*1.25+s.Y*.03*e)*.5+onda*np.sin(s.X*2.7+1)*.3
            d=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1];s.T[m]=v[m]
            if junta_:s.T[(d<=1)&((a<-.05)|(b<-.05))]=.04
        return s
    def tira(s,m):s.T[m]=-1;return s
    def pinta(s,p,grao=.30,racha=6,cont='0c0a10',cinza=None,q=.40):
        W,H=s.W,s.H;m=s.T>=0;t=s.T+(fbm(W,H,9,7,s.seed,3)-.5)*grao+(fbm(W,H,46,60,s.seed+1,2)-.5)*grao*1.1-.12*(s.Y/max(1,s.Y.max())-.4);t=np.where(s.T<.06,s.T,np.clip(t,.12,.985));o=tinta(t,p,.14,m)
        if racha:trinca(o,s.seed+2,p,racha,comp=(10,int(24+10*s.k)))
        if cinza is not None:
            from dungeon import musgo_em
            musgo_em(o,s.seed+3,cinza,q,(1,int(2+2.2*s.k)),(np.abs(s.X)<16+.10*s.Y)|(s.Y<30))
        return contorna(o,cont)
def guarda_de_pedra(h,seed,p=P_GUA,falta='',cinza=P_CIN[3:]):
    """guarda colossal de armadura, de frente, as duas mãos no punho da espada fincada. O pescoço acaba em fratura: a cabeça caiu.
       falta: 'braco' = perdeu o braço direito; 'tronco' = só restam as pernas e a espada"""
    e=Entalhe(74,100,h,seed);c=e.chapa
    c([(-17,9),(17,9),(25,38),(31,97),(20,99),(-20,99),(-31,97),(-25,38)],.34,-.16,-.10,.5,0,1,.10) if falta!='tronco' else None
    c([(3,60),(12,60),(13.4,70),(11.6,84),(12.6,95),(2.2,95),(3.4,84),(2.4,70)],.50,-.34,-.1,.9,1);c([(2,60),(13.4,60),(14.6,66),(8,72.5),(1.8,66)],.62,-.3,0,1,1);c([(1.2,91),(13.6,91),(18,98.6),(.8,98.6)],.56,-.3,0,1,1)
    c([(5,43),(13.6,42),(19,63),(14,69.5),(7,66)],.50,-.3,-.1,1,1);c([(8,52),(16.4,51),(19,63),(14,69.5),(7,66)],.44,-.3,-.1,1,1);c([(-6,43),(6,43),(7.8,66),(0,72.5),(-7.8,66)],.55,-.3,-.1,1)
    c([(-14,10.5),(14,10.5),(16,20),(12.8,33),(10,44),(-10,44),(-12.8,33),(-16,20)],.56,-.36,-.16,1);c([(-13,20),(0,24.5),(13,20),(11,30),(0,34),(-11,30)],.60,-.36,-.2,1);c([(-10.6,34),(0,37.5),(10.6,34),(9.6,43),(-9.6,43)],.48,-.3,-.1,.9);c([(-12,41.5),(12,41.5),(12.6,46.2),(-12.6,46.2)],.40,-.2,0,1);c([(-7.4,5.4),(7.4,5.4),(10,13),(-10,13)],.50,-.3,0,1)
    c([(17,21),(25.4,21),(24.6,36),(17,35)],.44,-.3,-.1,1,1);c([(10.6,7.4),(19,6),(26,10.4),(28.4,19),(21,22.5),(12,17)],.64,-.34,-.24,1,1);c([(13,16),(28.2,17.4),(27,25),(16,23.6)],.52,-.3,-.1,1,1);c([(16.4,36),(24,38.4),(7,51),(1.6,45)],.52,-.24,-.2,1,1);c([(15,31.6),(25.6,31.6),(26.4,38.6),(18,41.4)],.62,-.3,-.1,1,1)
    c([(-2.6,37.6),(2.6,37.6),(3,43),(-3,43)],.76,-.3,-.2,1);c([(-4.6,54),(0,54),(0,99),(-3.8,92)],.80,-.1,-.12,.6,0,0);c([(0,54),(4.6,54),(3.8,92),(0,99)],.46,-.1,-.12,.4,0,1);c([(-14,50.6),(14,50.6),(15.4,54.8),(-15.4,54.8)],.74,-.24,-.2,1);c([(-6.6,42.6),(0,42),(6.6,42.6),(7,51),(-7,51)],.64,-.3,-.3,1)
    for x in (-3.4,0,3.4):e.T[(np.abs(e.X-x)<.42)&(e.Y>44)&(e.Y<50)&(e.T>=0)]=.18
    n=(ruido(e.W,e.H,max(3,4*e.k),4,seed+7)-.5)*9;fr=lambda y:(e.Y<y+n)
    if falta=='tronco':e.tira(fr(47+.25*e.X));z=(e.T>=0)&(e.Y<50+n+.25*e.X)&(np.abs(e.X)>5);e.T[z]=.90
    else:
        e.tira(fr(4.4)&(np.abs(e.X)<9));z=(e.T>=0)&(e.Y<7.4+n)&(np.abs(e.X)<7);e.T[z]=.93
        if falta=='braco':z=(e.X>12.6+.10*e.Y+n*.3)&(e.Y<49)&(e.Y>-1);e.tira(z);b=(e.T>=0)&(e.X>10.4+.10*e.Y+n*.3)&(e.Y<44);e.T[b]=.86
    return e.pinta(p,.30,int(3+h/26),'0c0a10',cinza,.36)
def elmo_caido(h,seed,p=P_GUA,cinza=P_CIN[3:]):
    """a cabeça de um guarda: elmo fechado com fenda em T e dois chifres, um deles quebrado"""
    e=Entalhe(150,104,h,seed);c=e.chapa
    c([(26,34),(40,26),(56,10),(62,-2),(64,10),(56,30),(42,44),(30,48)],.50,-.2,-.3,1);c([(-26,34),(-38,27),(-47,20),(-46,31),(-40,44),(-30,48)],.56,-.2,-.3,1)
    c([(-30,36),(-26,18),(-12,5),(0,2),(12,5),(26,18),(30,36),(31,66),(25,88),(12,100),(-12,100),(-25,88),(-31,66)],.54,-.44,-.24,1.1);c([(-4,2),(4,2),(5,40),(-5,40)],.74,-.3,-.2,1);c([(-31,38),(31,38),(30,47),(-30,47)],.66,-.4,-.2,1)
    e.T[(np.abs(e.X)<22)&(np.abs(e.Y-53)<4.6+.05*e.X)]=.02;e.T[(np.abs(e.X)<3.4)&(e.Y>50)&(e.Y<90)]=.02
    for s in (-1,1):
        for k in range(3):e.T[(np.abs(e.X-s*(12+k*5))<1.3)&(np.abs(e.Y-76)<7-k)]=.05
    return e.pinta(p,.32,5,'0c0a10',cinza,.30)
def espada_fincada(h,seed,p=P_FER,inc=9):
    """a espada de um guarda caído, cravada na pedra, meio torta"""
    from pecas import deita
    e=Entalhe(56,104,h,seed);c=e.chapa;c([(-8,24),(0,24),(0,103),(-7,103)],.66,-.1,-.1,.7,0,0);c([(0,24),(8,24),(7,103),(0,103)],.38,-.1,-.1,.5,0,1);c([(-1.2,27),(1.2,27),(1.2,80),(-1.2,80)],.24,0,0,.2,0,0);c([(-3,4),(3,4),(3,21),(-3,21)],.40,-.3,0,1);c([(-5,0),(5,0),(5.6,5),(-5.6,5)],.66,-.3,-.2,1);c([(-24,18),(24,18),(26,25),(-26,25)],.60,-.3,-.3,1)
    n=(ruido(e.W,e.H,4,5,seed+5)-.5);e.tira((e.X>6+n*8)&(e.Y>38)&(e.Y<64)&(n>.1));return deita(e.pinta(p,.34,4,'0b090d'),inc)
def corrente_gigante(w,sag,dy,seed,p=P_FER,elo=24,esp=5.0,cinza=None,cont='0b090d'):
    """corrente de elos do tamanho de um homem, de um ponto a outro, frouxa no meio. Devolve a peça e a linha de cima em relação à ponta esquerda"""
    x=np.arange(0,w+1.);u=x/w;y=dy*u+4*sag*u*(1-u);s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(x),np.diff(y)))]);M=int(elo*.8);a=int(np.floor(y.min()))-M;W=w+2*M;H=int(y.max())-a+M;o=vazio(W,H);n=max(2,int(round(s[-1]/(elo*.70))));L=elo/2.;R=elo*.25;gr=ruido(W,H,4,3,seed)-.5
    for par in (1,0):
        for k in range(n):
            if k%2!=par:continue
            c=np.interp((k+.5)*s[-1]/n,s,x);d=np.interp(c,x,y);t=math.atan2(np.interp(c+3,x,y)-np.interp(c-3,x,y),6.);cx,cy=c+M,d-a;x0,x1,y0,y1=int(max(0,cx-M)),int(min(W,cx+M)),int(max(0,cy-M)),int(min(H,cy+M));Y,X=np.mgrid[y0:y1,x0:x1].astype(float);X-=cx;Y-=cy;U=X*math.cos(t)+Y*math.sin(t);V=-X*math.sin(t)+Y*math.cos(t)
            if par:m=(np.abs(V)<esp*.52)&(np.abs(U)<L-1);l=.56-.50*V/esp
            else:q=np.hypot(np.maximum(np.abs(U)-(L-R),0),V);e=q-R;m=np.abs(e)<esp*.46;l=.50-.26*(V/R)*np.sign(1)-.42*(e/esp)*np.sign(V)
            l=l+gr[y0:y1,x0:x1]*.34;c_=tinta(np.clip(l,.06,.97),p,.12,m);z=np.pad(m,1);b=(z[2:,1:-1]|z[:-2,1:-1]|z[1:-1,2:]|z[1:-1,:-2])&~m;S=o[y0:y1,x0:x1];S[b,:3]=pal(cont)[0];S[b,3]=255;S[m]=c_[m]
    if cinza is not None:
        from dungeon import musgo_em
        musgo_em(o,seed+3,cinza,.30,(1,3))
    return o,a,M
def folha_de_porta(w,h,seed):
    """folha do portão: tábua preta, cintas de ferro com cravo em ponta, o rombo do aríete e o alto estilhaçado"""
    P=pal('0b0709 180f11 2a1a1a 3e2724 563730 704a3e 90664f');yy,xx=np.mgrid[0:h,0:w].astype(float);R=np.random.RandomState(seed);tb=(xx//11).astype(int);t=.42+(R.rand(40)[tb]-.5)*.26+(ruido(w,h,3,34,seed+1)-.5)*.40+(fbm(w,h,30,40,seed+2,2)-.5)*.3;t=np.where(xx%11<1,.05,t);t=np.where(xx%11==1,t+.12,t);o=tinta(np.clip(t,.03,.97),P,.16)
    cor=np.abs(xx-w*.56)/(w*.25);v=quebra((cor**2+((yy-h*.50)/(h*.17))**2<1),seed+3,3,9);v|=(cor**2+((yy-h*.50)/(h*(.10+.14*R.rand(40)[tb])))**2<1);v|=yy<h*(.02+.20*R.rand(40)[(tb+9)%40])
    for f in (.17,.80,.50):
        y=int(h*f);z=(yy>=y-5)&(yy<y+5)&~(v&(np.abs(xx-w*.56)<w*(.20 if f==.5 else 0)));t=.56-.07*(yy-y)+(ruido(w,h,8,3,seed+int(f*90))-.5)*.3;o[z]=tinta(np.clip(t,.05,.97),P_FER,.14)[z];v&=~(z&(f!=.5))
        for x in range(7,w-4,14):
            for j in range(-2,3):
                for i in range(-2,3):
                    if abs(i)+abs(j)<3 and 0<=y+j<h:o[y+j,min(w-1,x+i),:3]=P_FER[6 if i+j<-1 else 5 if i+j<1 else 1]
    z=(xx<5)|(xx>=w-5);t=.50-.05*(xx%(w-5))+(ruido(w,h,3,9,seed+9)-.5)*.3;o[z]=tinta(np.clip(t,.05,.97),P_FER,.14)[z];o[v]=0;b=(o[...,3]>0)&nd.binary_dilation(v,iterations=1);o[b,:3]=P[5];return contorna(o,'0b0709')
def em_perspectiva(a,w,y0,y1,b0,b1):
    """a folha aberta para dentro: a beira da esquerda fica (de y0 a b0) e a da direita se afasta (de y1 a b1), sem borrar"""
    h_,w_=a.shape[:2];H=int(max(b0,b1)-min(y0,y1));o=vazio(w,H);m=min(y0,y1)
    for x in range(w):
        u=x/(w-1.);v=u/(u+(1-u)*.72) if u<1 else 1;t=y0+(y1-y0)*u-m;b=b0+(b1-b0)*u-m;ys=np.arange(int(t),int(b));o[ys,x]=a[np.clip(((ys-t)/max(1,b-t)*h_).astype(int),0,h_-1),min(w_-1,int(v*w_))]
    return o
def portao_colossal(cx,seed):
    """os Portões de Vorgath: dois torreões com o arco em ogiva que sai do quadro, a chave do arco no chão, uma folha pendurada e a outra arrancada.
       Desenha na tela inteira do trecho e devolve a peça e o vão"""
    from dungeon import arco,aduelas,alvenaria,espessura,musgo_em,ALT
    W,H=LARG,ALT;yy,xx=np.mgrid[0:H,0:W].astype(float);X=xx-MARGEM-cx;Y=yy-HOR;L=np.abs(X);v,fi=arco(cx,122,-16,-146,20);n=(fbm(W,H,26,20,seed,3)-.5);o=vazio(W,H)
    # o rombo: a ombreira direita foi arrancada junto com a porta; no alto falta a chave
    rb=((X-128)/19.)**2+((Y+27)/21.)**2+n*1.3<1;v2=v|rb;no=(np.abs(X-26-.12*(Y+140))<17-.10*(Y+146)+n*20)&(Y<-122)&(X>-30)
    ext=np.where(X<0,212,206)+9*np.clip((Y+46)/40.,0,1)**2+n*7;m=(L<ext)&~v2&~no&(Y>-256+n*16)&(Y<13+(linha(W,20,seed+4,3)-.5)*7)
    mu=np.where(X<0,(330-L)/118.,(322-L)/116.);mu=np.clip(mu,0,1);alto=6+92*mu**1.35*(.72+.56*linha(W,74,seed+5,2))+(linha(W,19,seed+15,3)-.5)*17;m|=(L>=ext-2)&(L<326)&(Y>-alto)&(Y<11+(linha(W,18,seed+6,3)-.5)*6)&(mu>.02)
    a=alvenaria(m,seed+1,P_POR,(16,27),(30,66),.30,6.5,.10,.02);tor=L<ext-1;u=(L-165)/47.;pil=tor&(np.abs(u+.02)<.60);k=np.where(tor,1.02-.16*np.where(X<0,1,-1)*0-.24*(X-np.where(X<0,-165,165))/47.*.5,.82);k=np.where(pil,k*1.16,k);k=np.where(tor&(np.abs(np.abs(u+.02)-.60)<.045),k*np.where((X-np.where(X<0,-165,165))<0,1.42,.42),k)
    for y0,e in ((-92,7),(-176,7),(-14,9)): # molduras: tampo claro com cinza, sombra embaixo
        z=tor&(Y>=y0+n*5)&(Y<y0+e+n*5);k=np.where(z,1.34-.05*(Y-y0),k);z=tor&(Y>=y0+e+n*5)&(Y<y0+e+5+n*5);k=np.where(z,k*.56,k)
    k=k*(1+(fbm(W,H,120,90,seed+7,3)-.5)*.8)*np.where(tor,.70,.86)*(1+.16*np.clip((-Y-90)/160.,0,1));ju_=np.zeros((H,W));k=np.floor((np.clip(k,.2,1.7)+(bay(H,W)-.5)*.06)*13)/13;a[m,:3]=np.clip(a[m,:3]*k[m][:,None],0,255).astype(np.uint8);aduelas(a,v,fi,P_POR[1:],seed+8,20,21,.10,12);a[rb|no]=0;a[~(m|((a[...,3]>0)&(Y<12)))]=0
    dentro=v2&(Y<9);b=a.copy();espessura(b,dentro,seed+9,17,.30,.62);b[no]=a[no];a=b;musgo_em(a,seed+10,P_CIN[2:],.34,(2,6))
    # contraluz: o céu entra pelo vão e acende a quina de dentro e o alto das pedras
    c=a[...,3]>0;f=np.pad(c,3);e=np.zeros((H,W))
    for q in (3,2,1):
        z=c&~(f[3:-3,3+q:W+3+q]&f[3:-3,3-q:W+3-q]&f[3-q:H+3-q,3:-3]);e=np.where(z,1.12-.30*q,e)
    e=e*(fbm(W,H,18,18,seed+11,2)>.36)*np.where(L<130,1,.55);a[c,:3]=np.clip(a[c,:3]*(1-e[c][:,None]*.86)+pal('ffd8a0')[0]*e[c][:,None]*.86,0,255).astype(np.uint8);ch=np.clip((Y+44)/52.,0,1)*np.clip(1-(L-96)/70.,0,1)*.40;q=(np.floor((ch+(bay(H,W)-.5)*.10)*7)/7)[...,None];q=np.clip(q,0,1);a[...,:3]=np.where(c[...,None],a[...,:3]*(1-q)+pal('f0702c')[0]*q,a[...,:3]).astype(np.uint8)
    from pecas import tambores
    trinca(a,seed+12,P_POR,44,comp=(16,46));return tambores(a,seed+13,0,None,None,(8,18)),v2
def monte_de_cinza(w,h,seed,p=P_CIN):
    """duna baixa: crista fina acesa pelo sol de trás, a face da frente na sombra com as ondas do vento"""
    u=np.arange(w)/(w-1.);r=random.Random(seed);a=np.zeros(w)
    for k in range(2+w//80):c=r.uniform(.30,.70) if k==0 else r.uniform(.12,.88);l=r.uniform(.28,.52);z=1. if k==0 else r.uniform(.45,.9);a=np.maximum(a,z*np.clip(1-np.abs(u-c)/(l*np.where(u<c,1.25,.8)),0,1)**1.3)
    a=a*np.sin(np.pi*u)**.4*(h-3)+(linha(w,26,seed,2)-.5)*2.6*np.sin(np.pi*u);yy=np.arange(h)[:,None];fim=h-1-(1.5+4.5*linha(w,15,seed+5,3))*np.clip(a/6.,0,1);m=(yy>=h-a)&(a>.8)&((yy<fim-2.5)|((yy<fim+1)&(bay(h,w)>.5)));pr=yy-(h-a);t=.46-.010*pr+.40*np.exp(-np.maximum(0,pr)/1.5)+(fbm(w,h,56,12,seed+1,3)-.5)*.44+.075*np.sin(yy*1.2+9*fbm(w,h,50,16,seed+2,2)+np.arange(w)*.055);return tinta(np.clip(t,.03,.97),p,.25,m)
def estrada_de_cinza(w,h,seed,ped,cz,fixa=(),mostra=.50):
    """estrada velha que afundou na cinza: cada pedra tem uma altura, e a cinza cobre as baixas, come a beira das outras e faz dunas largas, com uma onda
       fina que segue o relevo. mostra: quanto da estrada ficou à vista. Devolve o piso e a máscara da pedra"""
    from pecas import _seixos
    yy,xx=np.mgrid[0:h,0:w].astype(float);I,d,dx,dy,L_,H_,li,n=_seixos(w,h,seed,lambda y:20+25*min(1,max(0,(y-BARRA)/165.)),.46,1,7.);r=np.random.RandomState(seed+3);N=len(ped);tom=r.rand(n)[I];man=fbm(w,h,140,46,seed+4,3)-.5;gr=ruido(w,h,5,3,seed+5)-.5
    t=.55+(tom-.5)*.26+man*.44+gr*.13+(fbm(w,h,16,8,seed+14,2)-.5)*.22;t=np.where(dy<2.2,t+.12,t);t=np.where(H_-dy<2.4,t-.13,t);t=np.where(L_-dx<2,t-.07,t);o=vazio(w,h);o[...,3]=255;o[...,:3]=ped[np.clip(t*N,1,N-1).astype(int)]
    c=86+BARRA+(linha(w,260,seed+6,3)-.5)*46;m=56+(linha(w,150,seed+7,3)-.5)*34
    for x0,x1,ce,me in fixa:x=np.arange(w);u=np.clip(1-np.maximum(x0-x,x-x1)/150,0,1);u=u*u*(3-2*u);c=c*(1-u)+ce*u;m=m*(1-u)+me*u
    e=(np.abs(yy-c)-m)/30.;A=.52*fbm(w,h,150,52,seed+20,3)+.30*fbm(w,h,62,24,seed+21,3)+.18*fbm(w,h,24,10,seed+22,2);A=(A-A.mean())/A.std()*.15+.5;H=A+.42*np.clip(e,-.6,1.4);S=(r.rand(n)[I]-.5)*.34+.13*np.minimum(d,5)/5.-H-(ruido(w,h,7,4,seed+16)-.5)*.05;dn=e<0;lim=np.quantile(S[dn],1-mostra);pe=nd.binary_opening((S>lim)&(d>1.1),iterations=1);cob=~pe
    g=nd.gaussian_filter(A,(3.2,5.));gy,gx=np.gradient(g);on=np.sin(g*150+1.6*fbm(w,h,40,20,seed+24,2)*6)*np.clip((ruido(w,h,90,36,seed+25)-.42)*3,0,1);s=.47+np.clip(gy*13,-.18,.24)+np.clip(gx*13,-.09,.09)+(fbm(w,h,210,80,seed+23,3)-.5)*.50+.040*on+(ruido(w,h,6,4,seed+26)-.5)*.09;k_=limpa(np.clip(s*len(cz)+(bay(h,w)-.5)*.16,0,len(cz)-1).astype(int),3);C=cz[k_]
    o[cob,:3]=C[cob]
    for k in (1,2): # a grossura da pedra: face escura embaixo dela e a sombra na cinza
        u=np.zeros_like(pe);u[k:]=pe[:-k];z=cob&u;o[z,:3]=ped[1] if k==1 else (o[z,:3]*.74).astype(np.uint8)
    z=pe&~np.roll(pe,1,0)&(ruido(w,h,9,5,seed+17)>.3);o[z,:3]=ped[-1];R=random.Random(seed+27)
    for _ in range(int(w/7)): # carvão e lasca de pedra na cinza
        x=R.randrange(3,w-6);y=R.randrange(BARRA-8,h-60);q=R.randrange(1,4)
        if cob[y,x:x+q+1].all():o[y,x:x+q,:3]=ped[R.choice((1,2,5,6))];o[y+1,x:x+q+1,:3]=(o[y+1,x:x+q+1,:3]*.66).astype(np.uint8)
    return o,pe
def pegadas_de_fogo(c,P,seed,p=None):
    """rastro de cascos fendidos que queimaram a cinza. A passada mais nova (fim da lista) ainda está em brasa, com chama; as velhas viraram carvão"""
    p=P_LAVA[1:] if p is None else p;r=random.Random(seed);S=[];x=P[0][0];o=c.terra;H,W=o.shape[:2]
    while x<P[-1][0]:S.append(x);x+=r.uniform(27,40)
    Yc=lerp(P,np.array(S))
    for k,(x,y) in enumerate(zip(S,Yc)):
        y=y+(7 if k%2 else -7)+r.uniform(-1.5,1.5);novo=k/max(1,len(S)-1.);g=r.uniform(.86,1.14);v,u=np.mgrid[-7:8,-11:12].astype(float);v=v/.58/g;u=u/g+.12*v;m=np.zeros(u.shape,bool)
        for s_ in (-1,1):m|=((u-.25*np.abs(v))/6.4)**2+((v-s_*3.1)/2.2)**2<1
        m|=((u+5.2)/2.5)**2+(v/4.6)**2<1;q=nd.binary_dilation(m,iterations=2)&~m;Y0=int(y)+BARRA-7;X0=int(x)+MARGEM-11
        if X0<0 or X0+23>W or Y0<0 or Y0+15>H or r.random()<.10:continue
        z=o[Y0:Y0+15,X0:X0+23];z[q,:3]=(z[q,:3]*.56).astype(np.uint8);d=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1];n_=ruido(23,15,4,3,seed+k)
        if novo<.42:z[m,:3]=(z[m,:3]*.30+pal('1c1218')[0]*.4).astype(np.uint8);b=m&(d>1)&(n_>.80);z[b,:3]=p[1];continue
        i=np.clip((d*1.35-1.2+(novo-.42)*4.2+n_*1.5-.6).astype(int),0,len(p)-2);z[m,:3]=p[i[m]]
        if k%2==0 and novo>.6:c.LZ.append([int(x),int(y),18,'#ff7a2a',.6])
        if novo>.7 and k%3==1:c.FG.append([int(x),int(y)+1,.26+.16*r.random(),'v',0])
def costelao(h,seed,pe,p=None):
    """costela de gigante fincada: sobe grossa, dobra e acaba em ponta. pe: o monte em que ela entra"""
    p=P_OSS2 if p is None else p;w=int(h*.66);o=vazio(w,h+4);tubo(o,[(w*.34,h+3,h*.058),(w*.22,h*.72,h*.054),(w*.26,h*.42,h*.046),(w*.46,h*.17,h*.032),(w*.92,h*.03,h*.010)],p,seed,casca=.46,fios=4);trinca(o,seed+1,p,3,comp=(8,22));base(o,pe,int(w*.36),h+4);return o
def ponte_partida(w0,w1,y0,y1,seed,p=P_POR):
    """a ponte que saía do portão, vista de frente: o toco daqui, o rombo por onde se vê a lava e o toco do outro lado. w0 e w1: largura perto e longe;
       y0 e y1: linha de perto e de longe"""
    from dungeon import alvenaria
    W=w0+60;H=int(y0-y1)+46;yy,xx=np.mgrid[0:H,0:W].astype(float);Y=yy+y1-16;u=np.clip((y0-Y)/(y0-y1),0,1.);l=(w0+(w1-w0)*u)/2;X=xx-W/2;n=(fbm(W,H,14,7,seed,3)-.5)*2;pi=(np.abs(X)<l)&(Y<=y0+2)&(Y>=y1);rombo=(u+n*.10+.10*np.sin(X/19.)>.30)&(u+n*.09-.08*np.sin(X/13.)<.66);pi&=~rombo;o=vazio(W,H)
    v=np.log(1.02-.72*u)*9.;fil=np.floor(v*1.9);f=(v*1.9)%1;a=(X/l*4+fil*.5)%1;r=np.random.RandomState(seed);tom=r.rand(900)[(fil.astype(int)*31+np.floor(X/l*4+fil*.5).astype(int)*7)%900];t=.56+(tom-.5)*.26+n*.12-.10*u;t=np.where((f<.14)|(a<.05),.14,t);o[pi]=tinta(np.clip(t,.05,.97),p,.12)[pi]
    for k in range(1,15): # grossura do tabuleiro, acesa pela lava
        q=np.zeros_like(pi);q[k:]=pi[:-k];z=q&~pi&(o[...,3]==0)&(k<4+10*(1-u)+n*4);o[z]=tinta(np.clip(.20+.045*k+n*.2,.04,.9),pal('1a0c0e 34161a 5a2620 8a3c24 c2602c f09040'),.2)[z]
    for s in (-1,1): # muretas com pilaretes que diminuem
        for k in range(7):
            uu=k/6.*.98
            if .26<uu<.62:continue
            yb=y0-(y0-y1)*uu;xb=W/2+s*(w0+(w1-w0)*uu)/2;h=int(24-15*uu);g=max(2,int(6-3.6*uu));z=(np.abs(xx-xb)<g)&(Y<=yb+1)&(Y>yb-h-(2 if k%2 else 0));t=.60-.20*(xx-xb)/g+n*.2;t=np.where(Y<yb-h+3,.9,t);o[z]=tinta(np.clip(t,.04,.97),p,.12)[z]
        z=(np.abs(X-s*l)<2+2*(1-u))&(Y>=y1)&(Y<=y0+1)&~rombo;t=.72+n*.2;o[z]=tinta(np.clip(t,.04,.97),p,.12)[z]
    return contorna(o,'0d0910'),-W//2,int(y1-17)
def grade_do_portao(w,h,seed,p=P_FER):
    """o que sobrou da grade de ferro: barras com ponta, tortas e de tamanhos diferentes, pendendo do arco"""
    o=vazio(w,h);r=random.Random(seed);y0=0
    for i,x in enumerate(range(9,w-6,19)):
        c=h*r.choice((.96,.62,.84,.40,.74,.90));t=r.choice((0,0,0,1,-1))*r.uniform(3,11);P=[(x,-4,2.6),(x,c*.5,2.6),(x+t*.4,c*.8,2.6),(x+t,c-6,2.4)];tubo(o,P,p,seed+i,casca=.3,fios=2);tubo(o,[(x+t,c-8,4.6),(x+t*1.2,c-1,.5)],p,seed+i,casca=.2,fios=1)
    for y in (int(h*.16),int(h*.50)):
        z=np.zeros((h,w),bool);z[y:y+6]=True;z&=(ruido(w,h,40,40,seed+y)>(.18 if y<h*.3 else .44));yy=np.arange(h)[:,None];q=tinta(np.clip(.60-.08*(yy-y)+(ruido(w,h,7,3,seed+y+1)-.5)*.3,.05,.97),p,.12);o[z]=q[z]
    return contorna(o,'0b090d')
MAD=pal('0d090b 1c1214 30201e 4a322c 6a4a3e 8c6854 b08c70')
def ariete(seed=5):
    """a máquina que arrombou o portão, abandonada e meio enterrada: cavaletes de tronco queimado e o tronco de cabeça de ferro preso em correntes.
       Devolve (cavalete de trás, tronco que balança, cavalete da frente), as três peças com o mesmo tamanho"""
    from dungeon import corrente
    W,H=336,190;at,fr,tr=vazio(W,H),vazio(W,H),vazio(W,H);Yt=112
    for o,dx,s in ((at,24,1),(fr,0,2)):
        for x0,k in ((86,1),(256,-1)):
            tubo(o,[(x0-40+dx,H-1,7.4),(x0-10+dx,70,6.4),(x0+9+dx,2,5.2)],MAD,seed+x0+s,casca=.8,fios=4);tubo(o,[(x0+40+dx,H-1,7.4),(x0+10+dx,70,6.4),(x0-9+dx,4,5.2)],MAD,seed+x0+s+9,casca=.8,fios=4);tubo(o,[(x0-30+dx,122+k*4,4.6),(x0+30+dx,118-k*3,4.6)],MAD,seed+x0+s+3,casca=.7)
        tubo(o,[(34+dx,24,6.4),(170+dx,17,6.2),(310+dx,26,6.4)],MAD,seed+s,casca=.8,fios=5)
        for x in (77,95,247,265):
            for j in range(5):o[14+j*3:16+j*3,x+dx-8:x+dx+8,:3]=np.where(o[14+j*3:16+j*3,x+dx-8:x+dx+8,3:]>0,P_OSS2[4 if j%2 else 3],0)
    at=escuro(at,.62);ca=corrente(82,P_FER[[0,2,4,6]],10)
    for x in (112,238):
        for d in (-5,5):cola(tr,ca,x+d-5,24)
    y=Yt;tubo(tr,[(50,y+1,15.5),(170,y,16.2),(300,y-1,14.5)],MAD,seed+31,casca=.8,fios=6);yy,xx=np.mgrid[0:H,0:W].astype(float)
    for x in (74,112,166,238,288):z=(tr[...,3]>0)&(np.abs(xx-x+.10*(yy-y))<5)&(np.abs(yy-y)<18);t=.66-.030*(yy-y+8)+(ruido(W,H,5,4,seed+x)-.5)*.3;tr[z]=tinta(np.clip(t,.05,.97),P_FER,.14)[z]
    e=Entalhe(120,100,76,seed+41);c=e.chapa;c([(42,14),(20,10),(-12,24),(-40,44),(-52,62),(-44,78),(-20,84),(10,88),(42,84)],.52,-.2,-.5,1);c([(-52,60),(-34,50),(-14,56),(-22,82),(-44,78)],.66,-.3,-.3,1);c([(8,18),(30,12),(42,30),(26,44),(4,38)],.62,-.3,-.3,1);z=((e.X+4)/7)**2+((e.Y-43)/4.4)**2<1;e.T[z]=.02;ca_=e.pinta(P_FER,.30,3,'0b090d');cola(tr,ca_,-6,y-40)
    for q,(rx,ry) in enumerate(((27,21),(18,14),(10,8))):
        an=np.linspace(-2.6,2.7-q*.2,26);tubo(tr,[(62+rx*math.cos(a)+q*2,y-16+ry*math.sin(a),6.4-q*1.4) for a in an],P_OSS2,seed+51+q,casca=.5,fios=2)
    tr=contorna(tr,'0d090b')[1:-1,1:-1];return at,tr,fr
def roda_partida(R,seed):
    W=2*R+6;yy,xx=np.mgrid[0:W,0:W].astype(float);X=xx-W/2+.5;Y=yy-W/2+.5;d=np.hypot(X,Y);a=np.arctan2(Y,X);m=(np.abs(d-R+4)<4)|(d<R*.20)|((np.abs(((a/(2*np.pi)*8)%1)-.5)>.5-1.9/np.maximum(4,d)/1.57)&(d<R-2));m&=~((a>-1.5)&(a<-.7)&(d>R*.42));t=.50-.16*(X+Y)/R+(ruido(W,W,4,4,seed)-.5)*.4+.14*(np.abs(d-R+4)<1.5);o=tinta(np.clip(t,.05,.97),MAD,.14,m);return contorna(o,'0d090b')
def ceu_de_cinza():
    """fim de tarde abafado: o sol grande e pálido atrás de fitas de cinza"""
    import ceus as CE
    s=CE.firmamento('2c2438 45364a 63485a 865c62 aa7664 cc9268 e4b076 f4cc8c fce4b0',811,1.16,.06);yy,xx=np.mgrid[0:300,0:1024].astype(float);X=xx-336;Y=yy-236;d=np.hypot(X,Y)/36.;B=bay(300,1024);f=fbm(1024,300,170,5,813,3,True);I=np.clip(1-(d-1)/1.7,0,1)**1.7*.62;q=(np.floor((I+(B-.5)*.10)*9)/9)[...,None];q=np.clip(q,0,1);s[...,:3]=(s[...,:3]*(1-q)+pal('ffe6b4')[0]*q).astype(np.uint8);z=d<1;fi=z&(f>.55)&(Y>-16);s[z,:3]=tinta(np.clip(.95-.30*np.clip(Y/34.,-1,1)-.1*d,0,.99),pal('f4c488 f8d49c fce2b4 fff0ce fff8e4'),.5)[z][:,:3];s[fi,:3]=(s[fi,:3]*.42+pal('c08a6c')[0]*.58).astype(np.uint8);return s
def rio_novo(c,topo,baixo,seed,morros,roc,mato,seixo,alto_,pedras=(),quedas=(),longe=(),alt=(8,15),campo=12,fios=.2,crosta=.67):
    """rio_de_lava com as tintas de cada trecho e sem capim obrigatório na margem de lá"""
    rio=Rio(topo,baixo,seed,(3.4,2.6),morros=morros);g=c.grupo()
    for a,x,d,pf in longe:g.poe(a,x,int(rio.yt[int(x)-rio.xa]-12-d),pf)
    lon,y0=beira_longe(rio.W,rio.yt,seed+11,roc,mato,seixo,alt=alt,campo=campo,fios=fios,pedra=True,pontas=0);c.fixo('margem',lon,rio.xa,y0)
    for q in pedras:rio.pedra(*q)
    for q in quedas:rio.queda(*q)
    c.mapas.append(mapa_de_lava(rio,crosta=crosta));c.op('a',len(c.mapas)-1);pedras_do_rio(c,rio,roc[:6],alto_);yb,cr=nossa_margem(c,[rio],seed+31,seixo,falha=.08,lasca=(roc,16,alto_));return rio,yb,cr
def sombra_larga(c,x,dy,meia,ry=9,k=.70):
    """sombra de peça comprida que afina até sumir nas duas pontas, com a beira em pontilhado"""
    T=c.terra;H=T.shape[0];yy,xx=np.mgrid[0:H,0:LARG].astype(float);d=np.abs(xx-MARGEM-x)/meia;e=(yy-BARRA-dy)/ry;b=np.sqrt(np.clip(1-d*d,0,1))*(.75+.5*ruido(LARG,H,26,20,int(x)%97));z=(e>-1.2)&(e<b)&(d<1);q=z&((e<b*.5)|(((xx+yy)%2)==0))&(T[...,3]>0);T[q,:3]=(T[q,:3]*k).astype(np.uint8)
def longe_no_ar(T,cor_,f,alcance=66.):
    """o fundo do chão já pega a cor do ar"""
    h,w=T.shape[:2];y=np.arange(h)[:,None]-BARRA;k=np.clip(1-(y+22)/alcance,0,1)**1.2*f;q=np.clip(np.floor((k+(bay(h,w)-.5)*.045)*18+.5)/18,0,1)[...,None];T[...,:3]=(T[...,:3]*(1-q)+pal(cor_)[0]*q).astype(np.uint8)
def corredor_de_costelas(c,lado,g,pe):
    """passagem do trecho 1 para o 2: a estrada entra entre costelas de gigante, com o braseiro no meio. As mesmas medidas nas duas pontas"""
    X=ponta(lado);E=lambda a:a if lado>0 else vira(a)
    for h,x,s,dy in ((122,2040,5,10),(104,2112,7,9),(84,2168,9,8)):c.poe(E(costelao(h,s,pe(int(h*.6),int(h*.17),s))),X(x),dy)
    q=troca(peca('brazier')[22:],P_FER,.02,.95);x=X(2084);g.poe(q,x,44);c.sombra(q,x,44);c.FG.append([x,44-q.shape[0],.8,'v',50]);c.LZ.append([x,49,46,'#ff9a3a',.36]);f=q[:24];g.poe(f,X(2066),164);c.FG.append([X(2066),164-24,.55,'v',36])
def alto_de_correntes(w,h,seed,p,L):
    """correntes de primeiro plano que atravessam o alto da tela. L=[(x, comprimento, barriga, desnível)]. Repete na largura"""
    o=vazio(w,h)
    for x,l,b,d in L:k,a,M=corrente_gigante(l,b,d,seed+x,p,30,6.6,None,'%02x%02x%02x'%tuple(p[0]));cola(o,k,x-M,a-12,True)
    return o
def lancas(seed,p,n=3,h=44):
    """lanças e estandarte quebrados, fincados tortos"""
    o=vazio(64,h);r=random.Random(seed)
    for i in range(n):
        x=16+i*14+r.randrange(-4,5);a=r.uniform(-.34,.34);l=h*r.uniform(.62,.98);tx,ty=x+math.sin(a)*l,h-math.cos(a)*l;tubo(o,[(x,h+2,1.7),(tx,ty+7,1.4)],p,seed+i,fios=1,casca=.3)
        if i!=1:tubo(o,[(tx,ty+8,3.0),(tx+math.sin(a)*8,max(1,ty),.5)],p[1:],seed+i+5,fios=1,casca=.2)
    return o
def vorgath1():
    import ceus as CE
    from pecas import bloco,deita,gasta
    pd_=lambda w,h,s_:gasta(np.pad(CE.pedestal(w,h,s_,P_GUA),((1,1),(0,0),(0,0))),s_+1,(6,15))[1:]
    def pano(w,h,s_,si,ms):e=np.pad(estandarte(w,h,P_PAN,s_,P_OUR,si,ms),((0,0),(4,4),(0,0)));return np.stack([np.roll(l,int(round(min(1,y/14.)*2.2*math.sin(y/8.+s_))),0) for y,l in enumerate(e)])
    from dungeon import estandarte,indexa,caveira
    c=Palco('vorgath1','a87862','0c0a0f');c.im['*quadros']=QUADROS;c.vaos=[336,1200,1680];AR='c0909a';p=c.poe
    c.camada('ceu',ceu_de_cinza(),.03,-292);c.camada('nuvens',CE.corre_nuvem(1024,110,813,pal('5a4458 785a68 987072 bc8c7c dcae8c f6d6aa'),6,(220,400),(36,66),luz=(.15,.9)),.05,-206,6.0)
    c.camada('longe',troca(fundo_pacote('back layer',96,260),pal('b08a92 bc9698 c8a29c d6b0a2'),0,1),.08,-158);c.camada('serra',troca(fundo_pacote('middle layer',96,270),pal('7c6076 8a6c7e 9a7a86 ac8a8e be9a94'),0,1),.14,-172)
    a,_,_=CE.muralha(1408,150,821,P_POR,[(150,46,44),(206,34,18),(640,54,52),(1090,40,46),(1136,30,14)],[(400,150,1.),(880,150,1.),(1300,96,.9)],.30,((6,9),(11,22)),(9,17),fenda='ffb868');c.camada('muralha',indexa(nevoa(a,AR,.60),28),.26,-128);c.nevoa(.34,-74,64,'f4c8a4',.36,5,813)
    m=vazio(1408,120)
    for x,w,h,s in ((120,420,52,31),(520,360,40,33),(860,460,60,35),(1240,380,46,37)):base(m,nevoa(monte_de_cinza(w,h,s),AR,.26),x,118,True)
    for x,s in ((60,3),(430,5),(700,7),(1010,9),(1300,11)):base(m,nevoa(lancas(s,P_POR[:6],3,50),AR,.30),x,86+s,True,True)
    c.camada('dunas',indexa(m,40),.50,-98)
    T,ped_=estrada_de_cinza(LARG,CHAO+BARRA,841,P_EST,P_CIN,PASSA(1,88,46));c.terra=T;ossos=[troca(recorta(peca('dead_Bones_shadow1_%d'%k)),P_OSS2[1:],0,1) for k in (1,2)]*3+[caveira(P_OSS2[1:6],0)];ossos=[contorna(a,'2a2028')[:int(a.shape[0]*k)] for a,k in zip(ossos,(.9,.8,.66,1,.8,.7,.62))];CE.espalha(c,~ped_,ossos,857,17,(18,166));corte(T,172+BARRA,P_POR[:6],'0c0a0f',846);longe_no_ar(T,'bc949a',.40)
    pegadas_de_fogo(c,[(-40,112),(180,128),(420,104),(640,58),(790,20)],851);pegadas_de_fogo(c,[(1250,120),(1440,140),(1640,112),(1880,90),(2150,98)],853);CE.sombra_da_frente(T,-BARRA,.30)
    SX=pal('3a2622 6a3c2a a45a34 dc8a4c f8c078');MT=P_CIN[:7]
    rio,yb,cr=rio_novo(c,[(-144,-40),(80,-43),(300,-36),(430,-38),(620,-46),(768,-52),(920,-46),(1100,-38),(1290,-42),(1440,-50),(1600,-42),(1680,-36),(1800,-42),(1960,-46),(2192,-42)],[(-144,-8),(60,-4),(240,-7),(430,-5),(620,2),(768,7),(920,2),(1100,-5),(1290,-3),(1440,4),(1600,-2),(1680,-6),(1820,-2),(1980,0),(2192,-5)],8101,[(336,88,-54),(1200,86,-55),(1680,86,-55)],P_POR,MT,SX,P_CIN[3:],
        pedras=((20,-20,8),(210,-16,8),(470,-20,8),(1070,-20,8),(1310,-24,7),(1590,-18,8),(1800,-20,8),(1990,-26,8)),longe=[(nevoa(monte_de_cinza(w,h,s),AR,.12),x,-3,None) for x,w,h,s in ((-40,200,30,41),(470,170,26,43),(1080,190,30,45),(1430,260,38,47),(1900,240,34,49))])
    q,x0,y0=ponte_partida(168,64,10,-54,861);c.fixo('ponte',q,768+x0,y0);CE.luz_na_crista(c,yb,'f8d8b0',.5)
    g=c.grupo();g2=c.grupo();MC=lambda w,h,s:monte_de_cinza(w,h,s);BL=lambda w,h,s,gi=0:contorna(bloco(w,h,s,P_POR[1:],gi),'0d0910')
    # marco: o colosso sem cabeça, que sai do quadro, e a cabeça dele no chão
    sombra_larga(c,92,12,104,9);p(guarda_de_pedra(238,871),92,11);p(MC(210,26,51),86,15,False);p(deita(elmo_caido(62,873),-19),212,15);p(MC(110,17,53),214,18,False);p(BL(26,16,5,8),-26,13);p(lancas(13,MAD[1:],3,50),-78,10);p(MC(90,14,55),-84,14,False)
    # marco: os Portões
    a,v=portao_colossal(768,1201);ys,xs=np.where(a[...,3]>0);y1=HOR+14;gt=a[:y1,xs.min():xs.max()+1];sombra_larga(c,768-206,11,124,8);sombra_larga(c,768+206,11,120,8);fd=folha_de_porta(92,188,21)
    from pecas import tambores
    pt=tambores(em_perspectiva(fd,54,-172,-146,9,-3),29,0,None,None,(7,17));c.fila.append((8,len(c.fila),np.pad(pt,((0,0),(0,0),(0,0))),650+27+MARGEM,False,.6));gr=grade_do_portao(196,120,23);o=vazio(gr.shape[1],gr.shape[0]+196);cola(o,gr,0,0);z=v[HOR-196:HOR-196+gr.shape[0],768+MARGEM-gr.shape[1]//2:768+MARGEM-gr.shape[1]//2+gr.shape[1]];o[:gr.shape[0]][~z]=0;c.fila.append((0,len(c.fila),o,768+MARGEM,False,.6))
    base(c.plano,vazio(2,2),4,4);c.fila.append((14,len(c.fila),gt,int((xs.min()+xs.max()+1)//2),False,.6))
    cai=deita(folha_de_porta(84,150,25),74);cai=np.array(Image.fromarray(cai,'RGBA').resize((cai.shape[1],int(cai.shape[0]*.36)),Image.NEAREST));p(contorna(cai,'0b0709'),874,27);p(BL(34,24,7,-12),716,17);p(BL(22,14,9,9),742,22);p(BL(28,20,11,14),1010,16);p(MC(120,15,57),842,30,False);p(MC(150,18,59),540,17,False);p(MC(140,16,61),1006,18,False)
    for x,f,s in ((528,'',875),(1004,'braco',877)):p(CE.crava(guarda_de_pedra(94,s,falta=f),pd_(68,17,s),3),x,21);p(MC(84,10,s),x-6,23,False)
    for x,s,h,si in ((603,3,96,2),(933,5,84,2)):e=pano(36,h,s,si,P_FER);g.pendura(e,x,-108,[6,e.shape[0],2.8,3,6])
    for x0,x1,y,d,b in ((440,560,-96,84,10),(974,1094,-14,-84,10)):k,A,M=corrente_gigante(x1-x0,b,(d if x0>700 else -d),x0,cinza=P_CIN[4:]);g.pendura(k,(x0+x1)//2,(y+A) if x0>700 else (-12+A),[0,k.shape[0],1.6,3,0])
    # marco: o aríete abandonado
    sombra_larga(c,1432,13,150,9);at,tr,fr=ariete();p(at,1432,9);c.fecha();G1=c.grupo();k_=c.op('b',0,1,0,[['p',1,0,[[c.peca(tr),1432-168,12-190]]]],4,7.);gf=c.grupo();gf.poe(fr,1432,13)
    gm=c.grupo();gm.poe(MC(130,20,63),1354,18);gm.poe(MC(130,20,65),1518,18);gm.poe(MC(120,14,67),1436,20);gm.poe(roda_partida(27,5),1562,13);gm.poe(MC(80,12,69),1562,17)
    # a saída: o guarda de que só restaram as pernas, o estandarte torto e as costelas
    sombra_larga(c,1836,14,70,8);p(CE.crava(guarda_de_pedra(170,881,falta='tronco'),pd_(92,18,879),3),1832,16);p(MC(130,14,71),1826,19,False);p(vira(deita(elmo_caido(50,885),-27)),1922,18);p(MC(120,19,73),1926,22,False);p(BL(20,14,15,6),1884,22);p(lancas(17,MAD[1:],3,56),1990,9);p(MC(90,14,75),1986,14,False)
    ms=vazio(16,124);tubo(ms,[(5,126,2.8),(9,60,2.5),(8,2,2.)],MAD,89,casca=.6);p(ms,1772,12);e=pano(30,70,9,2,MAD);g.pendura(e,1788,-104,[6,e.shape[0],3.2,3,6]);p(MC(50,9,77),1772,15,False)
    c.fecha();corredor_de_costelas(c,1,g2,MC);c.fecha();c.im['plano']=c.plano;c.fixo('chao',c.terra,-MARGEM,-BARRA);c.manchas(-40,210,'ffd8a0',.13,26,45,32,.56,1);c.manchas(4,168,'2a1c26',.24,-36,47,64,.53,0)
    gc=c.grupo();tu=[junco(7+i*2,880+i,pal('2a2228 3e3438 5a4c4e 7c6c6a 9c8c86'),None,6,13) for i in range(4)];crista(c,gc,yb,cr,tu[:3],883,(12,30));ordena(c,gc);c.f.append(c.f.pop(c.f.index(k_)));[c.f.append(c.f.pop(next(i for i,o in enumerate(c.f) if o is q.o))) for q in (gf,gm,g,g2)]
    miudos(c,885,pal('241d24 3a3036 564850 786a6a 988a84'),yb,lambda x:x<2300,n=70,alto=15,alt=(2,9),dens=.46,desvio=2.4);c.op('h',c.FG);c.op('l',c.LZ);bolhas(c)
    ES=pal('08070b 131016 1f1a22 2e2731 443a44');c.camada('rodape',rodape(1700,875,ES,dens=.30,extra=[(lancas(21,ES,3,40),240,6),(troca(monte_de_cinza(260,26,75),ES,0,1),300,8),(lancas(23,ES,2,34),1180,6),(troca(monte_de_cinza(300,24,77),ES,0,1),1120,8),(troca(roda_partida(20,7),ES,0,1),760,14)]),1.2,142,frente=True);c.camada('alto',alto_de_correntes(1408,70,887,pal('08060a 110c14 1c141e 2a1f2c 3c2e3c'),[(90,300,34,-14),(760,380,22,16)]),1.15,topo=True,frente=True)
    c.nevoa(1.05,0,176,'e4ccbc',.16,38,886,frente=True);c.nevoa(1.0,-84,130,'f0c49c',.20,20,889,frente=True);c.op('n',1.05,30,142,'#f4e6d6',.12,48,891,64,.60,0,frente=True);c.solta('folha',72,[('d8ccc4','a89c98'),('b8aca6','8a7e7c'),('f0e4d8','bcb0a8')],-110,152);c.solta('poeira',40,['f0e4d8','b8aca6','fff4e0'],-110,150);c.solta('brasa',14,['ffd35a','ff9a3a','e0501a'],-90,150);c.op('e','bando',23,-98,'#2a1a20',10)
    c.sons=[['lava',60,300,.35],['lava',768,330,.5],['lava',1440,300,.4],['lava',1950,330,.4],['fogo',2084,130,.4],['vento',1024,1400,.6]];return CE.enxuga(c)
def crosta_de_basalto(w,h,seed,p,cis,brasa,fixa=(),acesas=.62):
    """lava que esfriou em placas soltas: cada uma do seu tamanho e na sua altura, com a pele em cordas, e a fresta entre elas ainda acesa. A fresta apaga
       onde fica o pé de quem anda (meio da casa). Devolve o piso, a máscara das placas e a da brasa"""
    r=np.random.RandomState(seed);ach=.50;pts=[];y=-40.
    while y<h+50:
        s=34+44*min(1,max(0,(y-BARRA+10)/180.));x=-s*r.rand()*2
        while x<w+s:pts.append((x+(r.rand()-.5)*s*.55,y+(r.rand()-.5)*s*.26));x+=s*r.uniform(.70,1.75)
        y+=s*ach*.90
    P=np.array(pts);n=len(P)
    for _ in range(2):gy,gx=np.mgrid[-36:h+40:3,-30:w+30:3].astype(float);G=np.stack([gx.ravel(),gy.ravel()/ach],1);_q,i=cKDTree(P/[1,ach]).query(G);k=np.maximum(1,np.bincount(i,minlength=n));tem=np.bincount(i,minlength=n)>0;P[tem,0]=(P[tem,0]+(np.bincount(i,G[:,0],n)/k)[tem])/2;P[tem,1]=(P[tem,1]+(np.bincount(i,G[:,1]*ach,n)/k)[tem])/2
    sobe=5;h2=h+sobe+1;yy,xx=np.mgrid[0:h2,0:w].astype(float);X=xx+(fbm(w,h2,34,18,seed+1,3)-.5)*24+(fbm(w,h2,7,5,seed+2,2)-.5)*5;Y=yy+(fbm(w,h2,34,18,seed+3,3)-.5)*11+(fbm(w,h2,7,5,seed+4,2)-.5)*2.6;d,i=cKDTree(P/[1,ach]).query(np.stack([X.ravel(),(Y/ach).ravel()],1),k=2);d=d.reshape(h2,w,2);i=i.reshape(h2,w,2)[...,0];f=d[...,1]-d[...,0]
    c=88+BARRA+(linha(w,240,seed+6,3)-.5)*40;m=78+(linha(w,150,seed+7,3)-.5)*26
    for x0,x1,ce,me in fixa:x=np.arange(w);u=np.clip(1-np.maximum(x0-x,x-x1)/150,0,1);u=u*u*(3-2*u);c=c*(1-u)+ce*u;m=m*(1-u)+me*u
    Xi=np.clip(P[:,0].astype(int),0,w-1);e=np.abs(P[:,1]-c[Xi])-m[Xi];tem=e+(r.rand(n)-.5)*34<0;al=r.choice((0,1,1,2,2,3),n);ilha_=(r.rand(n)<.13)&tem;al[ilha_]=5;tom=r.rand(n);corda=r.rand(n)<.55;lado_=r.choice((-1,1),n)
    Q=fbm(w,h2,130,54,seed+5,3);q0=np.quantile(Q[BARRA:],1-acesas);cal=np.clip((Q-q0)/(Q.max()-q0),0,1);lf=1.5+3.4*cal*(.5+ruido(w,h2,22,12,seed+8))+.7*ruido(w,h2,6,5,seed+9);man=fbm(w,h2,150,50,seed+10,3)-.5;gr=ruido(w,h2,5,3,seed+11)-.5;fi=fbm(w,h2,18,9,seed+12,2)-.5;o=vazio(w,h);o[...,3]=255;T=np.zeros((h,w),bool);N=len(p)
    for k in range(sobe,-1,-1):
        S=slice(k,k+h);I=i[S];F=f[S];A=al[I];z=(A>=k)&(F>lf[S])&tem[I]&~T;tp=z&(A==k);ld=z&(A>k);dx=X[S]-P[I,0];dy=(Y[S]-P[I,1])/ach;bo=F-lf[S];L=-(dx*.5+dy*.9)/34.;t=.50+(tom[I]-.5)*.20+man[S]*.40+gr[S]*.12+fi[S]*.26+.07*np.clip(L,-1,1)+.12*ilha_[I];t=t+np.where(corda[I],.055*np.sin((dy+.012*dx*dx*lado_[I]+fi[S]*16)/2.5),0)*np.clip(bo/6.,0,1);t=np.where((bo<2.6)&(L>.10),t+.17,t);t=np.where((bo<2.2)&(L<-.10),t-.13,t)
        o[tp,:3]=p[np.clip(t*N,1,N-1).astype(int)][tp];tl=.17+(tom[I]-.5)*.10+gr[S]*.16-.02*(A-k);o[ld,:3]=p[np.clip(tl*N,0,N-1).astype(int)][ld];T|=z
    fora=~tem[i[:h]]&~T;g=terra(w,h,cis,seed+13,1.5);g=np.clip(g,0,len(cis)-1);o[fora,:3]=cis[g][fora]
    fr=~T&~fora;dd=nd.distance_transform_edt(np.pad(fr,1,constant_values=True))[1:-1,1:-1];ca=cal[:h];y_=np.arange(h)[:,None]-BARRA;x_=np.arange(w)[None]-MARGEM;pe=(np.abs(x_%32-16)<9)&(np.abs(y_%32-16)<6)&(y_>0)&(y_<160)
    v=.4+ca*5.4*np.minimum(1,dd/1.8)+(ruido(w,h,8,5,seed+14)-.5)*1.6;v=np.where(ca<=0,0,v);v=np.where(pe,np.minimum(v,.9),v);v=np.where(y_<8,np.minimum(v,2.6),v);b=np.clip(v,0,len(brasa)-1).astype(int);o[fr,:3]=brasa[b][fr]
    qt=fr&(b>=3);di=nd.distance_transform_edt(~qt);gl=np.clip(1-di/8.,0,1)*np.clip(nd.uniform_filter(qt.astype(float),13)*5,0,1);gl=np.floor((gl+(bay(h,w)-.5)*.14)*5)/5;z=(gl>0)&~fr;o[z,:3]=np.clip(o[z,:3]*(1-.30*gl[z][:,None])+pal('ff6a20')[0]*gl[z][:,None]*.42,0,255).astype(np.uint8);return o,T,qt
P_VUL=pal('1a0c12 2c131a 421c22 5a282a 763832 944c3e b0644c')
def rios_do_vulcao(P,n,seed,W,H,per=40):
    """lava que desce pela encosta na direção de quem olha: fio lá em cima, rio largo embaixo. P=[(x,y,meia largura)]; n quadros"""
    from dungeon import curva
    C=curva(P,14);o=vazio(W*n,H);r=np.random.RandomState(seed);A=nd.gaussian_filter(r.rand(per,14),(2.6,.9),mode='wrap');A=(A-A.min())/(A.max()-A.min());K=pal('6a140c 9c2410 cc3e10 ee6818 ff9a30 ffcc58 fff0a4');fy=-1;v=0.
    for x,y,l in C:
        if int(y)==fy or not 0<=y<H:continue
        fy=int(y);v+=.9+1.7*(1-y/H)
        for X in range(int(x-l),int(x+l)+1):
            if not 0<=X<W:continue
            s_=(X-x)/max(1,l)
            for q in range(n):t=.80-.42*s_*s_-.10*(y/H)+(A[int(v-q*per/n)%per,int((s_+1)*6.4)%14]-.5)*.75;o[fy,q*W+X,:3]=K[int(min(6,max(0,t*7)))];o[fy,q*W+X,3]=255
    return o
def vulcao_vivo(seed=5):
    """o vulcão de frente para a tela: cone largo e fundo de sulcos, a boca em brasa com o lábio baixo na frente. Devolve o cone e a linha do lábio"""
    W,H=1000,132;cx=500;x=np.arange(W);D=np.abs(x-cx).astype(float);h0=np.where(D<60,114,114*np.clip(1-(D-60)/(cx-64.),0,1)**1.9);h0=h0+(linha(W,26,seed,3)-.5)*13*np.clip(h0/50.,0,1)+(linha(W,7,seed+1,2)-.5)*4*np.clip(h0/50.,0,1)-17*np.exp(-((x-cx+4)/24.)**2);yy,xx=np.mgrid[0:H,0:W].astype(float);mk=yy>=H-h0;ap=yy-(H-114)+52;an=(xx-cx)/ap;G=np.random.RandomState(seed).rand(5,300);mc=lambda l,k,o:nd.map_coordinates(G,[np.full_like(an,l)+yy*.004,an*k+150+o],order=1,mode='wrap')
    su=mc(.5,8,0)*.45+mc(1.5,19,(ruido(W,H,16,16,seed+2)-.5)*2)*.35+mc(2.5,44,(ruido(W,H,9,12,seed+3)-.5)*3)*.20;t=.44-.16*np.tanh(an*.8)+(su-.5)*1.15+(fbm(W,H,70,30,seed+4,3)-.5)*.34-.12*yy/H;o=tinta(np.clip(t,.03,.97),P_VUL,.12,mk)
    b=((xx-cx+3)/58.)**2+((yy-(H-106))/15.)**2;z=mk&(b<1.25)&(yy<H-88);k=np.clip(1.25-b,0,1);o[z,:3]=np.clip(o[z,:3]*(1-.6*k[z][:,None])+pal('ff8a30')[0]*k[z][:,None]*.75,0,255).astype(np.uint8);ch=np.clip(1-np.abs(an-.02)/1.0,0,1)*np.clip(1-(yy-(H-110))/110.,.15,1)*.34;ch=np.floor((ch+(bay(H,W)-.5)*.08)*8)/8;z=mk&(ch>0);o[z,:3]=np.clip(o[z,:3]+pal('e84c14')[0]*ch[z][:,None]*.8,0,255).astype(np.uint8);return o,H-97
def jorro(W,H,n,seed):
    """a boca do vulcão cuspindo: coluna curta que pulsa e pingos que sobem e caem em arco. n quadros que se repetem"""
    o=vazio(W*n,H);r=random.Random(seed);K=pal('8c1c0c c83a10 f0701c ffa838 ffdc70 fff6bc');L=[(r.random(),r.uniform(-1,1)*W*.42,r.uniform(.42,.98)*H,r.choice((1,2,2,3))) for _ in range(54)];yy,xx=np.mgrid[0:H,0:W].astype(float)
    for q in range(n):
        f=o[:,q*W:(q+1)*W];p_=.5+.5*math.sin(q/n*6.283);al=H*(.34+.16*p_);u=(H-yy)/al;m=(u<1)&(np.abs(xx-W/2+2*np.sin(yy*.22-q/n*6.283))<(9+3*p_)*(1-u**2)*(.75+.5*ruido(W,H*2,5,9,seed)[(yy+q*H//n).astype(int)%H,xx.astype(int)]));f[m]=tinta(np.clip(.95-.62*u-.03*np.abs(xx-W/2),.05,.99),K,.3)[m]
        for a,vx,vy,g in L:
            t=(a+q/n)%1;X=int(W/2+vx*t);Y=int(H-4-vy*4*t*(1-t)*(1 if t<.5 else 1));c_=K[max(0,min(5,int(5.6-t*4.6)))]
            if 1<X<W-4 and 0<=Y<H-2 and t<.97:f[Y:Y+g,X:X+g,:3]=c_;f[Y:Y+g,X:X+g,3]=255
    return o
def pluma(W,H,seed):
    """a coluna de fumaça do vulcão: gomos que crescem e escurecem para cima, acesos por baixo"""
    o=vazio(W,H);r=random.Random(seed);n=17;P=pal('241016 361820 50222a 742e2c a2442c d86a34 f8a454')
    for k in range(n):
        u=1-k/(n-1.);y=H-8-u*(H-30);l=54+190*u**1.1;h=int(30+44*u**.8);a=cumulo(int(l),h,seed+k*3,P,luz=(-.1,.95),n=int(l/6),chato=.95,teto=.9);a=nevoa(a,'2c141c',min(.80,.10+.86*u**.7));base(o,a,W*.46+u*70+r.uniform(-1,1)*(10+34*u),y+h/2)
    return o
def ossada_colossal(f,seed):
    """o esqueleto do pacote refeito no tamanho de um morro, sem engordar o pixel, aceso por baixo pela lava. Só a parte de cima serve: o resto fica na rocha"""
    from dungeon import amplia
    a=recorta(arq('GandalfHardcore The Damned Enemies and NPCs/Memento Mori Skeleton.png')[0:96,0:128]);o=amplia(a,f,P_OSS2,seed,.15,.16,.6);return o
def mao_de_osso(seed,p=None):
    """a mão do gigante largada na beira do caminho: os ossos do braço saem da rocha, os nós dos dedos em cima e as pontas no chão"""
    p=P_OSS2 if p is None else p;W,H=136,68;o=vazio(W,H)
    def osso(a,b,c,g,s_):x=lambda k:(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k);tubo(o,[(*a,c),(*x(.22),g),(*x(.78),g),(*b,c)],p,s_,casca=.35,fios=2)
    osso((135,12),(96,17),7.6,6.0,seed);osso((135,26),(98,30),6.8,5.2,seed+1)
    for k,(x,y) in enumerate(((92,15),(90,24),(93,32),(84,20),(84,29))):tubo(o,[(x,y,5.8),(x-1,y+1,5.8)],p,seed+2+k,casca=.3)
    D=(((80,16),(60,7),(42,9),(29,16),(20,24)),((78,21),(53,13),(33,17),(18,27),(8,36)),((79,26),(56,23),(38,30),(24,41),(15,50)),((82,31),(64,33),(50,42),(39,52),(31,60)),((90,35),(82,47),(70,56),(58,62)))
    for k,P in enumerate(D):
        for q,(a,b) in enumerate(zip(P,P[1:])):osso(a,b,(6.2,5.8,5.0,4.0)[q],(4.8,4.2,3.5,2.3)[q],seed+9+k*5+q)
    return recorta(o)
def pe_aceso(a,seed,l,alto=8):
    """a rocha entra na lava em linha torta, com o pé em brasa; no vão da queda (largura l) fica como está"""
    H,W=a.shape[:2];X=np.abs(np.arange(W)-W/2);n=(alto*linha(W,17,seed,3,g=.6)+10*np.clip((X/(W/2)-.62)/.38,0,1)**1.4).round().astype(int);n[X<l/2+3]=0;yy=np.arange(H)[:,None];o=a.copy();o[yy>=H-n[None]]=0;m=o[...,3]>0;d=(H-n[None])-1-yy
    for k,c_ in ((0,'fcc060'),(1,'f07a24'),(2,'b83a14'),(3,'6e2010')):z=m&(d==k)&(X>=l/2+2)[None];o[z,:3]=pal(c_)[0]
    return o
def macico_da_queda(w,h,seed,boca,p,mus):
    """dois maciços que saem do quadro com a lava no meio: cada um sobe em ombros próprios e desce até a lava em rampa de pedra solta"""
    cx,l,yl=boca
    def f_(u):
        x=u*w;d=abs(x-cx)-l/2;ld=-1 if x<cx else 1;e=min(1,max(0,d)/((cx if ld<0 else w-cx)-l/2.));return (h-yl)/h if d<0 else (1. if ld<0 else .97)*(1-e**1.7)*(.86+.14*math.cos(e*13+ld))*(1-.24*max(0,1-d/12.))
    m=quebra(silhueta(w,h,f_,seed,9,30),seed+3,4,14);return rocha(m,seed,p,25,.86,musgo=mus,volume=.8,desce=.35)
def beiral(w,h,seed,p,L,brasa_='7a2412'):
    """rocha de primeiro plano que desce do alto da tela em dentes, escura, com um fio de brasa na ponta. L=[(x, meia largura, quanto desce)]. Repete na largura"""
    x=np.arange(w*2);y=np.zeros(w*2)-6.
    for x0,l,d in L:
        for k in (0,w):u=np.clip(1-np.abs(x-x0-k)/l,0,1);y=np.maximum(y,d*u**.8*(.62+.6*np.tile(linha(w,22,seed+3,3,True,.6),2))-5*(u<=0))
    m=np.arange(h)[:,None]<y;a=rocha(m,seed,p,17,.8,volume=.5,desce=-.2,contorno=False);b=m&~np.roll(m,-1,0)&(np.tile(ruido(w,h,20,9,seed+5,True),(1,2))>.5);a[b,:3]=pal(brasa_)[0];o=a[:,:w].copy();cola(o,a[:,w:],0,0,atras=True);return o
P_RO2=pal('0e090e 1a1218 281b23 3a2831 503840 6c4e50 8e6a62 b48c7a')
def vorgath2():
    import ceus as CE
    from dungeon import indexa
    c=Palco('vorgath2','7a1e12','0b080b');c.im['*quadros']=QUADROS;c.vaos=[336,1072,1712];AR='8e2e1a';p=c.poe;REP=1408;XV=368
    c.camada('ceu',CE.firmamento('16080f 2a0e16 45141c 6a1c1e 942c1e be441e e06a26 f4963e fcc468',823,1.18,.05),.03,-292);c.camada('fumo',CE.corre_nuvem(1024,96,825,pal('2c1016 481a1e 6c2620 983c20 c85e28'),5,(260,420),(34,60),luz=(.0,.95)),.05,-214,7.0);c.camada('longe',troca(fundo_pacote('back layer',96,260),pal('8a3020 9c3a22 b04a26 c45c2c'),0,1),.08,-164)
    # marco: o vulcão, de frente, com a coluna de fumaça, o jorro e os rios que descem
    o=vazio(REP,250);pl=pluma(400,232,831);cola(o,pl,XV-int(400*.46),0,True);c.camada('pluma',indexa(nevoa(o,AR,.10),40),.16,-250-46,0,1,0,2);v,yl=vulcao_vivo(5);o=vazio(REP,132);cola(o,nevoa(v,AR,.06),XV-500,0,True);c.camada('vulcao',indexa(o,60),.16,-106)
    Y0=-106;f1=rios_do_vulcao([(98,1,5),(92,18,6),(102,38,8),(88,60,12),(104,84,17),(92,104,24)],8,841,200,102);f2=rios_do_vulcao([(20,0,2.2),(34,18,3),(40,40,4),(64,62,6),(78,86,10)],8,843,110,84);f3=rios_do_vulcao([(88,0,2),(74,20,2.6),(66,42,4),(40,64,6),(26,84,9)],8,845,110,82);J=jorro(170,84,10,847);H_=lambda a:nevoa(a,'e8602a',.12)
    c.quadros([(H_(J),10,XV-3,Y0+yl+3,10),(H_(f1),8,XV-1,Y0+yl+102,7),(H_(f2),8,XV+84,Y0+yl+104,6,3),(H_(f3),8,XV-96,Y0+yl+106,6,5)],.16,REP);c.op('v',[[XV+4,Y0+yl-26,150,46,'#4a1c1c',9,12,13],[XV-10,Y0+yl-18,120,34,'#7a2c20',8,15,9]],.16,REP);c.op('n',.20,-120,110,'#e0521c',.24,4,833,64,.46,1)
    m=vazio(REP,140)
    for x,w,h,sd in ((40,190,88,1),(610,170,74,2),(860,230,104,3),(1230,150,66,4)):base(m,nevoa(agulha(w,h,sd*13+4,P_RO2),'7a2416',.40),x,136,True)
    c.camada('picos',indexa(m,24),.46,-160);c.nevoa(.6,-60,50,'e86a2c',.24,-5,823)
    T,pla,br=crosta_de_basalto(LARG,CHAO+BARRA,941,P_PLA,P_CIS,P_LAVA,PASSA(-1,88,58)+PASSA(1,88,58));c.terra=T;corte(T,172+BARRA,P_RO2[:6],'0b080b',946);longe_no_ar(T,'7a3a34',.30);CE.sombra_da_frente(T,-BARRA,.26)
    SX=pal('2a1014 5a1e18 9a3a1c dc6a28 f8a850');MT=pal('140c10 22151a 322026 453036 5a4246 725658 8a6c6a');CR=pal('3a1418 5e1e1e 86302a b04c36 d8784a')
    # marco: a queda larga, entre dois paredões que saem do quadro
    pen=macico_da_queda(330,262,8231,(165,66,34),P_RO2,CR);H,W=pen.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(float);k=np.clip(1-np.abs(np.abs(xx-165)-42)/40.,0,1)*(yy>30)*(.55+.45*yy/H);q_=np.clip(np.floor((k+(bay(H,W)-.5)*.24)*5)/5,0,1)[...,None];z=pen[...,3]>0;pen[z,:3]=np.clip(pen[...,:3]*(1+.4*q_)+np.array([120,38,6])*q_,0,255).astype(np.uint8)[z]
    ag=lambda w,h,sd:nevoa(pico(w,h,sd,P_RO2,3,CR),'5a1e18',.20);XQ=872
    rio,yb,cr=rio_novo(c,[(-144,-42),(60,-40),(250,-36),(430,-40),(560,-46),(700,-52),(872,-50),(990,-40),(1072,-36),(1180,-42),(1392,-48),(1600,-42),(1712,-36),(1830,-43),(2192,-44)],[(-144,-6),(60,-3),(240,-7),(430,-4),(560,6),(700,11),(872,9),(985,-4),(1072,-6),(1180,-3),(1392,2),(1600,-3),(1712,-6),(1840,-2),(2192,-6)],8201,[(336,88,-54),(1072,84,-55),(1712,86,-56)],P_RO2,MT,SX,CR,
        pedras=((-40,-20,8),(120,-16,9),(470,-20,9),(540,-10,7),(610,-28,8),(676,-8,11),(742,-26,7),(1190,-18,8),(1640,-20,7),(1850,-18,8),(1960,-26,7)),quedas=((XQ,72,-38),),longe=[(ag(90,52,51),-60,2,None),(ag(80,44,52),196,2,None),(ag(100,40,53),470,2,None),(ag(90,50,55),1230,2,None),(ag(100,50,57),1560,2,None),(ag(100,56,59),1930,2,None)],alt=(9,17),fios=.05)
    y=int(rio.yt[XQ-rio.xa])+13;pen=pe_aceso(pen,8,66);c.fixo('queda',pen,XQ-165,y-H);lb=y-H+labio(pen,165,16);q=queda(68,-26-lb,8233,P_LV,8,topo=6,larga=1.10,fios=(3.0,34),veloz=1,espuma=1.0);c.quadros([(q,8,XQ,-20,11)])
    for w,h,sd,dx,dy in ((44,30,5,-62,-15),(34,22,9,54,-13)):il=contorna(rocha(silhueta(w,h,lambda u:math.sin(math.pi*u)**.6*.94,sd,3,9),sd+2,P_RO2,12,.9,volume=.8,desce=.4),'0e090e');c.fixo('ilha%d'%sd,tingida(il,'f06a24',.40,4,h),XQ+dx-w//2,dy-h)
    c.op('v',[[XQ-30,-40,70,14,'#6a2418',6,11,6],[XQ+34,-42,76,15,'#7a2c1c',6,13,6]]);CE.luz_na_crista(c,yb,'ff8a3a',.50);g=c.grupo();g2=c.grupo();RC=lambda w,h,s:contorna(rocha(silhueta(w,h,lambda u:(.52+.42*math.sin(math.pi*u*2.3+s)**2)*math.sin(math.pi*min(1,max(0,u)))**.45,s,4,12),s,P_RO2,16,.8,musgo=CR,volume=.7,desce=.45),'0e090e');BR=lambda a,f=.30:tingida(a,'f0641e',f,a.shape[0]*.35,a.shape[0])
    # a espada de um guarda, cravada na rocha
    sombra_larga(c,150,12,70,8);p(RC(150,34,61),150,10);p(espada_fincada(124,891,P_FER,12),156,8,False);p(RC(110,26,63),142,14);p(RC(60,18,65),222,12);p(pico(110,84,31,P_RO2,4,CR),-88,8)
    # marco: o gigante preso na rocha, com a mão na beira do caminho
    XG=1470;sombra_larga(c,XG,14,176,10);ro=rocha(silhueta(344,214,lambda u:(.54+.40*math.sin(math.pi*(u*.9+.12))**2+.10*math.sin(u*17)+.09*math.sin(u*41+2))*min(1,math.sin(math.pi*min(1,max(0,u)))**.62*.98),71,11,44),73,P_RO2,27,.8,musgo=CR,volume=.75,desce=.35);os_=ossada_colossal(2.5,5);p(BR(ro,.34),XG-4,9);sm=vazio(os_.shape[1]+20,136);cola(sm,os_,8,4);fm=nd.binary_dilation(sm[...,3]>0,iterations=5);sb=vazio(sm.shape[1],136);sb[fm]=(*P_RO2[0],255);p(sb,XG+6,14,False);p(tingida(sm,'f0641e',.34,40,130),XG,14,False)
    for w,h,s,x,d in ((150,34,75,XG-96,17),(170,38,77,XG+66,18),(100,26,79,XG-10,19),(80,22,81,XG+150,16)):p(BR(RC(w,h,s),.22),x,d,False)
    p(BR(RC(110,34,83),.2),1346,14);p(mao_de_osso(85),1292,27);c.LZ+=[[XG-101,-66,14,'#ff7a2a'],[XG-78,-62,13,'#ff7a2a']]
    # rochas e colunas que anunciam o trono
    p(RC(120,34,87),470,9);p(BR(pico(96,66,33,P_RO2,3,CR)),1204,8);p(BR(basalto(104,92,85,P_RO2),.36),1876,8);p(BR(basalto(70,56,87,P_RO2),.36),1946,10);p(RC(90,24,89),1812,12)
    c.fecha();corredor_de_costelas(c,-1,g2,RC);c.fecha();passagem3(c,1,g2);c.fecha();c.im['plano']=c.plano;c.fixo('chao',c.terra,-MARGEM,-BARRA);l_,n_=nd.label(nd.binary_dilation(br,iterations=6));ce=nd.center_of_mass(br,l_,range(1,n_+1));r=random.Random(5);r.shuffle(ce);c.LZ+=[[int(x)-MARGEM,int(y)-BARRA,30,'#ff5a18',.5] for y,x in ce if y-BARRA<168][:44]
    c.manchas(-40,212,'ff5a1c',.12,11,871,64,.56,1);c.manchas(4,168,'140810',.22,-18,873,64,.55,0);gc=c.grupo();tu=[junco(7+i*2,980+i,pal('1a0e12 2e181c 4a2626 6e3a32 9a5a44'),None,6,13) for i in range(4)];crista(c,gc,yb,cr,tu[:3],983,(16,38));ordena(c,gc,g,g2)
    c.LZ+=[[XQ,-60,96,'#e0500c'],[XQ,0,110,'#d0480c',.35],[XG-60,-8,90,'#c8400c',.5]];c.op('h',c.FG);c.op('l',c.LZ);bolhas(c)
    ES=pal('070508 100b0e 1c1318 2c1e22 402c2c');pd=lambda w,h,s:troca(rocha(silhueta(w,h,lambda u:math.sin(math.pi*u)**.5*(.7+.3*math.sin(u*9+s)),s,4,12),s,P_RO2,16,.8,volume=.6),ES,0,1);c.camada('rodape',rodape(1700,975,ES,dens=.10,extra=[(pd(230,30,3),240,6),(pd(120,40,5),330,10),(pd(300,26,7),980,6),(pd(110,36,9),1080,10),(pd(160,28,11),1500,8)]),1.2,142,frente=True);c.camada('alto',beiral(1408,64,977,ES,[(150,86,30),(640,54,17),(1060,110,34)]),1.15,topo=True,frente=True)
    c.nevoa(1.05,6,172,'b8542c',.12,15,888,frente=True);c.nevoa(1.0,-84,130,'e0682c',.20,10,889,frente=True);c.solta('brasa',76,['ffe28a','ff9a3a','e0501a'],-110,150);c.solta('poeira',26,['8a6a60','5a3a34','b08a7a'],-110,150);c.op('e','bando',23,-98,'#12060a',10);c.op('e','pedra',9,-120,['#1a1218','#6c4e50','#ffd342','#ff9718'],600,90,-24)
    c.sons=[['lavaqueda',XQ,330,.9],['lava',60,330,.45],['lava',620,300,.6],['lava',1180,240,.4],['lava',1470,300,.5],['lava',1960,330,.5],['fogo',-37,130,.4],['fogo',2086,130,.4],['vento',1024,1400,.3]];return CE.enxuga(c)
QUADROS=quadros_do_rio(2,RIO2)
if __name__=='__main__': roda_vivo('vorgath',[vorgath1,vorgath2,vorgath3],'Arte dos três trechos de Vorgath: rocha, lava, portão, estátuas, máquina de cerco e pisos desenhados aqui; o trono é o do Hades antigo; as montanhas do horizonte, o gigante de osso, os espinhos e a árvore saem do pacote GandalfHardcore Hell, modificados (uso e modificação liberados no jogo; o pacote original não é redistribuído).')
