# GIF do looping para mostrar: python3 gif.py <pasta de saída>
import sys,numpy as np
from PIL import Image
from lugar import TMP
for n,cx,z in(('deitada',(0,160,640,520),2),('empe',(0,20,270,500),2)):
    d=np.load(f'{TMP}/q-{n}.npz');Q=[Image.fromarray(d[f'arr_{k}']).crop(cx) for k in range(10)]
    t=Image.new('RGB',(Q[0].width*10,Q[0].height));[t.paste(q,(i*q.width,0)) for i,q in enumerate(Q)];p=t.quantize(255,method=Image.Quantize.MEDIANCUT,dither=0)
    L=[q.quantize(palette=p,dither=0).resize((q.width*z,q.height*z),0) for q in Q]
    L[0].save(f'{sys.argv[1]}/login-{"computador" if n=="deitada" else "celular"}.gif',save_all=True,append_images=L[1:],duration=100,loop=0,disposal=1)
