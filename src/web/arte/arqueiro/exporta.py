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
open(D+'sprites-arch.js','w').write(' const archKit='+json.dumps(kit,separators=(',',':'))+';\n')
rows=list(FR);N=max(len(v) for v in FR.values());sh=Image.new('RGBA',(N*W,len(rows)*H))
for r,k in enumerate(rows):sh.alpha_composite(tira(FR[k]),(0,r*H))
print(sh.size)
