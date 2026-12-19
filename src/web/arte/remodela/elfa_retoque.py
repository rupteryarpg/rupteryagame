"""Retoque à mão da elfa remodelada, no desenho do Mattz Art (autor das artes do jogo). Medido no Knight, no Anão e no Viking:
- olho = duas barrinhas lado a lado, 2 px de altura: a branca (cinza claro em cima, branco embaixo) e a colorida (tom escuro em cima, claro embaixo),
  com um pixel escuro por cima da colorida; o olho da frente só mostra a barra colorida. Na elfa a cor é verde.
- sombra entre as sobrancelhas, nariz em claro+sombra entre os olhos, queixo mais estreito.
Braços com ombro arredondado e antebraço mais fino, mãos com dedos marcados, arco redesenhado com rampa própria de madeira e de ouro.
Entrada e saída: matriz de índices + paleta (ver remodela.py)."""
import numpy as np, math
from remodela import hexa
COR={'K':'131313','G':'33984b','g':'5ac54f','D':'1e6f50','d':'134c4c','Y':'ffeb57','y':'ffc825','o':'edab50','O':'e07438','S':'f6ca9f','s':'e69c69','t':'bf6f4a',
 'W':'ffffff','1':'ffeb57','2':'ffc825','3':'edab50','4':'e07438','n':'8a4836','N':'5d2c28','m':'391f21','c':'f9e6cf','x':'c7cfdd','u':'657392'}
# Sem capuz. Cabelo como a barba do Anão e do Viking: massas em três tons (1 luz, 2 meio, 3 sombra) separadas por linhas de divisão (4) que formam as mechas.
CABECA=(21,3,[
"....KKKKKKK....",
"..KK2111222KK..",
".K21114222333K.",
"K2211422223343K",
"K3214222223343K",
"K3224222223343K",
"K3242222322343K",
"K3224223S23S23K",
"SsK3423SKttKS3K",
"KSs324SxDSsDSsK",
".Ks324sWgSsgSsK",
".K3224sSSstSSsK",
".K32243ssSSsK..",
".K322434KKKKK.."])
# cabelo que desce por trás da orelha até a mecha solta nas costas
CABELO_ATRAS=[(9,19,"K3"),(10,18,"K23"),(11,18,"K32"),(12,17,"K232"),(13,16,"K2322"),(14,16,"K23223"),(15,15,"K232232"),(16,15,"K2322322")]
# (linha, coluna inicial, pixels). Braço que puxa a corda: cotovelo redondo atrás, antebraço afinando até o punho, três dedos na corda.
# Braço do arco: ombro arredondado, bracelete com duas faixas de ouro, punho fechado na empunhadura. Depois o peito e o cinto.
FAIXAS=[
 (17,22,"KggGGKKKKKKSSK"),
 (18,22,"KgGGGytnnySSSsK"),
 (19,22,"KGGDDonNNostst"),
 (20,22,"KDDdKKKKKKKssKGggGGytnnySSSs"),
 (21,23,"KKKDGGgGGGDDKGGGDDonNNoStSt"),
 (22,24,"KDDGGGyGGDdDDDDdKKKKKKssst"),
 (23,24,"KdDGGGyGGDdKKKKK......KKKK"),
 (24,25,"KNnnnynnNNK")]
def arco(e,ix):
    """arco em D: madeira com luz em cima e sombra embaixo, pontas e faixas da empunhadura em ouro"""
    pts=[]
    for k in range(200):
        t=k/199;y=2+33*t;x=42+8.2*math.sin(math.pi*t)**.75;pts.append((int(round(x)),int(round(y)),t))
    feito=set()
    for x,y,t in pts:
        if (x,y) in feito:continue
        feito.add((x,y))
        if t<.05 or t>.95:a,b='y','o'                      # pontas de ouro
        elif abs(t-.5)<.07:a,b='m','m'                      # empunhadura de couro
        elif abs(t-.5)<.1:a,b='y','o'                       # faixas de ouro
        elif t<.5:a,b='N','t' if t<.3 else 'n'              # ramo de cima: lado de fora pega luz
        else:a,b='m','N' if t>.7 else 'n'                   # ramo de baixo: mais escuro
        e[y,x]=ix[a];e[y,x+1]=ix[b]
def linha(e,p,q,c):
    p=np.array(p,float);q=np.array(q,float);n=int(max(abs(q-p)))*2+1
    for k in range(n+1):
        x,y=p+(q-p)*k/n;e[int(round(y)),int(round(x))]=c
def retoca(e,pal):
    pal=[tuple(c) for c in pal]
    for h in COR.values():
        if tuple(hexa(h)) not in pal:pal.append(tuple(hexa(h)))
    ix={k:pal.index(tuple(hexa(h))) for k,h in COR.items()};e=e.copy();K=ix['K']
    # 1. cabelo solto atrás: os tons de pele que a redução pôs ali viram loiro
    troca={ix['S']:ix['Y'],ix['c']:ix['Y'],ix['s']:ix['y'],ix['t']:ix['o']}
    for y in range(15,25):
        for x in range(8,22):
            if e[y,x] in troca:e[y,x]=troca[e[y,x]]
    # 2. pontos amarelos soltos na roupa: só fica o ouro que forma uma linha
    am={ix['Y'],ix['y'],ix['o']}
    for _ in range(2):
        for y in range(24,e.shape[0]-1):
            for x in range(22,e.shape[1]-1):
                if e[y,x] in am:
                    viz=[e[y-1,x],e[y+1,x],e[y,x-1],e[y,x+1]]
                    if sum(v in am for v in viz)<2:
                        outros=[v for v in viz if v>=0 and v not in am and v!=K]
                        e[y,x]=max(set(outros),key=outros.count) if outros else ix['D']
    # 3. limpa o lado do arco e redesenha arco, flecha, braços, mãos e peito
    e[0:24,36:]=-1;e[24:37,38:]=-1
    novo=np.zeros(e.shape,bool);antes=e.copy()
    arco(e,ix)
    for x in range(36,52):e[19,x]=ix['c']                  # flecha
    for x,y,c in ((52,18,'x'),(52,19,'x'),(52,20,'u'),(53,19,'x'),(54,19,'u'),(37,18,'W'),(38,18,'x')):e[y,x]=ix[c]
    for y,x,r in FAIXAS:
        for i,c in enumerate(r):
            if c!='.':e[y,x+i]=ix[c]
    x0,y0,rows=CABECA
    for j,r in enumerate(rows):
        for i,c in enumerate(r):
            if c!='.':e[y0+j,x0+i]=ix[c]
    for y,x,r in CABELO_ATRAS:
        for i,c in enumerate(r):e[y,x+i]=ix[c]
    # mecha solta nas costas: mechas em diagonal, com luz, meio, sombra e linha de divisão (como a barba do Anão)
    loiro={ix[k] for k in 'Yyo1234'}
    for y in range(9,26):
        for x in range(8,23):
            if e[y,x] in loiro:
                v=int(x+y*.8)%7;e[y,x]=ix['4' if v==0 else '1' if v==1 else '3' if v>=5 else '2']   # mecha larga: divisão, luz, meio, sombra
    # contorno preto só em volta do que foi redesenhado
    novo=(e!=antes)&(e>=0);m=e>=0;r=np.zeros_like(m)
    r[1:]|=novo[:-1];r[:-1]|=novo[1:];r[:,1:]|=novo[:,:-1];r[:,:-1]|=novo[:,1:];e[r&~m]=K
    # corda: fina e sem contorno, das pontas do arco até a mão que puxa
    linha(e,(42,3),(36,17),ix['x']);linha(e,(43,35),(36,21),ix['x'])
    return e,np.array(pal,np.uint8)
