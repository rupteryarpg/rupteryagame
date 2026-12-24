from braco2 import *
P=dict(LEAN=20.,C=(1937,505),SE=.92,SM=1.5,MAO=15.,VAN=23.)
for a in sys.argv[1:]:
    k,v=a.split('=');P[k]=tuple(map(float,v.split(','))) if ',' in v else float(v)
f=np.load('masc/final.npz');fr=f['frente'].astype(np.float32);co=np.load('fonte/cores.npz')['frente'].astype(np.float32)
tira=L('g_mao','g_manga','g_cabo','g_guarda','espada','espada_punho');fica=L('g_malha')
tm=cv2.dilate((tira>0).astype(np.uint8),np.ones((9,9),np.uint8)).astype(np.float32)*(fica<0);tm*=1-cv2.dilate((L('guerreiro_cabelo')>0).astype(np.uint8),np.ones((3,3),np.uint8))
Y,X=np.mgrid[0:H,0:W].astype(np.float32);sobra=((X>1880)&(Y<690)&(fica<0)&(L('guerreiro_braco')>-9)&(X+ (Y-560)*.0>1893)&(Y<720));tm=np.maximum(tm,(sobra&(X>1950-(Y-600)*.4)).astype(np.float32))
tm=np.maximum(tm,((X>1962)&(X<2040)&(Y>455)&(Y<625)).astype(np.float32));tm[:,2043:]=np.where(Y[:,2043:]<690,1,tm[:,2043:]);a0=fr*(1-cv2.GaussianBlur(tm,(0,0),.7));M=np.float32([[K,0,-X0*K],[0,K,-Y0*K]])
C=cv2.warpAffine(co,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255);A=cv2.warpAffine(a0,M,(w,h),flags=cv2.INTER_CUBIC,borderValue=0).clip(0,1)
arma=np.zeros((h,w),np.float32)
def poe(c,a,sombra=0,desl=(0,0),raio=10,gira=True):
    global C,A,arma
    if sombra:
        sm=cv2.GaussianBlur(np.roll(a,(int(desl[1]*K),int(desl[0]*K)),(0,1)),(0,0),raio)*(1-a)*sombra;C=C*(1-sm[...,None])
    n=a+A*(1-a);C=(c*a[...,None]+C*(A*(1-a))[...,None])/np.maximum(n,1e-4)[...,None];A=n
    if gira:arma=np.maximum(arma,a)
yy,xx=np.mgrid[0:h,0:w].astype(np.float32);xx=xx/K+X0;yy=yy/K+Y0
cx,cy=P['C'];up=np.array([-np.sin(np.radians(P['LEAN'])),-np.cos(np.radians(P['LEAN']))])
# malha: a mesma, com um pedaço a mais por baixo para o antebraço girar sem abrir vão
ml=limpo(L('g_malha'));PV=(1890,640)
def atras(c,a):# por baixo do que já está pintado
    global C,A
    n=A+a*(1-A);C=(C*A[...,None]+c*(a*(1-A))[...,None])/np.maximum(n,1e-4)[...,None];A=n
for d in (6,12,18):
    c,a=leva(None,np.where(X>1893,ml,-8),PV,PV,1.0,d);atras(c*.75,a)
# antebraço: o mesmo, um pouco mais aberto para fora
c,a=leva(None,limpo(L('g_manga')),PV,PV,1.0,P['VAN']);poe(c,a,.4,(-3,3),12);ANTE=a
R1=rot(P['VAN']);anel=R1@np.array([43,-105.])+PV;eixo=R1@np.array([.316,-.949])
# espada: lâmina, guarda, cabo e pomo giram juntos
G0=(1969,527);ang=27.7-P['LEAN'];se=limpo(L('espada','g_guarda'));cb=limpo(L('g_cabo'))
for d in (112,94,76,57,38,19):
    u=np.array([-.465,-.885])*d*P['SE'];Ru=rot(ang)@u;c,a=leva(None,np.where(Y<573,cb,-8),G0,(cx+Ru[0],cy+Ru[1]),P['SE'],ang);poe(c,a,.4,(-2,3),8)
c,a=leva(None,cb,G0,(cx,cy),P['SE'],ang);poe(c,a,.6,(-3,4),12)
c,a=leva(None,se,G0,(cx,cy),P['SE'],ang);poe(c,a,.5,(1,5),9);LAM=a
# mão
c0=(332,284);c,a=leva(None,np.maximum(limpo(L('m_mao')),limpo(L('m_pulso'))),c0,(cx,cy),P['SM'],-(P['LEAN']-8.7)+P['MAO'],True,1.4,.3)
det=c-cv2.GaussianBlur(c,(0,0),4);c=c+det*.85
# luz: fogo vem da esquerda, noite azul do outro lado; mais escura do que a do Mago para casar com o rosto dele
q=ss(cx-40,cx+62,xx)[...,None];c=c*(np.array([1.06,.96,.86])*(1-q)+np.array([.62,.60,.64])*q)
# o pulso entra no anel do antebraço
fora=(xx-anel[0])*eixo[0]+(yy-anel[1])*eixo[1];lat=(xx-anel[0])*-eixo[1]+(yy-anel[1])*eixo[0];borda=fora-(-6+7*(1-np.clip(lat/36,-1,1)**2)**.5);va=a*np.maximum(ss(-1.2,1.2,borda),ss(-20,-26,lat))*np.maximum(ss(29.5+np.clip(fora,0,40)*.35,26.5+np.clip(fora,0,40)*.35,lat),ss(34,42,fora));poe(c,va,.55,(1,3),8)
r=np.dstack([C,A*255]).clip(0,255);r=cv2.resize(r,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA);arma=cv2.resize(arma,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA);np.save('fonte/braco_novo.npy',r[:, :W-X0]);np.save('fonte/braco_arma.npy',arma[:,:W-X0]);np.save('fonte/braco_aco.npy',np.stack([cv2.resize(i,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA)[:,:W-X0] for i in(LAM*(1-a),ANTE*(1-np.maximum(LAM,a)))]))
F=np.load('fonte/fundo.npy').astype(np.float32);cs=np.load('fonte/cores.npz');m=f['meio'][...,None];S=np.load('fonte/ceu.npy');z=np.load('masc/ceu.npz')['ceu'][...,None]
b=S*z+F*(1-z);b=np.clip(b+cs['luz'].astype(np.float32),0,255);b=b*(1-m)+cs['meio']*m
v=b.copy();v=v*(1-fr[...,None])+co*fr[...,None];q=r[:, :W-X0];al=q[...,3:]/255;v[Y0:Y1,X0:W]=b[Y0:Y1,X0:W]*(1-al)+q[...,:3]*al
cv2.imwrite('fonte/cena_nova.png',v.clip(0,255).astype(np.uint8)[...,::-1])
p=v[0:1000,1400:2048];o=IMG[0:1000,1400:2048];cv2.imwrite('/tmp/n1.jpg',np.hstack([o,p]).clip(0,255).astype(np.uint8)[...,::-1],[1,92])
z=cv2.resize(v[380:800,1700:2048].clip(0,255).astype(np.uint8),None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC);cv2.imwrite('/tmp/n2.jpg',z[...,::-1],[1,92])

q=cv2.resize(v[180:480,1640:1860].clip(0,255).astype(np.uint8),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC);o=cv2.resize(IMG[180:480,1640:1860].astype(np.uint8),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC);cv2.imwrite('/tmp/n3.jpg',np.hstack([o,q])[...,::-1],[1,90])
