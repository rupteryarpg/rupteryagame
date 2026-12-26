# Clériga nova: o desenho parado é do Guthierre (desenho-do-guthierre.png). Aqui ele é cortado em peças, sem mudar nenhum pixel.
# Tela 96x80, chão na linha 70, olhando para a direita. Desenho de 48x48 colado em (21, 26).
import os,math
from PIL import Image
AQ=os.path.dirname(os.path.abspath(__file__));W,H,CHAO=96,80,69;OX,OY=21,26
PAL={'1':'d88919','2':'c7cfdd','3':'ac611d','4':'ffc825','5':'ffdf74','6':'ffffff','7':'92a1b9','8':'ffa214','9':'424c6e','A':'f6ca9f','B':'657392','C':'e69c69','D':'5d2c28','E':'2a2f4e','F':'0069aa','G':'fff1a8','H':'bf6f4a','I':'8a4836','J':'0098dc','K':'391f21'}
_INV={tuple(int(v[i:i+2],16) for i in(0,2,4)):k for k,v in PAL.items()}
_im=Image.open(AQ+'/base-48.png').convert('RGBA')
BASE={(x+OX,y+OY):_INV[_im.getpixel((x,y))[:3]] for x in range(48) for y in range(48) if _im.getpixel((x,y))[3]}
def L(*R):return {(x+i,y):c for y,x,r in R for i,c in enumerate(r) if c not in'. '}
def anda(px,dx,dy=0):return {(x+dx,y+dy):c for (x,y),c in px.items()}
def corta(*F):
    """tira do desenho os trechos (linha, coluna inicial, coluna final), nas coordenadas do desenho de 48x48"""
    r={}
    for y,a,b in F:
        for x in range(a,b+1):
            k=(x+OX,y+OY)
            if k in RESTO:r[k]=RESTO.pop(k)
    return r
RESTO=dict(BASE)
AUREOLA=corta(*[(y,0,47) for y in range(5,13)])
CETRO=corta(*[(y,32,36) for y in range(18,24)],*[(y,34,34) for y in list(range(24,27))+list(range(29,42))])
MAO_L=corta((27,34,36),(28,34,36))
ANTE_L=corta((26,30,31),(27,30,33),(28,30,33),(29,30,33))
OMBRO_L=corta((26,28,29),(27,28,29),(28,27,29))
MAO_P=corta((32,17,19),(33,17,19),(34,17,18))
ANTE_P=corta((29,18,20),(30,17,19),(31,16,19))
OMBRO_P=corta((24,20,22),(25,19,23),(26,18,24),(27,17,22),(28,18,20))
SAPATO_P=corta((42,15,22),(43,15,22));SAPATO_L=corta((42,26,34),(43,26,34))
SAIA=corta((31,20,28),(32,20,30),(33,20,30),(34,19,31),(35,18,31),(36,17,32),(37,16,32),(38,15,33),(39,15,33),(40,15,33),(41,15,33))
OLHO_P=corta((19,25,26),(20,25,26));OLHO_L=corta((19,29,29),(20,29,29))
TORSO=corta((23,25,27),(24,23,29),(25,24,29),*[(y,21,29) for y in range(26,29)],(29,20,29),(30,20,29))
CABECA=corta(*[(y,0,47) for y in range(12,23)],(23,20,30))
CABELO=corta(*[(y,0,47) for y in range(23,36)])
assert not RESTO,RESTO
# o que o braço da frente escondia: cabelo atrás da manga
FUNDO=L(*[(y+OY,16+OX,"33333") for y in range(28,32)],(32+OY,16+OX,"33"))
FECHA_P=L((19+OY,25+OX,"AA"),(20+OY,25+OX,"II"));FECHA_L=L((19+OY,29+OX,"C"),(20+OY,29+OX,"I"))
CETRO_CORES="414AA1818811133333"       # da haste, logo abaixo da cruz, até o pé
CRUZ={(x-34-OX,y-21-OY):c for (x,y),c in CETRO.items() if y-OY<=23}      # centro da cruz = (34,21)
CRUZ_LUZ={k:{'F':'J','J':'6','4':'G','8':'5','1':'4','5':'6'}.get(c,c) for k,c in CRUZ.items()}
def cetro(cx,cy,px,py,luz=False):
    """cetro com o centro da cruz em (cx,cy) e o pé em (px,py); a haste tem sempre 1 px e nenhum buraco"""
    n=max(abs(px-cx),abs(py-cy));r={}
    for i in range(3,n+1):
        t=i/n;k=min(len(CETRO_CORES)-1,round((i-3)*(len(CETRO_CORES)-1)/max(1,n-3)));r[(round(cx+(px-cx)*t),round(cy+(py-cy)*t))]=CETRO_CORES[k].replace('A','8')
    r.update({(cx+a,cy+b):c for (a,b),c in (CRUZ_LUZ if luz else CRUZ).items()});return r
PERNA={
'parado_perto':[(59,42,"1111223"),(60,42,"1111223"),(61,42,"111223"),(62,41,"111223"),(63,41,"11123"),(64,41,"LLlm"),(65,41,"LLlm"),(66,41,"LLlm"),(67,41,"LLm"),(68,40,"LLlm"),(69,39,"LLLlm")],
'parado_longe':[(59,47,"1111223"),(60,48,"1111223"),(61,49,"111223"),(62,50,"11223"),(63,50,"11223"),(64,50,"LLlm"),(65,50,"LLlm"),(66,51,"Llm"),(67,51,"Llm"),(68,51,"LLlm"),(69,51,"LLLlm")],
'frente':[(59,45,"111123"),(60,46,"1111223"),(61,47,"11112223"),(62,48,"1111223"),(63,49,"111223"),(64,50,"211223"),(65,51,"LLLlm"),(66,51,"LLlm"),(67,51,"LLm"),(68,51,"LLlm"),(69,51,"LLLLlm")],
'recebe':[(59,44,"111123"),(60,45,"1111223"),(61,46,"1111223"),(62,46,"1111223"),(63,46,"111223"),(64,46,"211223"),(65,47,"LLLlm"),(66,47,"LLlm"),(67,47,"LLm"),(68,47,"LLlm"),(69,47,"LLLLlm")],
'apoio':[(59,43,"111123"),(60,43,"111123"),(61,43,"1111223"),(62,43,"1111223"),(63,42,"1111223"),(64,42,"211223"),(65,42,"LLLlm"),(66,42,"LLlm"),(67,42,"LLm"),(68,42,"LLlm"),(69,42,"LLLLlm")],
'atras':[(59,43,"111123"),(60,42,"1111223"),(61,42,"1111223"),(62,41,"1111223"),(63,40,"1111223"),(64,39,"211223"),(65,38,"LLLlm"),(66,37,"LLlm"),(67,37,"LLm"),(68,37,"LLlm"),(69,37,"LLLLlm")],
'ponta':[(59,43,"111123"),(60,42,"1111223"),(61,41,"11112223"),(62,40,"11112223"),(63,39,"1111223"),(64,38,"211223"),(65,37,"LLLlm"),(66,36,"LLlm"),(67,34,"LLLlm"),(68,34,"LLLlm"),(69,36,"LLlm")],
'recolhe':[(59,44,"1111223"),(60,45,"11112223"),(61,46,"11112223"),(62,46,"2111223"),(63,45,"221223"),(64,43,"LLlm"),(65,39,"LLLLlm"),(66,39,"LLLm"),(67,40,"LLm"),(68,40,"LLm")],
'passa':[(59,45,"111123"),(60,46,"1111223"),(61,47,"11112223"),(62,48,"1111223"),(63,48,"211223"),(64,48,"LLLlm"),(65,47,"LLlm"),(66,46,"LLlm"),(67,46,"LLLLlm")],
'alcanca':[(59,45,"111123"),(60,46,"1111223"),(61,47,"11112223"),(62,48,"11112223"),(63,50,"211223"),(64,51,"LLLlm"),(65,51,"LLlm"),(66,52,"LLm"),(67,52,"LLLLll"),(68,52,"LLlm")],
'erguida':[(59,44,"222222223"),(60,45,"2222222233"),(61,46,"222222233"),(62,48,"22222233"),(63,50,"222233"),(64,51,"LLLlm"),(65,52,"LLlm"),(66,52,"LLlm"),(67,52,"LLLLlm")],
'agacha_perto':[(61,42,"1111223"),(62,41,"11112223"),(63,41,"1111223"),(64,40,"2112223"),(65,40,"LLLlm"),(66,40,"LLlm"),(67,40,"LLm"),(68,39,"LLlm"),(69,38,"LLLlm")],
'agacha_longe':[(61,48,"2222233"),(62,49,"22222233"),(63,50,"2222233"),(64,50,"2222233"),(65,51,"LLLlm"),(66,52,"LLlm"),(67,52,"LLm"),(68,52,"LLlm"),(69,52,"LLLLlm")],
'joelho_perto':[(66,41,"1112223"),(67,38,"1111122223"),(68,33,"LLlm"),(68,37,"111112223"),(69,32,"LLLLlm"),(69,38,"11112223")],
'joelho_longe':[(66,46,"1112223"),(67,46,"111222223"),(68,46,"111222223"),(68,57,"LLm"),(69,46,"1112222223"),(69,57,"LLlm")]}
PERNA['parado_perto']=[(59,42,"11223"),(60,42,"11223"),(61,42,"11223"),(62,42,"1123"),(63,42,"1123"),(64,41,"LLlm"),(65,41,"LLlm"),(66,41,"Llm"),(67,41,"Llm"),(68,40,"LLlm"),(69,39,"LLLlm")]
PERNA['parado_longe']=[(59,46,"11223"),(60,47,"11223"),(61,48,"1123"),(62,49,"1123"),(63,49,"1123"),(64,50,"LLlm"),(65,50,"LLlm"),(66,50,"Llm"),(67,50,"Llm"),(68,50,"LLlm"),(69,50,"LLLlm")]
PERNA['bote_perto']=[(64,38,"LLlm"),(65,37,"LLlm"),(66,35,"LLLlm"),(67,34,"LLlm"),(68,33,"LLLlm"),(69,33,"LLLLlm")]
PERNA['bote_longe']=[(64,53,"LLLlm"),(65,54,"LLlm"),(66,55,"LLlm"),(67,55,"LLlm"),(68,55,"LLlm"),(69,55,"LLLLlm")]
TOM={'perto':{'1':'D','2':'D','3':'K','L':'I','l':'I','m':'D'},'longe':{'1':'K','2':'K','3':'K','L':'D','l':'K','m':'K'}}
def perna(pose,lado):
    px=L(*PERNA[pose]);T=TOM[lado];return {k:T[c] for k,c in px.items() if c.isdigit()},{k:T[c] for k,c in px.items() if not c.isdigit()}

# Acabamento sobre as peças, mantendo a matriz original e os pontos de apoio.
# Âmbar nas mechas de baixo, reflexo de marfim no topo e sombra fria no forro.
PAL.update({'1':'c77524','3':'8a4129','4':'ffbd31','5':'ffdf74','8':'f4982e',
            'G':'fff3c2','7':'899ab8','9':'384367','B':'56638a','E':'262845'})
CABECA.update(L((39,43,'144551'),(40,42,'15GGG4541'),(41,41,'15555G5541'),
                (42,40,'15414GG45C41'),(43,39,'145554131CC131'),
                (44,39,'1545143ACCAH3'),(45,38,'13311417'),(46,39,'3315541'),
                (47,38,'11441415CAAA3'),(48,37,'144313115HCC31')))
# Pele sob a franja. Os olhos e a piscada continuam nas peças originais.
CABECA.update(L((43,48,'CA'),(44,46,'CCAAH'),(45,45,'C..AA'),(46,45,'C..AC'),
                (47,46,'CAAAA'),(48,46,'HCAA3')))
for y in (45,46):
    CABECA.pop((51,y),None)
CABELO.update(L((50,34,'4555443'),(51,34,'454133'),(52,32,'4554133'),
               (53,30,'88441133'),(54,29,'8113333333'),(55,28,'8133311133')))
OMBRO_P.update(L((50,41,'627'),(51,40,'26662'),(52,39,'6662241'),(53,38,'454241')))
TORSO.update(L((52,46,'727'),(53,44,'72667'),(54,42,'E9B722'),(55,42,'E97662B')))
SAIA.update(L((58,41,'9B2662767B'),(59,41,'B726627627B'),(64,36,'B772226629E9266277'),
              (65,36,'B772226819E9266227')))
