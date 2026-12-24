from lama import *
f=np.load('fonte/fundo.npy').astype(np.float32);H,W=f.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(np.float32);R,G,B=f[...,0],f[...,1],f[...,2]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
LX,LY,LR=1163.5,129.5,101
lua=((X-LX)**2+(Y-LY)**2<(LR+4)**2)
zona=(X>300)&(X<1580)&(Y<660)
# quanto é céu: azul claro o bastante e mais azul do que verde; a lua e as estrelas entram pelo buraco
q=np.minimum(ss(74,100,B),ss(18,34,B-G));q=np.where(lua,1,q)*zona
q=np.where(lua,q,q*(X>300)*np.maximum(ss(1545,1522,X),ss(170,130,Y))*ss(560,510,Y))
b=(q>.5).astype(np.uint8);b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
n,l,s,_=cv2.connectedComponentsWithStats(b)
ok=np.zeros_like(b)
for i in range(1,n):
    if s[i,4]>700:ok[l==i]=1
# buracos pequenos no céu são estrelas
n,l,s,_=cv2.connectedComponentsWithStats(1-ok)
for i in range(1,n):
    if s[i,4]<160:ok[l==i]=1
ceu=np.maximum(np.minimum(q,cv2.dilate(ok,np.ones((3,3),np.uint8))),cv2.erode(ok,np.ones((3,3),np.uint8))).astype(np.float32)
# nuvem: o roxo, isto é, mais vermelho do que o céu do mesmo lugar
fundo_r=26+ (Y/420)*14
nuv=ss(8,24,R-fundo_r-(B-120).clip(0,60)*.10)*ss(112,124,B)*ok*(~lua)
nl=lua&(B>R*.74);nl=cv2.dilate(nl.astype(np.uint8),np.ones((5,5),np.uint8))>0;nuv=np.maximum(nuv,cv2.GaussianBlur(nl.astype(np.float32),(0,0),1.0))
n2,l2,s2,_=cv2.connectedComponentsWithStats((nuv>.4).astype(np.uint8))
for i in range(1,n2):
    if s2[i,4]<140:nuv[l2==i]=0
ceu=ceu*np.maximum(ss(560,640,X),0);nuv=nuv*(X>600)
np.savez('masc/ceu.npz',ceu=ceu,nuv=nuv,ok=ok,nl=nl)
mk=np.maximum(cv2.dilate((nuv>.15).astype(np.uint8),np.ones((13,13),np.uint8)),(cv2.erode(ok,np.ones((9,9),np.uint8))==0).astype(np.uint8)).astype(np.float32)
# céu inteiro: primeiro um degradê ajustado no céu de verdade, depois o modelo refaz o que estava atrás das nuvens
bom=(cv2.erode((q>.93).astype(np.uint8),np.ones((7,7),np.uint8))>0)&(nuv<.03)&(~cv2.dilate(lua.astype(np.uint8),np.ones((41,41),np.uint8)).astype(bool))
g=f*bom[...,None];gr=np.zeros_like(f);w=np.zeros((H,W,1),np.float32)
for r in (14,40,110,300):
    p=cv2.resize(g,(W//4,H//4),interpolation=cv2.INTER_AREA);k=cv2.resize(bom.astype(np.float32),(W//4,H//4),interpolation=cv2.INTER_AREA);p=cv2.GaussianBlur(p,(0,0),r/4,borderType=cv2.BORDER_CONSTANT);k=cv2.GaussianBlur(k,(0,0),r/4,borderType=cv2.BORDER_CONSTANT)[...,None]
    p=cv2.resize(p,(W,H));k=cv2.resize(k,(W,H))[...,None];a=np.clip(k*6,0,1)*(1-w);gr+=a*p/np.maximum(k,1e-5);w+=a
gr/=np.maximum(w,1e-4)
# o grão da tinta do céu de verdade, espelhado, por cima do degradê
gx=f-cv2.GaussianBlur(f,(0,0),6);tx=gx[20:120,660:1020];tx=np.vstack([tx,tx[::-1]]);tx=np.hstack([tx,tx[:,::-1]]);tx=np.tile(tx,(H//200+1,W//720+1,1))[:H,:W].clip(-14,14)
k=cv2.GaussianBlur(cv2.erode((q>.9).astype(np.uint8)*ok,np.ones((5,5),np.uint8)).astype(np.float32),(0,0),2)[...,None]
base=f*k+(gr+tx)*(1-k)
peq=cv2.dilate((nuv>.10).astype(np.uint8),np.ones((11,11),np.uint8)).astype(np.float32)
o=lama(np.clip(base,0,255).astype(np.uint8),peq,.5).astype(np.float32);kk=cv2.GaussianBlur(peq,(0,0),2)[...,None]
fora=((X-LX)**2+(Y-LY)**2)**.5;S=base*(1-kk)+(np.where((fora<LR+1)[...,None],o,gr+tx))*kk
# a lua volta a ser um círculo limpo, com o halo dela
r=fora[...,None];al=ss(LR+1.2,LR-1.0,r);dentro=np.where(r<LR-3,S,S[int(LY)-90:int(LY)-60,int(LX)-20:int(LX)+20].mean((0,1)))
halo=np.array([150,140,84])*(np.exp(-np.clip(r-LR,0,999)/9)*.55+np.exp(-np.clip(r-LR,0,999)/46)*.16)
noh=np.where(((r>LR-2)&(r<LR+44)),gr+tx,S);S=noh+ (255-noh)/255*halo*(r>=LR-3);
rr=np.minimum(fora,LR-7)/np.maximum(fora,1e-3);LI=cv2.remap(S.astype(np.float32),(LX+(X-LX)*rr).astype(np.float32),(LY+(Y-LY)*rr).astype(np.float32),cv2.INTER_LINEAR)
S=S*(1-al)+LI*al
np.save('fonte/ceu.npy',S.clip(0,255).astype(np.uint8))
v=np.hstack([cv2.resize(S.astype(np.uint8),(1024,576)),cv2.resize((np.dstack([nuv,ceu,lua])*255).astype(np.uint8),(1024,576))]);cv2.imwrite('/tmp/l2.jpg',v[...,::-1],[1,90])
cv2.imwrite('/tmp/l4.jpg',S[:460,560:1580].clip(0,255).astype(np.uint8)[...,::-1],[1,92])
fv=f*(1-ceu[...,None])+np.array([200,60,200])*ceu[...,None];cv2.imwrite('/tmp/l3.jpg',fv[:700,540:1580][...,::-1],[1,88])
