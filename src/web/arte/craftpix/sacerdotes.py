"""Clériga e Sacerdote do pacote Craftpix "Priest Pixel Art Character Sprite Sheets" (licença Craftpix, uso em jogo).
Uso: python3 -I arte/craftpix/sacerdotes.py <pasta do pacote descompactado>
  Priests_3 → Clériga (classe clerig): ../../sprites-clerig.js (clerigKit), 40 px de altura na tela como os outros heróis.
  Priests_2 → Sacerdote da praça (w_sacerdote): ../../sprites-sacerdote.js (sacerdoteKit).
O pacote não tem Dano nem Morte: o Dano recua o quadro parado e a Morte tomba o corpo para trás, girando no pé.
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
# ── Clériga (Priests_3) ──
idle=folha('Priests_3','Idle');sx,sy=eixo(idle[0])
an={'idle':[poe(q,sx,sy) for q in idle],'walk':[poe(q,sx,sy) for q in folha('Priests_3','Walk')],
    'attack':[poe(q,sx,sy) for q in folha('Priests_3','Attack')]}
reza=folha('Priests_3','Special');an['heal']=[poe(reza[i],sx,sy) for i in [0,1,2,3,3,3,3,3,3,2]]
an['hurt']=[poe(idle[0],sx,sy,dx) for dx in (-1,-3,-2,-1)]
base=an['idle'][0];an['death']=[base.rotate(g,resample=Image.NEAREST,center=(AX,FOOT-1)) for g in (0,6,14,26,40,56,72,84,90,90,90,90)]
for q in an['death']:
    a=np.asarray(q)[...,3];assert not(a[0].any() or a[-1].any() or a[:,0].any() or a[:,-1].any()),'morte encosta na borda'
alt,_=medidas(base);esc=round(40/alt,4)
# retrato: quadrado em volta da cabeça (as 24 linhas de cima do quadro parado)
a=np.asarray(base)[...,3];ys=np.nonzero(a.any(1))[0];topo=int(ys.min());xs=np.nonzero(a[topo:topo+24].any(0))[0];cx=int((xs.min()+xs.max())//2)
clerig=kit(an,esc,{'portrait':[cx-13,topo-1,26]})
# mão no quadro do disparo (Attack, quadro 7: a luz nasce na mão), em px do jogo a partir do pé
q7=np.asarray(an['attack'][7]);luz=(q7[...,0].astype(int)+q7[...,1]>440)&(q7[...,3]>0);yl,xl=np.nonzero(luz)
mao=[round((xl.min()-AX)*esc),round((FOOT-yl.mean())*esc)]
print('clerig altura',alt,'escala',esc,'retrato',clerig['portrait'],'mão (x à frente, y acima do pé)',mao)
open(os.path.join(RAIZ,'sprites-clerig.js'),'w').write(' const clerigKit='+json.dumps({'clerig':clerig},separators=(',',':'))+';\n')
# ── Sacerdote (Priests_2) ──
idle=folha('Priests_2','Idle');sx,sy=eixo(idle[0])
an={'idle':[poe(q,sx,sy) for q in idle],'walk':[poe(q,sx,sy) for q in folha('Priests_2','Walk')],'talk':[poe(q,sx,sy) for q in folha('Priests_2','Dialogue')]}
alt,_=medidas(an['idle'][0]);sac=kit(an,round(46/alt,4))
print('sacerdote altura',alt,'escala',sac['scale'])
open(os.path.join(RAIZ,'sprites-sacerdote.js'),'w').write(' const sacerdoteKit='+json.dumps({'w_sacerdote':sac},separators=(',',':'))+';\n')
