from dragao import *
def norma(v):v=np.array(v,float);return v/np.linalg.norm(v)
def junta(partes):
    """empilha as partes de trás para a frente: cor, brilho, normal por parte, sombra de contato e máscara"""
    H,W=partes[0][1].shape;cor=np.zeros((H,W,3),np.float32);br=np.zeros((H,W),np.float32);N=np.zeros((H,W,3),np.float32);N[...,2]=1;oc=np.ones((H,W),np.float32);M=np.zeros((H,W),bool);Z=np.zeros((H,W),np.float32);ID=np.full((H,W),-1)
    for q,(n,z,c,b) in enumerate(partes):
        m=z>-900
        if not m.any():continue
        i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);zz=cv2.GaussianBlur(z[i[0],i[1]],(0,0),1.1);gx=cv2.Sobel(zz,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(zz,cv2.CV_32F,0,1,ksize=3)/8;k=1/np.sqrt(gx*gx+gy*gy+1)
        # sombra que esta parte faz em quem está atrás dela
        s=cv2.GaussianBlur(np.roll(m.astype(np.float32),(5*S//2,2*S),(0,1)),(0,0),3.2*S);oc*=np.where(m,1,1-.78*np.clip(s*1.15,0,1)*M)
        fresta=np.clip((cv2.GaussianBlur(zz,(0,0),3.*S)-zz)/(5*S),0,1)
        cor[m]=c[m];br[m]=b[m];N[m]=np.stack([-gx*k,-gy*k,k],-1)[m];oc[m]=(1-.75*fresta)[m];Z[m]=z[m];M|=m;ID[m]=q
        # beira da parte: linha escura fina, como traço
        d=nd.distance_transform_edt(m);e=m&(d<1.5);oc[e]*=.45
    return dict(cor=cor,br=br,N=N,oc=oc,M=M,Z=Z,ID=ID)
def difusa(F,d,meia=.25):return np.clip((F['N']@norma(d)+meia)/(1+meia),0,1)
