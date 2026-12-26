"""Junta as peças de todos os arquivos e cola na folha do jogo. Uso: python3 monta.py [--so-tira pasta]
Cada peça volta para a casinha que já era dela; as dos Ecos, que dividiam a casinha da peça comum, ganham casinha própria no fim da folha.
Os desenhos do dono (dono.png e dono.json, 26/12/2026) passam na frente dos gerados aqui: nunca troque um deles por um gerado sem ele pedir."""
import importlib,json,os,re,sys
from multiprocessing import Pool
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[AQUI,os.path.dirname(AQUI)]
from traco import *
ARQ='cabeca peito pernas botas luvas aneis colares escudos aljavas magia armas gerais'.split()
def lista():return [(m,k) for m in ARQ for k in importlib.import_module(m).F]
def um(a):m,k=a;return k,faz(importlib.import_module(m).F[k])
def dono():
    ids=json.load(open(os.path.join(AQUI,'dono.json')))['ids'];S=Image.open(os.path.join(AQUI,'dono.png')).convert('RGBA');return {k:S.crop((n%20*32,n//20*32,n%20*32+32,n//20*32+32)) for n,k in enumerate(ids)}
def tudo():
    d=dono()
    if all(k in d for _,k in lista()):return d
    L=lista();ids=[k for _,k in L];assert len(set(ids))==len(ids),'id repetido'
    with Pool(4) as p:return {**dict(p.map(um,[a for a in L if a[1] not in d],4)),**d}
if __name__=='__main__':
    im=tudo();d=sys.argv[sys.argv.index('--so-tira')+1] if '--so-tira' in sys.argv else None
    if d:
        os.makedirs(d,exist_ok=True)
        for k,v in im.items():v.save(os.path.join(d,k+'.png'))
        print(len(im),'peças em',d)
    else:
        from cola import cola
        cola(im)
