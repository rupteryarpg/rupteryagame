from lama import *
import time
exec(open('camadas.py').read().split("np.savez('masc/camadas0.npz'")[0])
c=dict(np.load('masc/camadas0.npz'))
dil=lambda m,r:cv2.dilate((m>.08).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))).astype(np.float32)
fig=np.maximum.reduce([dil(c['anao'],7),dil(c['guer'],7),dil(c['mago'],7),dil(c['cler'],8)])
# brilho em volta do cristal, da mao do Mago e das maos da Clériga, raios e chamas: saem do fundo e viram luz solta
circ=lambda x,y,r:((X-x)**2+(Y-y)**2<r*r).astype(np.float32)
bril=np.maximum.reduce([circ(356,112,78),circ(600,345,118),circ(1440,345,92),circ(1712,392,80)])
ch=(((R>150)&(R>B*2.2)&(L>95))&(X>875)&(X<1140)&(Y>650)&(Y<985)).astype(np.float32)*((np.abs(X-1010)<30+ (Y-650)*.42)).astype(np.float32)
ch=dil(cv2.morphologyEx(ch,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)),9)*(Y<1000)
toras=(sig(Z['fogo_toras'])>.5).astype(np.float32);
m=np.maximum.reduce([fig,bril,ch*(1-cv2.erode(toras,np.ones((3,3)))),dil(c['sam_c'],5)*0])
np.savez('masc/buraco.npz',m=m,ch=ch,bril=bril,fig=fig)
t=time.time();o=lama(IMG,m,.5);print(time.time()-t);cv2.imwrite('fonte/limpo_meio.png',o[...,::-1]);cv2.imwrite('/tmp/l1.jpg',np.hstack([cv2.resize(o,(1024,576)),cv2.resize((m*255).astype(np.uint8)[...,None].repeat(3,2),(1024,576))])[...,::-1])
