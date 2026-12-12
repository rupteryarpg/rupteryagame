"""Kit das Catacumbas (masmorra de horror, vista de cima): pisos de laje gasta com sangue e ossos, paredes de pedra
bruta que somem na rocha escura (sem cornija nem tijolo certinho: não é muralha de castelo), nichos de sepultamento,
ossuário, olhos no escuro, esqueletos acorrentados, tochas e velas, sarcófagos, altar, sigilo do necromante e os
aparelhos de tortura (estaca, mesa de estiramento, dama de ferro, ganchos, fosso de espinhos, trono de ossos).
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
    # pedra fria e escura: o que salta aos olhos é osso, sangue e fogo
    'stone': '#8d878f', 'stone_d': '#706a73', 'stone_l': '#a8a1a7', 'stone_w': '#2b2830', 'sand': '#968b7d', 'sand_d': '#7a7065',
    'floor': '#8a848a', 'floor_d': '#6f6970', 'floor_l': '#a09a9e', 'grout': '#1a171c', 'moss': '#56603a', 'moss_d': '#434c33',
    'cap': '#48444f', 'cap_d': '#2c2933', 'cap_l': '#5a5562', 'earth': '#33291f', 'dark': '#0c0b0d', 'pit': '#050405',
    'bone': '#e6dcc2', 'bone_d': '#c7b996', 'shroud': '#b9ae97', 'shroud_d': '#958a74', 'wood': '#6d4f35', 'wood_d': '#4c3624',
    'wood_l': '#86644a', 'iron': '#33363c', 'iron_l': '#53575f', 'rust': '#87532f', 'cloth': '#4b3f57', 'cloth_d': '#352c40',
    'cloth_r': '#6a2326', 'gold': '#b9963f', 'wax': '#eae0cc', 'wick': '#2a2420', 'web': '#d6d6d6', 'book_r': '#7a2b2b',
    'book_g': '#2f5a43', 'book_b': '#2e3f66', 'paper': '#e2d6b4', 'blood': '#4a1012',
    'glow_candle': '#ffb24a', 'glow_fire': '#ff8a2a', 'glow_necro': '#7dffcf',
    'rock': '#908994', 'rock_d': '#706a77', 'rock_l': '#aaa3ad', 'blood_l': '#9a161b', 'flesh': '#8a3d42', 'flesh_d': '#5e282e',
    'rope': '#8b7753', 'glow_blood': '#ff3b2a',
}
FLAT = {'dark', 'pit', 'grout', 'web', 'glow_candle', 'glow_fire', 'glow_necro', 'glow_blood'}
# glow_blood usa o material M_Ritual, que o jogo já tem (vermelho que brilha): olhos no escuro e brasa debaixo do ralo
GLOW = {'glow_candle': ('M_Chama', (1.0, 0.70, 0.29)), 'glow_fire': ('M_Fogo', (1.0, 0.55, 0.16)),
        'glow_necro': ('M_Necro', (0.49, 1.0, 0.81)), 'glow_blood': ('M_Ritual', (1.0, 0.23, 0.16))}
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


def laje(B, part, x0, x1, y0, y1, z0, z1, col, g, bev=0.04, jit=0.035):
    """Laje gasta: cada canto sai um pouco do lugar (só para dentro, sem invadir a vizinha) e o topo fica torto."""
    b = min(bev, (x1 - x0) * 0.3, (y1 - y0) * 0.3)
    pts = []
    for (x, y, sx, sy) in ((x0, y0, 1, 1), (x1, y0, -1, 1), (x1, y1, -1, -1), (x0, y1, 1, -1)):
        dx, dy = g.uniform(0, jit) * sx, g.uniform(0, jit) * sy
        pts.append([x + dx, y + dy, z0])
        pts.append([x + dx + b * sx, y + dy + b * sy, z1 + g.uniform(-0.01, 0.01)])
    B.hull(part, pts, col, ST)


CHAO = 0.066   # altura das manchas no chão: logo acima da laje mais alta dos pisos


def mancha(B, part, c, pts2d, col, z=CHAO, camada=0):
    """Mancha rente ao chão (sangue, poça): leque de triângulos virado para cima. pts2d em volta de c, anti-horário.
    Manchas que se cruzam precisam de camadas diferentes (3 mm cada), senão as faces brigam na mesma altura."""
    z = z + 0.003 * camada
    ctr = B.v(np.array([c[0], c[1], z]), ST(0))
    ids = [B.v(np.array([c[0] + x, c[1] + y, z]), ST(0)) for x, y in pts2d]
    for i in range(len(ids)):
        B.f([ctr, ids[i], ids[(i + 1) % len(ids)]], col, part)


def rastro(r_long, r_curto, ang, n=10, seed=0, k=0.22):
    """Contorno de uma mancha comprida (rastro de sangue arrastado), girada de ang."""
    g = np.random.default_rng(seed)
    out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x, y = r_long * math.cos(t) * (1 + g.uniform(-k, k)), r_curto * math.sin(t) * (1 + g.uniform(-k, k))
        out.append((x * math.cos(ang) - y * math.sin(ang), x * math.sin(ang) + y * math.cos(ang)))
    return out


def leque_frente(B, part, y, c, pts, col):
    """Mancha na parede (plano y, olhando para -Y): c e pts em (x, z), anti-horário visto de frente."""
    ctr = B.v(np.array([c[0], y, c[1]]), ST(0))
    ids = [B.v(np.array([c[0] + x, y, c[1] + z]), ST(0)) for x, z in pts]
    for i in range(len(ids)):
        B.f([ctr, ids[i], ids[(i + 1) % len(ids)]], col, part)


SANGUE_Y = -0.1   # as manchas de sangue da parede ficam na frente da pedra mais saltada


def escorrido(B, part, x, z, L, col='blood', w=0.045, y=SANGUE_Y - 0.003):
    """Fio de sangue escorrendo da altura z para baixo (comprimento L); fica 3 mm na frente das manchas largas."""
    leque_frente(B, part, y, (x, z - L * 0.4), [(-w, L * 0.4), (-w * 0.7, -L * 0.2), (0.0, -L * 0.6), (w * 0.6, -L * 0.15), (w, L * 0.4)], col)


OCTA = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float)


def osso(B, part, a, b, r=0.018, col='bone'):
    """Osso comprido leve (28 triângulos; o bone_long do cemitério tem uns 50): tubo de 4 lados e duas pontas."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    tube(B, part, [a, b], [r, r * 0.85], col, n=4)
    for p in (a, b):
        B.hull(part, p + OCTA * (r * 1.6), col, ST)


def osso_braco(B, part, a, b, c, r=0.02):
    osso(B, part, a, b, r)
    osso(B, part, b, c, r * 0.85)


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
    """Lajes gastas e tortas, com fresta escura. Comuns: 1 rachada, 2 quebrada (terra à mostra), 5 com uma laje que
    falta, 6 com musgo. Raras: 3 ossos esquecidos, 4 ralo de ferro. O decorador espalha poucas destas: 7 rastro de
    sangue de quem foi arrastado, 8 laje afundada com sangue empoçado, 9 ralo com uma brasa vermelha no fundo."""
    B = Builder()
    g = np.random.default_rng(800 + variant)
    floor_base(B)
    cells = PADROES[{1: 0, 2: 1, 3: 2, 4: 0, 5: 4, 6: 3, 7: 4, 8: 3, 9: 0}[variant]]
    for k, (x0, x1, y0, y1) in enumerate(cells):
        gap = 0.022
        col = FLOOR_COLS[int(g.integers(len(FLOOR_COLS)))]
        if g.random() < 0.06:
            col = 'moss_d'
        top = g.uniform(0.018, 0.05)
        if variant == 2 and k == 1:   # laje partida em três cacos, terra à mostra e entulho
            mx, my = (x0 + x1) / 2, (y0 + y1) / 2
            B.hull('earth', [[x, y, z] for x in (x0 + gap, x1 - gap) for y in (y0 + gap, y1 - gap) for z in (-0.03, -0.001)], 'earth', ST)
            pcs = [((x0 + gap, mx - 0.03), (y0 + gap, my)), ((mx + 0.03, x1 - gap), (y0 + gap, my + 0.08)), ((x0 + gap, x1 - gap), (my + 0.14, y1 - gap))]
            for (a0, a1), (b0, b1) in pcs:
                laje(B, 'slabs', a0, a1, b0, b1, -0.03, g.uniform(0.0, 0.03), col if g.random() < 0.6 else 'floor_d', g, bev=0.025)
            for j in range(3):
                pebble(B, 'rubble', (g.uniform(x0, x1), g.uniform(y0, y1), 0.0), g.uniform(0.05, 0.09), 'stone_d', seed=int(g.integers(1e6)))
            continue
        if variant == 5 and k == 3:   # falta uma laje: terra e um caco
            B.hull('earth', [[x, y, z] for x in (x0 + gap, x1 - gap) for y in (y0 + gap, y1 - gap) for z in (-0.03, -0.001)], 'earth', ST)
            laje(B, 'slabs', x0 + 0.06, x0 + 0.5, y0 + 0.08, y0 + 0.42, -0.03, 0.012, 'floor_d', g, bev=0.03)
            pebble(B, 'rubble', (x1 - 0.3, y1 - 0.25, 0.0), 0.08, 'stone_d', seed=51)
            continue
        if variant == 8 and k == 0:   # laje afundada: o sangue empoçou nela
            laje(B, 'slabs', x0 + gap, x1 - gap, y0 + gap, y1 - gap, -0.05, -0.014, 'floor_d', g)
            c = ((x0 + x1) / 2, (y0 + y1) / 2)
            r = min(x1 - x0, y1 - y0) * 0.5
            mancha(B, 'blood', c, [(x * 1.0, y * (y1 - y0) / (x1 - x0)) for x, y in blob((x1 - x0) * 0.4, 9, 4, 0.16)], 'blood', z=0.0)
            mancha(B, 'blood', (c[0] + 0.1, c[1]), blob(r * 0.42, 7, 5, 0.2), 'blood_l', z=0.003)
            continue
        laje(B, 'slabs', x0 + gap, x1 - gap, y0 + gap, y1 - gap, -0.03, top, col, g)
        if variant in (1, 2) and k == 2:
            hit = B.cast(['slabs'], np.array([(x0 + x1) / 2, (y0 + y1) / 2, 1.0]), -Z)
            crack(B, 'detail', ['slabs'], hit, [(-0.35, 0.3), (-0.1, 0.05), (0.05, 0.12), (0.3, -0.25)], 0.02, 'grout')
    if variant == 1:
        for j in range(2):
            pebble(B, 'rubble', (g.uniform(-0.7, 0.7), g.uniform(-0.7, 0.7), 0.03), g.uniform(0.04, 0.07), 'stone_d', seed=40 + j)
    if variant == 6:
        hit = B.cast(['slabs'], np.array([0.45, 0.5, 1.0]), -Z)
        B.decal('detail', ['slabs'], hit, blob(0.2, 7, 44), 'moss_d', offset=0.003)
        pebble(B, 'rubble', (-0.55, -0.6, 0.03), 0.06, 'stone_d', seed=45)
    if variant == 3:   # ossos esquecidos
        mini_skull(B, 'bones', (0.42, -0.35, 0.12), 1.1, R=rz(0.6) @ ry(0.5))
        bone_long(B, 'bones', (-0.5, 0.25, 0.08), (-0.1, 0.45, 0.09), 0.018)
        bone_long(B, 'bones', (-0.2, -0.4, 0.08), (0.05, -0.62, 0.085), 0.015)
    if variant in (4, 9):   # ralo de ferro; no 9, lá no fundo, uma brasa vermelha
        box(B, 'grate', (0, 0, 0.0), (0.76, 0.76, 0.07), 'pit')
        if variant == 9:
            box(B, 'glow', (0, 0, 0.02), (0.52, 0.52, 0.036), 'glow_blood')
        for k in range(5):
            x = -0.28 + 0.14 * k
            box(B, 'grate', (x, 0, 0.05), (0.07, 0.72, 0.03), 'iron')
        box(B, 'grate', (0, 0, 0.052), (0.72, 0.06, 0.03), 'iron_l')
        for sx in (-1, 1):
            box(B, 'grate', (sx * 0.39, 0, 0.035), (0.07, 0.86, 0.06), 'stone_d')
            box(B, 'grate', (0, sx * 0.39, 0.035), (0.86, 0.07, 0.06), 'stone_d')
    if variant == 7:   # alguém foi arrastado por aqui
        mancha(B, 'blood', (-0.1, 0.05), rastro(0.78, 0.13, 0.62, 12, 31), 'blood')
        mancha(B, 'blood', (0.52, 0.56), blob(0.2, 7, 32, 0.3), 'blood', camada=1)
        for k, (x, y) in enumerate(((-0.72, -0.2), (-0.5, -0.62), (0.75, 0.1))):
            mancha(B, 'blood', (x, y), blob(0.06, 5, 33 + k, 0.2), 'blood')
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
ROWS = [(0.2, 0.7), (0.7, 1.16), (1.16, 1.6), (1.6, 1.99)]
TOPO_Z = 2.0   # onde começam as pedras do topo


def wall_back(B, part='back', x0=-1.0, x1=1.0, z0=0.0, z1=H - 0.012):
    B.hull(part, [[x, y, z] for x in (x0, x1) for y in (0.0, DEPTH) for z in (z0, z1)], 'stone_w', ST)


def plinth_cornice(B, g):
    """Pé de pedras soltas e topo de rocha escura e torta. Não há rodapé nem cornija: vista de cima, a parede some na
    rocha (antes a cornija clara desenhava uma muralha de castelo)."""
    x = -1.0
    while x < 0.99:
        L = min(g.uniform(0.38, 0.72), 1.0 - x)
        if 1.0 - (x + L) < 0.22:
            L = 1.0 - x
        block_front(B, 'plinth', x + 0.012, x + L - 0.012, 0.0, g.uniform(0.13, 0.3), g.uniform(0.06, 0.14),
                    ['rock', 'rock_d', 'stone_d'][int(g.integers(3))], bev=0.04)
        x += L
    x = -1.0
    while x < 0.99:
        L = min(g.uniform(0.3, 0.62), 1.0 - x)
        if 1.0 - (x + L) < 0.2:
            L = 1.0 - x
        y0, zt = -g.uniform(0.02, 0.09), H + g.uniform(-0.04, 0.11)
        B.hull('cornice', [[xx, y, z] for xx in (x + 0.008, x + L - 0.008) for y in (y0, DEPTH) for z in (TOPO_Z, zt)]
               + [[x + L / 2, (y0 + DEPTH) / 2, zt + g.uniform(0.0, 0.05)]], by_normal('cap_l', 'rock_d'), ST)
        x += L


def brick_rows(B, g, skip=None, rows=ROWS, cols=('rock', 'rock', 'rock_d', 'rock_l', 'stone_d'), falta=0.07):
    """Fileiras de pedra bruta, desencontradas e de tamanhos desiguais; uma ou outra caiu (falta) e deixa o vão escuro.
    skip(x0, x1, z0, z1) -> True deixa o vão (nicho, arco)."""
    for ri, (z0, z1) in enumerate(rows):
        x = -1.0 - (g.uniform(0.15, 0.4) if ri % 2 else 0.0)
        while x < 0.995:
            L = g.uniform(0.38, 0.86)
            a, b = max(-1.0, x), min(1.0, x + L)
            caiu = g.random() < falta
            if b - a > 0.12 and not caiu and not (skip and skip(a, b, z0, z1)):
                col = cols[int(g.integers(len(cols)))]
                if ri == 0 and g.random() < 0.12:
                    col = 'moss_d'
                block_front(B, 'bricks', a + 0.014, b - 0.014, z0 + 0.014 + g.uniform(0, 0.022), z1 - 0.014 - g.uniform(0, 0.022),
                            g.uniform(0.03, 0.095), col, bev=0.034)
            x += L


def wall(variant=1):
    B = Builder()
    g = np.random.default_rng(900 + variant)
    wall_back(B)
    plinth_cornice(B, g)
    if variant == 1:   # pedra bruta, uma caveira presa na argamassa e uma fenda
        brick_rows(B, g)
        mini_skull(B, 'skull', (0.47, -0.08, 1.37), 1.25, R=rz(-0.2) @ rx(-0.1))
        hit = cast_front(B, ['bricks'], -0.45, 1.0)
        crack(B, 'detail', ['bricks', 'back'], hit, [(0.05, 0.4), (-0.08, 0.15), (0.03, -0.1), (-0.05, -0.38)], 0.024, 'stone_w')
    else:   # arrombada: um braço de osso sai do buraco, o sangue escorreu e sobrou entulho
        brick_rows(B, g, skip=lambda a, b, z0, z1: 0.9 < z0 < 1.3 and a < 0.25 and b > -0.25)
        box(B, 'hole', (0.0, 0.18, 1.38), (0.5, 0.36, 0.46), 'pit')
        osso(B, 'arm', (0.02, 0.1, 1.36), (0.1, -0.2, 1.3), 0.022)
        osso(B, 'arm', (0.1, -0.2, 1.3), (0.06, -0.34, 1.02), 0.018)
        for dx in (-0.035, 0.0, 0.035):
            tube(B, 'arm', [[0.06 + dx, -0.34, 1.02], [0.06 + dx * 1.7, -0.36, 0.9]], [0.008, 0.005], 'bone', n=4)
        escorrido(B, 'blood', -0.06, 1.12, 0.62, w=0.06)
        escorrido(B, 'blood', 0.1, 1.1, 0.4)
        for k in range(4):
            pebble(B, 'rubble', (g.uniform(-0.6, 0.6), -g.uniform(0.1, 0.4), CHAO - 0.03), g.uniform(0.06, 0.1), 'stone_d', seed=k + 11)
        mini_skull(B, 'skull', (-0.5, -0.3, CHAO + 0.07), 1.2, R=rz(0.5))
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
    """Esqueleto pendurado pelos pulsos nas correntes, com o sangue seco escorrido na parede e empoçado no chão."""
    B = Builder()
    g = np.random.default_rng(970)
    wall_back(B)
    plinth_cornice(B, g)
    brick_rows(B, g, falta=0.0)
    leque_frente(B, 'blood', SANGUE_Y, (0.0, 1.05), [(-0.24, 0.42), (-0.3, -0.05), (-0.12, -0.5), (0.0, -0.74), (0.13, -0.5), (0.28, 0.0), (0.2, 0.46)], 'blood')
    for sx in (-1, 1):
        x = sx * 0.5
        box(B, 'iron', (x, -0.05, 1.86), (0.1, 0.1, 0.1), 'iron')
        tube(B, 'iron', [[x, -0.11, 1.84], [x - sx * 0.02, -0.14, 1.74]], [0.014, 0.014], 'iron_l', n=4)
        tube(B, 'iron', [[x - sx * 0.02 - 0.045, -0.15, 1.7], [x - sx * 0.02 + 0.045, -0.15, 1.7]], [0.024, 0.024], 'rust', n=5)
        osso(B, 'skel', (sx * 0.16, -0.17, 1.36), (sx * 0.36, -0.15, 1.5), 0.02)
        osso(B, 'skel', (sx * 0.36, -0.15, 1.5), (x - sx * 0.02, -0.15, 1.7), 0.017)
        osso(B, 'skel', (sx * 0.09, -0.18, 0.92), (sx * 0.12, -0.22, 0.56), 0.022)
        osso(B, 'skel', (sx * 0.12, -0.22, 0.56), (sx * 0.1, -0.17, 0.22), 0.018)
    ribcage(B, 'skel', (0.0, -0.19, 1.0), 1.15, R=rx(0.12))
    mini_skull(B, 'skel', (0.02, -0.25, 1.5), 1.4, R=rx(0.5) @ rz(0.25))
    box(B, 'skel', (0.0, -0.18, 0.94), (0.26, 0.14, 0.08), 'bone_d')
    mancha(B, 'pool', (0.05, -0.5), blob(0.3, 8, 3, 0.3), 'blood')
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
    for (ex, ez) in ((0.12, 1.24), (-0.2, 0.74)):   # alguém olha do escuro
        for sx in (-1, 1):
            box(B, 'eyes', (ex + sx * 0.06, DEPTH - 0.125, ez), (0.055, 0.02, 0.03), 'glow_blood')
    for hx in (-0.3, 0.24):   # mãos de osso agarradas na grade
        for k in range(3):
            xx = hx + 0.032 * k
            tube(B, 'hands', [[xx, 0.06, 1.0], [xx, -0.05, 1.04], [xx, -0.065, 0.96]], [0.009, 0.008, 0.006], 'bone', n=4)
    return B, {}


def quoin():
    """Pilar de quina (fica dentro da célula de rocha, na quina saliente): pedras brutas empilhadas tortas, topo escuro e
    uma caveira olhando para a sala."""
    B = Builder()
    g = np.random.default_rng(1002)
    # dentro da rocha: x de 0 a 0.5 e y de 0 a 0.5 (a quina fica na origem, o chão para -x e -y)
    s = 0.56
    c = (0.5 - s / 2, 0.5 - s / 2)
    z = 0.0
    for k, hgt in enumerate((0.5, 0.62, 0.48, 0.5)):
        w = s + g.uniform(0.02, 0.1)
        cbox(B, 'pillar', (c[0] - 0.03 + g.uniform(-0.015, 0.015), c[1] - 0.03 + g.uniform(-0.015, 0.015), z + hgt / 2), (w, w, hgt - 0.015),
             ['rock', 'rock_l', 'rock_d', 'rock'][k], R=rz(g.uniform(-0.1, 0.1)), ch=0.035, jit=0.02, seed=k)
        z += hgt
    cbox(B, 'pillar', (c[0] - 0.03, c[1] - 0.03, H + 0.02), (s + 0.1, s + 0.1, 0.2), by_normal('cap_l', 'rock_d'), taper=0.6, jit=0.03, seed=9)
    mini_skull(B, 'skull', (c[0] - s / 2 - 0.06, c[1] - s / 2 - 0.06, 1.32), 1.3, R=rz(-math.pi / 4))
    return B, {}


def top(variant=1):
    """Tampa de rocha (2 x 2 m) em cima da célula de parede: quase preta e cheia de calombos, para a borda do mapa parecer
    rocha cavada e não o adarve de uma muralha. A borda fica na altura H, para as vizinhas se encontrarem."""
    B = Builder()
    g = np.random.default_rng(1000 + variant)
    B.hull('top', [[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (H - 0.14, H - 0.006)], by_normal('cap', 'cap_d'), ST)
    for k in range(3 if variant == 1 else 4):
        cx, cy = g.uniform(-0.55, 0.55), g.uniform(-0.55, 0.55)
        r, h = g.uniform(0.26, 0.42), g.uniform(0.1, 0.26 if variant == 1 else 0.42)
        cbox(B, 'rock', (cx, cy, H + h / 2 - 0.03), (r * 2, r * 1.5, h), by_normal('cap_l', 'cap_d'), R=rz(g.uniform(0, 3)),
             taper=0.5 if variant == 1 else 0.25, jit=0.05, seed=k)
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
    """Coluna rachada: tambores de pedra fora de prumo, uma corrente enrolada e caveiras no pé."""
    B = Builder()
    g = np.random.default_rng(1003)
    ngon(B, 'col', (0, 0, 0.0), 0.5, 0.24, 8, by_normal('rock_d', 'rock_d'), rot=math.pi / 8)
    for k in range(4):
        z0 = 0.24 + k * 0.45
        ngon(B, 'col', (g.uniform(-0.025, 0.025), g.uniform(-0.025, 0.025), z0 + 0.01), 0.4 - 0.012 * (k % 2), 0.43, 8,
             ['rock', 'rock_d', 'rock_l', 'rock'][k], rot=math.pi / 8 * (k % 2) + g.uniform(-0.12, 0.12))
    ngon(B, 'col', (0.02, -0.01, 2.04), 0.5, 0.2, 8, by_normal('cap_l', 'rock_d'), rot=math.pi / 8 + 0.1, top_inset=0.08)
    n = 15   # corrente em espiral
    pts = [[0.44 * math.cos(1.0 + 4.4 * t), 0.44 * math.sin(1.0 + 4.4 * t), 0.5 + 1.25 * t] for t in np.linspace(0, 1, n)]
    tube(B, 'chain', pts, [0.022] * n, 'iron_l', n=4)
    tube(B, 'chain', [pts[0], [pts[0][0] * 1.15, pts[0][1] * 1.15, 0.3]], [0.022, 0.03], 'rust', n=4)
    for k, a in enumerate((-2.0, -1.2, 2.6)):
        mini_skull(B, 'skulls', (0.62 * math.cos(a), 0.62 * math.sin(a), CHAO + 0.08), 1.25, R=rz(a + math.pi / 2), col='bone' if k else 'bone_d')
    hit = cast_front(B, ['col'], 0.05, 1.3)
    B.decal('detail', ['col'], hit, [(-0.08, 0.22), (0.08, 0.24), (0.05, -0.1), (0.0, -0.4), (-0.05, -0.12)], 'blood', offset=0.003)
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
    """Mortalha rasgada pregada na parede (encosta: o fundo em y = 0), com o sigilo pintado a sangue; pende de um fêmur."""
    B = Builder()
    bone_long(B, 'pole', (-0.46, -0.08, 1.9), (0.46, -0.08, 1.9), 0.028)
    pts = [(-0.36, 1.88), (0.36, 1.88), (0.36, 0.95), (0.2, 0.8), (0.12, 0.95), (0.0, 0.7), (-0.14, 0.92), (-0.24, 0.82), (-0.36, 0.96)]
    for k in range(len(pts) - 2):
        tri = [pts[0], pts[k + 1], pts[k + 2]]
        for y in (-0.06, -0.07):
            ids = [B.v(np.array([x, y, z]), ST(0)) for x, z in tri]
            B.f(ids if y < -0.065 else ids[::-1], 'shroud_d' if k % 2 else 'shroud', 'cloth')
    # sigilo: triângulo de ponta para baixo com um olho, em sangue
    for a, b in (((-0.2, 1.62), (0.2, 1.62)), ((0.2, 1.62), (0.0, 1.2)), ((0.0, 1.2), (-0.2, 1.62))):
        d = np.array([b[0] - a[0], b[1] - a[1]]); L = float(np.linalg.norm(d)); nrm = np.array([-d[1], d[0]]) / L * 0.022
        quad = [(a[0] - nrm[0], a[1] - nrm[1]), (b[0] - nrm[0], b[1] - nrm[1]), (b[0] + nrm[0], b[1] + nrm[1]), (a[0] + nrm[0], a[1] + nrm[1])]
        ids = [B.v(np.array([x, -0.074, z]), ST(0)) for x, z in quad]
        B.f(ids, 'blood_l', 'emblem'); B.f(ids[::-1], 'blood_l', 'emblem')
    leque_frente(B, 'emblem', -0.075, (0.0, 1.49), [(0.06 * math.cos(t), 0.035 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 6, endpoint=False)], 'blood_l')
    escorrido(B, 'emblem', 0.0, 1.2, 0.3, 'blood', w=0.03, y=-0.078)
    mini_skull(B, 'emblem', (0.0, -0.1, 1.95), 0.9, col='bone')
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


# ------------------------------------------------------------------ horror: paredes e objetos novos
# esqueleto deitado de costas com a cabeça para -x: o eixo da espinha (z da peça) vira -x e a frente (-y) vira +z
DEITADO = np.array([[0.0, 0.0, -1.0], [1.0, 0.0, 0.0], [0.0, -1.0, 0.0]])


def wall_eyes():
    """Fenda na rocha com olhos vermelhos espiando do escuro, e três riscos de garra na pedra."""
    B = Builder()
    g = np.random.default_rng(1210)
    wall_back(B)
    plinth_cornice(B, g)
    brick_rows(B, g, skip=lambda a, b, z0, z1: a < 0.36 and b > -0.34, falta=0.0)
    borda = [(-0.14, -0.78), (0.18, -0.76), (0.3, -0.3), (0.14, 0.1), (0.28, 0.5), (0.04, 0.86), (-0.16, 0.5), (-0.3, 0.05), (-0.12, -0.35), (-0.28, -0.6)]
    leque_frente(B, 'fenda', -0.012, (0.0, 1.1), borda, 'pit')
    # pedras quebradas em volta da fenda
    for k, (x0, x1, z0, z1) in enumerate(((-0.4, -0.2, 0.3, 0.62), (0.22, 0.42, 0.34, 0.8), (-0.42, -0.26, 1.2, 1.56), (0.24, 0.4, 1.24, 1.5),
                                           (-0.36, -0.12, 1.66, 1.98), (0.1, 0.38, 1.7, 1.98))):
        block_front(B, 'bricks', x0, x1, z0, z1, 0.05 + 0.01 * k, ['rock_d', 'rock', 'rock_l'][k % 3], bev=0.05)
    for (ex, ez, w) in ((-0.03, 1.5, 0.075), (0.1, 1.04, 0.06), (-0.08, 0.64, 0.065)):
        for sx in (-1, 1):
            box(B, 'eyes', (ex + sx * w, -0.02, ez + sx * 0.008), (0.06, 0.02, 0.032), 'glow_blood', R=ry(sx * 0.25))
    for k in range(3):
        hit = cast_front(B, ['bricks'], 0.62 + 0.09 * k, 1.2)
        crack(B, 'detail', ['bricks'], hit, [(-0.07, 0.3), (0.05, -0.3)], 0.026, 'stone_w')
    return B, {}


def wall_blood():
    """Parede lavada de sangue: o jorro seco, os fios que escorreram, duas marcas de mão e a poça no chão."""
    B = Builder()
    g = np.random.default_rng(1211)
    wall_back(B)
    plinth_cornice(B, g)
    brick_rows(B, g, falta=0.0)
    leque_frente(B, 'blood', SANGUE_Y, (-0.12, 1.36), [(x * 1.25, z * 0.8) for x, z in blob(0.38, 10, 7, 0.34)], 'blood')
    for (x, z, L, w) in ((-0.42, 1.2, 0.72, 0.05), (-0.16, 1.14, 0.84, 0.06), (0.04, 1.2, 0.56, 0.045), (0.24, 1.3, 0.4, 0.04)):
        escorrido(B, 'blood', x, z, L, w=w)
    for (x, z, a) in ((0.6, 1.3, 0.3), (0.7, 0.86, -0.25)):   # mãos: palma e quatro dedos arrastados para baixo
        ca, sa = math.cos(a), math.sin(a)
        rot = lambda p: (p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca)
        leque_frente(B, 'hand', SANGUE_Y - 0.006, (x, z), [rot(q) for q in ((-0.055, -0.05), (0.055, -0.05), (0.06, 0.04), (0.0, 0.06), (-0.06, 0.04))], 'blood_l')
        for k in range(4):
            fx = -0.048 + 0.032 * k
            leque_frente(B, 'hand', SANGUE_Y - 0.009, (x + rot((fx, 0.1))[0], z + rot((fx, 0.1))[1]),
                         [rot(q) for q in ((-0.011, -0.05), (0.011, -0.05), (0.011, 0.045), (-0.011, 0.045))], 'blood_l')
        escorrido(B, 'hand', x - 0.01, z - 0.04, 0.3, 'blood_l', w=0.04)
    mancha(B, 'pool', (-0.15, -0.42), blob(0.36, 9, 5, 0.3), 'blood')
    mancha(B, 'pool', (-0.1, -0.4), blob(0.17, 7, 6, 0.25), 'blood_l', z=CHAO + 0.003)
    return B, {}


def impaled():
    """Empalado: estaca de madeira com um esqueleto atravessado no peito, sangue seco escorrido e pedras no pé."""
    B = Builder()
    base, tip = np.array([0.0, 0.0, 0.0]), np.array([0.14, 0.06, 2.8])
    eixo = lambda t: base + (tip - base) * t
    tube(B, 'stake', [base, eixo(0.84), tip], [0.078, 0.056, 0.004], 'wood', n=6)
    for k in range(4):
        a = k * 1.6 + 0.3
        cbox(B, 'rocks', (0.22 * math.cos(a), 0.22 * math.sin(a), CHAO + 0.04), (0.26, 0.2, 0.17), ['rock', 'rock_d', 'rock_l', 'rock'][k], R=rz(a), jit=0.03, seed=k)
    m = eixo(0.57)
    tube(B, 'blood', [m + [0, 0, -0.25], eixo(0.2)], [0.074, 0.084], 'blood', n=6)
    ribcage(B, 'skel', m + [0.0, -0.02, -0.2], 1.3, R=rx(0.35))
    mini_skull(B, 'skel', m + [0.02, -0.2, 0.2], 1.55, R=rx(0.9) @ rz(0.3))
    box(B, 'skel', m + [0.0, 0.02, -0.28], (0.28, 0.15, 0.09), 'bone_d')
    for sx in (-1, 1):
        osso_braco(B, 'skel', m + [sx * 0.17, -0.02, 0.1], m + [sx * 0.31, -0.12, -0.22], m + [sx * 0.27, -0.2, -0.56], 0.021)
        osso_braco(B, 'skel', m + [sx * 0.1, 0.02, -0.3], m + [sx * 0.17, -0.1, -0.74], m + [sx * 0.12, 0.03, -1.12], 0.023)
    mancha(B, 'pool', (0.05, -0.12), blob(0.52, 10, 6, 0.3), 'blood')
    mancha(B, 'pool', (0.02, -0.1), blob(0.22, 7, 8, 0.25), 'blood_l', z=CHAO + 0.003)
    return B, {}


def rack():
    """Mesa de estiramento: estrado de madeira, rolos com manivela nas pontas, cordas e um esqueleto esticado."""
    B = Builder()
    L, W, Ht = 2.2, 0.9, 0.62
    for sx in (-1, 1):
        for sy in (-1, 1):
            cbox(B, 'legs', (sx * (L / 2 - 0.16), sy * (W / 2 - 0.1), Ht / 2), (0.12, 0.12, Ht), 'wood_d', ch=0.012)
        cbox(B, 'legs', (sx * (L / 2 - 0.16), 0, 0.2), (0.08, W - 0.2, 0.08), 'wood_d')
    for k in range(5):
        y = -W / 2 + 0.09 + k * (W - 0.18) / 4
        cbox(B, 'bed', (0, y, Ht + 0.03), (L - 0.36, 0.165, 0.06), ['wood', 'wood_l', 'wood', 'wood_d', 'wood'][k], ch=0.01, jit=0.008, seed=k)
    for sx in (-1, 1):
        x = sx * (L / 2 - 0.1)
        tube(B, 'roller', [[x, -W / 2 - 0.1, Ht + 0.12], [x, W / 2 + 0.1, Ht + 0.12]], [0.075, 0.075], 'wood_d', n=6)
        for a in range(4):
            ang = a * math.pi / 2 + 0.4 * sx
            tube(B, 'spokes', [[x, -W / 2 - 0.12, Ht + 0.12], [x + 0.22 * math.cos(ang), -W / 2 - 0.12, Ht + 0.12 + 0.22 * math.sin(ang)]], [0.018, 0.014], 'wood_l', n=4)
    z = Ht + 0.085
    mancha(B, 'blood', (-0.1, 0.0), [(x * 1.5, y * 0.8) for x, y in blob(0.34, 9, 14, 0.3)], 'blood', z=Ht + 0.064)
    ribcage(B, 'skel', (-0.02, 0.0, z + 0.06), 1.15, R=DEITADO)
    mini_skull(B, 'skel', (-0.52, 0.0, z + 0.08), 1.45, R=DEITADO)
    box(B, 'skel', (0.07, 0.0, z + 0.03), (0.1, 0.26, 0.08), 'bone_d')
    for sy in (-1, 1):
        osso_braco(B, 'skel', (-0.34, sy * 0.15, z + 0.04), (-0.62, sy * 0.22, z + 0.04), (-0.86, sy * 0.13, z + 0.06), 0.02)
        osso_braco(B, 'skel', (0.1, sy * 0.09, z + 0.03), (0.5, sy * 0.12, z + 0.04), (0.84, sy * 0.1, z + 0.06), 0.022)
        tube(B, 'ropes', [[-0.86, sy * 0.13, z + 0.06], [-(L / 2 - 0.1), sy * 0.13, Ht + 0.2]], [0.013, 0.013], 'rope', n=4)
        tube(B, 'ropes', [[0.84, sy * 0.1, z + 0.06], [L / 2 - 0.1, sy * 0.1, Ht + 0.2]], [0.013, 0.013], 'rope', n=4)
    mancha(B, 'pool', (0.15, -0.72), blob(0.3, 8, 15, 0.3), 'blood')
    return B, {}


def iron_maiden():
    """Dama de ferro: sarcófago de ferro em pé, uma porta aberta com os espinhos à mostra e o sangue escorrendo."""
    B = Builder()
    cbox(B, 'base', (0, 0.2, 0.06), (1.1, 0.74, 0.12), by_normal('rock', 'rock_d'), ch=0.03)
    Z0 = 0.12
    corpo = [(-0.3, Z0), (0.3, Z0), (0.43, Z0 + 1.25), (0.3, Z0 + 1.75), (0.0, Z0 + 1.96), (-0.3, Z0 + 1.75), (-0.43, Z0 + 1.25)]
    prism(B, 'body', corpo, 0.0, 0.42, by_normal('stone_d', 'iron_l'), ch=0.02)
    dentro = [(-0.22, Z0 + 0.1), (0.22, Z0 + 0.1), (0.33, Z0 + 1.22), (0.22, Z0 + 1.62), (0.0, Z0 + 1.8), (-0.22, Z0 + 1.62), (-0.33, Z0 + 1.22)]
    prism(B, 'inside', dentro, -0.006, 0.02, 'pit')
    for (x, zz) in ((0.1, 0.5), (0.2, 0.9), (0.08, 1.2), (0.22, 1.45), (0.12, 1.65), (0.05, 0.75)):   # espinhos do fundo (lado que se vê)
        tube(B, 'spikes', [[x, 0.0, Z0 + zz], [x, -0.15, Z0 + zz - 0.02]], [0.02, 0.002], 'iron_l', n=4)
    # porta esquerda fechada, com a máscara e as cintas enferrujadas
    esq = [(-0.3, Z0), (0.0, Z0), (0.0, Z0 + 1.96), (-0.3, Z0 + 1.75), (-0.43, Z0 + 1.25)]
    prism(B, 'door', esq, -0.06, 0.0, by_normal('stone_d', 'iron_l'), ch=0.012)
    for zz in (0.35, 1.0):
        box(B, 'bands', (-0.2, -0.065, Z0 + zz), (0.44, 0.03, 0.07), 'rust')
    cbox(B, 'mask', (-0.16, -0.08, Z0 + 1.5), (0.26, 0.07, 0.32), 'stone_l', ch=0.03, taper=0.8)
    for dx in (-0.065, 0.065):
        box(B, 'eyes', (-0.16 + dx, -0.118, Z0 + 1.54), (0.07, 0.014, 0.034), 'glow_blood')
    # porta direita aberta para fora (gira na dobradiça em x = 0.43), com os espinhos por dentro
    Rp = rz(math.radians(112))
    dir_ = [(-0.43, Z0), (-0.13, Z0), (0.0, Z0 + 1.25), (-0.13, Z0 + 1.75), (-0.43, Z0 + 1.96)]
    prism(B, 'door', dir_, 0.0, 0.06, by_normal('stone_d', 'iron_l'), R=Rp, t=(0.43, 0.0, 0.0), ch=0.012)
    for (lx, zz) in ((-0.3, 0.45), (-0.18, 0.8), (-0.32, 1.1), (-0.2, 1.4), (-0.3, 1.68)):
        tube(B, 'spikes', place([[lx, 0.06, Z0 + zz], [lx, 0.21, Z0 + zz - 0.02]], Rp, (0.43, 0.0, 0.0)), [0.02, 0.002], 'iron_l', n=4)
    for zz in (0.35, 1.0):
        box(B, 'bands', place([[-0.24, -0.008, Z0 + zz]], Rp, (0.43, 0, 0))[0], (0.4, 0.03, 0.07), 'rust', R=Rp)
    leque_frente(B, 'blood', -0.008, (0.12, Z0 + 0.42), [(-0.1, 0.4), (-0.13, -0.1), (-0.05, -0.32), (0.06, -0.32), (0.1, 0.0), (0.07, 0.45)], 'blood')
    mancha(B, 'pool', (0.2, -0.38), blob(0.4, 9, 17, 0.3), 'blood')
    mancha(B, 'pool', (0.18, -0.3), blob(0.18, 7, 18, 0.25), 'blood_l', z=CHAO + 0.003)
    return B, {}


def blood_pool():
    """Poça de sangue com o rastro de quem foi arrastado, respingos e um pedaço de osso."""
    B = Builder()
    mancha(B, 'pool', (0, 0), blob(0.72, 12, 12, 0.3), 'blood')
    mancha(B, 'wet', (0.08, -0.05), blob(0.36, 9, 13, 0.25), 'blood_l', z=CHAO + 0.003)
    mancha(B, 'trail', (0.95, 0.62), rastro(0.75, 0.16, 0.6, 12, 19), 'blood', camada=-1)
    for k, (x, y, r) in enumerate(((1.75, 1.1, 0.14), (-0.95, -0.45, 0.12), (0.55, -0.98, 0.09), (-0.6, 0.9, 0.07), (-1.05, 0.2, 0.05))):
        mancha(B, 'drops', (x, y), blob(r, 6, 20 + k, 0.22), 'blood')
    osso(B, 'bones', (-0.35, 0.3, CHAO + 0.03), (-0.75, 0.52, CHAO + 0.03), 0.02)
    mini_skull(B, 'bones', (0.5, 0.2, CHAO + 0.07), 1.15, R=rz(2.2) @ ry(0.4))
    return B, {}


def corpo_amortalhado(B, part, a, b, k=1.0, col=('shroud', 'shroud_d'), seed=0):
    """Corpo enrolado na mortalha, deitado de a (cabeça) a b (pés): casco facetado e três cordas."""
    g = np.random.default_rng(seed)
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    L = float(np.linalg.norm(d))
    u = d / L
    lado = norm(np.cross(Z, u))
    pts = []
    for t, r in ((0.0, 0.1), (0.1, 0.15), (0.26, 0.23), (0.6, 0.18), (0.9, 0.12), (1.0, 0.08)):
        for i in range(6):
            an = 2 * math.pi * i / 6 + 0.5
            pts.append(a + u * (t * L) + lado * (r * k * math.cos(an) * (1 + g.uniform(-0.08, 0.08))) + Z * (r * k * 0.72 * (math.sin(an) + 0.9)))
    B.hull(part, pts, by_normal(col[0], col[1]), ST)
    for t, r in ((0.16, 0.2), (0.48, 0.21), (0.8, 0.15)):
        c = a + u * (t * L) + Z * (r * k * 0.66)
        Rr = np.column_stack([lado, u, Z])
        cbox(B, part + '_rope', c, (r * k * 2.1, 0.035, r * k * 1.5), 'rope', R=Rr)


def corpses():
    """Pilha de corpos amortalhados, amarrados com corda: dois no chão, um atravessado por cima, sangue vazando."""
    B = Builder()
    mancha(B, 'pool', (0.1, -0.1), [(x * 1.3, y) for x, y in blob(0.72, 11, 23, 0.25)], 'blood')
    corpo_amortalhado(B, 'body', (-0.85, -0.28, CHAO), (0.9, -0.36, CHAO), 1.0, seed=1)
    corpo_amortalhado(B, 'body', (0.8, 0.3, CHAO), (-0.9, 0.22, CHAO), 0.95, col=('shroud_d', 'shroud_d'), seed=2)
    corpo_amortalhado(B, 'body', (-0.35, -0.75, CHAO + 0.3), (0.2, 0.85, CHAO + 0.34), 0.92, seed=3)
    hit = B.cast(['body'], np.array([0.1, -0.3, 2.0]), -Z)
    B.decal('stain', ['body'], hit, blob(0.2, 7, 24, 0.3), 'blood', offset=0.004)
    osso_braco(B, 'arm', (0.75, -0.5, CHAO + 0.12), (1.02, -0.72, CHAO + 0.1), (1.26, -0.6, CHAO + 0.03), 0.02)
    return B, {}


def hooks():
    """Trave com correntes e ganchos de açougue: uma caixa de costelas, um naco de carne e uma caveira pendurados."""
    B = Builder()
    for sx in (-1, 1):
        tube(B, 'posts', [[sx * 1.05, 0, 0], [sx * 1.05, 0, 2.6]], [0.07, 0.06], 'wood_d', n=6)
        tube(B, 'posts', [[sx * 1.05, 0, 1.95], [sx * 0.6, 0, 2.52]], [0.035, 0.035], 'wood', n=4)
        cbox(B, 'posts', (sx * 1.05, 0, CHAO + 0.05), (0.34, 0.34, 0.14), 'rock_d', jit=0.02, seed=3 + sx)
    tube(B, 'beam', [[-1.25, 0, 2.55], [1.25, 0, 2.55]], [0.065, 0.065], 'wood', n=6)

    def corrente(x, L):
        tube(B, 'chains', [[x, 0, 2.5], [x, 0, 2.5 - L]], [0.014, 0.014], 'iron_l', n=4)
        z = 2.5 - L
        tube(B, 'chains', [[x, 0, z], [x + 0.05, 0, z - 0.07], [x, 0, z - 0.13], [x - 0.05, 0, z - 0.07]], [0.014, 0.014, 0.012, 0.004], 'iron', n=4)
        return z - 0.1

    z = corrente(-0.55, 0.55)
    ribcage(B, 'hang', (-0.55, 0.02, z - 0.36), 1.2)
    box(B, 'hang', (-0.55, 0.02, z - 0.4), (0.24, 0.13, 0.07), 'bone_d')
    z = corrente(0.0, 0.8)
    gomo(B, 'meat', (0.0, 0.0, z - 0.22), (0.17, 0.13, 0.3), by_normal('flesh', 'flesh_d'), ST, seed=4, jitter=0.16)
    osso(B, 'meat', (0.0, 0.0, z - 0.4), (0.03, 0.0, z - 0.66), 0.022)
    z = corrente(0.55, 0.45)
    mini_skull(B, 'hang', (0.55, -0.02, z - 0.1), 1.5, R=rz(0.3) @ rx(0.3))
    corrente(-0.2, 0.3)
    for k, (x, r) in enumerate(((-0.55, 0.22), (0.0, 0.3), (0.55, 0.14))):
        mancha(B, 'drops', (x, -0.02), blob(r, 7, 26 + k, 0.3), 'blood', camada=k)
    return B, {}


def spikes():
    """Fosso de espinhos (1,6 m): moldura de pedra, o fundo no escuro, espetos de ferro e um esqueleto que caiu neles."""
    B = Builder()
    for k, (cx, cy, sx, sy) in enumerate(((0, -0.86, 1.9, 0.2), (0, 0.86, 1.9, 0.2), (-0.86, 0, 0.2, 1.52), (0.86, 0, 0.2, 1.52))):
        cbox(B, 'frame', (cx, cy, CHAO + 0.03), (sx, sy, 0.14), ['rock', 'rock_d', 'rock_l', 'rock'][k], ch=0.03, jit=0.012, seed=k)
    box(B, 'pit', (0, 0, CHAO - 0.02), (1.54, 1.54, 0.05), 'pit')
    g = np.random.default_rng(1230)
    for i in range(4):
        for j in range(4):
            x, y = -0.54 + 0.36 * i + g.uniform(-0.05, 0.05), -0.54 + 0.36 * j + g.uniform(-0.05, 0.05)
            h = g.uniform(0.34, 0.56)
            tube(B, 'spikes', [[x, y, CHAO], [x + g.uniform(-0.03, 0.03), y + g.uniform(-0.03, 0.03), CHAO + h]], [0.04, 0.003], 'stone_l' if (i + j) % 2 else 'iron_l', n=4)
    mini_skull(B, 'skel', (-0.18, -0.2, CHAO + 0.44), 1.45, R=rz(0.4) @ rx(-0.5))
    ribcage(B, 'skel', (0.2, 0.14, CHAO + 0.3), 1.15, R=DEITADO)
    osso_braco(B, 'skel', (0.3, 0.3, CHAO + 0.34), (0.6, 0.42, CHAO + 0.3), (0.8, 0.3, CHAO + 0.16), 0.02)
    osso_braco(B, 'skel', (-0.1, 0.12, CHAO + 0.3), (-0.45, 0.2, CHAO + 0.28), (-0.62, 0.5, CHAO + 0.2), 0.02)
    mancha(B, 'blood', (0.05, 0.05), blob(0.5, 9, 29, 0.3), 'blood', z=CHAO + 0.008)
    return B, {}


def bone_throne():
    """Trono de ossos (covil do chefe): assento de pedra, encosto de fêmures em leque com caveiras de olhos acesos."""
    B = Builder()
    cbox(B, 'base', (0, 0.25, CHAO + 0.08), (2.0, 1.5, 0.2), by_normal('rock', 'rock_d'), ch=0.04, jit=0.02, seed=1)
    cbox(B, 'seat', (0, 0.3, 0.52), (1.0, 0.9, 0.56), by_normal('rock_l', 'rock'), ch=0.04)
    cbox(B, 'seat', (0, 0.72, 1.3), (1.1, 0.26, 1.3), by_normal('rock', 'rock_d'), ch=0.04, taper=0.9)
    for sx in (-1, 1):   # braços: costelas e uma caveira na ponta
        cbox(B, 'arms', (sx * 0.62, 0.22, 0.86), (0.24, 0.86, 0.22), 'rock_d', ch=0.03)
        ribcage(B, 'ribs', (sx * 0.62, 0.34, 0.98), 1.1, R=rz(sx * math.pi / 2) @ rx(-math.pi / 2))
        mini_skull(B, 'skulls', (sx * 0.62, -0.26, 1.02), 1.5)
        for e in (-1, 1):
            box(B, 'eyes', (sx * 0.62 + e * 0.05, -0.40, 1.03), (0.045, 0.02, 0.028), 'glow_blood')
    n = 9   # encosto: fêmures em leque
    for k in range(n):
        a = math.radians(-58 + 116 * k / (n - 1))
        L = 1.5 + 0.5 * math.cos(a * 1.4)
        p0 = np.array([0.42 * math.sin(a), 0.62, 1.55])
        p1 = p0 + np.array([math.sin(a) * L, 0.04, math.cos(a) * L])
        bone_long(B, 'fan', p0, p1, 0.034, col='bone' if k % 2 else 'bone_d')
    for k, (x, zz, sc) in enumerate(((0.0, 2.12, 2.9), (-0.48, 1.92, 1.6), (0.48, 1.92, 1.6))):   # caveiras no alto do encosto
        mini_skull(B, 'skulls', (x, 0.5, zz), sc)
        w = 0.033 * sc
        for e in (-1, 1):
            box(B, 'eyes', (x + e * w, 0.5 - 0.092 * sc, zz), (0.03 * sc, 0.02, 0.02 * sc), 'glow_blood')
    for k, (x, y) in enumerate(((-0.95, -0.3), (0.9, -0.36), (-0.7, -0.5), (1.1, 0.1), (-1.15, 0.2))):   # caveiras no degrau
        mini_skull(B, 'pile', (x, y, CHAO + 0.26), 1.2, R=rz(0.5 * k - 1.0))
    mancha(B, 'blood', (0.0, -0.75), [(x * 1.4, y * 0.6) for x, y in blob(0.5, 9, 31, 0.3)], 'blood')
    return B, {'lights': [{'pos': [0.0, -0.4, 1.9], 'color': '#ff3b2a', 'range': 5.0}]}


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
    # horror: paredes e tampa novas (o decorar_andares.py troca algumas das comuns por estas) e os aparelhos
    'SM_Env_Cat_Wall_Eyes_01': wall_eyes,
    'SM_Env_Cat_Wall_Blood_01': wall_blood,
    'SM_Env_Cat_Top_02': lambda: top(2),
    'SM_Env_Cat_Floor_Blood_01': lambda: floor(7),
    'SM_Env_Cat_Floor_Blood_02': lambda: floor(8),
    'SM_Env_Cat_Floor_Glow_01': lambda: floor(9),
    'SM_Prop_Cat_Impaled_01': impaled,
    'SM_Prop_Cat_Rack_01': rack,
    'SM_Prop_Cat_IronMaiden_01': iron_maiden,
    'SM_Prop_Cat_Blood_Pool_01': blood_pool,
    'SM_Prop_Cat_Corpses_01': corpses,
    'SM_Prop_Cat_Hooks_01': hooks,
    'SM_Prop_Cat_Spikes_01': spikes,
    'SM_Prop_Cat_Bone_Throne_01': bone_throne,
}
