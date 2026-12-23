#!/usr/bin/env python3
"""Sons dos monstros novos (Vorgath, ratazanas e slimes), montados na mesa de som (oficina_som.py).
Uso: python3 som-monstros.py [pasta de prova] [--grava] [filtro]
Sem --grava só escreve os MP3 na pasta de prova. Com --grava, troca as chaves em audio-bestiario.json e audio-order.json.
Relógio do golpe (audio.js, enemy): de perto o som começa 0,088 s antes do contato; de longe, 0,046 s antes de o tiro sair.
No golpe em área (ataque2) o efeito cai no chão 0,52 s depois do tiro, ou seja, aos 0,566 s do arquivo."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from oficina_som import *
c=cheio;TIRO,CAI=.046,.566
# tipo: (duração, volume médio, teto do pico, volume percebido K), a régua dos 41 monstros que o jogo já tinha
TIPO=dict(alerta=(.80,-21.6,-6,-21),ataque=(.75,-22,-5,-19.4),ataque2=(1.35,-22,-4.5,-18.5),dano=(.40,-21.9,-7.5,-21.3),movimento=(.27,-22.4,-7,-23.2),queda=(1.10,-22,-5,-18.3))
def ruido(d,a,b,s=1):return c(bp(np.random.default_rng(s).standard_normal(int(d*SR)),a,b))
def cinza(d,s=3):
    """Corpo que vira cinza: chiado fino que cresce e some."""
    x=ruido(d,1800,9000,s)*(1+.7*np.sin(2*np.pi*11*np.arange(int(d*SR))/SR));return forma(x,[(0,-40),(d*.35,-4),(d*.5,0),(d,-34)])
def sussurro(d,s=5):
    """Voz sem corda vocal: ruído em três formantes que andam, com sílabas."""
    n=int(d*SR);t=np.arange(n)/SR;r=np.random.default_rng(s).standard_normal(n);y=sum(g*bp(r,f*.85,f*1.18) for f,g in ((760,1),(1500,.8),(3100,.5)))
    return c(y*(.25+.75*np.maximum(0,np.sin(2*np.pi*6.3*t+1))**1.5))
def meteoro(t,s=0):
    """Pedra em chamas batendo no chão aos t segundos (efeito pyro-meteoro)."""
    return [(c(p('ard-morte',.06,.62,1,120)),t-.024,-3),(c(fita(pico(p('pedra-fogo',.045,.95,1,260),1500,5),s)),t-.03,-3),(c(p('brasa-apaga',0,.9,1,350)),t-.01,-5),(c(hp(p('meteoro',.03,.8,1,300),48)),t-.01,-10),(c(p('combate/rocha-2')),t-.02,-6)]
def tentaculo(t,s=0):
    """Tentáculos rompendo o chão aos t segundos (efeito mb-tentaculo)."""
    q=2**(s/12);return [(c(fita(p('chao-rompe',.535,1.45,2,320),s)),t-.046/q,-1),(c(fita(pico(hp(p('tentaculo',1.06,1.95,2,260),55),900,5),s)),t-.108/q,-2),(c(fita(p('olh-molhado',1.40,2.05,2,200),s-1)),t,-5),(c(p('combate/rocha-3')),t-.13,-8)]
solta=lambda x,seg,fim=-16:forma(x,[(0,0),(seg,0),(len(x)/SR,fim)])
A,B,C=(lambda s=0,q=q:c(fita(p('cra-dentes',*q,1,25),s)) for q in ((.045,.115),(.872,.935),(1.002,1.065)))
def bate(*quando):return [((A,B,C)[i%3](s),t,g) for i,(t,s,g) in enumerate(quando)]
S={
 # Condenado: alma penada, voz rouca de homem, unhas e pés arrastados na cinza
 'inf_condenado/alerta':lambda:mix(.95,(sala(tom(p('cond-lamento',.03,.86,3,260),-3),.6,.25,2600),0,0)),
 'inf_condenado/ataque-1':lambda:mix(.75,(c(p('cond-garra',3.44,3.56,4,30)),0,-5),(c(p('combate/garra-2')),-.008,0),(c(p('combate/toque-3')),.083,-3),(c(fita(p('cond-voz',.985,1.42,3,120),-2)),0,-5)),
 'inf_condenado/ataque-2':lambda:mix(.75,(c(p('cond-garra',.285,.43,1,40)),.047,-3),(c(p('combate/garra-4')),-.012,0),(c(fita(p('cond-voz',2.835,3.3,3,140),-3)),0,-4)),
 'inf_condenado/dano':lambda:mix(.40,(hp(c(fita(p('cond-voz',.985,1.45,2,110),1)),90),0,0)),
 'inf_condenado/queda':lambda:mix(1.10,(c(agudo(p('cond-morte',.02,1.2,2,300),3000,3)),0,0),(cinza(.85),.25,-13)),
 'inf_condenado/movimento-1':lambda:mix(.27,(c(p('passo-cinza',1.085,1.31,1,70)),0,0),(c(lp(fita(p('passos/terra-02'),-6),500)),0,-5)),
 'inf_condenado/movimento-2':lambda:mix(.27,(c(p('passo-cinza',.33,.50,3,50)),0,0),(c(p('passo-cinza',1.955,2.12,1,60)),.035,-9),(c(lp(fita(p('passos/terra-04'),-6),500)),0,-5)),
 # Condenado em Chamas: grito rasgado, tocha que varre e brasa que estala
 'inf_ardente/alerta':lambda:mix(.85,(satura(c(tom(p('ard-voz',.03,.88,3,220),-5)),1.6),0,0),(c(p('ard-golpe',2.70,3.25,10,150)),.02,-7)),
 'inf_ardente/ataque-1':lambda:mix(.75,(c(p('ard-golpe',2.79,3.30,3,160)),0,0),(c(p('combate/fogo-2')),.04,-6),(c(fita(p('ard-voz',.36,.70,6,110),-5)),0,-7),(c(p('combate/toque-2')),.083,-4),(c(hp(p('pedra-fogo',.33,.65,1,80),2500)),.10,-10)),
 'inf_ardente/ataque-2':lambda:mix(.75,(c(p('ard-golpe',3.60,3.93,3,120)),0,0),(c(p('ard-golpe',1.98,2.42,8,150)),0,-7),(c(p('combate/fogo-4')),.02,-6),(c(fita(p('ard-voz',.95,1.28,6,110),-6)),0,-6),(c(p('combate/toque-4')),.075,-5),(c(hp(p('ard-morte',.18,.6,1,90),2500)),.12,-11)),
 'inf_ardente/dano':lambda:mix(.40,(c(fita(p('ard-voz',.36,.76,4,120),-3)),0,0),(c(hp(p('ard-morte',.2,.65,2,100),2200)),.01,-8)),
 'inf_ardente/queda':lambda:mix(1.10,(c(fita(p('ard-voz',1.75,2.5,4,220),-3,-10)),0,-1),(c(p('brasa-apaga',0,.95,12,350)),.16,-2),(c(p('ard-morte',.055,.7,1,200)),.22,-6),(c(hp(p('pedra-fogo',.30,1.2,2,250),1500)),.34,-9),(cinza(.7,8),.38,-16)),
 'inf_ardente/movimento-1':lambda:mix(.27,(c(p('passo-cinza',1.955,2.13,1,70)),0,-2),(c(p('cra-chama',1.32,1.58,25,90)),0,-3),(c(hp(p('pedra-fogo',.33,.55,1,60),3000)),.03,-10),(c(lp(fita(p('passos/terra-01'),-7),450)),0,-6)),
 'inf_ardente/movimento-2':lambda:mix(.27,(c(p('passo-cinza',2.715,2.93,1,80)),0,-2),(c(p('cra-chama',2.42,2.68,25,90)),0,-3),(c(hp(p('ard-morte',.2,.45,1,60),3000)),.04,-10),(c(lp(fita(p('passos/terra-03'),-7),450)),0,-6)),
 # Diabrete Rubro: risada fina, cuspe de fogo, asas de couro
 'inf_diabrete/alerta':lambda:mix(.80,(c(fita(p('dia-riso',.035,.88,2,60),1)),0,0)),
 'inf_diabrete/ataque-1':lambda:mix(.75,(c(fita(p('dia-grito',.085,.21,2,50),3)),0,-6),(c(hp(p('dia-cuspe',.215,.95,5,320),80)),0,0),(forma(ruido(.22,2200,8000),[(0,-20),(.03,0),(.22,-30)]),.01,-15),(c(p('combate/fogo-3')),.02,-8)),
 'inf_diabrete/ataque-2':lambda:mix(.75,(c(fita(p('dia-riso',1.77,1.885,2,30),3)),0,-6),(c(hp(fita(p('cra-chama',2.51,2.98,5,200),3),80)),0,0),(c(p('combate/fogo-1')),.02,-5),(forma(ruido(.22,2500,9000,2),[(0,-20),(.03,0),(.22,-30)]),.01,-15)),
 'inf_diabrete/ataque2':lambda:mix(1.35,(c(fita(p('dia-grito',.085,.55,3,150),-1,4)),0,-6),(c(hp(p('dia-cuspe',.19,.62,5,200),80)),0,-4),(c(p('dia-cuspe',.08,.55,1,1)[::-1]),CAI-.47,-9),*meteoro(CAI,1)),
 'inf_diabrete/dano':lambda:mix(.40,(c(fita(p('dia-grito',1.27,1.72,3,110),1)),0,0)),
 'inf_diabrete/queda':lambda:mix(1.10,(c(p('brasa-apaga',0,.7,1,300)),0,-4),(c(p('olh-estouro',.07,.34,1,60)),0,-6),(c(fita(p('dia-grito',1.62,2.55,4,300),1,-9)),.02,-1)),
 'inf_diabrete/movimento-1':lambda:mix(.30,(c(hp(p('dia-asa',.985,1.31,4,50),70)),0,0)),
 'inf_diabrete/movimento-2':lambda:mix(.30,(c(hp(fita(p('dia-asa',.955,1.13,4,40),-1),70)),.13,0),(c(hp(p('dia-asa',.755,.87,4,30),70)),0,-3)),
 # Crânio em Chamas: dentes que batem, osso oco, sopro de fogo
 'inf_cranio/alerta':lambda:mix(.72,(sala(mix(.62,*bate((0,0,0),(.088,-1,-2),(.168,1,-1),(.242,-1,-3),(.312,0,-2),(.378,2,-4),(.440,-1,-3))),.2,.3,4200),0,0),(c(p('cra-chama',1.2,1.8,60,250)),0,-17)),
 'inf_cranio/ataque-1':lambda:mix(.75,(A(-1),0,-4),(c(hp(p('sopro-dragao',.15,.88,4,260),90)),.004,0)),
 'inf_cranio/ataque-2':lambda:mix(.75,(C(-2),0,-4),(B(-1),.05,-8),(solta(c(hp(fita(p('cra-sopro',.42,1.25,10,330),2),110)),.16,-15),0,-1),(c(p('brasa-apaga',.02,.6,6,260)),0,-3)),
 'inf_cranio/ataque2':lambda:mix(1.35,(B(-3),0,-4),(A(-3),.07,-6),(satura(c(hp(fita(p('cra-sopro',.06,.52,5,220),-3),70)),1.6),0,-4),(c(fita(p('cra-sopro',.1,.6,1,1)[::-1],2)),CAI-.44,-12),*meteoro(CAI,-2)),
 'inf_cranio/dano':lambda:mix(.40,(c(fita(p('ossos-cai',.535,.80,1,80),1)),0,0),(c(fita(p('cra-quebra',.03,.26,1,80),2)),0,-4),(A(1),.085,-4),(c(p('ard-golpe',.22,.56,5,120)),0,-10)),
 'inf_cranio/queda':lambda:mix(1.10,(c(p('ossos-cai',.045,1.12,1,120)),0,0),(c(p('cra-quebra',.025,.5,1,150)),0,-4),(c(hp(p('cra-quebra',1.72,2.5,8,220),400)),.28,-8),(c(p('brasa-apaga',0,.75,2,350)),0,-6),(B(-4),.33,-8)),
 'inf_cranio/movimento-1':lambda:mix(.30,(c(p('cra-chama',2.48,2.80,40,120)),0,0)),
 'inf_cranio/movimento-2':lambda:mix(.30,(c(fita(p('cra-chama',1.30,1.66,40,130),2)),0,0)),
 # Olho do Abismo: carne molhada, garganta sem boca, raio grave
 'inf_olho/alerta':lambda:mix(.80,(c(hp(fita(p('olh-gemido',.36,1.12,3,200),-1),60)),0,0),(c(p('olh-molhado',1.42,1.62,2,60)),.03,-9)),
 'inf_olho/ataque-1':lambda:mix(.75,(solta(c(pico(hp(p('olh-raio',.413,1.12,1,220),75),900,6)),.14),0,0)),
 'inf_olho/ataque-2':lambda:mix(.75,(solta(c(pico(hp(fita(p('olh-raio',1.94,2.66,1,220),1),75),1100,6)),.14),0,0)),
 'inf_olho/ataque2':lambda:mix(1.35,(forma(c(pico(hp(fita(p('olh-raio',.42,1.05,30,60),-6,5),70),900,5)),[(0,-14),(.05,-6),(.45,0),(.52,-20)]),0,-4),*tentaculo(CAI)),
 'inf_olho/dano':lambda:mix(.40,(c(p('olh-molhado',1.435,1.68,1,80)),0,0),(c(fita(p('olh-gemido',.5,.92,4,120),5)),0,-4)),
 'inf_olho/queda':lambda:mix(1.10,(c(p('olh-estouro',.06,.62,1,120)),0,0),(c(p('olh-molhado',1.66,2.06,4,90)),.30,-7),(c(p('olh-molhado',1.42,1.62,4,60)),.62,-12),(c(fita(p('olh-gemido',.5,1.5,5,300),2,-7)),.02,-7)),
 'inf_olho/movimento-1':lambda:mix(.30,(c(p('olh-molhado',1.68,1.99,12,80)),0,0),(c(p('combate/pena-2')),0,-12)),
 'inf_olho/movimento-2':lambda:mix(.30,(c(p('olh-molhado',2.79,3.03,12,70)),0,0),(c(p('combate/pena-3')),0,-12)),
 # Ancião: voz funda, cajado na pedra, magia sombria sussurrada
 'inf_anciao/alerta':lambda:mix(.88,(c(hp(p('anc-voz',1.04,1.95,3,240),60)),0,0)),
 'inf_anciao/ataque-1':lambda:mix(.75,(c(p('anc-passo',1.675,1.92,1,80)),TIRO-.03,-6),(c(agudo(hp(p('sussurro-magia',.56,1.28,5,320),55),1500,6)),0,0),(c(pico(hp(p('anc-magia',.748,1.6,2,330),50),350,5)),0,-4),(forma(sussurro(.6),[(0,-10),(.05,0),(.6,-26)]),.02,-15)),
 'inf_anciao/ataque-2':lambda:mix(.75,(c(p('anc-passo',2.208,2.42,1,80)),TIRO-.03,-6),(c(agudo(hp(fita(p('sussurro-magia',.60,1.36,5,320),2),55),1500,6)),0,0),(c(hp(p('anc-voz',1.06,1.42,4,160),70)),0,-6),(forma(sussurro(.6,9),[(0,-10),(.05,0),(.6,-26)]),.02,-14)),
 'inf_anciao/ataque2':lambda:mix(1.35,(c(fita(p('anc-passo',1.675,1.95,1,90),-4)),TIRO-.03,-2),(c(hp(p('anc-voz',.50,1.06,25,80),60)),.02,-4),(forma(sussurro(.6,4),[(0,-20),(.5,0),(.6,-26)]),0,-9),*tentaculo(CAI,-3)),
 'inf_anciao/dano':lambda:mix(.40,(c(pico(hp(fita(p('anc-voz',1.045,1.52,2,140),1.5),90),650,5)),0,0),(c(pico(hp(p('anc-dor2',.05,.46,2,150),110),800,5)),0,-5)),
 'inf_anciao/queda':lambda:mix(1.10,(c(hp(fita(p('anc-morte',0,1.0,6,330),0,-5),60)),0,0),(c(p('anc-passo',.475,.66,1,60)),.42,-8),(c(fita(p('anc-passo',1.055,1.25,1,60),2)),.60,-11),(cinza(.8,6),.3,-13)),
 'inf_anciao/movimento-1':lambda:mix(.27,(c(p('anc-passo',.472,.73,1,70)),0,0),(c(fita(p('passos/pedra-01'),-4)),.012,-4)),
 'inf_anciao/movimento-2':lambda:mix(.27,(c(p('anc-passo',1.052,1.31,1,70)),0,0),(c(fita(p('passos/pedra-03'),-5)),.012,-4)),
 # Ratazana: guincho curto, dentes, unhas na pedra
 'w_rat/alerta':lambda:mix(.50,(c(hp(p('rat-grito',.028,.305,2,60),500)),0,-1),(c(hp(p('rat-chiado',1.87,2.07,3,60),700)),.27,-3)),
 'w_rat/ataque-1':lambda:mix(.55,(c(hp(p('rat-grito',.742,1.0,3,110),450)),0,-1),(c(fita(p('combate/mordida-2'),4)),.084,0),(c(p('combate/garra-3')),.02,-8),(c(hp(p('rat-mordida',.90,1.175,4,50),250)),0,-9)),
 'w_rat/ataque-2':lambda:mix(.55,(c(hp(p('rat-chiado',1.29,1.64,3,120),500)),0,-1),(c(fita(p('combate/mordida-2'),6)),.084,0),(c(p('combate/garra-2')),-.01,-8),(c(hp(p('rat-mordida',1.52,1.9,4,150),250)),0,-10)),
 'w_rat/dano':lambda:mix(.36,(c(hp(fita(p('rat-grito',.745,1.16,2,120),1),450)),0,0)),
 'w_rat/queda':lambda:mix(1.00,(c(hp(fita(p('rat-grito',.742,1.27,2,40),0,-6),350)),0,0),(c(p('combate/couro-2')),.58,-3),(c(p('rat-patas',.645,.77,2,40)),.68,-9),(c(p('rat-patas',.405,.53,2,40)),.82,-14)),
 'w_rat/movimento-1':lambda:mix(.25,(c(p('rat-patas',.15,.255,1,25)),0,0),(c(p('rat-patas',.645,.77,2,40)),.115,-1)),
 'w_rat/movimento-2':lambda:mix(.25,(c(p('rat-patas',.868,.98,1,30)),0,0),(c(p('rat-patas',1.09,1.2,2,40)),.12,-2)),
 # Ratazana Gigante: do tamanho de um cão, rosna e guincha grosso
 'w_rat_gigante/alerta':lambda:mix(.80,(c(hp(fita(p('fera-rosna',.10,1.02,4,220),2),60)),0,0),(c(fita(p('rat-grito',.742,1.25,10,120),-9)),.06,-6)),
 'w_rat_gigante/ataque-1':lambda:mix(.70,(c(hp(fita(p('fera-rosna',.215,.68,3,180),3),60)),0,0),(c(fita(p('combate/mordida-2'),-3)),.083,-1),(c(p('combate/garra-3')),.03,-9)),
 'w_rat_gigante/ataque-2':lambda:mix(.70,(c(hp(fita(p('fera-rosna',2.05,2.55,3,180),3),60)),0,-1),(c(fita(p('rat-grito',.028,.30,4,80),-7)),0,-5),(c(fita(p('combate/mordida-2'),-4)),.083,-1)),
 'w_rat_gigante/dano':lambda:mix(.40,(c(fita(p('rat-grito',.745,1.10,2,110),-7)),0,0),(c(hp(fita(p('fera-rosna',.25,.6,2,120),3),70)),0,-6)),
 'w_rat_gigante/queda':lambda:mix(1.10,(c(fita(p('rat-grito',.742,1.27,2,60),-7,-13)),0,0),(c(hp(fita(p('fera-rosna',2.35,3.1,15,250),1,-5),60)),.05,-5),(c(p('javali',.64,1.1,1,120)),.62,-3)),
 'w_rat_gigante/movimento-1':lambda:mix(.28,(c(fita(p('rat-patas',.405,.53,1,30),-5)),0,0),(c(fita(p('rat-patas',1.34,1.46,1,40),-4)),.13,-3),(c(lp(fita(p('passos/terra-01'),-5),600)),0,-3)),
 'w_rat_gigante/movimento-2':lambda:mix(.28,(c(fita(p('rat-patas',1.58,1.725,1,40),-5)),0,0),(c(fita(p('rat-patas',.15,.255,1,40),-4)),.14,-3),(c(lp(fita(p('passos/terra-03'),-5),600)),0,-3)),
 # Slime: gosma grossa, tapa molhado, chiado de ácido
 'w_slime/alerta':lambda:mix(.72,(c(fita(p('sli-morte',.43,1.08,12,140),-4)),0,0),(c(p('sli-arrasto',.10,.34,15,90)),0,-6)),
 'w_slime/ataque-1':lambda:mix(.62,(c(p('sli-arrasto',.06,.17,15,30)),0,-9),(c(lp(p('lama-tapa',.03,.20,1,60),7000)),.054,0),(c(lp(p('sli-tapa',.06,.30,1,80),6000)),.05,-3),(c(p('combate/toque-4')),.08,-3),(c(p('sli-arrasto',.17,.45,5,120)),.11,-4),(c(p('combate/veneno-1')),.12,-19)),
 'w_slime/ataque-2':lambda:mix(.62,(c(lp(fita(p('lama-tapa',.318,.46,1,60),-3),7000)),.068,0),(c(lp(p('sli-dano',.045,.36,1,90),6000)),.052,-4),(c(p('combate/toque-2')),.08,-3),(c(p('sli-arrasto',1.40,1.72,4,120)),.10,-4),(c(p('combate/veneno-3')),.12,-20)),
 'w_slime/dano':lambda:mix(.38,(c(p('sli-dano',.035,.40,1,90)),0,0),(c(p('sli-arrasto',1.40,1.60,2,60)),.06,-7)),
 'w_slime/queda':lambda:mix(1.10,(c(p('sli-morte',.03,1.2,1,250)),0,0),(c(fita(p('sli-tapa',.06,.30,1,80),-5)),.02,-4),(c(p('sli-arrasto',1.36,1.98,10,200)),.12,-7)),
 'w_slime/movimento-1':lambda:mix(.30,(c(p('sli-arrasto',.10,.42,12,100)),0,0)),
 'w_slime/movimento-2':lambda:mix(.30,(c(p('sli-arrasto',1.37,1.70,8,100)),0,0)),
 # Slime Azul: bolha d'água pesada
 'w_slime_azul/alerta':lambda:mix(.70,(c(fita(p('azu-agua',.36,1.10,8,120),-4,4)),0,0),(c(p('sli-arrasto',.10,.34,15,90)),0,-12)),
 'w_slime_azul/ataque-1':lambda:mix(.72,(c(p('azu-agua',.40,.52,8,20)),0,-10),(c(p('balde',.30,1.0,1,300)),.052,0),(c(p('azu-tapa',.12,.80,1,230)),.068,-3),(c(p('combate/toque-1')),.082,-7),(c(hp(p('balde',.5,1.1,20,250),300)),.12,-9),(c(p('azu-agua',1.10,1.50,5,120)),.20,-11)),
 'w_slime_azul/ataque-2':lambda:mix(.72,(c(fita(p('balde',.30,1.0,1,300),-3)),.045,0),(c(fita(p('azu-tapa',.12,.62,1,200),-3)),.065,-3),(c(p('azu-tapa',.74,1.0,10,100)),.28,-10),(c(p('azu-agua',2.5,2.95,5,120)),.18,-10)),
 'w_slime_azul/dano':lambda:mix(.38,(c(fita(p('azu-tapa',.122,.45,1,120),4)),0,0),(c(fita(p('azu-agua',.85,1.12,5,60),3)),.06,-5)),
 'w_slime_azul/queda':lambda:mix(1.10,(c(fita(p('azu-tapa',.12,.98,1,250),0,-4)),0,0),(c(fita(p('azu-agua',2.55,3.35,5,200),4,-7)),.22,-5),(c(p('sli-morte',.45,1.0,10,150)),.15,-13)),
 'w_slime_azul/movimento-1':lambda:mix(.30,(c(p('azu-agua',.84,1.12,4,60)),0,0),(c(p('sli-arrasto',.10,.36,15,90)),0,-8)),
 'w_slime_azul/movimento-2':lambda:mix(.30,(c(p('azu-agua',2.88,3.16,4,60)),0,0),(c(p('sli-arrasto',1.40,1.68,10,90)),0,-8)),
}
# acertos de volume para sons que a medida média engana (grave demais ou estalo curto): dB por cima do tipo
AJUSTE={'inf_cranio/movimento-1':-2,'inf_cranio/movimento-2':-2,'inf_olho/movimento-1':-2,'inf_olho/movimento-2':-2}
def monta(nome):
    tipo=nome.split('/')[1].split('-')[0];_,medio,teto,perc=TIPO[tipo];x=borda(hp(S[nome](),35),.5,25);medio+=AJUSTE.get(nome,0)
    # até 8 dB de limitador: som de estalo fica mais baixo na média em vez de achatado
    alto=lambda m:nivela(x,min(m,teto+8-db(np.abs(x).max())+db(np.sqrt((x**2).mean()))),teto)
    y=alto(medio);return alto(medio+float(np.clip((perc+AJUSTE.get(nome,0)-k(y))*.5,-2.5,2.5)))
if __name__=='__main__':
    a=[v for v in sys.argv[1:] if not v.startswith('--')];pasta=a[0] if a else '/home/claude/work/som/pronto';filtro=a[1] if len(a)>1 else '';sons={}
    for n in S:
        if filtro and filtro not in n:continue
        b=mp3(monta(n),96);sons['bestiario/'+n+'.mp3']=b;os.makedirs(f'{pasta}/{n.split("/")[0]}',exist_ok=True);open(f'{pasta}/{n}.mp3','wb').write(b)
    print(len(sons),'sons em',pasta)
    if '--grava' in sys.argv:grava(sons,'bestiario');print('gravados em audio-bestiario.json')
