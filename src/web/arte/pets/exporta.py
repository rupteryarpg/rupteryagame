"""Folhas dos pets no jogo: python3 -I arte/pets/exporta.py      gera ../../sprites-pets.js (petsKit)
  pixel.py    paleta Endesga 64 e pincéis · fenix.py  a fênix · filhote.py  a cria do Cérbero
Cada quadro é desenhado por peças (asa, pena, cauda, perna), no mesmo pixel dos heróis: escala 1,3, contorno de arte/contorno.py."""
import sys,os,json
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQUI,os.path.join(AQUI,'..')]
from PIL import Image
import numpy as np
from contorno import contorno,webp
import fenix as X, filhote as F
def tira(qs):
    w,h=qs[0].size; s=Image.new('RGBA',(w*len(qs),h))
    for i,q in enumerate(qs):
        q=contorno(q); a=np.asarray(q)[...,3]; assert not(a[0].any() or a[-1].any() or a[:,0].any() or a[:,-1].any()),'encosta na borda %d'%i
        s.paste(q,(i*w,0))
    return {'n':len(qs),'w':w,'h':h,'src':webp(s)}
def folhas():
    return {
     'fenix':{'ax':X.BX-2,'foot':X.BY,'scale':1.3,'anims':{'voo':[X.quadro(i/2) for i in range(16)],'voo_pisca':[X.quadro(i/2,pisca=True) for i in range(16)],'pena':[X.pluma(i) for i in range(8)]}},
     'cerbero':{'ax':F.BX,'foot':F.CH,'scale':1.3,'anims':{'corre':[F.corre(i) for i in range(8)],'trote':[F.trote(i) for i in range(8)],
        'parado':[F.parado(i) for i in range(12)]+[F.parado(i,pisca=i==10) for i in range(12)],'senta':[F.sentado(i) for i in range(12)]+[F.sentado(i,pisca=i==10) for i in range(12)],
        'late':[F.late(i) for i in range(10)],'susto':[F.susto(i) for i in range(6)]}}}
if __name__=='__main__':
    k={n:{**d,'anims':{a:tira(q) for a,q in d['anims'].items()}} for n,d in folhas().items()}
    alvo=sys.argv[1] if len(sys.argv)>1 else os.path.join(AQUI,'..','..','sprites-pets.js')
    open(alvo,'w').write('// Gerado por arte/pets/exporta.py: fênix e cria do Cérbero.\n const petsKit='+json.dumps(k,separators=(',',':'))+';\n'); print(os.path.getsize(alvo),'bytes')
