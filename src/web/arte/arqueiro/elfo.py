"""Elfo arqueiro: quadros de 112×96 no mesmo esqueleto da Clériga (rig.py). Pé em (0,0), olhando para a direita."""
from rig import *
import rig
# cores novas: cabelo loiro e madeira do arco
for k,v in {'F':'fff3b0','f':'f4d264','e':'c8963a','d':'8f6426','B':'a8743c','b':'6e4424','n':'3f2616','A':'2a8f4a','a':'1c6a3c','z':'0f4a30','R':'f25a5a'}.items():PAL[k]=v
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
# ---------- cabeça: cabelo loiro comprido, orelha pontuda, tiara verde ----------
HEAD=[
"......fFFFFf......",
"....fFFFFFFFFf....",
"...fFFFFFFFFFFff..",
"..fFFFFFFFFFFffff.",
"..fFFFFFFFfFfffffe",
".fFFFFFFFffffffefe",
".fFFFFFAAAAAAAAAAa",
".fFFFFffffeesssfee",
"SfFFFFfffeKKKssKK.",
"sSSFFFfffeSWASSSA.",
".sSSfFffesSWaSSSA.",
"..sSfFfeeSSSSSSSS.",
".efFfFfeesSSSSSS..",
".efFfffeeesSStts..",
".effFffe.etsSSS...",
".effFfe...ettt....",
"..efFfe..........."]
EYES={'open':{},
'closed':{8:"SfFFFFfffesssssss.",9:"sSSFFFfffeSSSSSSS.",10:".sSSfFffesKKKSSKK."},
'hurt':{8:"SfFFFFfffeKssssKs.",9:"sSSFFFfffeSKKSSKK.",10:".sSSfFffesKSSSSSS."}}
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
def membro(a,p,q,w,claro,escuro):
    """tira grossa de p a q; a metade de baixo/atrás fica na cor escura"""
    p=np.array(p,float);q=np.array(q,float);d=q-p;L=np.hypot(*d)+1e-6;d/=L;n=np.array([-d[1],d[0]])
    if n[1]<0 or (abs(n[1])<.2 and n[0]>0):n=-n
    m=poly(a,[p-n*w/2,q-n*w/2,q+n*w/2,p+n*w/2],claro)
    s=(PX-p[0])*n[0]+(PY-p[1])*n[1];a[m&(s>w*.12)]=ID[escuro];return m
# ---------- arco ----------
def arco(a,g,ang=0,puxa=0,mao=None,flecha=False,solta=False,R=13):
    """g: punho. ang: 0 = em pé. puxa: quanto a corda recua. mao: mão que puxa."""
    th=math.radians(ang);up=np.array([math.sin(th),-math.cos(th)]);fr=np.array([math.cos(th),math.sin(th)])
    g=np.array(g,float);pts=[]
    for i in range(-R,R+1):
        t=i/R;c=(1-t*t)*(3.2-puxa*.6)-1.2+(.9 if abs(t)>.86 else 0)*(abs(t)-.86)*14
        pts.append(g+up*i*(1-puxa*.07)+fr*c)
    for k,pt in enumerate(pts):
        t=abs(k-R)/R;put(a,pt[0],pt[1],'B' if t<.8 else 'f');put(a,pt[0]-fr[0],pt[1]-fr[1],'b' if t<.8 else 'e')
    for dx in (0,1):                                 # empunhadura
        for i in (-2,-1,0,1,2):put(a,g[0]+up[0]*i+fr[0]*(1.6-dx),g[1]+up[1]*i+fr[1]*(1.6-dx),'n' if dx else 'd')
    topo,base=pts[-1],pts[0]
    if mao is not None and puxa>0:
        traco(a,topo-fr,mao,'w');traco(a,base-fr,mao,'w')
    else:
        traco(a,topo-fr,base-fr,'w')
    if flecha:
        m=np.array(mao if mao is not None else g-fr*4,float);p2=g+fr*(9-puxa*2)
        traco(a,m,p2,'P');put(a,p2[0],p2[1],'w');put(a,p2[0]+fr[0],p2[1]+fr[1],'W');put(a,p2[0]+fr[0]*2,p2[1]+fr[1]*2,'v')
        put(a,m[0]-fr[0],m[1]-fr[1]-1,'R');put(a,m[0]-fr[0],m[1]-fr[1]+1,'R')
    return pts
BOTA=[".bBb..","bBBb..","bBBBb.","bBBBBb","nnnnnn"]
BASE=dict(bob=0,ux=0,hx=0,hy=0,eye='open',cabelo=0,pernas=((-3,0,0),(3,0,0)),quadril=0,
 arco=(9,-21),ang=8,puxa=0,mao=(3,-20),flecha=False,baixo=True,capa=0,aljava=True,deitado=None)
def camada(fn,*k,**kw):
    a=new();fn(a,*k,**kw);return a
def frame(**kw):
    P={**BASE,**kw};b=P['bob'];ux=P['ux'];a=new();qx=P['quadril'];hx=ux+P['hx'];hy=b+P['hy']
    # cabelo comprido nas costas
    v=new();X=hx-8;Y=-34+hy;s=P['cabelo']
    m=poly(v,[(X,Y-2),(X+8,Y-3),(X+7,Y+9),(X+4+s,Y+19),(X-2+s,Y+18),(X-3+s*.5,Y+8)],'F')
    t=(PY-Y)/19.;cx=X+s*t*t-1.2*t
    v[m&(PX<cx+1.2)]=ID['f'];v[m&(PX<cx-.9)]=ID['e'];v[m&(PX>cx+3.4)&(PX<cx+4.4)&(PY>Y+4)]=ID['f'];v[m&(PX>cx+5.6)]=ID['f']
    # aljava nas costas
    if P['aljava']:
        q=new();X2=ux-7;Y2=-31+b
        membro(q,(X2-1,Y2+1),(X2+4.5,Y2+13),4,'B','b')
        for i,c in enumerate('WRW'):put(q,X2-2+i,Y2-2+i%2,c);put(q,X2-2+i,Y2-1+i%2,'P')
        over(a,q,'K')
    over(a,v,'K')
    # pernas: (pé x, levanta, joelho)
    def perna(i,cl,es):
        fx,lv,jo=P['pernas'][i];l=new();anca=(ux+qx+(-2 if i==0 else 2),-17+b);pe=(fx,-4-lv);jl=((anca[0]+pe[0])/2+jo,(anca[1]+pe[1])/2-abs(jo)*.3)
        membro(l,anca,jl,4.4,cl,es);membro(l,jl,pe,3.8,cl,es)
        stamp(l,BOTA,round(fx)-2,-5-round(lv));return l
    over(a,perna(0,'a','z'),'K')
    # braço do arco (o de trás) e o arco
    g=np.array(P['arco'],float)+[0,b]
    ba=new();om=(ux+3,-28+b);membro(ba,om,(lerp(om[0],g[0],.55),lerp(om[1],g[1],.55)),3.4,'A','a');membro(ba,(lerp(om[0],g[0],.5),lerp(om[1],g[1],.5)),g,3,'b','n')
    stamp(ba,["sSS","sSS","tss"],round(g[0])-1,round(g[1])-1);over(a,ba,'K')
    mao=np.array(P['mao'],float)+[0,b]
    ar=camada(arco,g,P['ang'],P['puxa'],mao,P['flecha']);over(a,ar,'K')
    over(a,perna(1,'A','a'),'K')
    # túnica
    tr=new();m=poly(tr,[(ux-5,-30+b),(ux+5,-30+b),(ux+5.6+qx*.5,-20+b),(ux+6.2+qx,-14+b),(ux-5.6+qx,-14+b),(ux-5+qx*.5,-20+b)],'g')
    tr[m&(PX<ux-1.6)]=ID['G'];tr[m&(PX<ux-3.8)]=ID['D'];tr[m&(PX>ux+3.4)]=ID['l']
    e=m&~np.roll(m,-1,0);tr[e]=ID['y'];tr[e&(PX<ux-1)]=ID['o']
    z=m&(PY>-21+b)&(PY<-19+b);tr[z]=ID['b'];tr[z&(PX<ux-2)]=ID['n'];over(a,tr,'K')
    put(a,ux+2,-20+b,'Y');put(a,ux+2,-21+b,'y');put(a,ux+1,-27+b,'y');put(a,ux+2,-28+b,'y');put(a,ux+3,-27+b,'o')
    for i in range(7):put(a,ux-4+i,-29+b+i,'b' if i<5 else 'n')      # alça da aljava
    # cabeça
    over(a,camada(stamp,head(P['eye']),-9+hx,-47+hy),'K')
    # braço da frente (puxa a corda)
    na=new();om=(ux-3,-28+b);cot=((om[0]+mao[0])/2-(0 if P['baixo'] else 1),(om[1]+mao[1])/2+(3.2 if P['baixo'] else 2.4))
    membro(na,om,cot,3.8,'g','G');membro(na,cot,mao,3.2,'B','b');stamp(na,["SSs","SSs","sst"],round(mao[0])-1,round(mao[1])-1)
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
