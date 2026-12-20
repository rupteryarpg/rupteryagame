"""Arqueiro do pacote "Rupterya • Arqueiro" (Archer_1, quadros de 128 × 128 virados para a direita).
Uso: python3 -I arte/arqueiro/pacote.py <pasta do pacote descompactado>
Gera ../../sprites-arch.js (archKit e archArco). O pacote original fica fora do Git.
  idle ← Idle · walk ← Walk · attack ← Attack (solta no quadro 9 de 14) · alto ← Special (flecha solar, solta no 7 de 11)
  salto ← Run · hurt ← Hurt · death ← Death (o jogo segura o último quadro).
Altura de 40 px na tela, como os outros heróis. A flecha sai da ponta encaixada no arco: (102, 75) na célula,
pé em (64, 128). archArco.flecha e archArco.solar são as flechas soltas (Arrow.png e SunArrow.png) com a ponta como pivô."""
import io,os,sys,json,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.join(AQUI,'..','..')
PACOTE=sys.argv[1]
S=128;TOPO=44                      # recorta as linhas vazias de cima da célula
W,H,FOOT,AX=128,92,86,64           # pé do pacote: (64, 128) → (64, 86) na folha do jogo
def folha(nome):
    im=Image.open(os.path.join(PACOTE,'Archer_1',nome+'.png')).convert('RGBA')
    assert im.height==S and im.width%S==0,nome
    return [im.crop((i*S,TOPO,i*S+S,S)) for i in range(im.width//S)]
def poe(q):
    o=Image.new('RGBA',(W,H));o.alpha_composite(q,(AX-64,FOOT-(S-TOPO)));a=np.asarray(o)[...,3]
    assert not(a[0].any() or a[-1].any() or a[:,0].any() or a[:,-1].any()),'encosta na borda';return o
def webp(im):
    b=io.BytesIO();im.save(b,'WEBP',lossless=True,exact=False,quality=100,method=6)
    back=np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA'));src=np.asarray(im);m=src[...,3]>0
    assert (back[...,3]==src[...,3]).all() and (back[m]==src[m]).all()
    return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def tira(qs):
    s=Image.new('RGBA',(W*len(qs),H))
    for i,q in enumerate(qs):s.paste(q,(i*W,0))
    return {'n':len(qs),'w':W,'h':H,'src':webp(s)}
an={k:[poe(q) for q in folha(f)] for k,f in (('idle','Idle'),('walk','Walk'),('attack','Attack'),('alto','Special'),('salto','Run'),('hurt','Hurt'),('death','Death'))}
base=np.asarray(an['idle'][0])[...,3];ys,xs=np.nonzero(base);alt=int(FOOT-ys.min());larg=int(xs.max()-xs.min()+1);esc=round(40/alt,4)
topo=int(ys.min());cab=np.nonzero(base[topo:topo+24].any(0))[0];cx=int((cab.min()+cab.max())//2)
kit={'arch':{'w':W,'foot':FOOT,'ax':AX,'height':alt,'width':larg,'scale':esc,'mirror':False,'lift':0,'four':False,'portrait':[cx-13,topo-1,26],
             'anims':{k:tira(v) for k,v in an.items()}}}
# A flecha encaixada: ponta em (102, 75) da célula no último quadro com corda cheia (Attack 8, Special 6).
ponta=(102+.5-64,75+.5-S)
for k,i in (('Attack',8),('Special',6)):
    q=np.asarray(Image.open(os.path.join(PACOTE,'Archer_1',k+'.png')))[:,i*S:(i+1)*S];assert q[75,102,3] and not q[75,103:,3].any() or k=='Special',k
arco={'attack':{'x':ponta[0],'y':ponta[1],'ang':0,'solta':round(9/14,4)},'alto':{'x':ponta[0],'y':ponta[1],'ang':0,'solta':round(7/11,4)}}
def solta(nome):
    im=Image.open(os.path.join(PACOTE,'extras',nome+'.png')).convert('RGBA');a=np.asarray(im)[...,3]
    xs=np.nonzero(a[4])[0];return {'w':im.width,'h':im.height,'x':float(xs.max())+.5,'y':4.5,'src':webp(im)}
arco['flecha']=solta('Arrow');arco['solar']=solta('SunArrow')
print('altura',alt,'largura',larg,'escala',esc,'retrato',kit['arch']['portrait'],'ponta',ponta,'flechas',arco['flecha']['x'],arco['solar']['x'])
print({k:v['n'] for k,v in kit['arch']['anims'].items()})
open(os.path.join(RAIZ,'sprites-arch.js'),'w').write(' const archKit='+json.dumps(kit,separators=(',',':'))+';\n const archArco='+json.dumps(arco,separators=(',',':'))+';\n')
