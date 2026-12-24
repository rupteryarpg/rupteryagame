#!/usr/bin/env python3
"""Folhas para o revisor julgar item novo ao lado dos itens do jogo (pedido do dono, 24/12/2026).
  python3 ferramentas/prova-itens.py <pasta de saída, fora do repositório> [ids novos...]    sem ids: todos os de arte/itens/premios-arte.json
Saem: cegas-1.png e cegas-2.png (peças do jogo, novas e dois exemplos ruins, só com número; a resposta fica em cegas.txt, para abrir depois), espaco-<slot>.png (as novas
em cima e as do jogo embaixo, 10 vezes), sets.png (cada set em cor e em cinza) e mochila.png (tamanho real e dobro, sobre o fundo da mochila)."""
import json,os,random,sys
import numpy as np
from PIL import Image,ImageDraw
AQUI=os.path.dirname(os.path.abspath(__file__));WEB=os.path.join(AQUI,'..');sys.path.insert(0,os.path.join(WEB,'arte','itens'))
from remodela import original
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
ids=json.load(open(os.path.join(WEB,'arte/itens/premios-arte.json')));tira=Image.open(os.path.join(WEB,'arte/itens/premios.png')).convert('RGBA');NOVO={k:tira.crop((n*32,0,n*32+32,32)) for n,k in enumerate(ids)}
quais=[i for i in sys.argv[2:] if i in NOVO] or ids
P=json.load(open(os.path.join(WEB,'premios.json')))['quests'];ONDE={i:(q,d) for q,x in P.items() for i,d in x.get('itens',{}).items()}
s=open(os.path.join(WEB,'armory.js'),encoding='utf8').read().split('\n')[1];JOGO={}
for e in json.loads(s[s.index('=')+1:].rstrip().rstrip(';'))['entries']:
    if e.get('slot') in('weapon','helmet','chest','legs','hands','boots','ring','neck') and not e.get('premium'):JOGO.setdefault(e['slot'],[]).append((e['level'],e['subtype'],e['id']))
FUNDO=(47,43,52,255)
def do_jogo(id):
    try:return original(id)
    except KeyError:return None
def folha(linhas,arq,z,rot=False):
    c=max(map(len,linhas));I=Image.new('RGBA',(c*(32*z+8)+4,len(linhas)*(32*z+18)+4),FUNDO);d=ImageDraw.Draw(I)
    for j,l in enumerate(linhas):
        for i,(im,t) in enumerate(l):
            x,y=i*(32*z+8)+6,j*(32*z+18)+4;I.alpha_composite(im.resize((32*z,32*z),0),(x,y));d.text((x+2,y+32*z+2),t[:int(32*z/6)],fill=(230,220,200,255))
    I.convert('RGB').save(os.path.join(OUT,arq))
# exemplos ruins de propósito: peça de uma cor só (papel) e peça com o pixel dobrado
def chapado(im):
    a=np.array(im);m=a[...,3]>0;k=m&(a[...,:3].sum(-1)>110);a[k,:3]=a[k][:,:3].mean(0).astype(np.uint8);return Image.fromarray(a)
def dobrado(im):return im.resize((16,16),Image.NEAREST).resize((32,32),Image.NEAREST)
R=random.Random(24);jogo=[(k,i) for l in JOGO.values() for _,_,k in l if (i:=do_jogo(k))]
cegas=[(k,NOVO[k],'NOVA') for k in quais]+[(k,i,'do jogo') for k,i in R.sample(jogo,min(len(quais)+2,len(jogo)))]+[('ruim-chapado',chapado(NOVO[quais[0]]),'RUIM'),('ruim-dobrado',dobrado(NOVO[quais[-1]]),'RUIM')];R.shuffle(cegas)
L=[[(im,str(n+j*12+1)) for n,(_,im,_) in enumerate(cegas[j*12:j*12+12])] for j in range((len(cegas)+11)//12)]
folha(L[:4],'cegas-1.png',5);folha(L[4:] or L[:1],'cegas-2.png',5);open(os.path.join(OUT,'cegas.txt'),'w').write('\n'.join('%d %s %s'%(n+1,t,k) for n,(k,_,t) in enumerate(cegas)))
for slot in JOGO:
    n=[k for k in quais if ONDE[k][1]['slot']==slot]
    if not n:continue
    for p in range(0,len(n),4):
        g=n[p:p+4];nivel=P[ONDE[g[0]][0]].get('original',1);tp=ONDE[g[0]][1].get('tipo')
        v=sorted(JOGO[slot],key=lambda e:(tp is not None and not any(ONDE[k][1].get('tipo','')[:5]==e[1][:5] for k in g),abs(e[0]-nivel)));v=[(do_jogo(k),k) for _,_,k in v if do_jogo(k)][:4]
        folha([[(NOVO[k],'NOVA '+k) for k in g],v],'espaco-%s-%d.png'%(slot,p//4+1),10)
G={}
for k in quais:G.setdefault(ONDE[k][0]+' '+ONDE[k][1].get('conjunto','armas'),[]).append(k)
cinza=lambda im:Image.merge('RGBA',(*[im.convert('L')]*3,im.getchannel('A')))
folha([[(NOVO[k],k) for k in l]+[(cinza(NOVO[k]),'') for k in l] for l in G.values()],'sets.png',4)
mix=[x for k in quais for x in (NOVO[k],R.choice(jogo)[1])]
M=Image.new('RGBA',(12*42+8,((len(mix)+11)//12)*42+8),(24,23,36,255));d=ImageDraw.Draw(M)
for n,im in enumerate(mix):
    x,y=n%12*42+6,n//12*42+6;d.rectangle((x-2,y-2,x+33,y+33),fill=(16,15,27,255),outline=(70,62,58,255));M.alpha_composite(im,(x,y))
M.convert('RGB').save(os.path.join(OUT,'mochila-1x.png'));M.resize((M.width*2,M.height*2),0).convert('RGB').save(os.path.join(OUT,'mochila-2x.png'))
print(len(quais),'novas ·',OUT)
