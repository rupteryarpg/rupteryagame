"""Skeleton enemy (Synty-style horror, top-down): climbs out of a grave pit (Rise), shambles, slashes with a rusty
sword, collapses with the skull rolling off. Same 22-bone rig as the cast + 'Weapon' and 'Cranio' (detachable skull)."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm, mixw
from characters import Rig
from wizard import strand, gomo, icosphere
from toolkit import Pose, interp, kpose, solve, drop_item, grip_point
from wanims import WBASE
from anims import WALK, sstep
from char_goblin import flap, flap_weights, solve_weapon, WEAPON_LONG, WEAPON_N, hunch
from envkit import tube, cbox, seg_decal, blob, poly_circle, PIT_D, PIT_X, PIT_Y, RISE_OUT

NAME = 'Esqueleto'
S = dict(hip_z=0.92, leg_x=0.09, knee_z=0.50, ankle_x=0.095, ankle_z=0.085, ball_y=-0.09, toe_y=-0.17,
         spine_z=1.02, spine1_z=1.14, spine2_z=1.27, neck_z=1.44, head_z=1.52, head_top=1.86,
         arm_x=0.17, arm_z=1.40, elbow_x=0.43, wrist_x=0.66, hand_end=0.80)
PAL = {
    'bone': '#e6dcc2', 'bone_d': '#cbbd9a', 'bone_s': '#b3a27c', 'dirt': '#5f4a38', 'socket': '#130f11',
    'eye_glow': '#7dffa8', 'teeth': '#f3ecda', 'cloth': '#3e3447', 'cloth_d': '#2c2533', 'rope': '#8b7753',
    'leather': '#5b3e2a', 'rust': '#8c5634', 'rust_d': '#6b3f26', 'metal': '#8d9198', 'iron': '#3a3d44',
}
FLAT = {'socket', 'eye_glow'}
GLOW = {'eye_glow': ('M_OlhoFantasma', (0.49, 1.0, 0.66))}
EXTRA_BONES = []
SKULL_C = np.array([0.0, -0.005, 1.668])
G = grip_point(S, -1, 1.0)
SWORD = 0.84
# O Esqueleto do jogo é o modelo feito no Meshy 7.5 (meshy_prep.py): malha, textura e espada em meshy/Esqueleto_base.glb;
# esqueleto e pegada medidos nele (meshy/Esqueleto_ajuste.json). O build() mais abaixo é o boneco feito por código (não é
# mais usado). O crânio continua num osso próprio ('Cranio', filho da cabeça) para cair na morte.
MESHY = 'Esqueleto'
MESHY_TEXTURA = 512
from meshy_heroi import ajuste as _ajuste
_AJ = _ajuste('Esqueleto')
S_CODIGO = S
S = dict(_AJ['S'])
_ARMA = _AJ['armas']['Weapon']
G = np.array(_ARMA['grip'])
SWORD = float(np.linalg.norm(np.array(_ARMA['ponta']) - G))
SKULL_C = np.array([0.0, S.get('arm_y', 0.0) - 0.03, S['head_z'] + 0.12])
EXTRA_BONES = [('Weapon', tuple(G), tuple(G + np.array([0, -0.25, 0])), 'RightHand'),
               ('Cranio', tuple(SKULL_C), tuple(SKULL_C + np.array([0, 0, 0.15])), 'Head')]
INFO = dict(grip=G, sockets={'WeaponTip': ('Weapon', tuple(_ARMA['ponta'])),
                             'EyeSocket': ('Cranio', tuple(SKULL_C + np.array([0, -0.14, 0.0])))})
MESHY_PESOS = {'mover': [('Head', 'Cranio')]}


def build():
    B, rig = Builder(), Rig(S)
    wc = lambda p: {'Cranio': 1.0}
    # ---------------- skull (on the detachable 'Cranio' bone)
    C = SKULL_C
    P = icosphere(1) * np.array([0.104, 0.122, 0.112])
    P[:, 1] += 0.014
    P = P[P[:, 2] > -0.05]
    P = np.vstack([P, [[x, y, -0.05] for x in (-0.085, 0.085) for y in (-0.06, 0.07)]])
    B.hull('skull', P + C, 'bone', wc)
    face = [(x, y, z) for x in (-0.07, 0.07) for y in (-0.112, -0.03) for z in (-0.07, 0.005)] + \
           [(x, -0.122, z) for x in (-0.036, 0.036) for z in (-0.062, -0.01)]
    B.hull('skull', np.array(face) + C, 'bone', wc)
    for sx in (-1, 1):
        B.hull('skull', np.array([(sx * 0.075, -0.09, -0.02), (sx * 0.1, -0.05, -0.03), (sx * 0.085, -0.085, -0.06), (sx * 0.1, -0.03, -0.065),
                                  (sx * 0.06, -0.1, -0.05), (sx * 0.09, -0.06, 0.0)]) + C, 'bone_d', wc)
    jaw = [(x, y, z) for x in (-0.062, 0.062) for y in (-0.11, -0.025) for z in (-0.125, -0.085)] + \
          [(x, -0.124, -0.115) for x in (-0.03, 0.03)] + [(x, -0.01, -0.07) for x in (-0.07, 0.07)]
    B.hull('jaw', np.array(jaw) + C, 'bone_d', wc)
    tg = ['skull']
    for sx in (-1, 1):
        h = B.cast(tg, C + np.array([sx * 0.04, -0.5, 0.002]), Y)
        if h is not None:
            B.decal('face', tg, h, [(x, y) for x, y in poly_circle(0.03, 7, 0.2, 1.0, 0.92)], 'socket', offset=0.002)
            B.decal('face', tg, h, [(x, y - 0.004) for x, y in poly_circle(0.0115, 6, 0.0)], 'eye_glow', offset=0.0045)
    h = B.cast(tg, C + np.array([0.0, -0.5, -0.04]), Y)
    if h is not None:
        B.decal('face', tg, h, [(-0.015, 0.008), (0.015, 0.008), (0.0, -0.02)], 'socket', offset=0.002)
        B.decal('face', tg, h, [(-0.045, -0.034), (0.045, -0.034), (0.045, -0.016), (-0.045, -0.016)], 'teeth', offset=0.0024, fan=False)
        B.decal('face', tg, h, [(-0.044, -0.027), (0.044, -0.027), (0.044, -0.023), (-0.044, -0.023)], 'socket', offset=0.0032, fan=False)
    h = B.cast(['jaw'], C + np.array([0.0, -0.5, -0.1]), Y)
    if h is not None:
        B.decal('face', ['jaw'], h, [(-0.04, 0.0), (0.04, 0.0), (0.04, 0.014), (-0.04, 0.014)], 'teeth', offset=0.002, fan=False)
    h = B.cast(tg, C + np.array([0.03, -0.1, 0.6]), -Z)
    if h is not None:
        for a, b in (((0.0, 0.05), (0.02, 0.0)), ((0.02, 0.0), (-0.01, -0.04)), ((-0.01, -0.04), (0.015, -0.08))):
            seg_decal(B, 'face', tg, h, a, b, 0.007, 'bone_s')
        B.decal('face', tg, (h[0] + np.array([-0.05, 0.03, 0]), h[1], h[2]), blob(0.035, 6, 3), 'dirt', offset=0.002)
    # ---------------- neck and spine
    for z in (1.462, 1.5):
        cbox(B, 'spine', (0, 0.02, z), (0.042, 0.042, 0.028), 'bone_d', ch=0.008, w=rig.neck)
    for z in np.arange(0.96, 1.43, 0.052):
        cbox(B, 'spine', (0, 0.045, z), (0.05, 0.044, 0.034), 'bone', ch=0.009, w=rig.torso)
        cbox(B, 'spine', (0, 0.078, z - 0.006), (0.016, 0.03, 0.022), 'bone_d', ch=0.004, w=rig.torso)
    # ---------------- ribcage, sternum, clavicles, scapulae
    for i in range(5):
        z = 1.355 - 0.058 * i
        wd = 0.118 + 0.012 * min(i, 3)
        for sx in (-1, 1):
            pts = [[sx * 0.022, 0.05, z], [sx * wd * 0.92, 0.025, z - 0.015], [sx * wd, -0.045, z - 0.04], [sx * wd * 0.6, -0.1, z - 0.06],
                   [sx * 0.03, -0.112, z - 0.07]]
            tube(B, 'ribs', pts, [0.011, 0.012, 0.012, 0.011, 0.01], 'bone', n=4, w=rig.torso)
    cbox(B, 'ribs', (0, -0.115, 1.245), (0.045, 0.022, 0.21), 'bone_d', ch=0.008, w=rig.torso)
    for sx in (-1, 1):
        tube(B, 'clav', [[sx * 0.028, -0.085, 1.39], [sx * 0.1, -0.06, 1.405], [sx * 0.165, -0.01, 1.41]], [0.012, 0.012, 0.013], 'bone', n=4, w=rig.torso)
        B.hull('scap', np.array([(sx * 0.055, 0.085, 1.385), (sx * 0.15, 0.065, 1.385), (sx * 0.075, 0.09, 1.235), (sx * 0.06, 0.07, 1.385),
                                 (sx * 0.14, 0.05, 1.38), (sx * 0.08, 0.075, 1.24)]), 'bone_d', rig.torso)
    # ---------------- pelvis
    pel = [(sx * x, y, z) for sx in (-1, 1) for x, y, z in ((0.15, 0.02, 1.0), (0.12, -0.065, 0.985), (0.13, 0.07, 0.99), (0.08, -0.055, 0.87),
                                                            (0.06, 0.05, 0.86))] + [(0, -0.08, 0.88), (0, 0.09, 0.93), (0, 0.06, 1.0)]
    B.hull('pelvis', np.array(pel), 'bone_d', lambda p: {'Hips': 1.0})
    # ---------------- arms
    az = S['arm_z']
    for side in (1, -1):
        sx = side
        aw = rig.arm(side)
        tube(B, 'arms', [[sx * 0.175, 0, az], [sx * 0.42, 0, az]], [0.024, 0.019], 'bone', n=5, w=aw)
        gomo(B, 'arms', (sx * 0.178, 0, az), (0.032, 0.03, 0.03), 'bone', aw, seed=1, jitter=0.08)
        gomo(B, 'arms', (sx * 0.43, 0, az), (0.03, 0.028, 0.028), 'bone', aw, seed=2, jitter=0.08)
        tube(B, 'arms', [[sx * 0.445, -0.013, az], [sx * 0.65, -0.015, az]], [0.013, 0.012], 'bone', n=4, w=aw)
        tube(B, 'arms', [[sx * 0.445, 0.013, az - 0.004], [sx * 0.65, 0.015, az]], [0.012, 0.011], 'bone_d', n=4, w=aw)
        gomo(B, 'arms', (sx * 0.656, 0, az), (0.022, 0.03, 0.02), 'bone', aw, seed=3, jitter=0.08)
        if side > 0:
            B.hull('hand', np.array([(sx * 0.665, y, az + dz) for y in (-0.03, 0.03) for dz in (-0.012, 0.012)] +
                                    [(sx * 0.725, y, az + dz) for y in (-0.036, 0.036) for dz in (-0.01, 0.01)]), 'bone', aw)
            for k, yy in enumerate((-0.028, -0.009, 0.01, 0.028)):
                L = 1.0 - 0.08 * abs(k - 1.5)
                strand(B, 'hand', [[sx * 0.72, yy, az], [sx * (0.72 + 0.06 * L), yy * 1.1, az - 0.012], [sx * (0.72 + 0.1 * L), yy * 1.15, az - 0.045],
                                   [sx * (0.72 + 0.115 * L), yy * 1.15, az - 0.085]], [0.016, 0.014, 0.012, 0], [0.014, 0.012, 0.011, 0], 'bone', aw, Z)
            strand(B, 'hand', [[sx * 0.675, -0.03, az], [sx * 0.705, -0.065, az - 0.012], [sx * 0.73, -0.085, az - 0.04]], [0.016, 0.013, 0],
                   [0.014, 0.012, 0], 'bone', aw, Z)
        else:
            B.hull('hand', np.array([(sx * 0.665, y, az + dz) for y in (-0.03, 0.03) for dz in (-0.014, 0.014)] +
                                    [(sx * 0.73, y, az + dz) for y in (-0.034, 0.034) for dz in (-0.012, 0.012)]), 'bone', aw)
            for k, yy in enumerate((-0.026, -0.009, 0.009, 0.026)):
                pts = [[sx * 0.725, yy, az + 0.004], [G[0] + sx * 0.015, yy, az + 0.0], [G[0] + sx * 0.04, yy, G[2] - 0.005],
                       [G[0] + sx * 0.022, yy, G[2] - 0.03], [G[0] - sx * 0.01, yy, G[2] - 0.033]]
                tube(B, 'hand', pts, [0.008, 0.0085, 0.0085, 0.008, 0.007], 'bone', n=4, w=aw)
            tube(B, 'hand', [[sx * 0.68, -0.03, az - 0.004], [G[0] - sx * 0.005, -0.045, G[2] + 0.005], [G[0] + sx * 0.02, -0.05, G[2] - 0.02]],
                 [0.009, 0.008, 0.007], 'bone', n=4, w=aw)
    # ---------------- legs and feet
    for side in (1, -1):
        sx = side
        lw = rig.leg(side)
        tube(B, 'legs', [[sx * 0.09, 0.0, 0.89], [sx * 0.09, -0.004, 0.535]], [0.027, 0.022], 'bone', n=5, w=lw)
        gomo(B, 'legs', (sx * 0.078, 0.0, 0.9), (0.03, 0.03, 0.03), 'bone', lw, seed=4, jitter=0.08)
        gomo(B, 'legs', (sx * 0.12, 0.012, 0.875), (0.02, 0.02, 0.022), 'bone_d', lw, seed=5, jitter=0.08)
        gomo(B, 'legs', (sx * 0.09, -0.008, 0.505), (0.034, 0.032, 0.03), 'bone', lw, seed=6, jitter=0.08)
        gomo(B, 'legs', (sx * 0.09, -0.04, 0.512), (0.018, 0.012, 0.02), 'bone_d', lw, seed=7, jitter=0.08)
        tube(B, 'legs', [[sx * 0.09, -0.004, 0.48], [sx * 0.094, 0.0, 0.11]], [0.022, 0.017], 'bone', n=5, w=lw)
        tube(B, 'legs', [[sx * 0.116, 0.014, 0.465], [sx * 0.113, 0.012, 0.125]], [0.011, 0.01], 'bone_d', n=4, w=lw)
        gomo(B, 'legs', (sx * 0.095, 0.0, 0.09), (0.026, 0.026, 0.024), 'bone', lw, seed=8, jitter=0.08)
        fw = rig.shoe(side)
        B.hull('feet', np.array([(sx * 0.095 + dx, y, z) for dx in (-0.032, 0.032) for y in (0.035, -0.06) for z in (0.025, 0.07)]), 'bone_d', fw)
        for k, dx in enumerate((-0.026, -0.009, 0.009, 0.026)):
            x0 = sx * (0.095 + dx)
            strand(B, 'feet', [[x0, -0.05, 0.035], [x0 + sx * dx * 0.2, -0.12, 0.022], [x0 + sx * dx * 0.3, -0.175 + 0.01 * abs(k - 1.5), 0.012]],
                   [0.017, 0.014, 0], [0.014, 0.012, 0], 'bone', fw, Z)
    # ---------------- rags, rope, pauldron, strap
    flap(B, 'loin', (0, -0.115, 0.975), (0, -0.125, 0.68), 0.09, 0.075, 0.012, 'cloth', flap_weights(S), jag=0.05)
    flap(B, 'loin', (0, 0.105, 0.975), (0, 0.11, 0.72), 0.1, 0.085, 0.012, 'cloth_d', flap_weights(S), jag=0.045)
    belt = [[0.165 * math.cos(a), 0.12 * math.sin(a), 0.985 + 0.012 * math.sin(3 * a)] for a in np.linspace(0, 2 * math.pi, 17)]
    tube(B, 'rope', belt, [0.012] * 17, 'rope', n=4, w=lambda p: {'Hips': 1.0})
    sw = lambda p: {'LeftArm': 0.55, 'LeftShoulder': 0.45}
    pad = [(x, y, z) for x, y, z in [(0.09, -0.075, 1.43), (0.09, 0.08, 1.43), (0.24, -0.085, 1.425), (0.24, 0.09, 1.425), (0.15, 0.0, 1.48),
                                    (0.2, 0.0, 1.465), (0.27, -0.06, 1.36), (0.27, 0.065, 1.36), (0.26, 0.0, 1.34)]]
    B.hull('pad', np.array(pad), 'rust', sw)
    for p in ((0.17, -0.06, 1.455), (0.17, 0.065, 1.455), (0.245, 0.0, 1.43)):
        gomo(B, 'pad', p, (0.01, 0.01, 0.008), 'metal', sw, seed=9)
    tube(B, 'strap', [[0.12, -0.085, 1.41], [0.03, -0.135, 1.27], [-0.08, -0.13, 1.12], [-0.155, -0.07, 1.0]], [0.012] * 4, 'leather', n=4, w=rig.torso)
    # ---------------- rusty sword (blade toward -Y from the grip, flat faces +-Z)
    ww = lambda p: {'Weapon': 1.0}
    o = lambda x, y, z=0.0: G + np.array([x, y, z])
    tube(B, 'sword', [o(0, 0.065), o(0, -0.07)], [0.017, 0.017], 'leather', n=5, w=ww)
    gomo(B, 'sword', o(0, 0.088), (0.026, 0.024, 0.026), 'iron', ww, seed=10, jitter=0.1)
    cbox(B, 'sword', o(0, -0.085), (0.2, 0.032, 0.036), 'iron', ch=0.008, w=ww)
    blade = [(0.024, -0.1), (-0.024, -0.1), (-0.027, -0.62), (-0.017, -SWORD + 0.05), (0.0, -SWORD), (0.017, -SWORD + 0.05), (0.027, -0.62)]
    B.hull('sword', [o(x, y, s * 0.007) for x, y in blade for s in (-1, 1)] + [o(0, y, s * 0.011) for y in (-0.12, -0.6) for s in (-1, 1)], 'rust', ww)
    for sxb in (-1, 1):
        edge = [(sxb * 0.024, -0.12), (sxb * 0.028, -0.62), (sxb * 0.018, -SWORD + 0.05), (0.0, -SWORD)]
        B.hull('sword', [o(x + sxb * 0.004, y, s * 0.004) for x, y in edge for s in (-1, 1)] +
               [o(x - sxb * 0.006, y, 0.0) for x, y in edge], 'metal', ww)
    for s in (-1, 1):
        h = B.cast(['sword'], o(0.0, -0.4, s * 0.4), np.array([0, 0, -s]))
        if h is not None:
            seg_decal(B, 'sword', ['sword'], h, (0.0, -0.18), (0.0, 0.22), 0.009, 'rust_d')
            B.decal('sword', ['sword'], (h[0] + np.array([0.012, -0.12, 0]), h[1], h[2]), blob(0.014, 5, 2), 'iron', offset=0.0015)
    tip = o(0, -SWORD)
    EXTRA_BONES[:] = [('Weapon', tuple(G), tuple(G + np.array([0, -0.25, 0])), 'RightHand'),
                      ('Cranio', tuple(SKULL_C), tuple(SKULL_C + np.array([0, 0, 0.15])), 'Head')]
    return B, dict(grip=G, sockets={'WeaponTip': ('Weapon', tuple(tip)), 'EyeSocket': ('Cranio', tuple(SKULL_C + np.array([0, -0.14, 0.0])))})


def BODY():
    return Pose(S)


# ================================================================== animation
V = dict(hip=10, knee=18, ankle=8, abd=6, lean=13, armL=8, downL=72, elbowL=26, armR=24, downR=74, elbowR=36, devR=-8, shrug=5)
BASE = hunch(V)
BASE.update(head=-6, neck=-2)
_B = Pose(S)
TIP_REST = np.array([0.0, -SWORD, 0.0])
FLOOR = -PIT_D + 0.02


def _pt(fk, side, what):
    L = 'Left' if side > 0 else 'Right'
    if what == 'hand':
        return Pose.point(fk, L + 'Hand', (side * (S['wrist_x'] + 0.085), 0.0, S['arm_z'] - 0.02))
    if what == 'knee':
        return fk[L + 'Leg'][1] + np.array([0, -0.04, -0.02])
    return fk[L + 'Foot'][1]


def reach(base, targets, names, restarts=4):
    """Solve the given params so each (side, what) point lands on its world target (hips location fixed in base)."""
    def cost(fk, p):
        return sum(100 * float(np.sum((_pt(fk, s, w) - np.asarray(t)) ** 2)) for (s, w), t in targets.items())
    p, f = solve(_B, base, names, cost, restarts=restarts)
    return p, f


ARMS = ['armL', 'downL', 'elbowL', 'twistL', 'armR', 'downR', 'elbowR', 'twistR']


def rise_keys(body):
    """Keyed rise from the pit (in place: the armature origin is the pit centre; ends RISE_OUT in front)."""
    def floor_hz(p, floor):
        q = dict(p)
        q.pop('hz', None)
        return body.ground_hz(q) + floor
    K = []
    k0 = dict(hipL=110, hipR=112, kneeL=142, kneeR=146, ankleL=36, ankleR=38, lean=42, head=34, neck=8, armL=48, armR=52, downL=82, downR=82,
              elbowL=112, elbowR=118, abdL=10, abdR=10, hy=0.05)
    k0['hz'] = floor_hz(k0, FLOOR)
    K.append((0.0, k0))
    k1 = dict(hipL=82, hipR=88, kneeL=118, kneeR=126, ankleL=30, ankleR=32, lean=26, head=-22, neck=-8, armR=8, downR=80, elbowR=14,
              armL=158, downL=84, elbowL=34, devL=10, abdL=8, abdR=8, hy=-0.05, twist=10)
    k1['hz'] = floor_hz(k1, FLOOR)
    K.append((0.72, k1))
    k2 = dict(hipL=40, hipR=44, kneeL=70, kneeR=76, ankleL=20, ankleR=22, lean=10, head=-30, neck=-10, armR=12, downR=80, elbowR=16,
              armL=172, downL=86, elbowL=10, devL=0, abdL=6, abdR=6, hy=-0.18, twist=14)
    k2['hz'] = floor_hz(k2, FLOOR)
    K.append((1.02, k2))
    k3b = dict(hipL=6, hipR=8, kneeL=12, kneeR=14, ankleL=4, ankleR=4, lean=18, head=-8, neck=-4, headYaw=18, abdL=5, abdR=5, hy=-0.46)
    k3b['hz'] = floor_hz(k3b, FLOOR)
    k3, f3 = reach(dict(k3b, armL=60, downL=60, elbowL=40, armR=60, downR=60, elbowR=40),
                   {(1, 'hand'): (0.24, -PIT_Y - 0.06, 0.02), (-1, 'hand'): (-0.24, -PIT_Y - 0.06, 0.02)}, ARMS)
    K.append((1.34, k3))
    k4b = dict(hipL=30, hipR=24, kneeL=60, kneeR=52, ankleL=10, ankleR=10, lean=46, head=-34, neck=-12, abdL=6, abdR=6, hy=-0.6, pitch=10,
               hz=-0.2 - S['hip_z'])
    k4, f4 = reach(dict(k4b, armL=40, downL=70, elbowL=40, armR=40, downR=70, elbowR=40),
                   {(1, 'hand'): (0.25, -PIT_Y - 0.24, 0.03), (-1, 'hand'): (-0.25, -PIT_Y - 0.24, 0.03)}, ARMS)
    K.append((1.66, k4))
    k5b = dict(hipL=-14, kneeL=58, ankleL=10, lean=50, head=-46, neck=-16, abdL=6, abdR=8, hy=-0.9, pitch=24, hz=0.44 - S['hip_z'])
    k5, f5 = reach(dict(k5b, hipR=100, kneeR=110, armL=50, downL=70, elbowL=30, armR=50, downR=70, elbowR=30),
                   {(1, 'hand'): (0.26, -1.3, 0.03), (-1, 'hand'): (-0.26, -1.3, 0.03), (-1, 'knee'): (-0.1, -PIT_Y - 0.18, 0.05)},
                   ARMS + ['hipR', 'kneeR'], restarts=6)
    K.append((1.98, k5))
    k6 = dict(hipL=92, hipR=84, kneeL=124, kneeR=118, ankleL=36, ankleR=34, lean=40, head=-36, neck=-12, armL=30, downL=78, elbowL=40,
              armR=36, downR=78, elbowR=46, abdL=10, abdR=12, hy=-0.98)
    k6['hz'] = floor_hz(k6, 0.0)
    K.append((2.32, k6))
    k7 = dict(BASE, hy=-RISE_OUT, head=22, headYaw=-34, neck=8, lean=20)
    k7['hz'] = floor_hz(k7, 0.0)
    K.append((2.66, k7))
    k8 = dict(BASE, hy=-RISE_OUT)
    k8['hz'] = floor_hz(k8, 0.0)
    K.append((3.0, k8))
    return [(t / 3.0, d) for t, d in K], (f3, f4, f5)


_RISE = {}


def rise(body, t):
    if 'k' not in _RISE:
        _RISE['k'], errs = rise_keys(body)
        print('RISE solve errors', [round(e, 5) for e in errs])
    return kpose(body, _RISE['k'], t, ground=None)


def idle(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(BASE)
    tw = math.exp(-((t - 0.35) / 0.05) ** 2) - 0.6 * math.exp(-((t - 0.45) / 0.06) ** 2)
    p.update(lean=BASE['lean'] + 1.8 * s, head=BASE['head'] - 1.5 * s + 10 * tw, headYaw=6 * math.sin(2 * math.pi * t + 0.6) + 28 * tw,
             shrugL=BASE['shrugL'] - 1.5 * s, shrugR=BASE['shrugR'] - 1.5 * s, armL=BASE['armL'] + 3 * c, armR=BASE['armR'] + 2 * c,
             elbowL=BASE['elbowL'] + 4 * s, kneeL=BASE['kneeL'] + 2 * s, kneeR=BASE['kneeR'] + 2 * s, roll=2 * c, side=-2 * c)
    p['hz'] = body.plant(p)
    return body.pose(p)


def walk(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(BASE)
    for sd, ph, k in (('L', 0.0, 0.62), ('R', 0.5, 0.95)):
        tt = t + ph
        p['hip' + sd] = WALK['hip'](tt) * 0.8 * k + BASE['hipL'] * 0.8
        p['knee' + sd] = WALK['knee'](tt) * (0.75 if sd == 'L' else 1.0) + BASE['kneeL'] * 0.8
        p['ankle' + sd] = WALK['ankle'](tt) * 0.8 + BASE['ankleL'] * 0.5
        p['toe' + sd] = WALK['toe'](tt)
    lag = math.cos(2 * math.pi * (t - 0.12))
    p.update(armL=BASE['armL'] - 18 * lag, armR=BASE['armR'] + 8 * lag, elbowL=BASE['elbowL'] + 10 * max(0, lag), lean=BASE['lean'] + 4,
             head=BASE['head'] - 3 + 4 * abs(s), yaw=-7 * c, twist=9 * c, roll=-5 * s, side=4 * s, headYaw=-5 * c)
    p['hz'] = body.plant(p)
    return body.pose(p)


LIMITS = {'armR': (-60, 185), 'downR': (-20, 115), 'elbowR': (2, 140), 'twistR': (-75, 75), 'devR': (-45, 45), 'wristR': (-55, 55)}


def solve_sword(base, tip_target, dir_target, names=('armR', 'downR', 'elbowR', 'twistR', 'devR', 'wristR')):
    """Right-arm pose putting the sword tip on tip_target with the blade along dir_target, inside joint limits."""
    pb = Pose(S)
    tip = G + TIP_REST
    dt = norm(np.asarray(dir_target, float))

    def cost(fk, p):
        hz = pb.plant(dict(WBASE, **p))
        c = Pose.point(fk, 'RightHand', tip) + np.array([0, 0, hz])
        d = fk['RightHand'][0] @ WEAPON_LONG
        lim = sum(max(0.0, lo - p[n]) ** 2 + max(0.0, p[n] - hi) ** 2 for n, (lo, hi) in LIMITS.items() if n in p)
        return 30 * float(np.sum((c - np.asarray(tip_target)) ** 2)) + float(np.sum((d - dt) ** 2)) + 0.002 * lim
    p, f = solve(pb, dict(base, wristR=base.get('wristR', 0.0)), list(names), cost, restarts=8, spread=30.0)
    return p


def _attack_keys():
    wind = solve_sword(dict(BASE, twist=-34, lean=6, head=-10, armL=30, downL=60, elbowL=40, hipR=18, kneeR=30, hipL=4,
                            armR=150, downR=90, elbowR=100, devR=0, twistR=0),
                       np.array([-0.34, 0.42, 2.3]), np.array([-0.06, 0.46, 0.89]))
    strike = solve_sword(dict(BASE, twist=30, lean=30, head=-26, armL=-20, downL=66, elbowL=30, hipL=38, kneeL=50, hipR=4, kneeR=22,
                              armR=80, downR=84, elbowR=12, devR=10, twistR=0),
                         np.array([0.18, -1.05, 0.5]), np.array([0.26, -0.72, -0.64]))
    follow = solve_sword(dict(BASE, twist=38, lean=34, head=-28, armL=-24, downL=64, elbowL=30, hipL=36, kneeL=46, hipR=6, kneeR=24,
                              armR=40, downR=60, elbowR=20, devR=20, twistR=0),
                         np.array([0.55, -0.62, 0.32]), np.array([0.7, -0.42, -0.58]))
    return [(0.0, BASE), (0.32, wind), (0.46, strike), (0.6, follow), (1.0, BASE)]


BASE = solve_sword(BASE, np.array([-0.2, -0.78, 0.24]), np.array([0.05, -0.55, -0.83]))
ATT = _attack_keys()
HIT = [(0.0, BASE), (0.25, dict(BASE, lean=BASE['lean'] - 20, head=BASE['head'] + 14, twist=14, armL=-16, armR=-4,
                                elbowR=BASE['elbowR'] - 16, kneeL=BASE['kneeL'] + 10, kneeR=BASE['kneeR'] + 8)), (1.0, BASE)]
DIE = [(0.0, BASE),
       (0.14, dict(BASE, lean=BASE['lean'] - 18, head=BASE['head'] + 18, twist=-14, armL=-26, downL=52, armR=-18, downR=56, elbowR=30)),
       (0.38, dict(BASE, hipL=62, hipR=66, kneeL=112, kneeR=118, ankleL=32, ankleR=34, lean=30, head=-6, armL=22, downL=74, armR=26,
                   downR=74, elbowR=40, elbowL=40)),
       (0.66, dict(BASE, pitch=56, hy=-0.2, hipL=40, hipR=44, kneeL=78, kneeR=82, lean=22, head=-24, armL=74, downL=40, elbowL=62,
                   armR=70, downR=40, elbowR=60)),
       (1.0, dict(BASE, pitch=86, hy=-0.36, hipL=10, hipR=14, kneeL=26, kneeR=32, ankleL=-22, ankleR=-22, lean=4, head=-30,
                  headYaw=36, armL=40, downL=16, elbowL=30, armR=30, downR=12, elbowR=24, abdL=10, abdR=12))]


def attack(body, t):
    return kpose(body, ATT, t)


def hit(body, t):
    return kpose(body, HIT, t)


def die(body, t):
    fn = lambda u: kpose(body, DIE, u, ground='skin')
    f2 = lambda u: drop_item(body, fn, u, 'Weapon', 0.16, 0.46, WEAPON_LONG, WEAPON_N, spin=30.0, push=0.3)
    return drop_item(body, f2, t, 'Cranio', 0.5, 0.78, np.array([0, -1.0, 0]), np.array([0, 0, 1.0]), spin=70.0, push=0.45)


CLIPS = [('Rise', rise, 90, False), ('Idle', idle, 72, True), ('Walk', walk, 32, True), ('Attack', attack, 27, False),
         ('Hit', hit, 14, False), ('Die', die, 45, False)]
EVENTS = {'Rise': {'hand_s': 0.98, 'climb_s': 1.34, 'out_s': 2.32, 'rise_out_m': RISE_OUT, 'pit_m': [2 * PIT_X, 2 * PIT_Y, PIT_D]},
          'Attack': {'hit_s': round(0.46 * 27 / 30, 3), 'range_m': 1.6}, 'Die': {'skull_s': round(0.5 * 1.5, 3)}}
