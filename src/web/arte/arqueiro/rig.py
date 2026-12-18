import numpy as np, math
from PIL import Image
W,H,AX,FOOT=112,96,56,84
PAL={'K':'131313','W':'ffffff','w':'c7cfdd','v':'92a1b9','u':'657392','U':'424c6e',
'Y':'ffeb57','y':'ffc825','o':'ffa214','O':'ed7614','q':'8a4836',
'H':'bf6f4a','h':'8a4836','j':'5d2c28','J':'391f21',
'S':'f6ca9f','s':'e69c69','t':'bf6f4a',
'l':'99e65f','g':'5ac54f','G':'33984b','D':'1e6f50','E':'134c4c',
'P':'f9e6cf','k':'391f21'}
CH=['.']+list(PAL); ID={c:i for i,c in enumerate(CH)}
RGB=np.array([[0,0,0,0]]+[[int(PAL[c][i:i+2],16) for i in (0,2,4)]+[255] for c in CH[1:]],np.uint8)
def new(): return np.zeros((H,W),np.uint8)
def put(a,x,y,c):
    x=int(round(x))+AX;y=int(round(y))+FOOT
    if 0<=x<W and 0<=y<H:a[y,x]=ID[c]
def stamp(a,rows,x,y,flip=False):
    for j,r in enumerate(rows):
        if flip:r=r[::-1]
        for i,c in enumerate(r):
            if c not in '. ':put(a,x+i,y+j,c)
YY,XX=np.mgrid[0:H,0:W]; PX=XX-AX+.5; PY=YY-FOOT+.5
def inside(pts):
    m=np.zeros((H,W),bool);n=len(pts)
    for i in range(n):
        x1,y1=pts[i];x2,y2=pts[(i+1)%n]
        c=((y1>PY)!=(y2>PY)); 
        if y1!=y2:m^=c&(PX<(x2-x1)*(PY-y1)/(y2-y1)+x1)
    return m
def poly(a,pts,c,clip=None):
    m=inside(pts)
    if clip is not None:m&=clip
    a[m]=ID[c];return m
def ring(m):
    r=np.zeros_like(m);r[1:]|=m[:-1];r[:-1]|=m[1:];r[:,1:]|=m[:,:-1];r[:,:-1]|=m[:,1:];return r&~m
def over(base,lay,line=None,only=None):
    m=lay>0
    if line:
        r=ring(m)&(base>0)
        if only is not None:r&=only
        base[r]=ID[line]
    base[m]=lay[m]
def img(a):return Image.fromarray(RGB[a],'RGBA') if 0 else Image.fromarray(RGB[a])
def finish(a):
    r=ring(a>0);a=a.copy();a[r]=ID['K'];return a
