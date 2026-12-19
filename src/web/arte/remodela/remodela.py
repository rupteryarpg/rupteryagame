"""Remodela uma ilustração em pixel art fina para o padrão do jogo: pixel grosso, poucos tons da paleta do jogo, contorno preto.
Uso como módulo: sprite=remodela(caminho, altura_em_pixels, paleta_do_personagem)."""
import numpy as np, cv2
from PIL import Image
PRETO='131313'
def lab(rgb):return cv2.cvtColor(np.asarray(rgb,np.uint8).reshape(1,-1,3),cv2.COLOR_RGB2LAB).reshape(-1,3).astype(np.float32)
def hexa(h):return [int(h[i:i+2],16) for i in (0,2,4)]
def recorta(im,tol=30,bolsao=40,liso=(5,26),loiro=None):
    """separa o personagem do fundo liso: só o fundo ligado à borda sai (branco e cinza de dentro ficam)"""
    a=np.asarray(im.convert('RGB'));h,w,_=a.shape;m=np.zeros((h+2,w+2),np.uint8);b=a.copy()
    for x,y in [(0,0),(w-1,0),(0,h-1),(w-1,h-1),(w//2,0),(w//2,h-1),(0,h//2),(w-1,h//2)]:
        cv2.floodFill(b,m,(x,y),(255,0,255),(tol,)*3,(tol,)*3,cv2.FLOODFILL_FIXED_RANGE|(255<<8)|cv2.FLOODFILL_MASK_ONLY)
    fg=m[1:-1,1:-1]==0
    # bolsões de fundo presos dentro do desenho (entre o arco e a corda, entre as pernas): mesma cor do fundo, área grande
    cor=np.median(a[:6,:6].reshape(-1,3),axis=0);igual=(np.abs(a.astype(int)-cor).sum(2)<tol*.9)&fg
    n,rot,st,_=cv2.connectedComponentsWithStats(igual.astype(np.uint8),connectivity=4)
    for i in range(1,n):
        if st[i,cv2.CC_STAT_AREA]>=bolsao:fg[rot==i]=False
    fg=cv2.morphologyEx(fg.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8)).astype(bool)
    if liso:a=cv2.pyrMeanShiftFiltering(a,liso[0],liso[1])   # achata o sombreado fino em blocos de cor
    if loiro:   # cabelo loiro claro cai na cor da pele: puxa os amarelos para o amarelo vivo antes de escolher a cor
        h=cv2.cvtColor(a,cv2.COLOR_RGB2HSV).astype(np.float32);m=(h[...,0]>=loiro[0])&(h[...,0]<=loiro[1])&(h[...,2]>120)
        h[...,1]=np.where(m,np.clip(h[...,1]*2.1+25,0,255),h[...,1]);a=cv2.cvtColor(h.astype(np.uint8),cv2.COLOR_HSV2RGB)
    return a,fg
def reduz(a,fg,alto,paleta,escuro=1.0,cobre=.42,caixa=None):
    """a: RGB, fg: máscara. Cada pixel do sprite vira a cor mais votada da paleta na sua célula; tons escuros valem mais (seguram as linhas)."""
    ys,xs=np.nonzero(fg);x0,x1,y0,y1=(xs.min(),xs.max()+1,ys.min(),ys.max()+1) if caixa is None else caixa
    s=(y1-y0)/alto if np.isscalar(alto) and alto>3 else alto   # alto pequeno = já é o tamanho da célula
    pal=np.array([hexa(c) for c in paleta],np.uint8);pl=lab(pal);peso=np.where(pl[:,0]<70,escuro,1.).astype(np.float32)
    rec=a[y0:y1,x0:x1];f=fg[y0:y1,x0:x1];L=cv2.cvtColor(rec,cv2.COLOR_RGB2LAB).astype(np.float32)
    d=((L[:,:,None,:]-pl[None,None])**2*np.array([.6,1.5,1.5],np.float32)).sum(3);idx=d.argmin(2)
    H=int(np.ceil((y1-y0)/s));W=int(np.ceil((x1-x0)/s));out=np.full((H,W),-1,int)
    for j in range(H):
        for i in range(W):
            ya,yb=int(j*s),max(int(j*s)+1,int((j+1)*s));xa,xb=int(i*s),max(int(i*s)+1,int((i+1)*s));c=f[ya:yb,xa:xb]
            if c.mean()<cobre:continue
            v=np.bincount(idx[ya:yb,xa:xb][c],minlength=len(pal)).astype(np.float32)*peso;out[j,i]=v.argmax()
    return out,pal,s
def contorna(out,pal):
    m=out>=0;r=np.zeros_like(m);r[1:]|=m[:-1];r[:-1]|=m[1:];r[:,1:]|=m[:,:-1];r[:,:-1]|=m[:,1:];r&=~m
    k=[i for i,c in enumerate(pal) if tuple(c)==tuple(hexa(PRETO))][0];o=out.copy();o[r]=k;return o
def rgba(out,pal):
    a=np.zeros(out.shape+(4,),np.uint8);m=out>=0;a[m,:3]=pal[out[m]];a[m,3]=255;return a
def remodela(caminho,alto,paleta,borda=1,loiro=None,**k):
    a,fg=recorta(Image.open(caminho),loiro=loiro);out,pal,s=reduz(a,fg,alto,paleta,**k)
    out=limpa(np.pad(out,borda,constant_values=-1));return contorna(out,pal),pal,s
def limpa(out,voltas=2):
    """tira pixels soltos: quem não tem nenhum vizinho da mesma cor vira a cor mais comum ao redor"""
    for _ in range(voltas):
        o=out.copy();H,W=out.shape
        for y in range(1,H-1):
            for x in range(1,W-1):
                c=out[y,x]
                if c<0:continue
                viz=[out[y-1,x],out[y+1,x],out[y,x-1],out[y,x+1]]
                if c not in viz:
                    cores=[v for v in viz if v>=0]
                    if cores:o[y,x]=max(set(cores),key=cores.count)
        out=o
    return out
# Paletas por personagem: só cores da paleta do jogo, poucos tons por material.
ELFA=[PRETO,'391f21','5d2c28','8a4836','bf6f4a',          # couro e madeira
 'e69c69','f6ca9f','f9e6cf',                              # pele
 'ffeb57','ffc825','edab50',                              # cabelo loiro e dourados
 '134c4c','1e6f50','33984b','5ac54f',                     # capa e túnica
 '657392','c7cfdd','ffffff']                              # ponta da flecha e penas
GOBLIN=[PRETO,'391f21','5d2c28','8a4836','bf6f4a',
 '134c4c','1e6f50','33984b','5ac54f','99e65f',
 '424c6e','657392','92a1b9','c7cfdd','ffeb57','c64524','f9e6cf']
