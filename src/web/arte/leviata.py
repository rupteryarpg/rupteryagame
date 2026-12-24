#!/usr/bin/env python3
"""Leviatã Pálido, chefe da quest O Barqueiro sem Rio: uma serpente do fundo, branca de nunca ter visto sol. Sai da areia, volta a entrar e sai de novo; por baixo da pele correm luzes.
  python3 arte/leviata.py [folha.png]"""
from chefe_kit import *
W,H,CX,PE=460,290,176,272
PA=pal('14283c 2e4e64 5c8494 96b8b8 ccdccc f0f4e2 ffffff');BA=pal('3a4450 74807c b0b09c dcd4b4 f8f0d4');NA=pal('082038 0e4870 1a86a8 48c4d0 a0f0e8 ecfffa');BO=pal('1c0818 541430 a02c50 dc6474 f8b0a4');AR=pal('1a3044 2c4a5a 4a6a70 748e88 a0ac96 c4c4a6 e0d8b8');yy,xx=grade(W,H);OL=pal('0a1c14 2c8c5c a0f0a0 f4fff0')
def corpo(o,P,seed,frente=True,luz=0.,t=0.,anel=11,escuro=0.,barriga=1):
    """tubo de pele com a barriga clara em gomos, escamas largas no dorso e as luzes que correm por baixo"""
    b=Barro(W,H);b.tubo(P,k=0);C=np.array(curva(P,14));L=np.concatenate([[0],np.cumsum(np.hypot(np.diff(C[:,0]),np.diff(C[:,1])))]);q=np.arange(0,L[-1],1.);C=np.stack([np.interp(q,L,C[:,i]) for i in range(3)],1);d,i=cKDTree(C[:,:2]).query(np.stack([xx.ravel(),yy.ravel()],1));d=d.reshape(H,W);i=i.reshape(H,W);T=np.gradient(C[:,:2],axis=0);T/=np.maximum(.01,np.hypot(T[:,0],T[:,1]))[:,None];v=((xx-C[i,0])*-T[i,1]+(yy-C[i,1])*T[i,0])/np.maximum(1,C[i,2])
    s=q[i];m=b.Z>-50;esc=np.abs(((s/13.+np.abs(v)*.9)%1)-.5);b.Z=np.where(m&(v<.35),b.Z-1.5*(esc>.42),b.Z);gomo=(s/7.5)%1;vb=v>.38;b.Z=np.where(m&vb,b.Z-1.5*(gomo<.16),b.Z);b.mat=np.where(m&vb&bool(barriga),1,0)
    c=pinta(b,[PA,BA],seed,amb=.20-escuro*.12,dif=.76,cont='06101c');m=c[...,3]>0
    # manchas de luz ao longo do flanco, que acendem em onda
    for k in range(int(L[-1]/19)):
        j=int(min(len(C)-1,12+k*19));x,y,r=C[j];n=(-T[j,1],T[j,0]);X=x+n[0]*r*.12;Y=y+n[1]*r*.12;a_=.35+.65*max(0,math.sin(6.283*(t*1.-k*.13)));a_=min(1,a_*.7+luz);R=max(1.6,r*.17);z=m&(((xx-X)*T[j,0]+(yy-Y)*T[j,1])**2/(R*1.5)**2+((xx-X)*-T[j,1]+(yy-Y)*T[j,0])**2/R**2<1);c[z,:3]=NA[4 if a_>.8 else 3 if a_>.5 else 2]
    z=c[...,3]>0;o[z]=c[z];return C,T
def barbatana(o,C,T,j0,j1,alto,seed,t,p=NA,n=9,cai=0.):
    """vela do dorso: raios finos com a pele esticada entre eles"""
    Q=[];B_=[]
    for k in range(n):
        u=k/(n-1);j=int(j0+(j1-j0)*u);x,y,r=C[j];nx,ny=T[j,1],-T[j,0];h=alto*(math.sin(3.14*min(1,u*1.1+.06))**.7)*(1+.06*s_(t,k*.11));tx,ty=T[j,0]*-.45*h,T[j,1]*-.45*h;B_.append((x+nx*r*.72,y+ny*r*.72));Q.append((x+nx*(r*.8+h)+tx,y+ny*(r*.8+h)+ty+cai*h))
    P=[];
    for k in range(n):
        P.append(Q[k])
        if k<n-1:P.append(((Q[k][0]+Q[k+1][0])/2*.72+(B_[k][0]+B_[k+1][0])/2*.28,(Q[k][1]+Q[k+1][1])/2*.72+(B_[k][1]+B_[k+1][1])/2*.28))
    pol=P+B_[::-1];d,_=cKDTree(np.array(B_)).query(np.stack([xx.ravel(),yy.ravel()],1));d=d.reshape(H,W);poligono(o,pol,p,.24+.62*np.clip(d/alto,0,1),seed,.3,6,cont='06101c')
    for a,b_ in zip(B_,Q):
        for i in range(40):x=a[0]+(b_[0]-a[0])*i/40;y=a[1]+(b_[1]-a[1])*i/40;X,Y=int(x),int(y);0<Y<H-1 and 0<X<W-1 and o.__setitem__((slice(Y,Y+1),slice(X,X+2)),[*PA[4],255])
def cabeca(boca=0.,olho=1.,luz=0.):
    """cabeça comprida de enguia com guelras em leque, dentes finos e a isca acesa. Pescoço em (40,78)"""
    w,h=176,150;o=vazio(w,h);Y,X=grade(w,h);cx,cy=40,78;ab=boca*27
    b=Barro(w,h);b.tubo([(cx+12,cy+7,17),(cx+46,cy+12+ab*.45,11.4),(cx+84,cy+13+ab*.95,7.4),(cx+106,cy+10+ab*1.15,4)],k=4);c=pinta(b,PA,5,amb=.10,dif=.70,cont='06101c');z=c[...,3]>0;o[z]=c[z]
    if boca>.12:P=[(cx+16,cy+2),(cx+60,cy),(cx+104,cy+2),(cx+104,cy+8+ab*1.05),(cx+70,cy+8+ab*.70),(cx+34,cy+8+ab*.36)];poligono(o,P,BO,.24+.5*np.clip((X-cx-20)/90,0,1)*.6,9,.4,9,cont=None);z=np.hypot((X-cx-60)/26.,(Y-cy-7-ab*.55)/(3+ab*.10))<1;o[z&(o[...,3]>0),:3]=BO[3]
    for k in range(9):                                                                                     # dentes de baixo
        x=cx+38+k*7.6;y=cy+7+ab*(.36+.075*k)*1.02;l=6+(k%3)*3
        if boca>.05:b=Barro(w,h);b.tubo([(x,y+3,2.4),(x+1.5,y-l,.7)]);c=pinta(b,BA,3,amb=.5,cont='14101c');z=c[...,3]>0;o[z]=c[z]
    b=Barro(w,h);b.tubo([(cx-14,cy+2,20),(cx+18,cy-6,22),(cx+56,cy-4,15.4),(cx+92,cy-1,10),(cx+112,cy+2,5)],k=4);b.tubo([(cx+8,cy-22,8),(cx+36,cy-19,8),(cx+58,cy-12,5)],k=5,z=6);b.cava(cx+36,cy-10,8.6,6.8,9);b.cava(cx+100,cy-3,2.6,1.8,4)
    for k in range(3):b.cava(cx+2-k*9,cy+4,2.2,11,5,ang=.25)
    m0=b.Z>-50;b.mat=np.where(m0&(Y>cy+4.5+(X-cx)*.01)&(X>cx+14),1,0);c=pinta(b,[PA,BA],7,amb=.20,dif=.78,cont='06101c');z=c[...,3]>0;o[z]=c[z]
    for k in range(11):                                                                                    # dentes de cima, compridos e desiguais
        x=cx+36+k*7;y=cy+9-abs(k-5)*.5-(k>7)*2;l=5+((k*5)%4)*3+boca*4;b=Barro(w,h);b.tubo([(x,y-2,2.5),(x+1.2,y+l,.7)]);c=pinta(b,BA,3,amb=.5,cont='14101c');z=c[...,3]>0;o[z]=c[z]
    # olho pequeno e aceso no fundo da cova
    ex,ey=cx+36,cy-10;q=((X-ex)/7.4)**2+((Y-ey)/5.6)**2<1;o[q,:3]=(4,12,20)
    if olho>.1:q=((X-ex)/4.6)**2+((Y-ey)/(3.8*olho))**2<1;o[q,:3]=OL[2];q=((X-ex)/4.6)**2+((Y-ey+1)/(2.2*olho))**2<1;o[q,:3]=OL[3];q=(np.abs(X-ex-.5)<1.)&(np.abs(Y-ey)<3.4*olho);o[q,:3]=OL[0]
    for k in range(3):                                                                                      # bigodes de luz
        b=Barro(w,h);b.tubo([(cx+94-k*20,cy+11+ab*(.9-.2*k),2.6),(cx+92-k*22,cy+24+ab-k*3,1.8),(cx+84-k*24,cy+36+ab-k*5,1.6)]);c=pinta(b,NA,3,amb=.3,cont='06101c');z=c[...,3]>0;o[z]=c[z];q=np.hypot(X-(cx+84-k*24),Y-(cy+37+ab-k*5))<3.4;o[q]=[*NA[4 if luz<.5 else 5],255]
    return o
def leque(o,x,y,g,seed,t,ab=1.):
    """guelra em leque atrás da cabeça"""
    R=30+10*ab;A=[g+(-46+23*k)*(.55+.45*ab)+3*s_(t,k*.13) for k in range(5)];P=[(x,y)];
    for k,a in enumerate(A):
        r=math.radians(a);l=R*(1-.10*abs(k-2));P.append((x+math.cos(r)*l,y+math.sin(r)*l))
        if k<4:r2=math.radians((a+A[k+1])/2);P.append((x+math.cos(r2)*l*.74,y+math.sin(r2)*l*.74))
    d=np.hypot(xx-x,yy-y);poligono(o,P,NA,.18+.70*np.clip(d/R,0,1),seed,.3,6,cont='06101c')
    for k,a in enumerate(A):
        r=math.radians(a);l=R*(1-.10*abs(k-2))
        for i in range(int(l)):X,Y=int(x+math.cos(r)*i),int(y+math.sin(r)*i);0<Y<H-1 and 0<X<W-1 and o.__setitem__((slice(Y,Y+1),slice(X,X+2)),[*PA[4],255])
def monte_(o,x,w,h,seed):
    """a areia que ele levanta ao sair"""
    b=Barro(W,H);[b.bola(x+(k-2)*w*.2,PE,w*.18+6,h*(1-.16*abs(k-2))+(k%2)*2,rz=9,k=6) for k in range(5)];c=pinta(b,AR,seed,amb=.24,dif=.70,cont='101c28');z=c[...,3]>0;z[PE:]=False;o[z]=c[z]
def quadro(t=0.,cab=(58,-150),ang=6,boca=.10,olho=1.,luz=0.,ab=1.,meio=(0,0),arco=0.,cauda=0.,afunda=0.):
    """cab: onde fica a cabeça em relação ao pé · ang: giro dela · meio: desvio do pescoço · arco: altura da corcova de trás · afunda: 0 a 1"""
    o=vazio(W,H);s=s_(t);d=afunda*150;hx,hy=CX+cab[0]+3*s_(t,.1),PE+cab[1]+4*s+d;mx,my=meio
    # ponta da cauda, lá atrás
    x0=CX-128;ty=PE-52-cauda*22+4*s_(t,.4)+d*.7;P=[(x0+16,PE+30,13),(x0+4,PE-10+d*.5,11),(x0-8+3*s_(t,.4),ty+14,7),(x0+8+6*s_(t,.45),ty-6,4)];C,T=corpo(o,P,61,luz=luz,t=t,escuro=.6);b=vazio(W,H);xk,yk=P[-1][0],P[-1][1];poligono(o,[(xk-3,yk+6),(xk+12,yk-24-cauda*6),(xk+17,yk-8),(xk+30,yk-14),(xk+18,yk+4),(xk+6,yk+9)],NA,.30+.5*np.clip((yk+4-yy)/28,0,1),63,.4,7,cont='06101c')
    # corcova
    ha=70+arco*26+3*s_(t,.25);P=[(CX-104,PE+34+d,20),(CX-96,PE-24+d,20),(CX-66,PE-ha+d,20),(CX-34,PE-26+d,21),(CX-24,PE+34+d,21)];C,T=corpo(o,P,65,luz=luz,t=t+.2,escuro=.35);barbatana(o,C,T,int(len(C)*.24),int(len(C)*.70),21,67,t,n=7);corpo(o,P,65,luz=luz,t=t+.2,escuro=.35)
    # pescoço
    P=[(CX+6,PE+36+d*.6,29),(CX+2+mx*.4,PE-34+d*.8+my*.3,28),(CX-20+mx,PE-88+d+my,25),(CX-2+mx*.8+(hx-CX)*.10,(PE-124+d+my)*.7+hy*.3,22),(hx-20,hy-2,19),(hx-4,hy,18)];V=vazio(W,H);C,T=corpo(V,P,69,luz=luz,t=t+.45);barbatana(o,C,T,int(len(C)*.22),int(len(C)*.90),30*(.8+.2*ab),71,t,n=10);z=V[...,3]>0;o[z]=V[z]
    leque(o,hx-14,hy+4,150+ang,73,t,ab)
    a=cabeca(boca,olho,luz);M=190;u=vazio(M*2,M*2);cola(u,a,M-40,M-78);u=gira(u,-ang);cola(o,u,int(round(hx-u.shape[1]/2)),int(round(hy-u.shape[0]/2)));leque(o,hx-10,hy+12,118+ang,75,t+.3,ab*.7)
    monte_(o,CX+4,108,17,81);monte_(o,CX-64-36,56,12,83);monte_(o,CX-32,52,11,85);monte_(o,x0+14,40,9,87);o[PE:]=0;return o
def anims():
    A_={};pis={4:.4,5:.0,6:.5};A_['idle']=[quadro(i/12,(56,-146),5+3*s_(i/12,.2),.12+.05*s_(i/12),pis.get(i,1.)) for i in range(12)]
    # recua o pescoço e dá o bote rente ao chão
    A_['attack']=[quadro(i/10,c,g,b,1.,l,a,m,.3*a,.4) for i,(c,g,b,l,a,m) in enumerate((((44,-152),0,.2,.1,1.,(-4,0)),((20,-162),-8,.4,.2,1.2,(-12,-4)),((-2,-168),-14,.7,.35,1.3,(-20,-6)),((-10,-170),-16,.9,.5,1.4,(-24,-8)),((-12,-171),-17,1.,.6,1.4,(-25,-8)),((-13,-172),-18,1.,.7,1.4,(-26,-8)),((66,-120),14,1.,.8,.8,(4,10)),((104,-58),20,.35,.6,.4,(20,30)),((100,-62),16,.10,.3,.6,(18,28)),((78,-112),8,.12,.1,.9,(6,8))))]
    # ergue a cabeça, junta luz na garganta e solta a água
    A_['attack2']=[quadro(i/10,c,g,b,1.,l,a,m,.5*a,.8) for i,(c,g,b,l,a,m) in enumerate((((54,-152),-2,.1,.2,1.,(0,0)),((46,-164),-14,.05,.4,1.1,(-4,-6)),((38,-174),-26,.05,.6,1.2,(-8,-10)),((34,-180),-34,.05,.8,1.3,(-10,-14)),((32,-182),-37,.10,.9,1.4,(-11,-15)),((32,-183),-38,.15,1.,1.4,(-11,-15)),((62,-160),-6,.9,1.,1.4,(4,-4)),((70,-154),4,1.,1.,1.3,(8,0)),((68,-154),4,.7,.6,1.1,(6,0)),((58,-150),4,.2,.2,1.,(2,0))))]
    A_['hurt']=[quadro(.1,(30,-150),-20,.55,0.,0,.5,(-14,0)),quadro(.2,(46,-150),-6,.3,.5,0,.8,(-6,0))]
    A_['death']=[quadro(.1+i*.04,(50+i*4,-150+min(i,5)*10),-10+i*7,.8-.07*i,max(0,1-i*.35),max(0,.5-i*.2),1-.08*i,(i*2,i*3),0,0,afunda=max(0,(i-3)/6.)**1.3) for i in range(10)];return A_
if __name__=='__main__':grava('q_leviata',anims(),W,H,CX,PE,olho=(CX+90,PE-156),largura=150,ritmo=((.6,7),(.6,6)),folha=sys.argv[1] if len(sys.argv)>1 else None,alto=180)
