#!/usr/bin/env python3
"""Os três mapas dos assassinos (pacote do dono, Nightmare_Wonderful_Word.zip, 26/12/2026), sem mexer no desenho dele:
  python3 -I pesadelos.py <pasta modulos do pacote> <pasta de saída>
1. Alto: a paisagem (`longe`) acabava 118 px acima do chão, e no celular em pé sobrava uma faixa lisa. Dali para cima entra a cor do próprio céu ou teto,
   com nuvem baixa, escurecendo até a cor de fundo da cena, como nos outros mapas dele (retoques_do_pacote.py).
2. Sons de perto (SONS): fogueira, caldeira, metal que escorre e vento, nos lugares em que ele desenhou cada um.
Cada mundo tem um trecho só; os quatro da ruptura usam a mesma cena, uma vez de cada lado (lateral-cenas.js, `espelho`)."""
import json,os,sys
import numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from retoques_do_pacote import abre,fecha,le,grava,suave,BAY
MAIS=150
MAPAS={'lago':([['fogo',626,220,.5],['rio',1580,420,.35],['vento',1024,1500,.4]],'#0b1420'),
 'tear':([['fogo',745,170,.35],['fogo',1521,170,.35],['fogo',1819,170,.35],['vento',1024,1500,.35]],'#1a1024'),
 'serra':([['fogo',1024,220,.5],['lavaqueda',283,170,.35],['lavaqueda',668,170,.35],['lavaqueda',1397,170,.35],['lavaqueda',1914,170,.35]],'#170d14')}
def sobe(im,fundo):
    a=np.asarray(im.convert('RGB')).astype(float);H,W=a.shape[:2];S=MAIS;cor=np.array([int(fundo[i:i+2],16) for i in(1,3,5)],float)
    base=suave(np.median(a[:10],axis=0),30,0);r=np.random.default_rng(W*H);n=0
    for sx,sy,k in((34,4.5,1),(13,2.4,.5)):q=suave(suave(r.standard_normal((S,W)),sx,1),sy,0);n=n+k*q/np.std(q)
    n=np.round(np.clip(n/1.3,-1.6,1.6)*1.6)/1.6;t=((S-np.arange(S))/S)[:,None,None]
    ceu=base[None]*(1-.62*np.clip(t*1.15,0,1)**1.25)*(1+.075*n[...,None]*(1-t*.75));m=np.clip((t-.45)/.55,0,1)**1.3;ceu=ceu*(1-m)+cor*m
    N=12;k=(np.arange(N)+.5)/N;k=(k*k*(3-2*k))[:,None,None];o=np.concatenate([ceu,a]);o[S:S+N]=a[:N]*k+ceu[S-1][None]*(1-k)
    y,x=np.mgrid[0:S+N,0:W];f=np.concatenate([np.ones(S),1-k[:,0,0]])[:,None,None];q=np.round((o[:S+N]+BAY[y%4,x%4][...,None]*7*f)/6)*6;o[:S+N]=np.where(f>.05,q,o[:S+N])
    return Image.fromarray(np.clip(o,0,255).astype(np.uint8))
if __name__=='__main__':
    ent,sai=sys.argv[1:3]
    for m,(sons,alto) in MAPAS.items():
        s=open(f'{ent}/lateral-arte-rx-{m}.js',encoding='utf8').read();v,_=json.JSONDecoder().raw_decode(s[s.index('{'):]);c=v['cenas'][f'rx_{m}1'];A=c['arte'];D=le(A['dados'])
        assert D['f'][0][:2]==['c','longe'] and D['f'][0][3]==-118;D['f'][0][3]-=MAIS;A['longe']=fecha(sobe(abre(A['longe']),alto));A['dados']=grava(D);c['fundo']=alto;c['vida']['sons']=sons
        t='// Mapa do dono (Nightmare Wonderful Word, 26/12/2026): imagens e dados prontos; céu do celular em pé e sons vêm de arte/lateral/pesadelos.py. Não editar à mão.\nconst LATERAL_RX_%s=%s;\n'%(m.upper(),json.dumps(v,ensure_ascii=False,separators=(',',':')))
        open(f'{sai}/lateral-arte-rx-{m}.js','w',encoding='utf8').write(t);print(m,len(s)//1024,'->',len(t)//1024,'KB')
