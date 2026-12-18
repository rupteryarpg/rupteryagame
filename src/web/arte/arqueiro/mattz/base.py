# Ferramentas de pixel art do elfo: cores Endesga, contorno, cabeca do centauro, folhas do satiro.
import numpy as np;from PIL import Image,ImageFile;ImageFile.LOAD_TRUNCATED_IMAGES=True
import os,json,base64,io
AQUI=os.path.dirname(os.path.abspath(__file__));WEB=os.path.join(AQUI,'..','..','..')
_cache={}
def kit(arq,chave):
    if (arq,chave) not in _cache:
        s=open(os.path.join(WEB,arq)).read();i=s.find('"%s":{"w"'%chave)
        _cache[arq,chave],_=json.JSONDecoder().raw_decode(s,i+len(chave)+3)
    return _cache[arq,chave]
def anim(arq,chave,nome):
    d=kit(arq,chave)['anims'][nome]
    return np.array(Image.open(io.BytesIO(base64.b64decode(d['src'].split(',',1)[1]))).convert('RGBA')),d['w']
def hx(s):return np.array([int(s[i:i+2],16) for i in (0,2,4)]+[255],np.uint8)
def eq(f,c):c=hx(c);return (f[...,3]>0)&(f[...,0]==c[0])&(f[...,1]==c[1])&(f[...,2]==c[2])
def anyc(f,cs):
    m=np.zeros(f.shape[:2],bool)
    for c in cs:m|=eq(f,c)
    return m
def folha(an):
    a,W=anim('sprites-packs.js','w_satyr',an);return [a[:,i*W:(i+1)*W].copy() for i in range(a.shape[1]//W)]
OUTL='131313'
def opaco(f):return f[...,3]>0
def contorna(f,zona=None):
    """pixel vazio encostado (4-viz) em pixel opaco que nao e contorno vira contorno; contorno solto some."""
    op=opaco(f);ol=eq(f,OUTL);corpo=op&~ol;H,W=op.shape
    z=np.ones((H,W),bool) if zona is None else zona
    viz=np.zeros((H,W),bool)
    viz[1:]|=corpo[:-1];viz[:-1]|=corpo[1:];viz[:,1:]|=corpo[:,:-1];viz[:,:-1]|=corpo[:,1:]
    f[(~op)&viz&z]=hx(OUTL)
    corpo8=np.zeros((H,W),bool)
    for dy in (-1,0,1):
        for dx in (-1,0,1):
            corpo8|=np.roll(np.roll(corpo,dy,0),dx,1)
    f[ol&~corpo8&z]=0
    return f
def recolor(f,mapa,m=None):
    o=f.copy()
    for a,b in mapa.items():
        k=eq(f,a)
        if m is not None:k&=m
        o[k]=hx(b)
    return o
def cola(f,s,x,y):
    """cola s (RGBA) com canto em x,y por cima"""
    h,w=s.shape[:2];H,W=f.shape[:2]
    for j in range(h):
        for i in range(w):
            if s[j,i,3] and 0<=y+j<H and 0<=x+i<W:f[y+j,x+i]=s[j,i]
    return f
def tira(fr):return np.concatenate(fr,1)
def salva(fr,p):Image.fromarray(tira(fr) if isinstance(fr,list) else fr).save(p)
PAL={'#':'131313','2':'272727','3':'3d3d3d','5':'5d5d5d','d':'5d2c28','m':'8a4836','b':'bf6f4a','e':'e69c69','f':'f6ca9f','c':'c7cfdd','w':'ffffff','g':'92a1b9','G':'657392','o':'ed7614','O':'ffa214','Y':'ffc825','y':'ffeb57','r':'583828','n':'edab50','N':'f9e6cf','k':'391f21','v':'5ac54f','V':'33984b','u':'1e6f50','U':'134c4c','B':'0069aa','l':'0098dc','s':'424c6e','S':'2a2f4e','z':'1a1932','x':'f8f8f8','p':'5d2c28','R':'891e2b'}
INV={v:k for k,v in PAL.items()}
def ascii_(f):
    L=[]
    for row in f:
        L.append(''.join(INV.get('%02x%02x%02x'%tuple(p[:3]),'?') if p[3] else '.' for p in row))
    return '\n'.join(L)
def de_ascii(t):
    rows=[r for r in t.strip('\n').split('\n')];h=len(rows);w=max(len(r) for r in rows)
    f=np.zeros((h,w,4),np.uint8)
    for j,r in enumerate(rows):
        for i,ch in enumerate(r):
            if ch not in '. ':f[j,i]=hx(PAL[ch])
    return f
def limpa_ilhas(f,minimo=8):
    """apaga pedacos soltos pequenos (8-vizinhanca)"""
    op=f[...,3]>0;H,W=op.shape;lab=np.zeros((H,W),int);n=0;tam={}
    for y in range(H):
        for x in range(W):
            if op[y,x] and not lab[y,x]:
                n+=1;st=[(y,x)];lab[y,x]=n;c=0
                while st:
                    a,b=st.pop();c+=1
                    for dy in(-1,0,1):
                        for dx in(-1,0,1):
                            j,i=a+dy,b+dx
                            if 0<=j<H and 0<=i<W and op[j,i] and not lab[j,i]:lab[j,i]=n;st.append((j,i))
                tam[n]=c
    for k,c in tam.items():
        if c<minimo:f[lab==k]=0
    return f
def scale2x(a):
    """EPX: dobra o tamanho sem serrilhar diagonais"""
    H,W=a.shape[:2];o=np.zeros((H*2,W*2,4),np.uint8);k=lambda p:tuple(p)
    P=np.pad(a,((1,1),(1,1),(0,0)))
    for y in range(H):
        for x in range(W):
            p=P[y+1,x+1];A=P[y,x+1];B=P[y+1,x+2];C=P[y+1,x];D=P[y+2,x+1]
            e=[p,p,p,p]
            if k(C)==k(A) and k(C)!=k(D) and k(A)!=k(B):e[0]=A
            if k(A)==k(B) and k(A)!=k(C) and k(B)!=k(D):e[1]=B
            if k(D)==k(C) and k(D)!=k(B) and k(C)!=k(A):e[2]=C
            if k(B)==k(D) and k(B)!=k(A) and k(D)!=k(C):e[3]=D
            o[2*y,2*x],o[2*y,2*x+1],o[2*y+1,2*x],o[2*y+1,2*x+1]=e
    return o
def gira_px(a,graus,passo=8):
    """rotsprite simples: 8x com EPX, gira por vizinho, volta pelo pixel do meio de cada bloco (passo>8 tambem diminui)"""
    b=scale2x(scale2x(scale2x(a)))
    r=np.array(Image.fromarray(b).rotate(graus,resample=Image.NEAREST,expand=True))
    return r[passo//2::passo,passo//2::passo].copy()
