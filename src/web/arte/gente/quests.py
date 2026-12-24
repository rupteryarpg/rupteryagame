"""Gente das quests: a Cartógrafa (praça da cidade) e quem se resgata nas rupturas, mais a gaiola de cristal. Quem chama é exporta.py.
A Cartógrafa e o Aprendiz usam o mesmo azul-noite de barra laranja: dá para ver que são do mesmo ofício. Corpo de vulto.py, no traço e no ritmo dos heróis: respiram com o fôlego da Clériga, e pano solto segue linha a linha (24/12/2026)."""
from vulto import *
from povo import quadril
import numpy as np
from PIL import Image
def assenta_ate(T,y,fim,fica,pe=H):
    """assenta() só do queixo até a linha `fim`, e de novo de `pe` para baixo: a coxa fica como foi desenhada. Ali o corpo muda de altura a cada fôlego e a
    limpeza decidia diferente de um quadro para o outro: mancha que piscava na coxa e bota de apoio que virava uma mancha preta.
    `fim` tem de descer com o corpo (conte a partir de y): numa linha fixa, o que passa por ela troca de desenho a cada fôlego."""
    meio={q:c for q,c in T.d.items() if fim<=q[1]<pe}; assenta(T,y,fica); T.d.update(meio); return T
def lasca(T,x,y,t):
    """Lasca de ruptura que flutua: cristal lapidado, claro de cima e da esquerda; um brilho corre nele."""
    y=y+1.4*onda(t); T.carimbo(['..z..','.zqF.','zqqFF','zqqFd','.qFd.','..d..'],round(x)-2,round(y)-3); k=int(t*28)%14
    if k in(3,4): T.p(round(x)-1,round(y)-2,'W'); T.p(round(x),round(y)-3,'W')
    elif k in(5,6): T.p(round(x)-1,round(y),'W')
def rolo(n,fita,onde,grosso=0):
    """mapa enrolado na vara, em pé: ponta de latão, papel de lados retos e topo chato, com a beira solta na direita, igual ao que ela segura. n é a altura; `fita` amarra na linha `onde`."""
    m=['.oYo.','..m..','TLLLT']+['LCCaT']*(n-3) if grosso else ['oYo.','.m..','LLaT']+['LCaT']*(n-3)
    f={'R':'RRRRM','o':'Aooom'}[fita]; m[onde]=m[onde+1]=f if grosso else f[1:]
    return m
def inclina(T,m,x,y,k,c='B'):
    """carimba o mapa m com a base em (x,y), deitando 1 px a cada k linhas para trás, com 1 px escuro em volta"""
    S=Tela(W,H); n=len(m)
    for j,l in enumerate(m): mapa(S,[l],round(x)-(n-1-j)//k,round(y)-(n-1-j))
    sobre(T,S,c)
def aljava(T,x,y,mexe=0):
    """aljava de couro com dois mapas enrolados, em pé atrás das costas; (x,y) é o canto de baixo. Cada mapa sai numa altura e com uma fita de outra cor."""
    inclina(T,rolo(13+mexe,'R',7,1),x+1,y-9,20); inclina(T,rolo(9,'o',5),x-2,y-9,20)
    inclina(T,['oYYYYYooM.','MoooooooMB','.TmmmmMMB.','.TTmmmMMB.','.TmmmmMMB.','.TTmmmMMB.','.TmmmmMMB.','.oYooooMB.','.TmmmmMMB.','.TTmmmMMB.','..mmmMMB..'],x-1,y,20)
PENA=['RR......','MRRr....','.MRRR...','..MRrC..','.....CCk']      # pena vermelha, sempre o mesmo desenho: a ponta escreve no mapa, à direita
PENA_X=[0]*7+[1]*3+[2]*4+[3]*7+[2]*3+[1]*4
PENA_Y=[0]*7+[1]*7+[2]*7+[1]*7
def cartografa(P):
    """Cartógrafa das rupturas: mostra o mapa aberto, seguro pela vara de cima, com a rota até a ruptura; aljava de mapas nas costas, casaco comprido e coque branco."""
    T=Tela(W,H); (qx,qy),b=quadril(P); v=verga(P); a=P.ar; y=CH-24+b; faz=P.modo=='faz'
    aljava(T,BX-13,qy+2)
    # casaco por trás, com o forro laranja na barra: preso nos ombros, a ponta chega por último
    solto(T,['...Nnbb...','..Nnnbb...','..Nnbbn...','.Nnnbbn...','.Nnbbbn...','.Nnbbn....','NnnbbN....','Nnbbbn....','roAAor....','.r.ro.....'],BX-13,y+10,P,2.4)
    # braço de longe, erguido, segura a vara do mapa
    tx,ty=BX+8+(v>0),y-3; T.traco([(BX+4+v,y+6),(BX+8+v,y+7),(tx+4,ty+3)],[4.4,4,3.2],tom4('mToA'))
    # pernas: calça clara, botas altas com dobra; a de longe um passo à frente
    j=junta((qx+3,qy+1),(BX+7,CH-7),5,5,1); T.traco([(qx+3,qy+1),j,(BX+6.4,CH-6)],[4.8,4.2,3.4],tom4('Bnbc')); mapa(T,['MmTm..','.BMm..','.BMm..','.BMmm.','.BMmmm','KKBBBB'],BX+4,CH-6)
    S=Tela(W,H); S.traco([(qx-3,qy+1),(BX-4.6+b*.2,CH-8+b*.2),(BX-5,CH-6)],[5.4,4.6,3.6],tom4('nbbc')); mapa(S,['TtLtT.','.BmT..','.BmT..','.BmTm.','.BMmTT','KBBBBB'],BX-8,CH-6); sobre(T,S,'N')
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
    # o gesto anda em px inteiros e só muda quando o fôlego está parado ou vai para o mesmo lado: sobe na expiração, desce na inspiração, uma vez por laço
    gx,gy=(PENA_X[P.i%28],PENA_Y[P.i%28]) if faz else (0,0); m=(tx-3+gx,y+9-gy)
    S=Tela(W,H); S.traco([(BX-6+v,y+5),(BX-5+v+(gx>1),y+10-(gy>1)),(m[0],m[1])],[4.6,4,3],tom4('mToA')); mapa(S,['oA','Ao','oA'],m[0]-2,m[1]-1); sobre(T,S,'B'); mao(T,(m[0]+1,m[1]),'BMmT')
    if faz: S=Tela(W,H); mapa(S,PENA,m[0]-4,m[1]-5); sobre(T,S,'M')
    mapa(T,['.bccg.','nbbccg','NnbbcN','.NnnN.'],BX-9+v,y+2)
    # gola, pescoço e cabeça
    hx,hy=BX-5+v,y-7+P.h; nuca(T,hx+4,hy+9,'BMm',3); mapa(T,['bn......nb','nbo....obn'],BX-5+v,y+1)
    mapa(T,['..clWWg.....','.cglWlWl....','.bcgWlWg....','..bcgglAoo..','..cgWWlWWlg.','.cglWlWWlWWg','.cgmYYoYYYom','bcgogxYoYnxY','bglmoYoMoYom','bcgcBMmmmmm.','bclgBMmmmmm.','.cgcBMmmmmm.','.bclBMmmmmM.','..cg.BMmmM..','..b...BMM...'],hx,hy-6)
    olhos(T,hx+6,hy+4,P,'X','q','M','K'); T.p(hx+9,hy+7,'V')
    mapa(T,['oA.','rAo','.ro'] if a<2 else ['.A.','oAo','ro.'],hx-1,hy-4)      # laço do coque
    lasca(T,tx+7,ty-9,P.t)
    return assenta_ate(T,hy+10,y+11,'kWYLCqzFRAor',CH-7)      # y+11 desce com o mapa; a bota não sai do lugar, então limpa
def folha(T,x,y,k=0):
    """mapa meio aberto, com as duas pontas ainda enroladas: a rota vermelha até a ruptura. (x,y) é o canto de cima; k entorta a ponta de baixo ao vento."""
    S=Tela(W,H)
    for n,l in enumerate(['.TaaaaaaT.','aLCCCCCLLa','TmTTmTTmTm','.LCCCCFCa.','.LuuCFCFa.','.LCuCCRCa.','.LCCCRCCa.','.LTCRCTCa.','.LCRCTTTa.','.aRLCCLaT.','aLCCCCCLLa','.TaaaaaaT.']): mapa(S,[l],x+(k if n>8 else 0),y+n)
    sobre(T,S,'B')
def tubo(T,x,y):
    """porta-mapas de metal azul do ofício, quase do tamanho dele, em pé rente às costas, com tampa reta de latão; o rótulo de papel mostra uma rota. (x,y) é o canto de baixo."""
    inclina(T,['.oYYYo.','oYYYYoM','MoooooB','.Uuuux.','.Uuuux.','.Aooom.','.Uuuux.','.TLLLa.','.LCRCa.','.LRCCa.','.LCRCa.','.LRCCa.','.TaaaT.','.Uuuux.','.Uuuux.','.Uuuux.','.Uuuux.','.Aooom.','.Uuuux.','.Uuuux.','.Uuuux.','oYYooMB','MoooMMB','.MMMMB.'],x,y,6)
def aprendiz(P):
    """Aprendiz: menino de cabelo castanho cacheado, a capa curta da Cartógrafa num ombro só, bolsa a tiracolo, um porta-mapas quase maior que ele e um mapa meio aberto na mão. Em 'faz' está preso: um joelho no chão e as mãos na gaiola."""
    T=Tela(W,H); b=P.b; v=verga(P); a=P.ar; an=P.modo=='anda'; preso=P.modo=='faz'; s=P.balanco; y=CH-24+b; tr=1 if preso and P.k in (9,10) else 0      # sacode a grade uma vez a cada fôlego
    if preso: y+=4
    tubo(T,BX-12,y+15 if not preso else CH-2)
    # pernas
    if preso:
        S=Tela(W,H); S.traco([(BX+3,y+12),(BX+9,CH-7.6),(BX+8,CH-3)],[4.6,4.2,3.2],tom4('Kxii')); mapa(S,['.BMm..','.BMmmT','KKBMMm'],BX+6,CH-4); sobre(T,S,'K')
        S=Tela(W,H); S.traco([(BX-2,y+12),(BX+1,CH-3),(BX-6,CH-2.4)],[4.8,4.4,3.4],tom4('xiHH')); mapa(S,['.BMm','BMmT','KBMm'],BX-11,CH-4); sobre(T,S,'K')
    else:
        pe=[(-4,0),(5,0)] if not an else [(x+2.2 if z<-2 else x,z) for x,z in P.pes]      # o pé que passa vai à frente do de apoio, como no Arqueiro; corre para a saída: 41,6 px × a passada por ciclo (quests.js usa o mesmo número)
        for n in (1,0):
            x,yy=BX+pe[n][0],CH+pe[n][1]; q=(BX+(2.4 if n else -1.6),y+12); j=junta(q,(x,yy-4),4.4,4.2,1 if an or n else -1); r='Kxii' if n else 'xiHH'; S=Tela(W,H)
            S.traco([q,j,(x,yy-3.4)],[4.6,4,3.2],tom4(r)); mapa(S,['.MmT..','.BMm..','.BMmm.','BMmmTm','KKBBBB'] if n else (['.mTt..','.BmT..','.MmTm.','BMmTTm','KBBBBB'] if an else ['..mTt.','..BmT.','.MmTm.','mMmTmB','BBBBBK']),x-3,yy-5); sobre(T,S,'K')
    # braço de longe e o mapa meio aberto
    m=(BX+11,y+3+tr) if preso else (BX+9-1.4*s*an,y+8)
    T.traco([(BX+3+v,y+5),(BX+7,y+8 if not preso else y+6.4),m],[4,3.6,3],tom4('bcgl'))
    if not preso: folha(T,m[0]-1,m[1]-8,(0,0,1)[a] if not an else -(P.k%4 in (2,3)))
    mao(T,m,'mTtL')
    # camisa de linho, cinto e a correia da bolsa
    mapa(T,['..bcgllgc..','..bcgglllc.','..bcggllgc.','..bccggggb.','..bccggggb.','..nbccgggb.','..BMmmYYmMB.','..nbcggcggb','..nbc.bccgb'],BX-6,y+3,P,v)
    for i in range(8): T.p(BX-1+i+(v if i<5 else 0),y+3+i,'B'); T.p(BX+i+(v if i<5 else 0),y+3+i,'m')
    mapa(T,['.BMmMB.','BmTTTmB','MmTtTmM','MMMYMMM','BmmommB','.BBBBB.'],BX+1,y+9+(1 if an and P.k%4 in (2,3) else 0))
    # capa num ombro só, com a barra laranja
    solto(T,['...nbccg...','..nbbccgb..','.nnbbbccbn.','.nnbbbccbn.','.NnbbbbcbN.','NnnbbbcbbN.','NnbbNbbcbN.','NnbbNbbbbn.','ooAAoooAAo.'],BX-9+v,y+2,P,1.8)
    # mão de perto: na correia da bolsa; preso, na gaiola
    if preso: S=Tela(W,H); S.traco([(BX-1,y+8),(BX+4,y+9),(BX+9,y+7+tr)],[4,3.8,3],tom4('bcgl')); mao(S,(BX+9,y+7+tr),'mTtL'); sobre(T,S,'M')
    else: S=Tela(W,H); mapa(S,['.Tt.','TttL','.TT.'],BX+v,y+6); sobre(T,S,'M')
    # cabeça: cachos castanhos e um lápis atrás da orelha
    hx,hy=BX-5+v+tr,y-7+P.h; nuca(T,hx+3,hy+9,'mTt',2)
    mapa(T,['...mTTm.mTm..','.BmTmmTmTTmm.','..MmmMTTmmMm.','.MmTmmmmMmTmm','BMmmMmTmmmMmM','.BMmmMmmTmmMB','.BMmMmmBmTBmB','.BMmTtBttBtt.','..BMTttttttt.','..BmTttttttt.','....mTttttT..','.....mTTTT...'],hx-2,hy-3)
    olhos(T,hx+4,hy+5,P,'I','h','T','M'); T.p(hx+7,hy+8,'M')
    return assenta_ate(T,hy+11,CH-12,'kWYLCqzRAor')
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
