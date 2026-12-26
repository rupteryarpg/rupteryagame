"""Ícones dos itens Primitivos e dos espólios do T-Rex Rubro (dados em primitivos.json). Cada arma é feita de uma parte dele: osso, dente, garra e
couro vermelho listrado, com o âmbar do olho e a lava da caldeira. Desenho no entalhe (entalhe.py), no mesmo traço da folha original.
  python3 arte/itens/primitivos.py [prova.png]   grava primitivos.png e primitivos-arte.json; a prova mostra cada um ampliado
  python3 arte/itens/primitivos.py --cola        cola na folha de armory.js e armory.css, a partir da linha LINHA
  python3 arte/itens/primitivos.py --moldura     grava a sétima faixa de arte/entrada/raridades.webp: a moldura do Mítico em turquesa sobre preto, com três riscos de garra"""
import json,os,sys
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
import entalhe
from premios import *
from premios import caminho,arco_pts,cabo_arma,gema,corpo_arco,pinta
LINHA=36
for k,v in {'rex':'210b1b 4b1d2c 8a2633 cd393b f06255 ffb08a','listra':'14060f 260d1c 3a1424 561d30 7a2c3c a84a50','osso_rex':'3a2028 7a5648 b08a6c dcc09a f5e6cc fffaf0','ambar':'4a1606 a5480e e88a12 fbc829 fff07a fffce0','tendao':'2a120e 5a2c1c 8c5230 c08850 e8bc84 fbe4bc','lava':'3a0806 8c1a08 de4210 ff8c1c ffd84a fffbd0'}.items():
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
    """Crânio do Rex Rubro: o crânio de perfil, preso no couro dele, com a beira de osso."""
    i=Peca();m,d=poli([(3.2,5.4),(8.6,3),(16,4.8),(23.4,3),(28.8,5.4),(28.4,16),(24.6,24.2),(16,30.2),(7.4,24.2),(3.6,16)]);i.poe(m,chanfro(d,1.7,1.8),'osso_rex',-.02,brilho=.5)
    m,d=poli([(6,7.4),(9.4,5.8),(16,7.2),(22.6,5.8),(26,7.4),(25.6,15.6),(22.4,22.2),(16,26.8),(9.6,22.2),(6.4,15.6)]);i.poe(m,1.7+chanfro(d,1,.2),'rex',-.10-.02*(Y-14),brilho=.1);return i.imagem()
def cranio(im):
    des=['     #####        ','   ##ooooo####    ','  #ooo###oooo###  ',' #ooo#yy#oooooom# ',' #moo#yy#oo##ooom#',' #mooo##oo###oooo#',' #mmooooooooooomm#','  #mm#ommoommoom# ','  #m# #w#w#w#w##  ','  #m# ###w#w#w#   ',' #mm#w#w#w#####   ',' #mmmmmmmmmmm#    ','  ##mmmmmmm##     ','    #######       ']
    return I(pinta(A(im),des,7,8,{'o':('osso_rex',236),'m':('osso_rex',176),'w':('osso_rex',252),'y':('ambar',206)}))
def machado():
    """Garra do Rex Rubro: a garra de pé dele amarrada com tendão num cabo de osso."""
    i=Peca();tubo(i,[(5,28.2),(9.6,22.4),(14.6,16.4),(20,9.4),(22.4,5.8)],[1.5,1.25,1.3,1.4,1.7],'osso_rex',0,.02);mm,zz=bola(4.6,28.6,1.9);i.poe(mm,zz+.6,'osso_rex',.04,brilho=.6);enrola(i,(7,25.6),(12.4,19),1.75)
    P=[(22.4,9.4),(17.6,5.4),(11.6,4.8),(6.8,8.2),(4.6,13.6),(4.8,18.2)];tubo(i,P,[3.4,3.5,3.1,2.4,1.5,.4],'osso_rex',3,.08,.8)
    m,d=poli([(16.6,5.4),(11.4,5.4),(8,8.8),(5.6,14),(5.4,17),(9.6,12),(14,9.8),(18.6,10)]);i.poe(m,7.2,'osso_rex',.12,brilho=.6)
    tubo(i,[(19.4,4.6),(23.6,6.4),(25.4,10),(23.4,12.4)],[2.6,3.2,3,2.2],'rex',4.6,.02,.35)
    for q in ((20.4,6.6),(23,8.6)):amarra(i,q,(1.7,-2.2),.62,z=8.6)
    dente(i,(25.6,7.4),(29.4,4.2),1.4,z=6);return i.imagem()
def machadao():
    """Mandíbula do Rex Rubro: as duas metades da boca viram as duas lâminas, com os dentes para fora."""
    i=Peca();tubo(i,[(4.6,29),(10,22.4),(17.4,13.4),(23.4,6)],[1.5,1.35,1.4,1.6],'tendao',0,.0);mm,zz=bola(4.4,29.2,1.9);i.poe(mm,zz+.8,'osso_rex',.06,brilho=.6);enrola(i,(7,26),(12.6,19.4),1.75)
    ux,uy=.64,-.77;nx,ny=.77,.64;g=lambda a,b:(18.4+ux*a+nx*b,12.2+uy*a+ny*b)
    for s in (-1,1):
        P=[g(-1.2,s*1.6),g(-5.6,s*5.8),g(-4,s*9),g(.4,s*10.2),g(5,s*9.2),g(7.6,s*6)]
        m,d=poli([g(2.4,s*.8),g(-2.6,s*.8),g(-6.2,s*5),g(-6,s*8.2),g(-2.2,s*9.8),g(2.2,s*9.8),g(6.2,s*8),g(7,s*4.6)]);p=i.poe(m,2.6+chanfro(d,2.2,1.8),'rex',.0,brilho=.35)
        for a in (-3.6,.2,4):k,_=poli([g(a-.9,s*3),g(a+.9,s*3),g(a,s*7)]);i.poe(k&m,4.6,'listra',.14,parte=p)
        tubo(i,[g(-6.6,s*6.4),g(-4.2,s*9),g(0,s*10),g(4.4,s*9),g(7.4,s*5.6)],[1.1,1.35,1.45,1.35,1],'osso_rex',4.2,.04,.6)
        for a,b,l in ((-4.9,8.8,2.5),(-2.3,10,3),(.5,10.4,3.2),(3.3,10,3),(5.9,8.2,2.5)):q=g(a,s*b);t=g(a*1.28,s*(b+l));dente(i,q,t,1.15,z=5,tom=.14)
    mm,zz=bola(*g(0,0),2.7);i.poe(mm,zz+5,'osso_rex',.04,brilho=.6);i.poe(np.hypot(X-g(0,0)[0],Y-g(0,0)[1])<1.35,9.4,'ambar',.4,luz=True);return i.imagem()
def bastao_osso():
    """Espinha do Rex Rubro: as vértebras em fila, com o espinho de cada uma, e o couro no punho."""
    i=Peca();a,b=(4.6,27.4),(27.4,4.6);ux,uy=.707,-.707;nx,ny=-.707,-.707;g=lambda u,w:(a[0]+ux*u+nx*w,a[1]+uy*u+ny*w)
    mm,zz,uu,ww=cano(g(1,0),g(31,0),1.15);i.poe(mm,zz,'tendao',-.12,brilho=.2)
    for u in (3.4,7.6,24.6,28.8):
        mm,zz,_,_=cano(g(u-1.35,0),g(u+1.35,0),2.35);i.poe(mm,zz+1,'osso_rex',.02,brilho=.6);dente(i,g(u+.2,1.2),g(u-1.2,5.6),1.45,z=2,tom=.12);dente(i,g(u+.2,-1.4),g(u-.4,-3.6),1.1,z=2,tom=-.06)
    enrola(i,g(10.4,0),g(21.8,0),1.95,z=1.4,passo=2.3,fio=.7)
    for u in (10.2,22):amarra(i,g(u,0),(nx*2.3,ny*2.3),.95,'osso_rex',3.4)
    dente(i,g(30.6,0),g(34.6,0),1.9,z=3,tom=.12);dente(i,g(1.6,0),g(-2.6,0),1.9,z=3,tom=.04);return i.imagem()
def arco():
    """Costela do Rex Rubro: duas costelas presas num punho de couro, corda de tendão."""
    i=Peca();P=corpo_arco(i,1.75,'osso_rex','osso_rex','tendao',ponta=.8,tons=False,recurva=2.6);n=len(P)-1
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
        tubo(i,pts[:2],[2,1.8],'rex',13,.02,.35);tubo(i,pts[1:],[1.55,1.25,.35],'osso_rex',14,.1,.8)
    return i.imagem()
def cajado():
    """Coração do Rex Rubro: o coração em lava, preso entre costelas, na ponta de um osso."""
    i=Peca();tubo(i,[(5.6,27.4),(9,23.4),(14,17.8),(17.8,13.8)],[1.45,1.2,1.25,1.7],'osso_rex',0,.02);[i.poe(bola(x,y,1.75)[0],bola(x,y,1.75)[1]+.8,'osso_rex',.05,brilho=.6) for x,y in ((3.9,27.2),(5.8,29))]
    enrola(i,(8.6,23.8),(13.2,18.6),1.75);cx,cy=22,9.8;mm,zz=bola(cx,cy,5.9);d=np.hypot(X-cx,Y-cy)/5.9;an=np.arctan2(Y-cy,X-cx)
    i.poe(mm,zz*.8+3,'lava',-.05-.2*(d>.84)+.32*np.exp(-((X-cx-.4)**2+(Y-cy-.6)**2)/7)+.07*np.sin(an*5+d*5),brilho=.3)
    for a,b in (((20,6.6),(21.6,9)),((21.6,9),(20.2,11.4)),((21.6,9),(24.4,10.4)),((24.4,10.4),(24.8,13))):m2,z2,_,_=cano(a,b,.42);i.poe(m2,9,'lava',.55,luz=True)
    for pts in (((17.8,14),(15,9.6),(16.2,4.6),(19.8,2.2)),((17.8,14),(22.4,17),(27.4,15.8),(29.8,12.2)),((18.4,13.4),(19.8,9.8),(23.4,6.4),(27.4,4.8))):tubo(i,pts,[1.7,1.45,1.15,.35],'osso_rex',7.4 if pts[1]!=(19.8,9.8) else 9,.08,.75)
    mm,zz=bola(17.4,14.2,2.4);i.poe(mm,zz+6,'rex',.02,brilho=.4);return i.imagem()
def maca():
    """Presa do Rex Rubro: feixe de presas grandes em volta de um miolo de ouro sagrado."""
    i=Peca();cabo_arma(i,(4.6,28.4),(17.6,15),'osso_rex','ouro',1.4,(14.6,),1.9);enrola(i,(7.2,25.6),(12.6,20.2),1.75);cx,cy=20.6,11.4
    for a,l,c in ((-155,8.4,.9),(-105,9.2,.7),(-45,10.8,0),(15,9.2,-.7),(65,8.4,-.9)):r=np.deg2rad(a);dente(i,(cx+np.cos(r)*1.6,cy+np.sin(r)*1.6),(cx+np.cos(r)*l,cy+np.sin(r)*l),2.9,z=3,curva=c,tom=.08)
    mm,zz=bola(cx-.4,cy+.4,3.5);i.poe(mm,zz*.7+6.4,'ouro',.0,brilho=.8);mm,zz=bola(cx-.4,cy+.4,2.1);i.poe(mm,zz*.8+9,'luz',.1,brilho=.6);return i.imagem()
# --- os espólios ------------------------------------------------------------------------------------------------------------------------
def dente_rex():
    """Dente do T-Rex Rubro, com a raiz: o que mais cai."""
    i=Peca();tubo(i,[(22.6,5),(21,11.4),(17,18.4),(11.4,24.4),(5.6,28)],[5.2,5.2,4.3,2.7,.45],'osso_rex',1,.05,.8)
    tubo(i,[(25,3.8),(23.4,6.6),(22.4,9.4)],[4,5,5.1],'tendao',1.4,.04,.3)
    for x,y,a in ((19.4,4.8,.5),(23,6.4,.4),(26.4,7.4,.2)):m2,z2,_,_=cano((x,y),(x-a-1.4,y+4),.4);i.poe(m2,7.4,'tendao',-.25,luz=True)
    for t in range(6):y=13+t*2.35;x=[23.7,22.6,21,19,16.6,13.8][t];i.poe(np.hypot(X-x,Y-y)<.62,6.6,'osso_rex',-.3,luz=True)
    m2,z2,_,_=cano((18.4,11.6),(12,21),.75);i.poe(m2,7,'osso_rex',.5,luz=True);return i.imagem()
def couraca():
    """Couraça do T-Rex Rubro: o couro das costas aberto, listrado, com a crista de osso no meio."""
    i=Peca();m,d=poli([(3,5.4),(8.8,3),(11.6,6),(20.4,6),(23.2,3),(29,5.4),(27,11.4),(25.2,14.6),(25.8,19.8),(29.2,24),(24.6,28.6),(20.4,26),(16,29.6),(11.6,26),(7.4,28.6),(2.8,24),(6.2,19.8),(6.8,14.6),(5,11.4)])
    p=i.poe(m,chanfro(d,1.4,1.3),'osso_rex',-.10,brilho=.2);k=m&(d>1.25);i.poe(k,1.5+chanfro(d,3,.8),'rex',-.02,brilho=.25,parte=None);p=i.n
    for y,l in ((9,10),(14,8.6),(19,8.6),(24,9.4)):
        for s in (-1,1):q,_=poli([(16+s*2.4,y+.9),(16+s*6.4,y-1.6),(16+s*l,y-1.8),(16+s*6.8,y+.4),(16+s*2.4,y+2.9)]);i.poe(q&k,2.4,'listra',.10,parte=p)
    for y in (8.4,13,17.6,22.2):mm,zz=bola(16,y+.8,2.1,1.7);i.poe(mm,zz+3,'osso_rex',.02,brilho=.6);dente(i,(16,y+1),(16,y-2.6),1.35,z=5,tom=.14)
    return i.imagem()
def trofeu():
    """Troféu do T-Rex Rubro: a cabeça de perfil na placa de madeira com ouro."""
    i=Peca();m,d=poli([(5,3.6),(27,3.6),(28.6,6),(28.6,19),(23,27.4),(16,30.4),(9,27.4),(3.4,19),(3.4,6)]);i.poe(m,chanfro(d,1.4,1.4),'ouro',-.04,brilho=.6);m,d=poli([(6.2,5.8),(25.8,5.8),(26.4,18.4),(21.8,25.2),(16,27.8),(10.2,25.2),(5.6,18.4)]);i.poe(m,1.7+chanfro(d,1,.3),'madeira',.0-.10*((X%4.4)<.55),brilho=.15)
    return i.imagem()
def cabeca(im):
    a=A(im);des=['      ########      ','    ##aabbbba##     ','   #aabbbbbbbba###  ','  #aassbbkkbbbbbaa# ','  #abssbkyybbbbbbba#','  #abbsbbyybbbbbkba#','  #abbbbbbbbbbbbbb# ','  #assbbbbbwbwbwb#  ',' #aabssbbb#o#o#o#   ',' #abbbbb##rrrr#     ',' #asssbb#w#w#w##    ',' #abbbbccccccccc#   ',' #aassbbccccccc#    ','  #abbbb#######     ','  ##bb##            ','    ##              ']
    return I(pinta(a,des,6,7,{'a':('rex',176),'b':('rex',122),'s':('listra',44),'k':('listra',22),'y':('ambar',210),'w':('osso_rex',246),'o':('osso_rex',214),'r':('rex',46),'c':('osso_rex',190)}))
def moldura():
    f=os.path.join(AQUI,'..','entrada','raridades.webp');velha=Image.open(f).convert('RGB').crop((0,0,42,252));m=np.array(velha.crop((0,210,42,252))).astype(int);lu=lambda c:c[0]*.299+c[1]*.587+c[2]*.114
    cores=sorted({tuple(c) for c in m.reshape(-1,3)},key=lu);r=[cor_hx(c) for c in '020606 04181a 1ec8c0 9afff4 f0ffff ffffff'.split()];a,b=lu(cores[1]),lu(cores[-1]);mapa={}
    for c in cores:
        if c==(16,11,17):mapa[c]=c;continue
        t=(lu(c)-a)/(b-a)*(len(r)-1);k=int(min(len(r)-2,t));mapa[c]=tuple(round(r[k][j]*(1-t+k)+r[k+1][j]*(t-k)) for j in range(3))
    o=np.array([[mapa[tuple(m[y,x])] for x in range(42)] for y in range(42)],np.uint8)
    # três riscos de garra, finos nas pontas, sobre o fundo quase preto: é o que separa do verde do Incomum
    for x0,y0,n in ((13,7,20),(22,4,28),(31,8,22)):
        for t in range(n):
            x,y,l=x0-round(t*.42),y0+t+2,1 if t/(n-1)<.15 or t/(n-1)>.8 else 2
            for q in range(-1,l):
                if 5<y<37 and 5<x+q<37:o[y,x+q]=[(0,0,0),cor_hx('0a5a5a'),cor_hx('30d8d0')][q+1]
    n=Image.new('RGB',(42,294));n.paste(velha,(0,0));n.paste(Image.fromarray(o),(0,252));n.save(f,'WEBP',lossless=True,quality=100,method=6);print('raridades.webp',n.size)
ITENS={'cranio-do-rex-rubro':lambda:cranio(escudo()),'garra-do-rex-rubro':machado,'mandibula-do-rex-rubro':machadao,'espinha-do-rex-rubro':bastao_osso,'costela-do-rex-rubro':arco,'olho-do-rex-rubro':orbe_olho,'coracao-do-rex-rubro':cajado,'presa-do-rex-rubro':maca,
 'dente-de-t-rex':dente_rex,'couraca-de-t-rex':couraca,'trofeu-do-t-rex':lambda:cabeca(trofeu())}
if __name__=='__main__':
    if '--moldura' in sys.argv:moldura();sys.exit()
    im={k:paleta(f(),16) for k,f in ITENS.items()};ids=list(im);T=Image.new('RGBA',(32*len(ids),32))
    for n,k in enumerate(ids):T.paste(im[k],(32*n,0))
    T.save(os.path.join(AQUI,'primitivos.png'));json.dump(ids,open(os.path.join(AQUI,'primitivos-arte.json'),'w'));print(len(ids),'ícones')
    if '--cola' in sys.argv:
        import colar;colar.main(os.path.join(AQUI,'primitivos.png'),LINHA,ids)
    elif len(sys.argv)>1:
        c=6;z=7;l=(len(ids)+c-1)//c;P=Image.new('RGBA',(c*(32*z+8),l*(32*z+44)),(47,43,52,255))
        for n,k in enumerate(ids):x,y=(n%c)*(32*z+8)+4,(n//c)*(32*z+44)+3;P.alpha_composite(im[k].resize((32*z,32*z),0),(x,y));P.alpha_composite(im[k],(x+4,y+32*z+4))
        P.convert('RGB').save(sys.argv[1])
