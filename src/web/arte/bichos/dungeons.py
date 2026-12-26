"""Os 12 monstros das três dungeons (Campanário Partido, Enseada dos Afogados e A Praga de Nox), com a arte que o dono desenhou e mandou em 26/12/2026.
O pacote fica fora do Git. Uso: python3 -I dungeons.py <pasta do pacote aberto> [--grava]   (sem --grava só faz a prova em /tmp/dungeons-prova.png)
O desenho é o dele, no pixel nativo. O que este arquivo faz em cima:
 vira tudo para a direita, como o resto do jogo;
 dá respiração aos oito que vinham com o parado de um quadro só (os olhos ficam quietos);
 Sino Voraz: anda com as garras finas dele (o pacote trazia pernas de outro corpo) e termina tombado, de olho apagado;
 Gárgula: quebra em pedaços do próprio desenho, no mesmo pixel; Cofre: não encolhe nem flutua no fim, despenca e apaga;
 zumbis de Nox: contorno de 1 px igual ao dos heróis (arte/contorno.py), a queda volta para as cores de quando estão vivos, sai o corte
 desenhado dentro do golpe (quem desenha o corte é o jogo) e saem os pixels soltos."""
import sys,os,io,json,base64
import numpy as np
from PIL import Image
from scipy.ndimage import label
from concurrent.futures import ProcessPoolExecutor
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(AQUI,'..'))
from contorno import contorno
KIT=os.path.join(AQUI,'..','..','sprites-dungeons.js');P=sys.argv[1].rstrip('/')+'/'
FICHA={m['id']:m for m in json.load(open(P+'dados/elenco.json',encoding='utf8'))}
W,H,AX,PE=152,112,76,99   # tela comum a todos os quadros: o pivô do pacote cai em (AX,PE); a sobra é cortada no fim
pi2=2*np.pi;sen=np.sin
def quadros(id,ac):
    m=FICHA[id];a=m['animations'][ac];S=Image.open(P+(a.get('atlas') or m['atlas'])).convert('RGBA');w,h=a.get('width',m['size']),a.get('height',m['size']);px,py=a.get('pivot') or m['pivot']
    L=[(f%4,f//4) for f in a['frames']] if isinstance(a['frames'],list) else [(i,a['row']) for i in range(a['frames'])];o=[]
    for c,r in L:
        q=np.zeros((H,W,4),np.uint8);im=np.asarray(S.crop((c*w,r*h,c*w+w,r*h+h)));q[PE-py:PE-py+h,AX-px:AX-px+w]=im;q[q[...,3]<128]=0;q[q[...,3]>0,3]=255;o.append(q)
    return o
vira=lambda f:f[:,::-1].copy()   # o pivô fica no meio da tela: virar não tira o pé do lugar (o eixo vai de AX para W-1-AX)
cheio=lambda f:f[...,3]>0
yy,xx=np.mgrid[:H,:W]
def move(f,dx=0,dy=0):
    o=np.zeros_like(f);x0,x1=max(0,dx),min(W,W+dx);y0,y1=max(0,dy),min(H,H+dy);o[y0:y1,x0:x1]=f[y0-dy:y1-dy,x0-dx:x1-dx];return o
def poe(b,c,m=None):
    """c por cima de b (só onde m, quando dado)"""
    o=b.copy();k=cheio(c) if m is None else cheio(c)&m;o[k]=c[k];return o
def so(f,m):o=f.copy();o[~m]=0;return o
def claro(f,k):o=f.copy();m=cheio(f);o[m,:3]=(f[m,:3]*(1-k)+np.array([255,250,244])*k).astype(np.uint8);return o
def desce(f,y,d,lado=None):
    """tudo o que está acima da linha y desce d px (a linha coberta some; d negativo sobe e repete a linha de baixo). lado: só nessa máscara"""
    if not d:return f
    m=yy<y
    if lado is not None:m&=lado
    c=so(f,m);b=so(f,~m);o=poe(b,move(c,0,d))
    if d<0:
        for k in range(-d):o=poe(so(f,(yy==y)&m if lado is None else (yy==y)&lado)*0+o,np.where(((yy==y-1-k)&(~cheio(o)))[...,None],np.roll(f,-1-k,0),0).astype(np.uint8))
    return o
def onda(f,m,ancora,amp,fase,comp,eixo='y',passo=1.):
    """pano ao vento: na máscara m, cada coluna (ou linha) anda até amp px, mais longe da âncora anda mais"""
    c=so(f,m);b=so(f,~m);o=b;d=(xx if eixo=='y' else yy);k0=d[m]
    if not k0.size:return f
    for v in range(k0.min(),k0.max()+1):
        t=abs(v-ancora)/comp;s=int(round(amp*min(1,t)*sen(fase-t*passo*np.pi)))
        o=poe(o,move(so(c,d==v),0,s) if eixo=='y' else move(so(c,d==v),s,0))
    return o
def ilhas(f):
    """pedaços soltos, com vizinhança de 8: lista de máscaras, da maior para a menor"""
    r,n=label(cheio(f),np.ones((3,3)));return sorted((r==i for i in range(1,n+1)),key=lambda k:-k.sum())
def limpa(f,ate,fica=None):
    """tira as ilhas de até `ate` px. fica(cor média): as que são do desenho (a baba)"""
    o=f.copy()
    for k in ilhas(f)[1:]:
        if k.sum()<=ate and not(fica and fica(f[k][:,:3].mean(0))):o[k]=0
    return o
def paleta(fs):
    a=np.concatenate([f[cheio(f)][:,:3] for f in fs]);return np.unique(a,axis=0).astype(int)
def nas_cores(f,p):
    """cada pixel vai para a cor mais próxima da paleta p (peso do olho: verde conta mais)"""
    o=f.copy();m=cheio(f);c=f[m][:,:3].astype(int);d=(((c[:,None]-p[None])**2)*np.array([3,6,2])).sum(-1);o[m,:3]=p[d.argmin(1)];return o
def scale3x(a):
    h,w=a.shape;Q=np.pad(a,1);A,B,C=Q[:-2,:-2],Q[:-2,1:-1],Q[:-2,2:];D,E,F=Q[1:-1,:-2],a,Q[1:-1,2:];G,Hh,I=Q[2:,:-2],Q[2:,1:-1],Q[2:,2:]
    o=np.repeat(np.repeat(a,3,0),3,1);ok=(B!=Hh)&(D!=F)
    def p(y,x,c,v):o[y::3,x::3]=np.where(ok&c,v,E)
    p(0,0,D==B,D);p(0,1,((D==B)&(E!=C))|((B==F)&(E!=A)),B);p(0,2,B==F,F);p(1,0,((D==B)&(E!=G))|((D==Hh)&(E!=A)),D);p(1,2,((B==F)&(E!=I))|((Hh==F)&(E!=C)),F)
    p(2,0,D==Hh,D);p(2,1,((D==Hh)&(E!=I))|((Hh==F)&(E!=G)),Hh);p(2,2,Hh==F,F);return o
cod=lambda f:np.where(f[...,3]>0,(f[...,0].astype(np.int64)<<16|f[...,1].astype(np.int64)<<8|f[...,2])+1,0)
def dec(t):o=np.zeros(t.shape+(4,),np.uint8);m=t>0;v=t[m]-1;o[m]=np.stack([v>>16,v>>8&255,v&255,np.full(v.shape,255)],-1);return o
def gira(f,graus,cx,cy):
    """gira em volta de (cx,cy) sem borrar: amplia nove vezes com scale3x, gira e pega um pixel de cada bloco"""
    b=scale3x(scale3x(cod(f)));a=np.deg2rad(graus);X,Y=xx-cx,yy-cy;u=np.cos(a)*X+np.sin(a)*Y+cx;v=-np.sin(a)*X+np.cos(a)*Y+cy
    U=np.clip((u*9+4).round().astype(int),0,W*9-1);V=np.clip((v*9+4).round().astype(int),0,H*9-1);t=b[V,U];t[(u<0)|(v<0)|(u>W-1)|(v>H-1)]=0;return dec(t)
def assenta(f,pe=PE-1):
    """encosta o pixel mais baixo na linha do chão"""
    return move(f,0,pe-int(np.where(cheio(f).any(1))[0].max()))
def troca(f,m,cor):o=f.copy();k=cheio(f)&m;o[k,:3]=cor(f[k][:,:3].astype(int));return o
def apaga(f,regra,k=.28):
    """o olho aceso apaga"""
    c=f[...,:3].astype(int);m=cheio(f)&regra(c[...,0],c[...,1],c[...,2]);return troca(f,m,lambda c:(c*k).astype(int))
def dor(q):return [claro(q[0],.62)]+q[1:]
ciano=lambda r,g,b:(b>110)&(g>90)&(r<120)
rubro=lambda r,g,b:(r>150)&(g<70)&(b<70)
SPR={}
def ficha(id,anims,ritmo,**k):SPR[id]=(anims,ritmo,k)
def base(id):return {a:quadros(id,a) for a in('idle','move','attack','hurt','death')}
N=8;f8=lambda i,at=0:pi2*(i-at)/N
sobe8=lambda i,at=0:int(round(.5-.5*np.cos(f8(i,at))))   # 0 0 1 1 1 1 1 0: um fôlego por laço
X=lambda x:x+AX-32;Y=lambda y:y+PE-55                     # coordenada do quadro de 64 do Campanário para a tela
def liga(px,py):return (lambda x:x+AX-px),(lambda y:y+PE-py)
# ───────────── Campanário Partido ─────────────
def sino():
    a=base('sino');f=a['idle'][0];fita=(xx>=X(35))&(yy<=Y(29));corpo=so(f,(yy<Y(45))|((yy<=Y(46))&(xx>=X(13))&(xx<=X(38))))
    # as garras: cor do próprio pé, perna de dois ossos com o joelho para trás e o pé do desenho
    pe_f=f[Y(52):Y(55),X(14):X(24)].copy();TOM=np.array([[24,20,24],[44,37,38],[66,56,54]],np.uint8)
    def osso(o,p,q):
        n=int(max(abs(q[0]-p[0]),abs(q[1]-p[1]),1))
        for i in range(n+1):
            x=p[0]+(q[0]-p[0])*i/n;y=p[1]+(q[1]-p[1])*i/n;x,y=int(round(x)),int(round(y))
            for dx,t in((-1,2),(0,1),(1,0)):
                if 0<=y<H:o[y,x+dx,:3]=TOM[t];o[y,x+dx,3]=255
    def perna(o,quadril,fase,longe):
        t=(fase%1);amp=8
        if t<.6:dx=-amp+2*amp*t/.6;alto=0
        else:k=(t-.6)/.4;dx=amp-2*amp*k;alto=5*sen(np.pi*k)
        px=quadril[0]+dx-1;py=PE-4-alto;mx=(quadril[0]+px)/2+4;my=(quadril[1]+py)/2+.5
        osso(o,quadril,(mx,my));osso(o,(mx,my),(px+1,py))
        s=pe_f if not longe else np.where(pe_f>0,np.concatenate([(pe_f[...,:3]*.72).astype(np.uint8),pe_f[...,3:]],-1),0)
        y0=int(round(py))+1;x0=int(round(px))-6;r=o[y0:y0+3,x0:x0+10];m=s[...,3]>0;r[m]=s[m]
    anda=[]
    for i in range(8):
        o=np.zeros_like(f);t=i/8;b=int(round(1.2*abs(sen(np.pi*2*t))));perna(o,(X(33),Y(46)-b),t+.5,True);perna(o,(X(24),Y(46)-b),t,False)
        c=onda(corpo,fita,X(35),2,pi2*t+1,13);c=gira(c,-3+5*sen(pi2*t),X(26),Y(45)) if i%2 else c;anda.append(poe(o,move(c,-1,-b)))
    par=[]
    for i in range(N):
        d=sobe8(i);o=poe(so(f,~(cheio(corpo)&(yy<=Y(46)))),so(f,(yy>=Y(45))&(yy<=Y(47))));par.append(onda(poe(o,move(corpo,0,d)),(xx>=X(35))&(yy<=Y(31)),X(35),2,f8(i),13))
    # cai: as garras cedem, o sino bate no chão, tomba de lado e o olho apaga
    nu=so(f,(yy<=Y(45))&~((xx>=X(36))&(yy<=Y(29))));tira_f=so(f,(xx>=X(36))&(yy<=Y(29)));ap=apaga(nu,ciano,.25);fim=[a['hurt'][0],a['death'][2]]
    def tomba(g,graus):
        # o sino gira sem a fita; ela fica presa na argola e pousa no chão
        o=assenta(gira(g,graus,X(38),Y(45)));r=np.deg2rad(graus);dy=int(np.where(cheio(o).any(1))[0].max())-int(np.where(cheio(gira(g,graus,X(38),Y(45))).any(1))[0].max())
        ax,ay=X(34)-X(38),Y(23)-Y(45);nx=np.cos(r)*ax-np.sin(r)*ay+X(38);ny=np.sin(r)*ax+np.cos(r)*ay+Y(45)+dy;t=move(tira_f,int(round(nx-X(34))),min(int(round(ny-Y(23))),PE-1-Y(27)));return poe(t,o)
    fim+=[assenta(poe(nu,tira_f)),tomba(ap,38),tomba(ap,76),tomba(ap,104)]
    return dict(idle=par,walk=anda,attack=a['attack'],hurt=dor(a['hurt'][:3]),death=fim)
def pavio():
    a=base('pavio');f=a['idle'][0];return a,f
def respira(f,cortes,extra=None,n=N):
    """cortes: (linha, atraso em quadros, px, máscara). De baixo para cima, cada parte desce e volta um pouco depois da outra"""
    o=[]
    for i in range(n):
        g=f
        for y,at,px,*m in cortes:g=desce(g,y,px*sobe8(i,at),m[0] if m else None)
        o.append(extra(g,i) if extra else g)
    return o
Xg=lambda x:x+AX-48;Yg=lambda y:y+PE-83                   # o mesmo, para os quadros de 96
def pavio():
    a=base('pavio');f=a['idle'][0];cab=yy<Yg(63);pano=(xx>=Xg(48))&(yy>=Yg(61))&(yy<=Yg(70))&(f[...,0]>f[...,1].astype(int)*1.9);fogo=lambda g:(yy<Yg(53))&(g[...,0]>150)&(g[...,2]<190)&(g[...,0].astype(int)-g[...,2]>70)
    def viva(g,i):
        t=yy[cheio(g)].min();m=fogo(g)&(yy<t+8);c=so(g,m);b=so(g,~m);o=b
        for k,y in enumerate(range(t+7,t-1,-1)):o=poe(o,move(so(c,yy==y),int(round(1.6*(k/7)**1.3*sen(f8(i)*2+k*.5))),0))
        return onda(o,(xx>=Xg(49))&(yy>=Yg(61))&(yy<=Yg(70))&(o[...,0]>o[...,1].astype(int)*1.9)&cheio(o),Xg(49),2,f8(i),11)
    return dict(idle=respira(f,[(Yg(75),0,1),(Yg(62),1,1)],viva),walk=a['move'],attack=a['attack'],hurt=dor(a['hurt'][:3]),death=a['death'])
def pedra():
    a=base('pedra');f=a['idle'][0];asa=(xx>=Xg(56))&(yy<Yg(57));braco=(yy>=Yg(62))&(yy<Yg(76))&((xx<Xg(36))|((xx>=Xg(47))&(xx<Xg(58))))
    def viva(g,i):return desce(g,Yg(57),-sobe8(i,3),xx>=Xg(58)) if sobe8(i,3) else g
    # a queda: trinca, e cada pedaço do próprio desenho cai com o peso dele e fica no chão
    R=np.random.default_rng(5);h=a['hurt'][0];ys,xs=np.where(cheio(h));n=17;ss=[(ys[0],xs[0])]
    d=np.full(len(ys),1e9)
    for _ in range(n-1):d=np.minimum(d,np.hypot(ys-ss[-1][0],xs-ss[-1][1]));k=R.choice(np.argsort(-d)[:40]);ss.append((ys[k],xs[k]))
    dd=np.stack([np.hypot(yy-y,(xx-x)*1.0) for y,x in ss]);dono=dd.argmin(0);b=np.sort(dd,0);racha=cheio(h)&((b[1]-b[0])<1.05)
    esc=lambda g,m,k:troca(g,m,lambda c:(c*k).astype(int));ped=[]
    for j,(y,x) in enumerate(ss):
        c=so(h,(dono==j)&cheio(h));c=esc(c,racha,.34);yb=np.where(cheio(c).any(1))[0].max();ped.append((c,y,x,PE-1-yb))
    fim=[h,esc(h,racha&((dono+0)%2==0),.3),esc(move(h,1),racha,.3)]
    for t in(1,2,3,4):
        o=np.zeros_like(f)
        for c,y,x,q in sorted(ped,key=lambda v:-v[1]):
            atraso=.28*(1-q/45 if q<45 else 0);u=max(0,t*.30-atraso*.3);dy=min(q,int(55*u*u+6*u));dx=int(round((x-Xg(48))*.55*min(1,u*1.25)));o=poe(o,move(c,dx,dy))
        fim.append(o)
    return dict(idle=respira(f,[(Yg(72),0,1),(Yg(60),1,1,xx<Xg(45))],viva),walk=a['move'],attack=a['attack'],hurt=dor(a['hurt'][:3]),death=fim)
def badalo():
    a=base('badalo');f=a['idle'][0];sino=(xx<Xg(39))&(yy>=Yg(54))&(yy<Yg(79))
    def viva(g,i):
        c=so(g,sino);o=poe(so(g,~sino),move(c,0,sobe8(i,2)));return onda(o,(xx>=Xg(64))&(yy>=Yg(58))&(yy<=Yg(77))&(o[...,0]>o[...,1].astype(int)*1.7),Xg(64),1.4,f8(i),13)
    return dict(idle=respira(f,[(Yg(66),0,1,xx>=Xg(39)),(Yg(47),1,1)],viva),walk=a['move'],attack=a['attack'],hurt=dor(a['hurt'][:3]),death=a['death'])
# ───────────── Enseada dos Afogados ─────────────
def pinca():
    a=base('pinca');f=a['idle'][0];garra=(xx<Xg(45))&(yy>=Yg(61))&(yy<Yg(78))
    def viva(g,i):
        c=so(g,garra);o=poe(so(g,~garra),move(c,0,-sobe8(i,3)));return onda(o,(yy<Yg(54))&(xx>=Xg(50))&(o[...,1]<75),Xg(47),2.2,f8(i),16)
    return dict(idle=respira(f,[(Yg(73),0,1,~garra),(Yg(60),1,1)],viva),walk=a['move'],attack=a['attack'],hurt=dor(a['hurt'][:3]),death=a['death'])
def sal():
    a=base('sal');f=a['idle'][0];rabo=(xx>=Xg(53))&(yy>=Yg(68));asa=(xx>=Xg(49))&(yy<Yg(72))
    def viva(g,i):
        c=so(g,rabo);o=poe(so(g,~rabo),move(c,0,sobe8(i,3)));return onda(o,asa&(yy>=Yg(53)),Xg(48),1.4,f8(i,1),9)
    return dict(idle=respira(f,[(Yg(74),0,1,xx<Xg(53)),(Yg(62),1,1)],viva),walk=a['move'],attack=a['attack'],hurt=dor(a['hurt'][:3]),death=a['death'])
def cofre():
    a=base('cofre');f=a['idle'][0];tampa=Yg(62)
    def viva(g,i):return desce(g,tampa+sobe8(i),-sobe8(i,4)) if sobe8(i,4) else g
    # o fim: engasga, cospe as moedas, as pernas cedem e a caixa cai no chão com o olho apagado
    pele=(f[...,0]>130)&(f[...,1]>70)&(f[...,1]<150)&(f[...,2]>60)&(yy>=Yg(73));caixa=so(f,((yy<=Yg(72))&(xx>=Xg(31)))|((yy<=Yg(77))&(xx>=Xg(36))&(xx<=Xg(57))))
    caixa=troca(caixa,pele,lambda c:c*0+np.array([58,34,30]));caixa=assenta(caixa);apagado=apaga(caixa,rubro,.22);R=np.random.default_rng(11);M=[(R.uniform(-1,1),R.uniform(.55,1),R.uniform(0,.12)) for _ in range(16)]
    def moedas(o,t,x0,y0):
        for vx,vy,at in M:
            u=max(0,t-at);
            if not u:continue
            x=x0+vx*60*min(u,.62);y=min(PE-2,y0-vy*88*u+170*u*u);x,y=int(round(x)),int(round(y))
            if 1<=x<W-2:
                for dy,dx,c in((0,0,(255,226,120)),(0,1,(240,176,52)),(1,0,(214,136,34)),(1,1,(150,86,24))):o[y+dy-0 if y+dy<H else y,x+dx]=(*c,255)
        return o
    bx=AX-2;by=PE-20
    fim=[a['hurt'][0],a['attack'][1],moedas(a['attack'][2].copy(),.16,bx,by),moedas(move(caixa,0,-2),.34,bx,by),moedas(apagado.copy(),.55,bx,by),moedas(apagado.copy(),1.2,bx,by)]
    return dict(idle=respira(f,[(Yg(74),0,1,(xx>=Xg(31))&(xx<=Xg(62)))],viva),walk=a['move'],attack=a['attack'],hurt=dor(a['hurt'][:3]),death=fim)
def mare():
    a=base('mare');f=a['idle'][0];anc=(xx<Xg(29))&(yy>=Yg(47))&(yy<Yg(77));roxo=lambda g:(g[...,0]>60)&(g[...,2]>50)&(g[...,1].astype(int)<g[...,2]*.75)&(xx>=Xg(60))&(yy>=Yg(44))
    def viva(g,i):
        c=so(g,anc);o=poe(so(g,~anc),move(c,0,sobe8(i,2)))
        m=(xx>=Xg(65))&(yy>=Yg(44))&(yy<=Yg(76))&cheio(o);return onda(o,m,Xg(65),2,f8(i),15)
    def solta(g,mao,quina):                             # a mão que ficou vazia depois de lançar a âncora: some o ferro e o punho ganha o contorno de volta
        o=g.copy();alto=yy>=PE-42;o[(xx<AX-mao)&(yy>=PE-46)]=0;r,_=label(cheio(o),np.ones((3,3)));o[r!=np.bincount(r[r>0]).argmax()]=0
        if quina:q=(xx==AX-mao)&alto&cheio(o);o[q]=(0,18,0,255)
        return o
    return dict(idle=respira(f,[(Yg(66),0,1,xx>=Xg(29)),(Yg(47),1,1)],viva),walk=a['move'],attack=a['attack'],hurt=dor(a['hurt'][:3]),death=a['death'],lanca=[solta(a['attack'][3],25,True),solta(a['attack'][4],20,False)],ancora=[move(so(f,anc),AX-Xg(14)-9,PE-Yg(77))])
# ───────────── A Praga de Nox ─────────────
def zumbi(id,solto=6,contato=5):
    a=base(id);cor=paleta(a['idle']+a['move']);L=lambda c:c[0]>150 and c[1]>150 and c[2]<90   # a baba fica
    risco=[(255,253,222),(197,200,234),(145,137,160)]
    def semrisco(g,viz):
        k=np.zeros((H,W),bool)
        for c in risco:k|=(g[...,:3]==np.array(c)).all(-1)
        o=g.copy();o[k]=0
        # o risco passava por cima do corpo: o buraco fecha com a cor de dentro (só onde há corpo dos dois lados)
        for _ in range(3):
            m=cheio(o);v=k&~m
            for y,x in zip(*np.where(v)):
                r=o[y-1:y+2,x-1:x+2].reshape(-1,4);r=r[r[:,3]>0]
                if len(r)>=5:o[y,x]=r[np.argsort((r[:,None,:3].astype(int)-r[None,:,:3]).__abs__().sum(-1).sum(1))[0]]
        return o
    def arr(g):
        g=limpa(g,solto,L);g=move(g,0,-1-max(0,int(np.where(cheio(g).any(1))[0].max())-PE+1));return np.asarray(contorno(Image.fromarray(g)))   # a linha do contorno fica no chão
    gol=[semrisco(g,None) for g in a['attack']];hu=a['hurt'];fim=[a['death'][0]]+[nas_cores(g,cor) for g in a['death'][1:]]
    return dict(idle=[arr(g) for g in a['idle']],walk=[arr(g) for g in a['move']],attack=[arr(g) for g in gol],hurt=dor([arr(hu[1]),arr(hu[2]),arr(hu[3])]),death=[arr(g) for g in fim])
# quadros por segundo do andar, para o pé não escorregar na velocidade de cada um (game.js, DGS)
PASSO=dict(cp_sino=22,cp_pavio=16,cp_gargula=15,cp_sineiro=10,ea_pinca=16,ea_draco=18,ea_cofre=20,ea_mordran=9,nx_errante=14,nx_veloz=22,nx_cuspidor=15,nx_baltor=13)
DONOS=[('cp_sino',sino,[.75,3]),('cp_pavio',pavio,[.8,3]),('cp_gargula',pedra,[.8,3]),('cp_sineiro',badalo,[1.0,3]),
 ('ea_pinca',pinca,[.75,3]),('ea_draco',sal,[.8,3]),('ea_cofre',cofre,[.8,3]),('ea_mordran',mare,[1.0,3]),
 ('nx_errante',lambda:zumbi('errante'),[.85,5]),('nx_veloz',lambda:zumbi('veloz'),[.6,5]),('nx_cuspidor',lambda:zumbi('cuspidor',3),[.9,5]),('nx_baltor',lambda:zumbi('voraz',5),[1.0,5])]
def faz(i):return {n:[vira(f) for f in fs] for n,fs in DONOS[i][1]().items()}
def medidas(an):
    a=np.max(np.stack([f[...,3] for f in an['idle']]),0)>0;f0=cheio(an['idle'][0]);x=np.where(f0)[1];y=np.where(f0)[0];pe=int(np.where(a.any(1))[0].max())
    return dict(height=int(np.ptp(y)+1),width=int(np.percentile(x,97)-np.percentile(x,3)+1))
def tira(fs):
    h,w=fs[0].shape[:2];S=np.zeros((h,w*len(fs),4),np.uint8)
    for i,f in enumerate(fs):S[:,i*w:(i+1)*w]=f
    return Image.fromarray(S)
if __name__=='__main__':
    K={};linhas=[]
    with ProcessPoolExecutor() as ex:FEITO=list(ex.map(faz,range(len(DONOS))))
    for (id,_,ritmo),an in zip(DONOS,FEITO):
        t=np.max(np.stack([f[...,3] for fs in an.values() for f in fs]),0)>0;ys=np.where(t.any(1))[0];xs=np.where(t.any(0))[0];y0,y1,x0,x1=ys.min(),PE+1,xs.min(),xs.max()+1
        assert ys.min()>0 and xs.min()>0 and xs.max()<W-1 and ys.max()<=PE,(id,'sai da tela',ys.max(),PE)
        an={n:[f[y0:y1,x0:x1] for f in fs] for n,fs in an.items()};m=medidas(an);linhas.append((id,an))
        K[id]={'w':int(x1-x0),'foot':int(PE-1-y0),'ax':int(W-1-AX-x0),**m,'scale':1,'mirror':False,'four':False,'lift':0,'alto':m['height'],'fps':{'walk':PASSO[id],'idle':7},'ritmo':[ritmo],'anims':{}}
        for n,fs in an.items():
            b=io.BytesIO();tira(fs).save(b,'WEBP',lossless=True,quality=100,method=6,exact=False);K[id]['anims'][n]={'n':len(fs),'w':int(x1-x0),'h':int(y1-y0),'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
        print(id,{a:b for a,b in K[id].items() if a!='anims'},sum(len(a['src']) for a in K[id]['anims'].values())//1024,'KB')
    pasta=os.environ.get('PROVA','/tmp');os.makedirs(pasta,exist_ok=True)
    for id,an in linhas:
        w=max(sum(f.shape[1] for f in fs) for fs in an.values());h=sum(fs[0].shape[0]+2 for fs in an.values());o=Image.new('RGB',(w,h),(92,84,96));y=0
        for fs in an.values():im=tira(fs);o.paste(im,(0,y),im);y+=im.height+2
        o.save(f'{pasta}/{id}.png')
    if '--grava' in sys.argv:
        open(KIT,'w',encoding='utf8').write('// Os 12 monstros das três dungeons, com a arte do dono. Gerado por arte/bichos/dungeons.py. Não editar à mão.\n const dungeonsKit='+json.dumps(K,separators=(',',':'))+';\n');print('gravado')
