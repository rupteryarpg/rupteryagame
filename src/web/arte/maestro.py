#!/usr/bin/env python3
"""Maestro sem Rosto, chefe da quest A Música que Prende: casaca comprida, cabeça lisa de porcelana e a batuta acesa. Os rostos dele giram em volta: são máscaras.
  python3 arte/maestro.py [folha.png]"""
from chefe_kit import *
import teatro as TE
W,H,CX,PE=330,276,150,256
CA=pal('0a0816 17122e 2a2150 453a7c 6c60a8 a094d0');FO=pal('1c0410 4a0c20 8c1c30 c43c40 ec7c60');OU=pal('2a1406 6a3c10 b07420 e4b044 fce49c fffce0');PO=pal('4a4460 8c84a0 c4bcc8 ece6e0 ffffff');LU=pal('24104a 5a30a0 9a6ce0 d4b4ff ffffff');PT=pal('06060e 101022 1e1e3c 34345c 565688');PA=pal('5c5068 a89ca4 dcd0bc f8f0dc');yy,xx=grade(W,H)
def masc(s,seed,ri):a=TE.mascara(s,seed,ri,p=pal('1e1830 6c6484 a49cb0 d4ccd0 f2ece6 ffffff'));return a
MS=[masc(.80,41,1),masc(.72,43,0),masc(.66,45,1),masc(.76,47,0),masc(.70,49,1)]
def cabeca(brilho=0.):
    """porcelana lisa: nem olho nem boca; só a luz passa por dentro quando ele rege. Cabelo preto puxado para trás"""
    b=Barro(58,66);b.bola(31,34,15.5,20.5,rz=17);b.bola(31,46,10,10,rz=14,k=6);a=pinta(b,PO,5,amb=.24,dif=.74,cont='1a1428');Y,X=grade(58,66);m=a[...,3]>0
    if brilho>.05:
        z=m&(np.abs(X-36-2.2*np.sin(Y*.35))<1.1)&(Y>18)&(Y<52);a[z,:3]=LU[3];z=m&(np.hypot((X-36)/8.,(Y-34)/13.)<brilho);a[z,:3]=LU[4]
    return a
def cabelo(o,x,y,t,vento=0.):
    """cabelo comprido penteado para trás: mechas com ponta, cada uma com o seu balanço"""
    b=Barro(W,H)
    for i,(x1,y1,l,g,f) in enumerate(((-15,26,52,4.6,.0),(-19,17,58,5.2,.2),(-21,7,56,5.4,.4),(-20,-4,50,5.2,.6),(-17,-13,42,4.8,.8))):
        w=3.2*s_(t,f)+vento*12;b.tubo([(x+13-i*2.4,y-15-min(i,3)*1.5,2.4),(x+1-i*1.5,y-21-min(i,3)*1.4+(4-i)*1.2,g+1.2),(x+x1*.72,y+y1*.6-9,g+1.),(x+x1-10-w*.4,y+y1+4,g*.86),(x+x1-l*.42-w,y+y1+l*.38,g*.5),(x+x1-l*.62-w*1.5,y+y1+l*.62+w*.3,.8)],z=i*2.2,k=1.4,fio=1.6,seed=5+i)
    c=pinta(b,PT,7,amb=.10,dif=.92,cont='04040a');z=c[...,3]>0;o[z]=c[z]
def quadro(t=0.,E=(150,96),B=(-20,-58),lean=0.,onda=0.,R=1.,giro=0.,luz=0.,sobe=0.,cai=0.,rastro=None,bat=None):
    """E: braço de trás (ombro, antebraço) · B: braço da batuta · R: distância das máscaras · giro: quanto elas rodaram · rastro: (de, até) do arco da batuta · cai: 0 a 1"""
    o=vazio(W,H);y0=PE-sobe;d=cai;bx=CX+lean*18;q=y0-88+d*46;om=y0-140+d*74;xh=bx+lean*16+d*10;M=[]
    for k,a in enumerate(MS):
        g=6.283*k/len(MS)+giro+.10*s_(t,k*.2);M.append((math.sin(g),a,bx+math.cos(g)*94*R,om+18+math.sin(g)*30*R-(k%2)*16*R+3*s_(t,k*.23)+(d*d*(PE-om-30)),(8*s_(t,k*.31)+d*60*(k%3-1))))
    def solta(s,a,x,y,g):
        a=gira(a,g);a=escurece(a,.62,(20,12,44)) if s<0 else a;poe(o,a,x,min(y,PE-a.shape[0]/2))
    for q_ in sorted(M,key=lambda q:q[0]):
        if q_[0]<0:solta(*q_)
    # pauta de música: fita que passa por trás e pela frente
    def pauta(frente):
        if d>.45:return
        for i in range(260):
            u=i/260;g=u*6.283*1.12+giro*.8+t*0;s=math.sin(g)
            if (s>=0)!=frente:continue
            x=bx+math.cos(g)*62*(.7+.3*R);y=y0-66-34*(u-.5)+s*13+3*s_(t+u);
            for l in range(5):
                Y=int(y+l*3-6);X=int(x)
                if 0<=Y<H and 0<=X<W:o[Y,X:X+2]=[*(LU[3] if luz>.4 else LU[2] if frente else LU[1]),255]
            if i%22==7:
                X,Y=int(x),int(y+(i*7%11)-6);o[Y-1:Y+3,X-2:X+3]=[*OU[4 if frente else 2],255];o[Y-9:Y,X+2]=[*OU[4 if frente else 2],255]
    pauta(False)
    # pernas finas, sapato de bico
    for k,(x,f) in enumerate(((-9,0),(11,1))):
        b=Barro(W,H);xk=bx+x*(1+d)+(4 if f else -5)*d*4;b.tubo([(bx+x*.6,q,8),(xk+(-2 if not f else 3),(q+y0)/2,6),(CX+x*1.2,y0-7,4.4)],k=1);p_=pinta(b,CA,11+k,amb=.10 if not f else .16);z=p_[...,3]>0;o[z]=p_[z]
        b=Barro(W,H);xs=CX+x*1.2;b.tubo([(xs-5,y0-5,5),(xs+6,y0-4,4.4),(xs+19,y0-3,2.2)],k=2);p_=pinta(b,PT,13,amb=.2);z=p_[...,3]>0;z[PE:]=False;o[z]=p_[z]
    def braco(a,s,frente,mao=True):
        (ex,ey),(px,py)=junta2(bx+s*17+lean*8,om+12,a[0],a[1],36,36);u=math.radians(a[1]);cu,su=math.cos(u),math.sin(u);b=Barro(W,H);b.tubo([(bx+s*15+lean*8,om+11,9.6),((bx+s*15+lean*8+ex)/2,(om+11+ey)/2,7.6),(ex,ey,6.8)],k=2,fio=1.4,seed=3);b.tubo([(ex,ey,6.8),((ex+px)/2,(ey+py)/2,6.4),(px-cu*4,py-su*4,8.2)],k=2.5,fio=1.4,seed=4);b.bola(ex,ey,6.2,6.2,rz=8.4,k=2)
        for q_ in (-1,0,1):b.cava(ex-cu*2+q_*3,ey-su*2+q_*2.4,5.6,1.3,2.6,ang=u+1.2+q_*.35)
        c=pinta(b,CA,21+s,amb=.20 if frente else .08);z=c[...,3]>0;o[z]=c[z];poligono(o,[(px-cu*6-su*9.4,py-su*6+cu*9.4),(px-cu*6+su*9.4,py-su*6-cu*9.4),(px-cu*1-(-su)*10.6,py-su*1-cu*10.6),(px-cu*1-su*10.6,py-su*1+cu*10.6)],OU,.58+.03*((yy-py)*-1),41,.3,7);poligono(o,[(px-cu*1-su*8.6,py-su*1+cu*8.6),(px-cu*1+su*8.6,py-su*1-cu*8.6),(px+cu*6+su*9.6,py+su*6-cu*9.6),(px+cu*4,py+su*4),(px+cu*6-su*9.6,py+su*6+cu*9.6)],PO,.62+.03*((yy-py)*-1),43,1.4,4);r=cu*6,su*6
        b=Barro(W,H);b.bola(px+r[0]*1.2,py+r[1]*1.2,6,5.6,rz=6);[b.tubo([(px+r[0]*1.3,py+r[1]*1.3,2.6),(px+r[0]*1.9+math.cos(u+v)*6,py+r[1]*1.9+math.sin(u+v)*6,1.5)],k=1,z=2) for v in (-.7,-.2,.3,.8)] if not frente else None;c=pinta(b,PO,25,amb=.26);z=c[...,3]>0;o[z]=c[z];return px+r[0]*1.3,py+r[1]*1.3
    # aba da casaca, com o forro vermelho
    if d<.8:
        for s,z0 in ((1,1),(-1,0)):
            w=onda*9+3*s_(t,.2*s);x0=bx-4+s*2;P=[(x0-15,q-20),(x0+16,q-20),(x0+16+s*3,q+16),(CX+s*13-9-w*.7,y0-34),(CX+s*17-21-w*1.2,y0-5-abs(w)*.4),(CX+s*12-27-w*1.1,y0-26),(x0-23-w*.3+s*2,q+18)];dob=np.abs(((xx-bx)*1.0+(yy-q)*(.30+.02*w)+2.4*np.sin(yy*.07))%12-6)/6.;poligono(o,P,CA if s<0 else FO,(.16+.46*dob if s<0 else .08+.40*dob)-.0012*(yy-q),31+s,.6,15)
            Q=[(CX+s*13-9-w*.7,y0-34),(CX+s*17-21-w*1.2,y0-5-abs(w)*.4),(CX+s*12-27-w*1.1,y0-26)]
            if s<0:
                for (ax,ay),(cx_,cy_) in zip(Q,Q[1:]):
                    for k in range(60):x=ax+(cx_-ax)*k/60;y=ay+(cy_-ay)*k/60-2;X,Y=int(x),int(y);o[Y-1:Y+2,X:X+2]=[*OU[3 if k%7 else 4],255]
    pe_=braco(E,-1,False)
    # corpo: peito de casaca, colete, lapela e botões de ouro
    b=Barro(W,H);b.tubo([(bx,q-4,14.5),(bx+lean*4,(q+om)/2+6,14),(bx+lean*9,om+16,21)],k=3);b.tubo([(bx-19+lean*9,om+12,9),(bx+lean*9,om+6,8),(bx+20+lean*9,om+12,9)],k=5,z=4);c=pinta(b,CA,27,amb=.18);m=c[...,3]>0;X=xx-bx-lean*9*np.clip((q-yy)/max(1,q-om),0,1)-4;v=np.clip((yy-om)/max(1,q-om),0,1.2)
    z=m&(np.abs(X)<(11*(1-v*.75)))&(yy>om+4)&(yy<q-6);c[z,:3]=PO[3];c[z&(np.abs(X)>(11*(1-v*.75))-2.4),:3]=OU[3];z2=z&(np.abs(X)<1.1);c[z2,:3]=PO[1];z=m&(np.abs(yy-q+4)<4)&(np.abs(X)<18);c[z,:3]=FO[2];z=m&(np.abs(yy-q+6.4)<1)&(np.abs(X)<18);c[z,:3]=FO[3]
    for s in (-1,1):
        for k in range(3):z=m&(np.hypot(X-s*12,yy-(q-10-k*11))<1.9);c[z,:3]=OU[4]
    z=m&(np.hypot(X/7.,(yy-om-8)/4.)<1);c[z,:3]=FO[3];z=m&(np.hypot(X/3.,(yy-om-8)/3.)<1);c[z,:3]=OU[4];z=c[...,3]>0;o[z]=c[z]
    # saia da casaca por cima do quadril, aberta na frente, com a barra de ouro
    if d<.8:
        for s in (-1,1):
            w=onda*3;P=[(bx+s*2,q-9),(bx+s*16,q-10),(bx+s*22-w,q+10),(bx+s*15-w,q+21),(bx+s*6,q+7)];poligono(o,P,CA,.52-.02*np.abs(((xx-bx)*1.1+(yy-q)*.2*s)%11-5.5)*3-.10*(s>0)*0,51+s,.5,12)
            for k in range(40):u_=k/40;x=bx+s*(22-w)+(-s*7)*u_;y=q+10+11*u_;X,Y=int(x-s*2),int(y-2);o[Y:Y+2,X:X+2]=[*OU[3],255]
    # dragonas e gola alta
    for s in (-1,1):b=Barro(W,H);b.bola(bx+s*21+lean*9,om+8,9,5.4,rz=7);c=pinta(b,OU,29);z=c[...,3]>0;o[z]=c[z];[o.__setitem__((slice(int(om+12),int(om+17)),int(bx+s*21+lean*9+k_)),[*OU[3 if k_%4 else 4],255]) for k_ in range(-7,8,2)]
    poligono(o,[(xh-13,om+8),(xh-12,om-14),(xh-3,om-3),(xh+9,om-4),(xh+15,om-13),(xh+14,om+8)],CA,.42+.012*(xx-xh)*-1,33,.5,9)
    a=gira(cabeca(luz),-lean*20-d*55);poe(o,a,xh+1+d*16,om-22+d*14);cabelo(o,xh+4+d*18,om-22+d*18,t,onda*.5)
    # batuta e braço da frente
    if rastro:arco_de_luz(o,bx+18,om+12,112,rastro[0],rastro[1],LU,26)
    (ex,ey),(px,py)=junta2(bx+17+lean*8,om+12,B[0],B[1],36,36);u=math.radians(B[1]-12 if bat is None else bat);X0,Y0=px+math.cos(math.radians(B[1]))*9,py+math.sin(math.radians(B[1]))*9
    if d<.7:
        for i in range(-6,42):
            x=int(X0+math.cos(u)*i);y=int(Y0+math.sin(u)*i);w=2 if i<8 else 1
            if 1<y<H-3 and 1<x<W-3:o[y-1:y+w+1,x-1:x+w+1]=[*(OU[1]),255]
        for i in range(-6,42):
            x=int(X0+math.cos(u)*i);y=int(Y0+math.sin(u)*i);w=2 if i<8 else 1
            if 1<y<H-3 and 1<x<W-3:o[y:y+w,x:x+w]=[*(OU[3] if i<8 else PO[4]),255]
        tx,ty=X0+math.cos(u)*43,Y0+math.sin(u)*43;r=3.4+luz*4;z=np.hypot(xx-tx,yy-ty)<r+2;o[z]=[*LU[2],255];z=np.hypot(xx-tx,yy-ty)<r;o[z]=[*LU[3],255];z=np.hypot(xx-tx,yy-ty)<r*.55;o[z]=[*LU[4],255]
    braco(B,1,True);pauta(True)
    for q_ in sorted(M,key=lambda q:q[0]):
        if q_[0]>=0:solta(*q_)
    o[PE:]=0;return o
def anims():
    A_={};A_['idle']=[quadro(i/12,(150+6*s_(i/12),84+8*s_(i/12,.2)),(-14+10*s_(i/12),-62+22*s_(i/12,.12)),.02*s_(i/12),.4*s_(i/12),luz=.12+.10*s_(i/12),giro=.10*s_(i/12)) for i in range(12)]
    A_['attack']=[quadro(i/10,(150-g*10,84-g*20),b,l,w,luz=u,giro=.1*g,rastro=r) for i,(b,l,w,u,g,r) in enumerate((((-20,-66),0,0,.1,0,None),((-60,-96),-.2,.4,.2,.3,None),((-92,-120),-.35,.8,.35,.6,None),((-104,-134),-.42,1.,.5,.8,None),((-108,-140),-.45,1.1,.6,1,None),((-110,-143),-.45,1.1,.75,1,None),((-60,-50),0,.2,1.,.5,(-150,-52)),((24,36),.45,-1.,1.,0,(-140,38)),((36,48),.42,-.8,.5,0,(-40,52)),((8,-10),.15,-.3,.2,0,None)))]
    A_['attack2']=[quadro(i/10,e,b,l,w,R=r,giro=g,luz=u) for i,(e,b,l,w,r,g,u) in enumerate((((150,90),(-14,-60),0,0,1.,0,.1),((140,60),(20,40),.1,.2,.86,-.1,.2),((120,40),(50,110),.15,.3,.70,-.25,.35),((112,30),(62,130),.18,.3,.58,-.4,.5),((110,26),(66,136),.18,.3,.52,-.5,.65),((160,200),(20,-20),-.1,0,.9,.1,.9),((192,226),(-20,-52),-.25,-.6,1.32,.9,1.),((198,232),(-26,-58),-.28,-.8,1.42,1.7,1.),((180,200),(-20,-50),-.12,-.4,1.2,2.2,.5),((158,110),(-14,-60),0,0,1.02,2.5,.2)))]
    A_['hurt']=[quadro(.1,(170,120),(30,-10),-.5,-.8,1.12,luz=0),quadro(.2,(158,100),(4,-36),-.25,-.4,1.04,luz=.05)]
    A_['death']=[quadro(.1+i*.03,(150-i*6,84+i*3),(-14+i*12,-62+i*16),-.3+.08*i,-.4,1.1+.02*i,luz=max(0,.8-i*.2),cai=max(0,(i-2)/7.)**1.2,giro=i*.12) for i in range(10)]
    for i in range(6,10):A_['death'][i]=some(A_['death'][i],(i-5)/4.6,77,LU[3 if i%2 else 2],CX,PE-40)
    return A_
if __name__=='__main__':grava('q_maestro',anims(),W,H,CX,PE,olho=(CX+4,PE-162),largura=96,ritmo=((.55,7),(.55,6)),folha=sys.argv[1] if len(sys.argv)>1 else None,alto=184)
