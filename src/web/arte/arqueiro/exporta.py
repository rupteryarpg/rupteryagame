import sys;sys.argv=['x']
from anima import *
import io,json,base64
D=__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)),"..","..")+"/"
FR={k:f() for k,f in ANIMS.items()};an={}
def tira(fr):
    o=Image.new('RGBA',(W*len(fr),H))
    for i,f in enumerate(fr):o.paste(img(f.a),(i*W,0))
    return o
for k,fr in FR.items():
    s=tira(fr);b=io.BytesIO();s.save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
    back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));src=np.asarray(s);m=src[...,3]>0
    assert (back[...,3]==src[...,3]).all() and (back[m]==src[m]).all(),k
    borda=sum(int((f.a[0]>0).sum()+(f.a[:,0]>0).sum()+(f.a[:,-1]>0).sum()+(f.a[-1]>0).sum()) for f in fr)
    print(k,len(fr),'borda',borda,'base',{int(np.nonzero(f.a.any(1))[0].max())+1 for f in fr},len(b.getvalue()))
    an[k]={'n':len(fr),'w':W,'h':H,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
i0=FR['idle'][0].a;xs=np.nonzero(i0.any(0))[0];ys=np.nonzero(i0.any(1))[0];print('altura',FOOT-ys.min(),'largura',xs.max()-xs.min()+1)
kit={'arch':{'w':W,'foot':FOOT,'ax':AX,'height':48,'width':int(xs.max()-xs.min()+1),'scale':round(40/48,4),'mirror':False,'lift':0,'four':False,'portrait':[43,35,28],'anims':an}}
# Onde a flecha está quando a corda solta: centro do pixel da ponta (cor v) no último quadro de corda cheia,
# em pixels da folha com o pé em (0,0). O jogo põe a flecha de verdade aí (pvfx-fx.js → arch.boca).
def ponta(fr):
    ys,xs=np.nonzero(fr.a==ID['v']);assert len(xs)==1,len(xs);return round(float(xs[0])-AX+.5,2),round(float(ys[0])-FOOT+.5,2)
def soltura(fr):   # primeiro quadro sem flecha depois de ter flecha
    tem=[int((f.a==ID['v']).sum()) for f in fr];i=next(i for i in range(1,len(fr)) if tem[i-1] and not tem[i]);return i,tem
arco={}
for pose,ang in (('attack',0),('alto',-52)):
    i,tem=soltura(FR[pose]);x,y=ponta(FR[pose][i-1]);arco[pose]={'x':x,'y':y,'ang':ang,'solta':round(i/len(FR[pose]),4)};print(pose,'solta no quadro',i,'ponta',x,y)
# A flecha solta, igual à encaixada no arco: ponta em v, haste P, penas R.
fa=new();traco(fa,(-2,0),(21,0),'P');put(fa,21,0,'w');put(fa,22,0,'W');put(fa,23,0,'v');put(fa,-3,-1,'R');put(fa,-3,1,'R');fa=finish(fa)
ys,xs=np.nonzero(fa);fa=fa[ys.min():ys.max()+1,xs.min():xs.max()+1];vy,vx=[int(v[0]) for v in np.nonzero(fa==ID['v'])]
b=io.BytesIO();img(fa).convert('RGBA').save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
m=np.asarray(img(fa).convert('RGBA'));back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));assert (back[...,3]==m[...,3]).all()
arco['flecha']={'w':fa.shape[1],'h':fa.shape[0],'x':vx+.5,'y':vy+.5,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
print('flecha',fa.shape[1],'x',fa.shape[0],'ponta',vx,vy)
open(D+'sprites-arch.js','w').write(' const archKit='+json.dumps(kit,separators=(',',':'))+';\n const archArco='+json.dumps(arco,separators=(',',':'))+';\n')
rows=list(FR);N=max(len(v) for v in FR.values());sh=Image.new('RGBA',(N*W,len(rows)*H))
for r,k in enumerate(rows):sh.alpha_composite(tira(FR[k]),(0,r*H))
print(sh.size)
