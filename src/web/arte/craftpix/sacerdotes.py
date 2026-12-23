"""Sacerdote do pacote Craftpix "Priest Pixel Art Character Sprite Sheets" (licença Craftpix, uso em jogo).
Uso: python3 -I arte/craftpix/sacerdotes.py <pasta do pacote descompactado>
  Priests_2 → Sacerdote da praça (w_sacerdote): ../../sprites-sacerdote.js (sacerdoteKit).
A Clériga (Priests_3) saiu daqui em 23/12/2026: a arte dela agora vem de arte/cleriga/mattz.py.
O pacote original fica fora do Git."""
import io,os,sys,json,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.join(AQUI,'..','..')
PACOTE=sys.argv[1]
W,H,FOOT,AX=144,96,84,72;S=128
def folha(pasta,nome):
    im=Image.open(os.path.join(PACOTE,pasta,nome+'.png')).convert('RGBA');return [im.crop((i*S,0,i*S+S,S)) for i in range(im.width//S)]
def eixo(q):
    a=np.asarray(q)[...,3];ys=np.nonzero(a.any(1))[0];pe=a[ys.max()-5:ys.max()+1];xs=np.nonzero(pe.any(0))[0]
    return int(round((xs.min()+xs.max())/2)),int(ys.max())+1
def poe(q,sx,sy,dx=0):
    o=Image.new('RGBA',(W,H));o.alpha_composite(q,(AX-sx+dx,FOOT-sy));a=np.asarray(o)[...,3]
    assert not(a[0].any() or a[-1].any() or a[:,0].any() or a[:,-1].any()),'encosta na borda';return o
def tira(qs):
    s=Image.new('RGBA',(W*len(qs),H))
    for i,q in enumerate(qs):s.paste(q,(i*W,0))
    b=io.BytesIO();s.save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
    back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));src=np.asarray(s);m=src[...,3]>0
    assert (back[...,3]==src[...,3]).all() and (back[m]==src[m]).all()
    return {'n':len(qs),'w':W,'h':H,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()}
def medidas(q):
    a=np.asarray(q)[...,3];ys,xs=np.nonzero(a);return int(FOOT-ys.min()),int(xs.max()-xs.min()+1)
def kit(anims,esc,extra={}):
    alt,larg=medidas(anims['idle'][0])
    return {'w':W,'foot':FOOT,'ax':AX,'height':alt,'width':larg,'scale':esc,'mirror':False,'lift':0,'four':False,**extra,'anims':{k:tira(v) for k,v in anims.items()}}
# ── Sacerdote (Priests_2) ──
idle=folha('Priests_2','Idle');sx,sy=eixo(idle[0])
an={'idle':[poe(q,sx,sy) for q in idle],'walk':[poe(q,sx,sy) for q in folha('Priests_2','Walk')],'talk':[poe(q,sx,sy) for q in folha('Priests_2','Dialogue')]}
alt,_=medidas(an['idle'][0]);sac=kit(an,round(46/alt,4))
print('sacerdote altura',alt,'escala',sac['scale'])
open(os.path.join(RAIZ,'sprites-sacerdote.js'),'w').write(' const sacerdoteKit='+json.dumps({'w_sacerdote':sac},separators=(',',':'))+';\n')
