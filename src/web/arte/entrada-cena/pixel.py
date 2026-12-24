import numpy as np,cv2
from PIL import Image
from scipy import ndimage as nd
from recorte import *
from lugar import PINTURA as SRC,TMP
def lin(a):return (a/255.)**2.2
def srgb(a):return 255*np.clip(a,0,1)**(1/2.2)
def reduz(im,m,esc,caixa,vira=False,liso=2):
    """pintura -> grade de pixel: alisa a pincelada sem perder a borda, reduz por área só com o que é da figura e afia"""
    x0,y0,x1,y1=caixa;a=im[y0:y1,x0:x1];m=m[y0:y1,x0:x1].astype(np.float32)
    for _ in range(liso):a=cv2.bilateralFilter(a,7,34,4)
    if vira:a=a[:,::-1];m=m[:,::-1]
    w,h=round(a.shape[1]*esc),round(a.shape[0]*esc);L=lin(a.astype(np.float32))*m[...,None]
    r=cv2.resize(L,(w,h),interpolation=cv2.INTER_AREA);k=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA);r=r/np.maximum(k,1e-3)[...,None];s=srgb(r)
    # afia: o detalhe do tamanho de 1 pixel volta depois da redução
    M=k>.5;i=nd.distance_transform_edt(~M,return_distances=False,return_indices=True);s=s[i[0],i[1]];b=cv2.GaussianBlur(s,(0,0),1.1);s=np.clip(s+(s-b)*.85,0,255);return s,M
if __name__=='__main__':
    im=carrega(SRC)
    mm=mascara(im,MAGO,MAGO_FURO,3);ma=mascara(im,ANAO,(),0)
    s,M=reduz(im,mm,.29,(1110,10,1668,915),True);a,A=reduz(im,ma,.30,(0,140,482,890))
    for n,(c,m) in(('mago',(s,M)),('anao',(a,A))):
        o=np.zeros(c.shape[:2]+(4,),np.uint8);q=Image.fromarray(c.astype('uint8')).quantize(40,method=Image.Quantize.MEDIANCUT,kmeans=4,dither=Image.Dither.NONE).convert('RGB');o[...,:3]=np.asarray(q);o[...,3]=255*m;print(n,o.shape)
        I=Image.fromarray(o);I.save(f'{TMP}/px-{n}.png')
    o=Image.new('RGBA',(360,275),(38,34,48,255));
    for n,x in(('mago',0),('anao',170)):
        i=Image.open(f'{TMP}/px-{n}.png');o.alpha_composite(i,(x,270-i.height))
    o.resize((o.width*4,o.height*4),0).convert('RGB').save(TMP+'/px.png')
