#!/usr/bin/env python3
"""Sons dos monstros novos (Vorgath, ratazanas e slimes), montados na mesa de som (oficina_som.py).
Uso: python3 som-monstros.py [pasta de prova] [--grava] [filtro]
Sem --grava só escreve os MP3 na pasta de prova. Com --grava, troca as chaves em audio-bestiario.json e audio-order.json.
Relógio do golpe (audio.js, enemy): de perto o som começa 0,088 s antes do contato; de longe, 0,046 s antes de o tiro sair.
No golpe em área, ataque2 é só o que cai no chão: começa 0,09 s antes da hora do dano, no ponto marcado. O tiro usa o ataque comum."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from oficina_som import *
c=cheio;TIRO,CAI=.046,.09
# tipo: (duração, volume médio, teto do pico, volume percebido K), a régua dos 41 monstros que o jogo já tinha
TIPO=dict(alerta=(.80,-21.6,-6,-21),ataque=(.75,-22,-5,-19.4),ataque2=(.95,-21.5,-4.5,-18),dano=(.40,-21.9,-7.5,-21.3),movimento=(.27,-22.4,-7,-23.2),queda=(1.10,-22,-5,-18.3))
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
def zumbido(d,f=190,s=1,n=1,sobe=0.):
    """Asa de mosca: dente de serra com o tom que escorrega e a batida que treme; n moscas, cada uma no seu tom. sobe: quanto o tom anda até o fim (1 = dobra)"""
    N=int(d*SR);t=np.arange(N)/SR;r=np.random.default_rng(s);y=np.zeros(N)
    for i in range(n):
        q=f*r.uniform(.84,1.20);w=np.interp(t,np.linspace(0,d,9),r.uniform(-.09,.09,9))+sobe*t/d;fase=2*np.pi*np.cumsum(q*(1+w))/SR;x=sum(np.sin(fase*k+r.uniform(0,6))/k**.85 for k in range(1,15));y+=x*(.62+.38*np.sin(2*np.pi*r.uniform(17,31)*t+r.uniform(0,6)))*np.interp(t,np.linspace(0,d,6),r.uniform(.45,1,6))
    return c(bp(y+.12*np.random.default_rng(s+9).standard_normal(N),140,4200))
A,B,C=(lambda s=0,q=q:c(fita(p('cra-dentes',*q,1,25),s)) for q in ((.045,.115),(.872,.935),(1.002,1.065)))
def bate(*quando):return [((A,B,C)[i%3](s),t,g) for i,(t,s,g) in enumerate(quando)]
S={
 # Condenado: alma penada, voz rouca de homem, unhas e pés arrastados na cinza
 'inf_condenado/alerta':lambda:mix(.95,(sala(fita(p('cond-lamento',.0,1.06,6,300),-2,-3.5),.5,.2,2600),0,0),(c(fita(p('cond-voz',2.84,3.7,20,250),-3)),.02,-8)),
 'inf_condenado/ataque-1':lambda:mix(.75,(c(p('cond-garra',3.44,3.56,4,30)),0,-5),(c(p('combate/garra-2')),-.008,0),(c(p('combate/toque-3')),.083,-3),(c(fita(p('cond-voz',.985,1.42,3,120),-2)),0,-5)),
 'inf_condenado/ataque-2':lambda:mix(.75,(c(p('cond-garra',.285,.43,1,40)),.047,-3),(c(p('combate/garra-4')),-.012,0),(c(fita(p('cond-voz',2.835,3.3,3,140),-3)),0,-4)),
 'inf_condenado/dano':lambda:mix(.40,(hp(c(fita(p('cond-voz',.985,1.45,2,110),1)),90),0,0)),
 'inf_condenado/queda':lambda:mix(1.10,(c(agudo(p('cond-morte',.02,1.2,2,300),3000,3)),0,0),(cinza(.85),.25,-13)),
 'inf_condenado/movimento-1':lambda:mix(.30,(c(p('passo-cinza',1.075,1.42,14,120)),0,0),(c(p('passo-cinza',.33,.50,20,60)),.10,-5),(c(lp(borda(fita(p('passos/terra-02'),-3),20,60),500)),0,-14)),
 'inf_condenado/movimento-2':lambda:mix(.30,(c(p('passo-cinza',.32,.52,20,70)),0,0),(c(p('passo-cinza',1.10,1.30,16,90)),.06,-4),(c(lp(borda(fita(p('passos/terra-04'),-3),20,60),500)),0,-14)),
 # Condenado em Chamas: grito rasgado, tocha que varre e brasa que estala
 'inf_ardente/alerta':lambda:mix(.85,(satura(c(tom(p('ard-voz',.03,.88,3,220),-5)),1.6),0,0),(c(p('ard-golpe',2.70,3.25,10,150)),.02,-7)),
 'inf_ardente/ataque-1':lambda:mix(.75,(c(p('ard-golpe',2.79,3.30,3,160)),0,0),(c(p('combate/fogo-2')),.04,-6),(c(fita(p('ard-voz',.36,.70,6,110),-5)),0,-7),(c(p('combate/toque-2')),.083,-4),(c(hp(p('pedra-fogo',.33,.65,1,80),2500)),.10,-10)),
 'inf_ardente/ataque-2':lambda:mix(.75,(c(p('ard-golpe',3.60,3.93,3,120)),0,0),(c(p('ard-golpe',1.98,2.42,8,150)),0,-7),(c(p('combate/fogo-4')),.02,-6),(c(fita(p('ard-voz',.95,1.28,6,110),-6)),0,-6),(c(p('combate/toque-4')),.075,-5),(c(hp(p('ard-morte',.18,.6,1,90),2500)),.12,-11)),
 'inf_ardente/dano':lambda:mix(.42,(c(fita(p('ard-voz',.022,.52,10,200),1.5,-4)),0,0),(c(hp(p('brasa-apaga',.25,.7,15,150),1800)),.02,-9)),
 'inf_ardente/queda':lambda:mix(1.10,(c(fita(p('ard-voz',1.75,2.5,4,220),-3,-10)),0,-1),(c(p('brasa-apaga',0,.95,12,350)),.16,-2),(c(p('ard-morte',.055,.7,1,200)),.22,-6),(c(hp(p('pedra-fogo',.30,1.2,2,250),1500)),.34,-9),(cinza(.7,8),.38,-16)),
 'inf_ardente/movimento-1':lambda:mix(.27,(c(p('passo-cinza',1.955,2.13,4,80)),0,-3),(c(hp(p('cra-chama',1.30,1.58,60,120),160)),0,0),(c(hp(p('brasa-apaga',.9,1.2,5,60),3000)),.03,-12),(c(lp(borda(fita(p('passos/terra-01'),-5),12,60),400)),0,-10)),
 'inf_ardente/movimento-2':lambda:mix(.27,(c(p('passo-cinza',2.715,2.93,4,90)),0,-3),(c(hp(p('cra-chama',2.40,2.68,60,120),160)),0,0),(c(hp(p('brasa-apaga',1.2,1.5,5,60),3000)),.04,-12),(c(lp(borda(fita(p('passos/terra-03'),-5),12,60),400)),0,-10)),
 # Diabrete Rubro: risada fina, cuspe de fogo, asas de couro
 'inf_diabrete/alerta':lambda:mix(.80,(c(fita(p('dia-riso',.035,.88,2,60),1)),0,0)),
 'inf_diabrete/ataque-1':lambda:mix(.75,(c(fita(p('dia-grito',.085,.21,4,60),3)),0,-7),(c(hp(p('dia-cuspe',.165,.95,95,340),90)),0,0),(forma(ruido(.34,2200,8000),[(0,-26),(.09,0),(.34,-30)]),0,-14),(c(borda(p('combate/fogo-3'),70,100)),0,-9)),
 'inf_diabrete/ataque-2':lambda:mix(.75,(c(fita(p('dia-riso',1.77,1.885,4,30),3)),0,-7),(c(hp(fita(p('cra-chama',2.40,2.98,90,220),3),90)),0,0),(c(borda(p('combate/fogo-1'),70,100)),0,-9),(forma(ruido(.34,2500,9000,2),[(0,-26),(.09,0),(.34,-30)]),0,-14)),
 'inf_diabrete/ataque2':lambda:mix(.95,(c(p('dia-cuspe',.17,.30,1,1)[::-1]),0,-10),*meteoro(CAI,1)),
 'inf_diabrete/dano':lambda:mix(.40,(c(fita(p('dia-grito',.075,.50,8,170),3,-3)),0,0)),
 'inf_diabrete/queda':lambda:mix(1.10,(c(p('brasa-apaga',0,.7,1,300)),0,-4),(c(p('olh-estouro',.07,.34,1,60)),0,-6),(c(fita(p('dia-grito',1.62,2.55,4,300),1,-9)),.02,-1)),
 'inf_diabrete/movimento-1':lambda:mix(.30,(c(hp(p('dia-asa',.985,1.31,4,50),70)),0,0)),
 'inf_diabrete/movimento-2':lambda:mix(.30,(c(hp(fita(p('dia-asa',.955,1.13,4,40),-1),70)),.13,0),(c(hp(p('dia-asa',.755,.87,4,30),70)),0,-3)),
 # Crânio Ardente: dentes que batem, osso oco, sopro de fogo
 'inf_cranio/alerta':lambda:mix(.72,(sala(mix(.62,*bate((0,0,0),(.088,-1,-2),(.168,1,-1),(.242,-1,-3),(.312,0,-2),(.378,2,-4),(.440,-1,-3))),.2,.3,4200),0,0),(c(p('cra-chama',1.2,1.8,60,250)),0,-17)),
 'inf_cranio/ataque-1':lambda:mix(.75,(A(-1),.004,-9),(c(hp(p('sopro-dragao',.07,.82,100,300),110)),0,0),(c(hp(p('brasa-apaga',.02,.6,100,320),1200)),0,-8)),
 'inf_cranio/ataque-2':lambda:mix(.75,(C(-2),.004,-9),(B(-1),.055,-12),(solta(c(hp(fita(p('cra-sopro',.40,1.25,100,350),2),120)),.2,-14),0,0),(c(hp(p('brasa-apaga',.02,.6,100,300),400)),0,-5)),
 'inf_cranio/ataque2':lambda:mix(.95,(c(fita(p('cra-sopro',.1,.22,1,1)[::-1],2)),0,-10),*meteoro(CAI,-2),(c(p('ossos-cai',.46,1.12,2,120)),CAI+.05,-8)),
 'inf_cranio/dano':lambda:mix(.40,(c(fita(p('ossos-cai',.46,.80,2,90),1)),0,0),(A(1),.03,-5),(C(0),.10,-6),(B(2),.165,-9),(c(p('ard-golpe',.2,.56,30,120)),0,-9)),
 'inf_cranio/queda':lambda:mix(1.10,(c(p('brasa-apaga',0,.75,12,350)),0,-5),(c(p('ossos-cai',.44,1.12,3,120)),.03,0),(c(p('ossos-cai',.045,.4,3,150)),.20,-6),(c(hp(p('cra-quebra',1.72,2.5,8,220),400)),.36,-7),(B(-4),.47,-8),(C(-5),.68,-11)),
 'inf_cranio/movimento-1':lambda:mix(.32,(c(hp(p('cra-chama',2.42,2.80,90,170),180)),0,0),(c(hp(p('brasa-apaga',.6,.95,60,120),2500)),0,-16)),
 'inf_cranio/movimento-2':lambda:mix(.32,(c(hp(fita(p('cra-chama',1.26,1.68,90,180),2),180)),0,0),(c(hp(p('brasa-apaga',1.3,1.65,60,120),2500)),0,-16)),
 # Olho do Abismo: carne molhada, garganta sem boca, raio grave
 'inf_olho/alerta':lambda:mix(.80,(c(hp(fita(p('olh-gemido',.36,1.12,3,200),-1),60)),0,0),(c(p('olh-molhado',1.42,1.62,2,60)),.03,-9)),
 'inf_olho/ataque-1':lambda:mix(.75,(solta(c(pico(hp(p('olh-raio',.413,1.12,1,220),75),900,6)),.14),0,0)),
 'inf_olho/ataque-2':lambda:mix(.75,(solta(c(pico(hp(fita(p('olh-raio',1.94,2.66,1,220),1),75),1100,6)),.14),0,0)),
 'inf_olho/ataque2':lambda:mix(.95,*tentaculo(CAI)),
 'inf_olho/dano':lambda:mix(.40,(c(p('olh-molhado',1.435,1.72,3,110)),0,0),(c(p('olh-estouro',.09,.35,6,120)),.03,-5),(c(hp(fita(p('olh-gemido',.42,.85,12,180),-1,-5),90)),0,-5)),
 'inf_olho/queda':lambda:mix(1.10,(c(p('olh-estouro',.06,.62,1,120)),0,0),(c(p('olh-molhado',1.66,2.06,4,90)),.30,-7),(c(p('olh-molhado',1.42,1.62,4,60)),.62,-12),(c(fita(p('olh-gemido',.5,1.5,5,300),2,-7)),.02,-7)),
 'inf_olho/movimento-1':lambda:mix(.30,(c(p('olh-molhado',1.68,1.99,12,80)),0,0),(c(p('combate/pena-2')),0,-12)),
 'inf_olho/movimento-2':lambda:mix(.30,(c(p('olh-molhado',2.79,3.03,12,70)),0,0),(c(p('combate/pena-3')),0,-12)),
 # Ancião: voz funda, cajado na pedra, magia sombria sussurrada
 'inf_anciao/alerta':lambda:mix(1.10,(c(pico(hp(p('anc-voz',.80,1.95,40,320),90),620,4)),0,0),(c(hp(fita(p('fera-rosna',.10,.95,120,300),-5),130)),.10,-5)),
 'inf_anciao/ataque-1':lambda:mix(.75,(c(p('anc-passo',1.675,1.92,2,80)),TIRO-.03,-12),(c(agudo(hp(p('sussurro-magia',.46,1.28,100,340),80),1500,7)),0,0),(c(pico(hp(p('anc-magia',.66,1.6,100,330),60),350,5)),0,-7),(forma(sussurro(.65),[(0,-18),(.10,0),(.65,-24)]),0,-8)),
 'inf_anciao/ataque-2':lambda:mix(.75,(c(p('anc-passo',2.208,2.42,2,80)),TIRO-.03,-12),(c(agudo(hp(fita(p('sussurro-magia',.50,1.36,100,340),2),80),1500,7)),0,0),(c(hp(p('anc-voz',1.0,1.45,90,190),100)),0,-7),(forma(sussurro(.65,9),[(0,-18),(.10,0),(.65,-24)]),0,-8)),
 'inf_anciao/ataque2':lambda:mix(.95,*tentaculo(CAI,-3),(c(pico(hp(p('anc-magia',.74,1.6,3,330),55),350,5)),CAI-.07,-5),(forma(sussurro(.8,4),[(0,-8),(.09,0),(.8,-30)]),0,-10)),
 'inf_anciao/dano':lambda:mix(.42,(c(hp(fita(p('fera-rosna',.12,.54,25,190),-2,-6),150)),0,0),(c(pico(hp(p('anc-voz',1.02,1.5,25,200),140),650,5)),0,-3),(c(pico(hp(p('anc-dor2',.03,.46,18,180),160),800,5)),0,-7)),
 'inf_anciao/queda':lambda:mix(1.10,(c(hp(fita(p('anc-morte',0,1.0,6,330),0,-5),60)),0,0),(c(p('anc-passo',.475,.66,1,60)),.42,-8),(c(fita(p('anc-passo',1.055,1.25,1,60),2)),.60,-11),(cinza(.8,6),.3,-13)),
 'inf_anciao/movimento-1':lambda:mix(.27,(c(p('anc-passo',.472,.73,1,70)),0,0),(c(fita(p('passos/pedra-01'),-4)),.012,-4)),
 'inf_anciao/movimento-2':lambda:mix(.27,(c(p('anc-passo',1.052,1.31,1,70)),0,0),(c(fita(p('passos/pedra-03'),-5)),.012,-4)),
 # Ratazana: guincho curto, dentes, unhas na pedra
 'w_rat/alerta':lambda:mix(.50,(c(hp(p('rat-grito',.028,.305,2,60),500)),0,-1),(c(hp(p('rat-chiado',1.87,2.07,3,60),700)),.27,-3)),
 'w_rat/ataque-1':lambda:mix(.55,(c(hp(fita(p('rat-grito',.735,1.02,14,130),2,-3),400)),0,-2),(c(fita(p('combate/mordida-2'),3)),.084,0),(c(fita(p('combate/mordida-1',.12,.40,2,80),5)),.06,-6),(c(p('combate/garra-3')),.02,-7)),
 'w_rat/ataque-2':lambda:mix(.55,(c(hp(fita(p('rat-grito',.022,.305,10,110),1,-4),400)),0,-2),(c(fita(p('combate/mordida-2'),5)),.084,0),(c(fita(p('combate/mordida-4',.0,.3,2,90),6)),.075,-6),(c(p('combate/garra-1',.1,.38,2,80)),.0,-8)),
 'w_rat/dano':lambda:mix(.36,(c(hp(fita(p('rat-grito',.745,1.16,2,120),1),450)),0,0)),
 'w_rat/queda':lambda:mix(1.00,(c(hp(fita(p('rat-grito',.742,1.27,2,40),0,-6),350)),0,0),(c(p('combate/couro-2')),.58,-3),(c(p('rat-patas',.645,.77,2,40)),.68,-9),(c(p('rat-patas',.405,.53,2,40)),.82,-14)),
 'w_rat/movimento-1':lambda:mix(.25,(c(p('rat-patas',.15,.255,1,25)),0,0),(c(p('rat-patas',.645,.77,2,40)),.115,-1)),
 'w_rat/movimento-2':lambda:mix(.25,(c(p('rat-patas',.868,.98,1,30)),0,0),(c(p('rat-patas',1.09,1.2,2,40)),.12,-2)),
 # Ratazana Gigante: do tamanho de um cão, rosna e guincha grosso
 'w_rat_gigante/alerta':lambda:mix(.80,(c(hp(fita(p('fera-rosna',.10,1.02,4,220),2),60)),0,0),(c(fita(p('rat-grito',.742,1.25,10,120),-9)),.06,-6)),
 'w_rat_gigante/ataque-1':lambda:mix(.70,(c(hp(fita(p('fera-rosna',.215,.68,3,180),3),60)),0,0),(c(fita(p('combate/mordida-2'),-3)),.083,-1),(c(p('combate/garra-3')),.03,-9)),
 'w_rat_gigante/ataque-2':lambda:mix(.70,(c(hp(fita(p('fera-rosna',2.05,2.55,3,180),3),60)),0,-1),(c(fita(p('rat-grito',.028,.30,4,80),-7)),0,-5),(c(fita(p('combate/mordida-2'),-4)),.083,-1)),
 'w_rat_gigante/dano':lambda:mix(.40,(c(hp(fita(p('fera-rosna',.14,.62,14,180),4,0),90)),0,0),(c(fita(p('rat-grito',.735,1.12,18,170),-3,-8)),0,-7)),
 'w_rat_gigante/queda':lambda:mix(1.10,(c(hp(fita(p('fera-rosna',.12,1.15,14,420),3,-6),70)),0,0),(c(fita(p('rat-grito',.735,1.27,14,160),-3,-10)),0,-7),(c(p('javali',.64,1.1,3,140)),.62,-2)),
 'w_rat_gigante/movimento-1':lambda:mix(.28,(c(fita(p('rat-patas',.405,.53,3,35),-4)),0,0),(c(fita(p('rat-patas',1.34,1.46,3,45),-3)),.13,-3),(c(lp(borda(fita(p('passos/terra-01'),-5),10,70),600)),0,-4)),
 'w_rat_gigante/movimento-2':lambda:mix(.28,(c(fita(p('rat-patas',1.58,1.725,3,45),-4)),0,0),(c(fita(p('rat-patas',.15,.255,3,45),-3)),.14,-3),(c(lp(borda(fita(p('passos/terra-03'),-5),10,70),600)),0,-4)),
 # Slime: gosma grossa, tapa molhado, chiado de ácido
 'w_slime/alerta':lambda:mix(.72,(c(fita(p('sli-morte',.43,1.08,12,140),-4)),0,0),(c(p('sli-arrasto',.10,.34,15,90)),0,-6)),
 'w_slime/ataque-1':lambda:mix(.62,(c(p('sli-arrasto',.06,.17,15,30)),0,-9),(c(lp(p('lama-tapa',.03,.20,4,60),4800)),.054,-1),(c(lp(p('sli-tapa',.06,.30,4,80),4500)),.05,-4),(c(p('combate/toque-4')),.078,-3),(c(p('sli-arrasto',.17,.48,5,140)),.085,0),(c(p('combate/veneno-1')),.12,-19)),
 'w_slime/ataque-2':lambda:mix(.62,(c(lp(fita(p('lama-tapa',.318,.46,4,60),-3),4800)),.066,-1),(c(lp(p('sli-dano',.035,.36,6,90),4500)),.05,-5),(c(p('combate/toque-2')),.078,-3),(c(p('sli-arrasto',1.38,1.74,5,140)),.075,0),(c(p('combate/veneno-3')),.12,-20)),
 'w_slime/dano':lambda:mix(.38,(c(lp(p('sli-dano',.030,.40,6,110),4500)),0,-3),(c(p('sli-arrasto',1.40,1.68,4,90)),.02,0),(c(lp(p('lama-tapa',.318,.42,4,50),4500)),.01,-5)),
 'w_slime/queda':lambda:mix(1.10,(c(p('sli-morte',.03,1.2,1,250)),0,0),(c(fita(p('sli-tapa',.06,.30,1,80),-5)),.02,-4),(c(p('sli-arrasto',1.36,1.98,10,200)),.12,-7)),
 'w_slime/movimento-1':lambda:mix(.30,(c(p('sli-arrasto',.10,.42,12,100)),0,0)),
 'w_slime/movimento-2':lambda:mix(.30,(c(p('sli-arrasto',1.37,1.70,8,100)),0,0)),
 # Slime Azul: bolha d'água pesada
 'w_slime_azul/alerta':lambda:mix(.70,(c(fita(p('azu-agua',.36,1.10,8,120),-4,4)),0,0),(c(p('sli-arrasto',.10,.34,15,90)),0,-12)),
 'w_slime_azul/ataque-1':lambda:mix(.72,(c(fita(p('sli-arrasto',.125,.53,24,170),2)),0,0),(c(lp(p('azu-tapa',.10,.80,28,230),4500)),.045,-6),(c(p('combate/toque-1')),.08,-8),(c(p('azu-agua',1.10,1.60,5,140)),.14,-3),(c(hp(p('balde',.51,1.15,60,250),250)),.08,-9)),
 'w_slime_azul/ataque-2':lambda:mix(.72,(c(fita(p('sli-arrasto',1.345,1.80,20,170),2)),.02,0),(c(lp(fita(p('azu-tapa',.10,.62,28,200),-3),4500)),.04,-6),(c(p('combate/toque-1')),.08,-8),(c(p('azu-agua',2.5,3.0,5,140)),.14,-3),(c(hp(p('balde',.84,1.42,60,250),250)),.08,-9)),
 'w_slime_azul/dano':lambda:mix(.38,(c(fita(p('sli-arrasto',1.62,1.98,12,120),3)),0,0),(c(lp(fita(p('azu-tapa',.10,.45,24,130),3),4500)),0,-8),(c(fita(p('azu-agua',.85,1.18,5,60),3)),.04,-2)),
 'w_slime_azul/queda':lambda:mix(1.10,(c(lp(fita(p('azu-tapa',.12,.98,10,250),0,-4),5200)),0,-3),(c(hp(p('balde',.52,1.45,20,350),200)),.02,0),(c(fita(p('azu-agua',2.55,3.35,5,200),4,-7)),.22,-3),(c(p('sli-morte',.45,1.0,10,150)),.15,-10)),
 'w_slime_azul/movimento-1':lambda:mix(.30,(c(p('azu-agua',.84,1.12,4,60)),0,0),(c(p('sli-arrasto',.10,.36,15,90)),0,-8)),
 'w_slime_azul/movimento-2':lambda:mix(.30,(c(p('azu-agua',2.88,3.16,4,60)),0,0),(c(p('sli-arrasto',1.40,1.68,10,90)),0,-8)),
 # ── Plague (25/12/2026) ──
 # Moscas: o enxame zumbe em volta, fecha no golpe e estoura uma a uma
 'pg_mosca/alerta':lambda:mix(.80,(forma(zumbido(.80,205,3,3,.18),[(0,-14),(.25,0),(.80,-20)]),0,0)),
 'pg_mosca/ataque-1':lambda:mix(.55,(forma(zumbido(.55,240,5,3,.45),[(0,-10),(.10,0),(.55,-26)]),0,0),(c(fita(p('combate/mordida-2'),7)),.084,-3)),
 'pg_mosca/ataque-2':lambda:mix(.55,(forma(zumbido(.55,225,7,3,.55),[(0,-10),(.10,0),(.55,-26)]),0,0),(c(fita(p('combate/mordida-4',.0,.3,2,90),8)),.075,-4)),
 'pg_mosca/dano':lambda:mix(.36,(forma(zumbido(.36,300,9,2,-.3),[(0,0),(.36,-22)]),0,0)),
 'pg_mosca/queda':lambda:mix(1.00,(forma(zumbido(.60,260,11,2,-.6),[(0,0),(.60,-28)]),0,-3),*[(c(fita(p('olh-estouro',.06,.30,1,90),7-i*2)),.02+.17*i,-i*2) for i in range(3)]),
 'pg_mosca/movimento-1':lambda:mix(.27,(forma(zumbido(.27,200,13,2),[(0,-12),(.10,0),(.27,-20)]),0,0)),
 'pg_mosca/movimento-2':lambda:mix(.27,(forma(zumbido(.27,215,15,2),[(0,-12),(.10,0),(.27,-20)]),0,0)),
 # Varejeira: uma só, do tamanho de um cão: o mesmo zumbido uma oitava abaixo, com carne
 'pg_varejeira/alerta':lambda:mix(.85,(forma(zumbido(.85,96,21,2,.25),[(0,-14),(.25,0),(.85,-20)]),0,0),(c(fita(p('rat-chiado',1.87,2.07,3,60),-6)),.10,-10)),
 'pg_varejeira/ataque-1':lambda:mix(.62,(forma(zumbido(.62,112,23,1,.6),[(0,-8),(.10,0),(.62,-26)]),0,0),(c(fita(p('combate/mordida-1',.12,.40,2,80),-2)),.06,-2),(c(fita(p('lama-tapa',.03,.20,4,60),2)),.08,-6)),
 'pg_varejeira/ataque-2':lambda:mix(.62,(forma(zumbido(.62,104,25,1,.7),[(0,-8),(.10,0),(.62,-26)]),0,0),(c(fita(p('combate/mordida-2'),-3)),.083,-2),(c(fita(p('sli-tapa',.06,.30,4,80),3)),.08,-7)),
 'pg_varejeira/dano':lambda:mix(.40,(forma(zumbido(.40,150,27,1,-.4),[(0,0),(.40,-22)]),0,0),(c(fita(p('olh-molhado',1.435,1.72,3,110),2)),0,-6)),
 'pg_varejeira/queda':lambda:mix(1.10,(forma(zumbido(.75,130,29,1,-.75),[(0,0),(.75,-28)]),0,-2),(c(fita(p('olh-estouro',.06,.62,1,120),-3)),.16,0),(c(p('sli-morte',.43,1.0,12,160)),.28,-7)),
 'pg_varejeira/movimento-1':lambda:mix(.29,(forma(zumbido(.29,92,31,1),[(0,-12),(.10,0),(.29,-20)]),0,0)),
 'pg_varejeira/movimento-2':lambda:mix(.29,(forma(zumbido(.29,99,33,1),[(0,-12),(.10,0),(.29,-20)]),0,0)),
 # Zumbi Inchado: garganta cheia, passo de pano molhado; a queda é o corpo inchando (o estouro vem depois, com o efeito)
 'pg_inchado/alerta':lambda:mix(1.00,(c(hp(fita(p('cond-lamento',.05,1.05,10,300),-7,-9),60)),0,0),(c(fita(p('sli-morte',.43,1.08,12,140),-3)),.10,-8)),
 'pg_inchado/ataque-1':lambda:mix(.80,(c(fita(p('sli-morte',.45,.80,8,90),-2)),TIRO-.03,-2),(c(p('dia-cuspe',.08,.50,4,160)),TIRO,0),(c(p('lama-tapa',.03,.20,4,60)),TIRO+.02,-5),(c(hp(fita(p('cond-voz',2.835,3.3,3,140),-8),70)),0,-6)),
 'pg_inchado/ataque-2':lambda:mix(.80,(c(fita(p('sli-dano',.035,.40,6,110),-2)),TIRO-.02,-2),(c(fita(p('dia-cuspe',.10,.52,4,160),-2)),TIRO,0),(c(hp(fita(p('cond-voz',.985,1.42,3,120),-8),70)),0,-6)),
 'pg_inchado/ataque2':lambda:mix(.95,(c(fita(p('sli-tapa',.06,.34,1,110),-4)),CAI-.02,0),(c(p('lama-tapa',.03,.60,4,160)),CAI,-3),(c(p('caldeirao',4.10,4.80,20,260)),CAI+.06,-6)),
 'pg_inchado/dano':lambda:mix(.40,(c(hp(fita(p('cond-voz',.985,1.45,2,110),-7),70)),0,0),(c(lp(p('sli-dano',.030,.40,6,110),4500)),0,-5)),
 'pg_inchado/queda':lambda:mix(1.10,(c(hp(fita(p('cond-morte',.02,.9,2,260),-6,-1),60)),0,-2),(forma(c(p('caldeirao',1.45,2.55,30,120)),[(0,-14),(.75,0),(1.05,-6)]),0,-3),(c(fita(p('olh-estouro',.06,.62,1,120),-5)),.86,0)),
 'pg_inchado/movimento-1':lambda:mix(.30,(c(p('sli-arrasto',.10,.36,15,90)),0,-4),(c(lp(borda(fita(p('passos/terra-02'),-6),12,60),900)),0,0)),
 'pg_inchado/movimento-2':lambda:mix(.30,(c(p('sli-arrasto',1.40,1.68,10,90)),0,-4),(c(lp(borda(fita(p('passos/terra-04'),-6),12,60),900)),0,0)),
 # Zumbi Pútrido: o mesmo corpo, mais fundo e mais seco
 'pg_putrido/alerta':lambda:mix(1.05,(c(hp(fita(p('anc-voz',.80,1.75,30,320),-3),60)),0,0),(c(fita(p('sli-morte',.43,1.08,12,140),-6)),.08,-7)),
 'pg_putrido/ataque-1':lambda:mix(.80,(c(fita(p('dia-cuspe',.08,.50,4,160),-4)),TIRO,0),(c(fita(p('sli-morte',.45,.80,8,90),-5)),TIRO-.03,-2),(c(hp(fita(p('anc-voz',1.0,1.45,20,190),-2),70)),0,-6)),
 'pg_putrido/ataque-2':lambda:mix(.80,(c(fita(p('dia-cuspe',.10,.52,4,160),-5)),TIRO,0),(c(fita(p('sli-dano',.035,.40,6,110),-5)),TIRO-.02,-2),(c(hp(fita(p('fera-rosna',.12,.54,25,190),-5),70)),0,-7)),
 'pg_putrido/ataque2':lambda:mix(.95,(c(fita(p('sli-tapa',.06,.34,1,110),-6)),CAI-.02,0),(c(fita(p('lama-tapa',.03,.60,4,160),-3)),CAI,-3),(c(p('caldeirao',4.10,4.80,20,260)),CAI+.06,-5)),
 'pg_putrido/dano':lambda:mix(.40,(c(hp(fita(p('fera-rosna',.12,.54,25,190),-5,-8),70)),0,0),(c(lp(p('sli-dano',.030,.40,6,110),4000)),0,-5)),
 'pg_putrido/queda':lambda:mix(1.10,(c(hp(fita(p('anc-morte',0,.9,6,280),-4,0),55)),0,-2),(forma(c(fita(p('caldeirao',1.45,2.4,30,120),-3)),[(0,-14),(.75,0),(1.0,-6)]),0,-3),(c(fita(p('olh-estouro',.06,.62,1,120),-7)),.86,0)),
 'pg_putrido/movimento-1':lambda:mix(.30,(c(fita(p('sli-arrasto',.10,.36,15,90),-3)),0,-4),(c(lp(borda(fita(p('passos/terra-01'),-8),12,60),800)),0,0)),
 'pg_putrido/movimento-2':lambda:mix(.30,(c(fita(p('sli-arrasto',1.40,1.68,10,90),-3)),0,-4),(c(lp(borda(fita(p('passos/terra-03'),-8),12,60),800)),0,0)),
 # ── Profundezas de Vorgath ──
 # Cabeça Alada: riso curto, asa de couro e baforada
 'inf_cabeca/alerta':lambda:mix(.85,(c(hp(fita(p('dia-riso',.05,.75,4,220),-5),110)),0,0),(c(fita(p('dia-asa',.78,.98,4,80),-3)),.40,-9)),
 'inf_cabeca/ataque-1':lambda:mix(.75,(c(p('cra-sopro',.08,.70,8,240)),TIRO-.02,0),(c(hp(fita(p('dia-grito',.12,.45,8,160),-6),120)),0,-4),(c(p('ard-golpe',2.70,3.05,8,160)),TIRO+.02,-6)),
 'inf_cabeca/ataque-2':lambda:mix(.75,(c(fita(p('cra-sopro',.10,.72,8,240),-2)),TIRO-.02,0),(c(hp(fita(p('dia-grito',1.0,1.35,8,160),-6),120)),0,-4),(c(fita(p('ard-golpe',2.70,3.05,8,160),2)),TIRO+.02,-6)),
 'inf_cabeca/ataque2':lambda:mix(.95,*meteoro(CAI,1)),
 'inf_cabeca/dano':lambda:mix(.40,(c(hp(fita(p('dia-grito',.10,.48,3,140),-4,-8),130)),0,0)),
 'inf_cabeca/queda':lambda:mix(1.10,(c(hp(fita(p('dia-grito',.10,1.0,3,320),-5,-12),90)),0,0),(c(p('olh-estouro',.06,.62,1,140)),.24,-2),(c(p('brasa-apaga',0,.7,2,280)),.34,-7)),
 'inf_cabeca/movimento-1':lambda:mix(.27,(c(fita(p('dia-asa',.78,1.02,4,90),-4)),0,0)),
 'inf_cabeca/movimento-2':lambda:mix(.27,(c(fita(p('dia-asa',1.18,1.42,4,90),-3)),0,0)),
 # Retorcido: ossos fora do lugar e voz engasgada
 'inf_retorcido/alerta':lambda:mix(.95,(c(hp(fita(p('cond-lamento',.55,1.35,20,300),3,-3),110)),0,0),(c(p('cra-dentes',.045,.115,1,25)),.05,-6),(c(p('cra-dentes',.872,.935,1,25)),.17,-7),(c(p('cra-quebra',.0,.22,1,80)),.30,-8)),
 'inf_retorcido/ataque-1':lambda:mix(.72,(c(p('combate/garra-1')),-.01,0),(c(p('cra-quebra',.0,.20,1,70)),.03,-5),(c(p('ard-golpe',2.70,3.05,8,150)),.05,-5),(c(fita(p('cond-voz',.985,1.42,3,120),2)),0,-6)),
 'inf_retorcido/ataque-2':lambda:mix(.72,(c(p('combate/garra-3')),-.01,0),(c(p('ossos-cai',.0,.22,1,70)),.03,-5),(c(p('ard-golpe',2.78,3.15,8,150)),.05,-5),(c(fita(p('cond-voz',2.835,3.3,3,140),2)),0,-6)),
 'inf_retorcido/dano':lambda:mix(.40,(c(hp(fita(p('cond-voz',.985,1.45,2,110),4),90)),0,0),(c(p('cra-quebra',.0,.18,1,60)),.02,-6)),
 'inf_retorcido/queda':lambda:mix(1.10,(c(fita(p('cond-morte',.02,1.1,2,300),3,-2)),0,0),(c(p('ossos-cai',.0,.9,1,160)),.30,-3),(cinza(.7,8),.36,-13)),
 'inf_retorcido/movimento-1':lambda:mix(.30,(c(p('passo-cinza',1.075,1.36,14,110)),0,0),(c(p('cra-dentes',.045,.10,1,20)),.10,-10)),
 'inf_retorcido/movimento-2':lambda:mix(.30,(c(lp(p('passo-cinza',.32,.52,20,70),3600)),0,0),(c(lp(p('cra-dentes',.872,.92,1,20),3000)),.10,-12),(c(lp(borda(fita(p('passos/terra-04'),-4),12,60),700)),0,-4)),
 # Crânio de Vela: dentes, pavio e cera que pinga
 'inf_vela/alerta':lambda:mix(.85,*[(A(-3),.0,-2),(B(-3),.12,-2),(C(-3),.22,-1)],(c(p('cra-chama',2.35,3.0,30,220)),.12,-3)),
 'inf_vela/ataque-1':lambda:mix(.75,(c(fita(p('cra-sopro',.08,.70,8,240),-4)),TIRO-.02,0),(c(p('brasa-apaga',.0,.5,2,200)),TIRO+.04,-6),(A(-4),0,-6)),
 'inf_vela/ataque-2':lambda:mix(.75,(c(fita(p('cra-sopro',.12,.74,8,240),-5)),TIRO-.02,0),(c(p('brasa-apaga',.05,.55,8,200)),TIRO+.04,-6),(B(-4),0,-6)),
 'inf_vela/ataque2':lambda:mix(.95,(c(p('lama-tapa',.03,.24,4,90)),CAI-.02,-3),(c(p('brasa-apaga',0,.85,1,300)),CAI-.01,0),(c(p('pedra-fogo',.045,.6,1,200)),CAI-.02,-4)),
 'inf_vela/dano':lambda:mix(.38,(C(-2),0,0),(A(-2),.06,-3),(c(p('cra-chama',2.45,2.75,10,120)),.02,-7)),
 'inf_vela/queda':lambda:mix(1.10,(c(p('cra-quebra',.0,.55,1,180)),0,0),(c(p('ard-morte',.06,.62,1,140)),.03,-2),(c(p('brasa-apaga',0,.9,1,350)),.10,-5)),
 'inf_vela/movimento-1':lambda:mix(.27,(c(p('cra-chama',2.45,2.70,40,110)),0,0)),
 'inf_vela/movimento-2':lambda:mix(.27,(c(p('cra-chama',2.60,2.85,40,110)),0,0)),
 # Chama azul: o mesmo fogo com o tom de cima, mais fino e mais rápido
 'inf_azul/alerta':lambda:mix(.85,(satura(c(tom(p('ard-voz',.03,.88,3,220),-1)),1.4),0,0),(c(agudo(p('cra-chama',2.35,3.0,30,220),3000,5)),.05,-5)),
 'inf_azul/ataque-1':lambda:mix(.72,(c(p('combate/garra-4')),-.01,-2),(c(agudo(fita(p('ard-golpe',2.70,3.20,8,200),4),2600,5)),.03,0),(c(tom(p('ard-voz',.10,.45,8,140),0)),0,-7)),
 'inf_azul/ataque-2':lambda:mix(.72,(c(p('combate/garra-2')),-.01,-2),(c(agudo(fita(p('ard-golpe',3.42,3.80,8,180),4),2600,5)),.03,0),(c(tom(p('ard-voz',.35,.70,8,140),0)),0,-7)),
 'inf_azul/dano':lambda:mix(.40,(c(tom(p('ard-voz',.05,.45,3,130),1)),0,0)),
 'inf_azul/queda':lambda:mix(1.10,(c(agudo(fita(p('ard-morte',.03,1.0,2,320),3),2600,4)),0,0),(cinza(.8,11),.22,-11)),
 'inf_azul/movimento-1':lambda:mix(.30,(c(p('passo-cinza',.32,.52,20,70)),0,0),(c(p('cra-chama',2.45,2.70,30,120)),0,-6)),
 'inf_azul/movimento-2':lambda:mix(.30,(c(p('passo-cinza',1.10,1.32,16,90)),0,0),(c(p('cra-chama',2.55,2.80,30,120)),0,-6)),
 'inf_cranio_azul/alerta':lambda:mix(.80,(A(3),0,-2),(B(3),.08,-2),(C(3),.15,-1),(A(4),.21,-2),(c(agudo(p('cra-chama',2.35,3.0,30,220),3000,5)),.08,-3)),
 'inf_cranio_azul/ataque-1':lambda:mix(.72,(c(agudo(fita(p('cra-sopro',.08,.70,8,240),3),2600,5)),TIRO-.02,0),(B(3),0,-6)),
 'inf_cranio_azul/ataque-2':lambda:mix(.72,(c(agudo(fita(p('cra-sopro',.14,.76,8,240),4),2600,5)),TIRO-.02,0),(C(3),0,-6)),
 'inf_cranio_azul/ataque2':lambda:mix(.95,*meteoro(CAI,4)),
 'inf_cranio_azul/dano':lambda:mix(.36,(A(4),0,0),(B(4),.05,-3)),
 'inf_cranio_azul/queda':lambda:mix(1.05,(c(fita(p('cra-quebra',.0,.55,1,180),3)),0,0),(c(agudo(fita(p('ard-morte',.06,.62,1,140),4),2600,4)),.03,-2),(cinza(.6,13),.20,-12)),
 'inf_cranio_azul/movimento-1':lambda:mix(.27,(c(fita(p('cra-chama',2.45,2.70,40,110),3)),0,-1)),
 'inf_cranio_azul/movimento-2':lambda:mix(.27,(c(fita(p('cra-chama',2.60,2.85,40,110),3)),0,-1)),
 # Árvore dos Condenados: madeira que range, voz presa no tronco, raiz que rompe o chão
 'inf_arvore/alerta':lambda:mix(1.05,(c(fita(p('madeira',2.75,3.55,10,260),-4)),0,0),(c(hp(fita(p('cond-lamento',.05,1.0,20,320),-5),90)),.05,-5)),
 'inf_arvore/ataque-1':lambda:mix(.78,(c(fita(p('madeira',2.30,2.60,3,120),-2)),0,-2),(c(p('cra-sopro',.08,.60,8,220)),TIRO,0),(c(p('pedra-fogo',.045,.40,2,160)),TIRO+.02,-6)),
 'inf_arvore/ataque-2':lambda:mix(.78,(c(fita(p('madeira',1.62,1.95,3,120),-2)),0,-2),(c(fita(p('cra-sopro',.10,.62,8,220),-2)),TIRO,0),(c(p('pedra-fogo',.045,.40,2,160)),TIRO+.02,-6)),
 'inf_arvore/ataque2':lambda:mix(.95,*tentaculo(CAI,-2),(c(p('ard-golpe',2.70,3.25,10,200)),CAI,-5)),
 'inf_arvore/dano':lambda:mix(.40,(c(fita(p('madeira',2.32,2.62,2,100),1)),0,0),(c(hp(fita(p('cond-voz',.985,1.35,10,120),-6),90)),0,-8)),
 'inf_arvore/queda':lambda:mix(1.10,(c(fita(p('madeira',2.75,3.75,4,300),-6)),0,0),(c(hp(fita(p('cond-morte',.02,1.0,6,300),-6),80)),.04,-5),(c(p('brasa-apaga',0,.8,1,300)),.30,-8)),
 'inf_arvore/movimento-1':lambda:mix(.30,(c(lp(fita(p('madeira',2.80,3.05,12,90),-5),2600)),0,0),(c(lp(borda(fita(p('passos/terra-02'),-7),12,60),700)),0,-3)),
 'inf_arvore/movimento-2':lambda:mix(.30,(c(lp(fita(p('madeira',3.15,3.42,12,90),-5),2600)),0,0),(c(lp(borda(fita(p('passos/terra-04'),-7),12,60),700)),0,-3)),
 # Mina de Crânios: coro de dentes; a queda é o pavio (a explosão soa junto do efeito)
 'inf_mina/alerta':lambda:mix(.85,*bate((0,-5,-2),(.07,-2,-3),(.13,1,-3),(.20,-4,-2),(.27,0,-3),(.35,-6,-2),(.44,-1,-4)),(c(hp(fita(p('almas',2.6,3.4,60,260),-3),200)),0,-8)),
 'inf_mina/ataque-1':lambda:mix(.70,(c(p('combate/rocha-2')),.02,-1),(c(p('cra-quebra',.0,.22,1,80)),.05,-3),(c(p('ard-golpe',2.70,3.10,8,170)),.06,0),*bate((0,-3,-6),(.05,0,-7))),
 'inf_mina/ataque-2':lambda:mix(.70,(c(p('combate/rocha-3')),.02,-1),(c(p('ossos-cai',.0,.24,1,80)),.05,-3),(c(p('ard-golpe',3.40,3.80,8,170)),.06,0),*bate((0,-1,-6),(.05,-5,-7))),
 'inf_mina/dano':lambda:mix(.38,*bate((0,-2,0),(.05,2,-2),(.11,-5,-3))),
 'inf_mina/queda':lambda:mix(1.10,*bate((0,-2,-6),(.08,0,-6),(.15,2,-6),(.21,3,-6),(.26,4,-6),(.31,5,-6)),(forma(c(p('ard-golpe',2.70,3.35,10,60)),[(0,-20),(.62,-4)]),.10,-4),(c(p('ard-morte',.03,.62,1,160)),.80,0),(c(p('pedra-fogo',.045,.95,1,260)),.80,-2)),
 'inf_mina/movimento-1':lambda:mix(.27,*[(c(lp(q,1500)),t,g) for q,t,g in bate((0,-9,-3),(.10,-7,-5))],(c(lp(borda(fita(p('passos/pedra-01'),-7),8,70),700)),0,-6)),
 'inf_mina/movimento-2':lambda:mix(.27,*[(c(lp(q,1500)),t,g) for q,t,g in bate((0,-7,-3),(.10,-10,-5))],(c(lp(borda(fita(p('passos/pedra-03'),-7),8,70),700)),0,-6)),
 # Krampus: rosnado de bode, corrente e tocha
 'inf_krampus/alerta':lambda:mix(1.05,(c(hp(fita(p('fera-rosna',1.95,2.75,20,300),-5),55)),0,0),(c(p('corrente',1.75,2.35,6,220)),.06,-7),(c(hp(fita(p('dia-riso',.05,.75,4,220),-9),70)),.30,-5)),
 'inf_krampus/ataque-1':lambda:mix(.78,(c(p('ard-golpe',2.70,3.30,8,200)),TIRO-.03,0),(c(p('meteoro',.03,.5,6,220)),TIRO,-6),(c(hp(fita(p('fera-rosna',.12,.54,12,190),-4),60)),0,-4)),
 'inf_krampus/ataque-2':lambda:mix(.78,(c(fita(p('ard-golpe',2.70,3.30,8,200),-2)),TIRO-.03,0),(c(p('meteoro',.03,.5,6,220)),TIRO,-6),(c(hp(fita(p('fera-rosna',2.05,2.50,12,190),-4),60)),0,-4)),
 'inf_krampus/ataque2':lambda:mix(.95,(c(p('vulcao',2.0,2.8,40,320)),CAI-.05,-2),(c(p('ard-morte',.03,.75,1,220)),CAI-.02,0),(c(p('combate/rocha-2')),CAI-.01,-5)),
 'inf_krampus/dano':lambda:mix(.42,(c(hp(fita(p('fera-rosna',.12,.54,12,190),-2,-6),70)),0,0),(c(p('corrente',1.80,2.05,4,100)),.02,-10)),
 'inf_krampus/queda':lambda:mix(1.10,(c(hp(fita(p('anc-morte',0,1.0,6,330),-6,-10),50)),0,0),(c(p('corrente',1.75,2.35,6,220)),.38,-6),(cinza(.7,15),.34,-13)),
 'inf_krampus/movimento-1':lambda:mix(.28,(c(p('anc-passo',.472,.73,1,70)),0,0),(c(p('corrente',2.35,2.55,8,90)),.04,-13)),
 'inf_krampus/movimento-2':lambda:mix(.28,(c(p('anc-passo',1.052,1.31,1,70)),0,0),(c(p('corrente',1.82,2.02,8,90)),.04,-13)),
 # Diabo do Caldeirão: riso, ferro que bate no chão e caldo que ferve
 'inf_caldeirao/alerta':lambda:mix(1.10,(c(hp(fita(p('dia-riso',.05,1.05,4,320),-3),90)),0,0),(c(p('caldeirao',1.45,2.45,40,320)),0,-6)),
 'inf_caldeirao/ataque-1':lambda:mix(.80,(c(p('caldeirao',4.10,4.75,6,220)),0,-3),(c(p('meteoro',.03,.6,6,240)),TIRO,-2),(c(p('ard-golpe',2.70,3.20,8,200)),TIRO,0),(c(hp(fita(p('dia-riso',1.02,1.40,10,140),-3),100)),0,-7)),
 'inf_caldeirao/ataque-2':lambda:mix(.80,(c(p('caldeirao',4.98,5.60,6,220)),0,-3),(c(p('meteoro',.03,.6,6,240)),TIRO,-2),(c(p('ard-golpe',3.40,3.85,8,200)),TIRO,0),(c(hp(fita(p('dia-riso',.05,.42,4,140),-4),100)),0,-7)),
 'inf_caldeirao/ataque2':lambda:mix(.95,(c(p('lavaqueda',2.0,2.85,30,320)),CAI-.04,-3),(c(p('ard-morte',.03,.75,1,220)),CAI-.02,0),(c(p('caldeirao',4.10,4.85,6,260)),CAI+.03,-4)),
 'inf_caldeirao/dano':lambda:mix(.42,(c(hp(fita(p('dia-grito',.10,.46,3,150),-7),90)),0,0),(c(fita(p('sino',.0,.35,1,160),-4)),0,-12)),
 'inf_caldeirao/queda':lambda:mix(1.10,(c(hp(fita(p('dia-grito',.10,1.05,3,340),-6,-13),80)),0,0),(c(fita(p('sino',.0,.9,1,420),-9)),.30,-7),(c(p('caldeirao',4.10,4.85,10,260)),.22,-7)),
 'inf_caldeirao/movimento-1':lambda:mix(.30,(c(lp(fita(p('sino',.0,.26,1,150),-14),1400)),0,-3),(c(lp(borda(fita(p('passos/pedra-01'),-8),8,70),900)),0,0)),
 'inf_caldeirao/movimento-2':lambda:mix(.30,(c(lp(fita(p('sino',.0,.26,1,150),-12),1400)),0,-3),(c(lp(borda(fita(p('passos/pedra-03'),-8),8,70),900)),0,0)),
 # Rainha: a voz dela por cima do crânio; o sopro é do crânio
 'w_rainha/alerta':lambda:mix(1.30,(c(hp(p('dia-riso',.05,1.25,4,380),160)),0,0),(c(hp(fita(p('anc-voz',.80,1.95,40,320),-5),50)),.05,-5)),
 'w_rainha/ataque-1':lambda:mix(1.00,(c(p('sopro-dragao',.08,.95,6,300)),TIRO-.03,0),*bate((0,-7,-6),(.07,-5,-7)),(c(p('ard-golpe',2.70,3.30,8,220)),TIRO,-4)),
 'w_rainha/ataque-2':lambda:mix(1.00,(c(fita(p('sopro-dragao',.10,.97,6,300),-2)),TIRO-.03,0),*bate((0,-5,-6),(.07,-8,-7)),(c(p('ard-golpe',3.40,3.90,8,220)),TIRO,-4)),
 'w_rainha/dano':lambda:mix(.45,*bate((0,-8,0),(.06,-6,-3)),(c(hp(p('dia-grito',.10,.46,3,150),180)),0,-6)),
 'w_rainha/queda':lambda:mix(1.60,(c(hp(fita(p('dia-grito',.10,1.35,3,460),0,-7),140)),0,0),(c(fita(p('cra-quebra',.0,.7,1,220),-5)),.20,-2),(c(p('vulcao',2.0,3.2,60,520)),.25,-6)),
 'w_rainha/movimento-1':lambda:mix(.30,(c(lp(p('cra-chama',2.45,2.72,40,110),3000)),0,0)),
 'w_rainha/movimento-2':lambda:mix(.30,(c(lp(p('cra-chama',2.60,2.87,40,110),3000)),0,0)),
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
