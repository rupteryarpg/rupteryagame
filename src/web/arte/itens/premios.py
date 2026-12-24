"""Ícones dos prêmios das quests (dados em premios.json). Tudo parte dos ícones do próprio jogo: outro material (remodela.py) e, por cima, o que é do
mundo de cada quest, ponto a ponto ou no entalhe (entalhe.py).
  10 Rei Gosma: gosma viva presa em ouro velho, que escorre   20 Colosso Partido: mármore rachado com musgo · Cidade de Pedra: terracota e mármore
  30 Astério: chifre e labirinto   40 Leviatã Pálido: pele de mar e barbatana · Mar sem Fundo: pano de abismo com luzes   50 Grifo Real: aço do céu, ouro e penas
  python3 arte/itens/premios.py [prova.png]   grava premios.png e premios-arte.json (ids na ordem); a prova mostra cada um ampliado
  python3 arte/itens/premios.py --cola        cola na folha de armory.js e armory.css, a partir da linha LINHA"""
import json,os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
import entalhe
from entalhe import *
from remodela import remodela,FAIXAS,original,amostra,lum,RAMPAS,hx as cor_hx
from refeitos import paleta
LINHA=32
NOVAS={
 'gosma':'0c2408 1c4a10 3a8a18 6cc42a b0f04c ecffb0','limo':'101a0c 203c14 36661e 5a9a2c 94cc48 d8f08c','marmore':'2a2632 4c4854 787480 a8a4aa d2ced0 f6f4f0','rocha':'1e1a24 38323e 5c5460 88808a b4acb0 dcd6d4',
 'musgo':'1a1c10 333a1e 555c30 7a8242 a3a862 c8ca8c','marfim':'3a2e36 6e6068 a49a9c cfc8c4 ebe6de fffdf6','rosada':'2a1218 5a2a30 94504c c47c6c e6ac94 fadcc8','bronze_velho':'1c100a 44240e 7c4a1c b07a30 dcae58 f8e4a8','creme':'3a2a22 6e5644 a88c6c d2b894 eedcbc fff6e0','pele_mar':'08202a 124250 226e7c 4ca4a8 92d4cc dcf6ec',
 'palido':'3a3a4c 646478 9698a8 c4c8d0 e6eaea ffffff','abismo':'060a1c 0e1838 1a2c5c 2c4a88 5478b8 9cbce4','ceu':'182a52 2c4e8a 4a7ec0 82b4e6 bcdcf8 f2fbff','pena':'4a2c10 8a5a20 c89440 ecc878 fbe8b8 fffaea'}
RAMPAS.update({k:[cor_hx(c) for c in v.split()] for k,v in NOVAS.items()})
for k in ('gosma','limo','bronze_velho','ceu'):entalhe.R[k]=entalhe.hx(NOVAS[k])
entalhe.R['prata_lua']=entalhe.hx('141a30 2e3a5e 566a94 8ea2c6 c6d6ee f4faff')
def A(im):return np.array(im.convert('RGBA'))
def I(a):return Image.fromarray(a.astype(np.uint8))
E=lambda a:np.array([*a,255],np.uint8)
PRETO=E(FORA)
def L(a):return a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
def viz(m,diag=False):
    q=np.pad(m,1);r=q[:-2,1:-1]|q[2:,1:-1]|q[1:-1,:-2]|q[1:-1,2:]
    return r|q[:-2,:-2]|q[:-2,2:]|q[2:,:-2]|q[2:,2:] if diag else r
def contorna(a):
    """Fecha o contorno escuro em volta do que ficou aberto."""
    al=a[...,3]>0;claro=al&(L(a.astype(float))>44);f=~al&viz(claro);a[f]=PRETO;return a
def poe(a,b):
    """Cola b por cima de a."""
    o=I(a);o.alpha_composite(I(b));return A(o)
def base(id,mapa,contorno=30):return A(remodela(original(id),mapa,contorno))
def peca(f,contorno=True):
    """Pedaço desenhado no entalhe, para colar por cima."""
    i=Peca();f(i);return A(i.imagem(contorno))
def corpo(a):return (a[...,3]>0)&(L(a.astype(float))>34)
D=np.pi/4
def todos(r):return {f:r for f in FAIXAS}
def partes(id,*regras):
    """regras: (condição de x,y; mapa). A primeira que serve decide o material do ponto."""
    o=A(original(id));feito=np.zeros((32,32),bool);y,x=np.mgrid[:32,:32]
    for c,mapa in regras:
        k=np.broadcast_to(c(x,y),(32,32))&~feito;o[k]=base(id,mapa)[k];feito|=k
    return o
TUDO=lambda x,y:True
def gruda(a,*fs):
    """Junta peças sem contorno por dentro: a gosma escorre da própria lâmina."""
    for f in fs:a=poe(a,peca(f,False))
    return contorna(a)
# --- pedra partida -----------------------------------------------------------------------------------------------------------------
def rachadura(a,pts,luz='roxo'):
    """Rachadura de 1 px com a luz da ruptura dentro: claro no meio da linha, escuro na beira de cima."""
    for q,((x0,y0),(x1,y1)) in enumerate(zip(pts,pts[1:])):
        n=max(abs(x1-x0),abs(y1-y0))
        for k in range(n+1):
            x,y=round(x0+(x1-x0)*k/n),round(y0+(y1-y0)*k/n)
            if a[y,x,3] and L(a[y,x].astype(float))>34:
                a[y,x]=E(amostra(luz,[176,128][(q+k)%2]))
                for dx,dy in ((-1,0),(0,-1)):
                    if a[y+dy,x+dx,3] and L(a[y+dy,x+dx].astype(float))>84 and int(a[y+dy,x+dx,2])<int(a[y+dy,x+dx,1])+40:a[y+dy,x+dx]=E(amostra('marmore',72))
    return a
def lasca(a,pts):
    """Tira um pedaço da beira e refaz o contorno."""
    for x,y in pts:a[y,x]=0
    al=a[...,3]>0;f=al&~(np.pad(al,1)[:-2,1:-1]&np.pad(al,1)[2:,1:-1]&np.pad(al,1)[1:-1,:-2]&np.pad(al,1)[1:-1,2:])
    for y,x in zip(*np.where(f)):
        if any(abs(x-u)+abs(y-v)<=1 for u,v in pts):a[y,x]=PRETO
    return a
def musgo(a,pts,rampa='musgo'):
    """Tufo de musgo: em cada coluna nasce no primeiro ponto claro abaixo de (x, y) e desce em franja desigual; luz no alto, sombra na pedra embaixo.
    largura pode ser a lista de alturas de cada coluna."""
    for x,y,w in pts:
        alt=w if isinstance(w,list) else [1 if dx in(0,w-1) else min((1,3,2,4,2,1,3,2)[(dx+x)%8],1+w//2) for dx in range(w)]
        for dx,h in enumerate(alt):
            v=[q for q in range(y,min(32,y+4)) if a[q,x+dx,3] and L(a[q,x+dx].astype(float))>40]
            if not v:continue
            for dy in range(h+1):
                q=v[0]+dy
                if q>31 or not a[q,x+dx,3] or L(a[q,x+dx].astype(float))<34:break
                a[q,x+dx]=E(amostra(rampa,(150 if (dx+x)%3 else 118) if dy==0 else 92 if dy<h-1 else 62)) if dy<h else E(a[q,x+dx,:3]*.6)
    return a
def fecha(a):
    """Contorno tingido da peça de origem (vinho, castanho) volta à cor de contorno do jogo."""
    a[(a[...,3]>0)&(L(a.astype(float))<40)&(a[...,0].astype(int)>a[...,1].astype(int)+8)]=PRETO;return a
def tinge(a,rampa,luz=58):
    """O pano escuro e tingido da peça de origem vira a sombra do material novo, sem abrir buraco no desenho."""
    k=(a[...,3]>0)&(L(a.astype(float))<44)&(a[...,0].astype(int)>a[...,1].astype(int)+7);a[k]=E(amostra(rampa,luz));return a
def soltos(a,n=3):
    """Apaga pedacinhos claros de até n pontos cercados de contorno."""
    m=(a[...,3]>0)&(L(a.astype(float))>40);visto=~m
    for y,x in zip(*np.where(m)):
        if visto[y,x]:continue
        fila=[(y,x)];visto[y,x]=True;g=[]
        while fila:
            v,u=fila.pop();g.append((v,u))
            for q in range(max(0,v-1),min(32,v+2)):
                for r in range(max(0,u-1),min(32,u+2)):
                    if not visto[q,r]:visto[q,r]=True;fila.append((q,r))
        if len(g)<=n:
            for v,u in g:a[v,u]=PRETO
    return a
def isca(a,x,y,h):
    """A marca do Mar sem Fundo: um fio que desce h pontos de (x, y) e uma luz de 2x2 na ponta, com reflexo em volta."""
    for q in range(y,y+h):
        if a[q,x,3]:a[q,x]=E(amostra('pele_mar',150-14*(q-y)))
    b=y+h
    for dx,dy in ((-1,0),(-1,1),(2,0),(2,1),(0,2),(1,2),(1,-1)):
        if a[b+dy,x+dx,3]:a[b+dy,x+dx]=E((a[b+dy,x+dx,:3]*.45+np.array(amostra('turquesa',96))*.55).astype(int))
    for (dx,dy),l in {(0,0):252,(1,0):214,(0,1):206,(1,1):150}.items():a[b+dy,x+dx]=E(amostra('turquesa',l))
    return a
def escamas(a,cond,rampa,luz=(148,108,70)):
    """Escama miúda de peixe: meia-lua clara em cima, sombra no encontro, uma fila deslocada da outra."""
    o=a.copy()
    for y in range(32):
        for x in range(32):
            if o[y,x,3] and L(o[y,x].astype(float))>40 and cond(x,y,o):
                f=y//2;u=(x+(f%2)*2)%4;t=luz[2] if u==3 else luz[0] if y%2==0 and u==1 else luz[1];a[y,x]=E(amostra(rampa,max(44,min(232,t+(L(o[y,x].astype(float))-104)*.75))))
    return a
def limpa(a,id,cx,cy,r,rampa,luz=196,dx=5,dy=5):
    """Tira o emblema dourado da peça de origem e devolve a placa lisa, com a luz de cima e da esquerda."""
    o=A(original(id)).astype(int)
    for y in range(32):
        for x in range(32):
            if (x-cx)**2+(y-cy)**2<=r*r and o[y,x,3] and o[y,x,0]-o[y,x,2]>54:a[y,x]=E(amostra(rampa,max(90,min(236,luz-dx*(x-cx)-dy*(y-cy)))))
    return a
def entalhado(a,cond,passo=4):
    """Barra de mármore com o corte da pedra: um talho escuro a cada quatro pontos."""
    o=a.copy()
    for y in range(1,31):
        for x in range(1,31):
            if cond(x,y,o) and (x+y)%passo==0:a[y,x]=E(o[y,x,:3]*.72)
    return a
def marmoreo(x,y,a):
    r,g,b,al=map(int,a[y,x]);return al and .3*r+.59*g+.11*b>118 and max(r,g,b)-min(r,g,b)<26
def beira(a,caixa,rampa,ganho=1.5,soma=30,dist=1):
    """Pinta com outro material a beira clara de uma abertura escura (o capuz em volta do rosto)."""
    x0,y0,x1,y1=caixa;esc=np.zeros((32,32),bool);esc[y0:y1,x0:x1]=((a[...,3]>0)&(L(a.astype(float))<30))[y0:y1,x0:x1];m=esc.copy()
    for _ in range(dist):m=viz(m,True)
    k=m&~esc&(a[...,3]>0)&(L(a.astype(float))>40)
    for y,x in zip(*np.where(k)):a[y,x]=E(amostra(rampa,min(240,L(a[y,x].astype(float))*ganho+soma)))
    return a
def dentro(pts):
    """Polígono na grade de 32: vale o ponto com mais da metade coberta."""
    m,_=poli(pts);k=m.shape[0]//32;return m.reshape(32,k,32,k).mean((1,3))>.5
# --- asas e penas tiradas de peças do jogo, ponto por ponto -----------------------------------------------------------------------------
RECORTES={'asa':('passos-alados',[(19.4,17.6),(19.6,9.5),(27,2.4),(31,2.4),(30.4,8),(25,17.6)]),'asa-grande':('elmo-da-garca',[(17.6,9),(27,0),(31,0),(29.6,10),(27,17.6),(19.4,17.6)]),'pena':('chapeu-do-batedor',[(18.4,15.4),(18.4,8.6),(23.6,3.4),(29.6,3.4),(29.6,9),(26.4,9),(22.6,15.4)])}
def recorte(nome,mapa,espelha=False):
    """Pedaço de uma peça do jogo com outra cor, já com o contorno dela e encostado no canto de cima à esquerda."""
    id,pts=RECORTES[nome];m=dentro(pts);o=A(remodela(original(id),mapa));o[~m]=0;ys,xs=np.where(o[...,3]>0);o=o[ys.min():ys.max()+1,xs.min():xs.max()+1];return o[:,::-1] if espelha else o
def encaixa(a,r,x0,y0,atras=False):
    """Encaixa o recorte com o canto em (x0, y0); atras=True só preenche o que está vazio ou é contorno."""
    h,w=r.shape[:2]
    for y in range(h):
        for x in range(w):
            u,v=x0+x,y0+y
            if r[y,x,3] and 0<=u<32 and 0<=v<32 and not(atras and a[v,u,3] and L(a[v,u].astype(float))>30):a[v,u]=r[y,x]
    return a
def plumagem(a,cond,rampa,fila=3,larg=3,luz=(212,168,112)):
    """Fileiras de penas curtas por cima de um pano: ponta clara, meio e base escura, uma fila deslocada da outra."""
    o=a.copy()
    for y in range(32):
        for x in range(32):
            if cond(x,y) and o[y,x,3] and L(o[y,x].astype(float))>34:
                f=y//fila;u=(x+(f%2)*(larg//2+1))%larg;k=y%fila;t=luz[2] if k==0 or u==larg-1 else luz[1] if k==1 else luz[0];a[y,x]=E(amostra(rampa,max(40,min(244,t+(L(o[y,x].astype(float))-90)*.55))))
    return a
def apaga(a,cx,cy,r,mapa_id,mapa,rampa):
    """Some com o emblema da peça de origem: os pontos frios dentro do círculo voltam a ser pano."""
    o=A(original(mapa_id))
    for y in range(32):
        for x in range(32):
            if (x-cx)**2+(y-cy)**2<=r*r and o[y,x,3] and int(o[y,x,1])>int(o[y,x,0])+6:a[y,x]=E(amostra(rampa,70+(L(o[y,x].astype(float))-110)*.25))
    return a
# --- peças soltas que entram por cima (entalhe) ------------------------------------------------------------------------------------
def chifres(i,mat,metal,pares,r=2.1):
    for pts in pares:
        pp=None;n=len(pts)-1
        for q,(a,b) in enumerate(zip(pts,pts[1:])):
            r0,r1=r*(1-.78*q/n),r*(1-.78*(q+1)/n);mm,zz,uu,ww=cano(a,b,r0,r1);pp=i.poe(mm,zz+4,mat,.04-.12*((uu%1.7)<.45)*(q<2),brilho=.35,parte=pp);mm,zz=bola(*b,r1);i.poe(mm,zz+4,mat,.04,brilho=.35,parte=pp)
        mm,zz=bola(*pts[0],r+.35);i.poe(mm,zz+4.4,metal,brilho=.5)
def pena(i,a,b,larg,mat,z=3,tom=0,raque=True,ponta=None):
    """Uma pena de a (base) até b (ponta)."""
    u,w,l=eixo(a,b);c=np.clip(u/l,0,1);k=larg*np.sin(np.pi*np.clip(c*.92+.08,0,1))**.55;m=(u>=0)&(u<=l)&(np.abs(w)<=k);i.poe(m,z-.35*np.abs(w),mat,tom+.10-.22*(np.abs(w)<.28)*raque-.12*(((u+np.abs(w)*.8)%1.9)<.4)+.10*(w<0)+(.0 if ponta is None else ponta*(c>.72)),brilho=.1)
def gema(i,x,y,r,metal,cor,z=6):
    mm,zz=bola(x,y,r+.9);i.poe(mm,zz*.5+z,metal,brilho=.6);mm,zz=bola(x,y,r);i.poe(mm,zz+z+.8,cor,.10+.22*np.exp(-((X-x-r*.3)**2+(Y-y-r*.3)**2)/(r*r)),brilho=1.1)
def pinta(a,desenho,x0,y0,cores):
    """Desenho em texto por cima da peça; espaço não pinta. cores: letra → (rampa, luz)."""
    for dy,l in enumerate(desenho):
        for dx,c in enumerate(l):
            if c!=' ' and 0<=y0+dy<32 and 0<=x0+dx<32:a[y0+dy,x0+dx]=PRETO if c=='#' else E(amostra(*cores[c]))
    return a
def pontos(a,pts,rampa='turquesa'):
    """Pontos de luz no pano: um ponto aceso e, embaixo e à direita, o reflexo dele meio misturado com o pano."""
    for x,y in pts:
        if not a[y,x,3]:continue
        for dx,dy in ((1,0),(0,1)):
            if a[y+dy,x+dx,3] and L(a[y+dy,x+dx].astype(float))>34:a[y+dy,x+dx]=E((a[y+dy,x+dx,:3]*.4+np.array(amostra(rampa,120))*.6).astype(int))
        a[y,x]=E(amostra(rampa,226))
    return a
def porcor(id,*regras):
    """regras: (condição de r,g,b,x,y no ícone de origem; mapa). Para peças em que o matiz sozinho não separa as partes."""
    o=A(original(id));r,g,b=[o[...,k].astype(int) for k in range(3)];y,x=np.mgrid[:32,:32];feito=np.zeros((32,32),bool);s=o.copy()
    for c,mapa in regras:
        k=np.broadcast_to(c(r,g,b,x,y),(32,32))&~feito;s[k]=base(id,mapa)[k];feito|=k
    return s
def mascara(id,c):
    o=A(original(id));r,g,b=[o[...,k].astype(int) for k in range(3)];y,x=np.mgrid[:32,:32];m=np.broadcast_to(c(r,g,b,x,y),(32,32));return lambda x,y:m[y,x]
def caminho(i,pts,r0,r1,mat,z=0,tom=0,brilho=.45,parte=None):
    pp=parte;n=len(pts)-1
    for q,(a,b) in enumerate(zip(pts,pts[1:])):
        ra,rb=r0+(r1-r0)*q/n,r0+(r1-r0)*(q+1)/n;mm,zz,uu,ww=cano(a,b,ra,rb);pp=i.poe(mm,zz+z,mat,tom,brilho=brilho,parte=pp);mm,zz=bola(*b,rb);i.poe(mm,zz+z,mat,tom,brilho=brilho,parte=pp)
    return pp
def arco_pts(cx,cy,r,a0,a1,n=14,ry=None):return [(cx+np.cos(np.deg2rad(a0+(a1-a0)*k/n))*r,cy+np.sin(np.deg2rad(a0+(a1-a0)*k/n))*(ry or r)) for k in range(n+1)]
def cabo_arma(i,a,b,mat,metal,r=1.3,aneis=(),pomo=2.1,trama=False):
    m,z,u,w=cano(a,b,r);i.poe(m,z,mat,-.28*(((u+w*.9)%2)<.6) if trama else .035*np.sin(u*1.7+np.sin(w*2)),brilho=.3)
    for v in aneis:k=(np.abs(u-v)<.65)&(np.abs(w)<=r+.7);i.poe(k,np.sqrt(np.maximum(0,(r+.7)**2-w*w))+.5,metal,brilho=.6)
    if pomo:mm,zz=bola(*a,pomo);i.poe(mm,zz+1,metal,brilho=.8)
def corpo_arco(i,grossura,mat,metal,corda,cordas=1,ponta=.75,z=2,c=(3.2,3.6),a=(6.4,28.8),b=(28.6,3.4),recurva=2.2,tons=True):
    """Arco como o da folha original: barriga para cima e para a esquerda, corda na diagonal; as pontas viram um pouco para fora."""
    t=np.linspace(0,1,23);P=[((1-u)**2*a[0]+2*(1-u)*u*c[0]+u*u*b[0],(1-u)**2*a[1]+2*(1-u)*u*c[1]+u*u*b[1]) for u in t];n=len(P)-1;pp=None
    for k in range(cordas):
        q=int(round(k*2.6));mm,zz,uu,ww=cano(P[q],P[n-q],.5);i.poe(mm,zz-1,corda,.1,luz=True)
    if recurva:
        for (x,y),(dx,dy) in ((a,(recurva*.9,.9)),(b,(.9,recurva*.55))):caminho(i,[(x,y),(x+dx*.6,y+dy*.6)],ponta,.5,mat,z)
    for q,(p0,p1) in enumerate(zip(P,P[1:])):
        g=ponta+(grossura-ponta)*np.sin(np.pi*(q+.5)/n)**.8;tom=-.08+.12*((q%3)==0)*tons;mm,zz,uu,ww=cano(p0,p1,g);pp=i.poe(mm,zz+z,mat,tom,brilho=.4,parte=pp);mm,zz=bola(*p1,g*.98);i.poe(mm,zz+z,mat,tom,brilho=.4,parte=pp)
    return P
def garra(i,pts,mat,z=8,r=1.25):
    pp=None
    for q,(a,b) in enumerate(zip(pts,pts[1:])):mm,zz,uu,ww=cano(a,b,r-.35*q,max(.4,r-.35*(q+1)));pp=i.poe(mm,zz+z,mat,brilho=.5,parte=pp);mm,zz=bola(*b,max(.4,r-.35*(q+1)));i.poe(mm,zz+z,mat,brilho=.5,parte=pp)
# --- 10: o Rei Gosma ---------------------------------------------------------------------------------------------------------------
def pingos(i,pts,mat='gosma',z=5):
    """(x,y,altura,raio): fio que afina e termina em gota"""
    for x,y,h,r in pts:
        p=caminho(i,[(x,y),(x,y+h)],r,r*.55,mat,z,0,.8);mm,zz=bola(x,y+h,r*1.05,r*1.35);i.poe(mm,zz+z+.2,mat,.03,brilho=1.,parte=p)
def nucleo(i,cx,cy,r,z=2,mat='gosma'):
    """Bola de gosma: borda funda, meio claro e bolhas de ar dentro"""
    mm,zz=bola(cx,cy,r);d=np.hypot(X-cx,Y-cy)/r;p=i.poe(mm,zz*.9+z,mat,-.10*(d>.78)-.05,brilho=.8)
    for dx,dy,q in ((.30,.34,.17),(-.12,.50,.12),(.46,-.10,.11)):
        k=np.hypot(X-cx-dx*r,Y-cy-dy*r)<=max(.55,q*r);i.poe(k,z+r+.3,mat,.40,luz=True)
    return p
def coroa(i,cx,cy,l,h=3.2,ang=0,z=8):
    """Coroa de três pontas, inclinada com a arma"""
    s,t=np.cos(ang),np.sin(ang);g=lambda x,y:(cx+x*s-y*t,cy+x*t+y*s)
    m,d=poli([g(*q) for q in ((-l,0),(-l-.5,-h),(-l*.45,-h*.42),(0,-h*1.25),(l*.45,-h*.42),(l+.5,-h),(l,0))]);p=i.poe(m,z+chanfro(d,1,1),'ouro',.02,brilho=.9)
    mm,zz=bola(*g(0,-h*1.2),.75);i.poe(mm,zz+z+1,'rubi',.15,brilho=1)
def espada_gosma():
    a=partes('espada-da-vigilia',(lambda x,y:x-y<=7,todos(('gosma',1.0,-6))),(TUDO,{'laranja':'couro','cinza':('ouro',.95,0),'roxo':('ouro',.95,0),'vermelho':'couro'}))
    return I(gruda(a,lambda i:pingos(i,[(9,24.4,2.4,1.05),(14.4,19.2,4.4,1.2),(18.8,14.8,1.8,1)],z=2)))
def machado_gosma():
    a=partes('machado-de-freixo',(lambda x,y:(x<=13)&(y>=3),todos(('gosma',1.12,8))),(lambda x,y:(y<=9)&(x>=13),todos(('ouro',1.05,0))),(TUDO,{'laranja':'couro','vermelho':'couro','cinza':('ouro',1.05,0),'roxo':'couro'}))
    return I(gruda(a,lambda i:pingos(i,[(9.4,21,4.6,1.15)],z=2)))
def duplo_gosma():
    a=partes('gemeas-de-cinza',(TUDO,{'cinza':('ouro',.95,0),'roxo':'ouro','vermelho':('gosma',1.25,18),'laranja':'ouro'}))
    b=partes('gemeas-de-cinza',(TUDO,{'vermelho':'couro','cinza':('ouro',.95,0),'roxo':'ouro','laranja':'ouro'}));y,x=np.mgrid[:32,:32];k=(y>=14)&(x<=15);a[k]=b[k]
    return I(gruda(a,lambda i:pingos(i,[(9.4,9.6,5.4,1.2),(23.2,18,6.2,1.25)],z=2)))
def arco_gosma():
    i=Peca();P=corpo_arco(i,2.2,'gosma','ouro','limo')
    for k in (1,-2):mm,zz=bola(*P[k],1.5);i.poe(mm,zz+4,'ouro',brilho=.8)
    for k in (8,14):mm,zz=bola(*P[k],2.3);i.poe(mm,zz*.8+3.2,'ouro',brilho=.6)
    pingos(i,[(P[5][0]+.4,P[5][1],2.2,.9),(P[17][0],P[17][1]+1,4.2,1.1),(P[20][0]+.6,P[20][1]+1,2.4,.9)],z=2.5);nucleo(i,*P[11],2.9,6);return i.imagem()
def cajado_gosma():
    i=Peca();cabo_arma(i,(4.4,28.6),(17.6,15.4),'madeira','ouro',1.45,(4,12,15),1.7);mm,zz=bola(21.6,11.6,6.3);d=np.hypot(X-20,Y-10)/6.3;i.poe(mm,zz*.62+3,'gosma',-.10-.08*(d>.95),brilho=.45)
    for x,y,r in ((23.6,14,.9),(24.6,9.6,.7),(19.4,14.6,.6)):i.poe(np.hypot(X-x,Y-y)<=r,11,'gosma',.42,luz=True)
    pingos(i,[(24.6,16.4,4.6,1.2)],z=4)
    mm,zz=bola(17.2,15.8,2.7);i.poe(mm,zz+5,'ouro',.04,brilho=.8);coroa(i,24.4,6.6,4.1,4.4,.5,12);return i.imagem()
def maca_gosma():
    i=Peca();cabo_arma(i,(4.6,28.2),(17.6,15),'couro','ouro',1.4,(3,5,15.6),2,True);nucleo(i,21.4,10.8,6,2)
    for a in (0,55,110,180,235,290):
        r=np.deg2rad(a-20);cx,cy=21.4+np.cos(r)*5,10.8+np.sin(r)*5;m,d=poli([(cx+np.cos(r+1.57)*1.7,cy+np.sin(r+1.57)*1.7),(cx+np.cos(r)*4.6,cy+np.sin(r)*4.6),(cx-np.cos(r+1.57)*1.7,cy-np.sin(r+1.57)*1.7)]);i.poe(m,5+chanfro(d,1,1),'ouro',.02,brilho=.8)
    mm,zz,uu,ww=cano((17,9),(25,14.6),1.1);i.poe(mm,zz+8,'ouro',.02,brilho=.6);pingos(i,[(23.6,16.2,3.8,1.1)],z=5);return i.imagem()
def bastao_gosma():
    i=Peca();a,b=(5.4,26.8),(24.6,7.6);m,z,u,w=cano(a,b,1.6);i.poe(m,z,'madeira',.05*np.sin(u*1.6+np.sin(w*2)),brilho=.3);k=(u>9.6)&(u<17.6)&(np.abs(w)<2.1);i.poe(k,np.sqrt(np.maximum(0,2.1**2-w*w))+.5,'limo',-.3*(((u+w)%2)<.6))
    for v in (5.4,8.8,18.4,22):k=(np.abs(u-v)<.8)&(np.abs(w)<=2.4);i.poe(k,np.sqrt(np.maximum(0,2.4**2-w*w))+.8,'ouro',brilho=.6)
    m,z,u,w=cano((3.2,29),(6.4,25.8),1.9,2.5);i.poe(m,z+.6,'ouro',.02,brilho=.7)
    mm,zz=bola(25.2,7,4.1);i.poe(mm,zz*.7+3,'gosma',-.04,brilho=.6);garra(i,[(22.4,9.8),(21.4,6.4),(23.4,3.2)],'ouro',8,1.05);garra(i,[(22.6,10),(26,10.8),(29,8.4)],'ouro',8,1.05);pingos(i,[(27,10.6,4,1.05)],z=4);return i.imagem()
# --- 20: o Colosso Partido e a Cidade de Pedra ------------------------------------------------------------------------------------------
def pedra(id,racha,musgos,lascas=(),liso=None,saiote=None):
    a=base(id,{'cinza':('marmore',.95,0),'laranja':('rocha',.8,0),'amarelo':('rocha',.8,0),'vermelho':'rocha'})
    if liso:a=limpa(a,id,*liso,'marmore')
    if saiote:
        x0,y0,x1,y1=saiote;b=base(id,todos(('rocha',.72,-8)));a[y0:y1,x0:x1]=b[y0:y1,x0:x1]
    a=A(paleta(I(a),9))                       # poucas cinzas na pedra: sobra lugar para a luz e o musgo
    if lascas:a=lasca(a,lascas)
    for r in racha:a=rachadura(a,r)
    return I(contorna(musgo(a,musgos)))
def coluna(a,x,y0,y1,larg=3,base=True):
    """A marca da Cidade de Pedra: coluna canelada de mármore, com capitel e pé mais largos e sombra do lado direito."""
    for y in range(y0,y1+1):
        cap=base and (y in(y0,y0+1) or y==y1);w=larg+2 if cap else larg;e=x-(1 if cap else 0)
        for k in range(w):
            u=e+k
            if 0<=u<32 and a[y,u,3]:a[y,u]=E(amostra('marfim',(236 if y==y0 else 196)-26*(k==w-1) if cap else (222,132,184,96,150)[k] if larg>3 else (222,140,176)[k]))
        if e+w<32 and a[y,e+w,3] and L(a[y,e+w].astype(float))>40:a[y,e+w]=E(a[y,e+w,:3]*.58)
    return a
def cidade(id,mapa,antes=None,talho=True,depois=None):
    """Pedra rosada da cidade escavada, com barra de mármore entalhada."""
    a=base(id,mapa)
    if antes:a=antes(a)
    a=entalhado(a,marmoreo) if talho else a;return I(contorna(depois(a) if depois else a))
def manto_cidade(a):
    """Fachada escavada no peito: duas colunas e o arco escuro da porta entre elas."""
    ros=lambda l:E(amostra('rosada',l))
    for y in range(11,31):
        for x in range(12,24):
            if a[y,x,3] and L(a[y,x].astype(float))>34:a[y,x]=ros(118-6*((x+y)%4==0)-22*(x>20))
    a=coluna(coluna(a,12,12,29),20,12,29)
    for x in range(12,24):
        for y,l in ((10,232),(11,170)):
            if a[y,x,3]:a[y,x]=E(amostra('marfim',l-8*(x%3==0)))
    for y in range(16,30):
        for x in range(16,19):
            if y>16 or x==17:a[y,x]=PRETO if y>18 or x==17 else E(amostra('rosada',40))
    return a
ROSA=('rosada',1.45,6);MARES={'azul':ROSA,'roxo':ROSA,**{k:('marfim',1.1,24) for k in('ciano','verde','amarelo','cinza')},'laranja':('bronze_velho',1.2,6)}
# --- 30: as jóias de Astério ------------------------------------------------------------------------------------------------------------
def anel_asterio(cor,metal,estrela=False):
    a=A(remodela(original('anel-da-fagulha'),{'amarelo':metal,'laranja':metal,'vermelho':cor}));a[:7,19:]=0
    if not estrela:return I(poe(contorna(a),peca(lambda i:chifres(i,'osso','ouro',[[(8.4,9.6),(4,8.6),(2.4,5.2),(4,1.8)],[(20.4,8.4),(24.8,7.6),(27,4.4),(25.8,1.2)]],1.55))))
    def f(i):
        """Engaste em estrela de oito pontas, com a pedra no meio."""
        cx,cy=12.4,9.4
        for R0,g,z,q in ((6.6,2.5,4,np.pi/4),(9.4,2.7,5.4,0)):
            for n in range(4):
                t=np.pi/2*n+q;u,v=np.cos(t),np.sin(t);m,d=poli([(cx-v*g,cy+u*g),(cx+u*R0,cy+v*R0),(cx+v*g,cy-u*g)]);lado=((X-cx)*-v+(Y-cy)*u)*(1 if n in(0,1) else -1);i.poe(m,z,'ouro',.22-.40*(lado>0)-.12*(q>0),brilho=.1)
        mm,zz=bola(cx,cy,2.7);i.poe(mm,zz*.8+7,'azul',.10,brilho=.9)
    a[:12,2:19]=0;a[12:16,8:15]=0;return I(contorna(poe(a,peca(f))))
def colar_labirinto():
    i=Peca()
    for s in (-1,1):caminho(i,[(16+s*1.4,13.4),(16+s*6,9.6),(16+s*9.4,4.6),(16+s*8.6,1.8)],.78,.78,'rubro',0,.05)
    mm,zz=bola(16,21,8.8);i.poe(mm,zz*.2+2,'bronze_velho',-.16,brilho=.3);mm,zz=anel(16,21,8.2,1.05);i.poe(mm,zz+3.8,'ouro',.02,brilho=.8)
    for r,p0,p1 in ((5.3,-60,240),):caminho(i,arco_pts(16,21,r,p0,p1,16),.7,.7,'ouro',4.2,.10,.6)
    for a,b in (((16,12.9),(16,15.6)),((10.8,23.4),(8.4,24.6))):mm,zz,uu,ww=cano(a,b,.65);i.poe(mm,zz+4.2,'ouro',.06)
    mm,zz=bola(16,21,2.3);i.poe(mm,zz+4.6,'rubi',.12,brilho=1.1);mm,zz=bola(16,12.4,1.8);i.poe(mm,zz+4.8,'ouro',brilho=.8);return i.imagem()
# --- 40: o Leviatã Pálido e o Mar sem Fundo ---------------------------------------------------------------------------------------------
PALIDO=todos(('palido',1.12,6))
def nadadeira(a,x0,y0,espelha=False,vira=False):
    """Nadadeira de osso pálido: a asa dos Passos Alados, que virada para baixo lê como barbatana."""
    r=recorte('asa',PALIDO,espelha);return encaixa(a,r[::-1] if vira else r,x0,y0)
def risca(a,pts,rampa='palido',luz=214):
    """Osso ponto a ponto, com a sombra logo abaixo."""
    for x,y in pts:
        if a[y,x,3]:a[y,x]=E(amostra(rampa,luz))
        if y<31 and a[y+1,x,3] and (x,y+1) not in pts and L(a[y+1,x].astype(float))>40:a[y+1,x]=E(a[y+1,x,:3]*.6)
    return a
def leviata(id,regras,ajuste,escama=(148,108,70)):
    """Couro de leviatã com escama miúda; o osso claro, a nadadeira e a garra são desenho do set. As bases são de peças diferentes do jogo."""
    a=porcor(id,*regras);osso=mascara(id,regras[0][0]) if len(regras)>1 else (lambda x,y:False);a=escamas(a,lambda x,y,o:not osso(x,y),'pele_mar',escama)
    return I(soltos(contorna(ajuste(contorna(fecha(a))))))
COURO=lambda g,s=14:(lambda r,g_,b,x,y:True,todos(('pele_mar',g,s)));LAVA=lambda r,g,b,x,y:(r>g+34)&(r>b+40)&(g>52)
def nuca_limpa(a):
    for y in range(8,28):
        for x in range(16,30):
            if a[y,x,3] and L(a[y,x].astype(float))>118:a[y,x]=E(amostra('pele_mar',84+(x+y)%2*18))
    a[17:19,4:10]=PRETO;return a
def sola(a):
    """Os vincos quase pretos da Caldeira viram sombra de couro, sem deixar furo; a sola encosta no pé e sobra só o contorno de fora."""
    for x in range(2,9):
        if a[25,x,3]:a[25,x]=E(amostra('pele_mar',84))
    fora=viz(a[...,3]==0,True);o=a.copy()
    for y in range(1,31):
        for x in range(1,31):
            if o[y,x,3] and not fora[y,x] and L(o[y,x].astype(float))<34:a[y,x]=E(amostra('pele_mar',44 if (x+y)%3 else 54))
    for y0,y1 in ((4,10),(21,24)):
        k=a[y0:y1,16:19];k[k[...,3]>0]=PRETO                      # o vão entre as duas botas
    return a
def lev_elmo(a):
    a=nadadeira(nuca_limpa(a),19,9,False,True)
    a=risca(a,[(5,21),(7,21),(9,21),(11,21),(6,24),(8,24),(10,24)]);a=A(paleta(I(contorna(a)),12))
    for x,l in ((6,150),(7,200),(8,110)):a[17,x]=E(amostra('ouro',l))                                                               # o olho aceso na fresta
    return a
def lev_peito(a):
    a[:8,19:24]=0;a[:6,:11]=np.where(a[:6,:11,3:]>0,0,a[:6,:11]);a=nadadeira(nadadeira(contorna(a),20,5,False,True),1,5,True,True)      # sem os chifres do Oni
    for x,y in ((7,6),(4,9)):a[y,x]=PRETO if viz(a[...,3]==0,True)[y,x] else a[y,x]
    return a
def lev_maos(a):
    return risca(a,[(4,25),(7,27),(10,28),(17,24),(4,26),(7,28),(17,25)]+[(17+k,5+k) for k in range(5)]+[(20+k,3+k) for k in range(5)])
def lev_botas(a):
    a=sola(a);return risca(a,[(x,y) for y in (12,15,18) for x in (9,10,11,12,21,22,23,24)]+[(3,25),(5,25),(19,27),(21,27)])
def fundo(id,luzes,emblema=None,mais=None):
    m={'roxo':('abismo',1.15,6),'azul':('abismo',1.15,6),'ciano':'turquesa','verde':'turquesa','amarelo':'pele_mar','laranja':'pele_mar','cinza':('pele_mar',1.1,6)};a=base(id,m)
    if emblema:a=apaga(a,*emblema,id,m,'abismo')
    a=pontos(a,luzes)
    return I(poe(a,peca(mais)) if mais else a)
def isca_final(a,pts,cores=11):
    im=A(paleta(I(a),cores))
    for q in pts:im=isca(im,*q)
    return I(im)
def capuz_fundo():
    """No escuro do capuz pende a luz do peixe do fundo."""
    a=base('capuz-do-bosque',{'verde':('abismo',.95,-2),'amarelo':('abismo',.75,6),'laranja':'abismo','cinza':'abismo'});a=beira(a,(12,8,27,24),'turquesa',1.0,30);a[(a[...,3]>0)&(L(a.astype(float))<30)]=PRETO
    return isca_final(pontos(a,[(9,8),(14,5),(7,22),(9,15)]),[(20,9,3)],14)
def luvas_fundo():
    a=porcor('luvas-do-oni',(lambda r,g,b,x,y:(r>g+30)&(g>b+16),todos(('pele_mar',1.05,8))),(lambda r,g,b,x,y:r>g+34,todos(('abismo',1.5,16))),(lambda r,g,b,x,y:True,todos(('abismo',1.45,12))));return isca_final(tinge(a,'abismo'),[(13,12,1)])
def botas_fundo():
    a=porcor('botas-do-oni',(lambda r,g,b,x,y:(r>g+24)&(g>b+16),todos(('pele_mar',1.15,8))),(lambda r,g,b,x,y:r>g+30,todos(('abismo',1.6,14))),(lambda r,g,b,x,y:True,todos(('abismo',1.3,8))));return isca_final(tinge(a,'abismo'),[(10,9,3),(22,9,3)])
# --- 50: o Grifo Real --------------------------------------------------------------------------------------------------------------------
CEU={'cinza':('ceu',1.0,0),'laranja':'ouro','amarelo':'ouro','vermelho':'ouro'}
PANO={'roxo':('ceu',1.75,46),'azul':('ceu',1.75,46),**{k:'ouro' for k in('ciano','verde','amarelo','laranja','cinza')}}
AZUL=('ceu',1.6,30);CREME={**todos(('creme',1.1,12))};DOURADA={**todos(('ouro',1.0,14))}
def elmo_guarda():
    m=dentro(RECORTES['asa-grande'][1]);a=partes('elmo-da-garca',(lambda x,y:m,DOURADA),(TUDO,{'cinza':('ceu',1.0,-4),'roxo':('ceu',1.0,-4),'laranja':'ouro','amarelo':'ouro','vermelho':'ouro','azul':'ceu'}));return I(a)
def peitoral_guarda():
    """As escamas do Peitoral de Jade viram penas de aço; asas nos ombros."""
    a=porcor('peitoral-de-jade',(lambda r,g,b,x,y:r>g+14,todos(('ouro',1.2,4))),(lambda r,g,b,x,y:True,todos(('ceu',1.3,2))))
    encaixa(a,recorte('asa',DOURADA),20,1);encaixa(a,recorte('asa',DOURADA,True),1,1);return I(contorna(a))
def manoplas_guarda():
    a=partes('garras-de-latao',(lambda x,y:x-y>=6,todos(('ceu',1.02,4))),(TUDO,todos(('ouro',1.0,6))));k=(a[...,3]>0)&(a[...,0]>a[...,2])&(np.mgrid[:32,:32][1]-np.mgrid[:32,:32][0]>=6);a[k]=E(amostra('ceu',62));a[14:16,20:22]=PRETO;return I(contorna(encaixa(a,recorte('asa',DOURADA),20,0)))
def chapeu_pena():
    a=base('chapeu-das-mares',{'azul':('ceu',1.55,8),'roxo':('ceu',1.55,8),'ciano':('ouro',1.0,0),'verde':('ouro',1.0,0),'amarelo':'ouro','laranja':'ouro','cinza':'ouro'});return I(contorna(encaixa(a,recorte('pena',{**todos(('creme',1.05,10))}),18,2)))
def manto_pena():
    """A capa do colete do bosque vira um manto de penas claras."""
    capa=lambda r,g,b,x,y:(g>=r-2)&(b<g-14);a=porcor('colete-do-bosque',(lambda r,g,b,x,y:(x>=19)&(x<=23)&(((y>=7)&(y<=12))|((y>=20)&(y<=24))),todos(('ouro',1.0,6))),(capa,todos(('creme',1.5,24))),(lambda r,g,b,x,y:True,todos(('ceu',1.35,6))))
    return I(plumagem(a,mascara('colete-do-bosque',capa),'creme'))
def calcas_pena():
    saia=lambda r,g,b,x,y:(r>g+34)&(r>b+26)&(y<=15)&((x<=12)|(x>=20));a=porcor('haidate-do-oni',(lambda r,g,b,x,y:(r>g+30)&(g>b+24),todos(('ouro',1.15,4))),(saia,todos(('creme',1.5,30))),(lambda r,g,b,x,y:True,todos(('ceu',1.75,14))))
    for y in range(21,25):
        for x in (*range(8,11),*range(22,25)):
            if a[y,x,3] and L(a[y,x].astype(float))<40:a[y,x]=E(amostra('ceu',88-10*(x%2)-6*(y-21)))
    return I(plumagem(a,mascara('haidate-do-oni',lambda r,g,b,x,y:saia(r,g,b,x,y)&~((r>g+30)&(g>b+24))),'creme'))
def luvas_pena():
    a=partes('luva-de-couro',(lambda x,y:(y>=20)&(y<=23)&(x>=10)&(x<=15),todos(('ouro',1.2,14))),(lambda x,y:y>=23,todos(('creme',1.5,20))),(TUDO,todos(('ceu',1.5,12))));a[13,15]=a[13,14];return I(plumagem(a,lambda x,y:y>=24,'creme'))
def botas_pena():
    a=partes('botas-de-trilha',(lambda x,y:(x>=22)&(x<=25)&(y>=18)&(y<=22),todos(('ouro',1.2,10))),(lambda x,y:y<=8,todos(('creme',1.5,20))),(TUDO,todos(('ceu',1.5,12))));return I(plumagem(a,lambda x,y:y<=8,'creme'))
def grifo(id,mapa):return I(tinge(base(id,mapa),'ceu',50))
JUR,LUA,GEA='-do-juramento','-da-lua-velada','-da-geada'
ITENS={
 'lamina-do-rei-gosma':espada_gosma,'machado-do-rei-gosma':machado_gosma,'gemeo-do-rei-gosma':duplo_gosma,'arco-do-rei-gosma':arco_gosma,'cajado-do-rei-gosma':cajado_gosma,'maca-do-rei-gosma':maca_gosma,'bastao-do-rei-gosma':bastao_gosma,
 'elmo-do-colosso-partido':lambda:pedra('elmo'+JUR,[[(12,5),(13,7),(11,9),(12,12),(10,14)],[(13,8),(16,9)]],[(8,6,5),(6,17,[3,4,2,1])],[(x,y) for y in range(4) for x in range(17,24)]+[(5,14),(5,15)]),
 'peitoral-do-colosso-partido':lambda:pedra('couraca'+JUR,[[(17,6),(19,9),(17,12),(20,15),(18,18)],[(19,9),(22,10)]],[(4,3,6),(8,20,5)],[(27,16),(27,17)],(20,12,4.6),(16,21,24,32)),
 'grevas-do-colosso-partido':lambda:pedra('grevas'+JUR,[[(10,8),(9,11),(11,13)],[(21,17),(20,19),(22,21)]],[(8,15,[4,5,3,1]),(21,22,[2,4,3])]),
 'manoplas-do-colosso-partido':lambda:pedra('manoplas'+JUR,[[(21,5),(18,7),(19,10),(16,13)]],[(16,2,7),(22,11,4)],(),(18,9.4,4.4)),
 'sabatons-do-colosso-partido':lambda:pedra('sabatons'+JUR,[[(9,9),(9,11),(10,14)],[(23,10),(24,14),(22,16)]],[(6,20,5),(20,21,5)]),
 'capuz-da-cidade-de-pedra':lambda:cidade('capuz-carmesim',{'vermelho':('rosada',1.75,4)},lambda a:beira(a,(5,11,17,26),'marfim',1.0,80)),
 'manto-da-cidade-de-pedra':lambda:cidade('tunica-das-mares',MARES,None,True,manto_cidade),
 'calcas-da-cidade-de-pedra':lambda:cidade('calcas-das-mares',MARES,None,True,lambda a:coluna(coluna(a,8,9,24),22,9,24)),
 'luvas-da-cidade-de-pedra':lambda:cidade('luvas-do-bosque',{},lambda a:partes('luvas-do-bosque',(lambda x,y:x-y>=12,todos(('marfim',1.5,34))),(lambda x,y:(x-y>=5)&(y<=15),{'cinza':('bronze_velho',1.1,10),'vermelho':ROSA,'laranja':ROSA}),(TUDO,todos(('rocha',1.35,14)))),False),
 'botas-da-cidade-de-pedra':lambda:cidade('botas-das-mares',{**MARES,'laranja':('marfim',1.1,24)},lambda a:(a.__setitem__((13,7),PRETO),a)[1],True,lambda a:coluna(coluna(a,9,11,17),21,11,17)),
 'anel-dos-chifres-de-asterio':lambda:anel_asterio('rubi','bronze_velho'),'anel-da-estrela-de-asterio':lambda:anel_asterio('gelo','prata_lua',True),'colar-do-fio-do-labirinto':colar_labirinto,
 'elmo-do-leviata-palido':lambda:leviata('elmo-da-caldeira',[(LAVA,todos(('pele_mar',1.1,40))),COURO(1.35)],lev_elmo,(128,94,62)),
 'peitoral-do-leviata-palido':lambda:leviata('armadura-do-oni',[(lambda r,g,b,x,y:(r>g+24)&(g>b+20)&(r>120),todos(('palido',1.35,40))),COURO(1.7,18)],lev_peito),
 'grevas-do-leviata-palido':lambda:leviata('grevas-da-geada',[(lambda r,g,b,x,y:(g>r+60),todos(('palido',1.25,20))),COURO(1.2,10)],lambda a:a),
 'luvas-do-leviata-palido':lambda:leviata('manoplas-da-caldeira',[(LAVA,todos(('pele_mar',1.1,40))),COURO(1.75)],lev_maos),
 'botas-do-leviata-palido':lambda:leviata('botas-da-caldeira',[(LAVA,todos(('pele_mar',1.0,20))),COURO(1.75)],lev_botas),
 'capuz-do-mar-sem-fundo':capuz_fundo,'manto-do-mar-sem-fundo':lambda:isca_final(A(fundo('manto'+LUA,[(9,23),(23,22)])),[(16,12,4)]),
 'calcas-do-mar-sem-fundo':lambda:isca_final(A(fundo('calcas'+LUA,[(9,18),(24,20)],(15,14,4))),[(16,6,5)]),'luvas-do-mar-sem-fundo':luvas_fundo,'botas-do-mar-sem-fundo':botas_fundo,
 'elmo-da-guarda-do-grifo':elmo_guarda,'peitoral-da-guarda-do-grifo':peitoral_guarda,
 'grevas-da-guarda-do-grifo':lambda:grifo('grevas-rubras',{'cinza':('ceu',1.05,0),'roxo':('ceu',1.05,0),'vermelho':('ouro',1.5,10),'laranja':'ouro','amarelo':'ouro'}),
 'manoplas-da-guarda-do-grifo':manoplas_guarda,
 'botas-da-guarda-do-grifo':lambda:grifo('passos-alados',{'azul':('ceu',1.45,18),'roxo':('ceu',1.45,18),'cinza':('ouro',1.1,0),'laranja':'ouro','amarelo':'ouro','ciano':'ouro'}),
 'chapeu-da-pena-do-grifo':chapeu_pena,'manto-da-pena-do-grifo':manto_pena,'calcas-da-pena-do-grifo':calcas_pena,'luvas-da-pena-do-grifo':luvas_pena,'botas-da-pena-do-grifo':botas_pena}
if __name__=='__main__':
    im={k:paleta(f()) for k,f in ITENS.items()};ids=list(im);T=Image.new('RGBA',(32*len(ids),32))
    for n,k in enumerate(ids):T.paste(im[k],(32*n,0))
    T.save(os.path.join(AQUI,'premios.png'));json.dump(ids,open(os.path.join(AQUI,'premios-arte.json'),'w'));print(len(ids),'ícones')
    if '--cola' in sys.argv:
        import colar;colar.main(os.path.join(AQUI,'premios.png'),LINHA,ids)
    elif len(sys.argv)>1:
        c=10;z=5;l=(len(ids)+c-1)//c;P=Image.new('RGBA',(c*(32*z+6),l*(32*z+40)),(47,43,52,255))
        for n,k in enumerate(ids):x,y=(n%c)*(32*z+6)+3,(n//c)*(32*z+40)+2;P.alpha_composite(im[k].resize((32*z,32*z),0),(x,y));P.alpha_composite(im[k],(x+4,y+32*z+2))
        P.convert('RGB').save(sys.argv[1])
