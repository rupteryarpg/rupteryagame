"""Kit das Catacumbas (estilo Synty POLYGON Dungeon, visto de cima): pisos de laje, paredes de tijolo com nichos de
sepultamento, ossuário, tochas e velas, sarcófagos, colunas, altar e sigilo do necromante.
Unidades em metros, Z para cima, frente da peça para -Y (vira +z no three.js). Pisos de 2 x 2 m com topo em z = 0.

Paredes: a face fica no plano y = 0 (a divisa entre a célula de chão e a de rocha) e o corpo entra em +Y. Cada célula
de rocha encostada no chão ganha uma tampa escura (SM_Env_Cat_Top_01) na altura H, e cada quina saliente ganha um pilar
(SM_Env_Cat_Quoin_01). Assim o mapa parece cavado na rocha, como os corte-de-masmorra da Synty.
Peças pesadas (ossuário, velas) ficam poucas no mapa; o resto fica perto de 50 a 250 triângulos."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import gomo, icosphere
from envkit import (ST, rz, rx, ry, place, by_normal, speckle, cbox, prism, ngon, tube, poly_circle, blob, seg_decal, crack,
                    skull, bone_long, ribcage, pebble, cast_front)

NAME, DIR = 'CatacumbaKit', 'catacumba'
H = 2.2           # altura das paredes (baixa o bastante para a câmera de cima ver o herói no corredor)
PAL = {
    'stone': '#9c968c', 'stone_d': '#7e786f', 'stone_l': '#b6afa3', 'stone_w': '#4a4640', 'sand': '#ab9e86', 'sand_d': '#8f846f',
    'floor': '#8a8378', 'floor_d': '#736d63', 'floor_l': '#9e978b', 'grout': '#46413a', 'moss': '#5f6739', 'moss_d': '#4d5336',
    'cap': '#36332f', 'cap_d': '#2b2926', 'cap_l': '#423e38', 'earth': '#3b3129', 'dark': '#0c0b0d', 'pit': '#050405',
    'bone': '#e6dcc2', 'bone_d': '#c7b996', 'shroud': '#b9ae97', 'shroud_d': '#958a74', 'wood': '#6d4f35', 'wood_d': '#4c3624',
    'wood_l': '#86644a', 'iron': '#33363c', 'iron_l': '#53575f', 'rust': '#87532f', 'cloth': '#4b3f57', 'cloth_d': '#352c40',
    'cloth_r': '#6a2326', 'gold': '#b9963f', 'wax': '#eae0cc', 'wick': '#2a2420', 'web': '#d6d6d6', 'book_r': '#7a2b2b',
    'book_g': '#2f5a43', 'book_b': '#2e3f66', 'paper': '#e2d6b4', 'blood': '#4a1012',
    'glow_candle': '#ffb24a', 'glow_fire': '#ff8a2a', 'glow_necro': '#7dffcf',
}
FLAT = {'dark', 'pit', 'grout', 'web', 'glow_candle', 'glow_fire', 'glow_necro'}
GLOW = {'glow_candle': ('M_Chama', (1.0, 0.70, 0.29)), 'glow_fire': ('M_Fogo', (1.0, 0.55, 0.16)),
        'glow_necro': ('M_Necro', (0.49, 1.0, 0.81))}
FIRE = '#ff8a2a'
CANDLE = '#ffb24a'
NECRO = '#7dffcf'


# ------------------------------------------------------------------ pequenos blocos baratos (12 triângulos)
def block_front(B, part, x0, x1, z0, z1, d, col, y=0.0, bev=0.022):
    """Bloco de parede: face de trás em y (fica na parede), face da frente em y - d, chanfrada nas bordas."""
    b = min(bev, (x1 - x0) * 0.3, (z1 - z0) * 0.3)
    pts = [[x, y, z] for x in (x0, x1) for z in (z0, z1)] + [[x, y - d, z] for x in (x0 + b, x1 - b) for z in (z0 + b, z1 - b)]
    B.hull(part, pts, col, ST)


def slab_top(B, part, x0, x1, y0, y1, z0, z1, col, bev=0.03):
    """Laje de piso: base cheia em z0 e topo recuado em z1 (as rampas fazem o chanfro)."""
    b = min(bev, (x1 - x0) * 0.3, (y1 - y0) * 0.3)
    pts = [[x, y, z0] for x in (x0, x1) for y in (y0, y1)] + [[x, y, z1] for x in (x0 + b, x1 - b) for y in (y0 + b, y1 - b)]
    B.hull(part, pts, col, ST)


def box(B, part, c, s, col, R=None):
    sx, sy, sz = np.asarray(s, float) / 2
    pts = [[dx * sx, dy * sy, dz * sz] for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]
    B.hull(part, place(pts, R, c), col, ST)


def mini_skull(B, part, c, s=1.0, R=None, col='bone', eyes='dark'):
    """Crânio leve (para paredes e pilhas grandes): uns 30 triângulos com as órbitas."""
    R = np.eye(3) if R is None else np.asarray(R)
    P = icosphere(0) * np.array([0.085, 0.095, 0.08]) * s
    P = np.vstack([P, [[x * s, -0.07 * s, -0.06 * s] for x in (-0.045, 0.045)], [[x * s, 0.03 * s, -0.06 * s] for x in (-0.05, 0.05)]])
    B.hull(part, place(P, R, c), col, ST)
    for sx in (-1, 1):
        o = place([[sx * 0.033 * s, -0.4, 0.0]], R, c)[0]
        h = B.cast([part], o, R @ Y)
        if h is not None:
            B.decal(part + '_d', [part], h, [(x * s, y * s) for x, y in poly_circle(0.022, 5, 0.3)], eyes, offset=0.002)


def vela(B, part, c, h, r=0.035, seed=0, flame=True):
    g = np.random.default_rng(seed)
    c = np.asarray(c, float)
    ngon(B, part, c, r, h, 6, 'wax', top_inset=0.006)
    a = g.uniform(0, 2 * math.pi)
    dh = g.uniform(0.3, 0.6) * h
    box(B, part, c + np.array([math.cos(a) * r, math.sin(a) * r, h - dh / 2]), (0.014, 0.014, dh), 'wax', R=rz(a))
    if flame:
        f = c + np.array([0, 0, h + 0.012])
        B.hull(part + '_f', [f + [0.018 * math.cos(t), 0.018 * math.sin(t), 0.015] for t in np.linspace(0, 2 * math.pi, 4, endpoint=False)]
               + [f, f + [0, 0, 0.085]], 'glow_candle', ST)
    return c + np.array([0, 0, h + 0.05])


# ------------------------------------------------------------------ pisos (2 x 2 m)
FLOOR_COLS = ['floor', 'floor', 'floor_d', 'floor_l', 'floor_d']


def floor_base(B):
    B.hull('grout', [[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-0.06, -0.004)], 'grout', ST)


# padrões de lajes num piso de 2 x 2 m: (x0, x1, y0, y1) em [-1, 1]
PADROES = [
    [(-1, 0, -1, 0), (0, 1, -1, 0), (-1, 0, 0, 1), (0, 1, 0, 1)],
    [(-1, 0.3, -1, 0.3), (0.3, 1, -1, 0.3), (-1, 0.3, 0.3, 1), (0.3, 1, 0.3, 1)],
    [(-1, 0.1, -1, -0.32), (0.1, 1, -1, -0.32), (-1, -0.45, -0.32, 0.36), (-0.45, 1, -0.32, 0.36), (-1, 0.4, 0.36, 1), (0.4, 1, 0.36, 1)],
    [(-1, 1, -1, -0.05), (-1, -0.2, -0.05, 1), (-0.2, 1, -0.05, 1)],
    [(-1, -0.25, -1, 0.25), (-0.25, 1, -1, -0.3), (-0.25, 1, -0.3, 0.25), (-1, 0.5, 0.25, 1), (0.5, 1, 0.25, 1)],
]


def floor(variant=1):
    B = Builder()
    g = np.random.default_rng(800 + variant)
    floor_base(B)
    cells = PADROES[{1: 0, 2: 1, 3: 2, 4: 0, 5: 4, 6: 3}[variant]]
    for k, (x0, x1, y0, y1) in enumerate(cells):
        gap = 0.018
        col = FLOOR_COLS[int(g.integers(len(FLOOR_COLS)))]
        if g.random() < 0.05:
            col = 'moss_d'
        top = g.uniform(0.022, 0.042)
        if variant == 2 and k == 1:   # laje partida em três pedaços e um vão escuro
            mx, my = (x0 + x1) / 2, (y0 + y1) / 2
            pcs = [((x0 + gap, mx - 0.02), (y0 + gap, my)), ((mx + 0.02, x1 - gap), (y0 + gap, my + 0.08)), ((x0 + gap, x1 - gap), (my + 0.12, y1 - gap))]
            for (a0, a1), (b0, b1) in pcs:
                slab_top(B, 'slabs', a0, a1, b0, b1, -0.03, g.uniform(0.0, 0.03), col if g.random() < 0.6 else 'floor_d', bev=0.022)
            for j in range(3):
                pebble(B, 'rubble', (g.uniform(x0, x1), g.uniform(y0, y1), 0.0), g.uniform(0.05, 0.09), 'stone_d', seed=int(g.integers(1e6)))
            continue
        slab_top(B, 'slabs', x0 + gap, x1 - gap, y0 + gap, y1 - gap, -0.03, top, col, bev=0.035)
        if variant == 2 and k == 2:
            hit = B.cast(['slabs'], np.array([(x0 + x1) / 2, (y0 + y1) / 2, 1.0]), -Z)
            crack(B, 'detail', ['slabs'], hit, [(-0.35, 0.3), (-0.1, 0.05), (0.05, 0.12), (0.3, -0.25)], 0.016, 'stone_w')
    if variant == 3:   # ossos esquecidos no chão
        mini_skull(B, 'bones', (0.42, -0.35, 0.1), 1.1, R=rz(0.6) @ ry(0.5))
        bone_long(B, 'bones', (-0.5, 0.25, 0.06), (-0.1, 0.45, 0.07), 0.018)
        bone_long(B, 'bones', (-0.2, -0.4, 0.06), (0.05, -0.62, 0.065), 0.015)
    if variant == 4:   # ralo de ferro no meio
        box(B, 'grate', (0, 0, 0.0), (0.72, 0.72, 0.07), 'pit')
        for k in range(5):
            x = -0.28 + 0.14 * k
            box(B, 'grate', (x, 0, 0.045), (0.035, 0.7, 0.025), 'iron')
        box(B, 'grate', (0, 0, 0.045), (0.7, 0.035, 0.025), 'iron_l')
        for sx in (-1, 1):
            box(B, 'grate', (sx * 0.37, 0, 0.03), (0.06, 0.8, 0.05), 'stone_d')
            box(B, 'grate', (0, sx * 0.37, 0.03), (0.8, 0.06, 0.05), 'stone_d')
    return B, {}


def floor_grave():
    """Lápide de chão quebrada: a tampa saiu de lado e o buraco escuro é por onde o zumbi sobe."""
    B = Builder()
    floor_base(B)
    g = np.random.default_rng(841)
    for (x0, x1, y0, y1) in [(-1, 1, -1, -0.62), (-1, 1, 0.62, 1), (-1, -0.55, -0.62, 0.62), (0.55, 1, -0.62, 0.62)]:
        slab_top(B, 'slabs', x0 + 0.025, x1 - 0.025, y0 + 0.025, y1 - 0.025, -0.03, g.uniform(0.02, 0.04), FLOOR_COLS[int(g.integers(5))])
    box(B, 'pit', (0, 0, -0.03), (1.06, 1.2, 0.07), 'pit')
    for sx in (-1, 1):
        box(B, 'pit', (sx * 0.53, 0, -0.01), (0.05, 1.22, 0.1), 'earth')
        box(B, 'pit', (0, sx * 0.6, -0.01), (1.1, 0.05, 0.1), 'earth')
    R = rz(0.42) @ ry(0.16)
    cbox(B, 'lid', place([[0.0, 0.0, 0.0]], None, (0.62, -0.3, 0.12))[0], (0.95, 1.12, 0.1), by_normal('stone', 'stone_d'), R=R, ch=0.025)
    hit = B.cast(['lid'], np.array([0.62, -0.3, 1.0]), -Z)
    if hit is not None:
        B.decal('detail', ['lid'], hit, [(-0.03, 0.3), (0.03, 0.3), (0.03, 0.1), (0.16, 0.1), (0.16, 0.04), (0.03, 0.04), (0.03, -0.3),
                                         (-0.03, -0.3), (-0.03, 0.04), (-0.16, 0.04), (-0.16, 0.1), (-0.03, 0.1)], 'stone_w', offset=0.003, fan=False)
    for k in range(4):
        pebble(B, 'rubble', (g.uniform(-0.8, 0.2), g.uniform(-0.85, 0.85), 0.0), g.uniform(0.05, 0.09), 'stone_d', seed=k + 3)
    bone_long(B, 'bones', (-0.25, 0.42, 0.02), (0.1, 0.55, 0.03), 0.016)
    return B, {'spawn': [0.0, 0.0, 0.0]}


def floor_hole():
    """Toca do carniçal: o piso afundou num buraco de terra com ossos roídos em volta."""
    B = Builder()
    g = np.random.default_rng(851)
    floor_base(B)
    ring = [(math.cos(a), math.sin(a)) for a in np.linspace(0, 2 * math.pi, 10, endpoint=False)]
    for (x0, x1, y0, y1) in [(-1, 0, -1, 0), (0, 1, -1, 0), (-1, 0, 0, 1), (0, 1, 0, 1)]:
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        slab_top(B, 'slabs', x0 + 0.025, x1 - 0.025, y0 + 0.025, y1 - 0.025, -0.03, 0.03, FLOOR_COLS[int(g.integers(5))])
    # boca do buraco por cima das lajes (terra escura levantada e o miolo preto)
    rim = [[0.72 * c * (1 + g.uniform(-0.1, 0.1)), 0.66 * s * (1 + g.uniform(-0.1, 0.1)), z] for (c, s) in ring for z in (0.0, 0.07)]
    B.hull('rim', rim, by_normal('earth', 'earth'), ST)
    B.hull('pit', [[0.5 * c, 0.46 * s, z] for (c, s) in ring for z in (0.075, 0.08)], 'pit', ST)
    for k in range(9):
        a = 2 * math.pi * k / 9 + g.uniform(-0.2, 0.2)
        r = g.uniform(0.75, 0.95)
        cbox(B, 'rubble', (r * math.cos(a), r * 0.92 * math.sin(a), 0.07), (g.uniform(0.14, 0.26), g.uniform(0.1, 0.18), g.uniform(0.08, 0.14)),
             speckle(['stone_d', 'floor_d', 'stone'], k), R=rz(a + g.uniform(-0.4, 0.4)), ch=0.02, jit=0.015, seed=k)
    bone_long(B, 'bones', (0.55, -0.7, 0.06), (0.9, -0.45, 0.05), 0.017)
    bone_long(B, 'bones', (-0.85, 0.55, 0.05), (-0.5, 0.82, 0.06), 0.015)
    mini_skull(B, 'bones', (-0.72, -0.62, 0.1), 1.0, R=rz(-0.8) @ ry(0.7))
    return B, {'spawn': [0.0, 0.0, 0.0]}


# ------------------------------------------------------------------ paredes (face em y = 0, corpo em +Y)
DEPTH = 0.42
ROWS = [(0.24, 0.69), (0.69, 1.14), (1.14, 1.59), (1.59, 2.04)]


def wall_back(B, part='back', x0=-1.0, x1=1.0, z0=0.0, z1=H - 0.012):
    B.hull(part, [[x, y, z] for x in (x0, x1) for y in (0.0, DEPTH) for z in (z0, z1)], 'stone_w', ST)


def plinth_cornice(B, g):
    block_front(B, 'plinth', -1.0, 1.0, 0.0, 0.24, 0.07, 'stone_d', bev=0.03)
    x = -1.0
    while x < 0.99:
        L = min(g.uniform(0.6, 1.1), 1.0 - x)
        if L < 0.25:
            L = 1.0 - x
        B.hull('cornice', [[xx, y, z] for xx in (x + 0.008, x + L - 0.008) for y in (-0.07, DEPTH) for z in (2.04, H)],
               by_normal('stone_l', 'stone_d'), ST)
        x += L


def brick_rows(B, g, skip=None, rows=ROWS, cols=('stone', 'stone', 'stone_d', 'stone_l', 'sand_d')):
    """Fileiras de blocos desencontrados; skip(x0, x1, z0, z1) -> True deixa o vão (nicho, arco)."""
    for ri, (z0, z1) in enumerate(rows):
        x = -1.0 - (g.uniform(0.15, 0.4) if ri % 2 else 0.0)
        while x < 0.995:
            L = g.uniform(0.42, 0.78)
            a, b = max(-1.0, x), min(1.0, x + L)
            if b - a > 0.12 and not (skip and skip(a, b, z0, z1)):
                col = cols[int(g.integers(len(cols)))]
                if ri == 0 and g.random() < 0.1:
                    col = 'moss_d'
                block_front(B, 'bricks', a + 0.016, b - 0.016, z0 + 0.016, z1 - 0.016, g.uniform(0.025, 0.05), col)
            x += L


def wall(variant=1):
    B = Builder()
    g = np.random.default_rng(900 + variant)
    wall_back(B)
    plinth_cornice(B, g)
    if variant == 1:
        brick_rows(B, g)
    else:   # rachada: um bloco caído, uma fenda e musgo descendo
        brick_rows(B, g, skip=lambda a, b, z0, z1: z0 > 1.0 and z0 < 1.3 and a < 0.2 and b > -0.2)
        box(B, 'bricks', (0.0, 0.18, 1.36), (0.4, 0.36, 0.42), 'stone_w')
        hit = cast_front(B, ['bricks'], 0.45, 0.9)
        crack(B, 'detail', ['bricks', 'back'], hit, [(0.0, 0.45), (-0.12, 0.2), (0.02, -0.05), (-0.08, -0.4)], 0.02, 'stone_w')
        for k in range(4):
            pebble(B, 'rubble', (g.uniform(-0.6, 0.6), -g.uniform(0.1, 0.4), 0.0), g.uniform(0.06, 0.1), 'stone_d', seed=k + 11)
        hit = cast_front(B, ['bricks'], -0.55, 0.45)
        B.decal('detail', ['bricks'], hit, blob(0.16, 7, 3), 'moss', offset=0.002)
    return B, {}


def wall_niche(variant=1):
    """Nichos de sepultamento (lóculos): vãos compridos com corpo amortalhado ou ossos e crânio."""
    B = Builder()
    g = np.random.default_rng(920 + variant)
    if variant == 1:
        holes = [(-0.82, 0.82, 0.42, 0.86), (-0.82, 0.82, 1.3, 1.74)]
    else:
        holes = [(-0.85, -0.12, 0.5, 0.98), (0.12, 0.85, 0.5, 0.98), (-0.85, -0.12, 1.36, 1.84), (0.12, 0.85, 1.36, 1.84)]
    inside = lambda a, b, z0, z1: any(a < h[1] and b > h[0] and z0 < h[3] and z1 > h[2] for h in holes)
    # fundo da parede em pedaços, deixando os vãos abertos
    zs = sorted({0.0, H} | {h[2] for h in holes} | {h[3] for h in holes})
    xs = sorted({-1.0, 1.0} | {h[0] for h in holes} | {h[1] for h in holes})
    for zi in range(len(zs) - 1):
        for xi in range(len(xs) - 1):
            cx, cz = (xs[xi] + xs[xi + 1]) / 2, (zs[zi] + zs[zi + 1]) / 2
            if any(h[0] < cx < h[1] and h[2] < cz < h[3] for h in holes):
                continue
            B.hull('back', [[x, y, z] for x in (xs[xi], xs[xi + 1]) for y in (0.0, DEPTH) for z in (zs[zi], min(zs[zi + 1], H - 0.012))], 'stone_w', ST)
    plinth_cornice(B, g)
    brick_rows(B, g, skip=lambda a, b, z0, z1: inside(a - 0.02, b + 0.02, z0 + 0.03, z1 - 0.03))
    for (x0, x1, z0, z1) in holes:
        # vão: fundo escuro, chão e moldura de pedra
        box(B, 'niche', ((x0 + x1) / 2, DEPTH - 0.03, (z0 + z1) / 2), (x1 - x0, 0.06, z1 - z0), 'dark')
        box(B, 'niche', ((x0 + x1) / 2, DEPTH / 2, z0 - 0.02), (x1 - x0, DEPTH, 0.04), 'stone_d')
        for xx in (x0, x1):
            box(B, 'niche', (xx, DEPTH / 2, (z0 + z1) / 2), (0.03, DEPTH, z1 - z0), 'stone_w')
        block_front(B, 'frame', x0 - 0.05, x1 + 0.05, z0 - 0.08, z0, 0.06, 'stone_l', bev=0.015)
        block_front(B, 'frame', x0 - 0.05, x1 + 0.05, z1, z1 + 0.08, 0.06, 'stone_l', bev=0.015)
        w = x1 - x0
        if w > 1.0:   # lóculo comprido
            if z0 < 1.0:   # corpo amortalhado deitado
                ring = [(0.13 * math.cos(a), 0.13 * 0.78 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)]
                body = [[x, DEPTH * 0.45 + c, z0 + 0.13 + s] for x in (x0 + 0.18, x1 - 0.3) for (c, s) in ring]
                B.hull('shroud', body, by_normal('shroud', 'shroud_d'), ST)
                B.hull('shroud', [[x1 - 0.3 + 0.13 * math.cos(a), DEPTH * 0.45 + 0.1 * math.sin(a) * 0.9, z0 + 0.13 + 0.1 * math.sin(a)]
                                  for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)] + [[x1 - 0.12, DEPTH * 0.45, z0 + 0.14]], 'shroud', ST)
                for k in range(3):
                    xx = x0 + 0.4 + 0.35 * k
                    box(B, 'shroud', (xx, DEPTH * 0.45 - 0.11, z0 + 0.14), (0.04, 0.02, 0.22), 'shroud_d')
            else:   # ossos e crânio
                mini_skull(B, 'bones', (x0 + 0.35, DEPTH * 0.5, z0 + 0.1), 1.15, R=rz(0.35))
                bone_long(B, 'bones', (x0 + 0.6, DEPTH * 0.6, z0 + 0.03), (x1 - 0.25, DEPTH * 0.45, z0 + 0.04), 0.02)
                bone_long(B, 'bones', (x0 + 0.75, DEPTH * 0.3, z0 + 0.03), (x1 - 0.4, DEPTH * 0.55, z0 + 0.03), 0.018)
        else:   # nicho quadrado: crânios ou urna
            if g.random() < 0.6:
                for k, dx in enumerate((-0.12, 0.13)):
                    mini_skull(B, 'bones', ((x0 + x1) / 2 + dx, DEPTH * 0.45, z0 + 0.09), 1.15,
                               R=rz(g.uniform(-0.3, 0.3)), col='bone' if k != 1 else 'bone_d')
            else:
                urn(B, 'urn', ((x0 + x1) / 2, DEPTH * 0.45, z0), 0.85, g)
    hit = cast_front(B, ['bricks'], 0.7, 0.3)
    B.decal('detail', ['bricks'], hit, blob(0.12, 7, 5 + variant), 'moss', offset=0.002)
    return B, {}


def wall_ossuary():
    """Ossuário: crânios empilhados em fileiras, separados por fêmures (como as catacumbas de Paris)."""
    B = Builder()
    g = np.random.default_rng(940)
    wall_back(B)
    plinth_cornice(B, g)
    for ri, z in enumerate((0.42, 0.98, 1.54)):
        for k in range(5):
            x = -0.8 + 0.4 * k + (0.0 if ri % 2 == 0 else 0.0)
            mini_skull(B, 'skulls', (x, -0.02, z + 0.06), 1.55 + g.uniform(-0.08, 0.08), R=rz(g.uniform(-0.18, 0.18)) @ rx(g.uniform(-0.12, 0.12)),
                       col='bone' if g.random() < 0.7 else 'bone_d')
        zb = z + 0.3
        for k in range(3):
            y = -0.02 - 0.015 * k
            tube(B, 'femurs', [[-0.98, y, zb + 0.05 * k], [0.98, y, zb + 0.05 * k]], [0.026, 0.026], 'bone_d' if k % 2 else 'bone', n=5)
    for k in range(4):
        pebble(B, 'rubble', (g.uniform(-0.8, 0.8), -g.uniform(0.15, 0.35), 0.0), g.uniform(0.04, 0.07), 'bone_d', seed=k)
    return B, {}


def sconce(B, x, z, g):
    """Suporte de ferro com tocha acesa (grande o bastante para ler de longe); devolve a posição da chama."""
    box(B, 'sconce', (x, -0.04, z - 0.08), (0.2, 0.08, 0.3), 'iron')
    tube(B, 'sconce', [[x, -0.07, z - 0.14], [x, -0.3, z - 0.02], [x, -0.36, z + 0.08]], [0.03, 0.026, 0.026], 'iron_l', n=4)
    ngon(B, 'sconce', (x, -0.36, z + 0.04), 0.1, 0.09, 6, 'iron', top_inset=-0.025)
    tube(B, 'torch', [[x, -0.36, z - 0.1], [x, -0.38, z + 0.36]], [0.04, 0.05], 'wood', n=5)
    tube(B, 'torch', [[x, -0.38, z + 0.27], [x, -0.38, z + 0.4]], [0.06, 0.06], 'cloth_d', n=5)
    f = np.array([x, -0.38, z + 0.41])
    B.hull('flame', [f + [0.1 * math.cos(a), 0.1 * math.sin(a), 0.0] for a in np.linspace(0, 2 * math.pi, 5, endpoint=False)]
           + [f + [0.0, 0.0, 0.46], f + [0.05, -0.03, 0.26], f + [-0.05, 0.02, 0.3]], 'glow_fire', ST)
    return f + [0, 0, 0.2]


def wall_torch():
    B = Builder()
    g = np.random.default_rng(950)
    wall_back(B)
    plinth_cornice(B, g)
    brick_rows(B, g)
    f = sconce(B, 0.0, 1.22, g)
    return B, {'lights': [{'pos': [0.0, -0.6, float(f[2])], 'color': FIRE, 'range': 5.5}]}


def wall_candles():
    """Prateleira de pedra com velas derretidas e um crânio no meio."""
    B = Builder()
    g = np.random.default_rng(960)
    wall_back(B)
    plinth_cornice(B, g)
    brick_rows(B, g)
    block_front(B, 'shelf', -0.85, 0.85, 0.92, 1.02, 0.26, 'stone_l', bev=0.02)
    box(B, 'shelf', (0.0, -0.06, 0.86), (1.5, 0.12, 0.1), 'stone_d')
    B.hull('wax', [[x, y, z] for x, y in blob(0.14, 7, 2, 0.3) for z in (1.02, 1.035)] , 'wax', ST)
    for k, (x, h) in enumerate(((-0.7, 0.22), (-0.48, 0.34), (-0.3, 0.16), (0.32, 0.28), (0.52, 0.18), (0.72, 0.3))):
        vela(B, 'candles', (x, -0.13, 1.02), h, r=0.035, seed=k + 5)
    mini_skull(B, 'skull', (0.0, -0.12, 1.1), 1.35, R=rz(0.1))
    for x in (-0.62, 0.42):
        box(B, 'wax', (x, -0.25, 0.92), (0.03, 0.02, 0.14), 'wax')
    return B, {'lights': [{'pos': [0.0, -0.5, 1.4], 'color': CANDLE, 'range': 4.0}]}


def wall_shackles():
    """Esqueleto acorrentado na parede, sentado no chão."""
    B = Builder()
    g = np.random.default_rng(970)
    wall_back(B)
    plinth_cornice(B, g)
    brick_rows(B, g)
    for sx in (-1, 1):
        x = sx * 0.42
        box(B, 'iron', (x, -0.03, 1.5), (0.1, 0.05, 0.1), 'iron')
        tube(B, 'iron', [[x, -0.06, 1.48], [x + sx * 0.05, -0.12, 1.25], [x + sx * 0.04, -0.14, 1.05]], [0.012] * 3, 'iron_l', n=4)
        tube(B, 'iron', [[x + sx * 0.04 - 0.04, -0.16, 1.02], [x + sx * 0.04 + 0.04, -0.16, 1.02]], [0.022, 0.022], 'rust', n=5)
    ribcage(B, 'skel', (0.0, -0.2, 0.3), 1.05, R=rx(0.25))
    mini_skull(B, 'skel', (0.03, -0.24, 0.78), 1.35, R=rx(0.45) @ rz(0.2))
    for sx in (-1, 1):
        bone_long(B, 'skel', (sx * 0.14, -0.22, 0.6), (sx * 0.4, -0.18, 1.02), 0.018)
        bone_long(B, 'skel', (sx * 0.12, -0.25, 0.28), (sx * 0.18, -0.62, 0.12), 0.022)
        bone_long(B, 'skel', (sx * 0.18, -0.62, 0.12), (sx * 0.22, -0.72, 0.03), 0.018)
    box(B, 'skel', (0.0, -0.2, 0.24), (0.28, 0.16, 0.08), 'bone_d')
    return B, {}


def wall_gate():
    """Passagem gradeada para uma galeria que não se visita: arco de pedra, grade de ferro e escuro atrás."""
    B = Builder()
    g = np.random.default_rng(980)
    hw, zt = 0.62, 1.62
    for (x0, x1) in ((-1.0, -hw), (hw, 1.0)):
        B.hull('back', [[x, y, z] for x in (x0, x1) for y in (0.0, DEPTH) for z in (0.0, H - 0.012)], 'stone_w', ST)
    B.hull('back', [[x, y, z] for x in (-hw, hw) for y in (0.0, DEPTH) for z in (zt + 0.35, H - 0.012)], 'stone_w', ST)
    box(B, 'dark', (0, DEPTH - 0.05, 1.0), (2 * hw, 0.1, 2.0), 'pit')
    plinth_cornice(B, g)
    brick_rows(B, g, skip=lambda a, b, z0, z1: a < hw + 0.05 and b > -hw - 0.05)
    # arco de pedras em volta do vão
    n = 7
    for k in range(n):
        a0, a1 = math.pi * k / n, math.pi * (k + 1) / n
        r0, r1 = hw, hw + 0.2
        pts = []
        for a in (a0 + 0.02, a1 - 0.02):
            for r in (r0, r1):
                for y in (-0.06, 0.1):
                    pts.append([r * math.cos(a), y, zt + r * math.sin(a) * 0.55])
        B.hull('arch', pts, 'stone_l' if k % 2 else 'stone', ST)
    block_front(B, 'arch', -hw - 0.2, -hw, 0.0, zt, 0.07, 'stone_l')
    block_front(B, 'arch', hw, hw + 0.2, 0.0, zt, 0.07, 'stone_l')
    for k in range(6):
        x = -hw + 0.1 + (2 * hw - 0.2) * k / 5
        top = zt + 0.32 * math.sqrt(max(0.0, 1 - (x / hw) ** 2))
        tube(B, 'bars', [[x, -0.02, 0.0], [x, -0.02, top]], [0.02, 0.02], 'iron', n=4)
    for z in (0.5, 1.2):
        tube(B, 'bars', [[-hw, -0.03, z], [hw, -0.03, z]], [0.022, 0.022], 'iron_l', n=4)
    tube(B, 'bars', [[0.1, -0.05, 0.9], [0.14, -0.1, 0.8], [0.1, -0.12, 0.7]], [0.014] * 3, 'rust', n=4)
    return B, {}


def quoin():
    """Pilar de quina (fica dentro da célula de rocha, na quina saliente): base, três pedras e capitel."""
    B = Builder()
    # dentro da rocha: x de 0 a 0.5 e y de 0 a 0.5 (a quina fica na origem, o chão para -x e -y)
    s = 0.56
    c = (0.5 - s / 2 + 0.0, 0.5 - s / 2 + 0.0)
    cbox(B, 'pillar', (c[0] - 0.03, c[1] - 0.03, 0.14), (s + 0.08, s + 0.08, 0.28), by_normal('stone_d', 'stone_d'), ch=0.03)
    for k, (z0, z1) in enumerate(((0.28, 0.92), (0.92, 1.5), (1.5, 2.06))):
        cbox(B, 'pillar', (c[0] - 0.01, c[1] - 0.01, (z0 + z1) / 2), (s + 0.02, s + 0.02, z1 - z0 - 0.02), ['stone', 'stone_l', 'stone'][k], ch=0.025)
    cbox(B, 'pillar', (c[0] - 0.035, c[1] - 0.035, H - 0.06), (s + 0.1, s + 0.1, 0.14), by_normal('stone_l', 'stone_d'), ch=0.03)
    return B, {}


def top():
    """Tampa de rocha (2 x 2 m) em cima da célula de parede: escura e lisa (visto de cima, desenha o corte da rocha)."""
    B = Builder()
    B.hull('top', [[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (H - 0.14, H - 0.006)], by_normal('cap', 'cap_d'), ST)
    return B, {}


# ------------------------------------------------------------------ objetos
def urn(B, part, c, s, g):
    c = np.asarray(c, float)
    prof = [(0.05, 0.0), (0.085, 0.04), (0.11, 0.12), (0.1, 0.2), (0.06, 0.25), (0.065, 0.29)]
    pts = []
    for (r, z) in prof:
        for a in np.linspace(0, 2 * math.pi, 7, endpoint=False):
            pts.append(c + np.array([r * s * math.cos(a), r * s * math.sin(a), z * s]))
    col = ['sand', 'sand_d', 'stone_l'][int(g.integers(3))]
    B.hull(part, pts[:28], col, ST)
    B.hull(part, pts[21:], col, ST)
    ngon(B, part, c + [0, 0, 0.29 * s], 0.07 * s, 0.03 * s, 7, 'stone_d')


def urns():
    B = Builder()
    g = np.random.default_rng(1010)
    for k, (x, y, s) in enumerate(((0.0, 0.0, 1.6), (0.3, 0.12, 1.25), (-0.26, 0.16, 1.1), (0.12, -0.28, 0.9))):
        urn(B, 'urns', (x, y, 0.0), s, g)
    pebble(B, 'urns', (-0.2, -0.25, 0.0), 0.06, 'sand_d', seed=4)
    return B, {}


def sarcophagus(open_=False):
    """Sarcófago de pedra (2.1 x 0.95 m) com painéis entalhados; aberto: tampa deslizada e ossos dentro."""
    B = Builder()
    g = np.random.default_rng(1020 + open_)
    L, W = 2.1, 0.95
    cbox(B, 'base', (0, 0, 0.08), (L + 0.12, W + 0.12, 0.16), by_normal('stone_d', 'stone_d'), ch=0.03)
    if not open_:
        cbox(B, 'body', (0, 0, 0.44), (L, W, 0.56), 'stone', ch=0.03)
    else:   # caixa aberta: quatro paredes e o fundo escuro
        for sx in (-1, 1):
            box(B, 'body', (sx * (L / 2 - 0.06), 0, 0.44), (0.12, W, 0.56), 'stone')
            box(B, 'body', (0, sx * (W / 2 - 0.06), 0.44), (L - 0.24, 0.12, 0.56), 'stone')
        box(B, 'body', (0, 0, 0.62), (L - 0.24, W - 0.24, 0.02), 'dark')
    for sy in (-1, 1):
        for k in range(3):
            box(B, 'panel', (-0.62 + 0.62 * k, sy * (W / 2 + 0.012), 0.44), (0.48, 0.03, 0.34), 'stone_l')
    for k in range(3):
        x = -0.62 + 0.62 * k
        hit = B.cast(['panel'], np.array([x, -2.0, 0.44]), Y)
        if hit is not None:
            B.decal('detail', ['panel'], hit, [(-0.03, 0.12), (0.03, 0.12), (0.03, 0.04), (0.1, 0.04), (0.1, -0.02), (0.03, -0.02), (0.03, -0.14),
                                               (-0.03, -0.14), (-0.03, -0.02), (-0.1, -0.02), (-0.1, 0.04), (-0.03, 0.04)], 'stone_d', offset=0.003, fan=False)
    lid = lambda R, t: cbox(B, 'lid', t, (L + 0.1, W + 0.1, 0.12), by_normal('stone_l', 'stone_d'), R=R, ch=0.035)
    if not open_:
        lid(None, (0, 0, 0.78))
        cbox(B, 'lid', (0, 0, 0.86), (L - 0.2, W - 0.3, 0.06), 'stone', ch=0.02)
        cbox(B, 'lid', (-0.05, 0, 0.92), (1.1, 0.1, 0.06), 'stone_l', ch=0.015)
        cbox(B, 'lid', (-0.42, 0, 0.92), (0.1, 0.42, 0.06), 'stone_l', ch=0.015)
        hit = B.cast(['lid'], np.array([0.6, 0.2, 2.0]), -Z)
        crack(B, 'detail', ['lid'], hit, [(-0.1, 0.2), (0.05, 0.0), (0.0, -0.2)], 0.014, 'stone_w')
    else:
        lid(rz(0.32) @ rx(-0.1), (0.45, -0.42, 0.74))
        mini_skull(B, 'bones', (-0.62, 0.05, 0.7), 1.2, R=rx(-1.0) @ rz(0.5))
        bone_long(B, 'bones', (-0.35, -0.15, 0.66), (0.3, 0.08, 0.66), 0.02)
        ribcage(B, 'bones', (-0.15, 0.1, 0.64), 0.8, R=rx(-math.pi / 2) @ rz(math.pi / 2))
    return B, {'footprint': [L + 0.12, W + 0.12]}


def column():
    """Coluna redonda de tijolos (sustenta o teto das salas grandes)."""
    B = Builder()
    ngon(B, 'col', (0, 0, 0.0), 0.5, 0.24, 8, by_normal('stone_d', 'stone_d'), rot=math.pi / 8)
    for k in range(4):
        z0 = 0.24 + k * 0.45
        ngon(B, 'col', (0, 0, z0 + 0.01), 0.4 - 0.01 * (k % 2), 0.43, 8, ['stone', 'stone_d', 'stone', 'stone_l'][k], rot=math.pi / 8 * (k % 2))
    ngon(B, 'col', (0, 0, 2.04), 0.52, 0.2, 8, by_normal('stone_l', 'stone_d'), rot=math.pi / 8)
    hit = cast_front(B, ['col'], 0.05, 0.6)
    B.decal('detail', ['col'], hit, blob(0.12, 7, 2), 'moss', offset=0.002)
    return B, {}


def candelabra():
    B = Builder()
    for k in range(3):
        a = 2 * math.pi * k / 3
        tube(B, 'iron', [[0, 0, 0.3], [0.26 * math.cos(a), 0.26 * math.sin(a), 0.0]], [0.018, 0.014], 'iron', n=4)
    tube(B, 'iron', [[0, 0, 0.25], [0, 0, 1.45]], [0.024, 0.02], 'iron', n=5)
    ngon(B, 'iron', (0, 0, 0.7), 0.05, 0.08, 6, 'iron_l')
    tops = []
    for k, x in enumerate((-0.3, 0.0, 0.3)):
        z = 1.45 if k == 1 else 1.35
        if k != 1:
            tube(B, 'iron', [[0, 0, 1.25], [x * 0.6, 0, 1.24], [x, 0, z - 0.02]], [0.014] * 3, 'iron', n=4)
        ngon(B, 'iron', (x, 0, z - 0.02), 0.06, 0.04, 6, 'iron_l', top_inset=-0.01)
        tops.append(vela(B, 'candles', (x, 0, z + 0.02), 0.16 + 0.06 * (k == 1), r=0.03, seed=40 + k))
    return B, {'lights': [{'pos': [0, 0, 1.75], 'color': CANDLE, 'range': 4.2}]}


def brazier():
    B = Builder()
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.4
        tube(B, 'iron', [[0.12 * math.cos(a), 0.12 * math.sin(a), 0.62], [0.32 * math.cos(a), 0.32 * math.sin(a), 0.0]], [0.025, 0.02], 'iron', n=4)
    ring = lambda r, z: [[r * math.cos(a), r * math.sin(a), z] for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
    B.hull('bowl', ring(0.18, 0.6) + ring(0.42, 0.86) + ring(0.4, 0.9), by_normal('iron', 'iron_l'), ST)
    B.hull('coals', ring(0.34, 0.88) + [[0, 0, 0.95]], 'earth', ST)
    for k in range(5):
        a = 2 * math.pi * k / 5
        c = np.array([0.16 * math.cos(a), 0.16 * math.sin(a), 0.9])
        B.hull('flame', [c + [0.09 * math.cos(b), 0.09 * math.sin(b), 0] for b in np.linspace(0, 2 * math.pi, 5, endpoint=False)]
               + [c + [0, 0, 0.32 + 0.1 * (k % 2)]], 'glow_fire', ST)
    B.hull('flame', [[0.12 * math.cos(b), 0.12 * math.sin(b), 0.9] for b in np.linspace(0, 2 * math.pi, 5, endpoint=False)] + [[0, 0, 1.45]], 'glow_fire', ST)
    for k in range(4):
        a = 2 * math.pi * k / 4
        mini_skull(B, 'skulls', (0.43 * math.cos(a), 0.43 * math.sin(a), 0.82), 0.8, R=rz(a + math.pi / 2), col='bone_d')
    return B, {'lights': [{'pos': [0, 0, 1.3], 'color': FIRE, 'range': 6.0}]}


def altar():
    """Altar do necromante: bloco de pedra, livro aberto, crânio e uma gema verde que brilha."""
    B = Builder()
    cbox(B, 'altar', (0, 0, 0.1), (2.0, 1.0, 0.2), by_normal('stone_d', 'stone_d'), ch=0.03)
    cbox(B, 'altar', (0, 0, 0.5), (1.7, 0.8, 0.6), 'stone_d', ch=0.03)
    cbox(B, 'altar', (0, 0, 0.84), (1.9, 0.95, 0.1), by_normal('stone_l', 'stone'), ch=0.03)
    hit = B.cast(['altar'], np.array([0, -2.0, 0.5]), Y)
    if hit is not None:
        B.decal('detail', ['altar'], hit, [(x, y) for x, y in poly_circle(0.2, 8)], 'glow_necro', offset=0.003)
        B.decal('detail', ['altar'], hit, [(x, y) for x, y in poly_circle(0.14, 8)], 'stone_w', offset=0.004)
    B.hull('cloth', [[x, y, z] for x in (-0.7, 0.7) for y in (-0.49, 0.49) for z in (0.89, 0.9)], 'cloth', ST)
    box(B, 'cloth', (0, -0.49, 0.72), (1.4, 0.02, 0.36), 'cloth_d')
    # livro aberto
    for sx in (-1, 1):
        B.hull('book', [[sx * 0.02, -0.15, 0.91], [sx * 0.02, 0.15, 0.91], [sx * 0.24, -0.15, 0.95], [sx * 0.24, 0.15, 0.95],
                        [sx * 0.02, -0.15, 0.93], [sx * 0.02, 0.15, 0.93], [sx * 0.24, -0.15, 0.97], [sx * 0.24, 0.15, 0.97]], 'paper', ST)
    box(B, 'book', (0, 0, 0.905), (0.52, 0.34, 0.02), 'book_r')
    mini_skull(B, 'skull', (-0.62, 0.05, 1.0), 1.5, R=rz(0.3))
    mini_skull(B, 'skull', (0.66, 0.12, 0.98), 1.2, R=rz(-0.4), col='bone_d')
    for k, (x, y) in enumerate(((-0.8, -0.3), (0.82, -0.3), (0.45, 0.32))):
        vela(B, 'candles', (x, y, 0.89), 0.18 + 0.05 * (k % 2), r=0.032, seed=60 + k)
    gem = np.array([0.35, -0.15, 1.02])
    B.hull('gem', [gem + [0.06 * math.cos(a), 0.06 * math.sin(a), 0] for a in np.linspace(0, 2 * math.pi, 5, endpoint=False)]
           + [gem + [0, 0, 0.1], gem + [0, 0, -0.08]], 'glow_necro', ST)
    return B, {'lights': [{'pos': [0.3, -0.3, 1.3], 'color': NECRO, 'range': 5.0}]}


def sigil():
    """Sigilo do necromante no chão (onde ele aparece): anéis e runas verdes que brilham."""
    B = Builder()
    g = np.random.default_rng(1101)

    def ring(r0, r1, z, col, n=28):
        for k in range(n):
            if g.random() < 0.07:
                continue
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            q = [[r0 * math.cos(a0), r0 * math.sin(a0), z], [r1 * math.cos(a0), r1 * math.sin(a0), z], [r1 * math.cos(a1), r1 * math.sin(a1), z],
                 [r0 * math.cos(a1), r0 * math.sin(a1), z]]
            B.f([B.v(p, ST(p)) for p in q], col, 'ring')
    ring(1.02, 1.1, 0.012, 'glow_necro')
    ring(0.7, 0.74, 0.012, 'glow_necro', 22)
    ring(0.36, 0.4, 0.012, 'glow_necro', 16)
    for k in range(6):   # raios e um triângulo de runas, como os círculos mágicos do POLYGON Particle FX
        a = 2 * math.pi * k / 6
        d, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]) * 0.02
        p0, p1 = d * 0.42, d * 0.68
        q = [[*(p0 + n), 0.013], [*(p1 + n), 0.013], [*(p1 - n), 0.013], [*(p0 - n), 0.013]]
        B.f([B.v(p, ST(p)) for p in q], 'glow_necro', 'star')
    for k in range(3):
        a0, a1 = math.pi / 2 + 2 * math.pi * k / 3, math.pi / 2 + 2 * math.pi * (k + 1) / 3
        p0, p1 = np.array([0.36 * math.cos(a0), 0.36 * math.sin(a0)]), np.array([0.36 * math.cos(a1), 0.36 * math.sin(a1)])
        d = (p1 - p0) / np.linalg.norm(p1 - p0)
        n = np.array([-d[1], d[0]]) * 0.018
        q = [[*(p0 + n), 0.013], [*(p1 + n), 0.013], [*(p1 - n), 0.013], [*(p0 - n), 0.013]]
        B.f([B.v(p, ST(p)) for p in q], 'glow_necro', 'star')
    for k in range(7):
        a = 2 * math.pi * k / 7 + 0.3
        c = np.array([0.88 * math.cos(a), 0.88 * math.sin(a), 0.014])
        t, nn = np.array([-math.sin(a), math.cos(a), 0]), np.array([math.cos(a), math.sin(a), 0])
        tri = [c - t * 0.05 - nn * 0.04, c + t * 0.05 - nn * 0.04, c + nn * 0.06] if k % 2 else [c - nn * 0.05, c + nn * 0.05, c + t * 0.05]
        P = np.array(tri)
        ids = [B.v(p, ST(p)) for p in tri]
        B.f(ids if np.cross(P[1] - P[0], P[2] - P[0])[2] > 0 else ids[::-1], 'glow_necro', 'runes')
    for k in range(4):
        a = 2 * math.pi * k / 4 + math.pi / 4
        mini_skull(B, 'skulls', (1.22 * math.cos(a), 1.22 * math.sin(a), 0.07), 1.0, R=rz(a + math.pi / 2), col='bone_d')
        vela(B, 'candles', (1.22 * math.cos(a + 0.35), 1.22 * math.sin(a + 0.35), 0.0), 0.14, r=0.03, flame=True, seed=80 + k)
    return B, {'spawn': [0.0, 0.0, 0.0], 'lights': [{'pos': [0, 0, 0.5], 'color': NECRO, 'range': 4.0}]}


def bookshelf():
    """Estante de madeira para a biblioteca profana (2 m, encosta na parede: o fundo fica em y = +0.25)."""
    B = Builder()
    g = np.random.default_rng(1120)
    for sx in (-1, 1):
        box(B, 'wood', (sx * 0.94, 0.0, 0.95), (0.1, 0.48, 1.9), 'wood_d')
    box(B, 'wood', (0, 0.22, 0.95), (1.9, 0.04, 1.9), 'wood_d')
    for z in (0.08, 0.62, 1.16, 1.7, 1.9):
        box(B, 'wood', (0, 0.0, z), (1.9, 0.46, 0.06), 'wood')
    for z0 in (0.11, 0.65, 1.19):
        x = -0.86
        while x < 0.84:
            w = g.uniform(0.05, 0.11)
            h = g.uniform(0.3, 0.46)
            if g.random() < 0.12:   # um vão ou um crânio no lugar dos livros
                if g.random() < 0.5 and x < 0.6:
                    mini_skull(B, 'skull', (x + 0.1, -0.02, z0 + 0.09), 1.1, R=rz(g.uniform(-0.3, 0.3)))
                x += 0.22
                continue
            col = ['book_r', 'book_g', 'book_b', 'cloth', 'wood_l', 'book_r'][int(g.integers(6))]
            lean = rz(0) @ ry(g.uniform(-0.12, 0.12) if g.random() < 0.3 else 0.0)
            box(B, 'books', (x + w / 2, -0.02, z0 + h / 2), (w - 0.008, 0.32, h), col, R=lean)
            x += w
    vela(B, 'candles', (0.6, -0.05, 1.73), 0.14, r=0.03, seed=90)
    return B, {'lights': [{'pos': [0.6, -0.3, 2.0], 'color': CANDLE, 'range': 3.0}]}


def lectern():
    B = Builder()
    cbox(B, 'wood', (0, 0, 0.05), (0.5, 0.4, 0.1), 'wood_d', ch=0.02)
    tube(B, 'wood', [[0, 0, 0.1], [0, 0.02, 1.0]], [0.06, 0.05], 'wood', n=5)
    R = rx(-0.45)
    cbox(B, 'wood', (0, 0.0, 1.06), (0.6, 0.45, 0.05), 'wood', R=R, ch=0.015)
    for sx in (-1, 1):
        B.hull('book', place([[sx * 0.01, -0.17, 0.035], [sx * 0.01, 0.17, 0.035], [sx * 0.25, -0.17, 0.06], [sx * 0.25, 0.17, 0.06],
                              [sx * 0.01, -0.17, 0.05], [sx * 0.01, 0.17, 0.05], [sx * 0.25, -0.17, 0.075], [sx * 0.25, 0.17, 0.075]], R, (0, 0.0, 1.06)), 'paper', ST)
    return B, {}


def rubble():
    B = Builder()
    g = np.random.default_rng(1130)
    for k in range(9):
        r = g.uniform(0.1, 0.22)
        a = g.uniform(0, 2 * math.pi)
        d = g.uniform(0.0, 0.45)
        cbox(B, 'rubble', (d * math.cos(a), d * math.sin(a), r * 0.35 + (0.1 if k < 2 else 0.0)), (r * 2, r * 1.5, r * 1.0),
             speckle(['stone', 'stone_d', 'stone_l', 'floor_d'], k), R=rz(g.uniform(0, 3)) @ rx(g.uniform(-0.4, 0.4)), ch=0.025, jit=0.02, seed=k)
    return B, {}


def banner():
    """Estandarte rasgado preso na parede (encosta: o fundo em y = 0)."""
    B = Builder()
    tube(B, 'pole', [[-0.42, -0.08, 1.9], [0.42, -0.08, 1.9]], [0.025, 0.025], 'wood_d', n=5)
    pts = [(-0.36, 1.88), (0.36, 1.88), (0.36, 0.95), (0.2, 0.8), (0.12, 0.95), (0.0, 0.7), (-0.14, 0.92), (-0.24, 0.82), (-0.36, 0.96)]
    for k in range(len(pts) - 2):
        tri = [pts[0], pts[k + 1], pts[k + 2]]
        for y in (-0.06, -0.07):
            ids = [B.v(np.array([x, y, z]), ST(0)) for x, z in tri]
            B.f(ids if y < -0.065 else ids[::-1], 'cloth', 'cloth')
    for x, z in ((0.0, 1.45),):
        ids = [B.v(np.array([x + 0.12 * math.cos(a), -0.075, z + 0.12 * math.sin(a)]), ST(0)) for a in np.linspace(0, 2 * math.pi, 7, endpoint=False)]
        B.f(ids[::-1], 'gold', 'emblem')
    mini_skull(B, 'emblem', (0.0, -0.11, 1.45), 0.75, col='bone')
    return B, {}


def stairs():
    """Escada da saída (4 m de largura) subindo para o sul, para dentro da rocha. Frente em -Y (olha para o salão)."""
    B = Builder()
    n = 6
    for k in range(n):
        y0, y1 = 0.33 * k, 2.0
        z = 0.36 * (k + 1)
        slab_top(B, 'steps', -1.9, 1.9, y0, y1, 0.0 if k == 0 else 0.36 * k - 0.05, z, ['stone', 'stone_d', 'stone_l'][k % 3], bev=0.03)
    for sx in (-1, 1):
        B.hull('cheek', [[sx * 1.9, 0, 0], [sx * 2.0, 0, 0], [sx * 1.9, 2.0, 0], [sx * 2.0, 2.0, 0], [sx * 1.9, 0, 0.5], [sx * 2.0, 0, 0.5],
                         [sx * 1.9, 2.0, H + 0.02], [sx * 2.0, 2.0, H + 0.02]], 'stone_d', ST)
        vela(B, 'candles', (sx * 1.6, 0.5, 0.72), 0.2, r=0.035, seed=95 + sx)
    return B, {'lights': [{'pos': [0, 0.6, 1.2], 'color': CANDLE, 'range': 3.6}]}


PIECES = {
    'SM_Env_Cat_Floor_01': lambda: floor(1),
    'SM_Env_Cat_Floor_02': lambda: floor(2),
    'SM_Env_Cat_Floor_03': lambda: floor(3),
    'SM_Env_Cat_Floor_04': lambda: floor(4),
    'SM_Env_Cat_Floor_05': lambda: floor(5),
    'SM_Env_Cat_Floor_06': lambda: floor(6),
    'SM_Env_Cat_Floor_Grave_01': floor_grave,
    'SM_Env_Cat_Floor_Hole_01': floor_hole,
    'SM_Env_Cat_Wall_01': lambda: wall(1),
    'SM_Env_Cat_Wall_02': lambda: wall(2),
    'SM_Env_Cat_Wall_Niche_01': lambda: wall_niche(1),
    'SM_Env_Cat_Wall_Niche_02': lambda: wall_niche(2),
    'SM_Env_Cat_Wall_Ossuary_01': wall_ossuary,
    'SM_Env_Cat_Wall_Torch_01': wall_torch,
    'SM_Env_Cat_Wall_Candles_01': wall_candles,
    'SM_Env_Cat_Wall_Shackles_01': wall_shackles,
    'SM_Env_Cat_Wall_Gate_01': wall_gate,
    'SM_Env_Cat_Quoin_01': quoin,
    'SM_Env_Cat_Top_01': top,
    'SM_Prop_Cat_Sarcophagus_01': lambda: sarcophagus(False),
    'SM_Prop_Cat_Sarcophagus_Open_01': lambda: sarcophagus(True),
    'SM_Prop_Cat_Column_01': column,
    'SM_Prop_Cat_Candelabra_01': candelabra,
    'SM_Prop_Cat_Brazier_01': brazier,
    'SM_Prop_Cat_Urns_01': urns,
    'SM_Prop_Cat_Altar_01': altar,
    'SM_Prop_Cat_Sigil_01': sigil,
    'SM_Prop_Cat_Bookshelf_01': bookshelf,
    'SM_Prop_Cat_Lectern_01': lectern,
    'SM_Prop_Cat_Rubble_01': rubble,
    'SM_Prop_Cat_Banner_01': banner,
    'SM_Bld_Cat_Stairs_01': stairs,
}
