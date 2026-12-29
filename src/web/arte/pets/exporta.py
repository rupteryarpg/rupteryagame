"""Folhas dos pets no jogo: python3 -I arte/pets/exporta.py      gera ../../sprites-pets.js (petsKit)
  pixel.py     paleta Endesga 64 e pincéis
  fenix.py     a fênix · filhote.py  a cria do Cérbero
  bichos.py    esqueleto dos quatro patas · fichas.py  medidas, cores e cabeça de cada um
  soltos.py    corvo, coruja, morcego, dragão, fogo-fátuo, olho, gosma e serpente
  missao.py    lebre, mariposa e camaleão, da missão do nível 10
  novos.py     os da lista de 29/12/2026 (30 pets do Incomum ao Raro)
Cada quadro é desenhado por peças (asa, pena, cauda, perna), no mesmo pixel dos heróis: escala 1,3, contorno de arte/contorno.py."""
import sys,os,json
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQUI,os.path.join(AQUI,'..')]
from PIL import Image
import numpy as np
from contorno import contorno,webp
import fenix as X, filhote as F, bichos as B, soltos as S, missao as Z, novos as V
from fichas import FICHAS
def tira(qs):
    w,h=qs[0].size; q=[contorno(x) for x in qs]
    for i,x in enumerate(q):
        a=np.asarray(x)[...,3]; assert not(a[0].any() or a[-1].any() or a[:,0].any() or a[:,-1].any()),'encosta na borda %d'%i
    # corta a sobra igual de todos os quadros; dx e dy guardam o canto
    bb=[x.getbbox() for x in q]; x0,y0,x1,y1=min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb)
    s=Image.new('RGBA',((x1-x0)*len(q),y1-y0))
    for i,x in enumerate(q): s.paste(x.crop((x0,y0,x1,y1)),(i*(x1-x0),0))
    return {'n':len(q),'w':x1-x0,'h':y1-y0,'dx':x0,'dy':y0,'src':webp(s)}
def quatro(id):
    f=FICHAS[id]
    if 'asa' in f: return {'ax':B.BX,'foot':B.CH-14,'voa':1,'anims':{'voo':[B.voa(f,i) for i in range(16)],'voo_pisca':[B.voa(f,i,pisca=True) for i in range(16)]}}
    r={'corre':[B.corre(f,i) for i in range(8)],'trote':[B.trote(f,i) for i in range(8)],'parado':[B.parado(f,i,pisca=i==22) for i in range(24)],'senta':[B.senta(f,i,pisca=i==22) for i in range(24)],'salto':[B.salto(f,i) for i in range(8)]}
    if f.get('casca') or f.get('casco'): del r['senta']
    return {'ax':B.BX,'foot':B.CH,'anims':r}
FAZ={'fenix':lambda:{'ax':X.BX-2,'foot':X.BY,'voa':1,'anims':{'voo':[X.quadro(i/2) for i in range(16)],'voo_pisca':[X.quadro(i/2,pisca=True) for i in range(16)],'pena':[X.pluma(i) for i in range(8)]}},
 'cerbero':lambda:{'ax':F.BX,'foot':F.CH,'anims':{'corre':[F.corre(i) for i in range(8)],'trote':[F.trote(i) for i in range(8)],'parado':[F.parado(i,pisca=i==22) for i in range(24)],
   'senta':[F.sentado(i,pisca=i==22) for i in range(24)],'late':[F.late(i) for i in range(10)],'salto':[F.susto(i) for i in range(6)]}},
 **{k:(lambda k=k:quatro(k)) for k in FICHAS},**S.FAZ,**Z.FAZ,**V.FAZ}
def folhas(quais=None): return {k:FAZ[k]() for k in (quais or FAZ)}
if __name__=='__main__':
    k={n:{**d,'scale':1.3,'anims':{a:tira(q) for a,q in d['anims'].items()}} for n,d in folhas().items()}
    alvo=sys.argv[1] if len(sys.argv)>1 else os.path.join(AQUI,'..','..','sprites-pets.js')
    open(alvo,'w').write('// Gerado por arte/pets/exporta.py: os %d pets.\n const petsKit='%len(k)+json.dumps(k,separators=(',',':'))+';\n'); print(len(k),'pets',os.path.getsize(alvo),'bytes')
