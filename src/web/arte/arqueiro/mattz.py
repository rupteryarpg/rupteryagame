"""Arqueiro no padrão Mattz Art (aprovado em 23/12/2026): desenho nosso, peça por peça, em arte/arqueiro/mattz/.
Uso: python3 -I arte/arqueiro/mattz.py      gera ../../sprites-arch.js (archKit e archArco)
  mattz/pecas.py  as 25 peças do rig, em letras · mattz/poses.py  pernas, braços e quadros de cada animação
  mattz/monta.py  o parado · mattz/anima.py  as outras animações
  idle ← parado (14 quadros) e parado com a piscada · walk ← andar · attack ← tiro · alto ← tiro para cima (F)
  salto ← salto (a altura do voo é do jogo) · hurt ← dano · death ← morte
Quadros de 112 × 96 com o pé em (56, 84). Mesma escala do Monge, que é do criador do estilo: 1,3 (34 px de arte, 44 no jogo).
A flecha solta sai da ponta desenhada no último quadro de corda cheia, na mesma fração do golpe de antes (SOLTA), para o ritmo do ataque não mudar."""
import io,os,sys,json,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.join(AQUI,'..','..')
sys.path[:0]=[os.path.join(AQUI,'mattz'),os.path.join(AQUI,'..')]
from contorno import contorno,webp
import anima,monta
from pecas import PAL
W,H,FOOT,AX=112,96,84,56
EIXO,CHAO=48,70          # meio do corpo e chão na tela de 96 × 80 do desenho
DX,DY=AX-EIXO,FOOT-CHAO
SOLTA=.7059
#          a corda solta no fim do 6º quadro
MARCOS=[.05,.17,.29,.42,.56,SOLTA,.745,.79,.84,.89,.945,1]
def quadro(q):
    o=Image.new('RGBA',(W,H));o.paste(q,(DX,DY));o=contorno(o);a=np.asarray(o)[...,3]
    assert not(a[0].any() or a[-1].any() or a[:,0].any() or a[:,-1].any()),'encosta na borda';return o
def tira(qs,marcos=None):
    s=Image.new('RGBA',(W*len(qs),H))
    for i,q in enumerate(qs):s.paste(quadro(q),(i*W,0))
    d={'n':len(qs),'w':W,'h':H,'src':webp(s)}
    if marcos:assert len(marcos)==len(qs);d['marcos']=marcos
    return d
N=14
parado=[monta.quadro(i) for i in range(N)]+[monta.quadro(i,i==11) for i in range(N)]
an={'idle':tira(parado)}
for k,n in(('walk','andar'),('attack','tiro'),('alto','alto'),('salto','salto'),('hurt','dano'),('death','morte')):
    an[k]=tira([anima.quadro_pose(q) for q in anima.ANIMS[n][0]],MARCOS if k in('attack','alto') else None)
# A mão baixa o arco enquanto os pés já saem do lugar. Na parada
# os pés voltam à base e a capa ainda tem dois quadros de inércia.
inicio=[{**anima.ANDAR[i],'bl':'l_m','baixo':a} for i,a in enumerate((64,40))]
an['start']=tira([anima.quadro_pose(q) for q in inicio])
an['stop']=tira([anima.quadro_pose(anima.Q(bl='l_m',baixo=a,capa=('sopra',v),cabelo=-1)) for a,v in [(42,.65),(67,.25)]])
a=np.asarray(parado[0])[...,3];topo=int(np.nonzero(a.any(1))[0].min())
kit={'arch':{'w':W,'foot':FOOT,'ax':AX,'height':CHAO-topo,'width':24,'scale':1.3,'mirror':False,'lift':0,'four':False,'portrait':[38+DX,topo-2+DY,20],'contorno':True,'fps':{'idle':10,'walk':14},'anims':an}}
def ponta(n):
    """Ponta da flecha, contada do pé, no último quadro antes de a corda soltar."""
    px=next(p for k,z,p in anima.pecas_do_quadro(anima.ANIMS[n][0][5]) if k=='flecha');assert not any(k=='flecha' for k,z,p in anima.pecas_do_quadro(anima.ANIMS[n][0][6]))
    x=max(b for b,_ in px);y=[c for b,c in px if b==x];return {'x':x-EIXO+.5,'y':sum(y)/len(y)-CHAO+.5}
linhas=anima.FLECHA;fl=Image.new('RGBA',(len(linhas[0]),len(linhas)))   # sem contorno, como a flecha de antes: fina no ar
for y,l in enumerate(linhas):
    for x,c in enumerate(l):
        if c!='.':fl.putpixel((x,y),tuple(int(PAL[c][i:i+2],16) for i in(0,2,4))+(255,))
f={'w':fl.width,'h':fl.height,'x':len(linhas[0])-.5,'y':1.5,'src':webp(fl)}
arco={'attack':{**ponta('tiro'),'ang':0,'solta':SOLTA},'alto':{**ponta('alto'),'ang':-45,'solta':SOLTA},'flecha':f,'solar':f}
print('altura',kit['arch']['height'],'retrato',kit['arch']['portrait'],{k:v['n'] for k,v in an.items()},{k:arco[k] for k in('attack','alto')})
open(os.path.join(RAIZ,'sprites-arch.js'),'w').write(' const archKit='+json.dumps(kit,separators=(',',':'))+';\n const archArco='+json.dumps(arco,separators=(',',':'))+';\n')
