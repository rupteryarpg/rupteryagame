"""Goblins (Synty-style, top-down): Goblin (cleaver), GoblinBruto (spiked club), GoblinFacas (two daggers, spin)."""
import math
from types import SimpleNamespace
import numpy as np
from builder import Builder, Section, X, Y, Z, norm, smoothstep, mixw
from characters import Rig, LIMB_ANG, TORSO_ANG, shoe_key, build_shoe, build_leg, build_arm, build_hand, bar, rrect, star
from wizard import strand, gomo, tube_along, icosphere
from toolkit import build_head, grip_hand, grip_point, shell, Pose, interp, kpose, solve, drop_item
from wanims import WBASE
from anims import WALK, RUN, sstep

# ------------------------------------------------------------------ variants
S_G = dict(hip_z=0.50, leg_x=0.072, knee_z=0.28, ankle_x=0.078, ankle_z=0.055, ball_y=-0.075, toe_y=-0.15,
           spine_z=0.58, spine1_z=0.66, spine2_z=0.75, neck_z=0.86, head_z=0.90, head_top=1.22,
           arm_x=0.118, arm_z=0.835, elbow_x=0.31, wrist_x=0.49, hand_end=0.60)
S_K = dict(S_G, hip_z=0.53, knee_z=0.30, spine_z=0.61, spine1_z=0.69, spine2_z=0.78, neck_z=0.89, head_z=0.93,
           head_top=1.25, arm_z=0.865)
S_B = dict(hip_z=0.72, leg_x=0.13, knee_z=0.40, ankle_x=0.14, ankle_z=0.08, ball_y=-0.12, toe_y=-0.23,
           spine_z=0.84, spine1_z=0.99, spine2_z=1.16, neck_z=1.34, head_z=1.39, head_top=1.70,
           arm_x=0.27, arm_z=1.30, elbow_x=0.58, wrist_x=0.86, hand_end=1.02)
BASE_PAL = {
    'skin': '#6aa548', 'skin_d': '#4f8436', 'ear_in': '#b9866e', 'eye_y': '#ffd23a', 'eye_dark': '#1b1410',
    'mouth': '#3a1f1a', 'teeth': '#efe6cf', 'nail': '#d8c9a0', 'hair': '#2e2722', 'leather': '#7a4f2e',
    'leather_d': '#57351d', 'rags': '#8f7a5a', 'rags_d': '#6b5a40', 'rope': '#b89a62', 'metal': '#8f949a',
    'metal_d': '#5f6369', 'rust': '#9c5a32', 'bone': '#e8dcc0', 'wood': '#7a5233', 'wood_d': '#5a3b22',
    'hood': '#4a3f5c', 'hood_d': '#352c44', 'mask': '#2f2a36', 'paint': '#b8342c',
}
FLAT = {'eye_y', 'eye_dark', 'mouth'}

# head rings (z, w, df, db, yc, tilt, p) before scaling: low sloped forehead, wide jaw, big back of the skull
HEAD_GB = [(0.000, 0.050, 0.050, 0.050, 0.012, 0.000, 2.0), (0.040, 0.085, 0.094, 0.066, 0.000, -0.020, 2.6),
           (0.075, 0.096, 0.106, 0.086, 0.000, -0.010, 2.8), (0.110, 0.095, 0.100, 0.098, 0.000, 0.000, 2.8),
           (0.145, 0.093, 0.092, 0.106, 0.005, 0.000, 2.8), (0.175, 0.090, 0.082, 0.110, 0.010, 0.000, 2.7),
           (0.205, 0.084, 0.068, 0.108, 0.016, 0.000, 2.6), (0.232, 0.070, 0.050, 0.094, 0.022, 0.000, 2.4),
           (0.250, 0.045, 0.030, 0.062, 0.026, 0.000, 2.2)]
NOSE = [(0, -0.086, 0.162), (0.013, -0.088, 0.15), (-0.013, -0.088, 0.15), (0, -0.152, 0.116), (0.015, -0.14, 0.1),
        (-0.015, -0.14, 0.1), (0, -0.176, 0.088), (0, -0.162, 0.062), (0.027, -0.112, 0.074), (-0.027, -0.112, 0.074),
        (0, -0.12, 0.064)]


# ------------------------------------------------------------------ shared parts
def goblin_head(B, rig, S, sc, cfg):
    feat = dict(skin='skin', nose=NOSE, ears=False, eye=(0.05, 0.145), eye_k=cfg.get('eye_k', 1.7), eye_h=cfg.get('eye_h', 0.9),
                pupil=0.0046, sclera='eye_y', lid='skin_d', drop=0.02)
    hsec, base, hp = build_head(B, rig, S, HEAD_GB, sc, feat)
    hw = rig.bone('Head')
    for side in (1, -1):   # heavy angry brow ridge, low at the nose
        B.hull('brow', [hp(side * 0.010, -0.094, 0.164), hp(side * 0.012, -0.084, 0.152), hp(side * 0.074, -0.08, 0.19),
                        hp(side * 0.076, -0.07, 0.176), hp(side * 0.042, -0.1, 0.182), hp(side * 0.04, -0.083, 0.162),
                        hp(side * 0.03, -0.075, 0.19)], 'skin_d', hw)
        ek = cfg.get('ear', 1.0)
        e0 = hp(side * 0.086, 0.02, 0.142)
        pts = [e0, hp(side * (0.086 + 0.075 * ek), 0.04, 0.162), hp(side * (0.086 + 0.15 * ek), 0.06, 0.188 + 0.01 * ek),
               hp(side * (0.086 + 0.215 * ek), 0.078, 0.212 + 0.02 * ek)]
        o = np.array([0.0, -1.0, 0.28])
        strand(B, 'ears', pts, [0.085 * sc, 0.072 * sc, 0.044 * sc, 0], [0.024 * sc, 0.019 * sc, 0.013 * sc, 0], 'skin', hw, o)
        pin = [p + np.array([0, -0.011 * sc, 0]) for p in pts[:3]]
        pin[0] = pin[0] + np.array([side * 0.012 * sc, 0, 0])
        strand(B, 'ears', pin + [pts[3] * 0.25 + pts[2] * 0.75 + np.array([0, -0.011 * sc, 0])],
               [0.05 * sc, 0.042 * sc, 0.024 * sc, 0], [0.008 * sc, 0.008 * sc, 0.006 * sc, 0], 'ear_in', hw, o)
        if cfg.get('ring'):
            tube_along(B, 'ears', [hp(side * 0.17, 0.032, 0.148), hp(side * 0.17, 0.05, 0.148)], [0.03, 0.03], [0.03, 0.03],
                       'metal', hw, X, n=6, p=2)
    if cfg.get('mouth', True):
        hm = B.cast(['head'], hp(0, -0.3, 0.05), Y)
        grin = [(-0.078, 0.02), (-0.05, -0.008), (0.0, -0.02), (0.05, -0.008), (0.078, 0.02), (0.05, 0.008),
                (0.0, 0.004), (-0.05, 0.008)]
        B.decal('face', ['head'], hm, [(a * sc, b * sc) for a, b in grin], 'mouth', offset=0.0016)
        for x in (-0.048, -0.024, 0.0, 0.024, 0.048):
            ht = B.cast(['head'], hp(x, -0.3, 0.052 + 0.006 * (abs(x) / 0.048) ** 2), Y)
            B.decal('face', ['head'], ht, [(-0.008 * sc, 0.004 * sc), (0.008 * sc, 0.004 * sc), (0.0, -0.012 * sc)], 'teeth',
                    offset=0.0026)
        for side in (1, -1):
            f0 = hp(side * 0.05, -0.104, 0.036)
            tk = cfg.get('tusk', 1.0)
            B.hull('teeth', [f0 + np.array([dx, dy, 0]) * sc for dx in (-0.007, 0.007) for dy in (-0.006, 0.006)]
                   + [hp(side * 0.053, -0.113, 0.036 + 0.036 * tk)], 'teeth', hw)
    for k, (x, y, z, dx, dy, dz) in enumerate(cfg.get('tufts', [])):
        p0 = hp(x, y, z)
        d = norm(np.array([dx, dy, dz]))
        strand(B, 'hair', [p0 - d * 0.01, p0 + d * 0.035 * sc, p0 + d * 0.072 * sc], [0.032 * sc, 0.026 * sc, 0],
               [0.014 * sc, 0.012 * sc, 0], 'hair', hw, np.array([0, -1.0, 0.2]))
    return hsec, base, hp


def bare_foot(B, S, rig, side, k=1.0):
    SK = [shoe_key(-0.06 * k, 0.03 * k, 0.062 * k, 0.004), shoe_key(-0.046 * k, 0.04 * k, 0.09 * k, 0.004),
          shoe_key(-0.01 * k, 0.046 * k, 0.094 * k, 0.004), shoe_key(0.045 * k, 0.056 * k, 0.062 * k, 0.004),
          shoe_key(0.105 * k, 0.064 * k, 0.046 * k, 0.004), shoe_key(0.15 * k, 0.06 * k, 0.036 * k, 0.004),
          shoe_key(0.172 * k, 0.05 * k, 0.026 * k, 0.004)]
    SO = [shoe_key(-0.058 * k, 0.028 * k, 0.008, 0.0, 6), shoe_key(0.0, 0.044 * k, 0.008, 0.0, 6),
          shoe_key(0.1 * k, 0.06 * k, 0.008, 0.0, 6), shoe_key(0.165 * k, 0.05 * k, 0.008, 0.0, 6)]
    build_shoe(B, S, rig, side, SK, 'skin', SO, 'skin_d')
    sw = rig.shoe(side)
    ax = side * S['ankle_x']
    for i, dx in enumerate((-0.036, 0.0, 0.036)):
        c = np.array([ax + dx * k, -0.168 * k - (0.008 * k if i == 1 else 0.0), 0.022 * k])
        gomo(B, 'feet', c, np.array([0.021, 0.028, 0.02]) * k, 'skin', sw, seed=40 + i + (3 if side < 0 else 0), jitter=0.06)
        B.box('feet', c + np.array([0, -0.022 * k, 0.008 * k]), (0.022 * k, 0.012 * k, 0.012 * k), 'nail', sw)


def legs(B, S, rig, keys, zs, ts, cols):
    for side in (1, -1):
        build_leg(B, S, rig, side, keys, zs, ts, cols)


def arms(B, S, rig, keys, ss, ts, cols):
    secs = {}
    for side in (1, -1):
        secs[side] = build_arm(B, S, rig, side, keys, ss, ts, cols, 'skin')
    return secs


def flap(B, part, top_c, bot_c, w_top, w_bot, th, color, wfn, jag=0.0):
    """Hanging cloth flap (front/back loincloth): a thin slab from top_c to bot_c."""
    pts = []
    for c, w in ((np.asarray(top_c, float), w_top), (np.asarray(bot_c, float), w_bot)):
        for sx in (-1, 1):
            for sy in (-1, 1):
                pts.append(c + np.array([sx * w, sy * th / 2, 0]))
    B.hull(part, pts, color, wfn)
    if jag:
        c = np.asarray(bot_c, float)
        for sx in (-0.6, 0.0, 0.6):
            tri = [c + np.array([sx * w_bot - 0.022, s * th / 2, 0.004]) for s in (-1, 1)] + \
                  [c + np.array([sx * w_bot + 0.022, s * th / 2, 0.004]) for s in (-1, 1)] + [c + np.array([sx * w_bot, 0, -jag])]
            B.hull(part, tri, color, wfn)


def flap_weights(S, front=True):
    def w(p):
        k = smoothstep(S['hip_z'] + 0.02, S['hip_z'] - 0.16, p[2])
        return mixw(({'Hips': 1.0}, 1 - 0.7 * k), ({'LeftUpLeg': 1.0}, 0.35 * k), ({'RightUpLeg': 1.0}, 0.35 * k))
    return w


def strap_band(B, part, targets, pts_z_phi, width, color, wfn, thick=0.008):
    """Strap across the torso: overlapping projected decals oriented along the path."""
    hits = [B.cast_radial(targets, z, phi) for z, phi in pts_z_phi]
    hits = [h for h in hits if h is not None]
    for a, b in zip(hits[:-1], hits[1:]):
        P = (a[0] + b[0]) / 2
        d = b[0] - a[0]
        L = np.linalg.norm(d)
        hm = (P, norm(a[1] + b[1]), a[2])
        B.decal(part, targets, hm, [(-width / 2, -L * 0.62), (width / 2, -L * 0.62), (width / 2, L * 0.62), (-width / 2, L * 0.62)],
                color, offset=0.002, thick=thick, up=norm(d), wfn=wfn)
    return hits


# ------------------------------------------------------------------ weapons (rest: handle along Y through the fist,
# business end toward -Y = thumb side)
def cleaver(B, G, bone='Weapon', k=1.0, side=-1):
    w = lambda p: {bone: 1.0}
    o = lambda dx, dy, dz=0.0: G + np.array([side * -dx, dy, dz]) * k
    tube_along(B, 'weapon', [o(0, 0.075), o(0, -0.05)], [0.03, 0.03], [0.03, 0.03], 'wood', w, X, n=6, p=2)
    for y in (0.045, 0.0, -0.035):
        tube_along(B, 'weapon', [o(0, y + 0.01), o(0, y - 0.01)], [0.036, 0.036], [0.036, 0.036], 'leather_d', w, X, n=6, p=2)
    blade = [(0.012, -0.05), (-0.03, -0.055), (-0.105, -0.07), (-0.118, -0.24), (-0.1, -0.29), (0.01, -0.28)]
    th = 0.012 * k
    B.hull('weapon', [o(x, y, s * th / 2) for x, y in blade for s in (-1, 1)], 'rust', w)
    edge = [(-0.105, -0.07), (-0.118, -0.24), (-0.1, -0.29), (-0.088, -0.285), (-0.104, -0.24), (-0.093, -0.075)]
    B.hull('weapon', [o(x - 0.004, y, s * (th / 2 + 0.0015)) for x, y in edge for s in (-1, 1)], 'metal', w)
    for s in (-1, 1):
        B.decal('weapon', ['weapon'], (o(-0.01, -0.24, s * th / 2), np.array([0, 0, s * 1.0]), {bone: 1.0}),
                [(0.012 * math.cos(a) * k, 0.012 * math.sin(a) * k) for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)],
                'metal_d', offset=0.0015)
    return o(-0.06, -0.24)


def club(B, G, bone='Weapon', k=1.0):
    w = lambda p: {bone: 1.0}
    o = lambda dy, dx=0.0, dz=0.0: G + np.array([dx, dy, dz]) * k
    tube_along(B, 'weapon', [o(0.14), o(0.0), o(-0.3)], [0.07, 0.068, 0.076], [0.07, 0.068, 0.076], 'wood', w, X, n=7, p=2)
    tube_along(B, 'weapon', [o(0.15), o(0.11)], [0.09, 0.09], [0.09, 0.09], 'leather_d', w, X, n=7, p=2)
    ys = [-0.3, -0.42, -0.58, -0.74, -0.86, -0.9]
    rs = [0.08, 0.12, 0.155, 0.165, 0.14, 0.08]
    tube_along(B, 'weapon', [o(y) for y in ys], [2 * r for r in rs], [2 * r for r in rs], 'wood_d', w, X, n=8, p=2.2)
    tube_along(B, 'weapon', [o(-0.5), o(-0.56)], [0.3, 0.31], [0.3, 0.31], 'metal_d', w, X, n=8, p=2.2)
    rng = np.random.default_rng(7)
    for i in range(14):
        y = -0.46 - 0.4 * (i % 7) / 6.0 - rng.uniform(0, 0.02)
        a = i * 2.39996
        r = float(np.interp(-y, [-ys[0] for _ in [0]] + [0.42, 0.58, 0.74, 0.86], [0.08, 0.12, 0.155, 0.165, 0.14]))
        dirv = np.array([math.cos(a), 0.0, math.sin(a)])
        base = o(y) + dirv * r * k * 0.92
        t1 = np.array([0, 1.0, 0])
        t2 = np.cross(dirv, t1)
        bw = 0.032 * k
        B.hull('weapon', [base + t1 * bw + t2 * bw, base + t1 * bw - t2 * bw, base - t1 * bw + t2 * bw, base - t1 * bw - t2 * bw,
                          base + dirv * 0.09 * k], 'metal', w)
    return o(-0.75)


def dagger(B, G, bone, side, reverse=False, k=1.0):
    w = lambda p: {bone: 1.0}
    sgn = 1.0 if reverse else -1.0     # blade toward -Y (hammer grip) or +Y (reverse grip)
    o = lambda dx, dy, dz=0.0: G + np.array([side * dx, sgn * dy, dz]) * k
    tube_along(B, 'weapon', [o(0, -0.07), o(0, 0.055)], [0.026, 0.026], [0.026, 0.026], 'leather_d', w, X, n=6, p=2)
    B.hull('weapon', [o(0, -0.085, 0), o(0.012, -0.075, 0.012), o(-0.012, -0.075, 0.012), o(0.012, -0.075, -0.012),
                      o(-0.012, -0.075, -0.012)], 'metal_d', w)
    bar(B, 'weapon', o(-0.05, 0.062), o(0.05, 0.062), (0.016 * k, 0.018 * k), 'metal_d', w)
    blade = [(-0.022, 0.07), (0.022, 0.07), (0.026, 0.13), (0.016, 0.21), (0.0, 0.27), (-0.012, 0.21), (-0.02, 0.13)]
    B.hull('weapon', [o(x, y, s * 0.004) for x, y in blade for s in (-1, 1)] + [o(0, 0.12, s * 0.007) for s in (-1, 1)],
           'metal', w)
    return o(0.0, 0.27)


# ------------------------------------------------------------------ bodies
def build_common():
    S = S_G
    B, rig = Builder(), Rig(S)
    T = [(0.42, 0.055, 0.05, 0.05, 0, 0, 2.4), (0.47, 0.112, 0.074, 0.074, 0, 0, 2.5), (0.53, 0.126, 0.098, 0.08, 0, 0.012, 2.6),
         (0.60, 0.142, 0.134, 0.078, 0, 0.026, 2.6), (0.67, 0.134, 0.118, 0.078, 0, 0.016, 2.6), (0.74, 0.122, 0.084, 0.084, 0, 0, 2.6),
         (0.80, 0.13, 0.074, 0.09, 0, -0.008, 2.6), (0.845, 0.12, 0.062, 0.082, 0, -0.012, 2.6), (0.875, 0.05, 0.04, 0.046, 0, -0.008, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, lambda i, j: 'rags' if i <= 1 else 'skin', rig.torso, cap0='rags', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.03, 0.05, 0.045, 0.05, 0, -0.006, 2.2), (S['head_z'] + 0.02, 0.048, 0.044, 0.048, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.03, S['head_z'] + 0.02], LIMB_ANG, 'skin', rig.torso)
    h = B.cast_radial(['torso'], 0.585, 0)
    B.decal('torso', ['torso'], h, [(0.006 * math.cos(a), 0.008 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)],
            'skin_d', offset=0.001)
    shell(B, 'vest', tsec, [0.62, 0.68, 0.74, 0.79, 0.835, 0.868], [0.013, 0.014, 0.014, 0.014, 0.013, 0.012],
          [62, 58, 52, 46, 40, 36], 'leather', rig.torso, edge='leather_d', jag=0.03)
    for z, phi in ((0.79, 120), (0.7, -150), (0.74, 160)):
        h = B.cast_radial(['vest'], z, phi)
        B.decal('vest', ['vest'], h, rrect(0.05, 0.04, 0.3), 'rags', offset=0.001, thick=0.003)
    B.loft('belt', tsec, [0.49, 0.525], TORSO_ANG, 'rope', rig.torso, ts=0.011)
    h = B.cast_radial(['belt'], 0.507, 18)
    if h is not None:
        H, N, _ = h
        for dx in (-0.03, 0.03):
            gomo(B, 'belt', H + N * 0.012 + np.array([dx, 0, 0]), (0.014, 0.012, 0.014), 'bone', rig.torso, seed=3)
        bar(B, 'belt', H + N * 0.012 + np.array([-0.03, 0, 0]), H + N * 0.012 + np.array([0.03, 0, 0]), (0.012, 0.012), 'bone', rig.torso)
    flap(B, 'loin', (0, -0.1, 0.5), (0, -0.09, 0.34), 0.068, 0.058, 0.012, 'rags', flap_weights(S), jag=0.03)
    flap(B, 'loin', (0, 0.085, 0.5), (0, 0.078, 0.36), 0.075, 0.062, 0.012, 'rags_d', flap_weights(S), jag=0.025)
    A = [(0.07, 0.05, 0.05, 0.05, 0, 0, 2.4), (0.13, 0.048, 0.046, 0.046, 0, 0, 2.4), (0.21, 0.042, 0.042, 0.042, 0, 0, 2.4),
         (0.31, 0.034, 0.036, 0.036, 0, 0, 2.4), (0.38, 0.04, 0.041, 0.04, 0, 0, 2.4), (0.45, 0.033, 0.034, 0.034, 0, 0, 2.4),
         (0.50, 0.028, 0.03, 0.03, 0, 0, 2.4)]
    arms(B, S, rig, A, [0.07, 0.13, 0.21, 0.31, 0.36, 0.36, 0.44, 0.44, 0.5], [0, 0, 0, 0, 0, 0.009, 0.009, 0, 0],
         ['skin', 'skin', 'skin', 'skin', 'rags', 'rags', 'rags', 'skin'])
    sw = {'LeftArm': 0.55, 'LeftShoulder': 0.45}
    B.hull('pad', [np.array([x, y, z]) for x, y, z in
                   [(0.07, -0.06, 0.86), (0.07, 0.07, 0.86), (0.2, -0.07, 0.855), (0.2, 0.075, 0.855), (0.12, 0.0, 0.905),
                    (0.17, 0.0, 0.89), (0.225, -0.05, 0.8), (0.225, 0.055, 0.8), (0.21, 0.0, 0.78)]], 'leather', lambda p: sw)
    B.hull('pad', [np.array([x, y, z]) for x, y, z in
                   [(0.115, -0.012, 0.9), (0.135, -0.012, 0.9), (0.115, 0.012, 0.9), (0.135, 0.012, 0.9), (0.125, 0.0, 0.94)]],
           'bone', lambda p: sw)
    build_hand(B, S, rig, 1, 'skin', k=1.35)
    G = grip_hand(B, rig, S, -1, 'skin', k=1.35)
    tip = cleaver(B, G)
    LK = [(0.52, 0.068, 0.07, 0.07, 0, 0, 2.4), (0.45, 0.063, 0.064, 0.066, 0, 0, 2.4), (0.37, 0.052, 0.052, 0.054, 0, 0, 2.4),
          (0.30, 0.045, 0.05, 0.046, 0, 0.004, 2.4), (0.27, 0.047, 0.054, 0.046, 0, 0.006, 2.4), (0.2, 0.04, 0.042, 0.046, 0, 0, 2.4),
          (0.12, 0.032, 0.034, 0.036, 0, 0, 2.4), (0.07, 0.03, 0.03, 0.032, 0, 0, 2.4)]
    legs(B, S, rig, LK, [0.52, 0.45, 0.39, 0.39, 0.37, 0.37, 0.30, 0.25, 0.18, 0.11, 0.07],
         [0.012, 0.012, 0.012, 0.022, 0.022, 0.0, 0, 0, 0, 0, 0],
         ['rags', 'rags', 'rags_d', 'rags_d', 'rags_d', 'skin', 'skin', 'skin', 'skin', 'skin'])
    for side in (1, -1):
        bare_foot(B, S, rig, side)
    goblin_head(B, rig, S, 1.38, dict(tufts=[(0, 0.02, 0.25, 0, -0.2, 1), (0.02, 0.05, 0.245, 0.3, 0.3, 1), (-0.025, 0.05, 0.24, -0.4, 0.4, 1)]))
    extra = [('Weapon', tuple(G), tuple(G + np.array([0, -0.2, 0])), 'RightHand')]
    return B, dict(grip=G, sockets={'WeaponTip': ('Weapon', tuple(tip))}), extra


def build_knives():
    S = S_K
    B, rig = Builder(), Rig(S)
    T = [(0.45, 0.054, 0.05, 0.05, 0, 0, 2.4), (0.5, 0.108, 0.07, 0.072, 0, 0, 2.5), (0.56, 0.114, 0.08, 0.072, 0, 0.006, 2.6),
         (0.63, 0.114, 0.088, 0.072, 0, 0.01, 2.6), (0.70, 0.114, 0.082, 0.076, 0, 0.004, 2.6), (0.77, 0.122, 0.078, 0.084, 0, 0, 2.6),
         (0.83, 0.128, 0.07, 0.088, 0, -0.008, 2.6), (0.875, 0.118, 0.06, 0.08, 0, -0.012, 2.6), (0.905, 0.05, 0.04, 0.046, 0, -0.008, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, lambda i, j: 'leather_d' if i <= 2 else ('rags' if i <= 6 else 'skin'),
           rig.torso, cap0='leather_d', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.03, 0.05, 0.045, 0.05, 0, -0.006, 2.2), (S['head_z'] + 0.02, 0.048, 0.044, 0.048, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.03, S['head_z'] + 0.02], LIMB_ANG, 'mask', rig.torso)
    B.loft('belt', tsec, [0.53, 0.565], TORSO_ANG, 'leather', rig.torso, ts=0.01)
    h = B.cast_radial(['belt'], 0.548, 0)
    B.decal('belt', ['belt'], h, rrect(0.034, 0.03, 0.3), 'metal', offset=0.001, thick=0.005)
    # bandolier with throwing knives (right shoulder -> left hip)
    path = [(0.86, -150), (0.82, -120), (0.76, -60), (0.7, -20), (0.65, 20), (0.6, 50), (0.56, 75)]
    path_b = [(0.86, -150), (0.8, -170), (0.72, 165), (0.64, 130), (0.58, 100), (0.56, 75)]
    hits = strap_band(B, 'strap', ['torso'], path, 0.04, 'leather', rig.torso)
    strap_band(B, 'strap', ['torso'], path_b, 0.04, 'leather', rig.torso)
    for h in hits[1:5]:
        H, N, _ = h
        up = norm(np.cross(N, np.array([0.6, 0, 0.8])))
        t2 = norm(np.cross(N, up))
        c = H + N * 0.012
        B.hull('strap', [c + up * a + t2 * b + N * cdep for a, b in ((-0.012, 0.03), (0.012, 0.03), (0.0, -0.075), (-0.012, 0.0), (0.012, 0.0))
                         for cdep in (-0.002, 0.003)], 'metal', rig.torso)
        B.hull('strap', [c + up * a + t2 * b + N * 0.006 for a, b in ((-0.009, 0.03), (0.009, 0.03), (-0.009, 0.062), (0.009, 0.062))]
               + [c + up * a + t2 * b + N * 0.014 for a, b in ((-0.009, 0.03), (0.009, 0.03), (-0.009, 0.062), (0.009, 0.062))],
               'leather_d', rig.torso)
    # short tattered cape over shoulders and back
    shell(B, 'cape', tsec, [0.66, 0.72, 0.78, 0.835, 0.88, 0.905], [0.018, 0.02, 0.022, 0.022, 0.02, 0.016],
          [92, 88, 82, 70, 52, 34], 'hood', rig.torso, edge='hood_d', jag=0.045)
    flap(B, 'loin', (0, -0.08, 0.53), (0, -0.074, 0.38), 0.06, 0.05, 0.012, 'hood_d', flap_weights(S), jag=0.03)
    A = [(0.07, 0.048, 0.048, 0.048, 0, 0, 2.4), (0.13, 0.045, 0.044, 0.044, 0, 0, 2.4), (0.21, 0.04, 0.04, 0.04, 0, 0, 2.4),
         (0.31, 0.033, 0.035, 0.035, 0, 0, 2.4), (0.38, 0.038, 0.039, 0.038, 0, 0, 2.4), (0.45, 0.031, 0.032, 0.032, 0, 0, 2.4),
         (0.50, 0.027, 0.029, 0.029, 0, 0, 2.4)]
    arms(B, S, rig, A, [0.07, 0.13, 0.21, 0.31, 0.34, 0.34, 0.47, 0.47, 0.5], [0.008, 0.008, 0.008, 0.0, 0, 0.01, 0.01, 0, 0],
         ['rags', 'rags', 'rags', 'skin', 'leather', 'leather', 'leather', 'skin'])
    GR = grip_hand(B, rig, S, -1, 'skin', k=1.3)
    GL = grip_hand(B, rig, S, 1, 'skin', k=1.3)
    tipR = dagger(B, GR, 'Weapon', -1)
    tipL = dagger(B, GL, 'WeaponL', 1, reverse=True)
    LK = [(0.55, 0.066, 0.068, 0.068, 0, 0, 2.4), (0.47, 0.06, 0.062, 0.064, 0, 0, 2.4), (0.39, 0.05, 0.05, 0.052, 0, 0, 2.4),
          (0.32, 0.044, 0.048, 0.045, 0, 0.004, 2.4), (0.29, 0.046, 0.052, 0.045, 0, 0.006, 2.4), (0.21, 0.04, 0.042, 0.046, 0, 0, 2.4),
          (0.12, 0.032, 0.034, 0.036, 0, 0, 2.4), (0.07, 0.03, 0.03, 0.032, 0, 0, 2.4)]
    legs(B, S, rig, LK, [0.55, 0.47, 0.39, 0.32, 0.29, 0.29, 0.13, 0.13, 0.07], [0.01, 0.01, 0.01, 0.008, 0.008, 0.016, 0.016, 0, 0],
         ['leather_d', 'leather_d', 'leather_d', 'leather_d', 'rags_d', 'rags', 'rags_d', 'skin'])
    lleg = rig.leg(1)
    hh = B.cast_radial(['leg'], 0.44, 96, axis_xy=(S['leg_x'], 0))
    if hh is not None:
        H, N, _ = hh
        Nh = norm(np.array([N[0], N[1], 0]))
        t1 = norm(np.cross(Z, Nh))
        c = H + Nh * 0.012
        B.hull('sheath', [c + t1 * a + Z * b + Nh * d for a, b, d in
                          [(-0.022, 0.06, -0.01), (0.022, 0.06, -0.01), (-0.022, 0.06, 0.012), (0.022, 0.06, 0.012),
                           (-0.016, -0.12, -0.008), (0.016, -0.12, -0.008), (0.0, -0.15, 0.002)]], 'leather', lleg)
        B.hull('sheath', [c + t1 * a + Z * b + Nh * d for a, b, d in
                          [(-0.012, 0.06, -0.004), (0.012, 0.06, -0.004), (-0.012, 0.13, -0.004), (0.012, 0.13, -0.004),
                           (-0.012, 0.06, 0.008), (0.012, 0.06, 0.008), (-0.012, 0.13, 0.008), (0.012, 0.13, 0.008)]], 'leather_d', lleg)
    for side in (1, -1):
        bare_foot(B, S, rig, side, k=0.95)
    hsec, base, hp = goblin_head(B, rig, S, 1.32, dict(mouth=False, eye_h=0.72, ring=True))
    hw = rig.bone('Head')
    sc = 1.32
    # hood: open at the face, closed on top, pointed tail at the back
    zs = [0.06, 0.1, 0.14, 0.175, 0.205, 0.232, 0.248, 0.256]
    opens = [84, 78, 70, 64, 56, 36, 12, 0]
    ts = [0.024, 0.026, 0.028, 0.028, 0.028, 0.03, 0.036, 0.04]
    rings, cents = [], []
    for z, o, t in zip(zs, opens, ts):
        ang = [o + (360 - 2 * o) * i / 14.0 for i in range(15)]
        pts, c = hsec.ring(min(z * sc, HEAD_GB[-1][0] * sc), ang, t)
        if z * sc > HEAD_GB[-1][0] * sc:
            pts = pts + np.array([0, 0, (z - HEAD_GB[-1][0]) * sc])
        rings.append(pts)
        cents.append(c)
    ids = B.loft_pts('hood', rings, cents, lambda i, j: 'hood_d' if j in (0, 13) else 'hood', hw, closed=False)
    top = hp(0, 0.03, 0.29)
    cid = B.v(top, hw(top))
    hc = hp(0, 0.0, 0.15)
    for j in range(len(ids[-1]) - 1):
        tri = [ids[-1][j], ids[-1][j + 1], cid]
        P = np.array([B.V[q] for q in tri])
        e1, e2 = P[1] - P[0], P[2] - P[0]
        if np.dot(np.cross(e1, e2), P.mean(0) - hc) < 0:
            tri = tri[::-1]
        B.f(tri, 'hood', 'hood')
    strand(B, 'hood', [hp(0, 0.09, 0.235), hp(0, 0.15, 0.2), hp(0, 0.19, 0.13), hp(0, 0.2, 0.05)],
           [0.1 * sc, 0.075 * sc, 0.045 * sc, 0], [0.05 * sc, 0.04 * sc, 0.026 * sc, 0], 'hood', hw, np.array([0, 1.0, 0.3]))
    # face mask over mouth and jaw
    mr, mc = [], []
    for z, t in ((0.0, 0.016), (0.035, 0.017), (0.07, 0.015), (0.092, 0.01)):
        pts, c = hsec.ring(z * sc, [-80 + 160 * i / 10.0 for i in range(11)], t)
        mr.append(pts)
        mc.append(c)
    B.loft_pts('mask', mr, mc, 'mask', hw, closed=False)
    extra = [('Weapon', tuple(GR), tuple(GR + np.array([0, -0.2, 0])), 'RightHand'),
             ('WeaponL', tuple(GL), tuple(GL + np.array([0, 0.2, 0])), 'LeftHand')]
    return B, dict(grip=GR, sockets={'WeaponTip': ('Weapon', tuple(tipR)), 'WeaponTipL': ('WeaponL', tuple(tipL))}), extra


def build_brute():
    S = S_B
    B, rig = Builder(), Rig(S)
    T = [(0.600, 0.10, 0.08, 0.08, 0, 0, 2.4), (0.680, 0.20, 0.13, 0.12, 0, 0, 2.5), (0.780, 0.215, 0.16, 0.12, 0, 0.02, 2.6),
         (0.890, 0.222, 0.172, 0.125, 0, 0.026, 2.6), (1.000, 0.232, 0.152, 0.13, 0, 0.012, 2.6), (1.110, 0.268, 0.142, 0.15, 0, 0.0, 2.7),
         (1.210, 0.30, 0.142, 0.17, 0, -0.01, 2.8), (1.290, 0.288, 0.122, 0.18, 0, -0.026, 2.8), (1.350, 0.2, 0.09, 0.165, 0, -0.036, 2.6),
         (1.395, 0.09, 0.07, 0.08, 0, -0.03, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, lambda i, j: 'leather_d' if i <= 1 else 'skin', rig.torso,
           cap0='leather_d', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.04, 0.09, 0.07, 0.09, 0, -0.02, 2.2), (S['head_z'] + 0.03, 0.07, 0.062, 0.07, 0, -0.012, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.04, S['head_z'] + 0.03], LIMB_ANG, 'skin', rig.torso)
    for side in (1, -1):     # pec + ab blocks (darker skin) and war paint
        h = B.cast_radial(['torso'], 1.18, side * 30)
        B.decal('torso', ['torso'], h, rrect(0.17, 0.11, 0.35), 'skin_d', offset=0.0012, thick=0.006)
        for z in (1.02, 0.93):
            h = B.cast_radial(['torso'], z, side * 16)
            B.decal('torso', ['torso'], h, rrect(0.07, 0.065, 0.4), 'skin_d', offset=0.0012, thick=0.004)
        h = B.cast_radial(['torso'], 1.14, side * 62)
        B.decal('torso', ['torso'], h, [(-0.05, 0.03), (0.05, 0.0), (0.05, -0.02), (-0.05, 0.01)], 'paint', offset=0.0022)
    # harness strap (left shoulder -> right hip) with skull buckle
    path = [(1.30, 150), (1.27, 120), (1.19, 60), (1.10, 20), (1.00, -20), (0.90, -50), (0.80, -80)]
    hits = strap_band(B, 'strap', ['torso'], path, 0.07, 'leather', rig.torso, thick=0.012)
    strap_band(B, 'strap', ['torso'], [(1.30, 150), (1.22, 170), (1.09, -165), (0.96, -130), (0.84, -100), (0.80, -80)], 0.07,
               'leather', rig.torso, thick=0.012)
    h = B.cast_radial(['torso'], 1.08, 6)
    if h is not None:
        H, N, _ = h
        c = H + N * 0.035
        sk = icosphere(1) * np.array([0.05, 0.035, 0.055]) + c
        B.hull('strap', sk, 'bone', rig.torso)
        B.hull('strap', [c + np.array([dx, -0.02, -0.04]) for dx in (-0.03, 0.03)] + [c + np.array([dx, 0.01, -0.07]) for dx in (-0.025, 0.025)]
               + [c + np.array([dx, -0.01, -0.075]) for dx in (-0.022, 0.022)], 'bone', rig.torso)
        hs = B.cast(['strap'], c + np.array([0, -0.4, 0.012]), Y)
        if hs is not None:
            for dx in (-0.019, 0.019):
                B.decal('strap', ['strap'], (hs[0] + np.array([dx, 0, 0]), hs[1], hs[2]),
                        [(0.011 * math.cos(a), 0.011 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)],
                        'mouth', offset=0.002)
    # kilt with metal plates
    kw = lambda p: mixw((rig.torso(p), 1 - smoothstep(0.72, 0.54, p[2])),
                        ({'Hips': 0.4, 'LeftUpLeg': 0.3, 'RightUpLeg': 0.3}, smoothstep(0.72, 0.54, p[2])))
    shell(B, 'kilt', tsec, [0.54, 0.6, 0.66, 0.72, 0.77], [0.05, 0.04, 0.03, 0.022, 0.018], [0] * 5, 'leather', kw,
          hem='leather_d', jag=0.05, closed_front=True)
    for phi in (-150, -90, -30, 30, 90, 150, 180):
        h = B.cast_radial(['kilt'], 0.63, phi)
        B.decal('kilt', ['kilt'], h, rrect(0.075, 0.1, 0.25), 'metal', offset=0.0015, thick=0.006)
    B.loft('belt', tsec, [0.74, 0.8], TORSO_ANG, 'leather_d', rig.torso, ts=0.03)
    h = B.cast_radial(['belt'], 0.77, 0)
    B.decal('belt', ['belt'], h, rrect(0.09, 0.075, 0.3), 'metal', offset=0.001, thick=0.01)
    A = [(0.16, 0.11, 0.105, 0.105, 0, 0, 2.5), (0.27, 0.1, 0.098, 0.096, 0, 0, 2.5), (0.40, 0.092, 0.09, 0.088, 0, 0, 2.5),
         (0.53, 0.074, 0.074, 0.074, 0, 0, 2.5), (0.60, 0.078, 0.08, 0.076, 0, 0, 2.5), (0.70, 0.086, 0.084, 0.082, 0, 0, 2.5),
         (0.82, 0.07, 0.066, 0.066, 0, 0, 2.5), (0.87, 0.06, 0.058, 0.058, 0, 0, 2.5)]
    secs = arms(B, S, rig, A, [0.16, 0.27, 0.40, 0.53, 0.62, 0.62, 0.86, 0.86, 0.87], [0, 0, 0, 0, 0, 0.016, 0.016, 0, 0],
                ['skin', 'skin', 'skin', 'skin', 'leather', 'leather', 'leather', 'skin'])
    for side in (1, -1):
        for s in (0.68, 0.79):
            for ang in (0, 90, 180, 270):
                a = math.radians(ang + 45)
                c = np.array([side * (S['wrist_x'] - (0.86 - s)), 0, S['arm_z']]) + np.array([0, -math.cos(a), math.sin(a)]) * 0.1
                B.box('bracer', c, (0.022, 0.022, 0.022), 'metal', rig.arm(side))
    # spiked left pauldron
    pw = lambda p: {'LeftArm': 0.6, 'LeftShoulder': 0.4}
    dome = []
    for zz, rr in ((0.0, 0.17), (0.05, 0.155), (0.1, 0.12), (0.135, 0.07)):
        for a in np.linspace(0, 2 * math.pi, 10, endpoint=False):
            dome.append(np.array([0.33 + rr * math.cos(a) * 0.95, rr * math.sin(a) * 1.05, 1.27 + zz]))
    B.hull('pad', dome, 'metal', pw)
    B.hull('pad', [np.array([0.33 + 0.176 * math.cos(a), 0.18 * math.sin(a), 1.27 + dz]) for a in np.linspace(0, 2 * math.pi, 10, endpoint=False)
                   for dz in (-0.03, 0.012)], 'metal_d', pw)
    for i, (x, y) in enumerate(((0.3, 0.0), (0.38, -0.07), (0.38, 0.08))):
        b = np.array([x, y, 1.27 + (0.13 if i == 0 else 0.09)])
        d = norm(b - np.array([0.33, 0, 1.24]))
        t1 = norm(np.cross(d, X if abs(d[0]) < 0.9 else Y))
        t2 = np.cross(d, t1)
        B.hull('pad', [b + t1 * 0.03 + t2 * 0.03, b - t1 * 0.03 + t2 * 0.03, b + t1 * 0.03 - t2 * 0.03, b - t1 * 0.03 - t2 * 0.03,
                       b + d * (0.13 if i == 0 else 0.1)], 'bone', pw)
    build_hand(B, S, rig, 1, 'skin', k=1.75)
    G = grip_hand(B, rig, S, -1, 'skin', k=1.75)
    tip = club(B, G, k=1.0)
    LK = [(0.76, 0.13, 0.13, 0.13, 0, 0, 2.5), (0.64, 0.13, 0.125, 0.13, 0, 0, 2.5), (0.51, 0.105, 0.105, 0.11, 0, 0, 2.5),
          (0.41, 0.088, 0.09, 0.09, 0, 0.004, 2.5), (0.37, 0.094, 0.1, 0.09, 0, 0.008, 2.5), (0.28, 0.09, 0.088, 0.1, 0, 0, 2.5),
          (0.17, 0.07, 0.07, 0.075, 0, 0, 2.5), (0.10, 0.06, 0.06, 0.062, 0, 0, 2.5)]
    legs(B, S, rig, LK, [0.76, 0.64, 0.51, 0.41, 0.37, 0.30, 0.30, 0.18, 0.18, 0.10],
         [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.014, 0.014, 0.0, 0.0],
         ['skin', 'skin', 'skin', 'skin', 'skin', 'rags', 'rags', 'rags', 'skin'])
    for side in (1, -1):
        bare_foot(B, S, rig, side, k=1.45)
    goblin_head(B, rig, S, 1.24, dict(ear=0.78, tusk=1.5, eye_h=0.62, eye_k=1.45,
                                      tufts=[(0, 0.03, 0.25, 0, 0.1, 1), (0, 0.07, 0.24, 0, 0.5, 1)]))
    extra = [('Weapon', tuple(G), tuple(G + np.array([0, -0.3, 0])), 'RightHand')]
    return B, dict(grip=G, sockets={'WeaponTip': ('Weapon', tuple(tip))}), extra


# ------------------------------------------------------------------ animation
WEAPON_LONG = np.array([0, -1.0, 0])     # rest: from the grip toward the business end
WEAPON_N = np.array([0, 0, 1.0])


def solve_weapon(S, k, base, tip_rest, tip_target, dir_target, names=('armR', 'downR', 'elbowR', 'twistR', 'devR')):
    """Right-arm pose that puts the held weapon's point tip_rest (relative to the grip) at tip_target with the weapon's
    long axis along dir_target (hips grounded by the legs)."""
    pb = Pose(S)
    tip = grip_point(S, -1, k) + np.asarray(tip_rest, float)
    dt = norm(np.asarray(dir_target, float))

    def cost(fk, p):
        hz = pb.plant(dict(WBASE, **p))
        c = Pose.point(fk, 'RightHand', tip) + np.array([0, 0, hz])
        d = fk['RightHand'][0] @ WEAPON_LONG
        return 30 * float(np.sum((c - tip_target) ** 2)) + float(np.sum((d - dt) ** 2))
    p, f = solve(pb, base, list(names), cost, restarts=5)
    return p


def hunch(v):
    return dict(hipL=v['hip'], hipR=v['hip'], kneeL=v['knee'], kneeR=v['knee'], ankleL=v['ankle'], ankleR=v['ankle'],
                abdL=v['abd'], abdR=v['abd'], lean=v['lean'], head=-v['lean'] * 0.85, neck=-v['lean'] * 0.15,
                armL=v['armL'], downL=v['downL'], elbowL=v['elbowL'], armR=v['armR'], downR=v['downR'], elbowR=v['elbowR'],
                devR=v.get('devR', 0), twistR=v.get('twistR', 0), devL=v.get('devL', 0), twistL=v.get('twistL', 0),
                shrugL=v.get('shrug', 0), shrugR=v.get('shrug', 0))


V = {
    'Goblin': dict(hip=16, knee=30, ankle=12, abd=8, lean=27, armL=12, downL=70, elbowL=30, armR=26, downR=72, elbowR=58,
                   devR=-10, shrug=6, stride=0.85),
    'GoblinFacas': dict(hip=20, knee=36, ankle=14, abd=10, lean=28, armL=30, downL=66, elbowL=62, twistL=-20, armR=30,
                        downR=66, elbowR=62, shrug=4, stride=0.9),
    'GoblinBruto': dict(hip=12, knee=22, ankle=8, abd=7, lean=22, armL=14, downL=74, elbowL=24, armR=18, downR=76,
                        elbowR=30, devR=0, shrug=8, stride=0.8),
}


def make_clips(name):
    v = V[name]
    base = hunch(v)
    bulky = name == 'GoblinBruto'

    def idle(body, t):
        c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
        p = dict(base)
        p.update(lean=base['lean'] + 1.6 * s, head=base['head'] - 1.2 * s + 3 * math.sin(4 * math.pi * t) * (0.4 if bulky else 1),
                 headYaw=(5 if bulky else 9) * math.sin(2 * math.pi * t + 0.6), shrugL=base['shrugL'] - 1.5 * s,
                 shrugR=base['shrugR'] - 1.5 * s, armL=base['armL'] + 2 * c, armR=base['armR'] + 2 * c,
                 elbowR=base['elbowR'] + 3 * s, kneeL=base['kneeL'] + 2 * s, kneeR=base['kneeR'] + 2 * s, roll=1.5 * c, side=-1.5 * c)
        p['hz'] = body.plant(p)
        return body.pose(p)

    def loco(body, t, curves, k_hip, k_knee, lean_add, arm_sw, run):
        c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
        p = dict(base)
        for sd, ph in (('L', 0.0), ('R', 0.5)):
            tt = t + ph
            p['hip' + sd] = curves['hip'](tt) * v['stride'] + base['hipL'] * k_hip
            p['knee' + sd] = curves['knee'](tt) + base['kneeL'] * k_knee
            p['ankle' + sd] = curves['ankle'](tt) + base['ankleL'] * 0.5
            p['toe' + sd] = curves['toe'](tt)
        p.update(armL=base['armL'] - arm_sw * c, armR=base['armR'] + arm_sw * 0.7 * c, lean=base['lean'] + lean_add,
                 head=base['head'] - lean_add * 0.8, yaw=-(7 if run else 6) * c, twist=(12 if run else 8) * c, roll=-3 * s,
                 side=2 * s, headYaw=-3 * c)
        if run:
            p.update(elbowL=base['elbowL'] + 40, elbowR=base['elbowR'] + 20, downL=base['downL'] + 6)
        p['hz'] = body.plant(p) + (0.02 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2 if run else 0.0)
        return body.pose(p)

    def walk(body, t):
        return loco(body, t, WALK, 0.8, 0.8, 2, 20 if not bulky else 14, False)

    def run(body, t):
        return loco(body, t, RUN, 0.4, 0.5, 12, 34 if not bulky else 24, True)

    if name == 'Goblin':
        wind = solve_weapon(S_G, 1.35, dict(base, twist=-30, lean=10, head=-8, armL=40, downL=60, elbowL=40, hipR=22, kneeR=36,
                                            armR=150, downR=96, elbowR=96, devR=10, twistR=-10),
                            np.array([-0.06, -0.24, 0]), np.array([-0.2, 0.16, 1.22]), np.array([0.05, 0.55, 0.83]))
        strike = solve_weapon(S_G, 1.35, dict(base, twist=28, lean=34, head=-30, armL=-20, downL=66, elbowL=30, hipL=40,
                                              kneeL=54, hipR=4, kneeR=24, armR=80, downR=84, elbowR=10, devR=20, twistR=0),
                              np.array([-0.06, -0.24, 0]), np.array([-0.04, -0.66, 0.6]), np.array([0.12, -0.72, -0.68]))
        follow = solve_weapon(S_G, 1.35, dict(base, twist=36, lean=38, head=-32, armL=-24, downL=64, elbowL=30, hipL=38,
                                              kneeL=50, hipR=6, kneeR=26, armR=40, downR=60, elbowR=20, devR=40, twistR=0),
                              np.array([-0.06, -0.24, 0]), np.array([0.2, -0.46, 0.36]), np.array([0.62, -0.36, -0.7]))
        ATT = [(0.0, base), (0.3, wind), (0.44, strike), (0.58, follow), (1.0, base)]
        att_frames, att_ev = 22, {'hit_s': round(0.44 * 22 / 30, 3), 'range_m': 1.3}
        attack = lambda body, t: kpose(body, ATT, t)
    elif name == 'GoblinBruto':
        pb = Pose(S_B)
        Gb = grip_point(S_B, -1, 1.75)
        head_c = Gb + np.array([0, -0.74, 0])
        slam0 = dict(base, armR=48, downR=92, elbowR=4, devR=54, armL=40, downL=80, elbowL=20, lean=44, head=-36,
                     hipL=46, kneeL=62, hipR=30, kneeR=52, ankleL=20, ankleR=16)

        def slam_cost(fk, p):
            hz = pb.plant(dict(WBASE, **p))
            c = Pose.point(fk, 'RightHand', head_c) + np.array([0, 0, hz])
            d = fk['RightHand'][0] @ WEAPON_LONG
            return 50 * (c[2] - 0.2) ** 2 + 5 * (c[0] + 0.25) ** 2 + 2 * max(0.0, d[1] + 0.75) ** 2
        slam, _f = solve(pb, slam0, ['armR', 'elbowR', 'devR'], slam_cost, restarts=4)
        ATT = [(0.0, base),
               (0.42, dict(base, armR=172, downR=92, elbowR=80, devR=16, armL=150, downL=86, elbowL=70, lean=-8, head=-6,
                           twist=-6, hipL=8, kneeL=14, hipR=8, kneeR=14, shrugL=-6, shrugR=-6)),
               (0.56, slam),
               (0.68, dict(slam, armL=36, elbowL=22)),
               (1.0, base)]
        att_frames, att_ev = 36, {'impact_s': round(0.56 * 36 / 30, 3), 'range_m': 2.0}
        attack = lambda body, t: kpose(body, ATT, t)
    else:
        SPIN0 = dict(base, armR=8, downR=8, elbowR=8, devR=0, twistR=0, armL=-8, downL=8, elbowL=8, twistL=0, lean=10, head=-8,
                     hipL=24, hipR=24, kneeL=36, kneeR=36)
        ATT = [(0.0, base),
               (0.18, dict(base, yaw=-30, twist=-26, armR=70, downR=78, elbowR=96, armL=66, downL=78, elbowL=100, lean=30,
                           hipL=34, hipR=34, kneeL=56, kneeR=56)),
               (0.26, dict(SPIN0, yaw=10)),
               (0.62, dict(SPIN0, yaw=372)),
               (0.76, dict(base, yaw=360, twist=8, lean=28)),
               (1.0, dict(base, yaw=360))]

        def attack(body, t):
            p = interp(ATT, t)
            lift = 0.07 * math.sin(math.pi * min(1, max(0, (t - 0.28) / 0.3))) if 0.28 < t < 0.58 else 0.0
            p['hz'] = body.plant(p) + lift
            return body.pose(p)
        att_frames, att_ev = 27, {'spin_s': [round(0.24 * 27 / 30, 3), round(0.62 * 27 / 30, 3)], 'range_m': 1.6}

    HIT = [(0.0, base), (0.25, dict(base, lean=base['lean'] - 22, head=base['head'] + 12, twist=12, armL=-14, armR=-6,
                                    elbowR=base['elbowR'] - 20, kneeL=base['kneeL'] + 8, kneeR=base['kneeR'] + 8)), (1.0, base)]
    DIE = [(0.0, base),
           (0.16, dict(base, lean=base['lean'] - 24, head=base['head'] + 14, twist=-12, armL=-30, downL=50, armR=-24, downR=50,
                       elbowR=30, elbowL=24)),
           (0.42, dict(base, hipL=58, hipR=62, kneeL=104, kneeR=110, ankleL=30, ankleR=32, lean=34, head=-10, armL=20, downL=70,
                       armR=24, downR=70, elbowR=40, elbowL=40)),
           (0.72, dict(base, pitch=58, hy=-0.18, hipL=36, hipR=40, kneeL=70, kneeR=74, lean=20, head=-30, armL=70, downL=40,
                       elbowL=60, armR=66, downR=40, elbowR=60)),
           (1.0, dict(base, pitch=84, hy=-0.32, hipL=8, hipR=12, kneeL=24, kneeR=30, ankleL=-20, ankleR=-20, lean=4, head=-40,
                      headYaw=40, armL=40, downL=18, elbowL=30, armR=30, downR=14, elbowR=24, abdL=10, abdR=12))]
    hit = lambda body, t: kpose(body, HIT, t)

    def die(body, t):
        fn = lambda u: kpose(body, DIE, u, ground='skin')
        if name == 'GoblinFacas':
            f2 = lambda u: drop_item(body, fn, u, 'WeaponL', 0.22, 0.52, np.array([0, 1.0, 0]), WEAPON_N, spin=-40.0, push=0.3)
            return drop_item(body, f2, t, 'Weapon', 0.18, 0.5, WEAPON_LONG, WEAPON_N, spin=40.0, push=0.3)
        return drop_item(body, fn, t, 'Weapon', 0.18, 0.5, WEAPON_LONG, WEAPON_N, spin=35.0, push=0.35 if bulky else 0.25)

    T = {'Goblin': (48, 21, 14, 12, 33), 'GoblinFacas': (42, 19, 13, 12, 33), 'GoblinBruto': (72, 33, 22, 14, 40)}[name]
    clips = [('Idle', idle, T[0], True), ('Walk', walk, T[1], True), ('Run', run, T[2], True),
             ('Attack', attack, att_frames, False), ('Hit', hit, T[3], False), ('Die', die, T[4], False)]
    return clips, {'Attack': att_ev}


BUILDERS = {'Goblin': (build_common, S_G, {}), 'GoblinFacas': (build_knives, S_K, {'skin': '#8db04e', 'skin_d': '#6c8f38'}),
            'GoblinBruto': (build_brute, S_B, {'skin': '#4b7d3a', 'skin_d': '#365e29', 'eye_y': '#ff5a3c', 'ear_in': '#9c6a58'})}


def get(name):
    fn, S, pal = BUILDERS[name]
    ns = SimpleNamespace(NAME=name, S=S, PAL=dict(BASE_PAL, **pal), FLAT=FLAT, GLOW={}, EXTRA_BONES=[])

    def build():
        B, info, extra = fn()
        ns.EXTRA_BONES[:] = extra
        return B, info
    ns.build = build
    ns.BODY = lambda: Pose(S)
    ns.CLIPS, ns.EVENTS = make_clips(name)
    return ns
