"""Sons do altar da Encantadora (24/12/2026). Tudo sai de gravações que o jogo já tem: nenhuma foi gerada para isto.
Uso: python3 ferramentas/som-altar.py [--grava] [pasta para ouvir]. Sem --grava só mede e escreve os WAV na pasta.
A escada das raridades sobe em Dó maior, o tom de efeitos/lendario: pedra muda, Dó, Mi, Sol e o acorde inteiro."""
import sys
from oficina_som import *
# A jóia tem um sino de cristal em Ré (2.375 e 4.681 Hz): dois semitons abaixo é Dó.
def sino(s,dur=1.2,g0=0,brilho=0):
    x=fita(p('efeitos/joia',.128,None,1,400),-2+s);x=hp(x,900)
    if brilho:x=agudo(x,6000,brilho)
    return forma(cheio(borda(x[:int(dur*SR)],1,int(dur*500))),[(0,g0),(dur,g0-10)])
def nota(s,dur,ini=.25):
    """Corpo cantado: o miolo do acorde de efeitos/lendario, sem o golpe da frente."""
    return cheio(borda(fita(p('efeitos/lendario',ini,None,30,300),s)[:int(dur*SR)],25,int(dur*600)))
def pedra(g=0,s=0):return cheio(lp(fita(p('passos/pedra-03',0,.16,1,60),s),2600))
def soco(s=0,dur=.45):return cheio(lp(fita(p('magia/granito',0,.5,1,250),s),900)[:int(dur*SR)])
def estalo(s=0):return cheio(hp(fita(p('passos/pedra-01',0,.045,.5,25),s),700))
def centelha(s=0,dur=.17):return cheio(hp(fita(p('magia/faisca',0,.17,1,90),s),1800)[:int(dur*SR)])
def arcano(n,s=0,a=0,b=None):return cheio(hp(fita(p(f'combate/arcano-{n}',a,b,2,160),s),300))
def fole(dur,rev=True):
    """Sopro de energia: efeitos/encanto de trás para a frente, que cresce até o fim."""
    x=le('efeitos/encanto')[int(.2*SR):int((.2+dur)*SR)];return cheio(borda(hp(x[::-1] if rev else x,180),60,12))
R={}
# Peça posta no altar: metal que encosta na pedra e o altar que acorda.
R['peca']=(mix(1.0,(soco(1),0,-3),(pedra(),.004,-5),(cheio(hp(fita(p('combate/aco-2',0,.42,1,220),3),500)),.006,-13),(sino(-12,.8),.03,-17),(nota(-12,.85),.05,-15)),-27,-5)
# Peça tirada: raspa leve e solta.
R['tira']=(mix(.42,(cheio(hp(p('combate/aco-3',0,.3,1,160)[::-1],700)),0,-14),(estalo(-3),.27,-6),(pedra(0,3),.275,-13)),-30,-11)
# Selo: carimbo pesado na cera e o brilho que fica.
R['selo']=(mix(.85,(cheio(lp(fita(p('combate/couro-1',0,.22,1,90),-4),1800)),0,-3),(soco(4,.25),.004,-12),(cheio(hp(fita(p('combate/couro-1',0,.22,1,90),2),900)),.002,-7),(sino(7,.75),.05,-2),(centelha(4),.055,-9)),-27,-6)
# Carga do 1º sorteio: cresce por 1,48 s, o tempo exato das pedras piscando, e some quando elas param.
c=mix(1.75,(fole(1.48),0,-2),(cheio(borda(lp(fita(p('magia/mage-f',0,None,300,20),-2),700)[:int(1.48*SR)],500,30)),0,-9),(forma(cheio(borda(fita(p('combate/arcano-3',0,None,60,60),-7,9),80,40)),[(0,-6),(.6,0)]),.62,-12),(nota(-12,1.4,.4)[::-1],.08,-13))
R['carga']=(borda(forma(c,[(0,-16),(.5,-9),(1.1,-3),(1.47,0),(1.56,-14),(1.75,-40)]),40,60),-25,-6)
# Roda girando: três cliques de pedra e cristal, para não soar metralhadora.
for n,(s,q) in enumerate([(0,0),(2,2),(-2,4)],1):R[f'giro-{n}']=(mix(.1,(estalo(s),0,-2),(sino(q-5,.09,0),.001,-13)),-25,-6)
# Uma pedra de runa acende (quantidade): batida funda e uma ponta de cristal. O jogo sobe a altura a cada pedra.
R['runa']=(mix(.6,(soco(3,.4),0,-2),(estalo(-4),0,-7),(sino(-5,.55),.008,-11),(arcano(1,-5,0,.4),.01,-17)),-27,-5)
# A escada das raridades: cada degrau é mais longo, mais cheio e uma nota acima.
R['r0']=(mix(.45,(soco(2,.35),0,-3),(pedra(),0,-5),(estalo(-5),0,-8),(sino(-12,.3),.006,-20)),-27,-7)
R['r1']=(mix(.75,(soco(3,.35),0,-6),(estalo(-3),0,-8),(sino(0,.7),.006,-7),(centelha(),.01,-18)),-27,-6)
R['r2']=(mix(1.0,(soco(3,.4),0,-6),(sino(4,.95),.006,-3),(sino(0,.6),.07,-13),(arcano(1,-1),.012,-14),(nota(-12,.85),.03,-10)),-26,-5)
R['r3']=(mix(1.45,(fole(.2),0,-14),(soco(1,.45),.16,-3),(sino(7,1.2),.166,-6),(sino(4,.9),.25,-11),(sino(0,.8),.33,-14),(arcano(4,-2),.17,-11),(nota(0,1.15),.18,-9),(cheio(lp(fita(p('magia/mage-r',0,1.1,1,600),-2),500)),.16,-9)),-24.5,-4.5)
R['r4']=(mix(2.5,(fole(.3),0,-12),(soco(-2,.5),.26,-1),(cheio(lp(fita(p('magia/mage-fim',0,1.4,1,800),-2),420)),.26,-8),(p('efeitos/lendario',0,None,1,700),.27,-1),(sino(0,1.4),.27,-9),(sino(4,1.4),.36,-9),(sino(7,1.4),.45,-8),(sino(12,1.6),.56,-7),(centelha(2),.6,-15),(centelha(5),.72,-18),(arcano(4,0),.28,-13)),-22,-3.5)
# Ficar com o novo: a energia entra no metal e o metal responde.
R['sela']=(mix(1.9,(fole(.42),0,-6),(cheio(hp(p('efeitos/forja',0,.36,1,220),500)),.4,-9),(soco(0,.4),.4,-3),(nota(0,1.4),.42,-6),(sino(0,1.2),.41,-9),(sino(7,1.2),.5,-11),(cheio(hp(p('efeitos/encanto',.2,1.6,1,700),1200)),.41,-12)),-24,-4.5)
# Manter o atual: a energia volta para a pedra.
R['volta']=(mix(.85,(forma(fole(.7,False),[(0,0),(.7,-14)]),0,-7),(cheio(borda(fita(p('combate/arcano-3',0,None,2,120),2,-9),10,150)),0,-13),(soco(0,.35),.4,-9)),-29,-9)
def tudo():
    return {k:nivela(hp(sala(borda(x,.5,30),.55,.1,3800,14,7)[:len(x)+int(.12*SR)],70,4),m,t) for k,(x,m,t) in R.items()}
if __name__=='__main__':
    pasta=next((a for a in sys.argv[1:] if not a.startswith('-')),None);S={q:borda(x,.5,40) for q,x in tudo().items()};M={q:mp3(x,96) for q,x in S.items()}
    for q,b in M.items():
        y=decodifica(b);print(f'{q:8} {len(y)/SR:5.2f}s médio {db(np.sqrt((y**2).mean())):6.1f} pico {db(np.abs(y).max()):5.1f} percebido {k(y):6.1f} no celular {k(hp(y,400,4)):6.1f} {len(b)/1024:5.1f} KB')
        if pasta:open(f'{pasta}/{q}.mp3','wb').write(b)
    print('total',round(sum(map(len,M.values()))/1024),'KB')
    if '--grava' in sys.argv:grava({f'efeitos/altar-{q}.mp3':b for q,b in M.items()},'efeitos')
