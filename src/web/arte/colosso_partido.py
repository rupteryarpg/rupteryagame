#!/usr/bin/env python3
"""Colosso Partido, chefe da quest As Estátuas Andam: a estátua que alguém deixou pela metade. Nenhuma pedra encosta na outra; o que segura é a luz de ouro nas emendas.
  python3 arte/colosso_partido.py [folha.png]
Elmo de cavaleiro sem rosto, peito aberto em dois, ombreiras, mãos enormes e a espada partida. Quando a luz falha, cada pedra cai para o seu lado."""
from chefe_kit import *
W,H,CX,PE=360,332,176,312
PD=pal('181c26 2e3642 4c5866 74828e a0acb2 ccd4d2 f2f4ea');PE_=pal('1e1a20 38323a 5c5458 847c7c b0a89e d8d0c0 f6f0e0');LZ=pal('3a2008 84480c d08c1c f8c848 fff0a0 fffff0');yy,xx=grade(W,H)
def _p(fn,w,h,seed,p,**k):b=Barro(w,h);fn(b);b.pedra(seed,k.get('tam',18),k.get('alt',5.4),ach=1.1,fino=.06,junta=1.6);return b
_pinta=pinta
def pinta(b,P,seed,cont,tam=18,**k):
    """pedra lavrada: planos grandes, com a junta escura de 1 px e um fio claro embaixo dela"""
    a=_pinta(b,P,seed,cont=None,suave=.7,cav=.16,**k);m=nd.binary_erosion(a[...,3]>0,iterations=2);h,w=m.shape;j=m&(facetas(w,h,seed,tam,1.1)[1]<.72)&(ruido(w,h,8,8,seed+5)>.34);l=np.roll(j,1,0)&~j&m;a[l,:3]=np.clip(a[l,:3]*1.15+8,0,255).astype(np.uint8);a[j,:3]=(a[j,:3]*.5+P[0]*.3).astype(np.uint8);return contorna(a,cont)[1:-1,1:-1]
def luz(o,L,esp=1.6):
    """emendas acesas: riscos de ouro na pedra. L=[[(x,y)...]]"""
    h,w=o.shape[:2];Y,X=grade(w,h);m=np.zeros((h,w),bool);n=np.zeros((h,w),bool)
    for P in L:
        for (x0,y0),(x1,y1) in zip(P,P[1:]):
            q=max(1,int(math.hypot(x1-x0,y1-y0)*2));
            for i in range(q+1):x=x0+(x1-x0)*i/q;y=y0+(y1-y0)*i/q;d=np.hypot(X-x,Y-y);m|=d<esp;n|=d<esp+1.4
    a=o[...,3]>0;o[n&a,:3]=LZ[1];o[m&a,:3]=LZ[3];z=m&a&~np.roll(m,1,0);o[z,:3]=LZ[4];return o
def pecas_():
    P={}
    def elmo_(b):
        b.bola(34,30,25,25,rz=22);b.tubo([(34,34,23),(36,54,17)],k=6);b.chapa(forma(72,76,[(30,34),(62,32),(60,58),(42,66),(30,56)],3,.6,9),z=12,esp=12,chanfro=6,k=3)      # viseira
        b.tubo([(32,13,7),(17,11,7),(9,23,6),(7,38,3)],z=8,k=4,anel=(8,1.6))                                    # penacho de pedra
    b=_p(elmo_,72,76,31,PE_,tam=24,alt=3.);a=pinta(b,PE_,31,cont='14121a',tam=24,amb=.18);Y,X=grade(72,76)
    v=(np.abs(Y-41-(X-46)*-.05)<3.2)&(X>34)&(X<61);a[v&(a[...,3]>0),:3]=(10,8,14);P['fenda']=v
    for x in (40,46,52,57):z=(np.abs(X-x)<1.1)&(Y>49)&(Y<60)&(a[...,3]>0);a[z,:3]=PE_[0]
    P['elmo']=a
    def peito(b):b.chapa(forma(106,82,[(8,14),(34,5),(72,5),(98,14),(94,48),(74,74),(34,76),(14,50)],41,1.6,10),esp=24,chanfro=18);b.chapa(forma(106,82,[(20,18),(49,16),(47,42),(26,44)],43,1.,8),z=20,esp=6,chanfro=5);b.chapa(forma(106,82,[(62,16),(88,18),(82,44),(64,42)],45,1.,8),z=20,esp=6,chanfro=5)
    b=_p(peito,106,82,41,PD);a=pinta(b,PD,41,cont='10141c');Y,X=grade(106,82);racha=np.abs(X-56-7*np.sin(Y*.16)-(Y-40)*.10)<2.4;a[racha]=0;a=contorna(a,'10141c')[1:-1,1:-1];P['peito']=luz(a,[[(30,56),(38,44),(34,30)],[(80,60),(74,48),(84,34)]],1.1)
    def bacia_(b):b.bola(34,16,31,17,rz=18);b.chapa(forma(68,62,[(20,16),(48,16),(44,56),(34,60),(24,54)],5,1.,9),z=10,esp=6,chanfro=4);b.chapa(forma(68,62,[(4,14),(18,16),(18,44),(6,38)],7,1.,9),z=5,esp=6,chanfro=4);b.chapa(forma(68,62,[(50,16),(64,14),(62,38),(50,44)],9,1.,9),z=5,esp=6,chanfro=4)
    P['bacia']=pinta(_p(bacia_,68,62,51,PE_,tam=14,alt=4.6),tam=14,P=PE_,seed=51,cont='14121a')
    def ombro(b):b.chapa(forma(58,54,[(6,26),(16,6),(38,4),(53,20),(54,44),(30,50),(5,44)],61,1.4,9),esp=20,chanfro=14);b.chapa(forma(58,54,[(8,32),(52,30),(54,44),(30,50),(6,44)],63,1.,9),z=8,esp=15,chanfro=6)
    P['ombro']=pinta(_p(ombro,58,54,61,PE_,tam=16,alt=4.6),tam=16,P=PE_,seed=61,cont='14121a')
    def punho(b):
        b.chapa(forma(66,64,[(8,18),(56,16),(60,44),(48,56),(16,56),(6,44)],71,1.2,9),esp=18,chanfro=10)
        for k in range(4):b.tubo([(14+k*12,18,7.6),(12+k*12.4,32,7.8),(15+k*11.6,46,6.4)],z=13,k=2)
        b.tubo([(52,46,7.6),(38,51,7.4),(24,50,5.6)],z=16,k=2);b.tubo([(32,14,17),(32,2,15)],z=-2,k=4)
    a=pinta(_p(punho,66,64,71,PD,tam=15,alt=4.6),tam=15,P=PD,seed=71,cont='10141c');P['punho']=luz(a,[[(20,10),(30,14),(42,9)]],1.)
    def braco(b):b.tubo([(16,4,11),(17,24,14),(16,46,12)],k=2);b.chapa(forma(34,52,[(5,12),(29,12),(27,40),(7,40)],11,.8,8),z=9,esp=5,chanfro=3)
    P['braco']=pinta(_p(braco,34,52,81,PE_,tam=13,alt=4.6),tam=13,P=PE_,seed=81,cont='14121a')
    def coxa(b):b.tubo([(20,2,14),(20,26,16),(20,44,12)],k=2);b.bola(20,42,14,11,rz=16,z=4,k=3)
    P['coxa']=pinta(_p(coxa,40,56,91,PD,tam=14,alt=4.6),tam=14,P=PD,seed=91,cont='10141c')
    def bota(b):b.chapa(forma(54,52,[(8,2),(32,2),(35,26),(48,34),(52,50),(4,50),(5,26)],101,1.,9),esp=18,chanfro=9);b.chapa(forma(54,52,[(6,34),(50,36),(52,50),(4,50)],13,.8,9),z=6,esp=6,chanfro=3,k=3)
    a=pinta(_p(bota,54,52,101,PE_,tam=15,alt=4.6),tam=15,P=PE_,seed=101,cont='14121a');P['bota']=luz(a,[[(12,8),(20,12),(30,7)]],1.)
    def esp(b):b.chapa(forma(38,132,[(7,34),(31,34),(31,104),(25,112),(20,102),(13,118),(7,108)],15,.6,12),esp=8,chanfro=10,pot=1.);b.tubo([(19,2,4.6),(19,32,4.6)],k=1,z=2,anel=(5,1.4));b.tubo([(2,32,5),(19,35,6),(36,32,5)],z=4,k=2);b.bola(19,3,6.4,6.4,rz=7,z=3)
    a=pinta(_p(esp,38,132,111,PD,tam=26,alt=4.6),tam=26,P=PD,seed=111,cont='10141c');P['espada']=luz(a,[[(13,60),(20,72),(16,86),(23,98)]],1.)
    for a in P.values():                                                                                    # pedra que chega na borda da peça também fecha o contorno
        if a.ndim==3:
            for q in (a[0],a[-1],a[:,0],a[:,-1]):q[q[:,3]>0,:3]=(16,20,28)
    return P
PC_=pecas_()
def quadro(t=0.,solta=0.,luz_=1.,olho=1.,E=(0,0,0),D_=(0,0,0),corpo=(0,0),cab=(0,0,0),gira_=0.,cai=0.):
    """solta: quanto as pedras se afastam · E e D_: mão da espada e punho (dx, dy, giro) · cab: cabeça · gira_: as pedras rodam em volta do peito (radianos) · cai: 0 a 1, tudo no chão"""
    o=vazio(W,H);f=1+solta;bx,by=corpo;X0=CX+bx;Y0=PE-87+by+2.2*s_(t);L=[]
    def pe_(n,dx,dy,g=0,fase=0.,fr=0,viva=1.):
        x=X0+dx*f;y=Y0+dy*(f if dy<0 else 1+solta*.4)+2.*s_(t,fase)*(1-cai)
        if gira_:a=math.atan2(dy,dx)+gira_;r=math.hypot(dx,dy)*f;x=X0+math.cos(a)*r*1.12;y=Y0-8+math.sin(a)*r*.62
        L.append([fr,n,x,y,g])
    pe_('bota',-31,61,0,.0,1);pe_('bota',33,61,0,.0,1)
    pe_('bacia',0,26,0,.3,3);pe_('peito',0,-17,0,.0,4);pe_('ombro',-66,-38,5,.12,5);pe_('ombro',68,-38,-5,.62,5);pe_('elmo',8,-74+cab[1],cab[2],.35,6);L[-1][2]+=cab[0]
    ex,ey,eg=E;dx,dy,dg=D_;A=math.radians(eg+8);pe_('espada',-84+ex+math.sin(A)*34,15+ey+math.cos(A)*34,eg+8,.22,7);pe_('punho',-84+ex,15+ey,eg*.35,.22,8);pe_('punho',88+dx,17+dy,dg,.72,8)
    if cai:                                                                                               # cada pedra cai para o seu lado e fica
        r=random.Random(9)
        for q in L:a=PC_[q[1]];c=min(1,max(0,cai*1.5-r.random()*.45));q[2]+=(q[2]-X0)*.22*c+r.uniform(-6,6)*c;alvo=PE-min(a.shape[:2])*.40;q[3]=q[3]+(max(q[3],alvo-r.random()*12)-q[3])*c*c;q[4]+=r.uniform(-85,85)*c
    # fios de luz entre as pedras vizinhas
    N={}
    for q in L:N.setdefault(q[1],[]).append((q[2],q[3]))
    if luz_>.05 and cai<.5:
        R=[]
        def fio(a,b,s):
            r=random.Random(s+int(t*24));n=max(3,int(math.hypot(b[0]-a[0],b[1]-a[1])/5));p=a
            for i in range(1,n+1):
                u=i/n;q=(a[0]+(b[0]-a[0])*u+r.uniform(-4,4)*(u<1),a[1]+(b[1]-a[1])*u+r.uniform(-4,4)*(u<1))
                for k in range(8):x=p[0]+(q[0]-p[0])*k/8;y=p[1]+(q[1]-p[1])*k/8;X,Y=int(x),int(y);(1<Y<H-2 and 1<X<W-2) and (o.__setitem__((slice(Y-1,Y+3),slice(X-1,X+3)),[*LZ[2],255]),R.append((X,Y)))
                p=q
        P=N['peito'][0]
        for a,b,s in ((P,N['elmo'][0],1),(P,N['ombro'][0],2),(P,N['ombro'][1],3),(P,N['bacia'][0],4),(N['ombro'][0],N['punho'][0],7),(N['ombro'][1],N['punho'][1],8),(N['bacia'][0],N['bota'][0],9),(N['bacia'][0],N['bota'][1],10)):fio(a,b,s)
        for X,Y in R:o[Y:Y+2,X:X+2]=[*LZ[4 if luz_>.6 else 3],255]
        z=np.hypot(xx-P[0]-4,yy-P[1])<20*luz_+10*solta;o[z]=[*LZ[3],255];z=np.hypot(xx-P[0]-4,yy-P[1])<12*luz_+8*solta;o[z]=[*LZ[4],255]
    for fr,n,x,y,g in sorted(L,key=lambda q:q[0]):
        a=PC_[n]
        if n=='elmo':
            a=a.copy();v=PC_['fenda']&(a[...,3]>0)
            if olho>.05:Y,X=grade(a.shape[1],a.shape[0]);z=v&(((X-52)/(6.4*olho+1))**2+((Y-40.7)/2.6)**2<1);a[z,:3]=LZ[4];z=v&(((X-40.5)/(3.6*olho+.6))**2+((Y-41.2)/2.4)**2<1);a[z,:3]=LZ[3]
        if n in('coxa','bota','ombro','braco') and x>X0 and n!='bota':a=vira(a)
        if n=='punho' and x>X0:a=vira(a)
        if luz_<.9:                                                                                       # sem luz, a emenda apaga e vira pedra
            a=a.copy();q=(a[...,0]>200)&(a[...,2]<170)&(a[...,1]>120);a[q,:3]=(a[q,:3]*luz_+np.array((90,84,80))*(1-luz_)).astype(np.uint8)
        a=gira(a,g+(cai*0));cola(o,a,int(round(x-a.shape[1]/2)),int(round(min(y,PE-a.shape[0]/2)-a.shape[0]/2)))
    return o
def anims():
    A_={};pisca={8:.35,9:.0,10:.4};A_['idle']=[quadro(i/12,.03*s_(i/12),olho=pisca.get(i,1.)) for i in range(12)]
    # ergue a espada partida por cima da cabeça e crava
    A_['attack']=[quadro(i/10,sl,E=e,D_=d,corpo=c,cab=(0,0,g)) for i,(sl,e,d,c,g) in enumerate(((.0,(4,-20,-30),(0,0,0),(0,0),0),(.04,(6,-70,-80),(0,-4,0),(-3,-1),4),(.06,(30,-112,-140),(4,-8,0),(-5,-2),7),(.08,(42,-122,-165),(6,-10,0),(-6,-3),8),(.08,(44,-124,-168),(6,-10,0),(-6,-3),8),(.08,(44,-125,-170),(6,-10,0),(-6,-3),8),(.02,(118,-96,-235),(0,0,0),(4,1),-6),(-.02,(160,-2,58),(-8,4,0),(10,5),-9),(.0,(158,0,55),(-8,4,0),(9,4),-7),(.02,(60,-6,20),(0,0,0),(3,1),-2)))]
    # as pedras se soltam, rodam em volta da luz e voltam
    A_['attack2']=[quadro(i/10,sl,gira_=g,olho=1.) for i,(sl,g) in enumerate(((.06,0),(.16,0),(.24,-.12),(.30,-.30),(.32,-.36),(.34,.5),(.42,2.0),(.42,3.9),(.26,5.6),(.08,0)))]
    A_['hurt']=[quadro(.1,.16,luz_=.6,olho=0,corpo=(-5,0),cab=(-6,-2,12)),quadro(.2,.07,luz_=.85,olho=.5,corpo=(-2,0),cab=(-2,0,5))]
    A_['death']=[quadro(.1,.10*(i<3)+.02*i*(i<3),luz_=max(0,1-i*.28),olho=max(0,1-i*.4),cai=min(1,max(0,(i-1)/6.5)) if i>1 else 0.,cab=(0,0,i*2 if i<3 else 0)) for i in range(10)];return A_
if __name__=='__main__':grava('q_colosso',anims(),W,H,CX,PE,olho=(CX+16,PE-166),largura=130,ritmo=((.6,7),(.6,6)),folha=sys.argv[1] if len(sys.argv)>1 else None)
