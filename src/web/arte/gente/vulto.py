"""Corpo com peso, no traço dos heróis: pernas afastadas com joelho, braço com volume, tronco virado para a frente do passo e mapas desenhados
pixel a pixel. Quem usa são os moradores refeitos em 24/12/2026 (moradores.py). Luz de cima e da esquerda; tons sempre do escuro ao claro.
Os olhos são os do Cavaleiro e do Viking: branco e íris no olho de perto, só a íris no de longe, dois pixels de altura, sobrancelha escura."""
from corpo import *
def mapa(T,m,x,y,P=None,verga=0):
    """carimba um mapa; `verga` inclina as linhas de cima quando o corpo respira (0 a 2 px)"""
    x,y=round(x),round(y); n=len(m)
    for j,l in enumerate(m):
        d=round(verga*(1-j/max(1,n-1))) if verga else 0
        for i,c in enumerate(l):
            if c not in ' .': T.p(x+i+d,y+j,c)
def tom4(r):
    return lambda f,k:r[0] if k<-.62 or f<.06 else r[1] if k<-.12 else r[3] if .1<k<.62 and f<.8 else r[2]
def passo2(P,abre=(7,6),x=1):
    """pés: parado, afastados; andando, os do passo"""
    return [(-abre[0],0),(abre[1],0)] if P.modo!='anda' else [(p[0]*x,p[1]) for p in P.pes]
BOTA_E=['..321..','..221..','.3210..','32110..','211100.']     # de perto, ponta para a esquerda
BOTA_D=['..321..','..321..','..3221.','.012321','.001112']     # ponta para a direita
BOTA_P=['..321..','..321.2','..32221','.012210','.0011..']     # calcanhar no chão, ponta erguida: bate o pé
def perna2(T,P,q,pe,r,bota,perto,larg=(5.8,4.8,3.6),l=None,mapa_bota=None,cano=0):
    l=l or ((5.9,5.7) if P.modo=='anda' else (5.05,4.95))     # parado, a perna fica quase reta e só dobra quando o corpo baixa
    x,y=BX+pe[0],CH+pe[1]; anda=P.modo=='anda'; lado=1 if anda or not perto else -1
    tn=(x,y-4.4); j=junta(q,tn,l[0],l[1],lado); f=tom4(r); T.traco([q,j,tn],list(larg),f)
    m=mapa_bota or (BOTA_D if anda or not perto else BOTA_E); mapa(T,[''.join(bota[int(c)] if c.isdigit() else c for c in s) for s in m],x-3.5,y-len(m))
    for c in range(cano): 
        for i in range(-2,3): T.p(round(x+i),round(y-len(m)-c),bota[2] if i<0 else bota[1] if i<2 else bota[0])
    return j
def sobre(T,S,c='K'):
    """cola a peça S por cima de T com 1 px escuro onde as duas se encostam: mão, pão e perna da frente não se misturam com o que está atrás"""
    for (x,y) in list(S.d):
        for i,j in ((1,0),(-1,0),(0,1),(0,-1)):
            if (x+i,y+j) not in S.d and (x+i,y+j) in T.d: T.d[x+i,y+j]=c
    T.d.update(S.d)
def braco2(T,o,m,r,larg=(5.2,4.4,3.4),l=(5.4,5.2),lado=-1):
    j=junta(o,m,l[0],l[1],lado); T.traco([o,j,m],list(larg),tom4(r)); return j
MAO=['.21.','3221','2211','.10.']
def mao(T,m,p,mp=MAO): mapa(T,[''.join(p[int(c)] if c.isdigit() else c for c in s) for s in mp],m[0]-2,m[1]-1)
def olhos(T,x,y,P,iris,claro,pele,sobr='B',branco='W'):
    """x,y: canto do branco do olho de perto. iris: tom escuro em cima, `claro` embaixo; pele: tom de sombra que fecha o olho na piscada"""
    for i in (0,1): T.p(x+i,y-1,sobr)
    T.p(x+4,y-1,sobr)
    if P.pisca:
        for i in (0,1,4): T.p(x+i,y,pele); T.p(x+i,y+1,sobr)
    else: T.p(x,y,'l'); T.p(x,y+1,branco); T.p(x+1,y,iris); T.p(x+1,y+1,claro); T.p(x+4,y,iris); T.p(x+4,y+1,claro)
def verga(P): return 0 if P.modo!='anda' else 1      # parado o corpo não entorta; andando, 1 px à frente o tempo todo
def nuca(T,x,y,r,n=3,larg=5):
    """pescoço: `n` linhas a partir de y, sombra embaixo do queixo"""
    for j in range(n):
        for i in range(larg): T.p(round(x)+i,round(y)+j,r[0] if j==0 or i==0 else r[1] if i<larg-1 else r[2])
import json
MOLDES=json.load(open(os.path.join(AQUI,'moldes.json')))
def molde(T,P,nome,calca,bota,longe=None,cano=None,tanga=None,x=0,passada=1,sobe=0):
    """As pernas do herói `nome` andando, pixel a pixel, na cor do morador. calca, bota, longe (bota de trás) e cano: quatro tons, do escuro ao claro; tanga: três.
    passada < 1 junta os pés (só para quem tem saia ou casaco comprido, que cobre a calça). sobe: corta as linhas de cima."""
    q=MOLDES[nome]['q'][P.k]; longe=longe or bota; cano=cano or bota; tanga=tanga or calca[:3]; C={}
    for i in range(4): C['abcd'[i]]=calca[i]; C['efgh'[i]]=bota[i]; C['EFGH'[i]]=longe[i]; C['ijkl'[i]]=cano[i]
    for i in range(3): C['mno'[i]]=tanga[i]
    C['K']='k'
    for bl in ('EFGH','efgh'):
        xs=[c for l in q for c,v in enumerate(l) if v in bl]; m=sum(xs)/max(1,len(xs))-14; d=round(m*(passada-1))
        for r,l in enumerate(q):
            for c,v in enumerate(l):
                if v in bl and r>=sobe: T.p(22+x+c+d,40+r,C[v])
    for r,l in enumerate(q):
        for c,v in enumerate(l):
            if v!='.' and v not in 'EFGHefgh' and r>=sobe and (passada==1 or v not in 'abcdK'): T.p(22+x+c,40+r,C[v])
def solto(T,m,x,y,P,forca=2.4,atraso=.55,voltas=1):
    """pano comprido preso em cima: cada linha chega depois da de cima, como a capa do Cavaleiro; quanto mais baixa, mais longe vai. A linha anda inteira, nada ferve."""
    n=len(m)
    for j,l in enumerate(m):
        f=j/max(1,n-1); d=round(-forca*f**1.3*(.5+.5*math.sin(2*math.pi*(P.onda*voltas-f*atraso)))-(.6*f if P.modo=='anda' else 0))
        for i,c in enumerate(l):
            if c not in ' .': T.p(round(x)+i+d,round(y)+j,c)
def assenta(T,y,fica='kWYQ'):
    """do queixo para baixo, ponto solto (sem vizinho da mesma cor) vira a cor mais comum em volta: menos ruído, como nos heróis. Duas passadas."""
    for _ in range(2):
        d=dict(T.d)
        for (x,yy),c in d.items():
            if yy<y or c in fica: continue
            v=[d.get((x+i,yy+j)) for i in (-1,0,1) for j in (-1,0,1) if i or j]; v=[u for u in v if u]
            if c in v or len(v)<4: continue
            T.d[x,yy]=max(sorted(set(v)),key=v.count)
    # luz em planos: ilha de 1 ou 2 px da mesma cor também some
    visto=set()
    for q0,c in list(T.d.items()):
        if q0 in visto or q0[1]<y or c in fica: continue
        pil=[q0]; ilha=[]; visto.add(q0)
        while pil:
            x,yy=pil.pop(); ilha.append((x,yy))
            for i in (-1,0,1):
                for j in (-1,0,1):
                    k=(x+i,yy+j)
                    if k not in visto and T.d.get(k)==c: visto.add(k); pil.append(k)
        if len(ilha)<3:
            v=[T.d.get((x+i,yy+j)) for x,yy in ilha for i in (-1,0,1) for j in (-1,0,1)]; v=[u for u in v if u and u!=c]
            if len(v)>=5:
                m=max(sorted(set(v)),key=v.count)
                for k in ilha: T.d[k]=m
    return T
