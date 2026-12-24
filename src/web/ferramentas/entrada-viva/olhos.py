from lama import *
from PIL import Image
IMG=cv2.imread('fonte/cena.png')[...,::-1].copy()
# centro, meia largura, meia altura, inclinação de cada olho
O=[(401,621,17,9.0,.20),(471.5,636,16,8.6,.12),(1706,602,15.5,7.8,.10),(1776,602.5,15,7.6,-.04),(466,195.5,10.5,5.6,.36),(502,200,10,5.4,.16),(1552.5,244.6,10.5,6.2,.04),(1583.8,244.4,10.5,6.2,-.04)]
Z=4;cel=[];ver=[]
for k,(cx,cy,rx,ry,a) in enumerate(O):
    w,h=(128,96) if rx>12 else (72,56);x0,y0=int(cx-w/2),int(cy-h/2);p=cv2.resize(IMG[y0:y0+h,x0:x0+w],None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC);H,W=p.shape[:2]
    m=np.zeros((H,W),np.uint8);cv2.ellipse(m,((float((cx-x0)*Z),float((cy-y0+.3)*Z)),(rx*2.05*Z,ry*2.05*Z),float(np.degrees(a))),1,-1)
    # o olho do vizinho também sai da conta, para o modelo não inventar outro olho
    for (ox,oy,qx,qy,b) in O:
        if (ox,oy)!=(cx,cy):cv2.ellipse(m,((float((ox-x0)*Z),float((oy-y0)*Z)),(qx*2.05*Z,qy*2.05*Z),float(np.degrees(b))),1,-1)
    H8,W8=H//8*8,W//8*8;o=lama(p[:H8,:W8],m[:H8,:W8].astype(np.float32))
    M=cv2.warpAffine(o,np.float32([[1,0,64*Z*48/64/2-(cx-x0)*Z],[0,1,40*Z*48/64/2-(cy-y0)*Z]]),(48*Z,30*Z),borderMode=cv2.BORDER_REPLICATE)
    cel.append(cv2.resize(M,(96,60),interpolation=cv2.INTER_AREA));ver.append(cv2.resize(M,(240,150)))
at=np.vstack([np.hstack(cel[:4]),np.hstack(cel[4:])]);Image.fromarray(at).save('saida/olhos.webp',quality=92,method=6);cv2.imwrite('/tmp/olhos.png',np.vstack([np.hstack(ver[:4]),np.hstack(ver[4:])])[...,::-1]);print(at.shape)
