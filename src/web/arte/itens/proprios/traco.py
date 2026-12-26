"""Pincéis do desenho próprio de cada set: por cima do entalhe.py (relevo em 8x, luz de cima e da esquerda, 6 tons por material), com curva suave,
espelho, giro e vinco. Um ícone é uma função que recebe um D e vai pondo peças; quem tem z maior fica na frente."""
import os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.dirname(AQUI))
import numpy as np
from PIL import Image
import entalhe
from entalhe import Peca,N,S,X,Y,R,hx
from remodela import RAMPAS,original,remodela
from refeitos import GRAO
for k in ('outono','prata_lua','aco_azul','acafrao','raio','azul_real','branco'):
    r=RAMPAS[k];R.setdefault(k,np.array((r if len(r)==6 else [r[round(q*(len(r)-1)/5)] for q in range(6)]),np.uint8))
R.update({k:hx(v) for k,v in {
 'obsidiana':'0e0c1a 201e34 383656 58567e 8280a8 c0bedc','marmore':'2a2632 4c4854 787480 a8a4aa d2ced0 f6f4f0','rocha':'1e1a24 38323e 5c5460 88808a b4acb0 dcd6d4','musgo':'1a1c10 333a1e 555c30 7a8242 a3a862 c8ca8c',
 'rosada':'2a1218 5a2a30 94504c c47c6c e6ac94 fadcc8','pele_mar':'08202a 124250 226e7c 4ca4a8 92d4cc dcf6ec','palido':'3a3a4c 646478 9698a8 c4c8d0 e6eaea ffffff','abismo':'060a1c 0e1838 1a2c5c 2c4a88 5478b8 9cbce4',
 'ceu':'182a52 2c4e8a 4a7ec0 82b4e6 bcdcf8 f2fbff','pena':'4a2c10 8a5a20 c89440 ecc878 fbe8b8 fffaea','pele':'1c1412 38281e 5c4430 86684a b09070 dcc4a0','lobo':'16161e 2c2c38 4a4a58 70707e 9c9ca6 d0d0d4','urso':'180e0a 2e1c12 4c301e 704a2e 98704a c8a47a',
 'cinza':'16121a 2c262e 4a424a 6e646a 9a9090 ccc4c0','turquesa':'04222a 0a4a52 148088 3cc0bc 90ecdc e0fff6','vinho':'1a0612 380c24 5e163a 8c2a52 bc5476 eca4b0','petroleo':'081420 102a3c 1c465c 306c84 5ca0b0 a8d8dc','gosma':'0c2408 1c4a10 3a8a18 6cc42a b0f04c ecffb0',
 'folha':'142408 2c4810 507820 80a834 b4d45c ecf4a8','cobre':'2a0e0c 541e14 8c3c20 c0663a e89c64 fcd8a8','oliva':'16160a 2e2e14 4c4e22 727438 a09e5a d0cc90','lilas':'2a2044 4c3c74 7460a8 a08cd0 ccbcf0 f4ecff','negro':'06050c 0a0812 100d1a 171322 211b30 3a3450','carvao':'0e0c14 1c1822 2e2834 463e4c 665c6a 968c94'}.items()})
def giz(pts,n=6,fecha=True):
    """Curva de Catmull-Rom pelos pontos. Ponto com terceiro valor 1 é quina viva."""
    P=[(p[0],p[1]) for p in pts];q=[len(p)>2 and p[2] for p in pts];m=len(P);o=[]
    for i in range(m if fecha else m-1):
        a,b=P[i],P[(i+1)%m];pa=a if q[i] or (not fecha and i==0) else P[i-1];pd=b if q[(i+1)%m] or (not fecha and i==m-2) else P[(i+2)%m]
        for k in range(n):
            t=k/n;t2,t3=t*t,t*t*t;o.append(tuple(.5*(2*b0+(c0-a0)*t+(2*a0-5*b0+4*c0-d0)*t2+(3*b0-a0-3*c0+d0)*t3) for a0,b0,c0,d0 in ((pa[0],a[0],b[0],pd[0]),(pa[1],a[1],b[1],pd[1]))))
    if not fecha:o.append(P[-1])
    return o
def caixa(x0,y0,x1,y1):
    f=lambda v:int(np.clip(np.floor(v*S),0,N));return slice(f(y0),f(y1)+1),slice(f(x0),f(x1)+1)
def malha(pts):
    """Polígono só na caixa dele: devolve máscara e distância à borda na grade toda."""
    xs=[p[0] for p in pts];ys=[p[1] for p in pts];c=caixa(min(xs)-.3,min(ys)-.3,max(xs)+.3,max(ys)+.3);M=np.zeros((N,N),bool);D=np.zeros((N,N));x,y=X[c],Y[c]
    if not x.size:return M,D
    m=np.zeros(x.shape,bool);d=np.full(x.shape,99.);n=len(pts)
    for i in range(n):
        (x0,y0),(x1,y1)=pts[i],pts[(i+1)%n];dx,dy=x1-x0,y1-y0;L=dx*dx+dy*dy
        if L<1e-9:continue
        if y0!=y1:m^=((y0>y)!=(y1>y))&(x<dx*(y-y0)/dy+x0)
        t=np.clip(((x-x0)*dx+(y-y0)*dy)/L,0,1);d=np.minimum(d,np.hypot(x-x0-t*dx,y-y0-t*dy))
    M[c]=m;D[c]=np.where(m,d,0);return M,D
class D(Peca):
    def __init__(s):super().__init__();s.T=[(0,0,1,0,1)];s.dz=0;s.dt=0;s.B=[99,99,-99,-99]
    def mede(s,x,y,r=0):b=s.B;b[0]=min(b[0],x-r);b[1]=min(b[1],y-r);b[2]=max(b[2],x+r);b[3]=max(b[3],y+r)
    def poe(s,mask,z,mat,tom=0,**k):return super().poe(mask,z+s.dz,mat,tom+s.dt,**k)
    # --- lugar -----------------------------------------------------------------------------------------
    def em(s,x,y,e=1,g=0,f=1):s.T.append((x,y,e,np.deg2rad(g),f));return s
    def __enter__(s):return s
    def __exit__(s,*a):s.T.pop()
    def u(s,p):
        x,y=p[0],p[1]
        for (a,b,e,g,f) in reversed(s.T[1:]):x*=f*e;y*=e;x,y=a+x*np.cos(g)-y*np.sin(g),b+x*np.sin(g)+y*np.cos(g)
        return (x,y)
    @property
    def e_(s):
        k=1
        for t in s.T[1:]:k*=t[2]
        return k
    # --- formas ----------------------------------------------------------------------------------------
    def f(s,pts,mat,z=4,ch=1.5,al=1.5,t=0,b=.4,sm=0,esp=0,cheio=0,bd=None,parte=None,luz=False,tx=None):
        """Polígono com chanfro (ch largura, al altura). sm curva suave; cheio = almofada; bd=(material,largura) é a barra da beira; esp repete espelhado em x=16; tx é textura por ponto."""
        for q in ((0,1) if esp else (0,)):
            P=[((32-x[0] if q else x[0]),*x[1:]) for x in pts];P=giz(P) if sm else P;P=[s.u(x) for x in P];[s.mede(*x) for x in P];m,d=malha(P);k=max(.35,ch*s.e_);r=np.minimum(d/k,1);h=al*s.e_*(np.sqrt(np.maximum(0,1-(1-r)**2)) if cheio else r)
            tt=t if tx is None else t+tx(X,Y);a=s.poe(m,z+h,mat,tt,brilho=b,parte=parte,luz=luz)
            if bd:s.poe(m&(d<bd[1]),z+h+.7,bd[0],bd[2] if len(bd)>2 else .03,brilho=.6,luz=luz)
        return s
    def c(s,pts,r,mat,z=4,t=0,b=.4,esp=0,n=5,parte=None,aneis=None,luz=False,chato=1):
        """Tubo curvo pelos pontos; r é um raio ou a lista de raios nos pontos. aneis=(passo,largura,tom) risca atravessado."""
        rr=list(r) if isinstance(r,(list,tuple)) else [r]*len(pts);rr=[v*s.e_ for v in rr]
        for q in ((0,1) if esp else (0,)):
            P=[((32-x[0] if q else x[0]),*x[1:]) for x in pts];C=giz(P,n,False) if len(P)>2 else [x[:2] for x in P];C=[s.u(x) for x in C];rs=np.interp(np.linspace(0,1,len(C)),np.linspace(0,1,len(rr)),rr)
            s.n+=1;pt=parte or s.n;ac=0;[s.mede(*x,w) for x,w in zip(C,rs)]
            H=np.full((N,N),-99.);U=np.zeros((N,N))
            for (a,b_),r0,r1 in zip(zip(C,C[1:]),rs,rs[1:]):
                L=np.hypot(b_[0]-a[0],b_[1]-a[1])
                if L<1e-6:continue
                rm=max(r0,r1)+.3;cx=caixa(min(a[0],b_[0])-rm,min(a[1],b_[1])-rm,max(a[0],b_[0])+rm,max(a[1],b_[1])+rm);x,y=X[cx],Y[cx];ux,uy=(b_[0]-a[0])/L,(b_[1]-a[1])/L;u=np.clip((x-a[0])*ux+(y-a[1])*uy,0,L);w=np.hypot(x-a[0]-u*ux,y-a[1]-u*uy);rq=r0+(r1-r0)*u/L
                h=np.where(w<=rq,np.sqrt(np.maximum(0,rq*rq-w*w))*chato,-99.);g=h>H[cx];H[cx]=np.where(g,h,H[cx]);U[cx]=np.where(g,ac+u,U[cx]);ac+=L
            tt=t if aneis is None else t+aneis[2]*(((U/s.e_)%aneis[0])<aneis[1]);s.poe(H>-90,z+np.maximum(H,0),mat,tt,brilho=b,parte=pt,luz=luz)
        return s
    def o(s,x,y,r,mat,ry=None,z=4,k=1,t=0,b=.8,esp=0,g=0,luz=False,parte=None):
        """Bola ou elipse (g gira, em graus); k achata."""
        for q in ((0,1) if esp else (0,)):
            cx,cy=s.u((32-x if q else x,y));rx,r2=r*s.e_,(ry or r)*s.e_;s.mede(cx,cy,min(rx,r2));a=np.deg2rad(-g if q else g)+sum(v[3] for v in s.T);dx,dy=X-cx,Y-cy;u=dx*np.cos(a)+dy*np.sin(a);w=-dx*np.sin(a)+dy*np.cos(a);v=(u/rx)**2+(w/r2)**2;s.poe(v<=1,z+np.sqrt(np.maximum(0,1-v))*min(rx,r2)*k,mat,t,brilho=b,luz=luz,parte=parte)
        return s
    def a(s,x,y,r,g,mat,ry=None,z=4,t=0,b=.6,esp=0,arco=None):
        """Aro de raio r e meia grossura g. arco=(de,até) em graus (0 à direita, 90 embaixo)."""
        for q in ((0,1) if esp else (0,)):
            cx,cy=s.u((32-x if q else x,y));rx,r2,gg=r*s.e_,(ry or r)*s.e_,g*s.e_;s.mede(cx,cy,min(rx,r2)+gg);w=(np.hypot((X-cx)/rx,(Y-cy)/r2)-1)*min(rx,r2);m=np.abs(w)<=gg
            if arco:an=np.rad2deg(np.arctan2(Y-cy,(X-cx)*(-1 if q else 1)))%360;l,h=arco[0]%360,arco[1]%360;m&=((an>=l)&(an<=h)) if l<h else ((an>=l)|(an<=h))
            s.poe(m,z+np.sqrt(np.maximum(0,gg*gg-w*w)),mat,t,brilho=b)
        return s
    def st(s,x,y,R0,r0,n,mat,z=4,rot=-90,ch=1.4,al=1.6,t=0,b=.7,esp=0,luz=False):
        q=np.deg2rad(rot);P=[(x+np.cos(q+np.pi*k/n)*(R0 if k%2==0 else r0),y+np.sin(q+np.pi*k/n)*(R0 if k%2==0 else r0)) for k in range(2*n)];return s.f(P,mat,z,ch,al,t,b,esp=esp,luz=luz)
    def v(s,pts,w=.45,t=-.2,lado=.10,esp=0,sm=1):
        """Vinco: linha escura na superfície que já existe, com um fio claro do lado de baixo e da direita. Não muda a silhueta."""
        for q in ((0,1) if esp else (0,)):
            P=[((32-x[0] if q else x[0]),*x[1:]) for x in pts];C=giz(P,5,False) if sm and len(P)>2 else [x[:2] for x in P];C=[s.u(x) for x in C];d=np.full((N,N),99.)
            for a,b in zip(C,C[1:]):
                L=max(1e-9,(b[0]-a[0])**2+(b[1]-a[1])**2);u=np.clip(((X-a[0])*(b[0]-a[0])+(Y-a[1])*(b[1]-a[1]))/L,0,1);d=np.minimum(d,np.hypot(X-a[0]-u*(b[0]-a[0]),Y-a[1]-u*(b[1]-a[1])))
            ch=s.z>-90;l=np.roll(np.roll(d,round(.9*S),0),round(.9*S),1);s.t[ch&(l<=w)]+=lado;s.t[ch&(d<=w)]+=t-(lado if False else 0)
        return s
    def tom(s,pts,t,sm=1,esp=0):
        """Mancha de luz ou sombra na superfície que já existe."""
        for q in ((0,1) if esp else (0,)):
            P=[((32-x[0] if q else x[0]),*x[1:]) for x in pts];P=giz(P) if sm else P;m,_=malha([s.u(x) for x in P]);s.t[m]+=t
        return s
    def tira(s,pts,sm=0,esp=0):
        """Recorta: apaga o que está dentro."""
        for q in ((0,1) if esp else (0,)):
            P=[((32-x[0] if q else x[0]),*x[1:]) for x in pts];P=giz(P) if sm else P;m,_=malha([s.u(x) for x in P]);s.z[m]=-99.
        return s
    def gema(s,x,y,r,cor,metal=None,z=8,esp=0,ry=None):
        if metal:s.o(x,y,r+.85,metal,ry=(ry or r)+.85,z=z-1,k=.5,esp=esp)
        for q in ((0,1) if esp else (0,)):
            cx,cy=s.u((32-x if q else x,y));rr=r*s.e_;v=((X-cx)/rr)**2+((Y-cy)/((ry or r)*s.e_))**2;s.poe(v<=1,z+np.sqrt(np.maximum(0,1-v))*rr,cor,.06+.28*np.exp(-((X-cx-rr*.35)**2+(Y-cy-rr*.35)**2)/(rr*rr*.9)),brilho=1.1)
        return s
    def luzes(s,pts,mat,r=.8,z=20,t=.5,esp=0):
        for x,y in pts:s.o(x,y,r,mat,z=z,t=t,k=.1,esp=esp,luz=True)
        return s
# --- texturas: recebem X,Y e devolvem o tom ------------------------------------------------------------------------
def tx_escama(l=2.6,a=2.2,f=.26):
    def g(x,y):lin=np.floor(y/a);u=((x+(lin%2)*l/2)%l)/l*2-1;v=(y/a)%1;return f*(.5-v)+(-f*.9)*((v>.62-.0*u)&(np.abs(u)>.55))+(-f*.7)*(v>.86)
    return g
def tx_malha(l=1.55,f=.16):return lambda x,y:f*np.sign(np.sin(x*2*np.pi/l/1.3)*np.sin((y+np.floor(x/l)*.5)*2*np.pi/l/1.3))
def tx_grao(f=.05):return lambda x,y:f*GRAO
def tx_listra(ang,passo,f=-.14,larg=.3):
    c,k=np.cos(np.deg2rad(ang)),np.sin(np.deg2rad(ang));return lambda x,y:f*(((x*c+y*k)%passo)<passo*larg)
def tx_pelo(f=.16):return lambda x,y:f*np.sin(x*2.6+np.sin(y*1.3)*1.6+y*.9)*np.cos(y*1.5+x*.4)
def tx_soma(*t):return lambda x,y:sum(q(x,y) for q in t)
# --- enfeites de base ----------------------------------------------------------------------------------------------
def chifre(i,pts,r,mat='osso',z=6,anel=None,metal=None,esp=0,ponta=.35,passo=1.7,t=.02):
    i.c(pts,[r*(1-(1-ponta/r)*(k/(len(pts)-1))**1.1) for k in range(len(pts))],mat,z,t,.4,esp,aneis=(passo,.5,-.13))
    if metal:i.o(pts[0][0],pts[0][1],r+.45,metal,z=z+.5,esp=esp,b=.6)
def pena(i,a,b,l,mat,z=3,t=0,esp=0):
    """Pena de a (base) até b (ponta), com a raque marcada."""
    (ax,ay),(bx,by)=a,b;dx,dy=bx-ax,by-ay;q=np.hypot(dx,dy);ux,uy=dx/q,dy/q;px,py=-uy,ux;P=lambda u,w:(ax+dx*u+px*w*l,ay+dy*u+py*w*l)
    i.f([P(0,.35),P(.35,.95),P(.75,.85),(*P(1,0),1),P(.75,-.85),P(.35,-.95),P(0,-.35)],mat,z,l*.9,l*.55,t,.15,sm=1,esp=esp);i.v([P(.06,0),P(.86,0)],.26,-.16,.06,esp,0)
def asa(i,x,y,e,g,mat,z=3,n=5,f=1,osso=None,esp=0,larg=1.5,comp=11,abre=62,t=0):
    """Asa aberta: penas em leque a partir de (x,y), a mais longa em cima; e escala, g giro da pena de cima."""
    for k in range(n):
        an=np.deg2rad(g+f*abre*k/(n-1));L=comp*e*(1-.13*k);b=(x+np.cos(an)*L,y+np.sin(an)*L);a=(x+np.cos(an)*L*.12,y+np.sin(an)*L*.12);pena(i,a,b,larg*e,mat,z-.25*k,t-.035*k,esp)
    an=np.deg2rad(g);i.c([(x-np.cos(an)*.5*e,y-np.sin(an)*.5*e+1.2*e),(x+np.cos(an)*3.2*e,y+np.sin(an)*3.2*e-.2),(x+np.cos(an)*6.6*e,y+np.sin(an)*6.6*e-.3*e)],[1.8*e,1.5*e,.7*e],osso or mat,z+1,t+.04,.4,esp)
def chama(i,x,y,e=1,g=0,z=5,cores=('brasa','sol'),f=1,esp=0,t=0):
    F=[(0,3.6),(-2.4,2.4),(-3,-.2),(-2.2,-2.4),(-1.4,-1.6),(-1.2,-4.4),(.4,-7,1),(.7,-4),(1.7,-3),(2.1,-4.8,1),(3,-1.4),(3,1.2),(2,3)];G=[(0,2.8),(-1.5,1.6),(-1.4,-.4),(-.4,-1.4),(.1,-3.2,1),(.9,-1),(1.6,.4),(1.2,2.2)]
    for q in ((0,1) if esp else (0,)):
        with i.em(32-x if q else x,y,e,-g if q else g,-f if q else f):i.f(F,cores[0],z,1.8,1.6,.05+t,.3,sm=1);i.f(G,cores[1],z+1.8,1.2,.6,.16+t,.3,sm=1)
def cristal(i,x,y,h,l,g,mat,z=5,t=0,esp=0):
    """Cristal de seis lados em pé em (x,y), altura h, meia largura l, giro g (0 = para cima)."""
    for q in ((0,1) if esp else (0,)):
        with i.em(32-x if q else x,y,1,-g if q else g,-1 if q else 1):
            i.f([(-l,0),(-l*1.05,-h*.68),(-l*.1,-h),(-l*.1,0)],mat,z,.5,.4,.16+t,.7,parte=None);i.f([(-l*.1,0),(-l*.1,-h),(l*.55,-h*.86),(l,-h*.62),(l*.9,0)],mat,z+.05,.5,.4,-.14+t,.5)
def folha_(i,x,y,e,g,mat,z=5,t=0,esp=0,tipo='bordo',veio=1):
    """Folha: 'bordo' com cinco pontas, 'lanca' comprida. A ponta olha para cima com g=0."""
    P={'bordo':[(0,3),(-.5,2.2),(-3,2.6,1),(-2.4,1.2),(-4.6,.2,1),(-3,-.8),(-3.8,-2.8,1),(-1.6,-2),(0,-5.6,1),(1.6,-2),(3.8,-2.8,1),(3,-.8),(4.6,.2,1),(2.4,1.2),(3,2.6,1),(.5,2.2)],'lanca':[(0,3.6,1),(-1.7,1.4),(-1.9,-1.4),(0,-5.6,1),(1.9,-1.4),(1.7,1.4)]}[tipo]
    for q in ((0,1) if esp else (0,)):
        with i.em(32-x if q else x,y,e,-g if q else g,-1 if q else 1):
            i.f(P,mat,z,1.4,1.1,t,.25,sm=0 if tipo=='bordo' else 1)
            if veio:i.v([(0,3),(0,-4.4)],.3/max(.6,e),-.2,.05,0,0)
            if veio and tipo=='bordo':i.v([(0,1.6),(-3.4,-.2)],.26/max(.6,e),-.13,0,0,0);i.v([(0,1.6),(3.4,-.2)],.26/max(.6,e),-.13,0,0,0)
def caveira(i,x,y,e,mat='osso',olho='negro',z=8,luz=None,dentes=1):
    with i.em(x,y,e):
        i.f([(-4,-1.6),(-3.4,-4.4),(0,-5.6),(3.4,-4.4),(4,-1.6),(3.2,.8),(2.2,1.6),(2,3.6),(-2,3.6),(-2.2,1.6),(-3.2,.8)],mat,z,2.6,2.4,.02,.4,sm=1,cheio=1)
        for l in (-1,1):i.o(l*1.75,-.9,1.25,olho,ry=1.35,z=z+4,k=.1,t=-.1 if not luz else -.2);luz and i.o(l*1.75,-.8,.62,luz,z=z+5,k=.1,t=.4,luz=True)
        i.f([(0,.5),(-.6,1.6),(.6,1.6)],olho,z+4,.4,.2,-.1)
        if dentes:
            for q in (-1.1,0,1.1):i.v([(q,2.2),(q,3.6)],.26/max(.5,e),-.3,0,0,0)
def pelo(i,pts,mat,r=1.8,z=6,passo=1.5,comp=2.6,g=90,sem=0,t=0,esp=0,abre=24):
    """Tufos de pelo ao longo da linha, caindo na direção g (graus)."""
    C=giz(pts,8,False);ac=0;ult=-9;rn=np.random.default_rng(sem+7)
    for a,b in zip(C,C[1:]):
        ac+=np.hypot(b[0]-a[0],b[1]-a[1])
        if ac-ult>=passo:
            ult=ac;an=np.deg2rad(g+rn.uniform(-abre,abre));L=comp*rn.uniform(.75,1.2);i.c([(a[0]-np.cos(an)*r*.4,a[1]-np.sin(an)*r*.4),(a[0]+np.cos(an)*L*.55,a[1]+np.sin(an)*L*.55),(a[0]+np.cos(an+.25)*L,a[1]+np.sin(an+.25)*L)],[r,r*.72,.3],mat,z+rn.uniform(0,.8),t+rn.uniform(-.09,.09),.15,esp,n=3)
def paleta(im,n):
    """No máximo n cores: junta o par que menos muda o desenho. Cor rara e muito diferente (olho aceso, gema) fica."""
    a=np.array(im);v=a[...,3]>0;c,k=np.unique(a[v][:,:3],axis=0,return_counts=True);c=c.astype(float);k=k.astype(float);troca={}
    vivo=np.ones(len(c),bool);w=np.array([.55,.75,.45]);d=((c[:,None]-c[None])*w);d=(d**2).sum(-1)
    while vivo.sum()>n:
        cu=np.where(vivo[:,None]&vivo[None],np.minimum(k[:,None],k[None])*d,1e18);np.fill_diagonal(cu,1e18);x,y=np.unravel_index(cu.argmin(),cu.shape)
        if k[x]>k[y]:x,y=y,x
        troca[x]=y;vivo[x]=False;k[y]+=k[x]
    def fim(x):
        while x in troca:x=troca[x]
        return x
    for q in list(troca):a[v&(a[...,:3]==c[q]).all(-1),:3]=c[fim(q)]
    return Image.fromarray(a)
def assenta(im,teto=.15):
    """Tira ruído: pixel de dentro sem nenhum vizinho parecido passa para a cor do vizinho mais próximo, do que menos muda ao que mais muda, até o teto."""
    a=np.array(im).astype(int);al=a[...,3]>0;P=np.pad(al,1);dentro=al&P[:-2,1:-1]&P[2:,1:-1]&P[1:-1,:-2]&P[1:-1,2:];yy,xx=np.where(dentro);n=max(1,len(yy))
    for _ in range(60):
        s=[]
        for y,x in zip(yy,xx):
            v=a[max(0,y-1):y+2,max(0,x-1):x+2].reshape(-1,4);d=np.abs(v[:,:3]-a[y,x,:3]).max(-1)
            if (d<=40).sum()<=1:
                q=[(np.abs(a[y+j,x+i,:3]-a[y,x,:3]).sum(),y+j,x+i) for j,i in ((0,1),(0,-1),(1,0),(-1,0))];m=min(q);s.append((m[0],y,x,m[1],m[2]))
        k=len(s)-int(teto*n)
        if k<=0:break
        for _,y,x,j,i in sorted(s)[:max(1,k//2)]:a[y,x]=a[j,i]
    return Image.fromarray(a.astype(np.uint8))
def faz(f,folga=.35):
    """Desenha; se alguma ponta passa da casa de 32x32, encolhe e centra até caber."""
    i=D();r=f(i)
    if isinstance(r,Image.Image):return r
    a,b,x,y=i.B;m=.75
    if min(a,b)<m-folga or max(x,y)>32-m+folga:
        e=min(1,(32-2*m)/(x-a),(32-2*m)/(y-b));g=lambda lo,hi:(m-lo*e if lo*e<m else 32-m-hi*e if hi*e>32-m else 0) if (hi-lo)*e<32-2*m-.01 and e==1 else 16-(lo+hi)/2*e
        i=D();i.T.append((g(a,x),g(b,y),e,0,1));f(i)
    return assenta(paleta(i.imagem(),16))
