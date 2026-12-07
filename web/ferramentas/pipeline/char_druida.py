"""Druida (estilo Synty, câmera de cima): vestido longo verde-azulado com barra de folhas, manto de pelo, cabelo prateado,
coroa de chifres com folhas e flores e cajado de galho com um cristal verde aceso.
Clipes: Idle, Walk, Run e Hit (os mesmos movimentos de quem segura cajado, como o Mago), Cast (espinho), Raizes (ergue
o cajado e bate no chão), Cura (ergue o cajado e a mão aberta), Ira (põe a mão no chão e levanta com o cajado no alto),
Die (larga o cajado). Osso extra 'Cajado' (filho da RightHand)."""
import math
import numpy as np
from builder import Builder, Section, X, Y, Z, norm, smoothstep, mixw
from characters import Rig, LIMB_ANG, TORSO_ANG, build_hand, rrect, leaf, flower
from wizard import strand, gomo, tube_along, icosphere
from toolkit import grip_hand, grip_point, Pose, interp, kpose, drop_item
import wanims
from wanims import WBASE, IDLE_P, AREA_KEYS, CAST_KEYS
from feminino import S_F, HSC_F, tronco, cabeca, calota, bracos, pernas, peso_cabelo, saia_pesos
from herois_pose import Poser

NAME = 'Druida'
PAL = {
    'skin': '#d29e7a', 'skin_line': '#a8704f', 'lips': '#a9584e', 'mouth': '#6a3630', 'brow': '#b9b2a6',
    'eye_white': '#f2eee6', 'eye_dark': '#1d1612',
    'hair': '#dfe2e3', 'hair_d': '#aab2b8', 'hair_l': '#f3f4f2',
    'robe': '#2f7d6c', 'robe_d': '#215a4e', 'robe_l': '#3f9a85',
    'leaf': '#86c94f', 'leaf_d': '#5c9a36',
    'fur': '#eadcc0', 'fur_d': '#c8b592',
    'leather': '#7a5232', 'leather_d': '#523520', 'sole': '#3a2a1c',
    'antler': '#8c6b49', 'antler_l': '#b59472',
    'wood': '#6e4a2c', 'wood_d': '#4b311c',
    'flower': '#f4cb4d', 'flower_p': '#ea7ca2', 'gem': '#8dffb0',
}
FLAT = {'eye_white', 'eye_dark', 'gem'}
GLOW = {'gem': ('M_Natureza', (0.55, 1.0, 0.7))}
S = dict(S_F)
HK = 1.0
G = grip_point(S, -1, HK)
EXTRA_BONES = []


def build():
    B, rig = Builder(), Rig(S)
    tsec = tronco(B, rig, lambda i, j: 'robe')
    # vestido longo: do quadril ao tornozelo, abrindo embaixo; barra de folhas recortadas
    ks = [(0.08, 0.236, 0.19, 0.2, 0, 0, 2.4), (0.3, 0.216, 0.166, 0.176, 0, 0, 2.4), (0.5, 0.2, 0.146, 0.158, 0, 0, 2.5),
          (0.7, 0.19, 0.128, 0.142, 0, 0, 2.5), (0.88, 0.176, 0.108, 0.124, 0, 0, 2.6), (1.02, 0.152, 0.09, 0.1, 0, 0, 2.6)]
    ksec = Section((0, 0, 0), Z, X, -Y, ks)
    wsk = saia_pesos(rig, S, 0.1)
    B.loft('skirt', ksec, [0.08, 0.13, 0.3, 0.5, 0.7, 0.88, 1.02], TORSO_ANG, lambda i, j: 'leaf_d' if i == 0 else 'robe', wsk)
    for k in range(24):
        a = k * 15.0
        p, _ = ksec.ring(0.085, [a], 0.004)
        c = p[0]
        rd = norm(np.array([c[0], c[1], 0]))
        tg = norm(np.cross(Z, rd))
        tip = c - Z * (0.07 + 0.02 * (k % 2)) + rd * 0.012
        pts = [c + tg * 0.034 + Z * 0.03, c - tg * 0.034 + Z * 0.03, c + tg * 0.03, c - tg * 0.03, tip]
        B.hull('skirt', [q + rd * 0.004 for q in pts] + [q - rd * 0.004 for q in pts], 'leaf' if k % 2 else 'leaf_d', wsk)
    # corpete de couro com laço
    B.loft('corset', tsec, [0.98, 1.07, 1.17, 1.22], TORSO_ANG, lambda i, j: 'leather_d' if i in (0, 2) else 'leather', rig.torso,
           ts=[0.016, 0.016, 0.016, 0.012])
    for z in (1.04, 1.1, 1.16):
        h = B.cast_radial(['corset'], z, 0)
        if h is not None:
            B.decal('corset', ['corset'], h, [(-0.016, -0.003), (0.016, 0.004), (0.016, 0.002), (-0.016, -0.005)], 'fur', offset=0.0012)
            B.decal('corset', ['corset'], h, [(-0.016, 0.004), (0.016, -0.003), (0.016, -0.005), (-0.016, 0.002)], 'fur', offset=0.0012)
    # manto de pelo nos ombros: dois anéis de gomos
    for z, t, n, r, sd in ((1.37, 0.03, 16, (0.056, 0.05, 0.046), 60), (1.415, 0.02, 12, (0.044, 0.04, 0.04), 80)):
        for k in range(n):
            a = k * 360.0 / n + (11 if z > 1.4 else 0)
            p, _ = tsec.ring(z, [a], t)
            c = p[0] + np.array([0, 0, 0.01 * math.sin(math.radians(a)) ** 2])
            gomo(B, 'fur', c, np.array(r) * (1 + 0.15 * ((k * 7) % 3 - 1) / 1.0), 'fur' if (k + int(z * 10)) % 3 else 'fur_d', rig.torso,
                 seed=sd + k, jitter=0.1)
    # broche de folha na frente
    h = B.cast(['fur'], np.array([0.0, -0.6, 1.36]), Y)
    if h is not None:
        B.decal('fur', ['fur'], h, leaf(0.07, 0.034, 90), 'leaf', offset=0.003, thick=0.004)
    # ---- braços: manga larga com punho de folhas, mão esquerda aberta, direita no cajado
    ss = [0.09, 0.15, 0.22, 0.30, 0.41, 0.47, 0.52, 0.52, 0.56, 0.635]
    ts = [0.012, 0.012, 0.013, 0.015, 0.02, 0.026, 0.032, 0.0, 0.0, 0.0]
    cols = ['robe', 'robe', 'robe', 'robe', 'robe', 'leaf', 'leaf_d', 'skin', 'skin']
    bracos(B, S, rig, ss, ts, cols)
    build_hand(B, S, rig, 1, 'skin', k=HK)
    grip_hand(B, rig, S, -1, 'skin', k=HK)
    gem = build_staff(B)
    # ---- pernas por baixo do vestido e sandálias de couro
    pernas(B, S, rig, [0.96, 0.86, 0.73, 0.60, 0.485, 0.38, 0.25, 0.14, 0.09], 0.0, ['robe_d'] * 6 + ['skin', 'skin'],
           'leather', 'sole', cano=0.09)
    # ---- cabeça: cabelo prateado longo, coroa de chifres com folhas e flores
    hsec, base, sc, hp = cabeca(B, rig, S, 'brow')
    calota(B, rig, hsec, 'hair', frente=0.222, lado=0.13, nuca=0.05, grossura=0.012)
    hw = rig.bone('Head')
    wc = peso_cabelo(rig, S)
    centro = hp(0, 0.0, 0.16)
    for k, phi in enumerate((96, 114, 132, 150, 166, 180, 194, 210, 228, 246, 264)):
        a = math.radians(phi)
        rd = np.array([math.sin(a), -math.cos(a), 0.0])
        h = B.cast_radial(['head'], centro[2], phi, (0, 0))
        raiz = h[0] - rd * 0.012 if h is not None else centro + rd * 0.09
        comp = 0.36 if 140 < phi < 220 else 0.3
        p1 = raiz + rd * 0.035 - Z * comp * 0.3
        p2 = raiz + rd * (0.05 + 0.012 * (k % 2)) + np.array([0, 0.03, 0]) - Z * comp * 0.66
        p3 = raiz + rd * (0.04 + 0.01 * (k % 3)) + np.array([0, 0.05, 0]) - Z * comp
        strand(B, 'hair', [raiz, p1, p2, p3], [0.07, 0.066, 0.056, 0], [0.03, 0.028, 0.024, 0], 'hair_d' if k % 3 == 1 else 'hair', wc, rd)
    for side in (1, -1):
        r0 = hp(side * 0.09, 0.025, 0.165)
        strand(B, 'hair', [r0, r0 + np.array([side * 0.03, -0.01, -0.12]), r0 + np.array([side * 0.045, -0.04, -0.23]),
                           r0 + np.array([side * 0.04, -0.06, -0.33])], [0.04, 0.04, 0.034, 0], [0.022, 0.022, 0.02, 0], 'hair_l', wc,
               np.array([side * 1.0, -0.2, 0.0]))
    for c, r, sd in (((0.0, 0.03, 0.245), (0.06, 0.06, 0.035), 91), ((0.05, -0.03, 0.232), (0.036, 0.04, 0.03), 92),
                     ((-0.05, -0.03, 0.232), (0.036, 0.04, 0.03), 93)):
        gomo(B, 'hair', hp(*c), np.array(r) * sc, 'hair_d' if sd == 91 else 'hair', hw, seed=sd)
    build_antlers(B, hp, hw, sc)
    EXTRA_BONES[:] = [('Cajado', tuple(G), tuple(G + np.array([0.0, -0.25, 0.0])), 'RightHand')]
    return B, dict(grip=G, sockets={'GemSocket': ('Cajado', tuple(gem))})


def build_antlers(B, hp, hw, sc):
    for side in (1, -1):
        beam = [hp(side * 0.05, 0.02, 0.245), hp(side * 0.085, 0.04, 0.31), hp(side * 0.125, 0.07, 0.37), hp(side * 0.15, 0.115, 0.43),
                hp(side * 0.14, 0.16, 0.49)]
        strand(B, 'antler', beam, [0.034, 0.03, 0.026, 0.02, 0], [0.03, 0.026, 0.022, 0.016, 0], 'antler', hw, np.array([0, -1.0, 0]))
        for pts, ws in (([hp(side * 0.088, 0.04, 0.318), hp(side * 0.095, 0.0, 0.38), hp(side * 0.085, -0.03, 0.43)], [0.022, 0.016, 0]),
                        ([hp(side * 0.126, 0.07, 0.372), hp(side * 0.185, 0.07, 0.41), hp(side * 0.22, 0.09, 0.445)], [0.02, 0.014, 0]),
                        ([hp(side * 0.148, 0.112, 0.43), hp(side * 0.19, 0.13, 0.48), hp(side * 0.2, 0.15, 0.52)], [0.016, 0.012, 0])):
            strand(B, 'antler', pts, ws, [w * 0.85 for w in ws], 'antler_l', hw, np.array([0, -1.0, 0]))
        # folhas e flores na base de cada chifre
        for k, (dx, dy, dz, rot) in enumerate(((0.0, -0.04, 0.255, 20), (0.03, 0.0, 0.27, 70), (0.0, 0.05, 0.255, 140), (-0.02, -0.02, 0.27, -30))):
            c = hp(side * (0.06 + dx), dy, dz)
            out = norm(np.array([side * 0.6, dy * 6, 0.8]))
            t1 = norm(np.cross(out, Z if abs(out[2]) < 0.95 else Y))
            t2 = np.cross(out, t1)
            L = 0.07
            a = math.radians(rot)
            d = t1 * math.cos(a) + t2 * math.sin(a)
            n = np.cross(d, out)
            pts = [c, c + d * L * 0.4 + n * 0.02, c + d * L * 0.4 - n * 0.02, c + d * L]
            B.hull('leaves', [p + out * 0.003 for p in pts] + [p - out * 0.003 for p in pts], 'leaf' if k % 2 else 'leaf_d', hw)
        for k, (dx, dy) in enumerate(((0.01, -0.06), (0.045, -0.035))):
            c = hp(side * (0.06 + dx), dy, 0.262)
            gomo(B, 'flower', c, (0.014, 0.014, 0.01), 'flower' if (k + (side > 0)) % 2 else 'flower_p', hw, seed=120 + k, jitter=0.05)


def build_staff(B):
    """Cajado de galho torto ao longo de Y pelo punho direito (topo para -Y): três galhos se enroscam no cristal."""
    w = lambda p: {'Cajado': 1.0}
    ys = [1.1, 0.85, 0.58, 0.3, 0.08, -0.15, -0.36, -0.55, -0.64]
    rr = [0.016, 0.018, 0.02, 0.021, 0.021, 0.022, 0.023, 0.025, 0.028]
    wob = [(0.0, 0.0), (0.008, -0.004), (-0.006, 0.006), (0.007, 0.003), (0.0, 0.0), (-0.006, -0.004), (0.008, 0.005), (-0.004, 0.006), (0.0, 0.0)]
    pts = [G + np.array([wx, y, wz]) for y, (wx, wz) in zip(ys, wob)]
    tube_along(B, 'staff', pts, [2 * r for r in rr], [2 * r for r in rr], 'wood', w, X, n=6, p=2.0)
    tube_along(B, 'staff', [G + np.array([0, -0.08, 0]), G + np.array([0, 0.1, 0])], [0.05, 0.05], [0.05, 0.05], 'leather', w, X, n=6, p=2.0)
    for y0 in (0.42, 0.72):
        gomo(B, 'staff', G + np.array([0.01, y0, 0.0]), (0.03, 0.026, 0.03), 'wood_d', w, seed=int(y0 * 100), jitter=0.12)
    topo = G + np.array([0, -0.64, 0])
    gem_c = G + np.array([0, -0.8, 0])
    for k, th in enumerate((30, 150, 270)):
        a = math.radians(th)
        rd = np.array([math.cos(a), 0.0, math.sin(a)])
        rt = np.array([math.cos(a + 1.2), 0.0, math.sin(a + 1.2)])
        p0 = topo + rd * 0.014
        p1 = topo + rd * 0.06 + np.array([0, -0.06, 0])
        p2 = gem_c + rt * 0.062 + np.array([0, -0.01, 0])
        p3 = gem_c + rt * 0.026 + np.array([0, -0.1, 0])
        strand(B, 'staff', [p0, p1, p2, p3], [0.03, 0.026, 0.02, 0], [0.022, 0.02, 0.016, 0], 'wood_d', w, rd)
    cristal = [gem_c + np.array([0, -0.085, 0]), gem_c + np.array([0, 0.06, 0])]
    for k in range(6):
        a = math.radians(k * 60)
        cristal.append(gem_c + np.array([0.038 * math.cos(a), -0.01, 0.038 * math.sin(a)]))
    B.hull('gem', cristal, 'gem', w)
    for k, (yy, th) in enumerate(((-0.6, 40), (-0.66, 200), (-0.3, 300), (0.5, 120))):
        a = math.radians(th)
        rd = np.array([math.cos(a), 0.0, math.sin(a)])
        c = G + np.array([0, yy, 0]) + rd * 0.022
        d = norm(rd + np.array([0, -0.6, 0]))
        n = norm(np.cross(d, rd))
        pts = [c, c + d * 0.03 + n * 0.018, c + d * 0.03 - n * 0.018, c + d * 0.07]
        B.hull('staff', [p + rd * 0.003 for p in pts] + [p - rd * 0.003 for p in pts], 'leaf' if k % 2 else 'leaf_d', w)
    return gem_c


# ================================================================== animação (base de quem segura cajado: wanims)
class Body(Pose):
    def __init__(self):
        super().__init__(S)


def BODY():
    return Body()


P = Poser(S, 'druida')
PALMA = np.array([S['wrist_x'] + 0.06, 0.0, S['arm_z'] - 0.02])
_RAISE = {k: v for k, v in AREA_KEYS[1][1].items() if k != 'hz_add'}       # cajado lá em cima (início das raízes)


def palma(p, n=None, dedos=None):
    c = [('p', 'LeftHand', PALMA, p, 100.0)]
    if n is not None:
        c.append(('d', 'LeftHand', -Z, n, 1.0))
    if dedos is not None:
        c.append(('d', 'LeftHand', X, dedos, 0.5))
    return c


# cura: junta as mãos no peito e abre para o alto, olhando para cima
JUNTA = P('cura_junta', dict(IDLE_P, armR=30, downR=80, elbowR=110, devR=20, lean=8, head=10, hipL=8, hipR=8, kneeL=14, kneeR=14,
                             armL=60, downL=80, elbowL=100),
          L=palma((0.05, -0.22, 1.25), (0.0, 1.0, 0.0), (-0.5, 0.0, 0.86)))
ABRE = P('cura_abre', dict(_RAISE, lean=-8, head=-18, neck=-6, ankleL=-10, ankleR=-10, armL=120, downL=40, elbowL=20),
         L=palma((0.38, -0.3, 1.62), (0.0, 0.0, 1.0), (0.7, -0.7, 0.0)))
CURA = [(0.0, IDLE_P), (0.24, JUNTA), (0.46, ABRE), (0.74, dict(ABRE, head=-20, lean=-9)), (1.0, IDLE_P)]
T_CURA = 0.48


def cura(body, t):
    return kpose(body, CURA, t)


# ira da floresta: agacha e põe a mão no chão, levanta com o cajado no alto e os espinhos rompem em volta
AGACHA = dict(hipL=72, hipR=60, kneeL=120, kneeR=118, ankleL=36, ankleR=34, abdL=12, abdR=12, lean=36, head=-22, neck=-6,
              armR=40, downR=80, elbowR=70, devR=30)
CHAO = P('ira_chao', dict(AGACHA, armL=70, downL=70, elbowL=20), L=palma((0.22, -0.42, 0.44), (0.0, 0.0, -1.0), (0.2, -1.0, 0.0)),
         R=[('p', 'RightHand', G, (-0.3, -0.18, 0.74), 100.0), ('d', 'RightHand', Y, (-0.25, 0.85, -0.45), 1.0)])
ERGUE = P('ira_ergue', dict(_RAISE, lean=-12, head=-22, neck=-8, ankleL=-16, ankleR=-16, armL=150, downL=30, elbowL=10),
          L=palma((0.38, -0.15, 1.86), (0.0, -0.9, 0.44), (0.3, 0.4, 0.86)))
IRA = [(0.0, IDLE_P), (0.2, dict(CHAO, lean=26)), (0.34, CHAO), (0.46, CHAO), (0.6, ERGUE), (0.82, dict(ERGUE, head=-26)), (1.0, IDLE_P)]
T_IRA = 0.6


def ira(body, t):
    return kpose(body, IRA, t, ground='skin')


DIE_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.18, dict(IDLE_P, lean=-12, head=-14, armL=-22, downL=52, elbowL=30, armR=-10, elbowR=96, kneeL=12, kneeR=14)),
    (0.45, dict(hipL=42, hipR=46, kneeL=84, kneeR=90, ankleL=24, ankleR=26, lean=22, head=8, armL=12, downL=74,
                elbowL=30, armR=10, downR=78, elbowR=60, abdL=6, abdR=6)),
    (0.74, dict(pitch=-58, hy=0.22, hipL=18, hipR=24, kneeL=46, kneeR=52, lean=-6, head=6,
                armL=40, downL=40, elbowL=20, armR=36, downR=34, elbowR=34, abdL=6, abdR=6)),
    (1.00, dict(pitch=-86, hy=0.36, hipL=6, hipR=10, kneeL=18, kneeR=24, lean=0, head=10,
                armL=24, downL=18, elbowL=18, armR=26, downR=16, elbowR=20, abdL=8, abdR=8)),
]


def die(body, t):
    return drop_item(body, lambda u: kpose(body, DIE_KEYS, u, ground='skin'), t, 'Cajado', 0.2, 0.55,
                     (0, -1, 0), (0, 0, 1), spin=0.0, push=0.3)


CLIPS = [('Idle', wanims.idle, 72, True), ('Walk', wanims.walk, 28, True), ('Run', wanims.run, 16, True),
         ('Cast', wanims.cast, 24, False), ('Raizes', wanims.cast_area, 30, False), ('Cura', cura, 36, False),
         ('Ira', ira, 54, False), ('Hit', wanims.hit, 14, False), ('Die', die, 40, False)]
_s = lambda frames, u: round(u * frames / 30.0, 3)
EVENTS = {'Cast': {'release_s': wanims.EVENTS['Cast']['release_s']}, 'Raizes': {'impact_s': wanims.EVENTS['CastArea']['impact_s']},
          'Cura': {'heal_s': _s(36, T_CURA)}, 'Ira': {'touch_s': _s(54, 0.34), 'burst_s': _s(54, T_IRA)}}


# ---- ataque básico: arremessa um espinho com a mão livre (a esquerda); o cajado fica na direita
BASIC_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.26, dict(IDLE_P, twist=-16, lean=-4, head=-6, headYaw=-6, armL=150, downL=78, elbowL=112, twistL=10, hipL=6, kneeL=8)),
    (0.42, dict(IDLE_P, twist=14, lean=9, head=-6, armL=82, downL=84, elbowL=8, twistL=-6,
                hipR=14, kneeR=14, ankleR=4, hipL=-4, kneeL=6, abdL=4, abdR=4)),
    (0.62, dict(IDLE_P, twist=10, lean=6, head=-5, armL=62, downL=84, elbowL=18, hipR=10, kneeR=10, abdL=4, abdR=4)),
    (1.00, dict(IDLE_P)),
]


def basic(body, t):
    return wanims.keyed(BASIC_KEYS, t, body)


CLIPS = CLIPS + [('Basic', basic, 16, False)]
EVENTS = dict(EVENTS, Basic={'release_s': _s(16, 0.42)})
