# refaz o braço da espada do Guerreiro: punho esquerdo (a mão do Mago espelhada), antebraço espelhado, espada mais em pé
import numpy as np,cv2,sys
Z=dict(np.load('masc/partes.npz'));IMG=cv2.cvtColor(cv2.imread('fonte/cena.png'),cv2.COLOR_BGR2RGB).astype(np.float32);H,W=IMG.shape[:2];K=3
X0,Y0,X1,Y1=1600,0,2120,860;w,h=(X1-X0)*K,(Y1-Y0)*K
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
L=lambda *n:np.maximum.reduce([Z[k].astype(np.float32) for k in n])
def limpo(m,tira=()):
    b=(m>0).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(b);g=1+np.argmax(s[1:,4]);m=np.where((l==g)|(b==0),m,-8);return m
def rot(a):a=np.radians(a);return np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
def leva(cor,log,c0,c1,s,ang,esp=False,duro=1.4,enc=.6):
    """leva uma peça: gira, espelha e muda o tamanho; ang positivo gira no sentido do relógio na tela"""
    A=rot(ang)@np.diag([-1 if esp else 1,1])*s*K;t=(np.array(c1)-[X0,Y0])*K-A@np.array(c0,float);M=np.float32(np.hstack([A,t[:,None]]))
    m=cv2.warpAffine(log,M,(w,h),flags=cv2.INTER_CUBIC,borderValue=-8);a=np.clip((m-enc)*duro/2+.5,0,1);a=cv2.GaussianBlur(a,(0,0),1.1)
    b=(log>1.2).astype(np.float32)[...,None];q=IMG if cor is None else cor;k=cv2.GaussianBlur(q*b,(0,0),2.2)/np.maximum(cv2.GaussianBlur(b[...,0],(0,0),2.2)[...,None],1e-3);q=np.where(b>0,q,k)
    return cv2.warpAffine(q,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255),a
