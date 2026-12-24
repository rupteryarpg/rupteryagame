"""Gente das quests: a Cartógrafa (praça da cidade) e quem se resgata nas rupturas, mais a gaiola de cristal. Quem chama é exporta.py.
A Cartógrafa e o Aprendiz usam o mesmo azul-noite de barra laranja: dá para ver que são do mesmo ofício. Corpo de vulto.py, no traço dos heróis (24/12/2026)."""
from vulto import *
from povo import quadril
import numpy as np
from PIL import Image
def lasca(T,x,y,t):
    """Lasca de ruptura que flutua: cristal lapidado, claro de cima e da esquerda; um brilho corre nele."""
    y=y+1.4*onda(t); T.carimbo(['..z..','.zqF.','zqqFF','zqqFD','.qFD.','..D..'],round(x)-2,round(y)-3); k=int(t*24)%12
    if k in(3,4): T.p(round(x)-1,round(y)-2,'W'); T.p(round(x),round(y)-3,'W')
    elif k in(5,6): T.p(round(x)-1,round(y),'W')
def aljava(T,a,b,mexe=0):
    """aljava de couro cheia de mapas enrolados: a é o fundo, b é a boca. Cada rolo sai numa altura e com uma fita de outra cor."""
    L=math.dist(a,b); ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; nx,ny=-uy,ux
    for d,c,fita,z in ((2.6,6,'q',.3),(-2.4,8,'R',-.2),(.3,10,'o',0)):
        o=(b[0]+nx*d-ux*2,b[1]+ny*d-uy*2); p=(o[0]+(ux+nx*z*.5)*c,o[1]+(uy+ny*z*.5)*c+mexe*.4)
        T.traco([o,p],[3.4,3.4],lambda f,k:'T' if k>.5 else 'L' if k>-.05 else 'C' if k>-.7 else 'a')
        g=(o[0]+(p[0]-o[0])*.62,o[1]+(p[1]-o[1])*.62)
        for e in (-1,0,1): T.p(g[0]+nx*e,g[1]+ny*e,fita)
        T.bola((p[0]+ux*.6,p[1]+uy*.6),1.9,lambda u,v:'W' if v<.1 else 'L'); T.p(p[0]+ux*.4,p[1]+uy*.4,'m')
    T.traco([a,b],[5.4,7.4],lambda f,k:'Y' if .86<f<.95 and k<.2 else 'o' if .86<f<.95 else 'o' if .12<f<.2 and k<.3 else 'B' if k>.5 or f>.95 else 'M' if k>-.05 else 'm' if k>-.62 else 'T')
def cartografa(P):
    """Cartógrafa das rupturas: mostra o mapa aberto, seguro pela vara de cima, com a rota até a ruptura; aljava de mapas nas costas, casaco comprido e coque branco."""
    T=Tela(W,H); (qx,qy),b=quadril(P); v=verga(P); a=P.ar; y=CH-24+b; faz=P.modo=='faz'
    aljava(T,(BX-4,qy+1),(BX-11,y+2),a)
    # casaco por trás: três balanços da barra, com o forro laranja
    mapa(T,[['...Nnbb...','..Nnnbb...','..Nnbbn...','.Nnnbbn...','.Nnbbbn...','.Nnbbn....','NnnbbN....','Nnbbbn....','roAAor....','.r.ro.....'],['...Nnbb...','..Nnnbb...','.Nnnbbn...','.Nnbbn....','NnnbbN....','Nnbbbn....','nnbbN.....','nbbn......','AAor......','.o........'],['...Nnbb...','..Nnnbb...','.Nnnbbn...','.Nnbbn....','Nnnbbn....','Nnbbn.....','nnbbn.....','nbbN......','oAAor.....','r.o.......']][a],BX-13,y+10)
    # braço de longe, erguido, segura a vara do mapa
    tx,ty=BX+8+(v>0),y-3; T.traco([(BX+4+v,y+6),(BX+8+v,y+7),(tx+4,ty+3)],[4.4,4,3.2],tom4('mToA'))
    # pernas: calça clara, botas altas com dobra; a de longe um passo à frente
    j=junta((qx+3,qy+1),(BX+7,CH-7),5,5,1); T.traco([(qx+3,qy+1),j,(BX+6.4,CH-6)],[4.8,4.2,3.4],tom4('Bbcg')); mapa(T,['MmTm..','.BMm..','.BMm..','.BMmm.','.BMmmm','KKBBBB'],BX+4,CH-6)
    S=Tela(W,H); S.traco([(qx-3,qy+1),(BX-4.6+b*.2,CH-8+b*.2),(BX-5,CH-6)],[5.4,4.6,3.6],tom4('bcgl')); mapa(S,['TtLtT.','.BmT..','.BmT..','.BmTm.','.BMmTT','KBBBBB'],BX-8,CH-6); sobre(T,S,'N')
    # corpo: casaco aberto sobre a blusa cor de mostarda
    mapa(T,['..NnbcoAYcb..','.NnbbcoAYcbn.','.NnbbcoAAcbn.','..NnbbToAbbn.','..NnbbToAbb..','..NnbbmTobb..','..NnbbmTobb..','..KBMmmYYmM..'],BX-6,y+3,P,v)
    mapa(T,['..NnbbbnTnbb..','.NnnbbN.NNbbn.','.NnbbbN..Nnbb.','.NnbbN...NNnbn','.NnbbN....Nnbb','..rorr.....ro.'],BX-7,y+11)
    for i in range(7): T.p(BX-2+i+(v if i<5 else 0),y+4+i,'B'); T.p(BX-1+i+(v if i<5 else 0),y+4+i,'m')     # correia da aljava
    # o mapa: varas com pontas de latão, costa, lago, serra, a rota em vermelho e a ruptura no fim
    M=['oMmmTmmmTmmMo','.TaLLLLLLLaT.','.aLCCCCCFCLa.','.aLTTCCFCFLa.','.aTqqTCCFCLa.','.aLTTCCRCCLa.','.aLCCCRCCCLa.','.aCCmCCRCTTa.','.aLmTmCCRTLa.','.aLCCCCRCCLa.','.aLCCRRCCCLa.','.TaLRCCCCLaT.','.TaaLLLLLaaT.','oMmmTmmmTmmMo']
    S=Tela(W,H); sw=[0,0,1][a]
    for n,l in enumerate(M): mapa(S,[l],tx+round(sw*n/13),ty+n)
    sobre(T,S,'N'); mapa(T,['.TT.','MmTm','.MM.'],tx+4,ty-1)
    # braço de perto: cotovelo na cintura; trabalhando, a pena acompanha a rota
    f=(.5-.5*math.cos(2*math.pi*(P.i%24)/24)) if faz else 0; m=(tx-3+2.6*f,y+9-3*f)
    if faz: T.traco([(m[0]+4.4,m[1]-1.6),(m[0]+1.4,m[1]-2.2),(m[0]-2.6,m[1]-3.8)],[1,1.4,2.4],lambda f,k:'k' if f<.14 else 'C' if f<.42 else 'R')
    S=Tela(W,H); S.traco([(BX-6+v,y+5),(BX-5+v*.5+2*f,y+10-1.4*f),(m[0],m[1])],[4.6,4,3],tom4('mToA')); mapa(S,['oA','Ao','oA'],m[0]-2,m[1]-1); sobre(T,S,'B'); mao(T,(m[0]+1,m[1]),'BMmT')
    mapa(T,['.bccg.','nbbccg','NnbbcN','.NnnN.'],BX-9+v,y+2)
    # gola, pescoço e cabeça
    hx,hy=BX-5+v,y-7+P.h; nuca(T,hx+4,hy+9,'BMm',3); mapa(T,['bn......nb','nbo....obn'],BX-5+v,y+1)
    mapa(T,['..clWWg.....','.cglWlWl....','.bcgWlWg....','..bcgglAoo..','..cgWWlWWlg.','.cglWlWWlWWg','.cgmYYoYYYom','bcgoqzYoYqzY','bglmoYoMoYom','bcgcBMmmmmm.','bclgBMmmmmm.','.cgcBMmmmmm.','.bclBMmmmmM.','..cg.BMmmM..','..b...BMM...'],hx,hy-6)
    olhos(T,hx+6,hy+4,P,'X','q','M','K'); T.p(hx+9,hy+7,'V')
    mapa(T,['oA.','rAo','.ro'] if a<2 else ['.A.','oAo','ro.'],hx-1,hy-4)      # laço do coque
    lasca(T,tx+7,ty-9,P.t)
    return assenta(T,hy+10,'kWYLCqzFR')
def aprendiz(P):
    """Aprendiz: menino de cabelo claro espetado preso numa faixa, a capa curta da Cartógrafa num ombro só, bolsa a tiracolo e um tubo de mapa maior que ele. Em 'faz' está preso: um joelho no chão e as mãos na gaiola."""
    T=Tela(W,H); b=P.b; v=verga(P); a=P.ar; an=P.modo=='anda'; preso=P.modo=='faz'; s=P.balanco; y=CH-23+b; tr=1 if preso and P.i%8 in (5,6) else 0
    if preso: y+=6
    # tubo atravessado nas costas
    A,B=(BX+2,y+12),(BX-13,y-5+(a>1)); T.traco([A,B],[5,5],lambda f,k:('o' if k>.1 else 'Y') if .12<f<.2 or .78<f<.86 else 'B' if k>.55 else 'M' if k>0 else 'm' if k>-.55 else 'T'); T.bola((B[0]-1,B[1]-1),2.6,lambda u,w:'W' if w<.2 else 'L'); T.p(B[0]-1,B[1]-1,'m'); T.p(B[0]-2,B[1]-1,'a')
    # pernas
    if preso:
        S=Tela(W,H); S.traco([(BX+3,y+12),(BX+9,CH-7.6),(BX+8,CH-3)],[4.6,4.2,3.2],tom4('xIiH')); mapa(S,['.BMm..','.BMmmT','KKBMMm'],BX+6,CH-4); sobre(T,S,'K')
        S=Tela(W,H); S.traco([(BX-2,y+12),(BX+1,CH-3),(BX-6,CH-2.4)],[4.8,4.4,3.4],tom4('IiHh')); mapa(S,['.BMm','BMmT','KBMm'],BX-11,CH-4); sobre(T,S,'K')
    else:
        pe=[(-4,0),(5,0)] if not an else [(p[0]*1.4,p[1]) for p in P.pes]      # corre: passo largo (ciclo de 27,9 px em quests.js)
        for n in (1,0):
            x,yy=BX+pe[n][0],CH+pe[n][1]; q=(BX+(2.4 if n else -1.6),y+12); j=junta(q,(x,yy-4),4.4,4.2,1 if an or n else -1); r='xIii' if n else 'IiHh'; S=Tela(W,H)
            S.traco([q,j,(x,yy-3.4)],[4.6,4,3.2],tom4(r)); mapa(S,['.MmT..','.BMm..','.BMmm.','BMmmTm','KKBBBB'] if n else (['.mTt..','.BmT..','.MmTm.','BMmTTm','KBBBBB'] if an else ['..mTt.','..BmT.','.MmTm.','mMmTmB','BBBBBK']),x-3,yy-5); sobre(T,S,'K')
    # braço de longe
    m=(BX+11,y+3+tr) if preso else (BX+10-1.6*s*an,y+7-(a>1 and not an))
    T.traco([(BX+3+v,y+5),(BX+7,y+8 if not preso else y+6.4),m],[4,3.6,3],tom4('TaLC'))
    if not preso:
        T.traco([(m[0]-3,m[1]+3),(m[0]+6,m[1]-6)],[3.6,3.6],lambda f,k:'T' if k>.5 else 'a' if k>.1 else 'C' if k>-.5 else 'L'); T.p(round(m[0]+6),round(m[1]-7),'a')
        for d in (0,1): T.p(round(m[0]+2+d),round(m[1]-3+d),'R')
    mao(T,m,'mTtL')
    # túnica, cinto e a correia da bolsa
    mapa(T,['..TaLLCLLa..','..TaLLCCLLa.','..TaLLCLLLa.','..TaaLLLLaT.','..TaaLLLLaT.','..mTaaLLLaT.','..BMmmYYmMB.','..mTaLLaLLaT','..mTa.TaaLaT'],BX-6,y+3,P,v)
    for i in range(8): T.p(BX-1+i+(v if i<5 else 0),y+3+i,'B'); T.p(BX+i+(v if i<5 else 0),y+3+i,'m')
    mapa(T,['.BMmMB.','BmTTTmB','MmTtTmM','MMMYMMM','BmmommB','.BBBBB.'],BX+1,y+9+(1 if an and P.i%4 in (1,2) else 0))
    # capa num ombro só, com a barra laranja
    c=a if not an else P.i//2%3
    mapa(T,[['...nbccg...','..nbbccgb..','.nnbbbccbn.','.nnbbbccbn.','.NnbbbbcbN.','NnnbbbcbbN.','NnbbNbbcbN.','NnbbNbbbbn.','roAAoroAAo.'],['...nbccg...','..nbbccgb..','.nnbbbccbn.','.nnbbbccbn.','NnnbbbbcbN.','NnbbbbcbbN.','nbbNbbbcbn.','nbbNbbbbbn.','AAoroAAAoo.'],['...nbccg...','..nbbccgb..','.nnbbbccbn.','NnnbbbccbN.','NnbbbbbcbN.','nnbbNbcbbn.','nbbNbbbcbn.','bbN.nbbbbn.','Ao..roAAAo.']][c],BX-9+v,y+2)
    # mão de perto: na correia da bolsa; preso, na gaiola
    if preso: S=Tela(W,H); S.traco([(BX-1,y+8),(BX+4,y+9),(BX+9,y+7+tr)],[4,3.8,3],tom4('TaLC')); mao(S,(BX+9,y+7+tr),'mTtL'); sobre(T,S,'M')
    else: S=Tela(W,H); mapa(S,['.Tt.','TttL','.TT.'],BX+v,y+6); sobre(T,S,'M')
    # cabeça: cabelo espetado preso pela faixa azul do ofício
    hx,hy=BX-5+v+tr,y-7+P.h; nuca(T,hx+3,hy+9,'mTt',2)
    mapa(T,['.....a...Y...','.a..aYa.aYa..','.maaYYYaYYYa.','..maaYYYYYYYa','.mmaaYaYYaYYa','m.maaYYaYYYYa','.mnbbccccYcbn','..nnbbbccobbn','.mamTattattt.','..mmTtttttt..','.m.mTttttttT.','....mTttttT..','.....mTTTT...'],hx-2,hy-4)
    olhos(T,hx+4,hy+5,P,'X','u','T','m'); T.p(hx+7,hy+8,'M')
    mapa(T,[['nb..','.nnb','nb..','b...'],['bn..','.bnb','.nb.','nb..'],['n...','bnnb','..nb','.nb.']][a if not an else P.i//2%3],hx-5,hy+3)      # pontas da faixa
    if a>1: T.p(hx-2,hy-2,'a')
    return assenta(T,hy+11,'kWYLCqzR')
# A gaiola: os mesmos cristais que nascem na costura das rupturas (arte/lateral/ruptura.py), com pedra do chão levantada em volta do pé.
CRISTAL=[(36,16,70),(74,30,142),(122,60,216),(168,116,255),(208,168,255),(244,228,255)]; PEDRA=[(36,28,46),(71,58,82),(104,88,114),(143,124,150),(184,168,190)]
class Folha:
    def __init__(s): s.a=np.zeros((H,W,4),np.uint8)
    def img(s): return Image.fromarray(s.a)
    def poe(s,m,c):
        """cola a máscara m com as cores c e 1 px escuro em volta, por cima do que já está desenhado"""
        b=m.copy(); b[1:]|=m[:-1]; b[:-1]|=m[1:]; b[:,1:]|=m[:,:-1]; b[:,:-1]|=m[:,1:]; b&=~m&(s.a[...,3]>0)
        s.a[b,:3]=(14,8,30); s.a[m,:3]=c[m]; s.a[m,3]=255
def lapidado(F,bx,c,l,a,seed,by=0,brilho=None):
    """cristal de pé em (bx, chão+by): altura c, meia largura l, inclinação a. Três faces, quina acesa e veios; `brilho` (0 a 1) é a altura da luz que passa."""
    yy,xx=np.mgrid[0:H,0:W]+.5; X=xx-BX-bx; Y=yy-CH-by; dx,dy=math.sin(a),-math.cos(a); s=X*dx+Y*dy; q=-X*dy+Y*dx
    la=np.where(s<c*.72,l*(.70+.30*s/(c*.72)),l*np.clip((c-s)/(c*.28),0,1)); m=(Y<0)&(s<c)&(np.abs(q)<=la)
    r=np.random.RandomState(seed); veio=np.kron(r.rand(H//3+1,W//2+1),np.ones((3,2)))[:H,:W]; corte=sum(np.abs(s-c*k+q*g)<.5 for k,g in zip(r.uniform(.18,.66,2),r.choice([-.6,.7],2)))
    t=np.where(q<-la*.34,.80,np.where(q<la*.34,.55,.27))+.16*(s/c)-.10+(veio-.5)*.13; t=np.where(np.abs(q+la*.34)<.55,t+.20,t); t=np.where((corte>0)&(q>-la*.34),t-.16,t); t=np.where(s>c*.72,t+.08,t)
    if brilho is not None: t=np.where(np.abs(s/c-brilho)<.075,t+.30,t)
    F.poe(m,np.array(CRISTAL)[np.clip(t*6,0,5).astype(int)])
def lajota(F,x,w,h,seed,by=0):
    """pedra do chão que o cristal levantou: topo claro, frente escura, quina quebrada"""
    yy,xx=np.mgrid[0:H,0:W]+.5; X=(xx-BX-x)/(w/2); Y=(CH+by-yy)/h; r=np.random.RandomState(seed); topo=.98-.42*np.abs(X+r.uniform(-.5,.5))**1.5-.16*(np.kron(r.rand(H,W//2+1),np.ones((1,2)))[:,:W])
    m=(np.abs(X)<=1-.18*np.clip(Y,0,1))&(Y>0)&(Y<topo); t=np.where(Y>topo-1.4/h,.92,np.where(X<-.2,.62,np.where(X<.45,.44,.24)))+(np.kron(r.rand(H//2+1,W//2+1),np.ones((2,2)))[:H,:W]-.5)*.22; t=np.where(np.abs(X-.42+Y*.5)<.6/(w/2),t-.24,t)
    F.poe(m,np.array(PEDRA)[np.clip(t*5,0,4).astype(int)])
def gaiola(i,frente,n=8):
    """Gaiola de cristal da ruptura: as lascas de trás e as da frente vêm separadas, para o preso ficar no meio. A luz sobe de lasca em lasca."""
    F=Folha(); luz=lambda k:((i-k)%n)/n*1.25-.1
    if not frente:
        for k,(x,c,l,a) in enumerate(((-15,37,3.6,-.16),(15,38,3.6,.17),(-7,44,3.8,-.06),(7,41,3.6,.09))): lapidado(F,x,c,l,a,31+k,-3,luz(k*2))
        for x,w,h,sd in ((-12,8,4,5),(-1,11,5,6),(11,7,4,7)): lajota(F,x,w,h,sd,-2)
    else:
        for k,(x,c,l,a) in enumerate(((-19,28,3.8,-.24),(20,29,3.8,.25),(-12,15,3.2,-.14),(13,16,3.2,.15),(-3,9,2.6,-.10),(5,8,2.4,.12))): lapidado(F,x,c,l,a,51+k,-1 if abs(x)>15 else 1,luz(k*2+1))
        for x,w,h,sd,by in ((-21,9,5,11,0),(21,7,4,16,0),(-14,7,4,12,1),(14,10,5,15,1),(-6,10,4,13,2),(5,6,3,14,3)): lajota(F,x,w,h,sd,by)
    return F
QUESTS=dict(cartografa=cartografa,aprendiz=aprendiz)
