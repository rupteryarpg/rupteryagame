"""Itens de classe do Ninja: arma, cabeça, peito, mão secundária, pernas e pés (duas peças por espaço), no mesmo estilo do
kit de itens. Cada peça fica em volta da origem (Z para cima, frente para -Y). itenskit importa este módulo no fim e
junta NINJA em PIECES."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import tube_along, gomo, strand, icosphere
from characters import star, rrect
import itenskit as IK
from envkit import ST, cbox, ngon, tube, rx, ry, rz, by_normal, seg_decal

IK.IPAL.update({
    'ninja_k': '#2f3138', 'ninja_kd': '#212228', 'ninja_l': '#4b4f59', 'violeta': '#5b4782', 'violeta_d': '#3e305a', 'violeta_l': '#8b74ba',
    'ferro_n': '#3f434b', 'ferro_l': '#8d949e', 'aco_n': '#d8dde4', 'aco_nd': '#9aa3ae', 'oni': '#b8262c', 'oni_d': '#7e181d',
    'presa': '#f0eadc', 'viper': '#8fd04c', 'viper_d': '#4f8a28', 'glow_venom': '#a6ff3c',
})
IK.IFLAT.add('glow_venom')
IK.IGLOW['glow_venom'] = ('M_Veneno', (0.62, 1.0, 0.24))
ARMAS = {'icon': dict(r='X', u='Z', spin=-14, tilt=0), 'drop': 0.55}
ROUPA = {'icon': dict(r='X', u='Z', spin=-20, tilt=0), 'drop': 0.6}
PERNAS = {'icon': dict(r='X', u='Z', spin=-24, tilt=0), 'drop': 0.6}
PES = {'icon': dict(rot=(-8, 0, 28)), 'drop': 0.5}


def quadro(c, ang, y=0.0):
    """Lâmina de pé (cabo embaixo) girada no plano XZ: o lado chato olha para -Y (para a câmera do ícone)."""
    R, c = ry(ang), np.asarray(c, float) + np.array([0, y, 0])
    return (lambda x, yy, z: c + R @ np.array([x, yy, z])), R


def tanto(B, c, ang, y=0.0, k=1.0):
    o, R = quadro(c, ang, y)
    tube(B, 'cabo', [o(0, 0, 0.0), o(0, 0, 0.13 * k)], [0.017 * k, 0.017 * k], 'ninja_kd', n=6)
    for z in (0.03, 0.07, 0.11):
        tube(B, 'cabo', [o(0, 0, (z - 0.008) * k), o(0, 0, (z + 0.008) * k)], [0.02 * k, 0.02 * k], 'violeta', n=6)
    gomo(B, 'cabo', o(0, 0, -0.008 * k), np.array([0.022, 0.02, 0.016]) * k, 'ferro_n', ST, seed=3, jitter=0.04)
    ngon(B, 'tsuba', o(0, 0, 0.13 * k), 0.045 * k, 0.014 * k, 8, 'ferro_n', R=R)
    lam = [(0.022, 0.145), (-0.019, 0.145), (-0.019, 0.39), (-0.004, 0.45), (0.022, 0.41)]
    B.hull('lamina', [o(x * k, s * (0.007 if x < 0 else 0.002) * k, z * k) for x, z in lam for s in (-1, 1)], 'aco_n', ST)
    h = B.cast(['lamina'], o(-0.004 * k, -0.4, 0.29 * k), R @ Y)
    if h is not None:
        seg_decal(B, 'lamina', ['lamina'], h, (0.0, -0.1 * k), (0.0, 0.1 * k), 0.008 * k, 'aco_nd')


def kunai(B, c, ang, y=0.0, k=1.0, lamina='aco_n'):
    o, R = quadro(c, ang, y)
    tube(B, 'cabo', [o(0, 0, 0.0), o(0, 0, 0.115 * k)], [0.016 * k, 0.016 * k], 'ninja_kd', n=6)
    for z in (0.025, 0.06, 0.095):
        tube(B, 'cabo', [o(0, 0, (z - 0.007) * k), o(0, 0, (z + 0.007) * k)], [0.019 * k, 0.019 * k], 'violeta', n=6)
    IK.torus(B, 'argola', o(0, 0, -0.032 * k), 0.03 * k, 0.0075 * k, 'ferro_l', n=10, axis=R @ Y, ref=R @ X, sides=4)
    folha = [(0.014, 0.118), (0.044, 0.17), (0.033, 0.27), (0.0, 0.36), (-0.033, 0.27), (-0.044, 0.17), (-0.014, 0.118)]
    B.hull('lamina', [o(x * k, s * 0.004 * k, z * k) for x, z in folha for s in (-1, 1)] + [o(0, s * 0.012 * k, z * k) for z in (0.13, 0.32) for s in (-1, 1)],
           lamina, ST)


def daggers_twin():
    B = Builder()
    tanto(B, (0.1, 0, 0.0), -0.42, y=0.012)
    kunai(B, (-0.1, 0, 0.02), 0.42, y=-0.012)
    return B, ARMAS


def presa(B, c, lado, y=0.0):
    """Presa curva (karambit): argola embaixo, cabo de cobra e lâmina verde em gancho com o fio brilhando."""
    c = np.asarray(c, float) + np.array([0, y, 0])
    p = lambda x, z: c + np.array([lado * x, 0.0, z])
    IK.torus(B, 'argola', p(0, -0.035), 0.032, 0.008, 'ferro_l', n=10, axis=Y, ref=X, sides=4)
    tube(B, 'cabo', [p(0, 0.0), p(0.004, 0.1)], [0.018, 0.02], 'viper_d', n=6)
    for z in (0.02, 0.05, 0.08):
        tube(B, 'cabo', [p(0.001, z - 0.006), p(0.002, z + 0.006)], [0.021, 0.021], 'ninja_kd', n=6)
    gomo(B, 'cobra', p(0.006, 0.12), (0.03, 0.026, 0.028), 'viper_d', ST, seed=int(lado * 7) + 20, jitter=0.06)
    for sy in (-1, 1):
        gomo(B, 'olhos', p(0.02, 0.13) + np.array([0, sy * 0.022, 0]), (0.007, 0.006, 0.007), 'gold', ST, seed=5)
    arco = [p(0.006, 0.13), p(0.04, 0.22), p(0.1, 0.28), p(0.17, 0.285), p(0.22, 0.24), p(0.235, 0.19)]
    strand(B, 'lamina', arco, [0.05, 0.056, 0.05, 0.04, 0.026, 0], [0.012, 0.012, 0.011, 0.01, 0.008, 0], 'viper', ST, Y)
    fio = [q + np.array([0, 0, -0.016]) for q in arco[1:]]
    strand(B, 'fio', fio, [0.014, 0.014, 0.012, 0.01, 0], [0.006, 0.006, 0.006, 0.005, 0], 'glow_venom', ST, Y)


def daggers_viper():
    B = Builder()
    presa(B, (0.07, 0, 0.0), -1, y=0.012)
    presa(B, (-0.07, 0, 0.0), 1, y=-0.012)
    return B, ARMAS


def hood_ninja():
    B = Builder()
    P = icosphere(2) * np.array([0.155, 0.17, 0.188])
    B.hull('capuz', P, by_normal('ninja_k', 'ninja_kd'), ST)
    h = B.cast(['capuz'], np.array([0.0, -0.6, 0.035]), Y)
    if h is not None:
        B.decal('olhos', ['capuz'], h, [(-0.1, -0.014), (-0.05, -0.024), (0.05, -0.024), (0.1, -0.014), (0.1, 0.018), (0.05, 0.024), (-0.05, 0.024), (-0.1, 0.018)],
                'black', offset=0.003)
        for sx in (-1, 1):
            B.decal('olhos', ['capuz'], h, [(sx * 0.03 + a, b) for a, b in [(-0.016, 0.0), (0.0, 0.009), (0.016, 0.0), (0.0, -0.008)]], 'presa', offset=0.0045)
    gomo(B, 'mascara', (0, -0.15, -0.03), (0.045, 0.022, 0.055), 'ninja_k', ST, seed=4, jitter=0.03)
    rings, cents = [], []
    for z, r in ((-0.13, 0.14), (-0.17, 0.19), (-0.2, 0.21)):
        rings.append(np.array(IK.ring_path((0, 0.01, z), r, 14)))
        cents.append(np.array([0, 0.01, z]))
    B.loft_pts('gola', rings, cents, lambda i, j: 'ninja_kd' if i == 1 else 'ninja_k', ST, closed=True)
    gomo(B, 'no', (0, 0.17, 0.05), (0.035, 0.028, 0.03), 'violeta_d', ST, seed=6)
    for sx in (-1, 1):
        strand(B, 'fitas', [(sx * 0.012, 0.18, 0.045), (sx * 0.05, 0.24, -0.02), (sx * 0.075, 0.27, -0.12)], [0.05, 0.045, 0], [0.012, 0.011, 0],
               'violeta', ST, np.array([0, 1.0, 0.2]))
    return B, {'icon': dict(rot=(0, 0, -30)), 'drop': 0.55}


def mask_oni():
    B = Builder()
    P = icosphere(2) * np.array([0.15, 0.11, 0.19])
    P = P[P[:, 1] < 0.03]
    B.hull('rosto', P, by_normal('oni', 'oni_d', thr=0.75), ST)
    for sx in (-1, 1):
        h = B.cast(['rosto'], np.array([sx * 0.055, -0.6, 0.045]), Y)
        if h is not None:
            B.decal('olhos', ['rosto'], h, [(sx * a, b) for a, b in [(-0.03, -0.006), (0.0, -0.016), (0.03, -0.004), (0.02, 0.014), (-0.02, 0.012)]],
                    'black', offset=0.003)
            B.decal('olhos', ['rosto'], h, [(sx * a, b) for a, b in [(-0.008, 0.0), (0.0, 0.006), (0.008, 0.0), (0.0, -0.006)]], 'gold', offset=0.0045)
        B.hull('sobrancelha', [np.array([sx * x, y, z]) for x, y, z in [(0.015, -0.105, 0.09), (0.095, -0.08, 0.125), (0.1, -0.07, 0.1),
                                                                          (0.02, -0.098, 0.075), (0.05, -0.115, 0.1), (0.06, -0.06, 0.12)]], 'oni_d', ST)
    gomo(B, 'nariz', (0, -0.112, 0.0), (0.038, 0.03, 0.04), 'oni', ST, seed=8, jitter=0.04)
    h = B.cast(['rosto'], np.array([0.0, -0.6, -0.075]), Y)
    if h is not None:
        B.decal('boca', ['rosto'], h, [(-0.075, 0.012), (-0.04, -0.016), (0.0, -0.022), (0.04, -0.016), (0.075, 0.012), (0.04, 0.0), (0.0, -0.004), (-0.04, 0.0)],
                'black', offset=0.003)
        for sx, up in ((-1, False), (1, False), (-1, True), (1, True)):
            c = h[0] + h[1] * 0.006 + np.array([sx * (0.05 if up else 0.028), 0, 0.0 if up else 0.004])
            ponta = c + np.array([0, -0.004, 0.045 if up else -0.035])
            B.hull('presas', [c + np.array([dx, dy, 0]) for dx in (-0.009, 0.009) for dy in (-0.006, 0.006)] + [ponta], 'presa', ST)
    for sx in (-1, 1):
        strand(B, 'chifres', [(sx * 0.07, -0.03, 0.16), (sx * 0.1, -0.03, 0.24), (sx * 0.13, -0.01, 0.3), (sx * 0.12, 0.02, 0.35)],
               [0.05, 0.04, 0.028, 0], [0.04, 0.032, 0.022, 0], 'gold', ST, np.array([0, -1.0, 0]))
    return B, {'icon': dict(rot=(0, 0, 18)), 'drop': 0.5}


def gi_night():
    B = Builder()
    sec, T = IK.garment_section(0.95)
    B.loft('gi', sec, [t[0] for t in T], list(range(0, 360, 30)), lambda i, j: 'ninja_kd' if i == 0 else 'ninja_k', ST, cap0='ninja_kd', cap1='ninja_kd')
    IK.sleeves(B, 'ninja_k', 'ninja_kd', length=0.3, drop=0.22, flare=1.18)
    pts = []
    for u in np.linspace(0, 1, 8):
        h = B.cast(['gi'], np.array([-0.07 + 0.2 * u, -0.8, 0.74 - 0.42 * u ** 0.85]), Y)
        if h is not None:
            pts.append(h[0] + h[1] * 0.012)
    tube(B, 'gola', pts, [0.02] * len(pts), 'ninja_l', n=4)
    B.loft('obi', sec, [0.16, 0.26], list(range(0, 360, 30)), 'violeta', ST, ts=0.026)
    h = B.cast_radial(['obi'], 0.21, 60)
    if h is not None:
        k = h[0] + h[1] * 0.02
        gomo(B, 'obi', k, (0.04, 0.03, 0.035), 'violeta_d', ST, seed=5)
        for dx, ln in ((-0.012, 0.2), (0.024, 0.16)):
            a = k + np.array([dx, -0.012, -0.02])
            strand(B, 'obi', [a, a + np.array([0.012, -0.01, -ln * 0.5]), a + np.array([0.02, -0.006, -ln])], [0.05, 0.046, 0.03],
                   [0.012, 0.012, 0.01], 'violeta', ST, np.array([0.5, -1.0, 0.0]))
    return B, ROUPA


def vest_lamellar():
    B = Builder()
    sec, T = IK.garment_section(0.95)
    B.loft('gi', sec, [t[0] for t in T], list(range(0, 360, 30)), lambda i, j: 'ninja_kd' if i == 0 else 'ninja_k', ST, cap0='ninja_kd', cap1='ninja_kd')
    for z in (0.27, 0.4, 0.53):
        B.loft('laco', sec, [z + 0.052, z + 0.062], list(range(0, 360, 30)), 'violeta', ST, ts=0.014)
        for phi in range(-150, 181, 36):
            h = B.cast_radial(['gi'], z, phi)
            if h is None:
                continue
            H, N, _ = h
            Nh = norm(np.array([N[0], N[1], 0.0]))
            R = np.stack([norm(np.cross(Z, Nh)), Nh, Z], 1)
            B.box('placas', H + Nh * 0.012, (0.08, 0.016, 0.095), 'ferro_n', ST, rot=R)
    for sx in (-1, 1):
        B.hull('ombro', [np.array([sx * x, y, z]) for x, y, z in [(0.15, -0.1, 0.72), (0.15, 0.1, 0.72), (0.27, -0.11, 0.66), (0.27, 0.11, 0.66),
                                                                   (0.3, -0.1, 0.56), (0.3, 0.1, 0.56), (0.2, 0.0, 0.76)]], by_normal('ferro_l', 'ferro_n'), ST)
        IK.torus(B, 'laco', (sx * 0.24, 0.0, 0.66), 0.105, 0.008, 'violeta', n=10, axis=np.array([sx * 0.5, 0, 0.86]), ref=Y, sides=4)
    return B, ROUPA


def estrela(B, c, n, r_out, r_in, rot, R=None, cor='aco_n'):
    """Estrela de arremesso: um gomo convexo por ponta e o miolo (a casca de uma estrela côncava não fecha num hull)."""
    R = np.eye(3) if R is None else R
    c = np.asarray(c, float)
    pts = [np.array(p + (0,)) for p in star(n, r_out, r_in, rot)]
    for i in range(n):
        tip, a, b = pts[2 * i], pts[(2 * i - 1) % (2 * n)], pts[(2 * i + 1) % (2 * n)]
        B.hull('estrela', [c + R @ (q + np.array([0, 0, s * e])) for q, e in ((tip, 0.002), (a, 0.006), (b, 0.006), (np.zeros(3), 0.008)) for s in (-1, 1)],
               cor, ST)
    miolo = [c + R @ (pts[2 * i + 1] * 1.02 + np.array([0, 0, s * 0.007])) for i in range(n) for s in (-1, 1)]
    B.hull('estrela', miolo, cor, ST)
    IK.torus(B, 'furo', c, r_in * 0.42, 0.0075, 'ninja_kd', n=8, axis=R @ Z, ref=R @ X, sides=4)


def shuriken():
    B = Builder()
    estrela(B, (0.0, 0.0, 0.0), 4, 0.1, 0.028, 0, R=rx(-1.1))
    estrela(B, (0.12, 0.03, 0.05), 4, 0.09, 0.026, 20, R=rx(-1.2) @ ry(0.3))
    estrela(B, (-0.11, 0.04, 0.06), 6, 0.085, 0.036, 10, R=rx(-1.0) @ ry(-0.35))
    return B, {'icon': dict(rot=(-10, 0, 10)), 'drop': 0.4}


def bomb(B, c, r, seed):
    c = np.asarray(c, float)
    gomo(B, 'bomba', c, (r, r, r), 'ninja_kd', ST, seed=seed, jitter=0.04)
    IK.torus(B, 'faixa', c, r * 1.0, 0.012, 'violeta', n=12, sides=4)
    tube(B, 'tampa', [c + np.array([0, 0, r * 0.85]), c + np.array([0, 0, r * 1.12])], [r * 0.28, r * 0.24], 'ferro_n', n=6)
    strand(B, 'pavio', [c + np.array([0, 0, r * 1.1]), c + np.array([0.02, 0, r * 1.45]), c + np.array([0.05, 0.01, r * 1.62])],
           [0.014, 0.012, 0], [0.012, 0.01, 0], 'linen', ST, Y)


def smoke_bomb():
    B = Builder()
    bomb(B, (-0.06, 0.0, 0.075), 0.075, 3)
    bomb(B, (0.075, 0.02, 0.065), 0.065, 4)
    bomb(B, (0.0, 0.1, 0.055), 0.055, 5)
    gomo(B, 'fumaca', (0.13, -0.02, 0.2), (0.04, 0.035, 0.035), 'violeta_l', ST, seed=9, jitter=0.1)
    gomo(B, 'fumaca', (0.16, 0.0, 0.25), (0.03, 0.026, 0.028), 'violeta_l', ST, seed=10, jitter=0.1)
    return B, {'icon': dict(rot=(-14, 0, 22)), 'drop': 0.45}


def pants_ninja():
    B = Builder()
    IK.legs(B, 'ninja_k', 'ninja_kd', waist='violeta', flare=1.16)
    for sx in (-1, 1):
        for k, z in enumerate((0.08, 0.15, 0.22)):
            IK.torus(B, 'faixas', (sx * (0.108 - 0.006 * k), 0, z), 0.083 - 0.003 * k, 0.014, 'ninja_l' if k % 2 else 'ninja_kd', n=10, sides=4)
    return B, PERNAS


def shinguards_ninja():
    B = Builder()
    IK.legs(B, 'ninja_kd', 'ninja_kd', waist='black', flare=1.08)
    for sx in (-1, 1):
        x0 = sx * 0.105
        B.hull('caneleira', [np.array([x0 + dx, y, z]) for dx, y, z in [(-0.062, -0.07, 0.34), (0.062, -0.07, 0.34), (-0.066, -0.075, 0.08),
                                                                        (0.066, -0.075, 0.08), (0.0, -0.1, 0.21), (-0.05, -0.04, 0.34), (0.05, -0.04, 0.34),
                                                                        (-0.055, -0.04, 0.08), (0.055, -0.04, 0.08)]], by_normal('ferro_l', 'ferro_l'), ST)
        B.hull('caneleira', [np.array([x0 + dx, y, z]) for dx, y, z in [(-0.01, -0.1, 0.32), (0.01, -0.1, 0.32), (-0.01, -0.104, 0.1), (0.01, -0.104, 0.1),
                                                                        (0.0, -0.112, 0.21)]], 'ferro_n', ST)
        gomo(B, 'joelho', (x0, -0.088, 0.43), (0.06, 0.03, 0.06), 'ferro_l', ST, seed=11, jitter=0.05)
        for z in (0.12, 0.3):
            IK.torus(B, 'tiras', (x0, 0, z), 0.08, 0.01, 'violeta', n=10, sides=4)
    return B, PERNAS


def dedao(B, x, cor):
    """O sulco entre o dedão e os outros dedos, no bico do tabi."""
    B.box('dedo', (x - 0.012 * np.sign(x), -0.15, 0.035), (0.008, 0.06, 0.07), cor, ST)


def tabi():
    B = Builder()
    for x in (-0.09, 0.09):
        IK.boot(B, x, 'ninja_k', 'ninja_kd', 'black', height=0.18, cuff=False)
        dedao(B, x, 'black')
        IK.torus(B, 'faixa', (x, 0.02, 0.15), 0.066, 0.011, 'ninja_l', n=10, sides=4)
    return B, PES


def tabi_silk():
    B = Builder()
    for x in (-0.09, 0.09):
        IK.boot(B, x, 'violeta_d', 'violeta', 'black', height=0.24, cuff=False)
        dedao(B, x, 'black')
        for z in (0.09, 0.14, 0.19):
            cbox(B, 'kohaze', (x, 0.085, z), (0.03, 0.012, 0.016), 'silver', ch=0.003)
        IK.torus(B, 'fita', (x, 0.02, 0.22), 0.07, 0.012, 'violeta_l', n=10, sides=4)
        strand(B, 'fita', [(x + 0.05, 0.05, 0.22), (x + 0.07, 0.09, 0.17), (x + 0.075, 0.1, 0.11)], [0.03, 0.026, 0], [0.008, 0.008, 0], 'violeta_l', ST, X)
    return B, PES


NINJA = {
    'SM_Item_Daggers_Twin_01': daggers_twin, 'SM_Item_Daggers_Viper_01': daggers_viper,
    'SM_Item_Hood_Ninja_01': hood_ninja, 'SM_Item_Mask_Oni_01': mask_oni,
    'SM_Item_Gi_Night_01': gi_night, 'SM_Item_Vest_Lamellar_01': vest_lamellar,
    'SM_Item_Shuriken_01': shuriken, 'SM_Item_Smoke_Bomb_01': smoke_bomb,
    'SM_Item_Pants_Ninja_01': pants_ninja, 'SM_Item_Shinguards_Ninja_01': shinguards_ninja,
    'SM_Item_Tabi_01': tabi, 'SM_Item_Tabi_Silk_01': tabi_silk,
}
