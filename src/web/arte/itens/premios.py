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
 'terracota':'2e1410 5e2a1c 96482c c4704a e4a07a f8d4b4','bronze_velho':'1c100a 44240e 7c4a1c b07a30 dcae58 f8e4a8','creme':'3a2a22 6e5644 a88c6c d2b894 eedcbc fff6e0','pele_mar':'08202a 124250 226e7c 4ca4a8 92d4cc dcf6ec',
 'palido':'3a3a4c 646478 9698a8 c4c8d0 e6eaea ffffff','abismo':'060a1c 0e1838 1a2c5c 2c4a88 5478b8 9cbce4','ceu':'182a52 2c4e8a 4a7ec0 82b4e6 bcdcf8 f2fbff','pena':'4a2c10 8a5a20 c89440 ecc878 fbe8b8 fffaea'}
RAMPAS.update({k:[cor_hx(c) for c in v.split()] for k,v in NOVAS.items()})
for k in ('gosma','limo','bronze_velho','ceu'):entalhe.R[k]=entalhe.hx(NOVAS[k])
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
def musgo(a,pts,rampa='limo'):
    """Tufo de musgo que nasce no alto da pedra e desce em franja: cada um é (x, y, largura)."""
    for x,y,w in pts:
        for dx in range(w):
            h=(1,3,2,4,2,3,1)[(dx+x)%7] if 0<dx<w-1 else 1
            for dy in range(h):
                if 0<=y+dy<32 and 0<=x+dx<32 and a[y+dy,x+dx,3] and L(a[y+dy,x+dx].astype(float))>34:a[y+dy,x+dx]=E(amostra(rampa,190 if dy==0 and dx%3 else 128 if dy<h-1 else 78))
    return contorna(a)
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
def barbatana(i,pts,mat,raio,z=5):
    """Leque de barbatana: raios claros com a pele entre eles. pts: base e as pontas, em ordem."""
    b,*ps=pts;m,d=poli([b,*ps]);u=np.arctan2(Y-b[1],X-b[0]);t=.0
    i.poe(m,z+chanfro(d,1,.5),mat,.02,brilho=.4)
    for q in ps:mm,zz,uu,ww=cano(b,q,.75,.45);i.poe(mm,zz+z+.6,raio,.06,brilho=.4)
def pontos(a,pts,rampa='turquesa'):
    """Pontos de luz: miolo claro e um halo de 1 px na mesma cor, mais escuro."""
    for x,y in pts:
        if not a[y,x,3]:continue
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            if a[y+dy,x+dx,3] and L(a[y+dy,x+dx].astype(float))>34:a[y+dy,x+dx]=E(amostra(rampa,92))
        a[y,x]=E(amostra(rampa,232))
    return a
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
    return I(gruda(a,lambda i:pingos(i,[(5.4,17,5.4,1.25),(10,20.4,5,1.15)],z=2)))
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
    i=Peca();cabo_arma(i,(4.4,28.6),(18.4,14.6),'madeira','ouro',1.45,(4,12,14),1.7);nucleo(i,21.8,11.4,6.2,2)
    pingos(i,[(24.8,16.4,4.4,1.2),(20.4,17,2.2,.9)],z=5)
    for pts in (((17.6,15.4),(14.4,11),(15.8,6.6)),((17.2,14.6),(21.6,18),(27.2,15.4))):garra(i,pts,'ouro',9,1.3)
    coroa(i,23.6,6,3.3,3.4,.42,10);return i.imagem()
def maca_gosma():
    i=Peca();cabo_arma(i,(4.6,28.2),(17.6,15),'couro','ouro',1.4,(3,5,15.6),2,True);nucleo(i,21.4,10.8,6,2)
    for a in (0,55,110,180,235,290):
        r=np.deg2rad(a-20);cx,cy=21.4+np.cos(r)*5,10.8+np.sin(r)*5;m,d=poli([(cx+np.cos(r+1.57)*1.7,cy+np.sin(r+1.57)*1.7),(cx+np.cos(r)*4.6,cy+np.sin(r)*4.6),(cx-np.cos(r+1.57)*1.7,cy-np.sin(r+1.57)*1.7)]);i.poe(m,5+chanfro(d,1,1),'ouro',.02,brilho=.8)
    mm,zz,uu,ww=cano((17,9),(25,14.6),1.1);i.poe(mm,zz+8,'ouro',.02,brilho=.6);pingos(i,[(23.6,16.2,3.8,1.1)],z=5);return i.imagem()
def bastao_gosma():
    i=Peca();a,b=(6.6,25.6),(25.4,6.8);m,z,u,w=cano(a,b,1.6);i.poe(m,z,'madeira',.05*np.sin(u*1.6+np.sin(w*2)),brilho=.3);k=(u>9)&(u<17.6)&(np.abs(w)<2.1);i.poe(k,np.sqrt(np.maximum(0,2.1**2-w*w))+.5,'limo',-.3*(((u+w)%2)<.6))
    for v in (4.4,8.4,18.2,22.2):k=(np.abs(u-v)<.8)&(np.abs(w)<=2.4);i.poe(k,np.sqrt(np.maximum(0,2.4**2-w*w))+.8,'ouro',brilho=.6)
    for (x,y),h in ((a,2.2),(b,4.6)):nucleo(i,x+(.8 if x>15 else -.8),y-(.8 if x>15 else -.8),3.5,3);pingos(i,[(x+(2.4 if x>15 else .8),y+2,h,1.05)],z=4)
    return i.imagem()
# --- 20: o Colosso Partido e a Cidade de Pedra ------------------------------------------------------------------------------------------
def pedra(id,racha,musgos,lascas=()):
    a=base(id,{'cinza':('marmore',.95,0),'laranja':('rocha',.8,0),'amarelo':('rocha',.8,0),'vermelho':'rocha'});a=A(paleta(I(a),9))                       # poucas cinzas na pedra: sobra lugar para a luz e o musgo
    if lascas:a=lasca(a,lascas)
    for r in racha:a=rachadura(a,r)
    return I(musgo(a,musgos))
COLUNA=['mmmmm',' msk ',' msk ',' msk ','mmmsk'];PEDRA={'m':('marmore',214),'s':('marmore',128),'k':('marmore',74)}
def barro(id,emblema=None,coluna=None,musgos=(),mais=lambda a:a):
    m={'roxo':('terracota',1.5,-8),'azul':('terracota',1.5,-8),**{k:'marmore' for k in('ciano','verde','amarelo','laranja','cinza')}};a=base(id,m)
    if emblema:a=apaga(a,*emblema,id,m,'terracota')
    a=A(paleta(I(a),13))
    if coluna:a=pinta(a,COLUNA,*coluna,PEDRA)
    return I(musgo(mais(a),musgos))
# --- 30: as jóias de Astério ------------------------------------------------------------------------------------------------------------
def anel_asterio(cor,metal):
    a=A(remodela(original('anel-da-fagulha'),{'amarelo':metal,'laranja':metal,'vermelho':cor}));a[:7,19:]=0
    return I(poe(contorna(a),peca(lambda i:chifres(i,'osso','ouro',[[(8.4,9.6),(4,8.6),(2.4,5.2),(4,1.8)],[(20.4,8.4),(24.8,7.6),(27,4.4),(25.8,1.2)]],1.55))))
def colar_labirinto():
    i=Peca()
    for s in (-1,1):caminho(i,[(16+s*1.4,13.4),(16+s*6,9.6),(16+s*9.4,4.6),(16+s*8.6,1.8)],.78,.78,'rubro',0,.05)
    mm,zz=bola(16,21,8.8);i.poe(mm,zz*.2+2,'bronze_velho',-.16,brilho=.3);mm,zz=anel(16,21,8.2,1.05);i.poe(mm,zz+3.8,'ouro',.02,brilho=.8)
    for r,p0,p1 in ((5.3,-60,240),):caminho(i,arco_pts(16,21,r,p0,p1,16),.7,.7,'ouro',4.2,.10,.6)
    for a,b in (((16,12.9),(16,15.6)),((10.8,23.4),(8.4,24.6))):mm,zz,uu,ww=cano(a,b,.65);i.poe(mm,zz+4.2,'ouro',.06)
    mm,zz=bola(16,21,2.3);i.poe(mm,zz+4.6,'rubi',.12,brilho=1.1);mm,zz=bola(16,12.4,1.8);i.poe(mm,zz+4.8,'ouro',brilho=.8);return i.imagem()
# --- 40: o Leviatã Pálido e o Mar sem Fundo ---------------------------------------------------------------------------------------------
def leviata(id,*fs):
    a=base(id,{'azul':('pele_mar',1.05,0),'ciano':('palido',1.25,20),'cinza':('pele_mar',1.2,20),'roxo':'pele_mar','verde':('palido',1.25,20)})
    for f in fs:a=poe(a,peca(f))
    return I(a)
def fundo(id,luzes,emblema=None,mais=None):
    m={'roxo':('abismo',1.15,6),'azul':('abismo',1.15,6),'ciano':'turquesa','verde':'turquesa','amarelo':'pele_mar','laranja':'pele_mar','cinza':'palido'};a=base(id,m)
    if emblema:a=apaga(a,*emblema,id,m,'abismo')
    a=pontos(a,luzes)
    return I(poe(a,peca(mais)) if mais else a)
def isca(i):
    """A luz que o peixe do fundo carrega na testa."""
    caminho(i,[(13,5),(15,2),(20,1.4),(24,3.4),(25,6.6)],.62,.62,'aco',4);mm,zz=bola(25,8.6,2.5);i.poe(mm,zz+4,'celeste',.25,brilho=.9,luz=True)
# --- 50: o Grifo Real --------------------------------------------------------------------------------------------------------------------
CEU={'cinza':('ceu',1.0,0),'laranja':'ouro','amarelo':'ouro','vermelho':'ouro'}
PANO={'roxo':('ceu',1.75,46),'azul':('ceu',1.75,46),**{k:'ouro' for k in('ciano','verde','amarelo','laranja','cinza')}}
def grifo(id,mapa,penas=(),gemas=(),emblema=None):
    """penas: (base, ponta, largura, cor)"""
    a=base(id,mapa) if mapa else id
    if emblema:a=apaga(a,*emblema,id,mapa,'ceu')
    def f(i):
        for k,(p,q,l,c) in enumerate(penas):pena(i,p,q,l,c,3+k*.25)
        for x,y,r,c in gemas:gema(i,x,y,r,'ouro',c,8)
    return I(poe(a,peca(f)))
JUR,LUA,GEA='-do-juramento','-da-lua-velada','-da-geada'
ITENS={
 'lamina-do-rei-gosma':espada_gosma,'machado-do-rei-gosma':machado_gosma,'gemeo-do-rei-gosma':duplo_gosma,'arco-do-rei-gosma':arco_gosma,'cajado-do-rei-gosma':cajado_gosma,'maca-do-rei-gosma':maca_gosma,'bastao-do-rei-gosma':bastao_gosma,
 'elmo-do-colosso-partido':lambda:pedra('elmo'+JUR,[[(12,4),(13,7),(11,9),(12,12),(10,14)],[(13,8),(16,9)]],[(6,17,4),(14,24,4),(9,6,3)],[(20,2),(21,2),(20,3),(21,3),(5,14),(5,15)]),
 'peitoral-do-colosso-partido':lambda:pedra('couraca'+JUR,[[(12,8),(14,11),(12,14),(15,17),(14,20)],[(14,11),(18,10)]],[(6,5,4),(20,4,4),(10,20,5),(17,27,3)],[(4,6),(5,5),(27,16),(27,17)]),
 'grevas-do-colosso-partido':lambda:pedra('grevas'+JUR,[[(10,8),(9,11),(11,13)],[(21,16),(20,19),(22,21)]],[(9,3,4),(18,3,3),(7,15,3),(20,24,3)]),
 'manoplas-do-colosso-partido':lambda:pedra('manoplas'+JUR,[[(20,4),(18,7),(20,9),(17,12)]],[(24,6,3),(12,13,4),(7,18,3)]),
 'sabatons-do-colosso-partido':lambda:pedra('sabatons'+JUR,[[(9,8),(8,11),(10,14)],[(23,10),(24,14),(22,16)]],[(5,3,4),(21,3,4),(3,21,3),(20,22,4)]),
 'capuz-da-cidade-de-pedra':lambda:barro('capuz'+LUA,(13,11,5),(11,8),[(6,21,4),(18,22,3)]),
 'manto-da-cidade-de-pedra':lambda:barro('manto'+LUA,None,None,[(6,26,4),(20,25,4)]),
 'calcas-da-cidade-de-pedra':lambda:barro('calcas'+LUA,(15,14,4),(14,11)),
 'luvas-da-cidade-de-pedra':lambda:barro('luvas'+LUA,None,None,[(16,9,3)]),
 'botas-da-cidade-de-pedra':lambda:barro('botas'+LUA,None,None,[(4,24,3),(20,24,4)]),
 'anel-dos-chifres-de-asterio':lambda:anel_asterio('rubi','bronze_velho'),'anel-da-estrela-de-asterio':lambda:anel_asterio('gelo','prata_lua'),'colar-do-fio-do-labirinto':colar_labirinto,
 'elmo-do-leviata-palido':lambda:leviata('elmo'+GEA,lambda i:barbatana(i,[(15.5,19),(8.6,12.4),(5.6,16.4),(5.4,20.6),(8.4,24)],'jade','osso')),
 'peitoral-do-leviata-palido':lambda:leviata('peitoral'+GEA),'grevas-do-leviata-palido':lambda:leviata('grevas'+GEA),'luvas-do-leviata-palido':lambda:leviata('luvas'+GEA),'botas-do-leviata-palido':lambda:leviata('botas'+GEA),
 'capuz-do-mar-sem-fundo':lambda:fundo('capuz'+LUA,[(9,11),(13,7),(12,15),(7,19)],(13,11,5),isca),'manto-do-mar-sem-fundo':lambda:fundo('manto'+LUA,[(8,14),(7,23),(24,14),(24,22),(11,27)]),
 'calcas-do-mar-sem-fundo':lambda:fundo('calcas'+LUA,[(14,13),(16,17),(9,18),(24,20)],(15,14,4)),'luvas-do-mar-sem-fundo':lambda:fundo('luvas'+LUA,[(8,24),(13,20),(17,25)]),'botas-do-mar-sem-fundo':lambda:fundo('botas'+LUA,[(9,14),(24,15)]),
 'elmo-da-guarda-do-grifo':lambda:grifo('elmo-da-garca',{'cinza':('prata_lua',1.1,10),'laranja':'ouro','amarelo':'ouro','azul':('prata_lua',1.1,10),'roxo':'prata_lua','vermelho':'ouro'},
   [((18,14),(24.6,.8),2.2,'ouro'),((18,14.4),(29.4,2.4),2.3,'ouro'),((18,15),(31,7.4),2.3,'ouro'),((18.4,16),(30.6,12.6),2.1,'ouro')],[(18.2,15.6,1.7,'azul')]),
 'peitoral-da-guarda-do-grifo':lambda:grifo('couraca'+JUR,CEU,[((14-1.2*k,6.6),(11.4-3*k,13.4-1.3*k),1.7,'creme') for k in range(4)]+[((18+1.2*k,6.6),(20.6+3*k,13.4-1.3*k),1.7,'creme') for k in range(4)],[(16,8.4,2,'azul')]),
 'grevas-da-guarda-do-grifo':lambda:grifo('grevas'+JUR,CEU),
 'manoplas-da-guarda-do-grifo':lambda:grifo(partes('garras-de-latao',(lambda x,y:x-y>=5,todos(('ceu',1.35,20))),(TUDO,{**CEU,'cinza':'ouro','roxo':'ouro'})),None,[((20.6,9.6),(28.4,2.8),1.7,'creme'),((22.4,12.4),(29.6,8.4),1.6,'creme')]),
 'botas-da-guarda-do-grifo':lambda:grifo('passos-alados',{'azul':('ceu',1.45,18),'roxo':('ceu',1.45,18),'cinza':('ouro',1.1,0),'laranja':'ouro','amarelo':'ouro','ciano':'ouro'}),
 'chapeu-da-pena-do-grifo':lambda:grifo('chapeu-do-batedor',{'laranja':('ceu',1.35,10),'vermelho':('ceu',1.35,10),'amarelo':('ceu',1.35,10),'cinza':'pena'},[((15,14.2),(24.4,.8),2.4,'creme'),((16.4,14.6),(30.4,3.4),3.1,'ouro')],[(15.8,15,1.6,'rubi')]),
 'manto-da-pena-do-grifo':lambda:grifo('manto'+LUA,PANO,[p for k in (2,1,0) for p in (((11.6-k*1.5,5.8+k*.3),(9.6-k*3.2,14.6-k*1.5),1.45,'creme'),((20.4+k*1.5,5.8+k*.3),(22.4+k*3.2,14.6-k*1.5),1.45,'creme'))]),
 'calcas-da-pena-do-grifo':lambda:grifo('calcas'+LUA,PANO,[((14,9.4),(12.6,17),1.4,'creme'),((17.4,9.4),(18.8,17),1.4,'creme'),((15.7,9),(15.7,20.6),1.7,'ouro')],(),(15,14,4)),
 'luvas-da-pena-do-grifo':lambda:grifo('luvas'+LUA,PANO),'botas-da-pena-do-grifo':lambda:grifo('botas'+LUA,PANO)}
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
