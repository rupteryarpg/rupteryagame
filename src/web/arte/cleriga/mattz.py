"""Clériga nova (23/12/2026): desenho do Guthierre, animado por nós no pixel dos heróis da Mattz Art.
Uso: python3 -I arte/cleriga/mattz.py      gera ../../sprites-clerig.js (clerigKit) e diz de onde sai a luz
  mattz/base-48.png  o desenho dele · mattz/desenho.py  o desenho em letras, em 16 peças · mattz/quadros.py  monta um quadro · mattz/cenas.py  as animações
  idle ← parada (14 quadros, igual ao desenho no primeiro) e parada com a piscada · walk ← andar · attack ← ataque · heal ← cura · hurt ← dano · death ← morte
Quadros de 112 × 96 com o pé em (56, 84). A escala (RP_ESCALA.clerig, 1,4) põe o topo da cabeça na altura do Monge; a auréola fica acima.
A luz do ataque sai da cruz do cetro quando o quadro SOLTA começa, na mesma fração do golpe de antes (.222 s de .5), para o ritmo não mudar."""
import os,sys,json
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.join(AQUI,'..','..')
sys.path[:0]=[os.path.join(AQUI,'mattz'),os.path.join(AQUI,'..')]
from contorno import contorno,webp
import cenas
from quadros import quadro as desenha,junta,Q,CABELO,CABECA
W,H,FOOT,AX=112,96,84,56
EIXO,CHAO=47,70          # meio do corpo e chão na tela de 96 × 80 do desenho
DX,DY=AX-EIXO,FOOT-CHAO
def marcos(n,k,em):
    """Fim de cada quadro: o quadro k começa na fração `em`; antes e depois, passos iguais."""
    return [round(em*(i+1)/k,4) if i<k else round(em+(1-em)*(i+1-k)/(n-k),4) for i in range(n)]
def quadro(q):
    o=Image.new('RGBA',(W,H));o.paste(desenha(q),(DX,DY));o=contorno(o);a=np.asarray(o)[...,3]
    assert not(a[0].any() or a[-1].any() or a[:,0].any() or a[:,-1].any()),'encosta na borda';return o
def tira(qs,m=None):
    s=Image.new('RGBA',(W*len(qs),H))
    for i,q in enumerate(qs):s.paste(quadro(q),(i*W,0))
    d={'n':len(qs),'w':W,'h':H,'src':webp(s)}
    if m:assert len(m)==len(qs);d['marcos']=m
    return d
A=cenas.ANIMS
an={'idle':tira(cenas.parado()+cenas.parado((11,))),'walk':tira(A['andar'][0]),
    'attack':tira(A['ataque'][0],marcos(12,cenas.SOLTA,.444)),'heal':tira(A['cura'][0],marcos(12,cenas.LUZ_CURA,.36)),
    'hurt':tira(A['dano'][0]),'death':tira(A['morte'][0])}
topo=min(y for _,y in {**CABELO,**CABECA})
kit={'clerig':{'w':W,'foot':FOOT,'ax':AX,'height':CHAO-topo+2,'width':27,'scale':1.4,'mirror':False,'lift':0,'four':False,'portrait':[37+DX,topo-1+DY,21],'contorno':True,'fps':{'idle':cenas.RITMO,'walk':13},'anims':an}}
x,y=cenas.ATAQUE[cenas.SOLTA]['cet'][0]
print('altura',CHAO-topo,'retrato',kit['clerig']['portrait'],{k:v['n'] for k,v in an.items()},'cruz do cetro (x à frente, y acima do pé)',x-EIXO+.5,CHAO-y-.5)
open(os.path.join(RAIZ,'sprites-clerig.js'),'w').write(' const clerigKit='+json.dumps(kit,separators=(',',':'))+';\n')
