# Gera sprites-arch.js com o elfo feito sobre o arqueiro satiro da Mattz Art (sprites-packs.js) e a cabeca da cabeca.txt.
# python3 exporta2.py  -> escreve ../../../sprites-arch.js e as imagens de conferencia em /tmp/elfo/
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from gera import *
import io,json,base64
OUTD='/tmp/elfo/';os.makedirs(OUTD,exist_ok=True)
K=kit('sprites-packs.js','w_satyr');W=96;AX=K['ax'];FOOT=K['foot']
FR={an:gera(an) for an in ['idle','walk','attack','hurt','death']}
FR['alto']=FR['attack']   # a salva para o ceu usa o mesmo disparo; as flechas sobem no codigo
def webp(a):
    b=io.BytesIO();Image.fromarray(a).save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
    back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));m=a[...,3]>0
    assert (back[...,3]==a[...,3]).all() and (back[m]==a[m]).all()
    return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
an={k:{'n':len(v),'w':W,'h':v[0].shape[0],'src':webp(tira(v))} for k,v in FR.items()}
# ponta da flecha: ultimo quadro com a flecha encaixada (cabeca cinza a direita do rosto) e o quadro em que some
def ponta(f,eye):
    ex,ey=eye;H,Wd=f.shape[:2];Y,X=np.mgrid[0:H,0:Wd]
    m=anyc(f,['c7cfdd','ffffff','92a1b9'])&(X>ex+14)&(Y>ey-4)&(Y<ey+14)
    ys,xs=np.nonzero(m)
    if not len(xs):return None
    i=xs.argmax();return int(xs[i]),int(ys[i])
src=folha('attack');tips=[ponta(f,eye_de(f)) for f in src];print('pontas',tips)
# na folha do satiro a flecha fica encaixada do quadro 1 ao 5 e sai no 6 (conferido na folha ampliada)
sol=6;tx,ty=tips[5];assert tips[5][1]==48 and tips[6][1]<44
arco={'attack':{'x':round(tx-AX+.5,2),'y':round(ty-FOOT+.5,2),'ang':0,'solta':round(sol/len(src),4)}}
arco['alto']=dict(arco['attack'],ang=-52)
fa,_=anim('sprites-packs.js','w_satyr','arrow');ys,xs=np.nonzero(fa[...,3]);fa=fa[ys.min():ys.max()+1,xs.min():xs.max()+1]
cy=fa.shape[0]//2;row=np.nonzero(fa[cy,:,3])[0]
arco['flecha']={'w':fa.shape[1],'h':fa.shape[0],'x':float(row.max())+.5,'y':cy+.5,'src':webp(fa)}
print('solta',sol,arco['attack'],'flecha',fa.shape)
i0=FR['idle'][0];ys,xs=np.nonzero(i0[...,3])
kitarch={'arch':{'w':W,'foot':FOOT,'ax':AX,'height':K['height'],'width':int(xs.max()-xs.min()+1),'scale':K['scale'],'mirror':False,'lift':0,'four':False,'portrait':[38,25,22],'anims':an}}
open(os.path.join(WEB,'sprites-arch.js'),'w').write(' const archKit='+json.dumps(kitarch,separators=(',',':'))+';\n const archArco='+json.dumps(arco,separators=(',',':'))+';\n')
# conferencia: folha inteira
rows=['idle','walk','attack','hurt','death'];N=max(len(FR[k]) for k in rows)
sh=np.zeros((96*len(rows),W*N,4),np.uint8)
for r,k in enumerate(rows):
    t=tira(FR[k]);sh[r*96:(r+1)*96,:t.shape[1]]=t
Image.fromarray(sh).save(OUTD+'folha.png')
# icone do arco 32x32: o arco do quadro em que a corda acabou de soltar (inteiro, em pe), corda reta de ponta a ponta,
# reduzido para caber em 32 px de altura com base.gira_px (EPX 8x e amostra a cada 10)
f=FR['attack'][6];ex,ey=eye_de(folha('attack')[6]);Y,X=np.mgrid[0:96,0:96]
ic=np.zeros_like(f);m=anyc(f,list(ARCO.values()))&(X>ex+8);ic[m]=f[m];ic=limpa_ilhas(ic,40)
ys,xs=np.nonzero(ic[...,3]);ic=ic[ys.min()-1:ys.max()+2,xs.min()-1:xs.max()+2]
g=gira_px(ic,0,10);g[eq(g,OUTL)]=0;g=limpa_ilhas(g,4)
ys,xs=np.nonzero(g[...,3]);t=ys.argmin();b=ys.argmax();p0=(xs[t]-1,ys[t]+1);p1=(xs[b],ys[b]-1)
n=max(abs(p1[0]-p0[0]),abs(p1[1]-p0[1]))
for k in range(n+1):
    x=round(p0[0]+(p1[0]-p0[0])*k/n);y=round(p0[1]+(p1[1]-p0[1])*k/n)
    if not g[y,x,3]:g[y,x]=hx('ffffff')
g=np.pad(g,((1,1),(1,1),(0,0)));g=contorna(g)
ys,xs=np.nonzero(g[...,3]);g=g[ys.min():ys.max()+1,xs.min():xs.max()+1];print('arco',g.shape)
I=np.zeros((32,32,4),np.uint8);h,w=g.shape[:2];I[(32-h)//2:(32-h)//2+h,(32-w)//2:(32-w)//2+w]=g
Image.fromarray(I).save(OUTD+'arco-elfico-32.png')
