import sys;import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from base import *;from cab import cabeca
HEAD=cabeca();FECHA=cabeca(True)
# olhos da cabeca do centauro: brancos em x 11 e 17 (linha 12) -> centro 14, linha 12
HC=(14,12)
CABELO=['272727','3d3d3d','5d5d5d'];CHIFRE=['5d2c28','8a4836','bf6f4a'];PELE=['f6ca9f','e69c69','bf6f4a']
TOPO=['ffffff','c7cfdd','92a1b9','657392','583828','f8f8f8','ed7614','ffa214','ffc825']
def acha_cabeca(f,ref,rex,rey):
    T=ref[rey-14:rey+8,rex-12:rex+8];m=anyc(T,CABELO+CHIFRE);best=None
    for dy in range(-8,24):
        for dx in range(-10,10):
            y0,x0=rey-14+dy,rex-12+dx
            if y0<0 or x0<0:continue
            R=f[y0:y0+T.shape[0],x0:x0+T.shape[1]]
            s=int((m&(R[...,:3]==T[...,:3]).all(-1)&(R[...,3]>0)).sum())
            if best is None or s>best[0]:best=(s,rex+dx,rey+dy)
    return best[1],best[2]
def olhos(f):
    ys,xs=np.nonzero(eq(f,'f8f8f8'));return (int(xs.mean()),int(ys.mean())) if len(xs) else None
def troca_cabeca(f,eye):
    ex,ey=eye;o=f.copy();H,W=f.shape[:2]
    Y,X=np.mgrid[0:H,0:W]
    zona=(Y<ey+8)&(X>ex-30)&(X<ex+14)
    caixa=(Y>=ey-12)&(Y<=ey+9)&(X>=ex-10)&(X<=ex+8)
    apaga=zona&anyc(f,CHIFRE+CABELO)|caixa&anyc(f,PELE+CABELO)
    o[apaga]=0
    o=cola(o,HEAD,ex-HC[0],ey-HC[1])
    topo=zona&anyc(f,TOPO)&~caixa
    o[topo]=f[topo]
    return contorna(o,zona)
if __name__=='__main__':
    out=[]
    for an,q in [('idle',0),('attack',3),('walk',2)]:
        f=folha(an)[q];out.append(troca_cabeca(f,olhos(f)))
    salva(out,'/tmp/t1.png')

ARCO={'ed7614':'8a4836','ffa214':'bf6f4a','ffc825':'edab50'}
PANO=['c7cfdd','92a1b9','657392','ffffff']
PELO=['5d2c28','8a4836','bf6f4a','583828']
CASCO=['272727','3d3d3d','5d5d5d']
TUN={'f6ca9f':'33984b','e69c69':'33984b','bf6f4a':'1e6f50','8a4836':'134c4c','5d2c28':'134c4c'}
SAIA={'ffffff':'5ac54f','c7cfdd':'33984b','92a1b9':'1e6f50','657392':'134c4c'}
CALCA={'bf6f4a':'657392','8a4836':'424c6e','5d2c28':'2a2f4e','583828':'2a2f4e'}
BOTA={'bf6f4a':'8a4836','8a4836':'5d2c28','5d2c28':'391f21','583828':'391f21','5d5d5d':'8a4836','3d3d3d':'5d2c28','272727':'391f21'}
def pano(f,eye):
    ex,ey=eye;H,W=f.shape[:2];Y,X=np.mgrid[0:H,0:W]
    m=anyc(f,PANO[:3])&(Y>ey+12)&(X>ex-16)&(X<ex+10)
    ys,xs=np.nonzero(m);return xs.min(),ys.min(),xs.max(),ys.max()
def veste(f,eye,P):
    """f original; devolve elfo"""
    ex,ey=eye;H,W=f.shape[:2];Y,X=np.mgrid[0:H,0:W]
    lx0,ly0,lx1,ly1=pano(f,eye)
    o=f.copy()
    # cabeca: apaga chifres, cabelo, barba e rosto
    zona=(Y<ey+8)&(X>ex-30)&(X<ex+14)
    caixa=(Y>=ey-12)&(Y<=ey+9)&(X>=ex-10)&(X<=ex+8)
    o[zona&anyc(f,CHIFRE+CABELO)|caixa&anyc(f,PELE+CABELO)]=0
    # tunica no tronco
    tronco=(Y>=ey+6)&(Y<=ly0+P.get('cint',1))&(X>=lx0-P.get('esq',1))&(X<=lx1+P.get('dir',1))
    bar=tronco&anyc(f,CABELO)
    vazio=tronco&(o[...,3]==0)&(Y>ey+7)
    o=recolor(o,TUN,tronco&anyc(f,PELE+['8a4836','5d2c28']))
    o[bar|vazio]=hx('33984b')
    # alca da aljava: do ombro esquerdo (da tela) ao quadril direito
    x0,y0,x1,y1=lx0-1,ey+7,lx1,ly0-1
    for t in np.linspace(0,1,80):
        x=int(round(x0+(x1-x0)*t));y=int(round(y0+(y1-y0)*t))
        if tronco[y,x] and anyc(o[y:y+1,x:x+1],list(TUN.values())+['33984b'])[0,0]:
            o[y,x]=hx('5d2c28')
            if tronco[y-1,x] and anyc(o[y-1:y,x:x+1],['33984b','1e6f50','134c4c'])[0,0]:o[y-1,x]=hx('8a4836')
    # saia (o pano vira barra da tunica) e cinto
    o=recolor(o,SAIA,anyc(f,PANO[:3])&(Y>ey+12)&(X>ex-16)&(X<ex+10))
    for x in range(lx0,lx1+1):
        col=np.nonzero(anyc(f[:,x:x+1],PANO[:3])[:,0]&(np.arange(H)>ey+12))[0]
        if len(col):
            y=col.min();o[y,x]=hx('ffc825' if abs(x-(lx0+lx1)//2-1)<=1 and P.get('fivela',1) else '5d2c28')
            if y-1>ey+8 and o[y-1,x,3] and not eq(o[y-1:y,x:x+1],OUTL)[0,0]:o[y-1,x]=hx('8a4836')
    # pernas: pelo vira calca, casco vira bota, canela de baixo vira bota
    abaixo=(Y>=ly0)
    rabo=abaixo&(X<=lx0-P.get('rabo',2))&(Y<=ly0+P.get('rabo_h',11))&anyc(f,PELO)
    if 'rabo_poly' in P:
        from PIL import ImageDraw
        mk=Image.new('L',(W,H));ImageDraw.Draw(mk).polygon([(ex+a,ey+b) for a,b in P['rabo_poly']],fill=1)
        rabo=(np.array(mk)>0)&anyc(f,PELO)
    o[rabo]=0
    perna=abaixo&anyc(f,PELO)&~rabo
    pe=Y>=81-P.get('cano',6)
    o=recolor(o,BOTA,perna&pe|abaixo&anyc(f,CASCO))
    o=recolor(o,CALCA,perna&~pe)
    # cabeca nova por cima, depois o que estava na frente
    o=cola(o,FECHA if P.get('fechado') else HEAD,ex-HC[0],ey-HC[1])
    topo=zona&anyc(f,TOPO)&~caixa
    o[topo]=f[topo]
    arco=anyc(f,list(ARCO))&(o[...,:3]==f[...,:3]).all(-1)&(o[...,3]>0)
    o=recolor(o,ARCO,arco)
    return limpa_ilhas(contorna(o))
REF=folha('idle')[0];REYE=(50,38)
def eye_de(f):
    e=olhos(f);return e if e else acha_cabeca(f,REF,*REYE)
