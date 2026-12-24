"""Folha para conferir: python3 -I arte/gente/prova.py saida.png [nomes]   cada morador parado, andando e trabalhando, com o contorno do jogo."""
import sys,os
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQUI,os.path.join(AQUI,'..')]
from corpo import *; from quests import QUESTS; from dino import tri,gato; from contorno import contorno
sys.path.insert(0,AQUI); from exporta import poses,QUEM,GENTE      # o exporta daqui, não o dos pets; GENTE já vem com os vestidos
from presos import PRESOS
GENTE={**GENTE,**QUESTS,**PRESOS,'tri':tri,'gato':gato}; img=lambda x:x.img() if hasattr(x,'img') else x
from PIL import Image
nomes=sys.argv[2:] or list(GENTE); Z=4; ims=[]
for n in nomes:
    L=[contorno(img(GENTE[n](poses(n,k)[i]))) for k,I in (('p',(0,6)),('a',range(8)),('f',(4,12))) if k in QUEM[n][0] or k=='p' for i in I]      # as mesmas poses que vão para o jogo
    b=[x.getbbox() for x in L]; x0,y0,x1,y1=min(q[0] for q in b),min(q[1] for q in b),max(q[2] for q in b),max(q[3] for q in b)
    S=Image.new('RGBA',((x1-x0+3)*len(L),y1-y0+3))
    for k,x in enumerate(L): S.paste(x.crop((x0,y0,x1,y1)),(k*(x1-x0+3),0))
    ims.append(S.resize((S.width*Z,S.height*Z),0))
w=max(i.width for i in ims); cols=2; ch=max(i.height for i in ims); R=-(-len(ims)//cols)
S=Image.new('RGBA',(w*cols,sum(max(i.height for i in ims[r*cols:r*cols+cols]) for r in range(R))),(70,74,90,255)); y=0
for r in range(R):
    g=ims[r*cols:r*cols+cols]
    for c,i in enumerate(g): S.alpha_composite(i,(c*w,y+max(k.height for k in g)-i.height))
    y+=max(i.height for i in g)
S.convert('RGB').save(sys.argv[1]); print(S.size)
