"""Guerreiro da prancha Rupterya: cabelo curto, placas de prata e tabardo vinho/creme.
Clipes: Idle, Walk, Run, Slash1, Slash2, Slash3 (combo), Taunt (bate a espada no escudo e ruge: provocação),
Charge (investida com o escudo), Spin (redemoinho de aço: três voltas com a espada aberta), Hit e Die (larga as duas).
Ossos extras: 'Espada' (filho da RightHand) e 'Escudo' (filho do LeftForeArm)."""
import math
import numpy as np
from builder import Builder, Section, X, Y, Z, norm, smoothstep, mixw
from characters import Rig, LIMB_ANG, TORSO_ANG, HEAD_ANG, shoe_key, build_shoe, build_leg, build_arm, bar, rrect, hair_shell, hairline
from wizard import strand, gomo, tube_along
from toolkit import build_head, brow_tufts, grip_hand, grip_point, shell, Pose, interp, kpose, drop_item
from wanims import WBASE
from anims import WALK, RUN
from envkit import cbox, seg_decal
from char_goblin import flap, flap_weights
from herois_pose import Poser, trapezio, inverso

NAME = 'Guerreiro'
PAL = {
    'skin': '#c58e68', 'skin_line': '#956447', 'beard': '#493023', 'brow': '#35271e', 'mouth': '#713e32',
    'hair': '#4b3527', 'hair_l': '#6c4b32', 'hair_d': '#32271f',
    'eye_white': '#f2eee6', 'eye_dark': '#1d1612',
    'steel': '#b8b4bc', 'steel_d': '#777582', 'steel_l': '#ded9dc', 'iron': '#46454d',
    'mail': '#62616c', 'mail_d': '#46454e',
    'tabard': '#883f3c', 'tabard_d': '#5d292b', 'cream': '#e2c99b', 'cream_d': '#b89c75',
    'gold': '#c3b7a1', 'gold_d': '#8c7c65',
    'leather': '#624532', 'leather_d': '#3b2d26', 'pants': '#40393c', 'boot': '#51423d', 'sole': '#29272b',
}
FLAT = {'eye_white', 'eye_dark'}
GLOW = {}
# O Guerreiro do jogo é o modelo feito no Meshy 7.5 a partir da arte (meshy_prep.py): malha, textura e armas em
# meshy/Guerreiro_base.glb; esqueleto e pegadas medidos nele (meshy/Guerreiro_ajuste.json). O build() mais abaixo é o boneco feito
# por código (não é mais usado).
MESHY = 'Guerreiro'
MESHY_TEXTURA = 1024
from meshy_heroi import ajuste as _ajuste
_AJ = _ajuste('Guerreiro')
MESHY_PESOS = {}
S_CODIGO = dict(hip_z=0.94, leg_x=0.10, knee_z=0.51, ankle_x=0.105, ankle_z=0.10, ball_y=-0.105, toe_y=-0.19,
         spine_z=1.05, spine1_z=1.17, spine2_z=1.30, neck_z=1.475, head_z=1.556, head_top=1.88,
         arm_x=0.185, arm_z=1.435, elbow_x=0.455, wrist_x=0.695, hand_end=0.825)
HEAD_C = [(0.000, 0.047, 0.047, 0.051, 0.010, 0.000, 2.0), (0.050, 0.068, 0.086, 0.062, 0.000, -0.025, 2.4),
          (0.085, 0.082, 0.099, 0.086, 0.000, -0.010, 2.6), (0.125, 0.088, 0.101, 0.098, 0.000, 0.000, 2.8),
          (0.160, 0.090, 0.099, 0.104, 0.000, 0.000, 2.8), (0.192, 0.089, 0.101, 0.106, 0.000, 0.000, 2.8),
          (0.222, 0.083, 0.089, 0.100, 0.003, 0.000, 2.6), (0.242, 0.072, 0.075, 0.090, 0.005, 0.000, 2.5),
          (0.257, 0.048, 0.046, 0.060, 0.008, 0.000, 2.3)]
S = dict(_AJ['S'])
HSC = 1.1
HK = 1.15                      # mãos (luvas) um pouco maiores: leem bem de cima
SK = 1.12                      # espada um pouco maior que o real, pelo mesmo motivo
GR = np.array(_AJ['armas']['Espada']['grip'])     # cabo da espada (punho direito)
GL = np.array(_AJ['armas']['Escudo']['grip'])     # alça do escudo (punho esquerdo)
SW_TIP = float(np.linalg.norm(np.array(_AJ['armas']['Espada']['ponta']) - GR))
# escudo de pegada central: no repouso fica de pé na frente dos nós dos dedos (normal +X, ao longo do antebraço),
# topo para -Y e largura ao longo de Z; o punho esquerdo segura uma alça vertical nas costas dele
SH_C = GL + np.array([0.075, 0.0, 0.0])        # centro do escudo (o do Meshy fica 7,5 cm à frente do punho)
SH_OUT = [(-0.24, 0.23), (0.0, 0.35), (0.24, 0.23), (0.215, -0.065), (0.0, -0.37), (-0.215, -0.065)]
# Emblema do tabardo/escudo: lança central com duas folhas, legível à distância.
CREST = [(0, .105), (.019, .057), (.014, .016), (.061, .055), (.047, -.008), (.016, -.033),
         (.012, -.101), (-.012, -.101), (-.016, -.033), (-.047, -.008), (-.061, .055), (-.014, .016), (-.019, .057)]
EXTRA_BONES = [('Espada', tuple(GR), tuple(GR + np.array([0, -0.25, 0])), 'RightHand'),
               ('Escudo', tuple(GL), tuple(GL + np.array([0.2, 0, 0])), 'LeftHand')]
INFO = dict(grip=GR, sockets={'SwordTip': ('Espada', tuple(_AJ['armas']['Espada']['ponta'])),
                              'ShieldFace': ('Escudo', tuple(SH_C + np.array([0.06, 0.0, 0.0])))})


def shp(a, b, c=0.0):
    """Ponto do escudo: a ao longo da largura, b para o topo, c para fora (frente)."""
    return SH_C + np.array([c, -b, a])


def skirt_weights(rig):
    def w(p):
        x, y, z = p
        top = S['hip_z'] + 0.08
        wt = rig.torso(p)
        if z >= top:
            return wt
        side = smoothstep(-0.05, 0.05, x)
        k_leg = 0.3 + 0.45 * smoothstep(S['hip_z'], S['hip_z'] - 0.22, z)
        wl = mixw(({'LeftUpLeg': 1.0}, side), ({'RightUpLeg': 1.0}, 1 - side))
        wsk = mixw((wl, k_leg), ({'Hips': 1.0}, 1 - k_leg))
        b = smoothstep(top, S['hip_z'] - 0.02, z)
        return mixw((wt, 1 - b), (wsk, b))
    return w


def build():
    B, rig = Builder(), Rig(S)
    # ---- tronco: cota de malha por baixo, calça no quadril
    T = [(0.835, 0.078, 0.062, 0.066, 0, 0, 2.4), (0.880, 0.160, 0.092, 0.100, 0, 0, 2.6), (0.950, 0.178, 0.100, 0.112, 0, 0, 2.6),
         (1.030, 0.172, 0.100, 0.100, 0, 0, 2.6), (1.110, 0.168, 0.104, 0.096, 0, 0, 2.6), (1.210, 0.182, 0.114, 0.100, 0, 0, 2.6),
         (1.310, 0.200, 0.124, 0.108, 0, 0, 2.6), (1.395, 0.210, 0.116, 0.110, 0, -0.004, 2.6), (1.460, 0.178, 0.088, 0.092, 0, -0.010, 2.6),
         (1.500, 0.078, 0.062, 0.064, 0, -0.010, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, lambda i, j: 'pants' if i <= 2 else 'iron' if i <= 3 else 'steel_d' if j % 4 == 2 else 'steel', rig.torso,
           cap0='pants', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.05, 0.064, 0.060, 0.063, 0, -0.008, 2.2),
                                         (S['head_z'] + 0.02, 0.059, 0.055, 0.058, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.05, S['neck_z'] + 0.03, S['head_z'] + 0.02], LIMB_ANG, 'skin', rig.torso)
    # gorjal de aço na base do pescoço
    B.loft('gorget', nsec, [S['neck_z'] - 0.035, S['neck_z'] + 0.015], LIMB_ANG, 'steel', rig.torso, ts=0.022)
    # saia de malha (abre um pouco e acompanha as coxas)
    ksec = Section((0, 0, 0), Z, X, -Y, [(0.76, 0.205, 0.150, 0.160, 0, 0, 2.6), (0.88, 0.192, 0.124, 0.134, 0, 0, 2.6),
                                         (1.00, 0.178, 0.106, 0.112, 0, 0, 2.6)])
    B.loft('mailskirt', ksec, [0.76, 0.80, 0.88, 1.0], TORSO_ANG, lambda i, j: 'mail_d' if i == 0 else 'mail', skirt_weights(rig),
           closed=True)
    # Placa peitoral larga à vista dos dois lados de uma faixa de pano estreita.
    # O pano tem espessura e contorno próprios, sem esconder a armadura sob uma túnica inteira.
    chest_outline = [(-.077, -.235), (.077, -.235), (.098, .10), (.066, .165), (-.066, .165), (-.098, .10)]
    for phi in (0, 180):
        h = B.cast_radial(['torso'], 1.28, phi)
        B.decal('tabard', ['torso'], h, chest_outline, 'cream', offset=.008, thick=.009)
        B.decal('tabard', ['torso'], h, [(x * .79, z * .96) for x, z in chest_outline],
                'tabard' if phi == 0 else 'tabard_d', offset=.019, thick=.004)
    h = B.cast_radial(['tabard'], 1.295, 0)
    B.decal('tabard', ['tabard'], h, [(x * .72, z * .72) for x, z in CREST], 'cream', offset=.002, thick=.002)
    # Longo tabardo pontudo, em dois painéis: o espaço entre as pernas continua livre.
    fw = flap_weights(S)
    for sign, col in ((-1, 'tabard'), (1, 'tabard_d')):
        outline = [(-.103, .995), (.103, .995), (.106, .666), (0, .592), (-.106, .666)]
        def panel_point(x, z, depth=0):
            return np.array([x, sign * (.14 + (.995 - z) * .14 + depth), z])
        B.hull('tabard', [panel_point(x, z, dy) for x, z in outline for dy in (-.007, .007)], 'cream', fw)
        inside = [(-.077, .99), (.077, .99), (.080, .687), (0, .634), (-.080, .687)]
        B.hull('tabard', [panel_point(x, z, dy) for x, z in inside for dy in (.009, .016)], col, fw)
    # Duas tassets articuladas por lado, de placas chatas em vez de uma saia metálica.
    for side in (1, -1):
        for level, z in enumerate((.947, .846)):
            x = side * (.167 + level * .012)
            pts = [(x - .066, -.138, z), (x + .066, -.138, z), (x + .075, -.173, z - .115),
                   (x - .075, -.173, z - .115), (x, -.19, z - .075)]
            B.hull('tasset', [np.array(p) for p in pts] + [np.array(p) + Y * .022 for p in pts[:4]],
                   'steel' if level == 0 else 'steel_d', skirt_weights(rig))
    # cinto com fivela
    B.loft('belt', tsec, [0.99, 1.05], TORSO_ANG, 'leather', rig.torso, ts=0.03)
    h = B.cast_radial(['belt'], 1.02, 0)
    B.decal('belt', ['belt'], h, rrect(0.05, 0.046, 0.3), 'gold', offset=0.001, thick=0.006)
    h = B.cast_radial(['belt'], 1.02, 0)
    B.decal('belt', ['belt'], h, rrect(0.026, 0.024, 0.3), 'leather_d', offset=0.0075)
    # Ombreiras em grandes planos triangulados, sem o antigo acabamento dourado.
    for side in (1, -1):
        L = 'Left' if side > 0 else 'Right'
        sw = lambda p, L=L: {L + 'Arm': 0.55, L + 'Shoulder': 0.45}
        top = [(0.10, -0.10, 1.45), (0.10, 0.105, 1.45), (0.275, -0.115, 1.445), (0.275, 0.12, 1.445), (0.15, 0.0, 1.545),
               (0.225, 0.0, 1.528), (0.315, -0.085, 1.36), (0.315, 0.09, 1.36), (0.305, 0.0, 1.335), (0.14, -0.065, 1.52),
               (0.14, 0.072, 1.52)]
        B.hull('pauldron', [np.array([side * x, y, z]) for x, y, z in top], 'steel', sw)
        low = [(0.245, -0.098, 1.372), (0.245, 0.103, 1.372), (0.335, -0.084, 1.305), (0.335, 0.088, 1.305), (0.352, 0.0, 1.272),
               (0.30, 0.0, 1.41), (0.275, -0.07, 1.39), (0.275, 0.075, 1.39)]
        B.hull('pauldron', [np.array([side * x, y, z]) for x, y, z in low], 'steel_d', sw)
        # Crista clara define o chanfro da placa e é visível pela câmera do jogo.
        B.hull('pauldron', [np.array([side * x, y, z]) for x, y, z in
                           [(.125, -.09, 1.468), (.29, -.10, 1.452), (.23, -.036, 1.535),
                            (.15, -.035, 1.545), (.13, -.078, 1.456), (.28, -.087, 1.440)]], 'steel_l', sw)
    # ---- braços: manga de malha, cotoveleira e braçadeira de aço, luvas de couro
    Ak = [(0.100, 0.064, 0.062, 0.062, -0.005, 0, 2.4), (0.172, 0.072, 0.068, 0.068, 0.0, 0, 2.4),
          (0.250, 0.066, 0.064, 0.064, 0, 0, 2.4), (0.330, 0.058, 0.058, 0.058, 0, 0, 2.4),
          (0.455, 0.048, 0.050, 0.052, 0, 0, 2.4), (0.515, 0.050, 0.052, 0.050, 0, 0, 2.4),
          (0.615, 0.042, 0.044, 0.043, 0, 0, 2.4), (0.700, 0.033, 0.038, 0.037, 0, 0, 2.4)]
    ss = [0.10, 0.172, 0.26, 0.36, 0.40, 0.40, 0.47, 0.47, 0.50, 0.50, 0.62, 0.69]
    ts = [0.010, 0.010, 0.010, 0.010, 0.010, 0.028, 0.028, 0.010, 0.010, 0.019, 0.019, 0.012]
    cols = ['mail', 'steel_d', 'steel', 'mail_d', 'steel', 'steel', 'steel', 'mail_d', 'steel', 'steel_l', 'steel_d']
    for side in (1, -1):
        build_arm(B, S, rig, side, Ak, ss, ts, cols, 'leather')
    grip_hand(B, rig, S, -1, 'leather', k=HK)
    grip_hand(B, rig, S, 1, 'leather', k=HK)
    tip = build_sword(B)
    face = build_shield(B)
    # ---- pernas: calça escura, joelheira e caneleira de aço, botas
    LK = [(1.000, 0.086, 0.086, 0.088, 0.000, 0.000, 2.4), (0.900, 0.098, 0.097, 0.102, 0.002, 0.000, 2.4),
          (0.760, 0.090, 0.090, 0.093, 0.004, 0.002, 2.4), (0.620, 0.076, 0.078, 0.076, 0.005, 0.004, 2.4),
          (0.500, 0.070, 0.072, 0.068, 0.006, 0.006, 2.4), (0.400, 0.066, 0.066, 0.068, 0.006, 0.004, 2.4),
          (0.260, 0.062, 0.062, 0.063, 0.006, 0.002, 2.4), (0.150, 0.064, 0.066, 0.064, 0.006, 0.000, 2.4),
          (0.100, 0.064, 0.066, 0.064, 0.006, 0.000, 2.4)]
    lz = [1.0, 0.9, 0.76, 0.62, 0.5, 0.4, 0.33, 0.33, 0.15, 0.12]
    lt = [0, 0, 0, 0, 0, 0, 0, 0.016, 0.016, 0.016]
    lc = ['pants'] * 6 + ['boot', 'boot', 'boot']
    for side in (1, -1):
        L = 'Left' if side > 0 else 'Right'
        build_leg(B, S, rig, side, LK, lz, lt, lc)
        x0 = side * S['leg_x']
        kw = lambda p, L=L: {L + 'Leg': 0.6, L + 'UpLeg': 0.4}
        # Joelheira em diamante e caneleira alta; a borda escura mantém a separação da perna.
        B.hull('knee', [np.array([x0 + dx, y, z]) for dx, y, z in
                       [(-.077, -.057, .535), (0, -.06, .606), (.077, -.057, .535), (0, -.06, .454),
                        (0, -.112, .531), (0, -.035, .531)]], 'steel', kw)
        gw = lambda p, L=L: {L + 'Leg': 1.0}
        B.hull('greave', [np.array([x0 + side * dx, y, z]) for dx, y, z in
                          [(-0.055, -0.066, 0.46), (0.055, -0.066, 0.46), (-0.05, -0.078, 0.18), (0.05, -0.078, 0.18),
                           (-0.05, -0.04, 0.44), (0.05, -0.04, 0.44), (0.0, -0.11, 0.35),
                           (-0.045, -0.048, 0.16), (0.045, -0.048, 0.16)]],
               lambda n, c: 'steel_l' if n[0] * side < -.2 else 'steel_d', gw)
        SKs = [shoe_key(-0.072, 0.04, 0.1, 0.05), shoe_key(-0.06, 0.048, 0.34, 0.05), shoe_key(-0.012, 0.053, 0.34, 0.03),
               shoe_key(0.035, 0.055, 0.13, 0.022), shoe_key(0.095, 0.054, 0.082, 0.02), shoe_key(0.15, 0.044, 0.064, 0.02),
               shoe_key(0.195, 0.02, 0.052, 0.022)]
        SO = [shoe_key(-0.076, 0.044, 0.05, 0.0, 6), shoe_key(-0.03, 0.05, 0.05, 0.0, 6), shoe_key(0.09, 0.058, 0.024, 0.0, 6),
              shoe_key(0.15, 0.048, 0.024, 0.0, 6), shoe_key(0.197, 0.022, 0.026, 0.0, 6)]
        build_shoe(B, S, rig, side, SKs, 'boot', SO, 'sole')
        # biqueira de aço
        sw = rig.shoe(side)
        B.hull('boot', [np.array([side * S['ankle_x'] + dx, y, z]) for dx, y, z in
                        [(-0.048, -0.13, 0.03), (0.048, -0.13, 0.03), (-0.04, -0.2, 0.03), (0.04, -0.2, 0.03),
                         (-0.04, -0.13, 0.078), (0.04, -0.13, 0.078), (0.0, -0.19, 0.06)]], 'steel_d', sw)
    # ---- cabeça descoberta: barba curta e cabelo castanho varrido para trás.
    hsec, base, hp = build_head(B, rig, S, HEAD_C, HSC, dict(
        skin='skin', nose=[(0, -0.099, 0.183), (0.009, -0.099, 0.163), (-0.009, -0.099, 0.163), (0, -0.136, 0.12),
                           (0.025, -0.097, 0.11), (-0.025, -0.097, 0.11), (0, -0.11, 0.106), (0.012, -0.08, 0.173),
                           (-0.012, -0.08, 0.173), (0, -0.08, 0.104)],
        eye_k=1.08, eye_h=0.82, lid='skin_line'))
    hw = rig.bone('Head')
    brow_tufts(B, rig, hp, HSC, 'brow', z=0.181, angle=0.16, k=1.15)
    beard = [(0, -0.121, 0.09), (0.03, -0.117, 0.094), (-0.03, -0.117, 0.094), (0.057, -0.103, 0.096), (-0.057, -0.103, 0.096),
             (0.086, -0.05, 0.112), (-0.086, -0.05, 0.112), (0.09, -0.018, 0.138), (-0.09, -0.018, 0.138),
             (0, -0.126, 0.045), (0.042, -0.115, 0.05), (-0.042, -0.115, 0.05), (0.072, -0.08, 0.066), (-0.072, -0.08, 0.066),
             (0, -0.09, 0.022), (0, -0.06, 0.09), (0.06, -0.04, 0.1), (-0.06, -0.04, 0.1), (0.088, 0.0, 0.16), (-0.088, 0.0, 0.16)]
    B.hull('beard', [hp(*p) for p in beard], 'beard', hw)
    h = B.cast(['beard'], hp(0, -0.3, 0.087), Y)
    if h is not None:
        B.decal('beard', ['beard'], h, [(a * HSC, b * HSC) for a, b in [(-0.02, 0.003), (0.0, -0.002), (0.02, 0.003), (0.02, 0.007),
                                                                         (0.0, 0.004), (-0.02, 0.007)]], 'mouth', offset=0.0016)
    for side in (1, -1):
        strand(B, 'beard', [hp(side * 0.003, -0.13, 0.104), hp(side * 0.032, -0.128, 0.1), hp(side * 0.054, -0.116, 0.084),
                            hp(side * 0.062, -0.108, 0.064)],
               [0.022 * HSC, 0.022 * HSC, 0.017 * HSC, 0], [0.015 * HSC, 0.015 * HSC, 0.013 * HSC, 0], 'beard', hw,
               np.array([0, -1.0, 0.1]))
    build_hair(B, rig, hsec, base, hp)
    EXTRA_BONES[:] = [('Espada', tuple(GR), tuple(GR + np.array([0, -0.25, 0])), 'RightHand'),
                      ('Escudo', tuple(GL), tuple(GL + np.array([0.2, 0, 0])), 'LeftHand')]
    return B, dict(grip=GR, sockets={'SwordTip': ('Espada', tuple(tip)), 'ShieldFace': ('Escudo', tuple(face))})


def build_sword(B):
    """Lâmina para -Y a partir do cabo (repouso), faces chatas para +-Z."""
    w = lambda p: {'Espada': 1.0}
    o = lambda x, y, z=0.0: GR + np.array([x, y, z]) * SK
    tube_along(B, 'sword', [o(0, 0.07), o(0, -0.062)], [0.034, 0.034], [0.034, 0.034], 'leather_d', w, X, n=6, p=2)
    gomo(B, 'sword', o(0, 0.096), np.array([0.034, 0.03, 0.034]) * SK, 'steel', w, seed=4, jitter=0.02)
    cbox(B, 'sword', o(0, -0.078), (0.25 * SK, 0.034 * SK, 0.044 * SK), 'steel', ch=0.008, w=w)
    gomo(B, 'sword', o(0, -0.078, 0.0), np.array([0.024, 0.02, 0.03]) * SK, 'steel_d', w, seed=5, jitter=0.02)
    blade = [(0.044, -0.095), (-0.044, -0.095), (-0.039, -0.62), (-0.025, -0.80), (0.0, -0.88), (0.025, -0.80), (0.039, -0.62)]
    B.hull('sword', [o(x, y, s * 0.006) for x, y in blade for s in (-1, 1)] + [o(0, y, s * 0.012) for y in (-0.11, -0.78) for s in (-1, 1)],
           'steel_l', w)
    for s in (-1, 1):
        h = B.cast(['sword'], o(0.0, -0.4, s * 0.3), np.array([0, 0, -s]))
        if h is not None:
            seg_decal(B, 'sword', ['sword'], h, (0.0, -0.25 * SK), (0.0, 0.26 * SK), 0.014, 'steel_d')
    return o(0, -0.88)


def build_shield(B):
    """Escudo geométrico da prancha: borda prateada larga, face vinho e emblema creme.
    A pegada, origem e soquete continuam iguais para preservar todas as poses."""
    w = lambda p: {'Escudo': 1.0}
    back = [shp(a, b, 0.0) for a, b in SH_OUT]
    front = [shp(a * 0.93, b * 0.93 - 0.006, 0.036) for a, b in SH_OUT]

    def col(n, c):
        return 'tabard' if n[0] > 0.55 else 'leather_d'
    B.hull('shield', back + front + [shp(0.0, -0.01, 0.052)], col, w)
    m = len(SH_OUT)
    for i in range(m):
        a0, b0 = SH_OUT[i]
        a1, b1 = SH_OUT[(i + 1) % m]
        bar(B, 'shield', shp(a0 * 0.985, b0 * 0.985, 0.026), shp(a1 * 0.985, b1 * 0.985, 0.026), (0.043, 0.039),
            'steel_l' if i < 3 else 'steel', w, up=X)
    h = B.cast(['shield'], shp(0.0, 0.035, 0.5), -X)
    B.decal('shield', ['shield'], h, [(x * 1.6, y * 1.6) for x, y in CREST], 'cream', offset=0.002, thick=0.004, up=(0, -1, 0))
    # alça vertical (o punho fecha nela) e as duas pontes até as costas do escudo
    bar(B, 'shield', GL + np.array([0, -0.075, 0]), GL + np.array([0, 0.075, 0]), (0.028, 0.026), 'leather_d', w)
    for yy in (-0.075, 0.075):
        bar(B, 'shield', GL + np.array([0, yy, 0]), np.array([SH_C[0] + 0.002, yy, GL[2]]), (0.026, 0.03), 'leather_d', w)
    return shp(0.0, 0.035, 0.06)


def build_hair(B, rig, hsec, base, hp):
    """Calota contínua e poucas mechas grandes: nenhum elmo, nasal ou penacho."""
    hw = rig.bone('Head')
    sc = HSC
    hair_shell(B, hsec, [k[0] * sc for k in HEAD_C],
               hairline(.205 * sc, .138 * sc, .115 * sc, -.009, .017), 'hair_d', hw, top_extra=.008)
    for i, (x0, x1, height) in enumerate(((-.065, -.032, .281), (-.026, .018, .303), (.020, .061, .292), (.062, .083, .27))):
        pts = [(x0 - .034, -.07, .22), (x0 + .032, -.075, .225), (x1 + .035, .035, .247),
               (x1 - .035, .06, .25), (x1, -.01, height), (x0, -.085, .252), (x1, .092, .22)]
        B.hull('hair', [hp(*p) for p in pts], 'hair_l' if i == 1 else 'hair', hw)
    for side in (1, -1):
        B.hull('hair', [hp(side * x, y, z) for x, y, z in
                       [(.086, -.032, .192), (.098, -.015, .165), (.092, .016, .137),
                        (.08, .03, .194), (.074, -.015, .164)]], 'hair_d', hw)


# ================================================================== animação
class Body(Pose):
    def __init__(self):
        super().__init__(S)


def BODY():
    return Body()


P = Poser(S, 'guerreiro')
NL = ['armL', 'downL', 'elbowL', 'twistL', 'wristL', 'devL']
UPZ = np.array([0, 0, 1.0])


def espada(grip, d, w=1.0):
    return [('p', 'RightHand', GR, grip, 100.0), ('d', 'RightHand', -Y, d, w)]


def escudo(c, n, up=(0.0, 0.0, 1.0)):
    return [('p', 'LeftHand', shp(0.0, 0.0, 0.03), c, 100.0), ('d', 'LeftHand', X, n, 1.0), ('d', 'LeftHand', -Y, up, 0.6)]


def pose(tag, base, L, R, **kw):
    return P(tag, base, L=L, R=R, nL=NL, **kw)


GA = dict(armL=12, downL=88, elbowL=90, twistL=0, wristL=0, devL=0, armR=40, downR=70, elbowR=60, twistR=0, wristR=0, devR=0)
STANCE = dict(GA, hipL=16, hipR=8, kneeL=24, kneeR=18, ankleL=8, ankleR=10, abdL=10, abdR=10, lean=7, head=-4)
SH_GUARD = escudo((0.14, -0.47, 1.22), (0.22, -1.0, 0.04))
GUARD = pose('guard', STANCE, SH_GUARD, espada((-0.22, -0.30, 1.02), (-0.12, -0.82, 0.55)))


def idle(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(GUARD)
    p.update(lean=GUARD['lean'] + 1.4 * s, head=GUARD['head'] - 1.0 * s, headYaw=4 * c, kneeL=GUARD['kneeL'] + 2.5 * s,
             kneeR=GUARD['kneeR'] + 2.5 * s, hipL=GUARD['hipL'] + 1.2 * s, hipR=GUARD['hipR'] + 1.2 * s,
             armL=GUARD['armL'] + 1.5 * s, armR=GUARD['armR'] + 1.5 * c, shrugL=-1.0 * s, shrugR=-1.0 * s, roll=1.0 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


CARRY = pose('carry', dict(GA, lean=5, head=-3), escudo((0.2, -0.42, 1.14), (0.42, -1.0, 0.0)),
             espada((-0.25, -0.18, 0.98), (-0.12, -0.9, 0.28)))
CARRY_RUN = pose('carry_run', dict(GA, lean=12, head=-8), escudo((0.22, -0.42, 1.12), (0.35, -1.0, 0.05)),
                 espada((-0.27, -0.06, 0.96), (-0.1, -0.82, -0.12)))


def walk(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(CARRY)
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = WALK['hip'](tt)
        p['knee' + sd] = WALK['knee'](tt)
        p['ankle' + sd] = WALK['ankle'](tt)
        p['toe' + sd] = WALK['toe'](tt)
        p['abd' + sd] = 2.5
    p.update(armL=CARRY['armL'] - 5 * c, armR=CARRY['armR'] + 9 * c, yaw=-5 * c, twist=6 * c, roll=-3 * s, side=1.5 * s,
             lean=6, head=-3, headYaw=-2 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


def run(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(CARRY_RUN)
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = RUN['hip'](tt)
        p['knee' + sd] = RUN['knee'](tt)
        p['ankle' + sd] = RUN['ankle'](tt)
        p['toe' + sd] = RUN['toe'](tt)
        p['abd' + sd] = 1.2
    p.update(armL=CARRY_RUN['armL'] - 8 * c, armR=CARRY_RUN['armR'] + 22 * c, elbowR=CARRY_RUN['elbowR'] + 8 * c,
             yaw=-8 * c, twist=11 * c, roll=-3.5 * s, side=2 * s, lean=13, head=-8, headYaw=-3 * c)
    p['hz'] = body.plant(dict(WBASE, **p)) + 0.026 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2
    return body.pose(p)


# ---- combo: diagonal de cima para baixo, revés na horizontal, golpe de cima com os dois pés firmes
LUNGE = dict(GA, hipL=30, kneeL=40, ankleL=10, hipR=-6, kneeR=14, ankleR=2, abdL=8, abdR=8, lean=14, head=-8)
SH_IN = escudo((0.22, -0.40, 1.16), (0.5, -0.86, 0.0))
W1 = pose('s1_wind', dict(STANCE, twist=-30, lean=4, head=-6, headYaw=10, armR=150, downR=60, elbowR=90),
          SH_IN, espada((-0.33, 0.0, 1.62), (-0.25, 0.55, 0.8)))
H1 = pose('s1_hit', dict(LUNGE, twist=26, armR=70, downR=60, elbowR=30), SH_IN, espada((0.02, -0.45, 1.06), (0.6, -0.7, -0.4)))
F1 = pose('s1_follow', dict(LUNGE, twist=34, lean=16, armR=50, downR=50, elbowR=20), SH_IN,
          espada((0.24, -0.33, 0.93), (0.86, 0.05, -0.5)))
W2 = pose('s2_wind', dict(STANCE, twist=28, lean=6, armR=80, downR=40, elbowR=80), SH_IN, espada((0.18, -0.3, 1.28), (0.75, 0.35, 0.55)))
H2 = pose('s2_hit', dict(LUNGE, twist=-20, armR=80, downR=70, elbowR=20), SH_IN, espada((-0.2, -0.52, 1.14), (-0.75, -0.62, -0.05)))
F2 = pose('s2_follow', dict(LUNGE, twist=-30, lean=12, armR=40, downR=75, elbowR=20), SH_IN,
          espada((-0.4, -0.26, 1.08), (-0.9, 0.35, -0.12)))
W3 = pose('s3_wind', dict(STANCE, twist=-6, lean=-6, head=-12, armR=165, downR=80, elbowR=60), escudo((0.24, -0.38, 1.24), (0.45, -0.9, 0.1)),
          espada((-0.1, 0.04, 1.88), (0.05, 0.62, 0.78)))
H3 = pose('s3_hit', dict(LUNGE, lean=26, head=-14, twist=4, armR=80, downR=80, elbowR=10, hipL=40, kneeL=56, kneeR=18),
          escudo((0.26, -0.34, 1.02), (0.6, -0.8, 0.0)), espada((-0.06, -0.56, 0.92), (0.0, -0.74, -0.68)))
SLASH1 = [(0.0, GUARD), (0.26, W1), (0.44, H1), (0.6, F1), (1.0, GUARD)]
SLASH2 = [(0.0, GUARD), (0.24, W2), (0.44, H2), (0.6, F2), (1.0, GUARD)]
SLASH3 = [(0.0, GUARD), (0.32, W3), (0.48, H3), (0.66, H3), (1.0, GUARD)]


def slash1(body, t):
    return kpose(body, SLASH1, t)


def slash2(body, t):
    return kpose(body, SLASH2, t)


def slash3(body, t):
    return kpose(body, SLASH3, t)


# ---- provocação: ergue a espada, bate duas vezes no escudo e ruge de braços abertos
SH_TAUNT = escudo((0.08, -0.5, 1.24), (0.12, -1.0, 0.0))
T_UP = pose('t_up', dict(STANCE, twist=-14, lean=4, armR=100, downR=50, elbowR=90), SH_TAUNT, espada((-0.34, -0.24, 1.42), (0.08, 0.2, 0.97)))
T_CLANG = pose('t_clang', dict(STANCE, twist=8, lean=8, armR=80, downR=60, elbowR=40), SH_TAUNT,
               espada((-0.26, -0.62, 1.26), (0.96, -0.04, 0.26)))
ROAR_BASE = dict(GA, hipL=10, hipR=10, kneeL=26, kneeR=26, ankleL=10, ankleR=10, abdL=17, abdR=17, lean=-10, head=-16, neck=-6,
                 armR=120, downR=20, elbowR=30, armL=90, downL=20, elbowL=40)
T_ROAR = pose('t_roar', ROAR_BASE, escudo((0.62, -0.3, 1.5), (0.7, -0.7, 0.1), (0.2, 0.0, 1.0)),
              espada((-0.55, -0.16, 1.72), (-0.25, -0.35, 0.9)))
TAUNT = [(0.0, GUARD), (0.14, T_UP), (0.24, T_CLANG), (0.32, T_UP), (0.40, T_CLANG), (0.56, T_ROAR),
         (0.8, dict(T_ROAR, lean=-12, head=-20)), (1.0, GUARD)]


def taunt(body, t):
    return kpose(body, TAUNT, t)


# ---- investida: abaixa atrás do escudo, corre com o ombro na frente e bate o escudo no fim
SH_FRONT = escudo((0.04, -0.5, 1.28), (0.05, -1.0, 0.08))
CROUCH = dict(GA, hipL=40, hipR=34, kneeL=62, kneeR=56, ankleL=18, ankleR=16, abdL=8, abdR=8, lean=26, head=-14)
C_LOW = pose('c_low', CROUCH, SH_FRONT, espada((-0.28, -0.08, 0.9), (-0.15, -0.55, -0.82)))
C_DASH = pose('c_dash', dict(GA, lean=28, head=-18), escudo((0.02, -0.56, 1.2), (0.05, -1.0, 0.06)),
              espada((-0.28, -0.06, 0.94), (-0.15, -0.55, -0.82)))
C_BASH = pose('c_bash', dict(GA, hipL=44, kneeL=52, ankleL=12, hipR=-10, kneeR=16, lean=30, head=-20, armL=70, elbowL=30),
              escudo((0.04, -0.74, 1.2), (0.0, -1.0, 0.1)), espada((-0.28, -0.1, 0.92), (-0.15, -0.55, -0.82)))
DASH = (0.2, 0.74)
CHARGE = [(0.0, GUARD), (0.14, C_LOW), (0.22, C_DASH), (0.70, C_DASH), (0.80, C_BASH), (0.88, C_BASH), (1.0, GUARD)]


def charge(body, t):
    p = interp(CHARGE, t)
    a, b = DASH
    if a < t < b:
        u = (t - a) / (b - a)
        k = math.sin(math.pi * u) ** 0.4
        for sd, off in (('L', 0.0), ('R', 0.5)):
            for j in ('hip', 'knee', 'ankle', 'toe'):
                p[j + sd] = p.get(j + sd, 0.0) * (1 - k) + RUN[j](u * 2.0 + off) * k
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


# ---- redemoinho de aço: enrola o tronco e gira três voltas com a espada aberta na altura da cintura
COIL = pose('sp_coil', dict(STANCE, twist=-38, lean=10, armR=30, downR=70, elbowR=40), escudo((0.0, -0.44, 1.2), (-0.45, -0.9, 0.0)),
            espada((-0.4, 0.12, 1.1), (-0.6, 0.8, 0.0)))
SPIN_P = pose('sp_spin', dict(GA, hipL=24, hipR=24, kneeL=40, kneeR=40, ankleL=14, ankleR=14, abdL=14, abdR=14, lean=8, head=-6,
                              armR=20, downR=20, elbowR=10), escudo((0.34, -0.3, 1.2), (0.75, -0.66, 0.0)),
              espada((-0.58, -0.08, 1.06), (-0.94, 0.3, -0.06)))
SPIN_T = (0.12, 0.92)
TURNS = 3
SPIN = [(0.0, GUARD), (0.1, COIL), (0.17, SPIN_P), (0.88, SPIN_P), (1.0, GUARD)]


def spin(body, t):
    p = interp(SPIN, t)
    a, b = SPIN_T
    p['yaw'] = 360.0 * TURNS * trapezio((t - a) / (b - a))
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


HIT_KEYS = [(0.0, GUARD), (0.24, dict(GUARD, lean=-12, head=-14, twist=10, kneeL=GUARD['kneeL'] + 10, kneeR=GUARD['kneeR'] + 10,
                                       armL=GUARD['armL'] - 18, armR=GUARD['armR'] - 16, elbowL=GUARD['elbowL'] + 12)), (1.0, GUARD)]
DIE_KEYS = [(0.00, GUARD),
            (0.16, dict(GUARD, lean=-16, head=-16, twist=-14, armL=-20, downL=48, elbowL=26, armR=-20, downR=56, elbowR=30,
                        kneeL=12, kneeR=16, hipL=4, hipR=8)),
            (0.42, dict(hipL=44, hipR=50, kneeL=86, kneeR=94, ankleL=24, ankleR=26, lean=24, head=10, twist=-8, armL=16,
                        downL=74, elbowL=34, armR=14, downR=74, elbowR=40, abdL=6, abdR=6)),
            (0.72, dict(pitch=-60, hy=0.22, hipL=20, hipR=26, kneeL=46, kneeR=54, lean=-6, head=8, armL=44, downL=36,
                        elbowL=22, armR=46, downR=34, elbowR=26, abdL=6, abdR=6)),
            (1.00, dict(pitch=-86, hy=0.36, hipL=6, hipR=12, kneeL=16, kneeR=26, lean=0, head=12, headYaw=18, armL=26,
                        downL=16, elbowL=18, armR=28, downR=12, elbowR=22, abdL=8, abdR=10))]


def hit(body, t):
    return kpose(body, HIT_KEYS, t)


def die(body, t):
    fn = lambda u: kpose(body, DIE_KEYS, u, ground='skin')
    f2 = lambda u: drop_item(body, fn, u, 'Escudo', 0.26, 0.58, -Y, X, spin=20.0, push=0.4)
    return drop_item(body, f2, t, 'Espada', 0.18, 0.5, -Y, Z, spin=35.0, push=0.3)


_s = lambda frames, u: round(u * frames / 30.0, 3)
SPIN_F = 72
_hits = [inverso(lambda u: trapezio(u), (k + 0.5) / (2 * TURNS)) for k in range(2 * TURNS)]
CLIPS = [('Idle', idle, 72, True), ('Walk', walk, 28, True), ('Run', run, 16, True),
         ('Slash1', slash1, 16, False), ('Slash2', slash2, 16, False), ('Slash3', slash3, 22, False),
         ('Taunt', taunt, 42, False), ('Charge', charge, 24, False), ('Spin', spin, SPIN_F, False),
         ('Hit', hit, 14, False), ('Die', die, 44, False)]
EVENTS = {'Slash1': {'hit_s': _s(16, 0.44), 'range_m': 2.2}, 'Slash2': {'hit_s': _s(16, 0.44), 'range_m': 2.2},
          'Slash3': {'hit_s': _s(22, 0.48), 'range_m': 2.6},
          'Taunt': {'clang_s': [_s(42, 0.24), _s(42, 0.40)], 'roar_s': _s(42, 0.56), 'range_m': 9.0},
          'Charge': {'dash_s': [_s(24, DASH[0]), _s(24, DASH[1])], 'bash_s': _s(24, 0.8), 'max_m': 6.0},
          'Spin': {'spin_s': [_s(SPIN_F, SPIN_T[0]), _s(SPIN_F, SPIN_T[1])],
                   'hits_s': [_s(SPIN_F, SPIN_T[0] + u * (SPIN_T[1] - SPIN_T[0])) for u in _hits], 'range_m': 2.8}}


# ---- ataque básico: corte curto na horizontal (da direita para a esquerda) e o revés de volta; sem a abertura do golpe
B1_W = pose('b1_wind', dict(STANCE, twist=-22, lean=6, head=-5, armR=60, downR=40, elbowR=70), SH_IN,
            espada((-0.38, -0.14, 1.16), (-0.78, 0.42, 0.3)))
B1_H = pose('b1_hit', dict(LUNGE, twist=18, lean=12, armR=70, downR=60, elbowR=24), SH_IN,
            espada((-0.02, -0.47, 1.08), (0.64, -0.76, -0.08)))
B1_F = pose('b1_follow', dict(LUNGE, twist=24, lean=12, armR=50, downR=60, elbowR=24), SH_IN,
            espada((0.24, -0.36, 1.02), (0.92, 0.22, -0.18)))
B2_W = pose('b2_wind', dict(STANCE, twist=20, lean=6, head=-5, armR=70, downR=50, elbowR=80), SH_IN,
            espada((0.2, -0.3, 1.18), (0.82, 0.36, 0.28)))
B2_H = pose('b2_hit', dict(LUNGE, twist=-14, lean=12, armR=70, downR=70, elbowR=20), SH_IN,
            espada((-0.06, -0.52, 1.1), (-0.38, -0.92, -0.06)))
B2_F = pose('b2_follow', dict(LUNGE, twist=-22, lean=11, armR=40, downR=75, elbowR=20), SH_IN,
            espada((-0.34, -0.32, 1.04), (-0.92, 0.24, -0.16)))
BASIC1 = [(0.0, GUARD), (0.2, B1_W), (0.42, B1_H), (0.58, B1_F), (1.0, GUARD)]
BASIC2 = [(0.0, GUARD), (0.2, B2_W), (0.42, B2_H), (0.58, B2_F), (1.0, GUARD)]


def basic1(body, t):
    return kpose(body, BASIC1, t)


def basic2(body, t):
    return kpose(body, BASIC2, t)


CLIPS = CLIPS + [('Basic1', basic1, 14, False), ('Basic2', basic2, 14, False)]
EVENTS = dict(EVENTS, Basic1={'hit_s': _s(14, 0.42)}, Basic2={'hit_s': _s(14, 0.42)})


# ---- animações do Laboratório (web/public/animacoes, Guerreiros): ataque básico e a suprema
# Ataque básico: dois cortes de espada da biblioteca, com o golpe no mesmo instante de antes (0,196 s).
# Suprema (redemoinho): o giro de corpo inteiro "Giro com duas lâminas", com a volta completa tocada duas vezes dentro
# da janela do giro do jogo (spin_s); os clipes feitos por código acima ficam como referência.
from lab_clips import trecho as _trecho
_LAB = 'guerreiros/uma-espada/'
_E = dict(guarda=idle, emenda=(0.05, 0.10))
basic1_lab = _trecho(_LAB + 'corte-mao-direita', 0.25, 1.00, 14, ancoras=[(0.53, 0.196)], **_E)
basic2_lab = _trecho(_LAB + 'combo-duplo', 0.90, 1.60, 14, ancoras=[(1.17, 0.196)], **_E)
_SP0, _SP1 = _s(SPIN_F, SPIN_T[0]), _s(SPIN_F, SPIN_T[1])
_SPM = (_SP0 + _SP1) / 2
spin_lab = _trecho('guerreiros/duas-espadas/giro-duas-laminas', 0.20, 2.30, SPIN_F,
                   ancoras=[(0.50, _SP0), (1.55, _SPM - 0.004), (0.50, _SPM), (1.55, _SP1)], guarda=idle, emenda=(0.06, 0.18))
_TROCA = {'Basic1': basic1_lab, 'Basic2': basic2_lab, 'Spin': spin_lab}
CLIPS = [(n, _TROCA.get(n, f), q, l) for n, f, q, l in CLIPS]
