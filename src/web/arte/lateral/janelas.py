# O que se vê de cada mundo pela ruptura: a mesma boca, com a mesma beira que faísca, da fonte da praça (cidade.py), e o cenário do chefe do outro lado.
# janelas.png traz dez recortes de 62 × 86 px dos mapas do dono (cenas rx_<mundo>4; nos três de pesadelo, rx_<mundo>1), na ordem de MUNDOS. Grava ../../rupturas-arte.js.
# Quem usa: rupturas.js (na praça, recortada pelo anel da fonte) e dungeon.js (a entrada, solta no meio da caçada). O vale do T-Rex tem a dele em dino.py.
# Uso: python3 janelas.py
import json,os,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,A)
import cidade as C
from cena import uri,bay
MUNDOS=['gosma','ambar','pedra','opera','sol','mar','luas','lago','tear','serra']
def janelas():
    W,H=C.W_R,C.H_R;_,_,B=C.ruptura_quadros();m,_=C.fenda();d=nd.distance_transform_edt(m);z=m&(d<5)&(bay(H,W)<.62-d*.11);J=np.asarray(Image.open(os.path.join(A,'janelas.png')).convert('RGB'));out={}
    for i,k in enumerate(MUNDOS):
        o=np.zeros((H,W,4),np.uint8);o[...,:3]=J[:,i*W:i*W+W];o[...,3]=255;o[~m]=0;o[z,:3]=C.RUP[3][:3];qs=[]
        for q in range(6):f=o.copy();e=B[:,q*W:q*W+W];y=e[...,3]>0;f[y]=e[y];qs.append(f)
        out[k]=dict(src=uri(np.concatenate(qs,1)),w=W,h=H,n=6)
    return out
if __name__=='__main__':
    v=janelas();open(os.path.join(A,'../../rupturas-arte.js'),'w').write('// O mundo visto pela ruptura, um por chefe: gerado por arte/lateral/janelas.py. Não editar à mão.\nconst RUPTURAS_ARTE='+json.dumps(v,separators=(',',':'))+';\n')
    print({k:len(x['src']) for k,x in v.items()})
