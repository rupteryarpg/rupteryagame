"""Ícone 32×32 do Arco Élfico (item), no padrão dos itens 32×32: mesma peça do arco que vai na mão do Arqueiro."""
from elfo import *
import os
a=new();arco(a,(0,-40),ang=45,puxa=-5,R=13);a=finish(a)
ys,xs=np.nonzero(a);cy,cx=(ys.min()+ys.max())//2,(xs.min()+xs.max())//2
c=a[cy-16:cy+16,cx-16:cx+16];im=img(c).convert('RGBA')
D=os.path.dirname(os.path.abspath(__file__));im.save(os.path.join(D,'arco-elfico-32.png'))
print('arco',xs.max()-xs.min()+1,'x',ys.max()-ys.min()+1)
