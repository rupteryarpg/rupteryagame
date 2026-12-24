# Monta a cena da entrada: covil do Dragão Ancião, Mago e Anão contra ele. Sai a cena parada, a luz azul em quatro forças e o raio em quadros.
import sys,os,pickle
from lugar import TMP
import numpy as np,cv2
from PIL import Image
from scipy import ndimage as nd
from luz import *
from ver import compoe
import recorte,pixel
lin=lambda a:(np.asarray(a,np.float32)/255.)**2.2
srgb=lambda a:255*np.clip(a,0,1)**(1/2.2)
AZUL=np.array([.16,.52,1.25]);BRANCO=np.array([.75,.95,1.25])
def relevo_pintura(im,m):
    """altura aproximada de uma figura pintada: cada área de cor vira um volume, mais o detalhe da pincelada"""
    a=im.copy()
    for _ in range(4):a=cv2.bilateralFilter(a,11,45,7)
    L=cv2.cvtColor(a,cv2.COLOR_RGB2LAB).astype(np.float32);X=L[m];X[:,0]*=.45;cv2.setRNGSeed(5);_,k,_=cv2.kmeans(X,9,None,(3,20,.5),2,cv2.KMEANS_PP_CENTERS);K=np.full(m.shape,-1);K[m]=k[:,0]
    z=np.zeros(m.shape,np.float32);D=nd.distance_transform_edt(m);z+=np.sqrt(np.minimum(D,70)*70)*.95
    for q in range(9):
        g=nd.binary_opening(K==q,iterations=2);d=np.minimum(nd.distance_transform_edt(g),26);z+=np.sqrt(d*26)*.62
    z=cv2.GaussianBlur(z,(0,0),3.2);g=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY).astype(np.float32);z+=(cv2.GaussianBlur(g,(0,0),1.6)-cv2.GaussianBlur(g,(0,0),9))*.10
    gx=cv2.Sobel(z,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(z,cv2.CV_32F,0,1,ksize=3)/8;k=1/np.sqrt(gx*gx+gy*gy+1);return np.stack([-gx*k,-gy*k,k],-1)
def reduz(a,w,h):return cv2.resize(a.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)
class Fig:
    """figura em resolução de trabalho -> base e luz azul na grade da arte. pos = canto na cena; esc = arte por ponto de trabalho"""
    def __init__(s,base,alb,N,oc,br,M,pos,esc,fio=.42,limpa=2):
        s.pos=pos;s.esc=esc;s.h,s.w=round(M.shape[0]*esc),round(M.shape[1]*esc);s.fio=fio;s.limpa=limpa;s.base,s.alb,s.N,s.oc,s.br,s.Mh=base,alb,N,oc,br,M.astype(np.float32);s.k=reduz(s.Mh,s.w,s.h);s.M=s.k>.5
        s.b=s.low(base)
    def low(s,L):r=reduz(L*s.Mh[...,None],s.w,s.h)/np.maximum(s.k,1e-3)[...,None];i=nd.distance_transform_edt(~s.M,return_distances=False,return_indices=True);return r[i[0],i[1]]
    def acende(s,luzes,meia=.12):
        """luzes: (x,y,z,raio,força) na cena, em px de arte. Só o lado virado para a luz acende"""
        H,W=s.Mh.shape;yy,xx=np.mgrid[0:H,0:W].astype(np.float32);X=xx*s.esc+s.pos[0];Y=yy*s.esc+s.pos[1];lum=(s.alb@np.array([.3,.55,.15]))[...,None];o=np.zeros((H,W,3),np.float32)
        for x,y,z,R,f in luzes:
            d=np.stack([x-X,y-Y,np.full_like(X,z)],-1);D=np.linalg.norm(d,axis=-1);n=np.clip((np.einsum('ijk,ijk->ij',s.N,d)/D+meia)/(1+meia),0,1);at=f/(1+(D/R)**2);hv=d/D[...,None]+np.array([0,0,1.]);hv/=np.linalg.norm(hv,axis=-1,keepdims=True);sp=np.clip(np.einsum('ijk,ijk->ij',s.N,hv),0,1)**14
            o+=(n**1.25*at*s.oc)[...,None]*(s.alb*.85+lum*.55+.035)*AZUL*2.3+(sp*at*s.br*s.oc)[...,None]*BRANCO*.55
        return s.low(o)
    def cor(s,luz):
        a=srgb(s.b*(1-.30*np.clip(luz.sum(-1,keepdims=True),0,1))+luz).astype(np.float32)
        # planos limpos: cor vizinha parecida vira uma só, a borda entre planos fica viva
        for _ in range(s.limpa):a=cv2.bilateralFilter(a,5,30,1.6)
        b=cv2.GaussianBlur(a,(0,0),1.1);return semsolto(np.clip(a+(a-b)*s.fio,0,255))
def semsolto(a,dif=22):
    """pixel que não combina com nenhum dos 8 vizinhos vira a média dos quatro mais próximos"""
    P=np.pad(a,((1,1),(1,1),(0,0)),mode='edge');H,W=a.shape[:2];V=[P[1+y:1+y+H,1+x:1+x+W] for y in(-1,0,1) for x in(-1,0,1) if x or y];m=np.min([np.abs(v-a).max(-1) for v in V],0)>dif
    a=a.copy();a[m]=np.mean([V[k] for k in(1,3,4,6)],0)[m];return a
def heroi(P,F,caixa,vira,pos,esc,escuro=.62,orbe=None):
    im=recorte.carrega(pixel.SRC);x0,y0,x1,y1=caixa;m=recorte.mascara(im,P,F,3 if vira else 0)[y0:y1,x0:x1];a=im[y0:y1,x0:x1].copy()
    for _ in range(2):a=cv2.bilateralFilter(a,7,34,4)
    N=relevo_pintura(a,m);L=lin(a)
    # a pintura já tem um fio azul de luz por trás (do lado de fora): apaga, porque agora o azul é só do raio
    hsv=cv2.cvtColor(a,cv2.COLOR_RGB2HSV).astype(np.float32);ci=np.clip((hsv[...,0]-92)/6,0,1)*np.clip((112-hsv[...,0])/5,0,1)*np.clip((hsv[...,2]-110)/60,0,1);L=L*(1-.80*ci[...,None])
    if orbe: # o rosto sai da sombra do chapéu
        yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]];q=np.clip(1.6-np.hypot((xx+x0-1404)/34,(yy+y0-166)/30),0,1)[...,None];L=L*(1+1.15*q)
        yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]];d=np.hypot(xx+x0-orbe[0],yy+y0-orbe[1]);g=L.mean(-1,keepdims=True);t=np.clip(1.5-d/30,0,1)[...,None];L=L*(1-t)+g*np.array([.45,.95,1.9])*t
        q=(np.clip(1-d/170,0,1)**1.2)[...,None];L=L*(1-.45*q*np.array([1.,.7,.25]))
    alb=L/np.maximum(.35,cv2.GaussianBlur(L.max(-1),(0,0),25))[...,None]*.62;br=np.clip((L.max(-1)-L.min(-1)*0)*1.2,0,1)*.9
    if vira:L,alb,N,br,m=L[:,::-1],alb[:,::-1],N[:,::-1]*np.array([-1,1,1.]),br[:,::-1],m[:,::-1]
    oc=np.clip(.45+1.1*(L@np.array([.3,.55,.15]))**.5,0,1);return Fig(L*escuro,alb.astype(np.float32),N.astype(np.float32),oc.astype(np.float32),br.astype(np.float32),m,pos,esc,*((.42,2) if esc>.27 else (.6,1)))
