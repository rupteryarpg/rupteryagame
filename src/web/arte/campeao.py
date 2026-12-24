#!/usr/bin/env python3
"""Campeão Esquecido, chefe da quest Arena Entre Mundos: um lutador que ganhou tantas vezes, em tantos mundos, que ninguém lembra o nome. A armadura é um troféu de cada lugar;
por dentro só sobrou sombra e dois olhos acesos.
  python3 arte/campeao.py [folha.png]"""
from chefe_kit import *
W,H,CX,PE=420,300,176,280
BZ=pal('1c100c 4a2614 84501e bc7c30 e4b050 f8e08c fffbd8');AC=pal('0e1018 2a3040 4e5a70 7e8ca0 b0bcc8 e0e8ea ffffff');SO=pal('0c0818 1c1234 32205a 4c3484 6a4eac');VM=pal('1c0410 4c0c1c 8c1c28 c43834 ec7050 fcb088');GE=pal('08183a 1c4a7c 3a88b8 74c4dc b8ecf0 f4ffff');OS=pal('2a1e26 6c5a54 a89880 dccfa8 fff6dc');CO=pal('1c0e0c 402018 6c3a24 9c5e38 c88c58');OL=pal('4a1890 a050f0 e0b0ff ffffff');yy,xx=grade(W,H)
def cola_(o,b,p,seed,cont='08040e',**k):c=pinta(b,p,seed,cont=cont,**k);z=c[...,3]>0;o[z]=c[z]
def elmo_(aceso=1.):
    """elmo de bronze fechado, com a fenda em T e a crista vermelha que vai da testa à nuca"""
    w,h=96,92;b=Barro(w,h);b.bola(50,48,20.5,23,rz=20);b.chapa(forma(w,h,[(34,44),(70,42),(72,60),(64,74),(56,64),(46,78),(33,70)],3,.6,9),z=8,esp=11,chanfro=7,k=3);b.tubo([(30,36,2.4),(50,33,3),(70,37,2.4)],z=15,k=1);a=pinta(b,BZ,5,amb=.20,dif=.78,cont='140804');Y,X=grade(w,h);m=a[...,3]>0
    v=m&(((np.abs(Y-50)<3.6)&(X>47)&(X<71))|((np.abs(X-61)<2.6)&(Y>48)&(Y<70)));a[v,:3]=(8,4,16)
    if aceso>.05:
        for x,r in ((55,2.9),(66,2.5)):z=v&(((X-x)/(r+1.4))**2+((Y-50)/(3.2*aceso+.2))**2<1);a[z,:3]=OL[1];z=v&(((X-x)/r)**2+((Y-50)/(2.*aceso+.2))**2<1);a[z,:3]=OL[3]
    c=Barro(w,h)
    for i in range(13):u=i/12;an=math.radians(-34-u*150);x,y=48+math.cos(an)*19,46+math.sin(an)*22;l=15-6*abs(u-.35);c.tubo([(x,y,3.4),(x+math.cos(an-.12)*l,y+math.sin(an-.12)*l,3.),(x+math.cos(an-.5)*(l+6),y+math.sin(an-.5)*(l+6),1.)],k=1.2,z=u*2)
    q=pinta(c,VM,7,amb=.18,dif=.82,cont='14040a');o=vazio(w,h);cola(o,q,0,0);cola(o,a,0,0);return o
def escudo_():
    """escudo redondo de bronze com o sol e três cortes de luta"""
    w=76;b=Barro(w,w);b.bola(38,38,34,34,rz=15);D=np.hypot(b.xx-38,b.yy-38);b.Z=np.where((D>27)&(D<33),b.Z+4,b.Z);b.bola(38,38,10,10,rz=12,z=8,mat=1);[b.tubo([(38+math.cos(k*.785)*12,38+math.sin(k*.785)*12,3.4),(38+math.cos(k*.785)*23,38+math.sin(k*.785)*23,.8)],z=13,mat=1) for k in range(8)];a=pinta(b,[BZ[1:],VM],9,amb=.2,dif=.76,cont='140804');Y,X=grade(w,w)
    for (x0,y0),(x1,y1) in (((18,16),(30,34)),((54,50),(64,44)),((50,14),(58,28))):
        for i in range(30):x=int(x0+(x1-x0)*i/30);y=int(y0+(y1-y0)*i/30);a[y:y+2,x]=[*BZ[0],255];a[y+2,x]=[*BZ[5],255]
    return a
def lamina_():
    """espada larga de aço com a ponta quebrada de um lado e runa no sulco. Punho em (17,20)"""
    w,h=48,150;b=Barro(w,h);c=24;b.chapa(forma(w,h,[(c-9,34),(c+9,34),(c+11,120),(c+3,146),(c-5,134),(c-11,124)],3,.6,16),esp=8,chanfro=10,pot=1.);b.tubo([(c,4,3.6),(c,32,3.4)],k=1,z=2,mat=1,anel=(4,1.3));b.tubo([(c-19,33,3),(c-8,37,4.4),(c+8,37,4.4),(c+19,33,3)],z=4,k=2,mat=2);b.bola(c,4,5.4,5.4,rz=6,z=2,mat=2);a=pinta(b,[AC,CO,BZ],11,amb=.2,dif=.76,cont='08080e');Y,X=grade(w,h);z=(np.abs(X-c)<1.3)&(Y>44)&(Y<124)&(a[...,3]>0);a[z,:3]=AC[1]
    for y in range(50,120,14):z=(np.abs(X-c)+np.abs(Y-y)<3.4)&(a[...,3]>0);a[z,:3]=OL[1];z=(np.abs(X-c)+np.abs(Y-y)<1.6)&(a[...,3]>0);a[z,:3]=OL[2]
    return a
EL={k:elmo_(k/4) for k in range(5)};ES=escudo_();LA=lamina_()
def em(o,a,x,y,g,px,py):
    """prega a peça girada com o ponto (px,py) dela em (x,y)"""
    w,h=a.shape[1],a.shape[0];M=max(w,h)+8;t=vazio(M*2,M*2);cola(t,a,M-px,M-py);t=gira(t,g) if abs(g)>.6 else t;cola(o,t,int(round(x-t.shape[1]/2)),int(round(y-t.shape[0]/2)))
def quadro(t=0.,D_=(58,20),G_=0,E=(118,64),esc=0,lean=0.,ag=0.,olho=1.,passo=0.,capa=0.,cai=0.,rastro=None,fe=False):
    """D_: braço da espada (ombro, antebraço), da frente · G_: giro da lâmina a partir do antebraço · E: braço do escudo, de trás · ag: agachado · lean: inclina · cai: a armadura fica vazia e desaba"""
    o=vazio(W,H);r=2.*s_(t);q=PE-72+ag*16;bx=CX+lean*14;om=q-62+r*.8+ag*3;sx=bx+lean*18
    if cai:q+=cai*30;om+=cai*52
    # capa rasgada
    w=capa*14+4*s_(t,.15);P=[(sx-22,om-4),(sx+10,om-6),(sx+4,q+4),(CX-10-w*.6,PE-14),(CX-22-w,PE-24),(CX-32-w,PE-8),(CX-44-w*1.3,PE-26),(CX-56-w*1.5,PE-14),(bx-46-w*.8,q+4),(sx-34,om+18)];dob=np.abs(((xx-sx)*(1.0)+(yy-om)*(.42+.03*w)+3*np.sin(yy*.06+t*6.28))%15-7.5)/7.5
    if cai<.75:poligono(o,P,VM,.10+.46*dob-.0010*(yy-om),31,2.2,12)
    # escudo e braço de trás
    def braco(sx_,sy_,a,frente):
        (ex,ey),(px,py)=junta2(sx_,sy_,a[0],a[1],34,32);b=Barro(W,H);b.tubo([(sx_,sy_,12),((sx_+ex)/2,(sy_+ey)/2,12.6),(ex,ey,9)],k=3);b.tubo([(ex,ey,9.4),((ex+px)/2,(ey+py)/2,11),(px,py,7.6)],k=3);cola_(o,b,SO,21,amb=.24 if frente else .14,cont='06040c');u=math.radians(a[1]);cu,su=math.cos(u),math.sin(u);b=Barro(W,H);b.tubo([(ex+cu*7,ey+su*7,11.4),(px-cu*3,py-su*3,9.6)],k=1);[b.tubo([(ex+cu*k-su*10,ey+su*k+cu*10,1.8),(ex+cu*k+su*10,ey+su*k-cu*10,1.8)],z=10,k=.5) for k in (10,24)];cola_(o,b,(CO if frente else AC),23,amb=.18 if frente else .10);b=Barro(W,H);b.bola(px+cu*5,py+su*5,8,7.6,rz=8);[b.tubo([(px+cu*8-su*k,py+su*8+cu*k,3.2),(px+cu*13-su*k,py+su*13+cu*k,2.6)],k=1,z=4) for k in (-4,0,4)];cola_(o,b,SO,25,amb=.30 if frente else .16,cont='06040c');return px+cu*5,py+su*5,u
    def lado_do_escudo():
        hx,hy,u=braco(sx-24,om+10,E,fe);em(o,ES,hx+2,hy,esc,38,38)
    if cai<.6:
        if not fe:lado_do_escudo()
        b=Barro(W,H);b.bola(sx-27,om+6,17,14,rz=14);[b.tubo([(sx-30+k*9,om-2,5),(sx-36+k*11,om-14,3.2),(sx-40+k*12,om-25+abs(k)*5,.8)],k=1.4,z=6) for k in (-1,0,1)];cola_(o,b,GE,27,amb=.18)                      # ombreira de gelo
    # pernas
    for k,(dx,f) in enumerate(((-24-passo*10,0),(22+passo*18,1))):
        hx0=bx+(-11 if not f else 12);kx=(hx0+CX+dx)/2+(5 if f else 1)+ag*5;ky=(q+PE)/2-6+ag*3;fx=CX+dx
        if cai:ky+=cai*20;hx0+=0
        b=Barro(W,H);b.tubo([(hx0,q+2,14),(kx,ky,11)],k=3);b.tubo([(kx,ky,10),(fx,PE-14,8.4)],k=3);cola_(o,b,SO,31+k,amb=.22 if f else .12,cont='06040c');b=Barro(W,H);p=(BZ if f else AC);b.tubo([(kx+2,ky+4,11.4),(fx+1,PE-12,9.4)],k=1);b.bola(kx+3,ky,9.4,8.6,rz=12,z=4,k=1);cola_(o,b,p,33+k,amb=.20 if f else .10);b=Barro(W,H);b.tubo([(fx-7,PE-7,7.4),(fx+6,PE-6,7),(fx+18,PE-4,4)],k=3);c=pinta(b,CO,35,amb=.24 if f else .12);z=c[...,3]>0;z[PE:]=False;o[z]=c[z]
    # saiote de tiras de couro com tachas
    for k in range(7):
        u=(k-3)/3.;x=bx+u*20;y1=q+27+3*s_(t,k*.1)-abs(u)*3;P=[(x-4.6,q-5),(x+4.6,q-5),(x+5+u*7,y1),(x+u*7,y1+5),(x-5+u*7,y1)];poligono(o,P,CO,.62-.10*(k%2)-.012*(yy-q),41+k,.4,9);X,Y=int(x+u*5),int(q+16);o[Y:Y+3,X-1:X+2]=[*BZ[4],255]
    # tronco de sombra, peitoral de couro e bronze
    b=Barro(W,H);b.tubo([(bx,q-9,16),((bx+sx)/2,(q+om)/2+8,20),(sx,om+16,27)],k=6);b.tubo([(sx-26,om+10,11),(sx,om+4,12),(sx+27,om+10,11)],k=6,z=3);cola_(o,b,SO,43,amb=.20,cont='06040c')
    b=Barro(W,H);b.chapa(forma(W,H,[(sx-23,om+2),(sx-7,om+7),(sx+10,om+7),(sx+25,om+2),(sx+24,om+28),((bx+sx)/2+18,(q+om)/2+14),((bx+sx)/2-17,(q+om)/2+14),(sx-25,om+28)],45,.8,12),z=12,esp=11,chanfro=9);b.bola(sx-9,om+22,12,9.4,rz=8,z=16,k=6);b.bola(sx+13,om+22,12,9.4,rz=8,z=16,k=6);[b.bola(bx+(sx-bx)*.35+d,om+40+j*8,5.6,4.4,rz=5,z=17,k=3) for j in (0,1) for d in (-5,8)];cola_(o,b,BZ[1:],47,amb=.18)
    for a_,b_ in (((sx-24,om+2),(bx+17,q-8)),):                                                                                                # tira de couro atravessada, com dentes de troféu
        for k in range(120):u=k/120;x=a_[0]+(b_[0]-a_[0])*u;y=a_[1]+(b_[1]-a_[1])*u+5*math.sin(u*3.14);X,Y=int(x),int(y);o[Y-3:Y+4,X:X+2]=[*CO[1],255];o[Y-2:Y+2,X:X+2]=[*CO[3],255]
        for k in range(1,6):u=k/6;x=a_[0]+(b_[0]-a_[0])*u;y=a_[1]+(b_[1]-a_[1])*u+5*math.sin(u*3.14);b=Barro(W,H);b.tubo([(x,y+2,2.8),(x+1,y+10,1.)],z=2);cola_(o,b,OS,49,amb=.3)
    b=Barro(W,H);b.tubo([(bx-20,q-5,5.4),(bx+1,q-1,6.4),(bx+21,q-5,5.4)],k=1);b.bola(bx+3,q-1,9,8,rz=9,z=4,mat=1);c=pinta(b,[CO,OS],51,amb=.24);z=c[...,3]>0;o[z]=c[z];o[int(q-3):int(q),int(bx-1):int(bx+2)]=[*OS[0],255];o[int(q-3):int(q),int(bx+5):int(bx+8)]=[*OS[0],255]          # cinto com caveira
    # cabeça
    if cai<.95:k=int(round(max(0,min(1,olho))*4));em(o,EL[k],sx+3+cai*18,om-8+cai*34,-lean*14-cai*64,50,66)
    if fe and cai<.6:lado_do_escudo()
    # braço da espada, por cima
    if rastro:arco_de_luz(o,sx+22,om+10,150,rastro[0],rastro[1],pal('5a1ca0 a050f0 e0b0ff ffffff'),34)
    if cai<.6:
        (ex,ey),(px,py)=junta2(sx+27,om+10,D_[0],D_[1],34,32);u=math.radians(D_[1]);em(o,LA,px+math.cos(u)*5,py+math.sin(u)*5,-(D_[1]-90+G_),24,18);braco(sx+27,om+10,D_,True)
        b=Barro(W,H);b.bola(sx+28,om+7,17.5,15,rz=15);b.bola(sx+34,om+9,3.4,3.8,rz=1) if False else None;b.cava(sx+24,om+8,3.6,3.8,8);b.cava(sx+35,om+8,3.2,3.6,8);b.cava(sx+30,om+14,1.6,2,4);[b.tubo([(sx+22+k*4.6,om+19,2.4),(sx+22+k*4.6,om+24,1.6)],z=10,k=.6) for k in range(4)];[b.tubo([(sx+28+k*13,om-3,4.4),(sx+28+k*21,om-11,3),(sx+28+k*20,om-20,.9)],z=6,k=2) for k in (-1,1)];cola_(o,b,OS,53,amb=.20)      # ombreira de caveira
    elif cai:
        em(o,LA,CX+66,PE-8,-86,24,60);em(o,ES,CX-58,PE-14,0,38,38) if cai>.7 else None
    o[PE:]=0;return o
def anims():
    A_={};pis={5:.45,6:.0,7:.5};A_['idle']=[quadro(i/12,(62+2*s_(i/12),18+3*s_(i/12)),-6+2*s_(i/12),(132,72+3*s_(i/12,.3)),0,.03*s_(i/12),.06*s_(i/12),pis.get(i,1.)) for i in range(12)]
    A_['attack']=[quadro(i/10,d,g,e,0,l,a,1.,p,c,rastro=r) for i,(d,g,e,l,a,p,c,r) in enumerate((((40,-20),-10,(116,60),0,.1,0,0,None),((-10,-70),-20,(120,70),-.2,.2,0,.3,None),((-60,-120),-30,(126,80),-.4,.3,-.2,.6,None),((-84,-146),-36,(130,86),-.5,.4,-.3,.8,None),((-90,-154),-40,(132,88),-.55,.45,-.3,.8,None),((-92,-157),-42,(132,88),-.55,.5,-.3,.8,None),((-30,-40),-10,(140,110),.3,.3,.6,-.4,(-150,-34)),((34,42),10,(150,130),.8,.6,1.,-1.,(-128,54)),((40,52),14,(148,126),.75,.6,1.,-.8,(-30,66)),((52,30),0,(126,80),.3,.3,.5,-.2,None)))]
    # bate o escudo no chão e chama a plateia
    A_['attack2']=[quadro(i/10,d,g,e,s,l,a,1.,p,c,fe=i in range(2,9)) for i,(d,g,e,s,l,a,p,c) in enumerate((((62,20),-6,(120,50),0,0,0,0,0),((74,36),0,(80,-20),0,-.1,.0,0,.2),((88,50),4,(10,-60),0,-.25,-.1,0,.4),((98,62),8,(-34,-80),0,-.35,-.2,0,.6),((100,64),8,(-44,-88),0,-.4,-.2,0,.6),((100,66),8,(-47,-90),0,-.4,-.2,0,.6),((80,50),4,(36,40),0,.3,.9,.4,-.8),((74,44),2,(42,48),0,.35,1.,.5,-.6),((70,38),0,(46,50),0,.25,.8,.4,-.3),((62,22),-4,(110,60),0,.1,.3,.2,0)))]
    A_['hurt']=[quadro(.1,(100,70),10,(140,110),0,-.5,.3,0.,-.2,.6),quadro(.2,(80,44),4,(126,84),0,-.25,.15,.5,-.1,.3)]
    A_['death']=[quadro(.1+i*.03,(80+i*6,40+i*10),10,(130+i*4,96),0,-.3+i*.06,.4+i*.1,max(0,1-i*.3),0,.4,cai=max(0,(i-2)/6.)) if i<9 else quadro(.37,(120,120),10,(160,96),0,.2,1.2,0,0,.4,cai=1.) for i in range(10)]
    for i in range(6,10):A_['death'][i]=some(A_['death'][i],(i-5)/5.2,77,OL[2 if i%2 else 1],CX,PE-30,raio=170.)
    return A_
if __name__=='__main__':grava('q_campeao',anims(),W,H,CX,PE,olho=(CX+8,PE-150),largura=112,ritmo=((.6,7),(.6,6)),folha=sys.argv[1] if len(sys.argv)>1 else None,alto=172)
