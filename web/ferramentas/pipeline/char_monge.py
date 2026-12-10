"""Monge da prancha Rupterya: o modelo feito no Meshy 7.5 a partir da arte (meshy_prep.py; malha e textura em
meshy/Monge_base.glb, esqueleto medido em meshy/Monge_ajuste.json) com as animações do Laboratório
(web/public/animacoes, classe Lutadores · mãos livres), cortadas e ajustadas aos tempos dos golpes do jogo
(lab_clips.trecho). O Monge feito por código e os clipes antigos estão em char_monge_codigo.py.

Clipes do jogo: Idle, Walk, Run, Palm1/Palm2/Palm3 (combo de palmas), Flurry (cem palmas), Leap (salto com palma),
Golden (corpo dourado), Hit, Die, Basic1/Basic2 (ataque básico)."""
import numpy as np
from toolkit import Pose
from meshy_heroi import ajuste as _ajuste
from lab_clips import trecho

NAME = 'Monge'
MESHY = 'Monge'
MESHY_TEXTURA = 1024
MESHY_PESOS = {}
S = dict(_ajuste('Monge')['S'])
PAL, FLAT, GLOW = {}, set(), {}
EXTRA_BONES = []
# palmas: meio de cada punho (de onde saem os efeitos dos golpes)
_PALMA = lambda sd: (sd * (S['wrist_x'] + 0.6 * (S['hand_end'] - S['wrist_x'])), S.get('arm_y', 0.0), S['arm_z'] - 0.02)
INFO = dict(sockets={'PalmL': ('LeftHand', _PALMA(1)), 'PalmR': ('RightHand', _PALMA(-1))})


def BODY():
    return Pose(S)


L, C = 'lutadores/maos-livres/', 'comum/todos/'
_s = lambda quadros, t: round(t * quadros / 30.0, 3)

idle = trecho(C + 'parado', 0.0, 4.0, 120)
run = trecho(C + 'correr', 0.0, 0.7, 21)
E = dict(guarda=idle, emenda=(0.05, 0.10))
# ataque básico: dois socos retos, esquerda e direita
basic1 = trecho(L + 'combo-socos-2', 0.42, 0.86, 13, ancoras=[(0.63, 0.156)], **E)
basic2 = trecho(L + 'combo-socos-2', 0.66, 1.10, 14, ancoras=[(0.87, 0.187)], **E)
# combo de palmas: esquerda, direita e o golpe com os dois punhos
palm1 = trecho(L + 'combo-socos-2', 0.90, 1.34, 15, ancoras=[(1.10, 0.2)], **E)
palm2 = trecho(L + 'combo-socos-2', 1.12, 1.62, 15, ancoras=[(1.33, 0.2)], **E)
palm3 = trecho(L + 'golpe-duas-maos', 1.15, 2.15, 22, ancoras=[(1.60, 0.323)], **E)
# cem palmas: os quatro socos alternados do combo repetidos duas vezes
flurry = trecho(L + 'combo-socos-3', 1.62, 2.75, 42, ancoras=[(1.87, 0.196), (2.33, 0.686), (1.875, 0.69), (2.33, 1.176)], **E)
# salto: o pulo do chute voador
leap = trecho(L + 'chute-voador', 2.20, 3.60, 36, ancoras=[(2.45, 0.324), (3.0, 0.768)], sobe=1.5, **E)
# corpo dourado: agacha, concentra e ergue os braços
golden = trecho('magos/sem-cajado/feitico-carregado', 0.30, 2.67, 48, ancoras=[(1.90, 0.928)], **E)
hit = trecho(C + 'dano-2', 0.0, 0.75, 14, **E)
die = trecho(C + 'morte-para-tras', 0.0, 2.2, 50, solto=True, guarda=idle, emenda=(0.05, 0.0))

# os personagens só correm: Walk é a mesma corrida
CLIPS = [('Idle', idle, 120, True), ('Walk', run, 21, True), ('Run', run, 21, True),
         ('Palm1', palm1, 15, False), ('Palm2', palm2, 15, False), ('Palm3', palm3, 22, False), ('Flurry', flurry, 42, False),
         ('Leap', leap, 36, False), ('Golden', golden, 48, False), ('Hit', hit, 14, False), ('Die', die, 50, False),
         ('Basic1', basic1, 13, False), ('Basic2', basic2, 14, False)]
EVENTS = {'Palm1': {'hit_s': 0.2, 'range_m': 1.9}, 'Palm2': {'hit_s': 0.2, 'range_m': 1.9},
          'Palm3': {'hit_s': 0.323, 'range_m': 2.3},
          'Flurry': {'hits_s': [round(0.196 + 0.07 * i, 3) for i in range(15)], 'range_m': 2.2},
          'Leap': {'takeoff_s': 0.324, 'land_s': 0.768, 'max_m': 6.5},
          'Golden': {'burst_s': 0.928, 'dur_s': 12.0},
          'Basic1': {'hit_s': 0.156}, 'Basic2': {'hit_s': 0.187}}
