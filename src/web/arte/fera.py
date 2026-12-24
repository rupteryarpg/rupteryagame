#!/usr/bin/env python3
"""Fera das Duas Luas, chefe da quest Noite de Duas Luas: lobo do tamanho de uma casa, com um chifre de cada lua. O lado de prata é frio e calmo; o de fogo acende quando ela se zanga.
  python3 arte/fera.py [folha.png]"""
from chefe_kit import *
W,H,CX,PE=420,280,196,262
PE_=pal('060a1c 101a3a 1e2e5c 34487e 5874a8 8cacd0 c8dcec');CR=pal('1a2444 3a4e7c 6c88b4 a4c0dc dcecf6 ffffff');FG=pal('3a0c18 8c2420 dc4c28 fc9440 ffd078 fff6c0');PR=pal('28345c 6478a4 a8bcd8 e0ecf8 ffffff');OS=pal('2a1e2e 6c5a60 b0a090 e4d8b8 fffaea');BO=pal('1c0818 541430 a02c50 dc6474');NA=pal('04040c 14142a 34345a');yy,xx=grade(W,H)
def cola_(o,b,p,seed,cont='03050e',corta=False,**k):
    c=pinta(b,p,seed,cont=cont,**k);z=c[...,3]>0
    if corta:z[PE:]=False
    o[z]=c[z];return z
def pelo(b,P,seed,l=10.,n=16,g=3.,vira_=1,z=4.,solto=0.,t=0.):
    """tufos ao longo de uma linha, com a ponta caindo para trás. P=[(x,y)]"""
    r=random.Random(seed);C=np.array(P,float);L=np.concatenate([[0],np.cumsum(np.hypot(np.diff(C[:,0]),np.diff(C[:,1])))])
    for i in range(n):
        u=(i+.5)/n*L[-1];x=np.interp(u,L,C[:,0]);y=np.interp(u,L,C[:,1]);j=min(len(C)-2,int(np.searchsorted(L,u)-1) if u>0 else 0);dx,dy=C[j+1]-C[j];q=math.hypot(dx,dy) or 1;nx,ny=dy/q*vira_,-dx/q*vira_;k=l*r.uniform(.7,1.25);w=solto*3*s_(t,i*.09);b.tubo([(x-nx*4,y-ny*4,g),(x+nx*k*.5-dx/q*k*.35,y+ny*k*.5-dy/q*k*.35,g*.8),(x+nx*k*.9-dx/q*k*.95-w,y+ny*k*.9-dy/q*k*.95+w*.4,.7)],z=z,k=1.4)
def cabeca(boca=.1,olho=1.,brilho=0.,t=0.,uiva=0.):
    """cabeça de lobo com os dois chifres em lua. Pescoço em (62,96)"""
    w,h=178,170;o=vazio(w,h);Y,X=grade(w,h);cx,cy=62,96;ab=boca*20
    def bota(b,p,seed,**k):c=pinta(b,p,seed,cont='03050e',**k);z=c[...,3]>0;o[z]=c[z];return z
    def chifre(dx,p,seed,esc,quente):
        b=Barro(w,h);b.tubo([(cx+18+dx,cy-24,8.6),(cx+6+dx,cy-46,8.6),(cx+12+dx,cy-68,7),(cx+32+dx,cy-82,4.6),(cx+54+dx,cy-84,1.2)],k=1,anel=(9,1.6));c=pinta(b,p,seed,cont='0a0610',amb=.20+.25*brilho*quente,dif=.80);z=c[...,3]>0;c[z,:3]=np.clip(c[z,:3]*esc,0,255).astype(np.uint8);o[z]=c[z]
    chifre(-14,PR,3,.80,0)
    b=Barro(w,h);b.tubo([(cx+4,cy-20,7),(cx-10,cy-34,5),(cx-20,cy-48,1.4)],k=2);bota(b,PE_,5,amb=.10)                                          # orelha de trás
    b=Barro(w,h);b.tubo([(cx+18,cy+12,14),(cx+44,cy+18+ab*.5,9),(cx+68,cy+17+ab,5.4),(cx+76,cy+15+ab,3)],k=3);bota(b,PE_,7,amb=.10,dif=.66)
    if boca>.1:poligono(o,[(cx+30,cy+4),(cx+78,cy+5),(cx+76,cy+12+ab),(cx+52,cy+15+ab*.7),(cx+30,cy+13+ab*.3)],BO,.30+.4*np.clip((X-cx-30)/50,0,1),9,.3,8,cont=None);z=((X-cx-58)/15.)**2+((Y-cy-12-ab*.75)/3.4)**2<1;o[z&(o[...,3]>0),:3]=BO[3]
    for k in range(5):
        x=cx+44+k*7;y=cy+12+ab*(.55+.10*k);l=(7,4,4,5,9)[k]*(.6+.4*min(1,boca*2))
        if boca>.12:b=Barro(w,h);b.tubo([(x,y+3,2.2),(x+.6,y-l,.7)]);c=pinta(b,OS,3,amb=.5,cont='14101c');z=c[...,3]>0;o[z]=c[z]
    b=Barro(w,h);b.bola(cx+12,cy-6,25,23,rz=22);b.tubo([(cx+24,cy-2,18),(cx+50,cy+1,11.6),(cx+76,cy+2,8),(cx+82,cy+1,6)],k=6,z=2);b.tubo([(cx+18,cy-18,6),(cx+36,cy-12,6.4),(cx+48,cy-7,3)],k=4,z=9);b.cava(cx+33,cy-6,7,4.6,8,.15);b.cava(cx+80,cy-1,2.6,2,4);b.cava(cx+56,cy+4,14,1.6,2.6,.05);bota(b,PE_,11,amb=.18)
    z=((X-cx-84)/5.4)**2+((Y-cy+1.5)/4.6)**2<1;o[z]=[*NA[1],255];z=((X-cx-83)/2.6)**2+((Y-cy+3.)/1.6)**2<1;o[z]=[*NA[2],255]
    for k in range(6):                                                                                                                  # dentes de cima
        x=cx+40+k*7.4;y=cy+8;l=(5,4,4,5,11,6)[k];b=Barro(w,h);b.tubo([(x,y-2,2.4),(x+.8,y+l,.7)]);c=pinta(b,OS,3,amb=.5,cont='14101c');z=c[...,3]>0;o[z]=c[z]
    # queixo e face de prata, o risco de fogo sobe do olho à testa
    b=Barro(w,h);pelo(b,[(cx+30,cy+14),(cx+14,cy+20),(cx-2,cy+18)],15,14,7,3.6,-1,4,.5,t);pelo(b,[(cx+6,cy+4),(cx-6,cy+12)],17,16,4,3.6,-1,8,.5,t);bota(b,CR,13,amb=.22)
    ex,ey=cx+33,cy-6;q=((X-ex)/7.6)**2+((Y-ey)/4.8)**2<1;o[q,:3]=NA[0]
    if olho>.1:q=(((X-ex)/6.)**2+((Y-ey-.4)/(3.8*olho))**2<1)&(Y>ey-3.4+(X-ex)*.22);o[q,:3]=FG[3];q&=Y>ey-1.;o[q,:3]=FG[4];q=(np.abs(X-ex-.6)<1.1)&(np.abs(Y-ey)<3.2*olho);o[q,:3]=NA[0]
    for (x0,y0),(x1,y1) in (((cx+36,cy-13),(cx+24,cy-24)),((cx+42,cy-12),(cx+56,cy-8)),((cx+44,cy-8),(cx+60,cy-3))):
        for i in range(26):x=int(x0+(x1-x0)*i/26);y=int(y0+(y1-y0)*i/26);o[y:y+2,x:x+2]=[*FG[4 if brilho>.4 else 3],255]
    b=Barro(w,h);b.tubo([(cx+12,cy-20,8),(cx-2,cy-36,6.4),(cx-10,cy-54,1.4)],k=2);b.cava(cx,cy-36,2.6,9,5,.35);bota(b,PE_,19,amb=.20)
    chifre(4,FG,21,1.,1.);return o
def quadro(t=0.,cab=(92,-104),ang=0,boca=.10,olho=1.,brilho=0.,corpo=(0,0),inc=0.,F=((0,0),(0,0)),T=((0,0),(0,0)),pata=None,cauda=0.,crina=0.,rastro=None,cai=0.):
    """cab: base da cabeça em relação ao pé · corpo: desvio do tronco · inc: garupa mais alta (+) ou peito mais alto (-) · F: patas da frente (perto, longe), T: de trás, cada uma (dx, quanto sai do chão) · cai: deita"""
    o=vazio(W,H);bx,by=CX+corpo[0],PE-78+corpo[1]+1.6*s_(t)+cai*44;ax,ay=bx-62,by+4-inc*16;fx,fy=bx+44,by-6+inc*18;hx,hy=CX+cab[0]+1.5*s_(t,.1),PE+cab[1]+2.4*s_(t,.08)+cai*62
    def perna(x,y,px,al,tras,perto,seed):
        P0=(x,y);pe_=(px,PE-7-al);b=Barro(W,H)
        if cai>.35:pe_=(px+(26 if not tras else 22)*cai,PE-7)
        if tras:j=((x+pe_[0])/2+17,(y+pe_[1])/2-2);c=((pe_[0]+x)/2-15,pe_[1]-23);b.tubo([(x,y,22),(j[0]-4,j[1]-4,15)],k=5);b.tubo([j+(11.5,),c+(7.4,)],k=4);b.tubo([c+(7.6,),(pe_[0]-3,pe_[1]-2,7.4)],k=3)
        else:j=((x+pe_[0])/2-8,(y+pe_[1])/2+2);b.tubo([(x,y,19),(j[0],j[1],11.6)],k=5);b.tubo([j+(11,),(pe_[0]-2,pe_[1]-10,7.8),(pe_[0]-2,pe_[1]-2,7.6)],k=3)
        cola_(o,b,PE_,seed,amb=.19 if perto else .06,dif=.76 if perto else .56);b=Barro(W,H);b.tubo([(pe_[0]-4,pe_[1]+1,7.4),(pe_[0]+8,pe_[1]+2,7.)],k=3);[b.bola(pe_[0]+4+k*5,pe_[1]+3,4.4,4.2,rz=6,z=3,k=1.5) for k in range(3)];cola_(o,b,CR,seed+1,corta=True,amb=.22 if perto else .08,dif=.74 if perto else .5)
        for k in range(3):b=Barro(W,H);b.tubo([(pe_[0]+9+k*4,pe_[1]+3,2.6),(pe_[0]+15+k*4,pe_[1]+6.4,.8)]);cola_(o,b,OS,seed+2,corta=True,amb=.42 if perto else .24)
        if tras is False and perto:b=Barro(W,H);pelo(b,[(j[0]-6,j[1]-10),(pe_[0]-8,pe_[1]-14)],seed+5,9,5,2.8,-1,3,.3,t);cola_(o,b,PE_,seed+3,amb=.16)
    # cauda de pelo comprido, com a ponta em brasa
    w=6*s_(t,.2)+cauda*10;b=Barro(W,H);Q=[(ax-10,ay-10,9),(ax-34,ay-22-w*.6,11),(ax-58,ay-16-w,13),(ax-78,ay-28-w*1.6,10),(ax-92,ay-48-w*1.8,2)];b.tubo(Q,k=2,fio=3.,seed=5);pelo(b,[(ax-30,ay-14-w*.6),(ax-56,ay-4-w),(ax-78,ay-20-w*1.6)],7,15,8,4,-1,4,1.,t);pelo(b,[(ax-34,ay-30-w*.6),(ax-60,ay-28-w),(ax-80,ay-38-w*1.6)],9,13,7,3.6,1,4,1.,t);c=pinta(b,PE_,23,amb=.16,cont='03050e');z=c[...,3]>0;q=z&(xx<ax-66+8*np.sin(yy*.5));l=np.clip((c[...,:3].astype(int).sum(-1)/110).astype(int),0,5);bo=c[...,:3].astype(int).sum(-1)<40;c[q,:3]=FG[np.clip(l+1,0,5)][q];c[q&bo,:3]=(42,8,16);o[z]=c[z]
    perna(ax+20,ay+8,CX-34+T[1][0],T[1][1],True,False,31);perna(fx+6,fy+12,CX+66+F[1][0],F[1][1],False,False,33)
    # tronco
    b=Barro(W,H);b.bola(ax+2,ay,33,31,rz=29,ang=.15);b.tubo([(ax,ay,28),(bx-14,by+2,27),(bx+18,by+1,32),(fx,fy,37)],k=10);b.bola(fx+4,fy+4,36,39,rz=33,k=8);b.tubo([(fx-2,fy-14,28),((fx+hx)/2,(fy+hy)/2-4,25),(hx-6,hy,20)],k=9);pelo(b,[(ax-22,ay-18),(ax,ay-29),(bx-14,by-25),(bx+16,by-30)],41,11,11,4,1,5,.6,t);pelo(b,[(ax+16,ay+26),(bx,by+25),(bx+28,by+32)],43,9,8,3.4,-1,5,.3,t);b.pedra(47,20,1.2,fino=.1,junta=.6);cola_(o,b,PE_,45,amb=.18)
    # marcas das duas luas no flanco: a cheia de prata e a de fogo minguante
    m=o[...,3]>0;X,Y=ax+40,ay-1;d=np.hypot(xx-X,yy-Y);z=m&(np.abs(d-11)<1.7);o[z,:3]=PR[4 if brilho<.5 else 4];X2=X+30;d=np.hypot(xx-X2,yy-Y-1);z=m&(d<12)&(np.hypot(xx-X2-6,yy-Y+2)>10.4);o[z,:3]=FG[4 if brilho>.4 else 3]
    for k in range(3):
        for i in range(16):x=int(ax-4+k*9+i*.5);y=int(ay-15+i*1.0+k*2);o[y:y+1,x:x+3]=[*PE_[5],255] if 0<=y<H else o[y:y+1,x:x+3]
    perna(ax-2,ay+10,CX-70+T[0][0],T[0][1],True,True,35)
    # crina de prata, que vira brasa na ponta quando ela se zanga
    b=Barro(W,H);k_=1+crina*.5
    for u0,l,n,s,g in (((0.,1.),24,9,51,5.2),((.05,.95),30,8,53,5.6),((.1,.9),22,8,55,5.)):
        a=(fx-24-6*(s==53),fy-20+12*(s==55)+4*(s==53));e=(hx+2-8*(s==55),hy-22+10*(s==55));P=[(a[0]+(e[0]-a[0])*v,a[1]+(e[1]-a[1])*v-9*math.sin(v*3.14)) for v in np.linspace(*u0,6)];pelo(b,P,s,l*k_,n,g,1,6+(s-51)*3,1.1+crina,t)
    pelo(b,[(hx+8,hy+24),((hx+fx)/2+20,(hy+fy)/2+30),(fx+30,fy+34)],57,17*k_,15,3.6,-1,8,.8,t);pelo(b,[(hx-2,hy+18),((hx+fx)/2+10,(hy+fy)/2+22),(fx+18,fy+34)],58,17*k_,14,3.6,-1,11,.8,t);pelo(b,[(hx-8,hy+9),((hx+fx)/2,(hy+fy)/2+12),(fx+8,fy+27)],59,17*k_,14,3.6,-1,14,.8,t);pelo(b,[(hx-15,hy-1),((hx+fx)/2-10,(hy+fy)/2+3),(fx-4,fy+16)],61,17*k_,13,3.6,-1,17,.8,t);pelo(b,[(hx-22,hy-10),((hx+fx)/2-20,(hy+fy)/2-6),(fx-16,fy+4)],62,17*k_,12,3.6,-1,19,.8,t)
    c=pinta(b,CR,49,amb=.18,dif=.80,cont='0a1024');z=c[...,3]>0;
    if crina>.2:n=fbm(W,H,14,10,63,2);q=z&(n+crina*.45-(xx-fx+40)/260>.74);l=np.clip(((c[...,:3].astype(int).sum(-1)-90)/140.).astype(int),0,4);l=l+((n+crina*.45-(xx-fx+40)/260>.96)*1);c[q,:3]=FG[np.clip(l,0,5)][q]
    o[z]=c[z]
    if pata is None:perna(fx-6,fy+16,CX+40+F[0][0],F[0][1],False,True,37)
    a=cabeca(boca,olho,brilho,t);M=230;u=vazio(M*2,M*2);cola(u,a,M-62,M-96);u=gira(u,-ang);cola(o,u,int(round(hx-u.shape[1]/2)),int(round(hy-u.shape[0]/2)))
    if pata is not None:                                                                                                                  # a patada passa na frente de tudo
        px,py=CX+pata[0],PE+pata[1];b=Barro(W,H);b.tubo([(fx-6,fy+14,19),((fx+px)/2-4,(fy+py)/2+(10 if py>fy else -8),12.6)],k=5);b.tubo([((fx+px)/2-4,(fy+py)/2+(10 if py>fy else -8),12),(px,py,9)],k=4);cola_(o,b,PE_,37,amb=.21);b=Barro(W,H);g=math.atan2(py-fy,px-fx);b.bola(px,py,11,10,rz=10);[b.bola(px+math.cos(g+v)*9,py+math.sin(g+v)*9,5.4,5.4,rz=7,z=3,k=2) for v in (-.7,0,.7)];cola_(o,b,CR,39,amb=.24)
        for v in (-.8,-.25,.3,.8):b=Barro(W,H);b.tubo([(px+math.cos(g+v)*12,py+math.sin(g+v)*12,3.2),(px+math.cos(g+v*.8)*24,py+math.sin(g+v*.8)*24+3,.8)]);cola_(o,b,OS,39,amb=.42)
    if rastro:
        for k in range(3):arco_de_luz(o,fx-14,fy+6,(118-k*17),rastro[0]+k*4,rastro[1]-k*3,(PR[1:],FG[2:],PR[1:])[k],11)
    o[PE:]=0;return o
def anims():
    A_={};pis={7:.45,8:.0,9:.5};A_['idle']=[quadro(i/12,(92,-108),2+1.5*s_(i/12,.2),.10+.05*s_(i/12),pis.get(i,1.),crina=.10+.08*s_(i/12)) for i in range(12)]
    A_['attack']=[quadro(i/10,c,g,b,1.,l,k,n,F=f,T=((0,0),(0,0)),pata=p,cauda=q,crina=l*.6,rastro=r) for i,(c,g,b,l,k,n,f,p,q,r) in enumerate((((88,-110),0,.2,.1,(0,0),0,((0,0),(0,0)),None,0,None),((74,-124),-8,.4,.3,(-6,-4),-.4,((0,0),(0,0)),(44,-66),.4,None),((58,-138),-14,.6,.4,(-12,-8),-.9,((0,0),(0,0)),(20,-122),.8,None),((52,-142),-16,.8,.5,(-15,-9),-1.1,((0,0),(0,0)),(4,-146),1.,None),((50,-143),-17,.9,.6,(-16,-9),-1.15,((0,0),(0,0)),(0,-150),1.,None),((50,-143),-17,.9,.7,(-16,-9),-1.15,((0,0),(0,0)),(-2,-151),1.,None),((84,-122),2,1.,.9,(4,-2),-.2,((0,0),(0,0)),(112,-104),0,(-120,-30)),((104,-92),14,1.,.9,(16,8),.7,((0,0),(4,0)),(126,-22),-.6,(-112,44)),((102,-94),12,.7,.5,(14,7),.6,((0,0),(4,0)),(118,-14),-.4,(-30,56)),((94,-106),4,.2,.2,(4,2),.1,((8,0),(0,0)),None,0,None)))]
    # senta nas patas de trás, ergue a cabeça e uiva: os chifres acendem
    A_['attack2']=[quadro(i/10,c,g,b,o_,l,k,n,cauda=q,crina=v) for i,(c,g,b,o_,l,k,n,q,v) in enumerate((((90,-108),4,.1,1.,.1,(0,0),0,0,.1),((90,-98),16,.1,1.,.2,(-2,2),.1,.3,.2),((88,-94),22,.15,.5,.35,(-3,4),.2,.5,.3),((80,-112),0,.3,.1,.5,(-5,1),-.2,.6,.5),((66,-130),-24,.5,.0,.7,(-8,-3),-.6,.8,.7),((56,-140),-42,.7,.0,.85,(-10,-5),-.8,1.,.9),((52,-144),-52,1.,.0,1.,(-11,-6),-.9,1.2,1.1),((51,-145),-54,1.,.0,1.,(-11,-6),-.9,1.3,1.2),((56,-140),-44,.8,.3,.8,(-10,-4),-.7,1.,.9),((82,-114),-6,.2,1.,.3,(-2,0),-.1,.3,.3)))]
    A_['hurt']=[quadro(.1,(74,-112),-14,.6,.0,0,(-8,3),-.2,crina=0),quadro(.2,(84,-110),-5,.3,.5,0,(-3,1),0.,crina=.05)]
    A_['death']=[quadro(.1+i*.03,(84+i*2,-108+i*2),-8+i*5,.7-.05*i,max(0,1-i*.35),max(0,.5-i*.12),(-4,2+i),0.,cai=min(1.,max(0,(i-1)/6.)**1.2),crina=max(0,.3-i*.05)) for i in range(10)]
    for i in range(7,10):A_['death'][i]=some(A_['death'][i],(i-6)/4.2,77,PR[3] if i%2 else FG[4],CX,PE-40,tinta_=(16,22,60),raio=230.)
    return A_
if __name__=='__main__':grava('q_fera',anims(),W,H,CX,PE,olho=(CX+125,PE-114),largura=170,ritmo=((.55,7),(.6,6)),folha=sys.argv[1] if len(sys.argv)>1 else None,alto=170)
