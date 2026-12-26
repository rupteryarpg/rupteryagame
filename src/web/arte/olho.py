#!/usr/bin/env python3
"""Olho da Ruptura, chefe da quest O Aprendiz Perdido: um olho dentro de uma casca de pedra, com cílios de cristal, raízes que pendem e pedaços de
mundos girando em volta. Tudo desenhado aqui, com a pedra, a relva e o mármore dos mapas do jogo.
  python3 arte/olho.py [folha.png]     grava sprites-quests.js (questsKit); com o nome, grava também a folha para olhar
No olho só existe a piscada: a íris não anda, não cresce, e a pupila tem sempre a mesma largura. Nos golpes a pálpebra fecha, abre mais e a luz acende.
Os pedaços de mundo vão e voltam: cada um acaba o laço onde começou.
Cor em planos limpos, sem pontilhado, como os outros chefes (Minotauro, Grifo): cada material tem de quatro a seis tons."""
import os,sys,json,math,random
AQUI=os.path.dirname(os.path.abspath(__file__));LT=os.path.join(AQUI,'lateral');sys.path[:0]=[LT]
from colosso import *
import ruptura as RU,fenda as F,altheon as A,cidade as C
from cena import uri
from pecas import bloco
W,H,CX,CY,R=196,198,98,95,36
PEDRA=pal('120c1e 2a2140 4a3b66 75629a a897c4 dccff0');CARNE=pal('1c0a24 34123e 561c5c 80307e aa4c9c d07cbc f0b4dc');RAIZ=pal('160a28 32164e 5a2c86 8a4cba c48aea');CRIS=pal('1c0c3c 3a1a84 5a2cb8 8a54e4 b88cfa e4d0ff ffffff')
IRIS=pal('061028 0a2050 0e3e88 1a6cc0 34a4e0 74dcf4 c8fcff ffffff');BRANCO=pal('4a3a68 8a78a4 c4b4d0 ece2ee')
yy,xx=grade(W,H)
TEMPLO=['..WWWWWWWWWWW.','.LWWWWWWWWLLGg','.gGGGGGGGGGGg.','..WLG....WLG..','..WLG....WLG..','..WLG....WLG..','..WLG....WLG..','..WLG....WLG..','..WLG....Lg...','..WLG.........','..WLG....G....','.WWLLG..WWLG..']      # duas colunas e a viga, com uma partida
def carimbo(L,p):
    o=vazio(max(map(len,L)),len(L))
    for y,l in enumerate(L):
        for x,c in enumerate(l):
            if c in p:o[y,x,:3]=p[c];o[y,x,3]=255
    return o
def cristalzinho():
    o=vazio(15,15);a,b=np.mgrid[0:15,0:15]                                                                 # três lâminas pequenas, sem contorno próprio
    for x,h_,i in ((3,9,-.22),(11,8,.26),(7,14,0.)):
        X=(b-x)-(14-a)*i;l=np.clip((14-(14-h_)-(14-a))/3.+.4,0,2.1);m=(14-a<h_)&(np.abs(X)<=l);o[m,:3]=CRIS[np.where(X<-.4,5,np.where(X<.9,4,2))[m]];o[m,3]=255
    return o
def pecas():
    """os pedaços de mundos que giram em volta"""
    MAR=pal(RU.MUNDOS['templo'][2]);CR=pal(RU.MUNDOS['cripta'][2]);return [contorna(a,'08040e') for a in (RU.ilhota(30,22,41,'cripta',recorta(bloco(12,13,5,CR))[1:-1,1:-1],fio=False),RU.ilhota(26,18,45,'templo',carimbo(TEMPLO,dict(W=MAR[7],L=MAR[6],G=MAR[5],g=MAR[3])),fio=False),RU.ilhota(30,20,25,'selva',fio=False),RU.ilhota(26,18,27,'gelo',fio=False),RU.ilhota(28,20,37,'alem',cristalzinho(),fio=False),RU.ilhota(28,20,33,'brasa',fio=False))]
PC=[recorta(a) for a in pecas()];ALTO=(-20,7,2,-34,0,-46)                                          # altura de cada um em volta do olho
CILIOS=[(-2.62,27,8.),(-2.22,36,9.2),(-1.80,46,10.4),(-1.38,50,10.8),(-.98,42,9.8),(-.58,32,8.6),(-2.96,18,6.6)] # ângulo, comprimento, largura
def lamina(o,x0,y0,a,l,w,brilho):
    """cristal lapidado: três faces, a da luz clara e a de baixo escura, com a ponta acesa"""
    dx,dy=math.cos(a),math.sin(a);s=(xx-x0)*dx+(yy-y0)*dy;q=-(xx-x0)*dy+(yy-y0)*dx;f=s/l;la=np.where(f<.62,w*(.62+.38*np.clip(f/.62,0,1)),w*np.clip((1-f)/.38,0,1))*.5
    m=(s>-6)&(f<1)&(np.abs(q)<la);luz=(-.52*-dy+-.72*dx);u=q/np.maximum(la,.6)*(1 if luz<0 else -1)            # u<0: face virada para a luz
    t=np.where(u<-.30,4.,np.where(u<.34,3.,2.))+(f>.62)+np.floor(brilho*2.4*(f>.35)+.2)-(s<7);t=np.where(np.abs(u+.30)<.14,t+1.,t);k=np.clip(t,0,6).astype(int);o[m,:3]=CRIS[k[m]];o[m,3]=255
def quadro(t=0.,abre=.62,brilho=0.,sobe=0.,junta_=1.,raiz=0.,cilio=0.,morto=0.,giro=None):
    """t: 0 a 1 no laço · abre: abertura da pálpebra · brilho: luz da íris · junta_: distância dos pedaços · giro: quanto eles andaram em volta (radianos) · cilio: quanto os cristais se abrem"""
    o=vazio(W,H);y0=CY+sobe;v=.20*math.sin(6.283*t) if giro is None else giro
    P=[]                                                                                                  # pedaços: atrás e na frente
    for k,a in enumerate(PC):
        g=6.283*(k/len(PC))+.26+v;X=CX+math.cos(g)*76*junta_;Y=y0+21+(math.sin(g)*17+ALTO[k])*junta_+2.2*math.sin(6.283*t+k*1.7);P.append((math.sin(g),a,int(round(X)),int(round(Y))))
    P.sort(key=lambda q:q[0])
    def solta(q):
        s,a,X,Y=q;b=a.copy();f=.74+.26*(s+1)/2;b[...,:3]=np.clip(b[...,:3]*f,0,255).astype(np.uint8);cola(o,b,X-a.shape[1]//2,Y-a.shape[0]//2)
    for q in P:
        if q[0]<0:solta(q)
    tras,o=o,vazio(W,H)
    for k,(a,l,w) in enumerate(CILIOS):                                                                   # cílios de cristal, atrás da casca
        a2=a+(a+1.57)*cilio*.16;r=R-7+cilio*3;lamina(o,CX+math.cos(a2)*r,y0+math.sin(a2)*r*.96,a2,l+cilio*7+1.5*math.sin(6.283*t+k),w,brilho*.8+.35*max(0,math.sin(6.283*(t*2-k/7))))
    b=Barro(W,H)
    for k,(x,l,w,f) in enumerate(((-19,38,6.,0.),(-7,54,7.,1.3),(6,60,7.4,2.6),(18,43,6.4,3.9))):       # raízes que pendem
        L=[(CX+x*.9,y0+24,w)]
        for j in range(1,6):u=j/5;L.append((CX+x*(1+.35*u)+(5+9*u)*math.sin(6.283*(t+raiz)+f-u*2.4)*u,y0+26+l*u*(1-.10*raiz),w*(1-u)**.8+.9))
        b.tubo(L,z=-6-k%2*4,ach=.9,mat=2,anel=(6.5,.9))
    b.bola(CX,y0,R,R*.96,rz=31,z=0,mat=0);D=np.hypot(xx-CX,(yy-y0)/.96);casca=D<R
    b.pedra(11,25,alt=5.6,ach=1.1,fino=.10,junta=1.9,so=casca)
    # abertura em amêndoa: canto de fora mais baixo; a pálpebra é a própria pedra
    U=(xx-CX-3)/(R*.86);sup=np.sqrt(np.clip(1-np.abs(U)**2.1,0,1));cima=y0-R*.80*abre*sup-1+U*2.2;baixo=y0+R*.58*abre*sup+1+U*2.2;olho=(yy>cima)&(yy<baixo)&(np.abs(U)<.98)&casca
    beira=nd.binary_dilation(olho,iterations=4)&~olho&casca;b.Z=np.where(beira,b.Z+4.6,b.Z);b.Z=np.where(olho,np.sqrt(np.clip((R-6)**2-D**2,0,None))*.74-3,b.Z);b.mat=np.where(olho,1,b.mat)
    c=b.pinta([PEDRA,BRANCO,RAIZ],7,amb=.20,dif=.76,mancha=.04,grao=.0,alcance=14,contorno=False,pont=0,limpo=5,suave=1.1)
    if olho.any():
        gx,gy=CX+7,y0+1.5;d=np.hypot(xx-gx,(yy-gy)*1.02);an=np.arctan2(yy-gy,xx-gx);ri=15.8
        ve=olho&(d>ri+1)&(np.abs(np.sin(an*4.5+np.sin(d*.33)*.9))<.13+.05*np.sin(d*.8))&(D>15);c[ve,:3]=CARNE[4] if morto<.5 else PEDRA[3]                 # veias
        i=olho&(d<ri);e=d/ri;raio=(np.abs((an/6.283*14+.5)%1-.5)*6.283/14*d<.62)&(e>.46)&(e<.86)      # anéis e raios de 1 px
        k=np.where(e>.86,2,np.where(e>.46,3,4))+raio*1+((yy-gy)>5)*(e<.86)*1+np.floor(brilho*2.6);c[i,:3]=(IRIS if morto<.5 else PEDRA)[np.clip(k,0,7 if morto<.5 else 5).astype(int)][i]
        z=olho&(d<ri)&(d>ri-1.7);c[z,:3]=IRIS[0]
        s=olho&(np.abs(xx-gx)<np.clip(4.2*(1-((yy-gy)/13.)**2),0,9));c[s,:3]=(4,2,12)                              # fenda da pupila
        z=olho&nd.binary_dilation(s,iterations=1)&~s&(d<ri);c[z,:3]=IRIS[5 if brilho<.4 else 7]
        sb=olho&(yy-cima<6);c[sb,:3]=(c[sb,:3]*.55).astype(np.uint8)   # sombra da pálpebra
        for x,y,r in ((-8,-8,2.7),(-3,-12,1.2)):z=olho&(np.hypot(xx-gx-x,yy-gy-y)<r)&(morto<.5);c[z,:3]=(255,255,255)
    m=c[...,3]>0;o[m]=c[m]
    # rachas entre as placas da casca: linha escura de 1 px com um fio claro embaixo, falhada, como as dobras dos outros chefes
    rac=casca&(D<R-2.5)&~olho&~beira&(facetas(W,H,11,25,1.1)[1]<.75)&(ruido(W,H,9,9,37)>.30);luzr=np.roll(rac,1,0)&~rac&casca&~olho&~beira
    # a casca vem de mundos diferentes: relva de um lado, mármore do outro, e a costura acesa entre eles
    n=fbm(W,H,22,22,31,3);lado=casca&~olho&(~beira);g=luma3(o);z=lado&((xx-CX)+(n-.5)*40<-17)&((yy-y0)+(ruido(W,H,7,40,41)-.5)*26<5)
    V=pal('0c1a18 142a24 1e4232 2f5e3e 4a7f48 6fa052 a0c46a');gr=ruido(W,H,2.4,4.2,17);t_=np.clip(np.floor(g/50+gr*2.6-.6),0,6).astype(int);o[z,:3]=V[t_][z]
    r=random.Random(5);ys,xs=np.where(z&~np.roll(z,-1,0)&lado)                                                # capim que pende na beira de baixo da relva
    for X,Y in sorted(set(zip(xs.tolist(),ys.tolist()))):
        if (X*7+Y*3)%5<3:
            for q in range(r.randrange(2,6)):
                if Y+q<H and (casca&~olho)[Y+q,X]:o[Y+q,X,:3]=V[max(1,5-q) if (X+Y)%2 else max(1,4-q)];z[Y+q,X]=True
    y_=lado&((xx-CX)+(n-.5)*40>20);MB=pal('201e2e 38364a 585668 7c7a88 a09ea4 c4c2be e6e2da');vm=np.abs(np.sin((xx*.6+yy)*.13+4*fbm(W,H,26,20,23,3)))<.09;o[y_,:3]=MB[np.clip(limpa(np.clip(np.floor(g/40-.1),0,6).astype(int),5)-vm*1,0,6)][y_]
    g=luma3(o);o[luzr,:3]=np.clip(o[luzr,:3]*1.16+8,0,255).astype(np.uint8);o[rac,:3]=(o[rac,:3]*.42+np.array(PEDRA[0])*.35).astype(np.uint8)
    for q in (z,y_):e=nd.binary_dilation(q)&lado&~q;o[e,:3]=CRIS[4 if brilho<.5 else 5]
    if brilho>.05:                                                                                       # a luz do olho bate na beira da pálpebra
        e=beira;o[e,:3]=np.clip(o[e,:3]*(1-.45*brilho)+IRIS[6][None]*.45*brilho,0,255).astype(np.uint8)
    o=contorna(o,'08040e')[1:-1,1:-1];cola(tras,o,0,0);o=tras
    for q in P:
        if q[0]>=0:solta(q)
    return o
def luma3(a):return (a[...,:3]*[.3,.59,.11]).sum(-1)
def anims():
    """parado: 12 quadros com uma piscada · attack: o olhar (abre até arder e solta) · attack2: puxa os pedaços para dentro e estoura · hurt · death"""
    s=lambda t:2.4*math.sin(6.283*t);A_={}
    pisca={8:.30,9:.0,10:.34};A_['idle']=[quadro(i/12,abre=pisca.get(i,.62),sobe=s(i/12)) for i in range(12)]
    A_['attack']=[quadro(i/10,a,b,s(i/10)-e,1.,0.,c,giro=.20*math.sin(6.283*i/10)) for i,(a,b,c,e) in enumerate(((.60,0.,.0,0),(.46,.05,-.2,1),(.34,.12,-.4,1),(.26,.20,-.6,2),(.20,.30,-.7,2),(.16,.42,-.7,3),(.18,.55,-.6,3),(.56,.80,.2,3),(.95,1.,1.,3),(.70,.20,.2,1)))]
    A_['attack2']=[quadro(i/10,a,b,s(i/10)+e,j,r_,c,giro=math.radians(v)) for i,(a,b,j,r_,c,e,v) in enumerate(((.62,.05,.94,0,-.2,-1,-6),(.66,.12,.85,.1,-.4,-2,-15),(.68,.20,.75,.15,-.6,-3,-25),(.70,.28,.65,.2,-.8,-4,-34),(.66,.36,.57,.3,-1.,-4,-40),(.54,.42,.51,.35,-1.1,-3,-42),(.44,.50,.50,.35,-1.1,-1,-30),(.95,1.,1.04,.0,1.3,3,14),(.88,.7,1.10,-.15,1.,3,22),(.74,.25,1.03,-.05,.4,1,9)))]
    A_['hurt']=[quadro(.1,.30,.0,3,1.02,.3,-.6),quadro(.2,.44,.0,1,1.,.1,-.3)]
    M=[]
    for i in range(10):                                                                                   # morre: a luz apaga, a casca racha, os pedaços caem e ele some dentro da própria ruptura
        u=i/9;q=quadro(.1+u*.2,max(0,.80-u*1.1) if i>1 else .9,max(0,1-u*3),-3+u*16,1.+u*.10,.4*u,-.8*u,1. if i>2 else 0.,giro=-.2+u*.5);d=np.hypot(xx-CX,yy-CY-u*16)
        if i>2:
            f=(i-2)/7.;n=fbm(W,H,20,20,77,3);z=(n+d/150.)>1.30-f*.62;q[z,3]=0;e=nd.binary_dilation(z,iterations=2)&(q[...,3]>0);q[e,:3]=CRIS[5 if i%2 else 4];g=(q[...,3]>0)&~e;q[g,:3]=(q[g,:3]*(1-.45*f)+np.array((36,18,64))*.45*f).astype(np.uint8)
        M.append(q)
    A_['death']=M;return A_
if __name__=='__main__':
    AN=anims();tudo=np.concatenate([np.concatenate(v,1) for v in AN.values()],1);cores=indexa(tudo,190);x=0;kit={}
    for k,v in AN.items():
        n=len(v);kit[k]=[cores[:,x+i*W:x+i*W+W] for i in range(n)];x+=n*W
        for a,b in zip(v,kit[k]):b[...,3]=a[...,3]
    # recorte comum a todos os quadros: o centro e o pé não andam
    m=np.any([a[...,3]>0 for v in kit.values() for a in v],0);l=np.where(m.any(1))[0];c=np.where(m.any(0))[0];X0,X1,Y0,Y1=c[0],c[-1]+1,l[0],l[-1]+1;pe=int(max(np.where((a[...,3]>0).any(1))[0].max() for a in kit['idle']))+1
    q0=kit['idle'][0];al=np.where((q0[...,3]>0).any(1))[0];corpo=np.where((q0[int(CY),:,3]>0))[0];out={}
    for k,v in kit.items():out[k]={'n':len(v),'w':int(X1-X0),'h':int(Y1-Y0),'src':uri(np.concatenate([a[Y0:Y1,X0:X1] for a in v],1))}
    # ritmo: [duração do golpe comum, quadro em que ele fere], para attack e attack2: o olho aberto é o quadro do dano
    d={'q_olho':{'w':int(X1-X0),'foot':int(pe-Y0),'ax':int(CX-X0),'height':int(al[-1]-al[0]+1),'width':86,'scale':1,'mirror':False,'four':False,'lift':12,'alto':int(pe-al[0]),'anims':out,'olho':[7,int(pe-CY-1)+12],'ritmo':[[.55,8],[.55,7]]}}
    dest=os.path.join(AQUI,'..','sprites-quests.js');velho=open(dest,encoding='utf8').read() if os.path.exists(dest) else '{}';d={**json.loads(velho[velho.index('{'):velho.rindex('}')+1]),**d}      # os outros chefes das quests (chefe_kit.py) ficam como estão
    open(dest,'w',encoding='utf8').write('// Chefes das quests. Gerado por arte/olho.py. Não editar à mão.\nconst questsKit='+json.dumps(d,separators=(',',':'))+';\n');print({k:(v if not isinstance(v,dict) else {a:b['n'] for a,b in v.items()}) for k,v in d['q_olho'].items()},os.path.getsize(dest)//1024,'KB')
    if len(sys.argv)>1:
        S=Image.new('RGBA',(W*12,H*len(kit)),(104,92,120,255))
        for j,v in enumerate(kit.values()):
            for i,a in enumerate(v):S.alpha_composite(pil(a),(i*W,j*H))
        S.convert('RGB').save(sys.argv[1])
        for k,v in kit.items():pil(np.concatenate([a[Y0:Y1,X0:X1] for a in v],1)).save(sys.argv[1][:-4]+'-'+k+'.png')
