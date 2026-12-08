"""Synty-style wizard for a top-down game.

Applies the DEX study: sculpted solid hair/beard (faceted lobes + prismatic strands with a fold, U-shaped
beard with a separate moustache), big head / broad shoulders / mitten hands with thumb / thick-soled boots,
layered clothing with steps and contrasting trims, 3-4 colour blocks + accent, ramp shading in the texture.
Top-down reads: wide hat brim, light top faces, glowing orb, staff silhouette.
"""
import numpy as np
from builder import Builder, Section, X, Y, Z, norm, smoothstep, chain_weights, mixw, sgnpow
from characters import (Rig, skeleton, LIMB_ANG, TORSO_ANG, HEAD_ANG, mid_ang, shoe_key, build_shoe, build_leg,
                        build_arm, build_hand, bar, rrect, star, side_name, surface_box)

WPAL = {
    'skin': '#e2ae8a', 'skin_line': '#c08668', 'beard': '#e9e5dc', 'hair': '#dcd7cd',
    'eye_white': '#f2eee6', 'eye_dark': '#1d1612',
    'robe': '#2f56b3', 'robe_in': '#1d3470', 'cape': '#6b3f9e', 'gold': '#e8be4d',
    'tunic': '#e8dcc2', 'trousers': '#3f3a4b', 'leather': '#7a4e2c', 'boot': '#4a2e1e', 'sole': '#2a221c',
    'wood': '#7c5434', 'wood_d': '#573922', 'potion': '#4fc487', 'cork': '#b38b5b',
    'orb': '#ffb347',
}
FLAT = {'eye_white', 'eye_dark', 'orb'}

S = dict(hip_z=0.92, leg_x=0.094, knee_z=0.50, ankle_x=0.10, ankle_z=0.09, ball_y=-0.10, toe_y=-0.175,
         spine_z=1.03, spine1_z=1.15, spine2_z=1.28, neck_z=1.455, head_z=1.535, head_top=1.86,
         arm_x=0.172, arm_z=1.415, elbow_x=0.445, wrist_x=0.685, hand_end=0.815)

HEAD_W = [(0.000, 0.050, 0.050, 0.054, 0.010, 0.000, 2.0),
          (0.048, 0.070, 0.084, 0.064, 0.000, -0.022, 2.4),
          (0.085, 0.084, 0.098, 0.086, 0.000, -0.010, 2.7),
          (0.125, 0.089, 0.101, 0.098, 0.000, 0.000, 2.8),
          (0.160, 0.090, 0.099, 0.104, 0.000, 0.000, 2.8),
          (0.192, 0.089, 0.101, 0.106, 0.000, 0.000, 2.8),
          (0.222, 0.083, 0.089, 0.100, 0.003, 0.000, 2.6),
          (0.242, 0.072, 0.075, 0.090, 0.005, 0.000, 2.5),
          (0.257, 0.048, 0.046, 0.060, 0.008, 0.000, 2.3)]
HAND_K = 1.15
HEAD_SC = 1.12


# ----------------------------------------------------------------------------- sculpt primitives
def _frame(T, out):
    T = norm(T)
    Sx = np.cross(T, out)
    if np.linalg.norm(Sx) < 1e-6:
        Sx = np.cross(T, X if abs(T[0]) < 0.9 else Y)
    Sx = norm(Sx)
    return Sx, np.cross(Sx, T)


def strand(B, part, pts, ws, ts, color, wfn, out, tip=True):
    """Prismatic strand (hair lock, beard lock, claw prong): flattened hexagon section along a polyline,
    pointed tip. `out` = vector (or fn(point)) the flat face looks toward."""
    pts = [np.asarray(p, float) for p in pts]
    m = len(pts)
    nr = m - 1 if tip else m
    rings, cents = [], []
    for i in range(nr):
        if i == 0:
            T = pts[1] - pts[0]
        else:
            T = norm(pts[i + 1] - pts[i]) + norm(pts[i] - pts[i - 1]) if i + 1 < m else pts[i] - pts[i - 1]
        o = out(pts[i]) if callable(out) else np.asarray(out, float)
        Sx, N = _frame(T, o)
        w, t = ws[i] / 2, ts[i] / 2
        p = pts[i]
        rings.append(np.array([p + Sx * w, p + Sx * w * 0.42 + N * t, p - Sx * w * 0.42 + N * t,
                               p - Sx * w, p - Sx * w * 0.42 - N * t, p + Sx * w * 0.42 - N * t]))
        cents.append(p)
    if tip:
        B.loft_pts(part, rings, cents, color, wfn, closed=True, cap0=color, cap1=color, cap1_pt=pts[-1])
    else:
        B.loft_pts(part, rings, cents, color, wfn, closed=True, cap0=color, cap1=color)


def tube_along(B, part, pts, ws, ts, color, wfn, wdir, n=8, p=3.0, cap0=True, cap1=True):
    pts = [np.asarray(q, float) for q in pts]
    m = len(pts)
    rings, cents = [], []
    ang = np.radians(np.arange(n) * 360.0 / n + 180.0 / n)
    e = 2.0 / p
    for i in range(m):
        if i == 0:
            T = pts[1] - pts[0]
        elif i == m - 1:
            T = pts[-1] - pts[-2]
        else:
            T = norm(pts[i + 1] - pts[i]) + norm(pts[i] - pts[i - 1])
        T = norm(T)
        W = np.asarray(wdir, float)
        W = norm(W - T * np.dot(W, T))
        N = np.cross(T, W)
        rings.append(np.array([pts[i] + W * (ws[i] / 2) * sgnpow(np.cos(a), e) + N * (ts[i] / 2) * sgnpow(np.sin(a), e)
                               for a in ang]))
        cents.append(pts[i])
    B.loft_pts(part, rings, cents, color, wfn, closed=True, cap0=color if cap0 else None, cap1=color if cap1 else None)


_PHI = (1 + 5 ** 0.5) / 2
ICO = np.array([(-1, _PHI, 0), (1, _PHI, 0), (-1, -_PHI, 0), (1, -_PHI, 0), (0, -1, _PHI), (0, 1, _PHI),
                (0, -1, -_PHI), (0, 1, -_PHI), (_PHI, 0, -1), (_PHI, 0, 1), (-_PHI, 0, -1), (-_PHI, 0, 1)], float)
ICO /= np.linalg.norm(ICO[0])


def icosphere(sub=1):
    from scipy.spatial import ConvexHull
    P = ICO.copy()
    for _ in range(sub):
        h = ConvexHull(P)
        mids = []
        for a, b, c in h.simplices:
            for u, v in ((a, b), (b, c), (c, a)):
                mids.append(norm(P[u] + P[v]))
        P = np.unique(np.round(np.vstack([P] + mids), 9), axis=0)
    return P


def gomo(B, part, c, r, color, wfn, rot=None, jitter=0.12, seed=0):
    """Faceted lobe (12-point hull) - the 'gomo' chunks of Synty hair/beard."""
    rng = np.random.default_rng(seed)
    P = ICO * (1 + rng.uniform(-jitter, jitter, (12, 1)))
    P = P * np.asarray(r, float)
    if rot is not None:
        P = P @ np.asarray(rot, float).T
    B.hull(part, P + np.asarray(c, float), color, wfn)


# ----------------------------------------------------------------------------- weights
def robe_weights(rig):
    def w(p):
        x, y, z = p
        wt = rig.torso(p)
        top = S['hip_z'] + 0.12
        if z >= top:
            return wt
        k_leg = 0.30 + 0.55 * smoothstep(S['hip_z'], 0.15, z)
        side = smoothstep(-0.05, 0.05, x)

        def legw(L):
            t = smoothstep(S['knee_z'] + 0.08, S['knee_z'] - 0.12, z)
            return {L + 'UpLeg': 1 - t, L + 'Leg': t}
        wl = mixw((legw('Left'), side), (legw('Right'), 1 - side))
        wsk = mixw((wl, k_leg), ({'Hips': 1.0}, 1 - k_leg))
        b = smoothstep(top, S['hip_z'] - 0.02, z)
        return mixw((wt, 1 - b), (wsk, b))
    return w


# ----------------------------------------------------------------------------- head
def build_head(B, rig):
    sc = HEAD_SC
    base = np.array([0.0, 0.0, S['head_z'] - 0.035])
    keys = [(z * sc, w * sc, df * sc, db * sc, 0.0, -yc * sc, p, tilt * sc) for (z, w, df, db, yc, tilt, p) in HEAD_W]
    sec = Section(base, Z, X, -Y, keys)
    hw = rig.bone('Head')
    B.loft('head', sec, [k[0] for k in keys], HEAD_ANG, 'skin', hw, cap0='skin', cap1='skin')

    def hp(x, y, z):
        return base + sc * np.array([x, y, z], float)
    # big old-man nose
    B.hull('nose', [hp(0, -0.099, 0.186), hp(0.009, -0.099, 0.166), hp(-0.009, -0.099, 0.166),
                    hp(0, -0.152, 0.112), hp(0.004, -0.147, 0.104), hp(-0.004, -0.147, 0.104),
                    hp(0.027, -0.097, 0.106), hp(-0.027, -0.097, 0.106), hp(0, -0.112, 0.098),
                    hp(0.012, -0.08, 0.176), hp(-0.012, -0.08, 0.176), hp(0, -0.08, 0.1)], 'skin', hw)
    for side in (1, -1):
        pts = [(0.082, 0.032, 0.116), (0.082, -0.004, 0.123), (0.082, 0.036, 0.178), (0.082, 0.0, 0.172),
               (0.106, 0.040, 0.120), (0.105, 0.010, 0.127), (0.109, 0.046, 0.174), (0.103, 0.014, 0.178),
               (0.107, 0.036, 0.19)]
        B.hull('ears', [hp(side * x, y, z) for x, y, z in pts], 'skin', hw)
    # eyes: small, with heavy upper lid line
    ex, ez = 0.037, 0.156
    eye = [(-0.0135, -0.0004), (-0.006, 0.0046), (0.0055, 0.0055), (0.014, 0.0022), (0.0095, -0.0038), (-0.0038, -0.0047)]
    iris = [(0.0052 * np.cos(np.radians(a)) - 0.0012, 0.0052 * np.sin(np.radians(a))) for a in range(0, 360, 60)]
    lid = [(-0.0145, 0.0004), (-0.0062, 0.0050), (0.0058, 0.0060), (0.0152, 0.0026), (0.0156, 0.0050),
           (0.0058, 0.0088), (-0.0062, 0.0078), (-0.0145, 0.0026)]
    for side in (1, -1):
        hit = B.cast(['head'], hp(side * ex, -0.3, ez), Y)
        B.decal('face', ['head'], hit, [(side * a * sc, b * sc) for a, b in eye], 'eye_white', offset=0.0016)
        B.decal('face', ['head'], hit, [(side * a * sc, b * sc) for a, b in iris], 'eye_dark', offset=0.0029)
        B.decal('face', ['head'], hit, [(side * a * sc, b * sc) for a, b in lid], 'skin_line', offset=0.0034)
    for zz, wv in ((0.206, 0.052), (0.218, 0.040)):
        h = B.cast(['head'], hp(0, -0.3, zz), Y)
        B.decal('face', ['head'], h, rrect(wv * sc, 0.0035 * sc, 0.4), 'skin_line', offset=0.0012, fan=False)
    # bushy brows: three prismatic tufts each, flicking outward-up
    for side in (1, -1):
        for k, (x0, lz, ln) in enumerate(((0.014, 0.181, 0.03), (0.034, 0.185, 0.036), (0.054, 0.183, 0.04))):
            h = B.cast(['head'], hp(side * x0, -0.3, lz), Y)
            if h is None:
                continue
            P0, N, _ = h
            d = norm(np.array([side * 0.9, -0.15, 0.42 + 0.12 * k]))
            pts = [P0 - N * 0.004, P0 + N * 0.012 * sc + d * ln * 0.45 * sc, P0 + N * 0.016 * sc + d * ln * sc]
            strand(B, 'brows', pts, [0.02 * sc, 0.016 * sc, 0], [0.012 * sc, 0.011 * sc, 0], 'beard', hw, N)
    return sec, base, sc, hp


def build_beard(B, rig, hp, sc):
    hw = rig.bone('Head')
    # chin / jaw mass (the bottom of the 'U')
    pts = [(0, -0.124, 0.088), (0.03, -0.12, 0.092), (-0.03, -0.12, 0.092), (0.058, -0.106, 0.09), (-0.058, -0.106, 0.09),
           (0.088, -0.054, 0.104), (-0.088, -0.054, 0.104), (0.092, -0.03, 0.125), (-0.092, -0.03, 0.125),
           (0, -0.122, 0.0), (0.048, -0.11, 0.006), (-0.048, -0.11, 0.006), (0.078, -0.072, 0.03), (-0.078, -0.072, 0.03),
           (0, -0.075, -0.024), (0, -0.06, 0.08), (0.06, -0.04, 0.09), (-0.06, -0.04, 0.09)]
    B.hull('beard', [hp(*p) for p in pts], 'beard', hw)
    gomo(B, 'beard', hp(0.045, -0.112, 0.045), np.array([0.034, 0.024, 0.04]) * sc, 'beard', hw, seed=3)
    gomo(B, 'beard', hp(-0.045, -0.112, 0.045), np.array([0.034, 0.024, 0.04]) * sc, 'beard', hw, seed=4)
    gomo(B, 'beard', hp(0.0, -0.126, 0.03), np.array([0.036, 0.024, 0.042]) * sc, 'beard', hw, seed=5)
    # sideburn horns rising in front of the ears
    for side in (1, -1):
        strand(B, 'beard', [hp(side * 0.09, 0.004, 0.18), hp(side * 0.096, -0.028, 0.128), hp(side * 0.088, -0.056, 0.082),
                            hp(side * 0.072, -0.082, 0.052)],
               [0.03 * sc, 0.04 * sc, 0.046 * sc, 0.04 * sc], [0.024 * sc, 0.03 * sc, 0.032 * sc, 0.03 * sc], 'beard', hw,
               np.array([side, -0.3, 0]), tip=False)
    # long locks hanging over the chest, each with a fold
    locks = [(0.0, 0.052, -0.30, 0.0), (0.028, 0.046, -0.255, 0.012), (-0.028, 0.046, -0.26, -0.01),
             (0.055, 0.04, -0.19, 0.02), (-0.055, 0.04, -0.195, -0.018)]
    for x0, w0, zt, kx in locks:
        p0 = hp(x0, -0.112, 0.03)
        p1 = hp(x0 * 1.05, -0.142, -0.07)
        p2 = hp(x0 * 1.1 + kx, -0.152, (zt - 0.07) * 0.62 - 0.03)
        p3 = hp(x0 * 0.9 + kx * 1.6, -0.148, zt)
        strand(B, 'beard', [p0, p1, p2, p3], [w0 * sc, w0 * 0.95 * sc, w0 * 0.75 * sc, 0], [0.03 * sc, 0.028 * sc, 0.024 * sc, 0],
               'beard', hw, np.array([0, -1.0, 0.15]))
    # moustache on top, drooping
    for side in (1, -1):
        strand(B, 'beard', [hp(side * 0.002, -0.13, 0.104), hp(side * 0.034, -0.126, 0.1), hp(side * 0.06, -0.112, 0.074),
                            hp(side * 0.07, -0.104, 0.04)],
               [0.026 * sc, 0.024 * sc, 0.018 * sc, 0], [0.018 * sc, 0.017 * sc, 0.014 * sc, 0], 'beard', hw,
               np.array([0, -1.0, 0.1]))


def build_hair(B, rig, hp, sc, hsec):
    hw = rig.bone('Head')
    for c, r, sd in (((0, 0.088, 0.155), (0.075, 0.05, 0.065), 11), ((0.062, 0.07, 0.15), (0.042, 0.05, 0.06), 12),
                     ((-0.062, 0.07, 0.15), (0.042, 0.05, 0.06), 13)):
        gomo(B, 'hair', hp(*c), np.array(r) * sc, 'hair', hw, seed=sd)
    center = hp(0, 0.0, 0.17)
    for k, phi in enumerate((100, 124, 150, 180, 210, 236, 260)):
        a = np.radians(phi)
        rd = np.array([np.sin(a), -np.cos(a), 0.0])
        h = B.cast_radial(['head'], center[2], phi, (0, 0))
        root = h[0] - rd * 0.01 if h is not None else center + rd * 0.1
        ln = (0.30 if 140 < phi < 220 else 0.24) * sc
        p1 = root + rd * 0.03 * sc - Z * ln * 0.38
        p2 = root + rd * (0.045 + 0.01 * (k % 2)) * sc - Z * ln * 0.72 + np.array([0, 0.008, 0])
        p3 = root + rd * (0.03 + 0.012 * (k % 3)) * sc - Z * ln
        strand(B, 'hair', [root, p1, p2, p3], [0.06 * sc, 0.058 * sc, 0.046 * sc, 0], [0.032 * sc, 0.03 * sc, 0.026 * sc, 0],
               'hair', hw, rd)


def build_hat(B, rig, base, sc, hsec):
    hw = rig.bone('Head')
    n = 16
    zb = 0.198 * sc
    ang = np.radians(np.arange(n) * 360.0 / n)
    rings, cents = [], []
    rin = [(0.097 * np.sin(a), -0.103 * np.cos(a) + 0.004) for a in ang]
    R_out = 0.25
    zc = base[2] + zb
    inner_top, outer_top, outer_bot, inner_bot = [], [], [], []
    for (ix, iy), a in zip(rin, ang):
        droop = -0.034 - 0.012 * np.sin(3 * a + 0.4) + (0.012 if np.cos(a) > 0.3 else 0.0)
        ox, oy = R_out * np.sin(a), -R_out * np.cos(a) * 0.96
        inner_top.append((ix, iy, zc + 0.006))
        outer_top.append((ox, oy + 0.01, zc + droop + 0.010))
        outer_bot.append((ox * 0.985, (oy + 0.01) * 0.985, zc + droop - 0.010))
        inner_bot.append((ix * 0.98, iy * 0.98, zc - 0.014))
    rings = [np.array(r) for r in (inner_top, outer_top, outer_bot, inner_bot)]
    cents = [np.array([0, 0, zc + 0.006]), np.array([0, 0, zc - 0.02]), np.array([0, 0, zc - 0.04]), np.array([0, 0, zc - 0.014])]
    B.loft_pts('hat', rings, cents, 'robe', hw, closed=True)
    # crooked cone with kinks (bends back and a little to the side)
    path = [np.array([0, 0.004, zc - 0.005]), np.array([0, 0.012, zc + 0.11]), np.array([0.006, 0.045, zc + 0.215]),
            np.array([0.02, 0.105, zc + 0.29]), np.array([0.045, 0.19, zc + 0.32])]
    rad = [0.108, 0.088, 0.064, 0.036]
    crings, ccents = [], []
    cang = np.radians(np.arange(10) * 36.0 + 18)
    for i in range(4):
        T = norm(path[i + 1] - path[i]) if i == 0 else norm(norm(path[i + 1] - path[i]) + norm(path[i] - path[i - 1]))
        U = norm(np.cross(T, Y)) if abs(T[1]) < 0.95 else X
        V = np.cross(U, T)
        sy = 1.06 if i == 0 else 1.0
        crings.append(np.array([path[i] + U * rad[i] * np.cos(a) + V * rad[i] * sy * np.sin(a) for a in cang]))
        ccents.append(path[i])
    B.loft_pts('hat', crings, ccents, 'robe', hw, closed=True, cap1='robe', cap1_pt=path[4])
    # gold band around the crown base
    band = []
    bc = []
    for zz, rr in ((zc - 0.002, 0.0), (zc + 0.045, 0.0)):
        t0 = (zz - path[0][2]) / (path[1][2] - path[0][2])
        cc = path[0] + (path[1] - path[0]) * t0
        r0 = rad[0] + (rad[1] - rad[0]) * t0 + 0.007
        band.append(np.array([cc + np.array([r0 * np.cos(a), r0 * 1.06 * np.sin(a), 0]) for a in cang]))
        bc.append(cc)
    B.loft_pts('hat', band, bc, 'gold', hw, closed=True)
    # stars: on the brim top (seen from above) and on the cone front
    for a_deg, rr, sz in ((-25, 0.19, 0.022), (40, 0.2, 0.018), (150, 0.195, 0.02), (215, 0.19, 0.018), (95, 0.205, 0.016)):
        a = np.radians(a_deg)
        pt = np.array([rr * np.sin(a), -rr * np.cos(a), zc + 0.2])
        h = B.cast(['hat'], pt, -Z)
        B.decal('hat', ['hat'], h, star(5, sz, sz * 0.45, a_deg), 'gold', offset=0.0015, up=(0, -1, 0))
    h = B.cast(['hat'], np.array([0.0, -0.5, zc + 0.1]), Y)
    B.decal('hat', ['hat'], h, star(5, 0.028, 0.012, 0), 'gold', offset=0.0015)
    h = B.cast(['hat'], np.array([0.03, -0.5, zc + 0.2]), Y)
    B.decal('hat', ['hat'], h, star(5, 0.016, 0.007, 12), 'gold', offset=0.0015)
    return zc


# ----------------------------------------------------------------------------- body + clothes
T_KEYS = [(0.830, 0.075, 0.060, 0.062, 0, 0, 2.4), (0.880, 0.152, 0.088, 0.094, 0, 0, 2.6),
          (0.950, 0.168, 0.097, 0.108, 0, 0, 2.6), (1.030, 0.162, 0.098, 0.098, 0, 0, 2.6),
          (1.110, 0.158, 0.104, 0.092, 0, 0, 2.6), (1.210, 0.166, 0.108, 0.094, 0, 0, 2.6),
          (1.310, 0.182, 0.112, 0.100, 0, 0, 2.6), (1.385, 0.192, 0.104, 0.102, 0, -0.004, 2.6),
          (1.450, 0.168, 0.080, 0.086, 0, -0.010, 2.6), (1.485, 0.074, 0.060, 0.062, 0, -0.010, 2.2)]

R_KEYS = [(0.090, 0.228, 0.172, 0.182, 0, 0.0, 2.4), (0.300, 0.210, 0.156, 0.166, 0, 0, 2.4),
          (0.500, 0.198, 0.142, 0.152, 0, 0, 2.5), (0.700, 0.192, 0.130, 0.143, 0, 0, 2.5),
          (0.880, 0.190, 0.118, 0.132, 0, 0, 2.6), (0.970, 0.186, 0.114, 0.124, 0, 0, 2.6),
          (1.050, 0.176, 0.114, 0.110, 0, 0, 2.6), (1.130, 0.174, 0.120, 0.106, 0, 0, 2.6),
          (1.220, 0.180, 0.124, 0.108, 0, 0, 2.6), (1.310, 0.196, 0.126, 0.112, 0, 0, 2.6),
          (1.385, 0.205, 0.118, 0.114, 0, -0.004, 2.6), (1.450, 0.182, 0.094, 0.098, 0, -0.010, 2.6),
          (1.495, 0.088, 0.072, 0.074, 0, -0.010, 2.2)]
ROBE_Z = [0.09, 0.15, 0.30, 0.50, 0.70, 0.88, 0.97, 1.05, 1.13, 1.22, 1.31, 1.385, 1.45, 1.495]
ROBE_OPEN = {0.09: 21, 0.15: 20, 0.30: 18, 0.50: 15, 0.70: 12, 0.88: 9, 0.97: 7, 1.05: 5, 1.13: 6, 1.22: 8,
             1.31: 11, 1.385: 16, 1.45: 24, 1.495: 32}


def build_body(B, rig):
    # inner tunic + trousers
    tsec = Section((0, 0, 0), Z, X, -Y, T_KEYS)
    B.loft('torso', tsec, [k[0] for k in T_KEYS], TORSO_ANG, lambda i, j: 'trousers' if i <= 1 else 'tunic',
           rig.torso, cap0='trousers', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.05, 0.06, 0.057, 0.061, 0, -0.008, 2.2),
                                         (S['head_z'] + 0.02, 0.056, 0.053, 0.056, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.05, S['neck_z'] + 0.03, S['head_z'] + 0.02], [22.5 + 45 * i for i in range(8)],
           'skin', rig.torso)
    # open robe: shell from neck to ankles, split at the front, gold trim along the opening and the hem
    rsec = Section((0, 0, 0), Z, X, -Y, R_KEYS)
    rk = []
    for z in ROBE_Z:
        o = ROBE_OPEN[z]
        rk.append({'angles': [o, o + 8, 52, 76, 100, 125, 152, 180, 208, 235, 260, 284, 308, 352 - o, 360 - o]})
    rw = robe_weights(rig)

    def rcol(i, j):
        if i == 0:
            return 'gold'
        if j in (0, 13):
            return 'gold'
        return 'robe'
    B.loft('robe', rsec, ROBE_Z, None, rcol, rw, closed=False, ring_kw=rk)
    # hem thickness: inner lip stepping in (reads as cloth thickness from below)
    lip = [dict(angles=rk[0]['angles']), dict(angles=rk[0]['angles'], ), dict(angles=rk[0]['angles'])]
    B.loft('robe', rsec, [0.09, 0.09, 0.13], None, lambda i, j: 'robe_in', rw, ts=[0.0, -0.012, -0.012], closed=False, ring_kw=lip)
    # belt over the robe with buckle, pouch and potion
    B.loft('belt', rsec, [1.028, 1.078], TORSO_ANG, 'leather', rig.torso, ts=0.009)
    h = B.cast_radial(['belt'], 1.053, 0)
    B.decal('belt', ['belt'], h, rrect(0.042, 0.04, 0.3), 'gold', offset=0.001, thick=0.005)
    r = surface_box(B, 'gear', ['belt'], 1.0, 62, (0.075, 0.05, 0.085), 'leather', rig.torso)
    if r:
        H, N = r
        B.box('gear', H + N * 0.03 + Z * 0.04, (0.08, 0.06, 0.018), 'wood_d', rig.torso, rot=np.stack([norm(np.cross(Z, N)), N, Z], 1))
    h = B.cast_radial(['belt'], 1.0, -68)
    if h:
        H, N, _ = h
        Nh = norm(np.array([N[0], N[1], 0]))
        c = H + Nh * 0.034 - Z * 0.035
        bottle = icosphere(1) * np.array([0.03, 0.03, 0.034]) + c
        B.hull('gear', bottle, 'potion', rig.torso)
        bar(B, 'gear', c + Z * 0.025, c + Z * 0.058, (0.016, 0.016), 'potion', rig.torso)
        bar(B, 'gear', c + Z * 0.055, c + Z * 0.072, (0.02, 0.02), 'cork', rig.torso)
    # stars printed on the lower robe
    for z, phi, sz in ((0.33, 40, 0.026), (0.55, 70, 0.02), (0.24, 110, 0.022), (0.45, 160, 0.026), (0.30, 200, 0.022),
                       (0.52, 250, 0.02), (0.26, 290, 0.024), (0.60, 322, 0.018), (0.72, 130, 0.016), (0.70, 230, 0.016)):
        h = B.cast_radial(['robe'], z, phi)
        if h is not None:
            B.decal('robe', ['robe'], h, star(5, sz, sz * 0.45, phi), 'gold', offset=0.0016)
    # capelet over the shoulders (closed, gold hem band, brooch)
    cang = [0, 22, 45, 68, 90, 112, 135, 158, 180, 202, 225, 248, 270, 292, 315, 338]

    def zhem(a):
        return 1.30 + 0.09 * np.sin(np.radians(a)) ** 2

    def cring(zf, t):
        return np.array([rsec.ring(zf(a), [a], t)[0][0] for a in cang])
    levels = [(lambda a: zhem(a), 0.024), (lambda a: zhem(a) + 0.032, 0.023), (lambda a: 1.428, 0.021),
              (lambda a: 1.462, 0.019), (lambda a: 1.497, 0.017)]
    crings = [cring(zf, t) for zf, t in levels]
    ccents = [np.array([0, -0.005, r[:, 2].mean()]) for r in crings]
    neck_top = np.array([[0.074 * np.sin(np.radians(a)) * 1.0, -0.07 * np.cos(np.radians(a)) + 0.01 * (np.cos(np.radians(a)) < 0), 1.545]
                         for a in cang])
    crings.append(neck_top)
    ccents.append(np.array([0, 0.0, 1.545]))
    B.loft_pts('cape', crings, ccents, lambda i, j: 'gold' if i == 0 else 'cape', rig.torso, closed=True)
    h = B.cast_radial(['cape'], 1.445, 0)
    B.decal('cape', ['cape'], h, [(0.0, 0.024), (0.02, 0.0), (0.0, -0.024), (-0.02, 0.0)], 'gold', offset=0.001, thick=0.006)
    h = B.cast_radial(['cape'], 1.445, 0)
    B.decal('cape', ['cape'], h, [(0.0, 0.011), (0.009, 0.0), (0.0, -0.011), (-0.009, 0.0)], 'orb', offset=0.0075)
    return rsec


A_KEYS = [(0.100, 0.060, 0.058, 0.058, -0.005, 0, 2.4), (0.172, 0.068, 0.064, 0.064, 0.0, 0, 2.4),
          (0.250, 0.060, 0.058, 0.058, 0, 0, 2.4), (0.330, 0.053, 0.053, 0.052, 0, 0, 2.4),
          (0.445, 0.044, 0.046, 0.048, 0, 0, 2.4), (0.505, 0.048, 0.050, 0.048, 0, 0, 2.4),
          (0.605, 0.039, 0.042, 0.041, 0, 0, 2.4), (0.690, 0.030, 0.036, 0.035, 0, 0, 2.4)]


def build_arms(B, rig):
    for side in (1, -1):
        build_arm(B, S, rig, side, A_KEYS,
                  [0.10, 0.172, 0.26, 0.36, 0.46, 0.56, 0.628, 0.628, 0.656, 0.656, 0.69],
                  [0.016, 0.017, 0.018, 0.022, 0.03, 0.045, 0.058, 0.062, 0.062, 0.0, 0.0],
                  ['robe', 'robe', 'robe', 'robe', 'robe', 'robe', 'gold', 'gold', 'robe_in', 'skin'], 'skin')
    build_hand(B, S, rig, 1, 'skin', k=HAND_K)
    return build_grip_hand(B, rig)


def build_grip_hand(B, rig):
    """Right hand closed around the staff (rest pose: palm down, staff along Y through the fist)."""
    k = HAND_K
    wx, az = S['wrist_x'], S['arm_z']
    keys = [(-0.015, 0.031, 0.023, 0.023, 0, 0, 3.0), (0.02, 0.046, 0.026, 0.027, 0, -0.003, 3.0),
            (0.058, 0.050, 0.024, 0.026, 0, -0.005, 3.0), (0.086, 0.049, 0.021, 0.023, 0, -0.008, 3.0)]
    keys = [(s * k, w * k, a * k, b * k, cu * k, cv * k, p) for s, w, a, b, cu, cv, p in keys]
    sec = Section((-wx, 0, az), -X, -Y, Z, keys)
    hw = rig.arm(-1)
    B.loft('hand', sec, [kk[0] for kk in keys], [22.5 + 45 * i for i in range(8)], 'skin', hw)

    def P(s, v, y=0.0):
        return np.array([-(wx + s * k), y * k, az + v * k])
    tube_along(B, 'hand', [P(0.080, -0.006), P(0.112, -0.013), P(0.134, -0.046), P(0.114, -0.081), P(0.082, -0.085)],
               [0.096 * k, 0.094 * k, 0.09 * k, 0.086 * k, 0.08 * k], [0.034 * k, 0.034 * k, 0.032 * k, 0.03 * k, 0.026 * k],
               'skin', hw, Y, n=8, p=3.0)
    B.hull('hand', [P(0.015, 0.006, -0.03), P(0.015, -0.014, -0.032), P(0.05, 0.004, -0.044), P(0.05, -0.02, -0.046),
                    P(0.09, -0.03, -0.06), P(0.1, -0.05, -0.058), P(0.084, -0.052, -0.066), P(0.07, -0.02, -0.06)], 'skin', hw)
    return P(0.097, -0.046)


def build_staff(B, G):
    """Staff along Y through the grip point G (rest pose). Top (orb) toward -Y, which points up once the arm
    holds it. Returns the orb centre."""
    hw = {'RightHand': 1.0}
    w = lambda p: hw
    ys = [1.12, 0.85, 0.55, 0.25, 0.05, -0.15, -0.38, -0.58, -0.66]
    rr = [0.016, 0.018, 0.019, 0.02, 0.02, 0.021, 0.021, 0.022, 0.024]
    wob = [(0, 0), (0.004, -0.003), (-0.003, 0.004), (0.003, 0.002), (0, 0), (-0.003, -0.002), (0.004, 0.003), (-0.002, 0.004), (0, 0)]
    pts = [G + np.array([wx, y, wz]) for y, (wx, wz) in zip(ys, wob)]
    tube_along(B, 'staff', pts, [2 * r for r in rr], [2 * r for r in rr], 'wood', w, X, n=6, p=2.0)
    for y0, y1, col, t in ((-0.07, 0.10, 'leather', 0.006), (-0.60, -0.665, 'gold', 0.008), (0.98, 1.06, 'gold', 0.004)):
        tube_along(B, 'staff', [G + np.array([0, y0, 0]), G + np.array([0, y1, 0])], [0.044 + t, 0.046 + t],
                   [0.044 + t, 0.046 + t], col, w, X, n=6, p=2.0)
    top = G + np.array([0, -0.66, 0])
    orb_c = G + np.array([0, -0.80, 0])
    for kk, th in enumerate((45, 135, 225, 315)):
        a = np.radians(th + 10 * (kk % 2))
        rd = np.array([np.cos(a), 0, np.sin(a)])
        p0 = top + rd * 0.012
        p1 = top + rd * 0.062 + np.array([0, -0.07, 0])
        p2 = orb_c + rd * 0.068 + np.array([0, -0.045, 0])
        p3 = orb_c + rd * 0.022 + np.array([0, -0.095, 0])
        strand(B, 'staff', [p0, p1, p2, p3], [0.026, 0.024, 0.018, 0], [0.02, 0.018, 0.014, 0], 'wood_d', w, rd)
    B.hull('orb', icosphere(1) * 0.062 + orb_c, 'orb', w)
    return orb_c


def build_legs(B, rig):
    LK = [(1.00, 0.078, 0.078, 0.080, 0, 0, 2.4), (0.90, 0.084, 0.084, 0.088, 0.002, 0, 2.4),
          (0.76, 0.076, 0.076, 0.079, 0.003, 0.002, 2.4), (0.62, 0.066, 0.068, 0.066, 0.004, 0.004, 2.4),
          (0.50, 0.060, 0.062, 0.058, 0.005, 0.005, 2.4), (0.40, 0.058, 0.057, 0.062, 0.005, 0.003, 2.4),
          (0.26, 0.052, 0.052, 0.054, 0.005, 0.001, 2.4), (0.12, 0.048, 0.048, 0.048, 0.005, 0, 2.4)]
    for side in (1, -1):
        lsec = build_leg(B, S, rig, side, LK, [1.0, 0.9, 0.76, 0.62, 0.5, 0.4, 0.26, 0.12], 0.0, ['trousers'] * 7)
        B.loft('leg', lsec, [0.205, 0.252], LIMB_ANG, 'leather', rig.leg(side), ts=0.026)
        SK = [shoe_key(-0.066, 0.038, 0.09, 0.03), shoe_key(-0.055, 0.047, 0.232, 0.03), shoe_key(-0.012, 0.051, 0.238, 0.03),
              shoe_key(0.035, 0.053, 0.112, 0.03), shoe_key(0.09, 0.054, 0.08, 0.03), shoe_key(0.14, 0.046, 0.068, 0.034),
              shoe_key(0.182, 0.024, 0.072, 0.052)]
        SO = [shoe_key(-0.07, 0.042, 0.034, 0.0, 6), shoe_key(-0.058, 0.052, 0.034, 0.0, 6), shoe_key(0.0, 0.057, 0.034, 0.0, 6),
              shoe_key(0.09, 0.06, 0.034, 0.0, 6), shoe_key(0.142, 0.052, 0.036, 0.0, 6), shoe_key(0.16, 0.038, 0.038, 0.004, 6)]
        build_shoe(B, S, rig, side, SK, 'boot', SO, 'sole')


# ----------------------------------------------------------------------------- playable mage: Rupterya regalia
# Keep the original sections and sculpt helpers above stable: the Necromancer and
# other cast modules import them. These pieces belong only to the playable mage.
def _mage_panel(B, part, pts, color, weight, thickness=0.012):
    """A closed, faceted cloth panel; the front points look toward -Y."""
    front = np.asarray(pts, float)
    B.hull(part, np.vstack((front, front + np.array([0, thickness, 0]))), color, weight)


def build_regalia(B, rig):
    rw = robe_weights(rig)
    inner = Section((0, 0, 0), Z, X, -Y, T_KEYS)
    B.loft('torso', inner, [k[0] for k in T_KEYS], TORSO_ANG,
           lambda i, j: 'trousers' if i < 2 else 'robe_in', rig.torso, cap0='trousers', cap1='skin')
    neck = Section((0, 0, 0), Z, X, -Y,
                   [(1.405, .060, .057, .061, 0, -.008, 2.2), (1.565, .056, .053, .056, 0, -.008, 2.2)])
    B.loft('neck', neck, [1.405, 1.49, 1.565], LIMB_ANG, 'skin', rig.torso)

    # The coat is cut into broad cloth planes, with a clear front split and a
    # substantial gold facing. The hem clears the boots during locomotion.
    keys = [(.18, .273, .175, .192, 0, .006, 2.4), (.23, .267, .172, .188, 0, .005, 2.4),
            (.43, .235, .153, .169, 0, 0, 2.5), (.68, .210, .134, .152, 0, 0, 2.5),
            (.89, .191, .121, .137, 0, 0, 2.6), (1.04, .179, .119, .117, 0, 0, 2.6),
            (1.16, .181, .126, .114, 0, 0, 2.6), (1.31, .202, .128, .119, 0, 0, 2.6),
            (1.42, .217, .110, .119, 0, -.004, 2.6), (1.50, .089, .074, .078, 0, -.01, 2.2)]
    sec = Section((0, 0, 0), Z, X, -Y, keys)
    zs = [k[0] for k in keys]
    openings = [27, 26, 24, 20, 13, 7, 9, 14, 23, 32]
    rkw = [{'angles':[o, o + 13, 59, 86, 116, 148, 180, 212, 244, 274, 301, 347 - o, 360 - o]}
           for o in openings]
    def robe_color(i, j):
        if i == 0 or j in (0, 11): return 'gold'
        return 'robe_in' if j in (3, 4, 7, 8) else 'robe'
    B.loft('robe', sec, zs, None, robe_color, rw, closed=False, ring_kw=rkw)
    B.loft('robe_lining', sec, [.18, .18, .24], None, 'robe_in', rw,
           ts=[0, -.016, -.016], closed=False, ring_kw=[rkw[0], rkw[0], rkw[0]])
    # Stitch the front facings to their inset lining, so the robe is visibly
    # cloth with thickness rather than a paper sheet at a grazing angle.
    for end in (0, -1):
        outside = [sec.ring(z, kw['angles'], 0)[0][end] for z, kw in zip(zs, rkw)]
        inside = [sec.ring(z, kw['angles'], -.014)[0][end] for z, kw in zip(zs, rkw)]
        for i in range(len(zs) - 1):
            B.hull('robe_facing', [outside[i], outside[i+1], inside[i], inside[i+1],
                                   (outside[i]+outside[i+1])/2 + np.array([0, -.002, 0])], 'gold', rw)

    # A pointed inner tabard is separate geometry, with a broad gold border and
    # a raised centre fold, matching the strong vertical shape in the concept.
    _mage_panel(B, 'tabard_trim', [(-.065,-.142,1.08),(.065,-.142,1.08),(.105,-.190,.37),
                                 (0,-.211,.275),(-.105,-.190,.37)], 'gold', rw, .014)
    _mage_panel(B, 'tabard', [(-.047,-.157,1.08),(.047,-.157,1.08),(.080,-.204,.40),
                            (0,-.225,.322),(-.080,-.204,.40)], 'robe', rw)
    _mage_panel(B, 'tabard_fold', [(0,-.231,.337),(.031,-.219,.426),(.025,-.167,1.055),
                                 (0,-.174,1.065)], 'tunic', rw, .008)

    # Long cape, formed by three angular panels. It follows the pelvis softly
    # below the waist so the legs can move without dragging a rigid skirt.
    def cw(p):
        if p[2] >= 1.08: return rig.torso(p)
        leg = rig.leg(1 if p[0] >= 0 else -1)(p)
        k = .22 * smoothstep(1.08, .24, p[2])
        return mixw(({'Hips':1.0}, 1-k), (leg, k))
    for a, b, col in ((-.34,-.105,'cape'),(-.105,.105,'robe_in'),(.105,.34,'cape')):
        ta, tb = a*.45, b*.45
        panel = [(ta,.137,1.43),(tb,.137,1.43),(b*.78,.205,.79),(b,.249,.24),
                 ((a+b)/2,.268,.19),(a,.249,.24),(a*.78,.205,.79)]
        _mage_panel(B, 'long_cape', panel, col, cw, .017)

    # Two-layer shoulder mantle: large folded corners read from the game's
    # overhead camera; the small upper layer avoids a spherical shoulder look.
    for side in (1,-1):
        p = [(side*.055,-.078,1.515),(side*.177,-.091,1.535),(side*.303,-.083,1.442),
             (side*.318,-.103,1.368),(side*.228,-.148,1.335),(side*.075,-.143,1.425)]
        _mage_panel(B,'mantle_gold',p,'gold',rig.torso,.028)
        p2 = [(side*.057,-.100,1.531),(side*.172,-.112,1.548),(side*.289,-.105,1.455),
              (side*.298,-.123,1.403),(side*.229,-.168,1.374),(side*.081,-.164,1.450)]
        _mage_panel(B,'mantle',p2,'cape',rig.torso,.021)
        _mage_panel(B,'mantle_top',[(side*.065,-.111,1.535),(side*.176,-.103,1.572),
                                  (side*.273,-.093,1.509),(side*.185,-.131,1.474)],'robe',rig.torso,.018)
    # Back collar follows the shoulders and joins the long cloak.
    collar = Section((0,0,0),Z,X,-Y,[(1.43,.220,.107,.133,0,0,2.6),(1.53,.086,.075,.085,0,0,2.2)])
    B.loft('cape_collar',collar,[1.43,1.50,1.53],[80,110,145,180,215,250,280],'cape',rig.torso,closed=False,ts=.018)

    B.loft('belt',sec,[1.026,1.101],TORSO_ANG,'leather',rig.torso,ts=.018)
    buckle = [(0,-.161,1.125),(.057,-.160,1.071),(0,-.161,1.016),(-.057,-.160,1.071)]
    _mage_panel(B,'buckle',buckle,'gold',rig.torso,.022)
    gem = [(0,-.185,1.109),(.037,-.181,1.071),(0,-.185,1.033),(-.037,-.181,1.071),
           (0,-.210,1.071),(0,-.161,1.071)]
    B.hull('buckle_gem',gem,'orb',rig.torso)
    # Broad leather satchel instead of tiny decorative stars on the robe.
    box = surface_box(B,'gear',['belt'],1.012,67,(.100,.060,.135),'leather',rig.torso)
    if box:
        c,n = box; orient = np.stack([norm(np.cross(Z,n)),n,Z],1)
        B.box('gear',c+n*.031+Z*.051,(.106,.070,.031),'wood_d',rig.torso,rot=orient)
        B.box('gear',c+n*.073+Z*.004,(.027,.015,.040),'gold',rig.torso,rot=orient)


def build_arcane_hat(B,rig,base,sc):
    hw = rig.bone('Head'); zc = base[2]+.198*sc
    angles = np.radians(np.arange(12)*30)
    rings = [[],[],[],[]]
    for a in angles:
        ix,iy = .106*np.sin(a),-.113*np.cos(a)+.004
        ox,oy = .292*np.sin(a),-.251*np.cos(a)+.018
        fall = -.020-.030*np.sin(a)+.016*np.cos(2*a)
        for rr,p in zip(rings,[(ix,iy,zc+.009),(ox,oy,zc+fall+.012),
                              (ox*.987,oy*.987,zc+fall-.011),(ix*.98,iy*.98,zc-.011)]): rr.append(p)
    B.loft_pts('hat',[np.asarray(r) for r in rings],
               [np.array([0,0,zc+.008]),np.array([0,0,zc-.016]),np.array([0,0,zc-.038]),np.array([0,0,zc-.011])],
               lambda i,j:'robe_in' if i==2 else 'cape' if i==1 else 'robe',hw,closed=True)
    # Bent polygon crown, with a sharply hooked last segment.
    path = [np.array([0,.004,zc-.004]),np.array([.014,.013,zc+.115]),np.array([-.016,.027,zc+.236]),
            np.array([-.083,.047,zc+.320]),np.array([-.166,.033,zc+.326]),np.array([-.214,.014,zc+.279])]
    radii = [.111,.091,.065,.041,.021]
    aa = np.radians(np.arange(8)*45+22.5); cr=[]; cc=[]
    for i,r in enumerate(radii):
        tangent=norm(path[i+1]-path[i]) if i==0 else norm(norm(path[i+1]-path[i])+norm(path[i]-path[i-1]))
        u=norm(np.cross(tangent,Y)); v=np.cross(u,tangent)
        cr.append(np.asarray([path[i]+r*(u*np.cos(a)+v*np.sin(a)) for a in aa])); cc.append(path[i])
    B.loft_pts('hat',cr,cc,lambda i,j:'cape' if j in (2,3) else 'robe',hw,closed=True,cap1='robe',cap1_pt=path[-1])
    band=[]
    for h in (.008,.057):
        t=(h+.004)/.119; c=path[0]*(1-t)+path[1]*t; r=.111*(1-t)+.091*t+.009
        band.append(np.asarray([c+np.array([r*np.sin(a),-r*np.cos(a),0]) for a in angles]))
    B.loft_pts('hat_band',band,[r.mean(0) for r in band],'gold',hw,closed=True)
    B.hull('hat_buckle',[(0,-.127,zc+.024),(.024,-.120,zc+.040),(0,-.124,zc+.064),(-.024,-.120,zc+.040),
                         (0,-.143,zc+.041),(0,-.108,zc+.041)],'orb',hw)


def build_angular_beard(B,rig,hp,sc):
    hw=rig.bone('Head')
    B.hull('beard',[hp(*p) for p in [(0,-.126,.087),(.061,-.105,.099),(-.061,-.105,.099),(.090,-.050,.112),
           (-.090,-.050,.112),(.074,-.083,.007),(-.074,-.083,.007),(0,-.144,-.047),(0,-.070,.015)]],'beard',hw)
    for x,w,end in ((0,.074,-.245),(.043,.055,-.172),(-.043,.055,-.184)):
        strand(B,'beard',[hp(x,-.124,.022),hp(x*.95,-.159,-.073),hp(x*.72,-.162,end*.73),hp(x*.48,-.150,end)],
               [w*sc,w*.86*sc,w*.58*sc,0],[.039*sc,.033*sc,.027*sc,0],'beard',hw,np.array([0,-1,.13]))
    for side in (1,-1):
        strand(B,'beard',[hp(side*.086,-.015,.171),hp(side*.093,-.053,.095),hp(side*.071,-.105,.024)],
               [.031*sc,.042*sc,0],[.025*sc,.032*sc,0],'hair',hw,np.array([side,-.6,0]))
        strand(B,'beard',[hp(side*.003,-.137,.103),hp(side*.035,-.140,.097),hp(side*.065,-.120,.061)],
               [.032*sc,.031*sc,0],[.022*sc,.022*sc,0],'beard',hw,np.array([0,-1,.12]))


def build_crystal_staff(B,G):
    w=lambda p:{'RightHand':1.0}
    pts=[G+np.array(p) for p in [(0,1.12,0),(.008,.77,.004),(-.006,.40,-.004),(0,.07,0),
                                (.002,-.22,0),(.025,-.44,.003),(0,-.59,0)]]
    tube_along(B,'staff',pts,[.033,.038,.038,.040,.046,.060,.066],[.035,.039,.039,.043,.046,.055,.062],
               'wood',w,X,n=6,p=2)
    for a,b,r,col in ((1.06,1.12,.041,'gold'),(-.074,.102,.054,'leather'),(-.54,-.62,.073,'gold')):
        tube_along(B,'staff',[G+np.array([0,a,0]),G+np.array([0,b,0])],[r,r],[r,r],col,w,X,n=6,p=2)
    c=G+np.array([0,-.80,0])
    # Three angular gold arms cradle a six-sided, double-pointed crystal.
    for deg in (0,120,240):
        a=np.radians(deg); d=np.array([np.cos(a),0,np.sin(a)])
        p=[G+np.array([0,-.58,0])+d*.015,G+np.array([0,-.67,0])+d*.105,
           c+np.array([0,-.015,0])+d*.106,c+np.array([0,-.090,0])+d*.078]
        tube_along(B,'staff',p,[.053,.045,.038,.022],[.042,.038,.032,.020],'gold',w,d,n=4,p=3)
    crystal=[c+np.array([0,-.148,0]),c+np.array([0,.125,0])]
    for dy,r in ((-.032,.074),(.046,.067)):
        crystal += [c+np.array([r*np.cos(a),dy,r*np.sin(a)]) for a in np.radians(np.arange(6)*60+30)]
    B.hull('orb',crystal,'orb',w)
    return c


def build():
    B, rig = Builder(), Rig(S)
    build_regalia(B, rig)
    G = build_arms(B, rig)
    orb_c = build_crystal_staff(B, G)
    build_legs(B, rig)
    hsec, base, sc, hp = build_head(B, rig)
    build_angular_beard(B, rig, hp, sc)
    build_hair(B, rig, hp, sc, hsec)
    build_arcane_hat(B, rig, base, sc)
    return B, dict(orb=orb_c, grip=G)
