"""Criaturas novas de Vorgath e da Praga, tiradas do pacote GandalfhardCore Hell (fora do Git; RP_HELL = pasta do pacote).
O pacote vem virado para a esquerda e traz só parado, andar e fim da maioria: aqui cada um vira para a direita, ganha tanga, golpe, dor e
o que faltar de movimento, sempre com os pixels do próprio desenho. O verde-doente da Praga e o olho de brasa são trocas de paleta.
Uso: RP_HELL=<pasta> python3 -I arte/bichos/inferno.py [--grava]   (sem --grava só faz /tmp/inferno-prova.png)
O chefe (hell_rainha) sai em <pasta> com CHEFE=<pasta>, no formato que arte/chefes.py lê."""
import sys,json,io,os,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));KIT=os.path.join(AQUI,'..','..','sprites-inferno.js');P=os.environ.get('RP_HELL','')
D=os.path.join(P,'GandalfHardcore The Damned Enemies and NPCs')
hx=lambda s:np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()],np.uint8)
NANQUIM=hx('12131b')[0];SUJO=hx('17120f 2b211a 43342a 5e4a3a 7c6650 9a8468');RUBRO=hx('2a0a16 45101f 681a26 8c2c2c a83e2c c4562e')
FOGO=hx('8e1716 d23a18 ff7a1c ffb63a ffe48a')
def folha(n,w,h):
    i=np.asarray(Image.open(os.path.join(D,n+'.png')).convert('RGBA')).copy();i[i[...,3]<128]=0;i[i[...,3]>0,3]=255
    q=[[i[r*h:(r+1)*h,c*w:(c+1)*w] for c in range(i.shape[1]//w)] for r in range(i.shape[0]//h)];return [[f for f in l if f[...,3].any()] for l in q]
vira=lambda f:f[:,::-1].copy()
lum=lambda a:a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
def move(f,dx=0,dy=0):
    H,W=f.shape[:2];o=np.zeros_like(f);x0,x1=max(0,dx),min(W,W+dx);y0,y1=max(0,dy),min(H,H+dy);o[y0:y1,x0:x1]=f[y0-dy:y1-dy,x0-dx:x1-dx];return o
def caixa(f,W,H,base=None):
    """põe o quadro no meio de uma célula maior, com o pé na mesma linha de baixo (ou `base` px acima dela)"""
    h,w=f.shape[:2];o=np.zeros((H,W,4),np.uint8);x=(W-w)//2;y=H-h-(base or 0);o[max(0,y):y+h,x:x+w]=f[max(0,-y):];return o
def inclina(f,topo,pe,curva=1.):
    """dobra o corpo: a linha do topo anda `topo` px e a do pé fica"""
    o=np.zeros_like(f);ys=np.where(f[...,3].any(1))[0];a=ys.min()
    for y in ys:o[y]=np.roll(f[y],int(round(topo*max(0,(pe-y)/max(1,pe-a))**curva)),0)
    return o
def claro(f,k):
    o=f.copy();m=f[...,3]>0;o[m,:3]=(f[m,:3]*(1-k)+np.array([255,250,244])*k).astype(np.uint8);return o
dor=lambda f:[claro(move(f,-1),.62),move(f,-2),claro(move(f,-1),.3)]
def pano(f,y0,y1,x0,x1,rampa,barra=(0,2,1,3,1,0,2,3,1,2,0,1)):
    """tanga rasgada: a pele do quadril vira pano, com a barra desfiada e um cinto escuro em cima"""
    o=f.copy();L=lum(f.astype(float));m=np.zeros(f.shape[:2],bool)
    for x in range(x0,x1):m[y0:y1-barra[x%len(barra)],x]=True
    m&=(f[...,3]>0)&(L>30);o[m,:3]=rampa[np.clip((L[m]/255*(len(rampa)+.6)).astype(int),1,len(rampa)-1)]
    c=np.zeros_like(m);c[y0,x0:x1]=True;c&=f[...,3]>0;o[c,:3]=rampa[0];return o
def troca(f,regra):
    o=f.copy();m=f[...,3]>0;o[...,:3][m]=regra(f[...,:3][m].astype(int),f[m][:,:3]);return o
RNG=np.random.default_rng(7)
def grao(H,W,s=3):
    """ruído em bolhas, para o corpo se desfazer em pedaços e não em chuvisco"""
    a=RNG.random((H//s+2,W//s+2));a=np.kron(a,np.ones((s,s)))[:H,:W];b=RNG.random((H,W));return a*.72+b*.28
def desfaz(f,n=7,fica=None):
    """o fim dos condenados do pacote: escurece de um lado, vira cinza e sobe. `fica` continua no chão (o caldeirão vazio)"""
    H,W=f.shape[:2];g=grao(H,W);m=f[...,3]>0;ys,xs=np.where(m);g=g*.62+(np.mgrid[:H,:W][1]-xs.min())/max(1,np.ptp(xs))*.38;q=[]
    for i in range(n):
        t=(i+.6)/n*1.25;o=f.copy();sai=m&(g<t-.26);cinza=m&(g<t)&~sai;o[sai]=0;o[cinza,:3]=NANQUIM
        p=np.zeros_like(f);v=sai&(g>t-.26-.16)&(RNG.random((H,W))<.5-.05*i);p[v,:3]=NANQUIM;p[v,3]=255;p=move(p,0,-2-i);b=(p[...,3]>0)&(o[...,3]==0);o[b]=p[b]
        if fica is not None:b=(o[...,3]==0)&(fica[...,3]>0);o[b]=fica[b]
        q.append(o)
    return q
def scale3x(a):
    H,W=a.shape;Q=np.pad(a,1);A,B,C=Q[:-2,:-2],Q[:-2,1:-1],Q[:-2,2:];Dd,E,F=Q[1:-1,:-2],a,Q[1:-1,2:];G,Hh,I=Q[2:,:-2],Q[2:,1:-1],Q[2:,2:]
    o=np.repeat(np.repeat(a,3,0),3,1);ok=(B!=Hh)&(Dd!=F)
    def p(y,x,c,v):o[y::3,x::3]=np.where(ok&c,v,E)
    p(0,0,Dd==B,Dd);p(0,1,((Dd==B)&(E!=C))|((B==F)&(E!=A)),B);p(0,2,B==F,F);p(1,0,((Dd==B)&(E!=G))|((Dd==Hh)&(E!=A)),Dd);p(1,2,((B==F)&(E!=I))|((Hh==F)&(E!=C)),F)
    p(2,0,Dd==Hh,Dd);p(2,1,((Dd==Hh)&(E!=I))|((Hh==F)&(E!=G)),Hh);p(2,2,Hh==F,F);return o
cod=lambda f:np.where(f[...,3]>0,(f[...,0].astype(np.int64)<<16|f[...,1].astype(np.int64)<<8|f[...,2])+1,0)
def dec(t):o=np.zeros(t.shape+(4,),np.uint8);m=t>0;v=t[m]-1;o[m]=np.stack([v>>16,v>>8&255,v&255,np.full(v.shape,255)],-1);return o
def maior(f):
    """1,5 vez, redesenhado na grade de 1 px (scale3x e volta pela metade, o jeito do diabrete)"""
    t=scale3x(cod(f));H,W=t.shape;h=t.reshape(H//2,2,W//2,2).transpose(0,2,1,3).reshape(H//2,W//2,4)
    L=np.where(h>0,lum(np.stack([(h-1)>>16&255,(h-1)>>8&255,(h-1)&255],-1).astype(float)),-1);n=(h[...,None]==h[...,None,:]).sum(-1)
    return dec(np.take_along_axis(h,(n*1000+L).argmax(-1)[...,None],-1)[...,0])
def dobro(f):
    """2 vezes com scale2x: a curva continua curva"""
    a=cod(f);H,W=a.shape;Q=np.pad(a,1);B,Dd,F,Hh=Q[:-2,1:-1],Q[1:-1,:-2],Q[1:-1,2:],Q[2:,1:-1];o=np.repeat(np.repeat(a,2,0),2,1);ok=(B!=Hh)&(Dd!=F)
    o[0::2,0::2]=np.where(ok&(Dd==B),Dd,a);o[0::2,1::2]=np.where(ok&(B==F),F,a);o[1::2,0::2]=np.where(ok&(Dd==Hh),Dd,a);o[1::2,1::2]=np.where(ok&(Hh==F),F,a);return dec(o)
def chama(o,x,y,i,h=5):
    """labareda de ponta de galho: 3 px de base, dança em 4 quadros"""
    H,W=o.shape[:2];d=(0,1,0,-1)[i%4];a=h+(0,1,2,1)[i%4]
    for k in range(a):
        t=k/a;l=1 if t<.55 else 0
        for dx in range(-l,l+1):
            X=x+dx+(d if t>.5 else 0);Y=y-k
            if 0<=X<W and 0<=Y<H:o[Y,X,:3]=FOGO[max(0,min(4,int(4.6-t*4.2-abs(dx)*1.3)))];o[Y,X,3]=255
SPR={}
def poe(id,anims,ritmo,lift=0,**k):SPR[id]=(anims,ritmo,lift,k)
# ── Praga: só o zumbi que explode e as moscas (o dono, 25/12/2026) ──
def podre(c,orig):
    r,g,b=c.T;L=.299*r+.587*g+.114*b;pus=(r>150)&(g>130)&(b<90);A=hx('5a1420 8c1f26 c0392c e8683a ffb060');R=hx('17131c 2b2434 443a50 625a70 8a8494 b4b0b4');t=np.clip(L/255*6.1,1,5).astype(int)
    return np.where(pus[:,None],A[np.clip(L/255*5.4,0,4).astype(int)],np.where((L>34)[:,None],R[t],orig))
def inchado(regra=None):
    a=folha('Bloated Damned',64,64);v=lambda f:vira(troca(f,regra) if regra else f);C=lambda f:pano(f,47,56,24,37,SUJO)
    par,and_,fim=[C(f) for f in a[0]],[C(f) for f in a[1]],a[2];cheio=pano(fim[0],50,57,26,37,SUJO)
    # golpe: a barriga incha, ele joga o corpo para a frente e cospe
    gol=[par[0],move(cheio,1),cheio,move(cheio,-1),inclina(par[2],-4,63,1.4),inclina(par[3],-2,63,1.4)]
    return dict(idle=[v(f) for f in par],walk=[v(f) for f in and_],attack=[v(f) for f in gol],death=[v(cheio),v(claro(cheio,.35))]+[v(f) for f in fim[1:]],hurt=dor(v(par[0])))
poe('pg_inchado',inchado(),[.8,4]);poe('pg_putrido',inchado(podre),[.8,4])
def enxame():
    """a mosca do pacote tem 23 px: sozinha some no chão. Três voam juntas, cada uma no seu compasso"""
    a=folha('Plague Flies',32,32);V=[vira(f) for f in a[0]];B=[vira(f) for f in a[1]];L=[(3,19,0,0.),(33,24,2,2.1),(18,3,1,4.2)];z=np.zeros((32,32,4),np.uint8)
    def q(i,n,aberto=1.,frente=0,estoura=None):
        o=np.zeros((64,72,4),np.uint8)
        for j,(x,y,f,s) in enumerate(L):
            k=2*np.pi*i/n;X=int(round(20+(x-20)*aberto+frente+1.6*np.sin(k+s)));Y=int(round(14+(y-14)*aberto+2.2*np.cos(k+s*1.7)));e=-1 if estoura is None else estoura-j;m=V[(i+f)%4] if e<0 else B[e] if e<len(B) else z
            r=o[max(0,Y):Y+32,X:X+32];m=m[max(0,-Y):][:r.shape[0],:r.shape[1]];w=m[...,3]>0;r[w]=m[w]
        return o
    gol=[q(0,8,1.05,-2),q(1,8,.8,-3),q(2,8,.55,2),q(3,8,.5,6),q(4,8,.7,5),q(5,8,.9,1)]
    return dict(idle=[q(i,8) for i in range(8)],walk=[q(i,8,.9,1) for i in range(8)],attack=gol,death=[q(i,8,estoura=i) for i in range(7)],hurt=dor(q(0,8)))
def gigante():
    a=folha('Plague Flies',32,32);V=[vira(dobro(f)) for f in a[0]];B=[vira(dobro(f)) for f in a[1]];t=lambda i,x=0:move(V[i%4],x,int(round(1.5*np.sin(2*np.pi*i/8))))
    return dict(idle=[t(i) for i in range(8)],walk=[inclina(t(i),2,60) for i in range(8)],attack=[t(0,-2),t(1,-4),inclina(t(2,2),3,60),inclina(t(3,5),5,60),t(4,3),t(5)],death=B,hurt=dor(V[0]))
poe('pg_mosca',enxame(),[.5,3],8);poe('pg_varejeira',gigante(),[.55,3],10)
# ── Vorgath ──
def olho_de_brasa(c,orig):
    r,g,b=c.T;roxo=(b>70)&(b>g+18);L=.299*r+.587*g+.114*b;return np.where(roxo[:,None],hx('5c1408 b8401a ff9a2a ffd860 fff4b0')[np.clip(L/255*7.2,0,4).astype(int)],orig)
def cabeca():
    a=folha('Flying Demon Head',64,64);V=[vira(maior(troca(f,olho_de_brasa))) for f in a[0]];B=[vira(maior(f)) for f in a[1]]
    return dict(idle=V,walk=[inclina(f,3,80) for f in V],attack=[move(V[1],-3,-1),move(V[2],-5,-2),move(V[3],-2),move(V[4],5,1),move(V[0],4),V[1]],death=B,hurt=dor(V[0]))
poe('inf_cabeca',cabeca(),[.55,3],8)
def retorcido():
    a=folha('Twisted Damned',64,64);C=lambda f,k=0:vira(pano(f,43,55,26,37,RUBRO[:5]))
    # o último quadro do golpe devolve a mão ao lugar; o pescoço torcido e a pele cinza de brasa ficam
    return dict(idle=[C(f) for f in a[0]],walk=[C(f) for f in a[1]],attack=[C(f) for f in a[2]],death=[C(a[3][0])]+[vira(f) for f in a[3][1:]],hurt=dor(C(a[0][0])))
poe('inf_retorcido',retorcido(),[.55,1])
def vela():
    a=folha('Skull with candle',64,64);V=[vira(caixa(f,72,72)) for f in a[0]];B=[vira(caixa(f,72,72)) for f in a[1]]
    def acesa(f,k):
        o=f.copy();r,g,b=[f[...,i].astype(int) for i in range(3)];m=(r>200)&(g>70)&(b<90)&(f[...,3]>0);o[m,:3]=(f[m,:3]*(1-k)+np.array([255,244,170])*k).astype(np.uint8);ys,xs=np.where(f[...,3]>0);x=int(np.median(xs[ys<=ys.min()+3]));chama(o,x,ys.min()+3,int(k*4),5+int(k*6));return o
    return dict(idle=V,walk=V,attack=[acesa(move(V[0],-1,-1),.2),acesa(move(V[1],-3,-2),.5),acesa(move(V[2],-2,-1),.8),acesa(move(V[3],4,1),1),acesa(move(V[4],3),.5),V[5]],death=B,hurt=dor(V[0]))
poe('inf_vela',vela(),[.6,3],6)
def azul(n,w,h):
    a=folha(n,w,h);return [[vira(f) for f in l] for l in a]
def em_azul():
    a=azul('Burning Damned blue',64,64);poe('inf_azul',dict(idle=a[0],walk=a[1],attack=a[2],death=a[3],hurt=dor(a[0][0])),[.6,1])
    b=azul('Burning Skull blue',64,64);poe('inf_cranio_azul',dict(idle=b[0],walk=b[0],attack=[move(b[0][0],-2),move(b[0][1],-4,-1),move(b[0][2],-2,-1),move(b[0][3],5),move(b[0][4],3)],death=b[1],hurt=dor(b[0][0])),[.5,3],6)
em_azul()
def arvore():
    f=folha('Tree Damned',64,64);base,fim=f[0][0],f[0][1:]
    o=base.copy();o=caixa(o,80,72);PONTAS=[(47,21),(33,28),(23,41),(51,34)];ox=8;oy=8
    def viva(i,topo=0.,pes=None,fogo=5):
        g=o.copy();ys,xs=np.where(g[...,3]>0);pe=ys.max()
        # brasa por dentro: os olhos e as frestas do tronco
        L=lum(g.astype(float));m=(g[...,3]>0)&(L<40);n=np.zeros_like(m);n[28:32,32:42]=True;olho=m&n&(np.pad(~m,1)[1:-1,:-2]|np.pad(~m,1)[1:-1,2:])
        g[24+oy-4:24+oy,30+ox-8:38+ox]=g[24+oy-4:24+oy,30+ox-8:38+ox]
        fr=(g[...,3]>0)&(L>30)&(L<62)&(np.mgrid[:72,:80][0]>pe-26)&((np.mgrid[:72,:80][1]*7+np.mgrid[:72,:80][0]//3*5)%13==0);g[fr,:3]=FOGO[1+(i%2)]
        t=1.7*np.sin(2*np.pi*i/8)+topo;g2=inclina(g,t,pe-10,1.2)
        if pes is not None:
            # raízes que andam: três feixes sobem um de cada vez
            for a_,b_,s in ((0,36,0),(36,44,3),(44,80,5)):
                k=max(0,int(round(2.4*np.sin(2*np.pi*(pes+s)/8))))
                if k:c=g2[pe-8:pe+1,a_:b_].copy();g2[pe-8:pe+1,a_:b_]=0;g2[pe-8-k:pe+1-k,a_:b_]=np.where(c[...,3:]>0,c,g2[pe-8-k:pe+1-k,a_:b_])
        for j,(x,y) in enumerate(PONTAS):chama(g2,x+int(round(t*max(0,(pe-10-y)/max(1,pe-10-ys.min()))**1.2)),y+0,i+j,fogo)
        return vira(g2)
    k=[(viva(i)) for i in range(8)]
    return dict(idle=k,walk=[viva(i,pes=i,topo=-1) for i in range(8)],attack=[viva(0,3,fogo=6),viva(1,6,fogo=8),viva(2,2,fogo=9),viva(3,-7,fogo=9),viva(4,-5,fogo=7),viva(5,-2)],death=desfaz(k[0],7),hurt=dor(k[0]))
poe('inf_arvore',arvore(),[.75,3])
def mina():
    a=folha('Demon Mine',64,64);V=[vira(caixa(f,80,72,4)) for f in a[0]];B=[vira(caixa(f,80,72,4)) for f in a[1]];br=lambda f,k:troca(f,lambda c,o:np.where(((c[:,0]>150)&(c[:,1]<190))[:,None],(c*(1-k)+np.array([255,150,40])*k).astype(int),c))
    return dict(idle=V,walk=V,attack=[move(V[0],-3),move(br(V[1],.3),-5,-1),br(V[2],.6),move(br(B[0],.8),7,1),move(br(V[4],.5),4),V[5]],death=[br(B[0],.5)]+B[1:],hurt=dor(V[0]))
poe('inf_mina',mina(),[.55,3],7)
def krampus():
    a=folha('Krampus',64,80)[0];Q=[caixa(f,96,88) for f in a];pe=87
    def anda(i):
        f=Q[i%6];o=np.zeros_like(f);s=np.sin(2*np.pi*i/8);dy=-int(round(1.2*abs(np.cos(2*np.pi*i/8))))
        # a barra do manto fica para trás e volta: é o passo por baixo dela
        for y in range(88):k=max(0,(y-62)/26);o[y]=np.roll(f[y],int(round(3.2*s*k*k)),0)
        c=move(o,0,dy);c[86:]=np.where(o[86:]>0,o[86:],c[86:]);return c
    def tocha(f,k):
        o=f.copy();r,g,b=[f[...,i].astype(int) for i in range(3)];m=(r>200)&(g>90)&(b<120)&(f[...,3]>0);m[40:]=False;ys,xs=np.where(m)
        if len(ys):x,y=int(np.median(xs)),int(ys.max());chama(o,x-1,y,k,8+k*2);chama(o,x+1,y+1,k+1,6+k*2)
        return o
    gol=[inclina(Q[0],3,pe,1.3),tocha(inclina(Q[1],6,pe,1.3),1),tocha(inclina(Q[2],5,pe,1.3),3),tocha(inclina(Q[3],-7,pe,1.3),4),tocha(inclina(Q[4],-5,pe,1.3),2),inclina(Q[5],-2,pe,1.3)]
    return dict(idle=[vira(f) for f in Q],walk=[vira(anda(i)) for i in range(8)],attack=[vira(f) for f in gol],death=desfaz(vira(Q[0]),8),hurt=dor(vira(Q[0])))
poe('inf_krampus',krampus(),[.7,3])
def caldeirao():
    a=folha('The Devil',96,112);Q=[caixa(f,112,128) for f in a[0]];vazio=caixa(a[4][0],112,128);piso=127
    vazio=vazio if vazio[...,3].any() else None
    # o caldeirão vazio do pacote está noutra coluna: encaixa pela largura e pelo pé
    c=lambda f:np.where((f[108:,:,3]>0).any(0))[0]
    vz=np.where(vazio[...,3].any(0))[0];cheio=Q[0];r=np.where(cheio[100:122,:,3].any(0))[0]
    vazio=move(vazio,int(round((r.min()+r.max())/2-(vz.min()+vz.max())/2)),piso-int(np.where(vazio[...,3].any(1))[0].max()))
    def fogo(f,k):
        """a labareda do caldeirão cresce k px: cada coluna do fogo é esticada para cima, sem abrir furo"""
        o=f.copy();R,G,B=[f[...,i].astype(int) for i in range(3)];m=(R>190)&(G>40)&(G<215)&(B<70)&(f[...,3]>0);m[:80]=False;m[102:]=False
        for x in np.where(m.any(0))[0]:
            ys=np.where(m[:,x])[0];y0,y1=ys.min(),ys.max();n=y1-y0+1;h=n+int(round(k*(1+.35*np.sin(x*.9+k))));alvo=np.arange(h);fonte=y0+(alvo*n//h)
            for j,y in zip(alvo,fonte):
                if m[y,x]:o[y1-h+1+j,x]=f[y,x]
        return o
    def pula(i):
        h=(0,2,5,7,6,3,0,0)[i];f=Q[i%7];o=move(f,0,-h)
        if i in(6,7):o=np.zeros_like(f);o[1:]=f[:-1];o[127]=f[127]
        return o
    gol=[fogo(Q[0],1),fogo(Q[2],2),fogo(inclina(Q[4],3,120,1.2),4),fogo(inclina(Q[6],-5,120,1.2),6),fogo(inclina(Q[1],-3,120,1.2),4),fogo(Q[3],2)]
    return dict(idle=[vira(f) for f in Q],walk=[vira(pula(i)) for i in range(8)],attack=[vira(f) for f in gol],death=desfaz(vira(Q[0]),8,vira(vazio)),hurt=dor(vira(Q[0])))
poe('inf_caldeirao',caldeirao(),[.8,3])
# ── Chefe: a Rainha. Vestida (loja de aplicativo) e virada para a direita; o tamanho de chefe sai de arte/chefes.py ──
def rainha():
    a=folha('Large Skull',128,128);topo=lambda f:(lambda ys,xs:(int(ys.min()),float(xs[ys<=ys.min()+2].mean())))(*np.where(f[...,3]>0));t0=topo(a[0][0])
    def veste(f):
        """saia até o tornozelo e corpete fechado: a pele abaixo do peito vira o pano da coroa; o braço de apoio, o rosto e o ombro ficam"""
        ty,tx=topo(f);dy,dx=ty-t0[0],int(round(tx-t0[1]));o=f.copy();R,G,B=[f[...,i].astype(int) for i in range(3)];L=lum(f.astype(float));pele=(f[...,3]>0)&(R>150)&(G>95)&(B>70)&(R>B+20)
        yy,xx=np.mgrid[:128,:128];y,x=yy-dy,xx-dx;z=np.zeros_like(pele)
        z|=(y>=25)&(y<=49)&(x>=43)&(x<=66)&~((y<=29)&(x<=50));z|=(y>=34)&(y<=50)&(x>=43)&(x<=66);z|=(y>=23)&(y<=27)&(x>=55)&(x<=64)
        m=pele&z;r=RUBRO[[1,2,3,4]];o[m,:3]=r[np.clip(((L[m]-120)/125*4).astype(int),0,3)]
        # o contorno entre as pernas fecha a saia; o pé fica de sapato escuro
        pe=m&((y>=46)|((y>=37)&(x<=48)));o[pe,:3]=RUBRO[0];return o
    v=lambda l:[vira(veste(f)) for f in l];par=v(a[0]);sopro=v(a[1]+a[2][:3]);fim=[par[0]]+[vira(veste(f)) if i<2 else vira(f) for i,f in enumerate(a[3])]
    def cetro(f,k):
        o=f.copy();ys,xs=np.where(f[...,3]>0);y=ys.min();x=int(round(xs[ys<=y+2].mean()));chama(o,x-1,y+3,k,6+k);chama(o,x+1,y+4,k+2,5+k);return o
    ergue=[par[0],cetro(move(par[1],-1,-1),1),cetro(move(par[2],-2,-2),2),cetro(move(par[3],-2,-3),4),cetro(move(par[4],-1,-3),6),cetro(move(par[5],2,1),7),cetro(move(par[6],3,2),5),cetro(move(par[7],1,1),3),par[8]]
    return dict(idle=par,attack=sopro,attack2=ergue,death=fim,hurt=dor(par[0]))
def medidas(an):
    a=np.max(np.stack([f[...,3] for f in an['idle']]),0)>0;ys,xs=np.where(a);f0=an['idle'][0][...,3]>0;xx=np.where(f0)[1];yy=np.where(f0)[0]
    return dict(foot=int(ys.max()),ax=int(round((np.percentile(xx,8)+np.percentile(xx,92))/2)),height=int(np.ptp(yy)+1),width=int(np.percentile(xx,97)-np.percentile(xx,3)+1))
def tira(fs):
    h,w=fs[0].shape[:2];S=np.zeros((h,w*len(fs),4),np.uint8)
    for i,f in enumerate(fs):S[:,i*w:(i+1)*w]=f
    return Image.fromarray(S)
def kit():
    K={}
    for id,(an,ritmo,lift,k) in SPR.items():
        h,w=an['idle'][0].shape[:2];K[id]={'w':w,**medidas(an),'scale':1,'mirror':False,'four':False,'lift':lift,'ritmo':ritmo,'anims':{}}|k
        for n,fs in an.items():
            b=io.BytesIO();tira(fs).save(b,'WEBP',lossless=True,quality=100,method=6,exact=True);K[id]['anims'][n]={'n':len(fs),'w':w,'h':h,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
    return K
def grava_chefe(pasta):
    an=rainha();os.makedirs(pasta,exist_ok=True);m=medidas(an)
    for n,fs in an.items():tira(fs).save(os.path.join(pasta,'w_rainha-%s.png'%n))
    json.dump({'w':128,**m,'scale':1,'mirror':False,'four':False,'lift':6,'anims':{n:{'n':len(fs)} for n,fs in an.items()}},open(os.path.join(pasta,'w_rainha.json'),'w'));print('chefe',m)
if __name__=='__main__':
    if os.environ.get('CHEFE'):grava_chefe(os.environ['CHEFE']);sys.exit()
    R=[(id,[tira(fs) for fs in an.values()]) for id,(an,*_) in SPR.items()];W=max(sum(i.width+6 for i in l) for _,l in R);H=sum(max(i.height for i in l)+4 for _,l in R);o=Image.new('RGB',(W,H),(66,52,54));y=0
    for id,l in R:
        x=0
        for i in l:o.paste(i,(x,y),i);x+=i.width+6
        y+=max(i.height for i in l)+4
    o.save('/tmp/inferno-prova.png');print(o.size)
    K=kit()
    for id,k in K.items():print(id,{a:b for a,b in k.items() if a!='anims'},sum(len(a['src']) for a in k['anims'].values())//1024,'KB')
    if '--grava' in sys.argv:
        s=open(KIT,encoding='utf8').read();i=s.index('{"inf_condenado"');velho,fim=json.JSONDecoder().raw_decode(s[i:]);velho.update(K)
        open(KIT,'w',encoding='utf8').write(s[:i]+json.dumps(velho,separators=(',',':'),ensure_ascii=False)+s[i+fim:]);print('gravado')
