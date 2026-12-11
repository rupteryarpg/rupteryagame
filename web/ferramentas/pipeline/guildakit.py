"""Kit do Salão da Guilda dos Aventureiros (o lugar central do jogo): interior de madeira e pedra, visto de cima.
Mesmo estilo dos outros kits: cada peça é um Builder com uma cor da paleta por face, sem textura.
Unidades em metros, Z para cima, frente da peça para -Y (no jogo, frente = +z, para a câmera). Piso de 2 x 2 m com topo em z = 0.
A parede do fundo (norte) é alta; a da frente (sul) é baixa, para a câmera ver o salão."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import gomo, icosphere
from envkit import ST, rz, rx, ry, by_normal, cbox, prism, ngon, tube, poly_circle, blob, lantern
import cidadekit as CK

NAME, DIR = 'GuildaKit', 'guilda'
PAL = {k: CK.PAL[k] for k in ['bark', 'bark_d', 'beam', 'beam_l', 'cloth_r', 'cloth_w', 'dark', 'fruit_o', 'glass', 'glow_fire', 'glow_lantern', 'gold', 'gold_d', 'hay', 'hay_d', 'iron', 'iron_l', 'paper', 'plaster', 'stone', 'stone_l', 'stone_w', 'water_d', 'wood', 'wood_d', 'wood_l']}
PAL.update({
    'plank': '#8a5f3c', 'plank_d': '#6f4a2e', 'plank_l': '#a2734a', 'plank_g': '#5a3c26',
    'floor_gap': '#2a1c14', 'rug': '#8e2a2c', 'rug_d': '#6e1f22', 'rug_b': '#d6a93e',
    'wall_s': '#8d8a84', 'wall_s_d': '#6f6c67', 'wall_s_l': '#a9a59d', 'plaster_g': '#d8c7a2',
    'emblem': '#e0b445', 'parch': '#eadcb6', 'parch_d': '#cdb98d', 'ink': '#25202a', 'quill': '#f2eee4',
    'skin': '#e0aa80', 'skin_d': '#c48a64', 'hair_g': '#b9b4ad', 'vest': '#6b4a30', 'vest_d': '#54381f',
    'shirt': '#e9dfc6', 'pants': '#3d3a43', 'boot': '#3b2a20', 'potion_r': '#d23a3a', 'potion_b': '#3b6fe0',
    'potion_g': '#58c24a', 'potion_p': '#a35bd6', 'straw': '#d6b35c', 'straw_d': '#b08f3f', 'target': '#c9483d',
    'coal': '#2b2522', 'glow_brew': '#9dff5a', 'glow_ember': '#ff6a1e', 'seal': '#5a161b', 'seal_d': '#2c0a0d',
})
FLAT = set(CK.FLAT) | {'floor_gap', 'glow_brew', 'glow_ember'}
GLOW = dict(CK.GLOW)
GLOW.update({'glow_brew': ('M_Caldo', (0.62, 1.0, 0.35)), 'glow_ember': ('M_Fogo', (1.0, 0.42, 0.12))})
H_WALL = 4.2          # altura das paredes do fundo e dos lados
FIRE = {'pos': [0, 0, 0], 'color': '#ffb24a', 'range': 8.0}


# ------------------------------------------------------------------ piso
def floor(v=1):
    """Tábuas ao longo de X, com emendas desencontradas e frestas escuras."""
    B = Builder()
    g = np.random.default_rng(300 + v)
    cbox(B, 'gap', (0, 0, -0.06), (2.0, 2.0, 0.1), 'floor_gap')
    w = 0.25
    for j in range(8):
        y = -1.0 + w / 2 + j * w
        cut = g.uniform(-0.7, 0.7) if g.random() < 0.7 else None
        segs = [(-1.0, cut), (cut, 1.0)] if cut is not None else [(-1.0, 1.0)]
        for a, b in segs:
            col = ['plank', 'plank', 'plank_d', 'plank_l'][int(g.integers(4))]
            if v == 2 and g.random() < 0.15:
                col = 'plank_g'
            cbox(B, 'planks', ((a + b) / 2, y, -0.02), (b - a - 0.025, w - 0.022, 0.04), by_normal(col, 'plank_d'), ch=0.008)
    return B, {}


def rug():
    """Tapete grande (4 x 6 m) vermelho com borda dourada e o brasão da guilda no meio."""
    B = Builder()
    hx, hy = 2.0, 3.0
    cbox(B, 'rug', (0, 0, 0.012), (2 * hx, 2 * hy, 0.02), 'rug')
    cbox(B, 'rug', (0, 0, 0.016), (2 * hx - 0.3, 2 * hy - 0.3, 0.02), 'rug_d')
    cbox(B, 'rug', (0, 0, 0.02), (2 * hx - 0.5, 2 * hy - 0.5, 0.02), 'rug')
    for sx in (-1, 1):
        cbox(B, 'rug_b', (sx * (hx - 0.2), 0, 0.024), (0.05, 2 * hy - 0.4, 0.02), 'rug_b')
    for sy in (-1, 1):
        cbox(B, 'rug_b', (0, sy * (hy - 0.2), 0.024), (2 * hx - 0.4, 0.05, 0.02), 'rug_b')
        for k in range(9):
            cbox(B, 'fringe', (-hx + 0.25 + k * (2 * hx - 0.5) / 8, sy * (hy + 0.05), 0.01), (0.05, 0.12, 0.012), 'rug_b')
    emblem_flat(B, (0, 0, 0.03), 1.0)
    return B, {}


def emblem_flat(B, c, s):
    """Brasão no chão: escudo dourado com espada (deitado, visto de cima)."""
    c = np.asarray(c, float)
    shield = [(-0.55, 0.6), (0.55, 0.6), (0.55, -0.05), (0.0, -0.75), (-0.55, -0.05)]
    B.hull('emblem', [c + [x * s, y * s, dz] for x, y in shield for dz in (0, 0.01)], 'emblem', ST)
    inner = [(-0.42, 0.48), (0.42, 0.48), (0.42, -0.02), (0.0, -0.58), (-0.42, -0.02)]
    B.hull('emblem', [c + [x * s, y * s, dz] for x, y in inner for dz in (0.01, 0.018)], 'rug_d', ST)
    cbox(B, 'emblem', c + [0, 0.05 * s, 0.022], (0.1 * s, 1.0 * s, 0.01), 'emblem')
    cbox(B, 'emblem', c + [0, 0.3 * s, 0.024], (0.5 * s, 0.08 * s, 0.01), 'emblem')


def seal():
    """O selo de Rupterya no chão do salão: disco vinho com anel dourado, oito pontas e o R gótico (contorno da fonte
    UnifrakturMaguntia, guardado em r_contornos.json pelo gerador da interface). Diâmetro de 5,4 m."""
    import json as _json, os as _os, mapbox_earcut as earcut
    B = Builder()
    R0 = 2.7
    W1 = {'Root': 1.0}
    def anel(r0, r1, z, col, n=64):
        for k in range(n):
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            q = [B.v((r0 * math.cos(a0), r0 * math.sin(a0), z), W1), B.v((r1 * math.cos(a0), r1 * math.sin(a0), z), W1),
                 B.v((r1 * math.cos(a1), r1 * math.sin(a1), z), W1), B.v((r0 * math.cos(a1), r0 * math.sin(a1), z), W1)]
            B.f(q, col, 'seal')
    def disco(r, z, col, n=64):
        c = B.v((0, 0, z), W1)
        for k in range(n):
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            B.f([c, B.v((r * math.cos(a0), r * math.sin(a0), z), W1), B.v((r * math.cos(a1), r * math.sin(a1), z), W1)], col, 'seal')
    disco(R0, 0.004, 'seal_d')
    disco(R0 * 0.84, 0.008, 'seal')
    anel(R0 * 0.86, R0 * 0.97, 0.012, 'gold')
    anel(R0 * 0.80, R0 * 0.815, 0.012, 'gold_d')
    for k in range(8):  # oito pontas para fora do anel
        a = 2 * math.pi * k / 8 + math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        L = 1.22 if k % 2 == 0 else 1.1
        pts = [(R0 * L * ca, R0 * L * sa), (R0 * 0.93 * ca - 0.22 * sa, R0 * 0.93 * sa + 0.22 * ca), (R0 * 0.93 * ca + 0.22 * sa, R0 * 0.93 * sa - 0.22 * ca)]
        ids = [B.v((x, y, 0.010), W1) for x, y in pts]
        B.f(ids if (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]) > 0 else ids[::-1], 'gold', 'seal')
    # o R: triangulação do contorno da letra (sem furos), um pouco acima do disco
    cont = _json.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'r_contornos.json')))
    S = R0 * 1.25
    for poly in cont:
        P = np.array([(x * S + 0.05, y * S) for x, y in poly], float)
        tri = earcut.triangulate_float64(P, np.array([len(P)], np.uint32))
        for k in range(0, len(tri), 3):
            a_, b_, c_ = P[tri[k]], P[tri[k + 1]], P[tri[k + 2]]
            ids = [B.v((p_[0], p_[1], 0.018), W1) for p_ in (a_, b_, c_)]
            cr = (b_[0] - a_[0]) * (c_[1] - a_[1]) - (b_[1] - a_[1]) * (c_[0] - a_[0])
            B.f(ids if cr > 0 else ids[::-1], 'gold', 'seal')
        # sombra escura do R (deslocada), dá relevo visto de cima
        for k in range(0, len(tri), 3):
            a_, b_, c_ = (P[tri[k + j]] + np.array([0.06, -0.08]) for j in range(3))
            ids = [B.v((p_[0], p_[1], 0.013), W1) for p_ in (a_, b_, c_)]
            cr = (b_[0] - a_[0]) * (c_[1] - a_[1]) - (b_[1] - a_[1]) * (c_[0] - a_[0])
            B.f(ids if cr > 0 else ids[::-1], 'seal_d', 'seal')
    return B, {}


# ------------------------------------------------------------------ paredes
def wall(kind='plain'):
    """Segmento de parede de 2 m: base de pedra (1,1 m) e reboco com enxaimel em cima; a face visível olha para -Y.
    window: janela acesa no meio; low: só a mureta (0,8 m) da frente, com capa de madeira."""
    B = Builder()
    g = np.random.default_rng({'plain': 11, 'window': 12, 'low': 13}[kind])
    t = 0.45
    if kind == 'low':
        cbox(B, 'base', (0, 0, 0.35), (2.02, t, 0.7), by_normal('wall_s_l', 'wall_s'), ch=0.02)
        stones(B, g, 0.7, -t / 2)
        cbox(B, 'cap', (0, 0, 0.75), (2.04, t + 0.1, 0.1), by_normal('beam_l', 'beam'), ch=0.015)
        return B, {}
    cbox(B, 'base', (0, 0, 0.55), (2.02, t, 1.1), by_normal('wall_s_l', 'wall_s'), ch=0.02)
    stones(B, g, 1.1, -t / 2)
    cbox(B, 'plaster', (0, 0.02, 1.1 + (H_WALL - 1.1) / 2), (2.02, t - 0.06, H_WALL - 1.1), by_normal('plaster_g', 'plaster_g'))
    for x in (-0.98, 0.98):
        cbox(B, 'beams', (x, -t / 2 + 0.02, 1.1 + (H_WALL - 1.1) / 2), (0.16, 0.08, H_WALL - 1.1), by_normal('beam_l', 'beam'), ch=0.01)
    for z in (1.18, 2.55, H_WALL - 0.08):
        cbox(B, 'beams', (0, -t / 2 + 0.02, z), (2.04, 0.08, 0.16), by_normal('beam_l', 'beam'), ch=0.01)
    if kind == 'window':
        cbox(B, 'win', (0, -t / 2 + 0.005, 1.9), (0.8, 0.05, 1.1), 'beam')
        cbox(B, 'glass', (0, -t / 2 - 0.0, 1.9), (0.62, 0.05, 0.92), 'glow_lantern')
        cbox(B, 'win', (0, -t / 2 - 0.02, 1.9), (0.06, 0.05, 0.92), 'beam')
        cbox(B, 'win', (0, -t / 2 - 0.02, 1.9), (0.62, 0.05, 0.06), 'beam')
        cbox(B, 'win', (0, -t / 2 - 0.08, 1.3), (0.9, 0.16, 0.06), by_normal('beam_l', 'beam'))
    else:
        for sx in (-1, 1):  # diagonal do enxaimel
            P = [(-0.9 * sx, 1.25), (-0.78 * sx, 1.25), (0.9 * sx, 2.45), (0.78 * sx, 2.45)]
            B.hull('beams', [[x, y, z] for x, z in P for y in (-t / 2 + 0.0, -t / 2 + 0.05)], by_normal('beam', 'beam'), ST)
            break
    return B, {}


def stones(B, g, h, y):
    rows = max(2, int(h / 0.27))
    for j in range(rows):
        z = 0.14 + j * (h - 0.06) / rows
        a = -1.0 + (0.0 if j % 2 else 0.28)
        while a < 1.0:
            L = g.uniform(0.42, 0.62)
            b0, b1 = max(-1.0, a), min(1.0, a + L - 0.03)
            if b1 - b0 > 0.12:
                col = 'wall_s_l' if g.random() < 0.3 else ('wall_s' if g.random() < 0.65 else 'wall_s_d')
                cbox(B, 'blocks', ((b0 + b1) / 2, y - 0.01, z), (b1 - b0, 0.04, (h - 0.06) / rows - 0.04), col)
            a += L


def pillar():
    """Pilar de madeira grosso com pé de pedra e mão-francesa (fica nos cantos e no meio das paredes)."""
    B = Builder()
    cbox(B, 'foot', (0, 0, 0.25), (0.7, 0.7, 0.5), by_normal('wall_s_l', 'wall_s_d'), ch=0.04)
    cbox(B, 'post', (0, 0, 0.5 + (H_WALL - 0.3) / 2), (0.42, 0.42, H_WALL - 0.3), by_normal('beam_l', 'beam'), ch=0.03)
    cbox(B, 'post', (0, 0, H_WALL - 0.05), (0.62, 0.62, 0.2), by_normal('beam_l', 'beam'), ch=0.02)
    for k in (0.9, 2.4):
        cbox(B, 'bands', (0, 0, k), (0.45, 0.45, 0.06), 'iron')
    return B, {}


# ------------------------------------------------------------------ lareira e paredes decoradas
def fireplace():
    """Lareira grande de pedra no meio da parede do fundo: fogo aceso, lenha, escudo e espadas cruzadas em cima."""
    B = Builder()
    g = np.random.default_rng(71)
    W, D = 3.4, 1.0
    cbox(B, 'hearth', (0, -0.15, 0.08), (W + 0.6, D + 0.6, 0.16), by_normal('wall_s_l', 'wall_s_d'), ch=0.03)
    for sx in (-1, 1):
        cbox(B, 'jamb', (sx * (W / 2 - 0.3), 0.0, 0.85), (0.6, D, 1.5), by_normal('wall_s_l', 'wall_s'), ch=0.04)
    cbox(B, 'lintel', (0, 0.0, 1.8), (W, D + 0.05, 0.42), by_normal('wall_s_l', 'wall_s'), ch=0.04)
    cbox(B, 'mantel', (0, -0.1, 2.06), (W + 0.3, D + 0.25, 0.14), by_normal('beam_l', 'beam'), ch=0.02)
    cbox(B, 'chimney', (0, 0.15, 2.1 + (H_WALL + 0.3 - 2.1) / 2), (W - 0.9, D - 0.3, H_WALL + 0.3 - 2.1), by_normal('wall_s_l', 'wall_s'), ch=0.04)
    for j in range(6):
        z = 2.35 + j * 0.34
        for sx in (-1, 0, 1):
            x = sx * 0.62 + (0.3 if j % 2 else 0.0)
            if abs(x) < 1.2:
                cbox(B, 'blocks', (x, -0.21 + 0.15 - (D - 0.3) / 2, z), (0.55, 0.04, 0.28), 'wall_s_l' if g.random() < 0.4 else 'wall_s_d')
    cbox(B, 'back', (0, 0.35, 0.85), (W - 1.2, 0.2, 1.5), 'coal')
    cbox(B, 'floor', (0, -0.05, 0.2), (W - 1.2, D - 0.2, 0.08), 'coal')
    for k in range(5):  # lenha cruzada
        a = -0.5 + k * 0.25
        tube(B, 'logs', [[a - 0.25, -0.2 + 0.08 * k % 2, 0.3], [a + 0.3, 0.15, 0.32 + 0.04 * (k % 2)]], [0.07, 0.07], 'bark', n=6)
    for k, (x, h, r) in enumerate(((-0.35, 0.75, 0.22), (0.0, 1.0, 0.28), (0.35, 0.7, 0.2), (-0.15, 0.55, 0.16), (0.2, 0.5, 0.15))):
        B.hull('fire', [[x + r * math.cos(a), -0.05 + r * 0.7 * math.sin(a), 0.32] for a in np.linspace(0, 6.28, 6, endpoint=False)] +
               [[x + g.uniform(-0.05, 0.05), -0.05, 0.32 + h]], 'glow_fire', ST)
    for k in range(7):
        cbox(B, 'embers', (g.uniform(-0.7, 0.7), g.uniform(-0.3, 0.2), 0.25), (0.12, 0.1, 0.06), 'glow_ember', R=rz(g.uniform(0, 3)))
    # escudo e espadas cruzadas no peito da chaminé
    c = np.array([0, -0.33, 3.15])
    for s in (-1, 1):
        R = ry(s * 0.75)
        cbox(B, 'swords', c + R @ np.array([0, 0, 0.0]), (0.08, 0.05, 1.5), by_normal('stone_l', 'stone'), R=R)
        cbox(B, 'swords', c + R @ np.array([0, -0.01, -0.5]), (0.34, 0.06, 0.06), 'gold', R=R)
        cbox(B, 'swords', c + R @ np.array([0, -0.01, -0.68]), (0.06, 0.06, 0.3), 'beam', R=R)
    shield = [(-0.42, 0.5), (0.42, 0.5), (0.42, -0.05), (0.0, -0.6), (-0.42, -0.05)]
    B.hull('shield', [[x, y, z + 3.15] for x, z in shield for y in (-0.36, -0.42)], by_normal('cloth_r', 'cloth_r'), ST)
    B.hull('shield', [[x * 0.45, y, z * 0.55 + 3.18] for x, z in shield for y in (-0.42, -0.45)], 'gold', ST)
    # pote de lenha ao lado
    for sx in (-1, 1):
        for k in range(3):
            tube(B, 'woodpile', [[sx * 2.05 - 0.3, -0.2 + k * 0.17, 0.12 + 0.12 * (k % 2)], [sx * 2.05 + 0.3, -0.2 + k * 0.17, 0.12 + 0.12 * (k % 2)]],
                 [0.08, 0.08], 'bark', n=6)
    return B, {'lights': [dict(FIRE, pos=[0, -0.6, 0.7])]}


def banner():
    """Estandarte vermelho da guilda pendurado na parede, com espada e escudo dourados."""
    B = Builder()
    cbox(B, 'rod', (0, -0.05, 3.55), (1.2, 0.07, 0.07), 'beam')
    for sx in (-1, 1):
        ngon(B, 'rod', (sx * 0.62, -0.05, 3.52), 0.05, 0.06, 6, 'gold')
    pts = [(-0.5, 3.52), (0.5, 3.52), (0.5, 1.45), (0.0, 1.15), (-0.5, 1.45)]
    B.hull('cloth', [[x, y, z] for x, z in pts for y in (-0.1, -0.07)], by_normal('cloth_r', 'cloth_r'), ST)
    for sx in (-1, 1):
        cbox(B, 'trim', (sx * 0.46, -0.105, 2.4), (0.05, 0.01, 2.0), 'gold')
    sh = [(-0.28, 2.95), (0.28, 2.95), (0.28, 2.55), (0.0, 2.2), (-0.28, 2.55)]
    B.hull('emblem', [[x, y, z] for x, z in sh for y in (-0.11, -0.115)], 'gold', ST)
    B.hull('emblem', [[x * 0.7, y, (z - 2.6) * 0.75 + 2.6] for x, z in sh for y in (-0.115, -0.12)], 'cloth_r', ST)
    cbox(B, 'emblem', (0, -0.123, 2.55), (0.06, 0.01, 0.7), 'gold')
    cbox(B, 'emblem', (0, -0.123, 2.72), (0.3, 0.01, 0.05), 'gold')
    return B, {}


def mission_board():
    """Mural de contratos na parede atrás do balcão: cartazes de procurado e um mapa."""
    B = Builder()
    cbox(B, 'frame', (0, -0.05, 2.2), (2.3, 0.1, 1.5), by_normal('beam_l', 'beam'), ch=0.02)
    cbox(B, 'cork', (0, -0.1, 2.2), (2.1, 0.04, 1.3), by_normal('wood_l', 'wood_l'))
    g = np.random.default_rng(5)
    for k, (x, z, w, h, col) in enumerate(((-0.75, 2.45, 0.42, 0.55, 'parch'), (-0.2, 2.5, 0.4, 0.5, 'parch_d'), (0.35, 2.45, 0.45, 0.55, 'parch'),
                                           (0.82, 2.35, 0.3, 0.42, 'parch_d'), (-0.6, 1.85, 0.5, 0.4, 'parch_d'), (0.1, 1.85, 0.6, 0.42, 'paper'),
                                           (0.75, 1.82, 0.34, 0.38, 'parch'))):
        a = g.uniform(-0.1, 0.1)
        R = ry(a)
        cbox(B, 'posters', np.array([x, -0.125 - 0.003 * k, z]), (w, 0.01, h), col, R=R)
        cbox(B, 'posters', np.array([x, -0.135 - 0.003 * k, z + h / 2 - 0.05]), (0.05, 0.01, 0.05), 'cloth_r', R=R)
        if k < 4:  # rosto do procurado
            cbox(B, 'posters', np.array([x, -0.135 - 0.003 * k, z + 0.03]), (w * 0.5, 0.01, h * 0.38), 'stone_w', R=R)
            cbox(B, 'posters', np.array([x, -0.135 - 0.003 * k, z - h * 0.32]), (w * 0.7, 0.01, 0.04), 'ink', R=R)
    cbox(B, 'sign', (0, -0.14, 3.12), (1.3, 0.08, 0.34), by_normal('beam_l', 'beam'), ch=0.02)
    cbox(B, 'sign', (0, -0.185, 3.12), (1.0, 0.01, 0.08), 'gold')
    return B, {}


# ------------------------------------------------------------------ balcão de missões e atendente
def counter():
    """Balcão de missões (3,2 m): madeira com cintas de ferro e o brasão na frente; contratos, pena, sino e moedas em cima."""
    B = Builder()
    L, D, Hc = 3.2, 0.85, 1.05
    cbox(B, 'body', (0, 0, Hc / 2), (L, D, Hc), by_normal('wood_l', 'wood'), ch=0.03)
    cbox(B, 'top', (0, -0.05, Hc + 0.05), (L + 0.2, D + 0.2, 0.1), by_normal('plank_l', 'beam'), ch=0.02)
    cbox(B, 'plinth', (0, -0.02, 0.06), (L + 0.08, D + 0.06, 0.12), 'beam')
    for x in np.linspace(-L / 2 + 0.06, L / 2 - 0.06, 6):
        cbox(B, 'iron', (x, -D / 2 - 0.01, Hc / 2), (0.07, 0.03, Hc - 0.1), 'iron')
        for z in (0.25, Hc - 0.2):
            ngon(B, 'iron', (x, -D / 2 - 0.03, z), 0.025, 0.02, 6, 'iron_l', R=rx(math.pi / 2))
    sh = [(-0.24, 0.82), (0.24, 0.82), (0.24, 0.48), (0.0, 0.2), (-0.24, 0.48)]
    B.hull('crest', [[x, y, z] for x, z in sh for y in (-D / 2 - 0.02, -D / 2 - 0.05)], 'emblem', ST)
    B.hull('crest', [[x * 0.65, y, (z - 0.55) * 0.7 + 0.55] for x, z in sh for y in (-D / 2 - 0.05, -D / 2 - 0.06)], 'cloth_r', ST)
    top = Hc + 0.1
    for k in range(5):  # pilha de contratos
        cbox(B, 'papers', (-0.95 + 0.02 * k, -0.1, top + 0.012 + 0.024 * k), (0.42, 0.32, 0.02), 'parch' if k % 2 else 'parch_d', R=rz(0.08 * (k - 2)))
    for k in range(2):  # pergaminhos enrolados
        tube(B, 'scrolls', [[-0.55 + k * 0.12, 0.12, top + 0.05], [-0.25 + k * 0.12, 0.25, top + 0.05]], [0.045, 0.045], 'parch', n=6)
    ngon(B, 'ink', (0.1, -0.05, top), 0.06, 0.1, 6, 'ink')
    tube(B, 'quill', [[0.1, -0.05, top + 0.08], [0.0, 0.12, top + 0.42]], [0.012, 0.04], 'quill', n=4)
    cbox(B, 'contract', (0.15, -0.25, top + 0.01), (0.36, 0.26, 0.015), 'paper', R=rz(-0.2))
    gomo(B, 'pouch', (0.75, -0.05, top + 0.12), (0.14, 0.12, 0.13), by_normal('vest', 'vest_d'), ST, seed=3)
    for k in range(5):
        ngon(B, 'coins', (0.95 + 0.04 * (k % 2), -0.2 + 0.03 * k, top + 0.01 * k), 0.05, 0.012, 8, 'gold')
    ngon(B, 'bell', (1.3, -0.1, top), 0.08, 0.03, 8, 'beam')
    B.hull('bell', [[1.3 + 0.08 * math.cos(a), -0.1 + 0.08 * math.sin(a), top + 0.03] for a in np.linspace(0, 6.28, 8, endpoint=False)] +
           [[1.3, -0.1, top + 0.15]], by_normal('gold', 'gold_d'), ST)
    ngon(B, 'bell', (1.3, -0.1, top + 0.15), 0.015, 0.05, 6, 'gold_d')
    lantern(B, (-1.4, 0.15, top + 0.22), 0.75)
    return B, {'lights': [{'pos': [-1.4, 0.15, top + 0.22], 'color': '#ffd27a', 'range': 5.0}]}


def clerk():
    """Atendente da guilda: homem forte de barba grisalha e tapa-olho, colete de couro e faixa vermelha com o broche
    da guilda. Fica atrás do balcão, de frente para a câmera, com as mãos apoiadas."""
    B = Builder()
    for sx in (-1, 1):
        cbox(B, 'legs', (sx * 0.13, 0, 0.45), (0.2, 0.22, 0.9), by_normal('pants', 'pants'), ch=0.03)
        cbox(B, 'boots', (sx * 0.13, -0.03, 0.12), (0.22, 0.3, 0.24), by_normal('boot', 'boot'), ch=0.03)
    # tronco: camisa por baixo, colete por cima, barriga um pouco para a frente
    B.hull('shirt', [[x, y, z] for x, y, z in ((-0.3, -0.16, 0.95), (0.3, -0.16, 0.95), (-0.3, 0.16, 0.95), (0.3, 0.16, 0.95),
                                                 (-0.36, -0.2, 1.55), (0.36, -0.2, 1.55), (-0.36, 0.17, 1.55), (0.36, 0.17, 1.55),
                                                 (-0.3, -0.14, 1.72), (0.3, -0.14, 1.72), (-0.3, 0.14, 1.72), (0.3, 0.14, 1.72), (0, -0.26, 1.2))],
           by_normal('shirt', 'shirt'), ST)
    for sx in (-1, 1):
        B.hull('vest', [[sx * x, y, z] for x, y, z in ((0.08, -0.205, 0.98), (0.33, -0.18, 0.98), (0.08, -0.255, 1.25), (0.38, -0.21, 1.55),
                                                         (0.14, -0.215, 1.62), (0.33, -0.16, 1.72), (0.33, 0.18, 1.72), (0.38, 0.19, 1.55),
                                                         (0.33, 0.18, 0.98), (0.08, 0.2, 1.0))], by_normal('vest', 'vest_d'), ST)
    cbox(B, 'sash', (0, -0.005, 1.04), (0.66, 0.42, 0.14), by_normal('cloth_r', 'cloth_r'), ch=0.03)
    ngon(B, 'badge', (0.18, -0.22, 1.42), 0.06, 0.02, 6, 'gold', R=rx(math.pi / 2))
    # braços: mangas arregaçadas, braçadeira de couro, mãos apoiadas no balcão (à frente)
    for sx in (-1, 1):
        tube(B, 'arms', [[sx * 0.42, 0.0, 1.62], [sx * 0.47, -0.08, 1.32]], [0.1, 0.09], 'shirt', n=6)
        tube(B, 'arms', [[sx * 0.47, -0.08, 1.32], [sx * 0.4, -0.45, 1.16]], [0.075, 0.07], 'skin', n=6)
        tube(B, 'arms', [[sx * 0.46, -0.16, 1.27], [sx * 0.43, -0.34, 1.2]], [0.085, 0.085], 'vest_d', n=6)
        gomo(B, 'hands', (sx * 0.38, -0.52, 1.14), (0.08, 0.1, 0.05), by_normal('skin', 'skin_d'), ST, seed=4 + sx)
    # cabeça
    ngon(B, 'neck', (0, -0.02, 1.7), 0.1, 0.12, 8, 'skin_d')
    gomo(B, 'head', (0, -0.03, 1.94), (0.17, 0.18, 0.2), by_normal('skin', 'skin_d'), ST, seed=9)
    gomo(B, 'hair', (0, 0.03, 2.03), (0.175, 0.16, 0.14), by_normal('hair_g', 'hair_g'), ST, seed=10)
    gomo(B, 'beard', (0, -0.12, 1.82), (0.15, 0.1, 0.13), by_normal('hair_g', 'hair_g'), ST, seed=11)
    gomo(B, 'nose', (0, -0.2, 1.93), (0.035, 0.04, 0.05), 'skin_d', ST, seed=12)
    cbox(B, 'patch', (0.07, -0.19, 1.99), (0.08, 0.03, 0.07), 'ink')
    tube(B, 'patch', [[-0.16, -0.12, 2.05], [0.0, -0.2, 2.03], [0.16, -0.12, 1.96]], [0.008, 0.008, 0.008], 'ink', n=4)
    cbox(B, 'eye', (-0.07, -0.185, 1.99), (0.035, 0.02, 0.025), 'ink')
    cbox(B, 'brow', (-0.07, -0.19, 2.03), (0.08, 0.03, 0.025), 'hair_g')
    return B, {}


# ------------------------------------------------------------------ lojas dentro do salão
def alchemy():
    """Balcão do alquimista: estante de poções encostada na parede e um caldeirão verde borbulhando."""
    B = Builder()
    L = 2.8
    cbox(B, 'shelf', (0, 0.55, 1.35), (L, 0.45, 2.7), by_normal('beam_l', 'beam'), ch=0.02)
    cols = ['potion_r', 'potion_b', 'potion_g', 'potion_p']
    g = np.random.default_rng(23)
    for j, z in enumerate((0.55, 1.15, 1.75, 2.35)):
        cbox(B, 'shelf', (0, 0.3, z - 0.04), (L - 0.1, 0.42, 0.06), by_normal('wood_l', 'wood'))
        x = -L / 2 + 0.22
        while x < L / 2 - 0.2:
            col = cols[int(g.integers(4))]
            r, h = g.uniform(0.06, 0.09), g.uniform(0.16, 0.26)
            ngon(B, 'bottles', (x, 0.28, z), r, h, 6, by_normal(col, col))
            ngon(B, 'bottles', (x, 0.28, z + h), r * 0.45, 0.07, 6, 'parch_d')
            x += r * 2 + g.uniform(0.04, 0.1)
    cbox(B, 'counter', (0, -0.55, 0.5), (L, 0.75, 1.0), by_normal('wood_l', 'wood'), ch=0.03)
    cbox(B, 'counter', (0, -0.58, 1.04), (L + 0.15, 0.9, 0.08), by_normal('plank_l', 'beam'), ch=0.02)
    for k, col in enumerate(('potion_r', 'potion_b', 'potion_r', 'potion_g')):
        x = -0.9 + k * 0.32
        B.hull('display', [[x + 0.1 * math.cos(a), -0.6 + 0.1 * math.sin(a), 1.08] for a in np.linspace(0, 6.28, 6, endpoint=False)] +
               [[x + 0.11 * math.cos(a), -0.6 + 0.11 * math.sin(a), 1.2] for a in np.linspace(0, 6.28, 6, endpoint=False)], col, ST)
        ngon(B, 'display', (x, -0.6, 1.24), 0.04, 0.1, 6, 'parch_d')
    # caldeirão
    c = np.array([1.05, -0.62, 1.08])
    ring = lambda r, z: [c + [r * math.cos(a), r * math.sin(a), z] for a in np.linspace(0, 6.28, 8, endpoint=False)]
    B.hull('cauldron', ring(0.18, 0) + ring(0.26, 0.15) + ring(0.22, 0.3), by_normal('iron_l', 'iron'), ST)
    B.hull('brew', ring(0.2, 0.27) + ring(0.2, 0.29), 'glow_brew', ST)
    gomo(B, 'brew', c + [0.05, 0.02, 0.33], (0.06, 0.06, 0.04), 'glow_brew', ST, seed=2)
    sign(B, (0, -0.25, 2.95), 'potion_r')
    return B, {'lights': [{'pos': [1.05, -0.62, 1.5], 'color': '#ffcf7a', 'range': 4.5}]}


def forge():
    """Canto do ferreiro: forja de pedra com brasa, chaminé curta, bigorna, rebolo, tina d'água e espadas no suporte."""
    B = Builder()
    cbox(B, 'forge', (0, 0.45, 0.45), (1.6, 1.1, 0.9), by_normal('wall_s_l', 'wall_s'), ch=0.04)
    cbox(B, 'coals', (0, 0.4, 0.92), (1.1, 0.7, 0.06), 'coal')
    g = np.random.default_rng(41)
    for k in range(9):
        cbox(B, 'coals', (g.uniform(-0.45, 0.45), 0.4 + g.uniform(-0.25, 0.25), 0.96), (0.13, 0.11, 0.07), 'glow_ember' if k % 3 else 'glow_fire', R=rz(g.uniform(0, 3)))
    cbox(B, 'hood', (0, 0.6, 2.0), (1.5, 0.8, 0.5), by_normal('wall_s_l', 'wall_s'), taper=0.6, ch=0.03)
    cbox(B, 'hood', (0, 0.65, 2.9), (0.6, 0.5, 1.4), by_normal('wall_s_l', 'wall_s'), ch=0.03)
    # bigorna em cima de um toco
    ngon(B, 'stump', (-1.25, -0.4, 0), 0.25, 0.5, 8, by_normal('bark', 'bark_d'))
    cbox(B, 'anvil', (-1.25, -0.4, 0.58), (0.3, 0.22, 0.16), by_normal('iron_l', 'iron'))
    cbox(B, 'anvil', (-1.25, -0.4, 0.72), (0.62, 0.26, 0.12), by_normal('iron_l', 'iron'), ch=0.02)
    B.hull('anvil', [[-0.94, -0.4 + dy, 0.66 + dz] for dy in (-0.08, 0.08) for dz in (0, 0.12)] + [[-0.72, -0.4, 0.75]], by_normal('iron_l', 'iron'), ST)
    tube(B, 'hammer', [[-1.3, -0.45, 0.8], [-1.0, -0.6, 0.82]], [0.02, 0.02], 'beam', n=4)
    cbox(B, 'hammer', (-1.32, -0.44, 0.82), (0.1, 0.16, 0.08), 'iron', R=rz(0.4))
    # tina e rebolo
    ngon(B, 'tub', (1.25, -0.35, 0), 0.32, 0.5, 8, by_normal('wood_l', 'wood'))
    ngon(B, 'tub', (1.25, -0.35, 0.46), 0.27, 0.02, 8, 'water_d')
    tube(B, 'wheel', [[1.2, 0.55, 0.75], [1.4, 0.55, 0.75]], [0.32, 0.32], 'stone_l', n=10)
    cbox(B, 'wheel', (1.3, 0.55, 0.38), (0.36, 0.12, 0.76), 'beam')
    # suporte de espadas
    cbox(B, 'rack', (0, -0.65, 0.08), (1.3, 0.3, 0.16), by_normal('beam_l', 'beam'))
    cbox(B, 'rack', (0, -0.65, 1.25), (1.3, 0.12, 0.08), 'beam')
    for k in range(4):
        x = -0.45 + k * 0.3
        cbox(B, 'blades', (x, -0.65, 0.75), (0.07, 0.03, 1.1), by_normal('stone_l', 'stone_l'))
        cbox(B, 'blades', (x, -0.65, 1.37), (0.24, 0.06, 0.05), 'gold' if k % 2 else 'iron')
        cbox(B, 'blades', (x, -0.65, 1.5), (0.05, 0.05, 0.22), 'beam')
    return B, {'lights': [{'pos': [0, 0.3, 1.2], 'color': '#ffb24a', 'range': 5.5}]}


def sign(B, c, col):
    c = np.asarray(c, float)
    cbox(B, 'sign', c, (1.1, 0.08, 0.36), by_normal('beam_l', 'beam'), ch=0.02)
    B.hull('sign', [c + [x, -0.05, z] for x, z in poly_circle(0.12, 6)] + [c + [x, -0.07, z] for x, z in poly_circle(0.12, 6)], col, ST)


# ------------------------------------------------------------------ móveis
def long_table():
    """Mesa comprida com dois bancos, canecas, pratos e uma vela."""
    B = Builder()
    L = 3.2
    cbox(B, 'top', (0, 0, 0.82), (L, 1.0, 0.1), by_normal('plank_l', 'plank_d'), ch=0.02)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cbox(B, 'legs', (sx * (L / 2 - 0.25), sy * 0.35, 0.38), (0.12, 0.12, 0.77), 'beam')
        cbox(B, 'legs', (sx * (L / 2 - 0.25), 0, 0.2), (0.1, 0.72, 0.08), 'beam')
    for sy in (-1, 1):
        cbox(B, 'bench', (0, sy * 0.85, 0.45), (L - 0.2, 0.36, 0.08), by_normal('plank_l', 'plank_d'), ch=0.015)
        for sx in (-1, 1):
            cbox(B, 'bench', (sx * (L / 2 - 0.4), sy * 0.85, 0.21), (0.08, 0.3, 0.42), 'beam')
    g = np.random.default_rng(8)
    for k in range(4):
        x, y = -1.1 + k * 0.72, (-0.25 if k % 2 else 0.25)
        ngon(B, 'plates', (x, y, 0.87), 0.15, 0.02, 8, 'stone_l')
        ngon(B, 'mugs', (x + 0.22, y * 0.4, 0.87), 0.06, 0.15, 6, by_normal('wood_l', 'wood'))
        if k % 2:
            gomo(B, 'food', (x, y, 0.92), (0.08, 0.06, 0.04), 'fruit_o', ST, seed=k)
    ngon(B, 'candle', (0, 0, 0.87), 0.07, 0.02, 6, 'iron')
    ngon(B, 'candle', (0, 0, 0.89), 0.04, 0.16, 6, 'cloth_w')
    B.hull('flame', [[0.02 * math.cos(a), 0.02 * math.sin(a), 1.05] for a in (0, 2.1, 4.2)] + [[0, 0, 1.14]], 'glow_lantern', ST)
    return B, {'lights': [{'pos': [0, 0, 1.15], 'color': '#ffcf7a', 'range': 4.0}]}


def candelabra():
    """Candelabro de ferro de pé, com cinco velas: a luz quente do salão."""
    B = Builder()
    ngon(B, 'base', (0, 0, 0), 0.26, 0.08, 6, 'iron')
    ngon(B, 'pole', (0, 0, 0.08), 0.04, 1.85, 6, 'iron')
    for a in np.linspace(0, 6.28, 5, endpoint=False):
        p = np.array([0.28 * math.cos(a), 0.28 * math.sin(a), 1.95])
        tube(B, 'arms', [[0, 0, 1.75], p - [0, 0, 0.08], p], [0.018, 0.018, 0.018], 'iron', n=4)
        ngon(B, 'cups', p, 0.05, 0.03, 6, 'iron_l')
        ngon(B, 'wax', p + [0, 0, 0.03], 0.03, 0.14, 6, 'cloth_w')
        B.hull('flame', [p + [0.016 * math.cos(b), 0.016 * math.sin(b), 0.17] for b in (0, 2.1, 4.2)] + [p + [0, 0, 0.25]], 'glow_lantern', ST)
    return B, {'lights': [{'pos': [0, 0, 2.1], 'color': '#ffd27a', 'range': 6.0}]}


def weapon_rack():
    """Suporte de armas do canto de treino: duas espadas, lança e machado, escudo redondo encostado."""
    B = Builder()
    for sx in (-1, 1):
        cbox(B, 'frame', (sx * 0.8, 0, 0.8), (0.1, 0.3, 1.6), by_normal('beam_l', 'beam'))
    for z in (0.35, 1.3):
        cbox(B, 'frame', (0, 0, z), (1.7, 0.1, 0.08), by_normal('beam_l', 'beam'))
    for k, x in enumerate((-0.5, -0.2)):
        cbox(B, 'weapons', (x, -0.06, 0.95), (0.07, 0.03, 1.15), 'stone_l')
        cbox(B, 'weapons', (x, -0.06, 1.55), (0.25, 0.05, 0.05), 'gold')
        cbox(B, 'weapons', (x, -0.06, 1.7), (0.05, 0.05, 0.22), 'beam')
    tube(B, 'weapons', [[0.15, -0.06, 0.1], [0.15, -0.06, 2.3]], [0.025, 0.025], 'wood_l', n=5)
    B.hull('weapons', [[0.15 + dx, -0.06 + dy, 2.3] for dx in (-0.06, 0.06) for dy in (-0.015, 0.015)] + [[0.15, -0.06, 2.55]], 'stone_l', ST)
    tube(B, 'weapons', [[0.5, -0.06, 0.15], [0.5, -0.06, 1.75]], [0.025, 0.025], 'wood_l', n=5)
    B.hull('weapons', [[0.5 + dx, -0.06 + dy, 1.5 + dz] for dx, dz in ((0, -0.12), (0, 0.12), (0.3, -0.22), (0.3, 0.22)) for dy in (-0.015, 0.015)], 'stone_l', ST)
    c = np.array([-0.35, -0.42, 0.42])
    disk = lambda r, y: [c + [r * math.cos(a), y, r * math.sin(a)] for a in np.linspace(0, 6.28, 10, endpoint=False)]
    B.hull('shield', disk(0.42, 0.0) + disk(0.42, 0.06), by_normal('wood_l', 'wood'), ST)
    B.hull('shield', disk(0.12, -0.03) + disk(0.08, -0.08), 'iron_l', ST)
    B.hull('shield', disk(0.44, 0.01) + disk(0.44, 0.04), 'iron', ST)
    return B, {}


def dummy():
    """Boneco de treino de palha num poste, com elmo amassado e alvo pintado no peito."""
    B = Builder()
    ngon(B, 'base', (0, 0, 0), 0.35, 0.1, 8, by_normal('wood_l', 'wood'))
    ngon(B, 'post', (0, 0, 0.1), 0.06, 1.0, 6, 'beam')
    gomo(B, 'straw', (0, 0, 1.3), (0.26, 0.2, 0.34), by_normal('straw', 'straw_d'), ST, seed=3, jitter=0.08)
    tube(B, 'straw', [[-0.55, 0, 1.45], [0.55, 0, 1.45]], [0.07, 0.07], 'straw', n=6)
    for r, col, dy in ((0.16, 'target', -0.19), (0.1, 'cloth_w', -0.2), (0.05, 'target', -0.21)):
        B.hull('target', [[r * math.cos(a), dy, 1.32 + r * math.sin(a)] for a in np.linspace(0, 6.28, 8, endpoint=False)] +
               [[r * math.cos(a), dy - 0.01, 1.32 + r * math.sin(a)] for a in np.linspace(0, 6.28, 8, endpoint=False)], col, ST)
    gomo(B, 'head', (0, 0, 1.78), (0.15, 0.15, 0.16), by_normal('straw', 'straw_d'), ST, seed=4)
    B.hull('helm', [[0.17 * math.cos(a), 0.17 * math.sin(a), 1.82] for a in np.linspace(0, 6.28, 8, endpoint=False)] + [[0.02, 0, 2.0]],
           by_normal('iron_l', 'iron'), ST)
    return B, {}


def barrels():
    B = Builder()
    CK.barrel(B, (0, 0, 0))
    CK.barrel(B, (0.62, 0.15, 0))
    CK.barrel(B, (0.3, 0.55, 0), 0.9)
    CK.crate(B, (-0.7, 0.2, 0), 1.0, 0.3)
    CK.sack(B, (-0.45, -0.45, 0))
    return B, {}


def crates():
    B = Builder()
    CK.crate(B, (0, 0, 0), 1.0, 0.1)
    CK.crate(B, (0.7, 0.05, 0), 0.9, -0.2)
    CK.crate(B, (0.3, 0.1, 0.6), 0.75, 0.4)
    CK.sack(B, (-0.55, -0.35, 0))
    return B, {}


def trophy():
    """Troféu de caça na parede: crânio de fera com chifres numa placa de madeira."""
    B = Builder()
    cbox(B, 'plaque', (0, -0.05, 2.9), (0.7, 0.08, 0.8), by_normal('beam_l', 'beam'), ch=0.03)
    gomo(B, 'skull', (0, -0.2, 2.9), (0.16, 0.18, 0.2), by_normal('bone' if 'bone' in PAL else 'cloth_w', 'stone_l'), ST, seed=2)
    for sx in (-1, 1):
        tube(B, 'horns', [[sx * 0.12, -0.2, 3.0], [sx * 0.35, -0.25, 3.15], [sx * 0.42, -0.3, 3.4]], [0.05, 0.035, 0.01], 'cloth_w', n=5)
    cbox(B, 'eyes', (0, -0.36, 2.92), (0.18, 0.02, 0.05), 'ink')
    return B, {}


PIECES = {
    'SM_Guild_Floor_01': lambda: floor(1),
    'SM_Guild_Floor_02': lambda: floor(2),
    'SM_Guild_Rug_01': rug,
    'SM_Guild_Seal_01': seal,
    'SM_Guild_Wall_01': lambda: wall('plain'),
    'SM_Guild_Wall_Window_01': lambda: wall('window'),
    'SM_Guild_Wall_Low_01': lambda: wall('low'),
    'SM_Guild_Pillar_01': pillar,
    'SM_Guild_Fireplace_01': fireplace,
    'SM_Guild_Banner_01': banner,
    'SM_Guild_Board_01': mission_board,
    'SM_Guild_Counter_01': counter,
    'SM_Guild_Alchemy_01': alchemy,
    'SM_Guild_Forge_01': forge,
    'SM_Guild_Table_01': long_table,
    'SM_Guild_Candelabra_01': candelabra,
    'SM_Guild_Rack_01': weapon_rack,
    'SM_Guild_Dummy_01': dummy,
    'SM_Guild_Barrels_01': barrels,
    'SM_Guild_Crates_01': crates,
    'SM_Guild_Trophy_01': trophy,
}
