# Pincéis das salas de chefe (23/12/2026): Cume dos Ventos (cume.py), Caldeira Ancestral (caldeira.py) e Trono da Fenda (fenda.py).
# O marco de uma sala é uma peça colossal modelada num campo de altura (`Barro`): volumes que se fundem, furos e facetas recebem uma luz
# só, com sombra própria, e fecham em paleta curta. O piso usa o mesmo barro, com relevo baixo onde se luta e marcado nas beiras.
# A sala só aparece de x 254 a 1794 e o herói anda de 384 a 1664: `Sala` corta o resto, que não é desenhado nem pesa.
from ceus import *
from pecas import luz_,gasta,pisado,listras
ESQ,DIR=236,1812
def norma(v):v=np.array(v,float);return v/np.sqrt((v*v).sum())
def celulas(w,h,seed,tam,ach=1.,torto=.3,sorte=.9,fila=.86):
    """pedaços de forma livre: devolve os centros, o índice de cada ponto e a distância até a junta"""
    r=np.random.RandomState(seed);P=[];y=-tam
    while y<h/ach+tam:
        x=-tam*(1+r.rand())
        while x<w+tam:P.append((x+(r.rand()-.5)*tam*sorte,y+(r.rand()-.5)*tam*sorte));x+=tam*(.7+.7*r.rand())
        y+=tam*fila
    P=np.array(P);yy,xx=grade(w,h);t=max(6,tam*.7);wx=(fbm(w,h,t,t,seed+1,2)-.5)*tam*torto*2;wy=(fbm(w,h,t,t,seed+2,2)-.5)*tam*torto*2
    d,i=cKDTree(P).query(np.stack([(xx+wx).ravel(),((yy+wy)/ach).ravel()],1),k=2);d=d.reshape(h,w,2);return P,i.reshape(h,w,2)[...,0],d[...,1]-d[...,0]
def facetas(w,h,seed,tam,ach=1.,torto=.3):
    """planos quebrados: cada pedaço inclina para um lado. Devolve (altura, distância da junta)"""
    P,i,f=celulas(w,h,seed,tam,ach,torto);r=np.random.RandomState(seed+5);n=len(P);yy,xx=grade(w,h);a=r.rand(n)*6.283;g=.4+.6*r.rand(n)
    return ((xx-P[i,0])*np.cos(a)[i]+(yy/ach-P[i,1])*np.sin(a)[i])/tam*g[i]+(r.rand(n)[i]-.5)*.9,f
class Barro:
    """campo de altura: une volumes, fura, cava e pinta tudo com a mesma luz. mat escolhe a paleta de cada parte"""
    def __init__(s,w,h):s.w=w;s.h=h;s.yy,s.xx=grade(w,h);s.Z=np.full((h,w),-99.);s.mat=np.zeros((h,w),int);s.vao=np.zeros((h,w),bool)
    def une(s,z,m,k=0.,mat=0,cx=None):
        J=(slice(None),slice(None)) if cx is None else cx;A=s.Z[J];n=np.where(m,z,-99.);tem=A>-50
        if k:u=np.clip(.5+.5*(n-A)/k,0,1);r=np.where(m&tem,A*(1-u)+n*u+k*u*(1-u),np.maximum(A,n))
        else:r=np.maximum(A,n)
        s.mat[J]=np.where(m&(n>A),mat,s.mat[J]);s.Z[J]=r;return s
    def bola(s,x,y,rx,ry,rz=None,ang=0.,z=0.,k=0.,mat=0,pot=2.):
        c,q=math.cos(ang),math.sin(ang);X=((s.xx-x)*c+(s.yy-y)*q)/rx;Y=(-(s.xx-x)*q+(s.yy-y)*c)/ry;d=np.abs(X)**pot+np.abs(Y)**pot;return s.une(z+(rz or min(rx,ry))*np.sqrt(np.clip(1-d,0,1)),d<1,k,mat)
    def tubo(s,P,z=0.,ach=1.,k=0.,mat=0,anel=None,z1=None,fio=0.,seed=3):
        """volume comprido que segue a curva. anel=(passo, força): anéis de chifre · z1: altura na outra ponta · fio: estria ao longo"""
        C=np.array(curva(P,14));L=np.concatenate([[0],np.cumsum(np.hypot(np.diff(C[:,0]),np.diff(C[:,1])))]);t=np.arange(0,L[-1],.8);C=np.stack([np.interp(t,L,C[:,i]) for i in range(3)],1);R=C[:,2].max()+1
        x0,x1=max(0,int(C[:,0].min()-R)),min(s.w,int(C[:,0].max()+R)+2);y0,y1=max(0,int(C[:,1].min()-R)),min(s.h,int(C[:,1].max()+R)+2)
        if x1<=x0 or y1<=y0:return s
        J=(slice(y0,y1),slice(x0,x1));xx=s.xx[J];yy=s.yy[J];d,i=cKDTree(C[:,:2]).query(np.stack([xx.ravel(),yy.ravel()],1));d=d.reshape(xx.shape);i=i.reshape(xx.shape);r=C[i,2];v=z+(0 if z1 is None else (z1-z)*i/len(C))+ach*np.sqrt(np.clip(r*r-d*d,0,None))
        if anel:v=v+anel[1]*np.minimum(1,r/9)*np.abs(np.sin(i*.8*np.pi/anel[0]))**.7
        if fio:T=np.gradient(C[:,:2],axis=0);T/=np.maximum(.01,np.hypot(T[:,0],T[:,1]))[:,None];l=(xx-C[i,0])*-T[i,1]+(yy-C[i,1])*T[i,0];G=np.random.RandomState(seed).rand(int(len(C)/6)+14,64);v=v+fio*(nd.map_coordinates(G,[i*.8/22,l/2.4+30],order=1,mode='wrap')-.5)
        return s.une(v,d<r,k,mat,J)
    def chapa(s,m,z=0.,esp=8.,chanfro=5.,pot=.8,k=0.,mat=0,incl=(0,0)):
        """placa com a beira chanfrada; incl: quanto o plano sobe por px em x e y"""
        d=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1];return s.une(z+esp*np.clip(d/chanfro,0,1)**pot+incl[0]*(s.xx-s.w/2)+incl[1]*(s.yy-s.h/2),m,k,mat)
    def _oval(s,x,y,rx,ry,ang,pot=2.):c,q=math.cos(ang),math.sin(ang);return np.abs(((s.xx-x)*c+(s.yy-y)*q)/rx)**pot+np.abs((-(s.xx-x)*q+(s.yy-y)*c)/ry)**pot
    def fura(s,x,y,rx,ry,ang=0.,seed=1,pot=2.2,borda=3.,fundo=5.,m=None):
        """furo que atravessa a peça: a beira afunda e por ele se vê o que está atrás"""
        m=quebra(s._oval(x,y,rx,ry,ang,pot)<1,seed,1.6,7) if m is None else m;d=nd.distance_transform_edt(~m);s.Z=np.where(s.Z>-50,s.Z-fundo*np.exp(-d/borda),s.Z);s.vao|=m;return s
    def cava(s,x,y,rx,ry,prof,ang=0.,pot=2.):s.Z=np.where(s.Z>-50,s.Z-prof*np.sqrt(np.clip(1-s._oval(x,y,rx,ry,ang,pot),0,1)),s.Z);return s
    def soma(s,z):s.Z=np.where(s.Z>-50,s.Z+z,s.Z);return s
    def pedra(s,seed,tam,alt=6.,ach=1.4,fino=.3,junta=2.4,so=None):
        """quebra a superfície em planos grandes e lascas: o volume liso vira rocha"""
        z,f=facetas(s.w,s.h,seed,tam,ach);y,g=facetas(s.w,s.h,seed+9,max(5,tam*.38),ach*.9);v=z*alt-junta*(f<1.5)+y*alt*fino-junta*.4*(g<1.);return s.soma(v if so is None else np.where(so,v,0))
    def beira(s,seed,a=4,d=11):
        """entorta a silhueta, para ela não sair de compasso"""
        m=s.Z>-50;n=quebra(m,seed,a,d);i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);s.mat=s.mat[i[0],i[1]];s.Z=np.where(n,s.Z[i[0],i[1]],-99.);return s
    def pinta(s,P,seed=1,luz=(-.45,-.72,.53),amb=.16,dif=.80,cav=.22,grao=.07,mancha=.14,desce=0.,incl=.8,alcance=26,suave=.8,pont=.10,contorno=True,parede=3,neve=None,neve_em=.36,limpo=3,tom=None,neve_lisa=2.6):
        P=P if isinstance(P,(list,tuple)) else [P];h,w=s.h,s.w;M=s.Z>-50;i=nd.distance_transform_edt(~M,return_distances=False,return_indices=True);Z=s.Z[i[0],i[1]];Zs=nd.gaussian_filter(Z,suave);gy,gx=np.gradient(Zs);nz=1/np.sqrt(gx*gx+gy*gy+1);l=norma(luz);d=np.clip((-gx*l[0]-gy*l[1]+l[2])*nz,0,1);S=np.zeros((h,w),bool);B=bay(h,w)
        for k in range(2,alcance): # quem está mais alto faz sombra em quem está mais baixo
            dx,dy=int(round(-l[0]*k)),int(round(-l[1]*k))
            if abs(dx)>=w-1 or abs(dy)>=h-1:break
            A=np.full((h,w),-99.);A[max(0,dy):h+min(0,dy),max(0,dx):w+min(0,dx)]=s.Z[max(0,-dy):h-max(0,dy),max(0,-dx):w-max(0,dx)];S|=A-k*incl>Zs+1.2
        c=np.clip((Zs-nd.gaussian_filter(Z,5))/4.,-1,1);t=amb+dif*d*np.where(S,.42,1.)+cav*c+(fbm(w,h,7,5,seed,2)-.5)*grao*2+(fbm(w,h,90,60,seed+1,3)-.5)*mancha*2-desce*(s.yy/h-.5)
        if tom is not None:t=t+tom
        s.t=t;s.S=S;s.sobe=gy*nz;o=vazio(w,h);V=M&~s.vao
        for q,p in enumerate(P):
            z=V&(s.mat==q)
            if z.any():k=np.clip(np.floor(np.clip(t,0,.999)*len(p)+(B-.5)*pont),0,len(p)-1).astype(int);k=limpa(k,limpo) if limpo else k;o[z,:3]=p[k[z]]
        o[V,3]=255
        if neve is not None:
            G=np.gradient(nd.gaussian_filter(Z,neve_lisa));up=G[0]/np.sqrt(G[0]**2+G[1]**2+1);q=up+(fbm(w,h,22,10,seed+7,3)-.5)*.40-.10*S;z=nd.median_filter(V&(q>neve_em),5)&V;k=np.clip((.30+.62*d-.24*S+(fbm(w,h,12,6,seed+8,2)-.5)*.2)*len(neve),0,len(neve)-1).astype(int);o[z,:3]=neve[limpa(k)[z]];b=np.roll(z,1,0)&V&~z;o[b,:3]=(o[b,:3]*.66).astype(np.uint8)
        if s.vao.any()&bool(parede): # grossura da peça do lado de dentro do furo
            u=np.zeros_like(s.vao);u[parede:,parede-1:]=s.vao[:-parede,:w-parede+1];z=s.vao&~u&M;p=P[0];k=nd.distance_transform_edt(s.vao);o[z,:3]=p[np.clip(2-(k[z]/2).astype(int),0,2)];o[z,3]=255;V=V|z
        if contorno:b=V&~nd.binary_erosion(np.pad(V,1))[1:-1,1:-1];b[-1]=V[-1]&False;o[b,:3]=np.stack([p[0] for p in P])[np.minimum(s.mat,len(P)-1)][b]
        return o
def beira_acesa(a,cor_,de=(1,1),f=.75,esp=2,onde=None,seed=3):
    """luz que vem de trás: a beira virada para `de` acende em cor_, com falhas"""
    m=a[...,3]>127;h,w=m.shape;P=np.pad(m,esp+1);z=np.zeros((h,w))
    for k in range(1,esp+1):
        for dx,dy in ((de[0]*k,0),(0,de[1]*k),(de[0]*k,de[1]*k)):
            if dx or dy:v=P[esp+1+dy:esp+1+dy+h,esp+1+dx:esp+1+dx+w];z=np.maximum(z,np.where(m&~v,1-(k-1)/esp*.6,0))
    z=z*(fbm(w,h,18,14,seed,2)>.36)*f
    if onde is not None:z=z*onde
    o=a.copy();o[...,:3]=(a[...,:3]*(1-z[...,None])+pal(cor_)[0]*z[...,None]).astype(np.uint8);return o
def rocha_modelada(w,h,P,seed,p,tam=26,alt=7.,ach=.62,neve=None,extra=(),neve_em=.36,**k):
    """bico, garra ou costão: um tubo que segue P, quebrado em planos. extra: outros tubos que se fundem nele"""
    b=Barro(w,h);b.tubo(P,ach=ach)
    for Q in extra:b.tubo(Q,ach=ach,k=16)
    b.beira(seed+1,4,12).pedra(seed,tam,alt);return b.pinta(p,seed,neve=neve,neve_em=neve_em,**k)
def pedregulho(w,h,seed,p,neve=None,tam=15,alt=5.,**k):
    """pedra solta ou monte de pedras: volumes largos e facetados, com o pé reto escondido no chão"""
    r=random.Random(seed);b=Barro(w+4,h+3);n=2+w//34
    for i in range(n):q=(i+.5+r.uniform(-.25,.25))/n;R=w/n*r.uniform(.62,.95);A=h*r.uniform(.55,1.)*(.62+.38*math.sin(math.pi*q));b.bola(2+w*q,h+3,min(R,w*q+1,w-w*q+1),A,A*.8,k=6,pot=2.6)
    b.beira(seed+1,2.4,8).pedra(seed,tam,alt);return b.pinta(p,seed,neve=neve,**k)[:h+3]
def entulho(w,h,seed,p,tam=(12,28),n=None,**k):
    """monte de blocos lavrados que caíram: cada um virado para um lado, com quina e sombra"""
    r=random.Random(seed);W,H=w+10,h+6;b=Barro(W,H);n=n or int(w*h/95)+3;L=[]
    for i in range(n):
        u=r.uniform(-1,1);a=math.sqrt(max(0,1-u*u))*(.72+.28*math.sin(u*6+seed));y=r.random()**1.3;L.append((1-y,w/2+5+u*(w/2-8),H-3-y*a*(h-9)))
    for q,(z,x,y) in enumerate(sorted(L)):
        l,e=r.uniform(*tam)*(.7+.5*z),r.uniform(.50,.72);e*=l;a=r.uniform(-.55,.55);c,q_=math.cos(a),math.sin(a);P=[(x+i*l/2*c-j*e/2*q_,y+i*l/2*q_+j*e/2*c) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))];b.chapa(quebra(poligono(W,H,P),seed+q*3,1.1,5),z=q*3.2,esp=7,chanfro=3.4,incl=(r.uniform(-.24,.34),r.uniform(-.05,.40)))
    b.soma((fbm(W,H,9,7,seed+1,3)-.5)*3.2);o=b.pinta(p,seed,mancha=.10,alcance=14,**k);trinca(o,seed+3,p,max(2,w//24),comp=(5,14));return recorta(o)
# ---------- madeira e osso ----------
def tora(o,x0,y0,x1,y1,r,p,seed,arco_=0.,pontas=(1,2),k=.52):
    """tronco inteiro: casca em fios; ponta 1 = quebrada, com os anéis à mostra; 2 = lascada; 0 = escondida. A sombra cai em quem está atrás"""
    H,W=o.shape[:2];t=vazio(W,H);L=max(1.,math.hypot(x1-x0,y1-y0));ux,uy=(x1-x0)/L,(y1-y0)/L;nx,ny=-uy,ux;C=[(x0,y0,r),((x0+x1)/2+nx*arco_,(y0+y1)/2+ny*arco_,r*1.06),(x1,y1,r*.88)];rr=random.Random(seed)
    for q,(x,y),s,e in ((pontas[0],(x0,y0),-1,r),(pontas[1],(x1,y1),1,r*.88)):
        if q==2:
            for _ in range(3+int(e/3)):
                a=rr.uniform(-.9,.9);c=e*rr.uniform(1.0,2.6);tubo(t,[(x+nx*a*e*.7,y+ny*a*e*.7,e*.34),(x+ux*s*c+nx*a*e,y+uy*s*c+ny*a*e,.6)],p[2:],seed+_,fios=2)
    tubo(t,curva(C),p,seed,casca=.40,fios=5)
    for _ in range(int(L/46)): # toco de galho
        u=rr.uniform(.18,.82);s=rr.choice((-1,1));bx,by=x0+(x1-x0)*u+nx*arco_*4*u*(1-u),y0+(y1-y0)*u+ny*arco_*4*u*(1-u);c=r*rr.uniform(1.3,2.6);tubo(t,[(bx,by,r*.42),(bx+(nx*s+ux*.5)*c,by+(ny*s+uy*.5)*c,r*.22)],p,seed+_+9,fios=3)
    yy,xx=grade(W,H)
    for q,(x,y),e in ((pontas[0],(x0,y0),r),(pontas[1],(x1,y1),r*.88)):
        if q!=1 or e<2.4:continue
        a=((xx-x)*ux+(yy-y)*uy)/(e*.52);b=((xx-x)*nx+(yy-y)*ny)/e;d=np.hypot(a,b);z=d<1;q_=np.where(d>.80,2,np.where((d*e/1.9).astype(int)%2==0,len(p)-2,len(p)-3));q_=np.where(d*e<1.1,3,q_);t[z,:3]=p[q_[z].astype(int)];t[z,3]=255;b_=z&~nd.binary_erosion(z);t[b_,:3]=p[1]
    projeta(o,t[...,3]>0,3,5,k);cola(o,t,0,0);return o
def osso(o,x0,y0,x1,y1,r,p,seed,arco_=0.,cabo=1):
    """osso comprido com as cabeças nas pontas"""
    H,W=o.shape[:2];b=Barro(W,H);L=max(1.,math.hypot(x1-x0,y1-y0));ux,uy=(x1-x0)/L,(y1-y0)/L;nx,ny=-uy,ux;b.tubo([(x0,y0,r*1.05),((x0+x1)/2+nx*arco_,(y0+y1)/2+ny*arco_,r*.78),(x1,y1,r)],fio=1.2,seed=seed)
    if cabo:
        for x,y,s in ((x0,y0,-1),(x1,y1,1))[:cabo+1]:
            for q in (-1,1):b.bola(x+ux*s*r*.4+nx*q*r*.72,y+uy*s*r*.4+ny*q*r*.72,r*1.05,r*.92,k=1.5)
    a=b.pinta(p,seed,alcance=6,mancha=.05);projeta(o,a[...,3]>0,2,4,.55);cola(o,a,0,0);return o
def penona(h,seed,p,inc=.35,larg=.17,barras=.0,rala=.3):
    """pena do tamanho do herói, fincada: haste curva, barbas inclinadas com falhas do vento, penugem no pé e ponta na sombra"""
    w=int(h*(abs(inc)*1.0+.62))+8;o=vazio(w,h+2);r=random.Random(seed);x0=8+h*larg*.6;C=np.array(curva([(x0,h+1,1),(x0+inc*h*.20,h*.70,1),(x0+inc*h*.55,h*.36,1),(x0+inc*h*1.02,3,1)],20))[:,:2];L=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(C,axis=0).T))]);t=np.arange(0,L[-1],.5);C=np.stack([np.interp(t,L,C[:,i]) for i in (0,1)],1);yy,xx=grade(w,h+2)
    d,i=cKDTree(C).query(np.stack([xx.ravel(),yy.ravel()],1));d=d.reshape(xx.shape);i=i.reshape(xx.shape);T=np.gradient(C,axis=0);T/=np.maximum(.01,np.hypot(T[:,0],T[:,1]))[:,None];l=(xx-C[i,0])*-T[i,1]+(yy-C[i,1])*T[i,0];v=i/len(C);A=np.abs(l);U=np.clip((v-.17)/.83,0,1);g=h*larg*np.sin(np.pi*np.clip(U**.82,0,1))**.55*np.where(l>0,.88,1.12);b=i*.5-A*1.25;G=np.random.RandomState(seed).rand(400);q=G[(b/4.2).astype(int)%400];f=(b/4.2)%1
    m=(A<g)&(v>.17);m&=~((q>1-rala)&(f<.55)&(A>g*(.35+.4*G[(b/4.2+9).astype(int)%400])));t_=.66-.20*(l>0)-.20*(f<.22)+(q-.5)*.22-.34*np.clip((v-.80)/.2,0,1)+.12*np.clip((.36-v)/.2,0,1)
    if barras:t_=t_-.26*((np.sin(v*np.pi*2*barras)>.35)&(v>.3))
    n=len(p);o[m,:3]=p[np.clip((t_*n).astype(int),1,n-1)[m]];z=(A<1.05)&((v<.9));o[z&(v<.95),:3]=p[n-1];o[m|z,3]=255;z2=(A>=.5)&(A<1.4)&(l>0)&(v<.9)&m;o[z2,:3]=p[max(1,n//2-1)]
    for _ in range(9): # penugem
        a=r.randrange(int(len(C)*.13),int(len(C)*.24));x,y=C[a];s=r.choice((-1,1))
        for j in range(r.randrange(3,7)):X,Y=int(x+s*(j+1)),int(y+j*.5-1+r.random());o[min(h+1,max(0,Y)),min(w-1,max(0,X))]=[*p[n-2],255]
    return recorta(contorna(o,'%02x%02x%02x'%tuple(p[0])))
# ---------- corrente gigante ----------
def correntao(x0,y0,x1,y1,barriga,p,seed,elo=(21,12),esp=2.7,falta=0):
    """corrente de elos do tamanho da cabeça do herói, esticada de um ponto ao outro. Devolve (peça, x, y do canto)"""
    M=elo[1]+4;X=[min(x0,x1)-M,max(x0,x1)+M];Y=[min(y0,y1)-M,max(y0,y1)+M+abs(barriga)];W,H=int(X[1]-X[0]),int(Y[1]-Y[0]);b=Barro(W,H);L=math.hypot(x1-x0,y1-y0);n=max(2,int(L/(elo[0]*.74)));r=random.Random(seed);pt=lambda u:(x0+(x1-x0)*u-X[0],y0+(y1-y0)*u+4*u*(1-u)*barriga-Y[0])
    for k in range(n):
        u=(k+.5)/n;x,y=pt(u);a,b_=pt(u-.01),pt(u+.01);g=math.atan2(b_[1]-a[1],b_[0]-a[0])+r.uniform(-.10,.10);c,s=math.cos(g),math.sin(g);U=(b.xx-x)*c+(b.yy-y)*s;V=-(b.xx-x)*s+(b.yy-y)*c;l=elo[0]/2.
        if k%2:z=np.hypot(np.maximum(0,np.abs(U)-l+esp),V);m=z<esp*1.12;b.une(5+np.sqrt(np.clip(esp*esp*1.3-z*z,0,None)),m)
        else:
            R=elo[1]/2.-esp;z=np.abs(np.hypot(np.maximum(0,np.abs(U)-(l-R-esp)),V)-R);m=z<esp;b.une(np.where(np.abs(U)>l*.55,9,2)+np.sqrt(np.clip(esp*esp-z*z,0,None)),m)
    return b.pinta(p,seed,suave=.45,alcance=6,mancha=.10,cav=.10,limpo=0),int(X[0]),int(Y[0])
# ---------- restos de batalha ----------
OURO=pal('3a1a10 6e3812 a6621a d6942a f0be42 fae07e fff9d0');ACO=pal('0f1018 20232e 383d4a 565d6c 7c8593 aab2b9 e4e9e8');COURO=pal('120c12 281c22 443436 63494a 866a60 a98d7a d0b89c')
def espada(L,seed,ang=0.,guarda=OURO,larg=5):
    """espada fincada, com o punho para cima"""
    o=vazio(23,L);c=11;r=random.Random(seed);cabo=int(L*.24)
    for y in range(cabo,L):
        w=larg-(1 if y>L*.7 else 0)
        for x in range(w):o[y,c-w//2+x]=[*ACO[(5 if x==0 else 4 if x==1 else 3 if x<w-1 else 2)-(1 if (y*7+seed)%23<2 else 0)],255]
        if (y*5+seed)%31==3:o[y,c+w//2]=0
    for y in range(3,cabo-2):o[y,c-1:c+2]=[[*COURO[4 if y%3 else 2],255],[*COURO[3 if y%3 else 1],255],[*COURO[2],255]]
    for x in range(-7,8):y=cabo-2-(abs(x)>5);o[y:y+3,c+x]=[[*guarda[5 if x<3 else 4],255],[*guarda[3],255],[*guarda[2],255]]
    for y in range(0,4):
        for x in range(-1-(0<y<3),2+(0<y<3)):o[y,c+x]=[*guarda[5-y if x<1 else 3-y//2],255]
    a=contorna(o,'0c080d');return recorta(np.array(Image.fromarray(np.pad(a,((6,6),(16,16),(0,0)))).rotate(ang,Image.NEAREST))) if ang else recorta(a)
def elmo(seed,s=1.,p=ACO,crina=None):
    """elmo caído, do tamanho da cabeça de um gigante: calota, viseira com fresta e crista"""
    w,h=int(26*s),int(26*s);b=Barro(w+8,h+4);b.bola(w*.5+4,h*.52,w*.46,h*.50,9*s);b.bola(w*.40+4,h*.74,w*.42,h*.28,9*s,z=2,k=2);b.tubo([(w*.5+4,2,2*s),(w*.62+4,h*.2,2.4*s),(w*.66+4,h*.6,1.6*s)],z=8*s,k=2);a=b.pinta(p,seed,mancha=.1,alcance=8);yy,xx=grade(w+8,h+4)
    z=(np.abs(yy-h*.60-(xx-w*.4)*.08)<1.5*s)&(xx<w*.62+4)&(a[...,3]>0);a[z,:3]=pal('0a0608')[0];z=(np.abs(xx-w*.30-4)<1)&(yy>h*.60)&(a[...,3]>0)&(yy<h*.92);a[z,:3]=p[1];a[h:]=0;return recorta(a)
def brilhinhos(c,L,cores=('fae07e','fff9d0'),seed=3,por_s=8,n=22):
    """faísca que acende e some numa moeda, cada uma na sua vez. L=[(x,y)]"""
    o=vazio(7*n,7);p=pal(' '.join(cores))
    for q,e in enumerate((1,2,3,2,1)):
        for d in range(-e,e+1):o[3,q*7+3+d]=[*p[0 if abs(d)==e else 1],255];o[3+d,q*7+3]=[*p[0 if abs(d)==e else 1],255]
    c.quadros([(o,n,x,y,por_s,(x*7+i*5)%n) for i,(x,y) in enumerate(L)])
def rodape_de(w,h,seed,p,L):
    """primeiro plano escuro: pedras e destroços em silhueta, em poucos lugares, com um fio de luz em cima. L=[(peça, x, quanto desce)]"""
    o=vazio(w,h)
    for a,x,d in L:base(o,beira_acesa(troca(a,p,0,.92),'%02x%02x%02x'%tuple(p[-1]),(0,-1),.5,1),x,h+d,True)
    return o
# ---------- piso ----------
def funduras(h=CHAO+BARRA,de=.32,ate=.56):
    """achatamento do piso por linha: menor ao longe. Devolve a coordenada de profundidade de cada linha"""
    y=np.arange(h)-BARRA;a=de+(ate-de)*np.clip(y/150.,0,1);return np.cumsum(1/a)
def celulas_do_piso(w,h,seed,tam,torto=.25,sorte=.8,de=.32,ate=.56):
    """placas do chão em perspectiva: mais achatadas ao longe"""
    Y=funduras(h,de,ate);r=np.random.RandomState(seed);P=[];y=-tam
    while y<Y[-1]+tam:
        x=-tam*(1+r.rand())
        while x<w+tam:P.append((x+(r.rand()-.5)*tam*sorte,y+(r.rand()-.5)*tam*sorte));x+=tam*(.72+.66*r.rand())
        y+=tam*.86
    P=np.array(P);yy,xx=grade(w,h);V=np.broadcast_to(Y[:,None],(h,w));t=max(8,tam*.5);wx=(fbm(w,h,t,t*.5,seed+1,3)-.5)*tam*torto*2;wy=(fbm(w,h,t,t*.5,seed+2,3)-.5)*tam*torto*2;d,i=cKDTree(P).query(np.stack([(xx+wx).ravel(),(V+wy).ravel()],1),k=2);d=d.reshape(h,w,2);i=i.reshape(h,w,2)[...,0];return P,i,d[...,1]-d[...,0],xx-P[i,0],V-P[i,1]
def pinta_piso(Z,p,seed,amb=.30,dif=.42,luz=(-.42,-.62,.66),mancha=.16,grao=.05,forca=None,tom=None,suave=.6,pont=.10,junta=None):
    """relevo baixo em paleta fechada. forca: contraste por ponto (o miolo por onde se luta fica calmo)"""
    h,w=Z.shape;gy,gx=np.gradient(nd.gaussian_filter(Z,suave));nz=1/np.sqrt(gx*gx+gy*gy+1);l=norma(luz);d=(-gx*l[0]-gy*l[1]+l[2])*nz-l[2];d=d if forca is None else d*forca;t=amb+dif*d/.5+(fbm(w,h,150,52,seed+1,3)-.5)*mancha*2+(fbm(w,h,7,4,seed,2)-.5)*grao*2
    if tom is not None:t=t+tom
    k=limpa(np.clip(np.floor(np.clip(t,0,.999)*len(p)+(bay(h,w)-.5)*pont),0,len(p)-1).astype(int))
    if junta is not None:k=np.where(junta,np.minimum(k,1),k)
    o=vazio(w,h);o[...,:3]=p[k];o[...,3]=255;return o
def calmaria(w=LARG,h=CHAO+BARRA,seed=3,centro=84,meia=62,forte=1.,fraco=.42):
    """1 nas beiras, `fraco` no miolo onde o golpe é lido"""
    yy=np.arange(h)[:,None]-BARRA;c=centro+(linha(w,210,seed,3)-.5)*30;u=np.clip((np.abs(yy-c[None])-meia*.55)/(meia*.6),0,1);u=onda(u);return fraco+(forte-fraco)*u*(.75+.5*fbm(w,h,120,40,seed+1,2))
def mancha_de(o,m,p,seed,esp=2,sombra_=.62,tom=None):
    """camada baixa por cima do piso (neve, cinza): beira de cima acesa e sombra embaixo"""
    h,w=m.shape;m=nd.median_filter(m,5);s=np.roll(m,esp,0)&~m;s[:esp]=False;z=s&(o[...,3]>0);o[z,:3]=(o[z,:3]*sombra_).astype(np.uint8);d=nd.distance_transform_edt(m);t=.62+(fbm(w,h,40,12,seed,3)-.5)*.5+.10*np.clip(d/7,0,1)-(.22 if tom is None else tom)*(m&~np.roll(m,-2,0));t=np.where(m&~np.roll(m,1,0),t+.16,t);k=limpa(np.clip(t*len(p),0,len(p)-1).astype(int));z=m&(o[...,3]>0);o[z,:3]=p[k[z]];return o
# ---------- palco ----------
def sombra_do_pe(c,img=None,x=0,dy=0,k=(.58,.78),fundo=9,seed=3):
    """sombra de contato que segue o pé de verdade da peça, coluna por coluna, em dois tons. Sem img, vale para o plano inteiro"""
    H,W=c.terra.shape[:2];m=np.zeros((H,W),bool)
    if img is None:p=c.plano[HOR-BARRA:,:,3]>0;h=min(H,p.shape[0]);m[:h]=p[:h]
    else:a=vazio(W,H);base(a,img,x+MARGEM,dy+BARRA);m=a[...,3]>0
    tem=m.any(0);b=np.where(tem,H-1-m[::-1].argmax(0),-99);alto=nd.uniform_filter1d(m.sum(0).astype(float),9);f=np.clip(2+alto*.24,2,fundo)*(.55+.9*linha(W,17,seed,3));yy=np.arange(H)[:,None];b=nd.maximum_filter1d(b,3);d=yy-b[None];z=(d>-3)&(d<=f[None]*.5)&tem&(c.terra[...,3]>0);y=(d>f[None]*.5)&(d<=f[None])&tem&(c.terra[...,3]>0)
    c.terra[z,:3]=(c.terra[z,:3]*k[0]).astype(np.uint8);c.terra[y,:3]=(c.terra[y,:3]*k[1]).astype(np.uint8)
def beirada_de_pedras(c,seed,p,n,neve=None,y=(2,13),x=(360,1690),tam=(12,40),livre=lambda x:True):
    """pedras soltas onde o piso encontra o fundo: a linha de trás deixa de ser linha"""
    r=random.Random(seed)
    for k in range(n):
        X=r.randrange(*x)
        if livre(X):w=int(tam[0]+(tam[1]-tam[0])*r.random()**1.8);c.poe(pedregulho(w,int(w*r.uniform(.30,.48))+3,seed+k*3,p,neve,max(7,w*.4),3.4),X,r.randrange(*y),False)
class Sala(Palco):
    """sala de chefe: uma faixa fechada. Guarda só o que a tela mostra"""
    def __init__(s,chave,fundo,baixo):super().__init__(chave,fundo,baixo);s.vaos=[]
    def assenta(s,img,x,dy,k=.62,meia=None):assenta_largo(s,x,dy,meia or img.shape[1]*.46,max(5,min(11,img.shape[1]*.05)),k)
    def solo(s):s.im['chao']=s.terra[:,ESQ+MARGEM:DIR+MARGEM];s.op('i','chao',ESQ,-BARRA)
    def pecas_fixas(s):a=s.plano[:,ESQ+MARGEM:DIR+MARGEM];y=int((a[...,3]>0).any(1).argmax());s.im['plano']=a[y:];s.op('i','plano',ESQ,y-HOR)
    def cola_fixo(s,nome,img,x,dy):
        """peça grande parada, fora do plano. x = meio; dy = linha do pé"""
        s.fixo(nome,img,int(x-img.shape[1]//2),int(dy-img.shape[0]))
def rajadas(w,h,seed,cores,dens=.46,dx=46,dy=9):
    """pó que corre rente ao chão: flocos soltos e fiapos, de beira pontilhada. Para camada rápida e quase transparente. Repete na largura"""
    n=fbm(w,h,dx,dy,seed,4,True,.62);y=np.arange(h)[:,None]/h;m=fbm(w,h,w/3.,h*.5,seed+7,2,True);t=(n-(1-dens)*.62-.16+(m-.5)*.36)*5;z=t+(bay(h,w)-.5)*.75>.42;o=vazio(w,h);p=pal(cores);k=np.clip((t*len(p)*.8).astype(int),0,len(p)-1);o[z,:3]=p[k[z]];o[z,3]=255;return o
def riscos_de_vento(w,h,seed,cores,n,comp=(8,30),onda_=1.):
    """fiapos compridos que o vento leva: 1 px de altura, com a ponta rala. Repete na largura"""
    r=random.Random(seed);o=vazio(w,h);p=pal(cores)
    for _ in range(n):
        x=r.randrange(w);y=r.randrange(2,h-3);l=r.randrange(*comp);c=p[r.randrange(len(p))];f=r.uniform(0,6)
        for i in range(l):
            if (i<3 or i>l-4) and i%2:continue
            Y=int(y+onda_*math.sin(i/9.+f));
            if 0<=Y<h:o[Y,(x+i)%w]=[*c,255]
    return o
