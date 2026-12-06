"""Itens dos heróis novos (Guerreiro, Arqueira, Druida): armas, cabeça, peito e mão secundária, no mesmo estilo do
kit de itens. Cada peça fica em volta da origem (Z para cima). itenskit importa este módulo no fim e junta NOVOS em PIECES."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import tube_along, gomo, strand, icosphere
from characters import star, rrect, leaf, bar
import itenskit as IK
from envkit import ST, cbox, ngon, tube, rx, ry, rz, by_normal, seg_decal

IK.IPAL.update({
    'steel': '#b9c1cb', 'steel_d': '#8a939e', 'steel_l': '#e2e7ee', 'mail': '#8f969f', 'mail_d': '#6b727b',
    'tabard': '#b8322b', 'tabard_d': '#8a231d', 'plume': '#d93b2e', 'plume_d': '#a8291f',
    'cloak': '#3f6e3a', 'cloak_d': '#2c5029', 'teal': '#2f7d6c', 'teal_d': '#215a4e', 'leaf': '#86c94f', 'leaf_d': '#5c9a36',
    'antler': '#8c6b49', 'antler_l': '#b59472', 'fletch': '#f1ece0', 'string': '#efe7d3', 'flower': '#f4cb4d', 'flower_p': '#ea7ca2',
    'fur': '#eadcc0', 'fur_d': '#c8b592', 'pale_wood': '#d8b98a', 'glow_nature': '#8dffb0',
})
IK.IFLAT.add('glow_nature')
IK.IGLOW['glow_nature'] = ('M_Natureza', (0.55, 1.0, 0.7))
ARMA = dict(r='X', u='Z', spin=-22, tilt=-36)


def folha(B, part, c, d, n, L, col):
    """Folhinha plana: base em c, ao longo de d, larga ao longo de n."""
    c, d, n = np.asarray(c, float), norm(np.asarray(d, float)), norm(np.asarray(n, float))
    t = norm(np.cross(d, n)) * 0.003
    pts = [c, c + d * L * 0.42 + n * L * 0.28, c + d * L * 0.42 - n * L * 0.28, c + d * L]
    B.hull(part, [p + t for p in pts] + [p - t for p in pts], col, ST)


# ------------------------------------------------------------------ Guerreiro
def lamina(B, w0, comp, col, fio, z0=0.22):
    blade = [(w0, z0), (-w0, z0), (-w0 * 0.92, z0 + comp * 0.72), (-w0 * 0.6, z0 + comp * 0.92), (0.0, z0 + comp),
             (w0 * 0.6, z0 + comp * 0.92), (w0 * 0.92, z0 + comp * 0.72)]
    B.hull('blade', [(x, s * 0.009, z) for x, z in blade for s in (-1, 1)] + [(0, s * 0.017, z) for z in (z0 + 0.02, z0 + comp * 0.9) for s in (-1, 1)],
           col, ST)
    for s in (-1, 1):
        h = B.cast(['blade'], np.array([0.0, s * 0.4, z0 + comp * 0.45]), np.array([0, -s, 0]))
        if h is not None:
            seg_decal(B, 'blade', ['blade'], h, (0.0, -comp * 0.38), (0.0, comp * 0.36), w0 * 0.42, fio)


def sword_long():
    B = Builder()
    tube(B, 'grip', [(0, 0, 0.0), (0, 0, 0.17)], [0.022, 0.022], 'leather_d', n=6)
    gomo(B, 'pommel', (0, 0, -0.02), (0.04, 0.04, 0.035), 'gold', ST, seed=4, jitter=0.05)
    cbox(B, 'guard', (0, 0, 0.19), (0.3, 0.045, 0.05), 'gold', ch=0.01)
    lamina(B, 0.04, 0.98, 'steel_l', 'steel_d')
    return B, {'icon': ARMA, 'drop': 0.7}


def sword_oath():
    B = Builder()
    tube(B, 'grip', [(0, 0, 0.0), (0, 0, 0.18)], [0.024, 0.024], 'tabard', n=6)
    for z in (0.04, 0.09, 0.14):
        IK.torus(B, 'grip', (0, 0, z), 0.026, 0.006, 'gold', n=10)
    gomo(B, 'pommel', (0, 0, -0.025), (0.046, 0.046, 0.04), 'gold', ST, seed=5, jitter=0.05)
    IK.gem(B, 'pommel', (0, -0.04, -0.025), 0.02, 'ruby')
    for s in (-1, 1):
        tube(B, 'guard', [(0, 0, 0.2), (s * 0.1, 0, 0.21), (s * 0.18, 0, 0.26), (s * 0.2, 0, 0.31)], [0.03, 0.026, 0.02, 0.012], 'gold', n=6)
    IK.gem(B, 'guard', (0, -0.03, 0.205), 0.028, 'ruby')
    lamina(B, 0.05, 1.04, 'steel_l', 'glow_gold', z0=0.22)
    return B, {'icon': ARMA, 'drop': 0.7}


def helm_plume():
    B = Builder()
    P = icosphere(2) * np.array([0.15, 0.17, 0.16])
    P = P[P[:, 2] > -0.03]
    B.hull('dome', P + [0, 0.01, 0.02], by_normal('steel', 'steel_d'), ST)
    IK.torus(B, 'rim', (0, 0.01, -0.005), 0.154, 0.016, 'gold', n=18)
    B.hull('nasal', [(x, y, z) for x in (-0.016, 0.016) for y in (-0.172, -0.158) for z in (-0.1, 0.0)], 'steel', ST)
    path = [(0, -0.12, 0.16), (0, -0.05, 0.21), (0, 0.04, 0.215), (0, 0.12, 0.17), (0, 0.17, 0.08), (0, 0.18, -0.02)]
    strand(B, 'plume', path, [0.08, 0.11, 0.12, 0.1, 0.07, 0], [0.05, 0.055, 0.055, 0.05, 0.04, 0], 'plume', ST, X)
    for dx in (-0.018, 0.018):
        strand(B, 'plume', [(dx, -0.02, 0.225), (dx * 1.6, 0.08, 0.225), (dx * 2, 0.16, 0.14), (dx * 2.3, 0.2, 0.04)],
               [0.06, 0.07, 0.05, 0], [0.02, 0.02, 0.018, 0], 'plume_d', ST, X)
    return B, {'icon': dict(rot=(0, 0, -18)), 'drop': 0.55}


def mail():
    B = Builder()
    sec, T = IK.garment_section(0.95)
    B.loft('mail', sec, [k[0] for k in T], list(range(0, 360, 30)), lambda i, j: 'mail_d' if i == 0 else 'mail', ST,
           cap0='mail_d', cap1='mail_d')
    IK.sleeves(B, 'mail', 'steel', length=0.3, drop=0.2)
    for y, col in ((-0.12, 'tabard'), (0.115, 'tabard_d')):
        B.hull('tabard', [(x, y + s * 0.008, z) for x in (-0.13, 0.13) for z in (0.02, 0.7) for s in (-1, 1)], col, ST)
    h = B.cast(['tabard'], np.array([0, -0.6, 0.46]), Y)
    if h is not None:
        cr = [(-0.02, 0.09), (0.02, 0.09), (0.02, 0.02), (0.07, 0.02), (0.07, -0.02), (0.02, -0.02), (0.02, -0.12), (-0.02, -0.12),
              (-0.02, -0.02), (-0.07, -0.02), (-0.07, 0.02), (-0.02, 0.02)]
        B.decal('tabard', ['tabard'], h, cr, 'gold', offset=0.003, thick=0.004)
    B.loft('belt', sec, [0.22, 0.28], list(range(0, 360, 30)), 'leather', ST, ts=0.03)
    for sx in (-1, 1):
        P = icosphere(1) * np.array([0.09, 0.1, 0.07])
        B.hull('pauldron', P[P[:, 2] > -0.01] + [sx * 0.2, 0, 0.72], by_normal('steel_l', 'steel'), ST)
    return B, {'icon': dict(r='X', u='Z', spin=-20, tilt=0), 'drop': 0.6}


HEATER = [(-0.245, 0.30), (0.0, 0.325), (0.245, 0.30), (0.255, 0.12), (0.225, -0.06), (0.155, -0.2), (0.075, -0.29),
          (0.0, -0.335), (-0.075, -0.29), (-0.155, -0.2), (-0.225, -0.06), (-0.255, 0.12)]


def shield_star():
    B = Builder()
    sp = lambda a, b, c: np.array([a, -c, b])
    back = [sp(a, b, 0.0) for a, b in HEATER]
    front = [sp(a * 0.93, b * 0.93 - 0.006, 0.04) for a, b in HEATER]
    B.hull('slab', back + front + [sp(0.0, -0.01, 0.058)], lambda n, c: 'tabard' if n[1] < -0.55 else 'leather_d', ST)
    m = len(HEATER)
    for i in range(m):
        a0, b0 = HEATER[i]
        a1, b1 = HEATER[(i + 1) % m]
        bar(B, 'rim', sp(a0 * 0.985, b0 * 0.985, 0.028), sp(a1 * 0.985, b1 * 0.985, 0.028), (0.036, 0.034), 'gold', ST, up=-Y)
    h = B.cast(['slab'], np.array([0, -0.6, 0.035]), Y)
    if h is not None:
        B.decal('star', ['slab'], h, star(8, 0.16, 0.064, 0), 'gold', offset=0.003, thick=0.005)
    gomo(B, 'boss', sp(0.0, 0.035, 0.07), (0.055, 0.036, 0.055), 'steel', ST, seed=21, jitter=0.04)
    return B, {'icon': dict(rot=(0, 0, 22)), 'drop': 0.6}


# ------------------------------------------------------------------ Arqueira
def bow(B, madeira, ponta, folhas=False, joia=None):
    L = 0.66
    zs = [-1.0, -0.88, -0.62, -0.32, -0.08, 0.08, 0.32, 0.62, 0.88, 1.0]
    dx = [-0.13, -0.155, -0.1, -0.035, 0.0, 0.0, -0.035, -0.1, -0.155, -0.13]
    wd = [0.02, 0.026, 0.034, 0.04, 0.044, 0.044, 0.04, 0.034, 0.026, 0.02]
    th = [0.016, 0.02, 0.025, 0.03, 0.036, 0.036, 0.03, 0.025, 0.02, 0.016]
    pts = [np.array([d, 0.0, z * L]) for d, z in zip(dx, zs)]
    tube_along(B, 'bow', pts, wd, th, madeira, ST, Y, n=6, p=2.0)
    tube_along(B, 'grip', [np.array([0, 0, -0.08]), np.array([0, 0, 0.08])], [0.056, 0.056], [0.048, 0.048], 'leather_d', ST, Y, n=6, p=2.0)
    for s in (-1, 1):
        a, b = (pts[1], pts[0]) if s < 0 else (pts[8], pts[9])
        tube_along(B, 'bow', [a, b], [0.032, 0.022], [0.024, 0.018], ponta, ST, Y, n=6, p=2.0)
    t1, t2 = np.array([-0.13, 0, -L * 0.985]), np.array([-0.13, 0, L * 0.985])
    bar(B, 'string', t1, t2, (0.01, 0.01), 'string', ST, up=Y)
    if folhas:
        for k, z in enumerate((-0.5, -0.3, 0.3, 0.5)):
            c = np.array([-0.06 if abs(z) > 0.4 else -0.02, 0.0, z * L / 0.66 * 0.66])
            folha(B, 'leaves', c, np.array([0.6, 0.0, 0.8 * np.sign(z)]), Y, 0.09, 'leaf' if k % 2 else 'leaf_d')
    if joia:
        IK.gem(B, 'gem', (0.03, 0, 0.0), 0.03, joia)


def bow_long():
    B = Builder()
    bow(B, 'wood', 'wood_d')
    return B, {'icon': dict(r='X', u='Z', spin=-12, tilt=-36), 'drop': 0.7}


def bow_grove():
    B = Builder()
    bow(B, 'pale_wood', 'leaf_d', folhas=True, joia='glow_nature')
    return B, {'icon': dict(r='X', u='Z', spin=-12, tilt=-36), 'drop': 0.7}


def hood_green():
    B = Builder()
    P = icosphere(2) * np.array([0.16, 0.18, 0.18])
    P = P[P[:, 1] > -0.05]
    B.hull('hood', P + [0, 0.02, 0.0], by_normal('cloak', 'cloak_d'), ST)
    strand(B, 'hood', [(0, 0.12, 0.12), (0, 0.2, 0.12), (0, 0.27, 0.06), (0, 0.29, -0.02)], [0.12, 0.09, 0.05, 0], [0.06, 0.05, 0.03, 0],
           'cloak', ST, X)
    rings, cents = [], []
    for z, r in ((-0.1, 0.16), (-0.16, 0.24), (-0.2, 0.28)):
        rings.append(np.array(IK.ring_path((0, 0.03, z), r, 16)))
        cents.append(np.array([0, 0.03, z]))
    B.loft_pts('mantle', rings, cents, lambda i, j: 'cloak_d' if i == 1 else 'cloak', ST, closed=True)
    ngon(B, 'clasp', (0, -0.15, -0.12), 0.03, 0.02, 8, 'gold', R=rx(math.pi / 2))
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.55}


def corset():
    B = Builder()
    sec, T = IK.garment_section(0.92)
    B.loft('shirt', sec, [k[0] for k in T], list(range(0, 360, 30)), 'linen', ST, cap0='linen_d', cap1='linen_d')
    IK.sleeves(B, 'linen', 'linen_d', length=0.26, drop=0.18, flare=1.15)
    B.loft('corset', sec, [0.05, 0.2, 0.36, 0.5, 0.6], list(range(0, 360, 30)), lambda i, j: 'leather_d' if i in (0, 3) else 'leather', ST,
           ts=0.02)
    for z in (0.18, 0.28, 0.38, 0.48):
        h = B.cast_radial(['corset'], z, 0)
        if h is not None:
            for a, b in (((-0.03, -0.006), (0.03, 0.008)), ((-0.03, 0.008), (0.03, -0.006))):
                B.decal('lace', ['corset'], h, [(a[0], a[1] - 0.004), (b[0], b[1] - 0.004), (b[0], b[1] + 0.004), (a[0], a[1] + 0.004)], 'gold',
                        offset=0.002)
    return B, {'icon': dict(r='X', u='Z', spin=-20, tilt=0), 'drop': 0.6}


def quiver():
    B = Builder()
    a, b = np.array([0.0, 0.0, 0.0]), np.array([0.0, 0.0, 0.5])
    tube_along(B, 'quiver', [a, (a + b) / 2, b], [0.13, 0.14, 0.15], [0.11, 0.12, 0.13], 'leather', ST, Y, n=8, p=2.0)
    for z, w in ((0.47, 0.16), (0.02, 0.135)):
        tube_along(B, 'band', [np.array([0, 0, z - 0.02]), np.array([0, 0, z + 0.03])], [w, w], [w * 0.86, w * 0.86], 'leather_d', ST, Y, n=8, p=2.0)
    for k, (u, v) in enumerate(((-0.035, -0.02), (0.0, 0.015), (0.035, -0.01), (-0.015, 0.035), (0.022, 0.04))):
        base = np.array([u, v, 0.42])
        top = base + np.array([0, 0, 0.2 + 0.03 * (k % 3)])
        bar(B, 'arrows', base, top, (0.011, 0.011), 'wood_d', ST, up=Y)
        for j, vane in enumerate((X, Y)):
            tn = norm(np.cross(Z, vane)) * 0.003
            p0, p1 = top - Z * 0.1, top - Z * 0.01
            pts = [p0 + vane * 0.005, p0 - vane * 0.005, p1 + vane * 0.036, p1 - vane * 0.036, top + vane * 0.014, top - vane * 0.014]
            B.hull('fletch', [q + tn for q in pts] + [q - tn for q in pts], 'tassel' if (k + j) % 3 == 0 else 'fletch', ST)
    tube(B, 'strap', [(0.07, 0, 0.45), (0.16, -0.04, 0.3), (0.12, -0.05, 0.12), (0.07, 0, 0.05)], [0.012] * 4, 'leather_d', n=4)
    return B, {'icon': dict(r='X', u='Z', spin=-18, tilt=-28), 'drop': 0.6}


# ------------------------------------------------------------------ Druida
def staff_twist(B, madeira, escura, z1=1.0, cristal=0.0, folhas=4, flor=False):
    pts = [(0, 0, 0.0), (0.014, 0, 0.25), (-0.012, 0.008, 0.5), (0.012, -0.006, 0.75), (0, 0, z1)]
    tube(B, 'shaft', pts, [0.036, 0.04, 0.042, 0.044, 0.05], madeira, n=6)
    for z in (0.33, 0.62):
        gomo(B, 'knot', (0.012, 0, z), (0.05, 0.05, 0.045), escura, ST, seed=int(z * 100), jitter=0.12)
    c = np.array([0, 0, z1 + 0.16])
    for k in range(3):
        a = 2 * math.pi * k / 3
        ca, sa = math.cos(a), math.sin(a)
        cb, sb = math.cos(a + 1.2), math.sin(a + 1.2)
        tube(B, 'claw', [(0.02 * ca, 0.02 * sa, z1 - 0.02), (0.11 * ca, 0.11 * sa, z1 + 0.08), (0.11 * cb, 0.11 * sb, z1 + 0.2),
                         (0.03 * cb, 0.03 * sb, z1 + 0.3)], [0.034, 0.03, 0.022, 0.008], escura, n=5)
    if cristal:
        pts = [c + [0, 0, cristal * 1.1], c - [0, 0, cristal * 0.8]]
        pts += [c + [cristal * 0.5 * math.cos(2 * math.pi * k / 6), cristal * 0.5 * math.sin(2 * math.pi * k / 6), 0.0] for k in range(6)]
        B.hull('gem', pts, 'glow_nature', ST)
    for k in range(folhas):
        a = 2 * math.pi * k / folhas + 0.4
        base = np.array([0.03 * math.cos(a), 0.03 * math.sin(a), z1 - 0.06 - 0.12 * (k % 2)])
        folha(B, 'leaves', base, np.array([math.cos(a), math.sin(a), 0.7]), Z, 0.1, 'leaf' if k % 2 else 'leaf_d')
    if flor:
        for k, (x, y) in enumerate(((0.05, -0.03), (-0.04, -0.04))):
            gomo(B, 'flower', (x, y, z1 + 0.02), (0.024, 0.024, 0.018), 'flower' if k else 'flower_p', ST, seed=60 + k, jitter=0.05)


def staff_branch():
    B = Builder()
    staff_twist(B, 'wood', 'wood_d', cristal=0.045, folhas=4)
    return B, {'icon': dict(r='X', u='Z', spin=-25, tilt=-34), 'drop': 0.7}


def staff_crystal():
    B = Builder()
    staff_twist(B, 'antler', 'wood_d', cristal=0.09, folhas=6, flor=True)
    return B, {'icon': dict(r='X', u='Z', spin=-25, tilt=-34), 'drop': 0.7}


def crown_antler():
    B = Builder()
    IK.torus(B, 'band', (0, 0, 0.0), 0.13, 0.018, 'antler', n=16)
    for side in (1, -1):
        beam = [(side * 0.08, 0.02, 0.0), (side * 0.12, 0.04, 0.09), (side * 0.18, 0.07, 0.17), (side * 0.21, 0.12, 0.26), (side * 0.2, 0.17, 0.33)]
        strand(B, 'antler', beam, [0.04, 0.034, 0.03, 0.022, 0], [0.034, 0.03, 0.026, 0.018, 0], 'antler', ST, -Y)
        for p3, ws in ((((side * 0.125, 0.04, 0.1), (side * 0.13, -0.01, 0.18), (side * 0.12, -0.04, 0.24)), (0.026, 0.018, 0)),
                       (((side * 0.18, 0.07, 0.17), (side * 0.26, 0.07, 0.21), (side * 0.3, 0.09, 0.25)), (0.024, 0.016, 0))):
            strand(B, 'antler', p3, ws, [w * 0.85 for w in ws], 'antler_l', ST, -Y)
    for k in range(10):
        a = 2 * math.pi * k / 10
        c = np.array([0.135 * math.cos(a), 0.135 * math.sin(a), 0.01])
        folha(B, 'leaves', c, np.array([math.cos(a + 1.3), math.sin(a + 1.3), 0.3]), Z, 0.075, 'leaf' if k % 2 else 'leaf_d')
    for k, a in enumerate((-1.9, -1.25)):
        gomo(B, 'flower', (0.14 * math.cos(a), 0.14 * math.sin(a), 0.03), (0.026, 0.026, 0.02), 'flower' if k else 'flower_p', ST, seed=70 + k)
    return B, {'icon': dict(rot=(-14, 0, 25)), 'drop': 0.55}


def dress_leaf():
    B = Builder()
    sec, T = IK.garment_section(0.95)
    B.loft('dress', sec, [k[0] for k in T], list(range(0, 360, 30)), 'teal', ST, cap0='teal_d', cap1='teal_d')
    IK.sleeves(B, 'teal', 'leaf', length=0.32, drop=0.22, flare=1.3)
    for k in range(18):
        a = 2 * math.pi * k / 18
        p, _ = sec.ring(0.005, [math.degrees(a)], 0.004)
        c = p[0]
        rd = norm(np.array([c[0], c[1], 0]))
        folha(B, 'leaves', c + Z * 0.03, -Z + rd * 0.15, np.cross(Z, rd), 0.1, 'leaf' if k % 2 else 'leaf_d')
    B.loft('corset', sec, [0.2, 0.3, 0.4], list(range(0, 360, 30)), lambda i, j: 'leather_d' if i == 0 else 'leather', ST, ts=0.02)
    for k in range(12):
        a = 2 * math.pi * k / 12
        p, _ = sec.ring(0.72, [math.degrees(a)], 0.03)
        gomo(B, 'fur', p[0], (0.05, 0.05, 0.04), 'fur' if k % 3 else 'fur_d', ST, seed=80 + k, jitter=0.1)
    return B, {'icon': dict(r='X', u='Z', spin=-20, tilt=0), 'drop': 0.6}


NOVOS = {
    'SM_Item_Sword_Long_01': sword_long, 'SM_Item_Sword_Oath_01': sword_oath, 'SM_Item_Helm_Plume_01': helm_plume,
    'SM_Item_Mail_01': mail, 'SM_Item_Shield_Star_01': shield_star,
    'SM_Item_Bow_Long_01': bow_long, 'SM_Item_Bow_Grove_01': bow_grove, 'SM_Item_Hood_Green_01': hood_green,
    'SM_Item_Corset_01': corset, 'SM_Item_Quiver_01': quiver,
    'SM_Item_Staff_Branch_01': staff_branch, 'SM_Item_Staff_Crystal_01': staff_crystal, 'SM_Item_Crown_Antler_01': crown_antler,
    'SM_Item_Dress_Leaf_01': dress_leaf,
}
