#!/usr/bin/env python3
"""Sons dos três mundos de pesadelo das rupturas (lago, tear e serra): vozes dos chefes, golpes, mecânicas, gritos espaçados e o fundo de cada mapa.
Uso: SOM_BRUTO=/pasta/das/gravações python3 som-pesadelos.py [pasta de prova] [--grava] [filtro]
As 41 gravações saíram do ElevenLabs em 28/12/2026 (descrições originais, sem nome de filme nem de personagem). Guardadas em rupterya/som-e-mecanicas-pesadelos/gravacoes."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from oficina_som import *
import importlib;amb=importlib.import_module('som-ambientes')
c=cheio
def volta_laco(x,P,X=.25):
    """Miolo que emenda nele mesmo: o que sobra depois de P segundos entra por cima do começo."""
    N=int(P*SR);w=int(X*SR);y=x[:N].copy();s=x[N:N+w];r=np.sqrt(np.linspace(0,1,len(s)));y[:len(s)]=y[:len(s)]*r+s*r[::-1];return y
def laco(y):s=int(.2*SR);n=len(y);return np.concatenate([np.tile(y,-(-s//n))[-s:],y,np.tile(y,-(-(s+2205)//n))[:s+2205]])
def acorda(de,ate,rampa,dur):
    """Gravação do motor em rotação que sobe: [(s, semitons)] na fita."""
    n=int(dur*SR);v=2**(np.interp(np.arange(n)/SR,*zip(*rampa))/12);q=np.cumsum(v)+de*SR;return lambda x:np.interp(np.minimum(q,len(x)-1),np.arange(len(x)),x)
MOTOR=lambda:grave(hp(le('serra-marcha'),45),140,5)
RONCO=lambda:c(volta_laco(np.concatenate([MOTOR(),MOTOR()[:int(.4*SR)]]),4))
def berro(s=0,seg=1.6):
    """Serra acelerada sem fim: o trecho cheio de `serra-forte`, com corpo de `serra-acelera` por baixo."""
    a=le('serra-forte')[int(1.32*SR):int(2.58*SR)];b=fita(le('serra-acelera')[int(.42*SR):int(1.02*SR)],-2);x=c(a);y=np.zeros(int((seg+.3)*SR));p_=0;X=int(.12*SR)
    for fonte,g,passo in ((x,1.,len(x)),(c(b),.7,len(b))):
        i=0;w=np.sin(np.linspace(0,np.pi/2,X))
        while i<len(y):
            f=fonte.copy();f[:X]*=w;f[-X:]*=w[::-1];q=f[:len(y)-i];y[i:i+len(q)]+=g*q;i+=passo-X
    return fita(satura(grave(c(y),120,4),1.6),s) if s else satura(grave(c(y),120,4),1.6)
V=lambda n,a,b,fi=3,fo=80,s=0,s2=None:c(fita(p(n,a,b,fi,fo),s,s2)) if s or s2 is not None else c(p(n,a,b,fi,fo))
def tesourao(s):
    """A tesoura grande: a raspada da abertura vem baixa na gravação e sobe aqui; as lâminas batem a 0,34 s."""
    v=2**(-s/12);x=forma(p('tesoura-abre',1.035-.34/v,1.6,40,350),[(0,12),(.27/v,12),(.325/v,0),(1,0)]);return c(fita(x,s))
pancada=lambda s=0,dur=.5:c(lp(forma(fita(p('combate/rocha-2'),-9+s),[(0,0),(dur,-22)]),260))
longe=lambda x,corte,t60=2.6,m=.55:sala(lp(hp(x,180),corte),t60,m,corte,55)
# nome: (som, volume percebido, teto)
S={
 # ── Algoz do Lago: bota encharcada na tábua, taco de madeira, peito cheio de água. No ataque comum a madeira estala a 0,088 s, a folga que audio.js dá
 'bestiario/q_carrasco/alerta':(lambda:mix(1.25,(c(sala(hp(le('lago-gemido')[int(.16*SR):],40),.7,.25,1800)),0,0),(V('agua-morta',.02,.7,20,300,-4),.05,-14)),-21,-6),
 'bestiario/q_carrasco/ataque-1':(lambda:mix(.8,(V('taco-bate',.137,.95,12,260),0,0),(pancada(1,.35),.083,-8)),-19.4,-5),
 'bestiario/q_carrasco/ataque-2':(lambda:mix(.8,(V('taco-bate',.145,.95,12,260,-2),0,0),(pancada(-1,.35),.083,-8)),-19.4,-5),
 # o corpo bate a 0,97 s e o taco quica na tábua logo depois
 'bestiario/q_carrasco/queda':(lambda:mix(2.7,(V('lago-gemido',.18,1.45,6,300,-4,-9),0,-1),(pancada(-2),.95,-3),(V('lago-cai',0,2.0,2,700,-2),.97,0),(V('taco-chao',.045,.6,2,200,5),1.03,-9),(V('taco-chao',.045,.4,2,160,8),1.17,-15)),-18.3,-5),
 'bestiario/q_carrasco/movimento-1':(lambda:mix(.42,(V('passo-doca',.15,.55,3,200),0,0)),-23.2,-7),
 'bestiario/q_carrasco/movimento-2':(lambda:mix(.42,(V('passos-lago',.53,.93,3,200),0,0)),-23.2,-7),
 'pesadelos/lago-passo-1':(lambda:mix(.95,(V('passo-doca',.15,1.0,2,320,-3),0,0),(pancada(),0,-5),(V('agua-morta',.38,.95,4,350,3),.02,-13)),-17.5,-4),
 'pesadelos/lago-passo-2':(lambda:mix(.95,(V('passos-lago',.53,1.25,2,320,-2),0,0),(pancada(2),0,-6),(V('lago-cai',.02,.6,4,400,2),.02,-14)),-17.5,-4),
 # arrasta o taco na tábua, corta o ar e desce no chão a 1,60 s
 'pesadelos/lago-taco':(lambda:mix(2.7,(V('taco-arrasta',.1,1.42,60,200,-1),0,-13),(V('taco-bate',.06,1.0,20,250,-3),1.432,-5),(V('taco-chao',0,1.7,3,500,-1),1.542,0),(pancada(-1,.6),1.595,-4)),-17.5,-4),
 # a água sobe e estoura a 0,41 s
 'pesadelos/lago-agua':(lambda:mix(1.6,(V('agua-morta',0,1.55,10,500),0,0),(V('lago-gemido',.3,.85,20,200,-6),.05,-13)),-19,-5),
 'pesadelos/timao-1':(lambda:mix(1.0,(V('timao',1.18,2.12,20,150),0,0)),-21,-6),
 'pesadelos/timao-2':(lambda:mix(1.0,(V('timao',1.72,2.62,20,150,-1.5),0,0)),-21,-6),
 'pesadelos/comporta':(lambda:mix(2.3,(V('comporta',.12,2.2,5,600),0,0),(V('lago-cai',0,1.6,30,600,-5),.12,-8),(pancada(-3,.8),.2,-2)),-17.5,-4),
 # ── Pesadelo: tesoura grande, linha que arrebenta, ar que some. As lâminas fecham a 0,088 s no ataque comum
 'bestiario/q_tecelao/alerta':(lambda:mix(1.15,(c(sala(hp(le('sombra-rosna')[int(.12*SR):int(1.2*SR)],60),.9,.25,2600)),0,0)),-21,-6),
 'bestiario/q_tecelao/ataque-1':(lambda:mix(.75,(V('tesoura-abre',.945,1.55,10,250),0,0),(V('rasgo',.44,.9,10,220,3),.09,-15)),-19.4,-5),
 'bestiario/q_tecelao/ataque-2':(lambda:mix(.75,(V('tesoura-abre',.955,1.55,10,250,-2),0,0),(V('rasgo',.44,.9,10,220),.09,-15)),-19.4,-5),
 # a tesoura fecha sozinha a 0,94 s, ele tomba a 1,35 e vira cinza dali em diante
 'bestiario/q_tecelao/queda':(lambda:mix(2.95,(V('sombra-cai',.34,2.6,4,600,-1,-4),0,0),(V('tesoura-abre',.98,1.55,8,300,-2),.88,-3),(pancada(0,.4),1.33,-5),(c(lp(V('sombra-queima',.15,1.35,250,600),5200)),1.65,-11)),-18.3,-5),
 'bestiario/q_tecelao/movimento-1':(lambda:mix(.34,(c(lp(borda(fita(p('passos/pedra-01'),-4),3,90),1500)),0,0),(c(hp(V('tesoura-abre',.1,.4,60,160),2500)),.02,-19)),-25.5,-9),
 'bestiario/q_tecelao/movimento-2':(lambda:mix(.34,(c(lp(borda(fita(p('passos/pedra-03'),-4),3,90),1500)),0,0),(c(hp(V('tesoura-abre',.4,.7,60,160,-1),2500)),.02,-19)),-25.5,-9),
 # a tesoura do sonho abre raspando e fecha a 0,34 s do começo
 'pesadelos/tear-corta-1':(lambda:mix(1.25,(tesourao(-3),0,0),(pancada(3,.3),.335,-7),(V('rasgo',.44,1.2,8,350),.34,-13)),-18,-4),
 'pesadelos/tear-corta-2':(lambda:mix(1.25,(tesourao(-5),0,0),(pancada(1,.3),.335,-7),(V('rasgo',.44,1.2,8,350,-3),.34,-13)),-18,-4),
 # puxa o ar por 0,9 s, a tesoura corta as linhas a 1,05 s e o sono cai num baque
 'pesadelos/tear-sono':(lambda:mix(2.4,(borda(c(hp(V('copias',.1,1.05,40,200,-5),120))[::-1],500,5),.0,-6),(V('sono',.17,1.9,4,700),.99,0),(V('fios-corta',.98,1.34,4,120),.962,-3),(V('tesoura-abre',.98,1.5,4,250),1.0,-7),(V('sombra-rosna',.5,1.1,60,300,-9),.95,-13)),-18.5,-5),
 'pesadelos/tear-copias':(lambda:mix(1.7,(V('copias',.08,1.7,10,600),0,0),(V('tesoura-abre',.05,.86,60,200,3),.12,-9)),-18,-4.5),
 'pesadelos/tonel':(lambda:mix(2.9,(V('carga-cai',1.02,1.5,2,200,5),0,-6),(V('tonel',0,2.8,1,800),.03,0),(c(p('combate/fogo-2')),.2,-4),(c(lp(forma(V('tonel',.6,2.9,200,900,-3),[(0,0),(2.3,-8)]),2600)),.3,-9)),-17,-4),
 'pesadelos/tear-queima':(lambda:mix(1.7,(V('sombra-queima',0,1.6,5,450),0,0)),-18.5,-5),
 # ── Açougueiro: a serra de verdade
 'bestiario/q_acougueiro/alerta':(lambda:mix(1.35,(c(sala(grave(hp(le('bruto-urro'),50),160,4),.6,.22,2400)),0,0)),-20.5,-6),
 'bestiario/q_acougueiro/ataque-1':(lambda:mix(.8,(V('serra-passa',.1,.85,10,260),0,0),(V('serra-corte',.2,.6,10,200),.2,-5)),-19.4,-5),
 'bestiario/q_acougueiro/ataque-2':(lambda:mix(.8,(V('serra-passa',.1,.85,10,260,-2),0,0),(V('serra-corte',.85,1.3,10,200,-1),.2,-5)),-19.4,-5),
 # solta a serra: ela quica a 0,51 s e a 0,81 s, junto com o corpo, e o motor morre no chão
 'bestiario/q_acougueiro/queda':(lambda:mix(2.7,(V('serra-engasga',.3,1.3,4,200,0,-5),0,-2),(c(fita(p('bruto-urro',.05,1.35,8,350),-2,-8)),.05,0),(V('carga-cai',1.03,1.6,2,250,2),.5,-7),(pancada(-2,.8),.79,-1),(V('carga-cai',1.03,1.7,2,300),.81,-6),(V('serra-engasga',.3,1.5,60,600,-5,-14),.95,-9),(V('ganchos',2.1,2.9,4,300),1.7,-14)),-18.3,-5),
 'bestiario/q_acougueiro/movimento-1':(lambda:mix(.34,(c(lp(borda(fita(p('passos/pedra-02'),-7),2,90),1400)),0,0),(V('ganchos',2.12,2.4,4,120,2),.03,-20)),-23.5,-7),
 'bestiario/q_acougueiro/movimento-2':(lambda:mix(.34,(c(lp(borda(fita(p('passos/pedra-04'),-8),2,90),1400)),0,0)),-23.5,-7),
 # um puxão da corda: o motor tosse e morre
 'pesadelos/serra-puxa-1':(lambda:mix(.62,(V('serra-corda',.30,.86,3,130),0,0),(c(lp(V('serra-engasga',.34,.72,8,160,-2),2500)),.08,-6)),-19.5,-5),
 'pesadelos/serra-puxa-2':(lambda:mix(.62,(V('serra-corda',.30,.80,3,130,-1.5),0,0),(c(lp(V('serra-engasga',.42,.86,8,160,1),2800)),.07,-4)),-19.5,-5),
 # pega de primeira e grita duas vezes antes de cair na marcha
 'pesadelos/serra-liga':(lambda:mix(3.0,(V('serra-corda',.30,.7,3,100),0,-3),(V('serra-acelera',0,2.9,15,700),.1,0),(c(grave(V('serra-acelera',0,2.0,15,500,-5),110,6)),.1,-9)),-16.5,-3.5),
 'pesadelos/serra-passa':(lambda:mix(1.15,(V('serra-passa',.06,1.2,8,420),0,0),(c(berro(1,.7)[:int(.6*SR)])*np.hanning(int(.6*SR)),.02,-7)),-17,-4),
 'pesadelos/serra-corta':(lambda:mix(1.2,(V('serra-corte',.2,1.35,6,250),0,0),(V('serra-corte',.65,1.5,6,250,-4),.0,-7),(c(p('combate/aco-2')),.05,-10)),-17,-4),
 'pesadelos/serra-engasga':(lambda:mix(1.5,(V('serra-engasga',.30,1.75,4,300),0,0),(c(borda(fita(berro(0,.6)[:int(.6*SR)],0,-14),2,420)),0,-7)),-17.5,-4.5),
 'pesadelos/guincho-1':(lambda:mix(.95,(V('guincho',.38,1.05,4,120),0,0)),-20,-5),
 'pesadelos/guincho-2':(lambda:mix(.95,(V('guincho',.60,1.32,4,120,-1.5),0,0)),-20,-5),
 'pesadelos/carga':(lambda:mix(2.0,(V('guincho',.9,1.35,20,120,3),0,-10),(V('carga-cai',1.03,2.4,1,500,-2),.22,0),(pancada(-3,.9),.22,-1),(V('ganchos',2.1,2.95,4,400,-2),.7,-14)),-16.5,-3.5),
 # ── Ao longe, um de cada vez, com silêncio no meio
 'pesadelos/grito-1':(lambda:longe(borda(le('grito-1')[:int(2.7*SR)],60,500),3600),-23.5,-9),
 'pesadelos/grito-2':(lambda:longe(borda(le('grito-2')[:int(2.4*SR)],60,500),3000),-23.5,-9),
 'pesadelos/grito-3':(lambda:longe(borda(le('grito-3')[int(.3*SR):int(2.6*SR)],20,300),1700,1.8,.45),-24,-9),
 'pesadelos/grito-4':(lambda:longe(borda(le('grito-4')[:int(2.4*SR)],60,500),3300,3.2,.65),-23.5,-9),
 'pesadelos/grito-5':(lambda:longe(borda(le('grito-5')[int(.36*SR):int(2.8*SR)],15,500),2600,3.4,.65),-23.5,-9),
 'pesadelos/grito-6':(lambda:longe(borda(le('grito-6')[int(.26*SR):int(2.9*SR)],30,600),3200,2.8,.6),-23.5,-9),
 'pesadelos/longe-porta':(lambda:longe(borda(le('porta')[int(.4*SR):],20,600),2200,2.8,.5),-25,-9),
 'pesadelos/longe-ganchos':(lambda:sala(borda(hp(le('ganchos')[int(.6*SR):],250),40,500),1.8,.35,5000,30),-27,-10),
 'pesadelos/longe-serra':(lambda:longe(c(borda(le('serra-acelera'),30,800)),1300,2.6,.6),-27,-10),
 'pesadelos/longe-tabua':(lambda:sala(borda(hp(fita(le('timao')[int(.8*SR):int(1.75*SR)],-5),90),80,350),1.6,.35,2600,30),-27,-10),
 'pesadelos/longe-agua':(lambda:sala(borda(lp(fita(le('lago-cai')[:int(1.6*SR)],-1),1800),4,700),2.2,.5,1800,50),-27,-10),
}
LACOS={'pesadelos/serra-marcha':(RONCO,-20,-6),'pesadelos/serra-berro':(lambda:c(volta_laco(berro(0,1.6),1.6,.2)),-18,-5)}
def nivel(x,perc,teto):
    x=x-x.mean(0)
    for _ in range(8):x=x*am(perc-k(x));x=limita(x,am(teto))
    return x
# ── fundo de cada mapa: quase só ar, para a música e o silêncio aparecerem
def f_lago(P=30):
    y=.60*amb.feq(amb.largo('margem',P,1,centro=.4,fatia=2.2,troca=.9,ate=3.9),[(60,-24),(150,-8),(500,0),(2500,0),(8000,-8)])*amb.onda(P,2,-7)
    y=amb.um(y+.34*amb.ronco(P,3,60,170,.8)*amb.onda(P,4,-9));return amb.fecha(y,-28,-10)
def f_tear(P=32):
    y=.55*amb.ronco(P,11,45,120,.9)*amb.onda(P,12,-12)+.30*amb.ronco(P,13,320,900,.6)*amb.onda(P,14,-18,3)+.16*amb.ronco(P,15,2200,5200,.4)*amb.onda(P,16,-20,5)
    return amb.fecha(amb.um(y),-28,-10)
def f_serra(P=30):
    t=np.arange(int(P*SR))/SR;zum=sum(g*np.sin(2*np.pi*60*h*t+h) for h,g in ((1,1),(2,.55),(3,.22),(5,.1)))[:,None]*[[1,.96]]
    y=.40*amb.ronco(P,21,50,150,.9)*amb.onda(P,22,-8)+.20*zum/np.sqrt((zum**2).mean())*amb.onda(P,23,-5)+.12*amb.ronco(P,24,900,2600,.6)*amb.onda(P,25,-12,4)
    return amb.fecha(amb.um(y),-28,-10)
FUNDOS={'ambientes/lago':f_lago,'ambientes/tear':f_tear,'ambientes/serra':f_serra}
def monta(n):
    if n in FUNDOS:return amb.encaixa(FUNDOS[n](),96,8)[1]
    if n in LACOS:f,q,t=LACOS[n];return mp3(laco(nivel(f(),q,t)),96)
    f,q,t=S[n];return mp3(nivel(borda(hp(f(),35),.5,25),q,t),96)
if __name__=='__main__':
    a=[v for v in sys.argv[1:] if not v.startswith('--')];pasta=a[0] if a else '/home/claude/som/pronto';filtro=a[1] if len(a)>1 else '';g={}
    from concurrent.futures import ProcessPoolExecutor
    L=[n for n in [*S,*LACOS,*FUNDOS] if filtro in n]
    with ProcessPoolExecutor(3) as ex:
        for n,b in zip(L,ex.map(monta,L)):
            c_=f'{pasta}/{n}.mp3';os.makedirs(os.path.dirname(c_),exist_ok=True);open(c_,'wb').write(b);g.setdefault(n.split('/')[0],{})[n+'.mp3']=b
    print({q:(len(v),round(sum(map(len,v.values()))/1e3)) for q,v in g.items()},'KB em',pasta)
    if '--grava' in sys.argv:
        if not os.path.exists(f'{WEB}/audio-pesadelos.json'):open(f'{WEB}/audio-pesadelos.json','w').write('{}\n')
        for q,v in g.items():grava(v,q)
        print('gravados')
