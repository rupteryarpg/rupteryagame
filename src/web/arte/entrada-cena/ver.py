import pickle,sys
from luz import *
from lugar import TMP
def compoe(F,quente=1.,forca=1.):
    H,W=F['M'].shape;n=ruido(H,W,3*S,99,3)[...,None];n2=ruido(H,W,14*S,98,3)[...,None];n3=ruido(H,W,34*S,97,3)[...,None];cor=(F['cor']/255.)**2.2;oc=F['oc'][...,None]
    # pincelada: riscos curtos inclinados, como na pintura dos heróis
    r=np.random.RandomState(7).rand(H,W).astype(np.float32);k=np.zeros((17,17),np.float32);cv2.line(k,(2,14),(14,2),1.,1);k/=k.sum();r=cv2.filter2D(r,-1,k);r=((r-r.mean())/r.std())[...,None]
    # luz fria de cima à esquerda, brasa da lava por trás e de baixo à direita, sombra azul-arroxeada
    a=difusa(F,(-.52,-.70,.48),.05)[...,None]**1.35;b=difusa(F,(.80,.30,.16),.0)[...,None]**1.2;g=cor.mean(-1,keepdims=True)
    lz=(cor*.8+g*.2)*(.13*oc*np.array([.70,.70,1.35])+1.45*a*oc*np.array([1.02,.93,.90])*(.55+.9*n2))+(cor+.012)*b*2.0*oc*np.array([1.9,.62,.16])*quente*(.5+n3)+b**3*oc*.10*np.array([1.,.30,.06])*quente
    h=norma(norma((-.52,-.70,.48))+np.array([0,0,1.]));sp=np.clip(F['N']@h,0,1)**22;lz+=(sp*F['br']*F['oc'])[...,None]*.62*np.array([.90,.92,1.])*(.35+1.2*n)
    h=norma(norma((.80,.30,.16))+np.array([0,0,1.]));sp=np.clip(F['N']@h,0,1)**16;lz+=(sp*F['br']*F['oc'])[...,None]*.30*np.array([1.,.42,.10])*quente*(.35+1.2*n)
    # olho em brasa: luz própria
    e=(F['br']>.88)&(F['cor'][...,0]>150)&(F['cor'][...,2]<170)&(F['cor'][...,0]-F['cor'][...,2]>70);lz=np.where(e[...,None],cor*1.25,lz)
    o=255*np.clip(lz*(1+.10*r)*(.80+.4*n),0,1)**(1/2.2);B=cv2.GaussianBlur(o.astype(np.float32),(0,0),5*S);return np.clip(o+(o-B)*.40*forca,0,255)
if __name__=='__main__':
    P=pickle.load(open(TMP+'/dragao.pkl','rb'));F=junta(P);pickle.dump(F,open(TMP+'/dragao-F.pkl','wb'),4);o=compoe(F);o[~F['M']]=(46,42,56);I=Image=__import__('PIL.Image',fromlist=['x']).fromarray(o.astype('uint8'));I.save(TMP+'/dragao-hd.png')
    c=I.crop((60*S,80*S,330*S,520*S));c.save(TMP+'/dragao-hd-c.png');print(I.size,c.size)
