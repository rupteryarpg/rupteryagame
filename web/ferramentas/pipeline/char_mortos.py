"""Mortos das Catacumbas (estilo Synty, visto de cima): Zumbi (nível 20), Carnical (carniçal, nível 30) e Necromante
(nível 40 a 50). Referência: os zumbis do POLYGON Zombies (pele cinza-esverdeada, roupa rasgada, sangue nas mãos), o
Ghoul do POLYGON Horror Mansion (pálido, esquelético, olhos pretos, boca escancarada, dedos escuros) e o Necromancer do
POLYGON Dark Fortress (armadura escura com espinhos, pele pálida, capa verde-menta que brilha).
Todos sobem do chão no clipe Rise (o chão do mapa esconde o que está embaixo, como na Emboscada do ninja)."""
import math
from types import SimpleNamespace
import numpy as np
from builder import Builder, Section, X, Y, Z, norm, mixw, smoothstep
from characters import Rig, LIMB_ANG, TORSO_ANG, shoe_key, build_shoe, build_leg, build_arm, build_hand, bar, rrect
from wizard import strand, gomo, tube_along, icosphere
from toolkit import build_head, shell, Pose, interp, kpose, solve, drop_item, grip_hand, grip_point
from char_goblin import bare_foot, flap, flap_weights, hunch
from anims import WALK, RUN
from wanims import WBASE
import wizard
import wanims

# ================================================================== Zumbi
S_Z = dict(hip_z=0.93, leg_x=0.097, knee_z=0.505, ankle_x=0.10, ankle_z=0.098, ball_y=-0.10, toe_y=-0.18,
           spine_z=1.04, spine1_z=1.16, spine2_z=1.29, neck_z=1.465, head_z=1.548, head_top=1.85,
           arm_x=0.176, arm_z=1.425, elbow_x=0.445, wrist_x=0.685, hand_end=0.85)
PAL_Z = {
    'skin': '#93a27c', 'skin_d': '#768663', 'skin_hi': '#a9b790', 'blood': '#5e1717', 'blood_l': '#7f2121', 'mouth': '#251212',
    'teeth': '#d6cfb3', 'eye_white': '#dfe3b8', 'eye_dark': '#1d1d14', 'socket': '#2f3324', 'hair': '#3b3229', 'nail': '#c9c09a',
    'tunic': '#5d6e80', 'tunic_d': '#455567', 'pants': '#6e5842', 'pants_d': '#513f2f', 'rope': '#8b7753', 'bone': '#e2d8ba',
    'rot': '#4e3a30',
}
FLAT_Z = {'eye_white', 'eye_dark', 'mouth', 'socket'}
HEAD_Z = [(0.000, 0.047, 0.046, 0.050, 0.010, 0.000, 2.0), (0.050, 0.066, 0.083, 0.062, 0.000, -0.025, 2.4),
          (0.085, 0.080, 0.096, 0.087, 0.000, -0.010, 2.6), (0.125, 0.087, 0.098, 0.099, 0.000, 0.000, 2.8),
          (0.160, 0.090, 0.097, 0.104, 0.000, 0.000, 2.8), (0.192, 0.089, 0.098, 0.106, 0.000, 0.000, 2.7),
          (0.222, 0.084, 0.088, 0.100, 0.003, 0.000, 2.5), (0.245, 0.071, 0.072, 0.088, 0.005, 0.000, 2.3),
          (0.262, 0.045, 0.043, 0.058, 0.007, 0.000, 2.2), (0.270, 0.012, 0.010, 0.016, 0.008, 0.000, 2.0)]


def build_zumbi():
    S = S_Z
    B, rig = Builder(), Rig(S)
    T = [(0.835, 0.076, 0.060, 0.064, 0, 0, 2.4), (0.880, 0.156, 0.090, 0.098, 0, 0, 2.6), (0.950, 0.170, 0.098, 0.110, 0, 0, 2.6),
         (1.030, 0.160, 0.094, 0.100, 0, 0, 2.6), (1.110, 0.150, 0.090, 0.093, 0, 0, 2.6), (1.210, 0.164, 0.100, 0.097, 0, 0, 2.6),
         (1.310, 0.184, 0.110, 0.104, 0, 0, 2.6), (1.390, 0.196, 0.106, 0.106, 0, -0.004, 2.6), (1.455, 0.168, 0.082, 0.088, 0, -0.010, 2.6),
         (1.490, 0.074, 0.060, 0.062, 0, -0.010, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, lambda i, j: 'pants' if i <= 2 else 'skin', rig.torso, cap0='pants', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.05, 0.058, 0.055, 0.058, 0, -0.008, 2.2), (S['head_z'] + 0.02, 0.054, 0.05, 0.053, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.05, S['neck_z'] + 0.03, S['head_z'] + 0.02], [22.5 + 45 * i for i in range(8)], 'skin', rig.torso)
    # peito aberto: costelas aparecendo numa mancha escura
    h = B.cast(['torso'], np.array([0.03, -0.6, 1.2]), Y)
    if h is not None:
        B.decal('torso', ['torso'], h, [(0.09 * math.cos(a), 0.1 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9, endpoint=False)], 'rot', offset=0.0012)
        for k, z in enumerate((0.05, 0.0, -0.05)):
            B.decal('torso', ['torso'], h, [(-0.065, z - 0.008), (0.065, z + 0.004), (0.065, z + 0.016), (-0.065, z + 0.004)], 'bone', offset=0.0022, fan=False)
    # túnica de camponês rasgada (aberta no peito, barra em tiras)
    zs = [0.86, 0.93, 1.0, 1.08, 1.18, 1.29, 1.38, 1.45, 1.486]
    shell(B, 'tunic', tsec, zs, [0.028, 0.024, 0.018, 0.016, 0.016, 0.015, 0.014, 0.013, 0.011], [20, 20, 22, 26, 34, 40, 36, 30, 26],
          'tunic', rig.torso, edge='tunic_d', hem='tunic_d', jag=0.06)
    for z, phi in ((1.02, 140), (1.2, -120), (0.95, -40)):
        hh = B.cast_radial(['tunic'], z, phi)
        if hh is not None:
            B.decal('tunic', ['tunic'], hh, rrect(0.05, 0.045, 0.4), 'tunic_d', offset=0.0012)
    hh = B.cast_radial(['tunic'], 1.1, 30)
    if hh is not None:
        B.decal('tunic', ['tunic'], hh, [(0.04 * math.cos(a), 0.06 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 7, endpoint=False)], 'blood', offset=0.0014)
    B.loft('belt', tsec, [0.955, 0.985], TORSO_ANG, 'rope', rig.torso, ts=0.03)
    # braços: manga rasgada no cotovelo (direito) e no antebraço (esquerdo); mãos e punhos sujos de sangue
    Ak = [(0.100, 0.060, 0.058, 0.058, -0.005, 0, 2.4), (0.172, 0.066, 0.062, 0.062, 0.0, 0, 2.4), (0.250, 0.058, 0.056, 0.056, 0, 0, 2.4),
          (0.330, 0.052, 0.052, 0.052, 0, 0, 2.4), (0.445, 0.044, 0.046, 0.048, 0, 0, 2.4), (0.505, 0.045, 0.047, 0.046, 0, 0, 2.4),
          (0.605, 0.037, 0.040, 0.039, 0, 0, 2.4), (0.690, 0.030, 0.035, 0.034, 0, 0, 2.4)]
    for side in (1, -1):
        if side == 1:
            ss = [0.10, 0.17, 0.26, 0.34, 0.42, 0.52, 0.52, 0.6, 0.69]
            ts = [0.014, 0.015, 0.014, 0.016, 0.022, 0.024, 0.0, 0.0, 0.0]
            cols = ['tunic', 'tunic', 'tunic', 'tunic', 'tunic_d', 'skin', 'skin', 'blood']
        else:
            ss = [0.10, 0.17, 0.26, 0.36, 0.36, 0.45, 0.55, 0.62, 0.69]
            ts = [0.014, 0.015, 0.014, 0.018, 0.0, 0.0, 0.0, 0.0, 0.0]
            cols = ['tunic', 'tunic', 'tunic', 'tunic_d', 'skin', 'skin', 'skin_d', 'blood']
        build_arm(B, S, rig, side, Ak, ss, ts, cols, 'skin')
        build_hand(B, S, rig, side, 'skin_d', k=1.22)
    # pernas: calça rasgada (a esquerda acaba no joelho), pés descalços
    LK = [(1.000, 0.088, 0.088, 0.090, 0.000, 0.000, 2.4), (0.900, 0.098, 0.096, 0.100, 0.002, 0.000, 2.4),
          (0.760, 0.092, 0.090, 0.092, 0.004, 0.002, 2.4), (0.620, 0.082, 0.080, 0.080, 0.005, 0.004, 2.4),
          (0.500, 0.076, 0.074, 0.074, 0.006, 0.006, 2.4), (0.400, 0.066, 0.064, 0.066, 0.006, 0.004, 2.4),
          (0.260, 0.054, 0.054, 0.056, 0.006, 0.002, 2.4), (0.120, 0.048, 0.048, 0.048, 0.006, 0.000, 2.4)]
    for side in (1, -1):
        if side == 1:
            lz = [1.0, 0.9, 0.76, 0.62, 0.5, 0.5, 0.4, 0.26, 0.12]
            lt = [0.012, 0.012, 0.012, 0.012, 0.012, 0.0, 0.0, 0.0, 0.0]
            lc = ['pants', 'pants', 'pants', 'pants_d', 'skin', 'skin', 'skin_d', 'skin']
        else:
            lz = [1.0, 0.9, 0.76, 0.62, 0.5, 0.4, 0.3, 0.3, 0.12]
            lt = [0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.0, 0.0]
            lc = ['pants', 'pants', 'pants', 'pants', 'pants', 'pants_d', 'skin', 'skin']
        build_leg(B, S, rig, side, LK, lz, lt, lc)
        bare_foot(B, S, rig, side, k=1.3)
    # cabeça: olheira funda, olhos leitosos, boca entreaberta com dentes, um corte e uns fios de cabelo
    HSC = 1.1
    hsec, base, hp = build_head(B, rig, S, HEAD_Z, HSC, dict(
        skin='skin', nose=[(0, -0.099, 0.18), (0.009, -0.099, 0.16), (-0.009, -0.099, 0.16), (0, -0.128, 0.12),
                           (0.024, -0.097, 0.108), (-0.024, -0.097, 0.108), (0, -0.11, 0.104)],
        eye_k=1.25, eye_h=0.95, lid='socket', sclera='eye_white', pupil=0.0035))
    hw = rig.bone('Head')
    for side in (1, -1):
        hs = B.cast(['head'], hp(side * 0.037, -0.3, 0.15), Y)
        if hs is not None:
            B.decal('face', ['head'], hs, [(side * a * HSC, b * HSC) for a, b in poly_circle_xy(0.026, 7, 1.0, 0.8)], 'socket', offset=0.0012)
    hm = B.cast(['head'], hp(0, -0.3, 0.075), Y)
    if hm is not None:
        mouth = [(-0.032, 0.006), (-0.016, -0.014), (0.016, -0.016), (0.034, 0.004), (0.016, 0.012), (-0.016, 0.01)]
        B.decal('face', ['head'], hm, [(a * HSC, b * HSC) for a, b in mouth], 'mouth', offset=0.0016)
        for x in (-0.018, -0.006, 0.006, 0.018):
            B.decal('face', ['head'], hm, [((x - 0.005) * HSC, 0.009 * HSC), ((x + 0.005) * HSC, 0.009 * HSC), (x * HSC, -0.001 * HSC)], 'teeth', offset=0.0026)
        B.decal('face', ['head'], (hm[0] + np.array([0.0, 0.0, -0.03]), hm[1], hm[2]),
                [(0.028 * math.cos(a), 0.012 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 7, endpoint=False)], 'blood', offset=0.0012)
    hg = B.cast(['head'], hp(0.05, -0.02, 0.6), -Z)
    if hg is not None:
        B.decal('head', ['head'], hg, [(-0.05, -0.006), (0.04, 0.01), (0.045, 0.02), (-0.05, 0.004)], 'blood', offset=0.0012, fan=False)
    # cabelo ralo: umas falhas escuras coladas no couro e dois tufos caídos para trás
    for k, (x, y, r) in enumerate(((0.03, 0.03, 0.05), (-0.045, 0.06, 0.04), (0.04, 0.09, 0.035))):
        hh = B.cast(['head'], hp(x, y, 0.6), -Z)
        if hh is not None:
            B.decal('head', ['head'], hh, [(a * HSC, b * HSC) for a, b in poly_circle_xy(r, 7, 1.0, 0.8)], 'hair', offset=0.0012)
    for k, (x, y, z, dx, dy, dz) in enumerate([(-0.05, 0.08, 0.235, -0.5, 0.8, -0.3), (0.05, 0.085, 0.23, 0.5, 0.8, -0.4)]):
        p0 = hp(x, y, z)
        d = norm(np.array([dx, dy, dz]))
        strand(B, 'hair', [p0 - d * 0.01, p0 + d * 0.04 * HSC, p0 + d * 0.07 * HSC], [0.03 * HSC, 0.022 * HSC, 0], [0.01, 0.008, 0], 'hair', hw,
               np.array([0, 0.0, 1.0]))
    return B, dict(sockets={}), []


def poly_circle_xy(r, n, sx=1.0, sy=1.0):
    return [(r * sx * math.cos(2 * math.pi * k / n), r * sy * math.sin(2 * math.pi * k / n)) for k in range(n)]


VZ = dict(hip=8, knee=14, ankle=6, abd=6, lean=17, armL=72, downL=86, elbowL=18, armR=62, downR=84, elbowR=26, shrug=8)


def clips_zumbi():
    base = hunch(VZ)
    base.update(head=-4, neck=6, headYaw=8)

    def idle(body, t):
        c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
        p = dict(base)
        p.update(lean=base['lean'] + 2.5 * s, roll=4 * c, side=-3 * c, headYaw=base['headYaw'] + 14 * math.sin(2 * math.pi * t + 0.4),
                 head=base['head'] + 6 * math.sin(4 * math.pi * t), armL=base['armL'] - 10 + 6 * c, armR=base['armR'] - 12 - 5 * c,
                 elbowL=base['elbowL'] + 6 * s, kneeL=base['kneeL'] + 3 * max(0, c), kneeR=base['kneeR'] + 3 * max(0, -c))
        return kpose(body, [(0, p), (1, p)], 0.0)

    def walk(body, t):
        # arrastado: a perna direita dá o passo, a esquerda vem arrastando; o corpo balança de um lado para o outro
        c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
        p = dict(base)
        for sd, ph, k in (('L', 0.0, 0.62), ('R', 0.5, 1.1)):
            tt = t + ph
            p['hip' + sd] = WALK['hip'](tt) * 0.8 * k + base['hipL'] * 0.8
            p['knee' + sd] = WALK['knee'](tt) * (0.6 if sd == 'L' else 1.0) + base['kneeL'] * 0.8
            p['ankle' + sd] = WALK['ankle'](tt) * 0.7 + base['ankleL'] * 0.5
            p['toe' + sd] = WALK['toe'](tt)
        p.update(lean=base['lean'] + 3, roll=-7 * s, side=5 * s, yaw=-6 * c, twist=8 * c, headYaw=-8 * c + 6, head=base['head'] - 4 * abs(s),
                 armL=base['armL'] + 6 * c, armR=base['armR'] - 6 * c, elbowL=base['elbowL'] + 5 * s, elbowR=base['elbowR'] - 5 * s)
        p['hz'] = body.plant(p)
        return body.pose(p)

    WIND = dict(base, armL=150, downL=84, elbowL=46, armR=146, downR=82, elbowR=52, lean=4, head=-14, hipL=6, kneeL=10, hipR=14, kneeR=22,
                shrugL=-10, shrugR=-10)
    SLAM = dict(base, armL=48, downL=88, elbowL=14, armR=40, downR=86, elbowR=18, lean=40, head=-24, hipL=30, kneeL=42, hipR=8, kneeR=20,
                ankleL=14, shrugL=8, shrugR=8)
    ATT = [(0.0, base), (0.36, WIND), (0.5, SLAM), (0.64, dict(SLAM, lean=36)), (1.0, base)]
    HIT = [(0.0, base), (0.25, dict(base, lean=base['lean'] - 22, head=base['head'] + 14, twist=12, armL=base['armL'] - 30, armR=base['armR'] - 24,
                                    kneeL=base['kneeL'] + 8, kneeR=base['kneeR'] + 8)), (1.0, base)]
    DIE = [(0.0, base),
           (0.16, dict(base, lean=base['lean'] - 20, head=base['head'] + 16, twist=-14, armL=20, downL=60, armR=30, downR=62, elbowR=30)),
           (0.42, dict(base, hipL=62, hipR=66, kneeL=110, kneeR=116, ankleL=30, ankleR=32, lean=34, head=-8, armL=24, downL=72, armR=28,
                       downR=72, elbowR=40, elbowL=40)),
           (0.72, dict(base, pitch=58, hy=-0.18, hipL=36, hipR=40, kneeL=70, kneeR=74, lean=20, head=-28, armL=72, downL=40, elbowL=60,
                       armR=66, downR=40, elbowR=60)),
           (1.0, dict(base, pitch=86, hy=-0.34, hipL=8, hipR=12, kneeL=24, kneeR=30, ankleL=-20, ankleR=-20, lean=4, head=-38, headYaw=36,
                      armL=42, downL=20, elbowL=30, armR=30, downR=16, elbowR=24, abdL=10, abdR=12))]
    # sobe do buraco do chão: só as mãos, depois a cabeça e o peito, apoia no chão e se levanta já um passo à frente
    OUT = 0.65
    RISE = [(0.0, dict(base, armL=172, downL=88, elbowL=10, armR=168, downR=86, elbowR=14, lean=-6, head=-30, lift=-2.05)),
            (0.22, dict(base, armL=168, downL=86, elbowL=24, armR=160, downR=86, elbowR=30, lean=-4, head=-26, lift=-1.55)),
            (0.42, dict(base, armL=92, downL=86, elbowL=30, armR=86, downR=84, elbowR=34, lean=30, head=-30, hy=-0.15, lift=-0.95)),
            (0.6, dict(base, armL=80, downL=88, elbowL=40, armR=74, downR=86, elbowR=44, lean=48, head=-40, hipL=70, kneeL=100, hipR=40, kneeR=60,
                       hy=-0.35, lift=-0.42)),
            (0.8, dict(base, hipL=40, kneeL=70, hipR=10, kneeR=24, lean=34, head=-20, hy=-0.55, lift=-0.08)),
            (1.0, dict(base, hy=-OUT))]

    def rise(body, t):
        return kpose(body, RISE, t)
    clips = [('Rise', rise, 66, False), ('Idle', idle, 72, True), ('Walk', walk, 34, True), ('Attack', lambda b, t: kpose(b, ATT, t), 30, False),
             ('Hit', lambda b, t: kpose(b, HIT, t), 14, False), ('Die', lambda b, t: kpose(b, DIE, t, ground='skin'), 40, False)]
    ev = {'Rise': {'rise_out_m': OUT}, 'Attack': {'hit_s': round(0.5 * 30 / 30, 3), 'range_m': 1.45}}
    return clips, ev


# ================================================================== Carniçal
S_C = dict(hip_z=0.98, leg_x=0.085, knee_z=0.54, ankle_x=0.09, ankle_z=0.088, ball_y=-0.1, toe_y=-0.2,
           spine_z=1.08, spine1_z=1.2, spine2_z=1.33, neck_z=1.5, head_z=1.58, head_top=1.9,
           arm_x=0.158, arm_z=1.46, elbow_x=0.48, wrist_x=0.77, hand_end=0.96)
PAL_C = {
    'skin': '#c8ccc1', 'skin_d': '#a0a69a', 'skin_hi': '#dde0d6', 'claw': '#3b393e', 'claw_l': '#57545b', 'nail': '#2f2d31',
    'mouth': '#4c1416', 'teeth': '#efe8d2', 'socket': '#0d0b0f', 'eye_glow': '#f6f2c8', 'eye_white': '#0d0b0f', 'eye_dark': '#f6f2c8',
    'rag': '#6a5c4b', 'rag_d': '#4d4236', 'rib': '#8f958a', 'blood': '#5b1616',
}
FLAT_C = {'socket', 'eye_glow', 'mouth', 'eye_white', 'eye_dark'}
HEAD_C = [(0.000, 0.040, 0.040, 0.044, 0.010, 0.000, 2.0), (0.045, 0.056, 0.072, 0.056, 0.000, -0.028, 2.4),
          (0.080, 0.066, 0.086, 0.074, 0.000, -0.012, 2.6), (0.120, 0.076, 0.090, 0.090, 0.000, 0.000, 2.8),
          (0.165, 0.084, 0.092, 0.104, 0.000, 0.000, 2.8), (0.210, 0.088, 0.090, 0.114, 0.004, 0.000, 2.7),
          (0.255, 0.084, 0.082, 0.114, 0.010, 0.000, 2.5), (0.292, 0.068, 0.062, 0.098, 0.016, 0.000, 2.3),
          (0.316, 0.040, 0.034, 0.064, 0.020, 0.000, 2.2), (0.326, 0.010, 0.008, 0.016, 0.022, 0.000, 2.0)]


def build_carnical():
    S = S_C
    B, rig = Builder(), Rig(S)
    T = [(0.89, 0.066, 0.052, 0.056, 0, 0, 2.4), (0.94, 0.13, 0.074, 0.082, 0, 0, 2.6), (1.0, 0.134, 0.076, 0.088, 0, 0, 2.6),
         (1.07, 0.112, 0.07, 0.078, 0, 0, 2.6), (1.15, 0.118, 0.078, 0.08, 0, 0.006, 2.6), (1.24, 0.14, 0.098, 0.088, 0, 0.012, 2.6),
         (1.33, 0.158, 0.104, 0.094, 0, 0.012, 2.6), (1.41, 0.164, 0.094, 0.098, 0, 0.004, 2.6), (1.47, 0.13, 0.07, 0.08, 0, -0.006, 2.6),
         (1.51, 0.056, 0.048, 0.05, 0, -0.008, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, 'skin', rig.torso, cap0='skin', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.04, 0.046, 0.044, 0.046, 0, -0.006, 2.2), (S['head_z'] + 0.02, 0.042, 0.04, 0.042, 0, -0.01, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.04, S['neck_z'] + 0.03, S['head_z'] + 0.02], [22.5 + 45 * i for i in range(8)], 'skin', rig.torso)
    # costelas dos dois lados e a barriga funda
    for side in (1, -1):
        for k, z in enumerate((1.32, 1.27, 1.22, 1.17)):
            h = B.cast_radial(['torso'], z, side * 38)
            if h is not None:
                B.decal('torso', ['torso'], h, [(-0.05, -0.004), (0.05, 0.004 - 0.012 * side), (0.05, 0.012 - 0.012 * side), (-0.05, 0.006)],
                        'skin_d', offset=0.0012, fan=False)
    h = B.cast(['torso'], np.array([0.0, -0.6, 1.08]), Y)
    if h is not None:
        B.decal('torso', ['torso'], h, [(0.05 * math.cos(a), 0.035 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 7, endpoint=False)], 'skin_d', offset=0.0012)
    # espinha saltada nas costas
    for k, z in enumerate(np.linspace(1.0, 1.44, 7)):
        hb = B.cast(['torso'], np.array([0.0, 0.6, z]), -Y)
        if hb is not None:
            gomo(B, 'spine', hb[0] + hb[1] * 0.008, (0.018, 0.014, 0.016), 'skin_d', rig.torso, seed=k)
    # tanga de pano velho
    flap(B, 'loin', (0, -0.075, 0.92), (0, -0.07, 0.72), 0.07, 0.05, 0.012, 'rag', flap_weights(S), jag=0.03)
    flap(B, 'loin', (0, 0.07, 0.92), (0, 0.066, 0.74), 0.075, 0.055, 0.012, 'rag_d', flap_weights(S), jag=0.025)
    B.loft('belt', tsec, [0.905, 0.93], TORSO_ANG, 'rag_d', rig.torso, ts=0.012)
    # braços compridos e magros, cotovelo ossudo, mãos grandes de dedos escuros
    Ak = [(0.08, 0.05, 0.048, 0.048, -0.004, 0, 2.4), (0.16, 0.048, 0.044, 0.044, 0.0, 0, 2.4), (0.27, 0.04, 0.04, 0.04, 0, 0, 2.4),
          (0.4, 0.034, 0.034, 0.034, 0, 0, 2.4), (0.48, 0.038, 0.04, 0.04, 0, 0, 2.4), (0.56, 0.032, 0.033, 0.033, 0, 0, 2.4),
          (0.68, 0.026, 0.028, 0.028, 0, 0, 2.4), (0.77, 0.024, 0.026, 0.026, 0, 0, 2.4)]
    for side in (1, -1):
        build_arm(B, S, rig, side, Ak, [0.08, 0.16, 0.27, 0.4, 0.48, 0.56, 0.68, 0.72, 0.77], 0.0,
                  ['skin', 'skin', 'skin', 'skin', 'skin', 'skin', 'skin_d', 'claw'], 'claw')
        build_hand(B, S, rig, side, 'claw', k=1.5)
        wx, az = S['wrist_x'], S['arm_z']
        for f, dy in enumerate((-0.028, -0.009, 0.01, 0.028)):   # unhas compridas
            tip = np.array([side * (wx + 0.2), dy * 1.5, az - 0.04])
            B.hull('claws', [tip + np.array([side * dx, ddy, dz]) for dx in (-0.03, 0.0) for ddy in (-0.006, 0.006) for dz in (-0.004, 0.006)]
                   + [tip + np.array([side * 0.06, 0, -0.03])], 'nail', rig.arm(side))
    LK = [(1.04, 0.072, 0.072, 0.074, 0, 0, 2.4), (0.94, 0.068, 0.068, 0.07, 0.002, 0, 2.4), (0.8, 0.058, 0.058, 0.06, 0.003, 0.002, 2.4),
          (0.66, 0.05, 0.05, 0.05, 0.004, 0.004, 2.4), (0.55, 0.054, 0.056, 0.054, 0.005, 0.008, 2.4), (0.44, 0.046, 0.046, 0.048, 0.005, 0.004, 2.4),
          (0.3, 0.04, 0.04, 0.042, 0.005, 0.002, 2.4), (0.14, 0.036, 0.036, 0.036, 0.005, 0, 2.4)]
    for side in (1, -1):
        build_leg(B, S, rig, side, LK, [1.04, 0.94, 0.8, 0.66, 0.55, 0.44, 0.3, 0.14], 0.0, ['skin'] * 5 + ['skin_d', 'skin_d'])
        bare_foot(B, S, rig, side, k=1.12)
    # cabeça comprida e careca, órbitas pretas com o pontinho claro, boca escancarada cheia de dentes
    HSC = 1.08
    hsec, base, hp = build_head(B, rig, S, HEAD_C, HSC, dict(skin='skin', ears=False,
                                nose=[(0, -0.088, 0.17), (0.008, -0.088, 0.155), (-0.008, -0.088, 0.155), (0, -0.104, 0.13), (0.014, -0.09, 0.122),
                                      (-0.014, -0.09, 0.122)], eye=(0.036, 0.176), eye_k=0.01, eye_h=0.01))
    hw = rig.bone('Head')
    for side in (1, -1):
        hs = B.cast(['head'], hp(side * 0.036, -0.3, 0.178), Y)
        if hs is not None:
            B.decal('face', ['head'], hs, [(side * a * HSC, b * HSC) for a, b in poly_circle_xy(0.03, 8, 1.0, 0.85)], 'socket', offset=0.0016)
            B.decal('face', ['head'], hs, [(side * (a + 0.004) * HSC, (b - 0.002) * HSC) for a, b in poly_circle_xy(0.0062, 6)], 'eye_glow', offset=0.003)
        e0 = hp(side * 0.078, 0.02, 0.17)   # orelhas pontudas coladas
        B.hull('ears', [e0, e0 + np.array([side * 0.02, 0.02, 0.0]), e0 + np.array([0, 0.03, 0.02]), e0 + np.array([side * 0.05, 0.05, 0.06]),
                        e0 + np.array([0, 0.0, -0.03])], 'skin_d', hw)
    hm = B.cast(['head'], hp(0, -0.3, 0.07), Y)
    if hm is not None:
        mouth = [(-0.05, 0.032), (-0.046, -0.02), (-0.022, -0.058), (0.022, -0.058), (0.046, -0.02), (0.05, 0.032), (0.0, 0.04)]
        B.decal('face', ['head'], hm, [(a * HSC, b * HSC) for a, b in mouth], 'mouth', offset=0.0016)
        for x in np.linspace(-0.036, 0.036, 7):
            B.decal('face', ['head'], hm, [((x - 0.006) * HSC, 0.03 * HSC), ((x + 0.006) * HSC, 0.03 * HSC), (x * HSC, 0.01 * HSC)], 'teeth', offset=0.0028)
        for x in np.linspace(-0.03, 0.03, 6):
            B.decal('face', ['head'], hm, [((x - 0.0055) * HSC, -0.05 * HSC), ((x + 0.0055) * HSC, -0.05 * HSC), (x * HSC, -0.032 * HSC)], 'teeth', offset=0.0028)
        B.decal('face', ['head'], hm, [(-0.012 * HSC, -0.056 * HSC), (0.0, -0.056 * HSC), (-0.004 * HSC, -0.09 * HSC)], 'blood', offset=0.0024)
    return B, dict(sockets={}), []


VC = dict(hip=30, knee=54, ankle=22, abd=12, lean=40, armL=30, downL=74, elbowL=34, armR=34, downR=74, elbowR=30, shrug=12)


def clips_carnical():
    base = hunch(VC)
    base.update(head=-36, neck=-6)

    def idle(body, t):
        c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
        jerk = math.exp(-((t - 0.3) / 0.035) ** 2) - math.exp(-((t - 0.62) / 0.035) ** 2)
        p = dict(base)
        p.update(lean=base['lean'] + 3 * s, head=base['head'] - 3 * s + 10 * jerk, headYaw=26 * jerk + 6 * c, shrugL=base['shrugL'] - 3 * s,
                 shrugR=base['shrugR'] - 3 * s, elbowL=base['elbowL'] + 10 * max(0, s), elbowR=base['elbowR'] + 10 * max(0, -s), roll=2 * c)
        return kpose(body, [(0, p), (1, p)], 0.0)

    def loco(body, t, curves, k_hip, k_knee, lean_add, arm_sw, run, stride):
        c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
        p = dict(base)
        for sd, ph in (('L', 0.0), ('R', 0.5)):
            tt = t + ph
            p['hip' + sd] = curves['hip'](tt) * stride + base['hipL'] * k_hip
            p['knee' + sd] = curves['knee'](tt) + base['kneeL'] * k_knee
            p['ankle' + sd] = curves['ankle'](tt) + base['ankleL'] * 0.5
            p['toe' + sd] = curves['toe'](tt)
        p.update(armL=base['armL'] - arm_sw * c, armR=base['armR'] + arm_sw * c, lean=base['lean'] + lean_add, head=base['head'] - lean_add * 0.8,
                 yaw=-(10 if run else 7) * c, twist=(16 if run else 10) * c, roll=-3 * s, side=2 * s, headYaw=-4 * c,
                 elbowL=base['elbowL'] + (20 if run else 6) * max(0, c), elbowR=base['elbowR'] + (20 if run else 6) * max(0, -c))
        p['hz'] = body.plant(p) + (0.04 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2 if run else 0.0)
        return body.pose(p)

    walk = lambda b, t: loco(b, t, WALK, 0.85, 0.8, 0, 16, False, 0.85)
    run = lambda b, t: loco(b, t, RUN, 0.45, 0.55, 10, 44, True, 1.1)
    # dois golpes de garra: direita de cima para baixo, depois a esquerda cruzando
    R0 = dict(base, armR=150, downR=70, elbowR=70, twist=-26, lean=30, armL=40, downL=74, elbowL=40)
    R1 = dict(base, armR=40, downR=96, elbowR=12, twist=24, lean=46, head=-40, hipL=42, kneeL=60, armL=30, downL=70, elbowL=50)
    L0 = dict(R1, armL=148, downL=70, elbowL=74, twist=30, armR=36, downR=86, elbowR=30)
    L1 = dict(base, armL=38, downL=98, elbowL=12, twist=-24, lean=48, head=-42, hipR=44, kneeR=62, armR=34, downR=80, elbowR=40)
    ATT = [(0.0, base), (0.2, R0), (0.32, R1), (0.46, L0), (0.6, L1), (0.74, dict(L1, lean=44)), (1.0, base)]
    HIT = [(0.0, base), (0.25, dict(base, lean=base['lean'] - 26, head=base['head'] + 18, twist=-14, armL=-10, armR=-6, kneeL=base['kneeL'] + 8)), (1.0, base)]
    DIE = [(0.0, base),
           (0.18, dict(base, lean=base['lean'] - 24, head=base['head'] + 26, twist=16, armL=-20, downL=50, armR=-24, downR=50)),
           (0.45, dict(base, hipL=70, hipR=74, kneeL=120, kneeR=124, ankleL=30, ankleR=32, lean=50, head=-20, armL=40, downL=76, armR=44, downR=76)),
           (0.75, dict(base, pitch=60, hy=-0.2, hipL=40, hipR=46, kneeL=80, kneeR=84, lean=26, head=-36, armL=80, downL=40, elbowL=60, armR=76,
                       downR=40, elbowR=60)),
           (1.0, dict(base, pitch=88, hy=-0.36, hipL=10, hipR=14, kneeL=30, kneeR=36, ankleL=-20, ankleR=-20, lean=6, head=-36, headYaw=-30,
                      armL=60, downL=24, elbowL=40, armR=50, downR=20, elbowR=30, abdL=10, abdR=12))]
    OUT = 0.75
    RISE = [(0.0, dict(base, armL=170, downL=80, elbowL=20, armR=166, downR=80, elbowR=24, lean=10, head=-50, lift=-2.0)),
            (0.24, dict(base, armL=150, downL=82, elbowL=30, armR=150, downR=82, elbowR=30, lean=20, head=-46, lift=-1.35)),
            (0.44, dict(base, armL=86, downL=88, elbowL=30, armR=82, downR=86, elbowR=32, lean=56, head=-56, hy=-0.25, lift=-0.75)),
            (0.66, dict(base, hipL=80, kneeL=120, hipR=56, kneeR=96, lean=62, head=-60, armL=70, downL=88, armR=66, downR=88, hy=-0.5, lift=-0.25)),
            (0.84, dict(base, hy=-0.68, lean=48, lift=0.08)),
            (1.0, dict(base, hy=-OUT))]
    clips = [('Rise', lambda b, t: kpose(b, RISE, t), 54, False), ('Idle', idle, 60, True), ('Walk', walk, 26, True), ('Run', run, 15, True),
             ('Attack', lambda b, t: kpose(b, ATT, t), 34, False), ('Hit', lambda b, t: kpose(b, HIT, t), 13, False),
             ('Die', lambda b, t: kpose(b, DIE, t, ground='skin'), 38, False)]
    ev = {'Rise': {'rise_out_m': OUT}, 'Attack': {'hits_s': [round(0.32 * 34 / 30, 3), round(0.6 * 34 / 30, 3)], 'range_m': 1.5}}
    return clips, ev


# ================================================================== Necromante
S_N = wizard.S
PAL_N = {
    'skin': '#d6d4cb', 'skin_line': '#a6a399', 'eye_white': '#0d0d10', 'eye_dark': '#7dffcf', 'socket': '#141318',
    'robe': '#2e2c36', 'robe_d': '#1e1d24', 'robe_l': '#403d4b', 'trim': '#3c3448', 'iron': '#3a3d45', 'iron_d': '#26282e', 'iron_l': '#5a5e68',
    'cape': '#226652', 'bone': '#e0d8bf', 'bone_d': '#bfb594', 'wood': '#3b2f2a', 'wood_d': '#29201c', 'boot': '#1f1d22', 'sole': '#141216',
    'glow_necro': '#7dffcf', 'mouth': '#2a1f22',
}
FLAT_N = {'eye_white', 'eye_dark', 'socket', 'glow_necro'}
GLOW_N = {'glow_necro': ('M_Necro', (0.49, 1.0, 0.81)), 'eye_dark': ('M_Necro', (0.49, 1.0, 0.81))}


def build_necro():
    S = S_N
    B, rig = Builder(), Rig(S)
    tsec = Section((0, 0, 0), Z, X, -Y, wizard.T_KEYS)
    B.loft('torso', tsec, [k[0] for k in wizard.T_KEYS], TORSO_ANG, 'robe_d', rig.torso, cap0='robe_d', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.05, 0.056, 0.054, 0.058, 0, -0.008, 2.2), (S['head_z'] + 0.02, 0.052, 0.05, 0.053, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.05, S['neck_z'] + 0.03, S['head_z'] + 0.02], [22.5 + 45 * i for i in range(8)], 'skin', rig.torso)
    # túnica fechada até o chão, barra em pontas (as pernas andam por dentro: pesos de saia do mago)
    rsec = Section((0, 0, 0), Z, X, -Y, wizard.R_KEYS)
    rw = wizard.robe_weights(rig)
    ang = [0, 22, 45, 68, 90, 112, 135, 158, 180, 202, 225, 248, 270, 292, 315, 338]
    rings, cents = [], []
    for i, z in enumerate(wizard.ROBE_Z):
        pts, c = rsec.ring(z, ang, 0.0)
        if i == 0:
            pts = pts.copy()
            for j in range(len(pts)):
                pts[j, 2] -= 0.07 if j % 2 == 0 else 0.0
        rings.append(pts)
        cents.append(c)
    B.loft_pts('robe', rings, cents, lambda i, j: 'robe_d' if i == 0 else ('trim' if j in (0, 15) else 'robe'), rw, closed=True)
    for z in (0.74, 0.6, 0.46, 0.32):   # runas verdes pequenas descendo pela faixa da frente
        h = B.cast_radial(['robe'], z, 0)
        if h is not None:
            B.decal('robe', ['robe'], h, [(-0.006, 0.026), (0.006, 0.026), (0.016, 0.0), (0.006, -0.026), (-0.006, -0.026), (-0.016, 0.0)], 'glow_necro', offset=0.0018)
    B.loft('belt', rsec, [1.03, 1.075], TORSO_ANG, 'iron_d', rig.torso, ts=0.012)
    hb = B.cast_radial(['belt'], 1.052, 0)
    if hb is not None:
        H_, N_, _ = hb
        gomo(B, 'belt', H_ + N_ * 0.025, (0.034, 0.024, 0.036), 'bone', rig.torso, seed=4)
    # ombreiras de ferro com espinhos
    for side in (1, -1):
        sw = {('LeftArm' if side > 0 else 'RightArm'): 0.6, ('LeftShoulder' if side > 0 else 'RightShoulder'): 0.4}
        c = np.array([side * 0.2, 0.0, 1.43])
        P = icosphere(1) * np.array([0.11, 0.12, 0.07])
        P = P[P[:, 2] > -0.02]
        B.hull('pads', P + c, 'iron', lambda p, sw=sw: sw)
        for k, (dx, dy, dz) in enumerate(((0.02, -0.04, 0.05), (0.06, 0.02, 0.04), (0.0, 0.06, 0.05))):
            b0 = c + np.array([side * dx, dy, dz])
            tip = b0 + np.array([side * 0.05, dy * 0.6, 0.15 - 0.03 * k])
            B.hull('pads', [b0 + np.array([ex, ey, 0]) for ex in (-0.025, 0.025) for ey in (-0.025, 0.025)] + [tip], 'iron_l', lambda p, sw=sw: sw)
    # capa verde que brilha nas bordas, em pontas (atrás, dos ombros até o joelho)
    crings, ccents = [], []
    for k, z in enumerate((0.3, 0.52, 0.78, 1.04, 1.26, 1.42)):
        abre = (5 - k) / 5.0
        capa_ang = list(np.linspace(118 - 38 * abre, 242 + 38 * abre, 11))
        t = 0.03 + 0.07 * abre
        pts, c = rsec.ring(z, capa_ang, t)
        if k == 0:
            pts = pts.copy()
            for j in range(len(pts)):
                pts[j, 2] -= 0.14 if j % 2 == 0 else 0.0
        crings.append(pts)
        ccents.append(c)
    B.loft_pts('cape', crings, ccents, lambda i, j: 'glow_necro' if i == 0 or j in (0, 9) else 'cape', rw, closed=False)
    # mangas largas escuras, mãos pálidas e ossudas; a direita segura o cajado
    for side in (1, -1):
        build_arm(B, S, rig, side, wizard.A_KEYS, [0.10, 0.172, 0.26, 0.36, 0.46, 0.56, 0.628, 0.628, 0.656, 0.656, 0.69],
                  [0.018, 0.019, 0.02, 0.025, 0.034, 0.05, 0.064, 0.068, 0.068, 0.0, 0.0],
                  ['robe', 'robe', 'robe', 'robe', 'robe', 'robe', 'trim', 'trim', 'robe_d', 'skin'], 'skin')
    build_hand(B, S, rig, 1, 'skin', k=1.1)
    G = grip_hand(B, rig, S, -1, 'skin', k=wizard.HAND_K)
    tip = cajado(B, G)
    # pernas e botas (quase não aparecem debaixo da túnica)
    LK = [(1.00, 0.078, 0.078, 0.080, 0, 0, 2.4), (0.90, 0.084, 0.084, 0.088, 0.002, 0, 2.4), (0.62, 0.066, 0.068, 0.066, 0.004, 0.004, 2.4),
          (0.40, 0.058, 0.057, 0.062, 0.005, 0.003, 2.4), (0.12, 0.048, 0.048, 0.048, 0.005, 0, 2.4)]
    for side in (1, -1):
        build_leg(B, S, rig, side, LK, [1.0, 0.9, 0.62, 0.4, 0.12], 0.0, ['robe_d'] * 4)
        SK = [shoe_key(-0.066, 0.038, 0.12, 0.03), shoe_key(-0.012, 0.051, 0.12, 0.03), shoe_key(0.09, 0.054, 0.08, 0.03),
              shoe_key(0.15, 0.04, 0.07, 0.034), shoe_key(0.2, 0.012, 0.09, 0.05)]
        SO = [shoe_key(-0.07, 0.042, 0.034, 0.0, 6), shoe_key(0.0, 0.057, 0.034, 0.0, 6), shoe_key(0.142, 0.052, 0.036, 0.0, 6)]
        build_shoe(B, S, rig, side, SK, 'boot', SO, 'sole')
    # cabeça: rosto pálido e magro, órbitas escuras com brilho verde, capuz e coroa de ferro com espinhos
    HSC = 1.1
    hsec, base, hp = build_head(B, rig, S, wizard.HEAD_W, HSC, dict(skin='skin', ears=False,
                                nose=[(0, -0.099, 0.18), (0.008, -0.099, 0.16), (-0.008, -0.099, 0.16), (0, -0.124, 0.12), (0.02, -0.097, 0.11),
                                      (-0.02, -0.097, 0.11)], eye_k=1.1, eye_h=0.9, lid='socket', pupil=0.0058))
    hw = rig.bone('Head')
    for side in (1, -1):
        hs = B.cast(['head'], hp(side * 0.037, -0.3, 0.156), Y)
        if hs is not None:
            B.decal('face', ['head'], hs, [(side * a * HSC, b * HSC) for a, b in poly_circle_xy(0.027, 7, 1.0, 0.85)], 'socket', offset=0.0012)
        hc = B.cast(['head'], hp(side * 0.06, -0.3, 0.1), Y)
        if hc is not None:
            B.decal('face', ['head'], hc, [(side * a * HSC, b * HSC) for a, b in [(-0.01, 0.02), (0.012, 0.016), (0.008, -0.03), (-0.008, -0.026)]],
                    'skin_line', offset=0.0011)
    hm = B.cast(['head'], hp(0, -0.3, 0.08), Y)
    if hm is not None:
        B.decal('face', ['head'], hm, [(a * HSC, b * HSC) for a, b in [(-0.024, 0.0), (0.024, 0.0), (0.02, -0.006), (-0.02, -0.006)]], 'mouth', offset=0.0014)
    # gola alta de ferro atrás da cabeça, em pontas (silhueta de cima) e coroa alta com espinhos e uma gema verde
    for k in range(7):
        a = math.radians(110 + 23.3 * k)
        c0 = np.array([0.15 * math.sin(a), -0.13 * math.cos(a), S['neck_z'] - 0.02])
        c1 = c0 + np.array([0.06 * math.sin(a), -0.06 * math.cos(a), 0.2 + 0.06 * (k in (2, 3, 4))])
        n = np.array([math.cos(a), math.sin(a), 0.0])
        B.hull('collar', [c0 + n * 0.035, c0 - n * 0.035, c0 + np.array([0, 0, -0.03]) + n * 0.03, c0 + np.array([0, 0, -0.03]) - n * 0.03, c1],
               'iron' if k % 2 else 'iron_d', rig.torso)
    zc = 0.25
    for k in range(5):
        a = -math.pi / 2 + (k - 2) * 0.52
        c = hp(0.092 * math.cos(a), 0.092 * math.sin(a) + 0.012, zc)
        h_ = 0.13 if k == 2 else 0.1 if k in (1, 3) else 0.075
        B.hull('crown', [c + np.array([dx, dy, dz]) for dx in (-0.016, 0.016) for dy in (-0.014, 0.014) for dz in (-0.02, 0.012)]
               + [c + np.array([0, -0.01, h_])], 'iron', hw)
    for k in range(10):
        a0, a1 = -math.pi / 2 + (k - 5) * 0.63, -math.pi / 2 + (k - 4) * 0.63
        p0 = hp(0.098 * math.cos(a0), 0.098 * math.sin(a0) + 0.012, zc - 0.022)
        p1 = hp(0.098 * math.cos(a1), 0.098 * math.sin(a1) + 0.012, zc - 0.022)
        bar(B, 'crown', p0, p1, (0.022, 0.03), 'iron_d', hw)
    gem = hp(0.0, -0.096, zc + 0.008)
    B.hull('crown', [gem + np.array([0.014 * math.cos(a), -0.004, 0.018 * math.sin(a)]) for a in np.linspace(0, 2 * math.pi, 5, endpoint=False)]
           + [gem + np.array([0, -0.016, 0])], 'glow_necro', hw)
    extra = [('Staff', tuple(G), tuple(G + np.array([0, -0.25, 0])), 'RightHand')]
    staff_v = {i for f, p in zip(B.F, B.P) if p in ('staff', 'orb') for i in f}
    for i in staff_v:
        B.W[i] = {'Staff': 1.0}
    return B, dict(grip=G, sockets={'StaffTip': ('Staff', tuple(tip))}), extra


def cajado(B, G):
    """Cajado de madeira escura com um crânio e o orbe verde por cima (ao longo de Y pela mão; o topo fica em -Y)."""
    w = lambda p: {'RightHand': 1.0}
    ys = [1.1, 0.8, 0.5, 0.2, 0.0, -0.2, -0.45, -0.62]
    pts = [G + np.array([0.003 * (k % 2), y, 0.003 * ((k + 1) % 2)]) for k, y in enumerate(ys)]
    tube_along(B, 'staff', pts, [0.038] * len(ys), [0.038] * len(ys), 'wood', w, X, n=6, p=2.0)
    for y0, y1 in ((-0.06, 0.08), (0.95, 1.02)):
        tube_along(B, 'staff', [G + np.array([0, y0, 0]), G + np.array([0, y1, 0])], [0.05, 0.05], [0.05, 0.05], 'iron', w, X, n=6, p=2.0)
    top = G + np.array([0, -0.62, 0])
    # crânio no topo do cajado (olhando para a frente do herói: -Z no repouso vira para a frente quando o braço levanta)
    sk = top + np.array([0, -0.08, 0])
    P = icosphere(1) * np.array([0.07, 0.075, 0.07])
    B.hull('staff', P + sk, 'bone', w)
    B.hull('staff', [sk + np.array([x, -0.05, z]) for x in (-0.04, 0.04) for z in (-0.07, -0.02)] + [sk + np.array([0, -0.02, -0.08])], 'bone_d', w)
    for side in (1, -1):   # chifres curvos de ferro segurando o orbe
        strand(B, 'staff', [sk + np.array([side * 0.05, -0.02, 0.02]), sk + np.array([side * 0.1, -0.1, 0.0]), sk + np.array([side * 0.07, -0.22, 0.0]),
                            sk + np.array([side * 0.03, -0.27, 0.0])], [0.03, 0.026, 0.018, 0.0], [0.024, 0.02, 0.014, 0.0], 'iron', w,
               np.array([side * 1.0, 0, 0]))
    orb = sk + np.array([0, -0.2, 0])
    B.hull('orb', icosphere(1) * 0.06 + orb, 'glow_necro', w)
    return orb


def clips_necro():
    """Os clipes do mago servem (mesmo esqueleto e a mão direita no cajado): Cast vira o raio, CastArea vira o círculo."""
    RISE = [(0.0, dict(wanims.IDLE_P, armR=40, downR=80, elbowR=60, armL=120, downL=70, elbowL=30, lean=-8, head=-20, lift=-2.1)),
            (0.35, dict(wanims.IDLE_P, armR=60, downR=80, elbowR=50, armL=110, downL=66, elbowL=34, lean=-6, head=-14, lift=-1.2)),
            (0.7, dict(wanims.IDLE_P, armR=20, downR=80, elbowR=80, armL=60, downL=70, elbowL=30, lean=4, head=-6, lift=-0.3)),
            (1.0, dict(wanims.IDLE_P))]

    def rise(body, t):
        return kpose(body, RISE, t)

    def idle(body, t):
        rot, loc = wanims.idle(body, t)
        return rot, loc
    die = lambda body, t: drop_item(body, lambda u: kpose(body, [(k, dict(v)) for k, v in DIE_N], u, ground='skin'), t, 'Staff', 0.2, 0.55,
                                    (0, -1, 0), (0, 0, 1), spin=0.0, push=0.3)
    clips = [('Rise', rise, 48, False), ('Idle', wanims.idle, 72, True), ('Walk', wanims.walk, 30, True),
             ('Attack', wanims.cast, 24, False), ('Cast', wanims.cast_area, 34, False), ('Hit', wanims.hit, 14, False), ('Die', die, 40, False)]
    ev = {'Rise': {'rise_out_m': 0.0}, 'Attack': {'release_s': round(0.45 * 24 / 30, 3), 'range_m': 11.0},
          'Cast': {'cast_s': round(0.48 * 34 / 30, 3)}}
    return clips, ev


DIE_N = [(0.0, dict(wanims.IDLE_P)),
         (0.18, dict(wanims.IDLE_P, lean=-12, head=-14, armL=-22, downL=52, elbowL=30, armR=-10, elbowR=96, kneeL=12, kneeR=14)),
         (0.45, dict(hipL=42, hipR=46, kneeL=84, kneeR=90, ankleL=24, ankleR=26, lean=22, head=8, armL=12, downL=74, elbowL=30, armR=10, downR=78,
                     elbowR=60, abdL=6, abdR=6)),
         (0.74, dict(pitch=-58, hy=0.22, hipL=18, hipR=24, kneeL=46, kneeR=52, lean=-6, head=6, armL=40, downL=40, elbowL=20, armR=36, downR=34,
                     elbowR=34, abdL=6, abdR=6)),
         (1.0, dict(pitch=-86, hy=0.36, hipL=6, hipR=10, kneeL=18, kneeR=24, lean=0, head=10, armL=24, downL=18, elbowL=18, armR=26, downR=16,
                    elbowR=20, abdL=8, abdR=8))]

# ================================================================== Vampiro (hemomante, sem cajado)
VV = dict(hip=3, knee=6, ankle=2, abd=5, lean=3, armL=14, downL=66, elbowL=38, armR=14, downR=66, elbowR=38, twistL=-20, twistR=-20,
          shrug=3)


def clips_vampiro():
    """Vampiro do Meshy: postura ereta com as garras abertas. O ataque (lança de sangue) e a conjuração (poça de sangue)
    vêm do Laboratório (magos/sem-cajado), com as mãos; parada, andar e o surgir do chão são feitos por código."""
    from lab_clips import trecho
    base = hunch(VV)
    base.update(head=-2, neck=0)

    def idle(body, t):
        c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
        p = dict(base)
        p.update(lean=base['lean'] + 1.2 * s, head=base['head'] - 1.0 * s, headYaw=5 * c, shrugL=base['shrugL'] - 1.5 * s,
                 shrugR=base['shrugR'] - 1.5 * s, elbowL=base['elbowL'] + 5 * s, elbowR=base['elbowR'] - 5 * s,
                 armL=base['armL'] + 2 * c, armR=base['armR'] - 2 * c, roll=1.0 * c)
        p['hz'] = body.plant(dict(WBASE, **p))
        return body.pose(p)

    def walk(body, t):
        c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
        p = dict(base)
        for sd, ph in (('L', 0.0), ('R', 0.5)):
            tt = t + ph
            p['hip' + sd] = WALK['hip'](tt) * 0.9 + base['hipL']
            p['knee' + sd] = WALK['knee'](tt) + base['kneeL'] * 0.8
            p['ankle' + sd] = WALK['ankle'](tt) + base['ankleL'] * 0.5
            p['toe' + sd] = WALK['toe'](tt)
        p.update(armL=base['armL'] - 8 * c, armR=base['armR'] + 8 * c, lean=base['lean'] + 3, head=base['head'] - 2,
                 yaw=-5 * c, twist=7 * c, roll=-2 * s, side=1.5 * s, headYaw=-3 * c)
        p['hz'] = body.plant(dict(WBASE, **p))
        return body.pose(p)

    # surge do chão com os braços cruzados no peito e abre as garras
    X_ = dict(armL=62, downL=58, elbowL=118, armR=62, downR=58, elbowR=118, twistL=40, twistR=40)
    RISE = [(0.0, dict(base, **X_, head=-24, lean=0, lift=-2.1)), (0.5, dict(base, **X_, head=-16, lean=0, lift=-0.9)),
            (0.78, dict(base, **X_, head=-4, lean=1, lift=0.0)), (0.9, dict(base, armL=30, downL=40, elbowL=40, armR=30, downR=40, elbowR=40)),
            (1.0, dict(base))]
    A = 'magos/sem-cajado/'
    g = dict(guarda=idle)
    ATK_F, ATK_S = 30, 0.5
    attack = trecho(A + 'feitico-rapido', 0.38, 1.5, ATK_F, ancoras=[(0.92, ATK_S)], emenda=(0.08, 0.2), **g)
    CAST_F, CAST_S = 42, 0.78
    cast = trecho(A + 'feitico-invocar-do-alto', 0.42, 1.95, CAST_F, ancoras=[(1.23, CAST_S)], emenda=(0.1, 0.25), **g)
    hit = trecho('comum/todos/dano', 0.15, 0.8, 14, emenda=(0.04, 0.12), **g)
    die = trecho('comum/todos/morte-para-tras', 0.0, 2.2, 42, solto=True, emenda=(0.08, 0.0), **g)
    clips = [('Rise', lambda b, t: kpose(b, RISE, t), 50, False), ('Idle', idle, 72, True), ('Walk', walk, 30, True),
             ('Attack', attack, ATK_F, False), ('Cast', cast, CAST_F, False), ('Hit', hit, 14, False), ('Die', die, 42, False)]
    ev = {'Rise': {'rise_out_m': 0.0}, 'Attack': {'release_s': ATK_S, 'range_m': 9.0}, 'Cast': {'cast_s': CAST_S}}
    return clips, ev


# ================================================================== registro
BUILDERS = {
    'Zumbi': (build_zumbi, S_Z, PAL_Z, FLAT_Z, {}, clips_zumbi),
    'Carnical': (build_carnical, S_C, PAL_C, FLAT_C, {}, clips_carnical),
    'Necromante': (build_necro, S_N, PAL_N, FLAT_N, GLOW_N, clips_necro),
}


# Monstros feitos no Meshy 7.5 (meshy_prep.py): malha, textura e arma em meshy/<Nome>_base.glb; esqueleto e pegada
# medidos no modelo (meshy/<Nome>_ajuste.json). Os build_* acima são os bonecos feitos por código (o Zumbi ainda usa).
MESHY_MONSTROS = {
    'Carnical': dict(clips=clips_carnical, pesos={}),
    # túnica aberta na frente e capa: como o manto do Mago (o pano segue o quadril e só em parte as pernas)
    'Necromante': dict(clips=clips_necro, pesos={'manto': {}}, arma='Staff', soquete='StaffTip', tom=(0.04, 0.8, 1.15)),
    # calça e bota ficam com os pesos automáticos em qualquer altura (perto do eixo da perna); o resto do pano é a capa
    'Vampiro': dict(clips=clips_vampiro, pesos={'manto': dict(r0=0.105, r1=0.135, z0=1.0, z1=1.1, capa_y0=0.1, capa_y1=0.17,
                                                             capa_k=0.3, manga_x=9.0, chapeu_dz=0.14)},
                    tom=(0.09, 0.8, 1.2)),
}


def get(name):
    import os
    from meshy_heroi import MD, ajuste
    if name in MESHY_MONSTROS and os.path.exists(os.path.join(MD, name + '_ajuste.json')):
        cfg = MESHY_MONSTROS[name]
        aj = ajuste(name)
        S = dict(aj['S'])
        ns = SimpleNamespace(NAME=name, MESHY=name, MESHY_TEXTURA=512, MESHY_PESOS=cfg['pesos'], S=S, PAL={}, FLAT=set(), GLOW={},
                             EXTRA_BONES=[], INFO=dict(sockets={}))
        if cfg.get('arma'):
            ar = aj['armas'][cfg['arma']]
            G = np.array(ar['grip'])
            ns.EXTRA_BONES = [(cfg['arma'], tuple(G), tuple(G + np.array([0, -0.25, 0])), 'RightHand')]
            ns.INFO = dict(grip=G, sockets={cfg['soquete']: (cfg['arma'], tuple(ar['orb']))})
        if cfg.get('tom'):
            ns.MESHY_TOM = cfg['tom']
        ns.BODY = lambda: Pose(S)
        ns.CLIPS, ns.EVENTS = cfg['clips']()
        return ns
    fn, S, pal, flat, glow, clips = BUILDERS[name]
    ns = SimpleNamespace(NAME=name, S=S, PAL=pal, FLAT=flat, GLOW=glow, EXTRA_BONES=[])

    def build():
        B, info, extra = fn()
        ns.EXTRA_BONES[:] = extra
        return B, info
    ns.build = build
    ns.BODY = lambda: Pose(S)
    ns.CLIPS, ns.EVENTS = clips()
    return ns
