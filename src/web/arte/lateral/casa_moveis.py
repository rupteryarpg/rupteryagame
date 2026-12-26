# Móveis e troféus da casa do jogador, por cima das cenas `casa` e `casa2` (casa.py).  python3 casa_moveis.py [folha.png]  grava lateral-arte-moveis.js
# Quatro lugares (tapete, luminaria, mesa, janela) em quatro regiões (bosque, cnossos, nerethis, vorgath) e um troféu por chefe de sala, em três
# pontos da parede. Cada peça sai banhada pela luz da sala, no lugar dela: 1 px da arte = 1 px do jogo, a régua é o herói (40 px).
# O troféu é recortado do próprio desenho do chefe (sprites-packs.js), sem redesenhar.
import sys,os,json
from casa import *
COURO=pal('1c120c 33200f 523516 745022 966c34 b88c4c d8b070');TERRA=pal('2c120c 4e1f12 7a321a a84a26 cc6c3a e49a5c');CREME=pal('4a3c34 7a6650 a89274 d0bc98 ece0c0 fbf6e0');EGEU=pal('0e1c34 17305a 234a84 3a6cae 6a9ccc a8cce4')
MARM=pal('3a3844 5c5a68 848292 aeacb8 d4d2d8 f2f0ee');BRONZE=pal('2c1c10 523414 84581e b8842e e0b44e f8e08c');ESTIGE=pal('0b1a28 12384a 1d5468 2f7a8c 54a6b2 93d2d2 d3f2e6');OSSON=pal('2a2a34 4c4a50 7a746e a89e88 d0c6a8 f0e8cc');SEDA=pal('141030 221c4c 363070 524a98 7a72c0 aca6e0')
BREUV=pal('0c080a 1b1317 2e1f22 453033 5e4446 7c5e5c');CROSTA=pal('17090c 2b0e12 45121a 6e1b1c 9a2420 c43c22 e8702a');LAVA=pal('4a0a0a 8a1a09 c8400a f57a18 ffb83a ffe88a fff6c4');PRATA=pal('2a2c38 4a4e60 747a8e a2a8b8 ced4dc f4f6f8')
CONT='0c070a'
def G(w,h):yy,xx=np.mgrid[0:h,0:w].astype(float);return xx,yy
def poe(o,m,t,p,pt=.12):o[m]=tinta(np.clip(np.broadcast_to(np.asarray(t,float),m.shape),.03,.98),p,pt)[m]
def gr(w,h,s,a=5,k=.3):return (fbm(w,h,a*2,a,s,3)-.5)*k
def bola(o,cx,cy,rx,ry,p,seed,luz=(-.5,-.6),base_=.52,forca=.42):
    """volume redondo com luz de cima à esquerda"""
    h,w=o.shape[:2];x,y=G(w,h);X=(x-cx)/rx;Y=(y-cy)/ry;m=X*X+Y*Y<=1;poe(o,m,base_+forca*(X*luz[0]+Y*luz[1])+gr(w,h,seed,3,.2),p);return m
def torno(o,cx,y0,perfil,p,seed,claro=0.):
    """peça torneada (vaso, pé, cálice): meia largura por linha, luz da esquerda"""
    h,w=o.shape[:2];x,y=G(w,h);n=gr(w,h,seed,3,.22)
    for i,r in enumerate(perfil):
        z=(y==y0+i)&(np.abs(x-cx)<=r);poe(o,z,.60+claro-.36*(x-cx)/max(1.,r)-.10*(i/len(perfil))+n,p,.1)
# ---------- tapetes: pintados no chão, na perspectiva dele ----------
TX,TY,TRX,TRY=256,104,92,27  # meio e meias medidas, em px do chão
def _tapete(reg):
    def tap(o,x,y,s):
        H=o.shape[0];u=(x-TX)/s*(.5*(np.abs((y+400)/400.).max())/.72)*.92;v=(y-TY)*1.9;R_=np.hypot(u/TRX,v/(TRY*1.9));an=np.arctan2(v/(TRY*1.9),u/TRX);n=(fbm(W,H,14,6,1201,3)-.5);fio=(ruido(W,H,2,5,1203)-.5)*.16
        au,av=np.abs(u),np.abs(v);TV=TRY*1.9
        if reg=='bosque':   # couro de lagarto inteiro: patas, espinhaço de escamas e a barra costurada
            F=np.zeros_like(u)      # corpo, pescoço, quatro patas e o rabo, somados como massa: o contorno sai macio
            for a,b_,ra,rb,g in ((0,0,50,27,0),(-58,0,20,15,0),(-76,0,15,9,0),(-44,-31,17,10,.75),(-46,33,17,10,-.75),(42,-32,17,10,-.75),(44,32,17,10,.75),(62,0,26,9,0),(86,3,20,5,.12)):
                U,V=u-a,v-b_;F+=np.exp(-((U*math.cos(g)+V*math.sin(g))/ra)**2*1.1-((-U*math.sin(g)+V*math.cos(g))/rb)**2*1.1)
            F+=(ruido(W,H,9,5,1207)-.5)*.10;m=F>.40;q=F;b=m&(F<.52)
            # escama de telha: fileiras desencontradas, luz em cima e sombra na emenda; verde de lagarto por tudo, mais escuro no lombo, e só a beira é couro cru
            fil=np.floor(v/5.2);su=((u+(fil%2)*3.4)/6.8)%1;sv=(v/5.2)%1;esc=-.20*(sv>.78)-.16*(np.abs(su-.5)>.42)+.12*(sv<.25)*(np.abs(su-.5)<.3)+.10*(ruido(W,H,3,3,1209)-.5)
            d=np.exp(-(v/20)**2)*np.clip(1.25-np.abs(u-4)/84,0,1);t=.66+n*.5+esc-.26*d-.10*np.clip((.62-F)/.2,0,1);poe(o,m,t,VERDE)
            fa=m&(d>.30)&(np.sin(u*.21+.6*np.sin(v*.12))>.55);o[fa]=tinta(np.clip(.22+n*.4+esc*.7,.03,.9),VERDE,.1)[fa]            # listras escuras atravessadas
            fa=(u/7.5)%1;z=m&(u>-48)&(u<104)&(np.abs(v)<4.4*fa*np.clip((112-u)/90,.35,1)+.6);o[z]=tinta(np.clip(.46+.40*fa-.10*(v>0)+n*.3,.05,.95),pal('1c2414 34401c 5a6428 8a8c44 b8b070 dcd4a0'),.1)[z]            # espinhaço em pontas que afinam até o rabo
            for b_ in(-8,8):z=np.hypot(u+70,(v-b_))<3.6;o[z,:3]=OURO[4];z=np.hypot((u+70)*2.2,(v-b_))<3.2;o[z,:3]=COURO[0]
            for b_ in(-2.5,2.5):z=np.hypot(u+88,(v-b_)*1.1)<1.5;o[z,:3]=COURO[0]
            b=m&(F<.50);poe(o,b,.62+n*.4+fio,COURO);z=m&(F>=.50)&(F<.54)&(np.sin(an*64)>-.2);o[z,:3]=COURO[1]
            for a,b_ in ((-53,-41),(-55,43),(51,-42),(53,42)):  # três garras de osso em leque na ponta de cada pata
                g=math.atan2(np.sign(b_)*.8,np.sign(a)*.6)
                for k in(-.62,0,.62):
                    c_,s_=math.cos(g+k),math.sin(g+k);p=(u-a)*c_+(v-b_)*s_;l=np.abs(-(u-a)*s_+(v-b_)*c_);z=(p>4)&(p<13)&(l<2.9*(1-(p-4)/11));o[z]=np.append(OSSON[4],255);z&=(-(u-a)*s_+(v-b_)*c_)>.6;o[z,:3]=OSSON[2];m=m|z|((p>4)&(p<13)&(l<2.9*(1-(p-4)/11)))
        elif reg=='cnossos':  # tapete de lã com a grega em volta e o disco de penas no meio
            m=(au<TRX*.97)&(av<TV*.93);t=.62+n*.24+fio;poe(o,m,t-.05,TERRA);e=np.minimum(TRX*.97-au,(TV*.93-av));z=m&(e<4);o[z]=tinta(np.clip(.74+n*.3+fio,.1,.95),CREME,.1)[z];z=m&(e>=4)&(e<16);o[z]=tinta(np.clip(.52+n*.3+fio,.1,.95),EGEU,.1)[z]
            k=np.where(TRX*.97-au<TV*.93-av,v,u);g=(k%12);f=(e-5.2)/9.6;linhas_=((f<.16)|((g<2)&(f<1.))|((f>.84)&(g<9))|((g>7)&(g<9)&(f>.42))|((f>.42)&(f<.58)&(g>4)&(g<9)));z=m&(e>=5.2)&(e<14.8)&linhas_;o[z]=tinta(np.clip(.80+n*.3+fio,.1,.97),CREME,.1)[z]
            r=np.hypot(u,v)/26.;z=m&(r<1);o[z]=tinta(np.clip(.56+n*.3+fio,.1,.95),EGEU,.1)[z];z=m&(r<.92)&(r>.30)&(np.cos(an*0+np.arctan2(v,u)*12)>-.1-r*.4);o[z]=tinta(np.clip(.92-.35*r+fio,.1,.97),CREME,.1)[z];z=m&(r<.30);o[z]=tinta(np.clip(.8+fio,.1,.97),OURO,.1)[z];z=m&(np.abs(r-.96)<.05);o[z,:3]=OURO[3]
            z=m&(np.abs(u)>40)&(np.abs(np.abs(u)-52)+av*.6<9);o[z]=tinta(np.clip(.8+fio,.1,.97),CREME,.1)[z]
        elif reg=='nerethis':  # seda da penumbra: oval azul da noite, ondas do Estige e a lua de osso
            q=.97+.018*np.sin(an*26);m=R_<q;t=.52+n*.3+fio+.12*np.sin(u*.10+v*.07+3*np.sin(v*.05));poe(o,m,t,SEDA);on=np.sin(R_*34+2.2*np.sin(an*5));z=m&(R_>.60)&(on>.55);o[z]=tinta(np.clip(.60+n*.4+fio,.1,.95),ESTIGE,.1)[z]
            z=m&(R_>q-.10);o[z]=tinta(np.clip(.70+n*.4+fio+.2*(np.sin(an*52)>0),.1,.95),PRATA,.1)[z];z=m&(np.abs(R_-.56)<.022);o[z]=tinta(np.clip(.8+fio,.1,.95),PRATA,.1)[z]
            r=np.hypot(u,v)/22.;z=m&(r<1)&(np.hypot(u-9,v+3)/19.>1);o[z]=tinta(np.clip(.85+n*.4+fio,.1,.97),OSSON,.1)[z]
            for a in range(8):
                X,Y=40*math.cos(a*.785+.4),30*math.sin(a*.785+.4);z=m&(np.abs(u-X)+np.abs(v-Y)<3.4);o[z,:3]=ESTIGE[6]
        else:   # escamas de dragão pretas em fileira, beira rasgada, barra de brasa e o olho de fogo no meio
            q=np.where(True,1.,1.);bx=TRX*(.97+.035*np.sin(v*.45)*np.sin(v*.21+1));m=(au<bx)&(av<TV*.95+2.2*np.sin(u*.33))
            L_=np.floor(v/8.);uu=(u+(L_%2)*6)/12.;f=np.abs(uu-np.floor(uu)-.5)*2;g=(v/8.)-L_;es=g-(.55+.42*np.sqrt(np.clip(1-f*f,0,1)));t=.62-.42*g+n*.3+fio*.6-.30*(np.abs(es)<.10);poe(o,m,t,BREUV)
            z=m&(np.abs(g-.12)<.13)&(f<.5);o[z]=tinta(np.clip(.72+n*.4,.1,.95),CROSTA,.1)[z];e=np.minimum(bx-au,TV*.95-av);z=m&(e<9);o[z]=tinta(np.clip(.60+n*.4+fio,.1,.95),CROSTA,.1)[z];z=m&(np.abs(e-9.5)<1.3);o[z]=tinta(np.clip(.7+fio,.1,.95),OURO,.1)[z]
            r=np.abs(v)/(17*np.clip(1-(u/34)**2,0,1)+.01);z=m&(np.abs(u)<33)&(r<1);o[z]=tinta(np.clip(1-.72*np.hypot(u/33,v/17)+n*.3,.05,.98),LAVA,.1)[z];z=m&(np.abs(u)<3.4*np.sqrt(np.clip(1-(v/15)**2,0,1)));o[z,:3]=BREUV[0];z=m&(np.abs(u)<36)&(np.abs(r-1.08)<.13);o[z,:3]=OURO[3]
        # espessura: uma linha escura embaixo e a sombra no assoalho
        e=m&~nd.binary_erosion(m,iterations=1);o[e,:3]=(o[e,:3]*.55).astype(np.uint8);b=np.zeros_like(m);b[2:]=m[:-2];z=b&~m;o[z,:3]=pal(CONT)[0];o[z,3]=255
    return tap
def tapete(reg,L):
    H=PORAO+BARRA;x,y=grade(H,-BARRA);o=vazio(W,H);_tapete(reg)(o,x,y,(y+400)/400.);a=indexa(ilumina(o,L),40);ys,xs=np.where(a[...,3]>0);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;return a[y0:y1,x0:x1],int(x0-M),int(y0-BARRA)
# ---------- luminárias de pé: 26 de largura, altura de quem levanta o braço; devolvem a peça, a chama (n quadros) e a luz ----------
def chama_(w,h,seed,p=None,n=8,forte=1.):
    a=fogo(w,h,n,seed,((-.40,.50,.42,1),(.05,1.0,.60,2),(.45,.62,.40,1)),forte)
    if p is not None:
        m=a[...,3]>0;l=luma(a);a[m,:3]=p[np.clip((l/256.*len(p)).astype(int),0,len(p)-1)[m]]
    return a
def luminaria(reg):
    w,h=38,74;o=vazio(w,h);x,y=G(w,h);cx=19
    if reg=='bosque':   # galho torto com um pote de vaga-lumes pendurado
        T=lambda L,s:tubo(o,curva(L),pal('1a110c 33221a 503626 6e4e36 8e6a4a b08c66'),s,casca=.5)
        for q in ((6,73,1.6),(33,72,1.6),(14,74,1.8)):T([q,((q[0]+cx)/2,68,2.2),(cx,60,2.8)],1301+q[0])
        T([(cx,64,3.2),(cx-2,46,2.7),(cx+1,28,2.4),(cx-1,14,2.0),(cx+5,6,1.7),(cx+12,9,1.2)],1311);T([(cx+1,28,1.6),(cx-7,20,1.3),(cx-10,13,.9)],1313)
        for a,b,s in ((cx-10,12,3),(cx-7,18,2.6),(cx+3,5,3),(cx-2,40,2.4),(cx+2,57,2.6)):bola(o,a,b,s,s*.8,VERDE,1317+a,base_=.66)
        o[10:15,cx+11,:3]=COURO[4];o[10:15,cx+11,3]=255;o=contorna(o,CONT);j=vazio(w+2,h+2);torno(j,cx+12,16,(2,3,3,5,6,6,6,6,6,6,6,5,4),pal('1a2a1c 2c4a2a 4e7a34 86b040 c4e060 f0ffa0'),1319,.12)
        for q in ((-3,20),(2,23),(0,26),(3,19),(-2,25)):j[q[1],cx+12+q[0],:3]=pal('fffbd0')[0]
        j[16,cx+10:cx+15,:3]=COURO[3];j=contorna(j,CONT)[1:-1,1:-1];cola(o,j,0,0);return o,None,[12,-50,54,'#c8f060',.55]
    if reg=='cnossos':  # tripé de bronze com a bacia de óleo
        T=lambda L,s,r=BRONZE:tubo(o,curva(L),r,s,casca=.12)
        for a,s in ((-13,1),(13,2)):T([(cx+a,73,1.5),(cx+a*.62,58,1.3),(cx+a*.42,42,1.3),(cx+a*.72,27,1.6)],1331+s)
        T([(cx,72,1.6),(cx,48,1.3),(cx,28,1.6)],1335);z=(np.abs(x-cx)<8)&(np.abs(y-49)<1.2);poe(o,z,.7-.03*(x-cx),BRONZE);torno(o,cx,20,(13,14,14,13,12,10,8,5),BRONZE,1337,.05);z=(y==21)&(np.abs(x-cx)<13)&(((x-cx)%4)<2);o[z,:3]=EGEU[3]
        for a in(-13,13):bola(o,cx+a,72,2.4,1.8,BRONZE,1339,base_=.6)
        o=contorna(o,CONT);return o,(chama_(22,22,1341),0,-52),[0,-60,62,'#ffb450',.62]
    if reg=='nerethis': # haste de prata com a caveira de Nerethis no alto: fogo azul nos olhos e na coroa
        T=lambda L,s:tubo(o,curva(L),PRATA,s,casca=.12);torno(o,cx,68,(4,7,9,10,10),PRATA,1351);T([(cx,70,1.8),(cx,52,1.4),(cx,38,1.8)],1353)
        for q in(62,50,42):bola(o,cx,q,3.2,2.2,PRATA,1355+q,base_=.62)
        bola(o,cx,25,8.6,7.6,OSSON,1357,base_=.66);z=(np.abs(x-cx-.5)<5.5)&(y>=30)&(y<38);poe(o,z,.62-.03*(x-cx)-.04*(y-30),OSSON);z=(y>=35)&(y<38)&(np.abs(x-cx-.5)<5.5)&(((x-cx)%3)==0);o[z,:3]=OSSON[0]
        for a in(-4,4):z=((x-cx-a)/2.7)**2+((y-27)/2.5)**2<1;o[z,:3]=ESTIGE[1];z=((x-cx-a)/1.5)**2+((y-27.4)/1.5)**2<1;o[z,:3]=ESTIGE[6]
        z=(np.abs(x-cx)<1.2)&(y>30)&(y<33);o[z,:3]=OSSON[0]
        for a in(-8,-4,0,4,8):T([(cx+a,20-(abs(a)<5)*2,1.3),(cx+a*1.12,14-(a==0)*2,.8)],1361+a)
        o=contorna(o,CONT);return o,(chama_(18,20,1363,pal('12384a 1d5468 2f7a8c 54c0d2 93e8ee e6fffa'),forte=1.05),0,-57),[0,-56,58,'#5cd8f0',.60]
    T=lambda L,s,r=BREUV:tubo(o,curva(L),r,s,casca=.35) # garra de ferro preto segurando uma pedra de enxofre acesa
    for a in(-12,12,2):T([(cx+a,73,2.0),(cx+a*.5,66,2.4),(cx,58,2.8)],1371+a)
    T([(cx,62,3.0),(cx+1,48,2.3),(cx-1,34,2.6)],1375);r=quebra(np.pad(((x-cx)/8.2)**2+((y-20)/9.0)**2<1,0),1377,1.6,6);d=np.hypot((x-cx)/8.2,(y-20)/9.);poe(o,r,1.02-.62*d+gr(w,h,1379,4,.5),LAVA,.1)
    for q in range(3):
        k=curva([(cx-7+q*5,12,1),(cx-3+q*3,20,1),(cx-6+q*6,28,1)]);[o.__setitem__((int(b),int(a),slice(0,3)),BREUV[1]) for a,b,_ in k if 0<=int(b)<h and r[int(b),int(a)]]
    for a,s in((-1,1),(1,2)):T([(cx+a*2,35,2.4),(cx+a*10,29,2.2),(cx+a*11.5,18,1.7),(cx+a*7,9,1.0)],1381+s)
    o=contorna(o,CONT);return o,(chama_(18,16,1385),0,-63),[0,-54,62,'#ff6a24',.66]
# ---------- mesas: 56 de largura, tampo na altura da cintura ----------
def mesa(reg):
    w,h=60,58;o=vazio(w,h);x,y=G(w,h);cx=30;tp=30 # tp: linha do tampo
    if reg=='bosque':   # toco de árvore com raiz, tampo de anéis, cogumelos, caneca e pão
        T=lambda L,s:tubo(o,curva(L),CAR[1:],s,casca=.6)
        for a,b in((-24,56),(-13,57),(13,57),(25,56)):T([(cx+a,b,2.4),(cx+a*.72,50,3.6),(cx+a*.5,40,5.0)],1401+a)
        T([(cx,54,13),(cx+1,44,12),(cx,34,14)],1403);m=((x-cx)/23.)**2+((y-tp-2)/5.2)**2<1;z=np.zeros_like(m);z[4:]=m[:-4];z&=~m;poe(o,z,.42+gr(w,h,1405,3,.4),CAR);d=np.hypot((x-cx+3)/23.,(y-tp-2)/5.2);poe(o,m,.72+.14*np.sin(d*22)+gr(w,h,1407,4,.25)-.1*d,pal('3a2418 5e3c24 865a34 ac7c48 cca062 e8c88c'))
        for a,b,r,c in((-17,42,4.6,0),(-22,47,3.4,1),(20,46,4.0,0)):z=(np.abs(x-cx-a)<1.3)&(y>=b)&(y<b+5);poe(o,z,.8,CREME);k=bola(o,cx+a,b,r,r*.72,PIMENTA if c==0 else COURO,1409+b,base_=.70);o[(k&(y>b+r*.3)),3]=0;o[b-1,cx+a-1,:3]=CREME[5];o[b-2,cx+a+1,:3]=CREME[5]
        k=vazio(w,h);torno(k,cx+9,tp-10,(4,4,4,4,4,4,4,4,4,4,3),pal('3a2a20 6a4a30 9a7048 c89a64 e8c890'),1413,.14);z=(np.abs(x-cx-9)<=4)&((y==tp-9)|(y==tp-3));k[z,:3]=PRATA[4];z=(np.abs(x-cx-9)<=4)&(y>=tp-13)&(y<tp-9)&((x+y)%4<3);k[z]=np.append(CREME[5],255)
        z=(np.hypot((x-cx-15)/2.6,(y-tp+5)/3.4)<1)&(np.hypot((x-cx-15)/1.2,(y-tp+5)/1.8)>1);k[z]=np.append(pal('9a7048')[0],255);cola(o,contorna(k,CONT)[1:-1,1:-1],0,0)
        k=vazio(w,h);bola(k,cx-8,tp-3,8,4.6,pal('7a481c b07028 dca04c f0c878 fce8b4'),1415,base_=.72)
        for q in(-12,-8,-4):k[tp-5:tp-3,cx+q:cx+q+2,:3]=pal('fff2cc')[0]
        cola(o,contorna(k,CONT)[1:-1,1:-1],0,0)
    elif reg=='cnossos':  # mármore num pé de coluna canelada, com ânfora, cacho e a pérola na concha
        f=(np.abs(x-cx)<9)&(y>=38)&(y<52);poe(o,f,.62-.022*(x-cx)+.20*np.cos((x-cx)*1.25)+gr(w,h,1421,4,.2),MARM)
        for a,b,r in((52,54,12),(54,57,15),(35,38,12)):z=(np.abs(x-cx)<=r)&(y>=a)&(y<b);poe(o,z,.70-.012*(x-cx)-.1*(y-a)+gr(w,h,1423+a,4,.2),MARM)
        z=(np.abs(x-cx)<=26)&(y>=tp)&(y<tp+5);poe(o,z,.74+.18*(y==tp)-.24*(y>tp+3)-.006*(x-cx)+gr(w,h,1425,7,.35),MARM);trinca(o,1427,MARM,3,z,(6,14));z=(np.abs(x-cx)<=25)&(y==tp+2)&((x%4)<2);o[z,:3]=BRONZE[3]
        torno(o,cx-13,tp-22,(3,3,2,2,3,5,7,8,8,8,8,7,7,6,5,4,3,3,2,3,4,4),TERRA,1429,.10);z=(np.abs(x-cx+13)<=8)&(o[...,3]>0)&(((y==tp-14)|(y==tp-9)));o[z,:3]=BREUV[1];z=(np.abs(x-cx+13)<=7)&(y>tp-14)&(y<tp-9)&(o[...,3]>0)&(((x+(y>tp-12))%4)<2);o[z,:3]=CREME[4]
        for s in(-1,1):tubo(o,curva([(cx-13+s*3,tp-20,1),(cx-13+s*8,tp-19,1.1),(cx-13+s*7,tp-14,1)]),TERRA,1431,casca=0,contorno=False)
        z=(((x-cx-12)/9.)**2+((y-tp+1)/4.6)**2<1)&(y<tp)&(y>=tp-4);poe(o,z,.70+.2*np.cos((x-cx-12)*1.4),pal('6a4a52 9a7078 c8a0a0 ecccc0 fff0e4'));bola(o,cx+12,tp-5,3.2,3.0,pal('8a9ab4 b4c4d8 dce8f2 ffffff'),1433,base_=.75)
    elif reg=='nerethis': # tábua do cais em cima de costelas, castiçal de prata, livro e conchas
        for s in(-1,1):
            for a in(9,20):tubo(o,curva([(cx+s*(a-3),36,2.0),(cx+s*(a+4),44,2.3),(cx+s*(a-1),57,1.5)]),OSSON,1441+a+s,casca=.2)
        z=(np.abs(x-cx)<20)&(np.abs(y-46-.8*np.sin(x*.3))<1.4);poe(o,z,.55+gr(w,h,1443,4,.3),OSSON);z=(np.abs(x-cx)<=27)&(y>=tp)&(y<tp+7)&quebra(np.ones((h,w),bool),1445,1.5,7);p=pal('0e141d 1b2932 2e444c 486468 6a8a86 98b4a6');poe(o,z,.62+.24*(y==tp)-.30*(y==tp+3)-.2*(y>tp+5)+(fbm(w,h,16,2,1447,3)-.5)*.6,p)
        torno(o,cx-14,tp-14,(1,1,2,1,1,1,2,1,1,1,2,3,5,6),PRATA,1449,.08)
        for a,b in((-7,-15),(0,-18),(7,-15)):tubo(o,curva([(cx-14,tp-9,1.0),(cx-14+a*.8,tp-9,1.0),(cx-14+a,tp+b+4,1.0)]),PRATA,1451+a,casca=0,contorno=False);z=(np.abs(x-cx+14-a)<1.4)&(y>=tp+b-3)&(y<tp+b+3);poe(o,z,.8-.05*(y-tp-b),CREME)
        z=(x>=cx+3)&(x<cx+21)&(y>=tp-7)&(y<tp);poe(o,z,.52+gr(w,h,1453,4,.3),SEDA);z=(x>=cx+5)&(x<cx+21)&(y>=tp-5)&(y<tp-1);poe(o,z,.82-.14*(y%2),CREME);z=(x>=cx+3)&(x<cx+21)&(y==tp-7);o[z,:3]=SEDA[4];o[tp-4:tp-2,cx+3:cx+6,:3]=PRATA[4];bola(o,cx+13,tp-10,4.2,3.4,ESTIGE,1455,base_=.7)
    else:   # laje de basalto rachada em brasa sobre dois chifres de demônio; caldeirão e adaga
        BAS=pal('140e12 2c2024 4a383a 6c5452 927670 b89c90')
        for s in(-1,1):tubo(o,curva([(cx+s*12,37,4.8),(cx+s*22,42,4.0),(cx+s*22.5,50,2.8),(cx+s*17,56,1.2)]),OSSON,1461+s,casca=.3)
        z=quebra((np.abs(x-cx)<=9+(y>52)*3)&(y>=36)&(y<57),1463,1.2,6);poe(o,z,.56-.018*(x-cx)+gr(w,h,1465,5,.4),BAS);z=quebra((np.abs(x-cx)<=26)&(y>=tp)&(y<tp+8),1467,1.2,8);poe(o,z,.66+.30*(y<=tp+1)-.26*(y>tp+5)+gr(w,h,1469,5,.35),BAS)
        v=np.abs(fbm(w,h,11,9,1471,3)-.5);k=(np.abs(x-cx)<=26)&(o[...,3]>0)&((y>tp+1)&(y<tp+7)|(y>39)&(np.abs(x-cx)<9));r=k&(v<.050);o[r]=tinta(np.clip(1.05-v*12,.1,.98),LAVA,.1)[r];r=k&(v>=.050)&(v<.075);o[r,:3]=CROSTA[4]
        torno(o,cx-11,tp-13,(7,9,8,8,9,9,9,9,8,7,6,5,6),BAS,1473,.10);z=(np.abs(x-cx+11)<=7)&(y>=tp-14)&(y<tp-12);poe(o,z,.9-.05*np.abs(x-cx+11),LAVA);z=(np.abs(x-cx+11)<=9)&(y==tp-8)&((x%3)<2);o[z,:3]=OURO[3]
        for k in range(17):a=cx+5+k;b=tp-2-(k>4)*(k-4)*.35;o[int(b),a]=np.append(PRATA[4 if k>4 else 1],255);o[int(b)+1,a]=np.append(PRATA[2] if k>4 else CROSTA[4],255)
        o[tp-4:tp+1,cx+9]=np.append(OURO[3],255)
    return contorna(o,CONT)
# ---------- janelas: o par de cortinas do vão e o que fica no peitoril ----------
def vaso(reg):
    w,h=34,34;o=vazio(w,h);x,y=G(w,h);cx=17
    if reg=='bosque':
        torno(o,cx,22,(8,8,7,7,7,6,6,6,5,5,5),TERRA,1501,.05)
        for i,(a,b,c) in enumerate(((-9,8,0),(-5,2,1),(0,4,0),(5,1,1),(9,7,0),(-2,11,0),(3,12,0),(-7,14,0),(7,14,0))):tubo(o,[(cx,22,1),(cx+a,b+3,.8)],VERDE,1503+i,casca=0,contorno=False);bola(o,cx+a,b+3,4.2,2.8,VERDE,1513+i,base_=.62);(bola(o,cx+a,b+1,2.6,2.4,pal('7a1e4a b83a6c e874a0 ffc4d4'),1523+i,base_=.7),o.__setitem__((b+1,cx+a,slice(0,3)),OURO[4])) if c else None
    elif reg=='cnossos':
        torno(o,cx,8,(4,4,3,3,3,4,6,8,9,10,10,10,10,9,8,7,6,5,4,3,3,5,6,6,6),EGEU,1531,.10);z=(o[...,3]>0)&((y==16)|(y==23));o[z,:3]=CREME[5];z=(o[...,3]>0)&(y>17)&(y<22)&((x+2*(y%3))%6<2);o[z,:3]=CREME[4]
        for s in(-1,1):tubo(o,curva([(cx+s*4,10,1),(cx+s*11,11,1.2),(cx+s*9,17,1)]),EGEU,1533+s,casca=0,contorno=False)
        for i,(a,b) in enumerate(((-4,1),(0,-1),(4,2))):tubo(o,[(cx,9,1),(cx+a,b+3,.8)],pal('5a4a1c 9a8230 d8c060 f4e8a0'),1535+i,casca=0,contorno=False)
    elif reg=='nerethis':
        z=(((x-cx)/10.)**2+((y-22)/9.)**2<1);poe(o,z,.55-.04*(x-cx)-.02*(y-20)+gr(w,h,1541,5,.4),ESTIGE);z&=(((x-cx+3)/5.5)**2+((y-20)/5.)**2<1);poe(o,z,.98-.10*np.hypot(x-cx+3,y-20),ESTIGE);z=(np.abs(x-cx)<=5)&(y>=12)&(y<15);poe(o,z,.6,PRATA)
        for i,(a,b) in enumerate(((-4,23),(3,25),(5,19))):o[b,cx+a-1:cx+a+2,:3]=ESTIGE[6]
        torno(o,cx,31,(8,9),PRATA,1543)
    else:
        torno(o,cx,18,(9,10,10,9,9,8,7,6,4,4,6,8,9),BREUV,1551,.08);z=(np.abs(x-cx)<=8)&(y>=17)&(y<19);poe(o,z,.9-.06*np.abs(x-cx),LAVA);z=(np.abs(x-cx)<=9)&(y==22)&((x%4)<2);o[z,:3]=OURO[3]
        cola(o,chama_(18,18,1553,n=1),cx-9,1,atras=True)
    return contorna(o,CONT)
def varao(reg):
    w,h=196,12;o=vazio(w,h);x,y=G(w,h);p=dict(bosque=CAR[1:],cnossos=BRONZE,nerethis=PRATA,vorgath=FER)[reg];z=(y>=5)&(y<8)&(x>5)&(x<w-6);poe(o,z,.72-.24*(y-5)+gr(w,h,1571,6,.25),p,.05)
    for a in(5,w-6):bola(o,a,6,4.2,4.2,OURO if reg=='vorgath' else p,1573+a,base_=.66)
    for a in [11+i*6 for i in range(4)]+[w-12-i*6 for i in range(4)]:z=(np.abs(x-a)<1)&(y>=4)&(y<11);o[z]=np.append(p[-2],255);o[8:11,a+1]=np.append(p[0],255)
    for a in(48,w-49):z=(np.abs(x-a)<2)&(y<6);poe(o,z,.5,p)      # suportes na parede
    return contorna(o,CONT)
def janela_(reg):
    P=dict(bosque=(VERDE,COURO),cnossos=(CREME,EGEU),nerethis=(SEDA,PRATA),vorgath=(CROSTA,OURO))[reg];a=cortina(25,88,P[0],31,1,ouro=P[1]);b=cortina(25,88,P[0],37,-1,ouro=P[1]);return a,b,vaso(reg)
# ---------- troféus: a cabeça ou a arma do chefe numa tábua com chapa de ouro ----------
def tabua_(w,h,seed,campo_=None):
    x,y=G(w,h);X=np.abs(x-(w-1)/2)/(w/2);v=y/h;b=np.where(v<.56,1.-.05*np.sin(v*5.6),np.sqrt(np.clip(1-((v-.56)/.46)**2,0,1)));m=quebra(np.pad((X<b*.98)&(v>.02+.06*(1-X)),3),seed,.7,8)[3:-3,3:-3];d=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1];o=vazio(w,h);t=.50-.18*(x/w)-.10*v+(fbm(w,h,3,22,seed+1,3)-.5)*.5;t=np.where(d<3.4,t+.20,t);t=np.where((d>=3.4)&(d<4.4),t-.28,t);poe(o,m,t,CAR);
    if campo_ is not None:z=m&(d>4.4);poe(o,z,.62-.16*(x/w)-.10*v+(fbm(w,h,3,22,seed+1,3)-.5)*.3,campo_)
    c=(w-1)/2;z=(np.abs(x-c)<8)&(y>=h-12)&(y<h-5)&m;o[z,:3]=pal(CONT)[0];z=(np.abs(x-c)<7)&(y>=h-11)&(y<h-6)&m;poe(o,z,.74+.24*(y==h-11)-.34*(y==h-7)-.03*(x-c),OURO);z=(np.abs(x-c)<5)&(y==h-9)&((x%3)<2);o[z,:3]=OURO[1];return contorna(o,CONT)
K_={'w_gryphon':((48,46),2.0,[[(120,60),(134,48),(150,56),(163,78),(159,92),(150,98),(154,113),(141,120),(127,108),(117,92),(117,74)]]),
 'w_rider':((49,42),1.4,[[(61,115),(80,114),(108,130),(108,140),(93,147),(82,157),(60,158)]]),   # o cavalo sem cavaleiro: crina e olho de fogo verde
 'w_minotaur':((38,65),1.753,[[(62,60),(98,60),(130,60),(130,86),(117,95),(111,101),(105,110),(95,110),(86,99),(79,96),(62,90)]]),
 'w_medusa':((119,119),2.264,[[(116,116),(228,116),(236,150),(222,178),(196,178),(184,156),(174,166),(150,166),(140,170),(130,192),(116,192)]]),   # a cabeça com as cobras
 'w_dragon':((90,32),2.097,[[(86,28),(152,28),(153,44),(141,58),(139,76),(128,85),(123,101),(108,102),(111,88),(98,96),(86,92)]]),
 'w_demon':((37,54),1.752,[[(120,100),(168,100),(171,126),(161,135),(159,143),(150,149),(144,156),(135,149),(129,143),(123,134)]])}
def cranio_da_rainha():
    # O crânio do trono dela é grande demais para a parede: sai do próprio sprite (sprites-chefes.js), reduzido e com as cores presas às dele.
    import io,base64
    t=open(WEB+'/sprites-chefes.js',encoding='utf8').read();i=t.index('w_rainha');d,_=json.JSONDecoder().raw_decode(t[t.index('{',i):]);q=d['anims']['idle']
    im=Image.open(io.BytesIO(base64.b64decode(q['src'].split(',')[1]))).convert('RGBA').crop((0,0,q['w'],q['h']));im=im.crop(im.getbbox());a=np.array(im)
    m=poligono(a.shape[1],a.shape[0],[(44,108),(52,103),(66,99),(76,95),(84,97),(87,108),(91,112),(91,126),(85,134),(76,134),(73,142),(72,156),(62,157),(49,152),(50,146),(54,138),(52,126),(42,118)]);a[~m]=0;a[a[...,3]<200]=0
    c=Image.fromarray(recorta(a));z=np.array(c.resize((round(c.width*.54),round(c.height*.54)),Image.LANCZOS));z[...,3]=np.where(z[...,3]>120,255,0);z[z[...,3]==0]=0;return contorna(indexa(z,16),CONT)
def trofeu(chave):
    if chave=='w_rainha':(P,L)=([cranio_da_rainha()],[])
    else:(bx,by),f,L=K_[chave];a=monstro(chave);h,w=a.shape[:2];P=[]
    for q in L:
        m=poligono(w,h,[((x-bx)/f,(y-by)/f) for x,y in q]);z=a.copy();z[~m]=0
        if chave=='w_medusa':r,g,b=[z[...,i].astype(int) for i in range(3)];yy=np.arange(h)[:,None]*np.ones(w);z[(yy>(153-by)/f)&(r>g+12)&~((r>150)&(g<90)&(b<90))]=0;z[(z[...,3]>0)&(nd.label(z[...,3]>0)[0]!=np.bincount(nd.label(z[...,3]>0)[0][z[...,3]>0]).argmax())]=0
        if chave=='w_medusa':   # duas cobras do cabelo caem de cada lado do pescoço, e o pescoço termina em ponta
            for X,Y,f_ in ((20,13,1),(8,13,-1)):q=a[12:26,33:41][:,::f_];k=q[...,3]>0;z[Y:Y+14,X:X+8][k]=q[k]
            # rosto de frente, no pixel do jogo: no monstro ele fica de lado e some atrás do cabelo
            C=dict(K='0c070a',g='1c5a4c',G='2f9a4a',s='e0b490',S='f8e0c0',d='a87458',R='e02c2c',Y='ffd84a',m='7a1c28',w='fffaf0')
            for y,l in enumerate(('...KKKKKKK...','..KgGGgGGgK..','.KgGSGGSGGgK.','.KgSSSSSSSgK.','KgdSSSSSSsdgK','KgsKKKSKKKdgK','KgsYRSSSYRdgK','.KsSSSSsSsdK.','.KsSSSdsSsdK.','.KssSmmmssdK.','..KssmwmwdK..','..KdssssddK..','...KKdddKK...','....KsdsK....','....KsddK....','.....KKK.....')):
                for x,k in enumerate(l):
                    if k!='.':z[4+y,16+x]=np.append(pal(C[k])[0],255)
        P.append(recorta(z))
    c=P[0];W_,H_=max(40,c.shape[1]-6),46;CP={'w_medusa':pal('2a2230 40364a 584a5e 70607a 8c7a92'),'w_demon':pal('3a2a2a 584038 7a5a48 9a785c b89874'),'w_dragon':pal('4a2018 6e3222 94482e b8643e d08854'),'w_rainha':pal('3a0e1c 5a1626 7e2030 a02c34 b8443c')}.get(chave);o=vazio(max(W_,c.shape[1])+6,H_+max(0,c.shape[0]-34)+6);t=tabua_(W_-4 if chave!='w_medusa' else 42,H_-4,1601+len(chave),CP);w,h=o.shape[1],o.shape[0];cola(o,t,(w-t.shape[1])//2,h-t.shape[0])
    y=max(0,h-13-c.shape[0]);x=(w-c.shape[1])//2;s=np.zeros(o.shape[:2],bool);k=c[...,3]>0;s[y+2:y+2+c.shape[0],x+2:x+2+c.shape[1]]=k[:h-y-2,:w-x-2];z=s&(o[...,3]>0);o[z,:3]=(o[z,:3]*.45).astype(np.uint8);cola(o,c,x,y);return recorta(o)
# ---------- exporta ----------
REG=('bosque','cnossos','nerethis','vorgath');PAREDE=((78,-74),(408,-85),(478,-80))   # meio de cada troféu, na ordem dos lugares da parede
MESA=(77,17);LUM=(503,15);CORT=((123,-93),(279,-93));VASO=(214,-15)
def cobertor(w=42,h=20):
    """o volume de quem dorme debaixo da manta da cama (casa.cama): pé, joelho dobrado e ombro. Emenda na manta, sem contorno embaixo"""
    o=vazio(w,h);x,y=G(w,h);u=x/(w-1);al=(h-3)*np.clip(.44+.13*np.exp(-((u-.09)/.09)**2)+.15*np.exp(-((u-.50)/.20)**2)+.46*np.clip((u-.52)/.36,0,1)**1.2,0,1)*np.clip(u/.05,0,1)**.5*np.clip((1-u)/.05,0,1)**.4;topo=h-1-al;m=(y>=topo)&(x>0)&(x<w-1)
    d=np.gradient(topo,axis=1);t=.80-.030*(y-topo)-.16*np.clip(d,-.6,.9)*(y-topo<9)-.16*np.exp(-((u-.25-.004*y)/.030)**2)-.18*np.exp(-((u-.60+.006*y)/.032)**2)+(ruido(w,h,9,3,1701)-.5)*.12;poe(o,m,t,pal('4a3a38 7a645a a68e72 d0ba94 f0e2c0'),.08)
    z=m&(x>w-7);poe(o,z,.96-.035*(y-topo),pal('948488 bcaeac dcd2c8 f4ecdc fffaf0'));z=m&(x==w-7);o[z,:3]=pal('8a7468')[0];e=m&~np.vstack([np.zeros((1,w),bool),m[:-1]]);o[e,:3]=pal('3a2a28')[0];return o
def tudo():
    c=casa(2);L=luz_do_chao(c);b=lambda a,x,y,n=32:indexa(c.banha(a,int(x),int(y)),n);R={}
    pe=lambda a,X,Y:(a,int(X-a.shape[1]//2),int(Y-a.shape[0]))
    for r in REG:
        R['tapete-'+r]=[tapete(r,L)]
        a,f,l=luminaria(r);a,x,y=pe(a,*LUM);R['luminaria-'+r]=[(b(a,x,y),x,y)]
        if f:q,dx,dy=f;n=8;w=q.shape[1]//n;R['luminaria-'+r].insert(0,(q,LUM[0]+dx-w//2,LUM[1]+dy-q.shape[0]+4,n)) # atrás da peça: a chama sai de dentro
        R['luz-'+r]=[LUM[0]+l[0],LUM[1]+l[1],*l[2:]]
        a,x,y=pe(mesa(r),*MESA);R['mesa-'+r]=[(b(a,x,y),x,y)]
        e,d,v=janela_(r);v,vx,vy=pe(v,*VASO);R['janela-'+r]=[(b(v,vx,vy),vx,vy),(b(e,CORT[0][0]-12,CORT[0][1],24),CORT[0][0]-12,CORT[0][1]),(b(d,CORT[1][0]-12,CORT[1][1],24),CORT[1][0]-12,CORT[1][1]),(b(varao(r),103,CORT[0][1]-9,24),103,CORT[0][1]-9)]
    for k in [*K_,'w_rainha']:
        a=trofeu(k);R['trofeu-'+k]=[(b(a,x-a.shape[1]//2,y-a.shape[0]//2),0,0) for x,y in PAREDE[1:2]]
    sys.path.insert(0,WEB+'/arte/itens');from primitivos import prateleira;R['trofeu-d_rex']=[(np.array(prateleira()),0,0)] # troféu que vem como item
    a,x,y=pe(cobertor(),322,-7);R['cobertor']=[(b(a,x,y),x,y)]
    return R
def grava_(R):
    """uma folha só: cada peça vira [x,y,largura,altura, x no mundo, y no mundo, quadros]"""
    P=[];D={'luz':{},'pecas':{},'parede':PAREDE}
    for k,v in R.items():
        if k.startswith('luz-'):D['luz'][k[4:]]=v;continue
        for q in v:P.append((k,*q,*(() if len(q)>3 else (1,))))
    P.sort(key=lambda q:-q[1].shape[0]);LF=640;x=y=h=0;pos=[]
    for k,a,X,Y,n in P:
        if x+a.shape[1]>LF:x=0;y+=h;h=0
        pos.append((x,y));x+=a.shape[1];h=max(h,a.shape[0])
    F=vazio(LF,y+h)
    for (k,a,X,Y,n),(x,y) in zip(P,pos):F[y:y+a.shape[0],x:x+a.shape[1]]=a;D['pecas'].setdefault(k,[]).append([x,y,a.shape[1]//n,a.shape[0],X,Y,n])
    ordem={k:[(q[1],q[2]) for q in v] for k,v in R.items() if not k.startswith('luz-')}
    for k,v in D['pecas'].items():v.sort(key=lambda p:ordem[k].index((p[4],p[5])))
    D['src']=uri(F);open(WEB+'/lateral-arte-moveis.js','w',encoding='utf8').write('// Móveis e troféus da casa do jogador. Gerado por arte/lateral/casa_moveis.py. Não editar à mão. pecas: [x, y, largura, altura na folha, x e y na sala, quadros]\nconst LATERAL_MOVEIS='+json.dumps(D,separators=(',',':'))+';\n');print(F.shape,len(D['src'])//1024,'KB',len(P),'peças');return F
if __name__=='__main__':
    R=tudo();F=grava_(R)
    if len(sys.argv)>1:pil(F).save(sys.argv[1])
