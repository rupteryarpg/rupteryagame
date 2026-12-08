"""Item kit (Synty-style, same palette/shading as the cemetery kit): weapons, armour, jewellery, potions, materials,
pets, mounts and the inventory tab icons. Each piece is built around the origin (Z up, front toward -Y).
meta['icon'] = dict(rot=(rx, ry, rz) degrees applied only for the icon render, zoom=k).
PIECES: name -> fn() returning (Builder, meta)."""
import math
import numpy as np
from builder import Builder, Section, X, Y, Z, norm
from wizard import tube_along, gomo, strand, icosphere, ICO
from characters import star, rrect
import envkit as K
from envkit import ST, cbox, ngon, tube, skull, bone_long, ribcage, candle, place, rz, rx, ry, poly_circle, by_normal

IPAL = dict(K.KPAL)
IPAL.update({
    'gold': '#d9b14a', 'gold_d': '#a8812e', 'gold_l': '#f2d47c', 'silver': '#cfd3d9', 'silver_d': '#9ea3ab',
    'metal': '#3c4047', 'metal_l': '#5a5f68', 'gun_wood': '#8a5a32',
    'wood': '#8a5a32', 'wood_d': '#5e3d24', 'wood_l': '#a8774a',
    'leather': '#8a5634', 'leather_d': '#5e3a22', 'leather_l': '#a8703f', 'hat': '#b8864e', 'hat_band': '#4a2f1e',
    'cloth_p': '#6c4aa6', 'cloth_pd': '#4c3380', 'cloth_pl': '#8c6cc8', 'cloth_b': '#3f5fae', 'cloth_bd': '#2b4486',
    'cloth_r': '#8e2430', 'cloth_rd': '#62161f', 'cloth_o': '#e8912a', 'cloth_od': '#bf6a16',
    'cloth_g': '#8f8b86', 'cloth_gd': '#6a6762', 'linen': '#ddd1b4', 'linen_d': '#b9ab8b', 'denim': '#3a557e',
    'straw': '#d9b968', 'straw_d': '#b0913f', 'jade': '#4fae86', 'jade_d': '#2f7d5e', 'ruby': '#c8283a',
    'glass': '#cfe6ee', 'cork': '#b88a5a', 'paper': '#e6d8b0', 'paper_d': '#c8b58a', 'ink': '#2a2420', 'seal': '#a8202a',
    'bead': '#6e4024', 'tassel': '#c8372d', 'kasaya': '#9b2219', 'star': '#f2d36b', 'black': '#24211f', 'sole': '#e4dccb',
    'glow_blue': '#5aa8ff', 'glow_gold': '#ffd25a', 'glow_ghost': '#c8f4ff', 'glow_purple': '#c27aff',
    'vidro_r': '#c4283a', 'vidro_b': '#2f63c8', 'vidro_o': '#e6b02c', 'brilho': '#fff6e6', 'ecto': '#56d08a', 'ecto_d': '#2f9a62',
    'ghost': '#dcefff', 'shirt': '#7fa6cf', 'stone_k': '#6f747c',
})
IFLAT = set(K.KFLAT) | {'glow_blue', 'glow_gold', 'glow_ghost', 'glow_purple', 'black', 'brilho'}
IGLOW = dict(K.KGLOW)
IGLOW.update({'glow_blue': ('M_Mana', (0.35, 0.66, 1.0)), 'glow_gold': ('M_Ouro', (1.0, 0.82, 0.35)),
              'glow_ghost': ('M_Fantasma', (0.78, 0.96, 1.0)), 'glow_purple': ('M_Runa', (0.76, 0.48, 1.0))})


def ring_path(c, R, n=18, axis=Z, ref=X, rz_=None):
    a1 = norm(np.asarray(ref, float))
    a2 = np.cross(norm(np.asarray(axis, float)), a1)
    return [np.asarray(c, float) + R * (math.cos(t) * a1 + math.sin(t) * a2) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]


def torus(B, part, c, R, r, col, n=18, axis=Z, ref=X, sides=6):
    B.tube_path(part, ring_path(c, R, n, axis, ref), r, sides, col, ST, closed=True, up=axis)


def gem(B, part, c, r, col, h=1.0, n=6):
    """Faceted cut gem: crown, girdle, pointed pavilion (axis Z)."""
    c = np.asarray(c, float)
    pts = [c + [0, 0, r * 0.55 * h]]
    pts += [c + [r * 0.55 * math.cos(2 * math.pi * k / n), r * 0.55 * math.sin(2 * math.pi * k / n), r * 0.45 * h] for k in range(n)]
    pts += [c + [r * math.cos(2 * math.pi * (k + 0.5) / n), r * math.sin(2 * math.pi * (k + 0.5) / n), r * 0.1 * h] for k in range(n)]
    pts += [c + [0, 0, -r * 0.9 * h]]
    B.hull(part, pts, col, ST)


def staff_shaft(B, z0, z1, r, col, bands=(), band_col='gold'):
    tube(B, 'shaft', [(0, 0, z0), (0.006, 0, (z0 + z1) / 2), (0, 0, z1)], [r * 0.85, r, r * 0.9], col, n=6)
    for z in bands:
        ngon(B, 'bands', (0, 0, z - 0.018), r * 1.35, 0.036, 8, band_col, top_inset=0.003)


# ------------------------------------------------------------------ weapons
def staff_ember():
    B = Builder()
    staff_shaft(B, 0.0, 0.92, 0.042, 'wood', bands=(0.38, 0.64, 0.9))
    tube(B, 'tip', [(0, 0, 0.0), (0, 0, -0.1)], [0.042, 0.008], 'gold', n=6)
    for k in range(3):                                   # three claws cradle the ember
        a = 2 * math.pi * k / 3
        c, s = math.cos(a), math.sin(a)
        tube(B, 'claw', [(0.03 * c, 0.03 * s, 0.9), (0.13 * c, 0.13 * s, 1.03), (0.12 * c, 0.12 * s, 1.17), (0.04 * c, 0.04 * s, 1.26)],
             [0.034, 0.03, 0.024, 0.01], 'wood_d', n=5)
    gem(B, 'ember', (0, 0, 1.1), 0.11, 'glow_candle', h=1.5, n=7)
    gem(B, 'ember', (0, 0, 1.13), 0.065, 'glow_gold', h=1.8, n=5)
    strand(B, 'ribbon', [(0.045, 0, 0.82), (0.13, -0.03, 0.66), (0.12, -0.02, 0.5)], [0.06, 0.054, 0.0], [0.01, 0.01, 0.0], 'cloth_r', ST, Y)
    return B, {'icon': dict(r='X', u='Z', spin=-25, tilt=-34), 'drop': 0.7}


def staff_bone():
    B = Builder()
    pts = [(0, 0, 0.0), (0.012, 0, 0.24), (-0.006, 0, 0.48), (0.01, 0, 0.72), (0, 0, 0.92)]
    for i, (a, b) in enumerate(zip(pts[:-1], pts[1:])):
        tube(B, 'shaft', [a, b], [0.036, 0.033], 'bone' if i % 2 == 0 else 'bone_d', n=6)
        gomo(B, 'shaft', b, (0.055, 0.055, 0.04), 'bone', ST, seed=i, jitter=0.08)
    for z in (0.36, 0.42, 0.48):
        torus(B, 'rope', (0.003, 0, z), 0.044, 0.011, 'rope', n=10)
    skull(B, 'skull', (0, 0, 1.08), 1.9, R=rx(-0.1), eyes='glow_green')
    for k in range(5):
        a = 2 * math.pi * k / 5
        strand(B, 'flame', [(0.05 * math.cos(a), 0.05 * math.sin(a) + 0.03, 1.22), (0.07 * math.cos(a), 0.07 * math.sin(a) + 0.03, 1.36),
                            (0.03 * math.cos(a), 0.03 * math.sin(a) + 0.03, 1.5 + 0.04 * (k % 2))],
               [0.07, 0.056, 0.0], [0.042, 0.035, 0.0], 'glow_green', ST, np.array([math.cos(a), math.sin(a), 0]))
    return B, {'icon': dict(r='X', u='Z', spin=-25, tilt=-34), 'drop': 0.7}


def revolver_parts(B, k=1.6, metal='metal', grip='gun_wood', trim='silver'):
    w = ST
    G = np.zeros(3)
    o = lambda dx, dy, dz=0.0: G + np.array([dx * k, dy * (1 + (k - 1) * 0.45), dz])
    tube_along(B, 'gun', [o(0.014, 0.05, -0.004), o(0.004, 0.012, 0), o(-0.004, -0.034, 0)], [0.034 * k, 0.032 * k, 0.03 * k],
               [0.022 * k, 0.022 * k, 0.022 * k], grip, w, X, n=6, p=3)
    B.box('gun', o(-0.03, -0.05), (0.075 * k, 0.03 * k, 0.026 * k), metal, w)
    tube_along(B, 'gun', [o(-0.008, -0.064), o(-0.052, -0.064)], [0.046 * k] * 2, [0.046 * k] * 2, metal, w, Y, n=6, p=2)
    tube_along(B, 'gun', [o(-0.05, -0.072), o(-0.2, -0.072)], [0.02 * k, 0.019 * k], [0.02 * k, 0.019 * k], metal, w, Y, n=6, p=2)
    tube_along(B, 'gun', [o(-0.05, -0.058), o(-0.17, -0.058)], [0.011 * k] * 2, [0.011 * k] * 2, metal, w, Y, n=6, p=2)
    B.box('gun', o(-0.195, -0.085), (0.012 * k, 0.012 * k, 0.006 * k), trim, w)
    B.box('gun', o(0.012, -0.076), (0.018 * k, 0.02 * k, 0.012 * k), metal, w)
    tube_along(B, 'gun', [o(-0.005, -0.03), o(-0.03, -0.012), o(-0.05, -0.03)], [0.008 * k] * 3, [0.012 * k] * 3, metal, w, Z, n=4, p=2)
    for sz in (1, -1):
        B.box('gun', o(-0.03, -0.064, sz * 0.0235 * k), (0.032 * k, 0.026 * k, 0.004 * k), trim, w)
    return o


def revolver():
    B = Builder()
    revolver_parts(B)
    return B, {'icon': dict(r='-X', u='-Y', spin=-18, tilt=28), 'drop': 0.55}


def revolver_silver():
    B = Builder()
    o = revolver_parts(B, metal='silver', grip='bone', trim='gold')
    for dy in (0.0, 0.03):
        B.box('gun', o(0.006, dy - 0.004, 0.0235 * 1.6), (0.02, 0.012, 0.004), 'gold', ST)
    return B, {'icon': dict(r='-X', u='-Y', spin=-18, tilt=28), 'drop': 0.55}


def bracer(B, x, col, band, stud, gem_col=None, n_bands=4):
    tube(B, 'bracer', [(x, 0.12, 0), (x, -0.02, 0), (x, -0.13, 0)], [0.06, 0.062, 0.052], col, n=8, up=Z)
    for k in range(n_bands):
        y = 0.1 - 0.065 * k
        torus(B, 'bands', (x, y, 0), 0.062 - 0.002 * k, 0.007, band, n=12, axis=Y, ref=X)
    for k in range(3):
        cbox(B, 'studs', (x, 0.07 - 0.07 * k, 0.062), (0.03, 0.02, 0.012), stud, ch=0.004)
    if gem_col:
        ngon(B, 'medal', (x, -0.005, 0.055), 0.03, 0.016, 8, 'gold')
        gem(B, 'gem', (x, -0.005, 0.078), 0.02, gem_col, h=0.8)


def fist(B, x, wrap, wrap_d, skin='skin_k'):
    # closed fist (knuckles toward -Y, thumb on top) wrapped in cloth bands up the forearm
    B.hull('fist', [[x + sx * 0.055, y, z] for sx in (-1, 1) for y in (-0.06, 0.05) for z in (-0.045, 0.05)] +
           [[x + sx * 0.045, -0.085, z] for sx in (-1, 1) for z in (-0.03, 0.035)], by_normal(wrap, wrap), ST)
    for k in range(4):
        tube(B, 'knuckle', [(x - 0.05, -0.08, 0.03 - 0.022 * k), (x + 0.05, -0.08, 0.03 - 0.022 * k)], [0.014, 0.014], wrap_d if k % 2 else wrap, n=5)
    tube(B, 'thumb', [(x - 0.05, -0.02, 0.05), (x - 0.02, -0.07, 0.06), (x + 0.02, -0.08, 0.055)], [0.022, 0.019, 0.016], wrap, n=5)
    tube(B, 'arm', [(x, 0.04, 0.0), (x, 0.24, 0.0)], [0.05, 0.046], wrap, n=8)
    for k in range(5):
        torus(B, 'bands', (x, 0.07 + 0.04 * k, 0.0), 0.05, 0.008, wrap_d, n=10, axis=Y, ref=X)


def wraps():
    B = Builder()
    fist(B, 0.0, 'linen', 'linen_d')
    strand(B, 'tail', [(0.04, 0.22, 0.02), (0.09, 0.25, 0.0), (0.12, 0.3, 0.02)], [0.05, 0.046, 0.0], [0.006, 0.006, 0.0], 'linen', ST, Z)
    cbox(B, 'plate', (0.0, -0.03, 0.055), (0.1, 0.08, 0.016), 'metal', ch=0.004)
    for x in (-0.03, 0.03):
        cbox(B, 'studs', (x, -0.03, 0.066), (0.02, 0.02, 0.01), 'silver', ch=0.003)
    return B, {'icon': dict(r='-Y', u='Z', spin=-40, tilt=-8), 'drop': 0.5}


def bracers_jade():
    B = Builder()
    for x in (-0.075, 0.075):
        bracer(B, x, 'jade', 'gold', 'jade_d', gem_col='glow_green', n_bands=2)
    return B, {'icon': dict(r='X', u='Y', spin=28, tilt=-8), 'drop': 0.5}


# ------------------------------------------------------------------ head
def hat_wizard():
    B = Builder()
    rings, cents = [], []
    for r_out, z in ((0.34, 0.0), (0.34, 0.018)):
        rings.append(np.array(ring_path((0, 0, z), r_out, 20)))
        cents.append(np.array([0, 0, z]))
    B.loft_pts('brim', [rings[0], rings[1], np.array(ring_path((0, 0, 0.018), 0.15, 20)), np.array(ring_path((0, 0, 0.0), 0.15, 20)), rings[0]],
               [cents[0], cents[1], cents[1], cents[0], cents[0]], 'cloth_b', ST, closed=True)
    rings, cents = [], []
    for i in range(9):
        u = i / 8
        z = 0.01 + 0.5 * u
        bend = 0.16 * u ** 2.4
        r = 0.15 * (1 - u) ** 0.9 + 0.006
        c = np.array([bend, 0.0, z - 0.06 * u ** 3])
        rings.append(np.array(ring_path(c, r, 12)))
        cents.append(c)
    B.loft_pts('cone', rings, cents, 'cloth_b', ST, closed=True, cap1='cloth_b')
    ngon(B, 'band', (0, 0, 0.012), 0.152, 0.05, 12, 'gold', top_inset=0.004)
    for (x, z, s) in ((0.0, 0.17, 0.034), (0.06, 0.29, 0.026), (-0.04, 0.24, 0.022), (0.1, 0.38, 0.02)):
        h = B.cast(['cone'], np.array([x, -0.6, z]), Y)
        if h is not None:
            B.decal('stars', ['cone'], h, star(5, s, s * 0.45), 'star', offset=0.003)
    return B, {'icon': dict(rot=(-10, 0, 25)), 'drop': 0.55}


def hat_cowboy():
    B = Builder()
    zc, n = 0.0, 18
    ang = np.radians(np.arange(n) * 360.0 / n)
    rin = [(0.098 * np.sin(a), -0.106 * np.cos(a) + 0.004) for a in ang]
    it, ot, ob, ib = [], [], [], []
    k = 1.4
    for (ix, iy), a in zip(rin, ang):
        s2 = abs(np.sin(a)) ** 1.6
        lift = 0.055 * s2 - 0.012 * (1 - s2)
        ox, oy = 0.225 * np.sin(a), -0.26 * np.cos(a) + 0.008
        it.append((ix * k, iy * k, zc + 0.008 * k))
        ot.append((ox * k, oy * k, (zc + lift + 0.009) * k))
        ob.append((ox * 0.985 * k, oy * 0.985 * k, (zc + lift - 0.008) * k))
        ib.append((ix * 0.98 * k, iy * 0.98 * k, (zc - 0.012) * k))
    B.loft_pts('hat', [np.array(r) for r in (it, ot, ob, ib)], [np.array([0, 0, 0.011]), np.array([0, 0, -0.028]),
                                                              np.array([0, 0, -0.056]), np.array([0, 0, -0.017])], 'hat', ST, closed=True)
    cang = np.radians(np.arange(12) * 30.0)
    cr, cc = [], []
    for z, rx_, ry_, pinch in ((-0.005, 0.108, 0.118, 0.0), (0.06, 0.104, 0.114, 0.4), (0.115, 0.092, 0.104, 1.0)):
        pts = []
        for a in cang:
            fr = max(0.0, np.cos(a))
            r = 1.0 - pinch * 0.18 * np.exp(-((abs(np.degrees(a) % 360 - 180) - 145) / 22) ** 2)
            pts.append((rx_ * np.sin(a) * r * k, (-ry_ * np.cos(a) * (1 - 0.06 * pinch * fr) + 0.006) * k, (z + 0.006 * pinch * (1 - fr)) * k))
        cr.append(np.array(pts))
        cc.append(np.array([0, 0.006 * k, z * k]))
    B.loft_pts('hat', cr, cc, 'hat', ST, closed=True, cap1='hat', cap1_pt=np.array([0, 0.012 * k, 0.095 * k]))
    band = [np.array([(0.113 * np.sin(a) * k, (-0.123 * np.cos(a) + 0.006) * k, z * k) for a in cang]) for z in (-0.002, 0.03)]
    B.loft_pts('band', band, [np.array([0, 0, -0.002 * k]), np.array([0, 0, 0.03 * k])], 'hat_band', ST, closed=True)
    h = B.cast(['band'], np.array([0, -0.6, 0.02 * k]), Y)
    if h is not None:
        B.decal('badge', ['band'], h, star(5, 0.034, 0.015), 'gold', offset=0.004, thick=0.004)
    return B, {'icon': dict(rot=(-12, 0, 20)), 'drop': 0.55}


def hat_straw():
    B = Builder()
    rings, cents = [], []
    for z, r in ((0.0, 0.40), (0.012, 0.40), (0.07, 0.25), (0.13, 0.1), (0.16, 0.012)):
        rings.append(np.array(ring_path((0, 0, z), r, 16)))
        cents.append(np.array([0, 0, z]))
    B.loft_pts('hat', rings, cents, lambda i, j: 'straw_d' if j % 2 else 'straw', ST, closed=True, cap0='straw_d', cap1='straw')
    torus(B, 'band', (0, 0, 0.074), 0.245, 0.012, 'cloth_r', n=16)
    tube(B, 'cord', [(-0.2, 0, 0.02), (-0.14, -0.06, -0.12), (0.0, -0.1, -0.2), (0.14, -0.06, -0.12), (0.2, 0, 0.02)], [0.007] * 5, 'rope', n=4)
    return B, {'icon': dict(rot=(-20, 0, 20)), 'drop': 0.6}


def helm_skull():
    B = Builder()
    P = icosphere(2) * np.array([0.15, 0.17, 0.16])
    P = P[P[:, 2] > -0.04]
    B.hull('dome', P + [0, 0.02, 0.02], by_normal('metal_l', 'metal'), ST)
    torus(B, 'rim', (0, 0.02, -0.01), 0.158, 0.014, 'rust', n=16)
    skull(B, 'face', (0, -0.115, 0.02), 1.55, eyes='glow_green')
    for sx in (-1, 1):
        tube(B, 'horn', [(sx * 0.12, 0.0, 0.1), (sx * 0.2, -0.02, 0.18), (sx * 0.22, 0.04, 0.3), (sx * 0.18, 0.1, 0.36)],
             [0.035, 0.028, 0.018, 0.004], 'bone', n=6)
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.55}


# ------------------------------------------------------------------ neck
def beads():
    B = Builder()
    n = 20
    for i in range(n):
        a = 2 * math.pi * i / n
        p = (0.15 * math.cos(a), 0.19 * math.sin(a) - 0.04 * (1 - math.cos(a - math.pi / 2)) * 0, 0.0)
        gomo(B, 'beads', p, (0.022, 0.022, 0.022), 'bead', ST, jitter=0.05, seed=i)
    gomo(B, 'guru', (0.0, -0.215, 0.0), (0.03, 0.03, 0.03), 'gold', ST, jitter=0.03, seed=70)
    strand(B, 'tassel', [(0, -0.24, 0.0), (0, -0.3, -0.02), (0, -0.37, -0.03)], [0.035, 0.045, 0.0], [0.02, 0.025, 0.0], 'tassel', ST, Z)
    return B, {'icon': dict(rot=(-55, 0, 0)), 'drop': 0.45}


def amulet_ghost():
    B = Builder()
    B.tube_path('chain', [np.array([0.13 * math.sin(t), 0, 0.12 + 0.17 * math.cos(t)]) for t in np.linspace(-2.3, 2.3, 12)], 0.007, 4, 'silver', ST,
                closed=False, up=Y)
    ngon(B, 'frame', (0, 0.012, -0.12), 0.12, 0.024, 8, 'silver_d', R=rx(math.pi / 2))
    skull(B, 'skull', (0, -0.02, -0.1), 1.1, eyes='glow_green')
    gem(B, 'gem', (0, -0.03, -0.25), 0.042, 'glow_green', h=1.3, n=6)
    return B, {'icon': dict(rot=(0, 0, 18)), 'drop': 0.45}


# ------------------------------------------------------------------ back
def cape(B, col, col_d, tattered=False, hood=False, clasp='gold'):
    rows = 9
    rings, cents = [], []
    for i in range(rows):
        u = i / (rows - 1)                   # 0 = collar, 1 = hem
        z = 0.9 * (1 - u)
        half = 0.12 + 0.3 * u ** 0.8
        bulge = 0.06 + 0.1 * u
        n = 11
        outer, inner = [], []
        for k in range(n):
            s = -1 + 2 * k / (n - 1)
            x = s * half
            y = bulge * (1 - s * s) + (0.03 * math.sin(3.2 * s * math.pi + 1.3) * u)
            dz = 0.0
            if tattered and i == rows - 1:
                dz = 0.07 * (k % 2) + 0.03 * (k % 3)
            outer.append([x, y + 0.012, z + dz])
            inner.append([x * 0.985, y - 0.008, z + dz])
        ring = np.array(outer + inner[::-1])
        rings.append(ring)
        cents.append(ring.mean(0))
    B.loft_pts('cape', rings, cents, lambda i, j: col_d if (j >= 11 or i == rows - 2) else col, ST, closed=True)
    for sx in (-1, 1):
        ngon(B, 'clasp', (sx * 0.11, -0.004, 0.86), 0.03, 0.02, 8, clasp, R=rx(math.pi / 2))
    tube(B, 'cord', [(-0.11, -0.012, 0.87), (0, -0.02, 0.84), (0.11, -0.012, 0.87)], [0.008] * 3, clasp, n=4)
    if hood:
        P = icosphere(1) * np.array([0.13, 0.12, 0.13])
        B.hull('hood', P[P[:, 1] > -0.02] + [0, 0.1, 0.96], by_normal(col, col_d), ST)


def cape_wine():
    B = Builder()
    cape(B, 'cloth_r', 'cloth_rd')
    return B, {'icon': dict(rot=(0, 0, 200)), 'drop': 0.6}


def shroud():
    B = Builder()
    cape(B, 'cloth_g', 'cloth_gd', tattered=True, hood=True, clasp='silver_d')
    return B, {'icon': dict(rot=(0, 0, 200)), 'drop': 0.6}


# ------------------------------------------------------------------ chest / legs
def garment_section(scale=1.0):
    T = [(0.0, 0.25, 0.15, 0.15, 0, 0, 2.4), (0.18, 0.21, 0.13, 0.13, 0, 0, 2.5), (0.36, 0.17, 0.11, 0.11, 0, 0, 2.6),
         (0.52, 0.19, 0.12, 0.11, 0, 0, 2.6), (0.66, 0.21, 0.12, 0.11, 0, 0, 2.6), (0.74, 0.17, 0.09, 0.09, 0, 0, 2.4),
         (0.78, 0.08, 0.06, 0.06, 0, 0, 2.2)]
    T = [(s * scale, w * scale, a * scale, b * scale, cu, cv, p) for s, w, a, b, cu, cv, p in T]
    return Section((0, 0, 0), Z, X, -Y, T), T


def sleeves(B, col, col_d, z=0.7, length=0.42, flare=1.0, drop=0.32):
    for sx in (-1, 1):
        a = np.array([sx * 0.17, 0, z])
        b = a + np.array([sx * length * 0.75, 0, -drop])
        tube_along(B, 'sleeve', [a, (a + b) / 2, b], [0.11, 0.1, 0.12 * flare], [0.1, 0.09, 0.11 * flare], col, ST, Y, n=8, p=2.2)
        tube_along(B, 'cuff', [b, b + norm(b - a) * 0.03], [0.125 * flare] * 2, [0.115 * flare] * 2, col_d, ST, Y, n=8, p=2.2)


def robe_arcane():
    B = Builder()
    sec, T = garment_section()
    B.loft('robe', sec, [k[0] for k in T], K.TORSO_ANG if hasattr(K, 'TORSO_ANG') else list(range(0, 360, 30)),
           lambda i, j: 'cloth_pd' if i == 0 else 'cloth_p', ST, cap0='cloth_pd', cap1='cloth_pd')
    sleeves(B, 'cloth_p', 'gold', flare=1.3)
    B.loft('belt', sec, [0.4, 0.46], list(range(0, 360, 30)), 'gold_d', ST, ts=0.014)
    for z0, z1 in ((0.02, 0.38), (0.48, 0.7)):
        prev = None
        for z in np.linspace(z0, z1, 5):
            h = B.cast(['robe'], np.array([0, -0.6, z]), Y)
            if h is None:
                continue
            P = h[0] + h[1] * 0.004
            if prev is not None:
                B.hull('trim', [q + d for q in (prev, P) for d in (np.array([-0.022, 0, 0]), np.array([0.022, 0, 0]), np.array([0, 0.006, 0]))], 'gold', ST)
            prev = P
    gem(B, 'gem', (0, -0.135, 0.43), 0.026, 'glow_purple', h=0.8)
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.6}


def tunic_monk():
    B = Builder()
    sec, T = garment_section(0.95)
    B.loft('robe', sec, [k[0] for k in T], list(range(0, 360, 30)), lambda i, j: 'cloth_od' if i == 0 else 'cloth_o', ST,
           cap0='cloth_od', cap1='cloth_od')
    sleeves(B, 'cloth_o', 'cloth_od', length=0.3, drop=0.2)
    rings, cents = [], []
    for i in range(24):
        phi = i * 15.0
        c = math.cos(math.radians(phi - 90))
        zm = 0.42 + 0.28 * c
        pts = [sec.ring(min(zz, 0.735), [phi], tt)[0][0] for zz, tt in ((zm + 0.05, 0.03), (zm - 0.05, 0.03), (zm - 0.05, 0.012), (zm + 0.05, 0.012))]
        rings.append(np.array(pts))
        cents.append(np.mean(pts, 0))
    rings.append(rings[0])
    cents.append(cents[0])
    B.loft_pts('kasaya', rings, cents, 'kasaya', ST, closed=True)
    B.loft('belt', sec, [0.2, 0.26], list(range(0, 360, 30)), 'black', ST, ts=0.02)
    return B, {'icon': dict(r='X', u='Z', spin=-22, tilt=0), 'drop': 0.6}


def vest():
    B = Builder()
    sec, T = garment_section(0.95)
    from toolkit import shell
    zs = [0.18, 0.3, 0.42, 0.54, 0.64, 0.71, 0.75]
    opens = [22, 22, 24, 30, 38, 50, 64]
    shell(B, 'vest', sec, zs, [0.0] * 7, opens, 'leather', ST, edge='leather_d', hem='leather_d')
    shell(B, 'vest_in', sec, zs, [-0.012] * 7, opens, 'leather_d', ST)
    B.loft('shirt', sec, zs, list(range(0, 360, 30)), 'shirt', ST, ts=-0.03, cap0='shirt', cap1='shirt')
    for z in (0.3, 0.42, 0.54):
        h = B.cast_radial(['vest'], z, 30)
        if h is not None:
            B.decal('vest', ['vest'], h, rrect(0.026, 0.026), 'gold', offset=0.002, thick=0.005)
    for sx in (1, -1):
        h = B.cast_radial(['vest'], 0.36, sx * 45)
        if h is not None:
            B.decal('vest', ['vest'], h, rrect(0.08, 0.06, 0.3), 'leather_d', offset=0.002, thick=0.003)
    return B, {'icon': dict(r='X', u='Z', spin=-18, tilt=0), 'drop': 0.6}


def chest_ribs():
    B = Builder()
    P = icosphere(2) * np.array([0.22, 0.13, 0.27])
    B.hull('plate', P[P[:, 1] < 0.03] + [0, 0.03, 0.26], by_normal('metal_l', 'metal'), ST)
    tube(B, 'spine', [(0, -0.115, 0.05), (0, -0.125, 0.4)], [0.022, 0.02], 'bone', n=6)
    for i in range(4):
        z = 0.36 - 0.075 * i
        w = 0.15 - 0.012 * i
        for sx in (-1, 1):
            pts = []
            for t in np.linspace(0, 1, 5):
                a = t * 1.25
                h = B.cast(['plate'], np.array([sx * w * math.sin(a), -0.6, z - 0.04 * t]), Y)
                if h is not None:
                    pts.append(h[0] + h[1] * 0.014)
            if len(pts) >= 2:
                tube(B, 'ribs', pts, [0.014] * len(pts), 'bone', n=5)
    skull(B, 'emblem', (0, -0.13, 0.47), 0.85, eyes='glow_red')
    for sx in (-1, 1):
        tube(B, 'strap', [(sx * 0.15, -0.02, 0.46), (sx * 0.12, 0.06, 0.52), (sx * 0.1, 0.12, 0.46)], [0.014] * 3, 'leather', n=4)
        cbox(B, 'pauldron', (sx * 0.24, 0.03, 0.43), (0.12, 0.14, 0.05), 'rust', ch=0.015, R=ry(sx * 0.5))
    return B, {'icon': dict(rot=(0, 0, 18)), 'drop': 0.6}


def legs(B, col, col_d, waist='rope', flare=1.0, chaps=False):
    for sx in (-1, 1):
        pts = [np.array([sx * 0.08, 0, 0.62]), np.array([sx * 0.1, 0, 0.36]), np.array([sx * 0.11, 0, 0.06])]
        tube_along(B, 'leg', pts, [0.17, 0.15 * flare, 0.15 * flare], [0.16, 0.14 * flare, 0.14 * flare], col, ST, X, n=8, p=2.4)
        tube_along(B, 'cuff', [pts[2], pts[2] + np.array([0, 0, -0.035])], [0.16 * flare] * 2, [0.15 * flare] * 2, col_d, ST, X, n=8, p=2.4)
        if chaps:
            for z in np.linspace(0.12, 0.56, 8):
                strand(B, 'fringe', [np.array([sx * (0.17 + 0.01 * math.sin(z * 20)), 0.0, z]), np.array([sx * 0.215, 0.0, z - 0.03]),
                                     np.array([sx * 0.235, 0.0, z - 0.05])], [0.03, 0.022, 0.0], [0.006, 0.006, 0.0], col_d, ST, Y)
            ngon(B, 'concho', (sx * 0.12, -0.075, 0.52), 0.026, 0.01, 8, 'silver', R=rx(math.pi / 2))
    tube_along(B, 'hips', [np.array([0, 0, 0.6]), np.array([0, 0, 0.7])], [0.36, 0.36], [0.22, 0.22], col, ST, X, n=10, p=2.4)
    tube_along(B, 'waist', [np.array([0, 0, 0.69]), np.array([0, 0, 0.74])], [0.375, 0.375], [0.235, 0.235], waist, ST, X, n=10, p=2.4)


def pants_linen():
    B = Builder()
    legs(B, 'linen', 'linen_d')
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.6}


def chaps():
    B = Builder()
    legs(B, 'denim', 'leather_d', waist='leather', chaps=True)
    B.box('buckle', (0, -0.12, 0.715), (0.06, 0.012, 0.045), 'silver', ST)
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.6}


def boot(B, x, col, col_d, sole, height=0.26, spur=False, heel=0.0, cuff=True, k=1.0):
    tube_along(B, 'shaft', [np.array([x, 0.02, 0.06]), np.array([x, 0.02, height])], [0.11 * k, 0.12 * k], [0.12 * k, 0.13 * k], col, ST, X, n=8, p=2.4)
    if cuff:
        tube_along(B, 'cuff', [np.array([x, 0.02, height - 0.02]), np.array([x, 0.02, height + 0.035])], [0.135 * k] * 2, [0.145 * k] * 2,
                   col_d, ST, X, n=8, p=2.4)
    foot = [[x + sx * 0.055 * k, y, z] for sx in (-1, 1) for y, z in ((0.07, 0.03), (0.07, 0.12), (-0.08, 0.03), (-0.06, 0.1))]
    foot += [[x, -0.17, 0.03], [x, -0.15, 0.075], [x + 0.035, -0.15, 0.03], [x - 0.035, -0.15, 0.03]]
    B.hull('foot', foot, col, ST)
    B.hull('sole', [[x + sx * 0.06 * k, y, z] for sx in (-1, 1) for y in (0.08, -0.1) for z in (0.0, 0.03)] +
           [[x, -0.18, 0.0], [x, -0.18, 0.03]], sole, ST)
    if heel:
        cbox(B, 'heel', (x, 0.055, -heel / 2), (0.08, 0.06, heel), sole, ch=0.006)
    if spur:
        torus(B, 'spur', (x, 0.07, 0.07), 0.05, 0.008, 'silver', n=10, axis=Z)
        tube(B, 'spur', [(x, 0.12, 0.07), (x, 0.16, 0.07)], [0.006, 0.006], 'silver', n=4)
        ngon(B, 'rowel', (x - 0.004, 0.17, 0.07), 0.028, 0.008, 8, 'silver', R=ry(math.pi / 2))


def boots_walker():
    B = Builder()
    for x in (-0.09, 0.09):
        boot(B, x, 'leather', 'leather_l', 'wood_d')
        B.box('buckle', (x, -0.045, 0.2), (0.07, 0.01, 0.025), 'gold', ST)
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.5}


def boots_spur():
    B = Builder()
    for x in (-0.09, 0.09):
        boot(B, x, 'leather_d', 'leather', 'black', height=0.3, spur=True, heel=0.035)
    return B, {'icon': dict(rot=(0, 0, 35)), 'drop': 0.5}


def shoes_cloth():
    B = Builder()
    for x in (-0.09, 0.09):
        boot(B, x, 'black', 'black', 'sole', height=0.08, cuff=False)
        tube(B, 'strap', [(x - 0.06, -0.02, 0.1), (x, -0.06, 0.12), (x + 0.06, -0.02, 0.1)], [0.008] * 3, 'linen', n=4)
    return B, {'icon': dict(rot=(-10, 0, 25)), 'drop': 0.45}


# ------------------------------------------------------------------ off hand
def grimoire():
    B = Builder()
    cbox(B, 'cover', (0, 0, 0), (0.34, 0.26, 0.1), 'cloth_r', ch=0.012)
    cbox(B, 'pages', (0.012, 0, 0), (0.33, 0.245, 0.074), 'paper', ch=0.004)
    cbox(B, 'spine', (-0.17, 0, 0), (0.03, 0.27, 0.11), 'cloth_rd', ch=0.01)
    for sx in (-1, 1):
        for sy in (-1, 1):
            B.hull('corner', [[sx * 0.17, sy * 0.13, z] for z in (-0.055, 0.055)] + [[sx * 0.12, sy * 0.13, z] for z in (-0.055, 0.055)] +
                   [[sx * 0.17, sy * 0.08, z] for z in (-0.055, 0.055)], 'gold', ST)
    cbox(B, 'clasp', (0.175, 0, 0.0), (0.02, 0.05, 0.07), 'gold', ch=0.004)
    h = B.cast(['cover'], np.array([0.0, 0.0, 0.6]), -Z)
    if h is not None:
        B.decal('rune', ['cover'], h, poly_circle(0.07, 12), 'gold_d', offset=0.002, thick=0.002)
        B.decal('rune', ['cover'], h, star(6, 0.055, 0.025), 'glow_red', offset=0.005)
    return B, {'icon': dict(r='X', u='Y', spin=-22, tilt=-6), 'drop': 0.5}


def lantern():
    B = Builder()
    ngon(B, 'base', (0, 0, 0), 0.1, 0.04, 6, 'metal')
    for k in range(6):
        a = 2 * math.pi * k / 6
        tube(B, 'bars', [(0.088 * math.cos(a), 0.088 * math.sin(a), 0.04), (0.08 * math.cos(a), 0.08 * math.sin(a), 0.24)], [0.008, 0.008], 'metal', n=4)
    ngon(B, 'glass', (0, 0, 0.04), 0.078, 0.2, 6, 'glow_lantern', rot=math.pi / 6)
    ngon(B, 'cap', (0, 0, 0.24), 0.105, 0.03, 6, 'metal_l')
    B.hull('roof', [[0.1 * math.cos(2 * math.pi * k / 6), 0.1 * math.sin(2 * math.pi * k / 6), 0.27] for k in range(6)] + [[0, 0, 0.36]], 'metal', ST)
    torus(B, 'handle', (0, 0, 0.42), 0.055, 0.009, 'metal', n=12, axis=Y)
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.45}


def shield_tomb():
    B = Builder()
    prof = [(math.cos(a) * 0.26, 0.33 + math.sin(a) * 0.26) for a in np.linspace(0, math.pi, 9)] + [(-0.26, -0.3), (0.26, -0.3)]
    pts = [[x, y, z] for x, z in prof for y in (-0.045, 0.045)]
    B.hull('slab', pts, by_normal('stone_l', 'stone'), ST)
    rim = [[x * 1.06, y, z * 1.0 + (0.012 if z > 0.3 else 0)] for x, z in prof for y in (-0.02, 0.02)]
    B.hull('rim', [[p[0], p[1] + 0.01, p[2]] for p in rim], 'metal', ST)
    B.hull('slab2', [[x, y, z] for x, z in prof for y in (-0.05, 0.03)], by_normal('stone_l', 'stone'), ST)
    h = B.cast(['slab2'], np.array([0, -0.6, 0.15]), Y)
    if h is not None:
        cr = [(-0.03, 0.26), (0.03, 0.26), (0.03, 0.08), (0.13, 0.08), (0.13, 0.02), (0.03, 0.02), (0.03, -0.26), (-0.03, -0.26),
              (-0.03, 0.02), (-0.13, 0.02), (-0.13, 0.08), (-0.03, 0.08)]
        B.decal('cross', ['slab2'], h, cr, 'stone_d', offset=0.003, thick=0.012, fan=False)
    for (x, z) in ((-0.17, -0.22), (0.18, 0.42), (0.2, -0.18)):
        h = B.cast(['slab2'], np.array([x, -0.6, z]), Y)
        if h is not None:
            B.decal('moss', ['slab2'], h, K.blob(0.05, 7, int(x * 100) % 31), 'moss', offset=0.003)
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.6}


# ------------------------------------------------------------------ rings
def ring(band, gem_col=None, skull_face=False):
    B = Builder()
    torus(B, 'band', (0, 0, 0), 0.06, 0.014, band, n=20, axis=Y, ref=X, sides=6)
    if gem_col:
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2
            tube(B, 'prong', [(0.012 * math.cos(a), 0.012 * math.sin(a), 0.06), (0.026 * math.cos(a), 0.026 * math.sin(a), 0.095)], [0.006, 0.005], band, n=4)
        ngon(B, 'seat', (0, 0, 0.058), 0.026, 0.02, 8, band)
        gem(B, 'gem', (0, 0, 0.096), 0.03, gem_col, h=1.1, n=8)
    if skull_face:
        skull(B, 'skull', (0, -0.005, 0.085), 0.45, R=rx(-1.2), eyes='dark')
    return B


def ring_ruby():
    return ring('gold', 'glow_red'), {'icon': dict(rot=(-20, 0, 25)), 'drop': 0.3}


def ring_ghost():
    return ring('silver', 'glow_green'), {'icon': dict(rot=(-20, 0, 25)), 'drop': 0.3}


def ring_bone():
    return ring('bone', None, skull_face=True), {'icon': dict(rot=(-20, 0, 25)), 'drop': 0.3}


# ------------------------------------------------------------------ consumables / materials
def flask(B, liquid, shape='round', h=0.0):
    if shape == 'round':
        P = icosphere(2) * 0.1
        B.hull('glass', P + [0, 0, 0.1], liquid, ST)
        neck_z = 0.19
    else:
        ngon(B, 'glass', (0, 0, 0), 0.07, 0.2, 8, liquid, top_inset=0.02)
        neck_z = 0.2
    hh = B.cast(['glass'], np.array([-0.03, -0.6, neck_z * 0.62]), Y)
    if hh is not None:
        B.decal('shine', ['glass'], hh, [(-0.012, -0.04), (0.0, -0.045), (0.006, 0.03), (-0.004, 0.04)], 'brilho', offset=0.002)
    tube(B, 'neck', [(0, 0, neck_z - 0.01), (0, 0, neck_z + 0.07)], [0.032, 0.028], 'glass', n=8)
    tube(B, 'lip', [(0, 0, neck_z + 0.065), (0, 0, neck_z + 0.08)], [0.036, 0.036], 'glass', n=8)
    tube(B, 'cork', [(0, 0, neck_z + 0.06), (0, 0, neck_z + 0.12)], [0.026, 0.03], 'cork', n=6)
    torus(B, 'string', (0, 0, neck_z + 0.02), 0.032, 0.006, 'rope', n=10)
    strand(B, 'tag', [(0.03, -0.01, neck_z + 0.01), (0.06, -0.03, neck_z - 0.04), (0.07, -0.03, neck_z - 0.08)], [0.05, 0.05, 0.0],
           [0.004, 0.004, 0.0], 'paper', ST, -Y)


def potion_red():
    B = Builder()
    flask(B, 'vidro_r')
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.4}


def potion_blue():
    B = Builder()
    flask(B, 'vidro_b', shape='tall')
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.4}


def elixir_gold():
    B = Builder()
    P = icosphere(2) * np.array([0.09, 0.09, 0.12])
    B.hull('glass', P + [0, 0, 0.12], 'vidro_o', ST)
    hh = B.cast(['glass'], np.array([-0.03, -0.6, 0.13]), Y)
    if hh is not None:
        B.decal('shine', ['glass'], hh, [(-0.012, -0.045), (0.0, -0.05), (0.006, 0.035), (-0.004, 0.045)], 'brilho', offset=0.002)
    for z in (0.06, 0.18):
        torus(B, 'gold', (0, 0, z), 0.088, 0.009, 'gold', n=14)
    tube(B, 'neck', [(0, 0, 0.22), (0, 0, 0.3)], [0.03, 0.026], 'glass', n=8)
    B.hull('stopper', icosphere(1) * np.array([0.04, 0.04, 0.05]) + [0, 0, 0.34], 'gold', ST)
    gem(B, 'gem', (0, 0, 0.4), 0.02, 'glow_red', h=1.2)
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.4}


def bone_item():
    B = Builder()
    bone_long(B, 'bone', (-0.18, 0, 0), (0.18, 0, 0.02), 0.03)
    bone_long(B, 'bone', (-0.12, -0.12, 0.05), (0.14, 0.1, 0.06), 0.024)
    return B, {'icon': dict(rot=(-30, 0, 25)), 'drop': 0.4}


def ecto():
    B = Builder()
    ngon(B, 'glass', (0, 0, 0), 0.09, 0.16, 10, by_normal('ecto', 'ecto_d'), top_inset=0.01)
    ngon(B, 'lid', (0, 0, 0.16), 0.098, 0.035, 10, 'metal')
    for k in range(3):
        gomo(B, 'drip', (0.07 * math.cos(k * 2.1), 0.07 * math.sin(k * 2.1), 0.2 + 0.01 * k), (0.022, 0.022, 0.03), 'glow_green', ST, seed=k)
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.4}


def candle_item():
    B = Builder()
    ngon(B, 'dish', (0, 0, 0), 0.11, 0.025, 10, 'metal', top_inset=0.01)
    torus(B, 'dish', (0.12, 0, 0.02), 0.025, 0.007, 'metal', n=8, axis=X, ref=Y)
    candle(B, 'candle', (0, 0, 0.02), 0.2, r=0.045, seed=3)
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.4}


def coins():
    B = Builder()
    g = np.random.default_rng(5)
    for i in range(7):
        ngon(B, 'coins', (g.uniform(-0.006, 0.006), g.uniform(-0.006, 0.006), i * 0.018), 0.06, 0.016, 12, 'gold')
    for (x, y, a) in ((0.11, -0.02, 0.4), (0.06, 0.1, -0.7)):
        ngon(B, 'coins', (x, y, 0.0), 0.06, 0.016, 12, 'gold_l' if a > 0 else 'gold', R=rx(a))
    h = B.cast(['coins'], np.array([0, 0, 0.6]), -Z)
    if h is not None:
        B.decal('mark', ['coins'], h, star(6, 0.03, 0.014), 'gold_d', offset=0.002)
    return B, {'icon': dict(rot=(-15, 0, 20)), 'drop': 0.4}


# ------------------------------------------------------------------ pets, mounts
def pet_crow():
    B, _ = K.crow()
    return B, {'icon': dict(rot=(0, 0, 35)), 'drop': 0.45}


def pet_skull():
    B = Builder()
    skull(B, 'skull', (0, 0, 0), 1.9, eyes='glow_candle')
    for k in range(7):
        a = 2 * math.pi * k / 7
        r = 0.08 + 0.02 * (k % 2)
        strand(B, 'flame', [(r * math.cos(a), r * math.sin(a) + 0.03, 0.1), (r * 1.1 * math.cos(a), r * 1.1 * math.sin(a) + 0.03, 0.2),
                            (r * 0.4 * math.cos(a), r * 0.4 * math.sin(a) + 0.03, 0.3 + 0.05 * (k % 3))],
               [0.08, 0.06, 0.0], [0.04, 0.03, 0.0], 'glow_candle' if k % 2 else 'glow_gold', ST, np.array([math.cos(a), math.sin(a), 0]))
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.45}


def pet_ghost():
    B = Builder()
    rings, cents = [], []
    for i, (z, r) in enumerate(((0.0, 0.11), (0.08, 0.15), (0.2, 0.16), (0.3, 0.14), (0.38, 0.09), (0.42, 0.02))):
        pts = []
        for k in range(12):
            a = 2 * math.pi * k / 12
            zz = z - (0.045 * (k % 2) if i == 0 else 0.0)
            pts.append([r * math.cos(a), r * math.sin(a), zz])
        rings.append(np.array(pts))
        cents.append(np.array([0, 0, z]))
    B.loft_pts('ghost', rings, cents, 'ghost', ST, closed=True, cap1='ghost', cap0='ghost')
    for sx in (-1, 1):
        gomo(B, 'arm', (sx * 0.15, -0.02, 0.18), (0.05, 0.035, 0.03), 'ghost', ST, seed=3 + sx)
        h = B.cast(['ghost'], np.array([sx * 0.05, -0.6, 0.27]), Y)
        if h is not None:
            B.decal('face', ['ghost'], h, poly_circle(0.022, 8, 0, 0.8, 1.2), 'black', offset=0.002)
    h = B.cast(['ghost'], np.array([0, -0.6, 0.19]), Y)
    if h is not None:
        B.decal('face', ['ghost'], h, poly_circle(0.02, 8, 0, 1.0, 1.4), 'black', offset=0.002)
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.45}


def mount_coffin():
    B, _ = K.coffin(False)
    for (x, y) in ((-0.15, -0.6), (0.15, -0.6), (-0.2, 0.4), (0.2, 0.4)):
        for k in range(3):
            a = 2 * math.pi * k / 3
            strand(B, 'flame', [(x + 0.03 * math.cos(a), y + 0.03 * math.sin(a), 0.0), (x + 0.05 * math.cos(a), y + 0.05 * math.sin(a), -0.1),
                                (x, y, -0.2 - 0.04 * k)], [0.07, 0.05, 0.0], [0.04, 0.03, 0.0], 'glow_green', ST, np.array([math.cos(a), math.sin(a), 0]))
    return B, {'icon': dict(rot=(0, 0, 35)), 'drop': 1.0}


def mount_slab():
    B = Builder()
    cbox(B, 'slab', (0, 0, 0.06), (0.62, 1.2, 0.12), by_normal('stone', 'stone_k'), ch=0.03)
    h = B.cast(['slab'], np.array([0, 0, 0.8]), -Z)
    if h is not None:
        for k, (x, y) in enumerate(((0, -0.35), (0, 0.0), (0, 0.35))):
            B.decal('runes', ['slab'], (h[0] + np.array([x, y, 0]), h[1], h[2]), star(4 + k, 0.13, 0.055, rot=k * 20), 'glow_purple', offset=0.003)
        B.decal('moss', ['slab'], (h[0] + np.array([0.18, 0.45, 0]), h[1], h[2]), K.blob(0.07, 7, 3), 'moss', offset=0.002)
    g = np.random.default_rng(11)
    for k in range(5):
        a = 2 * math.pi * k / 5
        gomo(B, 'rocks', (0.42 * math.cos(a), 0.66 * math.sin(a), -0.12 - 0.08 * g.random()), (0.06, 0.06, 0.05), 'stone_d', ST, seed=k)
    for (x, y) in ((-0.2, -0.45), (0.2, -0.45), (-0.2, 0.45), (0.2, 0.45)):
        strand(B, 'glow', [(x, y, 0.0), (x * 1.1, y * 1.02, -0.12), (x, y, -0.24)], [0.08, 0.06, 0.0], [0.05, 0.04, 0.0], 'glow_purple', ST, X)
    return B, {'icon': dict(rot=(0, 0, 35)), 'drop': 1.0}


# ------------------------------------------------------------------ tab icons
def backpack():
    B = Builder()
    cbox(B, 'bag', (0, 0, 0.2), (0.34, 0.2, 0.4), by_normal('leather_l', 'leather'), ch=0.06, taper=0.9)
    cbox(B, 'flap', (0, -0.03, 0.34), (0.35, 0.19, 0.14), by_normal('leather_d', 'leather_d'), ch=0.05)
    cbox(B, 'pocket', (0, -0.115, 0.15), (0.24, 0.05, 0.16), 'leather_d', ch=0.03)
    B.box('buckle', (0, -0.13, 0.31), (0.05, 0.012, 0.04), 'gold', ST)
    B.box('buckle', (0, -0.15, 0.18), (0.04, 0.012, 0.035), 'gold', ST)
    tube_along(B, 'roll', [np.array([-0.2, 0.0, 0.47]), np.array([0.2, 0.0, 0.47])], [0.12, 0.12], [0.12, 0.12], 'cloth_r', ST, Z, n=10, p=2.0)
    for x in (-0.12, 0.12):
        torus(B, 'strap', (x, 0.0, 0.47), 0.066, 0.01, 'leather_d', n=12, axis=X, ref=Y)
    for x in (-0.11, 0.11):
        tube(B, 'shoulder', [(x, 0.1, 0.38), (x, 0.16, 0.25), (x, 0.11, 0.06)], [0.016] * 3, 'leather_d', n=4)
    return B, {'icon': dict(rot=(0, 0, 25))}


def horseshoe():
    B = Builder()
    ts = np.linspace(-0.5, math.pi + 0.5, 15)
    for a, b in zip(ts[:-1], ts[1:]):
        pts = []
        for t in (a, b):
            for r in (0.1, 0.16):
                for y in (-0.02, 0.02):
                    pts.append([r * math.cos(t), y, -r * math.sin(t) * 1.1])
        B.hull('shoe', pts, by_normal('metal_l', 'metal_l', thr=2), ST)
    for t in np.linspace(0.15, math.pi - 0.15, 6):
        cbox(B, 'nails', (0.13 * math.cos(t), -0.024, -0.13 * math.sin(t) * 1.1), (0.018, 0.012, 0.018), 'gold', ch=0.003)
    return B, {'icon': dict(r='X', u='Z', spin=-20, tilt=0)}


def scroll():
    B = Builder()
    for z, r in ((0.46, 0.05), (0.0, 0.04)):
        tube_along(B, 'roll', [np.array([-0.2, 0, z]), np.array([0.2, 0, z])], [2 * r, 2 * r], [2 * r, 2 * r], 'paper_d' if z else 'paper', ST, Y, n=10, p=2.0)
        for sx in (-1, 1):
            tube(B, 'knob', [(sx * 0.2, 0, z), (sx * 0.24, 0, z)], [r * 0.6, r * 0.6], 'wood_d', n=6)
    B.hull('sheet', [[x, y, z] for x in (-0.19, 0.19) for y in (-0.008, 0.008) for z in (0.02, 0.44)], 'paper', ST)
    h = B.cast(['sheet'], np.array([0.0, -0.6, 0.24]), Y)
    if h is not None:
        for k, w in enumerate((0.28, 0.24, 0.26, 0.16)):
            B.decal('ink', ['sheet'], (h[0] + np.array([-(0.28 - w) / 2, 0, 0.13 - 0.05 * k]), h[1], h[2]), rrect(w, 0.014, 0.5), 'ink', offset=0.002)
        B.decal('ink', ['sheet'], (h[0] + np.array([0.0, 0, 0.16]), h[1], h[2]), K.blob(0.035, 8, 2, 0.1), 'blood', offset=0.002)
    ngon(B, 'seal', (0.1, -0.012, 0.08), 0.05, 0.02, 10, 'seal', R=rx(math.pi / 2))
    h = B.cast(['seal'], np.array([0.1, -0.6, 0.08]), Y)
    if h is not None:
        B.decal('seal', ['seal'], h, star(5, 0.028, 0.012), 'blood', offset=0.002)
    strand(B, 'ribbon', [(0.1, -0.03, 0.05), (0.12, -0.03, -0.04), (0.14, -0.02, -0.1)], [0.035, 0.03, 0.0], [0.004, 0.004, 0.0], 'seal', ST, Y)
    return B, {'icon': dict(rot=(0, 0, 18))}


# ------------------------------------------------------------------ bolsa de saque (cai no chão no lugar do item)
def _anel_saco(z, r, n=10, sy=0.92, seed=0, amp=0.0):
    g = np.random.default_rng(seed)
    return np.array([[r * math.cos(2 * math.pi * k / n) * (1 + amp * g.uniform(-1, 1)),
                      r * math.sin(2 * math.pi * k / n) * sy * (1 + amp * g.uniform(-1, 1)), z] for k in range(n)])


def bag_loot():
    """Saco de couro amarrado com cordão de ouro, uma moeda estampada na frente e moedas caídas no pé."""
    B = Builder()
    perfil = [(0.0, 0.13), (0.03, 0.2), (0.1, 0.235), (0.2, 0.225), (0.28, 0.17), (0.33, 0.09), (0.36, 0.065)]
    rings = [_anel_saco(z, r, seed=i, amp=0.03) for i, (z, r) in enumerate(perfil)]
    B.loft_pts('bag', rings, [np.array([0, 0, z]) for z, _ in perfil], lambda i, j: 'leather' if i < 4 else 'leather_l', ST,
               closed=True, cap0='leather_d')
    topo = [(0.36, 0.065), (0.4, 0.085), (0.44, 0.1), (0.46, 0.06)]
    rings2 = [_anel_saco(z, r, seed=10 + i, amp=0.12) for i, (z, r) in enumerate(topo)]
    B.loft_pts('bag', rings2, [np.array([0, 0, z]) for z, _ in topo], 'leather_l', ST, closed=True, cap1='leather_d')
    torus(B, 'tie', (0, 0, 0.36), 0.07, 0.016, 'gold', n=12)
    strand(B, 'tie', [(0.07, -0.02, 0.36), (0.12, -0.05, 0.3), (0.13, -0.06, 0.22)], [0.022, 0.02, 0.0], [0.012, 0.012, 0.0], 'gold', ST, Y)
    h = B.cast(['bag'], np.array([0, -0.6, 0.16]), Y)
    if h is not None:
        B.decal('coin', ['bag'], h, poly_circle(0.06, 10), 'gold', offset=0.003)
        B.decal('coin', ['bag'], h, star(5, 0.035, 0.015), 'gold_d', offset=0.0045)
    for (x, y, a) in ((0.2, -0.12, 0.3), (0.16, -0.2, -0.5), (-0.18, -0.15, 0.9)):
        ngon(B, 'coins', (x, y, 0.008), 0.045, 0.014, 10, 'gold_l', R=rx(a * 0.3))
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.5}


def bag_loot_open():
    """A mesma bolsa depois de pega: aberta e vazia, mais baixa, com o escuro de dentro à mostra e o cordão solto."""
    B = Builder()
    perfil = [(0.0, 0.15), (0.03, 0.23), (0.09, 0.26), (0.16, 0.24), (0.21, 0.2), (0.24, 0.17)]
    rings = [_anel_saco(z, r, sy=0.85, seed=20 + i, amp=0.05) for i, (z, r) in enumerate(perfil)]
    B.loft_pts('bag', rings, [np.array([0, 0, z]) for z, _ in perfil], lambda i, j: 'leather' if i < 3 else 'leather_l', ST,
               closed=True, cap0='leather_d')
    aba = [(0.24, 0.17), (0.27, 0.205), (0.255, 0.245)]
    rings2 = [_anel_saco(z, r, sy=0.85, seed=30 + i, amp=0.1) for i, (z, r) in enumerate(aba)]
    B.loft_pts('bag', rings2, [np.array([0, 0, z]) for z, _ in aba], 'leather_l', ST, closed=True)
    ngon(B, 'inside', (0, 0, 0.19), 0.165, 0.012, 10, 'black')
    strand(B, 'tie', [(0.2, -0.05, 0.02), (0.28, -0.12, 0.012), (0.37, -0.08, 0.012)], [0.02, 0.02, 0.0], [0.012, 0.012, 0.0], 'gold', ST, Z)
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.5}


# no jogo web: pets e montarias baixam ao abrir (ItensKit); ícones de aba e moedas só viram ícone
SEMPRE = {'SM_Pet_Crow_01', 'SM_Pet_Skull_01', 'SM_Pet_Ghost_01', 'SM_Mount_Coffin_01', 'SM_Mount_Slab_01'}
SO_ICONE = {'SM_Icon_Backpack_01', 'SM_Icon_Horseshoe_01', 'SM_Icon_Scroll_01', 'SM_Item_Coins_01'}
# o que cai no chão no jogo é só a bolsa (fechada e, depois de pega, aberta); o resto dos itens vira só ícone
SAQUE = {'SM_Prop_Bag_Loot_01', 'SM_Prop_Bag_Loot_Open_01'}
PIECES = {
    'SM_Item_Staff_Ember_01': staff_ember, 'SM_Item_Staff_Bone_01': staff_bone,
    'SM_Item_Revolver_01': revolver, 'SM_Item_Revolver_Silver_01': revolver_silver,
    'SM_Item_Wraps_01': wraps, 'SM_Item_Bracers_Jade_01': bracers_jade,
    'SM_Item_Hat_Wizard_01': hat_wizard, 'SM_Item_Hat_Cowboy_01': hat_cowboy, 'SM_Item_Hat_Straw_01': hat_straw,
    'SM_Item_Helm_Skull_01': helm_skull, 'SM_Item_Beads_01': beads, 'SM_Item_Amulet_Ghost_01': amulet_ghost,
    'SM_Item_Cape_01': cape_wine, 'SM_Item_Shroud_01': shroud,
    'SM_Item_Robe_Arcane_01': robe_arcane, 'SM_Item_Vest_01': vest, 'SM_Item_Tunic_Monk_01': tunic_monk, 'SM_Item_Chest_Ribs_01': chest_ribs,
    'SM_Item_Grimoire_01': grimoire, 'SM_Item_Lantern_01': lantern, 'SM_Item_Shield_Tomb_01': shield_tomb,
    'SM_Item_Ring_Ruby_01': ring_ruby, 'SM_Item_Ring_Ghost_01': ring_ghost, 'SM_Item_Ring_Bone_01': ring_bone,
    'SM_Item_Pants_Linen_01': pants_linen, 'SM_Item_Chaps_01': chaps,
    'SM_Item_Boots_Walker_01': boots_walker, 'SM_Item_Boots_Spur_01': boots_spur, 'SM_Item_Shoes_Cloth_01': shoes_cloth,
    'SM_Item_Potion_Red_01': potion_red, 'SM_Item_Potion_Blue_01': potion_blue, 'SM_Item_Elixir_Gold_01': elixir_gold,
    'SM_Item_Bone_01': bone_item, 'SM_Item_Ecto_01': ecto, 'SM_Item_Candle_01': candle_item, 'SM_Item_Coins_01': coins,
    'SM_Pet_Crow_01': pet_crow, 'SM_Pet_Skull_01': pet_skull, 'SM_Pet_Ghost_01': pet_ghost,
    'SM_Mount_Coffin_01': mount_coffin, 'SM_Mount_Slab_01': mount_slab,
    'SM_Icon_Backpack_01': backpack, 'SM_Icon_Horseshoe_01': horseshoe, 'SM_Icon_Scroll_01': scroll,
    'SM_Prop_Bag_Loot_01': bag_loot, 'SM_Prop_Bag_Loot_Open_01': bag_loot_open,
}

# itens dos heróis novos (Guerreiro, Arqueira e Druida)
from itens_herois import NOVOS  # noqa: E402
PIECES.update(NOVOS)

from itens_classes import CLASSES  # noqa: E402
PIECES.update(CLASSES)

# itens de classe do Ninja
from itens_ninja import NINJA  # noqa: E402
PIECES.update(NINJA)

# conjuntos de classe e itens novos: variantes repintadas de peças que já existem (só ícone no jogo)
import itens_conjuntos as _CJ  # noqa: E402
PIECES.update(_CJ.registrar(PIECES, IPAL, IFLAT, IGLOW))
