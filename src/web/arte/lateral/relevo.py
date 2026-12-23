# Esculturas grandes das salas de chefe e da arena: rosto, máscara, porta, estátua e figura deitada. Cada uma é um campo de alturas montado com
# bolas, fitas e sulcos; a luz sai da inclinação de cada ponto, com a sombra que uma massa joga na outra, e fecha na paleta do material em manchas
# limpas. Serve para o que o atlas não tem: peça colossal que continua com o pixel do herói.
from ceus import *
from muralhas import pose,KIT,PAC,ADI,ARC,CLE,MON
import pecas as PC
def caminho(P,passo=.7):
    """curva suave por pontos (x,y,...,raio), com uma amostra a cada `passo` px. Devolve as amostras e a distância andada em cada uma"""
    C=np.array(curva(P,12));d=np.r_[0,np.cumsum(np.hypot(*np.diff(C[:,:2],axis=0).T))];n=max(2,int(d[-1]/passo));u=np.linspace(0,d[-1],n);return np.stack([np.interp(u,d,C[:,k]) for k in range(C.shape[1])],1),u
class Relevo:
    def __init__(s,w,h):s.w=w;s.h=h;s.yy,s.xx=grade(w,h);s.Z=np.zeros((h,w));s.M=np.zeros((h,w),bool);s.K=np.zeros((h,w),int);s.T=np.zeros((h,w));s.B=np.zeros((h,w),bool)
    def poe(s,z,m,k=0,junta=0.,t=None):
        """a massa entra onde é mais alta que a que já está lá. junta: as duas se fundem, sem degrau. t: tom próprio (escama, veio)"""
        novo=m&(~s.M|(z>s.Z));d=m&s.M
        if junta:u=np.clip(.5+.5*(z-s.Z)/junta,0,1);zz=s.Z*(1-u)+z*u+junta*u*(1-u);s.Z=np.where(d,zz,np.where(m,z,s.Z))
        else:s.Z=np.where(novo,z,s.Z)
        s.K[novo]=k;s.T[novo]=0 if t is None else np.broadcast_to(t,(s.h,s.w))[novo];s.M|=m;return novo
    def bola(s,cx,cy,rx,ry,alt,z0=0.,k=0,junta=0.,giro=0.,p=2.,q=.5):
        c,e=math.cos(giro),math.sin(giro);X=s.xx-cx;Y=s.yy-cy;u=np.abs((X*c+Y*e)/rx)**p+np.abs((-X*e+Y*c)/ry)**p;return s.poe(z0+alt*np.clip(1-u,0,1)**q,u<1,k,junta)
    def fita(s,P,alt=1.,z0=0.,k=0,junta=0.,q=.5,escama=0,forca=.13):
        """massa comprida que segue a curva P=[(x,y,raio)] ou [(x,y,altura,raio)]. escama: tamanho da escama ou do anel gravado nela"""
        C,u=caminho(P);R=C[:,-1].max()+2;x0,x1=int(max(0,C[:,0].min()-R)),int(min(s.w,C[:,0].max()+R+1));y0,y1=int(max(0,C[:,1].min()-R)),int(min(s.h,C[:,1].max()+R+1))
        if x1<=x0 or y1<=y0:return None
        d,i=cKDTree(C[:,:2]).query(np.stack([s.xx[y0:y1,x0:x1].ravel(),s.yy[y0:y1,x0:x1].ravel()],1));d=d.reshape(y1-y0,x1-x0);i=i.reshape(d.shape);r=C[i,-1];zz=(C[i,2] if C.shape[1]>3 else 0)+z0+alt*r*np.clip(1-(d/np.maximum(.1,r))**2,0,1)**q
        z=np.zeros((s.h,s.w));m=np.zeros((s.h,s.w),bool);z[y0:y1,x0:x1]=zz;m[y0:y1,x0:x1]=d<r;t=None
        if escama:a=u[i]/escama;b=(np.abs(((a+(d/np.maximum(1,r))*.9)%1)-.5)>.36);t=np.zeros((s.h,s.w));t[y0:y1,x0:x1]=np.where(b,-forca,forca*.25)
        return s.poe(z,m,k,junta,t)
    def cava(s,f,m=None):s.Z=s.Z-np.where(s.M if m is None else m&s.M,f,0)
    def sulco(s,P,prof=3.,larg=1.2):C,_=caminho([(*p[:2],1.) for p in P]);d=cKDTree(C[:,:2]).query(np.stack([s.xx.ravel(),s.yy.ravel()],1))[0].reshape(s.h,s.w);s.cava(prof*np.exp(-(d/larg)**2))
    def fossa(s,cx,cy,rx,ry,prof,giro=0.):c,e=math.cos(giro),math.sin(giro);X=s.xx-cx;Y=s.yy-cy;s.cava(prof*np.exp(-((X*c+Y*e)/rx)**2-((-X*e+Y*c)/ry)**2))
    def buraco(s,m):s.B|=m&s.M
    def corta(s,m):s.M&=~m
    def pinta(s,P,luz=(-.52,-.66,.54),f=1.,ao=1.,grao=.10,jogada=1.,fio=.15,patina=None,seed=1,contorno=None,pont=.10,meio=.50,escuro_=.03,passo=2.4):
        """P: lista de paletas, uma por material. patina=(paleta, quanto): o azinhavre ou o musgo que junta no fundo do relevo"""
        w,h=s.w,s.h;M=s.M;L=np.array(luz)/np.linalg.norm(luz);i=nd.distance_transform_edt(~M,return_distances=False,return_indices=True);Q=s.Z[i[0],i[1]];g=lambda a:nd.gaussian_filter(np.clip(a,-2.4,2.4),.55)
        gx=g((np.roll(Q,-1,1)-np.roll(Q,1,1))/2);gy=g((np.roll(Q,-1,0)-np.roll(Q,1,0))/2);t=meio+((-gx*L[0]-gy*L[1]+L[2])/np.sqrt(gx*gx+gy*gy+1)-L[2])*f*.80;c1=nd.gaussian_filter(Q,3.)-Q;c2=nd.gaussian_filter(Q,9.)-Q;t-=(np.clip(c1*.045,-.05,.15)+np.clip(c2*.020,-.05,.16))*ao
        S=np.zeros((h,w),bool);inc=L[2]/math.hypot(L[0],L[1])
        for k in range(1,11):y=np.clip(s.yy+L[1]*k*1.25,0,h-1).astype(int);x=np.clip(s.xx+L[0]*k*1.25,0,w-1).astype(int);S|=(Q[y,x]-Q>k*1.25*inc*.72+1.1)&M[y,x]
        t=np.where(S,t*(1-.36*jogada)-.03*jogada,t);v=[np.roll(Q,q,a) for a in (0,1) for q in (1,-1)];pe=np.max(v,0)-Q>passo;qu=((Q-v[0]>passo*.8)|(Q-v[2]>passo*.8))&~S;t=np.where(qu,t+fio,t);t=np.where(pe,np.minimum(t*.40,.12),t)
        t=t+(fbm(w,h,8,6,seed,2)-.5)*grao*1.7+(fbm(w,h,46,38,seed+1,3)-.5)*grao*2.8+s.T;t=np.where(s.B,escuro_,t);o=vazio(w,h);b=(bay(h,w)-.5)*pont
        for k,p in enumerate(P):
            z=M&(s.K==k);n=len(p);j=np.clip((t*n+b*n*.5),0,n-1).astype(int);j=np.where(pe|s.B,j,limpa(j));o[z,:3]=p[j[z]]
        if patina is not None:p,q=patina;z=M&~s.B&((np.clip(c2*.05,0,.5)+np.clip(c1*.05,0,.3)+fbm(w,h,26,34,seed+5,3)*.9+(ruido(w,h,4,4,seed+6)-.5)*.16)>1.02-q);n=len(p);o[z,:3]=p[np.clip(t*n+b*n*.5,0,n-1).astype(int)][z]
        o[M,3]=255;s.t=t;return contorna(o,contorno) if contorno else o
# ---------- rostos ----------
def rosto_de_medusa(P,W=352,H=214,seed=3,boca_=1.,patina=None,contorno='241f24',luz=(-.52,-.66,.54)):
    """a górgona da fonte, de frente: cobras no lugar do cabelo, testa franzida, boca aberta por onde a água saía. Devolve (peça, meio dos olhos, boca)"""
    s=Relevo(W,H);X=W/2;Y=124.;r=random.Random(seed)
    def cobra(P,z0,ra,k=0,c=1.):
        n=len(P);Q=[(X+x,Y+y,z0+4*math.sin(i*1.9+ra),ra*(1.-.40*(i/(n-1.))**1.3)) for i,(x,y) in enumerate(P)];s.fita(Q,.95,0,k,escama=4.6,forca=.12);(x1,y1),(x0,y0)=P[-1],P[-2];a=math.atan2(y1-y0,x1-x0);R=ra*.98;cx=X+x1+math.cos(a)*R*.5;cy=Y+y1+math.sin(a)*R*.5
        s.bola(cx,cy,R*1.62,R*1.02,R*1.05,z0+6,k,giro=a,p=2.3);n_=(-math.sin(a),math.cos(a));up=1 if n_[1]<0 else -1;ex=cx+math.cos(a)*R*.25+n_[0]*up*R*.42;ey=cy+math.sin(a)*R*.25+n_[1]*up*R*.42
        s.sulco([(cx+math.cos(a)*R*1.5-n_[0]*up*R*.16,cy+math.sin(a)*R*1.5-n_[1]*up*R*.16),(cx+math.cos(a)*R*.5-n_[0]*up*R*.42,cy+math.sin(a)*R*.5-n_[1]*up*R*.42)],3.4,.9);s.buraco(((s.xx-ex)**2+(s.yy-ey)**2)<2.1)
    atras=[[(-30,-34),(-62,-62),(-84,-46),(-112,-66),(-140,-58)],[(-34,-10),(-70,-22),(-96,2),(-124,-12),(-150,2)],[(-22,-46),(-44,-82),(-76,-88),(-88,-104)],[(-34,14),(-62,26),(-86,20),(-104,42),(-134,40)],[(-6,-52),(-16,-86),(-40,-104),(-58,-98)]]
    dire=[[(30,-34),(58,-66),(88,-58),(104,-78),(134,-76)],[(34,-10),(66,-26),(94,-14),(118,-30),(150,-20)],[(22,-46),(48,-78),(66,-100),(94,-98)],[(34,14),(66,22),(84,40),(112,32),(138,46)],[(6,-52),(12,-84),(34,-104),(50,-92)]]
    for i,P_ in enumerate(atras+dire):cobra([(x+r.uniform(-3,3),y+r.uniform(-3,3)) for x,y in P_],2+2*(i%3),8.6-.5*(i%5))
    # crânio, maçãs, queixo
    s.bola(X,Y-8,47,50,34,8,p=2.15);s.bola(X,Y+24,35,37,27,10,junta=9);[s.bola(X+q*25,Y+10,17,13,7,31,junta=7) for q in (-1,1)];s.bola(X,Y+53,15,10,9,20,junta=7)
    for q in (-1,1): # órbita, globo, pálpebras e sobrancelha que desce para o nariz
        s.fossa(X+q*20,Y-5,14,8.5,13);s.bola(X+q*20,Y-5,11.5,7,8,27)
        s.fita([(X+q*7,Y-2,2.0),(X+q*13,Y-11,2.8),(X+q*22,Y-13,3.0),(X+q*33,Y-5,1.8)],1.1,33);s.fita([(X+q*8,Y-2,1.4),(X+q*19,Y+3,2.0),(X+q*32,Y-4,1.4)],1.,31);s.fita([(X+q*4,Y-13,3.0),(X+q*13,Y-21,5.2),(X+q*28,Y-27,5.0),(X+q*42,Y-21,2.6)],1.,35,junta=2)
        s.sulco([(X+q*10,Y+17),(X+q*22,Y+27),(X+q*24,Y+40)],4.,1.8);s.sulco([(X+q*3,Y-24),(X+q*4,Y-15)],4,1.2)
    s.fita([(X,Y-20,4.0),(X,Y-4,4.6),(X,Y+10,7.2)],1.15,37,junta=3);[s.bola(X+q*7,Y+13,5.4,4.4,6,38,junta=2) for q in (-1,1)];[s.buraco(((s.xx-X-q*4.4)/2.4)**2+((s.yy-Y-16.6)/1.5)**2<1) for q in (-1,1)]
    for y in (-34,-40):s.sulco([(X-20,Y+y+3),(X-8,Y+y),(X+8,Y+y),(X+20,Y+y+3)],2.2,1.1)
    bx=(s.xx-X)/21.;by=(s.yy-Y-34)/(11.5*boca_);bo=bx*bx+(by+.22*bx*bx*np.sign(1))**2<1;lab=[(X+21*math.cos(a),Y+34+11.5*boca_*math.sin(a)-2.6*math.cos(a)**2,3.1) for a in np.linspace(0,2*math.pi,17)];s.fita(lab,1.25,30);s.cava(26,bo);s.buraco(bo&(np.hypot(bx,by)<.93))
    for q in (-1,1):s.B&=~(np.hypot((s.xx-X-q*12)/3.4,(s.yy-Y-28)/9)<1);s.fita([(X+q*12.5,Y+25,3.4),(X+q*12,Y+33,2.3),(X+q*11,Y+39,.8)],1.2,34,1);s.B&=~(np.hypot((s.xx-X-q*7)/2.6,(s.yy-Y-42)/5)<1);s.fita([(X+q*7,Y+45,2.4),(X+q*7.4,Y+38,.8)],1.1,30,1)
    for x in (-6,-2,2,6):s.B&=~(np.hypot((s.xx-X-x)/2.,(s.yy-Y-26)/2.8)<1);s.bola(X+x,Y+25.5,2.2,3.,3,32,1)
    # cobras da frente: nascem da testa e caem pelos lados do rosto
    for i,P_ in enumerate(([(-10,-50),(-30,-54),(-46,-34),(-52,-8),(-64,12),(-58,34),(-72,50)],[(10,-50),(32,-52),(48,-30),(50,-4),(62,16),(56,40),(72,58)],[(-2,-54),(-14,-68),(-4,-82),(-18,-96),(-8,-104)],[(4,-52),(22,-66),(18,-84),(34,-80)],[(-22,-46),(-44,-50),(-60,-34),(-78,-30),(-86,-14)],[(24,-46),(44,-46),(62,-44),(78,-26),(90,-34)])):cobra([(x+r.uniform(-2,2),y+r.uniform(-2,2)) for x,y in P_],34 if i<2 else 28,7.6-.35*i)
    o=s.pinta(P,luz,seed=seed,patina=patina,contorno=None);e=[(X+q*20,Y-5) for q in (-1,1)]
    for x,y in e: # pupila em fenda, funda
        z=(np.abs(s.xx-x)<1.3*np.sqrt(np.clip(1-((s.yy-y)/5.4)**2,0,1))+.3)&(np.abs(s.yy-y)<5.4);o[z,:3]=P[0][0];z=np.abs(np.hypot((s.xx-x),(s.yy-y))-4.7)<.7;z&=np.abs(s.yy-y)<4.6;o[z,:3]=P[0][2]
    trinca(o,seed+7,P[0],16,comp=(12,44));o=maior(o,2) if 0 else o;return contorna(o,contorno),[(x-W/2,y-H) for x,y in e],(0,Y+34-H)
def mascara_de_touro(P,W=348,H=172,seed=5,patina=None,contorno='0a0708',luz=(-.50,-.66,.56)):
    """a máscara de bronze do labirinto: chifres de marfim abertos, testa de cachos, olhos e ventas furados por onde sai o fogo e o vapor.
       P=[bronze, marfim, ouro]. Devolve (peça, olhos, ventas)"""
    s=Relevo(W,H);X=W/2;Y=94.;r=random.Random(seed)
    for q in (-1,1): # orelha, chifre e as cintas dele
        s.fita([(X+q*36,Y-12,8),(X+q*54,Y-4,11.5),(X+q*68,Y+11,7),(X+q*76,Y+24,1.5)],.75,2);s.sulco([(X+q*44,Y-9),(X+q*57,Y+1),(X+q*70,Y+15)],5,2.6)
        C=[(X+q*24,Y-32,15.5),(X+q*56,Y-33,15.5),(X+q*96,Y-22,13.8),(X+q*130,Y-22,10.8),(X+q*153,Y-37,7.0),(X+q*161,Y-58,1.6)];s.fita(C,.95,8,1,escama=11,forca=.06)
        for u,l in ((.20,3.0),(.27,1.7)):c,_=caminho(C);x,y,g=c[int(u*len(c))];s.fita([(x-q*1.5,y-g-1,2.6 if l>2 else 1.6),(x,y,2.8 if l>2 else 1.7),(x+q*1.0,y+g+1,2.6 if l>2 else 1.6)],1.,8+g*.95,2)
    s.bola(X,Y-24,42,37,25,8,p=2.5);[s.bola(X+q*27,Y+6,17,31,15,6,junta=6) for q in (-1,1)];s.fita([(X,Y-36,21),(X,Y-4,20),(X,Y+24,25)],.55,22,junta=6);s.bola(X,Y+36,34,22,21,20,junta=8,p=2.3);s.bola(X,Y+54,22,9,9,12,junta=5)
    for q in (-1,1):
        s.fossa(X+q*28,Y-9,12,8,12,q*.30);s.fita([(X+q*10,Y-13,4.4),(X+q*22,Y-22,7.2),(X+q*36,Y-24,6.2),(X+q*46,Y-15,3)],1.,29,junta=2);s.fita([(X+q*17,Y-1,2),(X+q*28,Y+2,3.2),(X+q*39,Y-6,2)],1.,25)
        s.sulco([(X+q*20,Y+8),(X+q*19,Y+20),(X+q*28,Y+28)],5,2.2);s.fita([(X+q*7,Y+30,3),(X+q*15,Y+25,4.6),(X+q*25,Y+29,4),(X+q*26,Y+38,2.4)],1.1,38,junta=2)
        s.sulco([(X+q*34,Y+14),(X+q*38,Y+26),(X+q*34,Y+38)],3.5,1.4)
    for y,n,z in ((-55,6,18),(-47,7,26),(-39,6,31)): # cachos da testa
        for i in range(n):x=X+(i-(n-1)/2.)*10.4+r.uniform(-1,1);R=6.1;s.bola(x,Y+y+r.uniform(-1,1)+abs(i-(n-1)/2.)*1.6,R,R*.95,4.6,z-abs(i-(n-1)/2.)*1.7);a=np.arctan2(s.yy-Y-y-abs(i-(n-1)/2.)*1.6,s.xx-x);d=np.hypot(s.xx-x,s.yy-Y-y-abs(i-(n-1)/2.)*1.6);z_=(d<R)&(np.abs(((d/2.7-a/6.2832*(1 if i%2 else -1))%1)-.5)<.17);s.Z[z_]-=1.7
    for k in range(8):a=k*math.pi/4;s.bola(X+7.4*math.cos(a),Y-22+7.4*math.sin(a),4.,2.4,2.6,37,2,giro=a) # roseta
    s.bola(X,Y-22,3.6,3.6,4,38,2)
    s.sulco([(X-27,Y+48),(X-12,Y+51),(X,Y+49),(X+12,Y+51),(X+27,Y+48)],7,1.7);s.sulco([(X,Y+30),(X,Y+48)],4,1.3)
    for y in (6,14,21):s.sulco([(X-12,Y+y+3),(X,Y+y),(X+12,Y+y+3)],2.0,1.2)
    ol=[(X+q*28,Y-9) for q in (-1,1)];ve=[(X+q*16,Y+36) for q in (-1,1)]
    for q,(x,y) in zip((-1,1),ol):c,e=math.cos(q*.34),math.sin(q*.34);A=(s.xx-x)*c+(s.yy-y)*e;B=-(s.xx-x)*e+(s.yy-y)*c;z=(np.abs(A)<9.6)&(np.abs(B)<4.6*(1-(A/9.6)**2)+.4);s.cava(14,z);s.buraco(z)
    for q,(x,y) in zip((-1,1),ve):z=((s.xx-x)/7.2)**2+((s.yy-y-(s.xx-x)*q*.28)/4.6)**2<1;s.cava(12,z);s.buraco(z)
    for k in range(11): # rebites da beira
        a=math.pi*(.10+.80*k/10);x=X+45*math.cos(a);y=Y+8+50*math.sin(a)
        if y>Y+8:s.bola(x*.985+X*.015,y,2.,2.,2.4,16,2)
    o=s.pinta(P,luz,1.05,seed=seed,patina=patina,grao=.08);trinca(o,seed+7,P[0],5,comp=(10,26));return contorna(o,contorno),[(x-W/2,y-H) for x,y in ol],[(x-W/2,y-H) for x,y in ve]
# ---------- cavaleiro ----------
def sem_cabeca(quadro=1,anim='attack'):
    """o chefe da cripta sem o fogo que ele tem no lugar da cabeça, e o lugar do pescoço"""
    a=pose('w_rider',PAC,anim,quadro);c=a[...,:3].astype(int);v=(c[...,1]>c[...,0]*1.35)&(c[...,1]>c[...,2]*1.25)&(a[...,3]>0);return a,v
def cavaleiro_colossal(P,e=.92,seed=3,patina=None,contorno='17141c',luz=(-.10,-.80,.50),meio=.42):
    """a estátua do rei sem cabeça, a cavalo, de perfil para a esquerda, com a glaive apontada. P=[pedra, metal]. O pé está na última linha.
       Devolve (peça, x e y do pescoço em relação ao meio do pé)"""
    W=int(236*e);H=int(128*e)+6;s=Relevo(W,H);X0=118*e;Y0=H-3.;t=lambda L:[(X0+q[0]*e,Y0+q[1]*e,*(q[2:-1]),q[-1]*e) for q in L];F=lambda L,alt=1.,z=0.,k=0,**o:s.fita(t(L),alt,z,k,**o);B=lambda x,y,rx,ry,alt,z=0.,k=0,**o:s.bola(X0+x*e,Y0+y*e,rx*e,ry*e,alt*e,z,k,**o)
    # pernas de lá, rabo, corpo
    F([(30,-42,10),(34,-25,6.4),(27,-12,4.5),(30,-4,4.4)],.8,-9);B(28,-2,6,4,5,-9);F([(-18,-40,8),(-20,-22,5.2),(-18,-10,4.2),(-19,-4,4.2)],.8,-9);B(-21,-2,6,4,5,-9)
    F([(56,-60,4),(69,-54,6.6),(74,-34,7.4),(68,-12,4)],.8,-4,escama=5,forca=.10);B(10,-49,42,19,17);B(-20,-51,21,22,18,junta=5);B(41,-51,21,21,18,junta=5)
    F([(44,-44,13),(54,-27,7.6),(46,-14,5.0),(50,-4,4.8)],1.,4,junta=3);B(48,-2,6.4,4.2,6,5);F([(-27,-42,9.4),(-45,-37,6.4),(-52,-22,4.6),(-44,-14,4.4)],1.,5,junta=3);B(-41,-12,5,4.4,5,6)
    # pescoço curvo, cabeça baixa, crina, arreio
    F([(-22,-60,16),(-37,-78,13.4),(-45,-90,10.4)],1.,3,junta=4);F([(-45,-92,10),(-57,-83,8.2),(-66,-71,6.4)],1.,6,junta=3);B(-67,-69,6.8,5.8,8,6,junta=2);B(-50,-83,9.6,8.4,10,6,junta=3);F([(-41,-99,3.4),(-39,-108,1.)],1.,8);F([(-46,-99,3),(-46,-107,1.)],1.,3)
    F([(-43,-102,4.6),(-30,-95,6.6),(-18,-79,7.4),(-8,-66,5)],.8,11,escama=4.6,forca=.12);s.buraco(((s.xx-X0+55*e)**2+(s.yy-Y0+88*e)**2)<3.2);s.buraco(((s.xx-X0+69*e)**2+(s.yy-Y0+71*e)**2)<2.2)
    for L in ([(-41,-91),(-52,-76),(-55,-70)],[(-59,-86),(-64,-77),(-60,-66)],[(-62,-72),(-44,-66),(-24,-72),(-6,-76)]):F([(x,y,1.5) for x,y in L],1.6,14,1)
    # manta com barra e franja
    mx=(s.xx-X0)/e;my=(s.yy-Y0)/e;bai=-27+2.6*np.sin(mx*.42)+1.6*np.sin(mx*.17+2);m=(mx>-22)&(mx<50)&(my>-66)&(my<bai)&(my>-66+np.abs(mx-12)*.10);z=22+1.8*np.sin(mx*.42+my*.05)-np.clip(np.abs(mx-14)-30,0,20)*.5;s.poe(np.broadcast_to(z,(s.h,s.w)),m,0);b=m&(my>bai-6)&(my<bai-3.4);s.T[b]+=.07;b=m&(my>bai-3.4);s.T[b]-=.10
    em=(np.abs(mx-31)/9+np.abs(my+43)/10<1)&m;s.cava(-1.6,em);s.T[em&(np.abs(mx-31)/9+np.abs(my+43)/10>.62)]+=.06
    # capa que cai pela garupa
    cx=np.interp(my,[-100,-88,-70,-50,-38],[14,24,38,54,60]);m=(my>-101)&(my<-37+3*np.sin(mx*.6))&(mx<cx+9*np.clip((my+101)/20,0,1))&(mx>cx-9-11*np.clip((my+101)/60,0,1));s.poe(26+1.9*np.sin(mx*.55-my*.22),m)
    # cavaleiro
    F([(8,-68,9),(-8,-54,7.8),(-5,-38,6)],1.,22);F([(-4,-35,4.8),(-15,-32,3.4)],1.,24);F([(-9,-29,1.4),(0,-29,1.4)],1.4,28,1);F([(10,-70,10),(8,-84,12.6),(6,-94,11.6)],1.,24);B(3,-86,11,12,8,31,junta=4)
    for y in (-72,-76,-80):s.sulco([(X0-2*e,Y0+y*e),(X0+18*e,Y0+(y-1)*e)],2.,1.)
    F([(18,-93,6.6),(17,-80,5.4),(0,-76,4.6),(-8,-77,3.6)],1.,28);F([(36,-74,1.9),(-16,-87,1.9),(-68,-100,1.8)],1.3,33,1);F([(-1,-95,6.6),(-9,-86,5.4),(-18,-87,4.6)],1.,35);B(-19,-88,4.8,4.6,6,38)
    B(20,-92,8.4,6.2,5,27);B(-6,-92,9.4,6.6,5,34);[F([(x-8,y,1.1),(x,y+2.6,1.4),(x+7.4,y,1.1)],1.3,z,1) for x,y,z in ((-6,-90,39),(20,-90,32))];[s.sulco([(X0+(x-7)*e,Y0+(y-3)*e),(X0+x*e,Y0+(y-.6)*e),(X0+(x+7)*e,Y0+(y-3)*e)],2.4,.9) for x,y in ((-6,-92),(20,-92))]
    lx,ly=(mx+68)*math.cos(.245)+(my+100)*math.sin(.245),-(mx+68)*math.sin(.245)+(my+100)*math.cos(.245);u=np.clip(-lx/42,0,1);m=(lx<2)&(lx>-42)&(ly>-2.4+2.6*u**2-6*np.clip(1-np.abs(u-.16)/.09,0,1))&(ly<2.2+8.5*np.sin(np.pi*np.clip(u*1.02,0,1)**.62)*(1-u*.55));s.poe(np.broadcast_to(36-np.abs(ly-1.2)*.8,(s.h,s.w)),m,1)
    # pescoço partido: a fratura clara
    F([(7,-96,7.6),(6.4,-103,6.4),(6,-111,6.2)],1.,30,junta=2);fr=(np.abs(mx-5.6)<7)&(my<-104.6-2.0*np.sin(mx*1.7))&s.M&(s.K==0);s.T[fr]+=.34;s.corta((np.abs(mx-5.6)<8)&(my<-108.5-1.6*np.sin(mx*1.3)))
    o=s.pinta(P,luz,1.1,seed=seed,patina=patina,meio=meio);trinca(o,seed+1,P[0][:4],7,comp=(12,40));return contorna(o,contorno),(5.6*e,-108*e-3)
def luma_(a):return (a[...,:3]*[.3,.59,.11]).sum(-1)
def jacente(P,seed=1,W=118,H=54,coroa=1,arma='espada',aberto=0,patina=None,contorno='17141c',luz=(-.40,-.72,.56)):
    """túmulo de rei cavaleiro visto de lado: arca com nichos e carpideiras, tampa, e o rei deitado com as mãos juntas. aberto: a tampa andou e só
       sobrou o escuro. P=[pedra, pedra clara]"""
    s=Relevo(W,H);r=random.Random(seed);X,Y=s.xx,s.yy;nq=(ruido(W,H,6,5,seed)-.5)*1.4;ret=lambda x0,x1,y0,y1:(X>x0+nq)&(X<x1+nq)&(Y>=y0+nq*.5)&(Y<y1+nq*.4)
    s.poe(np.full((H,W),9.)-(Y-29)*.05,ret(7,W-7,29,H-3));s.poe(np.full((H,W),13.)-np.abs(Y-H+3)*.8,ret(4,W-4,H-6,H));n=5;L=(W-22)/n
    for i in range(n): # nichos em ogiva, cada um com a sua figura encapuzada
        cx=11+L*(i+.5);e=L*.36;v=(np.abs(X-cx)<e)&(Y<H-7)&(Y>33+np.abs(X-cx)*.75);s.cava(5,v);k=r.random()
        if k>.12:s.fita([(cx,Y0,5.2,g) for Y0,g in ((37,1.6),(41,2.6),(H-7,3.0))],1.1,0);s.bola(cx,36.5,1.9,2.1,2.6,6)
    if aberto:
        z=ret(9,W-9,24,30);s.poe(np.full((H,W),6.),z);s.buraco(z);s.poe(16-np.abs(Y-26)*.5,ret(W*.42,W+0,22,29),1);return PC.gasta(s.pinta(P,luz,seed=seed,patina=patina,contorno=contorno),seed+3,(6,15))
    s.poe(15-np.abs(Y-26)*.5,ret(3,W-3,24,30),1);s.bola(17,20,12,5.5,6,12,1,p=2.6);s.fita([(28,19,16,5.6),(44,17,17,7.0),(62,18,17,6.2)],.9,0,1);s.fita([(60,19,16,5.8),(80,20,16,4.8),(W-18,21,15,3.8)],.9,0,1,junta=2);s.fita([(W-18,21,15,3.2),(W-14,12,15,2.8)],1,0,1);s.bola(20,15,6.6,6,7,16,1);s.sulco([(21,14),(25,14)],3,.8)
    if coroa:[s.fita([(x,11,18,1.6),(x+.4,5.5-(i%2)*1.5,18,.8)],1,0,1) for i,x in enumerate((15,18.5,22,25))];s.fita([(14,11.5,18,1.5),(26,11.5,18,1.5)],1,0,1)
    else:s.fita([(16,12,19,3.2),(22,9,19,3.4),(27,13,19,2.2)],1,0,1)
    s.fita([(35,14,20,3.2),(43,10.5,22,2.8),(48,9,22,1.6)],1,0,1);s.bola(29,15,6,5.4,6,18,1);[s.fita([(x,12.5+.02*(x-60),19,1.),(x+1.5,24,19,1.)],1.2,0,1) for x in (55,60,65,82,88)];s.fita([(74,14,19,4.6),(78,15.5,19,4.2)],1,0,1)
    if arma=='espada':s.fita([(46,20,22,1.5),(W-22,22,20,1.3)],1.2,0,1);s.fita([(50,15.5,23,1.4),(51,24.5,23,1.4)],1.2,0,1)
    elif arma=='escudo':s.bola(68,19,11,7.5,6,18,1,p=2.4);s.sulco([(68,12.5),(68,25.5)],3,.9);s.sulco([(58,18),(78,19)],3,.9)
    else:s.fita([(40,21,22,1.2),(W-26,20,21,1.2)],1.2,0,1);s.bola(W-28,17,7,6.5,4,18,1)
    return PC.gasta(s.pinta(P,luz,seed=seed,patina=patina,contorno=contorno),seed+3,(6,15))
def quina(c,lado,x,seed,pinta,P,k=(.95,.42),alcance=120.,sombra_=.46,topo=None):
    """a parede do fundo dobra e vem até a frente: fecha a sala depois da última coluna do chão. P: pé da parede, do fundo para a frente, em
       (px para fora da sala, y). pinta(mascara, semente) devolve a pedra. k: luz perto da sala e longe dela.
       topo: [(px para fora, y)] onde o muro acaba, comido pelo tempo: sem isso ele sobe até o alto da tela em pé, de beira reta"""
    H=HOR+CHAO;W=300;m=poligono(W,H,[(W-1-e if lado<0 else e,y+HOR) for e,y in P]+[(0 if lado<0 else W-1,H),(0 if lado<0 else W-1,0),(W-1-P[0][0] if lado<0 else P[0][0],0)]);m=quebra(m,seed,2.4,12);yy,xx=grade(W,H)
    if topo:e_=(W-1-xx[0]) if lado<0 else xx[0];ty=np.interp(e_,[q[0] for q in topo],[q[1] for q in topo])+(linha(W,34,seed+7,3)-.5)*22+(linha(W,8,seed+8,2)-.5)*7;m&=(yy-HOR)>ty[None]
    a=pinta(m,seed)
    if topo:q=m&((yy-HOR)<ty[None]+7+3*ruido(W,2,12,2,seed+9)[0]);a[q,:3]=np.clip(a[q,:3]*1.32+12,0,255).astype(np.uint8);q=m&((yy-HOR)>=ty[None]+9)&((yy-HOR)<ty[None]+12);a[q,:3]=(a[q,:3]*.7).astype(np.uint8)
    d=nd.distance_transform_edt(np.pad(m,((0,0),(1,1)),constant_values=False)[:,1:-1]);g=k[0]+(k[1]-k[0])*np.clip(d/alcance,0,1)-.16*np.clip((yy-HOR)/160.,0,1)
    g=np.floor((g+(bay(H,W)-.5)*.05)*16)/16;a[...,:3]=np.clip(a[...,:3]*np.clip(g,.12,1.2)[...,None],0,255);b=m&~nd.binary_erosion(np.pad(m,1,mode='edge'))[1:-1,1:-1];a[b,:3]=np.clip(a[b,:3]*.45,0,255);X=(x-W if lado<0 else x)+MARGEM;u=vazio(LARG,H);cola(u,a,X,0);mm=u[...,3]>0;T=c.terra[BARRA:];projeta(T,mm[HOR:],12*-lado,5,sombra_+.2,13);projeta(T,mm[HOR:],6*-lado,3,sombra_+.2,7);z=mm[HOR:];T[z]=u[HOR:][z];z=mm[:HOR];c.plano[:HOR][z]=u[:HOR][z];c.plano[HOR:][mm[HOR:HOR+28]]=0;return mm
def assenta_na_borda(c,L,k=.52):
    """peças em fila nas beiradas da sala, do fundo para a frente, assadas na parede e no chão: ali ninguém pisa. L=[(peça, x, y do pé)]"""
    H=HOR+CHAO;T=c.terra[BARRA:]
    for a,x,y in sorted(L,key=lambda q:q[2]):
        u=vazio(LARG,H);base(u,a,x+MARGEM,HOR+y);m=u[...,3]>0;xs=np.where(m[max(0,HOR+y-8):HOR+y].any(0))[0]
        if len(xs):assenta_largo(c,(xs[0]+xs[-1])/2-MARGEM+(5 if x<1024 else -5),y+1,(xs[-1]-xs[0])*.56+7,8,k)
        z=m[HOR:];T[z]=u[HOR:][z];z=m[:HOR];c.plano[:HOR][z]=u[:HOR][z];c.plano[HOR:][m[HOR:HOR+28]]=0
def pano(e,seed,a=1.5):
    """estandarte que não pende como régua: cada linha do pano anda um pouco e a beira faz curva"""
    o=np.pad(e,((0,0),(3,3),(0,0)));q=o.copy()
    for j in range(5,o.shape[0]):k=min(1,(j-5)/12.);o[j]=np.roll(q[j],int(round(k*(a*math.sin(j/6.4+seed)+.9*math.sin(j/2.7+seed*2)))),0)
    return o
def po_no_pe(c,p,seed,alto=(1,6),d=30,clara=.62,falha=.0):
    """o vento juntou areia, pó ou folha no pé de tudo que está de pé: a parede deixa de acabar numa linha. Chame depois de fecha()"""
    P=c.plano;m=P[HOR-6:,:,3]>0;tem=m.any(0);f=HOR-6+m.shape[0]-1-m[::-1].argmax(0);n=np.clip(linha(LARG,d,seed,3)*1.9-.45,0,1)*.7+linha(LARG,7,seed+1,2)*.3;h=alto[0]+(alto[1]-alto[0])*n;h=np.where(linha(LARG,60,seed+2,2)<falha,0,h);yy=np.arange(P.shape[0])[:,None];z=(yy>f-h)&(yy<=f)&tem&(P[...,3]>0);k=(yy-(f-h))/np.maximum(1,h);t=clara+.16*(k<.34)-.12*(k>.8)+(ruido(LARG,P.shape[0],5,3,seed+3)-.5)*.30+(fbm(LARG,P.shape[0],40,9,seed+4,2)-.5)*.3;P[z]=cheia(LARG,P.shape[0],p,t)[z];s=(yy>f-h-1.2)&(yy<=f-h)&tem&(P[...,3]>0);P[s,:3]=(P[s,:3]*.72).astype(np.uint8)
def recorte_da_sala(c,x0=236,x1=1814):
    """a tela só mostra este pedaço: o que está fora não vai para o arquivo"""
    c.im['chao']=c.im['chao'][:,x0+MARGEM:x1+MARGEM];c.im['plano']=c.im['plano'][:,x0+MARGEM:x1+MARGEM]
    for o in c.f:
        if o[0]=='i' and o[1] in ('chao','plano'):o[2]=x0
def fiadas_xy(X,Y,seed,altura,razao,fim=260):
    """lajes em fiadas num chão já deformado (X, Y): devolve número da pedra, distância até a beira, dx, dy, largura, altura e quantas pedras há"""
    r=np.random.RandomState(seed);fy=[float(Y.min())-4]
    while fy[-1]<Y.max()+4:fy.append(fy[-1]+altura(fy[-1])*r.uniform(.82,1.20))
    fy=np.array(fy);li=np.clip(np.searchsorted(fy,Y)-1,0,len(fy)-2);H_=(fy[1:]-fy[:-1])[li];dy=Y-fy[li];I=np.zeros(X.shape,int);dx=np.zeros(X.shape);L_=np.ones(X.shape);b=0;x0,x1=X.min()-50,X.max()+90
    for q in range(len(fy)-1):
        z=li==q
        if not z.any():continue
        a=fy[q+1]-fy[q];n=int((x1-x0)/(a*razao[0]))+2;fx=x0+np.r_[0,np.cumsum(a*r.uniform(razao[0],razao[1],n))];c=np.clip(np.searchsorted(fx,X[z])-1,0,n-1);I[z]=b+c;dx[z]=X[z]-fx[c];L_[z]=(fx[1:]-fx[:-1])[c];b+=n+1
    qx=np.minimum(dx,L_-dx);qy=np.minimum(dy,H_-dy);c=np.clip(H_*.36,1.2,4.5);return I,np.where((qx<c)&(qy<c),c-np.hypot(c-qx,c-qy),np.minimum(qx,qy)),dx,dy,L_,H_,b+1
def ciclopica(m,seed,p,tam=34,ach=.80,junta=.9,mancha=.62,relevo_=.16):
    """muralha ciclópica: blocos de muitos lados encaixados sem argamassa nem fiada, cada um com a barriga acesa em cima e a quina de baixo escura"""
    H,W=m.shape;I,d,dx,dy,L_,H_,_,n=PC._seixos(W,H,seed,lambda y:tam,ach,3,5.);r=np.random.RandomState(seed);tom=r.rand(n)[I];N=len(p);u=dx/L_-.5;v=dy/H_-.5;t=.52+(tom-.5)*.26+(fbm(W,H,130,100,seed+1,3)-.5)*mancha+(fbm(W,H,9,7,seed+2,2)-.5)*.32-(u*.5+v*.9)*relevo_*np.clip(1.6-d/9.,.2,1.4);b=d<3.4;t=np.where(b&(v<-.12),t+.13,t);t=np.where(b&((v>.16)|(u>.30)),t-.16,t);t=np.where(ruido(W,H,6,5,seed+4)>.86,t-.10,t);k=limpa(np.clip(t*(N-1)+1,1,N-1).astype(int));k=np.where(d<junta,0,k);o=vazio(W,H);o[m,:3]=p[k[m]];o[m,3]=255;return o
def jato(w,h,x0,y0,dx,dy,n,cores,bolas=7,r0=1.5,r1=9.,seed=1,curva_=0.):
    """vapor que sopra de um furo: bolas que saem, crescem, sobem e se desmancham em pontilhado. n quadros que se repetem"""
    o=vazio(w*n,h);yy,xx=grade(w,h);p=pal(cores);R_=np.random.RandomState(seed);f0=R_.rand(bolas)
    for q in range(n):
        f=vazio(w,h);L=sorted([((i/bolas+f0[i]*.06+q/n)%1,i) for i in range(bolas)],reverse=True)
        for u,i in L:
            r=r0+(r1-r0)*u**.8;a=u**.75;cx=x0+dx*a+R_.rand()*0+math.sin(i*2.1+u*4)*r*.25;cy=y0+dy*a-curva_*u*u;d=np.hypot((xx-cx),(yy-cy)*1.08)/r+(ruido(w,h,5,4,seed+i)-.5)*.5;m=(d<1)&(bay(h,w)>np.clip((u-.35)*1.35,0,.97)+.12*(d>.7));t=.80-.30*(xx-cx)/r*.5-.45*((yy-cy)/r*.5+.3)-.35*u;f[m]=cheia(w,h,p,t)[m]
        cola(o,f,q*w,0)
    return o
def prova(arq,*L,z=2,cor_='50586a'):
    """folha de prova: as peças lado a lado, ampliadas"""
    W=sum(a.shape[1]+10 for a in L)+10;H=max(a.shape[0] for a in L)+20;o=vazio(W,H);o[...,:3]=pal(cor_)[0];o[...,3]=255;x=10
    for a in L:cola(o,a,x,H-10-a.shape[0]);x+=a.shape[1]+10
    i=pil(o).convert('RGB');i.resize((i.width*z,i.height*z),0).save(arq);print(arq,i.size)
