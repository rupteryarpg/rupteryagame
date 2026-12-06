"""Kit da cidade (ponto de partida), estilo Synty visto de cima: cada peça é um Builder com uma cor da paleta por face.
Unidades em metros, Z para cima, frente da peça para -Y (no jogo, frente = +z, para a câmera). Pisos de 2 x 2 m com topo em z = 0.
PIECES: nome -> fn() que devolve (Builder, meta). meta pode ter 'lights' (posição local, cor e alcance)."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import gomo, strand, icosphere
from envkit import (ST, TILE, rz, rx, ry, place, by_normal, cbox, prism, ngon, tube, poly_circle, blob, seg_decal,
                    ground_grid, lin, lantern)

NAME, DIR = 'CidadeKit', 'cidade'
PAL = {
    'grass': '#6c9443', 'grass_d': '#5a8139', 'grass_l': '#82a851', 'grass_y': '#9aa64c',
    'soil': '#7a5a3c', 'soil_d': '#5f4630', 'soil_l': '#94704b', 'dirt': '#8d6d4a',
    'cobble': '#a89f8f', 'cobble_d': '#8c8475', 'cobble_l': '#c0b8a7', 'cobble_w': '#5f5a52',
    'stone': '#9fa3a6', 'stone_d': '#7f848a', 'stone_l': '#bcbfc1', 'stone_w': '#62666d',
    'plaster': '#e7dabd', 'plaster_d': '#cfc09e', 'beam': '#5a3f2e', 'beam_l': '#77543d',
    'wood': '#9a6f47', 'wood_d': '#74523a', 'wood_l': '#b98d5f', 'wood_g': '#8b7a63',
    'roof_r': '#a64b3a', 'roof_r_d': '#86392d', 'roof_b': '#4e6684', 'roof_b_d': '#3e5169',
    'shingle': '#7d5a3e', 'shingle_d': '#654631', 'iron': '#3a3d44', 'iron_l': '#5c616b',
    'gold': '#d6a93e', 'gold_d': '#a98329', 'cloth_r': '#b8383a', 'cloth_w': '#efe7d6',
    'cloth_b': '#3d67a6', 'cloth_y': '#e1b03b', 'cloth_g': '#4e8e4a', 'cloth_p': '#7e4c90',
    'water': '#4aa3c6', 'water_d': '#3683a8', 'foam': '#d9f1f6', 'leaf': '#5e9a3e',
    'leaf_d': '#4a8034', 'leaf_l': '#7db54e', 'pine': '#3f7347', 'pine_d': '#325c39',
    'bark': '#6b4f3a', 'bark_d': '#523c2d', 'flower_r': '#d9473a', 'flower_y': '#f1c53b',
    'flower_p': '#b65bb2', 'flower_w': '#f5f0e5', 'fruit_g': '#86b347', 'fruit_o': '#e48a2b',
    'hay': '#d9b961', 'hay_d': '#b69443', 'paper': '#eee2c3', 'dark': '#1c1b20',
    'glow_window': '#ffcf7a', 'glow_lantern': '#ffd27a', 'glow_fire': '#ff8a2a',
}
FLAT = {'dark', 'glow_window', 'glow_lantern', 'glow_fire'}
GLOW = {'glow_window': ('M_Janela', (1.0, 0.80, 0.45)), 'glow_lantern': ('M_Lanterna', (1.0, 0.82, 0.48)),
        'glow_fire': ('M_Forja', (1.0, 0.48, 0.14))}
FLORES = ['flower_r', 'flower_y', 'flower_p', 'flower_w']


# ------------------------------------------------------------------ apoio: moldura de uma parede e flores
def wall_frame(o, u, v):
    """Pontos no plano de uma parede: a ao longo dela (u), b para fora (v), c para cima. R para caixas alinhadas."""
    o, u, v = (np.asarray(t, float) for t in (o, u, v))
    return (lambda a, b, c: o + u * a + v * b + Z * c), np.column_stack([u, v, Z])


def flower(B, c, col, s=1.0, seed=0):
    g = np.random.default_rng(seed)
    c = np.asarray(c, float)
    tube(B, 'flowers', [c - [0, 0, 0.12 * s], c], [0.008 * s, 0.006 * s], 'leaf_d', n=3)
    pts = []
    for k in range(5):
        a = 2 * math.pi * k / 5 + g.uniform(-0.2, 0.2)
        pts += [c + [0.045 * s * math.cos(a), 0.045 * s * math.sin(a), 0.0]]
    B.hull('flowers', pts + [c + [0, 0, 0.022 * s], c - [0, 0, 0.01 * s]], col, ST)
    B.hull('flowers', [c + [0.014 * s * math.cos(a), 0.014 * s * math.sin(a), 0.022 * s] for a in (0, 2.1, 4.2)] + [c + [0, 0, 0.034 * s]],
           'flower_y' if col != 'flower_y' else 'flower_w', ST)


def leafy(B, part, c, r, seed, cols=('leaf', 'leaf_l', 'leaf_d')):
    """Bolo de folhas facetado (icosfera achatada), topo mais claro."""
    g = np.random.default_rng(seed)
    P = icosphere(1) * np.asarray(r, float) * (1 + g.uniform(-0.1, 0.1, (42, 1)))
    B.hull(part, P + np.asarray(c, float), by_normal(cols[1], cols[0], cols[2], thr=0.55), ST)


def tuft(B, c, k=1.0, col='grass_l', seed=0, n=4):
    g = np.random.default_rng(seed)
    c = np.asarray(c, float)
    for i in range(n):
        a = 2 * math.pi * i / n + g.uniform(-0.4, 0.4)
        lean = g.uniform(0.2, 0.55)
        L = g.uniform(0.14, 0.26) * k
        d = np.array([math.cos(a) * math.sin(lean), math.sin(a) * math.sin(lean), math.cos(lean)])
        base = c + np.array([math.cos(a), math.sin(a), 0]) * 0.02 * k
        strand(B, 'tufts', [base, base + d * L * 0.5, base + d * L], [0.028 * k, 0.018 * k, 0], [0.008, 0.006, 0], col, ST,
               np.array([math.cos(a), math.sin(a), 0.3]))


def pebble(B, c, r, col, seed=0):
    gomo(B, 'pebbles', np.asarray(c, float) + [0, 0, r * 0.25], (r, r * 0.85, r * 0.5), col, ST, seed=seed, jitter=0.18)


# ------------------------------------------------------------------ pisos (2 x 2 m)
def grass_cols(soil=None, dry=0.08):
    def f(x, y, g):
        if soil is not None and soil(x, y):
            return ['soil', 'soil_l', 'dirt', 'soil'][int(g.integers(4))]
        u = g.random()
        return 'grass_y' if u < dry else ('grass_d' if u < 0.42 else ('grass_l' if u < 0.62 else 'grass'))
    return f


def scatter(B, seed, tufts=5, flowers=0, peb=2, avoid=None, area=0.86):
    g = np.random.default_rng(seed)
    ok = lambda x, y: avoid is None or not avoid(x, y)
    for n, kind in ((tufts, 't'), (flowers, 'f'), (peb, 'p')):
        k = 0
        tries = 0
        while k < n and tries < 200:
            tries += 1
            x, y = g.uniform(-area, area, 2)
            if not ok(x, y):
                continue
            if kind == 't':
                tuft(B, (x, y, 0), g.uniform(0.7, 1.15), 'grass_l' if g.random() < 0.6 else 'grass_y', seed=int(g.integers(1e6)))
            elif kind == 'f':
                flower(B, (x, y, g.uniform(0.07, 0.12)), FLORES[int(g.integers(4))], g.uniform(0.8, 1.1), seed=int(g.integers(1e6)))
            else:
                pebble(B, (x, y, 0), g.uniform(0.035, 0.07), 'stone' if g.random() < 0.5 else 'stone_d', seed=int(g.integers(1e6)))
            k += 1


def tile_grass(v=1):
    B = Builder()
    if v == 1:
        ground_grid(B, 'ground', lin(), lin(), grass_cols(), seed=101)
        scatter(B, 101, 3, 0, 2)
    elif v == 2:
        soil = lambda x, y: (x + 0.3) ** 2 / 0.4 + (y - 0.2) ** 2 / 0.25 < 0.5
        ground_grid(B, 'ground', lin(), lin(), grass_cols(soil, 0.12), seed=102)
        scatter(B, 102, 2, 0, 3, avoid=soil)
    elif v == 3:
        ground_grid(B, 'ground', lin(), lin(), grass_cols(None, 0.05), seed=103)
        scatter(B, 103, 2, 9, 1)
    else:  # longe: só a grama colorida, para o anel de fora do muro
        ground_grid(B, 'ground', lin(5), lin(5), grass_cols(None, 0.08), seed=104, zn=0.015)
    return B, {}


def tile_dirt():
    B = Builder()
    ground_grid(B, 'ground', lin(), lin(), lambda x, y, g: ['soil', 'dirt', 'soil_l', 'soil'][int(g.integers(4))], seed=111, zn=0.025)
    scatter(B, 111, 2, 0, 5)
    return B, {}


def cobbles(B, inside, seed, row=0.25, gap=0.03):
    """Pedras retangulares em fiadas desencontradas (as que saem da máscara ficam de fora)."""
    g = np.random.default_rng(seed)
    nrows = int(round(2.0 / row))
    for j in range(nrows):
        y0 = -1 + j * row
        x = -1 - (g.uniform(0.05, 0.2) if j % 2 else g.uniform(0.0, 0.08))
        while x < 1:
            L = g.uniform(0.26, 0.42)
            xa, xb = max(-0.985, x + gap / 2), min(0.985, x + L - gap / 2)
            ya, yb = y0 + gap / 2, y0 + row - gap / 2
            x += L
            if xb - xa < 0.1:
                continue
            cs = [(xa, ya), (xb, ya), (xb, yb), (xa, yb)]
            if not all(inside(px, py) for px, py in cs):
                continue
            h = g.uniform(0.03, 0.055)
            col = ['cobble', 'cobble', 'cobble_d', 'cobble_l'][int(g.integers(4))]
            cx, cy = (xa + xb) / 2, (ya + yb) / 2
            a = g.uniform(-0.04, 0.04)
            R = rz(a)
            pts = []
            for (px, py) in cs:
                q = R @ np.array([px - cx, py - cy, 0])
                pts.append([cx + q[0], cy + q[1], -0.02])
                pts.append([cx + q[0] * 0.86, cy + q[1] * 0.72, h])
            B.hull('stones', pts, by_normal(col, 'cobble_d' if col != 'cobble_d' else 'cobble_w'), ST)


def curb(B, pts_line, seed):
    """Meio-fio: pedras compridas ao longo de uma linha (lista de pontos 2D)."""
    g = np.random.default_rng(seed)
    P = [np.array(p, float) for p in pts_line]
    for a, b in zip(P[:-1], P[1:]):
        d = b - a
        L = np.linalg.norm(d)
        n = max(1, int(round(L / 0.5)))
        t = d / L
        nn = np.array([-t[1], t[0]])
        for k in range(n):
            p0 = a + d * (k / n) + t * 0.015
            p1 = a + d * ((k + 1) / n) - t * 0.015
            h = 0.07 + g.uniform(0, 0.015)
            pts = [[*(p + nn * s * 0.07), z] for p in (p0, p1) for s in (-1, 1) for z in (-0.02, h)]
            B.hull('curb', pts, by_normal('stone_l', 'stone_d'), ST)


def tile_cobble(kind):
    """Plaza: tudo de pedra. Edge: pedra na metade de trás (-> norte no jogo). Corner: só o quarto de trás-esquerda.
    EdgeRoad: borda com a abertura da rua. Road: faixa de 1,5 m no meio."""
    B = Builder()
    E = -0.12
    inside = {
        'Plaza': lambda x, y: True,
        'Edge': lambda x, y: y > E,
        'Corner': lambda x, y: y > E and x < -E,
        'EdgeRoad': lambda x, y: y > E or abs(x) < 0.78,
        'Road': lambda x, y: abs(x) < 0.78,
    }[kind]
    seed = {'Plaza': 121, 'Edge': 122, 'Corner': 123, 'EdgeRoad': 124, 'Road': 125}[kind]
    near = lambda x, y: any(inside(x + dx, y + dy) for dx, dy in ((0, 0), (0.1, 0), (-0.1, 0), (0, 0.1), (0, -0.1)))
    cols = lambda x, y, g: ('cobble_w' if g.random() < 0.7 else 'soil_d') if near(x, y) else grass_cols(None, 0.06)(x, y, g)
    ground_grid(B, 'ground', lin(9), lin(9), cols, seed=seed, zn=0.01)
    inner = {
        'Plaza': inside,
        'Edge': lambda x, y: y > E + 0.1,
        'Corner': lambda x, y: y > E + 0.1 and x < -E - 0.1,
        'EdgeRoad': lambda x, y: y > E + 0.1 or abs(x) < 0.66,
        'Road': lambda x, y: abs(x) < 0.66,
    }[kind]
    cobbles(B, inner, seed)
    if kind == 'Edge':
        curb(B, [(-1.0, E + 0.04), (1.0, E + 0.04)], seed)
    elif kind == 'Corner':
        curb(B, [(-1.0, E + 0.04), (-E - 0.04, E + 0.04), (-E - 0.04, 1.0)], seed)
    elif kind == 'EdgeRoad':
        curb(B, [(-1.0, E + 0.04), (-0.74, E + 0.04), (-0.74, -1.0)], seed)
        curb(B, [(1.0, E + 0.04), (0.74, E + 0.04), (0.74, -1.0)], seed + 1)
    elif kind == 'Road':
        curb(B, [(-0.74, -1.0), (-0.74, 1.0)], seed)
        curb(B, [(0.74, -1.0), (0.74, 1.0)], seed + 1)
    if kind != 'Plaza':
        scatter(B, seed, 2, 2, 1, avoid=lambda x, y: near(x, y) or near(x + 0.15, y) or near(x - 0.15, y) or near(x, y + 0.15) or near(x, y - 0.15))
    return B, {}


# ------------------------------------------------------------------ partes de casas
def gable_roof(B, part, L, W, zw, pitch, over=0.42, over_end=0.32, rows=5, cols=('roof_r', 'roof_r_d'), Rz=None, t=(0, 0, 0), seed=0):
    """Telhado de duas águas com cumeeira ao longo de X local (comprimento L entre as empenas), meia largura W até a parede,
    paredes terminando em zw. Fiadas de telhas da beirada até a cumeeira. Devolve a altura da cumeeira."""
    Rz = np.eye(3) if Rz is None else Rz
    t = np.asarray(t, float)
    P = lambda p: Rz @ np.asarray(p, float) + t
    tp = math.tan(pitch)
    zr = zw + W * tp
    span = (W + over) / math.cos(pitch)
    eave_z = zw - over * tp
    rl = span / rows
    Lx = L + 2 * over_end
    dl = 0.1
    g = np.random.default_rng(seed)
    for side in (-1, 1):
        up = np.array([0, -side * math.cos(pitch), math.sin(pitch)])
        n = np.array([0, side * math.sin(pitch), math.cos(pitch)])
        up2 = up * math.cos(dl) - n * math.sin(dl)
        n2 = n * math.cos(dl) + up * math.sin(dl)
        eave = np.array([0, side * (W + over), eave_z])
        for i in range(rows):
            s = (i + 0.5) * rl
            c = eave + up * s + n * 0.07
            col = cols[(i + (side > 0)) % 2] if g.random() < 0.85 else cols[0]
            cbox(B, part, P(c), (Lx, rl + 0.09, 0.09), by_normal(col, cols[1], cols[1], thr=0.3), R=Rz @ np.column_stack([X, up2, n2]), ch=0.012)
        # tábua da beirada na empena
        for sx in (-1, 1):
            a = np.array([sx * (L / 2 + over_end - 0.02), side * (W + over), eave_z + 0.06])
            b = np.array([sx * (L / 2 + over_end - 0.02), 0, zr + 0.1])
            tube(B, part + '_trim', [P(a), P(b)], [0.05, 0.05], 'beam', n=4, p=2)
    cbox(B, part + '_ridge', P((0, 0, zr + 0.1)), (Lx + 0.06, 0.2, 0.2), by_normal(cols[1], cols[1]), R=Rz @ rx(math.pi / 4), ch=0.02)
    return zr


def gable_wall(B, part, x, W, zw, zr, thick=0.12, col='plaster', Rz=None, t=(0, 0, 0)):
    Rz = np.eye(3) if Rz is None else Rz
    t = np.asarray(t, float)
    tri = [(-W, zw), (W, zw), (0.0, zr)]
    pts = [Rz @ np.array([x + dx, y, z]) + t for dx in (-thick / 2, thick / 2) for (y, z) in tri]
    B.hull(part, pts, col, ST)


def window(B, F, R, a, c, w=0.62, h=0.78, glow=True, shut=None, box=False, seed=0):
    cbox(B, 'win', F(a, 0.03, c), (w + 0.16, 0.08, h + 0.16), 'beam', R=R, ch=0.015)
    cbox(B, 'glass', F(a, 0.05, c), (w, 0.04, h), 'glow_window' if glow else 'dark', R=R)
    cbox(B, 'win', F(a, 0.08, c), (0.05, 0.03, h), 'beam', R=R)
    cbox(B, 'win', F(a, 0.08, c + h * 0.08), (w, 0.03, 0.05), 'beam', R=R)
    cbox(B, 'win', F(a, 0.08, c - h / 2 - 0.1), (w + 0.26, 0.17, 0.07), by_normal('stone_l', 'stone_d'), R=R)
    if shut:
        sw = w / 2 + 0.02
        for s in (-1, 1):
            Rs = R @ rz(s * 0.22)
            cbox(B, 'shutter', F(a + s * (w / 2 + 0.1 + sw / 2), 0.07 + 0.05, c), (sw, 0.04, h + 0.06), shut, R=Rs)
            for k in (-1, 1):
                cbox(B, 'shutter', F(a + s * (w / 2 + 0.1 + sw / 2), 0.1 + 0.05, c + k * h * 0.26), (sw * 0.86, 0.02, 0.05), 'wood_d', R=Rs)
    if box:
        g = np.random.default_rng(seed)
        cbox(B, 'fbox', F(a, 0.2, c - h / 2 - 0.25), (w + 0.2, 0.22, 0.17), by_normal('wood_l', 'wood'), R=R)
        cbox(B, 'fbox', F(a, 0.2, c - h / 2 - 0.16), (w + 0.12, 0.16, 0.02), 'soil_d', R=R)
        for k in range(5):
            aa = a - w / 2 + (k + 0.5) * (w / 5) + g.uniform(-0.03, 0.03)
            leafy(B, 'fbox', F(aa, 0.2 + g.uniform(-0.04, 0.04), c - h / 2 - 0.1), (0.07, 0.07, 0.06), seed + k)
            flower(B, F(aa + 0.03, 0.18 + g.uniform(-0.05, 0.05), c - h / 2 - 0.04 + g.uniform(0, 0.05)), FLORES[(seed + k) % 4], 0.9, seed=seed + 7 * k)


def door(B, F, R, a, z0, w=0.92, h=1.8, col='wood', step=True):
    cbox(B, 'door', F(a, 0.05, z0 + h / 2 + 0.04), (w + 0.2, 0.1, h + 0.14), 'beam', R=R)
    cbox(B, 'door', F(a, 0.08, z0 + h / 2), (w, 0.06, h), by_normal(col, col), R=R)
    for k in (-1, 1):
        cbox(B, 'door', F(a + k * w / 6, 0.115, z0 + h / 2), (0.025, 0.02, h - 0.06), 'wood_d', R=R)
    for z in (z0 + 0.32, z0 + h - 0.32):
        cbox(B, 'door', F(a - w * 0.18, 0.12, z), (w * 0.6, 0.02, 0.06), 'iron', R=R)
    cbox(B, 'door', F(a + w * 0.34, 0.13, z0 + h * 0.5), (0.05, 0.05, 0.1), 'iron_l', R=R)
    if step:
        cbox(B, 'step', F(a, 0.3, z0 / 2), (w + 0.4, 0.5, z0), by_normal('stone_l', 'stone_d'), R=R, ch=0.02)


def timber_panel(B, F, R, a0, a1, z0, z1, kind='x', b=0.035):
    """Vigas aparentes de um painel de enxaimel: 'x' (cruz), '/' ou '\\'."""
    def beam(p, q):
        p, q = np.asarray(p, float), np.asarray(q, float)
        d = q - p
        L = math.hypot(d[0], d[1])
        ang = math.atan2(d[1], d[0])
        cbox(B, 'beams', F((p[0] + q[0]) / 2, b, (p[1] + q[1]) / 2), (L, 0.06, 0.11), 'beam', R=R @ ry(-ang))
    if kind in ('x', '/'):
        beam((a0, z0), (a1, z1))
    if kind in ('x', '\\'):
        beam((a0, z1), (a1, z0))


def chimney(B, x, y, z0, z1, s=0.52, col='stone'):
    cbox(B, 'chimney', (x, y, (z0 + z1) / 2), (s, s, z1 - z0), by_normal(col + '_l' if col == 'stone' else col, col), ch=0.02)
    for k in range(int((z1 - z0) / 0.32)):
        z = z0 + 0.16 + k * 0.32
        if z < z1 - 0.3:
            cbox(B, 'chimney', (x + (0.01 if k % 2 else -0.01), y, z), (s + 0.025, s + 0.025, 0.035), 'stone_d')
    cbox(B, 'chimney', (x, y, z1 + 0.06), (s + 0.12, s + 0.12, 0.12), by_normal('stone_l', 'stone_d'), ch=0.02)
    cbox(B, 'chimney', (x, y, z1 + 0.125), (s - 0.14, s - 0.14, 0.02), 'dark')


def stone_base(B, hx, hy, h=0.4, col='stone'):
    cbox(B, 'base', (0, 0, h / 2), (2 * hx, 2 * hy, h), by_normal(col + '_l', col), ch=0.03)
    g = np.random.default_rng(int(hx * 100 + hy))
    for side in range(4):
        for k in range(int(2 * (hx if side < 2 else hy) / 0.55)):
            u = -(hx if side < 2 else hy) + 0.3 + k * 0.55
            if side < 2:
                p = (u, (-1 if side == 0 else 1) * (hy + 0.005), h * 0.5)
                R = np.eye(3)
            else:
                p = ((-1 if side == 2 else 1) * (hx + 0.005), u, h * 0.5)
                R = rz(math.pi / 2)
            if g.random() < 0.55:
                cbox(B, 'base', p, (0.5, 0.02, h * 0.42), 'stone_d' if g.random() < 0.6 else 'stone_w', R=R)


# ------------------------------------------------------------------ casas
def house_01():
    """Casa de enxaimel térrea com sótão: base de pedra, reboco creme, vigas escuras, telhado vermelho."""
    B = Builder()
    hx, hy, zb, zw = 2.0, 1.8, 0.4, 2.85
    stone_base(B, hx + 0.15, hy + 0.15, zb)
    cbox(B, 'walls', (0, 0, (zb + zw) / 2), (2 * hx, 2 * hy, zw - zb), 'plaster')
    for sx in (-1, 1):
        for sy in (-1, 1):
            cbox(B, 'beams', (sx * (hx - 0.06), sy * (hy - 0.06), (zb + zw) / 2), (0.2, 0.2, zw - zb), 'beam', ch=0.015)
    for (F, R, half) in (wall_frame((0, -hy, 0), X, -Y) + (hx,), wall_frame((0, hy, 0), -X, Y) + (hx,),
                         wall_frame((hx, 0, 0), Y, X) + (hy,), wall_frame((-hx, 0, 0), -Y, -X) + (hy,)):
        cbox(B, 'beams', F(0, 0.035, zb + 0.1), (2 * half, 0.07, 0.16), 'beam', R=R)
        cbox(B, 'beams', F(0, 0.035, zw - 0.08), (2 * half, 0.07, 0.16), 'beam', R=R)
    F, R = wall_frame((0, -hy, 0), X, -Y)
    door(B, F, R, 0, zb + 0.08, 0.92, 1.85)
    for s in (-1, 1):
        cbox(B, 'beams', F(s * 0.62, 0.035, (zb + zw) / 2), (0.14, 0.07, zw - zb), 'beam', R=R)
        window(B, F, R, s * 1.3, 1.62, shut='cloth_b' if s < 0 else 'cloth_g', box=s > 0, seed=11)
        timber_panel(B, F, R, s * 0.72, s * 1.88, zb + 0.18, 1.08, 'x')
    for (F, R) in (wall_frame((hx, 0, 0), Y, X), wall_frame((-hx, 0, 0), -Y, -X)):
        window(B, F, R, 0, 1.62, shut='cloth_b')
        for s in (-1, 1):
            timber_panel(B, F, R, s * 0.55, s * 1.6, zb + 0.18, zw - 0.18, '/' if s > 0 else '\\')
    F, R = wall_frame((0, hy, 0), -X, Y)
    for s in (-1, 1):
        window(B, F, R, s * 0.9, 1.62, glow=s > 0)
    zr = gable_roof(B, 'roof', 2 * hx, hy, zw, math.radians(40), rows=5, seed=3)
    for sx in (-1, 1):
        gable_wall(B, 'gable', sx * (hx - 0.05), hy, zw, zr - 0.05)
        Fg, Rg = wall_frame((sx * hx, 0, 0), np.array([0, -sx, 0]), np.array([sx, 0, 0]))
        cbox(B, 'beams', Fg(0, 0.04, (zw + zr) / 2 - 0.1), (0.12, 0.06, zr - zw - 0.25), 'beam', R=Rg)
        timber_panel(B, Fg, Rg, -0.95, 0, zw + 0.05, zw + 0.8, '/', b=0.045)
        timber_panel(B, Fg, Rg, 0, 0.95, zw + 0.05, zw + 0.8, '\\', b=0.045)
        window(B, Fg, Rg, 0.5 * sx, zw + 0.55, w=0.36, h=0.42)
    chimney(B, 1.15, 0.7, zw + 0.6, zr + 0.75)
    cbox(B, 'lantern', (0.72, -hy - 0.12, 2.25), (0.06, 0.24, 0.06), 'iron')
    lantern(B, (0.72, -hy - 0.25, 2.02), 0.75)
    return B, {'lights': [{'pos': [0, -hy - 0.8, 1.6], 'color': '#ffcf7a', 'range': 4.5}], 'footprint': [4.3, 4.1]}


def house_02():
    """Sobrado: térreo de pedra com vitrine, andar de cima em balanço com enxaimel, telhado azul com a empena para a frente."""
    B = Builder()
    hx, hy = 1.8, 2.1
    z1, z2 = 2.35, 4.15
    J = 0.16
    cbox(B, 'base', (0, 0, 0.12), (2 * hx + 0.25, 2 * hy + 0.25, 0.24), by_normal('stone_l', 'stone_d'), ch=0.03)
    cbox(B, 'walls', (0, 0, (0.2 + z1) / 2), (2 * hx, 2 * hy, z1 - 0.2), 'stone')
    g = np.random.default_rng(7)
    for (F, R, half) in (wall_frame((0, -hy, 0), X, -Y) + (hx,), wall_frame((hx, 0, 0), Y, X) + (hy,), wall_frame((-hx, 0, 0), -Y, -X) + (hy,)):
        for j in range(6):
            z = 0.32 + j * 0.34
            off = 0.0 if j % 2 else 0.27
            a = -half + off
            while a < half - 0.1:
                L = g.uniform(0.42, 0.62)
                b0, b1 = max(-half + 0.02, a), min(half - 0.02, a + L - 0.04)
                if b1 - b0 > 0.15:
                    cbox(B, 'blocks', F((b0 + b1) / 2, 0.012, z), (b1 - b0, 0.04, 0.29), 'stone_l' if g.random() < 0.3 else ('stone' if g.random() < 0.6 else 'stone_d'), R=R)
                a += L
    # andar de cima em balanço
    cbox(B, 'jetty', (0, -J / 2, z1 + 0.05), (2 * hx + 2 * J + 0.04, 2 * hy + J + 0.04, 0.16), 'beam', ch=0.015)
    for k in range(5):
        cbox(B, 'jetty', (-hx + 0.35 + k * (2 * hx - 0.7) / 4, -hy - J / 2, z1 - 0.1), (0.12, J + 0.1, 0.12), 'beam_l', ch=0.01)
    ux, uy0, uy1 = hx + J, -hy - J, hy
    cbox(B, 'walls', (0, (uy0 + uy1) / 2, (z1 + z2) / 2 + 0.07), (2 * ux, uy1 - uy0, z2 - z1 - 0.06), 'plaster')
    for sx in (-1, 1):
        for y in (uy0, uy1):
            cbox(B, 'beams', (sx * (ux - 0.06), y + (0.06 if y < 0 else -0.06), (z1 + z2) / 2 + 0.07), (0.18, 0.18, z2 - z1 - 0.06), 'beam', ch=0.012)
    F, R = wall_frame((0, uy0, 0), X, -Y)
    cbox(B, 'beams', F(0, 0.035, z2 - 0.06), (2 * ux, 0.07, 0.14), 'beam', R=R)
    for s in (-1, 1):
        window(B, F, R, s * 0.92, (z1 + z2) / 2 + 0.12, w=0.58, h=0.74, shut='cloth_r', box=True, seed=21 + s)
        timber_panel(B, F, R, s * 0.08, s * 0.42, z1 + 0.2, z2 - 0.15, '/' if s > 0 else '\\')
    cbox(B, 'beams', F(0, 0.035, (z1 + z2) / 2), (0.12, 0.07, z2 - z1), 'beam', R=R)
    for (F2, R2, half) in (wall_frame((ux, 0, 0), Y, X) + (hy,), wall_frame((-ux, 0, 0), -Y, -X) + (hy,)):
        window(B, F2, R2, 0, (z1 + z2) / 2 + 0.12, w=0.5, h=0.66)
        for s in (-1, 1):
            timber_panel(B, F2, R2, s * 0.5, s * 1.85, z1 + 0.2, z2 - 0.15, 'x')
    # térreo: porta e vitrine com toldo
    F, R = wall_frame((0, -hy, 0), X, -Y)
    door(B, F, R, -0.95, 0.24, 0.88, 1.8, col='cloth_g')
    cbox(B, 'shop', F(0.55, 0.04, 1.22), (1.6, 0.08, 1.18), 'beam', R=R, ch=0.015)
    cbox(B, 'glass', F(0.55, 0.07, 1.25), (1.4, 0.04, 0.98), 'glow_window', R=R)
    for k in (-1, 0, 1):
        cbox(B, 'shop', F(0.55 + k * 0.47, 0.1, 1.25), (0.05, 0.03, 0.98), 'beam', R=R)
    cbox(B, 'shop', F(0.55, 0.12, 0.6), (1.75, 0.2, 0.08), by_normal('stone_l', 'stone_d'), R=R)
    for k in range(6):
        y0, y1 = 0.12, 0.72
        aa = -0.25 + k * 0.32
        pts = [F(aa, y0, 2.0), F(aa + 0.32, y0, 2.0), F(aa, y1, 1.72), F(aa + 0.32, y1, 1.72)]
        pts += [p - np.array([0, 0, 0.04]) for p in pts]
        B.hull('awning', pts, 'cloth_y' if k % 2 else 'cloth_w', ST)
        B.hull('awning', [F(aa, y1, 1.72), F(aa + 0.32, y1, 1.72), F(aa + 0.16, y1 + 0.02, 1.56), F(aa, y1 - 0.02, 1.72), F(aa + 0.32, y1 - 0.02, 1.72)],
               'cloth_y' if k % 2 else 'cloth_w', ST)
    # placa pendurada
    cbox(B, 'sign', F(-1.75, 0.35, 2.25), (0.05, 0.62, 0.05), 'iron', R=R)
    cbox(B, 'sign', F(-1.75, 0.5, 1.95), (0.06, 0.5, 0.42), by_normal('wood_l', 'wood'), R=R, ch=0.02)
    hit = B.cast(['sign'], F(-2.4, 0.5, 1.95), np.array([1.0, 0, 0]))
    if hit is not None:
        B.decal('sign_d', ['sign'], hit, [(x * 0.7, y * 0.9) for x, y in poly_circle(0.14, 8)], 'gold', offset=0.003)
    # telhado com cumeeira ao longo de Y (empena para a frente)
    Rz = rz(math.pi / 2)
    zr = gable_roof(B, 'roof', uy1 - uy0, ux, z2, math.radians(47), over=0.38, over_end=0.28, rows=6, cols=('roof_b', 'roof_b_d'), Rz=Rz,
                    t=(0, (uy0 + uy1) / 2, 0), seed=5)
    for y in (uy0 + 0.05, uy1 - 0.05):
        gable_wall(B, 'gable', y, ux, z2, zr - 0.05, Rz=Rz)
    Fg, Rg = wall_frame((0, uy0, 0), X, -Y)
    cbox(B, 'beams', Fg(0, 0.04, z2 + 0.04), (2 * ux, 0.07, 0.12), 'beam', R=Rg)
    timber_panel(B, Fg, Rg, -ux + 0.15, -0.35, z2 + 0.1, z2 + 1.1, '/', b=0.05)
    timber_panel(B, Fg, Rg, 0.35, ux - 0.15, z2 + 0.1, z2 + 1.1, '\\', b=0.05)
    hit = B.cast(['gable'], Fg(0, 1.0, z2 + 1.05), Y)
    cbox(B, 'win', Fg(0, 0.05, z2 + 1.05), (0.56, 0.06, 0.56), 'beam', R=Rg @ ry(math.pi / 4))
    cbox(B, 'glass', Fg(0, 0.08, z2 + 1.05), (0.4, 0.04, 0.4), 'glow_window', R=Rg @ ry(math.pi / 4))
    chimney(B, hx - 0.05, 0.9, 1.0, zr + 0.55, s=0.5)
    return B, {'lights': [{'pos': [0.5, -hy - 0.9, 1.4], 'color': '#ffcf7a', 'range': 4.5}], 'footprint': [4.3, 4.9]}


def tavern():
    """Taverna comprida de dois andares: varanda coberta na porta, placa com a caneca, duas chaminés e trapeiras."""
    B = Builder()
    hx, hy = 3.5, 2.2
    z1, z2 = 2.4, 4.3
    stone_base(B, hx + 0.15, hy + 0.15, 0.35)
    cbox(B, 'walls', (0, 0, (0.35 + z1) / 2), (2 * hx, 2 * hy, z1 - 0.35), 'stone')
    cbox(B, 'walls', (0, 0, (z1 + z2) / 2), (2 * hx, 2 * hy, z2 - z1), 'plaster')
    for sx in (-1, 1):
        for sy in (-1, 1):
            cbox(B, 'beams', (sx * (hx - 0.07), sy * (hy - 0.07), (z1 + z2) / 2), (0.2, 0.2, z2 - z1), 'beam', ch=0.015)
    for (F, R, half) in (wall_frame((0, -hy, 0), X, -Y) + (hx,), wall_frame((0, hy, 0), -X, Y) + (hx,),
                         wall_frame((hx, 0, 0), Y, X) + (hy,), wall_frame((-hx, 0, 0), -Y, -X) + (hy,)):
        cbox(B, 'beams', F(0, 0.04, z1 + 0.04), (2 * half + 0.02, 0.08, 0.18), 'beam', R=R)
        cbox(B, 'beams', F(0, 0.035, z2 - 0.08), (2 * half, 0.07, 0.16), 'beam', R=R)
        g = np.random.default_rng(int(half * 10))
        for k in range(int(2 * half / 0.62)):
            a = -half + 0.35 + k * 0.62
            if g.random() < 0.5:
                cbox(B, 'blocks', F(a, 0.012, 0.35 + g.uniform(0.25, 1.7)), (0.5, 0.04, 0.28), 'stone_d' if g.random() < 0.5 else 'stone_l', R=R)
    F, R = wall_frame((0, -hy, 0), X, -Y)
    door(B, F, R, 0, 0.35, 1.05, 1.85, col='wood_d')
    for s in (-1, 1):
        for a in (1.25, 2.55):
            window(B, F, R, s * a, 1.45, w=0.7, h=0.8)
        for a in (1.0, 2.5):
            window(B, F, R, s * a, (z1 + z2) / 2 + 0.1, w=0.56, h=0.7, shut='cloth_r', box=a > 2, seed=31 + int(a * s))
        for a in (0.35, 1.75):
            timber_panel(B, F, R, s * a, s * (a + 0.45 if a > 1 else a + 0.35), z1 + 0.25, z2 - 0.2, 'x')
    cbox(B, 'beams', F(0, 0.04, (z1 + z2) / 2), (0.16, 0.08, z2 - z1), 'beam', R=R)
    for (F2, R2) in (wall_frame((hx, 0, 0), Y, X), wall_frame((-hx, 0, 0), -Y, -X)):
        window(B, F2, R2, 0, 1.45, w=0.6, h=0.75)
        window(B, F2, R2, -0.9, (z1 + z2) / 2 + 0.1, w=0.5, h=0.66)
        timber_panel(B, F2, R2, 0.3, 1.9, z1 + 0.25, z2 - 0.2, 'x')
    F, R = wall_frame((0, hy, 0), -X, Y)
    for a in (-2.2, 0, 2.2):
        window(B, F, R, a, (z1 + z2) / 2 + 0.1, w=0.56, h=0.7, glow=a != 0)
    zr = gable_roof(B, 'roof', 2 * hx, hy, z2, math.radians(38), over=0.45, over_end=0.32, rows=6, cols=('roof_r', 'roof_r_d'), seed=9)
    for sx in (-1, 1):
        gable_wall(B, 'gable', sx * (hx - 0.05), hy, z2, zr - 0.05)
        Fg, Rg = wall_frame((sx * hx, 0, 0), np.array([0, -sx, 0]), np.array([sx, 0, 0]))
        cbox(B, 'beams', Fg(0, 0.04, (z2 + zr) / 2 - 0.1), (0.12, 0.06, zr - z2 - 0.25), 'beam', R=Rg)
        timber_panel(B, Fg, Rg, -1.2, -0.1, z2 + 0.05, z2 + 0.85, '/', b=0.045)
        timber_panel(B, Fg, Rg, 0.1, 1.2, z2 + 0.05, z2 + 0.85, '\\', b=0.045)
    # trapeiras na água da frente
    tp = math.tan(math.radians(38))
    for xd in (-1.6, 1.6):
        yf = -hy + 0.55
        zf = z2 - 0.1
        cbox(B, 'dormer', (xd, yf - 0.05, zf + 0.5), (0.9, 0.7, 1.0), 'plaster')
        window(B, *wall_frame((xd, yf - 0.4, 0), X, -Y), 0, zf + 0.55, w=0.46, h=0.5)
        cbox(B, 'dormer', (xd, yf - 0.05, zf + 1.04), (1.0, 0.8, 0.1), 'beam')
        gable_roof(B, 'droof', 0.8, 0.45, zf + 1.04, math.radians(45), over=0.12, over_end=0.12, rows=2, Rz=rz(math.pi / 2), t=(xd, yf, 0), seed=int(xd * 10) + 20)
    for x in (-2.3, 2.6):
        chimney(B, x, 0.9, z2 + 0.4, zr + 0.6, s=0.56)
    # varanda coberta na porta
    pr = 0.95
    for sx in (-1, 1):
        cbox(B, 'porch', (sx * 1.0, -hy - pr + 0.08, 1.4), (0.14, 0.14, 2.1), by_normal('wood_l', 'wood'), ch=0.02)
        tube(B, 'porch', [[sx * 1.0, -hy - pr + 0.08, 1.95], [sx * 0.75, -hy - 0.02, 2.35]], [0.04, 0.04], 'wood_d', n=4)
    cbox(B, 'porch', (0, -hy - pr + 0.08, 2.45), (2.3, 0.14, 0.12), 'beam', ch=0.012)
    for k in range(4):
        aa = -1.15 + k * 0.575
        pts = [(aa, -hy - 0.02, 2.62), (aa + 0.575, -hy - 0.02, 2.62), (aa, -hy - pr - 0.12, 2.38), (aa + 0.575, -hy - pr - 0.12, 2.38)]
        pts += [(p[0], p[1], p[2] + 0.08) for p in pts]
        B.hull('porch_roof', pts, by_normal('shingle' if k % 2 else 'shingle_d', 'shingle_d'), ST)
    cbox(B, 'porch', (0, -hy - 0.45, 0.23), (2.4, 0.9, 0.06), by_normal('wood_l', 'wood'))
    # placa da taverna com a caneca
    cbox(B, 'sign', (1.55, -hy - 0.4, 2.85), (0.06, 0.8, 0.06), 'iron')
    cbox(B, 'sign', (1.55, -hy - 0.62, 2.45), (0.08, 0.66, 0.56), by_normal('wood_l', 'wood_d'), ch=0.03)
    for sx in (-1, 1):
        hit = B.cast(['sign'], (1.55 + sx * 0.6, -hy - 0.62, 2.45), np.array([-sx, 0, 0.0]))
        if hit is not None:
            B.decal('sign_d', ['sign'], hit, [(-0.12, -0.15), (0.1, -0.15), (0.1, 0.13), (-0.12, 0.13)], 'gold', offset=0.003, up=Z)
            B.decal('sign_d', ['sign'], hit, [(-0.1, 0.13), (0.08, 0.13), (0.07, 0.19), (-0.09, 0.19)], 'cloth_w', offset=0.004, up=Z)
    # barris e banco na frente
    for (x, y, s) in ((-1.55, -hy - 0.45, 1.0), (-2.05, -hy - 0.4, 0.92)):
        barrel(B, (x, y, 0.0), s)
    barrel(B, (-1.8, -hy - 0.43, 0.84), 0.85, lying=False)
    bench(B, (2.4, -hy - 0.5, 0), 0.0)
    return B, {'lights': [{'pos': [0, -hy - 1.0, 2.0], 'color': '#ffcf7a', 'range': 5.5}, {'pos': [-2.6, -hy - 0.8, 1.4], 'color': '#ffcf7a', 'range': 4}],
               'footprint': [7.3, 5.6]}


def blacksmith():
    """Ferraria aberta: forja de pedra com brasa, chaminé, telhado de tábuas em pilares, bigorna, tina, rebolo e armas."""
    B = Builder()
    hx, hy = 2.4, 2.0
    cbox(B, 'floor', (0, 0, 0.1), (2 * hx + 0.2, 2 * hy + 0.2, 0.2), by_normal('cobble_l', 'stone_d'), ch=0.03)
    cbox(B, 'floor', (0.2, -hy - 0.75, 0.06), (2 * hx - 0.2, 1.5, 0.12), by_normal('cobble', 'stone_d'), ch=0.03)
    g = np.random.default_rng(55)
    for k in range(18):
        x, y = g.uniform(-hx + 0.3, hx - 0.3), g.uniform(-hy + 0.3, hy - 0.6)
        cbox(B, 'floor', (x, y, 0.205), (g.uniform(0.3, 0.5), g.uniform(0.25, 0.4), 0.012), 'cobble_d' if k % 2 else 'cobble', R=rz(g.uniform(-0.2, 0.2)))
    # parede do fundo e meia parede lateral
    cbox(B, 'wall', (0, hy - 0.2, 1.55), (2 * hx, 0.4, 2.7), by_normal('stone_l', 'stone'))
    for j in range(7):
        z = 0.35 + j * 0.37
        a = -hx + (0.0 if j % 2 else 0.3)
        while a < hx - 0.1:
            L = g.uniform(0.45, 0.7)
            b0, b1 = max(-hx + 0.02, a), min(hx - 0.02, a + L - 0.04)
            if b1 - b0 > 0.15:
                cbox(B, 'blocks', ((b0 + b1) / 2, hy - 0.41, z), (b1 - b0, 0.04, 0.31), 'stone_l' if g.random() < 0.3 else ('stone' if g.random() < 0.6 else 'stone_d'))
            a += L
    cbox(B, 'wall', (-hx + 0.2, 0.2, 0.75), (0.4, 2 * hy - 0.4, 1.1), by_normal('stone_l', 'stone'), ch=0.02)
    # forja
    fx, fy = -0.9, hy - 0.95
    cbox(B, 'forge', (fx, fy, 0.55), (1.6, 1.1, 0.75), by_normal('stone_l', 'stone_d'), ch=0.03)
    cbox(B, 'forge', (fx, fy, 0.95), (1.75, 1.2, 0.08), 'stone_d', ch=0.02)
    cbox(B, 'coals', (fx, fy - 0.05, 0.99), (1.2, 0.75, 0.04), 'glow_fire')
    for k in range(9):
        gomo(B, 'coals', (fx + g.uniform(-0.5, 0.5), fy - 0.05 + g.uniform(-0.3, 0.3), 1.02), (0.07, 0.06, 0.04), 'dark' if k % 3 else 'glow_fire', ST, seed=k)
    B.hull('hood', [[fx + sx * 0.85, fy + sy * 0.6, 1.75] for sx in (-1, 1) for sy in (-1, 1)] + [[fx + sx * 0.35, fy + 0.2 + sy * 0.3, 2.6] for sx in (-1, 1) for sy in (-1, 1)],
           by_normal('stone_l', 'stone_d'), ST)
    cbox(B, 'hood', (fx, fy - 0.02, 1.72), (1.8, 1.25, 0.1), 'stone_d', ch=0.02)
    for sx in (-1, 1):
        cbox(B, 'hood', (fx + sx * 0.82, fy - 0.5, 1.35), (0.14, 0.14, 0.75), 'stone_d')
    chimney(B, fx, fy + 0.25, 2.6, 5.5, s=0.62)
    # fole
    B.hull('bellows', [[fx + 1.05 + dx, fy - 0.1 + dy, 0.75 + dz] for dx in (-0.25, 0.25) for dy in (-0.22, 0.22) for dz in (0, 0.18)]
           + [[fx + 0.85, fy - 0.1, 0.84]], by_normal('wood_l', 'shingle_d'), ST)
    # pilares e telhado de tábuas
    for sx in (-1, 1):
        cbox(B, 'posts', (sx * (hx - 0.12), -hy + 0.15, 1.6), (0.2, 0.2, 2.8), by_normal('wood_l', 'wood'), ch=0.02)
        tube(B, 'posts', [[sx * (hx - 0.12), -hy + 0.15, 2.4], [sx * (hx - 0.6), -hy + 0.15, 2.92]], [0.05, 0.05], 'wood_d', n=4)
    cbox(B, 'posts', (0, -hy + 0.15, 3.0), (2 * hx + 0.1, 0.18, 0.18), 'beam', ch=0.015)
    gable_roof(B, 'roof', 2 * hx, hy, 2.95, math.radians(30), over=0.4, over_end=0.25, rows=4, cols=('shingle', 'shingle_d'), seed=12)
    zr = 2.95 + hy * math.tan(math.radians(30))
    for sx in (-1, 1):
        gable_wall(B, 'gable', sx * (hx - 0.04), hy, 2.95, zr - 0.04, col='wood_d')
    # bigorna no toco
    ax, ay = 0.55, -hy - 0.7
    ngon(B, 'anvil', (ax, ay, 0.12), 0.3, 0.53, 8, by_normal('wood_l', 'bark'), rot=0.2)
    cbox(B, 'anvil', (ax, ay, 0.72), (0.34, 0.24, 0.12), 'iron', ch=0.02)
    cbox(B, 'anvil', (ax, ay, 0.85), (0.24, 0.16, 0.16), 'iron', ch=0.02)
    B.hull('anvil', [[ax + dx, ay + dy, 0.92 + dz] for dx in (-0.36, 0.3) for dy in (-0.13, 0.13) for dz in (0, 0.12)] + [[ax - 0.62, ay, 0.98], [ax - 0.62, ay, 1.02]],
           by_normal('iron_l', 'iron'), ST)
    tube(B, 'tools', [[ax + 0.15, ay + 0.05, 1.05], [ax + 0.45, ay + 0.2, 1.07]], [0.02, 0.02], 'wood', n=4)
    cbox(B, 'tools', (ax + 0.12, ay + 0.04, 1.08), (0.1, 0.06, 0.06), 'iron_l')
    # tina de água
    tx, ty = -0.9, -hy - 0.75
    cbox(B, 'trough', (tx, ty, 0.37), (1.2, 0.6, 0.5), by_normal('wood_l', 'wood_d'), ch=0.03)
    cbox(B, 'trough', (tx, ty, 0.58), (1.08, 0.48, 0.04), 'water_d')
    for x in (tx - 0.5, tx + 0.5):
        cbox(B, 'trough', (x, ty, 0.37), (0.05, 0.64, 0.52), 'iron')
    # rebolo
    gx, gy = 1.75, -hy - 0.85
    for sy in (-1, 1):
        cbox(B, 'grind', (gx, gy + sy * 0.2, 0.47), (0.1, 0.08, 0.7), 'wood_d')
    ngon(B, 'grind', (gx, gy - 0.1, 0.67), 0.36, 0.2, 10, by_normal('stone_l', 'stone'), R=rx(math.pi / 2))
    cbox(B, 'grind', (gx, gy, 0.67), (0.06, 0.5, 0.06), 'iron')
    # suporte de armas na parede
    for k in range(4):
        x = 0.5 + k * 0.35
        tube(B, 'weapons', [[x, hy - 0.48, 0.3], [x + 0.06, hy - 0.5, 1.55]], [0.03, 0.025], 'iron_l', n=4)
        B.hull('weapons', [[x + 0.06, hy - 0.5, 1.55], [x + 0.12, hy - 0.5, 1.52], [x, hy - 0.5, 1.52], [x + 0.06, hy - 0.5, 1.75], [x + 0.06, hy - 0.47, 1.6], [x + 0.06, hy - 0.53, 1.6]],
               'iron_l', ST)
        cbox(B, 'weapons', (x + 0.02, hy - 0.5, 1.4), (0.22, 0.05, 0.04), 'gold_d')
    cbox(B, 'weapons', (1.05, hy - 0.46, 1.0), (1.5, 0.06, 0.08), 'wood_d')
    for k, (x, col) in enumerate(((1.3, 'cloth_r'), (1.85, 'cloth_b'))):
        ngon(B, 'shield', (x, hy - 0.42, 2.0), 0.3, 0.06, 8, by_normal(col, col), R=rx(math.pi / 2), rot=math.pi / 8)
        ngon(B, 'shield', (x, hy - 0.47, 2.0), 0.08, 0.04, 6, 'iron_l', R=rx(math.pi / 2))
    # carvão
    for k in range(10):
        gomo(B, 'coal', (-1.9 + g.uniform(-0.2, 0.25), -0.6 + g.uniform(-0.35, 0.35), 0.24 + g.uniform(0, 0.1)), (0.12, 0.1, 0.08), 'dark', ST, seed=40 + k)
    return B, {'lights': [{'pos': [fx, fy - 0.2, 1.3], 'color': '#ff8a2a', 'range': 6.5}], 'footprint': [5.0, 5.9]}


# ------------------------------------------------------------------ praça
def fountain():
    """Chafariz octogonal de dois pratos com água caindo e moedas no fundo."""
    B = Builder()
    n = 8
    ngon(B, 'step', (0, 0, 0), 2.05, 0.14, n, by_normal('cobble_l', 'stone_d'), rot=math.pi / 8)
    R0, R1, H = 1.62, 1.86, 0.62
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n + math.pi / 8, 2 * math.pi * (k + 1) / n + math.pi / 8
        pts = [[r * math.cos(a), r * math.sin(a), z] for r in (R0, R1) for a in (a0, a1) for z in (0.1, H)]
        B.hull('basin', pts, by_normal('stone_l', 'stone'), ST)
        pts = [[r * math.cos(a), r * math.sin(a), z] for r in (R0 - 0.06, R1 + 0.06) for a in (a0, a1) for z in (H, H + 0.1)]
        B.hull('rim', pts, by_normal('stone_l', 'stone_d'), ST)
    ngon(B, 'water', (0, 0, 0.1), R0 + 0.01, 0.38, n, by_normal('water', 'water_d'), rot=math.pi / 8)
    g = np.random.default_rng(8)
    for k in range(7):
        a, r = g.uniform(0, 2 * math.pi), g.uniform(0.6, 1.45)
        ngon(B, 'coins', (r * math.cos(a), r * math.sin(a), 0.48), 0.05, 0.012, 6, 'gold')
    for k in range(10):
        a, r = g.uniform(0, 2 * math.pi), g.uniform(0.55, 1.5)
        B.hull('ripple', [[r * math.cos(a) + dx, r * math.sin(a) + dy, 0.485] for dx, dy in blob(0.07, 5, k)] + [[r * math.cos(a), r * math.sin(a), 0.49]], 'foam', ST)
    ngon(B, 'column', (0, 0, 0.45), 0.3, 0.2, 8, by_normal('stone_l', 'stone_d'), rot=math.pi / 8)
    ngon(B, 'column', (0, 0, 0.6), 0.2, 1.4, 8, 'stone_l', rot=math.pi / 8)
    ring = lambda r, z, m=10: [[r * math.cos(2 * math.pi * k / m), r * math.sin(2 * math.pi * k / m), z] for k in range(m)]
    B.hull('bowl', ring(0.25, 1.05) + ring(0.95, 1.32) + ring(0.98, 1.4), by_normal('stone_l', 'stone_d'), ST)
    B.hull('bowl_w', ring(0.86, 1.36) + ring(0.86, 1.405), 'water', ST)
    B.hull('bowl', ring(0.16, 1.72) + ring(0.52, 1.92) + ring(0.55, 1.98), by_normal('stone_l', 'stone_d'), ST)
    B.hull('bowl_w', ring(0.45, 1.95) + ring(0.45, 1.99), 'water', ST)
    ngon(B, 'column', (0, 0, 1.98), 0.09, 0.28, 8, 'stone_l')
    B.hull('top', ring(0.13, 2.24, 8) + ring(0.16, 2.34, 8) + [[0, 0, 2.62]], by_normal('gold', 'gold_d'), ST)
    for k in range(6):
        a = 2 * math.pi * k / 6 + 0.3
        p = lambda r, z: [r * math.cos(a), r * math.sin(a), z]
        tube(B, 'stream', [p(0.5, 1.97), p(0.62, 1.82), p(0.72, 1.55), p(0.78, 1.38)], [0.03, 0.035, 0.035, 0.03], 'foam', n=4)
    for k in range(8):
        a = 2 * math.pi * k / 8 + 0.15
        p = lambda r, z: [r * math.cos(a), r * math.sin(a), z]
        tube(B, 'stream', [p(0.97, 1.4), p(1.12, 1.18), p(1.24, 0.82), p(1.28, 0.49)], [0.035, 0.04, 0.04, 0.035], 'foam', n=4)
        B.hull('splash', [[1.28 * math.cos(a) + dx, 1.28 * math.sin(a) + dy, 0.49] for dx, dy in poly_circle(0.09, 6)] + [p(1.28, 0.54)], 'foam', ST)
    return B, {'footprint': [4.1, 4.1]}


def well():
    B = Builder()
    n = 10
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        pts = [[r * math.cos(a), r * math.sin(a), z] for r in (0.52, 0.74) for a in (a0, a1) for z in (0, 0.72 + (0.02 if k % 2 else 0))]
        B.hull('ring', pts, by_normal('stone_l', 'stone' if k % 3 else 'stone_d'), ST)
    ngon(B, 'water', (0, 0, 0.0), 0.53, 0.45, n, 'dark')
    for sx in (-1, 1):
        cbox(B, 'posts', (sx * 0.66, 0, 1.15), (0.14, 0.14, 1.75), by_normal('wood_l', 'wood'), ch=0.015)
    cbox(B, 'posts', (0, 0, 1.6), (1.5, 0.08, 0.08), 'wood_d')
    ngon(B, 'posts', (-0.2, 0, 1.6), 0.12, 0.8, 8, by_normal('wood_l', 'wood'), R=ry(math.pi / 2))
    tube(B, 'crank', [[0.74, 0, 1.6], [0.86, 0, 1.6], [0.86, 0, 1.4], [0.96, 0, 1.4]], [0.025] * 4, 'iron', n=4)
    tube(B, 'rope', [[-0.15, 0, 1.5], [-0.15, 0, 0.98]], [0.016, 0.016], 'hay_d', n=4)
    ngon(B, 'bucket', (-0.15, 0, 0.68), 0.14, 0.24, 8, by_normal('wood_l', 'wood'), top_inset=-0.03)
    ngon(B, 'bucket', (-0.15, 0, 0.75), 0.165, 0.04, 8, 'iron')
    gable_roof(B, 'roof', 1.4, 0.5, 2.05, math.radians(38), over=0.2, over_end=0.16, rows=3, cols=('shingle', 'shingle_d'), seed=33)
    return B, {'footprint': [1.6, 1.6]}


def lamp_post():
    B = Builder()
    ngon(B, 'base', (0, 0, 0), 0.24, 0.18, 8, by_normal('stone_l', 'stone_d'), rot=math.pi / 8)
    ngon(B, 'base', (0, 0, 0.18), 0.16, 0.14, 8, 'stone_d', rot=math.pi / 8)
    ngon(B, 'post', (0, 0, 0.3), 0.06, 2.3, 8, 'iron', top_inset=0.015)
    for z in (0.5, 2.0):
        ngon(B, 'post', (0, 0, z), 0.085, 0.06, 8, 'iron_l')
    for sx in (-1, 1):
        tube(B, 'post', [[0, 0, 2.45], [sx * 0.15, 0, 2.55], [sx * 0.22, 0, 2.7]], [0.02, 0.02, 0.015], 'iron', n=4)
    lantern(B, (0, 0, 2.82), 1.0)
    return B, {'lights': [{'pos': [0, 0, 2.82], 'color': '#ffd27a', 'range': 6.5}]}


def market_stall(v):
    """Barraca de feira: v=1 frutas (toldo vermelho), v=2 tecidos (azul), v=3 potes e poções (verde)."""
    B = Builder()
    g = np.random.default_rng(70 + v)
    cA, cB = {1: ('cloth_r', 'cloth_w'), 2: ('cloth_b', 'cloth_w'), 3: ('cloth_g', 'cloth_y')}[v]
    hx, hy = 1.05, 0.55
    for sx in (-1, 1):
        for sy, h in ((-1, 2.05), (1, 2.4)):
            cbox(B, 'posts', (sx * hx, sy * hy, h / 2), (0.1, 0.1, h), by_normal('wood_l', 'wood'), ch=0.012)
    cbox(B, 'counter', (0, -0.05, 0.92), (2 * hx + 0.1, 2 * hy - 0.1, 0.08), by_normal('wood_l', 'wood'), ch=0.015)
    cbox(B, 'counter', (0, -hy + 0.04, 0.47), (2 * hx, 0.06, 0.85), 'wood_d')
    for k in range(5):
        cbox(B, 'counter', (-hx + 0.21 + k * 0.42, -hy + 0.0, 0.47), (0.36, 0.04, 0.8), 'wood' if k % 2 else 'wood_l')
    # toldo listrado
    N = 6
    for k in range(N):
        x0 = -hx - 0.12 + k * (2 * hx + 0.24) / N
        x1 = x0 + (2 * hx + 0.24) / N
        pts = [[x, y, z] for x in (x0, x1) for (y, z) in ((-hy - 0.35, 2.05), (hy + 0.1, 2.45))]
        pts += [[p[0], p[1], p[2] + 0.04] for p in pts]
        col = cA if k % 2 == 0 else cB
        B.hull('awning', pts, col, ST)
        B.hull('awning', [[x0, -hy - 0.35, 2.07], [x1, -hy - 0.35, 2.07], [(x0 + x1) / 2, -hy - 0.36, 1.86], [x0, -hy - 0.33, 2.07], [x1, -hy - 0.33, 2.07]], col, ST)
    if v == 1:
        for k, (x, col) in enumerate(((-0.62, 'flower_r'), (0.0, 'fruit_o'), (0.62, 'fruit_g'))):
            cbox(B, 'crates', (x, -0.12, 1.06), (0.5, 0.4, 0.2), by_normal('wood_l', 'wood'), ch=0.015)
            for j in range(9):
                gomo(B, 'fruit', (x + g.uniform(-0.17, 0.17), -0.12 + g.uniform(-0.13, 0.13), 1.18 + g.uniform(0, 0.05)), (0.055, 0.055, 0.05), col, ST, seed=j + 10 * k)
        for k in range(3):
            gomo(B, 'fruit', (0.95 - k * 0.14, 0.25, 1.02), (0.12, 0.1, 0.1), 'fruit_g', ST, seed=60 + k)
        crate(B, (-1.35, 0.5, 0), 0.9, 0.3)
        sack(B, (1.35, -0.6, 0), 1.0)
    elif v == 2:
        for k, col in enumerate(('cloth_p', 'cloth_y', 'cloth_r', 'cloth_g', 'cloth_b')):
            x = -0.8 + k * 0.4
            ngon(B, 'rolls', (x, -0.4, 1.06), 0.09, 0.62, 8, by_normal(col, col), R=rx(math.pi / 2))
        cbox(B, 'rolls', (0.2, 0.15, 1.02), (0.7, 0.45, 0.12), 'cloth_w', ch=0.02)
        cbox(B, 'rolls', (0.2, 0.15, 1.12), (0.66, 0.42, 0.08), 'cloth_p', ch=0.02)
        tube(B, 'rolls', [[-hx, hy - 0.05, 2.0], [hx, hy - 0.05, 2.0]], [0.02, 0.02], 'wood_d', n=4)
        for k, col in enumerate(('cloth_r', 'cloth_y', 'cloth_b')):
            x = -0.6 + k * 0.6
            B.hull('hang', [[x - 0.2, hy - 0.05, 2.0], [x + 0.2, hy - 0.05, 2.0], [x - 0.18, hy - 0.02, 1.2], [x + 0.18, hy - 0.08, 1.25], [x, hy, 1.6]], col, ST)
        crate(B, (1.35, 0.4, 0), 0.85, -0.4)
    else:
        for k in range(6):
            x = -0.8 + k * 0.32
            col = ['cloth_r', 'water', 'cloth_g', 'cloth_p', 'cloth_b', 'fruit_o'][k]
            ngon(B, 'pots', (x, -0.25, 0.96), 0.08, 0.14, 7, by_normal(col, col))
            ngon(B, 'pots', (x, -0.25, 1.1), 0.035, 0.08, 6, 'paper')
            ngon(B, 'pots', (x, -0.25, 1.18), 0.045, 0.03, 6, 'wood_d')
        for k in range(3):
            x = -0.55 + k * 0.55
            B.hull('jars', [[x + r * math.cos(a), 0.2 + r * math.sin(a), z] for (r, z) in ((0.1, 0.96), (0.17, 1.12), (0.08, 1.3)) for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)],
                   by_normal('soil_l', 'dirt'), ST)
        barrel(B, (1.4, 0.3, 0), 0.8)
    return B, {'footprint': [2.4, 1.6]}


# ------------------------------------------------------------------ objetos
def barrel(B, c, s=1.0, lying=False):
    c = np.asarray(c, float)
    ring = lambda r, z: [c + [r * s * math.cos(a), r * s * math.sin(a), z * s] for a in np.linspace(0, 2 * math.pi, 10, endpoint=False)]
    B.hull('barrel', ring(0.25, 0.0) + ring(0.3, 0.38) + ring(0.25, 0.76), by_normal('wood_l', 'wood'), ST)
    for z, r in ((0.12, 0.275), (0.64, 0.275)):
        B.hull('hoops', ring(r + 0.012, z - 0.025) + ring(r + 0.012, z + 0.025), 'iron', ST)
    B.hull('barrel', ring(0.22, 0.76) + ring(0.22, 0.78), 'wood_d', ST)


def crate(B, c, s=1.0, a=0.0):
    c = np.asarray(c, float)
    R = rz(a)
    h = 0.6 * s
    cbox(B, 'crate', c + [0, 0, h / 2], (h, h, h), by_normal('wood_l', 'wood'), R=R, ch=0.02 * s)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cbox(B, 'crate', c + R @ np.array([sx * (h / 2 - 0.03 * s), sy * (h / 2 - 0.03 * s), h / 2]), (0.07 * s, 0.07 * s, h + 0.01), 'wood_d', R=R)
    for k in (-1, 1):
        cbox(B, 'crate', c + R @ np.array([k * h * 0.22, 0, h + 0.003]), (0.12 * s, h - 0.04, 0.02), 'wood_d', R=R)


def sack(B, c, s=1.0):
    c = np.asarray(c, float)
    gomo(B, 'sack', c + [0, 0, 0.2 * s], (0.24 * s, 0.2 * s, 0.22 * s), by_normal('hay', 'hay_d'), ST, seed=5, jitter=0.08)
    gomo(B, 'sack', c + [0, 0, 0.43 * s], (0.1 * s, 0.09 * s, 0.08 * s), 'hay_d', ST, seed=6)


def bench(B, c, a=0.0):
    c = np.asarray(c, float)
    R = rz(a)
    P = lambda p: c + R @ np.asarray(p, float)
    cbox(B, 'bench', P((0, 0, 0.45)), (1.5, 0.4, 0.07), by_normal('wood_l', 'wood'), R=R, ch=0.012)
    cbox(B, 'bench', P((0, 0.2, 0.75)), (1.5, 0.06, 0.28), by_normal('wood_l', 'wood'), R=R @ rx(-0.15), ch=0.012)
    for sx in (-1, 1):
        cbox(B, 'bench', P((sx * 0.62, 0, 0.22)), (0.08, 0.36, 0.44), 'iron', R=R)
        cbox(B, 'bench', P((sx * 0.62, 0.2, 0.6)), (0.07, 0.06, 0.4), 'iron', R=R)


def p_bench():
    B = Builder()
    bench(B, (0, 0, 0))
    return B, {}


def p_barrel():
    B = Builder()
    barrel(B, (0, 0, 0))
    return B, {}


def p_barrels():
    B = Builder()
    barrel(B, (-0.33, 0.05, 0))
    barrel(B, (0.3, 0.12, 0), 0.95)
    barrel(B, (-0.02, -0.4, 0), 0.9)
    barrel(B, (-0.02, 0.1, 0.76), 0.88)
    return B, {}


def p_crates():
    B = Builder()
    crate(B, (-0.35, 0, 0), 1.0, 0.1)
    crate(B, (0.33, -0.1, 0), 0.85, -0.2)
    crate(B, (-0.3, 0.02, 0.6), 0.75, 0.4)
    sack(B, (0.45, 0.5, 0), 0.9)
    return B, {}


def p_crate():
    B = Builder()
    crate(B, (0, 0, 0))
    return B, {}


def hay_bale():
    B = Builder()
    cbox(B, 'hay', (0, 0, 0.3), (1.1, 0.62, 0.6), by_normal('hay', 'hay_d'), ch=0.09)
    for x in (-0.3, 0.3):
        cbox(B, 'band', (x, 0, 0.3), (0.04, 0.65, 0.63), 'wood_d', ch=0.02)
    g = np.random.default_rng(3)
    for k in range(8):
        a = g.uniform(0, 2 * math.pi)
        tube(B, 'straw', [[0.5 * math.cos(a), 0.28 * math.sin(a), 0.6], [0.65 * math.cos(a), 0.35 * math.sin(a), 0.62]], [0.012, 0.006], 'hay', n=3)
    return B, {}


def cart():
    B = Builder()
    cbox(B, 'bed', (0, 0, 0.75), (1.0, 1.7, 0.1), by_normal('wood_l', 'wood'), ch=0.015)
    for sx in (-1, 1):
        cbox(B, 'bed', (sx * 0.5, 0, 0.98), (0.06, 1.7, 0.4), by_normal('wood_l', 'wood_d'), ch=0.01)
    for sy in (-1, 1):
        cbox(B, 'bed', (0, sy * 0.85, 0.98), (1.0, 0.06, 0.4), by_normal('wood_l', 'wood_d'), ch=0.01)
    for sx in (-1, 1):
        ngon(B, 'wheel', (sx * 0.62, 0.15, 0.45), 0.45, 0.09, 12, by_normal('wood_l', 'wood_d'), R=ry(math.pi / 2) @ rz(0.0))
        ngon(B, 'wheel', (sx * 0.71, 0.15, 0.45), 0.1, 0.06, 6, 'iron', R=ry(math.pi / 2))
    cbox(B, 'axle', (0, 0.15, 0.45), (1.3, 0.08, 0.08), 'wood_d')
    for sx in (-1, 1):
        tube(B, 'handle', [[sx * 0.38, -0.8, 0.72], [sx * 0.34, -1.7, 0.55], [sx * 0.3, -1.95, 0.5]], [0.035, 0.03, 0.03], 'wood', n=5)
    g = np.random.default_rng(2)
    for k in range(7):
        gomo(B, 'hay', (g.uniform(-0.3, 0.3), g.uniform(-0.6, 0.6), 1.05 + g.uniform(0, 0.15)), (0.3, 0.3, 0.18), by_normal('hay', 'hay_d'), ST, seed=k)
    sack(B, (0.2, -0.45, 1.1), 0.7)
    cbox(B, 'leg', (0, -0.75, 0.38), (0.08, 0.08, 0.72), 'wood_d')
    return B, {'footprint': [1.4, 3.0]}


def notice_board():
    B = Builder()
    for sx in (-1, 1):
        cbox(B, 'posts', (sx * 0.85, 0, 1.15), (0.12, 0.12, 2.3), by_normal('wood_l', 'wood'), ch=0.015)
    cbox(B, 'board', (0, 0, 1.45), (1.6, 0.08, 1.05), by_normal('wood', 'wood_d'), ch=0.02)
    cbox(B, 'board', (0, -0.02, 1.45), (1.72, 0.06, 1.15), 'beam')
    gable_roof(B, 'roof', 1.9, 0.12, 2.3, math.radians(30), over=0.18, over_end=0.06, rows=2, cols=('shingle', 'shingle_d'), seed=44)
    g = np.random.default_rng(9)
    hit0 = B.cast(['board'], (0, -1, 1.45), Y)
    for k, (x, z, w, h) in enumerate(((-0.5, 1.6, 0.36, 0.46), (-0.05, 1.7, 0.3, 0.38), (0.42, 1.55, 0.38, 0.5), (-0.3, 1.18, 0.4, 0.32), (0.25, 1.15, 0.3, 0.3))):
        hit = B.cast(['board'], (x, -1, z), Y)
        if hit is None:
            continue
        a = g.uniform(-0.12, 0.12)
        pts = [(math.cos(a) * px - math.sin(a) * py, math.sin(a) * px + math.cos(a) * py) for px, py in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]
        B.decal('papers', ['board'], hit, pts, 'paper', offset=0.004 + 0.001 * k, up=Z, fan=False)
        B.decal('papers', ['board'], (hit[0] + np.array([0, -0.006 - 0.001 * k, h / 2 - 0.05]), hit[1], hit[2]), poly_circle(0.02, 5), 'cloth_r', offset=0.004, up=Z)
        if k == 2:
            B.decal('papers', ['board'], (hit[0] + np.array([0, -0.006, 0.04]), hit[1], hit[2]), [(px * 0.7, py) for px, py in blob(0.1, 7, 3)], 'stone_w', offset=0.008, up=Z)
    return B, {'footprint': [1.9, 0.5]}


def sign_post():
    """Placa de direções: setas apontando para os portais."""
    B = Builder()
    cbox(B, 'post', (0, 0, 1.2), (0.13, 0.13, 2.4), by_normal('wood_l', 'wood'), ch=0.02)
    B.hull('post', [[sx * 0.075, sy * 0.075, 2.4] for sx in (-1, 1) for sy in (-1, 1)] + [[0, 0, 2.55]], 'wood_d', ST)
    for k, (z, a, col, L) in enumerate(((2.15, 0.5, 'wood_l', 1.0), (1.8, -0.6, 'wood', 0.95), (1.45, 2.4, 'wood_l', 0.85))):
        R = rz(a)
        prof = [(0.06, -0.12), (L - 0.15, -0.12), (L, 0.0), (L - 0.15, 0.12), (0.06, 0.12)]
        pts = [R @ np.array([px, sy, pz]) + [0, 0, z] for px, pz in prof for sy in (-0.025, 0.025)]
        B.hull('arrows', pts, by_normal(col, col), ST)
        for sy in (-1, 1):
            q = R @ np.array([L * 0.45, sy * 0.03, 0]) + [0, 0, z]
            B.hull('arrows_d', [q + R @ np.array([dx, 0, dz]) for dx, dz in ((-0.25, -0.025), (0.25, -0.025), (0.25, 0.025), (-0.25, 0.025))] +
                   [q + R @ np.array([0, sy * 0.008, 0])], 'beam', ST)
    return B, {}


def banner_pole():
    B = Builder()
    ngon(B, 'base', (0, 0, 0), 0.22, 0.16, 8, by_normal('stone_l', 'stone_d'), rot=math.pi / 8)
    ngon(B, 'pole', (0, 0, 0.16), 0.055, 3.9, 8, by_normal('wood_l', 'wood_d'))
    B.hull('pole', [[0.09 * math.cos(a), 0.09 * math.sin(a), 4.05] for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)] + [[0, 0, 4.35], [0, 0, 3.98]],
           by_normal('gold', 'gold_d'), ST)
    cbox(B, 'pole', (0, -0.05, 3.75), (1.1, 0.07, 0.07), 'wood_d')
    for sx in (-1, 1):
        ngon(B, 'pole', (sx * 0.58, -0.05, 3.72), 0.05, 0.06, 6, 'gold')
    pts = [(-0.48, 3.72), (0.48, 3.72), (0.48, 1.85), (0.0, 1.55), (-0.48, 1.85)]
    B.hull('banner', [[x, y, z] for x, z in pts for y in (-0.1, -0.07)], by_normal('cloth_b', 'cloth_b'), ST)
    hit = B.cast(['banner'], (0, -1, 2.75), Y)
    if hit is not None:
        B.decal('emblem', ['banner'], hit, [(0, 0.42), (0.24, 0.05), (0, -0.34), (-0.24, 0.05)], 'gold', offset=0.003, up=Z)
        B.decal('emblem', ['banner'], hit, [(0, 0.2), (0.1, 0.05), (0, -0.12), (-0.1, 0.05)], 'cloth_b', offset=0.005, up=Z)
        B.decal('emblem', ['banner'], (hit[0] + np.array([0, 0, -0.62]), hit[1], hit[2]), [(-0.4, -0.03), (0.4, -0.03), (0.4, 0.03), (-0.4, 0.03)], 'gold', offset=0.003, up=Z)
    return B, {}


def flower_bed():
    B = Builder()
    hx, hy = 0.9, 0.4
    cbox(B, 'bed', (0, 0, 0.18), (2 * hx, 2 * hy, 0.36), by_normal('wood_l', 'wood'), ch=0.02)
    cbox(B, 'bed', (0, 0, 0.36), (2 * hx - 0.12, 2 * hy - 0.12, 0.02), 'soil_d')
    g = np.random.default_rng(15)
    for k in range(7):
        leafy(B, 'leaves', (-hx + 0.25 + k * 0.23, g.uniform(-0.12, 0.12), 0.42), (0.13, 0.12, 0.1), k)
    for k in range(14):
        flower(B, (g.uniform(-hx + 0.15, hx - 0.15), g.uniform(-hy + 0.12, hy - 0.12), g.uniform(0.5, 0.6)), FLORES[k % 4], 1.15, seed=k)
    return B, {}


def wall_town(kind='wall'):
    """Muro baixo de pedra (2 m) com capa; pillar = pilar com lanterna na ponta."""
    B = Builder()
    g = np.random.default_rng(81)
    if kind == 'wall':
        cbox(B, 'base', (0, 0, 0.08), (2.02, 0.56, 0.16), by_normal('stone_d', 'stone_w'), ch=0.02)
        for j in range(3):
            z = 0.25 + j * 0.26
            a = -1.0 + (0.0 if j % 2 else 0.3)
            while a < 1.0:
                L = g.uniform(0.45, 0.62)
                b0, b1 = max(-1.0, a), min(1.0, a + L - 0.03)
                if b1 - b0 > 0.12:
                    col = 'stone_l' if g.random() < 0.3 else ('stone' if g.random() < 0.65 else 'stone_d')
                    cbox(B, 'blocks', ((b0 + b1) / 2, 0, z), (b1 - b0, 0.48, 0.23), by_normal(col, col), ch=0.025, jit=0.006, seed=int(g.integers(1e6)))
                a += L
        cbox(B, 'cap', (0, 0, 1.02), (2.02, 0.58, 0.1), by_normal('stone_l', 'stone_d'), ch=0.02)
        return B, {}
    cbox(B, 'pillar', (0, 0, 0.7), (0.66, 0.66, 1.4), by_normal('stone_l', 'stone'), ch=0.03)
    for z in (0.3, 0.75):
        cbox(B, 'pillar', (0, 0, z), (0.7, 0.7, 0.05), 'stone_d')
    cbox(B, 'pillar', (0, 0, 1.45), (0.78, 0.78, 0.12), by_normal('stone_l', 'stone_d'), ch=0.02)
    B.hull('pillar', [[sx * 0.3, sy * 0.3, 1.5] for sx in (-1, 1) for sy in (-1, 1)] + [[0, 0, 1.68]], by_normal('stone_l', 'stone_d'), ST)
    lantern(B, (0, 0, 1.92), 0.8)
    return B, {'lights': [{'pos': [0, 0, 1.92], 'color': '#ffd27a', 'range': 5.0}]}


def fence_wood():
    B = Builder()
    for x in (-0.95, 0.0, 0.95):
        cbox(B, 'posts', (x, 0, 0.5), (0.11, 0.11, 1.0), by_normal('wood_l', 'wood'), ch=0.015)
        B.hull('posts', [[x + sx * 0.055, sy * 0.055, 1.0] for sx in (-1, 1) for sy in (-1, 1)] + [[x, 0, 1.08]], 'wood_d', ST)
    for z in (0.4, 0.78):
        cbox(B, 'rails', (0, -0.07, z), (2.0, 0.05, 0.11), by_normal('wood_l', 'wood_g'), ch=0.01)
    return B, {}


def tree_oak(v=1):
    """v=1 carvalho de copa larga em gomos; v=2 árvore redonda mais escura, de tronco alto."""
    B = Builder()
    g = np.random.default_rng(90 + v)
    H = 2.0 if v == 1 else 2.3
    tube(B, 'trunk', [[0, 0, 0], [0.05, 0.02, H * 0.5], [-0.03, 0.0, H]], [0.24, 0.18, 0.15] if v == 1 else [0.2, 0.15, 0.12], 'bark', n=7)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.4
        d = np.array([math.cos(a), math.sin(a), 0])
        tube(B, 'roots', [d * 0.12 + [0, 0, 0.25], d * 0.38 + [0, 0, 0.06], d * 0.55 + [0, 0, -0.03]], [0.1, 0.06, 0.02], 'bark_d', n=5)
    if v == 1:
        for k in range(3):
            a = 2 * math.pi * k / 3 + 0.9
            tube(B, 'branch', [[0, 0, H * 0.8], [0.45 * math.cos(a), 0.45 * math.sin(a), H * 1.15]], [0.08, 0.05], 'bark', n=5)
        blobs = [((0, 0, H + 1.0), (1.25, 1.2, 1.0)), ((0.75, 0.3, H + 0.55), (0.85, 0.85, 0.75)), ((-0.7, -0.25, H + 0.6), (0.9, 0.85, 0.75)),
                 ((0.1, -0.8, H + 0.55), (0.8, 0.75, 0.7)), ((-0.2, 0.75, H + 0.65), (0.85, 0.8, 0.7)), ((0.2, 0.1, H + 1.75), (0.85, 0.8, 0.65))]
        for k, (c, r) in enumerate(blobs):
            leafy(B, 'canopy', c, r, k + 10)
    else:
        cols = ('leaf_d', 'leaf', 'pine')
        leafy(B, 'canopy', (0, 0, H + 1.05), (1.35, 1.3, 1.25), 31, cols)
        leafy(B, 'canopy', (0.8, -0.35, H + 0.55), (0.6, 0.6, 0.55), 32, cols)
        leafy(B, 'canopy', (-0.75, 0.3, H + 0.75), (0.62, 0.6, 0.55), 33, cols)
    return B, {}


def tree_pine():
    B = Builder()
    tube(B, 'trunk', [[0, 0, 0], [0, 0, 1.2]], [0.17, 0.12], 'bark', n=6)
    for k, (z, r, h) in enumerate(((0.7, 1.25, 1.5), (1.45, 1.0, 1.35), (2.15, 0.78, 1.25), (2.8, 0.5, 1.15))):
        ring0 = [[r * math.cos(a), r * math.sin(a), z] for a in np.linspace(0, 2 * math.pi, 8, endpoint=False) + 0.3 * k]
        ring1 = [[r * 0.75 * math.cos(a), r * 0.75 * math.sin(a), z - 0.12] for a in np.linspace(0, 2 * math.pi, 8, endpoint=False) + 0.3 * k + 0.39]
        B.hull('needles', ring0 + ring1 + [[0, 0, z + h]], by_normal('leaf', 'pine', 'pine_d', thr=0.45), ST)
    return B, {}


def bush(v=1):
    B = Builder()
    g = np.random.default_rng(95 + v)
    n = 4 if v == 1 else 3
    for k in range(n):
        a = 2 * math.pi * k / n + 0.3
        c = (0.28 * math.cos(a), 0.28 * math.sin(a), 0.32)
        leafy(B, 'bush', c, (0.42, 0.4, 0.36), k + v * 7)
    leafy(B, 'bush', (0, 0, 0.6), (0.38, 0.36, 0.3), 30 + v)
    if v == 2:
        for k in range(12):
            a = g.uniform(0, 2 * math.pi)
            el = g.uniform(0.2, 1.1)
            d = np.array([math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)])
            hit = B.cast(['bush'], d * 2 + [0, 0, 0.45], -d)
            if hit is not None:
                B.decal('flowers', ['bush'], hit, poly_circle(0.06, 5, a), FLORES[k % 3], offset=0.01)
    return B, {}


def rocks():
    B = Builder()
    for k, (c, r) in enumerate((((0, 0, 0.18), (0.42, 0.36, 0.3)), ((0.42, 0.2, 0.1), (0.24, 0.22, 0.18)), ((-0.32, -0.28, 0.06), (0.16, 0.14, 0.1)))):
        gomo(B, 'rock%d' % k, c, r, by_normal('stone_l', 'stone_d', thr=0.7), ST, seed=k + 21, jitter=0.18)
    return B, {}


PIECES = {
    'SM_Env_Town_Grass_01': lambda: tile_grass(1),
    'SM_Env_Town_Grass_02': lambda: tile_grass(2),
    'SM_Env_Town_Grass_Flowers_01': lambda: tile_grass(3),
    'SM_Env_Town_Grass_Far_01': lambda: tile_grass(4),
    'SM_Env_Town_Dirt_01': tile_dirt,
    'SM_Env_Cobble_Plaza_01': lambda: tile_cobble('Plaza'),
    'SM_Env_Cobble_Edge_01': lambda: tile_cobble('Edge'),
    'SM_Env_Cobble_Corner_01': lambda: tile_cobble('Corner'),
    'SM_Env_Cobble_Edge_Road_01': lambda: tile_cobble('EdgeRoad'),
    'SM_Env_Cobble_Road_01': lambda: tile_cobble('Road'),
    'SM_Bld_House_01': house_01,
    'SM_Bld_House_02': house_02,
    'SM_Bld_Tavern_01': tavern,
    'SM_Bld_Blacksmith_01': blacksmith,
    'SM_Prop_Fountain_01': fountain,
    'SM_Prop_Well_01': well,
    'SM_Prop_Lamp_Post_01': lamp_post,
    'SM_Prop_Market_Stall_01': lambda: market_stall(1),
    'SM_Prop_Market_Stall_02': lambda: market_stall(2),
    'SM_Prop_Market_Stall_03': lambda: market_stall(3),
    'SM_Prop_Bench_01': p_bench,
    'SM_Prop_Barrel_01': p_barrel,
    'SM_Prop_Barrels_01': p_barrels,
    'SM_Prop_Crate_01': p_crate,
    'SM_Prop_Crates_01': p_crates,
    'SM_Prop_Hay_Bale_01': hay_bale,
    'SM_Prop_Cart_01': cart,
    'SM_Prop_Notice_Board_01': notice_board,
    'SM_Prop_Sign_Post_01': sign_post,
    'SM_Prop_Banner_Pole_01': banner_pole,
    'SM_Prop_Flower_Bed_01': flower_bed,
    'SM_Env_Wall_Town_01': lambda: wall_town('wall'),
    'SM_Env_Wall_Town_Pillar_01': lambda: wall_town('pillar'),
    'SM_Env_Fence_Wood_01': fence_wood,
    'SM_Env_Tree_Oak_01': lambda: tree_oak(1),
    'SM_Env_Tree_Oak_02': lambda: tree_oak(2),
    'SM_Env_Tree_Pine_01': tree_pine,
    'SM_Env_Bush_01': lambda: bush(1),
    'SM_Env_Bush_Flowers_01': lambda: bush(2),
    'SM_Env_Rocks_Town_01': rocks,
}
