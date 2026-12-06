"""Horror cemetery kit (Synty-style, top-down): every piece is built here as a Builder (palette colour per face).
Units: metres, Z up, front of a piece toward -Y. Ground tiles are 2 x 2 m with the top at z = 0.
PIECES: name -> fn() returning (Builder, meta). meta may hold 'lights' (local xyz + colour + range) and 'bones'
(rigid parts for the animated graves)."""
import math
import numpy as np
from builder import Builder, X, Y, Z, norm
from wizard import tube_along, gomo, strand, icosphere, ICO

ST = lambda p: {'Root': 1.0}
TILE = 2.0

KPAL = {
    'grass': '#56623f', 'grass_d': '#48543a', 'grass_l': '#68744a', 'grass_dry': '#7c7752',
    'soil': '#5b4737', 'soil_d': '#47372a', 'soil_l': '#6f5844', 'pit': '#0d0b0a',
    'stone': '#a2a6ab', 'stone_d': '#878b92', 'stone_l': '#bdc0c4', 'stone_w': '#6c7077',
    'sand': '#b8aa8f', 'sand_d': '#9d8f77', 'path': '#878a91', 'path_d': '#70747b',
    'path_l': '#9ea1a7', 'moss': '#7f8b3d', 'moss_d': '#5f6b2e', 'iron': '#30333a',
    'iron_l': '#4c5059', 'rust': '#8a5533', 'wood': '#7a5b3e', 'wood_d': '#5a412d',
    'wood_l': '#967352', 'wood_g': '#726a5d', 'bark': '#5d554c', 'bark_d': '#48413b',
    'bark_p': '#9e968a', 'bone': '#e6dcc2', 'bone_d': '#c7b996', 'leaf': '#7c5832',
    'leaf_d': '#5f4124', 'roof': '#525b6b', 'roof_d': '#414957', 'gold': '#b9963f',
    'cloth': '#40374a', 'cloth_r': '#6d2226', 'blood': '#5f1215', 'blood_l': '#8e1d1f',
    'wax': '#eae0cc', 'wick': '#2a2420', 'crow': '#25232b', 'crow_b': '#4b4139',
    'flower': '#6f4b67', 'flower_y': '#8d7b3b', 'web': '#dcdcdc', 'rope': '#8b7753',
    'dark': '#18181c', 'glow_green': '#7dffa8', 'glow_candle': '#ffb24a', 'glow_lantern': '#ffd27a',
    'glow_red': '#ff3b2a',
}
KFLAT = {'pit', 'dark', 'web', 'glow_green', 'glow_candle', 'glow_lantern', 'glow_red'}
KGLOW = {'glow_green': ('M_FantasmaVerde', (0.49, 1.0, 0.66)), 'glow_candle': ('M_Chama', (1.0, 0.70, 0.29)),
         'glow_lantern': ('M_Lanterna', (1.0, 0.82, 0.48)), 'glow_red': ('M_Ritual', (1.0, 0.23, 0.16))}


# ------------------------------------------------------------------ small math
def rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


def rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1.0, 0, 0], [0, c, -s], [0, s, c]])


def ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1.0, 0], [-s, 0, c]])


def place(P, R=None, t=(0, 0, 0)):
    P = np.asarray(P, float)
    if R is not None:
        P = P @ np.asarray(R).T
    return P + np.asarray(t, float)


def by_normal(top, side, under=None, thr=0.62):
    """Hull colour callable: faces looking up get `top`."""
    def f(n, c):
        if n[2] > thr:
            return top
        if under is not None and n[2] < -0.6:
            return under
        return side
    return f


def speckle(cols, seed, weights=None):
    r = np.random.default_rng(seed)
    w = None if weights is None else np.asarray(weights, float) / np.sum(weights)
    return lambda n, c: cols[r.choice(len(cols), p=w)]


# ------------------------------------------------------------------ primitives
def cbox(B, part, c, size, col, R=None, ch=0.0, taper=1.0, w=ST, jit=0.0, seed=0):
    """Box with chamfered edges (hull of 24 points); taper scales the top face; jit nudges the corners."""
    sx, sy, sz = np.asarray(size, float) / 2
    r = np.random.default_rng(seed)
    ch = min(ch, sx * 0.45, sy * 0.45, sz * 0.45)
    pts = []
    for dx in (-1, 1):
        for dy in (-1, 1):
            for dz in (-1, 1):
                k = taper if dz > 0 else 1.0
                corner = np.array([dx * sx * k, dy * sy * k, dz * sz])
                if jit:
                    corner = corner + r.uniform(-jit, jit, 3)
                if ch > 0:
                    for ax in range(3):
                        p = corner.copy()
                        p[ax] -= np.sign(corner[ax]) * ch
                        pts.append(p)
                else:
                    pts.append(corner)
    B.hull(part, place(pts, R, c), col, w)


def prism(B, part, prof, y0, y1, col, R=None, t=(0, 0, 0), ch=0.0, w=ST):
    """Convex profile (x, z) extruded along Y from y0 (front) to y1; ch bevels the front and back edges."""
    P = np.asarray(prof, float)
    ctr = P.mean(0)
    pts = []
    for y, inset in ((y0, ch), (y0 + ch, 0.0), (y1 - ch, 0.0), (y1, ch)):
        if ch == 0 and inset == 0 and y in (y0 + ch, y1 - ch) and ch == 0:
            pass
        for q in P:
            d = q - ctr
            L = np.linalg.norm(d)
            qq = q - d / L * inset if (inset > 0 and L > 1e-9) else q
            pts.append([qq[0], y, qq[1]])
    B.hull(part, place(pts, R, t), col, w)


def ngon(B, part, c, r, h, n, col, R=None, top_inset=0.0, w=ST, rot=0.0):
    """Upright n-sided cylinder (hull)."""
    pts = []
    for z, ins in ((0.0, 0.0), (h, top_inset)):
        for k in range(n):
            a = rot + 2 * math.pi * k / n
            pts.append([(r - ins) * math.cos(a), (r - ins) * math.sin(a), z])
    B.hull(part, place(pts, R, c), col, w)


def tube(B, part, pts, rads, col, n=6, w=ST, up=None, p=2.0):
    """Tube through pts; the cross-section reference axis is the world axis least aligned with every segment
    (a vertical tube with a Z reference would collapse)."""
    P = np.asarray(pts, float)
    if up is None:
        segs = [norm(b - a) for a, b in zip(P[:-1], P[1:]) if np.linalg.norm(b - a) > 1e-9]
        up = min((X, Y, Z), key=lambda ax: max(abs(float(np.dot(s, ax))) for s in segs))
    tube_along(B, part, P, [2 * r for r in rads], [2 * r for r in rads], col, w, up, n=n, p=p)


def cast_front(B, parts, x, z, y_from=-2.0):
    return B.cast(parts, np.array([x, y_from, z]), Y)


def poly_circle(r, n, rot=0.0, sx=1.0, sy=1.0):
    return [(r * sx * math.cos(rot + 2 * math.pi * k / n), r * sy * math.sin(rot + 2 * math.pi * k / n)) for k in range(n)]


def blob(r, n, seed, k=0.28):
    g = np.random.default_rng(seed)
    return [(r * (1 + g.uniform(-k, k)) * math.cos(2 * math.pi * i / n), r * (1 + g.uniform(-k, k)) * math.sin(2 * math.pi * i / n))
            for i in range(n)]


def seg_decal(B, part, targets, hit, a, b, width, col, offset=0.0016):
    """Thin straight mark from a to b (2D offsets in the decal plane of `hit`): cracks, grooves."""
    if hit is None:
        return
    H, N, W0 = hit
    up = Z if abs(N[2]) < 0.9 else Y
    t1 = norm(np.cross(up, N))
    t2 = np.cross(N, t1)
    a, b = np.asarray(a, float), np.asarray(b, float)
    pa, pb = H + a[0] * t1 + a[1] * t2, H + b[0] * t1 + b[1] * t2
    d = pb - pa
    L = np.linalg.norm(d)
    if L < 1e-6:
        return
    mid = (pa + pb) / 2
    h2 = B.cast(targets, mid + N * 0.2, -N)
    if h2 is None:
        return
    B.decal(part, targets, (h2[0], h2[1], h2[2]), [(-width / 2, -L / 2), (width / 2, -L / 2), (width / 2, L / 2), (-width / 2, L / 2)],
            col, offset=offset, up=norm(d), fan=False)


def crack(B, part, targets, hit, pts, width=0.012, col='stone_w'):
    for a, b in zip(pts[:-1], pts[1:]):
        seg_decal(B, part, targets, hit, a, b, width, col)


# ------------------------------------------------------------------ shared props (bones, skulls, candles)
def skull(B, part, c, s=1.0, R=None, col='bone', eyes='dark', jaw=True):
    """Chunky faceted skull, face toward -Y (before R). Returns nothing; decals for sockets and nose."""
    R = np.eye(3) if R is None else np.asarray(R)
    P = icosphere(1) * np.array([0.082, 0.098, 0.084]) * s
    P[:, 1] += 0.012 * s
    P = P[P[:, 2] > -0.04 * s]
    P = np.vstack([P, np.array([[x, y, -0.04 * s] for x in (-0.07 * s, 0.07 * s) for y in (-0.05 * s, 0.06 * s)])])
    B.hull(part, place(P, R, c), col, ST)
    face = [(x * s, y * s, z * s) for x in (-0.056, 0.056) for y in (-0.086, -0.02) for z in (-0.045, 0.01)]
    face += [(x * s, -0.1 * s, z * s) for x in (-0.03, 0.03) for z in (-0.04, -0.005)]
    B.hull(part, place(face, R, c), col, ST)
    if jaw:
        jw = [(x * s, y * s, z * s) for x in (-0.05, 0.05) for y in (-0.085, -0.01) for z in (-0.08, -0.05)]
        jw += [(x * s, -0.094 * s, -0.07 * s) for x in (-0.028, 0.028)]
        B.hull(part, place(jw, R, c), col, ST)
    targets = [part]
    for sx in (-1, 1):
        o = place([[sx * 0.032 * s, -0.4, -0.002 * s]], R, c)[0]
        d = R @ Y
        h = B.cast(targets, o - d * 0.0, d)
        if h is not None:
            B.decal(part + '_d', targets, h, [(x * s, y * s) for x, y in poly_circle(0.021, 6, 0.3, 1.0, 0.95)], eyes, offset=0.002)
    o = place([[0.0, -0.4, -0.03 * s]], R, c)[0]
    h = B.cast(targets, o, R @ Y)
    if h is not None:
        B.decal(part + '_d', targets, h, [(-0.011 * s, 0.006 * s), (0.011 * s, 0.006 * s), (0.0, -0.014 * s)], 'dark', offset=0.002)
    if jaw:
        o = place([[0.0, -0.4, -0.052 * s]], R, c)[0]
        h = B.cast(targets, o, R @ Y)
        if h is not None:
            B.decal(part + '_d', targets, h, [(-0.034 * s, -0.003 * s), (0.034 * s, -0.003 * s), (0.034 * s, 0.003 * s), (-0.034 * s, 0.003 * s)],
                    'bone_d', offset=0.0022)


def bone_long(B, part, a, b, r=0.018, col='bone'):
    a, b = np.asarray(a, float), np.asarray(b, float)
    tube(B, part, [a, b], [r, r * 0.85], col, n=5)
    d = norm(b - a)
    for p in (a, b):
        gomo(B, part, p, (r * 1.7, r * 1.7, r * 1.5), col, ST, seed=int(abs(p[0] * 1000)) % 97, jitter=0.1)


def ribcage(B, part, c, s=1.0, R=None, col='bone'):
    R = np.eye(3) if R is None else np.asarray(R)
    tube(B, part, place([[0, 0.05 * s, -0.02 * s], [0, 0.05 * s, 0.32 * s]], R, c), [0.022 * s, 0.018 * s], col, n=5)
    for i in range(4):
        z = (0.27 - 0.07 * i) * s
        wdt = (0.11 + 0.012 * i) * s
        for sx in (-1, 1):
            pts = [[0, 0.05 * s, z], [sx * wdt * 0.8, 0.02 * s, z - 0.01 * s], [sx * wdt, -0.05 * s, z - 0.03 * s], [sx * wdt * 0.55, -0.1 * s, z - 0.045 * s]]
            tube(B, part, place(pts, R, c), [0.012 * s] * 4, col, n=4)


def candle(B, part, c, h, r=0.038, flame=True, seed=0):
    g = np.random.default_rng(seed)
    ngon(B, part, c, r, h, 6, 'wax', top_inset=0.006)
    for k in range(3):
        a = g.uniform(0, 2 * math.pi)
        dh = g.uniform(0.25, 0.7) * h
        cbox(B, part, np.asarray(c) + np.array([math.cos(a) * r * 0.95, math.sin(a) * r * 0.95, h - dh / 2]),
             (0.012, 0.012, dh), 'wax', R=rz(a), ch=0.003)
    top = np.asarray(c, float) + np.array([0, 0, h])
    tube(B, part, [top, top + [0, 0, 0.02]], [0.004, 0.003], 'wick', n=4)
    if flame:
        f = top + np.array([0, 0, 0.022])
        B.hull(part + '_f', [f + [0.016 * math.cos(a), 0.016 * math.sin(a), 0.02] for a in np.linspace(0, 2 * math.pi, 5, endpoint=False)]
               + [f + [0, 0, -0.004], f + [0, 0, 0.075]], 'glow_candle', ST)
    return top + np.array([0, 0, 0.05])


def grass_tuft(B, part, c, k=1.0, col='grass_dry', seed=0, n=5):
    g = np.random.default_rng(seed)
    c = np.asarray(c, float)
    for i in range(n):
        a = 2 * math.pi * i / n + g.uniform(-0.4, 0.4)
        lean = g.uniform(0.25, 0.6)
        L = g.uniform(0.16, 0.3) * k
        d = np.array([math.cos(a) * math.sin(lean), math.sin(a) * math.sin(lean), math.cos(lean)])
        base = c + np.array([math.cos(a), math.sin(a), 0]) * 0.02 * k
        strand(B, part, [base, base + d * L * 0.5, base + d * L + np.array([0, 0, -0.03 * k])], [0.03 * k, 0.02 * k, 0],
               [0.008, 0.007, 0], col, ST, np.array([math.cos(a), math.sin(a), 0.3]))


def pebble(B, part, c, r, col, seed=0):
    gomo(B, part, np.asarray(c, float) + [0, 0, r * 0.25], (r, r * 0.9, r * 0.55), col, ST, seed=seed, jitter=0.18)


# ------------------------------------------------------------------ ground tiles
def ground_grid(B, part, xs, ys, colfn, seed=0, zn=0.02, jit=0.045, hole=None, skirt=0.18, fixed=None, w=ST):
    """Grid over the tile (xs, ys include the borders). Interior vertices jitter in x/y/z; border (and `fixed`)
    vertices stay put so neighbouring tiles always meet. hole(x, y) -> True removes that cell."""
    g = np.random.default_rng(seed)
    nx, ny = len(xs), len(ys)
    ids = {}
    for i, x in enumerate(xs):
        for j, y in enumerate(ys):
            edge = i in (0, nx - 1) or j in (0, ny - 1) or (fixed is not None and fixed(x, y))
            p = np.array([x, y, 0.0])
            if not edge:
                p += np.array([g.uniform(-jit, jit), g.uniform(-jit, jit), g.uniform(-zn, zn * 0.6)])
            ids[i, j] = B.v(p, w(p))
    for i in range(nx - 1):
        for j in range(ny - 1):
            cx, cy = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
            if hole is not None and hole(cx, cy):
                continue
            a, b, c, d = ids[i, j], ids[i + 1, j], ids[i + 1, j + 1], ids[i, j + 1]
            tris = [(a, b, c), (a, c, d)] if g.random() < 0.5 else [(a, b, d), (b, c, d)]
            for t in tris:
                P = np.array([B.V[k] for k in t])
                col = colfn(P.mean(0)[0], P.mean(0)[1], g)
                n = np.cross(P[1] - P[0], P[2] - P[0])
                B.f(t if n[2] > 0 else t[::-1], col, part)
    if skirt:
        ring = [(i, 0) for i in range(nx)] + [(nx - 1, j) for j in range(1, ny)] + [(i, ny - 1) for i in range(nx - 2, -1, -1)] + \
               [(0, j) for j in range(ny - 2, 0, -1)]
        bots = {}
        for key in ring:
            p = B.V[ids[key]] + np.array([0, 0, -skirt])
            bots[key] = B.v(p, w(p))
        for k in range(len(ring)):
            k1, k2 = ring[k], ring[(k + 1) % len(ring)]
            quad = [ids[k1], ids[k2], bots[k2], bots[k1]]
            P = np.array([B.V[q] for q in quad])
            n = np.cross(P[1] - P[0], P[2] - P[0])
            out = P.mean(0) * np.array([1, 1, 0])
            B.f(quad if np.dot(n, out) > 0 else quad[::-1], 'soil_d', part)
    return ids


def lin(n=7):
    return list(np.linspace(-1, 1, n))


def grass_col(dirt=None, dry=0.1):
    def f(x, y, g):
        if dirt is not None and dirt(x, y):
            return 'soil' if g.random() < 0.6 else ('soil_l' if g.random() < 0.5 else 'soil_d')
        u = g.random()
        return 'grass_dry' if u < dry else ('grass_d' if u < 0.45 else ('grass_l' if u < 0.6 else 'grass'))
    return f


def scatter_details(B, seed, n_tufts=5, n_leaves=6, n_peb=3, avoid=None, area=0.86):
    g = np.random.default_rng(seed)

    def ok(x, y):
        return avoid is None or not avoid(x, y)
    k = 0
    while k < n_tufts:
        x, y = g.uniform(-area, area, 2)
        if ok(x, y):
            grass_tuft(B, 'tufts', (x, y, 0.0), g.uniform(0.7, 1.15), 'grass_dry' if g.random() < 0.5 else 'grass_l', seed=int(g.integers(1e6)))
            k += 1
    k = 0
    while k < n_leaves:
        x, y = g.uniform(-area, area, 2)
        if ok(x, y):
            a = g.uniform(0, math.pi)
            sh = [(0.05 * math.cos(t) * (1 if i % 2 == 0 else 0.45), 0.03 * math.sin(t)) for i, t in enumerate(np.linspace(0, 2 * math.pi, 6, endpoint=False))]
            pts = [[x + p * math.cos(a) - q * math.sin(a), y + p * math.sin(a) + q * math.cos(a), z] for p, q in sh for z in (0.004, 0.012)]
            B.hull('leaves', pts, 'leaf' if g.random() < 0.5 else 'leaf_d', ST)
            k += 1
    k = 0
    while k < n_peb:
        x, y = g.uniform(-area, area, 2)
        if ok(x, y):
            pebble(B, 'pebbles', (x, y, 0), g.uniform(0.04, 0.08), 'stone_d' if g.random() < 0.5 else 'stone_w', seed=int(g.integers(1e6)))
            k += 1


def tile_grass(variant=1):
    B = Builder()
    seed = 10 + variant
    if variant == 1:
        ground_grid(B, 'ground', lin(), lin(), grass_col(), seed=seed)
        scatter_details(B, seed, 6, 5, 2)
    else:
        dirt = lambda x, y: (x - 0.25) ** 2 / 0.5 + (y + 0.15) ** 2 / 0.3 < 0.55
        ground_grid(B, 'ground', lin(), lin(), grass_col(dirt, 0.2), seed=seed)
        scatter_details(B, seed, 4, 10, 4, avoid=None)
    return B, {}


def tile_dirt():
    B = Builder()
    ground_grid(B, 'ground', lin(), lin(), lambda x, y, g: ['soil', 'soil_d', 'soil_l', 'soil'][int(g.integers(4))], seed=31, zn=0.03)
    scatter_details(B, 31, 2, 8, 6)
    return B, {}


HW = 0.62


def band(kind):
    def corner(x, y):
        d = math.hypot(x - 1, y + 1)
        return 1 - HW < d < 1 + HW
    return {
        'Straight': lambda x, y: abs(x) < HW,
        'End': lambda x, y: (abs(x) < HW and y < 0.25) or math.hypot(x, y - 0.25) < HW,
        'Corner': corner,
        'T': lambda x, y: abs(x) < HW or (abs(y) < HW and x > 0),
        'Cross': lambda x, y: abs(x) < HW or abs(y) < HW,
        'Plaza': lambda x, y: True,
    }[kind]


def clip_square(poly, a):
    """Sutherland-Hodgman clip of a 2D polygon to the square [-a, a]^2."""
    def clip(P, k, s):
        out = []
        for i in range(len(P)):
            c, n = P[i], P[(i + 1) % len(P)]
            ci, ni = s * c[k] <= a, s * n[k] <= a
            if ci:
                out.append(c)
            if ci != ni:
                t = (s * a - c[k]) / (n[k] - c[k])
                out.append((c[0] + (n[0] - c[0]) * t, c[1] + (n[1] - c[1]) * t))
        return out
    P = list(poly)
    for k in (0, 1):
        for s in (1, -1):
            if len(P) < 3:
                return P
            P = clip(P, k, s)
    return P


def flagstones(B, inside, seed, spacing=0.36, area=0.985, gap=0.035):
    from scipy.spatial import Voronoi
    g = np.random.default_rng(seed)
    pts = []
    for x in np.arange(-1.6, 1.61, spacing):
        for y in np.arange(-1.6, 1.61, spacing * 0.92):
            pts.append((x + g.uniform(-0.38, 0.38) * spacing, y + g.uniform(-0.38, 0.38) * spacing))
    vor = Voronoi(np.array(pts))
    for pi, ri in enumerate(vor.point_region):
        reg = vor.regions[ri]
        if not reg or -1 in reg:
            continue
        poly = [tuple(vor.vertices[k]) for k in reg]
        poly = clip_square(poly, area)
        if len(poly) < 3:
            continue
        ctr = np.mean(np.array(poly), 0)
        if not inside(*ctr):
            continue
        sh = []
        for q in poly:
            q = np.array(q)
            d = q - ctr
            L = np.linalg.norm(d)
            q = q - d / max(L, 1e-6) * min(gap, L * 0.45)
            for _ in range(12):
                if inside(*q):
                    break
                q = ctr + (q - ctr) * 0.85
            sh.append(q)
        if np.ptp(np.array(sh)[:, 0]) < 0.06 or np.ptp(np.array(sh)[:, 1]) < 0.06:
            continue
        h = g.uniform(0.028, 0.05)
        col = ['path', 'path', 'path_d', 'path_l', 'stone_d'][int(g.integers(5))]
        if g.random() < 0.1:
            col = 'moss_d'
        P3 = [[q[0], q[1], -0.02] for q in sh] + [[ctr[0] + (q[0] - ctr[0]) * 0.9, ctr[1] + (q[1] - ctr[1]) * 0.9, h] for q in sh]
        B.hull('stones', P3, by_normal(col, 'path_d' if col != 'path_d' else 'stone_w'), ST)


def tile_path(kind):
    B = Builder()
    inside = band(kind)
    seed = {'Straight': 41, 'End': 42, 'Corner': 43, 'T': 44, 'Cross': 45, 'Plaza': 46}[kind]
    grow = lambda x, y: any(inside(x + dx, y + dy) for dx, dy in ((0, 0), (0.09, 0), (-0.09, 0), (0, 0.09), (0, -0.09)))
    ground_grid(B, 'ground', lin(9), lin(9), grass_col(grow, 0.15) if kind != 'Plaza' else (lambda x, y, g: 'soil_d'), seed=seed, zn=0.012)
    flagstones(B, inside, seed)
    if kind != 'Plaza':
        scatter_details(B, seed, 4, 4, 2, avoid=lambda x, y: grow(x, y) or any(inside(x + dx, y) for dx in (-0.2, 0.2)))
    return B, {}


# ------------------------------------------------------------------ fences and walls (2 m along X, centred)
def fence_bars(B, xs, z0, z1, broken=None, seed=0):
    g = np.random.default_rng(seed)
    for k, x in enumerate(xs):
        if broken and k in broken.get('missing', ()):
            continue
        top = z1 + (0.06 if k % 2 == 0 else 0.0)
        if broken and k in broken.get('bent', {}):
            ang = broken['bent'][k]
            knee = z0 + (top - z0) * 0.45
            tip = np.array([x + math.sin(ang[0]) * 0.5, math.sin(ang[1]) * 0.6, knee + 0.62])
            tube(B, 'bars', [[x, 0, z0], [x, 0, knee], tip], [0.016, 0.016, 0.016], 'iron', n=4, p=6)
            d = norm(tip - np.array([x, 0, knee]))
            B.hull('tips', [tip + d * 0.11] + [tip + np.cross(d, v) * 0.035 for v in (X, Y, -X, -Y)], 'iron_l', ST)
            continue
        cbox(B, 'bars', (x, 0, (z0 + top) / 2), (0.03, 0.03, top - z0), 'iron')
        t = np.array([x, 0, top])
        B.hull('tips', [t + [0, 0, 0.13], t + [0.035, 0, 0], t + [-0.035, 0, 0], t + [0, 0.035, 0], t + [0, -0.035, 0], t + [0, 0, -0.02]],
               'iron_l', ST)


def fence_iron(broken=False):
    B = Builder()
    cbox(B, 'curb', (0, 0, 0.14), (2.0, 0.32, 0.28), by_normal('stone_l', 'stone_d'), ch=0.03)
    cbox(B, 'curb', (0, 0, 0.3), (2.0, 0.26, 0.06), 'stone', ch=0.015)
    xs = list(np.arange(-0.9, 0.91, 0.15))
    if broken:
        fence_bars(B, xs, 0.32, 1.62, {'missing': [7, 8], 'bent': {5: (0.25, -0.5), 9: (-0.15, 0.35), 10: (-0.1, 0.5)}}, seed=3)
        for z in (0.55, 1.45):
            tube(B, 'rails', [[-1.0, 0, z], [-0.25, 0, z], [0.05, -0.12, z - 0.18]], [0.022] * 3, 'iron', n=4, p=6)
            tube(B, 'rails', [[1.0, 0, z], [0.45, 0, z], [0.3, 0.1, z - 0.3]], [0.022] * 3, 'iron', n=4, p=6)
        for k in range(4):
            g = np.random.default_rng(k)
            pebble(B, 'rubble', (g.uniform(-0.3, 0.4), g.uniform(-0.5, -0.25), 0), g.uniform(0.05, 0.09), 'stone_d', seed=k)
    else:
        fence_bars(B, xs, 0.32, 1.62)
        for z in (0.55, 1.45):
            cbox(B, 'rails', (0, 0, z), (2.0, 0.045, 0.045), 'iron', ch=0.008)
        for x in (-0.675, -0.225, 0.225, 0.675):
            pts = [[x + 0.075 * math.cos(a), 0, 1.3 + 0.075 * math.sin(a)] for a in np.linspace(0, 2 * math.pi, 9)]
            tube(B, 'scrolls', pts, [0.012] * 9, 'iron_l', n=4, p=6)
    return B, {}


def pillar(skull_top=False, h=2.05):
    B = Builder()
    cbox(B, 'pillar', (0, 0, 0.13), (0.56, 0.56, 0.26), by_normal('moss', 'stone_d'), ch=0.04)
    cbox(B, 'pillar', (0, 0, 0.26 + (h - 0.55) / 2), (0.44, 0.44, h - 0.55), 'stone', ch=0.03)
    for z in (0.75, 1.35):
        cbox(B, 'pillar', (0, 0, z), (0.46, 0.46, 0.05), 'stone_d', ch=0.01)
    cbox(B, 'pillar', (0, 0, h - 0.22), (0.56, 0.56, 0.12), 'stone_l', ch=0.03)
    cbox(B, 'pillar', (0, 0, h - 0.11), (0.5, 0.5, 0.1), 'stone', ch=0.02)
    hit = cast_front(B, ['pillar'], 0.0, 1.05)
    crack(B, 'detail', ['pillar'], hit, [(0.12, 0.25), (0.05, 0.1), (0.08, -0.05), (-0.02, -0.18)])
    hit = cast_front(B, ['pillar'], -0.1, 0.42)
    B.decal('detail', ['pillar'], hit, blob(0.09, 7, 5), 'moss', offset=0.002)
    if skull_top:
        skull(B, 'skull', (0, -0.02, h + 0.08), 1.55, col='stone_l', eyes='glow_green')
    else:
        B.hull('pillar', [[x, y, h - 0.06] for x in (-0.2, 0.2) for y in (-0.2, 0.2)] + [[0, 0, h + 0.3]], 'stone_l', ST)
    return B, {'lights': [{'pos': [0, -0.15, h + 0.1], 'color': '#7dffa8', 'range': 2.5}]} if skull_top else {}


def wall_stone(broken=False, seed=60):
    B = Builder()
    g = np.random.default_rng(seed + (7 if broken else 0))
    rows = [0.0, 0.3, 0.58, 0.84]
    for ri in range(3):
        z0, z1 = rows[ri], rows[ri + 1]
        x = -1.0 + (0.18 if ri % 2 else 0.0) * g.uniform(0.5, 1)
        while x < 1.0 - 0.05:
            L = min(g.uniform(0.32, 0.55), 1.0 - x)
            if L < 0.12:
                break
            if broken and ri >= 3 - (1 if x < 0.0 else 2) and x > -0.35:
                x += L
                continue
            cx = x + L / 2
            cbox(B, 'wall', (cx, g.uniform(-0.02, 0.02), (z0 + z1) / 2), (L - 0.02, 0.46 - g.uniform(0, 0.05), z1 - z0 - 0.015),
                 speckle(['stone', 'stone_d', 'stone', 'sand_d'], int(g.integers(1e6))), R=rz(g.uniform(-0.03, 0.03)), ch=0.03, jit=0.012,
                 seed=int(g.integers(1e6)))
            x += L
    xcap = -1.0
    while xcap < 1.0 - 0.05:
        L = min(g.uniform(0.4, 0.6), 1.0 - xcap)
        if broken and xcap > -0.4:
            break
        cbox(B, 'cap', (xcap + L / 2, 0, 0.9), (L - 0.02, 0.54, 0.1), by_normal('moss' if g.random() < 0.4 else 'stone_l', 'stone_d'), ch=0.025)
        xcap += L
    if broken:
        for k in range(9):
            r = g.uniform(0.08, 0.17)
            cbox(B, 'rubble', (g.uniform(-0.2, 0.95), g.uniform(-0.55, 0.4), r * 0.4), (r * 2, r * 1.6, r * 1.1), speckle(['stone', 'stone_d'], k),
                 R=rz(g.uniform(0, 3)) @ rx(g.uniform(-0.3, 0.3)), ch=0.02, jit=0.02, seed=k)
    hit = cast_front(B, ['wall'], -0.6, 0.35)
    B.decal('detail', ['wall'], hit, blob(0.12, 7, 8), 'moss', offset=0.002)
    return B, {}


def gate():
    """4 m gate: two skull pillars, iron leaves (left closed, right ajar), spiked arch."""
    B = Builder()
    for sx in (-1, 1):
        x = sx * 1.72
        cbox(B, 'pillar', (x, 0, 0.16), (0.74, 0.74, 0.32), by_normal('moss', 'stone_d'), ch=0.05)
        cbox(B, 'pillar', (x, 0, 1.55), (0.6, 0.6, 2.5), 'stone', ch=0.04)
        for z in (0.9, 1.9):
            cbox(B, 'pillar', (x, 0, z), (0.62, 0.62, 0.06), 'stone_d', ch=0.012)
        cbox(B, 'pillar', (x, 0, 2.86), (0.74, 0.74, 0.14), 'stone_l', ch=0.035)
        cbox(B, 'pillar', (x, 0, 2.98), (0.64, 0.64, 0.1), 'stone', ch=0.02)
        skull(B, 'skull%d' % sx, (x, -0.03, 3.16), 2.0, col='stone_l', eyes='glow_green')
        hit = cast_front(B, ['pillar'], x - sx * 0.12, 1.3)
        crack(B, 'detail', ['pillar'], hit, [(0.0, 0.35), (0.06, 0.12), (-0.02, -0.05), (0.05, -0.3)])
    for sx, ang in ((-1, 0.0), (1, -0.62)):
        hinge = np.array([sx * 1.4, 0.0, 0.0])
        R = rz(sx * ang)
        loc = lambda p: place([p], R, hinge)[0]
        xs = [sx * -(0.08 + 0.13 * k) for k in range(11)]
        for k, x in enumerate(xs):
            top = 2.05 + 0.12 * math.sin(math.pi * k / 10) + (0.05 if k % 2 else 0)
            a, b = loc([x, 0, 0.12]), loc([x, 0, top])
            tube(B, 'leaf', [a, b], [0.017, 0.017], 'iron', n=4, p=6)
            B.hull('tips', [b + [0, 0, 0.14], b + [0.035, 0, 0], b - [0.035, 0, 0], b + [0, 0.035, 0], b - [0, 0.035, 0], b - [0, 0, 0.02]], 'iron_l', ST)
        for z in (0.22, 1.0, 1.9):
            tube(B, 'leaf', [loc([0, 0, z]), loc([sx * -1.36, 0, z])], [0.025, 0.025], 'iron', n=4, p=6)
        tube(B, 'leaf', [loc([0, 0, 0.22]), loc([sx * -1.36, 0, 1.9])], [0.018, 0.018], 'iron', n=4, p=6)
        tube(B, 'leaf', [loc([0, 0, 0.05]), loc([0, 0, 2.15])], [0.035, 0.035], 'iron_l', n=6)
    arc = [[1.42 * math.cos(a), 0, 2.85 + 0.55 * math.sin(a)] for a in np.linspace(0, math.pi, 11)]
    tube(B, 'arch', arc, [0.035] * 11, 'iron', n=4, p=6)
    arc2 = [[1.42 * math.cos(a), 0, 2.72 + 0.4 * math.sin(a)] for a in np.linspace(0.12, math.pi - 0.12, 9)]
    tube(B, 'arch', arc2, [0.025] * 9, 'iron', n=4, p=6)
    for a in np.linspace(0.25, math.pi - 0.25, 7):
        p = np.array([1.42 * math.cos(a), 0, 2.85 + 0.55 * math.sin(a)])
        d = norm(np.array([math.cos(a), 0, math.sin(a)]))
        B.hull('tips', [p + d * 0.2] + [p + np.cross(d, v) * 0.03 for v in (Y, -Y)] + [p + Y * 0.03 * 0 + np.cross(d, Y) * 0.0 + [0, 0.03, 0], p - [0, 0.03, 0]], 'iron_l', ST)
    skull(B, 'skullA', (0, -0.04, 3.38), 1.2, col='bone', eyes='dark')
    return B, {'lights': [{'pos': [sx * 1.72, -0.2, 3.2], 'color': '#7dffa8', 'range': 3.0} for sx in (-1, 1)]}


# ------------------------------------------------------------------ headstones and graves (front toward -Y)
def arch_prof(hw, z0, zr, n=8, pointed=False):
    pts = [(-hw, z0), (hw, z0)]
    for a in np.linspace(0, math.pi, n):
        if pointed:
            k = math.sin(a)
            pts.append((hw * math.cos(a), zr + hw * 1.25 * k ** 0.85))
        else:
            pts.append((hw * math.cos(a), zr + hw * math.sin(a)))
    return pts


def base_slab(B, w=0.8, d=0.42, h=0.12, col='stone_d'):
    cbox(B, 'base', (0, 0, h / 2 - 0.02), (w, d, h + 0.04), by_normal('moss_d', col), ch=0.025)


def engrave(B, targets, z, cross=True, lines=3, w=0.3):
    hit = cast_front(B, targets, 0.0, z)
    if hit is None:
        return
    if cross:
        c = [(-0.018, 0.0), (-0.018, 0.08), (0.018, 0.08), (0.018, 0.0), (0.06, 0.0), (0.06, -0.035), (0.018, -0.035), (0.018, -0.12),
             (-0.018, -0.12), (-0.018, -0.035), (-0.06, -0.035), (-0.06, 0.0)]
        B.decal('detail', targets, hit, c, 'stone_w', offset=0.0015, fan=False)
    for k in range(lines):
        h2 = cast_front(B, targets, 0.0, z - 0.2 - 0.065 * k)
        if h2 is not None:
            ww = w * (1.0 if k == 0 else 0.75 - 0.1 * k)
            B.decal('detail', targets, h2, [(-ww / 2, -0.012), (ww / 2, -0.012), (ww / 2, 0.012), (-ww / 2, 0.012)], 'stone_w', offset=0.0015, fan=False)


def moss_patch(B, targets, x, z, r, seed):
    hit = cast_front(B, targets, x, z)
    if hit is not None:
        B.decal('detail', targets, hit, blob(r, 7, seed, 0.35), 'moss', offset=0.0022)


def headstone_round():
    B = Builder()
    base_slab(B)
    R = rx(math.radians(-5)) @ rz(math.radians(4))
    prism(B, 'slab', arch_prof(0.28, 0.06, 0.72, 9), -0.08, 0.08, by_normal('stone_l', 'stone'), R=R, ch=0.02)
    engrave(B, ['slab'], 0.74)
    moss_patch(B, ['slab'], -0.14, 0.2, 0.08, 1)
    moss_patch(B, ['slab'], 0.18, 0.14, 0.06, 2)
    hit = cast_front(B, ['slab'], 0.15, 0.85)
    crack(B, 'detail', ['slab'], hit, [(0.08, 0.1), (0.02, 0.0), (0.05, -0.08), (-0.02, -0.16)])
    return B, {}


def headstone_cross():
    B = Builder()
    cbox(B, 'base', (0, 0, 0.08), (0.7, 0.5, 0.16), by_normal('moss', 'stone_d'), ch=0.03)
    cbox(B, 'base', (0, 0, 0.22), (0.46, 0.34, 0.14), 'stone', ch=0.025)
    R = rx(math.radians(4)) @ rz(math.radians(-6))
    T = lambda p: place([p], R)[0]
    cbox(B, 'cross', T((0, 0, 0.92)), (0.16, 0.14, 1.32), 'stone_l', R=R, ch=0.02)
    cbox(B, 'cross', T((0, 0, 1.18)), (0.68, 0.14, 0.15), 'stone_l', R=R, ch=0.02)
    for k in range(12):
        a0, a1 = 2 * math.pi * k / 12, 2 * math.pi * (k + 1) / 12
        pts = []
        for a in (a0, a1):
            for rr in (0.19, 0.26):
                for yy in (-0.05, 0.05):
                    pts.append(T((rr * math.cos(a), yy, 1.18 + rr * math.sin(a))))
        B.hull('ring', pts, by_normal('stone_l', 'stone'), ST)
    moss_patch(B, ['cross'], -0.03, 0.55, 0.05, 4)
    hit = cast_front(B, ['base'], 0.0, 0.22)
    if hit is not None:
        B.decal('detail', ['base'], hit, [(-0.14, -0.012), (0.14, -0.012), (0.14, 0.012), (-0.14, 0.012)], 'stone_w', offset=0.0015, fan=False)
    return B, {}


def headstone_broken():
    B = Builder()
    base_slab(B, 0.84, 0.44)
    prof = arch_prof(0.3, 0.06, 0.66, 9)
    a, b = 0.62, -0.55          # break line z = a + b * x (top-right gone)
    cut = []
    P = prof[:2] + sorted(prof[2:], key=lambda q: -math.atan2(q[1] - 0.66, q[0]))
    poly = [(-0.3, 0.06), (0.3, 0.06)] + [(0.3 * math.cos(t), 0.66 + 0.3 * math.sin(t)) for t in np.linspace(0, math.pi, 9)]
    for q in poly:
        if q[1] <= a + b * q[0] + 0.0001 or q[1] < 0.5:
            cut.append(q)
    cut += [(0.3, a + b * 0.3), (-0.05, a + b * -0.05 + 0.02), (0.12, a + b * 0.12 - 0.03)]
    R = rx(math.radians(-9)) @ rz(math.radians(-7))
    prism(B, 'slab', cut, -0.085, 0.085, by_normal('stone_d', 'stone'), R=R, ch=0.02)
    engrave(B, ['slab'], 0.62, cross=False, lines=3)
    hit = cast_front(B, ['slab'], -0.05, 0.5)
    crack(B, 'detail', ['slab'], hit, [(0.1, 0.22), (0.02, 0.1), (0.06, -0.02), (-0.04, -0.14), (0.0, -0.32)], 0.014)
    crack(B, 'detail', ['slab'], hit, [(0.02, 0.1), (-0.12, 0.05), (-0.18, 0.12)], 0.01)
    moss_patch(B, ['slab'], -0.12, 0.25, 0.09, 6)
    chunk = [(0.0, 0.0), (0.22, 0.02), (0.28, 0.16), (0.12, 0.24), (0.02, 0.14)]
    prism(B, 'chunk', chunk, -0.07, 0.07, by_normal('stone_d', 'stone'), R=ry(1.35) @ rz(0.4), t=(0.48, -0.32, 0.075))
    pebble(B, 'chunk', (0.34, -0.12, 0), 0.05, 'stone_d', seed=3)
    return B, {}


def headstone_slab():
    B = Builder()
    prof = [(-0.33, 0.0), (0.33, 0.0), (0.33, 0.78), (0.25, 0.86), (-0.25, 0.86), (-0.33, 0.78)]
    R = rx(math.radians(-15)) @ rz(math.radians(9))
    prism(B, 'slab', prof, -0.07, 0.07, by_normal('moss', 'sand'), R=R, t=(0, 0, -0.07), ch=0.02)
    engrave(B, ['slab'], 0.66, cross=True, lines=2, w=0.36)
    moss_patch(B, ['slab'], 0.2, 0.15, 0.1, 9)
    hit = cast_front(B, ['slab'], 0.18, 0.55)
    crack(B, 'detail', ['slab'], hit, [(0.12, 0.2), (0.05, 0.08), (0.08, -0.06)], 0.012, 'sand_d')
    for k, (x, y) in enumerate(((-0.3, -0.2), (0.32, -0.15), (0.0, -0.28))):
        pebble(B, 'dirt', (x, y, 0), 0.07, 'soil', seed=20 + k)
    return B, {}


def obelisk():
    B = Builder()
    cbox(B, 'base', (0, 0, 0.12), (0.7, 0.7, 0.24), by_normal('moss', 'sand_d'), ch=0.03)
    cbox(B, 'base', (0, 0, 0.33), (0.54, 0.54, 0.18), 'sand', ch=0.03)
    cbox(B, 'shaft', (0, 0, 0.42 + 0.8), (0.36, 0.36, 1.6), by_normal('sand', 'sand'), taper=0.7, ch=0.02)
    B.hull('shaft', [[x, y, 2.02] for x in (-0.13, 0.13) for y in (-0.13, 0.13)] + [[0, 0, 2.3]], 'sand_d', ST)
    hit = cast_front(B, ['base'], 0.0, 0.34)
    if hit is not None:
        B.decal('detail', ['base'], hit, [(-0.17, -0.06), (0.17, -0.06), (0.17, 0.06), (-0.17, 0.06)], 'stone_w', offset=0.002, fan=False)
    hit = cast_front(B, ['shaft'], 0.0, 1.3)
    crack(B, 'detail', ['shaft'], hit, [(0.05, 0.4), (-0.02, 0.2), (0.03, 0.0), (-0.04, -0.2)], 0.011, 'sand_d')
    moss_patch(B, ['shaft'], -0.05, 0.6, 0.07, 11)
    return B, {}


def cross_wood():
    B = Builder()
    R = rx(math.radians(-6)) @ ry(math.radians(10))
    T = lambda p: place([p], R)[0]
    cbox(B, 'wood', T((0, 0, 0.5)), (0.1, 0.07, 1.12), by_normal('wood_l', 'wood_g'), R=R, ch=0.012, jit=0.006, seed=1)
    cbox(B, 'wood', T((0, -0.06, 0.78)), (0.58, 0.06, 0.09), by_normal('wood_l', 'wood_g'), R=R @ ry(0.12), ch=0.012, jit=0.006, seed=2)
    for dx in (-0.06, 0.06):
        tube(B, 'rope', [T((dx, -0.11, 0.73)), T((dx, -0.11, 0.83))], [0.012, 0.012], 'rope', n=4)
    ground = [[x, y, 0] for x, y in blob(0.3, 8, 4, 0.2)]
    B.hull('dirt', ground + [[0, 0, 0.09], [0.1, 0.05, 0.07]], 'soil', ST)
    return B, {}


def mound_points(a, b, h, n=7, m=11, shrink=1.0):
    pts = []
    for i in range(n):
        for j in range(m):
            x = -a + 2 * a * i / (n - 1)
            y = -b + 2 * b * j / (m - 1)
            r2 = (x / a) ** 2 + (y / b) ** 2
            if r2 <= 1.0001:
                pts.append([x, y, h * math.sqrt(max(0.0, 1 - r2))])
    return np.array(pts)


def grave_mound():
    B = Builder()
    g = np.random.default_rng(71)
    P = mound_points(0.44, 0.9, 0.2)
    P[:, 2] += np.where(P[:, 2] > 0.02, g.uniform(-0.025, 0.025, len(P)), 0)
    P[:, :2] += g.uniform(-0.03, 0.03, (len(P), 2))
    B.hull('mound', P, speckle(['soil', 'soil_l', 'soil', 'soil_d'], 3), ST)
    for k, (x, y) in enumerate(((-0.12, 0.55), (0.1, 0.62), (0.18, -0.4))):
        z = 0.2 * math.sqrt(max(0, 1 - (x / 0.44) ** 2 - (y / 0.9) ** 2)) - 0.01
        for s in range(3):
            a = g.uniform(0, 2 * math.pi)
            top = np.array([x + 0.05 * math.cos(a), y + 0.05 * math.sin(a), z + g.uniform(0.12, 0.2)])
            tube(B, 'flowers', [[x, y, z], top], [0.006, 0.006], 'moss_d', n=3)
            gomo(B, 'flowers', top + [0.02, 0, -0.03], (0.03, 0.03, 0.025), 'flower' if s else 'flower_y', ST, seed=k * 3 + s, jitter=0.2)
    for k in range(6):
        a = 2 * math.pi * k / 6 + 0.3
        grass_tuft(B, 'tufts', (0.5 * math.cos(a), 0.98 * math.sin(a), 0), 0.8, 'grass_dry', seed=k)
    return B, {}


def tomb_ledger():
    B = Builder()
    cbox(B, 'frame', (0, 0, 0.09), (1.15, 2.15, 0.18), by_normal('stone_d', 'stone_d'), ch=0.03)
    cbox(B, 'lid', (0, 0, 0.28), (1.02, 2.0, 0.2), by_normal('stone_l', 'stone'), ch=0.04, jit=0.006, seed=2)
    hit = B.cast(['lid'], np.array([0, 0.2, 1.0]), -Z)
    if hit is not None:
        cr = [(-0.03, 0.4), (0.03, 0.4), (0.03, 0.12), (0.22, 0.12), (0.22, 0.06), (0.03, 0.06), (0.03, -0.45), (-0.03, -0.45),
              (-0.03, 0.06), (-0.22, 0.06), (-0.22, 0.12), (-0.03, 0.12)]
        B.decal('detail', ['lid'], hit, cr, 'stone_w', offset=0.002, up=Y, fan=False)
        crack(B, 'detail', ['lid'], hit, [(0.35, -0.6), (0.2, -0.4), (0.26, -0.15), (0.1, 0.05)], 0.014)
        B.decal('detail', ['lid'], (hit[0] + np.array([-0.3, -0.7, 0]), hit[1], hit[2]), blob(0.14, 7, 3), 'moss', offset=0.0025, up=Y)
    cbox(B, 'head', (0, 0.95, 0.55), (0.62, 0.16, 0.76), by_normal('stone_l', 'stone'), ch=0.03)
    prism(B, 'head', arch_prof(0.31, 0.9, 0.9, 7), -0.08, 0.08, 'stone', t=(0, 0.95, 0.0), ch=0.015)
    candle(B, 'candles', (0.36, -0.82, 0.38), 0.12, seed=1)
    candle(B, 'candles', (0.28, -0.88, 0.38), 0.08, seed=2)
    return B, {'lights': [{'pos': [0.32, -0.85, 0.6], 'color': '#ffb24a', 'range': 2.0}]}



# ------------------------------------------------------------------ graves with a pit (full 2 x 2 tiles)
PIT_X, PIT_Y, PIT_D = 0.34, 0.80, 1.4
RISE_OUT = 1.05        # the skeleton climbs out toward -Y and ends this far in front of the pit centre


def pit_tile(B, seed, glow=False, w=ST):
    xs = [-1.0, -0.68, -PIT_X, 0.0, PIT_X, 0.68, 1.0]
    ys = [-1.0, -PIT_Y, -0.4, 0.0, 0.4, PIT_Y, 1.0]
    inpit = lambda x, y: abs(x) < PIT_X - 1e-6 and abs(y) < PIT_Y - 1e-6
    onrim = lambda x, y: abs(x) <= PIT_X + 1e-6 and abs(y) <= PIT_Y + 1e-6
    ground_grid(B, 'ground', xs, ys, grass_col(lambda x, y: abs(x) < PIT_X + 0.3 and abs(y) < PIT_Y + 0.22, 0.2), seed=seed,
                hole=inpit, fixed=onrim, w=w)
    cor = [(-PIT_X, -PIT_Y), (PIT_X, -PIT_Y), (PIT_X, PIT_Y), (-PIT_X, PIT_Y)]
    zs = [0.0, -0.32, -0.85, -PIT_D]
    cols = ['soil', 'soil_d', 'pit']
    for k in range(4):
        (x0, y0), (x1, y1) = cor[k], cor[(k + 1) % 4]
        for zi in range(3):
            q = [B.v([x0, y0, zs[zi]], w(0)), B.v([x1, y1, zs[zi]], w(0)), B.v([x1, y1, zs[zi + 1]], w(0)), B.v([x0, y0, zs[zi + 1]], w(0))]
            P = np.array([B.V[j] for j in q])
            n = np.cross(P[1] - P[0], P[2] - P[0])
            B.f(q if np.dot(n, -P.mean(0) * np.array([1, 1, 0])) > 0 else q[::-1], cols[zi], 'pit')
    q = [B.v([x, y, -PIT_D], w(0)) for x, y in cor]
    B.f(q, 'pit', 'pit')
    if glow:
        q = [B.v([x * 0.8, y * 0.85, -PIT_D + 0.03], w(0)) for x, y in blob(0.3, 9, seed, 0.25)]
        ids = [B.v([x * 0.8 * 0.95, y * 0.95, -PIT_D + 0.03], w(0)) for x, y in [(0, 0)]]
        for j in range(len(q)):
            B.f([q[j], q[(j + 1) % len(q)], ids[0]], 'glow_green', 'glow')


def dirt_pile(B, part, c, a, b, h, seed, w=ST):
    g = np.random.default_rng(seed)
    P = mound_points(a, b, h, 7, 9)
    P[:, 2] += np.where(P[:, 2] > 0.03, g.uniform(-0.04, 0.05, len(P)), 0)
    P[:, :2] += g.uniform(-0.04, 0.04, (len(P), 2))
    B.hull(part, P + np.asarray(c, float), speckle(['soil', 'soil_l', 'soil_d', 'soil'], seed), w)


def shovel(B, part, base, tilt=0.35, yaw=0.4):
    R = rz(yaw) @ ry(tilt)
    T = lambda p: place([p], R, base)[0]
    tube(B, part, [T((0, 0, 0.18)), T((0, 0, 1.15))], [0.022, 0.02], 'wood_g', n=5)
    tube(B, part, [T((-0.09, 0, 1.2)), T((0.09, 0, 1.2))], [0.02, 0.02], 'wood_g', n=5)
    tube(B, part, [T((-0.06, 0, 1.12)), T((-0.09, 0, 1.2))], [0.014, 0.014], 'wood_g', n=4)
    tube(B, part, [T((0.06, 0, 1.12)), T((0.09, 0, 1.2))], [0.014, 0.014], 'wood_g', n=4)
    blade = [(-0.13, -0.12), (0.13, -0.12), (0.12, 0.12), (0.05, 0.2), (-0.05, 0.2), (-0.12, 0.12)]
    pts = [T((x, s * 0.012 - abs(x) * 0.12, z + 0.05)) for x, z in blade for s in (-1, 1)]
    B.hull(part, pts, by_normal('iron_l', 'iron'), ST)


def grave_open():
    B = Builder()
    pit_tile(B, 81)
    dirt_pile(B, 'pile', (0.72, 0.05, 0), 0.26, 0.78, 0.42, 5)
    dirt_pile(B, 'pile', (-0.55, -0.55, 0), 0.18, 0.22, 0.12, 6)
    shovel(B, 'shovel', np.array([0.74, -0.25, 0.2]), tilt=0.42, yaw=0.5)
    B2 = cross_wood()[0]
    for f, c, p in zip(B2.F, B2.C, B2.P):
        ids = [B.v(B2.V[i] + np.array([0.0, 0.9, 0.0]), ST(0)) for i in f]
        B.f(ids, c, 'cross')
    scatter_details(B, 81, 3, 6, 3, avoid=lambda x, y: abs(x) < PIT_X + 0.1 and abs(y) < PIT_Y + 0.1)
    return B, {}


def ease(u):
    u = min(1.0, max(0.0, u))
    return u * u * (3 - 2 * u)


def mat2quat(R):
    R = np.asarray(R, float)
    tr = R[0, 0] + R[1, 1] + R[2, 2]
    if tr > 0:
        s = math.sqrt(tr + 1.0) * 2
        q = ((0.25 * s), (R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s)
    elif R[0, 0] > R[1, 1] and R[0, 0] > R[2, 2]:
        s = math.sqrt(1.0 + R[0, 0] - R[1, 1] - R[2, 2]) * 2
        q = ((R[2, 1] - R[1, 2]) / s, 0.25 * s, (R[0, 1] + R[1, 0]) / s, (R[0, 2] + R[2, 0]) / s)
    elif R[1, 1] > R[2, 2]:
        s = math.sqrt(1.0 + R[1, 1] - R[0, 0] - R[2, 2]) * 2
        q = ((R[0, 2] - R[2, 0]) / s, (R[0, 1] + R[1, 0]) / s, 0.25 * s, (R[1, 2] + R[2, 1]) / s)
    else:
        s = math.sqrt(1.0 + R[2, 2] - R[0, 0] - R[1, 1]) * 2
        q = ((R[1, 0] - R[0, 1]) / s, (R[0, 2] + R[2, 0]) / s, (R[1, 2] + R[2, 1]) / s, 0.25 * s)
    q = np.array(q)
    return tuple(q / np.linalg.norm(q))


def quat2mat(q):
    w, x, y, z = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def axis_angle(axis, ang):
    a = norm(np.asarray(axis, float))
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + math.sin(ang) * K + (1 - math.cos(ang)) * K @ K


def slerp_R(R0, R1, u):
    q0, q1 = np.array(mat2quat(R0)), np.array(mat2quat(R1))
    d = float(np.dot(q0, q1))
    if d < 0:
        q1, d = -q1, -d
    if d > 0.9995:
        q = q0 + (q1 - q0) * u
    else:
        th = math.acos(d)
        q = (math.sin((1 - u) * th) * q0 + math.sin(u * th) * q1) / math.sin(th)
    return quat2mat(q / np.linalg.norm(q))


def chunk_flight(Vrel, c0, v0, omega_axis, omega, t_b, seed, pit_free=True):
    """Ballistic path of a rigid chunk released at t_b; lands, tips onto its flattest face and settles.
    Returns fn(t) -> (offset from rest centroid, R)."""
    from scipy.spatial import ConvexHull
    hull = ConvexHull(Vrel)
    g = 9.8
    dt = 1 / 240.0
    p, v, t = np.array(c0, float), np.array(v0, float), 0.0
    R = np.eye(3)
    path = [(0.0, p.copy(), R.copy())]
    landed = None
    while t < 2.0:
        t += dt
        v[2] -= g * dt
        p = p + v * dt
        R = axis_angle(omega_axis, omega * t)
        low = float((Vrel @ R.T)[:, 2].min())
        if v[2] < 0 and p[2] + low <= 0.0:
            p[2] = -low
            landed = t
            path.append((t, p.copy(), R.copy()))
            break
        path.append((t, p.copy(), R.copy()))
    best, Rbest = None, None
    for simp, eq in zip(hull.simplices, hull.equations):
        n = R @ eq[:3]
        if best is None or n[2] < best:
            best, nb = n[2], n
    ax = np.cross(nb, np.array([0, 0, -1.0]))
    s = np.linalg.norm(ax)
    Ralign = axis_angle(ax / s, math.asin(min(1.0, s))) if s > 1e-6 else np.eye(3)
    if np.dot(nb, [0, 0, -1]) < 0 and s < 1e-6:
        Ralign = axis_angle(X, math.pi)
    Rrest = Ralign @ R
    zrest = -float((Vrel @ Rrest.T)[:, 2].min())
    slide = norm(np.array([v[0], v[1], 0.0])) * 0.08
    prest = np.array([p[0], p[1], zrest]) + slide
    T_settle = 0.28
    times = np.array([q[0] for q in path])

    def fn(tt):
        if tt <= t_b:
            return None
        u = tt - t_b
        if u <= landed:
            k = min(len(times) - 1, int(np.searchsorted(times, u)))
            return path[k][1], path[k][2]
        w = min(1.0, (u - landed) / T_settle)
        Rw = slerp_R(R, Rrest, ease(w))
        pw = p + (prest - p) * ease(w)
        low = float((Vrel @ Rw.T)[:, 2].min())
        pw[2] = max(-low, pw[2]) + 0.05 * math.sin(math.pi * w) * (1 - w)
        return pw, Rw
    return fn


def grave_rise_dirt():
    """Animated tile: the dirt mound shakes, bursts into chunks and the headstone tips back ('Open', 2 s)."""
    B = Builder()
    pre = 'Dirt_'
    wroot = lambda p: {pre + 'Root': 1.0}
    pit_tile(B, 91, glow=True, w=wroot)
    ws = lambda p: {pre + 'Stone': 1.0}
    cbox(B, 'stone', (0, 0.92, 0.04), (0.66, 0.24, 0.1), by_normal('moss_d', 'stone_d'), ch=0.02, w=ws)
    prism(B, 'stone', arch_prof(0.25, 0.06, 0.6, 9), -0.07, 0.07, by_normal('stone_l', 'stone'), t=(0, 0.92, 0), ch=0.02, w=ws)
    hit = B.cast(['stone'], np.array([0.0, -2.0, 0.62]), Y)
    if hit is not None:
        B.decal('detail', ['stone'], hit, [(-0.016, 0.0), (-0.016, 0.07), (0.016, 0.07), (0.016, 0.0), (0.05, 0.0), (0.05, -0.03), (0.016, -0.03),
                                           (0.016, -0.1), (-0.016, -0.1), (-0.016, -0.03), (-0.05, -0.03), (-0.05, 0.0)], 'stone_w', fan=False)
        crack(B, 'detail', ['stone'], hit, [(0.1, 0.1), (0.04, -0.02), (0.08, -0.14)], 0.011)
    g = np.random.default_rng(93)
    a, b, h = 0.44, 0.86, 0.26
    xs, ys = [-a, 0.0, a], [-b, -0.3, 0.3, b]
    bones, chunks = {}, []
    k = 0
    for i in range(2):
        for j in range(3):
            pts = []
            for x in np.linspace(xs[i], xs[i + 1], 5):
                for y in np.linspace(ys[j], ys[j + 1], 6):
                    r2 = (x / a) ** 2 + (y / b) ** 2
                    if r2 > 1.0:
                        continue
                    z = h * math.sqrt(max(0.0, 1 - r2))
                    if 0 < abs(x) < a and abs(y) < b and r2 < 0.85:
                        z *= 1 + g.uniform(-0.12, 0.12)
                    pts += [[x, y, z], [x, y, 0.0]]
            for t in np.linspace(0, 2 * math.pi, 64, endpoint=False):
                x, y = a * math.cos(t), b * math.sin(t)
                if xs[i] - 1e-9 <= x <= xs[i + 1] + 1e-9 and ys[j] - 1e-9 <= y <= ys[j + 1] + 1e-9:
                    pts.append([x, y, 0.0])
            P = np.unique(np.round(np.array(pts), 5), axis=0)
            ctr = P.mean(0)
            P = ctr + (P - ctr) * 0.955
            bn = pre + 'C%d' % k
            head = np.array([ctr[0], ctr[1], 0.06])
            bones[bn] = head
            B.hull('chunk%d' % k, P, speckle(['soil', 'soil_l', 'soil_d', 'soil'], 100 + k), lambda p, bn=bn: {bn: 1.0})
            chunks.append((bn, head, P - head))
            k += 1
    bones[pre + 'Stone'] = np.array([0.0, 0.92, 0.0])
    T_B = 0.85
    flights = {}
    for ci, (bn, head, Vrel) in enumerate(chunks):
        side = 1.0 if head[0] > 0 else -1.0
        d = norm(np.array([side, 0.35 * head[1] / b + g.uniform(-0.2, 0.2), 0.0]))
        if head[1] < -0.2:
            d = norm(np.array([side, 0.15, 0.0]))
        v0 = d * g.uniform(1.15, 1.45) + np.array([0, 0, g.uniform(2.5, 3.1)])
        flights[bn] = (head, chunk_flight(Vrel, head, v0, norm(np.array([-d[1], d[0], g.uniform(-0.3, 0.3)])), g.uniform(6, 9.5), T_B, 200 + ci))
    ph = {bn: g.uniform(0, 6.28, 4) for bn in bones}

    def fn(bn, t):
        if bn == pre + 'Stone':
            amp = ease(t / T_B) * 0.025 if t < T_B else 0.0
            tilt = -math.radians(15) * ease((t - T_B) / 0.16) - math.radians(4) * math.sin(math.pi * min(1, max(0, (t - T_B - 0.12) / 0.3)))
            Rw = rx(tilt + amp * math.sin(2 * math.pi * 13 * t + ph[bn][0])) @ ry(amp * 0.6 * math.sin(2 * math.pi * 11 * t + ph[bn][1]))
            return (0.0, 0.0, -0.035 * ease((t - T_B) / 0.2)), mat2quat(Rw)
        head, fl = flights[bn]
        r = fl(t)
        if r is None:
            amp = ease(t / T_B) ** 1.5
            o = np.array([0.01 * math.sin(2 * math.pi * 11 * t + ph[bn][0]), 0.01 * math.sin(2 * math.pi * 13 * t + ph[bn][1]),
                          0.025 * abs(math.sin(2 * math.pi * 7 * t + ph[bn][2]))]) * amp
            Rw = rx(0.05 * amp * math.sin(2 * math.pi * 9 * t + ph[bn][3])) @ ry(0.05 * amp * math.sin(2 * math.pi * 10 * t + ph[bn][2]))
            return tuple(o), mat2quat(Rw)
        p, Rw = r
        return tuple(p - head), mat2quat(Rw)
    anim = [dict(name='Open', frames=60, fn=fn, events={'burst_s': T_B})]
    return B, {'root': pre + 'Root', 'bones': {k: tuple(v) for k, v in bones.items()}, 'anim': anim, 'pit': [PIT_X * 2, PIT_Y * 2, PIT_D], 'rise_out_m': RISE_OUT,
               'lights': [{'pos': [0, 0, -0.6], 'color': '#7dffa8', 'range': 3.0, 'from_s': T_B}]}


def grave_rise_tomb():
    """Animated tile: a stone ledger over the pit shakes, then is shoved aside onto the ground ('Open', 2 s)."""
    B = Builder()
    pre = 'Tomb_'
    wroot = lambda p: {pre + 'Root': 1.0}
    pit_tile(B, 95, glow=True, w=wroot)
    cw = 0.13
    for (cx, cy, sx, sy) in ((0, -PIT_Y - cw / 2, 2 * PIT_X + 2 * cw, cw), (0, PIT_Y + cw / 2, 2 * PIT_X + 2 * cw, cw),
                             (-PIT_X - cw / 2, 0, cw, 2 * PIT_Y), (PIT_X + cw / 2, 0, cw, 2 * PIT_Y)):
        cbox(B, 'curb', (cx, cy, 0.06), (sx, sy, 0.14), by_normal('stone', 'stone_d'), ch=0.02, w=wroot)
    cbox(B, 'head', (0, PIT_Y + 0.1, 0.18), (0.6, 0.15, 0.2), 'stone_d', ch=0.02, w=wroot)
    prism(B, 'head', arch_prof(0.24, 0.26, 0.62, 7, pointed=True), -0.065, 0.065, by_normal('stone_l', 'stone'), t=(0, PIT_Y + 0.1, 0),
          ch=0.018, w=wroot)
    wl = lambda p: {pre + 'Lid': 1.0}
    LZ = 0.13 + 0.065
    cbox(B, 'lid', (0, 0, LZ), (0.84, 1.76, 0.13), by_normal('stone_l', 'stone'), ch=0.03, jit=0.005, seed=4, w=wl)
    hit = B.cast(['lid'], np.array([0, 0.15, 1.0]), -Z)
    if hit is not None:
        cr = [(-0.025, 0.36), (0.025, 0.36), (0.025, 0.1), (0.17, 0.1), (0.17, 0.05), (0.025, 0.05), (0.025, -0.4), (-0.025, -0.4),
              (-0.025, 0.05), (-0.17, 0.05), (-0.17, 0.1), (-0.025, 0.1)]
        B.decal('detail', ['lid'], hit, cr, 'stone_w', offset=0.002, up=Y, fan=False)
        crack(B, 'detail', ['lid'], hit, [(0.3, -0.75), (0.16, -0.5), (0.22, -0.3), (0.08, -0.12)], 0.013)
        B.decal('detail', ['lid'], (hit[0] + np.array([-0.22, -0.62, 0]), hit[1], hit[2]), blob(0.12, 7, 6), 'moss', offset=0.0025, up=Y)
    head = np.array([0.0, 0.0, LZ])
    T_B = 0.8
    g = np.random.default_rng(97)
    ph = g.uniform(0, 6.28, 6)
    # final rest: left edge on the right curb (z = 0.13), right edge on the grass (z = 0)
    th = math.asin(0.13 / 0.84)
    Rf = rz(0.06) @ ry(th)
    corners = np.array([[sx * 0.42, sy * 0.88, -0.065] for sx in (-1, 1) for sy in (-1, 1)])
    cf = corners @ Rf.T
    xf = PIT_X - 0.04 - cf[:, 0].min()
    zf = 0.13 - float(cf[cf[:, 0] < cf[:, 0].mean(), 2].min())
    fin = np.array([xf, 0.06, zf])
    RIGHT_Z = float(zf + cf[cf[:, 0] > cf[:, 0].mean(), 2].min())

    def fn(bn, t):
        if bn == pre + 'Lid':
            if t < T_B:
                amp = ease(t / T_B) ** 1.3
                o = (0.0, 0.0, 0.018 * amp * abs(math.sin(2 * math.pi * 9 * t + ph[0])))
                Rw = rx(0.02 * amp * math.sin(2 * math.pi * 12 * t + ph[1])) @ ry(0.03 * amp * math.sin(2 * math.pi * 10 * t + ph[2]))
                return o, mat2quat(Rw)
            u = min(1.0, (t - T_B) / 0.42)
            e = 1 - (1 - u) ** 3
            lift = 0.16 * math.sin(math.pi * min(1.0, u * 1.15))
            off = (fin - head) * e + np.array([0, 0, lift])
            Rw = slerp_R(np.eye(3), Rf, e) @ ry(-0.22 * math.sin(math.pi * min(1.0, u * 1.1)))
            if t > T_B + 0.42:
                w = min(1.0, (t - T_B - 0.42) / 0.25)
                off = off + np.array([0, 0, 0.03 * math.sin(math.pi * w) * (1 - w)])
            return tuple(off), mat2quat(Rw)
        return (0.0, 0.0, 0.0), (1.0, 0.0, 0.0, 0.0)
    anim = [dict(name='Open', frames=60, fn=fn, events={'burst_s': T_B})]
    return B, {'root': pre + 'Root', 'bones': {pre + 'Lid': tuple(head)}, 'anim': anim, 'pit': [PIT_X * 2, PIT_Y * 2, PIT_D], 'rise_out_m': RISE_OUT,
               'lights': [{'pos': [0, 0, -0.6], 'color': '#7dffa8', 'range': 3.0, 'from_s': T_B}]}


# ------------------------------------------------------------------ mausoleum
def crypt():
    B = Builder()
    g = np.random.default_rng(301)
    cbox(B, 'base', (0, -0.15, 0.1), (3.7, 4.7, 0.2), by_normal('stone_d', 'stone_d'), ch=0.04)
    cbox(B, 'base', (0, -0.1, 0.275), (3.4, 4.4, 0.15), by_normal('stone', 'stone_d'), ch=0.03)
    cbox(B, 'steps', (0, -2.72, 0.065), (1.9, 0.46, 0.13), by_normal('stone', 'stone_d'), ch=0.025)
    cbox(B, 'steps', (0, -2.6, 0.17), (1.7, 0.28, 0.12), by_normal('stone_l', 'stone_d'), ch=0.02)
    cbox(B, 'wall', (0, 0.35, 0.35 + 1.33), (2.9, 3.3, 2.66), 'stone', ch=0.03)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cbox(B, 'wall', (sx * 1.38, 0.35 + sy * 1.58, 1.68), (0.34, 0.34, 2.66), 'stone_d', ch=0.03)
        x = sx * 1.08
        cbox(B, 'cols', (x, -1.88, 0.42), (0.46, 0.46, 0.14), 'stone_d', ch=0.03)
        ngon(B, 'cols', (x, -1.88, 0.49), 0.17, 2.32, 8, 'stone_l', rot=math.pi / 8)
        cbox(B, 'cols', (x, -1.88, 2.86), (0.48, 0.48, 0.16), 'stone_d', ch=0.03)
        for k in range(3):
            a = 0.3 + 2.1 * k
            hit = B.cast(['cols'], np.array([x + 0.6 * math.cos(a), -1.88 + 0.6 * math.sin(a) - 0.0, 1.0 + 0.45 * k]),
                         np.array([-math.cos(a), -math.sin(a), 0.0]))
            if hit is not None and k == 1:
                crack(B, 'detail', ['cols'], hit, [(0.0, 0.25), (0.03, 0.05), (-0.02, -0.12)], 0.01)
    cbox(B, 'roofbase', (0, -0.08, 3.08), (3.36, 4.5, 0.3), by_normal('stone_d', 'stone'), ch=0.03)
    prism(B, 'gable', [(-1.6, 3.22), (1.6, 3.22), (0.0, 4.02)], -2.3, 2.15, 'stone', ch=0.0)
    for sx in (-1, 1):
        ang = math.atan2(0.86, 1.78)
        L = math.hypot(1.78, 0.86) + 0.08
        c = np.array([sx * 0.89, -0.08, 3.62 + 0.07])
        cbox(B, 'roof', c, (L, 4.7, 0.14), by_normal('roof', 'roof_d', 'roof_d'), R=ry(sx * ang), ch=0.03)
        for k in range(6):
            yy = -2.2 + 0.8 * k + 0.4
            hit = B.cast(['roof'], np.array([sx * 0.9, yy, 6.0]), -Z)
            if hit is not None and k % 2 == 0:
                B.decal('detail', ['roof'], hit, [(-0.7, -0.012), (0.7, -0.012), (0.7, 0.012), (-0.7, 0.012)], 'roof_d', offset=0.002, up=X, fan=False)
    tube(B, 'roof', [[0, -2.42, 4.13], [0, 2.32, 4.13]], [0.07, 0.07], 'roof_d', n=4, p=2)
    hit = B.cast(['gable'], np.array([0, -4, 3.42]), Y)
    if hit is not None:
        B.decal('detail', ['gable'], hit, [(-1.2, -0.16), (1.2, -0.16), (0.0, 0.42)], 'stone_d', offset=0.002, fan=False)
    skull(B, 'skullR', (0, -2.36, 3.47), 2.1, col='stone_l', eyes='dark')
    for sx in (-1, 1):
        for sy in (-2.15, 2.0):
            cbox(B, 'spire', (sx * 1.58, sy, 3.33), (0.24, 0.24, 0.22), 'stone_d', ch=0.02)
            B.hull('spire', [[sx * 1.58 + dx, sy + dy, 3.43] for dx in (-0.09, 0.09) for dy in (-0.09, 0.09)] + [[sx * 1.58, sy, 4.05]], 'stone_l', ST)
    cbox(B, 'cross', (0, -2.3, 4.45), (0.1, 0.1, 0.7), 'stone_l', ch=0.015)
    cbox(B, 'cross', (0, -2.3, 4.55), (0.38, 0.1, 0.09), 'stone_l', ch=0.015)
    # door: dark doorway, ghost glow inside, iron grille, plaque
    cbox(B, 'doorframe', (0, -1.33, 1.42), (1.42, 0.12, 2.16), 'stone_d', ch=0.03)
    cbox(B, 'door', (0, -1.4, 1.36), (1.06, 0.06, 1.98), 'dark')
    hit = B.cast(['door'], np.array([0, -4, 1.2]), Y)
    if hit is not None:
        B.decal('glow', ['door'], hit, [(-0.4, -0.75), (0.4, -0.75), (0.32, 0.55), (0.0, 0.8), (-0.32, 0.55)], 'glow_green', offset=0.002, fan=True)
    for k in range(7):
        x = -0.45 + 0.15 * k
        top = 2.3 + (0.08 if k % 2 else 0)
        if k == 2:
            tube(B, 'grille', [[x, -1.48, 0.36], [x, -1.48, 1.2], [x - 0.12, -1.62, 1.75], [x - 0.08, -1.55, 2.2]], [0.016] * 4, 'iron', n=4, p=6)
            continue
        tube(B, 'grille', [[x, -1.48, 0.36], [x, -1.48, top]], [0.016, 0.016], 'iron', n=4, p=6)
        t = np.array([x, -1.48, top])
        B.hull('grille', [t + [0, 0, 0.1], t + [0.03, 0, 0], t - [0.03, 0, 0], t + [0, 0.03, 0], t - [0, 0.03, 0], t - [0, 0, 0.02]], 'iron_l', ST)
    for z in (0.7, 1.6, 2.15):
        tube(B, 'grille', [[-0.52, -1.48, z], [0.52, -1.48, z]], [0.022, 0.022], 'iron', n=4, p=6)
    tube(B, 'grille', [[0.38, -1.5, 1.25], [0.42, -1.58, 1.1], [0.38, -1.6, 0.95]], [0.012] * 3, 'rust', n=4)
    cbox(B, 'plaque', (0, -1.42, 2.66), (0.9, 0.06, 0.26), 'stone_l', ch=0.015)
    hit = B.cast(['plaque'], np.array([0, -4, 2.66]), Y)
    if hit is not None:
        for k, ww in enumerate((0.6, 0.42)):
            seg_decal(B, 'detail', ['plaque'], hit, (-ww / 2, 0.04 - 0.07 * k), (ww / 2, 0.04 - 0.07 * k), 0.022, 'stone_w')
    for (x, z, r, sd) in ((-1.05, 0.7, 0.16, 1), (1.2, 1.9, 0.12, 2), (-0.8, 2.3, 0.1, 3)):
        hit = B.cast(['wall', 'cols'], np.array([x, -4, z]), Y)
        if hit is not None:
            B.decal('detail', ['wall', 'cols'], hit, blob(r, 7, sd), 'moss', offset=0.002)
    for sxw in (-1, 1):
        hit = B.cast(['wall'], np.array([sxw * 4, 0.6, 1.5]), np.array([-sxw, 0, 0]))
        if hit is not None:
            crack(B, 'detail', ['wall'], hit, [(0.3, 0.6), (0.18, 0.3), (0.25, 0.0), (0.1, -0.3), (0.16, -0.7)], 0.016)
            B.decal('detail', ['wall'], (hit[0] + np.array([0, 0.5, -1.0]), hit[1], hit[2]), blob(0.22, 8, 7), 'moss', offset=0.002)
    lights = [{'pos': [0, -1.8, 1.1], 'color': '#7dffa8', 'range': 4.5}]
    for k, (x, y) in enumerate(((-0.65, -2.62), (-0.52, -2.68), (0.7, -2.6))):
        candle(B, 'candles', (x, y, 0.23), 0.09 + 0.06 * (k % 2), seed=10 + k)
    lights.append({'pos': [-0.6, -2.65, 0.5], 'color': '#ffb24a', 'range': 2.2})
    return B, {'lights': lights, 'footprint': [3.7, 5.2]}


# ------------------------------------------------------------------ weeping angel
def angel():
    B = Builder()
    cbox(B, 'ped', (0, 0, 0.13), (0.95, 0.95, 0.26), by_normal('moss', 'stone_d'), ch=0.04)
    cbox(B, 'ped', (0, 0, 0.26 + 0.42), (0.64, 0.64, 0.84), 'stone', ch=0.03)
    cbox(B, 'ped', (0, 0, 1.16), (0.84, 0.84, 0.14), 'stone_l', ch=0.03)
    hit = cast_front(B, ['ped'], 0, 0.7)
    if hit is not None:
        B.decal('detail', ['ped'], hit, [(-0.2, -0.13), (0.2, -0.13), (0.2, 0.13), (-0.2, 0.13)], 'stone_d', offset=0.002, fan=False)
        crack(B, 'detail', ['ped'], hit, [(0.22, 0.3), (0.1, 0.1), (0.15, -0.1)], 0.01)
    z0 = 1.23
    robe = []
    for z, r, k in ((z0, 0.36, 0.06), (z0 + 0.25, 0.3, 0.05), (z0 + 0.5, 0.24, 0.03), (z0 + 0.72, 0.18, 0.02)):
        for i in range(10):
            a = 2 * math.pi * i / 10
            rr = r * (1 + k * (1 if i % 2 else -1))
            robe.append([rr * math.cos(a), rr * math.sin(a) * 0.85, z])
    B.hull('robe', robe, by_normal('stone_l', 'stone'), ST)
    for i in range(5):
        a = -math.pi / 2 + (i - 2) * 0.42
        p0 = np.array([0.34 * math.cos(a), 0.3 * math.sin(a), z0 + 0.02])
        p1 = np.array([0.19 * math.cos(a), 0.16 * math.sin(a), z0 + 0.7])
        strand(B, 'folds', [p0, (p0 + p1) / 2, p1 + [0, 0, 0.05]], [0.06, 0.045, 0], [0.03, 0.025, 0], 'stone', ST, norm(np.array([math.cos(a), math.sin(a), 0])))
    R = rx(math.radians(14))
    tor = place(icosphere(1) * np.array([0.19, 0.12, 0.25]), R, (0, -0.02, z0 + 0.95))
    B.hull('torso', tor, 'stone', ST)
    head = place(icosphere(1) * np.array([0.1, 0.11, 0.12]), rx(math.radians(30)), (0, -0.13, z0 + 1.21))
    B.hull('head', head, 'stone_l', ST)
    veil = place(icosphere(1) * np.array([0.12, 0.125, 0.1]) + [0, 0.02, 0.04], rx(math.radians(30)), (0, -0.13, z0 + 1.21))
    B.hull('veil', veil, 'stone', ST)
    for sx in (-1, 1):
        sh = np.array([sx * 0.17, 0.0, z0 + 1.08])
        el = np.array([sx * 0.2, -0.2, z0 + 0.9])
        hd = np.array([sx * 0.055, -0.25, z0 + 1.2])
        tube(B, 'arms', [sh, el], [0.055, 0.045], 'stone', n=5)
        tube(B, 'arms', [el, hd], [0.045, 0.038], 'stone', n=5)
        B.hull('hands', place(icosphere(1) * np.array([0.04, 0.025, 0.06]), rz(sx * 0.3), hd + [-sx * 0.015, -0.015, 0.01]), 'stone_l', ST)
        for li, (lz, reach, wd) in enumerate(((z0 + 0.18, 0.5, 0.16), (z0 + 0.45, 0.42, 0.15), (z0 + 0.78, 0.3, 0.13))):
            root = np.array([sx * 0.07, 0.12, z0 + 1.05])
            top = np.array([sx * (0.3 + 0.04 * li), 0.22 + 0.03 * li, z0 + 1.42 - 0.08 * li])
            tip = np.array([sx * (0.24 + 0.05 * li), 0.3 + 0.04 * li, lz])
            pts = []
            for p, w in ((root, wd * 0.6), (top, wd), (tip, 0.02)):
                pts += [p + [0, -w * 0.5, 0], p + [0, w * 0.5, 0], p + [sx * 0.03, 0, 0], p + [-sx * 0.02, 0, 0]]
            B.hull('wings', pts, by_normal('stone_l', 'stone' if li != 1 else 'stone_d'), ST)
    for k, x in enumerate((-0.12, 0.05, 0.16)):
        hit = cast_front(B, ['robe'], x, z0 + 0.45)
        if hit is not None:
            seg_decal(B, 'detail', ['robe'], hit, (0.0, 0.2 - 0.05 * k), (0.01, -0.25), 0.018, 'stone_w')
    return B, {}


# ------------------------------------------------------------------ dead trees, stump, bush, rocks
def dead_tree(seed, H=4.4, pale=False, lean=0.08, n_main=4, face=False):
    B = Builder()
    g = np.random.default_rng(seed)
    col = 'bark_p' if pale else 'bark'
    pts, rads = [], []
    N = 6
    for i in range(N):
        u = i / (N - 1)
        z = u * H * 0.52
        pts.append([lean * z + g.uniform(-0.07, 0.07) * u, g.uniform(-0.06, 0.06) * u, z])
        rads.append(0.34 * (1 - u) ** 1.2 + 0.11 * u + (0.08 if i == 0 else 0))
    tube(B, 'trunk', pts, rads, col, n=7, p=2.4)
    for k in range(5):
        a = 2 * math.pi * k / 5 + g.uniform(-0.3, 0.3)
        d = np.array([math.cos(a), math.sin(a), 0])
        r0 = np.array([0, 0, 0.32]) + d * 0.14
        tube(B, 'roots', [r0, d * 0.5 + [0, 0, 0.14], d * (0.85 + g.uniform(0, 0.25)) + [0, 0, -0.03]], [0.13, 0.08, 0.025], col, n=5, p=2.2)
    top = np.array(pts[-1])

    def branch(p0, d, L, r, depth):
        perp = norm(np.cross(d, [g.uniform(-1, 1), g.uniform(-1, 1), 0.2]))
        p1 = p0 + d * L * 0.5 + perp * L * g.uniform(0.05, 0.16)
        d2 = norm(d + perp * g.uniform(-0.5, 0.5) + np.array([0, 0, g.uniform(-0.15, 0.2)]))
        p2 = p1 + d2 * L * 0.5
        if depth == 0:
            strand(B, 'twigs', [p0, p1, p2], [2 * r, 1.4 * r, 0], [2 * r, 1.4 * r, 0], col, ST, perp)
            return
        tube(B, 'branches', [p0, p1, p2], [r, r * 0.78, r * 0.55], col, n=5, p=2.2)
        for c in range(int(g.integers(2, 4))):
            q = p1 + (p2 - p1) * g.uniform(0.2, 1.0)
            dc = norm(d2 + np.cross(d2, Z) * g.uniform(-1.1, 1.1) + np.array([0, 0, g.uniform(-0.2, 0.35)]))
            branch(q, dc, L * g.uniform(0.45, 0.62), r * 0.55, depth - 1)
    for k in range(n_main):
        a = 2 * math.pi * k / n_main + g.uniform(-0.4, 0.4)
        el = g.uniform(0.35, 0.85)
        d = norm(np.array([math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)]))
        start = top - np.array([0, 0, g.uniform(0, 0.5)]) * (k % 2)
        branch(start, d, H * g.uniform(0.32, 0.42), 0.1, 2)
    if face:
        hit = B.cast(['trunk'], np.array([pts[2][0], -3.0, H * 0.3]), Y)
        if hit is not None:
            for sx in (-1, 1):
                B.decal('detail', ['trunk'], (hit[0] + np.array([sx * 0.07, 0, 0.12]), hit[1], hit[2]), poly_circle(0.045, 6, 0.4, 1.0, 1.4), 'dark', offset=0.004)
            B.decal('detail', ['trunk'], (hit[0] + np.array([0, 0, -0.08]), hit[1], hit[2]),
                    [(-0.08, 0.01), (-0.03, -0.03), (0.0, 0.0), (0.04, -0.04), (0.08, 0.01), (0.0, -0.08)], 'dark', offset=0.004)
    return B, {}


def stump():
    B = Builder()
    g = np.random.default_rng(411)
    ring = lambda r, z, j=0.0: [[r * (1 + g.uniform(-j, j)) * math.cos(a), r * (1 + g.uniform(-j, j)) * math.sin(a), z]
                                for a in np.linspace(0, 2 * math.pi, 9, endpoint=False)]
    B.hull('trunk', ring(0.46, 0.0, 0.08) + ring(0.36, 0.18, 0.06) + ring(0.31, 0.5, 0.03), by_normal('wood_l', 'bark'), ST)
    for k, (a, hgt) in enumerate(((0.2, 0.42), (0.9, 0.2), (1.7, 0.3), (2.6, 0.14), (3.4, 0.5), (4.3, 0.24), (5.2, 0.34), (5.8, 0.12))):
        c = np.array([0.24 * math.cos(a), 0.24 * math.sin(a), 0.47 + hgt / 2])
        cbox(B, 'jag', c, (0.13, 0.08, hgt), by_normal('wood_l', 'bark_p' if k % 2 else 'bark'), R=rz(a + math.pi / 2) @ rx(0.18 * (1 if k % 2 else -1)),
             taper=0.12, jit=0.01, seed=k)
    B.hull('top', [[0.27 * math.cos(a), 0.27 * math.sin(a), z] for a in np.linspace(0, 2 * math.pi, 9, endpoint=False) for z in (0.46, 0.505)],
           by_normal('wood_l', 'bark'), ST)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.4
        d = np.array([math.cos(a), math.sin(a), 0])
        gomo(B, 'roots', d * 0.48 + [0, 0, 0.06], (0.2, 0.12, 0.1), 'bark', ST, rot=rz(a), seed=k, jitter=0.15)
    hit = cast_front(B, ['trunk'], 0.05, 0.25)
    if hit is not None:
        B.decal('detail', ['trunk'], hit, blob(0.1, 7, 3), 'moss', offset=0.003)
    return B, {}


def bush_dead():
    B = Builder()
    g = np.random.default_rng(421)
    gomo(B, 'base', (0, 0, 0.06), (0.2, 0.2, 0.1), 'bark_d', ST, seed=1)
    for k in range(13):
        a = 2 * math.pi * k / 13 + g.uniform(-0.2, 0.2)
        el = g.uniform(0.6, 1.25)
        d = np.array([math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)])
        L = g.uniform(0.5, 0.95)
        p0 = np.array([0, 0, 0.08])
        p1 = p0 + d * L * 0.5 + np.array([g.uniform(-0.06, 0.06), g.uniform(-0.06, 0.06), 0])
        p2 = p1 + norm(d + np.array([0, 0, 0.15])) * L * 0.5
        strand(B, 'twigs', [p0, p1, p2], [0.045, 0.03, 0], [0.04, 0.025, 0], 'bark' if k % 3 else 'bark_p', ST, np.cross(d, Z) + 1e-3)
        if k % 2:
            q = p1 + (p2 - p1) * 0.3
            dd = norm(d + np.cross(d, Z) * 0.9)
            strand(B, 'twigs', [q, q + dd * 0.18, q + dd * 0.32], [0.025, 0.018, 0], [0.022, 0.015, 0], 'bark', ST, np.cross(dd, Z) + 1e-3)
    for k in range(6):
        a = g.uniform(0, 2 * math.pi)
        c = np.array([g.uniform(0.2, 0.45) * math.cos(a), g.uniform(0.2, 0.45) * math.sin(a), g.uniform(0.25, 0.6)])
        B.hull('leaves', [c + [dx, dy, dz] for dx, dy, dz in ((0.04, 0, 0), (-0.04, 0, 0), (0, 0.03, 0.01), (0, -0.03, -0.01), (0, 0, 0.02))], 'leaf', ST)
    return B, {}


def rocks():
    B = Builder()
    for k, (c, r) in enumerate((((0, 0, 0.2), (0.5, 0.42, 0.34)), ((0.48, 0.22, 0.12), (0.26, 0.24, 0.2)), ((-0.36, -0.3, 0.08), (0.18, 0.16, 0.12)))):
        gomo(B, 'rock%d' % k, c, r, by_normal('moss' if k < 2 else 'stone_l', 'stone_d', thr=0.7), ST, seed=k + 3, jitter=0.18)
    return B, {}


# ------------------------------------------------------------------ coffins, bones, skulls
COFFIN = [(-0.17, -0.95), (0.17, -0.95), (0.31, 0.42), (0.23, 0.95), (-0.23, 0.95), (-0.31, 0.42)]


def coffin(open_=False):
    B = Builder()
    P = np.array(COFFIN)
    if not open_:
        B.hull('body', [[x, y, z] for x, y in P for z in (0.0, 0.34)], by_normal('wood_d', 'wood_d'), ST)
        B.hull('lid', [[x * 1.05, y * 1.03, 0.34] for x, y in P] + [[x * 0.97, y * 0.97, 0.43] for x, y in P], by_normal('wood', 'wood_d'), ST)
        hit = B.cast(['lid'], np.array([0, 0.2, 2.0]), -Z)
        if hit is not None:
            cr = [(-0.025, 0.42), (0.025, 0.42), (0.025, 0.18), (0.13, 0.18), (0.13, 0.13), (0.025, 0.13), (0.025, -0.35), (-0.025, -0.35),
                  (-0.025, 0.13), (-0.13, 0.13), (-0.13, 0.18), (-0.025, 0.18)]
            B.decal('detail', ['lid'], hit, cr, 'gold', offset=0.003, up=Y, fan=False)
        for sx in (-1, 1):
            for y in (-0.35, 0.25):
                x = sx * (0.17 + (0.31 - 0.17) * (y + 0.95) / 1.37) + sx * 0.02
                tube(B, 'handles', [[x, y - 0.1, 0.2], [x + sx * 0.035, y - 0.06, 0.2], [x + sx * 0.035, y + 0.06, 0.2], [x, y + 0.1, 0.2]], [0.01] * 4, 'iron', n=4)
        return B, {}
    n = len(P)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]
        d = norm(b - a)
        nn = np.array([d[1], -d[0]])
        pts = []
        for q in (a, b):
            for off in (0.0, -0.05):
                for z in (0.0, 0.34):
                    pts.append([q[0] + nn[0] * off * -1 * -1, q[1] + nn[1] * off, z])
        pts = [[q[0] + nn[0] * o, q[1] + nn[1] * o, z] for q in (a, b) for o in (0.0, -0.05) for z in (0.0, 0.34)]
        B.hull('walls', pts, by_normal('wood', 'wood_d'), ST)
    B.hull('floor', [[x * 0.9, y * 0.94, z] for x, y in P for z in (0.02, 0.06)], 'cloth_r', ST)
    skull(B, 'skullC', (0.0, 0.66, 0.15), 1.0, R=rx(-1.2) @ rz(0.4))
    ribcage(B, 'ribs', (0.0, 0.25, 0.1), 0.8, R=rx(-math.pi / 2) @ rz(math.pi))
    bone_long(B, 'bones', (-0.12, 0.0, 0.1), (-0.1, -0.45, 0.1), 0.016)
    bone_long(B, 'bones', (0.1, -0.05, 0.1), (0.13, -0.5, 0.09), 0.016)
    bone_long(B, 'bones', (0.22, 0.35, 0.1), (0.34, 0.0, 0.36), 0.013)
    R = rz(0.08) @ ry(math.radians(72))
    lid = [[x * 1.05, y * 1.03, 0.0] for x, y in P] + [[x * 0.97, y * 0.97, 0.08] for x, y in P]
    B.hull('lid', place(lid, R, (0.52, 0.05, 0.02)), by_normal('wood', 'wood_d'), ST)
    pebble(B, 'dirt', (0.3, -0.75, 0), 0.08, 'soil', seed=1)
    return B, {}


def skull_pile():
    B = Builder()
    g = np.random.default_rng(501)
    spots = [(0.22 * math.cos(a), 0.22 * math.sin(a), 0.06) for a in np.linspace(0.3, 2 * math.pi + 0.3, 6, endpoint=False)]
    spots += [(0.1 * math.cos(a), 0.1 * math.sin(a), 0.2) for a in np.linspace(0.9, 2 * math.pi + 0.9, 3, endpoint=False)] + [(0, 0, 0.33)]
    for k, (x, y, z) in enumerate(spots):
        yaw = math.atan2(-x, y) if (x or y) else 0.0
        R = rz(math.atan2(x, -y) if (x or y) else 0.15) @ rx(g.uniform(-0.25, 0.25)) @ ry(g.uniform(-0.3, 0.3))
        skull(B, 'sk%d' % k, (x, y, z + 0.04), 1.05 + g.uniform(-0.1, 0.1), R=R, col='bone' if k % 3 else 'bone_d')
    for k in range(5):
        a = g.uniform(0, 2 * math.pi)
        p0 = np.array([0.35 * math.cos(a), 0.35 * math.sin(a), 0.02])
        bone_long(B, 'bones', p0, p0 + np.array([math.cos(a + 1.7) * 0.32, math.sin(a + 1.7) * 0.32, 0.08]), 0.016)
    top = candle(B, 'candle', (0.0, 0.0, 0.44), 0.14, seed=4)
    return B, {'lights': [{'pos': [0, 0, 0.7], 'color': '#ffb24a', 'range': 2.0}]}


def bones_scatter():
    B = Builder()
    skull(B, 'skull', (0.25, -0.1, 0.07), 1.0, R=rz(0.5) @ ry(0.4))
    bone_long(B, 'bones', (-0.35, 0.1, 0.02), (0.05, 0.25, 0.02), 0.018)
    bone_long(B, 'bones', (-0.3, -0.2, 0.02), (-0.05, -0.32, 0.02), 0.016)
    bone_long(B, 'bones', (0.05, 0.05, 0.05), (0.32, 0.28, 0.02), 0.014)
    ribcage(B, 'ribs', (-0.15, -0.02, 0.08), 0.8, R=rx(-math.pi / 2) @ rz(1.2))
    return B, {}


def skull_pike():
    B = Builder()
    R = ry(math.radians(7))
    T = lambda p: place([p], R)[0]
    tube(B, 'stake', [T((0, 0, -0.05)), T((0, 0, 0.9)), T((0, 0, 1.62))], [0.045, 0.038, 0.012], 'wood_g', n=5)
    skull(B, 'skull', T((0, -0.01, 1.48)), 1.25, R=R @ rx(0.25) @ rz(0.2))
    for z in (1.18, 1.22, 1.26):
        tube(B, 'rope', [T((-0.05, -0.02, z)), T((0.05, -0.02, z + 0.02))], [0.012, 0.012], 'rope', n=4)
    hit = B.cast(['stake'], T((0, -0.5, 1.0)), Y)
    if hit is not None:
        seg_decal(B, 'detail', ['stake'], hit, (0.0, 0.25), (0.0, -0.3), 0.03, 'blood')
    dirt_pile(B, 'dirt', (0, 0, 0), 0.22, 0.22, 0.08, 9)
    return B, {}


def candles():
    B = Builder()
    g = np.random.default_rng(601)
    B.hull('puddle', [[x, y, z] for x, y in blob(0.26, 9, 2, 0.25) for z in (0.0, 0.025)], 'wax', ST)
    for k, (x, y, h) in enumerate(((0, 0, 0.34), (0.13, 0.06, 0.24), (-0.12, 0.08, 0.2), (0.06, -0.13, 0.15), (-0.1, -0.1, 0.27), (0.18, -0.08, 0.1))):
        candle(B, 'c', (x, y, 0.02), h, r=0.042 if k == 0 else 0.034, seed=k)
    skull(B, 'skull', (0.0, -0.3, 0.07), 0.85, R=rz(0.3))
    return B, {'lights': [{'pos': [0, 0, 0.5], 'color': '#ffb24a', 'range': 2.4}]}


def lantern(B, c, s=1.0):
    c = np.asarray(c, float)
    hexp = lambda r, z: [c + [r * math.cos(a) * s, r * math.sin(a) * s, z * s] for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)]
    B.hull('lantern', hexp(0.1, -0.2) + hexp(0.12, -0.17), 'iron', ST)
    B.hull('glass', hexp(0.085, -0.17) + hexp(0.085, 0.12), 'glow_lantern', ST)
    B.hull('lantern', hexp(0.13, 0.12) + hexp(0.03, 0.3), by_normal('iron_l', 'iron'), ST)
    for a in np.linspace(0, 2 * math.pi, 6, endpoint=False):
        p = c + np.array([0.1 * math.cos(a), 0.1 * math.sin(a), 0]) * s
        tube(B, 'lantern', [p + [0, 0, -0.18 * s], p + [0, 0, 0.13 * s]], [0.012 * s, 0.012 * s], 'iron', n=4)
    tube(B, 'lantern', [c + [0, 0, 0.3 * s], c + [0, 0, 0.38 * s]], [0.02 * s, 0.02 * s], 'iron', n=4)


def lantern_post():
    B = Builder()
    cbox(B, 'base', (0, 0, 0.06), (0.36, 0.36, 0.12), by_normal('stone_l', 'stone_d'), ch=0.03)
    path = [[0, 0, 0.1], [0.02, 0.0, 1.0], [-0.02, 0.0, 1.9], [0.06, 0.0, 2.45], [0.3, 0.0, 2.68], [0.58, 0.0, 2.62]]
    tube(B, 'post', path, [0.045, 0.04, 0.036, 0.032, 0.03, 0.028], 'iron', n=5)
    tube(B, 'post', [[0.08, 0, 2.2], [0.3, 0, 2.42], [0.45, 0, 2.6]], [0.015] * 3, 'iron_l', n=4)
    for k in range(3):
        z = 2.58 - 0.07 * k
        cbox(B, 'chain', (0.58, 0, z), (0.02, 0.05 if k % 2 else 0.012, 0.06), 'iron', R=rz(math.pi / 2 * k))
    lantern(B, (0.58, 0, 2.15))
    return B, {'lights': [{'pos': [0.58, 0, 2.15], 'color': '#ffd27a', 'range': 6.0}]}


def gibbet():
    B = Builder()
    dirt_pile(B, 'dirt', (0, 0, 0), 0.35, 0.35, 0.1, 12)
    cbox(B, 'post', (0, 0, 1.55), (0.18, 0.18, 3.1), by_normal('wood_l', 'wood_g'), ch=0.02, jit=0.008, seed=1)
    cbox(B, 'post', (0.6, 0, 3.0), (1.4, 0.15, 0.15), by_normal('wood_l', 'wood_g'), ch=0.02, jit=0.008, seed=2)
    cbox(B, 'post', (0.3, 0, 2.7), (0.75, 0.1, 0.1), 'wood_g', R=ry(math.radians(45)), ch=0.015)
    cx, ztop = 1.1, 2.9
    for k in range(5):
        cbox(B, 'chain', (cx, 0, ztop - 0.07 * k), (0.02, 0.05 if k % 2 else 0.012, 0.065), 'iron', R=rz(math.pi / 2 * k))
    c = np.array([cx, 0, 1.15])
    R = rz(0.15)
    hexp = lambda r, z: place([[r * math.cos(a), r * math.sin(a), z] for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)], R, c)
    B.hull('cage', list(hexp(0.34, 1.12)) + list(hexp(0.06, 1.42)), by_normal('iron_l', 'iron'), ST)
    B.hull('cage', list(hexp(0.36, -0.02)) + list(hexp(0.36, 0.04)), 'iron', ST)
    for z in (0.5, 1.1):
        ring = list(hexp(0.35, z)) + [hexp(0.35, z)[0]]
        tube(B, 'cage', ring, [0.014] * len(ring), 'iron', n=4, p=6)
    for p0, p1 in zip(hexp(0.35, 0.02), hexp(0.35, 1.12)):
        tube(B, 'cage', [p0, p1], [0.014, 0.014], 'iron', n=4, p=6)
    skull(B, 'skull', c + np.array([0.05, -0.05, 0.62]), 1.0, R=rx(0.5) @ rz(-0.3))
    ribcage(B, 'ribs', c + np.array([0.0, 0.05, 0.18]), 0.9, R=rx(0.35))
    bone_long(B, 'bones', c + np.array([-0.15, -0.1, 0.1]), c + np.array([0.15, -0.2, 0.08]), 0.015)
    bone_long(B, 'bones', c + np.array([0.2, 0.0, 0.42]), c + np.array([0.42, -0.1, -0.05]), 0.013)
    bone_long(B, 'bones', c + np.array([-0.1, 0.15, 0.08]), c + np.array([0.12, 0.2, 0.06]), 0.015)
    return B, {}


def ritual_circle():
    B = Builder()
    g = np.random.default_rng(701)

    def ring(r0, r1, z, col, n=40, part='ring'):
        for k in range(n):
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            if g.random() < 0.08:
                continue
            q = [[r0 * math.cos(a0), r0 * math.sin(a0), z], [r1 * math.cos(a0), r1 * math.sin(a0), z], [r1 * math.cos(a1), r1 * math.sin(a1), z],
                 [r0 * math.cos(a1), r0 * math.sin(a1), z]]
            ids = [B.v(p, ST(p)) for p in q]
            B.f(ids, col, part)
    ring(1.05, 1.16, 0.012, 'blood')
    ring(0.78, 0.84, 0.012, 'blood_l')
    for k in range(9):
        a = 2 * math.pi * k / 9 + 0.2
        c = np.array([0.96 * math.cos(a), 0.96 * math.sin(a), 0.014])
        t = np.array([-math.sin(a), math.cos(a), 0])
        n = np.array([math.cos(a), math.sin(a), 0])
        shapes = [[c - t * 0.05 - n * 0.05, c + t * 0.05 - n * 0.05, c + n * 0.06], [c - n * 0.06, c + n * 0.06, c + t * 0.05],
                  [c - t * 0.05 + n * 0.05, c + t * 0.05 + n * 0.05, c - n * 0.05 + t * 0.0]]
        tri = shapes[k % 3]
        ids = [B.v(p, ST(p)) for p in tri]
        P = np.array(tri)
        nn = np.cross(P[1] - P[0], P[2] - P[0])
        B.f(ids if nn[2] > 0 else ids[::-1], 'glow_red', 'runes')
    lights = []
    for k in range(5):
        a = 2 * math.pi * k / 5 + math.pi / 2
        candle(B, 'candles', (1.1 * math.cos(a), 1.1 * math.sin(a), 0.0), 0.16 + 0.06 * (k % 2), seed=20 + k)
    lights.append({'pos': [0, 0, 0.6], 'color': '#ff5a3a', 'range': 3.5})
    cbox(B, 'altar', (0, 0, 0.14), (0.5, 0.36, 0.28), by_normal('stone_l', 'stone_d'), ch=0.03)
    skull(B, 'skull', (0, 0, 0.36), 1.2, R=rz(0.1))
    for k in range(6):
        a = g.uniform(0, 2 * math.pi)
        c = np.array([g.uniform(0.25, 0.7) * math.cos(a), g.uniform(0.25, 0.7) * math.sin(a), 0.01])
        ids = [B.v(c + [x, y, 0], ST(0)) for x, y in blob(g.uniform(0.05, 0.12), 7, k, 0.4)]
        B.f(ids, 'blood', 'splat')
    hit = B.cast(['altar'], np.array([0, 0.0, 2.0]), -Z)
    if hit is not None:
        seg_decal(B, 'detail', ['altar'], hit, (-0.2, 0.05), (0.15, -0.1), 0.05, 'blood')
    return B, {'lights': lights}


def shovel_prop():
    B = Builder()
    shovel(B, 'shovel', np.array([0, 0, -0.15]), tilt=0.28, yaw=0.0)
    dirt_pile(B, 'dirt', (0, 0, 0), 0.25, 0.22, 0.1, 14)
    return B, {}


def crow():
    B = Builder()
    body = place(icosphere(1) * np.array([0.08, 0.13, 0.085]), rx(math.radians(-20)), (0, 0.02, 0.16))
    B.hull('body', body, 'crow', ST)
    head = place(icosphere(1) * np.array([0.05, 0.055, 0.05]), None, (0, -0.1, 0.26))
    B.hull('head', head, 'crow', ST)
    B.hull('beak', [[-0.018, -0.14, 0.26], [0.018, -0.14, 0.26], [0, -0.14, 0.285], [0, -0.14, 0.24], [0, -0.21, 0.25]], 'crow_b', ST)
    B.hull('tail', [[-0.05, 0.12, 0.13], [0.05, 0.12, 0.13], [0, 0.12, 0.15], [-0.065, 0.3, 0.06], [0.065, 0.3, 0.06], [0, 0.3, 0.075]], 'crow', ST)
    for sx in (-1, 1):
        B.hull('wings', [[sx * 0.07, -0.06, 0.2], [sx * 0.085, 0.05, 0.21], [sx * 0.08, 0.2, 0.12], [sx * 0.06, -0.02, 0.12], [sx * 0.05, 0.1, 0.18]],
               by_normal('crow', 'crow'), ST)
        tube(B, 'legs', [[sx * 0.03, 0.0, 0.1], [sx * 0.03, -0.01, 0.0]], [0.008, 0.007], 'crow_b', n=3)
        hit = B.cast(['head'], np.array([sx * 0.4, -0.12, 0.27]), np.array([-sx, 0, 0]))
        if hit is not None:
            B.decal('eyes', ['head'], hit, poly_circle(0.011, 5), 'glow_red', offset=0.002)
    return B, {}


def cobweb():
    B = Builder()
    rad = [math.radians(a) for a in (2, 18, 34, 50, 66, 82)]
    for a in rad:
        tube(B, 'web', [[0, 0, 0], [0.62 * math.cos(a), 0, 0.62 * math.sin(a)]], [0.004, 0.003], 'web', n=3)
    for r in (0.16, 0.3, 0.44, 0.56):
        pts = [[r * math.cos(a) * (1 - 0.06 * (k % 2)), 0, r * math.sin(a) * (1 - 0.06 * (k % 2))] for k, a in enumerate(rad)]
        tube(B, 'web', pts, [0.003] * len(pts), 'web', n=3)
    return B, {}


def dynamite():
    """Bundle of three sticks with a fuse (held in the cowboy's left hand; origin at the bundle centre)."""
    B = Builder()
    for k, (x, y) in enumerate(((0.0, -0.028), (0.026, 0.016), (-0.026, 0.016))):
        ngon(B, 'sticks', (x, y, -0.11), 0.026, 0.22, 8, by_normal('blood_l', 'cloth_r'), top_inset=0.004)
    for z in (-0.06, 0.05):
        ngon(B, 'tape', (0.0, 0.0, z - 0.012), 0.062, 0.024, 10, 'rope')
    tube(B, 'fuse', [[0.0, -0.028, 0.11], [0.01, -0.03, 0.15], [0.03, -0.02, 0.18], [0.05, -0.02, 0.19]], [0.006] * 4, 'wick', n=4)
    return B, {'fuse_tip': [0.05, -0.02, 0.19]}


PIECES = {
    # ground tiles (2 x 2 m)
    'SM_Env_Ground_Grass_01': lambda: tile_grass(1),
    'SM_Env_Ground_Grass_02': lambda: tile_grass(2),
    'SM_Env_Ground_Dirt_01': tile_dirt,
    'SM_Env_Path_Straight_01': lambda: tile_path('Straight'),
    'SM_Env_Path_Corner_01': lambda: tile_path('Corner'),
    'SM_Env_Path_T_01': lambda: tile_path('T'),
    'SM_Env_Path_Cross_01': lambda: tile_path('Cross'),
    'SM_Env_Path_End_01': lambda: tile_path('End'),
    'SM_Env_Path_Plaza_01': lambda: tile_path('Plaza'),
    'SM_Env_Grave_Open_01': grave_open,
    'SM_Env_Grave_Rise_Dirt_01': grave_rise_dirt,
    'SM_Env_Grave_Rise_Tomb_01': grave_rise_tomb,
    # fences, walls, gate (2 m modules)
    'SM_Env_Fence_Iron_01': fence_iron,
    'SM_Env_Fence_Iron_Broken_01': lambda: fence_iron(True),
    'SM_Env_Fence_Pillar_01': pillar,
    'SM_Env_Fence_Pillar_Skull_01': lambda: pillar(True),
    'SM_Env_Wall_Stone_01': wall_stone,
    'SM_Env_Wall_Stone_Broken_01': lambda: wall_stone(True),
    'SM_Env_Gate_Iron_01': gate,
    # graves
    'SM_Prop_Gravestone_Round_01': headstone_round,
    'SM_Prop_Gravestone_Cross_01': headstone_cross,
    'SM_Prop_Gravestone_Broken_01': headstone_broken,
    'SM_Prop_Gravestone_Slab_01': headstone_slab,
    'SM_Prop_Gravestone_Obelisk_01': obelisk,
    'SM_Prop_Grave_Cross_Wood_01': cross_wood,
    'SM_Prop_Grave_Mound_01': grave_mound,
    'SM_Prop_Tomb_Ledger_01': tomb_ledger,
    # buildings and statues
    'SM_Bld_Crypt_01': crypt,
    'SM_Prop_Statue_Angel_01': angel,
    # nature
    'SM_Env_Tree_Dead_01': lambda: dead_tree(1, 4.6, False, 0.06, 4, True),
    'SM_Env_Tree_Dead_02': lambda: dead_tree(2, 3.4, True, 0.22, 3),
    'SM_Env_Tree_Stump_01': stump,
    'SM_Env_Bush_Dead_01': bush_dead,
    'SM_Env_Rocks_01': rocks,
    # props
    'SM_Prop_Coffin_01': coffin,
    'SM_Prop_Coffin_Open_01': lambda: coffin(True),
    'SM_Prop_Skull_Pile_01': skull_pile,
    'SM_Prop_Bones_01': bones_scatter,
    'SM_Prop_Skull_Pike_01': skull_pike,
    'SM_Prop_Candles_01': candles,
    'SM_Prop_Lantern_Post_01': lantern_post,
    'SM_Prop_Cage_Gibbet_01': gibbet,
    'SM_Prop_Ritual_Circle_01': ritual_circle,
    'SM_Prop_Shovel_01': shovel_prop,
    'SM_Prop_Crow_01': crow,
    'SM_Prop_Cobweb_01': cobweb,
    'SM_Prop_Dynamite_01': dynamite,
}
