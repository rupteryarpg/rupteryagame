from lama import *
b=np.load('masc/buraco.npz');m=b['m'];IMG=cv2.imread('fonte/cena.png')[...,::-1].copy();H,W=IMG.shape[:2];half=cv2.imread('fonte/limpo_meio.png')[...,::-1]
mm=cv2.GaussianBlur((m>.02).astype(np.float32),(0,0),1.5);mm=np.maximum(mm,(m>.02))[...,None]
F=(IMG*(1-mm)+half*mm);np.save('fonte/fundo.npy',F.astype(np.uint8));f=F.astype(np.float32)
Y,X=np.mgrid[0:H,0:W].astype(np.float32);R,G,B=f[...,0],f[...,1],f[...,2]
for n,x,y in [('ceu alto',900,60),('ceu',1250,300),('arco',1050,420),('arco b',1020,520),('nuvem',850,180),('nuvem2',800,195),('arv',760,300),('pinho',1290,420),('lua',1160,120),('nuvem lua',1080,190),('pedra',900,400)]:print(n,f[y-4:y+4,x-4:x+4].mean((0,1)).round())
