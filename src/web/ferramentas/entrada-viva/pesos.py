exec(open('montar.py').read().split("ceu=cz['ceu'][...,None]")[0].replace("np.savez(","(lambda *a,**k:None)("))
from scipy import ndimage as nd
# braço refeito do Guerreiro (braco3.py): entra no lugar do antigo, com a espada e o antebraço na posição nova
bn=np.load('fonte/braco_novo.npy').astype(np.float32);ba=np.load('fonte/braco_arma.npy');blam,bant=np.load('fonte/braco_aco.npy');J=(slice(0,860),slice(1600,2048))
antigo=(np.maximum.reduce([sig(Z[k]) for k in('g_mao','g_manga','g_cabo','g_guarda','espada','espada_punho')])>.3)
frente[J]=bn[...,3]/255;fC[J]=bn[...,:3];gu[J]=np.minimum(np.where(sc[J]>.5,gu[J],1),frente[J])
def cheia(p):
    o=np.zeros((H,W),np.float32);o[J]=p;return o
barma,blam,bant=cheia(ba),cheia(blam),cheia(bant)
import os
SA='/home/claude/viva/saida';os.makedirs(SA,exist_ok=True)
# ---- chama: fecha as falhas entre o vermelho e o amarelo, tira os cacos de pedra e completa por baixo das toras
fl=cv2.morphologyEx(fl.astype(np.float32),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
n,l,s,c=cv2.connectedComponentsWithStats((fl>.25).astype(np.uint8))
for i in range(1,n):
    cx,cy=c[i]
    if abs(cx-1012)>8+max(cy-655,0)*.33 or s[i,4]<30:fl[l==i]=0
fl=fl*(np.abs(X-1010)<20+(Y-655)*.36)*ss(60,100,cv2.GaussianBlur(R-B,(0,0),1.5));fl=np.minimum(fl,cv2.dilate((fl>.25).astype(np.float32),np.ones((5,5))));fl=cv2.GaussianBlur(fl,(0,0),.9)
x0,y0,x1,y1=790,620,1230,1060;tA=torA[y0:y1,x0:x1];fa=fl[y0:y1,x0:x1];yy,xx=Y[y0:y1,x0:x1],X[y0:y1,x0:x1]
baixo=(tA>.4)&(np.abs(xx-1010)<np.interp(yy,[868,905,935,985],[34,84,112,104]))&(yy>868)&(yy<985)
ff=f[y0:y1,x0:x1].copy();val=(fa>.6)&(tA<.1);
def enche(c,v,rs=(3,8,20,60)):
    o=np.zeros_like(c);w=np.zeros(c.shape[:2]+(1,),np.float32);vv=v.astype(np.float32)
    for r in rs:
        p=cv2.GaussianBlur(c*vv[...,None],(0,0),r);k=cv2.GaussianBlur(vv,(0,0),r)[...,None];a=np.clip(k*8,0,1)*(1-w);o+=a*p/np.maximum(k,1e-5);w+=a
    return o/np.maximum(w,1e-4)
ench=enche(ff,val);fc=ff*np.clip(fa*1.6-.6,0,1)[...,None]*(1-tA[...,None]);k=ss(.55,.95,fa)*(1-ss(.0,.25,cv2.GaussianBlur(tA,(0,0),2)));fc=ff*k[...,None]+ench*(1-k[...,None])
bx=cv2.GaussianBlur(cv2.dilate(baixo.astype(np.float32),np.ones((13,13)))*(yy>872),(0,0),4);fA=np.clip(np.maximum(fa,bx*np.maximum(ss(.02,.3,cv2.GaussianBlur(tA,(0,0),4)),fa)),0,1)
# toras com a cor da pintura
tc=enche(ff,tA>.7,(2,6,20,60))*(1-np.clip(tA*3-2,0,1)[...,None])+ff*np.clip(tA*3-2,0,1)[...,None]
def grava(n,c,a=None,q=84,met=6):
    from PIL import Image
    c=np.clip(c,0,255).astype(np.uint8)
    if a is None:Image.fromarray(c).save(f'{SA}/{n}.webp',quality=q,method=met)
    else:Image.fromarray(np.dstack([c,np.clip(a*255,0,255).round().astype(np.uint8)])).save(f'{SA}/{n}.webp',quality=q,method=met,alpha_quality=90,exact=False)
    print(n,os.path.getsize(f'{SA}/{n}.webp')//1024,'KB',c.shape)
grava('fogo',np.hstack([fc,tc]),np.hstack([fA,tA]),88)
np.save('fonte/fogo_rec.npy',np.array([x0,y0,x1,y1]))
# ---- pesos do movimento
def perto(w,m):# leva o valor da figura para fora da borda dela
    i=nd.distance_transform_edt(m<.5,return_distances=False,return_indices=True);return w[i[0],i[1]]
D=lambda m:cv2.distanceTransform((m<.5).astype(np.uint8),cv2.DIST_L2,5).astype(np.float32)
bl=lambda w,s:cv2.GaussianBlur(w.astype(np.float32),(0,0),s)
poli=lambda *p:cv2.fillPoly(np.zeros((H,W),np.uint8),[np.array(p,np.int32)],1).astype(np.float32)
braco=poli((130,700),(215,725),(275,748),(345,790),(430,775),(560,745),(618,800),(618,890),(585,948),(480,945),(372,958),(250,925),(175,875),(150,800))
barba=cv2.morphologyEx((np.maximum(une('anao_barba'),une('anao_barba_b'))>.5).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((21,21),np.uint8)).astype(np.float32)*(1-braco)*(box(255,690,520,800)+box(90,860,450,H)).clip(0,1)*(1-une('machado','anao_luvas'))*(1-(sam_e>.5))
capd=une('anao_capa_d');cape=une('anao_capa_e')*box(0,770,330,H);gce=une('guerreiro_capa_e');gcd=une('guerreiro_capa_d')*box(1840,730,W,H)
sams=np.maximum.reduce([nit(sam_e),nit(sam_c),nit(sam_d)])*(np.maximum(an,np.maximum(gu,sc))>.2)
mole=np.maximum.reduce([barba,capd,cape,gce,gcd,sams,une('guerreiro_cabelo')])
corpoA=(an>.5)&(np.maximum.reduce([barba,capd,cape,sams])<.4);corpoG=(gu>.5)&(np.maximum.reduce([gce,gcd,sams,une('guerreiro_cabelo')])<.4)
corpo=cv2.morphologyEx((corpoA|corpoG).astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)).astype(np.float32)
preso=ss(4,60,D(corpo))
w=np.zeros((H,W),np.float32)
w=np.maximum(w,(capd>.5)*(.15+.85*ss(660,1080,Y))*preso);w=np.maximum(w,(cape>.5)*(.25+.75*ss(760,1080,Y))*preso)
w=np.maximum(w,(gce>.5)*(.10+.90*ss(620,1040,Y))*preso);w=np.maximum(w,(gcd>.5)*(.15+.85*ss(1840,2040,X))*np.maximum(preso,.2))
pb=ss(2,26,D(corpo))
w=np.maximum(w,(barba>.5)*np.where(Y<860,.42*ss(690,790,Y),.30+.70*ss(880,1140,Y))*np.maximum(pb,.75))
w=np.maximum(w,(une('guerreiro_cabelo')>.5)*.42*ss(6,42,D(une('guerreiro_rosto')))*ss(455,540,Y))
w=np.where(sams>.5,.35+.65*ss(1150,985,Y),w)
fm=np.maximum(frente,0);onda=bl(perto(bl(w,5),fm),5)
# armas: giram inteiras, presas no ombro
wa=np.zeros((H,W),np.float32);arm=np.maximum.reduce([une('machado','machado_cabo','machado_gume_e','machado_gume_d','anao_luvas','cota_e')])>.5
man=(an>.5)&~arm&(braco>0)
wa[arm]=1;wa=np.where(man,ss(600,250,X),wa)
wb=np.zeros((H,W),np.float32);esp=(np.maximum(barma,une('guerreiro_braco')*(~antigo))>.35)&(frente>.3);dp=((X-1850)**2+(Y-700)**2)**.5;wb[esp]=ss(20,150,dp)[esp]
arma=perto(bl(np.maximum(wa,wb),4),fm);arma=bl(arma,4)
metal=np.maximum.reduce([une('machado','machado_gume_e','machado_gume_d')*(1-une('machado_cabo')*0),blam,bant*.6,une('elmo')*.8,une('guerreiro_escudo')*(1-0),une('guerreiro_braco')*.6*(~antigo)]);
esc=une('guerreiro_escudo')>.5
# do escudo só o aro brilha
ex,ey,er=1734,993,277
metal=np.where(esc,ss(238,246,((X-ex)**2+(Y-ey)**2)**.5),metal);omb=box(1455,665,1700,840)*(gu>.5)*(~esc)*(une('guerreiro_capa_e')<.4)*ss(60,95,L);metal=np.maximum(metal,omb*.8)*frente
grava('pesos-frente',cv2.resize(np.dstack([onda,arma,bl(metal,1)])*255,(1024,576),interpolation=cv2.INTER_AREA),None,92)
# meio
mk=np.maximum(mA,0);wm=np.zeros((H,W),np.float32)
bm=une('mago_barba')*(1-une('mago_rosto'));wm=np.maximum(wm,(bm>.4)*ss(215,400,Y)*1.0);wm=np.maximum(wm,(bm>.4)*box(384,170,585,300)*.45*ss(4,30,D(une('mago_rosto'))))
wm=np.maximum(wm,(une('chapeu_ponta')>.5)*.8*ss(130,72,Y)*ss(505,600,X))
rob=(mg>.5)&(Y>430)&(bm<.4);wm=np.maximum(wm,rob*ss(440,760,Y)*.75)
wm=np.maximum(wm,((mg>.5)&(X>515)&(Y>395)&(Y<535)&(X<640))*ss(395,520,Y)*.8);wm=np.maximum(wm,((mg>.5)&(X<330)&(Y>330)&(Y<450))*ss(330,440,Y)*.5)
cc=np.maximum(une('cleriga_cabelo'),cab*casc)*(1-une('cleriga_rosto','mao_c_d','mao_c_e'))
dr=D(une('cleriga_rosto'));wm=np.where((cc>.4)&(cl>.2),ss(8,170,dr),wm)
wm=np.maximum(wm,((une('cleriga_saia')>.5))*ss(440,575,Y)*.8)
for a,b_,c_,d_ in ((1440,400,1500,490),(1655,395,1735,480)):wm=np.maximum(wm,((cl>.5)&(X>a)&(X<c_)&(Y>b_)&(Y<d_)&(cc<.4))*ss(b_,d_,Y)*.8)
om=bl(perto(bl(wm,3),mk),3)
# onde a luz da magia bate nas figuras: azul no Mago, ouro na Clériga
lz=np.zeros((H,W),np.float32);lz=np.maximum(lz,box(230,0,900,520)*ss(20,90,B-R*.9)*ss(120,190,B)*np.maximum(np.exp(-(((X-600)**2+(Y-345)**2)/95**2)),np.exp(-(((X-356)**2+(Y-115)**2)/75**2))))
lz=np.maximum(lz,box(1380,0,1810,520)*ss(150,220,R)*np.maximum(np.exp(-(((X-1440)**2+(Y-345)**2)/80**2)),np.exp(-(((X-1712)**2+(Y-392)**2)/80**2))))
grava('pesos-meio',cv2.resize(np.dstack([om,bl(lz,1.5),np.zeros((H,W))])*255,(1024,576),interpolation=cv2.INTER_AREA),None,92)
# ---- céu, nuvens e camadas
TAM=(1920,1080);red=lambda a:cv2.resize(a.astype(np.float32),TAM,interpolation=cv2.INTER_AREA)
nv=cz['nuv'].copy();rl=((X-1163.5)**2+(Y-129.5)**2)**.5;nl=cz['nl'].astype(np.float32)*(rl<94);nv=np.where(rl<112,0,nv)
n,l,st,_=cv2.connectedComponentsWithStats((nv>.4).astype(np.uint8))
for i in range(1,n):
    if st[i,4]<260:nv[l==i]=0
nv=np.minimum(nv,cv2.dilate((nv>.4).astype(np.float32),np.ones((9,9))))
cor=np.where((nl>.3)[...,None]&(R>120)[...,None],np.array([84,78,132.]),f);cor=enche(cor*1.0,nv>.75,(2,6,18,60))*(1-ss(.5,.95,nv)[...,None])+cor*ss(.5,.95,nv)[...,None]
TW,TH=2400,360;tc_=np.zeros((TH,TW,3),np.float32);ta=np.zeros((TH,TW),np.float32)
def carimbo(rec,px,py,esc,vira=False,forca=1.):
    a,b_,c_,d_=rec;q=cor[b_:d_,a:c_].astype(np.float32);m=nv[b_:d_,a:c_].copy().astype(np.float32)
    bx=np.minimum(ss(0,40,np.arange(c_-a)),ss(0,56,(c_-a-1)-np.arange(c_-a)));by=np.minimum(ss(0,8,np.arange(d_-b_)),ss(0,8,(d_-b_-1)-np.arange(d_-b_)));m*=bx[None]*by[:,None]*forca
    q=cv2.resize(q,None,fx=esc,fy=esc,interpolation=cv2.INTER_CUBIC);m=cv2.resize(m,None,fx=esc,fy=esc,interpolation=cv2.INTER_CUBIC).clip(0,1)
    if vira:q=q[:,::-1];m=m[:,::-1]
    h,w_=m.shape
    for i in range(w_):
        x=(px+i)%TW;y2=min(TH,py+h);mm=m[:y2-py,i,None];tc_[py:y2,x]=tc_[py:y2,x]*(1-mm)+q[:y2-py,i]*mm;ta[py:y2,x]=ta[py:y2,x]*(1-mm[:,0])+mm[:,0]
A=(690,112,1064,246);Bn=(1318,88,1485,178);Cn=(1235,176,1450,250)
carimbo(A,150,110,1.0);carimbo(Bn,740,80,1.0);carimbo(Cn,650,180,1.0)
carimbo(A,1040,62,1.28,True);carimbo(Cn,1010,235,1.35,True);carimbo(Bn,1770,40,1.5,True);carimbo(Cn,1960,150,1.5);carimbo(Bn,2190,215,1.2,True);carimbo(Cn,400,40,.9,True)
np.save('fonte/nuv_tile.npy',np.dstack([tc_,ta*255]).astype(np.uint8))
tc2=enche(tc_,ta>.6,(3,10,40,120))*(1-ss(.3,.8,ta)[...,None])+tc_*ss(.3,.8,ta)[...,None]
if __name__=='__main__':
    grava('nuvens',tc2,ta*.94,86)
    grava('ceu',red(S),None,84)
    ca=cz['ceu'];Fc=enche(F,ca<.05,(2,6,20,60))*ss(.05,.6,ca)[...,None]+F*(1-ss(.05,.6,ca)[...,None])
    grava('fundo',red(Fc),red(1-ca),76)
    mc=enche(mC,mA>.9,(1.5,4,12,40));kk=ss(.55,.98,mA)[...,None];grava('meio',red(mc*(1-kk)+mC*kk),red(mA),84)
    fcx=enche(fC,frente>.95,(1.5,4,12,40));kk=ss(.6,.99,frente)[...,None];grava('frente',red(fcx*(1-kk)+fC*kk),red(frente),82)
    grava('luz',cv2.resize(E.astype(np.float32),(1024,576),interpolation=cv2.INTER_AREA),None,88)
    v=np.vstack([np.hstack([np.dstack([onda,arma,metal]),np.dstack([om,lz,mA*.4])])])*255;cv2.imwrite('/tmp/pesos.jpg',cv2.resize(v.astype(np.uint8),(2048,576),interpolation=cv2.INTER_AREA)[...,::-1])
    t=np.array([24,60,118])*(1-ta[...,None]*.94)+tc2*ta[...,None]*.94;cv2.imwrite('/tmp/nuv.jpg',cv2.resize(t.astype(np.uint8),(1800,270))[...,::-1])
    q=np.hstack([fc*fA[...,None]+(1-fA[...,None])*np.array([20,50,90]),tc*tA[...,None]+(1-tA[...,None])*np.array([20,50,90])]);cv2.imwrite('/tmp/fg.jpg',q[...,::-1])
