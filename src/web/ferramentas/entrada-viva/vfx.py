# a fogueira da nossa biblioteca, já pintada, num quadro só: 30 quadros em 10x3
import numpy as np,cv2
from PIL import Image
P=np.load('chamas.npy')[::2];c=P[:,364:596,226:378];h,w=c.shape[1:3];print(len(c),w,h)
o=np.zeros((h*3,w*10,4),np.uint8)
for i,f in enumerate(c):
    a=f[...,3:]/255.;cor=f[...,:3].astype(np.float32);b=cv2.GaussianBlur(cor*a,(0,0),3)/np.maximum(cv2.GaussianBlur(a.astype(np.float32),(0,0),3),.02)[...,None];cor=cor*a+b*(1-a);al=cv2.GaussianBlur(f[...,3],(0,0),1.0);al[:3]=al[-3:]=0;al[:,:3]=al[:,-3:]=0
    o[i//10*h:i//10*h+h,i%10*w:i%10*w+w]=np.dstack([cor.clip(0,255),al])
Image.fromarray(o).save('saida/chamas.webp',quality=80,method=6);import os;print(o.shape,os.path.getsize('saida/chamas.webp')//1024)
