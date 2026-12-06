"""Kit comum (carregado em todos os mapas): o portal (arco de pedra com runas sobre uma plataforma redonda), o portal lacrado
e a dinamite que o Cowboy joga.
O redemoinho colorido de cada destino é desenhado no jogo (shader); aqui fica a moldura e, no lacrado, as tábuas pregadas.
A abertura (onde o jogo põe o redemoinho) vai em meta['portal']: largura, base, altura do começo do arco e raio."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import gomo
from envkit import ST, rz, rx, ry, by_normal, cbox, ngon, tube, poly_circle, blob, dynamite

NAME, DIR = 'ComumKit', 'comum'
PAL = {
    'stone': '#9aa0a8', 'stone_d': '#7b818a', 'stone_l': '#b8bdc3', 'stone_w': '#5c626b',
    'moss': '#6f8a3c', 'moss_d': '#56702f', 'wood': '#8e6a46', 'wood_d': '#6b4e35', 'wood_l': '#a9825a',
    'iron': '#3a3d44', 'iron_l': '#5c616b', 'gold': '#d6a93e', 'gold_d': '#a98329', 'dark': '#1c1b22',
    'rune_off': '#4d5a66', 'glow_rune': '#9ff0ff', 'glow_crystal': '#c9f6ff',
    'blood_l': '#8e1d1f', 'cloth_r': '#6d2226', 'rope': '#8b7753', 'wick': '#2a2420',
}
FLAT = {'dark', 'glow_rune', 'glow_crystal'}
GLOW = {'glow_rune': ('M_PortalRuna', (0.62, 0.94, 1.0)), 'glow_crystal': ('M_PortalCristal', (0.79, 0.96, 1.0))}

HW, Z0, ZA, RA = 1.02, 0.42, 3.05, 1.02   # meia largura da abertura, chão da abertura, começo do arco, raio interno do arco


def platform(B, lit):
    for k, (r, h, col) in enumerate(((2.05, 0.14, 'stone_d'), (1.8, 0.14, 'stone'), (1.55, 0.14, 'stone_l'))):
        ngon(B, 'plat', (0, 0, 0.14 * k), r, h, 12, by_normal(col, 'stone_d' if col != 'stone_d' else 'stone_w'), rot=math.pi / 12)
    top = 0.42
    for k in range(12):
        a = 2 * math.pi * k / 12 + math.pi / 12
        p0 = np.array([1.3 * math.cos(a), 1.3 * math.sin(a), top + 0.002])
        t = np.array([-math.sin(a), math.cos(a), 0])
        n = np.array([math.cos(a), math.sin(a), 0])
        if abs(math.sin(a)) > 0.45 and abs(math.cos(a)) < 0.9 and False:
            continue
        shape = [p0 + t * 0.1 + n * 0.05, p0 - t * 0.1 + n * 0.05, p0 - t * 0.1 - n * 0.05, p0 + t * 0.1 - n * 0.05]
        B.hull('runes', [q for q in shape] + [q + [0, 0, 0.012] for q in shape], 'glow_rune' if lit else 'rune_off', ST)
    for k in range(3):
        a = 2.1 * k + 0.7
        B.hull('moss', [[1.95 * math.cos(a) + dx, 1.95 * math.sin(a) + dy, z] for dx, dy in blob(0.22, 7, k) for z in (0.0, 0.16)], 'moss', ST)


def pillar(B, sx, lit, seed):
    g = np.random.default_rng(seed)
    x = sx * (HW + 0.27)
    cbox(B, 'pillar', (x, 0, Z0 + 0.15), (0.68, 0.68, 0.3), by_normal('stone_l', 'stone_d'), ch=0.03)
    z = Z0 + 0.3
    for k, h in enumerate((0.88, 0.82, 0.75)):
        cbox(B, 'pillar', (x + g.uniform(-0.015, 0.015), g.uniform(-0.015, 0.015), z + h / 2), (0.54, 0.54, h - 0.02),
             by_normal('stone_l', 'stone' if k % 2 else 'stone_d'), R=rz(g.uniform(-0.05, 0.05)), ch=0.035)
        hit = B.cast(['pillar'], (x, -2, z + h / 2), Y)
        if hit is not None:
            pts = [(0, 0.16), (0.09, 0.02), (0.03, 0.02), (0.07, -0.16), (-0.06, -0.02), (-0.01, -0.02)] if k % 2 else \
                [(-0.1, 0.12), (0.1, 0.12), (0.03, 0.0), (0.1, -0.14), (-0.1, -0.14), (-0.03, 0.0)]
            B.decal('runes', ['pillar'], hit, pts, 'glow_rune' if lit else 'rune_off', offset=0.004, up=Z)
        z += h
    cbox(B, 'pillar', (x, 0, z + 0.06), (0.64, 0.64, 0.12), by_normal('stone_l', 'stone_d'), ch=0.02)
    return z + 0.12


def arch(B, lit):
    n = 9
    ro = RA + 0.5
    for k in range(n):
        a0, a1 = math.pi * k / n, math.pi * (k + 1) / n
        gap = 0.012
        pts = []
        for a in (a0 + gap, a1 - gap):
            for r in (RA, ro + (0.06 if k == n // 2 else 0)):
                for y in (-0.27, 0.27):
                    pts.append([r * math.cos(a), y, ZA + r * math.sin(a)])
        B.hull('arch', pts, by_normal('stone_l', 'stone' if k % 2 else 'stone_d', 'stone_d'), ST)
    # pedra-chave com o cristal
    cbox(B, 'key', (0, 0, ZA + ro + 0.05), (0.42, 0.62, 0.32), by_normal('stone_l', 'stone'), ch=0.04)
    c = np.array([0, -0.33, ZA + ro - 0.12])
    cbox(B, 'key', c + [0, 0.02, 0], (0.26, 0.06, 0.34), 'gold_d', ch=0.02)
    pts = [c + [0, -0.03, 0.17], c + [0, -0.03, -0.17], c + [0.1, -0.05, 0.0], c + [-0.1, -0.05, 0.0], c + [0, -0.12, 0.02], c + [0, 0.0, 0.0]]
    B.hull('crystal', pts, 'glow_crystal' if lit else 'rune_off', ST)
    for k in range(5):
        a = math.pi * (k + 0.5) / 5 + 0.15
        hit = B.cast(['arch'], (math.cos(a) * (RA + 0.25), -2, ZA + math.sin(a) * (RA + 0.25)), Y)
        if hit is not None and k != 2:
            B.decal('runes', ['arch'], hit, [(px * 0.8, py * 0.8) for px, py in ((0, 0.1), (0.07, 0), (0, -0.1), (-0.07, 0))], 'glow_rune' if lit else 'rune_off',
                    offset=0.004, up=Z)
    for k, a in enumerate((0.5, 2.4)):
        hit = B.cast(['arch'], (math.cos(a) * (RA + 0.25), -2, ZA + math.sin(a) * (RA + 0.25)), Y)
        if hit is not None:
            B.decal('moss', ['arch'], hit, blob(0.12, 7, 10 + k), 'moss', offset=0.003, up=Z)


def obelisk(B, sx, lit):
    x, y = sx * 1.62, -1.05
    cbox(B, 'obelisk', (x, y, 0.5), (0.3, 0.3, 0.2), by_normal('stone_l', 'stone_d'), ch=0.02)
    B.hull('obelisk', [[x + dx, y + dy, z] for dx in (-0.11, 0.11) for dy in (-0.11, 0.11) for z in (0.6,)] +
           [[x + dx, y + dy, 1.25] for dx in (-0.07, 0.07) for dy in (-0.07, 0.07)] + [[x, y, 1.42]], by_normal('stone_l', 'stone'), ST)
    hit = B.cast(['obelisk'], (x, y - 1, 0.92), Y)
    if hit is not None:
        B.decal('runes', ['obelisk'], hit, [(0, 0.09), (0.05, 0), (0, -0.09), (-0.05, 0)], 'glow_rune' if lit else 'rune_off', offset=0.003, up=Z)


def portal(lit=True):
    B = Builder()
    platform(B, lit)
    for sx in (-1, 1):
        pillar(B, sx, lit, 7 + sx)
        obelisk(B, sx, lit)
    arch(B, lit)
    if not lit:
        # lacrado: tábuas pregadas atravessando a abertura e uma corrente com cadeado
        g = np.random.default_rng(4)
        for k, (z, a) in enumerate(((1.0, 0.32), (1.75, -0.28), (2.55, 0.18), (3.35, -0.12))):
            L = 2 * HW + 0.5
            cbox(B, 'planks', (0, -0.33, z), (L, 0.06, 0.26), by_normal('wood_l', 'wood' if k % 2 else 'wood_d'), R=ry(a), ch=0.015)
            for sx in (-1, 1):
                p = np.array([sx * (HW + 0.05) * math.cos(a), -0.37, z - sx * (HW + 0.05) * math.sin(a)])
                cbox(B, 'nails', p, (0.05, 0.03, 0.05), 'iron_l')
        pts = [(-HW - 0.1, 2.2), (-0.6, 1.55), (0.0, 1.35), (0.6, 1.55), (HW + 0.1, 2.2)]
        for (x0, z0), (x1, z1) in zip(pts[:-1], pts[1:]):
            for k in range(3):
                u0, u1 = k / 3, (k + 1) / 3
                a = np.array([x0 + (x1 - x0) * u0, -0.42, z0 + (z1 - z0) * u0])
                b = np.array([x0 + (x1 - x0) * u1, -0.42, z0 + (z1 - z0) * u1])
                c = (a + b) / 2
                d = b - a
                cbox(B, 'chain', c, (np.linalg.norm(d) * 0.9, 0.02 if k % 2 else 0.05, 0.05 if k % 2 else 0.02), 'iron', R=ry(-math.atan2(d[2], d[0])))
        cbox(B, 'lock', (0, -0.45, 1.22), (0.2, 0.08, 0.22), by_normal('gold', 'gold_d'), ch=0.02)
        tube(B, 'lock', [[-0.06, -0.45, 1.33], [-0.06, -0.45, 1.42], [0.06, -0.45, 1.42], [0.06, -0.45, 1.33]], [0.02] * 4, 'iron', n=4)
        for k in range(4):
            gomo(B, 'rubble', (g.uniform(-0.8, 0.8), g.uniform(-1.3, -0.7), 0.46), (0.09, 0.08, 0.05), 'stone_d', ST, seed=k)
    meta = {'portal': {'hw': HW, 'z0': Z0, 'za': ZA, 'r': RA}, 'footprint': [4.1, 4.1]}
    if lit:
        meta['lights'] = [{'pos': [0, -0.6, 1.8], 'color': '#9ff0ff', 'range': 5.5}]
    return B, meta


PIECES = {
    'SM_Bld_Portal_01': lambda: portal(True),
    'SM_Bld_Portal_Sealed_01': lambda: portal(False),
    'SM_Prop_Dynamite_01': dynamite,
}
