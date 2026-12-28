#!/usr/bin/env python3
"""O Algoz do Lago trocou o facão pelo taco e o Pesadelo ganhou uma tesoura (pacote do dono, 28/12/2026). Sons montados só com gravações que o jogo já tem.
Uso: python3 ferramentas/som-taco.py [pasta de prova] [--grava]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from oficina_som import *
c=cheio;V=lambda n,a=0,b=None,s=0,fi=2,fo=60:c(fita(p(n,a,b,fi,fo),s))
baque=lambda s=0,dur=.45:c(lp(forma(fita(p('combate/rocha-2'),-9+s),[(0,0),(dur,-22)]),240))
# Ar cortado por madeira grossa: ruído grave que sobe e some antes do contato.
def ar(dur=.3,topo=900,sem=3):
    n=int(dur*SR);r=np.random.default_rng(sem).standard_normal(n);u=np.linspace(0,1,n);return c(bp(r,140,topo)*np.sin(np.pi*u**1.7)**2)
madeira=lambda s=0:mix(.5,(V('combate/pesado-1',s=s-1),0,0),(c(bp(fita(p('combate/toque-2'),s-4),260,2200)),.0,-5),(baque(s),.0,-3))
S={
 # rebatida: o ar em 0,07 s e a madeira logo depois
 'bestiario/q_carrasco/ataque-1':(lambda:mix(.8,(ar(.22),0,-6),(madeira(),.13,0)),-19.4,-5),
 'bestiario/q_carrasco/ataque-2':(lambda:mix(.8,(ar(.22,760,5),0,-6),(madeira(-2),.13,0)),-19.4,-5),
 # o taco desce e racha o chão a 0,34 s; a pedra corre depois
 'pesadelos/lago-taco':(lambda:mix(1.7,(ar(.34,1100,7),0,-5),(madeira(-4),.33,0),(baque(-3,.8),.34,0),(V('pesadelos/carga',.24,1.3,-1,3,500),.35,-8),(c(lp(fita(p('combate/rocha-3'),-3),1800)),.42,-9)),-17,-3.5),
 # as duas lâminas fecham a 0,09 s
 'pesadelos/tear-tesoura':(lambda:mix(.45,(c(hp(fita(p('combate/aco-2',0,.14,1,70),7),1400)),.0,-7),(c(hp(fita(p('combate/aco-3',0,.2,1,140),9),1700)),.085,0)),-21,-6)}
def nivel(x,perc,teto):
    x=x-x.mean(0)
    for _ in range(8):x=x*am(perc-k(x));x=limita(x,am(teto))
    return x
if __name__=='__main__':
    a=[v for v in sys.argv[1:] if not v.startswith('--')];g={}
    for n,(f,q,t) in S.items():
        x=nivel(borda(hp(f(),35),.5,25),q,t);b=mp3(x,96);g.setdefault(n.split('/')[0],{})[n+'.mp3']=b;e=np.abs(x);print(n,round(len(x)/SR,2),'s · pico em',round(int(e.argmax())/SR,3),'s ·',round(len(b)/1e3),'KB')
        if a:arq=f'{a[0]}/{n}.mp3';os.makedirs(os.path.dirname(arq),exist_ok=True);open(arq,'wb').write(b)
    if '--grava' in sys.argv:
        for q,v in g.items():grava(v,q)
        # o facão saiu de cena
        for arq in ('audio-pesadelos.json','audio-order.json'):
            t=open(f'{WEB}/{arq}').read();d=json.loads(t);ch='pesadelos/lago-facao.mp3'
            if ch in d:d.pop(ch) if isinstance(d,dict) else d.remove(ch);ind=next((n for n in (1,2,4) if t.startswith(('{' if isinstance(d,dict) else '[')+'\n'+' '*n+'"')),None);open(f'{WEB}/{arq}','w').write(json.dumps(d,ensure_ascii=False,indent=ind)+('\n' if t.endswith('\n') else ''))
        print('gravados')
