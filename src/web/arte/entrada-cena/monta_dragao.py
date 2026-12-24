import pickle,sys
from dragao import *
from lugar import TMP
# Coordenadas da cena de 800 x 520; a folha do dragão começa em x = X0.
X0,Y0=170,-76;W,H=(800-X0)*S,(520-Y0)*S
D=lambda P:[(p[0]-X0,p[1]-Y0)+tuple(p[2:]) for p in P]
PELE='08080c 15161e 24262f 363a45 4c5160 666d80'
partes=[]
def nova(n):p=Parte(W,H,n);partes.append(p);return p
# ---------- asas ----------
def asa(nome,ombro,cot,pulso,dedos,abre,z,claro=1.,seed=5,rasgos=()):
    """dedos: lista de curvas do pulso à ponta; entre dois dedos vai a pele, funda no meio e recortada na borda"""
    p=nova(nome);T=np.full((H,W),-1.,np.float32);U=np.zeros((H,W),np.float32);G=np.zeros((H,W),np.float32)
    C=[curva([pulso]+d,20) for d in dedos];C=[np.stack([np.interp(np.linspace(0,1,90),np.linspace(0,1,len(c)),c[:,i]) for i in(0,1)],1) for c in C]
    for q,(A,B) in enumerate(zip(C,C[1:])):
        n=46;s=np.linspace(0,1,n);t=np.linspace(0,1,90);f=abre[q] if isinstance(abre,(list,tuple)) else abre
        M=A[:,None]*(1-s)[None,:,None]+B[:,None]*s[None,:,None];c=(4*s*(1-s))[None,:]*(t**2.2)[:,None]*f;M=M*(1-c[...,None])+np.array(pulso)*c[...,None] # a borda entra em arco
        Q=np.round((M-[X0,Y0])*S).astype(np.int32)
        for i in range(89):
            for j in range(n-1):
                pol=np.array([Q[i,j],Q[i+1,j],Q[i+1,j+1],Q[i,j+1]]);tt,ss=float((t[i]+t[i+1])/2),float((s[j]+s[j+1])/2)
                cv2.fillConvexPoly(T,pol,tt);cv2.fillConvexPoly(U,pol,ss);cv2.fillConvexPoly(G,pol,q)
    m=T>=0;T=np.clip(cv2.GaussianBlur(np.maximum(T,0),(0,0),3)/np.maximum(.3,cv2.GaussianBlur(m.astype(np.float32),(0,0),3)),0,1);U=cv2.GaussianBlur(U,(0,0),2);n1=ruido(H,W,40*S,seed);n2=ruido(H,W,9*S,seed+1);sag=np.sin(np.pi*U);r=cv2.GaussianBlur((np.sin(U*np.pi*5+n1*11)*.5+.5).astype(np.float32),(0,0),2*S)
    h=-sag*9+(r-.5)*2.6*np.clip(T*1.6,0,1)+(n2-.5)*2.;p.z=np.where(m,(z-6+h)*S,p.z).astype(np.float32);p.r[:]=20
    k=(.16+.60*T**1.1*(.55+.45*sag)+(n1-.5)*.36+(n2-.5)*.20+(r-.5)*.12)*claro;p.pinta(m,rampa('2a1210 5a2a1c 96502e cf8850 eebb82 fae3bd',k),1.,.10)
    ve=np.abs(np.sin(U*np.pi*3.+n1*5)*8-n2*5+T*2);p.pinta(m&(ve<.35)&(T<.9),hexa('6a3018')[0],.45) # veias
    for x,y,a,b,g in rasgos:
        yy,xx=np.mgrid[0:H,0:W]/S;c,s_=math.cos(g),math.sin(g);q=((xx+X0-x)*c+(yy+Y0-y)*s_)/a;w=(-(xx+X0-x)*s_+(yy+Y0-y)*c)/b;p.z[(q*q+w*w+(n2-.5)*.9<1)]=-999
    o=nova(nome+'-osso')
    for i,(d,c) in enumerate(zip(dedos,C)):
        e=[(x,y,3.6*(1-t_)+.9) for (x,y),t_ in zip(c[::9],np.linspace(0,1,len(c[::9])))]
        if i<len(dedos)-1 or True:o.tubo(D(e),z=z,cor='2a2c36',br=.4)
    o.tubo(D([(*ombro,21),((ombro[0]*.5+cot[0]*.5),(ombro[1]*.5+cot[1]*.5)-4,15),(*cot,11)]),z=z+1,cor='2a2c36',br=.35,k=3);o.tubo(D([(*cot,11),((cot[0]+pulso[0])/2+3,(cot[1]+pulso[1])/2-3,8.5),(*pulso,7.5)]),z=z+1,cor='2a2c36',br=.35,k=3)
    pele(o,4.,4.,.35,seed+3,PELE,.42*claro+.05);g=nova(nome+'-garra');espinho(g,pulso[0]-X0,pulso[1]-Y0,-2.2,24,4.4,z=z+4,curvo=-.22);chifre(g,passo=5);return p
# asa de trás, aberta por cima da cabeça
asa('asa-tras',(470,300),(424,196),(372,92),[[(304,92),(240,128),(196,204)],[(318,124),(278,190),(266,258)],[(352,150),(338,214),(346,268)],[(396,170),(410,236),(440,288)]],[.30,.32,.30],-60,.62,5,[(268,196,7,3,.9)])
# asa da frente
asa('asa-frente',(548,286),(566,170),(520,42),[[(470,-6),(424,-40),(398,-66)],[(552,-14),(620,-46),(716,-62)],[(604,40),(690,60),(800,120)],[(610,92),(690,150),(770,236)],[(590,150),(620,220),(650,300)]],[.45,.30,.30,.30],-30,.95,15,[(706,96,10,4,.5),(660,206,6,3,1.2)])
# ---------- corpo ----------
c=nova('rabo');c.tubo(D([(690,400,46),(760,430,34),(830,440,24)]),z=-26,k=6);pele(c,7,8,.7,31,PELE)
c=nova('perna-tras');c.tubo(D([(706,360,52),(690,430,44),(652,470,26),(668,500,17)]),z=-4,k=10);pele(c,6.5,7,.65,33,PELE,.42)
c=nova('corpo');c.tubo(D([(448,360,54),(520,338,74),(600,346,70),(690,350,66),(790,392,46)]),z=-18,ach=.9,k=10);c.bola(516-X0,322-Y0,48,40,26,.3,z=30,k=22);musculo(c,58,2.6,44);pele(c,7.5,8.5,.8,35,PELE,.40);placas(c,1,17,lim=.52)
# ---------- pata de lá, no chão ----------
def pata(nome,P,mao,z,seed,claro=1.,esc=1.,dedos=((-1.05,30),(-.55,34),(-.05,33),(.45,26))):
    p=nova(nome);p.tubo(D(P),z=z,k=8);p.bola(mao[0]-X0,mao[1]-Y0-4*esc,17*esc,11*esc,10*esc,z=z+2,k=6);musculo(p,seed+5,1.7,20);t=pele(p,5.2,5.6,.6,seed,PELE,.44*claro)
    d=nova(nome+'-dedos');g=nova(nome+'-unhas')
    for i,(a,l) in enumerate(dedos):
        x,y=mao[0]+(-13+i*9)*esc,mao[1]+(1+[0,2,3,1][i])*esc;dx=(-.62+i*.34);l=l*esc;e=[(x,y-5*esc,7*esc),(x+dx*l*.45-2,y-7*esc,7.2*esc),(x+dx*l*.8-3,y+3*esc,6*esc)]
        d.tubo(D(e),z=z+6+i%2*2,cor='2a2c36',br=.4,k=2);u=e[-1];g.tubo(D([(u[0],u[1]-1,5*esc),(u[0]+dx*9*esc-4*esc,u[1]+5*esc,3.8*esc),(u[0]+dx*13*esc-6*esc,u[1]+15*esc,.6)]),z=z+9,cor='d9dde2',br=.6)
    pele(d,4.4,4.6,.5,seed+1,PELE,.48*claro);chifre(g,passo=30,P='30303c 6a6c7c a9afbb dfe5e8 ffffff')
pata('pata-la',[(470,384,34),(446,430,24),(462,470,16),(452,492,14)],(450,492),-24,41,.72,.82)
# ---------- pescoço e peito ----------
# crista de espinhos nas costas do pescoço
e=nova('espinhos')
for x,y,a,l,r in((424,204,-1.75,17,4.6),(446,200,-1.35,22,5.4),(470,210,-.95,26,6),(492,232,-.55,28,6.4),(507,262,-.18,28,6.6),(511,296,.06,25,6.2)):espinho(e,x-X0,y-Y0,a,l,r,z=14,curvo=.16)
chifre(e,passo=40,P='6a6470 a59ca0 d8d0c8 f6f0e2 ffffff')
n=nova('pescoco');n.tubo(D([(404,232,25),(438,226,28),(470,250,32),(478,292,37),(462,336,45),(446,380,50),(462,424,38)]),z=6,k=8);musculo(n,57,1.2,30)
pele(n,5.6,6.2,.75,51,PELE,.44);placas(n,1,12.5,lim=.02,seed=52)
# pata da frente, erguida sobre a pedra
pata('pata-ca',[(520,322,30),(508,356,41),(484,404,31),(450,434,19),(426,466,14.5),(420,486,14)],(416,484),26,61,1.,1.)
# ---------- cabeça ----------
import cabeca;cabeca.monta(nova,D,X0,Y0,PELE,partes)
if __name__=='__main__':
    pickle.dump([(p.nome,p.z.astype(np.float32),p.cor.astype(np.uint8),p.br) for p in partes],open(TMP+'/dragao.pkl','wb'),4);print([p.nome for p in partes])
