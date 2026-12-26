"""Ícones dos itens Primitivos e dos espólios do T-Rex Rubro (dados em primitivos.json). Cada arma é feita de uma parte dele: osso, dente, garra e
couro vermelho listrado, com o âmbar do olho e a lava da caldeira. Desenho no entalhe (entalhe.py), no mesmo traço da folha original.
  python3 arte/itens/primitivos.py [prova.png]   grava primitivos.png e primitivos-arte.json; a prova mostra cada um ampliado
  python3 arte/itens/primitivos.py --cola        cola na folha de armory.js e armory.css, a partir da linha LINHA
  python3 arte/itens/primitivos.py --casa        põe o troféu na parede da casa (lateral-arte-moveis.js)
  python3 arte/itens/primitivos.py --moldura     grava a sétima faixa de arte/entrada/raridades.webp: a moldura do Mítico em turquesa sobre preto, com três riscos de garra"""
import json,os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
import entalhe
from premios import *
from premios import caminho,arco_pts,cabo_arma,gema,corpo_arco,pinta
LINHA=36
for k,v in {'rex':'210b1b 4b1d2c 8a2633 cd393b f06255 ffb08a','listra':'14060f 260d1c 3a1424 561d30 7a2c3c a84a50','osso_rex':'3a2028 7a5648 b08a6c dcc09a f5e6cc fffaf0','ambar':'4a1606 a5480e e88a12 fbc829 fff07a fffce0','tendao':'2a120e 5a2c1c 8c5230 c08850 e8bc84 fbe4bc','corda':'1c0c0a 3a1c14 5a2c1c 7a4a30 8c5a38 a87848','lava':'3a0806 8c1a08 de4210 ff8c1c ffd84a fffbd0'}.items():
    entalhe.R[k]=entalhe.hx(v);RAMPAS[k]=[cor_hx(c) for c in v.split()]
def tubo(i,pts,rs,mat,z=0,tom=0,brilho=.45):
    """Caminho com a grossura dita ponto a ponto."""
    pp=None
    for (a,b),(ra,rb) in zip(zip(pts,pts[1:]),zip(rs,rs[1:])):mm,zz,uu,ww=cano(a,b,ra,rb);pp=i.poe(mm,zz+z,mat,tom,brilho=brilho,parte=pp);mm,zz=bola(*b,rb);i.poe(mm,zz+z,mat,tom,brilho=brilho,parte=pp)
    return pp
def dente(i,base,ponta,r,mat='osso_rex',z=4,curva=0,tom=.06):
    """Dente ou garra: base larga, ponta fina, um pouco curvo."""
    (ax,ay),(bx,by)=base,ponta;l=np.hypot(bx-ax,by-ay) or 1;nx,ny=-(by-ay)/l,(bx-ax)/l;P=[];n=6
    for k in range(n+1):t=k/n;c=np.sin(np.pi*t)*curva;P.append((ax+(bx-ax)*t+nx*c,ay+(by-ay)*t+ny*c))
    return tubo(i,P,[max(.32,r*(1-t/n)**.8) for t in range(n+1)],mat,z,tom,.7)
def enrola(i,a,b,r,mat='rex',z=.6,passo=1.9,fio=.55,risco='listra'):
    """Tira de couro do T-Rex enrolada na vara."""
    m,zz,u,w=cano(a,b,r);p=i.poe(m,zz+z,mat,.02,brilho=.35);k=m&(((u+w*.7)%passo)<fio);i.poe(k,zz+z+.1,risco,.1,parte=p)
def amarra(i,c,d,r,mat='tendao',z=3):
    """Laço de tendão atravessado."""
    mm,zz,u,w=cano((c[0]-d[0],c[1]-d[1]),(c[0]+d[0],c[1]+d[1]),r);i.poe(mm,zz+z,mat,.04-.14*((u%1.3)<.4),brilho=.4)
# --- as oito peças ---------------------------------------------------------------------------------------------------------------------
def escudo():
    """Crânio do Rex Rubro: o próprio crânio, visto de frente, é o escudo. Crista de sobrancelha em cima, focinho e presas embaixo, couro atrás."""
    i=Peca();m,d=poli([(4.4,8),(9,4.6),(16,6),(23,4.6),(27.6,8),(28.6,15.6),(24.6,23),(16,29),(7.4,23),(3.4,15.6)]);i.poe(m,chanfro(d,1.4,1),'rex',-.06,brilho=.2)
    for s in (-1,1):
        dente(i,(16+s*7.6,8),(16+s*11,3.4),2.7,z=5,curva=s*.7,tom=.06)
        for y,l,r in ((18.4,3.6,1.5),(22,3.6,1.45)):dente(i,(16+s*4.9,y),(16+s*(5.2+l),y+3.6),r,z=3.4,curva=-s*.5,tom=.12)
        dente(i,(16+s*2.9,26),(16+s*2.7,31),1.5,z=4.4,tom=.12)
    m,d=poli([(8.6,5.8),(13,5.4),(16,7),(19,5.4),(23.4,5.8),(27,9.6),(26.6,14),(22.2,17.2),(21.2,21),(20.8,26),(18.4,28),(13.6,28),(11.2,26),(10.8,21),(9.8,17.2),(5.4,14),(5,9.6)])
    p=i.poe(m,4.6+chanfro(d,2.6,3),'osso_rex',.0,brilho=.55)
    for s in (-1,1):
        q,_=poli([(16+s*3.4,11.4),(16+s*8.6,8.8),(16+s*9.2,12.2),(16+s*6.4,14.8),(16+s*3.8,14)]);i.poe(q,8.4,'listra',-.16,luz=True)
        i.poe(np.hypot(X-16-s*6,Y-12.2)<1.3,8.8,'ambar',.12,luz=True)
        q,_=poli([(16+s*2.4,16.8),(16+s*4.8,17),(16+s*3.6,20.4),(16+s*2.4,19.8)]);i.poe(q,8.4,'osso_rex',-.42,luz=True)
        q,_=poli([(16+s*1.1,24),(16+s*2.9,23.2),(16+s*2.5,25.8),(16+s*1.2,26)]);i.poe(q,8.4,'listra',-.14,luz=True)
    for y0,y1,r in ((8.6,12.6,1.3),(14,17,1.15),(18.6,21.6,1)):mm,zz,_,_=cano((16,y0),(16,y1),r,r*.85);i.poe(mm,zz+7.4,'osso_rex',.06,brilho=.7)
    return i.imagem()
def machado():
    """Garra do Rex Rubro: a garra de pé dele amarrada com tendão num cabo de osso."""
    i=Peca();tubo(i,[(5,28.2),(9.6,22.4),(14.6,16.4),(20,9.4),(22.4,5.8)],[1.5,1.25,1.3,1.4,1.7],'osso_rex',0,.02);mm,zz=bola(4.6,28.6,1.9);i.poe(mm,zz+.6,'osso_rex',.04,brilho=.6);enrola(i,(7,25.6),(12.4,19),1.75)
    P=[(22.4,9.4),(17.6,5.4),(11.6,4.8),(6.8,8.2),(4.6,13.6),(4.8,18.2)];tubo(i,P,[3.4,3.5,3.1,2.4,1.5,.4],'osso_rex',3,.0,.8)
    m,d=poli([(16.6,3.6),(11.4,3.4),(7,7),(4.6,13),(4.8,16),(8,10.4),(12,7.6),(18,7.4)]);i.poe(m,7.2,'osso_rex',.12,brilho=.6)
    for a,b in (((17,5.4),(13.4,5.2)),((12.6,5.6),(9.6,7.4)),((8.8,8.4),(7,11.6)),((14.4,7.6),(11.4,8.6))):m2,z2,_,_=cano(a,b,.45);i.poe(m2,7.6,'osso_rex',-.24,luz=True)
    tubo(i,[(19.4,4.6),(23.6,6.4),(25.4,10),(23.4,12.4)],[2.6,3.2,3,2.2],'rex',4.6,.02,.35)
    for q in ((20.8,5.2),(22.2,9.8)):amarra(i,q,(2.1,-1.5),.75,'osso_rex',8.6)
    dente(i,(25.6,7.4),(29.4,4.2),1.4,z=6);return i.imagem()
def machadao():
    """Mandíbula do Rex Rubro: as duas metades da boca viram as duas lâminas, com os dentes para fora."""
    i=Peca();tubo(i,[(4.6,29),(10,22.4),(17.4,13.4),(23.4,6)],[1.5,1.35,1.4,1.6],'osso_rex',0,-.04);mm,zz=bola(4.4,29.2,1.9);i.poe(mm,zz+.8,'osso_rex',.06,brilho=.6);enrola(i,(7,26),(12.6,19.4),1.75)
    ux,uy=.64,-.77;nx,ny=.77,.64;g=lambda a,b:(18.4+ux*a+nx*b,12.2+uy*a+ny*b)
    for s in (-1,1):
        m,d=poli([g(2.4,s*.8),g(-2.6,s*.8),g(-6.2,s*4.6),g(-6,s*7.6),g(-2.2,s*9),g(2.2,s*9),g(6.2,s*7.4),g(7,s*4.2)]);p=i.poe(m,2.6+chanfro(d,2.2,1.8),'rex',.0,brilho=.35)
        k,_=poli([g(-1,s*2.4),g(1,s*2.4),g(.7,s*7),g(-.7,s*7)]);i.poe(k&m,4.6,'listra',.16,parte=p)
        tubo(i,[g(-6.8,s*5.8),g(-4.2,s*8.2),g(0,s*9.2),g(4.4,s*8.2),g(7.6,s*5)],[1.1,1.35,1.45,1.35,1],'osso_rex',4.2,-.02,.6)
        for a,b,l,r in ((-5,8,3,1.5),(-1.8,9.4,4.1,1.75),(1.9,9.4,4.1,1.75),(5.6,7.6,3,1.5)):q=g(a,s*b);t=g(a*1.3,s*(b+l));dente(i,q,t,r,z=5,tom=.16)
    mm,zz=bola(*g(0,0),2.7);i.poe(mm,zz+5,'osso_rex',.04,brilho=.6);i.poe(np.hypot(X-g(0,0)[0],Y-g(0,0)[1])<1.35,9.4,'ambar',.4,luz=True);return i.imagem()
def bastao_osso():
    """Espinha do Rex Rubro: a coluna inteira, vértebra por vértebra, com o couro só no punho."""
    i=Peca();a,b=(3.8,28.2),(28.2,3.8);ux,uy=.707,-.707;nx,ny=-.707,-.707;g=lambda u,w:(a[0]+ux*u+nx*w,a[1]+uy*u+ny*w)
    mm,zz,uu,ww=cano(g(1,0),g(33.4,0),1.5);i.poe(mm,zz,'listra',-.06,brilho=.1)
    for n,u in enumerate((2.6,7,11.4,18.4,22.8,27.2,31.4)):
        t=(1,1.06,.96,.9,.96,1.06,1)[n];dente(i,g(u-.2,1.4),g(u-1,5.4*t),1.55*t,z=1.4,tom=.10);dente(i,g(u-.2,-1.4),g(u-1,-5.1*t),1.5*t,z=1.4,tom=.20)
        mm,zz,_,_=cano(g(u-1.05,0),g(u+1.05,0),2.5*t);i.poe(mm,zz+1.6,'osso_rex',.02,brilho=.7)
    enrola(i,g(13.6,0),g(16.2,0),2.05,z=1.4,passo=2.2,fio=.6)
    dente(i,g(33,0),g(36.6,0),1.7,z=2.4,tom=.10);return i.imagem()
def arco():
    """Costela do Rex Rubro: duas costelas presas num punho de couro, corda de tendão."""
    i=Peca();P=corpo_arco(i,1.75,'osso_rex','osso_rex','corda',ponta=.8,tons=False,recurva=2.6);n=len(P)-1
    for q in (4,7,15,18):x,y=P[q];amarra(i,(x,y),(1.3,1.1),.6,'rex',4)
    pp=None
    for q in range(9,13):mm,zz,uu,ww=cano(P[q],P[q+1],2.35);pp=i.poe(mm,zz+3.2,'rex',.02-.2*(q%2),brilho=.35,parte=pp)
    for q,l in ((5,3.6),(8,3.8),(14,3.8),(17,3.6)):
        x,y=P[q];x0,y0=P[q-1];x1,y1=P[q+1];h=np.hypot(x1-x0,y1-y0);vx,vy=(y1-y0)/h,-(x1-x0)/h
        if vx+vy>0:vx,vy=-vx,-vy
        dente(i,(x+vx,y+vy),(x+vx*(1+l),y+vy*(1+l)),1,z=2.6,tom=.12)
    gema(i,*P[11],1.5,'osso_rex','ambar',7);return i.imagem()
def orbe_olho():
    """Olho do Rex Rubro: o olho em âmbar, com a fenda, seguro pelas garras da mão dele."""
    i=Peca();i.poe(((X-16)/9)**2+((Y-27.2)/3)**2<=1,np.sqrt(np.maximum(0,1-((Y-27.2)/3)**2))*2.6,'rex',.0,brilho=.35)
    for x in (10.6,14.2,17.8,21.4):k=(np.abs(X-x-(Y-27)*.18*(x-16)/6)<.42)&(Y>25)&(Y<29.6);i.poe(k,3,'listra',.1)
    cx,cy,r=16,13.2,10;mm,zz=bola(cx,cy,r);dx,dy=X-cx,Y-cy;an=np.arctan2(dy,dx);ra=np.hypot(dx,dy)/r
    i.poe(mm,zz+4,'ambar',-.12+.11*np.sin(an*13)*(ra>.3)-.30*(ra>.86)+.26*np.exp(-((dx-3)**2+(dy-4)**2)/14)-.12*(ra<.42),brilho=.25)
    k=(dx/(1.75*np.sqrt(np.maximum(0,1-(dy/8.2)**2))+1e-6))**2<=1;i.poe(k&(np.abs(dy)<8.2),14.6,'listra',-.22,luz=True)
    i.poe(((X-11.6)/2.1)**2+((Y-7.8)/1.4)**2<=1,15.5,'ambar',.95,luz=True);i.poe(np.hypot(X-9.2,Y-11)<.7,15.5,'ambar',.85,luz=True)
    for pts in (((9,26.4),(4.9,22),(4.6,16.4),(7,12.4)),((23,26.4),(27.1,22),(27.4,16.4),(25,12.4)),((16,27),(16,23.8),(16,20.6),(16,18.2))):
        tubo(i,pts[:2],[2,1.8],'rex',13,.02,.35);tubo(i,pts[1:],[1.55,1.25,.35],'osso_rex',14,.1-.2*(pts[0][0]>20),.8)
    return i.imagem()
def cajado():
    """Coração do Rex Rubro: o coração dele, com as veias e a artéria, preso entre duas costelas na ponta de um osso."""
    i=Peca();tubo(i,[(5.6,27.4),(9,23.4),(14,19),(17.6,16)],[1.45,1.2,1.25,1.7],'osso_rex',0,.02);[i.poe(bola(x,y,1.75)[0],bola(x,y,1.75)[1]+.8,'osso_rex',.05,brilho=.6) for x,y in ((3.9,27.2),(5.8,29))]
    enrola(i,(8.2,24.2),(12.6,19.8),1.75);cx,cy=21,9.4
    tubo(i,[(22,5.4),(22.8,3.4),(24.6,2.4)],[1.7,1.5,1.3],'rex',1.6,-.02,.4);i.poe(np.hypot(X-25,Y-2.3)<.8,5.4,'listra',-.1,luz=True)
    # silhueta de coração: dois lóbulos em cima e a ponta embaixo, virada para o cabo
    u,v=(X-cx)/6.9,(cy+.6-Y)/6.9;m=(u*u+v*v-1)**3-u*u*v**3<=0;m=m&(np.abs(X-cx)<8.4)
    z=np.zeros_like(X)
    for x,y,r in ((cx-3.5,cy-2.2,4.8),(cx+3.5,cy-2.2,4.6),(cx-.2,cy+2,5.4)):z=np.maximum(z,np.sqrt(np.maximum(0,r*r-(X-x)**2-(Y-y)**2)))
    p=i.poe(m,3+z,'rex',-.02,brilho=.6)
    for a,b in (((21,4.6),(21,7.4)),((21,7.4),(22.4,11)),((21,7.4),(17.6,9.8)),((22.4,11),(26,9)),((22.4,11),(21.4,13.6))):m2,z2,_,_=cano(a,b,.45);i.poe(m2&m,9,'listra',.12,luz=True,parte=p)
    for pts,t in ((((18,16.6),(14.4,14.6),(12.6,11.4),(12.6,7.6)),.10),(((18.6,17),(23,17.6),(27,15.4),(29.2,11.4)),-.08)):tubo(i,pts,[1.9,1.8,1.4,.35],'osso_rex',7.4,t,.75)
    mm,zz=bola(17.4,16,2.1);i.poe(mm,zz+7,'osso_rex',.0,brilho=.5);return i.imagem()
def maca():
    """Presa do Rex Rubro: sete presas curvas, com a raiz vermelha, cravadas num miolo pesado de couro."""
    i=Peca();cabo_arma(i,(4.2,28.8),(17.6,15),'osso_rex','osso_rex',1.45,(14.6,),2.1);enrola(i,(6.8,26),(12.2,20.6),1.8);cx,cy=20.2,11.8
    for a,l,r in ((172,8,2),(-146,9.6,2.4),(-100,9.6,2.5),(-56,11.4,2.7),(-10,10.4,2.5),(34,9.6,2.4),(80,8,2)):
        t=np.deg2rad(a);q=np.deg2rad(a+16);c=lambda t,l:(cx+np.cos(t)*l,cy+np.sin(t)*l)
        dente(i,c(t,3),c(q,l),r,z=2.4,curva=-1,tom=.08);mm,zz=bola(*c(t,3.9),r*.82);i.poe(mm,zz+2.8,'rex',-.04,brilho=.4)
    mm,zz=bola(cx,cy,4.5);p=i.poe(mm,zz*.8+4.6,'rex',-.10,brilho=.4);an=np.arctan2(Y-cy,X-cx);i.poe(mm&(np.abs((X-cx)*.707-(Y-cy)*.707)<.75),zz*.8+5.2,'osso_rex',.0,brilho=.6);return i.imagem()
# --- os espólios ------------------------------------------------------------------------------------------------------------------------
def dente_rex():
    """Dente do T-Rex Rubro, com a raiz: o que mais cai."""
    i=Peca();tubo(i,[(22.6,5),(21,11.4),(17,18.4),(11.4,24.4),(5.6,28)],[5.2,5.2,4.3,2.7,.45],'osso_rex',1,.05,.8)
    tubo(i,[(25,3.8),(23.4,6.6),(22.4,9.4)],[4,5,5.1],'tendao',1.4,.04,.3)
    for x,y,a in ((19.4,4.8,.5),(23,6.4,.4),(26.4,7.4,.2)):m2,z2,_,_=cano((x,y),(x-a-1.4,y+4),.4);i.poe(m2,7.4,'tendao',-.25,luz=True)
    for t in range(6):y=13+t*2.35;x=[23.7,22.6,21,19,16.6,13.8][t];i.poe(np.hypot(X-x,Y-y)<.62,6.6,'osso_rex',-.3,luz=True)
    m2,z2,_,_=cano((18.4,11.6),(12,21),.75);i.poe(m2,7,'osso_rex',.5,luz=True);return i.imagem()
def couraca():
    """Couraça do T-Rex Rubro: o couro das costas esticado, listrado, rasgado nas pontas, com a crista de osso no meio."""
    i=Peca();m,d=poli([(2.2,6),(5.4,3.2),(9.4,5.8),(12.4,3.4),(14.6,5.6),(17.8,3),(20.6,5.4),(24.6,2.6),(29.4,5),(28.4,10.4),(27.4,14),(28,19),(30.2,22.8),(27.6,27.4),(23.8,25.4),(20.6,28.8),(17.4,26.8),(14.6,30.4),(11.6,26.8),(7.4,29.6),(2.4,26.2),(4.2,20.6),(4.6,15.2),(3.4,10.6)])
    p=i.poe(m,chanfro(d,1.4,1.3),'osso_rex',-.16,brilho=.2);k=m&(d>1.15);i.poe(k,1.5+chanfro(d,3.4,1),'rex',-.02,brilho=.3,parte=None);p=i.n
    for y,l,t in ((9,10.6,0),(14.2,9.4,.5),(19.4,9.8,-.4),(24.4,9.6,.3)):
        for s in (-1,1):q,_=poli([(16+s*2.4,y+.9),(16+s*6.6,y-1.6+t*s),(16+s*l,y-2+t*s),(16+s*7,y+.6+t*s),(16+s*2.4,y+2.9)]);i.poe(q&k,2.6,'listra',.10,parte=p)
    for y,r in ((8,2.5),(13,2.2),(17.6,1.9),(21.8,1.6),(25.4,1.3)):mm,zz=bola(16,y+.8,r,r*.8);i.poe(mm,zz+3,'osso_rex',.02,brilho=.6);dente(i,(16,y+1),(16,y-r*1.2),r*.62,z=5,tom=.14)
    return i.imagem()
def trofeu():
    """Troféu do T-Rex Rubro: taça de ouro com duas presas dele de alça, a pegada gravada na frente e base de madeira. Serve para a casa ou para vender."""
    i=Peca()
    for s in (-1,1):tubo(i,[(16+s*5.4,17.2),(16+s*9.6,16.4),(16+s*12.4,12.6),(16+s*12.6,8),(16+s*10.8,3.6)],[1.5,1.9,1.9,1.4,.35],'osso_rex',2.4,.08-.06*(s>0),.8)
    # taça: corpo redondo, aberto em cima e fechando para o pé
    m=(Y>=5.4)&(Y<=20.4);r=np.where(Y<12,8.4,8.4*np.sqrt(np.maximum(0,1-((Y-12)/9)**2)));m=m&(np.abs(X-16)<=r);z=np.sqrt(np.maximum(0,r*r-(X-16)**2))
    p=i.poe(m,z*.55+3,'ouro',.12-.08*(Y>17),brilho=.9);k=m&(np.abs(Y-9.6)<.55);i.poe(k,z*.55+3.4,'ouro',-.2,parte=p)
    e=((X-16)/8.9)**2+((Y-5.4)/2.1)**2;i.poe(e<=1,12,'ouro',.26,luz=True);i.poe(((X-16)/7.2)**2+((Y-5.6)/1.2)**2<=1,12.4,'ouro',-.62,luz=True)
    mm,zz,_,_=cano((16,20),(16,24.6),1.7,1.5);i.poe(mm,zz+3,'ouro',-.04,brilho=.8);mm,zz=bola(16,21.6,2.5,1.4);i.poe(mm,zz+3.6,'ouro',.06,brilho=.8)
    m,d=poli([(10.6,24.2),(21.4,24.2),(23.2,27),(8.8,27)]);i.poe(m,2+chanfro(d,1,1),'ouro',-.04,brilho=.6)
    m,d=poli([(8.2,26.6),(23.8,26.6),(25,30.8),(7,30.8)]);i.poe(m,3+chanfro(d,1.2,1),'madeira',-.06,brilho=.2)
    # a pegada dele gravada no ouro: funda em cima à esquerda, com luz na beira de baixo à direita; borda da frente acesa e veio na madeira
    a=A(i.imagem());luz=['        ',' l  l  l',' l  l  l','  l l l ','      l ','     l  ','    l   ','    l   ']
    a=pinta(a,luz,13,10,{'l':('ouro',225)});a=pinta(a,['p  p  p','p  p  p',' p p p ',' ppppp ','  ppp  ','  ppp  ','   p   '],13,10,{'p':('listra',34)})
    a=pinta(a,['aaaabb'],16,7,{'a':('ouro',150),'b':('ouro',118)});a=pinta(a,['cc c        ','  d   dd  ee','cc   d   eee'],9,27,{'c':('couro',165),'d':('couro',58),'e':('couro',44)});return I(a)
def prateleira():
    """O troféu na parede da casa: a taça em cima de uma prateleira de madeira, no pixel do jogo. arte/lateral/casa_moveis.py também usa."""
    o=Image.new('RGBA',(44,43));w=[cor_hx(c) for c in '1c0f0c 3c1f12 5e3218 86491f b06a30 d8964e f2c080'.split()];d=o.load()
    def ret(x0,y0,x1,y1,c):
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):d[x,y]=(*w[c],255)
    for x in range(4,42):
        for y in range(37,40):
            if y<39 or x%2:d[x,y]=(18,8,10,110)
    ret(1,31,42,36,0);ret(2,32,41,32,6);ret(2,33,41,34,4);ret(2,35,41,35,2)
    for x in range(2,42):
        if (x*7+3)%11<3:d[x,33]=(*w[3],255)
        if (x*5+1)%13<2:d[x,34]=(*w[3],255)
        if x>30:d[x,32]=(*w[5],255)
    for x0 in (6,33):   # as duas mãos que seguram a tábua
        for k in range(5):ret(x0,36+k,x0+4-(k//2),37+k,0)
        for k in range(4):ret(x0+1,36+k,x0+3-(k//2),36+k,4 if k<1 else 3);d[x0+1,36+k]=(*w[5],255)
    for x in range(13,32):d[x,32]=(*w[3],255)   # sombra da taça na tábua
    o.alpha_composite(paleta(trofeu(),16),(6,1));return o
def na_casa():
    """Põe a peça trofeu-d_rex na folha pronta dos móveis, numa faixa nova embaixo, sem refazer as outras (casa_moveis.py refaz tudo)."""
    import base64,io,re
    f=os.path.join(AQUI,'..','..','lateral-arte-moveis.js');s=open(f,encoding='utf8').read();i=s.index('const LATERAL_MOVEIS=')+len('const LATERAL_MOVEIS=');D=json.loads(s[i:].rstrip().rstrip(';'))
    F=Image.open(io.BytesIO(base64.b64decode(D['src'].split(',')[1]))).convert('RGBA');o=prateleira();velha=D['pecas'].get('trofeu-d_rex');y=velha[0][1] if velha else F.height
    N=Image.new('RGBA',(F.width,y+o.height));N.paste(F.crop((0,0,F.width,y)),(0,0));N.paste(o,(0,y));D['pecas']['trofeu-d_rex']=[[0,y,o.width,o.height,0,0,1]]
    b=io.BytesIO();N.save(b,'WEBP',lossless=True,quality=100,method=6,exact=False);D['src']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();open(f,'w',encoding='utf8').write(s[:i]+json.dumps(D,separators=(',',':'),ensure_ascii=False)+';\n');print('lateral-arte-moveis.js',N.size)
def moldura():
    f=os.path.join(AQUI,'..','entrada','raridades.webp');velha=Image.open(f).convert('RGB').crop((0,0,42,252));m=np.array(velha.crop((0,210,42,252))).astype(int);lu=lambda c:c[0]*.299+c[1]*.587+c[2]*.114
    cores=sorted({tuple(c) for c in m.reshape(-1,3)},key=lu);r=[cor_hx(c) for c in '020606 04181a 1ec8c0 9afff4 f0ffff ffffff'.split()];a,b=lu(cores[1]),lu(cores[-1]);mapa={}
    for c in cores:
        if c==(16,11,17):mapa[c]=c;continue
        t=(lu(c)-a)/(b-a)*(len(r)-1);k=int(min(len(r)-2,t));mapa[c]=tuple(round(r[k][j]*(1-t+k)+r[k+1][j]*(t-k)) for j in range(3))
    o=np.array([[mapa[tuple(m[y,x])] for x in range(42)] for y in range(42)],np.uint8)
    # três riscos de garra, na diagonal contrária à das armas para não se misturarem com elas, sobre o fundo quase preto: é o que separa do verde do Incomum
    for x0,y0,n in ((4,8,22),(11,4,28),(20,7,20)):
        for t in range(n):
            x,y,l=x0+round(t*.42),y0+t+2,1 if t/(n-1)<.15 or t/(n-1)>.8 else 2
            for q in range(-1,l):
                if 5<y<37 and 5<x+q<37:o[y,x+q]=[(0,0,0),cor_hx('0a3a3c'),cor_hx('128482')][q+1]
    n=Image.new('RGB',(42,294));n.paste(velha,(0,0));n.paste(Image.fromarray(o),(0,252));n.save(f,'WEBP',lossless=True,quality=100,method=6);print('raridades.webp',n.size)
ITENS={'cranio-do-rex-rubro':escudo,'garra-do-rex-rubro':machado,'mandibula-do-rex-rubro':machadao,'espinha-do-rex-rubro':bastao_osso,'costela-do-rex-rubro':arco,'olho-do-rex-rubro':orbe_olho,'coracao-do-rex-rubro':cajado,'presa-do-rex-rubro':maca,
 'dente-de-t-rex':dente_rex,'couraca-de-t-rex':couraca,'trofeu-do-t-rex':trofeu}
if __name__=='__main__':
    if '--moldura' in sys.argv:moldura();sys.exit()
    if '--casa' in sys.argv:na_casa();sys.exit()
    im={k:paleta(f(),16) for k,f in ITENS.items()};ids=list(im);T=Image.new('RGBA',(32*len(ids),32))
    for n,k in enumerate(ids):T.paste(im[k],(32*n,0))
    T.save(os.path.join(AQUI,'primitivos.png'));json.dump(ids,open(os.path.join(AQUI,'primitivos-arte.json'),'w'));print(len(ids),'ícones')
    if '--cola' in sys.argv:
        import colar;colar.main(os.path.join(AQUI,'primitivos.png'),LINHA,ids)
    elif len(sys.argv)>1:
        c=6;z=7;l=(len(ids)+c-1)//c;P=Image.new('RGBA',(c*(32*z+8),l*(32*z+44)),(47,43,52,255))
        for n,k in enumerate(ids):x,y=(n%c)*(32*z+8)+4,(n//c)*(32*z+44)+3;P.alpha_composite(im[k].resize((32*z,32*z),0),(x,y));P.alpha_composite(im[k],(x+4,y+32*z+4))
        P.convert('RGB').save(sys.argv[1])
