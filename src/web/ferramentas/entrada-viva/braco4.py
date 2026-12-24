# só a mão vira: braço, antebraço e espada ficam onde a pintura os pôs
from braco2 import *
f=np.load('masc/final.npz');fr=f['frente'].astype(np.float32);co=np.load('fonte/cores.npz')['frente'].astype(np.float32);Y,X=np.mgrid[0:H,0:W].astype(np.float32)
P=dict(C=(1967,509),S=1.55,G=-19.,TC=(1938,486),TS=1.42,TG=-24.)
for a in sys.argv[1:]:
    k,v=a.split('=');P[k]=tuple(map(float,v.split(','))) if ',' in v else float(v)
def poli(p):
    m=np.zeros((H*4,W*4) if 0 else (H,W),np.uint8);g=np.zeros((120*8,120*8),np.uint8);q=((np.array(p,np.float32)-[280,220])*8).astype(np.int32);cv2.fillPoly(g,[q],255);g=cv2.resize(cv2.GaussianBlur(g,(0,0),3),(120,120),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    o=np.full((H,W),-8,np.float32);o[220:340,280:400]=g*8-4;return o
DED=poli([(315,256.6),(320,255),(327,253.5),(338,250),(343,252),(347,257),(350.5,262),(349,268),(346,271),(350,276),(351.5,281),(349.5,285),(350.5,290),(348,296),(344.5,299),(346.5,304),(344,309),(339,309),(335,306),(326,305.4),(319,306.6),(314.5,304.5),(312,300),(312,295),(311.6,292.6),(309,289.5),(308.3,285),(309.6,280.5),(308.4,277),(308.6,272),(311.8,267.2),(311,263),(312.2,259)])
POL=poli([(311,259),(318,255.5),(327,253.5),(338,250),(343,252),(347,257),(350.5,262),(349,268),(345.5,270.5),(341,266.5),(337.5,263.2),(331,264),(326,265.8),(321,264.5),(315,264.5),(311.5,263)])
M=np.float32([[K,0,-X0*K],[0,K,-Y0*K]]);ax=np.array([1969.,527.]);u=np.array([-.465,-.885]);n=np.array([.885,-.465])
d=(X-ax[0])*n[0]+(Y-ax[1])*n[1];s=(X-ax[0])*u[0]+(Y-ax[1])*u[1]
mao=(L('g_mao')>-1.5)&(X>1905)&(Y>452)&(Y<560);sai=(mao&(d>-3)).astype(np.float32)
a0=fr*(1-cv2.GaussianBlur(sai,(0,0),.7));C=cv2.warpAffine(co,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255);A=cv2.warpAffine(a0,M,(w,h),flags=cv2.INTER_CUBIC,borderValue=0).clip(0,1);nova=np.zeros((h,w),np.float32)
def poe(c,a,sombra=0,desl=(0,0),raio=10):
    global C,A,nova
    if sombra:sm=cv2.GaussianBlur(np.roll(a,(int(desl[1]*K),int(desl[0]*K)),(0,1)),(0,0),raio)*(1-a)*sombra;C=C*(1-sm[...,None])
    q=a+A*(1-a);C=(c*a[...,None]+C*(A*(1-a))[...,None])/np.maximum(q,1e-4)[...,None];A=q;nova=np.maximum(nova,a)
yy,xx=np.mgrid[0:h,0:w].astype(np.float32);xx=xx/K+X0;yy=yy/K+Y0
# o cabo inteiro por trás dos dedos
cb=np.where(Y<577,limpo(L('g_cabo')),-8)
for k in (88,70,53,36,18):
    c,a=leva(None,cb,(1969,527),tuple(ax+u*k),1.0,0);a=a*ss(-3,0,(xx-ax[0])*n[0]+(yy-ax[1])*n[1]+9)*ss(77,71,(xx-ax[0])*u[0]+(yy-ax[1])*u[1]);poe(c*.8,a)
def cor(c,a,esc=1.,rim=.62):
    c=c+(c-cv2.GaussianBlur(c,(0,0),4))*.8;dd=(xx-ax[0])*n[0]+(yy-ax[1])*n[1];q=ss(-22,24,dd)[...,None];c=c*(np.array([.94,.87,.80])*(1-q)+np.array([.50,.53,.68])*q)*esc;l=c.mean(-1,keepdims=True);c=c*(1-.22*q)+l*.22*q
    r=np.clip(a-np.roll(a,(6,-7),(0,1)),0,1);r=cv2.GaussianBlur(r,(0,0),2.2)*a*rim*(.35+.65*(.5+.5*np.sin(yy*.38+xx*.12)));return c*(1-r[...,None]*.6)+np.array([92,124,142])*r[...,None]*.75
c,a=leva(None,DED,(331,281),P['C'],P['S'],P['G'],True,1.6,.0);poe(cor(c,a),a,.75,(-3,2),9)
c,a=leva(None,POL,(331,260),P['TC'],P['TS'],P['TG'],False,1.6,.0);poe(cor(c,a,1.04,.3),a,.75,(1,4),8)
r=np.dstack([C,A*255]).clip(0,255);r=cv2.resize(r,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA)[:,:W-X0];np.save('fonte/braco_novo.npy',r);np.save('fonte/braco_mao.npy',cv2.resize(nova,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA)[:,:W-X0])
F=np.load('fonte/fundo.npy').astype(np.float32);cs=np.load('fonte/cores.npz');m=f['meio'][...,None];z=np.load('masc/ceu.npz')['ceu'][...,None]
b=np.load('fonte/ceu.npy')*z+F*(1-z);b=np.clip(b+cs['luz'].astype(np.float32),0,255);b=b*(1-m)+cs['meio']*m;v=b.copy();al=r[...,3:]/255;v[Y0:Y1,X0:W]=b[Y0:Y1,X0:W]*(1-al)+r[...,:3]*al
g=lambda i:cv2.resize(i[430:700,1780:2048].clip(0,255).astype(np.uint8),None,fx=3.6,fy=3.6,interpolation=cv2.INTER_CUBIC)
cv2.imwrite('/tmp/m1.jpg',np.hstack([g(IMG),g(v)])[...,::-1],[1,92])
