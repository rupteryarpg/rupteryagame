exec(open('camadas.py').read().split("a=poe(poe(v,mago)")[0])
b=np.load('masc/buraco.npz');cz=np.load('masc/ceu.npz');F=np.load('fonte/fundo.npy').astype(np.float32);S=np.load('fonte/ceu.npy').astype(np.float32)
nit=lambda m:np.clip((m-.30)/.42,0,1)
# frente: Anão, Guerreiro e samambaias; fecha os vãos escuros entre as barbas e a roupa
def fecha(m,r,z):
    c=cv2.morphologyEx((m>.5).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r,r))).astype(np.float32);return np.maximum(m,cv2.GaussianBlur(c,(0,0),.8)*z)
def tampa(m,z):
    n,l,s,_=cv2.connectedComponentsWithStats(((m<.5)&(z>0)).astype(np.uint8));o=m.copy()
    for i in range(1,n):
        if s[i,4]<9000 and s[i,0]>0 and s[i,0]+s[i,2]<W:o[l==i]=1
    return o
an=nit(anao);an=fecha(an,41,box(110,860,600,H));an=np.maximum(an,box(0,1020,240,H)*nit(sam_e+une('anao_capa_e')));an=tampa(an,box(120,850,760,H))
an=np.maximum(an,cv2.GaussianBlur(box(-9,985,200,H+9)*((X*.55+ (H-Y)*.9)<215).astype(np.float32),(0,0),1.2))
gu=nit(guer);gu=fecha(gu,23,box(1500,900,W,H));gu=tampa(gu,box(1340,560,W,H))
sc=nit(sam_c);frente=np.maximum.reduce([an,gu,sc])
# cabelo da Clériga: os fios soltos pela cor de ouro, não pela borda do modelo
cab=ss(8,46,R-B)*ss(55,95,L)*box(1450,180,1810,440)*(1-cv2.GaussianBlur((nit(frente)>.5).astype(np.float32),(0,0),1))
casc=cv2.dilate((une('cleriga_cabelo')>.5).astype(np.uint8),np.ones((23,23),np.uint8)).astype(np.float32)
nuc=cv2.erode((cler>.5).astype(np.uint8),np.ones((3,3),np.uint8)).astype(np.float32)
fundo_azul=ss(4,-14,R-B)*une('cleriga_cabelo')*(1-np.maximum(une('cleriga_rosto','mao_c_d'),0))*(L<92)*(Y<415)
cl=np.clip(np.maximum(nit(cler)*(1-fundo_azul),cab*casc),0,1)
# barba e cabelo do Mago: fios claros sobre o escuro
fio=ss(70,120,L)*ss(60,20,np.abs(R-B))*box(384,170,585,300);cascm=cv2.dilate((une('mago_barba')>.5).astype(np.uint8),np.ones((13,13),np.uint8)).astype(np.float32)
mg=np.maximum(nit(mago),fio*cascm)
meio=np.maximum(mg,cl)
# por trás da frente o Mago e a Clériga continuam um pouco, para nada abrir quando eles se mexem
fr=(frente>.02).astype(np.uint8);me=(meio>.5).astype(np.uint8);ponte=cv2.dilate(me*(1-fr),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(71,71)))*fr
quem=np.zeros((H,W),np.uint8);quem[(ponte>0)]=1
cor=IMG.copy();tr=((fr>0)|((meio<.35))).astype(np.uint8)
peq=cv2.resize(IMG,(W//2,H//2),interpolation=cv2.INTER_AREA);tp=cv2.resize(tr*255,(W//2,H//2),interpolation=cv2.INTER_AREA)>60
z=cv2.dilate((cv2.resize(ponte+(meio>.02).astype(np.uint8),(W//2,H//2),interpolation=cv2.INTER_NEAREST)>0).astype(np.uint8),np.ones((9,9),np.uint8))
cheio=cv2.resize(cv2.inpaint(peq,((tp)&(z>0)).astype(np.uint8),5,cv2.INPAINT_TELEA),(W,H),interpolation=cv2.INTER_CUBIC)
# só alonga onde a borda da figura encosta na frente
lado=cv2.dilate(me*(1-fr)*cv2.dilate(fr,np.ones((5,5),np.uint8)),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))*fr
mA=np.maximum(meio*(1-fr),cv2.GaussianBlur(lado.astype(np.float32),(0,0),1)*fr);mA=np.maximum(mA,meio*fr)
fr2=cv2.dilate(fr,np.ones((9,9),np.uint8));fe=cv2.morphologyEx((mA>.4).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)).astype(np.float32)*fr2;mA=np.maximum(mA,fe)
k=cv2.GaussianBlur(np.maximum(fr,(meio<.6)&(meio>0)).astype(np.float32),(0,0),1.0)[...,None];mC=np.where((fr>0)[...,None],cheio,IMG).astype(np.float32)
fC=IMG.astype(np.float32)
# luz solta: chamas, raios e brilhos somados por cima do fundo limpo
luz=np.clip(f-F,0,255);mb=cv2.GaussianBlur(b['bril'],(0,0),9);fg=np.maximum(cv2.dilate((mA>.05).astype(np.uint8),np.ones((5,5),np.uint8)),fr).astype(np.float32)
val=1-fg;num=cv2.GaussianBlur(luz*val[...,None],(0,0),4);den=cv2.GaussianBlur(val,(0,0),4)[...,None];E=np.where(val[...,None]>0,luz,num/np.maximum(den,.02)*np.clip(den*30,0,1))*mb[...,None]
E=np.clip(E-4,0,255)
# a cor do brilho não muda de matiz: azul na mão do Mago, ouro nas da Clériga
az=box(0,0,900,H)[...,None];lm=E.max(-1,keepdims=True);E=np.where(az>0,np.minimum(E,lm*np.array([.55,.92,1.])),np.minimum(E,lm*np.array([1.,.80,.42])))
gr=G/np.maximum(R,1);z=((X>850)&(X<1165)&(Y>655)&(Y<1010))&(np.abs(X-1012)<22+(Y-655)*.46)
fl=np.maximum(ss(.53,.40,gr)*ss(105,165,R)*ss(55,20,B),ss(150,200,L)*ss(205,238,R)*ss(.55,.70,gr));fl=np.maximum(fl,ss(.62,.50,gr)*ss(205,235,R))*z
dif=ss(14,60,np.abs(f-F).max(-1));fl=cv2.GaussianBlur(fl*dif,(0,0),.8);fl=limpa(np.clip(fl*1.25,0,1),40)
torA=cv2.GaussianBlur((sig(Z['fogo_toras'])>.5).astype(np.float32),(0,0),.8)
np.savez('masc/final.npz',frente=frente,meio=mA,an=an,gu=gu,sc=sc,mg=mg,cl=cl,fogo=fl,toras=torA)
np.savez('fonte/cores.npz',frente=fC.astype(np.uint8),meio=mC.clip(0,255).astype(np.uint8),luz=E.clip(0,255).astype(np.uint8))
ceu=cz['ceu'][...,None];nv=cz['nuv'][...,None]
comp=S*(1-nv)+f*nv;comp=comp*ceu+F*(1-ceu);comp=comp*(1-fl[...,None])+f*fl[...,None];comp=np.clip(comp+E,0,255);comp=comp*(1-mA[...,None])+mC*mA[...,None];comp=comp*(1-frente[...,None])+fC*frente[...,None]
cv2.imwrite('/tmp/comp.jpg',comp.clip(0,255).astype(np.uint8)[...,::-1],[1,92]);print('dif media do original',np.abs(comp-f).mean().round(2))
v=np.zeros((H,W,3),np.float32)+[40,150,60];q=v*(1-mA[...,None])+mC*mA[...,None];cv2.imwrite('/tmp/meio.jpg',np.hstack([q[60:860,230:760],q[60:860,1380:1840]]).astype(np.uint8)[...,::-1],[1,90])
q=v*(1-frente[...,None])+fC*frente[...,None];cv2.imwrite('/tmp/frente.jpg',cv2.resize(q[560:].astype(np.uint8),None,fx=.8,fy=.8)[...,::-1],[1,90])
cv2.imwrite('/tmp/luz.jpg',np.hstack([((f*fl[...,None])+(1-fl[...,None])*np.array([20,50,90]))[640:1020,820:1200],E[20:400,300:680],E[200:580,1380:1760]]).clip(0,255).astype(np.uint8)[...,::-1],[1,92])
