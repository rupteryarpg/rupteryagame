"""Itens de lucro: o que os monstros e os chefes deixam para vender (e a barra de prata, que o ferreiro usa) e os
elixires do alquimista com o pó de necromante, no mesmo
estilo do kit de itens. Cada peça fica em volta da origem (Z para cima, frente para -Y). itenskit importa este módulo no
fim e junta LUCRO em PIECES. Os ícones vão para o atlas próprio do jogo (web/src/lucro.webp), feito por
ferramentas/itens-lucro/atlas.py; as peças não entram no ItensKit.glb do jogo (no chão o saque é sempre a bolsa)."""
import math
import bpy  # noqa: F401 (itens_conjuntos, que o itenskit importa, usa o mathutils do Blender)
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import tube_along, gomo, strand, icosphere
from characters import star, rrect
import itenskit as IK
import envkit as K
from envkit import ST, cbox, ngon, tube, rx, ry, rz, by_normal, skull, bone_long, candle, poly_circle, place

IK.IPAL.update({
    'carne': '#a24b4f', 'carne_d': '#74303a', 'carne_l': '#c46a66', 'podre': '#6f8a3a', 'podre_d': '#4f6a26', 'mosca': '#2a2a30',
    'olho': '#ece4cc', 'olho_d': '#cfc4a4', 'iris': '#c9b23a', 'veia': '#b23a3a', 'nervo': '#c98a80',
    'garra': '#3d3833', 'garra_l': '#6a6258', 'garra_p': '#d8cfb4', 'couro_c': '#6b5c4a', 'couro_cd': '#4c4134',
    'seco': '#6e3a33', 'seco_d': '#4a2622', 'seco_l': '#8a4c42',
    'pergaminho': '#dccca0', 'pergaminho_d': '#b8a473', 'queimado': '#3a2a1e', 'tinta_n': '#2a2030',
    'prata_b': '#b4bac4', 'prata_bd': '#7d8591', 'prata_bl': '#dde1e8',
    'sangue_v': '#7a0e18', 'sangue_vd': '#4e0810', 'marfim': '#efe7d2', 'marfim_d': '#cfc4a6',
    'ouro_v': '#c9a24a', 'ouro_vd': '#8c6c2a', 'ferrugem': '#7d4a2c', 'ferro_v': '#3b3836',
    'peste': '#7c8f4c', 'peste_d': '#566a30', 'peste_r': '#7a4a68', 'peste_rd': '#53304a', 'ponto': '#2a1a1a',
    'vidro_n': '#231a2c', 'vidro_nl': '#4a3a5c',
    'glow_soul': '#c27aff', 'glow_blood': '#ff2a3a',
})
IK.IFLAT.update({'glow_soul', 'glow_blood', 'ponto', 'tinta_n'})
IK.IGLOW['glow_soul'] = ('M_Alma', (0.76, 0.48, 1.0))
IK.IGLOW['glow_blood'] = ('M_SangueVivo', (1.0, 0.16, 0.22))

MAT = {'icon': dict(rot=(-14, 0, 22)), 'drop': 0.4}


def curva(a, b, c, n=6):
    """Pontos de uma curva quadrática de a a c, puxada por b."""
    a, b, c = (np.asarray(p, float) for p in (a, b, c))
    return [(1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c for t in np.linspace(0, 1, n)]


def presa_curva(B, part, base, ponta, dobra, r, col, n=6):
    """Presa / garra: tubo afinando até a ponta, curvado."""
    pts = curva(base, dobra, ponta, n)
    rads = [r * (1 - 0.85 * k / (n - 1)) + 0.002 for k in range(n)]
    tube(B, part, pts, rads, col, n=6)


# ------------------------------------------------------------------ monstros comuns
def cranio_rachado():
    B = Builder()
    skull(B, 'skull', (0, 0, 0), 1.6, col='bone', eyes='dark')
    h = B.cast(['skull'], np.array([0.012, -0.02, 0.6]), -Z)
    if h is not None:   # rachadura: riscos escuros em zigue-zague no alto do crânio
        P = [(-0.06, 0.05), (-0.035, 0.03), (-0.02, 0.04), (0.0, 0.012), (0.018, 0.02), (0.04, -0.01), (0.05, -0.002), (0.075, -0.03)]
        for (x0, y0), (x1, y1) in zip(P[:-1], P[1:]):
            dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy); nx, ny = -dy / L * 0.0045, dx / L * 0.0045
            B.decal('crack', ['skull'], h, [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], 'dark', offset=0.0025)
    cbox(B, 'lasca', (0.12, -0.04, -0.07), (0.035, 0.028, 0.02), 'bone_d', R=rz(0.6) @ rx(0.4), ch=0.005)
    cbox(B, 'lasca', (-0.1, -0.09, -0.08), (0.025, 0.02, 0.016), 'bone_d', R=rz(-0.3), ch=0.004)
    return B, {'icon': dict(rot=(-4, 0, -26)), 'drop': 0.4}


def dente_ouro():
    B = Builder()
    # coroa do dente em ouro (cúspides em cima) e duas raízes de osso
    pts = []
    for k in range(10):
        a = 2 * math.pi * k / 10
        pts += [[0.075 * math.cos(a), 0.065 * math.sin(a), 0.0], [0.082 * math.cos(a), 0.072 * math.sin(a), 0.06]]
    for (x, y) in ((-0.035, -0.03), (0.035, -0.03), (-0.035, 0.03), (0.035, 0.03)):
        pts.append([x, y, 0.105])
    B.hull('coroa', pts, by_normal('gold_l', 'gold'), ST)
    for sx in (-1, 1):
        tube(B, 'raiz', [(sx * 0.04, 0, 0.005), (sx * 0.05, 0, -0.08), (sx * 0.035, 0.005, -0.16)], [0.034, 0.026, 0.01], 'bone', n=6)
    torus(B, 'gengiva', (0, 0, 0.0), 0.074, 0.008, 'bone_d', n=14)
    h = B.cast(['coroa'], np.array([-0.02, -0.6, 0.045]), Y)
    if h is not None:
        B.decal('brilho', ['coroa'], h, [(-0.012, -0.02), (0.0, -0.022), (0.004, 0.02), (-0.008, 0.022)], 'brilho', offset=0.002)
    return B, {'icon': dict(rot=(-10, 0, 18)), 'drop': 0.35}


def torus(B, part, c, R, r, col, n=18, axis=Z, ref=X, sides=6):
    IK.torus(B, part, c, R, r, col, n=n, axis=axis, ref=ref, sides=sides)


def carne_podre():
    B = Builder()
    for k, (c, r) in enumerate((((0, 0, 0.06), (0.13, 0.1, 0.075)), ((0.07, 0.03, 0.08), (0.08, 0.07, 0.06)), ((-0.08, -0.02, 0.05), (0.08, 0.07, 0.055)))):
        gomo(B, 'carne', c, r, by_normal('carne_l', 'carne', 'carne_d'), ST, seed=k + 3, jitter=0.14)
    for k, (c, r) in enumerate((((0.03, -0.07, 0.11), (0.035, 0.025, 0.02)), ((-0.07, -0.05, 0.1), (0.03, 0.022, 0.018)), ((0.11, -0.02, 0.12), (0.028, 0.02, 0.016)))):
        gomo(B, 'podre', c, r, 'podre', ST, seed=k + 9, jitter=0.2)
    bone_long(B, 'osso', (-0.2, 0.02, 0.07), (0.02, 0.03, 0.1), 0.02)
    for k, p in enumerate(((0.06, -0.1, 0.2), (-0.04, -0.08, 0.24))):
        gomo(B, 'mosca', p, (0.012, 0.01, 0.009), 'mosca', ST, seed=k)
    return B, MAT


def olho_zumbi():
    B = Builder()
    B.hull('olho', icosphere(2) * 0.1 + [0, 0, 0.1], by_normal('olho', 'olho', 'olho_d'), ST)
    ngon(B, 'iris', (0, -0.088, 0.1), 0.046, 0.016, 12, 'iris', R=rx(math.pi / 2), top_inset=0.006)
    ngon(B, 'pupila', (0, -0.1, 0.1), 0.02, 0.008, 10, 'dark', R=rx(math.pi / 2))
    h = B.cast(['olho'], np.array([0.0, -0.6, 0.11]), Y)
    if h is not None:
        for k in range(5):   # veias
            a = 0.5 + k * 1.15; r0, r1 = 0.052, 0.088
            x0, y0, x1, y1 = r0 * math.cos(a), r0 * math.sin(a), r1 * math.cos(a + 0.25), r1 * math.sin(a + 0.25)
            dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy); nx, ny = -dy / L * 0.004, dx / L * 0.004
            B.decal('veia', ['olho'], h, [(x0 + nx, y0 + ny), (x1, y1), (x0 - nx, y0 - ny)], 'veia', offset=0.003)
    tube(B, 'nervo', [(0.0, 0.08, 0.1), (0.04, 0.16, 0.06), (0.1, 0.2, 0.02)], [0.025, 0.018, 0.008], 'nervo', n=6)
    return B, {'icon': dict(rot=(-6, 0, -16)), 'drop': 0.35}


def garra_carnical():
    B = Builder()
    gomo(B, 'mao', (0, 0.02, 0.03), (0.1, 0.06, 0.045), by_normal('couro_c', 'couro_cd'), ST, seed=4, jitter=0.1)
    for k, x in enumerate((-0.06, 0.0, 0.06)):
        presa_curva(B, 'garra', (x, -0.02, 0.05), (x * 1.5, -0.2, -0.02), (x * 1.2, -0.13, 0.14), 0.03, 'garra_l', n=7)
    presa_curva(B, 'garra', (0.09, 0.03, 0.04), (0.16, -0.06, -0.02), (0.16, 0.0, 0.1), 0.025, 'garra_l', n=6)
    tube(B, 'tendao', [(-0.06, 0.07, 0.03), (0.0, 0.1, 0.02), (0.06, 0.07, 0.03)], [0.02, 0.024, 0.02], 'nervo', n=6)
    return B, {'icon': dict(rot=(-18, 0, 26)), 'drop': 0.4}


def coracao(B, cor, cor_d, cor_l, k=1.0, seed=0):
    """Coração anatômico facetado: dois lobos em cima, ponta para baixo, aorta e veias."""
    for i, (c, r) in enumerate((((-0.045, 0, 0.12), (0.075, 0.07, 0.075)), ((0.05, 0, 0.12), (0.07, 0.065, 0.07)), ((0, 0, 0.06), (0.09, 0.075, 0.08)))):
        gomo(B, 'coracao', np.array(c) * k, np.array(r) * k, by_normal(cor_l, cor, cor_d), ST, seed=seed + i, jitter=0.1)
    B.hull('coracao', [[x * k, y * k, z * k] for x in (-0.05, 0.05) for y in (-0.04, 0.04) for z in (0.04,)] + [[0.01 * k, 0, -0.05 * k]], cor_d, ST)
    tube(B, 'aorta', [(0.01 * k, 0, 0.16 * k), (0.03 * k, 0, 0.23 * k), (0.07 * k, 0, 0.25 * k)], [0.028 * k, 0.026 * k, 0.022 * k], cor_l, n=6)
    tube(B, 'aorta', [(-0.04 * k, 0.01, 0.17 * k), (-0.06 * k, 0.0, 0.22 * k)], [0.02 * k, 0.017 * k], cor, n=6)


def coracao_seco():
    B = Builder()
    coracao(B, 'seco', 'seco_d', 'seco_l', 1.0, seed=2)
    h = B.cast(['coracao'], np.array([0.0, -0.6, 0.09]), Y)
    if h is not None:
        for k in range(3):
            B.decal('ruga', ['coracao'], (h[0] + np.array([0, 0, 0.03 - 0.03 * k]), h[1], h[2]), rrect(0.07 - 0.012 * k, 0.006, 0.5), 'seco_d', offset=0.002)
    return B, {'icon': dict(rot=(-8, 0, 20)), 'drop': 0.4}


def pagina_grimorio():
    B = Builder()
    # página levemente curva (três faixas), com um canto queimado
    for k, (x0, x1, a) in enumerate(((-0.17, -0.06, 0.18), (-0.06, 0.06, 0.0), (0.06, 0.17, -0.2))):
        B.hull('pagina', [[x, y + (0.012 * math.sin(a) if x == x0 else 0), z] for x in (x0, x1) for y in (-0.004, 0.004) for z in (0.0, 0.3)], by_normal('pergaminho', 'pergaminho'), ST)
    B.hull('queima', [[0.12, -0.006, 0.3], [0.175, -0.006, 0.3], [0.175, -0.006, 0.23], [0.12, 0.006, 0.3], [0.175, 0.006, 0.3], [0.175, 0.006, 0.23]], 'queimado', ST)
    h = B.cast(['pagina'], np.array([0.0, -0.6, 0.15]), Y)
    if h is not None:
        B.decal('runa', ['pagina'], (h[0] + np.array([0, 0, 0.02]), h[1], h[2]), poly_circle(0.065, 14), 'tinta_n', offset=0.002)
        B.decal('runa', ['pagina'], (h[0] + np.array([0, 0, 0.02]), h[1], h[2]), poly_circle(0.055, 14), 'pergaminho', offset=0.003)
        B.decal('runa', ['pagina'], (h[0] + np.array([0, 0, 0.02]), h[1], h[2]), star(5, 0.05, 0.02), 'glow_soul', offset=0.004)
        for k, w in enumerate((0.24, 0.2, 0.22)):
            B.decal('linha', ['pagina'], (h[0] + np.array([-(0.24 - w) / 2, 0, -0.08 - 0.03 * k]), h[1], h[2]), rrect(w, 0.008, 0.5), 'tinta_n', offset=0.002)
        for k, w in enumerate((0.18, 0.12)):
            B.decal('linha', ['pagina'], (h[0] + np.array([-0.03, 0, 0.115 - 0.025 * k]), h[1], h[2]), rrect(w, 0.008, 0.5), 'tinta_n', offset=0.002)
    return B, {'icon': dict(r='X', u='Z', spin=-18, tilt=-4), 'drop': 0.45}


def gema_alma():
    B = Builder()
    ngon(B, 'base', (0, 0, 0), 0.07, 0.03, 8, 'bone_d', top_inset=0.01)
    for k in range(4):   # garras de osso segurando a pedra
        a = math.pi / 4 + k * math.pi / 2
        presa_curva(B, 'garra', (0.045 * math.cos(a), 0.045 * math.sin(a), 0.03), (0.035 * math.cos(a), 0.035 * math.sin(a), 0.2),
                    (0.085 * math.cos(a), 0.085 * math.sin(a), 0.12), 0.014, 'bone', n=6)
    IK.gem(B, 'gema', (0, 0, 0.13), 0.075, 'glow_soul', h=1.25, n=7)
    return B, {'icon': dict(rot=(-8, 0, 20)), 'drop': 0.35}


def dente_vampiro():
    B = Builder()
    for sx, ang in ((-1, 0.25), (1, -0.25)):
        base = np.array([sx * 0.05, 0, 0.18])
        presa_curva(B, 'presa', base, base + np.array([sx * 0.03, -0.02, -0.24]), base + np.array([sx * 0.045, -0.05, -0.1]), 0.032, 'marfim', n=7)
        ngon(B, 'raiz', base + np.array([0, 0, -0.01]), 0.034, 0.05, 6, 'marfim_d', top_inset=0.006)
        gomo(B, 'gota', base + np.array([sx * 0.03, -0.025, -0.255]), (0.014, 0.014, 0.022), 'sangue_v', ST, seed=4 + sx)
    gomo(B, 'gota', (0.075, -0.03, -0.1), (0.012, 0.012, 0.018), 'sangue_v', ST, seed=9)
    return B, {'icon': dict(rot=(-6, 0, 14)), 'drop': 0.35}


def frasco_sangue():
    B = Builder()
    ngon(B, 'vidro', (0, 0, 0.02), 0.052, 0.22, 8, by_normal('sangue_vd', 'sangue_v'), top_inset=0.012)
    hh = B.cast(['vidro'], np.array([-0.02, -0.6, 0.12]), Y)
    if hh is not None:
        B.decal('brilho', ['vidro'], hh, [(-0.008, -0.06), (0.0, -0.064), (0.004, 0.06), (-0.003, 0.064)], 'brilho', offset=0.002)
    ngon(B, 'pe', (0, 0, 0), 0.062, 0.03, 8, 'prata_b', top_inset=0.01)
    for z in (0.08, 0.17):
        torus(B, 'aro', (0, 0, z), 0.055, 0.008, 'prata_b', n=10)
    ngon(B, 'gargalo', (0, 0, 0.235), 0.03, 0.04, 8, 'prata_bd')
    B.hull('tampa', [[0.04 * math.cos(2 * math.pi * k / 8), 0.04 * math.sin(2 * math.pi * k / 8), 0.27] for k in range(8)] + [[0, 0, 0.36]], by_normal('prata_bl', 'prata_b'), ST)
    IK.gem(B, 'rubi', (0, -0.05, 0.125), 0.018, 'glow_blood', h=1.0, n=6)
    for sx in (-1, 1):   # asinhas de morcego no gargalo
        B.hull('asa', [[sx * 0.03, 0, 0.25], [sx * 0.09, 0, 0.3], [sx * 0.08, 0, 0.255], [sx * 0.06, 0, 0.235], [sx * 0.03, 0.008, 0.25], [sx * 0.09, 0.008, 0.3]], 'prata_bd', ST)
    return B, {'icon': dict(rot=(-6, 0, 18)), 'drop': 0.4}


def barra_prata():
    B = Builder()
    for y in (-0.08, 0.08):   # duas barras embaixo e uma em cima, como no cofre
        cbox(B, 'base', (0, y, 0.04), (0.3, 0.14, 0.08), by_normal('prata_b', 'prata_bd', 'prata_bd'), ch=0.012, taper=0.82)
    cbox(B, 'barra', (0, 0, 0.12), (0.3, 0.14, 0.08), by_normal('prata_bl', 'prata_b', 'prata_bd'), ch=0.012, taper=0.82)
    h = B.cast(['barra'], np.array([-0.01, 0.0, 0.6]), -Z)
    if h is not None:   # carimbo da casa da moeda: lua crescente
        B.decal('marca', ['barra'], h, poly_circle(0.03, 12), 'prata_bd', offset=0.002)
        B.decal('marca', ['barra'], (h[0] + np.array([0.012, 0.006, 0]), h[1], h[2]), poly_circle(0.026, 12), 'prata_bl', offset=0.003)
        B.decal('marca', ['barra'], (h[0] + np.array([-0.09, 0, 0]), h[1], h[2]), rrect(0.04, 0.008, 0.5), 'prata_bd', offset=0.002)
        B.decal('marca', ['barra'], (h[0] + np.array([0.085, 0, 0]), h[1], h[2]), rrect(0.04, 0.008, 0.5), 'prata_bd', offset=0.002)
    return B, {'icon': dict(rot=(-18, 0, 24)), 'drop': 0.4}


# ------------------------------------------------------------------ troféus dos chefes
def coroa_rei():
    B = Builder()
    n = 8
    for k in range(n):   # placas da coroa, cada uma com uma ponta
        a = 2 * math.pi * (k + 0.5) / n
        c = np.array([0.1 * math.cos(a), 0.1 * math.sin(a), 0.045])
        cbox(B, 'aro', c, (0.082, 0.02, 0.09), by_normal('ouro_v', 'ferrugem'), R=rz(a + math.pi / 2), ch=0.005)
        tip = np.array([0.1 * math.cos(a), 0.1 * math.sin(a), 0.16 + 0.03 * (k % 2)])
        B.hull('ponta', [c + [0.03 * math.cos(a + math.pi / 2), 0.03 * math.sin(a + math.pi / 2), 0.04], c - [0.03 * math.cos(a + math.pi / 2), 0.03 * math.sin(a + math.pi / 2), -0.04],
                         c + [0, 0, 0.04] + 0.01 * np.array([math.cos(a), math.sin(a), 0]), tip], by_normal('ouro_v', 'ouro_vd'), ST)
        if k % 2 == 0:
            IK.gem(B, 'gema', np.array([0.112 * math.cos(a), 0.112 * math.sin(a), 0.05]), 0.016, 'glow_red', h=1.0, n=6)
    torus(B, 'friso', (0, 0, 0.0), 0.102, 0.012, 'ferrugem', n=16)
    skull(B, 'cranio', (0, -0.115, 0.06), 0.55, eyes='dark')
    return B, {'icon': dict(rot=(-22, 0, -14)), 'drop': 0.4}


def mandibula_ancia():
    B = Builder()
    pts = [(-0.15, 0.06, 0.02), (-0.14, -0.04, 0.0), (-0.08, -0.12, 0.0), (0.0, -0.15, 0.0), (0.08, -0.12, 0.0), (0.14, -0.04, 0.0), (0.15, 0.06, 0.02)]
    tube(B, 'osso', pts, [0.03, 0.032, 0.03, 0.03, 0.03, 0.032, 0.03], 'bone', n=6)
    for sx in (-1, 1):
        tube(B, 'osso', [(sx * 0.15, 0.06, 0.02), (sx * 0.15, 0.1, 0.12)], [0.03, 0.022], 'bone', n=6)
    for k, t in enumerate(np.linspace(0.12, 0.88, 7)):
        i = t * (len(pts) - 1); j = int(i); f = i - j
        p = np.array(pts[j]) * (1 - f) + np.array(pts[min(j + 1, len(pts) - 1)]) * f
        big = k in (1, 5)
        presa_curva(B, 'dente', p + [0, 0, 0.02], p + [0, 0.0, 0.11 if big else 0.06], p + [0, -0.01, 0.06 if big else 0.04], 0.016 if big else 0.012, 'marfim', n=5)
    return B, {'icon': dict(rot=(-30, 0, 10)), 'drop': 0.4}


def cranio_ritual():
    B = Builder()
    skull(B, 'skull', (0, 0, 0.0), 1.55, col='bone', eyes='dark')
    h = B.cast(['skull'], np.array([0.0, -0.6, 0.06]), Y)
    if h is not None:
        B.decal('runa', ['skull'], h, star(6, 0.035, 0.015), 'glow_soul', offset=0.003)
    for k, (x, y, hh) in enumerate(((0.0, 0.02, 0.12), (-0.06, 0.04, 0.08), (0.065, 0.03, 0.06))):
        candle(B, 'vela', (x, y, 0.125), hh, r=0.026, seed=k + 2)
    for k in range(5):   # cera escorrendo pelo crânio
        a = -0.6 + 0.3 * k
        cbox(B, 'cera', (0.1 * math.sin(a), 0.03 * math.cos(a), 0.09), (0.016, 0.014, 0.05), 'wax', R=rz(a), ch=0.004)
    return B, {'icon': dict(rot=(-6, 0, -24)), 'drop': 0.4}


def calice_conde():
    B = Builder()
    ngon(B, 'pe', (0, 0, 0), 0.085, 0.025, 10, by_normal('gold_l', 'gold'), top_inset=0.02)
    tube(B, 'haste', [(0, 0, 0.02), (0, 0, 0.09), (0, 0, 0.15)], [0.02, 0.016, 0.024], 'gold', n=8)
    gomo(B, 'no', (0, 0, 0.09), (0.032, 0.032, 0.026), 'gold_d', ST, seed=1, jitter=0.02)
    pts = []
    for k in range(12):
        a = 2 * math.pi * k / 12
        pts += [[0.03 * math.cos(a), 0.03 * math.sin(a), 0.15], [0.085 * math.cos(a), 0.085 * math.sin(a), 0.22], [0.1 * math.cos(a), 0.1 * math.sin(a), 0.29]]
    B.hull('taca', pts, by_normal('gold_l', 'gold'), ST)
    ngon(B, 'sangue', (0, 0, 0.283), 0.092, 0.012, 12, 'sangue_v')
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.4
        IK.gem(B, 'rubi', (0.088 * math.cos(a), 0.088 * math.sin(a), 0.23), 0.016, 'glow_blood', h=1.0, n=6)
    tube(B, 'escorre', [(0.0, -0.098, 0.29), (0.004, -0.094, 0.24), (0.006, -0.085, 0.2)], [0.012, 0.01, 0.006], 'sangue_v', n=5)
    return B, {'icon': dict(rot=(-14, 0, 18)), 'drop': 0.4}


def idolo_ossos():
    B = Builder()
    cbox(B, 'base', (0, 0, 0.025), (0.2, 0.16, 0.05), by_normal('stone_l', 'stone_d'), ch=0.01)
    for k in range(4):   # vértebras empilhadas
        ngon(B, 'vertebra', (0, 0, 0.05 + 0.038 * k), 0.04 - 0.003 * k, 0.03, 7, by_normal('bone', 'bone_d'), top_inset=0.006, rot=k * 0.4)
        cbox(B, 'vertebra', (0, 0.035, 0.065 + 0.038 * k), (0.02, 0.03, 0.016), 'bone_d', ch=0.004)
    for sx in (-1, 1):
        bone_long(B, 'ossos', (sx * -0.11, 0.04, 0.08), (sx * 0.11, 0.04, 0.3), 0.018)
    skull(B, 'skull', (0, -0.01, 0.25), 1.05, eyes='glow_red')
    return B, {'icon': dict(rot=(-6, 0, -14)), 'drop': 0.45}


def coracao_abominacao():
    B = Builder()
    coracao(B, 'peste_r', 'peste_rd', 'peste', 1.35, seed=7)
    for k, (c, r) in enumerate((((0.07, -0.08, 0.15), 0.026), ((-0.05, -0.085, 0.1), 0.022), ((0.02, -0.09, 0.05), 0.018), ((-0.09, -0.04, 0.2), 0.02))):
        gomo(B, 'pustula', c, (r, r * 0.8, r), 'glow_green', ST, seed=k, jitter=0.05)
    h = B.cast(['coracao'], np.array([-0.01, -0.6, 0.12]), Y)
    if h is not None:   # pontos de costura
        B.decal('costura', ['coracao'], h, rrect(0.012, 0.15, 0.5), 'ponto', offset=0.002)
        for k in range(5):
            B.decal('costura', ['coracao'], (h[0] + np.array([0, 0, -0.06 + 0.03 * k]), h[1], h[2]), rrect(0.05, 0.008, 0.5), 'ponto', offset=0.003)
    return B, {'icon': dict(rot=(-6, 0, 22)), 'drop': 0.4}


def espelho_ancia():
    B = Builder()
    oval = [np.array([0.11 * math.cos(t), 0.0, 0.2 + 0.14 * math.sin(t)]) for t in np.linspace(0, 2 * math.pi, 22, endpoint=False)]
    B.tube_path('moldura', oval, 0.018, 6, 'prata_b', ST, closed=True, up=(0, 1, 0))
    B.hull('vidro', [np.array([0.1 * math.cos(t), y, 0.2 + 0.13 * math.sin(t)]) for t in np.linspace(0, 2 * math.pi, 16, endpoint=False) for y in (-0.006, 0.006)],
           'vidro_n', ST)
    h = B.cast(['vidro'], np.array([-0.03, -0.6, 0.25]), Y)
    if h is not None:   # o vidro escuro não reflete nada: só um risco frio
        B.decal('brilho', ['vidro'], h, [(-0.05, -0.02), (-0.04, -0.03), (0.03, 0.05), (0.02, 0.06)], 'vidro_nl', offset=0.002)
    tube(B, 'cabo', [(0, 0, 0.065), (0, 0, -0.02), (0, 0, -0.12)], [0.016, 0.014, 0.018], 'prata_bd', n=6)
    for z in (-0.03, -0.08):
        torus(B, 'anel', (0, 0, z), 0.018, 0.006, 'prata_bl', n=8)
    IK.gem(B, 'rubi', (0, -0.02, 0.06), 0.022, 'glow_blood', h=1.0, n=6)
    for sx in (-1, 1):   # asas de morcego no alto da moldura
        B.hull('asa', [[sx * 0.04, -0.004, 0.33], [sx * 0.15, -0.004, 0.38], [sx * 0.13, -0.004, 0.33], [sx * 0.09, -0.004, 0.31],
                        [sx * 0.04, 0.004, 0.33], [sx * 0.15, 0.004, 0.38], [sx * 0.13, 0.004, 0.33]], 'prata_bd', ST)
    return B, {'icon': dict(r='X', u='Z', spin=-16, tilt=-8), 'drop': 0.45}


def filacterio_lich():
    B = Builder()
    cbox(B, 'caixa', (0, 0, 0.08), (0.2, 0.15, 0.16), by_normal('ferro_v', 'iron', 'iron'), ch=0.01, taper=0.9)
    B.hull('tampa', [[x, y, 0.16] for x in (-0.11, 0.11) for y in (-0.085, 0.085)] + [[0, 0, 0.21]], by_normal('iron_l', 'ferro_v'), ST)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cbox(B, 'canto', (sx * 0.095, sy * 0.07, 0.08), (0.03, 0.03, 0.17), 'ouro_v', ch=0.005)
    IK.gem(B, 'gema', (0, 0, 0.245), 0.045, 'glow_green', h=1.3, n=6)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        tube(B, 'garra', [(0.03 * math.cos(a), 0.03 * math.sin(a), 0.19), (0.04 * math.cos(a), 0.04 * math.sin(a), 0.26)], [0.008, 0.005], 'ouro_v', n=4)
    skull(B, 'cranio', (0, -0.083, 0.09), 0.5, eyes='glow_green')
    h = B.cast(['caixa'], np.array([0.0, -0.6, 0.03]), Y)
    if h is not None:
        B.decal('runa', ['caixa'], h, rrect(0.14, 0.01, 0.5), 'glow_green', offset=0.002)
    return B, {'icon': dict(rot=(-14, 0, -6)), 'drop': 0.4}


# ------------------------------------------------------------------ alquimia (pó de necromante e os elixires)
def brilho_vidro(B, part, z, w=0.012, h=0.05):
    hh = B.cast([part], np.array([-0.025, -0.6, z]), Y)
    if hh is not None:
        B.decal('brilho', [part], hh, [(-w, -h), (0.0, -h - 0.004), (w * 0.5, h * 0.8), (-w * 0.3, h)], 'brilho', offset=0.002)


def po_necromante():
    B = Builder()
    B.hull('saco', icosphere(2) * np.array([0.105, 0.095, 0.095]) + [0.04, 0.05, 0.1], by_normal('cloth_pd', 'cloth_pd', 'peste_rd'), ST)
    tube(B, 'boca', [(0.04, 0.05, 0.17), (0.04, 0.05, 0.215), (0.04, 0.05, 0.24)], [0.045, 0.05, 0.068], 'cloth_pd', n=8)
    torus(B, 'corda', (0.04, 0.05, 0.188), 0.05, 0.01, 'rope', n=10)
    gomo(B, 'po', (0.04, 0.05, 0.235), (0.055, 0.055, 0.025), 'cloth_pl', ST, seed=5)
    gomo(B, 'po', (-0.06, -0.09, 0.025), (0.12, 0.085, 0.035), by_normal('cloth_pl', 'peste_r', 'peste_rd'), ST, seed=3, jitter=0.14)
    gomo(B, 'po', (-0.15, -0.03, 0.015), (0.06, 0.05, 0.02), by_normal('cloth_pl', 'peste_r', 'peste_rd'), ST, seed=8, jitter=0.18)
    skull(B, 'caveira', (0.035, -0.04, 0.1), 0.38, eyes='glow_purple')
    for k, q in enumerate(((-0.12, -0.13, 0.09), (-0.01, -0.16, 0.13), (0.12, -0.03, 0.29), (-0.17, -0.07, 0.06))):
        gomo(B, 'faisca', q, (0.011, 0.011, 0.011), 'glow_purple', ST, seed=k)
    return B, {'icon': dict(rot=(-12, 0, -10)), 'drop': 0.35}


def elixir_resistencia():
    B = Builder()
    ngon(B, 'vidro', (0, 0, 0.0), 0.075, 0.25, 6, by_normal('cloth_pd', 'cloth_p'), top_inset=0.03, rot=30)
    brilho_vidro(B, 'vidro', 0.12)
    h = B.cast(['vidro'], np.array([0.0, -0.6, 0.12]), Y)
    if h is not None:
        B.decal('runa', ['vidro'], h, star(5, 0.048, 0.02), 'glow_purple', offset=0.003)
    for z in (0.015, 0.235):
        ngon(B, 'aro', (0, 0, z - 0.012), 0.082, 0.024, 6, 'prata_b', rot=30)
    tube(B, 'gargalo', [(0, 0, 0.245), (0, 0, 0.31)], [0.03, 0.026], 'prata_bd', n=6)
    B.hull('tampa', [[0.04 * math.cos(2 * math.pi * k / 6), 0.04 * math.sin(2 * math.pi * k / 6), 0.31] for k in range(6)] + [[0, 0, 0.36]], by_normal('prata_bl', 'prata_b'), ST)
    IK.gem(B, 'gema', (0, 0, 0.385), 0.024, 'glow_purple', h=1.3, n=6)
    return B, {'icon': dict(rot=(-6, 0, -20)), 'drop': 0.4}


def elixir_osso():
    B = Builder()
    B.hull('vidro', icosphere(2) * np.array([0.1, 0.1, 0.105]) + [0, 0, 0.11], by_normal('olho', 'olho', 'olho_d'), ST)
    brilho_vidro(B, 'vidro', 0.15)
    tube(B, 'gargalo', [(0, 0, 0.2), (0, 0, 0.27)], [0.032, 0.028], 'glass', n=8)
    torus(B, 'corda', (0, 0, 0.225), 0.032, 0.007, 'rope', n=10)
    skull(B, 'tampa', (0, -0.005, 0.315), 0.5, eyes='dark')
    bone_long(B, 'osso', (-0.085, -0.09, 0.06), (0.085, -0.095, 0.16), 0.013)
    bone_long(B, 'osso', (0.085, -0.09, 0.06), (-0.085, -0.095, 0.16), 0.013)
    return B, {'icon': dict(rot=(-6, 0, -16)), 'drop': 0.4}


def tonico_carnical():
    B = Builder()
    anel = lambda r, z: [[r * math.cos(2 * math.pi * k / 8), r * math.sin(2 * math.pi * k / 8), z] for k in range(8)]
    B.hull('vidro', anel(0.09, 0.0) + anel(0.118, 0.07) + anel(0.1, 0.12) + anel(0.045, 0.17), by_normal('podre_d', 'podre', 'podre_d'), ST)
    brilho_vidro(B, 'vidro', 0.09, w=0.014, h=0.04)
    tube(B, 'gargalo', [(0, 0, 0.165), (0, 0, 0.225)], [0.04, 0.034], 'glass', n=8)
    tube(B, 'rolha', [(0, 0, 0.215), (0, 0, 0.255)], [0.032, 0.036], 'cork', n=6)
    tube(B, 'alca', [(0.06, 0.07, 0.15), (0.13, 0.11, 0.17), (0.15, 0.12, 0.08), (0.1, 0.09, 0.04)], [0.014, 0.014, 0.014, 0.014], 'glass', n=6)
    presa_curva(B, 'garra', (-0.01, 0.0, 0.25), (-0.09, -0.04, 0.42), (0.02, -0.03, 0.37), 0.026, 'garra_p', n=6)
    presa_curva(B, 'garra', (0.02, 0.01, 0.25), (0.1, -0.03, 0.39), (0.08, 0.0, 0.31), 0.022, 'garra_p', n=6)
    for k, (q, r) in enumerate((((0.07, -0.08, 0.16), (0.018, 0.015, 0.03)), ((-0.09, -0.06, 0.12), (0.015, 0.013, 0.025)))):
        gomo(B, 'gota', q, r, 'podre', ST, seed=k + 2)
    return B, {'icon': dict(rot=(-8, 0, 18)), 'drop': 0.4}


def colirio_olho():
    B = Builder()
    B.hull('vidro', icosphere(2) * np.array([0.085, 0.085, 0.1]) + [0, 0, 0.1], by_normal('vidro_o', 'vidro_o', 'gold_d'), ST)
    brilho_vidro(B, 'vidro', 0.13)
    ngon(B, 'pe', (0, 0, 0), 0.06, 0.02, 8, 'ouro_v')
    tube(B, 'gargalo', [(0, 0, 0.18), (0, 0, 0.24)], [0.028, 0.024], 'ouro_v', n=8)
    B.hull('olho', icosphere(2) * 0.06 + [0, 0, 0.29], by_normal('olho', 'olho', 'olho_d'), ST)
    ngon(B, 'iris', (0, -0.053, 0.29), 0.028, 0.012, 12, 'iris', R=rx(math.pi / 2), top_inset=0.004)
    ngon(B, 'pupila', (0, -0.062, 0.29), 0.012, 0.006, 10, 'dark', R=rx(math.pi / 2))
    h = B.cast(['olho'], np.array([0.0, -0.6, 0.3]), Y)
    if h is not None:
        for k in range(4):
            a = 0.7 + k * 1.5; r0, r1 = 0.032, 0.054
            x0, y0, x1, y1 = r0 * math.cos(a), r0 * math.sin(a), r1 * math.cos(a + 0.3), r1 * math.sin(a + 0.3)
            dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy); nx, ny = -dy / L * 0.003, dx / L * 0.003
            B.decal('veia', ['olho'], h, [(x0 + nx, y0 + ny), (x1, y1), (x0 - nx, y0 - ny)], 'veia', offset=0.003)
    gomo(B, 'gota', (-0.075, -0.05, 0.05), (0.016, 0.014, 0.024), 'vidro_o', ST, seed=4)
    return B, {'icon': dict(rot=(-6, 0, -15)), 'drop': 0.4}


def elixir_sangue():
    B = Builder()
    B.hull('vidro', icosphere(2) * np.array([0.1, 0.1, 0.09]) + [0, 0, 0.09], by_normal('vidro_r', 'vidro_r', 'sangue_v'), ST)
    brilho_vidro(B, 'vidro', 0.12, h=0.04)
    tube(B, 'gargalo', [(0, 0, 0.16), (0, 0, 0.24), (0, 0, 0.3)], [0.04, 0.022, 0.02], 'vidro_r', n=8)
    for z, r in ((0.17, 0.042), (0.29, 0.026)):
        torus(B, 'aro', (0, 0, z), r, 0.008, 'ouro_v', n=10)
    for sx in (-1, 1):   # asas de morcego douradas
        B.hull('asa', [[sx * 0.09, 0, 0.1], [sx * 0.2, 0, 0.2], [sx * 0.19, 0, 0.12], [sx * 0.15, 0, 0.09], [sx * 0.12, 0, 0.05],
                       [sx * 0.09, 0.01, 0.1], [sx * 0.2, 0.01, 0.2], [sx * 0.12, 0.01, 0.05]], by_normal('ouro_v', 'ouro_vd'), ST)
    presa_curva(B, 'presa', (0, 0, 0.3), (0.012, -0.01, 0.42), (-0.01, -0.012, 0.37), 0.022, 'marfim', n=6)
    IK.gem(B, 'rubi', (0, -0.092, 0.09), 0.02, 'glow_blood', h=1.0, n=6)
    return B, {'icon': dict(rot=(-6, 0, 16)), 'drop': 0.4}


def essencia_espectral():
    B = Builder()
    P = [[0.075 * math.cos(2 * math.pi * k / 6), 0.075 * math.sin(2 * math.pi * k / 6), z] for k in range(6) for z in (0.04, 0.2)]
    B.hull('vidro', P + [[0, 0, -0.02], [0, 0, 0.26]], by_normal('ecto', 'ecto', 'ecto_d'), ST)
    brilho_vidro(B, 'vidro', 0.13, h=0.045)
    ngon(B, 'pe', (0, 0, -0.01), 0.05, 0.025, 6, 'prata_bd')
    tube(B, 'gargalo', [(0, 0, 0.245), (0, 0, 0.3)], [0.026, 0.022], 'prata_b', n=6)
    for k, (q, r) in enumerate((((0, 0, 0.33), (0.04, 0.04, 0.035)), ((0.02, -0.01, 0.38), (0.026, 0.026, 0.03)), ((-0.01, -0.01, 0.42), (0.016, 0.016, 0.022)))):
        gomo(B, 'alma', q, r, 'glow_ghost', ST, seed=k + 1, jitter=0.2)
    for k, (q, r) in enumerate((((0.06, -0.05, 0.17), (0.016, 0.014, 0.03)), ((-0.07, -0.04, 0.09), (0.014, 0.012, 0.026)))):
        gomo(B, 'ecto', q, r, 'ecto', ST, seed=k + 6)
    strand(B, 'etiqueta', [(0.02, -0.02, 0.27), (0.06, -0.04, 0.22), (0.07, -0.04, 0.17)], [0.045, 0.045, 0.0], [0.004, 0.004, 0.0], 'pergaminho', ST, -Y)
    return B, {'icon': dict(rot=(-6, 0, 18)), 'drop': 0.4}


LUCRO = {
    'SM_Item_Skull_Cracked_01': cranio_rachado, 'SM_Item_Tooth_Gold_01': dente_ouro,
    'SM_Item_Flesh_Rotten_01': carne_podre, 'SM_Item_Eye_Zombie_01': olho_zumbi,
    'SM_Item_Claw_Ghoul_01': garra_carnical, 'SM_Item_Heart_Dried_01': coracao_seco,
    'SM_Item_Page_Grimoire_01': pagina_grimorio, 'SM_Item_Gem_Soul_01': gema_alma,
    'SM_Item_Fang_Vampire_01': dente_vampiro, 'SM_Item_Vial_Blood_01': frasco_sangue, 'SM_Item_Ingot_Silver_01': barra_prata,
    'SM_Item_Crown_Bone_01': coroa_rei, 'SM_Item_Jaw_Elder_01': mandibula_ancia, 'SM_Item_Skull_Ritual_01': cranio_ritual,
    'SM_Item_Chalice_Count_01': calice_conde, 'SM_Item_Idol_Bone_01': idolo_ossos, 'SM_Item_Heart_Plague_01': coracao_abominacao,
    'SM_Item_Mirror_Elder_01': espelho_ancia, 'SM_Item_Phylactery_Lich_01': filacterio_lich,
    # alquimia
    'SM_Item_Dust_Necro_01': po_necromante, 'SM_Item_Elixir_Resist_01': elixir_resistencia, 'SM_Item_Elixir_Bone_01': elixir_osso,
    'SM_Item_Elixir_Ghoul_01': tonico_carnical, 'SM_Item_Elixir_Eye_01': colirio_olho, 'SM_Item_Elixir_Blood_01': elixir_sangue,
    'SM_Item_Elixir_Spirit_01': essencia_espectral,
}


def atlas(cel=144, cols=8):
    """Junta os ícones em web/src/lucro.webp e o índice em web/src/dados/lucro.json (o jogo procura o ícone pelo nome)."""
    import os, json
    from PIL import Image
    pasta = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'itens', 'icons')
    web = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
    nomes = list(LUCRO)
    rows = (len(nomes) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * cel, rows * cel), (0, 0, 0, 0))
    for i, n in enumerate(nomes):
        im = Image.open(os.path.join(pasta, n + '.png')).convert('RGBA').resize((cel, cel), Image.LANCZOS)
        sheet.paste(im, ((i % cols) * cel, (i // cols) * cel))
    sheet.save(os.path.join(web, 'src', 'lucro.webp'), quality=92, method=6)
    with open(os.path.join(web, 'src', 'dados', 'lucro.json'), 'w') as f:
        json.dump({'cell':cel, 'cols':cols, 'rows':rows, 'idx':{n: i for i, n in enumerate(nomes)}}, f)
    print('ATLAS', os.path.join(web, 'src', 'lucro.webp'), sheet.size)


if __name__ == '__main__':
    # python3 itens_lucro.py [nomes...]  ->  out/itens/icons/<nome>.png (mesmo estúdio dos outros ícones de item)
    import sys
    import itensbuild as IB
    IK.PIECES.update(LUCRO)
    nomes = [a for a in sys.argv[1:] if a in LUCRO] or list(LUCRO)
    IB.icons(nomes)
    atlas()
