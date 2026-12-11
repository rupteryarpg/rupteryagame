"""Itens de classe que faltavam: cabeça, peito, mão secundária, pernas e pés de cada herói (duas peças por espaço),
no mesmo estilo do kit de itens. Cada peça fica em volta da origem (Z para cima, frente para -Y).
itenskit importa este módulo no fim e junta CLASSES em PIECES."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import tube_along, gomo, strand, icosphere
from characters import star, rrect, bar
import itenskit as IK
from envkit import ST, cbox, ngon, tube, rx, ry, by_normal, poly_circle, blob
from itens_herois import folha

IK.IPAL.update({
    'hat_k': '#57504b', 'hat_kd': '#3a3532', 'duster': '#8f6c49', 'duster_d': '#644a32', 'brass': '#d4a443', 'brass_d': '#9e7728',
    'denim_d': '#2a3f60', 'robe_w': '#f0e9d8', 'robe_wd': '#cfc4a8', 'gourd': '#c99a45', 'gourd_d': '#94682a',
    'bronze': '#b8803e', 'bronze_d': '#80562a', 'bronze_l': '#dcaa62', 'hood_b': '#7c5c3c', 'hood_bd': '#574029',
    'feather_w': '#f0e8d6', 'feather_b': '#8c6a48', 'elf': '#3f7a4e', 'elf_d': '#2b5a38', 'mush': '#e6d8bb', 'mush_r': '#c4493c',
    'fiber': '#b3a06c', 'fiber_d': '#8a7a4e',
})
PERNAS = {'icon': dict(r='X', u='Z', spin=-24, tilt=0), 'drop': 0.6}
PES = {'icon': dict(rot=(-8, 0, 28)), 'drop': 0.5}
ROUPA = {'icon': dict(r='X', u='Z', spin=-20, tilt=0), 'drop': 0.6}


def frente(B, partes, x, z, d=0.0):
    """Ponto na frente da peça (cast de -Y), afastado d ao longo da normal."""
    h = B.cast(partes, np.array([x, -0.8, z]), Y)
    return None if h is None else h[0] + h[1] * d


def faixa_frente(B, partes, xs, zs, d, cor, r, part='strap'):
    pts = [p for p in (frente(B, partes, x, z, d) for x, z in zip(xs, zs)) if p is not None]
    if len(pts) > 1:
        tube(B, part, pts, [r] * len(pts), cor, n=4)


def flor(B, c, cor, miolo='flower_y', r=0.018, up=Z, seed=0, petalas=5):
    c = np.asarray(c, float)
    a1 = norm(np.cross(up, X if abs(up[0]) < 0.9 else Y))
    a2 = np.cross(up, a1)
    for k in range(petalas):
        t = 2 * math.pi * k / petalas
        gomo(B, 'flowers', c + (a1 * math.cos(t) + a2 * math.sin(t)) * r * 0.9, (r * 0.62, r * 0.62, r * 0.4), cor, ST, seed=seed + k, jitter=0.05)
    gomo(B, 'flowers', c + up * r * 0.2, (r * 0.45, r * 0.45, r * 0.4), miolo, ST, seed=seed + 9, jitter=0.03)


def lua(r):
    out = [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in np.linspace(60, 300, 9)]
    inn = [(0.4 * r + 0.8 * r * math.cos(math.radians(a)), 0.8 * r * math.sin(math.radians(a))) for a in np.linspace(260, 100, 7)]
    return out + inn


# ------------------------------------------------------------------ Mago
def chapeu_bruxo(B, cor, cor_d, faixa, alto=0.5, aba=0.34, curva=0.16, base=0.15, onda=0.0):
    n = 22
    def anel(r, z, w=0.0):
        return np.array([[r * math.cos(t), r * math.sin(t), z + w * math.cos(2 * t + 0.6)] for t in np.linspace(0, 2 * math.pi, n, endpoint=False)])
    c0, c1 = np.array([0, 0, 0.0]), np.array([0, 0, 0.02])
    B.loft_pts('brim', [anel(aba, 0.0, onda), anel(aba, 0.02, onda), anel(base, 0.02), anel(base, 0.0), anel(aba, 0.0, onda)],
               [c0, c1, c1, c0, c0], lambda i, j: cor_d if i in (2, 3) else cor, ST, closed=True)
    rings, cents = [], []
    for i in range(11):
        u = i / 10
        c = np.array([curva * u ** 2.4, 0.0, 0.01 + alto * u - 0.08 * u ** 3])
        rings.append(np.array(IK.ring_path(c, base * (1 - u) ** 0.9 + 0.006, 12)))
        cents.append(c)
    B.loft_pts('cone', rings, cents, cor, ST, closed=True, cap1=cor)
    ngon(B, 'band', (0, 0, 0.014), base + 0.004, 0.06, 14, faixa, top_inset=0.006)


def hat_archmage():
    B = Builder()
    chapeu_bruxo(B, 'cloth_pd', 'cloth_p', 'gold', alto=0.62, aba=0.4, curva=0.24, base=0.16, onda=0.03)
    h = B.cast(['cone'], np.array([0.02, -0.8, 0.22]), Y)
    if h is not None:
        B.decal('moon', ['cone'], h, lua(0.05), 'star', offset=0.003, fan=False)
    for (x, z, s) in ((0.07, 0.36, 0.024), (-0.05, 0.31, 0.02), (0.13, 0.48, 0.018), (-0.06, 0.12, 0.018)):
        h = B.cast(['cone'], np.array([x, -0.8, z]), Y)
        if h is not None:
            B.decal('stars', ['cone'], h, star(5, s, s * 0.45), 'star', offset=0.003)
    IK.gem(B, 'gem', (0, -0.168, 0.045), 0.03, 'glow_purple', h=1.2)
    for s in (-1, 1):
        ngon(B, 'gemset', (s * 0.05, -0.155, 0.035), 0.012, 0.02, 6, 'gold', R=rx(math.pi / 2))
    return B, {'icon': dict(rot=(-10, 0, 25)), 'drop': 0.6}


def robe_apprentice():
    B = Builder()
    sec, T = IK.garment_section()
    B.loft('robe', sec, [k[0] for k in T], list(range(0, 360, 30)), lambda i, j: 'cloth_bd' if i == 0 else 'cloth_b', ST, cap0='cloth_bd', cap1='cloth_bd')
    IK.sleeves(B, 'cloth_b', 'cloth_bd', flare=1.25)
    B.loft('belt', sec, [0.4, 0.45], list(range(0, 360, 30)), 'rope', ST, ts=0.012)
    h = B.cast(['robe'], np.array([0, -0.8, 0.69]), Y)
    if h is not None:
        B.decal('collar', ['robe'], h, [(-0.07, 0.05), (0.07, 0.05), (0.0, -0.07)], 'linen', offset=0.003)
    tube(B, 'cord', [(0.05, -0.14, 0.42), (0.065, -0.15, 0.33), (0.06, -0.145, 0.25)], [0.009] * 3, 'rope', n=4)
    gomo(B, 'cord', (0.06, -0.145, 0.24), (0.018, 0.018, 0.02), 'rope', ST, seed=2)
    return B, ROUPA


def pants_silk():
    B = Builder()
    IK.legs(B, 'cloth_b', 'cloth_bd', waist='gold', flare=1.2)
    tube(B, 'sash', [(0.13, -0.14, 0.71), (0.16, -0.15, 0.6), (0.17, -0.14, 0.48)], [0.022, 0.018, 0.012], 'gold', n=4)
    return B, PERNAS


def pants_starry():
    B = Builder()
    IK.legs(B, 'cloth_p', 'cloth_pd', waist='gold', flare=1.2)
    for (x, z, s) in ((-0.1, 0.5, 0.032), (0.11, 0.42, 0.028), (-0.12, 0.22, 0.026), (0.1, 0.16, 0.032), (0.0, 0.64, 0.024), (-0.06, 0.36, 0.02)):
        h = B.cast(['leg', 'hips'], np.array([x, -0.8, z]), Y)
        if h is not None:
            B.decal('stars', ['leg', 'hips'], h, star(5, s, s * 0.45), 'star', offset=0.003)
    tube(B, 'sash', [(0.13, -0.14, 0.71), (0.16, -0.15, 0.6), (0.17, -0.14, 0.48)], [0.022, 0.018, 0.012], 'glow_purple', n=4)
    return B, PERNAS


def sapatilha(B, x, cor, cor_d, ponta, joia=None, estrela=None):
    perfil = ((0.05, 0.085, 0.0), (0.053, 0.085, 0.075), (0.057, -0.04, 0.0), (0.05, -0.04, 0.066), (0.03, -0.15, 0.0), (0.022, -0.15, 0.045))
    B.hull('foot', [[x + sx * w, y, z] for sx in (-1, 1) for (w, y, z) in perfil], by_normal(cor, cor, cor_d), ST)
    B.hull('sole', [[x + sx * w, y, z] for sx in (-1, 1) for (w, y) in ((0.056, 0.09), (0.06, -0.04), (0.032, -0.155)) for z in (-0.014, 0.004)], cor_d, ST)
    h = B.cast(['foot'], np.array([x, 0.04, 0.6]), -Z)
    if h is not None:
        B.decal('opening', ['foot'], h, poly_circle(0.036, 10, sx=1.0, sy=1.35), 'dark', offset=0.002)
    tube(B, 'curl', [(x, -0.13, 0.03), (x, -0.195, 0.05), (x, -0.225, 0.1), (x, -0.207, 0.138), (x, -0.18, 0.128)],
         [0.024, 0.017, 0.012, 0.009, 0.007], cor, n=6)
    gomo(B, 'pom', (x, -0.178, 0.124), (0.017, 0.017, 0.017), ponta, ST, seed=3)
    if joia:
        IK.gem(B, 'gem', (x, -0.07, 0.065), 0.02, joia)
    if estrela:
        h = B.cast(['foot'], np.array([x + 0.6, -0.02, 0.035]), -X)
        if h is not None:
            B.decal('stars', ['foot'], h, star(5, 0.02, 0.009), estrela, offset=0.002)


def slippers_blue():
    B = Builder()
    for x in (-0.09, 0.09):
        sapatilha(B, x, 'cloth_b', 'cloth_bd', 'linen')
    return B, PES


def slippers_astral():
    B = Builder()
    for x in (-0.09, 0.09):
        sapatilha(B, x, 'cloth_p', 'cloth_pd', 'gold', joia='glow_purple', estrela='star')
        IK.torus(B, 'trim', (x, 0.025, 0.07), 0.05, 0.009, 'gold', n=10, sides=4)
    return B, PES


# ------------------------------------------------------------------ Cowboy
def chapeu_cowboy(B, cor, faixa, k=1.4):
    zc, n = 0.0, 18
    ang = np.radians(np.arange(n) * 360.0 / n)
    rin = [(0.098 * np.sin(a), -0.106 * np.cos(a) + 0.004) for a in ang]
    it, ot, ob, ib = [], [], [], []
    for (ix, iy), a in zip(rin, ang):
        s2 = abs(np.sin(a)) ** 1.6
        lift = 0.055 * s2 - 0.012 * (1 - s2)
        ox, oy = 0.225 * np.sin(a), -0.26 * np.cos(a) + 0.008
        it.append((ix * k, iy * k, zc + 0.008 * k))
        ot.append((ox * k, oy * k, (zc + lift + 0.009) * k))
        ob.append((ox * 0.985 * k, oy * 0.985 * k, (zc + lift - 0.008) * k))
        ib.append((ix * 0.98 * k, iy * 0.98 * k, (zc - 0.012) * k))
    B.loft_pts('hat', [np.array(r) for r in (it, ot, ob, ib)], [np.array([0, 0, 0.011]), np.array([0, 0, -0.028]),
                                                              np.array([0, 0, -0.056]), np.array([0, 0, -0.017])], cor, ST, closed=True)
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
    B.loft_pts('hat', cr, cc, cor, ST, closed=True, cap1=cor, cap1_pt=np.array([0, 0.012 * k, 0.095 * k]))
    band = [np.array([(0.113 * np.sin(a) * k, (-0.123 * np.cos(a) + 0.006) * k, z * k) for a in cang]) for z in (-0.002, 0.03)]
    B.loft_pts('band', band, [np.array([0, 0, -0.002 * k]), np.array([0, 0, 0.03 * k])], faixa, ST, closed=True)


def hat_gunslinger():
    B = Builder()
    chapeu_cowboy(B, 'hat_k', 'leather_d')
    for phi in (-60, -30, 0, 30, 60):
        h = B.cast_radial(['band'], 0.02, phi)
        if h is not None:
            B.decal('conchos', ['band'], h, poly_circle(0.017, 8), 'silver', offset=0.004, thick=0.005)
    tube(B, 'feather', [(0.14, 0.02, 0.05), (0.18, 0.06, 0.12), (0.2, 0.1, 0.17)], [0.012, 0.009, 0.004], 'silver_d', n=4)
    return B, {'icon': dict(rot=(-12, 0, 20)), 'drop': 0.55}


def duster():
    B = Builder()
    from toolkit import shell
    sec, T = IK.garment_section(0.95)
    zs = [0.0, 0.12, 0.24, 0.36, 0.48, 0.58, 0.66, 0.72, 0.75]
    opens = [30, 26, 22, 20, 22, 26, 34, 46, 60]
    shell(B, 'coat', sec, zs, [0.012] * 9, opens, 'duster', ST, edge='duster_d', hem='duster_d')
    shell(B, 'coat_in', sec, zs, [-0.004] * 9, opens, 'duster_d', ST)
    B.loft('shirt', sec, zs, list(range(0, 360, 30)), 'shirt', ST, ts=-0.03, cap0='shirt', cap1='shirt')
    rows = 6
    rings, cents = [], []
    for i in range(rows):
        u = i / (rows - 1)
        z = 0.03 - 0.44 * u
        ax_, ay_ = 0.245 + 0.11 * u, 0.155 + 0.07 * u
        outer, inner = [], []
        for a in np.linspace(math.radians(-148), math.radians(148), 13):
            wob = 0.012 * math.sin(3 * a + 1.1) * u
            outer.append([ax_ * math.sin(a), ay_ * math.cos(a) + wob, z])
            inner.append([ax_ * 0.94 * math.sin(a), ay_ * 0.9 * math.cos(a) + wob, z])
        rings.append(np.array(outer + inner[::-1]))
        cents.append(np.array([0, 0, z]))
    B.loft_pts('skirt', rings, cents, lambda i, j: 'duster_d' if (j >= 13 or i == rows - 2) else 'duster', ST, closed=True)
    IK.sleeves(B, 'duster', 'duster_d', length=0.44, drop=0.34, flare=1.1)
    rings, cents = [], []
    for z, r in ((0.78, 0.15), (0.71, 0.25), (0.62, 0.3)):
        rings.append(np.array(IK.ring_path((0, 0.01, z), r, 16)) * np.array([1.0, 0.72, 1.0]))
        cents.append(np.array([0, 0.007, z]))
    B.loft_pts('capelet', rings, cents, lambda i, j: 'duster_d' if i == 1 else 'duster', ST, closed=True)
    for z in (0.3, 0.42, 0.54):
        p = frente(B, ['coat'], -0.075, z, 0.006)
        if p is not None:
            gomo(B, 'buttons', p, (0.013, 0.01, 0.013), 'brass', ST, seed=int(z * 100))
    return B, {'icon': dict(r='X', u='Z', spin=-20, tilt=0), 'drop': 0.65}


def lasso():
    B = Builder()
    for k, (R, dx, dz) in enumerate(((0.2, 0.0, 0.0), (0.188, 0.012, 0.016), (0.207, -0.01, -0.013))):
        IK.torus(B, 'rope', (dx, k * 0.016, dz), R, 0.018, 'rope', n=18, axis=Y, ref=X, sides=5)
    for a in (math.pi / 2 - 0.25, math.pi / 2 + 0.25):
        c = (0.2 * math.cos(a), 0.022, 0.2 * math.sin(a))
        IK.torus(B, 'wrap', c, 0.036, 0.011, 'leather_d', n=8, axis=(-math.sin(a), 0, math.cos(a)), ref=Y, sides=4)
    IK.torus(B, 'honda', (0.15, 0.02, -0.14), 0.035, 0.012, 'rope', n=8, axis=Y, sides=4)
    tube(B, 'tail', [(0.16, 0.02, -0.17), (0.21, 0.0, -0.27), (0.18, -0.02, -0.37), (0.23, -0.03, -0.45)], [0.015, 0.015, 0.014, 0.012], 'rope', n=6)
    for d in (-1, 0, 1):
        strand(B, 'fray', [(0.23, -0.03, -0.45), (0.235 + d * 0.012, -0.03, -0.49), (0.24 + d * 0.022, -0.03, -0.52)], [0.012, 0.008, 0], [0.006, 0.005, 0], 'straw', ST, Y)
    return B, {'icon': dict(rot=(0, 0, 12)), 'drop': 0.5}


def bandolier():
    B = Builder()
    R = ry(0.55)
    ang = np.linspace(0, 2 * math.pi, 29)
    pts = [R @ np.array([0.27 * math.sin(a), 0.0, 0.36 * math.cos(a)]) for a in ang]
    tube_along(B, 'strap', pts, [0.024] * len(pts), [0.078] * len(pts), 'leather_d', ST, Y, n=4, p=2.2)
    for k, a in enumerate(ang[3:-3:2]):
        p = R @ np.array([0.27 * math.sin(a), 0.0, 0.36 * math.cos(a)])
        t = norm(R @ np.array([0.27 * math.cos(a), 0.0, -0.36 * math.sin(a)]))
        nrm = norm(np.cross(t, Y))
        if np.dot(nrm, p) < 0:
            nrm = -nrm
        c = p - Y * 0.024
        tube(B, 'bullets', [c - nrm * 0.03, c + nrm * 0.022], [0.013, 0.013], 'brass', n=5)
        tube(B, 'tips', [c + nrm * 0.022, c + nrm * 0.044], [0.012, 0.003], 'silver', n=5)
    top = R @ np.array([0.0, 0.0, 0.36])
    cbox(B, 'buckle', top - Y * 0.012, (0.1, 0.03, 0.085), 'silver', R=R, ch=0.012)
    cbox(B, 'buckle', top - Y * 0.03, (0.05, 0.012, 0.045), 'leather_d', R=R, ch=0.004)
    return B, {'icon': dict(rot=(0, 0, 10)), 'drop': 0.55}


def jeans():
    B = Builder()
    IK.legs(B, 'denim', 'denim_d', waist='leather')
    B.box('buckle', (0, -0.125, 0.715), (0.06, 0.012, 0.045), 'brass', ST)
    for x in (-0.15, 0.15):
        gomo(B, 'rivets', (x, -0.115, 0.6), (0.012, 0.008, 0.012), 'brass', ST, seed=int(x * 100) + 50)
    for sx in (-1, 1):
        faixa_frente(B, ['leg'], [sx * 0.065, sx * 0.075, sx * 0.08], [0.6, 0.35, 0.1], 0.004, 'denim_d', 0.004, part='seam')
    return B, PERNAS


def boots_riding():
    B = Builder()
    for x in (-0.09, 0.09):
        IK.boot(B, x, 'leather_l', 'leather', 'wood_d', height=0.3, heel=0.035)
        h = B.cast_radial(['shaft'], 0.19, 0, axis_xy=(x, 0.02))
        if h is not None:
            B.decal('stitch', ['shaft'], h, star(4, 0.035, 0.012), 'leather_d', offset=0.002)
        for s in (-1, 1):
            IK.torus(B, 'loops', (x + s * 0.072, 0.02, 0.345), 0.02, 0.007, 'leather', n=6, axis=X, sides=4)
    return B, PES


# ------------------------------------------------------------------ Monge
def headband_temple():
    B = Builder()
    n = 20
    def anel(r, z):
        return np.array(IK.ring_path((0, 0, z), r, n)) * np.array([1.0, 1.1, 1.0])
    c0, c1 = np.array([0, 0, -0.03]), np.array([0, 0, 0.03])
    B.loft_pts('band', [anel(0.138, -0.03), anel(0.138, 0.03), anel(0.124, 0.03), anel(0.124, -0.03), anel(0.138, -0.03)],
               [c0, c1, c1, c0, c0], 'cloth_r', ST, closed=True)
    cbox(B, 'plate', (0, -0.158, 0.0), (0.1, 0.014, 0.056), 'gold', ch=0.008)
    IK.gem(B, 'gem', (0, -0.168, 0.0), 0.02, 'jade', h=0.7)
    for sx in (-1, 1):
        strand(B, 'tails', [(sx * 0.03, 0.15, 0.0), (sx * 0.06, 0.24, -0.06), (sx * 0.09, 0.3, -0.16), (sx * 0.1, 0.32, -0.26)],
               [0.05, 0.05, 0.045, 0], [0.012, 0.012, 0.01, 0], 'cloth_r', ST, (sx, 0, 0.2))
    gomo(B, 'knot', (0, 0.15, 0.0), (0.032, 0.028, 0.032), 'cloth_rd', ST, seed=8)
    return B, {'icon': dict(rot=(38, 0, -28)), 'drop': 0.5}


def tunica(B, cor, cor_d, kasaya, cinto, k=0.95):
    sec, T = IK.garment_section(k)
    B.loft('robe', sec, [t[0] for t in T], list(range(0, 360, 30)), lambda i, j: cor_d if i == 0 else cor, ST, cap0=cor_d, cap1=cor_d)
    IK.sleeves(B, cor, cor_d, length=0.3, drop=0.2)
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
    B.loft_pts('kasaya', rings, cents, kasaya, ST, closed=True)
    B.loft('belt', sec, [0.2, 0.26], list(range(0, 360, 30)), cinto, ST, ts=0.02)
    return sec


def robe_master():
    B = Builder()
    sec = tunica(B, 'robe_w', 'robe_wd', 'gold', 'cloth_r')
    for sx in (-1, 1):
        a = np.array([sx * 0.17, 0, 0.7])
        b = a + np.array([sx * 0.3 * 0.75, 0, -0.2])
        tube_along(B, 'cuff', [b - norm(b - a) * 0.01, b + norm(b - a) * 0.035], [0.13] * 2, [0.12] * 2, 'gold', ST, Y, n=8, p=2.2)
    p = frente(B, ['robe'], 0.0, 0.23, 0.012)
    if p is not None:
        ngon(B, 'medal', p, 0.04, 0.012, 10, 'gold', R=rx(math.pi / 2))
        IK.gem(B, 'gem', p - Y * 0.016, 0.022, 'jade', h=0.6)
    tube(B, 'belt_tail', [(0.08, -0.14, 0.22), (0.1, -0.15, 0.12), (0.09, -0.15, 0.04)], [0.02, 0.018, 0.014], 'cloth_r', n=4)
    return B, {'icon': dict(r='X', u='Z', spin=-22, tilt=0), 'drop': 0.6}


def gourd():
    B = Builder()
    P = icosphere(2)
    B.hull('gourd', P * np.array([0.12, 0.12, 0.13]) + [0, 0, 0.13], by_normal('gourd', 'gourd_d', thr=0.35), ST)
    B.hull('gourd', P * np.array([0.085, 0.085, 0.09]) + [0, 0, 0.32], by_normal('gourd', 'gourd_d', thr=0.35), ST)
    ngon(B, 'neck', (0, 0, 0.22), 0.055, 0.06, 10, 'gourd_d')
    ngon(B, 'cork', (0, 0, 0.395), 0.032, 0.055, 8, 'cork', top_inset=0.007)
    IK.torus(B, 'rope', (0, 0, 0.25), 0.062, 0.014, 'rope', n=12, sides=4)
    tube(B, 'strap', [(0.06, 0, 0.25), (0.17, -0.02, 0.33), (0.16, -0.03, 0.48), (0.0, -0.02, 0.55), (-0.16, -0.03, 0.48), (-0.17, -0.02, 0.33),
                      (-0.06, 0, 0.25)], [0.009] * 7, 'rope', n=4)
    strand(B, 'tassel', [(0.05, -0.05, 0.25), (0.07, -0.07, 0.17), (0.075, -0.075, 0.1)], [0.03, 0.035, 0], [0.018, 0.02, 0], 'cloth_r', ST, Y)
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.5}


def bell():
    B = Builder()
    prof = [(0.0, 0.165), (0.025, 0.168), (0.055, 0.148), (0.1, 0.126), (0.18, 0.116), (0.25, 0.11), (0.3, 0.095), (0.33, 0.062)]
    rings = [np.array(IK.ring_path((0, 0, z), r, 18)) for z, r in prof]
    cents = [np.array([0, 0, z]) for z, _ in prof]
    B.loft_pts('bell', rings, cents, lambda i, j: 'bronze_d' if i == 0 else ('bronze_l' if i == 1 else 'bronze'), ST, closed=True, cap0='dark', cap1='bronze',
               cap1_pt=np.array([0, 0, 0.35]))
    IK.torus(B, 'bands', (0, 0, 0.065), 0.146, 0.01, 'bronze_l', n=16, sides=4)
    IK.torus(B, 'bands', (0, 0, 0.27), 0.106, 0.009, 'bronze_l', n=14, sides=4)
    for k in range(8):
        a = 2 * math.pi * k / 8
        gomo(B, 'studs', (0.113 * math.cos(a), 0.113 * math.sin(a), 0.17), (0.014, 0.014, 0.014), 'bronze_l', ST, seed=k, jitter=0.02)
    IK.torus(B, 'loop', (0, 0, 0.385), 0.042, 0.015, 'bronze_d', n=10, axis=Y, sides=4)
    tube(B, 'cord', [(0, 0, 0.42), (0.015, 0, 0.49), (0.0, 0, 0.55)], [0.011] * 3, 'cloth_r', n=4)
    strand(B, 'tassel', [(0.0, -0.02, 0.43), (0.05, -0.04, 0.36), (0.07, -0.05, 0.28)], [0.03, 0.035, 0], [0.018, 0.02, 0], 'cloth_r', ST, Y)
    gomo(B, 'clapper', (0, 0, -0.035), (0.032, 0.032, 0.032), 'metal', ST, seed=4)
    return B, {'icon': dict(rot=(-10, 0, 20)), 'drop': 0.5}


def pants_master():
    B = Builder()
    IK.legs(B, 'cloth_o', 'cloth_od', waist='black', flare=1.12)
    for sx in (-1, 1):
        for k, z in enumerate((0.08, 0.15, 0.22)):
            IK.torus(B, 'wraps', (sx * (0.108 - 0.006 * k), 0, z), 0.083 - 0.003 * k, 0.014, 'linen' if k % 2 else 'linen_d', n=10, sides=4)
    tube(B, 'belt_tail', [(0.09, -0.14, 0.7), (0.11, -0.15, 0.6), (0.1, -0.15, 0.5)], [0.02, 0.018, 0.014], 'black', n=4)
    return B, PERNAS


def geta():
    B = Builder()
    for x in (-0.09, 0.09):
        cbox(B, 'board', (x, -0.02, 0.085), (0.12, 0.27, 0.03), 'wood_l', ch=0.008)
        for y in (0.05, -0.08):
            cbox(B, 'teeth', (x, y, 0.035), (0.11, 0.035, 0.07), 'wood_d', ch=0.005)
        tube(B, 'thong', [(x - 0.055, 0.02, 0.1), (x - 0.02, -0.06, 0.13), (x, -0.1, 0.105)], [0.01, 0.01, 0.009], 'cloth_r', n=5)
        tube(B, 'thong', [(x + 0.055, 0.02, 0.1), (x + 0.02, -0.06, 0.13), (x, -0.1, 0.105)], [0.01, 0.01, 0.009], 'cloth_r', n=5)
        gomo(B, 'knot', (x, -0.1, 0.108), (0.015, 0.015, 0.012), 'cloth_rd', ST, seed=int(x * 100) + 30)
    return B, {'icon': dict(rot=(-18, 0, 28)), 'drop': 0.5}


# ------------------------------------------------------------------ Guerreiro
def pants_mail():
    B = Builder()
    IK.legs(B, 'mail', 'mail_d', waist='leather')
    B.box('buckle', (0, -0.125, 0.715), (0.06, 0.012, 0.045), 'gold', ST)
    B.hull('tasset', [(x, y, z) for x in (-0.075, 0.075) for y in (-0.135, -0.12) for z in (0.36, 0.69)] + [(0.0, -0.13, 0.33)], 'tabard', ST)
    h = B.cast(['tasset'], np.array([0, -0.8, 0.54]), Y)
    if h is not None:
        cr = [(-0.012, 0.05), (0.012, 0.05), (0.012, 0.012), (0.04, 0.012), (0.04, -0.012), (0.012, -0.012), (0.012, -0.07), (-0.012, -0.07),
              (-0.012, -0.012), (-0.04, -0.012), (-0.04, 0.012), (-0.012, 0.012)]
        B.decal('cross', ['tasset'], h, cr, 'gold', offset=0.003, thick=0.003, fan=False)
    return B, PERNAS


def greaves_steel():
    B = Builder()
    IK.legs(B, 'steel', 'steel_d', waist='leather', flare=1.1)
    for sx in (-1, 1):
        gomo(B, 'knee', (sx * 0.1, -0.07, 0.35), (0.075, 0.05, 0.07), 'steel_l', ST, seed=11, jitter=0.03)
        h = B.cast(['knee'], np.array([sx * 0.1, -0.8, 0.35]), Y)
        if h is not None:
            B.decal('star', ['knee'], h, star(4, 0.034, 0.012), 'gold', offset=0.003, thick=0.003)
        IK.torus(B, 'trim', (sx * 0.11, 0, 0.035), 0.085, 0.011, 'gold', n=12, sides=4)
        cbox(B, 'tasset', (sx * 0.11, -0.12, 0.6), (0.13, 0.025, 0.14), 'steel_l', ch=0.012, R=ry(sx * 0.12))
        cbox(B, 'tasset_rim', (sx * 0.11, -0.126, 0.535), (0.13, 0.022, 0.02), 'gold', ch=0.005, R=ry(sx * 0.12))
    return B, PERNAS


def boots_iron():
    B = Builder()
    for x in (-0.09, 0.09):
        IK.boot(B, x, 'leather_d', 'leather', 'iron', height=0.24)
        B.hull('toecap', [[x + sx * 0.058, y, z] for sx in (-1, 1) for y, z in ((-0.11, 0.0), (-0.11, 0.085), (-0.155, 0.0), (-0.155, 0.068))]
               + [[x + sx * 0.026, -0.182, z] for sx in (-1, 1) for z in (0.0, 0.045)], by_normal('steel', 'steel_d'), ST)
        IK.torus(B, 'strap', (x, 0.02, 0.17), 0.068, 0.011, 'iron', n=10, sides=4)
        gomo(B, 'rivets', (x, -0.05, 0.175), (0.012, 0.01, 0.012), 'iron_l', ST, seed=5)
    return B, PES


def sabatons():
    B = Builder()
    for x in (-0.09, 0.09):
        IK.boot(B, x, 'steel', 'steel_l', 'steel_d', height=0.28)
        for j, (y, top) in enumerate(((0.02, 0.135), (-0.035, 0.122), (-0.09, 0.1))):
            B.hull('plates', [[x + sx * 0.068, y + dy, z] for sx in (-1, 1) for dy in (-0.032, 0.032) for z in (0.01, top)] + [[x, y, top + 0.012]],
                   by_normal('steel_l', 'steel'), ST)
        B.hull('toe', [[x + sx * 0.05, -0.12, z] for sx in (-1, 1) for z in (0.0, 0.075)] + [[x, -0.235, 0.02], [x, -0.23, 0.0]], 'steel_l', ST)
        IK.torus(B, 'trim', (x, 0.02, 0.29), 0.07, 0.013, 'gold', n=12, sides=4)
        for y in (0.02, -0.035, -0.09):
            gomo(B, 'rivets', (x, y - 0.03, 0.14 - (0.02 if y < -0.05 else 0)), (0.01, 0.01, 0.01), 'gold', ST, seed=abs(int(y * 100)) + 7)
        gomo(B, 'tip', (x, -0.232, 0.022), (0.016, 0.016, 0.014), 'gold', ST, seed=9)
    return B, PES


# ------------------------------------------------------------------ Arqueira
def capuz(B, cor, cor_d, broche):
    P = icosphere(2) * np.array([0.16, 0.18, 0.18])
    P = P[P[:, 1] > -0.05]
    B.hull('hood', P + [0, 0.02, 0.0], by_normal(cor, cor_d), ST)
    strand(B, 'hood', [(0, 0.12, 0.12), (0, 0.2, 0.12), (0, 0.27, 0.06), (0, 0.29, -0.02)], [0.12, 0.09, 0.05, 0], [0.06, 0.05, 0.03, 0], cor, ST, X)
    rings, cents = [], []
    for z, r in ((-0.1, 0.16), (-0.16, 0.24), (-0.2, 0.28)):
        rings.append(np.array(IK.ring_path((0, 0.03, z), r, 16)))
        cents.append(np.array([0, 0.03, z]))
    B.loft_pts('mantle', rings, cents, lambda i, j: cor_d if i == 1 else cor, ST, closed=True)
    ngon(B, 'clasp', (0, -0.15, -0.12), 0.03, 0.02, 8, broche, R=rx(math.pi / 2))


def pena(B, base, d, n, L, cor, ponta):
    base, d, n = np.asarray(base, float), norm(np.asarray(d, float)), norm(np.asarray(n, float))
    t = norm(np.cross(d, n)) * 0.004
    pts = [base, base + d * L * 0.25 + n * L * 0.11, base + d * L * 0.7 + n * L * 0.12, base + d * L, base + d * L * 0.7 - n * L * 0.09,
           base + d * L * 0.25 - n * L * 0.08]
    B.hull('feathers', [p + t for p in pts] + [p - t for p in pts], cor, ST)
    tip = [base + d * L * 0.78 + n * L * 0.1, base + d * L * 1.0, base + d * L * 0.78 - n * L * 0.07]
    B.hull('feathers', [p + t * 1.6 for p in tip] + [p - t * 1.6 for p in tip] + [base + d * L * 0.84], ponta, ST)


def hood_falcon():
    B = Builder()
    capuz(B, 'hood_b', 'hood_bd', 'gold')
    for k, (ang, L, cor) in enumerate(((0.45, 0.22, 'feather_w'), (0.85, 0.25, 'feather_b'), (1.2, 0.2, 'feather_w'))):
        base = np.array([-0.14, -0.02, 0.06])
        d = np.array([-math.cos(ang) * 0.7, 0.25, math.sin(ang)])
        pena(B, base, d, np.array([0.3, -1.0, 0.2]), L, cor, 'hood_bd')
    IK.torus(B, 'band', (0, 0.02, -0.06), 0.165, 0.013, 'leather_d', n=12, sides=4)
    gomo(B, 'clasp', (0, -0.162, -0.12), (0.022, 0.012, 0.022), 'glow_gold', ST, seed=3)
    return B, {'icon': dict(rot=(0, 0, 25)), 'drop': 0.55}


def jerkin():
    B = Builder()
    sec, T = IK.garment_section(0.93)
    B.loft('jerkin', sec, [t[0] for t in T], list(range(0, 360, 30)), lambda i, j: 'cloak_d' if i == 0 else 'cloak', ST, cap0='cloak_d', cap1='cloak_d')
    IK.sleeves(B, 'leather', 'leather_d', length=0.22, drop=0.16, flare=1.05)
    B.loft('belt', sec, [0.18, 0.24], list(range(0, 360, 30)), 'leather_d', ST, ts=0.022)
    faixa_frente(B, ['jerkin'], np.linspace(-0.15, 0.16, 7), np.linspace(0.7, 0.26, 7), 0.012, 'leather_d', 0.016)
    for x in (-0.12, 0.13):
        p = frente(B, ['belt'], x, 0.15, 0.02)
        if p is not None:
            cbox(B, 'pouch', p, (0.075, 0.045, 0.075), 'leather', ch=0.01)
            cbox(B, 'pouch', p + np.array([0, -0.004, 0.03]), (0.08, 0.05, 0.022), 'leather_d', ch=0.006)
    for z in (0.5, 0.58, 0.66):
        h = B.cast(['jerkin'], np.array([0.0, -0.8, z]), Y)
        if h is not None:
            for a, b in (((-0.025, -0.006), (0.025, 0.008)), ((-0.025, 0.008), (0.025, -0.006))):
                B.decal('lace', ['jerkin'], h, [(a[0], a[1] - 0.004), (b[0], b[1] - 0.004), (b[0], b[1] + 0.004), (a[0], a[1] + 0.004)], 'linen', offset=0.002)
    return B, ROUPA


def aljava(B, cor, cor_d, n_flechas=3, pena_cor=('fletch',)):
    a, b = np.array([0.0, 0.0, 0.0]), np.array([0.0, 0.0, 0.48])
    tube_along(B, 'quiver', [a, (a + b) / 2, b], [0.12, 0.13, 0.14], [0.1, 0.11, 0.12], cor, ST, Y, n=8, p=2.0)
    for z, w in ((0.45, 0.15), (0.02, 0.125)):
        tube_along(B, 'band', [np.array([0, 0, z - 0.02]), np.array([0, 0, z + 0.03])], [w, w], [w * 0.86, w * 0.86], cor_d, ST, Y, n=8, p=2.0)
    for k, (u, v) in enumerate(((-0.03, -0.01), (0.02, 0.02), (0.03, -0.02), (-0.01, 0.03))[:n_flechas]):
        base = np.array([u, v, 0.4])
        top = base + np.array([0, 0, 0.2 + 0.03 * (k % 2)])
        bar(B, 'arrows', base, top, (0.011, 0.011), 'wood_d', ST, up=Y)
        for j, vane in enumerate((X, Y)):
            tn = norm(np.cross(Z, vane)) * 0.003
            p0, p1 = top - Z * 0.1, top - Z * 0.01
            pts = [p0 + vane * 0.005, p0 - vane * 0.005, p1 + vane * 0.034, p1 - vane * 0.034, top + vane * 0.013, top - vane * 0.013]
            B.hull('fletch', [q + tn for q in pts] + [q - tn for q in pts], pena_cor[(k + j) % len(pena_cor)], ST)
    tube(B, 'strap', [(0.065, 0, 0.43), (0.15, -0.04, 0.29), (0.11, -0.05, 0.12), (0.065, 0, 0.05)], [0.011] * 4, cor_d, n=4)


def quiver_plain():
    B = Builder()
    aljava(B, 'leather_l', 'leather', 3)
    return B, {'icon': dict(r='X', u='Z', spin=-18, tilt=-28), 'drop': 0.6}


def pants_leather():
    B = Builder()
    IK.legs(B, 'leather_l', 'leather', waist='leather_d')
    B.box('buckle', (0, -0.125, 0.715), (0.055, 0.012, 0.04), 'gold', ST)
    for sx in (-1, 1):
        h = B.cast(['leg'], np.array([sx * 0.1, -0.8, 0.34]), Y)
        if h is not None:
            B.decal('patch', ['leg'], h, rrect(0.08, 0.1, 0.35), 'leather', offset=0.002, thick=0.003)
        for z in np.linspace(0.12, 0.55, 6):
            h = B.cast_radial(['leg'], z, sx * 90, axis_xy=(sx * 0.1, 0))
            if h is not None:
                B.decal('lace', ['leg'], h, [(-0.012, -0.003), (0.012, -0.003), (0.012, 0.003), (-0.012, 0.003)], 'leather_d', offset=0.002)
    return B, PERNAS


def leggings_hunter():
    B = Builder()
    IK.legs(B, 'cloak', 'cloak_d', waist='leather_d', flare=0.95)
    for sx in (-1, 1):
        zs = np.linspace(0.06, 0.32, 9)
        xs = [sx * 0.1 + (0.05 if k % 2 else -0.05) for k in range(9)]
        faixa_frente(B, ['leg', 'cuff'], xs, zs, 0.008, 'leather_d', 0.008, part='wraps')
        h = B.cast(['leg'], np.array([sx * 0.1, -0.8, 0.42]), Y)
        if h is not None:
            B.decal('knee', ['leg'], h, rrect(0.075, 0.07, 0.4), 'leather', offset=0.002, thick=0.003)
    B.box('buckle', (0, -0.125, 0.715), (0.05, 0.012, 0.04), 'gold', ST)
    return B, PERNAS


def boots_elven():
    B = Builder()
    for x in (-0.09, 0.09):
        IK.boot(B, x, 'elf', 'elf_d', 'elf_d', height=0.36)
        for k, phi in enumerate((-50, -20, 10, 40)):
            a = math.radians(phi)
            c = np.array([x + 0.075 * math.sin(a), 0.02 - 0.075 * math.cos(a), 0.37])
            folha(B, 'leaves', c, np.array([math.sin(a) * 0.4, -math.cos(a) * 0.4, 1.0]), np.array([math.cos(a), math.sin(a), 0]), 0.075,
                  'gold' if k % 2 else 'leaf')
        h = B.cast_radial(['shaft'], 0.2, 0, axis_xy=(x, 0.02))
        if h is not None:
            B.decal('vine', ['shaft'], h, star(4, 0.03, 0.01), 'gold', offset=0.002, thick=0.002)
        tube(B, 'vine', [(x - 0.04, -0.07, 0.08), (x, -0.1, 0.06), (x + 0.04, -0.07, 0.08)], [0.006] * 3, 'gold', n=4)
    return B, PES


# ------------------------------------------------------------------ Druida
def wreath():
    B = Builder()
    IK.torus(B, 'twig', (0, 0, 0), 0.14, 0.014, 'wood', n=14, sides=5)
    for k in range(14):
        a = 2 * math.pi * k / 14
        c = np.array([0.14 * math.cos(a), 0.14 * math.sin(a), 0.008])
        tg = np.array([-math.sin(a), math.cos(a), 0.0])
        rd = np.array([math.cos(a), math.sin(a), 0.0])
        folha(B, 'leaves', c, tg * 0.8 + rd * 0.35 + Z * 0.25, Z * 0.6 + rd * 0.4, 0.085, 'leaf' if k % 2 else 'leaf_d')
    cores = ('flower', 'flower_p', 'flower_y', 'flower_p', 'flower', 'flower_p')
    for k, a in enumerate(np.linspace(math.radians(-150), math.radians(-30), 6)):
        c = np.array([0.142 * math.cos(a), 0.142 * math.sin(a), 0.035])
        flor(B, c, cores[k], 'gold' if cores[k] == 'flower_y' else 'flower_y', r=0.022, up=norm(np.array([math.cos(a) * 0.3, math.sin(a) * 0.6, 1.0])), seed=k * 11, petalas=4)
    return B, {'icon': dict(rot=(52, 0, -25)), 'drop': 0.5}


def robe_moss():
    B = Builder()
    sec, T = IK.garment_section()
    B.loft('robe', sec, [t[0] for t in T], list(range(0, 360, 30)), lambda i, j: 'moss_d' if i == 0 else 'moss', ST, cap0='moss_d', cap1='moss_d')
    IK.sleeves(B, 'moss', 'moss_d', flare=1.35)
    for k in range(16):
        a = 2 * math.pi * k / 16
        p, _ = sec.ring(0.005, [math.degrees(a)], 0.004)
        c = p[0]
        rd = norm(np.array([c[0], c[1], 0]))
        folha(B, 'leaves', c + Z * 0.03, -Z + rd * 0.15, np.cross(Z, rd), 0.11, 'leaf' if k % 2 else 'leaf_d')
    B.loft('belt', sec, [0.38, 0.43], list(range(0, 360, 30)), 'leaf_d', ST, ts=0.015)
    for (x, z, s) in ((-0.1, 0.18, 4), (0.12, 0.3, 7), (-0.05, 0.56, 12), (0.08, 0.62, 3)):
        h = B.cast(['robe'], np.array([x, -0.8, z]), Y)
        if h is not None:
            B.decal('moss', ['robe'], h, blob(0.045, 8, s), 'moss_d', offset=0.002)
    for k, (dx, hgt, r) in enumerate(((0.0, 0.06, 0.05), (0.06, 0.035, 0.033))):
        base = np.array([0.2 + dx, 0.0, 0.735])
        ngon(B, 'mush', base, 0.016, hgt, 6, 'mush')
        P = icosphere(1) * np.array([r, r, r * 0.6])
        B.hull('mush_cap', P[P[:, 2] > -0.005] + base + [0, 0, hgt], by_normal('mush_r', 'mush_r', 'mush'), ST)
    for sx in (-1, 1):
        strand(B, 'antler', [(sx * 0.05, -0.12, 0.7), (sx * 0.09, -0.13, 0.74), (sx * 0.1, -0.12, 0.79)], [0.022, 0.016, 0], [0.018, 0.014, 0], 'antler', ST, -Y)
    gomo(B, 'clasp', (0, -0.13, 0.69), (0.026, 0.016, 0.026), 'glow_nature', ST, seed=6)
    return B, ROUPA


def firefly_jar():
    B = Builder()
    ngon(B, 'glow', (0, 0, 0.02), 0.07, 0.2, 8, 'glow_nature', rot=math.pi / 8)
    ngon(B, 'base', (0, 0, 0.0), 0.085, 0.03, 8, 'glass')
    ngon(B, 'rim', (0, 0, 0.215), 0.082, 0.025, 8, 'glass')
    for k in range(8):
        a = 2 * math.pi * k / 8
        tube(B, 'ribs', [(0.08 * math.cos(a), 0.08 * math.sin(a), 0.02), (0.078 * math.cos(a), 0.078 * math.sin(a), 0.22)], [0.008, 0.008], 'glass', n=4)
    ngon(B, 'cork', (0, 0, 0.24), 0.06, 0.05, 8, 'cork', top_inset=0.01)
    IK.torus(B, 'twine', (0, 0, 0.228), 0.087, 0.01, 'rope', n=10, sides=4)
    tube(B, 'handle', [(0.085, 0, 0.23), (0.1, -0.01, 0.31), (0.0, -0.01, 0.37), (-0.1, -0.01, 0.31), (-0.085, 0, 0.23)], [0.008] * 5, 'rope', n=4)
    for k, p in enumerate(((0.12, -0.04, 0.34), (-0.1, -0.05, 0.4), (0.05, -0.06, 0.44), (-0.03, -0.1, 0.12))):
        gomo(B, 'fireflies', p, (0.014, 0.014, 0.014), 'glow_gold', ST, seed=k)
    folha(B, 'leaves', np.array([0.03, -0.02, 0.29]), np.array([0.6, -0.3, 0.6]), Y, 0.07, 'leaf')
    return B, {'icon': dict(rot=(0, 0, 20)), 'drop': 0.45}


def totem_stag():
    B = Builder()
    ngon(B, 'pole', (0, 0, 0.0), 0.05, 0.16, 7, 'bark_d')
    IK.torus(B, 'wrap', (0, 0, 0.06), 0.055, 0.012, 'leather', n=8, sides=4)
    IK.torus(B, 'wrap', (0, 0, 0.1), 0.055, 0.012, 'leather', n=8, sides=4)
    cbox(B, 'block', (0, 0, 0.22), (0.17, 0.14, 0.15), 'bark', ch=0.02)
    h = B.cast(['block'], np.array([0, -0.8, 0.22]), Y)
    if h is not None:
        B.decal('carve', ['block'], h, rrect(0.13, 0.11, 0.3), 'bark_d', offset=0.002, thick=0.003)
    IK.gem(B, 'gem', (0, -0.085, 0.22), 0.04, 'glow_nature', h=1.0)
    P = icosphere(2)
    B.hull('head', P * np.array([0.085, 0.09, 0.08]) + [0, 0.0, 0.37], by_normal('pale_wood', 'antler'), ST)
    B.hull('snout', icosphere(1) * np.array([0.05, 0.065, 0.045]) + [0, -0.09, 0.34], by_normal('pale_wood', 'antler'), ST)
    gomo(B, 'nose', (0, -0.15, 0.35), (0.02, 0.014, 0.015), 'dark', ST, seed=2)
    for sx in (-1, 1):
        gomo(B, 'eyes', (sx * 0.045, -0.068, 0.39), (0.014, 0.01, 0.014), 'glow_nature', ST, seed=sx + 5)
        strand(B, 'ears', [(sx * 0.07, 0.0, 0.41), (sx * 0.13, 0.0, 0.44), (sx * 0.17, 0.01, 0.45)], [0.055, 0.045, 0], [0.016, 0.014, 0], 'antler', ST, -Y)
        beam = [(sx * 0.04, 0.01, 0.43), (sx * 0.08, 0.02, 0.52), (sx * 0.14, 0.04, 0.6), (sx * 0.17, 0.06, 0.68), (sx * 0.16, 0.08, 0.75)]
        strand(B, 'antler', beam, [0.04, 0.034, 0.028, 0.02, 0], [0.034, 0.03, 0.024, 0.017, 0], 'antler_l', ST, -Y)
        for p3, ws in ((((sx * 0.085, 0.02, 0.53), (sx * 0.075, -0.04, 0.61), (sx * 0.06, -0.06, 0.68)), (0.026, 0.018, 0)),
                       (((sx * 0.14, 0.04, 0.6), (sx * 0.22, 0.04, 0.64), (sx * 0.26, 0.05, 0.7)), (0.024, 0.016, 0))):
            strand(B, 'antler', p3, ws, [w * 0.85 for w in ws], 'antler_l', ST, -Y)
    for k in range(5):
        a = 2 * math.pi * k / 5 + 0.3
        folha(B, 'leaves', np.array([0.075 * math.cos(a), 0.075 * math.sin(a), 0.3]), np.array([math.cos(a), math.sin(a), -0.25]), Z, 0.08,
              'leaf' if k % 2 else 'leaf_d')
    for sx in (-1, 1):
        strand(B, 'beads', [(sx * 0.09, -0.03, 0.17), (sx * 0.11, -0.04, 0.1), (sx * 0.115, -0.04, 0.04)], [0.026, 0.022, 0], [0.014, 0.014, 0],
               'cloth_r' if sx > 0 else 'feather_w', ST, Y)
    return B, {'icon': dict(rot=(0, 0, -18)), 'drop': 0.6}


def pants_fiber():
    B = Builder()
    IK.legs(B, 'fiber', 'fiber_d', waist='rope', flare=1.05)
    for sx in (-1, 1):
        h = B.cast(['leg'], np.array([sx * 0.11, -0.8, 0.3]), Y)
        if h is not None:
            B.decal('patch', ['leg'], h, blob(0.04, 7, 3 + sx), 'leaf_d', offset=0.002, thick=0.002)
    tube(B, 'cord', [(0.06, -0.14, 0.71), (0.07, -0.15, 0.62), (0.065, -0.15, 0.55)], [0.008] * 3, 'rope', n=4)
    return B, PERNAS


def leggings_bark():
    B = Builder()
    IK.legs(B, 'bark', 'bark_d', waist='leaf_d')
    for sx in (-1, 1):
        for k, (z, w) in enumerate(((0.12, 0.11), (0.24, 0.11), (0.44, 0.12), (0.56, 0.12))):
            p = frente(B, ['leg'], sx * 0.1, z, 0.012)
            if p is not None:
                cbox(B, 'plates', p, (w, 0.03, 0.09), 'bark_p' if k % 2 else 'bark', ch=0.012, jit=0.006, seed=k + (sx > 0) * 10)
    for k in range(12):
        a = 2 * math.pi * k / 12
        c = np.array([0.18 * math.cos(a), 0.115 * math.sin(a), 0.7])
        folha(B, 'leaves', c, np.array([math.cos(a) * 0.4, math.sin(a) * 0.4, -1.0]), np.array([-math.sin(a), math.cos(a), 0]), 0.08,
              'leaf' if k % 2 else 'leaf_d')
    return B, PERNAS


def sandals_vine():
    B = Builder()
    for x in (-0.09, 0.09):
        B.hull('sole', [[x + sx * w, y, z] for sx in (-1, 1) for (w, y) in ((0.05, 0.085), (0.058, -0.03), (0.035, -0.15)) for z in (0.0, 0.028)], 'wood', ST)
        for y in (-0.1, -0.02):
            tube(B, 'vine', [(x - 0.056, y, 0.03), (x - 0.035, y - 0.004, 0.072), (x + 0.035, y - 0.004, 0.072), (x + 0.056, y, 0.03)], [0.01] * 4, 'leaf_d', n=5)
        tube(B, 'vine', [(x - 0.052, 0.06, 0.03), (x - 0.03, 0.085, 0.095), (x + 0.03, 0.085, 0.095), (x + 0.052, 0.06, 0.03)], [0.01] * 4, 'leaf_d', n=5)
        for k, (p, d) in enumerate((((x + 0.045, -0.1, 0.075), (0.6, -0.3, 0.45)), ((x - 0.04, 0.05, 0.13), (-0.6, -0.1, 0.6)),
                                    ((x + 0.04, 0.06, 0.13), (0.5, 0.1, 0.7)))):
            folha(B, 'leaves', np.array(p), np.array(d), Z, 0.065, 'leaf' if k % 2 else 'leaf_d')
        gomo(B, 'flower', (x - 0.03, -0.1, 0.08), (0.016, 0.016, 0.012), 'flower_p', ST, seed=int(x * 100) + 40)
    return B, {'icon': dict(rot=(-18, 0, 28)), 'drop': 0.45}


def boots_root():
    B = Builder()
    for x in (-0.09, 0.09):
        IK.boot(B, x, 'bark', 'bark_d', 'wood_d', height=0.3)
        for k, a in enumerate((-0.9, 0.2, 1.3, 2.6)):
            ca, sa = math.cos(a), math.sin(a)
            p0 = (x + 0.06 * ca, 0.02 + 0.06 * sa, 0.16)
            path = [p0, (x + 0.075 * ca, 0.02 + 0.075 * sa, 0.08), (x + 0.1 * ca, 0.02 + 0.1 * sa, 0.02), (x + 0.15 * ca, 0.02 + 0.15 * sa, -0.005)]
            tube(B, 'roots', path, [0.016, 0.014, 0.01, 0.004], 'bark_d', n=5)
        for k, phi in enumerate((-40, 0, 40, 160)):
            a = math.radians(phi)
            c = np.array([x + 0.07 * math.sin(a), 0.02 - 0.07 * math.cos(a), 0.335])
            folha(B, 'leaves', c, np.array([math.sin(a) * 0.5, -math.cos(a) * 0.5, 0.9]), np.array([math.cos(a), math.sin(a), 0]), 0.07,
                  'leaf' if k % 2 else 'leaf_d')
        h = B.cast_radial(['shaft'], 0.2, 0, axis_xy=(x, 0.02))
        if h is not None:
            B.decal('moss', ['shaft'], h, blob(0.03, 7, 2), 'moss', offset=0.002)
    return B, PES


CLASSES = {
    'SM_Item_Hat_Archmage_01': hat_archmage, 'SM_Item_Robe_Apprentice_01': robe_apprentice, 'SM_Item_Pants_Silk_01': pants_silk,
    'SM_Item_Pants_Starry_01': pants_starry, 'SM_Item_Slippers_Blue_01': slippers_blue, 'SM_Item_Slippers_Astral_01': slippers_astral,
    'SM_Item_Hat_Gunslinger_01': hat_gunslinger, 'SM_Item_Duster_01': duster, 'SM_Item_Lasso_01': lasso, 'SM_Item_Bandolier_01': bandolier,
    'SM_Item_Jeans_01': jeans, 'SM_Item_Boots_Riding_01': boots_riding,
    'SM_Item_Headband_Temple_01': headband_temple, 'SM_Item_Robe_Master_01': robe_master, 'SM_Item_Gourd_01': gourd, 'SM_Item_Bell_01': bell,
    'SM_Item_Pants_Master_01': pants_master, 'SM_Item_Geta_01': geta,
    'SM_Item_Pants_Mail_01': pants_mail, 'SM_Item_Greaves_Steel_01': greaves_steel, 'SM_Item_Boots_Iron_01': boots_iron, 'SM_Item_Sabatons_01': sabatons,
    'SM_Item_Hood_Falcon_01': hood_falcon, 'SM_Item_Jerkin_01': jerkin, 'SM_Item_Quiver_Plain_01': quiver_plain,
    'SM_Item_Pants_Leather_01': pants_leather, 'SM_Item_Leggings_Hunter_01': leggings_hunter, 'SM_Item_Boots_Elven_01': boots_elven,
    'SM_Item_Wreath_01': wreath, 'SM_Item_Robe_Moss_01': robe_moss, 'SM_Item_Firefly_Jar_01': firefly_jar, 'SM_Item_Totem_Stag_01': totem_stag,
    'SM_Item_Pants_Fiber_01': pants_fiber, 'SM_Item_Leggings_Bark_01': leggings_bark, 'SM_Item_Sandals_Vine_01': sandals_vine,
    'SM_Item_Boots_Root_01': boots_root,
}
