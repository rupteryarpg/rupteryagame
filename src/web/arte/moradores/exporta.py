"""Moradores da cidade (25/12/2026): python3 -I arte/moradores/exporta.py <pasta dos pacotes>      gera ../../sprites-moradores.js (moradoresKit)
Gente vestida com as peças dos pacotes de personagem da GandalfHardcore, que o dono comprou e mandou. Os pacotes ficam FORA do Git: a licença deixa usar e
mudar no jogo, não deixa repassar os arquivos. Aqui só mora a receita de cada um; no jogo só entra o boneco pronto.
  python3 -I arte/moradores/exporta.py <pacotes> prova saida.png      mostra todos, parados e andando, sem gravar nada
Folha do pacote: quadros de 80×64, pé na última linha, virados para a esquerda; linha 0 parado (5), linha 1 andando (8). Aqui saem virados para a direita."""
import sys,os,json,glob
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.join(AQUI,'..')]
from contorno import webp
from PIL import Image
import numpy as np
W,H,CX=80,64,39                  # quadro e meio do corpo, já virado
# Peças de trás para a frente: costas, pele, perna, tronco, cabelo, chapéu, mão, luva. `p`: tom de pele do pacote (1 a 5). `anda`: quem passeia leva também a folha da andada.
# `#rrggbb` depois do nome tinge a peça (multiplica a cor, sem mexer no contorno), para nem todo homem vestir a mesma camisa crua.
GENTE=dict(
 # praça
 florista=dict(s='F',p=2,l=['Boots','Long dress green','Female Hair18','Flower']),
 dama=dict(s='F',p=1,l=['Fancy Blue Dress','Female Hair14']),
 taverneiro=dict(s='M',p=2,l=['Split hose','Boots','Shirt#c98f5a','Male Hair8']),
 fazendeiro=dict(anda=1,s='M',p=3,l=['Blue Pants#c8d0d8','Boots','orange Shirt v2','Male Hair7','Farming Hat M','Hoe M']),
 lenhador=dict(anda=1,s='M',p=1,l=['Split hose','Boots','Green Shirt v2#a8bf7a','Male Hair17','Iron Axe','Gloves']),
 fidalgo=dict(anda=1,s='M',p=1,l=['Cape red','Split hose','Boots','Purple Shirt v2#b8a4d8','Male Hair6','Male Hat2']),
 camponesa=dict(anda=1,s='F',p=4,l=['Boots','Skirt','Green Bodice Mid Sleeves','Female Hair6','Basket']),
 lampiao=dict(anda=1,s='M',p=5,l=['Male Lantern','Green Pants#b8c0a8','Boots','Shirt v2#d8b878','Male Hair10','Male Hat6']),
 # rua do mercado
 guarda=dict(s='M',p=2,l=['Male Circle Shield','Split hose','Boots','Chainmail','Male Hair6','Guard Helmet','Iron Sword','Gloves']),
 feirante=dict(s='F',p=2,l=['Long dress red','Female Hair7','Farming Hat F']),
 pescador=dict(s='M',p=4,l=['Blue Pants','Boots','Blue Shirt v2#a8c8d8','Male Hair16','Male Hat7']),
 vendedora=dict(s='F',p=3,l=['Boots','Skirt','Purple Bodice Long Sleeves','Female Hair16']),
 lojista=dict(s='M',p=1,l=['Pants#a88878','Shoes','Shirt#e0b050','Male Hair9','Chaperon']),
 viajante=dict(anda=1,s='M',p=3,l=['Backpack','Pants#a89080','Boots','Green Shirt v2#b8b088','Male Hair20','Male Hat1','Stick']),
 minerador=dict(anda=1,s='M',p=2,l=['Small Backpack','Blue Pants','Boots','Shirt','Male Hair18','Male Mining Helmet','Iron Pickaxe','Gloves']),
 escudeira=dict(anda=1,s='F',p=1,l=['Female Circle Shield','Brown Thigh-High Boots','Short Skirt','Armored Corset','Shield Maiden hair','Iron Sword']))
COSTAS=('Backpack','Small Backpack','Male Lantern','Female Lantern','Male Circle Shield','Female Circle Shield')
PACOTES=''; _F={}
def folha(nome,sexo):
    k=(nome,sexo)
    if k not in _F:
        L=[f for f in glob.glob(PACOTES+'/**/'+glob.escape(nome)+'.png',recursive=True)]
        # a mesma peça existe para homem e para mulher (botas, espada, enxada): a pasta diz de quem é
        fem=lambda f:'Female' in f.replace(PACOTES,'').split('58x')[0] or 'maiden' in f.lower() or 'Queen' in f
        q=[f for f in L if fem(f)==(sexo=='F')] or L; assert q,'peça que falta no pacote: '+nome
        _F[k]=Image.open(sorted(q)[0]).convert('RGBA')
    return _F[k]
def peca(n,sexo,c):
    n,_,cor=n.partition('#'); q=folha(n,sexo).crop(c)
    if not cor: return q
    a=np.array(q).astype(float); m=(a[...,3]>0)&(a[...,:3].sum(2)>110)          # o contorno, quase preto, fica
    a[m,:3]*=np.array([int(cor[i:i+2],16) for i in (0,2,4)])/255; return Image.fromarray(a.round().astype(np.uint8))
def quadro(g,lin,col,pisca=False):
    c=(col*W,lin*H,col*W+W,lin*H+H); q=Image.new('RGBA',(W,H)); S={'F':'Female','M':'Male'}[g['s']]
    costas=[n for n in g['l'] if n in COSTAS or n.startswith('Cape')]
    for n in costas: q.alpha_composite(peca(n,g['s'],c))
    pele=folha('%s Skin%d'%(S,g['p']),g['s']).crop(c)
    if pisca: pele=fecha(pele)
    q.alpha_composite(pele)
    for n in g['l']:
        if n not in costas: q.alpha_composite(peca(n,g['s'],c))
    return q.transpose(Image.FLIP_LEFT_RIGHT)
def fecha(pele):
    """a piscada, única coisa que mexe no olho: a íris vira a pálpebra, no tom da pele logo abaixo dela"""
    a=np.array(pele); y0=int(np.nonzero(a[...,3])[0].min()); luz=a[...,:3].astype(int).sum(2)
    for y in range(y0+5,y0+9):
        for x in range(W):
            r,v,b=(int(t) for t in a[y,x,:3])
            if a[y,x,3] and r>b+4 and luz[y,x]<150: a[y,x,:3]=a[y0+3,(38 if x>36 else 37),:3]
    return Image.fromarray(a)
def tira(g,modo):
    if modo=='parado': u=[quadro(g,0,i) for i in range(5)]+[quadro(g,0,3,True)]; f=[0,0,0,1,1,1,2,2,2,3,3,3,4,4]; q=f+f[:]; q[24]=5
    else: u=[quadro(g,1,i) for i in range(8)]; q=list(range(8))
    b=[x.getbbox() for x in u]; x0,y0,x1,y1=min(t[0] for t in b),min(t[1] for t in b),max(t[2] for t in b),max(t[3] for t in b)
    s=Image.new('RGBA',((x1-x0)*len(u),y1-y0))
    for i,x in enumerate(u): s.paste(x.crop((x0,y0,x1,y1)),(i*(x1-x0),0))
    return {'s':[12,0],'q':q,'w':x1-x0,'h':y1-y0,'dx':x0-CX,'dy':y0-H+1,'src':webp(s)},u
if __name__=='__main__':
    PACOTES=os.path.abspath(sys.argv[1])
    if sys.argv[2:3]==['prova']:
        E=4; T=Image.new('RGBA',(len(GENTE)//2*50*E,4*56*E),(126,118,104,255))
        for n,g in enumerate(GENTE.values()):
            for k,q in enumerate((quadro(g,0,0),quadro(g,1,1))): T.alpha_composite(q.crop((14,8,64,64)).resize((50*E,56*E),0),(n%8*50*E,(n//8*2+k)*56*E))
        T.save(sys.argv[3]); sys.exit()
    k={'escala':1,'gente':{n:{m:tira(g,m)[0] for m in (('parado','anda') if g.get('anda') else ('parado',))} for n,g in GENTE.items()}}; alvo=os.path.join(AQUI,'..','..','sprites-moradores.js')
    open(alvo,'w').write('// Gerado por arte/moradores/exporta.py: os %d moradores da cidade, com peças dos pacotes da GandalfHardcore (licença de uso no jogo). Não editar à mão.\n const moradoresKit='%len(GENTE)+json.dumps(k,separators=(',',':'))+';\n'); print(len(GENTE),'moradores',os.path.getsize(alvo),'bytes')
