#!/usr/bin/env python3
"""Leitura de cada monstro sobre o chão do trecho em que ele nasce, com a cor da variante aplicada.
  node ferramentas/tira-sprites.cjs                          uma vez, tira os sprites do jogo
  node ferramentas/prova-cena.cjs cursed1,cursed2 385,1415 pc 3   prova dos trechos
  python3 ferramentas/leitura.py [cursed]                    todos os trechos com prova, ou só os que começam assim
Passa com corpo 15 e silhueta 67 ou mais; claro abaixo de 12,4 só com corpo 27 ou mais (docs/REGUA-DE-ARTE.md)."""
import sys,json,re,os,tempfile,subprocess
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
import regua as R
import numpy as np
from PIL import Image
T=tempfile.gettempdir();W=os.path.join(AQUI,'..')+'/';O=os.environ.get('SPRITES',T+'/sprites-rupterya')+'/';PASTA=os.environ.get('OUT',T+'/provas-rupterya');SO=sys.argv[1] if len(sys.argv)>1 else ''
I=json.load(open(O+'indice.json'));D=R.le()
s=open(W+'variantes-cor.js',encoding='utf8').read();src=open(W+'lateral.js',encoding='utf8').read()
C=json.loads(subprocess.check_output(['node','-e',"const s=require('fs').readFileSync('%svariantes-cor.js','utf8');console.log(JSON.stringify(new Function(s+';return RPCor.CORES')()))"%W]))
V={}
for l in src.split('\n'):
    m=re.match(r'\s*([a-z0-9]+):(\[\["[a-z].*\]\]),?\}?\s*$',l)
    if m:V[m.group(1)]=json.loads(m.group(2))
# hunt: (nome da cena sem o número, primeira linha de cada trecho)
Z={'legacy':('cursed',[8,32]),'bosque':('bosque',[8,32]),'olimpo':('altheon',[8,32]),'estige':('nerethis',[8,32]),'esgotos':('esgoto',[8,32]),'templo':('cnossos',[4,20,36]),'atrio':('atrio',[8,32]),'ceu':('eter',[8,32]),'harpias':('harpias',[8,32]),'muralhas':('muralhas',[8,32]),'coroa':('coroa',[8,32]),'hades':('vorgath',[8,32,20]),'plague':('plague',[8,32]),'hades2':('fundo',[8,20,32])}
base={}
for q in re.findall(r"\['(w_[a-z_]+)','(w_[a-z0-9]+)','",open(W+'game.js',encoding='utf8').read()):base[q[0]]=q[1]
def tinge(im,id):
    t=C.get(id)
    if not t:return im
    a=np.array(im);k=(a[...,0].astype(int)<<16)|(a[...,1].astype(int)<<8)|a[...,2]
    for de,para in t:
        m=(k==int(de,16))&(a[...,3]>0)
        for i in range(3):a[m,i]=int(para[2*i:2*i+2],16)
    return Image.fromarray(a)
def chao(c):
    im=Image.open(f'{PASTA}/{c}-pc.png').convert('RGB');w=(im.width-6)//2;S=Image.new('RGB',(w*2,164))
    for i,x in enumerate((0,w+6)):S.paste(im.crop((x,124,x+w,288)),(i*w,0))
    return S
r=[]
for k,(c,ls) in Z.items():
    for n,y0 in enumerate(ls):
        if not (c+str(n+1)).startswith(SO) or not os.path.exists(f'{PASTA}/{c}{n+1}-pc.png'):continue
        g=chao(c+str(n+1))
        for id in sorted({q[0] for q in V[k] if y0<=q[2]<y0+5}):
            b=id if id in I else base.get(id);a=I[b]['idle'];im=Image.open(f'{O}{b}-idle.png').convert('RGBA');w=im.width//a['n'];m=R.leitura(g,tinge(im.crop((0,0,w,im.height)),id));j={x:v for x,v in R.julga('leitura',m,D).items() if v}
            r.append((m['claro'],c+str(n+1),id,m,j))
for q in sorted(r,key=lambda x:x[0]):print('%-10s %-22s corpo %5s claro %5s silhueta %4s %s'%(q[1],q[2],q[3]['corpo'],q[3]['claro'],q[3]['silhueta'],' '.join(q[4])))
