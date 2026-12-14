import sys, numpy as np
from PIL import Image, ImageFilter
OUT='/tmp/sam/out'; S=384
def load(p): return np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)/255
def blur(a, r):
    ch=[np.asarray(Image.fromarray((np.clip(a[...,i],0,1)*65535).astype(np.uint16) if False else (np.clip(a[...,i],0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255 for i in range(a.shape[2])]
    return np.stack(ch,-1)
def hx(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)/255
yy,xx=np.mgrid[0:S,0:S]; c=(S-1)/2
r=np.hypot(xx-c,yy-c)/(S/192)
tab_r=[0,7,22,37,52,67,82,97,112,127,140]
tab_v=[1.08,1.0,.87,.79,.70,.63,.46,.27,.18,.09,.06]
prof=np.interp(r,tab_r,tab_v)[...,None]
def compose(name, bgc='#1c3a9a', center_boost='#3a64d8', halo='#4a8cff', halo_k=0.25, bloom=(0.45,0.3), gold=False):
    b=load(f'{OUT}/{name}_beauty.png'); g=load(f'{OUT}/{name}_glow.png')
    base=hx(bgc)*0.85+0.15*hx(bgc).mean(); bg=base*prof**0.85*1.0+np.array([0.024,0.024,0.045])
    gl=g[...,:3]*g[...,3:4]
    # coloured halo light into the background
    hal=blur(gl,28)*hx(halo)/max(hx(halo).max(),1e-3)
    img=bg + hal*halo_k*1.6
    if gold:
        img += blur(gl,40)*np.array([1.0,0.75,0.3])*0.25
    # object over
    img = img*(1-b[...,3:4]) + b[...,:3]
    # bloom
    mask=1-0.8*blur(g[...,3:4],1.0)
    img += (blur(gl,4)*bloom[0]*0.7 + blur(gl,12)*bloom[1]*0.7)*mask
    img=np.clip(img,0,1)
    im=Image.fromarray((img*255).astype(np.uint8)).resize((192,192),Image.LANCZOS)
    im=im.filter(ImageFilter.GaussianBlur(0.35))
    im.save(f'{OUT}/{name}_final.png'); return im
cfg=dict(q={}, w={}, e={}, r=dict(gold=True))
names=sys.argv[1:] or ['q','w','e','r']
ims=[compose(n,**cfg[n]) for n in names]
ref=Image.open('/home/claude/build-copia/public/magias-polygon.webp').convert('RGB')
pv=Image.new('RGB',(768,384+8),(0,0,0))
pv.paste(ref.crop((0,1152,768,1344)),(0,0))
for i,im in enumerate(ims): pv.paste(im,(i*192,200))
pv.save('/tmp/sam/preview.png')
