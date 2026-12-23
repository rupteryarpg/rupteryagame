"""Animações dos bichos iniciais: idle 8 (rato) ou 6, walk 6, attack 6, hurt 3, death 6. Só ataque básico."""
import math
import rato2,slime2,goblin2
S,C,pi=math.sin,math.cos,math.pi
def passo(p,amp,alto=2):   # pé: apoio vai para trás, balanço volta levantando
    p%=1
    return (amp-2*amp*p/.5,0) if p<.5 else (-amp+2*amp*(p-.5)/.5,round(alto*S(pi*(p-.5)/.5)))
def rato():
    F=rato2.frame;B=((8,0),(5,0),(-9,0),(-12,0));A={}
    # respira, fareja e balança o rabo sem parar: nenhum quadro repetido e nenhum salto (régua: emenda e tranco perto de 1)
    A['idle']=[F(bob=.5-.5*C(2*pi*i/8),corcunda=.7*S(2*pi*i/8),rabo=.25+1.0*S(2*pi*i/8),hx=.9*S(2*pi*i/8+.9),hy=.6*C(2*pi*i/8+.4),olho='fechado' if i==5 else 'aberto') for i in range(8)]
    def pernas(p):
        o=[]
        for (x0,_),f in zip(B,(0,.5,.5,0)):
            dx,l=passo(p+f,3);o.append((x0+dx,l))
        return tuple(o)
    A['walk']=[F(pernas=pernas(i/6),bob=[0,1,0,0,1,0][i],rabo=.4+.4*S(2*pi*i/6),hx=[0,0,1,0,0,1][i]) for i in range(6)]
    A['attack']=[F(bx=-2,hx=-1,rabo=.6),F(bx=-3,hx=-1,boca=1.5,rabo=1,corcunda=1),
      F(bx=5,hx=4,hy=-1,boca=3,rabo=-.5,pernas=((11,0),(8,0),(-10,0),(-13,0))),
      F(bx=6,hx=4,boca=0,rabo=-.5,pernas=((11,0),(8,0),(-10,0),(-13,0))),F(bx=2,hx=1,rabo=.2),F()]
    R=dict(bx=-3,hx=-1,olho='fechado',rabo=1.2,corcunda=1)
    A['hurt']=[F(flash=True,**R),F(**R),F(bx=-1,rabo=.5)]
    A['death']=[F(flash=True,**R),F(**R,boca=1.5),F(bob=1,hy=1,olho='fechado',boca=2,rabo=.3,pernas=((10,0),(7,0),(-11,0),(-14,0))),
      F(bob=2,hy=2,olho='fechado',boca=2,rabo=-.3,pernas=((12,0),(9,0),(-12,0),(-15,0))),
      F(bob=2,hy=3,hx=1,olho='fechado',boca=1,rabo=-1,pernas=((13,0),(10,0),(-13,0),(-16,0))),
      F(bob=2,hy=3,hx=1,olho='fechado',boca=1,rabo=-1,pernas=((13,0),(10,0),(-13,0),(-16,0)))]
    return A
def slime(cor):
    F=lambda **k:slime2.frame(cor=cor,**k);A={}
    A['idle']=[F(fase=i*pi/3,larg=1+.05*S(i*pi/3),alt=1-.05*S(i*pi/3)) for i in range(6)]
    A['walk']=[F(fase=i*pi/3+1,larg=l,alt=a,dx=d) for i,(l,a,d) in enumerate([(1.14,.84,0),(1,1,1),(.88,1.18,2),(.92,1.1,2),(1.05,.95,1),(1.12,.88,0)])]
    A['attack']=[F(larg=1.14,alt=.84,fase=.5),F(coluna=.55,inclina=.1,larg=.95,alt=.9,fase=1),F(coluna=1,inclina=.35,larg=.85,alt=.82,fase=1.5),
      F(coluna=.75,inclina=1.5,larg=.95,alt=.8,dx=3,fase=2),F(larg=1.28,alt=.74,dx=6,fase=2.5),F(larg=1.08,alt=.94,dx=2,fase=3)]
    A['hurt']=[F(flash=True,larg=1.16,alt=.84,dx=-1),F(larg=1.16,alt=.84,dx=-2,fase=1),F(larg=1.05,alt=.96,dx=-1,fase=2)]
    A['death']=[F(flash=True,larg=1.16,alt=.84),F(poça=.25,fase=1),F(poça=.5,fase=2),F(poça=.75,fase=3),F(poça=1,fase=4),F(poça=1,larg=.7,fase=5,amp=.14)]
    return A
def goblin():
    F=goblin2.frame;A={}
    def parado(i,**k):
        b=[0,0,1,1,1,0][i%6];return F(bob=b,mao=(13,-17+b),mao2=(0,-16+b),**k)
    A['idle']=[parado(i) for i in range(6)]
    def anda(i):
        p=i/6;n=passo(p,5);f=passo(p+.5,5);b=[0,1,0,0,1,0][i]
        return F(bob=b,pes=((round(f[0])-1,f[1]),(round(n[0])+1,n[1])),mao=(13+1.5*C(2*pi*p),-17+b),mao2=(-1-1.5*C(2*pi*p),-16+b),cut=-35+6*C(2*pi*p),ux=1,hx=0)
    A['walk']=[anda(i) for i in range(6)]
    P=dict(pes=((-5,0),(6,0)))
    A['attack']=[F(mao=(9,-29),cut=-105,hx=-1,**P),F(mao=(6,-32),cut=-135,ux=-1,hx=-1,bob=-1,**P),
      F(mao=(16,-25),cut=-25,ux=2,hx=2,**P),F(mao=(18,-13),cut=48,ux=3,hx=3,bob=1,**P),F(mao=(17,-13),cut=42,ux=2,hx=2,bob=1,**P),parado(0)]
    R=dict(ux=-2,hx=-2,olho='dor',mao=(11,-18),cut=-60,pes=((-5,0),(4,1)))
    A['hurt']=[F(flash=True,**R),F(**R),F(ux=-1,olho='dor')]
    cai=dict(olho='dor',mao=(12,-19),cut=-70,mao2=(-2,-18))
    A['death']=[F(flash=True,**R),F(**R),F(giro=-25,dx=-1,**cai),F(giro=-58,dx=-2,**cai),F(giro=-90,dx=-3,**cai),F(giro=-90,dx=-3,**cai)]
    return A
# Variações por troca de cores (sempre dentro da paleta do jogo): ratazana gigante parda e hobgoblin rubro de couro azulado.
PARDA={'b4b4b4':'bf6f4a','858585':'8a4836','5d5d5d':'5d2c28','3d3d3d':'391f21','272727':'1c121c','c7cfdd':'e69c69','92a1b9':'bf6f4a'}
RUBRO={'99e65f':'edab50','5ac54f':'e07438','33984b':'c64524','1e6f50':'8e251d','134c4c':'571c27',
 'bf6f4a':'657392','8a4836':'424c6e','5d2c28':'2a2f4e','391f21':'1a1932'}
# id: (quadros, escala no jogo, [duração do ataque, quadro do golpe], troca de cores)
# Os slimes vêm do pacote Craftpix (slimes.py → slimes.json); o slime desenhado por código (slime2.py) ficou de fora.
BICHOS={'w_rat':(rato,.72,[.5,2],None),'w_rat_gigante':(rato,.9,[.55,2],PARDA),
}
if __name__=='__main__':
    from pixel import folha
    import sys
    for k,(f,*_) in BICHOS.items():
        if len(sys.argv)>1 and sys.argv[1] not in k:continue
        A=f();fr=A['idle'][:2]+A['walk']+A['attack']+A['hurt']+A['death']
        folha(fr,3,f'/tmp/an_{k}.png',crop=(6,30,106,90))
