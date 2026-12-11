"""Layout of the cemetery, built only from kit pieces. Coordinates are three.js (Y up): x east, z south (toward the
camera), rotation r about Y in radians. Writes out/cemiterio/mapa.json, read by the web page and by the Blender render.
The original cemetery precinct stays around the one central crypt; the playable grounds extend to a 3x footprint."""
import os, json, math, random

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'cemiterio')
P2 = math.pi / 2
rnd = random.Random(1313)
items, tiles, rise = [], {}, []


def put(p, x, z, r=0.0, s=1.0, **kw):
    d = dict(p=p, x=round(x, 3), z=round(z, 3), r=round(r, 4))
    if s != 1.0:
        d['s'] = round(s, 3)
    d.update(kw)
    items.append(d)


def tile(p, x, z, r=None):
    tiles[(x, z)] = dict(p=p, x=x, z=z, r=round(rnd.choice([0, P2, math.pi, -P2]) if r is None else r, 4))


# ---------------- paths: gate -> cross -> plaza in front of the crypt; east-west path at z = 0
for z in (12, 10, 8, 6, 4, 2, -2):
    tile('SM_Env_Path_Straight_01', 0, z, 0.0)
tile('SM_Env_Path_Cross_01', 0, 0, 0.0)
for x in (-8, -6, -4, -2, 2, 4, 6, 8):
    tile('SM_Env_Path_Straight_01', x, 0, P2)
tile('SM_Env_Path_End_01', -10, 0, P2)
tile('SM_Env_Path_End_01', 10, 0, -P2)
for x in (-2, 0, 2):
    for z in (-4, -6):
        tile('SM_Env_Path_Plaza_01', x, z, 0.0)

# ---------------- grave rows: animated graves (skeletons rise) mixed with static ones
RISE = [(-12, 4, 'Dirt'), (-8, 4, 'Tomb'), (-10, 8, 'Tomb'), (-6, 8, 'Dirt'), (8, 4, 'Dirt'), (12, 4, 'Tomb'), (6, 8, 'Tomb'),
        (10, 8, 'Dirt'), (-12, -4, 'Dirt'), (-6, -4, 'Tomb'), (6, -4, 'Dirt'), (12, -4, 'Tomb'), (-4, 12, 'Dirt'), (4, 12, 'Dirt')]
STATIC = [(-10, 4), (-6, 4), (-12, 8), (-8, 8), (6, 4), (10, 4), (8, 8), (12, 8), (-10, -4), (-8, -4), (8, -4), (10, -4),
          (-12, 12), (-8, 12), (8, 12), (12, 12)]
STONES = ['SM_Prop_Gravestone_Round_01', 'SM_Prop_Gravestone_Cross_01', 'SM_Prop_Gravestone_Broken_01', 'SM_Prop_Gravestone_Slab_01',
          'SM_Prop_Gravestone_Obelisk_01', 'SM_Prop_Grave_Cross_Wood_01']
for k, (x, z, kind) in enumerate(RISE):
    tile(f'SM_Env_Grave_Rise_{kind}_01', x, z, 0.0)
    rise.append(dict(id=k, p=f'SM_Env_Grave_Rise_{kind}_01', x=x, z=z, r=0.0))
for k, (x, z) in enumerate(STATIC):
    tile('SM_Env_Ground_Dirt_01', x, z)
    if k % 5 == 3:
        tile('SM_Env_Grave_Open_01', x, z, 0.0)
        continue
    if k % 4 == 1:
        put('SM_Prop_Tomb_Ledger_01', x, z + 0.05, 0.0)
        continue
    put('SM_Prop_Grave_Mound_01', x, z + 0.15, rnd.uniform(-0.06, 0.06))
    put(STONES[k % len(STONES)], x + rnd.uniform(-0.1, 0.1), z - 1.05, rnd.uniform(-0.12, 0.12))

# ---------------- crypt, angel, lanterns
put('SM_Bld_Crypt_01', 0, -9.3, 0.0)
put('SM_Prop_Statue_Angel_01', -4.6, -6.2, 0.35)
put('SM_Prop_Statue_Angel_01', 4.6, -6.2, -0.35)
put('SM_Prop_Cobweb_01', -1.45, -7.55, 0.0)
put('SM_Prop_Cobweb_01', 1.45, -7.55, math.pi, s=0.9)
for x, z, r in ((-2.7, 8.6, 0.0), (1.6, 3, math.pi), (-1.6, -2.6, 0.0), (1.6, -2.6, math.pi), (-9.6, 1.6, P2), (9.6, -1.6, -P2)):
    put('SM_Prop_Lantern_Post_01', x, z, r)
put('SM_Prop_Candles_01', -2.6, -4.6, 0.0)
put('SM_Prop_Skull_Pile_01', 2.7, -4.4, 0.4)

# ---------------- north-west: ritual circle with skull pikes; north-east: gibbet, coffins, open grave
put('SM_Prop_Ritual_Circle_01', -10, -9, 0.0)
for a in range(4):
    ang = a * P2 + 0.4
    put('SM_Prop_Skull_Pike_01', -10 + 2.1 * math.cos(ang), -9 + 2.1 * math.sin(ang), -ang)
put('SM_Prop_Cage_Gibbet_01', 9.6, -9.2, 0.3)
put('SM_Prop_Coffin_Open_01', 7.2, -7.8, 0.9)
put('SM_Prop_Coffin_01', 12.2, -7.4, -0.5)
put('SM_Prop_Bones_01', 8.4, -10.6, 0.0)
put('SM_Prop_Shovel_01', 11.4, -10.4, 0.6)
put('SM_Prop_Bones_01', -6.5, -9.6, 1.4)

# ---------------- portal de volta para a cidade, na entrada (perto do portão)
PORTAIS = [dict(id='cidade', x=0.0, z=10.4, r=round(math.pi, 4), destino='cidade')]
put('SM_Bld_Portal_01', 0.0, 10.4, math.pi)

# ---------------- trees, bushes, rocks, crows
for x, z, k, r in ((-13.2, -11.2, 1, 0.3), (12.8, -11.6, 2, 2.1), (-13.4, 1.8, 2, 1.0), (13.0, 1.4, 1, 3.4), (-4.4, 9.6, 2, 0.4),
                   (4.6, 6.0, 1, 2.8)):
    put(f'SM_Env_Tree_Dead_0{k}', x, z, r)
for x, z, r in ((-13.4, 10.8, 0.3), (13.2, -4.8, 1.1), (-4.6, -1.8, 2.0), (6.6, 10.8, 0.8)):
    put('SM_Env_Tree_Stump_01', x, z, r)
for x, z in ((-13.5, 6.2), (-7.6, 1.7), (7.4, -1.8), (13.4, 7.0), (-3.6, 4.4), (3.5, -2.2), (-11.4, -6.6), (11.0, -6.0), (-3.1, 11.5)):
    put('SM_Env_Bush_Dead_01', x, z, rnd.uniform(0, 6.28), s=rnd.uniform(0.8, 1.15))
for x, z in ((-7.2, -11.8), (6.0, -11.9), (13.6, 10.4), (-13.6, -6.0), (3.4, 9.6)):
    put('SM_Env_Rocks_01', x, z, rnd.uniform(0, 6.28), s=rnd.uniform(0.7, 1.1))
CROWS = [(-12.0, 7.0, 0.98, 0.2), (8.05, 6.95, 0.98, -0.4), (-6.0, -5.05, 0.83, 0.5), (11.6, -9.2, 3.08, 1.4), (-4.3, -6.2, 1.3, 0.2)]
for x, z, y, r in CROWS:
    put('SM_Prop_Crow_01', x, z, r, y=y, crow=1)

# ---------------- walls: stone at the north, iron fence elsewhere, gate in the south middle
for k, x in enumerate(range(-14, 15, 2)):
    put('SM_Env_Wall_Stone_Broken_01' if k in (4, 11) else 'SM_Env_Wall_Stone_01', x, -13, 0.0)
for x in (-15, -11, -7, -3, 3, 7, 11, 15):
    put('SM_Env_Fence_Pillar_Skull_01' if x in (-15, 15) else 'SM_Env_Fence_Pillar_01', x, 13, 0.0)
for k, x in enumerate([-14, -12, -10, -8, -6, -4, 4, 6, 8, 10, 12, 14]):
    put('SM_Env_Fence_Iron_Broken_01' if k in (2, 9) else 'SM_Env_Fence_Iron_01', x, 13, math.pi)
put('SM_Env_Gate_Iron_01', 0, 13, math.pi)
for side in (-1, 1):
    for k, z in enumerate(range(-12, 13, 2)):
        put('SM_Env_Fence_Iron_Broken_01' if (k == 5 and side < 0) or (k == 9 and side > 0) else 'SM_Env_Fence_Iron_01', side * 15, z, side * P2)
    for z in (-13, -9, -5, -1, 3, 7, 11):
        put('SM_Env_Fence_Pillar_01', side * 15, z, 0.0)

# ---------------- ground tiles everywhere else (grass inside, dark grass ring outside the walls)
for x in range(-14, 15, 2):
    for z in range(-12, 13, 2):
        if (x, z) not in tiles:
            tile('SM_Env_Ground_Grass_02' if rnd.random() < 0.3 else 'SM_Env_Ground_Grass_01', x, z)
outside = []
for x in range(-18, 19, 2):
    for z in range(-16, 17, 2):
        if -15 < x < 15 and -13 < z < 13:
            continue
        outside.append(dict(p='SM_Env_Ground_Grass_01' if (x + z) % 4 else 'SM_Env_Ground_Grass_02', x=x, z=z, r=round(rnd.choice([0, P2, math.pi, -P2]), 4)))
for k in range(26):
    while True:
        x, z = rnd.uniform(-21, 21), rnd.uniform(-19, 19)
        if abs(x) > 16.5 or abs(z) > 14.5:
            break
    put('SM_Env_Tree_Dead_0%d' % (1 + k % 2), x, z, rnd.uniform(0, 6.28), s=rnd.uniform(0.9, 1.35), fora=1)

# colisão: só árvores e estruturas grandes (cripta, anjo, pedras, gaiola). Covas, lápides, cruzes, lajes, caixões,
# velas, crânios e lanternas são cenário: dá para passar por cima, e as covas só servem para os esqueletos saírem.
# A cerca não precisa de colisor: os limites do mapa (limites.x e limites.z) param todo mundo antes dela.
RAIO = {'SM_Prop_Statue_Angel': 0.55, 'SM_Prop_Cage_Gibbet': 0.25, 'SM_Env_Tree_Dead': 0.38, 'SM_Env_Tree_Stump': 0.42, 'SM_Env_Rocks': 0.55}
circ, boxes = [], [dict(x0=-1.9, x1=1.9, z0=-12.0, z1=-6.75)]
for it in items:
    if it.get('fora') or it.get('crow'):
        continue
    for pre, r in RAIO.items():
        if it['p'].startswith(pre) and r > 0:
            circ.append([it['x'], it['z'], round(r * it.get('s', 1.0), 3)])
for pt in PORTAIS:  # só os pilares e os obeliscos do portal seguram; a plataforma é chão
    c, s_ = math.cos(pt['r']), math.sin(pt['r'])
    for sx in (-1, 1):
        for bx, by, rr in ((sx * 1.29, 0.0, 0.36), (sx * 1.62, -1.05, 0.2)):
            lx, lz = bx, -by
            circ.append([round(pt['x'] + lx * c + lz * s_, 3), round(pt['z'] - lx * s_ + lz * c, 3), rr])

mapa = dict(nome='Cemitério dos Esqueletos', tile=2.0, limites=dict(x=14.3, z=12.3), inicio=[0.0, 7.0, round(math.pi, 4)], portao=[0, 12.2],
            tiles=list(tiles.values()) + outside, itens=items, covas=rise, tendas=[], portais=PORTAIS, colisao=dict(circulos=circ, caixas=boxes))
itens_originais = len(items)

# ---------------- expand the cemetery while preserving its original central precinct
# Move the original crypt from the head of its plaza to the centre of the expanded map.
SHIFT_Z = 9.3
for it in mapa['itens']:
    it['z'] = round(it['z'] + SHIFT_Z, 3)
for c in mapa['covas']:
    c['z'] = round(c['z'] + SHIFT_Z, 3)
for c in mapa['colisao']['circulos']:
    c[1] = round(c[1] + SHIFT_Z, 3)
for b in mapa['colisao']['caixas']:
    b['z0'] = round(b['z0'] + SHIFT_Z, 3)
    b['z1'] = round(b['z1'] + SHIFT_Z, 3)

# Replace the old compact perimeter and entrance with the expanded perimeter.
perimetro = ('SM_Env_Wall_Stone', 'SM_Env_Fence_', 'SM_Env_Gate_Iron_')
mapa['itens'] = [it for it in mapa['itens'] if not it['p'].startswith(perimetro) and it['p'] != 'SM_Bld_Portal_01' and not it.get('fora')]
mapa['itens'] = [it for it in mapa['itens'] if it['p'] != 'SM_Bld_Crypt_01'] + [
    dict(p='SM_Bld_Crypt_01', x=0, z=0, r=0.0)
]
mapa['limites'] = dict(x=44.2, z=38.2)
mapa['inicio'] = [0.0, 25.0, round(math.pi, 4)]
mapa['portao'] = [0, 39]
mapa['portais'] = [dict(id='cidade', x=0.0, z=28.4, r=round(math.pi, 4), destino='cidade'),
                   # a porta verde da cripta central desce para as Catacumbas: o redemoinho fica no vão da porta (entre a
                   # porta e a grade) e o gatilho é o pé da escadinha, que é até onde a colisão da cripta deixa chegar
                   dict(id='catacumba', x=0.0, z=1.445, r=0.0, destino='catacumba', porta=dict(hw=0.5, z0=0.37, za=2.35),
                        gatilho=dict(x=0.0, z=3.05, hw=0.9, hd=0.5))]
put('SM_Bld_Portal_01', 0.0, 28.4, math.pi)

# Stone boundary to the north; iron fence on the sides and around the south gate.
for k, x in enumerate(range(-44, 45, 2)):
    put('SM_Env_Wall_Stone_Broken_01' if k in (8, 31) else 'SM_Env_Wall_Stone_01', x, -39, 0.0)
for side in (-1, 1):
    for k, z in enumerate(range(-38, 39, 2)):
        put('SM_Env_Fence_Iron_Broken_01' if k in (11, 27) else 'SM_Env_Fence_Iron_01', side * 45, z, side * P2)
    for z in range(-39, 40, 4):
        put('SM_Env_Fence_Pillar_Skull_01' if z in (-39, 39) else 'SM_Env_Fence_Pillar_01', side * 45, z, 0.0)
for x in range(-44, 45, 2):
    if abs(x) >= 4:
        put('SM_Env_Fence_Iron_01', x, 39, math.pi)
for x in range(-44, 45, 8):
    put('SM_Env_Fence_Pillar_Skull_01' if abs(x) == 44 else 'SM_Env_Fence_Pillar_01', x, 39, 0.0)
put('SM_Env_Gate_Iron_01', 0, 39, math.pi)

# A clear route runs from the entrance to the plaza and crypt. A second path opens the northern grounds.
central_tiles = []
for t in tiles.values():
    central_tiles.append(dict(t, z=round(t['z'] + SHIFT_Z, 3)))
for z in range(23, 38, 2):
    central_tiles.append(dict(p='SM_Env_Path_Straight_01', x=0, z=z, r=0.0))
central_tiles.append(dict(p='SM_Env_Path_Cross_01', x=0, z=-12.7, r=0.0))
for x in range(-38, 39, 2):
    central_tiles.append(dict(p='SM_Env_Path_Straight_01', x=x, z=-12.7, r=P2))
for x in range(-44, 45, 2):
    for zi in range(39):
        z = round(-38.7 + zi * 2, 1)
        if not any(abs(t['x'] - x) < 0.05 and abs(t['z'] - z) < 0.05 for t in central_tiles):
            central_tiles.append(dict(p='SM_Env_Ground_Grass_02' if rnd.random() < 0.28 else 'SM_Env_Ground_Grass_01', x=x, z=z,
                                      r=round(rnd.choice([0, P2, math.pi, -P2]), 4)))

# Four outer grave plots add usable territory and spawn points without adding another crypt.
for group_id, (cx, cz) in enumerate(((-28, -24.7), (28, -24.7), (-28, 27.3), (28, 27.3))):
    for j, (dx, dz, kind) in enumerate(((-2, -2, 'Dirt'), (2, -2, 'Tomb'), (-2, 2, 'Tomb'), (2, 2, 'Dirt'))):
        x, z = cx + dx, cz + dz
        idx = len(mapa['covas'])
        p = f'SM_Env_Grave_Rise_{kind}_01'
        central_tiles.append(dict(p=p, x=x, z=z, r=0.0))
        mapa['covas'].append(dict(id=idx, p=p, x=x, z=z, r=0.0))
        if j % 2 == 0:
            put('SM_Prop_Grave_Mound_01', x, z + 0.15, rnd.uniform(-0.06, 0.06))
            put(STONES[(group_id * 2 + j) % len(STONES)], x + 0.1, z - 1.05, rnd.uniform(-0.12, 0.12))
        else:
            put('SM_Prop_Tomb_Ledger_01', x, z + 0.05, 0.0)
    put('SM_Prop_Lantern_Post_01', cx, cz - 5, rnd.choice([0.0, math.pi]))
    put('SM_Env_Bush_Dead_01', cx + 5, cz + 1, rnd.uniform(0, 6.28), s=1.05)

# Shallow, abandoned graves sit in small clusters away from the crypt and the two main paths.
# Each is a low dirt patch with a smaller open grave and a broken headstone.
COVAS_RASAS = [(-22, -29), (-18, -27), (-35, -20), (-31, -18), (19, -31), (23, -29), (34, -22), (38, -20),
               (-38, -5), (-34, -3), (-23, 2), (-20, 4), (20, -4), (24, -2), (34, 8), (38, 10),
               (-38, 20), (-34, 22), (-22, 31), (-18, 33), (19, 32), (23, 34), (34, 20), (38, 22)]
for i, (x, z) in enumerate(COVAS_RASAS):
    central_tiles.append(dict(p='SM_Env_Ground_Dirt_01', x=x, z=z, r=rnd.choice([0, P2, math.pi, -P2])))
    put('SM_Env_Grave_Open_01', x, z, rnd.uniform(-0.08, 0.08), s=rnd.uniform(0.68, 0.82), rasa=1)
    if i % 3 != 1:
        put('SM_Prop_Gravestone_Broken_01', x + rnd.uniform(-0.25, 0.25), z - 1.05, rnd.uniform(-0.16, 0.16), s=rnd.uniform(0.72, 0.88))

# Six roaming NPCs begin by rising from separate graves in the four outer plots.
PATRULHAS = [dict(cova=i) for i in (14, 18, 22, 26, 1, 5)]

# Scattered dead trees, rocks and bushes give the larger grounds a broken, overgrown edge.
for _ in range(124):
    x, z = rnd.uniform(-42, 42), rnd.uniform(-36, 36)
    if (abs(x) < 18 and abs(z) < 20) or (abs(z + 12.7) < 2.8 and abs(x) < 39) or (abs(x) < 2.8 and z > -13):
        continue
    if rnd.random() < 0.55:
        put(f'SM_Env_Tree_Dead_0{rnd.choice((1, 2))}', x, z, rnd.uniform(0, 6.28), s=rnd.uniform(0.9, 1.3))
    else:
        put('SM_Env_Bush_Dead_01', x, z, rnd.uniform(0, 6.28), s=rnd.uniform(0.8, 1.2))

# Grass beyond the walls frames the playable cemetery without extending its collision bounds.
outside_expanded = []
for x in range(-52, 53, 2):
    for z in range(-46, 47, 2):
        if -44 < x < 44 and -38 < z < 38:
            continue
        outside_expanded.append(dict(p='SM_Env_Ground_Grass_01' if (x + z) % 4 else 'SM_Env_Ground_Grass_02', x=x, z=z,
                                     r=round(rnd.choice([0, P2, math.pi, -P2]), 4)))
mapa['tiles'] = central_tiles + outside_expanded
mapa['itens'].extend(items[itens_originais:])
mapa['patrulhas'] = PATRULHAS

# Rebuild collisions around the translated props and the single central crypt.
raios = {'SM_Prop_Statue_Angel': 0.55, 'SM_Prop_Cage_Gibbet': 0.25, 'SM_Env_Tree_Dead': 0.38,
         'SM_Env_Tree_Stump': 0.42, 'SM_Env_Rocks': 0.55}
circulos = []
for it in mapa['itens']:
    if it.get('fora') or it.get('crow'):
        continue
    for prefixo, raio in raios.items():
        if it['p'].startswith(prefixo):
            circulos.append([it['x'], it['z'], round(raio * it.get('s', 1.0), 3)])
pt = mapa['portais'][0]
c, s_ = math.cos(pt['r']), math.sin(pt['r'])
for sx in (-1, 1):
    for bx, by, rr_ in ((sx * 1.29, 0.0, 0.36), (sx * 1.62, -1.05, 0.2)):
        lx, lz = bx, -by
        circulos.append([round(pt['x'] + lx * c + lz * s_, 3), round(pt['z'] - lx * s_ + lz * c, 3), rr_])
mapa['colisao'] = dict(circulos=circulos, caixas=[dict(x0=-1.9, x1=1.9, z0=-2.7, z1=2.55)])
os.makedirs(OUT, exist_ok=True)
json.dump(mapa, open(os.path.join(OUT, 'mapa.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('mapa', len(mapa['tiles']), 'tiles', len(mapa['itens']), 'itens', len(mapa['covas']), 'covas',
      len(mapa['colisao']['circulos']), 'círculos', len(mapa['colisao']['caixas']), 'caixas')
