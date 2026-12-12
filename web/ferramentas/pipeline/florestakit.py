"""Kit da Floresta dos Goblins (estilo Synty, visto de cima): mata fechada e o acampamento goblin.
Unidades em metros, Z para cima, frente da peça para -Y. Pisos de 2 x 2 m com topo em z = 0.
As tendas são de onde os goblins saem: meta['spawn'] dá o ponto da porta (local) e a direção de saída."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import gomo, strand, icosphere
from envkit import (ST, rz, rx, ry, by_normal, cbox, prism, ngon, tube, poly_circle, blob, ground_grid, lin, skull, bone_long)

NAME, DIR = 'FlorestaKit', 'floresta'
PAL = {
    'grass': '#4f7a3a', 'grass_d': '#41672f', 'grass_l': '#63904a', 'grass_y': '#7d8a42',
    'moss': '#6f8a3c', 'moss_d': '#56702f', 'soil': '#6b4e36', 'soil_d': '#523b29', 'soil_l': '#80603f', 'dirt': '#7d5d3f',
    'leaf': '#4a8040', 'leaf_d': '#3a6834', 'leaf_l': '#64a04e', 'leaf_y': '#9bb04a',
    'pine': '#2f5e3d', 'pine_d': '#244b31', 'pine_l': '#3f7349', 'bark': '#5d4535', 'bark_d': '#45332a', 'bark_l': '#7a5d47',
    'birch': '#e4ddd0', 'birch_d': '#3b3631', 'stone': '#8d9296', 'stone_d': '#70757b', 'stone_l': '#a9adb0', 'stone_w': '#575c63',
    'wood': '#8a6544', 'wood_d': '#664a33', 'wood_l': '#a67d55', 'wood_g': '#7d6e5c',
    'hide': '#a8865e', 'hide_d': '#8a6a48', 'hide_l': '#c1a073', 'patch': '#74573c', 'patch_r': '#8e4a3a',
    'cloth_r': '#9e3530', 'cloth_r_d': '#7c2925', 'rope': '#9b8458', 'bone': '#e3d8bd', 'bone_d': '#c4b693',
    'iron': '#3b3e45', 'iron_l': '#5d626b', 'rust': '#8a5533', 'paint_r': '#b8402f', 'paint_w': '#e6dfcf', 'paint_b': '#3b5a8a',
    'gold': '#d6a93e', 'gold_d': '#a98329', 'mush_r': '#c4382e', 'mush_w': '#efe6d6', 'fern': '#5b9445', 'fern_d': '#467838',
    'meat': '#9c4a32', 'meat_d': '#7a3524', 'ash': '#4a4744', 'dark': '#1b1a1f',
    'glow_fire': '#ff8a2a', 'glow_brew': '#9dff5a', 'glow_red': '#ff3b2a',
    # selva (Grandes Estepes): folhagem larga e úmida, casca acinzentada da sumaúma, palmeiras e cipós
    'jleaf': '#3e7d3c', 'jleaf_d': '#2d6232', 'palm': '#5f9a3a', 'palm_d': '#44772e', 'kapok': '#8a8373',
}
FLAT = {'dark', 'glow_fire', 'glow_brew', 'glow_red'}
GLOW = {'glow_fire': ('M_Fogo', (1.0, 0.55, 0.16)), 'glow_brew': ('M_Caldo', (0.62, 1.0, 0.35)), 'glow_red': ('M_Ritual', (1.0, 0.23, 0.16))}


def leafy(B, part, c, r, seed, cols=('leaf', 'leaf_l', 'leaf_d'), sub=1):
    g = np.random.default_rng(seed)
    P = icosphere(sub)
    P = P * np.asarray(r, float) * (1 + g.uniform(-0.1, 0.1, (len(P), 1)))
    B.hull(part, P + np.asarray(c, float), by_normal(cols[1], cols[0], cols[2], thr=0.55), ST)


def tuft(B, c, k=1.0, col='grass_l', seed=0, n=4):
    g = np.random.default_rng(seed)
    c = np.asarray(c, float)
    for i in range(n):
        a = 2 * math.pi * i / n + g.uniform(-0.4, 0.4)
        lean = g.uniform(0.2, 0.55)
        L = g.uniform(0.16, 0.3) * k
        d = np.array([math.cos(a) * math.sin(lean), math.sin(a) * math.sin(lean), math.cos(lean)])
        base = c + np.array([math.cos(a), math.sin(a), 0]) * 0.02 * k
        strand(B, 'tufts', [base, base + d * L * 0.5, base + d * L], [0.03 * k, 0.02 * k, 0], [0.008, 0.006, 0], col, ST,
               np.array([math.cos(a), math.sin(a), 0.3]))


def mushroom(B, c, s=1.0, seed=0):
    g = np.random.default_rng(seed)
    c = np.asarray(c, float)
    h = 0.12 * s
    ngon(B, 'mush', c, 0.025 * s, h, 6, 'mush_w')
    ring = lambda r, z: [c + [r * math.cos(a), r * math.sin(a), z] for a in np.linspace(0, 2 * math.pi, 7, endpoint=False)]
    B.hull('mush', ring(0.075 * s, h) + ring(0.06 * s, h + 0.035 * s) + [c + [0, 0, h + 0.065 * s]], by_normal('mush_r', 'mush_r', 'mush_w'), ST)
    for k in range(3):
        a = g.uniform(0, 2 * math.pi)
        p = c + [0.045 * s * math.cos(a), 0.045 * s * math.sin(a), h + 0.045 * s]
        B.hull('mush', [p + [0.012 * s * math.cos(t), 0.012 * s * math.sin(t), 0.008 * s] for t in (0, 2.1, 4.2)] + [p + [0, 0, 0.016 * s]], 'mush_w', ST)


def pebble(B, c, r, col, seed=0):
    gomo(B, 'pebbles', np.asarray(c, float) + [0, 0, r * 0.25], (r, r * 0.85, r * 0.5), col, ST, seed=seed, jitter=0.18)


def litter(B, c, a, col):
    c = np.asarray(c, float)
    sh = [(0.06 * math.cos(t) * (1 if i % 2 == 0 else 0.45), 0.035 * math.sin(t)) for i, t in enumerate(np.linspace(0, 2 * math.pi, 6, endpoint=False))]
    pts = [[c[0] + p * math.cos(a) - q * math.sin(a), c[1] + p * math.sin(a) + q * math.cos(a), z] for p, q in sh for z in (0.004, 0.012)]
    B.hull('leaves', pts, col, ST)


# ------------------------------------------------------------------ pisos
def forest_cols(dirt=None, dry=0.08):
    def f(x, y, g):
        if dirt is not None and dirt(x, y):
            return ['soil', 'dirt', 'soil_l', 'soil', 'soil_d'][int(g.integers(5))]
        u = g.random()
        return 'grass_y' if u < dry else ('grass_d' if u < 0.45 else ('moss' if u < 0.55 else ('grass_l' if u < 0.68 else 'grass')))
    return f


def scatter(B, seed, tufts=5, leaves=6, peb=2, mush=0, avoid=None, area=0.86):
    g = np.random.default_rng(seed)
    ok = lambda x, y: avoid is None or not avoid(x, y)
    for n, kind in ((tufts, 't'), (leaves, 'l'), (peb, 'p'), (mush, 'm')):
        k = tries = 0
        while k < n and tries < 300:
            tries += 1
            x, y = g.uniform(-area, area, 2)
            if not ok(x, y):
                continue
            if kind == 't':
                tuft(B, (x, y, 0), g.uniform(0.75, 1.2), 'grass_l' if g.random() < 0.55 else 'grass_y', seed=int(g.integers(1e6)))
            elif kind == 'l':
                litter(B, (x, y), g.uniform(0, math.pi), ['leaf_y', 'soil_l', 'leaf_d'][int(g.integers(3))])
            elif kind == 'p':
                pebble(B, (x, y, 0), g.uniform(0.035, 0.075), 'stone' if g.random() < 0.5 else 'stone_d', seed=int(g.integers(1e6)))
            else:
                mushroom(B, (x, y, 0), g.uniform(0.7, 1.1), seed=int(g.integers(1e6)))
            k += 1


E = -0.12
edge_y = lambda x: E + 0.14 * math.sin(math.pi * x) + 0.06 * math.sin(2 * math.pi * x)
path_w = lambda y: 0.68 + 0.1 * math.sin(math.pi * y + 0.0) + 0.05 * math.sin(2 * math.pi * y)
MASK = {
    'Ground': None,
    'Far': None,
    'Dirt': lambda x, y: True,
    'Edge': lambda x, y: y > edge_y(x),
    'Corner': lambda x, y: y > edge_y(x) and x < -edge_y(y),
    'Inner': lambda x, y: y > edge_y(x) or x < -edge_y(y),
    'Path': lambda x, y: abs(x) < path_w(y),
    'EdgePath': lambda x, y: y > edge_y(x) or abs(x) < path_w(y),
}


def tile(kind, v=1):
    B = Builder()
    m = MASK[kind]
    seed = {'Ground': 200 + v, 'Far': 219, 'Dirt': 210, 'Edge': 211, 'Corner': 212, 'Path': 213, 'EdgePath': 214, 'Inner': 215}[kind]
    if kind == 'Far':  # longe: só o chão colorido, para a mata de fora da área de caça
        ground_grid(B, 'ground', lin(5), lin(5), forest_cols(None, 0.1), seed=219, zn=0.02)
        return B, {}
    ground_grid(B, 'ground', lin(7) if kind == 'Ground' else lin(9), lin(7) if kind == 'Ground' else lin(9), forest_cols(m, 0.1 if v == 1 else 0.05), seed=seed,
                zn=0.02 if kind == 'Ground' else 0.015)
    g = np.random.default_rng(seed)
    if kind == 'Ground':
        if v == 2:
            for k in range(3):
                x, y = g.uniform(-0.6, 0.6, 2)
                B.hull('moss', [[x + dx, y + dy, z] for dx, dy in blob(g.uniform(0.18, 0.3), 8, k) for z in (0.0, 0.04)], by_normal('moss', 'moss_d'), ST)
            scatter(B, seed, 2, 8, 2, 1)
        else:
            scatter(B, seed, 3, 7, 2, 0)
            for k in range(3):
                a = g.uniform(0, math.pi)
                x, y = g.uniform(-0.7, 0.7, 2)
                tube(B, 'twigs', [[x, y, 0.02], [x + 0.25 * math.cos(a), y + 0.25 * math.sin(a), 0.025], [x + 0.4 * math.cos(a + 0.4), y + 0.4 * math.sin(a + 0.4), 0.02]],
                     [0.015, 0.012, 0.008], 'bark', n=4)
        return B, {}
    inside = m
    near = lambda x, y: any(inside(x + dx, y + dy) for dx, dy in ((0, 0), (0.18, 0), (-0.18, 0), (0, 0.18), (0, -0.18)))
    if kind == 'Dirt':
        for k in range(2):
            x, y = g.uniform(-0.5, 0.5, 2)
            B.hull('ash', [[x + dx, y + dy, z] for dx, dy in blob(0.22, 8, k) for z in (0.0, 0.012)], 'ash' if k == 0 else 'soil_d', ST)
    for k in range(6):
        x, y = g.uniform(-0.85, 0.85, 2)
        if inside(x, y):
            pebble(B, (x, y, 0), g.uniform(0.04, 0.08), 'stone_d' if k % 2 else 'stone', seed=k + seed)
    if kind != 'Dirt':
        scatter(B, seed, 2, 5, 1, 1, avoid=near)
    return B, {}


# ------------------------------------------------------------------ árvores e mato
def pine_big(v=1):
    B = Builder()
    g = np.random.default_rng(300 + v)
    H = 7.4 if v == 1 else 8.4
    tiers = 5 if v == 1 else 6
    tube(B, 'trunk', [[0, 0, -0.05], [0.03, 0.0, 1.4]], [0.3, 0.2], 'bark', n=7)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.3
        d = np.array([math.cos(a), math.sin(a), 0])
        tube(B, 'roots', [d * 0.15 + [0, 0, 0.3], d * 0.45 + [0, 0, 0.06], d * 0.65 + [0, 0, -0.03]], [0.12, 0.07, 0.02], 'bark_d', n=5)
    z = 1.1
    for k in range(tiers):
        u = k / (tiers - 1)
        r = (1.75 if v == 1 else 1.55) * (1 - u * 0.78)
        h = 1.9 - u * 0.5
        rot = g.uniform(0, 1)
        ring0 = [[r * math.cos(a) * g.uniform(0.92, 1.08), r * math.sin(a) * g.uniform(0.92, 1.08), z + g.uniform(-0.06, 0.06)] for a in np.linspace(0, 2 * math.pi, 9, endpoint=False) + rot]
        ring1 = [[r * 0.7 * math.cos(a), r * 0.7 * math.sin(a), z - 0.18] for a in np.linspace(0, 2 * math.pi, 9, endpoint=False) + rot + 0.35]
        B.hull('needles', ring0 + ring1 + [[0.02 * g.uniform(-1, 1), 0.02 * g.uniform(-1, 1), z + h]], by_normal('pine_l', 'pine', 'pine_d', thr=0.4), ST)
        z += (H - 2.2) / tiers
    return B, {}


def tree_forest():
    """Carvalho velho de copa larga e escura."""
    B = Builder()
    H = 2.6
    tube(B, 'trunk', [[0, 0, -0.05], [0.08, 0.02, H * 0.5], [-0.04, 0.0, H]], [0.34, 0.25, 0.2], 'bark', n=8)
    for k in range(5):
        a = 2 * math.pi * k / 5 + 0.2
        d = np.array([math.cos(a), math.sin(a), 0])
        tube(B, 'roots', [d * 0.2 + [0, 0, 0.35], d * 0.55 + [0, 0, 0.08], d * 0.85 + [0, 0, -0.03]], [0.14, 0.08, 0.02], 'bark_d', n=5)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.6
        tube(B, 'branch', [[0, 0, H * 0.75], [0.7 * math.cos(a), 0.7 * math.sin(a), H * 1.15], [1.0 * math.cos(a), 1.0 * math.sin(a), H * 1.3]], [0.12, 0.08, 0.05], 'bark', n=5)
    cols = ('leaf', 'leaf_l', 'leaf_d')
    for k, (c, r) in enumerate((((0, 0, H + 1.4), (1.7, 1.6, 1.25)), ((1.15, 0.4, H + 0.85), (1.1, 1.05, 0.9)), ((-1.1, -0.35, H + 0.95), (1.15, 1.1, 0.9)),
                                ((0.2, -1.1, H + 0.85), (1.0, 0.95, 0.85)), ((-0.3, 1.05, H + 1.0), (1.05, 1.0, 0.85)), ((0.3, 0.2, H + 2.25), (1.1, 1.05, 0.8)))):
        leafy(B, 'canopy', c, r, 320 + k, cols)
    return B, {}


def birch():
    B = Builder()
    g = np.random.default_rng(331)
    pts = [[0, 0, -0.05], [0.06, 0.02, 1.6], [-0.02, 0.05, 3.4], [0.05, 0.0, 4.4]]
    tube(B, 'trunk', pts, [0.16, 0.13, 0.1, 0.07], 'birch', n=6)
    for k in range(9):
        z = g.uniform(0.3, 3.8)
        hit = B.cast(['trunk'], (2 * math.cos(k * 2.4), 2 * math.sin(k * 2.4), z), (-math.cos(k * 2.4), -math.sin(k * 2.4), 0))
        if hit is not None:
            B.decal('marks', ['trunk'], hit, [(-0.06, -0.012), (0.06, -0.012), (0.05, 0.012), (-0.05, 0.012)], 'birch_d', offset=0.004, up=Z)
    cols = ('leaf_y', 'leaf_l', 'leaf')
    for k, (c, r) in enumerate((((0.1, 0, 4.3), (0.95, 0.9, 1.0)), ((0.5, 0.3, 3.5), (0.65, 0.6, 0.6)), ((-0.45, -0.2, 3.7), (0.6, 0.6, 0.6)))):
        leafy(B, 'canopy', c, r, 340 + k, cols)
    return B, {}


def log():
    B = Builder()
    pts = [[-1.3, 0, 0.3], [0, 0.05, 0.32], [1.25, -0.03, 0.27]]
    tube(B, 'log', pts, [0.33, 0.32, 0.29], 'bark', n=8)
    for x, r in ((-1.3, 0.33), (1.25, 0.29)):
        s = np.sign(x)
        hit = B.cast(['log'], (x + s * 1.0, 0.0, 0.3), (-s, 0, 0))
        if hit is not None:
            B.decal('rings', ['log'], hit, poly_circle(r * 0.82, 8), 'wood_l', offset=0.004)
            B.decal('rings', ['log'], hit, poly_circle(r * 0.45, 7), 'wood', offset=0.006)
    for k, x in enumerate((-0.7, 0.2, 0.8)):
        hit = B.cast(['log'], (x, 0.0, 2.0), -Z)
        if hit is not None:
            B.decal('moss', ['log'], hit, blob(0.22, 8, k), 'moss', offset=0.004)
    for k, x in enumerate((-0.4, -0.25, 0.5)):
        mushroom(B, (x, -0.3, 0.02), 0.9 + 0.2 * k, seed=k)
    cbox(B, 'branch', (0.4, 0.3, 0.55), (0.06, 0.06, 0.5), 'bark', R=rx(-0.5))
    return B, {}


def stump():
    B = Builder()
    g = np.random.default_rng(351)
    ring = lambda r, z, j=0.0: [[r * (1 + g.uniform(-j, j)) * math.cos(a), r * (1 + g.uniform(-j, j)) * math.sin(a), z] for a in np.linspace(0, 2 * math.pi, 9, endpoint=False)]
    B.hull('trunk', ring(0.55, 0.0, 0.08) + ring(0.42, 0.2, 0.06) + ring(0.38, 0.55, 0.03), by_normal('wood_l', 'bark'), ST)
    hit = B.cast(['trunk'], (0, 0, 2), -Z)
    if hit is not None:
        B.decal('rings', ['trunk'], hit, poly_circle(0.24, 8), 'wood', offset=0.003)
        B.decal('rings', ['trunk'], hit, poly_circle(0.1, 6), 'wood_l', offset=0.005)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.4
        d = np.array([math.cos(a), math.sin(a), 0])
        gomo(B, 'roots', d * 0.55 + [0, 0, 0.06], (0.24, 0.13, 0.1), 'bark', ST, rot=rz(a), seed=k, jitter=0.15)
    for k, a in enumerate((0.3, 0.8, 1.2)):
        mushroom(B, (0.62 * math.cos(-a - 1.2), 0.62 * math.sin(-a - 1.2), 0.0), 1.0 + 0.25 * k, seed=10 + k)
    hit = B.cast(['trunk'], (0.05, -2, 0.3), Y)
    if hit is not None:
        B.decal('moss', ['trunk'], hit, blob(0.14, 7, 3), 'moss', offset=0.003)
    return B, {}


def boulder():
    B = Builder()
    gomo(B, 'rock', (0, 0, 0.45), (0.95, 0.8, 0.7), by_normal('moss', 'stone', 'stone_d', thr=0.62), ST, seed=361, jitter=0.16)
    gomo(B, 'rock', (0.85, 0.35, 0.2), (0.45, 0.4, 0.35), by_normal('moss', 'stone_d', thr=0.7), ST, seed=362, jitter=0.18)
    gomo(B, 'rock', (-0.75, -0.45, 0.1), (0.28, 0.25, 0.2), by_normal('stone_l', 'stone_d', thr=0.7), ST, seed=363, jitter=0.18)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.6
        tuft(B, (1.0 * math.cos(a), 0.85 * math.sin(a), 0), 1.1, 'grass_l', seed=k)
    return B, {}


def bush():
    B = Builder()
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.3
        leafy(B, 'bush', (0.32 * math.cos(a), 0.32 * math.sin(a), 0.36), (0.48, 0.46, 0.4), 370 + k, ('leaf_d', 'leaf', 'pine'))
    leafy(B, 'bush', (0, 0, 0.68), (0.42, 0.4, 0.34), 375, ('leaf_d', 'leaf', 'pine'))
    return B, {}


def fern():
    B = Builder()
    g = np.random.default_rng(381)
    for k in range(9):
        a = 2 * math.pi * k / 9 + g.uniform(-0.2, 0.2)
        L = g.uniform(0.55, 0.8)
        d = np.array([math.cos(a), math.sin(a), 0])
        p0 = np.array([0, 0, 0.02])
        p1 = p0 + d * L * 0.45 + [0, 0, L * 0.45]
        p2 = p0 + d * L * 0.85 + [0, 0, L * 0.4]
        p3 = p0 + d * L * 1.1 + [0, 0, L * 0.15]
        strand(B, 'fronds', [p0, p1, p2, p3], [0.04, 0.2, 0.16, 0], [0.01, 0.01, 0.01, 0], 'fern' if k % 2 else 'fern_d', ST, lambda p: np.array([0, 0, 1.0]))
    return B, {}


def mushrooms():
    B = Builder()
    for k, (x, y, s) in enumerate(((0, 0, 1.9), (0.18, 0.1, 1.3), (-0.15, 0.12, 1.1), (0.08, -0.17, 0.9), (-0.2, -0.1, 0.7))):
        mushroom(B, (x, y, 0), s, seed=390 + k)
    return B, {}


# ------------------------------------------------------------------ selva (Grandes Estepes)
# Referência de forma: as árvores de floresta e selva da Synty (POLYGON) — tronco alto e limpo, copa larga e achatada
# em camadas, raízes em aleta, palmeiras de folha em arco e cipós pendurados. Modeladas do zero, no estilo low poly do jogo.
def fin(B, part, a, r0, r1, h, t, cols):
    """Raiz em aleta (sapopema): uma lâmina triangular do tronco até o chão."""
    c, s = math.cos(a), math.sin(a)
    n = np.array([-s, c, 0]) * t / 2
    P = []
    for p in ([r0 * c, r0 * s, -0.05], [r0 * c, r0 * s, h], [r1 * c, r1 * s, -0.05], [(r0 + r1) * 0.45 * c, (r0 + r1) * 0.45 * s, h * 0.35]):
        P += [np.array(p) + n, np.array(p) - n]
    B.hull(part, P, by_normal(*cols), ST)


def canopy_layer(B, c, rx_, ry_, h, seed, cols):
    """Camada de copa achatada (o 'guarda-chuva' das árvores de selva): disco facetado com o topo mais claro."""
    g = np.random.default_rng(seed)
    n = 9
    rot = g.uniform(0, 1)
    top = [[c[0] + rx_ * 0.72 * math.cos(a) * g.uniform(.9, 1.08), c[1] + ry_ * 0.72 * math.sin(a) * g.uniform(.9, 1.08), c[2] + h * g.uniform(.85, 1.1)]
           for a in np.linspace(0, 2 * math.pi, n, endpoint=False) + rot]
    mid = [[c[0] + rx_ * math.cos(a) * g.uniform(.9, 1.1), c[1] + ry_ * math.sin(a) * g.uniform(.9, 1.1), c[2] + h * 0.35 + g.uniform(-.12, .12)]
           for a in np.linspace(0, 2 * math.pi, n, endpoint=False) + rot + 0.35]
    bot = [[c[0] + rx_ * 0.6 * math.cos(a), c[1] + ry_ * 0.6 * math.sin(a), c[2] - h * 0.2] for a in np.linspace(0, 2 * math.pi, 7, endpoint=False)]
    B.hull('canopy', top + mid + bot, by_normal(cols[1], cols[0], cols[2], thr=0.6), ST)


def vine(B, p, L, seed):
    g = np.random.default_rng(seed)
    p = np.asarray(p, float)
    pts = [p, p + [g.uniform(-.1, .1), g.uniform(-.1, .1), -L * 0.45], p + [g.uniform(-.15, .15), g.uniform(-.15, .15), -L]]
    tube(B, 'vines', pts, [0.035, 0.03, 0.02], 'pine', n=4)
    for k in range(3):
        q = pts[1] + (pts[2] - pts[1]) * (0.2 + 0.3 * k)
        a = g.uniform(0, 2 * math.pi)
        strand(B, 'vines', [q, q + [0.12 * math.cos(a), 0.12 * math.sin(a), -0.05], q + [0.2 * math.cos(a), 0.2 * math.sin(a), -0.16]],
               [0.03, 0.12, 0], [0.008, 0.008, 0], 'fern', ST, np.array([0, 0, 1.0]))


def kapok():
    """Sumaúma: o gigante da selva. Tronco alto e cinza, raízes em aleta e copa em dois andares bem largos."""
    B = Builder()
    H = 6.2
    tube(B, 'trunk', [[0, 0, -0.05], [0.06, 0.03, 2.0], [-0.05, 0.0, 4.2], [0.02, 0.02, H]], [0.62, 0.44, 0.36, 0.3], 'kapok', n=8)
    for k in range(6):
        fin(B, 'roots', 2 * math.pi * k / 6 + 0.25, 0.25, 1.25 + 0.15 * (k % 2), 1.7, 0.12, ('wood_g', 'kapok', 'bark_d'))
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.4
        tube(B, 'branch', [[0, 0, H - 0.4], [1.1 * math.cos(a), 1.1 * math.sin(a), H + 0.35], [1.9 * math.cos(a), 1.9 * math.sin(a), H + 0.6]],
             [0.16, 0.1, 0.06], 'bark_d', n=5)
    cols = ('jleaf', 'leaf_l', 'jleaf_d')
    canopy_layer(B, (0, 0, H + 0.5), 3.0, 2.8, 0.9, 401, cols)
    canopy_layer(B, (0.3, -0.2, H + 1.45), 2.0, 1.9, 0.8, 402, cols)
    for k in range(5):     # tufos por cima da copa: quebram o disco liso
        a = 2 * math.pi * k / 5 + 0.5
        leafy(B, 'canopy', (1.7 * math.cos(a), 1.6 * math.sin(a), H + 1.1), (0.95, 0.9, 0.6), 405 + k, ('jleaf', 'leaf_l', 'jleaf_d'))
    for k, a in enumerate((0.9, 2.6, 4.4)):
        canopy_layer(B, (2.2 * math.cos(a), 2.1 * math.sin(a), H + 0.25), 1.1, 1.0, 0.6, 412 + k, cols)
    for k, a in enumerate((0.3, 1.9, 3.5, 5.0)):
        vine(B, (2.1 * math.cos(a), 2.0 * math.sin(a), H + 0.25), 1.6 + 0.4 * (k % 2), 410 + k)
    return B, {}


def jungle_tree():
    """Árvore de selva de tronco torto que se abre em dois, com copas em tufos e cipós."""
    B = Builder()
    tube(B, 'trunk', [[0, 0, -0.05], [0.15, 0.05, 1.5], [0.05, 0.0, 2.6]], [0.36, 0.28, 0.24], 'bark', n=7)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.7
        fin(B, 'roots', a, 0.2, 0.85, 0.9, 0.1, ('bark_l', 'bark', 'bark_d'))
    forks = ((0.9, 0.3, 4.4), (-0.8, -0.2, 4.6), (0.1, 0.9, 4.2))
    for k, (x, y, z) in enumerate(forks):
        tube(B, 'branch', [[0.05, 0, 2.4], [x * 0.5, y * 0.5, (2.4 + z) / 2 + 0.2], [x, y, z]], [0.2, 0.15, 0.11], 'bark', n=6)
    cols = ('jleaf', 'leaf_l', 'jleaf_d')
    for k, (x, y, z) in enumerate(forks):
        canopy_layer(B, (x * 1.25, y * 1.25, z + 0.1), 1.6, 1.5, 0.95, 420 + k, cols)
    canopy_layer(B, (0, 0.1, 5.4), 1.5, 1.4, 0.8, 424, ('leaf_y', 'leaf_l', 'jleaf'))
    for k, (x, y) in enumerate(((1.8, 0.6), (-1.6, -0.6), (0.3, 1.9), (-0.6, 1.2))):
        vine(B, (x, y, 4.2), 1.5 + 0.3 * (k % 2), 430 + k)
    return B, {}


def palm(v=1):
    """Palmeira: tronco fino em arco, com anéis, e uma coroa de folhas compridas que caem em arco."""
    B = Builder()
    g = np.random.default_rng(440 + v)
    H = 5.4 if v == 1 else 4.3
    lean = 0.9 if v == 1 else -0.6
    pts = [[0, 0, -0.05], [lean * 0.15, 0, H * 0.35], [lean * 0.45, 0, H * 0.7], [lean, 0.05, H]]
    tube(B, 'trunk', pts, [0.2, 0.16, 0.14, 0.12], 'bark_l', n=6)
    P = np.asarray(pts, float)
    for k in range(1, 9):
        u = k / 9
        i = min(2, int(u * 3))
        t = u * 3 - i
        c = P[i] + (P[i + 1] - P[i]) * t
        ngon(B, 'rings', c - [0, 0, 0.03], 0.2 - 0.07 * u, 0.06, 6, 'bark_d')
    top = np.array([lean, 0.05, H])
    ngon(B, 'crown', top - [0, 0, 0.15], 0.16, 0.25, 6, 'palm_d')
    n = 9
    for k in range(n):
        a = 2 * math.pi * k / n + g.uniform(-0.15, 0.15)
        L = g.uniform(2.0, 2.5)
        d = np.array([math.cos(a), math.sin(a), 0])
        p0 = top + [0, 0, 0.05]
        p1 = p0 + d * L * 0.35 + [0, 0, 0.35]
        p2 = p0 + d * L * 0.7 + [0, 0, 0.15]
        p3 = p0 + d * L + [0, 0, -0.45]
        strand(B, 'fronds', [p0, p1, p2, p3], [0.08, 0.62, 0.48, 0], [0.02, 0.02, 0.02, 0],
               ('palm', 'leaf_l', 'palm_d')[k % 3], ST, np.array([0, 0, 1.0]))
    for k in range(3):
        a = 2 * math.pi * k / 3
        leafy(B, 'coco', top + [0.18 * math.cos(a), 0.18 * math.sin(a), -0.22], (0.12, 0.12, 0.13), 450 + k, ('bark', 'bark_l', 'bark_d'), sub=0)
    return B, {}


def banana():
    """Bananeira-do-mato: folhas largas e compridas saindo de um caule curto (o miúdo grande da selva)."""
    B = Builder()
    g = np.random.default_rng(461)
    tube(B, 'stem', [[0, 0, -0.03], [0.02, 0, 0.7], [0, 0.02, 1.15]], [0.13, 0.1, 0.08], 'palm_d', n=6)
    for k in range(7):
        a = 2 * math.pi * k / 7 + g.uniform(-0.2, 0.2)
        L = g.uniform(1.2, 1.6)
        d = np.array([math.cos(a), math.sin(a), 0])
        z0 = 0.7 + 0.08 * k
        p0 = np.array([0, 0, z0])
        p1 = p0 + d * L * 0.3 + [0, 0, 0.45]
        p2 = p0 + d * L * 0.7 + [0, 0, 0.42]
        p3 = p0 + d * L + [0, 0, 0.1]
        strand(B, 'leaves', [p0, p1, p2, p3], [0.05, 0.55, 0.5, 0], [0.02, 0.02, 0.02, 0],
               ('leaf_l', 'jleaf', 'leaf_y')[k % 3], ST, np.array([0, 0, 1.0]))
    return B, {}


def jungle_bush():
    """Moita da selva: tufos baixos de folha larga com umas flores (rosa e laranja) por cima."""
    B = Builder()
    g = np.random.default_rng(471)
    for k in range(5):
        a = 2 * math.pi * k / 5 + 0.3
        leafy(B, 'bush', (0.38 * math.cos(a), 0.38 * math.sin(a), 0.3), (0.5, 0.48, 0.36), 472 + k, ('jleaf_d', 'jleaf', 'leaf_l'))
    leafy(B, 'bush', (0, 0, 0.6), (0.45, 0.43, 0.34), 478, ('jleaf', 'leaf_l', 'jleaf_d'))
    for k in range(10):
        a = 2 * math.pi * k / 10 + g.uniform(-.3, .3)
        r = g.uniform(0.15, 0.7)
        hit = B.cast(['bush'], (r * math.cos(a), r * math.sin(a), 3.0), -Z)
        if hit is not None:
            B.decal('flowers', ['bush'], hit, poly_circle(0.06, 5, a), 'paint_r' if k % 2 else 'gold', offset=0.01)
    return B, {}


# ------------------------------------------------------------------ acampamento goblin
def tent():
    """Tenda cônica de couro remendado: varas saindo da ponta, porta escura na frente, caveira e ossos pendurados."""
    B = Builder()
    g = np.random.default_rng(401)
    R, H, n = 1.55, 2.9, 9
    base = [[R * math.cos(a) * g.uniform(0.95, 1.05), R * math.sin(a) * g.uniform(0.95, 1.05), 0.0] for a in np.linspace(0, 2 * math.pi, n, endpoint=False) - math.pi / 2]
    mid = [[R * 0.55 * math.cos(a), R * 0.55 * math.sin(a), H * 0.55] for a in np.linspace(0, 2 * math.pi, n, endpoint=False) - math.pi / 2 + 0.2]
    B.hull('tent', base + mid + [[0, 0, H]], by_normal('hide_l', 'hide', 'hide_d', thr=0.4), ST)
    for k in range(6):
        a = 2 * math.pi * k / 6 + 0.25
        tube(B, 'poles', [[R * 0.98 * math.cos(a), R * 0.98 * math.sin(a), 0.0], [0.08 * math.cos(a), 0.08 * math.sin(a), H - 0.15], [-0.35 * math.cos(a), -0.35 * math.sin(a), H + 0.6]],
             [0.045, 0.04, 0.03], 'wood', n=4)
    tube(B, 'rope', [[0.25, 0, H - 0.25], [-0.25, 0.02, H - 0.25]], [0.06, 0.06], 'rope', n=6)
    # porta: triângulo escuro e a aba presa de lado
    hit = B.cast(['tent'], (0, -3, 0.75), Y)
    if hit is not None:
        B.decal('door', ['tent'], hit, [(-0.5, -0.74), (0.5, -0.74), (0.12, 0.6), (-0.12, 0.6)], 'dark', offset=0.004, up=Z, fan=False)
    B.hull('flap', [[0.45, -1.5, 0.0], [0.75, -1.38, 0.0], [0.15, -1.15, 1.45], [0.62, -1.36, 0.45], [0.32, -1.28, 0.9], [0.5, -1.42, 0.3]], by_normal('hide_d', 'patch'), ST)
    tube(B, 'rope', [[0.68, -1.42, 0.55], [0.52, -1.32, 0.62]], [0.025, 0.025], 'rope', n=4)
    for k, (a, z, col) in enumerate(((1.3, 0.9, 'patch'), (2.6, 1.4, 'patch_r'), (-0.4, 1.2, 'patch'), (3.6, 0.6, 'hide_d'), (0.6, 1.9, 'patch_r'))):
        d = np.array([math.cos(a - math.pi / 2), math.sin(a - math.pi / 2), 0])
        hit = B.cast(['tent'], d * 3 + [0, 0, z], -d)
        if hit is not None:
            sh = [(x * 0.9, y) for x, y in ((-0.22, -0.18), (0.2, -0.2), (0.24, 0.17), (-0.18, 0.2))]
            B.decal('patches', ['tent'], hit, sh, col, offset=0.004, up=Z, fan=False)
            for j in range(4):
                xx = -0.2 + j * 0.13
                B.decal('stitch', ['tent'], (hit[0] + np.array([0, 0, 0.2]) + np.cross(Z, hit[1]) * xx, hit[1], hit[2]), [(-0.012, -0.03), (0.012, -0.03), (0.012, 0.03), (-0.012, 0.03)], 'bone_d', offset=0.006, up=Z, fan=False)
    # pintura de guerra: mão vermelha
    hit = B.cast(['tent'], (-2.2, -2.2, 1.6), (1, 1, 0))
    if hit is not None:
        B.decal('paint', ['tent'], hit, [(-0.12, -0.15), (0.12, -0.15), (0.14, 0.05), (0.2, 0.22), (0.08, 0.1), (0.03, 0.27), (-0.03, 0.1), (-0.12, 0.22), (-0.15, 0.05)], 'paint_r', offset=0.005, up=Z)
    skull(B, 'skull', (0, -0.35, H + 0.15), 1.4, R=rx(-0.2), col='bone', eyes='dark')
    for k, x in enumerate((-0.55, -0.35)):
        tube(B, 'bones', [[x, -1.28, 1.35 - 0.1 * k], [x, -1.33, 1.0 - 0.1 * k]], [0.006, 0.006], 'rope', n=3)
        bone_long(B, 'bones', [x - 0.08, -1.35, 0.98 - 0.1 * k], [x + 0.08, -1.35, 0.9 - 0.1 * k], r=0.018)
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.9
        p = np.array([R * 1.45 * math.cos(a), R * 1.45 * math.sin(a), 0])
        tube(B, 'stakes', [p, p + [0, 0, 0.25]], [0.03, 0.02], 'wood_d', n=4)
        tube(B, 'rope', [p + [0, 0, 0.2], np.array([R * 0.75 * math.cos(a), R * 0.75 * math.sin(a), H * 0.5])], [0.01, 0.01], 'rope', n=3)
    return B, {'spawn': [0, -1.7, 0], 'footprint': [3.4, 3.4]}


def tent_long():
    """Tenda comprida de cumeeira: duas águas de couro sobre varas cruzadas, estandarte vermelho no alto."""
    B = Builder()
    L, W, H = 3.0, 1.5, 2.2
    for side in (-1, 1):
        pts = [[x, side * W, 0.0] for x in (-L / 2, L / 2)] + [[x, 0, H] for x in (-L / 2 + 0.05, L / 2 - 0.05)]
        pts += [[p[0], p[1] - side * 0.07, p[2] + 0.04] for p in pts]
        B.hull('tent', pts, by_normal('hide_l', 'hide' if side < 0 else 'hide_d', thr=0.3), ST)
    B.hull('tent', [[L / 2 - 0.1, y, z] for y, z in ((-W, 0), (W, 0), (0, H))] + [[L / 2 - 0.02, y, z] for y, z in ((-W, 0), (W, 0), (0, H))], 'hide_d', ST)
    B.hull('tent', [[-L / 2 + 0.1, y, z] for y, z in ((-W, 0), (W, 0), (0, H))] + [[-L / 2 + 0.02, y, z] for y, z in ((-W, 0), (W, 0), (0, H))], 'hide_d', ST)
    for x in (-L / 2 - 0.05, L / 2 + 0.05):
        for side in (-1, 1):
            tube(B, 'poles', [[x, side * (W + 0.1), -0.02], [x, -side * 0.35, H + 0.45]], [0.05, 0.04], 'wood', n=4)
    tube(B, 'poles', [[-L / 2 - 0.3, 0, H + 0.05], [L / 2 + 0.3, 0, H + 0.05]], [0.05, 0.05], 'wood_d', n=5)
    # a porta fica na ponta da frente (-Y no jogo vira +z): a tenda está deitada ao longo de X, então a porta é na lateral -Y
    hit = B.cast(['tent'], (0, -3, 0.6), Y)
    if hit is not None:
        B.decal('door', ['tent'], hit, [(-0.48, -0.62), (0.48, -0.62), (0.3, 0.42), (-0.3, 0.42)], 'dark', offset=0.004, up=Z, fan=False)
    for k, (x, z, col) in enumerate(((-1.0, 1.0, 'patch'), (1.05, 0.7, 'patch_r'), (0.8, 1.5, 'patch'))):
        hit = B.cast(['tent'], (x, -3, z), Y)
        if hit is not None:
            B.decal('patches', ['tent'], hit, [(-0.2, -0.16), (0.22, -0.15), (0.2, 0.16), (-0.18, 0.18)], col, offset=0.004, up=Z, fan=False)
    tube(B, 'banner', [[L / 2 + 0.05, -0.35, H + 0.45], [L / 2 + 0.05, -0.35, H + 1.5]], [0.035, 0.03], 'wood_d', n=4)
    pts = [(0, 0), (0.75, 0), (0.75, -0.55), (0.55, -0.4), (0.4, -0.62), (0.22, -0.45), (0.0, -0.6)]
    B.hull('banner', [[L / 2 + 0.05 + px * 0 + 0.0, -0.35 - px, H + 1.45 + pz] for px, pz in pts] + [[L / 2 + 0.08, -0.35 - px, H + 1.45 + pz] for px, pz in pts], 'cloth_r', ST)
    skull(B, 'skull', (-L / 2 - 0.05, -0.32, H + 0.5), 1.2, R=rz(0.4), col='bone')
    return B, {'spawn': [0, -1.75, 0], 'footprint': [3.6, 3.4]}


def campfire(big=False):
    B = Builder()
    g = np.random.default_rng(411 + big)
    s = 1.35 if big else 1.0
    B.hull('ash', [[x * s, y * s, z] for x, y in blob(0.55, 9, 1, 0.15) for z in (0.0, 0.02)], 'ash', ST)
    n = 9
    for k in range(n):
        a = 2 * math.pi * k / n
        gomo(B, 'stones', (0.62 * s * math.cos(a), 0.62 * s * math.sin(a), 0.08), (0.16 * s, 0.13 * s, 0.11), by_normal('stone_l', 'stone_d'), ST, seed=k, jitter=0.18)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.4
        d = np.array([math.cos(a), math.sin(a), 0])
        tube(B, 'logs', [d * 0.45 * s + [0, 0, 0.06], d * 0.05 + [0, 0, 0.42 * s]], [0.07, 0.05], 'bark_l' if k % 2 else 'bark', n=5)
    for k, (dx, dy, h, r) in enumerate(((0, 0, 0.85, 0.22), (0.12, 0.05, 0.6, 0.14), (-0.1, 0.08, 0.55, 0.13), (0.02, -0.12, 0.5, 0.12))):
        c = np.array([dx * s, dy * s, 0.05])
        ring = [c + [r * s * math.cos(a), r * s * math.sin(a), 0.08] for a in np.linspace(0, 2 * math.pi, 5, endpoint=False) + k]
        mid = [c + [r * s * 0.6 * math.cos(a), r * s * 0.6 * math.sin(a), h * s * 0.5] for a in np.linspace(0, 2 * math.pi, 5, endpoint=False) + k + 0.5]
        B.hull('fire', ring + mid + [c + [g.uniform(-0.05, 0.05), g.uniform(-0.05, 0.05), h * s]], 'glow_fire', ST)
    return B, {'lights': [{'pos': [0, 0, 0.7 * s], 'color': '#ff8a2a', 'range': 7.0 if big else 5.5}]}


def cauldron():
    B = Builder()
    ring = lambda r, z, m=10: [[r * math.cos(a), r * math.sin(a), z] for a in np.linspace(0, 2 * math.pi, m, endpoint=False)]
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.3
        tube(B, 'legs', [[0.48 * math.cos(a), 0.48 * math.sin(a), 0.0], [0.4 * math.cos(a), 0.4 * math.sin(a), 0.35]], [0.04, 0.04], 'iron', n=4)
    B.hull('pot', ring(0.3, 0.3) + ring(0.55, 0.55) + ring(0.56, 0.78) + ring(0.5, 0.95), by_normal('iron_l', 'iron'), ST)
    B.hull('pot', ring(0.52, 0.93) + ring(0.58, 0.97) + ring(0.58, 1.02), 'iron_l', ST)
    B.hull('brew', ring(0.5, 0.95) + ring(0.5, 1.0), 'glow_brew', ST)
    g = np.random.default_rng(421)
    for k in range(5):
        a, r = g.uniform(0, 2 * math.pi), g.uniform(0, 0.35)
        gomo(B, 'bubbles', (r * math.cos(a), r * math.sin(a), 1.02), (0.05, 0.05, 0.04), 'glow_brew', ST, seed=k)
    tube(B, 'ladle', [[0.1, 0.05, 0.85], [0.35, 0.2, 1.35], [0.45, 0.27, 1.5]], [0.025, 0.025, 0.02], 'wood', n=4)
    for k in range(3):
        a = 2 * math.pi * k / 3 + 1.1
        d = np.array([math.cos(a), math.sin(a), 0])
        tube(B, 'logs', [d * 0.55 + [0, 0, 0.05], d * 0.05 + [0, 0, 0.2]], [0.06, 0.05], 'bark_l' if k % 2 else 'bark', n=5)
    for k in range(4):
        a = 2 * math.pi * k / 4
        c = np.array([0.12 * math.cos(a), 0.12 * math.sin(a), 0.02])
        B.hull('fire', [c + [0.1 * math.cos(t), 0.1 * math.sin(t), 0] for t in np.linspace(0, 2 * math.pi, 5, endpoint=False)] + [c + [0, 0, 0.28]], 'glow_fire', ST)
    for k in range(3):
        skull(B, 'skulls', (0.85 + 0.15 * k, -0.25 + 0.28 * k, 0.07), 0.9, R=rz(0.6 * k - 0.4), col='bone')
    return B, {'lights': [{'pos': [0, 0, 1.2], 'color': '#9dff5a', 'range': 5.0}, {'pos': [0, 0, 0.2], 'color': '#ff8a2a', 'range': 3.0}]}


def spit_roast():
    B = Builder()
    for sx in (-1, 1):
        tube(B, 'posts', [[sx * 0.85, 0, 0], [sx * 0.85, 0, 0.85]], [0.05, 0.04], 'wood', n=4)
        for k in (-1, 1):
            tube(B, 'posts', [[sx * 0.85, 0, 0.8], [sx * 0.85, k * 0.12, 1.0]], [0.03, 0.025], 'wood', n=4)
    tube(B, 'spit', [[-1.05, 0, 0.92], [1.05, 0, 0.92]], [0.02, 0.02], 'iron', n=4)
    tube(B, 'spit', [[1.05, 0, 0.92], [1.05, 0, 0.75], [1.15, 0, 0.75]], [0.018, 0.018, 0.018], 'iron', n=4)
    gomo(B, 'meat', (0, 0, 0.92), (0.42, 0.24, 0.22), by_normal('meat', 'meat_d'), ST, seed=431, jitter=0.12)
    gomo(B, 'meat', (0.42, 0, 0.92), (0.14, 0.12, 0.12), 'meat_d', ST, seed=432)
    for sx in (-1, 1):
        tube(B, 'meat', [[sx * 0.15, 0, 0.85], [sx * 0.25, -0.12, 0.62], [sx * 0.24, -0.15, 0.55]], [0.05, 0.04, 0.03], 'meat_d', n=4)
        bone_long(B, 'meat', [sx * 0.24, -0.15, 0.55], [sx * 0.26, -0.2, 0.45], r=0.016)
    sub, meta = campfire(False)
    off = len(B.V)
    V, F, C, W, P = sub.finalize()
    for v in V:
        B.v(v * [0.8, 0.8, 0.75], ST(v))
    for f, c, p in zip(F, C, P):
        B.f([i + off for i in f], c, p)
    return B, {'lights': [{'pos': [0, 0, 0.5], 'color': '#ff8a2a', 'range': 5.0}]}


def totem():
    B = Builder()
    g = np.random.default_rng(441)
    cbox(B, 'base', (0, 0, 0.12), (0.7, 0.7, 0.24), by_normal('stone_l', 'stone_d'), ch=0.04, jit=0.02, seed=1)
    ngon(B, 'pole', (0, 0, 0.2), 0.2, 3.0, 7, by_normal('wood_l', 'wood_g'), top_inset=0.04)
    for k, z in enumerate((0.85, 1.75)):
        cbox(B, 'face', (0, 0, z), (0.5, 0.46, 0.62), by_normal('wood_l', 'wood'), ch=0.04)
        hit = B.cast(['face'], (0, -2, z + 0.12), Y)
        if hit is not None:
            for sx in (-1, 1):
                B.decal('eyes', ['face'], (hit[0] + np.array([sx * 0.11, 0, 0]), hit[1], hit[2]), [(-0.06, -0.035), (0.06, -0.02), (0.05, 0.035), (-0.06, 0.02)] if sx < 0 else [(-0.06, -0.02), (0.06, -0.035), (0.06, 0.02), (-0.05, 0.035)],
                        'glow_red' if k == 1 else 'dark', offset=0.004, up=Z)
            B.decal('mouth', ['face'], (hit[0] + np.array([0, 0, -0.24]), hit[1], hit[2]), [(-0.16, -0.06), (0.16, -0.06), (0.13, 0.05), (-0.13, 0.05)], 'dark', offset=0.004, up=Z)
            for j in range(4):
                xx = -0.11 + j * 0.075
                B.decal('teeth', ['face'], (hit[0] + np.array([xx, 0, -0.2 + (0.0 if j % 2 else -0.05)]), hit[1], hit[2]), [(-0.022, 0.0), (0.022, 0.0), (0.0, -0.06 if j % 2 else 0.06)], 'bone', offset=0.006, up=Z, fan=False)
            B.decal('paint', ['face'], (hit[0] + np.array([0, 0, 0.24]), hit[1], hit[2]), [(-0.25, -0.03), (0.25, -0.03), (0.25, 0.03), (-0.25, 0.03)], 'paint_r', offset=0.004, up=Z, fan=False)
        cbox(B, 'nose', (0, -0.26, z - 0.02), (0.1, 0.1, 0.16), 'wood', taper=0.6)
    for sx in (-1, 1):
        tube(B, 'horns', [[sx * 0.2, 0, 2.55], [sx * 0.5, -0.05, 2.75], [sx * 0.62, -0.1, 3.1], [sx * 0.55, -0.12, 3.35]], [0.08, 0.06, 0.04, 0.012], 'bone', n=5)
        cbox(B, 'arms', (sx * 0.45, 0, 2.2), (0.55, 0.12, 0.12), 'wood_d', R=ry(sx * 0.25))
        for j in range(2):
            strand(B, 'feathers', [[sx * 0.68, -0.05, 2.25 - 0.1 * j], [sx * 0.72, -0.08, 1.95 - 0.1 * j], [sx * 0.7, -0.1, 1.7 - 0.1 * j]], [0.09, 0.07, 0], [0.01, 0.01, 0],
                   'cloth_r' if j == 0 else 'paint_w', ST, np.array([0, -1.0, 0]))
    skull(B, 'skull', (0, -0.05, 3.3), 1.9, col='bone')
    for k in range(3):
        a = 2 * math.pi * k / 3
        hit = B.cast(['pole'], (2 * math.cos(a), 2 * math.sin(a), 0.4), (-math.cos(a), -math.sin(a), 0))
        if hit is not None:
            B.decal('paint', ['pole'], hit, [(-0.06, -0.08), (0.06, -0.08), (0.06, 0.08), (-0.06, 0.08)], 'paint_b' if k else 'paint_r', offset=0.004, up=Z)
    return B, {'lights': [{'pos': [0, -0.4, 1.9], 'color': '#ff3b2a', 'range': 2.5}]}


def palisade(broken=False):
    B = Builder()
    g = np.random.default_rng(451 + broken)
    B.hull('mound', [[x, y, z] for x in (-1.05, 1.05) for y in (-0.32, 0.32) for z in (-0.02,)] + [[x, y, 0.16] for x in (-0.95, 0.95) for y in (-0.15, 0.15)],
           by_normal('soil_l', 'soil'), ST)
    xs = np.linspace(-0.86, 0.86, 7)
    for k, x in enumerate(xs):
        if broken and k in (2, 3):
            continue
        h = g.uniform(1.65, 2.1) * (0.6 if broken and k == 4 else 1.0)
        tilt = rx(g.uniform(-0.05, 0.05)) @ ry(g.uniform(-0.04, 0.04))
        c = np.array([x, g.uniform(-0.03, 0.03), 0.0])
        ring = lambda r, z: [c + tilt @ np.array([r * math.cos(a), r * math.sin(a), z]) for a in np.linspace(0, 2 * math.pi, 6, endpoint=False) + k]
        B.hull('stakes', ring(0.13, 0.0) + ring(0.12, h - 0.25), by_normal('wood_l', 'wood_g' if k % 2 else 'wood'), ST)
        B.hull('stakes', ring(0.12, h - 0.25) + [c + tilt @ np.array([0, 0, h])], by_normal('wood_l', 'wood_l'), ST)
    for z in (0.55, 1.25):
        tube(B, 'rope', [[-1.0, -0.15, z], [1.0, -0.15, z + 0.03]], [0.03, 0.03], 'rope', n=4)
    if broken:
        tube(B, 'fallen', [[-0.2, -0.5, 0.12], [0.9, -0.95, 0.1]], [0.12, 0.1], 'wood', n=6)
        B.hull('fallen', [[0.9, -0.95, 0.1], [1.2, -1.1, 0.1], [0.92, -0.86, 0.2], [0.92, -1.04, 0.0], [0.86, -1.0, 0.16]], 'wood_l', ST)
    return B, {}


def rack():
    """Armas dos goblins: cavalete com lanças e machados toscos, um escudo de couro pintado."""
    B = Builder()
    for sx in (-1, 1):
        tube(B, 'frame', [[sx * 0.8, -0.35, 0], [sx * 0.8, 0, 1.3]], [0.045, 0.04], 'wood', n=4)
        tube(B, 'frame', [[sx * 0.8, 0.35, 0], [sx * 0.8, 0, 1.3]], [0.045, 0.04], 'wood', n=4)
    tube(B, 'frame', [[-0.95, 0, 1.25], [0.95, 0, 1.25]], [0.04, 0.04], 'wood_d', n=4)
    for k in range(4):
        x = -0.55 + k * 0.36
        tube(B, 'spears', [[x - 0.05, -0.5, 0.0], [x + 0.08, 0.05, 1.9]], [0.025, 0.02], 'wood_l', n=4)
        tip = np.array([x + 0.08, 0.05, 1.9])
        d = norm(np.array([0.13, 0.55, 1.9]))
        B.hull('spears', [tip + d * 0.25, tip + [0.06, 0, 0], tip - [0.06, 0, 0], tip + [0, 0.03, 0], tip - [0, 0.03, 0]], 'iron_l' if k % 2 else 'rust', ST)
    tube(B, 'axe', [[0.75, 0.3, 0.0], [0.62, 0.05, 1.1]], [0.03, 0.03], 'wood', n=4)
    B.hull('axe', [[0.62 + dx, 0.05 + dy, 0.95 + dz] for dx, dz in ((0.0, 0.0), (0.0, 0.18), (0.25, -0.05), (0.27, 0.25)) for dy in (-0.02, 0.02)], 'rust', ST)
    ngon(B, 'shield', (-0.95, -0.42, 0.45), 0.4, 0.06, 9, by_normal('hide', 'hide_d'), R=rx(math.pi / 2 - 0.3) @ rz(0.0))
    hit = B.cast(['shield'], (-0.95, -2, 0.5), Y)
    if hit is not None:
        B.decal('paint', ['shield'], hit, [(-0.12, 0.2), (0.12, 0.2), (0.22, -0.02), (0.0, -0.25), (-0.22, -0.02)], 'paint_r', offset=0.005, up=Z)
        B.decal('paint', ['shield'], hit, poly_circle(0.06, 6), 'paint_w', offset=0.008, up=Z)
    return B, {}


def banner():
    B = Builder()
    tube(B, 'pole', [[0, 0, -0.1], [0.02, 0, 3.2]], [0.045, 0.035], 'wood', n=5)
    B.hull('tip', [[0.02, 0, 3.6], [0.09, 0, 3.2], [-0.05, 0, 3.2], [0.02, 0.03, 3.25], [0.02, -0.03, 3.25]], 'rust', ST)
    tube(B, 'pole', [[-0.05, -0.04, 3.05], [0.95, -0.04, 3.05]], [0.025, 0.025], 'wood_d', n=4)
    pts = [(0.0, 3.05), (0.92, 3.05), (0.92, 1.55), (0.75, 1.75), (0.6, 1.45), (0.42, 1.7), (0.25, 1.48), (0.05, 1.6)]
    B.hull('cloth', [[x, y, z] for x, z in pts for y in (-0.09, -0.06)], by_normal('cloth_r', 'cloth_r_d'), ST)
    hit = B.cast(['cloth'], (0.46, -1, 2.35), Y)
    if hit is not None:
        skull_shape = [(-0.2, 0.22), (0.2, 0.22), (0.24, 0.0), (0.12, -0.12), (0.1, -0.25), (-0.1, -0.25), (-0.12, -0.12), (-0.24, 0.0)]
        B.decal('emblem', ['cloth'], hit, skull_shape, 'paint_w', offset=0.003, up=Z)
        for sx in (-1, 1):
            B.decal('emblem', ['cloth'], (hit[0] + np.array([sx * 0.09, -0.003, 0.03]), hit[1], hit[2]), poly_circle(0.055, 5), 'cloth_r_d', offset=0.006, up=Z)
    for k in range(3):
        strand(B, 'feathers', [[0.0, -0.02, 3.0 - 0.05 * k], [-0.08, -0.04, 2.75 - 0.05 * k], [-0.06, -0.05, 2.5 - 0.05 * k]], [0.07, 0.05, 0], [0.01, 0.01, 0],
               ['paint_w', 'cloth_r', 'paint_b'][k], ST, np.array([0, -1.0, 0]))
    B.hull('base', [[x, y, z] for x, y in blob(0.3, 7, 2) for z in (-0.02, 0.1)], by_normal('stone_l', 'stone_d'), ST)
    return B, {}


def bone_pile():
    B = Builder()
    g = np.random.default_rng(461)
    B.hull('dirt', [[x, y, z] for x, y in blob(0.6, 9, 3) for z in (-0.02, 0.06)], 'soil_d', ST)
    for k in range(9):
        a = g.uniform(0, 2 * math.pi)
        p = np.array([g.uniform(-0.4, 0.4), g.uniform(-0.35, 0.35), 0.1 + g.uniform(0, 0.12)])
        d = np.array([math.cos(a), math.sin(a), g.uniform(-0.2, 0.2)]) * g.uniform(0.18, 0.3)
        bone_long(B, 'bones', p - d, p + d, r=0.022)
    for k, (x, y, z, s) in enumerate(((0.05, -0.1, 0.22, 1.6), (-0.3, 0.15, 0.15, 1.3), (0.35, 0.2, 0.13, 1.2))):
        skull(B, 'skulls', (x, y, z), s, R=rz(g.uniform(-0.6, 0.6)), col='bone')
    return B, {}


def loot():
    """O tesouro do bando: baú aberto com moedas, sacos e uma caixa."""
    B = Builder()
    g = np.random.default_rng(471)
    cbox(B, 'chest', (0, 0, 0.25), (0.9, 0.55, 0.5), by_normal('wood_l', 'wood'), ch=0.03)
    for x in (-0.38, 0.38):
        cbox(B, 'chest', (x, 0, 0.25), (0.06, 0.58, 0.52), 'iron')
    B.hull('lid', [[x, y, z] for x in (-0.45, 0.45) for (y, z) in ((0.27, 0.5), (0.4, 0.95), (0.33, 0.98), (0.2, 0.52))], by_normal('wood_l', 'wood_d'), ST)
    B.hull('coins', [[x, y, z] for x, y in blob(0.36, 9, 4) for z in (0.45, 0.5)] + [[0, 0, 0.62]], by_normal('gold', 'gold_d'), ST)
    for k in range(10):
        a, r = g.uniform(0, 2 * math.pi), g.uniform(0.5, 0.85)
        ngon(B, 'coins', (r * math.cos(a), r * math.sin(a) - 0.2, 0.0), 0.06, 0.015, 6, 'gold', R=rx(g.uniform(-0.2, 0.2)))
    for k, (x, y, s) in enumerate(((0.85, 0.25, 1.0), (-0.8, 0.3, 0.85))):
        gomo(B, 'sacks', (x, y, 0.25 * s), (0.28 * s, 0.24 * s, 0.26 * s), by_normal('hide_l', 'hide'), ST, seed=k, jitter=0.08)
        gomo(B, 'sacks', (x, y, 0.53 * s), (0.11 * s, 0.1 * s, 0.08 * s), 'rope', ST, seed=k + 5)
    ngon(B, 'gem', (-0.25, -0.45, 0.0), 0.07, 0.1, 5, 'glow_red')
    return B, {}


def hide_rack():
    B = Builder()
    for sx in (-1, 1):
        tube(B, 'frame', [[sx * 0.75, 0, 0], [sx * 0.7, 0, 1.75]], [0.045, 0.04], 'wood', n=4)
    for z in (0.35, 1.65):
        tube(B, 'frame', [[-0.85, 0, z], [0.85, 0, z]], [0.035, 0.035], 'wood_d', n=4)
    B.hull('hide', [[x, -0.03, z] for x, z in ((-0.6, 0.45), (0.58, 0.48), (0.66, 1.0), (0.55, 1.55), (-0.55, 1.58), (-0.67, 1.05))] +
           [[0.0, -0.06, 1.0]], by_normal('hide_l', 'hide'), ST)
    hit = B.cast(['hide'], (0, -1, 1.0), Y)
    if hit is not None:
        B.decal('paint', ['hide'], hit, [(-0.2, -0.2), (0.2, -0.2), (0.0, 0.25)], 'paint_r', offset=0.004, up=Z)
    for x in (-0.55, -0.2, 0.2, 0.55):
        tube(B, 'rope', [[x, -0.03, 1.6], [x * 1.05, -0.02, 1.65]], [0.01, 0.01], 'rope', n=3)
    return B, {}


def lookout():
    """Torre de vigia goblin: quatro varas, plataforma de tábuas com parapeito, telhado de couro e escada."""
    B = Builder()
    s = 1.05
    P = 2.6
    for sx in (-1, 1):
        for sy in (-1, 1):
            tube(B, 'poles', [[sx * s * 1.12, sy * s * 1.12, 0], [sx * s, sy * s, P + 1.5]], [0.09, 0.07], 'wood', n=5)
    for z in (0.9, 1.8):
        for (a, b) in (((-1, -1), (1, 1)), ((1, -1), (-1, 1))):
            tube(B, 'braces', [[a[0] * s * 1.08, -s * 1.1, z - 0.4], [b[0] * s * 1.03, -s * 1.05, z + 0.4]], [0.035, 0.035], 'wood_d', n=4)
    cbox(B, 'deck', (0, 0, P), (2 * s + 0.5, 2 * s + 0.5, 0.12), by_normal('wood_l', 'wood_d'), ch=0.02)
    for k in range(6):
        y = -s - 0.2 + k * (2 * s + 0.4) / 5
        cbox(B, 'deck', (0, y, P + 0.065), (2 * s + 0.45, 0.04, 0.012), 'wood_d')
    for side in range(4):
        R = rz(side * math.pi / 2)
        for k in range(5):
            x = -s + k * s / 2
            tube(B, 'rail', [R @ np.array([x, -s - 0.2, P]), R @ np.array([x, -s - 0.2, P + 0.75])], [0.03, 0.03], 'wood_g', n=4)
        tube(B, 'rail', [R @ np.array([-s - 0.2, -s - 0.2, P + 0.75]), R @ np.array([s + 0.2, -s - 0.2, P + 0.75])], [0.035, 0.035], 'wood', n=4)
    B.hull('roof', [[sx * (s + 0.45), sy * (s + 0.45), P + 1.45] for sx in (-1, 1) for sy in (-1, 1)] + [[0, 0, P + 2.5]], by_normal('hide_l', 'hide', 'hide_d', thr=0.3), ST)
    hit = B.cast(['roof'], (0, -3, P + 1.75), Y)
    if hit is not None:
        B.decal('patch', ['roof'], hit, [(-0.3, -0.18), (0.3, -0.2), (0.25, 0.15), (-0.28, 0.18)], 'patch_r', offset=0.004, up=Z, fan=False)
    for sx in (-1, 1):
        tube(B, 'ladder', [[sx * 0.25, -s - 0.95, 0], [sx * 0.25, -s - 0.25, P + 0.05]], [0.035, 0.035], 'wood_l', n=4)
    for k in range(7):
        u = (k + 0.5) / 7
        y, z = -s - 0.95 + 0.7 * u, P * u
        tube(B, 'ladder', [[-0.25, y, z], [0.25, y, z]], [0.022, 0.022], 'wood', n=4)
    skull(B, 'skull', (s + 0.2, -s - 0.22, P + 0.85), 1.4, col='bone')
    tube(B, 'banner', [[-s, -s, P + 1.4], [-s, -s, P + 2.9]], [0.03, 0.025], 'wood_d', n=4)
    B.hull('banner', [[-s - px, -s - 0.02, P + 2.85 - pz] for px, pz in ((0, 0), (0.6, 0.05), (0.5, 0.3), (0.62, 0.5), (0, 0.45))] +
           [[-s - px, -s + 0.02, P + 2.85 - pz] for px, pz in ((0, 0), (0.6, 0.05), (0.5, 0.3), (0.62, 0.5), (0, 0.45))], 'cloth_r', ST)
    return B, {'footprint': [2.8, 3.8]}


PIECES = {
    'SM_Env_Forest_Ground_01': lambda: tile('Ground', 1),
    'SM_Env_Forest_Ground_02': lambda: tile('Ground', 2),
    'SM_Env_Forest_Ground_Far_01': lambda: tile('Far'),
    'SM_Env_Forest_Dirt_01': lambda: tile('Dirt'),
    'SM_Env_Forest_Dirt_Edge_01': lambda: tile('Edge'),
    'SM_Env_Forest_Dirt_Corner_01': lambda: tile('Corner'),
    'SM_Env_Forest_Dirt_Inner_01': lambda: tile('Inner'),
    'SM_Env_Forest_Path_01': lambda: tile('Path'),
    'SM_Env_Forest_Dirt_Edge_Path_01': lambda: tile('EdgePath'),
    'SM_Env_Tree_Pine_Big_01': lambda: pine_big(1),
    'SM_Env_Tree_Pine_Big_02': lambda: pine_big(2),
    'SM_Env_Tree_Forest_01': tree_forest,
    'SM_Env_Tree_Birch_01': birch,
    'SM_Env_Log_01': log,
    'SM_Env_Stump_Forest_01': stump,
    'SM_Env_Rocks_Moss_01': boulder,
    'SM_Env_Bush_Forest_01': bush,
    'SM_Env_Fern_01': fern,
    'SM_Env_Mushrooms_01': mushrooms,
    'SM_Env_Tree_Kapok_01': kapok,
    'SM_Env_Tree_Jungle_01': jungle_tree,
    'SM_Env_Tree_Palm_01': lambda: palm(1),
    'SM_Env_Tree_Palm_02': lambda: palm(2),
    'SM_Env_Plant_Banana_01': banana,
    'SM_Env_Bush_Jungle_01': jungle_bush,
    'SM_Bld_Goblin_Tent_01': tent,
    'SM_Bld_Goblin_Tent_02': tent_long,
    'SM_Bld_Goblin_Lookout_01': lookout,
    'SM_Prop_Campfire_01': lambda: campfire(False),
    'SM_Prop_Campfire_Big_01': lambda: campfire(True),
    'SM_Prop_Cauldron_01': cauldron,
    'SM_Prop_Spit_Roast_01': spit_roast,
    'SM_Prop_Goblin_Totem_01': totem,
    'SM_Env_Palisade_01': lambda: palisade(False),
    'SM_Env_Palisade_Broken_01': lambda: palisade(True),
    'SM_Prop_Goblin_Rack_01': rack,
    'SM_Prop_Goblin_Banner_01': banner,
    'SM_Prop_Bone_Pile_01': bone_pile,
    'SM_Prop_Goblin_Loot_01': loot,
    'SM_Prop_Hide_Rack_01': hide_rack,
}
