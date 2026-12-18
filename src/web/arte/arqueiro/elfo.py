"""Arqueiro élfico (estilo Legolas): quadros de 112×96 no esqueleto de rig.py. Pé em (0,0), olhando para a direita.
Paleta: só cores da Endesga 64, a mesma dos personagens da Mattz Art (Mago, Pyromancer, Anão).
Camadas, de trás para a frente: capa cinza, aljava, cabelo, perna de trás, braço do arco, ARCO (peça separada,
ver arco()), perna da frente, túnica + gibão de couro, cabeça, braço que puxa a corda."""
from rig import *
import rig
# Endesga 64. 'v' (92a1b9) fica SÓ na ponta da flecha encaixada: exporta.py acha a boca do arco por ela.
for k,v in {
 'F':'f9e6cf','f':'edab50','e':'bf6f4a',                 # cabelo loiro claro (luz, meio, sombra)
 'I':'0098dc',                                          # olho azul
 'C':'858585','c':'5d5d5d','x':'3d3d3d','X':'272727',     # capa élfica cinza
 'Z':'0c2e44',                                          # sombra funda da túnica (D/E/G são os verdes)
 'Q':'2a2f4e',                                          # calça (U = 424c6e)
 'P':'f9e6cf','R':'5ac54f',                              # haste e penas da flecha
 'B':'bf6f4a','b':'8a4836','n':'391f21','d':'5d2c28',     # madeira do arco / couro
 'A':'1e6f50','a':'134c4c','z':'0c2e44',
}.items():PAL[k]=v
rig.CH=['.']+list(PAL);rig.ID={c:i for i,c in enumerate(rig.CH)}
rig.RGB=np.array([[0,0,0,0]]+[[int(PAL[c][i:i+2],16) for i in (0,2,4)]+[255] for c in rig.CH[1:]],np.uint8)
ID=rig.ID
def put(a,x,y,c):
    x=math.floor(x+.5)+AX;y=math.floor(y+.5)+FOOT
    if 0<=x<W and 0<=y<H:a[y,x]=ID[c]
def stamp(a,rows,x,y):
    for j,r in enumerate(rows):
        for i,c in enumerate(r):
            if c not in '. ':put(a,x+i,y+j,c)
def poly(a,pts,c,clip=None):
    m=inside(pts)
    if clip is not None:m&=clip
    a[m]=ID[c];return m
def over(base,lay,line=None,only=None):
    m=lay>0
    if line:
        r=ring(m)&(base>0)
        if only is not None:r&=only
        base[r]=ID[line]
    base[m]=lay[m]
def finish(a):
    r=ring(a>0);a=a.copy();a[r]=ID['K'];return a
def img(a):return Image.fromarray(rig.RGB[a])
def lerp(a,b,t):return a+(b-a)*t
# ---------- cabeça: cabelo loiro comprido com trança, orelha pontuda, olho azul ----------
HEAD=[
"......effffe......",
"....effFFFFffe....",
"...efFFWWFFFFfe...",
"..efFFWFFFFFFFffe.",
"..efFFFFFFFFfFFffe",
".eefFFFFFFFfFFFffe",
".effFFFFFFfFFFFffe",
"SeffffFFffFSSfSSfe",
"tSSefFfeSSSSSSSSf.",
".sSSefFesKKKSSKKS.",
"..stefFesSWISSWIS.",
"...eefFesSSKSSSKS.",
"..eeffeefsSSSSSSs.",
".eefefeee.sSSSStt.",
".efFffee..esSSSs..",
".eefFfee...esss...",
"..eefee..........."]
EYES={'open':{},
'closed':{10:"..stefFesSSSSSSSS.",11:"...eefFesKKKSSKKS."},
'hurt':{9:".sSSefFesKSSSSKSS.",10:"..stefFesSKKSSSKK.",11:"...eefFesKSSSSKSS."}}
def head(kind='open'):
    r=list(HEAD)
    for k,v in EYES[kind].items():r[k]=v
    return r
def traco(a,p,q,c,w=1):
    p=np.array(p,float);q=np.array(q,float);n=int(max(abs(q-p).max(),1))*2
    for i in range(n+1):
        x,y=p+(q-p)*i/n
        for u in range(w):
            for v in range(w):put(a,math.floor(x+.5)+u-(w-1)//2,math.floor(y+.5)+v-(w-1)//2,c)
def membro(a,p,q,w,claro,escuro,luz=None):
    """tira grossa de p a q; a metade de baixo/atrás fica na cor escura; luz = filete claro na borda de cima"""
    p=np.array(p,float);q=np.array(q,float);d=q-p;L=np.hypot(*d)+1e-6;d/=L;n=np.array([-d[1],d[0]])
    if n[1]<0 or (abs(n[1])<.2 and n[0]>0):n=-n
    m=poly(a,[p-n*w/2,q-n*w/2,q+n*w/2,p+n*w/2],claro)
    s=(PX-p[0])*n[0]+(PY-p[1])*n[1];a[m&(s>w*.12)]=ID[escuro]
    if luz:a[m&(s<-w*.28)]=ID[luz]
    return m
# ---------- arco longo élfico (peça separada: desenhado numa camada própria e colado na mão) ----------
def arco(a,g,ang=0,puxa=0,mao=None,flecha=False,solta=False,R=16):
    """g: punho. ang: 0 = em pé. puxa: quanto a corda recua. mao: mão que puxa."""
    th=math.radians(ang);up=np.array([math.sin(th),-math.cos(th)]);fr=np.array([math.cos(th),math.sin(th)])
    g=np.array(g,float);pts=[]
    for i in range(-R,R+1):
        t=i/R;c=(1-t*t)*(3.6-puxa*.7)-1.3
        if abs(t)>.8:c+=(abs(t)-.8)*16             # pontas recurvas para a frente
        pts.append(g+up*i*(1-puxa*.06)+fr*c)
    for k,pt in enumerate(pts):
        t=abs(k-R)/R
        frente,tras=('P','f') if t>.84 else ('B','b') if t>.2 else ('n','d')
        put(a,pt[0],pt[1],frente);put(a,pt[0]-fr[0],pt[1]-fr[1],tras)
        if .45<t<.55:put(a,pt[0]+fr[0]*.6,pt[1]+fr[1]*.6,'y')        # filete dourado
    for i in (-4,4):put(a,*(g+up*i*(1-puxa*.06)+fr*((1-(i/R)**2)*(3.6-puxa*.7)-1.3)),'y')   # amarras douradas do punho
    topo,base=pts[-1],pts[0]
    if mao is not None and puxa>0:
        traco(a,topo-fr,mao,'w');traco(a,base-fr,mao,'w')
    else:
        traco(a,topo-fr,base-fr,'w')
    if flecha:
        m=np.array(mao if mao is not None else g-fr*4,float);p2=g+fr*(9-puxa*2)
        traco(a,m,p2,'P');put(a,p2[0],p2[1],'w');put(a,p2[0]+fr[0],p2[1]+fr[1],'W');put(a,p2[0]+fr[0]*2,p2[1]+fr[1]*2,'v')
        put(a,m[0]-fr[0],m[1]-fr[1]-1,'R');put(a,m[0]-fr[0],m[1]-fr[1]+1,'R');put(a,m[0]-fr[0]*2,m[1]-fr[1]-1,'R');put(a,m[0]-fr[0]*2,m[1]-fr[1]+1,'R')
    return pts
BOTA=["Hbbb..",
      "nbbn..",
      "bBbb..",
      "bBbbb.",
      "bBBbbb",
      "nnnnnn"]
BASE=dict(bob=0,ux=0,hx=0,hy=0,eye='open',cabelo=0,pernas=((-3,0,0),(3,0,0)),quadril=0,
 arco=(9,-21),ang=8,puxa=0,mao=(3,-20),flecha=False,baixo=True,capa=0,aljava=True,deitado=None)
def camada(fn,*k,**kw):
    a=new();fn(a,*k,**kw);return a
def frame(**kw):
    P={**BASE,**kw};b=P['bob'];ux=P['ux'];a=new();qx=P['quadril'];hx=ux+P['hx'];hy=b+P['hy'];s=P['cabelo']
    # capa élfica cinza, presa nos ombros, balança com o cabelo
    cl=new();T=-31+b
    m=poly(cl,[(ux+3,T),(ux-6,T-1),(ux-11+s*.3,T+6),(ux-13+s*.8,T+15),(ux-15+s*1.2,T+24),(ux-8+s,T+26),(ux-1+s*.5,T+24),(ux+2,T+12)],'c')
    t=np.clip((PY-T)/26.,0,1);cx=ux-7+s*t*t-3.5*t
    cl[m&(PX<cx-1.5)]=ID['x'];cl[m&(PX<cx-4)]=ID['X']
    cl[m&(PX>cx+1.2)&(PX<cx+2.2)&(PY>T+9)]=ID['x']               # dobra
    cl[m&(PX>cx+3.4)&(PY>T+5)]=ID['C']                          # luz na borda
    cl[m&(PY<T+3)]=ID['C'];cl[m&(PY>T+22)&(PX<cx+3)]=ID['X']     # ombro claro, barra escura
    over(a,cl,'K')
    # aljava de couro nas costas, com penas verdes aparecendo no ombro
    if P['aljava']:
        q=new();X2=ux-11;Y2=-40+b
        membro(q,(X2,Y2+2),(X2+6,Y2+17),5,'b','d',luz='B')
        for k in (4,12):
            for u in (-2,-1,0,1,2):put(q,X2+6*k/15+u*.93,Y2+2+k+u*.37,'n')
        for i,(dx,dy) in enumerate(((-1,-2),(1,-3),(3,-2))):
            put(q,X2+dx,Y2+dy+2,'P');put(q,X2+dx,Y2+dy+1,'R');put(q,X2+dx-1,Y2+dy,'R');put(q,X2+dx+1,Y2+dy,'G' if i!=1 else 'R');put(q,X2+dx,Y2+dy-1,'G')
        over(a,q,'K')
    # cabelo comprido nas costas
    v=new();X=hx-8;Y=-34+hy
    m=poly(v,[(X,Y-2),(X+8,Y-3),(X+7,Y+9),(X+4+s,Y+19),(X-2+s,Y+18),(X-3+s*.5,Y+8)],'f')
    t=(PY-Y)/19.;cx=X+s*t*t-1.2*t
    v[m&(PX>cx+1.4)&(PX<cx+2.6)]=ID['F'];v[m&(PX<cx-.9)]=ID['e'];v[m&(PX>cx+3.4)&(PX<cx+4.4)&(PY>Y+4)]=ID['e'];v[m&(PX>cx+5)&(PX<cx+6)]=ID['F']
    over(a,v,'K')
    # pernas: (pé x, levanta, joelho)
    def perna(i,cl,es,lz):
        fx,lv,jo=P['pernas'][i];l=new();anca=(ux+qx+(-2 if i==0 else 2),-17+b);pe=(fx,-5-lv);jl=((anca[0]+pe[0])/2+jo,(anca[1]+pe[1])/2-abs(jo)*.3)
        membro(l,anca,jl,5,cl,es,lz);membro(l,jl,pe,4.4,cl,es,lz)
        stamp(l,BOTA,round(fx)-2,-6-round(lv));return l
    over(a,perna(0,'Q','X',None),'K')
    # braço do arco (o de trás) e o arco
    g=np.array(P['arco'],float)+[0,b]
    ba=new();om=(ux+3,-28+b);el=(lerp(om[0],g[0],.5),lerp(om[1],g[1],.5))
    membro(ba,om,el,3.8,'a','z');membro(ba,el,g,3.4,'d','n')
    stamp(ba,["sSS","sSS","tss"],round(g[0])-1,round(g[1])-1);over(a,ba,'K')
    mao=np.array(P['mao'],float)+[0,b]
    ar=camada(arco,g,P['ang'],P['puxa'],mao,P['flecha']);over(a,ar,'K')
    over(a,perna(1,'U','Q','u'),'K')
    # túnica verde-floresta
    tr=new();m=poly(tr,[(ux-6,-30+b),(ux+5,-30+b),(ux+6+qx*.5,-20+b),(ux+7.5+qx,-11+b),(ux-7+qx,-11+b),(ux-6.5+qx*.5,-20+b)],'A')
    tr[m&(PX<ux-1.5)]=ID['a'];tr[m&(PX<ux-4.2)]=ID['z'];tr[m&(PX>ux+3.6)]=ID['G']
    tr[m&(PY>-19+b)&(PX>ux+.6+qx*.6)&(PX<ux+1.6+qx*.6)]=ID['z']           # abertura da saia
    tr[m&(PY>-12.2+b)]=ID['z']                                              # barra
    over(a,tr,'K')
    # gibão de couro por cima, com decote em V mostrando a túnica
    gb=new();m=poly(gb,[(ux-5,-30+b),(ux+5.2,-30+b),(ux+5.8,-21+b),(ux-5.6,-21+b)],'b')
    gb[m&(PX<ux-1.5)]=ID['d'];gb[m&(PX<ux-3.8)]=ID['n'];gb[m&(PX>ux+3.6)]=ID['B']
    gb[m&(PY<-26+b)&(np.abs(PX-ux-2)<(-26+b-PY)*.55+.6)]=0
    gb[m&(PX>ux+.6)&(PX<ux+1.6)&(PY>-25+b)]=ID['d']                         # costura
    over(a,gb)
    for i in range(10):put(a,ux-5+i,-21+b,'n');put(a,ux-5+i,-20+b,'d')      # cinto
    put(a,ux+3,-21+b,'y');put(a,ux+3,-20+b,'o');put(a,ux+4,-21+b,'Y')        # fivela
    # gola da capa e broche de folha
    for i in range(9):put(a,ux-5+i,-31+b,'C' if i>2 else 'c')
    put(a,ux+3,-30+b,'l');put(a,ux+4,-30+b,'g');put(a,ux+3,-29+b,'G')
    for i in range(6):put(a,ux-5+i,-29+b+i,'n' if i<5 else 'd')              # alça da aljava
    # cabeça
    over(a,camada(stamp,head(P['eye']),-9+hx,-47+hy),'K')
    # braço da frente (puxa a corda): manga verde, braçadeira de couro
    na=new();om=(ux-3,-28+b);cot=((om[0]+mao[0])/2-(0 if P['baixo'] else 1),(om[1]+mao[1])/2+(3.2 if P['baixo'] else 2.4))
    membro(na,om,cot,4,'A','a','G');membro(na,cot,mao,3.6,'b','d','B');stamp(na,["SSs","SSs","sst"],round(mao[0])-1,round(mao[1])-1)
    over(a,na,'K')
    P['a']=a;return a,P
def show(frames,s=8,path='o.png',bg=(120,130,120,255),crop=(20,22,104,90)):
    ims=[]
    for a in frames:
        im=img(finish(a)).convert('RGBA');o=Image.new('RGBA',im.size,bg);o.alpha_composite(im);o=o.crop(crop);ims.append(o.resize((o.width*s,o.height*s),0))
    n=min(len(ims),max(1,1700//ims[0].width));r=(len(ims)+n-1)//n
    o=Image.new('RGBA',(n*(ims[0].width+4),r*(ims[0].height+4)),(60,60,60,255))
    for i,im in enumerate(ims):o.paste(im,((i%n)*(im.width+4),(i//n)*(im.height+4)))
    o.save(path)
if __name__=='__main__':
    a,_=frame();b,_=frame(arco=(14,-27),ang=0,puxa=1,mao=(1,-27),flecha=True,baixo=False,hx=1)
    show([a,b],9,'/tmp/elfo0.png',crop=(26,30,96,90))
