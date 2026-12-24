# da chama em pixels da nossa biblioteca para chama pintada: aumenta, amacia o contorno e refaz os tons em faixas de guache
import numpy as np,json,cv2
from PIL import Image
im=np.asarray(Image.open('/home/claude/viva/fogo/fire/fogopintado/fogopintado.png').convert('RGBA'));n=60;W,H=300,330;cols=im.shape[1]//W
PAL=np.array([[0.00,120,26,14],[.18,176,44,18],[.38,226,92,22],[.60,247,158,40],[.80,253,216,92],[1.0,255,246,196]])
def pinta(f,S=2):
    a=f.astype(np.float32);al=a[...,3]/255;l=(a[...,0]*.30+a[...,1]*.59+a[...,2]*.11)/255*al;up=lambda m,r:cv2.GaussianBlur(cv2.resize(m,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC),(0,0),r)
    A=up(al,2.0);Lm=up(l,2.4)/np.maximum(A,.05);A=np.clip((A-.42)/.16,0,1);v=np.clip((Lm-.12)/.80,0,1);d=v*5;k=np.floor(d);q=np.clip((d-k-.30)/.40,0,1);v=(k+q*q*(3-2*q))/5
    return np.dstack([np.interp(v,PAL[:,0],PAL[:,c]) for c in(1,2,3)]+[A*255]).astype(np.uint8)
F=[im[i//cols*H:i//cols*H+H,i%cols*W:i%cols*W+W] for i in range(n)];P=np.stack([pinta(f) for f in F]);np.save('/home/claude/viva/chamas.npy',P)
al=P[...,3].max(0);ys,xs=np.where(al>20);print('caixa',xs.min(),xs.max(),ys.min(),ys.max(),P.shape)
o=Image.new('RGB',(6*250,2*275),(24,34,52))
for i,k in enumerate(range(0,60,10)):
    a=Image.fromarray(F[k]).resize((250,275),0);o.paste(a,(i*250,0),a);q=Image.fromarray(P[k]).resize((250,275),Image.LANCZOS);o.paste(q,(i*250,275),q)
o.save('/tmp/fogo.png')
