"""Three original low-poly characters (faceted 'POLYGON-like' style).

Rafa      - street protagonist (open tropical shirt, tank top, jeans, backwards cap)
Lima      - police officer (navy uniform, peaked cap, duty belt, boots)
Nogueira  - crime boss (cream suit, pink shirt, sunglasses, gold chain)
"""
import numpy as np
from builder import (Builder, Section, X, Y, Z, norm, smoothstep, chain_weights, mixw)

PALETTE = {
    # skins
    'skin_rafa': '#a46a47', 'skin_lima': '#e2a983', 'skin_nog': '#e9bb95',
    # hair / face
    'hair_black': '#221b17', 'hair_brown': '#3b2418', 'hair_grey': '#9b958e',
    'eye_white': '#f3efe7', 'eye_dark': '#1c1511', 'mouth': '#6e3a33', 'lips': '#b45f5a',
    # Rafa
    'tank_white': '#efede6', 'shirt_teal': '#1f9d94', 'shirt_teal_d': '#167a73',
    'flower_white': '#f7f3e7', 'flower_yellow': '#f3c04b', 'flower_coral': '#ee7360',
    'jeans': '#3e5e87', 'jeans_d': '#2e4766', 'jeans_cuff': '#5d80a9',
    'belt_brown': '#5a3a24', 'cap_red': '#c8392f', 'cap_red_d': '#9c2a23',
    'sneaker_white': '#f0f0ee', 'sneaker_red': '#d13a30', 'sole_white': '#e4ded1', 'sock': '#e8e8e6',
    'gold': '#e4b53d', 'lace_grey': '#bdbdb8',
    # Lima
    'police_navy': '#24395f', 'police_navy_d': '#1a2b4a', 'police_pants': '#1c2842',
    'black': '#1d1d20', 'black_soft': '#2d2d31', 'silver': '#c9ced4', 'badge_gold': '#e8bb4b',
    'patch_blue': '#3164ad', 'boot_black': '#18181a', 'sole_dark': '#2a2522',
    # Nogueira
    'suit_cream': '#efe5d0', 'suit_cream_d': '#d6c9ae', 'shirt_pink': '#e5879d', 'shirt_pink_d': '#c86c83',
    'pants_cream': '#e4d8bf', 'loafer_brown': '#6b3f24', 'pocket_red': '#d63c3c', 'lens_dark': '#14181e',
    'button_dark': '#3b3027',
}

TORSO_ANG = [0, 16, 48, 80, 108, 140, 180, 220, 252, 280, 312, 344]
LIMB_ANG = [22.5 + 45 * i for i in range(8)]
HEAD_ANG = [0, 20, 48, 76, 104, 136, 180, 224, 256, 284, 312, 340]


def mid_ang(A, j):
    a0, a1 = A[j], A[(j + 1) % len(A)]
    if a1 < a0:
        a1 += 360
    m = (a0 + a1) / 2.0
    return ((m + 180) % 360) - 180


def side_name(side):
    return 'Left' if side > 0 else 'Right'


# ---------------------------------------------------------------------------- weights
class Rig:
    def __init__(self, S):
        self.S = S

    def torso(self, p):
        S = self.S
        x, y, z = p
        base = chain_weights(z, [S['spine_z'], S['spine1_z'], S['spine2_z'], S['neck_z'], S['head_z']],
                             ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'],
                             [0.035, 0.04, 0.045, 0.03, 0.025])
        ax = abs(x)
        L = side_name(1 if x > 0 else -1)
        sh = 0.7 * smoothstep(0.07, 0.17, ax) * smoothstep(S['arm_z'] - 0.13, S['arm_z'] - 0.02, z)
        ul = 0.45 * smoothstep(S['hip_z'] + 0.03, S['hip_z'] - 0.08, z) * smoothstep(0.02, 0.10, ax)
        out = {k: v * (1 - sh - ul) for k, v in base.items()}
        if sh > 1e-4:
            out[L + 'Shoulder'] = out.get(L + 'Shoulder', 0) + sh
        if ul > 1e-4:
            out[L + 'UpLeg'] = out.get(L + 'UpLeg', 0) + ul
        return out

    def arm(self, side):
        S = self.S
        L = side_name(side)
        return lambda p: chain_weights(p[0] * side, [S['arm_x'], S['elbow_x'], S['wrist_x']],
                                       [L + 'Shoulder', L + 'Arm', L + 'ForeArm', L + 'Hand'],
                                       [0.05, 0.03, 0.015])

    def leg(self, side):
        S = self.S
        L = side_name(side)
        return lambda p: chain_weights(-p[2], [-S['hip_z'], -S['knee_z'], -S['ankle_z']],
                                       ['Hips', L + 'UpLeg', L + 'Leg', L + 'Foot'], [0.06, 0.035, 0.02])

    def shoe(self, side):
        S = self.S
        L = side_name(side)

        def w(p):
            wf = chain_weights(-p[1], [-S['ball_y']], [L + 'Foot', L + 'ToeBase'], [0.02])
            k = smoothstep(S['ankle_z'] + 0.01, S['ankle_z'] + 0.07, p[2])
            return mixw((wf, 1 - k), ({L + 'Leg': 1.0}, k))
        return w

    def bone(self, name):
        return lambda p: {name: 1.0}

    def neck(self, p):
        S = self.S
        return chain_weights(p[2], [S['neck_z'], S['head_z']], ['Spine2', 'Neck', 'Head'], [0.03, 0.025])


def skeleton(S):
    """Mixamo-style humanoid bone names (no prefix): Unity Humanoid / Godot / UE auto-map them.
    Opcionais (heróis do Meshy): arm_y e leg_y (ombros e quadris fora do eixo da coluna), ball_z e toe_z."""
    hz = S['hip_z']
    ay, ly = S.get('arm_y', 0.0), S.get('leg_y', 0.0)
    bz, tz = S.get('ball_z', 0.024), S.get('toe_z', 0.024)
    b = [('Hips', (0, 0, hz + 0.045), (0, 0, S['spine_z']), None),
         ('Spine', (0, 0, S['spine_z']), (0, 0, S['spine1_z']), 'Hips'),
         ('Spine1', (0, 0, S['spine1_z']), (0, 0, S['spine2_z']), 'Spine'),
         ('Spine2', (0, 0, S['spine2_z']), (0, 0, S['neck_z']), 'Spine1'),
         ('Neck', (0, 0, S['neck_z']), (0, 0, S['head_z']), 'Spine2'),
         ('Head', (0, 0, S['head_z']), (0, 0, S['head_top']), 'Neck')]
    for side in (1, -1):
        L = side_name(side)
        ax, az = S['arm_x'], S['arm_z']
        b += [(L + 'Shoulder', (side * 0.035, 0, az - 0.02), (side * ax, ay, az), 'Spine2'),
              (L + 'Arm', (side * ax, ay, az), (side * S['elbow_x'], ay, az), L + 'Shoulder'),
              (L + 'ForeArm', (side * S['elbow_x'], ay, az), (side * S['wrist_x'], ay, az), L + 'Arm'),
              (L + 'Hand', (side * S['wrist_x'], ay, az), (side * S['hand_end'], ay, az), L + 'ForeArm'),
              (L + 'UpLeg', (side * S['leg_x'], ly, hz), (side * S['leg_x'], ly, S['knee_z']), 'Hips'),
              (L + 'Leg', (side * S['leg_x'], ly, S['knee_z']), (side * S['ankle_x'], ly + 0.004, S['ankle_z']), L + 'UpLeg'),
              (L + 'Foot', (side * S['ankle_x'], ly + 0.004, S['ankle_z']), (side * S['ankle_x'], S['ball_y'], bz), L + 'Leg'),
              (L + 'ToeBase', (side * S['ankle_x'], S['ball_y'], bz), (side * S['ankle_x'], S['toe_y'], tz), L + 'Foot')]
    return b


# ---------------------------------------------------------------------------- generic parts
def seg_colors(colors):
    return lambda i, j: colors[i]


def build_neck(B, S, rig, w0, w1, skin, back=0.008):
    sec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.05, w0, w0 * 0.95, w0 * 1.02, 0, -back, 2.2),
                                        (S['head_z'] + 0.02, w1, w1 * 0.95, w1, 0, -back, 2.2)])
    B.loft('neck', sec, [S['neck_z'] - 0.05, S['neck_z'] + 0.03, S['head_z'] + 0.02], [22.5 + 45 * i for i in range(8)],
           skin, rig.torso, cap0=None, cap1=None)


def build_head(B, S, rig, H, look):
    sc = H['scale']
    base = np.array([0.0, H.get('y0', 0.0), S['head_z'] - 0.035])
    keys = [(z * sc, w * sc, df * sc, db * sc, 0.0, -yc * sc, p, tilt * sc) for (z, w, df, db, yc, tilt, p) in H['rings']]
    sec = Section(base, Z, X, -Y, keys)
    skin = look['skin']
    zs = [k[0] for k in keys]
    hw = rig.bone('Head')
    B.loft('head', sec, zs, HEAD_ANG, skin, hw, cap0=skin, cap1=skin)

    def hp(x, y, z):
        return base + sc * np.array([x, y, z], float)

    # nose
    nt, ntz, nty, nbz, nw = H.get('nose', (0.183, 0.124, -0.134, 0.112, 0.022))
    B.hull('nose', [hp(0, -0.099, nt), hp(0.008, -0.099, nt - 0.02), hp(-0.008, -0.099, nt - 0.02),
                    hp(0, nty, ntz), hp(nw, -0.097, nbz + 0.004), hp(-nw, -0.097, nbz + 0.004),
                    hp(0, -0.109, nbz), hp(0.012, -0.08, nt - 0.01), hp(-0.012, -0.08, nt - 0.01),
                    hp(0, -0.08, nbz)], skin, hw)
    # ears
    for side in (1, -1):
        pts = [(0.082, 0.032, 0.116), (0.082, -0.004, 0.123), (0.082, 0.036, 0.178), (0.082, 0.0, 0.172),
               (0.104, 0.040, 0.122), (0.103, 0.010, 0.129), (0.106, 0.044, 0.172), (0.101, 0.014, 0.177),
               (0.105, 0.036, 0.187)]
        B.hull('ears', [hp(side * x, y, z) for x, y, z in pts], skin, hw)
    # eyes
    ex, ez = H.get('eye', (0.037, 0.157))
    ek = look.get('eye_k', 1.0)
    eye_shape = [(-0.0145 * ek, -0.0006), (-0.0065 * ek, 0.0052 * ek), (0.006 * ek, 0.0062 * ek), (0.0152 * ek, 0.0026),
                 (0.0105 * ek, -0.0042 * ek), (-0.004 * ek, -0.0052 * ek)]
    r = 0.0058 * ek
    iris = [(r * np.cos(np.radians(a)) - 0.0012, r * np.sin(np.radians(a)) * 1.05) for a in range(0, 360, 60)]
    for side in (1, -1):
        hit = B.cast(['head'], hp(side * ex, -0.3, ez), Y)
        B.decal('face', ['head'], hit, [(side * a * sc, b * sc) for a, b in eye_shape], 'eye_white', offset=0.0016)
        B.decal('face', ['head'], hit, [(side * a * sc, b * sc) for a, b in iris], 'eye_dark', offset=0.0029)
        if look.get('lashes'):
            lash = [(-0.016 * ek, 0.0), (-0.007 * ek, 0.0062 * ek), (0.006 * ek, 0.0076 * ek), (0.0185 * ek, 0.0052), (0.0215 * ek, 0.0092),
                    (0.006 * ek, 0.0102 * ek), (-0.007 * ek, 0.0086 * ek), (-0.016 * ek, 0.0018)]
        else:
            lash = [(-0.0148, 0.0002), (-0.0065, 0.0055), (0.006, 0.0066), (0.0158, 0.003), (0.0158, 0.0052),
                    (0.006, 0.0086), (-0.0065, 0.0076), (-0.0148, 0.0022)]
        if True:
            B.decal('face', ['head'], hit, [(side * a * sc, b * sc) for a, b in lash], 'eye_dark', offset=0.0034)
        # brows
        bw = look.get('brow_w', 1.0)
        brow = [(-0.019, -0.002 * bw), (0.019, 0.003), (0.020, 0.003 + 0.0085 * bw), (-0.018, 0.0055 * bw + 0.002)]
        hb = B.cast(['head'], hp(side * (ex + 0.001), -0.3, ez + look.get('brow_dz', 0.027)), Y)
        B.decal('face', ['head'], hb, [(side * a * sc, b * sc) for a, b in brow], look['brow'], offset=0.002, thick=0.0035)
    # mouth
    hm = B.cast(['head'], hp(0, -0.3, look.get('mouth_z', 0.094)), Y)
    if look.get('lips'):
        B.decal('face', ['head'], hm, [(a * sc, b * sc) for a, b in
                [(-0.021, 0.0), (-0.01, 0.0045), (0, 0.0028), (0.01, 0.0045), (0.021, 0.0), (0.012, -0.0055), (0, -0.0072), (-0.012, -0.0055)]],
                'lips', offset=0.0018)
        B.decal('face', ['head'], hm, [(a * sc, b * sc) for a, b in [(-0.02, 0.0), (0, 0.0012), (0.02, 0.0), (0, -0.0012)]],
                'mouth', offset=0.0028, fan=False)
    else:
        B.decal('face', ['head'], hm, [(a * sc, b * sc) for a, b in [(-0.022, 0.0), (0, 0.0024), (0.022, 0.0), (0, -0.0028)]],
                'mouth', offset=0.0018, fan=False)
    sec.hair_levels = [r[0] * sc for r in H['rings'][1:]]
    return sec, base, sc, hp


def hair_shell(B, sec, zs, t_fn, color, wfn, top_extra=0.012, part='hair', angles=HEAD_ANG, top_center=None):
    rings, centers, T = [], [], []
    for z in zs:
        ts = np.array([t_fn(z, a) for a in angles])
        pts, c = sec.ring(z, angles, ts)
        rings.append(pts)
        centers.append(c)
        T.append(ts)
    n = len(angles)

    def col(i, j):
        j2 = (j + 1) % n
        if max(T[i][j], T[i][j2], T[i + 1][j], T[i + 1][j2]) < 0:
            return None
        return color
    tc = centers[-1] + Z * (max(T[-1]) + top_extra) if top_center is None else top_center
    B.loft_pts(part, rings, centers, col, wfn, closed=True, cap1=color, cap1_pt=tc)


def hairline(front, side, back, t_in, t_out):
    def t(z, a):
        a = abs(((a + 180) % 360) - 180)
        if a <= 90:
            line = front + (side - front) * smoothstep(15, 85, a)
        else:
            line = side + (back - side) * smoothstep(95, 165, a)
        if z >= line - 1e-6:
            return t_out(z, a) if callable(t_out) else t_out
        return t_in
    return t


def build_arm(B, S, rig, side, keys, ss, ts, colors, cap_col):
    sec = Section((0, 0, S['arm_z']), side * X, Z, -Y, keys)
    B.loft('arm', sec, ss, LIMB_ANG, seg_colors(colors), rig.arm(side), ts=ts, cap1=cap_col)
    return sec


def build_hand(B, S, rig, side, skin, k=1.0):
    keys = [(-0.015, 0.030, 0.022, 0.022, 0, 0, 3.0), (0.015, 0.042, 0.024, 0.025, 0, -0.002, 3.0),
            (0.058, 0.046, 0.022, 0.024, 0, -0.004, 3.0), (0.088, 0.045, 0.019, 0.021, 0, -0.008, 3.0),
            (0.115, 0.041, 0.016, 0.016, 0, -0.019, 3.0), (0.133, 0.034, 0.012, 0.012, 0, -0.032, 3.0)]
    keys = [(s * k, w * k, a * k, b * k, cu * k, cv * k, p) for s, w, a, b, cu, cv, p in keys]
    sec = Section((side * S['wrist_x'], 0, S['arm_z']), side * X, -Y, Z, keys)
    hw = rig.arm(side)
    B.loft('hand', sec, [kk[0] for kk in keys], [22.5 + 45 * i for i in range(8)], skin, hw, cap1=skin)
    wx, az = S['wrist_x'], S['arm_z']

    def P(s, u, v):
        return np.array([side * (wx + s * k), -u * k, az + v * k])
    B.hull('hand', [P(0.012, 0.028, 0.008), P(0.012, 0.03, -0.012), P(0.045, 0.034, 0.006), P(0.045, 0.036, -0.014),
                    P(0.03, 0.046, -0.004), P(0.072, 0.066, -0.010), P(0.074, 0.062, -0.022), P(0.066, 0.07, -0.018)],
           skin, hw)
    return sec


def build_leg(B, S, rig, side, keys, zs, ts, colors):
    sec = Section((side * S['leg_x'], 0, 0), Z, side * X, -Y, keys)
    B.loft('leg', sec, zs, LIMB_ANG, seg_colors(colors), rig.leg(side), ts=ts)
    return sec


def shoe_key(s, w, top, bot=0.016, p=3.0, cu=0.0):
    return (s, w, (top - bot) / 2, (top - bot) / 2, cu, (top + bot) / 2, p)


def build_shoe(B, S, rig, side, keys, color, sole_keys, sole_col):
    sec = Section((side * S['ankle_x'], 0, 0), -Y, side * X, Z, keys)
    ss = [k[0] for k in keys]
    c0 = color(0, 0) if callable(color) else color
    c1 = color(len(ss) - 2, 2) if callable(color) else color
    B.loft('shoe', sec, ss, LIMB_ANG, color, rig.shoe(side), cap0=c0, cap1=c1)
    sol = Section((side * S['ankle_x'], 0, 0), -Y, side * X, Z, sole_keys)
    B.loft('sole', sol, [k[0] for k in sole_keys], LIMB_ANG, sole_col, rig.shoe(side), cap0=sole_col, cap1=sole_col)
    return sec


def bar(B, part, p0, p1, th, color, w, up=Z):
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    d = norm(p1 - p0)
    a = np.cross(d, up)
    if np.linalg.norm(a) < 1e-6:
        a = np.cross(d, X)
    a = norm(a)
    b = np.cross(a, d)
    pts = []
    for p in (p0, p1):
        for sa in (-1, 1):
            for sb in (-1, 1):
                pts.append(p + a * sa * th[0] / 2 + b * sb * th[1] / 2)
    B.hull(part, pts, color, w)


def surface_box(B, part, targets, z, phi, size, color, w, sink=0.004, axis_xy=(0, 0)):
    """Box sitting on a surface found by a horizontal radial cast."""
    hit = B.cast_radial(targets, z, phi, axis_xy)
    if hit is None:
        return None
    H, N, _ = hit
    Nh = norm(np.array([N[0], N[1], 0.0]))
    t1 = norm(np.cross(Z, Nh))
    R = np.stack([t1, Nh, Z], 1)
    c = H + Nh * (size[1] / 2 - sink)
    B.box(part, c, size, color, w, rot=R)
    return H, Nh


def star(n, r_out, r_in, rot=0.0):
    pts = []
    for i in range(2 * n):
        a = np.radians(rot + 90 + i * 180.0 / n)
        r = r_out if i % 2 == 0 else r_in
        pts.append((r * np.cos(a), r * np.sin(a)))
    return pts


def flower(r, petals=5, rot=0.0, n=20):
    pts = []
    for i in range(n):
        a = np.radians(rot) + 2 * np.pi * i / n
        rr = r * (0.5 + 0.5 * abs(np.cos(petals * a / 2)))
        pts.append((rr * np.cos(a), rr * np.sin(a)))
    return pts


def leaf(l, w, rot=0.0):
    a = np.radians(rot)
    ca, sa = np.cos(a), np.sin(a)
    base = [(-l / 2, 0), (-l / 4, w * 0.45), (l / 8, w / 2), (l / 2, 0), (l / 8, -w / 2), (-l / 4, -w * 0.45)]
    return [(x * ca - y * sa, x * sa + y * ca) for x, y in base]


def rrect(w, h, c=0.25, n=2):
    """Rounded-ish rectangle (octagon) w x h."""
    cw, ch = w / 2, h / 2
    k = c * min(cw, ch)
    return [(-cw + k, -ch), (cw - k, -ch), (cw, -ch + k), (cw, ch - k), (cw - k, ch), (-cw + k, ch), (-cw, ch - k), (-cw, -ch + k)]


def chain_necklace(B, S, rig, targets, z_front, z_back, color, r=0.0055, off=0.006, n=22, axis_y=0.0):
    path = []
    for i in range(n):
        phi = i * 360.0 / n
        z = z_back - (z_back - z_front) * (1 + np.cos(np.radians(phi))) / 2
        hit = B.cast_radial(targets, z, phi, (0, axis_y))
        if hit is None:
            continue
        H, N, _ = hit
        path.append(H + norm(np.array([N[0], N[1], N[2] * 0.3])) * off)
    B.tube_path('chain', path, r, 4, color, rig.torso, closed=True)


# ---------------------------------------------------------------------------- characters
HEAD_M = [(0.000, 0.045, 0.045, 0.050, 0.010, 0.000, 2.0),
          (0.050, 0.064, 0.082, 0.060, 0.000, -0.025, 2.4),
          (0.085, 0.079, 0.097, 0.085, 0.000, -0.010, 2.6),
          (0.125, 0.087, 0.101, 0.098, 0.000, 0.000, 2.8),
          (0.160, 0.090, 0.099, 0.104, 0.000, 0.000, 2.8),
          (0.192, 0.089, 0.101, 0.106, 0.000, 0.000, 2.8),
          (0.222, 0.083, 0.089, 0.100, 0.003, 0.000, 2.6),
          (0.242, 0.072, 0.075, 0.090, 0.005, 0.000, 2.5),
          (0.257, 0.048, 0.046, 0.060, 0.008, 0.000, 2.3)]

HEAD_F = [(0.000, 0.042, 0.042, 0.047, 0.010, 0.000, 2.0),
          (0.060, 0.052, 0.072, 0.056, 0.000, -0.022, 2.4),
          (0.092, 0.070, 0.091, 0.082, 0.000, -0.008, 2.6),
          (0.125, 0.084, 0.098, 0.097, 0.000, 0.000, 2.8),
          (0.160, 0.088, 0.097, 0.103, 0.000, 0.000, 2.8),
          (0.192, 0.088, 0.098, 0.105, 0.000, 0.000, 2.8),
          (0.222, 0.083, 0.089, 0.100, 0.003, 0.000, 2.6),
          (0.242, 0.072, 0.075, 0.090, 0.005, 0.000, 2.5),
          (0.257, 0.048, 0.046, 0.060, 0.008, 0.000, 2.3)]

HEAD_H = [(0.000, 0.055, 0.052, 0.056, 0.010, 0.000, 2.0),
          (0.046, 0.075, 0.088, 0.066, 0.000, -0.022, 2.4),
          (0.085, 0.089, 0.101, 0.088, 0.000, -0.010, 2.7),
          (0.125, 0.091, 0.103, 0.099, 0.000, 0.000, 2.8),
          (0.160, 0.091, 0.100, 0.104, 0.000, 0.000, 2.8),
          (0.192, 0.089, 0.101, 0.106, 0.000, 0.000, 2.8),
          (0.222, 0.083, 0.089, 0.100, 0.003, 0.000, 2.6),
          (0.242, 0.072, 0.075, 0.090, 0.005, 0.000, 2.5),
          (0.257, 0.048, 0.046, 0.060, 0.008, 0.000, 2.3)]


def build_rafa():
    S = dict(hip_z=0.935, leg_x=0.092, knee_z=0.505, ankle_x=0.098, ankle_z=0.085, ball_y=-0.10, toe_y=-0.165,
             spine_z=1.04, spine1_z=1.16, spine2_z=1.29, neck_z=1.47, head_z=1.555, head_top=1.80,
             arm_x=0.165, arm_z=1.425, elbow_x=0.44, wrist_x=0.685, hand_end=0.80)
    B, rig = Builder(), Rig(S)
    skin = 'skin_rafa'

    # torso (tank top + jeans)
    T = [(0.835, 0.070, 0.055, 0.060, 0, 0.0, 2.4), (0.880, 0.148, 0.085, 0.092, 0, 0.0, 2.6),
         (0.950, 0.166, 0.095, 0.108, 0, 0.0, 2.6), (1.030, 0.158, 0.092, 0.096, 0, 0.0, 2.6),
         (1.110, 0.150, 0.092, 0.088, 0, 0.0, 2.6), (1.210, 0.160, 0.100, 0.092, 0, 0.0, 2.6),
         (1.310, 0.176, 0.110, 0.098, 0, 0.0, 2.6), (1.390, 0.184, 0.104, 0.100, 0, -0.004, 2.6),
         (1.455, 0.160, 0.080, 0.084, 0, -0.010, 2.6), (1.490, 0.072, 0.058, 0.060, 0, -0.010, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    zs = [k[0] for k in T]

    def tcol(i, j):
        m = abs(mid_ang(TORSO_ANG, j))
        if i <= 2:
            return 'jeans'
        if i == 7 and m < 50:
            return skin
        if i >= 8:
            return skin
        return 'tank_white'
    B.loft('torso', tsec, zs, TORSO_ANG, tcol, rig.torso, cap0='jeans', cap1=skin)
    # belt
    B.loft('belt', tsec, [0.995, 1.035], TORSO_ANG, 'belt_brown', rig.torso, ts=0.006)
    hit = B.cast_radial(['belt'], 1.015, 0)
    B.decal('belt', ['belt'], hit, rrect(0.034, 0.028), 'gold', offset=0.001, thick=0.004)

    # open tropical shirt (shell)
    SH = [(0.950, 0.186, 0.114, 0.126, 0, 0.0, 2.6), (1.030, 0.181, 0.112, 0.116, 0, 0.0, 2.6),
          (1.110, 0.177, 0.112, 0.108, 0, 0.0, 2.6), (1.210, 0.179, 0.116, 0.106, 0, 0.0, 2.6),
          (1.310, 0.190, 0.123, 0.110, 0, 0.0, 2.6), (1.390, 0.198, 0.117, 0.112, 0, -0.004, 2.6),
          (1.455, 0.173, 0.093, 0.097, 0, -0.010, 2.6), (1.497, 0.088, 0.071, 0.073, 0, -0.010, 2.2)]
    ssec = Section((0, 0, 0), Z, X, -Y, SH)
    szs = [k[0] for k in SH]
    opens = [15, 15, 16, 17, 19, 22, 26, 30]
    rk = [{'angles': [o, 50, 80, 108, 140, 180, 220, 252, 280, 310, 360 - o]} for o in opens]

    def shcol(i, j):
        return 'shirt_teal'
    B.loft('shirt', ssec, szs, None, shcol, rig.torso, closed=False, ring_kw=rk)
    # collar band
    csec = Section((0, 0, 0), Z, X, -Y, [(1.488, 0.112, 0.092, 0.100, 0, -0.010, 2.4),
                                         (1.535, 0.070, 0.064, 0.070, 0, -0.012, 2.2)])
    cang = [36, 70, 110, 145, 180, 215, 250, 290, 324]
    B.loft('collar', csec, [1.488, 1.535], cang, 'shirt_teal_d', rig.torso, closed=False)

    # neck + head
    build_neck(B, S, rig, 0.056, 0.052, skin)
    hsec, hbase, sc, hp = build_head(B, S, rig, dict(rings=HEAD_M, scale=1.0), dict(skin=skin, brow='hair_black'))
    # goatee + light moustache
    hg = B.cast(['head'], hp(0, -0.3, 0.052), Y)
    B.decal('beard', ['head'], hg, [(-0.013, 0.01), (0.013, 0.01), (0.011, -0.006), (0, -0.013), (-0.011, -0.006)],
            'hair_black', offset=0.001, thick=0.004)
    hmu = B.cast(['head'], hp(0, -0.3, 0.104), Y)
    B.decal('beard', ['head'], hmu, [(-0.026, -0.006), (-0.012, 0.002), (0, 0.003), (0.012, 0.002), (0.026, -0.006), (0, -0.002)],
            'hair_black', offset=0.0015, thick=0.002)
    # short faded hair (mostly under cap)
    hair_t = hairline(0.205, 0.148, 0.095, -0.009, lambda z, a: 0.005 if 60 < a < 120 else 0.007)
    hair_shell(B, hsec, hsec.hair_levels, hair_t, 'hair_black', rig.bone('Head'))
    # backwards cap
    ck = [0.186, 0.205, 0.222, 0.242, 0.257]
    cts = [0.019, 0.021, 0.021, 0.020, 0.017]
    rings, cents = [], []
    for z, t in zip(ck, cts):
        pts, c = hsec.ring(z, HEAD_ANG, t, tilt_add=0.012 if z == ck[0] else 0.0)
        rings.append(pts)
        cents.append(c)

    def capcol(i, j):
        m = abs(mid_ang(HEAD_ANG, j))
        if i == 0 and m < 15:
            return 'hair_black'
        return 'cap_red'
    B.loft_pts('cap', rings, cents, capcol, rig.bone('Head'), cap1='cap_red', cap1_pt=cents[-1] + Z * 0.024)
    # visor at the back
    vin = []
    for a in np.linspace(118, 242, 9):
        pts, c = hsec.ring(ck[0], [a], 0.019, tilt_add=0.012)
        vin.append(pts[0])
    vin = np.array(vin)
    c0 = hsec.center(ck[0])
    vout = []
    for p in vin:
        rd = norm(np.array([p[0] - c0[0], p[1] - c0[1], 0]))
        vout.append(p + rd * 0.075 - Z * 0.012)
    vpts = list(vin) + list(vout) + [p + Z * 0.008 for p in vin] + [p + Z * 0.008 for p in vout]
    B.hull('cap', vpts, lambda n, c: 'cap_red_d' if n[2] < -0.3 else 'cap_red', rig.bone('Head'))
    top = cents[-1] + Z * 0.024
    B.hull('cap', [top + np.array([dx, dy, dz]) for dx in (-0.008, 0.008) for dy in (-0.008, 0.008) for dz in (-0.004, 0.006)],
           'cap_red_d', rig.bone('Head'))

    # gold chain
    chain_necklace(B, S, rig, ['torso', 'neck'], 1.345, 1.49, 'gold')

    # arms: short sleeves
    A = [(0.100, 0.058, 0.056, 0.056, -0.005, 0, 2.4), (0.165, 0.066, 0.062, 0.062, 0.0, 0, 2.4),
         (0.240, 0.058, 0.056, 0.056, 0, 0, 2.4), (0.320, 0.051, 0.051, 0.050, 0, 0, 2.4),
         (0.440, 0.042, 0.044, 0.046, 0, 0, 2.4), (0.500, 0.046, 0.048, 0.046, 0, 0, 2.4),
         (0.600, 0.037, 0.040, 0.039, 0, 0, 2.4), (0.685, 0.028, 0.034, 0.033, 0, 0, 2.4)]
    for side in (1, -1):
        build_arm(B, S, rig, side, A, [0.10, 0.165, 0.24, 0.318, 0.318, 0.38, 0.44, 0.50, 0.60, 0.69],
                  [0.012, 0.012, 0.013, 0.017, 0, 0, 0, 0, 0, 0],
                  ['shirt_teal', 'shirt_teal', 'shirt_teal', 'shirt_teal_d', skin, skin, skin, skin, skin], skin)
        build_hand(B, S, rig, side, skin)

    # tropical flowers on the shirt
    rng = np.random.default_rng(7)
    cols = ['flower_white', 'flower_yellow', 'flower_coral']
    centers = {'flower_white': 'flower_yellow', 'flower_yellow': 'flower_coral', 'flower_coral': 'flower_white'}
    k = 0
    for z in np.arange(0.99, 1.45, 0.075):
        row = int(round((z - 0.99) / 0.075))
        for phi in np.arange(24 + (row % 2) * 17, 340, 34):
            ph = phi + rng.uniform(-6, 6)
            hit = B.cast_radial(['shirt'], z + rng.uniform(-0.015, 0.015), ph)
            if hit is None:
                continue
            rr = 0.022 + 0.007 * rng.random()
            col = cols[k % 3]
            if k % 4 == 3:
                B.decal('flowers', ['shirt'], hit, leaf(rr * 2.6, rr * 1.1, rng.uniform(0, 180)), 'shirt_teal_d', offset=0.0016)
            else:
                B.decal('flowers', ['shirt'], hit, flower(rr, 5, rng.random() * 72), col, offset=0.0018)
                B.decal('flowers', ['shirt'], hit, flower(rr * 0.32, 5, 0, 10), centers[col], offset=0.0030, fan=False)
            k += 1
    for side in (1, -1):
        for s_, a in ((0.19, 50), (0.22, 150), (0.27, 95), (0.21, 250), (0.28, 320), (0.17, 205)):
            arm_axis_pt = np.array([side * s_, 0, S['arm_z']])
            ang = np.radians(a)
            dirv = np.array([0, -np.cos(ang), np.sin(ang)])
            hit = B.cast(['arm'], arm_axis_pt + dirv * 0.4, -dirv)
            if hit is not None and abs(hit[0][0]) < 0.30:
                B.decal('flowers', ['arm'], hit, flower(0.02, 5, a), cols[k % 3], offset=0.0018)
                B.decal('flowers', ['arm'], hit, flower(0.0065, 5, 0, 10), centers[cols[k % 3]], offset=0.003, fan=False)
                k += 1

    # legs: jeans with rolled cuffs
    LK = [(1.000, 0.080, 0.080, 0.082, 0.000, 0.000, 2.4), (0.900, 0.095, 0.094, 0.100, 0.002, 0.000, 2.4),
          (0.760, 0.087, 0.087, 0.090, 0.004, 0.002, 2.4), (0.620, 0.072, 0.074, 0.072, 0.005, 0.004, 2.4),
          (0.500, 0.066, 0.068, 0.064, 0.006, 0.006, 2.4), (0.400, 0.064, 0.063, 0.066, 0.006, 0.004, 2.4),
          (0.260, 0.060, 0.060, 0.061, 0.006, 0.002, 2.4), (0.120, 0.058, 0.059, 0.059, 0.006, 0.000, 2.4),
          (0.060, 0.058, 0.059, 0.059, 0.006, 0.000, 2.4)]
    for side in (1, -1):
        build_leg(B, S, rig, side, LK, [1.0, 0.9, 0.76, 0.62, 0.5, 0.4, 0.26, 0.19, 0.19, 0.13, 0.13, 0.07],
                  [0, 0, 0, 0, 0, 0, 0, 0, 0.007, 0.007, -0.019, -0.019],
                  ['jeans'] * 7 + ['jeans_cuff', 'jeans_cuff', 'jeans_cuff', 'sock'])
        SK = [shoe_key(-0.070, 0.034, 0.070), shoe_key(-0.058, 0.043, 0.098), shoe_key(-0.015, 0.049, 0.104),
              shoe_key(0.035, 0.052, 0.088), shoe_key(0.090, 0.055, 0.066), shoe_key(0.140, 0.051, 0.052),
              shoe_key(0.172, 0.038, 0.040)]

        def scol(i, j):
            m = abs(mid_ang(LIMB_ANG, j))
            if i == 0:
                return 'sneaker_red'
            if 1 <= i <= 3 and 50 < m < 135:
                return 'sneaker_red'
            return 'sneaker_white'
        SO = [shoe_key(-0.073, 0.038, 0.024, 0.0, 6), shoe_key(-0.06, 0.048, 0.024, 0.0, 6), shoe_key(0.0, 0.054, 0.024, 0.0, 6),
              shoe_key(0.09, 0.060, 0.024, 0.0, 6), shoe_key(0.15, 0.056, 0.024, 0.0, 6), shoe_key(0.176, 0.042, 0.024, 0.0, 6)]
        build_shoe(B, S, rig, side, SK, scol, SO, 'sole_white')
        # laces
        hit = B.cast(['shoe'], np.array([side * S['ankle_x'], -0.035, 0.3]), -Z)
        B.decal('shoe', ['shoe'], hit, rrect(0.036, 0.05, 0.2), 'lace_grey', offset=0.001, thick=0.003, up=(0, -1, 0))
    return B, S


def build_lima():
    S = dict(hip_z=0.90, leg_x=0.088, knee_z=0.485, ankle_x=0.092, ankle_z=0.082, ball_y=-0.095, toe_y=-0.155,
             spine_z=1.0, spine1_z=1.11, spine2_z=1.23, neck_z=1.405, head_z=1.485, head_top=1.72,
             arm_x=0.150, arm_z=1.37, elbow_x=0.41, wrist_x=0.64, hand_end=0.745)
    B, rig = Builder(), Rig(S)
    skin = 'skin_lima'
    T = [(0.800, 0.068, 0.052, 0.058, 0, 0, 2.4), (0.850, 0.148, 0.083, 0.094, 0, 0, 2.6),
         (0.920, 0.168, 0.094, 0.118, 0, 0, 2.6), (1.000, 0.150, 0.086, 0.096, 0, 0, 2.6),
         (1.070, 0.130, 0.084, 0.082, 0, 0, 2.6), (1.150, 0.140, 0.092, 0.084, 0, 0, 2.6),
         (1.230, 0.150, 0.124, 0.088, 0, 0.004, 2.6), (1.300, 0.157, 0.110, 0.090, 0, 0.002, 2.6),
         (1.355, 0.158, 0.090, 0.088, 0, -0.004, 2.6), (1.400, 0.140, 0.074, 0.078, 0, -0.010, 2.6),
         (1.432, 0.060, 0.050, 0.054, 0, -0.010, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)

    def tcol(i, j):
        m = abs(mid_ang(TORSO_ANG, j))
        if i <= 2:
            return 'police_pants'
        if i == 9 and m < 20:
            return skin
        return 'police_navy'
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, tcol, rig.torso, cap0='police_pants', cap1=skin)
    # placket
    for z0, z1 in ((1.02, 1.39),):
        pass
    # duty belt
    B.loft('belt', tsec, [0.985, 1.045], TORSO_ANG, 'black', rig.torso, ts=0.013)
    hit = B.cast_radial(['belt'], 1.015, 0)
    B.decal('belt', ['belt'], hit, rrect(0.04, 0.034), 'silver', offset=0.001, thick=0.004)
    # holster (right hip) + pouches
    r = surface_box(B, 'gear', ['belt'], 1.0, -96, (0.055, 0.045, 0.15), 'black', rig.torso)
    if r:
        H, N = r
        B.box('gear', H + N * 0.05 + Z * 0.07, (0.03, 0.028, 0.05), 'black_soft', rig.torso,
              rot=np.stack([norm(np.cross(Z, N)), N, Z], 1))
    for phi, sz in ((-48, (0.05, 0.035, 0.055)), (52, (0.045, 0.035, 0.05)), (95, (0.06, 0.04, 0.06)), (150, (0.05, 0.035, 0.045))):
        surface_box(B, 'gear', ['belt'], 1.01, phi, sz, 'black_soft', rig.torso)
    # collar
    csec = Section((0, 0, 0), Z, X, -Y, [(1.425, 0.092, 0.074, 0.082, 0, -0.010, 2.4),
                                         (1.470, 0.060, 0.056, 0.062, 0, -0.012, 2.2)])
    B.loft('collar', csec, [1.425, 1.47], [24, 70, 110, 145, 180, 215, 250, 290, 336], 'police_navy_d', rig.torso, closed=False)
    # pockets, badge, name tag, radio
    for side in (1, -1):
        phi = 30 * side
        hit = B.cast_radial(['torso'], 1.245, phi)
        B.decal('uniform', ['torso'], hit, rrect(0.062, 0.07, 0.3), 'police_navy_d', offset=0.001, thick=0.003)
        hit = B.cast_radial(['torso'], 1.287, phi)
        B.decal('uniform', ['torso', 'uniform'], hit, [(-0.034, 0.012), (0.034, 0.012), (0.034, -0.006), (0, -0.016), (-0.034, -0.006)],
                'police_navy_d', offset=0.003, thick=0.004)
    hit = B.cast_radial(['torso'], 1.322, 31)
    B.decal('badge', ['torso'], hit, star(6, 0.026, 0.016, 0), 'badge_gold', offset=0.004, thick=0.004)
    hit = B.cast_radial(['torso'], 1.318, -31)
    B.decal('badge', ['torso'], hit, rrect(0.05, 0.012, 0.2), 'badge_gold', offset=0.004, thick=0.002)
    hit = B.cast_radial(['torso'], 1.03 + 0.25, 0)
    for z in (1.10, 1.18, 1.26, 1.34):
        h = B.cast_radial(['torso'], z, 0)
        B.decal('uniform', ['torso'], h, rrect(0.009, 0.009), 'black_soft', offset=0.002, thick=0.002)
    # radio on left shoulder strap
    H, N, _ = B.cast_radial(['torso'], 1.36, 48)
    B.box('gear', H + N * 0.012, (0.032, 0.024, 0.06), 'black', rig.torso, rot=np.stack([norm(np.cross(Z, N)), N, Z], 1))
    # epaulettes
    for side in (1, -1):
        hit = B.cast(['torso'], np.array([side * 0.115, 0.0, 1.7]), -Z)
        B.decal('uniform', ['torso'], hit, rrect(0.085, 0.034, 0.3), 'police_navy_d', offset=0.001, thick=0.004, up=(0, -1, 0))

    build_neck(B, S, rig, 0.047, 0.044, skin)
    hsec, hbase, sc, hp = build_head(B, S, rig, dict(rings=HEAD_F, scale=0.95),
                                     dict(skin=skin, brow='hair_brown', lashes=True, lips=True, brow_w=0.7, brow_dz=0.026, eye_k=1.12))
    # hair (under cap) + bun
    hair_t = hairline(0.215 * 0.95, 0.115 * 0.95, 0.06 * 0.95, -0.009, lambda z, a: 0.014 if a > 60 else 0.01)
    hair_shell(B, hsec, hsec.hair_levels, hair_t, 'hair_brown', rig.bone('Head'))
    ico = []
    phi_g = (1 + 5 ** 0.5) / 2
    for a in (-1, 1):
        for b in (-phi_g, phi_g):
            ico += [(0, a, b), (a, b, 0), (b, 0, a)]
    ico = np.array(ico) / np.linalg.norm([1, phi_g])
    bc = hp(0, 0.112, 0.118)
    B.hull('hair', [bc + np.array([p[0] * 0.040, p[1] * 0.034, p[2] * 0.036]) * sc for p in ico], 'hair_brown', rig.bone('Head'))
    # earrings
    for side in (1, -1):
        c = hp(side * 0.096, 0.026, 0.112)
        B.box('acc', c, (0.007, 0.007, 0.012), 'gold', rig.bone('Head'))
    # police peaked cap
    pc = Section(hbase, Z, X, -Y, [(0.188 * sc, 0.096 * sc, 0.105 * sc, 0.112 * sc, 0, 0.0, 2.6, 0.016 * sc),
                                   (0.226 * sc, 0.097 * sc, 0.106 * sc, 0.113 * sc, 0, 0.0, 2.6, 0.016 * sc),
                                   (0.258 * sc, 0.111 * sc, 0.124 * sc, 0.118 * sc, 0, -0.004 * sc, 2.6, 0.020 * sc),
                                   (0.274 * sc, 0.114 * sc, 0.129 * sc, 0.118 * sc, 0, -0.006 * sc, 2.6, 0.024 * sc)])
    pz = [0.188 * sc, 0.226 * sc, 0.258 * sc, 0.274 * sc]
    B.loft('pcap', pc, pz, HEAD_ANG, lambda i, j: 'black' if i == 0 else 'police_navy', rig.bone('Head'), cap1='police_navy')
    vin = np.array([pc.ring(pz[0], [a])[0][0] for a in np.linspace(-72, 72, 9)])
    c0 = pc.center(pz[0])
    vout = [p + norm(np.array([p[0] - c0[0], p[1] - c0[1], 0])) * 0.054 * sc - Z * 0.014 * sc for p in vin]
    vpts = list(vin) + list(vout) + [p + Z * 0.007 for p in vin] + [p + Z * 0.007 for p in vout]
    B.hull('pcap', vpts, 'black', rig.bone('Head'))
    hit = B.cast(['pcap'], hp(0, -0.4, 0.246), Y)
    B.decal('pcap', ['pcap'], hit, [(0, 0.016), (0.014, 0.008), (0.012, -0.01), (0, -0.017), (-0.012, -0.01), (-0.014, 0.008)],
            'badge_gold', offset=0.001, thick=0.004)

    A = [(0.090, 0.050, 0.050, 0.050, -0.005, 0, 2.4), (0.150, 0.057, 0.054, 0.054, 0, 0, 2.4),
         (0.220, 0.050, 0.049, 0.049, 0, 0, 2.4), (0.300, 0.045, 0.045, 0.044, 0, 0, 2.4),
         (0.410, 0.037, 0.039, 0.040, 0, 0, 2.4), (0.470, 0.040, 0.042, 0.040, 0, 0, 2.4),
         (0.560, 0.033, 0.035, 0.034, 0, 0, 2.4), (0.640, 0.025, 0.030, 0.029, 0, 0, 2.4)]
    for side in (1, -1):
        build_arm(B, S, rig, side, A, [0.09, 0.15, 0.22, 0.292, 0.292, 0.35, 0.41, 0.47, 0.56, 0.645],
                  [0.010, 0.010, 0.011, 0.013, 0, 0, 0, 0, 0, 0],
                  ['police_navy'] * 3 + ['police_navy_d', skin, skin, skin, skin, skin], skin)
        build_hand(B, S, rig, side, skin, k=0.9)
        # sleeve patch
        hit = B.cast(['arm'], np.array([side * 0.215, 0, S['arm_z'] + 0.4]), -Z)
        B.decal('uniform', ['arm'], hit, [(-0.022, 0.018), (0.022, 0.018), (0.022, -0.012), (0, -0.026), (-0.022, -0.012)],
                'badge_gold', offset=0.001, thick=0.002, up=(0, -1, 0))
        B.decal('uniform', ['arm'], hit, [(-0.015, 0.012), (0.015, 0.012), (0.015, -0.008), (0, -0.018), (-0.015, -0.008)],
                'patch_blue', offset=0.004, thick=0.001, up=(0, -1, 0))
    # watch
    wsec = Section((0, 0, S['arm_z']), X, Z, -Y, [(0.60, 0.030, 0.034, 0.033, 0, 0, 2.4)])
    LK = [(0.960, 0.078, 0.078, 0.084, 0, 0, 2.4), (0.860, 0.090, 0.088, 0.100, 0.003, 0, 2.4),
          (0.730, 0.080, 0.080, 0.084, 0.005, 0.002, 2.4), (0.600, 0.068, 0.070, 0.068, 0.006, 0.004, 2.4),
          (0.485, 0.062, 0.064, 0.060, 0.006, 0.005, 2.4), (0.380, 0.061, 0.060, 0.063, 0.006, 0.003, 2.4),
          (0.250, 0.058, 0.058, 0.059, 0.006, 0.0, 2.4), (0.140, 0.060, 0.060, 0.060, 0.006, 0.0, 2.4),
          (0.070, 0.050, 0.050, 0.050, 0.006, 0.0, 2.4)]
    for side in (1, -1):
        build_leg(B, S, rig, side, LK, [0.96, 0.86, 0.73, 0.60, 0.485, 0.38, 0.25, 0.14, 0.14, 0.09],
                  [0, 0, 0, 0, 0, 0, 0, 0, -0.016, -0.016], ['police_pants'] * 7 + ['police_navy_d', 'boot_black'])
        SK = [shoe_key(-0.062, 0.034, 0.075), shoe_key(-0.052, 0.042, 0.19), shoe_key(-0.010, 0.046, 0.195),
              shoe_key(0.030, 0.048, 0.098), shoe_key(0.085, 0.050, 0.068), shoe_key(0.130, 0.046, 0.054),
              shoe_key(0.160, 0.035, 0.042)]
        SO = [shoe_key(-0.066, 0.038, 0.028, 0.0, 6), shoe_key(-0.055, 0.047, 0.028, 0.0, 6), shoe_key(0.0, 0.051, 0.028, 0.0, 6),
              shoe_key(0.085, 0.055, 0.028, 0.0, 6), shoe_key(0.14, 0.050, 0.028, 0.0, 6), shoe_key(0.164, 0.039, 0.028, 0.0, 6)]
        build_shoe(B, S, rig, side, SK, 'boot_black', SO, 'sole_dark')
    return B, S


def build_nogueira():
    S = dict(hip_z=0.925, leg_x=0.10, knee_z=0.50, ankle_x=0.105, ankle_z=0.085, ball_y=-0.10, toe_y=-0.17,
             spine_z=1.04, spine1_z=1.16, spine2_z=1.29, neck_z=1.462, head_z=1.548, head_top=1.80,
             arm_x=0.18, arm_z=1.415, elbow_x=0.45, wrist_x=0.69, hand_end=0.805)
    B, rig = Builder(), Rig(S)
    skin = 'skin_nog'
    T = [(0.830, 0.078, 0.062, 0.066, 0, 0, 2.4), (0.880, 0.165, 0.100, 0.100, 0, 0, 2.6),
         (0.950, 0.188, 0.122, 0.116, 0, 0, 2.6), (1.030, 0.192, 0.148, 0.110, 0, 0.004, 2.6),
         (1.120, 0.196, 0.162, 0.108, 0, 0.006, 2.6), (1.210, 0.196, 0.150, 0.108, 0, 0.004, 2.6),
         (1.300, 0.198, 0.128, 0.110, 0, 0.0, 2.6), (1.380, 0.198, 0.110, 0.108, 0, -0.004, 2.6),
         (1.445, 0.176, 0.086, 0.090, 0, -0.010, 2.6), (1.480, 0.086, 0.068, 0.068, 0, -0.010, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)

    def tcol(i, j):
        m = abs(mid_ang(TORSO_ANG, j))
        if i <= 1:
            return 'pants_cream'
        if i >= 7 and m < 30:
            return skin
        return 'shirt_pink'
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, tcol, rig.torso, cap0='pants_cream', cap1=skin)

    # jacket shell with V opening
    J = [(0.860, 0.200, 0.152, 0.132, 0, 0.006, 2.6), (0.950, 0.203, 0.160, 0.128, 0, 0.008, 2.6),
         (1.030, 0.205, 0.168, 0.124, 0, 0.008, 2.6), (1.120, 0.208, 0.176, 0.120, 0, 0.008, 2.6),
         (1.210, 0.208, 0.165, 0.120, 0, 0.006, 2.6), (1.300, 0.211, 0.143, 0.122, 0, 0.0, 2.6),
         (1.380, 0.212, 0.125, 0.120, 0, -0.004, 2.6), (1.445, 0.190, 0.100, 0.103, 0, -0.010, 2.6),
         (1.495, 0.096, 0.080, 0.080, 0, -0.010, 2.2)]
    jsec = Section((0, 0, 0), Z, X, -Y, J)
    jz = [0.86, 0.95, 1.03, 1.10, 1.17, 1.24, 1.31, 1.38, 1.445, 1.495]
    vb = 5
    c1 = {5: 7, 6: 10, 7: 13, 8: 16, 9: 18}
    c2 = {}
    rk = []
    for i in range(len(jz)):
        a1 = c1.get(i, 16)
        a2 = c2.get(i, 48)
        rk.append({'angles': [0, a1, a2, 80, 108, 140, 180, 220, 252, 280, 360 - a2, 360 - a1]})

    def jcol(i, j):
        if i >= vb and j in (0, 11):
            return None
        if i >= vb and j in (1, 10):
            return 'suit_cream_d'
        return 'suit_cream'
    B.loft('jacket', jsec, jz, None, jcol, rig.torso, ring_kw=rk)
    # jacket collar around the back of the neck
    csec = Section((0, 0, 0), Z, X, -Y, [(1.488, 0.118, 0.098, 0.106, 0, -0.010, 2.4),
                                         (1.540, 0.078, 0.070, 0.080, 0, -0.012, 2.2)])
    B.loft('collar', csec, [1.488, 1.54], [50, 80, 112, 145, 180, 215, 248, 280, 310], 'suit_cream_d', rig.torso, closed=False)
    # pink shirt collar points
    for side in (1, -1):
        hit = B.cast_radial(['jacket'], 1.425, side * 40)
        B.decal('collar', ['jacket'], hit, [(side * a, b) for a, b in [(-0.03, 0.03), (0.012, 0.02), (0.03, -0.045), (-0.012, -0.012)]],
                'shirt_pink', offset=0.002, thick=0.004)
    # buttons + pocket square + breast pocket
    for z in (1.12, 1.03):
        h = B.cast_radial(['jacket'], z, 0)
        B.decal('jacket', ['jacket'], h, rrect(0.016, 0.016), 'button_dark', offset=0.001, thick=0.003)
    h = B.cast_radial(['jacket'], 1.31, 58)
    B.decal('jacket', ['jacket'], h, rrect(0.07, 0.008, 0.1), 'suit_cream_d', offset=0.001, thick=0.002)
    h = B.cast_radial(['jacket'], 1.322, 58)
    B.decal('jacket', ['jacket'], h, [(-0.026, 0.0), (-0.012, 0.016), (0.0, 0.004), (0.014, 0.018), (0.026, 0.0)],
            'pocket_red', offset=0.002, thick=0.004)
    for side in (1, -1):
        h = B.cast_radial(['jacket'], 0.99, side * 62)
        B.decal('jacket', ['jacket'], h, rrect(0.09, 0.012, 0.1), 'suit_cream_d', offset=0.001, thick=0.003)

    build_neck(B, S, rig, 0.064, 0.062, skin)
    hsec, hbase, sc, hp = build_head(B, S, rig, dict(rings=HEAD_H, scale=1.07),
                                     dict(skin=skin, brow='hair_black', brow_w=1.25, brow_dz=0.028))
    # slicked-back hair, grey temples
    def slick(z, a):
        k = HEAD_ANG.index(min(HEAD_ANG, key=lambda x: abs(((x - a + 180) % 360) - 180)))
        top = 0.019 if k % 2 == 0 else 0.014
        return top if a < 75 else 0.010

    def hair_t(z, a):
        aa = abs(((a + 180) % 360) - 180)
        if aa < 30:
            line = 0.236 * sc
        elif aa < 75:
            line = 0.215 * sc
        elif aa <= 105:
            line = 0.170 * sc
        else:
            line = (0.170 + (0.092 - 0.170) * smoothstep(105, 165, aa)) * sc
        return slick(z, aa) if z >= line - 1e-6 else -0.009
    hair_shell(B, hsec, hsec.hair_levels, hair_t, 'hair_black', rig.bone('Head'), top_extra=0.0)
    for side in (1, -1):
        h = B.cast(['hair'], hp(side * 0.2, 0.02, 0.19), np.array([-side, 0, 0]))
        if h is not None:
            B.decal('hair', ['hair'], h, rrect(0.06, 0.03, 0.4), 'hair_grey', offset=0.0015, up=(0, 0, 1))
    # moustache
    hmu = B.cast(['head'], hp(0, -0.3, 0.106), Y)
    B.decal('beard', ['head'], hmu, [(-0.033, -0.013), (-0.02, 0.0), (0, 0.004), (0.02, 0.0), (0.033, -0.013),
                                     (0.024, -0.016), (0, -0.008), (-0.024, -0.016)], 'hair_black', offset=0.002, thick=0.006)
    # sunglasses
    hw = rig.bone('Head')
    for side in (1, -1):
        h = B.cast(['head'], hp(side * 0.04, -0.3, 0.162), Y)
        B.decal('glasses', ['head'], h, [(side * a, b) for a, b in rrect(0.05, 0.034, 0.35)], 'lens_dark', offset=0.012, thick=0.004)
        B.decal('glasses', ['head'], h, [(side * a, b) for a, b in [(-0.026, 0.014), (0.026, 0.014), (0.026, 0.02), (-0.026, 0.02)]],
                'gold', offset=0.012, thick=0.006, fan=False)
        bar(B, 'glasses', hp(side * 0.066, -0.084, 0.178), hp(side * 0.095, 0.02, 0.168), (0.006, 0.006), 'gold', hw)
    bar(B, 'glasses', hp(-0.014, -0.118, 0.176), hp(0.014, -0.118, 0.176), (0.006, 0.006), 'gold', hw)

    chain_necklace(B, S, rig, ['torso', 'neck'], 1.36, 1.49, 'gold', r=0.0065, off=0.007)

    A = [(0.100, 0.066, 0.064, 0.064, -0.005, 0, 2.4), (0.180, 0.074, 0.070, 0.070, 0, 0, 2.4),
         (0.260, 0.066, 0.064, 0.064, 0, 0, 2.4), (0.340, 0.058, 0.058, 0.057, 0, 0, 2.4),
         (0.450, 0.048, 0.050, 0.052, 0, 0, 2.4), (0.510, 0.051, 0.053, 0.051, 0, 0, 2.4),
         (0.610, 0.042, 0.045, 0.044, 0, 0, 2.4), (0.690, 0.031, 0.037, 0.036, 0, 0, 2.4)]
    for side in (1, -1):
        build_arm(B, S, rig, side, A, [0.10, 0.18, 0.26, 0.34, 0.45, 0.51, 0.61, 0.645, 0.645, 0.668, 0.668, 0.695],
                  [0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.014, 0.014, 0.005, 0.005, 0.0, 0.0],
                  ['suit_cream'] * 6 + ['suit_cream', 'suit_cream_d', 'shirt_pink', 'shirt_pink_d', skin], skin)
        build_hand(B, S, rig, side, skin, k=1.06)
    # gold pinky ring + watch (left)
    wsec = Section((0, 0, S['arm_z']), X, Z, -Y, [(0.70, 0.032, 0.038, 0.037, 0, 0, 2.4)])
    B.loft('acc', wsec, [0.672, 0.684], LIMB_ANG, 'gold', rig.arm(1), ts=0.007)
    ring_c = np.array([-(S['wrist_x'] + 0.098), 0.034, S['arm_z'] - 0.012])
    B.box('acc', ring_c, (0.016, 0.014, 0.034), 'gold', rig.arm(-1))

    LK = [(1.000, 0.088, 0.088, 0.090, 0, 0, 2.4), (0.900, 0.100, 0.098, 0.104, 0.002, 0, 2.4),
          (0.760, 0.092, 0.092, 0.094, 0.004, 0.002, 2.4), (0.620, 0.080, 0.082, 0.080, 0.005, 0.004, 2.4),
          (0.500, 0.074, 0.076, 0.072, 0.005, 0.005, 2.4), (0.380, 0.072, 0.072, 0.072, 0.005, 0.003, 2.4),
          (0.240, 0.068, 0.068, 0.068, 0.005, 0.0, 2.4), (0.100, 0.066, 0.066, 0.066, 0.005, 0.0, 2.4),
          (0.060, 0.050, 0.050, 0.050, 0.005, 0, 2.4)]
    for side in (1, -1):
        build_leg(B, S, rig, side, LK, [1.0, 0.9, 0.76, 0.62, 0.5, 0.38, 0.24, 0.088, 0.088, 0.06],
                  [0, 0, 0, 0, 0, 0, 0, 0, -0.022, -0.022], ['pants_cream'] * 7 + ['suit_cream_d', 'pants_cream'])
        SK = [shoe_key(-0.070, 0.036, 0.062), shoe_key(-0.058, 0.045, 0.076), shoe_key(-0.015, 0.050, 0.082),
              shoe_key(0.035, 0.052, 0.074), shoe_key(0.090, 0.052, 0.058), shoe_key(0.140, 0.046, 0.046),
              shoe_key(0.176, 0.032, 0.036)]
        SO = [shoe_key(-0.072, 0.039, 0.018, 0.0, 6), shoe_key(-0.06, 0.048, 0.018, 0.0, 6), shoe_key(0.0, 0.053, 0.018, 0.0, 6),
              shoe_key(0.09, 0.056, 0.018, 0.0, 6), shoe_key(0.15, 0.05, 0.018, 0.0, 6), shoe_key(0.179, 0.036, 0.018, 0.0, 6)]
        build_shoe(B, S, rig, side, SK, 'loafer_brown', SO, 'sole_dark')
        hit = B.cast(['shoe'], np.array([side * S['ankle_x'], -0.06, 0.3]), -Z)
        B.decal('shoe', ['shoe'], hit, rrect(0.03, 0.01, 0.2), 'gold', offset=0.001, thick=0.003, up=(0, -1, 0))
    return B, S


CHARACTERS = {
    'Rafa': dict(build=build_rafa, title='Rafa — Protagonista'),
    'Lima': dict(build=build_lima, title='Oficial Lima — Polícia'),
    'Nogueira': dict(build=build_nogueira, title='Nogueira — O Chefão'),
}
