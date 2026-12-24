import numpy as np,cv2
Z=dict(np.load('masc/partes.npz'));IMG=cv2.cvtColor(cv2.imread('fonte/cena.png'),cv2.COLOR_BGR2RGB);H,W=IMG.shape[:2]
f=IMG.astype(np.float32);R,G,B=f[...,0],f[...,1],f[...,2];L=.3*R+.59*G+.11*B;Y,X=np.mgrid[0:H,0:W].astype(np.float32)
sig=lambda m:1/(1+np.exp(-np.clip(m.astype(np.float32),-8,8)*1.6))
def une(*n):
    o=np.zeros((H,W),np.float32)
    for k in n:o=np.maximum(o,sig(Z[k]))
    return o
def limpa(m,area=400):
    b=(m>.5).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(b);o=m.copy()
    for i in range(1,n):
        if s[i,4]<area:o[l==i]=0
    n,l,s,_=cv2.connectedComponentsWithStats(1-b)
    for i in range(1,n):
        if s[i,4]<area*.35:o[l==i]=1
    return o
box=lambda x0,y0,x1,y1:((X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)).astype(np.float32)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# samambaias: verde-azulado escuro na beira de baixo
sam=((G>R*1.18+3)&(B>R*1.15)&(B<G*1.45+6)&(Y>930)).astype(np.float32)
sam=cv2.morphologyEx(sam,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8));sam=cv2.GaussianBlur(sam,(0,0),.9);sam=limpa(sam,250)
sam_e=sam*box(0,930,245,H);sam_d=np.maximum(sam*box(1800,960,W,H),0);sam_c=sam*box(730,960,1450,H)
anao=limpa(np.maximum.reduce([une('anao_corpo','anao_barba','anao_barba_b','anao_capa_d','anao_capa_e','anao_luvas','capa_gola','cota_e','machado','machado_cabo','machado_gume_e','machado_gume_d','elmo','anao_rosto'),sam_e]))
guer=limpa(np.maximum.reduce([une('guerreiro_corpo','guerreiro_cabelo','guerreiro_escudo','guerreiro_capa_e','guerreiro_capa_d','guerreiro_braco','espada','espada_punho','guerreiro_rosto'),sam_d]))
# fecha os cantos de baixo, entre as folhas, onde só há capa atras
mago=limpa(une('mago_tudo','mago_barba','chapeu_ponta','mago_cajado','mago_mao_e','mago_rosto'))
cler=limpa(une('cleriga_tudo','cleriga_cabelo','cleriga_rosto','cleriga_saia','mao_c_e','mao_c_d'))
np.savez('masc/camadas0.npz',anao=anao,guer=guer,mago=mago,cler=cler,sam_c=sam_c,sam_e=sam_e,sam_d=sam_d)
v=np.zeros((H,W,3),np.float32)+[40,120,60]
def poe(v,m):return v*(1-m[...,None])+f*m[...,None]
a=poe(poe(v,mago),anao);b=poe(poe(v,cler),guer)
cv2.imwrite('/tmp/c1.jpg',a[:,:830][...,::-1],[1,88]);cv2.imwrite('/tmp/c2.jpg',b[:,1290:][...,::-1],[1,88])
