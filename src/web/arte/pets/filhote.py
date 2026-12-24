"""Cria do Cérbero: filhote do Cérbero do jogo (mesma pelagem, espinhos e ponta de cauda de prata), com uma cabeça só e coleira de ouro."""
import math
from pixel import *
W,H=48,40; CH=34; BX=23           # CH: linha do chão
CABECA=[
 "..cccc.....",
 ".cgcccc....",
 ".ccccAkc...",
 ".ccbbOkcgg.",
 ".bbbbbbglgk",
 "..bbbbngll.",
 "...nnnnlg.."]
PISCA={(5,2):'c',(6,2):'c',(5,3):'n',(6,3):'n'}
BOCA={(6,6):'R',(7,6):'e',(8,6):'.',(8,7):'g',(7,7):'g',(6,7):'n',(5,7):'n'}
def perna(T,q,pe,tras,longe,l1,l2):
    """q: quadril ou ombro; pe: sola. Joelho por conta (IK): atrás dobra para trás, na frente o cotovelo dobra para trás e o punho cede."""
    tn=(pe[0]-(.6 if tras else .2),pe[1]-1.4); d=min(math.dist(q,tn),l1+l2-.05); d=max(d,abs(l1-l2)+.1)
    a=math.atan2(tn[1]-q[1],tn[0]-q[0]); c=math.acos(max(-1,min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))))
    j=(q[0]+l1*math.cos(a-c if tras else a+c),q[1]+l1*math.sin(a-c if tras else a+c))
    m,s,l=('n','N','n') if longe else ('b','n','c')
    if not longe: m,s=('c','b') if not tras else ('c','b')
    if tras: j=(q[0]+l1*math.cos(a-c),q[1]+l1*math.sin(a-c))
    T.traco([q,j,tn],[4.6 if tras else 3.8,3,2.1],lambda f,k:(l if k*(1 if not tras else 1)>.35 and f<.55 else s if k<-.45 else m))
    # pata: 3 px de sola com unhas de prata
    x,y=round(tn[0]-.8),round(pe[1])-1
    for i in range(3): T.p(x+i,y,m if i<2 else ('g' if longe else 'l'))
    for i in range(2): T.p(x+i,y-1,m)
def orelha(T,b,ang,longe):
    p=anda(b,ang,2.4); f=anda(p,ang+8,2.2)
    T.traco([b,p,f],[3.4,2.6,1],lambda u,k:('N' if k>.1 else 'n') if longe else ('M' if k>.15 and u<.75 else 'c' if u<.8 else 'g'))
def rabo(T,b,ang):
    p=[b]
    for a in ang: p.append(anda(p[-1],a,2.5))
    T.traco(p,[2.6,2.1,1.8,1.6,1.4],lambda f,k:'c' if k>.1 else 'b')
    e=p[-1]; a=ang[-1]; f=anda(e,a,3.4)
    T.traco([anda(e,a,-.6),anda(e,a,1.2),f],[1.6,3.4,.9],lambda u,k:'W' if k>.2 and u<.7 else 'l' if k>-.3 else 'g')
def desenha(quad,ombro,pes,cab,ang_or,ang_rabo,pisca=False,boca=False,sentado=False,arco=0):
    """quad, ombro: centros. pes: tras perto, tras longe, frente perto, frente longe."""
    T=Tela(W,H)
    rabo(T,(quad[0]-2.4,quad[1]-1.6),ang_rabo)
    perna(T,(quad[0]+1.4,quad[1]+.8),pes[1],True,True,4.2,4.4); perna(T,(ombro[0]+1.2,ombro[1]+1),pes[3],False,True,3.9,4.1)
    # tronco: quadril, barriga e peito numa massa só, luz no lombo
    meio=((quad[0]+ombro[0])/2,(quad[1]+ombro[1])/2+.1-arco)
    T.traco([quad,meio,ombro],[6.4,5.6,7.4],lambda f,k:'g' if k<-.86 and .25<f<.8 else 'c' if k<-.3 else 'b' if k<.45 else 'n')
    T.limpa()
    # espinhos de prata do lombo
    for q in (.16,.48,.8):
        x=quad[0]+(ombro[0]-quad[0])*q; y=quad[1]+(ombro[1]-quad[1])*q-3.4-arco*(1-abs(2*q-1))+(.5 if q==.5 else 0)-(.4 if q>.7 else 0)
        T.p(x,y+.4,'g'); T.p(x,y-.6,'W')
    perna(T,(quad[0]+.2,quad[1]+1),pes[0],True,False,4.2,4.4); perna(T,(ombro[0]+.2,ombro[1]+1.4),pes[2],False,False,3.9,4.1)
    if sentado:  # a coxa dobrada aparece por cima
        T.traco([(quad[0]-.4,quad[1]+.6),(quad[0]+1.8,quad[1]+2.4)],[5.4,4],lambda f,k:'c' if k<.2 else 'b')
    # pescoço e coleira
    hx,hy=round(cab[0]),round(cab[1])
    T.traco([ombro,(hx+3.4,hy+5)],[6.2,5],lambda f,k:'c' if k<-.3 else 'b' if k<.4 else 'n')
    cx,cy=(ombro[0]*.45+(hx+3.4)*.55,ombro[1]*.45+(hy+5.4)*.55)
    a=math.atan2(hy+5-ombro[1],hx+3.4-ombro[0])+math.pi/2; ux,uy=math.cos(a),math.sin(a)
    T.traco([(cx-ux*2.6,cy-uy*2.6),(cx+ux*2.6,cy+uy*2.6)],[1.7,1.7],lambda f,k:'A' if f<.45 else 'o')
    mx,my=round(cx+ux*2.9-.5),round(cy+uy*2.9); T.p(mx,my,'y'); T.p(mx,my+1,'A')
    orelha(T,(hx+4.6,hy+1),ang_or-14,True)
    T.carimbo(CABECA,hx,hy)
    if boca:
        for (i,j),c in BOCA.items():
            if c!='.': T.p(hx+i,hy+j,c)
    if pisca:
        for (i,j),c in PISCA.items(): T.p(hx+i,hy+j,c)
    orelha(T,(hx+2.6,hy+1.4),ang_or,False)
    return T.img()
onda=lambda t,f=0:math.sin(2*math.pi*(t-f))
def pe_corrida(t,fase,x0,passo,alto,apoio=.42):
    u=(t-fase)%1
    if u<apoio: return (x0+passo*(.5-u/apoio),CH)
    v=(u-apoio)/(1-apoio); s=v*v*(3-2*v); return (x0+passo*(s-.5),CH-alto*math.sin(math.pi*v)**.8)
def corre(i,n=8,boca=False):
    """Galope curto: empurra com as de trás, estica no ar, cai nas da frente e junta. O corpo dobra e a cabeça, a orelha e a cauda chegam depois."""
    t=i/n
    est=onda(t,.22)                     # +1 esticado, -1 junto
    bob=1.5*onda(t,.30); inc=1.3*onda(t,.05)   # corpo no ar no meio do esticado; frente sobe quando as de trás empurram
    quad=(BX-5-est*.45,CH-10+ -bob*.7+inc*.9); omb=(BX+4.2+est*.45,CH-10.2-bob-inc*.9)
    pes=[pe_corrida(t,.00,quad[0]+.4,9.5,3.4),pe_corrida(t,.10,quad[0]+1.6,9.5,3),pe_corrida(t,.52,omb[0]+.6,9.5,3.6),pe_corrida(t,.42,omb[0]+1.8,9.5,3.2)]
    at=lambda d:1.5*onda(t-d,.30)+1.1*onda(t-d,.05)
    cab=(omb[0]+1.4+est*.5,omb[1]-9.6+(1.5*onda(t,.3)+1.1*onda(t,.05))-at(.09)*.8)
    vel=lambda d:math.cos(2*math.pi*(t-d-.25))
    return desenha(quad,omb,pes,cab,128+20*vel(.12),[150+16*vel(.05),146+24*vel(.14),136+30*vel(.23),120+34*vel(.32)],boca=boca,arco=.9-.9*est)
def trote(i,n=8):
    """Passo leve em diagonais, para distância curta."""
    t=i/n; bob=.9*onda(2*t,.1)
    quad=(BX-4.8,CH-9.8-bob*.8); omb=(BX+3.8,CH-10.4-bob)
    P=lambda f,x,a:pe_corrida(t,f,x,6.2,a,.52)
    pes=[P(0,quad[0]+.2,2.4),P(.5,quad[0]+1.6,2.2),P(.5,omb[0]+.6,2.8),P(0,omb[0]+2,2.4)]
    cab=(omb[0]+1.3,omb[1]-9.6-.5*onda(2*t,.25)+bob*.4); w=lambda d:onda(2*t,.1+d)
    return desenha(quad,omb,pes,cab,120+9*w(.2),[136+6*w(.1),128+10*w(.2),116+14*w(.32),104+18*w(.44)])
def sentado(i,n=12,pisca=False):
    t=i/n; b=[0,0,0,1,1,1,1,1,1,0,0,0][i%12]; w=lambda d:math.sin(2*math.pi*(3*t-d))
    quad=(BX-3.4,CH-4.4); omb=(BX+2.2,CH-10+b)
    return desenha(quad,omb,[(quad[0]+3.4,CH),(quad[0]+4.6,CH),(omb[0]+.9,CH),(omb[0]+3,CH)],(omb[0]+1,CH-20.4+b),112-(5 if b else 0),[172+6*w(0),160+10*w(.12),140+16*w(.24),118+22*w(.36)],pisca=pisca,sentado=True)
def late(i):
    """Passiva: encolhe, firma as patas e late com o corpo todo; a coleira brilha no quadro do latido (4)."""
    enc=[0,.6,1,1,-.9,-1,-.5,-.1,.15,0][i]; bo=i in (4,5); at=[0,.2,.7,1,.6,-.7,-1,-.4,0,.1][i]
    quad=(BX-4.6-enc*.6,CH-9.6+max(0,enc)*1.2); omb=(BX+3.6-enc*1.3,CH-10.4+enc*1.4)
    pes=[(BX-5.2,CH),(BX-2,CH),(BX+3.8+(1.6 if enc<0 else 0),CH),(BX+6.6+(1.6 if enc<0 else 0),CH)]
    return desenha(quad,omb,pes,(omb[0]+1.2-enc*1.2,CH-20+enc*1.9),112+at*26,[132+at*10,118+at*18,104+at*26,92+at*34],boca=bo)
def susto(i):
    """Reage quando o herói apanha: orelha para trás e um pulinho."""
    p=[0,-.4,2.2,3,1.6,-.6][i]; o=[0,20,34,30,10,-6][i]
    quad=(BX-4.8,CH-9.6-p*.9); omb=(BX+3.6,CH-10.4-p)
    f=max(0,p)*.8
    return desenha(quad,omb,[(quad[0]-.6,CH-f),(quad[0]+2.6,CH-f),(omb[0]+.8,CH-f*1.2),(omb[0]+3.4,CH-f*1.2)],(omb[0]+1,omb[1]-9.7),112+o,[128+o*.4,112+o*.6,100+o*.8,88+o])
def parado(i,n=12,pisca=False):
    """Respiro dos heróis: o corpo de cima desce inteiro 1 a 2 px e as patas ficam. A cauda abana devagar."""
    t=i/n; b=[0,0,0,1,1,1,1,1,1,0,0,0][i%12]; ba=[0,0,0,0,1,1,1,1,1,1,0,0][i%12]
    quad=(BX-4.6,CH-9.6+b*.5); omb=(BX+3.6,CH-10.4+b)
    pes=[(BX-6,CH),(BX-2.4,CH),(BX+3.4,CH),(BX+6.6,CH)]
    cab=(omb[0]+1.2,CH-20+b)
    w=lambda d:math.sin(2*math.pi*(2*t-d))
    return desenha(quad,omb,pes,cab,112-(6 if ba else 0),[128+4*w(0),112+9*w(.12),100+15*w(.24),88+20*w(.36)],pisca=pisca)
